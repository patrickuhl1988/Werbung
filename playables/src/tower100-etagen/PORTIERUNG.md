# Eine Etage für die Anzeigen portieren

Jede Etage ist eine Datei `floor_NN.js` mit genau einer Funktion `function floorMain(r) { … }`. `build.py` legt
jede in eine eigene Funktionsklammer, also dürfen Hilfsfunktionen und Konstanten frei darin stehen. Vorlage:
`floor_38.js`. Quelle ist immer der aktuelle Stand von `scripts/floors/floor_NN.gd` im Relic-Tower-Projekt.

Raum: 540 × 690 wie `FloorRoom.SIZE`. Koordinaten, Rechtecke, Texte (de/en), Klänge und Lautstärken 1:1 aus dem
GDScript übernehmen. Tests (`test_*`) und Spur-Sammelobjekte anderer Etagen (Phiolen, Plaketten, Stempel …)
weglassen. `Tilt`, Schütteln usw. dürfen fehlen, wenn es einen Finger-Ausweg gibt; der muss funktionieren.

## Was die Vorlage bereitstellt (template.html)

- Raum `r`: `r.paint(x, y, w, h, draw)`, `r.hot(id, x, y, w, h, draw, mat, parent)` → Objekt `o` mit
  `o.onTap(lx, ly)`, `o.onLong()`, `o.onDragStart()`, `o.onDrag(rel, total, lx, ly)`, `o.onDragEnd(total)`,
  `o.when = fn` (sichtbar/antippbar), `o.hidden`, `o.bounce`, `o.dx/dy/rot/sc/alpha`, `o.x/o.y` verschiebbar.
  `draw(w, h, o)` zeichnet lokal (0,0 = linke obere Ecke). `mat` ("wood", "glass", … oder "") spielt beim Tippen.
  `lx/ly` im Drag sind lokal zur Lage des Objekts beim Aufsetzen.
- `r.note(key, de, en, [x, y])` Logbuch + Funkeln, `r.has(key)`, `say(de, en)`, `r.give(item, [x, y])`,
  `r.take(item)`, `r.hasItem(id)`, `r.useItem = function (item, target) → bool` (Gegenstand aufs Objekt gezogen),
  `r.useTool = function (item) → bool` (Werkzeug im Inventar angetippt), `r.toolOn = "uv_lamp"` markiert die
  Kachel als aktiv, `r.goldenKey(x, y, w, h, visibleFn)`, `r.finish()` (Etage gelöst → Feier → Ergebnis),
  `r.openDetail(draw)` / `r.closeDetail()` (Blatt 500 × 570), `r.process = function (dt)`, `r.hintStart` (erste
  Meldung), `r.guide = function () → {kind:"tap"|"drag"|"shake"|"circle", from, to, c, r} | null` (Spielhand).
- Licht-Modus wie die UV-Lampe: `r.uv = true` schickt jede Berührung an `r.shine([x, y])` statt an Objekte,
  `r.drawUv()` zeichnet danach darüber, `r.uvOff` ist ein Objekt, das trotzdem antippbar bleibt.
- Zeichnen: `rect, rectLine, rounded, roundedBorder, circle, arc, line, poly, polyline, text, textC, glow, star,
  icon(item, x, y, size)`, Farben als "rrggbb" oder `[r, g, b, a]` (0–1). `g` ist der Canvas-Kontext.
  `backdrop()` malt das Raumbild, `prop(name, x, y, w, h, alpha)` die gemalte Grafik aus
  `assets/props/floor_NN/<name>.png` (liefert false, wenn sie fehlt → dann wie im Spiel selbst zeichnen).
- Ablauf: `tween(obj, key, to, sec, ease, done)`, `seq`, `later(sec, fn)`, `now()`, `clamp`, `EASE`,
  `shake(o, px)`, `spring(o)`, `play(name, db, pitch, vary)`, `material(kind)`, `wrong()`, `buzz(ms)`,
  `tilt.x/tilt.y` (−1…1, nur wo das Gerät es liefert), `L(de, en)`, `lang`.

## Prüfen

```powershell
python playables/src/tower100-etagen/build.py --game "..\Relic Tower" --test NN
python -m http.server 8106 --bind 127.0.0.1
```

`http://localhost:8106/playables/_test_floor_NN.html?lang=de` und `?lang=en`: Etage komplett lösen (bis zur
Ergebnis-Karte), falsche Eingaben, Spielhand, keine Konsolenfehler, gemalte Grafiken liegen richtig
(Vergleich: `godot --path . --resolution 540x960 res://tests/art_check.tscn -- --floors=NN-NN` → `build/art_check/`).
Die `_test_*.html` nicht einchecken.
