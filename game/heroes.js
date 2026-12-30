/* The three applicants you can play as. The first is Ryan, with Ryan's own skills in the cave; the other two carry the general set.
   To add one: a look for person() in models.js, a pen, five stats, and a cart in mine.js (MINECART). */
const HEROES = [
  { id: 'ryan', name: 'Ryan C.', stats: [3, 3, 3, 4, 5], line: 'Sells it, designs it, ships it. Has another idea already.', pen: 'Black steel, gold nib.',
    look: { ...HERO, skin: '#eab48f', hair: '#33201a', cut: 1, crop: 1, beardFull: '#2e1a10', glasses: '#e8b84a', eyes0: '#4f7468', top: '#1b2745', lapel: '#26355c', legs: '#41516b', boots: '#7a4a2a', sole: '#e6ddcb', trim: '#20222a', bow: null, tie: null, bloom: '#e2607f', cape: null, pen: { edge: '#f0cf7e', face: '#23252e', side: '#0e0f14', line: '#e0b24e', metal: '#e6b65c', gem: '#f4c0d1', grip: '#101116', glow: '#120c02' } }, trail: [1, .68, .2],
    skills: {
      heart: { lines: ['Clinical, engineering, analytics and sales, all pulling toward one member experience.'], gain: 'A team behind you: every knock costs you less.' },
      fan: { name: 'Consultative Selling', col: '#5fe39a', prop: 'blades', lines: ['Fifteen years across the table: ceiling fans, aircraft parts, video. You know how people decide, and who has to say yes.'], gain: 'You learn the Full Pitch. Hold Strike, then let go: a spinning strike.' },
      prop: { name: 'Care Navigation', col: '#5fb8ff', prop: 'compass', lines: ['Access Plus. Getting to care used to take weeks. You got it under 48 hours.'], gain: 'You know the quickest way through: your roll goes farther.' },
      film: { name: 'Healthcare Analytics', prop: 'film', lines: ['Member data and clinical data, finally in one clear view that clients could act on.'], gain: 'You can see where you have been. In the labyrinth, the path you have walked will glow.' },
      lotus: { name: 'Behavioral Health', prop: 'lily', lines: ['You built things that help people get support sooner. It counts for you, too.'], gain: 'Take a breath. Stand still for a moment to heal.' },
      compass: { name: 'Zero-to-One Product', prop: 'needle', lines: ['A blank page, a roadmap, a launch. Then you did it again.'], gain: 'An arrow at your feet will point the way.' }
    } },
  { id: 'blue', name: 'Dario N.', stats: [3, 5, 5, 2, 1], line: 'First one in, last one out. Does it exactly the way it was done last year.', cheer: ['Noted', 'As planned', 'Approved'], pen: 'Dark blue steel.', look: { ...HERO, cut: 1, part: -1, hair: '#d8ad5c', fair: 1, top: '#747982', lapel: '#868c96', legs: '#676c75', boots: '#2a1a14', sole: '#120d0c', tie: '#2f58c4', bloom: '#3f7cff' }, trail: [.16, .34, 1] },
  { id: 'green', name: 'Wanderer', stats: [5, 1, 2, 4, 4], line: 'Unbelievably fast. Forgot where to. Ooh, a chicken!', cheer: ['Whee', 'Hyah!', 'Zoom!'], pen: 'Bright steel, green grip.',
    look: { ...HERO, skin: '#f3c79f', hair: '#d9a441', cut: 1, crop: 0, cap: '#3f8a3c', ears: .42, eyes0: '#2c62a8', top: '#3f8a3c', sleeve: '#efe6cf', legs: '#e9dfc6', boots: '#6b4226', trim: '#d9a941', cape: null, tailored: 0, plain: 1, scarf: '#c8562c', shield: '#2f6f8f', pen: { edge: '#ffffff', face: '#c3d0dc', side: '#8d9cab', line: '#5d6f80', metal: '#d9a941', gem: '#6fe08a', grip: '#2f6b34', glow: '#0a1410' } }, trail: [.3, 1, .5] }
];
const who = () => HEROES.find(h => h.id === S.hero) || HEROES[0];
const outfit = (o = {}) => ({ ...who().look, ...o });
// the desert suit is the same for everyone; the person inside it is not
const desertSuit = () => outfit({ ...HERO_DESERT, skin: who().look.skin, hair: who().look.hair, pen: who().look.pen, cap: null, sleeve: null, shield: null, scarf: null, bow: null, plain: 0 });
/* what the bars on the title screen mean, and what each one does, from 1 to 5. Three is ordinary.
   Speed: running, and the top end in both races. Focus: steering and stopping; at 1 the mind wanders, see stray().
   Work ethic: each hit costs less resilience, because they keep going. Hustle: longer rolls and quicker drift boosts. Creativity: harder hits. */
const STATS = ['Speed', 'Focus', 'Work ethic', 'Hustle', 'Creativity'], stat = i => who().stats[i], by = (i, ...v) => v[stat(i) - 1];
const PERK = { run: () => by(0, .86, .92, .97, 1.04, 1.17), top: () => by(0, .97, .985, 1, 1.015, 1.045), focus: () => by(1, .88, .94, 1, 1.05, 1.1), grit: () => stat(2) - 3, roll: () => by(3, .82, .88, 1, 1.08, 1.16), drift: () => by(3, .65, .78, 1, 1.12, 1.25), hit: () => by(4, .8, .9, 1, 1.12, 1.25), cheer: () => who().cheer || ['Nice', 'Smooth', 'Hired!'] };
const SHINY = ['Ooh, a chicken!', 'Shiny!', 'Is that a pot?', 'Where was I?', 'Butterfly!', 'What was the quest again?', 'New tab!', 'Just one video...', 'I should learn the ocarina'];
/* someone with no focus drifts off course for a moment every so often, never with a foe about. Hands back how hard they are pulled, -1 to 1. */
const stray = { next: 6, left: 0, dir: 1, n: 0 };
function wander(dt, ok, tell) {
  if (stat(1) > 1) return 0; if (!ok) { stray.left = 0; return 0; }
  if (stray.left > 0) { stray.left -= dt; return stray.dir * Math.sin(clamp(stray.left / .8, 0, 1) * Math.PI); }
  if ((stray.next -= dt) <= 0) { stray.next = 9 + Math.random() * 6; stray.left = .8; stray.dir = Math.random() < .5 ? -1 : 1; tell(SHINY[stray.n++ % SHINY.length]); } return 0;
}
const PICK = {
  drag: 0, from: null,
  build() {
    $('stats').innerHTML = STATS.map(n => `<div><dt>${n}</dt><dd><i>${'<b></b>'.repeat(5)}</i></dd></div>`).join(''); $('dots').innerHTML = HEROES.map(h => `<button type="button" data-hero="${h.id}" aria-label="${h.name}"></button>`).join('');
    $('dots').onclick = e => { const b = e.target.closest('button'); if (b) PICK.choose(b.dataset.hero); }; $('prev').onclick = () => PICK.turn(-1); $('next').onclick = () => PICK.turn(1);
    addEventListener('keydown', e => { if (G.mode === 'title' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { e.preventDefault(); PICK.turn(e.code === 'ArrowLeft' ? -1 : 1); } });
    // swipe anywhere above the map; up and down still scrolls
    const g = $('glass'); g.addEventListener('pointerdown', e => { if (e.isPrimary && !e.target.closest('button, a')) PICK.from = [e.clientX, e.clientY, e.pointerId]; }); addEventListener('pointermove', e => { if (PICK.from && e.pointerId === PICK.from[2] && G.mode === 'title') PICK.drag = e.clientX - PICK.from[0]; });
    const end = e => { if (!PICK.from || e.pointerId !== PICK.from[2]) return; const d = PICK.drag; PICK.from = null; PICK.drag = 0; if (e.type === 'pointerup' && Math.abs(d) > 36) PICK.turn(d < 0 ? 1 : -1); }; addEventListener('pointerup', end); addEventListener('pointercancel', end);
  },
  turn(d) { const i = HEROES.indexOf(who()), n = HEROES.length; PICK.choose(HEROES[(i + d + n) % n].id, d); },
  choose(id, d) {
    if (id === who().id) return; d = d || (HEROES.findIndex(h => h.id === id) > HEROES.indexOf(who()) ? 1 : -1); S.hero = id; save(); PICK.show(); SOUND.init(); SOUND.play('ring');
    if (G.mode === 'title') { dress(outfit()); hero.trail.list.length = 0; hero.x = STILL ? 0 : d * 1.7; }
  },
  show() { const h = who(); $('hname').textContent = h.name; $('hline').textContent = h.line; [...$('stats').children].forEach((r, i) => { r.querySelector('dd').setAttribute('aria-label', h.stats[i] + ' of 5'); r.querySelectorAll('b').forEach((b, k) => b.className = k < h.stats[i] ? 'on' : ''); }); for (const b of $('dots').children) b.setAttribute('aria-pressed', b.dataset.hero === h.id); },
  /* the title camera: stands wherever it must for the hero to fill the space the page has left for them */
  frame(sway) {
    const r = $('stage').getBoundingClientRect(), H = innerHeight, W = innerWidth, f = 40, tan = Math.tan(f * Math.PI / 360); if (!r.height) return;
    const d = Math.max(2.5 * H / (r.height * 2 * tan), 1.75 * H / (r.width * 2 * tan)), u = 2 * d * tan / H, up = Math.atan((1 - (r.top + r.height / 2) / H * 2) * tan), side = -((r.left + r.width / 2) - W / 2) * u, y = 1.12, ly = y - d * Math.tan(up), c = Math.cos(sway), s = Math.sin(sway), z0 = 3;
    hero.x = PICK.from ? PICK.drag * u : lerp(hero.x, 0, ease(9, 1 / 60)); if (Math.abs(hero.x) < .002) hero.x = 0; look(c * side + s * d, y, z0 - s * side + c * d, c * side, ly, z0 - s * side, { fov: f, exact: 1, cut: true });
  }
};
