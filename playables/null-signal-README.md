# NULL SIGNAL – drei spielbare Anzeigen in 16:9 und 9:16

Live (nach dem Push):
- https://patrickuhl1988.github.io/Werbung/playables/null-signal-welle.html
- https://patrickuhl1988.github.io/Werbung/playables/null-signal-lanze.html
- https://patrickuhl1988.github.io/Werbung/playables/null-signal-arsenal.html

**Stand 28.12.2026: nur in `lucky-catch-playables-config.json` (Gezinkt) eingetragen, weil beide Spiele USK 16 sind.** Store-Ziel `com.nullsignal.prototype`, App-Projekt `1st Person Shooter`
(Godot 4.7.2). Symbol: `images/icons/null-signal.png`. Je eine HTML-Datei ohne Netzwerkzugriffe (1632, 1660 und 1620 KB).

| Datei | Ablauf | Dauer |
|---|---|---|
| `null-signal-welle.html` | „Halte die Stellung“: Relay Station 09. Crawler, dann ein Wolfsrudel mit Granaten-Knopf, zum Schluss der Panzerkoloss, dessen Schuss sich mit Treffern ins leuchtende Auge stoppen lässt. | ca. 23 s |
| `null-signal-lanze.html` | „Ein Schuss“: Frostline bei Nacht, Spulenlanze mit Zielfernrohr. Halten = zielen, loslassen = Schuss. Ein Schuss durchschlägt bis zu drei Gegner, die hintereinander stehen (wie im Spiel). Vier Aufgaben, Rang S bis fünf Schüsse, sonst A. | ca. 16 s |
| `null-signal-arsenal.html` | „Wähle deine Waffe“: Ironwake. Eine von drei Waffen und danach zweimal ein Power-up wählen, zwei Wellen, dann der Titan. Die Endkarte nennt den eigenen Build. | ca. 32 s |

Bedienung: Ziehen = zielen, Tippen = auf das Ziel springen, Feuer läuft automatisch (außer bei der Lanze). Ohne Eingabe spielt
nach rund 4 s eine Demo-Hand weiter, nach eigener Eingabe erst nach 7 s Pause. Man kann nicht verlieren, jede Anzeige erreicht
die Endkarte.

Format: Jede Datei enthält beide Fassungen und wählt nach dem Fenster: quer = 16:9 (1280x720), hoch = 9:16 (720x1280). Das
Hochformat ist kein verkleinertes Querbild, sondern hat eigenen Bildausschnitt, eigene Anordnung von Anzeigen, Waffe, Karten
und Endkarte. Fest einstellen: `?format=16x9` oder `?format=9x16`. Weicht das Fenster vom Format ab, zeigt der Rand das
unscharfe Titelbild. Eingebettet (`wm-embed`) entfällt der Store-Knopf oben; die Endkarte mit Store-Knopf bleibt.

Sprachen: de, en (`?lang=`, sonst Gerätesprache, Fallback Englisch). `?muted=1` startet stumm, `?chrome=0` ohne eigene
Kopfzeile, `?auto=1` spielt nur die Demo, `?end=1` zeigt sofort die Endkarte.

Brücke wie bei den übrigen Playables: `wm:ready`, `wm:cleared` (einmal bei der Endkarte, auch wenn die Demo sie erreicht),
`wm:cta` (`url`), jeweils mit `game: "null-signal"` und `variant: "welle" | "lanze" | "arsenal"`; eingehend `wm:mute`,
`wm:pause`, `wm:resume`. Außerhalb unserer Apps fällt der Store-Knopf auf `mraid.open`, `FbPlayableAd`, `dapi` oder
`window.open` zurück.

## Später aktivieren

Je Anzeige ein Eintrag unter `creatives` und die Id in `selectedIds`. Vorlage (für `lanze` und `arsenal` anpassen):

```json
{
  "id": "null-signal-welle-playable",
  "kind": "game",
  "title": { "de": "NULL SIGNAL", "en": "NULL SIGNAL" },
  "tagline": {
    "de": "Halte die Stellung: Crawler, Wolfsrudel und der Panzerkoloss – direkt hier.",
    "en": "Hold the line: crawlers, a wolf pack and the armored colossus – right here."
  },
  "icon": "https://patrickuhl1988.github.io/Werbung/images/icons/null-signal.png",
  "media": {
    "portrait": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/null-signal-welle.html" },
    "landscape": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/null-signal-welle.html" }
  },
  "target": { "android": "com.nullsignal.prototype" },
  "accent": "#7FE8D4",
  "status": "live",
  "_note": "unbekannt – noch nicht bewertet",
  "tags": ["playable", "shooter", "action", "16:9"]
}
```

## Bilder, Klang, Schrift

- Kulisse, Gegner und Waffen sind mit `capture.gd` direkt aus dem Spiel aufgenommen: je Karte ein Rundumbild mit
  Entfernungskarte (Gegner verschwinden dadurch hinter Kisten und Säulen), dazu Einzelbilder der Bewegungen und die Ego-Ansicht.
- Titelbilder, Waffenkarten, Power-up- und Rang-Medaillen und App-Symbol stammen aus dem Spiel.
- Musik wie im Spiel: `welle` „First Person Shooter“ von alec_koff (Pixabay 484516), `arsenal` „Gaming Rock“ von alex-morgan
  (Pixabay 545508), `lanze` `signal_underscore.wav` aus dem Spiel. Effekte aus `assets/audio`.
- Schrift: Barlow Condensed Bold (SIL Open Font License), auf die benötigten Zeichen gekürzt.
- Werte und Tempo sind für die Kurzfassung angepasst, sie entsprechen nicht den Spielwerten.
- Ton startet erst nach der ersten Berührung. Geprüft ist er nur technisch, noch nicht auf einem Gerät abgehört.

## Bauen und prüfen

Quellen in `playables/src/null-signal/`: `engine.js` (gemeinsam: WebGL-Darstellung, Gegner, Eingabe, HUD, Klang, Brücke),
`welle.js`, `lanze.js`, `arsenal.js`, `template.html`, `style.css`, `capture.gd`, `build.py`.

1. Aufnehmen (nur nötig, wenn sich das Spiel sichtbar ändert; schreibt nur in den Ordner `--out`):

```text
Godot --path "<1st Person Shooter>" --script <Werbung>/playables/src/null-signal/capture.gd -- --qa-probe --out=<roh>/welle   --map=station   --act=0 --do=guns,pano,enemies --kinds=crawler,stahlwolf,kreuzlauf --sharp=1.25
Godot … --out=<roh>/lanze   --map=frostline --act=1 --do=guns,pano,enemies --kinds=flimmer,stahlwolf --side=1 --high=3.0 --eye=18,6,18 --yaw=40 --sharp=1.8
Godot … --out=<roh>/arsenal --map=ironwake  --act=0 --do=guns,pano,enemies --kinds=crawler,kreuzlauf,flimmer --sharp=1.25
```

2. Bauen (Python 3 mit Pillow, numpy, fontTools, brotli; ffmpeg im PATH; bricht über 1700 KB ab):

```text
python playables/src/null-signal/build.py --raw <roh> [welle lanze arsenal]
```

Prüf-Haken: `__ns.state()` und `__ns.step(Sekunden, zeichnen)`. Geprüft am 27.12.2026 in Chrome: Demo und eigenes Spiel mit
Mauseingaben bis zur Endkarte, quer 1280x720 und 844x390, hoch 720x1280, 390x844, 412x732 und 360x640, Drehen während des
Spiels, eingebettet im iframe, de und en, Neustart, Store-Ziel, keine Skriptfehler, keine fremden Netzwerkzugriffe. Auf einem
echten Handy noch nicht geprüft.
