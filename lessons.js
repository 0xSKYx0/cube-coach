/* The lessons. Each step has a heading, words, and a short animation on a cube where only the pieces that matter are coloured.
   goal: the 54 colours the animation ends on (null = greyed out). The start is worked out by playing the moves backwards. */
(function (root) {
  'use strict';
  const C = root.Cube, S = C.solved(), A = s => s.split(' '), G = C.ALG;
  const CENTRES = [4, 13, 22, 31, 40, 49], E = i => C.EDGES[i], K = i => C.CORNERS[i];
  const only = (...lists) => { const keep = new Set(CENTRES.concat(...lists)); return S.map((c, i) => keep.has(i) ? c : null); };
  const CROSS = [4, 5, 6, 7].flatMap(E), LOW = CROSS.concat([4, 5, 6, 7].flatMap(K)), MID = [8, 9, 10, 11].flatMap(E), TWO = LOW.concat(MID);
  const TOP = [0, 1, 2, 3, 5, 6, 7, 8], TOPC = [0, 1, 2, 3].flatMap(K), TOPE = [0, 1, 2, 3].flatMap(E);
  const place = o => { const s = only(); for (const i in o) s[i] = o[i]; return s; };
  // four white edges round the yellow centre, each already above its own colour
  const DAISY = C.run(only(CROSS), A('F2 R2 B2 L2'));
  const BELOW = [-.62, -.62];
  const seq = (...p) => p.flat();

  root.LESSONS = [
    { name: 'Meet the cube', sub: 'Centres, edges and corners', steps: [
      { h: 'Centres never move', t: 'Each side has one centre. Turn anything you like and the six centres stay in the same places. So the centre tells you what colour its side will be. White is always opposite yellow, green opposite blue, and red opposite orange.', goal: only(), m: A("R U F' L D' B") },
      { h: 'Edges have two colours', t: 'There are 12 edges, each with two stickers. The green and orange edge has only one home: between the green centre and the orange centre.', goal: only(...C.EDGES), m: A("y y y y") },
      { h: 'Corners have three colours', t: 'There are 8 corners, each with three stickers. A corner always stays a corner, and an edge always stays an edge.', goal: only(...C.CORNERS), m: A("y y y y") },
      { h: 'Solve in layers, not sides', t: 'The secret is to finish the bottom layer, then the middle, then the top. Making one side a single colour is not enough, because the pieces round it must match their centres too.', goal: only(LOW), m: A("y y y y"), view: BELOW }
    ] },
    { name: 'How to turn', sub: 'The letters and what they mean', steps: [
      { h: 'R is the right side', t: "Keep holding the cube the same way and move only the right side. R goes up, away from you. R' goes back down. The small mark means the other direction.", goal: S, m: A("R R'") },
      { h: 'L is the left side', t: "L goes down, towards you. L' goes back up. It feels opposite to R because each letter means clockwise when you look straight at that side.", goal: S, m: A("L L'") },
      { h: 'U is the top layer', t: "U stands for up. U moves the front of the top layer to the left. U' moves it to the right.", goal: S, m: A("U U'") },
      { h: 'D is the bottom layer', t: "D stands for down. D moves the front of the bottom layer to the right. D' moves it to the left.", goal: S, m: A("D D'") },
      { h: 'F is the front', t: "F turns the side facing you clockwise. F' turns it anticlockwise.", goal: S, m: A("F F'") },
      { h: 'B is the back', t: "B turns the back side so its top edge goes left. B' sends it right. You need this one least.", goal: S, m: A("B B'") },
      { h: '2 means do it twice', t: 'R2 is R two times. Both directions end in the same place, so there is no mark.', goal: S, m: A('R2 U2') },
      { h: 'Your first pattern', t: "R U R' U' is the most useful pattern to get into your fingers. Do it six times on a solved cube and you are back where you started. It works on any cube.", goal: S, m: seq(...Array(6).fill(A("R U R' U'"))), pad: A("R U R' U'") }
    ] },
    { name: 'White cross', sub: 'Start with a daisy on top', steps: [
      { h: 'What you are making', t: 'You want a white plus on the bottom, and the side colour of each arm must match the centre beside it. Hold yellow on top the whole time.', goal: only(CROSS), m: A('y y y y'), view: BELOW },
      { h: 'First make a daisy', t: 'It is easier to start on top. Put the four white edges round the yellow centre. Ignore their side colours for now. When a white sticker faces you on the right of the middle layer, R lifts it up.', goal: place({ 5: 3, 10: 1 }), m: A('R') },
      { h: 'A white edge the wrong way round', t: "If a white sticker on the top edge faces you instead of up, this turns it over: F U' R U. If other petals are in the way, turn the top first so you don't knock them out.", goal: place({ 7: 3, 19: 2 }), m: A("F U' R U") },
      { h: 'Send each petal down', t: 'Turn the top until the side colour of a petal matches the centre in front of you. Then F2 sends it to the bottom. Turn the whole cube and do the next one. After four, the cross is done.', goal: C.run(DAISY, A('F2 y F2 y F2 y F2 y')), m: A('F2 y F2 y F2 y F2 y') }
    ] },
    { name: 'White corners', sub: 'Finish the bottom layer', steps: [
      { h: 'Find the corner and its gap', t: 'Look in the top layer for a corner with white on it. Its other two colours tell you where it belongs, between those two centres. Turn the top until the corner is right above that gap, and hold the gap at the front right.', goal: only(CROSS, K(4)), m: seq(['U'], G.insR) },
      { h: 'White faces right', t: "Open, slide, close: R U R'.", goal: only(CROSS, K(4)), m: G.insR },
      { h: 'White faces you', t: "The mirror version, using the front: F' U' F.", goal: only(CROSS, K(4)), m: G.insF },
      { h: 'White faces up', t: "This one needs an extra step to tip the corner over first: R U2 R' U' R U R'.", goal: only(CROSS, K(4)), m: G.insU },
      { h: 'A corner stuck in the bottom', t: "If a white corner is in the bottom layer but in the wrong place or twisted, hold it at the front right and do R U R' to lift it out. Then put it in the right way.", start: C.run(only(CROSS, K(4)), [...G.insU].reverse().map(C.inverse).concat(G.insR)), m: G.insR }
    ] },
    { name: 'Middle layer', sub: 'Four edges, two patterns', steps: [
      { h: 'Find an edge without yellow', t: 'Look at the edges in the top layer. Pick one with no yellow on it. Turn the top until its side colour matches the centre in front of you. Now look at the colour on top of the edge: it goes to that side.', goal: only(LOW, E(8)), m: seq(['U2'], G.right.slice(1)) },
      { h: 'Going to the right', t: "The pattern is U R U' R' U' F' U F. First move the edge away from its gap, then bring the corner and edge down together.", goal: only(LOW, E(8)), m: G.right },
      { h: 'Going to the left', t: "The mirror version: U' L' U L U F U' F'.", goal: only(LOW, E(9)), m: G.left },
      { h: 'An edge stuck in the middle', t: 'If an edge is in the middle layer but wrong, hold it at the front right and do the right-hand pattern once. That pushes it to the top, and you can then put it in properly.', m: G.right, stuck: true }
    ] },
    { name: 'Yellow cross', sub: 'One pattern, up to three times', steps: [
      { h: 'Look only at the yellow edges', t: 'On top you will see a dot, an L shape, a line, or already a plus. Ignore the corners. One pattern moves you along: dot, then L, then line, then plus.', goal: only(TWO, [1, 3, 5, 7]), m: G.cross },
      { h: 'The line', t: "Hold the line going left to right, then do F R U R' U' F' once.", goal: only(TWO, [1, 3, 5, 7]), m: G.cross },
      { h: 'The L shape', t: 'Hold the L so its arms point to the back and the left. Do the pattern once to get the line, then once more.', goal: only(TWO, [1, 3, 5, 7]), m: seq(G.cross, G.cross) },
      { h: 'Only a dot', t: 'Do the pattern once from any side. You get the L. Turn the top until its arms point to the back and the left, then carry on as before.', goal: only(TWO, [1, 3, 5, 7]), m: seq(G.cross, ['U2'], G.cross, G.cross), pad: G.cross }
    ] },
    { name: 'Yellow top', sub: 'The Sune pattern', steps: [
      { h: 'The fish', t: "When only one top corner is yellow, the top looks like a fish. Point its nose, the yellow corner, to the front left. Then do R U R' U R U2 R'.", goal: only(TWO, TOP), m: G.sune },
      { h: 'If it is not solved after one', t: 'There are two kinds of fish. With the other kind, the first go gives you a fish again. Point the nose to the front left and do the pattern once more.', goal: only(TWO, TOP), m: 'fish2', pad: G.sune },
      { h: 'No yellow corners, or two', t: 'With no yellow corners on top, hold the cube so the front left corner shows yellow on its left side. With two, hold it so that corner shows yellow facing you. Do the pattern once and you get a fish.', goal: only(TWO, TOP), m: 'zero', pad: G.sune }
    ] },
    { name: 'Place the corners', sub: 'Get the top corners in order', steps: [
      { h: 'Look for a matching pair', t: 'Look at the two corners along the top of each side. If one side shows the same colour twice, hold that side at the back. If all four sides show a pair, this stage is already done.', goal: only(TWO, TOP, TOPC), m: A("y'"), pairs: true },
      { h: 'Move three corners round', t: "With the matching pair at the back, do R' F R' B2 R F' R' B2 R2. It is the longest pattern here, so take it in two halves: R' F R' B2, then R F' R' B2 R2.", goal: only(TWO, TOP, TOPC), m: G.corners },
      { h: 'No matching pair', t: 'Do the same pattern once from any side. Now one side has a pair. Hold it at the back and do the pattern again.', goal: only(TWO, TOP, TOPC), m: 'nopair', pad: G.corners }
    ] },
    { name: 'Place the last edges', sub: 'And the cube is solved', steps: [
      { h: 'Find the finished side', t: 'Turn the top so the corners match their sides. If one side is completely finished, hold it at the back. Then do F2 U L R\' F2 L\' R U F2. The other three edges move round one place.', goal: S, m: G.edges },
      { h: 'If they went the wrong way', t: 'Half the time the edges need to go round in the other direction. Keep the finished side at the back and do the same pattern once more.', goal: S, m: seq(G.edges, G.edges), pad: G.edges },
      { h: 'No finished side', t: 'Do the pattern once from any side. One side is now finished. Hold it at the back and carry on.', goal: S, m: 'nofinish', pad: G.edges },
      { h: 'You can solve a cube', t: 'That is the whole method: white cross, white corners, middle layer, yellow cross, yellow top, corners, edges. Scan your own cube and choose “Learn the method” to follow the same stages on it.', goal: S, m: A("R U R' U R U2 R'") }
    ] }
  ];

  // General rules, then one row per situation: what you see, what to do, and the lesson step that shows it.
  root.RULES = [
    ['Keep the same hold', 'Yellow centre on top, white underneath, from start to finish.'],
    ['Trust the centres', 'They never move, so they tell you what colour each side has to become.'],
    ['Go up in layers', 'Bottom, then middle, then top. Each formula protects what you have already finished.'],
    ['Line up first, then turn', 'Nearly every mistake is starting a formula with the piece or the cube in the wrong position.'],
    ['Always finish the formula', 'Finished layers look broken halfway through and come back on the last turn. If you stop early, they stay broken.']
  ];
  root.SHEET = [
    ['White cross', [['White edge facing you, right of the middle layer', 'R', 2, 1], ['White edge on top, but white faces you', "F U' R U", 2, 2], ['Petal colour matches the front centre', 'F2', 2, 3]]],
    ['White corners', [['Corner above its gap at the front right, white faces right', "R U R'", 3, 1], ['Same place, white faces you', "F' U' F", 3, 2], ['Same place, white faces up', "R U2 R' U' R U R'", 3, 3]]],
    ['Middle layer', [['Edge matches the front centre and belongs to the right', "U R U' R' U' F' U F", 4, 1], ['It belongs to the left', "U' L' U L U F U' F'", 4, 2]]],
    ['Yellow cross', [['Line, held left to right', "F R U R' U' F'", 5, 1], ['L shape, arms to the back and left: do it 2 times', "F R U R' U' F'", 5, 2], ['Dot: do it once, then follow the L shape', "F R U R' U' F'", 5, 3]]],
    ['Yellow top', [['Fish, nose to the front left. Repeat if needed', "R U R' U R U2 R'", 6, 0], ['No yellow corners (front left corner: yellow on its left side) or two (yellow facing you)', "R U R' U R U2 R'", 6, 2]]],
    ['Place the corners', [['Matching pair of corners at the back. No pair: do it once from any side first', "R' F R' B2 R F' R' B2 R2", 7, 1]]],
    ['Place the last edges', [['Finished side at the back. Do it once or 2 times. No finished side: do it once from any side first', "F2 U L R' F2 L' R U F2", 8, 0]]]
  ];

  // Work out the starts, and find real examples for the trickier cases by trying them.
  const back = (g, ms) => C.run(g, ms.slice().reverse().map(C.inverse));
  const U = [[], ['U'], ['U2'], ["U'"]], corners = s => [0, 2, 6, 8].filter(i => s[i] === 0).length;
  const find = (goal, alg, times, ok) => {
    let list = U.map(u => ({ s: back(goal, u), m: u }));
    for (let n = 0; n < times; n++) list = list.flatMap(x => U.map(u => { const m = u.concat(alg); return { s: back(x.s, n ? alg.concat() : alg), m: alg.concat(x.m), u }; }).slice(0, 1)).flatMap(x => n < times - 1 ? U.map(u => ({ s: back(x.s, u), m: u.concat(x.m) })) : [x]);
    return list.filter(x => ok(x.s, x.m)).sort((a, b) => a.m.length - b.m.length)[0];
  };
  const SIDES = [[18, 20], [9, 11], [45, 47], [36, 38]];
  const fish = s => corners(s) === 1 && s[6] === 0;
  // every time the pattern starts, what does the cube look like?
  const each = (s, ms, alg, test) => { for (let i = 0; i + alg.length <= ms.length; i++) if (alg.every((m, k) => ms[i + k] === m)) { if (!test(C.run(s, ms.slice(0, i)))) return false; i += alg.length - 1; } return true; };
  for (const L of root.LESSONS) for (const p of L.steps) {
    if (p.stuck) p.start = (s => { const t = s.slice(); [t[23], t[12]] = [t[12], t[23]]; return t; })(only(LOW, E(8)));
    if (typeof p.m === 'string') {
      const alg = p.pad;
      const x = {
        fish2: () => find(p.goal, alg, 2, (s, m) => each(s, m, alg, fish)),
        zero: () => find(p.goal, alg, 2, (s, m) => corners(s) === 0 && s[38] === 0 && each(C.run(s, alg), m.slice(alg.length), alg, fish)),
        nopair: () => find(p.goal, alg, 2, (s, m) => SIDES.every(([a, b]) => s[a] !== s[b]) && each(C.run(s, alg), m.slice(alg.length), alg, t => t[45] === t[47])),
        nofinish: () => find(p.goal, alg, 2, (s, m) => [[18, 19], [9, 10], [45, 46], [36, 37]].every(([a, b]) => s[a] !== s[b]) && each(C.run(s, alg), m.slice(alg.length), alg, t => t[45] === t[46]))
      }[p.m]();
      p.start = x.s; p.m = x.m;
    }
    if (p.pairs) { p.start = C.move(back(p.goal, G.corners), 'y'); }
    if (!p.start) p.start = back(p.goal, p.m);
  }
})(typeof self !== 'undefined' ? self : globalThis);
