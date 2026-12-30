/* The high country around the summit: one landscape from the snow underfoot to a jagged range on the skyline.
   Built in another chat from three photos Ryan sent (Dec 30 2026), brought in here with the south side kept clear for the camera.
   After those photos: ridge and scattered spruce from the air, a gully through the trees, a wind-scoured top. */
const ALPS = (() => {
  const SUN = [-13, 7.2, 3.4], RIDGE = [.3, -.954], GULLY = [.62, .785], EDGE = 30;
  const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * u * (u * (u * 6 - 15) + 10), b = v * v * v * (v * (v * 6 - 15) + 10); return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
  const fbm = (x, y, n) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * noise(x, y); const t = x * 1.62 + y * 1.18; y = y * 1.62 - x * 1.18 + 7.3; x = t; a *= .5; } return s; };
  // sharp crests with spurs running off them: each finer layer only bites where the last one stood high
  const crags = (x, y, n) => { let s = 0, a = .55, w = 1; for (let i = 0; i < n; i++) { let r = 1 - Math.sqrt((noise(x, y) * 2 - 1) ** 2 + .0012); r = r * (.35 + .65 * r); s += a * r * w; w = clamp(r * 1.35, 0, 1); const t = x * 1.7 + y * 1.1; y = y * 1.7 - x * 1.1 + 3.7; x = t; a *= .44; } return s; };

  /* how far the country beyond the play area sits above or below the summit */
  function drop(x, z) {
    const d = Math.hypot(x, z); if (d < EDGE - 2) return 0;
    let y = -smooth(EDGE - 2, 92, d) * 30 - smooth(80, 200, d) * 44;
    const q = x * RIDGE[0] + z * RIDGE[1], p = x * RIDGE[1] - z * RIDGE[0], bend = p + Math.sin(q * .035) * 12;              // the ridge that walks away north
    y += Math.exp(-((bend / (17 + q * .1)) ** 2)) * smooth(18, 60, q) * (1 - smooth(150, 215, q)) * (-y - 9 + 11 * Math.exp(-(((q - 112) / 24) ** 2)) + 2.5 * Math.sin(q * .09) + (crags(x * .03 + 8, z * .03, 4) - .4) * 13 * smooth(50, 85, q));
    const g = x * GULLY[0] + z * GULLY[1], o = x * GULLY[1] - z * GULLY[0] + Math.sin(g * .06) * 5;                          // the gully up from the trees
    if (g > 0) y -= Math.exp(-((o / 9.5) ** 2)) * smooth(29, 52, g) * (1 - smooth(110, 160, g)) * 15;
    y += (fbm(x * .017 + 4, z * .017 + 9, 4) - .47) * 34 * smooth(40, 130, d);                                              // rounded bowls
    const far = smooth(205, 345, d); if (far > 0) y += far * (crags(x * .0078 + 2.3 + fbm(x * .012, z * .012, 2) * .5, z * .0078 + 5.1, 6) * 158 - 30) * (1 - smooth(400, 470, d) * .35);        // the range
    return y;
  }
  const treed = (x, z) => fbm(x * .021 + 31, z * .021 + 12, 3);

  /* snow and rock are settled per pixel: snow holds on a slope until it is too steep, then stone shows through */
  const SNOW = new T.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: 0 });
  SNOW.onBeforeCompile = s => {
    s.uniforms.uGrain = LIGHTS.grain;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float bare; varying float vBare; varying vec3 vW, vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vWn = normal; vBare = bare;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBare; varying vec3 vW, vWn; uniform sampler2D uGrain; float gH;').replace('#include <color_fragment>', `#include <color_fragment>
      { float away = length(vW.xz), nearby = 1. - smoothstep(34., 90., away);
        vec2 w = mat2(.86, -.5, .5, .86) * vW.xz; float bendy = texture2D(uGrain, w * .021).r;
        float rip = texture2D(uGrain, vec2(w.x * .05, w.y * .24 + bendy * .5)).r, fine = texture2D(uGrain, vW.xz * .31).r;
        float swath = 1. - smoothstep(2.4, 3.1, abs(vW.x - 3. - 4.5 * sin(vW.z * .11)));
        float comb = sin((vW.x - 4.5 * sin(vW.z * .11)) * 17.) * swath * (1. - smoothstep(14., 30., length(vViewPosition)));
        float scour = smoothstep(.46, .62, bendy) * (1. - swath);
        gH = ((rip - .5) * (.25 + .95 * scour) + (fine - .5) * .22) * nearby + comb * .035;
        diffuseColor.rgb *= 1. + (rip - .5) * .24 * scour * nearby + (fine - .5) * .1 * nearby + comb * .022;
        float big = texture2D(uGrain, vW.xz * .019 + vW.y * .011).r, mid = texture2D(uGrain, vec2(vW.x + vW.z, vW.y * 1.7) * .043).r;
        float steep = 1. - normalize(vWn).y, stone = smoothstep(.0, .07, steep - .27 + (big - .5) * .5 + (mid - .5) * .42 + vBare) * smoothstep(30., 44., away);
        vec3 rock = mix(vec3(.13, .135, .18), vec3(.34, .31, .33), smoothstep(.3, .7, mid));
        diffuseColor.rgb = mix(diffuseColor.rgb, rock * (diffuseColor.rgb + .12), stone * .9); }`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec2 dh = vec2(dFdx(gH), dFdy(gH)) * .16; vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); normal = normalize(abs(dt) * normal - sign(dt) * (dh.x * r1 + dh.y * r2)); }`);
  };

  function ground(H) {
    const A = 480, R = []; for (let r = 0; r < 46; r += 1.1) R.push(r); for (let r = 46; r < 470; r *= 1.031) R.push(r); const n = R.length, W = A + 1, P = new Float32Array(n * W * 3), C = new Float32Array(n * W * 3), B = new Float32Array(n * W), ix = [], hi = new Float32Array(n * W);
    for (let i = 0; i < n; i++) for (let j = 0; j < W; j++) { const a = (j % A) / A * TAU, x = Math.sin(a) * R[i], z = Math.cos(a) * R[i], y = H(x, z), k = i * W + j; hi[k] = y; P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z; }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < A; j++) { const a = i * W + j, b = a + W; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    const row = r => { let a = 0, b = n - 1; while (b - a > 1) { const m = a + b >> 1; if (R[m] > r) b = m; else a = m; } return a + clamp((r - R[a]) / (R[a + 1] - R[a]), 0, 1); };
    const read = (x, z) => { const r = Math.hypot(x, z); if (r >= R[n - 1]) return -999; const i = row(r), i0 = i | 0, u = i - i0, f = ((Math.atan2(x, z) / TAU + 1) % 1) * A, j0 = f | 0, v = f - j0, k = i0 * W + j0, l = Math.min(n - 1, i0 + 1) * W + j0; return lerp(lerp(hi[k], hi[k + 1], v), lerp(hi[l], hi[l + 1], v), u); };
    const L = Math.hypot(SUN[0], SUN[2]), sx = SUN[0] / L, sz = SUN[2] / L, up = SUN[1] / L, lit = new T.Color('#fffaf3'), dim = new T.Color('#7f9fdc'), wood = new T.Color('#22343c'), c = new T.Color();
    for (let i = 0; i < n; i++) for (let j = 0; j < W; j++) { // long blue shadows, thrown once across the whole landscape
      const k = i * W + j, x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2]; let sh = 0; if (R[i] > 34) for (let s = 3; s < 190; s *= 1.26) { const over = read(x + sx * s, z + sz * s) - (y + up * s); if (over > 0) sh = Math.max(sh, Math.min(1, over / (1 + s * .045))); }
      const t = smooth(105, 160, R[i]) * (1 - smooth(290, 350, R[i])) * smooth(.34, .43, treed(x, z)) * (1 - smooth(-30, -12, y)); c.copy(lit).lerp(dim, sh * .86).lerp(wood, t * .93); C.set([c.r, c.g, c.b], k * 3); B[k] = -t * .8 - .4 * (1 - smooth(130, 260, R[i])) * (1 - .8 * smooth(.35, .7, Math.exp(-(((x * RIDGE[0] + z * RIDGE[1] - 104) / 45) ** 2) - ((x * RIDGE[1] - z * RIDGE[0]) / 34) ** 2)));
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('bare', new T.BufferAttribute(B, 1)); g.setIndex(ix); g.computeVertexNormals();
    { const N = g.attributes.normal; for (let i = 0; i < n; i++) { const a = i * W, b = a + A, v = V3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } for (let j = 0; j < W; j++) N.setXYZ(j, 0, 1, 0); }
    const m = new T.Mesh(g, SNOW); m.receiveShadow = true; m.frustumCulled = false; return m;
  }

  /* tall narrow spruce, ragged at the edges, with snow lying on the boughs */
  function spruce(seed, tiers = 9, sides = 11) {
    const R = rng(seed), parts = [[cy(.09, .2, 2, 0, .8, 0), '#33261f']]; for (let i = 0; i < tiers; i++) { const t = i / (tiers - 1), r = lerp(1.12, .16, t ** .86) * (.9 + R() * .22), h = lerp(1.5, .9, t), g = new T.ConeGeometry(r, h, sides, 2, true), P = g.attributes.position, off = R() * 6;
      for (let k = 0; k < P.count; k++) { const y = P.getY(k), x = P.getX(k), z = P.getZ(k), a = Math.atan2(x, z), e = clamp(.5 - y / h, 0, 1), q = 1 + e * (.2 * Math.sin(a * 5 + off) + .14 * Math.sin(a * 3 - off * 2)); P.setXYZ(k, x * q, y - e * .1 * Math.sin(a * 5 + off), z * q); } g.computeVertexNormals(); g.translate((R() - .5) * .08, .95 + t * 5.6 + h / 2 - .3, (R() - .5) * .08);
      const top = .95 + t * 5.6 + h - .3; parts.push([g, (x, y, z) => { const e = (top - y) / h; return e > .8 ? '#1b302f' : Math.sin(Math.atan2(x, z) * 3 + off) > .25 && e > .3 ? '#dfe9f6' : '#2a4a42'; }]); } return join(parts);
  }
  const speck = () => join([[new T.ConeGeometry(.95, 3.6, 5, 1, true).translate(0, 2, 0), '#1f3738'], [new T.ConeGeometry(.55, 2.7, 5, 1, true).translate(0, 4.2, 0), '#2c4a48']]);

  function forest(H, keepOut, front) { // front: where a tree would stand between the camera and the hero. Those are only there for the way in
    const R = rng(77), near = [[], [], [], [], [], []], far = [], add = (x, z, s) => near[(R() * 3 | 0) + (front(x, z) ? 3 : 0)].push([x, H(x, z) - .7, z, R() * 6, s, mix('#ffffff', '#b9c8d2', R()), s * (.95 + R() * .4)]);
    for (const [x, z, s] of [[-24.5, -16, 1.7], [-27.6, -10, 1.3], [-20.5, -21, 1.15], [-6, -27.6, 1.15], [27, -19, 1.5], [30, -13, 1.2]]) { add(x, z, s); if (Math.hypot(x, z) < 29) solidAt(x, z, .7); }
    for (let i = 0; i < 2600 && near.reduce((n, l) => n + l.length, 0) < 290; i++) { const a = R() * TAU, d = 31 + R() ** 1.3 * 95, x = Math.sin(a) * d, z = Math.cos(a) * d; if (keepOut(x, z)) continue; const q = x * RIDGE[0] + z * RIDGE[1], p = Math.abs(x * RIDGE[1] - z * RIDGE[0] + Math.sin(q * .035) * 12), g = x * GULLY[0] + z * GULLY[1], o = Math.abs(x * GULLY[1] - z * GULLY[0] + Math.sin(g * .06) * 5); if (q > 0 && p < 24 + q * .1 || g > 0 && o < 6.5) continue; const line = g > 36 && o < 19 ? 1 : smooth(.42, .62, treed(x * 2.4, z * 2.4)) * smooth(28, 70, d); if (R() < line) add(x, z, .8 + R() * .95); }
    for (let i = 0; i < 9000 && far.length < 1500; i++) { const a = R() * TAU, d = 105 + R() * 200, x = Math.sin(a) * d, z = Math.cos(a) * d, y = H(x, z), t = treed(x, z); if (y > -14 || t < .35 || R() > smooth(.34, .46, t) + .06) continue; far.push([x, y - .4, z, R() * 6, .8 + R() * .8, mix('#ffffff', '#9fb2c4', R())]); }
    const s = G.scene; const kinds = [3, 4, 5].map(i => spruce(i)), wayIn = new T.Group(); near.forEach((l, i) => { if (l.length) (i < 3 ? s : wayIn).add(many(kinds[i % 3], TOON, l, true)); }); s.add(wayIn, many(speck(), TOON, far)); return wayIn;
  }

  /* bamboo markers along the drop, the way a patrol leaves them, and on along the ridge */
  function markers(H, keepOut) {
    const R = rng(5), l = []; const pole = (x, z) => l.push([x, H(x, z) - .1, z]); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, x = Math.sin(a) * 28.2, z = Math.cos(a) * 28.2; if (!keepOut(x, z)) pole(x, z); } for (let q = 36; q < 116; q += 8) { const p = -Math.sin(q * .035) * 12 + 5; pole(q * RIDGE[0] + p * RIDGE[1], q * RIDGE[1] - p * RIDGE[0]); }
    const g = join([[cy(.045, .055, 2.9, 0, 1.45, 0), '#b98a3c'], [cy(.05, .05, .1, 0, .9, 0), '#6d4a1e'], [cy(.05, .05, .1, 0, 1.8, 0), '#6d4a1e'], [cy(.06, .06, .42, 0, 2.72, 0), '#e0632e'], [bl(.09, 0, 2.95, 0, 1, .7, 1), '#ffffff']]), im = many(g, TOON, l, true), M = new T.Matrix4(), e = new T.Euler(), q = new T.Quaternion(); l.forEach(([x, y, z], i) => im.setMatrixAt(i, M.compose(V3(x, y, z), q.setFromEuler(e.set((R() - .5) * .34, R() * 6, (R() - .5) * .42)), V3(1, 1, 1)))); return im;
  }
  function skiPoles() { // planted by whoever got here first
    const one = () => join([[cy(.022, .03, 1.75, 0, .87, 0), '#16181f'], [cy(.029, .031, .3, 0, 1.2, 0), '#e8c22c'], [cy(.03, .032, .16, 0, .72, 0), '#e8c22c'], [cy(.045, .034, .3, 0, 1.86, 0), '#0f1116'], [bl(.062, 0, 2.02, .01, 1, .75, 1.25), '#0f1116'], [cy(.1, .1, .02, 0, .1, 0), '#23262f'], [new T.TorusGeometry(.13, .013, 6, 18).scale(.62, 1.25, 1).rotateY(1.2).translate(.05, 1.82, .1), '#0f1116']]);
    const g = new T.Group(); for (const [x, z, a, b] of [[0, 0, .03, -.05], [.46, .1, -.04, .06]]) { const m = new T.Mesh(one(), TOON); m.castShadow = true; m.position.set(x, -.08, z); m.rotation.set(a, x * 2, b); g.add(m); } return g;
  }

  /* the sky: deep blue overhead, warm and pale at the skyline, high cloud combed out by the wind */
  let painted; function dome() {
    painted ||= paint(1024, 512, (g, w, h) => { const im = g.createImageData(w, h), D = im.data, top = [52, 98, 168], midc = [92, 142, 204], low = [150, 188, 224], warm = [238, 212, 192], sa = Math.atan2(SUN[0], SUN[2]);
      for (let j = 0; j < h; j++) { const th = j / h * Math.PI, y = Math.cos(th), r = Math.sin(th); for (let i = 0; i < w; i++) { const ph = i / w * TAU, x = -Math.cos(ph) * r, z = Math.sin(ph) * r, e = Math.max(0, y), near = Math.max(0, Math.cos(Math.atan2(x, z) - sa)), a = smooth(0, .2, e), b = smooth(.12, .75, e), k = (j * w + i) * 4; let c = 0;
        if (y > .015) { const u = x / (y + .16), v = z / (y + .16), s = u * .8 + v * .6, t = v * .8 - u * .6, wob = fbm(s * .7 + 3, t * .7, 3); c = smooth(.44, .8, fbm(s * .55 + wob * 1.3, t * 3.1 + wob * 2.4, 5) * .8 + fbm(s * .4 + 9, t * .5 + 4, 3) * .42) * smooth(.015, .16, y) * .82; }
        const glow = (1 - smooth(0, .15, e)) * (.12 + .88 * near * near); for (let q = 0; q < 3; q++) { let v = lerp(lerp(low[q], midc[q], a), top[q], b); v = lerp(v, warm[q], glow * .8); D[k + q] = lerp(v, [250, 247, 246][q], c); } D[k + 3] = 255; } } g.putImageData(im, 0, 0); });
    const s = sky([[0, '#fff'], [1, '#fff']], { orbs: [[Math.atan2(SUN[0], -SUN[2]), Math.atan2(SUN[1], Math.hypot(SUN[0], SUN[2])), 11, '#fff6e0', 9]] }); s.children[0].material.map.dispose(); s.children[0].material.map = painted; return s;
  }
  return { SUN, RIDGE, GULLY, drop, ground, forest, markers, skiPoles, dome };
})();
