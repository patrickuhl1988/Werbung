"""Baut playables/pocket-planet-tiefsee.html: spielbare Anzeige „Mos Tauchgang in die Tiefsee“ für Pocket Planet.

    python playables/src/pocket-planet-tiefsee/build.py [--game "D:/Claude/Bridge"]

Mo sinkt in der Taucherkugel durch Sonnen-, Dämmer- und Mitternachtszone bis zu den Schwarzen Rauchern. Der Spieler
lenkt die Kugel mit dem Finger nach links und rechts, berührt Tiefseewesen (Fund → Fundleiste) und Luftblasen (Luft),
weicht Quallen aus. Unten zieht der Riesenkalmar vorbei: „Neu im Tauchbuch!“. Vorlage ist Runde 3 im Spiel
(scripts/sim/dive.gd, data/round3.json). Bilder aus assets/ui/tiefsee und dem Tieratlas, Klänge aus assets/audio/sfx,
Musik „Sternenstille“ (Space, Sub_Clair, Pixabay Content License).
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "pocket-planet-common"))
import kit  # noqa: E402

ZONES = ["sonne", "daemmer", "mitternacht", "raucher"]
CREATURES = ["anemonenfisch", "sardinenkugel", "mondfisch", "beilfisch", "glaskopffisch", "staatsqualle",
             "vampirtintenfisch", "pelikanaal", "dumbo-oktopus", "yetikrabbe", "pompejiwurm", "roehrenwurmgarten"]

SPEC = {
    "id": "pocket-planet-tiefsee",
    "here": HERE,
    "images": dict(
        {"z-" + z: ("ui/tiefsee/zone-%s.webp" % z, 768, 70) for z in ZONES},
        **{"c-" + c: ("ui/tiefsee/%s.webp" % c, 176, 80) for c in CREATURES},
        **{
            "c-riesenkalmar": ("ui/tiefsee/riesenkalmar.webp", 256, 82),
            "kugel": ("ui/tiefsee/mo-tauchkugel.webp", 224, 84),
            "luft": ("ui/tiefsee/luft.webp", 112, 82),
        }),
    "sprites": {"qualle": ("animals", "qualle-blau", 150)},
    "sfx": {
        "amb_ocean_loop": ("amb_ocean_loop.ogg", [], None),
        "lifeform_new": ("lifeform_new.ogg", [], None),
        "goal_done": ("goal_done.ogg", [], None),
        "epoch_complete": ("epoch_complete.ogg", [], None),
        "ui_tap": ("ui_tap.wav", [], None),
    },
    "music": ("radio_1_sternenstille", 20.0, 36.0),
    "limit_kb": 800,
}

if __name__ == "__main__":
    kit.build(SPEC)
