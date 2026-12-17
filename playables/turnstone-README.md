# Turnstone – Reversi – drei spielbare Anzeigen

Live:
- https://patrickuhl1988.github.io/Werbung/playables/turnstone-partie.html
- https://patrickuhl1988.github.io/Werbung/playables/turnstone-kaskade.html
- https://patrickuhl1988.github.io/Werbung/playables/turnstone-reise.html

Store-Ziel: `com.pitbreakers.game` (Turnstone erscheint als Update der bisherigen Pitbreakers-App; bis dieses Update
live ist, zeigt der Store-Link noch den alten Eintrag).

| Datei | Katalog-ID | Inhalt |
|---|---|---|
| `turnstone-partie.html` | `turnstone-partie-playable` | Ganze Partie aus der Grundstellung. Der Spieler ist Schwarz und sofort am Zug, der Computer spielt bewusst leicht (Tiefe 1, wählt zufällig unter Zügen, die höchstens 40 Punkte schlechter sind). |
| `turnstone-kaskade.html` | `turnstone-kaskade-playable` | Drei Kaskaden-Rätsel: „Dreh 8 / 10 / 14 Steine mit einem Zug“. Jede Stellung hat genau einen besten Zug. Falscher Zug: Anzeige „×n – es gehen ×m“, dann wird die Stellung zurückgesetzt. |
| `turnstone-reise.html` | `turnstone-reise-playable` | Bretter-Reise Stufe 51 „Die Sternwarte“ aus `godot/data/journey.json` des Spiels (Löcher, Fels c3, Anker h6/b8). Der Spieler ist Weiß und muss mit mindestens 4 Steinen Vorsprung gewinnen. |

Optik wie im Spiel: Walnussbrett mit der Holzmaserung aus `godot/world/walnut_fibre.png`, Ebenholz- und Perlmuttsteine,
Messing-Einlage, Koordinaten A–H / 1–8, schräge Kamera. Brett und Steine werden per Canvas 2D in Perspektive gezeichnet
(echte Kippbewegung der Steine um die Achse quer zur Fangrichtung, Takt aus `godot/data/feel.json`).
Kaskadenzahl „×n“ ab 3 Steinen, Ecken mit großem Ring. JOCULUS ist unten in den Rahmen eingebrannt.
Tipp zeigt den besten Zug (Suche Tiefe 4, die letzten 12 Felder exakt). Zögert der Spieler, erscheint die Hand nach
2,4 s (erster Zug) bzw. 9–10 s. Endkarte mit Store-Knopf und Neustart. Sprachen: de, en, es, fr, it, nl, pt, ja, ko, zh (vereinfacht), th
(`?lang=`, sonst Gerätesprache, Englisch als Fallback) – alle Sprachen, die eine der anderen HTML5-Anzeigen hat.

Die Regeln sind die des Spiels (`core/rules.gd`), die Engine ist eine eigene kleine JS-Fassung (`src/turnstone/engine.js`),
weil die App-Engine eine native GDExtension ist.

## Ton

16 Effekte aus dem Spiel (`godot/audio/sfx`, ElevenLabs): Setzen, drei Umdreh-Klänge (pentatonisch aufsteigend wie
in `data/audio.json`), Kaskade, Ecke, Ungültig, Tipp, Rücknahme, Passen, Sieg, Niederlage, Remis, UI, Belohnung. MP3 96 kbit/s mono,
−18 LUFS, Pegel aus `audio.json`. Musik: 48-s-Loop (ab 0:08, 2 s überblendet) aus „Smooth Jazz Piano with Upright Bass
Layers and Relaxed Vinyl Ambience“ von Juraganvisi (Turnstone-Radio, Pixabay Content License), −18 LUFS, mit 0,126 abgespielt.
Musik startet nach der ersten Berührung; Ton-Knopf, `?muted=1`, `wm:mute`, `wm:pause`, Seitenwechsel stoppen alles.

## Bauen und prüfen

```powershell
node playables/src/turnstone/build.cjs
node --test playables/src/turnstone/test.cjs
python -m http.server 8131   # dann /playables/src/turnstone/qa-host.html?ad=partie|kaskade|reise&lang=de
```

`test.cjs` prüft Grundstellung, die drei Rätsel (eindeutiger bester Zug 8/10/14), dass Fels und Anker in 30 Zufallspartien
nie umgedreht werden, und dass der Tipp gegen den Anzeigen-Gegner 10/10 Partien und 20/20-mal Stufe 51 mit ≥ 4 gewinnt.
Simulation beim Einstellen: ein Gelegenheitsspieler (nimmt Ecken, meidet X-Felder, sonst einer der drei größten Fänge)
gewinnt die Partie in etwa 70 % und schafft Stufe 51 in gut der Hälfte.

Im Browser geprüft (08.12.2026): alle drei Anzeigen bis zur Endkarte, Fehlversuch im Rätsel, Passen, `wm:ready`/`wm:cleared`
im iframe, eingebettete Fassung ohne eigene Store-Leiste, keine JS-Fehler. Alle 11 Sprachen × 3 Anzeigen bei 320×480,
390×844 und 844×390 ohne Überlauf oder abgeschnittene Zeilen.
Nicht geprüft: native Android-WebView auf einem Gerät, Höreindruck.

Ausgehend: `wm:ready` (`game: "turnstone-reversi"`), `wm:cleared` (Partie: Sieg, Rätsel: alle drei gelöst, Reise: Ziel
erreicht; `level` 1 bzw. 51), `wm:cta` (Store-Ziel `com.pitbreakers.game`). Eingehend: `wm:mute`, `wm:pause`, `wm:resume`.
Ohne Wirt fällt der Store-Knopf auf `mraid.open` / `FbPlayableAd` / `dapi` / Link zurück.

## Einbinden

Seit 08.12.2026 in allen 24 Configs mit spielbaren Demos, jede ID **doppelt** in `selectedIds` (Gewicht 2 = doppelt so
häufig wie eine einfache Anzeige; bei Kettro zusätzlich einfach in `rewarded`), Icon
`images/icons/turnstone.png`. Nicht in `reversi-playables-config.json` (die App selbst) und nicht in
`claw-machine-heroes-werbe-config.json` (feste Auswahl alter Builds). Wind Isle: Tap & Reveal und Claw Machine Heroes sperren ihre
Auswahl im Code (`lockedConfig`): dort erst mit dem nächsten App-Build.
