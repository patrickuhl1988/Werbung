# Pocket Planet „Meteor-Schleuder: Forme deinen Planeten“ – spielbare Anzeige

Live (nach dem Push): https://patrickuhl1988.github.io/Werbung/playables/pocket-planet-meteor.html

Eine eigenständige HTML-Datei (~650 KB), ohne externe Bibliotheken, Nachladen oder Tracking. Schleuder-Mechanik
(zurückziehen, zielen, loslassen) mit Vorher→Nachher-Bogen, nach dem Zielwurf-Minispiel des Spiels
(`scripts/ui/games/sling_session.gd`, Texte „Ziehe nach hinten und lass los. Triff den goldenen Ring!“): Im dunklen
Weltall schwebt ein kahler, brauner Urplanet und wiegt sich leicht – der goldene Ring darauf ist ein bewegliches Ziel.
Unten liegt ein Brocken in einer Schleuder. Der Spieler zieht irgendwo auf dem Bildschirm nach hinten (Gummiband
spannt sich, steigende Klick-Töne), eine gepunktete Flugbahn mit Landekreis zeigt, wohin es geht (grün = im Ring),
loslassen → der Brocken fliegt mit Feuerschweif und Perspektive zum Planeten. Regeln wie im Spiel: Landepunkt =
Stein − Zug · RANGE, Ring HIT 46 / PERFECT 17 (hier im Verhältnis zum Planetenradius), Flugzeit 0,6 s. Treffer:
Einschlag, Druckring, Brocken-Partikel, Blitz, Beben, Banner „Treffer!“/„Perfekt!“ – und die neue Oberfläche breitet
sich als leuchtende Welle vom Einschlagpunkt über den Planeten aus. Drei Würfe:

1. **Eiskomet** → Ozeane entstehen (Fels → Ozeanplanet, Dampfwolken), Mo: „Wasser marsch!“
2. **Fels-Meteorit** → neues Land steigt auf (Kontinente, Felsen wachsen am Planetenrand, Staub, der Planet hebt sich kurz)
3. **Lebensfunke** → Leben erwacht (grüner Planet; Bäume, Palme, Tanne, Langhals, Herdentiere, Giraffe am Rand,
   Wal und Fisch im Meer, ein Vogel umkreist den Planeten)

Danach „Dein Planet lebt!“, Konfetti, Mo „Leben, überall!“, `wm:cleared`, und die Endkarte zeigt den Planeten
vorher → Ozean → nachher („Vom kahlen Fels zum lebendigen Planeten.“). Die Leiste „Planet 0/3“ zeigt die drei
Geschosse und füllt sich mit den Planetenstufen (die neue Stufe fliegt hinein). Mo schwebt neben dem Planeten und
kommentiert. Fehlwurf: der Brocken streift am Planeten vorbei, „Fast!“, Mo „Gleich nochmal!“ – derselbe Wurf liegt sofort
wieder bereit, keine Strafe, kein Wurf-Limit.

Wer nur zuschaut, sieht trotzdem alles: Ab 0,7 s zeigt die Wisch-Hand des Spiels das Zurückziehen (Pfeil in
Zugrichtung gedreht), nach 6 s ohne Eingabe (danach 3,2 s nach jedem Nachladen) zieht die Anzeige selbst – mit Vorhalt
auf den wandernden Ring, die Hand führt den Zug. Selbstspiel bis zur Endkarte ≈ 30 s, beim Spielen 15–25 s.
Querformat: Schleuder links, Planet rechts, Wurf nach rechts mit Bogen nach oben; Leiste unten links.

## Herkunft

- **Bilder** aus dem Spiel: Planetenansichten `src/pocket-planet-common/maps/planet-{fels,ozean,gruen}-thumb.png`
  (rund ausgeschnitten; die Zwischenstufe „kahles Land“ wird zur Laufzeit aus dem grünen Planeten gefärbt),
  Hintergrund `assets/backgrounds/hintergrund-milchstrasse.webp`, Effekte `assets/fx/fx-{meteor-schweif,grosser-einschlag,
  einschlag-ring,funke,dampf,rauch}.webp` (schwarzer Grund zur Laufzeit in Transparenz umgerechnet, für Eis/Funke
  eingefärbt), Wurfstein `assets/ui/minigames/wurfstein.webp` (für den Eiskometen blauweiß gefärbt), Mo
  (`mo-staunend`, `mo-froh`), Geste `assets/ui/gestures/geste-wischen.webp`, Figuren aus dem Tier- und Pflanzenatlas
  (`urzeit-langhals`, `herdentier`, `giraffe`, `vogel`, `wal`, `fisch-sprung`, `laubbaum-1`, `palme-1`, `nadelbaum-1`,
  `fels-1`, `fels-2`), Schrift Nunito (Teilmenge, WOFF2), App-Symbol `images/icons/pocket-planet.png`.
- **Texte** aus `data/i18n/*.tres` („Ziehe nach hinten und lass los. Triff den goldenen Ring!“, „Wasser marsch!“,
  „Leben, überall!“, „Perfekt!“); übrige Zeilen und Niederländisch selbst übersetzt.
- **Klänge** des Spiels (`assets/audio/sfx`, MP3 mono 56 kbit/s): `meteor_ice` und `meteor_rock` (Abschuss),
  `land_raise` und kurz `volcano_erupt` (Land hebt sich), `life_spark` (Lebensfunke), `lifeform_new` (Tiere),
  `epoch_complete` (Finale), `goal_done` (Endkarte), `ui_tap` (Greifen); dazu Web-Audio-Akzente aus dem Baukasten
  (Spannungs-Klicks in D-Dur-Pentatonik, Wusch, Wumms, Dampfzischen, Akkorde).
- **Musik**: 34-s-Schleife ab 0:20 aus „Space“ von Sub_Clair (Pixabay Content License, im Spiel Radiosender 1
  „Sternenstille“, `assets/audio/music/QUELLEN.md`), auf −34 LUFS, mit sich selbst überblendet.

## Bauen und prüfen

```powershell
python playables/src/pocket-planet-meteor/build.py            # Spielprojekt D:/Claude/Bridge (--game ändert es)
node playables/src/pocket-planet-common/kit-qa.cjs pocket-planet-meteor --shots <ordner> --at 1,3,6,10,16,24,34 --sizes 360x540,844x390
```

Gemeinsamer Baukasten der Runde 2: `playables/src/pocket-planet-common/kit.{py,js,css}`, `kit-head.html`, `kit-qa.cjs`.
Direkt: `?qa=auto` (spielt sofort selbst), `?speed=0.5`, `window.__ppQA.state()` (Phase, Stufe, Würfe, Treffer,
Schleuder- und Ringposition, nötiger Zug) / `advance(s)`. `lang=de|en|es|fr|it|nl|pt`, sonst Gerätesprache mit
Englisch als Fallback. `muted=1` startet stumm. Ton erst nach einer Berührung; Stummschalten, Seitenwechsel und
`wm:pause` stoppen Klänge und Musik.

Geprüft am 09.12.2026 mit `kit-qa.cjs` (Selbstspiel bis zur Endkarte, keine JS-Fehler, Endkarte vollständig sichtbar) in
360×540, 320×420, 390×844, 510×360, 844×390 und 1024×600, dazu echte Zieh-Eingabe per CDP-Touch (Treffer, Fehlwurf,
zwei Treffer bis zur Endkarte, ohne Selbstspiel) in 390×844 und 844×390. Die native Android-WebView muss zusätzlich
auf einem Gerät geprüft werden.

Ausgehend: `wm:ready` (`game: "pocket-planet-meteor"`, nach dem ersten Bild, spätestens nach 300 ms), `wm:cleared`
(einmal, wenn der Planet lebt; `throws`, `perfect`, `misses`) und `wm:cta` (Store-Ziel `de.bridgeroyale.app`).
Eingehend: `wm:mute` mit `muted`, `wm:pause`, `wm:resume` (Objekt oder JSON-Text). Ohne Host fällt der Store-Knopf auf
`mraid.open`, `FbPlayableAd.onCTAClick`, `dapi.openStoreUrl` und zuletzt `window.open` zurück. Eingebettet entfallen
der „Spielen“-Knopf oben und die Anzeigezeile (`wm-embed`); der JOCULUS-Schriftzug (`wm-brand`) steht unten mittig.
Keine Belohnung, kein Schließen-Countdown, kein Fake-Fail.

## Einbinden

```json
{
  "id": "pocket-planet-meteor-playable",
  "kind": "game",
  "title": { "de": "Pocket Planet", "en": "Pocket Planet" },
  "tagline": { "de": "Schleudere Kometen und Meteoriten auf einen kahlen Planeten – und erweck ihn zum Leben, direkt hier.", "en": "Sling comets and meteors at a bare planet – and bring it to life, right here." },
  "icon": "https://patrickuhl1988.github.io/Werbung/images/icons/pocket-planet.png",
  "media": {
    "portrait": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/pocket-planet-meteor.html" },
    "landscape": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/pocket-planet-meteor.html" }
  },
  "target": { "android": "de.bridgeroyale.app" },
  "accent": "#5fe3f2",
  "status": "live",
  "tags": ["playable", "simulation"]
}
```

Nicht in `pocket-planet-playables-config.json` eintragen (das ist die App selbst). Playables nie über jsDelivr oder
raw.githubusercontent.com laden (liefern `text/plain`).
