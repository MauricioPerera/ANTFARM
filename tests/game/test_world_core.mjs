// Tests CONGELADOS (oraculo del PM) para game/src/world-core.mjs
// (diorama en corte: terreno excavable, feromonas con difusion/evaporacion, colocaciones).
// NO EDITAR: el contrato knowledge/contracts/antfarm-world.md sella este archivo por hash.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createWorld, cellAt, isPassable, placeFood, placeStone, placeThreat,
  digProgress, depositPheromone, pheromoneAt, tickWorld, CELL,
} from '../../game/src/world-core.mjs';

function fakeGame() {
  return {
    TERRAIN: { w: 48, h: 32, surfaceRows: 4, digSec: 2, threatSec: 20, nest: [24, 10] },
    PHEROMONE: { evapRate: 0.1, diffuseRate: 0.2, deposit: 1, threshold: 0.05, followBias: 2 },
    SPECIES: { walkSpeed: 3, carrySpeed: 2, carryCapacity: 1, hungerSec: 600 },
    COLONY: { startAnts: 5, maxAnts: 400, larvaFoodCost: 2, eggSec: 8 },
    SIM: { dayLengthSec: 240 },
  };
}
const w0 = () => createWorld({ game: fakeGame(), seed: 7 });

test('createWorld: corte lateral valido, nido pre-excavado y conectado a la superficie', () => {
  const g = fakeGame();
  const w = w0();
  assert.equal(w.w, 48); assert.equal(w.h, 32);
  // filas de superficie: aire pasable
  for (let x = 0; x < w.w; x++) for (let y = 0; y < g.TERRAIN.surfaceRows; y++) {
    assert.equal(cellAt(w, x, y), CELL.AIR, `superficie (${x},${y}) debe ser aire`);
    assert.ok(isPassable(w, x, y));
  }
  // subsuelo mayormente tierra (no pasable)
  let soil = 0, total = 0;
  for (let x = 0; x < w.w; x++) for (let y = g.TERRAIN.surfaceRows; y < w.h; y++) {
    total++;
    if (cellAt(w, x, y) === CELL.SOIL) soil++;
  }
  assert.ok(soil / total > 0.7, 'el subsuelo arranca mayormente sin excavar');
  // camara del nido: pasable, marcada NEST, y con camino pasable hasta la superficie (BFS)
  const [nx, ny] = g.TERRAIN.nest;
  assert.equal(cellAt(w, nx, ny), CELL.NEST);
  const seen = new Set();
  const q = [[nx, ny]];
  let reachedSurface = false;
  while (q.length) {
    const [cx, cy] = q.shift();
    const k = cx + ',' + cy;
    if (seen.has(k)) continue;
    seen.add(k);
    if (cy < g.TERRAIN.surfaceRows) { reachedSurface = true; break; }
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const px = cx + dx, py = cy + dy;
      if (px >= 0 && py >= 0 && px < w.w && py < w.h && isPassable(w, px, py)) q.push([px, py]);
    }
  }
  assert.ok(reachedSurface, 'el nido debe nacer conectado a la superficie (tunel inicial)');
  assert.ok(JSON.parse(JSON.stringify(w)), 'mundo 100% JSON-serializable');
});

test('colocaciones: comida en aire, piedra en tierra, amenaza en superficie; invalidas rechazadas sin mutar', () => {
  const g = fakeGame();
  const w = w0();
  assert.equal(placeFood(w, 10, g.TERRAIN.surfaceRows - 1, 5).ok, true, 'comida sobre el suelo');
  assert.ok(w.food.length === 1 && w.food[0].amount === 5);
  assert.equal(placeFood(w, 10, g.TERRAIN.surfaceRows + 5, 5).ok, false, 'comida dentro de la tierra: no');
  assert.equal(placeStone(w, 10, 20).ok, true, 'piedra en tierra');
  assert.equal(cellAt(w, 10, 20), CELL.STONE);
  assert.equal(placeStone(w, 10, 1).ok, false, 'piedra en el aire: no');
  assert.equal(placeThreat(w, 30, g.TERRAIN.surfaceRows - 1).ok, true, 'amenaza en superficie');
  assert.equal(w.threats.length, 1);
  assert.equal(placeThreat(w, 30, 25).ok, false, 'amenaza enterrada: no');
  // la amenaza expira sola tras threatSec
  tickWorld(w, g, g.TERRAIN.threatSec + 1);
  assert.equal(w.threats.length, 0, 'amenaza expirada debe desaparecer');
});

test('excavacion: la tierra requiere digSec de trabajo, la piedra jamas cede', () => {
  const g = fakeGame();
  const w = w0();
  // progreso parcial no convierte
  assert.equal(digProgress(w, 5, 20, g.TERRAIN.digSec / 2), false);
  assert.equal(cellAt(w, 5, 20), CELL.SOIL, 'a medio excavar sigue siendo tierra');
  // completar el trabajo convierte a tunel pasable
  assert.equal(digProgress(w, 5, 20, g.TERRAIN.digSec), true);
  assert.equal(cellAt(w, 5, 20), CELL.TUNNEL);
  assert.ok(isPassable(w, 5, 20));
  // piedra: nunca
  placeStone(w, 6, 20);
  assert.equal(digProgress(w, 6, 20, 999), false);
  assert.equal(cellAt(w, 6, 20), CELL.STONE);
  // aire/tunel: no hay nada que excavar
  assert.equal(digProgress(w, 5, 20, 999), false, 'excavar un tunel ya abierto no hace nada');
});

test('feromonas: deposito, evaporacion, difusion solo por celdas pasables, y limpieza bajo threshold', () => {
  const g = fakeGame();
  const w = w0();
  // abrir un pasillo de 3 tuneles y depositar en el centro
  for (const x of [20, 21, 22]) digProgress(w, x, 20, g.TERRAIN.digSec);
  depositPheromone(w, 'food', 21, 20, 1);
  assert.ok(Math.abs(pheromoneAt(w, 'food', 21, 20) - 1) < 1e-9);
  tickWorld(w, g, 1);
  const center = pheromoneAt(w, 'food', 21, 20);
  const left = pheromoneAt(w, 'food', 20, 20);
  const right = pheromoneAt(w, 'food', 22, 20);
  assert.ok(center < 1, 'evaporacion reduce el centro');
  assert.ok(left > 0 && right > 0, 'difusion alcanza vecinos pasables');
  assert.ok(Math.abs(left - right) < 1e-9, 'difusion simetrica');
  assert.equal(pheromoneAt(w, 'food', 21, 19), 0, 'la tierra sin excavar no recibe feromona');
  assert.equal(pheromoneAt(w, 'food', 21, 21), 0);
  const total1 = center + left + right;
  assert.ok(total1 < 1, 'la masa total decae (evaporacion)');
  // sin refuerzo, el rastro muere del todo (limpieza bajo threshold, sin polvo flotante)
  tickWorld(w, g, 300);
  for (const x of [20, 21, 22]) assert.equal(pheromoneAt(w, 'food', x, 20), 0, 'rastro extinto exacto en 0');
  // dos campos independientes
  depositPheromone(w, 'home', 21, 20, 1);
  assert.equal(pheromoneAt(w, 'food', 21, 20), 0, 'campos food/home independientes');
});

test('determinismo y persistencia: mismas operaciones, mismo mundo; round-trip continua identico', () => {
  const g = fakeGame();
  const run = () => {
    const w = createWorld({ game: g, seed: 42 });
    placeFood(w, 8, g.TERRAIN.surfaceRows - 1, 9);
    placeStone(w, 30, 22);
    for (const x of [24, 25, 26]) digProgress(w, x, 15, g.TERRAIN.digSec);
    depositPheromone(w, 'food', 25, 15, 2);
    for (let s = 0; s < 10; s += 0.25) tickWorld(w, g, 0.25);
    return JSON.stringify(w);
  };
  assert.equal(run(), run(), 'mismo seed y ops, mismo mundo exacto');
  const w = createWorld({ game: g, seed: 42 });
  depositPheromone(w, 'food', 24, g.TERRAIN.surfaceRows - 1, 3);
  for (let s = 0; s < 3; s += 0.25) tickWorld(w, g, 0.25);
  const w2 = JSON.parse(JSON.stringify(w));
  for (let s = 0; s < 5; s += 0.25) { tickWorld(w, g, 0.25); tickWorld(w2, g, 0.25); }
  assert.equal(JSON.stringify(w), JSON.stringify(w2), 'divergencia tras round-trip JSON');
});
