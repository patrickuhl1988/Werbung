# Ludo Pop – drei spielbare Anzeigen

Live:
- https://patrickuhl1988.github.io/Werbung/playables/ludo-pop-klassisch.html
- https://patrickuhl1988.github.io/Werbung/playables/ludo-pop-turbo.html
- https://patrickuhl1988.github.io/Werbung/playables/ludo-pop-jahrmarkt.html

Ludo Pop (Godot, `Ludo/game`) ersetzt Pop Order im Play Store (`com.patrickuhl.poporder`, Version 3.0.0).
Jede Anzeige ist eine echte Partie gegen den Computer: Du spielst Rot, Blau ist der Bot in der App-Stufe „Mittel“.
Regeln und Bot sind aus der App portiert (`game/logic/Rules.gd`, `game/logic/Bot.gd` → `src/ludo-pop/engine.js`).
Der Würfel ist echter Zufall (`Math.random`), nichts ist geschoben.

| Datei | Modus | Start |
|---|---|---|
| `ludo-pop-klassisch.html` | Klassisch (40 Felder, 4 Figuren, 6 = nochmal, Schlagen) | Endspurt: je 2 Figuren im Ziel; Blau steht 4 und 5 Felder vor Rot, Schlagen ist gleich im ersten Wurf möglich. Holz-Thema |
| `ludo-pop-turbo.html` | Turbo-Hüpfer (32 Felder, 2 Figuren, 2 Würfel, eine Figur steht schon draußen) | volle Partie von vorn wie in der App. Süßigkeiten-Thema |
| `ludo-pop-jahrmarkt.html` | Jahrmarkt (Klassisch + Rutsche, Karussell, Ballon, Zelt, Wirbel) | Endspurt mit festen, ausgewogenen Jahrmarkt-Feldern. Dschungel-Thema |

Ablauf: Würfel (oder Brett) antippen, leuchtende Figur oder ihr pulsierendes Zielfeld antippen. Bei nur einem
möglichen Zug zieht die Figur von selbst. Turbo: Würfel antippen wählt ihn, die Figur zieht mit dem gewählten
Würfel (passt nur der andere, wird der genommen). Zögert man, zeigt eine Hand nach 1,6 s (erste Aktion) bzw. 5–6 s
Würfel oder besten Zug. Figuren schauen ängstlich, wenn sie bedroht sind, schlafen im Haus und freuen sich im Ziel.
Geschlagene Figuren fliegen zurück ins Haus. Endkarte bei Sieg (Konfetti) oder Niederlage mit Würfen, Schlägen,
Figuren im Ziel, Store-Knopf und „Neue Partie“. **Neu** oben startet neu.
Sprachen: de, en, es, fr, it, nl, pt (`?lang=`, sonst Gerätesprache, Englisch als Fallback); Modusnamen und
Jahrmarkt-Texte wie in `game/data/strings.json`.

Simulation (`test.cjs`, je 300 Partien): Wer immer den Tipp-Zug spielt, gewinnt Klassisch ≈ 68 %, Turbo ≈ 60 %,
Jahrmarkt ≈ 62 %; Zufallsspieler 41–53 %. Eigene Züge pro Partie im Median 14 / 13 / 12.

## Bilder und Ton

- Bilder: die GPT-Lieferung der App (`assets/art`): Figuren Rot/Blau in vier Gesichtern, Würfelseiten,
  Jahrmarkt-Symbole, Bretttextur und Hintergrund des Themas, Logo und App-Symbol – als WebP verkleinert.
- Soundeffekte: `assets/sfx` der App. Das Build nimmt wie `autoload/Sfx.gd` zuerst ElevenLabs-Dateien
  (`.ogg`/`.mp3`), sonst die erzeugten Platzhalter (`.wav`). **Stand 08.12.2026: noch Platzhalter** – sobald die
  ElevenLabs-Dateien da sind, einfach neu bauen. Spitze −4 dBFS, MP3 96 kbit/s mono.
- Musik: Radiosender „Hop FM“ der App (Happy Ukulele Kids · alexrockbeat, Pixabay), nahtlose 32-s-Schleife,
  −18 LUFS, 64 kbit/s mono, abgespielt mit Faktor 0,126 wie die übrigen Playables. Startet nach der ersten
  Berührung; Ton-Knopf, `?muted=1`, `wm:mute`, `wm:pause`, Seitenwechsel stoppen Effekte und Musik.

## Bauen und prüfen

```powershell
node playables/src/ludo-pop/build.cjs --app "C:/Users/User/Desktop/Mobile Games/Ludo/game"
node --test playables/src/ludo-pop/test.cjs
python -m http.server 8123   # dann /playables/src/ludo-pop/qa-host.html?src=../../ludo-pop-turbo.html
```

Benötigt ffmpeg (libmp3lame) und Python mit Pillow, fontTools + brotli. Zum Prüfen: `window.__lp.state()` liefert
den Zustand; `__lpAuto='hint'|'random'` spielt automatisch, `__lpSpeed` beschleunigt.

Geprüft (08.12.2026, Chrome headless): Start in 390×844, 360×540, 320×420, 844×390 ohne Überlauf; ganze Partien
aller drei Modi bis zur Endkarte, `wm:ready`/`wm:cleared`/`wm:cta` im iframe, keine JS-Fehler. Nicht geprüft:
native Android-WebView auf einem Gerät, Höreindruck.

Ausgehend: `wm:ready` (`game: "ludo-pop"`, `mode`), `wm:cleared` (nur bei Sieg, `level: 1`, `moves`), `wm:cta`
(Store-Ziel `com.patrickuhl.poporder`). Eingehend: `wm:mute`, `wm:pause`, `wm:resume`. Ohne Wirt fällt der
Store-Knopf auf `mraid.open` / `FbPlayableAd` / `dapi` / Link zurück. Eingebettet (iframe/WebView) entfällt die
eigene Install-Leiste (`wm-embed`, `?chrome=1` erzwingt sie).

## Einbinden

Seit 08.12.2026 als `ludo-pop-klassisch-playable`, `ludo-pop-turbo-playable`, `ludo-pop-jahrmarkt-playable` in allen
24 Configs mit spielbaren Demos (inkl. Turnstone/Reversi), bei Kettro und Zip auch in `rewarded`. Nicht in
`pop-order-playables-config.json` (das ist die App selbst) und nicht in `claw-machine-heroes-werbe-config.json`
(feste Auswahl alter Builds). Wind Isle: Tap & Reveal und Claw Machine Heroes sperren ihre Auswahl im Code (`lockedConfig`):
dort erst mit dem nächsten App-Build. Das alte Creative `pop-order-playable` (Quiz) bleibt in Reserve; es passt
nach dem Ludo-Pop-Release nicht mehr zum Store-Eintrag und kann dann ganz raus.

**Achtung:** Bis Ludo Pop 3.0.0 im Store ist, führt der Store-Knopf noch zur alten Pop-Order-Fassung.
Zum Pausieren die drei IDs aus `selectedIds` (und `rewarded`) nehmen – die Einträge unter `creatives` bleiben.
