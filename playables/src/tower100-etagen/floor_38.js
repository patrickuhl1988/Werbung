  /* =====================================================================
     Etage 38 „Polfilter“ – scripts/floors/floor_38.gd
     Das fehlende Brillenglas ist ein Polfilter. Auf den weißen Monitor gelegt und gedreht tritt je nach
     Richtung der Riefen eine andere Ziffer hervor: senkrecht 7, / 4, waagrecht 5, \ 2. Schloss / – | \ → 4572.
     ===================================================================== */
  function floorMain(r) {
    var DIGIT = { 0: 7, 45: 4, 90: 5, 135: 2 }, LOCK_ORDER = [45, 90, 0, 135], CODE = "4572", KEY_ANGLE = 22.5, STORY_ANGLE = 112.5;
    var DIR_NAMES = { 0: ["senkrecht", "vertical"], 45: ["schräg nach rechts oben", "slanting up to the right"], 90: ["waagrecht", "horizontal"], 135: ["schräg nach rechts unten", "slanting down to the right"] };
    var SEGMENTS = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg" };
    var MON = [40, 26, 460, 312], SCREEN = [60, 44, 420, 266], ON_C = [270, 177], HOME_C = [118, 566], LR = 84;
    var GOGGLES = [18, 384, 196, 92], STICKY = [372, 296, 132, 60], DOOR = [310, 360, 222, 330], PAD = [330, 404, 184, 262];
    var KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "OK"], INK = [0.08, 0.1, 0.12];
    var s = { on: false, angle: 63, entry: "", lamps: [], lampTime: 0, doorOpen: 0, solving: false, wrongs: 0, lastA: 0 };
    function rad(d) { return d * Math.PI / 180; }
    function pol() { return ((s.angle % 180) + 180) % 180; }
    function wrap90(a) { return ((a + 90) % 180 + 180) % 180 - 90; }
    function near(a, b, tol) { return Math.abs(wrap90(a - b)) <= tol; }
    /* Sichtbarkeit einer Bildschicht mit Richtung phi bei Filterstellung theta: (cos²)⁴, Geisterbilder dazwischen */
    function layerAlpha(theta, phi, power) { return Math.pow(Math.pow(Math.cos(rad(theta - phi)), 2), power || 4); }
    function lensCenter() { return s.on ? ON_C : HOME_C; }
    function ink(a) { return [INK[0], INK[1], INK[2], a]; }

    r.paint(0, 0, W, H, function () { backdrop(); });
    r.paint(MON[0], MON[1], MON[2], MON[3], function (w, h) {
      var t = now();
      rounded(6, 8, w, h, 14, [0, 0, 0, 0.35]);
      rounded(0, 0, w, h, 14, "1a201f");
      var sx = SCREEN[0] - MON[0], sy = SCREEN[1] - MON[1];
      rect(sx, sy, SCREEN[2], SCREEN[3], "f6faf8");
      for (var i = 0; i < 6; i++) rect(sx, sy + ((t * 40 + i * 47) % SCREEN[3]), SCREEN[2], 2, [0, 0, 0, 0.025]);
      circle(w / 2, h - 8, 3, "8ff0a8");
    });
    var screen = r.hot("screen", SCREEN[0], SCREEN[1], SCREEN[2], SCREEN[3], function () {}, "glass");
    screen.bounce = false;
    screen.onTap = function () {
      if (s.on) say("Dreh das Glas: mit einem Finger im Kreis.", "Turn the lens: one finger in a circle.");
      else say("Strahlend weiß. Und doch summt der Monitor, als zeige er etwas.", "Brilliant white. And yet the monitor hums as if it showed something.");
    };
    var sticky = r.hot("sticky", STICKY[0], STICKY[1], STICKY[2], STICKY[3], function (w, h) {
      g.save(); g.translate(w / 2, h / 2); g.rotate(0.05);
      rect(-62, -27, 124, 54, "f2e27a");
      textC(L("Nur für meine", "For my eyes"), 0, -12, 13, "333333");
      textC(L("Augen. – A.", "only. – A."), 0, 6, 13, "333333");
      g.restore();
    }, "paper");
    sticky.onTap = function () { r.note("sticky", "Zettel am Monitor: „Nur für meine Augen. – A.“", "Note on the monitor: \"For my eyes only. – A.\"", [STICKY[0] + STICKY[2] / 2, STICKY[1] + STICKY[3] / 2]); };
    var goggles = r.hot("goggles", GOGGLES[0], GOGGLES[1], GOGGLES[2], GOGGLES[3], function (w, h) {
      var l = [56, 46], rr = [140, 46];
      line(6, 40, w - 6, 40, "c07a3a", 7);
      rounded(l[0] - 44, l[1] - 30, 176, 60, 22, "3a4644");
      circle(l[0], l[1], 26, "3a4a46"); arc(l[0], l[1], 26, 0, TAU, "1a2220", 3);
      circle(rr[0], rr[1], 26, [0.6, 0.72, 0.7, 0.8]);
      for (var k = -20; k <= 20; k += 6) { var q = Math.sqrt(Math.max(0, 676 - k * k)); line(rr[0] + k, rr[1] - q + 2, rr[0] + k, rr[1] + q - 2, [0.2, 0.3, 0.28, 0.35], 1); }
      rounded(w / 2 - 12, h - 26, 24, 18, 4, "efe9da");
      textC("L.", w / 2, h - 17, 12, "333333");
    }, "plastic");
    goggles.onTap = function () { r.note("goggles", "Schutzbrille mit Namensband „L.“ – das linke Glas fehlt. Das rechte hat feine, parallele Riefen.", "Safety goggles with a name band \"L.\" – the left lens is missing. The right one has fine parallel grooves.", [GOGGLES[0] + GOGGLES[2] / 2, GOGGLES[1] + GOGGLES[3] / 2]); };
    var door = r.hot("door", DOOR[0], DOOR[1], DOOR[2], DOOR[3], drawDoor, "metal");
    door.bounce = false;
    door.onTap = function () {
      if (r.done) { say("Offen. Weiter nach oben.", "Open. On upwards."); return; }
      say("Verschlossen. Das Schloss will vier Ziffern, über jeder Stelle ein Strich.", "Locked. The lock wants four digits, a line above each place.");
    };
    KEYS.forEach(function (k, i) {
      var key = r.hot("key_" + k, PAD[0] + 10 + (i % 3) * 58, PAD[1] + 98 + Math.floor(i / 3) * 40, 50, 34, function (w, h) {
        var ox = 30 * s.doorOpen;
        rounded(ox, 0, w, h, 7, "41484e");
        textC(k, ox + w / 2, h / 2, k !== "OK" ? 18 : 15, k !== "OK" ? "e8e2d0" : "8fe0a8");
      }, "");
      key.onTap = function () { press(k); };
    });
    var lens = r.hot("lens", HOME_C[0] - LR - 6, HOME_C[1] - LR - 6, (LR + 6) * 2, (LR + 6) * 2, drawLens, "");
    lens.bounce = false;
    lens.onTap = function () {
      material("glass");
      if (!s.on) say("Ein Brillenglas mit feinen Riefen. Es passt nicht recht zur Brille – eher auf den Monitor?", "A lens with fine grooves. Doesn't quite fit the goggles – the monitor, perhaps?");
      else say("Dreh das Glas: mit einem Finger im Kreis.", "Turn the lens: one finger in a circle.");
    };
    var dragAt = null;
    lens.onDragStart = function () { dragAt = null; };
    lens.onDrag = function (rel, total, lx, ly) {
      if (s.on) { rotateTo([lens.x + lx, lens.y + ly]); return; }
      lens.x += rel[0]; lens.y += rel[1];
    };
    lens.onDragEnd = function () {
      dragAt = null;
      if (s.on) { settle(); return; }
      var c = [lens.x + lens.w / 2, lens.y + lens.h / 2];
      if (Math.hypot(c[0] - ON_C[0], c[1] - ON_C[1]) < 150) placeLens(); else snapLens();
    };
    var handle = r.hot("handle", 0, 0, 48, 48, function (w, h) {
      var m = [w / 2, h / 2];
      circle(m[0] + 2, m[1] + 3, 15, [0, 0, 0, 0.3]);
      circle(m[0], m[1], 15, "d8dcd8"); arc(m[0], m[1], 15, 0, TAU, "2a3634", 3);
      arc(m[0], m[1], 8, -Math.PI * 0.9, Math.PI * 0.4, "2a3634", 2.5);
      var e = [m[0] + Math.cos(Math.PI * 0.4) * 8, m[1] + Math.sin(Math.PI * 0.4) * 8];
      poly([[e[0] - 5, e[1] - 2], [e[0] + 4, e[1] - 4], [e[0], e[1] + 5]], "2a3634");
    }, "plastic");
    handle.bounce = false;
    handle.when = function () { return s.on; };
    var hStart = [0, 0];
    handle.onDragStart = function () { dragAt = null; hStart = [handle.x, handle.y]; };
    handle.onDrag = function (rel, total, lx, ly) { rotateTo([hStart[0] + lx, hStart[1] + ly]); };
    handle.onDragEnd = function () { dragAt = null; settle(); };
    handle.onTap = function () { say("Der Griff: daran im Kreis ziehen dreht das Glas.", "The handle: drag it in a circle to turn the lens."); };
    r.goldenKey(ON_C[0] - 28, ON_C[1] + 34, 56, 44, function () { return s.on && near(pol(), KEY_ANGLE, 4); });
    placeHandle();

    /* --- Glas legen und drehen --- */
    function placeLens() {
      if (s.on) return;
      s.on = true; play("glass", 0); buzz(15);
      snapLens(); placeHandle();
      say("Das Glas liegt auf dem Monitor. Etwas schimmert durch. Dreh es!", "The lens rests on the monitor. Something shimmers through. Turn it!");
      checkView();
    }
    function snapLens() {
      var c = lensCenter();
      tween(lens, "x", c[0] - lens.w / 2, 0.2, "quadOut"); tween(lens, "y", c[1] - lens.h / 2, 0.2, "quadOut");
    }
    function pointerAngle(p) { return Math.atan2(p[0] - ON_C[0], -(p[1] - ON_C[1])) * 180 / Math.PI; }
    /* Drehen am Zeiger: Winkeländerung zum Mittelpunkt des Monitorglases (dazwischen 1 Finger im Kreis) */
    function rotateTo(p) {
      if (Math.hypot(p[0] - ON_C[0], p[1] - ON_C[1]) < 14) return;
      var a = pointerAngle(p);
      if (dragAt != null) turn(((a - dragAt + 540) % 360) - 180);
      dragAt = a;
    }
    function turn(d) {
      if (!s.on || !d) return;
      var before = pol();
      s.angle = ((s.angle + d) % 360 + 360) % 360;
      if (Math.floor(before / 45) !== Math.floor(pol() / 45)) { play("dial", -4); buzz(10); }
      placeHandle();
    }
    /* Loslassen: Nahe einer Raste (alle 22,5°) rastet das Glas ein */
    function settle() {
      if (!s.on) return;
      var snapped = Math.round(s.angle / 22.5) * 22.5;
      if (Math.abs(snapped - s.angle) <= 5) s.angle = ((snapped % 360) + 360) % 360;
      placeHandle(); checkView();
    }
    function placeHandle() {
      var d = [Math.sin(rad(s.angle)), -Math.cos(rad(s.angle))];
      handle.x = ON_C[0] + d[0] * (LR + 14) - 24; handle.y = ON_C[1] + d[1] * (LR + 14) - 24;
    }
    function checkView() {
      if (!s.on) return;
      Object.keys(DIGIT).forEach(function (k) {
        var phi = +k;
        if (near(pol(), phi, 3)) {
          play("key", -4);
          r.note("pol_" + phi, "Polfilter mit Riefen " + DIR_NAMES[phi][0] + ": Auf dem weißen Monitor steht klar eine " + DIGIT[phi] + ".", "Polarizer with " + DIR_NAMES[phi][1] + " grooves: a clear " + DIGIT[phi] + " shows on the white monitor.", ON_C);
        }
      });
      if (near(pol(), STORY_ANGLE, 4)) r.note("lena", "Zwischen zwei Stellungen schimmert im Glas eine Zeile: „Ich bin eine Etage über dir. – L.“", "Between two positions a line shimmers in the lens: \"I'm one floor above you. – L.\"", ON_C);
    }
    function found() { return Object.keys(DIGIT).filter(function (k) { return r.has("pol_" + k); }).length; }

    /* --- Schloss --- */
    function press(k) {
      if (r.done || s.solving) return;
      play("key", -4); buzz(8);
      if (k === "C") s.entry = "";
      else if (k === "OK") {
        if (s.entry.length === 4) check();
        else { play("bounce", -6); say("Vier Ziffern, eine unter jedem Strich.", "Four digits, one under each line."); }
      } else if (s.entry.length < 4) s.entry += k;
    }
    function check() {
      var tried = s.entry; s.entry = "";
      s.lamps = [0, 1, 2, 3].map(function (i) { return tried[i] === CODE[i]; });
      s.lampTime = 3;
      if (tried === CODE) { solve(); return; }
      s.wrongs++; wrong();
      var i = Math.min(s.wrongs - 1, 2);
      say(["Falsch. Das Schloss blinzelt nicht einmal.", "Daneben. Vielleicht schaust du nicht in die richtige Richtung.", "Versuch " + s.wrongs + ". A. hätte jetzt die Brille geputzt."][i],
        ["Wrong. The lock doesn't even blink.", "Off. Maybe you're not looking in the right direction.", "Attempt " + s.wrongs + ". A. would have cleaned his glasses by now."][i]);
    }
    function solve() {
      s.solving = true; s.lampTime = 99;
      play("unlock", -2); buzz(30);
      say("Klack. Die Tür gibt nach.", "Clack. The door gives way.");
      tween(s, "doorOpen", 1, 1, "sine");
      later(1.4, function () { r.finish(); });
    }
    r.process = function (dt) { s.lampTime = Math.max(0, s.lampTime - dt); };

    /* --- Zeichnen --- */
    function digit(d, m, w, h, col, th) {
      var x0 = m[0] - w / 2, x1 = m[0] + w / 2, y0 = m[1] - h / 2, y1 = m[1], y2 = m[1] + h / 2;
      var seg = { a: [[x0, y0], [x1, y0]], b: [[x1, y0], [x1, y1]], c: [[x1, y1], [x1, y2]], d: [[x0, y2], [x1, y2]], e: [[x0, y1], [x0, y2]], f: [[x0, y0], [x0, y1]], g: [[x0, y1], [x1, y1]] };
      SEGMENTS[d].split("").forEach(function (k) {
        var p = seg[k];
        line(p[0][0], p[0][1], p[1][0], p[1][1], col, th);
        circle(p[0][0], p[0][1], th / 2, col); circle(p[1][0], p[1][1], th / 2, col);
      });
    }
    function drawLens(w, h) {
      var m = [w / 2, h / 2], t = now(), th = rad(s.angle);
      var dir = [Math.sin(th), -Math.cos(th)], n = [Math.cos(th), Math.sin(th)];
      if (!s.on) circle(m[0] + 5, m[1] + 7, LR, [0, 0, 0, 0.3]);
      circle(m[0], m[1], LR, s.on ? [0.55, 0.62, 0.6, 0.22] : [0.72, 0.84, 0.82, 0.55]);
      if (s.on) {
        Object.keys(DIGIT).forEach(function (k) { var a = layerAlpha(pol(), +k); if (a > 0.01) digit(DIGIT[k], [m[0], m[1] - 12], 50, 88, ink(a), 11); });
        var ka = layerAlpha(pol(), KEY_ANGLE, 16);
        if (ka > 0.02 && !golden) {
          var km = [m[0], m[1] + 56], ks = 20, kc = ink(ka);
          arc(km[0] - ks * 0.55, km[1], ks * 0.35, 0, TAU, kc, 3); line(km[0] - ks * 0.2, km[1], km[0] + ks * 0.8, km[1], kc, 3); line(km[0] + ks * 0.55, km[1], km[0] + ks * 0.55, km[1] + ks * 0.3, kc, 3);
        }
        var sa = layerAlpha(pol(), STORY_ANGLE, 16);
        if (sa > 0.02) { textC(L("Ich bin eine Etage", "I'm one floor"), m[0], m[1] + 46, 12, ink(sa)); textC(L("über dir. – L.", "above you. – L."), m[0], m[1] + 62, 12, ink(sa)); }
      }
      // Riefen als feine Parallelen in Richtung des Filters
      var col = [0.2, 0.3, 0.28, s.on ? 0.16 : 0.35];
      for (var d = -LR + 6; d < LR - 6; d += 7) {
        var half = Math.sqrt(LR * LR - d * d) - 3, cp = [m[0] + n[0] * d, m[1] + n[1] * d];
        line(cp[0] - dir[0] * half, cp[1] - dir[1] * half, cp[0] + dir[0] * half, cp[1] + dir[1] * half, col, 1);
      }
      arc(m[0], m[1], LR, 0, TAU, "2a3634", 6);
      arc(m[0], m[1], LR - 4, Math.PI * 1.15, Math.PI * 1.5, [1, 1, 1, 0.5], 3);
      // Richtungsmarke am Rand (zeigt die Riefen)
      line(m[0] + dir[0] * (LR - 12), m[1] + dir[1] * (LR - 12), m[0] + dir[0] * (LR + 2), m[1] + dir[1] * (LR + 2), "ffb547", 4);
      line(m[0] - dir[0] * (LR - 12), m[1] - dir[1] * (LR - 12), m[0] - dir[0] * (LR + 2), m[1] - dir[1] * (LR + 2), "ffb547", 4);
      if (!s.on) glow(m[0], m[1], LR * 0.6, [1, 1, 1, 0.12 + 0.08 * Math.sin(t * 2)]);
    }
    function drawDoor(w, h) {
      var o = s.doorOpen;
      rect(0, 0, w, h, "0a0e0d");
      if (o > 0) { glow(w / 2, h / 2, h * 0.6, [0.8, 1, 0.9, o]); rect(0, 0, w, h, [0.8, 0.95, 0.9, 0.4 * o]); }
      rect(6 + 30 * o, 0, w - 6, h, "5a6a6c");
      rectLine(16 + 30 * o, 10, w - 26, h - 20, "4e5e60", 2);
      var p = [PAD[0] - DOOR[0] + 30 * o, PAD[1] - DOOR[1], PAD[2], PAD[3]];
      rounded(p[0], p[1], p[2], p[3], 12, "2a2f33"); roundedBorder(p[0] + 4, p[1] + 4, p[2] - 8, p[3] - 8, 10, null, "4a5157", 2);
      var dp = [p[0] + 10, p[1] + 10, p[2] - 20, 80];
      rounded(dp[0], dp[1], dp[2], dp[3], 6, "12201a");
      for (var i = 0; i < 4; i++) {
        var x = dp[0] + 22 + i * 46, phi = LOCK_ORDER[i], dd = [Math.sin(rad(phi)), -Math.cos(rad(phi))], sm = [x, dp[1] + 18];
        line(sm[0] - dd[0] * 11, sm[1] - dd[1] * 11, sm[0] + dd[0] * 11, sm[1] + dd[1] * 11, "e8e2d0", 3);
        var dm = [x, dp[1] + 50], ok = s.lampTime > 0 && i < s.lamps.length && s.lamps[i];
        if (i < s.entry.length) textC(s.entry[i], dm[0], dm[1], 24, "8fe0a8");
        else if (r.done || s.solving) textC(CODE[i], dm[0], dm[1], 24, "8fe0a8");
        else if (s.lampTime > 0 && i < s.lamps.length) { if (ok) circle(dm[0], dm[1], 7, "8fe0a8"); else line(dm[0] - 8, dm[1], dm[0] + 8, dm[1], "e07a6a", 3); }
        else line(dm[0] - 9, dm[1] + 12, dm[0] + 9, dm[1] + 12, "3a6a50", 2);
      }
      circle(p[0] + p[2] - 14, p[1] + p[3] - 12, 5, r.done || s.solving ? "8ff0a8" : "e05a4a");
    }
    /* Spielhand: Glas auf den Monitor ziehen, dann im Kreis drehen, dann den Code tippen */
    r.guide = function () {
      if (!s.on) return { kind: "drag", from: HOME_C, to: ON_C };
      if (found() < 4) return { kind: "circle", c: ON_C, r: LR + 14 };
      if (!s.entry.length && !s.solving) return { kind: "tap", from: [PAD[0] + 10 + 25, PAD[1] + 98 + 40 + 17] };
      return null;
    };
    r.hintStart = L("Der weiße Monitor ist nicht leer … Zieh das Brillenglas auf den Monitor!", "The white monitor isn't blank … Drag the lens onto the monitor!");
  }
