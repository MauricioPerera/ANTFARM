/**
 * profiles/antfarm.js — Perfil "ANTFARM" del Protocolo GAME (diorama voxel de colonia
 * de hormigas emergente; god-game observacional, corte lateral del hormiguero).
 *
 * COMPONE al perfil `voxel`: reutiliza sus refs/rules/derive para materials/prefabs/
 * structures (arte voxel) SIN copiarlos a mano, y agrega las colecciones propias de
 * ANTFARM (especies, feromonas, colonia, terreno del diorama, paleta dia/noche, sim,
 * textos y nombres).
 *
 * Isomorfo (UMD): en Node compone `require('./voxel')`; en navegador
 * `window.GameProfiles.voxel`. Frontera dato/logica: el perfil SOLO valida y deriva
 * datos declarativos; la simulacion (evaporacion/difusion de feromonas, excavacion,
 * comportamientos) y el render son de contratos posteriores.
 */
(function (factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') (window.GameProfiles = window.GameProfiles || {})['antfarm'] = api;
})(function () {

  // --- Composicion del perfil voxel (isomorfa) ---
  const voxel = (typeof module !== 'undefined' && module.exports && typeof require !== 'undefined')
    ? require('./voxel')
    : ((typeof window !== 'undefined' && window.GameProfiles) ? window.GameProfiles.voxel : null);
  if (!voxel) throw new Error('antfarm: no se pudo componer el perfil voxel (falta require(\'./voxel\') o window.GameProfiles.voxel)');

  const num = v => typeof v === 'number';
  const int = v => Number.isInteger(v);
  const rgbOk = c => Array.isArray(c) && c.length === 3 && c.every(v => num(v) && v >= 0 && v <= 255);

  // af-pheromone (REQUERIDA): el rastro quimico que hace VISIBLE la emergencia.
  // evapRate en (0,1); diffuseRate en [0,1); deposit > 0; threshold en (0, deposit)
  // (si threshold >= deposit ningun rastro sobrevive); followBias > 0.
  function rulePheromone({ data, add }) {
    if (!('pheromone' in data)) return;
    const p = data.pheromone || {};
    const err = m => add('error', 'af-pheromone', m);
    if (!(num(p.evapRate) && p.evapRate > 0 && p.evapRate < 1)) err('pheromone.evapRate debe estar en (0,1): ' + p.evapRate);
    if (!(num(p.diffuseRate) && p.diffuseRate >= 0 && p.diffuseRate < 1)) err('pheromone.diffuseRate debe estar en [0,1): ' + p.diffuseRate);
    if (!(num(p.deposit) && p.deposit > 0)) err('pheromone.deposit debe ser > 0: ' + p.deposit);
    if (!(num(p.threshold) && p.threshold > 0 && p.threshold < p.deposit)) err('pheromone.threshold debe estar en (0, deposit): ' + p.threshold);
    if (!(num(p.followBias) && p.followBias > 0)) err('pheromone.followBias debe ser > 0: ' + p.followBias);
  }

  // af-terrain (REQUERIDA): el diorama de corte lateral y el nido ENTERRADO.
  // w >= 48, h >= 32 (enteros); surfaceRows entero en [2, h/4]; digSec/threatSec > 0;
  // nest [x,y] con x en (2, w-2) e y en (surfaceRows, h-2) — bajo tierra y dentro del corte.
  function ruleTerrain({ data, add }) {
    if (!('terrain' in data)) return;
    const t = data.terrain || {};
    const err = m => add('error', 'af-terrain', m);
    const w = t.w, h = t.h, sr = t.surfaceRows;
    if (!(int(w) && w >= 48)) err('terrain.w debe ser entero >= 48: ' + w);
    if (!(int(h) && h >= 32)) err('terrain.h debe ser entero >= 32: ' + h);
    if (!(int(sr) && sr >= 2 && sr <= h / 4)) err('terrain.surfaceRows debe ser entero en [2, h/4]: ' + sr);
    if (!(num(t.digSec) && t.digSec > 0)) err('terrain.digSec debe ser > 0: ' + t.digSec);
    if (!(num(t.threatSec) && t.threatSec > 0)) err('terrain.threatSec debe ser > 0: ' + t.threatSec);
    const n = t.nest;
    const nestOk = Array.isArray(n) && n.length === 2 && num(n[0]) && num(n[1]) &&
      n[0] > 2 && n[0] < w - 2 && n[1] > sr && n[1] < h - 2;
    if (!nestOk) err('terrain.nest [x,y] debe estar enterrado y dentro del diorama (x en (2,w-2), y en (surfaceRows,h-2)): ' + JSON.stringify(n));
  }

  // af-species: la casta obrera. walkSpeed > 0; carrySpeed en (0, walkSpeed] (cargada no
  // camina mas rapido); carryCapacity entero >= 1; hungerSec > 0.
  function ruleSpecies({ data, add }) {
    if (!('species' in data)) return;
    const s = data.species || {};
    const err = m => add('error', 'af-species', m);
    if (!(num(s.walkSpeed) && s.walkSpeed > 0)) err('species.walkSpeed debe ser > 0: ' + s.walkSpeed);
    if (!(num(s.carrySpeed) && s.carrySpeed > 0 && s.carrySpeed <= s.walkSpeed)) err('species.carrySpeed debe estar en (0, walkSpeed]: ' + s.carrySpeed);
    if (!(int(s.carryCapacity) && s.carryCapacity >= 1)) err('species.carryCapacity debe ser entero >= 1: ' + s.carryCapacity);
    if (!(num(s.hungerSec) && s.hungerSec > 0)) err('species.hungerSec debe ser > 0: ' + s.hungerSec);
  }

  // af-colony: poblacion. startAnts entero >= 3; maxAnts entero >= 300 (el QA de cierre
  // exige 300 hormigas posibles); larvaFoodCost entero >= 1; eggSec > 0.
  function ruleColony({ data, add }) {
    if (!('colony' in data)) return;
    const c = data.colony || {};
    const err = m => add('error', 'af-colony', m);
    if (!(int(c.startAnts) && c.startAnts >= 3)) err('colony.startAnts debe ser entero >= 3: ' + c.startAnts);
    if (!(int(c.maxAnts) && c.maxAnts >= 300)) err('colony.maxAnts debe ser entero >= 300: ' + c.maxAnts);
    if (!(int(c.larvaFoodCost) && c.larvaFoodCost >= 1)) err('colony.larvaFoodCost debe ser entero >= 1: ' + c.larvaFoodCost);
    if (!(num(c.eggSec) && c.eggSec > 0)) err('colony.eggSec debe ser > 0: ' + c.eggSec);
  }

  // af-palette: cielo pastel de dia, frio de noche (b >= r); tierras y verde musgo rgb;
  // glowMax (brillo de las feromonas) en (0,1].
  function rulePalette({ data, add }) {
    if (!('palette' in data)) return;
    const p = data.palette || {};
    const err = m => add('error', 'af-palette', m);
    for (const k of ['skyDay', 'skyNight', 'soilLight', 'soilDark', 'tunnel', 'grass'])
      if (!rgbOk(p[k])) err('palette.' + k + ' rgb invalido (0..255 x3): ' + JSON.stringify(p[k]));
    if (rgbOk(p.skyNight) && p.skyNight[2] < p.skyNight[0]) err('palette.skyNight debe ser frio (b >= r): ' + JSON.stringify(p.skyNight));
    if (!(num(p.glowMax) && p.glowMax > 0 && p.glowMax <= 1)) err('palette.glowMax debe estar en (0,1]: ' + p.glowMax);
  }

  // af-sim: reloj del diorama. dayLengthSec > 0.
  function ruleSim({ data, add }) {
    if (!('sim' in data)) return;
    const s = data.sim || {};
    if (!(num(s.dayLengthSec) && s.dayLengthSec > 0)) add('error', 'af-sim', 'sim.dayLengthSec debe ser > 0: ' + s.dayLengthSec);
  }

  // af-texts: todas las etiquetas presentes y no vacias (espanol ASCII).
  function ruleTexts({ data, add }) {
    if (!('texts' in data)) return;
    const t = data.texts || {};
    for (const k of ['food', 'stone', 'threat', 'observe', 'ants', 'foodStored', 'carrying', 'foraging',
      'digging', 'following', 'fleeing', 'inNest', 'newColony', 'saved'])
      if (!(typeof t[k] === 'string' && t[k].length > 0)) add('error', 'af-texts', 'texts.' + k + ' faltante o vacio');
  }

  // af-names: >= 20 nombres unicos (para las hormigas en el hover).
  function ruleNames({ data, add }) {
    if (!('names' in data)) return;
    const n = data.names;
    if (!Array.isArray(n) || n.length < 20 || new Set(n).size !== n.length)
      add('error', 'af-names', 'names debe ser una lista de >=20 nombres unicos (tiene ' + (Array.isArray(n) ? n.length : 'no-lista') + ')');
  }

  const afDerive = [
    { key: 'SPECIES', from: 'species' },
    { key: 'PHEROMONE', from: 'pheromone' },
    { key: 'COLONY', from: 'colony' },
    { key: 'TERRAIN', from: 'terrain' },
    { key: 'PALETTE', from: 'palette' },
    { key: 'SIM', from: 'sim' },
    { key: 'TEXTS', from: 'texts' },
    { key: 'NAMES', from: 'names', default: [] },
  ];

  return {
    id: 'antfarm',
    specVersion: '0.1',
    sections: [
      'Overview', 'Species', 'Pheromone', 'Colony', 'Terrain', 'Palette', 'Sim',
      'Texts', 'Names', 'Materials', 'Prefabs', 'Structures', "Do's and Don'ts",
    ],
    required: ['version', 'name', 'profile'],
    // Reutiliza las referencias del perfil voxel (prefab/structure -> materials/prefabs).
    refs: (voxel.refs || []).slice(),
    // Reutiliza las reglas voxel (materiales, prefabs, estructuras) y agrega las de ANTFARM.
    rules: (voxel.rules || []).concat([
      rulePheromone, ruleTerrain, ruleSpecies, ruleColony, rulePalette, ruleSim, ruleTexts, ruleNames,
    ]),
    // Reutiliza el derive voxel (MATERIALS/PREFABS/STRUCTURES/VOXELS) y agrega las colecciones de ANTFARM.
    derive: (voxel.derive || []).concat(afDerive),
  };
});
