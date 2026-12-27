# Das Fundbüro von Bellmoor – Rätsel & Doppelgänger (spielbare Anzeige)

Live (nach dem Hochladen): https://patrickuhl1988.github.io/Werbung/playables/bellmoor-raetsel.html

Eine eigenständige HTML-Datei (~840 KB), ohne externe Bibliotheken, Nachladen oder Tracking. Gespielt wird die
Beschreibungsrunde **„Endstation“ im Nachtbus**, so wie sie im Spiel aussieht: Die Fundkarten zeigen kein Bild und
keinen Namen, sondern ein Rätsel („Seine Nadel zeigt nach Norden.“). Gesucht werden fünf Dinge – *Taschenkompass*,
*Strickschal*, *Lederhandschuh*, *Geldbörse* und *Brille*. Im Bus sind aber auch **Doppelgänger** gemalt: Koffer,
Thermoskanne, Glas-Fischerkugel, Tauknoten, rote Bücher und weitere Schals. Wer einen davon antippt, verliert einen
Versuch. Zum Auftakt steht das erste Rätsel groß über der Szene („Was ist es?“) und fliegt dann auf seine Fundkarte;
direkt neben dem gesuchten Kompass liegen Glaskugel und Tau in der Kiste. Bei jedem Fund dreht sich die Karte um und
zeigt den Namen. Nach fünf Funden „Szene geschafft!“ und die Endkarte mit Ivy und Pip. Ablauf etwa 20–30 s.

Wer nur zuschaut, sieht trotzdem alles: Nach 5 s ohne Eingabe zeigt ein Finger auf die Glas-Fischerkugel und tippt
sie an – einmal absichtlich daneben, damit man den Doppelgänger-Kniff sieht („Doppelgänger! Das passt noch nicht
ganz.“, ein Versuch weniger). Danach tippt die Anzeige auf Kater Pip, seine Pfotenspur führt zum Kompass, der Finger
zeigt darauf und gut 2 s später wird er gefunden; danach alle ~4 s der nächste Fund, nie mehr ein Doppelgänger.
Endkarte nach ~30 s. Jede Berührung übernimmt sofort. Pip lässt sich jederzeit antippen.

App: Das Fundbüro von Bellmoor (`de.jokerstudios.neonricochet3d`).

## Was aus dem Spiel stammt

- **Runde und Modus:** `data/variety.json` → `rooms.nachtbus[2]` („Endstation“ / „Last stop“, `mode: "description"`,
  Farbton `ead7de`, der wie `SearchDiscovery` über Kulisse und Funde gelegt wird). Die fünf Funde sind genau die Dinge
  mit Rätsel und Versteck im Nachtbus, die `Variety.preferred` in dieser Runde nach vorne holt. Die Rätsel kommen aus
  `variety.clues`, die Karten verhalten sich wie `Ticket.apply_mode`: Symbol nur als Hauch (Deckkraft 0,08), Rätsel in
  27 pt, Farbe bleibt sichtbar, Antippen einer Karte zeigt Bild und Namen („Karte antippen hilft“). Die Zeile
  „Endstation · Beschreibungen · Karte antippen hilft“ steht wie im Spiel unter der Kopfzeile.
- **Kulisse und Verstecke:** `assets/locations/nachtbus/plate.webp`, Verstecke aus `data/spots/nachtbus.json`, gesetzt
  wie `place_items`. Der Strickschal ist im Spiel ein gemaltes Ziel (`native`): kein Bild darüber, Treffer im
  Fußabdruck `bounds` × Bildgröße plus Toleranz, nach dem Fund ein Häkchen auf dem Gemälde, erneutes Antippen zeigt
  „Schon gefunden ✓“ und kostet nichts. Treffertest sonst wie `pick()`: Alpha-Maske mit Toleranzring
  (`TAP_TOLERANCE`), hohle Dinge zählen auch in der Mitte.
- **Doppelgänger:** `data/world.json` → `lookalikes.nachtbus` nennt die Dinge, die in die Nachtbus-Kulisse gemalt
  sind. Im Spiel sind das keine Ziele: Ein Tipp darauf findet in `pick()` nichts und ist ein gewöhnlicher
  Fehlversuch (`miss()`: Rosa-Ring, „Noch n Versuche“, Kette reißt, Versuch weg). Genau so hier – dazu leuchtet der
  getippte Doppelgänger kurz rosa auf, und ein Zettel sagt „Doppelgänger!“ mit dem ersten Satz des Spieltexts
  „Das passt noch nicht ganz.“ (`Das passt noch nicht ganz. Lies die Hinweise noch einmal.`).
- **Regeln:** fünf Fehlversuche (`MAX_MISTAKES`), vier Fundkarten (`TICKETS`), Funkenkette bei gleicher Farbe
  hintereinander (×1 / ×1,5 / ×2 … wie `chain_mult`; Handschuh, Geldbörse und Brille sind alle „Holz“), Dank 10 je
  Fund (`find_value`).
- **Rückmeldungen:** Tipp-Ring, Funkenregen, goldene Ringe, „+N“, Fundmeldung „GEFUNDEN ✓ · Name · +N Dank“,
  Kartenflug zur Fundkarte, roter „GEFUNDEN“-Stempel, Karte schrumpft weg und die nächste erscheint an derselben
  Stelle (`find`, `show_find_reward`, `retire_ticket`), Goldlinie der Funkenkette, Pfeile am Rand
  (`EdgeHints`), Staubflocken (`add_motes`), Pips Pfotenspur (`paw_trail`), „Szene geschafft!“. Nach fünf
  Fehlversuchen: „Fünf Fehlversuche“, die übrigen Funde mit Ring und Namen (`reveal_missed`), dann „Weiter“.
- **HUD** in Farben, Maßen und Schriften des Spiels (`scripts/ui/ui.gd`; Fraunces und Nunito, OFL, gekürzt).
- **Texte:** Ort, Runde, Fundnamen, Rätsel, Farben und HUD-Texte aus `data/world.json`, `data/variety.json`,
  `data/objects.json` und `data/en.json`; Store-Name aus `Play Store/listing-master-fundbuero.json`.
- **Klänge:** 16 Aufnahmen des Spiels mit den Pegeln aus dem Code (neu: `card_flip` beim Umdrehen der Karte), die
  Nachtbus-Atmosphäre (`amb_bus` laut `world.json`, 10 s) und 22 s des Radiosenders „Regennacht-Jazz“ (`radio_1`,
  Pixabay, ohne Content ID) auf ~ −36 LUFS wie die übrigen Anzeigen.
- **Bilder:** Kater Pip (`pip_sit`), Ivy (`ivy_happy`), Pfote, Dank-Herz und das Store-Symbol mit Ivy und Pip.

## Was vereinfacht ist

- **Fundstücke größer als im Spiel** (Review 27.12.2026): Auf dem Handy waren sie viel zu klein. Größe und Platz stehen in der
  Tabelle `PLACE` in `template.html` und überschreiben beim Start die Spieldaten; `DATA` selbst bleibt wie im Spiel.
- Eine feste Szene mit fünf Funden (im Spiel 10–12). Die Reihenfolge der Karten beginnt mit dem Kompass (im Spiel
  stünde der Schal vorn), weil direkt daneben Doppelgänger liegen. Keine verdeckten Verstecke (im Spiel liegt in
  dieser Runde ein Fund unter einem Koffer), keine Kuriositäten, Aufträge, Besucher, Öl oder Saisonfunde; Pip hilft
  unbegrenzt.
- Die Flächen der gemalten Doppelgänger sind von Hand auf der Kulisse nachgemessen (das Spiel führt nur die Namen).
  Das grüne Notizbuch auf dem Tisch fehlt dabei: Es liegt im Fußabdruck des Strickschals, ein Tipp darauf findet im
  Spiel wie hier den Schal.
- Der Zettel „Doppelgänger!“, das rosa Aufleuchten, der Rätsel-Auftakt, das Umdrehen der Karte beim Fund und die
  pulsierenden Versuchspunkte bei nur noch 1–2 Versuchen gibt es nur in der Anzeige.
- Die Kulisse startet näher herangezoomt (Blick auf Tisch und Kiste); „Ganze Szene“ setzt darauf zurück. Beim
  Aufdecken nach fünf Fehlversuchen rückt die Szene (höchstens bis zur ganzen Kulisse verkleinert) zwischen
  Überschrift und „Weiter“, die Namen weichen einander nach unten aus; im Querformat stehen Überschrift und Knopf
  mittig über der Szene statt über der ganzen Breite.
- Keine Saison-Tönung. Deutsch und Englisch (wie das Spiel), sonst Englisch.

## Bauen und prüfen

Im Werbung-Repo, mit dem Spielprojekt auf der Platte (ffmpeg im PATH, Python mit fontTools und brotli):

```powershell
node playables/src/bellmoor-raetsel/build.cjs "D:/Claude/Fundbuero Bellmoor"
$env:BM_GAME = "D:/Claude/Fundbuero Bellmoor"; node --test playables/src/bellmoor-raetsel/test.cjs
python -m http.server 8155 --bind 127.0.0.1
```

Zwischendateien landen im Temp-Ordner; `$env:BM_TMP = "D:/…"` legt sie woanders hin (z. B. wenn C: voll ist).
Das Symbol `images/icons/bellmoor.png` stammt vom Bellmoor-Bau und wird hier nicht neu geschrieben. Dann
`http://localhost:8155/playables/bellmoor-raetsel.html` oder der Testwirt
`http://localhost:8155/playables/src/bellmoor-raetsel/qa-host.html?sizes=360x540,320x480,390x844,740x360&lang=de`
(bettet die Anzeige wie die App per iframe ein, zeigt die Brücken-Nachrichten, Knöpfe für `wm:mute`/`pause`/`resume`).
`lang=de|en` wählt die Sprache, sonst die Gerätesprache mit Englisch als Rückfall. `muted=1` startet stumm. Nur zum
Prüfen: `auto=1` lässt die Anzeige sofort selbst spielen, `end=1` zeigt die Endkarte, `window.__bmQA.state()` den
Zustand (`done`, `finds`, `misses`, `lookTaps`, `clock` …), `__bmQA.item(id)` / `__bmQA.look(id)` die
Bildschirmposition eines Funds bzw. Doppelgängers. Ton läuft erst nach einer Nutzeraktion; Stummschalten,
Seitenwechsel und Pause stoppen Klänge, Musik und Atmosphäre, Pause hält auch Animationen und den Selbstlauf an.

Ausgehend: `wm:ready` (`game: "bellmoor-raetsel"`, nach Schriften und erstem Bild, spätestens nach 300 ms),
`wm:cleared` (`level: 1`, einmal nach dem fünften Fund, mit `finds`, `dank`, `moves` = Tipps) und `wm:cta`
(Store-Ziel `de.jokerstudios.neonricochet3d`). Eingehend vom Parent: `wm:mute` mit `muted`, `wm:pause`, `wm:resume`
(Objekt oder JSON-Text). Android nutzt dieselbe `ReactNativeWebView.postMessage`-Brücke wie die anderen Anzeigen.
Ohne Wirt fällt der Store-Knopf auf `mraid.open`, `FbPlayableAd.onCTAClick` bzw. `dapi.openStoreUrl` zurück.
Eingebettet entfällt die eigene Install-Leiste (`wm-embed`); der JOCULUS-Schriftzug (`wm-brand`) ist ein
Messingschild unten links in der Szene. Die Anzeige vergibt keine Belohnung und setzt keinen Schließen-Countdown.
Die Knöpfe sagen „Jetzt spielen“.

Geprüft (09.12.2026, Edge ohne Fenster): ganzer Selbstlauf bis `wm:cleared` und Endkarte nach ~29,5 s Spielzeit
(ein absichtlicher Doppelgänger-Tipp, dann fünf Funde, 65 Dank), Hochformat 320×480, 360×540 und 390×844,
Querformat 740×360 und 900×420, jeweils Deutsch (eingebettet) und Englisch (mit Install-Leiste); Klickpfad per Maus
mit Doppelgänger während des Auftakts, Fehlversuch ins Leere, Karte antippen (Name erscheint), Kompass, gemalter
Schal samt „Schon gefunden ✓“, zwei weitere Doppelgänger bis 1 Versuch (Punkte pulsieren) und die übrigen Funde
bis zur Endkarte; fünf Fehlversuche mit Aufdecken, „Weiter“, Endkarte und „Noch einmal raten“; `wm:pause`/`wm:resume`
(Uhr und Selbstlauf stehen); keine Konsolenfehler. Die letzte Fassung des Aufdeckens (Namen weichen aus, Knopf über
der Szene) ist nur in 900×420 angesehen (740×360 läuft durch), der Rechner war beim Prüfen stark ausgelastet. `test.cjs` prüft Regeln, Beschreibungsmodus und Doppelgänger
gegen `night_run.gd`/`search_screen.gd`/`search_discovery.gd`, Verstecke, Namen, Rätsel und Doppelgänger gegen die
Spieldaten und die gebaute Datei. Nicht geprüft: echtes Handy, die native Android-WebView, Pinch-Zoom mit zwei
Fingern, der Ton nach Gehör.

## Einbinden

Seit 10.12.2026 aktiv (`bellmoor-raetsel-playable`, zufällig gleichverteilt mit den anderen Demos, hinten angehängt) zusammen mit den anderen neuen Bellmoor-Demos (`bellmoor-taschenlampe-playable`, `bellmoor-silhouetten-playable`, `bellmoor-kundschaft-playable`, `bellmoor-renovierung-playable`) in allen 24 Configs, die schon `bellmoor-playable` führen: `arrow-puzzle-werbe`, `calm-arrow-puzzle-playables`, `claw-machine-heroes-playables`, `dame-playables`, `drop-match-playables`, `feierabend-rush-playables`, `fundfieber-playables`, `kettro-werbe` (auch `rewarded`), `koeniginnen-playables`, `lucky-catch-playables`, `lumenfall-werbe`, `muehle-playables`, `neon-ricochet-playables`, `nullweave-playables`, `pocket-planet-playables`, `pop-order-playables`, `quiznova-playables`, `relic-tower-playables`, `reversi-playables`, `sonaris-playables`, `sort-rush-playables`, `tiefsee-tempel-playables`, `wuerfel-dungeon-werbe` und `zip-werbe` (nur `config`).

Nicht eingetragen: `bellmoor-playables-config.json` (die App selbst, `excludeSelf`) und `claw-machine-heroes-werbe-config.json` (feste Auswahl). Bild-/Video-Configs bleiben unverändert. Die Note steht wie bei allen neuen Anzeigen auf „unbekannt – noch nicht bewertet“. Eintrag für `creatives`:

```json
{
  "id": "bellmoor-raetsel-playable",
  "kind": "game",
  "title": {
    "de": "Das Fundbüro von Bellmoor",
    "en": "Bellmoor Lost & Found"
  },
  "tagline": {
    "de": "Löse Rätsel im Nachtbus und fall nicht auf Doppelgänger rein – direkt hier.",
    "en": "Solve riddles on the Night Bus and don't fall for lookalikes – right here."
  },
  "icon": "https://patrickuhl1988.github.io/Werbung/images/icons/bellmoor.png",
  "media": {
    "portrait": {
      "type": "playable",
      "src": "https://patrickuhl1988.github.io/Werbung/playables/bellmoor-raetsel.html"
    },
    "landscape": {
      "type": "playable",
      "src": "https://patrickuhl1988.github.io/Werbung/playables/bellmoor-raetsel.html"
    }
  },
  "target": {
    "android": "de.jokerstudios.neonricochet3d"
  },
  "accent": "#E0A63C",
  "status": "live",
  "_note": "unbekannt – noch nicht bewertet",
  "tags": [
    "playable",
    "hidden-object",
    "riddle"
  ]
}
```
