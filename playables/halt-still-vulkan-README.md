# Halt still! – „Der Riesenpickel“ (`halt-still-vulkan.html`)

Spielbare Anzeige für **„Halt still! Pickel & Pflege“** (Android `de.patrickuhl.dropandmatch`).

## Was die Anzeige macht
- Ein einziger, riesiger, praller Pickel auf der Wange in Nahansicht, zwei Fingerkuppen links und rechts.
- **Gedrückt halten** (irgendwo auf den Bildschirm) baut Druck auf: Druckanzeige mit grünem Sweet-Spot, die Haut wölbt sich und
  legt Falten, der Pickel bläht sich auf, glänzt und zittert, `press_creak`-Schleife steigt in Pegel und Tonhöhe.
  Sanfte Führung: „Etwas fester!“, „Genau so – halten!“, „Langsam …“ – kein Scheitern.
- Er platzt: großer Pop (+ Bass-Schlag), Blitz, Kamera-Wackeln, Fontäne aus Tröpfchen, Kleckse auf der „Kameralinse“, die langsam
  herunterlaufen, Vibration.
- Danach sprudelt es in **4 Schüben**: der Eiter quillt als dicker, glänzender, sich schlängelnder Strang heraus
  (Verlet-Kette mit eingeprägter Krümmung, zieht zäh nach, reißt mit `strand_snap` ab und rutscht die Wange hinunter).
  `ooze`-Schleife an die Flussrate gekoppelt, blubbernde `pop_small`, `leak_start` je Schub, Combo-Banner mit steigender Tonhöhe,
  Zähler „+3,1 cm“ … bis **12,4 cm**.
- Zum Schluss der **Kern**: noch einmal drücken, er ploppt heraus (`pop_core`), fliegt auf die Linse, Banner **„MEGA!“**.
- Wattepad wischt, Rötung blasst ab, die Stelle heilt sichtbar; **Vorher/Nachher**-Schieber, „Perfekt!“ → `wm:cleared`,
  2 s später Endkarte (Logo/Icon, „Jetzt spielen“).
- Selbstspiel nach 5 s ohne Eingabe (Hand sichtbar), `?qa=auto` sofort; bis zur Endkarte ca. 25 s (mit 5 s Wartezeit ca. 30 s).
- Sprachen: Deutsch und Englisch (`navigator.language` bzw. `?lang=de|en`).

## Herkunft Bild und Ton
- Alles aus dem Spielprojekt `D:/Claude/dropn match` (nur gelesen):
  Hauttextur `assets/images/macro/skin_cheek.png`, Wattepad `assets/images/tools/cotton_pad.png`,
  Icon `assets/images/ui/icon.png`, Logo `assets/images/ui/logo.png` (Endkarte deutsch).
- Klänge `assets/sounds/` (ElevenLabs, für das Spiel erzeugt): `pop_big`, `pop_core`, `leak_start`, `ooze`, `press_creak`,
  `splat`, `strand_snap`, `pop_small`, `skin_touch`, `skin_release`, `f_hold`, `f_relief`, `ui_*`, `fizz`, `wipe_pad`,
  `amb_bathroom`. Pegel werden beim Bauen per ffmpeg auf Ziel-Mittelpegel gebracht (Spitze ≤ −0,8 dB).
- Pickel, Haut-Wölbung, Rötung, Eiter, Tropfen, Spritzer, Finger, Kern: programmiert (WebGL-Shader für die Haut, Canvas für den Rest).
  Ohne WebGL (oder `?gl=0`) zeichnet ein einfacher Canvas-Ersatz die Haut.

## Bauen und Prüfen
```
python playables/src/halt-still-vulkan/build.py            # [--game "D:/Claude/dropn match"], Zwischendateien in .build/
node playables/src/halt-still-vulkan/qa.cjs --shots <ordner>            # Selbstspiel, 6 Größen
node playables/src/halt-still-vulkan/qa.cjs --real --shots <ordner>     # echte Touch-Eingaben per CDP
```
Größe ca. 445 KB. Leistung: Haut-Shader mit max. 1,5-facher Auflösung, fällt bei < 40 fps auf 1× zurück; Partikel und Tropfen begrenzt.

## Brücke
`wm:ready` beim ersten gezeichneten Bild, `wm:cleared` genau einmal beim Vorher/Nachher („Perfekt!“), Store-Knopf oben und auf der
Endkarte → `wm:cta` (Fallback mraid / FbPlayableAd / dapi / Store-Link). `wm:mute`, `wm:pause`, `wm:resume` werden befolgt.
Ton erst nach der ersten Berührung, Ton-Knopf oben. Eingebettet (`wm-embed`) ist der eigene Store-Knopf ausgeblendet.

## Einbinden

Eintrag für `creatives` (seit 27.12.2026 in den Playable-Configs, 2×):

```json
{
  "id": "halt-still-vulkan-playable",
  "kind": "game",
  "title": { "de": "Halt still!", "en": "Hold Still!" },
  "tagline": { "de": "Drück den Riesenpickel aus – es sprudelt!", "en": "Pop the giant pimple – watch it gush!" },
  "icon": "https://patrickuhl1988.github.io/Werbung/images/icons/halt-still.png",
  "media": {
    "portrait": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/halt-still-vulkan.html" },
    "landscape": { "type": "playable", "src": "https://patrickuhl1988.github.io/Werbung/playables/halt-still-vulkan.html" }
  },
  "target": { "android": "de.patrickuhl.dropandmatch" },
  "status": "live",
  "_note": "unbekannt – noch nicht bewertet"
}
```
