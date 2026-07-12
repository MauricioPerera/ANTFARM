// Tests CONGELADOS (oraculo del PM) para game/src/save-core.mjs de ANTFARM
// (persistencia fiel del diorama completo: world + colonia, sin referencias al GAME).
// NO EDITAR: el contrato knowledge/contracts/antfarm-ui.md sella este archivo por hash.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, placeFood, digProgress, depositPheromone, tickWorld } from '../../game/src/world-core.mjs';
import { serializeState, restoreState, SAVE_VERSION } from '../../game/src/save-core.mjs';

function fakeGame() {
  return {
    TERRAIN: { w: 48, h: 32, surfaceRows: 4, digSec: 2, threatSec: 20, nest: [24, 10] },
    PHEROMONE: { evapRate: 0.05, diffuseRate: 0.1, deposit: 1, threshold: 0.05, followBias: 2 },
    SIM: { dayLengthSec: 240 },
  };
}
// Colonia sintetica plana (el oraculo no depende de ants-core: save-core es generico
// sobre datos planos).
function fakeCol() {
  return {
    ants: [{ id: 1, name: 'Ambar', state: 'foraging', x: 24.5, y: 9.25, carrying: false }],
    eggs: [{ x: 24, y: 10, tLeft: 3.5 }],
    nextId: 2,
    rngState: 12345,
  };
}
function liveWorld(game) {
  const w = createWorld({ game, seed: 5 });
  placeFood(w, 20, game.TERRAIN.surfaceRows - 1, 7);
  digProgress(w, 10, 20, game.TERRAIN.digSec);
  depositPheromone(w, 'food', 10, 20, 2);
  tickWorld(w, game, 3);
  return w;
}
const snap = x => JSON.stringify(x);

test('round-trip fiel: serializar -> JSON -> restaurar reproduce world y colonia exactos', () => {
  const game = fakeGame();
  const world = liveWorld(game);
  const col = fakeCol();
  const data = serializeState({ world, col });
  assert.equal(data.v, SAVE_VERSION);
  const wire = JSON.stringify(data);
  const back = restoreState(JSON.parse(wire));
  assert.ok(back, 'restore de un save valido no puede fallar');
  assert.equal(snap(back.world), snap(world), 'world identico');
  assert.equal(snap(back.col), snap(col), 'colonia identica');
  // el save es un CLON: mutar el original despues no cambia lo serializado
  world.foodStored = 999;
  assert.ok(JSON.parse(JSON.stringify(data)).world.foodStored !== 999, 'el save no comparte referencias');
});

test('continuidad determinista del mundo restaurado', () => {
  const game = fakeGame();
  const world = liveWorld(game);
  const back = restoreState(JSON.parse(JSON.stringify(serializeState({ world, col: fakeCol() }))));
  for (let s = 0; s < 10; s += 0.25) { tickWorld(world, game, 0.25); tickWorld(back.world, game, 0.25); }
  assert.equal(snap(back.world), snap(world), 'divergencia tras restaurar');
});

test('saves invalidos o incompatibles devuelven null, jamas lanzan', () => {
  assert.equal(restoreState(null), null);
  assert.equal(restoreState('basura'), null);
  assert.equal(restoreState({}), null);
  assert.equal(restoreState({ v: SAVE_VERSION + 99, world: {}, col: {} }), null, 'version desconocida');
  const ok = serializeState({ world: liveWorld(fakeGame()), col: fakeCol() });
  const sinWorld = JSON.parse(JSON.stringify(ok));
  delete sinWorld.world;
  assert.equal(restoreState(sinWorld), null, 'sin world');
});

test('pureza: dos serializaciones identicas byte a byte', () => {
  const game = fakeGame();
  const st = { world: liveWorld(game), col: fakeCol() };
  assert.equal(snap(serializeState(st)), snap(serializeState(st)));
});
