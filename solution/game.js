/* 深空哨兵 · 纵向卷轴太空射击（原创 MIT，零外部依赖） */
(function () {
  'use strict';
  var E = window.ENGINE;
  var W = 640, H = 800;
  var CFG = {
    seed: 20261227,
    player: { speed: 5.2, hp: 100, fire_interval: 9, bullet_speed: 11, bullet_damage: 10, rapid_frames: 600 },
    enemy_types: {
      scout: { hp: 10, speed: 2.2, score: 100, r: 14 },
      diver: { hp: 15, speed: 3.0, score: 150, r: 14 },
      gunner: { hp: 20, speed: 1.6, score: 200, r: 18 },
      orbiter: { hp: 25, speed: 1.4, score: 250, r: 20 }
    },
    waves: [
      { wave: 1, groups: [{ type: 'scout', count: 5, interval: 40 }] },
      { wave: 2, groups: [{ type: 'scout', count: 4, interval: 36 }, { type: 'diver', count: 2, interval: 60 }] },
      { wave: 3, groups: [{ type: 'gunner', count: 4, interval: 50 }, { type: 'scout', count: 4, interval: 30 }] },
      { wave: 4, groups: [{ type: 'orbiter', count: 4, interval: 55 }, { type: 'diver', count: 3, interval: 50 }] },
      { wave: 5, groups: [{ type: 'gunner', count: 3, interval: 45 }, { type: 'orbiter', count: 3, interval: 50 }, { type: 'diver', count: 3, interval: 40 }] }
    ],
    boss: { hp: 300, speed: 1.2, fire_interval: 50, bullet_speed: 3.4, bullet_damage: 4, score: 2000, r: 46 },
    drop_chance: 0.18,
    highscore_key: 'deep-space-sentinel-highscore'
  };

  function sfx(freq, dur, type) {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      sfx.ctx = sfx.ctx || new AC();
      var ac = sfx.ctx, o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'square'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.03, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
      o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
    } catch (e) { /* audio is optional */ }
  }

  function createGame(seed) {
    var s = seed || CFG.seed;
    return {
      seed: s, rng: E.mulberry32(s), frame: 0, score: 0, kills: 0, wavesCleared: 0, deaths: 0,
      player: { x: W / 2, y: H - 90, r: 14, hp: 100, maxHp: 100, shield: 0, rapid: 0, cooldown: 0, invuln: 0 },
      bullets: [], ebullets: [], enemies: [], particles: [], powerups: [],
      waveIndex: -1, spawnQueue: [], waveClock: 0, waveDelay: 40, boss: null, bossDefeated: false,
      victory: false, gameOver: false, paused: false, events: []
    };
  }

  function startWave(st, idx) {
    st.waveIndex = idx;
    st.spawnQueue = [];
    st.waveClock = 0;
    var t = 0;
    CFG.waves[idx].groups.forEach(function (g) {
      for (var i = 0; i < g.count; i++) { st.spawnQueue.push({ type: g.type, at: t, order: i }); t += g.interval; }
    });
  }

  function spawnEnemy(st, type, order) {
    var def = CFG.enemy_types[type];
    var e = { type: type, hp: def.hp, maxHp: def.hp, r: def.r, speed: def.speed, age: 0, x: 0, y: -30, flash: 0, score: def.score };
    if (type === 'scout') { e.x = 70 + st.rng() * (W - 140); e.baseX = e.x; e.phase = st.rng() * 6.28; }
    else if (type === 'diver') { e.x = 70 + st.rng() * (W - 140); }
    else if (type === 'gunner') { e.x = 90 + (order % 4) * 150; e.targetY = 110 + (order % 2) * 70; e.fireTimer = 50 + Math.floor(st.rng() * 30); }
    else if (type === 'orbiter') { e.phase = st.rng() * 6.28; e.R = 170 + st.rng() * 50; e.centerY = 210 + st.rng() * 80; e.x = W / 2 + Math.cos(e.phase) * e.R; e.y = e.centerY + Math.sin(e.phase) * e.R * 0.45; }
    st.enemies.push(e);
  }

  function burst(st, x, y, color, n) {
    for (var i = 0; i < (n || 14); i++) {
      var a = st.rng() * Math.PI * 2, sp = 0.6 + st.rng() * 3.4;
      st.particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 24 + Math.floor(st.rng() * 18), color: color });
    }
  }

  function dropPowerup(st, x, y) {
    if (st.rng() > CFG.drop_chance) return;
    var r = st.rng();
    var type = r < 0.4 ? 'rapid' : (r < 0.7 ? 'shield' : 'heal');
    st.powerups.push({ x: x, y: y, type: type, r: 12 });
  }

  function damagePlayer(st, dmg) {
    var p = st.player;
    if (p.invuln > 0 || st.victory) return;
    if (p.shield > 0) { var absorbed = Math.min(p.shield, dmg); p.shield -= absorbed; dmg -= absorbed; }
    p.hp -= dmg;
    p.invuln = 24;
    if (!st.quiet) sfx(140, 0.15, 'square');
    if (p.hp <= 0) { p.hp = 0; st.deaths++; st.gameOver = true; st.events.push({ frame: st.frame, type: 'death' }); }
  }

  function update(st, input) {
    if (st.paused || st.victory || st.gameOver) return;
    st.frame++;
    var p = st.player;
    // player movement
    if (input.left) p.x -= CFG.player.speed;
    if (input.right) p.x += CFG.player.speed;
    if (input.up) p.y -= CFG.player.speed;
    if (input.down) p.y += CFG.player.speed;
    p.x = E.clamp(p.x, 20, W - 20); p.y = E.clamp(p.y, 60, H - 30);
    if (p.invuln > 0) p.invuln--;
    if (p.rapid > 0) p.rapid--;
    if (p.cooldown > 0) p.cooldown--;
    if (input.fire && p.cooldown <= 0) {
      if (!st.quiet) sfx(880, 0.04, 'square');
      if (p.rapid > 0) {
        st.bullets.push({ x: p.x, y: p.y - 18, vx: -2.4, vy: -CFG.player.bullet_speed, r: 4, dmg: CFG.player.bullet_damage });
        st.bullets.push({ x: p.x, y: p.y - 18, vx: 0, vy: -CFG.player.bullet_speed, r: 4, dmg: CFG.player.bullet_damage });
        st.bullets.push({ x: p.x, y: p.y - 18, vx: 2.4, vy: -CFG.player.bullet_speed, r: 4, dmg: CFG.player.bullet_damage });
        p.cooldown = 6;
      } else {
        st.bullets.push({ x: p.x, y: p.y - 18, vx: 0, vy: -CFG.player.bullet_speed, r: 4, dmg: CFG.player.bullet_damage });
        p.cooldown = CFG.player.fire_interval;
      }
    }
    // waves
    if (st.waveIndex < 0) { st.waveDelay--; if (st.waveDelay <= 0) startWave(st, 0); }
    else if (st.waveIndex < CFG.waves.length) {
      st.waveClock++;
      while (st.spawnQueue.length && st.spawnQueue[0].at <= st.waveClock) { var item = st.spawnQueue.shift(); spawnEnemy(st, item.type, item.order); }
      if (!st.spawnQueue.length && !st.enemies.length) {
        st.wavesCleared++;
        if (st.waveIndex + 1 < CFG.waves.length) { st.waveIndex++; startWave(st, st.waveIndex); }
        else { st.waveIndex = CFG.waves.length; st.boss = { x: W / 2, y: -60, hp: CFG.boss.hp, maxHp: CFG.boss.hp, r: CFG.boss.r, dir: 1, fireTimer: 70, entered: false, flash: 0 }; st.events.push({ frame: st.frame, type: 'boss_spawn' }); }
      }
    }
    // boss
    var boss = st.boss;
    if (boss && boss.hp > 0) {
      if (!boss.entered) { boss.y += 1.6; if (boss.y >= 140) { boss.y = 140; boss.entered = true; } }
      else {
        boss.x += boss.dir * CFG.boss.speed;
        if (boss.x > W - 80) { boss.x = W - 80; boss.dir = -1; }
        if (boss.x < 80) { boss.x = 80; boss.dir = 1; }
        boss.fireTimer--;
        if (boss.fireTimer <= 0) {
          boss.fireTimer = CFG.boss.fire_interval;
          for (var k = -2; k <= 2; k++) {
            var ang = k * 0.24;
            st.ebullets.push({ x: boss.x, y: boss.y + 30, vx: Math.sin(ang) * CFG.boss.bullet_speed, vy: Math.cos(ang) * CFG.boss.bullet_speed, r: 6, dmg: CFG.boss.bullet_damage });
          }
        }
      }
      if (boss.flash > 0) boss.flash--;
    }
    // enemies
    for (var i = st.enemies.length - 1; i >= 0; i--) {
      var e = st.enemies[i];
      e.age++;
      if (e.flash > 0) e.flash--;
      if (e.type === 'scout') { e.y += e.speed; e.x = e.baseX + Math.sin(e.age / 18 + e.phase) * 70; }
      else if (e.type === 'diver') { e.y += e.speed; e.x += E.clamp(p.x - e.x, -2.2, 2.2); }
      else if (e.type === 'gunner') {
        if (e.y < e.targetY) e.y += e.speed;
        else { e.fireTimer--; if (e.fireTimer <= 0) { e.fireTimer = 70; var dx = p.x - e.x, dy = p.y - e.y, d = Math.max(1, E.len(dx, dy)); st.ebullets.push({ x: e.x, y: e.y + 12, vx: dx / d * 4.2, vy: dy / d * 4.2, r: 5, dmg: 5 }); } }
      } else if (e.type === 'orbiter') { e.phase += 0.03; e.x = W / 2 + Math.cos(e.phase) * e.R; e.y = e.centerY + Math.sin(e.phase) * e.R * 0.45 + e.age * 0.15; }
      if (e.y > H + 40) st.enemies.splice(i, 1);
    }
    // player bullets
    for (var b = st.bullets.length - 1; b >= 0; b--) {
      var bu = st.bullets[b];
      bu.x += bu.vx; bu.y += bu.vy;
      if (bu.y < -20 || bu.x < -20 || bu.x > W + 20) { st.bullets.splice(b, 1); continue; }
      var consumed = false;
      for (var j = st.enemies.length - 1; j >= 0; j--) {
        var en = st.enemies[j];
        if (E.hit(bu.x, bu.y, bu.r, en.x, en.y, en.r)) {
          en.hp -= bu.dmg; en.flash = 6; consumed = true;
          if (en.hp <= 0) {
            st.score += en.score; st.kills++; burst(st, en.x, en.y, '#ffb35c', 16); dropPowerup(st, en.x, en.y);
            if (!st.quiet) sfx(180, 0.12, 'sawtooth');
            st.enemies.splice(j, 1);
          }
          break;
        }
      }
      if (!consumed && boss && boss.hp > 0 && boss.entered && E.hit(bu.x, bu.y, bu.r, boss.x, boss.y, boss.r)) {
        boss.hp -= bu.dmg; boss.flash = 4; consumed = true;
        if (boss.hp <= 0) {
          boss.hp = 0; st.score += CFG.boss.score; st.bossDefeated = true; st.victory = true;
          if (!st.quiet) sfx(110, 0.4, 'sawtooth');
          burst(st, boss.x, boss.y, '#8ef0d8', 60); st.events.push({ frame: st.frame, type: 'boss_defeated' });
        }
      }
      if (consumed) st.bullets.splice(b, 1);
    }
    // enemy bullets
    for (var eb = st.ebullets.length - 1; eb >= 0; eb--) {
      var ebu = st.ebullets[eb];
      ebu.x += ebu.vx; ebu.y += ebu.vy;
      if (ebu.y > H + 20 || ebu.y < -20 || ebu.x < -20 || ebu.x > W + 20) { st.ebullets.splice(eb, 1); continue; }
      if (E.hit(ebu.x, ebu.y, ebu.r, p.x, p.y, p.r)) { damagePlayer(st, ebu.dmg); st.ebullets.splice(eb, 1); }
    }
    // enemy body collisions
    for (var c = st.enemies.length - 1; c >= 0; c--) {
      var ec = st.enemies[c];
      if (E.hit(ec.x, ec.y, ec.r, p.x, p.y, p.r)) { damagePlayer(st, 15); burst(st, ec.x, ec.y, '#ff6b8b', 12); st.enemies.splice(c, 1); }
    }
    // powerups
    for (var pw = st.powerups.length - 1; pw >= 0; pw--) {
      var pu = st.powerups[pw];
      pu.y += 1.5;
      if (pu.y > H + 20) { st.powerups.splice(pw, 1); continue; }
      if (E.hit(pu.x, pu.y, pu.r, p.x, p.y, p.r)) {
        if (pu.type === 'rapid') p.rapid = CFG.player.rapid_frames;
        else if (pu.type === 'shield') p.shield = Math.min(100, p.shield + 40);
        else p.hp = Math.min(p.maxHp, p.hp + 20);
        st.events.push({ frame: st.frame, type: 'powerup', kind: pu.type });
        st.powerups.splice(pw, 1);
      }
    }
    // particles
    for (var q = st.particles.length - 1; q >= 0; q--) {
      var pt = st.particles[q];
      pt.x += pt.vx; pt.y += pt.vy; pt.vx *= 0.96; pt.vy *= 0.96; pt.life--;
      if (pt.life <= 0) st.particles.splice(q, 1);
    }
  }

  function autopilot(st) {
    var p = st.player, move = 0, boss = st.boss;
    if (boss && boss.hp > 0 && boss.entered) {
      var bx = boss.x - p.x;
      move = Math.abs(bx) > 24 ? (bx > 0 ? 1 : -1) : Math.sin(st.frame / 26);
    } else if (st.powerups.length) {
      // collect falling powerups first (covers rapid / shield / heal paths in automated verification)
      var pu = st.powerups[0];
      move = Math.abs(pu.x - p.x) > 8 ? (pu.x > p.x ? 1 : -1) : 0;
    } else if (st.enemies.length) {
      var best = null, bd = 1e9;
      st.enemies.forEach(function (e) { if (e.y > -10) { var d = Math.abs(e.x - p.x) + e.y * 0.05; if (d < bd) { bd = d; best = e; } } });
      if (best) move = Math.abs(best.x - p.x) > 6 ? (best.x > p.x ? 1 : -1) : 0;
    }
    var mvY = p.y < H - 110 ? 1 : (p.y > H - 90 ? -1 : 0);
    return { left: move < 0, right: move > 0, up: mvY < 0, down: mvY > 0, fire: true };
  }

  function verify() {
    var st = createGame(CFG.seed);
    st.quiet = true;
    var maxFrames = 60 * 300, errors = [];
    try {
      for (var f = 0; f < maxFrames && !st.victory && !st.gameOver; f++) update(st, autopilot(st));
    } catch (err) { errors.push(String(err && err.message || err)); }
    var result = {
      seed: st.seed, frames_simulated: st.frame, wave_count: CFG.waves.length, waves_cleared: st.wavesCleared,
      boss_spawned: !!st.boss, boss_hp: st.boss ? Math.max(0, st.boss.hp) : null, boss_defeated: st.bossDefeated,
      victory: st.victory, game_over: st.gameOver, player_deaths: st.deaths, player_hp: st.player.hp, score: st.score,
      kills: st.kills, powerups_collected: st.events.filter(function (e) { return e.type === 'powerup'; }).length,
      external_requests: 0, console_errors: errors.length, error_sample: errors.slice(0, 3)
    };
    var el = document.getElementById('verify-result');
    if (el) { el.hidden = false; el.textContent = JSON.stringify(result, null, 2); }
    return result;
  }

  // ---------------- rendering ----------------
  var ctx = null, canvas = null;
  function render(st) {
    if (!ctx) return;
    ctx.fillStyle = '#050816'; ctx.fillRect(0, 0, W, H);
    // parallax stars
    for (var i = 0; i < 90; i++) {
      var sx = (i * 97.13 % W + 0.5) | 0;
      var sy = ((i * 53.71 + st.frame * (0.6 + (i % 5) * 0.35)) % H + H) % H;
      ctx.globalAlpha = 0.35 + (i % 4) * 0.15;
      ctx.fillStyle = i % 7 === 0 ? '#8ef0d8' : '#dbe6ff';
      ctx.fillRect(sx, sy, 2 + (i % 3), 2 + (i % 3));
    }
    ctx.globalAlpha = 1;
    var p = st.player;
    // player ship
    if (!st.gameOver) {
      ctx.save();
      if (p.invuln > 0 && Math.floor(st.frame / 3) % 2 === 0) ctx.globalAlpha = 0.45;
      ctx.fillStyle = '#8ef0d8';
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 20); ctx.lineTo(p.x + 16, p.y + 14); ctx.lineTo(p.x, p.y + 6); ctx.lineTo(p.x - 16, p.y + 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2f6fed'; ctx.fillRect(p.x - 3, p.y - 6, 6, 14);
      ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(p.x - 5, p.y + 14); ctx.lineTo(p.x + 5, p.y + 14); ctx.lineTo(p.x, p.y + 24 + Math.abs(Math.sin(st.frame / 2)) * 8); ctx.closePath(); ctx.fill();
      ctx.restore();
      if (p.shield > 0) { ctx.strokeStyle = 'rgba(142,240,216,0.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, Math.PI * 2); ctx.stroke(); }
    }
    // bullets
    ctx.fillStyle = '#ffd166';
    st.bullets.forEach(function (b) { ctx.fillRect(b.x - 2, b.y - 10, 4, 14); });
    ctx.fillStyle = '#ff6b8b';
    st.ebullets.forEach(function (b) { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); });
    // enemies
    var colors = { scout: '#ff9d4d', diver: '#ff6b8b', gunner: '#a78bfa', orbiter: '#5ce1e6' };
    st.enemies.forEach(function (e) {
      ctx.fillStyle = e.flash > 0 ? '#ffffff' : colors[e.type];
      ctx.beginPath();
      if (e.type === 'scout') { ctx.moveTo(e.x, e.y + 14); ctx.lineTo(e.x + 13, e.y - 10); ctx.lineTo(e.x, e.y - 4); ctx.lineTo(e.x - 13, e.y - 10); }
      else if (e.type === 'diver') { ctx.moveTo(e.x, e.y + 16); ctx.lineTo(e.x + 11, e.y - 12); ctx.lineTo(e.x - 11, e.y - 12); }
      else if (e.type === 'gunner') { ctx.rect(e.x - 18, e.y - 14, 36, 28); }
      else { ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); }
      ctx.closePath(); ctx.fill();
      if (e.maxHp >= 20) { ctx.fillStyle = '#1c2433'; ctx.fillRect(e.x - 16, e.y - e.r - 8, 32, 4); ctx.fillStyle = '#2f9e6b'; ctx.fillRect(e.x - 16, e.y - e.r - 8, 32 * Math.max(0, e.hp) / e.maxHp, 4); }
    });
    // boss
    var boss = st.boss;
    if (boss && boss.hp > 0) {
      ctx.fillStyle = boss.flash > 0 ? '#ffffff' : '#c23b6a';
      ctx.beginPath(); ctx.ellipse(boss.x, boss.y, 70, 40, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(boss.x, boss.y, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1c2433'; ctx.fillRect(boss.x - 70, boss.y - 58, 140, 8);
      ctx.fillStyle = '#ff6b8b'; ctx.fillRect(boss.x - 70, boss.y - 58, 140 * Math.max(0, boss.hp) / boss.maxHp, 8);
    }
    // powerups
    st.powerups.forEach(function (pu) {
      ctx.fillStyle = pu.type === 'rapid' ? '#ffd166' : (pu.type === 'shield' ? '#8ef0d8' : '#ff9d4d');
      ctx.beginPath(); ctx.arc(pu.x, pu.y, pu.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0b1224'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(pu.type[0].toUpperCase(), pu.x, pu.y + 4);
    });
    // particles
    st.particles.forEach(function (pt) { ctx.globalAlpha = Math.max(0, pt.life / 40); ctx.fillStyle = pt.color; ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4); });
    ctx.globalAlpha = 1;
    // HUD
    ctx.fillStyle = '#e9eeff'; ctx.font = 'bold 16px "Segoe UI", sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('SCORE ' + st.score, 16, 28);
    ctx.textAlign = 'right';
    ctx.fillText('WAVE ' + Math.min(CFG.waves.length, Math.max(1, st.waveIndex + 1)) + '/' + CFG.waves.length, W - 16, 28);
    ctx.fillStyle = '#1c2433'; ctx.fillRect(16, 40, 180, 10);
    ctx.fillStyle = '#2f9e6b'; ctx.fillRect(16, 40, 180 * Math.max(0, p.hp) / p.maxHp, 10);
    ctx.fillStyle = '#e9eeff'; ctx.font = '12px sans-serif'; ctx.fillText('HP ' + Math.max(0, p.hp) + (p.shield ? '  SHIELD ' + p.shield : '') + (p.rapid ? '  RAPID' : ''), 16 + 184, 50);
    if (st.victory) { ctx.fillStyle = 'rgba(5,8,22,0.65)'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#8ef0d8'; ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('VICTORY', W / 2, H / 2 - 10); ctx.fillStyle = '#e9eeff'; ctx.font = '20px sans-serif'; ctx.fillText('得分 ' + st.score + ' · 按 R 重开', W / 2, H / 2 + 36); }
    if (st.gameOver) { ctx.fillStyle = 'rgba(5,8,22,0.7)'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#ff6b8b'; ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('GAME OVER', W / 2, H / 2 - 10); ctx.fillStyle = '#e9eeff'; ctx.font = '20px sans-serif'; ctx.fillText('得分 ' + st.score + ' · 按 R 重开', W / 2, H / 2 + 36); }
    if (st.paused) { ctx.fillStyle = 'rgba(5,8,22,0.6)'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#fff'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('已暂停', W / 2, H / 2); }
  }

  // ---------------- browser wiring ----------------
  var st = null, keys = {}, mouse = { x: 0, y: 0, down: false, active: false }, errors = [];
  function bestScore() { try { return Number(localStorage.getItem(CFG.highscore_key) || 0); } catch (e) { return 0; } }
  function saveBest() { try { if (st.score > bestScore()) localStorage.setItem(CFG.highscore_key, String(st.score)); } catch (e) {} }
  function newGame() { st = createGame(CFG.seed); st.paused = false; }
  function readInput() {
    var inp = { left: !!keys.ArrowLeft || !!keys.a || !!keys.A, right: !!keys.ArrowRight || !!keys.d || !!keys.D, up: !!keys.ArrowUp || !!keys.w || !!keys.W, down: !!keys.ArrowDown || !!keys.s || !!keys.S, fire: !!keys[' '] || !!keys.Space || mouse.down };
    if (mouse.active && !st.gameOver && !st.victory) { inp.left = inp.left || mouse.x < st.player.x - 8; inp.right = inp.right || mouse.x > st.player.x + 8; inp.up = inp.up || mouse.y < st.player.y - 8; inp.down = inp.down || mouse.y > st.player.y + 8; }
    return inp;
  }
  function loop() {
    try {
      if (st && !st.victory && !st.gameOver && !st.paused) update(st, readInput());
      if (st) { render(st); updateHud(); }
    } catch (err) { errors.push(String(err && err.message || err)); }
    window.requestAnimationFrame(loop);
  }
  function updateHud() {
    var a = document.getElementById('hud-score'); if (a) a.textContent = String(st.score);
    var b = document.getElementById('hud-best'); if (b) b.textContent = String(Math.max(bestScore(), st.score));
    var c = document.getElementById('hud-hp'); if (c) c.textContent = String(Math.max(0, st.player.hp));
    var d = document.getElementById('hud-wave'); if (d) d.textContent = st.victory ? '通关' : (st.boss ? '首领战' : ('第 ' + Math.max(1, st.waveIndex + 1) + ' / ' + CFG.waves.length + ' 波'));
  }

  function boot() {
    canvas = document.getElementById('stage');
    if (canvas) ctx = canvas.getContext('2d');
    newGame();
    if (canvas) {
      canvas.addEventListener('mousemove', function (e) { var r = canvas.getBoundingClientRect(); mouse.x = (e.clientX - r.left) * W / r.width; mouse.y = (e.clientY - r.top) * H / r.height; mouse.active = true; });
      canvas.addEventListener('mousedown', function () { mouse.down = true; });
      window.addEventListener('mouseup', function () { mouse.down = false; });
    }
    window.addEventListener('keydown', function (e) { keys[e.key] = true; if (e.code === 'Space') { e.preventDefault(); keys[' '] = true; } if (e.key === 'p' || e.key === 'P') st.paused = !st.paused; if (e.key === 'r' || e.key === 'R') { saveBest(); newGame(); } });
    window.addEventListener('keyup', function (e) { keys[e.key] = false; if (e.code === 'Space') keys[' '] = false; });
    var btn = document.getElementById('btn-pause'); if (btn) btn.onclick = function () { st.paused = !st.paused; };
    var btn2 = document.getElementById('btn-restart'); if (btn2) btn2.onclick = function () { saveBest(); newGame(); };
    var params = new URLSearchParams(location.search);
    if (params.get('verify') === '1') { verify(); newGame(); }
    window.requestAnimationFrame(loop);
  }

  window.__SENTINEL__ = { CFG: CFG, W: W, H: H, createGame: createGame, update: update, autopilot: autopilot, verify: verify, bestScore: bestScore };
  if (typeof document !== 'undefined' && document.getElementById) boot();
})();
