/* Rock with snow in its cracks, and where tall things may stand on the summit. The country around it is in alps.js.
   Everything tall stands to the north and the sides, because the camera follows from the south. */
const PEAKS = (() => {
  const hash = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), a), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), a), b); };
  // rock that shows its cracks where it is bare and goes smooth where snow has filled them
  function iced(o) { const m = REAL.surface('rock', o, { roughness: .94 }), was = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = s => { was(s); s.fragmentShader = s.fragmentShader.replace('diffuseColor.rgb *= 1. + (rH', 'float sn = smoothstep(.42, .8, diffuseColor.g); rG *= 1. - sn * .86; rH = mix(rH, .5, sn * .8); diffuseColor.rgb *= 1. + (rH'); }; m.customProgramCacheKey = () => key() + 'iced'; return m; }
  const ROCK = lazy(() => iced({ tile: .16, deep: 1.9, tone: .52, rim: .3 }));
  /* snow lies on anything flat enough to hold it */
  function snowed(g, lo = .3, hi = .62) { const N = g.attributes.normal, P = g.attributes.position, C = g.attributes.color, c = new T.Color(), w = new T.Color('#f7f8ff'); for (let i = 0; i < N.count; i++) { c.setRGB(C.getX(i), C.getY(i), C.getZ(i)).lerp(w, smooth(lo, hi, N.getY(i) + (noise(P.getX(i) * 6, P.getZ(i) * 6 + P.getY(i) * 3, 2) - .5) * .5)); C.setXYZ(i, c.r, c.g, c.b); } return g; }
  const CRAGS = lazy(() => [3, 8, 14].map(q => snowed(REAL.crag(q, '#4a4459', '#8d849c'), .3, .6)));
  // the camera sits up to 14 m south of the hero, so nothing taller than a person may stand where it would look through
  const clearOf = (x, z, r = 27) => { const w = Math.abs(x) < r + 3 ? Math.sqrt(Math.max(0, r * r - Math.min(x * x, r * r))) : -99; return z < -w * .98 || z > w + 24 || Math.abs(x) >= r + 3; };
  return { crags: () => CRAGS(), ROCK, clearOf };
})();
