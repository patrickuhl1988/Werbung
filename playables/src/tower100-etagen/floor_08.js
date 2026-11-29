  /* =====================================================================
     Etage 8 „Schräglage“ – scripts/floors/floor_08.gd
     Ein Holzlabyrinth: Ziehen am Brett (oder Kippen des Handys) lässt die Kugel ins Zielloch rollen. Danach
     klemmt das Kästchen: Die Dosenlibelle im Deckel will gut zwei Sekunden Ruhe – loslassen und stillhalten.
     Finger gewinnt: Solange ein Finger auf dem Brett liegt, zählt nur er, nicht die Geräteneigung.
     ===================================================================== */
  function floorMain(r) {
    var MAZE = [
      "#############",
      "#S  #       #",
      "### # ##### #",
      "#   #     # #",
      "# ####### # #",
      "#       # #K#",
      "####### # ###",
      "#     # #   #",
      "# ### # ### #",
      "# #T  #   # #",
      "# ##### # # #",
      "#   #   # # #",
      "### # ### # #",
      "#   #   #   #",
      "# ##### #####",
      "#          G#",
      "#############",
    ];
    var THIN = 10, WIDE = 44, ORIGIN = [103, 196], BALL_R = 12, LEVEL_C = [270, 136], HOLD_SECONDS = 2.4, ACCENT = "ffb547";
    var BOARD = [offset(MAZE[0].length), offset(MAZE.length)];
    var FRAME = [ORIGIN[0] - 18, ORIGIN[1] - 108, BOARD[0] + 36, BOARD[1] + 126];
    var s = { ballIn: false, pocket: false, ball: [0, 0], vel: [0, 0], dragTilt: [0, 0], dragging: false, falling: 0, fallTo: [0, 0],
      hold: 0, lid: 0, clack: 0, steady: [0, 0], sway: [0, 0], dev: [0, 0], nextIdle: 90, lastIdle: 0, toldLetGo: false };
    var walls = [];

    /* --- Raster wie im Spiel: abwechselnd dünne Wand- (10) und breite Gangzellen (44) --- */
    function offset(i) { return Math.floor(i / 2) * (THIN + WIDE) + (i % 2 === 1 ? THIN : 0); }
    function extent(i) { return i % 2 === 0 ? THIN : WIDE; }
    function cellCenter(row, col) { return [offset(col) + extent(col) / 2, offset(row) + extent(row) / 2]; }
    function find(ch) {
      for (var row = 0; row < MAZE.length; row++) { var c = MAZE[row].indexOf(ch); if (c >= 0) return [row, c]; }
      return [-1, -1];
    }
    function index(v) { var pair = Math.floor(v / (THIN + WIDE)), rest = v - pair * (THIN + WIDE); return pair * 2 + (rest < THIN ? 0 : 1); }
    function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
    function limit(v, m) { var l = Math.hypot(v[0], v[1]); return l > m ? [v[0] / l * m, v[1] / l * m] : [v[0], v[1]]; }
    function lerp2(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
    /* Breitensuche über das Raster (für die Spielhand); blockiert Wände und die angegebenen Zeichen */
    function mazePath(from, to, block) {
      var key = function (p) { return p[0] + "," + p[1]; }, prev = {}, queue = [from];
      prev[key(from)] = null;
      while (queue.length) {
        var p = queue.shift();
        if (p[0] === to[0] && p[1] === to[1]) {
          var path = [p];
          while (prev[key(p)]) { p = prev[key(p)]; path.unshift(p); }
          return path;
        }
        [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(function (d) {
          var n = [p[0] + d[0], p[1] + d[1]];
          if (n[0] < 0 || n[1] < 0 || n[0] >= MAZE.length || n[1] >= MAZE[0].length || key(n) in prev) return;
          if (block.indexOf(MAZE[n[0]][n[1]]) >= 0) return;
          prev[key(n)] = p; queue.push(n);
        });
      }
      return [];
    }

    for (var row = 0; row < MAZE.length; row++)
      for (var col = 0; col < MAZE[row].length; col++)
        if (MAZE[row][col] === "#") walls.push([offset(col), offset(row), extent(col), extent(row)]);
    resetBall();

    /* --- Aufbau (Reihenfolge wie build()) --- */
    r.paint(0, 0, W, H, drawRoom);
    var label = r.hot("label", 370, 108, 130, 56, drawLabel, "paper");
    label.onTap = function () {
      r.note("gift", "Eingebrannt im Labyrinth-Deckel: „Für Lena. Nicht schütteln, sanft kippen. – Papa“", "Burnt into the maze lid: \"For Lena. Don't shake, tilt gently. – Dad\"");
    };
    var lvl = r.hot("level", LEVEL_C[0] - 46, LEVEL_C[1] - 46, 92, 92, drawLevel, "glass");
    lvl.onTap = function () {
      if (s.ballIn) say("Die Libelle. Halte das Handy ganz ruhig.", "The spirit level. Hold the phone perfectly still.");
      else say("Eine Libelle im Deckel. Noch zeigt sie nichts an.", "A spirit level in the lid. It isn't doing anything yet.");
    };
    var board = r.hot("board", ORIGIN[0], ORIGIN[1], BOARD[0], BOARD[1], drawBoard, "");
    board.bounce = false;
    board.onTap = function () {
      if (!s.ballIn) { say("Kipp das Handy – oder zieh mit dem Finger am Brett.", "Tilt the phone – or drag the board with your finger."); material("wood"); }
      else if (s.lid <= 0) letGo();
    };
    board.onDragStart = function () { s.dragging = true; if (s.ballIn && s.lid <= 0) letGo(); };
    board.onDrag = function (rel, total) { s.dragTilt = limit([total[0] / 150, total[1] / 150], 1); };
    board.onDragEnd = function () { s.dragging = false; s.dragTilt = [0, 0]; };
    var kc = cellCenter(find("K")[0], find("K")[1]);
    var gold = r.goldenKey(ORIGIN[0] + kc[0] - 20, ORIGIN[1] + kc[1] - 20, 40, 40, function () { return s.pocket; });
    // Der Schlüssel liegt auf dem Brett: Ziehen auf ihm kippt trotzdem das Brett (Tippen nimmt ihn)
    gold.onDragStart = board.onDragStart; gold.onDrag = board.onDrag; gold.onDragEnd = board.onDragEnd;
    /* Leuchten über dem Zielloch beim Aufspringen (im Spiel unter dem Brett, hier sichtbar darüber) */
    r.paint(0, 0, W, H, function () {
      if (s.lid <= 0) return;
      var gc = cellCenter(find("G")[0], find("G")[1]);
      glow(ORIGIN[0] + gc[0], ORIGIN[1] + gc[1], 120 * s.lid, [1, 0.9, 0.5, Math.min(1, s.lid)]);
    });

    function letGo() {
      if (s.toldLetGo) return;
      s.toldLetGo = true;
      say("Lass das Brett los und halte ganz still, bis der Ring voll ist.", "Let go of the board and hold perfectly still until the ring is full.");
    }
    function resetBall() { var st = find("S"); s.ball = cellCenter(st[0], st[1]); s.vel = [0, 0]; s.falling = 0; }

    /* --- Neigung: Finger auf dem Brett gewinnt, sonst die Geräteneigung (wo vorhanden) --- */
    function touching() { return !!(down && down.h && (down.h.o === board || down.h.o === gold)); }
    function deviceRaw() {
      var x = tilt.x || 0, y = tilt.y || 0, a = 0;
      try { a = (screen.orientation && screen.orientation.angle) || window.orientation || 0; } catch (e) {}
      a = ((a % 360) + 360) % 360;
      if (a === 90) return limit([y, -x], 1);
      if (a === 180) return limit([-x, -y], 1);
      if (a === 270) return limit([-y, x], 1);
      return limit([x, y], 1);
    }
    function tiltNow() {
      if (touching() || s.dragging) return s.dragTilt;
      // kleine Totzone, damit eine locker gehaltene Hand die Kugel nicht wegrollen lässt
      var l = Math.hypot(s.dev[0], s.dev[1]);
      return l < 0.06 ? [0, 0] : [s.dev[0] * (l - 0.06) / l / 0.94, s.dev[1] * (l - 0.06) / l / 0.94];
    }

    r.process = function (dt) {
      s.clack = Math.max(0, s.clack - dt);
      var touch = touching();
      if (s.dragging && !touch) { s.dragging = false; s.dragTilt = [0, 0]; } // pointercancel ohne onDragEnd
      if (touch) r.idle = 0; // langes Ziehen ist Spielen: keine Spielhand, kein Hinweis-Puls mittendrin
      s.dev = lerp2(s.dev, deviceRaw(), Math.min(1, dt * 10));
      // Leben im Raum nach 90 s Ruhe: die Kugel ruckelt ein wenig
      if (r.idle < s.lastIdle) s.nextIdle = 90;
      s.lastIdle = r.idle;
      if (r.idle >= s.nextIdle) {
        s.nextIdle += 90;
        if (!s.ballIn && !r.done) { s.vel[0] += Math.random() * 120 - 60; s.vel[1] += Math.random() * 120 - 60; play("wood", -18); }
      }
      if (r.done) return;
      var left = Math.min(dt, 0.1);
      while (left > 1e-6) {
        var h = Math.min(left, 1 / 60); left -= h;
        if (!s.ballIn) stepBall(h, tiltNow());
        else if (s.lid <= 0) stepLevel(h, s.dev, touch);
      }
    };

    /* Kugel-Physik: Beschleunigung durch Neigung, Reibung, Wände als Rechtecke */
    function stepBall(delta, t) {
      if (s.falling > 0) {
        s.falling -= delta; s.ball = lerp2(s.ball, s.fallTo, Math.min(1, delta * 12));
        if (s.falling <= 0) resetBall();
        return;
      }
      s.vel[0] += t[0] * 950 * delta; s.vel[1] += t[1] * 950 * delta;
      var f = Math.pow(0.25, delta); s.vel[0] *= f; s.vel[1] *= f;
      s.vel = limit(s.vel, 460);
      var steps = Math.max(1, Math.ceil(Math.hypot(s.vel[0], s.vel[1]) * delta / 5));
      for (var i = 0; i < steps; i++) {
        s.ball[0] += s.vel[0] * delta / steps; s.ball[1] += s.vel[1] * delta / steps;
        for (var k = 0; k < walls.length; k++) collide(walls[k]);
      }
      var cr = index(s.ball[1]), cc = index(s.ball[0]);
      if (cr < 0 || cc < 0 || cr >= MAZE.length || cc >= MAZE[0].length) return;
      var ch = MAZE[cr][cc], cp = cellCenter(cr, cc);
      if (ch === "G") { if (dist(s.ball, cp) < 16) goalReached(); }
      else if (ch === "T") {
        if (dist(s.ball, cp) < 15) {
          s.falling = 0.7; s.fallTo = cp; s.vel = [0, 0];
          play("bounce", -2); buzz(40);
          var j = Math.floor(Math.random() * 3);
          say(["Plopp. Zurück zum Start.", "Und weg ist sie. Nochmal von vorn.", "Das Loch hat Hunger."][j], ["Plop. Back to the start.", "Gone. Start over.", "The hole was hungry."][j]);
        }
      } else if (ch === "K" && !s.pocket) {
        s.pocket = true; play("relay", -4);
        say("Klick – in der Sackgasse springt eine kleine Klappe auf.", "Click – a little hatch pops open in the dead end.");
      }
    }
    function collide(w) {
      var cx = clamp(s.ball[0], w[0], w[0] + w[2]), cy = clamp(s.ball[1], w[1], w[1] + w[3]);
      var dx = s.ball[0] - cx, dy = s.ball[1] - cy, l = Math.hypot(dx, dy);
      if (l * l >= BALL_R * BALL_R) return;
      var n = l > 0.01 ? [dx / l, dy / l] : [0, -1];
      s.ball = [cx + n[0] * BALL_R, cy + n[1] * BALL_R];
      var into = s.vel[0] * n[0] + s.vel[1] * n[1];
      if (into < 0) {
        s.vel[0] -= n[0] * into * 1.35; s.vel[1] -= n[1] * into * 1.35;
        if (-into > 90 && s.clack <= 0) { play("wood", -14 + Math.min(8, -into / 60)); s.clack = 0.08; }
      }
    }
    function goalReached() {
      var gp = find("G"); s.ball = cellCenter(gp[0], gp[1]); s.vel = [0, 0];
      s.ballIn = true;
      play("partial", 0); buzz(40);
      s.steady = s.dev.slice();
      r.note("goal", "Die Kugel ist im Ziel. Das Kästchen klemmt – die Libelle im Deckel leuchtet auf.", "The ball is in the goal. The box is stuck – the level in the lid lights up.", [ORIGIN[0] + s.ball[0], ORIGIN[1] + s.ball[1]]);
      say("Die Kugel ist drin! Jetzt ganz ruhig halten … die Libelle im Deckel leuchtet.", "The ball is in! Now hold perfectly still … the level in the lid lights up.");
    }
    /* Stillhalten: Libelle ruhig und keine Berührung des Bretts füllen den Ring. Ohne Sensor: loslassen = still */
    function stepLevel(delta, t, touch) {
      s.steady = lerp2(s.steady, t, Math.min(1, delta * 1.6));
      s.sway = [t[0] - s.steady[0], t[1] - s.steady[1]];
      var still = Math.hypot(s.sway[0], s.sway[1]) < 0.14 && !touch;
      // Finger bleibt nach dem Treffer auf dem Brett liegen: nach einer Sekunde freundlich ans Loslassen erinnern
      s.touchT = touch ? (s.touchT || 0) + delta : 0;
      if (s.touchT > 1) letGo();
      var before = s.hold;
      s.hold = clamp(s.hold + (still ? delta : -delta * 1.5), 0, HOLD_SECONDS);
      if (still && Math.floor(s.hold * 2) !== Math.floor(before * 2)) play("key", -10, 1 + s.hold * 0.2, false);
      if (s.hold >= HOLD_SECONDS) openBox();
    }
    function openBox() {
      if (s.lid > 0 || !s.ballIn) return;
      play("unlock", -1); buzz(40);
      s.lid = 0.001; tween(s, "lid", 1, 0.8, "backOut");
      say("Stillstand! Das Kästchen springt auf, darin der Türschlüssel.", "Perfectly still! The box pops open, the door key inside.");
      later(1.6, function () { r.finish(); });
    }

    /* --- Zeichnen --- */
    function drawRoom() {
      // Wand, Täfelung und Boden sind im gemalten Hintergrund; der Kasten bleibt gezeichnet
      backdrop();
      var f = FRAME;
      for (var i = 0; i < 5; i++) rounded(f[0] + 4 + i * 2, f[1] + 8 + i * 3, f[2], f[3], 16, [0, 0, 0, 0.09]);
      if (!prop("box", f[0], f[1], f[2], f[3])) {
        rounded(f[0], f[1], f[2], f[3], 14, "7a4c28");
        rounded(f[0] + 4, f[1] + 4, f[2] - 8, f[3] - 8, 11, "8a5a32");
        rounded(f[0] + 8, f[1] + 8, f[2] - 16, 80, 10, "a06c3e");
        line(f[0] + 16, f[1] + 11, f[0] + f[2] - 16, f[1] + 11, [1, 1, 1, 0.16], 2);
        [[f[0] + 10, f[1] + 10], [f[0] + f[2] - 10, f[1] + 10], [f[0] + f[2] - 10, f[1] + f[3] - 10], [f[0] + 10, f[1] + f[3] - 10]].forEach(function (c) {
          circle(c[0], c[1], 5, "c9a54a"); circle(c[0] - 1, c[1] - 1, 2, "f0dc98");
        });
      }
      // Eingebranntes Symbol: gekipptes Handy mit Bogenpfeil (Andeutung der Geste)
      var ic = [f[0] + 62, f[1] + 48];
      g.save(); g.translate(ic[0], ic[1]); g.rotate(-0.35);
      roundedBorder(-13, -22, 26, 44, 5, null, "5a3418", 3);
      g.restore();
      arc(ic[0], ic[1], 32, -2.4, -0.9, "5a3418", 3);
      poly([[ic[0] + 19, ic[1] - 29], [ic[0] + 27, ic[1] - 18], [ic[0] + 14, ic[1] - 18]], "5a3418");
    }
    function drawBoard(w, h) {
      if (!prop("board", 0, 0, w, h)) {
        rect(0, 0, w, h, "d8b07a");
        for (var i = 0; i < 12; i++) line(0, i * 38 + 8, w, i * 38 + 20, [0.5, 0.3, 0.1, 0.08], 4);
      }
      for (var row = 0; row < MAZE.length; row++) {
        for (var col = 0; col < MAZE[row].length; col++) {
          var ch = MAZE[row][col], p = cellCenter(row, col);
          if (ch === "S") {
            arc(p[0], p[1], 16, 0, TAU, "7a5230", 2);
            textC("S", p[0], p[1], 15, "7a5230");
          } else if (ch === "G") {
            if (!prop("goal", p[0] - 26, p[1] - 26, 52, 52)) {
              circle(p[0], p[1], 18, "b89a4a"); circle(p[0], p[1], 14, "1b120a"); arc(p[0], p[1], 14, Math.PI * 0.1, Math.PI * 0.9, [1, 1, 1, 0.12], 2);
              for (var k = 0; k < 8; k++) { var a = k * TAU / 8; line(p[0] + Math.cos(a) * 19, p[1] + Math.sin(a) * 19, p[0] + Math.cos(a) * 24, p[1] + Math.sin(a) * 24, "7a5230", 2); }
            }
          } else if (ch === "T") {
            if (!prop("hole", p[0] - 18, p[1] - 18, 36, 36)) {
              circle(p[0], p[1], 16, "2a1a0e"); circle(p[0], p[1], 13, "050302"); arc(p[0], p[1], 14, Math.PI * 0.1, Math.PI * 0.9, [1, 1, 1, 0.1], 2);
            }
          } else if (ch === "K") {
            if (!prop(s.pocket ? "pocket_open" : "pocket_closed", p[0] - 17, p[1] - 17, 34, 34)) {
              rect(p[0] - 16, p[1] - 16, 32, 32, s.pocket ? "3a2414" : "c09a64");
              rectLine(p[0] - 16, p[1] - 16, 32, 32, "7a5230", 2);
            }
          }
        }
      }
      // Wände: Schlagschatten, Körper, helle Oberkante (bleiben gezeichnet, damit sie zur Physik passen)
      walls.forEach(function (q) { rect(q[0] + 3, q[1] + 4, q[2], q[3], [0, 0, 0, 0.2]); });
      walls.forEach(function (q) {
        rect(q[0], q[1], q[2], q[3], "6e4424"); rect(q[0] + 1.5, q[1] + 1.5, q[2] - 3, q[3] - 3, "8a5c34");
        rect(q[0] + 1.5, q[1] + 1.5, q[2] - 3, 2.5, [1, 0.9, 0.7, 0.3]);
      });
      // Die Kugel: Glanzlicht wandert mit der Neigung
      var b = s.ball, kk = s.falling > 0 ? clamp(s.falling / 0.7, 0.2, 1) : 1, t = tiltNow();
      circle(b[0] + 3, b[1] + 4, BALL_R * kk, [0, 0, 0, 0.3]);
      var e = (BALL_R + 4) * kk;
      if (!prop("ball", b[0] - e, b[1] - e, e * 2, e * 2)) {
        circle(b[0], b[1], BALL_R * kk, "9aa4ad");
        circle(b[0], b[1], BALL_R * kk * 0.8, "c3ccd3");
      }
      circle(b[0] - 4 * kk - t[0] * 3, b[1] - 4 * kk - t[1] * 3, BALL_R * 0.32 * kk, [1, 1, 1, 0.9]);
    }
    function drawLevel(w, h) {
      var m = [w / 2, h / 2], active = s.ballIn && s.lid < 1;
      if (prop("level", 0, 0, w, h)) {
        if (!(active || s.lid > 0)) circle(m[0], m[1], 34, [0, 0, 0, 0.25]);
      } else {
        circle(m[0], m[1], 40, "5a3418"); circle(m[0], m[1], 34, active || s.lid > 0 ? "c9e6c8" : "8aa08a");
        arc(m[0], m[1], 10, 0, TAU, "2e4a2e", 2);
        line(m[0] - 30, m[1], m[0] + 30, m[1], [0.2, 0.3, 0.2, 0.4], 1);
        line(m[0], m[1] - 30, m[0], m[1] + 30, [0.2, 0.3, 0.2, 0.4], 1);
      }
      // Die Blase zeigt die Unruhe: Wer ruhig hält, sieht sie in die Mitte wandern
      var bub = m;
      if (!r.done) {
        var t = tiltNow(), off = limit(s.ballIn ? [s.sway[0] * 110, s.sway[1] * 110] : [t[0] * 24, t[1] * 24], 24);
        bub = [m[0] - off[0], m[1] - off[1]];
      }
      circle(bub[0], bub[1], 8, [1, 1, 1, 0.85]); circle(bub[0] - 2, bub[1] - 2, 3, "ffffff");
      // Fortschrittsring fürs Stillhalten
      if (s.hold > 0) arc(m[0], m[1], 43, -Math.PI / 2, -Math.PI / 2 + TAU * s.hold / HOLD_SECONDS, ACCENT, 5);
      if (active) glow(m[0], m[1], 46, [1, 0.9, 0.5, 0.25 + 0.15 * Math.sin(now() * 5)]);
    }
    function drawLabel(w, h) {
      if (!prop("label", 0, 0, w, h)) rounded(0, 0, w, h, 6, "c08a54");
      textC(L("Für Lena", "For Lena"), w / 2, h / 2 - 8, 16, "4a2810");
      textC(L("sanft kippen", "tilt gently"), w / 2, h / 2 + 13, 12, "4a2810");
    }

    /* Spielhand: am Brett in die Richtung ziehen, in die die Kugel als Nächstes rollen soll */
    r.guide = function () {
      if (s.ballIn || s.falling > 0) return null;
      var cell = [index(s.ball[1]), index(s.ball[0])], path = mazePath(cell, find("G"), "#T");
      if (path.length < 2) return null;
      var d = [path[1][1] - path[0][1], path[1][0] - path[0][0]];
      var from = [ORIGIN[0] + s.ball[0], ORIGIN[1] + s.ball[1]];
      var to = [clamp(from[0] + d[0] * 110, 24, W - 24), clamp(from[1] + d[1] * 110, 24, H - 24)];
      return { kind: "drag", from: from, to: to };
    };
    r.hintStart = L("Zieh am Brett, um es zu kippen – roll die Kugel ins Zielloch!", "Drag the board to tilt it – roll the ball into the goal hole!");
    if (/[?&]debug=1(&|$)/.test(location.search)) window.floor08 = { s: s, r: r, pocketPath: function () { return mazePath(find("S"), find("K"), "#T").map(function (p) { return cellCenter(p[0], p[1]); }); }, path: function () { return mazePath(find("S"), find("G"), "#T").map(function (p) { return cellCenter(p[0], p[1]); }); }, trap: function () { return mazePath(find("S"), find("T"), "#").map(function (p) { return cellCenter(p[0], p[1]); }); }, ORIGIN: ORIGIN };
  }
