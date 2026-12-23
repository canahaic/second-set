// Live text: fetches random well-rated Wikipedia articles as needed and hands out passages and sentences.
// Where the page may not reach Wikipedia (offline, or on claude.ai), everything here quietly returns nothing
// and the games use their built-in material.
(function (root) {
  const SKIP = /\b(sex\w*|porn\w*|erotic\w*|nude|naked|prostitut\w*|rap(e|ed|ist)|murder\w*|massacre\w*|kill\w*|genocid\w*|holocaust|nazi\w*|hitler|tortur\w*|suicid\w*|execut(ed|ion|ions)|assassin\w*|behead\w*|lynch\w*|slave\w*|terroris\w*|bomb(ing|ings)|abus\w*|molest\w*|assault\w*|cocaine|heroin|drug\w*|racis\w*|death\w*|died|dead|corpse\w*|genital\w*|cancer|abortion\w*|fuck\w*|shit\w*|bitch\w*|incest\w*|cannibal\w*|serial killer|shooting|casualties|hanged)\b/i;
  const articles = [], sentences = [], names = [], state = { on: null, loaded: 0 };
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
    }
    if (names.length > 3000) names.splice(0, 1000);
    if (sentences.length > 900) sentences.splice(0, 300);
    if (articles.length > 150) articles.splice(0, 50);
  }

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
    } catch (e) { state.on = articles.length > 0; retryAt = Date.now() + 120000; }
    busy = false;
    if (root.Live.onchange) root.Live.onchange();
  }
  const topUp = () => { if (articles.length < 25 || sentences.length < 120) load(); };
  const take = a => a.length ? a.splice(Math.floor(Math.random() * a.length), 1)[0] : null;

  root.Live = {
    state, names, add, topUp, load,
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
