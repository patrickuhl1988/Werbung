# Pocket Planet Playables Runde 2 – gemeinsame Regeln (für alle fünf neuen Anzeigen)

Repo: `D:/Claude/werbung-pocket-planet-runde2` (Klon von github.com/patrickuhl1988/Werbung). Spielprojekt (nur lesen!):
`D:/Claude/Bridge` (Godot, Pocket Planet, Paket `de.bridgeroyale.app`). Alle Texte/Kommentare/README auf Deutsch.

## Aufbau einer Anzeige
- `playables/src/<id>/build.py` – Stückliste, ruft `kit.build(SPEC)` (siehe `pocket-planet-common/kit.py`, Docstring).
- `playables/src/<id>/template.html` – Marken `/*__KIT_CSS__*/`, `<!--__KIT_HEAD__-->`, `/*__DATA__*/`, `/*__KIT_JS__*/` genau einmal.
  Vor `/*__KIT_JS__*/` definieren: `DATA`, `GAME` (= id), `TEXT` (jeder Schlüssel 7 Sprachen de,en,es,fr,it,nl,pt), `LEVEL` (Lautstärken je Klang, `music`).
  Danach `kit.run({ reset, step(dt), draw(), resize(), down(x,y), move(x,y), up(x,y), qa() })`.
  Der Body enthält nur `<div id="main">…<div id="stage"></div>…</div>` (+ eigene Elemente); Kopfzeile, Ziel-Panel, JOCULUS,
  Hand, Banner, Endkarte baut der Baukasten selbst.
- Ausgabe `playables/<id>.html` (eine Datei, alles Base64, **≤ 800 KB**, keine externen Adressen, kein fetch/Storage).
- Referenz-Anzeige: `playables/src/pocket-planet-evolution/` (fertig, so soll es aussehen und sich anfühlen).
- `kit.js` / `kit.css` / `kit.py` / `kit-head.html` NICHT ändern (andere Anzeigen bauen parallel darauf). Fehlt etwas, lokal im
  eigenen Template lösen und im Abschlussbericht als Wunsch nennen. Keine Funktion im Template so nennen wie eine im Baukasten
  (z. B. nicht `hand`, `burst`, `glow`, `tag`, `banner`, `flash`, `shake`, `cue`, `loop`, `synth`, `send`, `ready`, `cleared`, `endCard`, `head`, `idle`).

## Was der Baukasten bietet (kit.js lesen!)
Hilfen `L(key)`, `$`, `clamp/lerp/smooth/back/outCubic/rng`, `IMG[key]` (geladene Bilder), `webp(key)`, `canvas(w,h)`, `g` (2D-Kontext der
Spielfläche, schon mit dpr skaliert, vor `draw()` geleert), `W/H`, `clock`, `idle()`, `touched`, `lastInput`, `QA`, `SPEED`.
Ton (erst nach erster Berührung, `wake()` macht der Baukasten bei pointerdown): `cue(key, pitch, gain, delay)`, Schleifen
`loop(key, pegel0..1, tempo)`, `synth.pop(k) / step(k) / chord(base) / whoosh() / boom() / sparkle() / noise({...}) / note(n)`.
Rückmeldung: `hand("tap"|"drag"|"drive"|"", x, y[, x1, y1])`, `bubble(text, x, y)`, `tag(text, x, y, plain)`, `banner(text, small)`,
`flash(a, col)`, `shake(px)`, `burst(x, y, n, {kind:"dot"|"star"|"glow"|"confetti"|"img", cols, speed, grav, size, life, dir, spread})`,
`flyers.push({...})`/`flyTo(img,x,y,el,size,done)`, `glow(ctx,x,y,r,a,"r,g,b")`, `star(...)`, `drawFit(ctx,im,x,y,s,rot,alpha,flip)`,
`drawStand(ctx,im,x,y,s,alpha,flip,squash)` (Fußpunkt). Brücke: `cleared({...})` genau einmal, wenn das Ziel erreicht ist;
`endCard({ title:[zeile1, zeile2], thumbs: html, pitch })`. `head(titel, ziel)` setzt das Ziel-Panel. Dunkles Thema: `document.body.classList.add("dark")`.
Hintergrund: `$("bg").style.backgroundImage = "url(" + webp(key) + ")"`.

## Gestaltungsregeln (aus der Recherche, verbindlich)
1. Der erste Frame ist spielbar, kein Intro. Mechanik in 2–3 s verstanden. Ziel-Panel: kurzer Titel + ein Satz.
2. Genau eine Tutorial-Hand auf der einzigen nötigen Aktion: ab ~0,7 s ohne Eingabe; verschwindet bei Berührung, kommt nur bei Stillstand wieder.
3. Wer nur zuschaut, sieht alles: nach 6 s ohne Eingabe (nach einem Selbstzug 3,2 s, mit `?qa=auto` sofort ~0,5 s) spielt die Anzeige
   den nächsten Zug selbst (`hand("drive", …)` zeigt dabei den Finger). Selbstspiel bis zur Endkarte ca. 25–35 s.
4. Vorher → Nachher: sichtbarer Fortschritt (Zähler/Leiste in einem `.panel.meter`), am Ende ein großer Belohnungsmoment, dann `cleared()` und ~1,5–2,5 s später `endCard()`.
5. Juice bei JEDER Aktion: Partikel, kleines `shake`, `flash` bei großen Momenten, `banner` für Höhepunkte, steigende Töne bei Serien (`synth.step(k)`), Spielklänge.
6. Publikum mit Kindern: keine Gewalt, kein Tod, keine Fake-Fails, keine irreführenden Tipps. Herausforderung sanft (Wahl, Zeitdruck light, „Fast!“ statt Strafe).
7. Nie automatisch zum Store; CTA nur oben (Baukasten) und auf der Endkarte.
8. Ton: Spielklänge aus `D:/Claude/Bridge/assets/audio/sfx`, Musik aus `assets/audio/music` (radio_1_sternenstille, radio_2_gruenes_tal,
   radio_3_funkenflug, radio_4_lagerfeuer), plus Synth-Akzente. Pegel so, dass nichts schrill ist; Schleifen weich ein/aus.
9. Hoch- und Querformat: muss in 360×540 (App-Overlay hoch), 320×420, 390×844, 510×360 (Overlay quer), 844×390 und 1024×600 gut aussehen,
   nichts abgeschnitten, Spielfläche groß. Performance: Galaxy A13 – keine riesigen Canvas-Operationen pro Frame, Partikel begrenzt.
10. Grafik nur aus dem Spiel: `assets/props/{animals,plants,buildings}-atlas.png` (Namen in `*-atlas.json`, per `sprites` in build.py),
    `assets/ui/**`, `assets/fx/*.webp` (schwarzer Hintergrund → mit `globalCompositeOperation = "lighter"` oder "screen" zeichnen),
    `assets/backgrounds/*.webp`, `pocket-planet-common/maps/*` (Planetenbilder). Übersichtsbilder der Atlanten liegen in
    `C:/Users/patri/AppData/Local/Temp/claude/s/950541007864/scratchpad/atlas-{animals,plants,buildings}.png` (mit Read ansehen).
11. Namen/Texte möglichst aus dem Spiel (`data/*.json`, Übersetzungen `data/i18n/{en,es,fr,it,pt}.tres`; Niederländisch selbst).
    Hilfsskript: `python -I C:/Users/patri/AppData/Local/Temp/claude/s/950541007864/scratchpad/tr.py "Deutscher Text" …`.

## Prüfen (Pflicht)
- Bauen: `python playables/src/<id>/build.py`
- QA: `node playables/src/pocket-planet-common/kit-qa.cjs <id> --shots <scratch-ordner> --at 1,3,6,10,16,24,34 --sizes 360x540,844x390`
  (weitere Größen mit `--sizes 320x420,510x360,1024x600`; `--manual` ohne Selbstspiel; `--eval '<js>'` liest Werte aus;
  `--query "x=1"` hängt Parameter an). Muss für alle Größen `ok` melden. Bildschirmfotos ANSEHEN (Read auf PNG) und nachbessern, bis es richtig gut aussieht.
- Echte Eingabe zusätzlich prüfen (z. B. per CDP-Touch im eigenen Skript oder `--manual` + `--eval`, das Pointer-Events auslöst).

## Abgabe
- `playables/src/<id>/{build.py,template.html}`, `playables/<id>.html`, `playables/<id>-README.md` (Stil wie `playables/pocket-planet-fossil-README.md`:
  Beschreibung, Herkunft der Bilder/Klänge/Musik mit Lizenz, Bauen und prüfen, Brücke, Abschnitt „Einbinden“ mit dem `creatives`-Eintrag:
  id `<id>-playable`, kind game, title Pocket Planet, tagline de/en, icon `https://patrickuhl1988.github.io/Werbung/images/icons/pocket-planet.png`,
  media portrait+landscape `{type:"playable", src:"https://patrickuhl1988.github.io/Werbung/playables/<id>.html"}`, target android `de.bridgeroyale.app`,
  accent, status live, tags).
- KEIN git commit/push, KEINE Änderungen an `config/`, an anderen Anzeigen oder am Spielprojekt.
- Abschlussbericht (kurz): was die Anzeige macht, Größe in KB, QA-Ergebnis je Größe, Pfade zu 2–3 besten Bildschirmfotos, offene Punkte/Wünsche an den Baukasten.
