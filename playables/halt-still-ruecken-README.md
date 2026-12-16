# Halt still! „Rücken nach dem Sport: Pickel-Feuerwerk“ – spielbare Anzeige

Live (nach dem Push): https://patrickuhl1988.github.io/Werbung/playables/halt-still-ruecken.html

Eine eigenständige HTML-Datei (~550 KB), ohne externe Bibliotheken, Nachladen, Webfonts oder Tracking. Spiel:
„Halt still! Pickel & Pflege“ (englisch „Hold Still! Pimple & Care ASMR“), Android `de.patrickuhl.dropandmatch`.

## Was die Anzeige macht

Nahansicht eines Männerrückens nach dem Sport, übersät mit 20 programmierten Pickeln (5 große, 4 mittlere, 11 kleine;
weiße Köpfe, glänzende Wölbung, rote Höfe). Oben: „Drück alle Pickel aus!“ mit Leiste und Zähler „0/20“.

- **Tippen** auf kleine/mittlere Pickel: sofortiger Plopp (`pop_small`, mittlere zusätzlich `leak_start`), Spritzer,
  Eiterkleckse auf der Haut, kleine Eiterwurst bei mittleren, Rötung blasst sichtbar ab, offene Pore heilt, Funkeln.
- **Wischen** über mehrere kleine Pickel: Kettenreaktion (Treffer entlang der Fingerspur, der Reihe nach, Töne leicht versetzt).
- **Halten** auf großen Pickeln (~1 s): Haut wölbt sich (gestufte Lupe), zwei Daumenmulden mit Falten schieben zusammen,
  Pickel bläht sich, glänzt und zittert, Ring füllt sich (gold kurz vor Schluss), `press_creak`-Schleife steigt in Pegel
  und Tonhöhe, leichtes Wackeln. Dann großer Pop (`pop_big` + `pop_core` + `splat`), Blitz, Druckwelle, Kamera-Shake nach
  Größe, Vibration, Fontäne aus der Pore („Sprudeln“), Eiterwurst quillt in Schüben und ringelt sich ein, Bläschen,
  `ooze`-Schleife an den Fluss gekoppelt; der Kern fliegt Richtung Kamera und klatscht bei jedem zweiten großen Pickel auf
  die Linse (Tropfen läuft langsam herunter). Zu frühes Loslassen: „Etwas länger!“ – keine Strafe.
- **Combo**: Pops innerhalb von 2,1 s zählen hoch (während des Haltens pausiert die Uhr), Tonhöhe steigt (Sample + Pentatonik-
  Pling), Chip „COMBO x8“, Banner „Combo x3/x5/x8/x12/x15/x20!“, fliegende Punkte (Multiplikator je 5er-Combo).
  Ab **Combo 10** „PLOPP-RAUSCH!“ (Frenzy, 4 s): goldener Glanzrand, Funken bei jedem Pop, schneller Synth-Takt, Punkte ×2.
- **Stimme** `m_*` sparsam: `m_hold` beim ersten und vierten großen Pickel, `m_relief` nach dem zweiten und vierten,
  `m_relax` im Finale.
- **Finale**: „Perfekt! Rücken blitzsauber“ (`ui_perfect`), Reste verschwinden, Glanz-Wisch (`ui_reveal`), Aftershave-Flasche
  (`assets/images/tools/aftershave.png`) fliegt ein und sprüht zweimal Nebel (`spray_mist`), zweimal Klopfen
  (`aftershave_pat`), Prickeln (`fizz`), Haut glänzt; Kamerafahrt zur Totale, **Vorher/Nachher-Regler** (läuft selbst,
  lässt sich ziehen) mit allen Pickeln vom Anfang links und glänzendem Rücken rechts → `wm:cleared` → 2,0 s später
  Endkarte mit Icon, „Halt still!“, Zeile „Rücken nach dem Sport: blitzblank!“, 20/20, Punkte, beste Combo, Satz,
  großer Knopf „Jetzt spielen“, „Nochmal“.
- **Hinweise**: ab 0,7 s ohne Eingabe tippt die Hand auf einen kleinen Pickel („Tippen!“); nach der ersten Berührung und
  2,4 s Pause zeigt sie „Gedrückt halten!“ an einem großen bzw. „Drüberwischen!“.
- **Selbstspiel** nach 5 s ohne Eingabe (sichtbarer Finger: erst zweimal Tippen, dann abwechselnd großer Pickel halten und
  Kette wischen), `?qa=auto` sofort. Selbstspiel bis zur Endkarte ≈ 27–28,5 s (ohne `qa=auto` plus 5 s Wartezeit).
  Eine Berührung übernimmt sofort.

Hoch- und Querformat: drei Pickel-Anordnungen (hoch / fast quadratisch / quer), die Kamera passt die Zone in die Bühne,
die Totale nutzt je Format einen eigenen Ausschnitt. devicePixelRatio ≤ 2, Partikel begrenzt (≤ 150 Tropfen, ≤ 70 Kleckse),
kein getImageData.

## Herkunft (nur Spiel-Assets aus `D:/Claude/dropn match`)

- **Bilder**: `assets/images/figures/man/back_clean.png` (Welt-Koordinaten = dessen Pixel), beim Bauen mit der
  Porenstruktur aus `assets/images/macro/skin_back.png` überzogen (Hochpass, nur auf Haut), WebP 74 (87 KB);
  `assets/images/tools/aftershave.png` (freigestellt, 300 px), `assets/images/ui/icon.png` (160 px).
  Pickel, Eiter, Würste, Spritzer, Linsentropfen, Wölbung, Rötung, Glanz und die Hand (SVG) sind programmiert (Canvas 2D).
- **Klänge** (ElevenLabs, fürs Spiel erzeugt) aus `assets/sounds/`: `pop_small_01–04`, `pop_big_01–03`, `pop_core_01/03`,
  `leak_start_01/02`, `splat_01/02`, `skin_touch_01/04`, `skin_release_01`, `spray_mist_01`, `aftershave_pat_02/04`,
  `fizz_01`, `m_hold_01`, `m_relief_01/02`, `m_relax_01`, `ui_perfect_01`, `ui_record_01`, `ui_reveal_01`, `ui_points_01`,
  `ui_step_done_01`, `ui_tap_01`, `camera_whoosh_01`, Schleifen `ooze_01`, `press_creak_01`, Atmo `amb_bathroom_01` (10 s).
  Beim Bauen auf gleiche gefühlte Lautheit gebracht (RMS-Spitze per ffmpeg `astats`, Ziel je Gruppe, Begrenzer −1 dB),
  MP3 mono 48–64 kbit/s; Mischung im Template (`LEVEL`, Pops am lautesten, Atmo leise), Kompressor auf der Summe.
  Dazu kleine Web-Audio-Akzente (Combo-Pling, Frenzy-Takt, Akkord).

## Bauen und prüfen

```powershell
python playables/src/halt-still-ruecken/build.py                   # Spielprojekt D:/Claude/dropn match (--game ändert es)
node playables/src/halt-still-ruecken/qa.cjs --shots <ordner>       # Selbstspiel in 6 Größen, Bildschirmfotos (--at 3,9,15,24)
node playables/src/halt-still-ruecken/qa.cjs --pointer --shots <ordner>   # echte Touch-Eingaben per CDP
```

Zwischendateien in `playables/src/halt-still-ruecken/.build/` (ignoriert). `qa.cjs` ist eine angepasste Kopie von
`pocket-planet-common/kit-qa.cjs`; die Anzeige stellt außerdem `window.__ppQA` (`state()`, `advance(s)`, `targets()`) bereit,
`kit-qa.cjs` läuft also ebenfalls. Parameter: `?qa=auto`, `?speed=0.5`, `?lang=de|en|es|fr|it|nl|pt` (sonst Gerätesprache,
Englisch als Rückfall), `?muted=1`, `?chrome=0|1`.

Geprüft am 16.12.2026 in headless Edge: Selbstspiel in 360×540, 320×420, 390×844, 510×360, 844×390, 1024×600 (de, dazu
en in 510×360/360×540) – keine JS-Fehler, `wm:ready`, `wm:cleared` genau einmal, Endkarte vollständig im Bild, nichts
ragt heraus. `--pointer` (390×844): Tippen ploppt, Wischen über 3 ploppt 3 (Combo 4), frühes Loslassen ploppt nicht und
zeigt „Etwas länger!“, Halten ploppt, Selbstspiel übernimmt nach 5 s, Regler folgt dem Finger, Endkarten-Knopf sendet
`wm:cta`. Die native Android-WebView und der Klang müssen zusätzlich auf einem Gerät geprüft werden.

## Brücke

Ausgehend: `wm:ready` (`game: "halt-still-ruecken"`, nach dem ersten Bild, spätestens nach 300 ms), `wm:cleared` (einmal,
wenn der Vorher/Nachher-Regler erscheint; `score`, `popped`, `maxCombo`) und `wm:cta` (Store-Ziel
`https://play.google.com/store/apps/details?id=de.patrickuhl.dropandmatch`). Eingehend: `wm:mute` mit `muted`,
`wm:pause`, `wm:resume` (Objekt oder JSON-Text). Ohne Host fällt der Store-Knopf auf `mraid.open`,
`FbPlayableAd.onCTAClick`, `dapi.openStoreUrl` und zuletzt `window.open` zurück. Eingebettet (iframe, Android-WebView,
`ReactNativeWebView`) entfällt der eigene Store-Knopf oben (Block `<!-- wm-embed -->` aus `pocket-planet-common/kit-head.html`).
Nie automatisch zum Store. Ton erst nach der ersten Berührung, Ton-Knopf oben.

## Einbinden

Eintrag für `creatives` in der Werbe-Konfiguration der gewünschten App (Icon liegt unter `images/icons/halt-still.png`):

```json
{
  "id": "halt-still-ruecken-playable",
  "kind": "game",
  "title": { "de": "Halt still!", "en": "Hold Still!" },
  "tagline": {
    "de": "Rücken nach dem Sport: Tippe, wisch und drück 20 Pickel aus – mit Combo und Plopp-Rausch.",
    "en": "Back after the gym: tap, swipe and squeeze 20 pimples – with combos and a pop frenzy."
  },
  "icon": "https://patrickuhl1988.github.io/Werbung/images/icons/halt-still.png",
  "media": {
    "portrait": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/halt-still-ruecken.html" },
    "landscape": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/halt-still-ruecken.html" }
  },
  "target": { "android": "de.patrickuhl.dropandmatch" },
  "status": "live",
  "_note": "unbekannt – noch nicht bewertet"
}
```
