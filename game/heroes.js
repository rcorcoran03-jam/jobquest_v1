/* The three applicants you can play as. The first is Ryan, with Ryan's own skills in the cave; the other two carry the general set.
   To add one: a look for person() in models.js, a pen, a few words, and a picture in heroes/<id>.webp. */
const HEROES = [
  { id: 'ryan', name: 'Ryan C.', kit: 'Black tux', wears: 'black tux', pen: 'Black steel, gold nib.',
    look: { ...HERO, skin: '#eab48f', hair: '#33201a', crop: 1, beardFull: '#5f3420', glasses: '#8a5a3c', eyes0: '#4f7468', top: '#15161c', lapel: '#3a3d4a', legs: '#111217', boots: '#08080b', trim: '#20222a', bow: '#08080c', bloom: '#e2607f', cape: null, pen: { edge: '#f0cf7e', face: '#23252e', side: '#0e0f14', line: '#e0b24e', metal: '#e6b65c', gem: '#f4c0d1', grip: '#101116', glow: '#120c02' } }, trail: [1, .68, .2],
    skills: {
      heart: { lines: ['Clinical, engineering, analytics and sales, all pulling toward one member experience.'], gain: 'A team behind you: you gain a heart.' },
      fan: { name: 'Consultative Selling', col: '#5fe39a', prop: 'blades', lines: ['Fifteen years across the table: ceiling fans, aircraft parts, video. You know how people decide, and who has to say yes.'], gain: 'You learn the Full Pitch. Hold Strike, then let go: a spinning strike.' },
      prop: { name: 'Care Navigation', col: '#5fb8ff', prop: 'compass', lines: ['Access Plus. Getting to care used to take weeks. You got it under 48 hours.'], gain: 'You know the quickest way through: your roll goes farther.' },
      film: { name: 'Healthcare Analytics', prop: 'film', lines: ['Member data and clinical data, finally in one clear view that clients could act on.'], gain: 'You can see where you have been. In the labyrinth, the path you have walked will glow.' },
      lotus: { name: 'Behavioral Health', prop: 'lily', lines: ['You built things that help people get support sooner. It counts for you, too.'], gain: 'Take a breath. Stand still for a moment to heal.' },
      compass: { name: 'Zero-to-One Product', prop: 'needle', lines: ['A blank page, a roadmap, a launch. Then you did it again.'], gain: 'An arrow at your feet will point the way.' }
    } },
  { id: 'blue', name: 'Dario N.', kit: 'Blue suit', wears: 'dark blue suit', pen: 'Dark blue steel.', look: HERO, trail: [.16, .34, 1] },
  { id: 'green', name: 'Wanderer', kit: 'Green tunic', wears: 'green tunic', pen: 'Bright steel, green grip.',
    look: { ...HERO, skin: '#f3c79f', hair: '#d9a441', crop: 0, cap: '#3f8a3c', ears: .42, eyes0: '#2c62a8', top: '#3f8a3c', sleeve: '#efe6cf', legs: '#e9dfc6', boots: '#6b4226', trim: '#d9a941', cape: null, tailored: 0, plain: 1, scarf: '#c8562c', shield: '#2f6f8f', pen: { edge: '#ffffff', face: '#c3d0dc', side: '#8d9cab', line: '#5d6f80', metal: '#d9a941', gem: '#6fe08a', grip: '#2f6b34', glow: '#0a1410' } }, trail: [.3, 1, .5] }
];
const who = () => HEROES.find(h => h.id === S.hero) || HEROES[0];
const outfit = (o = {}) => ({ ...who().look, ...o });
// the desert suit is the same for everyone; the person inside it is not
const desertSuit = () => outfit({ ...HERO_DESERT, skin: who().look.skin, hair: who().look.hair, pen: who().look.pen, cap: null, sleeve: null, shield: null, scarf: null, bow: null, plain: 0 });
const PICK = {
  build() {
    $('pick').innerHTML = HEROES.map(h => `<button type="button" data-hero="${h.id}"><img src="heroes/${h.id}.webp" width="176" height="176" alt=""><b>${h.name}</b><small>${h.kit}</small></button>`).join('');
    $('pick').onclick = e => { const b = e.target.closest('button'); if (b) PICK.choose(b.dataset.hero); };
  },
  choose(id) { if (id === S.hero) return; S.hero = id; save(); PICK.show(); SOUND.init(); SOUND.play('ring'); if (G.mode === 'title') { dress(outfit()); spray(hero.x, hero.y + 1, hero.z, [who().look.trim, '#fff1d6'], 26, 3, { g: 2, up: 2, life: .8 }); } },
  show() { for (const b of $('pick').children) b.setAttribute('aria-pressed', b.dataset.hero === who().id); $('lede').textContent = `One ${who().wears}, one steel pen, and 2,480 other applicants.`; }
};
