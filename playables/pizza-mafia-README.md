# Pizza Mafia: Quattro – drei spielbare Anzeigen (24.12.2026)

Spiel: **Pizza Mafia: Quattro** (`com.pizzamafia.famiglia`) – Vier gewinnt, bei dem fertige Reihen kassiert werden:
die Steine verschwinden, der Rest rutscht nach, Ketten erhöhen den Multiplikator. Wer zuerst 16 Punkte hat, gewinnt.

| Anzeige | Datei / Live-Link | Katalog-ID |
|---|---|---|
| Der erste Coup | https://patrickuhl1988.github.io/Werbung/playables/pizza-mafia-coup.html | `pizza-mafia-coup-playable` |
| Tagescoup | https://patrickuhl1988.github.io/Werbung/playables/pizza-mafia-tagescoup.html | `pizza-mafia-tagescoup-playable` |
| Die Donna | https://patrickuhl1988.github.io/Werbung/playables/pizza-mafia-boss.html | `pizza-mafia-boss-playable` |

## Die drei Konzepte

1. **Der erste Coup** – Kernschleife in 20 Sekunden. Küche, Gegner Luigi. Die Hand zeigt auf die goldene Spalte 5:
   ein Stein kassiert eine Diagonale, die nachrutschenden Steine bilden eine zweite Reihe – Kette ×2, +12. Danach
   freies Spiel bis 16 Punkte; wer 6 Sekunden nichts tut, bekommt den nächsten Tipp.
2. **Tagescoup** – Rätsel statt Partie. Drei Stellungen, je ein Stein: Doppel-Coup (+14), Chili-Kette (+20),
   Dreifach-Coup mit Goldstück (+36). Jede Stellung hat genau eine richtige Spalte und kleinere Coups als Köder.
   Falsche Spalte: „Knapp daneben", Stellung zurück, beim zweiten Versuch ein Tipp.
3. **Die Donna** – Roguelite-Tiefe. Boss-Auftritt der Donna Quattro Stagioni mit Regelbruch (5 Punkte Vorsprung,
   kopiert dein Relikt, nie zweimal dieselbe Spalte), Wahl aus drei Relikten (Eröffnungsangebot, Kettenraucher,
   Schiefer Turm), dann Partie in der Villa (9×5) mit Ehrenplätzen und den Spezialsteinen Chili und Goldstück.

Alle drei enden mit einer Endkarte (Sieg- oder Niederlagenbild, Ergebnis, „Jetzt spielen", „Nochmal").

## Grafik, Ton, Sprachen

- Grafik aus dem Spiel (Look „Gelato": cremefarbener Hintergrund, türkises Brett, Figuren, Schrift Fredoka).
  `prepare_assets.py` wandelt sie in WebP um und beschneidet die Schrift.
- 22 Klänge aus dem Spiel (ElevenLabs Sound Effects), als MP3 mono eingebettet, über WebAudio abgespielt.
- Musik: eigene Suno-Stücke aus dem Spiel, je eine rund 30 Sekunden lange Schleife mit Überblendung
  (`music_run`, `music_daily`, `music_boss`), −18 LUFS. Start erst nach dem ersten Tippen; `?muted=1` und der
  Ton-Knopf schalten alles stumm.
- 20 Sprachen wie im Spiel (`?lang=`, sonst Gerätesprache). Texte stammen aus den Sprachdateien des Spiels und den
  Store-Untertiteln; nur „Jetzt spielen", „Spielbare Anzeige" und „Geschafft!" sind eigene Übersetzungen
  (`make_strings.py`).

## Regeln

`engine.js` ist eine JavaScript-Fassung der Spielregeln (`q_rules.gd`, `q_state.gd`, `q_ai.gd`): Reihen finden,
kassieren, nachrutschen, Ketten, Chili, Goldstück, Ehrenplätze, drei Relikte, Regelbruch der Donna. Die Gegner
spielen mit abgeschwächten Profilen, damit die Anzeige meist mit einem Sieg endet.

## Bauen und prüfen

```
python playables/src/pizza-mafia/prepare_assets.py "<Pfad>/Pizza Mafia/pizza-mafia/game"   # nur bei neuen Spielgrafiken
python playables/src/pizza-mafia/make_strings.py "<Pfad>/Pizza Mafia/pizza-mafia"          # nur bei neuen Texten
node playables/src/pizza-mafia/build.cjs
node --test playables/src/pizza-mafia/test.cjs
node playables/src/pizza-mafia/sim.cjs 300
```

`qa-host.html?ad=coup|tagescoup|boss&lang=…` bettet eine Anzeige wie das Werbemodul ein und sammelt die Meldungen.
`?speed=6` beschleunigt die Animationen zum Testen, `?chrome=1` zeigt die Fußzeile auch eingebettet.

## Geprüft (24.12.2026)

- `test.cjs`: 8 Tests bestanden – Regeln, Startstellungen ohne fertige Reihe, Spalte 5 als einziger Coup mit +12,
  je genau eine Lösung pro Tagescoup, kein Sofortsieg und kein Sofort-Coup der Donna, Siegquote mit Tipps.
- `sim.cjs`, 250–300 Partien je Zeile. Wer den Tipps folgt, gewinnt gegen Luigi in 100 %, gegen die Donna in
  90–99 %. Ein Gelegenheitsspieler gewinnt gegen Luigi in 86 %, gegen die Donna in 70–90 % (Kettenraucher 70 %).
- Im Browser (Chromium, 375×812): alle drei bis zur Endkarte gespielt, Fehlversuch im Tagescoup, Niederlage gegen
  die Donna, Reliktwahl, keine Skriptfehler. Querformat 812×375 nur am Startbild der ersten Anzeige angesehen.
- Eingebettet: `wm:ready`, `wm:cleared` und `wm:cta` kommen an, die Fußzeile ist ausgeblendet.
- Boss-Anzeige in allen 20 Sprachen bei 360×640: Auftritt, Reliktwahl und Spielansicht ohne Überlauf.

Nicht geprüft: Höreindruck von Klängen und Musikschleifen, echtes Android-WebView, Coup und Tagescoup in allen
20 Sprachen, Querformat über das Startbild hinaus.

## Configs

Eingetragen in allen 25 Configs mit spielbaren Demos (`add_to_configs.py`, Kettro und Zip auch unter `rewarded`),
nicht in `pizza-mafia-playables-config.json` (eigene App) und nicht in `claw-machine-heroes-werbe-config.json`
(Werbemodul 1.0.0 ohne Demos). Symbol `images/icons/pizza-mafia.png`. Note: unbekannt – noch nicht bewertet.
