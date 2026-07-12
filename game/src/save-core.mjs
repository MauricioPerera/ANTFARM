// save-core: persistencia fiel del diorama ANTFARM (world + colonia).
// ESM PURO: sin Date, sin Math.random, sin imports. Generico sobre datos planos
// JSON-serializables — NO conoce world-core ni ants-core. Determinista; jamas lanza.
// Contrato: knowledge/contracts/antfarm-ui.md
export const SAVE_VERSION = 1;

// Clon profundo via JSON: rompe TODA referencia compartida y normaliza el orden de
// claves de forma determinista. Todo el estado (terrain/pher arrays, digWork, food,
// threats, ants, eggs, numeros) es JSON-safe, asi que el round-trip es exacto.
function deepClone(x) {
  return JSON.parse(JSON.stringify(x));
}

// serializeState({world, col}) -> {v, world, col} clonado profundo.
export function serializeState(state) {
  const src = state || {};
  return { v: SAVE_VERSION, world: deepClone(src.world), col: deepClone(src.col) };
}

// restoreState(data) -> {world, col} | null. Ante cualquier dato invalido o de version
// distinta devuelve null; nunca lanza (JSON corrupto/tipos raros se tragan).
export function restoreState(data) {
  try {
    if (!data || typeof data !== 'object') return null;
    if (data.v !== SAVE_VERSION) return null;
    if (!data.world || typeof data.world !== 'object') return null;
    if (!data.col || typeof data.col !== 'object') return null;
    return { world: deepClone(data.world), col: deepClone(data.col) };
  } catch (_e) {
    return null;
  }
}
