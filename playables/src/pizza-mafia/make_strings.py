"""Stellt die Texte der Pizza-Mafia-Anzeigen in den 20 Sprachen des Spiels zusammen.

    python playables/src/pizza-mafia/make_strings.py "<Pfad>/Pizza Mafia/pizza-mafia"

Quelle sind die Übersetzungen des Spiels (game/data/i18n/<code>.json, deutsche Texte als Schlüssel) und die
Store-Schlagzeilen (tools/store/shots/captions.json). Nur drei Texte sind eigene Übersetzungen (OWN).
Ergebnis: strings.json neben diesem Skript.
"""
import json
import os
import re
import sys

ROOT = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
LANGS = ["de", "en", "fr", "es", "pt_BR", "it", "nl", "sv", "pl", "tr", "ru", "ar", "hi", "id", "th", "vi", "ja", "ko", "zh_CN", "zh_TW"]

GAME = {
    "you": "Du", "turn": "DU BIST DRAN", "thinking": "%s überlegt …", "stones": "%d Steine", "target": "Ziel %d",
    "hint": "Tipp: Spalte %d", "win": "Gewonnen!", "lose": "Verloren", "draw": "Remis!", "again": "Nochmal", "go": "Los geht's!",
    "kitchen": "Die Küche", "villa": "Die Villa", "luigiTitle": "der Lehrling", "donnaTitle": "Endboss · Revier 3",
    "rule": "Regelbruch: ", "donnaRule": "Startet mit 5 Punkten und kopiert dein teuerstes Relikt. Wirft nie zweimal hintereinander in dieselbe Spalte.",
    "chooseRelic": "Relikt wählen", "rivalRelic": "Relikt des Gegners · %s",
    "r_eroeffnungsangebot": "Eröffnungsangebot", "d_eroeffnungsangebot": "Dein erster Coup jeder Partie zählt doppelt.",
    "r_kettenraucher": "Kettenraucher", "d_kettenraucher": "Jede Kettenstufe gibt +2 statt +1 Mult.",
    "r_schiefer_turm": "Schiefer Turm", "d_schiefer_turm": "Senkrechte Reihen geben +1 Mult.",
    "chili": "Chili", "gold": "Goldstück", "daily": "Tagescoup #%d", "goal": "Hol %d Punkte mit %d %s.", "move": "Zug",
    "moveOf": "Zug %d / %d", "retry": "Knapp daneben – versuch's nochmal!", "firstCoup": "Dein erster Coup!",
    "tapGold": "Tippe auf die goldene Spalte. Dein Stein fällt nach unten.", "chainSrc": "Kette! Kette! Kette!",
    "twoLines": "Kassiere zwei Reihen auf einmal.",
    "luigi_start": "Mamma mia, mein erster Einsatz!", "luigi_hurt": "Wie hast du das gesehen?", "luigi_chain": "Das … geht so weiter?",
    "luigi_coup": "Ka-tsching! Glaube ich.", "luigi_lose": "Gut gespielt, Chef.", "luigi_win": "Ich hab gewonnen? Ich hab gewonnen!",
    "donna_start": "Setzen Sie sich.", "donna_hurt": "Hm.", "donna_chain": "Elegant.", "donna_coup": "Natürlich.",
    "donna_lose": "Die Familie hat eine neue Spitze.", "donna_win": "Die Familie bleibt, wie sie ist.",
}
CAPTIONS = {"capCoup": 0, "capBoss": 1, "capVenues": 2, "capRun": 3, "capDaily": 4}
OWN = {
    "cta": {"de": "Jetzt spielen", "en": "Play now", "fr": "Jouer maintenant", "es": "Jugar ahora", "pt_BR": "Jogar agora", "it": "Gioca ora",
            "nl": "Nu spelen", "sv": "Spela nu", "pl": "Zagraj teraz", "tr": "Şimdi oyna", "ru": "Играть", "ar": "العب الآن", "hi": "अभी खेलें",
            "id": "Main sekarang", "th": "เล่นเลย", "vi": "Chơi ngay", "ja": "今すぐプレイ", "ko": "지금 플레이", "zh_CN": "立即开玩", "zh_TW": "立即開玩"},
    "adLabel": {"de": "Spielbare Anzeige", "en": "Playable ad", "fr": "Pub jouable", "es": "Anuncio jugable", "pt_BR": "Anúncio jogável",
                "it": "Annuncio giocabile", "nl": "Speelbare advertentie", "sv": "Spelbar annons", "pl": "Grywalna reklama", "tr": "Oynanabilir reklam",
                "ru": "Играбельная реклама", "ar": "إعلان قابل للعب", "hi": "खेलने योग्य विज्ञापन", "id": "Iklan yang bisa dimainkan", "th": "โฆษณาที่เล่นได้",
                "vi": "Quảng cáo chơi thử", "ja": "プレイアブル広告", "ko": "플레이어블 광고", "zh_CN": "可试玩广告", "zh_TW": "可試玩廣告"},
    "solved": {"de": "Gelöst!", "en": "Solved!", "fr": "Résolu !", "es": "¡Resuelto!", "pt_BR": "Resolvido!", "it": "Risolto!", "nl": "Opgelost!",
               "sv": "Löst!", "pl": "Rozwiązane!", "tr": "Çözüldü!", "ru": "Решено!", "ar": "تم الحل!", "hi": "हल हो गया!", "id": "Terpecahkan!",
               "th": "ไขได้แล้ว!", "vi": "Đã giải!", "ja": "クリア！", "ko": "해결!", "zh_CN": "解开了！", "zh_TW": "解開了！"},
}


def sentence_case(text, lang):
    if lang == "tr":
        text = text.replace("I", "ı").replace("İ", "i")
    low = text.lower()
    return low[:1].upper() + low[1:] if low[:1].upper() != low[:1] or lang not in ("tr",) else low[:1].upper() + low[1:]


captions = json.load(open(os.path.join(ROOT, "tools", "store", "shots", "captions.json"), encoding="utf-8"))["captions"]
out, missing = {}, []
for lang in LANGS:
    table = {} if lang == "de" else json.load(open(os.path.join(ROOT, "game", "data", "i18n", lang + ".json"), encoding="utf-8"))
    s = {}
    for key, src in GAME.items():
        if lang == "de":
            s[key] = src
        elif src in table:
            s[key] = table[src]
        else:
            missing.append((lang, key))
            s[key] = None
    s["turn"] = sentence_case(s["turn"], lang)
    if lang == "tr":
        s["turn"] = "S" + s["turn"][1:]
    s["chain"] = re.split(r"[!！。.]", s.pop("chainSrc"))[0].strip()
    for key, idx in CAPTIONS.items():
        s[key] = captions[lang][idx].replace("\n", " ").replace("  ", " ")
    for key, per in OWN.items():
        s[key] = per[lang]
    out[lang] = s
if missing:
    raise SystemExit("Fehlende Übersetzungen: %r" % missing)
json.dump(out, open(os.path.join(HERE, "strings.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1, sort_keys=True)
print(len(out), "Sprachen,", len(out["de"]), "Texte")
for lang in ("en", "tr", "ja", "ar"):
    print(lang, out[lang]["turn"], "|", out[lang]["chain"], "|", out[lang]["goal"], "|", out[lang]["capCoup"])
