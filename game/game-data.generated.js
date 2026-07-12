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
    "chitinDark": {
      "color": [
        44,
        26,
        20
      ]
    },
    "mandible": {
      "color": [
        30,
        18,
        14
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
    },
    "fungusCap": {
      "color": [
        206,
        150,
        168
      ]
    },
    "fungusStem": {
      "color": [
        232,
        224,
        198
      ]
    },
    "crown": {
      "color": [
        226,
        178,
        64
      ]
    },
    "royal": {
      "color": [
        150,
        84,
        60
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
    "soldier": {
      "size": [
        3,
        3,
        6
      ],
      "cells": [
        {
          "x": 1,
          "y": 1,
          "z": 0,
          "m": "chitinDark"
        },
        {
          "x": 1,
          "y": 2,
          "z": 0,
          "m": "chitinDark"
        },
        {
          "x": 0,
          "y": 1,
          "z": 0,
          "m": "chitinDark"
        },
        {
          "x": 2,
          "y": 1,
          "z": 0,
          "m": "chitinDark"
        },
        {
          "x": 1,
          "y": 1,
          "z": 1,
          "m": "chitinDark"
        },
        {
          "x": 1,
          "y": 2,
          "z": 1,
          "m": "chitinDark"
        },
        {
          "x": 0,
          "y": 1,
          "z": 1,
          "m": "chitinDark"
        },
        {
          "x": 2,
          "y": 1,
          "z": 1,
          "m": "chitinDark"
        },
        {
          "x": 1,
          "y": 1,
          "z": 2,
          "m": "chitinDark"
        },
        {
          "x": 1,
          "y": 1,
          "z": 3,
          "m": "chitin"
        },
        {
          "x": 0,
          "y": 1,
          "z": 3,
          "m": "chitin"
        },
        {
          "x": 2,
          "y": 1,
          "z": 3,
          "m": "chitin"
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
          "y": 1,
          "z": 4,
          "m": "chitinLight"
        },
        {
          "x": 2,
          "y": 1,
          "z": 4,
          "m": "chitinLight"
        },
        {
          "x": 1,
          "y": 1,
          "z": 5,
          "m": "chitinLight"
        },
        {
          "x": 0,
          "y": 1,
          "z": 5,
          "m": "mandible"
        },
        {
          "x": 2,
          "y": 1,
          "z": 5,
          "m": "mandible"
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
    },
    "fungus": {
      "size": [
        3,
        3,
        3
      ],
      "cells": [
        {
          "x": 1,
          "y": 1,
          "z": 0,
          "m": "fungusStem"
        },
        {
          "x": 1,
          "y": 1,
          "z": 1,
          "m": "fungusStem"
        },
        {
          "x": 1,
          "y": 1,
          "z": 2,
          "m": "fungusCap"
        },
        {
          "x": 0,
          "y": 1,
          "z": 2,
          "m": "fungusCap"
        },
        {
          "x": 2,
          "y": 1,
          "z": 2,
          "m": "fungusCap"
        },
        {
          "x": 1,
          "y": 0,
          "z": 2,
          "m": "fungusCap"
        },
        {
          "x": 1,
          "y": 2,
          "z": 2,
          "m": "fungusCap"
        }
      ]
    },
    "queen": {
      "size": [
        3,
        4,
        8
      ],
      "cells": [
        {
          "x": 1,
          "y": 1,
          "z": 0,
          "m": "royal"
        },
        {
          "x": 1,
          "y": 2,
          "z": 0,
          "m": "royal"
        },
        {
          "x": 1,
          "y": 3,
          "z": 0,
          "m": "royal"
        },
        {
          "x": 0,
          "y": 2,
          "z": 0,
          "m": "royal"
        },
        {
          "x": 2,
          "y": 2,
          "z": 0,
          "m": "royal"
        },
        {
          "x": 1,
          "y": 1,
          "z": 1,
          "m": "royal"
        },
        {
          "x": 1,
          "y": 2,
          "z": 1,
          "m": "royal"
        },
        {
          "x": 1,
          "y": 3,
          "z": 1,
          "m": "royal"
        },
        {
          "x": 0,
          "y": 2,
          "z": 1,
          "m": "royal"
        },
        {
          "x": 2,
          "y": 2,
          "z": 1,
          "m": "royal"
        },
        {
          "x": 1,
          "y": 1,
          "z": 2,
          "m": "royal"
        },
        {
          "x": 1,
          "y": 2,
          "z": 2,
          "m": "royal"
        },
        {
          "x": 1,
          "y": 3,
          "z": 2,
          "m": "royal"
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
          "x": 1,
          "y": 1,
          "z": 3,
          "m": "chitin"
        },
        {
          "x": 1,
          "y": 2,
          "z": 3,
          "m": "chitin"
        },
        {
          "x": 0,
          "y": 1,
          "z": 3,
          "m": "chitin"
        },
        {
          "x": 2,
          "y": 1,
          "z": 3,
          "m": "chitin"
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
          "x": 1,
          "y": 1,
          "z": 5,
          "m": "chitinLight"
        },
        {
          "x": 1,
          "y": 2,
          "z": 5,
          "m": "chitinLight"
        },
        {
          "x": 0,
          "y": 1,
          "z": 6,
          "m": "mandible"
        },
        {
          "x": 2,
          "y": 1,
          "z": 6,
          "m": "mandible"
        },
        {
          "x": 1,
          "y": 1,
          "z": 7,
          "m": "crown"
        },
        {
          "x": 0,
          "y": 1,
          "z": 7,
          "m": "crown"
        },
        {
          "x": 2,
          "y": 1,
          "z": 7,
          "m": "crown"
        }
      ]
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
    "soldier": {
      "place": [
        {
          "prefab": "soldier",
          "at": [
            0,
            0,
            0
          ]
        }
      ]
    },
    "queen": {
      "place": [
        {
          "prefab": "queen",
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
    },
    "fungus": {
      "place": [
        {
          "prefab": "fungus",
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
    "soldier": {
      "count": 23,
      "bounds": {
        "min": [
          0,
          0,
          0
        ],
        "max": [
          2,
          2,
          5
        ]
      },
      "voxels": [
        {
          "x": 1,
          "y": 1,
          "z": 0,
          "m": "chitinDark"
        },
        {
          "x": 1,
          "y": 2,
          "z": 0,
          "m": "chitinDark"
        },
        {
          "x": 0,
          "y": 1,
          "z": 0,
          "m": "chitinDark"
        },
        {
          "x": 2,
          "y": 1,
          "z": 0,
          "m": "chitinDark"
        },
        {
          "x": 1,
          "y": 1,
          "z": 1,
          "m": "chitinDark"
        },
        {
          "x": 1,
          "y": 2,
          "z": 1,
          "m": "chitinDark"
        },
        {
          "x": 0,
          "y": 1,
          "z": 1,
          "m": "chitinDark"
        },
        {
          "x": 2,
          "y": 1,
          "z": 1,
          "m": "chitinDark"
        },
        {
          "x": 1,
          "y": 1,
          "z": 2,
          "m": "chitinDark"
        },
        {
          "x": 1,
          "y": 1,
          "z": 3,
          "m": "chitin"
        },
        {
          "x": 0,
          "y": 1,
          "z": 3,
          "m": "chitin"
        },
        {
          "x": 2,
          "y": 1,
          "z": 3,
          "m": "chitin"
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
          "y": 1,
          "z": 4,
          "m": "chitinLight"
        },
        {
          "x": 2,
          "y": 1,
          "z": 4,
          "m": "chitinLight"
        },
        {
          "x": 1,
          "y": 1,
          "z": 5,
          "m": "chitinLight"
        },
        {
          "x": 0,
          "y": 1,
          "z": 5,
          "m": "mandible"
        },
        {
          "x": 2,
          "y": 1,
          "z": 5,
          "m": "mandible"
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
    "queen": {
      "count": 30,
      "bounds": {
        "min": [
          0,
          0,
          0
        ],
        "max": [
          2,
          3,
          7
        ]
      },
      "voxels": [
        {
          "x": 1,
          "y": 1,
          "z": 0,
          "m": "royal"
        },
        {
          "x": 1,
          "y": 2,
          "z": 0,
          "m": "royal"
        },
        {
          "x": 1,
          "y": 3,
          "z": 0,
          "m": "royal"
        },
        {
          "x": 0,
          "y": 2,
          "z": 0,
          "m": "royal"
        },
        {
          "x": 2,
          "y": 2,
          "z": 0,
          "m": "royal"
        },
        {
          "x": 1,
          "y": 1,
          "z": 1,
          "m": "royal"
        },
        {
          "x": 1,
          "y": 2,
          "z": 1,
          "m": "royal"
        },
        {
          "x": 1,
          "y": 3,
          "z": 1,
          "m": "royal"
        },
        {
          "x": 0,
          "y": 2,
          "z": 1,
          "m": "royal"
        },
        {
          "x": 2,
          "y": 2,
          "z": 1,
          "m": "royal"
        },
        {
          "x": 1,
          "y": 1,
          "z": 2,
          "m": "royal"
        },
        {
          "x": 1,
          "y": 2,
          "z": 2,
          "m": "royal"
        },
        {
          "x": 1,
          "y": 3,
          "z": 2,
          "m": "royal"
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
          "x": 1,
          "y": 1,
          "z": 3,
          "m": "chitin"
        },
        {
          "x": 1,
          "y": 2,
          "z": 3,
          "m": "chitin"
        },
        {
          "x": 0,
          "y": 1,
          "z": 3,
          "m": "chitin"
        },
        {
          "x": 2,
          "y": 1,
          "z": 3,
          "m": "chitin"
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
          "x": 1,
          "y": 1,
          "z": 5,
          "m": "chitinLight"
        },
        {
          "x": 1,
          "y": 2,
          "z": 5,
          "m": "chitinLight"
        },
        {
          "x": 0,
          "y": 1,
          "z": 6,
          "m": "mandible"
        },
        {
          "x": 2,
          "y": 1,
          "z": 6,
          "m": "mandible"
        },
        {
          "x": 1,
          "y": 1,
          "z": 7,
          "m": "crown"
        },
        {
          "x": 0,
          "y": 1,
          "z": 7,
          "m": "crown"
        },
        {
          "x": 2,
          "y": 1,
          "z": 7,
          "m": "crown"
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
    },
    "fungus": {
      "count": 7,
      "bounds": {
        "min": [
          0,
          0,
          0
        ],
        "max": [
          2,
          2,
          2
        ]
      },
      "voxels": [
        {
          "x": 1,
          "y": 1,
          "z": 0,
          "m": "fungusStem"
        },
        {
          "x": 1,
          "y": 1,
          "z": 1,
          "m": "fungusStem"
        },
        {
          "x": 1,
          "y": 1,
          "z": 2,
          "m": "fungusCap"
        },
        {
          "x": 0,
          "y": 1,
          "z": 2,
          "m": "fungusCap"
        },
        {
          "x": 2,
          "y": 1,
          "z": 2,
          "m": "fungusCap"
        },
        {
          "x": 1,
          "y": 0,
          "z": 2,
          "m": "fungusCap"
        },
        {
          "x": 1,
          "y": 2,
          "z": 2,
          "m": "fungusCap"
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
    "threatSec": 45,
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
    "saved": "Guardado",
    "worker": "Obrera",
    "soldier": "Soldado",
    "patrolling": "Patrullando",
    "attacking": "Atacando",
    "tending": "Cuidando el hongal",
    "nursery": "Guarderia",
    "fungus": "Hongal",
    "soldierRatio": "Proporcion de soldados",
    "queen": "Reina",
    "queenDanger": "La reina esta en peligro",
    "queenDead": "La reina ha muerto",
    "newQueen": "Nueva reina en camino"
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
  ],
  "CASTES": {
    "soldierRatio": 0.2,
    "soldierSpeed": 2.8,
    "soldierPower": 4,
    "patrolRadius": 6
  },
  "THREATCFG": {
    "hp": 60,
    "killRadius": 2,
    "killSec": 3,
    "moveSpeed": 1.4
  },
  "CHAMBERS": [
    {
      "type": "nursery",
      "atAnts": 8,
      "w": 4,
      "h": 3,
      "eggMul": 0.6
    },
    {
      "type": "fungus",
      "atAnts": 40,
      "w": 6,
      "h": 3,
      "ratePerHour": 6,
      "tendersNeeded": 2
    }
  ],
  "QUEEN": {
    "hp": 8,
    "upkeepPerHour": 12,
    "replacementSec": 90
  }
};
