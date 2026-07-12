// Tests CONGELADOS (oraculo del PM) para game/GAME.md + game/profiles/antfarm.js
// NO EDITAR: el contrato knowledge/contracts/antfarm-data.md sella este archivo por hash.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const { splitFrontMatter, parseYamlSubset } = require(path.join(ROOT, 'game/tools/yaml-min.js'));
const { lintGame, canonicalDataJson } = require(path.join(ROOT, 'game/tools/game-lint-core.js'));
const { buildGame } = require(path.join(ROOT, 'game/tools/game-build-core.js'));
const profile = require(path.join(ROOT, 'game/profiles/antfarm.js'));

function loadData() {
  const raw = readFileSync(path.join(ROOT, 'game/GAME.md'), 'utf8');
  const { fm, body } = splitFrontMatter(raw);
  assert.ok(fm, 'GAME.md sin front-matter');
  return { data: parseYamlSubset(fm), body };
}
const rgbOk = c => Array.isArray(c) && c.length === 3 && c.every(v => typeof v === 'number' && v >= 0 && v <= 255);
const in01 = v => typeof v === 'number' && v >= 0 && v <= 1;

test('perfil antfarm: forma correcta y compone voxel', () => {
  assert.equal(profile.id, 'antfarm');
  assert.equal(profile.specVersion, '0.1');
  assert.ok(Array.isArray(profile.rules) && profile.rules.every(r => typeof r === 'function'));
  assert.ok(Array.isArray(profile.refs) && Array.isArray(profile.derive));
  const keys = profile.derive.map(d => d.key);
  for (const k of ['MATERIALS', 'PREFABS', 'VOXELS', 'SPECIES', 'PHEROMONE', 'COLONY', 'TERRAIN', 'PALETTE', 'SIM', 'TEXTS', 'NAMES', 'CASTES', 'THREATCFG', 'CHAMBERS']) {
    assert.ok(keys.includes(k), `derive sin clave ${k}`);
  }
});

test('v2 castas y camaras: CASTES, THREATCFG y CHAMBERS jugables', () => {
  const { data } = loadData();
  const g = buildGame(data, profile);
  const c = g.CASTES;
  assert.ok(c.soldierRatio >= 0 && c.soldierRatio < 0.5, 'ratio default de soldado moderado');
  assert.ok(c.soldierSpeed > 0 && c.soldierPower > 0 && Number.isInteger(c.patrolRadius) && c.patrolRadius >= 3);
  const t = g.THREATCFG;
  assert.ok(t.hp > 0 && Number.isInteger(t.killRadius) && t.killRadius >= 1 && t.killSec > 0);
  assert.ok(t.hp / g.CASTES.soldierPower < g.TERRAIN.threatSec, 'una soldado sola debe poder matar la amenaza antes de que expire');
  const ch = g.CHAMBERS;
  assert.ok(Array.isArray(ch) && ch.length >= 2, 'minimo guarderia y hongal');
  const types = ch.map(x => x.type);
  assert.ok(types.includes('nursery') && types.includes('fungus'));
  assert.equal(new Set(types).size, types.length, 'tipos unicos');
  let prevAt = 0;
  for (const x of ch) {
    assert.ok(Number.isInteger(x.atAnts) && x.atAnts > prevAt, 'umbrales crecientes');
    prevAt = x.atAnts;
    assert.ok(Number.isInteger(x.w) && x.w >= 3 && Number.isInteger(x.h) && x.h >= 2, `camara ${x.type} muy chica`);
  }
  const nursery = ch.find(x => x.type === 'nursery');
  assert.ok(nursery.eggMul > 0 && nursery.eggMul < 1, 'la guarderia debe ACELERAR huevos');
  const fungus = ch.find(x => x.type === 'fungus');
  assert.ok(fungus.ratePerHour > 0 && Number.isInteger(fungus.tendersNeeded) && fungus.tendersNeeded >= 1);
});

test('v3 reina: QUEEN jugable y amenazas invasoras', () => {
  const { data } = loadData();
  const g = buildGame(data, profile);
  const q = g.QUEEN;
  assert.ok(q && Number.isInteger(q.hp) && q.hp >= 2, 'la reina aguanta mas de un golpe');
  assert.ok(q.upkeepPerHour > 0, 'la reina come');
  assert.ok(q.replacementSec > 0, 'reemplazo posible (cozy, no permadeath)');
  assert.ok(q.replacementSec > g.COLONY.eggSec * 2, 'perder a la reina debe doler mas que un huevo');
  const t = g.THREATCFG;
  assert.ok(t.moveSpeed > 0 && t.moveSpeed < g.SPECIES.walkSpeed, 'la invasion repta: mas lenta que las hormigas');
  assert.ok(t.hp / g.CASTES.soldierPower < q.hp * t.killSec, 'soldado a tiempo salvan a la reina (matan antes de que caiga)');
  assert.ok(g.VOXELS.queen && g.VOXELS.queen.count > g.VOXELS.soldier.count, 'la reina debe verse mas grande que la soldado');
  for (const k of ['queen', 'queenDanger', 'queenDead', 'newQueen']) {
    assert.ok(typeof g.TEXTS[k] === 'string' && g.TEXTS[k].length > 0, `TEXTS.${k}`);
  }
});

test('GAME.md pasa el lint con 0 errores y esta SELLADO (dataSha256 valido)', () => {
  const { data, body } = loadData();
  const findings = lintGame(data, body, { profile, profileId: 'antfarm' });
  const errors = findings.filter(f => f.level === 'error');
  assert.deepEqual(errors, [], 'lint con errores: ' + JSON.stringify(errors.slice(0, 5)));
  assert.match(String(data.dataSha256 || ''), /^[0-9a-f]{64}$/, 'GAME.md debe venir sellado');
  const expected = createHash('sha256').update(canonicalDataJson(data), 'utf8').digest('hex');
  assert.equal(data.dataSha256, expected, 'sello dataSha256 no coincide (re-sellar con game-seal)');
});

test('TERRAIN, COLONY, SPECIES y PHEROMONE: formas y rangos jugables', () => {
  const { data } = loadData();
  const g = buildGame(data, profile);
  const t = g.TERRAIN;
  assert.ok(Number.isInteger(t.w) && t.w >= 48 && Number.isInteger(t.h) && t.h >= 32, 'diorama minimo 48x32');
  assert.ok(Number.isInteger(t.surfaceRows) && t.surfaceRows >= 2 && t.surfaceRows <= t.h / 4);
  assert.ok(t.digSec > 0 && t.threatSec > 0);
  assert.ok(Array.isArray(t.nest) && t.nest.length === 2, 'nest [x,y]');
  assert.ok(t.nest[0] > 2 && t.nest[0] < t.w - 2 && t.nest[1] > t.surfaceRows && t.nest[1] < t.h - 2, 'nido enterrado y dentro del diorama');
  const c = g.COLONY;
  assert.ok(Number.isInteger(c.startAnts) && c.startAnts >= 3);
  assert.ok(Number.isInteger(c.maxAnts) && c.maxAnts >= 300, 'el QA exige >=300 hormigas posibles');
  assert.ok(Number.isInteger(c.larvaFoodCost) && c.larvaFoodCost >= 1 && c.eggSec > 0);
  const s = g.SPECIES;
  assert.ok(s.walkSpeed > 0 && s.carrySpeed > 0 && s.carrySpeed <= s.walkSpeed, 'cargada no camina mas rapido');
  assert.ok(Number.isInteger(s.carryCapacity) && s.carryCapacity >= 1 && s.hungerSec > 0);
  const p = g.PHEROMONE;
  assert.ok(p.evapRate > 0 && p.evapRate < 1, 'evapRate en (0,1)');
  assert.ok(p.diffuseRate >= 0 && p.diffuseRate < 1);
  assert.ok(p.deposit > 0 && p.threshold > 0 && p.threshold < p.deposit, 'threshold < deposit o ningun rastro sobrevive');
  assert.ok(p.followBias > 0);
});

test('PALETTE dia/noche del diorama y SIM', () => {
  const { data } = loadData();
  const g = buildGame(data, profile);
  for (const k of ['skyDay', 'skyNight', 'soilLight', 'soilDark', 'tunnel', 'grass']) assert.ok(rgbOk(g.PALETTE[k]), `PALETTE.${k}`);
  assert.ok(g.PALETTE.skyNight[2] >= g.PALETTE.skyNight[0], 'cielo nocturno frio (b >= r)');
  assert.ok(in01(g.PALETTE.glowMax) && g.PALETTE.glowMax > 0, 'brillo de feromonas en (0,1]');
  assert.ok(g.SIM.dayLengthSec > 0);
});

test('TEXTS y NAMES completos', () => {
  const { data } = loadData();
  const g = buildGame(data, profile);
  for (const k of ['food', 'stone', 'threat', 'observe', 'ants', 'foodStored', 'carrying', 'foraging',
    'digging', 'following', 'fleeing', 'inNest', 'newColony', 'saved',
    'worker', 'soldier', 'patrolling', 'attacking', 'tending', 'nursery', 'fungus', 'soldierRatio']) {
    assert.ok(typeof g.TEXTS[k] === 'string' && g.TEXTS[k].length > 0, `TEXTS.${k}`);
  }
  const names = g.NAMES;
  assert.ok(Array.isArray(names) && names.length >= 20 && new Set(names).size === names.length);
});

test('arte voxel: hormiga, comida, piedra y huevo con materiales validos', () => {
  const { data } = loadData();
  const g = buildGame(data, profile);
  const names = Object.keys(g.VOXELS || {});
  for (const p of ['ant', 'soldier', 'food', 'stone', 'egg', 'fungus']) assert.ok(names.includes(p), `falta prefab ${p}`);
  assert.ok(g.VOXELS.soldier.count > g.VOXELS.ant.count, 'la soldado debe verse mas grande/robusta que la obrera');
  for (const [n, st] of Object.entries(g.VOXELS)) {
    assert.ok(st.count > 0, `estructura ${n} vacia`);
    for (const v of st.voxels) assert.ok(g.MATERIALS[v.m], `estructura ${n} usa material inexistente ${v.m}`);
  }
});

test('reglas del perfil: af-pheromone y af-terrain detectan datos rotos', () => {
  const base = { version: '0.1', name: 'x', profile: 'antfarm' };
  const badP = lintGame({ ...base, pheromone: { evapRate: 1.5 } }, '', { profile });
  assert.ok(badP.some(f => f.level === 'error' && f.rule === 'af-pheromone'), 'no detecto evapRate fuera de rango');
  const badT = lintGame({ ...base, terrain: { w: 48, h: 32, surfaceRows: 4, digSec: 2, threatSec: 20, nest: [200, 5] } }, '', { profile });
  assert.ok(badT.some(f => f.level === 'error' && f.rule === 'af-terrain'), 'no detecto nido fuera del diorama');
});

test('game-data.generated.js commiteado sin drift', () => {
  const { data } = loadData();
  const g = buildGame(data, profile);
  const src = readFileSync(path.join(ROOT, 'game/game-data.generated.js'), 'utf8');
  const sandbox = { window: {} };
  new Function('window', src)(sandbox.window);
  assert.ok(sandbox.window.GAME, 'el generado no define window.GAME');
  assert.deepEqual(JSON.parse(JSON.stringify(sandbox.window.GAME)), JSON.parse(JSON.stringify(g)), 'drift: regenerar con game-export');
});
