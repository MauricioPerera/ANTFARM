---
type: 'Task Contract'
title: 'Castas y camaras: soldado, amenazas letales, guarderia y hongal'
description: 'Segunda capa de ants-core: castas obrera/soldado con division del trabajo (la tension crece-o-defiende emerge sola), amenazas con HP que matan obreras si nadie defiende y mueren ante soldado, y camaras especializadas que emergen al crecer (guarderia acelera huevos, hongal cultiva comida bajo tierra).'
tags: ['antfarm', 'castes', 'soldiers', 'chambers', 'emergence']

task: antfarm-castes
intent: "Sumar castas, combate defensivo y camaras especializadas manteniendo la emergencia v1 intacta."
target: game/src/ants-core.mjs
signature: "def tickColony(col: dict, world: dict, game: dict, dt: float) -> None:"
test_command: "node --test tests/game/test_castes_chambers.mjs"
budget:
  max_cyclomatic_complexity: 10
  max_nesting_depth: 4
tests: "tests/game/test_castes_chambers.mjs"
tests_sha256: "a5ad5785324fb7a2ceca4adaec244c7919693cc051a4c4e4cb40381a59e2cc76"
touch_only: ['game/src/ants-core.mjs']
deps_allowed: ['game/src/world-core.mjs']
forbids: ['network', 'Math.random', 'Date', 'dom']
---

# Contract: antfarm-castes

## Intent
Sobre [antfarm-ants](./antfarm-ants.md) (sellado y verde): castas con oficios excluyentes
y camaras que emergen. CLAVE de diseno: la tension obreras/soldado NO lleva penalizacion
artificial — las soldado simplemente no forrajean, y el crecimiento menor de una colonia
militarizada EMERGE (el oraculo lo verifica comparando ratio 0 vs 0.6). TODO lo nuevo se
activa SOLO si `game.CASTES` existe: el oraculo v1 (`test_ants_core.mjs`, fixture sin
CASTES) debe seguir 6/6 SIN tocarlo — mismo patron de compatibilidad que ECON/weatherMods
en MiniTown.

## Interface
```python
def tickColony(col: dict, world: dict, game: dict, dt: float) -> None:
    """Extension de game/src/ants-core.mjs (unico import ./world-core.mjs, PRNG
    mulberry32 en col, determinista, serializable). Con game.CASTES presente:
    - initColony ademas instala col.policy = {soldierRatio: CASTES.soldierRatio}
      (si no existe), col.deaths = 0, col.chambers = []. Fundadoras: todas worker.
      ant.caste = 'worker' | 'soldier'; antInfo devuelve tambien caste.
    - Huevos: al ponerse, caste sorteada con PRNG: soldier si rand < col.policy.
      soldierRatio (la UI puede mover ese valor en caliente). Huevo {tLeft, caste}.
    - SOLDADO (estados nuevos 'patrolling'/'attacking'; jamas foraging/following/
      carrying/digging/tending): patrullan (paseo PRNG) dentro de CASTES.patrolRadius
      del nido a soldierSpeed; si hay amenaza en el mundo, van hacia la mas cercana
      (regla local: paso que reduce distancia) y a dist <= 1 atacan:
      threat.hp -= soldierPower * dt (inicializar threat.hp ??= THREATCFG.hp);
      hp <= 0 -> remover la amenaza de world.threats.
    - AMENAZA LETAL: cada THREATCFG.killSec, una amenaza viva mata 1 hormiga
      NO-soldado a dist <= killRadius (la de menor id; col.deaths++; removerla).
      Las obreras siguen huyendo como en v1.
    - CAMARAS (col.chambers): para cada entrada de game.CHAMBERS en orden, cuando
      col.ants.length >= atAnts y no existe ese type: los diggers (hasta el tope v1)
      excavan un bloque w x h de SOIL contiguo a la red del nido (ubicacion
      determinista, p.ej. escaneo desde el nido hacia abajo/costados); al completarse
      todas las celdas -> col.chambers.push({type, cells: [[x,y],...]}).
    - Efectos: nursery existente -> huevos nuevos con tLeft = eggSec * eggMul.
      fungus existente -> obreras ociosas se asignan a 'tending' (hasta
      tendersNeeded + 1) dentro de la camara; con >= tendersNeeded cuidando:
      world.foodStored += ratePerHour * (dt / SIM.dayLengthSec * 24).
    Sin game.CASTES: comportamiento v1 EXACTO (cero castas, amenazas inofensivas,
    sin camaras)."""
```

## Invariants
- `node --test tests/game/test_castes_chambers.mjs` 6/6 Y `test_ants_core.mjs` 6/6 SIN
  tocarlo (compat v1) Y el resto de la suite verde.
- Determinismo total y serializacion (chambers/castes/policy/deaths planos).
- ants + eggs <= maxAnts; deaths solo crece; foodStored jamas negativo.
- La comparacion civil-vs-militar del oraculo debe salir del DISENO (soldado no
  producen), no de multiplicadores punitivos.

## Examples
- ratio 0.6: nacen soldado que orbitan el nido; una amenaza en su zona muere en ~hp/
  (power*n) segundos con estado attacking visible.
- ratio 0 + amenaza sobre el trafico: col.deaths sube y la poblacion baja.
- Colonia cruza atAnts de nursery -> bloque 4x3 excavado contiguo al nido y huevos al
  doble de velocidad; cruza el del hongal -> obreras tending y comida subterranea.

## Do / Don't
- DO: reusar los helpers v1 (weightedPick, digProgress, mulberry32); mantener el orden
  de iteracion por id.
- DON'T: pathfinding global (la soldado usa paso-que-acerca, regla local); tocar
  world-core/tests/otros archivos; estados fuera de la lista.

## Tests
Congelados por el PM en `tests/game/test_castes_chambers.mjs` (sellados con
`tests_sha256`). El oraculo v1 sigue vigente como test de compatibilidad.

## Constraints
- PARAR y reportar si algun assert parece insatisfacible (con numeros, como corresponde).
