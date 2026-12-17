# Pocket Planet – Zeichne einen Fluss (spielbare Anzeige)

Live (nach dem Veröffentlichen): https://patrickuhl1988.github.io/Werbung/playables/pocket-planet-fluss.html

Eine eigenständige HTML-Datei (~750 KB), ohne externe Bibliotheken, Nachladen oder Tracking, gebaut mit dem gemeinsamen
Baukasten der Pocket-Planet-Anzeigen (`src/pocket-planet-common/kit.*`). Vorbild sind die Flüsse aus Runde 3 des Spiels
(`scripts/sim/rivers.gd`, „Fluss: Zieh mit dem Finger vom Berg bis zum Meer.“).

Ein trockenes, rissiges Tal von oben: verdorrte Büsche, Steppengras, ein ausgetrockneter See mit durstigen Tieren
(Herdentier, Giraffe, Hirsch, Flamingo – über jedem eine Sprechblase mit Wassertropfen). Oben zwischen Felsen sprudelt
eine Quelle mit kleinem Wasserfall. Der Spieler zieht mit dem Finger einen Flusslauf von der Quelle bis zum See:
Die Linie wird sofort als Rinne gegraben (leises Graben, Erdkrümel), das Wasser folgt mit einer glänzenden, funkelnden
Front, der Fluss wächst in die Breite, helle Strömungsstriche wandern flussabwärts. Entlang des Ufers wird die Erde
feucht und dann grün, Schilf, Grasbüsche, Blühmoos, Beerenbüsche und Laubbäume springen mit steigenden Tönen heraus,
verdorrte Büsche verwandeln sich. Erreicht das Wasser den See, füllt er sich vom Zufluss aus, Seerosen erscheinen
(„Der See ist voll!“), die Tiere laufen ans Ufer, trinken und hüpfen vor Freude.

Felsen liegen genau auf dem geraden Weg. Zieht man hindurch, staut sich das Wasser vor dem Fels zu einer Pfütze, der Fels
wackelt, „Fast!“ – und „Um den Fels herum!“. Man zieht einfach vom Ende der Linie aus weiter, keine Strafe, nichts geht
verloren.

Zweite Stufe: Eine zweite Quelle bricht auf („Eine neue Quelle!“), ein graues, verdorrtes Dorf ruft „Wir brauchen
Wasser!“. Ist es angeschlossen, bekommt es Farbe und wächst („Das Dorf wächst!“: Flussdorf mit Wasserrad, zweite Hütte,
Bewohner). Danach breitet sich das Grün von den Flüssen über das ganze Tal aus, Bäume und Blumen sprießen überall,
ein Regenbogen steht über dem See: „Das Tal ist grün!“, `wm:cleared`, Endkarte mit Vorher/Nachher-Bild des eigenen Tals.
Die Leiste „Grünes Land“ misst den echten Grünanteil (0 % → ~40 % nach zwei Flüssen → 100 %), dazu zwei Zielsymbole
(See, Dorf).

Wer nur zuschaut, sieht trotzdem alles: Nach 0,7 s ohne Eingabe erscheint ein gestrichelter Vorschlagsweg (um die
Felsen herum) mit der Wisch-Hand, die ihn entlangfährt, Start- und Zielpunkt pulsieren. Nach 6 s ohne Eingabe (nach
einem Selbstzug 3,2 s) zeichnet die Anzeige den Weg selbst, die Hand fährt mit. Ablauf ohne Eingabe etwa 30 s, mit
eigenem Zeichnen etwa 15–25 s. Tippt man weit neben das Linienende, zeigt eine Sprechblase „Hier weiterziehen!“.

App: Pocket Planet: Göttersimulator (`de.bridgeroyale.app`).

## Was aus dem Spiel stammt

- **Figuren** aus den Atlanten `assets/props/{plants,animals,buildings}-atlas.png` (knapp beschnitten, WebP):
  `duerrebusch`, `steppengras`, `fels-1`, `fels-2`, `schilf`, `seerosen`, `grasbuesche`, `laubbaum-1`, `laubbaum-2`,
  `fruchtbaum-1`, `bluehmoos`, `beerenbusch`, `farnbusch`, `pusteblumen`; `herdentier`, `giraffe`, `flamingo`, `hirsch`;
  `huette`, `fluss-dorf`, `feld`, `mensch-bewohner-1/-2/-4`. Das verdorrte Dorf ist dieselbe Figur, im Browser entsättigt.
- **Regenbogen** `assets/fx/fx-regenbogen.webp` (schwarzer Grund, additiv gezeichnet), **Geste** `assets/ui/gestures/geste-wischen.webp`,
  App-Symbol `images/icons/pocket-planet.png`, Schrift Nunito (Teilmenge, WOFF2).
- **Gelände** (rissige Erde, Wiese, Schlammschollen, Wasser) wird im Browser gezeichnet, Farben nach dem Fluss-Werkzeug
  (`assets/ui/tools/werkzeug-fluss.webp`) und der Flussfarbe in `scripts/view/round3_view.gd`.
- **Texte** „Fluss ziehen“/„Zeichne einen Fluss“, „Ein neuer Fluss!“, „Grünes Land“ aus `data/i18n/*.tres`; übrige
  Sätze und Niederländisch selbst übersetzt (de, en, es, fr, it, nl, pt).
- **Klänge** aus `assets/audio/sfx` (im Spiel mit ElevenLabs Sound Effects auf bezahltem Plan erzeugt, kommerziell nutzbar;
  `arrow_blocked` aus dem eigenen Wind Isle: Tap & Reveal, CC0-Wasseraufnahme), mit ffmpeg auf Mono-MP3 verkleinert:
  `amb_layer_wellen_loop` (7 s, Ende in den Anfang überblendet → nahtlose Wasser-Schleife, Pegel folgt dem Fließen),
  `amb_layer_voegel_loop` (7 s, nahtlos, Vögel werden mit dem Grün lauter), `land_lower` (auf 0,4 s gekürzt, leises Graben
  beim Zeichnen), `arrow_blocked` (Fels), `life_spark` (Fluss verbunden, Quelle bricht auf), `lifeform_new` (Dorf),
  `goal_done` (See voll, Dorf, Endkarte), `rainbow` (Finale), `ui_tap`; dazu Synthesizer-Töne des Baukastens (steigende
  Pop-Töne für jede Pflanze, Akkorde).
- **Musik**: 34 s aus „Calm Acoustic Guitar“ (JorisVermeer, Pixabay Content License, im Spiel Sender 2 „Grünes Tal“,
  `assets/audio/music/radio_2_gruenes_tal.ogg`, ab 0:04), auf ~ -34 LUFS, mit sich selbst überblendet.

## Bauen und prüfen

```powershell
python playables/src/pocket-planet-fluss/build.py [--game D:/Claude/Bridge]          # → playables/pocket-planet-fluss.html
node playables/src/pocket-planet-common/kit-qa.cjs pocket-planet-fluss --shots <ordner> --sizes 360x540,844x390 --at 1,3,6,10,16,24,34
```

Direkt: `pocket-planet-fluss.html?qa=auto` (sofortiges Selbstspiel), `?speed=0.5` (Zeitlupe), `window.__ppQA.state()`
(Phase, Grünanteil, Punkte je Fluss, Felsstopps), `window.__fluss` (Bildschirmpunkte von Linienende, Felsen, See, Dorf und
Vorschlagsweg – für Tests mit echten Touch-Ereignissen). `lang=de|en|es|fr|it|nl|pt` wählt die Sprache, sonst
Gerätesprache mit Englisch als Fallback; `muted=1` startet stumm. Ton erst nach einer Berührung; Stummschalten,
Seitenwechsel und `wm:pause` stoppen Klänge, Schleifen und Musik.

Hoch- und Querformat haben je eine eigene Aufteilung des Tals (hoch: Quellen oben, See unten, Dorf rechts; quer: Quellen
links, See rechts, Dorf unten in der Mitte). Dreht man das Gerät mitten im Spiel, beginnt das Tal neu.

## Brücke

Ausgehend: `wm:ready` (`game: "pocket-planet-fluss"`), `wm:cleared` (einmal, wenn das ganze Tal grün ist; mit
`level`, `rivers`, `green`, `blocked`) und `wm:cta` (Store-Ziel `de.bridgeroyale.app`). Eingehend: `wm:mute` mit `muted`,
`wm:pause`, `wm:resume`. Android nutzt `ReactNativeWebView.postMessage`. Eingebettet entfallen der Store-Knopf oben und die
Zeile „Spielbare Anzeige“ (`wm-embed`); der JOCULUS-Schriftzug steht unter der Leiste. Kein automatischer Store-Wechsel,
keine Belohnung, kein Fake-Fail (das Selbstspiel zeichnet immer um die Felsen herum).

## Einbinden

Eintrag für `creatives`:

```json
{
  "id": "pocket-planet-fluss-playable",
  "kind": "game",
  "title": { "de": "Pocket Planet", "en": "Pocket Planet" },
  "tagline": { "de": "Zieh einen Fluss durchs trockene Tal und lass alles grün werden – direkt hier.", "en": "Draw a river through the dry valley and watch it all turn green – right here." },
  "icon": "https://patrickuhl1988.github.io/Werbung/images/icons/pocket-planet.png",
  "media": {
    "portrait": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/pocket-planet-fluss.html" },
    "landscape": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/pocket-planet-fluss.html" }
  },
  "target": { "android": "de.bridgeroyale.app" },
  "accent": "#4AAEE0",
  "status": "live",
  "tags": ["playable", "simulation", "puzzle"]
}
```
