/* The flight, first leg: an upright arcade shooter with solid ships. Everything happens on the flat plane y = 0, seen
   from high above and a little behind: the ship holds the bottom of the screen, and the Ghost Fleet (fleet.js), the
   rocks and the upgrades drop in from the top, toward +z. The guns fire on their own. Fins is the one button: the ship
   whips round and the wings cut whatever is close. It plays the same upright and sideways, only the field changes shape. */
const SWARM = (() => {
  const CREW = {
    drone: { ship: 'egg', size: .62, r: 1.5, hp: 2, tilt: .95 },
    dart: { ship: 'beetle', size: .55, r: 1.5, hp: 2, tilt: .9 },
    gunship: { ship: 'gunship', size: .62, r: 2.9, hp: 30, tilt: .4, reload: 1.7, stay: 10 },
    heavy: { ship: 'moon', size: .56, r: 5.2, hp: 760, tilt: .9, reload: 1.5, stay: 1e9 }
  };
  // each upgrade: [name, seconds between shots, [sideways offset, angle] for every barrel]
  const GUNS = [
    ['Cover letter', .17, [[-.45, 0], [.45, 0]]], ['Follow-up', .16, [[0, 0], [-1, 0], [1, 0]]], ['Referral', .15, [[0, 0], [-.8, 0], [.8, 0], [-1.3, -.16], [1.3, .16]]],
    ['Warm intro', .14, [[-.4, 0], [.4, 0], [-1, -.1], [1, .1], [-1.5, -.26], [1.5, .26]]], ['Whole network', .12, [[0, 0], [-.7, 0], [.7, 0], [-1.1, -.12], [1.1, .12], [-1.5, -.27], [1.5, .27], [-1.7, -.45], [1.7, .45]]]];
  const BARKS = ['We loved meeting you!', 'Circling back soon!', 'Any day now!', 'Still finalizing!', 'Great question!', 'You are top of mind!'];
  const FIN = 3.7;                                     // how far the wings reach when they swing
  let f, B = {};
  const rand = (a, b) => a + Math.random() * (b - a), one = a => a[Math.random() * a.length | 0], add = (m, x, y, z) => at(m, x, y, z, G.scene), gone = list => list.filter(o => o.off ? (G.scene.remove(o.m), false) : true);

  /* ---------- the field: what the camera above can see, worked out again whenever the screen changes shape ---------- */
  const TILT = .36, eye = new T.PerspectiveCamera(50, 1, .1, 200);
  function field() {
    if (B.a === cam.aspect) return; const a = cam.aspect, D = a < 1 ? 38 : 31; eye.aspect = a; eye.position.set(0, D * Math.cos(TILT), D * Math.sin(TILT)); eye.lookAt(0, 0, 0); eye.updateProjectionMatrix(); eye.updateMatrixWorld();
    const pt = (x, y) => { const p = V3(x, y, .5).unproject(eye).sub(eye.position); return p.multiplyScalar(-eye.position.y / p.y).add(eye.position); };
    B = { a, seen: a < 1 ? 7.5 : 3, y: eye.position.y, z: eye.position.z, top: pt(0, 1).z, end: pt(0, -1).z, lo: pt(0, a < 1 ? -.5 : -.72).z, hi: pt(0, .3).z, half: Math.min(19, pt(1, -.3).x - 1.7) }; // seen: guns only bite once a ship is clear of the top edge and the goal
  }

  /* ---------- the ship ---------- */
  function steer(dt) {
    field(); const on = !G.lock && !hero.dead && f.go, m = f.m, was = hero.roll > 0; if (input.atk) input.roll = true; if (!on) input.roll = false; rider(dt);
    if (hero.roll > 0 && !was) { hero.rollCool = .72; f.cut = new Set(); const l = Math.hypot(input.x, input.y), k = 25; f.vx += l > .2 ? input.x / l * k : 0; f.vz -= l > .2 ? input.y / l * k : k; f.turn = f.vx < 0 ? 1 : -1; SOUND.play('swing'); }
    const q = hero.roll > 0 ? 3 : 9, sp = 21 * PERK.top(); f.vx = lerp(f.vx, on ? input.x * sp : 0, ease(q, dt)); f.vz = lerp(f.vz, on ? -input.y * sp : 0, ease(q, dt));
    if (f.calm) { f.x = lerp(f.x, 0, ease(1.6, dt)); f.z = lerp(f.z, B.lo - 1, ease(1.6, dt)); f.vx = f.vz = 0; } f.x = clamp(f.x + f.vx * dt, -B.half, B.half); f.z = clamp(f.z + f.vz * dt, B.hi, B.lo); if (hero.dead) { f.sink = (f.sink || 0) + dt * 9; m.rotation.x += dt; }
    const spin = hero.roll > 0 ? (1 - hero.roll / .5) * TAU * f.turn : 0; m.position.set(f.x, -(f.sink || 0), f.z); if (!hero.dead) m.rotation.set(clamp(f.vz * .012, -.25, .25), Math.PI + spin, clamp(f.vx * .032, -.7, .7), 'YXZ');
    m.visible = !(hero.safe > 0 && !hero.dead && Math.sin(G.t * 38) > .3); m.sides.forEach((w, i) => w.rotation.z = lerp(w.rotation.z, (i ? 1 : -1) * (hero.roll > 0 ? -.12 : .04), ease(14, dt))); m.flames.forEach(v => v.scale.set(1, 1, (f.calm ? 1.6 : 1) * (.7 + Math.random() * .5)));
    f.arc.visible = hero.roll > 0; f.arc.position.set(f.x, .3, f.z); f.arc.rotation.y = spin; f.arc.children.forEach(v => v.material.opacity = Math.min(1, hero.roll * 4)); f.glow.position.set(f.x, -.4, f.z); f.glow.material.opacity = f.hot > 0 ? .4 + Math.sin(G.t * 16) * .12 : 0;
    hero.x = f.x; hero.y = 0; hero.z = f.z; f.seen += dt; if (!V.shot || !V.shot.held) look(f.x * .1, B.y, B.z, f.x * .1, 0, 0, { k: Math.min(9, 2.4 + f.seen * 1.5), exact: 1, fov: 50 });
    if (hero.roll > .05) slash();
  }
  function slash() {
    const hit = (o, r) => !o.off && !f.cut.has(o) && Math.hypot(o.x - f.x, o.z - f.z) < FIN + r && f.cut.add(o);
    for (const o of f.foes) if (hit(o, o.k.r * .8)) { stopT = Math.max(stopT, .05); shake = Math.max(shake, .25); spray(o.x, 1, o.z, ['#ffffff', '#7ff0ff'], 12, 12, { g: 0, size: 2.4, life: .35 }); wound(o, 12 * PERK.hit(), true); }
    for (const o of f.things) if (o.rock && hit(o, o.r)) crumble(o); for (const b of f.fire) if (hit(b, .4)) { b.off = 1; SOUND.play('pop'); spray(b.x, 0, b.z, '#7ff0ff', 6, 7, { g: 0, size: 2, life: .3 }); }
  }

  /* ---------- the Ghost Fleet ---------- */
  function wave(list) { // each entry: [seconds, kind]; formations are drawn up here
    f.clock = 0; f.queue = []; const wide = B.half * .8;
    for (const [t, kind] of list) { const x = rand(-1, 1) * wide * .5, put = (dt, o) => f.queue.push({ t: t + dt, kind, ...o });
      if (kind === 'drone') { const n = B.a < 1 ? 5 : 7, gap = Math.min(3.6, wide * 2 / (n + 1)), ph = rand(0, 6), v = Math.random() < .5; for (let k = 0; k < n; k++) { const s = k - (n - 1) / 2; put(v ? Math.abs(s) * .28 : k * .2, { x: v ? s * gap : x * .4, ph: v ? ph : ph - k * .45, amp: v ? 1.2 : wide * .75 }); } }
      else if (kind === 'dart') for (let k = 0; k < 4; k++) put(k * .55, { x: (k % 2 ? 1 : -1) * rand(.2, 1) * wide }); else put(0, { x: kind === 'heavy' ? 0 : x }); }
    f.queue.sort((a, b) => a.t - b.t); return until(() => !f.queue.length && !f.foes.length && !hero.dead);
  }
  function spawn(q) {
    const k = CREW[q.kind], m = fleet(k.ship, k.size), o = { ...q, k, m, hp: k.hp, max: k.hp, z: B.top - k.r - 2, x0: q.x, age: 0, vx: 0, stay: k.stay || 0, timer: rand(1, 3), flash: 0, turn: 0 }; m.rotation.order = 'YXZ'; add(m, o.x, 0, o.z); f.foes.push(o);
    if (q.kind === 'heavy') { meter(null); bossBar('The Applicant Tracker', o); } else if (Math.random() < .3) float(one(BARKS), 0, 0, 0, 'bark', 'Ghost Fleet');
  }
  function shoot(o, a, v = 13, x = o.x, z = o.z) { const m = new T.Group(); m.add(new T.Mesh(ball, GLOW('#ff5fa8')), halo('#ff4fa0', 2.6, .8)); add(m, x, 0, z); f.fire.push({ m, x, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v }); }
  function stepFoes(dt) {
    f.clock += dt; while (f.queue.length && f.queue[0].t <= f.clock) spawn(f.queue.shift()); const wide = B.half * .85;
    for (const o of f.foes) {
      const k = o.k, was = o.x, aim = Math.atan2(f.x - o.x, f.z - o.z); o.age += dt; o.flash -= dt; let spin = 0;
      if (o.kind === 'drone') { o.z += 9 * dt; o.x = clamp(o.x0 + Math.sin(o.age * 1.6 + o.ph) * o.amp, -B.half, B.half); if ((o.timer -= dt) < 0) { o.timer = rand(3, 6); if (o.z < f.z - 9 && Math.random() < .5) { shoot(o, aim, 11); SOUND.play('shot'); } } }
      else if (o.kind === 'dart') { if (o.age < 1.1) { o.z = lerp(o.z, B.top + 6, ease(4, dt)); o.x = lerp(o.x, clamp(f.x, -wide, wide), ease(1.6, dt)); o.dive = null; } else { if (!o.dive) { o.dive = clamp((f.x - o.x) * .7, -7, 7); SOUND.play('dodge'); } o.z += Math.min(30, (o.age - 1.1) * 60) * dt; o.x += o.dive * dt; } }
      else { const big = o.kind === 'heavy', low = big && o.hp < o.max * .5, hold = B.top + (big ? k.r + (B.a < 1 ? 8.5 : 1.5) : 7); o.stay -= dt; if (o.stay > 0) o.z = lerp(o.z, hold, ease(1.6, dt)); else o.z += 9 * dt; o.x = clamp(o.x0 + Math.sin(o.age * (low ? 1.1 : .75)) * wide * (big ? .55 : .7), -wide, wide);
        if (!G.lock && !hero.dead && o.age > 1.8 && (o.timer -= dt) < 0) { o.timer = k.reload * (low ? .72 : 1); o.n = (o.n || 0) + 1; SOUND.play('shot'); const front = o.z + k.r * .6;
          if (!big) for (const s of [-.28, 0, .28]) shoot(o, aim + s, 12, o.x, front); else if (o.n % 3 === 0) for (let i = 0; i < 11; i++) shoot(o, (i - 5) * .27 + (o.n % 2) * .13, 9.5, o.x, front); else for (const s of low ? [-.5, -.25, 0, .25, .5] : [-.3, 0, .3]) shoot(o, aim + s, 12.5, o.x, front); }
        if (big) { spin = Math.sin(o.age * .6) * .25; if (low && Math.random() < dt * 14) spray(o.x + rand(-4, 4), 3, o.z + rand(-3, 4), ['#ffc93c', '#ff8a2a', '#6a5f5c'], 2, 3, { g: -2, up: 3, size: 3, life: 1 }); } }
      o.vx = lerp(o.vx, (o.x - was) / dt, ease(8, dt)); o.m.position.set(o.x, 0, o.z); o.m.rotation.set(k.tilt, Math.PI + clamp(o.vx * .02, -.5, .5) + spin, clamp(-o.vx * .03, -.6, .6)); o.m.skin.material = o.flash > 0 ? FLASH : TOON; for (const h of o.m.lights) h.material.opacity = .35 + .3 * Math.max(0, 1 - o.timer * 1.6);
      if (Math.hypot(o.x - f.x, o.z - f.z) < k.r * .8 + 1.1 && struck('Ghosted') && o.hp < 9) kill(o); if (o.z > B.end + k.r + 2) { o.off = 1; f.chain = 0; }
    }
    f.foes = gone(f.foes);
  }
  function struck(why) { if (!hurt(1, null, why)) return false; f.gun = Math.max(0, f.gun - 1); f.chain = 0; tally(); return true; } // a hit costs a heart and one step of the guns
  function wound(o, n, fins) { if (o.flash < -.16) o.flash = .05; o.hp -= n; if (o.hp <= 0) kill(o, fins); else SOUND.play('hit'); }
  function kill(o, fins) {
    if (o.off) return; o.off = 1; f.down++; f.chain++; f.pity++; S.foes++; const big = o.kind === 'heavy'; SOUND.play(big ? 'boom' : 'pop'); spray(o.x, 0, o.z, ['#fff3c4', '#ffc93c', '#ff8a2a', '#ff5a3c'], big ? 120 : 20, big ? 22 : 11, { g: 0, size: big ? 7 : 3.4, life: big ? 1.5 : .7 }); tally();
    if (big) { bossBar(null); f.queue = []; f.fire.forEach(b => b.off = 1); f.foes.forEach(q => { if (!q.off) kill(q); }); shake = 1.5; G.slow = .9; return; }
    if (o.kind === 'gunship' || f.pity >= 12) { f.pity = 0; f.gift++; gift(o, hero.hp <= 2 ? 'heart' : f.gun < GUNS.length - 1 && (f.gift % 3 || f.seek > 1) ? 'gun' : f.seek < 2 ? 'seek' : 'heart'); } else if (fins || f.chain % 3 === 0) gift(o, 'chip');
  }
  const tally = () => count(`Ghosts: ${f.down} \u00b7 ${GUNS[f.gun][0]}`);

  /* ---------- guns ---------- */
  const ball = new T.SphereGeometry(.4, 10, 8), bolt = new T.BoxGeometry(.2, .16, 1.7), dash = new T.BoxGeometry(.34, .3, 1);
  function guns(dt) {
    f.wait -= dt; f.hot = Math.max(0, f.hot - dt); f.lob -= dt; const on = !G.lock && !hero.dead && f.go && !f.calm, [, gap, barrels] = GUNS[f.gun];
    if (on && f.wait <= 0 && hero.roll <= 0) { f.wait = gap * (f.hot > 0 ? .55 : 1); if ((f.beat = !f.beat)) SOUND.play('shot'); for (const [x, a] of barrels) { const m = new T.Mesh(bolt, GLOW(f.hot > 0 ? '#8ff4ff' : '#fff2b0')); m.rotation.y = -a; add(m, f.x + x, 0, f.z - 2); f.shots.push({ m, x: f.x + x, z: f.z - 2, vx: Math.sin(a) * 58, vz: -Math.cos(a) * 58, n: 1 }); } }
    if (on && f.seek && f.lob <= 0 && f.foes.length) { f.lob = f.seek > 1 ? .75 : 1.3; for (const s of [-1, 1]) { const m = new T.Group(); m.add(new T.Mesh(dash, GLOW('#c9a6ff')), halo('#9a6bff', 2, .7)); add(m, f.x + s * 2, 0, f.z); f.shots.push({ m, x: f.x + s * 2, z: f.z, vx: s * 16, vz: -8, n: 4, seek: 1, t: 0 }); } }
    for (const b of f.shots) {
      if (b.seek) { b.t += dt; let to = null, d = 1e9; for (const o of f.foes) { const q = Math.hypot(o.x - b.x, o.z - b.z); if (!o.off && q < d && o.z > B.top + B.seen) { d = q; to = o; } } if (to) { const a = Math.atan2(to.x - b.x, to.z - b.z), e = ease(3 + b.t * 5, dt); b.vx = lerp(b.vx, Math.sin(a) * 34, e); b.vz = lerp(b.vz, Math.cos(a) * 34, e); } b.m.rotation.y = Math.atan2(b.vx, b.vz); if (b.t > 3) b.off = 1; }
      const was = b.z; b.x += b.vx * dt; b.z += b.vz * dt; b.m.position.set(b.x, 0, b.z); if (b.z < B.top - 1 || Math.abs(b.x) > B.half + 14) b.off = 1; if (b.off) continue; const a = Math.min(was, b.z) - .7, c = Math.max(was, b.z) + .7;
      for (const o of f.foes) if (!o.off && o.z > B.top + B.seen && Math.abs(o.x - b.x) < o.k.r * .92 + .3 && o.z + o.k.r * .8 > a && o.z - o.k.r * .8 < c) { b.off = 1; spray(b.x, .5, Math.max(b.z, o.z), '#fff3c4', 2, 6, { g: 0, size: 1.8, life: .2 }); wound(o, b.n); break; }
      if (!b.off) for (const o of f.things) if (o.rock && !o.off && Math.abs(o.x - b.x) < o.r + .2 && o.z + o.r > a && o.z - o.r < c) { b.off = 1; if ((o.hp -= b.n) <= 0) crumble(o); break; }
    }
    f.shots = gone(f.shots);
    for (const b of f.fire) { b.x += b.vx * dt; b.z += b.vz * dt; b.m.position.set(b.x, 0, b.z); if (Math.hypot(b.x - f.x, b.z - f.z) < 1.15 && struck('No reply')) b.off = 1; if (b.z > B.end + 2 || b.z < B.top - 8 || Math.abs(b.x) > B.half + 12) b.off = 1; } f.fire = gone(f.fire);
  }

  /* ---------- rocks, chips and upgrades ---------- */
  const badges = {}; // an upgrade says what it is, so nobody has to learn a colour code
  const badge = (t, a, b) => { const m = new T.Sprite(badges[t] ||= new T.SpriteMaterial({ transparent: true, depthTest: false, map: paint(256, 112, (c, w, h) => { c.fillStyle = a; c.beginPath(); c.roundRect(6, 6, w - 12, h - 12, 30); c.fill(); c.lineWidth = 7; c.strokeStyle = '#fff6e4'; c.stroke(); c.fillStyle = b; c.font = '900 58px "Nunito Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, h / 2 + 4); }) })); m.scale.set(4, 1.75, 1); return m; };
  function gift(o, kind) {
    let m; if (kind === 'chip') { m = chip('#48f0ff'); m.scale.setScalar(.85); m.rotation.x = -.5; } else if (kind === 'heart') { m = solid([[bl(.7, -.45, .3, 0), '#ff4d62'], [bl(.7, .45, .3, 0), '#ff4d62'], [cn(1, 1.4, 0, -.45, 0, Math.PI), '#ff4d62']]); m.rotation.x = -1.1; } else { m = new T.Group(); m.add(kind === 'gun' ? badge('GUN +', '#e9b949', '#1a1206') : badge('SEEK +', '#7b5cff', '#ffffff')); }
    m.add(halo(kind === 'heart' ? '#ff8fa0' : kind === 'seek' ? '#9a6bff' : kind === 'gun' ? '#ffd977' : '#5fdcff', kind === 'chip' ? 2.6 : 5.5, .45)); drop({ kind, m, x: clamp(o.x, -B.half, B.half), z: o.z, r: kind === 'chip' ? 2 : 2.6, v: kind === 'chip' ? 9 : 6.5 });
  }
  function drop(o) { add(o.m, o.x, 0, o.z); f.things.push(o); }
  function crumble(o) { o.off = 1; SOUND.play('hit'); spray(o.x, 0, o.z, ['#94788c', '#b9a4ff', '#ffb84d'], 14, 9, { g: 0, size: 2.6 }); if (Math.random() < .3) gift(o, 'chip'); }
  function take(o) {
    if (o.kind === 'chip') { S.chips++; SOUND.play('chip'); spray(f.x, 0, f.z, '#48f0ff', 8, 4, { g: 0 }); if (f.hot <= 0 && (f.fuel += .125) >= .99) { f.fuel = 0; f.hot = 7; SOUND.play('ring'); float('Overclocked', f.x, 2, f.z - 2, 'gold'); } return; }
    if (o.kind === 'heart') { heal(1); return; } SOUND.play('relic'); spray(f.x, 0, f.z, o.kind === 'gun' ? '#ffd977' : '#b79cff', 24, 9, { g: 0, size: 2.6 }); if (o.kind === 'gun') { f.gun = Math.min(GUNS.length - 1, f.gun + 1); float(GUNS[f.gun][0], f.x, 2, f.z - 2, 'gold'); } else { f.seek++; f.lob = 0; float('Seekers', f.x, 2, f.z - 2, 'gold'); } tally();
  }
  function stepThings(dt) {
    if (f.rocks && !G.lock && f.go && (f.next -= dt) <= 0) { f.next = f.rocks; const r = rand(.8, 1.9), m = new T.Mesh(one(f.rk), TOON); m.scale.setScalar(r); drop({ rock: 1, m, r, hp: r > 1.4 ? 5 : 3, spin: rand(-2, 2), x: Math.random() < .3 ? f.x : rand(-1, 1) * B.half, z: B.top - 3, v: rand(9, 15), vx: rand(-2, 2) }); }
    for (const o of f.things) {
      const d = Math.hypot(o.x - f.x, o.z - f.z); o.z += o.v * dt; if (o.vx) o.x += o.vx * dt; if (!o.rock && d < 6.5 && !hero.dead) { const e = ease(4.5, dt); o.x = lerp(o.x, f.x, e); o.z = lerp(o.z, f.z, e); } // what you want leans toward you
      o.m.position.set(o.x, 0, o.z); if (o.rock) { o.m.rotation.x += o.spin * dt; o.m.rotation.y += dt; } else if (o.kind === 'chip') o.m.rotation.y = G.t * 2;
      if (d < (o.rock ? o.r * .8 + 1 : o.r) && !hero.dead) { if (!o.rock) { o.off = 1; take(o); } else if (struck('Layoff belt')) crumble(o); } if (o.z > B.end + 3) o.off = 1;
    }
    f.things = gone(f.things); if (!G.boss && f.go && !f.calm) meter(f.hot > 0 ? 'Overclocked' : 'Chips to overclock', f.hot > 0 ? f.hot / 7 : Math.max(.02, f.fuel), f.hot > 0 ? '' : 'cool');
  }

  /* ---------- the scene ---------- */
  const DUNES = () => paint(1024, 512, (g, w, h) => { for (let y = 0; y < h; y++) { g.fillStyle = mix('#e8a558', '#b0602f', .5 + .5 * Math.sin(y * .07 + Math.sin(y * .023) * 3)); g.fillRect(0, y, w, 1); } const R = rng(2); for (let i = 0; i < 520; i++) { g.strokeStyle = `rgba(${R() < .5 ? '255,226,170' : '110,50,24'},.2)`; g.lineWidth = .6 + R() * 2; g.beginPath(); const x = R() * w, y = R() * h; g.moveTo(x, y); g.bezierCurveTo(x + 30, y - 9, x + 60, y + 9, x + 110, y); g.stroke(); } for (let i = 0; i < 16; i++) { const x = R() * w, y = h * (.2 + R() * .6), r = 5 + R() * 16; g.fillStyle = 'rgba(96,44,24,.45)'; g.beginPath(); g.ellipse(x, y, r, r * .7, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,226,170,.5)'; g.beginPath(); g.ellipse(x, y, r, r * .7, 0, 2.4, 5); g.stroke(); } });
  const globe = (r, tint) => { const g = new T.Group(); g.add(new T.Mesh(new T.SphereGeometry(r, 64, 40), new T.MeshLambertMaterial({ fog: false, map: DUNES(), color: tint || '#fff' })), new T.Mesh(new T.SphereGeometry(r * 1.06, 48, 32), new T.MeshBasicMaterial({ color: tint || '#ffb86a', transparent: true, opacity: .3, side: T.BackSide, fog: false, depthWrite: false }))); return g; };
  function build() {
    G.H = () => -99; stage({ fog: '#2a1a52', near: 120, far: 330, sky: '#bcd0ff', ground: '#5a3a7a', fill: 2.3, sun: '#ffe2b0', power: 2.6, noShadow: true, dir: [6, 12, 8], dome: sky([[0, '#05061a'], [.35, '#17124a'], [.5, '#4a1d63'], [.7, '#1a1147'], [.86, '#3a1660'], [1, '#0d0f38']], { stars: 900, all: 1, orbs: [[.75, .3, 16, '#8fd0ff', 4, '#5a9ad8']] }) }); B = {}; field();
    const s = G.scene, m = ship(); m.scale.setScalar(.66); m.flames.forEach(q => q.visible = true); s.add(m); f = { m, x: 0, z: B.lo - 1, vx: 0, vz: 0, turn: 1, seen: 0, gun: 0, seek: 0, wait: 0, lob: 0, fuel: 0, hot: 0, foes: [], queue: [], clock: 0, things: [], shots: [], fire: [], down: 0, chain: 0, pity: 0, gift: 0, rocks: 0, next: 0, near: 0, v: 30, cut: new Set() };
    makeHero(0, 0, Math.PI); hero.show = false; hero.m.root.visible = false; hero.hp = maxHearts(); hero.ghost = true; f.arc = new T.Group(); for (const [r, w, o] of [[FIN, .5, 0], [FIN - .7, .22, .3]]) for (const q of [0, Math.PI]) { const a = new T.Mesh(new T.RingGeometry(r - w, r, 40, 1, q + o, 2.1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color('#7ff0ff').multiplyScalar(1.6), transparent: true, side: T.DoubleSide, depthWrite: false, fog: false, blending: T.AdditiveBlending })); f.arc.add(a); } s.add(f.arc); f.glow = halo('#5fdcff', 8, 0); s.add(f.glow);
    fleet.ready(); f.rk = [0, 1, 2].map(i => rockGeo(i * 3 + 1, ['#7a6a94', '#6a5a7e', '#94788c'][i])); const p = [], R = rng(4); for (let i = 0; i < 420; i++) p.push((R() - .5) * 130, -4 - R() * 46, R() * 150 - 100); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); f.dust = new T.Points(g, new T.PointsMaterial({ map: SOFT, depthWrite: false, color: '#cfe0ff', size: .55, transparent: true, opacity: .8 })); f.dust.frustumCulled = false; s.add(f.dust);
    f.big = globe(60); f.big.visible = false; f.under = globe(30, '#3f4684'); f.under.children[1].material.opacity = .1; f.under.position.set(-34, -130, -95); s.add(f.big, f.under); G.rail = steer; $('atk').dataset.word = 'Fins'; $('hud').classList.add('low'); steer(.001);
  }
  function tick(dt) {
    const P = f.dust.geometry.attributes.position; for (let i = 0; i < P.count; i++) { let z = P.getZ(i) + f.v * dt * (.6 + (i % 5) * .15); if (z > 50) z -= 150; P.setZ(i, z); } P.needsUpdate = true;
    if (f.go && !G.lock && !hero.dead && !f.calm) stepFoes(dt); guns(dt); stepThings(dt); f.under.position.z += dt * 1.6; f.under.rotation.y = G.t * .03; if (f.calm) { f.under.visible = false; f.big.visible = true; f.big.position.set(0, lerp(26, 0, Math.min(1, f.near)), lerp(-820, -118, f.near)); f.big.rotation.y = G.t * .03; }
  }
  async function script() {
    SOUND.music('flight'); const touch = document.body.classList.contains('touch'); G.lock++; V.cut = true; look(7, 4, f.z + 9, 0, .5, f.z - 3, { cut: true, k: 2, exact: 1, held: 1, fov: 56 }); banner('Starship flight', 'The long dark between offers'); await wait(2.2); V.shot = null; f.seen = 0; await wait(1.5); G.lock--; f.go = true; f.rocks = .5; tally(); goal(touch ? 'Slide to fly. Tap Fins to slash.' : 'Arrows to fly. Space to slash with the fins.'); await wait(8);
    f.rocks = 0; await wait(.8); G.lock++; await say('The ship\'s radio', 'Contact above. It is the Ghost Fleet. Every one of them said they would be in touch by Friday.'); G.lock--; goal('Shoot them down, or jam the fins at them.'); await wave([[.3, 'drone'], [3, 'drone'], [6, 'dart'], [9, 'drone'], [10.5, 'dart']]);
    await wait(.6); f.rocks = 1.6; goal('Catch what they drop. It upgrades the guns.'); await wave([[.3, 'gunship'], [3, 'drone'], [6, 'dart'], [9, 'gunship'], [10, 'drone'], [13, 'dart'], [15, 'drone']]);
    await wait(.6); f.rocks = 1.1; goal('Here comes the rest of the silence.'); await wave([[.3, 'dart'], [1.5, 'drone'], [4, 'gunship'], [5, 'gunship'], [8, 'drone'], [9.5, 'drone'], [12, 'dart'], [14, 'gunship'], [15, 'drone']]);
    f.rocks = 0; heal(1); await wait(.8); G.lock++; SOUND.play('worm'); shake = .5; await say('The Applicant Tracker', 'YOUR RÉSUMÉ COULD NOT BE PARSED. PLEASE RE-ENTER YOUR ENTIRE LIFE IN THE FIELDS BELOW.'); G.lock--; SOUND.music('boss'); goal('Take down the Applicant Tracker.'); await wave([[.1, 'heavy'], [8, 'dart'], [15, 'drone'], [23, 'dart'], [31, 'drone'], [39, 'dart']]);
    SOUND.music('flight'); goal('Set course for Dune.'); meter(null); f.calm = true; f.v = 48; look(0, 4.2, B.lo + 11, 0, 3.4, -40, { k: 1.5, exact: 1, held: 1, fov: 66 }); await tween(5.5, q => { f.near = q * q; f.v = 48 + q * 90; }); G.lock++; goal(''); await say('', 'A planet fills the glass, the colour of old paper. No towers, no lights, no reply.', 'You know this place. You saw it in the chip.'); SOUND.play('launch'); tween(1.6, q => { f.near = 1 + q * .16; shake = Math.max(shake, .5 * q); }); await wait(1.3); await fade(true, true); checkpoint(2); start(3, 2);
  }
  return { get f() { return f; }, get B() { return B; }, build, script, tick };
})();
