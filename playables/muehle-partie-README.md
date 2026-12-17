# Mühle Meister – spielbare Anzeige (Variante „Partie“)

Live: https://patrickuhl1988.github.io/Werbung/playables/muehle-partie.html

Dritte Mühle-Demo neben `muehle.html` (Endspiel) und `muehle-meister.html` (Zwickmühle). Hier gibt es keine Rätsel,
sondern eine ganz normale Partie vom leeren Brett: Der Nutzer spielt Weiß, ist sofort am Zug und setzt den ersten
Stein. Klassische Regeln wie in der App (9 Steine, Setzen → Ziehen → Springen ab 3 Steinen, Steine in Mühlen sind
geschützt, verloren hat, wer unter 3 Steine fällt oder nicht mehr ziehen kann). Schwarz ist der Computer: schließt
eigene Mühlen, blockt Drohungen und baut Zweier, übersieht aber absichtlich in 40 % der Züge eine Drohung, damit die
Partie gewinnbar bleibt. Nach 200 Halbzügen endet die Partie unentschieden.

Gleiche Optik, Animationen, Klänge, Brücke und Einbettung (`wm-embed`, `wm-brand`, Hintergrundmusik) wie die
Zwickmühle-Variante. Der Hinweis (Glühbirne, sonst automatisch nach 1,6 s beim ersten Zug und nach 7 s ohne Eingabe)
zeigt den Zug, den die Engine für Weiß empfiehlt. Endkarte je nach Ausgang: Sieg, „Revanche?“ oder Unentschieden,
jeweils mit Store-Knopf und „Neue Partie“.

## Bauen und prüfen

```powershell
node playables/src/muehle-partie/build.cjs playables/muehle-partie.html --app "D:\Mobile Games\mühle claude"
$env:MUEHLE_APP="D:\Mobile Games\mühle claude"; node --test playables/src/muehle-partie/test.cjs
python -m http.server 8108   # dann /playables/src/muehle-partie/qa-host.html?src=../../muehle-partie.html
```

`test.cjs` prüft Nachbarschaft, Mühlen-Linien und Koordinaten gegen die App und simuliert je 200 Partien: alle Züge
legal, jede Partie endet; wer dem Tipp folgt, gewinnt rund 84 %, ein Zufallsspieler praktisch nie.
Im Browser geprüft (29.11.2026): komplette Partie bis zum Sieg, Niederlage, `wm:ready`/`wm:cleared` im iframe,
6 Größen (360×540, 390×844, 320×420, 510×360, 844×390, 1024×600) × 7 Sprachen ohne Überlauf, keine JS-Fehler.

Ausgehend: `wm:ready`, `wm:cleared` (nur bei Sieg, `game: "muehle-meister"`, `level: 1`, `moves`) und `wm:cta`
(Store-Ziel `app.muehle.muehle`). Eingehend: `wm:mute`, `wm:pause`, `wm:resume`.

## Einbinden

Eingetragen seit 29.11.2026 in allen 22 Configs, die `muehle-meister-playable` führen, jeweils direkt dahinter
(Creative + `selectedIds`, bei Kettro auch `rewarded.selectedIds`). Nicht in `muehle-playables-config.json`
(die App selbst). Wind Isle: Tap & Reveal und Claw Machine Heroes sperren ihre Auswahl im Code (`lockedConfig`): dort erst mit
dem nächsten App-Build.
