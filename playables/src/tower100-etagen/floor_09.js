  /* =====================================================================
     Etage 9 „Beschlagen“ (Fassung 2) – scripts/floors/floor_09.gd
     Badezimmer. Auf dem Spiegel nur Schlieren: Jemand hat mit dem Finger darauf geschrieben. Heißes Wasser
     aufdrehen (Griff mit den Dampfwellen) → Dampf steigt auf → der Spiegel beschlägt → im Beschlag stehen
     3 7 4 2 und ein Herz. Die Ziffern gehören ins Zahlenschloss am Spiegelschrank.
     Der Beschlag (im Spiel eine 20×20-Textur, weich hochskaliert) ist hier ein Offscreen-Canvas: gemalte
     Kondensat-Textur × weich hochskalierte Wisch-Maske, die Fingerschrift wird per „destination-out“
     aus dem Dampf ausgespart, sodass das dunkle Spiegelbild durchscheint.
     ===================================================================== */
  function floorMain(r) {
    var CODE = "3742";
    var MIRROR = [131, 21, 278, 344], CABINET = [131, 21, 278, 344], LOCK = [150, 392, 240, 74];
    var COLD = [188, 470, 48, 52], HOT = [304, 470, 48, 52], CUP = [400, 452, 80, 90];
    var SPOUT = [270, 512], BASIN = [270, 548], FOG_SECONDS = 3.2;
    var KEY = [CABINET[0] + 120, CABINET[1] + 200, 90, 60];
    /* Fingerschrift im Spiegel: Mitte jeder Ziffer (Spiegelpixel) und ihre Größe */
    var GLYPH_Y = 172, GLYPH_H = 74, GLYPH_W = 44, GLYPH_X = [48, 108, 168, 228], DRIP_AT = [0.72, 0.4, 0.72, 0.2];
    var HEART = [214, 240, 38, 38];
    /* Wisch-Raster: feiner als im Spiel (20×20), damit weggewischte Stellen weich statt kantig aussehen */
    var FW = 40, FH = 40, FS = 2, MW = MIRROR[2], MH = MIRROR[3];
    var s = { steam: 0, wheels: [0, 0, 0, 0], cold: false, hot: false, cup: false, open: false, key: false,
      openP: 0, opened: 0, wrong: 0, squeak: 0, drip: 0 };
    var turnAmt = { cold: 0, hot: 0 };
    var wipe = new Float32Array(FW * FH);
    var wheelHots = [], fogDirty = true;

    function entered() { return s.wheels.join(""); }
    function propImg(name) { var im = PROPS[level] && PROPS[level][name]; return im && im.complete && im.naturalWidth ? im : null; }
    function backInOut(t) { var c = 1.70158 * 1.525; return t < 0.5 ? (Math.pow(2 * t, 2) * ((c + 1) * 2 * t - c)) / 2 : (Math.pow(2 * t - 2, 2) * ((c + 1) * (t * 2 - 2) + c) + 2) / 2; }
    function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

    /* --- Aufbau (Reihenfolge wie build()) --- */
    r.paint(0, 0, W, H, drawFront);
    r.goldenKey(CUP[0] - 2, CUP[1] + 38, 54, 44, function () { return s.cup; });
    var cup = r.hot("cup", CUP[0], CUP[1], CUP[2], CUP[3], drawCup, "glass");
    cup.onTap = function () { r.note("brushes", "Zahnputzbecher mit zwei Bürsten: eine mit „L“, eine mit „A“.", "Toothbrush cup with two brushes: one marked \"L\", one marked \"A\"."); };
    cup.onDrag = function (rel, total) { if (!s.cup) cup.x = CUP[0] + clamp(total[0], -16, 58); };
    cup.onDragEnd = function (total) {
      if (s.cup) return;
      if (total[0] > 30) moveCup(); else cup.x = CUP[0];
    };
    var cold = r.hot("cold", COLD[0], COLD[1], COLD[2], COLD[3], function (w, h) { drawHandle(w, h, "cold"); }, "metal");
    cold.onTap = function () { setWater("cold", !s.cold); };
    var hotHandle = r.hot("hot", HOT[0], HOT[1], HOT[2], HOT[3], function (w, h) { drawHandle(w, h, "hot"); }, "metal");
    hotHandle.onTap = function () { setWater("hot", !s.hot); };
    var spout = r.hot("tap", 240, 470, 60, 50, drawFaucet, "metal");
    spout.onTap = function () { say("Ein alter Wasserhahn. Links kalt, rechts heiß.", "An old tap. Cold on the left, hot on the right."); };
    var mirror = r.hot("mirror", MIRROR[0], MIRROR[1], MIRROR[2], MIRROR[3], drawMirror, "");
    mirror.bounce = false;
    mirror.onTap = tapMirror;
    mirror.onDrag = function (rel, total, lx, ly) { rub(lx, ly); };
    [0, 1, 2, 3].forEach(function (i) {
      var wh = r.hot("wheel_" + i, LOCK[0] + 10 + i * 46, LOCK[1] + 6, 42, 62, function (w, h) { drawWheel(w, h, i); }, "");
      wh.onTap = function (lx, ly) { turn(i, ly < wh.h / 2 ? 1 : -1); };
      wh.padHit = 2;
      wh.onDragStart = function () { wh.steps = 0; };
      wh.onDrag = function (rel, total) {
        var steps = clamp(Math.trunc(-total[1] / 26), -9, 9);
        if (steps !== wh.steps) { turn(i, steps - wh.steps); wh.steps = steps; }
      };
      wheelHots.push(wh);
    });
    var knob = r.hot("knob", LOCK[0] + LOCK[2] - 50, LOCK[1] + 12, 44, 50, drawKnob, "metal");
    knob.onTap = tryOpen;
    var key = r.hot("door_key", KEY[0], KEY[1], KEY[2], KEY[3], drawDoorKey, "");
    key.when = function () { return s.opened >= 0.6 && !s.key; };
    key.onTap = takeKey;
    r.paint(0, 0, W, H, drawSteam);

    /* --- Wasser und Dampf --- */
    function setWater(id, on) {
      s[id] = on;
      play("metal", -6, 1.3); buzz(12);
      tween(turnAmt, id, on ? 1 : 0, 0.2);
      if (on) play("blub", -8, 0.7);
      if (id === "cold") {
        if (on) say("Kaltes Wasser. Erfrischend, aber sonst passiert nichts.", "Cold water. Refreshing, but nothing else happens.");
      } else if (on) {
        if (s.steam < 0.5) say("Heißes Wasser. Dampf steigt aus dem Becken auf …", "Hot water. Steam rises from the basin …");
      } else if (s.steam > 0.3) {
        say("Das heiße Wasser ist zu. Der Beschlag verzieht sich langsam.", "The hot water is off. The fog slowly clears.");
      }
    }
    /* Der Spiegel ist beschlagen: Die Fingerschrift steht im Dampf */
    function fogged() {
      r.note("mirror", "Im beschlagenen Spiegel erscheint Fingerschrift: 3 7 4 2 und ein Herz.", "Finger writing appears in the steamed-up mirror: 3 7 4 2 and a heart.", [MIRROR[0] + MW / 2, MIRROR[1] + MH / 2]);
    }
    function tapMirror() {
      material("glass");
      if (s.opened > 0) return;
      if (s.steam > 0.75) say("Fingerschrift im Dampf: vier Ziffern und ein Herz.", "Finger writing in the steam: four digits and a heart.");
      else if (s.steam > 0.2) say("Der Spiegel beschlägt. Da kommt etwas zum Vorschein …", "The mirror is fogging up. Something is showing through …");
      else say("Jemand hat mit dem Finger auf den Spiegel gemalt. Man sieht nur Schlieren.", "Someone drew on the mirror with a finger. You only see smears.");
    }
    /* Mit dem Finger über den beschlagenen Spiegel wischen: Der Beschlag weicht, bis er sich neu bildet */
    function rub(ax, ay) {
      if (s.steam < 0.15 || s.opened > 0) return;
      var cw = MW / FW, ch = MH / FH, removed = 0;
      for (var y = 0; y < FH; y++) for (var x = 0; x < FW; x++) {
        var d = Math.hypot((x + 0.5) * cw - ax, (y + 0.5) * ch - ay);
        if (d < 36) {
          var i = y * FW + x, before = wipe[i];
          wipe[i] = Math.min(1, wipe[i] + 0.3 * (1 - d / 36)); removed += wipe[i] - before;
        }
      }
      if (removed > 0) fogDirty = true;
      removed *= 400 / (FW * FH); // gleiche Schwelle wie mit dem 20×20-Raster im Spiel
      if (removed > 0.05 && s.squeak <= 0) { play("glass", -16, 1.6); buzz(6); s.squeak = 0.12; }
    }
    function wipeAt(px, py) {
      var x = clamp(Math.floor(px / MW * FW), 0, FW - 1), y = clamp(Math.floor(py / MH * FH), 0, FH - 1);
      return wipe[y * FW + x];
    }
    function moveCup() {
      s.cup = true; play("glass", -4);
      tween(cup, "x", CUP[0] + 58, 0.2);
    }

    /* --- Zahlenschloss --- */
    function turn(i, step) {
      if (s.opened > 0 || s.open) return;
      s.wheels[i] = ((s.wheels[i] + step) % 10 + 10) % 10;
      play("dial", -2); buzz(8);
    }
    function tryOpen() {
      if (s.opened > 0 || s.open) return;
      if (entered() === CODE) {
        s.open = true; play("unlock", -1); play("door", -5);
        tween(s, "openP", 1, 0.9);
        r.note("pills", "Im Spiegelschrank: Schlaftabletten „für A.“ und ein Zettel: „Er zählt die Etagen, statt zu schlafen.“", "In the cabinet: sleeping pills \"for A.\" and a note: \"He counts the floors instead of sleeping.\"");
        say("Der Spiegelschrank schwingt auf.", "The mirror cabinet swings open.");
        return;
      }
      s.wrong++;
      wheelHots.forEach(function (w) { shake(w, 3); });
      wrong();
      var k = Math.min(s.wrong - 1, 2);
      say(["Das Schloss klemmt. Falsche Zahl.", "Nichts. Der Spiegel schaut ungerührt zurück.", "Versuch " + s.wrong + ". Raten dauert länger als Händewaschen."][k],
        ["The lock won't budge. Wrong number.", "Nothing. The mirror stares back, unmoved.", "Attempt " + s.wrong + ". Guessing takes longer than washing your hands."][k]);
    }
    function takeKey() {
      if (s.opened < 0.6 || s.key) return;
      s.key = true; play("pickup", -3); r.sparkle(CABINET[0] + 165, CABINET[1] + 230);
      say("Der Badschlüssel. Weiter nach oben!", "The bathroom key. Onwards and upwards!");
      later(1.2, function () { r.finish(); });
    }

    r.process = function (dt) {
      s.opened = s.openP >= 1 ? 1 : s.openP > 0 ? backInOut(s.openP) : 0;
      s.squeak = Math.max(0, s.squeak - dt);
      var before = s.steam, dripBefore = s.drip;
      s.steam = clamp(s.steam + (s.hot ? dt / FOG_SECONDS : -dt / 12), 0, 1);
      if (before < 0.8 && s.steam >= 0.8 && !r.done) fogged();
      if (s.steam > 0.5) s.drip = Math.min(1, s.drip + dt * 0.08);
      else if (s.steam <= 0) s.drip = 0;
      // Weggewischte Stellen beschlagen neu, solange heißes Wasser läuft
      var back = dt * (s.hot ? 0.22 : 0) + (s.steam <= 0.02 ? dt * 2 : 0);
      if (s.steam !== before || s.drip !== dripBefore) fogDirty = true;
      if (back > 0) for (var i = 0; i < wipe.length; i++) if (wipe[i] > 0) { wipe[i] = Math.max(0, wipe[i] - back); fogDirty = true; }
    };

    /* --- Fingerschrift --- */
    function arcPts(cx, cy, rad, from, to, n) {
      n = n || 10; var pts = [];
      for (var i = 0; i <= n; i++) { var a = (from + (to - from) * i / n) * Math.PI / 180; pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]); }
      return pts;
    }
    /* Striche eines Zeichens im Einheitsfeld (0..1), so wie ein Finger sie zieht */
    function strokes(ch) {
      if (ch === "3") return [arcPts(0.45, 0.27, 0.27, -150, 90).concat(arcPts(0.45, 0.73, 0.27, -90, 150))];
      if (ch === "7") return [[[0.1, 0.03], [0.88, 0.03], [0.4, 1.0]], [[0.32, 0.55], [0.8, 0.55]]];
      if (ch === "4") return [[[0.72, 1.0], [0.72, 0.0], [0.08, 0.66], [0.98, 0.66]]];
      if (ch === "2") return [arcPts(0.48, 0.28, 0.28, 180, 400).concat([[0.1, 1.0], [0.92, 1.0]])];
      if (ch === "heart") {
        var h = [];
        for (var i = 0; i < 25; i++) { var t = i * TAU / 24; h.push([0.5 + 0.5 * Math.pow(Math.sin(t), 3), 0.45 - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 34]); }
        return [h];
      }
      return [];
    }
    var STROKES = { heart: strokes("heart") };
    CODE.split("").forEach(function (c) { STROKES[c] = strokes(c); });
    /* Striche ins Feld box setzen und mit runden Enden ziehen (auf Kontext cx) */
    function finger(cx, ch, bx, by, bw, bh, style, width) {
      STROKES[ch].forEach(function (st) {
        cx.beginPath();
        st.forEach(function (p, i) { var x = bx + p[0] * bw, y = by + p[1] * bh; if (i) cx.lineTo(x, y); else cx.moveTo(x, y); });
        cx.strokeStyle = style; cx.lineWidth = width; cx.lineJoin = "round"; cx.lineCap = "round"; cx.stroke();
      });
    }
    function glyphs(fn) {
      var show = clamp((s.steam - 0.3) / 0.5, 0, 1);
      if (show <= 0) return;
      for (var i = 0; i < CODE.length; i++) {
        var bx = GLYPH_X[i] - GLYPH_W / 2, by = GLYPH_Y - GLYPH_H / 2;
        fn(CODE[i], bx, by, GLYPH_W, GLYPH_H, show * (1 - wipeAt(GLYPH_X[i], GLYPH_Y)), i);
      }
      fn("heart", HEART[0], HEART[1], HEART[2], HEART[3], show * (1 - wipeAt(HEART[0] + HEART[2] / 2, HEART[1] + HEART[3] / 2)), -1);
    }
    function dripLen(i) { return s.drip * (22 + i * 9); }

    /* --- Beschlag: Offscreen-Canvas --- */
    var fogTex = null, mask = null, mctx = null, mimg = null, work = null, wctx = null, puffs = null;
    function canvas(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
    /* Kondensat-Textur: milchiger Grund, dichtere und dünnere Wolken, feine Tröpfchen mit Glanzpunkt */
    function makeFogTex() {
      var c = canvas(MW * FS, MH * FS), x = c.getContext("2d"), rnd = rng(9);
      x.scale(FS, FS);
      function blob(px, py, pr, col, a) {
        var gr = x.createRadialGradient(px, py, 0, px, py, pr);
        gr.addColorStop(0, "rgba(" + col + "," + a + ")"); gr.addColorStop(1, "rgba(" + col + ",0)");
        x.fillStyle = gr; x.fillRect(px - pr, py - pr, pr * 2, pr * 2);
      }
      x.fillStyle = "rgba(229,236,240,0.80)"; x.fillRect(0, 0, MW, MH);
      for (var i = 0; i < 80; i++) blob(rnd() * MW, rnd() * MH, 18 + rnd() * 50, "246,249,250", 0.08 + rnd() * 0.12);
      // zum Rand hin dichter: dort kühlt der Rahmen das Glas
      var v = x.createRadialGradient(MW / 2, MH * 0.45, MW * 0.25, MW / 2, MH * 0.45, MH * 0.7);
      v.addColorStop(0, "rgba(240,244,246,0)"); v.addColorStop(1, "rgba(240,244,246,0.16)");
      x.fillStyle = v; x.fillRect(0, 0, MW, MH);
      x.globalCompositeOperation = "destination-out";
      for (i = 0; i < 45; i++) blob(rnd() * MW, rnd() * MH, 14 + rnd() * 36, "0,0,0", 0.06 + rnd() * 0.1);
      var beads = [];
      for (i = 0; i < 800; i++) {
        var br = 0.35 + rnd() * rnd() * 1.9, bx = rnd() * MW, by = rnd() * MH;
        beads.push([bx, by, br]);
        x.beginPath(); x.arc(bx, by, br, 0, TAU); x.fillStyle = "rgba(0,0,0," + (0.16 + rnd() * 0.24) + ")"; x.fill();
      }
      x.globalCompositeOperation = "source-over";
      beads.forEach(function (b) {
        if (b[2] < 1) return;
        x.beginPath(); x.arc(b[0] - b[2] * 0.3, b[1] - b[2] * 0.35, b[2] * 0.38, 0, TAU); x.fillStyle = "rgba(255,255,255,0.75)"; x.fill();
        x.beginPath(); x.arc(b[0], b[1], b[2], 0.2 * Math.PI, 0.8 * Math.PI); x.strokeStyle = "rgba(255,255,255,0.35)"; x.lineWidth = 0.5; x.stroke();
      });
      return c;
    }
    /* Dampfwölkchen: mehrere weiche Kreise übereinander, damit es nicht wie eine Scheibe aussieht */
    function makePuff(seed) {
      var c = canvas(128, 128), x = c.getContext("2d"), rnd = rng(seed);
      for (var k = 0; k < 8; k++) {
        var a = rnd() * TAU, d = rnd() * 22, px = 64 + Math.cos(a) * d, py = 64 + Math.sin(a) * d, pr = 24 + rnd() * 20;
        var gr = x.createRadialGradient(px, py, 0, px, py, pr);
        gr.addColorStop(0, "rgba(255,255,255,0.32)"); gr.addColorStop(0.55, "rgba(255,255,255,0.14)"); gr.addColorStop(1, "rgba(255,255,255,0)");
        x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
      }
      return c;
    }
    function rebuildFog() {
      if (!fogTex) {
        fogTex = makeFogTex(); mask = canvas(FW, FH); mctx = mask.getContext("2d"); mimg = mctx.createImageData(FW, FH);
        work = canvas(MW * FS, MH * FS); wctx = work.getContext("2d");
      }
      // Maske: unten beschlägt das Glas zuerst (der Dampf steigt aus dem Becken), weggewischte Stellen fehlen
      var d = mimg.data;
      for (var i = 0; i < FW * FH; i++) {
        var yn = (Math.floor(i / FW) + 0.5) / FH, cs = clamp((s.steam - 0.3 * (1 - yn)) / 0.7, 0, 1);
        d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255;
        d[i * 4 + 3] = Math.round(255 * cs * (1 - wipe[i]));
      }
      mctx.putImageData(mimg, 0, 0);
      var w = wctx;
      w.setTransform(1, 0, 0, 1, 0, 0);
      w.globalCompositeOperation = "source-over"; w.globalAlpha = 1;
      w.clearRect(0, 0, work.width, work.height);
      w.imageSmoothingEnabled = true; try { w.imageSmoothingQuality = "high"; } catch (e) {}
      w.drawImage(mask, 0, 0, work.width, work.height);
      w.globalCompositeOperation = "source-in";
      w.drawImage(fogTex, 0, 0);
      w.setTransform(FS, 0, 0, FS, 0, 0);
      // Die Lampe im Spiegelbild streut warmes Licht in den Dampf
      w.globalCompositeOperation = "source-atop";
      var lg = w.createRadialGradient(14, 30, 0, 14, 30, 150);
      lg.addColorStop(0, "rgba(255,232,196,0.55)"); lg.addColorStop(1, "rgba(255,232,196,0)");
      w.fillStyle = lg; w.fillRect(0, 0, MW, MH);
      // Fingerschrift: Wo der Finger war, schlägt sich kein Dampf nieder. Dort bleibt der Spiegel klar.
      w.globalCompositeOperation = "destination-out";
      glyphs(function (ch, bx, by, bw, bh, a, i) {
        if (a <= 0.01) return;
        var th = ch === "heart" ? 6 : 9;
        finger(w, ch, bx, by, bw, bh, "rgba(0,0,0," + (0.3 * a) + ")", th + 5);
        finger(w, ch, bx, by, bw, bh, "rgba(0,0,0," + (0.92 * a) + ")", th);
        if (i >= 0 && s.drip > 0) {
          var dx = bx + GLYPH_W * DRIP_AT[i], y0 = by + bh, len = dripLen(i);
          w.beginPath(); w.moveTo(dx, y0 - 2); w.lineTo(dx, y0 + len); w.strokeStyle = "rgba(0,0,0," + (0.8 * a) + ")"; w.lineWidth = 3; w.lineCap = "round"; w.stroke();
          w.beginPath(); w.arc(dx, y0 + len, 2.6, 0, TAU); w.fillStyle = "rgba(0,0,0," + (0.9 * a) + ")"; w.fill();
        }
      });
      w.globalCompositeOperation = "source-over";
      fogDirty = false;
    }
    function drawFog() {
      if (fogDirty) rebuildFog();
      g.save(); g.globalAlpha = 0.95; g.drawImage(work, 0, 0, MW, MH); g.restore();
      // Feiner dunkler Rand und Glanzkante an den Strichen, damit die Schrift gut lesbar ist
      glyphs(function (ch, bx, by, bw, bh, a, i) {
        if (a <= 0.01) return;
        var th = ch === "heart" ? 6 : 9;
        finger(g, ch, bx, by, bw, bh, rgba([0.16, 0.24, 0.28, (ch === "heart" ? 0.3 : 0.35) * a]), th);
        if (ch !== "heart") finger(g, ch, bx - 1.5, by - 1.5, bw, bh, rgba([1, 1, 1, 0.12 * a]), 2);
        if (i >= 0 && s.drip > 0) { var dx = bx + GLYPH_W * DRIP_AT[i]; line(dx, by + bh, dx, by + bh + dripLen(i), [0.16, 0.24, 0.28, 0.3 * a], 3); }
      });
    }

    /* --- Zeichnen --- */
    function drawFront() {
      backdrop(); // Fliesen, Boden, Schrankrahmen und Waschbecken sind im gemalten Hintergrund
      if (s.opened > 0) {
        if (!prop("cabinet_inside", CABINET[0], CABINET[1], CABINET[2], CABINET[3])) {
          rect(CABINET[0], CABINET[1], CABINET[2], CABINET[3], "e8e4da");
          for (var i = 0; i < 3; i++) rect(CABINET[0] + 10, CABINET[1] + 90 + i * 90, CABINET[2] - 20, 8, "b9b3a6");
          rect(CABINET[0] + 30, CABINET[1] + 40, 40, 50, "f2f2f2"); rect(CABINET[0] + 30, CABINET[1] + 52, 40, 14, "4a7ab0");
          rect(CABINET[0] + 196, CABINET[1] + 140, 60, 40, "f4efd8");
        }
        text(L("für A.", "for A."), CABINET[0] + 30, CABINET[1] + 112, 13, "333333");
      }
      rounded(LOCK[0] + 2, LOCK[1] + 4, LOCK[2], LOCK[3], 8, [0, 0, 0, 0.25]);
      rounded(LOCK[0], LOCK[1], LOCK[2], LOCK[3], 8, "3a4247");
      line(LOCK[0] + 8, LOCK[1] + 2, LOCK[0] + LOCK[2] - 8, LOCK[1] + 2, [1, 1, 1, 0.12], 2);
    }
    function drawFaucet(w, h) {
      // Wasserstrahl: kalt und heiß laufen durch denselben Auslauf
      var flow = Math.max(turnAmt.cold, turnAmt.hot), ox = -240, oy = -470, t = now();
      var sx = SPOUT[0] + ox, sy = SPOUT[1] + oy, bx = BASIN[0] + ox, by = BASIN[1] + oy;
      if (flow > 0.02) {
        var warm = turnAmt.hot, lw = 3 + 7 * flow;
        var col = [0.72 + 0.2 * warm, 0.86 + 0.09 * warm, 1, 0.75 + 0.05 * warm];
        line(sx, sy, bx, by + 6, col, lw);
        for (var k = 0; k < 4; k++) {
          var y = (t * 160 + k * 11) % (BASIN[1] - SPOUT[1]);
          line(sx - lw * 0.2, sy + y, sx - lw * 0.2, sy + y + 6, [1, 1, 1, 0.6], 1.5);
        }
        for (k = 0; k < 5; k++) { var a = t * 6 + k * 1.3; circle(bx + Math.cos(a) * 12, by + 6 + Math.sin(a * 1.7) * 2, 2.5, [1, 1, 1, 0.5 * flow]); }
      } else circle(sx, sy + 4 + ((t * 1000 / 900) % 1) * 24, 2.5, [0.6, 0.8, 1, 0.7]);
      if (prop("faucet", 0, 0, w, h)) return;
      rect(18, 8, 24, 34, "b8c2c6"); rect(10, 6, 40, 10, "c8d0d4");
      rect(18, 8, 6, 34, [1, 1, 1, 0.35]); rect(36, 8, 6, 34, [0, 0, 0, 0.15]);
      rounded(22, 34, 16, 10, 4, "8a959a");
    }
    /* Kreuzgriff mit Formzeichen: Schneeflocke = kalt, Dampfwellen = heiß (nie nur Farbe) */
    function drawHandle(w, h, id) {
      var m = [w / 2, h / 2], a = turnAmt[id] * Math.PI / 4;
      g.save(); g.translate(m[0], m[1]); g.rotate(a);
      if (prop("handle_" + id, -m[0], -m[1], w, h)) { g.restore(); return; }
      circle(1, 3, 21, [0, 0, 0, 0.2]);
      for (var k = 0; k < 4; k++) {
        var d = [Math.cos(k * Math.PI / 2), Math.sin(k * Math.PI / 2)];
        line(0, 0, d[0] * 22, d[1] * 22, "aab4b8", 9); circle(d[0] * 22, d[1] * 22, 6, "c8d0d4");
        circle(d[0] * 22 - 1.5, d[1] * 22 - 1.5, 2, [1, 1, 1, 0.7]);
      }
      circle(0, 0, 14, "d8dfe2");
      circle(0, 0, 11, id === "cold" ? "3f7fc4" : "c8483a");
      g.rotate(-a);
      if (id === "cold") {
        for (k = 0; k < 3; k++) {
          var e = [Math.cos(k * Math.PI / 3), Math.sin(k * Math.PI / 3)], o = [-e[1], e[0]];
          line(-e[0] * 8, -e[1] * 8, e[0] * 8, e[1] * 8, "ffffff", 1.8);
          [-1, 1].forEach(function (sg) {
            line(e[0] * 8 * sg, e[1] * 8 * sg, e[0] * 5 * sg + o[0] * 2.5, e[1] * 5 * sg + o[1] * 2.5, "ffffff", 1.4);
            line(e[0] * 8 * sg, e[1] * 8 * sg, e[0] * 5 * sg - o[0] * 2.5, e[1] * 5 * sg - o[1] * 2.5, "ffffff", 1.4);
          });
        }
      } else {
        for (k = 0; k < 3; k++) {
          var pts = [];
          for (var j = 0; j < 9; j++) pts.push([(k - 1) * 5.5 + Math.sin(j * 1.2) * 2, 7 - j * 1.75]);
          polyline(pts, "ffffff", 1.8);
        }
      }
      g.restore();
    }
    function drawMirror(w, h) {
      if (s.opened > 0) {
        // Die Spiegeltür schwenkt nach links weg
        var gw = w * (1 - 0.85 * s.opened), gx = -(w - gw) * 0.4;
        rect(-6 - (w - gw) * 0.4, -6, gw + 12, h + 12, "aab6ba");
        var im = propImg("reflection");
        if (im) g.drawImage(im, gx, 0, gw, h); else rect(gx, 0, gw, h, "9fb3bb");
        rect(gx, 0, gw, h, [0.8, 0.9, 1, 0.18]);
        return;
      }
      drawReflection(w, h);
      rect(0, 0, w, h, [0.8, 0.9, 1, 0.08]);
      // Schlieren: Man ahnt, dass jemand mit dem Finger auf dem Glas war, lesen kann man nichts
      var faint = 0.07 * (1 - s.steam);
      if (faint > 0.005) {
        for (var k = 0; k < 5; k++) {
          var px = 40 + k * 48, py = GLYPH_Y - 20 + Math.sin(k * 2.1) * 26;
          line(px, py, px + 34, py + 46 + Math.cos(k * 1.3) * 20, [1, 1, 1, faint], 9);
          line(px + 20, py - 6, px - 6, py + 50, [1, 1, 1, faint * 0.7], 7);
        }
      }
      if (s.steam > 0.01) drawFog();
      for (var i = 0; i < 3; i++) line(40 + i * 90, 0, 110 + i * 90, h, [1, 1, 1, 0.08], 18);
    }
    /* Was der klare Spiegel zeigt: die geflieste Wand gegenüber */
    function drawReflection(w, h) {
      if (prop("reflection", 0, 0, w, h)) return;
      rect(0, 0, w, h, "8fa9b3");
      for (var x = 0; x < w; x += w / 9) line(x, 0, x, h, "7e959e", 2);
      for (var y = 0; y < h; y += w / 9) line(0, y, w, y, "7e959e", 2);
      rect(0, h - 34, w, 34, "6f858d");
      circle(46, 70, 5, "5a6a70");
      rounded(26, 72, 40, 110, 5, "b9655c"); rect(26, 160, 40, 8, "8a433c");
      line(110, 26, w, 26, "6a7a80", 4);
      for (var k = 0; k < 5; k++) {
        var px = 196 + k * 18, c = k % 2 ? "cdd8db" : "d8e3e6";
        poly([[px, 28], [px + 18, 28], [px + 20, h - 20], [px - 2, h - 20]], c);
      }
      for (var i = 0; i < 6; i++) rect(0, i * 12, w, 12, [0, 0, 0, 0.05 * (1 - i / 6)]);
    }
    function drawWheel(w, h, i) {
      if (!prop("wheel", 0, 0, w, h)) {
        rounded(0, 0, w, h, 6, "22282b");
        rounded(4, 14, w - 8, 34, 4, "e8e2d0");
        rect(4, 14, w - 8, 6, [0, 0, 0, 0.14]); rect(4, 42, w - 8, 6, [0, 0, 0, 0.14]);
        var mx = w / 2;
        poly([[mx - 6, 11], [mx + 6, 11], [mx, 4]], "aaaaaa");
        poly([[mx - 6, 51], [mx + 6, 51], [mx, 58]], "aaaaaa");
      }
      textC(String(s.wheels[i]), w / 2, 31, 26, "1a1a1a", 700);
    }
    function drawKnob(w, h) {
      if (prop("knob", 0, 0, w, h)) return;
      var m = [w / 2, h / 2];
      circle(m[0] + 1, m[1] + 3, 18, [0, 0, 0, 0.3]);
      circle(m[0], m[1], 18, "c8d0d4"); circle(m[0], m[1], 12, "9aa4a9");
      arc(m[0], m[1], 15, Math.PI * 1.1, Math.PI * 1.6, [1, 1, 1, 0.6], 2);
      line(m[0], m[1] - 10, m[0], m[1] + 10, "5a6469", 3);
    }
    function drawDoorKey(w, h) {
      if (s.opened < 0.6 || s.key) return;
      glow(w / 2, h / 2, 50, [1, 0.9, 0.6, 0.5]);
      icon("key_small", w / 2, h / 2, 72);
    }
    function drawCup(w, h) {
      if (!prop("cup", 0, 0, w, h)) {
        line(30, 40, 22, 0, "4a90c0", 6); line(48, 40, 58, 2, "e07050", 6);
        rect(17, -4, 10, 14, "f4f4f0"); rect(54, -2, 10, 14, "f4f4f0");
        poly([[14, 36], [w - 14, 36], [w - 20, h], [20, h]], [0.85, 0.95, 1, 0.7]);
        line(22, 44, 26, h - 8, [1, 1, 1, 0.6], 3);
        line(14, 36, w - 14, 36, [1, 1, 1, 0.8], 2);
      }
      textC("L", 14, 22, 12, "2a4a6a"); textC("A", 66, 24, 12, "6a2a1a");
    }
    /* Dampf über dem Becken, solange heißes Wasser läuft (liegt über allem, fängt keine Taps ab) */
    function drawSteam() {
      var amount = turnAmt.hot;
      if (amount <= 0.02 && s.steam <= 0.02) return;
      var t = now();
      if (amount > 0.02) {
        if (!puffs) puffs = [makePuff(3), makePuff(17), makePuff(29)];
        for (var i = 0; i < 16; i++) {
          var phase = (t * 0.22 + i * 0.37) % 1;
          var px = BASIN[0] + Math.sin(i * 12.9) * 80 + Math.sin(t * 0.9 + i) * 14, py = BASIN[1] + 4 - phase * 300;
          var rad = (22 + phase * 44) * 1.25, a = amount * 0.5 * Math.sin(phase * Math.PI);
          if (a <= 0.005) continue;
          g.save(); g.translate(px, py); g.rotate(i * 1.7 + t * (i % 2 ? 0.25 : -0.2)); g.globalAlpha = Math.min(1, a * 1.1);
          g.drawImage(puffs[i % 3], -rad, -rad, rad * 2, rad * 2);
          g.restore();
        }
      }
      // Feuchte Luft: ein leichter Schleier im ganzen Bad
      if (s.steam > 0.02) rect(0, 0, W, H, [1, 1, 1, 0.05 * s.steam]);
    }

    /* Spielhand: heißes Wasser aufdrehen, dann die Ziffern einstellen und den Knauf drehen, dann den Schlüssel */
    r.guide = function () {
      if (r.done) return null;
      if (s.opened >= 0.6 && !s.key) return { kind: "tap", from: [KEY[0] + KEY[2] / 2, KEY[1] + KEY[3] / 2] };
      if (s.open) return null;
      if (!r.has("mirror")) return s.hot ? null : { kind: "tap", from: [HOT[0] + HOT[2] / 2, HOT[1] + HOT[3] / 2] };
      for (var i = 0; i < 4; i++) {
        var want = +CODE[i];
        if (s.wheels[i] !== want) {
          var up = (want - s.wheels[i] + 10) % 10 <= 5;
          return { kind: "tap", from: [LOCK[0] + 10 + i * 46 + 21, LOCK[1] + 6 + (up ? 16 : 46)] };
        }
      }
      return { kind: "tap", from: [LOCK[0] + LOCK[2] - 28, LOCK[1] + 37] };
    };
    r.hintStart = L("Auf dem Spiegel sind nur Schlieren … Dreh das heiße Wasser auf!", "Only smears on the mirror … Turn on the hot water!");
  }
