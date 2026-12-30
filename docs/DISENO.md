# Estándar de diseño

Qué tiene que cumplir cualquier cosa que entre en el juego. Las reglas marcadas con ● las ha pedido el usuario expresamente.

## 1. Principios

1. ● **Igual que el real.** Príncipe Pío, Atocha, Vallecas, Chamartín y Pinar de Las Rozas, «99,9 % iguales». Primero fotos y medidas; después se modela.
2. ● **Nada incongruente.** Un objeto que no estaría ahí es peor que un hueco.
3. ● **Nada vacío.** Alrededor de cada estación hay ciudad, comercios, coches, gente y árboles. Madrid es verde y la sierra está llena de árboles.
4. ● **Fluido.** Sin tirones en una tableta. Ante la duda entre un detalle y la fluidez, gana la fluidez.
5. ● **Siempre legible.** Pantallas, rótulos y botones, nítidos en cualquier ajuste gráfico.

## 2. Unidades y ejes

- Metros. +X este, +Y arriba, −Z norte, con origen flotante.
- En una estación, coordenadas `[d, y, a]`: `d` metros a la derecha de la vía de referencia, `y` altura, `a` metros hacia delante desde el centro del andén.
- Las alturas salen del relieve del IGN. No se inventan ni se aplanan.

## 3. Estaciones

**Pasos para una estación nueva**

1. Fotos del usuario en `docs/fotos/`, con su lugar anotado. Sin fotos se deja la genérica y se dice.
2. Huella de edificios, andenes y marquesinas desde los datos de mapa.
3. Entrada en `config.ts` y archivo propio enlazado en `bespoke.ts`.
4. Orden de trabajo: niveles y andenes → marquesinas y edificios → escaleras, pasos y ascensores → mobiliario → rótulos y pantallas → entorno → luz de noche.
5. Capturas desde el mismo punto que cada foto y corrección de lo que más se note.

**Reglas**

- ● Los andenes en curva se curvan: bordes, marquesinas, bandas y bancos siguen la vía. La vía lleva peralte y el tren se inclina.
- ● Se respetan los desniveles de calles, andenes y pasos (Paseo del Rey, la calle de Cercedilla).
- ● Los trenes caben: el andén mide lo real y la composición doble no sobresale, salvo donde pase en la realidad.
- ● Rótulos con la tipografía y los colores de Adif y Cercanías, y logotipos reales. Pantallas con el diseño y el horario reales.
- ● Los comercios de alrededor llevan su marca real en su sitio real.
- Se usan las piezas comunes (`kit.ts`, `arch.ts`, `furnish.ts`, `signs.ts`, `tex.ts`) antes de crear otras.

## 4. Vía y entorno

- ● Agujas y cruces con carriles continuos y curvos, nunca rectángulos sueltos.
- ● Las bocas de túnel se cruzan sin saltos de luz ni terreno dentro del gálibo.
- Nada pisa la vía: ni edificios, ni árboles, ni coches.
- ● El mundo se carga por trozos alrededor del tren, con distancia larga y poco trabajo por fotograma.
- ● El tráfico (Cercanías y AVE) es solo carrocería, sin interior ni cabina.
- Relieve lejano, monasterio de El Escorial y Cruz de los Caídos, en su posición y tamaño.

## 5. Texturas

- ● Nada pixelado: ni hierba, ni balasto, ni fachadas, tampoco a 1080p.
- Repetición a dos o más escalas para que no se vea el patrón. Siempre mipmaps y anisotropía.
- Dibujadas en canvas o de licencia CC0. Se reutilizan entre estaciones.
- La calidad de textura es ajustable, pero no afecta a rótulos ni pantallas.

## 6. Trenes

- ● Civia 465, 446, y Metro 3000 y 6000. Cabina completa y todos los mandos funcionan.
- ● **Sin retrovisores.**
- ● En la C-10, composición doble entre semana y sencilla el fin de semana.
- ● El freno de emergencia solo lo acciona el conductor.

## 7. Sonido

- ● No debe sonar a grabación ni a sintetizador: mecánico y reactivo a la marcha.
- Las grabaciones se **miden** (tono, ritmo, golpes) y el sonido se genera en vivo. No se copian grabaciones con ruido.
- Cada repetición varía un poco. Nada se corta en seco: todo entra y sale con rampa.
- Lo que pasa fuera suena distinto dentro, fuera, en el andén y en el túnel.
- **Voz:** la voz de los anuncios es sintética y propia del juego. Respeta a la original: no es el locutor de Renfe ni lo imita, y no se clona la voz de una persona real. Siguen lo real el orden de las frases, las pausas y el jingle (mi, sol, do, re, mi, do, sol). ● No se usa la voz del navegador.
- Textos en `tools/voz/avisos.ts`; se regeneran con `frases.mjs` y `voz.py`.

## 8. Controles e interfaz

- ● Dos botones de mantener pulsado: freno a la izquierda y acelerador a la derecha. El toque se reconoce al instante y la fuerza sube poco a poco.
- ● Varios dedos a la vez. Guía de parada perfecta en cada andén.
- ● Interfaz mínima, pensada para tableta y móvil en horizontal.
- ● **Sin botón de claxon** en la pantalla. Queda en el pupitre y en la tecla H.
- Botones con verbo y texto legible. El rojo se reserva para la emergencia.
- ● Una línea no aparece en el menú hasta que sus estaciones estén bien hechas.

## 9. Rendimiento

- ● Tope de 49 fotogramas por segundo.
- ● Nunca menos de **700 líneas** de altura, tampoco en automático. Si falta velocidad se reducen sombras lejanas, detalle a distancia y suavizado, no la resolución.
- Geometría unida o instanciada, materiales compartidos. En cada cambio grande se anotan llamadas de dibujo, triángulos y memoria de textura, antes y después.
- Nada de compilar materiales ni crear texturas grandes durante la marcha.

## 10. Código

- TypeScript estricto y denso, con comentarios cortos en inglés que explican el porqué.
- Datos de mapa generados con scripts de `tools/`, nunca a mano.
- Un cambio, un commit con un título que se entienda.

## 11. Lista antes de entregar

- [ ] `npx tsc --noEmit -p .` limpio
- [ ] Todas las líneas arrancan sin errores
- [ ] Parada correcta en las estaciones tocadas, en los dos sentidos
- [ ] Capturas comparadas con las fotos, de día y de noche
- [ ] Calidad baja, media y alta; rótulos nítidos en las tres
- [ ] Sonidos decodificados y sin cortes
- [ ] Nada privado en el commit
- [ ] APK firmada con la clave de siempre
