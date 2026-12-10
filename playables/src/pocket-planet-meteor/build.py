"""Baut playables/pocket-planet-meteor.html: spielbare Anzeige „Meteor-Schleuder: Forme deinen Planeten“ für Pocket Planet.

    python playables/src/pocket-planet-meteor/build.py [--game "D:/Claude/Bridge"]

Nach dem Schleuder-Minispiel des Spiels (scripts/ui/games/sling_session.gd): zurückziehen, zielen, loslassen. Drei Würfe
auf den goldenen Ring verwandeln einen kahlen Urplaneten – Eiskomet (Ozeane), Fels-Meteorit (Land hebt sich),
Lebensfunke (Pflanzen und Tiere). Planetenansichten aus pocket-planet-common/maps, Effekte aus assets/fx, Figuren aus den
Atlanten des Spiels, Klänge aus assets/audio/sfx, Musik „Sternenstille“ (Space, Sub_Clair, Pixabay Content License).
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "pocket-planet-common"))
import kit  # noqa: E402

SPEC = {
    "id": "pocket-planet-meteor",
    "here": HERE,
    "hand": "geste-wischen.webp",
    "images": {
        "bg": ("backgrounds/hintergrund-milchstrasse.webp", 900, 64),
        "schweif": ("fx/fx-meteor-schweif.webp", 200, 80),
        "einschlag": ("fx/fx-grosser-einschlag.webp", 220, 78),
        "ring": ("fx/fx-einschlag-ring.webp", 220, 78),
        "funke": ("fx/fx-funke.webp", 180, 80),
        "dampf": ("fx/fx-dampf.webp", 150, 76),
        "rauch": ("fx/fx-rauch.webp", 150, 76),
        "stein": ("ui/minigames/wurfstein.webp", 150, 82),
        "mo": ("ui/mo/mo-staunend.webp", 150, 82),
        "mo-froh": ("ui/mo/mo-froh.webp", 150, 82),
    },
    "sprites": {
        "baum": ("plants", "laubbaum-1", 130), "palme": ("plants", "palme-1", 130), "tanne": ("plants", "nadelbaum-1", 120),
        "langhals": ("animals", "urzeit-langhals", 150), "herde": ("animals", "herdentier", 130),
        "giraffe": ("animals", "giraffe", 130), "vogel": ("animals", "vogel", 110), "wal": ("animals", "wal", 130),
        "fisch": ("animals", "fisch-sprung", 110),
        "fels1": ("plants", "fels-1", 120), "fels2": ("plants", "fels-2", 110),
    },
    "common": {
        "p-fels": ("planet-fels-thumb.png", 512, 80),
        "p-ozean": ("planet-ozean-thumb.png", 512, 80),
        "p-gruen": ("planet-gruen-thumb.png", 512, 80),
    },
    "sfx": {
        "meteor_rock": ("meteor_rock.ogg", [], None),
        "meteor_ice": ("meteor_ice.ogg", [], None),
        "land_raise": ("land_raise.ogg", [], None),
        "volcano_erupt": ("volcano_erupt.ogg", [], "atrim=0:1.8,afade=t=out:st=1.2:d=0.6"),
        "life_spark": ("life_spark.ogg", [], None),
        "lifeform_new": ("lifeform_new.ogg", [], None),
        "epoch_complete": ("epoch_complete.ogg", [], None),
        "goal_done": ("goal_done.ogg", [], None),
        "ui_tap": ("ui_tap.wav", [], None),
    },
    "music": ("radio_1_sternenstille", 20.0, 34.0),
    "limit_kb": 800,
}

if __name__ == "__main__":
    kit.build(SPEC)
