# Rabauken Open – sechs spielbare Anzeigen

## Dorfkirmes, Feuerwehrhof und Sägewerk

Die drei neuen Demos nutzen die Plätze und Figuren aus Rabauken Open 2.2.0. Jede HTML-Datei bleibt unter 1 MB
und enthält alle Bilder, Schriften und Töne. Die Kurzaufgaben mit Ballons und Zeitbalken sind für die Werbung
entwickelt. Die Aufsprünge auf der Matte, im Wasser und auf den Rollen folgen den Regeln aus dem Spiel.

| Anzeige | Steuerung und Ziel |
|---|---|
| [Ballonblitz](https://patrickuhl1988.github.io/Werbung/playables/rabauken-open-kirmes.html?lang=de) | Tippe mit Timo den goldenen Ballon an oder wische in seine Richtung. Vier Treffer mit sechs Bällen gewinnen die Runde. |
| [Wasserduell](https://patrickuhl1988.github.io/Werbung/playables/rabauken-open-feuerwehr.html?lang=de) | Juna gegen Kasimir ab 15:15. Wische in die freie Ecke oder tippe links oder rechts. Wassertreffer laden die Eilzustellung für den nächsten Schlag auf. Kurze Wischer spielen einen Stopp, lange Topspin, nach unten einen Lob. |
| [Rollentreffer](https://patrickuhl1988.github.io/Werbung/playables/rabauken-open-saegewerk.html?lang=de) | Tippe, sobald der Zeiger im grünen Bereich ist. Brunhild muss mit fünf Bällen dreimal die markierte Rollenbahn treffen. Die Seite wechselt nach jedem Versuch. |

Die erste Berührung aktiviert den Ton. Die Anzeigen nutzen die Schläge, Aufsprünge, Zuschauer und Signale aus
`assets/sfx/`. Die drei zusätzlichen Geräusche stammen aus einer Sound-Aufnahme, zugeschnitten und als
MP3 unter `src/rabauken-open/courts/fx/` abgelegt. Die Musik wird bei Treffern kurz leiser. Das Bauskript
schneidet die Schleifen aus den lokalen Platzstücken und überblendet die Übergänge.

| Platz | Quelle aus `assets/music/` | Musik laut `CREDITS.md` des Spiels |
|---|---|---|
| Dorfkirmes | `dorf.ogg` | Kevin MacLeod, The Britons (Pixabay 127687) |
| Feuerwehrhof | `dach.ogg` | JonasBlakewood, Classic Rock – Classic Rock Music (Pixabay 313995) |
| Sägewerk | `wiese.ogg` | alex-morgan, Stride Piano Rainy Night (Pixabay 568152) |

Die Parameter und Nachrichten des Werbemoduls entsprechen dem ersten Set. Die Varianten heißen `kirmes`,
`feuerwehr` und `saegewerk`. Mit `window.__ro.state()` lassen sich Spielstand, Ziel, Eingabefenster
und Audiostatus prüfen. Die Demo-Hand übernimmt nach 4,5 Sekunden ohne erste Eingabe, später nach 6,5 Sekunden.

```
node playables/src/rabauken-open/courts/build.cjs
node playables/src/rabauken-open/courts/configs.cjs --check
node --test playables/src/rabauken-open/test.cjs playables/src/rabauken-open/courts/test.cjs
```

Zum Bauen gelten dieselben Voraussetzungen wie unten. `RABAUKEN_GAME` muss auf das Projekt mit den acht Plätzen
zeigen. Ohne `--check` ergänzt das Konfigurationsskript die drei neuen IDs einmalig in den gleichen Listen wie
`rabauken-open-match-playable`, auch in den zugehörigen Belohnungslisten.

## Erste drei Anzeigen

Live:
- https://patrickuhl1988.github.io/Werbung/playables/rabauken-open-match.html
- https://patrickuhl1988.github.io/Werbung/playables/rabauken-open-dosen.html
- https://patrickuhl1988.github.io/Werbung/playables/rabauken-open-spezial.html

Store-Ziel `de.lumenfall.app` (Play-Eintrag „Rabauken Open: Arcade-Tennis“, Godot-Projekt `D:\Claude\Down\godot`).
Symbol: `images/icons/rabauken-open.png`. Je eine HTML-Datei ohne Netzwerkzugriffe (0,55–0,72 MB).

| Datei | Ablauf |
|---|---|
| `rabauken-open-match.html` | Dorfplatz, Juna gegen Bäcker Timo, Stand 15:15, ein Spiel. Der Gegner schlägt auf. Erster Ball: Standbild mit Hand und „Wischen = Schlag!“. Danach freies Spiel mit Zeitlupe im Schlagmoment; die Spezialleiste füllt sich, der Stern wird einmal erklärt („Stern tippen = Spezialschlag!“), Eilzustellung. Sieg → Endkarte. |
| `rabauken-open-dosen.html` | Eishalle, Ballmaschine, 6 Dosentürme, 9 Bälle. Wisch Richtung Turm – der Schlag rastet auf den Turm ein, auf den der Wisch zeigt (kurzer Wisch = vordere Reihe, langer = hintere). Alle Türme ab → Endkarte. |
| `rabauken-open-spezial.html` | Auswahl aus Timo (Mehlwolke), Brunhild (Ambossschlag), Kasimir (Schlangenball), dann Kuhwiese gegen Oma Hilde ab 30:30. Die Spezialleiste ist zu jedem Ballwechsel fast voll: ein normaler Schlag, dann Stern → Spezialschlag. |

Regeln, Maße und Figurenwerte liest das Bauskript direkt aus dem Spiel (`scripts/match/sim.gd`, `proj.gd`,
`scripts/data/roster.gd`): Feld 8,2 × 23,8 m, Netz 0,95 m, Schlagtabelle, Schlagfenster, Qualität (schwach/gut/perfekt),
fünf Figuren mit Spezialschlag, fünf Plätze mit Belag. `js/sim.js` ist eine Übertragung der Spiel-Simulation,
`js/art.js` und `js/view.js` die der gezeichneten Figuren und der Platzansicht. Für die Kurzfassung angepasst:
ein Spiel statt Satz, Start bei 15:15 bzw. 30:30, der Gegner schlägt immer auf (sicherer Aufschlag), Lauf-Hilfe ist an,
großzügigeres Schlagfenster, die Spezialleiste lädt schneller, der Gegner nutzt keinen Spezialschlag, der eigene
Spezialschlag bleibt im Feld.

Steuerung: Wischen = Schlag (Richtung = Ziel, Länge = Tiefe; kurzer Wisch = Stopp, Wisch nach unten = Lob,
gebogener Wisch = Topspin), Tippen genügt auch (Schlag in die freie Ecke bzw. auf den angetippten Turm).
Stern unten rechts = Spezialschlag. Laufen übernimmt die Lauf-Hilfe.

Ton: Die Geräusche stammen aus dem Spiel (`assets/sfx/*.ogg`, als Mono-MP3 eingebettet). Die ersten drei Anzeigen
verwenden ihre bisherige Musik aus `js/audio.js` (Disco-Funk, Marimba-Shuffle, Elektro).
Ton startet erst nach der ersten Berührung und stoppt bei Stumm, Pause und verdecktem Tab.

Vorführmodus: Nach 4,5 s ohne Eingabe (später 6,5 s) spielt eine Zeigehand weiter, bis zur Endkarte. Jede Berührung
gibt die Steuerung zurück. Ein passiver Zuschauer sieht so die ganze Anzeige (28–35 s).

Hochformat: Spielfeld mit Fußzeile (Symbol, Titel, Store-Knopf – nur direkt im Browser). Querformat: Fußzeile als
Spalte rechts. Die Kamera passt sich an (flacher Blick bei niedrigen Bildschirmen), keine schwarzen Balken.
Eingebettet (`wm-embed`) entfällt die Fußzeile.

Sprachen: de, en (`?lang=`, sonst Gerätesprache, Fallback Englisch) – wie das Spiel. Weitere Parameter:
`muted=1` startet stumm, `auto=1` startet sofort im Vorführmodus, `end=1` zeigt sofort die Endkarte,
`chrome=0|1` erzwingt die eingebettete bzw. volle Fassung.

Brücke wie bei den übrigen Playables: `wm:ready` (`game: "rabauken-open"`, `variant: match|dosen|spezial`),
`wm:cleared` (einmal beim Sieg), `wm:cta` (`url`); herein `wm:mute` (`muted`), `wm:pause`, `wm:resume`
(als Objekt oder JSON-Text). Ohne Werbemodul: `mraid.open`, `FbPlayableAd.onCTAClick`, `dapi.openStoreUrl`,
sonst `window.open` auf den Play-Eintrag. Prüf-Haken: `window.__ro` (`state()`, `swing(x, y)`, `star()`, `choose(id)`).

## Bauen und prüfen

```
node playables/src/rabauken-open/build.cjs [Pfad zum Spielprojekt]
node --test playables/src/rabauken-open/test.cjs
```

Das Bauskript braucht `ffmpeg` (Bilder → WebP, Geräusche → MP3) und Python mit `fontTools` + `brotli`
(Nunito 900 als WOFF2-Teilschrift). Ohne Pfad gilt die Umgebungsvariable `RABAUKEN_GAME`, sonst `D:/Claude/Down/godot`.
Umgewandelte Dateien landen in einem Zwischenspeicher im Temp-Ordner. Die Einstellungen je Variante
(Gegnerstärke, Startstand, Ballzahl, Musikstück) stehen oben in `build.cjs` unter `VARIANTS`.

Die Tests prüfen: Dateigröße unter 1 MB, keine Netzwerkzugriffe, Brücken-Texte, gleiche Textschlüssel de/en,
Spieldaten aus dem Spiel, und dass die Vorführ-Hand jede Variante mit jeder Figur gewinnt. Im Browser geprüft
(Edge ohne Fenster): Vorführmodus bis zur Endkarte in 320×480, 360×540, 390×844, 740×360, 900×420; mit echten
Wischern bis zum Sieg; Pause, Stumm, Store-Knopf, „Nochmal“.

## Einbinden

```json
{
  "id": "rabauken-open-match-playable",
  "kind": "game",
  "title": { "de": "Rabauken Open: Arcade-Tennis", "en": "Rabauken Open: Arcade Tennis" },
  "icon": "https://patrickuhl1988.github.io/Werbung/images/icons/rabauken-open.png",
  "media": {
    "portrait": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/rabauken-open-match.html" },
    "landscape": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/rabauken-open-match.html" }
  },
  "target": { "android": "de.lumenfall.app" }
}
```

Ebenso `rabauken-open-dosen-playable` und `rabauken-open-spezial-playable`. Eingetragen in allen 25 Configs mit
spielbaren Demos (Kettro und Zip auch `rewarded`), nicht in `lumenfall-werbe-config.json` (eigene App) und nicht
in `claw-machine-heroes-werbe-config.json` (alter Stand).
