# Pocket Planet – gemeinsame Bausteine der spielbaren Anzeigen

- `maps/` – aus dem Spiel gebackene equirektangulare Planetenkarten (1024×512) und fertige Planetenansichten (512×512),
  erzeugt im Projekt `D:/Claude/Bridge` mit
  `Godot --path . -- --new --demo=<0|6|20> --seed=5 --card=fish --show=wallpaper --wallpaper-dump=<ordner> --capture=x.png`:
  `fels` = demo 0 (layer-1), `ozean` = demo 6 (layer-1), `gruen` / `lichter` / `landmaske` = demo 20 (layer-1/2/3),
  `planet-*-thumb.png` = `thumb.png` der drei Läufe.
- `creatives.json` – die drei `creatives`-Einträge (`pocket-planet-playable`, `pocket-planet-ei-playable`,
  `pocket-planet-fossil-playable`, Ziel `de.bridgeroyale.app`).
- `add_to_configs.py` – trägt sie in alle Configs ein, die schon spielbare Anzeigen führen:
  `python -I playables/src/pocket-planet-common/add_to_configs.py . playables/src/pocket-planet-common/creatives.json`.
  Ausgenommen: `pocket-planet-playables-config.json` (die App selbst) und `claw-machine-heroes-werbe-config.json`
  (Werbemodul 1.0.0 ohne Demos). In `kettro-werbe-config.json` auch in `rewarded`.

Seit 29.11.2026 in 22 Configs. Da die Rotation zufällig und ungewichtet ist, kommt Pocket Planet mit drei Demos
etwa dreimal so oft wie ein Spiel mit einer Demo.

Die Anzeigen selbst: `playables/pocket-planet.html` (Planet erwecken), `playables/pocket-planet-ei.html`
(Schlüpf-Rätsel), `playables/pocket-planet-fossil.html` (Fossiliensuche) – je mit eigenem README.

## Runde 2 (10.12.2026): Baukasten für neue Anzeigen

Die fünf Anzeigen der Runde 2 (`evolution`, `feuer`, `fluss`, `meteor`, `tiefsee`) teilen sich einen Baukasten, damit
jede nur noch ihre Spielidee enthält. Verbindliche Regeln und die vollständige API: `AUFTRAG-RUNDE2.md`.

- `kit.py` – Build: `kit.build(SPEC)` liest Bilder, Atlas-Ausschnitte (`sprites`), Planetenkarten (`common`),
  Klänge (`sfx`, MP3 56 kbit/s), Musik (Ausschnitt aus dem Spielradio, 32 kbit/s mono, laut −34 LUFS) und die
  Nunito-Teilmenge aus `D:/Claude/Bridge`, packt alles als Base64 in `template.html` und bricht ab, wenn die
  Datei größer als `limit_kb` (800) wird.
- `kit-head.html`, `kit.css`, `kit.js` – eingebetteter Modus (`wm-embed`), JOCULUS-Zeile, Kopfzeile mit Ton-Knopf,
  Leiste, Tutorial-Hand, Sprechblase, Banner, Partikel, Endkarte, Werbemodul-Brücke (`wm:ready`, `wm:cleared` genau
  einmal, `wm:cta`; `wm:mute`/`wm:pause`/`wm:resume`), WebAudio mit Synth-Akzenten, QA-Haken `window.__ppQA`.
  Ein Template ruft nur `kit.run({reset, step, draw, resize, down, move, up, qa})` auf.
- `kit-qa.cjs` – Prüfung im headless Edge mit nachgebildeter Android-Brücke:
  `node playables/src/pocket-planet-common/kit-qa.cjs <id> --shots <ordner> --sizes 360x540,320x420,390x844,510x360,844x390,1024x600 --at 3,12,24`.
  Prüft JS-Fehler, `wm:ready`, `wm:cleared`, Endkarte im Bild und nichts, das aus dem Bild ragt; im Auto-Modus
  wartet es bis 90 s auf die Endkarte (langsame Rechner) und schließt Edge am Ende über DevTools.
  `--manual --eval '<js>'` für echte Eingaben.
- `creatives-runde2.json` + `add_runde2_to_configs.py` – Einträge der Runde 2 und das Skript, das sie in die Configs
  mit spielbaren Demos schreibt (gleiche Ausnahmen wie oben, Kettro und Zip auch `rewarded`).
