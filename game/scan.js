/* Arena round three, The Keyword Scan: a run, not a siege. The scanner stands in one corner of the floor; cross to it, strike it, and it has matched one keyword and moves to the next
   corner. Three keywords and it is done. On the way: its beam sweeps in from the side, internal blockers pop out of the ground, and every new round of layoffs sends more people across
   your path, in armor, going the way the beam goes. A strike knocks the armor off. It does not hurt them; it only means you can squeeze past. */
const SCAN = (() => {
  const NEWS = [['Synergy Holdings', 'lets 4,000 people go', 4000], ['Megalopolis Cloud', 'is "right-sizing" 11,000 roles', 11000], ['Everyone else', 'follows with 30,000 more', 30000]];
  const WORDS = ['Stakeholder', 'Cross-functional', 'Human'], BLOCK = ['Backfill frozen', 'Reorg', 'Budget review', 'Internal candidate', 'Legal has a question', 'Role on hold'], CRY = ['Same meeting invite as everyone.', 'Eleven years. One calendar hold.', 'I trained my replacement.', 'My badge stopped working at 9.', 'They called it a pivot.', 'Anyone hiring? Anyone?'], EASE = ['Go on, squeeze past.', 'No hard feelings.', 'Good luck in there.', 'Say hi to the robot.'];
  // eased Dec 30 2026, Ryan: "keyword scan is hard". One beam, three keywords, and room between one person and the next
  const LEGS = [{ every: 2.4, pack: 1, mines: 1, w: .42 }, { every: 2, pack: 1, mines: 2, w: .46 }, { every: 1.6, pack: 2, mines: 2, w: .5 }];
  const SPOTS = [[0, 19.4], [13.4, -4.5], [-13.4, -4.5]], LAST = LEGS.length - 1; // where it stands, one place for each keyword
  let on = null;

  KIND.rival = { hp: 99, r: .62, speed: 5, make: o => {
    const m = person({ skin: o.skin, top: '#4a4c54', trim: '#8a8c92', legs: '#26272c', boots: '#101114', hair: o.hair, eyes: '#17181c', size: 1.08, plain: 1 }), steel = '#c9ccd4', dark = '#3a3c44', red = '#c5283d', worn = m.worn = [];
    const put1 = (to, parts, x = 0, y = 0, z = 0) => { const q = at(solid(parts, true, METAL), x, y, z, to); worn.push(q); return q; };
    put1(m.hip, [[spun([[.215, .08], [.255, .2], [.3, .42], [.285, .55], [.17, .62]], .82), steel], [spun([[.3, -.16], [.285, -.02], [.235, .1]], .84), dark], [bx(.07, .5, .03, 0, .34, .245), red], [bx(.3, .06, .03, 0, .4, .25), red]]); for (const [i, s] of [[0, -1], [1, 1]]) put1(m.arms[i], [[bl(.155, s * .03, .02, 0, 1, .82, 1.05), steel], [bl(.12, s * .04, -.1, 0, 1, .7, 1), dark]]);
    put1(m.head, [[new T.SphereGeometry(.3, 22, 14, 0, TAU, 0, 1.72).scale(1, 1.08, 1).translate(0, .19, -.02), steel], [bx(.05, .1, .5, 0, .52, -.02), red], [bx(.4, .055, .06, 0, .2, .262), '#0b0b0d'], [bx(.05, .2, .05, 0, .1, .28), steel]]);
    m.hip.add(at(solid([[bx(.15, .2, .02), '#f4f5f7'], [bx(.15, .05, .024, 0, .06, 0), red]]), .1, .16, .27)); // still wearing the badge
    return m;
  } };

  const mineGeo = lazy(() => join([[cy(.62, .74, .2, 0, .1, 0), '#2b2c31'], [cy(.44, .5, .12, 0, .24, 0), '#c9ccd2'], ...[0, 1, 2, 3, 4, 5].map(i => [cn(.07, .24, Math.sin(i / 6 * TAU) * .62, .26, Math.cos(i / 6 * TAU) * .62), '#c9ccd2'])]));

  async function play({ edge, called }) {
    const s = G.scene, run = G.run, touch = document.body.classList.contains('touch'); called('Round three', 'The Keyword Scan', 'Run to the scanner and strike it. Three keywords, and it is over.');
    const R = Math.random, f = foe('ats', ...SPOTS[0], { hp: 12, posed: true, free: true, boss: true, last: 'Your résumé has been read by a human' }); f.brain = () => { f.yaw = 0; }; f.off = true;
    const pool = Array.from({ length: 11 }, (_, i) => { const q = foe('rival', 0, 60, { free: true, off: true, asleep: true, look: { skin: ['#f0c39b', '#8a5a3a', '#e0b088', '#5e3c28', '#f4d2b4'][i % 5], hair: ['#2a1a12', '#6a4a2a', '#15110f', '#8a8a92'][i % 4] } }); q.m.root.visible = q.sh.visible = false; q.idle = 1; q.brain = jog; q.m.root.traverse(o => { if (o.isMesh && o.parent !== q.m.hip) o.castShadow = false; }); return q; }); // only the body casts a shadow: there are a lot of them
    const st = on = { leg: -1, t: 0, next: 0, wave: 0, up: 0, post: null, arms: [], mines: [], crowd: 2481, from: [0, 0], to: SPOTS[0], over: false, f, pool, late: 0 };
    const drop1 = q => { s.remove(q.m); q.off = 1; };
    /* people, jogging across in step with the beam */
    function send(n) {
      const [ux, uz] = st.u, d = Math.hypot(st.to[0] - hero.x, st.to[1] - hero.z); if (d < 5.5) return; const ahead = Math.min(d - 3.2, 5.6 + R() * 2.4), side = st.dir, px = uz, pz = -ux; let k = 0;
      for (const q of pool) { if (!q.idle || k >= n) continue; const a = ahead + k * 2.6, x0 = hero.x + ux * a, z0 = hero.z + uz * a; let l = 3; while (l < 15 && edge(x0 - px * side * (l + .8), z0 - pz * side * (l + .8)) < -.7) l += .5; q.x = x0 - px * side * l; q.z = z0 - pz * side * l; q.go = Math.atan2(px * side, pz * side); q.yaw = q.go; q.idle = 0; q.off = false; q.bare = 0; q.hp = q.max = 99; q.ran = 0; q.sp = 4 + R() * .5; q.hail = k === 0 && R() < .45 ? .5 : 9; q.m.worn.forEach(w => w.visible = true); q.m.root.visible = q.sh.visible = true; q.m.root.scale.setScalar(.01); k++; }
    }
    function jog(q, dt) {
      if (q.idle) return; q.ran += dt; q.m.root.scale.setScalar(Math.min(1, q.ran * 5)); const v = q.sp = lerp(q.sp, q.bare ? 3 : 4.2, ease(3, dt)); q.x += Math.sin(q.go) * v * dt; q.z += Math.cos(q.go) * v * dt; q.yaw += angDiff(q.go, q.yaw) * ease(8, dt);
      if ((q.hail -= dt) < 0) { q.hail = 99; if (!q.bare) float(CRY[R() * CRY.length | 0], q.x, q.y + 2.4, q.z, 'bark', 'A candidate'); }
      if (!q.bare && q.hp < 99) strip(q); const d = Math.hypot(hero.x - q.x, hero.z - q.z);
      if (!q.bare && d < 1.12 && !hero.dead && !G.lock) { const a = Math.atan2(hero.x - q.x, hero.z - q.z), m = 1.12 - d; hero.x += Math.sin(a) * m; hero.z += Math.cos(a) * m; if (hero.roll <= 0 && G.t > (st.shoved || 0)) { st.shoved = G.t + .7; hero.vx = Math.sin(q.go) * 7 - st.u[0] * 5; hero.vz = Math.cos(q.go) * 7 - st.u[1] * 5; SOUND.play('hit'); shake = Math.max(shake, .25); float('In the queue ahead of you', hero.x, hero.y + 2.4, hero.z, 'red'); } }
      if (q.ran > 1 && edge(q.x, q.z) > -.8 || q.ran > 9) { q.idle = 1; q.off = true; q.m.root.visible = q.sh.visible = false; q.x = 0; q.z = 60; }
    }
    function strip(q) { // off it comes, in pieces. The person inside keeps jogging
      q.bare = 1; q.off = true; q.m.worn.forEach((w, i) => { const p = w.getWorldPosition(V3()), m = new T.Mesh(w.geometry, METAL), a = hero.yaw + (i - 1.5) * .7; w.visible = false; m.castShadow = true; at(m, p.x, p.y, p.z, s); m.scale.setScalar(1.08); let vy = 5 + R() * 3, t = 0; const vx = Math.sin(a) * (4 + R() * 3), vz = Math.cos(a) * (4 + R() * 3), r = R() * 9; G.ticks.push(dt => { t += dt; vy -= 19 * dt; m.position.x += vx * dt * (t < 1 ? 1 : 0); m.position.z += vz * dt * (t < 1 ? 1 : 0); m.position.y = Math.max(.1, m.position.y + vy * dt); if (m.position.y > .12) { m.rotation.x += r * dt; m.rotation.z += 6 * dt; } if (t > 1.6) m.scale.setScalar(Math.max(.01, 1.08 - (t - 1.6) * 3)); if (t < 2) return false; s.remove(m); return true; }); });
      SOUND.play('crack'); st.freed = (st.freed || 0) + 1; float(EASE[st.freed % EASE.length], q.x, q.y + 2.4, q.z, 'gold'); q.sp = 1.5;
    }
    function mine() { // it comes up out of the floor a few steps ahead, blinks, and goes off if you come close
      const [ux, uz] = st.u, d = Math.hypot(st.to[0] - hero.x, st.to[1] - hero.z); if (d < 9) return; for (let i = 0; i < 12; i++) { const a = 7 + R() * Math.max(0, d - 11), l = (R() - .5) * 7, x = hero.x + ux * a + uz * l, z = hero.z + uz * a - ux * l; if (edge(x, z) > -1.6 || st.mines.some(m => !m.off && Math.hypot(m.x - x, m.z - z) < 3)) continue; const m = new T.Group(), b = new T.Mesh(mineGeo(), TOON); b.castShadow = true; m.add(b); const eye = at(new T.Mesh(new T.SphereGeometry(.17, 12, 8), GLOW('#ff3040')), 0, .34, 0, m), hl = at(halo('#ff3040', 2, .5), 0, .4, 0, m), ring = at(new T.Mesh(new T.RingGeometry(1.62, 1.78, 36).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ff3040', transparent: true, opacity: .5, depthWrite: false })), 0, .05, 0, m); at(m, x, -1, z, s); spray(x, .2, z, ['#d5d6da', '#8a8c92'], 12, 4); SOUND.play('blip'); st.mines.push({ m, eye, hl, ring, x, z, t: 0, lit: -1, say: BLOCK[(st.said = (st.said || 0) + 1) % BLOCK.length] }); return; }
    }
    function stepMine(q, dt) {
      q.t += dt; q.m.position.y = -1 * (1 - smooth(0, .35, q.t)); const d = Math.hypot(hero.x - q.x, hero.z - q.z), hot = q.lit >= 0; if (!hot && q.t > .8 && d < 1.6 && !hero.dead) { q.lit = 0; SOUND.play('blip'); } const bl1 = Math.sin(G.t * (hot ? 60 : 9)) > 0; q.eye.visible = bl1; q.hl.material.opacity = bl1 ? .7 : .1; q.ring.material.opacity = hot ? .9 : .28;
      if (hot && (q.lit += dt) > .65) { SOUND.play('boom'); shake = Math.max(shake, .4); spray(q.x, .5, q.z, ['#ff3040', '#ffb03d', '#ffffff', '#8a8c92'], 26, 8, { size: 2, life: .8 }); if (d < 1.8 && !hurt(.5, q, q.say)) float(q.say, q.x, 1.6, q.z); for (const r of pool) if (!r.idle && !r.bare && Math.hypot(r.x - q.x, r.z - q.z) < 2.4) r.hp = 1; drop1(q); }
    }
    const arm = off => { const g = new T.Group(); g.add(new T.Mesh(new T.BoxGeometry(.17, .17, 36).translate(0, 0, 19), GLOW('#ff3040')), new T.Mesh(new T.PlaneGeometry(1.4, 36).rotateX(-Math.PI / 2).translate(0, -.8, 19), new T.MeshBasicMaterial({ color: '#ff3040', transparent: true, opacity: .3, depthWrite: false }))); g.visible = false; s.add(g); st.arms.push({ g, off }); return g; }; arm(0);
    function news() { const [who1, what, n] = NEWS[st.leg]; st.crowd += n; SOUND.play('howl'); quoteNews(who1, what); st.rush = 3.2; }
    const quoteNews = (a, b) => float(`${a} ${b}.`, 0, 3, 0, 'bark', 'Breaking news', true);
    function leg(i) {
      if (i && i > (S.scan || 0)) { S.scan = i; save(); heal(1); } st.leg = i; st.t = 0; st.up = 0; st.mid = false; st.wave = .5; st.laid = 0; st.from = [hero.x, hero.z]; st.to = SPOTS[i]; f.x = st.to[0]; f.z = st.to[1]; f.hp = 12 - i * 4; if (st.post) G.solids = G.solids.filter(q => q !== st.post); st.post = solidAt(f.x, f.z, 1.3); const dx = st.to[0] - hero.x, dz = st.to[1] - hero.z, d = st.far = Math.hypot(dx, dz) || 1; st.u = [dx / d, dz / d]; st.dir = i % 2 ? -1 : 1; st.a = -st.dir * .9; SOUND.play('boom'); shake = .4; spray(f.x, .4, f.z, ['#d5d6da', '#8a8c92'], 34, 8, { size: 2 }); news(); goal(i ? ['', `${WORDS[i - 1]} matched. It has moved.`, 'Last one. Strike a candidate to knock the armor off.'][i] : 'Run to the scanner and strike it.');
    }

    await wait(2.4); if (G.run !== run) return; leg(clamp(S.scan || 0, 0, LAST)); // fall, and you come back to the keyword you had reached
    G.ticks.push(dt => {
      if (st.over) { return true; } st.t += dt; const L = LEGS[st.leg], busy = G.lock || hero.dead; f.m.body.position.y = st.sink ? -4.8 * smooth(0, .5, st.t) : -4.8 * (1 - smooth(0, .6, st.t)); f.m.eye.scale.setScalar(1 + .14 * Math.sin(G.t * 9));
      if (st.sink) { for (const q of st.arms) q.g.visible = false; if (st.t > .75) { st.sink = false; leg(st.leg + 1); } for (const q of st.mines) if (!q.off) stepMine(q, dt); return false; }
      const d = Math.hypot(st.to[0] - hero.x, st.to[1] - hero.z); f.off = st.t < .6; { const dx = (st.to[0] - hero.x) / (d || 1), dz = (st.to[1] - hero.z) / (d || 1); if (d > 5) st.u = [dx, dz]; }
      const q0 = clamp(1 - (d - 2.4) / Math.max(4, st.far - 2.4), 0, 1); meter(`Keyword ${st.leg + 1} of 3`, (st.leg + q0 * .9) / 3, 'hot'); count(`${st.crowd.toLocaleString('en-US')} applicants`);
      if (!busy) {
        st.rush = Math.max(0, st.rush - dt); if ((st.wave -= dt) < 0) { st.wave = L.every * (st.rush > 0 ? .8 : 1) * (.85 + R() * .3); send(1 + (R() * L.pack | 0)); } if (st.laid < L.mines && st.t > .5 + st.laid * .55) { st.laid++; mine(); }
        if (st.t > 12 && !st.mid) { st.mid = true; quoteNews('This just in:', 'a few more rounds of cuts are expected'); }
      }
      for (const q of st.mines) if (!q.off) stepMine(q, dt); st.mines = st.mines.filter(q => !q.off);
      // the beam: in from one side, out at the other, and round again, always the way the crowd is going
      const mid = Math.atan2(hero.x - f.x, hero.z - f.z); st.base = st.t < .1 ? mid : st.base + angDiff(mid, st.base) * ease(.5, dt); st.a += st.dir * L.w * dt * (st.t < 1.2 ? .3 : 1); if (st.a * st.dir > 1.05) st.a = -st.dir * 1.05;
      st.arms.forEach((q, i) => { let a = st.a - q.off * st.dir * (i ? 1 : 0); if (a * st.dir < -1.05) a += 2.1 * st.dir; const fade = Math.min(1, (1.05 - Math.abs(a)) * 7), live = st.t > 1.6 && fade > .5; q.g.visible = st.t > .5; q.g.children[0].visible = live; q.g.children[1].material.opacity = live ? .3 : .14; q.g.position.set(f.x, .95, f.z); const w = st.base - a; q.g.rotation.y = w; if (!live || busy) return; const sn = Math.sin(w), c = Math.cos(w), x = hero.x - f.x, z = hero.z - f.z, along = x * sn + z * c, side = x * c - z * sn; if (along > 1 && d > 3.2 && Math.abs(side) < .34) hurt(.5, null, 'Keyword not found'); });
      if (f.hp <= 8 - st.leg * 4 || f.dead) {
        SOUND.play('relic'); spray(f.x, 3, f.z, ['#ff3040', '#ffffff', '#ffd27a'], 34, 9, { size: 1.6 }); float(`${WORDS[st.leg]}: matched`, f.x, 4.6, f.z, 'gold'); if (st.leg < LAST && !f.dead) { f.off = true; st.sink = true; st.t = 0; f.hp = 8 - st.leg * 4; } else { st.over = true; f.off = false; if (!f.dead) { f.hp = .01; damage(f, 1); } }
      } return false;
    });
    await until(() => st.over || G.run !== run); if (G.run !== run) return; clear(st); on = null; S.scan = 0; save(); meter(null); count(''); goal(''); await wait(.8);
  }
  function clear(st) { const s = G.scene; for (const q of st.arms) s.remove(q.g); for (const q of st.mines) { spray(q.x, .4, q.z, ['#8a8c92', '#d5d6da'], 8, 3); s.remove(q.m); } for (const q of st.pool) { s.remove(q.m.root, q.sh); } G.foes = G.foes.filter(q => !st.pool.includes(q)); G.solids = G.solids.filter(q => q !== st.post); }
  return { play, off() { on = null; }, get on() { return on; }, LEGS, SPOTS };
})();
