# Halt still! „Halt still, Schatz!“ – spielbare Anzeige

Live (nach dem Push): https://patrickuhl1988.github.io/Werbung/playables/halt-still-gesicht.html

Eine eigenständige HTML-Datei (~550 KB), ohne externe Bibliotheken, Nachladen oder Tracking. Die Anzeige zeigt das
Kernversprechen des Spiels: die vertraute Person und die Kamerafahrt bis auf Porenhöhe.

- **Start:** Das Gesicht der Frau aus dem Spiel füllt das Bild, darauf drei glänzende, entzündete Pickel (Stirn, Nase,
  Kinn; programmiert, im Bild ausgemessen). Oben „Halt still, Schatz! – Drück alle Pickel aus! 0/3“. Ab 0,7 s tippt die
  Hand auf den Stirnpickel.
- **Tippen → Kamerafahrt:** Kamera rauscht auf den Pickel (`camera_whoosh`), das Gesicht blendet weich in die
  Macro-Haut des Spiels über (`skin_cheek` für Stirn/Kinn, `skin_nose` für die Nase), der Pickel bleibt dabei an Ort
  und Größe.
- **Halten zum Drücken:** Zwei Fingerkuppen drücken von den Seiten (Achse folgt der Berührung), die Haut gibt nach
  (Dellen, Wölbung, Lichtverlauf in WebGL), der Pickel bläht sich, glänzt, zittert; Ring zeigt den Druck,
  `press_creak` steigt in Lautstärke und Tonhöhe. Oben rechts das Gesicht als Bild-in-Bild: verzieht sich beim Drücken
  (`face_wince`, `f_hold`). Loslassen ist keine Strafe: „Etwas fester!“, beim großen Pickel „Laaangsam …“.
- **Pop:** Knall in Schichten (`pop_small`/`pop_big` + Kern-Plopp + Wumms), Blitz, Kamera-Wackeln, Vibration,
  Spritzer fliegen auf die Kamera (`splat`) und laufen langsam als Tropfen herunter, Stränge schießen heraus.
- **Schübe:** Weiter halten – Eiter quillt in Schüben aus der Pore, ringelt sich zu glänzenden Strängen, reißt ab
  (`strand_snap`), sprudelt in Tröpfchen; `ooze`-Schleife folgt dem Fluss. Zahlen fliegen (+10, +20 …, Tonhöhe
  steigt), „COMBO!“. Gesicht mit geschlossenen Augen („Au!“ beim Nasenpickel).
- **Kern:** Der Kern ploppt heraus (`pop_core`), zieht einen Faden und rutscht weg; dann heilt die Stelle sichtbar
  (Rötung blasst ab, Pore schließt sich, Glanz), Gesicht erleichtert (`face_relief`, `f_relief`, „Aaah …“).
  Kamera fährt heraus, Pickel weg, Zähler 1/3. Der dritte (Kinn) ist der größte und sprudelt am meisten („MEGA!“).
- **Finale:** Gesicht mit geschlossenen Augen, Glanz und Funkeln; die Cremetube setzt drei Tupfer, die man
  einreibt (`cream_rub`); dann Vorher/Nachher-Regler (links das Gesicht mit Pickeln, rechts das erleichterte Gesicht mit
  Glanz). „Perfekt!“, Konfetti und Herzen, `wm:cleared`, 2 s später Endkarte mit Icon, „Halt still! / Pickel & Pflege“,
  Satz aus dem Store-Eintrag und „Jetzt spielen“.

Wer nur zuschaut: Hand ab 0,7 s, nach 5 s ohne Eingabe spielt die Anzeige selbst (Finger sichtbar), Endkarte nach
≈ 32 s (mit `?qa=auto` sofort, Endkarte nach ≈ 27,7 s). Kein Blut, keine Wunden – gemütlich-glänzend.

## Herkunft

- **Bilder** aus dem Spiel (ChatGPT, für das Spiel erzeugt): `assets/images/figures/woman/face_{clean,wince,relief,
  eyes_closed}.png` (Gesicht und Bild-in-Bild), `assets/images/macro/skin_{cheek,nose}.png` (Haut auf Porenhöhe,
  512 px, gespiegelt gekachelt), `assets/images/tools/cream_tube.png`, `assets/images/ui/icon.png`. Pickel, Eiter,
  Kern, Spritzer, Finger, Creme, Hand-Symbol: programmiert (WebGL + Canvas, Systemschrift).
- **Töne** aus dem Spiel (ElevenLabs, für das Spiel erzeugt) aus `assets/sounds`: `pop_small_02/04`, `pop_big_02/04`,
  `pop_core_01/03`, `splat_01/04`, `strand_snap_01/03`, `leak_start_02/04`, `skin_touch_01`, `skin_release_01`,
  `camera_whoosh_01/02`, `f_hold_02`, `f_wince_01`, `f_relief_03/04`, `dab_01`, `ui_step_done_01`, `ui_perfect_01`,
  `ui_points_01`, `ui_reveal_01`, `ui_tap_01`, Schleifen `ooze_01`, `press_creak_01`, `cream_rub_01`,
  `amb_bathroom_01` (leise Atmo). `build.py` gleicht die Pegel je Gruppe an (lautestes 50-ms-Fenster bzw. Mittelwert,
  Spitzen weich begrenzt), Schleifen werden mit sich selbst überblendet; MP3 mono 32–64 kbit/s. Dazu kleine
  Web-Audio-Akzente (Wumms beim Pop, Funkeln).

## Bauen und prüfen

```powershell
python playables/src/halt-still-gesicht/build.py                 # Spielprojekt D:/Claude/dropn match (--game ändert es)
node playables/src/halt-still-gesicht/qa.cjs --shots <ordner> --sizes 360x540,320x420,390x844,510x360,844x390,1024x600
node playables/src/halt-still-gesicht/qa.cjs --touch --shots <ordner> --sizes 390x844,844x390   # echte Berührungen
```

Quellen: `playables/src/halt-still-gesicht/template.html` (Anzeige, Ton, Brücke, Endkarte; nach dem
Pocket-Planet-Baukasten aufgebaut, eigene Farben), `build.py`, `qa.cjs` (Kopie von `pocket-planet-common/kit-qa.cjs`
mit `--touch`: tippt jeden Pickel an, lässt einmal zu früh los, hält bis zum Kern, reibt die Creme ein, schiebt den
Regler – per `Input.dispatchTouchEvent`). Zwischendateien in `src/halt-still-gesicht/.build/` (ignoriert).
Direkt: `?qa=auto` (spielt sofort selbst), `?speed=0.5`, `?lang=de|en` (sonst Gerätesprache, Fallback Englisch),
`?muted=1`, `?chrome=1|0`, `window.__ppQA.state()` / `advance(s)`. Ohne WebGL zeichnet eine einfache Canvas-Fassung.

Geprüft am 16.12.2026 in headless Edge: 360×540, 320×420, 390×844, 510×360, 844×390, 1024×600 – keine JS-Fehler,
`wm:ready`, `wm:cleared`, Endkarte vollständig im Bild, nichts ragt heraus; Berührungslauf in 390×844 und 844×390
(Deutsch und Englisch). Die native Android-WebView muss zusätzlich auf einem Gerät geprüft werden.

Ausgehend: `wm:ready` (`game: "halt-still-gesicht"`, nach dem ersten Bild, spätestens nach 300 ms), `wm:cleared`
(einmal, beim „Perfekt!“ nach dem Vorher/Nachher; mit `score`) und `wm:cta` (Store-Ziel `de.patrickuhl.dropandmatch`).
Eingehend: `wm:mute` mit `muted`, `wm:pause`, `wm:resume` (Objekt oder JSON-Text). Ohne Host fällt der Store-Knopf auf
`mraid.open`, `FbPlayableAd.onCTAClick`, `dapi.openStoreUrl` und zuletzt `window.open` zurück. Eingebettet entfallen
der „Spielen“-Knopf oben und die Anzeigezeile (`wm-embed`); der JOCULUS-Schriftzug (`wm-brand`) steht unten mittig.
Ton erst nach der ersten Berührung; Stummschalten, Seitenwechsel und `wm:pause` stoppen alle Klänge und Schleifen.

## Einbinden

```json
{
  "id": "halt-still-gesicht-playable",
  "kind": "game",
  "title": { "de": "Halt still!", "en": "Hold Still!" },
  "tagline": { "de": "Halt still, Schatz! Drück ihre Pickel aus – mit Kamerafahrt bis auf die Pore, Sprudeln und Kern.", "en": "Hold still, honey! Pop her pimples – zoom right into the pore, watch it ooze and pop the core." },
  "icon": "https://patrickuhl1988.github.io/Werbung/images/icons/halt-still.png",
  "media": {
    "portrait": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/halt-still-gesicht.html" },
    "landscape": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/halt-still-gesicht.html" }
  },
  "target": { "android": "de.patrickuhl.dropandmatch" },
  "accent": "#FF7A68",
  "status": "live",
  "_note": "unbekannt – noch nicht bewertet",
  "tags": ["playable", "asmr"]
}
```

Playables nie über jsDelivr oder raw.githubusercontent.com laden (liefern `text/plain`).
