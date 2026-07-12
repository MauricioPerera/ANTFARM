// Tests CONGELADOS (oraculo del PM) para las castas y camaras de game/src/ants-core.mjs
// (obreras vs soldado, amenazas letales con combate, guarderia y cultivo de hongos).
// NO EDITAR: el contrato knowledge/contracts/antfarm-castes.md sella este archivo por hash.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createWorld, isPassable, placeFood, placeThreat, tickWorld,
} from '../../game/src/world-core.mjs';
import { createColony, initColony, tickColony, antInfo } from '../../game/src/ants-core.mjs';

function fakeGame() {
  return {
    TERRAIN: { w: 48, h: 32, surfaceRows: 4, digSec: 2, threatSec: 30, nest: [24, 10] },
    PHEROMONE: { evapRate: 0.04, diffuseRate: 0.1, deposit: 1, threshold: 0.05, followBias: 3 },
    SPECIES: { walkSpeed: 3, carrySpeed: 2.2, carryCapacity: 1, hungerSec: 9999 },
    COLONY: { startAnts: 10, maxAnts: 400, larvaFoodCost: 2, eggSec: 6 },
    SIM: { dayLengthSec: 240 },
    NAMES: Array.from({ length: 60 }, (_, i) => 'H' + i),
    TEXTS: {},
    CASTES: { soldierRatio: 0.15, soldierSpeed: 2.6, soldierPower: 1.5, patrolRadius: 8 },
    THREATCFG: { hp: 6, killRadius: 3, killSec: 3 },
    CHAMBERS: [
      { type: 'nursery', atAnts: 14, w: 4, h: 3, eggMul: 0.5 },
      { type: 'fungus', atAnts: 18, w: 4, h: 3, ratePerHour: 60, tendersNeeded: 1 },
    ],
  };
}
const NEW_STATES = new Set(['inNest', 'foraging', 'following', 'carrying', 'digging', 'fleeing', 'patrolling', 'attacking', 'tending']);
function makeAll(seed = 7, soldierRatio) {
  const game = fakeGame();
  const world = createWorld({ game, seed });
  const col = createColony({ seed });
  initColony(col, world, game);
  if (soldierRatio !== undefined) col.policy.soldierRatio = soldierRatio;
  return { game, world, col };
}
function run(col, world, game, seconds, step = 0.25, onSample) {
  for (let s = 0; s < seconds; s += step) {
    tickWorld(world, game, step);
    tickColony(col, world, game, step);
    if (onSample) onSample(s);
  }
}
function feed(world, game, piles = [[7], [5], [-6]]) {
  const sr = game.TERRAIN.surfaceRows;
  for (const [dx] of piles) placeFood(world, game.TERRAIN.nest[0] + dx, sr - 1, 400);
}
const counts = col => {
  const c = { worker: 0, soldier: 0 };
  for (const a of col.ants) c[a.caste] = (c[a.caste] || 0) + 1;
  return c;
};

test('castas: init instala policy y todas las fundadoras son obreras; los estados son validos', () => {
  const { game, world, col } = makeAll();
  assert.equal(col.policy.soldierRatio, game.CASTES.soldierRatio, 'policy.soldierRatio arranca del dato');
  assert.equal(col.deaths, 0);
  assert.deepEqual(col.chambers, []);
  for (const a of col.ants) {
    assert.equal(a.caste, 'worker', 'las fundadoras son obreras');
    assert.ok(NEW_STATES.has(antInfo(col, a.id).state));
  }
  assert.ok(JSON.parse(JSON.stringify(col)), 'serializable');
  feed(world, game);
  run(col, world, game, 60);
  for (const a of col.ants) assert.ok(NEW_STATES.has(antInfo(col, a.id).state), 'estado invalido: ' + antInfo(col, a.id).state);
});

test('division del trabajo: con ratio alto nacen soldado que patrullan y JAMAS forrajean ni cargan', () => {
  const { game, world, col } = makeAll(11, 0.6);
  feed(world, game);
  let violacion = null;
  run(col, world, game, 420, 0.25, () => {
    for (const a of col.ants) {
      if (a.caste !== 'soldier') continue;
      const st = antInfo(col, a.id).state;
      if (st === 'carrying' || st === 'foraging' || st === 'following' || st === 'digging' || st === 'tending') violacion = st;
    }
  });
  assert.equal(violacion, null, 'una soldado hizo trabajo de obrera: ' + violacion);
  const c = counts(col);
  assert.ok(c.soldier >= 2, `con ratio 0.6 y crecimiento deben nacer soldado (hay ${c.soldier})`);
  // patrullan cerca del nido (radio de datos, con margen)
  for (const a of col.ants) {
    if (a.caste !== 'soldier') continue;
    const d = Math.abs(a.x - game.TERRAIN.nest[0]) + Math.abs(a.y - game.TERRAIN.nest[1]);
    assert.ok(d <= game.CASTES.patrolRadius * 2 + 4, `soldado lejos del nido (d=${d})`);
  }
});

test('tension emergente: mismo escenario, ratio 0 crece mas que ratio 0.6 (sin penalizacion artificial)', () => {
  const civil = makeAll(13, 0);
  feed(civil.world, civil.game);
  run(civil.col, civil.world, civil.game, 600);
  const militar = makeAll(13, 0.6);
  feed(militar.world, militar.game);
  run(militar.col, militar.world, militar.game, 600);
  assert.ok(civil.col.ants.length > militar.col.ants.length,
    `sin soldado debe crecer mas (civil=${civil.col.ants.length}, militar=${militar.col.ants.length})`);
});

test('combate: sin soldado la amenaza mata obreras; con soldado la amenaza muere antes de expirar', () => {
  // sin soldado: la amenaza cobra victimas
  const a = makeAll(17, 0);
  feed(a.world, a.game);
  run(a.col, a.world, a.game, 180); // trafico en superficie
  const sr = a.game.TERRAIN.surfaceRows;
  placeThreat(a.world, a.game.TERRAIN.nest[0] + 4, sr - 1);
  const antes = a.col.ants.length;
  run(a.col, a.world, a.game, a.game.TERRAIN.threatSec - 2);
  assert.ok(a.col.deaths > 0, 'sin defensa la amenaza debe matar obreras');
  assert.ok(a.col.ants.length < antes, 'la poblacion debe bajar');
  // con soldado: la amenaza es destruida antes de su ttl y hay estado attacking
  const b = makeAll(17, 0.5);
  feed(b.world, b.game);
  run(b.col, b.world, b.game, 300); // que nazcan soldado
  assert.ok(counts(b.col).soldier >= 2, 'setup: hay soldado');
  placeThreat(b.world, b.game.TERRAIN.nest[0] + 4, sr - 1);
  let sawAttacking = false, died = false;
  run(b.col, b.world, b.game, b.game.TERRAIN.threatSec - 5, 0.25, () => {
    for (const x of b.col.ants) if (antInfo(b.col, x.id).state === 'attacking') sawAttacking = true;
    if (b.world.threats.length === 0) died = true;
  });
  assert.ok(sawAttacking, 'las soldado deben entrar en attacking');
  assert.ok(died, 'las soldado deben destruir la amenaza antes de que expire sola');
});

test('camaras: al crecer emergen guarderia y hongal excavados; la guarderia acelera huevos; el hongal alimenta', () => {
  const { game, world, col } = makeAll(19, 0.1);
  feed(world, game, [[7], [5], [-6], [-8]]);
  run(col, world, game, 900);
  assert.ok(col.ants.length >= game.CHAMBERS[1].atAnts, 'setup: la colonia debio crecer sobre los umbrales');
  const types = col.chambers.map(c => c.type).sort();
  assert.deepEqual(types, ['fungus', 'nursery'], 'ambas camaras deben existir');
  for (const ch of col.chambers) {
    assert.ok(Array.isArray(ch.cells) && ch.cells.length >= 6, `camara ${ch.type} chica`);
    for (const [x, y] of ch.cells) assert.ok(isPassable(world, x, y), `celda sin excavar en ${ch.type}`);
  }
  // guarderia: los huevos nuevos usan eggSec * eggMul
  world.foodStored += 10;
  const eggsAntes = col.eggs.length;
  run(col, world, game, 2);
  const nuevos = col.eggs.slice(eggsAntes);
  assert.ok(nuevos.length > 0, 'setup: debio ponerse al menos un huevo nuevo');
  const esperado = game.COLONY.eggSec * game.CHAMBERS[0].eggMul;
  assert.ok(nuevos.every(e => e.tLeft <= esperado + 0.5), 'con guarderia los huevos incuban acelerados');
  // hongal: sin comida en superficie, el cultivo sigue alimentando (tending)
  world.food.length = 0;
  const stored0 = world.foodStored;
  let sawTending = false;
  run(col, world, game, 120, 0.25, () => {
    for (const a of col.ants) if (antInfo(col, a.id).state === 'tending') sawTending = true;
  });
  assert.ok(sawTending, 'alguna obrera debe cuidar el hongal');
  assert.ok(world.foodStored > stored0 - 50, 'el hongal produce (neto no colapsa a 0 con la colonia viva)');
});

test('determinismo y persistencia con castas y camaras', () => {
  const runAll = () => {
    const { game, world, col } = makeAll(23, 0.3);
    feed(world, game);
    run(col, world, game, 400);
    return JSON.stringify({ world, col });
  };
  assert.equal(runAll(), runAll(), 'misma semilla, misma colonia exacta');
  const { game, world, col } = makeAll(29, 0.3);
  feed(world, game);
  run(col, world, game, 200);
  const w2 = JSON.parse(JSON.stringify(world));
  const c2 = JSON.parse(JSON.stringify(col));
  for (let s = 0; s < 100; s += 0.25) {
    tickWorld(world, game, 0.25); tickColony(col, world, game, 0.25);
    tickWorld(w2, game, 0.25); tickColony(c2, w2, game, 0.25);
  }
  assert.equal(JSON.stringify({ world, col }), JSON.stringify({ world: w2, col: c2 }), 'divergencia tras round-trip');
});
