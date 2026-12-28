# Turnstone – Reversi

[Partie](https://patrickuhl1988.github.io/Werbung/playables/turnstone-partie.html) · [Kaskade](https://patrickuhl1988.github.io/Werbung/playables/turnstone-kaskade.html) · [Bretter-Reise](https://patrickuhl1988.github.io/Werbung/playables/turnstone-reise.html)

Jede Anzeige besteht aus einer eigenständigen HTML-Datei. Sie lädt beim Spielen nichts nach. Der Store-Knopf verwendet weiterhin das Paket `com.pitbreakers.game`.

| Datei | Katalog-ID | Aufgabe |
|---|---|---|
| `turnstone-partie.html` | `turnstone-partie-playable` | Aus der Grundstellung gegen den Computer spielen. Tonrot beginnt. Der Computer wählt auf Tiefe 1 mit 40 Punkten Spielraum. |
| `turnstone-kaskade.html` | `turnstone-kaskade-playable` | In je einem Zug 8, 10 und 14 Steine drehen. Nach einem Fehlversuch erscheint die erreichte Zahl und die Stellung kehrt zurück. |
| `turnstone-reise.html` | `turnstone-reise-playable` | Als Weiß mit mindestens vier Steinen Vorsprung gewinnen. Stufe 51 „Die Sternwarte“ aus `godot/data/journey.json` hat einen Fels auf c3 und Anker auf h6 und b8. |

## Wald & Ton

Die gemeinsame Vorlage `src/turnstone/template.html` zeichnet das Brett in gerader Draufsicht. Die Farben stammen aus `godot/ui/match_style.gd`. Brett, Steine, Fels, Anker und Zeigehand sind direkt in der Vorlage gezeichnet. Der Hintergrund ist cremefarben, die runden Aussparungen der Reise lassen ihn sichtbar. Das aktuelle App-Symbol stammt aus `store/icon/turnstone-icon-512.png` des Spiels und liegt als `icon.webp` vor. Die Schrift Poppins Bold ist als WOFF2 mit der Lizenz aus `OFL.txt` eingebettet.

Die Brettmitten, Markierungen und Eingaben verwenden dieselben Koordinaten. Bei 390 × 844 ist das Brett 368 Pixel breit, mit acht Feldern zu je 44 Pixeln und zwei Rändern von je acht Pixeln. Auf schmaleren Flächen erhält jeder mögliche Zug einen 44 Pixel breiten und hohen Trefferbereich. Wo sich Bereiche überschneiden, gilt zuerst das angetippte gültige Feld, sonst der nächste gültige Punkt. Im Querformat stehen die Bedienelemente neben dem Brett.

Ein Tipp auf einen hellen Punkt markiert 170 ms lang die betroffenen Steine. Nach dem Setzen klappen sie im Abstand von 75 ms vom gesetzten Stein nach außen. Der Punktestand zählt mit. Ab drei gedrehten Steinen erscheint die laufende Zahl direkt auf dem Stein. Der Lichtring wächst mit der Länge der Reihe.

Die Hand zeigt nach 1,15 Sekunden den ersten Zug. Die erste Berührung blendet sie für die gesamte Anzeige aus. Ohne Eingabe übernimmt die Vorführung nach 5,8 Sekunden. Wer eingreift, hat wieder selbst den Zug, nach 14 Sekunden ohne weitere Eingabe läuft die Vorführung weiter. „Tipp“ markiert den empfohlenen Zug. Der zweite Knopf nimmt in Partie und Reise den letzten eigenen Zug samt Antwort zurück oder startet die Rätsel neu. Von der Endkarte aus lässt sich jede Anzeige neu starten.

Die Spielregeln und der Computergegner liegen unverändert in `src/turnstone/engine.js`. Die Empfehlung sucht vier Züge tief und ab zwölf freien Feldern bis zum Ende mit einem Limit von 120.000 Knoten. Bei den Rätseln zählt der größte Fang.

## Ton und Einbettung

Die Anzeige enthält die 16 bisherigen Effekte aus `godot/audio/sfx` und die 48 Sekunden lange Musikschleife aus „Smooth Jazz Piano with Upright Bass Layers and Relaxed Vinyl Ambience“ von Juraganvisi (Turnstone-Radio, Pixabay Content License). Der Musikbaustein startet in der App nach der Tonfreigabe oder nach einer Sekunde ohne Meldung, im Browser nach der ersten Interaktion.

- `?lang=` unterstützt de, en, es, fr, it, nl, pt, ja, ko, zh und th. Ohne Parameter gilt die Gerätesprache, ersatzweise Englisch.
- `?muted=1` startet stumm. Die Anzeige verarbeitet `wm:mute`, `wm:pause` und `wm:resume`.
- `?chrome=0` blendet die eigene Installationsleiste aus, wie standardmäßig im eingebetteten Fenster. JOCULUS bleibt sichtbar. `?chrome=1` erzwingt die volle Fassung.
- Die Anzeige meldet `wm:ready` mit `game: "turnstone-reversi"`, bei Erfolg `wm:cleared` mit Stufe 1 oder 51 und beim Store-Knopf `wm:cta`. Ohne umgebende App verwendet sie wie bisher `mraid.open`, `FbPlayableAd`, `dapi` oder einen direkten Link.

## Bauen und prüfen

Im Hauptordner ausführen. Die Erstellung bricht bei mehr als 850.000 Bytes je Datei oder bei offenen Platzhaltern ab.

```powershell
node playables/src/turnstone/build.cjs
node --test playables/src/turnstone/test.cjs
python -m http.server 8131 --bind 127.0.0.1
```

[Lokale Probeseite](http://127.0.0.1:8131/playables/src/turnstone/qa-host.html?ad=partie&lang=de) mit `ad=partie`, `ad=kaskade` oder `ad=reise` öffnen. Die Seite protokolliert die Meldungen der Anzeige.

Die acht Tests prüfen die Grundstellung, die drei eindeutigen Rätsellösungen, Fels und Anker, die Zugempfehlung in Partie und Reise, die Feldgrenzen, die elf Sprachfassungen sowie Größe und eingebettete Inhalte.

In Chrome wurden 390 × 844, 360 × 640, 320 × 480 und 844 × 390 geprüft. Für jede Sprache und Variante wurden Start und Endkarte mit und ohne Installationsleiste kontrolliert. Alle drei Anzeigen wurden in allen vier Größen mit simulierten Fingertipps durchgespielt. Zusätzlich geprüft wurden die 64 Felder je Größe, Fehlversuch, Rücknahme, Neustart, Vorführung, Pause, Tonsteuerung und die Meldungen an die App. Ein Test auf einem echten Android-Handy und ein Hörtest stehen aus.

## Bisherige Einbindung

Stand 08.12.2026 waren die drei IDs in den 24 Konfigurationen mit spielbaren Demos doppelt in `selectedIds` gewichtet, bei Kettro zusätzlich einfach in `rewarded`. Das zugehörige Listenbild ist `images/icons/turnstone.png`. Die App selbst und die feste Auswahl älterer Builds sind ausgenommen. Wind Isle und Claw Machine Heroes verwenden eine im App-Code festgelegte Auswahl. Die Neugestaltung ändert keine Konfiguration.
