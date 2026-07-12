# ANTFARM

🐜 **[Play online / Jugar online](https://mauricioperera.github.io/ANTFARM/)** · runs in the browser, no install (or serve the repo statically and open `game/antfarm.html`).

**English** — A living ant-colony diorama: a voxel cross-section of an anthill where worker ants dig tunnels, forage for crumbs and leave pheromone trails that other ants follow. Useful trails reinforce into glowing amber highways; abandoned ones evaporate. You are the environment, not the commander: place food, stones and the occasional threat, then watch the colony organize itself. Emergence is not scripted — it is **frozen-test verified** (deliveries, connected trail, reinforcement, growth, flight, expansion) on a [KDD](https://github.com/MauricioPerera/KDD) template instance with all content as sealed data ([GAME Protocol](https://github.com/MauricioPerera/game-protocol) v2.19, `dataSha256`). The game was designed with the `game_planner` skill and built by an autonomous multi-agent pipeline. Version history: [CHANGELOG.md](CHANGELOG.md).

<a id="español"></a>

## Español

Un **diorama viviente de una colonia de hormigas**: corte lateral voxel del hormiguero donde las obreras excavan túneles, buscan migas y dejan rastros de feromona que otras siguen. Los rastros útiles se refuerzan hasta volverse autopistas ámbar brillantes; los abandonados se evaporan. Vos sos el entorno, no el comandante.

| Día | Noche |
|---|---|
| ![Día](docs/screenshots/dia.png) | ![Noche](docs/screenshots/noche.png) |

### Cómo se juega

- **Observar (E)** — modo por defecto: mirá la colonia organizarse sola.
- **`1` comida · `2` piedra · `3` amenaza** — click coloca: migas en la superficie, piedras en la tierra (bloquean excavación), una amenaza que hace huir a las hormigas hasta que expira.
- **Cámara** — arrastre orbita, rueda zoom, WASD panea.
- **Hover** sobre una hormiga: su nombre y qué está haciendo (buscando, siguiendo rastro, cargando, excavando, huyendo...).
- La colonia **persiste** (autosave en localStorage); "Nueva colonia" reinicia.

La emergencia es el juego: el primer hallazgo casual de comida siembra un rastro que se auto-refuerza. Con comida entregada la reina pone huevos, la colonia crece y excava cámaras nuevas. Sin reglas globales — cada hormiga solo ve su vecindario.

### Castas y cámaras

- **Obreras y soldado**: vos fijás el **% de huevos soldado** (slider). Las soldado patrullan el nido y solo pelean; no forrajean ni excavan — un hormiguero militarizado crece menos *por diseño emergente*, no por penalización.
- **Amenazas letales**: sin defensa, una amenaza mata obreras cercanas hasta expirar; las soldado la atacan (tiene HP visible — el marcador encoge con cada mordida) y la destruyen.
- **Cámaras especializadas** que emergen al crecer: la **guardería** (tinte crema) acelera la incubación de huevos, y el **hongal** (jardín violeta de setas) produce comida bajo tierra cuando hay obreras cuidándolo — la colonia puede volverse autosuficiente.

| Cámaras (guardería y hongal) | Combate |
|---|---|
| ![Cámaras](docs/screenshots/camaras.png) | ![Combate](docs/screenshots/combate.png) |

### La reina

Los huevos los pone **la reina** (grande, con corona, en la cámara del nido) — y come de la despensa: sin comida almacenada, la puesta se pausa. Las amenazas ya no son estáticas: **invaden**, reptando por los túneles hacia el nido. Una invasión desatendida llega hasta la reina y la mata a mordidas (tiene ♥ visible en el HUD); tus soldado son sus guardaespaldas. Si cae, la colonia entra en duelo: sin puesta durante el período de reemplazo, hasta que cría una **reina nueva**. Protegela.

### Todo es dato (y está sellado)

Balance completo en [`game/GAME.md`](game/GAME.md) — especies, feromonas (evaporación/difusión/depósito), colonia, terreno, paleta, textos — validado por el perfil [`antfarm`](game/profiles/antfarm.js) y **sellado con `dataSha256`** (game-protocol ≥ v2.19): el lint detecta cualquier edición no re-sellada.

```bash
node game/tools/game-lint.js game/GAME.md      # validar (incluye el sello)
node game/tools/game-seal.js game/GAME.md      # re-sellar tras un cambio legitimo
```

### Verificación

Cada módulo se implementó contra **tests congelados** sellados por hash (contratos en [`knowledge/contracts/`](knowledge/contracts/)); el de `ants-core` exige emergencia real: entregas al nido, rastro conectado sobre umbral, refuerzo sostenido, crecimiento, huida y expansión — más determinismo total y round-trip exacto del guardado.

```bash
node --test tests/game/*.mjs                                 # suite del juego
python scripts/validate_contracts.py knowledge/contracts     # contratos + sellos
```

### Metodología

Instancia del template **[KDD](https://github.com/MauricioPerera/KDD)** (ver el nodo [puente GAME Protocol](knowledge/game-data-bridge.md)). Diseñado con la skill [`game_planner`](https://github.com/MauricioPerera/game-protocol/blob/main/skills/game_planner/SKILL.md) del GAME Protocol y construido por un pipeline multi-agente: contratos con oráculos congelados autorados por el PM, implementación delegada, veredicto por gate determinista. Historial en [CHANGELOG.md](CHANGELOG.md).

### Licencia

[MIT](LICENSE).
