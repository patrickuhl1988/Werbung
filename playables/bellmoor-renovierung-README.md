# Das Fundbüro von Bellmoor – „Bring das Fundbüro zum Leuchten“ – spielbare Anzeige

Live (nach dem Hochladen): https://patrickuhl1988.github.io/Werbung/playables/bellmoor-renovierung.html

Eine eigenständige HTML-Datei (~935 KB), ohne externe Bibliotheken, Nachladen oder Tracking. Die Anzeige zeigt die
Verwandlung, für die man im Spiel sucht: Sie öffnet für gut eine Sekunde im **staubigen, dunklen Fundbüro** (Stufe 0)
mit dem Dank-Balken zur ersten Renovierung **„Licht an“ (150 Dank)** – „Noch 90 Dank sammeln“. Dann schwingt die
Szene ohne Tippen in den **Blumenladen**: fünf rote Fundstücke an ihren Verstecken aus dem Spiel – das *Samtene
Ringkästchen* (Story-Fund, goldene Karte), *Gartenschere*, *Schleifenband*, *Marienkäfer-Figur* und *Pilz*. Der
Dank-Balken bleibt oben sichtbar und füllt sich mit jedem Fund (Zählticks, `dank_gain`). Nach dem fünften Fund
„Szene geschafft!“, zurück ins Büro, die Ablage wird zur Renovieren-Tafel („Renovieren · 150 Dank“), Staubwolke,
funkelnde Wischblende von Stufe 0 zu Stufe 1, „+10 Start-Öl“, Ivy freut sich, Pip hüpft auf dem Tresen, dann die
Endkarte „Richte dein Fundbüro ein“ mit den vier übrigen Stufen. Ablauf etwa 25–30 s. Antippen findet, Ziehen
verschiebt die Szene, zwei Finger oder das Mausrad zoomen; ein Tippen im Büro-Auftakt springt sofort zur Suche.

Wer nur zuschaut, sieht trotzdem alles: Nach 5 s ohne Eingabe tippt die Anzeige auf Kater Pip, seine Pfotenspur
führt zum nächsten Fund, ein Finger zeigt darauf, gut 2 s später wird er gefunden; danach alle ~3,5 s. Den
Renovieren-Knopf zeigt der Finger ebenfalls und drückt ihn nach 1,6 s selbst. Jede Berührung übernimmt sofort.

App: Das Fundbüro von Bellmoor (`de.jokerstudios.neonricochet3d`).

## Was aus dem Spiel stammt

- **Büro und Renovierung:** `assets/fundbuero/stage_0.webp` und `stage_1.webp`, cover-gefüllt wie der Raum in
  `scripts/screens/office_screen.gd`, mit dessen Schattenverlauf oben/unten, Pip auf dem Tresen an (0,64 | 0,433) des
  Raumbilds, atmend. Ziel, Kosten und Vorteil aus `data/world.json` → `renovation` (Stufe 1 „Licht an“, 150 Dank,
  „+10 Start-Öl“; danach Stufe 2 „Regale und Pips Korb“, 450). Ablauf wie `renovate()`: Dank wird abgezogen,
  `renovate_dust` mit acht Staubwolken (Farbe `d8cbb5`, 16 Teilchen, ohne Funkeln), nach 0,45 s Überblendung zur
  neuen Stufe (hier als funkelnde Wischblende), `renovate_done`, Vibration, sechs goldene Funkenbursts, der Vorteil
  als goldener Text (`main.toast`). Pip schnurrt und hüpft mit Herzen wie `_on_pip`. Die Renovieren-Tafel folgt
  `open_renovation` (Titel, „Stufe 1 · Licht an“ in Petrol, „Vorteil: …“, Knopf „Renovieren · 150 Dank“).
- **Kulisse und Verstecke:** `assets/locations/blumenladen/plate.webp` mit Position, Größe (`s` × Bildbreite),
  Drehung, Stauchung und Tönung aus `data/spots/blumenladen.json` (Pilz am Versteck der Samentüte, als dessen Variante
  wie im Spiel), gesetzt wie `place_items` in `scripts/screens/search_screen.gd`. Treffertest wie `pick()`:
  Alpha-Maske (0,25) mit Toleranzring (`TAP_TOLERANCE`), hohle Dinge zählen auch in der Mitte.
- **Regeln und ehrlicher Dank:** fünf Fehlversuche (`MAX_MISTAKES`), vier Fundkarten (`TICKETS`), Funkenkette bei
  gleicher Farbe hintereinander (×1 / ×1,5 / ×2 / ×2,5 / ×3 wie `chain_mult`), Dank 10 je Fund, 50 für den
  Story-Fund (`find_value`). Alle fünf Funde sind rot, eine volle Kette ist also in jeder Reihenfolge möglich; der
  Selbstlauf bringt 50 + 15 + 20 + 25 + 30 = 140 Dank. **Startguthaben 60 Dank** (Ivy hat schon gespart, wie nach
  den ersten Haltestellen einer Nacht – das Ziel selbst ist nicht verkleinert): 60 + die kleinstmögliche Ausbeute
  aller fünf Funde ohne jede Kette (50 + 4 × 10) = genau 150. Wer alle fünf findet, erreicht „Licht an“ immer mit
  echten Werten; der Überschuss bleibt nach der Renovierung stehen (z. B. 200 − 150 = 50 von 450 für Stufe 2). Wer
  nach fünf Fehlversuchen trotzdem 150 Dank hat, renoviert ebenfalls, sonst kommt die Endkarte „Fast geschafft!“.
- **Rückmeldungen der Suche** wie in der ersten Bellmoor-Anzeige: Tipp-Ring, Funkenregen, „+N“, Fundmeldung, Kartenflug
  mit Stempel, Goldlinie der Funkenkette, Fehlversuch mit Rosa-Ring, Pfeile am Rand (`EdgeHints`), Staubflocken
  (`add_motes`, auch im Büro), Pips Pfotenspur (`paw_trail`), „Szene geschafft!“, nach fünf Fehlversuchen „Fünf
  Fehlversuche“ und `reveal_missed` mit „Weiter“.
- **HUD** in Farben, Maßen und Schriften des Spiels (`scripts/ui/ui.gd`; Fraunces und Nunito, OFL, gekürzt).
- **Texte:** Ort, Fundnamen, Farben, Renovierungsstufen und alle HUD-/Büro-Texte aus `data/world.json`,
  `data/objects.json` und `data/en.json` („Das Fundbüro“, „Fundbüro renovieren“, „Stufe“, „Vorteil“, „Renovieren“,
  „Noch %d Dank sammeln“, „Du hast genug Dank gesammelt. Renoviere das Licht!“, „Eine Funkenkette! …“). Eigene
  Anzeigentexte nur für den Einstieg, die Pip-Hilfe und die Endkarte.
- **Klänge:** 21 Aufnahmen des Spiels mit den Pegeln aus dem Code (u. a. `dank_gain`, `count_tick` wie `count_up`,
  `renovate_dust`, `renovate_done`, `cat_purr`, `popup_open`), die Büro-Atmosphäre (`amb_office`, 6 s, leise mit
  −12 dB) und 18 s des Radiosenders „Regennacht-Jazz“ (`radio_1`, Pixabay, ohne Content ID) auf ~ −36 LUFS.
- **Bilder:** Kater Pip (`pip_sit`), Ivy (`ivy_happy`), Pfote, Dank-Herz, Haus-Symbol und das Store-Symbol.

## Was vereinfacht ist

- **Fundstücke größer als im Spiel** (Review 27.12.2026): Auf dem Handy waren sie viel zu klein. Größe und Platz stehen in der
  Tabelle `PLACE` in `template.html` und überschreiben beim Start die Spieldaten; `DATA` selbst bleibt wie im Spiel.
- Eine feste Suche mit fünf Funden (im Spiel 10–12 pro Szene, vier Haltestellen pro Nacht). Der Dank fließt hier
  direkt in den Balken; im Spiel wird er am Ende der Nacht (`commit`) gutgeschrieben und dann im Büro ausgegeben.
- Das Startguthaben von 60 Dank ist für die Anzeige gesetzt (siehe oben); die Kosten der Stufen sind die echten.
- Die Überblendung im Spiel ist ein weicher Fade (0,9 s); die Anzeige blendet in derselben Zeit mit einer schrägen,
  funkelnden Wischkante über. Kein Regen-Overlay im Büro, keine Kapitel-Karte, kein Radio-Widget.
- Keine Kuriositäten, Aufträge, Silhouetten- oder Beschreibungsrunden, kein Öl, keine Echo-Funken; Pip hilft
  unbegrenzt. Die Kulisse startet näher herangezoomt (Bereich mit allen Verstecken). Deutsch und Englisch, sonst Englisch.

## Bauen und prüfen

Im Werbung-Repo, mit dem Spielprojekt auf der Platte (ffmpeg im PATH, Python mit fontTools und brotli):

```powershell
node playables/src/bellmoor-renovierung/build.cjs "D:/Claude/Fundbuero Bellmoor"
$env:BM_GAME = "D:/Claude/Fundbuero Bellmoor"; node --test playables/src/bellmoor-renovierung/test.cjs
python -m http.server 8154 --bind 127.0.0.1
```

Das Bauskript schreibt kein Symbol; die Configs nutzen `images/icons/bellmoor.png`. Dann
`http://localhost:8154/playables/bellmoor-renovierung.html` oder der Testwirt
`http://localhost:8154/playables/src/bellmoor-renovierung/qa-host.html?sizes=360x540,320x480,390x844,740x360&lang=de`
(bettet die Anzeige per iframe ein, zeigt die Brücken-Nachrichten, Knöpfe für `wm:mute`/`pause`/`resume`).
`lang=de|en` wählt die Sprache, sonst die Gerätesprache mit Englisch als Rückfall. `muted=1` startet stumm. Nur zum
Prüfen: `auto=1` lässt Pip sofort selbst suchen, `end=1` zeigt die Endkarte, `window.__bmQA.state()` den Zustand
(`phase`, `finds`, `misses`, `dank`, `total`, `goal`, `stage`, `done`, `end` …). Ton läuft erst nach einer
Nutzeraktion; Stummschalten, Seitenwechsel und Pause stoppen Klänge, Musik und Atmosphäre, Pause hält auch
Animationen, Renovierung und Selbstlauf an.

Ausgehend: `wm:ready` (`game: "bellmoor-renovierung"`, nach Schriften und erstem Bild, spätestens nach 300 ms),
`wm:cleared` (`level: 1`, einmal nach dem fünften Fund, mit `finds`, `dank` = Dank dieser Suche, `moves` = Tipps) und
`wm:cta` (Store-Ziel `de.jokerstudios.neonricochet3d`). Eingehend vom Parent: `wm:mute` mit `muted`, `wm:pause`,
`wm:resume` (Objekt oder JSON-Text). Android nutzt dieselbe `ReactNativeWebView.postMessage`-Brücke wie die anderen
Anzeigen. Ohne Wirt fällt der Store-Knopf auf `mraid.open`, `FbPlayableAd.onCTAClick` bzw. `dapi.openStoreUrl`
zurück. Eingebettet entfällt die eigene Install-Leiste (`wm-embed`); der JOCULUS-Schriftzug (`wm-brand`) ist ein
Messingschild unten links in der Szene. Keine Belohnung, kein Schließen-Countdown. Die Knöpfe sagen „Jetzt spielen“.

Geprüft (09.12.2026, Edge ohne Fenster): ganzer Selbstlauf bis `wm:cleared`, Renovierung und Endkarte in ~29 s
Spielzeit, Hochformat 320×480, 360×540 und 390×844, Querformat 740×360 und 900×420, Deutsch und Englisch, ohne
Konsolenfehler; Endkarte ohne Überlauf in allen Größen; Klickpfad per Maus mit Fehlversuch (Kette bricht, Dank
50 + 10 + 15 + 20 + 25), `wm:pause`/`wm:resume` (Uhr steht), Renovieren-Knopf per Hand, „Noch einmal suchen“;
fünf Fehlversuche ohne Funde (Aufdecken, „Weiter“, Endkarte „Fast geschafft!“) und mit vier Funden (170 Dank →
Renovierung trotzdem). `test.cjs` prüft Regeln gegen `night_run.gd`/`search_screen.gd`, den Renovierungsablauf gegen
`office_screen.gd`, Kosten/Vorteile/Verstecke/Namen gegen die Spieldaten, die Dank-Rechnung und die gebaute Datei.
Nicht geprüft: echtes Handy, die native Android-WebView, Pinch-Zoom mit zwei Fingern, der Ton nach Gehör.

## Einbinden

Seit 10.12.2026 aktiv (`bellmoor-renovierung-playable`, zufällig gleichverteilt mit den anderen Demos, hinten angehängt) zusammen mit den anderen neuen Bellmoor-Demos (`bellmoor-taschenlampe-playable`, `bellmoor-silhouetten-playable`, `bellmoor-kundschaft-playable`, `bellmoor-raetsel-playable`) in allen 24 Configs, die schon `bellmoor-playable` führen: `arrow-puzzle-werbe`, `calm-arrow-puzzle-playables`, `claw-machine-heroes-playables`, `dame-playables`, `drop-match-playables`, `feierabend-rush-playables`, `fundfieber-playables`, `kettro-werbe` (auch `rewarded`), `koeniginnen-playables`, `lucky-catch-playables`, `lumenfall-werbe`, `muehle-playables`, `neon-ricochet-playables`, `nullweave-playables`, `pocket-planet-playables`, `pop-order-playables`, `quiznova-playables`, `relic-tower-playables`, `reversi-playables`, `sonaris-playables`, `sort-rush-playables`, `tiefsee-tempel-playables`, `wuerfel-dungeon-werbe` und `zip-werbe` (nur `config`).

Nicht eingetragen: `bellmoor-playables-config.json` (die App selbst, `excludeSelf`) und `claw-machine-heroes-werbe-config.json` (feste Auswahl). Bild-/Video-Configs bleiben unverändert. Die Note steht wie bei allen neuen Anzeigen auf „unbekannt – noch nicht bewertet“. Eintrag für `creatives`:

```json
{
  "id": "bellmoor-renovierung-playable",
  "kind": "game",
  "title": {
    "de": "Das Fundbüro von Bellmoor",
    "en": "Bellmoor Lost & Found"
  },
  "tagline": {
    "de": "Bring das staubige Fundbüro zum Leuchten – direkt hier.",
    "en": "Make the dusty Lost & Found shine – right here."
  },
  "icon": "https://patrickuhl1988.github.io/Werbung/images/icons/bellmoor.png",
  "media": {
    "portrait": {
      "type": "playable",
      "src": "https://patrickuhl1988.github.io/Werbung/playables/bellmoor-renovierung.html"
    },
    "landscape": {
      "type": "playable",
      "src": "https://patrickuhl1988.github.io/Werbung/playables/bellmoor-renovierung.html"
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
    "makeover"
  ]
}
```
