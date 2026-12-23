// Ten longer puzzles. make(rng, level, date) builds one from a seed, so a date always gives the same puzzle.
// mount(el, puzzle, ui) draws it. ui.done() ends it, ui.say(text) shows a message, ui.miss() counts a mistake.
(function (root) {
  const K = root.Gen.kit, Lex = root.Lex, cap = K.cap;
  function seeded(text) { let h = 1779033703; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 3432918353), h = h << 13 | h >>> 19; let a = h >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const tools = r => { const int = (a, b) => a + Math.floor(r() * (b - a + 1)), pick = a => a[Math.floor(r() * a.length)], shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; }; return { int, pick, shuf, some: (a, n) => shuf(a).slice(0, n) }; };
  const h = (el, s) => { el.innerHTML = s; return el; };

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
    el.addEventListener('pointerdown', e => { const c = cell(e); if (c < 0) return; e.preventDefault(); on = true; start(c); });
    el.addEventListener('pointermove', e => { if (on) { const c = cell(e); if (c >= 0) over(c); } });
    const stop = () => { if (on) { on = false; end(); } }; el.addEventListener('pointerup', stop); el.addEventListener('pointercancel', stop); el.addEventListener('pointerleave', stop);
  }

  /* ---------- Mini Crossword ---------- */
  const crossword = {
    name: 'Mini Crossword', topic: 'Daily crossword', how: 'Fill the grid from the clues. Tap a square twice to change direction.', color: '#ffc928', art: 'A+',
    make(r, lv) {
      const { shuf } = tools(r), pool = K.DICT.filter(x => x.t <= (lv < 3 ? 1 : lv < 5 ? 2 : 3) && x.w.length < 9 && x.m.length < 62 && !x.m.includes('(') && !x.m.includes(x.w.slice(0, 5)));
      for (;;) {
        const cand = shuf(pool).slice(0, 170).sort((a, b) => b.w.length - a.w.length), g = new Map(), put = [], at = (x, y) => g.get(x + ',' + y); let bx = [0, 0, 0, 0];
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
      return { hint() { const bad = z.sol.map((s, i) => i).filter(i => v[i] && v[i] !== z.sol[i]); if (bad.length) { bad.forEach(i => v[i] = ''); ui.say(`Cleared ${bad.length} wrong ${bad.length === 1 ? 'letter' : 'letters'}.`); } else fill(a.c.find(i => !v[i]) ?? z.sol.findIndex((s, i) => s && !v[i])); if (!test()) draw(); }, solve() { z.sol.forEach((s, i) => s && fill(i)); test(); } };
    }
  };

  /* ---------- Bent Words ---------- */
  const HUES = ['#ffc928', '#ff7fab', '#2ecb71', '#ff8a4c', '#9b83ff', '#5ad1e6', '#d7e04a', '#f0a6ff'];
  const bent = {
    name: 'Bent Words', topic: 'Daily wordbend', how: 'Every letter belongs to a word on the theme. Drag through neighboring letters to trace each word.', color: '#ff7fab', art: '↳',
    make(r, lv) {
      const { pick, shuf } = tools(r), [W, H] = lv < 3 ? [5, 5] : lv < 5 ? [5, 6] : [6, 6];
      for (;;) {
        const c = pick(K.CATS), w = c.m.filter(x => /^[a-z]{4,9}$/.test(x)); let hit = null;
        for (let k = 0; k < 300 && !hit; k++) { let n = 0; const o = []; for (const x of shuf(w)) { if (n + x.length <= W * H) { o.push(x); n += x.length; } if (n === W * H) { hit = o; break; } } }
        if (!hit) continue; const { p, nb } = fullPath(W, H, r), g = Array(W * H); let i = 0; const words = hit.map(x => { const path = p.slice(i, i += x.length); [...x].forEach((l, j) => g[path[j]] = l); return { w: x, path }; });
        return { W, H, g, words, theme: c.n, adj: g.map((_, k) => nb(k)) };
      }
    },
    mount(el, z, ui) {
      const got = new Map(); let cur = [];
      h(el, `<p class="theme">Theme: <b>${z.theme}</b></p><p class="trace"></p><div class="bw" style="grid-template-columns:repeat(${z.W},1fr)">${z.g.map((l, i) => `<button data-i="${i}">${l.toUpperCase()}</button>`).join('')}</div><p class="left"></p>`);
      const cells = [...el.querySelectorAll('[data-i]')], draw = () => { cells.forEach((c, i) => { const w = got.get(i); c.style.background = w !== undefined ? HUES[w % 8] : cur.includes(i) ? '#0a0a0a' : ''; c.style.color = w === undefined && cur.includes(i) ? '#fff' : ''; }); el.querySelector('.trace').textContent = cur.map(i => z.g[i]).join('').toUpperCase() || '\u00a0'; const f = z.words.map((w, k) => got.get(w.path[0]) === k ? cap(w.w) : w.w.length + ' letters'); el.querySelector('.left').textContent = f.join(' · '); };
      const lock = k => { z.words[k].path.forEach(i => got.set(i, k)); if (got.size === z.g.length) ui.done(); };
      const add = i => { if (got.has(i)) return; if (cur.length > 1 && cur[cur.length - 2] === i) cur.pop(); else if (!cur.includes(i) && (!cur.length || z.adj[cur[cur.length - 1]].includes(i))) cur.push(i); draw(); };
      const check = () => { const s = cur.map(i => z.g[i]).join(''), k = z.words.findIndex(w => w.w === s || w.w === [...s].reverse().join('')); if (k >= 0) { const same = z.words[k].path.every(i => cur.includes(i)); if (same) lock(k); else ui.say('Right word, but it bends a different way.'); } else if (cur.length > 3) ui.say('Not one of the words.'); cur = []; draw(); };
      let tapped = false; drag(el.querySelector('.bw'), i => { tapped = cur.length > 0; if (tapped && cur[cur.length - 1] === i) return check(); if (tapped && !z.adj[cur[cur.length - 1]].includes(i)) cur = []; add(i); }, i => { if (cur.length && cur[cur.length - 1] !== i) add(i); }, () => { const s = cur.map(i => z.g[i]).join(''); if (z.words.some(w => w.w === s || w.w === [...s].reverse().join('')) || (cur.length > 2 && !tapped)) check(); });
      draw(); return { hint() { const k = z.words.findIndex((w, j) => got.get(w.path[0]) !== j); cur = z.words[k].path.slice(0, 2); draw(); ui.say(`A ${z.words[k].w.length}-letter word starts here.`); }, solve() { z.words.forEach((_, k) => lock(k)); draw(); } };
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
      const C = ['#ff4f5e', '#2b9dff', '#ffc928', '#2ecb71', '#ff7fab', '#ff8a3d', '#ffffff', '#5ad1e6'], xy = i => (i % z.n + .5) + ' ' + ((i / z.n | 0) + .5), joined = k => { const p = paths[k]; return p.length > 1 && dot[p[0]] === k && dot[p[p.length - 1]] === k; };
      const draw = () => { el.querySelector('svg').innerHTML = paths.map((p, k) => p.length > 1 ? `<path d="M${p.map(xy).join('L')}" fill="none" stroke="${C[k]}" stroke-width=".34" stroke-linecap="round" stroke-linejoin="round"/>` : '').join('') + Object.keys(dot).map(i => `<circle cx="${i % z.n + .5}" cy="${(i / z.n | 0) + .5}" r=".34" fill="${C[dot[i]]}"/><text x="${i % z.n + .5}" y="${(i / z.n | 0) + .63}" font-size=".36" font-weight="800" text-anchor="middle" fill="#0a0a0a">${'ABCDEFGH'[dot[i]]}</text>`).join(''); const f = new Set(paths.flat()).size; el.querySelector('.left').textContent = `${paths.filter((_, k) => joined(k)).length} of ${z.seg.length} joined, ${N - f} squares to fill`; };
      const over = i => { if (act < 0) return; const p = paths[act], last = p[p.length - 1]; if (i === last) return; const at = p.indexOf(i); if (at >= 0) { p.length = at + 1; return draw(); } if (joined(act) || !z.adj[last].includes(i) || (dot[i] !== undefined && dot[i] !== act)) return; paths.forEach((q, k) => { const j = k !== act ? q.indexOf(i) : -1; if (j >= 0) q.length = j; }); p.push(i); draw(); };
      drag(el.querySelector('.cl'), i => { if (dot[i] !== undefined) { act = dot[i]; paths[act] = [i]; } else { act = paths.findIndex(p => p.includes(i)); if (act >= 0) paths[act].length = paths[act].indexOf(i) + 1; } draw(); }, over, () => { act = -1; if (paths.every((_, k) => joined(k))) { if (new Set(paths.flat()).size === N) ui.done(); else ui.say('All joined, but some squares are still empty.'); } });
      const same = (p, s) => p.length === s.length && s.every(i => p.includes(i));
      draw(); return { hint() { const k = z.seg.findIndex((s, j) => !same(paths[j], s)); if (k < 0) return; z.seg[k].forEach(i => paths.forEach((q, j) => { const x = q.indexOf(i); if (x >= 0) q.length = x; })); paths[k] = z.seg[k].slice(); draw(); if (paths.every((_, j) => joined(j)) && new Set(paths.flat()).size === N) ui.done(); }, solve() { z.seg.forEach((s, k) => paths[k] = s.slice()); draw(); ui.done(); } };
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
      draw(); return { hint() { const i = z.blank.find(i => v[i] !== z.n[i]); if (i !== undefined) { fix(i); step(); } }, solve() { z.blank.forEach(i => { if (v[i] !== z.n[i]) fix(i); }); step(); } };
    }
  };

  /* ---------- Four Groups ---------- */
  const groups = {
    name: 'Four Groups', topic: 'Like Connections', how: 'Sort sixteen words into four groups of four. Four mistakes end the game.', color: '#5ad1e6', art: '4×4',
    make(r, lv) {
      const { pick, some, shuf } = tools(r), plain = K.CATS.filter(c => c.m.length > 4), easy = plain.filter(c => !K.LOOSE.test(c.n)), sly = plain.filter(c => K.LOOSE.test(c.n)), pair = K.PAIR.filter(c => c.m.length > 4);
      for (;;) {
        const g = lv < 3 ? [...some(easy, 2), pick(sly), pick(pair)] : lv < 5 ? [pick(easy), ...some(sly, 2), pick(pair)] : [pick(easy), pick(sly), ...some(pair, 2)]; if (new Set(g).size < 4 || g.some((a, i) => g.some((b, k) => k > i && a.m && b.m && K.near(a, b)))) continue;
        const out = g.map(c => ({ n: c.n, w: some(c.m.filter(x => !g.some(o => o !== c && o.m.includes(x)) && !(c.w && c.w === x)), 4) })); if (out.some(o => o.w.length < 4) || new Set(out.flatMap(o => o.w)).size < 16) continue;
        return { g: out, tiles: shuf(out.flatMap((o, k) => o.w.map(w => ({ w, k })))) };
      }
    },
    mount(el, z, ui) {
      let tiles = z.tiles.slice(), sel = [], lives = 4; const done = [], tried = new Set();
      h(el, '<div class="fg"></div><p class="left"></p><div class="btns"><button class="go ln" data-a="mix">Shuffle</button><button class="go ln" data-a="none">Clear</button><button class="go" data-a="go">Submit</button></div>');
      const hue = ['#ffc928', '#2ecb71', '#ff7fab', '#b9a7ff'], draw = () => { el.querySelector('.fg').innerHTML = done.map(k => `<div class="row4" style="background:${hue[k]}"><b>${z.g[k].n}</b>${z.g[k].w.join(', ')}</div>`).join('') + tiles.map(t => `<button data-w="${t.w}" class="${sel.includes(t.w) ? 'on' : ''}" aria-pressed="${sel.includes(t.w)}">${t.w}</button>`).join(''); el.querySelector('.left').textContent = `Mistakes left: ${lives}`; el.querySelector('[data-a=go]').disabled = sel.length !== 4; };
      const lock = k => { done.push(k); tiles = tiles.filter(t => t.k !== k); sel = []; draw(); if (done.length === 4 && lives > 0) ui.done(); };
      el.addEventListener('click', e => { const w = e.target.closest('[data-w]'), a = e.target.closest('[data-a]'); if (w) { const x = w.dataset.w; if (sel.includes(x)) sel = sel.filter(y => y !== x); else if (sel.length < 4) sel.push(x); draw(); } else if (a && lives > 0) { if (a.dataset.a === 'mix') { tiles = K.shuf(tiles); draw(); } else if (a.dataset.a === 'none') { sel = []; draw(); } else { const ks = sel.map(x => tiles.find(t => t.w === x).k), key = sel.slice().sort().join(); if (ks.every(k => k === ks[0])) return lock(ks[0]); if (tried.has(key)) return ui.say('You already tried those four.'); tried.add(key); lives--; ui.miss(); const top = Math.max(...[0, 1, 2, 3].map(k => ks.filter(x => x === k).length)); ui.say(top === 3 ? 'One away.' : 'Not a group.'); draw(); if (!lives) { [0, 1, 2, 3].filter(k => !done.includes(k)).forEach(lock); ui.lost(); } } } });
      draw(); return { hint() { const k = [0, 1, 2, 3].find(k => !done.includes(k)); ui.say(`One group is: ${z.g[k].n}.`); }, solve() { [0, 1, 2, 3].filter(k => !done.includes(k)).forEach(lock); } };
    }
  };

  /* ---------- Crosshatch ---------- */
  const FIVE = Lex.common.split(' ').filter(w => w.length === 5 && !/^(maria|japan|belle|tramp|booty|harry|tommy|sally)$/.test(w)), byEnds = {}; FIVE.forEach(w => { for (const k of [w[0] + '..', w[0] + w[2] + w[4]]) (byEnds[k] = byEnds[k] || []).push(w); });
  const POS = []; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (!(x % 2 && y % 2)) POS.push([x, y]); const PI = Object.fromEntries(POS.map(([x, y], i) => [x + ',' + y, i]));
  const RUN = [0, 2, 4].map(y => [0, 1, 2, 3, 4].map(x => PI[x + ',' + y])).concat([0, 2, 4].map(x => [0, 1, 2, 3, 4].map(y => PI[x + ',' + y])));
  const hatch = {
    name: 'Crosshatch', topic: 'Like Waffle', how: 'Swap letters until all six words are right. Green is in place; yellow belongs elsewhere in that word.', color: '#ff8a3d', art: '#',
    make(r) {
      const { pick, shuf, int } = tools(r); let w;
      for (;;) { const a = pick(FIVE), d = [0, 2, 4].map(i => pick(byEnds[a[i] + '..'] || [''])); if (d.includes('')) continue; const m = byEnds[d[0][2] + d[1][2] + d[2][2]], e = byEnds[d[0][4] + d[1][4] + d[2][4]]; if (!m || !e) continue; w = [a, pick(m), pick(e), ...d]; if (new Set(w).size === 6) break; }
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
      draw(); return { hint() { if (over) return; const i = now.findIndex((l, k) => l !== z.sol[k]), j = now.findIndex((l, k) => l === z.sol[i] && l !== z.sol[k]); swap(i, j); }, solve() { z.sol.forEach((l, k) => now[k] = l); draw(); over = true; ui.done(); } };
    }
  };

  /* ---------- Alibi ---------- */
  const bits = n => { n -= n >>> 1 & 0x55555555; n = (n & 0x33333333) + (n >>> 2 & 0x33333333); return Math.imul(n + (n >>> 4) & 0x0f0f0f0f, 0x01010101) >>> 24; };
  const HOLD = c => c.t === 'n' ? x => bits(x & c.a) === c.k : c.t === 'odd' ? x => (bits(x & c.a) & 1) === c.k : x => bits(x & c.a) > bits(x & c.b);
  const TRADE = ['baker', 'pilot', 'nurse', 'painter', 'singer', 'farmer'];
  const alibi = {
    name: 'Alibi', topic: 'Like Clues by Sam', how: 'Decide who is guilty using logic alone. Each person you clear or accuse gives a new clue, and every clue is true. An even number can be zero.', color: '#ffb3c7', art: '?!',
    make(r, lv) {
      const { int, pick, shuf, some } = tools(r), W = 4, H = lv < 3 ? 3 : 4, N = W * H, ALL = 1 << N, nm = some(K.NAMES, N).sort(), job = Array.from({ length: N }, (_, i) => TRADE[i % (N > 12 ? 5 : 4)]), jobs = shuf(job), who = m => nm.filter((_, i) => m >> i & 1);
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
      draw(); return { hint() { const i = [...Array(z.N).keys()].find(i => !known.has(i) && sure(i)); if (i !== undefined) { sel = i; draw(); ui.say(`You have enough to judge ${z.nm[i]}.`); } }, solve() { z.order.forEach(i => { if (!known.has(i)) open(i); }); } };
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
      const { pick, shuf } = tools(r), [y, m, d] = (date || '1970-1-1').split('-').map(Number), n = QUOTES.length, [text, by] = !date && root.Live && Math.random() < .85 && newQuote() || QUOTES[date ? ORDER[(Math.round(Date.UTC(y, m - 1, d) / 864e5) % n + n) % n] : unseen(pick)];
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
      draw(); return { hint() { const bad = Object.keys(g).filter(c => g[c] !== real[c]); if (bad.length) { bad.forEach(c => delete g[c]); ui.say(`Cleared ${bad.length} wrong ${bad.length === 1 ? 'letter' : 'letters'}.`); } else { const c = g[code[k]] ? code.find(c => !g[c]) : code[k]; g[c] = real[c]; lock.add(c); next(); } test(); }, solve() { code.forEach(c => g[c] = real[c]); test(); } };
    }
  };

  /* ---------- Color Drift ---------- */
  // Colors are blended in OKLab, where equal steps look equally far apart
  const rgb = ([L, a, b]) => { const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(v => v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055); };
  const drift = {
    name: 'Color Drift', topic: 'Color gradient', how: 'Swap tiles until the colors blend smoothly in every direction. Dotted tiles are already in place.', color: '#dfe2e6', art: '▦',
    make(r, lv) {
      const { shuf } = tools(r), [W, H] = lv < 3 ? [4, 5] : lv < 5 ? [5, 6] : [6, 7], gap = lv < 3 ? .055 : lv < 5 ? .042 : .034, N = W * H;
      for (;;) {
        const h0 = r() * 6.283, way = r() < .5 ? 1 : -1, C = [0, 1, 3, 2].map(i => { const t = h0 + way * i * (.7 + r() * .9), c = .06 + r() * .13; return [.42 + r() * .5, c * Math.cos(t), c * Math.sin(t)]; });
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
      draw(); return { hint() { if (over) return; const i = now.findIndex((c, k) => c !== k); pin.add(i); swap(i, now.indexOf(i)); if (!over) ui.say('One tile is now locked in place.'); }, solve() { now.forEach((_, i) => now[i] = i); over = true; draw(); ui.done(); } };
    }
  };

  /* ---------- Ricochet ---------- */
  const FULL = new Set(); { let p = ''; for (const m of root.Words.all.matchAll(/([A-N])([a-z]+)/g)) FULL.add(p = p.slice(0, m[1].charCodeAt(0) - 65) + m[2]); }
  const mask = w => [...w].reduce((m, c) => m | 1 << c.charCodeAt(0) - 97, 0), SEED = root.Words.seed.split(' ').map(w => ({ w, m: mask(w) })), STARTS = {}; for (const x of SEED) (STARTS[x.w[0]] = STARTS[x.w[0]] || []).push(x);
  const RARE = mask('jqxz'), VOWELS = mask('aeiou'), checked = {};
  // For words missing from the built-in list: ask an online dictionary, names excluded
  async function lookUp(w) {
    if (w in checked) return checked[w]; const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 4000);
    try { const r = await fetch(`https://api.datamuse.com/words?sp=${w}&md=dp&max=1`, { signal: ctl.signal, credentials: 'omit' }), x = (await r.json())[0]; return checked[w] = !!(x && x.word === w && x.defs && !(x.tags || []).includes('prop') && !/[A-Z]/.test(x.defHeadword || '') && !/abbreviation|initialism|misspelling|surname/i.test(x.defs[0])); } catch (e) { return false; } finally { clearTimeout(t); }
  }
  const ricochet = {
    name: 'Ricochet', topic: 'Like Letter Boxed', how: 'Use every letter. Each word starts with the last letter of the one before, and two letters in a row must come from different sides.', color: '#a6ec8a', art: '◇',
    make(r, lv) {
      const { pick, shuf } = tools(r);
      for (;;) {
        const a = pick(SEED), end = a.w[a.w.length - 1], fits = (STARTS[end] || []).filter(b => bits(a.m | b.m) === 12 && b.w !== a.w); if (!fits.length) continue;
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
      const words = []; let cur = [], busy = false, over = false, hints = 0;
      h(el, `<p class="trace" aria-live="polite"></p><p class="left"></p><div class="rc"><svg viewBox="0 0 300 300" aria-hidden="true"></svg>${L.map((c, i) => `<button data-i="${i}" style="left:${OUT[i][0] / 3}%;top:${OUT[i][1] / 3}%">${c.toUpperCase()}</button>`).join('')}</div><div class="btns"><button class="go ln" data-a="del">Delete</button><button class="go ln" data-a="new">Start over</button><button class="go" data-a="go">Enter</button></div>`);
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
      const accept = w => { words.push(w); cur = [at(w[w.length - 1])]; if (new Set(words.join('')).size === 12) { over = true; cur = []; el.querySelector('.btns').remove(); draw(); const n = words.length; if (n > 2) el.insertAdjacentHTML('beforeend', `<p>It can be done in two: <b>${z.best.map(cap).join(' – ')}</b></p>`); ui.done(`in ${n} ${n === 1 ? 'word' : 'words'}` + (n <= z.par ? n <= 2 ? ', which is as good as it gets' : `, inside the goal of ${z.par}` : `. The goal was ${z.par}`)); } else { ui.say(`${cap(w)} counts.`); draw(); } };
      const enter = async () => {
        if (over || busy) return; const w = text(); if (w.length < 3) return ui.say('Words need at least three letters.'); if (words.includes(w)) return ui.say('You already used that word.');
        if (FULL.has(w)) return accept(w); busy = true; ui.say(`Checking ${cap(w)}…`); const ok = await lookUp(w); busy = false; if (over || !el.isConnected) return; if (ok) accept(w); else ui.say(`${cap(w)} is not in the word list.`);
      };
      ui.keys(document.createElement('div'), c => { if (c === '⌫') return del(); const i = at(c); if (i >= 0) add(i); else ui.say(`There is no ${c.toUpperCase()} in this square.`); });
      el.addEventListener('click', e => { const b = e.target.closest('[data-i]'), a = e.target.closest('[data-a]'); if (b) add(+b.dataset.i); else if (a && a.dataset.a === 'go') enter(); else if (a && a.dataset.a === 'del') del(); else if (a && !over && !busy) { words.length = 0; cur = []; draw(); ui.say('Fresh start.'); } });
      draw(); return { enter, hint() {
        if (over || busy) return; hints++; const [a, b] = z.best; if (hints === 1) return ui.say(`Two words can do it. The first has ${a.length} letters and starts with ${a[0].toUpperCase()}.`);
        if (hints === 2) return ui.say(`The second has ${b.length} letters. The first begins ${a.slice(0, 3).toUpperCase()}.`); if (words[0] !== a) { words.length = 0; accept(a); return ui.say(`The first word is ${cap(a)}. Your turn to finish.`); } words.length = 1; accept(b);
      }, solve() { words.length = 0; z.best.forEach(accept); } };
    }
  };

  root.Puzzles = { list: { ricochet, crossword, bent, lines, cross, groups, hatch, alibi, crypt, drift }, seeded, HOLD, calc, FULL };
})(typeof window === 'undefined' ? globalThis : window);
