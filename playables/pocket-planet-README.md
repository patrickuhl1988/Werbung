# Pocket Planet – spielbare Anzeige „Erwecke deinen Planeten“

Live: https://patrickuhl1988.github.io/Werbung/playables/pocket-planet.html

Eine eigenständige HTML-Datei (~765 KB), ohne externe Bibliotheken, Nachladen oder Tracking. Der Kern des Spiels in
30 Sekunden: Ein kahler Urplanet dreht sich vor dem Sternenhimmel, Mo (der kleine Mond) kreist um ihn und
kommentiert in einer Sprechblase. Unten liegen drei Impulskarten. Der Spieler zieht sie nacheinander auf den
Planeten (Antippen geht auch):

1. **Regen** – eine Regenwolke regnet ab, von der getroffenen Stelle breitet sich mit einer Wellenfront das Meer aus,
   Wolken und die türkise Atmosphäre entstehen (Epoche 2 · Ozeane & Atmosphäre).
2. **Funke** – ein Lebensfunke, von dort aus wird das Land grün und 120 Pflanzen aus dem Pflanzenatlas sprießen
   (Epoche 3 · Erstes Leben).
3. **Evolution** – zwölf Tiere aus dem Tieratlas (Herdentier, Langhals, Flamingo, Fische, Wal) poppen rund um den Planeten
   auf, zwei Vögel fliegen (Epoche 4 · Komplexe Tierwelt), dann „Dein Planet lebt!“ und die Endkarte.

Wischen dreht den Planeten mit Schwung. Pflanzen und Tiere sind auf Längen-/Breitengraden verankert, drehen mit,
kippen zum Rand hin nach außen, liegen auf der Nachtseite im Schatten und verschwinden hinten. Mo wandert vor und
hinter dem Planeten vorbei. Der Hintergrund blendet vom dunklen Sternenhimmel („Leben“) zum Morgenhimmel des Spiels.
Oben die Epochenleiste wie im Spiel (Epoche, Fortschritt, „Nächstes Ziel“, 0/3 … 3/3). Wer nur zuschaut, sieht
trotzdem alles: Ein Finger zieht die aktive Karte zum Planeten, nach 6 s ohne Eingabe (danach alle 3,5 s) spielt die
Anzeige den Zug selbst. Ablauf etwa 30 s bis zur Endkarte („Pocket Planet kostenlos spielen“, „Nochmal“).

App: Pocket Planet (`de.bridgeroyale.app`).

## Technik

- Planet: WebGL-Kugel auf einem Vollbild-Viereck (Strahl–Kugel im Fragment-Shader), Auflösung höchstens 900 px und
  automatisch kleiner, wenn Bilder zu lange dauern. Karten aus `playables/src/pocket-planet-common/maps`
  (`fels` 640×320, `ozean`/`gruen` 768×384, Landmaske für den Wasserglanz). Übergänge fels → ozean → gruen laufen als
  Front über die Kugel (Abstand zum Ablegepunkt + Wolkenrauschen), Wolken sind eine im Build erzeugte, nahtlose
  Kugel-Rauschkarte. Licht von links oben, Glanz auf dem Wasser, türkiser Atmosphärenschein wie im Spiel.
- Pflanzen/Tiere: 2D-Canvas über der Kugel, je Figur zwei `drawImage` (Licht und vorberechneter Schatten), nach
  Tiefe sortiert. Plätze werden im Build aus der Landmaske gezogen (Land ohne Eis, Meer fern der Küste).
- Ohne WebGL bleibt die Endkarte mit Store-Knopf.

## Bauen und prüfen

```powershell
python playables/src/pocket-planet/build.py [--game D:/Claude/Bridge]   # → playables/pocket-planet.html
node --test playables/src/pocket-planet/test.cjs
```

Aus dem Spielprojekt (nur gelesen): `assets/backgrounds/hintergrund-leben.webp` und `hintergrund-morgenhimmel.webp`,
Mo (`assets/ui/mo/mo-ruhig|froh|staunend`), Werkzeuge `werkzeug-regen`, `werkzeug-funke`, Kartenbild
`assets/ui/cards/bauplan-fisch.webp`, Gesten `geste-tippen`, `geste-wischen`, Tier- und Pflanzenatlas
(`assets/props/*-atlas.png`), Schrift Nunito (Teilmenge, WOFF2), Klänge `card_appear`, `card_choose`, `rain`,
`amb_layer_wellen_loop` (3,6 s), `life_spark`, `lifeform_new`, `epoch_complete`, `goal_done`, `ui_tap` (Mono 48 kbit/s).
Texte von Mo, Epochen- und Werkzeugnamen stammen aus `data/story.json`, `data/epochs.json` und `data/i18n/*.tres`
(Niederländisch selbst übersetzt, das Spiel hat kein `nl`); `test.cjs` vergleicht sie mit dem Spiel.

Musik: 32 s aus „Where a Mythical Creature Lives – Instrumental“ von UniqueCreativeAudio (Pixabay Content License,
Sender „Funkenflug“ im Spiel, Quelle in `assets/audio/music/QUELLEN.md`), ab 0:12, auf ~ −36 LUFS (ffmpeg loudnorm,
wie die übrigen Anzeigen), mit sich selbst überblendet.

`src/pocket-planet/qa-host.html` bettet die Anzeige wie das Werbemodul ein und protokolliert die Nachrichten;
`?auto=1` spielt sich selbst durch, `?size=740x360` zeigt das Querformat. Direkt: `pocket-planet.html?qa=auto`
(spielt sofort selbst), `?speed=0.5` (Zeitlupe), `window.__ppQA.state()` / `__ppQA.advance(s)`.
`lang=de|en|es|fr|it|nl|pt` wählt die Sprache, sonst Gerätesprache mit Englisch als Fallback. `muted=1` startet stumm.
Ton erst nach einer Nutzeraktion; Stummschalten, Seitenwechsel und `wm:pause` stoppen Klänge und Musik.

Ausgehend: `wm:ready` (`game: "pocket-planet"`, nach dem ersten Bild, spätestens nach 300 ms), `wm:cleared` (einmal,
wenn die dritte Karte gewirkt hat, mit `plants`/`animals`) und `wm:cta` (Store-Ziel `de.bridgeroyale.app`). Eingehend
vom Parent: `wm:mute` mit `muted`, `wm:pause`, `wm:resume` (Objekt oder JSON-Text). Android nutzt dieselbe
`ReactNativeWebView.postMessage`-Brücke wie die anderen Anzeigen. Ohne Host fällt der Store-Knopf auf `mraid.open`,
`FbPlayableAd.onCTAClick`, `dapi.openStoreUrl` und zuletzt `window.open` zurück. Eingebettet entfällt der eigene
„Spielen“-Knopf oben und die Zeile „Spielbare Anzeige · JOCULUS“ (`wm-embed`); der JOCULUS-Schriftzug (`wm-brand`,
goldener Sternenschein) steht unten mittig, im Querformat unter den Karten. Die Anzeige vergibt selbst keine Belohnung
und setzt keinen Schließen-Countdown.

Geprüft: statische Prüfungen (Größe, keine externen Adressen, Brücke, sieben Sprachen, alle Bilder und Klänge, Texte
und Namen gegen das Spiel), Headless-Chrome mit echter Maus-Eingabe (Karte ziehen, Planet wischen, Karte antippen,
Endkarte → `wm:cta`), Selbstspiel im iframe bis `wm:cleared` und Endkarte, `wm:pause`/`wm:resume` (auch als Text),
`wm:mute`, Hochformat 320×568 und 375×812, Querformat 740×360. Die native Android-WebView und die Bildrate auf einem
Galaxy A13 müssen noch auf einem Gerät geprüft werden.

## Einbinden

Eintrag für `creatives` (noch in keiner Config eingetragen):

```json
{
  "id": "pocket-planet-playable",
  "kind": "game",
  "title": { "de": "Pocket Planet", "en": "Pocket Planet" },
  "tagline": { "de": "Regen, Funke, Tiere: Erwecke deinen eigenen kleinen Planeten – direkt hier.", "en": "Rain, a spark, animals: bring your own little planet to life – right here." },
  "icon": "https://patrickuhl1988.github.io/Werbung/images/icons/pocket-planet.png",
  "media": {
    "portrait": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/pocket-planet.html" },
    "landscape": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/pocket-planet.html" }
  },
  "target": { "android": "de.bridgeroyale.app" },
  "accent": "#f2bf4a",
  "status": "live",
  "tags": ["playable", "simulation"]
}
```

Nicht eintragen in `pocket-planet-playables-config.json` (das ist die App selbst).
