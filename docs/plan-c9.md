# C-9: Cercedilla – Puerto de Navacerrada – Cotos

**Prototipo jugable autorizado.** Recreación de la línea anterior a las obras. El resto del documento recoge el objetivo original.

- La entrada C-9 Preview permite subir o bajar, con parada intermedia en Puerto de Navacerrada. Camorritos se ve de paso. Hay enlace con Cercedilla al terminar la C-8b.
- El [generador cartográfico](../tools/map/c9/README.md) sigue el eje de vía métrica de OpenStreetMap. Se han añadido 179 cuadrículas con relieve del IGN y ortofotos PNOA. Se utiliza el mismo sistema de terreno que en la C-8b. El perfil ferroviario está suavizado y adaptado en estaciones y túnel. Son aproximados los apartaderos, las velocidades, la rasante y los edificios.
- Referencias recibidas en conversación: Cercedilla (1 foto), Camorritos (2), Puerto de Navacerrada (3), Cotos (5). Las estaciones se modelan en código y el pinar se distribuye con ayuda de la ortofoto. La carrocería admite también un paquete privado opcional. Se han añadido la quitanieves rotativa, postes de hormigón calados y el modo Snow de la C-9. Este modo simula copos y aclara el terreno. No calcula acumulación. Faltan medidas de la cabina, curvas de tracción contrastadas y otros apeaderos. Se conserva el audio del simulador.
- Para reproducir la prueba, abrir `?line=C9&train=s442&res=1080&q=medium&fps=1`, añadir `&rev=1` para la bajada o `&start=1` para el Puerto. Con Vite en el puerto 5173 y Playwright, `node dev/check-c9.mjs` prueba la geometría en puntos de control y la conducción automática en ambos sentidos. No mide la fluidez en una tableta.

El usuario la quiere «lo más realista posible», con ortofoto y con todos los mecanismos que ya tiene el juego. Es la línea más pintoresca: vía estrecha, curvas cerradas entre pinos y subida de unos 700 m.

## Cercedilla compartida

La C-9 toma el recinto de C8BF al cargar la ruta. El modelo de la estación, los talleres y las zonas despejadas se colocan en el sistema de referencia de la C-8b. El tren del jugador sustituye a la 442 decorativa de la primera vía métrica. La segunda conserva la unidad estacionada y la quitanieves. El cambio de servicio desde el resumen del viaje carga el otro tren en su andén.

Los primeros 70 m siguen el borde del andén y enlazan con la vía métrica cartografiada en C8BF. A 340 m se recupera el eje de la C-9 sin cambiar la posición de las demás estaciones. El sentido de bajada recorre el mismo eje invertido. Al modificar estas vías hay que comprobar ambas direcciones con `dev/check-c9.mjs`, que también verifica la posición lateral del andén y el lado de apertura de las puertas.

## 442 opcional para uso local

El ZIP «UT 442 Cercanias» contiene un repintado de KakashiAngel sobre material suizo de Sjoerd Lafeber y colaboradores. Consultar LEEME.txt y Equipment Table.pdf del original. Conservar los archivos fuera de Git. Vite copia todo public/ al compilar, así que retirar el GLB antes de distribuir el juego.

Con Python 3, NumPy y Pillow instalados, desde la raíz del proyecto:

```sh
python3 tools/convert442.py "/ruta/UT 442 Cercanias.zip" /tmp/UT442.glb --interior
mkdir -p public/private
cp /tmp/UT442.glb public/private/UT442.glb
```

La C-9 carga el GLB local al iniciar el viaje. Si falta o no es compatible, utiliza el modelo generado. Para probar ambas variantes sin copiar el archivo a public/, arrancar Vite y ejecutar `node dev/check-442.mjs /tmp/UT442.glb` con Playwright, como en la prueba de la línea.

El conversor admite las formas binarias M y C de la composición 442-001 y sus texturas ACE. Con `--interior` añade los dos salones FreightAnim, recorta los testeros suizos y abre dos accesos laterales adicionales por lado y coche. Omite los paneles de destino suizos porque falta destinations2.ace en el remolque. Conserva los bogies y puertas como grupos independientes, agrupa la geometría estática por material y limita las texturas a 1024 px. El GLB no incluye sonido, controles ni las animaciones MSTS. El simulador adapta la escala al gálibo y a los 18,3 m por coche, gira los bogies y desplaza las puertas centrales. Las puertas de los extremos del modelo ampliado se desplazan a partir de las hojas centrales. Las posiciones y detalles del frontal son aproximados. El pupitre de cab442.ts se basa en la vista 442frontal del paquete. Los indicadores de intensidad y tensión son estimaciones, con alimentación nominal de 1500 V en la C-9. La prueba dev/check-analogue.mjs comprueba las zonas táctiles de las tres cabinas a 1080p.

## La línea real

| | |
|---|---|
| Longitud | 18,2 km, vía única |
| Ancho | métrico (1.000 mm), no el ibérico |
| Alturas | Cercedilla ~1.150 m · Puerto de Navacerrada 1.765 m · Cotos 1.819 m |
| Paradas con servicio | Cercedilla, Puerto de Navacerrada, Cotos |
| Apeaderos antiguos en el camino | Cercedilla Pueblo, Las Heras, Camorritos, Siete Picos, Collado Albo, Vaquerizas (*sin contrastar: orden y estado*) |
| Túnel | 671 m, entre Navacerrada y Cotos |
| Tren | serie 442, dos coches |
| Pendiente máxima | en torno al 7 % (*sin contrastar*) |
| Estado | cerrada por renovación completa desde mayo de 2024; en julio de 2026 seguía sin fecha de reapertura |

La media ya sale en torno al 5 % hasta Navacerrada, unas cinco veces lo que sube la C-8b.

**Decisión pendiente:** la línea de antes de la obra (traviesas, catenaria y estaciones viejas, más pintoresca y con muchas fotos) o la renovada (vía y catenaria nuevas, casi sin fotos). Propuesta: **la de antes**, en verano y con la nieve como opción.

## Lo que ya sirve

- Estación de Cercedilla, con el andén y el tren de la C-9.
- Relieve del IGN de 2 m, ortofoto PNOA, carga del mundo por trozos, bosque, relieve lejano, aire y sombras.
- Peralte, agujas, túneles sin salto de luz, sonido en vivo, voz propia, dos pedales y guía de parada.

## Lo que hay que hacer nuevo

**1. Trazado y terreno**
- Eje de la vía del mapa abierto, corregido sobre la ortofoto curva a curva. Bajo los árboles, con el relieve de 2 m, donde se ve la explanación.
- Altura de la vía desde el relieve, suavizada con la pendiente real y revisada en pasos y túnel.
- Trincheras, terraplenes y muros de piedra a los dos lados.
- Pasillo de ortofoto con el detalle máximo junto a la vía, y más basto hacia las cumbres.
- Vía métrica propia: carril ligero, traviesa corta, balasto estrecho y contracarriles en las curvas cerradas.

**2. Bosque**
- Pino silvestre: tronco naranja arriba, copa alta y rala. Es lo que hace reconocible el sitio.
- Posición de los árboles desde la ortofoto y altura desde el modelo de superficie del IGN, no al azar.
- Densidad según la altura: pinar cerrado abajo, pinos bajos y torcidos con piornos y roca cerca de los puertos.
- Sotobosque de helecho y jara, tocones, rocas de granito con musgo, arroyos.
- Tres distancias: árbol completo, silueta y mancha. Es la parte que más pesa en la tableta y se prueba la primera.

**3. Vistas**
- Siete Picos, La Bola del Mundo con sus antenas, Peñalara, el valle de la Fuenfría y la llanura hacia Madrid, en su sitio y con su altura.
- Claros donde el bosque se abre de golpe.

**4. Estaciones**
- **Cercedilla:** andén métrico, cochera y cruce de vías de la C-9, más completos que ahora.
- **Camorritos:** chalets de piedra entre los pinos.
- **Puerto de Navacerrada:** edificio de piedra con tejado de montaña, muro, andén y la estación de esquí cerca.
- **Cotos:** edificio de montaña, final de vía y monte abierto.
- **Apeaderos antiguos:** andén corto, cartel y refugio, como estén de verdad.

**5. Tren 442**
- Carrocería estrecha de dos coches con los colores de Cercanías, y cabina completa.
- Marcha propia: lento, unos 40–50 km/h, mucha fuerza al subir y **freno eléctrico y de vía para bajar**. Bajar bien es el reto de esta línea.
- Sonido generado en vivo a partir de medir grabaciones: motor de corriente continua, chirrido en curva cerrada, eco entre pinos y en el túnel.

**6. Ambiente**
- Verano, otoño e invierno. Nieve en vía, tejados y pinos por encima de una altura elegida.
- Niebla a ratos, sol entre las copas, viento, pájaros, y silencio al parar.
- Senderistas con mochila y esquiadores según la época.

## Cómo se jugaría

- Entrada propia en el menú, de ida (subir) y de vuelta (bajar).
- «Continuar a Cotos» al llegar a Cercedilla con la C-8b, cambiando de tren.
- Unos 40 minutos reales por sentido, con salida desde cualquier parada.
- No aparece en el menú hasta que sus estaciones estén bien hechas.

## Orden propuesto

1. Un kilómetro de prueba en el tramo de Camorritos: vía, pinar, ortofoto y sol entre árboles. Se mide la fluidez en la tableta.
2. Línea completa con relieve, túnel y muros.
3. Tren 442, cabina, marcha y sonido.
4. Navacerrada y Cotos; después Cercedilla y los apeaderos.
5. Vistas lejanas, estaciones del año y nieve.

## Riesgos

- **Rendimiento:** el bosque cerrado es lo más caro que habrá tenido el juego. Por eso va primero la prueba.
- **Ortofoto:** las tomas recientes pueden mostrar la obra. Hay que elegir un vuelo anterior a mayo de 2024.
- **Peso de la APK:** hoy unos 240 MB. Estimación sin medir: entre 25 y 40 MB más.
- **Fotos:** con la línea cerrada no se puede ir en el tren. Hacen falta fotos y vídeos anteriores.

## Material que hace falta

1. Vídeo desde la cabina o la ventanilla, anterior a la obra, con sonido.
2. Puerto de Navacerrada y Cotos: andén, edificio por los dos lados y alrededores.
3. Tren 442: frontal, lateral, interior y cabina.
4. Los apeaderos que se vean desde el camino, sobre todo Camorritos.
5. Cochera y vías de la C-9 en Cercedilla.

## Fuentes

- [C-9 (Cercanías Madrid), Wikipedia](https://en.wikipedia.org/wiki/C-9_(Cercan%C3%ADas_Madrid)): longitud y túnel
- [Renfe, reapertura de la C-9 en 2022](https://www.renfe.com/es/es/grupo-renfe/comunicacion/renfe-al-dia/sala-de-prensa/cercanias-c-9-madrid-reapertura-2022): desnivel y longitud
- [El Diario de Madrid, julio de 2026](https://www.eldiariodemadrid.es/sociedad/movilidad/linea-c9-cercanias-cercedilla-cotos-reapertura-retraso-obras/20260711151726137047.html) y [Telemadrid](https://www.telemadrid.es/programas/telenoticias-1/La-linea-C-9-de-Cercanias-sigue-sin-fecha-de-reapertura-tras-mas-de-dos-anos-de-obras-en-la-Sierra-de-Madrid-2-2906129369--20260711023914.html): estado de la obra

Lo marcado como *sin contrastar* se comprueba antes de construir.
