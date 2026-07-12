// AUTO-GENERADO por tools/game-export.js desde GAME.md — NO EDITAR A MANO.
// Regenerar con:  node tools/game-export.js
// profile: antfarm
window.GAME = {
  "generatedFrom": "GAME.md",
  "profile": "antfarm",
  "name": "ANTFARM",
  "description": "Diorama voxel de una colonia de hormigas emergente. Corte lateral del hormiguero: la superficie con pasto y cielo, el nido enterrado y los tuneles. Las hormigas dejan feromonas que otras siguen; los rastros utiles se refuerzan y los abandonados se evaporan. God-game observacional: mira, no microgestiones.",
  "platform": {},
  "palettesCount": 0,
  "MATERIALS": {
    "chitin": {
      "color": [
        70,
        42,
        32
      ]
    },
    "chitinLight": {
      "color": [
        112,
        66,
        46
      ]
    },
    "leg": {
      "color": [
        50,
        30,
        22
      ]
    },
    "crumb": {
      "color": [
        226,
        200,
        142
      ]
    },
    "stone": {
      "color": [
        132,
        126,
        120
      ]
    },
    "egg": {
      "color": [
        240,
        230,
        206
      ]
    }
  },
  "PREFABS": {
    "ant": {
      "size": [
        3,
        3,
        5
      ],
      "cells": [
        {
          "x": 1,
          "y": 1,
          "z": 0,
          "m": "chitin"
        },
        {
          "x": 1,
          "y": 2,
          "z": 0,
          "m": "chitin"
        },
        {
          "x": 1,
          "y": 1,
          "z": 1,
          "m": "chitin"
        },
        {
          "x": 1,
          "y": 1,
          "z": 2,
          "m": "chitin"
        },
        {
          "x": 1,
          "y": 1,
          "z": 3,
          "m": "chitinLight"
        },
        {
          "x": 1,
          "y": 1,
          "z": 4,
          "m": "chitinLight"
        },
        {
          "x": 1,
          "y": 2,
          "z": 4,
          "m": "chitinLight"
        },
        {
          "x": 0,
          "y": 0,
          "z": 1,
          "m": "leg"
        },
        {
          "x": 2,
          "y": 0,
          "z": 1,
          "m": "leg"
        },
        {
          "x": 0,
          "y": 0,
          "z": 2,
          "m": "leg"
        },
        {
          "x": 2,
          "y": 0,
          "z": 2,
          "m": "leg"
        },
        {
          "x": 0,
          "y": 0,
          "z": 3,
          "m": "leg"
        },
        {
          "x": 2,
          "y": 0,
          "z": 3,
          "m": "leg"
        }
      ]
    },
    "food": {
      "size": [
        2,
        2,
        2
      ],
      "fill": "crumb"
    },
    "stone": {
      "size": [
        3,
        2,
        3
      ],
      "fill": "stone"
    },
    "egg": {
      "size": [
        1,
        3,
        1
      ],
      "fill": "egg"
    }
  },
  "STRUCTURES": {
    "ant": {
      "place": [
        {
          "prefab": "ant",
          "at": [
            0,
            0,
            0
          ]
        }
      ]
    },
    "food": {
      "place": [
        {
          "prefab": "food",
          "at": [
            0,
            0,
            0
          ]
        }
      ]
    },
    "stone": {
      "place": [
        {
          "prefab": "stone",
          "at": [
            0,
            0,
            0
          ]
        }
      ]
    },
    "egg": {
      "place": [
        {
          "prefab": "egg",
          "at": [
            0,
            0,
            0
          ]
        }
      ]
    }
  },
  "VOXELS": {
    "ant": {
      "count": 13,
      "bounds": {
        "min": [
          0,
          0,
          0
        ],
        "max": [
          2,
          2,
          4
        ]
      },
      "voxels": [
        {
          "x": 1,
          "y": 1,
          "z": 0,
          "m": "chitin"
        },
        {
          "x": 1,
          "y": 2,
          "z": 0,
          "m": "chitin"
        },
        {
          "x": 1,
          "y": 1,
          "z": 1,
          "m": "chitin"
        },
        {
          "x": 1,
          "y": 1,
          "z": 2,
          "m": "chitin"
        },
        {
          "x": 1,
          "y": 1,
          "z": 3,
          "m": "chitinLight"
        },
        {
          "x": 1,
          "y": 1,
          "z": 4,
          "m": "chitinLight"
        },
        {
          "x": 1,
          "y": 2,
          "z": 4,
          "m": "chitinLight"
        },
        {
          "x": 0,
          "y": 0,
          "z": 1,
          "m": "leg"
        },
        {
          "x": 2,
          "y": 0,
          "z": 1,
          "m": "leg"
        },
        {
          "x": 0,
          "y": 0,
          "z": 2,
          "m": "leg"
        },
        {
          "x": 2,
          "y": 0,
          "z": 2,
          "m": "leg"
        },
        {
          "x": 0,
          "y": 0,
          "z": 3,
          "m": "leg"
        },
        {
          "x": 2,
          "y": 0,
          "z": 3,
          "m": "leg"
        }
      ]
    },
    "food": {
      "count": 8,
      "bounds": {
        "min": [
          0,
          0,
          0
        ],
        "max": [
          1,
          1,
          1
        ]
      },
      "voxels": [
        {
          "x": 0,
          "y": 0,
          "z": 0,
          "m": "crumb"
        },
        {
          "x": 0,
          "y": 0,
          "z": 1,
          "m": "crumb"
        },
        {
          "x": 0,
          "y": 1,
          "z": 0,
          "m": "crumb"
        },
        {
          "x": 0,
          "y": 1,
          "z": 1,
          "m": "crumb"
        },
        {
          "x": 1,
          "y": 0,
          "z": 0,
          "m": "crumb"
        },
        {
          "x": 1,
          "y": 0,
          "z": 1,
          "m": "crumb"
        },
        {
          "x": 1,
          "y": 1,
          "z": 0,
          "m": "crumb"
        },
        {
          "x": 1,
          "y": 1,
          "z": 1,
          "m": "crumb"
        }
      ]
    },
    "stone": {
      "count": 18,
      "bounds": {
        "min": [
          0,
          0,
          0
        ],
        "max": [
          2,
          1,
          2
        ]
      },
      "voxels": [
        {
          "x": 0,
          "y": 0,
          "z": 0,
          "m": "stone"
        },
        {
          "x": 0,
          "y": 0,
          "z": 1,
          "m": "stone"
        },
        {
          "x": 0,
          "y": 0,
          "z": 2,
          "m": "stone"
        },
        {
          "x": 0,
          "y": 1,
          "z": 0,
          "m": "stone"
        },
        {
          "x": 0,
          "y": 1,
          "z": 1,
          "m": "stone"
        },
        {
          "x": 0,
          "y": 1,
          "z": 2,
          "m": "stone"
        },
        {
          "x": 1,
          "y": 0,
          "z": 0,
          "m": "stone"
        },
        {
          "x": 1,
          "y": 0,
          "z": 1,
          "m": "stone"
        },
        {
          "x": 1,
          "y": 0,
          "z": 2,
          "m": "stone"
        },
        {
          "x": 1,
          "y": 1,
          "z": 0,
          "m": "stone"
        },
        {
          "x": 1,
          "y": 1,
          "z": 1,
          "m": "stone"
        },
        {
          "x": 1,
          "y": 1,
          "z": 2,
          "m": "stone"
        },
        {
          "x": 2,
          "y": 0,
          "z": 0,
          "m": "stone"
        },
        {
          "x": 2,
          "y": 0,
          "z": 1,
          "m": "stone"
        },
        {
          "x": 2,
          "y": 0,
          "z": 2,
          "m": "stone"
        },
        {
          "x": 2,
          "y": 1,
          "z": 0,
          "m": "stone"
        },
        {
          "x": 2,
          "y": 1,
          "z": 1,
          "m": "stone"
        },
        {
          "x": 2,
          "y": 1,
          "z": 2,
          "m": "stone"
        }
      ]
    },
    "egg": {
      "count": 3,
      "bounds": {
        "min": [
          0,
          0,
          0
        ],
        "max": [
          0,
          2,
          0
        ]
      },
      "voxels": [
        {
          "x": 0,
          "y": 0,
          "z": 0,
          "m": "egg"
        },
        {
          "x": 0,
          "y": 1,
          "z": 0,
          "m": "egg"
        },
        {
          "x": 0,
          "y": 2,
          "z": 0,
          "m": "egg"
        }
      ]
    }
  },
  "SPECIES": {
    "walkSpeed": 3.2,
    "carrySpeed": 2.4,
    "carryCapacity": 1,
    "hungerSec": 90
  },
  "PHEROMONE": {
    "evapRate": 0.06,
    "diffuseRate": 0.12,
    "deposit": 1,
    "threshold": 0.05,
    "followBias": 2.5
  },
  "COLONY": {
    "startAnts": 12,
    "maxAnts": 320,
    "larvaFoodCost": 3,
    "eggSec": 25
  },
  "TERRAIN": {
    "w": 64,
    "h": 40,
    "surfaceRows": 6,
    "digSec": 2.5,
    "threatSec": 22,
    "nest": [
      32,
      22
    ]
  },
  "PALETTE": {
    "skyDay": [
      175,
      205,
      230
    ],
    "skyNight": [
      28,
      34,
      72
    ],
    "soilLight": [
      168,
      112,
      72
    ],
    "soilDark": [
      96,
      60,
      38
    ],
    "tunnel": [
      58,
      40,
      28
    ],
    "grass": [
      120,
      162,
      82
    ],
    "glowMax": 0.8
  },
  "SIM": {
    "dayLengthSec": 120
  },
  "TEXTS": {
    "food": "Comida",
    "stone": "Piedra",
    "threat": "Amenaza",
    "observe": "Observar",
    "ants": "Hormigas",
    "foodStored": "Comida guardada",
    "carrying": "Cargando",
    "foraging": "Buscando comida",
    "digging": "Excavando",
    "following": "Siguiendo rastro",
    "fleeing": "Huyendo",
    "inNest": "En el nido",
    "newColony": "Nueva colonia",
    "saved": "Guardado"
  },
  "NAMES": [
    "Ambar",
    "Bruna",
    "Ciro",
    "Duna",
    "Eneas",
    "Fina",
    "Gala",
    "Homero",
    "Ino",
    "Jaz",
    "Kali",
    "Lume",
    "Mora",
    "Nilo",
    "Ona",
    "Pilar",
    "Quin",
    "Rufo",
    "Sela",
    "Tobi",
    "Ula",
    "Vera",
    "Wilo",
    "Ximo",
    "Yago",
    "Zoe"
  ]
};
