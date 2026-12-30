/* Cube model + two solvers. Runs in the page and, for the short solve, in a Web Worker.
   A cube is an array of 54 face numbers in the order U R F D L B (9 each, read row by row).
   Face numbers: 0 U, 1 R, 2 F, 3 D, 4 L, 5 B. Null means "not known yet". */
(function (root) {
  'use strict';
  const FACES = 'URFDLB';
  const NORMALS = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];

  /* ---------- geometry: where each sticker sits ---------- */
  const STICKERS = [];
  for (let f = 0; f < 6; f++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const a = c - 1, b = 1 - r;
    const p = [[a, 1, -b], [1, b, -a], [a, b, 1], [a, -1, b], [-1, b, a], [-a, b, -1]][f];
    STICKERS.push({ p, n: NORMALS[f], f });
  }
  const key = (p, n) => p.join() + '|' + n.join();
  const AT = {};
  STICKERS.forEach((s, i) => { AT[key(s.p, s.n)] = i; });

  // Quarter turn, clockwise when you look at the face from outside.
  function quarter(v, n) {
    const d = v[0] * n[0] + v[1] * n[1] + v[2] * n[2];
    const cr = [v[1] * n[2] - v[2] * n[1], v[2] * n[0] - v[0] * n[2], v[0] * n[1] - v[1] * n[0]];
    return [0, 1, 2].map(i => cr[i] + d * n[i] + 0);
  }
  function permFor(normal, whole) {
    const P = STICKERS.map((_, i) => i);
    STICKERS.forEach((s, i) => {
      const layer = s.p[0] * normal[0] + s.p[1] * normal[1] + s.p[2] * normal[2];
      if (whole || layer === 1) P[AT[key(quarter(s.p, normal), quarter(s.n, normal))]] = i;
    });
    return P;
  }
  const PERMS = {};
  const applyPerm = (s, P) => P.map(i => s[i]);
  function addMove(name, P) {
    PERMS[name] = P;
    PERMS[name + '2'] = applyPerm(P, P);
    PERMS[name + "'"] = applyPerm(PERMS[name + '2'], P);
  }
  NORMALS.forEach((n, f) => addMove(FACES[f], permFor(n, false)));
  addMove('y', permFor(NORMALS[0], true));

  const move = (s, m) => applyPerm(s, PERMS[m]);
  const run = (s, ms) => ms.reduce(move, s);
  const solved = () => Array.from({ length: 54 }, (_, i) => Math.floor(i / 9));
  const isSolved = s => s.every((v, i) => v === s[Math.floor(i / 9) * 9 + 4]);
  const inverse = m => m.endsWith('2') ? m : m.endsWith("'") ? m[0] : m + "'";

  function simplify(ms) {
    const out = [];
    for (const m of ms) {
      const last = out[out.length - 1];
      if (last && last[0] === m[0]) {
        const q = x => x.endsWith('2') ? 2 : x.endsWith("'") ? 3 : 1;
        const t = (q(last) + q(m)) % 4;
        out.pop();
        if (t) out.push(m[0] + ['', '', '2', "'"][t]);
      } else out.push(m);
    }
    return out;
  }

  /* ---------- pieces ---------- */
  const CORNERS = [[8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11], [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51]];
  const EDGES = [[5, 10], [7, 19], [3, 37], [1, 46], [32, 16], [28, 25], [30, 43], [34, 52], [23, 12], [21, 41], [50, 39], [48, 14]];
  const faceOf = i => Math.floor(i / 9);
  const CID = {}, EID = {};
  CORNERS.forEach((c, i) => { for (let o = 0; o < 3; o++) CID[[0, 1, 2].map(k => faceOf(c[(k + 3 - o) % 3])).join('')] = [i, o]; });
  EDGES.forEach((e, i) => { EID['' + faceOf(e[0]) + faceOf(e[1])] = [i, 0]; EID['' + faceOf(e[1]) + faceOf(e[0])] = [i, 1]; });

  function parity(p) {
    let n = 0;
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) n++;
    return n % 2;
  }
  // Returns {cp,co,ep,eo} or {error, at:[sticker indexes]}
  function parse(s) {
    const cp = [], co = [], ep = [], eo = [], seenC = {}, seenE = {};
    for (let i = 0; i < 8; i++) {
      const hit = CID[CORNERS[i].map(k => s[k]).join('')];
      if (!hit) return { error: 'corner', at: CORNERS[i] };
      if (hit[0] in seenC) return { error: 'corner-twice', at: CORNERS[i].concat(CORNERS[seenC[hit[0]]]) };
      seenC[hit[0]] = i; cp.push(hit[0]); co.push(hit[1]);
    }
    for (let i = 0; i < 12; i++) {
      const hit = EID[EDGES[i].map(k => s[k]).join('')];
      if (!hit) return { error: 'edge', at: EDGES[i] };
      if (hit[0] in seenE) return { error: 'edge-twice', at: EDGES[i].concat(EDGES[seenE[hit[0]]]) };
      seenE[hit[0]] = i; ep.push(hit[0]); eo.push(hit[1]);
    }
    if (co.reduce((a, b) => a + b) % 3) return { error: 'twist', at: [] };
    if (eo.reduce((a, b) => a + b) % 2) return { error: 'flip', at: [] };
    if (parity(cp) !== parity(ep)) return { error: 'swap', at: [] };
    return { cp, co, ep, eo };
  }

  // Try every way the six photos could have been turned; keep the one that needs the least turning.
  const ROT = [[0, 1, 2, 3, 4, 5, 6, 7, 8]];
  for (let i = 1; i < 4; i++) ROT.push([6, 3, 0, 7, 4, 1, 8, 5, 2].map(k => ROT[i - 1][k]));
  function fitRotations(s, fixed) {
    let best = null;
    const t = s.slice();
    for (let c = 0; c < 4096; c++) {
      let cost = 0, ok = true;
      const r = [];
      for (let f = 0; f < 6; f++) {
        r[f] = (c >> (2 * f)) & 3;
        if (r[f] && fixed && fixed[f]) ok = false;
        cost += r[f] ? 1 : 0;
      }
      if (!ok || (best && cost >= best.cost)) continue;
      for (let f = 0; f < 6; f++) for (let k = 0; k < 9; k++) t[f * 9 + k] = s[f * 9 + ROT[r[f]][k]];
      if (!parse(t).error) best = { cost, r, state: t.slice() };
    }
    return best;
  }

  /* ---------- short solve: Kociemba's two-phase search ---------- */
  const NAMES = [];
  for (const f of FACES) NAMES.push(f, f + '2', f + "'");
  const P2 = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];
  let T = null;

  function rank(p) {
    let x = 0;
    for (let i = 0; i < p.length; i++) {
      let n = 0;
      for (let j = i + 1; j < p.length; j++) if (p[j] < p[i]) n++;
      x = x * (p.length - i) + n;
    }
    return x;
  }
  function unrank(x, n) {
    const d = [];
    for (let i = 1; i <= n; i++) { d.unshift(x % i); x = Math.floor(x / i); }
    const pool = Array.from({ length: n }, (_, i) => i);
    return d.map(k => pool.splice(k, 1)[0]);
  }
  const mul = (a, m) => ({
    cp: m.cp.map(i => a.cp[i]), co: m.cp.map((i, k) => (a.co[i] + m.co[k]) % 3),
    ep: m.ep.map(i => a.ep[i]), eo: m.ep.map((i, k) => (a.eo[i] + m.eo[k]) % 2)
  });
  const twistOf = co => { let x = 0; for (let i = 0; i < 7; i++) x = x * 3 + co[i]; return x; };
  const flipOf = eo => { let x = 0; for (let i = 0; i < 11; i++) x = x * 2 + eo[i]; return x; };

  function tables() {
    if (T) return T;
    const M = NAMES.map(n => parse(move(solved(), n)));
    const maskIdx = new Int16Array(4096).fill(-1), masks = [];
    for (let m = 0; m < 4096; m++) {
      let n = 0;
      for (let b = 0; b < 12; b++) n += (m >> b) & 1;
      if (n === 4) { maskIdx[m] = masks.length; masks.push(m); }
    }
    const sliceOf = ep => { let m = 0; ep.forEach((e, i) => { if (e > 7) m |= 1 << i; }); return maskIdx[m]; };

    const twist = new Uint16Array(2187 * 18), flip = new Uint16Array(2048 * 18), slice = new Uint16Array(495 * 18);
    for (let x = 0; x < 2187; x++) {
      const co = []; let y = x, sum = 0;
      for (let i = 6; i >= 0; i--) { co[i] = y % 3; sum += co[i]; y = Math.floor(y / 3); }
      co[7] = (3 - sum % 3) % 3;
      M.forEach((m, k) => { twist[x * 18 + k] = twistOf(m.cp.map((i, j) => (co[i] + m.co[j]) % 3)); });
    }
    for (let x = 0; x < 2048; x++) {
      const eo = []; let y = x, sum = 0;
      for (let i = 10; i >= 0; i--) { eo[i] = y & 1; sum += eo[i]; y >>= 1; }
      eo[11] = sum % 2;
      M.forEach((m, k) => { flip[x * 18 + k] = flipOf(m.ep.map((i, j) => (eo[i] + m.eo[j]) % 2)); });
    }
    masks.forEach((mask, x) => M.forEach((m, k) => {
      let n = 0;
      m.ep.forEach((from, to) => { if ((mask >> from) & 1) n |= 1 << to; });
      slice[x * 18 + k] = maskIdx[n];
    }));
    const cperm = new Uint16Array(40320 * 10), eperm = new Uint16Array(40320 * 10), sperm = new Uint8Array(24 * 10);
    for (let x = 0; x < 40320; x++) {
      const p = unrank(x, 8);
      P2.forEach((mi, k) => {
        cperm[x * 10 + k] = rank(M[mi].cp.map(i => p[i]));
        eperm[x * 10 + k] = rank(M[mi].ep.slice(0, 8).map(i => p[i]));
      });
    }
    for (let x = 0; x < 24; x++) {
      const p = unrank(x, 4);
      P2.forEach((mi, k) => { sperm[x * 10 + k] = rank(M[mi].ep.slice(8).map(i => p[i - 8])); });
    }
    function prune(nA, nB, tA, tB, nm, a0, b0) {
      const d = new Int8Array(nA * nB).fill(-1), q = new Int32Array(nA * nB);
      let head = 0, tail = 1;
      q[0] = a0 * nB + b0; d[q[0]] = 0;
      while (head < tail) {
        const x = q[head++], a = Math.floor(x / nB), b = x % nB, nd = d[x] + 1;
        for (let k = 0; k < nm; k++) {
          const y = tA[a * nm + k] * nB + tB[b * nm + k];
          if (d[y] < 0) { d[y] = nd; q[tail++] = y; }
        }
      }
      return d;
    }
    const s0 = sliceOf([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    T = {
      M, sliceOf, s0, twist, flip, slice, cperm, eperm, sperm,
      pT: prune(2187, 495, twist, slice, 18, 0, s0),
      pF: prune(2048, 495, flip, slice, 18, 0, s0),
      pC: prune(40320, 24, cperm, sperm, 10, 0, 0),
      pE: prune(40320, 24, eperm, sperm, 10, 0, 0)
    };
    return T;
  }

  function solveShort(state, budgetMs) {
    const start = parse(state);
    if (start.error) throw new Error(start.error);
    if (isSolved(state)) return [];
    const t = tables(), t0 = Date.now(), budget = budgetMs || 700;
    let best = null, nodes = 0, stop = false;
    const path = [];
    const clash = (last, f) => last === f || last === f + 3; // same face, or U after D written the other way round

    function phase2(c, e, s, left, last, tail) {
      if (left === 0) return c === 0 && e === 0 && s === 0;
      if (Math.max(t.pC[c * 24 + s], t.pE[e * 24 + s]) > left) return false;
      for (let k = 0; k < 10; k++) {
        const f = Math.floor(P2[k] / 3);
        if (clash(last, f)) continue;
        tail.push(P2[k]);
        if (phase2(t.cperm[c * 10 + k], t.eperm[e * 10 + k], t.sperm[s * 10 + k], left - 1, f, tail)) return true;
        tail.pop();
      }
      return false;
    }
    function phase1(tw, fl, sl, left, last) {
      if (stop) return;
      if ((++nodes & 1023) === 0 && best && Date.now() - t0 > budget) { stop = true; return; }
      if (Math.max(t.pT[tw * 495 + sl], t.pF[fl * 495 + sl]) > left) return;
      if (left === 0) {
        let q = start;
        for (const m of path) q = mul(q, t.M[m]);
        const c = rank(q.cp), e = rank(q.ep.slice(0, 8)), s = rank(q.ep.slice(8).map(x => x - 8));
        const max = Math.min(best ? 10 : 14, (best ? best.length : 40) - path.length - 1);
        for (let d = Math.max(t.pC[c * 24 + s], t.pE[e * 24 + s]); d <= max; d++) {
          const tail = [];
          if (phase2(c, e, s, d, last, tail)) { best = path.concat(tail); break; }
        }
        return;
      }
      for (let k = 0; k < 18; k++) {
        const f = Math.floor(k / 3);
        if (clash(last, f)) continue;
        path.push(k);
        phase1(t.twist[tw * 18 + k], t.flip[fl * 18 + k], t.slice[sl * 18 + k], left - 1, f);
        path.pop();
        if (stop) return;
      }
    }
    const tw = twistOf(start.co), fl = flipOf(start.eo), sl = t.sliceOf(start.ep);
    for (let d = 0; d <= 20 && !stop && (!best || d < best.length); d++) phase1(tw, fl, sl, d, -9);
    return simplify(best.map(k => NAMES[k]));
  }

  /* ---------- the method people learn: layer by layer ---------- */
  const A = str => str.split(' ');
  const ALG = {
    insR: A("R U R'"), insF: A("F' U' F"), insU: A("R U2 R' U' R U R'"),
    right: A("U R U' R' U' F' U F"), left: A("U' L' U L U F U' F'"),
    cross: A("F R U R' U' F'"), sune: A("R U R' U R U2 R'"),
    corners: A("R' F R' B2 R F' R' B2 R2"), edges: A("F2 U L R' F2 L' R U F2")
  };
  const TURN = ['', 'U', 'U2', "U'"], SPIN = ['', 'y', 'y2', "y'"];
  const home = (s, i) => s[i] === s[faceOf(i) * 9 + 4];
  const all = (s, list) => list.every(i => home(s, i));
  const CROSS = [4, 5, 6, 7].flatMap(i => EDGES[i]);
  const SIDES = [23, 12, 21, 41, 50, 39, 48, 14];
  const LAYER = CROSS.concat([4, 5, 6, 7].flatMap(i => CORNERS[i]));
  const countC = s => [4, 5, 6, 7].filter(i => all(s, CORNERS[i])).length;
  const countE = s => [8, 9, 10, 11].filter(i => all(s, EDGES[i])).length;
  const topEdges = s => [1, 3, 5, 7].every(i => s[i] === s[4]);
  const topAll = s => s.slice(0, 9).every(v => v === s[4]);

  function solveCross(state) {
    const c = parse(state), M = tables().M, n = NAMES.length;
    // each edge is place*2+flip; one table says where each of the 24 goes on every move
    const go = new Uint8Array(24 * n);
    M.forEach((m, k) => m.ep.forEach((from, to) => { for (let o = 0; o < 2; o++) go[(from * 2 + o) * n + k] = to * 2 + (o ^ m.eo[to]); }));
    const enc = a => ((a[0] * 24 + a[1]) * 24 + a[2]) * 24 + a[3];
    const from = [4, 5, 6, 7].map(e => { const i = c.ep.indexOf(e); return i * 2 + c.eo[i]; });
    const goal = enc([8, 10, 12, 14]), prev = new Int32Array(331776).fill(-1), via = new Uint8Array(331776), q = [enc(from)];
    prev[q[0]] = q[0];
    for (let h = 0; h < q.length && prev[goal] < 0; h++) {
      const x = q[h], a = Math.floor(x / 13824), b = Math.floor(x / 576) % 24, d = Math.floor(x / 24) % 24, e = x % 24;
      for (let k = 0; k < n; k++) {
        const y = enc([go[a * n + k], go[b * n + k], go[d * n + k], go[e * n + k]]);
        if (prev[y] < 0) { prev[y] = x; via[y] = k; q.push(y); }
      }
    }
    const out = [];
    for (let x = goal; prev[x] !== x; x = prev[x]) out.unshift(NAMES[via[x]]);
    return out;
  }

  // Returns [{stage, alg, moves, f, r}] ; f and r are the colours at the front and right when the piece goes in
  function solveLearn(state) {
    const steps = [];
    let s = state.slice();
    const add = (stage, alg, moves) => {
      moves = simplify(moves.filter(Boolean));
      if (!moves.length) return;
      s = run(s, moves);
      steps.push({ stage, alg, moves, f: s[22], r: s[13], l: s[40] });
    };
    const pick = (algs, good) => {
      let best = null;
      for (let y = 0; y < 4; y++) for (let u = 0; u < 4; u++) for (const a of algs) {
        const ms = simplify([SPIN[y], TURN[u], ...ALG[a]].filter(Boolean));
        if ((!best || ms.length < best.ms.length) && good(run(s, ms))) best = { a, ms };
      }
      return best;
    };
    add(0, 'free', solveCross(s));
    for (let guard = 0; countC(s) < 4 && guard < 12; guard++) {
      const n = countC(s);
      const b = pick(['insR', 'insF', 'insU'], t => all(t, CROSS) && countC(t) > n);
      if (b) add(1, b.a, b.ms);
      else for (let y = 0; y < 4; y++) if (!all(run(s, [SPIN[y]].filter(Boolean)), CORNERS[4])) {
        const t = run(s, [SPIN[y]].filter(Boolean)); // only lift out a corner that really has the bottom colour
        if (CORNERS[4].some(i => t[i] === t[31])) { add(1, 'outC', [SPIN[y], ...ALG.insR]); break; }
      }
    }
    for (let guard = 0; countE(s) < 4 && guard < 12; guard++) {
      const n = countE(s);
      const b = pick(['right', 'left'], t => all(t, LAYER) && countE(t) > n);
      if (b) add(2, b.a, b.ms);
      else for (let y = 0; y < 4; y++) {
        const t = run(s, [SPIN[y]].filter(Boolean));
        if (!all(t, EDGES[8]) && EDGES[8].every(i => t[i] !== t[4])) { add(2, 'outE', [SPIN[y], ...ALG.right]); break; }
      }
    }
    // last layer: repeat one algorithm, turning the top between goes
    const repeat = (stage, alg, good) => {
      let level = [{ t: s, seq: [] }];
      for (let d = 0; d < 5; d++) {
        const hit = level.find(x => good(x.t));
        if (hit) { hit.seq.forEach(ms => add(stage, alg, ms)); return; }
        const next = [];
        for (const x of level) for (let u = 0; u < 4; u++) {
          const ms = [TURN[u], ...ALG[alg]].filter(Boolean);
          next.push({ t: run(x.t, ms), seq: x.seq.concat([ms]) });
        }
        level = next;
      }
      throw new Error('stuck ' + alg);
    };
    const uTurns = (t, good) => TURN.some(u => good(u ? move(t, u) : t));
    repeat(3, 'cross', topEdges);
    repeat(4, 'sune', topAll);
    repeat(5, 'corners', t => topAll(t) && uTurns(t, v => [0, 1, 2, 3].every(i => all(v, CORNERS[i]))));
    repeat(6, 'edges', t => topAll(t) && uTurns(t, isSolved));
    const u = TURN.find(m => isSolved(m ? move(s, m) : s));
    if (u) add(6, 'last', [u]);
    if (!isSolved(s)) throw new Error('unsolved');
    return steps;
  }

  function scramble(n) {
    const out = [];
    while (out.length < (n || 22)) {
      const f = FACES[Math.floor(Math.random() * 6)];
      if (out.length && out[out.length - 1][0] === f) continue;
      out.push(f + ['', '2', "'"][Math.floor(Math.random() * 3)]);
    }
    return out;
  }

  root.Cube = { ROT, CORNERS, EDGES, FACES, NORMALS, STICKERS, ALG, move, run, solved, isSolved, inverse, parse, fitRotations, solveShort, solveLearn, scramble, tables };

  if (typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope) {
    root.onmessage = e => {
      try { root.postMessage({ id: e.data.id, moves: solveShort(e.data.state, e.data.ms) }); }
      catch (err) { root.postMessage({ id: e.data.id, error: String(err.message || err) }); }
    };
    tables();
  }
})(typeof self !== 'undefined' ? self : globalThis);
