# Pocket Planet – Mos Tauchgang in die Tiefsee (spielbare Anzeige)

Live (nach dem Veröffentlichen): https://patrickuhl1988.github.io/Werbung/playables/pocket-planet-tiefsee.html

Eine eigenständige HTML-Datei (~715 KB), ohne externe Bibliotheken, Nachladen oder Tracking. Gespielt wird eine kurze
Fassung von Mos Tauchgang aus Runde 3 des Spiels (`scripts/sim/dive.gd`, `scripts/ui/round3_ui.gd`): Mo sinkt in der
Taucherkugel stetig von der Sonnenzone über Dämmer- und Mitternachtszone bis zu den Schwarzen Rauchern auf 4000 m.
Der Spieler lenkt die Kugel mit dem Finger nach links und rechts (sie folgt dem Finger-x weich, schaukelt und neigt
sich in die Fahrt, aus dem Ventil steigen Bläschen). Die vier Zonenbilder laufen als senkrechter Hintergrund und
blenden ineinander; je tiefer, desto dunkler – der Scheinwerferkegel der Kugel, die Leuchtwesen und die glühenden
Raucher schneiden Licht in eine Dunkel-Ebene. Von unten treiben Tiefseewesen heran (Anemonenfisch, Sardinenkugel,
Mondfisch; Beilfisch, Glaskopffisch, Staatsqualle; Vampirtintenfisch, Pelikanaal, Dumbo-Oktopus; am Grund
Röhrenwurmgarten, Pompejiwurm, Yetikrabbe). Berührt die Kugel ein Wesen, ist es gefunden: Namensschild, steigender
Ton mit Sonar-Echo, Sternchen, und es fliegt in die Fundleiste (6 Plätze). Die Luftanzeige sinkt langsam,
Luftblasen füllen sie auf; eine Qualle schubst die Kugel sanft weg („Boing!“) und kostet etwas Luft. Scheitern
gibt es nicht: Wird die Luft knapp, steigt von unten eine große Blase genau auf die Kugel zu; wer am Grund noch
keine sechs Funde hat, dem schwimmen verpasste Wesen noch einmal vorbei. Tiefenmesser rechts (0 … 4000 m) mit
Zonenschild beim Wechsel („Dämmerzone 200 m“ …).

Höhepunkt am Meeresgrund: Mit sechs Funden zieht der Riesenkalmar majestätisch leuchtend durch das Bild, Banner
„Neu im Tauchbuch!“ mit seinem Namen, Lichtblitz, Akkord; danach `wm:cleared` und die Endkarte mit allen Funden
plus dem Kalmar.

Wer nur zuschaut, sieht trotzdem alles: Nach 0,7 s ohne Eingabe zeigt eine Hand den Zug von der Kugel zum nächsten
Wesen („Zieh Mo zu den Tieren!“), nach 6 s (nach Selbstspiel 3,2 s) steuert die Anzeige selbst – die Hand fährt
unter der Kugel mit (`hand("drive")`) und lenkt zum nächsten erreichbaren Wesen, bei wenig Luft zur nächsten Blase.
Selbstspiel bis zur Endkarte etwa 28 s Spielzeit, mit eigenem Steuern ähnlich (der Tauchgang dauert 22 s).

Hochformat ist die Hauptform (Fundleiste mit Luftbalken oben, Tiefenmesser rechts in der Bühne). Im Querformat
steht die Tauchsäule mittig (Breite bis 1,3 × Höhe, die Ränder sind gespiegelt und abgedunkelt), links die
Fundleiste als 2×3-Raster mit Luftbalken, rechts der Tiefenmesser.

App: Pocket Planet: Göttersimulator (`de.bridgeroyale.app`).

## Was aus dem Spiel stammt

- **Bilder** aus `D:/Claude/Bridge/assets/ui/tiefsee`: Zonen `zone-sonne`, `zone-daemmer`, `zone-mitternacht` (nur die
  oberen 68 %, ohne Sandboden), `zone-raucher` (auf 512 × 768 verkleinert, WebP-Qualität 70, beim Start einmal zu
  einem Streifen mit 220 Zeilen Überblendung zusammengesetzt), die zwölf Wesen und der Riesenkalmar, Mo in der
  Taucherkugel (`mo-tauchkugel`, auch als Marke im Tiefenmesser), Luftblase `luft`; die Qualle ist `qualle-blau` aus
  dem Tieratlas (`assets/props/animals-atlas.png`). Geste `ui/gestures/geste-tippen.webp`, App-Symbol
  `images/icons/pocket-planet.png`, Schrift Nunito (Teilmenge, WOFF2).
- **Ablauf** nach Runde 3: Zonenreihenfolge, Zuordnung der Wesen zu den Zonen und „Luft“ aus `data/round3.json`
  (`dive.zones`, `dive.creatures`); der Riesenkalmar steht im Spiel in der Dämmerzone und ist hier der Abschluss.
- **Texte** aus `data/i18n/*.tres` (Zonen- und Wesennamen, „Tauchgang“, „Funde“, „Luft“); Niederländisch und die
  Werbesätze selbst übersetzt.
- **Klänge** aus `assets/audio/sfx` (Mono-MP3 56 kbit/s): `amb_ocean_loop` als Schleife (wird mit der Tiefe leiser
  und langsamer), `lifeform_new` (Fund, Tonhöhe steigt mit jedem Fund), `goal_done` (sechster Fund, Endkarte),
  `epoch_complete` (Riesenkalmar), `ui_tap` (Fund landet in der Leiste); dazu Synth-Akzente des Baukastens
  (`synth.step` steigend, Sonar-Ping mit Echo, `synth.pop` für Blasen, weiches „Boing“ bei Quallen, `whoosh` beim
  Zonenwechsel, leiser `boom` beim Aufsetzen). Die Spielklänge wurden für Pocket Planet mit ElevenLabs erzeugt
  (`docs/konzept/10-audio.md`, Protokoll `artifacts/elevenlabs/ledger.csv` im Spielprojekt).
- **Musik**: 36 s aus „Space“ von Sub_Clair (Pixabay Content License, im Spiel Sender 1 „Sternenstille“,
  `assets/audio/music/radio_1_sternenstille.ogg`, ab 0:20, `assets/audio/music/QUELLEN.md`), auf −34 LUFS
  (ffmpeg loudnorm), mit sich selbst überblendet.

## Bauen und prüfen

```powershell
python playables/src/pocket-planet-tiefsee/build.py [--game D:/Claude/Bridge]   # → playables/pocket-planet-tiefsee.html
node playables/src/pocket-planet-common/kit-qa.cjs pocket-planet-tiefsee --shots <ordner> --at 1,3,6,10,16,24,34,48 `
     --sizes 360x540,320x420,390x844,510x360,844x390,1024x600
```

Direkt: `pocket-planet-tiefsee.html?qa=auto` (sofortiges Selbstspiel), `?speed=0.5` (Zeitlupe),
`window.__ppQA.state()` (Zustand: `phase`, `q` = Anteil des Tauchgangs, `found`, `air`, `arrived`, `auto`, `aimX` =
x des nächsten Ziels). `lang=de|en|es|fr|it|nl|pt` wählt die Sprache, sonst Gerätesprache mit Englisch als Fallback.
`muted=1` startet stumm. Ton erst nach einer Nutzeraktion; Stummschalten, Seitenwechsel und `wm:pause` stoppen
Klänge, Schleife und Musik.

Ausgehend: `wm:ready` (`game: "pocket-planet-tiefsee"`, nach dem ersten Bild, spätestens nach 300 ms), `wm:cleared`
(einmal, wenn der Riesenkalmar ins Tauchbuch kommt; Felder `level: 1`, `finds`, `depth: 4000`) und `wm:cta`
(Store-Ziel `de.bridgeroyale.app`). Eingehend: `wm:mute` mit `muted`, `wm:pause`, `wm:resume` (Objekt oder JSON-Text).
Android nutzt `ReactNativeWebView.postMessage`. Ohne Host fällt der Store-Knopf auf `mraid.open`,
`FbPlayableAd.onCTAClick`, `dapi.openStoreUrl` und zuletzt `window.open` zurück. Eingebettet entfallen der
Store-Knopf oben und die Zeile „Spielbare Anzeige“ (`wm-embed`). Keine Belohnung, kein Schließen-Countdown, kein
Fake-Gewinn, kein Scheitern.

Geprüft (9./10.12.2026): `kit-qa.cjs` in Echtzeit in allen sechs Größen ohne JavaScript-Fehler und ohne
herausragende Elemente; `ok` bis zur Endkarte in 360×540 (Tempo 1) sowie 390×844 und 844×390 (`--speed 4`; der Rechner war durch parallele
Prüfläufe voll ausgelastet, sonst lief die Spielzeit nur mit 30–70 % und die Endkarte kam nach den 34 s). Dazu
derselbe Prüfumfang mit vorgespulter Spielzeit (`__ppQA.advance`) in allen sechs Größen: `wm:ready`, `wm:cleared`,
Endkarte vollständig im Bild, Ende nach ~28–32 s Spielzeit. Echte Touch-Eingabe per CDP
(`Input.dispatchTouchEvent`): Ziehen nach links/rechts, die Kugel folgt; ein ganzer Tauchgang nur mit
Fingersteuerung bis zur Endkarte; solange der Finger liegt, keine Hinweis-Hand und kein Selbstspiel. Die native
Android-WebView muss zusätzlich auf einem Gerät geprüft werden.

## Einbinden

Eintrag für `creatives` (in die Configs, die schon spielbare Anzeigen führen, z. B. mit
`playables/src/pocket-planet-common/add_runde2_to_configs.py`):

```json
{
  "id": "pocket-planet-tiefsee-playable",
  "kind": "game",
  "title": { "de": "Pocket Planet", "en": "Pocket Planet" },
  "tagline": { "de": "Tauch mit Mo bis zu den Schwarzen Rauchern und finde leuchtende Tiefseewesen – direkt hier.", "en": "Dive with Mo down to the black smokers and find glowing deep-sea creatures – right here." },
  "icon": "https://patrickuhl1988.github.io/Werbung/images/icons/pocket-planet.png",
  "media": {
    "portrait": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/pocket-planet-tiefsee.html" },
    "landscape": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/pocket-planet-tiefsee.html" }
  },
  "target": { "android": "de.bridgeroyale.app" },
  "accent": "#3FB6D8",
  "status": "live",
  "tags": ["playable", "simulation"]
}
```
