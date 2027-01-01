/* The way up through the trees, seen as the summit opens: a carved JobQuest sign on the left bank, and on the right the
   trail nobody should take first. Placed in the gully's own axes: d metres down from the top, o metres to the right going up. */
const TRAILS = (() => {
  const [gx, gz] = ALPS.GULLY, spot = (d, o) => { const w = o - Math.sin(d * .06) * 5; return [gx * d + gz * w, gz * d - gx * w]; };
  const planks = (c, w, h, n, tone, seed) => { const R = rng(seed); for (let i = 0; i < n; i++) { const y = i * h / n, t = tone[i % tone.length]; c.fillStyle = t; c.fillRect(0, y, w, h / n); for (let k = 0; k < 46; k++) { c.strokeStyle = R() < .6 ? 'rgba(40,20,8,.16)' : 'rgba(255,220,170,.12)'; c.lineWidth = .6 + R() * 1.8; const y1 = y + R() * h / n, a = (R() - .5) * 7; c.beginPath(); c.moveTo(0, y1); c.bezierCurveTo(w * .3, y1 + a, w * .7, y1 - a, w, y1 + a * .5); c.stroke(); } c.fillStyle = 'rgba(20,8,2,.6)'; c.fillRect(0, y, w, 2.5); } };
  /* the logo cut into the board: its dark parts are chiselled out and stained, its light parts left standing, lit from the upper left */
  function carved() {
    const w = 1024, h = 768, t = paint(w, h, c => planks(c, w, h, 5, ['#a9744a', '#b5804f', '#9f6b42'], 4)), c = t.image.getContext('2d'), m = new Image();
    m.onload = () => {
      const k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d', { willReadFrequently: true }), lw = w * .9, lh = lw * m.height / m.width; g.drawImage(m, (w - lw) / 2, (h - lh) / 2 + 6, lw, lh);
      const S1 = g.getImageData(0, 0, w, h).data, im = c.getImageData(0, 0, w, h), D = im.data, up = new Float32Array(w * h); for (let i = 0; i < w * h; i++) { const a = S1[i * 4 + 3] / 255, l = (S1[i * 4] * .4 + S1[i * 4 + 1] * .45 + S1[i * 4 + 2] * .15) / 255; up[i] = 1 - a + a * smooth(.14, .5, l); }
      for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) { const i = y * w + x, e = (up[i + 2 + 2 * w] - up[i - 2 - 2 * w]) * -.42, s = lerp(.2, 1.2, up[i]) - e * 1.5; for (let q = 0; q < 3; q++) D[i * 4 + q] = clamp(D[i * 4 + q] * s * [1, .97, .92][q] + (e < 0 ? -e * 30 : 0), 0, 255); }
      c.putImageData(im, 0, 0); t.needsUpdate = true;
    }; m.src = BRAND.src.logo; return t;
  }
  const face = (w, h, map) => new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, roughness: .85, envMapIntensity: .6, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .42 }));
  const stand = (g, H, d, o, to, s, leg) => { const [x, z] = spot(d, o), [a, b] = spot(...to); g.position.set(x, H(x, z), z); g.rotation.y = Math.atan2(a - x, b - z); g.scale.setScalar(s); for (const q of [-1, 1]) { const u = x + q * leg * s * Math.cos(g.rotation.y), v = z - q * leg * s * Math.sin(g.rotation.y); at(new T.Mesh(bl(.62, 0, 0, 0, 1.3, .6, 1.2), DRIFT()), q * leg, (H(u, v) - g.position.y) / s + .1, 0, g); } return g; };
  // broken rock down both sides of the chute, with the snow lying on it
  function walls(H) {
    const R = rng(12), [[a, b], [c, e]] = ALPS.CHUTE, L = Math.hypot(c - a, e - b), dx = (c - a) / L, dz = (e - b) / L, l = [[], [], []]; for (const k of [-1, 1]) for (let u = 2 + k, i = 0; u < L - 15; u += 2.6 + R() * 2.4, i++) for (let j = 0; j < (R() < .55 ? 2 : 1); j++) { const v = k * (6.6 + j * 2.6 + R() * 1.6), [x, z] = spot(a + dx * u - dz * v, b + dz * u + dx * v), t = (1 + R() * 1.7) * (1 - j * .35) * smooth(L - 8, L - 26, u); if (t > .4) l[(i + j) % 3].push([x, H(x, z) - t * .55, z, R() * 6, t * 1.25, null, t * (.8 + R() * .9)]); }
    const g = new T.Group(); PEAKS.crags().forEach((r, i) => g.add(many(r, PEAKS.ROCK(), l[i], true))); return g;
  }
  const DRIFT = lazy(() => new T.MeshStandardMaterial({ color: '#f4f7ff', roughness: .95 }));
  function board(H) {
    const g = new T.Group(), oak = '#5f3d26', P = [[bx(7.4, 5.5, .34, 0, 4.7, -.2), '#7c5232'], [bx(8.6, .42, .7, 0, 7.7, -.1), oak], [bx(8.8, .42, 1, 0, 8.08, -.1), '#f8faff'], [bx(7.8, .34, .6, 0, 1.85, -.1), oak]]; for (const q of [-1, 1]) P.push([cy(.3, .36, 13, q * 4.05, 2.1, -.1), oak], [bl(.42, q * 4.05, 8.62, -.1, 1.1, .55, 1.1), '#f8faff']);
    g.add(solid(P)); at(face(7.2, 5.3, carved()), 0, 4.72, 0, g); return stand(g, H, 59, -12, [96, 0], 1, 4.05);
  }
  function warning(H) {
    const g = new T.Group(), P = [[bx(4.9, 3.9, .22, 0, 4.7, -.14), '#2a2320'], [bx(5.1, .3, .7, 0, 6.78, -.1), '#f8faff']]; for (const q of [-1, 1]) P.push([cy(.17, .2, 9.4, q * 1.9, 1.6, -.3), '#5f3d26']); g.add(solid(P));
    at(face(4.7, 3.7, paint(768, 604, (c, w, h) => { c.fillStyle = '#f7f4ec'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e0632e'; c.lineWidth = 22; c.strokeRect(20, 20, w - 40, h - 40); c.fillStyle = '#101216'; for (const q of [-1, 1]) { c.save(); c.translate(w / 2 + q * 118, 208); c.rotate(Math.PI / 4); c.fillRect(-88, -88, 176, 176); c.restore(); } c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '400 92px "DM Serif Display",serif'; c.fillText('The Stretch Role', w / 2, 404); c.font = '800 50px "Nunito Sans",sans-serif'; c.fillStyle = '#b8431a'; c.fillText('EXPERTS ONLY  \u279C', w / 2, 505); })), 0, 4.7, 0, g); return stand(g, H, 71, 11.5, [100, 0], .9, 1.9);
  }
  // where people have been down it already: pairs of lines, cut in turns
  function tracks(H) {
    const P = [], ix = [], [[a, b], [c, e]] = ALPS.CHUTE, L = Math.hypot(c - a, e - b), dx = (c - a) / L, dz = (e - b) / L; for (const [amp, f, ph, off] of [[1.7, .3, 0, .2], [1.1, .4, 2, -1.3], [1.4, .26, 4, 1.4]]) for (const s of [-.2, .2]) { const i0 = P.length / 3, n = 120; for (let i = 0; i <= n; i++) { const u = lerp(-3, L + 7, i / n), v = off + Math.sin(u * f + ph) * amp * smooth(-3, 6, u) + s; for (const k of [-.075, .075]) { const [x, z] = spot(a + dx * u - dz * (v + k), b + dz * u + dx * (v + k)); P.push(x, H(x, z) + .16, z); } if (i < n) { const q = i0 + i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); return new T.Mesh(g, new T.MeshBasicMaterial({ color: '#8ea6da', side: T.DoubleSide, transparent: true, opacity: .75, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  }
  /* Up on the ridge, after Ryan's photo of Dec 31 2026: green padded posts with a rope along the windblown side, dry grass
     standing out of the thin snow, and a black arrow that points off the left side to a run called Endurance. */
  const TURN = Math.atan2(-ALPS.RIDGE[0], -ALPS.RIDGE[1]), up = ALPS.ridge;
  function rope(H) {
    const P = [], pts = []; for (let q = 28; q < 60; q += 5.2) { const [x, z] = up(q, -10.6 - 5.5 * smooth(44, 58, q)), y = H(x, z), t = Math.sin(q * 7) * .05; pts.push([x, y + 1.95, z]); P.push([cy(.15, .16, 1.7, x, y + .75, z, t, 0, t), '#1c5a47'], [cy(.045, .045, .75, x, y + 1.9, z, t, 0, t), '#c9ced6'], [bx(.17, .26, .05, x, y + 2.2, z), '#f4f7ff']); }
    for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; P.push([strand([a, a.map((v, k) => (v + b[k]) / 2 - (k === 1 ? .38 : 0)), b], .028, .028, 10), '#c8452e']); } return solid(P);
  }
  function grass(H) {
    const R = rng(41), tuft = join(Array.from({ length: 9 }, (_, i) => [cn(.028, .5 + R() * .3, (R() - .5) * .3, .24, (R() - .5) * .3, (R() - .5) * .9, 0, (R() - .5) * .9), i % 3 ? '#bfa06c' : '#97784a'])), l = [], st = [];
    for (let i = 0; i < 90; i++) { const q = 25 + R() * 36, s = -3.7 - R() * 12, n = 2 + R() * 6; for (let k = 0; k < n; k++) { const [x, z] = up(q + (R() - .5) * 2.4, s + (R() - .5) * 1.5); l.push([x, H(x, z) - .04, z, R() * 6, .42 + R() * .42]); } if (i % 5 === 0) { const [x, z] = up(q, s - 1.5); st.push([x, H(x, z) - .1, z, R() * 6, .2 + R() * .3]); } }
    const g = new T.Group(); g.add(many(tuft, TOON, l), many(rockGeo(4, '#5d5650', '#8d8378'), TOON, st)); return g;
  }
  function arrow(H) {
    const g = new T.Group(), w = 4.6, h = 1.25, x0 = -w / 2, S1 = new T.Shape([[x0, 0], [x0 + 1.15, h * .82], [x0 + 1.15, h / 2], [w / 2, h / 2], [w / 2, -h / 2], [x0 + 1.15, -h / 2], [x0 + 1.15, -h * .82]].map(p => new T.Vector2(...p))), P = [[new T.ExtrudeGeometry(S1, { depth: .1, bevelEnabled: false }).translate(0, 3.35, -.1), '#14161b']];
    for (const x of [-1.05, 1.95]) P.push([cy(.2, .21, 3.4, x, .8, -.22), '#1c5a47'], [cy(.07, .07, 1.6, x, 3.1, -.22), '#b9bec6'], [bl(.5, x, 0, -.2, 1.2, .4, 1.1), '#f4f7ff']); g.add(solid(P));
    at(face(w - 1.2, h, paint(816, 300, (c, W, Hh) => { c.fillStyle = '#14161b'; c.fillRect(0, 0, W, Hh); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f7f8fb'; c.font = '800 98px "Nunito Sans",sans-serif'; c.fillText('ENDURANCE', 292, 156, 560); c.fillRect(596, 34, 200, 232); c.fillStyle = '#101216'; for (const [q, t] of [[-1, 'E'], [1, 'X']]) { c.save(); c.translate(696 + q * 44, 106); c.rotate(Math.PI / 4); c.fillRect(-32, -32, 64, 64); c.restore(); c.fillStyle = '#fff'; c.font = '800 38px "Nunito Sans",sans-serif'; c.fillText(t, 696 + q * 44, 109); c.fillStyle = '#101216'; } c.font = '800 34px "Nunito Sans",sans-serif'; c.fillText('EXTREME', 696, 188); c.fillText('TERRAIN', 696, 226); })), .58, 3.35, .015, g);
    const [x, z] = up(40, 10.8); g.position.set(x, H(x, z), z); g.rotation.y = TURN + .16; return g;
  }
  function drops(H) { // the lines people have already taken off the left side
    const P = [], ix = []; for (const [q0, amp, f, ph] of [[44.5, 1.2, .3, 0], [47, 1.6, .24, 2]]) for (const s of [-.2, .2]) { const i0 = P.length / 3, n = 90; for (let i = 0; i <= n; i++) { const u = i / n * 46; for (const k of [-.075, .075]) { const [x, z] = up(q0 + Math.sin(u * f + ph) * amp * smooth(0, 9, u) - u * .12 + s + k, 5.5 + u); P.push(x, H(x, z) + .13, z); } if (i < n) { const q = i0 + i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); return new T.Mesh(g, new T.MeshBasicMaterial({ color: '#8ea6da', side: T.DoubleSide, transparent: true, opacity: .75, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  }
  /* On the left bank of the gully, for the climb: eleven boulders lying about the way the seeds do in the Kernel mark, and two pairs of ski
     tracks that come over the lip, swing wide round either side of them and cross underneath. From the air the two lines close into a pomegranate.
     Drawn in the mark's own units (372 wide, 452 high, y down), then laid on the slope: across it, and up it by distance walked. */
  const SEEDS = [[191, 265, 96, 60], [194, 163], [128, 181], [257, 188], [94, 234], [287, 243], [95, 299], [286, 306], [129, 347], [250, 353], [188, 369]];
  const ROUND = [[[192, -26], [183, 10], [168, 44], [138, 24], [98, 6], [120, 40], [141, 72], [132, 104], [104, 124], [66, 150], [32, 196], [15, 252], [18, 312], [46, 368], [94, 412], [150, 436], [204, 444], [256, 456], [312, 486]],
    [[200, -26], [209, 10], [224, 44], [254, 24], [292, 6], [270, 40], [248, 72], [257, 104], [286, 124], [320, 150], [350, 198], [361, 252], [354, 312], [328, 364], [280, 410], [226, 436], [172, 446], [122, 460], [68, 492]]];
  const BANK = { d: 76, low: -2.2, size: 14 / 452, wide: 1.42, lean: .3 };
  function bank(H) { // (x, y) in the mark to a place on the slope
    const up = d => { const l = []; let o = BANK.low, run = 0, [x, z] = spot(d, o), y = H(x, z); for (; o > -22; o -= .08) { const [a, b] = spot(d, o), h = H(a, b); run += o < BANK.low ? Math.hypot(.08, h - y) : 0; l.push([o, run, h]); y = h; } return l; }, rows = new Map();
    const row = k => { if (!rows.has(k)) rows.set(k, up(k / 2)); return rows.get(k); }, walk = (k, v) => { const l = row(k), i = v <= 0 ? 0 : l.findIndex(q => q[1] >= v); return v <= 0 ? BANK.low - v : i < 1 ? l[l.length - 1][0] : lerp(l[i - 1][0], l[i][0], (v - l[i - 1][1]) / (l[i][1] - l[i - 1][1])); };
    return (x, y) => { const d = BANK.d - ((x - 186) * BANK.wide + (226 - y) * BANK.lean) * BANK.size, v = (452 - y) * BANK.size + .9, k = Math.floor(d * 2), o = lerp(walk(k, v), walk(k + 1, v), d * 2 - k), [a, b] = spot(d, o); return V3(a, H(a, b), b); };
  }
  function pomegranate(H) {
    const g = new T.Group(), on = bank(H), R = rng(23), P = [], K = [], ix = [], dark = new T.Color('#4562a8'), lip = new T.Color('#c9d8fb'), L = V3(), Q = V3();
    for (const line of ROUND) { const c = new T.CatmullRomCurve3(line.map(([x, y]) => V3(x, y, 0)), false, 'centripetal'), n = 420, pts = c.getSpacedPoints(n).map(p => on(p.x, p.y)); for (let i = 1; i < n; i++) pts[i].y = (pts[i - 1].y + pts[i].y * 2 + pts[i + 1].y) / 4;
      for (const [off, w, col, lift] of [[-.25, .13, dark, .2], [.25, .13, dark, .2], [-.42, .045, lip, .21], [.08, .045, lip, .21]]) { const i0 = P.length / 3; for (let i = 0; i <= n; i++) { L.subVectors(pts[Math.min(n, i + 2)], pts[Math.max(0, i - 2)]).normalize(); Q.set(0, 1, 0).cross(L).normalize(); for (const k of [-w, w]) { const x = pts[i].x + Q.x * (off + k), z = pts[i].z + Q.z * (off + k); P.push(x, H(x, z) + lift, z); K.push(col.r, col.g, col.b, smooth(n, n * .9, i) * smooth(-4, 12, i) * .82); } if (i < n) { const q = i0 + i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } } }
    const t = new T.BufferGeometry(); t.setAttribute('position', new T.Float32BufferAttribute(P, 3)); t.setAttribute('color', new T.Float32BufferAttribute(K, 4)); t.setIndex(ix); g.add(new T.Mesh(t, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })));
    // the stones: each leans out from the middle one, none of them quite where it should be
    const lists = [[], [], []], M = new T.Matrix4(), X = V3(), Y = V3(), N = V3(); SEEDS.forEach(([x0, y, l = 70, w = 38], i) => { const x = 184 + (x0 - 191) * .92; const a = i ? Math.atan2(y - 265, x - 184) + (R() - .5) * .34 : Math.PI / 2 + .1, jx = i ? (R() - .5) * 11 : 0, jy = i ? (R() - .5) * 11 : 0, p = on(x + jx, y + jy), e = on(x + jx + Math.cos(a) * 20, y + jy + Math.sin(a) * 20), f = on(x + jx - Math.sin(a) * 20, y + jy + Math.cos(a) * 20); X.subVectors(e, p).normalize(); Y.subVectors(f, p).normalize(); N.crossVectors(X, Y).normalize(); if (N.y < 0) N.negate(); Y.crossVectors(X, N);
      const s = BANK.size * (.92 + R() * .2) / 2, hi = w * s * (1 + R() * .3); M.makeBasis(X.clone().multiplyScalar(l * s), N.clone().multiplyScalar(hi), Y.clone().multiplyScalar(w * s)); M.setPosition(p.x + N.x * hi * .45, p.y + N.y * hi * .45, p.z + N.z * hi * .45); lists[i % 3].push(M.clone()); });
    lists.forEach((l, i) => { const m = new T.InstancedMesh(rockGeo(i * 3 + 2, '#4a4653', '#8d8a98'), REAL.MAT.rock, l.length); l.forEach((q, k) => m.setMatrixAt(k, q)); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; g.add(m); }); return g;
  }
  return { build(H) { const g = new T.Group(); g.add(board(H), warning(H), walls(H), tracks(H), rope(H), grass(H), arrow(H), drops(H), pomegranate(H)); return g; } };
})();
