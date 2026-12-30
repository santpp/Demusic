# C-8b, Villalba to Cercedilla

Scripts that made `C8BF.json`, `C8BR.json` and the squares of rows 11 to 16. They run in one working folder that already holds the
downloads of the other lines (IGN 2 m terrain, open map extracts, timetable feed), in this order:

1. `b1.py`, `b1b.py`: stations from the timetable feed, path of both directions (single track; track 1 at Alpedrete, Collado Mediano and Los Molinos, 4 at Cercedilla)
2. `pk.py`: which squares are new and which are widened
3. `oall.py` (with `oget.py`): PNOA aerial photographs; `strip.py` straightens them along the track, to measure stations
4. `b2.py`: heights on the 2 m terrain, tunnels, bridges, speeds
5. `b3.py`: route files with the tracks beside, and the metre-gauge C-9 (`g: 1`)
6. `b4.py`, `b5.py`: tiles, and links to the finished ones; `b6.py`: roads above and below; `b7.py`: everything into `public/data`
7. `../ign/bld.py` with the new squares (buildings), `../c8/sierra9.py` (far mountains), `../ign/sink.py`, and `Q=15 ../orto/pack.py` (photographs)
8. `ground_ced.py <folder of ../ign>`: levels round Cercedilla station (street under the wall, underbridge, banks, cuttings) from the 2 m terrain; also writes `src/stations/cercanias/cedground.ts`. Needs the squares as step 7 leaves them: not twice on the same files.
