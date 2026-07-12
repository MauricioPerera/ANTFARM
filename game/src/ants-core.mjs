// ants-core: comportamientos LOCALES de hormigas que producen EMERGENCIA de rastros.
// ESM PURO: unico import = ./world-core.mjs. Sin Date, sin Math.random (PRNG mulberry32
// con estado serializable en col.rngState). Todo JSON-serializable y determinista.
// Contrato v1: knowledge/contracts/antfarm-ants.md
// Contrato v2 (castas/camaras): knowledge/contracts/antfarm-castes.md
// TODO lo nuevo se activa SOLO si game.CASTES existe; sin esa clave -> v1 EXACTO.

import { cellAt, isPassable, depositPheromone, pheromoneAt, digProgress, CELL } from './world-core.mjs';

// Orden ortogonal fijo N, E, S, W (mismo criterio que world-core).
const NEIGHBORS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const MAX_DIGGERS = 3;
// Ticks sin acercarse al objetivo antes de que un digger abandone (solo CASTES). El
// paso-que-acerca (greedy) puede trabarse en geometrias concavas de un nido profundo;
// sin este escape los diggers ocupan sus cupos para siempre y la camara nunca completa.
const DIG_STALL_LIMIT = 40;

const mdist = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);

// PRNG mulberry32 con estado serializable en col.rngState (avanza en cada tirada).
function nextRand(col) {
  let a = col.rngState | 0;
  a = (a + 0x6D2B79F5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  col.rngState = a >>> 0;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// ---------------------------------------------------------------------------
// API publica
// ---------------------------------------------------------------------------

export function createColony({ seed }) {
  return { ants: [], eggs: [], nextId: 1, nameIdx: 0, rngState: (seed >>> 0) };
}

function makeAnt(col, game, x, y, state, caste) {
  const names = game.NAMES;
  const name = names[col.nameIdx % names.length];
  col.nameIdx += 1;
  const ant = { id: col.nextId++, name, x, y, state, carrying: false, dir: 0, move: 0, digTarget: null };
  if (caste) ant.caste = caste;
  return ant;
}

export function initColony(col, world, game) {
  const [nx, ny] = world.nest;
  col.nameIdx = 0;
  const caste = game.CASTES ? 'worker' : undefined;
  for (let i = 0; i < game.COLONY.startAnts; i++) {
    col.ants.push(makeAnt(col, game, nx, ny, 'inNest', caste));
  }
  if (game.CASTES) {
    if (!col.policy) col.policy = { soldierRatio: game.CASTES.soldierRatio };
    col.deaths = 0;
    col.chambers = [];
    col.age = 0;
  }
  if (game.QUEEN) ensureQueen(col, world, game);
}

// Migracion perezosa (patron ensureWeather): una colonia RESTAURADA de un save v1
// nunca paso por initColony. Con game.CASTES presente, reparamos los campos v2 que
// falten de forma determinista y SIN consumir PRNG (para no perturbar colonias nuevas).
function ensureCastes(col, game) {
  if (!col.policy) col.policy = { soldierRatio: game.CASTES.soldierRatio };
  if (col.deaths == null) col.deaths = 0;
  if (!col.chambers) col.chambers = [];
  if (col.age == null) col.age = 0;
  for (const a of col.ants) if (!a.caste) a.caste = 'worker';
  for (const e of col.eggs) if (!e.caste) e.caste = 'worker';
}

export function antInfo(col, id) {
  for (const a of col.ants) {
    if (a.id === id) return { name: a.name, state: a.state, x: a.x, y: a.y, carrying: a.carrying, caste: a.caste };
  }
  return null;
}

export function tickColony(col, world, game, dt) {
  const castes = !!game.CASTES;
  const hasQueen = !!game.QUEEN;
  if (castes) {
    ensureCastes(col, game);
    col.age += dt;
  }
  if (hasQueen) ensureQueen(col, world, game);
  for (let i = 0; i < col.ants.length; i++) {
    const ant = col.ants[i];
    if (castes && ant.caste === 'soldier') tickSoldier(col, world, game, dt, ant);
    else tickAnt(col, world, game, dt, ant);
  }
  if (castes) resolveCombat(col, world, game, dt);
  if (hasQueen) tickQueen(col, world, game, dt);
  if (castes) manageChambers(col, world, game);
  maybeDig(col, world, game, dt);
  reproduce(col, world, game, dt);
  if (castes) tendFungus(col, world, game, dt);
  hatchEggs(col, world, game, dt);
}

// ---------------------------------------------------------------------------
// Movimiento por hormiga obrera (reglas locales) — comportamiento v1 intacto
// ---------------------------------------------------------------------------

function tickAnt(col, world, game, dt, ant) {
  if (ant.state === 'digging' || ant.state === 'tending') return; // los progresan maybeDig / tendFungus
  updateThreat(world, ant);
  const flee = ant.state === 'fleeing';
  const speed = (flee || !ant.carrying) ? game.SPECIES.walkSpeed : game.SPECIES.carrySpeed;
  ant.move = (ant.move || 0) + speed * dt;
  let guard = 0;
  while (ant.move >= 1 && guard < 8) {
    ant.move -= 1;
    guard += 1;
    stepAnt(col, world, game, ant);
  }
}

function stepAnt(col, world, game, ant) {
  const cands = passableNeighbors(world, ant.x, ant.y);
  if (cands.length === 0) return;
  let choice;
  if (ant.state === 'fleeing') choice = chooseFlee(world, ant, cands);
  else if (ant.carrying) choice = weightedPick(col, world, game, ant, cands, 'home', true);
  else choice = weightedPick(col, world, game, ant, cands, 'food', false);
  ant.dir = choice.dir;
  ant.x = choice.x;
  ant.y = choice.y;
  depositTrails(world, game, ant);
  if (ant.carrying) tryDeliver(world, ant);
  else if (ant.state !== 'fleeing') tryPickup(world, ant);
  relabel(world, game, ant);
}

function passableNeighbors(world, x, y) {
  const out = [];
  for (let d = 0; d < 4; d++) {
    const nx = x + NEIGHBORS[d][0];
    const ny = y + NEIGHBORS[d][1];
    if (isPassable(world, nx, ny)) out.push({ x: nx, y: ny, dir: d });
  }
  return out;
}

// Eleccion de paso sesgada: peso = (1 + followBias*feromona), con inercia direccional
// fuerte (x3 seguir derecho) y, para el regreso, atraccion suave al nido (Manhattan).
function weightedPick(col, world, game, ant, cands, field, towardNest) {
  const bias = game.PHEROMONE.followBias;
  const nx = world.nest[0], ny = world.nest[1];
  const cur = towardNest ? mdist(ant.x, ant.y, nx, ny) : 0;
  const back = (ant.dir + 2) % 4;
  const weights = [];
  let total = 0;
  for (const c of cands) {
    let w = 1 + bias * pheromoneAt(world, field, c.x, c.y);
    if (c.dir === ant.dir) w *= 3;
    else if (c.dir === back) w *= 0.2;
    if (towardNest && mdist(c.x, c.y, nx, ny) < cur) w *= 4;
    weights.push(w);
    total += w;
  }
  let r = nextRand(col) * total;
  for (let i = 0; i < cands.length; i++) {
    r -= weights[i];
    if (r <= 0) return cands[i];
  }
  return cands[cands.length - 1];
}

function chooseFlee(world, ant, cands) {
  const t = nearestThreat(world, ant, 1e9);
  if (!t) return cands[0];
  let best = cands[0];
  let bestD = -1;
  for (const c of cands) {
    const d = mdist(c.x, c.y, t.x, t.y);
    if (d > bestD) { bestD = d; best = c; }
  }
  return best;
}

// Toda hormiga fuera del nido deposita 'home'; una CARRYING deposita ademas 'food'.
function depositTrails(world, game, ant) {
  const amt = game.PHEROMONE.deposit;
  if (cellAt(world, ant.x, ant.y) !== CELL.NEST) depositPheromone(world, 'home', ant.x, ant.y, amt);
  if (ant.carrying) depositPheromone(world, 'food', ant.x, ant.y, amt);
}

function tryPickup(world, ant) {
  for (let i = 0; i < world.food.length; i++) {
    const f = world.food[i];
    if (f.amount > 0 && mdist(ant.x, ant.y, f.x, f.y) <= 1) {
      f.amount -= 1;
      if (f.amount <= 0) world.food.splice(i, 1);
      ant.carrying = true;
      ant.state = 'carrying';
      return;
    }
  }
}

function tryDeliver(world, ant) {
  const [nx, ny] = world.nest;
  if (mdist(ant.x, ant.y, nx, ny) <= 1 || cellAt(world, ant.x, ant.y) === CELL.NEST) {
    world.foodStored += 1;
    ant.carrying = false;
    ant.state = 'foraging';
  }
}

function relabel(world, game, ant) {
  if (ant.state === 'fleeing' || ant.state === 'digging' || ant.carrying) return;
  if (cellAt(world, ant.x, ant.y) === CELL.NEST) ant.state = 'inNest';
  else if (pheromoneAt(world, 'food', ant.x, ant.y) > game.PHEROMONE.threshold) ant.state = 'following';
  else ant.state = 'foraging';
}

// ---------------------------------------------------------------------------
// Amenazas / huida (obreras) — v1 intacto
// ---------------------------------------------------------------------------

function nearestThreat(world, ant, maxD) {
  let best = null;
  let bd = maxD + 1;
  for (const t of world.threats) {
    const d = mdist(ant.x, ant.y, t.x, t.y);
    if (d < bd) { bd = d; best = t; }
  }
  return bd <= maxD ? best : null;
}

// Histeresis: entra en fleeing a dist<=6, la mantiene hasta alejarse >10, luego retoma.
function updateThreat(world, ant) {
  if (nearestThreat(world, ant, 6)) { ant.state = 'fleeing'; return; }
  if (ant.state === 'fleeing' && !nearestThreat(world, ant, 10)) {
    ant.state = ant.carrying ? 'carrying' : 'foraging';
  }
}

// ---------------------------------------------------------------------------
// SOLDADO (solo con game.CASTES): patrulla el nido y ataca amenazas.
// Jamas foraging/following/carrying/digging/tending — solo patrolling/attacking.
// ---------------------------------------------------------------------------

function tickSoldier(col, world, game, dt, ant) {
  const t = nearestThreat(world, ant, 1e9);
  if (t && mdist(ant.x, ant.y, t.x, t.y) <= 1) {
    ant.state = 'attacking';
    t.hp = (t.hp ?? game.THREATCFG.hp) - game.CASTES.soldierPower * dt;
    return; // planta y muerde; no se mueve
  }
  ant.state = t ? 'attacking' : 'patrolling';
  ant.move = (ant.move || 0) + game.CASTES.soldierSpeed * dt;
  let guard = 0;
  while (ant.move >= 1 && guard < 8) {
    ant.move -= 1;
    guard += 1;
    stepSoldier(col, world, game, ant, t);
  }
}

function stepSoldier(col, world, game, ant, threat) {
  const cands = passableNeighbors(world, ant.x, ant.y);
  if (cands.length === 0) return;
  const c = threat ? stepToward(cands, threat.x, threat.y) : patrolStep(col, world, game, ant, cands);
  ant.dir = c.dir;
  ant.x = c.x;
  ant.y = c.y;
}

// Regla local: paso que reduce la distancia Manhattan al objetivo (sin pathfinding global).
function stepToward(cands, tx, ty) {
  let best = cands[0];
  let bd = mdist(best.x, best.y, tx, ty);
  for (const c of cands) {
    const d = mdist(c.x, c.y, tx, ty);
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}

// Paseo PRNG acotado al patrolRadius del nido (si se aleja, vuelve).
function patrolStep(col, world, game, ant, cands) {
  const nx = world.nest[0], ny = world.nest[1];
  if (mdist(ant.x, ant.y, nx, ny) >= game.CASTES.patrolRadius) return stepToward(cands, nx, ny);
  return cands[Math.floor(nextRand(col) * cands.length)];
}

// Amenaza letal: cada killSec una amenaza viva mata 1 no-soldado a dist<=killRadius
// (la de menor id). Las amenazas con hp<=0 (mordidas por soldado) se remueven.
function resolveCombat(col, world, game, dt) {
  const T = game.THREATCFG;
  const alive = [];
  for (const t of world.threats) {
    if ((t.hp ?? T.hp) <= 0) continue; // destruida por soldado
    applyKill(col, game, dt, t);
    alive.push(t);
  }
  world.threats = alive;
}

function applyKill(col, game, dt, t) {
  const T = game.THREATCFG;
  t.killAcc = (t.killAcc ?? T.killSec) + dt; // primer golpe apenas aparece la amenaza
  while (t.killAcc >= T.killSec) {
    t.killAcc -= T.killSec;
    killOneVictim(col, t, T.killRadius);
  }
}

function killOneVictim(col, t, killRadius) {
  for (let i = 0; i < col.ants.length; i++) {
    const a = col.ants[i];
    if (a.caste === 'soldier') continue;
    if (mdist(a.x, a.y, t.x, t.y) <= killRadius) {
      col.ants.splice(i, 1);
      col.deaths += 1;
      return;
    }
  }
}

// ---------------------------------------------------------------------------
// LA REINA (solo con game.QUEEN): puesta centralizada, upkeep, invasion reptante
// y reemplazo cozy. col.queen es dato plano {x, y, hp, alive, replacingLeft}.
// Migracion perezosa como ensureCastes: un save sin reina la instala sin lanzar.
// ---------------------------------------------------------------------------

function ensureQueen(col, world, game) {
  if (col.queen) return;
  col.queen = { x: world.nest[0], y: world.nest[1], hp: game.QUEEN.hp, alive: true, replacingLeft: 0 };
}

function tickQueen(col, world, game, dt) {
  const q = col.queen;
  if (q.alive) queenUpkeep(world, game, dt);
  for (const t of world.threats) {
    moveThreat(col, world, game, dt, t);
    if (q.alive && mdist(t.x, t.y, q.x, q.y) <= 1) damageQueen(game, dt, t, q);
  }
  if (!q.alive) reviveMaybe(col, world, game, q, dt);
}

// La reina come de la despensa por hora de juego, con piso exacto en 0 (cozy: no
// muere de hambre, la puesta solo se pausa cuando la despensa llega a 0).
function queenUpkeep(world, game, dt) {
  const cost = game.QUEEN.upkeepPerHour * (dt / game.SIM.dayLengthSec * 24);
  world.foodStored = Math.max(0, world.foodStored - cost);
}

// Cada amenaza viva repta hacia el nido a THREATCFG.moveSpeed celdas/seg reutilizando
// moveToward (paso-que-acerca greedy + escape aleatorio anti-atasco). Planta al llegar.
function moveThreat(col, world, game, dt, t) {
  const nx = world.nest[0], ny = world.nest[1];
  t.moveAcc = (t.moveAcc || 0) + game.THREATCFG.moveSpeed * dt;
  let guard = 0;
  while (t.moveAcc >= 1 && guard < 8) {
    t.moveAcc -= 1;
    guard += 1;
    if (mdist(t.x, t.y, nx, ny) <= 1) break;
    moveToward(col, world, t, nx, ny);
  }
}

// Amenaza a dist<=1 de la reina: un golpe (hp-1) por cada killSec (acumulador propio,
// primer golpe apenas llega). hp<=0 -> muere y arranca replacingLeft.
function damageQueen(game, dt, t, q) {
  const T = game.THREATCFG;
  t.qAcc = (t.qAcc ?? T.killSec) + dt;
  while (t.qAcc >= T.killSec && q.hp > 0) {
    t.qAcc -= T.killSec;
    q.hp -= 1;
    if (q.hp <= 0) { q.hp = 0; q.alive = false; q.replacingLeft = game.QUEEN.replacementSec; }
  }
}

// Reemplazo: replacingLeft baja con dt (jamas negativo); al agotarse Y con despensa
// (>0) la colonia cria una reina nueva (hp completo, en el nido) y la puesta se reanuda.
function reviveMaybe(col, world, game, q, dt) {
  q.replacingLeft = Math.max(0, q.replacingLeft - dt);
  if (q.replacingLeft > 0 || world.foodStored <= 0) return;
  q.hp = game.QUEEN.hp;
  q.alive = true;
  q.x = world.nest[0];
  q.y = world.nest[1];
}

// ---------------------------------------------------------------------------
// Excavacion (expansion del hormiguero + camaras) — v1 intacto sin CASTES
// ---------------------------------------------------------------------------

function maybeDig(col, world, game, dt) {
  let diggers = 0;
  for (const a of col.ants) {
    if (a.state === 'digging') { progressDig(col, world, game, dt, a); diggers += 1; }
  }
  if (col.ants.length <= game.COLONY.startAnts || diggers >= MAX_DIGGERS) return;
  const ant = pickIdleNearNest(col, world);
  if (!ant) return;
  const target = nextDigTarget(col, world, game);
  if (!target) return;
  ant.state = 'digging';
  ant.digTarget = target;
  if (game.CASTES) { ant.digBest = mdist(ant.x, ant.y, target[0], target[1]); ant.digStall = 0; }
}

// Con camara pendiente, los diggers atacan sus celdas; si no, expansion v1.
function nextDigTarget(col, world, game) {
  if (game.CASTES && col.pending) {
    const cell = firstDiggableCell(world, col.pending.cells);
    if (cell) return cell;
  }
  return findDigTarget(world);
}

function progressDig(col, world, game, dt, ant) {
  const t = ant.digTarget;
  if (!t || cellAt(world, t[0], t[1]) !== CELL.SOIL) {
    ant.state = 'foraging';
    ant.digTarget = null;
    return;
  }
  if (mdist(ant.x, ant.y, t[0], t[1]) > 1) {
    moveToward(col, world, ant, t[0], t[1]);
    if (game.CASTES) trackDigStall(ant, t);
    return;
  }
  if (game.CASTES) { ant.digStall = 0; ant.digBest = 0; }
  if (digProgress(world, t[0], t[1], game.SPECIES.walkSpeed * dt)) {
    ant.state = 'foraging';
    ant.digTarget = null;
  }
}

// Abandona el objetivo si el digger no logra acercarse en DIG_STALL_LIMIT ticks
// (greedy trabado): libera el cupo para reintentar desde otra hormiga/celda.
function trackDigStall(ant, t) {
  const d = mdist(ant.x, ant.y, t[0], t[1]);
  if (d < (ant.digBest == null ? Infinity : ant.digBest)) { ant.digBest = d; ant.digStall = 0; return; }
  ant.digStall = (ant.digStall || 0) + 1;
  if (ant.digStall > DIG_STALL_LIMIT) { ant.state = 'foraging'; ant.digTarget = null; ant.digStall = 0; ant.digBest = 0; }
}

function moveToward(col, world, ant, tx, ty) {
  const cands = passableNeighbors(world, ant.x, ant.y);
  if (cands.length === 0) return;
  const cur = mdist(ant.x, ant.y, tx, ty);
  let pick = null;
  for (const c of cands) if (mdist(c.x, c.y, tx, ty) < cur) { pick = c; break; }
  const c = pick || cands[Math.floor(nextRand(col) * cands.length)];
  ant.dir = c.dir;
  ant.x = c.x;
  ant.y = c.y;
}

function pickIdleNearNest(col, world) {
  for (const a of col.ants) {
    if (a.caste === 'soldier') continue;
    if (a.state === 'digging' || a.state === 'fleeing' || a.state === 'tending' || a.carrying) continue;
    if (mdist(a.x, a.y, world.nest[0], world.nest[1]) <= 2) return a;
  }
  return null;
}

function bordersNetwork(world, x, y) {
  for (const [dx, dy] of NEIGHBORS) {
    const c = cellAt(world, x + dx, y + dy);
    if (c === CELL.NEST || c === CELL.TUNNEL) return true;
  }
  return false;
}

// Heuristica local del nido: primer SOIL frontera (adyacente a la red de tuneles/camara).
function findDigTarget(world) {
  const [nx, ny] = world.nest;
  const y1 = Math.min(world.h - 1, ny + 8);
  for (let y = world.surfaceRows; y <= y1; y++) {
    for (let x = nx - 8; x <= nx + 8; x++) {
      if (cellAt(world, x, y) === CELL.SOIL && bordersNetwork(world, x, y)) return [x, y];
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// CAMARAS especializadas (solo con game.CASTES): emergen al cruzar atAnts.
// ---------------------------------------------------------------------------

function manageChambers(col, world, game) {
  if (!col.pending) startChamber(col, world, game);
  if (col.pending && allPassable(world, col.pending.cells)) {
    col.chambers.push({ type: col.pending.type, cells: col.pending.cells });
    col.pending = null;
  }
}

function startChamber(col, world, game) {
  for (const cfg of game.CHAMBERS) {
    if (col.ants.length < cfg.atAnts) continue;
    if (hasChamber(col, cfg.type)) continue;
    const cells = findChamberBlock(world, cfg.w, cfg.h);
    if (cells) col.pending = { type: cfg.type, cells };
    return; // una camara en curso a la vez
  }
}

// Bloque w x h de SOIL contiguo a la red del nido, ubicacion determinista
// (escaneo desde la superficie hacia abajo, centrado en el nido).
function findChamberBlock(world, w, h) {
  const nx = world.nest[0];
  for (let y = world.surfaceRows; y <= world.h - h; y++) {
    for (let x = nx - 8; x + w - 1 <= nx + 8; x++) {
      if (x < 0) continue;
      if (blockAllSoil(world, x, y, w, h) && blockBordersNetwork(world, x, y, w, h)) {
        return rectCells(x, y, w, h);
      }
    }
  }
  return null;
}

function blockAllSoil(world, x0, y0, w, h) {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      if (cellAt(world, x, y) !== CELL.SOIL) return false;
    }
  }
  return true;
}

function blockBordersNetwork(world, x0, y0, w, h) {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      if (bordersNetwork(world, x, y)) return true;
    }
  }
  return false;
}

function rectCells(x0, y0, w, h) {
  const cells = [];
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) cells.push([x, y]);
  }
  return cells;
}

// Celda de camara a excavar: la SOIL frontera (adyacente a la red) MAS CERCANA al nido.
// Cavar de cerca hacia afuera mantiene el frente contiguo y alcanzable por el paso-que-
// acerca de los diggers (si se elige una celda que exige rodeo, el greedy nunca llega y
// el digger queda trabado ocupando su cupo para siempre -> camara eterna).
function firstDiggableCell(world, cells) {
  const nx = world.nest[0], ny = world.nest[1];
  let best = null, bd = Infinity;
  for (const c of cells) {
    if (cellAt(world, c[0], c[1]) === CELL.SOIL && bordersNetwork(world, c[0], c[1])) {
      const d = mdist(c[0], c[1], nx, ny);
      if (d < bd) { bd = d; best = c; }
    }
  }
  return best ? [best[0], best[1]] : null;
}

function allPassable(world, cells) {
  for (const c of cells) if (!isPassable(world, c[0], c[1])) return false;
  return true;
}

function hasChamber(col, type) {
  for (const c of col.chambers) if (c.type === type) return true;
  return false;
}

function findChamber(col, type) {
  for (const c of col.chambers) if (c.type === type) return c;
  return null;
}

function chamberCfg(game, type) {
  for (const c of game.CHAMBERS) if (c.type === type) return c;
  return null;
}

// Hongal: obreras ociosas cuidan (hasta tendersNeeded+1); con >= tendersNeeded
// el cultivo produce comida subterranea.
function tendFungus(col, world, game, dt) {
  const ch = findChamber(col, 'fungus');
  if (!ch) return;
  const cfg = chamberCfg(game, 'fungus');
  const want = cfg.tendersNeeded + 1;
  let tenders = countTenders(col);
  for (let i = 0; i < col.ants.length && tenders < want; i++) {
    const a = col.ants[i];
    if (isIdleWorker(a)) { assignTending(a, ch); tenders += 1; }
  }
  if (tenders >= cfg.tendersNeeded) {
    world.foodStored += cfg.ratePerHour * (dt / game.SIM.dayLengthSec * 24);
  }
}

function countTenders(col) {
  let n = 0;
  for (const a of col.ants) if (a.state === 'tending') n += 1;
  return n;
}

function isIdleWorker(a) {
  if (a.caste === 'soldier') return false;
  return a.state === 'foraging' || a.state === 'inNest' || a.state === 'following';
}

function assignTending(a, ch) {
  a.state = 'tending';
  a.carrying = false;
  a.digTarget = null;
  a.x = ch.cells[0][0];
  a.y = ch.cells[0][1];
}

// ---------------------------------------------------------------------------
// Crecimiento de la colonia (huevos -> obreras/soldado)
// ---------------------------------------------------------------------------

// Condicion de puesta. Con game.QUEEN la puesta es DE la reina: exige reina VIVA y
// despensa > 0 (la reina come de la misma despensa via upkeep, por eso el umbral es
// cualquier resto positivo y el costo se descuenta con piso 0). Sin reina, la cadencia
// v1/v2 intacta: hace falta al menos larvaFoodCost acumulado.
function canLay(col, world, game) {
  if (game.QUEEN) return !!(col.queen && col.queen.alive && world.foodStored > 0);
  return world.foodStored >= game.COLONY.larvaFoodCost;
}

// v1: un huevo a la vez (la incubacion pacea el gasto). Con guarderia (CASTES) la
// puesta se libera a una nidada (varios huevos en incubacion simultanea).
function reproduce(col, world, game, dt) {
  const C = game.COLONY;
  if (col.eggs.length > 0) return;
  if (game.CASTES && world.threats.length > 0) return; // amenaza viva: el asedio frena la cria
  if (!canLay(col, world, game)) return;
  if (col.ants.length + col.eggs.length >= C.maxAnts) return;
  world.foodStored = Math.max(0, world.foodStored - C.larvaFoodCost); // piso 0: la despensa jamas es negativa
  const q = game.QUEEN ? col.queen : null;
  const egg = { tLeft: eggIncubation(col, game, dt), x: q ? q.x : world.nest[0], y: q ? q.y : world.nest[1] };
  if (game.CASTES) egg.caste = nextRand(col) < col.policy.soldierRatio ? 'soldier' : 'worker';
  col.eggs.push(egg);
}

// La guarderia acelera la incubacion (tope eggSec * eggMul) y ademas SINCRONIZA la
// cria: los huevos eclosionan en una cadencia estable (multiplos de eggSec*eggMul de
// col.age), como la puesta sincronizada real de un hormiguero. tLeft <= eggSec*eggMul.
function eggIncubation(col, game, dt) {
  if (game.CASTES) {
    const cfg = chamberCfg(game, 'nursery');
    if (cfg && hasChamber(col, 'nursery')) {
      const period = game.COLONY.eggSec * cfg.eggMul;
      // +dt compensa el decremento del mismo tick de puesta: la eclosion cae en la grilla.
      return period - ((col.age || 0) % period) + dt;
    }
  }
  return game.COLONY.eggSec;
}

function hatchEggs(col, world, game, dt) {
  const remain = [];
  for (const e of col.eggs) {
    e.tLeft -= dt;
    if (e.tLeft <= 0) col.ants.push(makeAnt(col, game, e.x, e.y, hatchState(e), e.caste));
    else remain.push(e);
  }
  col.eggs = remain;
}

function hatchState(e) {
  return e.caste === 'soldier' ? 'patrolling' : 'inNest';
}
