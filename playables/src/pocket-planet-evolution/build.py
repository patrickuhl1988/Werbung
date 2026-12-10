"""Baut playables/pocket-planet-evolution.html: spielbare Anzeige „Evolution“ für Pocket Planet.

    python playables/src/pocket-planet-evolution/build.py [--game "D:/Claude/Bridge"]

Von der Mikrobe bis zum Dorf: Auf jeder Stufe liegen zwei Bauplan-Karten des Spiels (assets/ui/cards/bauplan-*),
der Spieler wählt eine, das Wesen verwandelt sich. Figuren aus dem Tier-, Pflanzen- und Gebäudeatlas des Spiels,
Klänge aus assets/audio/sfx, Musik „Lagerfeuer & Türme“ (The Britons, Kevin MacLeod, Pixabay Content License).
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "pocket-planet-common"))
import kit  # noqa: E402

CARDS = ["fisch", "qualle", "amphibie", "schildkroete", "urzeit-raubechse", "urzeit-langhals", "affe-gross", "affe-baum",
         "feuerhueter", "neandertaler", "dorfmensch"]

SPEC = {
    "id": "pocket-planet-evolution",
    "here": HERE,
    "images": dict({"c-" + c: ("ui/cards/bauplan-%s.webp" % c, 300, 72) for c in CARDS},
                   **{"mo": ("ui/mo/mo-staunend.webp", 150, 82), "mo-froh": ("ui/mo/mo-froh.webp", 150, 82)}),
    "sprites": {
        "s-mikrobe": ("animals", "mikrobe", 200), "s-fisch": ("animals", "fisch-sprung", 220), "s-qualle": ("animals", "qualle", 220),
        "s-amphibie": ("animals", "amphibie", 220), "s-schildkroete": ("animals", "schildkroete", 220),
        "s-urzeit-raubechse": ("animals", "urzeit-raubechse", 256), "s-urzeit-langhals": ("animals", "urzeit-langhals", 256),
        "s-affe-gross": ("animals", "affe-gross", 240), "s-affe-baum": ("animals", "affe-baum", 240),
        "s-feuerhueter": ("animals", "feuerhueter-gruppe", 256), "s-neandertaler": ("animals", "neandertaler-gruppe", 256),
        "s-dorfmensch": ("animals", "dorfmensch-gruppe", 256),
        "huette": ("buildings", "huette", 170), "dorfhaus": ("buildings", "dorfhaus", 190), "feld": ("buildings", "feld", 170),
        "palme": ("plants", "palme-1", 200), "farn": ("plants", "baumfarn", 180), "baum": ("plants", "laubbaum-1", 220),
        "gras": ("plants", "grasbuesche", 140), "kelp": ("plants", "kelp", 180), "koralle": ("plants", "koralle-1", 150),
    },
    "sfx": {
        "card_appear": ("card_appear.wav", [], None),
        "card_choose": ("card_choose.ogg", [], None),
        "lifeform_new": ("lifeform_new.ogg", [], None),
        "life_spark": ("life_spark.ogg", [], None),
        "epoch_complete": ("epoch_complete.ogg", [], None),
        "goal_done": ("goal_done.ogg", [], None),
        "ui_tap": ("ui_tap.wav", [], None),
    },
    "music": ("radio_4_lagerfeuer", 6.0, 34.0),
    "limit_kb": 800,
}

if __name__ == "__main__":
    kit.build(SPEC)
