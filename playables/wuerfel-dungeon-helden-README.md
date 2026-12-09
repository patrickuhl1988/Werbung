# Würfel Dungeon – drei Helden-Anzeigen

Live:
- https://patrickuhl1988.github.io/Werbung/playables/wuerfel-dungeon-waechter.html
- https://patrickuhl1988.github.io/Werbung/playables/wuerfel-dungeon-wanderer.html
- https://patrickuhl1988.github.io/Werbung/playables/wuerfel-dungeon-heldenwahl.html

Würfel Dungeon (Godot, `C:\Claude\Würfel Dungeon`), Store-Ziel `com.patrickuhl.wuerfeldungeon`.
Regeln wie im Spiel: 5 Würfel, 2 Neuwürfe, Kombos auf Angriff / Schild / Heilung, Gegnerabsichten aus den
Spieldaten, Wächter +3 Schutz zu Kampfbeginn und Schildstoß (min(12, ⌈Schutz/2⌉) Schutz → doppelter Angriff),
Wanderer Alles-auf-Angriff +20 % und Glückswurf (ein Würfel neu).

| Datei | Held | Ablauf |
|---|---|---|
| `wuerfel-dungeon-waechter.html` | Wächter + Upgrade „Eherne Mauer“ | Heldentafel → Upgrade-Karte → Moosgolem (geführt: Full House ins Schild, Schildstoß + Vierling) → Eisenmaul frei gespielt |
| `wuerfel-dungeon-wanderer.html` | Wanderer | Rostratte (Drilling, alles auf Angriff) → Flüsterling (Glückswurf macht die Große Straße) → Würfelfresser frei gespielt |
| `wuerfel-dungeon-heldenwahl.html` | Spieler wählt | Heldenwahl → Endboss „Das Auge der Sechs“ (erster Wurf Vierling), Sieg → erneut wählen |

Geführte Züge haben feste erste Würfe und Hinweise mit Hand; danach echter Zufall (Neuwürfe treffen zu 40 % die
Augenzahl gehaltener Würfel). Die freien Endkämpfe starten angeschlagen (Eisenmaul 48, Würfelfresser 52 LP),
damit man mit normalem Spiel gewinnt. Endkarte bei Sieg oder Niederlage mit Store-Knopf und „Noch einmal“.

Bilder: Helden und Gegner in Godot aus den echten 3D-Modellen gerendert
(`godot/tests/playable_render_helden.gd` im Spielordner), Heldenporträts aus den Spielgrafiken, als WebP.
Kampfbildschirm 1:1 nach dem Kampf-Redesign des Spiels (`godot/art/kampf-redesign/layout.json`, logisch
360 × 800 pt): Mondhalle als Hintergrund (Heiligtum beim Endboss), Plaketten, Leisten mit Schraffur, Absicht,
Würfelbrett, Kombo-Karten, Felder Angriff/Schild/Heilung und „Neu würfeln“ als 9-Slice-Grafiken, Symbole als
SVG-Masken. Held links, Gegner rechts in getrennten Feldern; kurze Hochformate stauchen nur die Szene,
im Querformat steht die Konsole rechts neben der Szene. Klänge: die Soundeffekte des Spiels (`godot/audio`), Kampf- und Boss-Musik ist die
prozedurale Spielmusik aus `audio.js`, offline gerendert (`render-music.cjs`).
Sprachen: de, en, fr, it, es, th, ko, ja, zh (`?lang=`), Begriffe aus den Spiel-Locales.
wm-Bridge wie bei den übrigen Playables: `wm:ready`, `wm:cleared`, `wm:cta`; `wm:mute`/`wm:pause`/`wm:resume`.

Bauen: `node playables/src/wuerfel-dungeon-helden/build.cjs` (braucht den Spielordner, ffmpeg und
Puppeteer-Core aus dem Spiel für die Musik). Prüfen: `qa-host.html?src=../../wuerfel-dungeon-wanderer.html`.
