/* The flight and the landing. The waves, the sight that locks on, the crates and the heavy at the end come from the
   Flight Deck arcade, with the Ghost Fleet from fleet.js. Here all of it is solid 3D, and the last leg comes down on Dune.
   The ship stays near z = 0 the whole time and the world slides past it, toward +z. */
const FLIGHT = (() => {
  const SPOT = -36, FAR = -170;                        // where a wave bends toward you, and where it appears
  const CREW = {
    drone: { ship: 'egg', size: 1.35, w: 6, hp: 1, speed: 40, sway: .9 },
    dart: { ship: 'beetle', size: 1.35, w: 7, hp: 1, speed: 56, sway: .7 },
    gunship: { ship: 'gunship', size: 1.3, w: 13, hp: 6, speed: 44, sway: .8, reload: 1.5, stay: 5 },
    heavy: { ship: 'moon', size: 1.05, w: 21, hp: 80, speed: 40, sway: 1.8, reload: 1.35, stay: 1e9 }
  };
  const BARKS = ['We loved meeting you!', 'Circling back soon!', 'Any day now!', 'Still finalizing!', 'Great question!', 'You are top of mind!'];
  let f;
  const tall = () => cam.aspect < 1, rand = (a, b) => a + Math.random() * (b - a), side = () => Math.random() < .5 ? -1 : 1, one = a => a[Math.random() * a.length | 0];
  const add = (m, x, y, z) => at(m, x, y, z, G.scene);

  /* ---------- the ship, shared by both legs ---------- */
  function fresh(st) {
    const m = ship(); m.rotation.y = Math.PI; m.scale.setScalar(.9); m.flames.forEach(q => q.visible = true); G.scene.add(m);
    f = { st, m, x: 0, y: st === 2 ? 14 : 0, vx: 0, vy: 0, t: 0, cy: st === 2 ? 12 : 0, fuel: 1, dry: 0, gun: 0, triple: 0, foes: [], queue: [], clock: 0, things: [], shots: [], fire: [], down: 0, chain: 0, rocks: 0, chipT: 1, over: false, lock: null, v: 48, d: 0, mode: 'fly' };
    makeHero(0, 0, Math.PI); hero.show = false; hero.m.root.visible = false; hero.hp = maxHearts(); hero.ghost = true;
    const ring = (r, w, c, n = 32) => new T.Mesh(new T.RingGeometry(r - w, r, n), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .9, depthTest: false, depthWrite: false, fog: false, side: T.DoubleSide }));
    f.sight = new T.Group(); f.sight.add(ring(1.5, .16, '#ffe08a')); for (let i = 0; i < 4; i++) { const b = ring(.2, .2, '#ffe08a', 4); b.position.set(Math.cos(i * Math.PI / 2) * 1.5, Math.sin(i * Math.PI / 2) * 1.5, 0); f.sight.add(b); } f.sight.renderOrder = 9; f.sight.visible = false; G.scene.add(f.sight);
    f.mark = ring(1, .1, '#ff5a4a', 4); f.mark.visible = false; f.mark.renderOrder = 9; G.scene.add(f.mark); if (st === 1) fleet.ready(); f.glow = halo('#5fdcff', 9, 0); G.scene.add(f.glow); G.rail = steer; if (st === 1) $('atk').dataset.word = 'Fire'; else $('atk').hidden = true;
  }
  function steer(dt) {
    rider(dt); const T1 = tall(), on = !G.lock && !hero.dead && f.mode === 'fly' ? 1 : 0, m = f.m; if (f.mode === 'hover' || f.mode === 'down') hover(dt);
    else {
      const lx = f.st === 2 ? (T1 ? 9 : 13) : (T1 ? 6 : 11), lo = f.st === 2 ? 3 : -5.4, hi = f.st === 2 ? 21 : 5.4;
      f.vx = lerp(f.vx, input.x * on * 16, ease(6.5, dt)); f.vy = lerp(f.vy, input.y * on * 12, ease(6.5, dt)); f.x = clamp(f.x + f.vx * dt, -lx, lx); f.y = clamp(f.y + f.vy * dt, lo, hi);
      if (hero.dead) f.y -= hero.dead * 6 * dt; const roll = hero.roll > 0 ? (1 - hero.roll / .5) * TAU * (f.vx < 0 ? -1 : 1) : 0;
      m.position.set(f.x, f.y, 0); m.rotation.set(-f.vy * .032, Math.PI, f.vx * .05 + roll, 'YXZ'); const k = f.st === 2 ? .8 : .55, c = f.cy; if (!V.shot || !V.shot.held) look(f.x * .62, c + (f.y - c) * k + 3.4, T1 ? 15 : 12, f.x * .74, c + (f.y - c) * (k + .14) + .6, -15, { k: 9, exact: 1, fov: 62 + (f.rush || 0) * 8 });
      f.sight.position.set(f.x + f.vx * .85, f.y + f.vy * .8, SPOT); f.sight.visible = !!on && f.st === 1; f.sight.scale.setScalar(f.lock ? .8 : 1.15);
    }
    hero.x = f.x; hero.y = f.y - 1; hero.z = 0; m.visible = !(hero.safe > 0 && !hero.dead && Math.sin(G.t * 38) > .3); m.sides.forEach((w, i) => w.rotation.z = lerp(w.rotation.z, (i ? 1 : -1) * (f.mode === 'hover' ? .16 : -clamp(f.vy, -8, 8) * .008), ease(5, dt))); m.flames.forEach(q => q.scale.set(1, 1, (f.burn ?? 1) * (.8 + Math.random() * .5))); f.glow.position.copy(m.position); f.glow.material.opacity = f.triple > 0 ? .25 + Math.sin(G.t * 9) * .1 : 0;
  }

  /* ---------- waves ---------- */
  function path(charge) { const w = tall() ? 9 : 20, h = f.st === 2 ? 5 : 7; return { a: [rand(-1, 1) * 46, f.cy + rand(4, 24)], b: [rand(-1, 1) * w, f.cy + rand(-.5, 1) * h], c: charge ? null : [side() * rand(9, 20), f.cy + rand(-4, 12)] }; }
  function wave(list) { // each entry: [seconds, kind]
    f.clock = 0; f.queue = []; for (const [t, kind] of list) { const p = path(false), step = tall() ? 5 : 7; if (kind === 'drone') for (let k = -2; k <= 2; k++) f.queue.push({ t: t + Math.abs(k) * .16, kind, p, ox: k * step, oy: -Math.abs(k) * .9 }); else if (kind === 'dart') for (let k = 0; k < 3; k++) f.queue.push({ t: t + k * .5, kind, p: path(Math.random() < .6), ox: 0, oy: 0 }); else f.queue.push({ t, kind, p: kind === 'heavy' ? { a: [side() * 40, 24], b: [0, 5], c: [0, 5] } : p, ox: 0, oy: 0 }); } f.queue.sort((a, b) => a.t - b.t);
    return until(() => !f.queue.length && !f.foes.length && !hero.dead);
  }
  function spawn(q) {
    const k = CREW[q.kind], m = fleet(k.ship, k.size), o = { ...q, k, m, hp: k.hp, max: k.hp, x: q.p.a[0], y: q.p.a[1], z: FAR, mx: 0, my: 0, roll: 0, age: rand(0, 6), stay: k.stay || 0, timer: rand(.6, 1.4), flash: 0 }; m.rotation.order = 'YXZ'; add(m, o.x, o.y, o.z); f.foes.push(o);
    if (q.kind === 'heavy') { meter(null); bossBar('The Applicant Tracker', o); } else if (Math.random() < (q.kind === 'gunship' ? 1 : .22)) float(one(BARKS), o.x * .4, f.cy + 5, SPOT, 'bark', 'Ghost Fleet'); return o;
  }
  function stepFoes(dt) {
    f.clock += dt; while (f.queue.length && f.queue[0].t <= f.clock) spawn(f.queue.shift());
    for (const o of f.foes) {
      const k = o.k, heavy = o.kind === 'heavy'; o.age += dt; o.flash -= dt; const hold = o.stay > 0 && o.z >= SPOT; if (hold) o.stay -= dt; else o.z += k.speed * dt * (o.z < -95 ? 2 : 1);
      if (!o.p.c) { if (o.z > -60 && !o.end) o.end = [f.x, f.y]; } const c = o.p.c || o.end || o.p.b, far = o.z < SPOT, q = far ? smooth(FAR, SPOT, o.z) : smooth(SPOT, 0, o.z), A = far ? o.p.a : o.p.b, B = far ? o.p.b : c, w = k.sway * (.6 + clamp(-o.z / 60, 0, 1) * 1.4), roam = hold ? (heavy ? (tall() ? 5 : 11) : 5) : 0; o.roam = lerp(o.roam || 0, roam, ease(1.5, dt));
      const x = lerp(A[0], B[0], q) + o.ox + Math.sin(o.age * 1.7) * w + Math.sin(o.age * .8) * o.roam, y = lerp(A[1], B[1], q) + o.oy + Math.sin(o.age * 2.1) * w * .5 + Math.sin(o.age * 1.2) * o.roam * .28; o.mx = lerp(o.mx, (x - o.x) / dt, ease(8, dt)); o.my = lerp(o.my, (y - o.y) / dt, ease(8, dt)); o.x = x; o.y = y; o.roll = lerp(o.roll, clamp(-o.mx / 26, -1, 1), ease(5, dt));
      o.m.position.set(x, y, o.z); o.m.rotation.set(clamp(o.my / k.speed, -.6, .6) * .7, Math.PI + clamp(o.mx / k.speed, -.8, .8) * (heavy ? .4 : .8), o.roll * (heavy ? .4 : 1)); o.m.skin.material = o.flash > 0 ? FLASH : TOON; for (const h of o.m.lights) h.material.opacity = .35 + .3 * Math.max(0, 1 - o.timer * 1.6); if (heavy && o.hp < o.max * .5 && Math.random() < dt * 14) spray(o.x + rand(-7, 7), o.y + rand(-4, 5), o.z + 5, ['#ffc93c', '#ff8a2a', '#6a5f5c'], 2, 3, { g: -2, up: 3, size: 3.4, life: 1 });
      if (k.reload && !G.lock && !hero.dead && o.z > -110 && o.z < -18 && (o.timer -= dt) <= 0) { o.timer = k.reload; SOUND.play('shot'); for (const [i, s] of (heavy ? [-5, 5, 0] : [0]).entries()) { const n = o.m.guns[heavy ? i : (o.arm = o.arm ? 0 : 1)] || o.m.guns[0], gx = o.x - n[0] * k.size, gy = o.y + n[1] * k.size, gz = o.z - n[2] * k.size; const T0 = -gz / 46, b = new T.Group(); b.add(new T.Mesh(new T.SphereGeometry(.42, 10, 8), GLOW('#ff5fa8')), halo('#ff4fa0', 3.4, .8)); add(b, gx, gy, gz); f.fire.push({ m: b, vx: (f.x + s - gx) / T0, vy: (f.y - gy) / T0 }); } }
      if (Math.abs(o.z) < 1.8 && Math.abs(o.x - f.x) < k.w * .42 + 1 && Math.abs(o.y - f.y) < 1.7 && hurt(1, null, 'Ghosted')) kill(o); if (o.z > 18) o.off = 1;
    }
    f.foes = f.foes.filter(o => o.off ? (G.scene.remove(o.m), false) : true);
  }
  function kill(o) {
    o.off = 1; f.down++; f.chain++; S.foes++; const big = o.kind === 'heavy'; SOUND.play(big ? 'boom' : 'pop'); spray(o.x, o.y, o.z, ['#fff3c4', '#ffc93c', '#ff8a2a', '#ff5a3c'], big ? 120 : 22, big ? 26 : 13, { g: 0, size: big ? 7 : 4, life: big ? 1.5 : .8, vz: 18 }); count(`Ghosts found: ${f.down}`); if (f.chain % 6 === 0) float(`${f.chain} in a row`, f.x, f.y + 3, -6, 'gold');
    if (big) { bossBar(null); f.queue = []; shake = 1.5; G.slow = .9; return; } if (o.kind === 'gunship') crate(o, hero.hp < maxHearts() ? 'heart' : 'triple'); else if (f.chain % 3 === 0) crate(o, 'chip');
  }
  function crate(o, kind) { const m = kind === 'chip' ? chip('#48f0ff') : kind === 'heart' ? solid([[bl(.7, -.45, .3, 0), '#ff4d62'], [bl(.7, .45, .3, 0), '#ff4d62'], [cn(1, 1.4, 0, -.45, 0, Math.PI), '#ff4d62']]) : solid([[bx(1.7, 1.7, 1.7), '#f7f2e4'], [bx(1.8, .4, 1.8), '#e9b949'], [bx(.4, 1.8, 1.8), '#e9b949']]); m.add(halo(kind === 'heart' ? '#ff8fa0' : '#8fe8ff', 5, .5)); thing({ kind, m, x: o.x, y: o.y, z: o.z, r: 2.9, home: 1 }); }
  const thing = o => { add(o.m, o.x, o.y, o.z); f.things.push(o); return o; };

  /* ---------- guns ---------- */
  function guns(dt) {
    f.gun -= dt; f.triple = Math.max(0, f.triple - dt); f.lock = null; let best = 1; const sx = f.sight.position.x, sy = f.sight.position.y; // the lock is a cone from the ship through the sight
    for (const o of f.foes) { if (o.z > -10 || o.z < -88) continue; const q = o.z / SPOT, d = Math.hypot(o.x - lerp(f.x, sx, q), o.y - lerp(f.y, sy, q)) / (o.k.w * .5 + 3.4 + q * 2.6); if (d < best) { best = d; f.lock = o; } }
    f.mark.visible = !!f.lock; if (f.lock) { f.mark.position.copy(f.lock.m.position); f.mark.scale.setScalar(f.lock.k.w * .62 + Math.sin(G.t * 12) * .15); f.mark.rotation.z = G.t * 1.5; }
    if (input.held && f.gun <= 0 && !G.lock && !hero.dead) { f.gun = f.triple ? .11 : .15; SOUND.play('shot'); const o = f.lock, V0 = 165; for (const s of f.triple ? [-1.8, 0, 1.8] : [(f.alt = -(f.alt || 1)) * .8]) { const t = o ? -o.z / (V0 + o.k.speed * (o.stay > 0 && o.z >= SPOT ? 0 : 1)) : -SPOT / V0, tx = o ? o.x + o.mx * t : sx, ty = o ? o.y + o.my * t : sy, b = new T.Mesh(quillShot(), GLOW('#fff2b0')); add(b, f.x + s, f.y, -3); const vx = (tx - f.x - s) / t, vy = (ty - f.y) / t; b.lookAt(f.x + s + vx, f.y + vy, -3 - V0); f.shots.push({ m: b, vx, vy, v: V0 }); } }
    for (const b of f.shots) {
      const p = b.m.position, was = p.z; p.x += b.vx * dt; p.y += b.vy * dt; p.z -= b.v * dt; if (p.z < -190) b.off = 1;
      for (const o of f.foes) if (!o.off && o.z < was + 2 && o.z > p.z - 2 && Math.abs(o.x - p.x) < o.k.w / 2 + .7 && Math.abs(o.y - p.y) < o.k.w * .17 + 1) { b.off = 1; if (o.flash < -.16) o.flash = .05; if (--o.hp <= 0) kill(o); else { SOUND.play('hit'); spray(p.x, p.y, o.z + 1, '#fff3c4', 3, 6, { g: 0, size: 2, life: .25 }); } break; }
      if (!b.off) for (const o of f.things) if (o.rock && !o.off && o.z < was + o.r && o.z > p.z - o.r && Math.hypot(o.x - p.x, o.y - p.y) < o.r + .7) { b.off = 1; if (--o.hp <= 0) { o.off = 1; SOUND.play('hit'); spray(o.x, o.y, o.z, ['#94788c', '#b9a4ff', '#ffb84d'], 14, 9, { g: 0, size: 2.6 }); } break; }
    }
    f.shots = f.shots.filter(b => b.off ? (G.scene.remove(b.m), false) : true);
    for (const b of f.fire) { const p = b.m.position; p.x += b.vx * dt; p.y += b.vy * dt; p.z += 46 * dt; if (Math.abs(p.z) < 1.4 && Math.abs(p.x - f.x) < 1.7 && Math.abs(p.y - f.y) < 1.1 && hurt(1, null, 'No reply')) b.off = 1; if (p.z > 14) b.off = 1; } f.fire = f.fire.filter(b => b.off ? (G.scene.remove(b.m), false) : true);
  }
  let quill; const quillShot = () => quill ||= new T.BoxGeometry(.16, .16, 3);

  /* ---------- rocks, chips and crates ---------- */
  function stepThings(dt) {
    for (const o of f.things) {
      o.z += f.v * dt * (o.home ? .8 : 1); if (o.home && o.z < -8) { const e = Math.min(1, 40 * dt / Math.max(1, -8 - o.z)); o.x = lerp(o.x, clamp(o.x, tall() ? -5 : -8, tall() ? 5 : 8), e * 2 > 1 ? 1 : e * 2); o.y = lerp(o.y, clamp(o.y, f.cy - 4, f.cy + 4), e); }
      o.m.position.set(o.x, o.y, o.z); if (o.rock) { o.m.rotation.x += o.spin * dt; o.m.rotation.y += dt; } else o.m.rotation.y = G.t * 2; const d = Math.hypot(o.x - f.x, o.y - f.y);
      if (Math.abs(o.z) < 1.8 && !hero.dead) { if (o.rock) { if (d < o.r * .85 + .9 && hurt(1, null, 'Layoff belt')) { o.off = 1; f.chain = 0; } } else if (d < o.r) { o.off = 1; if (o.kind === 'chip') { f.fuel = Math.min(1, f.fuel + .16); S.chips++; SOUND.play('chip'); spray(f.x, f.y, -1, '#48f0ff', 8, 4, { g: 0 }); } else if (o.kind === 'heart') heal(1); else { f.triple = 9; SOUND.play('ring'); float('Triple shot', f.x, f.y + 2.6, 0, 'gold'); } } } if (o.z > 18) o.off = 1;
    }
    f.things = f.things.filter(o => o.off ? (G.scene.remove(o.m), false) : true);
  }
  function belt(dt) {
    f.chipT -= dt; f.next = (f.next || 0) - dt; if (f.rocks && f.next <= 0) { f.next = f.rocks; const aim = Math.random() < .3, r = rand(.9, 2.6), m = new T.Mesh(one(f.rk), TOON); m.scale.setScalar(r); thing({ rock: 1, m, r, hp: r > 1.8 ? 2 : 1, spin: Math.random() * 2, x: aim ? f.x : rand(-14, 14), y: aim ? f.y : rand(-7.5, 7.5), z: FAR }); }
    if (f.chipT <= 0) { f.chipT = 4.2; const x = rand(-1, 1) * (tall() ? 4.5 : 8.5), y = rand(-4, 4); for (let i = 0; i < 3; i++) { const m = chip('#48f0ff'); m.scale.setScalar(1.1); thing({ kind: 'chip', m, x, y, z: FAR - i * 7, r: 2.6 }); } }
    f.fuel -= dt * .045; meter(f.fuel > 0 ? 'Chips in the engine' : 'Out of compute', Math.max(f.fuel, .02), f.fuel < .25 ? 'hot' : 'cool'); if (f.fuel <= 0) { f.fuel = 0; f.dry += dt; if (f.dry > 2.6) { f.dry = 0; hurt(1, null, 'Out of compute'); } }
  }

  /* ================= leg one: space ================= */
  const DUNES = () => paint(1024, 512, (g, w, h) => { for (let y = 0; y < h; y++) { g.fillStyle = mix('#e8a558', '#b0602f', .5 + .5 * Math.sin(y * .07 + Math.sin(y * .023) * 3)); g.fillRect(0, y, w, 1); } const R = rng(2); for (let i = 0; i < 520; i++) { g.strokeStyle = `rgba(${R() < .5 ? '255,226,170' : '110,50,24'},.2)`; g.lineWidth = .6 + R() * 2; g.beginPath(); const x = R() * w, y = R() * h; g.moveTo(x, y); g.bezierCurveTo(x + 30, y - 9, x + 60, y + 9, x + 110, y); g.stroke(); } for (let i = 0; i < 16; i++) { const x = R() * w, y = h * (.2 + R() * .6), r = 5 + R() * 16; g.fillStyle = 'rgba(96,44,24,.45)'; g.beginPath(); g.ellipse(x, y, r, r * .7, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,226,170,.5)'; g.beginPath(); g.ellipse(x, y, r, r * .7, 0, 2.4, 5); g.stroke(); } });
  function space() {
    G.H = () => -99; stage({ fog: '#2a1a52', near: 120, far: 330, sky: '#bcd0ff', ground: '#5a3a7a', fill: 2.3, sun: '#ffe2b0', power: 2.6, noShadow: true, dir: [8, 9, 10], dome: sky([[0, '#05061a'], [.35, '#17124a'], [.5, '#4a1d63'], [.62, '#1a1147'], [1, '#05061a']], { stars: 900, all: 1, orbs: [[.75, .3, 16, '#8fd0ff', 4, '#5a9ad8']] }) }); fresh(1); const s = G.scene;
    f.rk = [0, 1, 2].map(i => rockGeo(i * 3 + 1, ['#7a6a94', '#6a5a7e', '#94788c'][i])); const p = [], R = rng(4); for (let i = 0; i < 300; i++) p.push((R() - .5) * 90, (R() - .5) * 60, -R() * 200); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); f.dust = new T.Points(g, new T.PointsMaterial({ map: SOFT, depthWrite: false, color: '#cfe0ff', size: .5, transparent: true, opacity: .8 })); f.dust.frustumCulled = false; s.add(f.dust);
    f.big = at(new T.Group(), 0, 10, -820, s); f.big.add(new T.Mesh(new T.SphereGeometry(60, 64, 40), new T.MeshLambertMaterial({ fog: false, map: DUNES() }))); const air = new T.Mesh(new T.SphereGeometry(63.5, 48, 32), new T.MeshBasicMaterial({ color: '#ffb86a', transparent: true, opacity: .3, side: T.BackSide, fog: false, depthWrite: false })); f.big.add(air); f.near = 0;
  }
  function stream(dt, sp) { const P = f.dust.geometry.attributes.position; for (let i = 0; i < P.count; i++) { let z = P.getZ(i) + sp * dt; if (z > 14) z -= 200; P.setZ(i, z); } P.needsUpdate = true; }
  async function flySpace() {
    SOUND.music('flight'); const touch = document.body.classList.contains('touch'); f.rocks = 0; G.lock++; V.cut = true; look(9, 3.5, -13, 0, 0, 1, { cut: true, k: 2, exact: 1, held: 1 }); banner('Starship flight', 'The long dark between offers'); await wait(2.2); V.shot = null; await wait(.9); G.lock--; f.go = true; f.rocks = .42; goal(touch ? 'Dodge the rocks, catch the chips. Hold Fire to shoot.' : 'Dodge the rocks, catch the chips. Hold Space to fire.'); await wait(12);
    f.rocks = 0; G.lock++; await say('The ship\'s radio', 'Contact ahead. It is the Ghost Fleet. Every one of them said they would be in touch by Friday.'); G.lock--; goal('Ghost Fleet. Put the ring on a ship to lock on.'); await wave([[.4, 'drone'], [3.4, 'dart'], [6.4, 'drone']]); await wait(.8); f.rocks = 1.5; goal('They hold and shoot. Roll to slip through.'); await wave([[.3, 'dart'], [2.8, 'gunship'], [5.5, 'drone'], [8.5, 'gunship'], [10, 'dart']]);
    f.rocks = 0; hero.hp = Math.min(maxHearts(), hero.hp + 1); hudHearts(); await wait(.8); G.lock++; SOUND.play('worm'); shake = .5; await say('The Applicant Tracker', 'YOUR RÉSUMÉ COULD NOT BE PARSED. PLEASE RE-ENTER YOUR ENTIRE LIFE IN THE FIELDS BELOW.'); G.lock--; SOUND.music('boss'); goal('Take down the Applicant Tracker.'); meter(null); f.triple = 0; await wave([[.1, 'heavy'], [9, 'dart'], [18, 'drone'], [28, 'dart']]);
    SOUND.music('flight'); goal('Set course for Dune.'); f.calm = true; await tween(5.5, q => { f.near = q * q; f.v = 48 + q * 70; f.rush = q; }); f.over = true; G.lock++; goal(''); await say('', 'A planet fills the glass, the colour of old paper. No towers, no lights, no reply.', 'You know this place. You saw it in the chip.'); SOUND.play('launch'); tween(1.6, q => { f.near = 1 + q * .16; shake = Math.max(shake, .5 * q); }); await wait(1.3); await fade(true, true); checkpoint(2); start(3, 2);
  }

  /* ================= leg two: down to Dune ================= */
  const LEN = 1450, PAD = { x: 0, y: 5 }, HALF = 6.5; let ground, list, beast;
  const DH = (x, z) => { const y = 2.4 * Math.sin(x / 17 + Math.sin(z / 29) * 1.3) + 1.6 * Math.sin(z / 12.5 + x / 38) + smooth(19, 34, Math.abs(x + Math.sin(z / 90) * 5)) * (15 + 7 * Math.sin(z / 47) + 3 * Math.sin(x / 6)); const d = Math.hypot(x, z + LEN), q = 1 - smooth(13, 30, d); return lerp(y, PAD.y - 1.2, q); };
  function descent() {
    stage({ fog: '#dd9858', near: 70, far: 260, sky: '#ffe7c0', ground: '#7d4426', fill: 1.05, sun: '#fff0cf', power: 3, dim: .76, dir: [-9, 13, 4], dome: sky([[0, '#3f7fa8'], [.25, '#86b4b4'], [.42, '#f0d09a'], [.5, '#dd9858'], [1, '#dd9858']], { orbs: [[-.5, .5, 13, '#fff6da', 10], [.55, .27, 17, '#f7dcb0', 1.4, '#dcb482']] }) });
    fresh(2); const s = G.scene, R = rng(12); G.H = (x, z) => DH(x, z - f.d); ground = new T.Group(); s.add(ground); ground.add(land(-84, 84, -LEN - 170, 300, 4.4, DH, (x, z, y) => y > 9 ? mix('#a5674a', '#c98a60', R() * .8) : mix('#c98848', '#f3c987', clamp(.42 + y * .09 + (R() - .5) * .08, 0, 1))));
    for (const q of [-1, 1]) at(new T.Mesh(new T.PlaneGeometry(700, LEN + 900).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#c08a55' })), q * 428, 14, -LEN / 2, ground);
    const rim = []; for (let i = 0; i < 230; i++) { const q = i % 2 ? 1 : -1, z = 30 - i * 7, x = q * (31 + R() * 26); if (Math.hypot(x, z + LEN) < 32) continue; rim.push([x, DH(x, z) - 1, z, i, 4 + R() * 6, null, 6 + R() * 16]); } ground.add(many(rockGeo(6, '#8f5641', '#c07f56'), TOON, rim));
    f.d = -230; f.v = 60; f.alt = 1; list = []; const spire = rockGeo(9, '#74432f', '#b0714c'), put = (o, z) => { o.wz = z; ground.add(o.m); o.m.position.z = z; list.push(o); }; let z = -150, n = 0; const RR = rng(41);
    const gate = (x, y, z) => { const m = new T.Group(); m.add(new T.Mesh(new T.TorusGeometry(4.2, .28, 8, 36), GLOW('#5ff0ff'))); m.add(new T.Mesh(new T.TorusGeometry(4.2, .7, 8, 36), new T.MeshBasicMaterial({ color: '#48d8ff', transparent: true, opacity: .22, depthWrite: false, blending: T.AdditiveBlending }))); m.position.set(x, y, 0); put({ kind: 'gate', m, x, y }, z); };
    while (z > -LEN + 230) { const k = n++ % 7, x = (RR() - .5) * 17;
      if (k === 0 || k === 3) gate(clamp(x, -8, 8), 7 + RR() * 9, z);
      else if (k === 1 || k === 5) { for (const q of k === 1 ? [0] : [-1, 1]) { const xx = q ? q * (7.5 + RR() * 4) : x, m = new T.Mesh(spire, TOON); m.position.set(xx, DH(xx, z) + 6, 0); m.scale.set(3, 13 + RR() * 3, 3); m.castShadow = true; put({ kind: 'spire', m, x: xx, r: 2.7 }, z - (q > 0 ? 6 : 0)); } }
      else if (k === 2) { const low = RR() < .5, m = new T.Group(), y0 = 0, top = low ? 13 : 9; for (const q of [-1, 1]) { const p = new T.Mesh(spire, TOON); p.position.set(q * 15, top / 2 - 1, 0); p.scale.set(3.6, top * .75, 3.6); m.add(p); } const b = new T.Mesh(rockGeo(4, '#8f5641', '#c98a60'), TOON); b.position.set(0, top + 1.4, 0); b.scale.set(19, 2.6, 4); m.add(b); m.position.y = y0; put({ kind: 'arch', m, top, x: 0 }, z); if (RR() < .8) gate(0, low ? 8 : 5.5, z - 2); }
      else if (k === 4) put({ kind: 'worm', m: new T.Group(), x: side0(RR) * 1, t: -1 }, z - 10); else for (let i = 0; i < 4; i++) { const m = chip('#48f0ff'); m.scale.setScalar(1.2); const xx = clamp(x + i * 1.4, -8, 8), y = 8 + Math.sin(i) * 2; m.position.set(xx, y, 0); put({ kind: 'chip', m, x: xx, y }, z - i * 7); }
      z -= 40 + RR() * 12; }
    beast = worm(18, 2.6); beast.root.visible = false; s.add(beast.root); f.worm = null;
    // the pad, lit down both sides
    const pad = at(solid([[cy(HALF + 1.5, HALF + 3, 1.6, 0, -.8, 0), '#5a4a52'], [cy(HALF, HALF, .12, 0, .06, 0), '#39404f'], [bx(1, .1, 6, -1.8, .16, 0), '#ffe08a'], [bx(1, .1, 6, 1.8, .16, 0), '#ffe08a'], [bx(3, .1, 1, 0, .16, 0), '#ffe08a']]), PAD.x, PAD.y, -LEN, ground); f.pad = pad; f.lamps = [];
    for (let i = 0; i < 9; i++) for (const q of [-1, 1]) { const zz = -LEN + 16 + i * 17, xx = q * (8 + i * .5), g = at(new T.Group(), xx, DH(xx, zz), zz, ground); g.add(solid([[cy(.12, .2, 2, 0, 1, 0), '#39404f']], false)); const l = at(halo('#ffcf5c', 4, .8), 0, 2.3, 0, g); l.i = i; f.lamps.push(l); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, l = at(halo('#5ff0ff', 1.8, .8), Math.sin(a) * HALF, 1, Math.cos(a) * HALF, pad); l.i = i; f.lamps.push(l); }
    f.birds = [-1, 1, 1].map((q, i) => { const b = thopter(); b.scale.setScalar(1.3); b.rotation.y = Math.PI; s.add(b); return Object.assign(b, { q, i }); });
    f.fires = [0, 1, 2, 3, 4].map(i => { const h = halo(i % 2 ? '#ffb03d' : '#ff6a2a', 7 + i * 1.6, 0); s.add(h); return h; }); f.hit = 0; f.gates = 0; f.total = list.filter(o => o.kind === 'gate').length; slide(); steer(.001);
  }
  const side0 = R => R() < .5 ? -1 : 1;
  function slide() { const up = f.alt * f.alt * 150; ground.position.set(0, -up, f.d); f.up = up; }
  function stepDown(dt) {
    if (f.mode === 'fly' && !hero.dead) f.d += f.v * dt; f.t += dt; slide(); const heat = f.heat || 0; f.fires.forEach((h, i) => { h.position.set(f.x + rand(-.5, .5), f.y + rand(-.4, .4) - .3, -2.6 + i * 1.5); h.material.opacity = heat * (.5 - i * .07); }); if (heat > .2) { shake = Math.max(shake, heat * .32); if (Math.random() < .8) spray(f.x + rand(-2, 2), f.y, -1, ['#ffb03d', '#ff6a2a', '#fff3c4'], 2, 3, { g: 0, vz: 40, life: .5, size: 2 }); }
    f.birds.forEach(b => { b.position.set(b.q * (24 + b.i * 5) + Math.sin(G.t * .5 + b.i) * 4, 29 + b.i * 4 + Math.sin(G.t * .9 + b.i * 2) * 1.5 + f.up * .2, -62 - b.i * 16 + Math.sin(G.t * .4 + b.i) * 10); b.rotation.z = Math.cos(G.t * .5 + b.i) * .16; flap(b, G.t * 15 + b.i * 2, .5); });
    f.lamps.forEach(l => l.material.opacity = .35 + .6 * Math.max(0, Math.sin(G.t * 7 + l.i * .8))); if (f.mode !== 'fly') return;
    const live = !G.lock && !hero.dead, fl = G.H(f.x, 0) - f.up; if (f.alt < .02 && f.y < fl + 1.3) { f.y = fl + 1.4; f.vy = 7; if (live) hurt(1, null, 'Too low'); spray(f.x, fl + .3, 0, '#f3c987', 14, 6, { up: 6, size: 2.4, vz: 20 }); } if (f.alt < .02 && f.y < fl + 4) spray(f.x + rand(-2, 2), fl + .3, 2, ['#f3c987', '#e0a05c'], 1, 3, { up: 4, size: 2, vz: 24 });
    for (const o of list) {
      const z = o.wz + f.d; if (o.off || z < -150) continue; if (o.kind === 'chip') o.m.rotation.y = G.t * 2; if (o.kind === 'gate') { o.m.rotation.z = G.t; } if (o.kind === 'worm' && z > -78) { o.off = 1; f.worm = { t: 0, wz: o.wz, s: o.x }; SOUND.play('worm'); float('Worm sign', 0, 9, -50, 'red'); } if (!live || Math.abs(z) > 2.2) { if (z > 25) { o.off = 1; ground.remove(o.m); } continue; }
      if (o.kind === 'gate' && !o.got) { if (Math.hypot(o.x - f.x, o.y - f.y) < 4.4) { o.got = 1; o.m.visible = false; f.gates++; count(`Beacons ${f.gates} of ${f.total}`); SOUND.play('ring'); spray(o.x, o.y, -2, ['#5ff0ff', '#fff'], 24, 9, { g: 0, vz: 20 }); if (f.gates % 4 === 0) heal(1); } else o.got = 2; }
      else if (o.kind === 'chip' && Math.hypot(o.x - f.x, o.y - f.y) < 2.8) { o.off = 1; ground.remove(o.m); S.chips++; SOUND.play('chip'); }
      else if (o.kind === 'spire' && Math.abs(o.x - f.x) < o.r + 1.5) hurt(1, null, 'Pipeline blocked'); else if (o.kind === 'arch' && ((f.y > o.top - .6 && f.y < o.top + 4.2) || (Math.abs(f.x) > 11 && f.y < o.top))) hurt(1, null, 'Mind the ceiling');
    }
    const w = f.worm; if (w) { w.t += dt; const A = 15, z = w.wz + f.d, pt = (d, o) => { const a = w.t * 1.55 - .2 - d / A; o.set(w.s * (Math.cos(a) * -A), a < 0 ? a * A - 3 : Math.sin(a) * A * 1.05 - 3, z); }; beast.root.visible = true; poseWorm(beast, pt); if (w.t < 1.2) spray(w.s * -A, 2, z, ['#f3c987', '#c98848', '#fff0cf'], 5, 9, { up: 9, life: .9, size: 3 }); if (live && Math.abs(z) < 3.2) { const o = V3(); for (let d = 0; d < 50; d += 2.5) { pt(d, o); if (Math.hypot(o.x - f.x, o.y - f.y) < 3.6) { hurt(1, null, 'Swallowed by the process'); break; } } } if (z > 24) { f.worm = null; beast.root.visible = false; } }
  }
  /* the last few metres: gravity pulls, Thrust pushes back, and the wind has opinions */
  function hover(dt) {
    const m = f.m, on = !G.lock && f.mode === 'hover'; if (f.mode === 'hover') { const push = on && input.held; f.burn = lerp(f.burn, push ? 1.5 : .25, ease(12, dt)); f.vy = clamp(f.vy + (on ? (push ? 9.5 : -6) : 0) * dt, -13, 5); if (!on) f.vy *= .9; f.vx = lerp(f.vx, on ? input.x * 7 + Math.sin(G.t * .9) * 1.7 : 0, ease(2.6, dt)); f.x = clamp(f.x + f.vx * dt, -13, 13); f.y = Math.min(24, f.y + f.vy * dt); const h = f.y - PAD.y - 1.6; meter(h > .2 ? `Falling at ${Math.max(0, -f.vy).toFixed(0)}` : '', clamp(-f.vy / 9, 0, 1), -f.vy > 4.5 ? 'hot' : 'cool'); if (on && push) { SOUND.play('roll'); spray(f.x, f.y - 1.6, 0, ['#66eaff', '#fff', '#bff6ff'], 2, 1.5, { up: -9, g: 0, life: .35, size: 1.6 }); if (h < 7) spray(f.x, PAD.y + .2, 0, '#f0cfa0', 2, 9, { up: 1.5, life: .7, size: 2.4 }); }
      const wide = Math.abs(f.x) > HALF + .5, fl = wide ? G.H(f.x, 0) : PAD.y; if (on && f.y < fl + 1.65) { f.y = fl + 1.65; f.fell = -f.vy; f.wide = wide; f.mode = 'down'; f.vx = f.vy = 0; } }
    m.position.set(f.x, f.y, 0); m.rotation.set(0, Math.PI, f.vx * .045 + (f.lean || 0), 'YXZ'); f.sight.visible = false; f.shadow ||= shade(2.4); f.shadow.position.set(f.x, PAD.y + .2, 0); f.shadow.scale.setScalar(clamp(1.5 - (f.y - PAD.y) / 24, .5, 1.5)); if (!V.shot || !V.shot.held) look(tall() ? 7 : 11, lerp(PAD.y + 6, f.y + 3, .6), tall() ? 19 : 17, f.x * .6, lerp(PAD.y + 2, f.y, .6), 0, { k: 3, exact: 1, fov: 56 });
  }
  async function land1() {
    const touch = document.body.classList.contains('touch'); SOUND.music('ride'); G.lock++; f.heat = 1; f.rush = 1; SOUND.play('launch'); banner('Land on Dune', 'Hold on'); await tween(4.4, q => { f.alt = 1 - q; f.heat = 1 - smooth(.55, 1, q); f.rush = 1 - q; f.v = lerp(60, 44, q); }); f.alt = 0; f.heat = 0; G.lock--; goal('Fly through the beacons. Mind the rock.'); count(`Beacons 0 of ${f.total}`); await until(() => f.d > LEN - 170 && !hero.dead);
    G.lock++; goal(''); count(''); hero.safe = 0; const x = f.x, y = f.y, v = f.v; float('Landing pad ahead', 0, 14, -60, 'gold'); await until(() => { const left = LEN - f.d, q = clamp(1 - left / 170, 0, 1); f.v = Math.max(3, v * Math.sqrt(Math.max(0, left / 170))); f.x = lerp(x, -4, smooth(0, .9, q)); f.y = lerp(y, 21, smooth(0, .9, q)); f.burn = 1 - q * .6; return left < .6; }); f.d = LEN; slide(); f.mode = 'hover'; f.vx = f.vy = 0; f.burn = .3; f.m.legs.visible = true; SOUND.play('door'); await wait(1.2);
    $('atk').hidden = false; $('atk').dataset.word = 'Thrust'; goal(touch ? 'Tap or hold Thrust to slow your fall. Steer over the pad.' : 'Tap or hold Space to slow your fall. Steer over the pad.'); G.lock--; await until(() => f.mode === 'down'); G.lock++; meter(null); goal(''); delete $('atk').dataset.word; f.burn = 0; f.m.flames.forEach(q => q.visible = false); SOUND.music(null);
    const rough = f.fell > 6 || f.wide; S.rough = rough; spray(f.x, f.y - 1.4, 0, ['#f0cfa0', '#fff0cf'], 50, 12, { up: 2, life: 1, size: 3 }); shake = rough ? 1.3 : .3; SOUND.play(rough ? 'boom' : 'relic'); if (rough) { f.lean = .16; f.m.legs.visible = false; f.y -= .7; } float(rough ? 'Any landing you can apply from' : f.fell < 3 ? 'Perfect landing' : 'Touchdown', f.x, f.y + 3.4, 0, rough ? 'red' : 'gold'); look(f.x + 10, f.y + 3, 10, f.x, f.y + .5, 0, { k: 1.4, exact: 1, held: 1 }); await wait(2.4);
    await say('', rough ? 'The ship is down, in the sense that it is no longer up. Something important is smoking.' : 'Dust settles. The engines tick as they cool. For once, you arrived the way you meant to.', 'The last chip in the engine blinks twice and goes dark. This ship is not lifting off again today.'); await fade(true, true); S.ch = 4; S.stage = 0; save(); start(4, 0);
  }
  return {
    get f() { return f; }, get list() { return list; }, build: st => { if (st === 2) descent(); else space(); }, script: st => st === 2 ? land1() : flySpace(),
    tick(dt) { if (f.st === 2) return stepDown(dt); f.t += dt; stream(dt, f.v * 1.3); if (!G.lock && !hero.dead && f.go) { if (!f.calm && !G.boss) belt(dt); stepFoes(dt); } guns(dt); stepThings(dt); f.big.position.z = lerp(-820, -118, f.near); f.big.position.y = lerp(26, 0, Math.min(1, f.near)); f.big.rotation.y = G.t * .03; }
  };
})();
