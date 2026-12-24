/* The Ghost Fleet, after the Dune ships in Ryan's pictures: a stone egg with a studded face, a beetle lander with its
   legs out, the vintage gunship (a ball with two ribbed arms and a long tail), and a carved moon for the heavy.
   Each is drawn facing +z and turned round at the end, so it flies nose first. fleet(name) returns a group. */
const fleet = (() => {
  const made = {}, hash = (...v) => { const s = Math.sin(v.reduce((a, q, i) => a + Math.round(q * 7) * (12.9898 + i * 65.31), 0)) * 43758.5453; return s - Math.floor(s); };
  const stone = (a, b, size = .5) => (x, y, z) => mix(a, b, hash(Math.floor(x / size), Math.floor(y / size), z > 0 ? 1 : 2));   // laid blocks, no two quite alike
  const tube = (pts, r, closed, n = 48) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V3(...p)), closed), n, r, 6, closed), knob = (r, x, y, z) => new T.SphereGeometry(r, 7, 5).translate(x, y, z);
  const mirror = right => [...right, ...right.slice().reverse().filter(p => p[0]).map(([x, y]) => [-x, y])];
  function inside(line, x, y) { let hit = false; for (let i = 0, j = line.length - 1; i < line.length; j = i++) { const [a, b] = line[i], [c, d] = line[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) hit = !hit; } return hit; }
  /* a shell with a hollow face: half(x, y) is the front of the shell, line is the edge of the hollow */
  function shell(wide, high, deep, shape, line, dent, coat, dark) {
    const g = new T.SphereGeometry(1, 52, 38), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const [x, y, z] = shape(P.getX(i), P.getY(i), P.getZ(i)), X = x * wide, Y = y * high; P.setXYZ(i, X, Y, z * deep - (z > 0 && inside(line, X, Y) ? dent : 0)); } g.computeVertexNormals(); return [g, (x, y, z) => z > -.2 && inside(line, x, y) ? dark : coat(x, y, z)];
  }

  const MAKE = {
    egg([main, trim]) {
      const taper = y => y > 0 ? 1 : 1 - .42 * y * y, W = 1.7, H = 2.9, D = 1.15, front = (x, y) => D * Math.sqrt(Math.max(.03, 1 - (y / H) ** 2 - (x / (W * taper(y / H))) ** 2)), face = mirror([[0, 1.6], [.75, 1.5], [1.1, 1], [.82, .35], [.5, 0], [.62, -.5], [.72, -1.1], [.5, -1.95], [0, -2.02]]);
      const P = [shell(W, H, D, (x, y, z) => [x * taper(y), y, z], face, .34, stone(main, trim, .42), '#1b1a1d'), [tube(face.map(([x, y]) => [x, y, front(x, y) + .03]), .1, true), main]];
      for (let y = -1.8; y < 1.5; y += .3) for (let x = -.9; x <= .9; x += .3) if (inside(face, x * 1.18, y + (y > 0 ? .12 : -.12)) && Math.abs(y - .15) > .2) P.push([knob(.1, x, y, front(x, y) - .2), '#b9b4a6']);
      P.push([bx(.9, .16, .3, 0, .12, front(0, .1) - .1, .1, 0, .22), '#d8d2c0'], [bl(.75, 0, 2.2, .62, 1, .62, .8), main], [new T.TorusGeometry(.42, .05, 6, 20).translate(0, 2.28, 1.2), trim], [bx(.36, .06, .06, 0, 2.38, 1.24), '#1b1a1d'], [bx(.06, .2, .06, -.1, 2.18, 1.24), '#1b1a1d'], [bx(.06, .2, .06, .1, 2.18, 1.24), '#1b1a1d'], [bl(.62, 0, -2.45, .3, 1.15, .6, .95), trim]);
      for (const q of [-1, 1]) P.push([bl(.4, q * 1.72, .75, .2, .9, .72, 1.1), main], [bx(.3, .07, .1, q * 1.74, .8, .62), '#1b1a1d'], [plate([[q * 1.62, -1.1, .55], [q * 1.05, -.5, 1.1], [q * 1.62, .3, .6], [q * 1.75, -.4, .1]], [[q * 1.72, -1.15, .6], [q * 1.1, -.5, 1.25], [q * 1.75, .3, .7], [q * 1.88, -.4, .1]]), trim]); return P;
    },
    beetle([main, trim]) {
      const W = 2.2, H = 2.2, D = 2, wide = y => .72 + .3 * smooth(-1, .35, y), front = (x, y) => D * Math.sqrt(Math.max(.03, 1 - (y / H) ** 2 - (x / (W * wide(y / H))) ** 2)), face = mirror([[0, 1.5], [.7, 1.4], [1.35, .85], [1.45, .2], [1.05, -.5], [.6, -1.05], [.55, -1.8], [0, -1.85]]);
      const P = [shell(W, H, D, (x, y, z) => { const k = 1 + .05 * Math.abs(Math.cos(Math.atan2(x, y) * 6)); return [x * wide(y) * k, y * k, z]; }, face, .95, stone(main, trim, .6), '#17151a'), [tube(face.map(([x, y]) => [x, y, front(x, y) + .02]), .14, true), main], [cy(.2, .3, 3.2, 0, -.2, .85), '#3a3634'], [bx(1.3, .34, .5, 0, .35, 1.05), '#5c5650'], [bx(.6, .5, .5, 0, .35, 1.25), '#8a8278'], [bx(.34, .9, .3, 0, 1, 1), '#5c5650'], [bx(1.1, .9, 1.4, 0, -2.2, .2), '#2b2829'], [bx(.2, .2, .1, 0, .35, 1.52), '#ff8a3c']];
      for (const q of [-1, 1]) { P.push([tube([[q * .95, 1, .9], [q * 1.12, .3, 1.35], [q * .62, -.5, 1.55], [q * .42, -1.7, 1.3]], .15, false, 20), '#8a8278'], [bar(q * .1, .5, 1.3, q * .5, 1.25, 1.1, .04), '#b9b4a6'], [bx(.8, .55, .9, q * .85, -2.6, .5), '#5c5650']);
        for (const z of [1, -1]) P.push([bar(q * .7, -1.7, z * .5, q * 1.9, -1.35, z * 1, .2, .16), '#2b2829'], [plate([[q * 1.6, -1.1, z * .8], [q * 2.2, -1.35, z * .8], [q * 2.2, -1.35, z * 1.3], [q * 1.6, -1.1, z * 1.3]], [[q * 2.55, -3, z * 1.05], [q * 2.95, -2.95, z * 1.05], [q * 2.95, -2.95, z * 1.4], [q * 2.55, -3, z * 1.4]]), trim]); } return P;
    },
    gunship([main, trim]) { // the vintage one
      const coat = stone(main, trim, .8), dark = '#26282d', P = [[new T.SphereGeometry(2, 30, 20), coat], [cy(1.22, 1.3, .3, 0, 1.78, 0), trim], [new T.SphereGeometry(1.02, 18, 10, 0, TAU, 0, Math.PI / 2).translate(0, 1.9, 0), main], [new T.TorusGeometry(1.24, .07, 6, 30).rotateX(Math.PI / 2).translate(0, 1.92, 0), dark], [cy(.8, .72, .5, 0, -2, 0), trim], [cy(1, 1, .14, 0, -2.3, 0), main]];
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; P.push([tube([[Math.sin(a) * 1.08, 1.95, Math.cos(a) * 1.08], [Math.sin(a) * .92, 2.5, Math.cos(a) * .92], [Math.sin(a) * .3, 2.98, Math.cos(a) * .3]], .11, false, 8), trim]); } for (const y of [-1.1, -.55, 0, .55, 1.1]) P.push([new T.TorusGeometry(Math.sqrt(4 - y * y) + .01, .035, 5, 40).rotateX(Math.PI / 2).translate(0, y, 0), dark]);
      for (const q of [-1, 1]) { P.push([new T.CylinderGeometry(.92, .92, 2.9, 20).rotateZ(Math.PI / 2).translate(q * 2.9, 0, .1), coat], [new T.SphereGeometry(.92, 20, 12).translate(q * 4.35, 0, .1), main], [new T.TorusGeometry(.93, .06, 6, 26).rotateY(Math.PI / 2).translate(q * 4.35, 0, .1), dark]);
        for (let i = 0; i < 4; i++) { const x = q * (2.15 + i * .55); P.push([new T.TorusGeometry(.93, .1, 6, 18, Math.PI * .9).rotateY(Math.PI / 2).rotateX(-.35).translate(x, 0, .1), dark], [new T.TorusGeometry(.96, .035, 5, 24).rotateY(Math.PI / 2).translate(x + q * .17, 0, .1), trim]); }
        P.push([bar(q * 3.2, .85, .1, q * 3.35, 1.75, .15, .05, .02), dark], [bar(q * 4.3, .85, .2, q * 4.55, 1.55, .35, .05, .02), dark], [bar(q * 5.1, 0, .3, q * 5.75, -.05, .5, .05, .02), dark], [bar(q * 3.6, -.8, .4, q * 3.6, -1.35, .5, .04, .02), dark], [bar(q * 2.7, -.35, .8, q * 2.7, -.35, 2.1, .13, .1), dark], [cy(.2, .2, .3, q * 2.7, -.35, 2.1, Math.PI / 2), trim], [cy(.62, .62, .16, q * 1.35, .5, -4.9), main], [cy(.5, .5, .14, q * 1.05, .5, -7.2), main], [bar(q * 1.35, .5, -4.9, q * 1.35, 1.1, -4.9, .04, .02), dark]); }
      P.push([plate([[-1.25, -.7, -1.2], [1.25, -.7, -1.2], [.7, -.35, -7.6], [-.7, -.35, -7.6]], [[-1.05, .8, -1.2], [1.05, .8, -1.2], [.55, .62, -7.6], [-.55, .62, -7.6]]), coat], [bx(.9, .16, 2, 0, .82, -4.4, .02), dark], [bar(0, .8, -5.4, 0, 2.1, -5.5, .06, .03), dark], [bar(-.45, 1.7, -5.45, .45, 1.7, -5.45, .03), dark]); for (let i = 0; i < 16; i++) P.push([bx(.16, .18, .16, (i % 4 - 1.5) * .22, .95, -5.1 + (i >> 2) * .42), i % 3 ? '#8f959d' : '#c6cace']); P.push([bx(.7, .1, .05, 0, .55, 1.96, -.28), '#ff8a3c']); return P;
    },
    moon([main, trim]) {
      const LOBES = [[0, 0, 0, 6.6], [-5.6, 1.6, 0, 4.7], [5.8, 1.3, .4, 4.5], [.8, 4.2, -.4, 4], [-1.4, -3.4, .8, 4.4], [-7, .6, -1, 3.2], [3.4, -1.2, 3, 4]], HOLES = [[-.62, .1, .78, .3], [.86, .12, .55, .22], [-.02, -.3, .95, .2]].map(([x, y, z, r]) => ({ v: V3(x, y, z).normalize(), r })), v = V3();
      const away = (x, y, z) => { let r = 0; for (const [a, b, c, R] of LOBES) { const d = x * a + y * b + z * c, q = d * d - (a * a + b * b + c * c) + R * R; if (q > 0) r = Math.max(r, d + Math.sqrt(q)); } r *= 1 + .02 * Math.sin(x * 19 + y * 13) * Math.sin(z * 17 - y * 11); for (const h of HOLES) { const a = Math.acos(clamp(x * h.v.x + y * h.v.y + z * h.v.z, -1, 1)) / h.r; r *= 1 - .42 * (1 - smooth(.62, .92, a)) + .05 * smooth(.8, 1.05, a) * (1 - smooth(1.05, 1.4, a)); } return r; };
      const g = new T.IcosahedronGeometry(1, 26), P0 = g.attributes.position, N0 = g.attributes.normal, e = .012, a = V3(), b = V3(), c = V3(), t = V3(), u = V3(), pt = (o, w) => { w.normalize(); return o.copy(w).multiplyScalar(away(w.x, w.y, w.z)); };
      for (let i = 0; i < P0.count; i++) { v.set(P0.getX(i), P0.getY(i), P0.getZ(i)).normalize(); t.set(-v.z, 0, v.x); if (t.lengthSq() < 1e-4) t.set(1, 0, 0); t.normalize(); u.crossVectors(v, t); pt(a, c.copy(v)); pt(b, c.copy(v).addScaledVector(t, e)); const s = b.clone().sub(a); pt(b, c.copy(v).addScaledVector(u, e)); b.sub(a); s.cross(b).normalize(); if (s.dot(v) < 0) s.negate(); P0.setXYZ(i, a.x, a.y, a.z); N0.setXYZ(i, s.x, s.y, s.z); }
      const P = [[g, (x, y, z) => { v.set(x, y, z).normalize(); let hole = 9; for (const h of HOLES) hole = Math.min(hole, v.angleTo(h.v) / h.r); if (hole < .55) return '#3a1626'; if (hole < .84) return '#241f22'; const cut = Math.abs(Math.sin(x * .9 + Math.sin(y * 1.1) * 1.4)) < .1 || Math.abs(Math.sin(y * 1.05 + Math.sin(z * .8 + x * .5) * 1.2)) < .1; return cut ? mix(trim, '#241f22', .45) : mix(main, trim, hash(Math.floor(x), Math.floor(y), Math.floor(z))); }]];
      for (let i = 0; i < 64; i++) { const y = 1 - (i + .5) / 32, r = Math.sqrt(1 - y * y), k = i * 2.39996; v.set(Math.cos(k) * r, y, Math.sin(k) * r); if (HOLES.some(h => v.angleTo(h.v) < h.r)) continue; const d = away(v.x, v.y, v.z), l = d + .7 + hash(i, 3) * .9; P.push([bar(v.x * d * .97, v.y * d * .97, v.z * d * .97, v.x * l, v.y * l, v.z * l, .1, .02), '#3a3432']); } MAKE.guns = HOLES.map(h => { const d = away(h.v.x, h.v.y, h.v.z); return [-h.v.x * d, h.v.y * d, -h.v.z * d]; }); return P;
    }
  };
  const PAINTS = { egg: [['#d9d2bd', '#b3aa92'], ['#c4b08c', '#96805f']], beetle: [['#9a8566', '#6b5a46'], ['#7f7a74', '#54504e']], gunship: [['#a4abb3', '#7c838c']], moon: [['#a39d95', '#7d766e']] };

  const shape = (name, i) => made[name + i] ||= join(MAKE[name](PAINTS[name][i])).rotateY(Math.PI);
  function build(name, size) {
    const geo = shape(name, Math.random() * PAINTS[name].length | 0), g = new T.Group(), m = new T.Mesh(geo, TOON); m.castShadow = true; m.add(new T.Mesh(geo, OUT)); g.add(m); g.skin = m; g.scale.setScalar(size);
    g.guns = name === 'moon' ? MAKE.guns : name === 'gunship' ? [[-2.7, -.35, -2.2], [2.7, -.35, -2.2]] : [[0, 0, 0]]; g.lights = name === 'moon' ? g.guns.map(p => at(halo('#ff4f9a', 5, .5), ...p, g)) : []; return g;
  }
  build.ready = () => { for (const n in PAINTS) PAINTS[n].forEach((p, i) => shape(n, i)); };   // drawn before launch, so nothing stutters in the air
  return build;
})();
