  /* =====================================================================
     Etage 56 „Seerosen“ – scripts/floors/floor_56.gd
     Wischen über den Teich lässt alle Blätter gleichzeitig gleiten, bis Stein, Ufer oder ein anderes Blatt
     sie stoppt. Das Blatt mit Blüte und Frosch muss an den Steg oben rechts. Kürzeste Lösung: 9 Züge.
     ===================================================================== */
  function floorMain(r) {
    var GW = 5, GH = 6, CELL = 76, POND = [80, 156, 380, 456], SIGN = [10, 10, 214, 128], RAKE = [6, 300, 66, 240], GATE = [398, 8, 130, 98];
    var STONES = [[1, 3], [1, 4], [2, 2], [3, 3], [4, 2]], START = [[0, 5], [0, 1], [1, 0], [3, 4]], TARGET = [4, 0], KEY_CELL = [1, 0];
    var DIRS = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] };
    var s = { pads: START.map(function (p) { return p.slice(); }), opened: false, frogHop: 0, moves: 0 };
    function center(p) { return [POND[0] + (p[0] + 0.5) * CELL, POND[1] + (p[1] + 0.5) * CELL]; }
    var drawPos = s.pads.map(center);
    function same(a, b) { return a[0] === b[0] && a[1] === b[1]; }
    function inList(p, list) { return list.some(function (q) { return same(p, q); }); }
    /* Alle Blätter gleiten in eine Richtung, das vorderste zuerst (slide_all) */
    function slideAll(list, d) {
      var out = list.map(function (p) { return p.slice(); });
      var order = out.map(function (_, i) { return i; }).sort(function (a, b) { return (out[b][0] * d[0] + out[b][1] * d[1]) - (out[a][0] * d[0] + out[a][1] * d[1]); });
      order.forEach(function (i) {
        var p = out[i];
        for (;;) {
          var n = [p[0] + d[0], p[1] + d[1]];
          if (n[0] < 0 || n[1] < 0 || n[0] >= GW || n[1] >= GH || inList(n, STONES) || inList(n, out)) break;
          p = n; out[i] = p;
        }
      });
      return out;
    }
    function key(list) { return list[0].join() + "|" + list.slice(1).map(function (p) { return p.join(); }).sort().join(";"); }
    /* Nächster Zug zur Lösung (Breitensuche) – für die Spielhand, wenn jemand festhängt */
    function nextMove(from) {
      var seen = {}, q = [[from, null]]; seen[key(from)] = true;
      while (q.length) {
        var cur = q.shift();
        if (same(cur[0][0], TARGET)) return cur[1];
        for (var k in DIRS) {
          var n = slideAll(cur[0], DIRS[k]), kk = key(n);
          if (!seen[kk]) { seen[kk] = true; q.push([n, cur[1] || k]); }
        }
      }
      return null;
    }

    r.paint(0, 0, W, H, function () {
      backdrop();
      var jx = POND[0] + TARGET[0] * CELL;
      for (var k = 0; k < 5; k++) rect(jx + 4, 96 + k * 12, CELL - 8, 9, "a07a4a");
      rect(jx + 6, 90, 5, 70, "6a4a2a"); rect(jx + CELL - 11, 90, 5, 70, "6a4a2a");
    });
    var pond = r.hot("pond", POND[0], POND[1], POND[2], POND[3], function (w, h) {
      var t = now();
      rounded(0, 0, w, h, 26, "2e5a5e");
      rounded(6, 6, w - 12, h - 12, 22, "356a6c");
      for (var i = 0; i < 12; i++) arc(((i * 83 + t * 8) % w), (i * 59) % h, 10 + 6 * Math.sin(t + i), 0.2, Math.PI - 0.2, [1, 1, 1, 0.08], 1.5);
      for (var x = 1; x < GW; x++) line(x * CELL, 10, x * CELL, h - 10, [1, 1, 1, 0.05], 1);
      for (var y = 1; y < GH; y++) line(10, y * CELL, w - 10, y * CELL, [1, 1, 1, 0.05], 1);
      STONES.forEach(function (st) {
        var m = [(st[0] + 0.5) * CELL, (st[1] + 0.5) * CELL];
        ell(m[0] + 3, m[1] + 5, 32, 26, [0, 0, 0, 0.25]); ell(m[0], m[1], 32, 26, "8a857a"); ell(m[0] - 8, m[1] - 8, 14, 9, [1, 1, 1, 0.15]);
      });
      var tm = [(TARGET[0] + 0.5) * CELL, (TARGET[1] + 0.5) * CELL];
      arc(tm[0], tm[1], 32, 0, TAU, [1, 0.95, 0.7, 0.35 + 0.15 * Math.sin(t * 2)], 2);
    }, "");
    pond.bounce = false;
    pond.onTap = function () { play("blub", -8); say("Das Wasser schwappt. Wisch über den Teich!", "The water sloshes. Swipe across the pond!"); };
    pond.onDragEnd = function (total) {
      if (Math.hypot(total[0], total[1]) < 30) return;
      if (Math.abs(total[0]) > Math.abs(total[1])) slide(total[0] > 0 ? "R" : "L");
      else slide(total[1] > 0 ? "D" : "U");
    };
    var kc = center(KEY_CELL);
    r.goldenKey(kc[0] - 26, kc[1] - 20, 52, 40, function () { return !inList(KEY_CELL, s.pads); });
    var sign = r.hot("sign", SIGN[0], SIGN[1], SIGN[2], SIGN[3], function (w, h) {
      var t = now();
      rect(w / 2 - 5, h - 20, 10, 20, "6a4a2a");
      rounded(0, 0, w, h - 18, 8, "b08a5a"); rounded(6, 6, w - 12, h - 30, 6, "c8a06a");
      text(L("Lenas Steg.", "Lena's jetty."), 14, 30, 17, "3a2a1a", 0, 900);
      text(L("Nicht reinfallen!", "Don't fall in!"), 14, 52, 15, "3a2a1a");
      text(L("– Mama", "– Mum"), 14, 74, 13, "5a3a2a");
      g.save(); g.translate(w - 46, 52); g.rotate(0.35 * Math.sin(t * 1.5));
      rounded(-12, -22, 24, 44, 4, "2a2e34"); rect(-9, -18, 18, 34, "5a8aa8");
      g.restore();
      for (var k = 0; k < 2; k++) { var pts = []; for (var j = 0; j < 9; j++) pts.push([w - 76 + j * 7, 84 + k * 8 + Math.sin(j + t * 3) * 2]); polyline(pts, "2a5a7a", 2); }
    }, "wood");
    sign.onTap = function () {
      r.note("sign", "Schild am Teich: „Lenas Steg. Nicht reinfallen! – Mama“. Darunter ein Handy, schräg gehalten, und schwappende Wellen.", "Sign by the pond: \"Lena's jetty. Don't fall in! – Mum\". Below it a phone, held at a tilt, and sloshing waves.", [SIGN[0] + SIGN[2] / 2, SIGN[1] + SIGN[3] / 2]);
    };
    var rake = r.hot("rake", RAKE[0], RAKE[1], RAKE[2], RAKE[3], function (w, h) {
      line(w / 2, 10, w / 2, h - 40, "c8a86a", 6);
      for (var k = 0; k < 3; k++) line(w / 2 - 3, 40 + k * 60, w / 2 + 3, 40 + k * 60, "8a6a3a", 2);
      rect(6, h - 44, w - 12, 8, "8a6a3a");
      for (k = 0; k < 6; k++) line(10 + k * 9, h - 36, 10 + k * 9, h - 18, "8a6a3a", 3);
    }, "wood");
    rake.onTap = reset;
    var gate = r.hot("gate", GATE[0], GATE[1], GATE[2], GATE[3], function (w, h) {
      var open = r.done || s.opened ? s.frogHop : 0;
      rect(0, 0, w, h, "2a3a2a");
      if (open > 0) glow(w / 2, h / 2, w, [1, 0.92, 0.7, open]);
      var gw = w * (1 - 0.8 * open);
      for (var k = 0; k < 6; k++) rect(6 + k * (gw - 12) / 6, 10, (gw - 12) / 6 - 4, h - 12, "b89a6a");
      rect(4, 22, gw - 8, 8, "8a6a3a"); rect(4, h - 30, gw - 8, 8, "8a6a3a");
    }, "wood");
    gate.onTap = function () {
      if (r.done) { say("Das Gartentor steht offen.", "The garden gate is open."); return; }
      shake(gate, 4); say("Das Tor geht nur vom Steg aus auf. Der Frosch weiß das.", "The gate only opens from the jetty. The frog knows that.");
    };
    r.paint(0, 0, W, H, function () {
      var t = now();
      for (var i = drawPos.length - 1; i >= 0; i--) {
        var m = [drawPos[i][0], drawPos[i][1] + Math.sin(t * 1.3 + i) * 1.5];
        ell(m[0] + 3, m[1] + 5, 34, 30, [0, 0, 0, 0.18]);
        drawPad(m, 34, i * 1.7 + Math.sin(t * 0.5 + i) * 0.05, i > 0 ? [0x5e, 0x9e, 0x44] : [0x6a, 0xa8, 0x4a]);
        if (i === 0) { drawLily([m[0] + 12, m[1] + 8], 34); if (s.frogHop <= 0) drawFrog([m[0] - 10, m[1] - 6], 28); }
      }
      if (s.frogHop > 0) {
        var from = center(TARGET), to = [from[0], 112], k = s.frogHop;
        drawFrog([from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k - Math.sin(k * Math.PI) * 40], 28);
      }
      // Zugzähler (wie viele Züge, Bestwert 9)
      if (s.moves) { rounded(POND[0] + POND[2] - 118, POND[1] + POND[3] + 10, 118, 30, 10, [0, 0, 0, 0.45]); textC(L("Züge: ", "Moves: ") + s.moves, POND[0] + POND[2] - 59, POND[1] + POND[3] + 25, 15, "f5ebdd", 800); }
    });

    function ell(x, y, rx, ry, c) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); fill(c); g.fill(); }
    function hex(c, k) { return "rgb(" + c.map(function (v) { return Math.round(v * k); }).join(",") + ")"; }
    function drawPad(m, rr, rot, col) {
      var pts = [m];
      for (var k = 0; k < 25; k++) { var a = rot + 0.35 + k * (TAU - 0.7) / 24; pts.push([m[0] + Math.cos(a) * rr, m[1] + Math.sin(a) * rr]); }
      g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); g.fillStyle = hex(col, 1); g.fill();
      g.strokeStyle = hex(col, 0.8); g.lineWidth = 1.5;
      for (k = 0; k < 5; k++) { var b = rot + 0.9 + k * 1.1; g.beginPath(); g.moveTo(m[0], m[1]); g.lineTo(m[0] + Math.cos(b) * rr * 0.85, m[1] + Math.sin(b) * rr * 0.85); g.stroke(); }
      g.beginPath(); g.arc(m[0], m[1], rr, rot + 0.35, rot + TAU - 0.35); g.strokeStyle = hex(col, 0.7); g.lineWidth = 2; g.stroke();
    }
    function drawLily(m, sz) {
      for (var k = 0; k < 8; k++) { var a = k * TAU / 8; g.save(); g.translate(m[0] + Math.cos(a) * sz * 0.35, m[1] + Math.sin(a) * sz * 0.35); g.rotate(a); ell(0, 0, sz * 0.32, sz * 0.14, "f4c8d8"); g.restore(); }
      for (k = 0; k < 6; k++) { var b = k * TAU / 6 + 0.3; g.save(); g.translate(m[0] + Math.cos(b) * sz * 0.2, m[1] + Math.sin(b) * sz * 0.2); g.rotate(b); ell(0, 0, sz * 0.22, sz * 0.1, "fbe4ec"); g.restore(); }
      circle(m[0], m[1], sz * 0.12, "f2c040");
    }
    function drawFrog(m, sz) {
      ell(m[0], m[1], sz * 0.5, sz * 0.38, "4a9a3a");
      [-1, 1].forEach(function (k) {
        circle(m[0] + k * sz * 0.24, m[1] - sz * 0.32, sz * 0.16, "4a9a3a");
        circle(m[0] + k * sz * 0.24, m[1] - sz * 0.34, sz * 0.09, "f4f4e8");
        circle(m[0] + k * sz * 0.24, m[1] - sz * 0.34, sz * 0.045, "1a1a1a");
      });
      arc(m[0], m[1] - sz * 0.02, sz * 0.22, 0.3, Math.PI - 0.3, "2a5a22", 2);
    }

    function slide(dir) {
      if (r.done || s.opened) return;
      var after = slideAll(s.pads, DIRS[dir]);
      if (key(after) === key(s.pads) && same(after[0], s.pads[0])) { play("blub", -10, 0.8); return; }
      s.pads = after; s.moves++;
      play("blub", -4, 0.9 + Math.random() * 0.2); buzz(10);
      if (same(s.pads[0], TARGET)) solve();
    }
    function reset() {
      if (r.done || s.opened) return;
      s.pads = START.map(function (p) { return p.slice(); }); s.moves = 0;
      play("wood", 0); play("blub", -4);
      say("Mit dem Rechen schiebst du alle Blätter zurück an ihren Platz.", "With the rake you push all pads back to their places.");
    }
    function solve() {
      s.opened = true;
      play("partial", -2); play("unlock", -3);
      say("Das Blütenblatt legt am Steg an. Der Frosch hüpft hinüber, und das Gartentor schwingt auf.", "The blossom pad docks at the jetty. The frog hops across, and the garden gate swings open.");
      later(0.4, function () { tween(s, "frogHop", 1, 0.8, "sine"); play("bounce", -6); });
      later(1.8, function () { r.finish(); });
    }
    r.process = function (dt) {
      for (var i = 0; i < drawPos.length; i++) {
        var c = center(s.pads[i]), k = Math.min(1, dt * 7);
        drawPos[i] = [drawPos[i][0] + (c[0] - drawPos[i][0]) * k, drawPos[i][1] + (c[1] - drawPos[i][1]) * k];
      }
    };
    /* Spielhand: zuerst ein Wisch nach links; hängt jemand fest, zeigt sie den nächsten richtigen Zug */
    var guideMemo = { k: null, d: null };
    r.guide = function () {
      if (s.opened) return null;
      var k = key(s.pads);
      if (guideMemo.k !== k) guideMemo = { k: k, d: nextMove(s.pads) };
      var d = guideMemo.d; if (!d) return null;
      var c = [POND[0] + POND[2] / 2, POND[1] + POND[3] / 2], v = DIRS[d];
      return { kind: "drag", from: [c[0] - v[0] * 110, c[1] - v[1] * 140], to: [c[0] + v[0] * 110, c[1] + v[1] * 140] };
    };
    r.hintStart = L("Bring den Frosch auf seinem Blütenblatt an den Steg oben rechts. Wisch über den Teich!", "Get the frog on its blossom pad to the jetty at the top right. Swipe across the pond!");
  }
