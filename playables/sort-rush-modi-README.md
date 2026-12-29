# Sort Rush – Modus-Anzeigen (Plüschparade und Farbtürme)

Zwei weitere spielbare Anzeigen für Sort Rush (`com.patrickuhl.sortrush`), zusätzlich zur alten `sort-rush.html`:

| Datei | Modus | Inhalt |
|---|---|---|
| [sort-rush-plueschparade.html](https://patrickuhl1988.github.io/Werbung/playables/sort-rush-plueschparade.html) | Plüschparade | Spielkern von `plush-parade.html` (Sort Rush hat das Spiel 1:1 übernommen). Neu: Endkarte mit Sort-Rush-Symbol und „Plüschparade“, Text „nur einer der Modi in Sort Rush“, Store-Ziel Sort Rush. Sieben Sprachen wie die Vorlage. |
| [sort-rush-farbtuerme.html](https://patrickuhl1988.github.io/Werbung/playables/sort-rush-farbtuerme.html) | Farbtürme | Röhren-Rätsel aus `sort-rush.html` mit hohen Röhren: drei echte Bretter des Modus (Stufe 1, 3 und 6 aus `lib/sortrush/towerLevels.generated.ts`, 8/8/10 Kugeln hoch, je zwei leere Röhren). Ganze Farbketten wandern auf einmal. Die Kugelgröße richtet sich nach der freien Fläche. Deutsch und Englisch. |

Brücke wie bei den anderen Anzeigen: `wm:ready` (`game: "sort-rush-plueschparade"` bzw. `"sort-rush-farbtuerme"`), `wm:cleared`, `wm:cta` (Store-Ziel `com.patrickuhl.sortrush`); eingehend `wm:mute`, `wm:pause`, `wm:resume`.

## Bedienung

Bei Sort Rush und Farbtürme kann man eine Röhre antippen und die zweite auswählen oder direkt zur Zielröhre ziehen. Die grüne Markierung zeigt erlaubte Ziele, ein durchgezogener Rand den Tipp. Der Deckel schützt fertig sortierte Röhren. Der erste Tipp während des Kugelflugs wird für die nächste Auswahl gespeichert. Die Breitensuche für den Tipp fasst Stellungen zusammen, die nur die Reihenfolge der Röhren unterscheidet.

Bei der Plüschparade zeigt die Vorschau, wie viele Plüschis auf den nächsten Haken passen. Die Reserve-Datei bleibt unverändert. Der Build übernimmt die aktuelle Startlogik des Audioplayers aus Sort Rush.

## Bauen

```powershell
python playables/src/sort-rush-modi/build.py --game "D:/Entwicklung/Desktop-Claude/Sort Rush" --icon "D:/gamestudio-wiki/assets/img/games/store-20261111/sort-rush/icon.webp"
```

Das Skript nimmt `sort-rush.html` und `plush-parade.html` als Vorlage und bricht ab, wenn eine zu ersetzende Stelle fehlt. Es legt außerdem `images/icons/sort-rush.png` (256 px, aus dem App-Symbol) an. `--icon` überschreibt `<game>/assets/images/icon.png`; aktuell ist das Store-Symbol vom 11.11.2026 (Röhre mit den zwei Kugel-Figuren). Das alte Symbol (eine Röhre mit vier Kugeln vor Strahlen) nicht mehr verwenden.

Nur Farbtürme (Besitzer 12/2026): Soundeffekte aus `src/sort-rush-modi/farbtuerme-sfx.js` statt der MP3-Schnipsel der App. Die Klänge werden per WebAudio erzeugt und sind auf die Musik gestimmt (D-Dur-Pentatonik). Sie setzen weich ein, laufen durch einen Tiefpass und klingen jedes Mal etwas anders. Die Musik bleibt unverändert. Kugeln ohne weißen Glanzpunkt oben links: Die Verlaufsmitte ist nur eine hellere Tönung der Kugelfarbe. `sort-rush.html` und die Plüschparade sind davon nicht betroffen.

Stand 08.12.2026: Das Spielprojekt (`--game`) liegt nicht auf diesem Rechner. Gebaut wurde mit einem Nachbau von `towerLevels.generated.ts`, der nur die Stufen 1, 3 und 6 aus der vorher gebauten Datei enthält. Die Bretter sind damit unverändert.

Geprüft (Edge, ohne Bildschirm): Farbtürme alle drei Türme per Tipp-Knopf gelöst, 390×760, 360×560 eingebettet, 740×360 quer; Plüschparade mit `?qa=auto` bis zur Endkarte, `wm:cta` mit Sort-Rush-Adresse; keine Konsolenfehler. Auf einem Android-Gerät noch nicht geprüft.

## Einbinden

Seit 29.11.2026 in allen Configs, die schon `plush-parade-playable` führen (22 Dateien, bei `kettro-werbe` auch `rewarded`), dazu `lucky-catch-playables-config.json`. Ids: `sort-rush-plueschparade-playable`, `sort-rush-farbtuerme-playable`. In Sort Rush selbst blendet `excludeSelf` sie aus.
