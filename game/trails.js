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
  return { build(H) { const g = new T.Group(); g.add(board(H), warning(H), walls(H), tracks(H)); return g; } };
})();
