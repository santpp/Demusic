# Cabina Madrid — cómo se trabaja aquí

Simulador de tren (Cercanías Madrid y Metro L2) para uso personal. Three.js + TypeScript + Vite, geometría hecha en código. Se juega en una tableta Android con la APK.

Antes de modelar, texturizar, tocar sonido o interfaz, lee **[docs/DISENO.md](docs/DISENO.md)**: es el estándar. Fotos que faltan: [docs/FOTOS-PENDIENTES.md](docs/FOTOS-PENDIENTES.md).

Planes y estado de las ampliaciones: [C-9 a Cotos](docs/plan-c9.md), [Media Distancia](docs/plan-media-distancia.md), [ciudad como en Flight Simulator](docs/plan-ciudad.md).

## Reglas de trabajo

- **Solo se entrega la APK.** El enlace web ya no se actualiza.
- Se responde al usuario en español. Los textos del juego van en inglés; los rótulos y pantallas de las estaciones, en español, como los reales.
- Rama de trabajo: la que indique la sesión. No se crean pull requests si no se piden.
- El repositorio es **público**: nunca se suben `public/private/` (modelos, sonidos y logotipos de terceros), la APK, la clave de firma ni su contraseña.
- «Solo planes» significa nada de código.
- Lo estimado se dice. Si algo no se ha podido probar en una tableta real, también.

## Órdenes

```
npm install
npm run dev                 # servidor local
npx tsc --noEmit -p .       # obligatorio antes de cada commit
sh tools/apk.sh <clave.jks> <salida.apk>   # APK completa; la contraseña va en la variable PASS
```

`tools/apk.sh` compila, comprime los sonidos (`flac.py`), los agrupa (`bundle.py`) y firma la APK (`android/build.sh`). La APK pesa unos 240 MB. Para que se instale encima de la anterior tiene que firmarse siempre con la misma clave.

## Probar

- URL: `?line=C7|C8|C8S|C8B|MS|C10|L2&train=civia465|s446|m3400|m6000&q=high|medium|low&rev=1&start=N&hour=13&rain=1`. `rev=1` hace la ruta de vuelta y `start` es el número de estación.
- `window.game` da acceso a todo (`game.sim`, `game.route`, `game.audio`, `game.renderer`). El HUD es `.hud`.
- Playwright con Chromium: `createRequire('/')('playwright')`. Sin tarjeta gráfica va lento: una o dos páginas a la vez, y con una sola si se mide sonido, porque el juego se pausa en las páginas ocultas.
- Para medir sonido, un AudioWorklet que grabe. ScriptProcessor pierde bloques y engaña.
- Mínimo antes de entregar: `tsc` limpio, arrancan todas las líneas sin errores, el tren para bien en las estaciones tocadas y todos los sonidos se decodifican.

## Dónde está cada cosa

| Carpeta | Contenido |
|---|---|
| `src/game.ts` | Bucle, cámara, resolución automática, unión de todo |
| `src/main.ts` | Menú, HUD, panel, ajustes. `SOON` oculta las líneas sin terminar |
| `src/sim/` | Marcha del tren, puertas, ASFA, averías, viajeros |
| `src/world/` | Vía, terreno, ciudad, vegetación, cielo, puentes, desvíos, tráfico |
| `src/stations/cercanias/` | Una estación por archivo; `config.ts` las define y `bespoke.ts` las enlaza |
| `src/stations/metro/` | Estaciones de la L2 |
| `src/trains/` | Trenes y cabinas |
| `src/audio/` | Todo el sonido |
| `public/data/` | Rutas, teselas, relieve, ortofoto y voz, generados por `tools/map/` y `tools/voz/` |
| `android/` | Aplicación que envuelve el juego |

## Varios agentes

Cada agente trabaja en su propio worktree y en una rama local, no sube nada y no toca los archivos de otro. En el worktree hay que enlazar `public/private` y `node_modules`, sin incluir los enlaces en el commit. La sesión principal une, prueba y entrega. Solo se lanzan agentes cuando el usuario lo pide.
