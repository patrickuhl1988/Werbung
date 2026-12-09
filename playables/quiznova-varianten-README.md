# QuizNova – fünf spielbare Anzeigen im Spiel-Look (09.12.2026)

| Datei | Spielart | Fragen | Musik |
|---|---|---|---|
| `quiznova-wow.html` | Klassisch: „Unglaublich, aber wahr?“ – Timer-Ring um die Karte, Zeitbonus, Professor Eule erklärt | 6 Staun-Fragen (Wissenschaft/Geschichte, z. B. Merkur-Tag, Emu-Krieg, Ötzi, grüne Sahara) | Abenteuer |
| `quiznova-blitz.html` | Blitz: 30 s, jede richtige Antwort +3 s, Combo / ON FIRE | 10 schnelle Fragen (Mauerfall, Mondlandung, Nintendo, Bluetooth …) | Sport |
| `quiznova-wo-bin-ich.html` | Bildrätsel „Wo bin ich?“: Hinweise aufdecken kostet je 20 % Punkte | Petra, Tor zur Hölle, Komodo, Island, Galápagos, Spitzbergen | Geografie |
| `quiznova-zoom.html` | Bildrätsel „Zoom-Detektiv“ (16× → 1×), Familien-Motiv mit Kinderbildern | Blauwal, Mond, Bienenstock, Brezel, Zahn, Feuerwehrauto | Menü |
| `quiznova-joker.html` | Marathon-Look: 3 Leben + Joker 50:50, Zeit-Stopp, Streak-Schutz, Publikum | 6 Film-/Gaming-Fragen (Wilhelm-Schrei, erster eBay-Artikel, Indiana Jones …) | Film |

- Eine HTML-Datei je Anzeige (≈ 475–720 KiB), alles eingebettet, keine externen Aufrufe.
- Fragen, Bilder, Kategorie-Farben, Begriffe (6 Sprachen: de, en, es, fr, it, th; `?lang=`), Klänge je Kategorie und
  Musik (18-s-Schleife, Lautheit wie `quiznova.html`) kommen direkt aus dem Spiel.
- Hook-Karte (2,3 s oder Tippen), danach eine Runde; Zuschauer ohne Eingabe sehen eine Hand und die Runde spielt sich
  selbst. Endkarte mit Ergebnis, Store-Knopf und „Noch eine Runde“.
- Bridge wie `quiznova.html`: `wm:ready` (einmal), `wm:cleared` (`game:'quiznova'`, `variant`, `correct`, `total`),
  `wm:cta`; hört auf `wm:mute`, `wm:pause`, `wm:resume`; `?muted=1`, `?chrome=0/1`, Blöcke `wm-embed`, `wm-brand`,
  `joculus-music`.
- Geprüft: 390×780, 360×470, 320×400, 640×360 (alle Fragen × alle Sprachen ohne Überlauf).
- Quelle: `src/quiznova-varianten/` (Vorlage `game-template.html`, Bau `build-variants.mjs`; läuft im QuizNova-Repo:
  `node scripts/playable/build-variants.mjs`).
- Eingetragen als `quiznova-wow-playable`, `quiznova-blitz-playable`, `quiznova-wo-bin-ich-playable`,
  `quiznova-zoom-playable`, `quiznova-joker-playable`. Note: unbekannt – noch nicht bewertet.
