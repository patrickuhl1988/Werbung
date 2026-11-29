# Pocket Planet – gemeinsame Bausteine der drei spielbaren Anzeigen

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
