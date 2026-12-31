/* The engine: scenes, the hero, fighting, camera, HUD and the main loop. Tuning knobs are at the top. */
const TUNE = { run: 7.4, accel: 11, brake: 15, turn: 15, rollT: .44, rollV: 13, swing: [.3, .3, .4], reach: 2.85, arc: 1.35, combo: .55, buffer: .22, chargeT: .5, spinR: 3.8, hurtSafe: 1.15, hearts: 5 };
const DEATHS = [['Position filled', 'The wolves have decided to move forward with other candidates.'], ['Lights out', 'Even caves have a waiting list.'], ['Not a match at this time', 'The labyrinth thanks you for your interest.'], ['Lost in the clouds', 'The hype cycle got you. It gets everyone once.'], ['The desert keeps you', 'We will hold your water on file for future opportunities.']];
let renderer, cam, hero, sun, hemi, lamp, dome, shake = 0, stopT = 0, quality = 1;
const V = { yaw: 0, pitch: .62, dist: 11, fov: 50, up: 1.1, ahead: 1.5, shot: null, x: 0, y: 0, z: 0, cut: true };
const P3 = V3(), L3 = V3(), camP = V3(), camL = V3();

/* ---------- scenes ---------- */
function stage(o) { // fog colour and range, sky and light colours, sun direction, lantern
  const s = G.scene = new T.Scene(); s.fog = new T.Fog(o.fog, o.near, o.far); s.background = new T.Color(o.fog);
  const lum = c => { const q = new T.Color(c); return q.r * .3 + q.g * .55 + q.b * .15; }, gain = o.gain = Math.min(1, 2.5 / (lum(o.sky) * (o.fill * .62 + 1.3) + lum(o.sun || '#fff') * (o.power || 0) * .75)) * (o.dim || 1); s.environment = bounce(o); LIGHTS.rim.value.set(o.sky).multiplyScalar(o.rim ?? .34); hemi = new T.HemisphereLight(o.sky, o.ground, o.fill * .62 * gain); s.add(hemi); sun = new T.DirectionalLight(o.sun || '#fff', (o.power || 0) * 1.25 * gain); G.sunDir = V3(...(o.dir || [-8, 16, 6])); if (o.power && !o.noShadow) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 2.5; const c = sun.shadow.camera; c.left = c.bottom = -20; c.right = c.top = 20; c.near = 1; c.far = 70; sun.shadow.bias = -.0012; sun.shadow.normalBias = .04; } s.add(sun, sun.target);
  lamp = null; if (o.lamp) { lamp = new T.PointLight(o.lamp, o.lampPower || 60, o.lampFar || 16, 1.6); s.add(lamp); }
  dome = o.dome || null; if (dome) s.add(dome); buildBits(s); return s;
}
function wipe() { if (G.scene) G.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.shadow && o.shadow.map) o.shadow.map.dispose(); }); }

/* ---------- particles: one pool of tumbling beads ---------- */
const BN = 260, bits = { i: 0, p: [], m: null }; const BM = new T.Matrix4(), BC = new T.Color();
function buildBits(s) { bits.m = new T.InstancedMesh(new T.IcosahedronGeometry(.11, 1), new T.MeshBasicMaterial(), BN); bits.m.frustumCulled = false; bits.p = []; BM.makeScale(0, 0, 0); for (let i = 0; i < BN; i++) { bits.p.push({ life: 0 }); bits.m.setMatrixAt(i, BM); bits.m.setColorAt(i, BC.set('#fff')); } s.add(bits.m); }
function spray(x, y, z, col, n, sp = 3, o = {}) { for (let i = 0; i < n; i++) { const q = bits.p[bits.i], a = Math.random() * TAU, v = sp * (.3 + Math.random() * .7); Object.assign(q, { x, y, z, vx: Math.cos(a) * v + (o.vx || 0), vy: (o.up ?? 2) + Math.random() * sp * .6, vz: Math.sin(a) * v + (o.vz || 0), g: o.g ?? 12, life: (o.life || .5) * (.7 + Math.random() * .6), s: (o.size || 1) * (.6 + Math.random() * .9) }); bits.m.setColorAt(bits.i, BC.set(Array.isArray(col) ? col[i % col.length] : col)); bits.i = (bits.i + 1) % BN; } bits.m.instanceColor.needsUpdate = true; }
function stepBits(dt) { LIGHTS.sway.value = G.t * 1.3; bits.p.forEach((q, i) => { if (q.life <= 0) return; q.life -= dt; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const s = Math.max(0, Math.min(1, q.life * 4)) * q.s; BM.makeScale(s, s, s); BM.setPosition(q.x, q.y, q.z); bits.m.setMatrixAt(i, BM); }); bits.m.instanceMatrix.needsUpdate = true; }

/* ---------- things on the ground ---------- */
const SHM = new T.MeshBasicMaterial({ map: SOFT, color: '#000', transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
function shade(r) { const m = new T.Mesh(new T.PlaneGeometry(r * 2.6, r * 2.6).rotateX(-Math.PI / 2), SHM); m.renderOrder = 1; G.scene.add(m); return m; }
function mark(x, z, r, T0, fn, col = '#ff5a36') { // a circle that fills, then goes off
  const g = new T.Group(), a = new T.Mesh(new T.RingGeometry(r * .94, r, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: .95, depthWrite: false, depthTest: false })), b = new T.Mesh(new T.CircleGeometry(r, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: .34, depthWrite: false, depthTest: false })); g.add(a, b); g.position.set(x, G.H(x, z) + .1, z); g.renderOrder = 2; a.renderOrder = b.renderOrder = 2; G.scene.add(g); G.marks.push({ x, z, r, t: 0, T: T0, fn, g, b });
}
function shot(o) { const m = new T.Group(); m.add(new T.Mesh(new T.SphereGeometry(o.r || .28, 10, 8), GLOW(o.col || '#ff8a3c'))); m.add(halo(o.col || '#ff8a3c', (o.r || .28) * 6, .8)); G.scene.add(m); G.shots.push({ life: 4, dmg: 1, ...o, m }); }
function act(x, z, r, label, fn, o = {}) { const a = { x, z, r, label, fn, ...o }; G.acts.push(a); return a; }
const unact = a => { G.acts = G.acts.filter(b => b !== a); };
function solidAt(x, z, r) { const s = { x, z, r }; G.solids.push(s); return s; }
function collide(o, r) { for (const s of G.solids) { const dx = o.x - s.x, dz = o.z - s.z, d = Math.hypot(dx, dz), m = r + s.r; if (d < m && d > 1e-4) { if (s.low && o === hero && hero.roll > 0) continue; o.x = s.x + dx / d * m; o.z = s.z + dz / d * m; } } if (G.block) G.block(o, r); }

/* ---------- the hero ---------- */
/* Resilience: five sections, the same five for everyone. An ordinary hit costs one; hard workers, and heroes with people behind them, lose less of it.
   Small things top up the section you are on (capped), and a win in the story brings back a whole one (regain). */
const FULL = 5, toll = () => FULL / Math.max(2, TUNE.hearts + PERK.grit() + (S.relics.heart ? 1 : 0) + (S.stance === 2 ? 1 : 0));
function makeHero(x, z, yaw = Math.PI) {
  const m = person(S.ch >= 4 && S.stage >= 1 ? desertSuit() : outfit()), old = hero; hero = { x, z, y: G.H(x, z), yaw, vx: 0, vz: 0, m, hp: FULL, safe: 0, swing: 0, side: 1, cool: 0, combo: 0, queue: false, roll: 0, rollCool: 0, charge: 0, spin: 0, still: 0, walk: null, dead: 0, pose: {}, hit: new Set(), sh: shade(.5), show: true };
  G.scene.add(m.root); hero.trail = ribbon(); hero.glow = halo('#ffe08a', 2.4, 0); G.scene.add(hero.glow); V.cut = true; void old;
}
/* the light a blade leaves behind it: the last few places its edge has been, joined up */
function ribbon(n = 16) { const g = new T.BufferGeometry(), idx = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 6), 3)); const col = new Float32Array(n * 6), [r, g1, b] = who().trail; for (let i = 0; i < n; i++) { const k = (1 - i / (n - 1)) ** 1.6; col.set([r * k, g1 * k, b * k, (r + .74) * k, (g1 + .86) * k, (b + 1) * k], i * 6); if (i) { const a = i * 2; idx.push(a - 2, a - 1, a, a - 1, a + 1, a); } } g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(idx); const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, side: T.DoubleSide, depthWrite: false })); m.frustumCulled = false; m.visible = false; G.scene.add(m); return { m, n, list: [] }; }
const RA = V3(), RB = V3();
function stepRibbon(t, who, live, dt) {
  if (!who.tip) { t.m.visible = false; return; } who.root.updateMatrixWorld(true); if (live) { who.base.getWorldPosition(RA); who.tip.getWorldPosition(RB); const last = t.list[0]; t.list.unshift([RA.clone(), RB.clone()]); if (last && last[1].distanceTo(RB) > .5) t.list.splice(1, 0, [last[0].clone().lerp(RA, .5), last[1].clone().lerp(RB, .5).sub(who.root.position).multiplyScalar(1.05).add(who.root.position)]); } else for (let i = 0; i < Math.max(1, Math.round(dt * 90)); i++) t.list.pop();
  t.list.length = Math.min(t.list.length, t.n); t.m.visible = t.list.length > 1; if (!t.m.visible) return; const P = t.m.geometry.attributes.position; for (let i = 0; i < t.n; i++) { const q = t.list[Math.min(i, t.list.length - 1)]; P.setXYZ(i * 2, q[0].x, q[0].y, q[0].z); P.setXYZ(i * 2 + 1, q[1].x, q[1].y, q[1].z); } P.needsUpdate = true;
}
function dress(o) { const r = hero.m.root, was = hero.m; hero.m = person(o); hero.m.root.position.copy(r.position); hero.m.ph = was.ph; G.scene.remove(r); G.scene.add(hero.m.root); }
function walkTo(x, z, sp = 3.4) { hero.walk = { x, z, sp }; const t = G.t; return until(() => { const q = !hero.walk || G.t - t > 9; if (q) hero.walk = null; return q; }); }
function hurt(n, from, why) {
  if (hero.safe > 0 || hero.dead || G.lock || G.mode !== 'play') return false;
  if (hero.roll > 0) { if (S.ch >= 4 && hero.rollAge < .3 && G.slow <= 0) { G.slow = 1.1; SOUND.play('dodge'); float('Foresight', hero.x, hero.y + 2.3, hero.z, 'gold'); } return false; }
  hero.hp -= n * toll(); hero.safe = TUNE.hurtSafe; hero.charge = 0; hero.swing = 0; shake = .5; stopT = .06; SOUND.play('hurt'); spray(hero.x, hero.y + 1, hero.z, ['#ff4d4d', '#ffd1b0'], 14, 5); document.body.classList.remove('ouch'); void document.body.offsetWidth; document.body.classList.add('ouch');
  if (from) { const a = Math.atan2(hero.x - from.x, hero.z - from.z); hero.vx = Math.sin(a) * 8; hero.vz = Math.cos(a) * 8; } if (why) float(why, hero.x, hero.y + 2.3, hero.z, 'red');
  if (hero.hp < .02) { hero.dead = .001; hero.hp = 0; S.falls++; save(); SOUND.music(null); SOUND.play('fall'); hudHearts(); const r = G.run; wait(1.5).then(() => { if (r === G.run) { G.mode = 'dead'; const d = DEATHS[S.ch]; $('dh').textContent = d[0]; $('dt').textContent = d[1]; screens(); } }); }
  hudHearts(); return true;
}
function heal(n, capped) { const top = capped ? Math.ceil(hero.hp - 1e-6) : FULL; if (hero.hp >= top || hero.dead) return false; hero.hp = Math.min(top, hero.hp + n); if (!capped) { SOUND.play('heal'); spray(hero.x, hero.y + .5, hero.z, ['#48dcf0', '#d8fbff'], 8, 1.5, { up: 3, g: 2 }); } hudHearts(); return true; }
// a small win in the story: one section back, and the bar flashes
function regain(why) { if (heal(1)) float(`${why} +1`, hero.x, hero.y + 2.7, hero.z, 'gold'); }
function nearestFoe(r) { let b = null, d = r; for (const f of G.foes) { if (f.dead || f.off) continue; const q = dist(f, hero) - f.r; if (q < d) { d = q; b = f; } } return b; }
function nearAct() { let b = null, d = 1e9; for (const a of G.acts) { const q = dist(a, hero); if (q < a.r && q < d) { d = q; b = a; } } return b; }
function strike(r, arc, dmg) { for (const f of [...G.foes]) { if (f.dead || f.off || hero.hit.has(f)) continue; const d = dist(f, hero); if (d > r + f.r) continue; if (arc < 3 && d > .9 && Math.abs(angDiff(Math.atan2(f.x - hero.x, f.z - hero.z), hero.yaw)) > arc) continue; hero.hit.add(f); damage(f, dmg); } for (const s of G.shots) if (Math.hypot(s.x - hero.x, s.z - hero.z) < r && !s.mine) { s.life = 0; spray(s.x, s.y, s.z, s.col || '#ff8a3c', 8, 3); SOUND.play('pop'); } }
/* How the hero handles. Taps are remembered for a moment, so nothing is lost by pressing a little early; a cut can be
   rolled out of; you keep some of your run while you swing; and near a foe you square up to it on your own. */
function stepHero(dt) {
  const h = hero, spMax = TUNE.run * PERK.run() * (S.stance === 1 ? 1.1 : 1) * (G.pace || 1); for (const k of ['safe', 'cool', 'rollCool', 'combo', 'wantRoll', 'wantHit']) h[k] = Math.max(0, (h[k] || 0) - dt); const free = !G.lock && !h.dead && !h.walk;
  let ix = 0, iz = 0; if (free) { const f = Math.sin(V.yaw), c = Math.cos(V.yaw); ix = input.x * c - input.y * f; iz = -input.x * f - input.y * c; } const mag = Math.hypot(ix, iz), full = h.swingT || .3, busy = h.swing > 0 ? 1 - h.swing / full : 1;
  { const w = wander(dt, free && mag > .5 && !nearestFoe(9), t => float(t, h.x, h.y + 2.4, h.z, 'gold')) * .9, x = ix; if (w) { ix = x * Math.cos(w) + iz * Math.sin(w); iz = iz * Math.cos(w) - x * Math.sin(w); } }
  if (h.walk) { const dx = h.walk.x - h.x, dz = h.walk.z - h.z, d = Math.hypot(dx, dz); if (d < .25) { h.walk = null; h.vx = h.vz = 0; } else { h.vx = dx / d * h.walk.sp; h.vz = dz / d * h.walk.sp; h.yaw += angDiff(Math.atan2(dx, dz), h.yaw) * ease(9, dt); } }
  if (free) {
    if (input.roll) h.wantRoll = TUNE.buffer; if (input.atk) { const a = nearAct(), f = nearestFoe(4.5); if (a && (!f || a.force)) { input.atk = false; keys.a = 0; h.charge = 0; h.wantHit = 0; a.fn(a); return; } h.wantHit = TUNE.buffer + .08; }
    if (h.wantRoll > 0 && h.roll <= 0 && h.rollCool <= 0 && (busy > .45 || h.swing <= 0)) { h.wantRoll = 0; if (mag > .15) h.yaw = Math.atan2(ix, iz); h.roll = TUNE.rollT * (S.relics.prop ? 1.15 : 1); h.rollT = h.roll; h.rollAge = 0; h.rollCool = h.roll + .06; h.swing = 0; h.charge = 0; SOUND.play('roll'); spray(h.x, h.y + .2, h.z, G.dust || '#dfe6f2', 8, 2.5); }
    if (h.wantHit > 0 && !G.noSword && h.spin <= 0 && (h.roll <= 0 || h.roll < .1) && busy > .62) {
      h.wantHit = 0; h.roll = 0; h.step = h.combo > 0 ? ((h.step || 0) + 1) % 3 : 0; h.swingT = h.swing = TUNE.swing[h.step]; h.side = h.step === 1 ? -1 : 1; h.combo = h.swingT + TUNE.combo; h.hit.clear();
      const f = aim(ix, iz, mag); if (f) h.face = Math.atan2(f.x - h.x, f.z - h.z); else h.face = mag > .2 ? Math.atan2(ix, iz) : h.yaw; const go = f ? clamp((dist(f, h) - f.r - 1.05) * 6.5, 0, 12) : 3 + mag * 3; h.vx = h.vx * .3 + Math.sin(h.face) * go; h.vz = h.vz * .3 + Math.cos(h.face) * go; SOUND.play('swing');
    }
    if (S.relics.fan && input.held && !G.noSword && h.roll <= 0) { const was = h.charge; h.charge += dt; if (was < TUNE.chargeT && h.charge >= TUNE.chargeT) SOUND.play('charge'); } else { if (h.charge >= TUNE.chargeT) { h.spin = .5; h.hit.clear(); SOUND.play('spin'); } h.charge = 0; }
  } else { h.wantHit = h.wantRoll = 0; h.charge = 0; }
  const near = free && !G.noSword && nearestFoe(4.2); h.guard = !!near; const sx = h.vx, sz = h.vz;
  if (h.roll > 0) { h.roll -= dt; h.rollAge += dt; const v = TUNE.rollV * PERK.roll() * (S.relics.prop ? 1.25 : 1) * lerp(1.12, .72, h.rollAge / h.rollT); if (mag > .3) h.yaw += angDiff(Math.atan2(ix, iz), h.yaw) * ease(3.5, dt); h.vx = Math.sin(h.yaw) * v; h.vz = Math.cos(h.yaw) * v; }
  else if (h.swing > 0) { h.yaw += angDiff(h.face, h.yaw) * ease(26, dt); const e = ease(8, dt), k = busy > .5 ? .62 : .22; h.vx = lerp(h.vx, ix * spMax * k, e); h.vz = lerp(h.vz, iz * spMax * k, e); }
  else if (h.spin > 0) { h.vx = lerp(h.vx, ix * spMax * .75, ease(9, dt)); h.vz = lerp(h.vz, iz * spMax * .75, ease(9, dt)); }
  else if (!h.walk) { const e = ease((mag > .1 ? TUNE.accel : TUNE.brake) * PERK.focus(), dt), sp = spMax * (h.charge > .2 ? .6 : 1); h.vx = lerp(h.vx, ix * sp, e); h.vz = lerp(h.vz, iz * sp, e); if (mag > .12) h.yaw += angDiff(Math.atan2(ix, iz), h.yaw) * ease(TUNE.turn, dt); else if (near) h.yaw += angDiff(Math.atan2(near.x - h.x, near.z - h.z), h.yaw) * ease(9, dt); }
  if (h.dead) { h.vx *= .9; h.vz *= .9; h.dead += dt; }
  h.x += h.vx * dt; h.z += h.vz * dt; if (!h.ghost) collide(h, .42); const gy = G.H(h.x, h.z); h.y = h.air != null ? h.air : lerp(h.y, gy, ease(18, dt)); h.speed = Math.hypot(h.vx, h.vz);
  if (h.swing > 0) { const q = 1 - h.swing / h.swingT; if (q > .17 && q < .72) strike(TUNE.reach + (h.step === 2 ? .35 : 0), h.step === 2 ? 1 : TUNE.arc, PERK.hit() * (S.stance === 0 ? 1.5 : 1) * (h.step === 2 ? 1.5 : 1)); h.swing -= dt; } if (h.spin > 0) { strike(TUNE.spinR, 9, 2 * PERK.hit()); h.spin -= dt; }
  if (S.relics.lotus && h.speed < .3 && !G.lock && !h.dead && h.hp < FULL) { h.still += dt; if (h.still > 2.6) { h.still = 0; heal(1); } } else h.still = 0;
  const bank = clamp(((h.vx - sx) * Math.cos(h.yaw) - (h.vz - sz) * Math.sin(h.yaw)) / Math.max(dt, .004) * -.006, -.3, .3); h.bank = lerp(h.bank || 0, h.swing > 0 ? 0 : bank, ease(8, dt));
  h.m.spin = h.spin > 0 ? (1 - h.spin / .5) * TAU * 2 : 0; posePerson(h.m, dt, { speed: h.roll > 0 ? 0 : h.speed < .4 ? 0 : h.speed, bank: h.bank, guard: h.guard, attack: h.swing > 0 ? { q: 1 - h.swing / h.swingT, side: h.side, kind: h.step } : h.spin > 0 ? { q: .3, side: 1 } : null, roll: h.roll > 0 ? 1 - h.roll / h.rollT : 0, wind: h.charge > .2 ? .55 : 0, ...h.pose });
  const r = h.m.root; r.position.set(h.x, h.y, h.z); r.rotation.y = h.yaw; r.rotation.x = h.dead ? -Math.min(1, h.dead * 2.4) * 1.45 : h.tilt || 0; r.visible = h.show && !(h.safe > 0 && !h.dead && Math.sin(G.t * 38) > .3); h.sh.position.set(h.x, gy + .06, h.z); h.sh.visible = h.show;
  if (h.m.sword) h.m.sword.visible = !G.noSword; stepRibbon(h.trail, h.m, h.spin > 0 || (h.swing > 0 && busy > .08 && busy < .75), dt); h.glow.position.set(h.x, h.y + 1.2, h.z); h.glow.material.opacity = h.charge > .15 ? Math.min(.9, h.charge) : 0;
  if (h.speed > 5 && G.dust && Math.random() < 9 * dt) spray(h.x, h.y + .1, h.z, G.dust, 1, 1, { up: 1, life: .4 }); if (lamp) lamp.position.set(h.x, h.y + 4, h.z + 1.5);
}
function aim(ix, iz, mag) { // the foe you most likely mean: near, and roughly where you are pushing
  let b = null, best = 9; for (const f of G.foes) { if (f.dead || f.off) continue; const d = dist(f, hero) - f.r; if (d > 4.4) continue; const a = Math.atan2(f.x - hero.x, f.z - hero.z), off = Math.abs(angDiff(a, mag > .2 ? Math.atan2(ix, iz) : hero.yaw)); if (d > 1.6 && off > 1.5) continue; const v = d + off * 1.1; if (v < best) { best = v; b = f; } } return b;
}

/* ---------- foes ---------- */
const FLASH = new T.MeshBasicMaterial({ color: '#fff' });
const KIND = {
  wolf: { hp: 2, r: .55, speed: 6.2, make: o => wolf(o), wind: .55, near: 4.8, lunge: .42, lungeV: 13, rest: 1.1, dmg: 1 },
  goblin: { hp: 2, r: .45, speed: 4.4, make: o => person({ skin: '#7fa05a', top: '#5a4632', trim: '#8a6a3a', legs: '#4a3a2a', boots: '#2e241c', hair: null, ears: 1, eyes: '#ffe45c', mean: 1, size: .82, club: 1, ...o }), wind: .5, near: 2.1, lunge: .2, lungeV: 7, rest: .9, dmg: 1 },
  trooper: { hp: 3, r: .5, speed: 5, make: o => person({ skin: '#e9e4df', top: '#1d1b22', trim: '#c5283d', legs: '#15141a', boots: '#0d0c10', helm: '#26232c', mean: 1, eyes: '#ff3b4e', blade: .9, bladeCol: '#ff6473', ...o }), wind: .5, near: 2.5, lunge: .24, lungeV: 9, rest: .8, dmg: 1 },
  fade: { hp: 16, r: .5, speed: 6.4, make: o => person({ skin: '#f2efec', top: '#15131a', trim: '#e3e3ea', legs: '#101014', boots: '#08080a', mean: 1, eyes: '#101014', blade: 1.25, cape: '#2a0f18', size: 1.1, ...o }), wind: .42, near: 3.8, lunge: .26, lungeV: 15, rest: .5, dmg: 1, combo: 3 },
  drone: { hp: 1, r: .6, speed: 3.6, make: () => { const g = new T.Group(), body = pivot(g, 0, 1.5, 0); body.add(solid([[bl(.42, 0, 0, 0, 1, .85, 1), '#f0f3fa'], [new T.TorusGeometry(.56, .07, 6, 20).rotateX(Math.PI / 2), '#7b5cff'], [cy(.03, .03, .4, 0, .5, 0), '#39405a']])); at(new T.Mesh(new T.SphereGeometry(.17, 10, 8), GLOW('#ff4fa0')), 0, 0, .34, body); return { root: g, body }; }, fly: true, rest: 2.2, near: 9 }
};
function foe(kind, x, z, o = {}) { const k = KIND[kind], m = k.make(o.look || {}), f = { kind, k, x, z, y: 0, yaw: Math.random() * 6, hp: o.hp || k.hp, r: k.r, m, st: 'chase', t: .3 + Math.random() * .8, sp: 0, vx: 0, vz: 0, orbit: Math.random() < .5 ? 1 : -1, sh: shade(k.r), flash: 0, ...o }; f.max = f.hp; f.y = G.H(x, z); G.scene.add(m.root); f.parts = []; m.root.traverse(q => { if (q.isMesh && [TOON, METAL, BODY, FUR, BLADE].includes(q.material)) { q.kept = q.material; f.parts.push(q); } }); G.foes.push(f); return f; }
function damage(f, n) {
  if (f.guard) { SOUND.play('pop'); float(f.guard, f.x, f.y + 2.6, f.z); return; } f.hp -= n; f.flash = .1; stopT = Math.max(stopT, .045); shake = Math.max(shake, .16); SOUND.play('hit'); const a = Math.atan2(f.x - hero.x, f.z - hero.z); if (!f.boss) { f.vx = Math.sin(a) * 9; f.vz = Math.cos(a) * 9; if (f.kind !== 'fade' || f.st === 'rest') { f.st = 'hurt'; f.t = .28; } } spray(f.x, f.y + 1, f.z, ['#fff3c4', '#ffb84d', '#fff'], 10, 5);
  if (f.hp <= 0) { f.dead = .001; S.foes++; SOUND.play('pop'); spray(f.x, f.y + .8, f.z, f.gore || ['#cfd6e8', '#7d869e', '#fff'], 20, 5, { life: .7, size: 1.5 }); if (f.last) float(f.last, f.x, f.y + 1.8, f.z, 'bark', f.name); if (f.onDie) f.onDie(f); else if (!f.boss && Math.random() < (hero.hp <= 2 ? .6 : .25)) drop(f.x, f.z); }
}
function drop(x, z) { const g = new T.Group(); g.add(solid([[bx(.72, .42, .2), '#101a2b'], [bx(.56, .26, .24), '#48dcf0']])); g.add(halo('#48dcf0', 1.6, .55)); G.scene.add(g); let t = 0; G.ticks.push(dt => { t += dt; g.position.set(x, G.H(x, z) + .7 + Math.sin(t * 3) * .1, z); g.rotation.y = t * 2; if (Math.hypot(hero.x - x, hero.z - z) < 1.1) { heal(1); t = 99; } if (t > 14) { G.scene.remove(g); return true; } }); }
function stepFoes(dt) {
  const winding = G.foes.filter(f => !f.dead && (f.st === 'wind' || f.st === 'strike')).length; let slots = 2 - winding;
  for (const f of G.foes) {
    const k = f.k; f.flash -= dt; for (const p of f.parts) { const mat = f.flash > 0 ? FLASH : p.kept; if (p.material !== mat) p.material = mat; }
    if (f.dead) { f.dead += dt; const s = Math.max(0, 1 - f.dead * 3.4); f.m.root.scale.setScalar(s || .001); f.sh.visible = false; continue; }
    if (f.brain) { f.brain(f, dt); placeFoe(f, dt); continue; }
    const d = dist(f, hero), to = Math.atan2(hero.x - f.x, hero.z - f.z); f.t -= dt; let sp = 0, dir = to; const idle = G.lock || hero.dead || f.asleep;
    if (f.asleep && !G.lock && d < (f.sight || 9) && (!f.sees || f.sees(f))) { f.asleep = false; if (f.cry) float(f.cry, f.x, f.y + 2.1, f.z, 'bark', f.name); }
    if (idle) { if (f.st === 'wind' || f.st === 'strike') { f.st = 'chase'; f.t = .6; } }
    else if (f.st === 'hurt') { f.x += f.vx * dt; f.z += f.vz * dt; f.vx *= .88; f.vz *= .88; if (f.t <= 0) { f.st = 'chase'; f.t = .25; } }
    else if (k.fly) { if (f.top !== undefined) { /* keeps to the top of the screen, where it can be seen coming */ const x = hero.x + f.top - f.x, z = hero.z - 5.6 - f.z, q = Math.hypot(x, z), v = Math.min(q * 2, q > 9 ? 7 : 3.3) * dt / (q || 1); f.x += x * v; f.z += z * v; } else { sp = d > 7 ? k.speed : d < 4.5 ? -k.speed : 0; f.x += Math.cos(to) * f.orbit * dt * 1.6; f.z -= Math.sin(to) * f.orbit * dt * 1.6; } if (f.t <= 0 && d < 13) { f.t = k.rest + Math.random(); SOUND.play('shot'); shot({ x: f.x, y: f.y + 1.4, z: f.z, vx: Math.sin(to) * 7.5, vz: Math.cos(to) * 7.5, col: '#ff4fa0', word: f.word }); if (f.word) float(f.word, f.x, f.y + 2.5, f.z, 'bark', 'Hype drone'); } }
    else if (f.st === 'chase') { if (d > k.near) sp = k.speed; else { sp = k.speed * .38; dir = to + f.orbit * 1.5; if (d < k.near * .6) dir = to + Math.PI; } if (f.t <= 0 && d < k.near + .6 && slots > 0) { slots--; f.st = 'wind'; f.t = k.wind; f.n = k.combo || 1; } }
    else if (f.st === 'wind') { if (f.t > .12) f.yaw += angDiff(to, f.yaw) * ease(12, dt); if (f.t <= 0) { f.st = 'strike'; f.t = k.lunge; f.dir = f.yaw; SOUND.play('swing'); } }
    else if (f.st === 'strike') { f.x += Math.sin(f.dir) * k.lungeV * dt; f.z += Math.cos(f.dir) * k.lungeV * dt; if (d < f.r + .85) hurt(k.dmg, f, f.bite); if (f.t <= 0) { if (--f.n > 0) { f.st = 'wind'; f.t = .24; } else { f.st = 'rest'; f.t = k.rest * (.8 + Math.random() * .5); } } }
    else if (f.st === 'rest' && f.t <= 0) { f.st = 'chase'; f.t = .2 + Math.random() * .7; f.orbit *= Math.random() < .5 ? -1 : 1; }
    f.sp = lerp(f.sp, sp, ease(9, dt)); if (Math.abs(f.sp) > .05 && f.st === 'chase') { f.x += Math.sin(dir) * f.sp * dt; f.z += Math.cos(dir) * f.sp * dt; } if (['chase', 'rest'].includes(f.st) && !idle) f.yaw += angDiff(f.st === 'chase' && d > k.near ? dir : to, f.yaw) * ease(8, dt);
    for (const g of G.foes) if (g !== f && !g.dead && !g.off) { const dx = f.x - g.x, dz = f.z - g.z, q = Math.hypot(dx, dz), m = f.r + g.r + .25; if (q < m && q > .01) { f.x += dx / q * (m - q) * .4; f.z += dz / q * (m - q) * .4; } }
    placeFoe(f, dt);
  }
  G.foes = G.foes.filter(f => { if (f.dead > .5) { G.scene.remove(f.m.root); G.scene.remove(f.sh); return false; } return true; });
}
function placeFoe(f, dt) {
  if (!f.free) collide(f, f.r); f.y = G.H(f.x, f.z) + (f.lift || 0); f.m.root.position.set(f.x, f.y, f.z); f.m.root.rotation.y = f.yaw; f.sh.position.set(f.x, G.H(f.x, f.z) + .05, f.z); const k = f.k, sp = f.st === 'chase' || f.brain ? Math.abs(f.sp) : 0;
  if (f.kind === 'wolf') { poseWolf(f.m, dt, { speed: sp, crouch: f.st === 'wind' ? 1 : 0, leap: f.st === 'strike' ? 1 - f.t / k.lunge : f.leap || 0, howl: f.howl }); f.m.eyes.forEach(e => e.scale.setScalar(f.st === 'wind' ? 1.7 : 1)); }
  else if (f.kind === 'drone') { f.m.body.position.y = 1.5 + Math.sin(G.t * 3 + f.orbit) * .2; f.m.body.rotation.y = G.t; f.m.body.rotation.y = 0; }
  else if (!f.posed) posePerson(f.m, dt, { speed: sp, wind: f.st === 'wind' ? 1 : 0, attack: f.st === 'strike' ? { q: 1 - Math.max(0, f.t) / k.lunge, side: 1 } : null });
}
const alive = () => G.foes.filter(f => !f.dead).length;
function stepShots(dt) {
  if (talk.open) return; // everything in the air waits for the end of the sentence
  for (const s of G.shots) { s.life -= dt; s.x += s.vx * dt; s.z += s.vz * dt; s.y += (s.vy || 0) * dt; s.m.position.set(s.x, s.y, s.z); if (Math.hypot(s.x - hero.x, s.z - hero.z) < .65 && Math.abs(s.y - hero.y - 1) < 1.3 && s.life > 0) { if (hurt(s.dmg, s)) s.life = 0; } if (G.wall && G.wall(s.x, s.z)) s.life = 0; }
  G.shots = G.shots.filter(s => s.life > 0 || (G.scene.remove(s.m), false));
  for (const m of G.marks) { m.t += dt; const q = Math.min(1, m.t / m.T); m.b.scale.set(q, 1, q); if (m.t >= m.T) { m.fn(m); G.scene.remove(m.g); m.off = true; } } G.marks = G.marks.filter(m => !m.off);
}

/* ---------- camera ---------- */
// inside a closed room the camera stops at the wall and climbs instead, so it never ends up behind it
function keepIn() {
  const x = hero.x, z = hero.z, dx = P3.x - x, dz = P3.z - z, in1 = t => G.ring(x + dx * t, z + dz * t) <= 0; let t = 0, hi = 1;
  if (in1(0)) for (let i = 0; i < 12; i++) { const m = (t + hi) / 2; if (in1(m)) t = m; else hi = m; } P3.x = x + dx * t; P3.z = z + dz * t; P3.y += (1 - t) * V.dist * .55; const q = Math.max(t, .25); L3.x = x + (L3.x - x) * q; L3.z = z + (L3.z - z) * q; // close in, look at the hero rather than past them
}
function stepCam(dt) {
  const tall = cam.aspect < 1, far = tall ? 1.22 : 1; let fov = V.fov + (tall ? 12 : 0), k = 9;
  if (V.shot) { P3.copy(V.shot.pos); L3.copy(V.shot.look); if (tall && !V.shot.exact) P3.sub(L3).multiplyScalar(1.35).add(L3); k = V.shot.k || 2.2; fov = V.shot.fov || fov; }
  else { const e = V.cut ? 1 : ease(8, dt); V.x = lerp(V.x, hero.x, e); V.y = lerp(V.y, hero.y, V.cut ? 1 : ease(4, dt)); V.z = lerp(V.z, hero.z, e); const f = Math.sin(V.yaw), c = Math.cos(V.yaw), d = V.dist * far, a = V.ahead; L3.set(V.x - f * a, V.y + V.up, V.z - c * a); P3.set(L3.x + f * d * Math.cos(V.pitch), L3.y + d * Math.sin(V.pitch), L3.z + c * d * Math.cos(V.pitch)); if (V.floor) P3.y = Math.max(P3.y, G.H(P3.x, P3.z) + 1.5); }
  if (G.ring && !V.shot && G.ring(P3.x, P3.z) > 0) keepIn();
  const e = V.cut || (V.shot && V.shot.cut) ? 1 : ease(k, dt); if (V.shot) V.shot.cut = false; V.cut = false; camP.lerp(P3, e); camL.lerp(L3, e); cam.position.copy(camP); shake = Math.max(0, shake - dt * 1.4); if (shake && !STILL) { cam.position.x += (Math.random() - .5) * shake * .7; cam.position.y += (Math.random() - .5) * shake * .7; }
  cam.lookAt(camL); if (Math.abs(cam.fov - fov) > .05) { cam.fov = lerp(cam.fov, fov, e); cam.updateProjectionMatrix(); } if (dome) dome.position.copy(cam.position);
  if (sun.castShadow) { sun.target.position.set(hero.x, hero.y, hero.z - 5); } else sun.target.position.set(0, 0, 0); still(sun); sun.position.copy(sun.target.position).add(G.sunDir.clone().normalize().multiplyScalar(34));
}
// the light moves with the hero in whole shadow pixels, so the edges of shadows hold still
const SX = V3(), SY = V3(), SZ = V3();
function still(s) { if (!s.castShadow) return; const c = s.shadow.camera, px = (c.right - c.left) / s.shadow.mapSize.x, t = s.target.position; SZ.copy(G.sunDir).normalize(); SX.set(0, 1, 0).cross(SZ).normalize(); SY.crossVectors(SZ, SX); const a = t.dot(SX), b = t.dot(SY); t.addScaledVector(SX, Math.round(a / px) * px - a).addScaledVector(SY, Math.round(b / px) * px - b); }
const look = (px, py, pz, lx, ly, lz, o = {}) => { V.shot = { pos: V3(px, py, pz), look: V3(lx, ly, lz), ...o }; }; const unlook = cut => { V.shot = null; if (cut) V.cut = true; };

/* ---------- HUD ---------- */
let shown = FULL;
function hudHearts() {
  const q = clamp(hero.hp, 0, FULL), up = q > shown + .3; let b = ''; for (let i = 0; i < FULL; i++) b += `<i class="${up && i >= Math.floor(shown + .02) && i < q ? 'up' : ''}"><b style="width:${clamp(q - i, 0, 1) * 100}%"></b></i>`; shown = q; $('hearts').style.display = (S.ch === 2 && S.stage === 3) || (S.ch === 4 && S.stage === 5) ? 'none' : ''; // nothing drains it in the races
  $('hearts').innerHTML = `<div id="grit" class="${q < 1.01 ? 'hot' : ''}"><span>Resilience</span><div>${b}</div></div>`; $('hearts').setAttribute('aria-label', `Resilience ${Math.round(q / FULL * 100)} percent`);
}
function bossBar(name, f) { $('boss').hidden = !name; if (name) { $('bn').textContent = name; G.boss = f; } else G.boss = null; }
let lastLabel = '';
function hud() {
  LINE.step();
  if (G.boss) $('bf').style.width = clamp(G.boss.hp / G.boss.max, 0, 1) * 100 + '%'; const a = !G.lock && !hero.dead && G.mode === 'play' ? nearAct() : null, f = a && !a.force && nearestFoe(4.5), l = a && !f ? a.label : '';
  if (l !== lastLabel) { lastLabel = l; $('atk').textContent = l || 'Strike'; $('atk').classList.toggle('act', !!l); $('prompt').hidden = !l; $('pl').textContent = l; }
  if (l) { PV.set(a.x, G.H(a.x, a.z) + (a.h || 2.4), a.z).project(cam); $('prompt').style.transform = `translate(${clamp((PV.x + 1) / 2 * innerWidth, 70, innerWidth - 70)}px,${clamp((1 - PV.y) / 2 * innerHeight, 90, innerHeight - 60)}px) translate(-50%,-100%)`; }
}
function meter(label, q, cls = '') { const m = $('meter'); if (label == null) { m.hidden = true; return; } m.hidden = false; m.className = cls; $('ml').textContent = label; $('mf').style.width = clamp(q, 0, 1) * 100 + '%'; }
/* seven seconds with nothing new: one small gold arrow by the hero's feet, and the goal line says the next step.
   G.next is set by the chapters you explore: { x, z, say, via } or a function that gives one (via: walk this way first, round a wall).
   Any progress puts it away. Getting nearer the goal keeps it from showing. Never in talk, near an enemy, in a race, a flight or a fight. */
const HINT = {
  t: 0, on: false, since: 0, key: '', best: 1e9, m: null, a: 0,
  off() { this.t = 0; this.on = false; this.best = 1e9; LINE.hint = ''; },
  mesh() { const q = new T.Shape(); q.moveTo(0, .5); q.lineTo(.36, -.22); q.lineTo(0, -.04); q.lineTo(-.36, -.22); q.closePath(); const g = new T.ShapeGeometry(q).rotateX(-Math.PI / 2), M = (c, k, y) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthTest: false, depthWrite: false, side: T.DoubleSide, fog: false, toneMapped: false })); m.scale.setScalar(k); m.position.y = y; m.renderOrder = 4 + y * 100; return m; }, o = new T.Group(); o.add(M('#3a2408', 1.32, 0), M('#ffc23d', 1, .01)); return o; },
  step(dt) {
    if (G.mode !== 'play' || G.lock || hero.dead || talk.open || G.rail) { this.show(0, dt); return; }
    const n = typeof G.next === 'function' ? G.next() : G.next, key = G.run + LINE.full + LINE.count; if (!n) { this.off(); this.show(0, dt); return; }
    const d = n.far ?? Math.hypot(n.x - hero.x, n.z - hero.z); if (key !== this.key) { this.key = key; this.off(); } if (nearestFoe(7)) { this.show(0, dt); return; }
    if (!this.on) { if (d < this.best - 5) { this.best = d; this.t = 0; } else if (this.best > 1e8) this.best = d; if ((this.t += dt) >= 7) { this.on = true; this.since = G.t; } }
    LINE.hint = this.on && G.t - this.since < 6 ? n.say : ''; const v = n.via || n, dx = v.x - hero.x, dz = v.z - hero.z; this.show(this.on && d > 2.6 ? 1 : 0, dt, Math.atan2(dx, dz));
  },
  show(q, dt, yaw) {
    if (!this.m) { if (!q) return; this.m = this.mesh(); } const m = this.m; if (q && m.parent !== G.scene) { G.scene.add(m); this.a = 0; m.rotation.y = yaw + Math.PI; } this.a += (q - this.a) * ease(q ? 5 : 9, dt); m.visible = this.a > .02; m.children.forEach((c, i) => c.material.opacity = this.a * (i ? 1 : .55)); if (!q) { if (!m.visible) return; } else m.rotation.y += angDiff(yaw + Math.PI, m.rotation.y) * ease(8, dt);
    const f = m.rotation.y + Math.PI, x = hero.x + Math.sin(f) * 1.75, z = hero.z + Math.cos(f) * 1.75; m.position.set(x, Math.max(G.H(x, z), hero.y - .5) + .22, z);
  }
};
function count(t) { LINE.count = t || ''; LINE.step(); }

/* ---------- running a chapter ---------- */
const CH = [];
function start(ch, st = 0) {
  G.run++; document.body.classList.remove('wheel'); SLAM.off(); SCAN.off(); renderer.toneMappingExposure = 1.12; waits = []; talk.hide(); G.lock = 0; wipe(); Object.assign(G, { foes: [], solids: [], acts: [], shots: [], marks: [], ticks: [], H: () => 0, block: null, ring: null, wall: null, slow: 0, pace: 1, rail: null, next: null, noSword: false, dust: null, boss: null }); floats.forEach(f => f.e.remove()); floats.length = 0; quote.clear(); $('hud').classList.remove('low'); bossBar(null); meter(null); count(''); for (const b of [$('atk'), $('roll')]) { delete b.dataset.word; b.hidden = false; } $('roll').classList.remove('empty', 'pic'); $('map').className = ''; SOUND.engine(0, false); $('map').hidden = true; $('banner').className = ''; Object.assign(V, { yaw: 0, pitch: .62, dist: 11, fov: 50, up: 1.1, ahead: 1.5, shot: null, cut: true, floor: false }); cam.up.set(0, 1, 0);
  HINT.off(); S.ch = ch; S.stage = st; S.best = Math.max(S.best, ch); if (G.mode !== 'title') save(); const c = CH[ch]; c.build(st); hudHearts(); goal(''); $('chap').textContent = c.name; c.tick && G.ticks.push(c.tick); stepCam(.001);
  if (G.mode !== 'title') { G.mode = 'play'; screens(); const f = $('fade'); f.className = 'cut'; void f.offsetWidth; f.className = ''; c.script(st); }
}
function checkpoint(st) { S.stage = st; save(); }
async function nextChapter() { S.ch++; S.stage = 0; save(); await fade(true); start(S.ch, 0); }
function screens() { document.body.dataset.mode = G.mode; if (G.mode === 'title') titleText(); if (G.mode === 'dead') $('again').focus({ preventScroll: true }); if (G.mode === 'paused') $('aim').textContent = [LINE.count, LINE.full].filter(Boolean).join('. '), $('jump2').hidden = $('jump').hidden, $('jump2').textContent = $('jump').textContent, TRAIL.show(), $('resume').focus({ preventScroll: true }); }
function pause() { if (G.mode !== 'play') return; G.mode = 'paused'; SOUND.quiet(true); screens(); }
function resume() { if (G.mode !== 'paused') return; G.mode = 'play'; SOUND.quiet(false); for (const k in keys) keys[k] = 0; screens(); document.activeElement && document.activeElement.blur(); }

function step(dt) {
  readInput(); if (stopT > 0) { stopT -= dt; dt *= .08; } if (G.slow > 0) { G.slow -= dt; dt *= .38; } document.body.classList.toggle('slow', G.slow > 0 && !G.rail);
  G.t += dt; if (G.mode === 'play') S.time += dt; stepWaits();
  if (G.rail) G.rail(dt); else { stepHero(dt); stepFoes(dt); stepShots(dt); }
  const run = G.run; for (const f of [...G.ticks]) { const gone = f(dt); if (G.run !== run) break; if (gone) G.ticks = G.ticks.filter(q => q !== f); }
  input.atk = input.roll = false; stepBits(dt); stepCam(dt); stepFloats(dt, cam); HINT.step(dt); hud(); skipButtons(dt);
}
let sizeW = 0, sizeH = 0;
function resize() { const w = $('view').clientWidth, h = $('view').clientHeight; if (!w || !h) return; sizeW = w; sizeH = h; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * quality); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
/* ---------- skipping: a scene plays out at once, unseen; a story chapter can be left for the next piece of action ---------- */
const STORY = { '1.0': ['Skip to the tunnels', 1, 1], '2.0': ['Skip to the maze', 2, 1], '2.1': ['Skip to the carts', 2, 3], '3.0': ['Skip to the flight', 3, 1], '4.0': ['Skip to the race', 4, 5], '4.6': ['Skip to the duel', 4, 2], '4.1': ['Skip to the duel', 4, 2] };
let skipping = false, sceneT = 0;
const inScene = () => G.mode === 'play' && G.lock > 0 && !talk.choice && !hero.dead && $('atk').dataset.word !== 'Endure';
async function skipScene() {
  if (skipping || !inScene()) return; skipping = true; SOUND.hush = true; const run = G.run;
  try { for (let i = 0; i < 1600 && inScene() && G.run === run; i++) { if (talk.open) talk.close(0); else step(.05); for (let k = 0; k < 6; k++) await null; } } finally { skipping = false; SOUND.hush = false; }
  if (G.run === run) { V.cut = true; $('banner').className = ''; } sceneT = 0; skipButtons(0);
}
function skipButtons(dt) {
  sceneT = inScene() ? sceneT + dt : 0; const s = G.mode === 'play' && !hero.dead && STORY[S.ch + '.' + S.stage], j = $('jump'); $('skip').hidden = sceneT < .35; document.body.classList.toggle('scene', sceneT >= .35); if (s) j.textContent = s[0]; j.hidden = !s; const fly = G.mode === 'play' && !hero.dead && S.ch === 3 && S.stage === 2 && FLIGHT.canyon; $('flip').hidden = !fly; document.body.classList.toggle('skips', !!s || fly || sceneT >= .35);
}

let last = 0, slowT = 0, seenT = 0, grade = 0, fineT = 0, retry = 12;
// a device that can't keep up gets fewer pixels, a step at a time, in place of a slow game. When it has kept up for a while it gets them back; if that was too much, it waits longer before the next try.
const GRADES = [[1, 1], [.85, 1], [.7, 1], [.7, 0], [.55, 0]];
function setGrade(i) { grade = i; quality = GRADES[i][0]; FILM.want(!!GRADES[i][1]); resize(); seenT = slowT = fineT = 0; }
function tuneQuality(dt) {
  if (G.lock) return; seenT += dt; if (dt > 1 / 40) slowT += dt; if (seenT < 2.5) return; const slow = slowT / seenT; seenT = slowT = 0;
  if (slow > .5) { if (grade < GRADES.length - 1) { if (fineT < 0) retry = Math.min(240, retry * 2); setGrade(grade + 1); } return; }
  fineT += 2.5; if (grade && slow < .06 && fineT > retry) { setGrade(grade - 1); fineT = -10; } // below zero: still on trial after a step up
}
function loop(now) { requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if ($('view').clientWidth !== sizeW || $('view').clientHeight !== sizeH) resize(); /* phones report a turn before the page has its new shape, so look for ourselves */ if (JQ.hold || skipping || G.mode === 'paused') return; tuneQuality(dt); step(dt); SOUND.tick(); FILM.draw(G.scene, cam); }

/* ---------- title and menus ---------- */
function titleText() {
  const went = S.ch > 0 || S.stage > 0; $('go').textContent = went ? 'Continue' : S.done ? 'Play again' : 'Begin the quest'; $('fresh').hidden = !went; TRAIL.show(); PICK.show();
}
function toTitle() { SOUND.quiet(false); SOUND.music(null); const c = S.ch, s = S.stage; G.mode = 'title'; start(0, 9); S.ch = c; S.stage = s; screens(); }
async function boot() {
  try { renderer = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); } catch { $('fail').hidden = false; $('title').style.display = 'none'; return; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.info.autoReset = true; FILM.init(); cam = new T.PerspectiveCamera(50, 1, .1, 900); addEventListener('resize', resize); resize(); bindTouch(); TRAIL.watch(); PICK.build();
  $('go').onclick = () => { if (S.done && !S.ch && !S.stage) return $('fresh').onclick(); SOUND.init(); G.mode = 'play'; start(S.ch, S.stage); }; $('fresh').onclick = () => { SOUND.init(); const b = S.best, h = S.hero; S = FRESH(); S.best = b; S.hero = h; G.mode = 'play'; start(0, 0); };
  $('pause').onclick = pause; $('flip').onclick = () => { $('flip').blur(); STICK.flip(); }; $('flip2').onclick = () => STICK.flip(); STICK.label(); $('resume').onclick = resume; $('skip').onclick = () => { $('skip').blur(); skipScene(); }; $('jump').onclick = () => { const s = STORY[S.ch + '.' + S.stage]; $('jump').blur(); if (s && !skipping) start(s[1], s[2]); }; $('jump2').onclick = () => { resume(); $('jump').onclick(); }; $('quit').onclick = toTitle; $('again').onclick = () => { G.mode = 'play'; start(S.ch, S.stage); }; $('dquit').onclick = toTitle; $('equit').onclick = toTitle; const mt = () => { $('mute').textContent = SOUND.muted ? 'Sound off' : 'Sound on'; $('mute').setAttribute('aria-pressed', SOUND.muted); }; $('mute').onclick = () => { SOUND.toggle(); mt(); }; mt();
  // signs and banners are painted once, so give the lettering a moment to arrive
  try { await Promise.race([Promise.all(['400 40px "DM Serif Display"', '800 40px "Nunito Sans"', '500 40px "Nunito Sans"'].map(f => document.fonts.load(f)).concat(LOGOS.img.decode(), KERNEL.ready(), OFFICE.ready())), new Promise(r => setTimeout(r, 1500))]); } catch { /* the fallback faces will do */ }
  const s = { ch: S.ch, stage: S.stage }; start(0, 9); S.ch = s.ch; S.stage = s.stage; screens(); requestAnimationFrame(loop);
}
const JQ = { hold: false, step, G, V, get S() { return S; }, get hero() { return hero; }, start: (c, s) => { G.mode = 'play'; start(c, s); }, draw: () => FILM.draw(G.scene, cam) };
