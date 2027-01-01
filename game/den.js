/* Furniture and building parts for the inside of Kernel Lab: stone hearth, living fire, leather, oak, wool and plaster.
   Every maker pushes [geometry, colour] into a basket per material (B.oakX, B.stone, B.hide ...), and lab.js turns each basket into one mesh. */
const DEN = (() => {
  const C = KERNEL.C, OAK = '#9a6a42', WALNUT = '#5a3822', IRON = '#26262b', R = rng(77), pick = a => a[R() * a.length | 0];
  // wood has a direction, so there is one for each axis the grain can run along
  const oak = (stretch, o = {}) => REAL.surface('grain', { tile: .34, deep: .32, tone: .42, shine: .5, rim: .12, stretch }, { roughness: .5, ...o });
  const MAT = lazy(() => ({
    oakX: oak([.3, 4, 4]), oakY: oak([4, .3, 4]), oakZ: oak([4, 4, .3]), floor: oak([3.4, 3.4, .22], { roughness: .46 }), paint: REAL.surface('grain', { tile: .34, deep: .12, tone: .12, shine: .3, rim: .1, stretch: [4, .4, 4] }, { roughness: .52 }),
    stone: REAL.surface('rock', { tile: .42, deep: 1.1, tone: .5, rim: .12 }, { roughness: .9 }), plaster: REAL.surface('plaster', { tile: .34, deep: .5, tone: .16, rim: .08 }, { roughness: .95 }),
    hide: REAL.surface('skin', { tile: .9, deep: .32, tone: .34, shine: .7, rim: .3 }, { roughness: .42 }), wool: REAL.surface('weave', { tile: .9, deep: .9, tone: .45, rim: .5 }, { roughness: .95 }),
    metal: METAL, glaze: PBR({ vertexColors: true, roughness: .22, envMapIntensity: 1.2 }, 2, .12, .004, .4), leaf: PBR({ vertexColors: true, roughness: .36, side: T.DoubleSide }, 3, .3, .006, .5), plain: TOON
  }));
  const basket = () => new Proxy({}, { get: (o, k) => typeof k === 'string' ? o[k] ||= [] : o[k] });
  // builds something at the origin, then sets it down in the room: make(b) fills a basket of its own
  function place(B, make, x, y, z, yaw = 0) { const b = basket(); make(b); for (const k of Object.keys(b)) for (const [g, c] of b[k]) { if (yaw) g.rotateY(yaw); B[k].push([g.translate(x, y, z), c]); } }
  function meshes(B, g) { const M = MAT(); for (const k of Object.keys(B)) { const m = solid(B[k], false, M[k]); if (k === 'floor' || k === 'plaster' || k === 'paint') m.castShadow = false; g.add(m); } }

  /* ---------- shapes ---------- */
  const box = (w, h, d, x = 0, y = 0, z = 0) => new T.BoxGeometry(w, h, d).translate(x, y, z), turn = (pts, seg = 28) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg);
  // something stuffed: a box rounded like a cushion, fuller in the middle. o: n = how square, puff, tuft = buttons [across, up], seg
  function pad(w, h, d, { n = 5, puff = 0, tuft, seg = 8, bend = 0 } = {}) {
    const g = new T.BoxGeometry(2, 2, 2, seg, tuft ? seg : Math.max(4, seg >> 1), tuft ? 4 : seg), P = g.attributes.position; for (let i = 0; i < P.count; i++) {
      let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const k = (Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n) ** (1 / n); x /= k; y /= k; z /= k; const full = h < d ? (1 - x * x) * (1 - z * z) : (1 - x * x) * (1 - y * y); let X1 = x * w / 2, Y = y * h / 2, Z = z * d / 2; if (h < d) Y += Math.sign(y) * puff * full * Math.abs(y); else Z += Math.sign(z) * puff * full * Math.abs(z);
      if (tuft && z > .3) { let t = 0; for (let b = 0; b < tuft[1]; b++) for (let a = 0; a < tuft[0] - b % 2; a++) { const [u, v] = button(a, b, tuft, w, h); t = Math.max(t, Math.exp(-((X1 - u) ** 2 + (Y - v) ** 2) / .012)); } Z -= t * .09; } P.setXYZ(i, X1, Y, Z + bend * x * x);
    } g.computeVertexNormals(); return melt(g);
  }
  const button = (a, b, [n, m], w, h) => [(a + .5 * (b % 2) - (n - 1) / 2) * w * .74 / (n - 1 || 1), (b - (m - 1) / 2) * h * .66 / (m - 1 || 1)];
  function stone(w, h, d, seed) { const g = new T.BoxGeometry(2, 2, 2, 5, 4, 3), P = g.attributes.position, s = seed * 1.7; for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const k = (x ** 8 + y ** 8 + z ** 8) ** (1 / 8), q = 1 + .05 * Math.sin(x * 2.3 + y * 3.1 + s) + .035 * Math.sin(z * 4 - y * 5 + s * 2); x = x / k * q; y = y / k * (q + .04 * Math.sin(x * 2 + s * 3)); z = z / k * q; P.setXYZ(i, x * w / 2, y * h / 2, z * d / 2); } g.computeVertexNormals(); return melt(g); }
  const STONES = ['#8d877e', '#a1978a', '#76736f', '#aa9f8e', '#6a6764', '#927f6a', '#85807c'];
  function log(r, len, x, y, z, ry = 0, rz = 0, burnt = 0) { const g = new T.CylinderGeometry(r, r * 1.08, len, 16, 7), P = g.attributes.position, s = R() * 9; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), k = 1 + .07 * Math.sin(a * 3 + P.getY(i) * 2 + s) + .045 * Math.sin(a * 7 + s * 2) + .04 * Math.sin(P.getY(i) * 6 + s); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } g.computeVertexNormals(); g.rotateZ(Math.PI / 2 + rz).rotateY(ry).translate(x, y, z); return g; }

  /* ---------- the fire: flames drawn by a small program, tongues that rise, split and go out ---------- */
  function fire(g, x, y, z, day) { // by day the flames cover what is behind them, or they would vanish against snow
    const t = { value: 0 }, flame = (w, h, seed, k) => new T.Mesh(new T.PlaneGeometry(w, h).translate(0, h / 2, 0), new T.ShaderMaterial({
      uniforms: { t, s: { value: seed }, k: { value: k } }, transparent: true, depthWrite: false, blending: day ? T.NormalBlending : T.AdditiveBlending, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 v; uniform float t, s, k; float h(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
        float fb(vec2 p) { return n(p) * .55 + n(p * 2.1 + 7.) * .29 + n(p * 4.3 + 3.) * .16; }
        void main() { float x = v.x * 2. - 1., y = v.y; x += (fb(vec2(x * 1.4 + s, y * 1.7 - t * 1.5)) - .5) * .75 * y;
          float top = (1. - x * x) * (.3 + .75 * n(vec2(x * 3.1 + s * 3., t * 1.1 + s))), lick = fb(vec2(x * 4.2 + s, y * 2.6 - t * 2.7)), f = top - y + (lick - .5) * .62 * smoothstep(0., .25, y);
          float a = smoothstep(0., .2, f) * smoothstep(1., .72, abs(x)) * smoothstep(0., .05, y); vec3 c = mix(vec3(1., .16, .015), vec3(1., .5, .07), smoothstep(.04, .3, f)); c = mix(c, vec3(1., .82, .38), smoothstep(.26, .62, f));
          gl_FragColor = vec4(c * k, a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` })), f = pivot(g, x, y, z); f.t = t;
    at(flame(2.5, 2.3, 1.3, 1.25), 0, 0, -.16, f); at(flame(1.9, 1.75, 5.1, 1.1), .12, 0, .1, f); at(flame(1.5, 1.1, 8.7, .9), -.2, -.02, .3, f); f.add(f.glow = at(halo('#ff8a34', 5.4, .2), 0, .7, .5));
    const E = [], r = rng(5); for (let i = 0; i < 46; i++) E.push([(r() - .5) * 2, -.1 + r() * .1, (r() - .5) * .62, r() * 6, .035 + r() * .055, pick(['#ff6a1c', '#ff8a2c', '#d8380c', '#8a1e08'])]); const em = new T.MeshBasicMaterial({ color: new T.Color(1.9, 1.9, 1.9) }); f.embers = em; f.add(many(new T.IcosahedronGeometry(1, 0), em, E)); return f;
  }
  const BRICK = lazy(() => paint(512, 512, (c, w, h) => { const r = rng(4); c.fillStyle = '#241a16'; c.fillRect(0, 0, w, h); for (let j = 0; j < 12; j++) for (let i = -1; i < 7; i++) { const x = (i + (j % 2) / 2) * w / 6, y = j * h / 12, v = .6 + r() * .5; c.fillStyle = `rgb(${96 * v | 0},${52 * v | 0},${38 * v | 0})`; c.fillRect(x + 3, y + 3, w / 6 - 6, h / 12 - 6); } const g = c.createRadialGradient(w / 2, h * .8, 30, w / 2, h * .7, w * .62); g.addColorStop(0, 'rgba(255,120,40,.30)'); g.addColorStop(.45, 'rgba(20,10,6,.5)'); g.addColorStop(1, 'rgba(6,4,4,.9)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }));

  /* ---------- the hearth: field stone to the ceiling, an arch over the fire, a hewn beam for a mantel. The wall behind it is at z = -8.6 ---------- */
  function hearth(B, g) {
    const HW = 1.5, SP = 1.85, RY = .85, face = -7.62, ring = (k, a) => [Math.cos(a) * (HW + k), SP + Math.sin(a) * (RY + k)]; let id = 1;
    const mass = new T.Shape([[-3.05, 0], [3.05, 0], [3.05, 4], [-3.05, 4]].map(p => new T.Vector2(...p))), hole = new T.Path(); hole.moveTo(-HW, .05); hole.lineTo(-HW, SP); for (let i = 1; i < 20; i++) hole.lineTo(...ring(0, Math.PI - i / 20 * Math.PI)); hole.lineTo(HW, SP); hole.lineTo(HW, .05); mass.holes.push(hole); const body = new T.ExtrudeGeometry(mass, { depth: .96, bevelEnabled: false }).translate(0, 0, face - .98);
    B.plaster.push([body, (x, y) => Math.abs(x) < HW + .02 && y < SP + RY + .03 ? '#2c211c' : '#6b635a'], [box(5.4, 6.6, .5, 0, 7.2, -8.3), '#6b635a']); at(new T.Mesh(new T.PlaneGeometry(3.1, 2.9), new T.MeshStandardMaterial({ map: BRICK(), roughness: 1, emissiveMap: BRICK(), emissive: '#ffffff', emissiveIntensity: .5 })), 0, 1.45, -8.57, g);
    const row = (a, b, y, h, z, d) => { const n = Math.max(1, Math.round((b - a) / .72)), cut = [a]; for (let i = 1; i < n; i++) cut.push(a + (b - a) * (i + (R() - .5) * .42) / n); cut.push(b); for (let i = 0; i < n; i++) { const w = cut[i + 1] - cut[i]; B.stone.push([stone(w - .035, h - .035 - R() * .03, d * (.94 + R() * .12), id++).translate((cut[i] + cut[i + 1]) / 2, y + h / 2, z), pick(STONES)]); } };
    for (let j = 0; j < 7; j++) { const h = .525, y = .26 + j * h, low = Math.max(0, y - SP), k = low / (RY + .5), hx = k < 1 ? (HW + .5) * Math.sqrt(1 - k * k) : 0; if (hx > .25) { row(-3.12, -hx, y, h, -7.98, .96); row(hx, 3.12, y, h, -7.98, .96); } else row(-3.12, 3.12, y, h, -7.98, .96); }
    for (const q of [-1, 1]) for (let i = 0; i < 3; i++) B.stone.push([stone(.52, .5, 1.02, id++).translate(q * (HW + .25), .5 + i * .52, -7.95), pick(STONES)]); for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * Math.PI, [x, y] = ring(.25, a); B.stone.push([stone(.56, i === 4 ? .5 : .46, i === 4 ? 1.16 : 1.04, id++).rotateZ(Math.atan2(Math.sin(a) / RY * 1.2, Math.cos(a) / HW)).translate(x, y, -7.95), i === 4 ? '#b3a893' : pick(STONES)]); }
    for (let j = 0; j < 11; j++) { const y = 4.42 + j * .56; if (y > 4.95 && y + .56 < 8.3) { row(-2.8, -2.1, y, .56, -8.2, .7); row(2.1, 2.8, y, .56, -8.2, .7); } else row(-2.8, 2.8, y, .56, -8.2, .7); }
    for (let i = 0; i < 4; i++) B.stone.push([stone(1.66 + (i % 2) * .1, .3, 1.5, id++).translate(-2.5 + i * 1.67, .11, -6.95), ['#77736e', '#8a847b', '#7d776f', '#918a7e'][i]]); B.stone.push([box(3.1, .1, 1, 0, .2, -8.1), '#3a332e']);
    { const m = new T.BoxGeometry(6.9, .46, 1.3, 26, 2, 3), P = m.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), y = P.getY(i); P.setXYZ(i, x + (Math.abs(x) > 3.4 ? Math.sin(y * 7 + z * 5) * .03 : 0), y + .022 * Math.sin(x * 2.1 + z * 2) - (z > .6 && Math.abs(y) > .2 ? Math.sign(y) * .05 : 0), z + (z > 0 ? .035 * Math.sin(x * 1.7) + .02 * Math.sin(x * 5.1 + y * 6) : 0)); } m.computeVertexNormals(); B.oakX.push([melt(m).translate(0, 4.16, -7.66), '#6e4528']); } for (const q of [-1, 1]) B.stone.push([stone(.5, .5, .7, id++).translate(q * 2.5, 3.72, -7.4), '#a1978a']);
    // logs on iron dogs
    for (const [r, l, x, y, z, a, b] of [[.19, 1.9, 0, .5, -8.15, .05, 0], [.17, 1.8, .05, .48, -7.78, -.07, .02], [.16, 1.6, -.08, .8, -7.98, .24, .1], [.12, 1.2, .3, 1, -8.05, -.4, -.28]]) B.oakX.push([log(r, l, x, y, z, a, b), (px, py, pz) => mix('#17100d', '#5b4130', clamp(Math.abs(px) * 1.2 - .45 + Math.sin(px * 19 + pz * 30) * .12, 0, 1))]);
    for (const q of [-1, 1]) B.metal.push([box(.07, .07, .85, q * .72, .32, -7.9), IRON], [cy(.035, .045, .62, q * .72, .55, -7.48), IRON], [bl(.075, q * .72, .9, -7.48), C.brass], [cy(.07, .09, .05, q * .72, .27, -7.48), IRON]);
    // on the mantel: candles, a few books that have been read, a clock
    for (const q of [-1, 1]) for (const [d, h] of [[2.95, .62], [2.62, .4], [2.3, .28]]) { B.metal.push([turn([[0, 0], [.14, 0], [.15, .03], [.06, .06], [.05, .12], [.09, .15], [.09, .18], [0, .18]], 20).translate(q * d, 4.39, -7.4), C.brass]); B.plain.push([cy(.055, .06, h, q * d, 4.55 + h / 2, -7.4), '#f6ecd6'], [cy(.006, .006, .05, q * d, 4.57 + h, -7.4), '#2a211c']); const f = at(new T.Mesh(new T.SphereGeometry(.032, 10, 8).scale(1, 2.3, 1), GLOW('#ffc35a')), q * d, 4.65 + h, -7.4, g); f.add(halo('#ffae52', .7, .3)); }
    for (const [x, w, h, c, a] of [[-1.5, .13, .52, '#5e1f2a', 0], [-1.35, .1, .46, '#2f3f36', 0], [-1.23, .12, .5, '#8a6a3a', 0], [-1.08, .1, .44, '#2c3a52', .0], [-.93, .11, .5, '#6b4630', -.16]]) B.plain.push([put(rounded(w, h, .36), x, 4.39 + h / 2, -7.5, 0, 0, a), c], [box(w + .004, .02, .37, x, 4.39 + h * .78, -7.5), a ? c : C.brass]);
    B.oakX.push([bx(.62, .5, .26, 1.25, 4.64, -7.5), WALNUT]); B.glaze.push([new T.CylinderGeometry(.17, .17, .02, 30).rotateX(Math.PI / 2).translate(1.25, 4.66, -7.36), '#f4ecda']); B.metal.push([new T.TorusGeometry(.175, .018, 8, 32).translate(1.25, 4.66, -7.355), C.brass], [box(.012, .12, .01, 1.25, 4.71, -7.34), IRON], [box(.09, .012, .01, 1.28, 4.66, -7.34), IRON]);
    // firewood on one side, irons on the other
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - (j > 2); i++) B.oakZ.push([log(.15, .85, 0, 0, 0, Math.PI / 2).translate(3.62 + i * .32 + (j % 2) * .1, .24 + j * .29, -7.85), (x, y, z) => z > -7.45 ? '#c49a68' : pick(['#4d3626', '#5c4331'])]); for (const x of [3.42, 4.9]) B.metal.push([cy(.03, .03, 1.5, x, .75, -7.6), IRON], [cy(.03, .03, 1.5, x, .75, -8.1), IRON]);
    B.metal.push([cy(.24, .27, .06, -3.7, .03, -7.7), IRON], [cy(.022, .022, 1.5, -3.7, .78, -7.7), IRON], [new T.TorusGeometry(.17, .018, 8, 24).rotateX(Math.PI / 2).translate(-3.7, 1.3, -7.7), IRON], [bl(.05, -3.7, 1.56, -7.7), C.brass]); for (let i = 0; i < 3; i++) { const a = i * 2.1 + .4, x = -3.7 + Math.sin(a) * .18, z = -7.7 + Math.cos(a) * .18; B.metal.push([cy(.014, .014, 1.15, x, .8, z), IRON], [bl(.03, x, 1.4, z), C.brass]); B.plain.push([i ? box(.2, .24, .03, x, .2, z) : cy(.03, .09, .3, x, .2, z), i ? IRON : '#8a6a3a']); }
    return fire(g, 0, .62, -7.95);
  }

  /* ---------- seats ---------- */
  function armchair(B, x, z, yaw, throwCol) {
    place(B, b => {
      const c = '#3c5246', d = '#33463c', P = b.hide; P.push([pad(1.8, .46, 1.56, { n: 7 }).translate(0, .5, 0), d], [pad(1.14, .34, 1.28, { puff: .07 }).translate(0, .83, .16), c]); const back = pad(1.42, 1.5, .46, { n: 5, puff: .05, tuft: [4, 4], seg: 18 }); P.push([back.rotateX(-.17).translate(0, 1.42, -.56), c]);
      for (let b1 = 0; b1 < 4; b1++) for (let a = 0; a < 4 - b1 % 2; a++) { const [u, v] = button(a, b1, [4, 4], 1.42, 1.5); P.push([bl(.03, 0, 0, 0, 1, 1, .6).translate(u, v, .2).rotateX(-.17).translate(0, 1.42, -.56), d]); }
      for (const q of [-1, 1]) { P.push([pad(.34, .72, 1.5, { n: 6 }).translate(q * .78, .78, .02), c], [new T.CapsuleGeometry(.215, 1.12, 6, 18).rotateX(Math.PI / 2).translate(q * .8, 1.12, .02), c], [pad(.2, 1.06, .66, { n: 4 }).rotateX(-.12).rotateY(q * .16).translate(q * .72, 1.72, -.4), c]); for (let i = 0; i < 9; i++) { const a = -.5 + i / 8 * 4.14; b.metal.push([bl(.02, q * .8 + Math.cos(a) * .17, 1.12 + Math.sin(a) * .17, .775), C.brass]); } for (const k of [-1, 1]) b.oakY.push([turn([[0, 0], [.045, 0], [.06, .08], [.05, .14], [.08, .24], [.08, .32], [0, .32]], 14).translate(q * .72, 0, k * .6), WALNUT]); }
      b.wool.push([pad(.66, .62, .2, { n: 3.4, puff: .07 }).rotateX(-.35).rotateY(.14).translate(.08, 1.2, -.14), throwCol]);
    }, x, 0, z, yaw);
  }
  function chair(B, x, z, yaw, col = '#3c5246') {
    place(B, b => {
      b.hide.push([pad(.94, .17, .9, { n: 6, puff: .035, seg: 6 }).translate(0, .62, 0), col], [pad(.84, .56, .13, { n: 5, puff: .03, seg: 6, bend: .07 }).rotateX(-.13).translate(0, 1.26, -.5), col]); b.oakX.push([bx(.84, .09, .8, 0, .51, 0), WALNUT], [pad(.9, .11, .07, { n: 6, seg: 6, bend: .07 }).rotateX(-.13).translate(0, 1.6, -.545), WALNUT]);
      for (const q of [-1, 1]) b.oakY.push([strand([[q * .41, 0, .42], [q * .385, .3, .37], [q * .37, .54, .34]], .028, .046, 5), WALNUT], [strand([[q * .41, 0, -.5], [q * .385, .4, -.39], [q * .38, .75, -.4], [q * .39, 1.2, -.48], [q * .395, 1.64, -.545]], .03, .034, 9), WALNUT], [cy(.02, .02, .8, q * .4, .24, -.04, Math.PI / 2), WALNUT]);
    }, x, 0, z, yaw);
  }

  /* ---------- small things ---------- */
  const mug = (B, x, y, z, col, yaw = 0) => place(B, b => { b.glaze.push([turn([[0, 0], [.1, 0], [.125, .03], [.13, .25], [.122, .262], [.112, .25], [.108, .19], [0, .19]], 22), (a, q, c) => q > .18 && Math.hypot(a, c) < .1 ? '#3a2114' : col], [new T.TorusGeometry(.07, .018, 8, 16, Math.PI * 1.1).rotateZ(-Math.PI * .55).scale(1, 1.1, 1).translate(.125, .135, 0), col]); }, x, y, z, yaw);
  const book = (B, x, y, z, yaw) => place(B, b => { b.hide.push([bx(.68, .022, .5, 0, .011, 0), C.maroon]); b.plain.push([bx(.31, .03, .46, -.165, .03, 0, 0, 0, .03), '#fbf6ea'], [bx(.31, .03, .46, .165, .03, 0, 0, 0, -.03), '#fbf6ea']); for (let i = 0; i < 6; i++) b.plain.push([box(.24 - (i * 7 % 3) * .05, .002, .012, -.165, .049, -.16 + i * .06), '#8a94a8'], ...(i < 3 ? [[box(.2 - i * .04, .002, .012, .165, .049, -.16 + i * .06), '#8a94a8']] : [])); }, x, y, z, yaw);
  const pen = (B, x, y, z, yaw) => place(B, b => { b.metal.push([cn(.018, .06, 0, -.21, 0, Math.PI), C.brass]); b.glaze.push([cy(.02, .02, .38, 0, 0, 0), '#1f2430']); }, x, y, z, yaw);
  function round(B, x, z) { // the round table: one thick top on a turned foot
    place(B, b => { b.oakX.push([turn([[0, 1.25], [1.58, 1.25], [1.6, 1.252], [1.73, 1.29], [1.775, 1.335], [1.745, 1.378], [1.68, 1.394], [1.665, 1.395], [0, 1.395]], 72), OAK]); b.oakY.push([turn([[0, .1], [.3, .12], [.34, .2], [.22, .3], [.17, .42], [.2, .6], [.29, .78], [.24, .94], [.2, 1], [.38, 1.14], [.62, 1.24], [0, 1.25]], 32), WALNUT]); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .6, s = Math.sin(a), c = Math.cos(a); b.oakX.push([strand([[s * .2, .34, c * .2], [s * .55, .26, c * .55], [s * .95, .06, c * .95]], .11, .055, 8), WALNUT]); } }, x, 0, z);
  }
  function long(B, x, z, w, d) { // the long table: planks, breadboard ends, trestles
    for (let i = 0; i < 4; i++) B.oakX.push([bx(w - .5, .15, d / 4 - .008, x, 1.35, z + (i - 1.5) * d / 4), pick([OAK, '#a07048', '#936239'])]); for (const q of [-1, 1]) { B.oakZ.push([bx(.26, .155, d + .02, x + q * (w / 2 - .12), 1.35, z), '#8a5a36'], [bx(.16, .1, d * .78, x + q * w * .36, .06, z), WALNUT], [bx(.16, .1, d * .7, x + q * w * .36, 1.23, z), WALNUT]); for (const k of [-1, 1]) B.oakY.push([bar(x + q * w * .36, .1, z + k * .62, x + q * w * .36, 1.2, z + k * .3, .07), WALNUT]); } B.oakX.push([bx(w * .72, .14, .09, x, .55, z), WALNUT]);
  }
  function plant(B, x, z) { // a rubber fig that somebody remembers to water
    place(B, b => {
      b.glaze.push([turn([[0, .04], [.34, .04], [.37, .07], [.47, .62], [.5, .8], [.53, .83], [.53, .9], [.46, .9], [.44, .8], [0, .8]], 36), (a, y, c) => y > .78 && Math.hypot(a, c) < .43 ? '#2a1d15' : '#6b2732'], [turn([[0, 0], [.48, 0], [.52, .05], [.44, .05], [0, .03]], 32), '#4e1a24']); const r = rng(12);
      for (let i = 0; i < 24; i++) { const a = i * 2.4, up = .95 + i * .105, out = .5 - i * .008 + r() * .12, s = Math.sin(a), c = Math.cos(a), L = .78 - i * .008, W1 = .34, g = new T.PlaneGeometry(1, 1, 4, 9), P = g.attributes.position; for (let k = 0; k < P.count; k++) { const u = P.getX(k) * 2, v = P.getY(k) + .5, wide = Math.sin(Math.PI * Math.min(1, v * .94 + .05)) ** .72 * (1 - v * .22); P.setXYZ(k, u * wide * W1 / 2, v * L * Math.cos(.35 + v * .9) + Math.abs(u) * wide * .05, v * L * Math.sin(.35 + v * .9)); } g.computeVertexNormals(); const lean = (23 - i) * .034; g.rotateX(lean * .9).rotateY(a).translate(s * out * .4, up + .1, c * out * .4); const col = pick(['#2f5a3a', '#376844', '#28502f']); b.leaf.push([g, col]); b.oakY.push([strand([[s * .03, up - .22, c * .03], [s * out * .22, up, c * out * .22], [s * out * .4, up + .11, c * out * .4]], .018, .012, 4), '#5a4a30']); }
      b.oakY.push([strand([[0, .8, 0], [.03, 1.8, .02], [-.02, 3.4, 0]], .05, .02, 8), '#5a4632']);
    }, x, 0, z);
  }
  function lamp(B, g, x, y, z, top, r = .62) { B.metal.push([turn([[.05, .5], [.07, .48], [.1, .4], [r * .55, .3], [r * .9, .08], [r, -.06], [r * .97, -.07], [r * .86, .06], [r * .5, .26], [.05, .36]], 36).translate(x, y, z), '#b98a3c'], [cy(.014, .014, top - y - .5, x, (top + y + .5) / 2, z), IRON], [cy(.06, .06, .12, x, y + .52, z), IRON]); at(new T.Mesh(new T.SphereGeometry(.15, 16, 12), GLOW('#ffdda6')), x, y + .02, z, g); at(halo('#ffcf8a', 2.3, .2), x, y - .05, z, g); }
  // soft shade where things meet the floor, all in one draw: [x, z, wide, deep, dark]
  function shade(g, list) { const m = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: SOFT, color: '#120a06', transparent: true, opacity: .62, depthWrite: false }), list.length), M = new T.Matrix4(); list.forEach(([x, z, w, d], i) => m.setMatrixAt(i, M.makeScale(w, 1, d).setPosition(x, .012, z))); m.frustumCulled = false; m.renderOrder = -1; g.add(m); }

  /* ---------- the rug: knotted wool with a border, and the mark in the middle ---------- */
  function rug(g, x, z, w, d) {
    const r = rng(8), N = 1280, map = paint(N, Math.round(N * d / w), (c, W, H) => {
      const field = '#64202b', dark = '#3b1219', gold = '#b98c48', cream = '#dccdb0', green = '#33483d'; c.fillStyle = dark; c.fillRect(0, 0, W, H); const band = (a, col) => { c.fillStyle = col; c.fillRect(a, a, W - a * 2, H - a * 2); }; band(16, gold); band(24, dark); band(34, green); band(104, gold); band(111, dark); band(122, field);
      const bloom = (x1, y1, s, a) => { c.save(); c.translate(x1, y1); c.rotate(a); for (let i = 0; i < 6; i++) { c.rotate(TAU / 6); c.fillStyle = i % 2 ? cream : '#b5525a'; c.beginPath(); c.ellipse(0, -s * .58, s * .24, s * .44, 0, 0, TAU); c.fill(); } c.fillStyle = gold; c.beginPath(); c.arc(0, 0, s * .22, 0, TAU); c.fill(); c.restore(); }, leaf = (x1, y1, a) => { c.save(); c.translate(x1, y1); c.rotate(a); c.fillStyle = '#7f9a78'; c.beginPath(); c.ellipse(0, 0, 17, 6, 0, 0, TAU); c.fill(); c.restore(); };
      const run = (x0, y0, x1, y1, n) => { c.strokeStyle = gold; c.lineWidth = 4; c.beginPath(); for (let i = 0; i <= n * 12; i++) { const t = i / n / 12, o = Math.sin(t * n * Math.PI) * 15, X2 = lerp(x0, x1, t) + (y0 === y1 ? 0 : o), Y2 = lerp(y0, y1, t) + (y0 === y1 ? o : 0); c[i ? 'lineTo' : 'moveTo'](X2, Y2); } c.stroke(); for (let i = 0; i < n; i++) { const t = (i + .5) / n, X2 = lerp(x0, x1, t), Y2 = lerp(y0, y1, t); bloom(X2, Y2, 25, i); } for (let i = 1; i < n; i++) leaf(lerp(x0, x1, i / n), lerp(y0, y1, i / n), .7); }; run(104, 69, W - 104, 69, 12); run(104, H - 69, W - 104, H - 69, 12); run(69, 104, 69, H - 104, 8); run(W - 69, 104, W - 69, H - 104, 8); for (const a of [69, W - 69]) for (const b of [69, H - 69]) bloom(a, b, 30, .5);
      const cx = W / 2, cyy = H / 2; for (const [k, col] of [[1, gold], [.975, dark], [.94, '#4b1620']]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 160; i++) { const a = i / 160 * TAU, q = 1 + .045 * Math.cos(a * 16); c.lineTo(cx + Math.cos(a) * W * .31 * k * q, cyy + Math.sin(a) * H * .345 * k * q); } c.fill(); }
      for (const a of [-1, 1]) for (const b of [-1, 1]) { bloom(cx + a * W * .345, cyy + b * H * .27, 34, .3); bloom(cx + a * W * .27, cyy + b * H * .345, 20, 0); bloom(cx + a * W * .385, cyy + b * H * .17, 20, .6); } KERNEL.lay(c, 'mark', cx - W * .15, cyy - H * .25, W * .3, H * .5);
      for (let y = 0; y < H; y += 4) { c.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,220,180'},${.02 + r() * .06})`; c.fillRect(0, y, W, 4); } for (let i = 0; i < 26000; i++) { const v = r() < .55 ? 0 : 255; c.fillStyle = `rgba(${v},${v * .9 | 0},${v * .75 | 0},.09)`; c.fillRect(r() * W, r() * H, 2, 5); }
    });
    const bump = paint(256, 256, (c, W) => { const q = rng(3); for (let y = 0; y < W; y += 4) for (let x1 = 0; x1 < W; x1 += 4) { const v = 90 + q() * 120 | 0; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x1, y, 4, 4); } }, true); bump.colorSpace = T.NoColorSpace; bump.repeat.set(7, 5); const m = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.2, roughness: 1, envMapIntensity: .7 })); map.anisotropy = 8; m.receiveShadow = true; at(m, x, .045, z, g);
    const side = solid([[box(w, .04, d, 0, .02, 0), '#3b1219']], false, MAT().wool); side.castShadow = false; at(side, x, 0, z, g); const F = []; for (let i = 0; i < 92; i++) for (const q of [-1, 1]) F.push([x + q * (w / 2 + .09), .016, z + (i / 91 - .5) * (d - .04), (r() - .5) * .5, .8 + r() * .4, pick(['#dccdb0', '#cdbb9a', '#e6dac0'])]); g.add(many(new T.BoxGeometry(.2, .016, .018), TOON, F));
  }
  return { MAT, basket, place, meshes, box, pad, turn, fire, hearth, armchair, chair, mug, book, pen, round, long, plant, lamp, shade, rug, OAK, WALNUT, IRON };
})();
