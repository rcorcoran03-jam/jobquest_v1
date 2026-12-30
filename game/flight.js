/* The second leg of the flight: down through the air of Dune, along the canyon, and onto the pad. The first leg, the
   fight in space, is swarm.js; FLIGHT hands over to it. The ship stays near z = 0 and the world slides past it, toward +z. */
const FLIGHT = (() => {
  let f; const tall = () => cam.aspect < 1, rand = (a, b) => a + Math.random() * (b - a);

  /* ---------- the ship ---------- */
  function fresh() {
    const m = ship(); m.rotation.y = Math.PI; m.scale.setScalar(.9); m.flames.forEach(q => q.visible = true); G.scene.add(m);
    f = { m, x: 0, y: 14, vx: 0, vy: 0, t: 0, cy: 12, v: 48, d: 0, mode: 'fly' };
    makeHero(0, 0, Math.PI); hero.show = false; hero.m.root.visible = false; hero.hp = FULL; hero.ghost = true; G.rail = steer; $('atk').hidden = true;
  }
  function steer(dt) {
    rider(dt); const T1 = tall(), on = !G.lock && !hero.dead && f.mode === 'fly' ? 1 : 0, m = f.m; if (f.mode === 'hover' || f.mode === 'down') hover(dt);
    else {
      const lx = T1 ? 9 : 13; f.vx = lerp(f.vx, input.x * on * 16, ease(6.5, dt)); f.vy = lerp(f.vy, STICK.y * on * 12, ease(6.5, dt)); f.x = clamp(f.x + f.vx * dt, -lx, lx); f.y = clamp(f.y + f.vy * dt, 3, 21);
      if (hero.dead) f.y -= hero.dead * 6 * dt; const roll = hero.roll > 0 ? (1 - hero.roll / .5) * TAU * (f.vx < 0 ? -1 : 1) : 0;
      m.position.set(f.x, f.y, 0); m.rotation.set(-f.vy * .032, Math.PI, f.vx * .05 + roll, 'YXZ'); const k = .8, c = f.cy; if (!V.shot || !V.shot.held) look(f.x * .62, c + (f.y - c) * k + 3.4, T1 ? 15 : 12, f.x * .74, c + (f.y - c) * (k + .14) + .6, -15, { k: 9, exact: 1, fov: 62 + (f.rush || 0) * 8 });
    }
    hero.x = f.x; hero.y = f.y - 1; hero.z = 0; m.visible = !(hero.safe > 0 && !hero.dead && Math.sin(G.t * 38) > .3); m.sides.forEach((w, i) => w.rotation.z = lerp(w.rotation.z, (i ? 1 : -1) * (f.mode === 'hover' ? .16 : -clamp(f.vy, -8, 8) * .008), ease(5, dt))); m.flames.forEach(q => q.scale.set(1, 1, (f.burn ?? 1) * (.8 + Math.random() * .5)));
  }

  /* ---------- down to Dune ---------- */
  const LEN = 1450, PAD = { x: 0, y: 5 }, HALF = 6.5; let ground, list, beast;
  const DH = (x, z) => { const y = 2.4 * Math.sin(x / 17 + Math.sin(z / 29) * 1.3) + 1.6 * Math.sin(z / 12.5 + x / 38) + smooth(19, 34, Math.abs(x + Math.sin(z / 90) * 5)) * (15 + 7 * Math.sin(z / 47) + 3 * Math.sin(x / 6)); const d = Math.hypot(x, z + LEN), q = 1 - smooth(13, 30, d); return lerp(y, PAD.y - 1.2, q); };
  function descent() {
    stage(DUNE.air(false, { near: 80, far: 380 }));
    fresh(); const s = G.scene, R = rng(12); G.H = (x, z) => DH(x, z - f.d); ground = new T.Group(); s.add(ground); ground.add(land(-84, 84, -LEN - 170, 300, 4.4, DH, (x, z, y) => y > 9 ? mix('#8c7055', '#ae906d', R() * .8) : mix('#9c866e', '#d3c0a6', clamp(.42 + y * .09 + (R() - .5) * .08, 0, 1))));
    for (const q of [-1, 1]) at(new T.Mesh(new T.PlaneGeometry(700, LEN + 900).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#a89072' })), q * 428, 14, -LEN / 2, ground);
    { const big = []; for (let i = 0; i < 16; i++) big.push([(i % 2 ? 1 : -1) * (128 + i * 17 % 50), 13, 40 - i * 112, i, 4.4 + i % 3]); DUNE.halls(ground, big); DUNE.city(ground, -250, 250, -LEN - 160, 200, 13.8, (x, z) => Math.abs(x) > 84 && big.every(b => Math.hypot(b[0] - x, b[2] - z) > 46), 9, 700); }
    const rim = []; for (let i = 0; i < 230; i++) { const q = i % 2 ? 1 : -1, z = 30 - i * 7, x = q * (31 + R() * 26); if (Math.hypot(x, z + LEN) < 32) continue; rim.push([x, DH(x, z) - 1, z, i, 4 + R() * 6, null, 6 + R() * 16]); } ground.add(many(rockGeo(6, '#78604c', '#a88a68'), TOON, rim));
    f.d = -230; f.v = 60; f.alt = 1; list = []; const spire = rockGeo(9, '#573f31', '#8d6f55'), put = (o, z) => { o.wz = z; ground.add(o.m); o.m.position.z = z; list.push(o); }; let z = -150, n = 0; const RR = rng(41);
    const gate = (x, y, z) => { const m = new T.Group(); m.add(new T.Mesh(new T.TorusGeometry(4.2, .28, 8, 36), GLOW('#5ff0ff'))); m.add(new T.Mesh(new T.TorusGeometry(4.2, .7, 8, 36), new T.MeshBasicMaterial({ color: '#48d8ff', transparent: true, opacity: .22, depthWrite: false, blending: T.AdditiveBlending }))); m.position.set(x, y, 0); put({ kind: 'gate', m, x, y }, z); };
    while (z > -LEN + 230) { const k = n++ % 7, x = (RR() - .5) * 17;
      if (k === 0 || k === 3) gate(clamp(x, -8, 8), 7 + RR() * 9, z);
      else if (k === 1 || k === 5) { for (const q of k === 1 ? [0] : [-1, 1]) { const xx = q ? q * (7.5 + RR() * 4) : x, m = new T.Mesh(spire, TOON); m.position.set(xx, DH(xx, z) + 6, 0); m.scale.set(3, 13 + RR() * 3, 3); m.castShadow = true; put({ kind: 'spire', m, x: xx, r: 2.7 }, z - (q > 0 ? 6 : 0)); } }
      else if (k === 2) { const low = RR() < .5, m = new T.Group(), y0 = 0, top = low ? 13 : 9; for (const q of [-1, 1]) { const p = new T.Mesh(spire, TOON); p.position.set(q * 15, top / 2 - 1, 0); p.scale.set(3.6, top * .75, 3.6); m.add(p); } const b = new T.Mesh(rockGeo(4, '#78604c', '#ae906d'), TOON); b.position.set(0, top + 1.4, 0); b.scale.set(19, 2.6, 4); m.add(b); m.position.y = y0; put({ kind: 'arch', m, top, x: 0 }, z); if (RR() < .8) gate(0, low ? 8 : 5.5, z - 2); }
      else if (k === 4) put({ kind: 'worm', m: new T.Group(), x: side0(RR) * 1, t: -1 }, z - 10); else for (let i = 0; i < 4; i++) { const m = chip('#48f0ff'); m.scale.setScalar(1.2); const xx = clamp(x + i * 1.4, -8, 8), y = 8 + Math.sin(i) * 2; m.position.set(xx, y, 0); put({ kind: 'chip', m, x: xx, y }, z - i * 7); }
      z -= 40 + RR() * 12; }
    beast = worm(18, 2.6); beast.root.visible = false; s.add(beast.root); f.worm = null;
    // the pad, lit down both sides
    const pad = at(solid([[cy(HALF + 1.5, HALF + 3, 1.6, 0, -.8, 0), '#5a4a52'], [cy(HALF, HALF, .12, 0, .06, 0), '#39404f'], [bx(1, .1, 6, -1.8, .16, 0), '#ffe08a'], [bx(1, .1, 6, 1.8, .16, 0), '#ffe08a'], [bx(3, .1, 1, 0, .16, 0), '#ffe08a']]), PAD.x, PAD.y, -LEN, ground); f.pad = pad; f.lamps = [];
    for (let i = 0; i < 9; i++) for (const q of [-1, 1]) { const zz = -LEN + 16 + i * 17, xx = q * (8 + i * .5), g = at(new T.Group(), xx, DH(xx, zz), zz, ground); g.add(solid([[cy(.12, .2, 2, 0, 1, 0), '#39404f']], false)); const l = at(halo('#ffcf5c', 4, .8), 0, 2.3, 0, g); l.i = i; f.lamps.push(l); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, l = at(halo('#5ff0ff', 1.8, .8), Math.sin(a) * HALF, 1, Math.cos(a) * HALF, pad); l.i = i; f.lamps.push(l); }
    f.birds = [-1, 1, 1].map((q, i) => { const b = DUNE.flyer(); b.scale.setScalar(1.3); b.rotation.y = Math.PI; s.add(b); return Object.assign(b, { q, i }); });
    f.fires = [0, 1, 2, 3, 4].map(i => { const h = halo(i % 2 ? '#ffb03d' : '#ff6a2a', 7 + i * 1.6, 0); s.add(h); return h; }); f.hit = 0; f.gates = 0; f.total = list.filter(o => o.kind === 'gate').length; slide(); steer(.001);
  }
  const side0 = R => R() < .5 ? -1 : 1;
  function slide() { const up = f.alt * f.alt * 150; ground.position.set(0, -up, f.d); f.up = up; }
  function stepDown(dt) {
    if (f.mode === 'fly' && !hero.dead) f.d += f.v * dt; f.t += dt; slide(); const heat = f.heat || 0; f.fires.forEach((h, i) => { h.position.set(f.x + rand(-.5, .5), f.y + rand(-.4, .4) - .3, -2.6 + i * 1.5); h.material.opacity = heat * (.5 - i * .07); }); if (heat > .2) { shake = Math.max(shake, heat * .32); if (Math.random() < .8) spray(f.x + rand(-2, 2), f.y, -1, ['#ffb03d', '#ff6a2a', '#fff3c4'], 2, 3, { g: 0, vz: 40, life: .5, size: 2 }); }
    f.birds.forEach(b => { b.position.set(b.q * (24 + b.i * 5) + Math.sin(G.t * .5 + b.i) * 4, 29 + b.i * 4 + Math.sin(G.t * .9 + b.i * 2) * 1.5 + f.up * .2, -62 - b.i * 16 + Math.sin(G.t * .4 + b.i) * 10); b.rotation.z = Math.cos(G.t * .5 + b.i) * .16; DUNE.beat(b, G.t + b.i); });
    f.lamps.forEach(l => l.material.opacity = .35 + .6 * Math.max(0, Math.sin(G.t * 7 + l.i * .8))); if (f.mode !== 'fly') return;
    const live = !G.lock && !hero.dead, fl = G.H(f.x, 0) - f.up; if (f.alt < .02 && f.y < fl + 1.3) { f.y = fl + 1.4; f.vy = 7; if (live) hurt(1, null, 'Too low'); spray(f.x, fl + .3, 0, '#d3c0a6', 14, 6, { up: 6, size: 2.4, vz: 20 }); } if (f.alt < .02 && f.y < fl + 4) spray(f.x + rand(-2, 2), fl + .3, 2, ['#d3c0a6', '#c9a878'], 1, 3, { up: 4, size: 2, vz: 24 });
    for (const o of list) {
      const z = o.wz + f.d; if (o.off || z < -150) continue; if (o.kind === 'chip') o.m.rotation.y = G.t * 2; if (o.kind === 'gate') { o.m.rotation.z = G.t; } if (o.kind === 'worm' && z > -78) { o.off = 1; f.worm = { t: 0, wz: o.wz, s: o.x }; SOUND.play('worm'); float('Worm sign', 0, 9, -50, 'red'); } if (!live || Math.abs(z) > 2.2) { if (z > 25) { o.off = 1; ground.remove(o.m); } continue; }
      if (o.kind === 'gate' && !o.got) { if (Math.hypot(o.x - f.x, o.y - f.y) < 4.4) { o.got = 1; o.m.visible = false; f.gates++; count(`Beacons ${f.gates} of ${f.total}`); SOUND.play('ring'); spray(o.x, o.y, -2, ['#5ff0ff', '#fff'], 24, 9, { g: 0, vz: 20 }); if (f.gates % 4 === 0) regain('Clean flying'); } else o.got = 2; }
      else if (o.kind === 'chip' && Math.hypot(o.x - f.x, o.y - f.y) < 2.8) { o.off = 1; ground.remove(o.m); S.chips++; SOUND.play('chip'); }
      else if (o.kind === 'spire' && Math.abs(o.x - f.x) < o.r + 1.5) hurt(1, null, 'Pipeline blocked'); else if (o.kind === 'arch' && ((f.y > o.top - .6 && f.y < o.top + 4.2) || (Math.abs(f.x) > 11 && f.y < o.top))) hurt(1, null, 'Mind the ceiling');
    }
    const w = f.worm; if (w) { w.t += dt; const A = 15, z = w.wz + f.d, pt = (d, o) => { const a = w.t * 1.55 - .2 - d / A; o.set(w.s * (Math.cos(a) * -A), a < 0 ? a * A - 3 : Math.sin(a) * A * 1.05 - 3, z); }; beast.root.visible = true; poseWorm(beast, pt); if (w.t < 1.2) spray(w.s * -A, 2, z, ['#d3c0a6', '#9c866e', '#fff0d4'], 5, 9, { up: 9, life: .9, size: 3 }); if (live && Math.abs(z) < 3.2) { const o = V3(); for (let d = 0; d < 50; d += 2.5) { pt(d, o); if (Math.hypot(o.x - f.x, o.y - f.y) < 3.6) { hurt(1, null, 'Swallowed by the process'); break; } } } if (z > 24) { f.worm = null; beast.root.visible = false; } }
  }
  /* the last few metres: gravity pulls, Thrust pushes back, and the wind has opinions */
  function hover(dt) {
    const m = f.m, on = !G.lock && f.mode === 'hover'; if (f.mode === 'hover') { const push = on && input.held; f.burn = lerp(f.burn, push ? 1.5 : .25, ease(12, dt)); f.vy = clamp(f.vy + (on ? (push ? 9.5 : -6) : 0) * dt, -13, 5); if (!on) f.vy *= .9; f.vx = lerp(f.vx, on ? input.x * 7 + Math.sin(G.t * .9) * 1.7 : 0, ease(2.6, dt)); f.x = clamp(f.x + f.vx * dt, -13, 13); f.y = Math.min(24, f.y + f.vy * dt); const h = f.y - PAD.y - 1.6; meter(h > .2 ? `Falling at ${Math.max(0, -f.vy).toFixed(0)}` : '', clamp(-f.vy / 9, 0, 1), -f.vy > 4.5 ? 'hot' : 'cool'); if (on && push) { SOUND.play('roll'); spray(f.x, f.y - 1.6, 0, ['#66eaff', '#fff', '#bff6ff'], 2, 1.5, { up: -9, g: 0, life: .35, size: 1.6 }); if (h < 7) spray(f.x, PAD.y + .2, 0, '#f0cfa0', 2, 9, { up: 1.5, life: .7, size: 2.4 }); }
      const wide = Math.abs(f.x) > HALF + .5, fl = wide ? G.H(f.x, 0) : PAD.y; if (on && f.y < fl + 1.65) { f.y = fl + 1.65; f.fell = -f.vy; f.wide = wide; f.mode = 'down'; f.vx = f.vy = 0; } }
    m.position.set(f.x, f.y, 0); m.rotation.set(0, Math.PI, f.vx * .045 + (f.lean || 0), 'YXZ'); f.shadow ||= shade(2.4); f.shadow.position.set(f.x, PAD.y + .2, 0); f.shadow.scale.setScalar(clamp(1.5 - (f.y - PAD.y) / 24, .5, 1.5)); if (!V.shot || !V.shot.held) look(tall() ? 7 : 11, lerp(PAD.y + 6, f.y + 3, .6), tall() ? 19 : 17, f.x * .6, lerp(PAD.y + 2, f.y, .6), 0, { k: 3, exact: 1, fov: 56 });
  }
  async function land1() {
    const touch = document.body.classList.contains('touch'); SOUND.music('ride'); G.lock++; f.heat = 1; f.rush = 1; SOUND.play('launch'); banner('Land on Dune', 'Hold on'); await tween(4.4, q => { f.alt = 1 - q; f.heat = 1 - smooth(.55, 1, q); f.rush = 1 - q; f.v = lerp(60, 44, q); }); f.alt = 0; f.heat = 0; G.lock--; goal(STICK.hint()); wait(7).then(() => { if (f.mode === 'fly' && f.d < LEN - 170) goal('Fly through the beacons. Mind the rock.'); }); count(`Beacons 0 of ${f.total}`); await until(() => f.d > LEN - 170 && !hero.dead);
    G.lock++; goal(''); count(''); hero.safe = 0; const x = f.x, y = f.y, v = f.v; float('Landing pad ahead', 0, 14, -60, 'gold'); await until(() => { const left = LEN - f.d, q = clamp(1 - left / 170, 0, 1); f.v = Math.max(3, v * Math.sqrt(Math.max(0, left / 170))); f.x = lerp(x, -4, smooth(0, .9, q)); f.y = lerp(y, 21, smooth(0, .9, q)); f.burn = 1 - q * .6; return left < .6; }); f.d = LEN; slide(); f.mode = 'hover'; f.vx = f.vy = 0; f.burn = .3; f.m.legs.visible = true; SOUND.play('door'); await wait(1.2);
    $('atk').hidden = false; $('atk').dataset.word = 'Thrust'; goal(touch ? 'Tap or hold Thrust to slow your fall. Steer over the pad.' : 'Tap or hold Space to slow your fall. Steer over the pad.'); G.lock--; await until(() => f.mode === 'down'); G.lock++; meter(null); goal(''); delete $('atk').dataset.word; f.burn = 0; f.m.flames.forEach(q => q.visible = false); SOUND.music(null);
    const rough = f.fell > 6 || f.wide; S.rough = rough; spray(f.x, f.y - 1.4, 0, ['#f0cfa0', '#fff0d4'], 50, 12, { up: 2, life: 1, size: 3 }); shake = rough ? 1.3 : .3; SOUND.play(rough ? 'boom' : 'relic'); if (rough) { f.lean = .16; f.m.legs.visible = false; f.y -= .7; } float(rough ? 'Any landing you can apply from' : f.fell < 3 ? 'Perfect landing' : 'Touchdown', f.x, f.y + 3.4, 0, rough ? 'red' : 'gold'); look(f.x + 10, f.y + 3, 10, f.x, f.y + .5, 0, { k: 1.4, exact: 1, held: 1 }); await wait(2.4);
    await say('', rough ? 'The ship is down, in the sense that it is no longer up. Something important is smoking.' : 'Dust settles. The engines tick as they cool. For once, you arrived the way you meant to.', 'The last chip in the engine blinks twice and goes dark. This ship is not lifting off again today.'); await fade(true, true); S.ch = 4; S.stage = 0; save(); start(4, 0);
  }
  let leg = 1;
  return {
    get canyon() { return leg === 2 && !!f && f.mode === 'fly' && f.alt < .02 && f.d < LEN - 170; }, // when the stick works up and down
    get f() { return leg === 2 ? f : SWARM.f; }, get list() { return list; }, build: st => { leg = st; if (st === 2) descent(); else SWARM.build(); },
    script: st => st === 2 ? land1() : SWARM.script(), tick: dt => leg === 2 ? stepDown(dt) : SWARM.tick(dt)
  };
})();
