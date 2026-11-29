# Pop Order – spielbare Anzeige

Live (nach dem Hochladen): https://patrickuhl1988.github.io/Werbung/playables/pop-order.html

Eine eigenständige HTML-Datei (~205 KB), ohne externe Bibliotheken, Nachladen oder Tracking. Gespielt wird eine
Runde **Quiz-Pop**, der Kernmodus des Spiels: Die Antworten schweben als Bilder in Luftblasen, und man tippt die Blasen
in der richtigen Reihenfolge an – jede richtige Blase platzt. Fünf echte Bildrätsel aus dem Spiel, ohne lange Texte:

| Frage | Level im Spiel | Aufgabe (de / en) | Blasen |
| --- | --- | --- | --- |
| 1 | 17 | Vom Ei zum Huhn! / From egg to hen! | 🥚 🐣 🐥 🐔 |
| 2 | 33 | Immer wärmer! / Warmer and warmer! | ❄️ 💧 ☕ 🔥 |
| 3 | 159 | Wie viele Räder haben sie? Fang ohne Räder an! / How many wheels? Start with no wheels! (Store-Screenshot 5) | 🛷 🛴 🛺 🚗 |
| 4 | 157 | Zähle die Sterne: von wenig zu viel! / Count the stars: fewest to most! | ⭐ … ⭐⭐⭐⭐ |
| 5 | 43 | Vom Kleinsten zum Größten! / From smallest to biggest! (Store-Screenshot 4) | 🐜 🐭 🐶 🦁 🐘 |

Zusammen 21 Blasen. Die Kombo läuft wie in der Themenreise über die Fragen weiter und erreicht ab der zwölften Blase
das Spielmaximum ×12 (Abzeichen wird türkis, dann gold, Extra-Funkenregen bei ×5 und ×10). Nach jeder Frage zeigt das
Ergebnisfenster des Spiels kurz Sterne, „Perfekt!“ und die Punkte und geht nach 1,35 s von selbst weiter („Weiter“
oder Tippen geht schneller). Nach der fünften Frage: Feuerwerk, Konfetti und die Endkarte „Reise geschafft!“ mit
Punkten, Sternen, „Beste Kombo ×12“, Store-Knopf „Jetzt spielen“ und „Noch eine Runde“. Eine fehlerfreie Runde
ergibt 2.860 Punkte. Ablauf etwa 25–35 s (nur zuschauen: Endkarte nach ~34 s).

Wer nur zuschaut, sieht trotzdem alles: Nach 5 s ohne Eingabe leuchtet die richtige Blase wie beim Tipp-Knopf auf, die
Hand aus dem Spiel-Tutorial zeigt darauf und tippt sie gut 2 s später an; danach folgt etwa jede Sekunde die nächste
Blase, sodass man die Kombo bis ×12 wachsen sieht. Jede Berührung übernimmt sofort (dann wieder erst nach 5 s Ruhe).

App: Pop Order (`com.patrickuhl.poporder`).

## Was aus dem Spiel stammt

- **Rätsel:** Aufgaben und Blasen-Reihenfolgen aus `www/js/levels.js` und `icon-levels.js`, englische Aufgaben aus
  `sprachen.js` bzw. dem `en`-Feld der Bildrätsel – das Bauskript lädt die Spieldateien im Node-`vm` genau wie der
  Browser (inklusive `visual-enrichment.js`) und übernimmt sie wie `levelInSprache()` in `main.js`.
- **Regeln** aus `main.js` (`onBubbleTap`, `finishLevel`, Themenreise): 10 Punkte × Kombo je Blase, Kombo +1 je
  Treffer bis ×12 und über die Fragen hinweg (`carryCombo`), Fehler setzt die Kombo auf ×1 zurück, +200 für eine
  fehlerfreie Frage, Sterne 3/2/1 nach Fehlern, Tipp-Knopf (💡) mit 6 s Abklingzeit, der die gesuchte Blase 1,4 s
  leuchten lässt.
- **Anordnung** wie `layoutBubbles`: Blasengröße aus `bubbleGroesse`, zufällige Plätze ohne Überlappung
  (`placeWithoutOverlap`), mehrere Symbole je Blase wie `emojiEinpassen`, beim Drehen/Größenwechsel ziehen die Blasen
  weich um (`umgerechnetePositionen`). Die Bilder sind wie im Spiel die Emoji der Geräteschrift.
- **Optik** aus `style.css`, `redesign.css`, `ui.css` und `adventure.css`: Luftblasen mit Glanzlichtern und
  Schwebebewegung, Glas-Leisten für Punkte/Kombo/Tipp, Aufgabenkarte mit Goldlinie, Fortschrittsstriche,
  Ergebnisfenster mit Sternen, Goldknopf; Effekte `popOut`, `pop-ring`, Funken (`spawnParticles`, `extraAusbruch`),
  aufsteigende „+N“, `bubbleFinale`, Fehler-Wackeln (`shake`), Tipp-Leuchten, Feuerwerk und Konfetti.
  Schrift wie im Spiel die Systemschrift (Segoe UI/Roboto).
- **Hintergründe:** fünf der zehn Spielhintergründe (`www/assets/backgrounds`: Mondgarten, Lotus, Pfirsichwolken,
  Orbit, Lavendel), je Frage ein anderer wie `backgrounds.js`.
- **Klänge:** Quiz-Pop hat im Spiel keine Audiodateien, alle Klänge erzeugt `www/js/audio.js` per WebAudio. Die
  Anzeige enthält diese Synthese unverändert (`ton`, `pop` mit Pentatonik je Blase und Kombo-Glanz, `luft`, `wrong`,
  `win`-Glockenkaskade, `click`, Hall und Tiefpass) sowie die Musik (lange Akkordflächen und vereinzelte Glöckchen).
  Daher keine eingebetteten mp3-Dateien.
- **Texte:** Spieltexte aus `sprachen.js` („Punkte“, „Kombo“, „Perfekt!“, „Bubbles“, „Fehlerfrei“, „Beste Kombo“,
  „Weiter“, Sprüche der Ergebniskarte, Tutorialsatz zur Kombo), „Frage n/5“ und „Reise geschafft!“ aus der Themenreise,
  „Über 1.000 Level für Kinder und Erwachsene“ aus den Store-Texten (`store/aso-2026-11-04/listings.json`).
- **Store-Symbol:** gewähltes App-Symbol `marketing/store-assets-2026-11-04/2026-11-04-Pop-Order-Appsymbol-512.png`.

## Was vereinfacht ist

- Eine feste Runde mit fünf Fragen (im Spiel über 1.000 Level für Kinder und Erwachsene); keine
  Level-Auswahl, kein Fortschritt, keine Perlen, Skins, Arrow Pop, Minispiele oder Abenteuer.
- Das Ergebnisfenster nach jeder Frage ist kleiner und geht nach 1,35 s selbst weiter (im Spiel wartet es auf
  „Weiter“, zeigt Spruch/Erklärung und „Nochmal“/„Menü“). Die Punkte oben zählen die ganze Runde (im Spiel je Level).
- Der Tipp-Knopf zeigt beim zweiten Druck keine Regel-Erklärung. Kein Sprint-Modus mit Uhr. Nur ein Tonschalter (im
  Spiel Musik und Effekte getrennt). Die Rücktaste oben links ist der Tonschalter.
- Deutsch und Englisch, sonst Englisch.

## Bauen und prüfen

Im Werbung-Repo, mit dem Spielprojekt auf der Platte (ffmpeg im PATH):

```powershell
node playables/src/pop-order/build.cjs "D:/Claude/Pop Order"
$env:PO_GAME = "D:/Claude/Pop Order"; node --test playables/src/pop-order/test.cjs
python -m http.server 8131 --bind 127.0.0.1
```

Das Bauskript schreibt auch `images/icons/pop-order.png` (256 px). Dann `http://localhost:8131/playables/pop-order.html`
oder der Testwirt `http://localhost:8131/playables/src/pop-order/qa-host.html?sizes=360x540,320x480,390x844,740x360,900x420&lang=de`
(bettet die Anzeige wie die App per iframe ein, zeigt die Brücken-Nachrichten, Knöpfe für `wm:mute`/`pause`/`resume`).
`lang=de|en` wählt die Sprache, sonst die Gerätesprache mit Englisch als Rückfall. `muted=1` startet stumm. Nur zum
Prüfen: `auto=1` lässt die Anzeige sofort selbst spielen, `end=1` zeigt die Endkarte, `window.__poQA.state()` den
Zustand (`done`, `index`, `next`, `score`, `combo`, `maxCombo`, `mistakes` …), `__poQA.bubble(i)` die Bildschirmmitte
der Blase `i`. Ton läuft erst nach einer Nutzeraktion; Stummschalten, Seitenwechsel und Pause halten den AudioContext
an (Klänge und Musik), Pause hält auch Animationen, Zwischenfenster, Selbstlauf und Tipp-Abklingzeit an.

Ausgehend: `wm:ready` (`game: "pop-order"`, nach dem ersten Bild, spätestens nach 300 ms), `wm:cleared` (`level: 1`,
einmal nach der fünften Frage, mit `score`, `combo` = beste Kombo, `mistakes`, `moves` = Tipps) und `wm:cta`
(Store-Ziel `com.patrickuhl.poporder`). Eingehend vom Parent: `wm:mute` mit `muted`, `wm:pause`, `wm:resume` (Objekt
oder JSON-Text). Android nutzt dieselbe `ReactNativeWebView.postMessage`-Brücke wie die anderen Anzeigen. Ohne Wirt
fällt der Store-Knopf auf `mraid.open`, `FbPlayableAd.onCTAClick` bzw. `dapi.openStoreUrl` zurück, sonst öffnet er den
Play Store. Eingebettet entfällt die eigene Install-Leiste (`wm-embed`); der JOCULUS-Schriftzug (`wm-brand`) ist ein
kleines Glasschild mit Luftblasen-Punkt unten links im Spielfeld (Blasen schweben darüber). Die Anzeige vergibt keine
Belohnung und setzt keinen Schließen-Countdown. Die Knöpfe sagen „Jetzt spielen“ / „Play now“.

Geprüft (29.11.2026, Edge ohne Fenster über den Testwirt und direkt): Hochformat 320×480, 360×540, 390×844,
Querformat 740×360 und 900×420, je Deutsch und Englisch. Selbstlauf (`auto=1`) überall bis `wm:cleared` (2.860 Punkte,
Kombo ×12) und Endkarte in ~30 s, ohne `auto=1` als reiner Zuschauer in ~34 s; echte Mausklicks mit zwei Fehlversuchen
(Wackeln, Kombo zurück auf ×1, 1.790 Punkte, Endkarte mit einem Stern), „Weiter“ im Zwischenfenster, „Noch eine
Runde“ startet neu; `wm:ready` und `wm:cleared` je genau einmal, `wm:cta` mit Store-Adresse; `wm:pause` hält Uhr,
Selbstlauf und CSS-Animationen an, `wm:resume` (als JSON-Text) setzt fort, `wm:mute`; Blasen immer ganz im Spielfeld,
Aufgabe, Knöpfe, Zwischenfenster und Endkarte ohne Abschneiden oder Scrollen; außer der HTML-Datei keine Netzwerkzugriffe,
keine Konsolenfehler (nur das fehlende favicon des Testservers). `test.cjs` prüft Regeln, Anordnung, Klang-Synthese
und Stylesheet-Ausschnitte gegen den Spielquelltext, die Fragen gegen die Spieldaten und die gebaute Datei. Nicht
geprüft: echtes Handy, die native Android-WebView, Touch-Gesten, die Emoji-Darstellung auf Android (Noto statt der
Windows-Emoji der Screenshots; 🛺 braucht Emoji 12 = Android 10+), der Ton nach Gehör.

## Einbinden

Seit 29.11.2026 aktiv (`pop-order-playable`, zufällig gleichverteilt mit den anderen Demos, jeweils hinten angehängt) in allen 22 Configs mit spielbaren Demos: `arrow-puzzle-werbe`, `bellmoor-playables`, `calm-arrow-puzzle-playables`, `claw-machine-heroes-playables`, `dame-playables`, `drop-match-playables`, `feierabend-rush-playables`, `fundfieber-playables`, `kettro-werbe` (auch `rewarded`), `koeniginnen-playables`, `lucky-catch-playables`, `lumenfall-werbe`, `muehle-playables`, `neon-ricochet-playables`, `pocket-planet-playables`, `quiznova-playables`, `relic-tower-playables`, `sonaris-playables`, `sort-rush-playables`, `tiefsee-tempel-playables`, `wuerfel-dungeon-werbe` und `zip-werbe` (nur `config`).

Nicht eingetragen: `pop-order-playables-config.json` (das ist die App selbst, `excludeSelf`) und `claw-machine-heroes-werbe-config.json` (feste Auswahl). Bild-/Video-Configs bleiben unverändert. Eintrag für `creatives`:

```json
{
  "id": "pop-order-playable",
  "kind": "game",
  "title": {
    "de": "Pop Order",
    "en": "Pop Order"
  },
  "tagline": {
    "de": "Blasen in der richtigen Reihenfolge platzen lassen – Kombo bis ×12, direkt hier.",
    "en": "Pop the bubbles in the right order – combos up to ×12, right here."
  },
  "icon": "https://patrickuhl1988.github.io/Werbung/images/icons/pop-order.png",
  "media": {
    "portrait": {
      "type": "playable",
      "src": "https://patrickuhl1988.github.io/Werbung/playables/pop-order.html"
    },
    "landscape": {
      "type": "playable",
      "src": "https://patrickuhl1988.github.io/Werbung/playables/pop-order.html"
    }
  },
  "target": {
    "android": "com.patrickuhl.poporder"
  },
  "accent": "#FFCF69",
  "status": "live",
  "tags": [
    "playable",
    "quiz",
    "puzzle"
  ]
}
```
