# C-8a, El Escorial to Santa María de la Alameda

Scripts that made `C8SF.json`, `C8SR.json` and the squares west of El Escorial. Same order and working folder as `../c8b/README.md`
(IGN 2 m terrain, open map extracts, timetable feed); `b1b.py` puts the train on the main tracks at Zarzalejo and moves the siding at
Santa María to where the aerial photograph shows it. `Q=15 ../orto/pack.py` for the photographs.
`tracks.py` then lays points, sidings, buffers and foot crossings of the new stretches (this one and C-8b beyond Villalba) as the
photographs show them, and `bed.py write` digs away ground left over the ballast.
