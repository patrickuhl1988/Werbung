# Das Fundbüro von Bellmoor (Bellmoor Lost & Found) – spielbare Anzeige „Licht aus im Leuchtturm“

Live (nach dem Hochladen): https://patrickuhl1988.github.io/Werbung/playables/bellmoor-taschenlampe.html

Eine eigenständige HTML-Datei (~890 KB), ohne externe Bibliotheken, Nachladen oder Tracking. Gespielt wird eine
Suchrunde im **Leuchtturm** mit der Kuriosität **Taschenlampe**, so wie sie im Spiel aussieht: Die Szene ist dunkel,
nur ein weicher Lichtkegel zeigt einen Ausschnitt. Wer die Anzeige öffnet, sieht den Kegel schon langsam durchs
Dunkel streifen; nach etwa einer Sekunde blitzt ein Fundstück im Licht auf. Fünf Fundstücke liegen an ihren
Verstecken aus dem Spiel – *Odettes Laterne* (Story-Fund des Leuchtturms, goldene Karte), *Ölkännchen*,
*Fernglas*, *Kapitänsmütze* und die ins Bild gemalte *Sturmlaterne*. Ziehen (Finger oder Maus) führt den
Lichtkegel, mit der Maus folgt er auch dem Zeiger; an den Rand gezogen rollt die Szene mit. Tippen ins Dunkel lässt
das Licht dorthin wandern (kostet nichts), Tippen im Licht sucht: Treffer finden, daneben ist ein Fehlversuch.
Zwei Finger oder das Mausrad zoomen. Beim fünften Fund gehen im Leuchtturm die Lichter an: Die Dunkelheit weicht,
Linse, Wandlampen und Laternen glühen warm, „Szene geschafft!“, dann die Endkarte mit Ivy und Pip. Ablauf etwa 25–30 s.

Wer nur zuschaut, sieht trotzdem alles: Nach 5 s ohne Eingabe miaut Kater Pip, seine Pfotenspur läuft zum nächsten
Fund und der Lichtkegel folgt ihr, das Fundstück blitzt auf, ein Finger zeigt darauf, und gut 2 s später wird es
gefunden; danach alle ~4 s. Jede Berührung übernimmt sofort. Pip lässt sich jederzeit antippen.

App: Das Fundbüro von Bellmoor (`de.jokerstudios.neonricochet3d`).

## Was aus dem Spiel stammt

- **Dunkelheit der Taschenlampe:** genau wie `scripts/ui/torch.gdshader` – Farbe (0,02 / 0,03 / 0,06), Deckkraft
  0,93 × (1 − Licht), Licht = 1 − smoothstep(0,55 r, r, Abstand); Radius 230 Spiel-Pixel ×
  clamp(Zoom / Grundzoom, 1, 1,8) wie in `clamp_view`. Die Dunkelheit liegt über der ganzen Szenenfläche (nicht über
  Kopfzeile und Ablage) und skaliert mit der Anzeige; im Spiel sitzt der Kegel fest in der Bildmitte, hier führt
  ihn der Finger. Dank ×2 wie `scene_factor` mit Taschenlampe.
- **Kulisse und Verstecke:** `assets/locations/leuchtturm/plate.webp` mit Position, Größe (`s` × Bildbreite),
  Drehung, Stauchung und Tönung aus `data/spots/leuchtturm.json`, gesetzt wie `place_items` in
  `scripts/screens/search_screen.gd`. Die Sturmlaterne ist wie im Spiel ein gemaltes Ziel (`native`): unsichtbar
  über dem Bild, Treffer im Rechteck `bounds`, nach dem Fund ein „✓“, erneutes Antippen zeigt „Schon gefunden ✓“.
  Treffertest sonst wie `pick()`: Alpha-Maske (0,25) mit Toleranzring (`TAP_TOLERANCE`), hohle Dinge zählen auch in
  der Mitte. Story-Fund laut `data/chapters.json` (Kapitel 8, Leuchtturm: Odettes Laterne) auf der ersten Karte.
- **Regeln:** fünf Fehlversuche (`MAX_MISTAKES`), vier Fundkarten (`TICKETS`), Funkenkette bei gleicher Farbe
  hintereinander (×1 / ×1,5 / ×2 / ×2,5 / ×3 wie `chain_mult`), Dank 10 je Fund, 50 für den Story-Fund
  (`find_value`), mal 2 durch die Taschenlampe.
- **Rückmeldungen:** Tipp-Ring, Funkenregen, goldene Ringe, „+N“, Fundmeldung „GEFUNDEN ✓ · Name · +N Dank“,
  Kartenflug zur Fundkarte, roter „GEFUNDEN“-Stempel, Karte schrumpft weg und die nächste erscheint an derselben
  Stelle (`find`, `show_find_reward`, `retire_ticket`), Goldlinie der Funkenkette, Fehlversuch mit Rosa-Ring und
  „Noch n Versuche“, Pfeile am Rand zu Zielen außerhalb des Blicks (`EdgeHints`), Staubflocken (`add_motes`),
  Pips Pfotenspur (`paw_trail`), „Szene geschafft!“ (`scene_complete`). Bei zwei und einem übrigen Versuch flackert
  die Lampe (`lantern_flicker`), beim letzten Versuch zwischendurch immer wieder. Nach fünf Fehlversuchen flackert
  sie und geht aus (`lantern_out`), „Fünf Fehlversuche“, dann wird es hell und die übrigen Funde werden mit Ring und
  Namen gezeigt (`reveal_missed`), dann „Weiter“.
- **HUD** in Farben, Maßen und Schriften des Spiels (`scripts/ui/ui.gd`; Fraunces und Nunito, OFL, auf die
  benötigten Zeichen gekürzt): Ort, „Haltestelle 1/4 · Funde n/5“, Dank-Herz, fünf Versuchspunkte, das
  Kuriositäten-Symbol der Taschenlampe (antippen zeigt Name und Wirkung wie `show_curio_info`), Funkenkette.
- **Texte:** Ort, Fundnamen, Farben, Kuriosität und HUD-Texte aus `data/world.json`, `data/objects.json` und
  `data/en.json`; Store-Name aus `Play Store/listing-master-fundbuero.json`.
- **Klänge:** 17 Aufnahmen des Spiels mit den Pegeln aus dem Code (u. a. `lantern_flicker`, `lantern_out`,
  `scene_complete`), Regen hinter dem Fenster (`amb_rain`, 10 s, −8 dB wie `Sfx.ambient`) und 22 s des
  Radiosenders „Regennacht-Jazz“ (`radio_1`, Pixabay, ohne Content ID) auf ~ −36 LUFS wie die übrigen Anzeigen.
- **Bilder:** Kater Pip (`pip_sit`), Ivy (`ivy_happy`), Pfote, Dank-Herz, `curio_taschenlampe` und das Store-Symbol.

## Was vereinfacht ist

- **Fundstücke größer als im Spiel** (Review 27.12.2026): Auf dem Handy waren sie viel zu klein. Größe und Platz stehen in der
  Tabelle `PLACE` in `template.html` und überschreiben beim Start die Spieldaten; `DATA` selbst bleibt wie im Spiel.
- Eine feste Szene mit fünf Funden (im Spiel 10–12, Orte und Verstecke gemischt). Keine weiteren Kuriositäten,
  Aufträge, Silhouetten- oder Beschreibungsrunden, kein Öl, keine Echo-Funken oder Saisonfunde; Pip hilft unbegrenzt.
- Im Spiel bleibt der Lichtkegel in der Bildmitte und man verschiebt die Szene; hier zieht man den Kegel selbst,
  Tippen ins Dunkel bewegt ihn ohne Fehlversuch, und am Rand rollt die Szene mit. Das Aufblitzen beim Einstieg und
  wenn Pip führt gibt es nur in der Anzeige.
- „Lichter an“ zum Schluss (Linse, Lampen, Leuchtfeuer) ist eine Anzeigen-Belohnung; im Spiel endet die Szene mit
  dem Banner. Die Kulisse startet näher herangezoomt (Bereich mit allen Verstecken füllt den Blick).
- Keine Saison-Tönung und kein Laubfall. Deutsch und Englisch (wie das Spiel), sonst Englisch.

## Bauen und prüfen

Im Werbung-Repo, mit dem Spielprojekt auf der Platte (ffmpeg im PATH, Python mit fontTools und brotli):

```powershell
node playables/src/bellmoor-taschenlampe/build.cjs "D:/Claude/Fundbuero Bellmoor"
$env:BM_GAME = "D:/Claude/Fundbuero Bellmoor"; node --test playables/src/bellmoor-taschenlampe/test.cjs
python -m http.server 8151 --bind 127.0.0.1
```

Das Bauskript legt Zwischendateien unter `D:/Claude/_tmp` ab (oder `BM_TMP`) und schreibt kein Symbol; die Configs
nutzen `images/icons/bellmoor.png`. Dann `http://localhost:8151/playables/bellmoor-taschenlampe.html` oder der
Testwirt `http://localhost:8151/playables/src/bellmoor-taschenlampe/qa-host.html?sizes=360x540,320x480,390x844,740x360&lang=de`
(bettet die Anzeige wie die App per iframe ein, zeigt die Brücken-Nachrichten, Knöpfe für `wm:mute`/`pause`/`resume`).
`lang=de|en` wählt die Sprache, sonst die Gerätesprache mit Englisch als Rückfall. `muted=1` startet stumm. Nur zum
Prüfen: `auto=1` lässt Pip sofort selbst suchen, `end=1` zeigt die Endkarte (Lichter an), `window.__bmQA.state()`
den Zustand (`done`, `finds`, `misses`, `dark`, `lights` …), `__bmQA.beam()` den Lichtkegel.
Ton läuft erst nach einer Nutzeraktion; Stummschalten, Seitenwechsel und Pause stoppen Klänge, Musik und Atmosphäre,
Pause hält auch Animationen, Flackern und den Selbstlauf an.

Ausgehend: `wm:ready` (`game: "bellmoor-taschenlampe"`, nach Schriften und erstem Bild, spätestens nach 300 ms),
`wm:cleared` (`level: 1`, einmal, wenn nach dem fünften Fund die Lichter angehen, mit `finds`, `dank`, `moves` =
Such-Tipps) und `wm:cta` (Store-Ziel `de.jokerstudios.neonricochet3d`). Eingehend vom Parent: `wm:mute` mit `muted`,
`wm:pause`, `wm:resume` (Objekt oder JSON-Text). Android nutzt dieselbe `ReactNativeWebView.postMessage`-Brücke wie
die anderen Anzeigen. Ohne Wirt fällt der Store-Knopf auf `mraid.open`, `FbPlayableAd.onCTAClick` bzw.
`dapi.openStoreUrl` zurück. Eingebettet entfällt die eigene Install-Leiste (`wm-embed`); der JOCULUS-Schriftzug
(`wm-brand`) ist ein Messingschild unten links in der Szene. Die Anzeige vergibt keine Belohnung und setzt keinen
Schließen-Countdown. Die Knöpfe sagen „Jetzt spielen“.

Geprüft (09.12.2026, Edge ohne Fenster): ganzer Selbstlauf bis `wm:cleared` und Endkarte in ~22 s (mit `auto=1`;
ohne ~27 s), Hochformat 320×480, 360×540 und 390×844, Querformat 740×360 und 900×420, Deutsch und Englisch;
Einstieg (Kegel streift, Aufblitzen nach ~1 s, erste Eingabe sofort möglich); Klickweg mit der Maus (Kegel ziehen,
Randrollen, Fehlversuch im Licht, alle fünf Funde samt gemalter Sturmlaterne, Lichter an, Endkarte); Touch-Ziehen
und Touch-Tipp ins Dunkel (Kegel wandert, kein Fehlversuch); fünf Fehlversuche mit Flackern, Lampe aus, Aufdecken bei
vollem Licht, „Weiter“, Endkarte und „Noch einmal suchen“ (390×844 und 740×360); `wm:pause`/`wm:resume` (Uhr und
Selbstlauf stehen); keine Konsolenfehler. `test.cjs` prüft Regeln gegen `night_run.gd`/`search_screen.gd`, die Dunkelheit gegen
`torch.gdshader`, Verstecke, Namen, Story-Fund und Kuriosität gegen die Spieldaten und die gebaute Datei. Nicht
geprüft: echtes Handy, die native Android-WebView, Pinch-Zoom mit zwei Fingern, der Ton nach Gehör.

## Einbinden

Seit 10.12.2026 aktiv (`bellmoor-taschenlampe-playable`, zufällig gleichverteilt mit den anderen Demos, hinten angehängt) zusammen mit den anderen neuen Bellmoor-Demos (`bellmoor-silhouetten-playable`, `bellmoor-kundschaft-playable`, `bellmoor-renovierung-playable`, `bellmoor-raetsel-playable`) in allen 24 Configs, die schon `bellmoor-playable` führen: `arrow-puzzle-werbe`, `calm-arrow-puzzle-playables`, `claw-machine-heroes-playables`, `dame-playables`, `drop-match-playables`, `feierabend-rush-playables`, `fundfieber-playables`, `kettro-werbe` (auch `rewarded`), `koeniginnen-playables`, `lucky-catch-playables`, `lumenfall-werbe`, `muehle-playables`, `neon-ricochet-playables`, `nullweave-playables`, `pocket-planet-playables`, `pop-order-playables`, `quiznova-playables`, `relic-tower-playables`, `reversi-playables`, `sonaris-playables`, `sort-rush-playables`, `tiefsee-tempel-playables`, `wuerfel-dungeon-werbe` und `zip-werbe` (nur `config`).

Nicht eingetragen: `bellmoor-playables-config.json` (die App selbst, `excludeSelf`) und `claw-machine-heroes-werbe-config.json` (feste Auswahl). Bild-/Video-Configs bleiben unverändert. Die Note steht wie bei allen neuen Anzeigen auf „unbekannt – noch nicht bewertet“. Eintrag für `creatives`:

```json
{
  "id": "bellmoor-taschenlampe-playable",
  "kind": "game",
  "title": {
    "de": "Das Fundbüro von Bellmoor",
    "en": "Bellmoor Lost & Found"
  },
  "tagline": {
    "de": "Licht aus im Leuchtturm: Finde alles im Lichtkegel – direkt hier.",
    "en": "Lights out in the lighthouse: find it all by torchlight – right here."
  },
  "icon": "https://patrickuhl1988.github.io/Werbung/images/icons/bellmoor.png",
  "media": {
    "portrait": {
      "type": "playable",
      "src": "https://patrickuhl1988.github.io/Werbung/playables/bellmoor-taschenlampe.html"
    },
    "landscape": {
      "type": "playable",
      "src": "https://patrickuhl1988.github.io/Werbung/playables/bellmoor-taschenlampe.html"
    }
  },
  "target": {
    "android": "de.jokerstudios.neonricochet3d"
  },
  "accent": "#F2A65A",
  "status": "live",
  "_note": "unbekannt – noch nicht bewertet",
  "tags": [
    "playable",
    "hidden-object",
    "flashlight"
  ]
}
```
