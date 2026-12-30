/* The Internal Candidate: an arena round played as baseball, through your own eyes. Your HR business partner is warm, sure of you, and throws ten questions,
   one for each working day before your last. Hold to load the swing, tap to swing as the rings meet. How far an answer goes decides what the stands make of it. */
const SLAM = (() => {
  const DAYS = 10, EYE = [-.3, 1.66, 9], PLATE = 6.9, MOUND = -2.6, LAG = .1, FULLY = 4.4, TOO = 5;
  const WHO = 'Your HR business partner';
  /* what they say, what they then ask, and what they make of a good answer. b broad, s oddly specific, a awkward */
  const ASKS = [
    ['b', 'This is just a conversation.', 'So. Tell me about a time.', 'Which time? No, sorry. That was the one.'],
    ['b', 'You are a known quantity here, which is huge.', 'For the record, can you remind me what you did for us all those years?', 'Oh, that was you?'],
    ['b', 'I can really see you in this role.', 'Describe yourself in one word, then defend it for four minutes.', 'I have written down the word.'],
    ['b', 'Everything you have told me lines up.', 'What would you say you do not bring to the table?', 'That is a long table.'],
    ['b', 'There are several roles that could be a fit.', 'In your own words, what is a role?', 'That is better than the one we posted.'],
    ['b', 'We really do value tenure.', 'How would you convince us that you are not just familiar?', 'Fresh. Familiar, but fresh.'],
    ['b', 'No trick questions today, I promise.', 'What should I be asking you, and why have I not?', 'I will take that up with myself.'],
    ['s', 'I already love your energy.', 'Tell me about a conflict you resolved in a shared spreadsheet, on a Tuesday, while it was raining.', 'And whose cell was it, ultimately?'],
    ['s', 'The team is so excited to meet you.', 'It is 2:47 pm. Greg has replied all. What do you do with your left hand?', 'Greg said the same thing.'],
    ['s', 'This next one is only a formality.', 'Give an example of influencing a man named Doug, without authority, budget or eye contact.', 'Doug is on the panel.'],
    ['s', 'You meet almost every requirement.', 'Walk me through your nine years with the tool we bought on Monday.', 'We were hoping for ten.'],
    ['s', 'You have so many champions here.', 'Could you name three of them? Current employees only.', 'Two of those are also in this process.'],
    ['s', 'I put in a good word for you.', 'The word was "available." Can you give me a better one?', 'Ooh. How is that spelled?'],
    ['s', 'The hiring manager loved your profile.', 'They asked if the photo is recent, and if you are okay. Which would you like to answer?', 'I will tell them "recent."'],
    ['a', 'Internal candidates truly do get priority.', 'From one to ten, how surprised would you be if you did not?', 'I am writing down "resilient."'],
    ['a', 'Your manager spoke so highly of you.', 'Why do you think your name was still on the list?', 'What a mature way to put it.'],
    ['a', 'We think of you as family.', 'Where do you see yourself in five years, if not here, which it may not be?', 'Lovely. Do send a postcard.'],
    ['a', 'I want to be fully transparent with you.', 'If we had already chosen someone, how would you like to not find out?', 'Great. That is how we will do it.'],
    ['a', 'You are right at the top of my list.', 'It is alphabetical by feeling. How do you feel about that?', 'That is a very healthy answer.'],
    ['a', 'Your severance is completely separate from this.', 'Would you do the same job for less, if there were more of it?', 'I did not hear a no.']
  ], LAST = ['b', 'I feel so good about where this is going.', 'Do you have any questions for me? We have eleven seconds.', 'What a great question. No.'];
  const SAY = {
    out: ['Wow. I am writing down "wow."', 'That is the best answer I have heard all day. I cannot use it.', 'Love that. Is there a version of it that is one slide?', 'You should be on a poster. We took down the posters.'],
    hit: ['Interesting. I am nodding, which is separate.', 'Okay. Okay, okay, okay.', 'I am hearing words, and I value that.', 'Great. I will paraphrase that beyond recognition.', 'So what I am hearing is "maybe."'],
    weak: ['Would you like to try that one again? You cannot.', 'Thank you for your honesty. I will soften it.', 'I will put "still exploring."', 'Hm. And that was your example?'],
    miss: ['I will put "no examples provided."', 'Take your time. That was your time.', 'There are no wrong answers. There are quiet ones.', 'No problem at all. I have made a small mark.'],
    over: ['That sounded a little rehearsed.', 'You had that ready, did you not?', 'I could hear the bullet points.'],
    none: ['And moving on...', 'Mm. Moving on.', '...Okay! Next one.', 'Right. So.'],
    stall: ['Sorry, one second. Someone is at my door.', 'Let me just find where I wrote that down.', 'Bear with me. My screen says I am presenting.']
  };
  const PITCH = { fast: ['Fastball', 1], curve: ['Curveball', 1.3], sink: ['Sinker', 1.15], knuckle: ['Knuckleball', 1.6] }, ORDER = ['fast', 'curve', 'fast', 'sink', 'knuckle', 'curve', 'fast', 'knuckle', 'sink', 'knuckle'];
  let on = false, mood = .3, A, st, rig, bat, hrbp, ball, ring, ring2, load, cocked, swing, aimAt, fov, bases, runs, best, far, over;
  const pick = a => { const L = a.filter(x => !used.has(x)), v = (L.length ? L : a)[Math.random() * (L.length || a.length) | 0]; used.add(v); return v; }, used = new Set();
  const card = (lead, q, reply = '', side = '') => { $('ask').hidden = false; $('ask').classList.remove('in'); void $('ask').offsetWidth; $('ask').classList.add('in'); $('al').textContent = lead; $('aq').textContent = q; $('ar').textContent = reply; $('as').textContent = side; $('al').hidden = !lead; $('aq').hidden = !q; $('ar').hidden = !reply; $('as').hidden = !side; }, hide = () => $('ask').hidden = true;
  const diamond = () => { $('bases').hidden = false; [...$('bases').querySelectorAll('i')].forEach((e, i) => e.classList.toggle('on', !!bases[i])); $('runs').textContent = runs === 1 ? '1 run' : runs + ' runs'; };
  const tall = () => cam.aspect < 1;

  /* where the ball is, u running from 0 in their hand to 1 at the plate */
  function path(p, u, o) {
    const x0 = .55, y0 = 2.35, z0 = MOUND + .7; let x = lerp(x0, p.x, u), y = lerp(y0, p.y, u) + .5 * u * (1 - u); const z = lerp(z0, PLATE, u);
    if (p.kind === 'curve') { x += p.dir * 3.4 * u * (1 - u) * (1.2 - u * .4); y += 2.5 * u * (1 - u); } // a big loop that bends back in late
    if (p.kind === 'sink') y = u < .6 ? lerp(y0, 1.95, u / .6) : lerp(1.95, p.y, smooth(.6, 1, u)); // stays up, then the floor goes
    if (p.kind === 'knuckle') { const k = 1 - u ** 5, s = Math.floor(u * p.T * 11), f = clamp((u * p.T * 11 - s) * 2.6, 0, 1), j = (n, q) => Math.sin(n * 12.9898 + q * 78.233 + p.seed) * .5; x += lerp(j(s, 1), j(s + 1, 1), f) * 1.15 * k; y += lerp(j(s, 2), j(s + 1, 2), f) * .8 * k + .35 * u * (1 - u); } // hangs, twitches, hangs
    return o.set(x, y, z);
  }
  const UP = V3(0, 1, 0), DIR = { idle: V3(-.42, 1, .05), load: V3(-.62, .95, -.42), hit: V3(-.22, .1, 1), end: V3(1, .35, .15) }, POS = { idle: V3(-.36, -.33, .72), load: V3(-.4, -.2, .72), hit: V3(-.02, -.2, .72), end: V3(.42, -.16, .5) }, QA = new T.Quaternion(), QB = new T.Quaternion(), VA = V3(), VB = V3(); for (const k in DIR) DIR[k].normalize();
  function pose() { // the blade in your hands
    const L = cocked > 0 ? smooth(0, 1.2, cocked) : 0, wob = over ? .06 * Math.sin(G.t * 34) : .012 * Math.sin(G.t * 1.8) + L * .008 * Math.sin(G.t * 23); let a = 'idle', b = 'load', q = L;
    if (swing > 0) { const s = swing / LAG; if (s < 1) { a = 'load'; b = 'hit'; q = .35 + .65 * s * s; } else { a = 'hit'; b = 'end'; q = clamp((s - 1) / 1.1, 0, 1) ** .7; if (s > 3.4) { a = 'end'; b = 'idle'; q = smooth(3.4, 5.5, s); if (s > 5.5) swing = 0; } } }
    QA.setFromUnitVectors(UP, DIR[a]); QB.setFromUnitVectors(UP, DIR[b]); QA.slerp(QB, q); VA.copy(POS[a]).lerp(POS[b], q); if (tall()) { VA.x *= .62; VA.z += .16; VA.y -= .06; } VA.y += wob; bat.quaternion.copy(QA); bat.position.copy(VA); bat.rotateZ(wob * .6); rig.glow.position.set(0, .62, 0); rig.glow.material.opacity = over ? .5 + .4 * Math.sin(G.t * 30) : load * .6; rig.glow.material.color.set(over ? '#ff3b46' : load > .97 ? '#ffd257' : '#48dcf0');
    for (const [i, h] of rig.arms.entries()) { VB.set(0, i ? -.2 : -.09, 0).applyQuaternion(bat.quaternion).add(bat.position); h.position.copy(VB); VA.set(i ? .34 : -.42, -.95, .1).sub(VB); h.quaternion.setFromUnitVectors(UP, VA.normalize()); }
  }
  function rail(dt) {
    hero.safe = 0; hero.speed = 0; const s = st; if (hero.dead) { hero.dead += dt; cocked = 0; }
    // how loaded the swing is: it fills while held, and goes sour if held too long
    const held = input.load && !G.lock && s.live && swing <= 0 && !hero.dead; if (held) { cocked += dt; load = clamp(cocked / FULLY, 0, 1) ** .85; if (cocked > TOO && !over) { over = true; SOUND.play('eye'); } } else if (swing <= 0) { cocked = Math.max(0, cocked - dt * 5); load = clamp(cocked / FULLY, 0, 1) ** .85; if (!cocked) over = false; }
    if (s.live) meter(over ? 'Over-prepared' : load > .97 ? 'Ready. Swing!' : cocked > 0 ? 'Preparing' : 'Preparation', over ? 1 : load, over ? 'hot' : load > .97 ? '' : 'cool'); else meter(null);
    if (input.atk && s.live && !G.lock && swing <= 0) { swing = .001; SOUND.play('whiff'); s.power = over ? .02 : load; s.over = over; s.when = s.ball ? s.t + LAG : null; } else if (swing > 0) swing += dt; // one swing at a time
    if (swing > LAG && s.power != null && !s.ball) { s.power = null; cocked = 0; over = false; }
    if (s.ball) { // in the air, on its way to you
      s.t += dt; const p = s.ball, u = s.t / p.T; path(p, u, ball.position); ball.visible = true; ball.rotation.x -= dt * (p.kind === 'knuckle' ? 1 : 26); ball.scale.setScalar(1.35 - .35 * Math.min(1, u)); if (Math.random() < 40 * dt && p.kind !== 'knuckle') spray(ball.position.x, ball.position.y, ball.position.z, '#ff3b46', 1, .2, { up: 0, g: 0, life: .22, size: .7 });
      ring.visible = ring2.visible = u < 1.12; ring.position.set(p.x, p.y, PLATE); ring2.position.copy(ring.position); ring2.scale.setScalar(1 + 2.3 * Math.max(0, 1 - u)); ring2.material.opacity = p.guide * smooth(0, .25, u); ring.material.opacity = p.guide; ring.material.color.set(Math.abs(s.t - p.T) < .1 ? '#ffd257' : '#ff3b46');
      if (s.when != null && s.t >= s.when) { const e = s.when - p.T; s.ball = null; meet(e, p); } else if (u > 1.16) { s.ball = null; s.done = { kind: 'miss', why: 'Strike', note: 'No swing' }; ball.visible = false; SOUND.play('hit'); }
      if (!s.ball) ring.visible = ring2.visible = false;
    }
    if (s.fly) { const f = s.fly; f.t += dt; const q = f.t / f.T; if (q <= 1) { ball.position.set(lerp(f.a.x, f.b.x, q), lerp(f.a.y, f.b.y, q) + f.h * 4 * q * (1 - q), lerp(f.a.z, f.b.z, q)); ball.scale.setScalar(1 + q * 1.4); if (Math.random() < 60 * dt) spray(ball.position.x, ball.position.y, ball.position.z, f.hot, 1, .3, { up: 0, g: 0, life: .5, size: .35 + q * 1.2 }); } else if (!f.down) { f.down = true; f.land(); } else if (f.roll) { f.roll *= Math.exp(-3 * dt); ball.position.x += f.dx * f.roll * dt; ball.position.z += f.dz * f.roll * dt; const d = A.edge(ball.position.x, ball.position.z); if (d > -1.2) f.roll = 0; } }
    $('goal').style.opacity = s.ball || s.fly ? 0 : 1;
    // eyes: on them while they talk, on the ball once it is hit
    const f = s.fly, T1 = f ? ball.position : VA.set(0, tall() ? 1.35 : 1.75, MOUND), k = f ? 5 : 4; aimAt.lerp(T1, ease(k, dt)); const wantF = (tall() ? 63 : 45) - (f && f.zoom ? (tall() ? 24 : 18) * smooth(.15, 1, f.t / f.T) : 0) - (cocked > .3 && !f ? 3 * load : 0); fov = lerp(fov, wantF, ease(4, dt));
    if (s.eyes) { const sway = STILL ? 0 : Math.sin(G.t * 1.1) * .012; look(EYE[0], EYE[1] + sway, EYE[2], aimAt.x, aimAt.y, aimAt.z, { cut: true, exact: 1, fov }); rig.g.position.set(EYE[0], EYE[1] + sway, EYE[2]); rig.g.lookAt(aimAt); rig.g.visible = true; pose(); }
    // the pitcher
    const m = hrbp, w = s.throw; if (w != null) { s.throw += dt; if (s.throw > .5) s.throw = null; } posePerson(m, dt, { speed: s.walk || 0, wind: s.wind || 0, attack: w != null ? { q: clamp(.2 + w * 1.6, 0, 1), side: 1, kind: 2 } : null, reach: s.reach, windy: .1 });
  }
  /* the blade gets to the plate: e is how early (-) or late (+) it was, in seconds */
  function meet(e, p) {
    const s = st, P = s.power, sour = s.over, near = Math.abs(e), wide = sour ? .7 : PERK.focus(); s.power = null; cocked = 0; over = false; load = 0; const note = near < .03 ? 'Right on time' : e < 0 ? 'A little early' : 'A little late';
    if (near > .2 * wide) { ball.visible = false; SOUND.play('hit'); s.done = { kind: 'miss', why: 'Strike', note: e < 0 ? 'Too early' : 'Too late' }; return; }
    const from = ball.position.clone(), foul = near > .135 * wide, sweet = near < .06 * wide, q = sweet ? 1 : lerp(.86, .5, (near / wide - .06) / .075), ft = foul ? 60 + 60 * Math.random() : Math.round((105 + 405 * P) * q * (.94 + Math.random() * .12)); let a = clamp(e / .135, -1.6, 1.6) * .5 + (Math.random() - .5) * .22; if (foul) a = Math.sign(e || 1) * (1.05 + Math.random() * .3);
    stopT = sweet ? .1 : .05; shake = .2 + P * .5; SOUND.play(foul ? 'pop' : 'crack'); spray(from.x, from.y, from.z, ['#ffffff', '#ffd257', '#ff3b46'], sweet ? 22 : 10, 5, { size: .28, life: .35, up: 1, vz: -5 });
    const kind = foul ? 'foul' : ft >= 350 ? 'out' : ft >= 285 ? 'triple' : ft >= 215 ? 'double' : ft >= 150 ? 'single' : 'weak', dx = Math.sin(a), dz = -Math.cos(a); let b, h, T0, row = 0, sec = null;
    if (kind === 'out') { row = Math.min(6, (ft - 350) / 22 | 0); if (ft > 512) { b = V3(from.x + dx * 105, 26, from.z + dz * 105); h = 20; T0 = 3; row = 7; } else { let d = 10; for (; d < 70; d += .1) { const x = from.x + dx * d, z = from.z + dz * d, r = Math.hypot(x, z); if (r - A.rim(Math.atan2(x, z)) + A.R0 >= A.seatR(row)) break; } b = V3(from.x + dx * d, A.seatY(row) + .9, from.z + dz * d); h = 7 + row; T0 = 2.1 + row * .08; } sec = A.SECTIONS[((Math.floor(Math.atan2(b.x, b.z) / A.STEP) % 12) + 12) % 12]; }
    else { let d = foul ? 9 : lerp(5, 22, clamp((ft - 80) / 260, 0, 1)); while (d > 3 && A.edge(from.x + dx * d, from.z + dz * d) > -1.4) d -= .3; b = V3(from.x + dx * d, .16, from.z + dz * d); h = foul ? 6 : kind === 'weak' ? .4 : lerp(1, 4.5, (ft - 150) / 200); T0 = kind === 'weak' ? .8 : foul ? 1.3 : lerp(1, 1.7, (ft - 150) / 200); }
    s.fly = { t: 0, T: T0, a: from, b, h, dx, dz, zoom: kind === 'out', hot: kind === 'out' ? ['#ffd257', '#ff3b46'] : '#ffffff', roll: kind === 'out' ? 0 : 5, land() { if (kind === 'out') { SOUND.play('cheer'); mood = 1.3; for (let i = 0; i < 3; i++) spray(b.x + (i - 1) * 1.5, b.y + .5, b.z, ['#ffd257', '#ffffff', '#ff3b46'], 16, 6, { up: 5, g: 7, life: 1.2, size: 2 }); if (row < 7) ball.visible = false; } else { SOUND.play('pop'); spray(b.x, .2, b.z, ['#d5d6da', '#ffffff'], 10, 3); } s.done = { kind, ft, note, sweet, sec, row, over: sour }; } };
    s.live = false; hide();
  }
  // everyone on base moves up; what crosses the plate counts
  const LABEL = { out: 'Home run', triple: 'Triple', double: 'Double', single: 'Single', weak: 'Ground ball', foul: 'Foul ball' };
  function advance(n) { const men = [n]; bases.forEach((on1, i) => on1 && men.push(i + 1 + n)); bases = [0, 0, 0]; let home = 0; for (const p of men) if (p >= 4) home++; else bases[p - 1] = 1; runs += home; diamond(); return home; }

  function field(s) {
    const L = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85 }), flat = (g, x, z, r = 0) => { const m = at(new T.Mesh(g.rotateX(-Math.PI / 2), L), x, .035, z, s); m.rotation.y = r; return m; }, all = [];
    for (const q of [-1, 1]) { const m = flat(new T.PlaneGeometry(.14, 21).translate(0, 10.5, 0), 0, 7.3, -q * .82); all.push(m); } const home = new T.Shape(); [[-.32, .3], [.32, .3], [.32, 0], [0, -.3], [-.32, 0]].forEach(([x, y], i) => home[i ? 'lineTo' : 'moveTo'](x, y)); all.push(flat(new T.ShapeGeometry(home), 0, 6.9)); for (const [x, z] of [[8.2, -1.4], [0, -9.8], [-8.2, -1.4]]) all.push(flat(new T.PlaneGeometry(.9, .9), x, z, Math.PI / 4));
    const m = at(solid([[cy(1.5, 1.9, .24, 0, .1, 0), '#8f9096'], [bx(.7, .06, .18, 0, .25, .3), '#ffffff']]), 0, 0, MOUND, s); all.push(m); return () => all.forEach(o => s.remove(o));
  }
  async function pitch(day) {
    const s = st, [, lead, q, good] = day === DAYS ? LAST : asks[day - 1], kind = ORDER[day - 1], stall = day === 4 || day === 8; s.done = null; s.fly = null; s.power = null; s.when = null; ball.visible = false; count(`Day ${day} of ${DAYS}`); mood = .25;
    $('banner').className = ''; card(lead, q); SOUND.play('blip'); s.live = true; await wait(1.7 + q.length * .022 + Math.random() * .7); if (stall) { card(pick(SAY.stall), q); await wait(2.3); }
    s.wind = 1; await wait(.65); s.wind = 0; s.throw = 0; await wait(.12); s.ball = { kind, T: PITCH[kind][1] * (day === 1 ? 1.35 : day < 6 ? 1.08 : 1), x: (Math.random() - .5) * (tall() ? .34 : .6) - .14, y: 1.12 + Math.random() * .42, dir: Math.random() < .5 ? -1 : 1, seed: Math.random() * 99, guide: day < 4 ? 1 : .55 }; s.t = 0; SOUND.play('pitch'); $('as').hidden = false; $('as').textContent = PITCH[kind][0];
    await until(() => s.done); s.live = false; const d = s.done; let say1, side = '', none = Math.random() < .2 && day !== DAYS && day > 1;
    if (d.kind === 'miss') { hide(); banner(d.note, d.why); mood = .05; SOUND.play('boo'); hurt(.5); if (hero.dead) { return new Promise(() => {}); } say1 = pick(SAY.miss); far.push(0); }
    else {
      const slam = d.kind === 'out' && bases.every(Boolean), n = { out: 4, triple: 3, double: 2, single: 1 }[d.kind] || 0; best = Math.max(best, d.ft); far.push(d.kind === 'foul' ? 0 : d.ft); const home = n ? advance(n) : 0; banner(`${d.ft} feet`, slam ? 'Grand slam' : d.kind === 'out' && d.row === 7 ? 'Out of the building' : LABEL[d.kind]);
      if (d.kind === 'out') { regain('That one landed'); if (slam) { SOUND.play('win'); shake = .7; for (let i = 0; i < 5; i++) spray((i - 2) * 5, 9, -16, ['#ffd257', '#ffffff', '#ff3b46'], 20, 8, { up: 5, g: 5, life: 1.6, size: 2.2 }); } side = d.row === 7 ? 'Last seen heading for another employer' : d.sec.cries.length ? `Caught in ${d.sec.name}: "${d.sec.cries[Math.random() * d.sec.cries.length | 0]}"` : 'It lands in the empty seats, where the offers would be'; }
      else if (n) { mood = .3 + n * .25; SOUND.play(n > 1 ? 'cheer' : 'clap'); side = home ? `${home} in` : n > 1 ? 'The stands like it' : 'Polite applause'; } else { mood = .08; SOUND.play('boo'); side = d.kind === 'foul' ? d.note + '. The stands wince' : 'Booing, mostly from Job Boards'; }
      say1 = d.over ? pick(SAY.over) : d.kind === 'out' ? (Math.random() < .65 || day === DAYS ? good : pick(SAY.out)) : n ? (Math.random() < .5 ? good : pick(SAY.hit)) : pick(SAY.weak);
    }
    await wait(d.kind === 'out' ? 1.5 : 1); s.fly = null; ball.visible = false; if (none) { mood = 0; SOUND.play('cricket'); await wait(1.3); say1 = pick(SAY.none); side = 'No reaction'; }
    card('', '', say1, side); await wait(1.5 + say1.length * .028); hide(); await wait(.25);
  }
  let asks = [];
  async function play(ctx, touch) {
    A = ctx; const s = G.scene; used.clear(); bases = [0, 0, 0]; runs = 0; best = 0; far = []; load = cocked = swing = 0; over = false; fov = tall() ? 63 : 45; mood = .3; aimAt = V3(0, 1.8, MOUND); G.lock++; hero.vx = hero.vz = 0; hero.swing = 0;
    { const by = k => { const L = ASKS.filter(a => a[0] === k); for (let i = L.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; }, B = by('b'), Sp = by('s'), Aw = by('a'); asks = [B[0], Sp[0], Aw[0], B[1], Sp[1], Aw[1], Sp[2], B[2], Aw[2]]; }
    hrbp = person({ skin: '#c98f63', hair: '#2a1a16', top: '#c5283d', trim: '#ffd9a0', tie: '#f4f6fb', legs: '#23242a', boots: '#101114', tailored: 1, lapel: '#a81f33', size: 1.28, eyes0: '#33200f' }); hrbp.root.position.set(0, 0, -15.5); s.add(hrbp.root); const clip = at(solid([[bx(.34, .46, .03), '#c5283d'], [bx(.29, .38, .02, 0, -.02, .025), '#ffffff'], [bx(.12, .05, .04, 0, .22, .02), '#c9ccd2']]), 0, -.05, .06, hrbp.elbows[0]); clip.position.set(0, -.24, .1); clip.rotation.x = -1.2; const shd = shade(.62); const un = field(s);
    ball = new T.Group(); ball.add(solid([[new T.SphereGeometry(.15, 20, 14), '#f0263a'], ...[-1, 1].map(q => [new T.TorusGeometry(.125, .013, 6, 24).rotateY(q * .9).translate(q * .062, 0, 0), '#ffffff'])]), halo('#ff5a66', .95, .4)); ball.visible = false; s.add(ball); const rm = c => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, depthTest: false }); ring = new T.Mesh(new T.RingGeometry(.198, .224, 48), rm('#ffffff')); ring2 = new T.Mesh(new T.RingGeometry(.21, .232, 48), rm('#ffd257')); ring.visible = ring2.visible = false; s.add(ring, ring2);
    const O = outfit(); rig = { g: new T.Group(), arms: [] }; bat = new T.Group(); const blade = swordModel(O.pen); blade.scale.setScalar(.7); rig.glow = halo('#48dcf0', .62, 0); bat.add(blade, rig.glow); rig.g.add(bat); for (let i = 0; i < 2; i++) { const h = solid([[bl(.062, 0, 0, 0, 1, 1.05, 1.05), O.skin], [cy(.058, .05, .05, 0, .07, 0), O.trim], [cy(.09, .056, .7, 0, .43, 0), O.sleeve || O.top]]); rig.arms.push(h); rig.g.add(h); } rig.g.traverse(o => o.castShadow = false); rig.g.visible = false; s.add(rig.g);
    st = { walk: 0, live: false, t: 0 }; SOUND.music('cave'); A.open('north'); $('banner').className = ''; hero.ghost = true;
    // in through the north gate, all smiles
    G.ticks.push(() => { if (!on && !hrbp) return true; shd.position.set(hrbp.root.position.x, .05, hrbp.root.position.z); });
    hero.yaw = Math.PI; hero.pose = {}; look(tall() ? .9 : 2.2, 2.1, 1.2, 0, 1.7, -14, { cut: true, k: 1.4, exact: 1, fov: tall() ? 62 : 50 }); G.ticks.push(dt => { if (on || !hrbp) return true; posePerson(hrbp, dt, { speed: st.walk }); }); st.walk = 2.4; await tween(2.6, q => { hrbp.root.position.z = lerp(-19, MOUND, q); }); st.walk = 0; hero.x = 0; hero.z = 6.2;
    A.called('Round six', 'The Internal Candidate'); look(1.1, 2, MOUND + 3.1, 0, 1.85, MOUND, { k: 2.2, exact: 1, fov: tall() ? 58 : 44 }); await wait(1.6);
    await say(WHO, 'There you are! I have been looking everywhere for you. I have really good news.', 'You can apply internally. Internal candidates get priority for rehire, and honestly, I think you are a very strong fit.', 'You have two weeks until your termination date, and there is a role open right now that sounds just like you.', 'I only need to ask a few quick questions first, to assess your applicability, and your general relevance to our organization.');
    // and into your own eyes
    look(.9, 2.3, 10.6, 0, 1.7, MOUND, { cut: true, k: 2, exact: 1, fov: tall() ? 63 : 45 }); hero.yaw = Math.PI; hero.pose = { guard: 1 }; await wait(1.1); await tween(.75, q => { const e = q * q; look(lerp(.9, EYE[0], e), lerp(2.3, EYE[1], e), lerp(10.6, 6.4, e), 0, 1.7, MOUND, { cut: true, exact: 1, fov: tall() ? 63 : 45 }); hero.show = q < .8; }); hero.show = false; hero.m.root.visible = false; hero.sh.visible = false; hero.pose = {};
    on = true; st.eyes = true; G.rail = rail; document.body.classList.add('slam'); $('atk').dataset.word = 'Swing'; $('roll').dataset.word = 'Hold to load'; $('hud').classList.remove('low'); diamond(); SOUND.music('boss'); goal(touch ? 'Hold Load, then tap Swing as the rings meet.' : 'Hold Shift to load. Press Space as the rings meet.'); G.lock--; await wait(.6);
    for (let d = 1; d <= DAYS; d++) { await pitch(d); if (d === 3) goal(''); if (d === 5) goal('Holding for more than 5 seconds over-prepares it.'); if (d === 6) goal(''); }
    // two weeks are up
    const hits = far.filter(f => f >= 150).length, record = best > (S.slam || 0); if (record) { S.slam = best; save(); } st.live = false; goal(''); count(''); SOUND.music('cave'); mood = .3; G.lock++; $('bases').hidden = true; await wait(.3);
    await say(WHO, 'And that is two weeks! This has been wonderful. Truly.', hits >= 8 ? 'You are the strongest internal candidate I have ever met. I told the panel so. They asked, "Who?"' : hits >= 5 ? 'You were so close to exactly what we described. I am going to change the description.' : 'I have marked you as "relevant, historically."', 'The role has just been put on hold. It was always a little bit on hold.', 'But please do not lose heart. I am advocating for you, in rooms you will not be in.');
    await say('', `${best ? `Your best answer went ${best} feet.` : 'Not one answer left the ground.'} ${runs === 1 ? 'One run scored' : runs + ' runs scored'}. Nobody wrote it down.`, 'You check, and you are still relevant.');
    st.eyes = false; A.open('north'); hrbp.root.rotation.y = Math.PI; st.walk = 4.4; look(1.4, 2, 2, 0, 1.6, -14, { k: 2, exact: 1, fov: tall() ? 60 : 50 }); rig.g.visible = false; await tween(1.7, q => { hrbp.root.position.z = lerp(MOUND, -19.5, q); }); un(); for (const o of [hrbp.root, ball, ring, ring2, rig.g, shd]) s.remove(o); off(); hero.show = true; hero.ghost = false; hero.x = 0; hero.z = 3; hero.yaw = Math.PI; V.yaw = 0; unlook(true); SOUND.music('wolves'); G.lock--;
  }
  function off() { if (on) { G.rail = null; for (const b of [$('atk'), $('roll')]) delete b.dataset.word; meter(null); count(''); $('goal').style.opacity = ''; } on = false; mood = .3; hrbp = null; document.body.classList.remove('slam'); hide(); $('bases').hidden = true; }
  return { play, off, get on() { return on; }, get mood() { return mood; }, get st() { return st; }, get score() { return { runs, best, far, bases, load, over, cocked }; } };
})();
