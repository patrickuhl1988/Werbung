# TOWER 100 – drei Einzel-Etagen als spielbare Anzeigen

Je eine eigenständige HTML-Datei ohne externe Bibliotheken, Nachladen oder Tracking. Das Spiel startet sofort, ohne Startknopf: Die Etagen-Titelkarte blendet sich über dem schon spielbaren Raum aus, und eine Spielhand zeigt die erste Geste. Wer 7 s nichts tut, sieht sie erneut.

| Datei | Etage | Mechanik | Lösung |
|---|---|---|---|
| [tower100-polfilter.html](https://patrickuhl1988.github.io/Werbung/playables/tower100-polfilter.html) | 38 „Polfilter“ (Labor) | Brillenglas auf den weißen Monitor ziehen und mit einem Finger drehen: je nach Richtung der Riefen erscheint eine Ziffer | 4572 |
| [tower100-seerosen.html](https://patrickuhl1988.github.io/Werbung/playables/tower100-seerosen.html) | 56 „Seerosen“ (Gewächshaus) | Wischen lässt alle Seerosenblätter gleiten, bis sie anstoßen; das Blütenblatt mit dem Frosch muss an den Steg | 9 Züge (L U R U R D L U R) |
| [tower100-schneekugel.html](https://patrickuhl1988.github.io/Werbung/playables/tower100-schneekugel.html) | 93 „Schneekugel“ (Penthouse) | Kugel schnell hin und her ziehen (oder Handy schütteln), dann still halten: der Schnee bleibt auf Glasziffern liegen | 5186 |

Rätsellogik, Texte und Zeichnungen sind aus `scripts/floors/floor_38.gd`, `floor_56.gd` und `floor_93.gd` übertragen. Raumbild, Titel, Hinweise, Abschnittsname, Item-Symbole, Schrift (Nunito, OFL) und App-Symbol liest das Build-Skript aus dem Spiel. Die Klänge sind die weichen Klänge des Spiels (`assets/sfx/*.ogg`), als MP3 eingebettet; die Hintergrundmusik ist derselbe Block wie in den anderen Anzeigen. Bei Seerosen zeigt die Spielhand nach einer Pause den nächsten richtigen Zug (Breitensuche), damit niemand hängen bleibt.

Weggelassen gegenüber dem Spiel: die Sammelspuren anderer Etagen (Phiole, Anhänger, Samentüte) und bei Seerosen das Kippen. Zwei-Finger-Drehen beim Polfilter entfällt; ein Finger im Kreis oder der Griff drehen das Glas.

## Bauen und prüfen

Im Werbung-Repo, mit dem Relic-Tower-Projekt (Python mit Pillow und fontTools, ffmpeg):

```powershell
python playables/src/tower100-etagen/build.py --game "..\Relic Tower"
python -m http.server 8106 --bind 127.0.0.1
```

`--floor 56` baut nur eine Etage. Sprachen wie bei den anderen Anzeigen: `lang=de|en`, sonst die Gerätesprache. `muted=1` startet stumm, `chrome=0|1` wie in `README.md`.

Brücke wie `tower100.html`: `wm:ready`, `wm:cleared` (`game: "tower100"`, `level` = Etagennummer), `wm:cta` (Store-Ziel `org.relictower.awakening`); eingehend `wm:mute`, `wm:pause`, `wm:resume`.

Geprüft im Browser (420×820 und Querformat, Deutsch und Englisch): alle drei Etagen bis zur Ergebnis-Karte gelöst, falscher Code, Rechen-Reset, Spielhand, keine Konsolenfehler. Echtes Schütteln und Ton auf einem Android-Gerät sind noch nicht geprüft.

## Einbinden

Noch in keiner Config eingetragen. Eintrag nach dem Muster von `tower100-playable` (`tower100-README.md`), mit eigener `id` und der jeweiligen `src`.
