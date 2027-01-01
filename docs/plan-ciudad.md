# Ciudad generada como en Flight Simulator

**Primera prueba autorizada y construida.** La versión de prueba conserva las huellas existentes y el detalle junto al tren. Fuera del corredor de unos 120–180 m simplifica terrazas y azoteas. En las fachadas lejanas las ventanas se funden con el muro a distancia y se iluminan por separado de noche.

En calidad media y alta se generan siluetas en las zonas urbanas de ESA WorldCover fuera de las teselas detalladas, sobre las alturas del relieve. Las posiciones y alturas individuales de estas siluetas son aproximadas. El plan de Overture y PNOA descrito abajo sigue pendiente. Las cifras de edificios, árboles y tamaño son estimaciones de ese plan, no mediciones de esta versión.

El usuario pidió primero bajar la calidad de los edificios y hacerlos más abundantes. Después: «Generalos como hace MSFS, deben tener algo que se pueda replicar. Generan las ciudades muy bien».

## Qué hace MSFS y qué se puede copiar

MSFS saca los edificios de la foto aérea y genera cada uno por ordenador, sin modelarlo a mano.

| En MSFS | Aquí |
|---|---|
| Planta y altura de cada edificio | Mapa de Overture. La altura solo consta en un 19 %; el resto se estima por los vecinos |
| Color y forma del tejado, según la foto | Ortofoto PNOA del IGN: teja a cuatro aguas o cubierta plana |
| Fachada según el tipo de edificio y la región | Seis tipos de Madrid, dibujados en el shader, sin texturas |
| Árboles detectados en la foto | Copas detectadas por color en la ortofoto |
| Foto aérea en el suelo | Ortofoto a 4 m por punto sobre el relieve |

Tipos de fachada: chalé, bloque de ladrillo con terrazas y toldos verdes, casco antiguo, bloque moderno con balcones corridos, oficinas y nave.

## Cómo sería

- **Hoy:** unos 105.000 edificios, todos a menos de 1 km de la vía. Más allá, terreno vacío y 41 torres.
- **Con el plan:** unos 133.000 edificios más, hasta unos 6,5 km de la vía, y unos 349.000 árboles.
- **Junto a la vía** (unos 120 m) no cambia nada. Más lejos, los edificios pierden balcones, cornisas y casetas de azotea.
- Los edificios lejanos se dibujan en bloque, por cuadrados de 2 km, y las ventanas se funden con la pared antes de verse más pequeñas que un punto.
- De noche se encienden algunas ventanas.

## Coste

- Unos 21 MB más en una APK de unos 240 MB.
- La fluidez en la tableta está **sin medir**.

## Qué está probado

Se empezó una prueba y se paró a petición del usuario. Aquella prueba de Overture no está en el juego ni en el repositorio.

- La generación de los datos funciona.
- El dibujo en el juego está **sin comprobar**: no se llegó a ver ninguna imagen de esta versión.

## Pasos de validación pendientes

1. Ver la ciudad nueva en Pozuelo, Vallecas y Las Matas, de día y de noche, y corregir colores y alturas.
2. Revisar la unión con el terreno actual y con la sierra.
3. Aligerar los edificios alejados de la vía y comparar el coste antes y después.
4. Probar todas las líneas y entregar una APK para juzgar la fluidez en la tableta.
