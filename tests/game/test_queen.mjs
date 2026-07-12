// Tests CONGELADOS (oraculo del PM) para la reina de game/src/ants-core.mjs
// (puesta gated a la reina, upkeep, amenazas invasoras, proteccion y reemplazo).
// Incluye un caso sobre el ARTEFACTO REAL (leccion: los fixtures benignos dejan pasar
// bugs de integracion). NO EDITAR: knowledge/contracts/antfarm-queen.md lo sella.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createWorld, placeFood, placeThreat, tickWorld } from '../../game/src/world-core.mjs';
import { createColony, initColony, tickColony, antInfo } from '../../game/src/ants-core.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function fakeGame() {
  return {
    TERRAIN: { w: 48, h: 32, surfaceRows: 4, digSec: 2, threatSec: 60, nest: [24, 10] },
    PHEROMONE: { evapRate: 0.04, diffuseRate: 0.1, deposit: 1, threshold: 0.05, followBias: 3 },
    SPECIES: { walkSpeed: 3, carrySpeed: 2.2, carryCapacity: 1, hungerSec: 9999 },
    COLONY: { startAnts: 10, maxAnts: 400, larvaFoodCost: 2, eggSec: 6 },
    SIM: { dayLengthSec: 240 },
    NAMES: Array.from({ length: 60 }, (_, i) => 'H' + i),
    TEXTS: {},
    CASTES: { soldierRatio: 0.15, soldierSpeed: 2.6, soldierPower: 1.5, patrolRadius: 8 },
    THREATCFG: { hp: 6, killRadius: 3, killSec: 3, moveSpeed: 1 },
    CHAMBERS: [
      { type: 'nursery', atAnts: 14, w: 4, h: 3, eggMul: 0.5 },
      { type: 'fungus', atAnts: 18, w: 4, h: 3, ratePerHour: 60, tendersNeeded: 1 },
    ],
    QUEEN: { hp: 3, upkeepPerHour: 6, replacementSec: 30 },
  };
}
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
function feed(world, game) {
  const sr = game.TERRAIN.surfaceRows;
  for (const dx of [7, 5, -6]) placeFood(world, game.TERRAIN.nest[0] + dx, sr - 1, 400);
}
const mdist = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);

test('reina: nace en el nido, viva y con hp; migracion de saves sin reina; serializable', () => {
  const { game, world, col } = makeAll();
  assert.ok(col.queen, 'initColony crea la reina');
  assert.equal(col.queen.alive, true);
  assert.equal(col.queen.hp, game.QUEEN.hp);
  assert.ok(mdist([Math.round(col.queen.x), Math.round(col.queen.y)], game.TERRAIN.nest) <= 3, 'la reina vive en el nido');
  assert.ok(JSON.parse(JSON.stringify(col)));
  // save viejo sin reina: tickColony la instala sin lanzar
  const viejo = JSON.parse(JSON.stringify(col));
  delete viejo.queen;
  tickColony(viejo, world, game, 0.25);
  assert.ok(viejo.queen && viejo.queen.alive, 'migracion perezosa instala la reina');
});

test('la puesta es DE la reina: sin reina viva no hay huevos nuevos; con reina y comida, si', () => {
  const { game, world, col } = makeAll(11);
  feed(world, game);
  run(col, world, game, 120);
  assert.ok(col.ants.length > game.COLONY.startAnts || col.eggs.length > 0, 'con reina viva la colonia cria');
  const pob = () => col.ants.length + col.eggs.length;
  col.queen.alive = false;
  col.queen.replacingLeft = 99999; // sin reemplazo durante la ventana
  const p0 = pob();
  run(col, world, game, 60);
  assert.ok(pob() <= p0, 'sin reina no nacen nuevos (los huevos ya puestos pueden eclosionar, nada mas)');
});

test('upkeep: la reina come de la despensa; despensa vacia pausa la puesta y volver a llenarla la reanuda', () => {
  const { game, world, col } = makeAll(13);
  // sin comida en superficie: la despensa solo baja por upkeep
  world.foodStored = 10;
  const antes = world.foodStored;
  run(col, world, game, 40); // 40 s = 4 h de juego (dayLengthSec 240) -> upkeep 6/h = 24
  assert.ok(world.foodStored < antes, 'la reina consume');
  assert.ok(world.foodStored >= 0, 'jamas negativo');
  run(col, world, game, 60); // vaciar del todo
  assert.equal(world.foodStored, 0);
  const eggs0 = col.eggs.length + col.ants.length;
  run(col, world, game, 40);
  assert.ok(col.eggs.length + col.ants.length <= eggs0, 'despensa vacia = sin puesta');
  world.foodStored = 30;
  let sawEgg = false;
  run(col, world, game, 40, 0.25, () => { if (col.eggs.length > 0) sawEgg = true; });
  assert.ok(sawEgg, 'con despensa llena la puesta se reanuda');
});

test('invasion: la amenaza repta hacia el nido; sin defensa dana a la reina, la mata, y hay reemplazo', () => {
  const { game, world, col } = makeAll(17, 0); // cero soldado
  const sr = game.TERRAIN.surfaceRows;
  const t0 = [game.TERRAIN.nest[0] + 10, sr - 1];
  placeThreat(world, t0[0], t0[1]);
  const d0 = mdist(t0, game.TERRAIN.nest);
  let minD = d0;
  run(col, world, game, 25, 0.25, () => {
    if (world.threats.length) {
      const t = world.threats[0];
      minD = Math.min(minD, mdist([Math.round(t.x), Math.round(t.y)], game.TERRAIN.nest));
    }
  });
  assert.ok(minD < d0 - 4, `la amenaza debe acercarse al nido (d0=${d0}, min=${minD})`);
  // dejarla llegar y golpear: la reina pierde hp y muere
  run(col, world, game, 60);
  assert.ok(col.queen.hp < game.QUEEN.hp || col.queen.alive === false, 'la reina debe recibir dano sin defensa');
  run(col, world, game, 90);
  assert.equal(col.queen.alive, false, 'sin defensa la reina cae');
  // reemplazo: tras replacementSec vuelve a haber reina y puesta
  feed(world, game);
  world.foodStored = 50;
  run(col, world, game, game.QUEEN.replacementSec + 30);
  assert.equal(col.queen.alive, true, 'la colonia cria una reina nueva');
  let sawEgg = false;
  run(col, world, game, 60, 0.25, () => { if (col.eggs.length > 0) sawEgg = true; });
  assert.ok(sawEgg, 'la reina nueva pone');
});

test('proteccion: con soldado la invasion muere antes de tocar a la reina', () => {
  const { game, world, col } = makeAll(19, 0.5);
  feed(world, game);
  run(col, world, game, 300); // que nazcan soldado
  const soldados = col.ants.filter(a => a.caste === 'soldier').length;
  assert.ok(soldados >= 2, `setup: soldado presentes (${soldados})`);
  const hp0 = col.queen.hp;
  placeThreat(world, game.TERRAIN.nest[0] + 10, game.TERRAIN.surfaceRows - 1);
  let died = false;
  run(col, world, game, 45, 0.25, () => { if (world.threats.length === 0) died = true; });
  assert.ok(died, 'las soldado interceptan y destruyen la invasion');
  assert.equal(col.queen.hp, hp0, 'la reina ni se despeina');
  assert.equal(col.queen.alive, true);
});

test('ARTEFACTO REAL: reina viva, upkeep y colonia criando con los datos del juego', () => {
  const src = readFileSync(path.join(ROOT, 'game/game-data.generated.js'), 'utf8');
  const sandbox = { window: {} };
  new Function('window', src)(sandbox.window);
  const GAME = sandbox.window.GAME;
  assert.ok(GAME.QUEEN, 'el artefacto real debe traer QUEEN');
  const world = createWorld({ game: GAME, seed: 99 });
  const col = createColony({ seed: 99 });
  initColony(col, world, GAME);
  assert.ok(col.queen && col.queen.alive, 'reina real viva');
  const sr = GAME.TERRAIN.surfaceRows;
  for (const dx of [7, 5, -6, -8]) for (let k = 0; k < 3; k++) placeFood(world, GAME.TERRAIN.nest[0] + dx, sr - 1, 6);
  for (let s = 0; s < 600; s += 0.25) { tickWorld(world, GAME, 0.25); tickColony(col, world, GAME, 0.25); }
  assert.ok(col.ants.length > GAME.COLONY.startAnts, `con datos reales la colonia crece (${col.ants.length})`);
  assert.equal(col.queen.alive, true, 'la reina sigue viva en paz');
  // invasion real sin defensa suficiente al inicio: al menos la amenaza avanza
  placeThreat(world, GAME.TERRAIN.nest[0] + 12, sr - 1);
  const d0 = mdist([GAME.TERRAIN.nest[0] + 12, sr - 1], GAME.TERRAIN.nest);
  let minD = d0;
  for (let s = 0; s < 30; s += 0.25) {
    tickWorld(world, GAME, 0.25); tickColony(col, world, GAME, 0.25);
    if (world.threats.length) {
      const t = world.threats[0];
      minD = Math.min(minD, mdist([Math.round(t.x), Math.round(t.y)], GAME.TERRAIN.nest));
    } else break;
  }
  assert.ok(minD < d0 - 3 || world.threats.length === 0, 'con datos reales la invasion avanza (o ya fue destruida)');
  assert.equal(JSON.stringify(col), JSON.stringify(JSON.parse(JSON.stringify(col))), 'serializable');
});
