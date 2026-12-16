# Halt still! „Mitesser-Jagd auf der Nase“ – spielbare Anzeige

Live (nach dem Push): https://patrickuhl1988.github.io/Werbung/playables/halt-still-nase.html

Eine eigenständige HTML-Datei (~615 KB), ohne externe Bibliotheken, Nachladen, Webfonts oder Tracking. Nahansicht einer
Nasenspitze (Hauttextur des Spiels, Licht und Glanz programmiert), darauf neun programmierte Stellen: vier dunkle
Mitesser, vier weiße Pickel und ein großer, entzündeter Pickel für das Finale. Oben „Drück alle Mitesser aus! 0/9“ mit
Leiste, rechts oben ein Eckbild des Mannes (Gesicht aus dem Spiel), das bei jedem Druck das Gesicht verzieht und danach
erleichtert lächelt.

- **Drücken & halten** auf einer Stelle: Bei Mitessern setzt der Komedonenheber an, bei Pickeln drücken zwei
  Wattestäbchen von links und rechts. Die Haut wölbt sich unter dem Werkzeug (vergrößerter, weich ausgeblendeter
  Hautausschnitt mit Licht und Rötung), Druck-Knarzen (`press_creak`) schwillt an, der Pickel bläht sich, glänzt, zittert.
- **Der Faden am Stück**: Dann kommt ein glänzender, gelblich-weißer Wurm heraus, der sich auf der Haut ringelt (Rillen und
  Glanzpunkte wandern mit dem Material nach außen, leichtes Winden). Mitesser haben eine dunkle, oxidierte Spitze und
  gleiten mit `blackhead_slide` heraus; Pickel ploppen (`pop_small`, `leak_start`) und fließen mit `ooze`-Schleife.
  Wer ruhig hält, zieht den Faden ganz heraus („Am Stück!“); wer wackelt, bekommt „Langsam …“, der Faden wird dünner und
  reißt früher ab (`strand_snap`). Loslassen reißt ihn ebenfalls ab. Keine Strafe, jede Stelle zählt.
- **Maßband** unten: Länge in cm wächst live mit, Haken und gelbes Band ziehen sich aus, die Rekordmarke springt mit;
  ab dem zweiten Faden gibt es bei neuer Bestlänge „Rekord!“ (`ui_record`). Serien innerhalb von 3,6 s: „Combo ×n“,
  der Ding (`ui_points`) und ein Pentatonik-Ton steigen jedes Mal einen Schritt.
- **Finale**: Nach acht Stellen zoomt die Kamera auf den großen Pickel („Der Große!“). Halten → er bläht sich 1,2 s auf
  („Etwas fester!“, Stimme `m_hold`), dann `pop_big` mit Blitz, Kamera-Wackeln, Vibration und Spritzern auf der Kamera,
  die langsam herunterlaufen. Danach sprudelt es in drei Schüben (je zwei dicke Würmer, `leak_start`, `splat`, die
  Eiterpfütze wächst und blubbert, ständig Tröpfchen), zuletzt ploppt der Kern Richtung Kamera und landet
  (`pop_core`), „Perfekt!“, erleichtertes Ausatmen (`m_relief`). Die Stellen heilen sichtbar ab (Rötung blasst, kurzer Glanz).
- **Abwischen**: Wattepad (Bild aus dem Spiel) wischen, `wipe_pad`-Schleife folgt dem Tempo, das Pad färbt sich gelb,
  Fortschritt in %. Ab 86 % glänzt die Haut, dann **Vorher/Nachher** mit Schieber, „Perfekt! Porentief rein!“,
  `wm:cleared`, 1,95 s später die Endkarte (Icon, „Halt still!“ / „Pickel & Pflege“, Vorher/Nachher-Bildchen, Satz,
  „Jetzt spielen“, „Nochmal“).

Wer nur zuschaut: Ab 0,7 s drückt die Hand auf den ersten Mitesser („Drücken & halten“, gestrichelter Ring), nach 5 s
ohne Eingabe spielt ein sichtbarer Finger selbst weiter (Spieler übernimmt jederzeit). `?qa=auto` spielt sofort selbst;
Selbstspiel bis zur Endkarte ≈ 28–30 s Spielzeit, mit echtem Finger 20–30 s.

## Herkunft

- **Bilder** aus dem Spiel (ChatGPT, eigens erzeugt): `assets/images/macro/skin_nose.png` (1024 px), `tools/extractor.png`,
  `tools/cotton_swab.png`, `tools/cotton_pad.png`, `ui/icon.png`, Gesicht des Mannes `figures/man/face_{clean,wince,relief,
  eyes_closed}.png` (Kopfausschnitt). Alles als WebP eingebettet.
- **Programmiert** (Canvas 2D): Pickel, Mitesser, Rötung, Haut-Wölbung, Fäden, Eiterpfütze, Kern, Tropfen, Spritzer auf der
  Kamera, Heilung, Vorher/Nachher; Zeigefinger-Hand als eigene Vektorzeichnung.
- **Klänge** des Spiels (ElevenLabs, `assets/sounds`): `pop_small_01/03/04`, `pop_big_02/03`, `pop_core_01/04`,
  `leak_start_01/02`, `ooze_01` (Schleife), `press_creak_01` (Schleife), `splat_01/02`, `strand_snap_01/03/04`,
  `blackhead_slide_01/02`, `skin_touch_01/04`, `skin_release_01/03`, `wipe_pad_01` (Schleife), `ui_perfect_01`,
  `ui_points_01`, `ui_record_01`, `ui_reveal_01`, `ui_step_done_01`, `ui_tap_01`, Stimme `m_hold_01/03`, `m_relief_01/02`,
  Atmo `amb_bathroom_01` (12 s, leise). MP3 mono 56 kbit/s (Atmo 24 kbit/s). Pegel nach `data/sounds.json` (+4 dB),
  Varianten zufällig, Summen-Kompressor; dazu kleine Web-Audio-Töne für die steigenden Serien.

## Bauen und prüfen

```powershell
python playables/src/halt-still-nase/build.py                    # Spielprojekt D:/Claude/dropn match (--game ändert es)
node playables/src/halt-still-nase/qa.cjs --shots <ordner>       # Selbstspiel in 6 Größen, Bildschirmfotos (--at 2,9,19)
node playables/src/halt-still-nase/qa.cjs --input --shots <ordner> --sizes 390x844,844x390   # echte Touch-Eingaben
```

`build.py` setzt `template.html` + Daten zusammen, übernimmt den Block `<!-- wm-embed -->` 1:1 aus
`playables/src/pocket-planet-common/kit-head.html` und bricht über 1000 KB ab. Zwischendateien in `.build/` (ignoriert).
`qa.cjs` (Kopie von `kit-qa.cjs`, erweitert) prüft JS-Fehler, `wm:ready`, `wm:cleared` genau einmal, Endkarte sichtbar und im
Bild, nichts ragt heraus; mit `--input` drückt und hält es jede Stelle per `Input.dispatchTouchEvent` (mit leichtem Zittern),
wischt im Zickzack und wartet auf die Endkarte. Parameter: `?qa=auto`, `?speed=0.5`, `?lang=de|en|es|fr|it|nl|pt`
(sonst Gerätesprache, Rückfall Englisch), `?muted=1`, `?chrome=1|0`; `window.__ppQA.state()`, `.spots()`, `.advance(s)`.

Geprüft am 16.12.2026 in headless Edge: 360×540, 320×420, 390×844, 510×360, 844×390, 1024×600 (Selbstspiel) und mit
Touch-Eingaben (390×844, 844×390, 360×540, 320×420, 1024×600): keine JS-Fehler, Endkarte vollständig sichtbar.
Ton und Haptik müssen zusätzlich auf einem echten Gerät abgehört werden.

## Brücke

Ausgehend: `wm:ready` (`game: "halt-still-nase"`, nach dem ersten Bild, spätestens nach 300 ms), `wm:cleared` (genau einmal,
beim „Perfekt!“ im Vorher/Nachher; `pimples: 9`, `best_cm`) und `wm:cta` (Store `de.patrickuhl.dropandmatch`) über den
Knopf oben und die Endkarte – nie automatisch. Eingehend: `wm:mute` mit `muted`, `wm:pause`, `wm:resume` (Objekt oder
JSON-Text). Ohne Host: `mraid.open`, `FbPlayableAd.onCTAClick`, `dapi.openStoreUrl`, zuletzt `window.open`. Eingebettet
(iframe/WebView) entfallen der „Spielen“-Knopf oben und die Anzeigezeile. Ton erst nach der ersten Berührung;
Stummschalten, Seitenwechsel und `wm:pause` stoppen alle Klänge und Schleifen.

## Einbinden

```json
{
  "id": "halt-still-nase-playable",
  "kind": "game",
  "title": { "de": "Halt still!", "en": "Hold Still!" },
  "tagline": { "de": "Mitesser am Stück herausziehen, den Riesenpickel sprudeln lassen – direkt hier ausprobieren.", "en": "Pull blackheads out in one piece and pop the giant pimple – try it right here." },
  "icon": "https://patrickuhl1988.github.io/Werbung/images/icons/halt-still.png",
  "media": {
    "portrait": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/halt-still-nase.html" },
    "landscape": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/halt-still-nase.html" }
  },
  "target": { "android": "de.patrickuhl.dropandmatch" },
  "status": "live",
  "_note": "unbekannt – noch nicht bewertet"
}
```
