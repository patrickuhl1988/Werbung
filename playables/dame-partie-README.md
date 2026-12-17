# Dame Meister – spielbare Anzeige (Variante „Partie“)

Live: https://patrickuhl1988.github.io/Werbung/playables/dame-partie.html

Zweite Dame-Demo neben `dame-meister.html` (drei Tagesrätsel). Hier gibt es keinen Startknopf und keine Rätsel,
sondern eine ganz normale Partie aus der Grundstellung: Der Nutzer spielt Weiß und ist sofort am Zug. Regeln und
Gegner sind die Original-Dateien der App (`lib/game/rules.ts`, `lib/game/ai.ts` aus `D:/Claude/Dame-ui`, Branch
`release/1.9.0`), mit esbuild gebündelt: deutsche Dame mit Schlagzwang, fliegender Dame und Rückwärtsschlagen.
Der Computer spielt exakt die App-Stufe „Mittel“ (`AI_SETTINGS.medium`). Remis wie in der App (Stellungswiederholung,
25 Züge ohne Schlag), zusätzlich nach 200 Halbzügen.

Optik in der gewählten Marke „Walnuss“: Ahorn-/Walnussbrett mit Holzmaserung, die Holzsteine der App, goldene Krone,
JOCULUS-Messingplakette am Rahmen, Schriften Fraunces und DM Sans. Bewegliche Steine leuchten golden, bei Schlagzwang
rot. Steine gleiten bzw. springen über das Brett, geschlagene Steine zerfallen mit Funken und wandern in die
Schlagleiste. „Schlag!“, „Doppelschlag!“, „Dame!“ als Einblendung. Tippen oder Ziehen.
Zögert der Spieler, zeigt eine Hand nach 2,4 s (erster Zug) bzw. 9 s einen guten Zug; **Tipp** zeigt ihn sofort,
**Zurück** nimmt den eigenen Zug samt Antwort zurück, **Neu** startet neu. Endkarte je nach Ausgang (Sieg mit
Konfetti, Niederlage, Remis) mit Zügen, geschlagenen Steinen, Store-Knopf und „Neue Partie“.
Sprachen: de, en, es, fr, it, nl, pt (`?lang=`, sonst Gerätesprache, Englisch als Fallback); Spielnamen wie
`landing.gameTitle` der App.

## Ton

Keine synthetischen Dame-Klänge, sondern ausgesuchte Effekte aus anderen eigenen Spielen (`src/dame-partie/sounds/`,
getrimmt, lautheitsnormalisiert, MP3 96 kbit/s mono):

| Anzeige | Quelle |
|---|---|
| `move`, `move2`, `capture` | Mühle Meister: `place`, `move`, `remove` (Steinklänge, wie in `muehle-partie.html`) |
| `select`, `invalid`, `win`, `lose` | Pocket Planet (`D:/Claude/Bridge/assets/audio/sfx`): `ui_tap`, `ui_error`, `goal_done`, `ui_close` – ElevenLabs |
| `combo`, `promote`, `hint`, `button` | Königinnen (`assets/sounds`): `combo`, `reward`, `hint`, `uitap` – ElevenLabs |

Musik: „Velvet Checkers · Jazz“ aus dem Dame-Radio (Pixabay, siehe `music/NEW-STATIONS.md` der App), nahtloser
48-s-Loop (ab 0:08, 2 s überblendet), −18 LUFS, MP3 64 kbit/s Stereo, abgespielt mit Faktor 0,126 (≈ −36 LUFS wie die
übrigen Playables). Musik startet nach der ersten Berührung; Ton-Knopf, `?muted=1`, `wm:mute`, `wm:pause`,
Seitenwechsel stoppen Effekte und Musik.

## Bauen und prüfen

```powershell
node playables/src/dame-partie/build.cjs playables/dame-partie.html --app D:/Claude/Dame-ui
$env:DAME_APP="D:/Claude/Dame-ui"; node --test playables/src/dame-partie/test.cjs
python -m http.server 8109   # dann /playables/src/dame-partie/qa-host.html
```

Benötigt esbuild (`D:/Claude/Werbemodul/node_modules`), sharp (`D:/Claude/Dame/node_modules`) und Python mit
fontTools + brotli. `test.cjs` prüft Grundstellung und Gegnerstufe und simuliert je 40 Partien: alle Züge legal,
jede Partie endet; wer dem Tipp folgt, gewann 40/40, ein Zufallsspieler 1/40.
Im Browser geprüft (29.11.2026): Partie bis zur Siegkarte, Schläge, Umwandlung zur Dame, Schlagzwang-Hinweis,
`wm:ready`/`wm:cleared`/`wm:cta` im iframe, `wm:pause` sperrt Eingaben, alle Klänge und die Musik dekodieren;
390×844, 360×540, 320×420, 510×360, 844×390 ohne Überlauf, keine JS-Fehler. Nicht geprüft: native Android-WebView
auf einem Gerät, Höreindruck.

Ausgehend: `wm:ready` (`game: "dame-meister"`), `wm:cleared` (nur bei Sieg, `level: 1`, `moves`), `wm:cta`
(Store-Ziel `de.damemeister.app`). Eingehend: `wm:mute`, `wm:pause`, `wm:resume`. Ohne Wirt fällt der Store-Knopf
auf `mraid.open` / `FbPlayableAd` / `dapi` / Link zurück. Eingebettet (iframe/WebView) entfällt die eigene
Install-Leiste (`wm-embed`, `?chrome=1` erzwingt sie).

## Einbinden

Seit 29.11.2026 als `dame-partie-playable` in allen 22 Configs mit spielbaren Demos, direkt hinter
`dame-meister-playable` (sonst hinter der Mühle-Partie), bei Kettro und Zip auch in `rewarded`. Nicht in
`dame-playables-config.json` (die App selbst) und nicht in `claw-machine-heroes-werbe-config.json` (feste Auswahl
alter Builds). Wind Isle: Tap & Reveal und Claw Machine Heroes sperren ihre Auswahl im Code (`lockedConfig`): dort erst mit dem
nächsten App-Build.
