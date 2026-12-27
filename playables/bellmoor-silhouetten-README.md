# Das Fundbüro von Bellmoor (Bellmoor Lost & Found) – spielbare Anzeige „Nur Umrisse“

Live (nach dem Hochladen): https://patrickuhl1988.github.io/Werbung/playables/bellmoor-silhouetten.html

Eine eigenständige HTML-Datei (~850 KB), ohne externe Bibliotheken, Nachladen oder Tracking. Gespielt wird die
Raumphase **„Umsteigezeit“ im Wartesaal** – die Silhouetten-Runde des Spiels: Auf den Fundkarten stehen keine Namen,
nur schwarze Umrisse und „Welche Form ist das?“. Gleich zu Beginn hebt sich das Tuch von der Fundkarten-Ablage
(„Tuch anheben“, ohne extra Tippen), darunter erscheinen die fünf Umrisse, dazu die Frage „Erkennst du sie nur am
Umriss?“. Gesucht werden genau die fünf Funde der Phase: *Strickschal*, *Garnrolle*, *Sturmlaterne*, *Münze* und
*Reisewecker*. Antippen in der Szene findet, Ziehen verschiebt, zwei Finger oder das Mausrad zoomen. Eine Fundkarte
antippen hilft wie im Spiel: Farbe und Name erscheinen. Bei jedem Fund füllt sich der Umriss auf der Karte von der
Mitte her mit Farbe, der Name steht da, der „GEFUNDEN“-Stempel landet. Nach fünf Funden „Szene geschafft!“ mit allen
fünf Umrissen nebeneinander, die sich nacheinander einfärben, dann die Endkarte mit Ivy und Pip. Ablauf etwa 25–30 s.

Wer nur zuschaut, sieht trotzdem alles: Nach 5 s ohne Eingabe tippt die Anzeige auf Kater Pip, seine Pfotenspur
führt zum nächsten Fund, ein Finger zeigt darauf, und gut 2 s später wird er gefunden; danach alle ~4,5 s. Die
Reihenfolge zeigt nebenbei die Funkenkette (Rot, Rot ×1,5, dann Gold, Gold ×1,5, Gold ×2). Jede Berührung übernimmt
sofort. Pip lässt sich jederzeit antippen.

App: Das Fundbüro von Bellmoor (`de.jokerstudios.neonricochet3d`).

## Was aus dem Spiel stammt

- **Raumphase:** `data/variety.json` → `rooms.wartesaal[1]`: Name „Umsteigezeit“ / „Changing trains“, `mode`
  `silhouette`, genau ihre fünf `items` in ihrer Reihenfolge (= Reihenfolge der Fundkarten nach `ticket_rank`),
  Tönung `e5eeff` über der ganzen Szene (`flip.modulate`, `search_discovery.gd`) und die Abdeckung `cover`
  „Tuch anheben“ / „Lift cloth“ (mit `paper_rustle` −5 dB wie `open_cover`). Kopfzeile wie im Spiel mit
  „Umsteigezeit · Silhouetten · Karte antippen hilft“.
- **Silhouetten-Karten** wie `Ticket.apply_mode("silhouette")` in `scripts/screens/search_screen.gd`: Symbol schwarz
  (`modulate 0,0,0`), Titel „Welche Form ist das?“, Farbpunkt und Farbname bleiben; Antippen der Karte zeigt Farbe
  und Namen (`icon.modulate = WHITE`, `name_of`).
- **Kulisse und Verstecke:** `assets/locations/wartesaal/plate.webp` mit Position, Größe, Drehung, Stauchung und
  Tönung aus `data/spots/wartesaal.json`. Strickschal, Garnrolle und Sturmlaterne sind dort *gemalte* Ziele
  (`native`): Sie stecken im Bild, getroffen wird ihr Rechteck (`bounds`) mit Toleranz, nach dem Fund erscheint das
  Häkchen „✓“ (Creme, Petrol-Kontur) wie in `find()`, erneutes Antippen sagt „Schon gefunden ✓“. Münze und Reisewecker
  liegen als Bilder im Raum; Treffertest wie `pick()`: Alpha-Maske mit Toleranzring (`TAP_TOLERANCE`).
- **Regeln:** fünf Fehlversuche (`MAX_MISTAKES`), vier Fundkarten (`TICKETS`), Funkenkette bei gleicher Farbe
  hintereinander (×1 / ×1,5 / ×2 / ×2,5 / ×3 wie `chain_mult`), Dank 10 je Fund (`find_value`).
- **Rückmeldungen:** Tipp-Ring, Funkenregen, goldene Ringe, „+N“, Fundmeldung „GEFUNDEN ✓ · Name · +N Dank“,
  Kartenflug zur Fundkarte, roter Stempel, Karte schrumpft weg und die nächste erscheint an derselben Stelle
  (`show_find_reward`, `retire_ticket`), Goldlinie der Funkenkette, Fehlversuch mit Rosa-Ring und „Noch n Versuche“,
  Pfeile am Rand (`EdgeHints`), Staubflocken (`add_motes`), Pips Pfotenspur (`paw_trail`), „Szene geschafft!“.
  Nach fünf Fehlversuchen: „Fünf Fehlversuche“, die übrigen Funde mit Ring und Namen (`reveal_missed`), „Weiter“.
- **HUD** in Farben, Maßen und Schriften des Spiels (`scripts/ui/ui.gd`; Fraunces und Nunito, OFL, gekürzt).
- **Texte:** Ort, Phase, Fundnamen, Farben und alle Spieltexte aus `data/world.json`, `data/objects.json`,
  `data/variety.json` und `data/en.json`; Store-Name aus `Play Store/listing-master-fundbuero.json`.
- **Klänge:** 16 Aufnahmen des Spiels mit den Pegeln aus dem Code (u. a. `card_flip` und `paper_rustle` fürs Tuch,
  `find`, `chain_1–4`, `stamp`), die Bahnhofs-Atmosphäre des Wartesaals (`amb_station`, 12 s, −8 dB wie
  `Sfx.ambient`) und 22 s des Radiosenders „Regennacht-Jazz“ (`radio_1`, Pixabay, ohne Content ID) auf ~ −36 LUFS.
- **Bilder:** Kater Pip (`pip_sit`), Ivy (`ivy_happy`), Pfote, Dank-Herz und das Store-Symbol mit Ivy und Pip.

## Was vereinfacht ist

- **Fundstücke größer als im Spiel** (Review 27.12.2026): Auf dem Handy waren sie viel zu klein. Größe und Platz stehen in der
  Tabelle `PLACE` in `template.html` und überschreiben beim Start die Spieldaten; `DATA` selbst bleibt wie im Spiel.
- Eine feste Szene mit den fünf Funden der Phase (im Spiel kommen Story-Fund, weitere Funde, Aufträge, Ereignisse
  dazu). Das Tuch liegt im Spiel über einem einzelnen Versteck in der Szene und wird per Tippen angehoben; die
  Anzeige hebt es als Einstieg von der Fundkarten-Ablage, ohne Tippen. Keine Kuriositäten, kein Öl, Pip hilft
  unbegrenzt.
- Eigene Zutaten der Anzeige: Der Umriss färbt sich beim Fund (im Spiel bleibt er schwarz unter dem Stempel), der
  Stempel hat einen hellen Rand, das Antippen einer Karte klingt leise (`card_flip`), und das Finale zeigt alle fünf
  Umrisse nebeneinander.
- Pip sitzt links unten (Platz der Einstellung „Linkshänder“), weil rechts unten die Garnrolle im Bild liegt; das
  JOCULUS-Schild sitzt deshalb oben links in der Szene (beim Aufdecken ausgeblendet).
- Die Kulisse startet so, dass der Bereich aller Verstecke möglichst ganz im Blick ist; „Ganze Szene“ setzt darauf
  zurück. Beim Aufdecken nach fünf Fehlversuchen darf die Kulisse kleiner werden, der Rand zeigt sie dann gedämpft
  und unscharf statt schwarz.
- Keine Saison-Tönung. Deutsch und Englisch (wie das Spiel), sonst Englisch.

## Bauen und prüfen

Im Werbung-Repo, mit dem Spielprojekt auf der Platte (ffmpeg im PATH, Python mit fontTools und brotli):

```powershell
$env:BM_TMP = "D:/Claude/_tmp"   # optional: Zwischendateien nicht auf C:
node playables/src/bellmoor-silhouetten/build.cjs "D:/Claude/Fundbuero Bellmoor"
$env:BM_GAME = "D:/Claude/Fundbuero Bellmoor"; node --test playables/src/bellmoor-silhouetten/test.cjs
python -m http.server 8152 --bind 127.0.0.1
```

Das Bauskript schreibt kein eigenes Symbol; die Configs nutzen `images/icons/bellmoor.png`. Dann
`http://localhost:8152/playables/bellmoor-silhouetten.html` oder der Testwirt
`http://localhost:8152/playables/src/bellmoor-silhouetten/qa-host.html?sizes=360x540,320x480,390x844,740x360&lang=de`
(bettet die Anzeige wie die App per iframe ein, zeigt die Brücken-Nachrichten, Knöpfe für `wm:mute`/`pause`/`resume`).
`lang=de|en` wählt die Sprache, sonst die Gerätesprache mit Englisch als Rückfall. `muted=1` startet stumm. Nur zum
Prüfen: `auto=1` lässt Pip sofort selbst suchen, `end=1` zeigt die Endkarte, `window.__bmQA.state()` den Zustand
(`finds`, `misses`, `done`, `helped`, `shown` …), `__bmQA.item(id)` / `__bmQA.ticket(id)` die Bildschirmposition.
Ton läuft erst nach einer Nutzeraktion (das Tuch beim allerersten Start daher still); Stummschalten, Seitenwechsel
und Pause stoppen Klänge, Musik und Atmosphäre, Pause hält auch Animationen und den Selbstlauf an.

Ausgehend: `wm:ready` (`game: "bellmoor-silhouetten"`, nach Schriften und erstem Bild, spätestens nach 300 ms),
`wm:cleared` (`level: 1`, einmal nach dem fünften Fund, mit `finds`, `dank`, `moves` = Tipps, `helped` = angetippte
Karten) und `wm:cta` (Store-Ziel `de.jokerstudios.neonricochet3d`). Eingehend vom Parent: `wm:mute` mit `muted`,
`wm:pause`, `wm:resume` (Objekt oder JSON-Text). Android nutzt dieselbe `ReactNativeWebView.postMessage`-Brücke wie die
anderen Anzeigen. Ohne Wirt fällt der Store-Knopf auf `mraid.open`, `FbPlayableAd.onCTAClick` bzw.
`dapi.openStoreUrl` zurück. Eingebettet entfällt die eigene Install-Leiste (`wm-embed`); der JOCULUS-Schriftzug
(`wm-brand`) ist ein Messingschild oben links in der Szene. Die Anzeige vergibt keine Belohnung und setzt keinen
Schließen-Countdown. Die Knöpfe sagen „Jetzt spielen“.

Geprüft (09.12.2026, Edge ohne Fenster): ganzer Selbstlauf bis `wm:cleared` und Endkarte in ~26 s, Hochformat
320×480, 360×540 und 390×844, Querformat 740×360 und 900×420, Deutsch und Englisch; echter Zuschauer-Lauf ohne
`auto=1`; Klickpfad mit der Maus (Karte antippen, Fehlversuch, Funde mit Funkenkette, „Schon gefunden ✓“),
`wm:pause`/`wm:resume` (Uhr und Selbstlauf stehen), fünf Fehlversuche mit Aufdecken, „Weiter“ und Endkarte,
„Noch einmal suchen“ (Tuch hebt sich erneut), keine Konsolenfehler, alle Klänge dekodieren; `test.cjs` prüft Regeln
und Silhouetten-Modus gegen `night_run.gd`/`search_screen.gd`/`search_discovery.gd`, Raumphase, Verstecke und Namen
gegen die Spieldaten und die gebaute Datei. Tönung und schwarze Umrisse werden beim Start einmal vorab berechnet
(kein Mischmodus und kein CSS-Filter pro Bild). Die letzte Fassung lief auf einem stark ausgelasteten Rechner erneut
durch (Selbstlauf 390×844 und 740×360, Klickpfad 360×540, ohne Fehler); Bildraten waren dort nicht aussagekräftig.
Nicht geprüft: echtes Handy, die native Android-WebView, Pinch-Zoom mit
zwei Fingern, der Ton nach Gehör.

## Einbinden

Seit 10.12.2026 aktiv (`bellmoor-silhouetten-playable`, zufällig gleichverteilt mit den anderen Demos, hinten angehängt) zusammen mit den anderen neuen Bellmoor-Demos (`bellmoor-taschenlampe-playable`, `bellmoor-kundschaft-playable`, `bellmoor-renovierung-playable`, `bellmoor-raetsel-playable`) in allen 24 Configs, die schon `bellmoor-playable` führen: `arrow-puzzle-werbe`, `calm-arrow-puzzle-playables`, `claw-machine-heroes-playables`, `dame-playables`, `drop-match-playables`, `feierabend-rush-playables`, `fundfieber-playables`, `kettro-werbe` (auch `rewarded`), `koeniginnen-playables`, `lucky-catch-playables`, `lumenfall-werbe`, `muehle-playables`, `neon-ricochet-playables`, `nullweave-playables`, `pocket-planet-playables`, `pop-order-playables`, `quiznova-playables`, `relic-tower-playables`, `reversi-playables`, `sonaris-playables`, `sort-rush-playables`, `tiefsee-tempel-playables`, `wuerfel-dungeon-werbe` und `zip-werbe` (nur `config`).

Nicht eingetragen: `bellmoor-playables-config.json` (die App selbst, `excludeSelf`) und `claw-machine-heroes-werbe-config.json` (feste Auswahl). Bild-/Video-Configs bleiben unverändert. Die Note steht wie bei allen neuen Anzeigen auf „unbekannt – noch nicht bewertet“. Eintrag für `creatives`:

```json
{
  "id": "bellmoor-silhouetten-playable",
  "kind": "game",
  "title": {
    "de": "Das Fundbüro von Bellmoor",
    "en": "Bellmoor Lost & Found"
  },
  "tagline": {
    "de": "Erkennst du verlorene Dinge nur am Umriss? – direkt hier.",
    "en": "Can you spot lost things by shape alone? – right here."
  },
  "icon": "https://patrickuhl1988.github.io/Werbung/images/icons/bellmoor.png",
  "media": {
    "portrait": {
      "type": "playable",
      "src": "https://patrickuhl1988.github.io/Werbung/playables/bellmoor-silhouetten.html"
    },
    "landscape": {
      "type": "playable",
      "src": "https://patrickuhl1988.github.io/Werbung/playables/bellmoor-silhouetten.html"
    }
  },
  "target": {
    "android": "de.jokerstudios.neonricochet3d"
  },
  "accent": "#8193B8",
  "status": "live",
  "_note": "unbekannt – noch nicht bewertet",
  "tags": [
    "playable",
    "hidden-object",
    "silhouette"
  ]
}
```
