---
version: '0.1'
name: ANTFARM
profile: antfarm
dataSha256: '538d7dd1391daccb8ef8e0fc50767c0b26a66b46f5c2664d08f7a7247af665b7'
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
names: [Ambar, Bruna, Ciro, Duna, Eneas, Fina, Gala, Homero, Ino, Jaz, Kali, Lume, Mora, Nilo, Ona, Pilar, Quin, Rufo, Sela, Tobi, Ula, Vera, Wilo, Ximo, Yago, Zoe]
materials:
  chitin: {color: [70, 42, 32]}
  chitinLight: {color: [112, 66, 46]}
  leg: {color: [50, 30, 22]}
  crumb: {color: [226, 200, 142]}
  stone: {color: [132, 126, 120]}
  egg: {color: [240, 230, 206]}
prefabs:
  ant:
    size: [3, 3, 5]
    cells: [{x: 1, y: 1, z: 0, m: chitin}, {x: 1, y: 2, z: 0, m: chitin}, {x: 1, y: 1, z: 1, m: chitin}, {x: 1, y: 1, z: 2, m: chitin}, {x: 1, y: 1, z: 3, m: chitinLight}, {x: 1, y: 1, z: 4, m: chitinLight}, {x: 1, y: 2, z: 4, m: chitinLight}, {x: 0, y: 0, z: 1, m: leg}, {x: 2, y: 0, z: 1, m: leg}, {x: 0, y: 0, z: 2, m: leg}, {x: 2, y: 0, z: 2, m: leg}, {x: 0, y: 0, z: 3, m: leg}, {x: 2, y: 0, z: 3, m: leg}]
  food:
    size: [2, 2, 2]
    fill: crumb
  stone:
    size: [3, 2, 3]
    fill: stone
  egg:
    size: [1, 3, 1]
    fill: egg
structures:
  ant: {place: [{prefab: ant, at: [0, 0, 0]}]}
  food: {place: [{prefab: food, at: [0, 0, 0]}]}
  stone: {place: [{prefab: stone, at: [0, 0, 0]}]}
  egg: {place: [{prefab: egg, at: [0, 0, 0]}]}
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

## Terrain
El diorama de corte lateral. `w` x `h` en celdas (64x40: ancho y hondo para que quepan nido,
tuneles y superficie). `surfaceRows` las filas superiores de pasto/aire antes de la tierra.
`nest` [x,y] es la camara inicial, ENTERRADA (y por debajo de la superficie) y dentro del
corte. `digSec` cuanto tarda una hormiga en excavar una celda de tierra; `threatSec` cada
cuanto puede aparecer una amenaza en la superficie.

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
Materiales voxel (rgb 0..255) del arte: quitina del cuerpo (`chitin`/`chitinLight`), `leg`
para las patas sugeridas, `crumb` la miga de comida, `stone` la piedra y `egg` el huevo.

## Prefabs
Piezas voxel reutilizables. `ant`: hormiga cute de cuerpo en tres segmentos (abdomen, torax,
cabeza) con patas sugeridas a los costados. `food`: una miga compacta. `stone`: un guijarro.
`egg`: un huevo pequeno y vertical.

## Structures
Estructuras 1:1 con los prefabs (mismo nombre): `ant`, `food`, `stone`, `egg`. Cada una
instancia su prefab en el origen; el motor las coloca en el diorama.

## Do's and Don'ts
- DO: mantener valores que hagan la emergencia visible (rastros que sobreviven lo justo).
- DO: re-sellar (`game-seal`) y regenerar el artefacto (`game-export`) tras cualquier cambio.
- DON'T: meter logica de simulacion o render en el perfil; son de contratos posteriores.
- DON'T: editar `game-data.generated.js` a mano — es artefacto compilado desde este GAME.md.
