# Drop & Match – spielbare Anzeige

Live (nach dem Hochladen): https://patrickuhl1988.github.io/Werbung/playables/drop-match.html

Eine eigenständige HTML-Datei (~545 KB), ohne externe Bibliotheken, Nachladen oder Tracking. Gespielt wird
**Level 6 „Schatzsuche“** der Kampagne, so wie es im Spiel aussieht, klingt und sich anfühlt: sechs Säulen mit
15 Bällen in vier Farben, drei Röhren, darin ein Überraschungsball, ein Schatz und ein Ball in einer Seifenblase.
Nur der unterste Ball einer Säule lässt sich antippen; ein Tipp auf einen hinteren Ball derselben Farbe nimmt die
davor mit (Kette). Jede Röhre nimmt die Farbe ihres ersten Balls an und fasst drei; drei gleiche lösen sich auf.
Sind alle Bälle sortiert, ist das Level geschafft; passt kein Ball mehr, ist es eine Sackgasse. Ablauf für
aufmerksame Spieler etwa 20–30 s (14–15 Tipps), dazu „Level geschafft!“ mit Sternen und Punkten als Endkarte.

Warum Level 6: ein echtes frühes Level (Kapitel 1) mit vier Farben, in dem man sich wirklich festfahren kann –
zufällige Züge enden in ~14 % der Partien in der Sackgasse, in Level 1 und 7 ist das gar nicht möglich. Es ist
kurz, mit drei Sternen lösbar (bester Lauf 4350 Punkte ohne Bonus, ★★★ ab 3400) und zeigt nebenbei drei Ballarten
des Spiels.

Wer nur zuschaut, sieht trotzdem alles: Nach 5 s ohne Eingabe zeigen Ring und Hand aus dem Tutorial des Spiels
auf einen sicheren Zug, gut 2 s später wird er gespielt; danach alle ~2 s der nächste, bis die Endkarte kommt
(~35 s). Gewählt wird nur, was der Löser als sicher ausweist (nach dem Zug geht das Feld noch auf), davon der Zug
mit den meisten Punkten – der Selbstlauf schafft drei Sterne. Jede Berührung übernimmt sofort.

App: Drop & Match (`de.patrickuhl.dropandmatch`).

## Was aus dem Spiel stammt

- **Level:** Felder aus `www/js/levels.js` (Level 6), Thema „Schatzsuche“ und Sonderbälle (Überraschungsball,
  Seifenblase, Schatz) aus `www/js/kapitel.js`, Sternschwellen 2600/3400 aus `LEVEL_ZIELE` nach `KAPITEL_ZIELE`.
- **Regeln** aus `www/js/game.js`: `tippe`/`spieleZug`/`legeZustand` (unterster Ball, Kette `kettenLaenge`,
  Zielröhre wie `findTargetCup`: angefangene Röhre derselben Farbe, sonst die linke leere), `CUP_CAPACITY = 3`,
  drei Röhren, Auflösung bei drei gleichen, Sieg bei leerem Feld, Sackgasse wie `checkEnd`/`anyLegalMove`.
  Seifenblase: der erste Tipp lässt sie platzen und zählt nicht als Zug. Überraschungsball und Schatz zeigen hinten
  nur ein Fragezeichen. „Zug zurück“ und „Tipp“ je dreimal wie im Spiel.
- **Punkte:** 100 × Kombi × (1 + freie Röhren), Kombi läuft weiter, wenn die nächste Auflösung binnen drei Zügen
  kommt, Kaskade (Auflösung im direkt folgenden Zug) +50 %, Levelbonus 1000, Sterne aus den Punkten ohne Bonus,
  Schatz +3 💧.
- **Aussehen:** die CSS-Regeln des Spielbildschirms, aus dem laufenden Spiel gezogen (`extract-css.cjs` →
  `game.css`, Original-Regeln aus `www/css/style.css`, `ui-a.css`, `ui-clean.css`, `spiel-neu.css` …) samt
  Ballzeichnung (Skin „Standard“), Glasröhren, Kulisse `kapitel-0` (Kapitel 1) und `sieg`, Schriften wie im Spiel
  (Systemschriften, das Spiel bindet keine eigenen ein).
- **Rückmeldungen** aus `game.js`: Einzug der Säulen, Flugbahn mit Schweif, Nachrutschen, Landering, Auflösung mit
  Blitz, Ring, Funken und Energie zur Punktzahl, Feuerwerk, Zurufe („Sauber!“, „Stark!“ …), Punkte mit „sauber ×n“,
  Kombi-Abzeichen und -Ring, „Auflösung jetzt: ×n“, Sternleiste mit „Noch n bis ★★“, Warnung „Noch n Züge
  möglich“, Kaskaden-Hinweis, Ablehnung (Wackeln, Röhren-Abwehr), Schlussfeuerwerk, Siegkarte mit hochzählender
  Punktzahl und Sternen, Sackgassen-Karte „Sackgasse!“ mit „↻ Nochmal“.
- **Texte:** alle Spieltexte Deutsch und Englisch aus `www/js/i18n.js` (Titel, HUD, Tutorial „Schritt n von 3“,
  Zurufe, Sieg- und Sackgassen-Karte); nur Store-Knopf, Endkartensatz und Bedienhilfen sind eigene Texte.
- **Klänge:** 14 Effekte aus `www/audio/sfx_*.wav` (kleine Mono-MP3) mit Varianten, Streuung, Kettenleiter und
  Match-Tonleiter wie `audio.js`; Kapitelmusik `music_k0.mp3` unverändert, leise (~ −36 LUFS) in Schleife.
- **Store-Symbol:** `store/dropn match appsymbol.png` (Lumi).

## Was vereinfacht ist

- Nur Level 6, kein Levelwechsel. Kein Kapitelziel und Mini-Ziel („eine Kombi ×2“, „Grün zuerst lösen“), keine
  Notfall-Röhre (im Spiel einmal je Level vor der Sackgasse), keine Tropfen-Kasse, kein Glücksrad, keine Held:innen
  am Brett, keine Haptik-Einstellungen; Vibration nur nach einer Berührung.
- Statt Zurück- und Pause-Knopf stehen oben Ton und „Level neu starten“. Das Tutorial zeigt drei Sätze des echten
  Tutorials als Sprechblase, ohne das Feld abzudunkeln.
- Querformat ist eigenes Layout (Feld links, Kopf, Punkte, Hilfen und Store-Knopf rechts); das Spiel selbst ist
  nur fürs Hochformat gebaut.
- Der Kaskaden-Hinweis erscheint klein über der Röhre („⚡ Kaskade! +N“) statt als Kopf-Toast, und ein Zuruf blendet
  die Tutorial-Blase aus – sonst lägen auf kleinen Anzeigen Titel, Zuruf, Toast und Blase übereinander.

## Bauen und prüfen

Im Werbung-Repo, mit dem Spielprojekt auf der Platte (ffmpeg im PATH):

```powershell
node playables/src/drop-match/build.cjs "D:/Claude/dropn match"
$env:DM_GAME = "D:/Claude/dropn match"; node --test playables/src/drop-match/test.cjs
python -m http.server 8131 --bind 127.0.0.1
```

Das Bauskript schreibt auch `images/icons/drop-match.png` (256 px). `game.css` ist ein eingecheckter Schnappschuss;
nach Änderungen am Aussehen des Spiels neu ziehen (Edge, playwright-core und postcss aus
`D:/Claude/Down/lumenfall/node_modules`): `node playables/src/drop-match/extract-css.cjs "D:/Claude/dropn match"`.

Dann `http://localhost:8131/playables/drop-match.html` oder der Testwirt
`http://localhost:8131/playables/src/drop-match/qa-host.html?sizes=360x540,320x480,390x844,740x360&lang=de`
(bettet die Anzeige wie die App per iframe ein, zeigt die Brücken-Nachrichten, Knöpfe für `wm:mute`/`pause`/`resume`,
`&q=auto=1` reicht Parameter durch). `lang=de|en` wählt die Sprache, sonst die Gerätesprache mit Englisch als
Rückfall. `muted=1` startet stumm. Nur zum Prüfen: `auto=1` lässt den Selbstlauf sofort beginnen, `end=1` zeigt die
Endkarte (bester Lauf), `window.__dmQA.state()` den Zustand (`done`, `lost`, `moves`, `sorted`, `remaining`,
`score`, `stars` …). Ton läuft erst nach einer Nutzeraktion; Stummschalten, Seitenwechsel und Pause stoppen Klänge
und Musik, Pause hält auch alle Animationen, Zeitgeber und den Selbstlauf an.

Ausgehend: `wm:ready` (`game: "drop-match"`, nach dem ersten Bild, spätestens nach 300 ms), `wm:cleared`
(`level: 6`, einmal beim Leeren des Felds, mit `score`, `stars`, `moves` = Tipps) und `wm:cta` (Store-Ziel
`de.patrickuhl.dropandmatch`). Eingehend vom Parent: `wm:mute` mit `muted`, `wm:pause`, `wm:resume` (Objekt oder
JSON-Text). Android nutzt dieselbe `ReactNativeWebView.postMessage`-Brücke wie die anderen Anzeigen. Ohne Wirt fällt
der Store-Knopf auf `mraid.open`, `FbPlayableAd.onCTAClick` bzw. `dapi.openStoreUrl` und zuletzt die Play-Store-Seite
zurück. Eingebettet entfällt die eigene Install-Leiste (`wm-embed`); der JOCULUS-Schriftzug (`wm-brand`) ist ein
kleines Glasschild in der Fußzeile des Spielfelds zwischen „Bälle“ und „Matches“ (im kleinen Hochformat über den
Hilfe-Knöpfen). Die Anzeige vergibt keine Belohnung und setzt keinen Schließen-Countdown. Die Knöpfe sagen
„Jetzt spielen“.

Geprüft (29.11.2026, Edge ohne Fenster über playwright-core): ganzer Selbstlauf (`auto=1`) bis `wm:cleared`
(einmal, mit Punkten 5350, drei Sternen, 14 Tipps) und Endkarte in ~30 s, Hochformat 320×480, 360×540 und 390×844,
Querformat 740×360 und 900×420, jeweils Deutsch und Englisch, nichts ragt aus dem Bild, keine Konsolenfehler;
echter Klickweg mit der Maus bis „Level geschafft!“ (Kette über zwei Bälle, Seifenblase, „Zug zurück“, „Tipp“
zeigt den Zug des Lösers, Store-Knopf sendet `wm:cta`, „Nochmal spielen“ setzt zurück); Sackgasse mit echten
Klicks (Säulen 3, 4, 4, 5) auf 740×360 Englisch und 320×480 Deutsch mit Karte „Sackgasse!“/„Dead end!“ und
„↻ Nochmal“; Leerlauf-Hand nach 5 s, Zug ~2 s später; über den Testwirt (iframe) `wm:pause` (Uhr, Züge und alle
Animationen stehen) und `wm:resume`, `wm:mute` als JSON-Text; eingebettet ohne Install-Leiste mit JOCULUS-Schild;
`end=1`; alle Klänge und die Musik dekodieren erst nach einer Berührung, `muted=1` hält den Ton aus. `test.cjs` prüft
Regeln und Punkte gegen `game.js`, das Level gegen `levels.js`/`kapitel.js` (lösbar, drei Sterne erreichbar,
Sackgassen möglich), Texte gegen `i18n.js` und die gebaute Datei. Nicht geprüft: echtes Handy, die native
Android-WebView, der Ton nach Gehör, `prefers-reduced-motion`.

## Einbinden

Seit 29.11.2026 aktiv (`drop-match-playable`, zufällig gleichverteilt mit den anderen Demos, jeweils hinten angehängt) in allen 22 Configs mit spielbaren Demos: `arrow-puzzle-werbe`, `bellmoor-playables`, `calm-arrow-puzzle-playables`, `claw-machine-heroes-playables`, `dame-playables`, `feierabend-rush-playables`, `fundfieber-playables`, `kettro-werbe` (auch `rewarded`), `koeniginnen-playables`, `lucky-catch-playables`, `lumenfall-werbe`, `muehle-playables`, `neon-ricochet-playables`, `pocket-planet-playables`, `pop-order-playables`, `quiznova-playables`, `relic-tower-playables`, `sonaris-playables`, `sort-rush-playables`, `tiefsee-tempel-playables`, `wuerfel-dungeon-werbe` und `zip-werbe` (nur `config`).

Nicht eingetragen: `drop-match-playables-config.json` (das ist die App selbst, `excludeSelf`) und `claw-machine-heroes-werbe-config.json` (feste Auswahl). Bild-/Video-Configs bleiben unverändert. Eintrag für `creatives`:

```json
{
  "id": "drop-match-playable",
  "kind": "game",
  "title": {
    "de": "Drop & Match",
    "en": "Drop & Match"
  },
  "tagline": {
    "de": "Drei gleiche Farben, nur drei Röhren – sortiere dich durch die Schatzsuche, direkt hier.",
    "en": "Three of a kind, only three tubes – sort your way through the Treasure Hunt, right here."
  },
  "icon": "https://patrickuhl1988.github.io/Werbung/images/icons/drop-match.png",
  "media": {
    "portrait": {
      "type": "playable",
      "src": "https://patrickuhl1988.github.io/Werbung/playables/drop-match.html"
    },
    "landscape": {
      "type": "playable",
      "src": "https://patrickuhl1988.github.io/Werbung/playables/drop-match.html"
    }
  },
  "target": {
    "android": "de.patrickuhl.dropandmatch"
  },
  "accent": "#087F89",
  "status": "live",
  "tags": [
    "playable",
    "ball-sort",
    "puzzle"
  ]
}
```
