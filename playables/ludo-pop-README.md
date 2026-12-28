# Ludo Pop – drei spielbare Anzeigen

| Modus | Spielstart | Farben |
|---|---|---|
| [Klassisch](https://patrickuhl1988.github.io/Werbung/playables/ludo-pop-klassisch.html) | Endspurt mit 40 Feldern und je vier Figuren. Zwei stehen bereits im Ziel. Rot kann beim ersten Wurf mit einer Vier oder Fünf schlagen. | Blau und Creme |
| [Turbo-Hüpfer](https://patrickuhl1988.github.io/Werbung/playables/ludo-pop-turbo.html) | Ganze Partie mit 32 Feldern, zwei Würfeln und je zwei Figuren. Pro Seite steht eine Figur auf dem Brett. | Violett und Flieder |
| [Jahrmarkt](https://patrickuhl1988.github.io/Werbung/playables/ludo-pop-jahrmarkt.html) | Endspurt wie bei Klassisch mit Rutsche, Karussell, Zelt, Ballon und Wirbel. | Türkis und Mint |

Die drei Adressen und das Store-Ziel `com.patrickuhl.poporder` bleiben gleich. Jede HTML-Datei enthält die gesamte Anzeige. Das Bauen prüft eine Obergrenze von 900.000 Bytes je Datei.

## Spielen

Du spielst Rot, der Computer spielt Blau auf der Stufe „Mittel“. Den aktuellen Zug zeigen der goldene Rahmen und der Text an der Würfelschale an. Beide Spielstände stehen in den unteren Brettecken. Die Farben, die Startstellungen, der Zufallswurf, die Regeln und der Gegner aus `engine.js` bleiben erhalten.

- Zum Würfeln auf Würfel, Schale oder Brett tippen. Anschließend eine markierte Figur oder ihr Ziel wählen. Bei nur einem möglichen Zug zieht die Figur selbst.
- Bei Turbo zuerst einen Würfel wählen. Falls die gewählte Figur nur mit dem anderen Würfel ziehen darf, wird dieser verwendet.
- Die Zeigehand erscheint vor dem ersten Wurf. Nach der ersten Berührung bleibt sie bis zum Verlassen der Anzeige aus, auch bei einer neuen Partie.
- Ohne Eingabe beginnt nach fünf Sekunden das automatische Spiel. Nach einer Berührung hat der Spieler bei jeder Entscheidung zehn Sekunden Zeit. Ein Tipp übernimmt wieder die Kontrolle. Pausen halten auch diese Fristen an.
- Der runde Pfeil startet die Partie neu. Die Endkarte zeigt die Siegerfigur, die eigenen Würfe, Rauswürfe und Figuren im Ziel sowie den Store-Knopf und „Neue Partie“.

## Gestaltung und Ton

- `src/ludo-pop/template.html` enthält die Aufteilung, die sieben Sprachen, den Spielablauf, die Flug- und Hüpfeffekte und die Endkarte. Im Querformat stehen Logo und Bedienung neben dem Brett.
- Die Zeichenanweisungen sind zugleich die Grafikquellen. `art/board.js` zeichnet die Platte, Felder, Startplätze, Figuren und Spielstände. `art/dice.js` zeichnet die Schale und Hand und bewegt den Würfel mit sechs Seiten. Beide Dateien liegen unter `src/ludo-pop/`. Der Bau bettet sie direkt ein.
- `build.cjs` definiert die Farben der drei Welten in `MODES`. Figuren mit vier Gesichtern, Würfelseiten, Jahrmarktsymbole, Tasten und Logo stammen aus den Spielgrafiken. Die Schriftarten sind Lilita One und Nunito.
- Die Effekte aus `assets/sfx` werden in der Reihenfolge OGG, MP3, WAV gewählt. Die aktuelle Fassung verwendet die OGG-Dateien aus dem Spiel. Die Musik „Hop FM“ aus der App läuft in einer 32-Sekunden-Schleife. In der App startet sie mit der Tonfreigabe des Wirts oder nach einer halben Sekunde ohne Rückmeldung, im Browser nach der ersten Berührung.

## Bauen und prüfen

Im Werbeordner werden Node.js, ffmpeg mit libmp3lame und Python mit Pillow, fontTools und Brotli benötigt. Der zusätzliche Browsertest benötigt Playwright und Chrome.

```powershell
node playables/src/ludo-pop/build.cjs --app "C:/Users/User/Desktop/Mobile Games/Ludo/game"
node --test playables/src/ludo-pop/test.cjs
node playables/src/ludo-pop/browser-test.cjs --out Pruefung/Nachher
python -m http.server 8123
```

[Lokale Probeseite](http://localhost:8123/playables/src/ludo-pop/qa-host.html?src=../../ludo-pop-turbo.html) nach dem Start des Servers. Mit `window.__lp.state()` lässt sich der Zustand lesen. Für Testläufe beschleunigt `window.__lpSpeed` die Zeit. `window.__lpAuto='hint'` oder `'random'` beantwortet Eingaben sofort.

Der Regeltest prüft die Geometrie, die Startstellungen und 1.800 simulierte Partien. Der Browsertest prüft drei Modi in 390×844, 360×640, 320×480 und 844×390 mit und ohne eigene Installierleiste. Die Startansichten decken alle sieben Sprachen ab. Die deutschen Spieltests prüfen zusätzlich Fingertipps, automatische Züge, Pausieren, Tonsteuerung, Endkarten, Neustart und Nachrichten im eingebetteten Fenster. Externe Anfragen und Fehler in der Konsole lassen den Test fehlschlagen. Ein echtes Android-Gerät und ein Hörtest sind durch diese Prüfungen nicht abgedeckt.

## App-Anbindung

- `?lang=` unterstützt de, en, es, fr, it, nl und pt. Ohne Angabe gilt die Gerätesprache, ersatzweise Englisch. `?muted=1` startet stumm.
- `wm-embed` blendet in der App und im eingebetteten Fenster die eigene Installierleiste aus. `?chrome=0` erzwingt diese Ansicht, `?chrome=1` zeigt die Leiste.
- An die App gehen `wm:ready` mit Spiel und Modus, bei Sieg `wm:cleared` mit Level 1 und Zugzahl sowie beim Store-Knopf `wm:cta`. Die Anzeige empfängt `wm:mute`, `wm:pause` und `wm:resume`. Ohne Wirt verwendet der Knopf je nach Umgebung mraid, FbPlayableAd, dapi oder den Play-Store-Link.

## Einbinden

Seit 08.12.2026 als `ludo-pop-klassisch-playable`, `ludo-pop-turbo-playable`, `ludo-pop-jahrmarkt-playable` in allen
24 Configs mit spielbaren Demos (inkl. Turnstone/Reversi), bei Kettro und Zip auch in `rewarded`. Nicht in
`pop-order-playables-config.json` (das ist die App selbst) und nicht in `claw-machine-heroes-werbe-config.json`
(feste Auswahl alter Builds). Wind Isle: Tap & Reveal und Claw Machine Heroes sperren ihre Auswahl im Code (`lockedConfig`):
dort erst mit dem nächsten App-Build. Das alte Creative `pop-order-playable` (Quiz) bleibt in Reserve; es passt
nach dem Ludo-Pop-Release nicht mehr zum Store-Eintrag und kann dann ganz raus.

**Achtung:** Bis Ludo Pop 3.0.0 im Store ist, führt der Store-Knopf noch zur alten Pop-Order-Fassung.
Zum Pausieren die drei IDs aus `selectedIds` (und `rewarded`) nehmen – die Einträge unter `creatives` bleiben.
