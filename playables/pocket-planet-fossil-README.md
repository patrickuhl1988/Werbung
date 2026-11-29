# Pocket Planet – Fossiliensuche (spielbare Anzeige)

Live (nach dem Veröffentlichen): https://patrickuhl1988.github.io/Werbung/playables/pocket-planet-fossil.html

Eine eigenständige HTML-Datei (~560 KB), ohne externe Bibliotheken, Nachladen oder Tracking. Gespielt wird das
Fossil-Minispiel aus Pocket Planet (`scripts/ui/games/fossil_session.gd`): Eine Steinplatte liegt unter Erde, der
Spieler wischt die Erde mit dem Finger weg (großzügiger Pinsel, Staubkrümel, Pinselklang). Darunter liegen drei Funde –
Fußspur, Farnabdruck und versteinertes Ei. Ist ein Fund zu 60 % frei, springt er mit Glanz und „Fund: …“ heraus und
wandert in die Leiste „Deine Funde“. Nach dem dritten Fund die Pointe: Die drei Funde kreisen über der Platte
(„Wer hat hier gelebt?“), ein Lichtblitz – und im Tierbuch erscheint „Neu im Tierbuch!“ Nr. 23 Langhälse mit der
Bauplan-Karte des Spiels, Lebensraum Land, Nahrung Pflanzen und Mos Notiz „Fußspur, Ei und Farn – hier lebte ein
Langhals!“. Danach die Endkarte. Wo noch etwas liegt, schimmert die Erde sanft golden.

Wer nur zuschaut, sieht trotzdem alles: Ein Pinsel-Finger zeigt die nächste Stelle („Hier glitzert etwas!“), nach 6 s
ohne Eingabe (danach alle 3,5 s) pinselt die Anzeige selbst sichtbar eine Bahn frei. Ablauf ohne Eingabe etwa 25 s,
mit eigenem Wischen meist 15–25 s.

App: Pocket Planet: Göttersimulator (`de.bridgeroyale.app`).

## Was aus dem Spiel stammt

- **Bilder** aus `D:/Claude/Bridge/assets`: `ui/minigames/steinplatte.webp`, `fossil-fussspur/-farnblatt/-ei.webp`,
  `ui/cards/bauplan-urzeit-langhals.webp`, Mo (`ui/mo/mo-froh.webp`), Geste `ui/gestures/geste-pinseln.webp`; Hintergrund
  ist die gebackene Planetenansicht `src/pocket-planet-common/maps/planet-gruen-thumb.png`, abgedunkelt wie
  `dim_background()`; App-Symbol `images/icons/pocket-planet.png`. Schrift Nunito (Teilmenge, WOFF2).
- **Erde** in den beiden Farbtönen aus `fossil_session.gd` (0.46/0.33/0.21 → 0.62/0.47/0.31, 22×22 Flecken), dazu
  Körnung, Steinchen und krümelige Ränder; Pinsel nach `_wipe` (Abtrag je Stempel `(1 - d/R)·0.6 + 0.12`).
- **Tierbuch-Optik** nach `ui/dex_ui.gd` (dunkler Bildschirm `#0E2233`, Holo `#5FE3F2`), Eintrag aus `data/dex.json`.
- **Texte** aus `data/i18n/*.tres` („Eine Fundstelle“, „Wische die Erde mit dem Finger weg.“, „Fund: %s“, Fundnamen,
  „Tierbuch“, „Langhälse“, „Mo notiert“ …); Niederländisch ergänzt. Portugiesisch sagt „samambaia“ statt „feto“.
- **Klänge** aus `assets/audio/sfx` (Mono-MP3): `goal_done` (Fund, wie im Spiel), `card_choose` (Fund landet in der
  Leiste), `life_spark` (Funde kreisen), `lifeform_new` (Tierbuch), `ui_tap` (Kratzen beim Wischen, wie im Spiel),
  `card_appear` (Nochmal); der Pinsel ist ein heller Ausschnitt aus `sandstorm.ogg` als Schleife, laut nur solange Erde fällt.
- **Musik**: 36 s aus „Where a Mythical Creature Lives – Instrumental“ (UniqueCreativeAudio, Pixabay Content License,
  im Spiel Sender 3 „Funkenflug“, `assets/audio/music/radio_3_funkenflug.ogg`, ab 0:15), auf ~ -36 LUFS (ffmpeg loudnorm)
  wie die übrigen Anzeigen, mit sich selbst überblendet.

## Bauen und prüfen

```powershell
python playables/src/pocket-planet-fossil/build.py [--game D:/Claude/Bridge]   # → playables/pocket-planet-fossil.html
node --test playables/src/pocket-planet-fossil/test.cjs                        # mit Spielprojekt auch Abgleich mit fossil_session.gd
```

`playables/src/pocket-planet-fossil/qa-host.html` bettet die Anzeige wie das Werbemodul ein und protokolliert die
Nachrichten (über einen lokalen HTTP-Server öffnen); `?auto=1` spielt sich selbst durch, `?size=740x360` zeigt das
Querformat. Direkt: `pocket-planet-fossil.html?qa=auto` (sofortiges Selbstspiel), `?speed=0.5` (Zeitlupe),
`window.__ppQA.state()` (Zustand). `lang=de|en|es|fr|it|nl|pt` wählt die Sprache, sonst Gerätesprache mit Englisch als
Fallback. `muted=1` startet stumm. Ton erst nach einer Nutzeraktion; Stummschalten, Seitenwechsel und `wm:pause`
stoppen Klänge und Musik.

Ausgehend: `wm:ready` (`game: "pocket-planet-fossil"`, nach dem ersten Bild, spätestens nach 300 ms), `wm:cleared`
(einmal, wenn das Tierbuch aufgeht) und `wm:cta` (Store-Ziel `de.bridgeroyale.app`). Eingehend: `wm:mute` mit
`muted`, `wm:pause`, `wm:resume` (Objekt oder JSON-Text). Android nutzt `ReactNativeWebView.postMessage`. Ohne Host
fällt der Store-Knopf auf `mraid.open`, `FbPlayableAd.onCTAClick`, `dapi.openStoreUrl` und zuletzt `window.open`
zurück. Eingebettet entfallen der Store-Knopf oben und die Zeile „Spielbare Anzeige“ (`wm-embed`); der
JOCULUS-Schriftzug (`wm-brand`) steht unter der Fundleiste. Keine Belohnung, kein Schließen-Countdown, kein Fake-Gewinn.

Geprüft: 6 statische Testgruppen (Größe, keine externen Adressen, Brücke, sieben Sprachen, alle Bilder und Klänge,
Abgleich mit dem Spiel), Headless-Chrome-Ablauf bis Endkarte in 375×812, 320×568 und 740×360, Brücke im QA-Host
(`wm:ready`, `wm:cleared`, `wm:cta`, Pause, Stumm, eingebettete Fassung). Die native Android-WebView muss zusätzlich
auf einem Gerät geprüft werden.

## Eintrag für `creatives`

```json
{
  "id": "pocket-planet-fossil-playable",
  "kind": "game",
  "title": { "de": "Pocket Planet", "en": "Pocket Planet" },
  "tagline": { "de": "Wisch die Erde weg, finde Fossilien und weck ein Urzeittier – direkt hier.", "en": "Brush away the earth, dig up fossils and wake a prehistoric beast – right here." },
  "icon": "https://patrickuhl1988.github.io/Werbung/images/icons/pocket-planet.png",
  "media": {
    "portrait": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/pocket-planet-fossil.html" },
    "landscape": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/pocket-planet-fossil.html" }
  },
  "target": { "android": "de.bridgeroyale.app" },
  "accent": "#F5C657",
  "status": "live",
  "tags": ["playable", "simulation"]
}
```
