/**
 * Tab Vault
 * Created by Deepak Katiyar
 */

const $ = (s) => document.querySelector(s);
let links = {};
let openMap = new Map();
const state = { filter: 'all', q: '' };

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function faviconUrl(pageUrl) {
  const u = new URL(chrome.runtime.getURL('/_favicon/'));
  u.searchParams.set('pageUrl', pageUrl);
  u.searchParams.set('size', '32');
  return u.toString();
}

function domainOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; }
}

function ago(ts) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return m + ' min ago';
  const h = Math.floor(m / 60);
  if (h < 24) return h + ' hr ago';
  const d = Math.floor(h / 24);
  if (d < 30) return d + ' day' + (d > 1 ? 's' : '') + ' ago';
  return new Date(ts).toLocaleDateString();
}

function dayLabel(ts) {
  const d = new Date(ts); d.setHours(0, 0, 0, 0);
  const t = new Date(); t.setHours(0, 0, 0, 0);
  const diff = Math.round((t - d) / 86400000);
  if (diff <= 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

async function load() {
  const data = await chrome.storage.local.get(['links', 'settings']);
  links = data.links || {};
  $('#auto').checked = !(data.settings && data.settings.paused);
  await refreshOpen();
}

async function refreshOpen() {
  const tabs = await chrome.tabs.query({});
  openMap = new Map();
  tabs.forEach((t) => { if (t.url) openMap.set(t.url, t); });
  render();
}

function render() {
  const all = Object.values(links);
  const q = state.q.trim().toLowerCase();
  let items = all.filter((i) => {
    const isOpen = openMap.has(i.url);
    if (state.filter === 'open' && !isOpen) return false;
    if (state.filter === 'closed' && isOpen) return false;
    if (state.filter === 'starred' && !i.starred) return false;
    if (q && !(i.title.toLowerCase().includes(q) || i.url.toLowerCase().includes(q))) return false;
    return true;
  });
  items.sort((a, b) => b.lastSeen - a.lastSeen);

  $('#count').textContent = all.length + ' saved';
  const list = $('#list');
  list.textContent = '';

  if (!items.length) {
    const empty = el('div', 'empty');
    empty.textContent = all.length
      ? 'No links match this view.'
      : 'Nothing saved yet. Browse normally — pages you keep open for a few seconds are saved here automatically.';
    list.appendChild(empty);
    return;
  }

  let lastDay = '';
  for (const item of items) {
    const label = dayLabel(item.lastSeen);
    if (label !== lastDay) {
      list.appendChild(el('div', 'day', label));
      lastDay = label;
    }
    list.appendChild(itemEl(item));
  }
}

function itemEl(i) {
  const isOpen = openMap.has(i.url);
  const row = el('div', 'item');
  row.title = i.url;

  const img = el('img', 'fav');
  img.src = faviconUrl(i.url);
  img.alt = '';

  const body = el('div', 'body');
  body.appendChild(el('div', 't', i.title));
  const meta = el('div', 'm');
  if (isOpen) meta.appendChild(el('span', 'dot'));
  meta.appendChild(document.createTextNode(domainOf(i.url) + ' · ' + ago(i.lastSeen)));
  body.appendChild(meta);

  const acts = el('div', 'acts');
  const star = el('button', i.starred ? 'on' : '', i.starred ? '★' : '☆');
  star.title = 'Star';
  star.addEventListener('click', (e) => { e.stopPropagation(); toggleStar(i.url); });
  const copy = el('button', '', '⧉');
  copy.title = 'Copy link';
  copy.addEventListener('click', async (e) => {
    e.stopPropagation();
    await navigator.clipboard.writeText(i.url);
    copy.textContent = '✓';
    setTimeout(() => (copy.textContent = '⧉'), 900);
  });
  const del = el('button', '', '✕');
  del.title = 'Delete';
  del.addEventListener('click', (e) => { e.stopPropagation(); removeLink(i.url); });
  acts.append(star, copy, del);

  row.append(img, body, acts);
  row.addEventListener('click', () => openLink(i.url));
  return row;
}

function openLink(url) {
  const existing = openMap.get(url);
  if (existing) {
    chrome.tabs.update(existing.id, { active: true });
    chrome.windows.update(existing.windowId, { focused: true });
  } else {
    chrome.tabs.create({ url });
  }
}

async function mutate(fn) {
  const { links: current = {} } = await chrome.storage.local.get('links');
  fn(current);
  await chrome.storage.local.set({ links: current });
}
const toggleStar = (url) => mutate((l) => { if (l[url]) l[url].starred = !l[url].starred; });
const removeLink = (url) => mutate((l) => { delete l[url]; });

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function stamp() { return new Date().toISOString().slice(0, 10); }

$('#exportJson').addEventListener('click', () =>
  download(`tab-vault-${stamp()}.json`, JSON.stringify(Object.values(links), null, 2), 'application/json')
);
$('#exportTxt').addEventListener('click', () => {
  const text = Object.values(links)
    .sort((a, b) => b.lastSeen - a.lastSeen)
    .map((i) => `${i.title}\n${i.url}\n`)
    .join('\n');
  download(`tab-vault-${stamp()}.txt`, text, 'text/plain');
});

$('#import').addEventListener('click', () => $('#file').click());
$('#file').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const arr = Array.isArray(data) ? data : Object.values(data);
    await mutate((l) => {
      for (const i of arr) {
        if (!i || typeof i.url !== 'string' || !/^https?:\/\//i.test(i.url)) continue;
        const ex = l[i.url];
        l[i.url] = {
          url: i.url,
          title: String(i.title || ex?.title || i.url),
          savedAt: Math.min(i.savedAt || Date.now(), ex?.savedAt || Infinity),
          lastSeen: Math.max(i.lastSeen || 0, ex?.lastSeen || 0) || Date.now(),
          starred: !!(i.starred || ex?.starred)
        };
      }
    });
  } catch (err) {
    alert('Could not import that file. Use a JSON file exported from Tab Vault.');
  }
  e.target.value = '';
});

$('#clear').addEventListener('click', async () => {
  if (confirm('Delete ALL saved links? This cannot be undone.')) {
    await chrome.storage.local.set({ links: {} });
  }
});

$('#auto').addEventListener('change', async (e) => {
  await chrome.storage.local.set({ settings: { paused: !e.target.checked } });
});

$('#search').addEventListener('input', (e) => { state.q = e.target.value; render(); });
document.querySelectorAll('.filters button').forEach((b) =>
  b.addEventListener('click', () => {
    state.filter = b.dataset.filter;
    document.querySelectorAll('.filters button').forEach((x) => x.classList.toggle('active', x === b));
    render();
  })
);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes.links) links = changes.links.newValue || {};
  if (changes.settings) $('#auto').checked = !(changes.settings.newValue && changes.settings.newValue.paused);
  render();
});

let t;
const softRefresh = () => { clearTimeout(t); t = setTimeout(refreshOpen, 400); };
chrome.tabs.onCreated.addListener(softRefresh);
chrome.tabs.onRemoved.addListener(softRefresh);
chrome.tabs.onUpdated.addListener((id, info) => { if (info.url || info.status === 'complete') softRefresh(); });

load();
setInterval(render, 60000); // keep "x min ago" fresh
