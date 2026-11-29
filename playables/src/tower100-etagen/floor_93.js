  /* =====================================================================
     Etage 93 „Schneekugel“ – scripts/floors/floor_93.gd
     Schütteln (Handy oder die Kugel schnell hin und her ziehen) wirbelt den Schnee auf.
     Wer still hält, sieht ihn auf unsichtbaren Glasziffern liegen bleiben: 5 1 8 6.
     ===================================================================== */
  function floorMain(r) {
    var CODE = "5186", GC = [178, 328], GR = 140, DOOR = [366, 66, 150, 400], PAD = [372, 486, 140, 190], CURTAIN = [28, 30, 60, 140];
    var KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "<", "0", "OK"];
    var s = { flakes: [], stir: 0, settle: 0, shaken: false, entry: "", doorOpen: 0, curtain: false, dir: 0, flips: 0, travel: 0, lastTilt: [0, 0], wrongs: 0 };
    function circ(m, rx, ry) { var p = []; for (var i = 0; i < 19; i++) p.push([m[0] + Math.cos(TAU * i / 18) * rx, m[1] + Math.sin(TAU * i / 18) * ry]); return p; }
    var SHAPES = {
      "5": [[[0.4, -1], [-0.4, -1], [-0.4, -0.1], [0.3, -0.1], [0.45, 0.25], [0.4, 0.8], [0, 1], [-0.45, 0.85]]],
      "1": [[[-0.3, -0.6], [0.1, -1], [0.1, 1]], [[-0.3, 1], [0.45, 1]]],
      "8": [circ([0, -0.5], 0.42, 0.48), circ([0, 0.5], 0.5, 0.5)],
      "6": [[[0.4, -0.95], [-0.1, -0.7], [-0.45, 0.1]], circ([0, 0.45], 0.48, 0.52)],
    };
    var STROKES = [];
    for (var i = 0; i < CODE.length; i++) SHAPES[CODE[i]].forEach(function (ln) {
      STROKES.push(ln.map(function (p) { return [(-1.65 + i * 1.1 + p[0]) * 0.3, p[1] * 0.3 - 0.24]; }));
    });
    function bottomSpot(i) { return [-GR * 0.75 + (i * 37.7) % (GR * 1.5), GR * 0.62 - (i * 13.3) % 14]; }
    for (var f = 0; f < 170; f++) s.flakes.push({ p: bottomSpot(f), v: [0, 0] });
    function rnd(a, b) { return a + Math.random() * (b - a); }

    r.paint(0, 0, W, H, function () { backdrop(); });
    r.goldenKey(34, 128, 48, 40, function () { return s.curtain; });
    var curtain = r.hot("curtain", CURTAIN[0], CURTAIN[1], CURTAIN[2], CURTAIN[3], function (w, h) {
      var cw = w * (s.curtain ? 0.35 : 1);
      for (var k = 0; k < 4; k++) rect(k * cw / 4, 0, cw / 4 + 1, h, k % 2 === 0 ? "8a4a5a" : "7a3e4e");
      line(-10, 0, w + 70, 0, "c0a46a", 4);
    }, "fabric");
    curtain.onTap = function () { s.curtain = !s.curtain; };

    var globe = r.hot("globe", GC[0] - GR, GC[1] - GR, GR * 2, GR * 2 + 110, drawGlobe, "");
    globe.bounce = false;
    globe.onTap = function () {
      material("glass");
      r.note("label", "Auf der Schneekugel, in Lenas Schrift: „Für Opa – schüttel mich! Damit du weißt, wo du wohnst. L.“ Am Sockel: ein Handy mit Wackelstrichen, dann eine stille Hand und eine Sanduhr.", "On the snow globe, in Lena's writing: \"For Grandpa – shake me! So you know where you live. L.\" On the base: a phone with wobble lines, then a still hand and an hourglass.");
      if (!s.shaken) say("Drinnen steht ein kleiner Turm. Zieh die Kugel schnell hin und her!", "Inside stands a little tower. Drag the globe quickly back and forth!");
    };
    globe.onDragStart = function () { s.dir = 0; s.flips = 0; s.travel = 0; };
    globe.onDrag = function (rel) { rattle(rel[0]); globe.dx = clamp(globe.dx + rel[0] * 0.35, -14, 14); };
    globe.onDragEnd = function () { tween(globe, "dx", 0, 0.25, "backOut"); };

    r.paint(PAD[0], PAD[1], PAD[2], PAD[3], function (w, h) {
      rounded(0, 0, w, h, 10, "3a3028");
      rounded(8, 8, w - 16, 32, 6, "12201a");
      for (var k = 0; k < 4; k++) {
        var x = 28 + k * 28;
        if (k < s.entry.length) textC(s.entry[k], x, 24, 20, "8fe0a8");
        else line(x - 8, 32, x + 8, 32, "3a6a50", 2);
      }
    });
    KEYS.forEach(function (k, i) {
      var key = r.hot("key_" + k, PAD[0] + 8 + (i % 3) * 44, PAD[1] + 46 + Math.floor(i / 3) * 35, 40, 31, function (w, h) {
        rounded(0, 0, w, h, 6, "5a4a3a");
        textC(k, w / 2, h / 2, 16, k !== "OK" ? "f4e2b8" : "8fe0a8");
      }, "");
      key.onTap = function () { press(k); };
    });
    var door = r.hot("door", DOOR[0], DOOR[1], DOOR[2], DOOR[3], function (w, h) {
      rect(-8, -8, w + 16, h + 8, "2a2020");
      rect(0, 0, w, h, "0c0a0a");
      if (s.doorOpen > 0) { glow(w / 2, h / 2, h * 0.6, [1, 0.88, 0.6, s.doorOpen]); rect(0, 0, w, h, [1, 0.88, 0.65, 0.5 * s.doorOpen]); }
      var dw = w * (1 - 0.8 * s.doorOpen);
      rect(0, 0, dw, h, "e8dcc8");
      rectLine(12, 16, dw - 24, h * 0.42, "c8b8a0", 2); rectLine(12, h * 0.5, dw - 24, h * 0.45, "c8b8a0", 2);
      circle(dw - 18, h * 0.52, 7, "c0a46a");
      star(dw / 2, 70, 14, "e8b84a");
    }, "wood");
    door.onTap = function () {
      if (r.done) { say("Offen.", "Open."); return; }
      shake(door, 4); say("Verschlossen. Daneben ein Tastenschloss mit vier Stellen.", "Locked. Next to it a keypad with four places.");
    };

    function drawGlobe(w, h) {
      var m = [GR, GR], R = GR, t = now();
      // Sockel mit Aufschrift und Bildchen
      var bx = R - 120, by = R * 2 - 20, bw = 240, bh = 96;
      poly([[bx + 16, by], [bx + bw - 16, by], [bx + bw, by + bh], [bx, by + bh]], "6a4a2c");
      rect(bx, by + 10, bw, 6, "8a6a40");
      textC(L("Für Opa – schüttel mich! L.", "For Grandpa – shake me! L."), R, by + 34, 15, "f4e2b8", 800);
      var ip = [R - 64, by + 66];
      rounded(ip[0] - 7, ip[1] - 12, 14, 24, 3, "f4e2b8");
      [-1, 1].forEach(function (d) { var c0 = Math.PI / 2 - d * Math.PI / 2; arc(ip[0], ip[1], 18, c0 - 0.5, c0 + 0.5, "f4e2b8", 2); });
      line(ip[0] + 30, ip[1], ip[0] + 50, ip[1], "f4e2b8", 2);
      poly([[ip[0] + 54, ip[1]], [ip[0] + 46, ip[1] - 5], [ip[0] + 46, ip[1] + 5]], "f4e2b8");
      var hp = [ip[0] + 80, ip[1]];
      rounded(hp[0] - 9, hp[1] - 8, 18, 20, 5, "f4e2b8");
      for (var k = 0; k < 4; k++) line(hp[0] - 7 + k * 4.5, hp[1] - 8, hp[0] - 7 + k * 4.5, hp[1] - 16, "f4e2b8", 3);
      var gp = [hp[0] + 36, hp[1]];
      poly([[gp[0] - 8, gp[1] - 12], [gp[0] + 8, gp[1] - 12], gp], "f4e2b8");
      poly([gp, [gp[0] + 8, gp[1] + 12], [gp[0] - 8, gp[1] + 12]], "f4e2b8");
      // Kugel
      circle(m[0], m[1], R, [0.55, 0.7, 0.9, 0.16]);
      // kleiner Turm mit erleuchtetem Penthouse
      rect(m[0] - 16, m[1] - R * 0.05, 32, R * 0.7, "2a3040");
      for (k = 0; k < 6; k++) rect(m[0] - 10 + (k % 2) * 12, m[1] + Math.floor(k / 2) * 22 + 6, 7, 9, [1, 0.85, 0.5, 0.5]);
      rect(m[0] - 20, m[1] - R * 0.12, 40, 14, "3a4050");
      glow(m[0], m[1] - R * 0.08, 30, [1, 0.85, 0.5, 0.7]);
      // Schneehügel unten
      g.beginPath(); g.ellipse(m[0], m[1] + R * 0.66, R * 0.72, R * 0.1, 0, 0, Math.PI); g.strokeStyle = rgba([0.95, 0.97, 1, 0.8]); g.lineWidth = 6; g.stroke();
      // Schnee auf den Glasziffern (wächst beim Stillhalten)
      if (s.shaken && s.settle > 0) {
        fill([1, 1, 1, 0.95]);
        STROKES.forEach(function (ln) {
          for (var j = 0; j < ln.length - 1; j++) {
            var a = [m[0] + ln[j][0] * R, m[1] + ln[j][1] * R], b = [m[0] + ln[j + 1][0] * R, m[1] + ln[j + 1][1] * R];
            var n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4) + 1;
            for (var q = 0; q < n; q++) {
              var px = a[0] + (b[0] - a[0]) * q / n, py = a[1] + (b[1] - a[1]) * q / n;
              if (((px * 7.3 + py * 3.1) % 1 + 1) % 1 < s.settle) { g.beginPath(); g.arc(px, py - 1.5, 2.6, 0, TAU); g.fill(); }
            }
          }
        });
      }
      fill([1, 1, 1, 0.85]);
      s.flakes.forEach(function (fl) { g.beginPath(); g.arc(m[0] + fl.p[0], m[1] + fl.p[1], 2.2, 0, TAU); g.fill(); });
      // Glanz
      arc(m[0], m[1], R - 6, Math.PI * 1.1, Math.PI * 1.45, [1, 1, 1, 0.35], 6);
      arc(m[0], m[1], R, 0, TAU, [0.85, 0.92, 1, 0.5], 2.5);
    }

    /* Ersatz fürs Schütteln: die Kugel schnell hin und her ziehen */
    function rattle(dx) {
      var d = Math.sign(dx);
      if (!d) return;
      s.travel += Math.abs(dx);
      if (d !== s.dir && s.travel > 18) {
        s.flips++; s.dir = d; s.travel = 0;
        if (s.flips >= 4) { s.flips = 0; shakeGlobe(); }
      }
    }
    function shakeGlobe() {
      s.shaken = true; s.stir = 1; s.settle = 0;
      play("glass", -4, 0.8); play("plant", -6); buzz(30);
      s.flakes.forEach(function (fl) {
        var p = [rnd(-GR, GR), rnd(-GR, GR)], l = Math.hypot(p[0], p[1]), mx = GR * 0.85;
        if (l > mx) { p[0] *= mx / l; p[1] *= mx / l; }
        fl.p = p; fl.v = [rnd(-160, 160), rnd(-200, 80)];
      });
      if (!r.has("shook")) r.note("shook", "Geschüttelt. Der Schnee wirbelt – und sinkt nur, wenn du ganz still hältst.", "Shaken. The snow swirls – and only sinks while you hold perfectly still.");
    }
    function snowSettled() {
      play("discover", -6);
      r.note("digits", "Schneekugel: Der Schnee bleibt auf unsichtbaren Glasziffern liegen: 5 1 8 6.", "Snow globe: the snow settles on invisible glass digits: 5 1 8 6.", GC);
    }
    /* Echtes Schütteln des Handys, wo die WebView devicemotion liefert */
    var lastShake = 0;
    window.addEventListener("devicemotion", function (e) {
      var a = e.acceleration || e.accelerationIncludingGravity; if (!a || a.x == null) return;
      var mag = e.acceleration ? Math.hypot(a.x, a.y, a.z) : Math.abs(Math.hypot(a.x, a.y, a.z) - 9.81);
      if (mag > 14 && now() - lastShake > 0.6 && !cardOpen) { lastShake = now(); room.played = true; room.idle = 0; shakeGlobe(); }
    });
    function press(k) {
      if (r.done) return;
      play("key", -4); buzz(8);
      if (k === "<") { s.entry = s.entry.slice(0, -1); return; }
      if (k === "OK") {
        if (s.entry === CODE) solve();
        else {
          wrong(); s.entry = ""; var i = s.wrongs++ % 3;
          say(["Brr. Falsch, und kalt.", "Die Tür bleibt zu. Die Schneekugel wartet.", "Nichts. Der Schnee weiß mehr."][i], ["Brr. Wrong, and cold.", "The door stays shut. The snow globe is waiting.", "Nothing. The snow knows more."][i]);
        }
        return;
      }
      if (s.entry.length < 4) s.entry += k;
    }
    function solve() {
      play("unlock", -1); s.solving = true;
      say("Die Tür springt auf!", "The door springs open!");
      tween(s, "doorOpen", 1, 1, "sine");
      later(1.6, function () { r.finish(); });
    }
    r.process = function (dt) {
      var motion = Math.hypot(tilt.x - s.lastTilt[0], tilt.y - s.lastTilt[1]) / Math.max(dt, 0.001);
      s.lastTilt = [tilt.x, tilt.y];
      if (motion > 0.8) { s.stir = Math.max(s.stir, 0.6); s.settle = Math.max(0, s.settle - dt); }
      s.stir = Math.max(0, s.stir - dt * 0.45);
      if (s.shaken && s.stir < 0.05) {
        var before = s.settle;
        s.settle = Math.min(1, s.settle + dt * 0.35);
        if (before < 1 && s.settle >= 1) snowSettled();
      }
      var t = now(), lerp = Math.min(1, dt * 2), floorY = GR * 0.62;
      s.flakes.forEach(function (fl) {
        var sw = [Math.sin(fl.p[1] * 0.05 + t * 2.5) * 120 * s.stir, Math.cos(fl.p[0] * 0.05) * 120 * s.stir];
        var tx = sw[0] + tilt.x * 40, ty = sw[1] + 45 * (1 - s.stir) + 8;
        fl.v[0] += (tx - fl.v[0]) * lerp; fl.v[1] += (ty - fl.v[1]) * lerp;
        fl.p[0] += fl.v[0] * dt; fl.p[1] += fl.v[1] * dt;
        if (fl.p[1] > floorY) { fl.p[1] = floorY - Math.random() * 6; fl.v = [0, 0]; }
        var l = Math.hypot(fl.p[0], fl.p[1]), mx = GR * 0.9;
        if (l > mx) { fl.p[0] *= mx / l; fl.p[1] *= mx / l; fl.v[0] *= -0.3; fl.v[1] *= -0.3; }
      });
    };
    /* Spielhand: erst Schütteln zeigen, nach dem Sinken auf die Tasten */
    r.guide = function () {
      if (!s.shaken) return { kind: "shake", from: [GC[0], GC[1] + 20] };
      if (s.settle >= 1 && !s.entry.length) return { kind: "tap", from: [PAD[0] + 8 + 1 * 44 + 20, PAD[1] + 46 + 1 * 35 + 15] };
      return null;
    };
    r.hintStart = L("Lenas Schneekugel. Zieh sie schnell hin und her – oder schüttel dein Handy!", "Lena's snow globe. Drag it quickly back and forth – or shake your phone!");
  }
