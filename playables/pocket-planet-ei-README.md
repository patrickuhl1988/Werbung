# Pocket Planet „Schlüpf-Rätsel“ – spielbare Anzeige

Live (nach dem Push): https://patrickuhl1988.github.io/Werbung/playables/pocket-planet-ei.html

Eine eigenständige HTML-Datei (~580 KB), ohne externe Bibliotheken, Nachladen oder Tracking. Grundlage ist das
Ei-Minispiel aus Pocket Planet (`docs/konzept/22` im Spiel): Ein Moos-Ei wackelt im Nest, antippen (oder kurz warten),
es knackt, und die Silhouette des Langhals-Babys erscheint aus Pfeilen. Ein Pfeil fliegt nur weg, wenn seine Bahn von
der Spitze bis zum Rand frei ist; ein blockierter Pfeil wackelt rot, eine rote Linie zeigt den ersten Blocker, die
Blocker leuchten auf. Der erste Fehlgriff ist frei, danach kostet jeder ein Herz (3 Herzen; ohne Herzen gibt es wie im
Spiel „Noch eine Chance (+3 ♥)“, das Ei geht nie verloren). Pfeile in Folge zählen als Kombi (5-s-Fenster, Banner alle
5 Pfeile, der Wusch steigt mit), jeder Pfeil bringt +1 Schöpfungsenergie mit Stern zur Anzeige. Ist das Bild frei,
leuchtet die Silhouette auf, das Baby schlüpft genau darauf, hüpft vor Freude, und die Karte zeigt „Perfekt!“/„Klasse!“,
„Neu im Tierbuch!“, die gesammelte Energie (Pfeile + 14 fürs Schlüpfen wie `data/balance.json`) und die beste Kombi.
Danach als kurze Steigerung ein Sand-Ei im Sandnest mit dem Raubechsen-Baby, dann `wm:cleared` und die Endkarte
(beide Jungtiere auf dem Planeten, Mo, „Pocket Planet kostenlos spielen“, „Nochmal“). Mo taucht an beiden Nestern kurz
mit einer Sprechblase auf.

Wer nur zuschaut, sieht trotzdem alles: Der Tipp-Finger zeigt immer auf einen freien Pfeil (den ersten noch liegenden der
geprüften Lösung). Nach 6 s ohne Eingabe (nach eigenen Zügen 3,5 s) tippt die Anzeige selbst, und solange niemand
eingreift, spielt sie Pfeil für Pfeil im Abstand von 0,75 s weiter, damit die Kombi sichtbar wird. Ablauf beim Zuschauen
etwa 36 s, beim Spielen 25–35 s.

## Herkunft

- **Regeln** aus `scripts/ui/games/arrow_board.gd` (Strahl bis zum Rand, schräge Kreuzung im 2×2-Block, freier erster
  Fehlgriff, 1,2-s-Wiederholung, Herzen, zweite Chance, Kombi, Flugzeit 0,3 px/ms in 0,65–1,6 s) nach JavaScript übertragen.
- **Zeichnung** aus `arrow_draw.gd` (Schaft 0,1 Zellen mit hellem Kern, gekerbte Spitze, runde Ecken, Abheben mit
  `fly_ease`, lange auslaufende Spur, Funken, wärmere Farbe mit der Kombi, Aufleuchten der Silhouette) und Ablauf aus
  `egg_session.gd` (Knacken 1,5 s mit drei Rissen, Schalenhälften, Schlüpfen, Feuerwerk bei 1,9/2,3/2,75/3,3 s).
  Abweichung: Hinter den Pfeilen liegt die Silhouette zusätzlich mit einem Hauch Petrol, damit sie auf dem hellen Feld lesbar ist.
- **Level** vom Generator des Spiels (`tools/arrow-puzzle/lib`, nur gelesen) aus derselben Atlas-Silhouette wie
  `make_masks.py`, nur gröber gerastert (Langhals 14×12 Zellen, 14 Pfeile; Raubechse 11×10, 9 Pfeile), damit die
  Pfeile auf 320 px Breite fingergroß sind (Zelle 23–28 px). Jede Lösung wird beim Erzeugen und im Test nachgespielt.
- **Grafik** aus `assets/`: Hintergrund `hintergrund-leben`, Eier `ei-moos`/`ei-sand`, Nester `nest`/`nest-sand`,
  Jungtiere aus dem Tieratlas, Mo (`mo-staunend`, `mo-froh`), Tipp-Geste, Energiestern, Schrift Nunito; App-Symbol und
  Planetenbild (`pocket-planet-common/maps/planet-gruen-thumb.png`) aus diesem Repo.
- **Klänge**: die Pfeil-Klänge des Spiels (`arrow_*.ogg`, aus dem eigenen Wind Isle: Tap & Reveal, Wasseraufnahme CC0, siehe
  `assets/audio/sfx/QUELLEN-pfeile.md`) sowie `lifeform_new`, `card_appear`, `goal_done`, `ui_tap`, als MP3 mono 56 kbit/s.
- **Musik**: 34-s-Schleife aus „Where a Mythical Creature Lives – Instrumental“ von UniqueCreativeAudio (Pixabay
  Content License, im Spiel Radiosender 3 „Funkenflug“, `assets/audio/music/QUELLEN.md`), auf −36 LUFS (ffmpeg loudnorm),
  mit sich selbst überblendet.

## Bauen und prüfen

```powershell
python playables/src/pocket-planet-ei/build.py                 # Spielprojekt D:/Claude/Bridge (--game ändert es)
python playables/src/pocket-planet-ei/build.py --levels        # Masken + levels.json neu (braucht tsx, siehe make_levels.mts)
node --test playables/src/pocket-planet-ei/test.cjs            # POCKET_PLANET=<Spielprojekt> für den Abgleich mit den .gd-Dateien
```

`playables/src/pocket-planet-ei/qa-host.html` bettet die Anzeige wie das Werbemodul ein und protokolliert die Nachrichten
(Größen 320×568, 375×812, 740×360 u. a.). Direkt: `pocket-planet-ei.html?qa=auto` (spielt sofort selbst),
`?speed=0.5` (Zeitlupe), `?still=1` (ohne CSS-Übergänge, für Headless-Bilder), `window.__ppQA.state()` / `advance(s)` /
`free()` / `blocked()` / `point(id)`. `lang=de|en|es|fr|it|nl|pt` wählt die Sprache, sonst Gerätesprache mit Englisch als
Fallback. `muted=1` startet stumm. Ton erst nach einer Nutzeraktion; Stummschalten, Seitenwechsel und `wm:pause` stoppen
Klänge und Musik.

Ausgehend: `wm:ready` (`game: "pocket-planet-ei"`, nach dem ersten Bild, spätestens nach 300 ms), `wm:cleared` (einmal,
wenn das zweite Jungtier geschlüpft ist; `level: 2`, `moves`, `hatched: 2`) und `wm:cta` (Store-Ziel
`de.bridgeroyale.app`). Eingehend: `wm:mute` mit `muted`, `wm:pause`, `wm:resume` (Objekt oder JSON-Text). Ohne Host fällt
der Store-Knopf auf `mraid.open`, `FbPlayableAd.onCTAClick`, `dapi.openStoreUrl` und zuletzt `window.open` zurück.
Eingebettet entfällt der „Spielen“-Knopf oben und die Anzeigezeile (`wm-embed`), der JOCULUS-Schriftzug (`wm-brand`,
goldener Schein) steht unten. Die Anzeige vergibt selbst keine Belohnung und setzt keinen Schließen-Countdown.

Geprüft am 29.11.2026: 8 Testgruppen (Größe, keine externen Adressen, Brücke, sieben Sprachen, alle Bilder/Klänge,
Level = Generator-Ausgabe, Regeln der Anzeige spielen beide Lösungen durch, Konstanten gegen `arrow_board.gd`,
`arrow_draw.gd`, `egg_session.gd` und `balance.json`); in Headless-Chrome in Echtzeit ein Zuschau-Durchlauf (Endkarte nach
~36 s, keine Konsolenfehler) und ein Durchlauf mit echten Touch-Eingaben (Ei antippen, blockierter Pfeil → freier
Fehlgriff, zweiter → Herz weg, dann alle Pfeile, `wm:cleared`); im iframe `wm:ready`, `wm:cleared`, `wm:cta`,
`wm:mute`, `wm:pause`, `wm:resume` als Text; Bilder 320×568, 375×812, 740×360 und eingebettet. Die native Android-WebView
muss zusätzlich auf einem Gerät geprüft werden.

## Einbinden

Noch in keiner Config. Vorschlag für `creatives`:

```json
{
  "id": "pocket-planet-ei-playable",
  "kind": "game",
  "title": { "de": "Pocket Planet", "en": "Pocket Planet" },
  "tagline": { "de": "Pfeile wegtippen, Ei knacken, Jungtier schlüpfen lassen – direkt hier.", "en": "Tap the arrows away, crack the egg and meet the hatchling – right here." },
  "icon": "https://patrickuhl1988.github.io/Werbung/images/icons/pocket-planet.png",
  "media": {
    "portrait": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/pocket-planet-ei.html" },
    "landscape": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/pocket-planet-ei.html" }
  },
  "target": { "android": "de.bridgeroyale.app" },
  "accent": "#F5C657",
  "status": "live",
  "tags": ["playable", "puzzle"]
}
```

In `pocket-planet-playables` (die Auswahl in Pocket Planet selbst) nicht eintragen, sonst wirbt die App für sich selbst. Playables nie über jsDelivr oder
raw.githubusercontent.com laden (liefern `text/plain`).
