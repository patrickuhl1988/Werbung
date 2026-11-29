  /* =====================================================================
     Etage 1 „Gesperrt“ (Fassung 2) – scripts/floors/floor_01.gd
     Ein fremdes Handy summt und wacht auf. Die PIN ist Lenas Geburtstag (3. Juni), geschrieben wie das
     Datum auf dem Sperrbildschirm: deutsch „21.10.“ → 0306, englisch „10/21“ → 0603.
     ===================================================================== */
  function floorMain(r) {
    var PHONE = [110, 26, 320, 638], SCREEN = [12, 16, 296, 606], PHOTO_SIZE = [296, 606], PHOTO_ZOOM = [15, 145, 281, 321];
    var KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "<"], SMUDGED = ["0", "3", "6"];
    var pin = lang === "de" ? "0306" : "0603", dateText = lang === "de" ? "Mittwoch, 21.10." : "Wednesday, 10/21";
    var s = { entry: "", fails: 0, wait: 0, torch: false, expanded: false, awake: 0, isAwake: false, noticeIn: 0, shakeDots: 0, streak: [], streakFade: 0, home: 0, pad: null };
    var padItems = [];

    r.paint(0, 0, W, H, function () {
      backdrop();
      // Tisch, Tasse, Zettel und Stift sind gemalt; der Text auf dem Zettel bleibt übersetzbar.
      g.save(); g.translate(470, 160); g.rotate(0.2); text(L("Für A.", "For A."), -30, -18, 15, [0.2, 0.2, 0.3]); g.restore();
      if (s.torch) glow(270, 330, 330, [1, 0.95, 0.8, 0.75]);
      rect(0, 0, W, H, [0, 0, 0, 0.6 * (s.torch ? 0 : 1)]);
    });
    r.goldenKey(452, 560, 64, 64, function () { return s.torch || r.done; });
    var phone = r.paint(PHONE[0], PHONE[1], PHONE[2], PHONE[3], function (w, h) {
      if (!prop("phone", 0, 0, w, h)) {
        for (var i = 0; i < 4; i++) rounded(4 + i * 2, 8 + i * 3, w, h, 40, [0, 0, 0, 0.14]);
        rounded(0, 0, w, h, 40, "15161a");
        roundedBorder(3, 3, w - 6, h - 6, 37, null, "3a3d45", 2);
      }
      if (s.torch) circle(60, 6, 6, [1, 1, 0.9]);
    });
    phone.dx = 0;
    var screen = r.hot("screen", SCREEN[0], SCREEN[1], SCREEN[2], SCREEN[3], drawScreen, "", phone);
    screen.bounce = false;
    screen.onTap = function (lx, ly) {
      if (!s.isAwake) { wakeUp(); return; }
      if (r.done || s.pad) return;
      if (ly >= SCREEN[3] - 110) openPad();
      else if (ly > 270) openPhoto();
      else { material("glass"); say("07:42. Zum Entsperren unten antippen oder nach oben wischen.", "07:42. Tap the bottom or swipe up to unlock."); }
    };
    screen.onDrag = function (rel, total, lx, ly) {
      if (!s.isAwake) return;
      s.streak.push([lx, ly]); s.streakFade = 1;
      if (total[1] < -70 && !r.done && !s.pad) openPad();
    };
    var notice = r.hot("notification", SCREEN[0] + 14, SCREEN[1] + 170, SCREEN[2] - 28, 86, drawNotification, "glass", phone);
    notice.onTap = readMessage; notice.onLong = readMessage;
    var light = r.hot("torch", SCREEN[0] + 24, SCREEN[1] + SCREEN[3] - 92, 64, 64, function (w, h) { roundButton(w, h, "torch"); }, "plastic", phone);
    light.onTap = toggleTorch;
    var cam = r.hot("camera", SCREEN[0] + SCREEN[2] - 88, SCREEN[1] + SCREEN[3] - 92, 64, 64, function (w, h) { roundButton(w, h, "camera"); }, "plastic", phone);
    cam.onTap = function () { say("Die Kamera braucht das Handy entsperrt.", "The camera needs the phone unlocked."); };
    var lockHots = [notice, light, cam];
    lockHots.forEach(function (h) { h.hidden = true; });

    /* Der Haken der ersten Etage: Das Handy summt zweimal, dann leuchtet der Bildschirm auf. */
    later(0.8, buzzPhone); later(1.7, buzzPhone); later(2.3, wakeUp);
    function buzzPhone() {
      if (s.isAwake) return;
      buzz(180); play("hum", -5, 1.7, false);
      seq(phone, "dx", [[3, 0.035], [-3, 0.035], [3, 0.035], [-3, 0.035], [3, 0.035], [-3, 0.035], [3, 0.035], [-3, 0.035], [0, 0.035]]);
    }
    function wakeUp() {
      if (s.isAwake) return;
      s.isAwake = true; phone.dx = 0;
      lockHots.forEach(function (h) { h.hidden = r.done; });
      play("glass", -8); buzz(20);
      tween(s, "awake", 1, 0.35);
      later(0.3, function () { tween(s, "noticeIn", 1, 0.45, "backOut"); });
      say("Ein fremdes Handy. Jemand hat gerade geschrieben.", "A stranger's phone. Someone has just sent a message.");
    }
    function readMessage() {
      wakeUp();
      if (!s.expanded) play("paper", -8);
      s.expanded = true;
      r.note("lena", "Lena: „Neuer Code ist mein Geburtstag, damit du ihn nie vergisst“", "Lena: \"New code is my birthday, so you never forget it\"", [PHONE[0] + SCREEN[0] + 150, PHONE[1] + SCREEN[1] + 210]);
    }
    function toggleTorch() {
      wakeUp();
      s.torch = !s.torch; play("switch", -6);
      if (s.torch) say("Die Taschenlampe leuchtet hinter dem Handy auf den Tisch.", "The torch lights up the desk behind the phone.");
    }
    function openPhoto() {
      wakeUp();
      r.openDetail(function (w, h) {
        g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip();
        drawPhoto([0, 0, w, h], PHOTO_ZOOM, true);
        g.restore();
        rectLine(5, 5, w - 10, h - 10, "f3ead6", 10);
      });
      r.note("photo", "Hintergrundfoto: Torte mit den Kerzen 1 und 9. Am Kalender ist der 3. Juni (Monat 06) rot eingekreist: „Lena!“", "Wallpaper: a cake with the candles 1 and 9. On the calendar, 3 June (month 06) is circled in red: \"Lena!\"");
    }

    /* --- PIN-Feld --- */
    function openPad() {
      wakeUp();
      if (s.pad || r.done) return;
      s.entry = ""; play("glass", -8);
      var pad = r.paint(SCREEN[0], SCREEN[1], SCREEN[2], SCREEN[3], drawPad, phone);
      pad.alpha = 0; tween(pad, "alpha", 1, 0.2);
      s.pad = pad; padItems = [pad];
      KEYS.forEach(function (k, i) {
        if (k === "") return;
        var key = r.hot("key_" + k, 38 + (i % 3) * 78, 238 + Math.floor(i / 3) * 82, 66, 66, function (w, h, o) { g.globalAlpha = pad.alpha; drawKey(w, h, k, o); }, "", pad);
        key.onTap = function () { press(k); };
        padItems.push(key);
      });
      var cancel = r.hot("cancel", SCREEN[2] / 2 - 70, SCREEN[3] - 64, 140, 44, function (w, h) { g.globalAlpha = pad.alpha; textC(L("Abbrechen", "Cancel"), w / 2, h / 2, 18, "f5ebdd"); }, "", pad);
      cancel.onTap = closePad;
      padItems.push(cancel);
      lockHots.forEach(function (h) { h.hidden = true; });
    }
    function closePad() {
      r.layers = r.layers.filter(function (o) { return padItems.indexOf(o) < 0; });
      padItems = []; s.pad = null;
      lockHots.forEach(function (h) { h.hidden = r.done; });
    }
    function press(k) {
      if (r.done || s.wait > 0) return;
      play("key", -4); buzz(10);
      if (k === "<") { s.entry = s.entry.slice(0, -1); return; }
      s.entry += k;
      if (s.entry.length === 4) check();
    }
    function check() {
      var code = s.entry; s.entry = "";
      if (code === pin) { unlock(); return; }
      s.shakeDots = 0.4;
      if (code === pin.slice(2) + pin.slice(0, 2)) {
        play("partial", -3);
        say("Fast! Die Ziffern stimmen, nur Tag und Monat sind vertauscht. Schau, wie das Handy das Datum schreibt.", "Close! Right digits, but day and month are swapped. Look how the phone writes the date.");
        return;
      }
      wrong(); s.fails++;
      if (s.fails >= 5) { s.fails = 0; s.wait = 10; say("Bitte 10 s warten. Das Handy ist geduldiger als du.", "Please wait 10 s. The phone is more patient than you."); }
      else say("Falsche PIN · " + (5 - s.fails) + " Versuche übrig", "Wrong PIN · " + (5 - s.fails) + " attempts left");
    }
    function unlock() {
      play("unlock", -2); buzz(30);
      closePad();
      lockHots.forEach(function (h) { h.hidden = true; });
      tween(s, "home", 1, 0.4);
      r.note("welcome", "Unbekannt: „Willkommen im Turm. 100 Etagen. Du hast Zeit.“", "Unknown: \"Welcome to the tower. 100 floors. You have time.\"");
      later(2.2, function () {
        r.give("phone", [PHONE[0] + PHONE[2] / 2, PHONE[1] + PHONE[3] / 2]);
        say("Das Handy kommt mit. Die Tür zum Treppenhaus ist offen.", "The phone comes along. The door to the stairwell is open.");
        later(0.8, function () { r.finish(); });
      });
    }
    r.process = function (dt) {
      s.wait = Math.max(0, s.wait - dt);
      s.shakeDots = Math.max(0, s.shakeDots - dt);
      s.streakFade = Math.max(0, s.streakFade - dt * 1.5);
      if (s.streakFade <= 0) s.streak = [];
      notice.alpha = s.noticeIn; light.alpha = s.awake; cam.alpha = s.awake;
      notice.y = SCREEN[1] + 170 - (1 - s.noticeIn) * 36;
      if (s.pad && tiltAmount() > 0.45) r.note("smudge", "Im Streiflicht: Fettspuren auf den Tasten 0, 3 und 6.", "In the glancing light: grease smudges on keys 0, 3 and 6.");
    };

    /* --- Zeichnen --- */
    function drawScreen(w, h) {
      var t = now();
      g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip();
      drawPhoto([0, 0, w, h], [0, 0, PHOTO_SIZE[0], PHOTO_SIZE[1]], false);
      rect(0, 0, w, h, [0, 0, 0, 0.25]);
      // Oben abdunkeln, damit Uhrzeit und Datum auf jedem Foto lesbar bleiben
      for (var i = 0; i < 10; i++) rect(0, i * 18, w, 18, [0, 0, 0, 0.3 * (1 - i / 10)]);
      textC("07:42", w / 2, 82, 64, "ffffff");
      textC(dateText, w / 2, 136, 20, [1, 1, 1, 0.9]);
      if (s.home > 0) {
        var a = s.home;
        rect(0, 0, w, h, [0.06, 0.08, 0.1, a * 0.92]);
        textC(L("Nachrichten", "Messages"), w / 2, 190, 20, [1, 1, 1, a]);
        rounded(18, 220, w - 36, 110, 18, [0.2, 0.25, 0.3, a]);
        text(L("Unbekannt", "Unknown"), 34, 248, 15, [0.72, 0.76, 0.81, a]);
        text(L("Willkommen im Turm.", "Welcome to the tower."), 34, 276, 18, [1, 1, 1, a]);
        text(L("100 Etagen. Du hast Zeit.", "100 floors. You have time."), 34, 304, 18, [1, 1, 1, a]);
      } else {
        // Unterer Rand: antippen oder wischen öffnet das PIN-Feld
        var by = h - 56 + Math.sin(t * 3) * 3;
        polyline([[w / 2 - 12, by + 6], [w / 2, by - 6], [w / 2 + 12, by + 6]], [1, 1, 1, 0.85], 3);
        textC(L("Entsperren", "Unlock"), w / 2, h - 30, 15, [1, 1, 1, 0.85]);
        rounded(w / 2 - 46, h - 14, 92, 5, 3, [1, 1, 1, 0.6]);
      }
      if (s.streak.length > 1) polyline(s.streak, [1, 1, 1, 0.25 * s.streakFade], 18);
      // Schlafendes Handy: schwarzer Bildschirm mit schwacher Spiegelung
      if (s.awake < 1) {
        rect(0, 0, w, h, [0.02, 0.02, 0.03, 1 - s.awake]);
        poly([[w * 0.55, 0], [w, 0], [w, h * 0.3], [w * 0.25, h], [w * 0.05, h]], [1, 1, 1, 0.035 * (1 - s.awake)]);
      }
      g.restore();
    }
    /* Ausschnitt src des Hintergrundfotos (Fotopixel 296 × 606) in das Rechteck rr; Kalender und Torte legt das Spiel darüber */
    function drawPhoto(rr, src, sharp) {
      var sc = [rr[2] / src[2], rr[3] / src[3]], k = sc[0];
      function to(x, y) { return [rr[0] + (x - src[0]) * sc[0], rr[1] + (y - src[1]) * sc[1]]; }
      function box(x, y, w, h) { var p = to(x, y); return [p[0], p[1], w * sc[0], h * sc[1]]; }
      var tex = PROPS[level] && PROPS[level].wallpaper;
      if (tex && tex.complete && tex.naturalWidth) {
        var f = [tex.naturalWidth / PHOTO_SIZE[0], tex.naturalHeight / PHOTO_SIZE[1]];
        g.drawImage(tex, src[0] * f[0], src[1] * f[1], src[2] * f[0], src[3] * f[1], rr[0], rr[1], rr[2], rr[3]);
      } else {
        rect(rr[0], rr[1], rr[2], rr[3], "d9b98c");
        var tb = box(0, 424, 296, 182); rect(tb[0], tb[1], tb[2], tb[3], "8a5a3a");
      }
      // Kalender an der Wand
      var cal = box(183.5, 163.6, 94.7, 121.2);
      if (!prop("calendar", cal[0], cal[1], cal[2], cal[3])) {
        rect(cal[0] + 3 * k, cal[1] + 4 * k, cal[2], cal[3], [0, 0, 0, 0.18]);
        rect(cal[0], cal[1], cal[2], cal[3], "fbf7ee"); rect(cal[0], cal[1], cal[2], cal[3] * 0.22, "b33a3a");
      }
      if (sharp) {
        textC(L("06 · JUNI", "06 · JUNE"), cal[0] + cal[2] / 2, cal[1] + cal[3] * 0.12, Math.floor(14 * k), "ffffff");
        for (var d = 0; d < 30; d++) {
          var cx = cal[0] + 8 * k + (d % 7) * cal[2] / 7.6, cy = cal[1] + cal[3] * 0.34 + Math.floor(d / 7) * cal[3] * 0.15;
          text(String(d + 1), cx, cy + 10 * k, Math.floor(9 * k), "444444");
          if (d === 2) arc(cx + 4 * k, cy + 6 * k, 9 * k, 0, TAU, "e02020", 2.5 * k);
        }
        // In derselben roten Tinte, im freien Rest der letzten Zeile
        text("Lena!", cal[0] + cal[2] * 0.42, cal[1] + cal[3] * 0.94 + 10 * k, Math.floor(13 * k), "e02020");
        line(cal[0] + cal[2] * 0.42, cal[1] + cal[3] * 0.94 + 13 * k, cal[0] + cal[2] * 0.82, cal[1] + cal[3] * 0.94 + 12 * k, "e02020", 1.5 * k);
      } else circle(cal[0] + cal[2] * 0.32, cal[1] + cal[3] * 0.45, 4 * k, "e02020");
      // Torte mit den Zahlenkerzen 1 und 9
      var cake = box(82.9, 387.8, 118.4, 60.6);
      if (!prop("cake", cake[0], cake[1], cake[2], cake[3])) {
        rect(cake[0], cake[1], cake[2], cake[3], "f5e1e9"); rect(cake[0], cake[1], cake[2], cake[3] * 0.3, "e98fb0");
      }
      for (var j = 0; j < 2; j++) {
        var mx = cake[0] + cake[2] * (0.35 + j * 0.3), my = cake[1] - 3 * k, ch = ["1", "9"][j], fs = Math.floor(27 * k);
        [[-1.5, 0], [1.5, 0], [0, -1.5], [0, 1.5]].forEach(function (o) { textC(ch, mx + o[0] * k, my + o[1] * k, fs, "1d4f7a", 900); });
        textC(ch, mx, my, fs, "6cc0f5", 900);
        var fy = my - 19 * k;
        line(mx, my - 13 * k, mx, fy + 3 * k, "3a2a1a", 1.5 * k);
        glow(mx, fy, 13 * k, [1, 0.85, 0.4, 0.8], 4);
        circle(mx, fy, 3.6 * k, "ffcc33"); circle(mx, fy + 1.2 * k, 1.8 * k, "fff3c0");
      }
    }
    function drawNotification(w, h) {
      var nh = 86 + (s.expanded ? 62 : 0);
      rounded(2, 4, w, nh, 18, [0, 0, 0, 0.18]);
      rounded(0, 0, w, nh, 18, [0.95, 0.95, 0.97, 0.92]);
      circle(30, 30, 16, "3fbf6f"); textC("L", 30, 30, 18, "ffffff");
      text(L("Lena · vor 2 Min.", "Lena · 2 min ago"), 56, 26, 14, "555555");
      if (s.expanded) {
        text(L("Neuer Code ist mein Geburtstag,", "New code is my birthday,"), 16, 62, 15, "111111");
        text(L("damit du ihn nie vergisst", "so you never forget it"), 16, 85, 15, "111111");
        line(16, 104, w - 16, 104, [0, 0, 0, 0.08], 1);
        text(L("Zum Antworten entsperren", "Unlock to reply"), 16, 128, 13, "777777");
      } else {
        text(L("Neuer Code ist mein Geburt…", "New code is my birth…"), 16, 62, 16, "111111", w - 24);
        // Pfeil nach unten: Die Nachricht lässt sich aufklappen.
        var m = [w - 26, 28 + Math.sin(now() * 1000 / 300) * 1.5];
        circle(m[0], m[1], 13, [0, 0, 0, 0.08]);
        polyline([[m[0] - 6, m[1] - 3], [m[0], m[1] + 4], [m[0] + 6, m[1] - 3]], "555555", 2.5);
      }
    }
    function roundButton(w, h, kind) {
      var on = kind === "torch" && s.torch, m = [w / 2, h / 2], col = on ? "222222" : "ffffff";
      circle(m[0], m[1], 28, on ? [1, 1, 1, 0.85] : [0, 0, 0, 0.45]);
      if (kind === "torch") { rect(m[0] - 6, m[1] - 4, 12, 18, col); poly([[m[0] - 10, m[1] - 14], [m[0] + 10, m[1] - 14], [m[0] + 6, m[1] - 4], [m[0] - 6, m[1] - 4]], col); }
      else { rect(m[0] - 13, m[1] - 8, 26, 18, col); circle(m[0], m[1] + 1, 6, on ? "ffffff" : [0, 0, 0, 0.6]); }
    }
    function drawPad(w, h, o) {
      g.globalAlpha = o.alpha;
      rect(0, 0, w, h, [0.05, 0.07, 0.1, 0.9]);
      var msg = s.wait > 0 ? L("Bitte " + Math.ceil(s.wait) + " s warten", "Please wait " + Math.ceil(s.wait) + " s") : L("PIN eingeben", "Enter PIN");
      textC(msg, w / 2, 120, 22, s.wait > 0 ? "f08b70" : "ffffff");
      var off = Math.sin(s.shakeDots * 60) * 10 * s.shakeDots / 0.4;
      for (var i = 0; i < 4; i++) {
        var px = w / 2 - 54 + i * 36 + off;
        if (i < s.entry.length) circle(px, 175, 9, "ffffff"); else arc(px, 175, 9, 0, TAU, "ffffff", 2);
      }
      // Streiflicht: Ein Lichtband wandert mit der Neigung über den Bildschirm.
      var band = h * (0.5 + tilt.y * 0.8) + tilt.x * 120;
      for (i = 0; i < 6; i++) line(0, band - 120 + i * 8, w, band + 40 + i * 8, [1, 1, 1, 0.025 * tiltAmount()], 14);
    }
    function drawKey(w, h, k, o) {
      var m = [w / 2, h / 2], pressed = now() - o.springT < 0.15;
      circle(m[0], m[1], 32, [1, 1, 1, pressed ? 0.28 : 0.12]);
      if (k === "<") { poly([[m[0] - 16, m[1]], [m[0] - 6, m[1] - 10], [m[0] + 14, m[1] - 10], [m[0] + 14, m[1] + 10], [m[0] - 6, m[1] + 10]], "ffffff"); textC("x", m[0] + 4, m[1] - 1, 16, "20242a"); }
      else textC(k, m[0], m[1], 30, "ffffff");
      if (SMUDGED.indexOf(k) >= 0) {
        // Fettspuren: nur im Streiflicht sichtbar (Gerät kippen).
        var a = clamp((tiltAmount() - 0.15) * 1.6, 0, 0.75);
        for (var j = 0; j < 7; j++) circle(m[0] + Math.sin(j * 2.3 + +k) * 14, m[1] + Math.cos(j * 1.7 + +k) * 12, 9 - j, [0.95, 0.9, 0.7, a * 0.35]);
      }
    }
    /* Spielhand: Nachricht antippen, Foto ansehen, dann unten entsperren */
    r.guide = function () {
      if (!s.isAwake || r.done || s.home > 0) return null;
      var sx = PHONE[0] + SCREEN[0], sy = PHONE[1] + SCREEN[1];
      if (!r.has("lena")) return { kind: "tap", from: [sx + SCREEN[2] / 2, sy + 170 + 43] };
      if (!r.has("photo")) return { kind: "tap", from: [sx + 150, sy + 420] };
      if (!s.pad) return { kind: "drag", from: [sx + SCREEN[2] / 2, sy + SCREEN[3] - 30], to: [sx + SCREEN[2] / 2, sy + SCREEN[3] - 190] };
      return null;
    };
    r.hintStart = L("Tippe Dinge an, halte sie gedrückt oder wische darüber. Alles reagiert.", "Tap things, press and hold them, or swipe across them. Everything reacts.");
  }
