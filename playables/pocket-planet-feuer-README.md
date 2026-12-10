# Pocket Planet „Waldbrand! Rette die Tiere“ – spielbare Anzeige

Live (nach dem Push): https://patrickuhl1988.github.io/Werbung/playables/pocket-planet-feuer.html

Eine eigenständige HTML-Datei (~580 KB), ohne externe Bibliotheken, Nachladen oder Tracking. Dringlichkeit + Rettung +
Vorher→Nachher: Auf einer schwebenden Waldinsel stehen sieben Bäume (Laub-, Nadel- und Obstbaum aus dem Pflanzenatlas),
davor sechs Tiere (Vogel, Bär, Hirsch, Fuchs, Luchs, Otter), rechts liegt eine Wiese mit Teich – die sichere Seite.
Vom ersten Bild an brennt ein Baum. Der Spieler zieht die Regenwolke des Dürre-Minispiels über das Feuer und hält sie
dort (0,6 s, blauer Fortschrittsring wie in `drought_session.gd`): Regen fällt, Dampf zischt, „Gelöscht!“. Antippen
eines Feuers schickt die Wolke selbst hin; lässt man die Wolke über einem Feuer los, regnet sie es noch fertig aus.

- **Feuer** (Bild `fx-feuer`, drei flackernde Flammen je Baum, Glut, Funkenflug, Rauch) springt nach 3 s auf einen
  Nachbarbaum über (je Welle einmal) und verkohlt seinen Baum langsam (vorberechnete dunkle Fassung der Sprites).
- **Tiere** neben einem brennenden Baum erschrecken (Hüpfer, gelbes „!“), ihr Feld in der Leiste glüht orange, und sie
  flüchten hüpfend (der Vogel fliegt) zum Teich. Ist kein Feuer mehr in ihrer Nähe, gelten sie als gerettet: Sterne,
  „Gerettet!“, das Tier fliegt in die Leiste „Gerettet x/6“. Niemand wird verletzt (kindgerecht, keine Fake-Fails).
- **Wellen**: erst 1–2 Feuer; sind sie aus, zieht ein Gewitter auf (Sturmwolken, dunkler Himmel), drei Blitze
  (`fx-blitz`, Donner, Lichtblitz, Beben, Banner „Ein Blitz! – Regen löscht das Feuer.“) zünden genau die Bäume bei den
  noch nicht geretteten Tieren. Mehrere Löschungen kurz hintereinander = steigende Töne und „Kombi ×n“.
- **Finale**: Regenbogen (`fx-regenbogen`, Klang `rainbow`), verkohlte Bäume werden nacheinander mit Funkeln wieder grün,
  die Tiere hüpfen nach Hause und freuen sich, Banner „Wald gerettet! – Das Land atmet auf.“, Konfetti, `wm:cleared`,
  dann die Endkarte „Alle Feuer gelöscht! 6 von 6 Tieren gerettet“ mit Sternen (3 Sterne bei höchstens zwei
  verkohlten Bäumen, 2 bei höchstens vier) und den sechs Tieren.

Während es brennt, färbt sich der helle Morgenhimmel orange und rauchig; der Feuerzähler in der Leiste zeigt, wie viele
Feuer noch brennen. Knistern läuft als Schleife, lauter je mehr Feuer brennen; Regen rauscht als Schleife, solange es regnet.

Wer nur zuschaut, sieht trotzdem alles: Ab 0,7 s zeigt der Wisch-Finger von der Wolke zum Feuer (vor der ersten
Berührung mit „Wolke aufs Feuer ziehen!“), nach 6 s ohne Eingabe (danach alle 3,2 s) fliegt die Wolke selbst zum
Feuer mit den meisten bedrohten Tieren, der Finger fährt mit. Selbstspiel bis zur Endkarte ≈ 30 s, beim Spielen 15–25 s.

## Herkunft

- **Bilder** aus dem Spiel (`D:/Claude/Bridge/assets`): Wolke `ui/minigames/wolke.webp` (Dürre-Minispiel), Wetterbilder
  `fx/fx-{feuer,regen,dampf,rauch,blitz,sturmwolke,regenbogen}.webp` (auf Schwarz gemalt; im Browser einmal in Bilder
  mit Transparenz umgerechnet), Hintergrund `backgrounds/hintergrund-morgenhimmel.webp`, Bäume und Pflanzen aus dem
  Pflanzenatlas (`laubbaum-1/2/3`, `nadelbaum-1/2`, `fruchtbaum-1`, `riesenfarn`, `schilf`, `grasbuesche`), Tiere aus dem
  Tieratlas (`vogel`, `baer`, `hirsch`, `raeuber` als Fuchs, `luchs`, `otter`), Geste `ui/gestures/geste-wischen.webp`,
  Schrift Nunito (Teilmenge, WOFF2), App-Symbol `images/icons/pocket-planet.png`.
- **Texte** aus `data/i18n/*.tres`: „Gelöscht!“, „Ein Blitz! … Regen löscht das Feuer.“ (Waldbrand-Wetter,
  `scripts/ui/variety_ui.gd`), „Das Land atmet auf.“ und die Wolken-Anleitung (Dürre-Minispiel); übrige Zeilen und
  Niederländisch selbst übersetzt.
- **Klänge** des Spiels (`assets/audio/sfx`, erzeugt mit ElevenLabs Sound Effects, Starter-Plan mit kommerzieller
  Nutzung, Prompts in `tools/sfx_prompts.json`): `fire_crackle` und `rain` als nahtlose Schleifen (Lautstärke geglättet,
  Ende in den Anfang überblendet, siehe `seamless()` in `build.py`), `fire_doused`, `thunder`, `rainbow`, `goal_done`,
  `lifeform_new`, `ui_tap` (MP3 mono 56 kbit/s), dazu Web-Audio-Akzente aus dem Baukasten (Kombi-Töne in
  D-Dur-Pentatonik, Funkeln, Akkord).
- **Musik**: 34-s-Schleife ab 0:15 aus „Where a Mythical Creature Lives – Instrumental“ von UniqueCreativeAudio
  (Pixabay Content License, im Spiel Radiosender 3 „Funkenflug“, `assets/audio/music/QUELLEN.md`), auf −34 LUFS, mit
  sich selbst überblendet.

## Bauen und prüfen

```powershell
python playables/src/pocket-planet-feuer/build.py              # Spielprojekt D:/Claude/Bridge (--game ändert es)
node playables/src/pocket-planet-common/kit-qa.cjs pocket-planet-feuer --shots <ordner> --at 1,3,6,10,16,24,34 --sizes 360x540,844x390
```

Gemeinsamer Baukasten der Runde 2: `playables/src/pocket-planet-common/kit.{py,js,css}`, `kit-head.html`, `kit-qa.cjs`.
Direkt: `?qa=auto` (spielt sofort selbst), `?speed=0.5`, `window.__ppQA.state()` (Phase, Welle, Feuer, gelöscht,
gerettet, verkohlt, Lage von Wolke und Feuern) / `advance(s)`. `lang=de|en|es|fr|it|nl|pt`, sonst Gerätesprache mit
Englisch als Fallback. `muted=1` startet stumm. Ton erst nach einer Berührung; Stummschalten, Seitenwechsel und
`wm:pause` stoppen Klänge, Schleifen und Musik.

Geprüft am 09./10.12.2026: `kit-qa.cjs` (Selbstspiel bis zur Endkarte, keine JS-Fehler, Endkarte vollständig
sichtbar, nichts ragt heraus) ok in 360×540, 320×420, 390×844, 510×360 und 844×390; 1024×600 lief in `kit-qa.cjs` nur
wegen eines überlasteten Rechners nicht bis zum Ende und ist mit der deterministischen Zeitleiste (`__ppQA.advance`,
ohne und mit Eingabe) geprüft. Zeitleiste ohne Eingabe: Welle 1 bis ≈ 9 s, Blitz ≈ 10–11 s, Welle 2, Finale ≈ 23 s,
`wm:cleared` ≈ 26 s, Endkarte ≈ 28 s (2 Sterne). Mit Eingabe (ziehen + halten, ein Feuer antippen) Endkarte nach
≈ 13 s, 3 Sterne. Dazu echte Touch-Eingabe per CDP in 360×540 bis zur Endkarte ohne Selbstspiel. Die native
Android-WebView und die Bildrate auf einem Galaxy A13 müssen zusätzlich auf einem Gerät geprüft werden.

Ausgehend: `wm:ready` (`game: "pocket-planet-feuer"`, nach dem ersten Bild, spätestens nach 300 ms), `wm:cleared`
(einmal, wenn der Wald gerettet ist; `rescued`, `doused`, `burnt`, `stars`) und `wm:cta` (Store-Ziel
`de.bridgeroyale.app`). Eingehend: `wm:mute` mit `muted`, `wm:pause`, `wm:resume` (Objekt oder JSON-Text). Ohne Host
fällt der Store-Knopf auf `mraid.open`, `FbPlayableAd.onCTAClick`, `dapi.openStoreUrl` und zuletzt `window.open`
zurück. Eingebettet entfallen der „Spielen“-Knopf oben und die Anzeigezeile (`wm-embed`); der JOCULUS-Schriftzug
(`wm-brand`) steht unten mittig. Keine Belohnung, kein Schließen-Countdown, kein Fake-Gewinn.

## Einbinden

```json
{
  "id": "pocket-planet-feuer-playable",
  "kind": "game",
  "title": { "de": "Pocket Planet", "en": "Pocket Planet" },
  "tagline": { "de": "Waldbrand! Zieh die Regenwolke über die Flammen und rette die Tiere – direkt hier.", "en": "Wildfire! Drag the rain cloud over the flames and save the animals – right here." },
  "icon": "https://patrickuhl1988.github.io/Werbung/images/icons/pocket-planet.png",
  "media": {
    "portrait": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/pocket-planet-feuer.html" },
    "landscape": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/pocket-planet-feuer.html" }
  },
  "target": { "android": "de.bridgeroyale.app" },
  "accent": "#f28c3b",
  "status": "live",
  "tags": ["playable", "simulation"]
}
```

Nicht in `pocket-planet-playables-config.json` eintragen (das ist die App selbst). Playables nie über jsDelivr oder
raw.githubusercontent.com laden (liefern `text/plain`).
