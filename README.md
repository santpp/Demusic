# Cabina Madrid

A browser train simulator of Madrid: Cercanías C-7 (Alcalá de Henares – Príncipe Pío), C-10 (Villalba – Chamartín), C-8a (Chamartín – El Escorial – Santa María de la Alameda) and C-8b (Chamartín – Cercedilla), and Metro line 2, driven from the cab. Made for a phone held sideways; works on a computer too.

## Run it

    npm install
    npm run dev      # opens a local server
    npm run build    # static files in dist/

`dist/` works from any folder of any static web server.

How the project is worked on: `CLAUDE.md` and `docs/DISENO.md` (in Spanish).

## Controls

- Two hold buttons: brake on the left, accelerate on the right. Let go to coast. Near a platform a guide shows where the train would stop if you held the brake now; keep its arrow on the green mark. Within 1 m is a perfect stop.
- Everything in the cab can also be tapped, and the sliders button opens a panel with every system.
- Drag to look around, pinch to zoom. The camera button changes between cab, outside, trackside and passenger views.
- Only the driver applies the emergency brake. Signals, speed and vigilance give warnings. "ASFA braking" in the panel lets the ASFA equipment stop the train too.
- C-10 runs with two units on weekdays and one at weekends. On C-7 the length is a choice.
- "Incidents" adds doors that will not lock, signals held at danger, breaker trips and temporary speed limits.
- Announcements are read by the game's own synthetic voice (`tools/voz/`), which imitates no real announcer. Add recordings under "Sounds and credits", each named after its station (`Atocha.mp3`, `Destino Villalba.mp3`, `Puertas.mp3`).
- The pause menu turns the cab movement and the phone vibration on or off. Phone vibration works in Android browsers; iPhones allow at most a light tick on taps.

## What is real and what is estimated

- Real: track positions, platforms, tunnels, buildings, streets and heights (OpenStreetMap, Overture Maps, IGN), stations and timetables (Renfe and Metro open data).
- Real: the ground is aerial photography, and roof colours and most tree positions are read from it. PNOA © Instituto Geográfico Nacional, CC BY 4.0 scne.es. Rebuild with `tools/map/orto/get.py` and `pack.py`; the files are in `public/data/orto/`.
- Estimated: ASFA speed curves, passenger numbers, the length of the platforms at Las Matas, Pirámides, Nuevos Ministerios and Villalba, speed limits, signal positions, tunnel depths, some platform edges, and the finishes of the stations no reference was available for.
- Station screens follow the design of Adif's own passenger monitors and use Renfe's timetable for one weekday (`tools/map/boards.py`). Atocha's afternoon Ouigo and iryo departures, and the platforms on boards where none was known, are made up or left blank.
- Vallecas, Príncipe Pío, Atocha, Pinar de Las Rozas, Aravaca and El Barrial were modelled after street photographs. Parts no photograph shows, such as most platform furniture at Aravaca and El Barrial and the ground outside Atocha, are estimated, and so are the details of the tracks on both sides of Chamartín.
- The hills around El Escorial and the Guadarrama range use the terrain models MDT05, MDT25 and MDT200 (© IGN, CC BY 4.0 scne.es) and land cover from Overture Maps and ESA WorldCover 2020 (CC BY 4.0). Single trees are placed by rule. The monastery and the Valle de los Caídos cross stand at their true places and sizes; heights of their lesser parts are estimated.
- Relief along the lines is the 2 m and 5 m terrain model of the IGN and seven of every eight building heights are measured (MDT and MDSn-E, © IGN, CC BY 4.0 scne.es).
- Shops, chains and building outlines come from Overture Maps; the heights the survey lacks, parked cars, street trees and lamps are filled in.
- Trains are modelled in code from public dimensions and photographs.

## Private model and sound packs

The game looks for optional packs in `public/private/`, which git ignores. They belong to their authors, so they are never committed. Without them the game uses its own models and generated sounds.

- `private/civia/`: detailed Civia (`civia.bin`, `civia-rgb.webp`, `civia-a.webp`, `credits.json`).
- `private/m6000/`, `private/m6000-sound/`: Metro series 6000. `private/s102/`: AVE series 102.
- `private/s446-sound/` and `private/civia465-sound/`: the pack's `.sms` scripts, its sound files and an `index.json`. The scripts are played as written: which recording, at what speed, how loud.
- `private/megafonia/`: station announcements, with an `index.json` listing `station` files, `chime` and `credit`.
- `private/brand/`: Adif's typeface and logo, line and train-product logos, and sheets with company logos (`signs.webp`, `ads.webp`, `adsm.webp`). Without them signs and screens use plain lettering.

## Map data

`tools/map/` holds the scripts that built `public/data/`. They are one-off scripts run by hand in order: fetch (`fetch*.py`, `dem.py`), city and shops (`city.py`, `brands.py`), Atocha's high-speed tracks (`ave.py`, `ave2.py`), tiles (`tiles2.py`, `pack.py`), routes (`routejson.py`, `export.py`) and timetable (`boards.py`).

## Textures

`public/tex/` holds surface scans from Poly Haven, released under CC0.

## Play on the phone, drawn by a computer

The computer draws the game and sends it to the phone as 1080p video; the phone sends the touches back. Needs a computer with a graphics card, Chrome or Edge, Node 20 or later, and both on the same network (or the same VPN).

1. `npm install && npm run build` (once, and after each change)
2. `npm run play`: a window opens with an address and a code.
3. Open that address on the phone, press **Play**, then press **Start sending** on the computer.

Add `?stats` to the phone's address to see size, frames per second and delay. The code is new each time the program starts. The game itself is only served to the computer; the phone gets the video.

### Android builds with recorded traction

Set `TRAIN_SOUNDS` to the private directory containing `civia465-sound/index.json` and optionally `s446-sound/index.json` when running `tools/apk.sh`. The CIVIA pack needs the two processed inverter tracks or the indexed R463 InicioCAF and FrenadoCAF recordings. The build uses FFmpeg, NumPy and SciPy to prepare missing tracks with `tools/sound/voice.py`. Set `UT442_ZIP` independently for the 442. Keep the packs outside Git.

Verify all three packs in a signed build with `python3 tools/sound/check_apk.py app.apk civia465 s446 s442`. A build without private packs uses synthesized fallback audio and cannot serve as a listening reference for the recorded trains.
