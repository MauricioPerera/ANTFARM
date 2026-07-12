---
type: 'Task Contract'
title: 'Datos de ANTFARM: GAME.md + perfil antfarm sellado'
description: 'Fuente unica de datos del diorama de hormigas (especies, feromonas, colonia, terreno, paleta dia/noche, arte voxel, textos) como GAME.md con perfil propio antfarm que compone al perfil voxel, sellado con dataSha256 y compilado sin drift.'
tags: ['antfarm', 'game-protocol', 'profile', 'data', 'voxel']

task: antfarm-data
intent: "Tokenizar todo el contenido y balance de ANTFARM en un GAME.md validable y sellado."
target: game/profiles/antfarm.js
signature: "def derive_antfarm(data: dict) -> dict:"
test_command: "node --test tests/game/test_antfarm_data.mjs"
budget:
  max_cyclomatic_complexity: 10
  max_nesting_depth: 4
tests: "tests/game/test_antfarm_data.mjs"
tests_sha256: "2292dc98168c70d0806c12d190685da8f82fbd4d6619b8714a7485cfb3429ca7"
touch_only: ['game/GAME.md', 'game/profiles/antfarm.js', 'game/game-data.generated.js']
deps_allowed: []
forbids: ['network']
---

# Contract: antfarm-data

## Intent
ANTFARM sigue el patron del nodo [puente GAME Protocol](../game-data-bridge.md): datos
declarativos en `game/GAME.md`, perfil propio `antfarm` (compone al perfil voxel para el
arte), artefacto compilado sin drift, y — novedad v2.19 — el documento va SELLADO con
`dataSha256`. El juego: colonia de hormigas emergente en diorama de corte lateral;
el prompt de diseno completo esta en el README del proyecto una vez exista (referencia:
prompt ANTFARM del game_planner).

## Interface
```python
def derive_antfarm(data: dict) -> dict:
    """profiles/antfarm.js exporta {id:'antfarm', specVersion:'0.1', sections,
    required, refs, rules, derive}. Compone al perfil voxel (require('./voxel'))
    reutilizando refs/rules/derive de materials/prefabs/structures, y agrega
    colecciones propias con derive: SPECIES, PHEROMONE, COLONY, TERRAIN,
    PALETTE, SIM, TEXTS, NAMES."""
```
Colecciones del front-matter (el oraculo fija formas y rangos EXACTOS — leerlo):
- `species`: walkSpeed > 0, carrySpeed en (0, walkSpeed], carryCapacity entero >= 1,
  hungerSec > 0.
- `pheromone`: evapRate en (0,1), diffuseRate en [0,1), deposit > 0,
  threshold en (0, deposit), followBias > 0.
- `colony`: startAnts entero >= 3, maxAnts entero >= 300 (el QA de cierre exige 300
  hormigas), larvaFoodCost entero >= 1, eggSec > 0.
- `terrain`: w >= 48, h >= 32 (enteros), surfaceRows entero en [2, h/4], digSec > 0,
  threatSec > 0, nest [x,y] con x en (2, w-2) e y en (surfaceRows, h-2).
- `palette`: skyDay, skyNight (b >= r), soilLight, soilDark, tunnel, grass (rgb) y
  glowMax en (0,1] (brillo de las feromonas).
- `sim`: dayLengthSec > 0.
- `texts` (espanol ASCII): food, stone, threat, observe, ants, foodStored, carrying,
  foraging, digging, following, fleeing, inNest, newColony, saved.
- `names`: >= 20 nombres unicos (para las hormigas en el hover).
- Arte voxel: materials + prefabs `ant` (hormiguita cute, cuerpo de 2-3 voxels + patas
  sugeridas), `food` (miga), `stone`, `egg`, con structures 1:1 mismo nombre.

Reglas nuevas con prefijo `af-`; obligatorias: `af-pheromone` (error si evapRate fuera
de (0,1) u otros rangos rotos) y `af-terrain` (error si el nido cae fuera del diorama o
en superficie). Mas reglas af-* bienvenidas.

v2 (castas y camaras) — colecciones nuevas (el oraculo v2 fija formas y rangos):
- `castes` -> CASTES: soldierRatio en [0, 0.5) (default del slider), soldierSpeed > 0,
  soldierPower > 0, patrolRadius entero >= 3.
- `threatCfg` -> THREATCFG: hp > 0, killRadius entero >= 1, killSec > 0; ademas
  hp / soldierPower < TERRAIN.threatSec (una soldado sola llega a matarla).
- `chambers` -> CHAMBERS: lista >= 2 con tipos unicos incluyendo 'nursery'
  ({atAnts entero creciente, w >= 3, h >= 2, eggMul en (0,1)}) y 'fungus'
  ({..., ratePerHour > 0, tendersNeeded entero >= 1}).
- Prefabs nuevos: `soldier` (mas voxels que `ant`: robusta, mandibulas) y `fungus`
  (hongo), con structures 1:1.
- TEXTS suma: worker, soldier, patrolling, attacking, tending, nursery, fungus,
  soldierRatio.
- RE-SELLAR dataSha256 tras el cambio.

v3 (reina) — el oraculo v3 fija formas y cruces:
- `queen` -> QUEEN: hp entero >= 2, upkeepPerHour > 0, replacementSec > 2*eggSec.
- `threatCfg` suma `moveSpeed` en (0, SPECIES.walkSpeed) — la invasion repta.
- Cruce de balance: hp_amenaza / soldierPower < QUEEN.hp * killSec (soldado a tiempo
  la matan antes de que la reina caiga).
- Prefab `queen` con MAS voxels que `soldier` (grande, abdomen prominente, corona/
  distintivo), structure 1:1.
- TEXTS suma: queen, queenDanger, queenDead, newQueen.
- RE-SELLAR dataSha256 tras el cambio.

SELLADO (obligatorio): tras dejar el GAME.md final, correr
`node game/tools/game-seal.js game/GAME.md` y poner el hash en `dataSha256` en el
front-matter. El oraculo verifica el sello con canonicalDataJson + sha256.

## Invariants
- `node game/tools/game-lint.js game/GAME.md` -> 0 errores (incluye la regla data-seal
  verificando el sello).
- Artefacto regenerado con game-export y commiteado sin drift.
- Perfil UMD isomorfo como voxel.js; determinista.
- Estetica: tierras calidas (terracota/ocre/cafe), verdes musgo, cielo pastel de dia y
  frio de noche; el diorama debe leerse cozy y contemplativo.

## Examples
- `TERRAIN.nest` -> p.ej. `[24, 12]` en un diorama 48x32 con surfaceRows 4.
- `PHEROMONE` -> p.ej. evapRate 0.08, diffuseRate 0.15, deposit 1, threshold 0.04.
- lintGame con `pheromone: {evapRate: 1.5}` -> error `af-pheromone`.

## Do / Don't
- DO: YAML dentro del subconjunto yaml-min; cuerpo Markdown documentando cada coleccion.
- DO: valores que hagan la emergencia VISIBLE (rastros que sobreviven lo suficiente
  para reforzarse pero mueren sin uso).
- DON'T: logica de simulacion en el perfil; dependencias; tocar archivos fuera de
  touch_only; editar el oraculo sellado.

## Tests
Congelados por el PM en `tests/game/test_antfarm_data.mjs` (sellados con `tests_sha256`).

## Constraints
- PARAR y reportar si un test congelado parece incorrecto o si el YAML subset no
  alcanza. Node puro, sin npm install.
