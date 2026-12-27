# Das Fundbüro von Bellmoor (Bellmoor Lost & Found) – spielbare Anzeige „Kundschaft wartet“

Live (nach dem Hochladen): https://patrickuhl1988.github.io/Werbung/playables/bellmoor-kundschaft.html

Eine eigenständige HTML-Datei (~930 KB), ohne externe Bibliotheken, Nachladen oder Tracking. Gespielt wird eine
Suchrunde in der **Bäckerei** mit dem Haltestellen-Zusatz **„Kundschaft wartet“** aus dem Spiel: In der ersten
Sekunde läutet die Ladenglocke, und **Herr Albers** kommt an die Theke – mit seiner echten Bitte aus dem Spiel
(„Meine Tasse ist nach dem Frühstück stehen geblieben. Könntest du nachsehen?“). Seine Auftragskarte (rosa,
„Auftrag“, sein Gesicht) liegt in der Ablage. Wer die *Teetasse* findet, sieht sie zu ihm fliegen; sein Bild
wechselt von neutral zu froh, er bedankt sich, geht, und die nächste Kundschaft läutet: **Greta** sucht ihren
*Schlüsselbund*, **Jonas** sein *Notizbuch*. Dazu zwei gewöhnliche Funde (*Zuckerdose*, *Reisewecker*) – fünf Funde
insgesamt. Wer einen Auftrag findet, bevor die Kundschaft da ist, legt ihn bereit (Gesicht oben in der Kopfzeile
leuchtet golden); beim Hereinkommen wird er gleich übergeben. Zum Schluss: alle drei froh, die Endkarte zeigt die
Rückgaben wie der Morgenbericht („Teetasse – zurück bei Herrn Albers“ …) und zählt den Dank hoch. Ablauf für
Zuschauer etwa 25 s bis zum Abschluss, aufmerksam gespielt 15–20 s.

Wer nur zuschaut, sieht trotzdem alles: Nach 5 s ohne Eingabe tippt die Anzeige auf Kater Pip, seine Pfotenspur
führt zum nächsten Fund (zuerst der Auftrag der wartenden Kundschaft, dann ein gleichfarbiger Fund für die
Funkenkette), ein Finger zeigt darauf, gut 2 s später wird er gefunden; danach alle ~3,5 s. Jede Berührung
übernimmt sofort. Pip (links an der Theke) lässt sich jederzeit antippen.

App: Das Fundbüro von Bellmoor (`de.jokerstudios.neonricochet3d`).

## Was aus dem Spiel stammt

- **Zusatz und Aufträge:** „Kundschaft wartet“ / „Customers Waiting“ (`kundin` in `data/world.json`, im Spiel
  `order_count=2` in `night_run.gd`). Aufträge wie `spec.orders` (Fundstück → Kundschaft): Albers' Teetasse ist sein
  erster Schritt aus `data/variety.json` (`people` → `albers`, Ort `baeckerei`), Greta und Jonas sind Kundschaft aus
  `met_customers()`. Wert wie `find_value(id, is_order, …)`: 25 Dank je Auftrag, 10 sonst, mal Funkenkette
  (×1 / ×1,5 / ×2 … wie `chain_mult`); `record_find(id, customer)` füllt die Rückgabeliste der Endkarte.
- **Auftragskarte** wie `class Ticket`: rosa Papier (`f8e3df`), Rand Rosé, „Auftrag“ und das Gesicht der Kundschaft
  (Ausschnitt wie `Game.face_tex`). Gewöhnliche Karten mit Farbpunkt und Farbname.
- **Kundschaft:** Porträts `assets/characters/albers|greta|jonas_neutral|happy` (Brustbild), Sprechername wie
  `dialogue_box.gd` („Herr Albers“, „Greta Lindqvist“, „Jonas“), Sprechblase im Stil der Dialogbox (Papier, Name in
  Petrol). Herrn Albers' Bitte ist der Originaltext; Gretas und Jonas' Sätze sowie die kurzen Dankessätze sind für
  die Anzeige geschrieben (im Spiel haben einfache Aufträge keinen Text).
- **Kulisse und Verstecke:** `assets/locations/baeckerei/plate.webp` mit Position, Größe, Stauchung und Tönung aus
  `data/spots/baeckerei.json` (keine eingemalten Ziele), gesetzt wie `place_items`. Treffertest wie `pick()`:
  Alpha-Maske mit Toleranzring (`TAP_TOLERANCE`), hohle Dinge zählen auch in der Mitte.
- **Rückmeldungen:** Tipp-Ring, Funkenregen, goldene Ringe, „+N“, Fundmeldung „GEFUNDEN ✓ · Name · +N Dank“
  (`show_find_reward`), Flug zur Fundkarte bzw. zur Kundschaft, roter „GEFUNDEN“-Stempel, Karte schrumpft weg
  (`retire_ticket`), Goldlinie der Funkenkette, Fehlversuch mit Rosa-Ring und „Noch n Versuche“, Pfeile am Rand
  (`EdgeHints`), Staubflocken (`add_motes`), Pips Pfotenspur (`paw_trail`). Nach fünf Fehlversuchen
  (`MAX_MISTAKES`): „Fünf Fehlversuche“, die übrigen Funde mit Ring und Namen (`reveal_missed`), dann „Weiter“.
- **Endkarte wie der Morgenbericht** (`morning_screen.gd`): Zeilen „Name – zurück bei …“ (`customer_name`, im
  Deutschen „Herrn Albers“), „%d Fundstücke warten im Regal auf ihre Besitzer.“, je Zeile Papier und Ladenglocke
  (`door_bell` −12 dB, Tonhöhe 1,2), dann `count_up`: bis zu 40 Schritte mit `count_tick`, Pop und `dank_gain`.
- **HUD** in Farben, Maßen und Schriften des Spiels (`scripts/ui/ui.gd`; Fraunces und Nunito, OFL, gekürzt): Ort,
  Zusatz, drei Gesichter der Kundschaft (wartet / an der Theke / bereitgelegt / zufrieden ✓), „Funde n/5“,
  Dank-Herz, fünf Versuchspunkte, Funkenkette.
- **Texte:** Ort, Zusatz, Fundnamen, Farben, HUD-Texte, „Auftrag“, „zurück bei“ aus `data/world.json`,
  `data/objects.json` und `data/en.json`; Store-Name aus `Play Store/listing-master-fundbuero.json`.
- **Klänge:** 16 Aufnahmen des Spiels (u. a. `door_bell`, `count_tick`, `dank_gain`, `find`, `stamp`, `hint_meow`,
  `paw_steps`), die Ortsatmosphäre der Bäckerei laut `world.json` (`amb_office`, 8 s, leise) und 20 s des
  Radiosenders „Swing im Nebel“ (`radio_3`, Pixabay, ohne Content ID) auf ~ −36 LUFS.
- **Bilder:** Kater Pip (`pip_sit`), Pfote, Dank-Herz, Fundzettel-Symbol, Store-Symbol.

## Was vereinfacht ist

- **Fundstücke größer als im Spiel** (Review 27.12.2026): Auf dem Handy waren sie viel zu klein. Größe und Platz stehen in der
  Tabelle `PLACE` in `template.html` und überschreiben beim Start die Spieldaten; `DATA` selbst bleibt wie im Spiel.
- Eine feste Szene mit fünf Funden (im Spiel 10–11), die Kundschaft kommt nacheinander an die Theke (im Spiel
  stehen alle Aufträge gleichzeitig in der Ablage, und es gibt keine Thekenszene; Albers' Bitte erscheint dort vor
  der Suche im Dialog). Drei Aufträge statt der garantierten zwei. Kein Öl, keine Kuriositäten, Silhouetten- oder
  Beschreibungsrunden, keine Raumphasen-Tönung; Pip hilft unbegrenzt.
- Die Ansicht startet näher herangezoomt (Bereich aller Verstecke über der Theke); „Ganze Szene“ setzt darauf
  zurück. Im Querformat ist der Ausschnitt flacher, Pfeile am Rand zeigen auf Ziele außerhalb.
- Deutsch und Englisch (wie das Spiel), sonst Englisch.

## Bauen und prüfen

Im Werbung-Repo, mit dem Spielprojekt auf der Platte (ffmpeg im PATH, Python mit fontTools und brotli):

```powershell
node playables/src/bellmoor-kundschaft/build.cjs "D:/Claude/Fundbuero Bellmoor"
$env:BM_GAME = "D:/Claude/Fundbuero Bellmoor"; node --test playables/src/bellmoor-kundschaft/test.cjs
python -m http.server 8153 --bind 127.0.0.1
```

Das Bauskript schreibt nur `playables/bellmoor-kundschaft.html`; als Symbol dient das vorhandene
`images/icons/bellmoor.png`. Dann `http://localhost:8153/playables/bellmoor-kundschaft.html` oder der Testwirt
`http://localhost:8153/playables/src/bellmoor-kundschaft/qa-host.html?sizes=360x540,320x480,390x844,740x360&lang=de`
(bettet die Anzeige wie die App per iframe ein, zeigt die Brücken-Nachrichten, Knöpfe für `wm:mute`/`pause`/`resume`).
`lang=de|en` wählt die Sprache, sonst die Gerätesprache mit Englisch als Rückfall. `muted=1` startet stumm. Nur zum
Prüfen: `auto=1` lässt Pip sofort selbst suchen, `end=1` zeigt die Endkarte, `window.__bmQA.state()` den Zustand
(`done`, `finds`, `misses`, `served`, `dank`, `customers` …).
Ton läuft erst nach einer Nutzeraktion (die Glocke der ersten Kundschaft ist darum nur zu sehen, die folgenden auch
zu hören); Stummschalten, Seitenwechsel und Pause stoppen Klänge, Musik und Atmosphäre, Pause hält auch Animationen,
Kundschaft und Selbstlauf an.

Ausgehend: `wm:ready` (`game: "bellmoor-kundschaft"`, nach Schriften und erstem Bild, spätestens nach 300 ms),
`wm:cleared` (`level: 1`, einmal, sobald alles gefunden und die dritte Kundschaft bedient ist, mit `finds`, `served`,
`dank`, `moves` = Tipps) und `wm:cta` (Store-Ziel `de.jokerstudios.neonricochet3d`). Eingehend vom Parent: `wm:mute`
mit `muted`, `wm:pause`, `wm:resume` (Objekt oder JSON-Text). Android nutzt dieselbe `ReactNativeWebView.postMessage`-
Brücke wie die anderen Anzeigen. Ohne Wirt fällt der Store-Knopf auf `mraid.open`, `FbPlayableAd.onCTAClick` bzw.
`dapi.openStoreUrl` zurück. Eingebettet entfällt die eigene Install-Leiste (`wm-embed`); der JOCULUS-Schriftzug
(`wm-brand`) ist ein Messingschild oben links in der Szene. Die Anzeige vergibt keine Belohnung und setzt keinen
Schließen-Countdown. Die Knöpfe sagen „Jetzt spielen“.

Geprüft (09.12.2026, Edge ohne Fenster): ganzer Selbstlauf bis `wm:cleared` und Endkarte in Hochformat 320×480,
360×540, 390×844 und Querformat 740×360, 900×420, Deutsch und Englisch; Zuschauer ohne Eingabe bis `wm:cleared`
nach ~25 s Spielzeit; echte Treffer und Fehlversuche per Maus, früh gefundener Auftrag (Greta) mit Übergabe beim
Hereinkommen, fünf Fehlversuche mit Aufdecken und Endkarte „Fast geschafft!“, „Noch einmal suchen“,
`wm:pause`/`wm:resume` (Uhr, Kundschaft und Selbstlauf stehen), `wm:mute` als JSON-Text, alle 18 Klänge dekodieren;
keine Konsolenfehler außer dem fehlenden favicon. `test.cjs` prüft Regeln und Zusatz gegen `night_run.gd`,
`search_screen.gd`, `morning_screen.gd`, Verstecke, Namen, Kundschaft und Albers' Bitte gegen die Spieldaten und die
gebaute Datei. Nicht geprüft: echtes Handy, die native Android-WebView, Pinch-Zoom mit zwei Fingern, der Ton nach Gehör.

## Einbinden

Seit 10.12.2026 aktiv (`bellmoor-kundschaft-playable`, zufällig gleichverteilt mit den anderen Demos, hinten angehängt) zusammen mit den anderen neuen Bellmoor-Demos (`bellmoor-taschenlampe-playable`, `bellmoor-silhouetten-playable`, `bellmoor-renovierung-playable`, `bellmoor-raetsel-playable`) in allen 24 Configs, die schon `bellmoor-playable` führen: `arrow-puzzle-werbe`, `calm-arrow-puzzle-playables`, `claw-machine-heroes-playables`, `dame-playables`, `drop-match-playables`, `feierabend-rush-playables`, `fundfieber-playables`, `kettro-werbe` (auch `rewarded`), `koeniginnen-playables`, `lucky-catch-playables`, `lumenfall-werbe`, `muehle-playables`, `neon-ricochet-playables`, `nullweave-playables`, `pocket-planet-playables`, `pop-order-playables`, `quiznova-playables`, `relic-tower-playables`, `reversi-playables`, `sonaris-playables`, `sort-rush-playables`, `tiefsee-tempel-playables`, `wuerfel-dungeon-werbe` und `zip-werbe` (nur `config`).

Nicht eingetragen: `bellmoor-playables-config.json` (die App selbst, `excludeSelf`) und `claw-machine-heroes-werbe-config.json` (feste Auswahl). Bild-/Video-Configs bleiben unverändert. Die Note steht wie bei allen neuen Anzeigen auf „unbekannt – noch nicht bewertet“. Eintrag für `creatives`:

```json
{
  "id": "bellmoor-kundschaft-playable",
  "kind": "game",
  "title": {
    "de": "Das Fundbüro von Bellmoor",
    "en": "Bellmoor Lost & Found"
  },
  "tagline": {
    "de": "Die Kundschaft wartet: Finde, was Bellmoor vermisst – direkt hier.",
    "en": "Customers are waiting: find what Bellmoor misses – right here."
  },
  "icon": "https://patrickuhl1988.github.io/Werbung/images/icons/bellmoor.png",
  "media": {
    "portrait": {
      "type": "playable",
      "src": "https://patrickuhl1988.github.io/Werbung/playables/bellmoor-kundschaft.html"
    },
    "landscape": {
      "type": "playable",
      "src": "https://patrickuhl1988.github.io/Werbung/playables/bellmoor-kundschaft.html"
    }
  },
  "target": {
    "android": "de.jokerstudios.neonricochet3d"
  },
  "accent": "#D98C8C",
  "status": "live",
  "_note": "unbekannt – noch nicht bewertet",
  "tags": [
    "playable",
    "hidden-object",
    "customers"
  ]
}
```
