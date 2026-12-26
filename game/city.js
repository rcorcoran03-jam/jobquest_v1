/* The city the arena stands in, after two pictures Ryan sent (Dec 25 2026): ribbed terraces that rise straight out of the
   stands, black towers behind them, and stone pods hanging over the avenue. Drawn as our own, in black, white and a few lit windows. */
const luma = c => c.r * .3 + c.g * .55 + c.b * .15, greyed = (c, k = 1) => { const q = new T.Color(c), l = luma(q) * k; return q.setRGB(l, l, l * 1.02); };
/* the same material with the colour taken out, whatever paints it: picture, corner colours or tint */
const ashes = new Map(), ASHEN = (m, k = 1) => {
  const id = m.uuid + k; if (ashes.has(id)) return ashes.get(id); const q = m.clone(), was = m.onBeforeCompile, key = m.customProgramCacheKey; if (q.emissive) q.emissive = greyed(q.emissive);
  q.onBeforeCompile = (s, r) => { was.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n diffuseColor.rgb = vec3(1., 1., 1.02) * min(1., dot(diffuseColor.rgb, vec3(.3, .55, .15)) * ${k.toFixed(2)});`); }; q.customProgramCacheKey = () => 'ashen' + k + key.call(m); ashes.set(id, q); return q;
};
const CITY = (() => {
  const LIT = ['#fff1d6', '#ffffff', '#ffb45e'], S1 = '#5d5f66', S2 = '#44464c', S3 = '#2d2e33', S4 = '#7b7d85';
  const box = (w, h, d, x = 0, y = 0, z = 0) => new T.BoxGeometry(w, h, d).translate(x, y, z), pane = (w, h, x, y, z, a = 0) => new T.PlaneGeometry(w, h).translate(0, 0, z).rotateY(a).translate(a ? 0 : x, y, 0);
  // a slab cut to a side view of [out, up] points, w wide, standing at x
  const cut = (pts, w, x) => { const s = new T.Shape(); pts.forEach(([a, b], i) => s[i ? 'lineTo' : 'moveTo'](-a, b)); return new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(x + w / 2, 0, 0).rotateY(Math.PI).scale(-1, 1, 1); };
  const arc = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => f(lerp(a, b, i / n)));
  const flip = g => { const q = g.index ? g.toNonIndexed() : g, P = q.attributes.position; for (let i = 0; i < P.count; i += 3) { const a = [P.getX(i), P.getY(i), P.getZ(i)]; P.setXYZ(i, P.getX(i + 1), P.getY(i + 1), P.getZ(i + 1)); P.setXYZ(i + 1, ...a); } q.computeVertexNormals(); return q; };
  /* four kinds of building, each a body and its lit windows. They face +z, towards the arena. */
  const KINDS = {
    // curved ribs shoulder to shoulder, a slope of people between them, and a comb of fins along the top
    terrace: lazy(() => {
      const P = [], L = [], R = rng(4), rib = [...arc(0, 1, 9, t => [13 * (1 - t) ** 2.1, 3 + 27 * t ** .8]), [-2.4, 30], [-2.4, 0], [13, 0]];
      for (let i = 0; i < 7; i++) P.push([flip(cut(rib, i % 3 ? 1.1 : 1.9, -11 + i * 3.67)), i % 3 ? S1 : S4]);
      P.push([box(24, 31, 9, 0, 15.5, -6), S3], [box(24.4, 2.4, 11, 0, 31.4, -6), S2], [box(24, 5, 2, 0, 2.5, 13), S2], [box(24.4, .7, 3, 0, 5.2, 13), S4]); for (let i = 0; i < 13; i++) P.push([box(.75, 3.4, 5.5, -11.4 + i * 1.9, 33.6, -2.6), S1]);
      for (let y = 9; y < 30; y += 2.4) for (let i = 0; i < 6; i++) if (R() < .5) L.push(pane(.5 + R(), .22, -9.2 + i * 3.67 + (R() - .5), y, -1.4)); for (let i = 0; i < 9; i++) if (R() < .7) L.push(pane(1.2, .3, -10 + i * 2.5, 3.2, 14.06)); return [P, L];
    }),
    // a round tower under a heavy cap, belted and piped, with a mast
    silo: lazy(() => {
      const P = [[new T.CylinderGeometry(8, 9, 96, 20, 1, true).translate(0, 48, 0), S3], [new T.CylinderGeometry(9.6, 9.6, 13, 20).translate(0, 100, 0), S2], [new T.SphereGeometry(9.4, 20, 8, 0, TAU, 0, Math.PI / 2).scale(1, .62, 1).translate(0, 106.5, 0), S1], [cy(3, 3.6, 2.4, 0, 113, 0), S2], [cy(.18, .3, 17, 2, 121, 0), S4], [cy(.12, .2, 10, -2, 118, 1), S4]], L = [], R = rng(7);
      for (const [y, r, h] of [[14, 11, 5], [34, 9.7, 2.4], [58, 9.4, 3.4], [78, 9.1, 1.6], [93, 10.4, 1.6]]) P.push([new T.CylinderGeometry(r, r, h, 20).translate(0, y, 0), S2]); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .2; P.push([box(1, 88, 1.3, 0, 46, 8.7).rotateY(a), i % 3 ? S3 : S1]); }
      for (let i = 0; i < 90; i++) { const a = R() * TAU, y = 6 + R() * 99; L.push(pane(R() < .25 ? .5 : 1.3, R() < .25 ? 2.6 : .4, 0, y, y > 94 ? 9.75 : 9.5, a)); } return [P, L];
    }),
    // stepped blocks with fins and grooves
    block: lazy(() => {
      const P = [[box(19, 40, 17, 0, 20, 0), S3], [box(14, 26, 13, 1, 51, -1), S2], [box(9, 16, 9, 2, 70, -2), S3], [box(20, 2, 18, 0, 40, 0), S1], [box(15, 1.6, 14, 1, 64, -1), S1], [box(.4, 14, .4, 4, 84, -2), S4]], L = [], R = rng(9);
      for (let i = 0; i < 8; i++) { P.push([box(.9, 38, 1.4, -8.6 + i * 2.45, 20, 9), S2], [box(1.4, 38, .9, 9.8, 20, -7 + i * 2), S2], [box(1.4, 38, .9, -9.8, 20, -7 + i * 2), S2]); if (i < 6) P.push([box(.8, 24, 1.2, -5 + i * 2.4, 51, 6), S1]); }
      for (let i = 0; i < 100; i++) { const up = R() < .35, a = R() * 4 | 0; L.push(up ? pane(.9 + R(), .4, 1 + (R() * 5 | 0) * 2.4 - 4.8, 40 + R() * 22, 5.6) : a < 2 ? pane(1.2, .4, -7.4 + (R() * 7 | 0) * 2.45, 3 + R() * 34, 8.56) : pane(1.1, .4, 0, 3 + R() * 34, 9.56, a === 2 ? Math.PI / 2 : -Math.PI / 2)); } return [P, L];
    }),
    // great drums laid side by side, like organ pipes on their backs
    drums: lazy(() => {
      const P = [[box(30, 24, 18, 0, 12, -3), S3], [box(32, 3, 22, 0, 24, -3), S2]], L = [], R = rng(12); for (let i = 0; i < 8; i++) { const h = 38 + Math.sin(i * .8) * 9, x = -13 + i * 3.7; P.push([new T.CylinderGeometry(1.7, 1.7, h, 12, 1, true).translate(x, 24 + h / 2, -2), i % 2 ? S1 : S2], [new T.SphereGeometry(1.7, 12, 6, 0, TAU, 0, Math.PI / 2).translate(x, 24 + h, -2), S4], [box(1.2, 22, 2, x, 11, 7), S1]); for (let k = 0; k < 6; k++) if (R() < .6) L.push(pane(.7, .3, x, 26 + R() * h * .9, -.26)); }
      for (let i = 0; i < 40; i++) L.push(pane(1.3, .4, -11 + (R() * 7 | 0) * 3.7, 2 + R() * 20, 6.06)); return [P, L];
    })
  };
  const built = {}, make = k => built[k] ||= (() => { const [P, L] = KINDS[k](); return [join(P), join(L.map((g, i) => [g, LIT[i % 9 === 4 ? 2 : i % 2]]))]; })();
  const stoneM = lazy(() => PBR({ vertexColors: true, roughness: .7 }, .09, .6, .3, .5));
  /* list: [kind, x, z, yaw, size, height, y]. shine is how bright the windows are; tint darkens the stone. */
  function raise(s, list, { shine = 1, tint = '#ffffff' } = {}) {
    for (const k in KINDS) { const l = list.filter(q => q[0] === k).map(([, x, z, yaw, w = 1, h = w, y = -1]) => [x, y, z, yaw, w, tint, h]); if (!l.length) continue; const [a, b] = make(k); s.add(many(a, stoneM(), l)); const m = many(b, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, color: new T.Color(shine, shine, shine) }), l.map(q => [...q.slice(0, 5), null, q[6]])); s.add(m); }
  }
  /* stone pods hung in the air over a road, turned to face along it */
  function pods(s, list, tint = '#8c8e95') { const g = fleet('egg', 1).skin.geometry; const m = many(g, ASHEN(TOON), list.map(([x, y, z, yaw, k]) => [x, y, z, yaw + Math.PI, k, tint])) /* studded face to the front */; s.add(m); return m; }
  /* the house flag: a diamond with a J in it */
  const banner = lazy(() => new T.MeshBasicMaterial({ side: T.DoubleSide, map: paint(128, 256, (c, w, h) => { c.fillStyle = '#16171b'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e9ebef'; c.lineWidth = 6; for (const r of [46, 34]) { c.beginPath(); c.moveTo(64, 110 - r * 1.5); c.lineTo(64 + r, 110); c.lineTo(64, 110 + r * 1.5); c.lineTo(64 - r, 110); c.closePath(); c.stroke(); } c.fillStyle = '#e9ebef'; c.font = '400 52px "DM Serif Display",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('J', 64, 113); c.fillStyle = '#c5283d'; c.fillRect(0, 226, w, 10); }) }));
  return { raise, pods, banner };
})();
