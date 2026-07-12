---
type: 'Task Contract'
title: 'Diorama jugable: render Three.js, UI observacional y guardado'
description: 'La capa visible de ANTFARM: diorama voxel de corte lateral orbitable con dia/noche y feromonas brillantes, colocacion de comida/piedra/amenaza, hover con nombre y estado de cada hormiga, HUD, autosave en localStorage y Nueva colonia.'
tags: ['antfarm', 'ui', 'render', 'threejs', 'save']

task: antfarm-ui
intent: "Hacer visible y jugable la colonia emergente sin agregar logica de simulacion."
target: game/src/render.mjs
signature: "def start(opts: dict) -> None:"
test_command: "node --test tests/game/test_save_core.mjs"
budget:
  max_cyclomatic_complexity: 10
  max_nesting_depth: 4
tests: "tests/game/test_save_core.mjs"
tests_sha256: "d12dbd4a366636eee0c10b022b7e04023ed134ecae4d4e348f124b1514f2d3f1"
touch_only: ['game/src/save-core.mjs', 'game/src/render.mjs', 'game/antfarm.html', 'index.html']
deps_allowed: ['game/src/world-core.mjs', 'game/src/ants-core.mjs']
forbids: ['network-extra', 'npm', 'bundler']
---

# Contract: antfarm-ui

## Intent
Los modulos sellados (world-core, ants-core) YA producen la emergencia; esta capa la
muestra. Referencia de patron probado: el render de MiniTown
(D:\Repo\Nueva carpeta (54)\game\src\render.mjs) — misma familia de tecnicas (three
importmap, prefabs voxel instanciados/clonados, dt clamp [0,0.05], hook window.AF de
verificacion, autosave), NO copiar literal: este juego es un corte lateral orbitable.

## Interface
```python
def start(opts: dict) -> None:
    """game/src/render.mjs monta el diorama y corre el loop:
    tickWorld + tickColony + render, con autosave y UI observacional."""
```
1. `game/src/save-core.mjs` (ORACULO SELLADO de esta tarea): SAVE_VERSION=1;
   serializeState({world, col}) -> {v, world, col} CLONADO profundo (sin referencias
   compartidas); restoreState(data) -> {world, col} o null ante cualquier dato
   invalido (null/string/sin claves/v distinta); puro, jamas lanza.
2. `game/antfarm.html` + `game/src/render.mjs` (Three.js via importmap unpkg 0.160.0;
   window.GAME y ThreeVoxelAdapter por script src clasico):
   - DIORAMA: terreno como caja de corte lateral — celdas SOIL/STONE como voxels
     (soilLight/soilDark alternando con hash determinista, stone gris), TUNNEL/NEST
     como huecos visibles (cara trasera oscura color tunnel), superficie con pasto
     (grass) y cielo de PALETTE. Instancing/merge para el terreno (es estatico salvo
     excavaciones: refrescar chunk al cambiar celdas, throttle ~0.5 s).
   - Hormigas: prefab voxel `ant` clonado por hormiga (escala ~0.25), orientado a su
     rumbo; huevos prefab `egg` en el nido; migas prefab `food` (escala segun amount);
     amenaza: marcador rojo pulsante.
   - FEROMONAS VISIBLES: overlay de quads/puntos aditivos ambar sobre celdas con
     feromona 'food' > threshold, alpha proporcional (tope glowMax). Es EL espectaculo
     del juego: tiene que verse el rastro brillar y desvanecerse.
   - Dia/noche por SIM.dayLengthSec: cielo interpolado skyDay->skyNight, luz calida
     de dia, fria y tenue de noche (el subsuelo casi no cambia).
   - Camara: orbita alrededor del diorama (drag), zoom con rueda, WASD paneo suave;
     encuadre inicial mostrando corte completo.
   - UI: teclas 1 comida / 2 piedra / 3 amenaza / E observar (default), click coloca
     via placeFood/placeStone/placeThreat (feedback breve si {ok:false}); hover sobre
     una hormiga -> tooltip nombre + TEXTS[estado]; HUD: hormigas (count), TEXTS.
     foodStored + world.foodStored, reloj del dia, modo actual, ayuda de teclas;
     boton TEXTS.newColony con confirm().
   - PERSISTENCIA: autosave cada ~10 s + visibilitychange/beforeunload a localStorage
     'antfarm-save-v1' (try/catch siempre); restaurar al abrir si restoreState valida;
     Nueva colonia borra la clave y recarga.
   - Loop: dt = clamp((now-last)/1000, 0, 0.05); tickWorld -> tickColony -> render.
   - Hook de verificacion del PM: window.AF = {world, col, game, renderer, scene,
     camera, renderOnce (fuerza render + refresco de overlays con pestana oculta),
     place(kind,x,y), save, clearSave, fps() (promedio ultimo segundo)}.
3. `index.html` raiz: redirect a game/antfarm.html (patron MiniTown).

## Invariants
- `node --test tests/game/test_save_core.mjs` 4/4 y TODA la suite tests/game/ verde.
- 60 fps razonables con 300 hormigas: NADA de crear geometrias/materiales por frame;
  clones comparten geometria; overlay de feromonas con buffer reutilizado.
- Cero logica de negocio en la UI: producir/decidir es de los modulos sellados.
- Sin dependencias nuevas, sin fetch extra (three CDN + modulos relativos solamente).

## Examples
- Abrir la pagina: colonia arranca, hormigas salen del tunel; poner comida (1 + click)
  cerca -> en un par de minutos se ve la autopista ambar brillante.
- Amenaza (3 + click) sobre el rastro -> estampida visible; expira y vuelven.
- Cerrar y reabrir -> mismo diorama restaurado.

## Do / Don't
- DO: reusar los patrones del render de MiniTown que apliquen (clamp dt, notice, hook,
  autosave); overlay feromonas con un solo mesh/atributo por campo.
- DON'T: tocar world-core/ants-core/perfil/GAME.md ni tests ni contratos; OrbitControls
  de three/examples (orbita a mano, sin fetch extra).

## Tests
Oraculo sellado: `tests/game/test_save_core.mjs`. La verificacion visual/fps e2e la
hace el PM en browser (criterios de cierre del prompt ANTFARM).

## Constraints
- PARAR y reportar si algo exige tocar fuera de touch_only.
