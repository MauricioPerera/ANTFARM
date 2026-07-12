// Tests CONGELADOS (oraculo del PM) para game/src/ants-core.mjs
// (comportamientos de hormigas y EMERGENCIA de rastros: el corazon de ANTFARM).
// NO EDITAR: el contrato knowledge/contracts/antfarm-ants.md sella este archivo por hash.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createWorld, cellAt, isPassable, placeFood, placeThreat, pheromoneAt, tickWorld, CELL,
} from '../../game/src/world-core.mjs';
import { createColony, initColony, tickColony, antInfo } from '../../game/src/ants-core.mjs';

// Fixture generoso para emergencia RAPIDA y testeable: deposito fuerte, evaporacion lenta,
// mundo minimo del perfil (48x32), nido con tunel inicial en x=24, comida cerca de la boca.
function fakeGame() {
  return {
    TERRAIN: { w: 48, h: 32, surfaceRows: 4, digSec: 2, threatSec: 20, nest: [24, 10] },
    PHEROMONE: { evapRate: 0.04, diffuseRate: 0.1, deposit: 1, threshold: 0.05, followBias: 3 },
    SPECIES: { walkSpeed: 3, carrySpeed: 2.2, carryCapacity: 1, hungerSec: 9999 },
    COLONY: { startAnts: 10, maxAnts: 400, larvaFoodCost: 2, eggSec: 6 },
    SIM: { dayLengthSec: 240 },
    NAMES: Array.from({ length: 30 }, (_, i) => 'H' + i),
    TEXTS: {},
  };
}
const VALID_STATES = new Set(['inNest', 'foraging', 'following', 'carrying', 'digging', 'fleeing']);
function makeAll(seed = 7) {
  const game = fakeGame();
  const world = createWorld({ game, seed });
  const col = createColony({ seed });
  initColony(col, world, game);
  return { game, world, col };
}
function run(col, world, game, seconds, step = 0.25, onSample) {
  for (let s = 0; s < seconds; s += step) {
    tickWorld(world, game, step);
    tickColony(col, world, game, step);
    if (onSample) onSample(s);
  }
}
const dist = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);

test('initColony: obreras con nombre unico, estado valido, nacidas en el nido', () => {
  const { game, world, col } = makeAll();
  assert.equal(col.ants.length, game.COLONY.startAnts);
  const names = new Set();
  for (const a of col.ants) {
    const info = antInfo(col, a.id);
    assert.ok(typeof info.name === 'string' && info.name.length > 0);
    names.add(info.name);
    assert.ok(VALID_STATES.has(info.state), 'estado invalido: ' + info.state);
    assert.ok(typeof info.x === 'number' && typeof info.y === 'number');
    assert.ok(dist([Math.round(info.x), Math.round(info.y)], game.TERRAIN.nest) <= 4, 'nacen en/junto al nido');
    assert.equal(info.carrying, false);
  }
  assert.equal(names.size, col.ants.length, 'nombres unicos mientras alcance el pool');
  assert.ok(JSON.parse(JSON.stringify(col)), 'colonia 100% JSON-serializable');
});

test('EMERGENCIA: con comida alcanzable se entrega al nido y se forma un rastro conectado que se refuerza', () => {
  const { game, world, col } = makeAll(11);
  const sr = game.TERRAIN.surfaceRows;
  const foodX = game.TERRAIN.nest[0] + 7;
  assert.equal(placeFood(world, foodX, sr - 1, 400).ok, true);
  // ventana 1
  run(col, world, game, 240);
  const stored1 = world.foodStored;
  assert.ok(stored1 >= 3, `en 240 s deben llegar entregas al nido (hubo ${stored1})`);
  // rastro conectado nido->comida por celdas con feromona 'food' sobre threshold
  const thr = game.PHEROMONE.threshold;
  const seen = new Set();
  const q = [[game.TERRAIN.nest[0], game.TERRAIN.nest[1]]];
  let reachedFood = false;
  while (q.length) {
    const [cx, cy] = q.shift();
    const k = cx + ',' + cy;
    if (seen.has(k)) continue;
    seen.add(k);
    if (dist([cx, cy], [foodX, sr - 1]) <= 2) { reachedFood = true; break; }
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= world.w || ny >= world.h) continue;
      if (!isPassable(world, nx, ny)) continue;
      const nearNest = dist([nx, ny], game.TERRAIN.nest) <= 2;
      if (nearNest || pheromoneAt(world, 'food', nx, ny) > thr) q.push([nx, ny]);
    }
  }
  assert.ok(reachedFood, 'debe existir un camino de feromona food sobre threshold entre nido y comida');
  // ventana 2: el rastro reforzado rinde al menos comparable (la autopista funciona)
  run(col, world, game, 240);
  const stored2 = world.foodStored - stored1;
  assert.ok(stored2 >= stored1 * 0.8, `el rastro reforzado no puede rendir mucho menos (v1=${stored1}, v2=${stored2})`);
  // hubo hormigas en estados de forrajeo/carga durante la corrida
  const states = new Set(col.ants.map(a => antInfo(col, a.id).state));
  assert.ok([...states].every(s => VALID_STATES.has(s)));
});

test('crecimiento: la comida entregada se convierte en huevos y obreras nuevas, sin pasar maxAnts', () => {
  const { game, world, col } = makeAll(13);
  const sr = game.TERRAIN.surfaceRows;
  placeFood(world, game.TERRAIN.nest[0] + 5, sr - 1, 400);
  placeFood(world, game.TERRAIN.nest[0] - 5, sr - 1, 400);
  const ants0 = col.ants.length;
  let sawEgg = false;
  run(col, world, game, 480, 0.25, () => { if (col.eggs.length > 0) sawEgg = true; });
  assert.ok(sawEgg, 'con entregas debe haber huevos en incubacion');
  assert.ok(col.ants.length > ants0, `la colonia debe crecer (antes ${ants0}, ahora ${col.ants.length})`);
  assert.ok(col.ants.length <= game.COLONY.maxAnts);
  // el costo se paga: cada huevo+obrera nueva salio de comida entregada
  assert.ok(world.foodStored >= 0, 'foodStored jamas negativo');
});

test('amenaza: las hormigas cercanas huyen (se alejan) y luego retoman', () => {
  const { game, world, col } = makeAll(17);
  const sr = game.TERRAIN.surfaceRows;
  placeFood(world, game.TERRAIN.nest[0] + 7, sr - 1, 400);
  run(col, world, game, 180); // que haya trafico en superficie
  const surfaceAnts = col.ants.filter(a => { const i = antInfo(col, a.id); return i.y < sr; });
  if (surfaceAnts.length === 0) assert.fail('setup: debe haber hormigas en superficie con trafico establecido');
  const target = antInfo(col, surfaceAnts[0].id);
  const tx = Math.round(target.x), ty = sr - 1;
  assert.equal(placeThreat(world, tx, ty).ok, true);
  let sawFleeing = false;
  const d0 = new Map(surfaceAnts.map(a => { const i = antInfo(col, a.id); return [a.id, dist([i.x, i.y], [tx, ty])]; }));
  run(col, world, game, 6, 0.25, () => {
    for (const a of col.ants) if (antInfo(col, a.id).state === 'fleeing') sawFleeing = true;
  });
  assert.ok(sawFleeing, 'alguna hormiga cercana debe entrar en fleeing');
  // las que estaban cerca terminan en promedio mas lejos de la amenaza
  const near0 = [...d0.entries()].filter(([, d]) => d <= 6);
  if (near0.length > 0) {
    const avg0 = near0.reduce((s, [, d]) => s + d, 0) / near0.length;
    const avg1 = near0.reduce((s, [id]) => { const i = antInfo(col, id); return s + dist([i.x, i.y], [tx, ty]); }, 0) / near0.length;
    assert.ok(avg1 > avg0, `las cercanas deben alejarse (antes ${avg0.toFixed(1)}, despues ${avg1.toFixed(1)})`);
  }
});

test('excavacion: con la colonia creciendo, el hormiguero se expande (mas tuneles que al inicio)', () => {
  const { game, world, col } = makeAll(19);
  const countTunnels = () => {
    let n = 0;
    for (let x = 0; x < world.w; x++) for (let y = 0; y < world.h; y++) if (cellAt(world, x, y) === CELL.TUNNEL) n++;
    return n;
  };
  const t0 = countTunnels();
  placeFood(world, game.TERRAIN.nest[0] + 5, game.TERRAIN.surfaceRows - 1, 400);
  placeFood(world, game.TERRAIN.nest[0] - 5, game.TERRAIN.surfaceRows - 1, 400);
  run(col, world, game, 600);
  assert.ok(col.ants.length > game.COLONY.startAnts, 'setup: la colonia debio crecer');
  assert.ok(countTunnels() > t0, `el hormiguero debe expandirse (tuneles antes ${t0}, ahora ${countTunnels()})`);
});

test('determinismo y persistencia: misma semilla identico; round-trip (world+colonia) continua identico', () => {
  const game = fakeGame();
  const runAll = () => {
    const world = createWorld({ game, seed: 23 });
    const col = createColony({ seed: 23 });
    initColony(col, world, game);
    placeFood(world, game.TERRAIN.nest[0] + 6, game.TERRAIN.surfaceRows - 1, 100);
    run(col, world, game, 120);
    return JSON.stringify({ world, col });
  };
  assert.equal(runAll(), runAll(), 'misma semilla, misma colonia exacta');
  const world = createWorld({ game, seed: 29 });
  const col = createColony({ seed: 29 });
  initColony(col, world, game);
  placeFood(world, game.TERRAIN.nest[0] + 6, game.TERRAIN.surfaceRows - 1, 100);
  run(col, world, game, 60);
  const world2 = JSON.parse(JSON.stringify(world));
  const col2 = JSON.parse(JSON.stringify(col));
  for (let s = 0; s < 60; s += 0.25) {
    tickWorld(world, game, 0.25); tickColony(col, world, game, 0.25);
    tickWorld(world2, game, 0.25); tickColony(col2, world2, game, 0.25);
  }
  assert.equal(JSON.stringify({ world, col }), JSON.stringify({ world: world2, col: col2 }), 'divergencia tras round-trip');
});
