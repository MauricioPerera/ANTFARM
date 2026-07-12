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

  // af-castes: la casta soldado. soldierRatio en [0,0.5) (default del slider); soldierSpeed > 0;
  // soldierPower > 0; patrolRadius entero >= 3.
  function ruleCastes({ data, add }) {
    if (!('castes' in data)) return;
    const c = data.castes || {};
    const err = m => add('error', 'af-castes', m);
    if (!(num(c.soldierRatio) && c.soldierRatio >= 0 && c.soldierRatio < 0.5)) err('castes.soldierRatio debe estar en [0,0.5): ' + c.soldierRatio);
    if (!(num(c.soldierSpeed) && c.soldierSpeed > 0)) err('castes.soldierSpeed debe ser > 0: ' + c.soldierSpeed);
    if (!(num(c.soldierPower) && c.soldierPower > 0)) err('castes.soldierPower debe ser > 0: ' + c.soldierPower);
    if (!(int(c.patrolRadius) && c.patrolRadius >= 3)) err('castes.patrolRadius debe ser entero >= 3: ' + c.patrolRadius);
  }

  // af-threat: la amenaza letal. hp > 0; killRadius entero >= 1; killSec > 0; moveSpeed en
  // (0, species.walkSpeed) (la invasion REPTA: mas lenta que las hormigas); y ademas
  // hp / castes.soldierPower < terrain.threatSec (una soldado sola llega a matarla a tiempo).
  function ruleThreat({ data, add }) {
    if (!('threatCfg' in data)) return;
    const t = data.threatCfg || {};
    const err = m => add('error', 'af-threat', m);
    if (!(num(t.hp) && t.hp > 0)) err('threatCfg.hp debe ser > 0: ' + t.hp);
    if (!(int(t.killRadius) && t.killRadius >= 1)) err('threatCfg.killRadius debe ser entero >= 1: ' + t.killRadius);
    if (!(num(t.killSec) && t.killSec > 0)) err('threatCfg.killSec debe ser > 0: ' + t.killSec);
    const walk = data.species && data.species.walkSpeed;
    if (!(num(t.moveSpeed) && t.moveSpeed > 0 && num(walk) && t.moveSpeed < walk))
      err('threatCfg.moveSpeed debe estar en (0, species.walkSpeed=' + walk + '): la invasion repta: ' + t.moveSpeed);
    const power = data.castes && data.castes.soldierPower;
    const threatSec = data.terrain && data.terrain.threatSec;
    if (num(t.hp) && num(power) && power > 0 && num(threatSec) && !(t.hp / power < threatSec))
      err('threatCfg.hp/castes.soldierPower (' + (t.hp / power) + ') debe ser < terrain.threatSec (' + threatSec + '): una soldado sola debe poder matarla');
  }

  // af-queen: la reina, corazon reproductivo de la colonia. hp entero >= 2 (aguanta mas de un
  // golpe); upkeepPerHour > 0 (come); replacementSec > 2*colony.eggSec (perderla duele mas que
  // un huevo, pero es reemplazable: cozy, no permadeath). Cruce de balance: soldados a tiempo
  // la salvan -> threatCfg.hp / castes.soldierPower < queen.hp * threatCfg.killSec.
  function ruleQueen({ data, add }) {
    if (!('queen' in data)) return;
    const q = data.queen || {};
    const err = m => add('error', 'af-queen', m);
    if (!(int(q.hp) && q.hp >= 2)) err('queen.hp debe ser entero >= 2: ' + q.hp);
    if (!(num(q.upkeepPerHour) && q.upkeepPerHour > 0)) err('queen.upkeepPerHour debe ser > 0: ' + q.upkeepPerHour);
    const eggSec = data.colony && data.colony.eggSec;
    if (!(num(q.replacementSec) && num(eggSec) && q.replacementSec > 2 * eggSec))
      err('queen.replacementSec debe ser > 2*colony.eggSec (' + (num(eggSec) ? 2 * eggSec : '?') + '): ' + q.replacementSec);
    const power = data.castes && data.castes.soldierPower;
    const thp = data.threatCfg && data.threatCfg.hp;
    const killSec = data.threatCfg && data.threatCfg.killSec;
    if (num(thp) && num(power) && power > 0 && num(q.hp) && num(killSec) && !(thp / power < q.hp * killSec))
      err('threatCfg.hp/soldierPower (' + (thp / power) + ') debe ser < queen.hp*killSec (' + (q.hp * killSec) + '): soldado a tiempo deben salvar a la reina');
  }

  // af-chambers: lista de camaras (>=2, tipos unicos, incluye nursery y fungus). atAnts entero
  // CRECIENTE; w >= 3, h >= 2 (enteros). nursery.eggMul en (0,1); fungus.ratePerHour > 0 y
  // fungus.tendersNeeded entero >= 1.
  function ruleChambers({ data, add }) {
    if (!('chambers' in data)) return;
    const ch = data.chambers;
    const err = m => add('error', 'af-chambers', m);
    if (!Array.isArray(ch) || ch.length < 2) { err('chambers debe ser una lista de >=2 camaras'); return; }
    const types = ch.map(x => x && x.type);
    if (!(types.includes('nursery') && types.includes('fungus'))) err('chambers debe incluir los tipos nursery y fungus');
    if (new Set(types).size !== types.length) err('chambers: los tipos deben ser unicos: ' + JSON.stringify(types));
    let prev = 0;
    for (const x of ch) {
      const c = x || {};
      if (!(int(c.atAnts) && c.atAnts > prev)) err('chambers.' + c.type + '.atAnts debe ser entero y creciente: ' + c.atAnts);
      else prev = c.atAnts;
      if (!(int(c.w) && c.w >= 3 && int(c.h) && c.h >= 2)) err('chambers.' + c.type + ' muy chica (w>=3, h>=2): ' + JSON.stringify([c.w, c.h]));
    }
    const nursery = ch.find(x => x && x.type === 'nursery') || {};
    if (!(num(nursery.eggMul) && nursery.eggMul > 0 && nursery.eggMul < 1)) err('nursery.eggMul debe estar en (0,1): ' + nursery.eggMul);
    const fungus = ch.find(x => x && x.type === 'fungus') || {};
    if (!(num(fungus.ratePerHour) && fungus.ratePerHour > 0)) err('fungus.ratePerHour debe ser > 0: ' + fungus.ratePerHour);
    if (!(int(fungus.tendersNeeded) && fungus.tendersNeeded >= 1)) err('fungus.tendersNeeded debe ser entero >= 1: ' + fungus.tendersNeeded);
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
      'digging', 'following', 'fleeing', 'inNest', 'newColony', 'saved',
      'worker', 'soldier', 'patrolling', 'attacking', 'tending', 'nursery', 'fungus', 'soldierRatio'])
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
    { key: 'CASTES', from: 'castes' },
    { key: 'THREATCFG', from: 'threatCfg' },
    { key: 'CHAMBERS', from: 'chambers', default: [] },
    { key: 'QUEEN', from: 'queen' },
  ];

  return {
    id: 'antfarm',
    specVersion: '0.1',
    sections: [
      'Overview', 'Species', 'Castes', 'Queen', 'Pheromone', 'Colony', 'Chambers', 'Terrain',
      'Threat', 'Palette', 'Sim', 'Texts', 'Names', 'Materials', 'Prefabs',
      'Structures', "Do's and Don'ts",
    ],
    required: ['version', 'name', 'profile'],
    // Reutiliza las referencias del perfil voxel (prefab/structure -> materials/prefabs).
    refs: (voxel.refs || []).slice(),
    // Reutiliza las reglas voxel (materiales, prefabs, estructuras) y agrega las de ANTFARM.
    rules: (voxel.rules || []).concat([
      rulePheromone, ruleTerrain, ruleSpecies, ruleColony, rulePalette, ruleSim, ruleTexts, ruleNames,
      ruleCastes, ruleThreat, ruleChambers, ruleQueen,
    ]),
    // Reutiliza el derive voxel (MATERIALS/PREFABS/STRUCTURES/VOXELS) y agrega las colecciones de ANTFARM.
    derive: (voxel.derive || []).concat(afDerive),
  };
});
