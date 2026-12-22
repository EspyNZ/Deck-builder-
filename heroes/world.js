/* Campaign rules only: the lie of the land, armies, sites, raids and the city. No drawing in here, so whole campaigns
   can be simulated without a screen. Places are written in the coordinates of the traced world map, then scaled up. */
(function (root) {
  const SC = 7 / 3, W = 3570, H = 2240, C = 16, GW = Math.ceil(W / C), GH = Math.ceil(H / C), DAY = 20;   // world size in map pixels, path cell, seconds in a day
  const up = a => a.map(p => [p[0] * SC, p[1] * SC]);

  // ---- the land, traced from the world map: the Gallogaich Confederacy and the edge of the Ironspine Holds
  const COAST = up([[140, 42], [165, 45], [205, 65], [235, 95], [245, 122], [290, 105], [345, 112], [400, 95], [440, 125], [495, 130], [530, 155], [549, 190], [543, 245], [552, 262], [600, 232], [640, 218], [656, 240], [660, 285], [685, 308], [720, 290], [755, 280], [770, 300], [772, 375], [800, 400], [860, 418], [925, 415], [960, 395], [990, 387], [1008, 405], [1015, 450], [1060, 438], [1115, 430], [1160, 455], [1210, 470], [1250, 510], [1290, 550], [1340, 570], [1380, 610], [1425, 650], [1465, 625], [1500, 610], [1505, 580], [1560, 565], [1700, 560], [1700, 1060], [1130, 1060], [1090, 890], [1060, 855], [1055, 820], [1030, 795], [980, 762], [900, 727], [868, 735], [862, 780], [845, 865], [800, 895], [700, 915], [620, 905], [575, 890], [560, 855], [490, 848], [430, 852], [405, 870], [390, 905], [350, 922], [315, 910], [310, 870], [255, 830], [195, 785], [165, 755], [165, 710], [180, 685], [165, 640], [130, 605], [122, 575], [160, 565], [255, 570], [262, 540], [315, 525], [322, 480], [335, 462], [375, 470], [430, 468], [440, 450], [410, 430], [360, 415], [320, 420], [280, 405], [210, 398], [190, 430], [165, 480], [95, 502], [65, 475], [40, 430], [42, 390], [90, 325], [160, 315], [215, 270], [212, 240], [180, 210], [165, 150], [170, 115]]);
  const PEAKS = [
    up([[892, 545], [945, 505], [1030, 512], [1110, 530], [1180, 565], [1240, 585], [1290, 655], [1350, 705], [1430, 708], [1500, 680], [1515, 580], [1700, 560], [1700, 1060], [1130, 1060], [1092, 890], [1100, 800], [1135, 745], [1085, 680], [1000, 652], [920, 672], [892, 640]]),   // the Ironspine
    up([[648, 522], [695, 545], [770, 602], [838, 672], [842, 700], [805, 735], [752, 728], [716, 690], [625, 662], [590, 600]])];
  const RIDGES = [up([[448, 456], [474, 462]]), up([[540, 462], [560, 428], [588, 388], [614, 402], [628, 440], [606, 466]])];
  const RIVERS = [up([[520, 640], [532, 690], [515, 735], [526, 775], [512, 815], [508, 852]]), up([[430, 372], [440, 318], [480, 300], [520, 282], [545, 290], [554, 258]])];
  const ROADS = [
    [[478, 822], [482, 760], [490, 660], [500, 560], [507, 468], [474, 400], [432, 330], [444, 240], [447, 156]],
    [[474, 400], [380, 388], [260, 366], [140, 384], [98, 372]],
    [[478, 822], [390, 770], [300, 700], [268, 620], [292, 552]],
    [[478, 822], [580, 806], [690, 786], [790, 796], [842, 752], [866, 694], [930, 700], [985, 708]],
    [[866, 694], [866, 606], [846, 520], [886, 462], [1000, 472], [1076, 482]],
    [[490, 660], [545, 668], [592, 690]], [[500, 560], [570, 524], [626, 494], [690, 480], [760, 492], [846, 520]], [[690, 480], [706, 420], [708, 350]], [[474, 400], [540, 342], [578, 300]]].map(up);
  const WOODS = [[250, 700, 55], [205, 650, 42], [325, 745, 34], [370, 300, 66], [320, 235, 52], [520, 200, 40], [625, 300, 36], [700, 845, 46], [640, 860, 32], [1040, 745, 34], [905, 448, 24], [1165, 490, 28], [115, 430, 34], [560, 590, 26], [250, 160, 34], [760, 440, 30], [1370, 655, 26], [410, 600, 28], [930, 760, 18]].map(w => w.map(v => v * SC));
  const HILLS = [[560, 520, 60], [700, 420, 60], [800, 560, 50], [610, 340, 50], [950, 440, 50], [1200, 540, 60], [1330, 640, 50], [940, 690, 50], [700, 800, 60], [420, 540, 50]].map(w => w.map(v => v * SC));

  // ---- places
  const site = (id, type, name, x, y, o) => ({ id, type, name, x: x * SC, y: y * SC, ...o });
  const SITES = [
    site('cathair', 'city', 'Cathair', 470, 818, { own: 1, about: 'Your city, and the only maker of locks in the known world.' }),
    site('timber', 'timber', 'Factor timber yard', 288, 690, { give: { wood: 6 }, guard: [['hooks', 14]], about: 'A Factor town that saws Highland oak for the shipyards.' }),
    site('quays', 'quays', 'Holmtoft Quays', 298, 545, { give: { gold: 12 }, guard: [['hooks', 12], ['bows', 10]], about: 'The old Reda harbour. Its boats still trade along the coast.' }),
    site('smelter', 'smelter', 'Factor smelter', 992, 700, { give: { iron: 5 }, guard: [['spears', 15], ['bows', 12]], about: 'A Factor town that smelts iron from the eastern valleys.' }),
    site('stonefast', 'keep', 'Stonefast', 86, 366, { calm: 1, about: 'The sea cliff fortress of House Mackail.' }),
    site('ardmore', 'village', 'Ardmore Glen', 588, 292, { calm: 1, about: 'The longest inhabited valley in the northern Highlands.' }),
    site('info', 'village', 'Info', 447, 144, { calm: 1, about: 'A harbour town on the north coast.' }),
    site('mines', 'mine', 'The deep mines', 606, 684, { foe: 1, strong: 1, guard: [['hooks', 20], ['spears', 18], ['bows', 18]], about: 'Old workings held by the Zikhari. War parties march from here.' }),
    site('caves', 'caves', 'The eastern caves', 1085, 494, { foe: 1, strong: 1, guard: [['hooks', 20], ['spears', 20], ['hooks', 20], ['bows', 20]], about: 'Home of the Highland Zikhari, under the eastern ridges.' }),
    site('camp', 'camp', 'Karvuli winter camp', 708, 326, { shut: 1, about: 'A Karvuli band wintered in this bay and has not left. Its warriors are still being drawn, so the camp opens in a later version.' })];
  const NAMES = [{ t: 'The Longpass', x: 507, y: 468 }, { t: 'The Crag Gate', x: 630, y: 492 }, { t: 'The Witch\u2019s Shoulder', x: 866, y: 640 }, { t: 'Gulf of Arden', x: 700, y: 945, sea: 1 }, { t: 'Ironspine Holds', x: 1290, y: 800, big: 1 }].map(n => ({ ...n, x: n.x * SC, y: n.y * SC }));
  const FINDS = [[345, 610, 'gold', 25], [600, 560, 'iron', 10], [720, 870, 'gold', 30], [240, 330, 'gold', 35], [500, 170, 'wood', 12], [820, 450, 'iron', 12], [930, 745, 'wood', 14], [1210, 520, 'gold', 40]].map(f => ({ x: f[0] * SC, y: f[1] * SC, k: f[2], n: f[3] }));
  const POOL = ['The Quay Company', 'Ironfoot Company', 'The Tanners', 'Wester Company', 'Old Town Company', 'The Saltway Company'];

  // ---- measuring the land
  const inside = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
  const toLine = (L, x, y, shut) => { let m = 1e9; for (let i = shut ? 0 : 1, j = shut ? L.length - 1 : 0; i < L.length; j = i++) { const a = L[j], b = L[i], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))), d = (a[0] + dx * t - x) ** 2 + (a[1] + dy * t - y) ** 2; if (d < m) m = d; } return Math.sqrt(m); };
  function smooth(L) { const o = []; for (let i = 0; i < L.length - 1; i++) { const a = L[i - 1] || L[i], b = L[i], c = L[i + 1], d = L[i + 2] || c; for (let k = 0; k < 8; k++) { const t = k / 8, f = n => .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3); o.push([f(0), f(1)]); } } o.push(L[L.length - 1]); return o; }
  const roads = ROADS.map(smooth), rivers = RIVERS.map(smooth);
  let field = null;
  function land() {                                         // distances on a grid, shared by the paths and the painter
    if (field) return field; const n = (GW + 1) * (GH + 1), F = { coast: new Float32Array(n), peak: new Float32Array(n), road: new Float32Array(n), river: new Float32Array(n), wood: new Float32Array(n), hill: new Float32Array(n) };
    for (let j = 0; j <= GH; j++) for (let i = 0; i <= GW; i++) {
      const x = i * C, y = j * C, k = j * (GW + 1) + i; F.coast[k] = toLine(COAST, x, y, 1) * (inside(COAST, x, y) ? 1 : -1);
      let p = -1e9; for (const P of PEAKS) p = Math.max(p, toLine(P, x, y, 1) * (inside(P, x, y) ? 1 : -1)); for (const R of RIDGES) p = Math.max(p, 34 - toLine(R, x, y)); F.peak[k] = p;
      F.road[k] = Math.min(...roads.map(r => toLine(r, x, y))); F.river[k] = Math.min(...rivers.map(r => toLine(r, x, y)));
      let w = -1; for (const f of WOODS) w = Math.max(w, 1 - Math.hypot(x - f[0], y - f[1]) / f[2]); F.wood[k] = w; let h = 0; for (const f of HILLS) h = Math.max(h, 1 - Math.hypot(x - f[0], y - f[1]) / f[2]); F.hill[k] = Math.max(h, Math.min(1, 1 + p / 90));
    }
    const at = (A, x, y) => { const gx = Math.max(0, Math.min(GW - .001, x / C)), gy = Math.max(0, Math.min(GH - .001, y / C)), i = gx | 0, j = gy | 0, u = gx - i, v = gy - j, k = j * (GW + 1) + i; return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + GW + 1] * (1 - u) + A[k + GW + 2] * u) * v; };
    const pace = new Float32Array(GW * GH); for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {   // share of full speed, 0 where nobody can go
      const x = i * C + C / 2, y = j * C + C / 2, r = at(F.road, x, y); pace[j * GW + i] = at(F.coast, x, y) < 9 && r > 14 ? 0 : r < 13 ? 1 : at(F.peak, x, y) > -2 ? 0 : at(F.river, x, y) < 9 ? .2 : at(F.wood, x, y) > .12 ? .36 : at(F.hill, x, y) > .35 ? .46 : .62;
    }
    return field = { ...F, at, pace };
  }
  const paceAt = (x, y) => land().pace[Math.max(0, Math.min(GH - 1, y / C | 0)) * GW + Math.max(0, Math.min(GW - 1, x / C | 0))];
  function near(x, y) { if (paceAt(x, y)) return [x, y]; for (let r = 1; r < 40; r++) { let b = null, bd = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r) { const X = x + i * C, Y = y + j * C; if (X > 0 && Y > 0 && X < W && Y < H && paceAt(X, Y)) { const d = Math.hypot(i, j); if (d < bd) { bd = d; b = [((X / C | 0) + .5) * C, ((Y / C | 0) + .5) * C]; } } } if (b) return b; } return [x, y]; }
  function path(x0, y0, x1, y1) {                           // quickest way, preferring roads
    const { pace } = land(); [x0, y0] = near(x0, y0); [x1, y1] = near(x1, y1); const s = (y0 / C | 0) * GW + (x0 / C | 0), e = (y1 / C | 0) * GW + (x1 / C | 0); if (s === e) return [[x1, y1]];
    const G = new Float32Array(GW * GH).fill(1e9), from = new Int32Array(GW * GH).fill(-1), heap = [], ex = e % GW, ey = e / GW | 0, h = k => Math.hypot(k % GW - ex, (k / GW | 0) - ey);
    const push = (f, k) => { let i = heap.length; heap.push([f, k]); while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[i][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
    G[s] = 0; push(h(s), s); const done = new Uint8Array(GW * GH); while (heap.length) {
      const k = pop()[1]; if (done[k]) continue; done[k] = 1; if (k === e) break; const x = k % GW, y = k / GW | 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= GW || Y >= GH) continue; const q = Y * GW + X; if (!pace[q] || (i && j && (!pace[y * GW + X] || !pace[Y * GW + x]))) continue; const c = G[k] + Math.hypot(i, j) * 2 / (pace[k] + pace[q]); if (c < G[q]) { G[q] = c; from[q] = k; push(c + h(q), q); } }
    }
    if (from[e] < 0) return null; const o = [[x1, y1]]; for (let k = from[e]; k !== s && k >= 0; k = from[k]) o.push([(k % GW + .5) * C, ((k / GW | 0) + .5) * C]); o.reverse();
    return o.map((p, i) => { const a = o[i - 1], b = o[i + 1]; return a && b ? [(a[0] + p[0] * 2 + b[0]) / 4, (a[1] + p[1] * 2 + b[1]) / 4] : p; });
  }

  // ---- a campaign. Everything in S is plain data, so it can be saved as it stands.
  const SPEED = 40, SIGHT = 250, TILE = 48, FW = Math.ceil(W / TILE), FH = Math.ceil(H / TILE);
  const COST = { man: 2, company: { gold: 50, iron: 10 }, locks: { gold: 20, iron: 15 }, barracks: { gold: 60, wood: 30 } };
  const men = us => us.reduce((n, u) => n + u.n, 0), KEYS = ['gold', 'wood', 'iron'];
  function create(old, seed) {
    const S = old || {
      v: 1, t: 0, seed: seed || (Date.now() % 1e6 | 0) + 1, gold: 60, wood: 0, iron: 10, pool: 12, barracks: 0, used: 0, over: null, met: {},
      army: { x: 478 * SC, y: 826 * SC, path: [], to: null, units: [{ name: 'Skye Company', n: 20, art: 0 }, { name: 'The Lockband', n: 20, art: 1 }], general: 'Captain Randal' },
      home: [{ name: 'The City Watch', n: 14, art: 1 }], bands: [], own: { cathair: 1 }, raid: 130, raids: 0, finds: FINDS.map(() => 1), fog: Array(FW * FH).fill(0).join(''), won: 0, lost: 0
    };
    if (!old) for (const s of SITES) if (s.guard) S.bands.push({ id: S.bands.length + 1, x: s.x, y: s.y + 26, at: s.id, units: s.guard.map(g => ({ kind: g[0], n: g[1] })), path: [] });
    let fog = Uint8Array.from(S.fog, c => +c), ev = [], meet = null;
    const rnd = () => { S.seed = S.seed * 16807 % 2147483647; return S.seed / 2147483647; }, say = (k, o) => ev.push({ k, ...o });
    const siteOf = id => SITES.find(s => s.id === id), eyes = () => [[S.army.x, S.army.y, SIGHT], ...SITES.filter(s => S.own[s.id]).map(s => [s.x, s.y, s.type === 'city' ? 330 : 220])];
    const sees = (x, y) => eyes().some(e => Math.hypot(e[0] - x, e[1] - y) < e[2]), atHome = () => Math.hypot(S.army.x - SITES[0].x, S.army.y - SITES[0].y) < 62;
    let fogRev = 1; function look() { let n = 0; for (const [x, y, r] of eyes()) for (let j = Math.floor((y - r) / TILE); j <= (y + r) / TILE; j++) for (let i = Math.floor((x - r) / TILE); i <= (x + r) / TILE; i++) if (i >= 0 && j >= 0 && i < FW && j < FH && !fog[j * FW + i] && Math.hypot((i + .5) * TILE - x, (j + .5) * TILE - y) < r) { fog[j * FW + i] = 1; n++; } if (n) fogRev++; }
    function show(x, y, r) { for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) if (Math.hypot((i + .5) * TILE - x, (j + .5) * TILE - y) < r) fog[j * FW + i] = 1; fogRev++; }
    const income = () => { const o = { gold: 10, wood: 0, iron: 0 }; for (const s of SITES) if (S.own[s.id] && s.give) for (const k in s.give) o[k] += s.give[k]; return o; };
    function walk(m, v, dt) {                               // along the path, slower on rough ground
      let left = v * dt * Math.max(.2, paceAt(m.x, m.y)); while (left > 0 && m.path.length) { const p = m.path[0], dx = p[0] - m.x, dy = p[1] - m.y, d = Math.hypot(dx, dy); if (d > .5) m.d = Math.atan2(dy, dx); if (d <= left) { m.x = p[0]; m.y = p[1]; m.path.shift(); left -= d; } else { m.x += dx / d * left; m.y += dy / d * left; left = 0; } } m.go = m.path.length > 0;
    }
    function eta(m, v) { let t = 0, x = m.x, y = m.y; for (const p of m.path) { t += Math.hypot(p[0] - x, p[1] - y) / (v * Math.max(.2, paceAt((x + p[0]) / 2, (y + p[1]) / 2))); [x, y] = p; } return t; }
    function sendRaid() {
      const from = SITES.filter(s => s.strong && !S.own[s.id]); if (!from.length) return; const s = from[S.raids % from.length], k = S.raids++; const mine = SITES.filter(q => S.own[q.id] && q.type !== 'city' && !q.strong && !q.calm), goal = k > 1 && mine.length && rnd() < .4 ? mine[rnd() * mine.length | 0] : SITES[0];
      const size = Math.min(20, 10 + k * 2), kinds = ['hooks', 'bows', 'spears'].slice(0, k < 1 ? 1 : k < 4 ? 2 : 3), b = { id: 100 + k, x: s.x, y: s.y + 26, raid: 1, to: goal.id, units: kinds.map(q => ({ kind: q, n: size })), path: path(s.x, s.y + 26, goal.x, goal.y + 22) || [] };
      S.bands.push(b); say('raid', { band: b, from: s, goal, eta: eta(b, SPEED * .62) });
    }
    function step(dt) {
      if (S.over || meet) return; const day = Math.floor(S.t / DAY); S.t += dt; const m = S.army;
      if (Math.floor(S.t / DAY) > day) { const n = income(); for (const k of KEYS) S[k] += n[k]; S.pool = Math.min(S.barracks ? 60 : 30, S.pool + (S.barracks ? 8 : 4)); say('day'); }
      if (S.t > S.raid) { S.raid = S.t + 115 + rnd() * 40; sendRaid(); }
      if (men(m.units)) walk(m, SPEED, dt); else m.path = []; look();
      for (const b of S.bands) if (b.raid) { walk(b, SPEED * .62, dt); if (!b.path.length) { const g = siteOf(b.to); if (g.type === 'city') { clash(b, 'city'); return; } b.raid = 0; b.at = g.id; b.x = g.x; b.y = g.y + 26; delete S.own[g.id]; say('taken', { site: g }); } }
      for (const b of S.bands) { const d = Math.hypot(b.x - m.x, b.y - m.y); if (b.shy && d > 70) b.shy = 0; if (!b.shy && d < 34 && men(m.units)) { clash(b, atHome() ? 'city' : 'field'); return; } }
      FINDS.forEach((f, i) => { if (S.finds[i] && Math.hypot(f.x - m.x, f.y - m.y) < 30 && men(m.units)) { S.finds[i] = 0; S[f.k] += f.n; say('find', { f }); } });
      if (!m.go && m.to) { const s = siteOf(m.to); m.to = null; if (s && Math.hypot(s.x - m.x, s.y - m.y) < 80) arrive(s); }
    }
    function arrive(s) {
      if (s.type === 'city') return say('city'); if (s.shut) return say('shut', { site: s }); if (S.bands.some(b => b.at === s.id)) return;
      if (s.calm) {
        if (S.met[s.id]) return say('again', { site: s });
        if (s.id === 'stonefast') { if (!S.won) return say('visit', { site: s, text: 'Alasdair Mackail hears you out. Take a Zikhari stronghold, and he will lend you men.' }); S.met[s.id] = 1; const u = { name: 'The Stonefast Company', n: 18, art: 0 }; if (S.army.units.length < 5) S.army.units.push(u); else S.home.push(u); return say('visit', { site: s, text: 'House Mackail keeps its word. The Stonefast Company joins you, 18 strong.' }); }
        S.met[s.id] = 1; if (s.id === 'info') { show(s.x, s.y, 620); return say('visit', { site: s, text: 'The harbour folk mark the northern coast on your map.' }); } S.pool += 10; return say('visit', { site: s, text: 'Ten from the glen take the road to Cathair to enlist.' });
      }
      if (!S.own[s.id]) { S.own[s.id] = 1; look(); if (s.strong) { S.won++; if (SITES.every(q => !q.strong || S.own[q.id])) S.over = 'win'; } say(s.strong ? 'fort' : 'own', { site: s }); }
    }
    function clash(b, where) { const mine = where === 'city' ? [...(atHome() ? S.army.units : []), ...S.home].slice(0, 5) : S.army.units.slice(); if (!men(mine)) { if (where === 'city') { S.over = 'loss'; say('fall'); } return; } S.army.path = where === 'city' && !atHome() ? S.army.path : []; meet = { band: b, where, mine }; say('meet'); }
    function withdraw() { if (!meet || meet.where === 'city') return; const b = meet.band; b.shy = 1; S.army.to = null; const p = path(S.army.x, S.army.y, SITES[0].x, SITES[0].y + 20); if (p) S.army.path = p.slice(0, 7); meet = null; }
    // what the battle left behind: men standing in each of our units and each of theirs
    function settle(ours, theirs, won) {
      const { band: b, where, mine } = meet; meet = null; mine.forEach((u, i) => { S.lost += u.n - ours[i]; u.n = ours[i]; }); S.army.units = S.army.units.filter(u => u.n > 0); S.home = S.home.filter(u => u.n > 0); let loot = 0;
      if (won) { loot = 6 + Math.round(men(b.units) * .5); S.gold += loot; S.bands = S.bands.filter(q => q !== b); const s = b.at && siteOf(b.at); if (s) arrive(s); }
      else {
        b.units.forEach((u, i) => { u.n = theirs[i]; }); b.units = b.units.filter(u => u.n > 0); if (!b.units.length) b.units = [{ kind: 'hooks', n: 5 }]; b.shy = 1;
        if (where === 'city') { S.over = 'loss'; say('fall'); } else { const c = SITES[0]; Object.assign(S.army, { x: c.x + 18, y: c.y + 20, path: [], to: null, go: false }); say('beaten'); }
      }
      return loot;
    }
    const can = c => KEYS.every(k => S[k] >= (c[k] || 0)), pay = c => { for (const k of KEYS) S[k] -= c[k] || 0; };
    const order = {
      march(x, y, id) { const p = path(S.army.x, S.army.y, x, y); if (!p || !men(S.army.units)) return false; S.army.path = p; S.army.to = id || null; return true; },
      halt() { S.army.path = []; S.army.to = null; },
      fill(u) { const n = Math.min(20 - u.n, S.pool, Math.floor(S.gold / COST.man)); if (n > 0) { u.n += n; S.pool -= n; S.gold -= n * COST.man; } return n; },
      raise() { const list = atHome() && S.army.units.length < 5 ? S.army.units : S.home; if (!can(COST.company) || S.pool < 20 || list.length > 4) return false; pay(COST.company); S.pool -= 20; list.push({ name: POOL[S.used % POOL.length] + (S.used >= POOL.length ? ' II' : ''), n: 20, art: S.used % 3 === 2 ? 0 : 1 }); S.used++; return true; },
      locks(u) { if (u.quick || !can(COST.locks)) return false; pay(COST.locks); u.quick = 1; return true; },
      barracks() { if (S.barracks || !can(COST.barracks)) return false; pay(COST.barracks); S.barracks = 1; return true; },
      move(u) { if (!atHome()) return false; const a = S.army.units, h = S.home, i = a.indexOf(u); if (i >= 0) { if (h.length > 4) return false; a.splice(i, 1); h.push(u); } else { if (a.length > 4) return false; h.splice(h.indexOf(u), 1); a.push(u); } return true; }
    };
    look();
    return { S, step, order, withdraw, settle, income, can, sees, atHome, eta, rnd, siteOf, get fog() { return fog; }, get fogRev() { return fogRev; }, get meet() { return meet; }, take() { const e = ev; ev = []; return e; }, save() { return JSON.stringify({ ...S, fog: fog.join('') }); } };
  }

  // ---- a battle fought by the captain, without the player: hold fire, then volley when they are close
  function quick(Sim, ours, foes, seed) {
    const B = Sim.create(seed, { ours, foes }); let k = 0; while (!B.over && B.t < 240) {
      if (k++ % 6 === 0) for (const u of B.live(0)) {
        if (u.state === 'rout' || u.contact) continue; const m = B.mid(u); let t = null, d = 1e9; for (const e of B.live(1)) if (e.state !== 'rout') { const q = B.mid(e), l = Math.hypot(q[0] - m[0], q[1] - m[1]); if (l < d) { d = l; t = e; } } if (!t) continue;
        u.hold = t.kind !== 'bows'; if (u.hold) { if (d < 72) B.order.volley(u); } else if (d > B.reach(u) * .8 && u.state !== 'attack' && B.t > 14) B.order.attack(u, t);
      } B.step(1 / 30); B.ev.length = 0;
    }
    return result(B);
  }
  const result = B => { const l = s => B.units.filter(u => u.side === s).map(u => u.n0 - u.lost); return { ours: l(0), theirs: l(1), won: B.over === 'win' }; };
  root.World = { W, H, C, GW, GH, DAY, SPEED, TILE, FW, FH, SITES, NAMES, FINDS, COAST, PEAKS, RIDGES, COST, roads, rivers, land, path, paceAt, create, quick, result, men };
})(typeof window === 'undefined' ? globalThis : window);
