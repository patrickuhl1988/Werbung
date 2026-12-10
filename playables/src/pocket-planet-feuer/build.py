"""Baut playables/pocket-planet-feuer.html: spielbare Anzeige „Waldbrand! Rette die Tiere“ für Pocket Planet.

    python playables/src/pocket-planet-feuer/build.py [--game "D:/Claude/Bridge"]

Eine Waldinsel brennt: Der Spieler zieht die Regenwolke des Dürre-Minispiels (assets/ui/minigames/wolke.webp,
scripts/ui/games/drought_session.gd) über ein Feuer und hält sie dort, bis es gelöscht ist (Antippen eines Feuers
schickt die Wolke hin). Feuer, Regen, Dampf, Blitz und Regenbogen sind die Wetterbilder des Spiels (assets/fx,
scripts/view/weather_view.gd), Bäume und Tiere stammen aus dem Pflanzen- und Tieratlas. Klänge aus assets/audio/sfx,
Musik „Funkenflug“ (Where a Mythical Creature Lives – Instrumental, UniqueCreativeAudio, Pixabay Content License).
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "pocket-planet-common"))
import kit  # noqa: E402


def seamless(start, length, fade=0.2):
    """ffmpeg-Filter: Ausschnitt mit geglätteter Lautstärke, dessen Ende weich in den Anfang überblendet (nahtlose Schleife)."""
    return ("dynaudnorm=f=150:g=7:m=30,atrim=%.2f:%.2f,asetpts=PTS-STARTPTS,asplit[a][b];"
            "[a]atrim=0:%.2f,asetpts=PTS-STARTPTS,afade=t=in:d=%.2f:curve=qsin[h];"
            "[b]atrim=%.2f:%.2f,asetpts=PTS-STARTPTS,afade=t=out:d=%.2f:curve=qsin[t];"
            "[h][t]amix=inputs=2:duration=first:normalize=0") % (
        start, start + length + fade, length, fade, length, length + fade, fade)


SPEC = {
    "id": "pocket-planet-feuer",
    "here": HERE,
    "hand": "geste-wischen.webp",
    "images": {
        "himmel": ("backgrounds/hintergrund-morgenhimmel.webp", 640, 60),
        "wolke": ("ui/minigames/wolke.webp", 300, 80),
        "feuer": ("fx/fx-feuer.webp", 200, 80),
        "regen": ("fx/fx-regen.webp", 150, 74),
        "dampf": ("fx/fx-dampf.webp", 140, 74),
        "rauch": ("fx/fx-rauch.webp", 120, 70),
        "blitz": ("fx/fx-blitz.webp", 200, 78),
        "sturm": ("fx/fx-sturmwolke.webp", 220, 76),
        "regenbogen": ("fx/fx-regenbogen.webp", 256, 80),
    },
    "sprites": {
        "t-laub1": ("plants", "laubbaum-1", 200), "t-laub2": ("plants", "laubbaum-2", 200),
        "t-laub3": ("plants", "laubbaum-3", 200), "t-nadel1": ("plants", "nadelbaum-1", 200),
        "t-nadel2": ("plants", "nadelbaum-2", 200), "t-frucht": ("plants", "fruchtbaum-1", 200),
        "farn": ("plants", "riesenfarn", 120), "schilf": ("plants", "schilf", 120), "gras": ("plants", "grasbuesche", 100),
        "a-hirsch": ("animals", "hirsch", 150), "a-baer": ("animals", "baer", 150), "a-fuchs": ("animals", "raeuber", 150),
        "a-luchs": ("animals", "luchs", 130), "a-otter": ("animals", "otter", 130), "a-vogel": ("animals", "vogel", 140),
    },
    "sfx": {
        "fire_crackle": ("fire_crackle.ogg", [], seamless(0.05, 1.6)),
        "rain": ("rain.ogg", [], seamless(0.25, 1.4)),
        "fire_doused": ("fire_doused.ogg", [], None),
        "thunder": ("thunder.ogg", [], None),
        "rainbow": ("rainbow.ogg", [], None),
        "goal_done": ("goal_done.ogg", [], None),
        "lifeform_new": ("lifeform_new.ogg", [], None),
        "ui_tap": ("ui_tap.wav", [], None),
    },
    "music": ("radio_3_funkenflug", 15.0, 34.0),
    "limit_kb": 800,
}

if __name__ == "__main__":
    kit.build(SPEC)
