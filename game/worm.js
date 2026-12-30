/* Riding the sandworm: hold to dive under rock, let go to burst up through a spice harvester, plough through the hordes between.
   Every hit inside a few seconds of the last one lengthens the chain, and a longer chain is worth more and runs faster. */
const RIDE = (() => {
  const TURN = 28, DEEP = 8.2, BREATH = 3.2, LINK = 3.6, WINDOW = 28; // slide speed, depth of a dive, seconds under, seconds a chain lasts, how early a burst can be let go
  // the course, front to back: what stands there, how far to the side, and how much sand comes after it
  const COURSE = [['horde', -5, 46], ['horde', 6, 56], ['ridge', 0, 62], ['horde', -3, 58], ['harvester', 0, 72], ['chips', 5, 44], ['horde', 8, 48], ['ridge', 0, 36], ['harvester', 3, 70], ['horde', -8, 42], ['horde', -1, 42], ['horde', 7, 48], ['rock', 0, 30], ['rock', -8, 28], ['rock', 8, 38], ['harvester', -6, 68], ['chips', 0, 44], ['ridge', 0, 38], ['ridge', 0, 56], ['horde', 0, 46], ['harvester', 7, 66], ['horde', -6, 42], ['horde', 4, 50], ['ridge', 0, 36], ['harvester', -3, 68], ['horde', 7, 40], ['horde', 0, 40], ['horde', -7, 46], ['rock', 5, 30], ['chips', -4, 48], ['harvester', 0, 62], ['harvester', 8, 68], ['horde', 0, 48], ['ridge', 0, 36], ['harvester', 0, 40]];
  const LEN = 100 + COURSE.reduce((n, c) => n + c[2], 0) + 110;
  const BIG = ['Ghost job harvested', 'Reposted role, retired', 'Talent pipeline burst', 'Hiring freeze, thawed', 'Req closed'], SMALL = ['Easy Apply horde', 'Recruiter spam', 'Bulk rejections', 'Keyword filters', 'Auto-replies'];
  let r, H, beast, foes, squads, hits, hump, gate, dummy;
  const ground = dune => (x, z) => dune(x, z) + smooth(22, 40, Math.abs(x)) * 7;

  /* a spice harvester: a crawler the size of a building, intake down, stacks smoking, in House Harkonot's black and red */
  function harvesterGeo() {
    const P = [], hull = '#6b5a48', dark = '#2b2724', plate = '#8a7458', red = '#b3202e'; for (const q of [-1, 1]) { P.push([bx(2.2, 2, 11.4, q * 3.9, 1, 0), dark]); for (const z of [-5.6, 5.6]) P.push([cy(1, 1, 2.2, q * 3.9, 1, z, 0, 0, Math.PI / 2), dark]); for (let i = 0; i < 7; i++) P.push([bx(2.45, .28, .7, q * 3.9, 2.02, -4.8 + i * 1.6), '#46403a'], [cy(.62, .62, 2.5, q * 3.9, .9, -4.8 + i * 1.6, 0, 0, Math.PI / 2), '#57504a']); }
    P.push([bx(6.6, 2.6, 10.4, 0, 2.9, 0), hull], [bx(8.6, .5, 11, 0, 3.4, 0), plate], [bx(6, 1.8, 7, 0, 4.5, .8), hull], [bx(6.4, .35, 7.4, 0, 5.5, .8), plate], [bx(2.7, 1.5, 2.4, 1.3, 6.2, 2.4), dark], [bx(2.8, .4, .2, 1.3, 6.4, 3.65), red]); for (const x of [-2, -.4]) P.push([cy(.55, .75, 3.4, x, 7, -1.4), dark], [cy(.72, .62, .5, x, 8.7, -1.4), plate]); for (const q of [-1, 1]) P.push([bx(.16, 1.1, 6, q * 3.05, 4.5, .8), red], [cy(.24, .24, 9, q * 3.5, 4.1, 0, Math.PI / 2), '#3a3430']);
    // the intake drum at the far end, and the spice hopper behind it
    P.push([cy(1.35, 1.35, 7.4, 0, 1.3, -7.6, 0, 0, Math.PI / 2), '#3a3430'], [bx(7.6, .5, 3, 0, 2.7, -6.7, .3), plate]); for (let i = 0; i < 14; i++) P.push([cn(.26, .8, -3.4 + i * .52, 1.3 + Math.sin(i * 1.9) * 1.35, -7.6 + Math.cos(i * 1.9) * 1.35, Math.PI / 2 - i * 1.9), '#c9b48f']); P.push([bx(4.4, .5, 3, -.4, 5.75, 2.7), '#c8641e'], [bl(1, -.4, 5.9, 2.7, 1.9, .55, 1.2), '#e07a26']); return join(P);
  }
  /* one Harkonot trooper in mid-stride, light enough to draw a few dozen */
  function trooperGeo(q) {
    const k = '#1d1b22', g = '#34313b', red = '#c5283d'; return join([[new T.CylinderGeometry(.3, .24, .8, 7).translate(0, 1.15, 0), g], [bx(.66, .24, .4, 0, 1.5, 0), k], [bx(.5, .1, .36, 0, .8, 0), red], [new T.SphereGeometry(.24, 8, 6).translate(0, 1.86, 0), k], [bx(.32, .07, .1, 0, 1.88, .2), red], [bx(.12, .3, .3, 0, 2.08, -.04), red], [bx(.2, .78, .22, -.15, .42, q * .24, -q * .6), k], [bx(.2, .78, .22, .15, .42, -q * .24, q * .6), k], [bx(.15, .66, .17, -.42, 1.24, -q * .2, q * .8), k], [bx(.15, .66, .17, .42, 1.24, q * .2, -q * .8), k], [cy(.035, .035, 1.9, .5, 1.3, q * .3, 1.1 - q * .3), '#8f8a80']]);
  }

  function build(o) {
    H = o.H; const s = G.scene, R = rng(5); s.add(land(-56, 56, -LEN - 130, 60, 3.5, H, (x, z, y) => mix('#9c866e', '#d3c0a6', clamp(.42 + y * .1 + (R() - .5) * .08, 0, 1)))); const wall = []; for (let i = 0; i < (LEN + 150) / 7; i++) { const q = i % 2 ? 1 : -1; wall.push([q * (42 + R() * 14), 2, 40 - i * 7, i, 5 + R() * 5, null, 7 + R() * 15]); } s.add(many(rockGeo(6, '#78604c', '#a88a68'), TOON, wall));
    o.outskirts(-LEN); beast = worm(20, 2.6); s.add(beast.root); makeHero(0, 0, Math.PI); hero.hp = maxHearts(); r = { x: 0, vx: 0, z: 0, path: [], go: false, v: 0, over: false, vy: 0, air: 0, breath: BREATH, burst: false, chain: 0, link: 0, best: 0, score: 0, picked: 0, eaten: 0, hordes: 0, tips: {} };
    hits = []; squads = []; const RR = rng(19), spire = rockGeo(9, '#573f31', '#8d6f55'), crawler = harvesterGeo(); let z = -100;
    const rock = (x, zz, w = 2.3) => { const m = new T.Mesh(spire, TOON); m.position.set(x, H(x, zz) + 1.4, zz); m.scale.set(w, 5.2 + RR() * 2.4, w); m.rotation.y = 0; m.castShadow = true; s.add(m); hits.push({ kind: 'rock', x, z: zz, m }); };
    COURSE.forEach(([kind, x, gap], n) => {
      if (kind === 'rock') rock(x, z); if (kind === 'ridge') { for (let i = -7; i <= 7; i++) rock(i * 4.1 + RR(), z + Math.sin(i * 1.7) * 1.8, 2.7 + RR() * .6); hits.push({ kind: 'ridge', x: 0, z, first: !COURSE.slice(0, n).some(c => c[0] === 'ridge') }); }
      if (kind === 'chips') for (let i = 0; i < 6; i++) { const xx = x + Math.sin(i * .8) * 4, zz = z - i * 5, m = chip('#48f0ff'); m.scale.setScalar(1.2); m.position.set(xx, H(xx, zz) + 5, zz); s.add(m); hits.push({ kind, x: xx, z: zz, m }); }
      if (kind === 'harvester') { const m = new T.Mesh(crawler, TOON); m.castShadow = m.receiveShadow = true; m.position.set(x, H(x, z) + .1, z); m.rotation.y = (RR() - .5) * .3; for (const q of [-1, 1]) at(halo('#ff3b4e', 3.4, .8), q * 3, 4.6, 5.4, m); s.add(m); const ring = new T.Mesh(new T.RingGeometry(3.6, 4.4, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffcf5c', transparent: true, opacity: .5, depthWrite: false, depthTest: false })); ring.position.set(x, H(x, z + 15) + .4, z + 15); ring.renderOrder = 2; s.add(ring); hits.push({ kind, x, z, m, ring }); }
      if (kind === 'horde') { const men = []; for (let i = 0; i < 13; i++) men.push({ x: x + (RR() - .5) * 9.5, z: z + (RR() - .5) * 9, yaw: Math.PI + (RR() - .5) * .7, ph: RR() * 9, run: 2.5 + RR() * 2.5 }); squads.push({ x, z, men }); }
      z -= gap;
    });
    foes = [1, -1].map(q => { const m = new T.InstancedMesh(trooperGeo(q), TOON, 90); m.frustumCulled = false; m.castShadow = true; m.count = 0; s.add(m); return m; }); dummy = new T.Object3D(); dummy.rotation.order = 'YXZ';
    hump = [0, 1, 2].map(i => { const m = new T.Mesh(join([[new T.SphereGeometry(1, 16, 10), '#c9b596']]), TOON); m.scale.set(3.9 - i * .7, 1.7 - i * .4, 5.4); m.receiveShadow = true; m.visible = false; s.add(m); return m; });
    // the same gate, a long way from the snow
    const gz = -LEN - 14, g = [[bx(110, 20, 5, 0, 8, 0), '#2c2f47'], [bx(13, 15, 5.6, 0, 6, .2), '#7a2c3d']]; for (const q of [-1, 1]) g.push([cy(5, 6, 30, q * 13, 12, 1), '#343852'], [cn(6.6, 9, q * 13, 31, 1), '#7a2c3d']); gate = at(solid(g, false), 0, H(0, gz), gz, s); at(new T.Mesh(new T.PlaneGeometry(17, 3.6), new T.MeshBasicMaterial({ map: paint(512, 110, (c, w, h) => { c.fillStyle = '#7a2c3d'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffe2a8'; c.font = '700 62px "DM Serif Display",serif'; c.textAlign = 'center'; c.fillText('Your last employer', w / 2, 75, 460); }) })), 0, 16, 3.2, gate); for (const q of [-1, 1]) for (const y of [8, 16, 23]) at(new T.Mesh(new T.PlaneGeometry(1.6, 3), GLOW('#ffc05a')), q * 13, y, 6.5 - y * .02, gate);
    hero.ghost = true; G.rail = rail; for (let i = 0; i < 90; i++) r.path.push([0, H(0, i * .8) + .6, i * .8]); $('atk').dataset.word = 'Dive'; $('roll').hidden = true;
  }

  const ahead = (kind, d) => hits.find(t => t.kind === kind && !t.off && t.z < r.z && r.z - t.z < d);
  /* up from below: with a harvester ahead and roughly in line, the climb is timed to come out underneath it */
  function rise() { const t = ahead('harvester', WINDOW), deep = -r.air / DEEP; r.burst = true; r.vy = lerp(7, 16, deep); r.aim = t && Math.abs(t.x - r.x) < 7.5 && deep > .3 ? t : null; if (r.aim) r.vy = clamp(-r.air / Math.max(.12, (r.z - r.aim.z - 2) / r.v), 9, 40); SOUND.play('swing'); }
  function breach() { r.vy = Math.min(r.vy, 14); shake = .7; SOUND.play('boom'); const y = H(r.x, r.z); for (let i = 0; i < 3; i++) spray(r.x + (i - 1) * 2, y + .5, r.z, ['#d3c0a6', '#9c866e', '#fff0d4'], 14, 9, { up: 9, size: 2.4, life: .9, vz: -8 }); }
  function depth(dt, on) {
    const want = on && input.held && !r.spent, was = r.air; if (!input.held) r.spent = false;
    if (r.vy > 0 || r.air > 0) { if (r.air > 0) r.vy -= 25 * dt; r.air += r.vy * dt; if (r.aim) r.x += (r.aim.x - r.x) * ease(9, dt); if (was < 0 && r.air >= 0) breach(); if (was > 0 && r.air <= 0) { r.vy = 0; r.burst = false; r.aim = null; if (!want) { r.air = 0; shake = .4; SOUND.play('hit'); } spray(r.x, H(r.x, r.z) + 1, r.z - 2, '#d3c0a6', 26, 9, { up: 6, size: 2 }); } }
    else if (want) { if (r.air > -.2) { SOUND.play('dodge'); spray(r.x, H(r.x, r.z) + .5, r.z - 2, ['#d3c0a6', '#9c866e'], 24, 8, { up: 6, size: 2 }); } r.air = lerp(r.air, -DEEP, ease(5.5, dt)); r.breath -= dt; if (r.breath <= 0) { r.spent = true; rise(); } }
    else if (r.air < -.8) rise(); else r.air = lerp(r.air, 0, ease(8, dt)); if (r.air > -1) r.breath = Math.min(BREATH, r.breath + dt * 2.4);
  }
  function link(points, label, x, y, z) { r.chain++; r.link = LINK; r.best = Math.max(r.best, r.chain); const k = Math.min(r.chain, 10); r.score += points * k; if (label) float(k > 1 ? `${label} ×${k}` : label, x, y, z, 'gold'); if (r.chain % 5 === 0) { SOUND.play('relic'); heal(1); } }
  const broke = why => { if (r.chain > 2) float(why, hero.x, G.H(r.x, r.z) + 6, r.z - 6, 'red'); r.chain = 0; r.link = 0; };

  function rail(dt) {
    hero.rollCool = 1; rider(dt); const on = !G.lock && !hero.dead; r.dent = Math.max(0, (r.dent || 0) - dt); const pace = 26 + Math.min(r.chain, 8) * 1.1; r.v = lerp(r.v, hero.dead ? 6 : r.go ? (r.dent ? 15 : pace) : 15, ease(1.8, dt)); r.vx = lerp(r.vx, on ? input.side * TURN : r.over ? -r.x * 2 : 0, ease(on ? 10 : 5, dt)); r.x = clamp(r.x + r.vx * dt, -15, 15); r.z -= r.v * dt; depth(dt, on);
    if (r.link > 0 && on) { r.link -= dt; if (r.link <= 0) broke('Chain over'); }
    const top = H(r.x, r.z), y = top + .6 + Math.sin(G.t * 2.4) * .25 + r.air, p = r.path; if (Math.hypot(p[0][0] - r.x, p[0][2] - r.z) > .8) { p.unshift([r.x, y, r.z]); if (p.length > 100) p.pop(); } poseWorm(beast, (d, o) => { const h0 = Math.hypot(p[0][0] - r.x, p[0][2] - r.z); if (d < h0) { const q = d / h0; return o.set(lerp(r.x, p[0][0], q), lerp(y, p[0][1], q), lerp(r.z, p[0][2], q)); } const k = (d - h0) / .8, i = Math.min(p.length - 2, k | 0), q = Math.min(1, k - i); return o.set(lerp(p[i][0], p[i + 1][0], q), lerp(p[i][1], p[i + 1][1], q), lerp(p[i][2], p[i + 1][2], q)); });
    const under = r.air < -2; hump.forEach((m, i) => { const q = p[Math.min(p.length - 1, 3 + i * 8)]; m.visible = under; m.position.set(q[0], H(q[0], q[2]) - .3, q[2]); }); hero.x = r.x; hero.y = y + 2.75; hero.z = r.z + 3.4; const m = hero.m; posePerson(m, dt, { crouch: .35, reach: 1, windy: 1.1, up: r.over || (r.burst && r.air > 1) }); m.root.position.set(hero.x, hero.y, hero.z); m.root.rotation.set(hero.dead ? -1.3 : 0, Math.PI - r.vx * .019, r.vx * .01); m.root.visible = !under && !(hero.safe > 0 && !hero.dead && Math.sin(G.t * 38) > .3);
    if (r.air < 1) for (let i = 0; i < 2; i++) { const q = i ? 1 : -1; spray(r.x + q * 2.7, top + .5, r.z + 1, ['#d3c0a6', '#c9a878'], 1, 3, { up: 5, size: 1.8, vx: q * 5, vz: -r.v * .4 }); }
    r.cy = lerp(r.cy ?? top, top + Math.max(0, r.air) * .55, ease(6, dt)); if (r.shot === 'intro') look(r.x + 8.5, y + 3.4, r.z - 13, r.x, y + 1.6, r.z + 1, { k: 9, exact: 1, cut: V.cut }); if (!r.shot) look(r.x * .8, r.cy + 9.6, r.z + (cam.aspect < 1 ? 19 : 15.5), r.x * .85, r.cy + 2.2, r.z - 15, { k: 9, exact: 1, fov: 60 + (r.v - 26) * .7 });
  }

  function step(dt) {
    const on = !G.lock && !hero.dead; for (const t of hits) {
      if (t.kind === 'chip' || t.kind === 'chips') t.m.rotation.y = G.t * 2; if (t.off) continue; const dz = r.z - 1 - t.z, d = Math.abs(t.x - r.x);
      if (t.kind === 'harvester') { if (dz < 150 && dz > -10) { if (Math.random() < 9 * dt) spray(t.x - 1.2, t.m.position.y + 9, t.z - 1.4, ['#4a4038', '#6a5c4e'], 1, 1, { up: 5, g: -1, life: 1.8, size: 4 }); t.m.position.y = H(t.x, t.z) + .1 + Math.sin(G.t * 21 + t.x) * .04; } const near = dz > 2 && dz < WINDOW && d < 7.5, go = near && r.air < -2; t.ring.material.opacity = dz > 90 || dz < -4 ? 0 : go ? .95 : .35 + Math.sin(G.t * 6) * .15; t.ring.material.color.set(go ? '#7dffb0' : '#ffcf5c'); const k = go ? 1.15 : 1; t.ring.scale.set(k, 1, k); }
      if (!on) continue; if (t.kind === 'ridge') { if (t.first && !r.tips.dive && dz < 34 && dz > 4) { if (input.held || (t.wait = (t.wait || 0) + dt) > 1.6) r.tips.dive = 1; else G.slow = .12; } if (dz < 0) t.off = 1; continue; }
      if (t.kind === 'chips') { if (Math.abs(dz) < 2.6 && d < 3.8 && r.air > -3) { t.off = 1; G.scene.remove(t.m); S.chips++; r.score += 5; SOUND.play('chip'); spray(t.x, t.m.position.y, t.z, '#48f0ff', 8, 4); if (++r.picked % 12 === 0) heal(1); if (r.link > 0) r.link = LINK; } continue; }
      if (t.kind === 'rock') { if (Math.abs(dz) < 2.6 && d < 4 && r.air > -3.4 && r.air < 3.2 && !(r.burst && r.air < 0)) { if (hurt(1, null, 'Pipeline blocked')) { t.off = 1; G.scene.remove(t.m); SOUND.play('boom'); broke('Chain broken'); spray(t.x, H(t.x, t.z) + 3, t.z, ['#573f31', '#8d6f55'], 30, 10, { vz: -12, up: 7, size: 2.4 }); } } continue; }
      if (t.kind === 'harvester' && Math.abs(dz) < 6.5 && d < 6.8) {
        const y = H(t.x, t.z); if (r.burst && r.air > -2.4) { gone(t); wreck(t, 21); r.eaten++; S.foes++; G.slow = .34; shake = 1.1; SOUND.play('boom'); SOUND.play('worm'); spray(t.x, y + 4, t.z, ['#2b2724', '#8a7458', '#b3202e', '#6b5a48'], 34, 15, { up: 13, size: 3, life: 1.2, vz: -14 }); spray(t.x, y + 4, t.z, ['#ff9a3d', '#e07a26', '#ffd27a'], 46, 11, { up: 10, size: 2.2, life: 1.4, g: 7, vz: -10 }); link(250, BIG[r.eaten % BIG.length], t.x, y + 9, t.z - 10); }
        else if (r.air > -2.4) { gone(t); wreck(t, 11); r.dent = .7; shake = .8; SOUND.play('boom'); spray(t.x, y + 3, t.z, ['#2b2724', '#8a7458', '#b3202e'], 40, 11, { up: 8, size: 3.4, life: 1, vz: -12 }); link(80, r.tips.ram ? 'Rammed' : 'Rammed. Dive for more', t.x, y + 8, t.z - 8); r.tips.ram = 1; }
      }
    }
    // the hordes: they run, and it does not help
    foes[0].count = foes[1].count = 0; for (const q of squads) { if (q.z - r.z > 30 || r.z - q.z > 170) continue; const near = r.z - q.z < 46; for (const m of q.men) {
      if (m.dead) { m.dead += dt; m.vy -= 22 * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt; if (m.dead > 1.5) continue; dummy.rotation.set(m.dead * m.spin, m.yaw, m.dead * m.spin * .6); }
      else { if (near) { m.z -= m.run * dt; m.x += Math.sign(m.x - r.x) * dt * .8; } m.y = H(m.x, m.z) + Math.abs(Math.sin(G.t * 9 + m.ph)) * (near ? .16 : .03); dummy.rotation.set(0, near ? m.yaw : m.yaw + Math.sin(G.t * .7 + m.ph), 0);
        if (on && Math.abs(m.z - r.z + 1) < 3.2 && Math.abs(m.x - r.x) < (r.burst ? 6 : 4.4) && r.air > -2.6 && r.air < 3.4) { Object.assign(m, { dead: .001, vx: (m.x - r.x) * 2.6 + (Math.random() - .5) * 6, vy: 9 + Math.random() * 8, vz: -r.v * (.7 + Math.random() * .5), spin: 5 + Math.random() * 8 }); S.foes++; spray(m.x, m.y + 1, m.z, ['#1d1b22', '#c5283d', '#d3c0a6'], 4, 6, { up: 5, vz: -14, size: 1.5 }); if (!q.hit) { q.hit = 1; r.hordes++; shake = Math.max(shake, .35); SOUND.play('hit'); link(0, SMALL[r.hordes % SMALL.length], q.x, H(q.x, q.z) + 6, q.z - 10); } else if (Math.random() < .4) SOUND.play('pop'); r.score += 10 * Math.min(r.chain || 1, 10); } }
      dummy.position.set(m.x, m.y, m.z); dummy.scale.setScalar(1.35); dummy.updateMatrix(); const f = foes[Math.sin(G.t * (near ? 13 : 3) + m.ph) > 0 ? 0 : 1]; if (f.count < 90) f.setMatrixAt(f.count++, dummy.matrix); } }
    for (const f of foes) f.instanceMatrix.needsUpdate = true;
    if (on) { count(r.score ? `Score ${r.score.toLocaleString('en-US')}` : ''); $('atk').dataset.word = r.air < -2 && input.held ? 'Let go' : 'Dive'; if (r.air < -1) meter('Breath', r.breath / BREATH, r.breath < .9 ? 'hot' : ''); else if (r.chain > 1) meter(`Chain ×${Math.min(r.chain, 10)}`, r.link / LINK); else meter(null); }
  }
  /* a harvester comes apart in big pieces: tracks, stacks, plates and the hopper */
  function wreck(t, up) {
    const Q = [[bx(2.2, 2, 5, 0, 0, 0), '#2b2724'], [bx(2.2, 2, 5, 0, 0, 0), '#2b2724'], [cy(.6, .8, 3.6), '#2b2724'], [cy(.6, .8, 3.6), '#2b2724'], [bx(4, .5, 5), '#8a7458'], [bx(4, .5, 5), '#8a7458'], [bx(3, 2.2, 3.4), '#6b5a48'], [bx(3, 2.2, 3.4), '#6b5a48'], [cy(1.3, 1.3, 4, 0, 0, 0, 0, 0, Math.PI / 2), '#3a3430'], [bx(3, .5, 2.4), '#e07a26'], [bx(.4, 1.4, 4.5), '#b3202e']], y = H(t.x, t.z) + 3, bits1 = Q.map((p, i) => { const m = at(solid([p]), t.x + (i % 3 - 1) * 2.4, y + (i % 4), t.z + (i % 5 - 2) * 2, G.scene), a = i * 2.4; return { m, vx: Math.cos(a) * (6 + i % 4 * 3), vy: up * (.6 + (i * 7 % 5) * .14), vz: -r.v * (.7 + (i % 3) * .3), s: 2 + i % 4 }; }); let life = 0;
    G.ticks.push(dt => { life += dt; for (const b of bits1) { b.vy -= 22 * dt; b.m.position.x += b.vx * dt; b.m.position.y += b.vy * dt; b.m.position.z += b.vz * dt; b.m.rotation.x += b.s * dt; b.m.rotation.z += b.s * .7 * dt; } if (life > 2) { for (const b of bits1) { G.scene.remove(b.m); b.m.geometry.dispose(); } return true; } });
  }
  function gone(t) { t.off = 1; G.scene.remove(t.m, t.ring); }

  async function script() {
    const touch = document.body.classList.contains('touch'); SOUND.music('ride'); G.lock++; banner('The ride', 'North, to the gate'); r.shot = 'intro'; V.cut = true; await wait(2.4); r.shot = false; G.lock--; r.go = true; goal('Plough through the hordes.'); await until(() => r.z < -178 || hero.dead); goal(touch ? 'Hold Dive to go under the rock.' : 'Hold Space to go under the rock.'); await until(() => r.z < -270 || hero.dead); goal('Dive, then let go when the ring turns green, and burst up through the harvester.'); await until(() => r.z < -410 || hero.dead); goal('Keep the chain going, all the way to the gate.');
    await until(() => r.z < -LEN + 62 && !hero.dead); G.lock++; r.over = true; r.shot = true; meter(null); count(''); const gz = -LEN - 14, n = hits.filter(t => t.kind === 'harvester').length; let old = 0; try { old = +localStorage.getItem('jobquest-worm-best') || 0; if (r.score > old) localStorage.setItem('jobquest-worm-best', r.score); } catch {} look(17, 6, gz + 34, 0, 9, gz, { k: 3 }); goal(''); float('Your badge does not open this gate!', 0, H(0, gz) + 21, gz + 6, 'bark', 'House Harkonot', true); await until(() => r.z < gz + 9); gate.visible = false; SOUND.music(null); SOUND.play('boom'); shake = 2; spray(0, 9, gz, ['#343852', '#7a2c3d', '#ffc05a', '#fff'], 150, 22, { up: 12, life: 1.5, size: 5 }); banner(`${r.eaten} of ${n} harvesters · chain of ${r.best}`, `${r.score.toLocaleString('en-US')} points${old && r.score > old ? ', a new best' : ''}`); await wait(2.6); SOUND.play('boom'); await fade(true, true);
  }
  return { ground, build, step, script, get r() { return r; }, hits: () => hits, squads: () => squads, LEN };
})();
