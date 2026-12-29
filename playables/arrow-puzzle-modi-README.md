# Wind Isle: Tap & Reveal – drei Modus-Anzeigen

Live:
- https://patrickuhl1988.github.io/Werbung/playables/arrow-puzzle-reverse.html (72 KB)
- https://patrickuhl1988.github.io/Werbung/playables/arrow-puzzle-homeward.html (374 KB)
- https://patrickuhl1988.github.io/Werbung/playables/arrow-puzzle-xmas-tree.html (74 KB)

Je eine eigenständige HTML-Datei ohne Nachladen oder Tracking, Ton synthetisch, Store-Ziel `app.arrowpuzzle`. Texte in sieben Sprachen (en, de, es, fr, it, pt, nl; Gerätesprache oder `?lang=`, sonst Englisch).

| Anzeige | Inhalt | Regel |
|---|---|---|
| **Rückwärts** (`arrow-puzzle-reverse-playable`) | Die ersten drei Level des Rückwärtsmodus (Plus, Raute, Dreieck, je 5 Plätze), echte Bretter aus `getReverseLevelConfig(1–3)` | Platz antippen → Pfeil fliegt rückwärts auf seiner Bahn herein. Bahn verbaut → Blocker blitzt rot; Zug würde einen Platz abschneiden → abgeschnittene Plätze blitzen rot. Beides kostet ein Herz und wird nicht ausgeführt (wie `lib/arrow/reverse.ts`). Ohne Herzen startet das Level neu. |
| **Heimweg** (`arrow-puzzle-homeward-playable`) | Wetterfahnen-Minispiel ab Stufe 2, Level 1, 2 und 11 (Hecke, Kreuzung, Mühlenflügel) mit Mo und Pip | Linie vom Helden nach Hause ziehen; stehen alle, laufen alle gleich schnell los. Zusammenstoß oder Mühlenflügel = Fehlversuch, Linien bleiben stehen. Simulation 1:1 aus `lib/village/games/homeward.ts`, Bilder aus dem Spiel (Wiese, Hecke, Helden, Häuser). |
| **Tannenbaum** (`arrow-puzzle-xmas-tree-playable`) | Pfeil-Rätsel hinter Türchen 1 des Adventskalenders (60 Pfeile, `adventLevelConfig(1)`) | Normale Regel. Wo ein Pfeil abhebt, gehen bunte Lichter an (Stern gold, Stamm, roter Topf); am Ende leuchtet der ganze Baum, Stern und „Frohe Weihnachten“. |

Die Variante Rückwärts ist in Reserve. Beim Heimweg kann der Finger an einer Hecke zurückfahren und die Linie korrigieren. Nach zwei Fehlversuchen erscheinen die Musterlinien. Nach drei Fehlversuchen oder zehn Sekunden Stillstand läuft die Lösung. Der Tannenbaum wartet 40 Sekunden ohne Eingabe, ab dem 20. Tipp noch 3,5 Sekunden. Beim Fuchs sind es 45 Sekunden und ab dem 22. Tipp 3,5 Sekunden. Ein Tipp auf das Brett beendet das automatische Abräumen. Danach Abspann mit Icon und Store-Knopf; im Abspann öffnet jeder Tipp den Store.

Eingebettet (`<!-- wm-embed -->`, `?chrome=0`) entfällt der eigene Store-Knopf während des Spiels. Ausgehend: `wm:ready`, `wm:cleared` (je Level), `wm:cta`. Eingehend: `wm:mute`, `wm:pause`, `wm:resume`. Ohne Wirt: `mraid.open` / `FbPlayableAd` / `dapi` / Link.

## Bauen

Die optimierten HTML-Dateien im Werbe-Repo enthalten die jüngsten Änderungen an Eingabe, Tipps, Animation und Ton. Vor einer Neugenerierung diese Änderungen mit der externen Quelle abgleichen. Der bisherige Generator kopiert seine Ausgaben über die HTML-Dateien.

Quelle im Spielprojekt (`Arrow P/scripts/playable/modes/`: `kit.js`, `arrows.js`, `reverse.js`, `homeward.js`, `tree.js`, `i18n.cjs`):

```powershell
node scripts/playable/modes/gen-boards.cjs        # Bretter aus dem App-Generator (nur nach Generator-Änderungen)
node scripts/playable/modes/build.cjs --publish   # baut und kopiert nach Werbung/playables/
```

Configs (hier im Repo): `node playables/src/arrow-puzzle-modi/prepare-configs.cjs [--dry-run]`.

## Einbinden

Seit 29.11.2026 direkt hinter `arrow-puzzle-playable` (Fuchs) in allen 22 Configs, die den Fuchs führen; bei Kettro und zip auch in `rewarded`. Nicht in `arrow-puzzle-werbe-config.json` (die App selbst) und `claw-machine-heroes-werbe-config.json` (Werbemodul 1.0.0 ohne Demos).

Der Tannenbaum ist eine Weihnachtsanzeige – nach den Feiertagen aus den Configs nehmen.

Geprüft am 29.11.2026 im eingebauten Browser (375×812, 760×400, `?chrome=0`, de/en/fr): alle Level bis zum Abspann, Fehlzüge mit Herzverlust und Neustart (Rückwärts), Hecken-Sperre, Zusammenstoß mit Unfallmarke, Selbst-Lösung (Heimweg), Lichter und Selbst-Abräumen (Tannenbaum). Keine Konsolenfehler. Die native Android-WebView ist nicht geprüft.
