  /* =====================================================================
     Etage 2 „Kurzschluss“ (Fassung 2) – scripts/floors/floor_02.gd
     Stromausfall im Treppenhaus, stockdunkel. Das Handy im Inventar hat eine Taschenlampe, deren Lichtkegel dem
     Finger folgt. Im Sicherungskasten schalten vier Schalter A–D je zwei Lampen um: A 1+2, B 2+3, C 3+4, D 4+1.
     Alle Lampen sind aus. Lösung: A+C oder B+D. Im vollen Licht erscheint die Kreide-Eule.
     ===================================================================== */
  function floorMain(r) {
    var WIRES = [[0, 1], [1, 2], [2, 3], [0, 3]], START = [false, false, false, false], LETTERS = ["A", "B", "C", "D"];
    var LAMP_X = [90, 210, 330, 450], BOX = [222, 215, 190, 250], DOOR = [24, 250, 150, 360], OWL_DIGIT = 5, TORCH_RADIUS = 125;
    var DARK_STEPS = [0.95, 0.84, 0.68, 0.5, 0.0];
    /* ?art=1: Raum ohne Dunkelheit wie art_reference() (Vergleich mit build/art_check/floor_02.png) */
    var ART_REF = Q.get("art") === "1";
    var s = { sw: [false, false, false, false], box: false, flicker: [0, 0, 0, 0], blackout: 0, flips: [], doorT: 0, solving: false,
      torch: false, torchPos: [270, 400], torchR: 0, dark: ART_REF ? 0 : 0.95, glow: [0, 0, 0, 0], blindTaps: 0, idleMark: 90, lastIdle: 0 };
    r.state = s;
    // Das Handy stammt aus Etage 1; wer sie nicht gespielt hat, bekommt es hier still dazu.
    if (!r.hasItem("phone")) tools.push("phone");

    function lampsFor(sw) { var on = START.slice(); for (var i = 0; i < 4; i++) if (sw[i]) WIRES[i].forEach(function (l) { on[l] = !on[l]; }); return on; }
    function lamps() { return s.blackout <= 0 ? lampsFor(s.sw) : [false, false, false, false]; }
    function litCount() { return lamps().filter(Boolean).length; }
    function boxOpen() { return s.box || r.done; }
    /* Sieht man etwas? Mit Taschenlampe, sobald eine Lampe brennt oder nach dem Lösen. */
    function canSee() { return s.torch || r.done || s.solving || litCount() > 0; }
    function hasBack() { var im = BACK[level]; return !!(im && im.complete && im.naturalWidth); }
    function moveToward(a, b, d) { return Math.abs(b - a) <= d ? b : a + (b > a ? d : -d); }
    function smoothstep(e0, e1, x) { var t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
    /* Godot TRANS_BACK mit der Standard-Kurve EASE_IN_OUT */
    function backInOut(t) {
      var k = 1.70158 * 1.525; t *= 2;
      if (t < 1) return t * t * ((k + 1) * t - k) / 2;
      t -= 2; return (t * t * ((k + 1) * t + k) + 2) / 2;
    }
    function doorOpen() { return backInOut(s.doorT); }
    function mul(c, k) { var h = c.replace("#", ""); return [parseInt(h.slice(0, 2), 16) / 255 * k, parseInt(h.slice(2, 4), 16) / 255 * k, parseInt(h.slice(4, 6), 16) / 255 * k, 1]; }

    /* --- Raum (Reihenfolge wie build()) --- */
    r.paint(0, 0, W, H, drawWall);
    var door = r.hot("door", DOOR[0], DOOR[1], DOOR[2], DOOR[3], drawDoor, "wood");
    door.onTap = function () {
      if (r.done) { say("Die Tür ist offen. Weiter nach oben!", "The door is open. Onwards and upwards!"); return; }
      if (blind()) return;
      shake(door, 6); say("Verschlossen. Das Schloss ist elektrisch, und der Strom ist weg.", "Locked. The lock is electric, and the power is out.");
    };
    r.paint(0, 0, W, H, drawOwl);
    var notice = r.hot("notice", 196, 590, 120, 80, drawNotice, "paper");
    notice.onTap = function () {
      if (blind()) return;
      r.note("rules", "Aushang: „Hausordnung. Licht aus ab 22 Uhr. – Die Verwaltung, A.“", "Notice: \"House rules. Lights out after 10 pm. – The management, A.\"");
    };
    r.paint(BOX[0] - 10, BOX[1] - 10, BOX[2] + 20, BOX[3] + 20, drawBox);
    var plan = r.hot("plan", 420, 300, 110, 150, drawPlan, "paper");
    plan.when = boxOpen;
    plan.onTap = function () { if (!blind()) openPlan(); };
    [0, 1, 2, 3].forEach(function (i) {
      var sw = r.hot("switch_" + i, BOX[0] + 17 + i * 40, BOX[1] + 122, 36, 110, function (w, h) { drawSwitch(w, h, i); }, "");
      sw.when = boxOpen;
      sw.onTap = function () { if (!blind()) flip(i); };
    });
    var lid = r.hot("fusebox", BOX[0], BOX[1], BOX[2], BOX[3], drawLid, "metal");
    lid.when = function () { return !boxOpen(); };
    lid.onTap = function () { if (!blind()) openBox(); };
    r.goldenKey(64, 196, 60, 50, function () { return litCount() === 4; });
    // Dunkelheit (DARK_SHADER) liegt über allem außer den Lampen …
    r.paint(0, 0, W, H, drawShade);
    // … die Lampen liegen darüber, damit sie selbst leuchten.
    [0, 1, 2, 3].forEach(function (i) {
      var lamp = r.hot("lamp_" + i, LAMP_X[i] - 44, 20, 88, 130, function (w, h) { drawLamp(w, h, i); }, "glass");
      lamp.onTap = function () { var on = lamps()[i]; say("Lampe " + (i + 1) + ": " + (on ? "an" : "aus"), "Lamp " + (i + 1) + ": " + (on ? "on" : "off")); };
    });
    // Zieht der Finger von einem Objekt aus weiter, folgt der Lichtkegel trotzdem (im Spiel: _input).
    r.layers.forEach(function (o) {
      if (o.kind === "hot" && !o.onDrag) o.onDrag = function (rel, total, lx, ly) { if (s.torch) r.shine([o.x + lx, o.y + ly]); };
    });

    later(2.4, function () { if (!s.torch && !r.done && litCount() === 0) say("Stromausfall. Stockdunkel. Aber im Inventar liegt das Handy …", "Power cut. Pitch dark. But the phone is in your inventory …"); });

    /* --- Taschenlampe --- */
    /* Das Handy im Inventar antippen schaltet seine Taschenlampe, solange es dunkel ist. */
    r.useTool = function (item) {
      if (item !== "phone" || r.done || s.solving || litCount() === 4) return false;
      setTorch(!s.torch);
      return true;
    };
    function setTorch(on) {
      s.torch = on; r.toolOn = on ? "phone" : null;
      play("switch", -6); buzz(10);
      if (on) say("Taschenlampe an. Tippe oder wische: Der Lichtkegel folgt deinem Finger.", "Torch on. Tap or swipe: the beam follows your finger.");
      updateUv();
    }
    /* Licht-Modus der Vorlage: solange die Taschenlampe brennt oder man im Dunkeln tastet, kommt jede Berührung hier an.
       Beim Aufsetzen auf ein Objekt wird die Berührung an das Objekt zurückgegeben (Tippen wie sonst), so dass Lichtkegel
       und Antippen zugleich funktionieren wie im Spiel. Tippen ins Leere: Welle, leises Geräusch und im Dunkeln blind(). */
    function updateUv() { r.uv = !r.done && (s.torch || !canSee()); }
    r.shine = function (p) {
      if (s.torch) s.torchPos = [clamp(p[0], 0, W), clamp(p[1], 0, H)];
      if (typeof down === "undefined" || !down || !down.uv || down.seen) return;
      down.seen = true;
      var h = hitAt(p[0], p[1]);
      if (h) { down = { h: h, t0: now(), start: p, last: p, drag: false, long: false }; return; }
      r.fx.push({ k: "ripple", x: p[0], y: p[1], t: 0 }); play("empty", -10);
      blind();
    };
    /* Im Dunkeln ohne Lampe: trockener Kommentar statt Wirkung. true, wenn man nichts sieht. */
    function blind() {
      if (canSee()) return false;
      s.blindTaps++; play("empty", -6);
      var i = Math.min(s.blindTaps - 1, 2);
      say(["Du siehst die Hand vor Augen nicht.", "Irgendetwas ist da. Aber was?", "Tasten bringt nichts. Im Inventar liegt das Handy: Antippen schaltet seine Taschenlampe ein."][i],
        ["You can't see your hand in front of your face.", "Something is there. But what?", "Groping won't help. The phone is in your inventory: tap it to switch on its torch."][i]);
      return true;
    }

    /* --- Ablauf --- */
    function openBox() {
      if (boxOpen()) return;
      s.box = true;
      play("metal", -2); play("door", -10, 1.6); buzz(20);
      r.sparkle(BOX[0] + BOX[2] / 2, BOX[1] + BOX[3] / 2);
      say("Der Sicherungskasten. Vier Schalter, alle unten. Und ein halber Schaltplan.", "The fuse box. Four switches, all down. And half a wiring diagram.");
    }
    function flip(i) {
      if (r.done || s.solving || s.blackout > 0) return;
      if (!boxOpen()) openBox();
      var before = lamps();
      s.sw[i] = !s.sw[i];
      play("switch", 0); buzz(18);
      var after = lamps();
      for (var l = 0; l < 4; l++) if (after[l] && !before[l]) { s.flicker[l] = 0.5; play("hum", -10); }
      // Wildes Hin- und Herschalten lässt die Hauptsicherung knallen: kurz dunkel, dann Startzustand.
      var t = now();
      s.flips.push(t); s.flips = s.flips.filter(function (x) { return t - x < 3; });
      if (s.flips.length >= 8) {
        s.flips = []; s.blackout = 2; play("fuse", 0); buzz(80);
        s.sw = [false, false, false, false];
        say("Peng! Die Hauptsicherung ist rausgeflogen. Alles auf Anfang.", "Bang! The main fuse blew. Back to the start.");
        updateUv();
        return;
      }
      if (litCount() === 4) solve();
      else if (litCount() === 2 && before.filter(Boolean).length === 0 && !r.has("pair"))
        r.note("pair", "Sicherungskasten: Jeder Schalter schaltet zwei Lampen auf einmal um.", "Fuse box: every switch toggles two lamps at once.");
      updateUv();
    }
    function solve() {
      s.solving = true;
      if (s.torch) { s.torch = false; r.toolOn = null; drawInventory(); }
      updateUv();
      play("relay", 0);
      later(0.5, function () {
        play("door", -3);
        tween(s, "doorT", 1, 0.8, "lin");
        r.note("owl", "Kreidezeichnung im Licht: eine Eule mit der Zahl " + OWL_DIGIT + ".", "Chalk drawing in the light: an owl with the number " + OWL_DIGIT + ".", [420, 610]);
        later(1.4, function () { r.finish(); updateUv(); });
      });
    }
    function openPlan() {
      r.openDetail(drawPlanBig);
      r.note("plan", "Schaltplan, halb abgerissen: C schaltet Lampe 3 und 4, D schaltet Lampe 1 und 4. A und B fehlen.", "Wiring diagram, half torn off: C switches lamps 3 and 4, D switches lamps 1 and 4. A and B are missing.");
    }
    /* Leben im Raum (idle_life, alle 90 s ohne Berührung): eine brennende Lampe flackert kurz. */
    function idleLife() {
      var l = lamps().indexOf(true);
      if (l >= 0) { s.flicker[l] = 0.8; play("hum", -14); }
    }
    r.process = function (dt) {
      for (var l = 0; l < 4; l++) s.flicker[l] = Math.max(0, s.flicker[l] - dt);
      if (s.blackout > 0) { s.blackout -= dt; if (s.blackout <= 0) updateUv(); }
      var on = lamps();
      for (l = 0; l < 4; l++) s.glow[l] = moveToward(s.glow[l], on[l] ? 1 : 0, dt * 4);
      var target = r.done || ART_REF ? 0 : s.blackout <= 0 ? DARK_STEPS[litCount()] : 0.97;
      s.dark = moveToward(s.dark, target, dt * (target < s.dark ? 1.2 : 4));
      s.torchR = moveToward(s.torchR, s.torch ? TORCH_RADIUS : 0, dt * 500);
      if (r.idle < s.lastIdle) s.idleMark = 90;
      s.lastIdle = r.idle;
      if (r.idle >= s.idleMark) { s.idleMark += 90; idleLife(); }
      updateUv();
    };
    updateUv();

    /* Spielhand: Das Handy liegt außerhalb des Raums (dafür sorgen Startzeile und blind()); mit Licht zum Kasten,
       dann einmal einen Schalter zeigen. */
    r.guide = function () {
      if (r.done || s.solving) return null;
      if (!canSee()) return r.toolOn ? null : { item: "phone" };
      if (!boxOpen()) return { kind: "tap", from: [BOX[0] + BOX[2] / 2, BOX[1] + BOX[3] / 2] };
      if (!r.has("pair") && litCount() === 0) return { kind: "tap", from: [BOX[0] + 17 + 18, BOX[1] + 122 + 55] };
      return null;
    };
    r.hintStart = L("Stockdunkel! Tippe unten im Inventar auf das Handy: Es hat eine Taschenlampe.", "Pitch dark! Tap the phone in the inventory below: it has a torch.");

    /* --- Zeichnen --- */
    function drawWall() {
      if (hasBack()) { backdrop(); return; }
      rect(0, 0, W, H, "3b3f42");
      for (var i = 0; i < 12; i++) line(0, 180 + i * 46, W, 180 + i * 46, [0, 0, 0, 0.08], 2);
      rect(0, 160, W, 6, "2a2d30");
      // Treppe nach oben rechts
      for (var st = 0; st < 7; st++) {
        var x = 300 + st * 34, y = 690 - st * 30;
        rect(x, y - 30, W - x, 30, mul("4a4e52", 1 - st * 0.03));
        line(x, y - 30, W, y - 30, "5c6166", 3);
      }
      line(300, 640, W, 430, "2b2018", 6);
    }
    function drawDoor(w, h) {
      var o = doorOpen();
      // Zarge und Laibung sind im gerenderten Hintergrund.
      if (!hasBack()) { rect(-8, -8, w + 16, h + 8, "26292c"); rect(0, 0, w, h, "101214"); }
      if (o > 0) {
        // Blick durch die offene Tür: gemalt, sonst ein warmer Lichtschein.
        if (!prop("doorway", 0, 0, w, h, clamp(o, 0, 1))) {
          glow(w / 2, h / 2, h * 0.6, [1, 0.9, 0.6, clamp(o, 0, 1)]);
          rect(0, 0, w, h, [1, 0.88, 0.6, clamp(0.6 * o, 0, 1)]);
        }
      }
      var dw = w * (1 - 0.8 * o);
      var im = PROPS[level] && PROPS[level].door;
      if (im && im.complete && im.naturalWidth) { g.drawImage(im, 0, 0, dw, h); return; }
      rect(0, 0, dw, h, "5a4634");
      [[10, 16, dw - 20, h * 0.4], [10, h * 0.5, dw - 20, h * 0.42]].forEach(function (p) {
        rect(p[0], p[1], p[2], p[3], "4e3c2c");
        line(p[0], p[1], p[0] + p[2], p[1], [0, 0, 0, 0.3], 3);
        line(p[0], p[1] + p[3], p[0] + p[2], p[1] + p[3], [1, 1, 1, 0.08], 2);
      });
      // Licht von oben links: Kanten hell oben, Schatten unten
      line(0, 1, dw, 1, [1, 1, 1, 0.12], 2); line(dw - 1, 0, dw - 1, h, [0, 0, 0, 0.35], 3);
      circle(dw - 17, h * 0.52 + 2, 8, [0, 0, 0, 0.3]);
      circle(dw - 18, h * 0.52, 7, "b9a36a"); circle(dw - 20, h * 0.52 - 2, 2.5, "e8d8a0");
    }
    /* Gemalte Grafik, abgedunkelt wie Godots Modulate-Farbe (seen, seen, seen) */
    var tintCache = {};
    function propTint(name, x, y, w, h, k) {
      if (k >= 0.995) return prop(name, x, y, w, h);
      var im = PROPS[level] && PROPS[level][name];
      if (!im || !im.complete || !im.naturalWidth) return false;
      var q = Math.round(k * 40) / 40, key = name + ":" + q, c = tintCache[key];
      if (!c) {
        c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight;
        var cg = c.getContext("2d");
        cg.drawImage(im, 0, 0);
        cg.globalCompositeOperation = "source-atop"; cg.fillStyle = "rgba(0,0,0," + (1 - q) + ")"; cg.fillRect(0, 0, c.width, c.height);
        tintCache[key] = c;
      }
      var f = Math.min(w / c.width, h / c.height), dw = c.width * f, dh = c.height * f;
      g.drawImage(c, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
      return true;
    }
    function drawLamp(w, h, i) {
      var on = lamps()[i], m = [w / 2, 52], f = s.flicker[i];
      if (on && f > 0 && (f * 37) % 1 < 0.4) on = false;
      // Im Dunkeln sind Fassung und Schild nur zu ahnen.
      var seen = clamp(1 - s.dark * 0.85 + s.glow[i], 0.16, 1);
      if (on) glow(m[0], m[1], 80, [1, 0.85, 0.45, 0.9]);
      if (!propTint(on ? "lamp_on" : "lamp_off", 0, 0, w, h, on ? 1 : seen)) {
        line(m[0], 0, m[0], m[1] - 26, mul("222222", seen), 3);
        rect(m[0] - 12, m[1] - 30, 24, 10, mul("8a7a4a", seen));
        if (on) {
          for (var k = 0; k < 8; k++) { var a = k * TAU / 8; line(m[0] + Math.cos(a) * 26, m[1] + Math.sin(a) * 26, m[0] + Math.cos(a) * 38, m[1] + Math.sin(a) * 38, [1, 0.9, 0.5, 0.8], 3); }
          circle(m[0], m[1], 20, "ffe79a"); circle(m[0] - 5, m[1] - 6, 6, [1, 1, 1, 0.7]);
        } else {
          circle(m[0], m[1], 20, [0.55 * seen, 0.6 * seen, 0.65 * seen, 0.25]);
          arc(m[0], m[1], 20, 0, TAU, mul("8a8f94", seen), 3);
          arc(m[0], m[1], 13, Math.PI * 1.1, Math.PI * 1.6, [1, 1, 1, 0.3 * seen], 2);
        }
        // Nummernschild unter jeder Lampe
        rounded(m[0] - 18, 92, 36, 30, 6, mul("d8d2c0", seen));
      }
      textC(String(i + 1), m[0], hasProp("lamp_off") ? 113 : 107, 20, seen > 0.5 ? "222222" : [0.75, 0.75, 0.7, 0.9]);
    }
    function drawBox(w, h) {
      var b = [10, 10, BOX[2], BOX[3]], cx = b[0] + b[2] / 2;
      if (!hasBack()) {
        rounded(b[0] + 4, b[1] + 6, b[2], b[3], 6, [0, 0, 0, 0.3]);
        rect(b[0], b[1], b[2], b[3], "6f7478"); rect(b[0] + 8, b[1] + 8, b[2] - 16, b[3] - 16, "2c3034");
        line(b[0] + 2, b[1] + 2, b[0] + b[2] - 2, b[1] + 2, [1, 1, 1, 0.18], 2);
        if (boxOpen()) rect(b[0] + 20, b[1] + 66, b[2] - 40, 26, "8a2a2a");
      }
      if (!boxOpen()) return;
      // Gehäuse und Klappe sind gerendert, die Beschriftung bleibt übersetzbar.
      textC(L("SICHERUNGEN", "FUSES"), cx, b[1] + 44, 16, "d8d2c0");
      textC("230 V", cx, b[1] + 79, 14, "ffffff");
    }
    /* Geschlossene Tür des Sicherungskastens mit Blitz-Warnzeichen */
    function drawLid(w, h) {
      if (prop("fusebox_closed", 0, 0, w, h)) return;
      rounded(4, 6, w, h, 6, [0, 0, 0, 0.3]);
      rounded(0, 0, w, h, 6, "747d76");
      roundedBorder(8, 8, w - 16, h - 16, 4, "687169", "828b84", 2);
      line(6, 3, w - 6, 3, [1, 1, 1, 0.2], 2);
      line(6, h - 3, w - 6, h - 3, [0, 0, 0, 0.3], 3);
      [36, h - 60].forEach(function (y) { rounded(w - 14, y, 10, 26, 3, "4a524c"); });
      circle(22, h / 2, 9, "3a403c"); line(22, h / 2 - 7, 22, h / 2 + 7, "b9c0ba", 4);
      // Warndreieck mit Blitz
      var m = [w / 2 + 6, h / 2 + 4];
      poly([[m[0], m[1] - 52], [m[0] + 56, m[1] + 40], [m[0] - 56, m[1] + 40]], "1c1c1c");
      poly([[m[0], m[1] - 40], [m[0] + 45, m[1] + 33], [m[0] - 45, m[1] + 33]], "e8c22a");
      poly([[m[0] + 6, m[1] - 24], [m[0] - 12, m[1] + 6], [m[0] - 1, m[1] + 6], [m[0] - 8, m[1] + 28], [m[0] + 13, m[1] - 2], [m[0] + 2, m[1] - 2]], "1c1c1c");
      for (var k = 0; k < 3; k++) line(40 + k * 22, h - 22, 54 + k * 22, h - 22, [0, 0, 0, 0.18], 3);
    }
    function drawSwitch(w, h, i) {
      var up = s.sw[i], m = [w / 2, 50];
      if (!prop(up ? "breaker_on" : "breaker_off", 0, 0, w, h)) {
        rounded(4, 10, w - 8, 80, 6, "1a1c1e");
        rounded(w / 2 - 5, 22, 10, 56, 4, "08090a");
        var tip = [m[0], m[1] + (up ? -26 : 26)];
        line(m[0], m[1], tip[0] + 1, tip[1] + 2, [0, 0, 0, 0.4], 12);
        line(m[0], m[1], tip[0], tip[1], "d0d0d0", 10); circle(tip[0], tip[1], 7, "e8e8e8"); circle(tip[0] - 2, tip[1] - 2, 2.5, "ffffff");
        textC(up ? "I" : "0", m[0], up ? 80 : 22, 12, "888888");
      }
      if (up) circle(w - 9, 16, 3, "7dff9a");
      textC(LETTERS[i], m[0], 102, 20, hasProp("breaker_off") ? "2a2a2a" : "e8e2d0");
    }
    function drawPlan(w, h) {
      if (!prop("plan", 0, 0, w, h)) {
        poly([[0, 50], [18, 42], [34, 56], [56, 40], [80, 54], [110, 44], [110, h], [0, h]], "e9e2c8");
        line(0, h - 1, w, h - 1, [0, 0, 0, 0.2], 2);
      }
      for (var k = 0; k < 2; k++) {
        var y = 80 + k * 34, targets = WIRES[2 + k];
        text(["C", "D"][k], 10, y + 6, 16, "223355");
        targets.forEach(function (t) { line(26, y, 62 + t * 12, y - 8 + t * 4, "223355", 1.5); });
        text((Math.min(targets[0], targets[1]) + 1) + " " + (Math.max(targets[0], targets[1]) + 1), 70, y + 6, 14, "223355");
      }
    }
    function drawPlanBig(w, h) {
      poly([[20, 180], [80, 160], [140, 196], [220, 150], [300, 190], [380, 160], [w - 20, 184], [w - 20, h - 60], [20, h - 60]], "ece6cd");
      textC(L("Schaltplan (abgerissen)", "Wiring diagram (torn)"), w / 2, 230, 20, "553322");
      for (var k = 0; k < 2; k++) {
        var y = 320 + k * 130;
        rounded(50, y - 30, 60, 60, 8, "223355"); textC(["C", "D"][k], 80, y, 30, "ffffff");
        for (var l = 0; l < 4; l++) {
          var lx = 200 + l * 66, hit = WIRES[2 + k].indexOf(l) >= 0;
          circle(lx, y, 22, hit ? "223355" : [0.13, 0.2, 0.33, 0.15]);
          textC(String(l + 1), lx, y, 20, hit ? "ffffff" : "223355");
          if (hit) line(110, y, lx - 22, y, "223355", 3);
        }
      }
    }
    function drawNotice(w, h) {
      g.translate(w / 2, h / 2); g.rotate(-0.06);
      if (!prop("notice", -56, -36, 112, 72)) {
        rect(-53, -32, 112, 72, [0, 0, 0, 0.2]);
        rect(-56, -36, 112, 72, "f1ead2");
        circle(0, -30, 4, "b33a3a");
      }
      text(L("Hausordnung", "House rules"), -48, -12, 13, "333333");
      for (var i = 0; i < 3; i++) line(-48, 2 + i * 10, 40, 2 + i * 10, "999999", 1);
    }
    /* Kreide-Eule an der Wand (assets/clues/chalk_owl.svg), nur bei vollem Licht zu sehen */
    var owlImg = new Image();
    owlImg.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><g fill="none" stroke="#F4EAD4" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M23 37 18 14 36 25Q48 20 60 25L78 14 73 37Q84 76 48 82 12 76 23 37ZM26 49q-3 17 9 22M70 49q3 17-9 22M40 49l8 8 8-8M35 82v5m26-5v5"/><circle cx="35" cy="40" r="9"/><circle cx="61" cy="40" r="9"/></g></svg>');
    function drawOwl() {
      if (!r.done && !s.solving) return;
      var a = r.done ? 1 : clamp(1 - s.dark * 2, 0, 1);
      if (a <= 0) return;
      var m = [420, 610], col = [1, 1, 1, 0.75 * a];
      if (owlImg.complete && owlImg.naturalWidth) {
        g.globalAlpha = 0.75 * a; g.drawImage(owlImg, m[0] - 40, m[1] - 40, 80, 80); g.globalAlpha = 1;
      } else {
        arc(m[0], m[1], 34, 0, TAU, col, 3);
        arc(m[0] - 13, m[1] - 8, 10, 0, TAU, col, 2.5); arc(m[0] + 13, m[1] - 8, 10, 0, TAU, col, 2.5);
        circle(m[0] - 13, m[1] - 8, 3, col); circle(m[0] + 13, m[1] - 8, 3, col);
        polyline([[m[0] - 5, m[1] + 4], [m[0], m[1] + 12], [m[0] + 5, m[1] + 4]], col, 2.5);
        line(m[0] - 22, m[1] - 28, m[0] - 14, m[1] - 40, col, 3); line(m[0] + 22, m[1] - 28, m[0] + 14, m[1] - 40, col, 3);
      }
      textC(String(OWL_DIGIT), m[0] + 56, m[1] + 10, 34, col);
    }
    /* DARK_SHADER: Deckkraft darkness · (1 − Licht · 0,93); Licht = max(Taschenlampe, Lampen). Der Höchstwert der Lichter
       lässt sich mit Verläufen nicht mischen (Überlappungen würden heller), daher eine Maske in Drittel-Auflösung,
       Pixel für Pixel wie im Shader gerechnet und weich hochskaliert. */
    var SH_K = 3, SH_W = W / SH_K, SH_H = H / SH_K, shCv = document.createElement("canvas");
    shCv.width = SH_W; shCv.height = SH_H;
    var shG = shCv.getContext("2d"), shImg = shG.createImageData(SH_W, SH_H);
    function drawShade() {
      if (s.dark <= 0.01) return;
      var d = shImg.data, tr = s.torchR, tx = s.torchPos[0], ty = s.torchPos[1], t0 = tr * 0.45, act = [];
      for (var i = 0; i < 4; i++) if (s.glow[i] > 0) act.push(i);
      var cr = Math.round(0.015 * 255), cgc = Math.round(0.02 * 255), cb = Math.round(0.045 * 255), n = 0;
      for (var y = 0; y < SH_H; y++) {
        var py = (y + 0.5) * SH_K, ly = (py - 64) * 0.72, ly2 = ly * ly, dy2 = (py - ty) * (py - ty);
        for (var x = 0; x < SH_W; x++) {
          var px = (x + 0.5) * SH_K, light = 0;
          if (tr > 1) light = 1 - smoothstep(t0, tr, Math.sqrt((px - tx) * (px - tx) + dy2));
          for (var j = 0; j < act.length; j++) {
            var li = act[j], dx = px - LAMP_X[li], v = s.glow[li] * (1 - smoothstep(24, 250, Math.sqrt(dx * dx + ly2)));
            if (v > light) light = v;
          }
          d[n] = cr; d[n + 1] = cgc; d[n + 2] = cb; d[n + 3] = Math.round(255 * s.dark * (1 - light * 0.93));
          n += 4;
        }
      }
      shG.putImageData(shImg, 0, 0);
      g.imageSmoothingEnabled = true;
      g.drawImage(shCv, 0, 0, W, H);
    }
  }
