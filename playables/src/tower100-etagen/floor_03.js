  /* =====================================================================
     Etage 3 „Hausmeisterzimmer“ – scripts/floors/floor_03.gd
     Topf verschieben → Schlüssel → Schublade → UV-Lampe → Zahlen unter den Tierfiguren (Katze 4, Eule 7, Fisch 2).
     Über den drei Rädern des Tresors sitzt je ein Tierschildchen: Eule, Katze, Fisch → 7 4 2.
     ===================================================================== */
  function floorMain(r) {
    var CODE = [7, 4, 2], ANIMALS = ["cat", "owl", "fish"], DIGITS = { cat: 4, owl: 7, fish: 2 };
    var NAMES = { cat: ["Katze", "Cat"], owl: ["Eule", "Owl"], fish: ["Fisch", "Fish"] };
    var FIG_X = [70, 150, 230], SHELF_Y = 190, SAFE = [318, 226, 200, 200], DESK = [14, 476, 380, 214];
    var DRAWER = [54, 560, 220, 76], PHOTO = [330, 34, 134, 168], SNAIL_DIGIT = 8, DIAL_ANIMALS = ["owl", "cat", "fish"];
    var KEY_AT = [215, 456], PLANT_X = 160, PLANT_MOVED_DX = 40 - 160;
    var s = { dials: [0, 0, 0], flags: {}, uvPos: [270, 345], safeOpen: 0, openT: -1, owlTurn: 0, catWiggle: 0, bubbles: 0, klonk: false, wrongs: 0, acc: [0, 0, 0], turned: false };
    function flag(k) { return !!s.flags[k]; }
    function setFlag(k) { s.flags[k] = true; }
    function rendered() { var im = BACK[level]; return !!(im && im.complete && im.naturalWidth); }
    function propImg(name) { var im = PROPS[level] && PROPS[level][name]; return im && im.complete && im.naturalWidth ? im : null; }
    function codeOk() { return s.dials.join() === CODE.join(); }

    /* --- Tiere (Platzhalter wie _cat/_owl/_fish) --- */
    function cat(m, sz) {
      var c = "2f2f35";
      circle(m[0], m[1] + sz * 0.3, sz * 0.8, c); circle(m[0], m[1] - sz * 0.5, sz * 0.55, c);
      poly([[m[0] - sz * 0.5, m[1] - sz * 0.7], [m[0] - sz * 0.35, m[1] - sz * 1.25], [m[0] - sz * 0.1, m[1] - sz * 0.9]], c);
      poly([[m[0] + sz * 0.5, m[1] - sz * 0.7], [m[0] + sz * 0.35, m[1] - sz * 1.25], [m[0] + sz * 0.1, m[1] - sz * 0.9]], c);
      circle(m[0] - sz * 0.2, m[1] - sz * 0.55, sz * 0.09, "d8e060"); circle(m[0] + sz * 0.2, m[1] - sz * 0.55, sz * 0.09, "d8e060");
      arc(m[0] + sz * 0.9, m[1] + sz * 0.6, sz * 0.5, -Math.PI * 0.6, Math.PI * 0.4, c, sz * 0.18);
    }
    function owl(m, sz, turn) {
      var c = "8a6a44";
      circle(m[0], m[1] + sz * 0.3, sz * 0.75, c);
      var face = [m[0] + sz * 0.25 * turn, m[1] - sz * 0.45];
      circle(m[0], m[1] - sz * 0.45, sz * 0.6, "967957");
      [-1, 1].forEach(function (side) { circle(face[0] + side * sz * 0.25, face[1], sz * 0.2, "f2e8c8"); circle(face[0] + side * sz * 0.25, face[1], sz * 0.09, "1a1a1a"); });
      poly([[face[0] - sz * 0.08, face[1] + sz * 0.12], [face[0] + sz * 0.08, face[1] + sz * 0.12], [face[0], face[1] + sz * 0.3]], "d8a030");
    }
    function fish(m, sz) {
      var c = "f08a30";
      poly([[m[0] - sz, m[1]], [m[0] - sz * 0.2, m[1] - sz * 0.6], [m[0] + sz * 0.7, m[1] - sz * 0.2], [m[0] + sz * 0.7, m[1] + sz * 0.2], [m[0] - sz * 0.2, m[1] + sz * 0.6]], c);
      poly([[m[0] + sz * 0.6, m[1]], [m[0] + sz * 1.1, m[1] - sz * 0.5], [m[0] + sz * 1.1, m[1] + sz * 0.5]], "c06e26");
      circle(m[0] - sz * 0.55, m[1] - sz * 0.1, sz * 0.1, "111111");
    }

    /* --- Aufbau (Reihenfolge wie build()) --- */
    r.paint(0, 0, W, H, drawRoom);
    r.goldenKey(PHOTO[0] + PHOTO[2] / 2 - 30, PHOTO[1] + PHOTO[3] / 2 - 24, 60, 48, function () { return flag("photo_off"); });
    var photo = r.hot("photo", PHOTO[0], PHOTO[1], PHOTO[2], PHOTO[3], drawPhotoSmall, "wood");
    photo.onTap = openPhoto;
    photo.onDrag = function (rel, total) { if (!flag("photo_off")) photo.dy = Math.max(0, total[1]) * 0.5; };
    photo.onDragEnd = function (total) { if (total[1] > 60) takePhotoDown(); else if (!flag("photo_off")) photo.dy = 0; };
    ANIMALS.forEach(function (a, i) {
      var fig = r.hot(a, FIG_X[i] - 36, SHELF_Y - 86, 72, 86, function (w, h) { drawFigure(w, h, a); }, "stone");
      fig.onTap = function () { poke(a); };
    });
    var book = r.hot("notebook", 280, 440, 110, 40, function (w, h) {
      if (prop("notebook", 0, 0, w, h)) return;
      g.translate(w / 2, h / 2); g.rotate(0.12);
      rect(-48, -14, 96, 28, "2f4a6a"); line(-40, -14, -40, 14, "dddddd", 2);
    }, "paper");
    book.onTap = function () { r.note("janitor", "Notizbuch des Hausmeisters: „Der Architekt kam wieder nachts. Er zählt die Etagen, immer wieder.“", "Caretaker's notebook: \"The architect came again at night. He counts the floors, over and over.\""); };
    var drawer = r.hot("drawer", DRAWER[0], DRAWER[1], DRAWER[2], DRAWER[3], drawDrawer, "wood");
    drawer.onTap = function () {
      if (flag("drawer")) { if (!r.hasItem("uv_lamp") && !flag("uv_taken")) takeUv(); }
      else { shake(drawer, 4); say("Abgeschlossen. Da ist ein kleines Schlüsselloch.", "Locked. There's a small keyhole."); }
    };
    var key = r.hot("key", 180, 436, 70, 40, function (w, h) { icon("key_small", w / 2, h / 2, 54); }, "");
    key.when = function () { return flag("plant_moved") && !flag("key_taken"); };
    key.onTap = takeKey;
    var plant = r.hot("plant", PLANT_X, 318, 110, 160, drawPlant, "plant");
    plant.onTap = function () {
      if (flag("plant_moved")) return;
      seq(plant, "rot", [[0.08, 0.08], [-0.06, 0.08], [0.03, 0.08], [0, 0.08]]);
      say("Der Topf ist schwer … aber er bewegt sich ein Stück.", "The pot is heavy … but it budges a little.");
    };
    plant.onDrag = function (rel, total) { if (!flag("plant_moved")) plant.dx = clamp(total[0], -120, 60); };
    plant.onDragEnd = function (total) {
      if (flag("plant_moved")) return;   // im Spiel springt der Topf hier zurück auf x 160 (s. Bericht)
      if (Math.abs(total[0]) > 50) movePlant(); else plant.dx = 0;
    };
    [0, 1, 2].forEach(function (i) {
      var dial = r.hot("dial_" + i, SAFE[0] + 22 + i * 54, SAFE[1] + 56, 48, 82, function (w, h) { drawDial(w, h, i); }, "");
      dial.onTap = function (lx, ly) { turn(i, ly < dial.h / 2 ? 1 : -1); };
      dial.onDrag = function (rel) { dragDial(i, rel[1]); };
    });
    var handle = r.hot("handle", SAFE[0] + 64, SAFE[1] + 146, 72, 44, function (w, h) {
      if (s.safeOpen > 0.05) return;
      if (prop("handle", 0, 0, w, h)) return;
      circle(w / 2, h / 2, 14, "2b2f33"); line(8, h / 2, w - 8, h / 2, "c9cfd4", 10);
    }, "metal");
    handle.onTap = tryOpen;
    var card = r.hot("keycard", SAFE[0] + 50, SAFE[1] + 70, 100, 70, function (w, h) { icon("keycard", w / 2, h / 2, 90); }, "");
    card.when = function () { return s.safeOpen > 0.6 && !flag("card"); };
    card.onTap = takeCard;
    r.paint(0, 0, W, H, drawSnail);
    /* UV-Ebene (_build_uv): Knopf „UV aus“ als oberstes Objekt, damit er über dem Foto gewinnt */
    var uvOff = r.hot("uv_off", W - 120, 10, 110, 44, function (w, h) {
      rounded(0, 0, w, h, 10, [0.2, 0.1, 0.3, 0.8]); textC(L("UV aus", "UV off"), w / 2, h / 2, 17, "d9b8ff");
    }, "plastic");
    uvOff.when = function () { return !!r.uv; };
    uvOff.onTap = function () { setUv(false); };
    r.uvOff = uvOff;

    /* --- Ablauf --- */
    function movePlant() {
      if (flag("plant_moved")) return;
      setFlag("plant_moved"); play("stone", -2);
      tween(plant, "dx", PLANT_MOVED_DX, 0.25);
      r.note("key", "Unter dem Blumentopf lag ein kleiner Schlüssel.", "A small key was hidden under the flower pot.", KEY_AT);
    }
    function takeKey() {
      if (!flag("plant_moved") || flag("key_taken")) return;
      setFlag("key_taken"); r.give("key_small", KEY_AT);
    }
    function takeUv() {
      setFlag("uv_taken"); r.give("uv_lamp", [DRAWER[0] + DRAWER[2] / 2, DRAWER[1] + DRAWER[3] / 2]);
      say("Eine UV-Taschenlampe. Tippe sie im Inventar an, um sie einzuschalten.", "A UV torch. Tap it in the inventory to switch it on.");
    }
    r.useItem = function (item, target) {
      if (!target) return false;
      if (item === "key_small" && target.id === "drawer") {
        r.take("key_small"); setFlag("drawer"); play("unlock", -3);
        say("Klick. Die Schublade geht auf.", "Click. The drawer opens.");
        return true;
      }
      if (item === "key_small" && (target.id.indexOf("dial") === 0 || target.id === "handle")) {
        play("bounce", -4); shake(target, 5); say("Passt nicht. Zu klein.", "Doesn't fit. Too small.");
        return true;
      }
      return false;
    };
    r.useTool = function (item) {
      if (item !== "uv_lamp") return false;
      setUv(!r.uv);
      return true;
    };
    function setUv(on) {
      r.uv = on ? true : null; r.toolOn = on ? "uv_lamp" : null;
      play("switch", -6); drawInventory();
      if (on) say("Wisch über den Raum, der Lichtkegel folgt deinem Finger.", "Swipe across the room, the beam follows your finger.");
    }
    function poke(a) {
      if (a === "cat") { play("purr", -2); s.catWiggle = 1; }
      if (a === "owl") { play("hoot", -4); tween(s, "owlTurn", s.owlTurn > 0.5 ? 0 : 1, 0.35); }
      if (a === "fish") { play("blub", -2); s.bubbles = 1; }
    }
    function openPhoto() {
      if (flag("photo_off")) spring(photo);
      r.openDetail(drawPhotoBig);
      r.note("photo", "Foto: Eule auf der Schulter, Katze auf dem Schoß, Fisch im Aquarium. „Von oben nach unten: meine drei Freunde.“", "Photo: owl on the shoulder, cat on the lap, fish in the aquarium. \"Top to bottom: my three friends.\"");
    }
    function takePhotoDown() {
      if (flag("photo_off")) return;
      setFlag("photo_off"); play("wood", 0);
      tween(photo, "dx", 30, 0.35, "bounceOut"); tween(photo, "dy", 470 - PHOTO[1], 0.35, "bounceOut"); tween(photo, "rot", 0.25, 0.35);
      say("Das Foto lehnt jetzt am Tisch. Dahinter glänzt etwas.", "The photo now leans against the desk. Something glints behind where it hung.");
    }
    function turn(i, step) {
      if (s.safeOpen > 0) return;
      s.dials[i] = ((s.dials[i] + step) % 10 + 10) % 10; s.turned = true;
      play("dial", -2); buzz(8);
      // Teilerfolg wie bei echten Tresoren: richtige erste Ziffer macht leise „Klonk“.
      var right = s.dials[0] === CODE[0];
      if (right && !s.klonk) { later(0.12, function () { play("partial", -6); }); buzz(20); }
      s.klonk = right;
    }
    function dragDial(i, dy) {
      s.acc[i] += dy;
      while (Math.abs(s.acc[i]) > 22) { var step = s.acc[i] > 0 ? -1 : 1; s.acc[i] -= -22 * step; turn(i, step); }
    }
    /* Tween.TRANS_BACK mit der Godot-Grundeinstellung EASE_IN_OUT */
    function backInOut(t) {
      var c = 1.70158 * 1.525;
      return t < 0.5 ? (Math.pow(2 * t, 2) * ((c + 1) * 2 * t - c)) / 2 : (Math.pow(2 * t - 2, 2) * ((c + 1) * (t * 2 - 2) + c) + 2) / 2;
    }
    function tryOpen() {
      if (s.safeOpen > 0) return;
      if (codeOk()) {
        setFlag("safe_open"); play("unlock", -1); play("door", -4);
        s.openT = 0; s.safeOpen = 0.001; tween(s, "openT", 1, 0.9);
        say("Der Tresor schwingt auf!", "The safe swings open!");
        return;
      }
      wrong(); s.wrongs++;
      var i = Math.min(s.wrongs - 1, 2);
      say(["Der Griff bewegt sich keinen Millimeter.", "Nichts. Der Tresor bleibt stur.", "Versuch " + s.wrongs + ". Der Tresor gähnt."][i],
        ["The handle won't budge.", "Nothing. The safe stays stubborn.", "Attempt " + s.wrongs + ". The safe yawns."][i]);
    }
    function takeCard() {
      if (s.safeOpen < 0.6 || flag("card")) return;
      setFlag("card"); r.give("keycard", [SAFE[0] + SAFE[2] / 2, SAFE[1] + SAFE[3] / 2]);
      r.note("snail", "Im Licht des Tresors: eine Kreideschnecke mit der Zahl " + SNAIL_DIGIT + " an der Wand.", "In the safe's light: a chalk snail with the number " + SNAIL_DIGIT + " on the wall.");
      say("Eine Schlüsselkarte für den Aufzug.", "A key card for the lift.");
      later(1.2, function () { r.finish(); });
    }

    /* --- UV-Lampe: dunkler Raum mit Lichtkegel (shaders/spot.gdshader), Schrift nur im Kegel --- */
    r.shine = function (p) {
      s.uvPos = p; r.idle = 0;
      ANIMALS.forEach(function (a, i) {
        if (Math.hypot(p[0] - FIG_X[i], p[1] - (SHELF_Y + 22)) < 60)
          r.note("uv_" + a, "Unter UV-Licht: Unter " + { cat: "der Katze", owl: "der Eule", fish: "dem Fisch" }[a] + " leuchtet eine " + DIGITS[a] + ".",
            "Under UV light: a " + DIGITS[a] + " glows beneath the " + NAMES[a][1].toLowerCase() + ".", [FIG_X[i], SHELF_Y + 22]);
      });
      if (Math.hypot(p[0] - 130, p[1] - 300) < 70) r.note("uv_joke", "Unter UV-Licht an der Wand: „Hausmeister war hier :)“", "Under UV light on the wall: \"The caretaker was here :)\"");
    };
    r.drawUv = function () {
      var c = s.uvPos, rad = 95, tint = [0.45, 0.15, 0.85, 0.22], dark = [0.02, 0, 0.06, 0.9];
      var grd = g.createRadialGradient(c[0], c[1], 0, c[0], c[1], rad);
      // mix(tint, dark, smoothstep(0.55 · r, r, d)) in Stufen nachgebildet
      for (var q = 0; q <= 8; q++) {
        var f = 0.55 + 0.45 * q / 8, k = q / 8; k = k * k * (3 - 2 * k);
        var col = [0, 1, 2, 3].map(function (j) { return tint[j] + (dark[j] - tint[j]) * k; });
        grd.addColorStop(q === 0 ? 0 : f, rgba(col));
        if (q === 0) grd.addColorStop(0.55, rgba(col));
      }
      g.fillStyle = grd; g.fillRect(0, 0, W, H);
      var marks = [[FIG_X[0], SHELF_Y + 34, "4", 40], [FIG_X[1], SHELF_Y + 34, "7", 40], [FIG_X[2], SHELF_Y + 34, "2", 40], [130, 300, L("Hausmeister war hier :)", "The caretaker was here :)"), 18]];
      marks.forEach(function (m) { var a = clamp(1 - Math.hypot(c[0] - m[0], c[1] - m[1]) / 95, 0, 1); if (a > 0) textC(m[2], m[0], m[1], m[3], [0.75, 1, 0.55, a]); });
      drawLayer(uvOff);
    };
    r.process = function (dt) {
      s.catWiggle = Math.max(0, s.catWiggle - dt * 1.5); s.bubbles = Math.max(0, s.bubbles - dt);
      if (s.openT >= 0) s.safeOpen = s.openT >= 1 ? 1 : Math.max(0.001, backInOut(s.openT));
    };

    /* --- Zeichnen --- */
    function drawRoom() {
      var rd = rendered();
      backdrop();
      if (!rd) {
        rect(0, 0, W, 470, "6d7a63");
        for (var i = 0; i < 14; i++) line(i * 40, 0, i * 40, 470, [0, 0, 0, 0.05], 14);
        rect(0, 470, W, 220, "4a3a2c"); rect(0, 462, W, 10, "3a2c20");
        rect(24, SHELF_Y, 250, 14, "7a5636"); rect(24, SHELF_Y + 14, 250, 4, [0, 0, 0, 0.3]);
        line(50, SHELF_Y + 18, 50, SHELF_Y + 50, "3a2c20", 4); line(250, SHELF_Y + 18, 250, SHELF_Y + 50, "3a2c20", 4);
        rect(SAFE[0] - 8, SAFE[1] - 8, SAFE[2] + 16, SAFE[3] + 16, "4e5357");
      }
      // Tresortür (beweglich, darum immer aus dem Spiel)
      var so = s.safeOpen, door = SAFE.slice();
      if (so > 0) {
        if (!prop("safe_inside", SAFE[0], SAFE[1], SAFE[2], SAFE[3])) {
          rect(SAFE[0], SAFE[1], SAFE[2], SAFE[3], "1c1e20");
          glow(SAFE[0] + SAFE[2] / 2, SAFE[1] + SAFE[3] / 2, 110, [1, 0.85, 0.5, Math.min(1, so)]);
        }
        door = [SAFE[0] - SAFE[2] * 0.75 * so, SAFE[1], SAFE[2] * (1 - 0.75 * so), SAFE[3]];
      }
      var dt = propImg("safe_door");
      if (dt) g.drawImage(dt, door[0], door[1], door[2], door[3]);   // gestreckt wie draw_texture_rect
      else {
        rounded(door[0], door[1], door[2], door[3], 8, "6f777d"); rectLine(door[0] + 10, door[1] + 10, door[2] - 20, door[3] - 20, "5c6368", 2);
        line(door[0] + 6, door[1] + 2, door[0] + door[2] - 6, door[1] + 2, [1, 1, 1, 0.18], 2);
        if (so < 0.2) {
          var x0 = door[0], y0 = door[1], x1 = door[0] + door[2], y1 = door[1] + door[3];
          [[x0 + 18, y0 + 18], [x1 - 18, y0 + 18], [x1 - 18, y1 - 18], [x0 + 18, y1 - 18]].forEach(function (c) {
            circle(c[0], c[1], 4, "4a5055"); circle(c[0] - 1, c[1] - 1, 1.5, "9aa2a8");
          });
        }
      }
      if (so < 0.2) for (var k = 0; k < 3; k++) drawPlate(DIAL_ANIMALS[k], [SAFE[0] + 46 + k * 54, SAFE[1] + 32]);
      if (!rd) {
        rect(DESK[0], DESK[1], DESK[2], 18, "8a6440");
        rect(DESK[0] + 10, DESK[1] + 18, DESK[2] - 20, DESK[3] - 18, "6e4e32");
      }
      // Hinter dem Foto: hellerer Tapetenfleck, wo es lange hing
      rect(PHOTO[0] + 6, PHOTO[1] + 6, PHOTO[2] - 12, PHOTO[3] - 12, rd ? [1, 1, 1, 0.06] : "5f6b56");
    }
    /* Schildchen über einem Rad: zeigt, welches Tier dort seine Zahl bekommt. */
    function drawPlate(a, m) {
      var x = m[0] - 22, y = m[1] - 17;
      if (prop("plate_" + a, x, y, 44, 34)) return;
      rounded(x, y, 44, 34, 5, "b9974e"); rounded(x + 2, y + 2, 40, 30, 4, "d8bd78");
      circle(x + 5, y + 5, 1.5, "7a6230"); circle(x + 39, y + 5, 1.5, "7a6230");
      if (a === "owl") owl([m[0], m[1] + 4], 11, 0);
      if (a === "cat") cat([m[0] - 2, m[1] + 6], 9.5);
      if (a === "fish") fish([m[0] - 1, m[1] + 1], 11);
    }
    function drawPhotoSmall(w, h) {
      if (prop("photo", 0, 0, w, h)) return;
      rect(0, 0, w, h, "3a2a1c"); rect(10, 10, w - 20, h - 20, "e8ddc0");
      photoScene(16, 16, w - 32, h - 32, false);
    }
    function drawPhotoBig(w, h) {
      var x = 10, y = 0, pw = w - 20, ph = h - 40;
      if (prop("photo", x, y, pw, ph - 96)) {
        // Gemaltes Foto: die Bildunterschrift steht auf einem Papierstreifen darunter.
        var sw = pw - 60, sh = 78, cx = x + 30 + sw / 2, cy = y + ph - 92 + sh / 2;
        g.save(); g.translate(cx, cy); g.rotate(-0.02);
        rounded(-sw / 2, -sh / 2, sw, sh, 4, "efe6cc");
        textC(L("„Von oben nach unten:", "\"Top to bottom:"), 0, -14, 21, "3a2a1c");
        textC(L("meine drei Freunde“", "my three friends\""), 0, 14, 21, "3a2a1c");
        g.restore();
        return;
      }
      rect(x, y, pw, ph, "3a2a1c"); rect(x + 18, y + 18, pw - 36, ph - 36, "efe6cc");
      photoScene(x + 34, y + 34, pw - 68, ph - 140, true);
      textC(L("„Von oben nach unten:", "\"Top to bottom:"), x + pw / 2, y + ph - 84, 22, "3a2a1c");
      textC(L("meine drei Freunde“", "my three friends\""), x + pw / 2, y + ph - 54, 22, "3a2a1c");
    }
    function photoScene(x, y, w, h, big) {
      var k = Math.min(w, h) / 100;
      rect(x, y, w, h, "9fb7c4");
      // Aquarium unten mit Fisch, klar getrennt von der Katze darüber
      var ax = x + w * 0.12, ay = y + h * 0.76, aw = w * 0.76, ah = h * 0.22;
      rect(ax, ay, aw, ah, "4f90b8"); rectLine(ax, ay, aw, ah, "cfe8f0", 1.5 * k);
      fish([ax + aw / 2, ay + ah / 2], 9 * k);
      if (big) for (var b = 0; b < 3; b++) arc(ax + aw / 2 - 14 * k - b * 3 * k, ay + ah / 2 - 6 * k - b * 5 * k, (1.5 + b) * k * 0.6, 0, TAU, [1, 1, 1, 0.7], 1);
      // Junge: Eule auf der Schulter (oben), Katze auf dem Schoß (Mitte)
      var head = [x + w * 0.5, y + h * 0.2];
      rounded(head[0] - 20 * k, head[1] + 11 * k, 40 * k, 36 * k, 10 * k, "c0603a");
      circle(head[0], head[1], 12 * k, "f0c9a0"); arc(head[0], head[1], 12 * k, Math.PI, TAU, "5a3a1a", 5 * k);
      owl([head[0] + 23 * k, head[1] + 4 * k], 8 * k, 0);
      cat([head[0], head[1] + 40 * k], 9 * k);
    }
    function drawFigure(w, h, a) {
      var base = [w / 2, h - 4];
      // Weicher Standschatten auf dem Regalbrett
      for (var i = 0; i < 3; i++) rect(base[0] - 26 + i * 4, h - 5, 52 - i * 8, 4, [0, 0, 0, 0.12]);
      if (a === "cat") {
        g.save(); g.translate(Math.sin(s.catWiggle * 30) * 3 * s.catWiggle, 0);
        if (!prop("fig_cat", 0, 0, w, h)) cat([base[0], base[1] - 30], 26);
        g.restore();
      } else if (a === "owl") {
        if (propImg("fig_owl")) {
          // Die gemalte Eule nickt zur Seite, statt den Kopf zu drehen.
          g.save(); g.translate(base[0], base[1]); g.rotate(Math.sin(s.owlTurn * Math.PI) * 0.16);
          prop("fig_owl", -base[0], -base[1], w, h);
          g.restore();
        } else owl([base[0], base[1] - 34], 26, s.owlTurn);
      } else {
        if (!prop("fig_fish", 0, 0, w, h)) {
          rect(base[0] - 30, base[1] - 60, 60, 60, [0.6, 0.85, 0.95, 0.5]);
          line(base[0] - 26, base[1] - 56, base[0] - 26, base[1] - 20, [1, 1, 1, 0.35], 3);
          fish([base[0], base[1] - 28], 20);
        }
        if (s.bubbles > 0) for (var b = 0; b < 3; b++) arc(base[0] + 8 + b * 4, base[1] - 48 - (1 - s.bubbles) * 30 - b * 10, 3 + b, 0, TAU, [1, 1, 1, s.bubbles], 1.5);
      }
    }
    function drawDrawer(w, h) {
      if (flag("drawer")) {
        if (!prop("drawer_open", 0, 0, w, h)) { rect(0, 0, w, h, "2a1d12"); rect(0, h - 16, w, 16, "8a6440"); }
        if (!flag("uv_taken")) icon("uv_lamp", w / 2, h / 2 - 6, 70);
      } else if (!prop("drawer_closed", 0, 0, w, h)) {
        rect(0, 0, w, h, "8a6440"); rectLine(6, 6, w - 12, h - 12, "7a5636", 2);
        circle(w / 2, h / 2 - 6, 6, "222222"); rect(w / 2 - 2, h / 2 - 2, 4, 14, "222222");
      }
    }
    function drawPlant(w, h) {
      if (prop("plant", 0, 0, w, h)) return;
      poly([[20, h - 70], [w - 20, h - 70], [w - 32, h], [32, h]], "b0603a");
      rect(14, h - 80, w - 28, 14, "c0704a");
      for (var i = 0; i < 7; i++) {
        var a = -Math.PI / 2 + (i - 3) * 0.32, len = 60 + (i % 2) * 18, tx = w / 2 + Math.cos(a) * len, ty = h - 78 + Math.sin(a) * len;
        line(w / 2, h - 78, tx, ty, "3d7a3a", 10); circle(tx, ty, 8, "4f9a48");
      }
    }
    function drawDial(w, h, i) {
      if (s.safeOpen > 0.05) return;
      if (!prop("dial", 0, 0, w, h)) {
        rounded(0, 0, w, h, 8, "33373b");
        rounded(6, 20, w - 12, 42, 4, "e8e2d0");
        rect(6, 20, w - 12, 6, [0, 0, 0, 0.14]); rect(6, 56, w - 12, 6, [0, 0, 0, 0.1]);
        var mx = w / 2;
        poly([[mx - 6, 14], [mx + 6, 14], [mx, 6]], "aaaaaa"); poly([[mx - 6, 68], [mx + 6, 68], [mx, 76]], "aaaaaa");
      }
      textC(String(s.dials[i]), w / 2, 41, 30, "1a1a1a");
    }
    function drawSnail() {
      if (!flag("card") && !r.done) return;
      var m = [470, 520], c = [1, 1, 1, 0.7];
      for (var i = 0; i < 3; i++) arc(m[0], m[1], 26 - i * 8, 0, TAU * 0.9, c, 2.5);
      line(m[0] - 26, m[1] + 22, m[0] + 34, m[1] + 22, c, 3); line(m[0] + 30, m[1] + 22, m[0] + 38, m[1] - 4, c, 2.5);
      textC(String(SNAIL_DIGIT), m[0], m[1] + 60, 32, c);
    }

    /* --- Spielhand: Topf → Schlüssel → Schublade → Lampe → Figuren anleuchten → Räder → Griff → Karte --- */
    function slotPoint(id) {
      var i = tools.concat(r.inv).indexOf(id), el = document.querySelectorAll("#inv .slot")[i];
      if (i < 0 || !el) return null;
      var b = cv.getBoundingClientRect(), e = el.getBoundingClientRect();
      if (!b.width) return null;
      var x = (e.left + e.width / 2 - b.left) / b.width * W, y = (e.top + e.height / 2 - b.top) / b.height * H;
      return [clamp(x, 40, W - 40), clamp(y, 40, H - 40)];
    }
    function uvFound() { return ANIMALS.filter(function (a) { return r.has("uv_" + a); }).length; }
    var DRAWER_C = [DRAWER[0] + DRAWER[2] / 2, DRAWER[1] + DRAWER[3] / 2];
    r.guide = function () {
      if (!flag("plant_moved")) return { kind: "drag", from: [PLANT_X + 55, 420], to: [PLANT_X - 65, 420] };
      if (!flag("key_taken")) return { kind: "tap", from: KEY_AT };
      if (!flag("drawer")) { var k = slotPoint("key_small"); return k ? { kind: "drag", from: k, to: DRAWER_C } : null; }
      if (!flag("uv_taken")) return { kind: "tap", from: DRAWER_C };
      if (uvFound() < 3) {
        if (r.uv) return { kind: "drag", from: [FIG_X[0], SHELF_Y + 22], to: [FIG_X[2], SHELF_Y + 22] };
        var u = slotPoint("uv_lamp"); return u ? { kind: "tap", from: u } : null;
      }
      if (r.uv) return { kind: "tap", from: [W - 65, 32] };
      if (s.safeOpen > 0.6 && !flag("card")) return { kind: "tap", from: [SAFE[0] + 100, SAFE[1] + 105] };
      if (s.safeOpen > 0) return null;
      if (!s.turned) return { kind: "tap", from: [SAFE[0] + 46, SAFE[1] + 56 + 24] };
      if (codeOk()) return { kind: "tap", from: [SAFE[0] + 100, SAFE[1] + 168] };
      return null;
    };
    r.hintStart = L("Der Hausmeister hat etwas versteckt … Zieh den Blumentopf zur Seite!", "The caretaker hid something … Drag the flower pot aside!");
  }
