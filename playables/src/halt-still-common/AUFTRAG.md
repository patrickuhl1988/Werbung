# Halt still! – spielbare Anzeigen (Runde 1, 16.12.2026) – gemeinsame Regeln

Vier neue spielbare Werbe-Anzeigen (HTML5) für das neue Spiel **„Halt still! Pickel & Pflege“**
(englisch „Hold Still! Pimple & Care ASMR“), Android-Paket `de.patrickuhl.dropandmatch`
(Store: `https://play.google.com/store/apps/details?id=de.patrickuhl.dropandmatch`).
Wunsch des Auftraggebers wörtlich sinngemäß: **„Pickel ausdrücken Deluxe – richtig sprudeln, geiler Sound, Soundeffekte richtig.“**
Es soll sich saftig, befriedigend und hochwertig anfühlen (Genre: Pimple-Popping-ASMR wie „Pimple Popper“, „Pure Pore“).

Repo: `D:/Claude/werbung-halt-still-playables` (Klon von github.com/patrickuhl1988/Werbung, Ausgabe wird per GitHub Pages
unter `https://patrickuhl1988.github.io/Werbung/playables/<id>.html` ausgeliefert).
Spielprojekt (NUR LESEN, nichts ändern): `D:/Claude/dropn match` (Godot). Texte, Kommentare, README auf Deutsch.

## Was es aus dem Spiel gibt (nur diese Quellen für Bild und Ton)
- **Töne** (ElevenLabs, eigens für das Spiel erzeugt, frei verwendbar): `D:/Claude/dropn match/assets/sounds/*.wav|*.ogg`,
  Mix-Hinweise in `D:/Claude/dropn match/data/sounds.json`. Wichtig für Pickel: `pop_small_*`, `pop_big_*`, `pop_core_*`,
  `leak_start_*`, `ooze_*` (Schleife), `press_creak_*` (Schleife, Druck), `splat_*`, `strand_snap_*`, `blackhead_slide_*`,
  `skin_touch_*`, `skin_release_*`, `dab_*`, `fizz_*`, `wipe_pad_*`, `strip_*`, `ui_perfect_*`, `ui_points_*`, `ui_record_*`,
  `ui_reveal_*`, `ui_step_done_*`, Stimmen `m_*` / `f_*` (hold = Luft anhalten, ouch, wince, relief = erleichtertes Ausatmen, relax),
  Atmo `amb_bathroom_01.ogg`. Unter `_reserve/` liegen weitere Varianten. ALLE vorher anhören geht nicht – nutze Dauer/Lautheit
  (ffmpeg `-af ebur128`/`volumedetect`) und die Namen; Pegel sauber angleichen, nichts schrill, Pops dürfen knallen.
- **Bilder** (ChatGPT, für das Spiel erzeugt): `assets/images/macro/skin_{nose,cheek,back,beard}.png` (Haut auf Porenhöhe,
  sehr groß → verkleinern), `assets/images/figures/{man,woman}/*.png` (Gesicht in Ausdrücken clean/wince/relief/eyes_closed,
  Rücken, Körper), `assets/images/tools/*.png` (Werkzeuge, freigestellt), `assets/images/ui/{background_bathroom,icon,logo}.png`.
  Bilder mit Read ansehen, bevor du sie verwendest.
- Pickel, Eiter, Fäden, Mitesser, Spritzer, Haut-Wölbung, Rötung **programmiert** (Canvas/WebGL), nicht als Bild. Gerade das ist
  der Kern: weiche, glänzende, sich wölbende Pickel; Eiter, der in Schüben/Fäden austritt, sich ringelt, Tropfen bildet,
  zäh nachzieht; Kern, der herausploppt; Spritzer, die auf der „Kamera“ landen und langsam herunterlaufen. Realistisch-glänzend,
  aber gemütlich-cartoonig: **kein Blut, keine Wunden, nichts Horror**, nach dem Ausdrücken heilt die Stelle sichtbar (Rötung blasst ab, Glanz).
- Rechtliches: Bilder/Töne sind eigene Spielassets. Keine fremden Assets, keine externen Adressen, keine Webfonts von außen
  (Systemschrift `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` mit kräftigem Gewicht reicht).

## Technik
- Eine Datei `playables/<id>.html`, alles inline (Bilder als WebP-Base64, Töne als MP3/OGG-Base64), **≤ 1 MB** (Ziel ≤ 900 KB).
  Kein fetch, kein localStorage, keine externen URLs außer dem Store-Link.
- Quellen in `playables/src/<id>/` (`build.py` + `template.html` + was du brauchst). `build.py` erzeugt die Ausgabe reproduzierbar
  (ffmpeg liegt im PATH, Python hat Pillow). Bau-Zwischendateien nicht ins Repo, sondern in `playables/src/<id>/.build/` (wird ignoriert,
  lege dort eine `.gitignore` mit `*` an).
- Vorlage für Einbettung und Werbemodul-Brücke: lies `playables/src/pocket-planet-common/kit-head.html` (Block `<!-- wm-embed -->`
  muss 1:1 in den `<head>`, mit `#cta-top` für den eigenen Store-Knopf oben), `kit.js` (Funktionen `send`, `ready`, `cleared`,
  `wm:cta`, `wm:mute`/`wm:pause`/`wm:resume`, Ton erst nach erster Berührung, Ton-Knopf) und `kit.css`. Brücke genau so umsetzen:
  `wm:ready` sobald spielbar, `wm:cleared` genau einmal beim Ziel, Store-Knopf/Endkarte → `wm:cta` (Fallback: Store-Link öffnen).
  Referenz für Machart und Qualität: `playables/pocket-planet-evolution.html` und `playables/src/pocket-planet-evolution/`.
  Den Pocket-Planet-Baukasten NICHT ändern; du darfst Code daraus in dein Template kopieren und anpassen.
- QA-Werkzeug: `playables/src/pocket-planet-common/kit-qa.cjs` (headless Edge) ansehen; es erwartet den Pocket-Planet-Baukasten
  (`window.__ppQA`). Entweder dein Template stellt kompatible Haken bereit, oder du schreibst dir eine eigene Kopie
  `playables/src/<id>/qa.cjs`. Nicht die Datei im common-Ordner ändern.

## Gestaltungsregeln (verbindlich)
1. Erster Frame spielbar, kein Intro, Mechanik in 2 s verstanden. Oben kurzes Ziel („Drück alle Pickel aus! 0/8“).
2. Eine Tutorial-Hand auf der nötigen Aktion ab ~0,7 s ohne Eingabe; verschwindet bei Berührung.
3. Selbstspiel: nach 5 s ohne Eingabe spielt die Anzeige selbst weiter (Finger sichtbar), `?qa=auto` sofort. Selbstspiel bis Endkarte 25–35 s.
4. Sichtbarer Fortschritt (Zähler/Leiste), am Ende großer Belohnungsmoment (Vorher/Nachher, „Perfekt!“), dann `wm:cleared`, 1,5–2,5 s später Endkarte
   mit Icon (`assets/images/ui/icon.png`), Titel „Halt still!“ / „Hold Still!“, Satz, großer Knopf „Jetzt spielen“ / „Play now“.
5. **Juice bei jeder Aktion** – das ist der Auftrag: Haut gibt nach (Verformung/Wölbung unter dem Finger), Druckaufbau mit `press_creak`-Schleife,
   steigende Spannung (Pickel bläht/glänzt, leichtes Zittern), dann Erlösung: Pop-Ton + Spritzer + Kamera-Shake + kurzer Flash, Eiter quillt in Schüben
   (`ooze`-Schleife, Pegel an Fluss gekoppelt), Kern ploppt mit `pop_core`, Stimme der Person (`*_hold` beim Drücken, `*_relief` danach,
   sparsam, nicht bei jedem Pickel). Serien mit steigender Tonhöhe, „Combo!“-Banner, Zahlen fliegen. Haptik: `navigator.vibrate` kurz bei Pops (wenn vorhanden).
6. Kein Fake-Fail, keine Strafe; sanfte Herausforderung („Etwas fester!“, „Langsam …“, „Perfekt!“).
7. Nie automatisch zum Store; CTA nur oben (Store-Knopf, im eingebetteten Modus ausgeblendet) und auf der Endkarte.
8. Hoch- und Querformat: muss in 360×540, 320×420, 390×844, 510×360, 844×390, 1024×600 gut aussehen, nichts abgeschnitten,
   Spielfläche groß. Performance: Mittelklasse-Android (Galaxy A13) – Partikel begrenzen, keine riesigen getImageData pro Frame,
   devicePixelRatio auf max. 2 begrenzen.
9. Sprachen: Deutsch und Englisch (aus `navigator.language` bzw. `?lang=`), weitere optional (es, fr, it, nl, pt).
10. Ton stumm bis zur ersten Berührung (Browser-Regel), dann sofort voller Klang; Ton-Knopf oben; Atmo leise darunter.

## Prüfen (Pflicht)
- Bauen, im headless Edge in allen 6 Größen öffnen: keine JS-Fehler, `wm:ready`, `wm:cleared`, Endkarte im Bild.
- Bildschirmfotos zu mehreren Zeitpunkten (auch mitten im Sprudeln) mit Read ANSEHEN und nachbessern, bis es wirklich gut und
  appetitlich-eklig-befriedigend aussieht. Echte Pointer-Eingaben (Drücken/Halten/Ziehen) per CDP testen, nicht nur Selbstspiel.

## Abgabe
- `playables/src/<id>/…`, `playables/<id>.html`, `playables/<id>-README.md` (kurz: was die Anzeige macht, Herkunft Bild/Ton,
  Bauen/Prüfen, Brücke, Abschnitt „Einbinden“ mit `creatives`-Eintrag: id `<id>-playable`, kind game, title „Halt still!“,
  tagline de/en, icon `https://patrickuhl1988.github.io/Werbung/images/icons/halt-still.png`, media portrait+landscape
  `{type:"playable", src:"https://patrickuhl1988.github.io/Werbung/playables/<id>.html"}`, target android `de.patrickuhl.dropandmatch`,
  status live, `_note`: „unbekannt – noch nicht bewertet“).
- Nur Dateien deiner eigenen `<id>` anlegen/ändern. KEIN git add/commit/push, KEINE Änderung an `config/`, README.md im Wurzelordner,
  anderen Anzeigen oder am Spielprojekt.
- Abschlussbericht (kurz, Stichpunkte): was die Anzeige macht, Größe in KB, QA-Ergebnis je Größe, Pfade zu 2–3 besten Bildschirmfotos, offene Punkte.
