/* Potion Shelf: pour until every bottle holds one color. A bottle is a string of color letters, bottom first.
   Twists: hidden layers, a corked bottle that pops open once enough potions are finished, a labelled bottle that takes one color. */
(function (root) {
  'use strict';
  const COLORS = [['red', '#dd5560', '♥'], ['gold', '#f3c844', '★'], ['blue', '#5b8fe3', '●'], ['green', '#6cbb70', '♣'], ['violet', '#9a6ad4', '◆'], ['orange', '#ee8d3f', '▲'], ['pink', '#f094bb', '✿'], ['teal', '#39aaa6', '■'], ['cream', '#f1e4cb', '✚']].map(([n, c, s]) => ({ n, c, s: s + '\uFE0E' })), A = 'abcdefghi', LAST = s => s[s.length - 1];
  const done = s => s.length === 4 && s === s[0].repeat(4), finished = b => b.reduce((n, s) => n + (done(s) ? 1 : 0), 0), won = b => b.every(s => !s || done(s)), shut = (z, b, i) => z.cork[i] > 0 && finished(b) < z.cork[i];
  // How many layers would move, 0 if the pour is not allowed
  const flow = (z, b, i, j) => { const s = b[i], t = b[j]; if (i === j || !s || t.length > 3 || done(s) || shut(z, b, i) || shut(z, b, j)) return 0; const c = LAST(s); if (t && LAST(t) !== c || z.only[j] && z.only[j] !== c) return 0; let n = 0; while (n < s.length && s[s.length - 1 - n] === c) n++; return Math.min(n, 4 - t.length); };
  const pour = (b, i, j, n) => { const o = b.slice(); o[j] += o[i].slice(-n); o[i] = o[i].slice(0, -n); return o; };
  const mess = b => { let n = 0; for (const s of b) for (let i = 1; i < s.length; i++) if (s[i] !== s[i - 1]) n += 1; const tops = {}; for (const s of b) if (s) { const c = s[0]; if (tops[c]) n += .6; tops[c] = 1; } return n - finished(b) * .3 - b.filter(s => !s).length * .2; };
  // A good solution, not always the very shortest: keep the tidiest shelves at every step
  const plan = (z, b0, width = 50) => {
    if (won(b0)) return []; let row = [{ b: b0, m: null, up: null }]; const seen = new Set(), key = b => b.map((s, i) => s + (z.only[i] || '') + (z.cork[i] ? '!' : '')).sort().join(); seen.add(key(b0));
    for (let d = 0; d < 90 && row.length; d++) { const next = []; for (const x of row) for (let i = 0; i < b0.length; i++) for (let j = 0, blank = false; j < b0.length; j++) { const n = flow(z, x.b, i, j); if (!n) continue; if (!x.b[j] && !z.only[j]) { if (blank || x.b[i] === x.b[i][0].repeat(x.b[i].length)) continue; blank = true; } const b = pour(x.b, i, j, n), k = key(b); if (seen.has(k)) continue; seen.add(k); const y = { b, m: [i, j], up: x, v: mess(b) }; if (won(b)) { const path = []; for (let q = y; q.m; q = q.up) path.push(q.m); return path.reverse(); } next.push(y); } next.sort((p, q) => p.v - q.v); row = next.slice(0, width); }
    return null;
  };
  const flask = (cols, x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${cols.map((c, i) => `<path d="M-13 ${22 - i * 13}H13V${35 - i * 13}H-13Z" fill="${c}"/>`).join('')}<path d="M-8 -26V-16Q-15 -13 -15 -5V28Q-15 37 -6 37H6Q15 37 15 28V-5Q15 -13 8 -16V-26Z" fill="#ffffff2a" stroke="#f6e2c6" stroke-width="3"/><path d="M-10 -28H10" stroke="#f6e2c6" stroke-width="4" stroke-linecap="round"/></g>`;
  const PIC = `<clipPath id="psp"><circle cx="100" cy="56" r="44"/></clipPath><g clip-path="url(#psp)"><path d="M50 6H150V110H50Z" fill="#3a2744"/><path d="M50 86H150V94H50Z" fill="#9a653f"/>${flask(['#dd5560', '#dd5560', '#f3c844'], 82, 50, .95)}${flask(['#5b8fe3', '#6cbb70'], 118, 50, .95)}</g>`;

  const game = {
    name: 'Potion Shelf', topic: 'Pour and sort', how: 'Pour like onto like, until every bottle holds a single color.', color: '#c9a3e0', theme: 'brew', art: '⚗', pic: PIC,
    make(r, lv) {
      const int = (a, b) => a + Math.floor(r() * (b - a + 1)), shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; }, k = [4, 4, 5, 6, 7, 8][lv] || 6, tw = shuf(['hide', 'cork', 'label']).slice(0, lv < 2 ? 0 : lv < 5 ? 1 : 2);
      for (let tries = 0; ; tries++) {
        const c = shuf([...A]).slice(0, k), all = shuf(c.flatMap(x => [x, x, x, x])), b = Array.from({ length: k }, (_, i) => all.slice(i * 4, i * 4 + 4).join('')); if (b.some(done)) continue; const on = q => tw.includes(q) && tries < 60;
        b.push('', ''); const z = { b, only: b.map(() => ''), cork: b.map(() => 0), hide: b.map((s, i) => on('hide') && s && i % 2 === tries % 2 ? 3 : 0) }; if (on('cork')) { z.cork[int(0, k - 1)] = lv > 3 ? 2 : 1; } if (on('label')) { z.only[k] = c[int(0, k - 1)]; if (lv < 4) { z.b.push(''); z.only.push(''); z.cork.push(0); z.hide.push(0); } }
        const p = plan(z, z.b); if (p && p.length >= k * 2) return { ...z, par: p.length };
      }
    },
    mount(el, z, ui) {
      const Art = root.CargoArt, N = z.b.length, COL = c => COLORS[A.indexOf(c)]; let b = z.b.slice(), hide = z.hide.slice(), sel = -1, back = [], over = false, moves = 0, timers = [], fast = false; const still = root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      const per = N < 6 ? N : Math.ceil(N / 2), rows = []; for (let i = 0; i < N; i += per) rows.push([...Array(Math.min(per, N - i)).keys()].map(j => i + j));
      const herb = (x, c, h) => `<g class="hb0" style="transform-origin:${x}px 6px"><path d="M${x} 6V${h}" stroke="#8a6a4a" stroke-width="2"/><path d="M${x} ${h - 8}q-13 4 -11 20q9 -4 11 -14q2 10 11 14q2 -16 -11 -20ZM${x} ${h - 2}q-6 10 0 22q6 -12 0 -22Z" fill="${c}"/></g>`;
      el.innerHTML = `<div class="ps"><svg class="pst" viewBox="0 0 360 56" aria-hidden="true"><path d="M0 4H360V9H0Z" fill="#7b4d33"/>${herb(30, '#7a9e62', 24)}${herb(62, '#a57fb8', 18)}${herb(92, '#7a9e62', 28)}${herb(268, '#c98a6a', 22)}${herb(300, '#7a9e62', 28)}${herb(332, '#a57fb8', 18)}<circle cx="180" cy="34" r="24" fill="#ffd76622"/><path d="M180 6V18" stroke="#8a6a4a" stroke-width="2"/><path d="M170 18H190L193 24V42L188 48H172L167 42V24Z" fill="#7b4d33"/><path d="M171 25H189V42H171Z" fill="#ffd766"/><path d="M180 28q6 7 0 12q-6 -5 0 -12" fill="#ee8d3f"/></svg>${rows.map(q => `<div class="shf">${q.map(i => `<button class="bl" data-b="${i}"><em></em><span class="vial">${'<i></i>'.repeat(4)}</span><small></small></button>`).join('')}</div>`).join('')}</div>
        <p class="left"></p><div class="btns ob">${Art.tool('undo', 'Undo')}${Art.tool('new', 'Restart')}${Art.tool('hint', 'Hint')}<span></span></div>`;
      const $ = s => el.querySelector(s), box = $('.ps'), B = [...el.querySelectorAll('.bl')]; $('.ob span').innerHTML = '<b class="hp"></b>'; $('.left').remove();
      const reveal = () => { b.forEach((s, i) => { if (hide[i] >= s.length) hide[i] = Math.max(0, s.length - 1); }); };
      function draw() {
        B.forEach((e, i) => { const s = b[i], cork = shut(z, b, i), full = done(s); e.className = `bl${sel === i ? ' up' : ''}${full ? ' ok' : ''}${cork ? ' shut' : ''}`; [...e.querySelectorAll('i')].forEach((l, j) => { const c = s[j]; if (!c) { l.className = ''; return; } const q = j < hide[i], C = COL(c); l.className = 'on' + (q ? ' unk' : ''); l.style.background = q ? '' : C.c; l.textContent = q ? '?' : C.s; });
          e.querySelector('em').innerHTML = cork || full ? '<svg viewBox="0 0 30 16" aria-hidden="true"><path d="M5 0H25L23 16H7Z" fill="#c08a58"/><path d="M5 0H25L24.500 4H5.500Z" fill="#dcae7c"/></svg>' : ''; const lab = e.querySelector('small'); lab.innerHTML = cork ? `opens after ${z.cork[i]}` : z.only[i] ? `<u style="background:${COL(z.only[i]).c}">${COL(z.only[i]).s}</u> only` : ''; lab.hidden = !lab.innerHTML;
          e.setAttribute('aria-pressed', sel === i); e.setAttribute('aria-label', `Bottle ${i + 1}${cork ? `, corked until ${z.cork[i]} finished` : ''}${z.only[i] ? `, takes only ${COL(z.only[i]).n}` : ''}: ${s ? [...s].map((c, j) => j < hide[i] ? 'hidden' : COL(c).n).reverse().join(', ') + ' from the top' : 'empty'}${full ? ', finished' : ''}`); });
        const h = $('.hp'); if (h) h.innerHTML = `${moves} ${moves === 1 ? 'pour' : 'pours'}<small>par ${z.par}</small>`;
      }
      const settle = () => { timers.forEach(clearTimeout); timers = []; el.querySelectorAll('.strm').forEach(x => x.remove()); B.forEach(e => { e.style.transform = ''; e.style.zIndex = ''; }); draw(); };
      const end = () => { over = true; $('.ob').remove(); B.forEach((e, i) => { e.style.setProperty('--n', i * 80 + 'ms'); if (b[i]) e.classList.add('yay'); }); ui.done(`in ${moves} pours. ${moves < z.par ? `You beat the par of ${z.par}!` : moves === z.par ? 'Right on par' : `Par is ${z.par}`}`.replace(/!$/, '')); };
      const go = (i, j) => {
        settle(); const n = flow(z, b, i, j); if (!n) return false; const c = LAST(b[i]), was = finished(b); back.push([b, hide.slice()]); b = pour(b, i, j, n); hide[i] = Math.min(hide[i], Math.max(0, b[i].length - 1)); moves++; sel = -1; const popped = finished(b) > was && z.cork.some((k, q) => k && k === finished(b)); ui.say(popped ? 'Pop! The corked bottle is open.' : ''); const win = won(b);
        if (fast || still) { draw(); } else { const p = B[i], q = B[j], a = p.getBoundingClientRect(), t = q.getBoundingClientRect(), left = t.x < a.x || t.x === a.x && i % per >= per / 2, w = a.width; p.className = 'bl fly'; p.style.zIndex = 9; p.style.transform = `translate(${t.x - a.x + (left ? w * .95 : -w * .95)}px,${t.y - a.y - a.height * .42}px) rotate(${left ? -68 : 68}deg)`;
          timers.push(setTimeout(() => { const s = document.createElement('div'), r = box.getBoundingClientRect(); s.className = 'strm'; s.style.cssText = `left:${t.x - r.x + t.width / 2 - 3}px;top:${t.y - r.y - 6}px;height:${t.height * .8}px;background:${COL(c).c}`; box.append(s); const f = p.style.transform; draw(); p.classList.add('fly'); p.style.transform = f; }, 260), setTimeout(() => { el.querySelectorAll('.strm').forEach(x => x.remove()); p.style.transform = ''; }, 520), setTimeout(() => { p.classList.remove('fly'); p.style.zIndex = ''; }, 760)); }
        if (win) end(); return true;
      };
      const no = (i, t) => { ui.say(t); B[i].classList.remove('no'); void B[i].offsetWidth; B[i].classList.add('no'); };
      const tap = i => { if (over) return; if (sel === i) { sel = -1; ui.say(''); return draw(); } if (sel >= 0 && go(sel, i)) return; if (sel >= 0 && !shut(z, b, i) && (!b[i] || done(b[i]))) return no(i, z.only[i] && LAST(b[sel]) !== z.only[i] ? `That bottle takes only ${COL(z.only[i]).n}.` : 'That does not pour there.'); if (shut(z, b, i)) return no(i, `Finish ${z.cork[i] === 1 ? 'one potion' : z.cork[i] + ' potions'} to open this bottle.`); if (!b[i]) return ui.say('That bottle is empty. Pick one to pour from.'); if (done(b[i])) return ui.say('That potion is finished.'); sel = i; ui.say(''); draw(); };
      const undo = () => { if (over) return; settle(); if (sel >= 0) sel = -1; else if (back.length) { const [x] = back.pop(); b = x; moves++; } else return ui.say('Nothing to undo yet.'); ui.say(''); draw(); };
      const hint = () => { if (over) return; settle(); const p = plan(z, b) || plan(z, b, 300); if (!p) return ui.say('This shelf is stuck. Undo a pour or two.'); go(...p[0]); if (!over) ui.say(`Poured one for you. About ${p.length - 1} to go.`); };
      el.addEventListener('click', e => { const q = e.target.closest('[data-b]'), a = e.target.closest('[data-a]'); if (q) tap(+q.dataset.b); else if (a && a.dataset.a === 'undo') undo(); else if (a && a.dataset.a === 'hint') hint(); else if (a && !over) { settle(); b = z.b.slice(); hide = z.hide.slice(); back = []; moves = 0; sel = -1; ui.say('Back to the start.'); draw(); } });
      box.style.setProperty('--per', per); reveal(); draw(); return { press(k) { if (k !== 'Backspace') return false; undo(); return true; }, hint, solve() { fast = true; settle(); for (let i = 0; i < 120 && !over; i++) { const p = plan(z, b) || plan(z, b, 300); if (!p) break; for (const m of p) go(...m); } } };
    }
  };
  root.Shelf = { game, plan, flow, pour, won };
})(typeof window === 'undefined' ? globalThis : window);
