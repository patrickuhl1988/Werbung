# Das Fundbüro von Bellmoor (Bellmoor Lost & Found) – spielbare Anzeige

Live (nach dem Hochladen): https://patrickuhl1988.github.io/Werbung/playables/bellmoor.html

Eine eigenständige HTML-Datei (~880 KB), ohne externe Bibliotheken, Nachladen oder Tracking. Gespielt wird eine
Suchrunde in der **Hafenkneipe**, so wie sie im Spiel aussieht und sich anfühlt: Sechs Fundstücke liegen an ihren
Verstecken aus dem Spiel – das *Logbuch des Leuchtturms* (Story-Fund, goldene Karte), *Flaschenpost*,
*Glas-Fischerkugel*, *Taschenkompass*, *Fischerhut* und *Kapitänsmütze*. Vier Fundkarten liegen in der Ablage,
die übrigen rücken nach. Antippen findet, Ziehen verschiebt die Szene, zwei Finger oder das Mausrad zoomen.
Nach sechs Funden „Szene geschafft!“ und die Endkarte mit Ivy und Pip. Ablauf etwa 25–30 s.

Wer nur zuschaut, sieht trotzdem alles: Nach 5 s ohne Eingabe tippt die Anzeige auf Kater Pip, seine Pfotenspur
führt zum nächsten Fund, ein Finger zeigt darauf, und gut 2 s später wird er gefunden; danach alle ~4,5 s.
Jede Berührung übernimmt sofort. Pip lässt sich jederzeit antippen.

App: Das Fundbüro von Bellmoor (`de.jokerstudios.neonricochet3d`).

## Was aus dem Spiel stammt

- **Kulisse und Verstecke:** `assets/locations/hafenkneipe/plate.webp` mit Position, Größe (`s` × Bildbreite),
  Drehung, Stauchung und Tönung aus `data/spots/hafenkneipe.json`, gesetzt wie `place_items` in
  `scripts/screens/search_screen.gd`. Treffertest wie `pick()`: Alpha-Maske (0,25) mit Toleranzring
  (`TAP_TOLERANCE`), hohle Dinge zählen auch in der Mitte.
- **Regeln:** fünf Fehlversuche (`MAX_MISTAKES`), vier Fundkarten (`TICKETS`), Funkenkette bei gleicher Farbe
  hintereinander (×1 / ×1,5 / ×2 / ×2,5 / ×3 wie `chain_mult`), Dank 10 je Fund, 50 für den Story-Fund (`find_value`).
- **Rückmeldungen:** Tipp-Ring, Funkenregen, goldene Ringe, „+N“, Fundmeldung „GEFUNDEN ✓ · Name · +N Dank“,
  Kartenflug zur Fundkarte, roter „GEFUNDEN“-Stempel, Karte schrumpft weg und die nächste erscheint an derselben
  Stelle (`find`, `show_find_reward`, `retire_ticket`), Goldlinie der Funkenkette, Fehlversuch mit Rosa-Ring und
  „Noch n Versuche“, Pfeile am Rand zu Zielen außerhalb des Blicks (`EdgeHints`), Staubflocken im Lampenlicht
  (`add_motes`), Pips Pfotenspur (`paw_trail`), „Szene geschafft!“ (`scene_complete`). Nach fünf Fehlversuchen:
  „Fünf Fehlversuche“, die übrigen Funde werden mit Ring und Namen gezeigt (`reveal_missed`), dann „Weiter“.
- **HUD** in Farben, Maßen und Schriften des Spiels (`scripts/ui/ui.gd`; Fraunces und Nunito, OFL, auf die
  benötigten Zeichen gekürzt): Ort, „Haltestelle 1/4 · Funde n/6“, Dank-Herz, fünf Versuchspunkte, Funkenkette.
  Alle Maße sind die des Spiels (1080 px breit) und skalieren mit der Anzeige.
- **Texte:** Ort, Fundnamen, Farben und HUD-Texte aus `data/world.json`, `data/objects.json` und `data/en.json`;
  Store-Name aus `Play Store/listing-master-fundbuero.json`.
- **Klänge:** 15 Aufnahmen des Spiels mit den Pegeln aus dem Code, die Kneipen-Atmosphäre (`amb_pub`, 10 s) und
  22 s des Radiosenders „Klavier am Hafen“ (`radio_2`, Pixabay, ohne Content ID) auf ~ −36 LUFS wie die übrigen Anzeigen.
- **Bilder:** Kater Pip (`pip_sit`), Ivy (`ivy_happy`), Pfote, Dank-Herz und das Store-Symbol mit Ivy und Pip.

## Was vereinfacht ist

- **Fundstücke größer als im Spiel** (Review 27.12.2026): Auf dem Handy waren sie viel zu klein. Größe und Platz stehen in der
  Tabelle `PLACE` in `template.html` und überschreiben beim Start die Spieldaten; `DATA` selbst bleibt wie im Spiel.
- Eine feste Szene mit sechs Funden (im Spiel 10–12, Orte und Verstecke gemischt). Keine Kuriositäten, Aufträge,
  Silhouetten- oder Beschreibungsrunden, kein Öl, keine Echo-Funken oder Saisonfunde; Pip hilft unbegrenzt.
- Die Kulisse startet näher herangezoomt (Bereich mit allen Verstecken füllt den Blick); im Spiel zeigt die
  Grundansicht die ganze Kulisse. „Ganze Szene“ setzt auf diese Startansicht zurück.
- Keine Saison-Tönung und kein Laubfall. Deutsch und Englisch (wie das Spiel), sonst Englisch.

## Bauen und prüfen

Im Werbung-Repo, mit dem Spielprojekt auf der Platte (ffmpeg im PATH, Python mit fontTools und brotli):

```powershell
node playables/src/bellmoor/build.cjs "D:/Claude/Fundbuero Bellmoor"
$env:BM_GAME = "D:/Claude/Fundbuero Bellmoor"; node --test playables/src/bellmoor/test.cjs
python -m http.server 8131 --bind 127.0.0.1
```

Das Bauskript schreibt auch `images/icons/bellmoor.png` (256 px). Dann `http://localhost:8131/playables/bellmoor.html`
oder der Testwirt `http://localhost:8131/playables/src/bellmoor/qa-host.html?sizes=360x540,320x480,390x844,740x360&lang=de`
(bettet die Anzeige wie die App per iframe ein, zeigt die Brücken-Nachrichten, Knöpfe für `wm:mute`/`pause`/`resume`).
`lang=de|en` wählt die Sprache, sonst die Gerätesprache mit Englisch als Rückfall. `muted=1` startet stumm. Nur zum
Prüfen: `auto=1` lässt Pip sofort selbst suchen, `end=1` zeigt die Endkarte, `window.__bmQA.state()` den Zustand.
Ton läuft erst nach einer Nutzeraktion; Stummschalten, Seitenwechsel und Pause stoppen Klänge, Musik und Atmosphäre,
Pause hält auch Animationen und den Selbstlauf an.

Ausgehend: `wm:ready` (`game: "bellmoor"`, nach Schriften und erstem Bild, spätestens nach 300 ms), `wm:cleared`
(`level: 1`, einmal nach dem sechsten Fund, mit `finds`, `dank`, `moves` = Tipps) und `wm:cta` (Store-Ziel
`de.jokerstudios.neonricochet3d`). Eingehend vom Parent: `wm:mute` mit `muted`, `wm:pause`, `wm:resume` (Objekt oder
JSON-Text). Android nutzt dieselbe `ReactNativeWebView.postMessage`-Brücke wie die anderen Anzeigen. Ohne Wirt fällt
der Store-Knopf auf `mraid.open`, `FbPlayableAd.onCTAClick` bzw. `dapi.openStoreUrl` zurück. Eingebettet entfällt die
eigene Install-Leiste (`wm-embed`); der JOCULUS-Schriftzug (`wm-brand`) ist ein Messingschild unten links in der Szene.
Die Anzeige vergibt keine Belohnung und setzt keinen Schließen-Countdown. Die Knöpfe sagen „Jetzt spielen“.

Geprüft (26.11.2026, Edge ohne Fenster und eingebauter Browser): ganzer Selbstlauf bis `wm:cleared` und Endkarte in
~27 s, Hochformat 320×480, 360×540, 375×700, 390×844 und 390×760, Querformat 740×360 und 900×420, Deutsch und
Englisch; echte Treffer und Fehlversuche per Maus, fünf Fehlversuche mit Aufdecken und Endkarte, „Noch einmal suchen“,
`wm:pause`/`wm:resume` (Uhr und Selbstlauf stehen), alle Klänge dekodieren; `test.cjs` prüft Regeln gegen
`night_run.gd`/`search_screen.gd`, Verstecke und Namen gegen die Spieldaten und die gebaute Datei. Nicht geprüft:
echtes Handy, die native Android-WebView, Pinch-Zoom mit zwei Fingern, der Ton nach Gehör.

## Einbinden

Seit 29.11.2026 aktiv (`bellmoor-playable`, zufällig gleichverteilt mit den anderen Demos, jeweils hinten angehängt)
in allen 22 Configs mit spielbaren Demos: `arrow-puzzle-werbe`, `calm-arrow-puzzle-playables`,
`claw-machine-heroes-playables`, `dame-playables`, `drop-match-playables`, `feierabend-rush-playables`,
`fundfieber-playables`, `kettro-werbe` (auch `rewarded`), `koeniginnen-playables`, `lucky-catch-playables`,
`lumenfall-werbe`, `muehle-playables`, `neon-ricochet-playables`, `pocket-planet-playables`, `pop-order-playables`,
`quiznova-playables`, `relic-tower-playables`, `sonaris-playables`, `sort-rush-playables`, `tiefsee-tempel-playables`,
`wuerfel-dungeon-werbe` und `zip-werbe` (nur `config`; die Belohnungsliste dort bleibt bei Wind Isle: Tap & Reveal).

Nicht eingetragen: `bellmoor-playables-config.json` (das ist die App selbst, `excludeSelf`) und
`claw-machine-heroes-werbe-config.json` (feste Auswahl aus Wind Isle: Tap & Reveal, Sort Rush, Königinnen und Mühle Meister).
Bild-/Video-Configs bleiben unverändert. Eintrag für `creatives`:

```json
{
  "id": "bellmoor-playable",
  "kind": "game",
  "title": { "de": "Das Fundbüro von Bellmoor", "en": "Bellmoor Lost & Found" },
  "tagline": { "de": "Finde verlorene Schätze in der Hafenkneipe – direkt hier.", "en": "Find lost treasures in the Harbour Pub – right here." },
  "icon": "https://patrickuhl1988.github.io/Werbung/images/icons/bellmoor.png",
  "media": {
    "portrait": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/bellmoor.html" },
    "landscape": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/bellmoor.html" }
  },
  "target": { "android": "de.jokerstudios.neonricochet3d" },
  "accent": "#F2A65A",
  "status": "live",
  "tags": ["playable", "hidden-object"]
}
```
