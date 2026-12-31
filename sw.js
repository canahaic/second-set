// Lets Second Set be installed and played offline. This file does not need changing for new releases:
// the page always comes from the network when there is one, and scripts are kept by their version address.
const STORE = 'second-set', HOME = new URL('./', self.location).href;

const keep = async (key, res) => { if (res.ok) await (await caches.open(STORE)).put(key, res.clone()); return res; };

// Save the page and every script it names, then drop scripts from older releases
async function saveAll() {
  const c = await caches.open(STORE), page = await fetch(HOME, { cache: 'reload' });
  if (!page.ok) throw new Error('page ' + page.status);
  const html = await page.clone().text(), files = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => new URL(m[1], HOME).href), build = html.match(/const BUILD='([\w-]+)'/);
  if (build) files.push(HOME + 'wand.html?v=' + build[1]); // Wand Repair Shop, a page of its own
  for (const f of [...files, ...['manifest.json', 'icon-192.png', 'icon-512.png'].map(f => new URL(f, HOME).href)]) if (!f.includes('?v=') || !(await c.match(f))) await c.add(f);
  await c.put(HOME, page);
  for (const r of await c.keys()) if (r.url.startsWith(HOME) && r.url.includes('?v=') && !files.includes(r.url)) await c.delete(r);
}

self.addEventListener('install', e => e.waitUntil(saveAll().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { if (e.data === 'save') e.waitUntil(saveAll().catch(() => {})); });

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  const font = /(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (u.href.startsWith(HOME + 'spellwright/')) return; // that game looks after its own files
  if (!font && !u.href.startsWith(HOME)) return; // live word lookups go straight to the network
  if (font || u.search.startsWith('?v=') && /(\.js|\/wand\.html)$/.test(u.pathname)) { u.hash = ''; e.respondWith(caches.match(u.href).then(hit => hit || fetch(u.href).then(r => keep(u.href, r)))); return; }
  const page = e.request.mode === 'navigate' || u.pathname === new URL(HOME).pathname || u.pathname.endsWith('/index.html');
  e.respondWith(fetch(e.request).then(r => page ? r : keep(u.href, r)).catch(async () => await caches.match(page ? HOME : u.href) || Response.error()));
});
