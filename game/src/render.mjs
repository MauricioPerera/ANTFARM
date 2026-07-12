// game/src/render.mjs — la capa VISIBLE de ANTFARM en Three.js.
// Modulo ESM importado por game/antfarm.html. Consume (no reimplementa):
//   world-core, ants-core, save-core, window.GAME y window.ThreeVoxelAdapter.
// Diorama de CORTE LATERAL orbitable: terreno voxel, feromonas brillantes, hormigas,
// dia/noche, UI observacional y autosave. Ver knowledge/contracts/antfarm-ui.md.
import * as THREE from 'three';
import {
  createWorld, cellAt, CELL, tickWorld,
  placeFood, placeStone, placeThreat,
} from './world-core.mjs';
import { createColony, initColony, tickColony, antInfo } from './ants-core.mjs';
import { serializeState, restoreState } from './save-core.mjs';

// Clave del autosave en localStorage (persistencia del diorama entre sesiones).
const SAVE_KEY = 'antfarm-save-v1';
// Semilla fija: misma colonia reproducible al arrancar limpio.
const WORLD_SEED = 20260711;
const COLONY_SEED = 424242;
// Profundidad (en celdas) del bloque de corte: la cara frontal es el corte visible.
const SLAB_DEPTH = 2;
const FRONT = SLAB_DEPTH + 0.12; // z de lo que se apoya sobre la cara del corte
const ANT_SCALE = 0.25;

// --------------------------------------------------------------------------
// Utilidades de color / geometria compartidas (NADA por frame).
const rgb = (a) => new THREE.Color(a[0] / 255, a[1] / 255, a[2] / 255);
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const _matCache = new Map();
function stdMat(colorArr, opts = {}) {
  const key = colorArr.join(',') + '|' + JSON.stringify(opts);
  let m = _matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial(Object.assign({ color: rgb(colorArr), roughness: 0.9 }, opts));
    _matCache.set(key, m);
  }
  return m;
}

// Angulo (en el plano XY del corte) al que apunta cada rumbo N,E,S,W de una hormiga.
// dir 0=N (celda y baja -> worldY sube), 1=E, 2=S, 3=W.
const DIR_ANGLE = { 0: Math.PI / 2, 1: 0, 2: -Math.PI / 2, 3: Math.PI };

export function start(opts = {}) {
  const GAME = window.GAME;
  const Adapter = window.ThreeVoxelAdapter;
  if (!GAME || !Adapter) throw new Error('Falta window.GAME o window.ThreeVoxelAdapter');
  const container = opts.container || document.getElementById('app');
  const PALETTE = GAME.PALETTE, TEXTS = GAME.TEXTS, SIM = GAME.SIM;

  // ---- Estado del mundo: continuar el guardado o arrancar limpio -----------
  let world, col;
  const boot = loadOrCreate();
  world = boot.world; col = boot.col;
  const W = world.w, H = world.h;

  // Mapeo celda -> mundo 3D (corte lateral: X = x, Y = alto, Z = profundidad).
  const wx = (x) => x + 0.5;
  const wy = (y) => H - y - 0.5;
  // Celda desde una coordenada de mundo sobre la cara del corte.
  function cellFromWorld(px, py) {
    const cx = Math.max(0, Math.min(W - 1, Math.floor(px)));
    const cy = Math.max(0, Math.min(H - 1, H - 1 - Math.floor(py)));
    return [cx, cy];
  }

  // ---- Escena / renderer ---------------------------------------------------
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 2000);

  // Luces: hemi + ambiente + sol direccional (dia/noche los modula).
  const hemi = new THREE.HemisphereLight(0xffffff, 0x30281f, 0.5); scene.add(hemi);
  const ambient = new THREE.AmbientLight(0xffffff, 0.45); scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xffffff, 1.0);
  sun.position.set(W * 0.3, H * 1.2, SLAB_DEPTH + H); scene.add(sun);

  // ---- Grupos --------------------------------------------------------------
  const terrainGroup = new THREE.Group(); scene.add(terrainGroup); // terreno estatico
  const antGroup = new THREE.Group(); scene.add(antGroup);         // hormigas
  const propGroup = new THREE.Group(); scene.add(propGroup);       // huevos/migas
  const threatGroup = new THREE.Group(); scene.add(threatGroup);   // amenazas
  scene.add(makeBackWall());

  // ---- Prefabs voxel (plantillas cacheadas; se clonan por objeto) ----------
  const _prefabTpl = new Map();
  function prefabTemplate(name) {
    let t = _prefabTpl.get(name);
    if (!t) {
      const struct = GAME.VOXELS[name];
      const mesh = Adapter.voxelsToInstancedMesh(struct, GAME.MATERIALS, THREE);
      const bmin = struct.bounds.min, bmax = struct.bounds.max;
      t = { mesh, cx: (bmin[0] + bmax[0] + 1) / 2, cy: bmin[1], cz: (bmin[2] + bmax[2] + 1) / 2 };
      _prefabTpl.set(name, t);
    }
    return t;
  }
  function prefabInstance(name, scale) {
    const t = prefabTemplate(name);
    const inner = t.mesh.clone();
    inner.position.set(-t.cx, -t.cy, -t.cz);
    const g = new THREE.Group();
    g.add(inner);
    g.scale.setScalar(scale);
    return g;
  }

  // ---- Terreno: un InstancedMesh de celdas solidas + tapa de pasto ---------
  // Estatico salvo excavaciones/piedra: se refresca por throttle cuando cambia.
  let terrainMesh = null, grassMesh = null;
  function isSolid(c) { return c === CELL.SOIL || c === CELL.STONE; }
  // Tono intermedio entre las dos tierras (determinista, precomputado).
  const SOIL_LIGHT = PALETTE.soilLight, SOIL_DARK = PALETTE.soilDark;
  const SOIL_MID = [
    (SOIL_LIGHT[0] + SOIL_DARK[0]) / 2,
    (SOIL_LIGHT[1] + SOIL_DARK[1]) / 2,
    (SOIL_LIGHT[2] + SOIL_DARK[2]) / 2,
  ];
  // 3 tonos con distribucion pseudo-irregular por hash de celda (modulo 5): 0-1 claro,
  // 2-3 oscuro, 4 intermedio. Rompe el efecto damero sin dejar de ser determinista.
  function cellColor(x, y, c) {
    if (c === CELL.STONE) return rgb(GAME.MATERIALS.stone.color);
    const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
    const m = h % 5;
    if (m <= 1) return rgb(SOIL_LIGHT);
    if (m <= 3) return rgb(SOIL_DARK);
    return rgb(SOIL_MID);
  }
  function rebuildTerrain() {
    disposeGroup(terrainGroup);
    const solids = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (isSolid(world.terrain[y * W + x])) solids.push([x, y]);
    }
    const geo = new THREE.BoxGeometry(1, 1, SLAB_DEPTH);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.95 });
    terrainMesh = new THREE.InstancedMesh(geo, mat, solids.length);
    const m4 = new THREE.Matrix4(), col3 = new THREE.Color();
    solids.forEach(([x, y], i) => {
      m4.makeTranslation(wx(x), wy(y), SLAB_DEPTH / 2);
      terrainMesh.setMatrixAt(i, m4);
      col3.copy(cellColor(x, y, world.terrain[y * W + x]));
      terrainMesh.setColorAt(i, col3);
    });
    terrainMesh.instanceMatrix.needsUpdate = true;
    if (terrainMesh.instanceColor) terrainMesh.instanceColor.needsUpdate = true;
    terrainGroup.add(terrainMesh);
    buildGrass();
  }
  // Tapa de pasto sobre cada celda solida cuya celda de arriba es aire (la superficie).
  function buildGrass() {
    const tops = [];
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
      if (isSolid(world.terrain[y * W + x]) && cellAt(world, x, y - 1) === CELL.AIR) tops.push([x, y]);
    }
    const geo = new THREE.BoxGeometry(1, 0.22, SLAB_DEPTH + 0.04);
    grassMesh = new THREE.InstancedMesh(geo, stdMat(PALETTE.grass, { roughness: 1 }), tops.length);
    const m4 = new THREE.Matrix4();
    tops.forEach(([x, y], i) => { m4.makeTranslation(wx(x), wy(y) + 0.5, SLAB_DEPTH / 2); grassMesh.setMatrixAt(i, m4); });
    grassMesh.instanceMatrix.needsUpdate = true;
    terrainGroup.add(grassMesh);
  }
  // Pared trasera oscura (color tunnel): los huecos TUNNEL/NEST la dejan ver.
  // SOLO cubre el subsuelo (de la linea de superficie hacia abajo); detras de las filas
  // de aire (y < surfaceRows) NO hay pared, asi que ahi se ve el cielo (scene.background).
  function makeBackWall() {
    const t = PALETTE.tunnel;
    const sub = H - world.surfaceRows; // alto del subsuelo en unidades de mundo
    const back = new THREE.Mesh(UNIT_BOX, stdMat([t[0] * 0.6, t[1] * 0.6, t[2] * 0.6], { roughness: 1 }));
    back.scale.set(W, sub, 0.2);
    back.position.set(W / 2, sub / 2, -0.1);
    return back;
  }
  // Firma barata del terreno: cambia al excavar (SOIL->TUNNEL) o poner piedra (SOIL->STONE).
  function terrainSig() {
    let tun = 0, sto = 0;
    for (let i = 0; i < world.terrain.length; i++) {
      const c = world.terrain[i];
      if (c === CELL.TUNNEL) tun++; else if (c === CELL.STONE) sto++;
    }
    return tun * 1000003 + sto;
  }

  // ---- Overlay de feromonas 'food': UN solo InstancedMesh reutilizado ------
  // Quads aditivos ambar; alpha (brillo) proporcional al valor, con tope glowMax.
  const AMBER = new THREE.Color(1.0, 0.66, 0.22);
  const pherGeo = new THREE.PlaneGeometry(1, 1);
  // Sin vertexColors: el color por instancia va por instanceColor (mismo patron que el
  // adaptador voxel). Blending aditivo => brillo ∝ (color * glow) sumado al fondo.
  const pherMat = new THREE.MeshBasicMaterial({
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const pherMesh = new THREE.InstancedMesh(pherGeo, pherMat, W * H);
  pherMesh.count = 0;
  scene.add(pherMesh);
  const _pm4 = new THREE.Matrix4(), _pc = new THREE.Color();
  function refreshPheromones() {
    const thr = GAME.PHEROMONE.threshold, cap = PALETTE.glowMax;
    const food = world.pher.food;
    let n = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const v = food[y * W + x];
      if (v <= thr) continue;
      const glow = Math.min(v, 1) * cap;
      _pm4.makeTranslation(wx(x), wy(y), FRONT);
      pherMesh.setMatrixAt(n, _pm4);
      _pc.copy(AMBER).multiplyScalar(glow);
      pherMesh.setColorAt(n, _pc);
      n++;
    }
    pherMesh.count = n;
    pherMesh.instanceMatrix.needsUpdate = true;
    if (pherMesh.instanceColor) pherMesh.instanceColor.needsUpdate = true;
  }

  // ---- Hormigas: un clone del prefab 'ant' por hormiga, orientado al rumbo --
  const antEntries = new Map(); // id -> group
  const _q1 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  const _qz = new THREE.Quaternion(), _zAxis = new THREE.Vector3(0, 0, 1);
  function orientAnt(g, dir) {
    _qz.setFromAxisAngle(_zAxis, (DIR_ANGLE[dir] || 0) + Math.PI / 2);
    g.quaternion.copy(_qz).multiply(_q1);
  }
  function updateAnts() {
    const seen = new Set();
    for (const a of col.ants) {
      seen.add(a.id);
      let g = antEntries.get(a.id);
      if (!g) { g = prefabInstance('ant', ANT_SCALE); g.userData.antId = a.id; antGroup.add(g); antEntries.set(a.id, g); }
      g.position.set(wx(a.x), wy(a.y), FRONT + 0.15);
      orientAnt(g, a.dir);
    }
    for (const [id, g] of antEntries) {
      if (!seen.has(id)) { antGroup.remove(g); antEntries.delete(id); }
    }
  }

  // ---- Huevos (nido) + migas (comida en superficie) ------------------------
  function foodScale(amount) { return 0.16 + Math.min(amount, 10) * 0.03; }
  function rebuildProps() {
    disposeGroup(propGroup);
    for (const e of col.eggs) {
      const g = prefabInstance('egg', 0.3);
      g.position.set(wx(e.x), wy(e.y), FRONT + 0.1);
      propGroup.add(g);
    }
    for (const f of world.food) {
      const g = prefabInstance('food', foodScale(f.amount));
      g.position.set(wx(f.x), wy(f.y), FRONT + 0.1);
      propGroup.add(g);
    }
  }
  function propsSig() {
    let s = col.eggs.length + '|';
    for (const f of world.food) s += f.x + ',' + f.y + ':' + f.amount + ';';
    return s;
  }

  // ---- Amenazas: marcador rojo pulsante ------------------------------------
  const threatMat = new THREE.MeshBasicMaterial({ color: 0xff3322, transparent: true, opacity: 0.85 });
  const threatEntries = new Map(); // threat obj -> mesh
  function updateThreats(clock) {
    const seen = new Set();
    for (const t of world.threats) {
      seen.add(t);
      let m = threatEntries.get(t);
      if (!m) { m = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 10), threatMat); threatGroup.add(m); threatEntries.set(t, m); }
      const s = 1 + 0.25 * Math.sin(clock * 6);
      m.scale.setScalar(s);
      m.position.set(wx(t.x), wy(t.y), FRONT + 0.4);
    }
    for (const [t, m] of threatEntries) {
      if (!seen.has(t)) { threatGroup.remove(m); m.geometry.dispose(); threatEntries.delete(t); }
    }
  }

  // ---- Dia / noche ---------------------------------------------------------
  let clock = 0; // segundos de reloj del mundo (UI-only; no toca la sim)
  function dayFrac() { return (clock % SIM.dayLengthSec) / SIM.dayLengthSec; }
  function applyDayNight() {
    // luz de dia en el mediodia (frac 0.5), noche en 0/1.
    const day = Math.max(0, Math.sin(dayFrac() * Math.PI));
    const sky = rgb(PALETTE.skyNight).lerp(rgb(PALETTE.skyDay), day);
    scene.background = sky;
    sun.intensity = 0.15 + 0.95 * day;
    sun.color.setHSL(0.09, 0.5, 0.5 + 0.25 * day);
    ambient.intensity = 0.25 + 0.3 * day;
    hemi.intensity = 0.3 + 0.35 * day;
  }

  // ---- Camara: orbita a mano (sin OrbitControls) ---------------------------
  const camTarget = new THREE.Vector3(W / 2, H * 0.45, SLAB_DEPTH / 2);
  const spanMax = Math.max(W, H);
  let az = 0, el = 0.22, rad = spanMax * 1.15;
  const MIN_R = spanMax * 0.35, MAX_R = spanMax * 2.6;
  function applyCamera() {
    const ce = Math.cos(el), se = Math.sin(el);
    camera.position.set(
      camTarget.x + rad * ce * Math.sin(az),
      camTarget.y + rad * se,
      camTarget.z + rad * ce * Math.cos(az),
    );
    camera.lookAt(camTarget);
  }
  function orbitBy(dx, dy) {
    az -= dx * 0.005;
    el = Math.max(-0.25, Math.min(1.4, el + dy * 0.005));
    applyCamera();
  }
  function zoomBy(factor) { rad = Math.min(MAX_R, Math.max(MIN_R, rad * factor)); applyCamera(); }
  function panBy(dx, dy) {
    const right = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az));
    camTarget.addScaledVector(right, dx).add(new THREE.Vector3(0, dy, 0));
    applyCamera();
  }

  // ---- Interaccion: modos, colocacion, hover -------------------------------
  const MODES = { e: 'observe', 1: 'food', 2: 'stone', 3: 'threat' };
  let mode = 'observe';
  const raycaster = new THREE.Raycaster();
  const frontPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -SLAB_DEPTH);
  let dragging = false, lastPointer = { x: 0, y: 0 };

  function ndc(ev) {
    const rect = renderer.domElement.getBoundingClientRect();
    return { x: ((ev.clientX - rect.left) / rect.width) * 2 - 1, y: -((ev.clientY - rect.top) / rect.height) * 2 + 1 };
  }
  function cellFromEvent(ev) {
    raycaster.setFromCamera(ndc(ev), camera);
    const hit = new THREE.Vector3();
    if (!raycaster.ray.intersectPlane(frontPlane, hit)) return null;
    return cellFromWorld(hit.x, hit.y);
  }
  function placeByMode(kind, x, y) {
    if (kind === 'food') return placeFood(world, x, y, 6);
    if (kind === 'stone') return placeStone(world, x, y);
    if (kind === 'threat') return placeThreat(world, x, y);
    return { ok: false };
  }
  function doPlace(ev) {
    const c = cellFromEvent(ev);
    if (!c) return;
    const res = placeByMode(mode, c[0], c[1]);
    if (!res || res.ok === false) showNotice('Aca no (' + (TEXTS[mode] || mode) + ')');
    else { refreshTerrainIfChanged(); refreshPropsIfChanged(); }
  }

  function onDown(ev) {
    if (ev.button === 0 && mode !== 'observe') { doPlace(ev); return; }
    dragging = true; lastPointer = { x: ev.clientX, y: ev.clientY };
  }
  function onMove(ev) {
    if (dragging) {
      const dx = ev.clientX - lastPointer.x, dy = ev.clientY - lastPointer.y;
      lastPointer = { x: ev.clientX, y: ev.clientY };
      orbitBy(dx, dy);
      return;
    }
    if (mode === 'observe') hoverAnt(ev);
  }
  function onUp() { dragging = false; }

  // Hover sobre una hormiga -> tooltip nombre + estado.
  const panel = opts.panel || document.getElementById('inspect');
  function hoverAnt(ev) {
    raycaster.setFromCamera(ndc(ev), camera);
    const hits = raycaster.intersectObjects(antGroup.children, true);
    let id = null;
    for (const h of hits) { let o = h.object; while (o && id == null) { if (o.userData.antId != null) id = o.userData.antId; o = o.parent; } if (id != null) break; }
    if (id == null) { if (panel) panel.style.display = 'none'; return; }
    const info = antInfo(col, id);
    if (!info || !panel) return;
    panel.innerHTML = `<div class="ins-h">${info.name}</div><div class="ins-sub">${TEXTS[info.state] || info.state}</div>`;
    panel.style.display = 'block';
    panel.style.left = (ev.clientX + 14) + 'px';
    panel.style.top = (ev.clientY + 14) + 'px';
  }

  // ---- Aviso breve ---------------------------------------------------------
  const notice = opts.notice || document.getElementById('notice');
  let noticeTimer = null;
  function showNotice(text) {
    if (!notice) return;
    notice.textContent = text; notice.style.display = 'block';
    if (noticeTimer) clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { notice.style.display = 'none'; }, 1400);
  }

  // ---- HUD -----------------------------------------------------------------
  const hud = opts.hud || document.getElementById('hud');
  function fmtClock() {
    const t = dayFrac() * 24;
    const hh = Math.floor(t) % 24, mm = Math.floor((t - Math.floor(t)) * 60);
    return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  }
  function updateHUD() {
    if (!hud) return;
    hud.innerHTML =
      `<span class="hud-clock">${fmtClock()}</span>` +
      `<span class="hud-pop">${TEXTS.ants} ${col.ants.length}</span>` +
      `<span class="hud-food">${TEXTS.foodStored} ${world.foodStored}</span>` +
      `<span class="hud-mode">modo: ${TEXTS[mode] || mode}</span>` +
      `<span class="hud-keys">1 ${TEXTS.food} · 2 ${TEXTS.stone} · 3 ${TEXTS.threat} · E ${TEXTS.observe} · drag orbita · rueda zoom · WASD paneo</span>`;
    highlightModeButtons();
  }
  function highlightModeButtons() {
    const bar = opts.modebar || document.getElementById('modes');
    if (!bar) return;
    for (const btn of bar.querySelectorAll('button')) btn.classList.toggle('active', btn.dataset.mode === mode);
  }
  function setMode(m) { mode = m; updateHUD(); }

  // ---- Listeners -----------------------------------------------------------
  const dom = renderer.domElement;
  dom.addEventListener('mousedown', onDown);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
  dom.addEventListener('contextmenu', (e) => e.preventDefault());
  dom.addEventListener('wheel', (e) => { e.preventDefault(); zoomBy(e.deltaY > 0 ? 1.1 : 1 / 1.1); }, { passive: false });
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (MODES[k] != null) { setMode(MODES[k]); return; }
    const step = rad * 0.04;
    if (k === 'w' || k === 'arrowup') panBy(0, step);
    else if (k === 's' || k === 'arrowdown') panBy(0, -step);
    else if (k === 'a' || k === 'arrowleft') panBy(-step, 0);
    else if (k === 'd' || k === 'arrowright') panBy(step, 0);
  });
  const modebar = opts.modebar || document.getElementById('modes');
  if (modebar) for (const btn of modebar.querySelectorAll('button')) btn.addEventListener('click', () => setMode(btn.dataset.mode));

  // ---- Loop ----------------------------------------------------------------
  let lastTerrainSig = '', lastPropsSig = '';
  function refreshTerrainIfChanged() { const s = terrainSig(); if (s !== lastTerrainSig) { lastTerrainSig = s; rebuildTerrain(); } }
  function refreshPropsIfChanged() { const s = propsSig(); if (s !== lastPropsSig) { lastPropsSig = s; rebuildProps(); } }

  let terrainAcc = 0;
  function frame(dt) {
    clock += dt;
    // Simulacion sellada: mundo + colonia (cero logica de negocio aca).
    tickWorld(world, GAME, dt);
    tickColony(col, world, GAME, dt);
    // Terreno solo cambia al excavar: chequeo por throttle ~0.5 s.
    terrainAcc += dt;
    if (terrainAcc >= 0.5) { terrainAcc = 0; refreshTerrainIfChanged(); }
    refreshPropsIfChanged();
    updateAnts();
    updateThreats(clock);
    refreshPheromones();
    applyDayNight();
    updateHUD();
  }

  function resize() {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  // Estado visual inicial
  resize();
  applyCamera();
  rebuildTerrain(); lastTerrainSig = terrainSig();
  rebuildProps(); lastPropsSig = propsSig();
  updateAnts();
  refreshPheromones();
  applyDayNight();
  updateHUD();

  // ---- FPS: promedio del ultimo segundo ------------------------------------
  const fpsSamples = [];
  function sampleFps(dt) {
    if (dt > 0) fpsSamples.push(dt);
    let acc = 0, i = fpsSamples.length;
    while (i > 0 && acc < 1) { acc += fpsSamples[--i]; }
    if (i > 0) fpsSamples.splice(0, i);
    const sum = fpsSamples.reduce((a, b) => a + b, 0);
    return fpsSamples.length && sum > 0 ? fpsSamples.length / sum : 0;
  }
  let lastFps = 0;

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05);
    last = now;
    lastFps = sampleFps(dt);
    frame(dt);
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // renderOnce: fuerza un render + refresco de overlays (rAF suspendido con pestana oculta).
  function renderOnce() {
    refreshTerrainIfChanged();
    refreshPropsIfChanged();
    updateAnts();
    updateThreats(clock);
    refreshPheromones();
    applyDayNight();
    updateHUD();
    renderer.render(scene, camera);
  }

  // ---- Persistencia --------------------------------------------------------
  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(serializeState({ world, col }))); return true; }
    catch (_e) { return false; }
  }
  function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (_e) { /* noop */ } }
  setInterval(() => { if (save()) showNotice(TEXTS.saved); }, 10000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });
  window.addEventListener('beforeunload', () => { save(); });

  // Boton "Nueva colonia": confirm nativo -> borra el save y recarga limpio.
  const newColonyBtn = opts.newColonyBtn || document.getElementById('newColony');
  if (newColonyBtn) {
    newColonyBtn.textContent = TEXTS.newColony;
    newColonyBtn.addEventListener('click', () => { if (window.confirm(TEXTS.newColony + '?')) { clearSave(); location.reload(); } });
  }

  // ---- Hook de verificacion del PM -----------------------------------------
  // Fija el reloj visual a una hora del dia (t en 0..1; 0.5 = mediodia). Permite al PM
  // verificar la noche con la pestana oculta (rAF suspendido): setTimeOfDay(t)+renderOnce.
  function setTimeOfDay(t) {
    const frac = ((Number(t) % 1) + 1) % 1; // normaliza a [0,1)
    clock = frac * SIM.dayLengthSec;
    applyDayNight();
    return frac;
  }
  const AF = {
    world, col, game: GAME, renderer, scene, camera, renderOnce,
    place: (kind, x, y) => placeByMode(kind, x, y),
    save, clearSave,
    fps: () => lastFps,
    setMode, setTimeOfDay,
  };
  window.AF = AF;
  return AF;

  // ---- Arranque: restaurar del save o crear diorama nuevo ------------------
  function loadOrCreate() {
    let restored = null;
    try { const raw = localStorage.getItem(SAVE_KEY); if (raw) restored = restoreState(JSON.parse(raw)); }
    catch (_e) { restored = null; }
    if (restored) return { world: restored.world, col: restored.col };
    const w = createWorld({ game: GAME, seed: WORLD_SEED });
    const c = createColony({ seed: COLONY_SEED });
    initColony(c, w, GAME);
    return { world: w, col: c };
  }
}

// Libera geometrias propias (no las compartidas cacheadas) de un grupo.
function disposeGroup(group) {
  for (let i = group.children.length - 1; i >= 0; i--) {
    const c = group.children[i];
    group.remove(c);
    c.traverse((o) => { if (o.geometry && o.geometry !== UNIT_BOX) o.geometry.dispose(); });
  }
}
