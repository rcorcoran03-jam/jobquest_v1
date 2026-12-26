/* The air of Dune, after the picture Ryan sent: everything backlit through warm dust, range behind range fading out,
   a low stone city on the plain with stepped halls over it, and ornithopters with long thin blades.
   The desert walk, the speeder race, the worm ride and the landing all take their light and sky from here. */
const DUNE = (() => {
  const HAZE = '#c9b392', DAY = { fog: HAZE, near: 45, far: 175, sky: '#f6e6d0', ground: '#5d4a3c', fill: .85, sun: '#ffe6c6', power: 3.6, dim: .66, rim: .6, dir: [-9, 10, -13] };
  const LATE = { fog: '#b9715a', near: 45, far: 200, sky: '#ffc9a0', ground: '#5d3a34', fill: 1.1, sun: '#ffa868', power: 3.2, dim: .76, rim: .55, dir: [-9, 6, -13] };

  /* ---------- the sky, with the far country painted into it: it never gets closer, like real distance ---------- */
  function range(r, low, high, seed, top, foot, from = 0, to = TAU) {
    const n = 150, pos = [], col = [], idx = [], a1 = new T.Color(top), b1 = new T.Color(foot), R = rng(seed), p = [R() * 9, R() * 9, R() * 9, R() * 9];
    for (let i = 0; i <= n; i++) { const a = lerp(from, to, i / n), w = a * 3, h = low + (high - low) * clamp(.5 + .3 * Math.sin(w + p[0]) + .2 * Math.sin(w * 2 + p[1]) + .1 * Math.sin(w * 5 + p[2]) + .05 * Math.sin(w * 13 + p[3]), 0, 1); for (const [y, c] of [[-70, b1], [h * .25, b1], [h, a1]]) { pos.push(Math.sin(a) * r, y, -Math.cos(a) * r); col.push(c.r, c.g, c.b); } if (i) for (const q of [0, 1]) { const o = i * 3 + q; idx.push(o - 3, o, o - 2, o, o + 1, o - 2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); const m = new T.Mesh(g, FAR); return m;
  }
  const FAR = new T.MeshBasicMaterial({ vertexColors: true, fog: false, depthWrite: false, side: T.DoubleSide });
  function silhouette(blocks, top, foot) { // the great halls, far off: flat shapes, darker at the top where the dust thins
    const P = blocks.map(([x, w, h, k = .82]) => { const s = new T.Shape(); s.moveTo(x - w / 2, -40); s.lineTo(x - w / 2 * k, h); s.lineTo(x + w / 2 * k, h); s.lineTo(x + w / 2, -40); return new T.ShapeGeometry(s); }), g = join(P.map(q => [q, foot])), y = g.attributes.position, C = g.attributes.color, c = new T.Color(); for (let i = 0; i < y.count; i++) { c.set(mix(foot, top, .15 + y.getY(i) / 60)); C.setXYZ(i, c.r, c.g, c.b); } return new T.Mesh(g, FAR);
  }
  function heavens(late) {
    const d = late ? sky([[0, '#3a2a4a'], [.25, '#7d4a5c'], [.4, '#d98a62'], [.48, '#ffc98c'], [.52, LATE.fog], [1, LATE.fog]], { stars: 120, orbs: [[-.6, .16, 15, '#fff0cc', 11]] }) : sky([[0, '#746a5a'], [.22, '#9c8c72'], [.38, '#cbb693'], [.47, '#ecdab8'], [.52, HAZE], [1, HAZE]], { orbs: [[-.5, .23, 12, '#fffaf0', 20], [.75, .5, 13, '#efdcb8', 1.2, '#dcc49a']] });
    const c = late ? ['#c98868', '#a4665a', '#7e4c50'] : ['#b9a37f', '#a38b68', '#816a4e'], foot = late ? '#d29a74' : '#d3be9a', put = (m, k) => { m.renderOrder = -2 + k * .1; d.add(m); return m; };
    put(range(385, 26, 92, 3, c[0], foot), 1); put(range(375, 10, 62, 8, c[1], foot), 2); const halls = put(silhouette([[-58, 26, 40], [-34, 20, 47], [0, 62, 34, .9], [0, 40, 46, .92], [34, 20, 50], [58, 24, 41], [-92, 34, 20, .7], [96, 40, 23, .7]], c[2], foot), 3); halls.position.set(Math.sin(.34) * 360, 0, -Math.cos(.34) * 360); halls.lookAt(0, 0, 0); put(range(352, -4, 26, 14, c[2], foot), 4);
    const sun = V3(...(late ? LATE : DAY).dir).normalize().multiplyScalar(340); for (let i = 0; i < 5; i++) { const s = new T.Mesh(new T.PlaneGeometry(26 + i * 9, 420).translate(0, -200, 0), WOOD.shaft(late ? '#ffb070' : '#fff0cc', .1)); s.position.copy(sun); s.rotation.set(0, .6, (i - 1.6) * .3); s.renderOrder = -1; d.add(s); }
    return d;
  }
  const air = (late, o = {}) => ({ ...(late ? LATE : DAY), dome: heavens(late), ...o });

  /* ---------- the city: a few kinds of house, laid out on streets ---------- */
  const W = ['#b79a74', '#a78a66', '#c3a982', '#98795a'], DARK = '#3d2f26', box = (w, h, d, ...p) => put(new T.BoxGeometry(w, h, d), ...p), slits = (w, h, out, n, turn) => Array.from({ length: n }, (_, i) => [put(new T.PlaneGeometry(w / n * .3, h * .3).translate((i + .5) * w / n - w / 2, h * .6, out + .01), 0, 0, 0, 0, turn), DARK]);
  const house = (w, d, h, c, more = []) => join([[box(w, h, d, 0, h / 2, 0), c], [box(w * .8, .12, d * .8, 0, h + .02, 0), mix(c, DARK, .35)], ...slits(w, h, d / 2, 4, 0), ...slits(w, h, d / 2, 4, Math.PI), ...slits(d, h, w / 2, 3, Math.PI / 2), ...slits(d, h, w / 2, 3, -Math.PI / 2), ...more]);
  let homes; const kinds = () => homes ||= [
    house(1.5, 1.2, .55, W[0], [[box(.5, .3, .5, .35, .7, .2), W[2]]]), house(1.1, 1.6, .8, W[1], [[box(.7, .35, .6, -.1, .95, -.3), W[0]], [box(.12, .5, .12, .35, 1, .5), W[3]]]), house(1.7, 1.7, .42, W[2], [[box(.9, .42, .9, -.2, .6, .1), W[1]], [box(.4, .3, .4, -.2, .95, .1), W[0]]]),
    house(.8, .8, 1.5, W[3], [[box(.94, .1, .94, 0, 1.5, 0), W[2]]]), join([0, 1, 2, 3].map(i => [plate2(2.2 - i * .5, 1.95 - i * .5, i * .36, .36), W[i % 3]]))];
  function plate2(a, b, y, h) { return new T.CylinderGeometry(b * .707, a * .707, h, 4).rotateY(Math.PI / 4).translate(0, y + h / 2, 0); }
  const hall = lazy(() => { const P = []; for (let i = 0; i < 6; i++) P.push([plate2(10 - i * 1.25, 9.4 - i * 1.25, i * 1.1, 1.12), W[i % 2 ? 0 : 3]]); for (const q of [-1, 1]) { P.push([plate2(2.2, 1.5, 0, 9.5).translate(q * 5.2, 0, 1.5), W[1]], [plate2(2, 1.4, 0, 8).translate(q * 3.6, 0, -4), W[3]], [bx(.24, 5, .1, q * 5.2, 4.6, 2.5), DARK]); } P.push([bx(1.6, 3.6, .3, 0, 1.8, 4.9), DARK], [bx(3, .16, 6, 0, .1, 7), W[2]]); for (let i = 0; i < 7; i++) P.push([bx(.22, 1, .1, -2.4 + i * .8, 5, 2.95), DARK]); return join(P); });
  /* fills an area with streets, wherever free(x, z) says there is room. Returns how many houses it built. */
  function city(scene, x0, x1, z0, z1, y, free, seed = 5, most = 1500) {
    const R = rng(seed), G1 = 13.5, lists = kinds().map(() => []); let n = 0; const cells = []; for (let x = x0; x < x1; x += G1) for (let z = z0; z < z1; z += G1) cells.push([x, z, R()]); cells.sort((a, b) => a[2] - b[2]);
    for (const [x, z] of cells) { if (n >= most) break; const thick = .55 + .5 * Math.sin(x / 71 + 1) * Math.sin(z / 93); if (R() > thick || !free(x, z)) continue; const k = R() < .06 ? 4 : R() < .1 ? 3 : R() * 3 | 0, s = k === 4 ? 12 + R() * 8 : 7 + R() * 3.4; lists[k].push([x + (R() - .5) * 3, y, z + (R() - .5) * 3, (R() * 4 | 0) * Math.PI / 2, s, null, s * (.8 + R() * .8)]); n++; }
    // one mesh per kind and district, so whole districts behind the camera are skipped
    lists.forEach((l, i) => { const D = {}; for (const q of l) (D[`${Math.floor(q[0] / 260)},${Math.floor(q[2] / 260)}`] ||= []).push(q); for (const k in D) { const m = many(kinds()[i], TOON, D[k]); m.frustumCulled = true; scene.add(m); } }); return n;
  }
  const halls = (scene, list) => scene.add(many(hall(), TOON, list));

  /* ---------- the ornithopter: a dark beetle of a body and four long blades a side, beating too fast to see ---------- */
  function flyer() {
    const g = new T.Group(), b = '#6d5a45', d = '#2c2520', l = '#94795a', P = [[bl(1, 0, 0, .5, .82, .72, 1.7), b], [bl(.8, 0, .28, -.5, .95, .7, 1.5), l], [cn(.62, 3.4, 0, .1, -3, -Math.PI / 2), b], [bx(.1, .6, .9, 0, .5, -4.1, -.3), d], [bx(1.5, .07, .5, 0, .2, -4.2), d], [bl(.5, 0, -.45, .9, .9, .5, 1.7), d]];
    for (const q of [-1, 1]) P.push([bl(.42, q * .92, .3, -.1, 1, .8, 2.1), d], [cy(.2, .28, .9, q * .72, -.2, -1.3, Math.PI / 2), l], [bar(q * .5, -.5, .6, q * .8, -1.15, .75, .08), d], [bar(q * .5, -.5, -.7, q * .8, -1.15, -.8, .08), d], [bx(.18, .1, 2.2, q * .8, -1.2, 0), d]);
    g.add(solid(P, false)); at(new T.Mesh(new T.SphereGeometry(.62, 18, 12), GLASS), 0, .12, 1.65, g); g.blades = []; const fan = [], geo = join([[plate([[.3, -.02, -.16], [7.4, -.02, -.05], [7.4, -.02, .07], [.3, -.02, .16]], [[.3, .04, -.16], [7.4, .02, -.05], [7.4, .02, .07], [.3, .04, .16]]), '#4a3b2e']]);
    for (const q of [-1, 1]) for (let i = 0; i < 4; i++) { const root = pivot(g, q * .85, .42, .55 - i * .42), sweep = [.42, .16, -.2, -.5][i]; root.rotation.y = q < 0 ? Math.PI + sweep : -sweep; const m = new T.Mesh(geo, TOON); m.castShadow = i === 0; root.add(m); g.blades.push({ m: root, i, y: root.rotation.y }); fan.push([blur().clone().rotateY(root.rotation.y).translate(q * .85, .45, .55 - i * .42), '#ffffff']); }
    g.add(new T.Mesh(join(fan), VEIL));
    return g;
  }
  const blur = lazy(() => new T.CircleGeometry(7.3, 10, -.1, .2).rotateX(Math.PI / 2.4)), VEIL = new T.MeshBasicMaterial({ color: '#fff0d0', transparent: true, opacity: .13, side: T.DoubleSide, depthWrite: false });
  function beat(g, t) { for (const b of g.blades) { const s = Math.sin(t * 46 + b.i * 1.7) * .15 + .07; b.m.rotation.set(0, b.y, s, 'YXZ'); } }

  /* ---------- sand on the wind: broad faint sheets that slide past the camera ---------- */
  function wind(scene, n = 12, col = '#f3dfb8') {
    const S1 = Array.from({ length: n }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: SOFT, color: col, transparent: true, opacity: .1, depthWrite: false })); s.scale.set(26 + i % 4 * 9, 5 + i % 3 * 2, 1); s.o = [(i / n - .5) * 90, 1 + i % 4 * 1.6, -14 - (i * 37 % 70)]; scene.add(s); return s; });
    return (dt, x, y, z, yaw = Math.PI, k = 1) => { const fx = Math.sin(yaw), fz = Math.cos(yaw); for (const s of S1) { s.o[0] += dt * (9 + s.o[1]); if (s.o[0] > 48) s.o[0] -= 96; const a = s.o[0], d = -s.o[2]; s.position.set(x + fx * d - fz * a, y + s.o[1] - 1, z + fz * d + fx * a); s.material.opacity = Math.min(.7, .13 * k) * (1 - Math.abs(a) / 48); s.visible = k > .01; } };
  }
  return { HAZE, air, city, halls, flyer, beat, wind };
})();
