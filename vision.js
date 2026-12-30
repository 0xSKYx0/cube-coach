/* Finds a cube face in a photo and reads its nine colours. Everything stays in the browser. */
(function (root) {
  'use strict';
  // Colour numbers match the faces when the cube is held yellow up, green in front.
  const REF = [[240, 205, 20], [245, 120, 20], [15, 150, 70], [235, 235, 235], [185, 25, 35], [15, 75, 170]];

  function lab(c) {
    const l = c.map(v => { v /= 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; });
    const g = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    const x = g((0.4124 * l[0] + 0.3576 * l[1] + 0.1805 * l[2]) / 0.95047);
    const y = g(0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]);
    const z = g((0.0193 * l[0] + 0.1192 * l[1] + 0.9505 * l[2]) / 1.08883);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  }
  const dist = (a, b, wl) => wl * (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  const REFLAB = REF.map(lab);
  const guess = rgb => { const p = lab(rgb); return REFLAB.map((r, i) => [dist(p, r, 0.15), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]); };

  // maps the unit square onto four corners (clockwise from top left)
  function mapper(q) {
    const [a, b, c, d] = q;
    const dx1 = b[0] - c[0], dx2 = d[0] - c[0], sx = a[0] - b[0] + c[0] - d[0];
    const dy1 = b[1] - c[1], dy2 = d[1] - c[1], sy = a[1] - b[1] + c[1] - d[1];
    const den = dx1 * dy2 - dx2 * dy1 || 1e-9;
    const g = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den;
    const m = [b[0] - a[0] + g * b[0], d[0] - a[0] + h * d[0], a[0], b[1] - a[1] + g * b[1], d[1] - a[1] + h * d[1], a[1]];
    return (u, v) => { const w = g * u + h * v + 1; return [(m[0] * u + m[1] * v + m[2]) / w, (m[3] * u + m[4] * v + m[5]) / w]; };
  }

  function sample(img, quad) {
    const at = mapper(quad), out = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const px = [];
      for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
        const [x, y] = at((c + 0.27 + 0.46 * i / 8) / 3, (r + 0.27 + 0.46 * j / 8) / 3);
        const X = Math.round(x), Y = Math.round(y);
        if (X < 0 || Y < 0 || X >= img.width || Y >= img.height) continue;
        const k = (Y * img.width + X) * 4;
        px.push([img.data[k], img.data[k + 1], img.data[k + 2]]);
      }
      if (!px.length) { out.push([128, 128, 128]); continue; }
      px.sort((p, q) => p[0] + p[1] + p[2] - q[0] - q[1] - q[2]); // the middle half skips glare and logos
      const mid = px.slice(Math.floor(px.length / 4), Math.ceil(px.length * 3 / 4));
      out.push([0, 1, 2].map(ch => mid.reduce((s, p) => s + p[ch], 0) / mid.length));
    }
    return out;
  }

  // Lifts a dim picture before it is read. Returns how bright the picture was (0 to 255).
  function brighten(img) {
    const h = new Uint32Array(256), d = img.data;
    let n = 0;
    for (let i = 0; i < d.length; i += 28) { h[Math.max(d[i], d[i + 1], d[i + 2])]++; n++; }
    let top = 255;
    for (let c = 0; top > 1 && c + h[top] < n * .04; top--) c += h[top];
    const k = Math.min(4, 225 / top);
    if (k > 1.15) for (let i = 0; i < d.length; i += 4) { d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; }
    return top;
  }

  function detect(img, size) {
    const k = Math.max(1, Math.max(img.width, img.height) / (size || 150));
    const w = Math.floor(img.width / k), h = Math.floor(img.height / k), rgb = new Float32Array(w * h * 3);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const x0 = Math.floor(x * k), x1 = Math.max(x0 + 1, Math.floor((x + 1) * k)), y0 = Math.floor(y * k), y1 = Math.max(y0 + 1, Math.floor((y + 1) * k));
      let n = 0;
      for (let Y = y0; Y < y1; Y += 2) for (let X = x0; X < x1; X += 2) { const i = (Y * img.width + X) * 4; for (let c = 0; c < 3; c++) rgb[(y * w + x) * 3 + c] += img.data[i + c]; n++; }
      for (let c = 0; c < 3; c++) rgb[(y * w + x) * 3 + c] /= n;
    }
    const G = new Float32Array(w * h), I = new Float64Array((w + 1) * (h + 1));
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      let g = 0;
      for (let c = 0; c < 3; c++) { const i = (y * w + x) * 3 + c; g += Math.abs(rgb[i + 3] - rgb[i - 3]) + Math.abs(rgb[i + 3 * w] - rgb[i - 3 * w]); }
      G[y * w + x] = Math.min(160, g); // capped so one hard edge in the background cannot win
    }
    for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += G[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row; } }
    const box = (x0, y0, x1, y1) => {
      x0 = Math.max(0, Math.round(x0)); y0 = Math.max(0, Math.round(y0)); x1 = Math.min(w, Math.max(x0 + 1, Math.round(x1))); y1 = Math.min(h, Math.max(y0 + 1, Math.round(y1)));
      if (x1 <= x0 || y1 <= y0) return 0;
      return (I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
    };
    const total = (seg, inside) => { seg.sort((a, b) => a - b); return seg.reduce((a, b) => a + b, 0) / seg.length + seg.slice(0, 8).reduce((a, b) => a + b, 0) / 8 - 1.6 * inside; };
    let best = null;
    const side = Math.min(w, h);
    for (let s = side * 0.3; s <= side * 0.99; s *= 1.05) {
      const c = s / 3, b = Math.max(1, c * 0.09), st = Math.max(1, s / 30);
      for (let y = 0; y + s <= h; y += st) for (let x = 0; x + s <= w; x += st) {
        const seg = []; let ins = 0;
        for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
          seg.push(box(x + i * c - b, y + (j + .2) * c, x + i * c + b, y + (j + .8) * c), box(x + (j + .2) * c, y + i * c - b, x + (j + .8) * c, y + i * c + b));
        }
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) ins += box(x + (i + .25) * c, y + (j + .25) * c, x + (i + .75) * c, y + (j + .75) * c) / 9;
        const v = total(seg, ins) * (0.85 + 0.15 * s / side);
        if (!best || v > best.v) best = { v, x, y, s };
      }
    }
    if (!best) return null;
    // let the four corners move on their own, for photos taken at a slight angle
    const get = (x, y) => { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= w || y >= h ? 0 : G[y * w + x]; };
    const score = q => {
      const at = mapper(q), seg = []; let ins = 0;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
        let a = 0, b = 0;
        for (let t = 0; t < 6; t++) for (const o of [-0.02, 0, 0.02]) { const u = (j + .15 + .7 * t / 5) / 3; a += get(...at(i / 3 + o, u)); b += get(...at(u, i / 3 + o)); }
        seg.push(a / 18, b / 18);
      }
      for (let i = 0; i < 9; i++) for (let t = 0; t < 9; t++) ins += get(...at((i % 3 + .25 + .25 * (t % 3)) / 3, (Math.floor(i / 3) + .25 + .25 * Math.floor(t / 3)) / 3)) / 81;
      return total(seg, ins);
    };
    const { x, y, s } = best;
    let q = [[x, y], [x + s, y], [x + s, y + s], [x, y + s]], v = score(q);
    const cx = x + s / 2, cy = y + s / 2;
    for (const deg of [-24, -18, -12, -6, 6, 12, 18, 24]) for (const z of [0.85, 0.95, 1.05]) {
      const a = deg * Math.PI / 180, t = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [cx + z * s / 2 * (i * Math.cos(a) - j * Math.sin(a)), cy + z * s / 2 * (i * Math.sin(a) + j * Math.cos(a))]);
      const n = score(t);
      if (n > v * 1.08) { v = n; q = t; }
    }
    for (let step = s * 0.07; step > 0.4; step *= 0.6) for (let pass = 0; pass < 6; pass++) {
      let moved = false;
      const groups = [[0], [1], [2], [3], [0, 1], [1, 2], [2, 3], [3, 0], [0, 1, 2, 3]];
      for (const g of groups) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const t = q.map((p, i) => g.includes(i) ? [p[0] + dx * step, p[1] + dy * step] : p);
        const n = score(t);
        if (n > v + 0.05) { v = n; q = t; moved = true; }
      }
      if (!moved) break;
    }
    return { quad: q.map(p => [(p[0] + .5) * k, (p[1] + .5) * k]), score: v };
  }

  // All 54 samples together: nine of each colour, measured against this cube's own centres.
  function classify(samples, wl) {
    const P = samples.map(lab), out = new Array(54);
    let mean = [0, 1, 2, 3, 4, 5].map(f => P[f * 9 + 4]);
    for (let it = 0; it < 6; it++) {
      const D = P.map(p => mean.map(m => dist(p, m, wl)));
      const left = [8, 8, 8, 8, 8, 8], free = [];
      for (let i = 0; i < 54; i++) if (i % 9 === 4) out[i] = Math.floor(i / 9); else free.push(i);
      const todo = new Set(free);
      while (todo.size) { // the sticker with the most to lose picks first
        let pick = null;
        for (const i of todo) {
          const o = [0, 1, 2, 3, 4, 5].filter(c => left[c]).sort((a, b) => D[i][a] - D[i][b]);
          const gap = o.length > 1 ? D[i][o[1]] - D[i][o[0]] : 1e9;
          if (!pick || gap > pick.gap) pick = { i, c: o[0], gap };
        }
        out[pick.i] = pick.c; left[pick.c]--; todo.delete(pick.i);
      }
      for (let again = true, n = 0; again && n < 20; n++) {
        again = false;
        for (const i of free) for (const j of free) if (out[i] !== out[j] && D[i][out[j]] + D[j][out[i]] + 1e-6 < D[i][out[i]] + D[j][out[j]]) { const t = out[i]; out[i] = out[j]; out[j] = t; again = true; }
      }
      mean = mean.map((m, f) => { // the centre keeps a strong say, so a logo or a bad patch cannot swap two colours
        const g = P.filter((_, i) => out[i] === f), w = 1 / (g.length + 3);
        return [0, 1, 2].map(c => (g.reduce((s, p) => s + p[c], 0) + 3 * P[f * 9 + 4][c]) * w);
      });
    }
    const doubt = P.map((p, i) => {
      const d = mean.map(m => Math.sqrt(dist(p, m, wl))), own = d[out[i]];
      return Math.min(...d.filter((_, c) => c !== out[i])) < own * 1.35 + 3;
    });
    return { state: out, doubt };
  }

  /* ---------- video: many frames in, six faces out ---------- */
  const SPIN = [[0, 1, 2, 3, 4, 5, 6, 7, 8]];
  for (let i = 1; i < 4; i++) SPIN.push([6, 3, 0, 7, 4, 1, 8, 5, 2].map(k => SPIN[i - 1][k]));
  const FLIP = [2, 1, 0, 5, 4, 3, 8, 7, 6];

  // The same face seen in several frames makes one group. A real face is seen often; a misread one is not.
  function addFrame(groups, frame) { // frame: {samples, score, ...}
    const P = frame.samples.map(lab);
    let best = null;
    for (const g of groups) for (const s of SPIN) {
      let d = 0;
      for (let i = 0; i < 9; i++) d += Math.sqrt(dist(P[s[i]], g.lab[i], .15));
      d /= 9;
      if (d < 13 && (!best || d < best.d)) best = { g, d };
    }
    if (!best) { groups.push({ lab: P, votes: frame.score, n: 1, best: frame }); return; }
    const g = best.g;
    g.votes += frame.score; g.n++;
    if (frame.score > g.best.score) { g.best = frame; g.lab = P; }
  }

  const ORDERS = [];
  (function perm(a, rest) { if (!rest.length) ORDERS.push(a); rest.forEach((x, i) => perm(a.concat(x), rest.filter((_, j) => j !== i))); })([], [0, 1, 2, 3, 4, 5]);
  function nameCentres(gs) { // which group is which colour, judged together so red and orange are told apart by comparison
    const D = gs.map(g => REFLAB.map(m => dist(g.lab[4], m, .15)));
    let best = null;
    for (const o of ORDERS) { let c = 0; for (let i = 0; i < gs.length; i++) c += D[i][o[i]]; if (!best || c < best.c) best = { c, o }; }
    return gs.map((_, i) => best.o[i]);
  }

  // fits(state) says whether 54 colours make a real cube. Returns {faces:{colour: frame}, valid, mirrored}
  function pickFaces(groups, fits) {
    const gs = groups.slice().sort((a, b) => b.votes - a.votes), often = gs.filter(g => g.n > 1);
    const pool = (often.length >= 6 ? often : gs).slice(0, 10);
    const apart = set => set.every((g, i) => set.slice(i + 1).every(h => Math.sqrt(dist(g.lab[4], h.lab[4], .15)) > 11));
    const name = set => { const n = nameCentres(set), f = {}; set.forEach((g, i) => { f[n[i]] = g.best; }); return f; };
    const sets = [];
    (function go(start, set) {
      if (set.length === 6) { if (apart(set)) sets.push(set); return; }
      for (let i = start; i < pool.length; i++) go(i + 1, set.concat(pool[i]));
    })(0, []);
    sets.sort((a, b) => b.reduce((s, g) => s + g.votes, 0) - a.reduce((s, g) => s + g.votes, 0));
    for (const set of sets.slice(0, 40)) {
      const faces = name(set);
      for (const mirrored of [false, true]) {
        const flat = [0, 1, 2, 3, 4, 5].flatMap(f => mirrored ? FLIP.map(k => faces[f].samples[k]) : faces[f].samples);
        for (const w of [.2, .5, .05]) if (fits(classify(flat, w).state)) return { faces, valid: true, mirrored };
      }
    }
    if (sets.length) { // a view seen far less often than the others is a blurry in-between, not a face
      const n = sets[0].map(g => g.n).sort((a, b) => a - b), all = name(sets[0]), faces = {};
      for (const f in all) if (sets[0].find(g => g.best === all[f]).n >= .4 * n[3]) faces[f] = all[f];
      return { faces, valid: false, mirrored: false };
    }
    const some = [];
    for (const g of pool) if ((g.n > 1 || groups.length < 6) && some.length < 6 && apart(some.concat(g))) some.push(g);
    return { faces: name(some), valid: false, mirrored: false };
  }

  root.Vision = { brighten, addFrame, pickFaces, FLIP, REF, guess, mapper, sample, detect, classify };
})(typeof self !== 'undefined' ? self : globalThis);
