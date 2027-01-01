# Cartografía C-9

Se usan datos de © colaboradores de OpenStreetMap (ODbL, [licencia](https://www.openstreetmap.org/copyright)), extracto de Madrid de Geofabrik, y productos del IGN/CNIG de España (MDT05 y ortofoto PNOA de máxima actualidad, CC BY 4.0, [scne.es](https://www.scne.es/)). La ortofoto puede mostrar obras recientes. La explotación simulada corresponde al servicio anterior.

Ejecutar desde una caché externa vacía con Python, NumPy, Pillow, SciPy, Shapely 2 y osmium. Definir REPO con la ruta absoluta del repositorio.

```sh
curl -fL https://download.geofabrik.de/europe/spain/madrid-latest.osm.pbf -o madrid.pbf
python3 "$REPO/tools/map/c9/fetch.py"
python3 "$REPO/tools/map/c9/route.py"
```

La última orden regenera solo C9F y C9R. Conservar el extracto usado. Si cambian las vías en OpenStreetMap hay que comprobar los identificadores, orientación, continuidad y posiciones de estación antes de volver a generar los archivos.

Para reconstruir también las cuadrículas, usar `route.py --tiles` con `C9_DATA` apuntando a una copia de public/data anterior a la ampliación (base 3fc4506). El proceso descarga las fotos que falten y combina las nuevas cuadrículas con las de la C-8b. Después, ejecutar `python3 "$REPO/tools/map/c9/sink.py"` con el mismo C9_DATA para ajustar el relieve lejano en los dos niveles de detalle. Comparar el resultado antes de copiarlo a public/data. La aplicación ya incluye los datos generados y funciona sin descargar mapas.

El eje se remuestrea cada cinco metros. El terreno sigue el MDT, ajustado junto al balasto y bajo los andenes. Se interpolan las cotas en el túnel. Las posiciones de los edificios de las estaciones, los desvíos y las velocidades siguen siendo estimaciones. Probar ambos sentidos con dev/check-c9.mjs.
