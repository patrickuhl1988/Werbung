# Pablo: Beat Runner – zwei spielbare Anzeigen

Live (nach dem Push):
- https://patrickuhl1988.github.io/Werbung/playables/pablo-strand.html
- https://patrickuhl1988.github.io/Werbung/playables/pablo-welttournee.html

Store-Ziel `de.patrickuhl.feierabendrush` (Play-Eintrag „Pablo: Beat Runner“, App-Projekt `C:\Users\User\Desktop\Mobile Games\2d Runner`).
Symbol: `images/icons/pablo-beat-runner.png`. Je eine HTML-Datei ohne Netzwerkzugriffe (1,3 bzw. 1,5 MB).

| Datei | Ablauf |
|---|---|
| `pablo-strand.html` | Strandpromenade, 305 m. Geführt (Zeitlupe bis Stillstand, Hinweis + Hand): Springen über den Liegestuhl, Doppelsprung über das hohe Hindernis, Rutschen unter dem hängenden Netz. Danach freier Lauf mit Abgrund, Magnet, „PABLO“ aus Noten, Herz, Welle, Kombis; Bass-Drop; Ziel-Bühne mit Tanz und Konfetti. |
| `pablo-welttournee.html` | Strandpromenade → Neon-Nachtmarkt → Mondstation (je ~13 s, Tempo steigt pro Welt). Nach jeder Welt Bühne mit Remix-Karte (Dreifachsprung, Notenregen, Bass-Boost – wirken sofort im Lauf), Bass-Schild im Nachtmarkt, Bass-Drop, Finale auf der Mondstation. |

Regeln wie im Spiel (`src/game/config.ts`, `core.ts`): Schwerkraft 62, Sprung 17,5, Luftsprung 16, Schnellfall −28,
Kamera 8 m hoch mit Boden bei 76 %, Trefferzonen der Hindernisse aus `artBoxes.ts` (low/high/tall/air), Noten in
vier Farben (Wert 1/2/5/10), Magnet-Radius 6 m, Drop: 1,3-faches Tempo, unverwundbar, nur Noten. Für die Kurzfassung
angepasst: Kühlung sinkt 2,3/s (Strand) bzw. 1,9/s (Tournee), Treffer −16, Eis +12 (groß +28) etwa alle 6,5 s,
Drop nach 220/240 Notenwert, Abgrund = Rettungsblase (−22 statt Lauf-Ende). Verloren ist nur bei leerer Kühlung.
Bot-Probe: fehlerfreies Spiel endet mit 70–90 % Kühlung, bei 25 % verpassten Aktionen knapp im Ziel, bei 40 % meist „Zu heiß!“.

Steuerung: Tippen = Springen (nochmal in der Luft = Doppelsprung), nach unten wischen = Rutschen (in der Luft
Schnellfall), dazu die beiden Spielknöpfe unten links/rechts; Leertaste/Pfeil hoch und Pfeil runter am Rechner.
Während des Rutsch-Hinweises löst jede Berührung Rutschen aus.

Hochformat: Spielfeld oben, Knöpfe auf der Erdfläche darunter, Fußzeile mit Store-Knopf (nur direkt im Browser).
Querformat: Fußzeile als Spalte rechts. Eingebettet (`wm-embed`) entfällt die Fußzeile.

Sprachen: de, en, es, fr, it (`?lang=`, sonst Gerätesprache, Fallback Englisch). `muted=1` startet stumm.
Brücke wie bei den übrigen Playables: `wm:ready`, `wm:cleared` (`game: "pablo-beat-runner"`, `variant`, `level` =
Zahl der Welten, `moves` = Sprünge; einmal beim Erreichen der Ziel-Bühne), `wm:cta`; eingehend `wm:mute`/`wm:pause`/
`wm:resume`. Außerhalb unserer Apps fällt der Store-Knopf auf `mraid.open`, `FbPlayableAd`, `dapi` oder `window.open` zurück.

Bauen (liest Bilder, Trefferzonen und Klänge direkt aus dem App-Projekt, braucht ffmpeg mit libwebp/libmp3lame):

```powershell
node playables/src/pablo/build.cjs "C:/Users/User/Desktop/Mobile Games/2d Runner"
```

Bilder werden auf halbe Auflösung (128 px/m) als WebP eingebettet, Musik = erste 42 s von `music.m4a` (48 kbit/s).
Zwischenspeicher: `%TEMP%\pablo-playable`. Für Tests stellt die Anzeige `window.__pablo` (Zustand, `jump`, `slide`, `step`) bereit.
