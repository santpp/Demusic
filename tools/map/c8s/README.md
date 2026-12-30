# C-8a, El Escorial to Santa María de la Alameda

Scripts that made `C8SF.json`, `C8SR.json` and the squares west of El Escorial. Same order and working folder as `../c8b/README.md`
(IGN 2 m terrain, open map extracts, timetable feed); `b1b.py` puts the train on the main tracks at Zarzalejo and moves the siding at
Santa María to where the aerial photograph shows it. `Q=15 ../orto/pack.py` for the photographs.
`b8.py <out> 51600 C8SF C8SR` then makes cuttings and banks as steep as in the official 2 m model (within 0.5 m from about 20 m off the rails; before, up to 11 m off).
`tracks.py` then lays points, sidings, buffers and foot crossings of the new stretches (this one and C-8b beyond Villalba) as the
photographs show them, and `bed.py write` digs away ground left over the ballast.
