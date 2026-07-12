---
type: 'Task Contract'
title: 'La reina: puesta centralizada, upkeep, invasiones y reemplazo'
description: 'Tercera capa de ants-core: una reina unica que pone los huevos y come de la despensa, amenazas que dejan de ser estaticas e INVADEN el nido reptando por los tuneles, dano y muerte de la reina sin defensa, y cria de una reina nueva tras un periodo de reemplazo (cozy, sin permadeath).'
tags: ['antfarm', 'queen', 'invasion', 'protection', 'emergence']

task: antfarm-queen
intent: "Centralizar la puesta en una reina que debe ser protegida, dandole proposito real a las soldado."
target: game/src/ants-core.mjs
signature: "def tickColony(col: dict, world: dict, game: dict, dt: float) -> None:"
test_command: "node --test tests/game/test_queen.mjs"
budget:
  max_cyclomatic_complexity: 10
  max_nesting_depth: 4
tests: "tests/game/test_queen.mjs"
tests_sha256: "f22503bb7c7dba877410b827fff6ebc06703ffce92141e3b11bd0433e2d13a86"
touch_only: ['game/src/ants-core.mjs']
deps_allowed: ['game/src/world-core.mjs']
forbids: ['network', 'Math.random', 'Date', 'dom']
---

# Contract: antfarm-queen

## Intent
Sobre [antfarm-castes](./antfarm-castes.md) (sellado): la puesta deja de ser abstracta —
es DE la reina, que vive en el nido, come de la despensa y puede morir si una invasion
la alcanza. Las soldado pasan de adorno defensivo a guardaespaldas con proposito. Gated
a `game.QUEEN`: sin esa clave, comportamiento v2 EXACTO (oraculos castas 6/6 y v1 6/6
intactos). El oraculo incluye un caso sobre el ARTEFACTO REAL (leccion aprendida: los
fixtures benignos dejan pasar bugs de integracion como el deadlock de excavacion).

## Interface
```python
def tickColony(col: dict, world: dict, game: dict, dt: float) -> None:
    """Extension de game/src/ants-core.mjs. Con game.QUEEN presente:
    - initColony crea col.queen = {x, y, hp: QUEEN.hp, alive: true,
      replacingLeft: 0} en la camara del nido; migracion perezosa via el
      ensureCastes existente (save sin queen -> instalarla) SIN lanzar.
    - PUESTA: la cadencia de huevos existente ahora exige col.queen.alive
      Y world.foodStored > 0. Los huevos aparecen junto a la reina.
    - UPKEEP: world.foodStored -= QUEEN.upkeepPerHour * (dt/dayLengthSec*24),
      con piso exacto en 0. Despensa en 0 = puesta pausada (la reina no muere
      de hambre; cozy).
    - INVASION: cada amenaza viva se MUEVE hacia el nido a THREATCFG.moveSpeed
      celdas/seg por celdas pasables (paso-que-acerca greedy + escape anti-atasco
      reutilizando el patron DIG_STALL; la amenaza puede quedarse merodeando si
      no hay ruta). threat.x/y ahora cambian (siguen siendo datos planos).
      Mantiene su dano de area v2 a hormigas y su ttl (threatSec del fixture es
      largo: la invasion vive lo suficiente para llegar).
    - DANO A LA REINA: amenaza a dist <= 1 de la reina golpea con la cadencia
      killSec: col.queen.hp -= 1. hp <= 0 -> alive = false,
      replacingLeft = QUEEN.replacementSec.
    - REEMPLAZO: con la reina muerta, replacingLeft -= dt; al llegar a 0 la
      colonia cria una reina nueva (hp completo, en el nido) y la puesta se
      reanuda. Mientras tanto NO se ponen huevos (los ya puestos eclosionan).
    - Las soldado ya atacan amenazas (v2): no dupliques logica; el rescate
      emerge de que la invasion tarda en llegar y las soldado la muerden antes.
    Sin game.QUEEN: v2 exacto (amenazas estaticas, puesta como hasta ahora)."""
```

## Invariants
- `node --test tests/game/test_queen.mjs` 6/6 (incluido el caso de ARTEFACTO REAL) y
  los oraculos previos (castas 6/6, ants v1 6/6, resto) SIN tocarlos.
- OJO: el caso real requiere que game-data.generated.js YA traiga QUEEN (contrato de
  datos hermano); si corres antes de ese merge, es rojo esperado SOLO en ese caso.
- Determinismo total; col.queen y threats mutados son datos planos serializables.
- foodStored jamas negativo; hp de la reina jamas sube solo; replacingLeft jamas
  negativo.

## Examples
- Sin soldado: invasion colocada a 10 celdas repta, llega, golpea cada killSec, la
  reina (hp 3) cae en ~3*killSec, y replacementSec despues hay reina nueva poniendo.
- Con soldado: la invasion muere en el camino y la reina ni se despeina (hp intacto).
- Despensa 10 con upkeep 6/h: en 4 h de juego queda ~0 y la puesta se pausa; llenarla
  la reanuda.

## Do / Don't
- DO: reusar moveToward/anti-atasco y la cadencia killSec existentes; iterar amenazas
  en orden estable.
- DON'T: pathfinding global para la invasion; matar de hambre a la reina; game over;
  tocar world-core/tests/otros archivos.

## Tests
Congelados por el PM en `tests/game/test_queen.mjs` (sellados con `tests_sha256`).

## Constraints
- PARAR y reportar si algun assert parece insatisfacible (con numeros).
