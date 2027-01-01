// ─────────────────────────────────────────────────────────────────────────────
//  /api/notion — reads and updates one Notion table of roles
//
//  GET    /api/notion            every role in the table
//  POST   /api/notion            add one role  {role, company, url, …}
//  PATCH  /api/notion            change one role  {id, set:{…}, was:{…}}
//
//  WHY THIS EXISTS: Notion cannot read or write a GitHub Gist, and two full
//  lists of roles drift apart. So Notion holds the one list, and the page reads
//  and edits it through here. The Notion token never reaches the browser.
//
//  WHO CAN CALL IT: the site is public, so this endpoint is not. Every request
//  must carry JOBQUEST_ACCESS_KEY in the x-jobquest-key header. With any of the
//  three variables missing it answers 503 and talks to nobody: an unfinished
//  setup must never be an open one. No CORS headers are sent, so another site's
//  page cannot call it from a browser either.
//
//  WHAT IT CANNOT DO: delete a role, touch a page outside the one table, or
//  write a column that is not in FIELDS. Each change names the value it is
//  replacing (`was`). If Notion holds something newer, nothing is written and
//  the current row comes back instead.
//
//  Cloudflare Pages → Settings → Variables and Secrets:
//    NOTION_TOKEN           secret  internal connection, this one page only
//    JOBQUEST_ACCESS_KEY    secret  32+ characters, made in JobQuest's Sync tab
//    NOTION_ROLES_SOURCE    text    the table's data source ID
// ─────────────────────────────────────────────────────────────────────────────

const NOTION = 'https://api.notion.com/v1';
const NOTION_VERSION = '2026-03-11';
const MIN_KEY = 32;
const MAX_BODY = 20000;
const MAX_PAGES = 20;          // 100 roles a page

// What the page may send → which column it lands in. Anything else is refused.
const FIELDS = {
  role:       { col: 'Role',                    type: 'title' },
  company:    { col: 'Company',                 type: 'text' },
  status:     { col: 'Application status',      type: 'select' },
  url:        { col: 'Posting URL',             type: 'url' },
  pay:        { col: 'Reported compensation',   type: 'text' },
  location:   { col: 'Location / restrictions', type: 'text' },
  contact:    { col: 'Contact',                 type: 'text' },
  nextAction: { col: 'Next action',             type: 'text' },
  appliedOn:  { col: 'Applied date',            type: 'date' },
  followUp:   { col: 'Follow-up date',          type: 'date' },
};
// Shown in JobQuest, changed only in Notion. Notes is here because Notion keeps
// bold text and links in it, and saving it from a plain box would flatten them.
const READ_ONLY = {
  notes:    { col: 'Notes',           type: 'text' },
  added:    { col: 'Date added',      type: 'text' },
  fit:      { col: 'Fit assessment',  type: 'text' },
  why:      { col: 'Why Ryan fits',   type: 'text' },
  gap:      { col: 'Gap / condition', type: 'text' },
  link:     { col: 'Link check',      type: 'text' },
  tab:      { col: 'Tab',             type: 'select' },
  order:    { col: 'Review order',    type: 'number' },
  source:   { col: 'Source',          type: 'multi' },
};
const STATUSES = ['New', 'Reviewing', 'To review', 'Unreported', 'Applied', 'Interview', 'Offer', 'Passed', 'Closed'];
const SOURCES = ['JobQuest', 'Added by Ryan'];

export async function onRequest({ request, env }) {
  if (!['GET', 'POST', 'PATCH'].includes(request.method)) {
    return json({ error: 'method', message: 'Not supported.' }, 405);
  }
  const key = String(env.JOBQUEST_ACCESS_KEY || '').trim();
  const token = String(env.NOTION_TOKEN || '').trim();
  const source = idOf(env.NOTION_ROLES_SOURCE);
  if (key.length < MIN_KEY || !token || !source) {
    return json({ error: 'not_set_up', message: 'The Notion connection is not set up on this site yet.' }, 503);
  }
  if (!(await sameText(request.headers.get('x-jobquest-key') || '', key))) {
    return json({ error: 'locked', message: 'That access key does not match the one saved in Cloudflare.' }, 401);
  }

  try {
    if (request.method === 'GET') return await list(token, source);
    const body = await readBody(request);
    return request.method === 'POST' ? await add(token, source, body) : await change(token, source, body);
  } catch (e) {
    if (e instanceof Refusal) return json({ error: e.code, message: e.message, ...e.extra }, e.status);
    return json({ error: 'failed', message: 'Something went wrong talking to Notion. Nothing was confirmed as saved.' }, 502);
  }
}

// ── the three jobs ───────────────────────────────────────────────────────────

async function list(token, source) {
  const roles = [];
  let cursor;
  for (let i = 0; i < MAX_PAGES; i += 1) {
    const page = await notion(token, 'POST', `/data_sources/${source}/query`,
      { page_size: 100, ...(cursor ? { start_cursor: cursor } : {}) });
    (page.results || []).forEach((p) => { if (p.object === 'page' && p.properties) roles.push(toRole(p)); });
    if (!page.has_more) return json({ roles, complete: true, readAt: new Date().toISOString() });
    cursor = page.next_cursor;
  }
  // Say so rather than letting a cut-off list pass for the whole one.
  return json({ roles, complete: false, readAt: new Date().toISOString() });
}

async function add(token, source, body) {
  const set = clean(body);
  if (!set.role || !set.company) throw new Refusal(400, 'invalid', 'A role needs a title and a company.');
  if (!set.status) set.status = 'Reviewing';

  const twin = await findTwin(token, source, set);
  if (twin) throw new Refusal(409, 'duplicate', 'That role is already in Notion.', { role: twin });

  const properties = toProperties(set);
  properties.Source = { multi_select: [{ name: SOURCES.includes(body.source) ? body.source : 'JobQuest' }] };
  properties['Date added'] = text(isDate(body.today) ? body.today : new Date().toISOString().slice(0, 10));
  const page = await notion(token, 'POST', '/pages', {
    parent: { type: 'data_source_id', data_source_id: source }, properties,
  });
  return json({ role: toRole(page) }, 201);
}

async function change(token, source, body) {
  const id = idOf(body.id);
  if (!id) throw new Refusal(400, 'invalid', 'No role was named.');
  const set = clean(body.set || {});
  const keys = Object.keys(set);
  if (!keys.length) throw new Refusal(400, 'invalid', 'There was nothing to change.');
  if ('role' in set && !set.role) throw new Refusal(400, 'invalid', 'A role needs a title.');

  const page = await notion(token, 'GET', `/pages/${id}`);
  if (idOf(page.parent && page.parent.data_source_id) !== source) {
    throw new Refusal(404, 'not_found', 'That role is not in the tracker.');
  }
  if (page.in_trash) throw new Refusal(404, 'not_found', 'That role was deleted in Notion.');

  const now = toRole(page);
  const was = body.was && typeof body.was === 'object' ? body.was : {};
  // `was` is required for every field being changed, so an old tab cannot
  // overwrite something edited in Notion since.
  const moved = keys.filter((k) => norm(was[k]) !== norm(now[k]) && norm(set[k]) !== norm(now[k]));
  if (moved.length) {
    throw new Refusal(409, 'changed', 'This role changed in Notion since JobQuest last read it, so nothing was saved.', { role: now });
  }
  const todo = Object.fromEntries(keys.filter((k) => norm(set[k]) !== norm(now[k])).map((k) => [k, set[k]]));
  if (!Object.keys(todo).length) return json({ role: now });

  const saved = await notion(token, 'PATCH', `/pages/${id}`, { properties: toProperties(todo) });
  return json({ role: saved.properties ? toRole(saved) : { ...now, ...todo } });
}

// Same posting link, or same company and title. Checked before every add, so
// pressing a button twice or on two devices cannot make two rows.
async function findTwin(token, source, set) {
  const or = [{ and: [
    { property: FIELDS.company.col, rich_text: { equals: set.company } },
    { property: FIELDS.role.col, title: { equals: set.role } },
  ] }];
  if (set.url) or.push({ property: FIELDS.url.col, url: { equals: set.url } });
  const r = await notion(token, 'POST', `/data_sources/${source}/query`, { page_size: 1, filter: { or } });
  const hit = (r.results || [])[0];
  return hit ? toRole(hit) : null;
}

// ── Notion's shapes ──────────────────────────────────────────────────────────

const plain = (rt) => (rt || []).map((t) => t.plain_text ?? t.text?.content ?? '').join('');

function readProp(p, type) {
  if (!p) return type === 'multi' ? [] : type === 'number' ? null : '';
  if (type === 'title')  return plain(p.title);
  if (type === 'text')   return plain(p.rich_text);
  if (type === 'select') return p.select?.name || '';
  if (type === 'multi')  return (p.multi_select || []).map((o) => o.name);
  if (type === 'date')   return String(p.date?.start || '').slice(0, 10);
  if (type === 'number') return typeof p.number === 'number' ? p.number : null;
  return p.url || '';
}

function toRole(page) {
  const props = page.properties || {};
  const out = { id: page.id, page: page.url || '', createdAt: page.created_time || '', editedAt: page.last_edited_time || '' };
  for (const [k, f] of Object.entries({ ...FIELDS, ...READ_ONLY })) out[k] = readProp(props[f.col], f.type);
  // The screening column is named after whoever set the rules, so match its
  // ending instead of writing a person's name into a public repo.
  const check = Object.keys(props).find((n) => /filter check$/i.test(n));
  out.checks = check ? readProp(props[check], 'multi') : [];
  return out;
}

// Notion caps one text run at 2000 characters.
function text(v) {
  const runs = [];
  for (let i = 0; i < v.length; i += 1900) runs.push({ type: 'text', text: { content: v.slice(i, i + 1900) } });
  return { rich_text: runs };
}

function toProperties(set) {
  const out = {};
  for (const [k, v] of Object.entries(set)) {
    const { col, type } = FIELDS[k];
    if (type === 'title')       out[col] = { title: text(v).rich_text };
    else if (type === 'text')   out[col] = text(v);
    else if (type === 'select') out[col] = { select: { name: v } };
    else if (type === 'date')   out[col] = { date: v ? { start: v } : null };
    else                        out[col] = { url: v || null };
  }
  return out;
}

// Keeps known fields only, and refuses a bad value rather than guessing at it.
function clean(raw) {
  const out = {};
  for (const [k, f] of Object.entries(FIELDS)) {
    if (!(k in raw) || raw[k] === undefined || raw[k] === null) continue;
    const v = String(raw[k]).trim();
    if (f.type === 'select' && !STATUSES.includes(v)) throw new Refusal(400, 'invalid', 'That status is not one of the tracker\u2019s.');
    if (f.type === 'date' && v && !isDate(v)) throw new Refusal(400, 'invalid', 'Dates need to look like 2027-01-31.');
    if (f.type === 'url' && v && !isLink(v)) throw new Refusal(400, 'invalid', 'The link needs to start with https://');
    if (v.length > 2000) throw new Refusal(400, 'invalid', 'That text is too long.');
    out[k] = v;
  }
  return out;
}

// ── plumbing ─────────────────────────────────────────────────────────────────

class Refusal extends Error {
  constructor(status, code, message, extra = {}) { super(message); this.status = status; this.code = code; this.extra = extra; }
}

async function notion(token, method, path, body, again = true) {
  const r = await fetch(NOTION + path, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Notion-Version': NOTION_VERSION, 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (r.ok) return r.json();
  // 429 means Notion did not run it, so one retry cannot write twice.
  if (r.status === 429 && again) {
    await new Promise((ok) => setTimeout(ok, Math.min(Number(r.headers.get('retry-after')) || 1, 5) * 1000));
    return notion(token, method, path, body, false);
  }
  if (r.status === 401) throw new Refusal(502, 'notion_token', 'Notion did not accept the token saved in Cloudflare.');
  if (r.status === 403) throw new Refusal(502, 'notion_access', 'The Notion connection needs permission to read, update and insert content.');
  if (r.status === 404) throw new Refusal(502, 'notion_access', 'The Notion connection cannot see the tracker. Add it to the tracker page in Notion.');
  if (r.status === 400) throw new Refusal(502, 'notion_columns', 'Notion refused that. A column in the Roles table may have been renamed.');
  if (r.status === 429) throw new Refusal(503, 'busy', 'Notion is busy. Try again in a minute.');
  throw new Refusal(502, 'failed', 'Notion had a problem. Try again shortly.');
}

async function readBody(request) {
  const raw = await request.text();
  if (raw.length > MAX_BODY) throw new Refusal(413, 'invalid', 'That is too much text to save at once.');
  let body;
  try { body = JSON.parse(raw); } catch { body = null; }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Refusal(400, 'invalid', 'The request could not be read.');
  return body;
}

// Compares digests so the time taken says nothing about how much matched.
async function sameText(a, b) {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([a, b].map((s) => crypto.subtle.digest('SHA-256', enc.encode(s))));
  const p = new Uint8Array(x), q = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < p.length; i += 1) diff |= p[i] ^ q[i];
  return diff === 0;
}

// Accepts an ID with or without dashes, or "collection://<id>" as Notion shows it.
function idOf(v) {
  const m = /([0-9a-f]{32})$/i.exec(String(v || '').trim().replace(/-/g, ''));
  return m ? m[1].toLowerCase().replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5') : '';
}
const norm = (v) => String(v ?? '').trim();
const isLink = (v) => { try { return /^https?:$/.test(new URL(v).protocol); } catch { return false; } };
function isDate(v) {
  const s = String(v || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}
