/* The trail map: every chapter as a stop on one winding path, forest to cave to mountain to space to Dune.
   The world itself is a picture, rendered from the game's own models by bake/map.js: a long panorama for wide screens
   and a tall winding climb for phones. The trail, numbers and names are drawn on top, so they stay sharp and show progress. */
const TRAIL = (() => {
  const STAMP = (document.currentScript.src.match(/\?v=.*/) || [''])[0]; // new pictures arrive with a new stamp, like the scripts
  // number, full name, chapter, stage, short name for a phone
  const STOPS = [[1, 'The arena', 0, 0, 'Arena'], ['', 'The great escape', 0, 1, 'Great escape'], [2, 'The cave', 1, 0, 'Cave'], [3, 'The labyrinth', 2, 0, 'Labyrinth'], ['', 'Mine cart race', 2, 3, 'Cart race'], [4, 'AI mountaintop', 3, 0, 'AI summit'], ['', 'Starship flight', 3, 1, 'Flight'], ['', 'Land on Dune', 3, 2], [5, 'Planet Dune', 4, 0], ['', 'Speeder race', 4, 5], ['', 'Ride the worm', 4, 3]];
  const AT = { 0: [0, 1, 1], 1: [2], 2: [3, 3, 3, 4], 3: [5, 6, 7], 4: [8, 9, 9, 10, 10, 9, 9] };
  const WIDE = [[.082, .5], [.165, .845], [.262, .47], [.345, .85], [.44, .46], [.527, .83], [.622, .6], [.7, .42], [.782, .845], [.862, .44], [.935, .845]];
  const TALL = [[.28, .138], [.7, .21], [.27, .298], [.72, .372], [.27, .452], [.7, .546], [.27, .652], [.74, .728], [.29, .828], [.74, .872], [.3, .945]];
  const f = n => n.toFixed(1), curve = (p, n = p.length - 1, m = 0) => { let d = `M${f(p[m][0])} ${f(p[m][1])}`; for (let i = m; i < n; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c, k = 1 / 4.500; d += `C${f(b[0] + (c[0] - a[0]) * k)} ${f(b[1] + (c[1] - a[1]) * k)} ${f(c[0] - (e[0] - b[0]) * k)} ${f(c[1] - (e[1] - b[1]) * k)} ${f(c[0])} ${f(c[1])}`; } return d; };
  const LAY = { wide: { at: WIDE, road: WIDE, curve }, tall: { at: TALL, road: TALL, curve } };
  const FORK = { wide: [.35, .3], tall: [-.02, .375] }; // the way round the labyrinth, from the cave (stop 2) straight to the carts (stop 4)
  const here = () => S.ch || S.stage ? (AT[S.ch] || [])[S.stage] ?? (AT[S.ch] || [-1])[0] : -1;

  function draw(box) {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; const kind = w < h ? 'tall' : 'wide', small = w < 860, at = LAY[kind].at.map(([x, y]) => [x * w, y * h]), now = here(), d = curve(at), [fx, fy] = FORK[kind], fork = `M${f(at[2][0])} ${f(at[2][1])}Q${f(fx * w)} ${f(fy * h)} ${f(at[4][0])} ${f(at[4][1])}`, cut = S.way === 'carts' && now >= 4, t = small ? 2.4 : 3.4;
    const src = `map-${kind}.webp${STAMP}`; let img = box.querySelector('img'); if (!img) { box.textContent = ''; img = new Image(); img.alt = ''; img.decoding = 'async'; } if (img.getAttribute('src') !== src) img.src = src;
    const top = document.createElement('div'); top.innerHTML = `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="#07121f" stroke-opacity=".5" stroke-width="${t * 2.2}" stroke-dasharray="0 ${t * 3.4}"/><path d="${d}" stroke="#fff6e0" stroke-width="${t}" stroke-dasharray="0 ${t * 3.4}"/><path d="${fork}" stroke="#07121f" stroke-opacity=".5" stroke-width="${t * 2.2}" stroke-dasharray="0 ${t * 3.4}"/><path d="${fork}" stroke="#fff6e0" stroke-width="${t}" stroke-dasharray="0 ${t * 3.4}"/>${now > 0 ? `${[["#07121f", .45, 2], ["#ffc94f", 1, 1.1]].map(([c, o, k]) => (cut ? [curve(at, 2), fork, curve(at, now, 4)] : [curve(at, now)]).map(q => `<path d="${q}" stroke="${c}" stroke-opacity="${o}" stroke-width="${t * k}"/>`).join('')).join('')}` : ''}</g></svg>`;
    STOPS.forEach(([num, name, ch, st, short], i) => {
      const b = document.createElement('button'), [x, y] = at[i]; b.className = 'stop' + (num ? '' : ' minor') + (i < now && !(cut && i === 3) ? ' done' : i === now ? ' here' : ''); b.style.left = x + 'px'; b.style.top = y + 'px'; b.setAttribute('aria-label', (num ? `Chapter ${num}: ` : '') + name + (i === now ? ', you are here' : ''));
      const wide = w * (kind === 'tall' ? .4 : .145); b.innerHTML = `<b style="width:${f(wide)}px;height:${f(wide * .74)}px"></b><i>${num}</i><span>${small && short || name}</span>`;
      b.onclick = () => { SOUND.init(); SOUND.quiet(false); G.mode = 'play'; start(ch, st); }; top.append(b);
    });
    box.replaceChildren(img, ...top.childNodes); const e = box.getBoundingClientRect(); // names near an edge move in, so none is cut off
    for (const q of box.querySelectorAll('.stop span')) { const o = q.getBoundingClientRect(); q.style.translate = `${f(Math.max(0, e.left + 5 - o.left) - Math.max(0, o.right - e.right + 5))}px ${f(-Math.max(0, o.bottom - e.bottom + 5))}px`; }
  }
  const show = () => { for (const b of document.querySelectorAll('.trail')) draw(b); };
  return { LAY, show, watch() { const o = new ResizeObserver(e => e.forEach(q => draw(q.target))); document.querySelectorAll('.trail').forEach(b => o.observe(b)); } };
})();
