  /* =====================================================================
     Etage 38 „Polfilter“ – scripts/floors/floor_38.gd (überarbeitet 29.11.2026)
     Das fehlende Brillenglas ist ein Polfilter. Auf den weißen Monitor gelegt und gedreht tritt je nach
     Richtung der Riefen eine andere Ziffer hervor: senkrecht 7, / 4, waagrecht 5, \ 2. Schloss / – | \ → 4572.
     Ratschen alle 7,5°, weiches Einrasten (±6°) auf Achtelstellungen, versetzte Geisterbilder.
     ===================================================================== */
  function floorMain(r) {
    var DIGIT = { 0: 7, 45: 4, 90: 5, 135: 2 }, LOCK_ORDER = [45, 90, 0, 135], CODE = "4572", KEY_ANGLE = 22.5, STORY_ANGLE = 112.5, SNAP = 6;
    var DIR_NAMES = { 0: ["senkrecht", "vertical"], 45: ["schräg nach rechts oben", "slanting up to the right"], 90: ["waagrecht", "horizontal"], 135: ["schräg nach rechts unten", "slanting down to the right"] };
    var SEGMENTS = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg" };
    var SCREEN = [68, 6, 408, 252], ON_C = [272, 132], HOME_C = [122, 568], LR = 84;
    var GOGGLES = [30, 362, 196, 92], STICKY = [390, 238, 120, 56], DOOR = [316, 340, 216, 350], PASSAGE = [330, 383, 186, 290], PAD = [337, 396, 172, 262];
    var KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "OK"], INK = [0.08, 0.1, 0.12];
    var s = { on: false, angle: 57, entry: "", lamps: [], lampTime: 0, doorOpen: 0, solving: false, wrongs: 0, lastA: 0, rotOk: false, glint: {}, pressFx: {} };
    function rad(d) { return d * Math.PI / 180; }
    function pol() { return ((s.angle % 180) + 180) % 180; }
    function wrap90(a) { return ((a + 90) % 180 + 180) % 180 - 90; }
    function wrap180(a) { return ((a + 180) % 360 + 360) % 360 - 180; }
    function near(a, b, tol) { return Math.abs(wrap90(a - b)) <= tol; }
    /* Sichtbarkeit einer Bildschicht mit Richtung phi bei Filterstellung theta: (cos²)⁴, Geisterbilder dazwischen */
    function layerAlpha(theta, phi, power) { return Math.pow(Math.pow(Math.cos(rad(theta - phi)), 2), power || 4); }
    function lensCenter() { return s.on ? ON_C : HOME_C; }
    function ink(a) { return [INK[0], INK[1], INK[2], a]; }
    function keyRect(i) { return [PAD[0] + 5 + (i % 3) * 54, PAD[1] + 80 + Math.floor(i / 3) * 44, 54, 44]; }
    function found() { return Object.keys(DIGIT).filter(function (k) { return r.has("pol_" + k); }).length; }

    r.paint(0, 0, W, H, function () { backdrop(); });
    var screen = r.hot("screen", SCREEN[0], SCREEN[1], SCREEN[2], SCREEN[3], function (w, h) {
      var t = now();
      rect(0, 0, w, h, "f6faf8");
      glow(w / 2, h / 2, w * 0.6, [1, 1, 1, 0.5]);
      for (var i = 0; i < 6; i++) rect(0, (t * 40 + i * 47) % h, w, 2, [0, 0, 0, 0.025]);
      if (!s.on) glow(ON_C[0] - SCREEN[0], ON_C[1] - SCREEN[1], 200, [0.4, 0.6, 0.55, 0.05 + 0.03 * Math.sin(t * 2)]);
    }, "glass");
    screen.bounce = false;
    screen.onTap = function () {
      if (s.on) say("Dreh das Glas: am Griff oder mit einem Finger im Kreis.", "Turn the lens: by the handle, or one finger in a circle.");
      else say("Strahlend weiß. Und doch summt der Monitor, als zeige er etwas.", "Brilliant white. And yet the monitor hums as if it showed something.");
    };
    var sticky = r.hot("sticky", STICKY[0], STICKY[1], STICKY[2], STICKY[3], function (w, h) {
      g.save(); g.translate(w / 2, h / 2); g.rotate(0.05);
      if (!prop("sticky", -w / 2, -h / 2, w, h)) rect(-w / 2, -h / 2, w, h, "f2e27a");
      textC(L("Nur für meine", "For my eyes"), 0, -10, 13, "333333", 800);
      textC(L("Augen. – A.", "only. – A."), 0, 8, 13, "333333", 800);
      g.restore();
    }, "paper");
    sticky.onTap = function () { r.note("sticky", "Zettel am Monitor: „Nur für meine Augen. – A.“", "Note on the monitor: \"For my eyes only. – A.\"", [STICKY[0] + STICKY[2] / 2, STICKY[1] + STICKY[3] / 2]); };
    var goggles = r.hot("goggles", GOGGLES[0], GOGGLES[1], GOGGLES[2], GOGGLES[3], function (w, h) {
      var l = [56, 46], rr = [140, 46];
      if (!prop("goggles", 0, 0, w, h)) {
        line(6, 40, w - 6, 40, "c07a3a", 7);
        rounded(l[0] - 44, l[1] - 30, 176, 60, 22, "3a4644");
        circle(l[0], l[1], 26, "3a4a46"); arc(l[0], l[1], 26, 0, TAU, "1a2220", 3);
        circle(rr[0], rr[1], 26, [0.6, 0.72, 0.7, 0.8]);
        for (var k = -20; k <= 20; k += 6) { var q = Math.sqrt(Math.max(0, 676 - k * k)); line(rr[0] + k, rr[1] - q + 2, rr[0] + k, rr[1] + q - 2, [0.2, 0.3, 0.28, 0.35], 1); }
        rounded(86, 66, 24, 18, 4, "efe9da");
      }
      textC("L.", 98, 75, 12, "333333", 800);
      if (s.on) return;
      // Die leere Fassung und das Glas daneben gehören zusammen: gestrichelter Umriss.
      var t = now();
      for (k = 0; k < 12; k++) { var a0 = k * TAU / 12 + t * 0.4; arc(l[0], l[1], 30, a0, a0 + 0.3, [1, 0.85, 0.5, 0.5], 2); }
    }, "plastic");
    goggles.onTap = function () { r.note("goggles", "Schutzbrille mit Namensschild „L.“ – das linke Glas fehlt. Das rechte hat feine, parallele Riefen.", "Safety goggles with a name tag \"L.\" – the left lens is missing. The right one has fine parallel grooves.", [GOGGLES[0] + GOGGLES[2] / 2, GOGGLES[1] + GOGGLES[3] / 2]); };
    var door = r.hot("door", DOOR[0], DOOR[1], DOOR[2], DOOR[3], drawDoor, "metal");
    door.bounce = false;
    door.onTap = function () {
      if (r.done || s.solving) { say("Offen. Weiter nach oben.", "Open. On upwards."); return; }
      say("Verschlossen. Das Schloss will vier Ziffern, über jeder Stelle ein Strich.", "Locked. The lock wants four digits, a line above each place.");
    };
    KEYS.forEach(function (k, i) {
      var kr = keyRect(i);
      var key = r.hot("key_" + k, kr[0], kr[1], kr[2], kr[3], function (w, h) {
        var dn = s.pressFx[k] || 0, x = 3, y = 3 + dn * 2, kw = w - 6, kh = h - 6;
        if (!prop("key", x, y, kw, kh, 1 - 0.25 * dn)) {
          rounded(x, y + 2, kw, kh, 7, [0, 0, 0, 0.35]);
          var c0 = [0x41, 0x48, 0x4e], c1 = [0x6a, 0x74, 0x7c];
          rounded(x, y, kw, kh, 7, [0, 1, 2].map(function (j) { return (c0[j] + (c1[j] - c0[j]) * dn) / 255; }));
        }
        textC(k, x + kw / 2, y + kh / 2, k !== "OK" ? 18 : 15, k !== "OK" ? "e8e2d0" : "8fe0a8", 800);
      }, "");
      key.bounce = false;
      key.when = function () { return s.doorOpen < 0.5; };
      key.onTap = function () { press(k); };
    });
    var lens = r.hot("lens", HOME_C[0] - LR - 6, HOME_C[1] - LR - 6, (LR + 6) * 2, (LR + 6) * 2, drawLens, "");
    lens.bounce = false;
    lens.onTap = function () {
      if (!s.on) { material("glass"); placeLens(); return; }
      stepLens();
    };
    var lensStart = [0, 0];
    lens.onDragStart = function () {
      lensStart = [lens.x, lens.y];
      if (!s.on) { play("glass", -10, 1.2); return; }
      startRotate();
    };
    lens.onDrag = function (rel, total, lx, ly) {
      if (s.on) { rotateBy([lensStart[0] + lx, lensStart[1] + ly]); return; }
      lens.x += rel[0]; lens.y += rel[1];
    };
    lens.onDragEnd = function () {
      if (s.on) { settle(); return; }
      var c = [lens.x + lens.w / 2, lens.y + lens.h / 2];
      if (Math.hypot(c[0] - ON_C[0], c[1] - ON_C[1]) < 170) placeLens(); else { snapLens(); play("glass", -10, 0.9); }
    };
    var handle = r.hot("handle", 0, 0, 52, 52, function (w, h) {
      if (!s.on) return;
      var m = [w / 2, h / 2], t = now(), d = [Math.sin(rad(s.angle)), -Math.cos(rad(s.angle))];
      line(m[0], m[1], m[0] - d[0] * 16, m[1] - d[1] * 16, "2a3634", 4);
      circle(m[0] + 2, m[1] + 3, 19, [0, 0, 0, 0.3]);
      if (!prop("handle", 0, 0, w, h)) {
        circle(m[0], m[1], 19, "d8dcd8"); arc(m[0], m[1], 19, 0, TAU, "2a3634", 3);
        for (var k = 0; k < 12; k++) { var a = k * TAU / 12; line(m[0] + Math.cos(a) * 14, m[1] + Math.sin(a) * 14, m[0] + Math.cos(a) * 18, m[1] + Math.sin(a) * 18, [0, 0, 0, 0.25], 1.5); }
      }
      // Bogenpfeil: Andeutung der Drehgeste (pulsiert, bis eine Ziffer gefunden ist)
      var al = (found() ? 0.5 : 0.9) * (0.7 + 0.3 * Math.sin(t * 4)), col = [0.16, 0.2, 0.2, al];
      arc(m[0], m[1], 9, -Math.PI * 0.9, Math.PI * 0.4, col, 2.5);
      var e = [m[0] + Math.cos(Math.PI * 0.4) * 9, m[1] + Math.sin(Math.PI * 0.4) * 9];
      poly([[e[0] - 5, e[1] - 2], [e[0] + 4, e[1] - 4], [e[0], e[1] + 5]], col);
    }, "");
    handle.bounce = false;
    handle.when = function () { return s.on; };
    var hStart = [0, 0];
    handle.onDragStart = function () { hStart = [handle.x, handle.y]; startRotate(); };
    handle.onDrag = function (rel, total, lx, ly) { rotateBy([hStart[0] + lx, hStart[1] + ly]); };
    handle.onDragEnd = function () { settle(); };
    handle.padHit = 9;
    handle.onTap = stepLens;
    // Alternativ zur Kreisbewegung mit kleinen Bildschirmen präzise weitertippen.
    function stepLens() {
      if (!s.on || s.solving || r.done) return;
      s.snap = null;
      turn((Math.floor((s.angle + .1) / 22.5) + 1) * 22.5 - s.angle);
      checkView();
    }
    r.goldenKey(ON_C[0] - 28, ON_C[1] + 34, 56, 44, function () { return s.on && near(pol(), KEY_ANGLE, 4); });
    placeHandle();

    /* --- Glas legen und drehen --- */
    function placeLens() {
      if (s.on) return;
      s.on = true; play("glass", 0); buzz(15);
      // Glas und Griff nach oben (über Monitor und Tasten), der Goldschlüssel bleibt darüber antippbar
      r.layers.splice(r.layers.indexOf(lens), 1); r.layers.splice(r.layers.indexOf(handle), 1);
      var gi = r.layers.findIndex(function (o) { return o.id === "golden"; });
      r.layers.splice(gi, 0, lens, handle);
      snapLens(); placeHandle();
      say("Tippe das Glas zum Drehen an oder zieh den Griff im Kreis.", "Tap the lens to turn it, or drag the handle in a circle.");
      checkView();
    }
    function snapLens() {
      var c = lensCenter();
      tween(lens, "x", c[0] - lens.w / 2, 0.28, "backOut"); tween(lens, "y", c[1] - lens.h / 2, 0.28, "backOut");
    }
    function pointerAngle(p) { return Math.atan2(p[0] - ON_C[0], -(p[1] - ON_C[1])) * 180 / Math.PI; }
    function startRotate() { s.rotOk = false; s.snap = null; play("plastic", -12, 1.3); }
    /* Ein Finger dreht um die Glasmitte. Ganz nah an der Mitte ist die Richtung unsicher: dann nur nachführen. */
    function rotateBy(p) {
      var a = pointerAngle(p);
      if (Math.hypot(p[0] - ON_C[0], p[1] - ON_C[1]) < 22) { s.rotOk = false; return; }
      if (!s.rotOk) { s.rotOk = true; s.lastA = a; return; }
      turn(wrap180(a - s.lastA)); s.lastA = a;
    }
    function turn(d) {
      if (!s.on || !d || r.done || s.solving) return;
      var before = pol();
      s.angle = ((s.angle + d) % 360 + 360) % 360;
      // Feines Ratschen alle 7,5°, deutlicher Klick in den vier Hauptrichtungen.
      if (Math.floor(before / 7.5) !== Math.floor(pol() / 7.5)) play("dial", -14, 1.4, false);
      Object.keys(DIGIT).forEach(function (k) { if (!near(before, +k, 2) && near(pol(), +k, 2)) { play("key", -6); buzz(10); } });
      placeHandle(); checkView(true);
    }
    /* Loslassen: Nahe einer Achtelstellung (22,5°) gleitet das Glas weich hinein. */
    function settle() {
      if (!s.on) return;
      var snapped = Math.round(s.angle / 22.5) * 22.5, diff = Math.abs(snapped - s.angle);
      if (diff <= SNAP && diff > 0.01) {
        var o = { a: s.angle };
        play("dial", -8, 1);
        s.snap = o;
        tween(o, "a", snapped, 0.18, "backOut", function () { if (s.snap !== o) return; s.snap = null; s.angle = ((snapped % 360) + 360) % 360; placeHandle(); checkView(); });
        return;
      }
      placeHandle(); checkView();
    }
    function placeHandle() {
      var d = [Math.sin(rad(s.angle)), -Math.cos(rad(s.angle))];
      handle.x = ON_C[0] + d[0] * (LR + 16) - 26; handle.y = ON_C[1] + d[1] * (LR + 16) - 26;
    }
    /* Klar sichtbare Ziffer: Funkeln und Logbuch. Beim Drehen nur, wenn sehr genau getroffen. */
    function checkView(live) {
      if (!s.on) return;
      var tol = live ? 3 : 5;
      Object.keys(DIGIT).forEach(function (k) {
        var phi = +k;
        if (near(pol(), phi, tol)) {
          if (!(s.glint[phi] > 0)) s.glint[phi] = 1;
          r.note("pol_" + phi, "Polfilter mit Riefen " + DIR_NAMES[phi][0] + ": Auf dem weißen Monitor steht klar eine " + DIGIT[phi] + ".", "Polarizer with " + DIR_NAMES[phi][1] + " grooves: a clear " + DIGIT[phi] + " shows on the white monitor.", ON_C);
        } else s.glint[phi] = 0;
      });
      if (near(pol(), STORY_ANGLE, 4)) r.note("lena", "Zwischen zwei Stellungen schimmert im Glas eine Zeile: „Ich bin eine Etage über dir. – L.“", "Between two positions a line shimmers in the lens: \"I'm one floor above you. – L.\"", ON_C);
    }

    /* --- Schloss --- */
    function press(k) {
      if (r.done || s.solving) return;
      s.pressFx[k] = 1;
      play("key", -4, k !== "OK" ? 1 : 0.8); buzz(8);
      if (k === "C") { s.entry = ""; s.lamps = []; }
      else if (k === "OK") {
        if (s.entry.length === 4) check();
        else { play("bounce", -6); say("Vier Ziffern, eine unter jedem Strich.", "Four digits, one under each line."); }
      } else {
        if (s.entry.length >= 4) { play("bounce", -8); return; }
        if (!s.entry.length) s.lamps = [];
        s.entry += k;
      }
    }
    function check() {
      var tried = s.entry; s.entry = "";
      s.lamps = [0, 1, 2, 3].map(function (i) { return tried[i] === CODE[i]; });
      s.lampTime = 4;
      if (tried === CODE) { solve(); return; }
      s.wrongs++; wrong();
      var i = Math.min(s.wrongs - 1, 2);
      say(["Falsch. Grüne Punkte zeigen, welche Stellen schon stimmen.", "Daneben. Schau, ob die Riefen wirklich parallel zum Strich stehen.", "Versuch " + s.wrongs + ". Die Reihenfolge der Striche ist nicht die Reihenfolge des Drehens."][i],
        ["Wrong. Green dots show which places are already right.", "Off. Check that the grooves really run parallel to the line.", "Attempt " + s.wrongs + ". The order of the lines isn't the order you turn in."][i]);
    }
    function solve() {
      s.solving = true; s.lampTime = 99;
      play("unlock", -2); buzz(30);
      say("Klack. Die Schranktür gibt nach – dahinter führt ein Schacht nach oben.", "Clack. The cabinet door gives way – a shaft leads upwards behind it.");
      later(0.4, function () { play("door", -5, 1.1); tween(s, "doorOpen", 1, 1, "quadOut"); });
      later(1.6, function () { r.finish(); });
    }
    r.process = function (dt) {
      s.lampTime = Math.max(0, s.lampTime - dt);
      if (s.snap) { s.angle = ((s.snap.a % 360) + 360) % 360; placeHandle(); }
      Object.keys(s.glint).forEach(function (k) { if (s.glint[k] > 0) s.glint[k] = Math.max(0.001, s.glint[k] - dt * 1.5); });
      Object.keys(s.pressFx).forEach(function (k) { s.pressFx[k] = Math.max(0, s.pressFx[k] - dt * 6); });
    };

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
      var m = [w / 2, h / 2], t = now(), th = rad(s.angle), on = s.on;
      if (!on) circle(m[0] + 5, m[1] + 7, LR, [0, 0, 0, 0.3]); else circle(m[0] + 3, m[1] + 4, LR + 2, [0, 0, 0, 0.15]);
      // Glas (gedreht gezeichnet: die Riefen der Grafik laufen bei 0° senkrecht)
      g.save(); g.translate(m[0], m[1]); g.rotate(th);
      if (!prop("lens", -90, -90, 180, 180, on ? 0.92 : 1)) {
        circle(0, 0, LR, on ? [0.55, 0.62, 0.6, 0.25] : [0.72, 0.84, 0.82, 0.6]);
        for (var d = -LR + 6; d < LR - 6; d += 7) { var half = Math.sqrt(LR * LR - d * d) - 3; line(d, -half, d, half, [0.2, 0.3, 0.28, on ? 0.16 : 0.35], 1); }
        arc(0, 0, LR, 0, TAU, "2a3634", 6);
        line(0, -LR + 12, 0, -LR - 2, "ffb547", 4); line(0, LR - 12, 0, LR + 2, "ffb547", 4);
      }
      g.restore();
      if (on) {
        // Ziffern je nach Richtung, dazwischen Geisterbilder (leicht versetzt, unscharf)
        Object.keys(DIGIT).forEach(function (k) {
          var phi = +k, a = layerAlpha(pol(), phi);
          if (a <= 0.01) return;
          var off = Math.abs(wrap90(pol() - phi)), gl = s.glint[phi] || 0, dm = [m[0], m[1] - 12];
          if (a > 0.97) glow(dm[0], dm[1], 60, [0.6, 1, 0.85, 0.25 + 0.4 * gl]);
          if (off > 2) for (var q = 0; q < 2; q++) { var ang = q * Math.PI + th; digit(DIGIT[phi], [dm[0] + Math.cos(ang) * off * 0.12, dm[1] + Math.sin(ang) * off * 0.12], 50, 88, ink(a * 0.45), 11); }
          else digit(DIGIT[phi], dm, 50, 88, ink(a), 11);
          if (gl > 0 && gl < 1) for (q = 0; q < 5; q++) { var sa0 = q * TAU / 5 + gl * 2, rr = 40 + 30 * (1 - gl); star(dm[0] + Math.cos(sa0) * rr, dm[1] + Math.sin(sa0) * rr, 5 * gl, [1, 0.95, 0.6, gl]); }
        });
        var ka = layerAlpha(pol(), KEY_ANGLE, 40);
        if (ka > 0.02 && !r.goldenFound) {
          var km = [m[0], m[1] + 56], ks = 20, kc = ink(ka);
          arc(km[0] - ks * 0.55, km[1], ks * 0.35, 0, TAU, kc, 3); line(km[0] - ks * 0.2, km[1], km[0] + ks * 0.8, km[1], kc, 3); line(km[0] + ks * 0.55, km[1], km[0] + ks * 0.55, km[1] + ks * 0.3, kc, 3);
        }
        var sa = layerAlpha(pol(), STORY_ANGLE, 40);
        if (sa > 0.02) { textC(L("Ich bin eine Etage", "I'm one floor"), m[0], m[1] + 46, 12, ink(sa)); textC(L("über dir. – L.", "above you. – L."), m[0], m[1] + 62, 12, ink(sa)); }
      } else glow(m[0], m[1], LR * 0.6, [1, 1, 1, 0.12 + 0.08 * Math.sin(t * 2)]);
    }
    function drawDoor(w, h) {
      var o = s.doorOpen, pr = [PASSAGE[0] - DOOR[0], PASSAGE[1] - DOOR[1], PASSAGE[2], PASSAGE[3]];
      if (o > 0 && !prop("passage", pr[0], pr[1], pr[2], pr[3], o)) {
        rect(pr[0], pr[1], pr[2], pr[3], [0.06, 0.08, 0.08, o]); rect(pr[0], pr[1], pr[2], pr[3], [0.8, 0.95, 0.9, 0.35 * o]);
        for (var k = 0; k < 7; k++) line(pr[0] + 50, pr[1] + 24 + k * 40, pr[0] + 136, pr[1] + 24 + k * 40, [0.35, 0.45, 0.42, o], 5);
      }
      // Das Schloss sitzt auf der Tür und schwenkt mit ihr nach links weg.
      var p = [PAD[0] - DOOR[0] - 60 * o, PAD[1] - DOOR[1], PAD[2], PAD[3]], a = 1 - o;
      if (!prop("keypad", p[0], p[1], p[2], p[3], a)) {
        rounded(p[0], p[1], p[2], p[3], 12, [0.16, 0.18, 0.2, a]); roundedBorder(p[0] + 4, p[1] + 4, p[2] - 8, p[3] - 8, 10, null, [0.29, 0.32, 0.34, a], 2);
        rounded(p[0] + 10, p[1] + 10, p[2] - 20, 64, 6, [0.07, 0.12, 0.1, a]);
      }
      if (a <= 0.01) return;
      var dp = [p[0] + 10, p[1] + 10, p[2] - 20, 64], cw = dp[2] / 4;
      for (var i = 0; i < 4; i++) {
        var x = dp[0] + cw * (i + 0.5), phi = LOCK_ORDER[i], dd = [Math.sin(rad(phi)), -Math.cos(rad(phi))], sm = [x, dp[1] + 17];
        line(sm[0] - dd[0] * 10, sm[1] - dd[1] * 10, sm[0] + dd[0] * 10, sm[1] + dd[1] * 10, [0.91, 0.89, 0.82, a], 3);
        var dm = [x, dp[1] + 46];
        if (i < s.entry.length) textC(s.entry[i], dm[0], dm[1], 24, [0.56, 0.88, 0.66, a], 900);
        else if (r.done || s.solving) textC(CODE[i], dm[0], dm[1], 24, [0.56, 0.88, 0.66, a], 900);
        else if (s.lampTime > 0 && i < s.lamps.length) {
          if (s.lamps[i]) circle(dm[0], dm[1], 7, "8fe0a8");
          else { line(dm[0] - 7, dm[1] - 7, dm[0] + 7, dm[1] + 7, "e07a6a", 3); line(dm[0] - 7, dm[1] + 7, dm[0] + 7, dm[1] - 7, "e07a6a", 3); }
        } else if (r.has("pol_" + phi)) {
          textC(String(DIGIT[phi]), dm[0], dm[1], 21, [0.98, 0.8, 0.42, a * .82], 700);
        } else line(dm[0] - 9, dm[1] + 12, dm[0] + 9, dm[1] + 12, [0.23, 0.42, 0.31, a], 2);
      }
      var lp = [p[0] + p[2] - 14, p[1] + p[3] - 12], green = r.done || s.solving;
      glow(lp[0], lp[1], 14, green ? [0.4, 1, 0.5, 0.6 * a] : [1, 0.3, 0.3, 0.4 * a]);
      circle(lp[0], lp[1], 5, green ? "8ff0a8" : "e05a4a");
    }
    /* Spielhand: Glas auf den Monitor ziehen, dann am Griff drehen, dann den Code tippen */
    r.guide = function () {
      if (!s.on) return { kind: "drag", from: HOME_C, to: ON_C };
      if (found() < 4) return { kind: "circle", c: ON_C, r: LR + 16 };
      if (!s.solving) {
        var next = CODE.indexOf(s.entry) !== 0 ? "C" : CODE[s.entry.length] || "OK";
        var kr = keyRect(KEYS.indexOf(next)); return { kind: "tap", from: [kr[0] + kr[2] / 2, kr[1] + kr[3] / 2] }; }
      return null;
    };
    r.hintStart = L("Der weiße Monitor ist nicht leer … Zieh das Brillenglas auf den Monitor!", "The white monitor isn't blank … Drag the lens onto the monitor!");
  }
