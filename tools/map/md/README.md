# Regional line, Cercedilla to Segovia

Scripts that made `MSF.json`, `MSR.json` and the squares west and north of Cercedilla. Same order and working folder as `../c8b/README.md`
(IGN 2 m terrain in `ign/`, open map extracts, timetable feed).

1. `b1.py`, `b1b.py`, `pk.py`: the line out of the open map, joined to the C-8b.
2. `b2.py`, `b3.py`, `b4.py`, `b5.py`, `b6.py`: heights, tracks and speeds, squares, streets. `ave_z.py` gives the high-speed line its own
   height where it passes over the old line outside Segovia: it does not follow our rails.
3. `b7.py` puts it all into `public/data` (it starts from its folder `before`, kept on the first run: delete that folder when the rest of the
   data has moved on), then `ave_deck.py` once for the bridge, `../ign/bld.py` for the buildings and `b8.py <out> 58960 MSF MSR` for banks.
4. `../c8s/bed.py write`, `../c8/sierra9.py` (box S needs `fetch200.py`; put the `cover` of the eastern files back), `../ign/sink.py`.
5. `boards_md.py` adds the six weekday trains to the departure boards; run it after `boards.py`.

`dz.py` lists where the ground differs by more than 9 m from the official model.
