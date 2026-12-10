# Pocket Planet „Evolution“ – spielbare Anzeige

Live (nach dem Push): https://patrickuhl1988.github.io/Werbung/playables/pocket-planet-evolution.html

Eine eigenständige HTML-Datei (~800 KB), ohne externe Bibliotheken, Nachladen oder Tracking. Entscheidungs-Mechanik
(laut Recherche 2025/26 die stärkste Playable-Form) mit Vorher→Nachher-Bogen: Eine Mikrobe schwimmt in einer
Wasserblase. Unten liegen zwei Bauplan-Karten des Spiels, der Spieler tippt eine an. Die Karte fliegt ins Wesen, es lädt
sich weiß auf, Lichtfunken wirbeln hinein, dann Blitz, kleines Beben, Konfetti, Banner „EVOLUTION!“ mit dem Artnamen –
und das neue Wesen springt heraus. Fünf Stufen, beide Wege führen weiter (keine falschen Antworten, kindgerecht):

1. Fische **oder** Quallen
2. Amphibien **oder** Schildkröten – das Wasser weicht, eine grüne Insel mit Palmen hebt sich
3. Raubechsen **oder** Langhälse
4. Großaffen **oder** Baumaffen
5. Feuerhüter **oder** Neandertaler

Danach entsteht ein Dorf: die Dorfmenschen erscheinen, Hütten, Feld, Dorfhaus und Baum poppen nacheinander auf,
„Ein Dorf entsteht!“, `wm:cleared`, und die Endkarte zeigt den gewählten Weg von der Mikrobe bis zum Dorf
(„Von der Mikrobe bis zum Dorf.“, „Pocket Planet kostenlos spielen“, „Nochmal“). Oben füllt sich die Leiste
„Evolution 0/5“ mit den gewählten Wesen, Mo kommentiert jede Stufe („Es schwimmt!“, „Ab an Land!“, „Riesig!“ …), der
unscharfe Hintergrund wechselt zur Landschaft der gewählten Karte.

Wer nur zuschaut, sieht trotzdem alles: Ab 0,7 s tippt die Hand auf die linke Karte (beide Karten leuchten), nach 6 s
ohne Eingabe (danach alle 3,2 s) wählt die Anzeige selbst, abwechselnd links und rechts. Selbstspiel bis zur
Endkarte ≈ 23 s, beim Spielen 15–25 s.

## Herkunft

- **Bilder** aus dem Spiel: Bauplan-Karten `assets/ui/cards/bauplan-{fisch,qualle,amphibie,schildkroete,urzeit-raubechse,
  urzeit-langhals,affe-gross,affe-baum,feuerhueter,neandertaler,dorfmensch}.webp`, Figuren aus dem Tier-, Pflanzen- und
  Gebäudeatlas (`assets/props/*-atlas.png`, z. B. `mikrobe`, `fisch-sprung`, `urzeit-raubechse`, `dorfmensch-gruppe`,
  `huette`, `dorfhaus`, `palme-1`, `kelp`), Mo (`mo-staunend`, `mo-froh`), Tipp-Geste, Schrift Nunito (Teilmenge, WOFF2),
  App-Symbol aus `images/icons/pocket-planet.png`.
- **Namen** wie in `data/species.json` und `data/i18n/*.tres`; Niederländisch und „Baumaffen“ selbst übersetzt.
- **Klänge** des Spiels (`card_appear`, `card_choose`, `life_spark`, `lifeform_new`, `epoch_complete`, `goal_done`, `ui_tap`,
  MP3 mono 56 kbit/s) plus kleine Web-Audio-Akzente aus dem Baukasten (Aufladen, Wumms, Akkord in D-Dur-Pentatonik).
- **Musik**: 34-s-Schleife aus „The Britons“ von Kevin MacLeod (Pixabay Content License, im Spiel Radiosender 4
  „Lagerfeuer & Türme“, `assets/audio/music/QUELLEN.md`), auf −34 LUFS, mit sich selbst überblendet.

## Bauen und prüfen

```powershell
python playables/src/pocket-planet-evolution/build.py            # Spielprojekt D:/Claude/Bridge (--game ändert es)
node playables/src/pocket-planet-common/kit-qa.cjs pocket-planet-evolution --shots <ordner> --sizes 360x540,844x390
```

Gemeinsamer Baukasten der Runde 2: `playables/src/pocket-planet-common/kit.{py,js,css}`, `kit-head.html` (Brücke, Ton,
Hand, Banner, Partikel, Endkarte, JOCULUS) und `kit-qa.cjs` (headless Edge: Selbstspiel, Bildschirmfotos, prüft
JS-Fehler, `wm:ready`, `wm:cleared`, Endkarte im Bild, nichts ragt heraus). Direkt: `?qa=auto` (spielt sofort selbst),
`?speed=0.5`, `window.__ppQA.state()` / `advance(s)`. `lang=de|en|es|fr|it|nl|pt`, sonst Gerätesprache mit Englisch als
Fallback. `muted=1` startet stumm. Ton erst nach einer Berührung; Stummschalten, Seitenwechsel und `wm:pause` stoppen
Klänge und Musik.

Geprüft am 09.12.2026 mit `kit-qa.cjs` (Selbstspiel bis zur Endkarte, keine JS-Fehler, Endkarte vollständig sichtbar) in
360×540, 320×420, 390×844, 510×360, 844×390 und 1024×600. Die native Android-WebView muss zusätzlich auf einem Gerät geprüft werden.

Ausgehend: `wm:ready` (`game: "pocket-planet-evolution"`, nach dem ersten Bild, spätestens nach 300 ms), `wm:cleared`
(einmal, wenn das Dorf steht; `choices: 5`, `path`) und `wm:cta` (Store-Ziel `de.bridgeroyale.app`). Eingehend:
`wm:mute` mit `muted`, `wm:pause`, `wm:resume` (Objekt oder JSON-Text). Ohne Host fällt der Store-Knopf auf
`mraid.open`, `FbPlayableAd.onCTAClick`, `dapi.openStoreUrl` und zuletzt `window.open` zurück. Eingebettet entfallen
der „Spielen“-Knopf oben und die Anzeigezeile (`wm-embed`); der JOCULUS-Schriftzug (`wm-brand`) steht unten mittig.

## Einbinden

```json
{
  "id": "pocket-planet-evolution-playable",
  "kind": "game",
  "title": { "de": "Pocket Planet", "en": "Pocket Planet" },
  "tagline": { "de": "Fisch oder Qualle, Dino oder Langhals: Lenke die Evolution bis zum ersten Dorf – direkt hier.", "en": "Fish or jellyfish, raptor or long-neck: guide evolution all the way to the first village – right here." },
  "icon": "https://patrickuhl1988.github.io/Werbung/images/icons/pocket-planet.png",
  "media": {
    "portrait": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/pocket-planet-evolution.html" },
    "landscape": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/pocket-planet-evolution.html" }
  },
  "target": { "android": "de.bridgeroyale.app" },
  "accent": "#f5c657",
  "status": "live",
  "tags": ["playable", "simulation"]
}
```

Nicht in `pocket-planet-playables-config.json` eintragen (das ist die App selbst). Playables nie über jsDelivr oder
raw.githubusercontent.com laden (liefern `text/plain`).
