'use strict';

const API = 'https://api.botsarchive.com/';
const TIMEOUT_MS = 120000;
const CACHE_MS = 5 * 60000;
const CATEGORIES = ['music', 'media', 'file', 'utility', 'games', 'entertainment', 'info', 'manager', 'notifications', 'poll', 'stats', 'Telegram'];

// Add an entry here to get another endpoint in the explorer's preset list.
const PRESETS = [
  ['Weekly best', 'getBestBotsWeekly.php?limit=10'],
  ['All-time best', 'getBestBots.php?limit=10'],
  ['Search', 'search.php?q=vote'],
  ['Category', 'getCategory.php?category=games'],
  ['Single bot', 'getBot.php?username=vote'],
  ['Developer', 'getDev.php?dev_id=253'],
  ['Bot ID', 'getBotID.php?username=@vote'],
  ['User vote', 'getUserVote.php?bot_id=1&user_id=141691961'],
];

const $ = (id) => document.getElementById(id);

// All API text goes in through text nodes, never innerHTML.
function el(tag, attrs = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...kids.flat(Infinity).filter((k) => k !== null && k !== undefined && k !== false));
  return node;
}

/* ---------- data helpers ---------- */

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isBot = (v) => isObj(v) && typeof v.username === 'string' && 'name' in v;
const num = (v) => Number(v) || 0;
const fmt = (v) => num(v).toLocaleString('en-US');
const handle = (u) => String(u || '').replace(/^@/, '');
const list = (v) => (Array.isArray(v) ? v : v ? [v] : []).map(String);
const words = (v) => String(v || '').split(/\s+/).filter(Boolean);

function safeUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
  } catch { return null; }
}

/* ---------- fetching ---------- */

const cache = new Map();

async function load(url, signal) {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit;
  const res = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]) });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = undefined; }
  const out = { at: Date.now(), status: res.status, ok: res.ok, text, json };
  if (res.ok && json !== undefined && json.ok !== 0) cache.set(url, out);
  return out;
}

/* ---------- bot rendering ---------- */

function avatar(bot, big) {
  const letters = (bot.name || bot.username || '?').replace(/[^\p{L}\p{N} _]/gu, '').trim()
    .split(/[\s_]+/).slice(0, 2).map((w) => [...w][0] || '').join('').toUpperCase() || '?';
  const box = el('div', { class: `avatar tone${num(bot.id) % 5}${big ? ' big' : ''}`, 'aria-hidden': 'true' }, letters);
  if (bot.photo === true && /^\d+$/.test(bot.id)) {
    const img = el('img', { src: `https://www.botsarchive.com/img/${bot.id}.jpg`, alt: '', loading: 'lazy' });
    img.addEventListener('error', () => img.remove());
    box.append(img);
  }
  return box;
}

function rating(bot) {
  if (bot.vote === undefined) return null;
  return el('span', { class: 'rating', title: `${bot.vote} out of 5` },
    el('b', {}, `★ ${num(bot.vote).toFixed(1)}`),
    bot.votes !== undefined ? ` (${fmt(bot.votes)} votes)` : '');
}

const categoryLinks = (bot) => list(bot.category).map((c) =>
  el('a', { class: 'chip cat', href: `#/category/${encodeURIComponent(c)}` }, c));

const flags = (bot) => [
  num(bot.inline) ? el('span', { class: 'flag' }, 'Inline') : null,
  num(bot.groups) ? el('span', { class: 'flag' }, 'Groups') : null,
  num(bot.offline) ? el('span', { class: 'flag bad' }, 'Offline') : null,
  bot.warn ? el('span', { class: 'flag bad', title: String(bot.warn).trim() }, 'Warning') : null,
];

function botCard(bot, rank) {
  return el('article', { class: 'card' },
    rank ? el('span', { class: 'rank' }, String(rank)) : null,
    avatar(bot),
    el('div', { class: 'card-main' },
      el('h2', {}, el('button', { type: 'button', class: 'open', onclick: () => openBot(bot) }, bot.name || bot.username)),
      el('p', { class: 'handle' }, `@${handle(bot.username)}`),
      el('p', { class: 'desc' }, bot.description || 'No description.'),
      el('div', { class: 'row' }, categoryLinks(bot), flags(bot)),
      el('div', { class: 'row stats' }, rating(bot), bot.stars !== undefined ? el('span', {}, `${fmt(bot.stars)} stars`) : null)));
}

function botDetail(bot) {
  const user = handle(bot.username);
  const review = safeUrl(bot.msg);
  return el('div', { class: 'detail' },
    el('div', { class: 'detail-head' }, avatar(bot, true),
      el('div', {}, el('h2', {}, bot.name || user), el('p', { class: 'handle' }, `@${user}`), rating(bot))),
    bot.warn ? el('p', { class: 'notice bad' }, String(bot.warn).trim()) : null,
    el('p', { class: 'full-desc' }, bot.description || 'No description.'),
    el('div', { class: 'row' },
      /^\w+$/.test(user) ? el('a', { class: 'btn', href: `https://t.me/${user}`, target: '_blank', rel: 'noopener noreferrer' }, 'Open in Telegram') : null,
      review ? el('a', { class: 'btn alt', href: review, target: '_blank', rel: 'noopener noreferrer' }, 'BotsArchive post') : null,
      num(bot.developer_id) ? el('a', { class: 'btn alt', href: `#/dev/${num(bot.developer_id)}` }, 'Developer') : null),
    el('dl', {},
      [['ID', bot.id], ['Stars', bot.stars !== undefined ? fmt(bot.stars) : null],
        ['Category', list(bot.category).length ? el('div', { class: 'row' }, categoryLinks(bot)) : null],
        ['Works in', [num(bot.inline) && 'Inline', num(bot.groups) && 'Groups'].filter(Boolean).join(', ')],
        ['Languages', words(bot.languages).join(', ')],
        ['Tags', words(bot.tags).length ? el('div', { class: 'row' }, words(bot.tags).map((t) =>
          el('a', { class: 'chip', href: `#/search/${encodeURIComponent(t.replace(/^#/, ''))}` }, t))) : null]]
        .filter(([, v]) => v !== null && v !== undefined && v !== '')
        .map(([k, v]) => [el('dt', {}, k), el('dd', {}, v instanceof Node ? v : String(v))])));
}

function openBot(bot) {
  $('modal-body').replaceChildren(botDetail(bot));
  if (!$('modal').open) $('modal').showModal();
}

/* ---------- generic rendering for any JSON ---------- */

function value(v) {
  if (v === null || v === undefined || v === '') return el('span', { class: 'muted' }, 'empty');
  if (isBot(v)) return botCard(v);
  if (Array.isArray(v)) {
    if (!v.length) return el('span', { class: 'muted' }, 'empty list');
    if (v.every(isBot)) return el('div', { class: 'grid' }, v.map((b) => botCard(b)));
    if (v.every(isObj)) return table(v);
    return el('ul', {}, v.map((x) => el('li', {}, value(x))));
  }
  if (isObj(v)) return el('dl', {}, Object.entries(v).map(([k, x]) => [el('dt', {}, k), el('dd', {}, value(x))]));
  const url = typeof v === 'string' && /^https?:\/\//.test(v) && safeUrl(v);
  return url ? el('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, v) : el('span', {}, String(v));
}

function table(rows) {
  const cols = [...new Set(rows.flatMap(Object.keys))];
  return el('div', { class: 'scroll' }, el('table', {},
    el('thead', {}, el('tr', {}, cols.map((c) => el('th', {}, c)))),
    el('tbody', {}, rows.map((r) => el('tr', {}, cols.map((c) => el('td', {}, value(r[c]))))))));
}

/* ---------- result view ---------- */

let bots = [];
let ranked = false;

function drawBots() {
  const q = $('filter').value.trim().toLowerCase();
  const key = $('sort').value;
  const shown = bots
    .map((bot, i) => ({ bot, rank: ranked ? i + 1 : null }))
    .filter(({ bot }) => !q || [bot.name, bot.username, bot.description, bot.tags, list(bot.category).join(' '), bot.languages]
      .join(' ').toLowerCase().includes(q));
  if (key) {
    shown.sort((a, b) => (key === 'name'
      ? String(a.bot.name).localeCompare(String(b.bot.name))
      : num(b.bot[key]) - num(a.bot[key])));
  }
  $('content').replaceChildren(shown.length
    ? el('div', { class: 'grid' }, shown.map(({ bot, rank }) => botCard(bot, rank)))
    : el('p', { class: 'notice' }, 'Nothing matches that filter.'));
}

function showBots(items, isRanked) {
  bots = items;
  ranked = isRanked;
  $('toolbar').hidden = items.length < 2;
  drawBots();
}

function render(json, opts) {
  const enveloped = isObj(json) && 'ok' in json;
  if (enveloped && !num(json.ok) && json.ok !== true) {
    $('content').replaceChildren(el('p', { class: 'notice bad' }, `The API said: ${json.message || 'request failed'}`));
    return '';
  }
  const data = enveloped && 'result' in json ? json.result : json;

  if (data === null || (Array.isArray(data) && !data.length)) {
    $('content').replaceChildren(el('p', { class: 'notice' }, 'No results.'));
    return '0 results';
  }
  if (Array.isArray(data) && data.every(isBot)) {
    showBots(data, opts.ranked);
    return `${data.length} bot${data.length === 1 ? '' : 's'}`;
  }
  if (isBot(data)) {
    $('content').replaceChildren(botDetail(data));
    return '1 bot';
  }
  if (isObj(data) && Array.isArray(data.bots) && data.bots.every(isBot)) {
    const { bots: owned, ...info } = data;
    showBots(owned, false);
    $('content').prepend(el('section', { class: 'panel' }, value(info)));
    return `${owned.length} bot${owned.length === 1 ? '' : 's'} by this developer`;
  }
  if (!isObj(data) && !Array.isArray(data)) {
    $('content').replaceChildren(el('p', { class: 'scalar' }, String(data)));
    return '1 value';
  }
  $('content').replaceChildren(el('section', { class: 'panel' }, value(data)));
  return Array.isArray(data) ? `${data.length} items` : '';
}

let current = null;

async function request(path, { title, ranked: isRanked = false } = {}) {
  current?.abort();
  const ctl = current = new AbortController();
  let url;
  try { url = new URL(path, API); } catch { url = null; }

  $('title').textContent = title || path;
  $('toolbar').hidden = true;
  $('raw').hidden = true;
  $('filter').value = '';
  $('sort').value = '';
  if (!url || !/^https?:$/.test(url.protocol)) {
    $('meta').textContent = '';
    $('content').replaceChildren(el('p', { class: 'notice bad' }, 'Enter an endpoint path or an http(s) URL.'));
    return;
  }

  const started = performance.now();
  const tick = () => {
    const s = Math.floor((performance.now() - started) / 1000);
    $('meta').textContent = s < 4 ? 'Loading…' : `Loading… ${s}s. This API can be slow.`;
  };
  tick();
  const timer = setInterval(tick, 1000);
  $('content').replaceChildren(el('div', { class: 'loading' },
    el('div', { class: 'bar' }),
    el('button', { type: 'button', class: 'quiet', onclick: () => ctl.abort('cancel') }, 'Cancel')));

  try {
    const res = await load(url.href, ctl.signal);
    if (ctl !== current) return;
    const took = ((performance.now() - started) / 1000).toFixed(1);
    let summary = '';
    if (res.json === undefined) {
      $('content').replaceChildren(
        el('p', { class: 'notice bad' }, `HTTP ${res.status}: the response is not JSON.`),
        el('pre', {}, res.text.slice(0, 5000)));
    } else {
      summary = render(res.json, { ranked: isRanked });
    }
    $('meta').textContent = [summary, `HTTP ${res.status}`, `${took}s`].filter(Boolean).join(' · ');
    $('raw').hidden = false;
    $('raw-link').href = $('raw-link').textContent = url.href;
    $('raw-body').textContent = res.json === undefined ? res.text : JSON.stringify(res.json, null, 2);
  } catch (err) {
    if (ctl !== current) return;
    const why = ctl.signal.aborted ? 'Request cancelled.'
      : err.name === 'TimeoutError' ? `No answer after ${TIMEOUT_MS / 1000} seconds.`
        : 'Could not reach that URL. It may be offline, or it does not allow browser (CORS) requests.';
    $('meta').textContent = '';
    $('content').replaceChildren(el('div', { class: 'notice bad' }, el('p', {}, why),
      el('button', { type: 'button', onclick: () => request(path, { title, ranked: isRanked }) }, 'Try again')));
  } finally {
    clearInterval(timer);
  }
}

/* ---------- routes ---------- */

function limitPicker(route, limit) {
  return el('label', { class: 'limit' }, 'Show ',
    el('select', { onchange: (e) => { location.hash = `#/${route}/${e.target.value}`; } },
      [10, 25, 50, 100].map((n) => el('option', { value: n, selected: n === limit }, String(n)))),
    ' bots');
}

function explorer(path) {
  const input = el('input', { type: 'text', value: path, spellcheck: 'false', 'aria-label': 'Endpoint path or full URL' });
  const go = (p) => {
    const next = `#/explorer/${encodeURIComponent(p)}`;
    if (location.hash === next) { cache.clear(); route(); } else location.hash = next;
  };
  return el('section', { class: 'panel' },
    el('form', { class: 'endpoint', onsubmit: (e) => { e.preventDefault(); go(input.value.trim()); } },
      el('span', {}, 'GET'), input, el('button', {}, 'Send')),
    el('p', { class: 'muted' }, `Paths are relative to ${API}. A full URL also works if that server allows browser requests.`),
    el('div', { class: 'row' }, PRESETS.map(([label, p]) =>
      el('button', { type: 'button', class: 'chip', onclick: () => go(p) }, label))));
}

function idle(title, message) {
  current?.abort();
  current = null;
  $('title').textContent = title;
  $('meta').textContent = '';
  $('toolbar').hidden = $('raw').hidden = true;
  $('content').replaceChildren(el('p', { class: 'muted' }, message));
}

function route() {
  const [, name = 'weekly', ...rest] = location.hash.split('/');
  let arg = '';
  try { arg = decodeURIComponent(rest.join('/')); } catch { arg = ''; }
  if ($('modal').open) $('modal').close();
  const tab = name === 'category' ? 'categories' : name;
  document.querySelectorAll('[data-tab]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.tab === tab));
  const controls = $('controls');
  controls.replaceChildren();
  const q = encodeURIComponent(arg);

  if (name === 'weekly' || name === 'best') {
    const limit = [10, 25, 50, 100].includes(Number(arg)) ? Number(arg) : 10;
    controls.append(limitPicker(name, limit));
    request(`${name === 'weekly' ? 'getBestBotsWeekly' : 'getBestBots'}.php?limit=${limit}`,
      { title: name === 'weekly' ? 'Best bots this week' : 'Best bots of all time', ranked: true });
  } else if (name === 'categories' || name === 'category') {
    controls.append(el('div', { class: 'row' }, CATEGORIES.map((c) =>
      el('a', { class: 'chip cat', href: `#/category/${c}`, 'aria-current': c === arg }, c))));
    if (arg) request(`getCategory.php?category=${q}`, { title: `Category: ${arg}` });
    else idle('Categories', 'Pick a category above.');
  } else if (name === 'search' && arg) {
    $('search-input').value = arg;
    request(`search.php?q=${q}`, { title: `Results for “${arg}”` });
  } else if (name === 'dev' && arg) {
    request(`getDev.php?dev_id=${q}`, { title: 'Developer' });
  } else if (name === 'explorer') {
    controls.append(explorer(arg || PRESETS[0][1]));
    if (arg) request(arg, { title: 'Response' });
    else idle('Response', 'Send a request or pick a preset.');
  } else {
    location.replace('#/weekly');
  }
}

$('search-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = $('search-input').value.trim();
  if (!q) return;
  const next = `#/search/${encodeURIComponent(q)}`;
  if (location.hash === next) route(); else location.hash = next;
});
$('filter').addEventListener('input', drawBots);
$('sort').addEventListener('change', drawBots);
$('modal-close').addEventListener('click', () => $('modal').close());
$('modal').addEventListener('click', (e) => { if (e.target === $('modal')) $('modal').close(); });
$('copy').addEventListener('click', async () => {
  await navigator.clipboard.writeText($('raw-body').textContent);
  $('copy').textContent = 'Copied';
  setTimeout(() => { $('copy').textContent = 'Copy JSON'; }, 1500);
});
window.addEventListener('hashchange', route);
route();
