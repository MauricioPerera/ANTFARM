---
version: '0.1'
name: ANTFARM
profile: antfarm
dataSha256: '3a202c966ead344ea9f7563b6ae9d72c0c91f9bb7ace1f50b239593429465003'
description: 'Diorama voxel de una colonia de hormigas emergente. Corte lateral del hormiguero: la superficie con pasto y cielo, el nido enterrado y los tuneles. Las hormigas dejan feromonas que otras siguen; los rastros utiles se refuerzan y los abandonados se evaporan. God-game observacional: mira, no microgestiones.'
species: {walkSpeed: 3.2, carrySpeed: 2.4, carryCapacity: 1, hungerSec: 90}
pheromone: {evapRate: 0.06, diffuseRate: 0.12, deposit: 1, threshold: 0.05, followBias: 2.5}
colony: {startAnts: 12, maxAnts: 320, larvaFoodCost: 3, eggSec: 25}
terrain: {w: 64, h: 40, surfaceRows: 6, digSec: 2.5, threatSec: 22, nest: [32, 22]}
palette:
  skyDay: [175, 205, 230]
  skyNight: [28, 34, 72]
  soilLight: [168, 112, 72]
  soilDark: [96, 60, 38]
  tunnel: [58, 40, 28]
  grass: [120, 162, 82]
  glowMax: 0.8
sim: {dayLengthSec: 120}
castes: {soldierRatio: 0.2, soldierSpeed: 2.8, soldierPower: 4, patrolRadius: 6}
queen: {hp: 8, upkeepPerHour: 12, replacementSec: 90}
threatCfg: {hp: 60, killRadius: 2, killSec: 3, moveSpeed: 1.4}
chambers: [{type: nursery, atAnts: 8, w: 4, h: 3, eggMul: 0.6}, {type: fungus, atAnts: 40, w: 6, h: 3, ratePerHour: 6, tendersNeeded: 2}]
texts:
  food: Comida
  stone: Piedra
  threat: Amenaza
  observe: Observar
  ants: Hormigas
  foodStored: Comida guardada
  carrying: Cargando
  foraging: Buscando comida
  digging: Excavando
  following: Siguiendo rastro
  fleeing: Huyendo
  inNest: En el nido
  newColony: Nueva colonia
  saved: Guardado
  worker: Obrera
  soldier: Soldado
  patrolling: Patrullando
  attacking: Atacando
  tending: Cuidando el hongal
  nursery: Guarderia
  fungus: Hongal
  soldierRatio: Proporcion de soldados
  queen: Reina
  queenDanger: La reina esta en peligro
  queenDead: La reina ha muerto
  newQueen: Nueva reina en camino
names: [Ambar, Bruna, Ciro, Duna, Eneas, Fina, Gala, Homero, Ino, Jaz, Kali, Lume, Mora, Nilo, Ona, Pilar, Quin, Rufo, Sela, Tobi, Ula, Vera, Wilo, Ximo, Yago, Zoe]
materials:
  chitin: {color: [70, 42, 32]}
  chitinLight: {color: [112, 66, 46]}
  chitinDark: {color: [44, 26, 20]}
  mandible: {color: [30, 18, 14]}
  leg: {color: [50, 30, 22]}
  crumb: {color: [226, 200, 142]}
  stone: {color: [132, 126, 120]}
  egg: {color: [240, 230, 206]}
  fungusCap: {color: [206, 150, 168]}
  fungusStem: {color: [232, 224, 198]}
  crown: {color: [226, 178, 64]}
  royal: {color: [150, 84, 60]}
prefabs:
  ant:
    size: [3, 3, 5]
    cells: [{x: 1, y: 1, z: 0, m: chitin}, {x: 1, y: 2, z: 0, m: chitin}, {x: 1, y: 1, z: 1, m: chitin}, {x: 1, y: 1, z: 2, m: chitin}, {x: 1, y: 1, z: 3, m: chitinLight}, {x: 1, y: 1, z: 4, m: chitinLight}, {x: 1, y: 2, z: 4, m: chitinLight}, {x: 0, y: 0, z: 1, m: leg}, {x: 2, y: 0, z: 1, m: leg}, {x: 0, y: 0, z: 2, m: leg}, {x: 2, y: 0, z: 2, m: leg}, {x: 0, y: 0, z: 3, m: leg}, {x: 2, y: 0, z: 3, m: leg}]
  soldier:
    size: [3, 3, 6]
    cells: [{x: 1, y: 1, z: 0, m: chitinDark}, {x: 1, y: 2, z: 0, m: chitinDark}, {x: 0, y: 1, z: 0, m: chitinDark}, {x: 2, y: 1, z: 0, m: chitinDark}, {x: 1, y: 1, z: 1, m: chitinDark}, {x: 1, y: 2, z: 1, m: chitinDark}, {x: 0, y: 1, z: 1, m: chitinDark}, {x: 2, y: 1, z: 1, m: chitinDark}, {x: 1, y: 1, z: 2, m: chitinDark}, {x: 1, y: 1, z: 3, m: chitin}, {x: 0, y: 1, z: 3, m: chitin}, {x: 2, y: 1, z: 3, m: chitin}, {x: 1, y: 1, z: 4, m: chitinLight}, {x: 1, y: 2, z: 4, m: chitinLight}, {x: 0, y: 1, z: 4, m: chitinLight}, {x: 2, y: 1, z: 4, m: chitinLight}, {x: 1, y: 1, z: 5, m: chitinLight}, {x: 0, y: 1, z: 5, m: mandible}, {x: 2, y: 1, z: 5, m: mandible}, {x: 0, y: 0, z: 2, m: leg}, {x: 2, y: 0, z: 2, m: leg}, {x: 0, y: 0, z: 3, m: leg}, {x: 2, y: 0, z: 3, m: leg}]
  food:
    size: [2, 2, 2]
    fill: crumb
  stone:
    size: [3, 2, 3]
    fill: stone
  egg:
    size: [1, 3, 1]
    fill: egg
  fungus:
    size: [3, 3, 3]
    cells: [{x: 1, y: 1, z: 0, m: fungusStem}, {x: 1, y: 1, z: 1, m: fungusStem}, {x: 1, y: 1, z: 2, m: fungusCap}, {x: 0, y: 1, z: 2, m: fungusCap}, {x: 2, y: 1, z: 2, m: fungusCap}, {x: 1, y: 0, z: 2, m: fungusCap}, {x: 1, y: 2, z: 2, m: fungusCap}]
  queen:
    size: [3, 4, 8]
    cells: [{x: 1, y: 1, z: 0, m: royal}, {x: 1, y: 2, z: 0, m: royal}, {x: 1, y: 3, z: 0, m: royal}, {x: 0, y: 2, z: 0, m: royal}, {x: 2, y: 2, z: 0, m: royal}, {x: 1, y: 1, z: 1, m: royal}, {x: 1, y: 2, z: 1, m: royal}, {x: 1, y: 3, z: 1, m: royal}, {x: 0, y: 2, z: 1, m: royal}, {x: 2, y: 2, z: 1, m: royal}, {x: 1, y: 1, z: 2, m: royal}, {x: 1, y: 2, z: 2, m: royal}, {x: 1, y: 3, z: 2, m: royal}, {x: 0, y: 0, z: 2, m: leg}, {x: 2, y: 0, z: 2, m: leg}, {x: 1, y: 1, z: 3, m: chitin}, {x: 1, y: 2, z: 3, m: chitin}, {x: 0, y: 1, z: 3, m: chitin}, {x: 2, y: 1, z: 3, m: chitin}, {x: 0, y: 0, z: 3, m: leg}, {x: 2, y: 0, z: 3, m: leg}, {x: 1, y: 1, z: 4, m: chitinLight}, {x: 1, y: 2, z: 4, m: chitinLight}, {x: 1, y: 1, z: 5, m: chitinLight}, {x: 1, y: 2, z: 5, m: chitinLight}, {x: 0, y: 1, z: 6, m: mandible}, {x: 2, y: 1, z: 6, m: mandible}, {x: 1, y: 1, z: 7, m: crown}, {x: 0, y: 1, z: 7, m: crown}, {x: 2, y: 1, z: 7, m: crown}]
structures:
  ant: {place: [{prefab: ant, at: [0, 0, 0]}]}
  soldier: {place: [{prefab: soldier, at: [0, 0, 0]}]}
  queen: {place: [{prefab: queen, at: [0, 0, 0]}]}
  food: {place: [{prefab: food, at: [0, 0, 0]}]}
  stone: {place: [{prefab: stone, at: [0, 0, 0]}]}
  egg: {place: [{prefab: egg, at: [0, 0, 0]}]}
  fungus: {place: [{prefab: fungus, at: [0, 0, 0]}]}
---

# ANTFARM

Un diorama voxel de corte lateral: una colonia de hormigas que se organiza sola. No hay
tablero de control ni objetivos duros — se observa. Las obreras salen del nido enterrado,
excavan tuneles, encuentran migas y vuelven dejando un rastro de feromona. Otras siguen ese
rastro; si lleva a comida, se refuerza y se vuelve una autopista; si la fuente se agota, el
rastro se evapora y la colonia reorienta su atencion a otra parte. Esa es la emergencia que
el balance de datos busca hacer VISIBLE.

## Overview
Colecciones declarativas para el perfil `antfarm`, que compone al perfil `voxel` para el
arte. La simulacion (evaporacion/difusion de feromonas, excavacion, hambre, comportamientos)
y el render viven en contratos posteriores; aqui solo hay datos y balance.

## Species
La casta obrera. `walkSpeed` es la velocidad libre; `carrySpeed` (<= walkSpeed) la de una
hormiga cargada — arrastrar una miga cuesta. `carryCapacity` es cuantas migas lleva a la vez
(1: una por viaje, obliga a muchos viajes y por eso a rastros persistentes). `hungerSec` es
el tiempo que aguanta sin comer antes de necesitar volver al nido.

## Castes
Ademas de la obrera hay una casta SOLDADO: mas grande y lenta, pero fuerte. `soldierRatio`
es la fraccion de la poblacion criada como soldados (default del slider, en [0,0.5): nunca
mas de la mitad, o nadie recolecta). `soldierSpeed` su velocidad (menor que la obrera: cargan
blindaje). `soldierPower` el dano que hacen a una amenaza por segundo. `patrolRadius` (>=3
celdas) el radio alrededor del nido que patrullan buscando amenazas.

## Queen
El corazon reproductivo de la colonia: una sola REINA de la que salen todos los huevos.
`hp` (entero >= 2) es su vida — aguanta mas de un golpe, no cae al primer roce. `upkeepPerHour`
es cuanto alimento consume por hora (la reina no forrajea: la colonia la mantiene). Si la reina
muere, la colonia entra en luto y cria una nueva: `replacementSec` es cuanto tarda ese reemplazo
(> 2*`colony.eggSec`: perderla DUELE mas que perder un huevo, pero es cozy, no permadeath). El
balance liga reina y amenaza: `threatCfg.hp / castes.soldierPower < queen.hp * threatCfg.killSec`,
es decir, una soldado que llega a tiempo alcanza a matar a la invasora antes de que sus golpes
tumben a la reina.

## Pheromone
El corazon de la emergencia. `deposit` es cuanta feromona deja una hormiga al pasar;
`evapRate` la fraccion que se evapora por tick (0.06: lenta, el rastro sobrevive lo suficiente
para que otras lo refuercen, pero muere si nadie lo usa); `diffuseRate` cuanto se esparce a
celdas vecinas (difumina el rastro en un gradiente seguible); `threshold` el minimo por debajo
del cual el rastro es indetectable (< deposit, o ningun rastro sobreviviria); `followBias`
cuanto sesga la eleccion de las hormigas hacia la celda con mas feromona.

## Colony
Poblacion. `startAnts` con las que arranca una colonia nueva; `maxAnts` el techo (>= 300: el
diorama debe poder llenarse de hormigas). `larvaFoodCost` cuantas migas cuesta poner un huevo;
`eggSec` cuanto tarda un huevo en eclosionar en obrera.

## Chambers
Camaras especializadas que la colonia excava al crecer. Cada una tiene un umbral `atAnts`
(poblacion a partir de la cual se habilita; los umbrales son CRECIENTES) y un tamano `w` x `h`
(w>=3, h>=2). La `nursery` (guarderia) acelera la eclosion de huevos con `eggMul` en (0,1)
(multiplica el `eggSec`: menor = mas rapido). El `fungus` (hongal) aparece con mas hormigas y
cultiva hongo: `ratePerHour` es cuanto alimento produce por hora y `tendersNeeded` (>=1)
cuantas hormigas deben cuidarlo para que rinda.

## Terrain
El diorama de corte lateral. `w` x `h` en celdas (64x40: ancho y hondo para que quepan nido,
tuneles y superficie). `surfaceRows` las filas superiores de pasto/aire antes de la tierra.
`nest` [x,y] es la camara inicial, ENTERRADA (y por debajo de la superficie) y dentro del
corte. `digSec` cuanto tarda una hormiga en excavar una celda de tierra; `threatSec` cada
cuanto puede aparecer una amenaza en la superficie.

## Threat
La amenaza letal que aparece en la superficie (una arana, un escarabajo). `hp` es su vida;
`killRadius` (>=1 celda) el alcance con que mata hormigas cerca; `killSec` cada cuanto mata a
una hormiga indefensa. `moveSpeed` es su velocidad de avance hacia el nido: en (0, `species.walkSpeed`),
la invasion REPTA — mas lenta que las hormigas, dando tiempo a que las soldados la intercepten. El
balance obliga a que `hp / castes.soldierPower < terrain.threatSec`: una sola soldado LLEGA a
matarla antes de que expire, pero sin defensa duele; con 2-3 soldados cae rapido. Sin soldados, la
amenaza diezma la colonia y puede llegar hasta la reina.

## Palette
Estetica calida y contemplativa. `skyDay` cielo pastel; `skyNight` frio (azul > rojo);
`soilLight`/`soilDark` las tierras terracota/ocre/cafe; `tunnel` el hueco excavado, mas
oscuro; `grass` el verde musgo de la superficie; `glowMax` el brillo maximo con que se pintan
las feromonas encima del terreno.

## Sim
Reloj del mundo. `dayLengthSec` la duracion de un ciclo dia/noche completo en segundos.

## Texts
Etiquetas de la UI en espanol (ASCII), reutilizadas por HUD, hover y estados de hormiga.

## Names
Nombres cortos y unicos que se asignan a las hormigas para el hover — le dan cara a la
colonia sin volverla un juego de microgestion.

## Materials
Materiales voxel (rgb 0..255) del arte: quitina de la obrera (`chitin`/`chitinLight`) y la
quitina mas OSCURA de la soldado (`chitinDark`) con sus `mandible` (mandibulas); `leg` para las
patas sugeridas, `crumb` la miga de comida, `stone` la piedra, `egg` el huevo, el honguito
(`fungusCap` el sombrero rosado, `fungusStem` el pie crema) y la reina (`royal` el abdomen
purpura terracota y `crown` la corona dorada que la distingue).

## Prefabs
Piezas voxel reutilizables. `ant`: hormiga cute de cuerpo en tres segmentos (abdomen, torax,
cabeza) con patas sugeridas a los costados. `soldier`: la casta soldado, MAS voxels que la
obrera — cuerpo robusto y ancho, quitina oscura, un par de mandibulas en la cabeza. `food`:
una miga compacta. `stone`: un guijarro. `egg`: un huevo pequeno y vertical. `fungus`: un
honguito cute de pie crema y sombrero en cruz. `queen`: la reina, el prefab con MAS voxels de
todos (mas que la soldado) — abdomen prominente y ancho de quitina real, torax y cabeza, y una
corona dorada arriba que la vuelve inconfundible en el diorama.

## Structures
Estructuras 1:1 con los prefabs (mismo nombre): `ant`, `soldier`, `queen`, `food`, `stone`,
`egg`, `fungus`. Cada una instancia su prefab en el origen; el motor las coloca en el diorama.

## Do's and Don'ts
- DO: mantener valores que hagan la emergencia visible (rastros que sobreviven lo justo).
- DO: re-sellar (`game-seal`) y regenerar el artefacto (`game-export`) tras cualquier cambio.
- DON'T: meter logica de simulacion o render en el perfil; son de contratos posteriores.
- DON'T: editar `game-data.generated.js` a mano — es artefacto compilado desde este GAME.md.
