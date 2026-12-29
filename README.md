# Werbung – Medien für das Werbemodul

Inhalt dieses Repos 1:1 hochladen (Ordnerstruktur beibehalten). Die Apps laden die Dateien über jsDelivr:

    mediaBase: https://cdn.jsdelivr.net/gh/patrickuhl1988/Werbung@main/

- `videos/`  In-App-Fassungen der Werbevideos (720p, volle Länge, ~1 MB) – `<id>-hoch.mp4` / `<id>-quer.mp4`
- `images/`  Website-Anzeigen als Standbild (JPG) – `<id>-hoch.jpg` / `<id>-quer.jpg` (Reserve; im Katalog laufen die Websites als Video mit Musik)
- `posters/` Standbilder, die vor dem Videostart gezeigt werden

Dateinamen = Katalog-IDs aus `core/catalog.ts` des Werbemoduls. Neue Medien: Datei mit passendem Namen hier ablegen,
Eintrag im Katalog – kein App-Update nötig (jsDelivr cacht bis zu 7 Tage; Änderung an bestehenden Dateien greift daher verzögert).

## playables/ – eingebettet ohne eigene Install-Leiste

In der App zeichnet das Werbemodul Icon, Titel, Tagline, Store-Knopf und „Weiter“ selbst unter die Demo.
Läuft eine spielbare Anzeige eingebettet (iframe oder Android-WebView), blendet sie deshalb ihren eigenen
Store-Knopf, die Zeile „Spielbare Anzeige · JOCULUS“ und das Label „Spielbare Werbung“ aus; das Spielfeld
bekommt den Platz. Direkt im Browser geöffnet bleibt alles sichtbar. Endbildschirme behalten ihren Knopf.
`?chrome=1` erzwingt die volle Fassung, `?chrome=0` die eingebettete. Der Block steht zwischen
`<!-- wm-embed -->` und `<!-- /wm-embed -->` im `<head>` jeder Anzeige (und in `src/*/template.html`).

## NULLWEAVE (29.11.2026)

Das alte Null-Weave-Tower-Defense gibt es nicht mehr; `de.patrickuhl.nullweave` ist jetzt das Survivor-Roguelike
NULLWEAVE. Die vier alten Bilder (`kampagne-null-weave_*`, `campaign-2026-09-23/*Null-Weave*`) und das Creative
`nullweave` sind aus Repo und allen Configs entfernt. Neu: zwei spielbare Anzeigen
(`playables/nullweave-schlinge.html`, `playables/nullweave-boss.html`), siehe `playables/nullweave-README.md`.

## Review der spielbaren Anzeigen (08.12.2026)

Alle 38 Playables durchgespielt und mit Schulnoten bewertet. In allen Configs, die Playables auswählen
(`*-playables-config.json` sowie arrow-puzzle, claw-machine-heroes, kettro, lumenfall, wuerfel-dungeon, zip):

- **Reserve** (aus `selectedIds` entfernt, Eintrag unter `creatives` bleibt – zum Reaktivieren einfach die ID
  wieder in `selectedIds` eintragen): `tower100-schraeglage`, `sonaris`, `pocket-planet-ei`, `drop-match`,
  `pop-order`, `silk-flow-set-sails` (jeweils `-playable`).
- **2× so häufig** (ID steht zweimal in `selectedIds`; bei `rotation: "random"` zählt jeder Eintrag als eigenes
  Los): `arrow-puzzle-xmas-tree`, `muehle-meister`, `muehle-partie`, `dame-partie`, `wuerfel-dungeon`,
  `nullweave-schlinge`, `nullweave-boss`. Der ältere Godot-Ersatz `house_ads.gd` (Calm Arrow Puzzle) wertet
  Doppelte nicht doppelt – dort ändert sich nur die Reserve.

## Review der spielbaren Anzeigen (27.12.2026)

Zweite Runde über alle 80 Playables, Noten stehen als `_note` am Creative (vom Werbemodul ignoriert). Umgesetzt in den
28 Configs, die Playables führen (nicht in `claw-machine-heroes-werbe-config.json`, Werbemodul 1.0.0):

- **Reserve:** `plush-parade-playable`.
- **2× so häufig:** `dame-meister-playable` (wo sie eingetragen ist).
- **Wieder 1×:** `turnstone-kaskade`, `turnstone-partie`, `turnstone-reise` (Note 4).
- **Neu aktiv:** `halt-still-gesicht`, `-nase`, `-ruecken` (1×) und `halt-still-vulkan` (2×), Store-Ziel
  `de.patrickuhl.dropandmatch`; nicht in `halt-still-playables-config.json` und `drop-match-playables-config.json` (eigene App).
- **Kettro `rewarded`:** die sechs Reserve-Anzeigen vom 08.12.2026 und Plush Parade entfernt, Halt still! ergänzt (auch bei Zip).
- **Bellmoor (alle sechs Anzeigen):** Fundstücke gut doppelt so groß und passend hingestellt, weil sie auf dem Handy viel zu
  klein waren. Größe und Platz stehen in der Tabelle `PLACE` in `playables/src/bellmoor*/template.html`.

## Review der spielbaren Anzeigen (28.12.2026)

Dritte Runde, 75 Noten als `_note` am Creative. Umgesetzt in den Configs, die Playables führen:

- **Reserve:** `silk-flow-light-seed`, `silk-flow-mirror-light`, `tower100`, `arrow-puzzle-reverse`, `wuerfel-dungeon`,
  `fundfieber` (jeweils `-playable`, auch aus `rewarded`).
- **4× so häufig:** `koeniginnen-playable`. **2×:** `pocket-planet`, `wuerfel-dungeon-heldenwahl`, `claw-machine-heroes`,
  `pablo-strand`, `pablo-welttournee` (wo sie eingetragen sind).
- **Neu aktiv:** `kettro-gauli-level1` und `kettro-waschbaer-level2` in 26 Configs (nicht in Kettro/Zip, eigene App). Store-Ziel
  `de.patrickuhl.zip`, Symbol `images/icons/gauli.png`. Der Store-Name ist „Gauli“, deshalb steht er jetzt auch in der Waschbär-Anzeige.
- **Neu aktiv, nur in Gezinkt:** `null-signal-welle`, `-lanze`, `-arsenal`. NULL SIGNAL ist ab 16 (USK), fast alle anderen Apps
  sind ab 0. Google Play verlangt Anzeigen, die zur Altersfreigabe der App passen, in der sie laufen.
- **NULLWEAVE:** Nach der ersten Berührung verschwindet die Zeigehand, und der Ring bleibt am Druckpunkt stehen.
- **Neu gestaltet (29.12.2026):** Ludo Pop (3), Turnstone (3), Claw Machine Heroes. Die Noten vom 28.12. gelten für die alten Fassungen.

## Ton startet von selbst (28.12.2026)

36 Anzeigen warteten mit dem Ton bis zur ersten Berührung (Bellmoor 6, Gezinkt 3, Halt still! 4, Ludo Pop 3, Pocket Planet 7,
Rabauken Open 6, Stromauf 3, Würfel-Dungeon-Heldenwahl, Wind-Isle-Modi 3). In der App starten sie ihn jetzt selbst
(`wm-autoplay`, Funktion `wmAuto`):

- Schickt die App `wm:mute` mit `muted: false`, läuft der Ton sofort. Mit `muted: true` bleibt es still, bis sie `false` schickt.
- Meldet sich die App nicht, startet er 0,5 s nach `wm:ready`.
- Direkt im Browser gilt weiter: erst nach der ersten Berührung (Browser-Regel).
- Ebenso der Musik-Baustein `joculus-music` in 26 weiteren Anzeigen (u. a. Pizza Mafia, Silk Flow, Sort Rush, TOWER 100, Turnstone):
  startet bei `muted: false` sofort, ohne Meldung der App 1 s nach dem Laden. Quellen mit eigenem Baustein sind mitgeändert.
- Ebenso `dame-partie` und die sechs QuizNova-Anzeigen (dort werden Musik und Effekte zusammen geweckt).
- In allen 29 Configs mit spielbaren Anzeigen steht dafür `muted: false`. Neue Configs bitte genauso anlegen.

Die drei Wind-Isle-Modi hatten keine Musik und spielen jetzt das Stück aus `arrow-puzzle-fox.html` (Block `joculus-music`). Ihre
Quelle liegt im Spielprojekt; wer dort neu baut, muss den Block wieder einsetzen. Die übrigen Quellen unter `playables/src` sind
mitgeändert, die fertigen Dateien wurden direkt geändert und nicht neu gebaut.

## Turnstone – Reversi (08.12.2026)

Drei spielbare Anzeigen (`playables/turnstone-partie.html`, `turnstone-kaskade.html`, `turnstone-reise.html`), eingetragen
in allen 24 Configs mit spielbaren Demos, siehe `playables/turnstone-README.md`.

## Ludo Pop (08.12.2026)

Ludo Pop ersetzt Pop Order (`com.patrickuhl.poporder`, ab 3.0.0). Drei spielbare Anzeigen, jeweils eine echte Partie
gegen den Computer: `playables/ludo-pop-klassisch.html` (Endspurt), `playables/ludo-pop-turbo.html` (2 Figuren,
2 Würfel), `playables/ludo-pop-jahrmarkt.html` (Rutsche, Karussell & Co.), siehe `playables/ludo-pop-README.md`.
Eingetragen als `ludo-pop-klassisch-playable`, `ludo-pop-turbo-playable`, `ludo-pop-jahrmarkt-playable` in allen
24 Configs mit spielbaren Demos (inkl. `reversi-playables-config.json`; Kettro und Zip auch `rewarded`), nicht in
`pop-order-playables-config.json` (eigene App) und nicht in `claw-machine-heroes-werbe-config.json`. Bis Ludo Pop im
Store ist, führt der Store-Knopf noch zur alten Pop-Order-Fassung.
Note der drei Anzeigen: unbekannt – noch nicht bewertet (Feld `_note` am Creative, vom Werbemodul ignoriert).

## Würfel Dungeon – Helden (09.12.2026)

Drei weitere spielbare Anzeigen für Würfel Dungeon (`com.patrickuhl.wuerfeldungeon`), jede mit einem anderen Helden:
`playables/wuerfel-dungeon-waechter.html` (Wächter, Upgrade „Eherne Mauer“, Schildstoß gegen den Moosgolem, dann
Eisenmaul), `playables/wuerfel-dungeon-wanderer.html` (Wanderer, Alles-auf-Angriff und Glückswurf gegen Rostratte,
Flüsterling und Würfelfresser) und `playables/wuerfel-dungeon-heldenwahl.html` (Heldenwahl vor dem Endboss „Das Auge
der Sechs“), siehe `playables/wuerfel-dungeon-helden-README.md`. Eingetragen als `wuerfel-dungeon-waechter-playable`,
`wuerfel-dungeon-wanderer-playable`, `wuerfel-dungeon-heldenwahl-playable` in allen 24 Configs mit spielbaren Demos
(Kettro und Zip auch `rewarded`), nicht in `wuerfel-dungeon-werbe-config.json` (eigene App) und nicht in
`claw-machine-heroes-werbe-config.json`. Die alte Anzeige `wuerfel-dungeon-playable` bleibt unverändert.
Note der drei Anzeigen: unbekannt – noch nicht bewertet (Feld `_note` am Creative).

## QuizNova – fünf Spiel-Look-Anzeigen (09.12.2026)

Fünf weitere spielbare Anzeigen für QuizNova (`de.uhl.quiznova`), jede mit einer anderen Spielart aus dem Spiel:
`playables/quiznova-wow.html` (Klassisch, „Unglaublich, aber wahr?“), `playables/quiznova-blitz.html` (Blitzrunde, +3 s
pro richtiger Antwort), `playables/quiznova-wo-bin-ich.html` (Bildrätsel mit Hinweisen), `playables/quiznova-zoom.html`
(Zoom-Detektiv, Familien-Motiv) und `playables/quiznova-joker.html` (3 Leben und vier Joker), siehe
`playables/quiznova-varianten-README.md`. Eingetragen als `quiznova-wow-playable`, `quiznova-blitz-playable`,
`quiznova-wo-bin-ich-playable`, `quiznova-zoom-playable`, `quiznova-joker-playable` in allen 24 Configs mit spielbaren
Demos außer QuizNova selbst (Kettro und Zip auch `rewarded`). Die alte Anzeige `quiznova-playable` bleibt unverändert.
Note der fünf Anzeigen: unbekannt – noch nicht bewertet (Feld `_note` am Creative).

## Pocket Planet – Runde 2 (10.12.2026)

Fünf neue spielbare Anzeigen für Pocket Planet (`de.bridgeroyale.app`), alle unter 800 KB, mit Musik und Klängen aus
dem Spiel (stumm bis zum ersten Tippen), eigenem Hoch- und Querformat und sieben Sprachen:

- `playables/pocket-planet-evolution.html` – Bauplan-Karten wählen: Fisch oder Qualle bis Feuerhüter oder
  Neandertaler, am Ende wächst das erste Dorf.
- `playables/pocket-planet-feuer.html` – Waldbrand: Regenwolke über die Flammen ziehen, Tiere retten, das Land wächst nach.
- `playables/pocket-planet-fluss.html` – einen Fluss von der Quelle zum See zeichnen, das Tal wird grün, dann das Dorf.
- `playables/pocket-planet-meteor.html` – Meteor-Schleuder: Eiskomet, Fels-Meteorit und Lebensfunke machen aus dem
  kahlen Fels einen lebendigen Planeten.
- `playables/pocket-planet-tiefsee.html` – Mo in der Tauchkugel bis zu den Schwarzen Rauchern lenken und
  Tiefseewesen finden.

Je ein README neben der Anzeige. Gebaut mit dem gemeinsamen Baukasten in `playables/src/pocket-planet-common/`
(`kit.py`, `kit.js`, `kit.css`, `kit-head.html`, Prüfung `kit-qa.cjs`). Eingetragen mit
`add_runde2_to_configs.py` als `pocket-planet-{evolution,feuer,fluss,meteor,tiefsee}-playable` in allen 24 Configs
mit spielbaren Demos (Kettro und Zip auch `rewarded`), nicht in `pocket-planet-playables-config.json` (eigene App)
und nicht in `claw-machine-heroes-werbe-config.json`. Note: unbekannt – noch nicht bewertet (Feld `_note`).

## Pablo: Beat Runner (16.12.2026)

Zwei spielbare Anzeigen für den Runner mit Pinguin Pablo (`de.patrickuhl.feierabendrush`, früher Feierabend Rush):
`playables/pablo-strand.html` (Strand-Beatlauf mit geführtem Springen/Doppelsprung/Rutschen, Bass-Drop, Ziel-Bühne)
und `playables/pablo-welttournee.html` (Strand → Neon-Nachtmarkt → Mondstation, Remix-Karte nach jeder Welt), siehe
`playables/pablo-README.md`. Eingetragen als `pablo-strand-playable` und `pablo-welttournee-playable` in allen 23
Configs mit spielbaren Demos (Kettro und Zip auch `rewarded`), nicht in `feierabend-rush-playables-config.json`
(eigene App). Symbol `images/icons/pablo-beat-runner.png`. Note: unbekannt – noch nicht bewertet.

## Pizza Mafia: Quattro (24.12.2026)

Drei spielbare Anzeigen für das Vier-gewinnt-Roguelite (`com.pizzamafia.famiglia`):
`playables/pizza-mafia-coup.html` (Partie gegen Luigi, erster Stein löst Kette ×2 aus),
`playables/pizza-mafia-tagescoup.html` (drei Ein-Stein-Rätsel: Doppel-Coup, Chili-Kette, Goldstück) und
`playables/pizza-mafia-boss.html` (Donna Quattro Stagioni: Regelbruch, Reliktwahl, Villa mit Spezialsteinen), siehe
`playables/pizza-mafia-README.md`. Eingetragen als `pizza-mafia-coup-playable`, `pizza-mafia-tagescoup-playable` und
`pizza-mafia-boss-playable` in allen 25 Configs mit spielbaren Demos (Kettro und Zip auch `rewarded`), nicht in
`pizza-mafia-playables-config.json` (eigene App). Symbol `images/icons/pizza-mafia.png`. Note: unbekannt – noch nicht
bewertet.

## Rabauken Open (24.12.2026)

Drei spielbare Anzeigen für das Arcade-Tennis (`de.lumenfall.app`, früher Candlerift):
`playables/rabauken-open-match.html` (Juna gegen Timo auf dem Dorfplatz, ein Spiel ab 15:15, Spezialschlag),
`playables/rabauken-open-dosen.html` (sechs Dosentürme mit neun Bällen abräumen) und
`playables/rabauken-open-spezial.html` (Figur wählen, Stern antippen, Spezialschlag gegen Oma Hilde), siehe
`playables/rabauken-open-README.md`. Eingetragen als `rabauken-open-match-playable`, `rabauken-open-dosen-playable`
und `rabauken-open-spezial-playable` in allen 25 Configs mit spielbaren Demos (Kettro und Zip auch `rewarded`),
nicht in `lumenfall-werbe-config.json` (eigene App). Symbol `images/icons/rabauken-open.png`.
Note: unbekannt – noch nicht bewertet. Die ältere Anzeige `candlerift-playable` (gleiches Store-Ziel, altes Spiel)
ist seit 24.12.2026 in allen 24 Configs in Reserve: aus `selectedIds` entfernt (bei Kettro auch aus `rewarded`),
der Eintrag unter `creatives` und `playables/candlerift.html` bleiben.

### Rabauken Open – drei neue Plätze (24.12.2026)

Auf der [Dorfkirmes](https://patrickuhl1988.github.io/Werbung/playables/rabauken-open-kirmes.html?lang=de)
trifft Timo goldene Ballons. Auf dem [Feuerwehrhof](https://patrickuhl1988.github.io/Werbung/playables/rabauken-open-feuerwehr.html?lang=de)
lädt Juna ihren Spezialschlag mit Wassertreffern auf. Im [Sägewerk](https://patrickuhl1988.github.io/Werbung/playables/rabauken-open-saegewerk.html?lang=de)
entscheidet das Timing, ob Brunhild die richtige Rollenbahn trifft.

Die drei Anzeigen nutzen die Platzmusik aus dem Spiel und zusätzliche Geräusche für Ballons, Wasser und Holz.
Sie laufen unter `rabauken-open-{kirmes,feuerwehr,saegewerk}-playable` in den 26 Konfigurationen, in denen auch
das erste Set aktiv ist. Dazu gehören die Belohnungslisten von Kettro und Zip. Die eigenen Konfigurationen
`rabauken-open-playables` und `lumenfall-werbe` sowie der alte Claw-Machine-Build bleiben ausgenommen.
Näheres zu Steuerung, Musik und Tests steht in der [Anleitung](playables/rabauken-open-README.md).

## Tile Reef – Stromauf Poker (24.12.2026)

Drei spielbare Anzeigen für das Poker-Kartenspiel mit dem Flussdampfer (`de.patrickuhl.tiefseetempel`):
`playables/stromauf-volldampf.html` (Kernregel in drei Flusskurven: zwei Karten mitnehmen, drei spielen),
`playables/stromauf-werft.html` (Bauteil wählen, an den Dampfer schrauben, Bonus-Kette) und
`playables/stromauf-blatt.html` („Welche Karte fehlt?“, vier Runden bis zum Royal Flush), siehe
`playables/stromauf-README.md`. Eingetragen mit `playables/src/stromauf/add_to_configs.cjs` als
`stromauf-{volldampf,werft,blatt}-playable` in allen 25 Configs mit spielbaren Demos (Kettro und Zip auch `rewarded`),
nicht in `tiefsee-tempel-playables-config.json` (eigene App) und nicht in `claw-machine-heroes-werbe-config.json`.
Symbol `images/icons/stromauf.png`. Note: unbekannt – noch nicht bewertet.

## NULL SIGNAL (27.12.2026)

Drei spielbare Anzeigen in 16:9 und 9:16 (je Datei beide Fassungen) für den Ego-Shooter (`com.nullsignal.prototype`):
`playables/null-signal-welle.html` (Stellung halten, Wolfsrudel, Panzerkoloss),
`playables/null-signal-lanze.html` (Zielfernrohr, bis zu drei Gegner mit einem Schuss) und
`playables/null-signal-arsenal.html` (Waffe und Power-ups wählen, dann der Titan), siehe
`playables/null-signal-README.md`. Eingetragen seit 28.12.2026 nur in
`lucky-catch-playables-config.json` (Gezinkt, ebenfalls USK 16). Symbol `images/icons/null-signal.png`.

Im Spiel NULL SIGNAL selbst (`config/null-signal-werbe-config.json`) laufen seit 27.12.2026 nur noch Anzeigen mit echtem
16:9-Bild unter `media.landscape`, weil das Spiel nur im Querformat läuft. Ab dem nächsten App-Build prüft das Spiel das auch
selbst: falsche Bildformate werden übersprungen, spielbare Anzeigen brauchen zusätzlich den Tag `16:9`.

## Gezinkt – Poker mit Tricks (27.12.2026)

**Seit 29.12.2026 überall in Reserve:** Gezinkt ist ab 16 (USK), alle 27 Apps mit diesen Anzeigen sind darunter. Nur in Apps ab 16
wieder auswählen und `add_to_configs.cjs` dafür nicht einfach erneut ausführen, es trägt die Anzeigen wieder überall ein.

Drei spielbare Anzeigen für das Märchenwirtshaus-Poker (`com.patrickuhl.luckycatch`, früher Lucky Catch und Plush Parade):
`playables/gezinkt-aermel.html` (die richtige Karte gegen das Ass im Ärmel tauschen), `playables/gezinkt-marken.html`
(Rückseiten der Hexe lesen, mitgehen oder aussteigen) und `playables/gezinkt-falschspieler.html` (Wer hat im Dunkeln eine
Karte getauscht?), siehe `playables/gezinkt-README.md`. Eingetragen mit `playables/src/gezinkt/add_to_configs.cjs` als
`gezinkt-{aermel,marken,falschspieler}-playable` in allen 27 Configs mit spielbaren Demos (Kettro und Zip auch `rewarded`),
nicht in `lucky-catch-playables-config.json` (eigene App) und nicht in `claw-machine-heroes-werbe-config.json`.
Symbol `images/icons/gezinkt.png`. Note: unbekannt – noch nicht bewertet.

Die älteren Plush-Parade-Anzeigen (gleiches Store-Ziel, altes Spiel) sind seit 27.12.2026 in Reserve: `plush-parade-playable`
in 27 Configs (bei Kettro auch aus `rewarded`), `plush-parade-bild-1` und `plush-parade-bild-2` in 21 Configs aus `selectedIds`
entfernt (`playables/src/gezinkt/retire_plush_parade.cjs`). Die Einträge unter `creatives`, `playables/plush-parade.html` und die
Bilder bleiben. Die Plüsch-Demos von Sort Rush und Silk Flow bewerben andere Spiele und sind davon nicht betroffen.

## config/ – Werbeeinstellungen pro Spiel

### Kampagne vom 23.09.2026

Alle 19 Configs außer `muehle-werbe-config.json` bewerben Bridge Royale, Kettro (`zip`),
Nova Knock, Null Weave (seit 29.11.2026 entfernt, siehe unten), Pop Order, Seifen Atelier, Sort Rush, Tiefsee Tempel und Würfel Dungeon.
Jede Spiel-ID kommt einmal in `selectedIds` vor; `rotation: "random"` wählt gleichverteilt.
`excludeSelf: true` bleibt aktiv: pro Anzeige 1/8 für die übrigen Spiele in einer der neun
beworbenen Apps, sonst 1/9. Auslöser, Wartezeiten und Werbehäufigkeit bleiben unverändert.

Die 19 unveränderten PNG-Originale liegen unter `images/campaign-2026-09-23/`.
Die Configs verwenden vollständige `raw.githubusercontent.com`-Bildadressen mit neuen
Dateipfaden. Dadurch umgehen diese Anzeigen den bisherigen jsDelivr-Mediencache und
benötigen keine sieben Tage Wartezeit. Die Apps müssen die neue Remote-Config beim
nächsten Online-Start laden; der bestehende Config-Cache kann bis zu fünf Minuten dauern.
Bereits laufende oder offline gestartete Apps behalten bis zum nächsten Abruf ihren Stand.

Bridge, Kettro, Nova Knock, Tiefsee Tempel und Würfel Dungeon besitzen Hoch- und Querformat.
Pop Order und Seifen Atelier
verwenden dort ihr zweites Hochformatmotiv, Sort Rush dasselbe Hochformatbild. Das Modul
stellt diese Bilder vollständig mit `contain` und Hintergrund dar; sie werden nicht beschnitten.
Die beiden zusätzlich hochgeladenen Tiefsee-Motive bleiben als Reserve verfügbar.

Eine JSON-Datei je App. Die App lädt ihre Datei bei jedem Start (raw.githubusercontent.com, Cache 5 Minuten) und
merkt sich die zuletzt geladene Fassung für Starts ohne Netz. Änderungen hier wirken also ohne neuen Build.

| Datei | App | Adresse in der App |
|---|---|---|
| `config/muehle-werbe-config.json` | Mühle Meister | `https://raw.githubusercontent.com/patrickuhl1988/Werbung/main/config/muehle-werbe-config.json` |
| `config/dame-werbe-config.json` | Dame Meister | `https://raw.githubusercontent.com/patrickuhl1988/Werbung/main/config/dame-werbe-config.json` |
| `config/lucky-catch-werbe-config.json` | Lucky Catch | `https://raw.githubusercontent.com/patrickuhl1988/Werbung/main/config/lucky-catch-werbe-config.json` |
| `config/quiznova-werbe-config.json` | QuizNova | `https://raw.githubusercontent.com/patrickuhl1988/Werbung/main/config/quiznova-werbe-config.json` |
| `config/arrow-puzzle-werbe-config.json` | Arrow Puzzle | `https://raw.githubusercontent.com/patrickuhl1988/Werbung/main/config/arrow-puzzle-werbe-config.json` |
| `config/sort-rush-werbe-config.json` | Sort Rush | `https://raw.githubusercontent.com/patrickuhl1988/Werbung/main/config/sort-rush-werbe-config.json` |
| `config/kiosk-simulator-werbe-config.json` | Kiosk Simulator | `https://raw.githubusercontent.com/patrickuhl1988/Werbung/main/config/kiosk-simulator-werbe-config.json` |
| `config/calm-arrow-puzzle-playables-config.json` | Calm Arrow Puzzle (ab Build mit Plugin `NeonAds`) | `https://raw.githubusercontent.com/patrickuhl1988/Werbung/main/config/calm-arrow-puzzle-playables-config.json` |
| `config/pocket-planet-playables-config.json` | Pocket Planet (Paket `de.bridgeroyale.app`, ab Build mit Plugin `Werbung`; nur spielbare HTML-Anzeigen) | `https://raw.githubusercontent.com/patrickuhl1988/Werbung/main/config/pocket-planet-playables-config.json` |
| `config/sort-rush-playables-config.json` | Sort Rush (ab 1.18.0; nur spielbare HTML-Anzeigen – ältere Builds lesen weiter `sort-rush-werbe-config.json`) | `https://raw.githubusercontent.com/patrickuhl1988/Werbung/main/config/sort-rush-playables-config.json` |
| `config/reversi-playables-config.json` | Turnstone – Reversi (Paket `com.pitbreakers.game`, freiwillige Belohnungsanzeigen, Freigabe nach 5 Sekunden) | `https://raw.githubusercontent.com/patrickuhl1988/Werbung/main/config/reversi-playables-config.json` |
| `config/halt-still-playables-config.json` | Halt still! (Godot, Paket `de.patrickuhl.dropandmatch`, ab versionCode 23; nur spielbare HTML-Anzeigen, nach jedem fertigen Abend ein Block – ältere Builds lesen weiter `drop-match-playables-config.json`) | `https://raw.githubusercontent.com/patrickuhl1988/Werbung/main/config/halt-still-playables-config.json` |
| `config/rabauken-open-playables-config.json` | Rabauken Open (Paket `de.lumenfall.app`, ab Build mit Plugin `Werbung`; nur spielbare HTML-Anzeigen, nach jedem Spiel. Alte Candlerift-Versionen lesen weiter `lumenfall-werbe-config.json`) | `https://raw.githubusercontent.com/patrickuhl1988/Werbung/main/config/rabauken-open-playables-config.json` |
|  | Tiefsee-Tempel (Deep Sea Temple) |  |
|  | Bridge Royale |  |
|  | LUMENFALL |  |
|  | Pop Order |  |
|  | Seifen Atelier (Soap Atelier) |  |
|  | SONARIS |  |
|  | NOVA KNOCK |  |
|  | Drop’n Match |  |
|  | NULLWEAVE |  |
|  | Zip |  |
|  | Würfel Dungeon |  |
|  | Königinnen |  |

Was sich einstellen lässt (alle Felder optional, fehlende behalten ihren Wert in der App):

- `enabled` – Hauptschalter (`false` = keine Werbung)
- `selectedIds` – welche Anzeigen, in dieser Reihenfolge (IDs aus dem Katalog: `muehle-meister`, `dame-meister`,
  `lucky-catch`, `tiefsee-tempel`, `quiznova`, `tvfussball`, `tvkinderprogramm`, `gta6guide`, `joker-studios`, …)
- `defaultUnlockSeconds` – Sekunden bis „Weiter“
- `sequenceLength` – Anzeigen pro Block, `rotation` – `sequential` oder `random`
- `trigger.everyGames` – nach jedem N-ten Spiel; `trigger.gameEndBehavior` `onDismiss` (erst nach Verlassen des
  Endbildschirms) oder `immediate`; `trigger.dismissMinSeconds` – Mindestzeit auf dem Endbildschirm
- `frequencyCapMinutes` – Mindestabstand zwischen zwei Blöcken, `graceGames` – werbefreie erste Spiele
- `muted` – Videos stumm starten

Falscher Typ (Text statt Zahl, unbekannter Modus) → das Feld wird ignoriert, der Rest gilt. Zahlen außerhalb des
erlaubten Bereichs werden auf die Grenze gesetzt (z. B. `everyGames: -5` → 1, `dismissMinSeconds: 99999` → 600).
JSON vor dem Speichern prüfen (z. B. jsonlint.com) – ein fehlendes Komma
macht die ganze Datei unlesbar, dann bleibt in der App der bisherige Stand.
