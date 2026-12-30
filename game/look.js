/* How the game looks: painted textures, soft physically based materials, light bounced in from the sky, and a last pass
   over the finished picture (glow, film curve, vignette). Follows the Kernel forest run, so the two feel related. */
// white with a soft edge, from numbers rather than a canvas: private browsing adds noise to canvases, and in a faint glow that shows as coloured specks
const glow = (w, h, alpha) => { const d = new Uint8Array(w * h * 4).fill(255); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[(y * w + x) * 4 + 3] = Math.round(255 * alpha((x + .5) / w, (y + .5) / h)); const t = new T.DataTexture(d, w, h); t.colorSpace = T.SRGBColorSpace; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
const paint = (w, h, draw, tile) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; if (tile) t.wrapS = t.wrapT = T.RepeatWrapping; return t; };

/* one grey grain, laid over every surface from three sides, so nothing is ever a flat colour */
const GRAIN = (() => {
  const t = paint(256, 256, (g, w, h) => { const R = rng(9); g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4200; i++) { const v = 40 + R() * 180 | 0, x = R() * w, y = R() * h, s = 1 + R() * R() * 9; g.fillStyle = `rgba(${v},${v},${v},.22)`; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { if (x + ox < -20 || x + ox > w + 20 || y + oy < -20 || y + oy > h + 20) continue; g.beginPath(); g.ellipse(x + ox, y + oy, s, s * .62, i, 0, TAU); g.fill(); } } }, true); t.colorSpace = T.NoColorSpace; return t;
})();
const LIGHTS = { cheer: { value: .3 }, rim: { value: new T.Color('#000') }, grain: { value: GRAIN }, sway: { value: 0 } };
function grainy(mat, scale, tone, bump, rim = 1) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uGrain: LIGHTS.grain, uRim: LIGHTS.rim });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGp; varying vec3 vGn;').replace('#include <begin_vertex>', `#include <begin_vertex>
      mat4 gM = modelMatrix;
      #ifdef USE_INSTANCING
        gM = modelMatrix * instanceMatrix;
      #endif
      vGp = position * vec3(length(gM[0].xyz), length(gM[1].xyz), length(gM[2].xyz)); vGn = normal;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGp; varying vec3 vGn; uniform sampler2D uGrain; uniform vec3 uRim; float gD;').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 gW = pow(abs(normalize(vGn)), vec3(4.)); gW /= gW.x + gW.y + gW.z; vec3 gP = vGp * ${scale.toFixed(3)};
      gD = texture2D(uGrain, gP.zy).r * gW.x + texture2D(uGrain, gP.xz).r * gW.y + texture2D(uGrain, gP.xy).r * gW.z;
      gD = gD * .65 + texture2D(uGrain, (gW.y > .5 ? gP.xz : gP.xy + gP.zz) * .23).r * .35;
      diffuseColor.rgb *= 1. + (gD - .5) * ${tone.toFixed(3)};`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (gD - .5) * .35, .05, 1.);').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec2 dh = vec2(dFdx(gD), dFdy(gD)) * ${bump.toFixed(4)}; vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); vec3 gr = sign(dt) * (dh.x * r1 + dh.y * r2); normal = normalize(abs(dt) * normal - gr); }`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float f = 1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.); totalEmissiveRadiance += uRim * f * f * f * ${rim.toFixed(2)} * (.35 + .65 * clamp(normal.y * .5 + .5, 0., 1.)); }`);
  }; mat.customProgramCacheKey = () => [scale, tone, bump, rim].join(); return mat;
}
const PBR = (o, scale = 1.1, tone = .34, bump = .035, rim = 1) => grainy(new T.MeshStandardMaterial({ roughness: .74, metalness: 0, ...o }), scale, tone, bump, rim);
const TOON = PBR({ vertexColors: true });                                                            // the everyday surface
const BODY = PBR({ vertexColors: true, roughness: .68 }, 5, .1, .0022, 1.3);                             // cloth and skin
const FUR = PBR({ vertexColors: true, roughness: .9 }, 4, .5, .012, 1.4);
const LAND = PBR({ vertexColors: true, roughness: .95 }, .3, .7, .13, .25);                          // sand, soil, snow
const METAL = PBR({ vertexColors: true, metalness: .88, roughness: .3, envMapIntensity: 1.5 }, 1.6, .2, .012, .8);
const cloth = o => { const { gradientMap, ...q } = o; void gradientMap; return PBR({ roughness: .85, ...q }, 1.4, .22, .02); };
const GRAD = null;
const OUT = new T.MeshBasicMaterial({ visible: false });                                             // the old ink outline, retired
const glows = {}; const GLOW = c => glows[c] ||= new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(1.7) });   // brighter than white, so it blooms

/* ---------- forest textures, after the Kernel run ---------- */
const lazy = f => { let v; return () => v ||= f(); };
const TEX = {
  fir: lazy(() => [[1, '#1c4034', '#3f6e4e'], [2, '#19382f', '#37604b'], [3, '#24493a', '#558058']].map(([seed, dark, light]) => paint(320, 640, (g, w, h) => {
    const R = rng(seed); g.lineCap = 'round'; g.strokeStyle = '#1b1a14'; g.lineWidth = 11; g.beginPath(); g.moveTo(w / 2, 40); g.lineTo(w / 2, h); g.stroke();
    for (let y = 14; y < h - 60; y += 9) { const t = y / h, reach = (18 + t * 136) * (.72 + R() * .38); for (const k of [-1, 1]) { const droop = 18 + t * 44, tip = w / 2 + k * reach; for (let i = 0; i < 16; i++) { const q = (i + R()) / 16, x = lerp(w / 2, tip, q), yy = y + droop * q * q + R() * 6, len = (24 - q * 12) * (.6 + t * .6); g.strokeStyle = R() < .24 + q * .3 ? light : dark; g.globalAlpha = .9; g.lineWidth = 2.4 + R() * 2.2; g.beginPath(); g.moveTo(x, yy); g.quadraticCurveTo(x + k * len * .6, yy + 3, x + k * len * .8, yy + len * .75); g.stroke(); } } }
  }))),
  fern: lazy(() => paint(384, 256, (g, w, h) => { g.lineCap = 'round'; [-.15, .2, -.45, .5, -.75, .8, -1.02, 1.05, .02].forEach((lean, f) => { const len = 235 - Math.abs(lean) * 45, green = [['#2b5936', '#3f7a42'], ['#356b3c', '#549149'], ['#437d42', '#74ab54']][f / 3 | 0]; let x = w / 2, y = h - 4, dir = -Math.PI / 2 + lean * .75; for (let i = 0; i < 34; i++) { const t = i / 34, nx = x + Math.cos(dir) * len / 34, ny = y + Math.sin(dir) * len / 34; g.strokeStyle = green[0]; g.lineWidth = 3.5 - t * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); const s = 27 * Math.sin(Math.PI * Math.min(1, .1 + t * .92)) + 2; if (i > 3) for (const k of [-1, 1]) { const a = dir + k * 1.12; g.strokeStyle = green[i % 2]; g.lineWidth = 4.6 - t * 2.4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * s * .6, y + Math.sin(a) * s * .6, x + Math.cos(a - k * .25) * s, y + Math.sin(a - k * .25) * s + 2); g.stroke(); } x = nx; y = ny; dir += lean * .052; } }); })),
  bark: lazy(() => { const t = paint(128, 256, (g, w, h) => { const R = rng(12); g.fillStyle = '#6b523c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 460; i++) { const x = R() * w, y = R() * h, dx = R() * 6 - 3, dy = 14 + R() * 46; g.strokeStyle = R() < .5 ? 'rgba(24,18,13,.55)' : 'rgba(176,140,100,.35)'; g.lineWidth = 1 + R() * 3; for (const o of [0, -h]) { g.beginPath(); g.moveTo(x, y + o); g.lineTo(x + dx, y + dy + o); g.stroke(); } } }, true); return t; }),
  shaft: lazy(() => glow(64, 256, (x, y) => .8 * (1 - Math.abs(x - .5) * 2) * .9 * y))
};
const swaying = (mat, by) => { mat.onBeforeCompile = s => { s.uniforms.uSway = LIGHTS.sway; s.vertexShader = 'uniform float uSway;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed.x += sin(uSway + instanceMatrix[3].x * .31 + instanceMatrix[3].z * .23) * position.y * ${by.toFixed(3)};`); }; mat.customProgramCacheKey = () => 'sway' + by; return mat; };
const WOOD = {
  firs: lazy(() => TEX.fir().map(map => swaying(new T.MeshLambertMaterial({ map, alphaTest: .42, side: T.DoubleSide, emissive: '#16302a', emissiveIntensity: .7 }), .006))),
  fern: lazy(() => swaying(new T.MeshLambertMaterial({ map: TEX.fern(), alphaTest: .42, side: T.DoubleSide, emissive: '#1c3a20', emissiveIntensity: .6 }), .05)),
  bark: lazy(() => { const map = TEX.bark().clone(); map.needsUpdate = true; map.repeat.set(3, 9); return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 4, roughness: .95, envMapIntensity: .5 }); }),
  shaft: (c = '#ffe2a8', o = .3) => new T.MeshBasicMaterial({ map: TEX.shaft(), color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })
};
/* a list of [x, y, z, yaw, wide, high] for each kind of plant, drawn in one go per kind */
function plant(geo, mat, list, shadow) { const im = new T.InstancedMesh(geo, mat, Math.max(1, list.length)), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(); im.count = list.length; list.forEach(([x, y, z, yaw = 0, w = 1, h = w, tilt = 0], i) => im.setMatrixAt(i, M.compose(new T.Vector3(x, y, z), q.setFromEuler(e.set(tilt, yaw, tilt * .6)), new T.Vector3(w, h, Math.abs(w))))); im.castShadow = !!shadow; im.receiveShadow = !!shadow; im.computeBoundingSphere(); G.scene.add(im); return im; }
const firCard = lazy(() => new T.PlaneGeometry(1, 2).translate(0, 1, 0)), fernCard = lazy(() => new T.PlaneGeometry(1.5, 1).translate(0, .46, 0)), trunkGeo = lazy(() => new T.CylinderGeometry(.66, 1, 1, 12, 1, true).translate(0, .5, 0));

/* ---------- light from all around, made from the colours of each scene ---------- */
let pmrem, envNow;
function bounce(o) {
  pmrem ||= new T.PMREMGenerator(renderer); const k0 = o.gain || 1, s = new T.Scene(), sky1 = new T.Color(o.sky), low = new T.Color(o.ground), fog = new T.Color(o.fog), g = new T.SphereGeometry(20, 24, 16), P = g.attributes.position, col = [], c = new T.Color();
  for (let i = 0; i < P.count; i++) { const y = P.getY(i) / 20; c.copy(fog).lerp(y > 0 ? sky1 : low, Math.min(1, Math.abs(y) * 1.5)).multiplyScalar((y > 0 ? 1 : .55) * k0); col.push(c.r, c.g, c.b); } g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  const d = V3(...(o.dir || [-8, 16, 6])).normalize(), lit = (v, w, h, col2, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(col2).multiplyScalar(k * k0), side: T.DoubleSide })); m.position.copy(v); m.lookAt(0, 0, 0); s.add(m); }; lit(d.clone().multiplyScalar(14), 7, 5, o.sun || '#ffffff', 7); lit(V3(-d.x, .35, -d.z).normalize().multiplyScalar(15), 11, 3, o.sky, 2.4); lit(V3(d.z, .15, -d.x).normalize().multiplyScalar(15), 3, 9, o.sky, 1.8);
  const now = pmrem.fromScene(s, .035); if (!o.keep) { if (envNow) envNow.dispose(); envNow = now; } s.traverse(q => { if (q.geometry) { q.geometry.dispose(); q.material.dispose(); } }); return now.texture;
}

/* ---------- the last pass over the picture ---------- */
const FILM = (() => {
  let on = false, can = false, full, a, b, c, d, quad, qcam, scene, mats, W = 0, H = 0;
  const vs = 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const mat = (uniforms, fs) => new T.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: 'varying vec2 v;\n' + fs, depthTest: false, depthWrite: false, toneMapped: false });
  const blur = 'uniform sampler2D t; uniform vec2 d; void main() { vec3 c = texture2D(t, v).rgb * .227; c += (texture2D(t, v + d * 1.385).rgb + texture2D(t, v - d * 1.385).rgb) * .316; c += (texture2D(t, v + d * 3.231).rgb + texture2D(t, v - d * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }';
  function init() {
    on = renderer.capabilities.isWebGL2 && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')); if (!on) return;
    scene = new T.Scene(); qcam = new T.Camera(); quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
    mats = { pick: mat({ t: { value: null }, p: { value: new T.Vector2() } }, 'uniform sampler2D t; uniform vec2 p; vec3 g(vec2 o) { vec3 c = min(texture2D(t, v + o * p).rgb, vec3(6.)); float l = max(c.r, max(c.g, c.b)); return c * smoothstep(1.15, 2.2, l); } void main() { gl_FragColor = vec4((g(vec2(-1., -1.)) + g(vec2(1., -1.)) + g(vec2(-1., 1.)) + g(vec2(1., 1.))) * .25, 1.); }'), blur: mat({ t: { value: null }, d: { value: new T.Vector2() } }, blur),
      last: mat({ t: { value: null }, b1: { value: null }, b2: { value: null }, e: { value: 1.12 }, k: { value: .5 }, r: { value: 1 } }, `uniform sampler2D t, b1, b2; uniform float e, k, r;
        vec3 fit(vec3 v) { vec3 a = v * (v + .0245786) - .000090537; vec3 b = v * (.983729 * v + .4329510) + .238081; return a / b; }
        void main() { vec3 c = texture2D(t, v).rgb + (texture2D(b1, v).rgb * .6 + texture2D(b2, v).rgb * .9) * k; c *= e / .6;
          c = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * c; c = fit(c); c = mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c; c = clamp(c, 0., 1.);
          float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.12); vec2 q = (v - .5) * vec2(min(r, 1.4), 1.); c *= 1. - smoothstep(.35, 1.05, length(q)) * .42;
          c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.)), vec3(1. / 2.4)) - .055, step(.0031308, c)); c += (fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 200.; gl_FragColor = vec4(c, 1.); }`) };
  }
  function size() {
    if (!on) return; const v = renderer.getDrawingBufferSize(new T.Vector2()); if (v.x === W && v.y === H) return; W = v.x; H = v.y; for (const t of [full, a, b, c, d]) if (t) t.dispose(); const o = { type: T.HalfFloatType, depthBuffer: false }; full = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: 4 });
    const w = Math.max(2, W >> 2), h = Math.max(2, H >> 2); a = new T.WebGLRenderTarget(w, h, o); b = new T.WebGLRenderTarget(w, h, o); c = new T.WebGLRenderTarget(w >> 2 || 1, h >> 2 || 1, o); d = new T.WebGLRenderTarget(w >> 2 || 1, h >> 2 || 1, o);
  }
  const pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(scene, qcam); };
  function smear(from, x, y) { const u = mats.blur.uniforms; u.t.value = from.texture; u.d.value.set(1 / x.width, 0); pass(mats.blur, x); u.t.value = x.texture; u.d.value.set(0, 1 / x.height); pass(mats.blur, y); }
  return {
    init() { init(); can = on; }, size, get on() { return on; }, off() { on = false; for (const t of [full, a, b, c, d]) if (t) t.dispose(); full = a = b = c = d = null; W = H = 0; },
    want(yes) { if (!yes) { if (on) this.off(); } else if (can) on = true; },
    draw(s, cam1) {
      if (!on) { renderer.setRenderTarget(null); renderer.render(s, cam1); return; } size(); renderer.setRenderTarget(full); renderer.render(s, cam1); const n = renderer.info.render.calls, tr = renderer.info.render.triangles; this.calls = n; this.tris = tr;
      const M = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; mats.pick.uniforms.t.value = full.texture; mats.pick.uniforms.p.value.set(1 / W, 1 / H); pass(mats.pick, a); smear(a, b, a); smear(a, d, c); const u = mats.last.uniforms; u.t.value = full.texture; u.b1.value = a.texture; u.b2.value = c.texture; u.r.value = W / H; u.e.value = renderer.toneMappingExposure; pass(mats.last, null); renderer.shadowMap.autoUpdate = M;
    }
  };
})();
