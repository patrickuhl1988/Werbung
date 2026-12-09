/**
 * Baut die drei Helden-Anzeigen für Würfel Dungeon (Dice Dungeon), je eine einzelne HTML-Datei ohne Netzwerkzugriffe:
 *
 *   node playables/src/wuerfel-dungeon-helden/build.cjs ["C:/Claude/Würfel Dungeon"]
 *     -> playables/wuerfel-dungeon-waechter.html    Wächter: Upgrade „Eherne Mauer“, Schildstoß, Moosgolem → Eisenmaul
 *        playables/wuerfel-dungeon-wanderer.html    Wanderer: Alles auf Angriff, Glückswurf, Rostratte → Flüsterling → Würfelfresser
 *        playables/wuerfel-dungeon-heldenwahl.html  Heldenwahl (Wächter oder Wanderer) → Finale gegen das Auge der Sechs
 *
 * Aus dem Spielprojekt: Gegnerwerte (godot/data/game-data.json), alle Spielbegriffe in neun Sprachen (game-data.json,
 * godot/data/locales), Kampfbildschirm (godot/art/kampf-redesign: Mondhalle, Plaketten, Karten, Felder, Knöpfe, Symbole), Heldenwahl-Bild (godot/art/concept-ui/heroes-v5.png),
 * App-Symbol, Schriften Cinzel und Inter, Klänge (godot/audio/sfx, experience, actions) und die prozedurale Kampf- und
 * Bossmusik aus audio.js (render-music.cjs). Die Figuren in sprites/ sind aus den 3D-Modellen gerendert
 * (godot/tests/playable_render_helden.gd). Braucht ffmpeg (libmp3lame, libwebp) im PATH.
 */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const GAME = process.argv[2] || 'C:/Claude/Würfel Dungeon';
const HERE = __dirname;
const OUT_DIR = path.resolve(HERE, '..', '..');
const LANGS = ['de', 'en', 'fr', 'it', 'es', 'th', 'ko', 'ja', 'zh'];
const MUSIC_DIR = path.join(os.tmpdir(), 'wd-helden-music');

/** Die drei Anzeigen. script[n] = geführter n-ter Zug eines Kampfes (erster Wurf fest, Hinweise, Hand). */
const VARIANTS = [
  {
    key: 'waechter', file: 'wuerfel-dungeon-waechter.html', hero: 'warden', upgrade: 'shieldCarryover',
    fights: [
      { id: 'golem', room: 2, startStep: 1, script: {
        1: { roll: [5, 5, 2, 2, 2], hint: 'w1', slot: 'shield' },
        2: { roll: [6, 6, 6, 6, 3], hint: 'w3', ability: true, abilityHint: 'w2', after: 'w3', slot: 'attack' } } },
      { id: 'maw', room: 4, startStep: 1, startHp: 48 },
    ],
  },
  {
    key: 'wanderer', file: 'wuerfel-dungeon-wanderer.html', hero: 'wanderer',
    fights: [
      { id: 'rat', room: 1, script: { 1: { roll: [6, 6, 6, 3, 1], hint: 'a1', slot: 'attack' } } },
      { id: 'wisp', room: 2, script: {
        1: { roll: [2, 3, 4, 5, 5], hint: 'a2', ability: true, abilityHint: 'a2', pick: 4, pickFace: 6, pickHint: 'a3', after: 'a4', slot: 'attack' } } },
      { id: 'eater', room: 4, startHp: 52 },
    ],
  },
  {
    key: 'heldenwahl', file: 'wuerfel-dungeon-heldenwahl.html', hero: 'choose',
    fights: [{ id: 'eye', room: 9, startHp: 58, script: { 1: { roll: [6, 6, 6, 6, 2], hint: 'c2', slot: 'attack' } } }],
  },
];
/** Kampfbildschirm des Spiels (Kampf-Redesign 12/2026): Grafiken aus godot/art/kampf-redesign, Name in der Anzeige → Datei. */
const KR = 'godot/art/kampf-redesign/';
const UI = {
  kopf: 'panel-kopfleiste', me: 'panel-spieler', foe: 'panel-gegner', foeB: 'panel-gegner-boss', int: 'panel-absicht', intB: 'panel-absicht-boss',
  chip: 'chip-status', badge: 'badge-boss', minus: 'badge-minus', quad: 'knopf-quadrat_normal', quadP: 'knopf-quadrat_gedrueckt',
  kn: 'karte-kombo_normal', ksel: 'karte-kombo_ausgewaehlt', katk: 'karte-kombo_angriff', ksh: 'karte-kombo_schild', kheal: 'karte-kombo_heilung', koff: 'karte-kombo_deaktiviert',
  fa: 'feld-angriff_normal', faS: 'feld-angriff_ausgewaehlt', faD: 'feld-angriff_deaktiviert', fs: 'feld-schild_normal', fsS: 'feld-schild_ausgewaehlt', fsD: 'feld-schild_deaktiviert',
  fh: 'feld-heilung_normal', fhS: 'feld-heilung_ausgewaehlt', fhD: 'feld-heilung_deaktiviert',
  roll: 'knopf-wuerfeln_normal', rollP: 'knopf-wuerfeln_gedrueckt', rollD: 'knopf-wuerfeln_deaktiviert',
  lbg: 'leiste-hintergrund', lme: 'leiste-spieler', lfoe: 'leiste-gegner', hatch: 'leiste-schraffur', orn: 'trennlinie-ornament', pop: 'popup-fenster',
};
const ICONS = ['angriff', 'angriff-schwer', 'schild', 'heilung', 'block', 'muenze', 'buch', 'raute', 'gift', 'fluch', 'schwach', 'stern', 'wuerfel', 'halten', 'schloss'];

/** Spielbegriffe: Schlüssel in game-data.json (de/en) und englischer Quelltext für locales/<lang>.json. */
const OFFICIAL = {
  room: ['room', 'Room {n}/10'],
  bossRoom: ['banner.boss', 'ROOM {n} · BOSS'],
  cleared: ['banner.roomCleared', 'ROOM {n} CLEARED'],
  you: ['you', 'You'],
  attack: ['attack', 'Attack'],
  shield: ['shield', 'Shield'],
  heal: ['heal', 'Heal'],
  reroll: ['reroll', 'Reroll ({n})'],
  endTurn: ['endTurn', 'End Turn'],
  nextTurn: ['nextTurn', 'Next turn'],
  where: ['hintWhere', 'Where to? Attack, Shield or Heal'],
  roar: ['roar', 'Roars'],
  roarSub: ['roarSub', 'gathering power'],
  curse: ['intent.curse', 'Curse'],
  weaken: ['intent.weaken', 'Weaken'],
  poison: ['intent.poison', 'Poison'],
  fBlocked: ['float.blocked', 'Blocked!'],
  fCurse: ['float.curse', 'Curse!'],
  fWeak: ['float.weak', 'Weakened!'],
  fPoison: ['float.poison', 'Poison!'],
  victory: ['end.win', 'Victory!'],
  fell: ['end.lose', 'You Fell'],
  tagline: ['tagline', '5 dice. 10 rooms. One fate.'],
  pasch: ['combos.pasch', 'Pair'],
  drilling: ['combos.drilling', 'Triple'],
  vierling: ['combos.vierling', 'Four of a Kind'],
  fuenfling: ['combos.fuenfling', 'Five of a Kind'],
  kstrasse: ['combos.kstrasse', 'Small Straight'],
  gstrasse: ['combos.gstrasse', 'Large Straight'],
  fullhouse: ['combos.fullhouse', 'Full House'],
  bVierling: ['banner.vierling', 'FOUR OF A KIND!'],
  bFuenfling: ['banner.fuenfling', 'FIVE OF A KIND!'],
  bGstrasse: ['banner.gstrasse', 'LARGE STRAIGHT!'],
};
const ENEMIES = ['golem', 'maw', 'rat', 'wisp', 'eater', 'eye'];

/** Store-Namen wie im Play-Eintrag (docs/store/listings-current.json, ohne Suchbegriff-Zusatz). */
const STORE_NAME = { de: 'Würfel Dungeon', en: 'Dice Dungeon', fr: 'Donjon des Dés', it: 'Dungeon dei Dadi', es: 'Mazmorra de Dados', th: 'ดันเจี้ยนลูกเต๋า', ko: '주사위 던전', ja: 'ダイスダンジョン', zh: '骰子地牢' };

/** Texte nur für die Anzeige. {fullhouse}, {vierling} … setzt die Anzeige mit den Spielbegriffen der Sprache ein. */
const AD = {
  de: { noCombo: 'Keine Kombo – halte Würfel und würfle neu.', stuck: 'Keine Kombo mehr – Zug beenden.', autoEnd: 'Zug endet …', enemyTo: 'Gegner → {n}', noHit: 'Kein Treffer', hitFor: 'Treffer −{n}', hpTo: 'LP → {n}', allIn: 'Alles auf Angriff: +20 %', heals: 'heilt', blocks: 'blockt', retry: 'Revanche', again: 'Noch einmal', cta: 'Jetzt spielen', adLabel: 'Spielbare Anzeige · JOCULUS', soundOn: 'Ton an', soundOff: 'Ton aus',
    passiveWarden: '+3 Schutz zu Kampfbeginn. Schildstoß: Schutz wird zu doppeltem Angriff.', passiveWanderer: 'Alles auf Angriff: +20 %. Glückswurf: einen Würfel neu werfen.', abWarden: 'Schildstoß', abWanderer: 'Glückswurf', abWardenDesc: 'Schutz → Angriff', abWandererDesc: '1 Würfel neu', powerOn: '+{n} Angriff', pickDie: 'Tippe einen Würfel – er wird neu geworfen.', kept: '{n} Schild bleibt',
    w1: '{fullhouse}! Ab ins Schild – der Golem holt aus.', w2: 'Schildstoß! Dein Schutz wird zu doppeltem Angriff.', w3: '{vierling}! Jetzt zuschlagen!', a1: '{drilling}! Alles auf Angriff: +20 %.', a2: 'Fast eine {gstrasse}! Nutze den Glückswurf.', a3: 'Tippe die zweite 5.', a4: '{gstrasse}! Alles auf Angriff!', chooseSub: 'Der Endboss wartet. Wer bringt ihn zu Fall?', c2: '{vierling}! Gib ihm den Rest.', luckHint: 'Glückswurf: Wirf einen einzelnen Würfel neu.', endText: 'Wächter oder Wanderer – 10 Räume, Bosse, Upgrades und dein eigenes Lager warten in der App.', loseText: 'Knapp! Noch ein Versuch?' },
  en: { noCombo: 'No combo – hold dice and reroll.', stuck: 'No combo left – end your turn.', autoEnd: 'Turn ends …', enemyTo: 'Enemy → {n}', noHit: 'No hit', hitFor: 'Hit −{n}', hpTo: 'HP → {n}', allIn: 'All-in attack: +20%', heals: 'heals', blocks: 'blocks', retry: 'Rematch', again: 'Play again', cta: 'Play now', adLabel: 'Playable ad · JOCULUS', soundOn: 'Sound on', soundOff: 'Sound off',
    passiveWarden: '+3 shield at battle start. Shield Bash: shield becomes double attack.', passiveWanderer: 'All-in attack: +20%. Lucky Roll: reroll one die.', abWarden: 'Shield Bash', abWanderer: 'Lucky Roll', abWardenDesc: 'Shield → attack', abWandererDesc: 'Reroll 1 die', powerOn: '+{n} attack', pickDie: 'Tap a die – it gets rerolled.', kept: '{n} shield kept',
    w1: '{fullhouse}! Into the shield – the golem winds up.', w2: 'Shield Bash! Your shield becomes double attack.', w3: '{vierling}! Strike now!', a1: '{drilling}! All-in attack: +20%.', a2: 'Almost a {gstrasse}! Use your Lucky Roll.', a3: 'Tap the second 5.', a4: '{gstrasse}! All-in attack!', chooseSub: 'The final boss awaits. Who will bring it down?', c2: '{vierling}! Finish it off.', luckHint: 'Lucky Roll: reroll a single die.', endText: 'Warden or Wanderer – 10 rooms, bosses, upgrades and your own camp await in the app.', loseText: 'So close! One more try?' },
  fr: { noCombo: 'Aucune combinaison – garde des dés et relance.', stuck: 'Plus de combinaison – fin du tour.', autoEnd: 'Fin du tour …', enemyTo: 'Ennemi → {n}', noHit: 'Aucun dégât', hitFor: 'Dégâts −{n}', hpTo: 'PV → {n}', allIn: 'Tout en attaque : +20 %', heals: 'se soigne', blocks: 'bloque', retry: 'Revanche', again: 'Rejouer', cta: 'Jouer maintenant', adLabel: 'Publicité jouable · JOCULUS', soundOn: 'Son activé', soundOff: 'Son coupé',
    passiveWarden: '+3 bouclier en début de combat. Coup de bouclier : le bouclier devient une double attaque.', passiveWanderer: 'Tout en attaque : +20 %. Lancer chanceux : relance un dé.', abWarden: 'Coup de bouclier', abWanderer: 'Lancer chanceux', abWardenDesc: 'Bouclier → attaque', abWandererDesc: 'Relance 1 dé', powerOn: '+{n} attaque', pickDie: 'Touche un dé : il sera relancé.', kept: '{n} bouclier conservé',
    w1: '{fullhouse} ! Mets-le au bouclier – le golem prépare son coup.', w2: 'Coup de bouclier ! Ton bouclier devient une double attaque.', w3: '{vierling} ! Frappe maintenant !', a1: '{drilling} ! Tout en attaque : +20 %.', a2: 'Presque une {gstrasse} ! Utilise ton lancer chanceux.', a3: 'Touche le deuxième 5.', a4: '{gstrasse} ! Tout en attaque !', chooseSub: 'Le boss final t’attend. Qui le fera tomber ?', c2: '{vierling} ! Achève-le.', luckHint: 'Lancer chanceux : relance un seul dé.', endText: 'Gardien ou Voyageur – 10 salles, des boss, des améliorations et ton propre camp t’attendent dans l’app.', loseText: 'Presque ! Encore un essai ?' },
  it: { noCombo: 'Nessuna combo – tieni dei dadi e rilancia.', stuck: 'Nessuna combo – termina il turno.', autoEnd: 'Fine turno …', enemyTo: 'Nemico → {n}', noHit: 'Nessun danno', hitFor: 'Danno −{n}', hpTo: 'PV → {n}', allIn: 'Tutto in attacco: +20%', heals: 'si cura', blocks: 'blocca', retry: 'Rivincita', again: 'Gioca ancora', cta: 'Gioca ora', adLabel: 'Annuncio giocabile · JOCULUS', soundOn: 'Suono sì', soundOff: 'Suono no',
    passiveWarden: '+3 scudo a inizio combattimento. Colpo di scudo: lo scudo diventa attacco doppio.', passiveWanderer: 'Tutto in attacco: +20%. Tiro fortunato: rilancia un dado.', abWarden: 'Colpo di scudo', abWanderer: 'Tiro fortunato', abWardenDesc: 'Scudo → attacco', abWandererDesc: 'Rilancia 1 dado', powerOn: '+{n} attacco', pickDie: 'Tocca un dado: verrà rilanciato.', kept: '{n} scudo conservato',
    w1: '{fullhouse}! Mettilo nello scudo – il golem sta caricando.', w2: 'Colpo di scudo! Il tuo scudo diventa attacco doppio.', w3: '{vierling}! Colpisci ora!', a1: '{drilling}! Tutto in attacco: +20%.', a2: 'Quasi una {gstrasse}! Usa il tiro fortunato.', a3: 'Tocca il secondo 5.', a4: '{gstrasse}! Tutto in attacco!', chooseSub: 'Il boss finale ti aspetta. Chi lo abbatterà?', c2: '{vierling}! Dagli il colpo di grazia.', luckHint: 'Tiro fortunato: rilancia un solo dado.', endText: 'Guardiano o Viandante – 10 stanze, boss, potenziamenti e il tuo accampamento ti aspettano nell’app.', loseText: 'Per un pelo! Riprovi?' },
  es: { noCombo: 'Sin combo: guarda dados y relanza.', stuck: 'Sin combos: termina el turno.', autoEnd: 'Fin del turno …', enemyTo: 'Enemigo → {n}', noHit: 'Sin daño', hitFor: 'Daño −{n}', hpTo: 'PV → {n}', allIn: 'Todo al ataque: +20 %', heals: 'se cura', blocks: 'bloquea', retry: 'Revancha', again: 'Jugar de nuevo', cta: 'Jugar ahora', adLabel: 'Anuncio jugable · JOCULUS', soundOn: 'Sonido sí', soundOff: 'Sonido no',
    passiveWarden: '+3 de escudo al empezar el combate. Golpe de escudo: el escudo se vuelve doble ataque.', passiveWanderer: 'Todo al ataque: +20 %. Tirada afortunada: relanza un dado.', abWarden: 'Golpe de escudo', abWanderer: 'Tirada afortunada', abWardenDesc: 'Escudo → ataque', abWandererDesc: 'Relanza 1 dado', powerOn: '+{n} ataque', pickDie: 'Toca un dado: se volverá a lanzar.', kept: 'Se mantienen {n} de escudo',
    w1: '¡{fullhouse}! Al escudo: el gólem va a golpear.', w2: '¡Golpe de escudo! Tu escudo se vuelve doble ataque.', w3: '¡{vierling}! ¡Ataca ahora!', a1: '¡{drilling}! Todo al ataque: +20 %.', a2: '¡Casi una {gstrasse}! Usa la tirada afortunada.', a3: 'Toca el segundo 5.', a4: '¡{gstrasse}! ¡Todo al ataque!', chooseSub: 'El jefe final te espera. ¿Quién lo derribará?', c2: '¡{vierling}! Remátalo.', luckHint: 'Tirada afortunada: relanza un solo dado.', endText: 'Guardián o Caminante: 10 salas, jefes, mejoras y tu propio campamento te esperan en la app.', loseText: '¡Por poco! ¿Otro intento?' },
  th: { noCombo: 'ไม่มีคอมโบ – เก็บลูกเต๋าแล้วทอยใหม่', stuck: 'ไม่มีคอมโบแล้ว – จบเทิร์น', autoEnd: 'กำลังจบเทิร์น …', enemyTo: 'ศัตรู → {n}', noHit: 'ไม่โดน', hitFor: 'โดน −{n}', hpTo: 'HP → {n}', allIn: 'โจมตีทั้งหมด: +20%', heals: 'ฟื้นพลัง', blocks: 'ป้องกัน', retry: 'แก้มือ', again: 'เล่นอีกครั้ง', cta: 'เล่นเลย', adLabel: 'โฆษณาแบบเล่นได้ · JOCULUS', soundOn: 'เปิดเสียง', soundOff: 'ปิดเสียง',
    passiveWarden: '+3 โล่เมื่อเริ่มการต่อสู้ กระแทกโล่: เปลี่ยนโล่เป็นพลังโจมตีสองเท่า', passiveWanderer: 'โจมตีทั้งหมด: +20% ทอยนำโชค: ทอยลูกเต๋าใหม่หนึ่งลูก', abWarden: 'กระแทกโล่', abWanderer: 'ทอยนำโชค', abWardenDesc: 'โล่ → โจมตี', abWandererDesc: 'ทอยใหม่ 1 ลูก', powerOn: '+{n} โจมตี', pickDie: 'แตะลูกเต๋าหนึ่งลูกเพื่อทอยใหม่', kept: 'โล่คงเหลือ {n}',
    w1: '{fullhouse}! ใส่โล่เลย – โกเลมกำลังจะโจมตี', w2: 'กระแทกโล่! โล่ของคุณกลายเป็นพลังโจมตีสองเท่า', w3: '{vierling}! โจมตีเลย!', a1: '{drilling}! โจมตีทั้งหมด: +20%', a2: 'เกือบได้ {gstrasse}! ใช้ทอยนำโชค', a3: 'แตะเลข 5 ลูกที่สอง', a4: '{gstrasse}! โจมตีทั้งหมด!', chooseSub: 'บอสสุดท้ายรออยู่ ใครจะล้มมันได้?', c2: '{vierling}! ปิดฉากเลย', luckHint: 'ทอยนำโชค: ทอยลูกเต๋าใหม่หนึ่งลูก', endText: 'ผู้พิทักษ์หรือนักเดินทาง – 10 ห้อง บอส อัปเกรด และแคมป์ของคุณรออยู่ในแอป', loseText: 'เกือบแล้ว! ลองอีกครั้ง?' },
  ko: { noCombo: '족보 없음 – 주사위를 고정하고 다시 굴리세요.', stuck: '족보가 없어요 – 턴을 끝내세요.', autoEnd: '턴 종료 중 …', enemyTo: '적 → {n}', noHit: '피해 없음', hitFor: '피해 −{n}', hpTo: 'HP → {n}', allIn: '전부 공격: +20%', heals: '회복', blocks: '방어', retry: '재도전', again: '다시 하기', cta: '지금 플레이', adLabel: '플레이 가능한 광고 · JOCULUS', soundOn: '소리 켜기', soundOff: '소리 끄기',
    passiveWarden: '전투 시작 시 방어 +3. 방패 강타: 방어가 두 배 공격으로.', passiveWanderer: '전부 공격: +20%. 행운의 굴림: 주사위 하나 다시 굴리기.', abWarden: '방패 강타', abWanderer: '행운의 굴림', abWardenDesc: '방어 → 공격', abWandererDesc: '주사위 1개 다시', powerOn: '공격 +{n}', pickDie: '주사위 하나를 누르면 다시 굴려요.', kept: '방어 {n} 유지',
    w1: '{fullhouse}! 방어에 넣으세요 – 골렘이 공격을 준비해요.', w2: '방패 강타! 방어가 두 배 공격이 돼요.', w3: '{vierling}! 지금 공격!', a1: '{drilling}! 전부 공격: +20%.', a2: '{gstrasse}까지 하나! 행운의 굴림을 쓰세요.', a3: '두 번째 5를 누르세요.', a4: '{gstrasse}! 전부 공격!', chooseSub: '최종 보스가 기다려요. 누가 쓰러뜨릴까요?', c2: '{vierling}! 마무리하세요.', luckHint: '행운의 굴림: 주사위 하나만 다시 굴려요.', endText: '수호자 또는 방랑자 – 10개의 방, 보스, 업그레이드와 나만의 캠프가 앱에서 기다려요.', loseText: '아깝다! 한 번 더?' },
  ja: { noCombo: '役なし – ダイスをキープして振り直そう。', stuck: '役がない – ターン終了。', autoEnd: 'ターン終了 …', enemyTo: '敵 → {n}', noHit: 'ノーダメージ', hitFor: 'ダメージ −{n}', hpTo: 'HP → {n}', allIn: '全力攻撃：+20%', heals: '回復', blocks: '防御', retry: 'リベンジ', again: 'もう一度', cta: '今すぐプレイ', adLabel: 'プレイアブル広告 · JOCULUS', soundOn: 'サウンドオン', soundOff: 'サウンドオフ',
    passiveWarden: '戦闘開始時に防御+3。シールドバッシュ：防御が2倍の攻撃に。', passiveWanderer: '全力攻撃：+20%。ラッキーロール：ダイスを1つ振り直す。', abWarden: 'シールドバッシュ', abWanderer: 'ラッキーロール', abWardenDesc: '防御 → 攻撃', abWandererDesc: '1個振り直し', powerOn: '攻撃+{n}', pickDie: 'ダイスを1つタップすると振り直します。', kept: '防御{n}を維持',
    w1: '{fullhouse}！防御へ – ゴーレムが攻撃の構え。', w2: 'シールドバッシュ！防御が2倍の攻撃に。', w3: '{vierling}！今だ、攻撃！', a1: '{drilling}！全力攻撃：+20%。', a2: 'あと少しで{gstrasse}！ラッキーロールを使おう。', a3: '2つ目の5をタップ。', a4: '{gstrasse}！全力攻撃！', chooseSub: '最後のボスが待っている。倒すのは誰だ？', c2: '{vierling}！とどめを刺せ。', luckHint: 'ラッキーロール：ダイスを1つだけ振り直す。', endText: '守護者か旅人か – 10の部屋、ボス、アップグレード、自分の拠点がアプリで待っています。', loseText: '惜しい！もう一回？' },
  zh: { noCombo: '没有组合——保留骰子后重掷。', stuck: '没有组合了——结束回合。', autoEnd: '回合结束中 …', enemyTo: '敌人 → {n}', noHit: '未受伤', hitFor: '受伤 −{n}', hpTo: '生命 → {n}', allIn: '全力攻击：+20%', heals: '治疗', blocks: '格挡', retry: '复仇', again: '再玩一次', cta: '立即游玩', adLabel: '可试玩广告 · JOCULUS', soundOn: '开启声音', soundOff: '关闭声音',
    passiveWarden: '战斗开始时护盾 +3。盾击：护盾化为双倍攻击。', passiveWanderer: '全力攻击：+20%。幸运一掷：重掷一颗骰子。', abWarden: '盾击', abWanderer: '幸运一掷', abWardenDesc: '护盾 → 攻击', abWandererDesc: '重掷 1 颗', powerOn: '攻击 +{n}', pickDie: '点击一颗骰子即可重掷。', kept: '保留 {n} 护盾',
    w1: '{fullhouse}！放进护盾——石像要出手了。', w2: '盾击！护盾化为双倍攻击。', w3: '{vierling}！马上出击！', a1: '{drilling}！全力攻击：+20%。', a2: '差一点就是{gstrasse}！用幸运一掷。', a3: '点击第二颗 5。', a4: '{gstrasse}！全力攻击！', chooseSub: '最终首领在等你。谁来击败它？', c2: '{vierling}！给它最后一击。', luckHint: '幸运一掷：只重掷一颗骰子。', endText: '守护者还是旅人——10 个房间、首领、升级和你自己的营地都在应用里等你。', loseText: '就差一点！再来一次？' },
};

/** Klänge des Spiels: Name in der Anzeige → Datei unter godot/audio. */
const SOUNDS = {
  common: {
    'dice-shake-1': 'sfx/dice-shake-1.ogg', 'dice-shake-2': 'sfx/dice-shake-2.ogg', 'dice-shake-3': 'sfx/dice-shake-3.ogg',
    'dice-land-1': 'sfx/dice-land-1.ogg', 'dice-land-2': 'sfx/dice-land-2.ogg', 'dice-land-3': 'sfx/dice-land-3.ogg',
    'dice-grab-1': 'sfx/dice-grab-1.ogg', 'dice-grab-2': 'sfx/dice-grab-2.ogg', 'ui-tap': 'sfx/ui-tap.ogg', 'ui-confirm': 'sfx/ui-confirm.ogg',
    'assign-attack': 'sfx/assign-attack.ogg', 'assign-shield': 'sfx/assign-shield.ogg', 'assign-heal': 'sfx/assign-heal.ogg',
    'combo-1': 'sfx/combo-1.ogg', 'combo-2': 'sfx/combo-2.ogg', 'combo-3': 'sfx/combo-3.ogg', 'combo-4': 'sfx/combo-4.ogg', 'combo-5': 'sfx/combo-5.ogg', epic: 'sfx/epic.ogg',
    'hit-1': 'experience/hit-1.ogg', 'hit-2': 'experience/hit-2.ogg', 'hit-3': 'experience/hit-3.ogg', 'hit-4': 'experience/hit-4.ogg',
    shield: 'experience/shield.ogg', block: 'experience/block.ogg', 'heal-2': 'experience/heal-2.ogg', kill: 'experience/kill.ogg', win: 'experience/win.ogg', lose: 'sfx/lose.ogg',
    'shield-break': 'actions/shield-break.wav', 'landing-heavy': 'actions/landing-heavy.wav', takeoff: 'actions/takeoff.wav',
    roar: 'sfx/roar.ogg', 'roar-boss': 'sfx/roar-boss.ogg', phase2: 'sfx/phase2.ogg', curse: 'sfx/curse.ogg', 'poison-tick': 'sfx/poison-tick.ogg', weaken: 'sfx/weaken.ogg',
    upgrade: 'sfx/upgrade.ogg', achievement: 'sfx/achievement.ogg',
  },
  enemy: { golem: 'enemy-heavy', eater: 'enemy-heavy', maw: 'enemy-maw', eye: 'enemy-flight', wisp: 'enemy-flight', rat: 'enemy-rush' },
  warden: { 'warden-shield': 'actions/warden-shield.wav', 'warden-swing': 'actions/warden-swing.wav', 'warden-ability': 'actions/warden-ability.wav' },
  wanderer: { 'sword-1': 'actions/sword-1.wav', 'sword-2': 'actions/sword-2.wav', 'sword-3': 'actions/sword-3.wav', 'sword-4': 'actions/sword-4.wav', 'wanderer-ability': 'actions/wanderer-ability.wav' },
};

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-helden-'));
const ffmpeg = (args, out) => { execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...args, out]); return fs.readFileSync(out); };
const dataUri = (mime, buf) => `data:${mime};base64,${buf.toString('base64')}`;
const game = (p) => path.join(GAME, p);
const pick = (obj, dotted) => dotted.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
const readJson = (p) => JSON.parse(fs.readFileSync(game(p), 'utf8'));

function strings(data) {
  const polish = readJson('godot/data/locales/polish.json'), conceptUi = readJson('godot/data/locales/concept-ui.json');
  const up = data.upgrades.find((u) => u.key === 'shieldCarryover');
  const [upEn, upDescEn] = data.translations.en.upgrades.shieldCarryover;
  const out = {};
  for (const lang of LANGS) {
    const t = { title: STORE_NAME[lang], ...AD[lang] };
    const locale = ['de', 'en'].includes(lang) ? null : readJson(`godot/data/locales/${lang}.json`);
    for (const [key, [dataKey, english]] of Object.entries(OFFICIAL)) {
      const value = locale ? locale[english] : pick(data.translations[lang], dataKey);
      if (typeof value !== 'string' || !value) throw new Error(`Spielbegriff fehlt: ${lang} ${key} (${english})`);
      t[key] = value;
    }
    for (const id of ENEMIES) {
      const en = data.translations.en.enemies[id][0];
      const value = lang === 'de' ? data.enemies.find((e) => e.id === id).name : lang === 'en' ? en : locale[en];
      if (!value) throw new Error(`Gegnername fehlt: ${lang} ${id}`);
      t['enemy_' + id] = value;
    }
    t.heroWarden = lang === 'de' ? 'Wächter' : lang === 'en' ? 'Warden' : polish[lang].Warden;
    t.heroWanderer = lang === 'de' ? 'Wanderer' : lang === 'en' ? 'Wanderer' : polish[lang].Wanderer;
    t.choose = lang === 'de' ? 'Wähle deinen Helden' : lang === 'en' ? 'Choose your hero' : conceptUi[lang]['Choose your hero'];
    t.upName = lang === 'de' ? up.name : lang === 'en' ? upEn : locale[upEn];
    t.upDesc = lang === 'de' ? up.desc : lang === 'en' ? upDescEn : locale[upDescEn];
    for (const key of ['heroWarden', 'heroWanderer', 'choose', 'upName', 'upDesc']) if (!t[key]) throw new Error(`Spielbegriff fehlt: ${lang} ${key}`);
    for (const key of Object.keys(AD.de)) if (!t[key]) throw new Error(`Anzeigentext fehlt: ${lang} ${key}`);
    out[lang] = t;
  }
  return out;
}

const webp = (src, name, filter, q) => dataUri('image/webp', ffmpeg(['-i', src, '-vf', filter, '-c:v', 'libwebp', '-quality', String(q)], path.join(tmp, name + '.webp')));
const sprite = (name) => dataUri('image/webp', fs.readFileSync(path.join(HERE, 'sprites', name + '.webp')));
const mp3 = (src, name, kbps, extra = [], rate = 32000) => ffmpeg(['-i', src, ...extra, '-ac', '1', '-ar', String(rate), '-c:a', 'libmp3lame', '-b:a', kbps + 'k'], path.join(tmp, name + '.mp3')).toString('base64');

function music() {
  if (!['fight', 'boss'].every((s) => fs.existsSync(path.join(MUSIC_DIR, s + '.wav')))) {
    execFileSync(process.execPath, [path.join(HERE, 'render-music.cjs'), GAME, MUSIC_DIR], { stdio: 'inherit' });
  }
  const out = {}; let len = 0;
  for (const s of ['fight', 'boss']) {
    const wav = path.join(MUSIC_DIR, s + '.wav');
    len = fs.statSync(wav).size - 44; // 16 bit stereo 44,1 kHz
    // Schleife + 0,5 s Anfang hinten anhängen: die Anzeige springt bei exakt einer Schleifenlänge zurück, egal wie viel
    // Vorlauf der MP3-Kodierer einfügt.
    out[s] = mp3(wav, 'music-' + s, 40, ['-filter_complex', '[0:a]asplit[a][b];[b]atrim=0:0.5,asetpts=PTS-STARTPTS[c];[a][c]concat=n=2:v=0:a=1']);
  }
  return { music: out, musicLen: len / 4 / 44100 };
}

function main() {
  const data = readJson('godot/data/game-data.json');
  const i18n = strings(data);
  const fonts = {
    cinzel: fs.readFileSync(game('fonts/cinzel-800-latin.woff2')).toString('base64'),
    inter: fs.readFileSync(game('fonts/inter-700-latin.woff2')).toString('base64'),
  };
  const shared = {
    icon: webp(game('godot/art/app-icon.png'), 'icon', 'scale=128:128', 86),
    'portrait-wanderer': webp(game('godot/art/concept-ui/heroes-v5.png'), 'p-wanderer', 'crop=iw/2:ih:0:0,scale=420:-1', 70),
    'portrait-warden': webp(game('godot/art/concept-ui/heroes-v5.png'), 'p-warden', 'crop=iw/2:ih:iw/2:0,scale=420:-1', 70),
  };
  // Mondhalle (bg-kampf-hoch, oberer Teil = Szene 360 × 440 pt) für alle normalen Kämpfe, Heiligtum für das Auge (bootstrap.gd fight_backdrop).
  const bgs = {
    hall: webp(game(KR + 'bg-kampf-hoch.png'), 'hall', 'crop=1080:1320:0:0,scale=600:-1', 62),
    sanctum: webp(game('godot/art/painted/sanctum.png'), 'sanctum', 'crop=ih*360/437:ih,scale=600:-1', 62),
  };
  const ui = { brett: webp(game(KR + 'wuerfelbrett.png'), 'brett', 'scale=720:-1', 72) };
  for (const [k, f] of Object.entries(UI)) ui[k] = webp(game(KR + f + '.png'), 'ui-' + k, 'null', 85);
  const icons = Object.fromEntries(ICONS.map((n) => [n, fs.readFileSync(game(`${KR}icon-${n}.svg`), 'utf8').replace(/\s+/g, ' ').trim()]));
  const sounds = {};
  const enc = (name, rel) => (sounds[name] = sounds[name] || mp3(game('godot/audio/' + rel), 'sfx-' + name, 40, ['-af', 'areverse,silenceremove=start_periods=1:start_threshold=-60dB,areverse'], 24000));
  const { music: mus, musicLen } = music();

  for (const v of VARIANTS) {
    const heroes = v.hero === 'choose' ? ['warden', 'wanderer'] : [v.hero];
    const img = { icon: shared.icon, hall: bgs.hall };
    for (const h of heroes) {
      img['portrait-' + h] = shared['portrait-' + h];
      for (const pose of h === 'warden' ? ['idle', 'cheer', 'block'] : ['idle', 'cheer']) img[`${h}-${pose}`] = sprite(`${h}-${pose}`);
    }
    const snd = {};
    for (const [name, rel] of Object.entries(SOUNDS.common)) snd[name] = enc(name, rel);
    for (const h of heroes) for (const [name, rel] of Object.entries(SOUNDS[h])) snd[name] = enc(name, rel);
    const fights = v.fights.map((f) => {
      const e = data.enemies.find((x) => x.id === f.id);
      const bg = f.id === 'eye' ? 'sanctum' : 'hall';
      img[f.id] = sprite(f.id); img[bg] = bgs[bg];
      const name = SOUNDS.enemy[f.id]; snd[name] = enc(name, `actions/${name}.wav`);
      return { ...f, bg, hp: e.hp, boss: !!e.boss, final: !!e.final, family: e.family, pattern: e.pattern, phase2: e.phase2 || null };
    });
    const V = { key: v.key, hero: v.hero, upgrade: v.upgrade || null, fights };
    // Nur die Themen, die die Anzeige spielt: Kampf-Thema für normale Gegner, Boss-Thema für Bosse.
    const music = Object.fromEntries([...new Set(fights.map((f) => (f.boss ? 'boss' : 'fight')))].map((s) => [s, mus[s]]));
    const payload = { i18n, img, ui, icons, fonts, snd, music, musicLen, V };
    const tpl = fs.readFileSync(path.join(HERE, 'template.html'), 'utf8').replace(/\r\n/g, '\n');
    if (!tpl.includes('/*__DATA__*/null')) throw new Error('Platzhalter fehlt');
    const html = tpl.replace('/*__DATA__*/null', () => JSON.stringify(payload));
    fs.writeFileSync(path.join(OUT_DIR, v.file), html);
    console.log(`playables/${v.file}: ${(html.length / 1024).toFixed(0)} KB · ${LANGS.length} Sprachen · ${Object.keys(snd).length} Klänge`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
}

main();
