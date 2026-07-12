---
type: 'Task Contract'
title: 'world-core: diorama excavable con feromonas deterministas'
description: 'Nucleo del mundo de ANTFARM: grilla de corte lateral (aire/tierra/piedra/tunel/nido), excavacion por trabajo acumulado, colocaciones del jugador (comida/piedra/amenaza) y dos campos de feromonas con deposito, difusion por celdas pasables y evaporacion con limpieza exacta.'
tags: ['antfarm', 'world', 'pheromone', 'simulation']

task: antfarm-world
intent: "Construir el sustrato determinista del diorama: terreno excavable y feromonas."
target: game/src/world-core.mjs
signature: "def tickWorld(world: dict, game: dict, dt: float) -> None:"
test_command: "node --test tests/game/test_world_core.mjs"
budget:
  max_cyclomatic_complexity: 10
  max_nesting_depth: 4
tests: "tests/game/test_world_core.mjs"
tests_sha256: "1c4aabd2e5039b57d0a4700108f748ebab32bb7138f7cd233c2febebcd935a4f"
touch_only: ['game/src/world-core.mjs']
deps_allowed: []
forbids: ['network', 'Math.random', 'Date', 'imports']
---

# Contract: antfarm-world

## Intent
Primera capa de ANTFARM (colonia de hormigas emergente): el mundo fisico y quimico
sobre el que las hormigas (contrato hermano ants-core) actuaran. Todo determinista,
JSON-serializable y sin imports: es el modulo que el guardado persistira entero.

## Interface
```python
def tickWorld(world: dict, game: dict, dt: float) -> None:
    """game/src/world-core.mjs (ESM PURO, sin imports, sin Date, sin Math.random;
    PRNG mulberry32 con estado en world si hace falta aleatoriedad).
    - CELL = {AIR:0, SOIL:1, STONE:2, TUNNEL:3, NEST:4} (export const).
    - createWorld({game, seed}) -> world: {w, h} de TERRAIN; filas [0, surfaceRows)
      todas AIR; subsuelo SOIL (>70% al inicio); camara NEST de ~3x2 celdas alrededor
      de TERRAIN.nest + un tunel inicial recto hasta la superficie (el nido NACE
      conectado: BFS por celdas pasables alcanza y < surfaceRows); food: [],
      threats: [], foodStored: 0; feromonas 'food' y 'home' en cero.
    - cellAt(world,x,y) -> codigo CELL; fuera de rango: STONE (borde solido).
    - isPassable(world,x,y) -> true para AIR/TUNNEL/NEST.
    - placeFood(world,x,y,amount) -> {ok}: solo en celdas AIR; agrega {x,y,amount}
      a world.food. placeStone: solo en SOIL (la convierte en STONE).
      placeThreat: solo en AIR con y < surfaceRows (superficie); {x,y,ttlSec} en
      world.threats. Colocacion invalida -> {ok:false} SIN mutar nada.
    - digProgress(world,x,y,workSec) -> bool: acumula trabajo por celda (mapa
      serializable); al llegar a TERRAIN.digSec la SOIL pasa a TUNNEL y devuelve
      true. STONE/AIR/TUNNEL/NEST: siempre false y sin efecto.
    - depositPheromone(world, field='food'|'home', x, y, amt); pheromoneAt(...).
    - tickWorld(world, game, dt): amenazas restan ttl y expiran; feromonas:
      difusion diffuseRate*dt repartida entre vecinos ortogonales PASABLES
      (la tierra no recibe ni conduce), luego evaporacion v *= (1 - evapRate*dt)
      (clamp dt*evapRate < 1), y limpieza: v < threshold*0.1 -> 0 exacto (sin
      polvo flotante eterno). Masa total nunca crece."""
```

## Invariants
- Mundo 100% JSON-serializable; determinista (mismo seed y ops -> mismo JSON exacto);
  round-trip JSON continua identico bajo tickWorld.
- La difusion es simetrica entre vecinos pasables equivalentes.
- Campos 'food' y 'home' totalmente independientes.
- Sin imports, sin reloj, sin Math.random.

## Examples
- Pasillo de 3 tuneles, deposito 1 en el centro, tick 1 s -> centro < 1, vecinos
  pasables > 0 iguales entre si, tierra adyacente en 0 exacto.
- tick 300 s sin refuerzo -> el rastro queda exactamente en 0.
- digProgress con digSec/2 -> false y sigue SOIL; completando digSec -> TUNNEL.

## Do / Don't
- DO: representar feromonas como arrays planos (Float por celda) dentro de world.
- DO: mantener helpers chicos (idx(x,y), forEachNeighbor) y orden N,E,S,W fijo.
- DON'T: hormigas, colonia o comportamiento (contrato hermano ants-core); render;
  tocar otros archivos; editar el oraculo sellado.

## Tests
Congelados por el PM en `tests/game/test_world_core.mjs` (sellados con `tests_sha256`).

## Constraints
- PARAR y reportar si un test congelado parece incorrecto.
