"""Baut die zwei Modus-Anzeigen von Sort Rush.

  sort-rush-farbtuerme.html     – aus sort-rush.html: hohe Röhren, drei echte Bretter aus dem Modus „Farbtürme"
                                  (Stufe 1, 3 und 6 aus lib/sortrush/towerLevels.generated.ts)
  sort-rush-plueschparade.html  – aus plush-parade.html: gleicher Spielkern (Sort Rush hat die Plüschparade
                                  1:1 übernommen), aber Sort-Rush-Endkarte und Store-Ziel com.patrickuhl.sortrush

Aufruf im Werbung-Repo:
  python playables/src/sort-rush-modi/build.py --game "D:/Entwicklung/Desktop-Claude/Sort Rush"
Das App-Symbol kommt aus <game>/assets/images/icon.png (oder --icon <datei>) und landet zusätzlich als
images/icons/sort-rush.png. Aktuelles Store-Symbol (seit 11.11.2026, die Figuren mit Augen):
  --icon "D:/gamestudio-wiki/assets/img/games/store-20261111/sort-rush/icon.webp"
Die Soundeffekte der Farbtürme kommen aus farbtuerme-sfx.js (WebAudio, auf die Musik gestimmt).
"""
import argparse
import base64
import io
import json
import pathlib
import re

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[3]
PLAY = ROOT / 'playables'

ap = argparse.ArgumentParser()
ap.add_argument('--game', required=True)
ap.add_argument('--icon', help='App-Symbol (Standard: <game>/assets/images/icon.png)')
args = ap.parse_args()
GAME = pathlib.Path(args.game)
HERE = pathlib.Path(__file__).resolve().parent


def must_sub(pattern, repl, text, count=1, regex=False):
    """Ersetzen mit Prüfung: bricht ab, wenn die Stelle in der Vorlage fehlt."""
    if regex:
        new, n = re.subn(pattern, repl, text, count=0 if count == 0 else count)
    else:
        n = text.count(pattern)
        new = text.replace(pattern, repl) if count == 0 else text.replace(pattern, repl, count)
    if n == 0:
        raise SystemExit('Stelle nicht gefunden: ' + pattern[:80])
    if count and n < count:
        raise SystemExit('zu selten gefunden: ' + pattern[:80])
    return new


# ── App-Symbol ────────────────────────────────────────────────────────────────
icon = Image.open(args.icon or (GAME / 'assets/images/icon.png')).convert('RGBA')
icon_png = icon.resize((256, 256), Image.LANCZOS)
(ROOT / 'images/icons').mkdir(parents=True, exist_ok=True)
icon_png.save(ROOT / 'images/icons/sort-rush.png', optimize=True)
buf = io.BytesIO()
icon.resize((192, 192), Image.LANCZOS).save(buf, 'WEBP', quality=88)
ICON_URI = 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode()

# ── Farbtürme ─────────────────────────────────────────────────────────────────
gen = (GAME / 'lib/sortrush/towerLevels.generated.ts').read_text(encoding='utf-8')
rows = re.findall(r"^\s*'([0-9,]+);[0-9]*',?$", gen, re.M)
STAGES = [1, 3, 6]
levels, caps = [], []
for s in STAGES:
    tubes = [[int(c) for c in t] for t in rows[s - 1].split(',')]
    caps.append(len(tubes[0]))
    levels.append(tubes + [[], []])  # zwei leere Röhren wie TOWER_SPARE_TUBES

src = (PLAY / 'sort-rush.html').read_text(encoding='utf-8')
h = src
h = must_sub('<title>Sort Rush — Your little moment of joy</title>', '<title>Sort Rush — Color Towers</title>', h)
# Röhrenhöhe folgt der Kapazität (--cap); bei 4 ergibt das genau die alte Höhe (4·Kugel + 32 px).
h = must_sub('height:calc(var(--ball)*4 + 32px)', 'height:calc(var(--ball)*var(--cap,4) + var(--cap,4)*3px + 20px)', h)
h = must_sub('var(--ball)*3.72 - 21px', '(var(--ball) + 3px)*(var(--cap,4) - 1) - var(--ball)*.72 - 12px', h)
# Türme brauchen Höhe: Spielfläche darf schrumpfen (das Skript passt die Kugeln an), die Erklärzeile
# wandert in die Statuszeile, Überschrift kompakter.
h = must_sub('</style>',
             '.game{min-height:0}.board{padding:26px 8px 24px}.intro p{display:none}.intro h1{font-size:clamp(25px,6.6vw,34px);margin-bottom:0}'
             '.intro .progress{margin-top:10px}@media(orientation:landscape) and (min-width:560px){.intro p{display:block;margin-top:8px}}</style>', h)
# Texte
h = must_sub("{head:'Dein kleiner Glücksmoment.',instruction:'Sortiere die Farben. Finde deinen Flow.'",
             "{head:'Riesige Farbtürme.',instruction:'Ganze Farbketten wandern auf einmal. Bau jeden Turm aus einer Farbe.'", h)
h = must_sub("stage:'RÄTSEL'", "stage:'TURM'", h)
h = must_sub("next:'Nächstes Rätsel →'", "next:'Nächster Turm →'", h)
h = must_sub("done:'Alle drei geschafft. Bereit für Sort Rush?'", "done:'Alle drei Türme stehen. Bereit für Sort Rush?'", h)
h = must_sub("ready:'Tippe eine Röhre an. Los geht’s!'", "ready:'Tippe eine Röhre an – ganze Farbketten wandern mit!'", h)
h = must_sub("win:'Perfekt sortiert!'", "win:'Turm komplett!'", h)
h = must_sub("{head:'Your little moment of joy.',instruction:'Sort the colours. Find your flow.'",
             "{head:'Giant colour towers.',instruction:'Whole colour chains move at once. Build every tower from one colour.'", h)
h = must_sub("stage:'PUZZLE'", "stage:'TOWER'", h)
h = must_sub("next:'Next puzzle →'", "next:'Next tower →'", h)
h = must_sub("done:'All three solved. Ready for Sort Rush?'", "done:'All three towers built. Ready for Sort Rush?'", h)
h = must_sub("ready:'Tap a tube. Let’s play!'", "ready:'Tap a tube – whole colour chains move together!'", h)
h = must_sub("win:'Perfectly sorted!'", "win:'Tower complete!'", h)
h = must_sub("aria-label=\"Ball sorting puzzle\"", "aria-label=\"Color towers puzzle\"", h)
# Bretter, Farben, Kapazität
h = must_sub(re.search(r"const levels=\[\[.*?\]\];", h).group(0),
             '// Farbtürme Stufe ' + ', '.join(map(str, STAGES)) + ' aus lib/sortrush/towerLevels.generated.ts (unten → oben).\n'
             'const levels=' + json.dumps(levels, separators=(',', ':')) + ';\nconst caps=' + json.dumps(caps) + ';let CAP=caps[0];', h)
h = must_sub("const colors=['#FF4B4B','#2D6BFF','#FFD23F'];", "const colors=['#FF4B4B','#2D6BFF','#FFD23F','#3DDC84'];", h)
h = must_sub("const isFull=a=>a.length===4&&", "const isFull=a=>a.length===CAP&&", h)
h = must_sub("b[to].length>=4)", "b[to].length>=CAP)", h)
h = must_sub("out[to].length<4)", "out[to].length<CAP)", h)
h = must_sub("size=(H-32)/4,", "size=(H-20-3*CAP)/CAP,", h)
h = must_sub("say(level===2?t.done:t.win)", "say(level===levels.length-1?t.done:t.win)", h)
h = must_sub("$('next').textContent=level===2?t.again:t.next;$('winText').textContent=level===2?t.done:t.winText;",
             "$('next').textContent=level===levels.length-1?t.again:t.next;$('winText').textContent=level===levels.length-1?t.done:t.winText;", h)
h = must_sub("$('stage').textContent=t.stage+' '+(level+1)+' / 3';", "$('stage').textContent=t.stage+' '+(level+1)+' / '+levels.length;", h)
# Kugelgröße aus dem freien Platz: Türme sind 8–10 Kugeln hoch, die Fläche entscheidet.
h = must_sub("root.hidden=showingWin;$('win').hidden=!showingWin;syncTools();\n}",
             "root.hidden=showingWin;$('win').hidden=!showingWin;fitBoard();syncTools();\n}\n"
             "function fitBoard(){\n"
             "  const root=$('board'),game=$('game'),n=board.length;root.style.setProperty('--cap',CAP);\n"
             "  // Erst klein stellen, damit die Spielfläche ihre freie Höhe zeigt, dann passend vergrößern.\n"
             "  root.style.setProperty('--ball','8px');root.style.setProperty('--tube','22px');root.style.setProperty('--gap','8px');\n"
             "  const box=game.getBoundingClientRect(),cs=getComputedStyle(root),padY=parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom),padX=parseFloat(cs.paddingLeft)+parseFloat(cs.paddingRight);\n"
             "  const over=Math.max(0,document.documentElement.scrollHeight-window.innerHeight),byH=(box.height-over-padY-20-3*CAP)/CAP-1;\n"
             "  let ball=Math.floor(clamp(byH,14,46));\n"
             "  const width=w=>n*(w+14)+(n-1)*clamp(w*.42,8,24);\n"
             "  while(ball>14&&width(ball)>box.width-padX)ball--;\n"
             "  root.style.setProperty('--ball',ball+'px');root.style.setProperty('--tube',(ball+14)+'px');root.style.setProperty('--gap',clamp(ball*.42,8,24)+'px');\n"
             "}", h)
h = must_sub("function start(){if(busy)return;resetFx();board=clone(levels[level]);",
             "function start(){if(busy)return;resetFx();board=clone(levels[level]);CAP=caps[level];", h)
h = must_sub("window.addEventListener('resize',()=>{sizeFx();placeScene();});",
             "window.addEventListener('resize',()=>{sizeFx();if(!busy&&!showingWin)fitBoard();placeScene();});", h)
# Tipp: Breitensuche reicht für 8–10 hohe Türme nicht immer – vorher die besten Züge zuerst (gierig mit Ketten).
h = must_sub("function solve(b){const q=[[b,[]]],seen=new Set([JSON.stringify(b)]);for(let n=0;n<q.length&&n<25000;n++){",
             "function solve(b){const q=[[b,[]]],seen=new Set([JSON.stringify(b)]);for(let n=0;n<q.length&&n<60000;n++){", h)
# Soundeffekte: statt der MP3-Schnipsel weiche, auf die Musik (D-Dur) gestimmte WebAudio-Klänge.
h = must_sub(re.search(r"const sfx = \(\(\) => \{.*?\n  return \{play, stop\};\n\}\)\(\);", h, re.S).group(0),
             (HERE / 'farbtuerme-sfx.js').read_text(encoding='utf-8').strip(), h)
# Kugeln ohne weißen Glanzpunkt oben links: kein weißes Glanz-Oval, und die Verlaufsmitte ist nur
# eine hellere Tönung der Kugelfarbe statt Weiß. Schattierung, Rand und Reflex unten bleiben.
h = must_sub("const shade=n=>'#'+color.slice(1).match(/.{2}/g).map(v=>Math.round(parseInt(v,16)*n).toString(16).padStart(2,'0')).join('');",
             "const shade=n=>'#'+color.slice(1).match(/.{2}/g).map(v=>Math.round(parseInt(v,16)*n).toString(16).padStart(2,'0')).join('');\n"
             "  const tint=n=>'#'+color.slice(1).match(/.{2}/g).map(v=>{v=parseInt(v,16);return Math.round(v+(255-v)*n).toString(16).padStart(2,'0');}).join('');", h)
h = must_sub('<stop stop-color="#fff"/><stop offset=".15" stop-color="${color}"/>',
             '<stop stop-color="${tint(.28)}"/><stop offset=".3" stop-color="${color}"/>', h)
h = must_sub('<radialGradient id="b"><stop stop-color="#fff"/><stop offset=".48" stop-color="#fff" stop-opacity=".93"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>', '', h)
h = must_sub('<ellipse cx="31" cy="24" rx="11" ry="13" transform="rotate(30 31 24)" fill="url(#b)"/>', '', h)
h = must_sub("host({type:'wm:ready',game:'sort-rush'})", "host({type:'wm:ready',game:'sort-rush-farbtuerme'})", h)
h = must_sub("host({type:'wm:cleared',level:level+1,moves:history.length})",
             "host({type:'wm:cleared',game:'sort-rush-farbtuerme',level:level+1,moves:history.length})", h)
(PLAY / 'sort-rush-farbtuerme.html').write_text(h, encoding='utf-8')

# ── Plüschparade ──────────────────────────────────────────────────────────────
p = (PLAY / 'plush-parade.html').read_text(encoding='utf-8')
p = must_sub('<title>Plush Parade · Play now</title>', '<title>Sort Rush · Plush Parade</title>', p)
p = must_sub("var GAME = 'plush-parade';", "var GAME = 'sort-rush-plueschparade';", p)
p = must_sub("id=com.patrickuhl.luckycatch'", "id=com.patrickuhl.sortrush'", p)
p = must_sub("document.title = 'Plush Parade · ' + L.cta;", "document.title = 'Sort Rush · ' + L.mode;", p)
p = must_sub('<img class="logo" id="endLogo" alt="Plush Parade">',
             '<div class="sr-badge"><img id="endLogo" alt="Sort Rush"><div><b>SORT <i>RUSH</i></b><small id="modeName"></small></div></div>', p)
p = must_sub("$('endLogo').src = A.logo;", "$('endLogo').src = '" + ICON_URI + "'; $('modeName').textContent = L.mode;", p)
p = must_sub('</style>',
             '</style><style>/* Sort-Rush-Endkarte */'
             '#end .sr-badge{display:flex;align-items:center;gap:12px;padding:10px 18px 10px 10px;border-radius:26px;'
             'background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);box-shadow:0 8px 24px rgba(0,0,0,.35);animation:float 3s ease-in-out infinite}'
             '#end .sr-badge img{width:min(76px,18vw);height:min(76px,18vw);border-radius:22%;box-shadow:0 4px 12px rgba(0,0,0,.4)}'
             '#end .sr-badge b{display:block;font-size:clamp(26px,7vw,34px);font-weight:950;font-style:italic;letter-spacing:-1px;color:#fff;line-height:1}'
             '#end .sr-badge b i{color:#7fb0ff}'
             '#end .sr-badge small{display:block;text-align:left;margin-top:4px;font-size:13px;font-weight:800;letter-spacing:1.4px;text-transform:uppercase;color:var(--gold)}'
             '</style>', p)
END = {
    'de': ('Plüschparade', 'Plüschis sortieren, Kapseln füllen – und das ist nur einer der Modi in Sort Rush.', 'Sort Rush gratis spielen'),
    'en': ('Plush Parade', 'Sort plushies, fill the capsules – and that is just one of the modes in Sort Rush.', 'Play Sort Rush for free'),
    'es': ('Plush Parade', 'Ordena peluches y llena las cápsulas: solo uno de los modos de Sort Rush.', 'Jugar a Sort Rush gratis'),
    'fr': ('Plush Parade', 'Trie les peluches et remplis les capsules : un des nombreux modes de Sort Rush.', 'Jouer à Sort Rush'),
    'it': ('Plush Parade', 'Ordina i peluche e riempi le capsule: solo una delle modalità di Sort Rush.', 'Gioca a Sort Rush gratis'),
    'nl': ('Plush Parade', 'Sorteer knuffels en vul de capsules – slechts een van de modi in Sort Rush.', 'Speel Sort Rush gratis'),
    'pt': ('Plush Parade', 'Organize pelúcias e encha as cápsulas: só um dos modos de Sort Rush.', 'Jogar Sort Rush grátis'),
}
for lang, (mode, text, cta) in END.items():
    block = re.search(r"\n%s: \{.*?sOff: '[^']*' \}" % lang, p, re.S)
    if not block:
        raise SystemExit('Sprache fehlt: ' + lang)
    b = block.group(0)
    b2 = re.sub(r"endText: '[^']*'", "endText: " + json.dumps(text, ensure_ascii=False).replace('"', "'"), b)
    b2 = re.sub(r"endCta: '[^']*'", "endCta: " + json.dumps(cta, ensure_ascii=False).replace('"', "'"), b2)
    b2 = b2.replace(lang + ': { ', lang + ": { mode: '" + mode + "', ", 1)
    if b2 == b or "mode: '" not in b2:
        raise SystemExit('Texte nicht ersetzt: ' + lang)
    p = p.replace(b, b2)
(PLAY / 'sort-rush-plueschparade.html').write_text(p, encoding='utf-8')

for name in ('sort-rush-farbtuerme.html', 'sort-rush-plueschparade.html'):
    print(name, round((PLAY / name).stat().st_size / 1024), 'KB')
