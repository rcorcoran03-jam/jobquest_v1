// Cloudflare Pages Function — reads a Notion roles table for JobQuest.
//
//   GET /api/notion            → { ok, roles: [...] }   every row in the table
//   GET /api/notion?page=<id>  → { ok, text }           one role's page body (the JD)
//
// Read only: nothing here ever writes to Notion.
//
// OPTIONAL. Set three variables in your Cloudflare Pages project
// (Settings → Variables and Secrets), then redeploy:
//   NOTION_TOKEN      the API token of an internal Notion connection (read only is enough)
//   NOTION_ROLES_ID   the table's link, database ID or data source ID
//   JQ_ACCESS_CODE    a long passphrase you make up (16+ characters)
//
// The site is public, so the access code is what keeps your tracker private.
// JobQuest sends it in a header, and without a match nothing is read. The
// Notion token itself never reaches the browser.

const NOTION = 'https://api.notion.com/v1';
const NOTION_VERSION = '2025-09-03';
const MIN_CODE = 16;
const MAX_PAGES = 20;        // 100 rows each
const MAX_BLOCK_CALLS = 15;  // per page body
const MAX_TEXT = 40000;

export async function onRequest({ request, env }) {
  if (request.method !== 'GET') return fail(405, 'method', 'Use GET.');

  const missing = ['NOTION_TOKEN', 'NOTION_ROLES_ID', 'JQ_ACCESS_CODE'].filter(k => !String(env[k] || '').trim());
  if (missing.length) return fail(501, 'not_configured', `Not set up yet. Add ${missing.join(', ')} in Cloudflare, then redeploy.`);
  const code = String(env.JQ_ACCESS_CODE).trim();
  if (code.length < MIN_CODE) return fail(501, 'weak_code', `JQ_ACCESS_CODE needs at least ${MIN_CODE} characters. Change it in Cloudflare, then redeploy.`);
  if (!(await sameSecret(request.headers.get('x-jobquest-code') || '', code))) {
    return fail(401, 'bad_code', 'That access code does not match the one in Cloudflare.');
  }

  const token = String(env.NOTION_TOKEN).trim();
  try {
    const source = await dataSourceId(token, env.NOTION_ROLES_ID);
    const page = new URL(request.url).searchParams.get('page');
    if (page !== null) {
      const id = notionId(page);
      if (!id) return fail(400, 'bad_page', 'That is not a Notion page ID.');
      return json({ ok: true, text: await pageText(token, id) }, 200);
    }
    return json({ ok: true, ...(await readRoles(token, source)) }, 200);
  } catch (e) {
    if (e instanceof NotionError) return fail(e.status === 429 ? 429 : 502, e.code, e.message);
    return fail(502, 'upstream', 'Could not reach Notion. Try again in a minute.');
  }
}

// ── Notion ───────────────────────────────────────────────────────────────────

class NotionError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}

async function notion(token, path, body) {
  const resp = await fetch(NOTION + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Notion-Version': NOTION_VERSION,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (resp.ok) return resp.json();
  const s = resp.status;
  throw new NotionError(s, `notion_${s}`,
    s === 401 ? 'Notion did not accept NOTION_TOKEN. Copy it again from the connection and redeploy.'
    : s === 403 ? 'The Notion connection is missing the "Read content" capability.'
    : s === 404 ? 'Notion cannot find the table. Share it with the connection, and check NOTION_ROLES_ID.'
    : s === 429 ? 'Notion is rate limiting. Wait a minute and refresh.'
    : `Notion answered with an error (${s}).`);
}

// Accepts a pasted link, a database ID or a data source ID.
async function dataSourceId(token, raw) {
  const id = notionId(raw);
  if (!id) throw new NotionError(400, 'bad_id', 'NOTION_ROLES_ID does not contain a Notion ID.');
  try {
    await notion(token, `/data_sources/${id}`);
    return id;
  } catch (e) {
    if (!(e instanceof NotionError) || (e.status !== 404 && e.status !== 400)) throw e;
  }
  const db = await notion(token, `/databases/${id}`);
  const first = (db.data_sources || [])[0];
  if (!first) throw new NotionError(404, 'no_source', 'That Notion database has no table in it.');
  return first.id;
}

async function readRoles(token, source) {
  const roles = [];
  let cursor, truncated = false;
  for (let i = 0; i < MAX_PAGES; i++) {
    const d = await notion(token, `/data_sources/${source}/query`, {
      page_size: 100, ...(cursor ? { start_cursor: cursor } : {}),
    });
    for (const row of d.results || []) if (row.properties) roles.push(toRole(row));
    cursor = d.has_more ? d.next_cursor : null;
    if (!cursor) break;
    truncated = i === MAX_PAGES - 1;
  }
  return { roles, truncated };
}

function toRole(row) {
  const props = {};
  let title = '';
  for (const [name, p] of Object.entries(row.properties)) {
    props[name.trim().toLowerCase()] = plain(p);
    if (p.type === 'title') title = plain(p);
  }
  const pick = (...names) => { for (const n of names) if (props[n]) return props[n]; return ''; };
  return {
    id: row.id,
    pageUrl: row.url || '',
    createdAt: row.created_time || '',
    role: pick('role', 'role title', 'job title') || title,
    company: pick('company', 'employer'),
    status: pick('application status', 'status', 'stage'),
    appliedDate: pick('applied date', 'date applied'),
    followUp: pick('follow-up date', 'follow up date'),
    dateAdded: pick('date added'),
    url: pick('posting url', 'job link', 'job url', 'url'),
    location: pick('location / restrictions', 'location'),
    salary: pick('reported compensation', 'compensation', 'salary'),
    linkCheck: pick('link check'),
    why: props[Object.keys(props).find(k => /^why .*\bfits?$/.test(k))] || '',
    gap: pick('gap / condition', 'gaps'),
    assessment: pick('fit assessment', 'fit'),
    nextAction: pick('next action', 'next step'),
    notes: pick('notes'),
    contact: pick('contact'),
    order: pick('review order'),
    source: pick('source'),
  };
}

// Any property → plain text.
function plain(p) {
  const v = p && p[p.type];
  if (v === null || v === undefined) return '';
  switch (p.type) {
    case 'title':
    case 'rich_text':    return rich(v).trim();
    case 'select':
    case 'status':       return v.name || '';
    case 'multi_select': return v.map(o => o.name).join(', ');
    case 'date':         return String(v.start || '').slice(0, 10);
    case 'number':       return String(v);
    case 'url':
    case 'email':
    case 'phone_number':
    case 'created_time': return String(v);
    default:             return '';
  }
}

const rich = list => (list || []).map(t => t.plain_text || '').join('');

// A page's blocks as readable text, including anything nested in toggles.
async function pageText(token, id) {
  const lines = [];
  let calls = 0, size = 0;
  const walk = async (blockId, depth) => {
    let cursor;
    do {
      if (calls++ >= MAX_BLOCK_CALLS || size > MAX_TEXT) return;
      const d = await notion(token, `/blocks/${blockId}/children?page_size=100${cursor ? `&start_cursor=${encodeURIComponent(cursor)}` : ''}`);
      for (const b of d.results || []) {
        const body = b[b.type] || {};
        const text = b.type === 'table_row' ? (body.cells || []).map(rich).join(' | ') : rich(body.rich_text);
        if (text.trim()) {
          const line = b.type.startsWith('heading') ? `\n${text}`
            : /list_item$|^to_do$/.test(b.type) ? `${'  '.repeat(depth)}- ${text}` : text;
          lines.push(line);
          size += line.length;
        }
        if (b.has_children && depth < 3 && b.type !== 'child_page' && b.type !== 'child_database') await walk(b.id, depth + 1);
      }
      cursor = d.has_more ? d.next_cursor : null;
    } while (cursor);
  };
  await walk(id, 0);
  return lines.join('\n').trim().slice(0, MAX_TEXT);
}

// The first 32-hex ID in a link or a dashed/undashed ID. A view link carries
// the database ID in its path and the view ID in ?v=, so the query is dropped.
function notionId(raw) {
  const s = String(raw || '').trim().replace(/^collection:\/\//, '').split(/[?#]/)[0].replace(/-/g, '');
  const m = s.match(/[0-9a-f]{32}$/i);
  return m ? m[0].toLowerCase() : '';
}

// ── Helpers ──────────────────────────────────────────────────────────────────

// Compares digests, so timing says nothing about how much of a guess was right.
async function sameSecret(a, b) {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([a, b].map(async s => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)))));
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

const fail = (status, code, message) => json({ ok: false, error: { code, message } }, status);

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json', 'cache-control': 'no-store' },
  });
}
