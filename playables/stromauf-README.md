# Tile Reef – Stromauf Poker: drei spielbare Anzeigen

Live (nach dem Push):
- https://patrickuhl1988.github.io/Werbung/playables/stromauf-volldampf.html
- https://patrickuhl1988.github.io/Werbung/playables/stromauf-werft.html
- https://patrickuhl1988.github.io/Werbung/playables/stromauf-blatt.html

Store-Ziel `de.patrickuhl.tiefseetempel` (Play-Eintrag „Tile Reef – Stromauf Poker“, App-Projekt `D:\Claude\Tiefsee Tempel`,
Godot 4.7.2). Symbol: `images/icons/stromauf.png`. Je eine HTML-Datei ohne Netzwerkzugriffe (580, 809 und 578 KB).

| Datei | Ablauf |
|---|---|
| `stromauf-volldampf.html` | Die Kernregel in drei Flusskurven: zwei Anker liegen aus, fünf Karten kommen dazu. Zwei antippen = mitnehmen als neue Anker, die übrigen drei bilden mit den Ankern das Blatt; „Volldampf“ fährt los. Treibholz 4 → Strudel 7 → Katarakt 12. Der geführte Weg endet mit Drilling, Vierling und Straight Flush; die Reihe „Danach“ zeigt drei der nächsten fünf Karten. |
| `stromauf-werft.html` | Drei Werften: je eins von drei Bauteilen wählen (Zwillingskolben +4, Wechselstrom +2, Admiral +2, später Schwungrad +2 und Bordwerft), es wird an den Dampfer geschraubt, danach zählt das Blatt mit Bonus-Kette. Stromschnelle 7 → Felsenge 12 → Katarakt 16. Jede Wahl kommt durch. |
| `stromauf-blatt.html` | „Welche Karte fehlt?“ Vier Karten liegen, eine von drei vervollständigt das Blatt. Vier Runden (Drilling, Full House, Straight Flush, Royal Flush). Beste Wahl = „Volltreffer!“, sonst Hinweis auf das stärkere Blatt. Gesamtschub ergibt Bronze, Silber oder Gold (50). |

Regeln wie im Spiel (`godot/scripts/voyage.gd`): Schub je Blatt 1/2/4/5/6/7/9/12/16/20 (höchste Karte … Royal Flush), der
Schub muss die Strömung der Kurve erreichen, sonst kostet jede fehlende Einheit eine Rumpfplanke. Bauteil-Boni wie in `_power`.
Für die Kurzfassung angepasst: feste Kartenfolgen statt gemischtem Stapel, drei bzw. vier Kurven, der Rumpf fällt nie unter 1
(die Anzeige endet immer mit der Ankunft).

Bedienung: nur Tippen. Nach 0,7 s zeigt ein Finger den empfohlenen Zug, nach 5 s ohne Eingabe spielt die Anzeige ihn selbst.
Hochformat: Flussszene oben, Kartentisch unten. Querformat: Szene links, Tisch rechts. Eingebettet (`wm-embed`) entfallen
Markenzeile und Store-Knopf oben; die Endkarte mit Store-Knopf bleibt.

Sprachen: de, en, es, fr, it, nl, pt (`?lang=`, sonst Gerätesprache, Fallback Englisch). `?muted=1` startet stumm.
Brücke wie bei den übrigen Playables: `wm:ready`, `wm:cleared` (`game: "stromauf-volldampf"` usw., dazu `best_thrust` bzw. `total`; einmal bei der Ankunft),
`wm:cta`; eingehend `wm:mute`/`wm:pause`/`wm:resume`. Außerhalb unserer Apps fällt der Store-Knopf auf `mraid.open`,
`FbPlayableAd`, `dapi` oder `window.open` zurück.

## Bilder, Klang, Schrift

- Bilder aus dem Spiel (`godot/art/`): Flusshintergrund, Dampfer mit Rad, Rauch und Bugwelle, Bauteile, Werft, App-Symbol;
  als WebP eingebettet. Karten, Hindernisse, Anzeige und Effekte werden auf der Zeichenfläche gezeichnet (Karten nach `card.gd`).
- Musik: „Stride Piano Rainy Night“ von alex-morgan (Pixabay, wie im Spiel), erste 36 s als Schleife, mono 48 kbit/s.
- Effekte: sechs Klänge des Spiels (Karte, Tippen, Fahrt, Anlegen, Sieg, Schaden; ElevenLabs, siehe `tools/audio-stromauf.md`
  im App-Projekt), um 12 dB angehoben. Dazu im Browser erzeugt: Marimba-Töne beim Zählen, Dampfpfeife, Einschlag beim
  Blattnamen, Münzen für Boni, Ratsche beim Einbau, Fanfare.
- Schriften: Fraunces und Outfit (SIL Open Font License, Lizenztexte in `src/stromauf/fonts/`), auf die benötigten Zeichen gekürzt.
- Ton startet erst nach der ersten Berührung. Geprüft ist bisher nur technisch (Audio läuft, alle Klänge dekodiert);
  der Ton muss zusätzlich auf einem echten Gerät abgehört werden.

## Bauen und prüfen

Braucht Node und ffmpeg mit libwebp/libmp3lame. Der Bau liest Bilder und Klänge direkt aus dem App-Projekt:

```powershell
node playables/src/stromauf/build.cjs "D:/Claude/Tiefsee Tempel"
```

Quellen in `playables/src/stromauf/`: `engine.js` (gemeinsam: Szene, Karten, Blattwertung, Zähl-Ablauf, Klang, Brücke),
`ad-volldampf.js`, `ad-werft.js`, `ad-blatt.js`, `shell.html`, `style.css`. Zwischenspeicher: `%TEMP%\stromauf-playable`.
Der Bau bricht über 1000 KB ab.

```powershell
node playables/src/stromauf/qa.cjs stromauf-volldampf --sizes 390x844,844x390,360x540
```

`qa.cjs` tippt in Edge (ohne Fenster) per Touch dorthin, wohin `window.__ppQA.next()` zeigt, und prüft: keine Skriptfehler,
`wm:ready`, `wm:cleared` genau einmal, Endkarte sichtbar und im Bild, Audio läuft, sieben Klänge dekodiert. `--wrong` tippt
absichtlich schwächere Züge, `--lang en`, `--shots <Ordner>` für Bildschirmfotos. `?qa=auto` lässt die Anzeige selbst spielen,
`?speed=3` beschleunigt.

Stand 24.12.2026: alle drei Anzeigen in 390×844, 844×390 und 360×540 bestanden; Selbstlauf in en/fr/pt bei 320×420 und
1024×600 bestanden.

## Configs

`node playables/src/stromauf/add_to_configs.cjs` trägt `stromauf-volldampf-playable`, `stromauf-werft-playable` und
`stromauf-blatt-playable` (Daten in `creatives.json`) in alle 25 Configs mit spielbaren Demos ein, bei Kettro und Zip auch
unter `rewarded`. Nicht in `tiefsee-tempel-playables-config.json` (eigene App) und nicht in
`claw-machine-heroes-werbe-config.json`. Note: unbekannt – noch nicht bewertet (Feld `_note`).
