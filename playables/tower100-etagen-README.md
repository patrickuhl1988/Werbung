# TOWER 100 – spielbare Anzeigen

Vier eigenständige HTML-Dateien ohne externe Bibliotheken, Nachladen oder Tracking, alle aus einem Baukasten
(`playables/src/tower100-etagen/`). Nur überarbeitete Etagen unter 50. Das Spiel startet sofort, ohne Startknopf:
Die Etagen-Titelkarte blendet sich über dem schon spielbaren Raum aus, und eine Spielhand zeigt die erste Geste.
Bei Polfilter und Beschlagen kehrt die Spielhand nach fünf Sekunden ohne Eingabe zurück.

| Datei | Etage(n) | Was man macht |
|---|---|---|
| [tower100.html](https://patrickuhl1988.github.io/Werbung/playables/tower100.html) | 1 „Gesperrt“, 2 „Kurzschluss“, 3 „Hausmeisterzimmer“ | Fremdes Handy entsperren, Treppenhaus im Dunkeln mit der Handy-Taschenlampe, Hausmeisterzimmer mit UV-Lampe und Tresor |
| [tower100-polfilter.html](https://patrickuhl1988.github.io/Werbung/playables/tower100-polfilter.html) | 38 „Polfilter“ | Brillenglas auf den Monitor legen, durch Ziehen oder in Schritten von 22,5° per Tipp drehen. Die gefundenen Ziffern erscheinen als goldene Merkhilfe am Schloss (4572) |
| [tower100-beschlagen.html](https://patrickuhl1988.github.io/Werbung/playables/tower100-beschlagen.html) | 9 „Beschlagen“ | Heißes Wasser aufdrehen, die Schrift im Dampf lesen (3742). Zahlenräder antippen oder vertikal ziehen |
| [tower100-schraeglage.html](https://patrickuhl1988.github.io/Werbung/playables/tower100-schraeglage.html) | 8 „Schräglage“ | Holzlabyrinth kippen (Finger am Brett oder Handy), danach stillhalten |

## Aussehen wie das Spiel

Oberfläche im Nachtfunk-Design aus `scripts/ui/nachtfunk.gd` und `floor_view.gd`: Kopfzeile „Abschnitt 01 / Etage 01“
mit Logbuch-, Hinweis- und Tonknopf (Symbole aus `assets/ui/icons`), Meldungsleiste mit Sprechblase, Inventar mit
beschrifteten Kacheln (gemalte Item-Bilder aus `assets/items/*.png`), Logbuch und Hinweise als Blatt von unten
(Hinweise in drei Stufen, in der Anzeige kostenlos), „GESCHAFFT!“-Feier mit Strahlen und Funken, danach die
Ergebnis-Karte mit Sternen (Gelöst, Ohne Hinweis, Unter Zielzeit), Zeit und Goldschlüssel. Raumbilder und alle
gemalten Objekte (`assets/props/floor_NN/`) kommen aus dem Spiel, ebenso die weichen Klänge (`assets/sfx/*.ogg`,
als MP3 eingebettet) und die Texte (de/en). Die Hintergrundmusik (seit 08.12.2026, Block `joculus-music` in
`template.html`) ist keine Datei mehr: Eine ruhige 48-s-Schleife in d-Moll (weiche Flächen, Bass, glockenartige
Melodie, kleiner Hall, nahtlos) wird beim ersten Antippen im Browser berechnet und liegt bei ≈ −38 LUFS (`VOL`).

## Bauen und prüfen

Im Werbung-Repo, mit dem Relic-Tower-Projekt (Python mit Pillow und fontTools, ffmpeg):

```powershell
python playables/src/tower100-etagen/build.py --game "..\Relic Tower"
python -m http.server 8106 --bind 127.0.0.1
```

`--ad tower100-polfilter` baut nur eine Anzeige, `--test NN` nur Etage NN als `_test_floor_NN.html` (nicht
einchecken). Wie man eine weitere Etage überträgt: `playables/src/tower100-etagen/PORTIERUNG.md`.
URL-Parameter: `lang=de|en` (sonst Gerätesprache), `muted=1`, `chrome=0|1` wie in `README.md`, `start=2|3` öffnet
in `tower100.html` eine spätere Etage (nur zum Prüfen).

Brücke wie bei den anderen Anzeigen: `wm:ready`, `wm:cleared` (`game: "tower100"`, `level` = Etagennummer,
`moves`), `wm:cta` (Store-Ziel `org.relictower.awakening`); eingehend `wm:mute`, `wm:pause`, `wm:resume`.

## Einbinden

Seit 29.11.2026 laufen alle vier in denselben 22 Configs wie `tower100-playable` (alle Playable-Configs, bei
Kettro auch bei den Belohnungsanzeigen), als `tower100-polfilter-playable`, `tower100-beschlagen-playable` und
`tower100-schraeglage-playable` direkt hinter `tower100-playable`. Nicht in TOWER 100 selbst
(`relic-tower-playables-config.json`, `excludeSelf`). Titel, Symbol, Store-Ziel und Akzentfarbe wie
`tower100-playable`, eigene Tagline je Etage.
