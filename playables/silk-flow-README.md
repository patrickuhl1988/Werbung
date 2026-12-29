# SILK FLOW – sechs spielbare Anzeigen

Die ersten sechs Rätsel aus der Rätsel-Übersicht von SILK FLOW (`com.silkflow.game`), je eine eigenständige
HTML-Datei ohne externe Bibliotheken, Nachladen, Speicher oder Tracking:

| Anzeige | Live | Creative-ID |
|---|---|---|
| Plüschparade | https://patrickuhl1988.github.io/Werbung/playables/silk-flow-plush-parade.html | `silk-flow-plush-parade-playable` |
| Pfeilpfade | https://patrickuhl1988.github.io/Werbung/playables/silk-flow-arrow-paths.html | `silk-flow-arrow-paths-playable` |
| Lichtkeim | https://patrickuhl1988.github.io/Werbung/playables/silk-flow-light-seed.html | `silk-flow-light-seed-playable` |
| Spiegellicht | https://patrickuhl1988.github.io/Werbung/playables/silk-flow-mirror-light.html | `silk-flow-mirror-light-playable` |
| Patchwork | https://patrickuhl1988.github.io/Werbung/playables/silk-flow-patchwork.html | `silk-flow-patchwork-playable` |
| Segel setzen | https://patrickuhl1988.github.io/Werbung/playables/silk-flow-set-sails.html | `silk-flow-set-sails-playable` |

Gemeinsamer Rahmen wie im Spiel (`src/silk-flow/kit/`): Kopfzeile mit App-Symbol, „SILK FLOW“ und Spielname,
Ton-Knopf, Store-Knopf, Lob-Schleife oben mit gesprochenem Lob („Brilliant!“, Stimme „Liam“ aus dem Spiel – nur bei
echten Erfolgen, nie über dem Brett), Hinweis unten, Finger, Endkarte mit Titelbild des Spiels, App-Symbol,
Kurzbeschreibung aus dem Store-Eintrag, „Kostenlos spielen“ und „Nochmal spielen“. Farben und Schriften wie im Spiel.
Sieben Sprachen (`de en es fr it nl pt`): `?lang=…`, sonst Gerätesprache, Fallback Englisch.
Musik: je eine 24-s-Schleife aus dem SILK-FLOW-Radio (Pixabay-Lizenz wie im Spiel) auf ~ -36 LUFS wie die übrigen
Anzeigen. Ton erst nach einer Nutzeraktion; Stummschalten, Seitenwechsel und `wm:pause` stoppen Klänge und Musik.

## Lichtkeim (Reserve)

Regeln wie im Spiel (`game/world/adventures.ts`, `windMove`/`windPlan`): Der Lichtkeim gleitet auf dem 5×5-Filzgarten
in Windrichtung (Norden/Osten/Süden/Westen oder Wischen), bis ihn ein Stein oder der Rand stoppt. Gespielt werden die
ersten drei Level der App (`classicAdventure('wind', 0–2)`); im dritten muss unterwegs die Lichtperle eingesammelt
werden. Grafiken (Filz, Steine, Nest, Keim, Windtasten, Titelbild) aus `public/art/wind`, Klänge aus dem Spiel,
Musik „Silent Bloom“ (PaulYudin). Der Finger zeigt immer den kürzesten Weg (Breitensuche); nach 5 s ohne Eingabe,
danach alle 1,5 s, spielt die Anzeige den Zug selbst. „Zug zurück“ wie im Spiel; in einer Sackgasse zeigt der Hinweis
darauf. Ablauf mit Selbstspiel ~40 s (15 Züge), selbst gespielt meist 20–30 s, danach Endkarte.

## Spiegellicht, Patchwork, Segel setzen

- **Spiegellicht (Reserve)** (`light/`): Regeln aus `game/world/puzzles.ts` (`lightPath`/`lightPlan`), die ersten drei Level wie für
  neue Spieler (`nthLevelOfKind(LIGHT, 0–2)`), Spiegelbrett und Finale aus `mirror-board`/`light-finale`. Antippen kippt
  einen Spiegel. Musik „Lost in Space“. Drehklang `light/turn.ogg` (aus `silk-release.ogg` geschnitten; `./…` in
  `ad.json` = Datei im Anzeigen-Ordner).
- **Patchwork** (`patchwork/`): die ersten drei Level auf „Normal“ aus dem Generator in `game/minigames/patchwork.ts`
  (`patchwork/levels.mts` erzeugt sie neu). Ziehen mit Einrasten am nächsten freien Feld, Antippen dreht, Rückgängig, Hinweis. Musik „Chill Vibe“.
- **Segel setzen** (`sails/`): Regeln aus `game/world/sea.ts` (`windCourse`/`windPlan`), die ersten drei Level
  (`nthLevelOfKind(WIND, 0–2)`, `sails/levels.mts`), Seekarte aus `sail-chart-art.tsx`, Finale aus `sails-finale`.
  Musik „Out to Sea“.

Alle drei: Finger zeigt den nächsten guten Zug, nach 5 s ohne Eingabe spielt die Anzeige selbst; Lob nur beim Lösen
bzw. echtem Fortschritt. Ablauf mit Selbstspiel ~30–40 s.

## Bauen und prüfen

Im Werbung-Repo, mit dem SILK-FLOW-Projekt daneben (`../Silk Flow Arrow`, sonst `--src`), Python 3 mit Pillow und
ffmpeg im PATH:

```powershell
python playables/src/silk-flow/build.py            # alle sechs → playables/silk-flow-*.html (oder: parade arrows wind light patchwork sails)
node playables/src/silk-flow/test.cjs              # Größe, Adressen, Brücke, 7 Sprachen, Bilder/Klänge/Stimmen
python playables/src/silk-flow/prepare_configs.py --dry-run   # Configs (ohne --dry-run schreiben, ohne Commit)
```

Im Browser (z. B. `python -m http.server 8117`): `playables/src/silk-flow/qa-host.html?ad=silk-flow-light-seed&sizes=390x780,740x360&auto=1`
bettet die Anzeige wie das Werbemodul ein und protokolliert die Nachrichten. Direkt: `?qa=auto` (Selbstspiel),
`?qa=debug`, `window.__sfQA.state()`, `?speed=0.5`, `?muted=1`, `?chrome=0|1`.

Ausgehend: `wm:ready` (nach dem ersten Bild, spätestens nach 400 ms), `wm:cleared` (einmal, wenn die Demo gelöst ist)
und `wm:cta` (`url` = Play-Store-Seite von `com.silkflow.game`), jeweils mit `game`. Eingehend vom Parent: `wm:mute`
mit `muted`, `wm:pause`, `wm:resume` (Objekt oder JSON-Text). Android nutzt `ReactNativeWebView.postMessage`. Ohne Host
fällt der Store-Knopf auf `mraid.open`, `FbPlayableAd.onCTAClick` bzw. `dapi.openStoreUrl` zurück. Eingebettet entfällt
der eigene Store-Knopf oben (`wm-embed`); der JOCULUS-Schriftzug (`wm-brand`) steht unten über dem Hinweis.
Keine Belohnung, kein Schließen-Countdown.

## Einbinden

Creatives: `src/silk-flow/silk-flow-playables.json`, Symbol `images/icons/silk-flow.png` (256 px, App-Symbol).
`prepare_configs.py` trägt alle Demos aus der Liste in jede Config ein, die schon spielbare Anzeigen führt – außer
`silk-flow-werbe-config.json` (die App selbst) und `claw-machine-heroes-werbe-config.json` (Werbemodul 1.0.0 kann
keine Demos darstellen). Apps, die ihre Auswahl im Code sperren, zeigen die Demos erst mit einem Build, der die
Auswahl aus der Config übernimmt. Playables nie über jsDelivr oder raw.githubusercontent.com laden (liefern `text/plain`).
