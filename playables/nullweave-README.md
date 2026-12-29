# NULLWEAVE – zwei spielbare Anzeigen

Für das Survivor-Roguelike NULLWEAVE (`de.patrickuhl.nullweave`, Godot-Projekt `../Survivors Like`). Je eine eigenständige
HTML-Datei ohne externe Bibliotheken, Nachladen, Speicher oder Tracking:

| Anzeige | Live | Creative-ID |
|---|---|---|
| Die Schlinge | https://patrickuhl1988.github.io/Werbung/playables/nullweave-schlinge.html | `nullweave-schlinge-playable` |
| Bosskampf | https://patrickuhl1988.github.io/Werbung/playables/nullweave-boss.html | `nullweave-boss-playable` |

Kern wie im Spiel (`scripts/core/thread_trail.gd`): Die Weberin Ada zieht einen leuchtenden Faden; kreuzt sie ihn, schließt
sich eine Schlinge und alles darin wird vernäht. Steuerung mit schwebendem Joystick (ein Daumen), dazu die automatische
Nadel. Grafiken (Ada, Fussel, Motte, Flicken, Knäuel, Aufziehpuppe, Wiese/Uhrwerk), Klänge und Musik („Webstuhl“,
„Nachtschicht“) aus dem Spiel; Mehrfach-Kill-Rufe wie im Spiel („WAHNSINN! – 15 auf einen Streich“).

- **Die Schlinge:** Horde auf der Filzwiese, Ziel 50 vernähte Monster (spätestens nach 45 s), Level-ups über Edelsteine.
- **Bosskampf:** Die Aufziehpuppe in der Ring-Arena. Ihr Schild bricht nur durch eine Schlinge um sie herum; dann trifft
  auch die Nadel. Sie zieht sich auf und schießt Geschoss-Ringe mit einer cyan markierten Lücke.

**Klänge (seit 29.11.2026 überarbeitet):** wenige, dafür unverändert aus dem Spiel (MP3 192 kbit/s Stereo, nur per
Stream-Kopie zugeschnitten, keine Neukodierung). Schlinge: Reißverschluss (`loop_close`) + Scheren-Schnitt (`schere`),
ab 9 Monstern ein Stern-Klang (`star`); Nadel-Kill: Garn-Plopp (`garn`); Level-up: Harfe (`level_up`). Boss zusätzlich:
Brüllen (`boss_roar`), Schild bricht (`kokon_open`), Angriff (`boss_attack`), Tod (`boss_die`). Keine Klicks mehr für
Treffer, Edelsteine, Schaden, Knöpfe oder das Aufziehen. Pegel werden beim Bauen gemessen (`__NW_SFX__.gain`), ein
Kompressor auf dem Summenbus verhindert Übersteuern (alle gleichzeitig: Spitze -2,6 dBFS). Nicht verwendet: `enemy_die`
(nur leises Rauschen) und die Platzhalter-Dubletten (`golem_stomp` = `boss_roar` = `boss_warning` = `riss_explode`).

Ohne Eingabe spielt die Anzeige nach 4 s selbst (Finger am Joystick zeigt es vor, nach der ersten Berührung nie wieder), Lauf bis zur Endkarte ~20 s. Die
Figur kann nicht sterben. Endkarte: Feature-Grafik, App-Symbol, „Kostenlos spielen“, „Nochmal spielen“.
Sprachen `de` und `en` (wie das Spiel): `?lang=…`, sonst Gerätesprache, Fallback Englisch.

## Bauen und prüfen

Im Werbung-Repo, mit dem NULLWEAVE-Projekt daneben (`../Survivors Like`, sonst `--src`), Python 3 mit Pillow, ffmpeg im PATH:

```powershell
python playables/src/nullweave/build.py                       # beide → playables/nullweave-*.html (oder: schlinge boss)
python playables/src/nullweave/prepare_configs.py --dry-run   # Configs (ohne --dry-run schreiben, ohne Commit)
```

Im Browser (z. B. `python -m http.server 8794`): `playables/src/nullweave/qa-host.html?ad=nullweave-boss&sizes=390x780,740x360`
bettet die Anzeige wie das Werbemodul ein und protokolliert die Nachrichten. Direkt: `?qa=auto` (Selbstspiel ab Start),
`?speed=2`, `?muted=1`, `?chrome=0|1`; `window.__nwQA.state()` und `window.__nwQA.step(sekunden)`.

Ausgehend: `wm:ready` (nach dem ersten Bild, spätestens nach 400 ms), `wm:cleared` (einmal, Welle geschafft bzw. Boss
besiegt) und `wm:cta` (`url` = Play-Store-Seite), jeweils mit `game`. Eingehend: `wm:mute` mit `muted`, `wm:pause`,
`wm:resume` (Objekt oder JSON-Text). Android nutzt `ReactNativeWebView.postMessage`. Ohne Host fällt der Store-Knopf auf
`mraid.open`, `FbPlayableAd.onCTAClick` bzw. `dapi.openStoreUrl` zurück. Eingebettet entfällt der eigene Store-Knopf
oben (`wm-embed`, Block aus `src/silk-flow/kit/head-blocks.html`); JOCULUS-Schriftzug unten.

## Einbinden

Creatives: `src/nullweave/nullweave-playables.json`, Symbol `images/icons/nullweave.png` (256 px). `prepare_configs.py`
entfernt in allen Configs das alte Tower-Defense-Creative `nullweave` und trägt beide Demos in jede Config ein, die
schon spielbare Anzeigen führt – außer `nullweave-werbe-config.json` (die App selbst) und
`claw-machine-heroes-werbe-config.json` (Werbemodul 1.0.0). Reine Bild-Configs bekommen keine Demos.
Playables nie über jsDelivr oder raw.githubusercontent.com laden (liefern `text/plain`).
