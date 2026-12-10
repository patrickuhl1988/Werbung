"""Baut playables/pocket-planet-fluss.html: spielbare Anzeige „Zeichne einen Fluss“ für Pocket Planet.

    python playables/src/pocket-planet-fluss/build.py [--game "D:/Claude/Bridge"]

Ein trockenes, rissiges Tal von oben. Der Spieler zieht mit dem Finger einen Flusslauf von der Quelle bis zum
ausgetrockneten See (wie die Flüsse in Runde 3 des Spiels, scripts/sim/rivers.gd). Das Wasser folgt der Linie, das
Land wird grün, Pflanzen sprießen, der See füllt sich und die Tiere trinken. Danach braucht ein Dorf Wasser von einer
zweiten Quelle. Felsen stauen das Wasser („Fast!“), man zeichnet einfach außen herum weiter.
Figuren aus dem Tier-, Pflanzen- und Gebäudeatlas des Spiels, Regenbogen aus assets/fx, Klänge aus assets/audio/sfx,
Musik „Grünes Tal“ (Calm Acoustic Guitar, JorisVermeer, Pixabay Content License).
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "pocket-planet-common"))
import kit  # noqa: E402

# Wasser-Schleife: 7 s aus der Wellen-Ebene, das Ende in den Anfang überblendet (nahtlos), leiser Bass weg.
WATER = ("asplit[a][b];[a]atrim=0.6:7.6,asetpts=PTS-STARTPTS[x];[b]atrim=0:0.6,asetpts=PTS-STARTPTS[y];"
         "[x][y]acrossfade=d=0.6,highpass=f=160")
BIRDS = ("asplit[a][b];[a]atrim=1.0:8.0,asetpts=PTS-STARTPTS[x];[b]atrim=0:1.0,asetpts=PTS-STARTPTS[y];"
         "[x][y]acrossfade=d=1.0,highpass=f=300")

SPEC = {
    "id": "pocket-planet-fluss",
    "here": HERE,
    "hand": "geste-wischen.webp",
    "images": {
        "rainbow": ("fx/fx-regenbogen.webp", 256, 70),
    },
    "sprites": {
        # trockenes Tal
        "duerre": ("plants", "duerrebusch", 130), "steppe": ("plants", "steppengras", 120),
        "fels1": ("plants", "fels-1", 190), "fels2": ("plants", "fels-2", 180),
        # Ufer und grünes Tal
        "schilf": ("plants", "schilf", 130), "seerosen": ("plants", "seerosen", 130), "gras": ("plants", "grasbuesche", 120),
        "baum1": ("plants", "laubbaum-1", 170), "baum2": ("plants", "laubbaum-2", 170), "frucht": ("plants", "fruchtbaum-1", 170),
        "bluehmoos": ("plants", "bluehmoos", 120), "beeren": ("plants", "beerenbusch", 120), "farn": ("plants", "farnbusch", 120),
        "puste": ("plants", "pusteblumen", 110),
        # Tiere am See
        "herdentier": ("animals", "herdentier", 150), "giraffe": ("animals", "giraffe", 170),
        "flamingo": ("animals", "flamingo", 130), "hirsch": ("animals", "hirsch", 150),
        # Dorf
        "huette": ("buildings", "huette", 150), "flussdorf": ("buildings", "fluss-dorf", 190), "feld": ("buildings", "feld", 140),
        "bew1": ("buildings", "mensch-bewohner-1", 90), "bew2": ("buildings", "mensch-bewohner-2", 90),
        "bew3": ("buildings", "mensch-bewohner-4", 100),
    },
    "sfx": {
        "water": ("amb_layer_wellen_loop.ogg", [], WATER),
        "birds": ("amb_layer_voegel_loop.ogg", [], BIRDS),
        "land_lower": ("land_lower.ogg", ["-t", "0.42"], "afade=t=in:d=0.02,afade=t=out:st=0.22:d=0.2,highpass=f=120"),
        "arrow_blocked": ("arrow_blocked.ogg", [], None),
        "life_spark": ("life_spark.ogg", [], None),
        "lifeform_new": ("lifeform_new.ogg", [], None),
        "goal_done": ("goal_done.ogg", [], None),
        "rainbow": ("rainbow.ogg", [], None),
        "ui_tap": ("ui_tap.wav", [], None),
    },
    "music": ("radio_2_gruenes_tal", 4.0, 34.0),
    "limit_kb": 800,
}

if __name__ == "__main__":
    kit.build(SPEC)
