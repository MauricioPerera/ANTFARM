// Test PROPIO (adicional, NO es el oraculo sellado): ejercita save-core con una colonia
// REAL de ants-core sobre un world REAL de world-core, no la colonia sintetica plana del
// oraculo. Refuerza que serialize/restore es fiel y determinista con el estado que de
// verdad produce la simulacion (ants con dir/move/digTarget, eggs, rngState avanzado).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, placeFood, depositPheromone, tickWorld } from '../../game/src/world-core.mjs';
import { createColony, initColony, tickColony } from '../../game/src/ants-core.mjs';
import { serializeState, restoreState, SAVE_VERSION } from '../../game/src/save-core.mjs';

function fakeGame() {
  return {
    NAMES: ['Ambar', 'Bruna', 'Ciro', 'Duna', 'Eneas', 'Fina'],
    SPECIES: { walkSpeed: 3.2, carrySpeed: 2.4, carryCapacity: 1, hungerSec: 90 },
    PHEROMONE: { evapRate: 0.06, diffuseRate: 0.12, deposit: 1, threshold: 0.05, followBias: 2.5 },
    COLONY: { startAnts: 6, maxAnts: 40, larvaFoodCost: 3, eggSec: 25 },
    TERRAIN: { w: 40, h: 28, surfaceRows: 5, digSec: 2.5, threatSec: 22, nest: [20, 14] },
    SIM: { dayLengthSec: 120 },
  };
}
function liveState(game) {
  const world = createWorld({ game, seed: 7 });
  const col = createColony({ seed: 99 });
  initColony(col, world, game);
  placeFood(world, 18, game.TERRAIN.surfaceRows - 1, 6);
  depositPheromone(world, 'food', 18, game.TERRAIN.surfaceRows, 3);
  for (let s = 0; s < 8; s += 0.25) {
    tickWorld(world, game, 0.25);
    tickColony(col, world, game, 0.25);
  }
  return { world, col };
}
const snap = (x) => JSON.stringify(x);

test('round-trip fiel con colonia REAL de ants-core (world + col identicos)', () => {
  const game = fakeGame();
  const st = liveState(game);
  const data = serializeState(st);
  assert.equal(data.v, SAVE_VERSION);
  const back = restoreState(JSON.parse(JSON.stringify(data)));
  assert.ok(back, 'restore de un save valido no puede fallar');
  assert.equal(snap(back.world), snap(st.world), 'world real identico');
  assert.equal(snap(back.col), snap(st.col), 'colonia real identica');
  // clon: mutar el original no altera lo ya serializado
  st.col.ants.push({ intruso: true });
  assert.ok(JSON.parse(JSON.stringify(data)).col.ants.every((a) => !a.intruso), 'sin referencias compartidas');
});

test('continuidad determinista: restaurado evoluciona identico al original', () => {
  const game = fakeGame();
  const st = liveState(game);
  const back = restoreState(JSON.parse(JSON.stringify(serializeState(st))));
  for (let s = 0; s < 12; s += 0.25) {
    tickWorld(st.world, game, 0.25); tickColony(st.col, st.world, game, 0.25);
    tickWorld(back.world, game, 0.25); tickColony(back.col, back.world, game, 0.25);
  }
  assert.equal(snap(back.world), snap(st.world), 'divergencia en world tras restaurar');
  assert.equal(snap(back.col), snap(st.col), 'divergencia en colonia tras restaurar');
});
