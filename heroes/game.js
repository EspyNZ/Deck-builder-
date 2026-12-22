/* Drawing, touch and sound for a battle. The rules live in sim.js and the sprites in art.js.
   Battle.open() shows a battle: with no arguments it is the first battle, and the campaign map passes in its own armies. */
{
  const $ = id => document.getElementById(id), cvs = $('field'), g = cvs.getContext('2d'), A = Art.build(Sim), { height, ROCKS, FIELD } = Sim;
  const TREES = []; { let q = 77; const rn = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 1500 && TREES.length < 120; i++) { const x = 20 + rn() * (Sim.W - 40), y = 70 + rn() * (Sim.H - 60); if (x > FIELD.x0 - 45 && x < FIELD.x1 + 45 && y > 105 && y < FIELD.y1 + 105) continue; if (A.ground.track(x, y) < 3.2 || TREES.some(t => Math.hypot(t[0] - x, (t[1] - y) * 1.4) < 34)) continue; TREES.push([x, y, i % 6]); } }
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  // zoom: screen dots for each unit of ground. Z: art pixels for each unit, picked to suit. K: screen dots for each art pixel.
  let S, fx, sel = 0, paused = true, started = false, drag = null, zoom = 4, Z = 4, K = 1, U = 2, L = A.L[4], dpr = 1, cam = { x: 1040, y: 600 }, vw = 0, vh = 0, now = 0, shakeT = 0, acc = 0, ended = 0;
  let setup = {}, active = false, OURS = 0;                 // setup: { sides, teach, done, again }
  const ptr = new Map(); let pinch = null, seed = (Date.now() % 100000) | 0;

  function reset() { S = Sim.create(++seed, setup.sides); OURS = S.units.filter(u => !u.side).length; fx = { fall: [], puff: [], bits: [], flash: [], lie: [], blood: [], stuck: [] }; sel = OURS - 1 >> 1; acc = 0; ended = 0; drag = null; follow = false; }
  // ---- view
  function size(first) {
    dpr = Math.max(1, window.devicePixelRatio || 1); const w = innerWidth * dpr, h = innerHeight * dpr;
    if (first) { const s = Math.min(h / 280, w / 195); zoom = s < 2.9 ? 2 : Math.max(4, Math.round(s / 2) * 2); }
    zoom = Math.max(least(), Math.min(most(), zoom));
    Z = [4, 2].find(z => zoom / z >= .72 && w * h / (zoom / z) ** 2 < 5e6) || 1; K = zoom / Z; U = Z / 2; L = A.L[Z]; vw = Math.ceil(w / K); vh = Math.ceil(h / K);
    if (cvs.width !== vw || cvs.height !== vh) { cvs.width = vw; cvs.height = vh; } cvs.style.width = vw * K / dpr + 'px'; cvs.style.height = vh * K / dpr + 'px'; cvs.style.imageRendering = Math.abs(K - Math.round(K)) < .01 ? 'pixelated' : 'auto'; pin();
    $('bOut').disabled = zoom <= least() + .01; $('bIn').disabled = zoom >= most() - .01;
  }
  const least = () => Math.max(innerWidth * dpr / Sim.W, innerHeight * dpr / Sim.H), most = () => 8 * Math.max(1, dpr * .6);   // from the whole field to a few faces
  function home() { cam.x = 1034; cam.y = 755 + (($('hud').offsetHeight + 12) * dpr / K - vh / 2) / Z; pin(); }   // open with both companies clear of the buttons
  function pin() { const a = vw / 2 / Z, b = vh / 2 / Z; cam.x = Math.max(a, Math.min(Sim.W - a, cam.x)); cam.y = Math.max(b, Math.min(Sim.H - b, cam.y)); }
  let glide = 0;
  function zoomTo(n, cx, cy) {                              // keeps the ground under the fingers in place
    n = Math.max(least(), Math.min(most(), n)); const dx = (cx === undefined ? innerWidth / 2 : cx) - innerWidth / 2, dy = (cy === undefined ? innerHeight / 2 : cy) - innerHeight / 2;
    cam.x += dx * dpr * (1 / zoom - 1 / n); cam.y += dy * dpr * (1 / zoom - 1 / n); zoom = n; size();
  }
  const nudge = k => { const t = Math.max(least(), Math.min(most(), (glide || zoom) * k)), snap = [2, 4, 6, 8].find(v => Math.abs(v / t - 1) < .2); glide = snap && snap > least() ? snap : t; };
  let follow = false;                                       // keep the ordered company in view until the player moves the camera
  function track(dt) {
    const u = S.units[sel]; if (!follow || !u || u.state === 'gone' || drag || pinch) return; const w = vw / Z, h = vh / Z, x = u.x - cam.x, y = u.y - cam.y, q = Math.min(1, dt * 1.6);
    if (Math.abs(x) > w * .2) cam.x += (x - Math.sign(x) * w * .2) * q; if (y < h * .02) cam.y += (y - h * .02) * q; else if (y > h * .24) cam.y += (y - h * .24) * q; pin();
  }
  const left = () => Math.round(cam.x * Z - vw / 2), topY = () => Math.round(cam.y * Z - vh / 2);
  function world(cx, cy) { const x = (cx * dpr / K + left()) / Z, sy = (cy * dpr / K + topY()) / Z; let y = sy; for (let i = 0; i < 12; i++) y += (sy + height(x, y) - y) * .6; return [x, y]; }

  // ---- sound, all made from noise and simple tones
  let ac = null, mute = false, noiseBuf = null, shotsNow = 0;
  function audio() { if (ac || mute) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (e) { ac = null; } }
  function burst(freq, q, len, vol, type, delay) {
    if (!ac || mute) return; const t = ac.currentTime + (delay || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
    s.buffer = noiseBuf; f.type = type || 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(60, freq * .18), t + len); f.Q.value = q;
    v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(f).connect(v).connect(ac.destination); s.start(t, Math.random() * .5, len + .05);
  }
  function tone(a, b, len, vol, type, delay) { if (!ac || mute) return; const t = ac.currentTime + (delay || 0), o = ac.createOscillator(), v = ac.createGain(); o.type = type || 'triangle'; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len); }
  const horn = () => { tone(196, 262, .28, .09, 'sawtooth'); tone(262, 294, .5, .09, 'sawtooth', .26); };

  let sayT = 0; function say(m) { $('say').textContent = m; $('say').classList.add('show'); sayT = 3.2; }

  // ---- what the rules report, turned into things you can see
  const R = Math.random, scr = (x, y) => [x * Z, (y - height(x, y)) * Z];
  function blood(x, y, a, green) { fx.blood.push({ x: x + Math.cos(a) * 4, y: y + Math.sin(a) * 3, g: green ? 1 : 0, v: R() * 4 | 0 }); }
  function puff(x, y, z, vx, vy, r, life, a, grow) { if (fx.puff.length < 420) fx.puff.push({ x, y, z, vx, vy, r, life, grow: grow || 6.5, t: 0, a: a || .85, v: R() < .5 ? 0 : 1 }); }
  function bits(x, y, n, cols, up) { for (let i = 0; i < n; i++) fx.bits.push({ x, y, z: 2, vx: (R() - .5) * 34, vy: (R() - .5) * 22, vz: 20 + R() * (up || 30), t: .3 + R() * .4, c: cols[R() * cols.length | 0], w: R() < .45 ? 2 : 1 }); }
  function events() {
    shotsNow = 0;
    for (const e of S.ev) {
      if (e.k === 'fire') {
        const dx = Math.cos(e.a), dy = Math.sin(e.a), mx = e.x + dx * 13, my = e.y + dy * 11;
        fx.flash.push({ x: mx, y: my, a: e.a, t: .085 });
        for (let i = 0; i < 5; i++) puff(mx + dx * i * 2.4, my + dy * i * 2.4, 9 + R() * 3, dx * (13 - i * 1.5) + R() * 3, dy * (10 - i) + R() * 2 - 1, 1.5 + R() * 1.5, 2.4 + R() * 3.2);
        puff(e.x + dx * 3, e.y + dy * 3, 12, 2, -2, 1, 1.1, .7);
        if (shotsNow++ < 6) { burst(2400 + R() * 1400, .4, .2 + R() * .12, .16, 'lowpass', R() * .03); tone(130 + R() * 30, 44, .13, .12, 'sine'); }
      } else if (e.k === 'loose') { if (R() < .5) burst(2600, 2, .07, .04, 'bandpass'); }
      else if (e.k === 'die') {
        const face = Math.cos((e.a || 0) - e.d) > 0;   // hit from behind, he goes down on his face
        fx.fall.push({ x: e.x, y: e.y, i: e.unit.art, a: e.a || 0, v: Math.floor(e.seed * 4), dir: A.dir8((e.a || 0) + (face ? 0 : Math.PI)), face: face ? 1 : 0, t: 0 }); const K = e.unit.k, zik = K.art > 1 && K.art < 5; if (!K.dead) blood(e.x, e.y, e.a || 0, zik); bits(e.x, e.y, 11, K.dead ? K.art === 9 ? ['#d3cbb0', '#a39a80'] : ['#69cc58', '#36913e'] : zik ? ['#54301e', '#6b2a1c'] : ['#8b2a20', '#6e1a17'], 24);
        tone(e.unit.side ? 420 + R() * 160 : 210 + R() * 50, e.unit.side ? 180 : 95, .18, .035, 'sawtooth');
      } else if (e.k === 'dust') { bits(e.x, e.y, 12, ['#d6c375', '#94744a', '#7b5f3c'], 34); puff(e.x, e.y, 1, 3, -1, 1, .6, .5); }
      else if (e.k === 'chip') { bits(e.x, e.y, 16, ['#e8dfc8', '#b9b2a2', '#ffd98a'], 40); burst(5200, 6, .05, .08, 'bandpass'); }
      else if (e.k === 'stick') { if (fx.stuck.length < 260) fx.stuck.push({ x: e.x, y: e.y, l: R() * 2 - 1 }); }
      else if (e.k === 'clash') { if (R() < .8) puff(e.x + R() * 6 - 3, e.y + R() * 4 - 2, 3 + R() * 6, R() * 10 - 5, R() * 5 - 3, 1.3 + R(), .8 + R() * .9, .7, 2.6); if (R() < .6) bits(e.x, e.y - 4, 2, ['#fff3c4', '#dfe3e8'], 20); if (R() < .4) tone(1500 + R() * 1200, 900, .05, .03, 'square'); }
      else if (e.k === 'rout') { say(e.unit.side ? e.unit.name + ' ' + (e.unit.k.beast ? 'turn tail' : 'break and run') : e.unit.name + ' breaks! It may rally in the rear'); }
      else if (e.k === 'rally') { say(e.unit.name + ' rallies'); horn(); }
      else if (e.k === 'charge') { say(e.unit.name + ' charges'); horn(); }
    }
    if (shotsNow > 5 && !calm) shakeT = .16;
    S.ev.length = 0;
  }
  function fxStep(dt) {
    for (const f of fx.fall) { f.t += dt; if (f.t > .42) { fx.lie.push({ x: f.x + Math.cos(f.a) * 2, y: f.y + Math.sin(f.a) * 1.5, i: f.i, v: f.v, dir: f.dir, face: f.face }); f.done = 1; } }
    fx.fall = fx.fall.filter(f => !f.done);
    for (const p of fx.puff) { p.t += dt; const q = Math.exp(-2.1 * dt); p.vx = p.vx * q + 4.2 * (1 - q); p.vy = p.vy * q - 1.3 * (1 - q); p.x += p.vx * dt; p.y += p.vy * dt; p.z += dt * 1.6; }
    fx.puff = fx.puff.filter(p => p.t < p.life);
    for (const b of fx.bits) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vz -= 130 * dt; if (b.z < 0) { b.z = 0; b.vx = b.vy = 0; } } fx.bits = fx.bits.filter(b => b.t > 0);
    for (const f of fx.flash) f.t -= dt; fx.flash = fx.flash.filter(f => f.t > 0);
  }

  // ---- drawing
  function sprite(s) {
    const u = s.u, d = A.dir8(s.d), v = Math.floor(s.seed * 4), at = (pose, f) => A.frame(Z, u.art, v, d, pose, f || 0);
    if (S.over && !u.side === (S.over === 'win') && u.state !== 'rout' && s.st !== 'walk' && s.st !== 'run') return at('cheer', Math.floor(now * 3 + s.seed * 6) % 2);
    switch (s.st) {
      case 'walk': return at('walk', Math.floor(s.t * 7.5 * (s.pace || 1)) % 6);
      case 'run': return at('walk', Math.floor(s.t * 13) % 6);
      case 'melee': return at('melee', s.t < .06 ? 0 : s.t < .28 ? 1 : s.t < .5 ? 2 : 0);
      case 'reload': return s.flash !== undefined && S.t - s.flash < .24 ? at('fire') : u.side ? at(S.t - s.flash > 4 ? 'aim' : 'reload') : S.t - s.flash < .9 ? at('ready') : at('reload', Math.floor(s.t * 2.2) % 4);
      case 'aim': return at(u.kind === 'foot' && s.slot < 10 && u.sol.length > 10 ? 'kneel' : 'aim');
      case 'ready': return at('ready');
      default: return at('idle');
    }
  }
  // the frames a battle always needs, drawn a few at a time while the opening panel is up
  let queue = []; const line = () => { queue = []; const arts = [...new Set(S.units.map(u => u.art))]; for (const [pose, n] of [['idle', 1], ['walk', 6], ['aim', 1], ['kneel', 1], ['fire', 1], ['ready', 1], ['reload', 4], ['melee', 3], ['fall', 2], ['dead', 1]]) for (const u of arts) { const own = u < 2 || u === 5 || u === 6, shoots = own || u === 4 || u === 8; if ((pose === 'kneel' && u > 1) || (pose === 'ready' && !own) || (!shoots && ['aim', 'fire', 'reload'].includes(pose))) continue; for (const d of own ? [6, 5, 7, 0, 4, 2] : [2, 1, 3, 0, 4, 6]) for (let v = 0; v < ([1, 5, 6, 7, 11].includes(u) ? 4 : 2); v++) for (let f = 0; f < n; f++) queue.push([u, v, d, pose, f]); } qi = 0; };
  let qi = 0, qz = 0;
  function warm(ms) { if (qz !== Z) { qz = Z; qi = 0; } const t = performance.now(); if (qi < 60 || A.ground.work(ms * .6, cam.x, cam.y)) {} while (qi < queue.length && performance.now() - t < ms) A.frame(Z, ...queue[qi++]); }
  const box = (x, y, w, h) => g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w * U)), Math.max(1, Math.round(h * U)));   // sizes in half units of ground
  function dots(x0, y0, x1, y1, col, step, phase) { const D = Math.hypot(x1 - x0, y1 - y0); for (let d = phase || 0; d < D; d += step) { const p = scr(x0 + (x1 - x0) * d / D, y0 + (y1 - y0) * d / D), x = p[0] - X, y = p[1] - Y; g.fillStyle = '#2a1d10'; box(x - 1.5 * U, y - 1 * U, 5, 3.5); g.fillStyle = col; box(x - U * .9, y - U * .5, 3.8, 2); } }
  let X = 0, Y = 0;
  const seen = (x, y, m) => x > -m * U && y > -m * U && x < vw + m * U && y < vh + m * 1.6 * U;
  function ring(p, k) { g.beginPath(); g.ellipse(Math.round(p[0] - X) + .5, Math.round(p[1] - Y) + .5, 7.2 * k * U, 4 * k * U, 0, 0, 7); g.stroke(); }
  function draw() {
    X = left(); Y = topY(); if (shakeT > 0) { X += (R() * 2 | 0) * Math.ceil(U); Y += (R() * 2 | 0) * Math.ceil(U); }
    g.imageSmoothingEnabled = false; A.ground.draw(g, Z, X, Y, vw, vh); g.lineWidth = Math.max(1, U * .6);
    for (const b of fx.blood) { const p = scr(b.x, b.y), c = L.blood[b.g][b.v]; g.drawImage(c, Math.round(p[0] - X - c.width / 2), Math.round(p[1] - Y - c.height / 2)); }
    for (const b of fx.stuck) { const p = scr(b.x, b.y), x = Math.round(p[0] - X), y = Math.round(p[1] - Y); if (!seen(x, y, 20)) continue; g.fillStyle = '#6b4a2c'; for (let i = 0; i < 7; i++) box(x + b.l * i * U * .4, y - i * U, 1, 1); g.fillStyle = '#efe6d2'; box(x + b.l * 3 * U - U, y - 9 * U, 2.5, 3); }
    g.fillStyle = '#241f1040'; for (const b of fx.lie) { const p = scr(b.x, b.y); g.beginPath(); g.ellipse(p[0] - X, p[1] - Y + U, 11 * U, 4 * U, 0, 0, 7); g.fill(); }
    for (const b of fx.lie) { const p = scr(b.x, b.y), x = Math.round(p[0] - X), y = Math.round(p[1] - Y); if (seen(x, y, 40)) A.paint(g, A.frame(Z, b.i, b.v, b.dir, 'dead', b.face), x, y); }
    const u = S.units[sel], mine = u && !u.side && u.sol.length && u.state !== 'gone';
    if (mine && u.state !== 'rout') {                       // reach of the muskets, and marks under the chosen men
      const r = S.reach(u); g.fillStyle = '#fff3c4'; g.globalAlpha = .7;
      for (let a = -1.05; a <= 1.05; a += .045) { const p = scr(u.x + Math.cos(u.f + a) * r, u.y + Math.sin(u.f + a) * r); box(p[0] - X, p[1] - Y, 3.5, 1.5); }
      g.globalAlpha = .9; g.strokeStyle = '#fff3c4'; for (const s of u.sol) ring(scr(s.x, s.y), u.k.size ? 1.7 : 1); g.globalAlpha = 1;
    }
    const list = [], shade = (x, y, w, h) => { const p = scr(x, y); if (!seen(p[0] - X, p[1] - Y, 60)) return; g.beginPath(); g.ellipse(p[0] - X + U, p[1] - Y - .5 * U, w * U, h * U, 0, 0, 7); g.fill(); }; g.fillStyle = '#2a25125c';
    for (const n of S.units) { if (n.state === 'gone') continue; for (const s of n.sol) { shade(s.x + 1, s.y, n.k.size ? n.k.size * 2.7 : n.side ? 7 : 7.5, n.k.size ? n.k.size * 1.05 : 3); list.push({ y: s.y, s }); } }
    for (const t of TREES) shade(t[0] + 7, t[1] + 1, 27, 11); for (const o of ROCKS) shade(o.x + 4, o.y + 3, o.r * 2.3, o.r * .9);
    if (mine) { let px = u.x, py = u.y; if (drag && drag.path && drag.u === sel) {} else if (u.state === 'attack' && u.target) { const m = S.mid(u.target); dots(px, py, m[0], m[1], '#ff8a5a', 7, (now * 10) % 7); } else for (const q of u.path) { dots(px, py, q[0], q[1], '#fff3c4', 7); px = q[0]; py = q[1]; } }
    for (const f of fx.fall) list.push({ y: f.y, f });
    ROCKS.forEach((o, i) => list.push({ y: o.y + 2, c: L.rocks[i], x: o.x }));
    for (const t of TREES) list.push({ y: t[1], c: L.trees[t[2]], x: t[0] });
    for (const n of S.units) if (n.sol.length && n.state !== 'gone' && n.state !== 'rout') { let b = n.sol[0]; for (const s of n.sol) if (Math.abs(s.slot - n.k.files * 1.5) < Math.abs(b.slot - n.k.files * 1.5)) b = s; list.push({ y: b.y - .1, flag: n.art, x: b.x }); }
    list.sort((a, b) => a.y - b.y);
    for (const o of list) {
      const q = o.s || o.f || o, p = scr(q.x, q.y), x = Math.round(p[0] - X), y = Math.round(p[1] - Y); if (!seen(x, y, 100)) continue;
      if (o.s) A.paint(g, sprite(o.s), x, y);
      else if (o.f) { const f = o.f, k = Math.min(1, f.t / .34) * Z; A.paint(g, f.t < .32 ? A.frame(Z, f.i, f.v, f.dir, 'fall', f.face * 2 + (f.t < .13 ? 0 : 1)) : A.frame(Z, f.i, f.v, f.dir, 'dead', f.face), Math.round(x + Math.cos(f.a) * k * 2), Math.round(y + Math.sin(f.a) * k * 1.5)); }
      else if (o.c) g.drawImage(o.c, x - o.c.ax, y - o.c.ay);
      else { const c = A.flag(Z, o.flag, (Math.floor(now * 9.5) + o.flag * 5) % 12); if (c) g.drawImage(c, x - Math.round(2 * U) - c.ax, y - Math.round(2 * U) - c.ay); }
    }
    for (const b of S.shots) {                              // balls streak, arrows arc
      const t = 1 - b.t / b.T, x = b.x0 + (b.x1 - b.x0) * t, y = b.y0 + (b.y1 - b.y0) * t, z0 = height(b.x0, b.y0) + 10, z1 = height(b.x1, b.y1) + 5, z = z0 + (z1 - z0) * t;
      if (b.arrow) { const D = Math.hypot(b.x1 - b.x0, b.y1 - b.y0), lift = Math.sin(t * Math.PI) * D * .28, dz = Math.cos(t * Math.PI) * D * .28 * Math.PI / D, ax = Math.cos(b.a), ay = Math.sin(b.a) - dz, l = Math.hypot(ax, ay), n = 13 * U; for (let i = 0; i < n; i++) { const e = i / n; g.fillStyle = e < .28 ? '#efe6d2' : e > .84 ? '#eef3f8' : '#4a3019'; box(x * Z + ax / l * i - X, (y - z - lift) * Z + ay / l * i - Y, e < .24 ? 2 : 1, 1); } }
      else for (let i = 0; i < 20 * U; i++) { const e = i / 20 / U; g.fillStyle = e < .25 ? '#fffbe6' : e < .6 ? '#ffe08a' : '#e8a94a'; const w = e < .25 ? 1.5 : e < .6 ? 1 : .5; box(x * Z - Math.cos(b.a) * i - X, (y - z) * Z - Math.sin(b.a) * i - Y, w, w); }
    }
    for (const f of fx.flash) {
      const z = height(f.x, f.y) + 10, x = Math.round(f.x * Z - X), y = Math.round((f.y - z) * Z - Y), c = Math.cos(f.a), s = Math.sin(f.a) * .85;
      g.fillStyle = '#ffd15c'; for (const [w, a] of [[19, .1], [13, .14], [8, .2]]) { g.globalAlpha = a; g.beginPath(); g.ellipse(x, y + 12 * U, w * U, w * .8 * U, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
      for (let i = 0; i < 16 * U; i++) { const e = i / 16 / U, w = (e < .12 ? 3 : e < .45 ? 5 : e < .62 ? 3.4 : e < .85 ? 2 : 1) * (.8 + R() * .4); g.fillStyle = e < .38 ? '#fffdf0' : e < .62 ? '#ffe45e' : '#ff9a2e'; box(x + c * i - w * U / 2, y + s * i - w * U / 2, w, w); }
      g.fillStyle = '#ffd15c'; for (const q of [-1, 1]) for (let i = 2 * U; i < 7 * U; i++) box(x + c * 3 * U - s * q * i, y + s * 3 * U + c * q * i, .6, .6);
    }
    for (const b of fx.bits) { const p = scr(b.x, b.y); g.fillStyle = b.c; box(p[0] - X, p[1] - b.z * Z - Y, b.w * .8, b.w * .8); }
    for (const p of fx.puff) { const q = p.t / p.life, r = Math.min(15, Math.max(0, Math.floor((p.r + q * p.grow) * 1.9 - 2))), c = L.smoke[r][p.v], s = scr(p.x, p.y); g.globalAlpha = p.a * (q < .15 ? 1 : Math.pow(1 - q, 1.1)) * .8; g.drawImage(c, Math.round(s[0] - X) - (c.width >> 1), Math.round(s[1] - p.z * Z - Y) - (c.height >> 1)); }
    g.globalAlpha = 1;
    if (drag && drag.path) {                                // the order being drawn
      let p = [S.units[drag.u].x, S.units[drag.u].y]; if (drag.foe) { const m = S.mid(drag.foe); dots(p[0], p[1], m[0], m[1], '#ff8a5a', 6); g.strokeStyle = '#ff6a3a'; g.lineWidth = Math.max(1, U); for (const s of drag.foe.sol) ring(scr(s.x, s.y)); }
      else { for (const q of drag.path) { dots(p[0], p[1], q[0], q[1], '#fff', 6); p = q; } const q = scr(p[0], p[1]), a = q[0] - X, b = q[1] - Y; g.fillStyle = '#2a1d10'; box(a - 12 * U, b - 2 * U, 24, 4); box(a - 2 * U, b - 10 * U, 4, 20); g.fillStyle = '#fff'; box(a - 11 * U, b - U, 22, 2); box(a - U, b - 9 * U, 2, 18); }
    }
    const m = 15 * dpr / K; for (const n of S.units) if (n.side && n.sol.length && n.state !== 'gone' && n.state !== 'rout') {   // where unseen enemies are
      const e = S.mid(n), x = e[0] * Z - X, y = e[1] * Z - Y; if (x > 0 && x < vw && y > 0 && y < vh) continue;
      const a = Math.max(m, Math.min(vw - m, x)), b = Math.max(m, Math.min(vh - m, y)), t = Math.atan2(y - b, x - a); g.save(); g.translate(a, b); g.rotate(t); for (const [col, k] of [['#2a1d10', 11], ['#d8452f', 7.5]]) { const v = k * dpr / K; g.fillStyle = col; g.beginPath(); g.moveTo(v, 0); g.lineTo(-v * .7, -v); g.lineTo(-v * .7, v); g.fill(); } g.restore();
    }
  }

  // ---- panels and buttons
  // One card, for the chosen unit. Tapping it goes to the next one.
  function look(i) { sel = i; follow = true; audio(); const u = S.units[i], x = u.x * Z - left(), y = u.y * Z - topY(); if (x < 20 || y < 20 || x > vw - 20 || y > vh - 100) { cam.x = u.x; cam.y = u.y - 40; pin(); } hud(); }
  const next = () => { for (let k = 1; k <= OURS; k++) { const i = (sel + k) % OURS; if (S.units[i].state !== 'gone' || k === OURS) return look(i); } };
  let shown = -1;
  function cards() {
    $('cards').innerHTML = ''; shown = -1; const b = document.createElement('button'); b.className = 'card on'; b.id = 'card'; const c = document.createElement('canvas'); c.width = c.height = 44;
    b.append(c, document.createElement('b'), document.createElement('span')); b.onclick = next; $('cards').append(b);
  }
  const mood = u => u.state === 'gone' ? (u.fled ? 'gone' : 'all down') : u.state === 'rout' ? 'running' : u.contact ? 'fighting' : u.morale > 66 ? 'steady' : u.morale > 40 ? 'wavering' : 'shaken';
  function hud() {
    { const u = S.units[sel], b = $('card'), t = u.state === 'gone' ? mood(u) : u.sol.length + ' men, ' + mood(u);
      if (shown !== sel) { shown = sel; const c = b.firstChild.getContext('2d'); c.clearRect(0, 0, 44, 44); A.paint(c, A.frame(4, u.art, 0, 1, 'idle', 0), 20, u.art === 6 ? 92 : 72); b.children[1].textContent = u.name; b.setAttribute('aria-label', u.name + ', go to the next unit'); }
      b.classList.toggle('bad', u.state === 'rout' || u.morale < 40 || u.state === 'gone'); if (b.lastChild.textContent !== t) b.lastChild.textContent = t; }
    const u = S.units[sel], dead = u.state === 'gone' || u.state === 'rout' || !!S.over; $('aHold').classList.toggle('on', u.hold); $('aHold').textContent = u.hold ? 'Fire at will' : 'Hold fire'; $('aVol').disabled = dead || !u.hold || !u.aimAt; for (const id of ['aHold', 'aCharge', 'aHalt']) $(id).disabled = dead;
  }
  function setPause(p) { paused = p; $('pp').setAttribute('d', p ? 'M5 3l12 7-12 7z' : 'M4 3h4v14H4zM12 3h4v14h-4z'); $('bPause').setAttribute('aria-label', p ? 'Resume' : 'Pause'); $('bPause').classList.toggle('on', p); }
  function begin() { audio(); $('panel').hidden = true; started = true; setPause(false); horn(); }
  const foe = () => ({ 2: 'Zikhari', 3: 'Zikhari', 4: 'Zikhari', 7: 'Bandits', 8: 'Bandits', 9: 'The dead', 10: 'The dead', 11: 'Bonestackers', 12: 'Bonestackers', 13: 'Beasts', 14: 'Beasts' })[S.units[OURS].art];
  function intro() {
    $('box').innerHTML = '<h1>' + foe() + ' from the north</h1><p>' + (setup.sides ? 'Your army holds the south field. They are coming down on it.' : 'Skye Company and the Lockband hold the south field. Three Zikhari bands are coming down on them.') + '</p><ul><li><b>Tap a company</b> to choose it, and <b>drag from it</b> to march it along that path.</li><li><b>Drag onto the enemy</b>, or tap them, to attack.</li><li><b>Hold fire</b>, then <b>Volley</b> when they are close.</li><li><b>Take the hill</b> for longer reach. Rocks stop musket balls.</li><li><b>Pinch or scroll</b> to see the whole field.</li></ul><button class="pri" id="go">Begin</button>';
    $('panel').hidden = false; $('go').onclick = begin;
  }
  function result() {
    const w = S.over === 'win', rows = S.units.map(u => '<tr><td>' + u.name + '</td><td>' + (u.n0 - u.lost) + '</td><td>' + u.lost + '</td><td>' + u.kills + '</td></tr>').join('');
    $('box').innerHTML = '<h1>' + (w ? 'The field is yours' : 'The field is lost') + '</h1><p>' + (w ? 'The enemy are down or running north.' : 'The enemy hold the ground.') + '</p><table><tr><th>Unit</th><th>Left</th><th>Down</th><th>Kills</th></tr>' + rows + '</table><button class="pri" id="go">' + (setup.done ? 'Back to the map' : 'Fight again') + '</button>';
    $('panel').hidden = false; $('go').onclick = () => { if (setup.done) { const S0 = S; close(); return setup.done(S0); } reset(); cards(); hud(); home(); $('panel').hidden = true; setPause(false); };
  }
  const cur = () => S.units[sel];
  $('aHold').onclick = () => { S.order.hold(cur(), !cur().hold); hud(); };
  $('aVol').onclick = () => S.order.volley(cur());
  $('aCharge').onclick = () => S.order.charge(cur());
  $('aHalt').onclick = () => S.order.halt(cur());
  $('bPause').onclick = () => { if (started && !S.over) setPause(!paused); };
  $('bIn').onclick = () => nudge(1.42); $('bOut').onclick = () => nudge(1 / 1.42);
  $('bSnd').onclick = () => { mute = !mute; $('wave').style.display = mute ? 'none' : ''; $('bSnd').setAttribute('aria-pressed', !mute); if (!mute) audio(); };
  addEventListener('keydown', e => { if (!active) return; if (e.target.tagName === 'BUTTON' && e.key === ' ') return; const k = e.key.toLowerCase(); if (k === ' ') { $('bPause').click(); e.preventDefault(); } else if (+k >= 1 && +k <= OURS) look(+k - 1); else if (k === 'h') $('aHold').click(); else if (k === 'v') $('aVol').click(); else if (k === 'c') $('aCharge').click(); else if (k === '+' || k === '=') $('bIn').click(); else if (k === '-') $('bOut').click(); });

  // ---- touch and mouse
  function pick(p, side, slack) { let b = null, bd = slack; for (const u of S.units) if (u.side === side && u.state !== 'gone') for (const s of u.sol) { const d = Math.hypot(s.x - p[0], s.y - 5 - p[1]); if (d < bd) { bd = d; b = u; } } return b; }
  const slack = t => Math.max(11, (t === 'mouse' ? 12 : 24) * dpr / zoom);
  cvs.addEventListener('pointerdown', e => {
    audio(); if (S.over || !started) return; try { cvs.setPointerCapture(e.pointerId); } catch (x) {}
    ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), k: zoom, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; glide = 0; follow = false; drag = null; return; }
    const p = world(e.clientX, e.clientY), u = pick(p, 0, slack(e.pointerType));
    drag = { sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, u: u && u.state !== 'rout' ? u.id : -1, moved: false, path: null, foe: null, type: e.pointerType };
    if (u) { sel = u.id; hud(); }
  });
  cvs.addEventListener('pointermove', e => {
    if (!ptr.has(e.pointerId)) return; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && ptr.size === 2) { const [a, b] = [...ptr.values()]; const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; cam.x -= (x - pinch.x) * dpr / zoom; cam.y -= (y - pinch.y) * dpr / zoom; pinch.x = x; pinch.y = y; zoomTo(pinch.k * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d, x, y); return; }
    if (!drag) return; const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy; if (!drag.moved && Math.hypot(dx, dy) < 9) return; drag.moved = true;
    if (drag.u >= 0) { const p = world(e.clientX, e.clientY); drag.path = drag.path || []; const l = drag.path[drag.path.length - 1]; if (!l || Math.hypot(l[0] - p[0], l[1] - p[1]) > 9) drag.path.push(p); drag.foe = pick(p, 1, slack(drag.type)); }
    else { follow = false; cam.x = drag.cx - dx * dpr / zoom; cam.y = drag.cy - dy * dpr / zoom; pin(); }
  });
  function up(e) {
    ptr.delete(e.pointerId); if (pinch) { if (!ptr.size) pinch = null; drag = null; return; } if (!drag) return;
    const d = drag, p = world(e.clientX, e.clientY), u = cur(); drag = null; if (e.type === 'pointercancel') return; if (d.u >= 0 ? d.path : !d.moved) follow = true;
    if (d.u >= 0) { if (d.moved && d.path) { if (d.foe) S.order.attack(S.units[d.u], d.foe); else S.order.march(S.units[d.u], d.path.concat([p])); } }
    else if (!d.moved) { const f = pick(p, 1, slack(d.type)); if (f) S.order.attack(u, f); else S.order.march(u, [p]); }
  }
  cvs.addEventListener('pointerup', up); cvs.addEventListener('pointercancel', up);
  cvs.addEventListener('wheel', e => { e.preventDefault(); glide = 0; zoomTo(zoom * Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * .0028), e.clientX, e.clientY); }, { passive: false });
  document.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('resize', () => { if (!active) return; size(true); if (!started) home(); });
  document.addEventListener('visibilitychange', () => { if (active && document.hidden && started && !S.over) setPause(true); });

  // ---- clock
  let last = 0, hudT = 0;
  function advance(dt) {
    now += dt; if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('show'); if (shakeT > 0) shakeT -= dt;
    if (glide) { const n = zoom + (glide - zoom) * Math.min(1, dt * 11); if (Math.abs(glide / n - 1) < .012) { zoomTo(glide); glide = 0; } else zoomTo(n); }
    if (!paused) { track(dt); acc += dt; while (acc > 1 / 30) { acc -= 1 / 30; S.step(1 / 30); events(); } fxStep(dt); if (S.over && (ended += dt) > 2.2 && ended < 99) { ended = 100; result(); } }
    if ((hudT -= dt) <= 0) { hudT = .2; hud(); }
  }
  function frame(t) { const dt = Math.min(.1, (t - last) / 1000 || 0); last = t; if (!active) return; if (!window.__manual) { warm(started && !paused ? 4 : 9); advance(dt); draw(); } requestAnimationFrame(frame); }
  function open(o) {
    setup = o || {}; active = true; started = false; glide = 0; ptr.clear(); pinch = null; $('say').classList.remove('show');
    reset(); line(); cards(); size(true); hud(); home(); setPause(true); if (setup.done && !setup.teach) { warm(120); begin(); } else intro(); last = performance.now(); requestAnimationFrame(frame);
  }
  function close() { active = false; paused = true; $('panel').hidden = true; $('say').classList.remove('show'); }
  window.Battle = { open, close, art: A, sound: { audio, burst, tone, horn, get mute() { return mute; }, set mute(m) { if (m !== mute) $('bSnd').click(); } } };
  window.battle = { get S() { return S; }, get sel() { return sel; }, advance, draw, art: A, get view() { return { K, Z, zoom, dpr, vw, vh }; }, get cam() { return cam; }, zoomTo, warm, world };
}
