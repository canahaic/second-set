// Twenty-two longer puzzles. make(rng, level, date) builds one from a seed, so a date always gives the same puzzle.
// mount(el, puzzle, ui) draws it. ui.done() ends it, ui.say(text) shows a message, ui.miss() counts a mistake.
// What it returns can save() the moves so far as plain data, and load() them again on a fresh board.
(function (root) {
  const K = root.Gen.kit, Lex = root.Lex, cap = K.cap;
  function seeded(text) { let h = 1779033703; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 3432918353), h = h << 13 | h >>> 19; let a = h >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const tools = r => { const int = (a, b) => a + Math.floor(r() * (b - a + 1)), pick = a => a[Math.floor(r() * a.length)], shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; }; return { int, pick, shuf, some: (a, n) => shuf(a).slice(0, n) }; };
  const h = (el, s) => { el.innerHTML = s; return el; };
  // The holiday on a puzzle's date (or today, for extra games): its words, pictures and colors
  const SN = root.Season, HD = date => SN ? SN.data(date) : null, MX = a => SN ? SN.mix(a) : a, PC = n => (SN ? SN.piece() : ['crown', 'crowns'])[n === 1 ? 0 : 1], PLAIN = () => K.CATS.filter(c => !c.s), lens = (a, n) => a.filter(w => w.length === n);

  // A path that visits every square once, made by repeatedly rerouting its ends
  function fullPath(w, ht, r) {
    const { int, pick } = tools(r); let p = []; for (let y = 0; y < ht; y++) for (let i = 0; i < w; i++) p.push(y * w + (y % 2 ? w - 1 - i : i));
    const nb = c => { const x = c % w, y = c / w | 0, o = []; if (x) o.push(c - 1); if (x < w - 1) o.push(c + 1); if (y) o.push(c - w); if (y < ht - 1) o.push(c + w); return o; };
    for (let k = 0; k < w * ht * 25; k++) { if (int(0, 1)) p.reverse(); const n = pick(nb(p[0])), i = p.indexOf(n); if (i > 1) p = [...p.slice(0, i).reverse(), ...p.slice(i)]; }
    return { p, nb };
  }
  // Dragging across squares: start(cell), over(cell), end()
  function drag(el, start, over, end) {
    let on = false; const cell = e => { const t = document.elementFromPoint(e.clientX, e.clientY), c = t && t.closest('[data-i]'); return c && el.contains(c) ? +c.dataset.i : -1; };
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', e => { const c = cell(e); if (c < 0) return; e.preventDefault(); on = true; px = e.clientX; py = e.clientY; last = c; start(c); });
    // A quick swipe reports few points, so walk the line between them
    let px = 0, py = 0, last = -1; el.addEventListener('pointermove', e => { if (!on) return; const dx = e.clientX - px, dy = e.clientY - py, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 10)); for (let k = 1; k <= n; k++) { const c = cell({ clientX: px + dx * k / n, clientY: py + dy * k / n }); if (c >= 0 && c !== last) over(last = c); } px = e.clientX; py = e.clientY; });
    const stop = () => { if (on) { on = false; end(); } }; el.addEventListener('pointerup', stop); el.addEventListener('pointercancel', stop); el.addEventListener('pointerleave', stop);
  }

  /* ---------- Mini Crossword ---------- */
  const crossword = {
    name: 'Mini Crossword', topic: 'Daily crossword', how: 'Fill the grid from the clues. Tap a square twice to change direction.', color: '#ffc928', art: 'A+',
    make(r, lv, date) {
      const { shuf } = tools(r), hd = HD(date), pool = K.DICT.filter(x => x.t <= (lv < 3 ? 1 : lv < 5 ? 2 : 3) && x.w.length < 9 && x.m.length < 62 && !x.m.includes('(') && !x.m.includes(x.w.slice(0, 5)));
      for (;;) {
        const long = (a, b) => b.w.length - a.w.length, cand = [...(hd ? shuf(hd.w.filter(x => x.w.length > 2 && x.w.length < 9)).slice(0, 34).sort(long) : []), ...shuf(pool).slice(0, 170).sort(long)], g = new Map(), put = [], at = (x, y) => g.get(x + ',' + y); let bx = [0, 0, 0, 0];
        const fits = (w, x, y, d) => { let cross = 0; const dx = d ? 0 : 1, dy = d ? 1 : 0; if (at(x - dx, y - dy) || at(x + dx * w.length, y + dy * w.length)) return 0; for (let i = 0; i < w.length; i++) { const X = x + dx * i, Y = y + dy * i, c = at(X, Y); if (c) { if (c !== w[i]) return 0; cross++; } else if (at(X + dy, Y + dx) || at(X - dy, Y - dx)) return 0; } const e = [Math.min(bx[0], x), Math.min(bx[1], y), Math.max(bx[2], x + dx * (w.length - 1)), Math.max(bx[3], y + dy * (w.length - 1))]; return e[2] - e[0] < 10 && e[3] - e[1] < 10 ? cross : 0; };
        const set = (c, x, y, d) => { [...c.w].forEach((l, i) => g.set(d ? x + ',' + (y + i) : x + i + ',' + y, l)); put.push({ w: c.w, m: c.m, x, y, d }); bx = [Math.min(bx[0], x), Math.min(bx[1], y), Math.max(bx[2], d ? x : x + c.w.length - 1), Math.max(bx[3], d ? y + c.w.length - 1 : y)]; };
        const first = cand.find(c => c.w.length < 9); set(first, 0, 0, 0);
        for (const c of cand) { if (put.length > 9) break; if (put.some(p => p.w === c.w || p.m === c.m)) continue; let best = null; for (const p of put) for (let i = 0; i < p.w.length; i++) for (let j = 0; j < c.w.length; j++) if (p.w[i] === c.w[j]) { const d = 1 - p.d, x = p.d ? p.x - j : p.x + i, y = p.d ? p.y + i : p.y - j, s = fits(c.w, x, y, d); if (s && (!best || s > best.s)) best = { s, x, y, d }; } if (best) set(c, best.x, best.y, best.d); }
        if (put.length < 9) continue;
        put.forEach(p => { p.x -= bx[0]; p.y -= bx[1]; }); const W = bx[2] - bx[0] + 1, H = bx[3] - bx[1] + 1, sol = Array(W * H).fill('');
        put.forEach(p => { p.c = [...p.w].map((l, i) => { const k = (p.y + (p.d ? i : 0)) * W + p.x + (p.d ? 0 : i); sol[k] = l; return k; }); });
        put.sort((a, b) => a.c[0] - b.c[0] || a.d - b.d); let n = 0, last = -1; put.forEach(p => { if (p.c[0] !== last) { n++; last = p.c[0]; } p.n = n; }); return { W, H, sol, put };
      }
    },
    mount(el, z, ui) {
      const v = z.sol.map(() => ''), lock = new Set(); let a = z.put[0], k = 0;
      h(el, `<div class="clue"><button data-n="-1" aria-label="Previous clue">‹</button><p></p><button data-n="1" aria-label="Next clue">›</button></div><div class="xw" style="grid-template-columns:repeat(${z.W},1fr);--w:${z.W}">${z.sol.map((s, i) => s ? `<button data-i="${i}">${(q => q ? `<sup>${q.n}</sup>` : '')(z.put.find(p => p.c[0] === i))}<span></span></button>` : '<i></i>').join('')}</div><div class="keys"></div><div class="clues">${[0, 1].map(d => `<div><h3>${d ? 'Down' : 'Across'}</h3>${z.put.map((p, i) => p.d === d ? `<button data-p="${i}"><b>${p.n}</b> ${cap(p.m)} (${p.w.length})</button>` : '').join('')}</div>`).join('')}</div>`);
      const cells = [...el.querySelectorAll('.xw [data-i]')], by = Object.fromEntries(cells.map(c => [c.dataset.i, c]));
      const draw = () => { cells.forEach(c => { const i = +c.dataset.i; c.className = (a.c.includes(i) ? 'in ' : '') + (a.c[k] === i ? 'cur ' : '') + (lock.has(i) ? 'ok' : ''); c.querySelector('span').textContent = v[i].toUpperCase(); }); el.querySelector('.clue p').innerHTML = `<b>${a.n} ${a.d ? 'down' : 'across'}</b> ${cap(a.m)} (${a.w.length})`; };
      const next = () => { const o = z.put.filter(p => p.c.some(i => v[i] !== z.sol[i])); if (o.length) { a = o.find(p => z.put.indexOf(p) > z.put.indexOf(a)) || o[0]; k = Math.max(0, a.c.findIndex(i => !v[i])); } };
      const test = () => { if (z.sol.every((s, i) => s === v[i])) { draw(); ui.done(); return true; } if (z.sol.every((s, i) => !s || v[i])) ui.say('The grid is full, but something is off. Use Hint to check.'); };
      const key = c => { if (c === '⌫') { if (v[a.c[k]] && !lock.has(a.c[k])) v[a.c[k]] = ''; else if (k) { k--; if (!lock.has(a.c[k])) v[a.c[k]] = ''; } } else { if (!lock.has(a.c[k])) v[a.c[k]] = c; if (test()) return; if (a.c.every(i => v[i])) next(); else { let j = k + 1; while (j < a.c.length && v[a.c[j]]) j++; k = j < a.c.length ? j : a.c.findIndex(i => !v[i]); } } draw(); };
      ui.keys(el.querySelector('.keys'), key);
      el.addEventListener('click', e => { const c = e.target.closest('.xw [data-i]'), p = e.target.closest('[data-p]'), n = e.target.closest('[data-n]'); if (c) { const i = +c.dataset.i, own = z.put.filter(q => q.c.includes(i)); a = a.c[k] === i && own.length > 1 ? own.find(q => q !== a) : own.includes(a) ? a : own[0]; k = a.c.indexOf(i); } else if (p) { a = z.put[p.dataset.p]; k = Math.max(0, a.c.findIndex(i => !v[i])); } else if (n) { a = z.put[(z.put.indexOf(a) + +n.dataset.n + z.put.length) % z.put.length]; k = 0; } else return; draw(); });
      draw(); const fill = i => { v[i] = z.sol[i]; lock.add(i); };
      return { save: () => ({ v, l: [...lock], a: z.put.indexOf(a), k }), load(s) { s.v.forEach((x, i) => v[i] = x); s.l.forEach(i => lock.add(i)); a = z.put[s.a]; k = s.k; draw(); }, hint() { const bad = z.sol.map((s, i) => i).filter(i => v[i] && v[i] !== z.sol[i]); if (bad.length) { bad.forEach(i => v[i] = ''); ui.say(`Cleared ${bad.length} wrong ${bad.length === 1 ? 'letter' : 'letters'}.`); } else fill(a.c.find(i => !v[i]) ?? z.sol.findIndex((s, i) => s && !v[i])); if (!test()) draw(); }, solve() { z.sol.forEach((s, i) => s && fill(i)); test(); } };
    }
  };

  /* ---------- Bent Words ---------- */
  const HUES = ['#ffc928', '#ff7fab', '#2ecb71', '#ff8a4c', '#9b83ff', '#5ad1e6', '#d7e04a', '#f0a6ff'];
  const bent = {
    name: 'Bent Words', topic: 'Daily wordbend', how: 'Every letter belongs to a word on the theme. Drag through neighboring letters to trace each word.', color: '#ff7fab', art: '↳',
    make(r, lv, date) {
      const hd = HD(date), cats = PLAIN(), { pick, shuf } = tools(r), [W, H] = lv < 3 ? [5, 5] : lv < 5 ? [5, 6] : [6, 6];
      for (;;) {
        const c = hd ? hd.theme : pick(cats), w = c.m.filter(x => /^[a-z]{4,9}$/.test(x)); let hit = null;
        for (let k = 0; k < 300 && !hit; k++) { let n = 0; const o = []; for (const x of shuf(w)) { if (n + x.length <= W * H) { o.push(x); n += x.length; } if (n === W * H) { hit = o; break; } } }
        if (!hit) continue; const { p, nb } = fullPath(W, H, r), g = Array(W * H); let i = 0; const words = hit.map(x => { const path = p.slice(i, i += x.length); [...x].forEach((l, j) => g[path[j]] = l); return { w: x, path }; });
        return { W, H, g, words, theme: c.n, adj: g.map((_, k) => nb(k)) };
      }
    },
    mount(el, z, ui) {
      const got = new Map(), hues = MX(HUES); let cur = [];
      h(el, `<p class="theme">Theme: <b>${z.theme}</b></p><p class="trace"></p><div class="bw" style="grid-template-columns:repeat(${z.W},1fr)">${z.g.map((l, i) => `<button data-i="${i}">${l.toUpperCase()}</button>`).join('')}</div><p class="left"></p>`);
      const cells = [...el.querySelectorAll('[data-i]')], draw = () => { cells.forEach((c, i) => { const w = got.get(i); c.style.background = w !== undefined ? hues[w % 8] : cur.includes(i) ? '#0a0a0a' : ''; c.style.color = w === undefined && cur.includes(i) ? '#fff' : ''; }); el.querySelector('.trace').textContent = cur.map(i => z.g[i]).join('').toUpperCase() || '\u00a0'; const f = z.words.map((w, k) => got.get(w.path[0]) === k ? cap(w.w) : w.w.length + ' letters'); el.querySelector('.left').textContent = f.join(' · '); };
      const lock = k => { z.words[k].path.forEach(i => got.set(i, k)); if (got.size === z.g.length) ui.done(); };
      const add = i => { if (got.has(i)) return; if (cur.length > 1 && cur[cur.length - 2] === i) cur.pop(); else if (!cur.includes(i) && (!cur.length || z.adj[cur[cur.length - 1]].includes(i))) cur.push(i); draw(); };
      const check = () => { const s = cur.map(i => z.g[i]).join(''), k = z.words.findIndex(w => w.w === s || w.w === [...s].reverse().join('')); if (k >= 0) { const same = z.words[k].path.every(i => cur.includes(i)); if (same) lock(k); else ui.say('Right word, but it bends a different way.'); } else if (cur.length > 3) ui.say('Not one of the words.'); cur = []; draw(); };
      let tapped = false; drag(el.querySelector('.bw'), i => { tapped = cur.length > 0; if (tapped && cur[cur.length - 1] === i) return check(); if (tapped && !z.adj[cur[cur.length - 1]].includes(i)) cur = []; add(i); }, i => { if (cur.length && cur[cur.length - 1] !== i) add(i); }, () => { const s = cur.map(i => z.g[i]).join(''); if (z.words.some(w => w.w === s || w.w === [...s].reverse().join('')) || (cur.length > 2 && !tapped)) check(); });
      draw(); return { save: () => ({ f: [...new Set(got.values())] }), load(s) { s.f.forEach(k => z.words[k].path.forEach(i => got.set(i, k))); draw(); }, hint() { const k = z.words.findIndex((w, j) => got.get(w.path[0]) !== j); cur = z.words[k].path.slice(0, 2); draw(); ui.say(`A ${z.words[k].w.length}-letter word starts here.`); }, solve() { z.words.forEach((_, k) => lock(k)); draw(); } };
    }
  };

  /* ---------- Color Lines ---------- */
  const lines = {
    name: 'Color Lines', topic: 'Daily colorlink', how: 'Join each pair of matching dots. Lines cannot cross, and every square must be filled.', color: '#9b83ff', art: '●●',
    make(r, lv) {
      const { int, shuf } = tools(r), n = lv < 3 ? 5 : lv < 5 ? 6 : 7;
      for (;;) { const { p, nb } = fullPath(n, n, r), k = n - (n > 5 ? int(0, 1) : 0), cut = shuf([...Array(n * n - 1).keys()].map(i => i + 1)).slice(0, k - 1).sort((a, b) => a - b), b = [0, ...cut, n * n], seg = b.slice(1).map((e, i) => p.slice(b[i], e)); if (seg.every(s => s.length > 2 && s.length < n * 2.4 && !nb(s[0]).includes(s[s.length - 1]))) return { n, seg, adj: p.map((_, i) => nb(i)) }; }
    },
    mount(el, z, ui) {
      const N = z.n * z.n, paths = z.seg.map(() => []), dot = {}; z.seg.forEach((s, k) => { dot[s[0]] = k; dot[s[s.length - 1]] = k; }); let act = -1;
      h(el, `<div class="cl" style="grid-template-columns:repeat(${z.n},1fr)">${Array.from({ length: N }, (_, i) => `<button data-i="${i}" aria-label="Square ${i + 1}"></button>`).join('')}<svg viewBox="0 0 ${z.n} ${z.n}" aria-hidden="true"></svg></div><p class="left"></p>`);
      const look = SN && SN.look(), dotAt = (x, y, c) => look ? `<path d="${SN.SIL[look.sil]}" fill="${c}" transform="translate(${x - .46} ${y - .46}) scale(.0383)"/>` : `<circle cx="${x}" cy="${y}" r=".34" fill="${c}"/>`, C = ['#ff4f5e', '#2b9dff', '#ffc928', '#2ecb71', '#ff7fab', '#ff8a3d', '#ffffff', '#5ad1e6'], xy = i => (i % z.n + .5) + ' ' + ((i / z.n | 0) + .5), joined = k => { const p = paths[k]; return p.length > 1 && dot[p[0]] === k && dot[p[p.length - 1]] === k; };
      const draw = () => { el.querySelector('svg').innerHTML = paths.map((p, k) => p.length > 1 ? `<path d="M${p.map(xy).join('L')}" fill="none" stroke="${C[k]}" stroke-width=".34" stroke-linecap="round" stroke-linejoin="round"/>` : '').join('') + Object.keys(dot).map(i => `${dotAt(i % z.n + .5, (i / z.n | 0) + .5, C[dot[i]])}<text x="${i % z.n + .5}" y="${(i / z.n | 0) + .63}" font-size=".36" font-weight="800" text-anchor="middle" fill="#0a0a0a">${'ABCDEFGH'[dot[i]]}</text>`).join(''); const f = new Set(paths.flat()).size; el.querySelector('.left').textContent = `${paths.filter((_, k) => joined(k)).length} of ${z.seg.length} joined, ${N - f} squares to fill`; };
      const over = i => { if (act < 0) return; const p = paths[act], last = p[p.length - 1]; if (i === last) return; const at = p.indexOf(i); if (at >= 0) { p.length = at + 1; return draw(); } if (joined(act) || !z.adj[last].includes(i) || (dot[i] !== undefined && dot[i] !== act)) return; paths.forEach((q, k) => { const j = k !== act ? q.indexOf(i) : -1; if (j >= 0) q.length = j; }); p.push(i); draw(); };
      drag(el.querySelector('.cl'), i => { if (dot[i] !== undefined) { act = dot[i]; paths[act] = [i]; } else { act = paths.findIndex(p => p.includes(i)); if (act >= 0) paths[act].length = paths[act].indexOf(i) + 1; } draw(); }, over, () => { act = -1; if (paths.every((_, k) => joined(k))) { if (new Set(paths.flat()).size === N) ui.done(); else ui.say('All joined, but some squares are still empty.'); } });
      const same = (p, s) => p.length === s.length && s.every(i => p.includes(i));
      draw(); return { save: () => ({ p: paths }), load(s) { s.p.forEach((p, k) => paths[k] = p); draw(); }, hint() { const k = z.seg.findIndex((s, j) => !same(paths[j], s)); if (k < 0) return; z.seg[k].forEach(i => paths.forEach((q, j) => { const x = q.indexOf(i); if (x >= 0) q.length = x; })); paths[k] = z.seg[k].slice(); draw(); if (paths.every((_, j) => joined(j)) && new Set(paths.flat()).size === N) ui.done(); }, solve() { z.seg.forEach((s, k) => paths[k] = s.slice()); draw(); ui.done(); } };
    }
  };

  /* ---------- Number Cross ---------- */
  const calc = (a, o, b) => o === '+' ? a + b : o === '−' ? a - b : o === '×' ? a * b : b && a % b === 0 ? a / b : NaN;
  const cross = {
    name: 'Number Cross', topic: 'Daily crossmath', how: 'Place the numbers so every row and column works. Go left to right and top to bottom, one step at a time.', color: '#2ecb71', art: '＋=',
    make(r, lv) {
      const { int, pick, shuf } = tools(r), top = lv < 3 ? 9 : lv < 5 ? 12 : 20, OPS = lv < 3 ? ['+', '+', '−', '×'] : ['+', '−', '×', '÷'];
      for (;;) {
        const n = Array.from({ length: 9 }, () => int(1, top)), L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8]];
        const eq = L.map(c => { for (let k = 0; k < 14; k++) { const o = [pick(OPS), pick(OPS)], m = calc(n[c[0]], o[0], n[c[1]]), v = calc(m, o[1], n[c[2]]); if (m >= 0 && v >= 0 && v < 200 && Number.isInteger(v)) return { c, o, v }; } return null; });
        if (eq.every(Boolean)) { const blank = shuf([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, lv < 3 ? 5 : lv < 5 ? 6 : 7); return { n, eq, blank, tray: shuf(blank.map(i => n[i])) }; }
      }
    },
    mount(el, z, ui) {
      const v = z.n.map((x, i) => z.blank.includes(i) ? null : x), use = z.tray.map(() => -1); let sel = z.blank.slice().sort((a, b) => a - b)[0]; const E = z.eq;
      const g = []; for (let y = 0; y < 3; y++) { for (let x = 0; x < 3; x++) { g.push(`<button data-c="${y * 3 + x}"></button>`); if (x < 2) g.push(`<i>${E[y].o[x]}</i>`); } g.push('<i>=</i>', `<b data-e="${y}">${E[y].v}</b>`); if (y < 2) { for (let x = 0; x < 3; x++) g.push(`<i>${E[3 + x].o[y]}</i>`, x < 2 ? '<i></i>' : ''); g.push('<i></i>', '<i></i>'); } } for (let x = 0; x < 3; x++) g.push('<i>=</i>', x < 2 ? '<i></i>' : ''); g.push('<i></i>', '<i></i>'); for (let x = 0; x < 3; x++) g.push(`<b data-e="${3 + x}">${E[3 + x].v}</b>`, x < 2 ? '<i></i>' : ''); g.push('<i></i>', '<i></i>');
      h(el, `<div class="nx">${g.join('')}</div><div class="tray">${z.tray.map((t, i) => `<button data-t="${i}">${t}</button>`).join('')}</div>`);
      const good = e => { const [a, b, c] = e.c.map(i => v[i]); return a == null || b == null || c == null ? null : calc(calc(a, e.o[0], b), e.o[1], c) === e.v; };
      const draw = () => { el.querySelectorAll('[data-c]').forEach(b => { const i = +b.dataset.c; b.textContent = v[i] ?? ''; b.className = (z.blank.includes(i) ? 'blank ' : '') + (sel === i ? 'cur' : ''); }); el.querySelectorAll('[data-e]').forEach(b => { const q = good(E[b.dataset.e]); b.className = q ? 'ok' : q === false ? 'bad' : ''; }); el.querySelectorAll('[data-t]').forEach(b => b.disabled = use[b.dataset.t] >= 0); };
      const clear = i => { const k = use.indexOf(i); if (k >= 0) { use[k] = -1; v[i] = null; } }, step = () => { if (E.every(e => good(e))) { draw(); return ui.done(); } if (v.every(x => x != null)) ui.say('All placed. The totals in outline do not work yet.'); sel = z.blank.slice().sort((a, b) => a - b).find(i => v[i] == null) ?? sel; draw(); };
      const place = (i, t) => { clear(i); use[t] = i; v[i] = z.tray[t]; };
      el.addEventListener('click', e => { const c = e.target.closest('[data-c]'), t = e.target.closest('[data-t]'); if (c && z.blank.includes(+c.dataset.c)) { const i = +c.dataset.c; if (v[i] != null) clear(i); sel = i; draw(); } else if (t && !t.disabled) { if (v[sel] != null) clear(sel); place(sel, +t.dataset.t); step(); } });
      const fix = i => { clear(i); let t = z.tray.findIndex((x, k) => x === z.n[i] && use[k] < 0); if (t < 0) { t = z.tray.findIndex((x, k) => x === z.n[i] && z.n[use[k]] !== x); clear(use[t]); } place(i, t); };
      draw(); return { save: () => ({ v, u: use, s: sel }), load(s) { s.v.forEach((x, i) => v[i] = x); s.u.forEach((x, i) => use[i] = x); sel = s.s; draw(); }, hint() { const i = z.blank.find(i => v[i] !== z.n[i]); if (i !== undefined) { fix(i); step(); } }, solve() { z.blank.forEach(i => { if (v[i] !== z.n[i]) fix(i); }); step(); } };
    }
  };

  /* ---------- Four Groups ---------- */
  const groups = {
    name: 'Four Groups', topic: 'Like Connections', how: 'Sort sixteen words into four groups of four. Four mistakes end the game.', color: '#5ad1e6', art: '4×4',
    make(r, lv, date) {
      const hd = HD(date), { pick, some, shuf } = tools(r), plain = PLAIN().filter(c => c.m.length > 4), easy = plain.filter(c => !K.LOOSE.test(c.n)), sly = plain.filter(c => K.LOOSE.test(c.n)), pair = K.PAIR.filter(c => c.m.length > 4);
      for (;;) {
        const g = hd ? [...some(hd.cats, 3), pick(lv < 3 ? easy : pair)] : lv < 3 ? [...some(easy, 2), pick(sly), pick(pair)] : lv < 5 ? [pick(easy), ...some(sly, 2), pick(pair)] : [pick(easy), pick(sly), ...some(pair, 2)]; if (new Set(g).size < 4 || g.some((a, i) => g.some((b, k) => k > i && a.m && b.m && K.near(a, b)))) continue;
        const out = g.map(c => ({ n: c.n, w: some(c.m.filter(x => !g.some(o => o !== c && o.m.includes(x)) && !(c.w && c.w === x)), 4) })); if (out.some(o => o.w.length < 4) || new Set(out.flatMap(o => o.w)).size < 16) continue;
        return { g: out, tiles: shuf(out.flatMap((o, k) => o.w.map(w => ({ w, k })))) };
      }
    },
    mount(el, z, ui) {
      let tiles = z.tiles.slice(), sel = [], lives = 4; const done = [], tried = new Set();
      h(el, '<div class="fg"></div><p class="left"></p><div class="btns"><button class="go ln" data-a="mix">Shuffle</button><button class="go ln" data-a="none">Clear</button><button class="go" data-a="go">Submit</button></div>');
      const hue = MX(['#ffc928', '#2ecb71', '#ff7fab', '#b9a7ff']), draw = () => { el.querySelector('.fg').innerHTML = done.map(k => `<div class="row4" style="background:${hue[k]}"><b>${z.g[k].n}</b>${z.g[k].w.join(', ')}</div>`).join('') + tiles.map(t => `<button data-w="${t.w}" class="${sel.includes(t.w) ? 'on' : ''}" aria-pressed="${sel.includes(t.w)}">${t.w}</button>`).join(''); el.querySelector('.left').textContent = `Mistakes left: ${lives}`; el.querySelector('[data-a=go]').disabled = sel.length !== 4; };
      const lock = k => { done.push(k); tiles = tiles.filter(t => t.k !== k); sel = []; draw(); if (done.length === 4 && lives > 0) ui.done(); };
      el.addEventListener('click', e => { const w = e.target.closest('[data-w]'), a = e.target.closest('[data-a]'); if (w) { const x = w.dataset.w; if (sel.includes(x)) sel = sel.filter(y => y !== x); else if (sel.length < 4) sel.push(x); draw(); } else if (a && lives > 0) { if (a.dataset.a === 'mix') { tiles = K.shuf(tiles); draw(); } else if (a.dataset.a === 'none') { sel = []; draw(); } else { const ks = sel.map(x => tiles.find(t => t.w === x).k), key = sel.slice().sort().join(); if (ks.every(k => k === ks[0])) return lock(ks[0]); if (tried.has(key)) return ui.say('You already tried those four.'); tried.add(key); lives--; ui.miss(); const top = Math.max(...[0, 1, 2, 3].map(k => ks.filter(x => x === k).length)); ui.say(top === 3 ? 'One away.' : 'Not a group.'); draw(); if (!lives) { [0, 1, 2, 3].filter(k => !done.includes(k)).forEach(lock); ui.lost(); } } } });
      draw(); return { save: () => ({ t: tiles.map(t => t.w), s: sel, n: lives, d: done, x: [...tried] }), load(s) { tiles = s.t.map(w => z.tiles.find(t => t.w === w)); sel = s.s; lives = s.n; done.push(...s.d); s.x.forEach(k => tried.add(k)); draw(); }, hint() { const k = [0, 1, 2, 3].find(k => !done.includes(k)); ui.say(`One group is: ${z.g[k].n}.`); }, solve() { [0, 1, 2, 3].filter(k => !done.includes(k)).forEach(lock); } };
    }
  };

  /* ---------- Crosshatch ---------- */
  const FIVE = Lex.common.split(' ').filter(w => w.length === 5 && !/^(maria|japan|belle|tramp|booty|harry|tommy|sally)$/.test(w)), byEnds = {}; FIVE.forEach(w => { for (const k of [w[0] + '..', w[0] + w[2] + w[4]]) (byEnds[k] = byEnds[k] || []).push(w); });
  const POS = []; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (!(x % 2 && y % 2)) POS.push([x, y]); const PI = Object.fromEntries(POS.map(([x, y], i) => [x + ',' + y, i]));
  const RUN = [0, 2, 4].map(y => [0, 1, 2, 3, 4].map(x => PI[x + ',' + y])).concat([0, 2, 4].map(x => [0, 1, 2, 3, 4].map(y => PI[x + ',' + y])));
  const hatch = {
    name: 'Crosshatch', topic: 'Like Waffle', how: 'Swap letters until all six words are right. Green is in place; yellow belongs elsewhere in that word.', color: '#ff8a3d', art: '#',
    make(r, lv, date) {
      const { pick, shuf, int } = tools(r), hd = HD(date), hol = hd ? hd.five.filter(x => FIVE.includes(x)) : []; let w, best = null, tries = 0, found = 0;
      for (;;) { if (hol.length && ++tries > 60000) { w = best; if (w) break; } const a = pick(hol.length && r() < .7 ? hol : FIVE), d = [0, 2, 4].map(i => pick(byEnds[a[i] + '..'] || [''])); if (d.includes('')) continue; const m = byEnds[d[0][2] + d[1][2] + d[2][2]], e = byEnds[d[0][4] + d[1][4] + d[2][4]]; if (!m || !e) continue; const like = q => q.find(x => hol.includes(x)) || pick(q); w = [a, like(m), like(e), ...d]; if (new Set(w).size < 6) continue; if (!hol.length) break; const n = w.filter(x => hol.includes(x)).length; if (!best || n > best.n) { best = w; best.n = n; } if (++found > 60) { w = best; break; } }
      const sol = Array(21); RUN.forEach((run, i) => run.forEach((c, j) => sol[c] = w[i][j]));
      let now, k; do { now = sol.slice(); k = 0; for (let t = 0; t < 200 && k < 10; t++) { const [i, j] = [int(0, 20), int(0, 20)]; if (now[i] !== now[j] && now[i] === sol[i] ) { [now[i], now[j]] = [now[j], now[i]]; k++; } } } while (now.filter((c, i) => c === sol[i]).length > 8 || now.filter((c, i) => c === sol[i]).length < 3);
      return { w, sol, now, swaps: 15 };
    },
    mount(el, z, ui) {
      const now = z.now.slice(); let left = z.swaps, sel = -1, over = false;
      h(el, `<div class="wf">${POS.map(([x, y], i) => `<button data-i="${i}" style="grid-area:${y + 1}/${x + 1}"></button>`).join('')}</div><p class="left"></p>`);
      const color = () => { const c = now.map((l, i) => l === z.sol[i] ? 'ok' : ''); for (const run of RUN) { const pool = {}; run.forEach(i => { if (c[i] !== 'ok') pool[z.sol[i]] = (pool[z.sol[i]] || 0) + 1; }); run.forEach(i => { if (c[i] !== 'ok' && pool[now[i]] > 0) { pool[now[i]]--; c[i] = 'near'; } }); } return c; };
      const draw = () => { const c = color(); el.querySelectorAll('[data-i]').forEach((b, i) => { b.textContent = now[i].toUpperCase(); b.className = c[i] + (sel === i ? ' cur' : ''); b.setAttribute('aria-label', now[i].toUpperCase() + (c[i] === 'ok' ? ', in place' : c[i] ? ', in this word' : '')); }); el.querySelector('.left').textContent = `${left} swaps left`; };
      const won = () => now.every((l, i) => l === z.sol[i]);
      const swap = (i, j) => { [now[i], now[j]] = [now[j], now[i]]; left--; sel = -1; draw(); if (won()) { over = true; ui.done(`with ${left} swaps left`); } else if (left <= 0) { over = true; z.sol.forEach((l, k) => now[k] = l); draw(); ui.lost(); } };
      el.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b || over) return; const i = +b.dataset.i; if (now[i] === z.sol[i]) return; if (sel < 0) sel = i; else if (sel === i) sel = -1; else return swap(sel, i); draw(); });
      draw(); return { save: () => ({ n: now, l: left }), load(s) { s.n.forEach((x, i) => now[i] = x); left = s.l; draw(); }, hint() { if (over) return; const i = now.findIndex((l, k) => l !== z.sol[k]), j = now.findIndex((l, k) => l === z.sol[i] && l !== z.sol[k]); swap(i, j); }, solve() { z.sol.forEach((l, k) => now[k] = l); draw(); over = true; ui.done(); } };
    }
  };

  /* ---------- Alibi ---------- */
  const bits = n => { n -= n >>> 1 & 0x55555555; n = (n & 0x33333333) + (n >>> 2 & 0x33333333); return Math.imul(n + (n >>> 4) & 0x0f0f0f0f, 0x01010101) >>> 24; };
  const HOLD = c => c.t === 'n' ? x => bits(x & c.a) === c.k : c.t === 'odd' ? x => (bits(x & c.a) & 1) === c.k : x => bits(x & c.a) > bits(x & c.b);
  const NAMED = K.NAMES.slice(0, 46), TRADE = ['baker', 'pilot', 'nurse', 'painter', 'singer', 'farmer'];
  const alibi = {
    name: 'Alibi', topic: 'Like Clues by Sam', how: 'Decide who is guilty using logic alone. Each person you clear or accuse gives a new clue, and every clue is true. An even number can be zero.', color: '#ffb3c7', art: '?!',
    make(r, lv, date) {
      const hd = HD(date), { int, pick, shuf, some } = tools(r), W = 4, H = lv < 3 ? 3 : 4, N = W * H, ALL = 1 << N, nm = some(hd ? hd.names : NAMED, N).sort(), job = Array.from({ length: N }, (_, i) => (hd ? hd.trade : TRADE)[i % (N > 12 ? 5 : 4)]), jobs = shuf(job), who = m => nm.filter((_, i) => m >> i & 1);
      const near = nm.map((_, i) => { let m = 0; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const X = i % W + x, Y = (i / W | 0) + y; if ((x || y) && X >= 0 && X < W && Y >= 0 && Y < H) m |= 1 << Y * W + X; } return m; }), row = [...Array(H).keys()].map(y => 15 << y * 4), col = [0, 1, 2, 3].map(x => [...Array(H).keys()].reduce((m, y) => m | 1 << y * 4 + x, 0)), trade = Object.fromEntries([...new Set(jobs)].map(j => [j, jobs.reduce((m, q, i) => q === j ? m | 1 << i : m, 0)]));
      const say = k => k === 0 ? 'None' : k === 1 ? 'Exactly one' : `Exactly ${['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][k]}`, is = k => k === 1 ? 'is' : 'are';
      const clue = (sol, me) => { const t = int(0, 6); let a, b, k; const i = int(0, N - 1), j = (i + int(1, N - 1)) % N;
        if (t < 2) { a = near[i]; k = bits(sol & a); const own = i === me; return R2(t) ? { t: 'n', a, k, s: `${say(k)} of ${own ? 'my' : nm[i] + "'s"} neighbors ${is(k)} guilty.` } : { t: 'odd', a, k: k & 1, s: `An ${k & 1 ? 'odd' : 'even'} number of ${own ? 'my' : nm[i] + "'s"} neighbors are guilty.` }; }
        if (t === 2) { const y = int(0, H - 1); k = bits(sol & row[y]); return { t: 'n', a: row[y], k, s: `${say(k)} of the people in row ${y + 1} ${is(k)} guilty.` }; }
        if (t === 3) { const x = int(0, 3); k = bits(sol & col[x]); return { t: 'n', a: col[x], k, s: `${say(k)} of the people in column ${'ABCD'[x]} ${is(k)} guilty.` }; }
        if (t === 4) { const q = pick(Object.keys(trade)); k = bits(sol & trade[q]); return { t: 'n', a: trade[q], k, s: `${say(k)} of the ${q}s ${is(k)} guilty.` }; }
        if (t === 5) { a = 1 << i | 1 << j; k = bits(sol & a) & 1; return { t: 'odd', a, k, s: k ? `Exactly one of ${who(a).join(' and ')} is guilty.` : `${who(a).join(' and ')} are either both guilty or both innocent.` }; }
        const rows = int(0, 1), p = shuf(rows ? row : col), l = m => rows ? `row ${row.indexOf(m) + 1}` : `column ${'ABCD'[col.indexOf(m)]}`; [a, b] = p; if (bits(sol & a) < bits(sol & b)) [a, b] = [b, a]; if (bits(sol & a) === bits(sol & b)) return clue(sol, me); return { t: 'gt', a, b, s: `There are more guilty people in ${l(a)} than in ${l(b)}.` }; };
      const R2 = t => t === 0 || r() < .4;
      for (let tries = 0; ; tries++) {
        let sol = 0; for (let i = 0; i < N; i++) if (r() < .42) sol |= 1 << i; const g = bits(sol); if (g < 3 || g > N - 4) continue;
        const start = int(0, N - 1), clues = Array(N), known = new Set([start]), order = [start]; let c = []; for (let x = 0; x < ALL; x++) if ((x >> start & 1) === (sol >> start & 1)) c.push(x);
        const sure = cs => { let and = ALL - 1, or = 0; for (const x of cs) { and &= x; or |= x; } return [...Array(N).keys()].filter(i => !known.has(i) && ((and >> i & 1) || !(or >> i & 1))); };
        let ok = true, front = [];
        for (let q = 0; q < order.length && ok; q++) { const me = order[q]; let best = null; for (let k = 0; k < (front.length ? 6 : 40); k++) { const u = clue(sol, me); if (clues.some(x => x && x.s === u.s)) continue; const c2 = c.filter(HOLD(u)), f = sure(c2), gain = f.length - front.length; if (c2.length === c.length && k < 30) continue; if (!f.length && order.length < N) continue; const cost = Math.abs(gain - 1) + (c2.length === c.length ? 5 : 0); if (!best || cost < best.cost) best = { u, c2, f, cost }; if (cost === 0) break; } if (!best) { if (known.size === N || front.length) { let u; do u = clue(sol, me); while (clues.some(x => x && x.s === u.s) && r() < .98); best = { u, c2: c.filter(HOLD(u)) }; best.f = sure(best.c2); } else { ok = false; break; } } clues[me] = best.u; c = best.c2; front = best.f; if (front.length && q === order.length - 1) { const n = pick(front); known.add(n); order.push(n); front = sure(c); } else if (!front.length && order.length < N && q === order.length - 1) ok = false; }
        if (ok && order.length === N) return { W, H, N, nm, jobs, sol, start, clues, order };
      }
    },
    mount(el, z, ui) {
      const known = new Set([z.start]); let sel = -1, wrong = 0, c = []; for (let x = 0; x < 1 << z.N; x++) if ((x >> z.start & 1) === (z.sol >> z.start & 1)) c.push(x); c = c.filter(HOLD(z.clues[z.start])); const used = new Set();
      h(el, `<div class="al"><i></i>${[...'ABCD'].map(x => `<i>${x}</i>`).join('')}${z.nm.map((n, i) => (i % 4 ? '' : `<i>${i / 4 + 1}</i>`) + `<button data-i="${i}"></button>`).join('')}</div><div class="btns act"><p></p><button class="go ln" data-v="0">Innocent</button><button class="go" data-v="1">Guilty</button></div><p class="left"></p>`);
      const draw = () => { el.querySelectorAll('.al [data-i]').forEach(b => { const i = +b.dataset.i, k = known.has(i), bad = z.sol >> i & 1; b.className = (k ? bad ? 'bad' : 'fine' : '') + (sel === i ? ' cur' : '') + (used.has(i) ? ' used' : ''); b.innerHTML = `<b>${z.nm[i]}</b><small>${z.jobs[i]}</small>${k ? `<em>${bad ? 'Guilty' : 'Innocent'}</em><q>${z.clues[i].s}</q>` : ''}`; }); el.querySelector('.act').classList.toggle('off', sel < 0); el.querySelector('.act p').textContent = sel < 0 ? 'Tap someone to judge them. Tap a clue you have used to dim it.' : `${z.nm[sel]} is:`; el.querySelector('.left').textContent = `${z.N - known.size} people left. Neighbors include diagonals.` + (wrong ? ` Mistakes: ${wrong}.` : ''); };
      const sure = i => { const f = c[0] >> i & 1; return c.every(x => (x >> i & 1) === f); }, open = i => { known.add(i); c = c.filter(HOLD(z.clues[i])); sel = -1; draw(); if (known.size === z.N) ui.done(wrong ? `with ${wrong} ${wrong === 1 ? 'mistake' : 'mistakes'}` : 'with no mistakes'); };
      el.addEventListener('click', e => { const b = e.target.closest('.al [data-i]'), v = e.target.closest('[data-v]'); if (b) { const i = +b.dataset.i; if (known.has(i)) { used.has(i) ? used.delete(i) : used.add(i); } else sel = sel === i ? -1 : i; draw(); } else if (v && sel >= 0) { if (!sure(sel)) { wrong++; ui.miss(); ui.say(`There is not enough evidence about ${z.nm[sel]} yet.`); draw(); } else if ((z.sol >> sel & 1) !== +v.dataset.v) { wrong++; ui.miss(); ui.say('The clues say otherwise.'); draw(); } else open(sel); } });
      draw(); return { save: () => ({ k: [...known], u: [...used], w: wrong }), load(s) { s.k.forEach(i => { if (!known.has(i)) { known.add(i); c = c.filter(HOLD(z.clues[i])); } }); s.u.forEach(i => used.add(i)); wrong = s.w; draw(); }, hint() { const i = [...Array(z.N).keys()].find(i => !known.has(i) && sure(i)); if (i !== undefined) { sel = i; draw(); ui.say(`You have enough to judge ${z.nm[i]}.`); } }, solve() { z.order.forEach(i => { if (!known.has(i)) open(i); }); } };
    }
  };

  /* ---------- Cryptogram ---------- */
  const QUOTES = root.Banks.QUOTES.trim().split('\n').map(l => l.split('|')), AZ = [...'abcdefghijklmnopqrstuvwxyz'];
  const ORDER = tools(seeded('quotes')).shuf(QUOTES.map((_, i) => i)); // fixed order, so a daily quote returns only after all the others
  const unseen = pick => { let u = []; try { u = JSON.parse(localStorage.getItem('ss.quotes') || '[]'); } catch (e) {} let a = ORDER.filter(i => !u.includes(i)); if (!a.length) { a = ORDER; u = []; } const i = pick(a); try { localStorage.setItem('ss.quotes', JSON.stringify([...u, i])); } catch (e) {} return i; };
  // Extra games draw on quotes fetched from Wikiquote, skipping any already played
  function newQuote() { let u = []; try { u = JSON.parse(localStorage.getItem('ss.quoted') || '[]'); } catch (e) {} for (let i = 0; i < 40; i++) { const q = root.Live.deal('quote'); if (!q) return null; if (u.includes(q[0].slice(0, 24))) continue; try { localStorage.setItem('ss.quoted', JSON.stringify([...u, q[0].slice(0, 24)].slice(-1500))); } catch (e) {} return q; } return null; }
  const crypt = {
    name: 'Cryptogram', topic: 'Famous quotes', how: 'Every letter stands for another letter throughout. Crack the code to read the quote.', color: '#d7e04a', art: 'X=E',
    make(r, lv, date) {
      const { pick, shuf } = tools(r), [y, m, d] = (date || '1970-1-1').split('-').map(Number), n = QUOTES.length, hd = HD(date), [text, by] = hd ? hd.quotes[date ? (Math.round(Date.UTC(y, m - 1, d) / 864e5) + y) % hd.quotes.length : Math.floor(Math.random() * hd.quotes.length)] : !date && root.Live && Math.random() < .85 && newQuote() || QUOTES[date ? ORDER[(Math.round(Date.UTC(y, m - 1, d) / 864e5) % n + n) % n] : unseen(pick)];
      let c; do c = shuf(AZ); while (c.some((x, i) => x === AZ[i])); const key = Object.fromEntries(AZ.map((x, i) => [x, c[i]])), used = [...new Set(text.toLowerCase().match(/[a-z]/g))];
      return { text, by, key, given: shuf(used).slice(0, lv < 3 ? 4 : lv < 5 ? 2 : 0), showBy: lv < 5 };
    },
    mount(el, z, ui) {
      const flat = [...z.text.toLowerCase()].filter(x => /[a-z]/.test(x)), code = flat.map(x => z.key[x]), real = Object.fromEntries(AZ.map(x => [z.key[x], x])), g = {}, lock = new Set(z.given.map(x => z.key[x])); lock.forEach(c => g[c] = real[c]);
      let k = code.findIndex(c => !g[c]), n = 0, over = false; const count = code.reduce((o, c) => (o[c] = (o[c] || 0) + 1, o), {});
      h(el, `<div class="cg">${z.text.split(' ').map(w => `<span>${[...w].map(l => /[a-z]/i.test(l) ? `<button data-i="${n++}"><b></b><small></small></button>` : `<i>${l}</i>`).join('')}</span>`).join('')}</div><p class="by">${z.showBy ? z.by : '&nbsp;'}</p><p class="left"></p><div class="keys"></div>`);
      const cells = [...el.querySelectorAll('.cg [data-i]')], draw = () => { cells.forEach((b, i) => { const c = code[i]; b.firstChild.textContent = (g[c] || '').toUpperCase(); b.lastChild.textContent = c.toUpperCase(); b.className = (over ? '' : i === k ? 'cur' : c === code[k] ? 'same' : '') + (lock.has(c) ? ' given' : ''); b.setAttribute('aria-label', `Code ${c.toUpperCase()}, ${g[c] ? 'guess ' + g[c].toUpperCase() : 'empty'}`); }); const vals = Object.values(g); el.querySelectorAll('[data-key]').forEach(b => b.classList.toggle('used', vals.includes(b.dataset.key))); el.querySelector('.left').textContent = over ? '' : `${code[k].toUpperCase()} appears ${count[code[k]] === 1 ? 'once' : count[code[k]] + ' times'}`; };
      const next = () => { for (let s = 1; s <= code.length; s++) { const j = (k + s) % code.length; if (!g[code[j]]) { k = j; cells[k].scrollIntoView({ block: 'nearest' }); return; } } };
      const test = () => { if (code.every(c => g[c] === real[c])) { over = true; el.querySelector('.by').textContent = z.by; draw(); ui.done(); } else { if (code.every(c => g[c])) ui.say('Every letter is filled, but something is off. Hint clears wrong letters.'); draw(); } };
      ui.keys(el.querySelector('.keys'), x => { if (over) return; const c = code[k]; if (x === '⌫') { if (!lock.has(c)) delete g[c]; return draw(); } if (lock.has(c)) { next(); return draw(); } const o = Object.keys(g).find(q => g[q] === x); if (o && lock.has(o)) return ui.say(`${x.toUpperCase()} is already placed.`); if (o) delete g[o]; g[c] = x; next(); test(); });
      el.querySelector('.cg').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b && !over) { k = +b.dataset.i; draw(); } });
      draw(); return { save: () => ({ g, l: [...lock], k }), load(s) { Object.keys(g).forEach(c => delete g[c]); Object.assign(g, s.g); s.l.forEach(c => lock.add(c)); k = s.k; draw(); }, hint() { const bad = Object.keys(g).filter(c => g[c] !== real[c]); if (bad.length) { bad.forEach(c => delete g[c]); ui.say(`Cleared ${bad.length} wrong ${bad.length === 1 ? 'letter' : 'letters'}.`); } else { const c = g[code[k]] ? code.find(c => !g[c]) : code[k]; g[c] = real[c]; lock.add(c); next(); } test(); }, solve() { code.forEach(c => g[c] = real[c]); test(); } };
    }
  };

  /* ---------- Color Drift ---------- */
  // Colors are blended in OKLab, where equal steps look equally far apart
  const rgb = ([L, a, b]) => { const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(v => v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055); };
  const oklab = c => { const [R, G, B] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), l = Math.cbrt(.4122214708 * R + .5363325363 * G + .0514459929 * B), m = Math.cbrt(.2119034982 * R + .6806995451 * G + .1073969566 * B), s = Math.cbrt(.0883024619 * R + .2817188376 * G + .6299787005 * B); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; };
  const drift = {
    name: 'Color Drift', topic: 'Color gradient', how: 'Swap tiles until the colors blend smoothly in every direction. Dotted tiles are already in place.', color: '#dfe2e6', art: '▦',
    make(r, lv, date) {
      const hd = HD(date), { shuf } = tools(r), [W, H] = lv < 3 ? [4, 5] : lv < 5 ? [5, 6] : [6, 7], gap = lv < 3 ? .055 : lv < 5 ? .042 : .034, N = W * H; let tries = 0;
      for (;;) {
        const own = hd && ++tries < 400 ? shuf(hd.grad).slice(0, 4).map(c => oklab(c).map((v, i) => v + (r() - .5) * (i ? .05 : .16))) : null, h0 = r() * 6.283, way = r() < .5 ? 1 : -1, C = own || [0, 1, 3, 2].map(i => { const t = h0 + way * i * (.7 + r() * .9), c = .06 + r() * .13; return [.42 + r() * .5, c * Math.cos(t), c * Math.sin(t)]; });
        const lab = Array.from({ length: N }, (_, i) => { const x = i % W / (W - 1), y = (i / W | 0) / (H - 1); return [0, 1, 2].map(k => (C[0][k] * (1 - x) + C[1][k] * x) * (1 - y) + (C[2][k] * (1 - x) + C[3][k] * x) * y); });
        const px = lab.map(rgb); if (px.some(p => p.some(v => v < 0 || v > 1)) || lab.some((a, i) => lab.some((b, j) => j > i && Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < gap))) continue;
        const corner = [0, W - 1, N - W, N - 1], rest = [...Array(N).keys()].filter(i => !corner.includes(i)), pins = [...corner, ...shuf(rest).slice(0, lv < 5 ? 3 : 1)], free = rest.filter(i => !pins.includes(i));
        let now; do { const s = shuf(free); now = [...Array(N).keys()]; free.forEach((i, k) => now[i] = s[k]); } while (free.filter(i => now[i] === i).length > 2);
        return { W, H, col: px.map(p => `rgb(${p.map(v => Math.round(v * 255)).join(',')})`), pins, now };
      }
    },
    mount(el, z, ui) {
      const now = z.now.slice(), pin = new Set(z.pins); let sel = -1, moves = 0, from = -1, to = -1, over = false;
      h(el, `<div class="cd" style="grid-template-columns:repeat(${z.W},1fr);--w:${z.W}">${now.map((_, i) => `<button data-i="${i}" aria-label="Row ${(i / z.W | 0) + 1}, column ${i % z.W + 1}"></button>`).join('')}</div><p class="left"></p>`);
      const cells = [...el.querySelectorAll('[data-i]')], draw = () => { cells.forEach((b, i) => { b.style.background = z.col[now[i]]; b.className = (pin.has(i) && !over ? 'pin' : '') + (sel === i ? ' cur' : ''); }); el.querySelector('.left').textContent = `${moves} ${moves === 1 ? 'swap' : 'swaps'} made`; };
      const swap = (i, j) => { [now[i], now[j]] = [now[j], now[i]]; moves++; sel = -1; if (now.every((c, k) => c === k)) { over = true; draw(); ui.done(`in ${moves} ${moves === 1 ? 'swap' : 'swaps'}`); } else draw(); };
      const act = i => { if (over) return; if (pin.has(i)) return ui.say('That tile is already in place.'); if (sel < 0) sel = i; else if (sel === i) sel = -1; else return swap(sel, i); draw(); };
      drag(el.querySelector('.cd'), i => { from = to = i; }, i => { to = i; }, () => { if (from === to) act(from); else if (!over && !pin.has(from) && !pin.has(to)) swap(from, to); });
      el.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b && !e.detail) act(+b.dataset.i); }); // keyboard
      draw(); return { save: () => ({ n: now, p: [...pin], m: moves }), load(s) { s.n.forEach((x, i) => now[i] = x); s.p.forEach(i => pin.add(i)); moves = s.m; draw(); }, hint() { if (over) return; const i = now.findIndex((c, k) => c !== k); pin.add(i); swap(i, now.indexOf(i)); if (!over) ui.say('One tile is now locked in place.'); }, solve() { now.forEach((_, i) => now[i] = i); over = true; draw(); ui.done(); } };
    }
  };

  /* ---------- Ricochet ---------- */
  const FULL = new Set(), KNOWN = new Set(); { let p = ''; for (const m of root.Words.all.matchAll(/([A-N])([a-z]+)(\.?)/g)) { FULL.add(p = p.slice(0, m[1].charCodeAt(0) - 65) + m[2]); if (m[3]) KNOWN.add(p); } }
  const mask = w => [...w].reduce((m, c) => m | 1 << c.charCodeAt(0) - 97, 0), SEED = root.Words.seed.split(' ').map(w => ({ w, m: mask(w) })), STARTS = {}; for (const x of SEED) (STARTS[x.w[0]] = STARTS[x.w[0]] || []).push(x);
  const RARE = mask('jqxz'), VOWELS = mask('aeiou'), checked = {};
  // For words missing from the built-in list: ask an online dictionary, names excluded
  async function lookUp(w) {
    if (w in checked) return checked[w]; const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 4000);
    try { const r = await fetch(`https://api.datamuse.com/words?sp=${w}&md=dp&max=1`, { signal: ctl.signal, credentials: 'omit' }), x = (await r.json())[0]; return checked[w] = !!(x && x.word === w && x.defs && !(x.tags || []).includes('prop') && !/[A-Z]/.test(x.defHeadword || '') && !/abbreviation|initialism|misspelling|surname/i.test(x.defs[0])); } catch (e) { return false; } finally { clearTimeout(t); }
  }
  const PAIRED = {}, festive = hd => { const o = []; for (const { w } of hd.w) { if (w.length < 4 || /(.)\1/.test(w) || !FULL.has(w)) continue; const x = { w, m: mask(w) }; for (const b of STARTS[w[w.length - 1]] || []) if (b.w !== w && bits(x.m | b.m) === 12) o.push([x, b]); for (const b of SEED) if (b.w !== w && b.w[b.w.length - 1] === w[0] && bits(x.m | b.m) === 12) o.push([b, x]); } const by = {}; o.forEach(q => { const k = hd.w.some(x => x.w === q[0].w) ? q[0].w : q[1].w; (by[k] = by[k] || []).push(q); }); return Object.values(by).flatMap(a => tools(seeded(hd.id)).some(a, 12)); };
  const ricochet = {
    name: 'Ricochet', topic: 'Like Letter Boxed', how: 'Use every letter. Each word starts with the last letter of the one before, and two letters in a row must come from different sides.', color: '#a6ec8a', art: '◇',
    make(r, lv, date) {
      const { pick, shuf } = tools(r), hd = HD(date), duo = hd ? PAIRED[hd.id] || (PAIRED[hd.id] = festive(hd)) : []; let tries = 0;
      for (;;) {
        const own = duo.length && ++tries < 40 ? pick(duo) : null, a = own ? own[0] : pick(SEED), end = a.w[a.w.length - 1], fits = own ? [own[1]] : (STARTS[end] || []).filter(b => bits(a.m | b.m) === 12 && b.w !== a.w); if (!fits.length) continue;
        const b = pick(fits), all = a.m | b.m; if (bits(all & RARE) > 1 || bits(all & VOWELS) < 3) continue;
        // Share the letters out so that neither word repeats a side
        const ls = shuf([...'abcdefghijklmnopqrstuvwxyz'].filter((_, i) => all >> i & 1)), foe = {}; for (const w of [a.w, b.w]) for (let i = 1; i < w.length; i++) { (foe[w[i]] = foe[w[i]] || new Set()).add(w[i - 1]); (foe[w[i - 1]] = foe[w[i - 1]] || new Set()).add(w[i]); }
        ls.sort((x, y) => foe[y].size - foe[x].size); const side = [[], [], [], []]; let steps = 0;
        const put = i => { if (i === 12) return true; if (++steps > 3000) return false; for (const s of shuf([0, 1, 2, 3])) if (side[s].length < 3 && !side[s].some(x => foe[ls[i]].has(x))) { side[s].push(ls[i]); if (put(i + 1)) return true; side[s].pop(); } return false; };
        if (put(0)) return { side: side.map(s => shuf(s)), best: [a.w, b.w], par: lv < 3 ? 6 : lv < 5 ? 5 : 4 };
      }
    },
    mount(el, z, ui) {
      const L = z.side.flat(), at = c => L.indexOf(c), T = [90, 150, 210], XY = L.map((_, i) => { const t = T[i % 3], s = i / 3 | 0; return s === 0 ? [t, 50] : s === 1 ? [250, t] : s === 2 ? [t, 250] : [50, t]; }), OUT = XY.map(([x, y]) => [x === 50 ? 21 : x === 250 ? 279 : x, y === 50 ? 21 : y === 250 ? 279 : y]);
      const words = [], sols = []; let cur = [], busy = false, over = false, hints = 0, shown = false;
      h(el, `<p class="trace" aria-live="polite"></p><p class="left"></p><div class="rc"><svg viewBox="0 0 300 300" aria-hidden="true"></svg>${L.map((c, i) => `<button data-i="${i}" style="left:${OUT[i][0] / 3}%;top:${OUT[i][1] / 3}%">${c.toUpperCase()}</button>`).join('')}</div><div class="btns"></div><div class="sols"></div>`);
      const seg = p => p.slice(1).map((b, i) => `M${XY[p[i]]}L${XY[b]}`).join(''), idx = w => [...w].map(at), text = () => cur.map(i => L[i]).join('');
      const draw = () => {
        const used = new Set(words.flatMap(idx)), live = new Set(cur), last = cur[cur.length - 1];
        el.querySelector('svg').innerHTML = `<rect x="50" y="50" width="200" height="200" rx="6" fill="#fff" stroke="#0a0a0a" stroke-width="4"/>` + words.map(w => `<path d="${seg(idx(w))}" fill="none" stroke="#7fc963" stroke-width="4" stroke-linecap="round"/>`).join('') + (cur.length > 1 ? `<path d="${seg(cur)}" fill="none" stroke="#0a0a0a" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 8"/>` : '') + XY.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="8" fill="${i === last && !over ? '#ff7fab' : used.has(i) || live.has(i) ? '#0a0a0a' : '#fff'}" stroke="#0a0a0a" stroke-width="3"/>`).join('');
        el.querySelectorAll('[data-i]').forEach((b, i) => { b.className = (i === last && !over ? 'cur' : used.has(i) || live.has(i) ? 'used' : ''); b.setAttribute('aria-label', L[i].toUpperCase() + (used.has(i) ? ', used' : '') + `, side ${(i / 3 | 0) + 1}`); });
        el.querySelector('.trace').textContent = over ? `${words.length} ${words.length === 1 ? 'word' : 'words'}` : text().toUpperCase() || '\u00a0';
        el.querySelector('.left').textContent = over ? words.map(cap).join(' – ') : words.length ? `${words.map(cap).join(' – ')} · ${12 - used.size} to go` : `Try to finish in ${z.par} words or fewer`;
      };
      const add = i => { if (over || busy) return; const p = cur[cur.length - 1]; if (p === undefined || (p / 3 | 0) !== (i / 3 | 0)) { cur.push(i); draw(); } else ui.say(p === i ? 'A letter cannot follow itself.' : `${L[p].toUpperCase()} and ${L[i].toUpperCase()} are on the same side.`); };
      const del = () => { if (over || busy) return; if (words.length && cur.length === 1) cur = idx(words.pop()); else cur.pop(); draw(); };
      const least = () => Math.min(...sols.map(s => s.length)), way = s => s.map(cap).join(' – ');
      const bar = () => { el.querySelector('.btns').innerHTML = over ? `<button class="go" data-a="more">${least() > 2 && !shown ? 'Try for fewer words' : 'Find another answer'}</button>${least() > 2 && !shown ? '<button class="go ln" data-a="show">Show a two-word answer</button>' : ''}` : '<button class="go ln" data-a="del">Delete</button><button class="go ln" data-a="new">Start over</button><button class="go" data-a="go">Enter</button>'; el.querySelector('.sols').innerHTML = (sols.length > 1 || sols.length && !over ? `<b>Your answers</b>${sols.map(s => `<span>${way(s)}</span>`).join('')}` : '') + (shown ? `<b>It can be done in two</b><span>${way(z.best)}</span>` : ''); };
      const again = () => { over = false; words.length = 0; cur = []; ui.resume(); bar(); draw(); ui.say(least() > 2 ? `Your best is ${least()} words. Two is possible.` : 'Can you find a different answer?'); };
      const accept = w => { words.push(w); cur = [at(w[w.length - 1])]; if (new Set(words.join('')).size === 12) { over = true; cur = []; const n = words.length, was = sols.length ? least() : 99, dup = sols.some(s => s.join() === words.join()); if (!dup) sols.push(words.slice()); draw(); bar(); ui.goal(`in ${n} ${n === 1 ? 'word' : 'words'}` + (n <= z.par ? n <= 2 ? ', which is as good as it gets' : `, inside the goal of ${z.par}` : `. The goal was ${z.par}`), { again: dup ? 'You already found that answer.' : n < was ? `${n} ${n === 1 ? 'word' : 'words'}, your best yet!` : `Another answer, in ${n} words.` }); } else { ui.say(`${cap(w)} counts.`); draw(); } };
      const enter = async () => {
        if (over || busy) return; const w = text(); if (w.length < 3) return ui.say('Words need at least three letters.'); if (words.includes(w)) return ui.say('You already used that word.');
        if (FULL.has(w)) return accept(w); busy = true; ui.say(`Checking ${cap(w)}…`); const ok = await lookUp(w); busy = false; if (over || !el.isConnected) return; if (ok) accept(w); else ui.say(`${cap(w)} is not in the word list.`);
      };
      ui.keys(document.createElement('div'), c => { if (c === '⌫') return del(); const i = at(c); if (i >= 0) add(i); else ui.say(`There is no ${c.toUpperCase()} in this square.`); });
      el.addEventListener('click', e => { const b = e.target.closest('[data-i]'), a = e.target.closest('[data-a]'); if (b) add(+b.dataset.i); else if (a && a.dataset.a === 'go') enter(); else if (a && a.dataset.a === 'del') del(); else if (a && a.dataset.a === 'more') again(); else if (a && a.dataset.a === 'show') { shown = true; bar(); } else if (a && !over && !busy) { words.length = 0; cur = []; draw(); ui.say('Fresh start.'); } });
      bar(); draw(); return { enter, save: () => ({ w: words, c: cur, s: sols, h: hints, x: shown }), load(s) { words.push(...s.w); cur = s.c; sols.push(...s.s); hints = s.h; shown = s.x; bar(); draw(); }, hint() {
        if (over || busy) return; hints++; const [a, b] = z.best; if (hints === 1) return ui.say(`Two words can do it. The first has ${a.length} letters and starts with ${a[0].toUpperCase()}.`);
        if (hints === 2) return ui.say(`The second has ${b.length} letters. The first begins ${a.slice(0, 3).toUpperCase()}.`); if (words[0] !== a) { words.length = 0; accept(a); return ui.say(`The first word is ${cap(a)}. Your turn to finish.`); } words.length = 1; accept(b);
      }, solve() { words.length = 0; z.best.forEach(accept); } };
    }
  };

  /* ---------- Hunch ---------- */
  const DAY = date => { const [y, m, d] = date.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); }, FIVES = root.Words.five.split(' '), DEAL = tools(seeded('hunch')).shuf(FIVES), wrap = (i, n) => (i % n + n) % n;
  // Green first, then yellow for as many copies as are left
  const score = (g, a) => { const o = Array(5).fill(1), left = {}; [...a].forEach((c, i) => { if (g[i] === c) o[i] = 3; else left[c] = (left[c] || 0) + 1; }); [...g].forEach((c, i) => { if (o[i] === 1 && left[c] > 0) { left[c]--; o[i] = 2; } }); return o; };
  const guess = {
    name: 'Hunch', topic: 'Like Wordle', how: 'Guess the five-letter word. Green is in place, yellow is in the word but elsewhere. Four at once is the hard version.', color: '#ffc58a', art: '?',
    make(r, lv, date) {
      const hd = HD(date); if (hd && date) { const l = tools(seeded(hd.id + date.slice(0, 4))).shuf(lens(hd.five, 5)), d = DAY(date), one = l[d % l.length], rest = l.filter(w => w !== one); return { sets: [[one], [0, 1, 2, 3].map(k => rest[wrap(d * 4 + k, rest.length)])] }; }
      if (!date) { const w = tools(r).some(hd ? lens(hd.five, 5) : FIVES, 5); return { sets: [[w[0]], w.slice(1)] }; }
      const d = DAY(date), n = DEAL.length, half = n >> 1; return { sets: [[DEAL[wrap(d, n)]], [0, 1, 2, 3].map(k => DEAL[wrap(d * 4 + k + half, n)])] };
    },
    mount(el, z, ui) {
      const done = new Set(); const set = {}; let four = 0, ans, tries, max, cur, busy = false, over = false, told;
      const pack = () => { if (tries) set[four] = over ? undefined : { t: tries, c: cur, h: [...told] }; };
      const reset = f => { pack(); four = f; ans = z.sets[f]; const o = set[f] || { t: [], c: '', h: [] }; tries = o.t; max = f ? 9 : 6; cur = o.c; told = new Set(o.h); over = false; build(); if (done.size) el.querySelector('.seg').remove(); };
      const solved = k => tries.indexOf(ans[k]);
      const build = () => { h(el, `<div class="seg"><button data-m="0" aria-pressed="${!four}">One word</button><button data-m="1" aria-pressed="${!!four}">Four at once</button></div><div class="hq${four ? ' four' : ''}">${ans.map(() => `<div>${'<i></i>'.repeat(max * 5)}</div>`).join('')}</div><p class="left"></p><div class="keys"></div>`); const kb = el.querySelector('.keys'); ui.keys(kb, key); kb.lastChild.insertAdjacentHTML('afterbegin', '<button class="ent" data-a="go">Enter</button>'); draw(); };
      const COL = ['#fff', '#ffffff55', '#ffe14d', '#45cf80'];
      const draw = () => {
        const boards = el.querySelectorAll('.hq > div'), best = ans.map(() => ({}));
        ans.forEach((a, k) => { const end = solved(k), rows = end < 0 ? tries : tries.slice(0, end + 1), cells = boards[k].children; boards[k].className = end >= 0 ? 'won' : ''; boards[k].setAttribute('aria-label', rows.map(g => g + ' ' + score(g, a).map(x => ['', 'no', 'elsewhere', 'yes'][x]).join(' ')).join('. ')); for (let y = 0; y < max; y++) { const g = rows[y] || (y === tries.length && end < 0 && !over ? cur : ''), s = rows[y] ? score(rows[y], a) : null; for (let x = 0; x < 5; x++) { const c = cells[y * 5 + x]; c.textContent = (g[x] || '').toUpperCase(); c.className = s ? 's' + s[x] : g[x] ? 'on' : ''; if (s) best[k][g[x]] = Math.max(best[k][g[x]] || 0, s[x]); } } });
        // Each key shows its state on every board: one color, or four quarters in board order
        el.querySelectorAll('[data-key]').forEach(b => { const c = b.dataset.key, v = ans.map((_, k) => solved(k) >= 0 ? 1 : best[k][c] || 0), gone = v.every(x => x === 1); b.style.background = c === '⌫' ? '' : gone ? '#0002' : four ? `conic-gradient(${[1, 3, 2, 0].map((k, i) => `${COL[v[k]]} ${i * 25}% ${i * 25 + 25}%`).join(',')})` : COL[v[0]]; b.style.color = c === '⌫' ? '' : '#0a0a0a'; b.style.opacity = gone && c !== '⌫' ? .45 : ''; });
        el.querySelector('.left').textContent = over ? '' : `${max - tries.length} ${max - tries.length === 1 ? 'guess' : 'guesses'} left` + (four ? `, ${ans.filter((_, k) => solved(k) < 0).length} words to find` : '');
      };
      const play = w => { tries.push(w); cur = ''; if (ans.every((_, k) => solved(k) >= 0)) { const n = `${tries.length} ${tries.length === 1 ? 'guess' : 'guesses'}`; finish(); more(); ui.goal(`in ${n}`, { again: `${four ? 'All four' : 'Got it'}, in ${n}. That is both boards.` }); } else if (tries.length >= max) { finish(); const miss = ans.filter((_, k) => solved(k) < 0); el.insertAdjacentHTML('beforeend', `<p>${miss.length > 1 ? 'The words were' : 'The word was'} <b>${miss.map(cap).join(', ')}</b></p>`); more(); ui.lost(true); } else { ui.say(tries.length === 1 && !four ? 'Green is in place. Yellow belongs elsewhere.' : ''); draw(); } };
      const more = () => { if (done.size < 2) el.insertAdjacentHTML('beforeend', `<div class="btns"><button class="go" data-a="next">${four ? 'Now try one word' : 'Now try four at once'}</button></div>`); };
      const finish = () => { over = true; done.add(four); draw(); el.querySelectorAll('.seg,.kb').forEach(x => x.remove()); };
      const enter = async () => { if (over || busy) return; const w = cur; if (w.length < 5) return ui.say('Five letters, please.'); if (tries.includes(w)) return ui.say('You already tried that.'); if (FULL.has(w) || ans.includes(w)) return play(w); busy = true; ui.say(`Checking ${cap(w)}…`); const ok = await lookUp(w); busy = false; if (!el.isConnected || over) return; if (ok) play(w); else ui.say(`${cap(w)} is not in the word list.`); };
      const key = c => { if (over || busy) return; if (c === '⌫') cur = cur.slice(0, -1); else if (cur.length < 5) cur += c; draw(); };
      el.addEventListener('click', e => { const m = e.target.closest('[data-m]'); if (e.target.closest('[data-a=next]')) { ui.resume(); reset(1 - four); ui.say(four ? 'Every guess counts on all four boards.' : 'One word, six guesses.'); } else if (e.target.closest('[data-a=go]')) enter(); else if (m && !over && !busy && +m.dataset.m !== four) reset(+m.dataset.m); });
      reset(0);
      return { enter, save() { pack(); return { f: four, s: set, d: [...done] }; }, load(s) { Object.assign(set, s.s); s.d.forEach(f => done.add(f)); tries = null; reset(s.f); }, hint() { if (over) return; const k = ans.findIndex((_, i) => solved(i) < 0), a = ans[k], known = new Set(tries.flatMap(g => [...g].map((c, i) => c === a[i] ? i : -1))), i = [2, 0, 4, 1, 3].find(i => !known.has(i) && !told.has(k + '-' + i)); if (i === undefined) return ui.say('You have every letter now.'); told.add(k + '-' + i); ui.say(`Letter ${i + 1}${four ? ` of word ${k + 1}` : ''} is ${a[i].toUpperCase()}.`); }, solve() { ans.forEach(a => over || tries.includes(a) || play(a)); }, four: () => reset(1) };
    }
  };

  /* ---------- Petals ---------- */
  // Real words that most people only know as names. In Petals they count as a bonus, so nobody has to guess them
  const NAMES = new Set('aaron abel adam africa african alabama alan albert alec alex alfred allen amanda amelia america american andrea andrew andy angela anna anne annie arnold arthur barry bella benny berlin bernard bert bertha betty bianca billie bobby brenda brian bruce bryan cain california canada canadian carl carla carlo carmen caroline carrie catherine cecil celia charlie chile chloe claire clara clyde coco cole colin connie craig cuba cuban cynthia dana daniel danny dante darren dave david davy debbie della denny derek diana diane dick dina donald donna dora doreen doug dylan eddie edgar edith edward egypt eileen elaine elena ella ellen ellie elliot emma england enid eric erik erin ernie ethan eugene europe european eva evan felix fiona florida france fred freddie gary geneva george georgia gerald german germany gina glenda gloria gordon greg gwen hank hannah harold harry havana helen henry herbert howard hugh ian india indian indiana iowa iran irani iraq iraqi ireland irene irma israel italian italy ivan jackie jacob jake jamie jane janet japan jared jeanie jeff jenna jenny jeremy jerry jill jimmy joan joel joey john johnny jordan judy julia julian julie kara karen karin karl kate kathy katie kay keith kelly kenny kent kenya kevin korea korean kurt kyle lana lange lara larry laura lauren leah leila lena lenny leo leon leonard lionel lloyd logan lola london lorna lorraine louie louise lucy luke lydia lynn mabel madeline maine mandy manny marc marcia marco margaret maria marie marilyn marion martha martin marvin mary matt maude maureen maya megan melvin micah michael mike milan milo mimi minnie molly mona monica montana morgan nadia nancy naomi natalie nathan neil nell nelly nevada nick nina noah nora norma norman ohio oliver olivia oregon oscar otto owen pamela paris patrick paul paula pauline perry peru pete peter phil rachel ralph raymond rebecca regina rene rhonda rick ricky rita robert rocco roger roland roman rome romeo ronald ronnie rory roxanne rubin rudy ruth ryan sally sean sonia tamara tania tara teddy teresa terry thelma theo tiffany tina todd tommy tony tracy trevor troy turin tyler utah vera vicky victoria vincent virginia vivian walter wanda wayne wendy william willie wilma york yvonne zoe'.split(' '));
  let LONG = null; const longs = () => LONG || (LONG = [...FULL].filter(w => w.length > 3 && !w.includes('s')).map(w => ({ w, m: mask(w), f: KNOWN.has(w) })).filter(x => bits(x.m) < 8));
  const store = v => { try { if (v) localStorage.setItem('ss.hunt', JSON.stringify(v)); return JSON.parse(localStorage.getItem('ss.hunt') || '{}'); } catch (e) { return {}; } };
  const hunt = {
    name: 'Petals', topic: 'Like Spelling Bee', steady: true, how: 'Make words of four or more letters. Always use the middle one. Letters can repeat.', color: '#ff9c8f', art: '✿',
    make(r, lv, date) {
      const { pick, shuf } = tools(r), all = longs(), full = all.filter(x => x.f && bits(x.m) === 7 && x.w.length < 12), hd = HD(date), hol = hd ? hd.w.filter(x => x.w.length > 3).map(x => mask(x.w)).filter(m => bits(m) < 8) : [], rich = hd ? [...new Set([...full.filter(x => hd.w.some(q => q.w === x.w)).map(x => x.m), ...Array.from({ length: 260 }, () => pick(full).m)])].map(m => [hol.filter(q => !(q & ~m)).length, m]).sort((a, b) => b[0] - a[0]).slice(0, 14).map(x => x[1]) : []; let tries = 0;
      for (;;) {
        const m = rich.length && ++tries < 30 ? pick(rich) : pick(full).m, ls = shuf([...'abcdefghijklmnopqrstuvwxyz'].filter((_, i) => m >> i & 1)), pool = all.filter(x => !(x.m & ~m));
        for (const mid of ls) { const c = mask(mid), ok = pool.filter(x => x.m & c), easy = ok.filter(x => x.f), pts = easy.reduce((n, x) => n + points(x.w), 0); if (easy.length < 16 || easy.length > 60 || pts < 50) continue; return { mid, out: ls.filter(l => l !== mid), words: ok.map(x => x.w), easy: easy.map(x => x.w), goal: Math.min(90, Math.round(pts * (lv < 3 ? .4 : lv < 5 ? .5 : .6))), date: date && hd ? date + '~' + hd.id : date }; }
      }
    },
    mount(el, z, ui) {
      const ok = new Set(z.words), list = z.easy.filter(w => !NAMES.has(w)).sort(), all = list.reduce((n, w) => n + points(w), 0), saved = z.date && store()[z.date] || !z.date && ui.saved || { w: [], t: 0 }, got = saved.w.slice(), peek = saved.p || {}, LV = ['Seed', 'Sprout', 'Leaf', 'Bud', 'Bloom', 'Bouquet', 'Whole garden'], AT = [0, .25, .5, .75, 1].map(k => Math.ceil(z.goal * k)).concat(Math.ceil((z.goal + all) / 2));
      let out = z.out.slice(), cur = '', over = false, busy = false, won = false, shown = !!saved.x, sel = -1, sure = false, fresh = '';
      const sum = () => got.reduce((n, w) => n + points(w), 0), hidden = () => list.filter(w => !got.includes(w)), seven = w => bits(mask(w)) === 7, plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
      h(el, `<p class="trace" aria-live="polite"></p><div class="hb fl"><button class="mid" data-l="${z.mid}">${z.mid.toUpperCase()}</button>${out.map((_, i) => `<button data-o="${i}" style="--r:${i * 60}deg;left:${50 + 32 * Math.sin(i * Math.PI / 3)}%;top:${50 - 32 * Math.cos(i * Math.PI / 3)}%"></button>`).join('')}</div><div class="btns"><button class="go ln" data-a="del">Delete</button><button class="go ln" data-a="mix" aria-label="Shuffle the petals"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.5-3.5L4 9.500M4 4v5.500h5.500M4 13a8 8 0 0 0 14.500 3.500L20 14.500M20 20v-5.500h-5.500"/></svg></button><button class="go ln" data-a="hint">Hint</button><button class="go" data-a="go">Enter</button></div><p class="left"></p><div class="meter"><i></i><b style="left:${z.goal / all * 100}%"></b></div><p class="nxt"></p><div class="foot"></div><div class="wg"></div><p class="xtra"></p><div class="btns end"></div>`);
      const $ = q => el.querySelector(q), draw = () => { el.querySelectorAll('[data-o]').forEach((b, i) => { b.dataset.l = out[i]; b.textContent = out[i].toUpperCase(); }); $('.trace').innerHTML = [...cur].map(c => c === z.mid ? `<u>${c.toUpperCase()}</u>` : c.toUpperCase()).join('') || '&nbsp;'; };
      // The grid: every common word in alphabetical order, gray until it is found
      const grid = () => {
        const s = sum(), n = list.length - hidden().length, k = n === list.length ? 6 : AT.reduce((a, p, i) => s >= p ? i : a, 0), bonus = got.filter(w => !list.includes(w)).sort();
        $('.meter i').style.width = (n === list.length ? 100 : Math.min(98, s / all * 100)) + '%'; $('.left').innerHTML = `<b>${LV[k]}</b> · ${plural(s, 'point')} · ${n} of ${list.length} words`;
        $('.nxt').textContent = k < 5 ? `${plural(AT[k + 1] - s, 'point')} to ${LV[k + 1]}${k < 4 ? k < 3 ? `, ${z.goal - s} to the goal` : ', the goal' : ''}` : k === 5 ? `${plural(list.length - n, 'word')} left for the whole garden` : 'You found every word in the grid';
        $('.wg').innerHTML = list.map((w, i) => got.includes(w) ? `<b class="${seven(w) ? 'pan' : ''}${w === fresh ? ' pop' : ''}${w.length > 10 ? ' lo' : ''}">${cap(w)}</b>` : shown ? `<b class="mis${w.length > 10 ? ' lo' : ''}">${cap(w)}</b>` : `<button data-w="${i}" class="${i === sel ? 'on' : ''}${w.length > 10 ? ' lo' : ''}" aria-label="Hidden word, ${w.length} letters${peek[w] ? ', starts with ' + w.slice(0, peek[w]).toUpperCase() : ''}">${peek[w] ? cap(w.slice(0, peek[w])) : ''}<i>${'•'.repeat(w.length - (peek[w] || 0))}</i></button>`).join('');
        $('.xtra').innerHTML = bonus.length ? `<b>${plural(bonus.length, 'bonus word')}:</b> ${bonus.map(cap).join(', ')}` : ''; $('.end').innerHTML = won && !shown && hidden().length ? `<button class="go ln" data-a="show">${sure ? 'Tap again to show them all' : 'Show the words I missed'}</button>` : ''; fresh = '';
      };
      const keep = () => { if (!z.date) return; const a = store(); a[z.date] = { w: got, t: ui.time(), p: peek, x: shown ? 1 : 0 }; Object.keys(a).sort().slice(0, -60).forEach(k => delete a[k]); store(a); };
      const stop = () => { over = true; cur = ''; el.querySelectorAll('.trace,.hb+.btns').forEach(x => x.remove()); };
      const accept = w => {
        got.push(w); cur = ''; sel = -1; sure = false; fresh = w; const p = points(w), n = plural(p, 'point'), left = hidden().length, first = !won && sum() >= z.goal; won = won || first; keep(); draw();
        if (first) { ui.goal(`full bloom with ${plural(got.length, 'word')}. Keep going, ${left} more to find`, { live: true }); keep(); } else ui.say(seven(w) ? `All seven letters! ${n}.` : list.includes(w) ? `${cap(w)}, ${n}.` : `${cap(w)} is a bonus word! ${n}.`);
        if (!left && list.includes(w)) { stop(); ui.done(`The whole garden! You found all ${list.length} words.`); } grid();
      };
      const enter = async () => { if (over || busy || !cur) return; const w = cur, no = t => { cur = ''; ui.say(t); draw(); const e = $('.hb'); e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); }; if (w.length < 4) return no('Words need at least four letters.'); if (!w.includes(z.mid)) return no(`Every word needs the middle letter, ${z.mid.toUpperCase()}.`); if (got.includes(w)) return no(`You already have ${cap(w)}.`); if (ok.has(w)) return accept(w); busy = true; ui.say(`Checking ${cap(w)}…`); const y = await lookUp(w); busy = false; if (!el.isConnected || over) return; if (y) accept(w); else no(`${cap(w)} is not in the word list.`); };
      const add = c => { if (over || busy) return; if (c === '⌫') cur = cur.slice(0, -1); else if (c === z.mid || out.includes(c)) { if (cur.length < 15) cur += c; } else return ui.say(`There is no ${c.toUpperCase()} here.`); draw(); };
      // A hint opens two letters of one word, then one more each time. It never gives away a whole word
      const open = w => { if (peek[w] >= w.length - 1) return ui.say(`${cap(w.slice(0, peek[w]))}… and just one more letter.`); peek[w] = peek[w] ? peek[w] + 1 : 2; keep(); ui.say(`${w.length} letters, starting with ${w.slice(0, peek[w]).toUpperCase()}.`); grid(); };
      const hint = () => { if (over || busy) return; if (sel >= 0) return open(list[sel]); const o = hidden().filter(w => !(peek[w] >= w.length - 1)), low = Math.min(...o.map(w => peek[w] || 0)), pickFrom = o.filter(w => (peek[w] || 0) === low); if (!o.length) return ui.say('Every hidden word is one letter from done.'); open(pickFrom[Math.random() * pickFrom.length | 0]); };
      ui.keys(document.createElement('div'), add);
      el.addEventListener('click', e => {
        const l = e.target.closest('[data-l]'), a = e.target.closest('[data-a]'), w = e.target.closest('[data-w]'), k = a && a.dataset.a; if (e.detail && document.activeElement && el.contains(document.activeElement)) document.activeElement.blur(); // so Enter submits the word
        if (l) add(l.dataset.l); else if (w) { const i = +w.dataset.w; if (i === sel) return open(list[i]); sel = i; ui.say(`${list[i].length} letters. Tap it again for a hint.`); grid(); const b = $(`[data-w="${i}"]`); if (!e.detail && b) b.focus(); } else if (k === 'go') enter(); else if (k === 'del') add('⌫'); else if (k === 'hint') hint(); else if (k === 'mix') { out = K.shuf(out); draw(); }
        else if (k === 'show') { if (!sure) { sure = true; return grid(); } shown = true; keep(); const n = hidden().length; stop(); grid(); ui.done(`You found ${list.length - n} of ${list.length} words. The other ${n === 1 ? 'one is' : n + ' are'} outlined.`); }
      });
      won = sum() >= z.goal; draw(); if (shown || !hidden().length) stop(); grid(); if (won) ui.goal('', { live: true, quiet: true }); if (got.length) ui.say(over ? `You found ${list.length - hidden().length} of ${list.length} words here.` : `Welcome back. ${hidden().length} words are still hidden.`);
      return { enter, secs: saved.t, save: z.date ? null : () => ({ w: got, p: peek, x: shown ? 1 : 0 }), hint, solve() { for (const w of list) if (!over && !got.includes(w)) accept(w); } };
    }
  };
  function points(w) { return (w.length === 4 ? 1 : w.length) + (bits(mask(w)) === 7 ? 7 : 0); }

  /* ---------- Crown Court ---------- */
  const crowns = {
    name: 'Crown Court', topic: 'Like Queens', get how() { const a = PC(1), b = PC(2); return `Place one ${a} in every row, column and color. ${b[0].toUpperCase() + b.slice(1)} cannot touch, even at a corner. Tap once for a cross, twice for a ${a}.`; }, get pic() { const v = SN && SN.look(); return v ? `<circle cx="100" cy="56" r="44" fill="#fff"/><svg x="70" y="26" width="60" height="60" viewBox="0 0 24 24">${v.pic}</svg>` : ''; }, color: '#f3a8f0', art: '♛',
    make(r, lv) {
      const { pick, shuf } = tools(r), n = lv < 3 ? 7 : lv < 5 ? 8 : 9, N = n * n, R = [...Array(n).keys()], X = i => i % n, Y = i => i / n | 0;
      const nb = Array.from({ length: N }, (_, i) => [X(i) && i - 1, X(i) < n - 1 && i + 1, Y(i) && i - n, Y(i) < n - 1 && i + n].filter((v, k) => v !== false && !(v === 0 && !(k === 0 && i === 1 || k === 2 && i === n))));
      const touch = (a, b) => Math.abs(X(a) - X(b)) < 2 && Math.abs(Y(a) - Y(b)) < 2;
      const joined = (reg, k, skip) => { const c = reg.map((v, i) => i).filter(i => reg[i] === k && i !== skip); if (!c.length) return false; const seen = new Set([c[0]]), q = [c[0]]; while (q.length) for (const j of nb[q.pop()]) if (reg[j] === k && j !== skip && !seen.has(j)) { seen.add(j); q.push(j); } return seen.size === c.length; };
      // Any solution other than the intended one
      const other = (reg, sol) => { const at = []; const go = (y, cols, regs) => { if (y === n) return at.some((v, i) => v !== sol[i]); for (let x = 0; x < n; x++) { const i = y * n + x; if (cols >> x & 1 || regs >> reg[i] & 1 || y && Math.abs(X(at[y - 1]) - x) < 2) continue; at[y] = i; if (go(y + 1, cols | 1 << x, regs | 1 << reg[i])) return true; } return false; }; return go(0, 0, 0) ? at : null; };
      // Can it be worked out without guessing? A square is ruled out when a crown there would leave some line or color with no room.
      const fair = reg => { const on = Array(N).fill(true), G = [...R.map(y => R.map(x => y * n + x)), ...R.map(x => R.map(y => y * n + x)), ...R.map(k => reg.map((v, i) => i).filter(i => reg[i] === k))]; let left = N, more = true; while (more) { more = false; for (let i = 0; i < N; i++) if (on[i]) for (const g of G) if (!g.includes(i) && g.every(j => !on[j] || X(j) === X(i) || Y(j) === Y(i) || reg[j] === reg[i] || touch(i, j))) { on[i] = false; left--; more = true; break; } } return left === n; };
      for (;;) {
        let c; do c = shuf(R); while (c.some((x, i) => i && Math.abs(x - c[i - 1]) < 2));
        const sol = c.map((x, y) => y * n + x), reg = Array(N).fill(-1), w = R.map(() => .15 + r() * r()); sol.forEach((s, k) => reg[s] = k); let left = N - n;
        while (left) { const k = pick(R); if (r() > w[k]) continue; const f = []; reg.forEach((v, i) => { if (v === k) for (const j of nb[i]) if (reg[j] < 0) f.push(j); }); if (f.length) { reg[pick(f)] = k; left--; } else w[k] = .02; }
        for (let t = 0; t < 80; t++) {
          const a = other(reg, sol); if (!a) { if (R.filter(k => reg.filter(v => v === k).length === 1).length <= (lv < 5 ? 1 : 0) && fair(reg)) return { n, reg, sol }; break; }
          let done = false; for (const i of shuf(a.filter(i => !sol.includes(i)))) { const k = reg[i], to = nb[i].map(j => reg[j]).filter(v => v !== k); if (to.length && joined(reg, k, i)) { reg[i] = pick(to); done = true; break; } } if (!done) break;
        }
      }
    },
    mount(el, z, ui) {
      const { n, reg, sol } = z, N = n * n, st = Array(N).fill(0), fixed = new Set(), C = MX(['#ffb3c4', '#ffe07a', '#a5e8b8', '#a9d4ff', '#cdb8ff', '#ffb984', '#ffffff', '#8fe6e4', '#c9c9ce']), look = SN && SN.look(), crown = `<svg viewBox="0 0 24 24" aria-hidden="true" class="${look ? 'sn-pc' : ''}">${look ? look.pic : '<path d="M3.500 19 1.500 7.500l6 4L12 4l4.500 7.500 6-4L20.500 19z"/>'}</svg>`; let over = false, from = -1, moved = false, val = 1;
      const edge = i => { const o = [], x = i % n, y = i / n | 0, t = (c, s) => c && o.push(s); t(x === n - 1 ? 0 : reg[i + 1] !== reg[i], 'inset -2px 0 #0a0a0a'); t(x && reg[i - 1] !== reg[i], 'inset 2px 0 #0a0a0a'); t(y && reg[i - n] !== reg[i], 'inset 0 2px #0a0a0a'); t(y === n - 1 ? 0 : reg[i + n] !== reg[i], 'inset 0 -2px #0a0a0a'); return [...o, 'inset 0 0 0 .5px #0006'].join(','); };
      h(el, `<div class="qn" style="grid-template-columns:repeat(${n},1fr);--w:${n}">${reg.map((k, i) => `<button data-i="${i}" style="background:${C[k]};box-shadow:${edge(i)}"></button>`).join('')}</div><p class="left"></p><div class="btns"><button class="go ln" data-a="clear">Clear</button></div>`);
      const cells = [...el.querySelectorAll('[data-i]')], put = () => st.map((v, i) => i).filter(i => st[i] === 2), clash = (a, b) => a !== b && (a % n === b % n || (a / n | 0) === (b / n | 0) || reg[a] === reg[b] || Math.abs(a % n - b % n) < 2 && Math.abs((a / n | 0) - (b / n | 0)) < 2);
      const draw = () => { const p = put(), bad = new Set(p.filter(a => p.some(b => clash(a, b)))); cells.forEach((b, i) => { const v = st[i]; if (b.dataset.v !== String(v)) { b.dataset.v = v; b.innerHTML = v === 2 ? crown : v ? '×' : ''; } b.className = bad.has(i) ? 'bad' : fixed.has(i) ? 'fix' : ''; b.setAttribute('aria-label', `Row ${(i / n | 0) + 1}, column ${i % n + 1}, color ${reg[i] + 1}${v === 2 ? ', ' + PC(1) : v ? ', crossed out' : ''}`); }); el.querySelector('.left').textContent = `${p.length} of ${n} ${PC(2)}` + (bad.size ? '. Some of them clash.' : ''); if (!over && p.length === n && !bad.size) { over = true; el.querySelector('.btns').remove(); ui.done(); } };
      const tap = i => { if (over || fixed.has(i)) return; st[i] = (st[i] + 1) % 3; draw(); };
      drag(el.querySelector('.qn'), i => { from = i; moved = false; }, i => { if (over || i === from && !moved) return; if (!moved) { moved = true; val = st[from] === 1 ? 0 : 1; if (st[from] !== 2) st[from] = val; } if (st[i] !== 2) st[i] = val; draw(); }, () => { if (!moved) tap(from); });
      el.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b && !e.detail) tap(+b.dataset.i); if (e.target.closest('[data-a]') && !over) { st.forEach((_, i) => { if (!fixed.has(i)) st[i] = 0; }); draw(); } });
      draw(); return { save: () => ({ s: st, f: [...fixed] }), load(s) { s.s.forEach((x, i) => st[i] = x); s.f.forEach(i => fixed.add(i)); draw(); }, hint() { if (over) return; const wrong = put().filter(i => !sol.includes(i)); if (wrong.length) { wrong.forEach(i => st[i] = 1); ui.say(`${wrong.length === 1 ? `One ${PC(1)} was` : `${wrong.length} ${PC(2)} were`} in the wrong place, so I crossed ${wrong.length === 1 ? 'it' : 'them'} out.`); } else { const i = sol.find(i => st[i] !== 2); st[i] = 2; fixed.add(i); ui.say(`Here is one ${PC(1)}.`); } draw(); }, solve() { st.fill(0); sol.forEach(i => st[i] = 2); draw(); } };
    }
  };

  /* ---------- Six Pack ---------- */
  const S6 = [...Array(36).keys()], UNIT = [0, 1, 2, 3, 4, 5].flatMap(k => [S6.filter(i => (i / 6 | 0) === k), S6.filter(i => i % 6 === k), S6.filter(i => (i / 12 | 0) * 2 + (i % 6 / 3 | 0) === k)]), PEER = S6.map(i => [...new Set(UNIT.filter(u => u.includes(i)).flat())].filter(j => j !== i));
  const can = (g, i) => { let m = 126; for (const j of PEER[i]) m &= ~(1 << g[j]); return m; };
  const fills = (g, lim, order) => { let b = -1, bm = 0, bn = 9; for (let i = 0; i < 36; i++) if (!g[i]) { const m = can(g, i), n = bits(m); if (n < bn) { b = i; bm = m; bn = n; } } if (b < 0) return 1; let t = 0; for (const v of order) if (bm >> v & 1) { g[b] = v; t += fills(g, lim - t, order); if (t >= lim) return t; g[b] = 0; } return t; };
  const plainly = g0 => { const g = g0.slice(); for (let more = true; more;) { more = false; for (let i = 0; i < 36; i++) if (!g[i]) { const m = can(g, i); if (bits(m) === 1) { g[i] = 31 - Math.clz32(m); more = true; } } for (const u of UNIT) for (let v = 1; v < 7; v++) if (!u.some(i => g[i] === v)) { const o = u.filter(i => !g[i] && can(g, i) >> v & 1); if (o.length === 1) { g[o[0]] = v; more = true; } } } return !g.includes(0); };
  const sudoku = {
    name: 'Six Pack', topic: 'Mini sudoku', how: 'Fill every row, column and box with 1 to 6, using each number once.', color: '#8cc8ff', art: '6',
    make(r, lv) {
      const { shuf } = tools(r), sol = Array(36).fill(0), row = shuf([1, 2, 3, 4, 5, 6]); row.forEach((v, i) => sol[i] = v); fills(sol, 1, shuf([1, 2, 3, 4, 5, 6]));
      const g = sol.slice(), want = [18, 17, 14, 12, 11, 9][lv] || 14; let n = 36; for (const i of shuf(S6)) { if (n <= want) break; const v = g[i]; g[i] = 0; if (lv < 5 ? plainly(g) : fills(g.slice(), 2, [1, 2, 3, 4, 5, 6]) === 1) n--; else g[i] = v; } return { sol, given: g };
    },
    mount(el, z, ui) {
      const v = z.given.slice(), notes = S6.map(() => new Set()), lock = new Set(S6.filter(i => v[i])); let k = v.indexOf(0), pen = false, over = false;
      h(el, `<div class="sd">${S6.map(i => `<button data-i="${i}" class=""></button>`).join('')}</div><p class="left"></p><div class="tray">${[1, 2, 3, 4, 5, 6].map(x => `<button data-n="${x}">${x}</button>`).join('')}</div><div class="btns" style="margin-top:12px"><button class="go ln" data-a="pen" aria-pressed="false">Notes off</button><button class="go ln" data-a="del">Erase</button></div>`);
      const cells = [...el.querySelectorAll('[data-i]')], draw = () => { cells.forEach((b, i) => { const x = v[i], bad = x && PEER[i].some(j => v[j] === x); b.innerHTML = x || (notes[i].size ? `<small>${[1, 2, 3, 4, 5, 6].map(q => `<span>${notes[i].has(q) ? q : ''}</span>`).join('')}</small>` : ''); b.className = (lock.has(i) ? 'given ' : '') + (bad ? 'bad ' : '') + (over ? '' : i === k ? 'cur' : x && x === v[k] ? 'same' : PEER[k].includes(i) ? 'in' : ''); b.setAttribute('aria-label', `Row ${(i / 6 | 0) + 1}, column ${i % 6 + 1}, ${x || 'empty'}`); }); el.querySelectorAll('[data-n]').forEach(b => b.disabled = v.filter(x => x === +b.dataset.n).length === 6); const e = v.filter(x => !x).length; el.querySelector('.left').textContent = over ? '' : `${e} ${e === 1 ? 'square' : 'squares'} to fill`; };
      const test = () => { if (v.every((x, i) => x === z.sol[i])) { over = true; draw(); el.querySelectorAll('.tray,.btns').forEach(x => x.remove()); ui.done(); } else { if (!v.includes(0)) ui.say('The grid is full, but something is off. Hint clears wrong numbers.'); draw(); } };
      const set = x => { if (over || lock.has(k)) return; if (!x) { v[k] = 0; notes[k].clear(); return draw(); } if (pen) { if (!v[k]) notes[k].has(x) ? notes[k].delete(x) : notes[k].add(x); return draw(); } if (v[k] === x) { v[k] = 0; return draw(); } v[k] = x; notes[k].clear(); PEER[k].forEach(j => notes[j].delete(x)); test(); };
      const flip = () => { pen = !pen; const b = el.querySelector('[data-a=pen]'); b.textContent = pen ? 'Notes on' : 'Notes off'; b.setAttribute('aria-pressed', pen); b.classList.toggle('ln', !pen); };
      el.addEventListener('click', e => { const c = e.target.closest('[data-i]'), n = e.target.closest('[data-n]'), a = e.target.closest('[data-a]'); if (over) return; if (c) { k = +c.dataset.i; draw(); } else if (n) set(+n.dataset.n); else if (a) a.dataset.a === 'del' ? set(0) : flip(); });
      const press = q => { if (over) return false; const d = { ArrowLeft: k % 6 ? -1 : 0, ArrowRight: k % 6 < 5 ? 1 : 0, ArrowUp: k > 5 ? -6 : 0, ArrowDown: k < 30 ? 6 : 0 }[q]; if (d !== undefined) { k += d; draw(); if (el.contains(document.activeElement)) cells[k].focus(); } else if (/^[1-6]$/.test(q)) set(+q); else if (q === 'Backspace' || q === 'Delete' || q === '0') set(0); else if (q === 'n') flip(); else return false; return true; };
      draw(); return { press, save: () => ({ v, n: notes.map(q => [...q]), l: [...lock], k, p: pen }), load(s) { s.v.forEach((x, i) => v[i] = x); s.n.forEach((q, i) => q.forEach(x => notes[i].add(x))); s.l.forEach(i => lock.add(i)); k = s.k; if (s.p) flip(); draw(); }, hint() { if (over) return; const bad = S6.filter(i => v[i] && v[i] !== z.sol[i]); if (bad.length) { bad.forEach(i => v[i] = 0); ui.say(`Cleared ${bad.length} wrong ${bad.length === 1 ? 'number' : 'numbers'}.`); return draw(); } const e = S6.filter(i => !v[i]), i = v[k] ? e.sort((a, b) => bits(can(v, a)) - bits(can(v, b)))[0] : k; v[i] = z.sol[i]; lock.add(i); notes[i].clear(); k = i; test(); }, solve() { z.sol.forEach((x, i) => v[i] = x); test(); } };
    }
  };

  /* ---------- Hidden Picture ---------- */
  // Drawings are ten squares wide, with rows separated by slashes
  const ART = `
a house|....##..../...####.#./..#######./.########./##########/.########./.##..#..#./.##..#..#./.##..####./.##..####.
a coffee mug|........../#######.../#######.../#########./#######.##/#######..#/#######.##/#########./#######.../.#####....
a heart|........../.###..###./##########/##########/##########/##########/.########./..######../...####.../....##....
a pine tree|....##..../...####.../..######../...####.../..######../.########./..######../.########./##########/....##....
a cat|#........#/##......##/###.##.###/##########/##.####.##/##.####.##/##########/####..####/.###..###./..######..
a fish|........../..####...#/.######.##/##.#######/##########/##########/.######.##/..####...#/...##...../..........
a sailboat|....#...../....##..../....###.../.##.####../.##.#####./###.######/....#...../##########/.########./..######..
a mushroom|...####.../..######../.##..####./###..##.##/##########/##.####..#/..######../....##..../...####.../...####...
an umbrella|....##..../..######../.########./##########/##########/#.##..##.#/....##..../....##..../.#..##..../.####.....
a rocket|....##..../...####.../...#..#.../...#..#.../...####.../..######../.########./##.####.##/#..#..#..#/...#..#...
a snowman|..######../...####.../..#.##.#../..######../...####.../.########./.###.####./.########./.###.####./..######..
a crown|........../....##..../#...##...#/##.####.##/##########/##########/##########/#..#..#..#/##########/..........
a key|.####...../##..##..../#....#..../##..##..../.####...../..##....../..####..../..##....../..####..../..##......
a car|........../..#####.../.##.#.##../.#..#..#../##########/##########/##########/.##....##./.##....##./..........
a tulip|.#..##..#./.##.##.##./.########./.########./..######../....##..../.#..##..#./.##.##.##./..######../....##....
a duck|........../.####...../.#.###..../######..../..####...#/..########/.#########/.########./..######../...#..#...
a ghost|...####.../..######../.########./.##.##.##./.##.##.##./.########./.########./.########./.########./.#..##..#.
an ice cream|...####.../..######../.########./.########./##########/.########./..#.##.#../...####.../...####.../....##....
an apple|.....##.../....##..../.###.####./##########/#.########/#.########/##########/.########./.########./..##..##..
a butterfly|..#....#../...#..#.../###.##.###/#..####..#/#..####..#/###.##.###/..######../.##.##.##./.#..##..#./.##....##.
a light bulb|..######../.########./##########/###.##.###/####..####/.##.##.##./..######../...####.../........../...####...
an anchor|....##..../...#..#.../....##..../..######../....##..../....##..../#...##...#/##..##..##/.########./...####...
a robot|....##..../.########./.#..##..#./.#..##..#./.########./.##....##./.########./....##..../##########/#.######.#
a star|....##..../....##..../...####.../##########/.########./..######../..######../.###..###./.##....##./.#......#.
a cactus|....##..../....##..#./.#..##..#./.#..##..#./.#..#####./.#####..../....##..../....##..../..######../..######..
a rabbit|.##....##./.##....##./.##....##./.##....##./.########./##.####.##/##########/####..####/.########./..######..
the moon|...####.../.####...../.###....../###......./###......./###......./###......#/.###....##/.########./...####...
some music|...#######/...#######/...#.....#/...#.....#/...#.....#/...#.....#/.###...###/####..####/####..####/.##....##.
a padlock|...####.../..#....#../..#....#../.########./.########./.###..###./.###..###./.########./.########./..........
a present|..##..##../.#..##..#./..######../##########/##########/.###..###./.###..###./.###..###./.###..###./.########.
a trophy|.########./##########/#.######.#/##.####.##/.########./...####.../....##..../....##..../...####.../..######..
a camera|........../...####.../.########./##########/###....###/##..##..##/##..##..##/###....###/##########/..........`.trim().split('\n').map(l => { const [n, a] = l.split('|'); return { n, g: [...a.replace(/\//g, '')].map(c => c === '#' ? 1 : 0) }; });
  const clue = m => { const o = []; let n = 0; for (let i = 0; i < 10; i++) if (m >> i & 1) n++; else if (n) { o.push(n); n = 0; } if (n) o.push(n); return o.length ? o : [0]; }, FIT = {}; for (let m = 0; m < 1024; m++) { const k = clue(m).join(); (FIT[k] = FIT[k] || []).push(m); }
  const T10 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], LINES = [...T10.map(y => T10.map(x => y * 10 + x)), ...T10.map(x => T10.map(y => y * 10 + x))], lineOf = (g, l) => l.reduce((m, c, i) => m | (g[c] === 1 ? 1 << i : 0), 0);
  // Works through one line at a time, the way a person would
  const work = (keys, given) => { const g = Array(100).fill(-1); given.forEach(([i, v]) => g[i] = v); for (let more = true; more;) { more = false; LINES.forEach((l, k) => { let and = 1023, or = 0; for (const m of FIT[keys[k]]) if (l.every((c, i) => g[c] < 0 || g[c] === (m >> i & 1))) { and &= m; or |= m; } l.forEach((c, i) => { if (g[c] < 0) { if (and >> i & 1) { g[c] = 1; more = true; } else if (!(or >> i & 1)) { g[c] = 0; more = true; } } }); }); } return g; };
  // Endless mirrored creatures, for days without a drawing
  function creature(r) {
    const { int, pick } = tools(r), g = Array(100).fill(0), set = (x, y, v) => { if (x >= 0 && x < 5 && y >= 0 && y < 10) g[y * 10 + 4 - x] = g[y * 10 + 5 + x] = v; }; let w = int(2, 4); const wide = [];
    for (let y = 2; y < 8; y++) { wide[y] = w; for (let x = 0; x < w; x++) set(x, y, 1); w = Math.max(2, Math.min(5, w + int(-1, 1) + (y < 4 ? int(0, 1) : 0))); }
    const ey = wide[3] > 2 ? 3 : 4, ex = int(1, Math.max(1, Math.min(wide[ey], wide[ey + 1]) - 2)); set(ex, ey, 0); if (r() < .4) set(ex, ey + 1, 0); const my = ey + int(2, 3); if (r() < .8) { set(0, my, 0); if (r() < .5 && wide[my] > 2) set(1, my, 0); }
    const hx = int(0, wide[2] - 1); if (r() < .85) { set(hx, 1, 1); set(Math.min(4, hx + int(0, 1)), 0, 1); if (r() < .3) set(hx, 0, 1); } const lx = int(0, wide[7] - 1); set(lx, 8, 1); set(lx, 9, 1); if (r() < .6) set(lx + 1, 9, 1); if (r() < .4 && lx > 1) { set(0, 8, 1); if (r() < .5) set(0, 9, 1); }
    if (r() < .6) { const ay = int(4, 6); for (let x = wide[ay]; x < 5; x++) set(x, ay, 1); if (r() < .6) set(4, ay + pick([-1, 1]), 1); }
    return { g, n: `${pick(['Zub', 'Mo', 'Pip', 'Gloop', 'Bix', 'Fuzz', 'Wim', 'Tock', 'Nib', 'Ooz', 'Dot', 'Krill', 'Bop', 'Yim'])}${pick(['bo', 'ble', 'zy', 'kin', 'a', 'o', 'ster', 'let', 'wick', 'ert'])} the ${pick(['monster', 'alien', 'robot', 'bug', 'goblin', 'space crab'])}` };
  }
  const HUNG = tools(seeded('pictures')).shuf(ART.map((_, i) => i));
  const picture = {
    name: 'Hidden Picture', topic: 'Nonogram', how: 'The numbers give the runs of filled squares in each row and column, in order. Fill them in to find the picture.', color: '#c4b2ff', art: '▚',
    make(r, lv, date) {
      const { pick, shuf } = tools(r), hd = HD(date), d = date ? DAY(date) : 0, mine = hd ? tools(seeded(hd.id)).shuf([...hd.pics, ...ART.filter(x => hd.have.includes(x.n))]) : [], a = hd ? date ? mine[d % mine.length] : pick(mine) : date ? d % 2 ? ART[HUNG[wrap(d >> 1, ART.length)]] : null : r() < .4 ? pick(ART) : null; let p = a || creature(r), g = p.g.slice();
      if (r() < .5) g = g.map((_, i) => g[(i / 10 | 0) * 10 + 9 - i % 10]);
      const keys = LINES.map(l => clue(lineOf(g, l)).join()), given = []; for (let k = work(keys, given); k.includes(-1); k = work(keys, given)) { const i = pick(shuf(k.map((v, i) => i).filter(i => k[i] < 0))); given.push([i, g[i]]); }
      return { g, n: p.n, keys, given, tint: pick(hd ? hd.tints : ['#ff4f5e', '#2b7de0', '#0b8f4d', '#e06a00', '#7a4be0', '#d6338a']) };
    },
    mount(el, z, ui) {
      const st = Array(100).fill(0), lock = new Set(z.given.map(([i, v]) => { st[i] = v ? 1 : 2; return i; })); let mark = false, val = 0, over = false; const K2 = z.keys.map(k => k.split(',')), nums = k => K2[k].map(x => `<b>${x}</b>`).join('');
      h(el, `<div class="px"><i></i>${T10.map(x => `<i class="t" data-l="${10 + x}">${nums(10 + x)}</i>`).join('')}${T10.map(y => `<i class="s" data-l="${y}">${nums(y)}</i>` + T10.map(x => `<button data-i="${y * 10 + x}"></button>`).join('')).join('')}</div><p class="left"></p><div class="seg"><button data-m="0" aria-pressed="true">Fill</button><button data-m="1" aria-pressed="false">Cross out</button></div>`);
      const cells = [...el.querySelectorAll('[data-i]')], heads = [...el.querySelectorAll('[data-l]')], right = k => clue(lineOf(st, LINES[k])).join() === z.keys[k];
      const draw = () => { cells.forEach((b, i) => { b.className = (st[i] === 1 ? 'on' : st[i] ? 'no' : '') + (i % 10 === 4 ? ' r' : '') + ((i / 10 | 0) === 4 ? ' b' : '') + (lock.has(i) ? ' fix' : ''); b.setAttribute('aria-label', `Row ${(i / 10 | 0) + 1}, column ${i % 10 + 1}${st[i] === 1 ? ', filled' : st[i] ? ', crossed out' : ''}`); }); let ok = 0; heads.forEach(b => { const y = right(+b.dataset.l); ok += y; b.classList.toggle('ok', y); }); el.querySelector('.left').textContent = over ? '' : `${ok} of 20 lines match`; if (!over && ok === 20) { over = true; draw(); el.querySelector('.seg').remove(); const g = el.querySelector('.px'); g.classList.add('won'); g.style.setProperty('--t', z.tint); ui.done(`it’s ${z.n}`); } };
      const put = i => { if (!lock.has(i) && (val || st[i])) st[i] = val; }, begin = i => { const t = mark ? 2 : 1; val = st[i] === t ? 0 : t; put(i); draw(); };
      drag(el.querySelector('.px'), i => { if (!over) begin(i); }, i => { if (!over) { put(i); draw(); } }, () => {});
      el.addEventListener('click', e => { const b = e.target.closest('[data-i]'), m = e.target.closest('[data-m]'); if (b && !e.detail && !over) begin(+b.dataset.i); if (m) { mark = m.dataset.m === '1'; el.querySelectorAll('[data-m]').forEach(x => x.setAttribute('aria-pressed', x === m)); } });
      draw(); if (z.given.length) ui.say(this.how + ' A few squares are given.');
      return { save: () => ({ s: st, l: [...lock], m: mark }), load(s) { s.s.forEach((x, i) => st[i] = x); s.l.forEach(i => lock.add(i)); mark = s.m; el.querySelectorAll('[data-m]').forEach(x => x.setAttribute('aria-pressed', (x.dataset.m === '1') === mark)); draw(); }, hint() { if (over) return; const bad = st.map((v, i) => i).filter(i => st[i] === 1 && !z.g[i] || st[i] === 2 && z.g[i]); if (bad.length) { bad.forEach(i => st[i] = 0); ui.say(`Cleared ${bad.length} wrong ${bad.length === 1 ? 'square' : 'squares'}.`); return draw(); } const left = l => l.filter(c => z.g[c] && st[c] !== 1).length, k = LINES.map((l, i) => i).filter(i => left(LINES[i])).sort((a, b) => left(LINES[b]) - left(LINES[a]))[0]; LINES[k].forEach(c => { st[c] = z.g[c] ? 1 : 2; lock.add(c); }); ui.say(`Filled in ${k < 10 ? `row ${k + 1}` : `column ${k - 9}`}.`); draw(); }, solve() { z.g.forEach((v, i) => st[i] = v); draw(); } };
    }
  };

  /* ---------- Rungs ---------- */
  const RUNGS = {}; // words by length, with a lookup from each pattern such as c_ld to the words that fit it
  const rungs = n => { if (RUNGS[n]) return RUNGS[n]; const w = [...KNOWN].filter(x => x.length === n), by = {}; w.forEach(x => { for (let i = 0; i < n; i++) { const p = x.slice(0, i) + '_' + x.slice(i + 1); (by[p] = by[p] || []).push(x); } }); return RUNGS[n] = { by, next: x => [...x].flatMap((_, i) => by[x.slice(0, i) + '_' + x.slice(i + 1)] || []).filter(y => y !== x) }; };
  const reach = (R, from) => { const d = new Map([[from, 0]]), q = [from]; for (let i = 0; i < q.length; i++) for (const y of R.next(q[i])) if (!d.has(y)) { d.set(y, d.get(q[i]) + 1); q.push(y); } return d; };
  const ENDS = {}; const ends = n => ENDS[n] || (ENDS[n] = n === 5 ? FIVES : Lex.common.split(' ').filter(w => w.length === n && KNOWN.has(w) && !/^(john|mike|jack|bill|nick|gene|josh|jean|mark|rick|dick|cock|tits|slut|crap|piss|hell|damn|rape|nazi|anna|mary|jake|adam|carl|dave|fred|greg|jane|jeff|kate|kyle|lisa|luke|matt|paul|pete|phil|ross|ryan|sean|theo|tony|vera|iraq|iran|cuba|peru|rome|york|ohio|utah|kent)$/.test(w)));
  const ladder = {
    name: 'Rungs', topic: 'Word ladder', how: 'Turn the top word into the bottom one. Change one letter at a time, making a real word at every step.', color: '#ffb5cf', art: 'A→B',
    make(r, lv, date) {
      const hd = HD(date), { pick } = tools(r), n = lv === 5 ? 5 : 4, want = [3, 3, 4, 4, 5, 5][lv] || 4, R = rungs(n), W = ends(n), ok = new Set(W);
      const aim = hd ? lens(n === 5 ? hd.five : hd.four, n).filter(w => ok.has(w)) : []; for (let k = 0; aim.length && k < 24; k++) { const b = pick(aim), far = [...reach(R, b)].filter(([w, s]) => s === want && ok.has(w) && [...w].filter((c, i) => c !== b[i]).length >= Math.min(n - 1, want)).map(x => x[0]), own = far.filter(w => aim.includes(w)); if (far.length) return { a: pick(own.length ? own : far), b, par: want }; }
      for (;;) { const a = pick(W), d = reach(R, a), far = [...d].filter(([w, k]) => k === want && ok.has(w) && [...w].filter((c, i) => c !== a[i]).length >= Math.min(n - 1, want)).map(x => x[0]); if (far.length) return { a, b: pick(far), par: want }; }
    },
    mount(el, z, ui) {
      const n = z.a.length, R = rungs(n), way = [z.a], sols = []; let k = 0, busy = false, over = false; const cur = () => way[way.length - 1], row = (w, c, live) => `<div class="${c}">${[...w].map((l, i) => `<${live ? `button data-i="${i}"` : 'i'} class="${l === z.b[i] ? 'hit' : ''}${live && i === k ? ' cur' : ''}">${l.toUpperCase()}</${live ? 'button' : 'i'}>`).join('')}</div>`;
      h(el, `<div class="ld"></div><p class="left"></p><div class="btns"></div><div class="keys"></div><div class="sols"></div>`);
      const draw = () => { el.querySelector('.ld').innerHTML = way.slice(0, -1).map(w => row(w, 'was')).join('') + (over ? row(z.b, 'goal') : row(cur(), 'now', true) + '<p>to</p>' + row(z.b, 'goal')); el.querySelector('.left').textContent = over ? '' : `${way.length - 1} ${way.length === 2 ? 'step' : 'steps'} so far. It can be done in ${z.par}.`; };
      const least = () => Math.min(...sols.map(s => s.length)) - 1, bar = () => { el.querySelector('.kb').style.display = over ? 'none' : ''; el.querySelector('.btns').innerHTML = over ? `<button class="go" data-a="more">${least() > z.par ? 'Try for a shorter way' : 'Find another way'}</button>` : ''; el.querySelector('.sols').innerHTML = sols.length > 1 || sols.length && !over ? `<b>Your ways</b>${sols.map(s => `<span>${s.map(cap).join(' – ')}</span>`).join('')}` : ''; };
      const again = () => { over = false; way.length = 1; k = 0; ui.resume(); bar(); draw(); ui.say(least() > z.par ? `Your best is ${least()} steps. It can be done in ${z.par}.` : 'Can you get there through different words?'); };
      const step = w => { way.push(w); if (w === z.b) { over = true; const s = way.length - 1, was = sols.length ? least() : 99, dup = sols.some(o => o.join() === way.join()); if (!dup) sols.push(way.slice()); draw(); bar(); ui.goal(`in ${s} steps${s < z.par ? ', shorter than mine' : s === z.par ? ', the shortest way' : `. The shortest way is ${z.par}`}`, { again: dup ? 'You have climbed that way already.' : s < was ? `${s} steps, your best yet!` : `Another way, in ${s} steps.` }); } else { ui.say(''); const i = [...w].findIndex((c, j) => c !== z.b[j] && j !== k); if (w[k] === z.b[k] && i >= 0) k = i; draw(); } };
      const key = async c => { if (over || busy) return; if (c === '⌫') { if (way.length > 1) way.pop(); return draw(); } const w = cur().slice(0, k) + c + cur().slice(k + 1); if (w === cur()) return; if (way.includes(w)) return ui.say(`You have already used ${cap(w)}.`); if (FULL.has(w) || w === z.b) return step(w); busy = true; ui.say(`Checking ${cap(w)}…`); const ok = await lookUp(w); busy = false; if (!el.isConnected || over) return; if (ok) step(w); else ui.say(`${cap(w)} is not a word I know.`); };
      ui.keys(el.querySelector('.keys'), key); el.addEventListener('click', e => { const b = e.target.closest('.now [data-i]'); if (e.target.closest('[data-a=more]')) again(); else if (b) { k = +b.dataset.i; draw(); } });
      draw(); ui.say(this.how + ' Tap a letter, then type its replacement.');
      return { save: () => ({ w: way, k, s: sols }), load(s) { way.splice(0, way.length, ...s.w); k = s.k; sols.push(...s.s); bar(); draw(); }, press(q) { if (q === 'ArrowLeft') k = (k + n - 1) % n; else if (q === 'ArrowRight') k = (k + 1) % n; else return false; draw(); return true; }, hint() { if (over) return; const d = reach(R, z.b), o = R.next(cur()).filter(w => d.has(w) && !way.includes(w)).sort((a, b) => d.get(a) - d.get(b))[0]; if (!o) return ui.say('No way on from here. Delete goes back a step.'); k = [...o].findIndex((c, i) => c !== cur()[i]); draw(); ui.say(`Change letter ${k + 1} to ${o[k].toUpperCase()}.`); }, solve() { way.length = 1; while (!over) { const d = reach(R, z.b), o = R.next(cur()).filter(w => d.has(w)).sort((a, b) => d.get(a) - d.get(b))[0]; step(o); } } };
    }
  };

  /* ---------- Patchwork ---------- */
  const patch = {
    name: 'Patchwork', topic: 'Shikaku', how: 'Divide the grid into rectangles. Each holds one number, which is how many squares it covers. Drag from corner to corner; tap a patch to remove it.', color: '#93dfcf', art: '▦',
    make(r, lv) {
      const { int, pick } = tools(r), n = [5, 5, 6, 7, 7, 8][lv] || 6, N = n * n, most = n > 6 ? 9 : 8;
      const at = (x, y, w, t) => { const o = []; for (let b = y; b < y + t; b++) for (let a = x; a < x + w; a++) o.push(b * n + a); return o; };
      for (;;) {
        const own = Array(N).fill(-1), sol = []; let bad = false;
        for (let i = 0; i < N && !bad; i++) if (own[i] < 0) { const x = i % n, y = i / n | 0, o = []; for (let t = 1; y + t <= n; t++) for (let w = 1; x + w <= n && w * t <= most; w++) if (w * t > 1) { const c = at(x, y, w, t); if (c.every(j => own[j] < 0)) for (let q = 0; q < (w * t > 2 ? w > 1 && t > 1 ? 3 : 2 : 1); q++) o.push(c); } if (!o.length) { bad = true; break; } const c = pick(o); c.forEach(j => own[j] = sol.length); sol.push(c); }
        if (bad || sol.filter(c => c.length === 2).length > n / 2) continue;
        const num = Array(N).fill(0); sol.forEach(c => num[pick(c)] = c.length);
        // Count ways to cover the grid, always filling the first gap; two is enough to reject
        const full = Array(N).fill(false); let ways = 0, work = 0; const go = i => { while (i < N && full[i]) i++; if (i === N) return ++ways > 1; if (++work > 40000) return true; const x = i % n, y = i / n | 0; for (let t = 1; y + t <= n; t++) for (let w = 1; x + w <= n && w * t <= most; w++) { const c = at(x, y, w, t); if (c.some(j => full[j])) break; const q = c.filter(j => num[j]); if (q.length > 1) break; if (q.length && num[q[0]] === c.length) { c.forEach(j => full[j] = true); if (go(i + 1)) return true; c.forEach(j => full[j] = false); } } return false; };
        if (!go(0) && ways === 1) return { n, num, sol };
      }
    },
    mount(el, z, ui) {
      const { n, num } = z, C = MX(['#ffc6d3', '#ffe58a', '#bfe9ff', '#d9ccff', '#ffcfa3', '#c9f0c0', '#f3c9f2', '#d8dce2']); let rects = [], a = -1, b = -1, over = false, pen = -1, hue = 0;
      h(el, `<div class="pw" style="grid-template-columns:repeat(${n},1fr);--w:${n}">${num.map((v, i) => `<button data-i="${i}" aria-label="Row ${(i / n | 0) + 1}, column ${i % n + 1}${v ? ', number ' + v : ''}"></button>`).join('')}<div class="lay"></div></div><p class="left"></p><div class="btns"><button class="go ln" data-a="clear">Clear</button></div>`);
      const box = (p, q) => { const x = [p % n, q % n].sort((m, k) => m - k), y = [p / n | 0, q / n | 0].sort((m, k) => m - k), c = []; for (let j = y[0]; j <= y[1]; j++) for (let i = x[0]; i <= x[1]; i++) c.push(j * n + i); return { x: x[0], y: y[0], w: x[1] - x[0] + 1, t: y[1] - y[0] + 1, c }; }, good = q => { const m = q.c.filter(i => num[i]); return m.length === 1 && num[m[0]] === q.c.length; };
      const pct = v => v / n * 100 + '%', draw = () => { el.querySelector('.lay').innerHTML = rects.map(q => `<div class="${good(q) ? 'ok' : 'bad'}" style="left:${pct(q.x)};top:${pct(q.y)};width:${pct(q.w)};height:${pct(q.t)};--h:${C[q.hue]}"></div>`).join('') + num.map((v, i) => v ? `<b style="left:${pct(i % n)};top:${pct(i / n | 0)};width:${pct(1)};height:${pct(1)}">${v}</b>` : '').join('') + (a >= 0 ? (q => `<div class="pre" style="left:${pct(q.x)};top:${pct(q.y)};width:${pct(q.w)};height:${pct(q.t)}"><span>${q.c.length}</span></div>`)(box(a, b)) : ''); const f = rects.filter(good).reduce((s, q) => s + q.c.length, 0); el.querySelector('.left').textContent = `${f} of ${n * n} squares covered`; if (!over && f === n * n) { over = true; el.querySelector('.btns').remove(); ui.done(); } };
      const put = q => { rects = rects.filter(o => !o.c.some(i => q.c.includes(i))); q.hue = hue++ % C.length; rects.push(q); }, drop = i => { rects = rects.filter(q => !q.c.includes(i)); };
      drag(el.querySelector('.pw'), i => { if (!over) { a = b = i; draw(); } }, i => { if (!over && a >= 0) { b = i; draw(); } }, () => { if (over || a < 0) return; if (a === b) drop(a); else put(box(a, b)); a = b = -1; draw(); });
      el.addEventListener('click', e => { const c = e.target.closest('[data-i]'); if (e.target.closest('[data-a]') && !over) { rects = []; draw(); } else if (c && !e.detail && !over) { const i = +c.dataset.i; if (pen < 0) { if (rects.some(q => q.c.includes(i))) drop(i); else { pen = i; ui.say('Now choose the opposite corner.'); } } else { if (pen !== i) put(box(pen, i)); pen = -1; } draw(); } });
      const same = (q, s) => q.c.length === s.length && s.every(i => q.c.includes(i));
      draw(); return { save: () => ({ r: rects, h: hue }), load(s) { rects = s.r; hue = s.h; draw(); }, hint() { if (over) return; const s = z.sol.filter(s => !rects.some(q => same(q, s))).sort((p, q) => q.length - p.length)[0]; put(box(s[0], s[s.length - 1])); ui.say('Here is one patch.'); draw(); }, solve() { rects = []; z.sol.forEach(s => put(box(s[0], s[s.length - 1]))); draw(); } };
    }
  };

  /* ---------- Double Six ---------- */
  const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const zoneOk = (q, v) => { const s = v.reduce((a, b) => a + b, 0); return q.t === '=' ? v.every(x => x === v[0]) : q.t === '≠' ? new Set(v).size === v.length : q.t === '<' ? s < q.n : q.t === '>' ? s > q.n : q.t === 's' ? s === q.n : true; };
  const domino = {
    name: 'Double Six', topic: 'Like Pips', steady: true, how: 'Make each zone’s rule true (≠ is all different). Drag to place, tap to turn.', color: '#e9c9a1', art: '⚅',
    make(r, lv) {
      const { int, pick, shuf } = tools(r), k = [5, 5, 6, 7, 8, 10][lv] || 6, S = 6, xy = i => [i % S, i / S | 0], nb = i => { const [x, y] = xy(i); return DIR.map(([a, b]) => x + a >= 0 && x + a < S && y + b >= 0 && y + b < S ? i + a + b * S : -1).filter(j => j >= 0); };
      for (;;) {
        const on = new Set(), put = []; for (let d = 0; d < k; d++) { const o = []; for (let i = 0; i < 36; i++) if (!on.has(i)) for (const j of nb(i)) if (!on.has(j)) { const t = [...nb(i), ...nb(j)].filter(q => on.has(q)).length; if (t || !d) o.push([i, j, t]); } const c = [pick(o), pick(o), pick(o)].sort((a, b) => b[2] - a[2])[0]; on.add(c[0]); on.add(c[1]); put.push([c[0], c[1]]); }
        const free = new Set(on), zones = []; for (const s of shuf([...on])) { if (!free.has(s)) continue; const c = [s], n = pick([1, 2, 2, 3, 3, 4]); free.delete(s); while (c.length < n) { const o = c.flatMap(nb).filter(j => free.has(j)); if (!o.length) break; const j = pick(o); free.delete(j); c.push(j); } zones.push({ c }); }
        if (zones.filter(q => q.c.length === 1).length > k * .45) continue;
        for (let t = 0; t < 40; t++) {
          const v = {}; zones.forEach(q => { const n = q.c.length, x = r(); q.t = n > 1 && x < .38 ? '=' : n > 2 && x < .55 ? '≠' : x < .8 ? 's' : x < .87 ? '<' : x < .94 ? '>' : ''; const one = int(0, 6), all = shuf([0, 1, 2, 3, 4, 5, 6]); q.c.forEach((c, i) => v[c] = q.t === '=' ? one : q.t === '≠' ? all[i] : int(0, 6)); });
          const D = put.map(([a, b]) => [v[a], v[b]]), names = D.map(([a, b]) => Math.min(a, b) + '' + Math.max(a, b)); if (new Set(names).size < k || D.filter(([a, b]) => a === b).length > 2) continue;
          let bare = 0; zones.forEach(q => { const s = q.c.reduce((n, c) => n + v[c], 0); if (q.t === '>' && s < 1) q.t = 's'; q.n = q.t === '<' ? s + int(1, 2) : q.t === '>' ? s - 1 : s; if (!q.t) bare += q.c.length; }); if (bare > 4) continue;
          const X = [...on].map(i => i % S), Y = [...on].map(i => i / S | 0), x0 = Math.min(...X), y0 = Math.min(...Y), W = Math.max(...X) - x0 + 1, H = Math.max(...Y) - y0 + 1, f = i => (i % S - x0) + ((i / S | 0) - y0) * W, ord = shuf(put.map((_, i) => i));
          return { W, H, on: [...on].map(f), zones: zones.map(q => ({ c: q.c.map(f).sort((a, b) => a - b), t: q.t, n: q.n })), dom: ord.map(i => D[i]), sol: ord.map(i => put[i].map(f)), rot: ord.map(() => int(0, 3)) };
        }
      }
    },
    mount(el, z, ui) {
      const { W, H, dom } = z, on = new Set(z.on), n = dom.length, Art = root.CargoArt, zone = {}; z.zones.forEach((q, k) => q.c.forEach(c => zone[c] = k));
      // pos[i] = [square of the first half, square of the second], or null while in the tray. turn[i] counts quarter turns, so it always spins forward
      let pos = dom.map(() => null), turn = z.rot.slice(), sel = -1, over = false, grab = null, back = [], S = 50;
      const C = MX(['#ffb3c4', '#a9d4ff', '#ffe07a', '#b4e8b8', '#cdb8ff', '#ffb984', '#9fe6e2']), look = SN && SN.look(), hue = []; z.zones.forEach((q, k) => { const near = new Set(q.c.flatMap(c => [c % W ? c - 1 : -1, c % W < W - 1 ? c + 1 : -1, c - W, c + W]).filter(c => zone[c] !== undefined && zone[c] !== k).map(c => hue[zone[c]])); hue[k] = C.map((_, i) => (i + k) % C.length).find(i => !near.has(i)) ?? 0; });
      const DOT = { tl: [27, 27], tr: [73, 27], ml: [27, 50], mm: [50, 50], mr: [73, 50], bl: [27, 73], br: [73, 73] }, FACE = [[], ['mm'], ['tl', 'br'], ['tl', 'mm', 'br'], ['tl', 'tr', 'bl', 'br'], ['tl', 'tr', 'mm', 'bl', 'br'], ['tl', 'tr', 'ml', 'mr', 'bl', 'br']], half = v => `<svg viewBox="0 0 100 100" aria-hidden="true">${FACE[v].map((p, i) => look ? `<path d="${SN.SIL[look.sil]}" fill="${look.pip[i % 2]}" transform="translate(${DOT[p][0] - 14.4} ${DOT[p][1] - 14.4}) scale(1.2)"/>` : `<circle cx="${DOT[p][0]}" cy="${DOT[p][1]}" r="10"/>`).join('')}</svg>`;
      const label = q => q.t === 's' ? q.n : q.t === '<' || q.t === '>' ? q.t + q.n : q.t, edge = c => { const k = zone[c], o = [], x = c % W; for (const [bad, s] of [[x === W - 1 || zone[c + 1] !== k, '-2px 0'], [!x || zone[c - 1] !== k, '2px 0'], [zone[c - W] !== k, '0 2px'], [zone[c + W] !== k, '0 -2px']]) if (bad) o.push(`inset ${s} #0a0a0a`); return [...o, 'inset 0 0 0 .5px #0005'].join(','); };
      h(el, `<div class="dw"><div class="dz" style="grid-template-columns:repeat(${W},1fr);--w:${W};--h:${H}">${Array.from({ length: W * H }, (_, i) => on.has(i) ? `<button data-i="${i}" style="background:${C[hue[zone[i]]]};box-shadow:${edge(i)}"></button>` : '<i></i>').join('')}</div><div class="rack">${dom.map((_, i) => `<div data-r="${i}"></div>`).join('')}</div>${dom.map(([a, b], i) => `<button class="dm" data-d="${i}">${half(a)}${half(b)}</button>`).join('')}<div class="tags" aria-hidden="true">${z.zones.map((q, k) => q.t ? `<em data-z="${k}">${label(q)}</em>` : '').join('')}</div></div><div class="btns ob">${Art.tool('undo', 'Undo')}${Art.tool('new', 'Clear')}${Art.tool('hint', 'Hint')}<span><b class="hp" role="status"></b></span></div>`);
      const $ = q => el.querySelector(q), wrap = $('.dw'), board = $('.dz'), T = [...el.querySelectorAll('.dm')], cells = {}, slots = [...el.querySelectorAll('.rack div')]; el.querySelectorAll('.dz [data-i]').forEach(b => cells[b.dataset.i] = b);
      const at = c => pos.findIndex(p => p && p.includes(c)), val = c => { const i = at(c); return i < 0 ? null : dom[i][pos[i].indexOf(c)]; }, go = (c, d, s = 1) => { const x = c % W + DIR[d][0] * s, y = (c / W | 0) + DIR[d][1] * s; return x < 0 || x >= W || y < 0 || y >= H ? -1 : y * W + x; }, facing = p => DIR.findIndex((_, d) => go(p[0], d) === p[1]), mid = c => [board.offsetLeft + (c % W + .5) * S, board.offsetTop + ((c / W | 0) + .5) * S], centre = p => { const a = mid(p[0]), b = mid(p[1]); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
      const face = (i, d) => { while (turn[i] % 4 !== d) turn[i]++; }, put = (i, x, y, k) => { T[i].style.transform = `translate(${x - S}px,${y - S / 2}px) rotate(${turn[i] * 90}deg) scale(${k})`; };
      const draw = () => {
        S = board.clientWidth / W; wrap.style.setProperty('--s', S + 'px');
        T.forEach((b, i) => { if (!(grab && grab.on && grab.i === i)) { if (pos[i]) put(i, ...centre(pos[i]), 1); else if (slots[i].isConnected) { const e = slots[i]; put(i, e.offsetLeft + e.offsetWidth / 2, e.offsetTop + e.offsetHeight / 2, (Math.min(e.offsetWidth, e.offsetHeight) - 3) / (2 * S)); } } b.classList.toggle('sel', sel === i); b.classList.toggle('set', !!pos[i]); b.setAttribute('aria-pressed', sel === i); b.setAttribute('aria-label', `Domino ${dom[i][0]} and ${dom[i][1]}, ${dom[i][0]} on the ${['left', 'top', 'right', 'bottom'][turn[i] % 4]}, ${pos[i] ? `at row ${(pos[i][0] / W | 0) + 1}, column ${pos[i][0] % W + 1}` : 'in the tray'}`); });
        z.zones.forEach((q, k) => { const e = $(`[data-z="${k}"]`); if (!e) return; const v = q.c.map(val), c = q.c[q.c.length - 1], [x, y] = mid(c); e.className = v.includes(null) ? '' : zoneOk(q, v) ? 'ok' : 'bad'; e.style.left = x + S / 2 + 'px'; e.style.top = y + S / 2 + 'px'; });
        for (const c in cells) { const q = z.zones[zone[c]], v = val(+c); cells[c].setAttribute('aria-label', `Row ${(c / W | 0) + 1}, column ${c % W + 1}, zone rule ${q.t ? label(q) : 'none'}, ${v === null ? 'empty' : v}`); }
        const left = pos.filter(p => !p).length, hp = $('.hp'); if (hp) hp.textContent = left ? `${left} to place` : 'All placed';
        if (over || left) return; if (z.zones.every(q => zoneOk(q, q.c.map(val)))) { over = true; sel = -1; el.querySelectorAll('.rack,.ob').forEach(x => x.remove()); T.forEach(b => b.classList.remove('sel')); ui.done(); } else ui.say('Every domino is placed, but the red rules are not true yet.');
      };
      const keep = () => back.push([pos.map(p => p && p.slice()), turn.slice()]), lay = (i, p) => { p.forEach(c => { const j = at(c); if (j >= 0 && j !== i) pos[j] = null; }); pos[i] = p; }, open = (c, i) => on.has(c) && (at(c) < 0 || at(c) === i);
      // Tap a domino: a quarter turn. On the board it swings around the half you touched, or swaps ends if there is no room
      const spin = (i, c) => { if (over) return; keep(); sel = i; ui.say(''); if (pos[i]) { if (!pos[i].includes(c)) c = pos[i][0]; const d = (turn[i] + 1) % 4, first = pos[i][0] === c, o = first ? go(c, d) : go(c, d, -1); if (open(o, i)) { pos[i] = first ? [c, o] : [o, c]; turn[i]++; } else { pos[i].reverse(); turn[i] += 2; } } else turn[i]++; draw(); };
      // Tap a square: the chosen domino goes there, turning only if it has to
      const tapC = c => { if (over) return; if (sel < 0) return ui.say('Drag a domino here, or tap one first.'); const i = sel, d = turn[i] % 4; let p = null; for (const e of [0, 2, 1, 3].map(k => (d + k) % 4)) { const a = go(c, e); if (open(c, i) && open(a, i)) { p = [c, a]; if (e === (d + 2) % 4) { p = [a, c]; } break; } } if (!p) return ui.say('There is no room for a domino there.'); keep(); lay(i, p); face(i, facing(p)); sel = -1; ui.say(''); draw(); };
      // While dragging, the two squares it would land on light up. It never turns on its own
      const aim = () => { const d = turn[grab.i] % 4; let best = null, low = S * .8; for (const c of on) { const a = go(c, d); if (!on.has(a)) continue; const [x, y] = centre([c, a]), t = Math.hypot(x - grab.cx, y - grab.cy) + (open(c, grab.i) && open(a, grab.i) ? 0 : S * .3); if (t < low) { low = t; best = [c, a]; } } grab.to = best; for (const c in cells) cells[c].classList.toggle('hov', !!best && best.includes(+c)); };
      const follow = () => { const r = wrap.getBoundingClientRect(); grab.cx = grab.px - r.x; grab.cy = grab.py - r.y - (grab.touch ? S * .9 : 0); put(grab.i, grab.cx, grab.cy, 1.06); aim(); };
      wrap.addEventListener('pointerdown', e => { if (over || grab || e.button) return; const b = e.target.closest('[data-d]'), q = e.target.closest('[data-r]'), i = b ? +b.dataset.d : q && !pos[+q.dataset.r] ? +q.dataset.r : -1; if (i < 0) return; grab = { i, id: e.pointerId, x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, touch: e.pointerType === 'touch', on: false, to: null }; });
      const move = e => { if (!el.isConnected) return stop(); if (!grab || e.pointerId !== grab.id) return; grab.px = e.clientX; grab.py = e.clientY; if (!grab.on) { if (Math.hypot(grab.px - grab.x, grab.py - grab.y) < 7) return; grab.on = true; sel = grab.i; T[grab.i].classList.add('drag'); ui.say(''); draw(); } follow(); };
      const up = e => { if (!grab || e.pointerId !== grab.id) return; const g = grab; grab = null; for (const c in cells) cells[c].classList.remove('hov'); const r = board.getBoundingClientRect(); if (!g.on) { if (e.type === 'pointerup') spin(g.i, Math.floor((e.clientX - r.x) / S) + Math.floor((e.clientY - r.y) / S) * W); return; } T[g.i].classList.remove('drag'); sel = -1; const w = wrap.getBoundingClientRect(), away = g.cy > r.bottom - w.y + S * .4;
        if (e.type === 'pointerup' && g.to) { if (!pos[g.i] || pos[g.i] + '' !== g.to + '') { keep(); lay(g.i, g.to); } } else if (e.type === 'pointerup' && pos[g.i] && away) { keep(); pos[g.i] = null; } else if (pos[g.i]) face(g.i, facing(pos[g.i])); draw(); };
      const stop = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); }; addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
      const undo = () => { if (over || grab) return; if (!back.length) return ui.say('Nothing to undo yet.'); const [p, t] = back.pop(); pos = p; turn = t; sel = -1; ui.say(''); draw(); }, right = i => pos[i] && z.sol[i].every((c, k) => pos[i][k] === c || dom[i][0] === dom[i][1] && pos[i].includes(c)), fix = i => { lay(i, z.sol[i].slice()); face(i, facing(pos[i])); }, hint = () => { if (over || grab) return; const i = dom.findIndex((_, i) => !right(i)); if (i < 0) return; keep(); fix(i); sel = -1; ui.say('Here is one domino.'); draw(); };
      el.addEventListener('click', e => { const a = e.target.closest('[data-a]'), c = e.target.closest('.dz [data-i]'), b = e.target.closest('[data-d]'); if (over) return; if (a) { if (a.dataset.a === 'undo') undo(); else if (a.dataset.a === 'hint') hint(); else if (pos.some(Boolean)) { keep(); pos.fill(null); sel = -1; ui.say(''); draw(); } } else if (c) tapC(+c.dataset.i); else if (b && !e.detail) spin(+b.dataset.d, -1); });
      draw(); requestAnimationFrame(() => wrap.classList.add('live')); if (root.ResizeObserver) { const ro = new ResizeObserver(() => { if (!el.isConnected) return ro.disconnect(); draw(); }); ro.observe(wrap); }
      return { save: () => ({ p: pos, t: turn, b: back.slice(-40) }), load(s) { pos = s.p; turn = s.t; back = s.b; draw(); }, press(k) { if (k === 'Backspace') { undo(); return true; } if (/^r$/i.test(k) && grab && grab.on) { turn[grab.i]++; follow(); return true; } if (/^r$/i.test(k) && sel >= 0) { spin(sel, -1); return true; } return false; }, hint, solve() { dom.forEach((_, i) => fix(i)); draw(); } };
    }
  };

  // Odd Cargo lives in cargo.js, with its drawings in cargo-art.js
  const ferry = root.Cargo.game, seats = root.Seats.game, shelf = root.Shelf.game, lantern = root.Lantern.game, keep = root.Keep.game;

  // Wand Repair Shop is a page of its own, wand.html. It opens over Second Set and says when a day's wand is fixed
  const wand = { name: 'Wand Repair Shop', topic: 'Runes and light', how: '', color: '#e0a36a', art: '✦', page: 'wand.html', pic: '<circle cx="100" cy="56" r="44" fill="#4a3527"/><circle cx="117" cy="39" r="26" fill="#ffc24d" opacity=".22"/><circle cx="117" cy="39" r="16" fill="#ffc24d" opacity=".35"/><path d="M72 88 66 82 112 38l5 5z" fill="#b98350"/><path d="M79 81 73 75M93 67 87 61" stroke="#ffe19a" stroke-width="4" stroke-linecap="round"/><path d="M118 22l4 12 12 4-12 4-4 12-4-12-12-4 12-4z" fill="#fff3c9"/><circle cx="86" cy="36" r="4" fill="#8fd6cf"/><circle cx="130" cy="66" r="4.500" fill="#f3a6c0"/><circle cx="74" cy="52" r="3" fill="#a9dc8c"/>' };

  // Today's five: up to three favorites, then other puzzles from whichever group is short, never yesterday's if it can be helped.
  // Everything follows from the date and the favorites, so two devices agree. keep = solved already today, last = what was really shown yesterday.
  const five = (() => { const DAY = 864e5, dayOf = d => Math.round(Date.parse(d + 'T00:00:00Z') / DAY), iso = n => new Date(n * DAY).toISOString().slice(0, 10), START = dayOf('2026-12-01');
  const pickFive = (day, favs, groups, keep, avoid) => {
    const r = seeded('five' + day), mix = a => a.map(x => [r(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]), out = keep.slice(0, 5), fresh = a => [...a.filter(k => !avoid.has(k)), ...a.filter(k => avoid.has(k))], stars = fresh(mix(favs)), pools = groups.map(g => mix(g.filter(k => !favs.includes(k)))), luck = groups.map(g => r() ** (1 / g.length));
    for (const k of stars) if (out.length < 5 && out.filter(x => favs.includes(x)).length < 3 && !out.includes(k)) out.push(k);
    while (out.length < 5) { const count = groups.map(g => out.filter(k => g.includes(k)).length), order = groups.map((_, i) => i).sort((a, b) => count[a] - count[b] || luck[b] - luck[a]), find = ok => { for (const i of order) { const k = pools[i].find(k => !out.includes(k) && ok(k)); if (k) return k; } }, k = find(k => !avoid.has(k)) || find(() => true) || stars.find(k => !out.includes(k)); if (!k) break; out.push(k); }
    return out;
  };
  return (day, favs, groups, keep = [], last = []) => { favs = favs.slice().sort(); const n = dayOf(day); let prev = []; for (let i = START; i < n; i++) prev = pickFive(iso(i), favs, groups, [], new Set(prev)); return pickFive(day, favs, groups, keep, new Set([...prev, ...last])); }; })();
  const LIST = { keep, guess, ricochet, hunt, crossword, groups, bent, hatch, ladder, crypt, ferry, seats, lantern, shelf, crowns, alibi, sudoku, domino, patch, cross, picture, lines, drift, wand };
  Object.values(LIST).forEach((L, i) => { const c = L.color; Object.defineProperty(L, 'color', { get: () => SN ? SN.tint(c, i) : c }); });
  Object.values(root.Gen.SKILLS).forEach((s, i) => { const c = s[1]; Object.defineProperty(s, 1, { get: () => SN ? SN.tint(c, i + 1) : c }); });
  root.Puzzles = { five, list: LIST, zoneOk, seeded, HOLD, calc, FULL, KNOWN, FIVES, ART, creature, score, work, points };
})(typeof window === 'undefined' ? globalThis : window);
