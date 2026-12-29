# Gezinkt – Poker mit Tricks: drei spielbare Anzeigen (27.12.2026)

**Seit 29.12.2026 in allen Configs in Reserve** (USK 16, die Apps sind darunter). `add_to_configs.cjs` würde sie wieder überall eintragen.

Spiel: **Gezinkt** (`com.patrickuhl.luckycatch`, früher Lucky Catch bzw. Plush Parade) – Pokerduell im Märchenwirtshaus.
Der Einsatz ist Kerzenlicht, Karten sind markiert, Tricks sind erlaubt. Symbol: `images/icons/gezinkt.png`.

| Anzeige | Live-Link | Katalog-ID |
|---|---|---|
| Ass im Ärmel | https://patrickuhl1988.github.io/Werbung/playables/gezinkt-aermel.html | `gezinkt-aermel-playable` |
| Gezinkte Karten | https://patrickuhl1988.github.io/Werbung/playables/gezinkt-marken.html | `gezinkt-marken-playable` |
| Falschspieler | https://patrickuhl1988.github.io/Werbung/playables/gezinkt-falschspieler.html | `gezinkt-falschspieler-playable` |

## Ablauf

1. **Ass im Ärmel** – Duell gegen den Fuchs, drei Hände. Das eigene Blatt reicht nie; eine der beiden Handkarten muss gegen
   die Karte im Ärmel getauscht werden (zwei Paare, Flush, Straßenflush gegen ein volles Haus). Falscher Tausch: Licht
   verloren, dieselbe Hand noch einmal. Ist das eigene Licht aus, endet die Anzeige mit der Niederlagen-Endkarte.
2. **Gezinkte Karten** – Duell gegen die Hexe, vier Hände. Asse und Könige sind an der Rückseite zu erkennen, der Spiegel am
   Ring zeigt die zweite Karte. Dann „Mitgehen“ oder „Aussteigen“: leichtes Spiel, Bluff, Falle, alles oder nichts.
3. **Falschspieler** – vier Tische mit zwei bzw. drei Gegnern. Marken merken, das Licht geht aus, danach hat jemand eine
   andere Karte. Antippen = anklagen. Ab Tisch 3 lenkt eine Finte ab, an Tisch 4 ändert sich nur die Farbe. Karten und
   Täter sind jedes Mal zufällig. Drei falsche Anklagen beenden die Runde.

Regeln, Trickwirkungen, Namen und Gesten stammen aus dem Spiel. Für die Kurzfassung angepasst: feste Karten in 1 und 2, alle
fünf Tischkarten liegen sofort, mehr Tauschkarten und Ringblicke als im Spiel, in 3 sind alle Karten markiert.

Bedienung: nur Tippen. Ein Finger zeigt den richtigen Zug (am Anfang sofort, später verzögert); nach 6 bis 10 Sekunden ohne
Eingabe spielt die Anzeige ihn selbst. Hoch- und Querformat, eingebettet ohne eigene Install-Leiste (`wm-embed`).

Sprachen: de, en, es, fr, it, nl, pt (`?lang=`, sonst Gerätesprache, Fallback Englisch). Das Spiel selbst gibt es auf Deutsch
und Englisch. `?muted=1` startet stumm, `?chrome=1` zeigt die volle Fassung, `?qa=auto&speed=3` spielt sich selbst.
Brücke: `wm:ready`, `wm:cleared` (einmal, mit `won` und `hits` bzw. `wrong`), `wm:cta`; eingehend `wm:mute`/`wm:pause`/`wm:resume`.

## Bilder, Klang, Schrift

- Porträts, Titelbild, Wirtshaus, Kartenrückseite, Ring und Ärmel aus dem Spiel, als WebP. Karten und Kerzen werden gezeichnet
  (nach `godot/ui/components/art.gd`).
- Klänge aus dem Spiel (ElevenLabs). Musik: „Just Lute – Medieval Lute Music“ von Paul Winter (Pixabay), 31 Sekunden als
  Schleife. `music_boss.ogg` (Blackwood Outpost) nicht verwenden: Content ID.
- Schriften Fraunces und Outfit (SIL Open Font License, Lizenztexte in `src/gezinkt/assets/`).

## Bauen und prüfen

```
python playables/src/gezinkt/prepare_assets.py "<Pfad>/Mobile Games/Lucky Catch"   # nur bei neuen Spielgrafiken
node playables/src/gezinkt/build.cjs
node --test playables/src/gezinkt/test.cjs
node playables/src/gezinkt/qa.cjs gezinkt-aermel --sizes 390x844,844x390,360x540 [--lang en] [--wrong] [--shots <Ordner>]
```

Geprüft am 27.12.2026:

- `test.cjs`: 11 Tests bestanden (Blattwertung, genau eine richtige Karte je Ärmel-Hand, Mitgehen/Aussteigen stimmt mit den
  Karten überein, Texte vollständig und in den Schriften enthalten).
- `qa.cjs` in Edge mit Touch: alle drei in 390×844, 844×390, 360×540 und 768×1024, richtig und durchgehend falsch gespielt
  (768×1024 nur richtig), alle sieben Sprachen mindestens einmal. Dazu Selbstspiel, Nochmal, Stumm, Pause und Store-Knopf.

Nicht geprüft: Höreindruck und echtes Android-WebView.

## Configs

`node playables/src/gezinkt/add_to_configs.cjs` trägt die IDs (Daten in `creatives.json`) in alle 27 Configs mit spielbaren
Demos ein, bei Kettro und Zip auch unter `rewarded`. Nicht in `lucky-catch-playables-config.json` (eigene App) und nicht in
`claw-machine-heroes-werbe-config.json` (altes Werbemodul). Note: unbekannt – noch nicht bewertet (Feld `_note`).
