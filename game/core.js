/* JobQuest - The Game. Shared helpers: maths, input, timing, dialogue, sound. */
const T = THREE, TAU = Math.PI * 2, $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function rng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const STILL = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- save: chapter, relics and tallies, kept in this browser only ---------- */
const FRESH = () => ({ ch: 0, stage: 0, best: 0, relics: {}, stance: -1, slam: 0, time: 0, falls: 0, foes: 0, chips: 0, rough: false, race: 0, board: null, done: false, hero: 'ryan' });
let S = FRESH();
try { const was = JSON.parse(localStorage.getItem('jobquest-game') || '{}'); if (!was.hero && (was.ch || was.stage)) was.hero = 'blue'; /* a quest begun before there was a choice */ S = Object.assign(FRESH(), was); } catch {}
function save() { try { localStorage.setItem('jobquest-game', JSON.stringify(S)); } catch {} }

/* ---------- input: keyboard, touch and gamepad all write to the same place ---------- */
const input = { x: 0, y: 0, atk: false, held: false, roll: false };
const keys = {}, stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 };
const KEYMAP = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
addEventListener('keydown', e => {
  if (G.mode !== 'play') return;
  const k = KEYMAP[e.code]; if (k) { keys[k] = 1; e.preventDefault(); }
  if (e.target.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) return;
  if (e.repeat) return;
  if (['Space', 'KeyJ', 'Enter', 'KeyE'].includes(e.code)) { e.preventDefault(); if (talk.open) talk.next(); else { input.atk = true; keys.a = 1; } }
  if (['ShiftLeft', 'ShiftRight', 'KeyK'].includes(e.code)) { input.roll = true; keys.c = 1; }
  if (e.code === 'KeyX' && !$('skip').hidden) skipScene();
  if (e.code === 'KeyI' && !$('flip').hidden) STICK.flip();
  if (e.code === 'Escape' || e.code === 'KeyP') pause();
});
addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) keys[k] = 0; if (['Space', 'KeyJ', 'Enter', 'KeyE'].includes(e.code)) keys.a = 0; if (['ShiftLeft', 'ShiftRight', 'KeyK'].includes(e.code)) keys.c = 0; });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; if (G.mode === 'play' && !document.body.classList.contains('touch')) pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'play') pause(); });
document.addEventListener('contextmenu', e => e.preventDefault());
if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch');
addEventListener('pointerdown', e => { document.body.classList.toggle('touch', e.pointerType === 'touch'); }, true);
function bindTouch() {
  // no pinch or double-tap zoom: two thumbs on the glass is how the game is played
  const still = e => { if (e.cancelable && (e.touches.length > 1 || (G.mode === 'play' && !e.target.closest('#talk, #pause, #skips')))) e.preventDefault(); };
  for (const n of ['touchstart', 'touchmove']) document.addEventListener(n, still, { passive: false }); for (const n of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(n, e => e.preventDefault(), { passive: false });
  const v = $('view'), pad = $('stick');
  v.addEventListener('pointerdown', e => {
    if (G.mode !== 'play') return;
    if (talk.open) return talk.next();
    if (SLAM.on) { input.atk = true; return; } // at the plate, a tap anywhere swings
    if (e.pointerType === 'mouse') { input.atk = true; keys.a = 1; return; }
    if (stick.id == null && e.clientX < innerWidth * .62) { stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = stick.y = stick.side = 0; pad.style.left = e.clientX + 'px'; pad.style.top = e.clientY + 'px'; pad.className = 'on'; }
  });
  addEventListener('pointermove', e => { if (e.pointerId !== stick.id) return; let x = e.clientX - stick.ox, y = e.clientY - stick.oy; const l = Math.hypot(x, y), m = 52; stick.side = clamp(x / 52, -1, 1); /* for wheels: how far to the side, whatever the thumb does up and down */ if (l > m) { x *= m / l; y *= m / l; } stick.x = x / m; stick.y = -y / m; pad.firstElementChild.style.transform = document.body.classList.contains('wheel') ? `translateX(${stick.side * (pad.offsetWidth / 2 - 35)}px)` : `translate(${x}px,${y}px)`; });
  const up = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = stick.side = 0; pad.className = ''; pad.style.left = pad.style.top = pad.firstElementChild.style.transform = ''; } if (e.pointerType === 'mouse') keys.a = 0; };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const hold = (id, on, off) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('down'); on(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { b.classList.remove('down'); off(); }); };
  hold('atk', () => { if (talk.open) return talk.next(); input.atk = true; keys.a = 1; }, () => keys.a = 0);
  hold('roll', () => { input.roll = true; keys.c = 1; }, () => keys.c = 0);
  $('talk').addEventListener('click', e => { if (!e.target.closest('button')) talk.next(); });
}
let padWas = 0;
function readInput() {
  let side = (keys.r ? 1 : 0) - (keys.l ? 1 : 0) + (stick.side || 0), x = (keys.r ? 1 : 0) - (keys.l ? 1 : 0) + stick.x, y = (keys.u ? 1 : 0) - (keys.d ? 1 : 0) + stick.y, held = !!keys.a;
  const p = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean);
  if (p) { if (Math.hypot(p.axes[0], p.axes[1]) > .2) { x += p.axes[0]; y -= p.axes[1]; side += p.axes[0]; } const b = (p.buttons[0].pressed ? 1 : 0) | (p.buttons[1].pressed || p.buttons[2].pressed ? 2 : 0), d = b & ~padWas; padWas = b; if (d & 1) { if (talk.open) talk.next(); else input.atk = true; } if (d & 2) input.roll = true; held = held || !!(b & 1); }
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } input.x = x; input.y = y; input.side = clamp(side, -1, 1); input.held = held; input.load = !!keys.c || !!(p && (p.buttons[1].pressed || p.buttons[2].pressed));
}

/* ---------- the cockpit stick: pull back to climb, like a real one, until the player flips it ---------- */
const STICK = {
  inverted: true,
  get y() { return this.inverted ? -input.y : input.y; },
  hint() { const t = document.body.classList.contains('touch'); return this.inverted ? (t ? 'Pull down to climb, push up to dive.' : 'Down arrow climbs, up arrow dives.') : (t ? 'Push up to climb, pull down to dive.' : 'Up arrow climbs, down arrow dives.'); },
  label() { $('flip2').textContent = this.inverted ? 'Flying: inverted' : 'Flying: normal'; },
  flip() { this.inverted = !this.inverted; try { localStorage.setItem('jobquest-game-stick', this.inverted ? 'inverted' : 'direct'); } catch {} this.label(); SOUND.play('blip'); if (!$('flip').hidden) goal(this.hint()); }
};
try { STICK.inverted = localStorage.getItem('jobquest-game-stick') !== 'direct'; } catch {}

/* ---------- game state, and story scripts that wait on game time ---------- */
const G = { mode: 'title', run: 0, t: 0, slow: 0, lock: 0, foes: [], solids: [], acts: [], shots: [], marks: [], ticks: [], H: () => 0, block: null };
let waits = [];
// A script waiting here is dropped for good when the chapter changes, because G.run moves on.
function until(f) { const r = G.run; return new Promise(ok => waits.push({ f, ok, r })); }
function wait(s) { const t = G.t + s; return until(() => G.t >= t); }
function stepWaits() { const now = waits; waits = []; for (const w of now) { if (w.r !== G.run) continue; if (w.f()) w.ok(); else waits.push(w); } }
function tween(s, f) { const t0 = G.t; f(0); return until(() => { const q = clamp((G.t - t0) / s, 0, 1); f(q); return q >= 1; }); }

/* ---------- dialogue ---------- */
const talk = {
  open: false, ok: null, at: 0,
  show(who, text, opts) {
    this.open = true; this.at = performance.now(); G.lock++; for (const k of ['a', 'c']) keys[k] = 0;
    $('who').textContent = who || ''; $('who').hidden = !who; $('line').textContent = who && text.startsWith(who + '. ') ? text.slice(who.length + 2) : text; if (document.body.classList.contains('touch')) { $('banner').className = ''; bannerAt = -9; } const c = $('choices'); c.replaceChildren();
    (opts || []).forEach((o, i) => { const b = document.createElement('button'); b.textContent = o; b.onclick = () => this.close(i); c.append(b); });
    this.choice = !!opts; $('talk').classList.toggle('choice', !!opts); $('talk').hidden = false; document.body.classList.add('talking'); if (opts && !document.body.classList.contains('touch')) c.firstChild.focus({ preventScroll: true });
    SOUND.play('blip'); return new Promise(ok => this.ok = ok);
  },
  next() { if (this.open && !this.choice && performance.now() - this.at > 180) this.close(0); },
  close(i) { const ok = this.ok; this.hide(); if (ok) ok(i); },
  hide() { if (!this.open) return; this.open = false; this.ok = null; G.lock = Math.max(0, G.lock - 1); $('talk').hidden = true; document.body.classList.remove('talking'); input.atk = false; for (const f of G.foes) f.t = Math.max(f.t || 0, .7); }
};
async function say(who, ...lines) { const r = G.run; for (const l of lines) { await talk.show(who, l); if (r !== G.run) await new Promise(() => {}); } }
async function ask(who, text, opts) { const r = G.run, i = await talk.show(who, text, opts); if (r !== G.run) await new Promise(() => {}); return i; }
/* What to do now, and how far along you are. A big screen shows both in full. A phone gets one short line: BRIEF has the short words, and
   '!' in front means the count can wait. A long pair takes turns: the goal for five seconds, then the count. The pause card has it in full. */
const BRIEF = [
  [/^Find the chips/, ''], [/^Sit down at the fire.*/, '!Sit down at the fire'], [/^Go to the Kernel Lab door.*/, '!Open the Kernel Lab door'], [/^Last .* inside Kernel Lab.*/, 'Inside the Lab'], [/^(Head back outside|Fuel the starship)\.$/, '!$1'],
  [/^Tap Strike to swing.*/, 'Tap Strike, three in a row'], [/^Tap Roll to dive.*/, 'Tap Roll through a bite'], [/^Stay out of the red circles.*/, 'Stay out of the red circles'], [/^They said they would.*/, 'Watch for the eyes'], [/^Let them swing first.*/, 'Shield down? Strike'], [/^Stand by a wall.*/, 'Stand by a wall, then step aside'], [/^First impressions.*/, 'Roll the bite, then strike'], [/^He is worn out.*/, 'Strike now!'], [/^Keep moving\. Stay.*/, 'Keep out of the red circles'], [/^Step out of the red lane.*/, 'Step out of the red lane'], [/^Hold the button in the air.*/, 'Hold to sail through hoops'], [/^Now! Run in.*/, 'Run in and strike!'],
  [/^Hold right to run.*/, 'Hold right to run, tap Jump'], [/^Hold Curl downhill.*/, 'Hold Curl to go faster'], [/^Nearly there.*/, 'Keep rolling'],
  [/^Rockets! Fly.*/, 'Rocket! Leave the red ring'], [/^Rockets! Slide.*/, 'Rocket! Slide clear, or dive'], [/^(Pull down|Push up) to climb.*/, '$1 to climb'], [/^Fly through the beacons.*/, 'Fly through the beacons'], [/^Tap or hold Thrust.*/, 'Hold Thrust, land on the pad'],
  [/^Dodge the stamps.*/, 'Take the green gaps'], [/^Down, for now.*/, 'Big jump at the bottom'], [/^Grab a skill.*/, 'Grab a skill, drive through'], [/^The ground is shaking.*/, 'Steer round the circle'], [/^Mind the rolling rocks.*/, 'Mind the rolling rocks'],
  [/^Run to the scanner.*/, 'Strike the scanner'], [/^(\w+) matched.*/, 'It moved. Find it'], [/^Last one\. Strike.*/, 'Knock the armor off'], [/^Hold Load, then.*/, 'Hold Load, tap Swing'], [/^Holding for more.*/, 'Do not over-prepare it'],
  [/^Collect your skills: (.*)$/, 'Skills $1'], [/^Find the rings: (.*)$/, 'Rings $1'], [/^The north gate is open.*/, 'Go through the north gate'], [/^Roll through the shockwave.*/, 'Roll, then strike its blade'],
  [/^Head north to the camp.*/, 'Go north, boulder to boulder'], [/^Pick a tunnel.*/, 'Pick a tunnel'], [/^Catch the pack.*/, 'Catch the pack!'], [/^Press and hold Endure.*/, 'Hold Endure'], [/^Plant the thumper.*/, 'Plant the thumper up north'],
  [/^Slide to fly.*/, 'Slide to fly, tap Fins'], [/^Shoot them down.*/, 'Shoot them down'], [/^Catch what they drop.*/, 'Catch what they drop'], [/^Here comes the rest.*/, 'Here come the rest'],
  [/^Swallow the hordes.*/, 'Swallow the hordes'], [/^Hold Dive.*/, 'Hold Dive to go under'], [/^Dive, then let go.*/, 'Let go when the ring is green'], [/^Keep the chain going.*/, 'Keep the chain going'], [/^Missiles hit hardest.*/, 'Leave the red circle']];
const LINE = {
  full: '', short: '', count: '', hint: '', at: 0, fresh: false,
  step() {
    const b = document.body.classList, g = $('goal'), n = $('count'); let t = this.full, c = this.count;
    if (b.contains('touch')) { t = this.short; if (t[0] === '!') { t = t.slice(1); if (!b.contains('slam')) c = ''; } if (!b.contains('slam')) { const both = t && c; t = both && (t + c).length > 32 ? (G.t - this.at < 5 ? t : c) : both ? `${c} \u00b7 ${t}` : t || c; c = ''; } }
    if (this.hint) { t = this.hint; if (b.contains('touch')) c = ''; }
    if (n.textContent !== c) n.textContent = c; if (g.textContent !== t) g.textContent = t; if (this.fresh) { this.fresh = false; g.classList.remove('new'); void g.offsetWidth; g.classList.add('new'); }
  },
  set(t) { if (t === this.full) return; this.full = t; this.short = t.replace(/\.$/, ''); for (const [k, v] of BRIEF) if (k.test(t)) { this.short = t.replace(k, v).replace(/^ .*/, ''); if (!v) this.short = ''; break; } this.at = G.t; this.fresh = true; this.step(); }
};
function goal(t) { LINE.set(t || ''); }
/* the finishing place, alone on the white for a second */
async function finish(p, note) { const e = $('place'); $('pn').textContent = p; $('po').textContent = ['st', 'nd', 'rd'][p - 1] || 'th'; $('pt').textContent = note; e.className = 'on'; await wait(1.2); e.className = ''; await wait(.25); }
let bannerAt = -9;
function banner(a, b) { quote.hush(); bannerAt = G.t; $('ba').textContent = a; $('bb').textContent = b || ''; const e = $('banner'); e.className = ''; void e.offsetWidth; e.className = 'on'; }
function fade(on, white) { const f = $('fade'); f.className = (on ? 'on' : '') + (white ? ' white' : ''); return wait(.55); }

/* short words that float up from a place in the world */
const floats = [];
function float(text, x, y, z, cls = '', who = '', must = false) { if (cls === 'bark') return quote.say(text, who, must); if (floats.some(f => f.e.textContent === text && f.t < .3 && Math.hypot(f.x - x, f.z - z) < 3)) return; if (floats.length > 14) floats.shift().e.remove(); const e = document.createElement('span'); e.textContent = text; e.className = cls; $('floats').append(e); floats.push({ e, x, y, z, t: 0, life: 1.1 }); }
/* things the world says out loud: one small box at the side, one at a time, with long gaps so it never covers the action */
const quote = {
  GAP: 22, t: 0, rest: 5, said: [],
  say(text, who, must) { if (talk.open || G.t - bannerAt < 3.4) return; if (!must && (this.rest > 0 || this.said.includes(text))) return; this.said = [...this.said, text].slice(-6); this.t = Math.max(4, text.length / 16); this.rest = this.GAP; $('qw').textContent = who; $('qt').textContent = text; $('quote').className = 'on'; },
  step(dt) { this.rest -= dt; if (this.t > 0 && (this.t -= dt) <= 0) $('quote').className = ''; },
  hush() { this.t = 0; this.rest = Math.max(this.rest, 5); $('quote').className = ''; },
  clear() { this.t = 0; this.rest = 5; $('quote').className = ''; }
};
const PV = new T.Vector3();
function stepFloats(dt, cam) {
  quote.step(dt);
  const small = document.body.classList.contains('touch'), quiet = small && (talk.open || G.t - bannerAt < 3.2), walls = small && floats.length ? ['top', 'pause', 'map', 'meter', 'boss', 'atk', 'roll'].map(k => $(k).getBoundingClientRect()).filter(r => r.width) : []; // on a phone no word may land on another
  const taken = []; // newest first: an older word that would land on one already placed moves up out of its way
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i]; f.t += dt; if (f.t > f.life) { f.e.remove(); floats.splice(i, 1); continue; } PV.set(f.x, f.y + f.t * .7, f.z).project(cam); const off = PV.z > 1; f.w ||= f.e.offsetWidth; f.h ||= f.e.offsetHeight; const half = f.w / 2 + 8, x = clamp((PV.x + 1) / 2 * innerWidth, half, innerWidth - half); let y = (1 - PV.y) / 2 * innerHeight;
    if (!off) { for (let n = 0; n < 6; n++) { const q = taken.find(o => Math.abs(o.x - x) < (o.w + f.w) / 2 + 6 && Math.abs(o.y - y) < (o.h + f.h) / 2); if (!q) break; y = q.y - (q.h + f.h) / 2 - 1; } taken.push({ x, y, w: f.w, h: f.h }); }
    f.e.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; f.e.style.opacity = off || quiet || walls.some(r => x + f.w / 2 > r.left - 4 && x - f.w / 2 < r.right + 4 && y - f.h / 2 < r.bottom + 4 && y + f.h / 2 > r.top) ? 0 : Math.min(1, (f.life - f.t) * 3);
  }
}

/* ---------- sound: all synthesised, nothing sampled ---------- */
const SOUND = (() => {
  let ac, out, music, noise, eng, engF, engG, next = 0, step = 0, song = null, muted = false; try { muted = localStorage.getItem('jobquest-game-mute') === '1'; } catch {}
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  // each song: beats a minute, bass notes one per bar, melody in eighths (0 = rest), and a drum pattern
  const SONGS = {
    wolves: { bpm: 84, wave: 'triangle', bass: [38, 38, 34, 33], mel: [62, 0, 0, 65, 0, 0, 69, 0, 68, 0, 0, 65, 0, 0, 0, 0, 62, 0, 0, 65, 0, 70, 0, 69, 0, 0, 64, 0, 61, 0, 0, 0], drum: 'x.......x.......' },
    chase: { bpm: 168, wave: 'sawtooth', bass: [38, 38, 41, 37], mel: [62, 0, 62, 65, 62, 0, 68, 67, 62, 0, 62, 65, 69, 68, 65, 0, 65, 0, 65, 68, 65, 0, 72, 70, 61, 0, 64, 67, 70, 67, 64, 61], drum: 'x.h.x.h.x.hxx.h.' },
    cave: { bpm: 66, wave: 'sine', bass: [41, 36, 38, 34], mel: [72, 0, 69, 0, 65, 0, 67, 0, 69, 0, 0, 64, 0, 0, 60, 0, 65, 0, 69, 0, 74, 0, 72, 0, 70, 0, 69, 0, 65, 0, 0, 0], drum: '' },
    maze: { bpm: 92, wave: 'triangle', bass: [36, 36, 35, 43], mel: [60, 0, 63, 0, 0, 67, 0, 66, 0, 0, 63, 0, 60, 0, 0, 0, 59, 0, 62, 0, 0, 65, 0, 68, 67, 0, 62, 0, 59, 0, 0, 0], drum: 'x.....h.x...h...' },
    boss: { bpm: 148, wave: 'sawtooth', bass: [36, 37, 36, 34], mel: [60, 60, 0, 63, 0, 66, 65, 63, 61, 61, 0, 65, 0, 68, 67, 65, 60, 60, 0, 63, 0, 72, 70, 67, 66, 0, 63, 0, 60, 58, 60, 0], drum: 'x.hxx.h.x.hxx.hh' },
    summit: { bpm: 104, wave: 'triangle', bass: [43, 38, 40, 36], mel: [67, 0, 71, 74, 0, 79, 0, 78, 74, 0, 69, 0, 74, 0, 0, 0, 71, 0, 76, 79, 0, 83, 0, 81, 79, 0, 76, 0, 72, 0, 74, 0], drum: 'x...h...x...h.h.' },
    flight: { bpm: 140, wave: 'square', bass: [40, 36, 43, 38], mel: [76, 0, 71, 0, 67, 71, 76, 0, 79, 0, 76, 0, 72, 76, 79, 0, 83, 0, 79, 0, 74, 79, 83, 0, 81, 0, 78, 0, 74, 78, 81, 0], drum: 'x.h.x.h.x.h.x.hh' },
    dune: { bpm: 78, wave: 'triangle', bass: [38, 38, 39, 38], mel: [74, 0, 0, 75, 74, 0, 70, 0, 69, 0, 0, 0, 66, 0, 69, 0, 74, 0, 78, 0, 75, 74, 0, 70, 69, 0, 66, 0, 62, 0, 0, 0], drum: 'x..h..x.x..h....' },
    ride: { bpm: 152, wave: 'sawtooth', bass: [38, 39, 43, 38], mel: [74, 0, 74, 75, 78, 0, 75, 74, 79, 0, 78, 75, 74, 0, 0, 0, 82, 0, 81, 79, 78, 0, 75, 0, 74, 75, 78, 75, 74, 0, 69, 0], drum: 'x.hxx.h.x.hxxxh.' }
  };
  function tone(f, t, d, type, v, dest = out, to) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(dest); o.start(t); o.stop(t + d + .02); }
  function hiss(t, d, f, v, dest = out) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b).connect(g).connect(dest); s.start(t, Math.random()); s.stop(t + d); }
  const run = (ns, gap, type, v, d = .3) => t => ns.forEach((n, i) => tone(hz(n), t + i * gap, d, type, v));
  let nomI = 0; const fx = {
    // eaten: two wet gulps, then a bright rise; nom is one bite, a step up the scale each time
    gulp: t => { tone(210, t, .16, 'sine', .5, out, 70); tone(170, t + .13, .2, 'sine', .5, out, 55); hiss(t, .18, 420, .3); [72, 76, 79, 84, 88].forEach((n, i) => tone(hz(n), t + .2 + i * .065, .42, 'triangle', .2)); hiss(t + .3, .5, 6000, .12); },
    nom: t => { const n = [67, 69, 72, 74, 76, 79, 81, 84][nomI++ % 8]; tone(hz(n), t, .13, 'triangle', .17); tone(hz(n) / 2, t, .1, 'sine', .2, out, hz(n) / 4); },
    rocket: t => { hiss(t, .9, 900, .4); tone(180, t, .7, 'sawtooth', .1, out, 620); },
    // the ballpark: a pen meeting a question, a swing, a throw, and what the stands think of it
    crack: t => { tone(1900, t, .05, 'square', .22, out, 500); tone(320, t, .12, 'triangle', .5, out, 120); hiss(t, .07, 3200, .9); }, whiff: t => hiss(t, .2, 1100, .6), pitch: t => { hiss(t, .28, 2100, .35); tone(520, t, .2, 'sine', .08, out, 260); },
    cheer: t => { for (let i = 0; i < 7; i++) hiss(t + i * .16, .75, 900 + (i * 397) % 1300, .34); tone(620, t + .1, .8, 'sine', .05, out, 1100); tone(740, t + .4, .8, 'sine', .04, out, 1240); }, clap: t => { for (let i = 0; i < 9; i++) hiss(t + i * .11 + (i % 3) * .02, .05, 1700 + (i * 211) % 700, .3); },
    boo: t => { for (const [f, d] of [[150, 0], [163, .06], [139, .12], [181, .1]]) tone(f, t + d, 1.2, 'sawtooth', .055, out, f * .8); hiss(t, 1.1, 320, .3); }, cricket: t => { for (const g of [0, .55, 1.1]) for (let i = 0; i < 4; i++) tone(4300, t + g + i * .045, .03, 'sine', .07); },
    zap: t => { tone(1500, t, .2, 'sawtooth', .1, out, 160); hiss(t, .16, 3800, .35); }, shield: t => { tone(620, t, .4, 'sine', .22, out, 310); tone(934, t, .3, 'sine', .1, out, 470); hiss(t, .12, 2400, .25); },
    blip: t => tone(hz(76), t, .07, 'triangle', .14), swing: t => hiss(t, .16, 1800, .5), hit: t => { tone(240, t, .14, 'square', .16, out, 90); hiss(t, .1, 900, .6); }, hurt: t => { tone(200, t, .35, 'sawtooth', .22, out, 60); },
    roll: t => hiss(t, .22, 700, .4), spin: t => { hiss(t, .45, 1300, .7); tone(300, t, .4, 'triangle', .2, out, 900); }, pop: run([72, 79], .05, 'triangle', .2, .2), howl: t => { tone(290, t, .9, 'sine', .22, out, 560); tone(560, t + .85, 1.1, 'sine', .22, out, 330); },
    relic: run([65, 69, 72, 76, 77, 81, 84, 89], .11, 'triangle', .24, .6), ring: run([79, 83, 86, 91], .08, 'sine', .26, .5), chip: run([83, 90], .05, 'square', .08, .18), heal: run([72, 76], .08, 'sine', .15, .3), door: t => { tone(60, t, 1.4, 'sawtooth', .25, out, 38); hiss(t, 1.3, 260, .8); },
    boom: t => { tone(95, t, .7, 'sine', .7, out, 32); hiss(t, .6, 300, .9); }, shot: t => tone(700, t, .16, 'square', .08, out, 260), charge: t => tone(300, t, .2, 'sine', .15, out, 520), dodge: t => { tone(900, t, .5, 'sine', .15, out, 300); }, eye: t => tone(130, t, .5, 'sawtooth', .16, out, 160), worm: t => { tone(48, t, 2, 'sawtooth', .4, out, 34); hiss(t, 2, 160, 1); },
    launch: t => { hiss(t, 3, 420, 1); tone(50, t, 3, 'sawtooth', .35, out, 170); }, fall: run([64, 60, 57, 52], .18, 'triangle', .26, .5), win: run([67, 71, 74, 79, 78, 79, 83, 86], .14, 'triangle', .28, .5)
  };
  return {
    init() { if (ac) { ac.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); out = ac.createGain(); out.gain.value = muted ? 0 : .8; out.connect(ac.createDynamicsCompressor()).connect(ac.destination); music = ac.createGain(); music.gain.value = .32; music.connect(out); eng = ac.createOscillator(); eng.type = 'sawtooth'; engF = ac.createBiquadFilter(); engF.type = 'lowpass'; engG = ac.createGain(); engG.gain.value = 0; eng.connect(engF).connect(engG).connect(out); eng.start(); noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; },
    hush: false, last: {}, play(n) { if (this.hush || !ac || ac.state !== 'running' || ac.currentTime - (this.last[n] ?? -1) < .04) return; this.last[n] = ac.currentTime; fx[n](ac.currentTime); }, music(n) { if (song !== SONGS[n]) { song = SONGS[n] || null; step = 0; } },
    tick() {
      if (!ac || !song || ac.state !== 'running') return; const e = 30 / song.bpm; if (next < ac.currentTime) next = ac.currentTime + .05;
      while (next < ac.currentTime + .2) { const k = step % 32, b = song.bass[k >> 3], n = song.mel[k], d = song.drum[k % 16]; if (n) { tone(hz(n), next, e * 2.4, song.wave, song.wave === 'sawtooth' || song.wave === 'square' ? .11 : .26, music); tone(hz(n + 12), next, e, 'sine', .06, music); } if (k % 8 === 0) { tone(hz(b), next, e * 7, 'triangle', .42, music); tone(hz(b + 7), next, e * 7, 'sine', .14, music); } else if (song.bpm > 120 && k % 2 === 0) tone(hz(b), next, e, 'triangle', .34, music); if (d === 'x') tone(110, next, .16, 'sine', .8, music, 42); if (d === 'h') hiss(next, .05, 6500, .22, music); step++; next += e; }
    },
    engine(v, on) { if (!ac) return; const t = ac.currentTime; eng.frequency.setTargetAtTime(52 + v * 110, t, .05); engF.frequency.setTargetAtTime(260 + v * 900, t, .08); engG.gain.setTargetAtTime(on ? .05 + v * .035 : 0, t, .08); },
    quiet(q) { if (ac) q ? ac.suspend() : ac.resume(); }, get muted() { return muted; },
    toggle() { muted = !muted; try { localStorage.setItem('jobquest-game-mute', muted ? 1 : 0); } catch {} if (ac) out.gain.setTargetAtTime(muted ? 0 : .8, ac.currentTime, .03); return muted; }
  };
})();
