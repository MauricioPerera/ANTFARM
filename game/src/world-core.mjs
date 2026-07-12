// world-core: diorama voxel en corte lateral — terreno excavable + feromonas deterministas.
// ESM PURO: sin imports, sin Date, sin Math.random. Todo JSON-serializable y determinista.
// Contrato: knowledge/contracts/antfarm-world.md

export const CELL = { AIR: 0, SOIL: 1, STONE: 2, TUNNEL: 3, NEST: 4 };

// Orden ortogonal fijo N, E, S, W.
const NEIGHBORS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

function idx(world, x, y) { return y * world.w + x; }

function inRange(world, x, y) {
  return x >= 0 && y >= 0 && x < world.w && y < world.h;
}

export function createWorld({ game, seed }) {
  const T = game.TERRAIN;
  const w = T.w, h = T.h;
  const [nx, ny] = T.nest;
  const terrain = new Array(w * h);
  // Superficie: filas [0, surfaceRows) todas AIR; subsuelo SOIL.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      terrain[y * w + x] = y < T.surfaceRows ? CELL.AIR : CELL.SOIL;
    }
  }
  // Tunel inicial recto: columna del nido desde la superficie hasta la camara.
  for (let y = T.surfaceRows; y < ny; y++) terrain[y * w + nx] = CELL.TUNNEL;
  // Camara NEST ~3x2 alrededor del nido.
  for (let y = ny; y <= ny + 1 && y < h; y++) {
    for (let x = nx - 1; x <= nx + 1; x++) {
      if (x >= 0 && x < w) terrain[y * w + x] = CELL.NEST;
    }
  }
  return {
    w, h,
    surfaceRows: T.surfaceRows,
    digSec: T.digSec,
    threatSec: T.threatSec,
    nest: [nx, ny],
    seed,
    terrain,
    pher: { food: new Array(w * h).fill(0), home: new Array(w * h).fill(0) },
    digWork: {},
    food: [],
    threats: [],
    foodStored: 0,
  };
}

export function cellAt(world, x, y) {
  if (!inRange(world, x, y)) return CELL.STONE; // borde solido
  return world.terrain[idx(world, x, y)];
}

export function isPassable(world, x, y) {
  const c = cellAt(world, x, y);
  return c === CELL.AIR || c === CELL.TUNNEL || c === CELL.NEST;
}

export function placeFood(world, x, y, amount) {
  if (cellAt(world, x, y) !== CELL.AIR) return { ok: false };
  world.food.push({ x, y, amount });
  return { ok: true };
}

export function placeStone(world, x, y) {
  if (cellAt(world, x, y) !== CELL.SOIL) return { ok: false };
  world.terrain[idx(world, x, y)] = CELL.STONE;
  return { ok: true };
}

export function placeThreat(world, x, y) {
  if (y >= world.surfaceRows || cellAt(world, x, y) !== CELL.AIR) return { ok: false };
  world.threats.push({ x, y, ttlSec: world.threatSec });
  return { ok: true };
}

export function digProgress(world, x, y, workSec) {
  if (cellAt(world, x, y) !== CELL.SOIL) return false;
  const key = x + ',' + y;
  const acc = (world.digWork[key] || 0) + workSec;
  if (acc >= world.digSec) {
    delete world.digWork[key];
    world.terrain[idx(world, x, y)] = CELL.TUNNEL;
    return true;
  }
  world.digWork[key] = acc;
  return false;
}

export function depositPheromone(world, field, x, y, amt) {
  if (!inRange(world, x, y)) return;
  world.pher[field][idx(world, x, y)] += amt;
}

export function pheromoneAt(world, field, x, y) {
  if (!inRange(world, x, y)) return 0;
  return world.pher[field][idx(world, x, y)];
}

function passableDegree(world, x, y) {
  let d = 0;
  for (const [dx, dy] of NEIGHBORS) if (isPassable(world, x + dx, y + dy)) d++;
  return d;
}

// Difusion (solo entre pasables, conserva masa) + evaporacion + limpieza exacta.
function stepField(world, arr, f, evap, clean) {
  const next = new Array(arr.length).fill(0);
  for (let y = 0; y < world.h; y++) {
    for (let x = 0; x < world.w; x++) {
      if (!isPassable(world, x, y)) continue;
      let v = arr[idx(world, x, y)] * (1 - f);
      for (const [dx, dy] of NEIGHBORS) {
        const nx = x + dx, ny = y + dy;
        const deg = isPassable(world, nx, ny) ? passableDegree(world, nx, ny) : 0;
        if (deg > 0) v += (arr[idx(world, nx, ny)] * f) / deg;
      }
      const nv = v * evap;
      next[idx(world, x, y)] = nv < clean ? 0 : nv;
    }
  }
  return next;
}

export function tickWorld(world, game, dt) {
  // Amenazas: restan ttl y expiran.
  const alive = [];
  for (const t of world.threats) {
    t.ttlSec -= dt;
    if (t.ttlSec > 0) alive.push(t);
  }
  world.threats = alive;
  // Feromonas: campos independientes.
  const P = game.PHEROMONE;
  const f = Math.min(P.diffuseRate * dt, 1);
  const evap = 1 - Math.min(P.evapRate * dt, 1); // clamp dt*evapRate < 1
  const clean = P.threshold * 0.1;
  world.pher.food = stepField(world, world.pher.food, f, evap, clean);
  world.pher.home = stepField(world, world.pher.home, f, evap, clean);
}
