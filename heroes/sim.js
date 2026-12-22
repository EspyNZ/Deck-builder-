/* Battle rules only: no drawing in here, so battles can be simulated without a screen. */
(function (root) {
  const W = 2080, H = 960;                                  // size of the ground; a soldier stands about 17 units tall
  const FIELD = { x0: 680, x1: 1400, y0: 170, y1: 800 };    // where units may go
  const HILL = { x: 1120, y: 465, rx: 104, ry: 72, h: 34 };
  const ROCKS = [{ x: 945, y: 477, r: 13 }, { x: 1228, y: 565, r: 11 }, { x: 962, y: 491, r: 7 }];
  const SOLID = [{ x: 951, y: 482, r: 19 }, { x: 1228, y: 565, r: 11 }];   // the pair counts as one block, so nobody gets wedged between them

  const KINDS = {
    // ours. label: what to call it; full: men in a whole company; worth: how much one soldier counts for when weighing up a fight
    foot: { side: 0, art: 0, label: 'Militia', full: 20, worth: 1.45, files: 10, gx: 8, gy: 12, walk: 11, run: 21, range: 125, reload: 9.5, acc: [0.45, 0.14], melee: 0.15, morale: 100, loose: 0 },
    guard: { side: 0, art: 5, label: 'Guards', full: 16, worth: 2.7, files: 8, gx: 12, gy: 13, walk: 14, run: 24, range: 142, reload: 4.6, acc: [0.5, 0.2], melee: 0.16, morale: 115, loose: 2.5 },
    riders: { side: 0, art: 6, label: 'Iron Riders', full: 12, worth: 3, files: 6, gx: 16, gy: 25, walk: 23, run: 46, range: 58, reload: 13, acc: [0.42, 0.18], melee: 0.17, morale: 104, loose: 1, size: 5, hp: 2, shock: 1.7, saddle: 1 },
    // the Zikhari
    hooks: { side: 1, art: 2, label: 'Zikhari hooks', ai: 'wait', worth: 1, files: 7, gx: 11, gy: 11, walk: 10, run: 20, melee: 0.18, morale: 78, loose: 3 },
    spears: { side: 1, art: 3, label: 'Zikhari spears', ai: 'flank', worth: 1, files: 7, gx: 11, gy: 11, walk: 11, run: 19, melee: 0.2, morale: 78, loose: 3 },
    bows: { side: 1, art: 4, label: 'Zikhari bows', ai: 'shoot', arrow: 1, worth: .8, files: 10, gx: 10, gy: 11, walk: 10, run: 18, range: 100, reload: 6.5, acc: [0.2, 0.07], melee: 0.08, morale: 62, loose: 3 },
    // bandits: quick to come, quick to go
    cutters: { side: 1, art: 7, label: 'Bandit cutters', ai: 'rush', worth: .95, files: 8, gx: 11, gy: 11, walk: 12, run: 22, melee: 0.19, morale: 66, loose: 3 },
    xbows: { side: 1, art: 8, label: 'Bandit crossbows', ai: 'shoot', arrow: 1, worth: 1.1, files: 10, gx: 10, gy: 11, walk: 10, run: 19, range: 104, reload: 11.5, acc: [0.32, 0.1], melee: 0.08, morale: 60, loose: 2 },
    // the dead: slow, hard to put down with ball, and they never run
    risen: { side: 1, art: 9, label: 'Risen spears', ai: 'rush', dead: 1, save: .22, worth: 1.15, files: 8, gx: 10, gy: 11, walk: 8, run: 13, melee: 0.15, morale: 100, loose: 1.5 },
    wights: { side: 1, art: 10, label: 'Wights', ai: 'rush', dead: 1, save: .3, worth: 1.7, files: 7, gx: 12, gy: 12, walk: 9, run: 16, melee: 0.25, morale: 100, loose: 2 },
    // bonestackers: a shield wall, and axemen who come round it
    shields: { side: 1, art: 11, label: 'Bonestacker shields', ai: 'rush', save: .3, worth: 1.6, files: 9, gx: 9, gy: 10, walk: 10, run: 18, melee: 0.21, morale: 100, loose: .6 },
    axes: { side: 1, art: 12, label: 'Bonestacker axes', ai: 'flank', worth: 1.5, files: 7, gx: 13, gy: 13, walk: 12, run: 24, melee: 0.32, morale: 95, loose: 3 },
    // beasts
    wolves: { side: 1, art: 13, label: 'Wolves', ai: 'flank', beast: 1, worth: .85, files: 7, gx: 14, gy: 14, walk: 18, run: 38, melee: 0.22, morale: 66, loose: 5, size: 3.6 },
    prowlers: { side: 1, art: 14, label: 'Prowlers', ai: 'rush', beast: 1, worth: 6, files: 4, gx: 26, gy: 26, walk: 13, run: 30, melee: 0.62, morale: 150, loose: 4, size: 7.5, hp: 6, few: 1 }
  };

  function height(x, y) {
    const d = Math.hypot((x - HILL.x) / HILL.rx, (y - HILL.y) / HILL.ry);
    if (d >= 1) return 0;
    const t = Math.min(1, (1 - d) / 0.5);                  // flat top, sloping sides
    return HILL.h * t * t * (3 - 2 * t);
  }
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  // who fights when nobody says otherwise: the first battle
  const FIRST = {
    ours: [{ name: 'Skye Company', n: 20, art: 0 }, { name: 'The Lockband', n: 20, art: 1 }],
    foes: [{ kind: 'hooks', n: 20, x: 1030, y: 236 }, { kind: 'spears', n: 20, x: 892, y: 226 }, { kind: 'bows', n: 20, x: 1176, y: 230 }]
  };

  function create(seed, sides) {
    const { ours, foes: theirs } = sides || FIRST;
    let r = (seed || 1) >>> 0;
    const rnd = () => { r = (r + 0x6D2B79F5) >>> 0; let t = Math.imul(r ^ r >>> 15, 1 | r); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const S = { t: 0, units: [], ev: [], shots: [], over: null };

    function addUnit(kind, name, x, y, f, n, art, quick) {
      const k = quick ? { ...KINDS[kind], reload: 7 } : KINDS[kind];   // quicklocks reload faster
      const u = { id: S.units.length, kind, art, k, side: k.side, name, x, y, f, path: [], target: null, state: 'idle', morale: k.morale, hold: false, volley: 0, sol: [], n0: n, kills: 0, lost: 0, fled: 0, contact: 0, think: rnd(), plan: 0 };
      for (let i = 0; i < n; i++) u.sol.push({ u, i, x, y, d: f, st: 'idle', t: rnd() * 9, load: 0, aim: -1, cd: rnd(), jx: (rnd() - .5) * k.loose * 2, jy: (rnd() - .5) * k.loose * 2, slot: i, seed: rnd(), hp: k.hp || 1, dead: false, foe: null, mv: 0 });
      S.units.push(u);
      for (const s of u.sol) { const p = slotPos(u, s); s.x = p[0]; s.y = p[1]; }
      return u;
    }
    function slotPos(u, s) {
      const k = u.k, n = u.sol.length, files = Math.min(k.files, Math.max(4, n)), rank = Math.floor(s.slot / files);
      const inRank = Math.min(files, n - rank * files), file = s.slot % files - (inRank - 1) / 2;
      const c = Math.cos(u.f), q = Math.sin(u.f), lx = file * k.gx + s.jx, ly = rank * k.gy + s.jy;
      return [u.x - q * lx - c * ly, u.y + c * lx - q * ly];
    }
    // hand out places so that nobody has to walk through the whole unit
    function dress(u) {
      const c = Math.cos(u.f), q = Math.sin(u.f), files = Math.min(u.k.files, Math.max(4, u.sol.length));
      const a = u.sol.map(s => ({ s, fw: (s.x - u.x) * c + (s.y - u.y) * q, la: -(s.x - u.x) * q + (s.y - u.y) * c })).sort((p, o) => o.fw - p.fw);
      for (let i = 0; i < a.length; i += files) a.slice(i, i + files).sort((p, o) => p.la - o.la).forEach((e, j) => { e.s.slot = i + j; });
      u.df = u.f;
    }
    const mid = u => { let x = 0, y = 0; for (const s of u.sol) { x += s.x; y += s.y; } const n = u.sol.length || 1; return [x / n, y / n]; };
    const live = side => S.units.filter(u => u.side === side && u.sol.length && u.state !== 'gone');
    const foes = u => live(1 - u.side);
    function nearest(u, steady) {
      let b = null, bd = 1e9; const [x, y] = mid(u);
      for (const e of foes(u)) { if (steady && e.state === 'rout') continue; const m = mid(e), d = Math.hypot(m[0] - x, m[1] - y); if (d < bd) { bd = d; b = e; } }
      return b && { u: b, d: bd, m: mid(b) };
    }
    function shake(u, n) { u.morale = Math.max(0, u.morale - n); }

    function kill(s, by, how, from) {
      if (s.dead) return;
      if (how !== 'blade' && s.u.k.save && rnd() < s.u.k.save) { S.ev.push({ k: 'clash', x: s.x, y: s.y }); return; }   // a shield stops it, or it goes between the ribs
      if (--s.hp > 0) { S.ev.push({ k: 'clash', x: s.x, y: s.y }); shake(s.u, 1.5); return; }
      s.dead = true; const u = s.u;
      u.sol.splice(u.sol.indexOf(s), 1); u.lost++; if (by) by.kills++;
      shake(u, u.k.dead ? 0 : (u.side ? 4 : 4.4) * Math.min(3, 20 / Math.max(8, u.n0)));
      S.ev.push({ k: 'die', x: s.x, y: s.y, d: s.d, unit: u, how, seed: s.seed, slot: s.slot, a: from });
      for (const o of u.sol) if (o.slot === s.slot + Math.min(u.k.files, u.sol.length + 1)) { o.slot = s.slot; break; }   // the man behind steps up
      u.sol.slice().sort((a, b) => a.slot - b.slot).forEach((o, i) => { if (!u.contact) o.slot = i; });
    }

    function segRock(x0, y0, x1, y1) {
      const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1;
      for (const o of ROCKS) {
        const t = clamp(((o.x - x0) * dx + (o.y - y0) * dy) / L, 0, 1), d = Math.hypot(x0 + dx * t - o.x, y0 + dy * t - o.y);
        if (d < o.r - 1 && Math.hypot(o.x - x0, o.y - y0) > o.r + 12) return o;
      }
      return null;
    }
    function lane(s, x1, y1) {                              // never fire through friends
      const dx = x1 - s.x, dy = y1 - s.y, L = dx * dx + dy * dy;
      for (const f of live(s.u.side)) if (f !== s.u) for (const o of f.sol) {
        const t = ((o.x - s.x) * dx + (o.y - s.y) * dy) / L;
        if (t > 0.03 && t < 0.97 && Math.abs((o.x - s.x) * dy - (o.y - s.y) * dx) / Math.sqrt(L) < 5) return false;
      }
      return true;
    }
    const reach = u => u.k.range * (height(...mid(u)) > 12 ? 1.2 : 1);
    function shoot(s, tu) {
      const u = s.u, c = tu.sol.map(o => [Math.hypot(o.x - s.x, o.y - s.y) + rnd() * 30, o]).sort((a, b) => a[0] - b[0]);
      if (!c.length) return false;
      const o = c[Math.floor(rnd() * Math.min(7, c.length))][1], d = Math.hypot(o.x - s.x, o.y - s.y), R = reach(u);
      if (d > R + 14 || !lane(s, o.x, o.y)) return false;
      const up = height(s.x, s.y) - height(o.x, o.y);
      let p = u.k.acc[0] + (u.k.acc[1] - u.k.acc[0]) * clamp(d / R, 0, 1) + (up > 8 ? .08 : up < -8 ? -.05 : 0) + (u.volley > 0 ? .05 : 0);
      const rock = segRock(s.x, s.y, o.x, o.y), arrow = !!u.k.arrow;
      if (rock) p = 0;
      const hit = rnd() < p, a = Math.atan2(o.y - s.y, o.x - s.x);
      let tx = o.x, ty = o.y;
      if (rock) { const q = Math.max(0, Math.hypot(rock.x - s.x, rock.y - s.y) - rock.r); tx = s.x + Math.cos(a) * q; ty = s.y + Math.sin(a) * q; }
      else if (!hit) { const m = d + 6 + rnd() * 34, e = a + (rnd() - .5) * .16; tx = s.x + Math.cos(e) * m; ty = s.y + Math.sin(e) * m; }
      const T = arrow ? .35 + d / 150 : d / 620;
      s.d = a;
      S.shots.push({ t: T, T, x0: s.x, y0: s.y, x1: tx, y1: ty, o: hit ? o : null, by: u, arrow, rock: !!rock, a });
      S.ev.push({ k: arrow ? 'loose' : 'fire', x: s.x, y: s.y, a, unit: u });
      return true;
    }

    const aimed = s => rnd() < .12 && shoot(s, s.foe.u);
    function moveTo(s, x, y, v, dt) {
      let dx = x - s.x, dy = y - s.y, d = Math.hypot(dx, dy);
      if (d < 1.1) { s.mv = 0; return true; }
      for (const o of SOLID) {                              // go round, never into, a rock
        const ox = o.x - s.x, oy = o.y - s.y, od = Math.hypot(ox, oy);
        if (od < o.r + 7 && d > 12 && ox * dx + oy * dy > .2 * od * d) { const k = -oy * dx + ox * dy >= 0 ? d / od : -d / od; dx = (-oy - ox * .12 * Math.sign(k)) * k; dy = (ox - oy * .12 * Math.sign(k)) * k; d = Math.hypot(dx, dy); break; }
      }
      const up = height(s.x + dx / d * 4, s.y + dy / d * 4) - height(s.x, s.y);
      const m = Math.min(d, v * dt * (up > .4 ? .72 : 1));
      s.x += dx / d * m; s.y += dy / d * m; s.mv = v;
      if (d > 2.5) s.d = Math.atan2(dy, dx);
      return false;
    }

    function rout(u) {
      if (u.state === 'rout') return;
      u.state = 'rout'; u.path = []; u.target = null; S.ev.push({ k: 'rout', unit: u });
      for (const f of live(u.side)) if (f !== u) shake(f, 9);
    }

    function foePlan(u, dt) {
      u.think -= dt; if (u.think > 0) return; u.think = .7 + rnd() * .5;
      const n = nearest(u, true) || nearest(u); if (!n) return;
      const [x, y] = mid(u);
      if (u.k.ai === 'shoot') {
        if (n.d < 34) { u.state = 'charge'; u.target = n.u; return; }
        if (n.d > reach(u) * .9) { const a = Math.atan2(y - n.m[1], x - n.m[0]), g = 84; u.path = [[n.m[0] + Math.cos(a) * g, n.m[1] + Math.sin(a) * g]]; u.state = 'move'; }
        else { u.path = []; u.state = 'idle'; }
        return;
      }
      if (n.d < (u.k.beast ? 110 : 82) && !(u.k.ai === 'flank' && u.plan === 0 && n.d > 60)) { u.state = 'charge'; u.target = n.u; u.path = []; return; }
      if (u.k.ai === 'flank' && u.plan === 0) {            // spears go wide and come in on the flank
        const side = u.wide || (u.wide = x < n.m[0] ? -1 : 1), px = clamp(n.m[0] + side * 135, FIELD.x0 + 25, FIELD.x1 - 25);
        if (Math.hypot(px - x, n.m[1] - 10 - y) < 40 || S.t > 80) u.plan = 1;
        u.path = [[px, n.m[1] - 10]]; u.state = 'move'; return;
      }
      if (u.k.ai === 'wait' && n.d < 172 && S.t < 52 && !u.lost) { u.path = []; u.state = 'idle'; return; }   // jeer out of range until the others are ready
      u.path = [n.m]; u.state = 'move';
    }

    const size = s => s.u.k.size || 2.8;
    function step(dt) {
      S.t += dt;
      const all = []; for (const u of S.units) if (u.state !== 'gone') all.push(...u.sol);
      // who is in arm's reach of whom
      for (const u of S.units) u.contact = 0;
      for (const s of all) {
        let b = null, bd = 1e9;
        for (const e of all) if (e.u.side !== s.u.side) { const d = (e.x - s.x) ** 2 + (e.y - s.y) ** 2; if (d < bd) { bd = d; b = e; } }
        s.foe = b; s.fd = Math.sqrt(bd) - (b ? size(s) + size(b) - 5.6 : 0); if (s.fd < 13) s.u.contact++;
      }
      for (const u of S.units) {
        if (u.state === 'gone') continue;
        if (!u.sol.length) { u.state = 'gone'; continue; }
        const k = u.k;
        if (u.volley > 0) u.volley -= dt;
        if (!u.contact && u.state !== 'rout') u.morale = Math.min(k.morale, u.morale + 1.1 * dt);
        if (u.contact) shake(u, dt * (u.side ? .5 : .35));
        if (u.state !== 'rout' && (u.morale < 22 || u.sol.length < (u.k.few ? 1 : Math.min(5, u.n0 * .34))) && !u.k.dead) rout(u);
        if (u.state === 'rout') {
          const home = u.side ? -40 : H + 40;
          for (const s of u.sol.slice()) {
            moveTo(s, s.x + (s.seed - .5) * 30, home, k.run * (.9 + s.seed * .3), dt); s.st = 'run';
            if (u.side ? s.y < -8 : s.y > H + 22) { u.sol.splice(u.sol.indexOf(s), 1); u.fled++; }
          }
          u.morale += dt * 2.6;
          const n = nearest(u, true);
          if (u.sol.length >= Math.min(5, u.n0 * .34) && u.morale > 42 && (!n || n.d > 105) && !u.side) {
            const m = mid(u); u.x = m[0]; u.y = clamp(m[1], FIELD.y0, FIELD.y1 - 12); u.f = -Math.PI / 2; u.state = 'idle'; dress(u); S.ev.push({ k: 'rally', unit: u });
          }
          continue;
        }
        if (u.side) foePlan(u, dt);
        if (u.target && (!u.target.sol.length || u.target.state === 'gone')) { u.target = null; if (u.state === 'charge') u.state = 'idle'; }

        // the unit's own marker moves, and the soldiers keep their places around it
        const far = nearest(u), pace = far && far.d > 190 ? 1.65 : 1;   // quick march until the enemy is near
        let want = null, go = null, v = k.walk * pace;
        if (u.state === 'charge') {
          const n = u.target ? { m: mid(u.target) } : nearest(u);
          if (n) { go = n.m; v = k.run; } else u.state = 'idle';
        } else if (u.state === 'attack' && u.target) {
          const m = mid(u.target), d = Math.hypot(m[0] - u.x, m[1] - u.y);
          if (d > reach(u) * .82) go = m; else want = Math.atan2(m[1] - u.y, m[0] - u.x);
        } else if (u.path.length) go = u.path[0];
        const marching = !!go && !(u.contact > 2 && u.state !== 'move');
        if (marching) {
          const dx = go[0] - u.x, dy = go[1] - u.y, d = Math.hypot(dx, dy);
          if (d < 3) { if (u.state === 'charge') {} else { u.path.shift(); if (!u.path.length && u.state === 'move') u.state = 'idle'; } }
          else {
            want = Math.atan2(dy, dx);
            let lag = 0; for (const s of u.sol) { const p = slotPos(u, s); lag += Math.hypot(p[0] - s.x, p[1] - s.y); } lag /= u.sol.length;
            const off = Math.abs(wrap(want - u.f)), up = height(u.x + dx / d * 5, u.y + dy / d * 5) - height(u.x, u.y);
            const m = Math.min(d, v * dt * (off > 1 ? .25 : 1) * (lag > 14 ? .35 : 1) * (up > .4 ? .72 : 1));
            u.x += dx / d * m; u.y += dy / d * m;
            for (const o of SOLID) { const ex = u.x - o.x, ey = u.y - o.y, ed = Math.hypot(ex, ey) || 1; if (ed < o.r + 6) { u.x = o.x + ex / ed * (o.r + 6) - ey / ed * .5; u.y = o.y + ey / ed * (o.r + 6) + ex / ed * .5; } }
          }
        } else if (!u.contact && want === null) {
          const n = nearest(u, true) || nearest(u);
          if (n && k.range && n.d < reach(u) * 1.7) want = Math.atan2(n.m[1] - u.y, n.m[0] - u.x);
        }
        if (want !== null && !u.contact) { const d = wrap(want - u.f); u.f = wrap(u.f + clamp(d, -2.2 * dt, 2.2 * dt)); if (Math.abs(wrap(u.f - (u.df ?? u.f))) > .8 || u.df === undefined) dress(u); }
        u.x = clamp(u.x, FIELD.x0, FIELD.x1); u.y = clamp(u.y, FIELD.y0, FIELD.y1);
        u.moving = marching;

        // choose what to shoot at
        let aimAt = null;
        if (k.range && !marching && !u.contact) {
          const R = reach(u), c = foes(u).map(e => { const m = mid(e); return [Math.hypot(m[0] - u.x, m[1] - u.y) + (e.state === 'rout' ? 60 : 0) - (e === u.target ? 50 : 0), e, m]; }).filter(e => Math.hypot(e[2][0] - u.x, e[2][1] - u.y) < R && Math.abs(wrap(Math.atan2(e[2][1] - u.y, e[2][0] - u.x) - u.f)) < 1.05).sort((a, b) => a[0] - b[0]);
          if (c.length) aimAt = c[0][1];
        }
        u.aimAt = aimAt;
        const dash = u.state === 'charge' && k.shock, loose = u.contact > 0 || (u.state === 'charge' && nearest(u) && nearest(u).d < 48);
        for (const s of u.sol) {
          s.t += dt; s.cd -= dt; if (k.saddle && s.load > 0 && (marching || s.st === 'run')) s.load -= dt * .5; if (dash && s.st === 'run') s.rush = Math.min(1, (s.rush || 0) + dt);
          if (dash && !(s.load > 0) && s.foe && s.fd < 40 && s.fd > 9 && aimed(s)) { s.load = k.reload; s.flash = S.t; }   // pistols go off on the way in
          if (s.rush && s.foe && s.fd < 10) { const hit = s.rush > .5; s.rush = 0; s.cd = .8 + rnd(); s.st = 'melee'; s.t = 0; S.ev.push({ k: 'clash', x: s.foe.x, y: s.foe.y }); shake(s.foe.u, hit && !s.foe.u.k.dead ? 2.6 : 0); if (hit && rnd() < k.melee * k.shock) kill(s.foe, u, 'blade', s.d); continue; }
          const flee = u.state === 'move' && !u.side;       // the player may pull a unit out of a fight
          if (s.foe && s.fd < 10 && !flee) {                // hand to hand
            s.mv = 0; s.d = Math.atan2(s.foe.y - s.y, s.foe.x - s.x); s.aim = -1;
            if (s.st !== 'melee') { s.st = 'melee'; s.t = 0; }
            if (s.cd <= 0) {
              s.cd = 2.3 + rnd() * 1.5; s.t = 0;
              const up = height(s.x, s.y) - height(s.foe.x, s.foe.y), behind = Math.abs(wrap(s.foe.d - s.d)) < 1.2;
              const p = k.melee * (u.state === 'charge' && u.contact < 9 ? 1.45 : 1) * (behind ? 1.6 : 1) * (up > 2 ? 1.25 : 1);
              S.ev.push({ k: 'clash', x: (s.x + s.foe.x) / 2, y: (s.y + s.foe.y) / 2 });
              if (rnd() < p) { kill(s.foe, u, 'blade', s.d); if (behind) shake(s.foe.u, 1.5); }
            }
            continue;
          }
          if (loose && !flee && s.foe && s.fd < 75) { s.st = 'run'; s.aim = -1; moveTo(s, s.foe.x, s.foe.y, k.run * (.85 + s.seed * .3), dt); continue; }
          const p = slotPos(u, s), there = moveTo(s, p[0], p[1], (u.state === 'charge' ? k.run : k.walk * pace) * 1.35, dt);
          if (!there) { s.st = u.state === 'charge' ? 'run' : 'walk'; s.pace = pace; s.aim = -1; continue; }
          if (Math.abs(wrap(s.d - u.f)) > .1 && s.aim < 0) s.d = u.f;
          if (marching) { s.st = 'walk'; s.pace = pace; continue; }
          if (!k.range) { s.st = 'idle'; continue; }
          if (s.load > 0) { s.load -= dt; s.st = 'reload'; continue; }
          if (!aimAt || (u.hold && u.volley <= 0)) { s.st = aimAt ? 'ready' : 'idle'; s.aim = -1; continue; }
          if (s.aim < 0) { s.aim = u.volley > 0 ? .25 + rnd() * .16 : .7 + rnd() * .9; s.t = 0; }
          s.st = 'aim'; const m = mid(aimAt); s.d = Math.atan2(m[1] - s.y, m[0] - s.x);
          s.aim -= dt;
          if (s.aim <= 0) { s.aim = -1; if (shoot(s, aimAt)) { s.load = k.reload * (.82 + rnd() * .4); s.flash = S.t; } else s.aim = .5; }
        }
        if (u.contact === 0 && u.wasContact) { const m = mid(u); u.x = m[0]; u.y = m[1]; dress(u); if (u.state === 'charge' && !u.side) { u.state = 'idle'; u.target = null; } }
        u.wasContact = u.contact > 0;
      }
      // elbow room, and nobody walks through a rock
      for (let i = 0; i < all.length; i++) {
        const a = all[i]; if (a.dead) continue;
        for (let j = i + 1; j < all.length; j++) {
          const b = all[j], dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, m = (size(a) + size(b)) * (a.u.side === b.u.side ? 1 : 1.34);
          if (d2 < m * m && !b.dead) { const d = Math.sqrt(d2) || .1, p = (m - d) * .25; a.x -= dx / d * p; a.y -= dy / d * p; b.x += dx / d * p; b.y += dy / d * p; }
        }
        for (const o of SOLID) { const dx = a.x - o.x, dy = a.y - o.y, d = Math.hypot(dx, dy) || 1, m = o.r + 3; if (d < m) { a.x = o.x + dx / d * m; a.y = o.y + dy / d * m; } }
      }
      for (const b of S.shots) {
        b.t -= dt; if (b.t > 0) continue;
        if (b.o && !b.o.dead) { kill(b.o, b.by, b.arrow ? 'arrow' : 'ball', b.a); if (b.by.volley > -1.5 && b.by.hold) shake(b.o.u, 1); }
        else S.ev.push({ k: b.rock ? 'chip' : b.arrow ? 'stick' : 'dust', x: b.x1, y: b.y1, a: b.a });
      }
      S.shots = S.shots.filter(b => b.t > 0);
      for (const u of S.units) if (!u.sol.length) u.state = 'gone';
      const a = live(0).length, b = live(1).filter(u => u.state !== 'rout').length;
      S.clear = b ? 0 : (S.clear || 0) + dt;                // won once every band has been running for a while
      if (!S.over) { if (!b && (S.clear > 3 || !live(1).length)) S.over = 'win'; else if (!a) S.over = 'loss'; }
    }

    // orders from the player
    const order = {
      march(u, path) { if (u.state === 'rout' || !path.length) return; u.path = path.map(p => [clamp(p[0], FIELD.x0, FIELD.x1), clamp(p[1], FIELD.y0, FIELD.y1)]); u.target = null; u.state = 'move'; if (u.contact) { const m = mid(u); u.x = m[0]; u.y = m[1]; } },
      attack(u, t) { if (u.state === 'rout') return; if (u.k.shock) { u.target = t; return order.charge(u); } u.path = []; u.target = t; u.state = 'attack'; },
      charge(u) { if (u.state === 'rout') return; const n = nearest(u); if (!n) return; if (!u.target) u.target = n.u; u.path = []; u.state = 'charge'; if (!u.charged || S.t - u.charged > 4) S.ev.push({ k: 'charge', unit: u }); u.charged = S.t; },
      halt(u) { if (u.state === 'rout') return; u.path = []; u.target = null; u.state = 'idle'; },
      hold(u, on) { u.hold = on; },
      volley(u) { u.volley = .9; }
    };

    ours.forEach((o, i) => addUnit(o.kind || 'foot', o.name, 1034 + (i - (ours.length - 1) / 2) * 108, 722, -Math.PI / 2, o.n, o.art === undefined ? KINDS[o.kind || 'foot'].art : o.art, o.quick));
    theirs.forEach((o, i) => addUnit(o.kind, KINDS[o.kind].label, o.x || 1034 + (i - (theirs.length - 1) / 2) * Math.min(142, 640 / theirs.length), o.y || 232, Math.PI / 2, o.n, KINDS[o.kind].art));
    S.units.forEach(dress);
    return Object.assign(S, { step, order, mid, live, reach });
  }
  root.Sim = { create, height, W, H, FIELD, HILL, ROCKS, KINDS };
})(typeof window === 'undefined' ? globalThis : window);
