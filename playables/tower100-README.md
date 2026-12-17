# TOWER 100 – spielbare Anzeige

Live: https://patrickuhl1988.github.io/Werbung/playables/tower100.html

Seit 29.11.2026 neu gebaut im Design des Spiels (Nachtfunk) mit den überarbeiteten Etagen 1–3, den gemalten
Objekten und den neuen Klängen. Gebaut wird sie wie die Einzel-Etagen-Anzeigen mit
`playables/src/tower100-etagen/build.py`; Beschreibung, Bauen und Prüfen stehen in
[tower100-etagen-README.md](tower100-etagen-README.md). Der alte Baukasten (`playables/src/tower100/`) ist entfernt.

1. **Gesperrt.** Das fremde Handy summt und wacht auf. Nachricht antippen, Hintergrundfoto mit Kalender, unten
   entsperren, PIN nach dem Datumsformat des Handys (Deutsch 0306, Englisch 0603). Vertauscht gibt es „Fast!“.
2. **Kurzschluss.** Stockdunkles Treppenhaus. Die Taschenlampe des Handys (im Inventar antippen) folgt dem Finger.
   Vier Schalter, je zwei Lampen: A+C oder B+D machen Licht.
3. **Hausmeisterzimmer.** Topf zur Seite ziehen, Schlüssel auf die Schublade, UV-Lampe über die Figuren, Tresor
   mit den Tierschildchen 7-4-2.

## Einbinden

Aktiv (`tower100-playable`, zufällig gleichverteilt mit den anderen Demos) in `calm-arrow-puzzle-playables`, `dame-playables`, `drop-match-playables`, `muehle-playables`, `zip-werbe`, `kettro-werbe` (dort auch bei den Belohnungsanzeigen, erst ab dem Kettro-Build mit Ordner-Freigabe), `arrow-puzzle-werbe` und `claw-machine-heroes-playables`. Wind Isle: Tap & Reveal (ab dem Build nach 1.14.0) und Claw Machine Heroes (ab dem nächsten Build) übernehmen die Auswahl aus ihrer Config; ältere Builds sperren sie im Code. Das Symbol liegt unter `images/icons/tower100.png`, weil die Apps es nicht mitliefern. Eintrag für weitere Configs:

```json
{
  "id": "tower100-playable",
  "kind": "game",
  "title": { "de": "TOWER 100", "en": "TOWER 100" },
  "tagline": { "de": "Drei echte Escape-Rooms – direkt hier lösen.", "en": "Three real escape rooms – solve them right here." },
  "icon": "https://patrickuhl1988.github.io/Werbung/images/icons/tower100.png",
  "media": {
    "portrait": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/tower100.html" },
    "landscape": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/tower100.html" }
  },
  "target": { "android": "org.relictower.awakening" },
  "accent": "#FFB547",
  "status": "live",
  "tags": ["playable", "puzzle"]
}
```

In TOWER 100 selbst nicht eintragen (`excludeSelf`).

TOWER 100 selbst zeigt ab 0.3.3 (Werbemodul 1.2.0) die spielbaren Demos der anderen Spiele als freiwillige Belohnung für einen Hinweis. Die Auswahl steht in `config/relic-tower-playables-config.json`. 0.3.2 und älter lesen weiter `relic-tower-werbe-config.json`.
