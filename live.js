// Live library: fetches passages, sentences, quotes, word roots, pronunciations and themed groups as you play,
// keeps what it finds in this browser, and goes on adding to it.
// Where the page may not reach Wikipedia (offline, or on claude.ai), everything here quietly returns nothing
// and the games use their built-in material.
(function (root) {
  const SKIP = /\b(sex\w*|porn\w*|erotic\w*|nude|naked|prostitut\w*|rap(e|ed|ist)|murder\w*|massacre\w*|kill\w*|genocid\w*|holocaust|nazi\w*|hitler|tortur\w*|suicid\w*|execut(ed|ion|ions)|assassin\w*|behead\w*|lynch\w*|slave\w*|terroris\w*|bomb(ing|ings)|abus\w*|molest\w*|assault\w*|cocaine|heroin|drug\w*|racis\w*|death\w*|died|dead|corpse\w*|genital\w*|cancer|abortion\w*|fuck\w*|shit\w*|bitch\w*|incest\w*|cannibal\w*|serial killer|shooting|casualties|hanged)\b/i;
  const articles = [], sentences = [], names = [], state = { on: null, loaded: 0 };
  const marks = []; // sentences with a semicolon or colon
  let busy = false, retryAt = 0;

  // Drop bracketed asides, tidy spacing and quotes, and remove anything that could read as markup
  function clean(t) {
    t = t.split('\n').filter(l => l.trim()).join(' ').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/&/g, 'and').replace(/[<>]/g, '');
    for (let p = ''; p !== t;) { p = t; t = t.replace(/\s*\([^()]*\)/g, '').replace(/\s*\[[^\[\]]*\]/g, ''); }
    return t.replace(/\s+/g, ' ').replace(/ ([,.;:])/g, '$1').replace(/,\s*,/g, ',').trim();
  }
  function split(t) {
    const out = []; let cur = '';
    for (const part of t.replace(/([.!?]["']?) (?=["']?[A-Z])/g, '$1\u0001').split('\u0001')) {
      cur = cur ? cur + ' ' + part : part;
      if (/(\b(Mr|Mrs|Ms|Dr|St|No|vs|Jr|Sr|Mt|Lt|Col|Gen|Capt|Prof|Rev|Hon|Inc|Ltd|Co|c|ca|approx|vol|Op)|\b[A-Z]|\.[A-Z])\.$/.test(cur)) continue;
      out.push(cur); cur = '';
    }
    if (cur) out.push(cur);
    return out;
  }
  const NAME = /(\b[a-z]+) ((?:[A-Z][a-z]{2,})(?: [A-Z][a-z]{2,}){0,2})(?=[,.;]|$| (?:and|or|in|on|by|to|for|from|with|at|is|was|are|were|has|had|as|until|after|before|during|between|since|where|when|who|which)\b)/g;

  function add(page) {
    const title = clean(page.title || ''), text = clean(page.extract || '');
    if (!title || SKIP.test(title + ' ' + text) || /[^\u0000-\u024f\u2013\u2014]/.test(text)) return;
    const s = split(text); if (s.length < 3) return;
    articles.push({ title, url: 'https://en.wikipedia.org/wiki/' + encodeURIComponent((page.title || '').replace(/ /g, '_')), s });
    for (const x of s) {
      for (const m of x.matchAll(NAME)) names.push({ before: m[1], name: m[2], title });
      const n = x.split(' ').length;
      if (n >= 7 && n <= 24 && /^[A-Z]/.test(x) && /[a-z\d]\.$/.test(x) && !/["():;\u2013\u2014]/.test(x)) sentences.push({ text: x, title, url: articles[articles.length - 1].url });
      else mark(x, title, articles[articles.length - 1].url);
    }
    if (names.length > 3000) names.splice(0, 1000);
    if (sentences.length > 900) sentences.splice(0, 300);
    if (articles.length > 150) articles.splice(0, 50);
  }

  // Exactly one semicolon or colon, with a full clause on each side
  function mark(x, title, url) {
    if (/^[A-Z][^;:"()\u2013\u2014]{18,75}[;:] [a-z][^;:"()\u2013\u2014]{18,75}[a-z]\.$/.test(x) && x.split(' ').length < 25) { marks.push({ text: x, title, url }); if (marks.length > 200) marks.shift(); }
  }

  /* ----- The saved library ----- */
  const KINDS = ['say', 'root', 'quote', 'trans', 'set'], CAP = { say: 3000, root: 900, quote: 600, trans: 400, set: 90 }, lib = Object.fromEntries(KINDS.map(k => [k, []])), has = Object.fromEntries(KINDS.map(k => [k, new Set()]));
  const ID = { say: x => x[0], root: x => x.r, quote: x => x[0], trans: x => x.a, set: x => x.n };
  const put = (k, x) => { const id = ID[k](x); if (has[k].has(id)) return; has[k].add(id); lib[k].push(x); if (lib[k].length > CAP[k]) has[k].delete(ID[k](lib[k].shift())); };
  try {
    const s = JSON.parse(localStorage.getItem('ss.lib') || '{}');
    for (const k of KINDS) for (const x of s[k] || []) put(k, x);
    sentences.push(...(s.sent || [])); marks.push(...(s.marks || [])); articles.push(...(s.art || []));
  } catch (e) {}
  let saving = 0;
  const save = () => { clearTimeout(saving); saving = setTimeout(() => { try { localStorage.setItem('ss.lib', JSON.stringify({ ...lib, sent: sentences.slice(-400), marks: marks.slice(-120), art: articles.slice(-25) })); } catch (e) {} }, 1500); };

  const any = a => a[Math.floor(Math.random() * a.length)];
  async function get(url, q) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 15000);
    try { const r = await fetch(url + '?' + new URLSearchParams(q), { signal: ctl.signal, credentials: 'omit' }); if (!r.ok) throw new Error('status ' + r.status); return await r.json(); } finally { clearTimeout(t); }
  }
  const wiki = (host, q) => get(`https://en.${host}.org/w/api.php`, { format: 'json', formatversion: '2', origin: '*', ...q });
  const plain = t => clean(t.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[\s\S]*?(<\/ref>|\/>)/g, '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\{\{nowrap\|([^{}]*)\}\}/g, '$1').replace(/\{\{[^{}]*\}\}/g, '').replace(/'{2,}/g, '').replace(/&nbsp;/g, ' '));
  const known = w => !!(root.Gen && root.Gen.kit.byWord[w]);
  const LINK = { However: 'but', Nevertheless: 'but', 'As a result': 'so', Consequently: 'so', Therefore: 'so', Thus: 'so', 'Because of this': 'so', 'Despite this': 'but', 'In contrast': 'but', 'After this': 'then', 'For example': 'eg', 'For instance': 'eg', 'In addition': 'and', Furthermore: 'and', Additionally: 'and', Moreover: 'and', Afterward: 'then', Afterwards: 'then', Subsequently: 'then', Instead: 'instead' };
  const TURN = /\b(not|never|no|none|nobody|failed|only|despite|few|refused|rejected|unable|lost|declined|poor|unsuccessful|criticized|instead)\b|n't\b/;
  // Themed groups: name | Wikipedia category | family | 1 when an item can only be in one group of its family
  const SETS = `Best Picture winners|Best Picture Academy Award winners|film|0
Dogs first bred in Germany|Dog breeds originating in Germany|dog|0
Dogs first bred in England|Dog breeds originating in England|dog|0
Dogs first bred in Scotland|Dog breeds originating in Scotland|dog|0
Dogs first bred in France|Dog breeds originating in France|dog|0
Dogs first bred in Japan|Dog breeds originating in Japan|dog|0
Cat breeds|Cat breeds|cat|1
Greek goddesses|Greek goddesses|myth|0
Norse gods|Norse gods|myth|0
Countries in the European Union|Member states of the European Union|nation|0
Landlocked countries|Landlocked countries|nation|0
Countries in South America|Countries in South America|nation|0
US states|States of the United States|nation|0
Tragedies by Shakespeare|Shakespearean tragedies|story|1
Comedies by Shakespeare|Shakespearean comedies|story|1
Novels by Charles Dickens|Novels by Charles Dickens|story|1
Novels by Jane Austen|Novels by Jane Austen|story|1
Novels by Agatha Christie|Novels by Agatha Christie|story|1
Novels by Jules Verne|Novels by Jules Verne|story|1
Novels by H. G. Wells|Novels by H. G. Wells|story|1
Novels by Stephen King|Novels by Stephen King|story|1
Novels by Ernest Hemingway|Novels by Ernest Hemingway|story|1
Novels by Mark Twain|Novels by Mark Twain|story|1
Novels by John Steinbeck|Novels by John Steinbeck|story|1
Plays by Oscar Wilde|Plays by Oscar Wilde|story|1
Winners of the Nobel Prize in Physics|Nobel laureates in Physics|people|0
Winners of the Nobel Prize in Literature|Nobel laureates in Literature|people|0
US presidents|Presidents of the United States|people|0
NASA astronauts|Apollo astronauts|people|0
Programming languages|Programming languages created by a single developer|code|1
Tropical fruits|Tropical fruit|food|0
Spices|Spices|food|0
Cocktails with gin|Cocktails with gin|drink|1
Cocktails with rum|Cocktails with rum|drink|1
Museums in Paris|Museums in Paris|place|1
World Heritage Sites in India|World Heritage Sites in India|place|1
National parks in California|National parks in California|place|1
National parks in Utah|National parks in Utah|place|1
Boroughs and counties of London|London boroughs|place|1
Operas by Giuseppe Verdi|Operas by Giuseppe Verdi|music|1
Operas by Giacomo Puccini|Operas by Giacomo Puccini|music|1
Operas by Mozart|Operas by Wolfgang Amadeus Mozart|music|1
Songs by Lennon and McCartney|Songs written by Lennon–McCartney|music|1
Songs by Bob Dylan|Songs written by Bob Dylan|music|1
Songs by Freddie Mercury|Songs written by Freddie Mercury|music|1
Songs by Dolly Parton|Songs written by Dolly Parton|music|1
Musicals by Andrew Lloyd Webber|Musicals by Andrew Lloyd Webber|music|1
Disney animated films|Walt Disney Animation Studios films|film|0
Films by Steven Spielberg|Films directed by Steven Spielberg|film|0
Films by Alfred Hitchcock|Films directed by Alfred Hitchcock|film|0
Films by Martin Scorsese|Films directed by Martin Scorsese|film|0
Films by Christopher Nolan|Films directed by Christopher Nolan|film|0
Films by Hayao Miyazaki|Films directed by Hayao Miyazaki|film|0
James Bond films|James Bond films|film|0
Paintings by Leonardo da Vinci|Paintings by Leonardo da Vinci|art|1
Paintings by Johannes Vermeer|Paintings by Johannes Vermeer|art|1
Moons of Saturn|Moons of Saturn|space|1
Moons of Jupiter|Moons of Jupiter|space|1
Moons of Uranus|Moons of Uranus|space|1`.split('\n').map(l => l.split('|'));

  const FEED = {
    // Any dictionary word may come up, with its sounds
    async say() {
      const all = Object.keys(root.Gen.kit.byWord), w = any(all);
      const j = await get('https://api.datamuse.com/words', { sp: w.slice(0, 2) + '*', md: 'rf', max: '1000' });
      for (const x of j) { const p = (x.tags || []).find(t => /^pron:/.test(t)); if (p && known(x.word) && x.word.length > 4 && /^[A-Z0-2 ]+$/.test(p.slice(5))) put('say', [x.word, p.slice(5).trim()]); }
    },
    async root() {
      const j = await wiki('wikipedia', { action: 'parse', prop: 'wikitext', page: 'List of Greek and Latin roots in English/' + any([...'ABCDEFGHILMNOPQRSTUVXZ']) });
      for (const row of j.parse.wikitext.split(/\n\|-/)) {
        const c = row.replace(/<ref[\s\S]*?(<\/ref>|\/>)/g, '').replace(/^\s*\|/, '').split(/\|\|/); if (c.length < 5) continue;
        const forms = plain(c[0]).toLowerCase().split(/[,\s]+/).map(x => x.replace(/[^a-z]/g, '')).filter(x => x.length > 2), m = plain(c[1]).toLowerCase().replace(/^to /, '').split(/[,;]/).slice(0, 2).map(x => x.trim()).join(', ');
        const ex = plain(c[4]).toLowerCase().split(/,\s*/).map(x => x.trim()).filter(known);
        if (!/^[a-z][a-z ,]{2,26}$/.test(m) || SKIP.test(m)) continue;
        for (const r of forms.sort((a, b) => b.length - a.length)) { const x = ex.filter(w => w.includes(r) && w !== r).slice(0, 5); if (x.length > 1) { put('root', { r, m, x }); break; } }
      }
    },
    async quote() {
      const M = 'January|February|March|April|May|June|July|August|September|October|November|December'.split('|'), t = [], from = Date.UTC(2004, 0, 1), days = Math.floor((Date.now() - from) / 864e5);
      for (let i = 0; i < 50; i++) { const d = new Date(from + Math.floor(Math.random() * days) * 864e5); t.push(`Wikiquote:Quote of the day/${M[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`); }
      const j = await wiki('wikiquote', { action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', titles: t.join('|') });
      for (const p of j.query.pages) {
        const w = p.revisions && p.revisions[0].slots.main.content; if (!w) continue; let q, a; const m = w.match(/\|\s*quote\s*=([\s\S]*?)\n\s*\|\s*author\s*=\s*([^\n]*)/i);
        if (m) { q = plain(m[1]); a = plain(m[2]); } else { const x = plain(w).match(/^(.*?)\s*~\s*([^~]{3,60}?)\s*~?\s*$/); if (x) [, q, a] = x; }
        if (!q || !a) continue; a = a.split(' ~ ')[0].replace(/\s*[~}|].*$/, '').trim(); q = q.replace(/\s*[\u2013\u2014]\s*/g, ' - ').replace(/\u2026/g, '...').replace(/^[^A-Za-z']+/, '').trim();
        if (q.length < 38 || q.length > 135 || !/^[A-Z'].*[.!?]$/.test(q) || !/^[\x20-\x7e]+$/.test(q) || /[{}|\[\]*=_"\/\d]|px|https?/.test(q) || q.split(' ').length < 7 || SKIP.test(q) || !/^[A-Z][A-Za-z\u00c0-\u024f .,'-]{3,40}$/.test(a)) continue;
        put('quote', [q, a]);
      }
    },
    // One whole article: linked sentence pairs, plus a few dozen more sentences
    async trans() {
      const j = await wiki('wikipedia', { action: 'query', generator: 'search', gsrsearch: 'incategory:"Good articles"', gsrsort: 'random', gsrlimit: '1', prop: 'extracts', explaintext: '1', exlimit: '1' });
      for (const p of (j.query && j.query.pages) || []) {
        const title = clean(p.title), url = 'https://en.wikipedia.org/wiki/' + encodeURIComponent(p.title.replace(/ /g, '_')), extra = []; if (SKIP.test(title)) continue;
        for (const para of (p.extract || '').split('\n')) {
          if (para.length < 120 || /[^\u0000-\u024f\u2010-\u2026]/.test(para)) continue; const s = split(clean(para));
          s.forEach((x, i) => {
            if (SKIP.test(x)) return; const n = x.split(' ').length;
            if (/[;:]/.test(x)) mark(x, title, url); else if (n > 7 && n < 22 && /^[A-Z].*[a-z]\.$/.test(x) && !/["()\u2010-\u2026]/.test(x)) extra.push({ text: x, title, url });
            const m = x.match(/^([A-Z][a-z]+(?: [a-z]+){0,2}), (.+)\.$/), rel = m && LINK[m[1]], a = s[i - 1];
            if (!rel || !a || SKIP.test(a) || /["()\u2010-\u2026;:]/.test(a + x) || a.split(' ').length > 30 || a.split(' ').length < 6 || n > 30 || n < 7 || /^(It|This|These|They|He|She|His|Her|However|But|And)\b/.test(a) && a.split(' ').length < 9 || rel === 'but' && !TURN.test(a + m[2])) return;
            put('trans', { a: a.replace(/\.$/, ''), b: m[2], r: rel, title, url });
          });
        }
        for (let k = 0; k < 30 && extra.length; k++) sentences.push(extra.splice(Math.floor(Math.random() * extra.length), 1)[0]);
        if (sentences.length > 900) sentences.splice(0, 200);
      }
    },
    async set() {
      const left = SETS.filter(s => !has.set.has(s[0])), s = any(left.length ? left : SETS); if (!left.length && Math.random() < .8) return;
      const j = await wiki('wikipedia', { action: 'query', generator: 'categorymembers', gcmtitle: 'Category:' + s[1], gcmtype: 'page', gcmlimit: '500', gcmnamespace: '0', prop: 'info' });
      const bad = new Set(s[1].toLowerCase().split(' ').map(w => w.replace(/s$/, ''))), m = [...new Set(((j.query && j.query.pages) || []).sort((a, b) => b.length - a.length).map(p => p.title).filter(t => !/^(List|Lists|Outline|History|Index|Timeline|Category|Academy|Characters|Copies|Portraits|Still life)\b|\blist\b|[^\u0000-\u024f\u2013']/i.test(t)).map(t => t.replace(/ \(.*?\)$/, '')).filter(t => t.length < 30 && !SKIP.test(t) && !t.toLowerCase().split(' ').some(w => w.length > 4 && bad.has(w.replace(/s$/, '')))))].slice(0, 16);
      if (m.length > 5) put('set', { n: s[0], m, f: s[2], x: s[3] === '1' }); else has.set.add(s[0]);
    }
  };
  // One request at a time; a source that fails is left alone for two minutes
  const queue = [], rest = {}, tries = {}; let working = false;
  function feed(k) { if (typeof fetch !== 'function' || queue.includes(k) || Date.now() < (rest[k] || 0)) return; queue.push(k); if (!working) work(); }
  async function work() {
    working = true;
    while (queue.length) {
      const k = queue[0], n = lib[k].length; let again = null;
      try { await FEED[k](); state.on = true; tries[k] = (tries[k] || 0) + 1; if (lib[k].length < LOW[k] && tries[k] < (k === 'trans' ? 40 : 25)) again = k; else if (lib[k].length === n) rest[k] = Date.now() + 5000; save(); } catch (e) { rest[k] = Date.now() + 120000; }
      queue.shift(); if (again) queue.push(again); if (root.Live.onchange) root.Live.onchange();
      await new Promise(r => setTimeout(r, 250));
    }
    working = false;
  }
  const LOW = { say: 300, root: 80, quote: 60, trans: 40, set: 14 };
  // A random entry, or nothing yet. Every so often it also asks for more, so the library never stands still.
  function deal(k) { const a = lib[k]; if (a.length < LOW[k] || Math.random() < .12) feed(k); return a.length ? any(a) : null; }

  async function load() {
    if (busy || typeof fetch !== 'function' || Date.now() < retryAt) return;
    busy = true;
    try {
      const cat = Math.random() < .8 ? 'Good articles' : 'Featured articles';
      const q = new URLSearchParams({ action: 'query', generator: 'search', gsrsearch: `incategory:"${cat}"`, gsrsort: 'random', gsrlimit: '20', gsrnamespace: '0', prop: 'extracts', exintro: '1', explaintext: '1', exlimit: '20', format: 'json', formatversion: '2', origin: '*', requestid: String(Math.random()).slice(2) });
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
      const r = await fetch('https://en.wikipedia.org/w/api.php?' + q, { signal: ctl.signal, credentials: 'omit' }); clearTimeout(t);
      if (!r.ok) throw new Error('status ' + r.status);
      const j = await r.json(), before = articles.length;
      for (const p of (j.query && j.query.pages) || []) add(p);
      state.on = true; state.loaded += Math.max(0, articles.length - before);
      save();
    } catch (e) { state.on = articles.length > 0; retryAt = Date.now() + 120000; }
    busy = false;
    if (root.Live.onchange) root.Live.onchange();
  }
  const topUp = () => { if (articles.length < 25 || sentences.length < 120) load(); };
  const take = a => a.length ? a.splice(Math.floor(Math.random() * a.length), 1)[0] : null;

  root.Live = {
    state, names, add, topUp, load, lib, deal, feed, FEED,
    // Fill whatever is still thin
    // One word, as the online dictionary has it: { tags, defs }, or null when it does not know it
    async word(w) { const j = await get('https://api.datamuse.com/words', { sp: w, md: 'pd', max: '1' }); return j[0] && j[0].word === w && j[0].defs ? j[0] : null; },
    start() { topUp(); for (const k of KINDS) if (lib[k].length < LOW[k]) feed(k); },
    count: () => KINDS.reduce((n, k) => n + lib[k].length, articles.length + sentences.length + marks.length),
    mark() { const a = marks; if (a.length < 25) feed('trans'); return a.length ? a.splice(Math.floor(Math.random() * a.length), 1)[0] : null; },
    article() { const a = take(articles); topUp(); return a; },
    // First unused sentence that a game can work with
    sentence(fits) {
      for (let i = 0, n = sentences.length, o = Math.floor(Math.random() * n); i < n; i++) {
        const k = (o + i) % n; if (fits(sentences[k].text)) { const s = sentences.splice(k, 1)[0]; topUp(); return s; }
      }
      topUp(); return null;
    }
  };
})(typeof window === 'undefined' ? globalThis : window);
