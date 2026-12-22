/* Every picture in the battle is drawn here in code.
   Figures are posed as small jointed models, then drawn pixel by pixel from eight sides, so each view shows the right
   straps, buttons and faces. Close up, four art pixels cover one unit of ground; further out the same models are drawn at two. */
(function (root) {
  const F = 64, OX = 32, OY = 46;                           // model frame, and where the feet stand in it; q below is how many pixels each model step gets
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const hex = s => { const k = parseInt(s.slice(1), 16); return (255 << 24 | (k & 255) << 16 | (k >> 8 & 255) << 8 | k >> 16) >>> 0; };
  const blend = (a, b, t) => { let o = 0xff000000; for (const k of [0, 8, 16]) o |= Math.round((a >> k & 255) * (1 - t) + (b >> k & 255) * t) << k; return o >>> 0; };
  const fine = R => { R.x = []; for (let i = 0; i < R.length * 2 - 1; i++) R.x.push(i & 1 ? blend(R[i >> 1], R[(i >> 1) + 1], .5) : R[i >> 1]); return R; };
  const ramp = (...a) => fine(a.map(hex));                  // darkest to lightest, with in-between shades for close up
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), lerp = (a, b, t) => a + (b - a) * t;
  const dir8 = a => ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;

  const SKIN = ramp('#8a5338', '#b97a55', '#dfa57e', '#f3c9a3'), INK = hex('#19130f');
  const WOOD = ramp('#3f2415', '#64391f', '#8b5530', '#b0733f'), STEEL = ramp('#4c515c', '#737a87', '#a3abb7', '#e6ebf0'), LEATHER = ramp('#3d2717', '#5d3c22', '#85582f', '#a97843');
  const WHITE = ramp('#8f866f', '#bdb39a', '#e2dac4', '#faf5e6'), GOLD = hex('#e3b445'), SHOE = ramp('#120e0c', '#221b18', '#3a302b', '#5a4c44');
  const GLOVE = ramp('#6d4a22', '#956a34', '#bd8f50', '#dcb679'), BLUSH = ramp('#94503a', '#c47a58', '#e39a78', '#f0b697'), PINK = ramp('#6b3a2c', '#8d5440', '#a96f55', '#c08a6c');
  const GAITER = ramp('#4b4a4a', '#6f6d69', '#97938a', '#b9b4a8'), BREECH = ramp('#8b7f66', '#b7a988', '#dacfb2', '#f1e9d3');

  // Uniforms follow the deck builder's pictures: Skye Company in navy and red with blue bonnets, the Lockband in tricorns and their own coats.
  const LOOKS = {
    skye: [{ coat: ramp('#131a30', '#1f2b4e', '#30437a', '#4b64a3'), face: ramp('#6e1518', '#9e2322', '#c93a30', '#e2604c'), lace: hex('#e9e2cf'), belt: ramp('#5f3c1f', '#85582f', '#b17c44', '#cf9c60'), hat: 'bonnet', glove: GLOVE, hatC: ramp('#152449', '#223a72', '#3658a0', '#5c80c4'), hair: ramp('#3b2314', '#5a3820', '#7b4f2e', '#9a693f') },
      { coat: ramp('#131a30', '#1f2b4e', '#30437a', '#4b64a3'), face: ramp('#6e1518', '#9e2322', '#c93a30', '#e2604c'), lace: hex('#e9e2cf'), belt: ramp('#5f3c1f', '#85582f', '#b17c44', '#cf9c60'), hat: 'bonnet', glove: GLOVE, hatC: ramp('#152449', '#223a72', '#3658a0', '#5c80c4'), hair: ramp('#6b431d', '#94602a', '#bd8440', '#dba95f'), tash: 1 }],
    lock: [[['#3d0f16', '#651a22', '#8f2a30', '#b54740'], 'tricorn'], [['#5a2410', '#86381a', '#b35428', '#d57a42'], 'brim'], [['#15281b', '#234029', '#365a39', '#55794f'], 'tricorn'], [['#33170f', '#552619', '#7a3a27', '#a05840'], 'brim']].map(([c, hat], i) => ({
      coat: ramp(...c), face: [ramp('#8b7f66', '#b7a988', '#d9cba6', '#f1e9d3'), ramp('#5a2410', '#86381a', '#b35428', '#d57a42'), ramp('#6d5a34', '#93794a', '#b99c66', '#d8c08c'), ramp('#24303f', '#35485c', '#50687e', '#7690a4')][i], belt: WHITE, hat, bag: 1, plume: i === 1,
      hatC: i === 1 ? ramp('#3b2415', '#5a3a22', '#7d5534', '#a1754c') : i === 3 ? ramp('#241d18', '#3b3029', '#57483d', '#796757') : ramp('#0f0d10', '#211d22', '#39333a', '#5b525a'), trim: hex(i ? '#b89a5c' : '#d8ccb0'),
      hair: [ramp('#2a1b12', '#452d1c', '#63432a', '#825a39'), ramp('#6b3414', '#93501f', '#ba7133', '#d99550'), ramp('#55504a', '#7e776e', '#a69e92', '#ccc4b6'), ramp('#3b2314', '#5a3820', '#7b4f2e', '#9a693f')][i], tash: i === 2, beard: i === 3 }))
  };
  const EYE = hex('#0d1215'), GLINT = hex('#e4f6ee'), VETH = ramp('#2f6470', '#6fb3bd', '#b9e9ea', '#f1ffff'), ROPE = ramp('#6d5128', '#97733c', '#c39d5a', '#e2c383');
  const ZIK = {
    hooks: [['#33432f', '#506749', '#768f68', '#a3ba8e', '#5a1f19', '#803023'], ['#3b4a26', '#5b6f37', '#83994f', '#b0c376', '#4a2a1c', '#6d402a']],
    spears: [['#17452f', '#256a43', '#3a945b', '#6cc083', '#2f2838', '#4b4058'], ['#2d4636', '#486a52', '#6b9273', '#99bd9a', '#35303a', '#554c5e']],
    bows: [['#454928', '#696f3c', '#929955', '#bdc37c', '#4d3819', '#745627'], ['#374636', '#566a51', '#7d9371', '#aabd97', '#3f3a1f', '#62592e']]
  };

  // ---- a tiny figure painter
  const buf = new Uint32Array(F * F * 4); let q = 2, N = 128, bump = 0;   // bump: lets a painter push one pixel lighter or darker
  function tone(R, nx, ny, x, y) {                          // light from the north-west, with a broken edge between shades
    const l = -nx * .6 - ny * .62 + ((x + y & 1) - .5) * (q > 1 ? .1 : .13) + bump; bump = 0;
    if (q === 1) return R[l > .52 ? 3 : l > .02 ? 2 : l > -.5 ? 1 : 0];
    const k = Math.round((l + .98) / .255 - 1); return R.x[k < 0 ? 0 : k > 6 ? 6 : k];
  }
  const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < N && y < N) buf[y * N + x] = c; };
  const near = (a, b, w) => Math.abs(a - b) < w;

  function figure(a, o) {                                   // a: facing; o: lean (falling over), variant
    const parts = [], ca = Math.cos(a), sa = Math.sin(a), th = o.lean || 0, ct = Math.cos(th), st = Math.sin(th);
    const down = Math.abs(th) > 1.1, base = down ? (th < 0 ? 0 : Math.PI) : Math.PI / 2 - a;
    const P = (f, r, z) => { const g = f * ct + z * st, h = Math.max(down ? 1 : 0, z * ct - f * st); const wx = g * ca - r * sa, wy = g * sa + r * ca; return [(OX + wx) * q, (OY + wy * .55 - h * (down ? .9 : 1)) * q, wy + (down ? h * .4 : 0)]; };
    const add = (d, fn) => parts.push([d, parts.length, fn]);
    const cap = (p, e, r0, r1, R, bias, over) => add((p[2] + e[2]) / 2 + (bias || 0), () => {
      r0 *= q; r1 *= q; const dx = e[0] - p[0], dy = e[1] - p[1], L = dx * dx + dy * dy || .001, m = Math.max(r0, r1) + 1;
      for (let y = Math.floor(Math.min(p[1], e[1]) - m); y <= Math.max(p[1], e[1]) + m; y++) for (let x = Math.floor(Math.min(p[0], e[0]) - m); x <= Math.max(p[0], e[0]) + m; x++) {
        const t = Math.max(0, Math.min(1, ((x + .5 - p[0]) * dx + (y + .5 - p[1]) * dy) / L)), r = r0 + (r1 - r0) * t, ex = x + .5 - p[0] - dx * t, ey = y + .5 - p[1] - dy * t, d = Math.hypot(ex, ey);
        if (d <= r) { const RR = over && over(t, ex / r) || R; put(x, y, RR.length ? tone(RR, ex / r, ey / r, x, y) : RR); }
      }
    });
    const blob = (p, rx, ry, R, bias, paint) => add(p[2] + (bias || 0), () => {
      rx *= q; ry *= q;
      for (let y = Math.floor(p[1] - ry - 1); y <= p[1] + ry + 1; y++) for (let x = Math.floor(p[0] - rx - 1); x <= p[0] + rx + 1; x++) {
        const u = (x + .5 - p[0]) / rx, v = (y + .5 - p[1]) / ry; if (u * u + v * v > 1) continue;
        const c = paint && paint(u, v, wrap(base - Math.asin(Math.max(-1, Math.min(1, u)))), x, y); put(x, y, c && c.length ? tone(c, u, v, x, y) : c || tone(R, u, v, x, y));
      }
    });
    // torso: painted by which side of the body each pixel belongs to
    const trunk = (p, e, width, R, paint, bias) => add((p[2] + e[2]) / 2 + (bias || 0), () => {
      const dx = e[0] - p[0], dy = e[1] - p[1], L2 = dx * dx + dy * dy || 1, L = Math.sqrt(L2), sw = (down ? 1 : Math.hypot(sa, .76 * ca)) * q, m = 7 * q;
      for (let y = Math.floor(Math.min(p[1], e[1]) - m); y <= Math.max(p[1], e[1]) + m; y++) for (let x = Math.floor(Math.min(p[0], e[0]) - m); x <= Math.max(p[0], e[0]) + m; x++) {
        const t = ((x + .5 - p[0]) * dx + (y + .5 - p[1]) * dy) / L2; if (t < 0 || t > 1) continue;
        const s = ((x + .5 - p[0]) * -dy + (y + .5 - p[1]) * dx) / L, w = width(t) * sw, u = s / w; if (Math.abs(u) > 1) continue;
        const c = paint(t, wrap(base - Math.asin(u)), u, x, y); if (c === 0) { bump = 0; continue; }
        put(x, y, c && c.length ? tone(c, u * .95, (.5 - t) * .7, x, y) : c || tone(R, u * .95, (.5 - t) * .7, x, y)); bump = 0;
      }
    });
    const rod = (pts, w, cols, bias, w2) => add(pts.reduce((s, p) => s + p[2], 0) / pts.length + (bias || 0), () => {
      for (let i = 0; i < pts.length - 1; i++) {
        const p = pts[i], e = pts[i + 1], n = Math.max(1, Math.ceil(Math.max(Math.abs(e[0] - p[0]), Math.abs(e[1] - p[1])))), flat = Math.abs(e[0] - p[0]) > Math.abs(e[1] - p[1]), R = cols[i], ww = q > 1 ? (w2 ? w2[i] : w[i] * 2) : w[i];
        for (let k = 0; k <= n; k++) {
          const W = ww.length ? Math.round(lerp(ww[0], ww[1], k / n)) : ww, off = q > 1 ? W >> 1 : 0, x = Math.floor(lerp(p[0], e[0], k / n)) - (flat ? 0 : off), y = Math.floor(lerp(p[1], e[1], k / n)) - (flat ? off : 0);
          for (let j = 0; j < W; j++) put(x + (flat ? 0 : j), y + (flat ? j : 0), !R.length ? R : q === 1 ? R[W === 1 ? 2 : j === 0 ? 3 : 1] : R.x[W === 1 ? 4 : Math.round(6 - j / (W - 1) * 5)]);
        }
      }
    });
    const dot = (p, w, h, c, bias) => { if (q > 1) add(p[2] + (bias || 0), () => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(Math.floor(p[0]) + i - (w >> 1), Math.floor(p[1]) + j - (h >> 1), c.length ? c[j ? 1 : 2] : c); }); };
    const finish = () => { parts.sort((p, e) => p[0] - e[0] || p[1] - e[1]); for (const p of parts) p[2](); };
    return { P, cap, blob, trunk, rod, dot, add, finish, base, down };
  }
  function edge() {                                         // a dark line round the outside, tinted by what it borders when close up
    const src = buf.slice(0, N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (src[i]) continue; const c = (x && src[i - 1]) || (x < N - 1 && src[i + 1]) || (y && src[i - N]) || (y < N - 1 && src[i + N]); if (c) buf[i] = q > 1 ? blend(c, INK, .8) : INK; }
  }
  const elbow = (p, q, f, r, z) => [(p[0] + q[0]) / 2 + f, (p[1] + q[1]) / 2 + r, (p[2] + q[2]) / 2 + z];

  // stride: where each foot is through a six-step walk
  function feet(pose, f, n, long) {
    if (pose !== 'walk') return [[0, 0], [0, 0]];
    const w = f / n * Math.PI * 2, g = p => [Math.sin(p) * long, Math.max(0, Math.cos(p)) * 2.4]; return [g(w), g(w + Math.PI)];
  }

  function human(K, a, pose, f, o) {
    const G = figure(a, o), { P } = G, V = (p) => P(p[0], p[1], p[2]);
    const kneel = pose === 'kneel', lunge = pose === 'melee' && f === 1, bob = pose === 'walk' ? Math.abs(Math.sin(f / 6 * Math.PI * 2)) * -.8 + .4 : 0;
    const dz = bob + (kneel ? -5 : 0) + (lunge ? -1.5 : 0), df = lunge ? 3 : pose === 'fire' ? -1.2 : pose === 'walk' ? .5 : 0, step = feet(pose, f, 6, 4.4);
    // legs
    [-1, 1].forEach((s, i) => {
      const hip = [df * .6, s * 2, 10.5 + dz]; let foot = [step[i][0], s * 2.1, step[i][1]], knee = [hip[0] * .5 + foot[0] * .5 + 1 + step[i][1] * .5, s * 2.2, 5.5 + dz * .5 + step[i][1] * .4];
      if (kneel) { if (s > 0) { knee = [0, 2.8, 1.2]; foot = [-5, 2.8, .8]; } else { knee = [4, -2.2, 5]; foot = [4, -2.2, 0]; } }
      if (lunge) { foot = s < 0 ? [7, -2, 0] : [-3.5, 2.2, 0]; knee = s < 0 ? [6, -2, 5.5] : [0, 2.2, 5]; }
      if (pose === 'aim' || pose === 'fire') foot[0] = s < 0 ? 2.4 : -2;
      if (o.lean && !G.down) foot[0] += s * 2; if (G.down) { foot[1] += s * 1.6; knee[1] += s * (o.v ? 1.6 : .4); }
      G.cap(V(hip), V(knee), 1.9, 1.6, BREECH, -.4, q > 1 ? t => { bump = Math.sin(t * 9 + s) * .14; } : 0); G.cap(V(knee), V([foot[0], foot[1], foot[2] + 1.2]), 1.55, 1.3, GAITER, -.3, q > 1 ? (t, u) => t > .02 && t < .2 ? LEATHER : near(u, .55 * s, .16) && Math.floor(t * 9) % 2 ? SHOE : null : 0); G.cap(V([foot[0] - .3, foot[1], foot[2] + .6]), V([foot[0] + 1.9, foot[1], foot[2] + .5]), 1.15, 1, SHOE, -.2);
    });
    // coat
    const lace = K.lace, bot = P(df * .5, 0, 7.6 + dz), up = P(df + (pose === 'walk' ? .6 : 0), 0, 21 + dz);
    G.trunk(bot, up, t => t < .3 ? lerp(5.1, 4.1, t / .3) : t < .75 ? lerp(4.1, 5, (t - .3) / .45) : lerp(5, 3.2, ((t - .75) / .25) ** 2), K.coat, (t, rel, u, x, y) => {
      const ar = Math.abs(rel);
      if (q > 1) {
        if (t > .84 && ar < .3 - (.93 - t)) { bump = Math.sin(t * 60) * .3; return WHITE; }
        if (t < .32) bump = Math.sin(rel * 8) * .2 - (t > .29 ? .2 : 0); else if (ar > 2.98) bump = -.4; else bump = Math.sin(t * 14 + rel * 3) * .1 * (t < .6 ? 1 : 0);
        if (t > .17 && t < .29 && near(ar, 1.15, .36)) { if (t > .265 || t < .19) return K.coat[0]; if (near(ar, 1.15, .05)) return GOLD; bump += .12; }
        if (t > .8 && t < .93 && near(ar, 1.45, .1)) return K.lace ? K.face : K.coat[0];
      }
      if (t > .93) return K.face;
      const c1 = -1.05 + 2.1 * (1 - t) / .62, c2 = wrap(-(Math.PI - .95) - 1.9 * (1 - t) / .62);
      if (t > .36 && (Math.abs(rel - c1) < .2 || Math.abs(wrap(rel - c2)) < .2)) { if (q > 1) { const e = Math.min(Math.abs(rel - c1), Math.abs(wrap(rel - c2))); if (e > .155) return K.belt[0]; if (near(rel, c1, .2) && near(t, .66, .035)) return e < .07 ? K.belt[1] : GOLD; } return K.belt; }
      if (t > .32 && t <= .41) return ar < .16 ? (q > 1 && ar < .07 && near(t, .365, .02) ? LEATHER[0] : GOLD) : LEATHER;
      if (t <= .32) return ar < .42 ? (t < .1 ? 0 : BREECH) : ar < .72 ? K.face : ar > 2.95 ? K.coat[0] : null;
      if (q > 1 && lace) { const k = t * 13 % 2; if (ar < .2) { if (near(k, 1, .25) && ar < .07) return GOLD; return K.face; } if (ar < .86 && k < .85) return ar > .74 && k > .15 && k < .7 ? GOLD : k > .6 ? WHITE[1] : lace; }
      if (q > 1 && !lace) { if (ar < .2) return near(t * 11 % 1, .5, .2) && ar < .07 ? GOLD : K.face; if (near(ar, .3, .07)) return K.coat[0]; if (near(ar, .46, .06) && t * 11 % 1 < .34) return GOLD; if (near(ar, .46, .14)) return null; }
      if (ar < .2) return K.face; if (lace && ar < .85 && Math.floor(t * 13) % 2 === 0) return lace; if (ar < .36) return K.coat[0];
      if (!lace && ar > .36 && ar < .55 && Math.floor(t * 13) % 3 === 0) return GOLD;
      return null;
    });
    // pack, blanket roll and cartridge box
    if (!G.down || o.lean > 0) { G.blob(P(-4 + df, .3, 16.3 + dz), 3.5 * Math.hypot(Math.sin(a), .6 * Math.cos(a)), 3.2, LEATHER, -.6 - Math.sin(a) * .5, (u, v) => Math.abs(u) > .38 && Math.abs(u) < .58 && Math.abs(Math.sin(a)) > .5 ? LEATHER[0] : v > -.15 && v < .12 ? LEATHER[3] : 0); G.cap(P(-4 + df, -3, 19.8 + dz), P(-4 + df, 3, 19.8 + dz), 1.4, 1.4, GAITER, -.4 - Math.sin(a) * .5, q > 1 ? t => near(t, .25, .07) || near(t, .75, .07) ? LEATHER : null : 0); }
    G.blob(P(-1.6, 4.6, 10.6 + dz), 1.9, 2, SHOE, .3, q > 1 ? (u, v) => near(v, -.05, .1) ? SHOE[3] : u * u + (v - .2) ** 2 < .06 ? GOLD : 0 : 0);
    if (K.bag) G.blob(P(-1.2, -4.9, 10 + dz), 2.2, 2.3, GLOVE, .3, (u, v) => near(v, -.1 + u * u * .4, .1) ? GLOVE[0] : v < -.7 ? LEATHER : 0);
    // arms and musket
    const sR = [df, 4.6, 19 + dz], sL = [df, -4.6, 19 + dz]; let hR, hL, gun, ram = null, eR = [-1.4, 1.2, -1], eL = [-1.4, -1.2, -1];
    if (pose === 'aim' || kneel || pose === 'fire') { const k = pose === 'fire' ? -2 : 0, up2 = pose === 'fire' ? 1.6 : 0, z = 20.6 + dz; hR = [4.6 + k, 2.6, z - 1]; hL = [11.5 + k, 0, z - .4 + up2 * .5]; gun = [[-.5 + k, 3.2, z - 1.2], [5 + k, 2.3, z - .2], [23 + k, -.4, z + up2], [29 + k, -1.2, z + up2 * 1.3]]; eR = [-1, 2.4, -.6]; eL = [.5, -1.4, -2]; }
    else if (pose === 'melee') { const k = f === 1 ? 8 : f === 2 ? 3 : 0, z = 15 + dz; hR = [1 + k * .7, 4, z - 1]; hL = [8 + k, 0, z + .6]; gun = [[-6 + k, 4.6, z - 2], [2 + k, 3, z - .6], [16 + k, -1, z + 2], [22 + k, -2.6, z + 3]]; }
    else if (pose === 'reload') { const q = [24, 27, 21, 23][f]; gun = [[5, -1, .8], [4.6, -1, 9], [2.6, -1.4, 24.5]]; hL = [4.6, -1.8, 14]; hR = f === 3 ? [3, .6, 21.5] : [3.2, 0, q - 1]; if (f < 3) ram = [[2.6, -.9, 24], [2.2, -.7, q + 4]]; eR = [0, 2.6, 0]; }
    else if (pose === 'ready') { gun = [[3, 5, 8 + dz], [3.6, 2, 14 + dz], [4.2, -4.4, 28 + dz], [4.4, -6.4, 33 + dz]]; hR = [3.8, 3.4, 12 + dz]; hL = [4.4, -2, 20 + dz]; }
    else if (pose === 'cheer') { const z = f ? 31 : 28; gun = [[1, 7, z - 10], [1, 7, z - 3], [1.6, 7, z + 10], [1.8, 7, z + 16]]; hR = [1, 7, z - 3]; hL = [2, -6, f ? 14 : 12]; eR = [0, 2, -1]; }
    else if (pose === 'fall') { hR = [4, 9, 20]; hL = [2, -9, 23]; }
    else if (pose === 'dead') { hR = [-1, 9, 17 + o.v * 6]; hL = [1, -8, 15 - o.v * 5]; eR = [0, 1, -2]; eL = [0, -1, 1]; }
    else { const s = pose === 'walk' ? step[1][0] * .5 : 0; gun = [[3, 4.2, 9.5 + dz], [2, 4.6, 15 + dz], [-2, 5, 29 + dz], [-3.6, 5.2, 35 + dz]]; hR = [3.4, 4.4, 10.6 + dz]; hL = [s, -5.4, 10.6 + dz]; eR = [-1.2, 1.4, 0]; }
    const cuff = t => { if (q > 1) { if (t > .55 && t < .62) return K.lace || K.face[0]; if (near(t, .8, .05)) return GOLD; bump = t < .3 ? -.15 : 0; } return t > .55 ? K.face : null; }, hand = K.glove || SKIN, sleeve = q > 1 ? t => { bump = Math.sin(t * 11) * .13; } : 0;
    [[sR, hR, eR], [sL, hL, eL]].forEach(([s, h, e], i) => { const m = elbow(s, h, ...e), b = i ? .3 : .35; G.cap(V(s), V(m), 1.75, 1.55, K.coat, b, sleeve); G.cap(V(m), V(h), 1.55, 1.35, K.coat, b + .2, cuff); G.blob(V(h), 1.35, 1.3, hand, b + .8, q > 1 ? (u, v) => { if (v > .1 && near((u + 1) * 2 % 1, .5, .16)) bump = -.4; } : 0); });
    if (gun) { const q = gun.map(V); G.rod(q, gun.length === 4 ? [2, 2, 1] : [2, 2], [WOOD, STEEL, STEEL], pose === 'idle' || pose === 'walk' ? .9 : .5, [[5, 3], [3, 3], [3, 1]]); { const w = pose === 'idle' || pose === 'walk' ? .95 : .56, m = (i, k, c) => G.dot([lerp(q[i][0], q[i + 1][0], k), lerp(q[i][1], q[i + 1][1], k), (q[i][2] + q[i + 1][2]) / 2], 3, 3, c, w); if (q.length > 3) { m(1, .3, GOLD); m(1, .62, GOLD); m(1, 0, STEEL); m(0, .72, GOLD); } } G.rod([q[1], [lerp(q[1][0], q[2][0], .55), lerp(q[1][1], q[2][1], .55) + (Math.abs(q[2][0] - q[1][0]) > Math.abs(q[2][1] - q[1][1]) ? 1 : 0), q[1][2]]], [1], [WOOD], .52); }
    if (ram) G.rod(ram.map(V), [1], [hex('#dfe5ec')], 1.2);
    // head
    const ai = pose === 'aim' || kneel ? 1.6 : 0, C = P(df + .4 + ai * .5, ai * .7, 24.2 + dz - ai * .3), hB = G.down ? .4 : .5;
    G.blob(C, 3.1, 3.25, SKIN, hB, (u, v, rel, x, y) => {
      const ar = Math.abs(rel); if (ar > 1.35 || (v < -.35 && ar > .9)) { if (q > 1) { if (near(ar, 1.5, .2) && v > -.1 && v < .36) return SKIN; bump = Math.sin(rel * 16 + v * 5) * .2; return K.hair; } return tone(K.hair, u, v, x, y); }
      if (q > 1) {
        if (v > -.34 && v < -.18 && ar > .18 && ar < .68) return K.hair[1];
        if (v > -.12 && v < .13 && ar > .2 && ar < .64) return G.down ? (v > .02 ? SHOE[1] : 0) : ar < .47 ? SHOE[0] : WHITE[2];
        if (ar < .15 && v > -.15 && v < .3) { bump = rel > .04 ? -.3 : .3; return SKIN; } if (ar < .2 && v >= .3 && v < .38) return SKIN[0];
        if (K.beard && v > .36 + (ar < .9 ? 0 : -.3)) { bump = Math.sin(rel * 14) * .2; return v > .5 && v < .62 && ar < .2 ? PINK : K.hair; }
        if (K.tash && v > .36 && v < .54 && ar < .55) return K.hair; if (v > .52 && v < .64 && ar < .26) return hex('#8d4436');
        if (near(ar, .72, .22) && v > .14 && v < .46) return BLUSH; if (v > .8) bump = -.2; return 0;
      }
      if (v > -.12 && v < .22 && ar > .22 && ar < .66) return SHOE[1]; if (K.tash && v > .3 && v < .62 && ar < .5) return K.hair[1]; if (v > .5 && ar < .3) return SKIN[0]; return 0;
    });
    if (K.hat !== 'bonnet') { G.blob(P(df - 3, 0, 22.4 + dz), 1.2, 1.9, K.hair, .2); G.dot(P(df - 3.3, 0, 23.2 + dz), 4, 2, SHOE, .3); }
    if (!G.down) hat(G, K, P(df + .2 + ai * .4, ai * .6, 26.6 + dz + (q > 1 ? (K.hat === 'tricorn' ? .5 : 1) : 0)), a);
    G.finish();
  }
  function hat(G, K, p, a) {
    const X = Math.floor(p[0]), Y = Math.floor(p[1]), each = (x0, x1, y0, y1, fn) => { for (let y = y0 * q; y < y1 * q; y++) for (let x = x0 * q; x < x1 * q; x++) fn((x + .5) / q, (y + .5) / q, X + x, Y + y); };
    G.add(p[2] + 1.6, () => {
      if (K.hat === 'bonnet') {                             // broad blue bonnet with a diced band, white ribbon and red toorie
        each(-6, 7, -5, 3, (x, y, i, j) => { const u = x / 5.5, v = (y + 1) / 2.8; if (u * u + v * v > 1) return; if (q > 1) bump = Math.sin(Math.atan2(v + .3, u) * 7) * .13; put(i, j, tone(K.hatC, u, v, i, j)); });
        each(-4, 4, 1, 3, (x, y, i, j) => { if (Math.abs(x) > 3.7 - (y - 1) * .3) return; put(i, j, (Math.floor(x + 9) + Math.floor(y * (q > 1 ? 2 : 1))) & 1 ? K.lace : K.face[x < 1 ? 2 : 1]); });
        const s = Math.cos(a) < 0 ? 1 : -1; each(-2, 2, -4, 3, (x, y, i, j) => { const k = Math.hypot((x + y * .25 * s) / .95, y / 2.6); if (k < 1) put(i + s * 4 * q, j - 3 * q, WHITE[k > .7 ? 1 : x * s < 0 ? 3 : 2]); });
        each(-1, 1, -1, 1, (x, y, i, j) => { if (x * x + y * y < 1) put(i, j - 3.5 * q | 0, K.face[y < 0 ? 3 : 2]); });
      } else if (K.hat === 'tricorn') {
        each(-8, 9, -6, 6, (x, y, i, j) => {                 // the brim turns up into three points
          const wy = y / .55, d = Math.hypot(x, wy), rel = wrap(Math.atan2(wy, x) - a), R = 5.2 + 1.9 * Math.cos(3 * rel); if (d > R) return;
          const e = R - d, c = e < (q > 1 ? .75 : 1.35) ? K.trim : q > 1 ? K.hatC.x[(wy < -1 ? 2 : 1) + (e < 1.6 ? 1 : 0)] : K.hatC[wy < -1 ? 1 : 0], k = j - Math.round(d / R * 1.4 * q); put(i, k + 1, c); put(i, k, c);
        });
        each(-4, 4, -5, 1, (x, y, i, j) => { const u = x / 3.3, v = (y + 1.8) / 2.7; if (u * u + v * v <= 1) put(i, j, tone(K.hatC, u, v, i, j)); });
        const cx = Math.floor(p[0] + Math.cos(a - 1.1) * 4 * q), cy = Math.floor(p[1] + (Math.sin(a - 1.1) * 2 - 1) * q); each(-1, 1, -1, 1, (x, y, i, j) => { if (x * x + y * y < 1.1) put(cx + i - X, cy + j - Y, hex(x * x + y * y < .2 ? '#e9dcb8' : '#c93a30')); });
      } else {                                              // farmer's round hat
        each(-8, 8, -4, 5, (x, y, i, j) => { const u = x / 6.9, v = (y - .3) / 3.7, d = u * u + v * v; if (d > 1) return; bump = d > .8 ? .3 : d < .4 ? -.35 : -.05; put(i, j, tone(K.hatC, u * .7, v * .7, i, j)); });
        each(-4, 4, -5, 2, (x, y, i, j) => { const u = x / 3.5, v = (y + 1.7) / 3; if (u * u + v * v > 1) return; put(i, j, v > .42 && v < .8 ? tone(LEATHER, u, 0, i, j) : tone(K.hatC, u, v, i, j)); });
        if (K.plume) each(-1, 2, -6, 0, (x, y, i, j) => { if (Math.abs(x + y * .3) < .7 + y * .05) put(i + 3 * q, j, hex(x + y * .3 < 0 ? '#d8604a' : '#9e2c22')); });
      }
    });
  }

  function zikhari(kind, S, a, pose, f, o) {
    const G = figure(a, o), { P } = G, V = p => P(p[0], p[1], p[2]), { skin, cloth } = S, hit = pose === 'melee' && f === 1;
    const step = feet(pose, f, 6, 4.6), bob = pose === 'walk' ? Math.abs(Math.sin(f / 6 * Math.PI * 2)) * 1.6 : 0, dz = bob + (hit ? -1 : 0), df = 1 + (hit ? 3 : 0) + (pose === 'walk' ? 1 : 0);
    [-1, 1].forEach((s, i) => {
      let foot = [step[i][0], s * 2.8, step[i][1]]; if (hit) foot = s < 0 ? [6, -2.6, 0] : [-3, 2.8, 0]; if (G.down) foot[1] += s * 1.6;
      const hip = [df * .3, s * 2, 7 + dz], knee = [(hip[0] + foot[0]) / 2 + 1.8, s * 3.2, 3.8 + foot[2] * .5 + dz * .4];
      G.cap(V(hip), V(knee), 1.8, 1.4, skin, -.4); G.cap(V(knee), V([foot[0], foot[1], foot[2] + 1]), 1.3, 1, skin, -.3, q > 1 ? t => t > .45 ? ((bump = Math.sin(t * 34) * .3), ROPE) : null : 0); G.cap(V([foot[0] - .4, foot[1], foot[2] + .5]), V([foot[0] + 2.6, foot[1] + s * .4, foot[2] + .4]), 1.05, .9, LEATHER, -.2);
    });
    G.trunk(P(df * .3, 0, 4.4 + dz), P(df + .8, 0, 14.6 + dz), t => t < .3 ? lerp(4.7, 3.8, t / .3) : t < .75 ? lerp(3.8, 4.8, (t - .3) / .45) : lerp(4.8, 3, ((t - .75) / .25) ** 2), cloth, (t, rel, u, x) => {
      if (t < .14 && ((x >> q - 1) * 5 + S.i) % 3 === 0) return 0;     // ragged hem
      if (q > 1) { bump = Math.sin(rel * 7 + t * 5) * .16; if (t > .46 && t < .62 && near(rel, 1.0, .3)) { if (!near(rel, 1.0, .22) || t > .59 || t < .485) return (x & 1) ? ROPE[2] : cloth[0]; return LEATHER; } }
      if (t > .3 && t < .4) return q > 1 && Math.abs(rel) < .2 ? (Math.abs(rel) < .1 ? LEATHER[0] : ROPE[3]) : LEATHER; const ar = Math.abs(rel);
      const c1 = -1.05 + 2.1 * (1 - t) / .6, c2 = wrap(-(Math.PI - .95) - 1.9 * (1 - t) / .6);   // a coil of climbing line across the body
      if (t > .38 && (Math.abs(rel - c1) < .34 || Math.abs(wrap(rel - c2)) < .34)) { if (q > 1) { const e = Math.min(Math.abs(rel - c1), Math.abs(wrap(rel - c2))); return e > .29 ? ROPE[0] : ROPE[((x + Math.floor(t * 40)) % 4 + 4) % 4 === 0 ? 0 : e < .06 ? 1 : (x + Math.floor(t * 40)) % 4 === 1 ? 3 : 2]; } return ROPE[(x + Math.floor(t * 12)) % 3 === 0 ? 0 : 2]; }
      if (ar < .5 && t > .72) return skin; return null;
    });
    if (!G.down) G.blob(P(-2.5, -3.6, 8 + dz), 2.1, 2.3, ROPE, .5, (u, v) => { const d = u * u + v * v; if (d < .16) return ROPE[0]; if (q > 1) bump = Math.sin(d * 16) * .4; return 0; });
    if (!G.down && kind !== 'bows') { G.blob(P(df + 2.2, 3.4, 7.4 + dz), 1.5, 1.2, VETH, .6); G.blob(P(df + 1.6, 4.3, 6.2 + dz), .9, .8, VETH, .7); }
    const sR = [df + .4, 4.3, 13 + dz], sL = [df + .4, -4.3, 13 + dz]; let hR = [df + 2.4, 5.4, 7 + dz], hL = [df + 1, -5.4, 6.6 + dz];
    const s = pose === 'walk' ? step[1][0] * .6 : 0; hR[0] -= s * .5; hL[0] += s * .6;
    const hook = (h, up, fw) => { const q = [[h[0] - fw * 1.6, h[1], h[2] - up * 1.6], [h[0] + fw * 5, h[1], h[2] + up * 5], [h[0] + fw * 6.4 + up * 2, h[1], h[2] + up * 6.4 - fw * .5], [h[0] + fw * 5.4 + up * 4.4, h[1], h[2] + up * 4.6 - fw * 3.6]].map(V); G.rod(q, [1, 2, 1], [WOOD, STEEL, hex('#eef3f8')], .8); };
    if (kind === 'hooks') {
      if (pose === 'melee') { if (hit) { hR = [df + 7, 2.5, 10 + dz]; hL = [df + 1, -6, 15 + dz]; hook(hR, .1, 1); hook(hL, 1, .2); } else { hR = [df + (f ? 3 : 0), 5, 18 + dz]; hL = [df + 4, -4, 9 + dz]; hook(hR, 1, .1); hook(hL, .4, .8); } }
      else if (pose === 'cheer') { hR = [df, 6, (f ? 22 : 19)]; hL = [df, -6, (f ? 19 : 22)]; hook(hR, 1, 0); hook(hL, 1, 0); } else if (pose !== 'fall' && pose !== 'dead') { hook(hR, .8, .6); hook(hL, .7, .7); }
    } else if (kind === 'spears') {
      const Q = N / F; let q; if (pose === 'melee') { const k = f === 1 ? 7 : f === 2 ? 2 : -1, z = 11.5 + dz; hR = [df - 1 + k * .6, 4.6, z - .6]; hL = [df + 6 + k * .8, 1, z + .4]; q = [[-10 + k, 6, z - 2], [14 + k, -.6, z + 1.4], [19 + k, -2, z + 2]]; }
      else if (pose === 'cheer') { hR = [df, 6, f ? 23 : 20]; q = [[df, 6, hR[2] - 11], [df, 6, hR[2] + 11], [df, 6, hR[2] + 15]]; } else if (pose !== 'fall' && pose !== 'dead') q = [[hR[0], 5.8, hR[2] - 6.5], [hR[0] - 1, 5.8, hR[2] + 18], [hR[0] - 1.2, 5.8, hR[2] + 23]];
      if (q) { q = q.map(V); { const e = q[1], t = q[2], m = [lerp(e[0], t[0], .4), lerp(e[1], t[1], .4), e[2]]; G.rod(Q > 1 ? [q[0], e, m, t] : q, [1, 2], [WOOD, STEEL, STEEL], .8, [2, [2, 5], [5, 1]]); } G.blob([q[1][0], q[1][1], q[1][2]], 1.1, 1.1, ramp('#6e1518', '#9e2322', '#c93a30', '#e2604c'), .82); }
    } else {
      const draw = pose === 'aim', fire = pose === 'fire', c = draw || fire; if (c) { hL = [df + 8, -1, 13.5 + dz]; hR = [df + (draw ? 0 : -2), 3, 13.6 + dz]; } else if (pose === 'reload') hR = [df - 1.5, 3, 15 + dz];
      if (pose !== 'fall' && pose !== 'dead') {
        const x = hL[0], r = hL[1], z = hL[2], b = [[-2.2, -8], [.4, -5], [1.2, 0], [.4, 5], [-2.2, 8]].map(q => V([x + (c ? q[0] : q[0] * .5), r + (c ? 0 : q[0] * .5), z + q[1]])); G.rod(b, [2, 2, 2, 2], [WOOD, LEATHER, LEATHER, WOOD], .7);
        const st = [b[0], draw ? V(hR) : [lerp(b[0][0], b[4][0], .5), lerp(b[0][1], b[4][1], .5), b[0][2]], b[4]]; G.rod(st, [1, 1], [hex('#e6dcc0'), hex('#e6dcc0')], .72); if (draw) G.rod([V(hR), V([x + 4, r, z]), V([x + 6, r, z])], [1, 1], [hex('#d9c59a'), hex('#eef3f8')], .9);
      }
      if (!G.down) { G.cap(P(-3.4, 1, 8 + dz), P(-3.8, 3, 15.5 + dz), 1.6, 1.8, LEATHER, -.2 - Math.sin(a)); G.rod([P(-3.8, 3, 16 + dz), P(-4, 3.6, 19 + dz)], [2], [WHITE], -.15 - Math.sin(a)); }
    }
    if (pose === 'fall') { hR = [4, 8, 14]; hL = [2, -8, 17]; } if (pose === 'dead') { hR = [0, 8, 12 + o.v * 5]; hL = [0, -7.6, 9]; }
    [[sR, hR, 1], [sL, hL, -1]].forEach(([p, h, q]) => { const m = elbow(p, h, -1, q * 1.4, -.8); G.cap(V(p), V(m), 1.45, 1.25, skin, .3); G.cap(V(m), V(h), 1.25, 1.15, skin, .5, t => t > .45 && t < .75 ? (q > 1 && near(t * 10 % 1, .5, .18) ? LEATHER[0] : LEATHER) : null); G.blob(V(h), 1.35, 1.25, skin, 1); const len = kind === 'bows' || pose === 'fall' || pose === 'dead' ? 3.1 : 2.3; [-1.1, 0, 1.1].forEach(k => G.cap(V([h[0] + .5, h[1] + k * .7, h[2]]), V([h[0] + 1.4, h[1] + k * 1.25, h[2] - len]), .62, .42, skin, 1.05)); });
    // a long low head, big ears, and wide dark eyes made for the night
    const hz = 17 + dz, hf = df + 2.4, C = P(hf, 0, hz);
    const Q = q; [-1, 1].forEach(q => { G.cap(P(hf - .6, q * 3, hz + .4), P(hf - 2.6, q * 8.6, hz + 3), 1.6, .5, skin, -.1 + q * .1); if (Q > 1) { G.cap(P(hf - .4, q * 3.6, hz + .5), P(hf - 2.1, q * 7.6, hz + 2.6), .8, .25, PINK, q * .1 + (Math.sin(a) > -.3 ? .1 : -.4)); if (S.i) G.dot(P(hf - 1.6, q * 6.4, hz + .9), 2, 3, GOLD, .4); } });
    G.blob(C, 4.1, 3.7, skin, .8, (u, v, rel) => { const ar = Math.abs(rel); const e = ((ar - .46) / .33) ** 2 + ((v + .02) / .34) ** 2;
      if (e < 1) { if (G.down) return v > -.02 && v < .1 ? INK : 0; if (q > 1) return e > .76 ? (v > 0 ? skin[3] : skin[0]) : near(rel, (rel < 0 ? -.46 : .46) - .1, .09) && near(v, -.14, .08) ? GLINT : EYE; return near(rel, (rel < 0 ? -.46 : .46) - .1, .12) && v < -.05 ? GLINT : EYE; }
      if (q > 1) { if (near(v, .74, .06) && ar < .5) bump = -.35; if (ar > 2.2) bump = Math.sin(v * 9) * .1; }
      if (near(v, .56, q > 1 ? .07 : .12) && ar < .6) return skin[0]; return 0; });
    if (G.base !== Math.PI && Math.sin(a) > -.5 && !G.down) G.cap(P(hf + 3, 0, hz - .4), P(hf + 5.6, 0, hz - 1.8), 1, .7, skin, 1.4);
    if (!G.down) {
      const t = P(hf - .4, 0, hz + 2.2);
      if (kind === 'spears') G.blob(t, 4, 2.3, LEATHER, 1.1, (u, v) => v > .5 ? ROPE[Math.floor((u + 1) * 7) % 3 === 0 ? 0 : 2] : Math.abs(u) < .08 || (Q > 1 && near(Math.abs(u), .55, .05)) ? LEATHER[0] : 0);
      else if (kind === 'bows') { G.blob(t, 4.4, 2.5, cloth, 1.1); G.blob(P(hf - 3, 0, hz - .6), 3.4, 3.6, cloth, .2); }
      else { G.blob(P(hf - .5, 0, hz + 2.9), 3.7, 1.25, ramp('#5a1f19', '#80301f', '#ab4a2c', '#cc6c42'), 1.1); G.cap(P(hf - 3.6, 1, hz + 1.6), P(hf - 6, 2, hz - 1.8), 1, .7, ramp('#5a1f19', '#80301f', '#ab4a2c', '#cc6c42'), .1); }
    }
    G.finish();
  }

  // ---- frames are drawn the first time they are needed and kept on shared sheets
  const FRAMES = { idle: 1, walk: 6, ready: 1, aim: 1, kneel: 1, fire: 1, reload: 4, melee: 3, cheer: 2, fall: 4, dead: 2 };
  const COUNT = [2, 4, 2, 2, 2], KIND = ['skye', 'lock', 'hooks', 'spears', 'bows'], shade = (a, b) => { const p = parseInt(a.slice(1, 7), 16), q = parseInt(b.slice(1, 7), 16), m = t => '#' + [16, 8, 0].map(s => Math.max(0, Math.min(255, Math.round(lerp(p >> s & 255, q >> s & 255, t)))).toString(16).padStart(2, '0')).join(''); return ramp(m(-.4), a.slice(0, 7), b.slice(0, 7), m(1.8)); };
  const ZLOOK = {}; for (const k in ZIK) ZLOOK[k] = ZIK[k].map((c, i) => ({ i, skin: ramp(...c.slice(0, 4)), cloth: shade(c[4], c[5]) }));
  const cache = new Map(), PAGE = 1024; let page = null, sx = 0, sy = 0, row = 0;
  function keep(w, h) {                                     // a place on a shared sheet, trimmed to the drawing
    if (sx + w > PAGE) { sx = 0; sy += row; row = 0; } if (!page || sy + h > PAGE) { page = cv(PAGE, PAGE).getContext('2d'); sx = sy = row = 0; } const o = { c: page.canvas, x: sx, y: sy, w, h, g: page }; sx += w; row = Math.max(row, h); return o;
  }
  function frame(z, unit, variant, d, pose, f) {            // z: art pixels for each unit of ground, 4, 2 or 1
    variant %= COUNT[unit]; const key = (((((unit * 4 + variant) * 8 + d) * 16) + Object.keys(FRAMES).indexOf(pose)) * 8 + f) * 8 + z; let s = cache.get(key); if (s) return s;
    if (z === 1) { const b = frame(2, unit, variant, d, pose, f), w = Math.ceil(b.w / 2) + 1, h = Math.ceil(b.h / 2) + 1; s = keep(w, h); s.g.imageSmoothingEnabled = true; s.g.drawImage(b.c, b.x, b.y, b.w, b.h, s.x, s.y, b.w / 2, b.h / 2); s.ox = b.ox / 2; s.oy = b.oy / 2; cache.set(key, s); return s; }
    q = z / 2; N = F * q; buf.fill(0); const a = d * Math.PI / 4, o = { lean: pose === 'fall' ? [-.35, -.85, .35, .85][f] : pose === 'dead' ? (f ? 1.5 : -1.5) : 0, v: variant % 2 };
    if (unit < 2) human(LOOKS[KIND[unit]][variant], a, pose, f, o); else zikhari(KIND[unit], ZLOOK[KIND[unit]][variant], a, pose, f, o);
    edge(); let x0 = N, y0 = N, x1 = 0, y1 = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (buf[y * N + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const w = x1 - x0 + 1, h = y1 - y0 + 1; s = keep(w, h); const im = s.g.createImageData(w, h), px = new Uint32Array(im.data.buffer); for (let y = 0; y < h; y++) px.set(buf.subarray((y + y0) * N + x0, (y + y0) * N + x0 + w), y * w);
    s.g.putImageData(im, s.x, s.y); s.ox = OX * q - x0; s.oy = OY * q - y0; cache.set(key, s); return s;
  }
  const paint = (g, s, x, y) => g.drawImage(s.c, s.x, s.y, s.w, s.h, x - s.ox, y - s.oy, s.w, s.h);

  function smokeSet(z) {                                     // billowing puffs: several lobes, lit from above
    const out = []; let sd = 5; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    for (let k = 2; k <= 17; k++) { const r = Math.max(1, k * z / 2), set = []; for (let v = 0; v < 2; v++) {
      const s = Math.ceil(r * 2) + 5, c = cv(s, s), g = c.getContext('2d'), m = s / 2, im = g.createImageData(s, s), px = new Uint32Array(im.data.buffer), L = [[0, 0, .72]]; for (let i = 0; i < 9; i++) { const a = i * .7 + rn(), d = .42 + rn() * .16; L.push([Math.cos(a) * d, Math.sin(a) * d, .27 + rn() * .2]); }
      const C = ramp('#a8a191', '#c4bdae', '#ddd7ca', '#f1ede2', '#fffdf6').x;
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { let b = -9; for (const l of L) { const u = ((x + .5 - m) / r - l[0]) / l[2], w = ((y + .5 - m) / r - l[1]) / l[2], d = u * u + w * w; if (d < 1) b = Math.max(b, -u * .4 - w * .75 + (1 - d) * .25 - l[1] * .5); } if (b > -5) px[y * s + x] = C[Math.max(0, Math.min(8, Math.round(4 + b * 3.8 + ((x + y & 1) - .5) * .4)))]; }
      g.putImageData(im, 0, 0); set.push(c); } out.push(set); }
    return out;
  }
  const hash = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5; return v - Math.floor(v); };
  function rim(c, col) { const w = c.width, h = c.height, g = c.getContext('2d'), im = g.getImageData(0, 0, w, h), px = new Uint32Array(im.data.buffer), s = px.slice(), k = hex(col); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!s[i] && ((x && s[i - 1]) || (x < w - 1 && s[i + 1]) || (y && s[i - w]) || (y < h - 1 && s[i + w]))) px[i] = k; } g.putImageData(im, 0, 0); return c; }
  const cl = (v, n) => v < 0 ? 0 : v > n ? n : v | 0;
  function rockSprite(R, seed, z) {                         // a boulder cut into flat faces, with cracks, lichen and moss
    const r = Math.max(2, Math.round(R * z)), w = r * 2 + 12, h = r * 2 + 12, c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), px = new Uint32Array(im.data.buffer), cx = w / 2, base = h - 5, C = ramp('#38332f', '#4f4943', '#6a635a', '#878072', '#a59d8d', '#c6bfae', '#ded8c8').x, M = ramp('#465228', '#647237', '#87964a', '#a5b262').x, L = ramp('#8b8a5c', '#aba877', '#c6c08f');
    const n = r > 30 ? 22 : 13, pts = []; for (let i = 0; i < n; i++) pts.push([hash(i, seed) * 2 - 1, hash(i + 40, seed) * 2 - 1, hash(i + 80, seed)]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = (x + .5 - cx) / (r + 2), v = (y + .5 - base + r * .84) / (r * .98), a = Math.atan2(v, u), k = .95 + .09 * Math.sin(a * 3 + seed) + .06 * Math.sin(a * 5 + seed * 2.3) + .025 * Math.sin(a * 13 + seed) + (r > 20 ? .015 * Math.sin(a * 29 + seed) : 0);
      if (Math.abs(u) ** 2.3 + Math.abs(v) ** 2.3 > k || y >= base) continue;
      const wu = u + Math.sin(v * 11 + seed) * .025, wv = v + Math.sin(u * 13 + seed) * .025; let b = null, bd = 9, sd = 9; for (const p of pts) { const d = Math.hypot(wu - p[0], (wv - p[1]) * 1.2); if (d < bd) { sd = bd; bd = d; b = p; } else if (d < sd) sd = d; }
      let l = 3 - (b[0] * .8 + u * .7) - (b[1] * 1.2 + v * 1.5) * .9 + (b[2] - .5) * 1.1 + (hash(x * 7 + y * 131, 3) - .5) * .45 + (hash((x >> 1) + (y >> 2) * 77, 5) - .5) * .4; if (sd - bd < 1.2 / r) l -= 1.5; else if (sd - bd < 2.6 / r && l > 3) l += .8;
      px[y * w + x] = C[cl(l * 2 + .5, 12)]; if (r > 20 && Math.sin(u * 9 + seed) * Math.sin(v * 8 + seed * 2) > .72 + hash(x + y * 53, 4) * .22) px[y * w + x] = L[l > 4 ? 2 : l > 2.4 ? 1 : 0];
      const m = -v + Math.sin(u * 5 + seed) * .16 + (hash((x >> 1) * 5 + (y >> 1) * 97, 8) - .5) * .35; if (m > .62) px[y * w + x] = M[cl(l * 1.1 + (hash(x * 3 + y * 41, 9) - .5) * 2.4, 6)];
    }
    g.putImageData(im, 0, 0); rim(c, '#241f1b'); c.ax = Math.round(cx); c.ay = base - Math.round(r * .35); return c;
  }
  function tree(seed, z) {                                  // autumn oak, as in the militia and patrol pictures
    const k = z / 2, w = 88 * k, h = 100 * k, c = cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), px = new Uint32Array(im.data.buffer), T = ramp('#2c1d13', '#4a3221', '#6d4c32', '#8d6847').x, L = [ramp('#3d331a', '#5d4b20', '#826627', '#a98632', '#cda548', '#e6c76c'), ramp('#3f2814', '#643b18', '#8f531d', '#b87228', '#d9953c', '#efb95c'), ramp('#33351b', '#4d5023', '#6c6d2c', '#8e8c38', '#b0aa4b', '#cfc768')][seed % 3].x;
    for (let Y = 58 * k; Y < 93 * k; Y++) { const y = Y / k, e = 3.4 + Math.max(0, y - 84) ** 1.3 * .5 + Math.max(0, 66 - y) * .2; for (let X = -10 * k; X <= 10 * k; X++) { const x = X / k; if (Math.abs(x) <= e + Math.sin(x * 3) * (y > 88 ? .8 : 0)) px[Y * w + 44 * k + X] = T[cl(3.6 - x / e * 2.8 + (hash(X * 3, Y >> 3) - .5) * 2.4, 6)]; } }
    const B = []; for (let i = 0; i < 22; i++) { const a = i * 2.4 + seed, d = Math.sqrt(i / 22) * 26; B.push([44 + Math.cos(a) * d * 1.15, 37 + Math.sin(a) * d * .88, 8 + hash(i, seed) * 6]); } B.sort((a, b) => a[1] - b[1]);
    for (const b of B) for (let Y = Math.floor((b[1] - b[2] - 2) * k); Y < (b[1] + b[2] + 2) * k; Y++) for (let X = Math.floor((b[0] - b[2] - 2) * k); X < (b[0] + b[2] + 2) * k; X++) { if (X < 1 || Y < 1 || X >= w - 1 || Y >= h - 1) continue; const x = X / k, y = Y / k, u = (x - b[0]) / b[2], v = (y - b[1]) / b[2], lf = hash((X >> 1) + ((Y + (X >> 1 & 1)) >> 1) * 157, seed + 1); if (u * u + v * v > .78 + lf * .42) continue; const l = 2.5 - u * 1.3 - v * 1.6 - (y - 37) * .035 + (lf - .5) * 1.8 + ((X + Y & 1) - .5) * .3; px[Y * w + X] = L[cl(l * 2 + .5, 10)]; }
    g.putImageData(im, 0, 0); rim(c, '#211a10'); c.ax = 44 * k; c.ay = 89 * k; return c;
  }

  // The ground is cut into squares, drawn a slice at a time so the battle never waits for them. The hill is lifted row by
  // row so its south face shows, as it would from this angle.
  const CELL = 256;
  function makeGround(S) {
    const { height, HILL } = S, T = 256, tab = new Float32Array(T * T); let r = 7; for (let i = 0; i < T * T; i++) { r = (r * 16807) % 2147483647; tab[i] = r / 2147483647; }
    const noise = (x, y) => { const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = (Y & 255) << 8, b = (Y + 1 & 255) << 8, p = X & 255, e = X + 1 & 255; return (tab[a + p] * (1 - u) + tab[a + e] * u) * (1 - v) + (tab[b + p] * (1 - u) + tab[b + e] * u) * v; };
    const field = (x, y, s) => noise((x * .8 + y * .6) * s, (y * .8 - x * .6) * s) * .62 + noise((x * .5 - y * .87) * s * 2.3 + 31, (y * .5 + x * .87) * s * 2.3 + 9) * .38;   // turned grids, so no straight edges show
    const G = ramp('#4a4a22', '#5a5828', '#6b672e', '#7d7635', '#8f863d', '#a29747', '#b5a955', '#c9bc69').x, D = ramp('#5b4429', '#73583a', '#8a6c48', '#a08158', '#b5976c', '#c8ad84').x, E = ramp('#33271b', '#4a3825', '#614a31', '#7a5f40', '#957856').x;
    const mx = y => 1038 + Math.sin(y * .0085) * 58 - 16 * Math.exp(-(((y - 465) / 95) ** 2)), track = (x, y) => Math.abs(x - mx(y)) / 9 + (noise(x * .16, y * .16) - .5) * .55;

    function* rows(px, w, h, x0, y0, z) {                   // w by h pixels from ground point x0, y0
      const st = 2, gw = Math.ceil(w / z / st) + 2, hill = x0 < HILL.x + HILL.rx + 24 && x0 + w / z > HILL.x - HILL.rx - 24 && y0 < HILL.y + HILL.ry + 26 && y0 + h / z > HILL.y - HILL.ry - 60, deep = h + (hill ? (HILL.h + 2) * z : 0), gh = Math.ceil(deep / z / st) + 2;
      const big = new Float32Array(gw * gh), mid = new Float32Array(gw * gh), way = new Float32Array(gw * gh);
      for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const x = x0 + i * st, y = y0 + j * st, k = j * gw + i; big[k] = field(x, y, .016); mid[k] = field(x + 200, y, .07); way[k] = track(x, y); }
      for (let X = 0; X < w; X++) {
        const x = x0 + X / z, gx = X / z / st, i = gx | 0, u = gx - i, wx = Math.round(x * z); let last = -1e9; const sway = tab[wx * 7 & 255] * 9 | 0;
        for (let Y = 0; Y < deep; Y++) {
          const y = y0 + Y / z, near = hill && Math.abs(x - HILL.x) < HILL.rx + 24 && Math.abs(y - HILL.y) < HILL.ry + 26, ht = near ? height(x, y) : 0, sy = near ? Math.round(Y - ht * z) : Y; if (sy >= h && !near) break;
          const gy = Y / z / st, j = gy | 0, v = gy - j, k = j * gw + i, a = (1 - u) * (1 - v), b = u * (1 - v), c = (1 - u) * v, e = u * v, wy = Math.round(y * z);
          const B = big[k] * a + big[k + 1] * b + big[k + gw] * c + big[k + gw + 1] * e, M = mid[k] * a + mid[k + 1] * b + mid[k + gw] * c + mid[k + gw + 1] * e, tr = way[k] * a + way[k + 1] * b + way[k + gw] * c + way[k + gw + 1] * e;
          let light = 0, cast = 0; if (near) { light = Math.max(-1, Math.min(1, (height(x + 1.5, y) - height(x - 1.5, y)) / 3 * .75 + (height(x, y + 1.5) - height(x, y - 1.5)) / 3 * .9)); if (ht < 1 && height(x - 13, y - 15) > 9) cast = -1.3; }
          const grain = tab[(wy & 255) << 8 | (wx & 255)], nap = tab[((wy + sway) / z & 255) << 8 | (wx * 3 & 255)], dith = ((wx & 1) * 2 + (wy & 1) * 3) % 4 / 4 - .37; let col;
          if (tr < 1.12 + (grain - .5) * .12 && ht < 6) { const off = Math.abs(Math.abs(x - mx(y)) - 3.6), rut = off < .9 ? -1 : off < 1.25 ? .5 : 0; col = tr > 1 && grain > .5 ? G[6] : D[cl((3.4 - tr * 1.2 + (M - .5) * 2.6 + dith * .35 + (grain - .5) * .7 + (nap - .5) * .5 + rut + cast) * 2, 10)]; }
          else {
            col = G[cl((4.3 + (B - .5) * 4.2 + (M - .5) * 2.2 + dith * .4 + (grain - .5) * .4 + (nap - .5) * 1.15 + light * 3.3 + (ht > HILL.h - 3 ? .8 : 0) + cast) * 2, 14)];
            if (light < -.45) { const s = noise(x * .24, y * .09) + noise(x * .7, y * .25) * .35 + (grain - .5) * .12 + (nap - .5) * .1; if (s > .6) { const cr = noise(x * .55 + 50, y * .3), bed = noise(x * .05 + 9, y * .8); col = E[cl((1.6 + (noise(x * .33, y * .4) - .5) * 3.8 + (cr > .5 && cr < .545 ? -2 : 0) + (bed > .62 ? .9 : bed < .3 ? -.8 : 0) + (s < .64 ? .8 : 0) + dith * .35 + (grain - .5) * .5) * 2, 8)]; } }
          }
          for (let n = last < -1e8 ? sy : Math.min(sy, last + 1); n <= sy; n++) if (n >= 0 && n < h) px[n * w + X] = col;
          if (sy > last) last = sy;
        }
        for (let n = Math.max(0, last + 1); n < h; n++) px[n * w + X] = G[8];
        if ((X & 7) === 7) yield;
      }
    }

    // grass, heather, stones: placed once, then drawn into whichever squares they touch
    const cw = Math.ceil(S.W / CELL), ch = Math.ceil(S.H / CELL), lists = Array.from({ length: cw * ch }, () => []); let q0 = 11; const rn = () => (q0 = (q0 * 16807) % 2147483647) / 2147483647;
    const place = (x, y, o, m) => { o.x = x; o.y = y - height(x, y); for (let j = Math.max(0, Math.floor((o.y - m) / CELL)); j <= Math.min(ch - 1, Math.floor((o.y + 4) / CELL)); j++) for (let i = Math.max(0, Math.floor((x - m) / CELL)); i <= Math.min(cw - 1, Math.floor((x + m) / CELL)); i++) lists[j * cw + i].push(o); };
    const pebbles = [0, 1, 2, 3, 4, 5].map(i => rockSprite(.6 + i * .28, i * 5 + 3, 4));
    for (let i = 0; i < 41000; i++) { const x = rn() * S.W, y = rn() * S.H; if (track(x, y) < 1.25) continue; place(x, y, { k: 0, s: rn() * 1e6 | 0, l: field(x, y, .016) > .5 }, 3); }
    for (let i = 0; i < 11200; i++) {
      const x = rn() * S.W, y = rn() * S.H, k = rn(), s = rn() * 1e6 | 0, h = height(x, y);
      if (track(x, y) < 1.2 && h < 6) { if (k < .3) place(x, y, { k: 3, s: s % 3 }, 6); continue; }
      const purple = field(x + 400, y + 90, .03), gold = field(x + 90, y + 700, .022);
      if (purple > .585 && h < 30) place(x, y, { k: 1, s }, 8); else if (k < .5 || gold > .6) place(x, y, { k: 2, s, l: gold > .56 }, 8); else if (k < .57) place(x, y, { k: 3, s: s % 6 }, 8); else if (k < .61) place(x, y, { k: 4, s }, 8);
    }
    for (let i = 0; i < 34; i++) { const t = .1 + rn() * 2.95, d = .55 + rn() * .16, x = HILL.x + Math.cos(t) * HILL.rx * d, y = HILL.y + Math.sin(t) * HILL.ry * d; place(x, y, { k: 5, c: rockSprite(1.3 + rn() * rn() * 4, i + 2, 4) }, 16); }
    const HEA = ['#7a3f5c', '#94517a', '#b06f9a', '#cb93b8', '#dcb0cc'], STR = [['#4f4c25', '#7d7635', '#a89c4b', '#c4b765'], ['#6b5a28', '#a38b3e', '#cfb65f', '#ecd98e']];
    function deco(g, o, X0, Y0) {
      const X = Math.round(o.x * 4 - X0), Y = Math.round(o.y * 4 - Y0), dot = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; let s = o.s || 1; const R = () => (s = (s * 16807 + 11) % 2147483647) / 2147483647; R();
      if (o.k === 0) { const l = R() < .5 ? -1 : 1, c = STR[0], b = o.l ? 1 : 0; dot(X, Y - 3, 1, 3, c[b]); dot(X + l, Y - 5 - (s & 1), 1, 3, c[b + 1]); if (R() > .6) { dot(X + 2, Y - 4, 1, 4, c[b]); dot(X + 2 - l, Y - 7, 1, 3, c[b + 2]); } }
      else if (o.k === 1) {
        dot(X - 7, Y - 1, 16, 3, '#45431f'); dot(X - 6, Y - 4, 13, 4, '#4f4c25'); for (let j = 0; j < 9; j++) { const x = X - 6 + Math.floor(R() * 13), h = 4 + Math.floor(R() * 7); dot(x, Y - h, 1, h, R() < .5 ? '#6b672e' : '#5a5828'); dot(x, Y - h - 3, 1, 4, HEA[j % 4]); dot(x + (R() < .5 ? -1 : 1), Y - h - 1, 1, 2, HEA[(j + 1) % 5]); }
      } else if (o.k === 2) {
        const n = 6 + Math.floor(R() * 7), c = STR[o.l ? 1 : 0]; dot(X - n / 2 | 0, Y - 1, n + 2, 2, '#4f4c25');
        for (let j = 0; j < n; j++) { const h = 6 + Math.floor(R() * (o.l ? 14 : 9)), k = (j - n / 2) * .055 + (R() - .5) * .16; for (let y = 0; y < h; y++) dot(Math.round(X - n / 2 + j + k * y * y * .16), Y - y, 1, 1, c[Math.min(3, (y / h * 3.4 | 0) + (j % 3 ? 0 : 1))]); if (o.l && h > 14) dot(Math.round(X - n / 2 + j + k * h * h * .16) - 1, Y - h - 2, 2, 3, '#e6cf7a'); }
      } else if (o.k === 3) { const c = pebbles[o.s]; dot(X - c.width / 2 + 5, Y - 1, c.width - 8, 3, '#3d3a1c80'); g.drawImage(c, X - c.ax, Y - c.ay); }
      else if (o.k === 4) for (let j = 0; j < 5; j++) { const x = X + Math.floor(R() * 20) - 8, y = Y + Math.floor(R() * 12) - 6, c = R() < .7 ? '#f3ecd2' : '#e8c95a'; dot(x, y + 1, 1, 4, '#5a5828'); dot(x - 1, y, 3, 1, c); dot(x, y - 1, 1, 3, c); dot(x, y, 1, 1, '#d99a2e'); }
      else g.drawImage(o.c, X - o.c.ax, Y - o.c.ay);
    }
    const first = cv(S.W, S.H), fg = first.getContext('2d'), fi = fg.createImageData(S.W, S.H); for (const _ of rows(new Uint32Array(fi.data.buffer), S.W, S.H, 0, 0, 1)); fg.putImageData(fi, 0, 0);   // a rough whole, shown until the fine squares are ready
    const cells = lists.map((l, i) => ({ i, x: i % cw * CELL, y: (i / cw | 0) * CELL, w: Math.min(CELL, S.W - i % cw * CELL), h: Math.min(CELL, S.H - (i / cw | 0) * CELL), l, at: null })); let job = null;
    function* make(c) {
      const w = c.w * 4, h = c.h * 4, f = cv(w, h), g = f.getContext('2d'), im = g.createImageData(w, h); yield* rows(new Uint32Array(im.data.buffer), w, h, c.x, c.y, 4); g.putImageData(im, 0, 0); yield;
      c.l.sort((a, b) => a.y - b.y); let n = 0; for (const o of c.l) { deco(g, o, c.x * 4, c.y * 4); if (++n % 40 === 0) yield; }
      const down = (s, k) => { const d = cv(c.w * k, c.h * k), e = d.getContext('2d'); e.drawImage(s, 0, 0, d.width, d.height); return d; }, two = down(f, 2), close = c.x + c.w > S.FIELD.x0 - 130 && c.x < S.FIELD.x1 + 130; yield; c.at = { 4: close ? f : null, 2: two, 1: down(two, 1) };   // the far woods keep only the smaller pictures c.l = null;
    }
    function work(ms, x, y) {                               // carry on with the square nearest to where the player is looking
      const t = performance.now(); while (performance.now() - t < ms) { if (!job) { let b = null, bd = 1e9; for (const c of cells) if (!c.at) { const d = Math.hypot(c.x + 128 - x, c.y + 128 - y); if (d < bd) { bd = d; b = c; } } if (!b) return true; job = make(b); } if (job.next().done) job = null; } return false;
    }
    function draw(g, z, X, Y, w, h) { for (const c of cells) { const x = c.x * z - X, y = c.y * z - Y; if (x > w || y > h || x + c.w * z < 0 || y + c.h * z < 0) continue; if (c.at && c.at[z]) g.drawImage(c.at[z], x, y); else if (c.at) g.drawImage(c.at[2], x, y, c.w * z, c.h * z); else g.drawImage(first, c.x, c.y, c.w, c.h, x, y, c.w * z, c.h * z); } }
    return { draw, work, track };
  }

  // ---- flags: Skye lilies, the Lockband lion, and the climbing hook of the Zikhari
  const LILY = ['..#..', '.###.', '#.#.#', '.###.', '..#..'], LION = ['.....##..#', '.#..####.#', '.#..###..#', '#..######.', '#.#####...', '.######...', '.##..##...', '##..##....', '#...#.....'], HOOK = ['....#....', '...#.#...', '....#....', '....#....', '#...#...#', '##..#..##', '#...#...#', '.#..#..#.', '..#####..', '....#....'];
  const FLAG = [{ a: '#f1ead8', c: '#cbc2aa', b: '#2f4a86', d: '#22376a', e: '#d9a92e' }, { a: '#a8342c', c: '#842522', b: '#741f1f', d: '#4d1414', e: '#eee1bf' }, { a: '#6b4326', c: '#50301b', b: '#2f1c10', e: '#c9d08a' }, { a: '#574863', c: '#41354b', b: '#261e2e', e: '#d8c9a4' }, { a: '#94733a', c: '#725629', b: '#43331a', e: '#2b2118' }];
  const twice = m => { const o = [], at = (y, x) => m[y] && m[y][x] === '#'; m.forEach((l, y) => { const a = [], b = []; for (let x = 0; x < l.length; x++) { const p = at(y, x), u = at(y - 1, x), d = at(y + 1, x), e = at(y, x - 1), f = at(y, x + 1); a.push(e === u && e !== d && u !== f ? u : p, u === f && u !== e && f !== d ? f : p); b.push(d === e && d !== f && e !== u ? e : p, f === d && f !== u && d !== e ? d : p); } for (const r of [a, b]) o.push(r.map(v => v ? '#' : '.').join('')); }); return o; };
  const flags = new Map();
  function flag(z, i, n) {                                  // n: one of 12 moments in the wave
    const key = (n * 8 + i) * 8 + z; let s = flags.get(key); if (s) return s;
    const k = z / 2, C = FLAG[i], h = i < 2 ? 62 : 50, w = 25 * k, H = (i < 2 ? 19 : 17) * k, c = cv(Math.ceil(30 * k), Math.ceil((h + 8) * k)), g = c.getContext('2d'), R = (x, y, a, b, col) => { g.fillStyle = col; g.fillRect(x, y, a, b); }, big = k > 1, m = big ? [['....##....', '...####...', '...####...', '.##.##.##.', '###.##.###', '#.#.##.#.#', '..######..', '...####...', '..#.##.#..', '....##....'], twice(LION), twice(HOOK)] : [LILY, LION, HOOK], on = (e, x, y) => !!m[e][y] && m[e][y][x] === '#', ox = 2 * k, oy = 7 * k;
    R(ox - k, oy, 3 * k, (h - 14) * k, '#241a11'); R(ox, oy, big ? 3 : 1, (h - 14) * k, '#8b5a33'); if (big) R(ox + 2, oy, 1, (h - 14) * k, '#5d3a20'); R(ox - k, oy - 3 * k, 3 * k, 3 * k, i < 2 ? '#c99a35' : '#b5ad98'); R(ox, oy - 5 * k, Math.ceil(k), 5 * k, i < 2 ? '#f0cf66' : '#e8e0cc');
    for (let x = 0; x < w; x++) {
      const X = x / k, ph = n / 12 * Math.PI * 2 - X * .36, dy = Math.round(Math.sin(ph) * Math.min(2.6, X * .17) * k), lit = Math.cos(ph), end = i > 1 ? H - Math.round((((X | 0) * 7 + i * 3) % 5 / 2 + (X > 17 ? (X - 17) / 2 : 0)) * k) : H, p = v => Math.round(v * k);
      for (let y = 0; y < end; y++) {
        const Y = y / k; let col = lit > .45 ? C.c : C.a, mark = false;
        if (i === 0) { if (X < 8 || Y < 2 || Y >= 17) col = lit > .45 ? C.d : C.b; mark = [[2, 7], [10, 3], [18, 3], [14, 11]].some(e => on(0, x - p(e[0]), y - p(e[1]))); }
        else if (i === 1) mark = near(Y, .5, .5 / k) || near(Y, 18, .5 / k) || X > 24 || on(1, x - p(7), y - p(5)); else mark = on(2, x - p(7), y - p(3));
        if (mark) col = C.e; if (y === 0 || y === end - 1 || x === w - 1) col = i === 1 ? C.d : C.b; R(ox + 2 * k + x, oy + y + dy, 1, 1, col); if (big && lit < -.75 && !mark) R(ox + 2 * k + x, oy + y + dy, 1, 1, '#ffffff1c');
      }
    }
    c.ax = ox; c.ay = oy + h * k; flags.set(key, c); return c;
  }

  function splash(z, green) {                               // blood on the grass
    return [1, 2, 3, 4].map(s => { const c = cv(14 * z, 10 * z), g = c.getContext('2d'), C = green ? ['#3f4a1c', '#54301e', '#45281a'] : ['#6e1a17', '#8b2a20', '#571411']; for (let i = 0; i < 16 * z; i++) { const a = hash(i, s) * 6.3, d = hash(i + 99, s) ** 1.6; g.fillStyle = C[i % 3]; g.fillRect(Math.round((7 + Math.cos(a) * d * 6) * z), Math.round((5 + Math.sin(a) * d * 4) * z), hash(i, s + 9) < .4 ? 2 : 1, 1); } return c; });
  }
  function build(S) {
    const half = c => { const d = cv(Math.ceil(c.width / 2), Math.ceil(c.height / 2)); d.getContext('2d').drawImage(c, 0, 0, c.width / 2, c.height / 2); d.ax = c.ax / 2; d.ay = c.ay / 2; return d; }, L = {};
    for (const z of [4, 2]) L[z] = { smoke: smokeSet(z), rocks: S.ROCKS.map((o, i) => rockSprite(o.r, i * 3 + 1, z)), trees: [0, 1, 2, 3, 4, 5].map(i => tree(i, z)), blood: [splash(z, 0), splash(z, 1)] };
    L[1] = { smoke: smokeSet(1), rocks: L[2].rocks.map(half), trees: L[2].trees.map(half), blood: [splash(1, 0), splash(1, 1)] };
    return { dir8, frame, paint, FRAMES, L, flag, ground: makeGround(S) };
  }
  root.Art = { build };
})(window);
