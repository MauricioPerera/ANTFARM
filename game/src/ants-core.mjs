// ants-core: comportamientos LOCALES de hormigas que producen EMERGENCIA de rastros.
// ESM PURO: unico import = ./world-core.mjs. Sin Date, sin Math.random (PRNG mulberry32
// con estado serializable en col.rngState). Todo JSON-serializable y determinista.
// Contrato: knowledge/contracts/antfarm-ants.md

import { cellAt, isPassable, depositPheromone, pheromoneAt, digProgress, CELL } from './world-core.mjs';

// Orden ortogonal fijo N, E, S, W (mismo criterio que world-core).
const NEIGHBORS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const MAX_DIGGERS = 3;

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

function makeAnt(col, game, x, y, state) {
  const names = game.NAMES;
  const name = names[col.nameIdx % names.length];
  col.nameIdx += 1;
  return { id: col.nextId++, name, x, y, state, carrying: false, dir: 0, move: 0, digTarget: null };
}

export function initColony(col, world, game) {
  const [nx, ny] = world.nest;
  col.nameIdx = 0;
  for (let i = 0; i < game.COLONY.startAnts; i++) {
    col.ants.push(makeAnt(col, game, nx, ny, 'inNest'));
  }
}

export function antInfo(col, id) {
  for (const a of col.ants) {
    if (a.id === id) return { name: a.name, state: a.state, x: a.x, y: a.y, carrying: a.carrying };
  }
  return null;
}

export function tickColony(col, world, game, dt) {
  for (let i = 0; i < col.ants.length; i++) tickAnt(col, world, game, dt, col.ants[i]);
  maybeDig(col, world, game, dt);
  reproduce(col, world, game);
  hatchEggs(col, world, game, dt);
}

// ---------------------------------------------------------------------------
// Movimiento por hormiga (reglas locales)
// ---------------------------------------------------------------------------

function tickAnt(col, world, game, dt, ant) {
  if (ant.state === 'digging') return; // lo progresa maybeDig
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
// Amenazas / huida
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
// Excavacion (expansion del hormiguero)
// ---------------------------------------------------------------------------

function maybeDig(col, world, game, dt) {
  let diggers = 0;
  for (const a of col.ants) {
    if (a.state === 'digging') { progressDig(col, world, game, dt, a); diggers += 1; }
  }
  if (col.ants.length <= game.COLONY.startAnts || diggers >= MAX_DIGGERS) return;
  const ant = pickIdleNearNest(col, world);
  if (!ant) return;
  const target = findDigTarget(world);
  if (!target) return;
  ant.state = 'digging';
  ant.digTarget = target;
}

function progressDig(col, world, game, dt, ant) {
  const t = ant.digTarget;
  if (!t || cellAt(world, t[0], t[1]) !== CELL.SOIL) {
    ant.state = 'foraging';
    ant.digTarget = null;
    return;
  }
  if (mdist(ant.x, ant.y, t[0], t[1]) > 1) { moveToward(col, world, ant, t[0], t[1]); return; }
  if (digProgress(world, t[0], t[1], game.SPECIES.walkSpeed * dt)) {
    ant.state = 'foraging';
    ant.digTarget = null;
  }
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
    if (a.state === 'digging' || a.state === 'fleeing' || a.carrying) continue;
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
// Crecimiento de la colonia (huevos -> obreras)
// ---------------------------------------------------------------------------

// Un huevo a la vez (la incubacion pacea el gasto: la comida entregada se acumula).
function reproduce(col, world, game) {
  const C = game.COLONY;
  if (col.eggs.length > 0) return;
  if (world.foodStored < C.larvaFoodCost) return;
  if (col.ants.length + col.eggs.length >= C.maxAnts) return;
  world.foodStored -= C.larvaFoodCost;
  col.eggs.push({ tLeft: C.eggSec, x: world.nest[0], y: world.nest[1] });
}

function hatchEggs(col, world, game, dt) {
  const remain = [];
  for (const e of col.eggs) {
    e.tLeft -= dt;
    if (e.tLeft <= 0) col.ants.push(makeAnt(col, game, e.x, e.y, 'inNest'));
    else remain.push(e);
  }
  col.eggs = remain;
}
