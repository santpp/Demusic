# Media Distancia: Segovia y Ávila

Segovia está construida desde el 2026-12-30 (de Chamartín a Segovia; las nueve estaciones nuevas, genéricas hasta tener fotos). Ávila sigue sin construir. Medido el 2026-12-30 sobre el mapa abierto de vías, el relieve oficial de 2 m (IGN) y los horarios oficiales de Renfe.

## Sí se pueden enlazar

Las dos vías siguen sin corte desde donde ya llega el juego, y Renfe tiene trenes reales que hacen el viaje entero desde Atocha pasando por estaciones que ya están hechas.

| | Segovia (desde la C-8b) | Ávila (desde la C-8a) |
|---|---|---|
| Tramo nuevo | Cercedilla – Segovia, 42,8 km | Santa María – Ávila, 48,9 km |
| Estaciones nuevas | 9 | 6 |
| Altura | 1160 m → 1291 m → 1009 m | 1067 m → 1357 m → 1131 m |
| Pendiente | 13 ‰ de media, 17 ‰ máxima | 11 ‰ de media, 17 ‰ máxima |
| Túneles | 5 (3,1 km), el mayor 2,6 km bajo la sierra | 14 (3,6 km), dos de cerca de 1 km |
| Vía | única | doble |
| Trenes de verdad | Regional Atocha – Segovia: ocho horarios de ida, 2 h 15 min | Regional Atocha – Ávila, 2 h 20 min; y los que salen de Príncipe Pío a Ávila, Salamanca, Valladolid y León |
| Tren que ya tenemos | 446, que es el que suele hacerlo (Wikipedia) | 446 y Civia valen; el 448/449 habría que hacerlo (serie sin confirmar) |

Estaciones hacia Segovia (km desde Cercedilla): Tablada 6,7 · Gudillos 10,0 · San Rafael 12,4 · El Espinar 15,7 · Los Ángeles de San Rafael 20,9 · Otero-Herreros 24,1 · Ortigosa del Monte 29,4 · Navas de Riofrío-La Losa 33,0 · Segovia 42,8.

Estaciones hacia Ávila (km desde Santa María): El Pimpollar 1,1 · Las Navas del Marqués 12,1 · Navalperal 17,0 · Herradón-La Cañada 26,2 · Guimorcondo 42,8 (en el mapa; ningún tren para) · Ávila 48,9.

## Cómo se jugaría

- Entradas nuevas en el menú: **R Segovia** y **R Ávila**, con las paradas y los minutos del horario real. Tablada y Gudillos solo tienen parada en algunos trenes: el juego lo respeta según la hora elegida.
- Salida elegible: Atocha (viaje completo), Chamartín, Cercedilla o Santa María. Al llegar, vuelta o enlace, como ahora.
- Más adelante, un rápido Príncipe Pío – Villalba – El Escorial – Ávila, que solo necesita lo construido más el tramo nuevo.
- Vía única hacia Segovia: cruces con el tren contrario en las estaciones, esperando la señal.

## El límite de tamaño

| | MB |
|---|---|
| Juego con la C-8a hasta Santa María | 272 |
| Límite del enlace web | 256 |
| Sonidos en FLAC (sin pérdida, muestras idénticas; medido) | −58 |
| Queda | unos 215 |
| Cada línea nueva con pasillo de 1 km de ancho (unos 35 cuadros) | +25 a +35 |

Los MB de las líneas nuevas son estimación, a partir de los cuadros de la sierra ya hechos. En el enlace web cabe **una**, no las dos. En el **APK** caben las dos.

## Orden propuesto

1. **Segovia**: continúa la C-8b, el tren correcto ya está, estaciones pequeñas y el túnel largo. Primero vía, relieve y túneles; después las estaciones de dos en dos; Segovia al final, con más detalle.
2. **Ávila**: igual, y la estación grande al final.
3. APK con todo; en el enlace web, la que se elija.

## Antes de construir hace falta

- Fotos de las estaciones, sobre todo San Rafael, El Espinar, Segovia, Las Navas del Marqués y Ávila.
- Confirmar qué serie hace hoy cada servicio.
- Comprobar en la fotografía aérea los apartaderos de cruce de la vía única.

## Prueba de la vía a Segovia

Con `VITE_SEGOVIA_PREVIEW=1 npm run dev` o `VITE_SEGOVIA_PREVIEW=1 npm run build` aparece el Regional en el menú, marcado como Preview. La compilación normal mantiene la línea oculta hasta completar las estaciones. Se puede probar la salida desde Cercedilla con `?line=MS&train=s446&start=13&res=1080&q=medium&fps=1` y la vuelta desde Segovia con `?line=MS&train=s446&rev=1&res=1080&q=medium&fps=1`.

Con Vite en el puerto 5173 y Playwright instalado, `node dev/check-routes.mjs` comprueba la secuencia de paradas, el espacio para una 446 en las nueve estaciones nuevas y la geometría de líneas en los tramos muestreados. Quedan por validar la conducción completa, las fotos de las estaciones y la fluidez en tableta.
