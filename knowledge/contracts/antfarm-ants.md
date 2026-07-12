---
type: 'Task Contract'
title: 'ants-core: comportamientos de hormigas y emergencia de rastros'
description: 'El corazon de ANTFARM: obreras con estados (forrajear, seguir rastro, cargar, excavar, huir), deposito y seguimiento de feromonas que producen EMERGENCIA verificable (rastro dominante nido-comida que se refuerza), crecimiento de la colonia por comida entregada y expansion del hormiguero.'
tags: ['antfarm', 'ants', 'emergence', 'behavior', 'simulation']

task: antfarm-ants
intent: "Hacer emerger rastros y colonia viva desde reglas locales minimas por hormiga."
target: game/src/ants-core.mjs
signature: "def tickColony(col: dict, world: dict, game: dict, dt: float) -> None:"
test_command: "node --test tests/game/test_ants_core.mjs"
budget:
  max_cyclomatic_complexity: 10
  max_nesting_depth: 4
tests: "tests/game/test_ants_core.mjs"
tests_sha256: "d24fac44a19e151490238a5f837cdcf6ec8b0147191f0f1f89d40262275524f5"
touch_only: ['game/src/ants-core.mjs']
deps_allowed: ['game/src/world-core.mjs']
forbids: ['network', 'Math.random', 'Date', 'dom']
---

# Contract: antfarm-ants

## Intent
Sobre [antfarm-world](./antfarm-world.md) (terreno + feromonas), este contrato pone la
vida: hormigas que con REGLAS LOCALES (sin plan global, sin pathfinding al objetivo)
producen los rastros emergentes que son el juego. El oraculo verifica EMERGENCIA de
verdad: entregas al nido, rastro conectado sobre threshold, refuerzo sostenido,
crecimiento, huida y expansion. Determinista y 100% serializable (el save lo persiste).

## Interface
```python
def tickColony(col: dict, world: dict, game: dict, dt: float) -> None:
    """game/src/ants-core.mjs (ESM; UNICO import: ./world-core.mjs; sin Date ni
    Math.random — PRNG mulberry32 con estado serializable en col).
    - createColony({seed}) -> col {ants: [], eggs: [], nextId, rngState...}.
    - initColony(col, world, game): spawnea COLONY.startAnts obreras en la camara
      del nido (o adyacente pasable), nombre unico de game.NAMES (ciclar si falta),
      estado inicial inNest/foraging.
    - antInfo(col, id) -> {name, state, x, y, carrying(bool)}.
    - Estados EXACTOS: 'inNest' | 'foraging' | 'following' | 'carrying' |
      'digging' | 'fleeing'.
    - tickColony avanza cada hormiga con reglas LOCALES:
      * Movimiento por celdas PASABLES (isPassable), velocidad SPECIES.walkSpeed
        (carrySpeed cargada), eleccion de paso sesgada: peso proporcional a
        (1 + followBias * feromona_relevante) — foraging/following siguen el campo
        'food' cuesta arriba; carrying sigue 'home' hacia el nido. Sin gradiente
        util: paseo pseudoaleatorio (PRNG) con inercia direccional.
      * Toda hormiga FUERA del nido deposita 'home' al pasar (rastro de regreso);
        una hormiga CARRYING deposita 'food' (PHEROMONE.deposit) en cada celda.
      * Al pisar/rozar (dist <= 1) una entrada de world.food con amount > 0: toma 1
        (amount--; si queda 0, world-core ya la elimina o filtrala), pasa a carrying.
      * carrying que llega al nido (dist <= 1 de TERRAIN.nest o celda NEST):
        world.foodStored += 1, suelta y vuelve a foraging.
      * Si world.foodStored >= COLONY.larvaFoodCost y ants+eggs < maxAnts: descontar
        el costo y poner huevo {tLeft: eggSec} en el nido; al expirar tLeft nace
        obrera nueva (nombre del pool, estado inNest).
      * Excavacion: cuando la poblacion crece y el hormiguero queda chico (heuristica
        local: p.ej. cada N hormigas ociosas/en nido, una pasa a digging y aplica
        digProgress contra una SOIL adyacente a tuneles del nido), expandiendo camaras.
      * Amenaza (world.threats): hormiga a dist <= 6 pasa a 'fleeing' y se mueve
        ALEJANDOSE (aumenta distancia) mientras la amenaza viva; despues retoma.
    - Nada de A*/BFS hacia objetivos: el rastro ES el pathfinding (regla local +
      feromonas). BFS interno solo si lo necesitas para heuristicas del nido (evitar
      si es posible)."""
```

## Invariants
- Oraculo sellado 6/6, incluida la prueba de EMERGENCIA (entregas >= 3 en 240 s con el
  fixture generoso, rastro conectado nido-comida sobre threshold, segunda ventana >= 80%
  de la primera) — si tu implementacion no la pasa, el ajuste es de COMPORTAMIENTO
  (deposito/sesgo/inercia), no del oraculo.
- col 100% JSON-serializable; determinista; round-trip identico bajo tick.
- La poblacion (ants + eggs) jamas excede maxAnts; foodStored jamas negativo.
- Los oraculos previos (world/data) siguen verdes sin tocarlos.

## Examples
- Con comida a 7 celdas de la boca del tunel, en pocos minutos de sim se ve la autopista:
  feromona 'food' continua entre nido y miga, y entregas sostenidas.
- Amenaza sobre el trafico de superficie: estampida local, y al expirar se retoma.

## Do / Don't
- DO: reglas locales chicas y legibles (elegir siguiente celda = funcion pura de
  vecindario + estado); inercia para que no tiemblen en el lugar.
- DO: tunear contra el fixture del oraculo (deposito 1, evap 0.04, bias 3) — esta
  elegido para que una implementacion razonable converja.
- DON'T: pathfinding global al objetivo; alterar world fuera de la API de world-core;
  tocar otros archivos; editar el oraculo sellado.

## Tests
Congelados por el PM en `tests/game/test_ants_core.mjs` (sellados con `tests_sha256`).

## Constraints
- PARAR y reportar si un test congelado parece incorrecto o fisicamente insatisfacible
  con las reglas del contrato — con numeros, como corresponde.
