/* Odd Cargo: a river crossing with stacked rules. Needs cargo-art.js. puzzles.js adds it to the list.
   A position is: who is on the near bank (a), who is on the island (b), where the boat is (p: 0 near, 1 island, 2 far),
   whether the seasick passenger has ridden (k), and how many crossings have been made (t). */
(function (root) {
  'use strict';
  const Art = root.CargoArt, { L, F, S, C } = Art, cap = s => s[0].toUpperCase() + s.slice(1), bits = x => { let n = 0; for (; x; x &= x - 1) n++; return n; };
  // name, what it does to others, weight
  const CREW = [['dragon', 'scorches', 4], ['unicorn', 'pokes', 3], ['wizard', 'hexes', 2], ['fairy', 'pranks', 1], ['vampire', 'bites', 2], ['mermaid', 'splashes', 2], ['ghost', 'haunts', 1], ['fox', 'chases', 1], ['sheep', 'nibbles', 2], ['frog', 'licks', 1], ['owl', 'swoops on', 1], ['ogre', 'squashes', 4], ['snake', 'squeezes', 1], ['goat', 'headbutts', 2], ['bat', 'spooks', 1], ['robot', 'zaps', 3], ['elf', 'tickles', 2], ['bear', 'sits on', 4], ['raccoon', 'robs', 1], ['wolf', 'growls at', 3], ['dinosaur', 'stomps on', 4], ['octopus', 'tangles up', 2], ['alien', 'beams up', 2], ['zombie', 'chews on', 3], ['witch', 'jinxes', 2], ['mummy', 'wraps up', 2], ['hedgehog', 'prickles', 1], ['cat', 'scratches', 1], ['pumpkin', 'startles', 2], ['yeti', 'freezes', 4]];
  const GOODS = [['crystal ball', 2], ['spellbook', 1], ['potion', 1], ['crown', 1], ['cheese', 1], ['honey pot', 2], ['present', 2], ['lantern', 1], ['statue', 4], ['violin', 1], ['carrot', 1], ['cupcake', 1], ['diamond', 1], ['magic hat', 1], ['broom', 1], ['treasure chest', 4], ['drum', 2], ['candle', 1], ['apple', 1], ['teapot', 1]];
  const rule = (z, k) => z.rules.find(q => q.k === k), SKY = ['moon', 'fog', 'tide', 'isle', 'row'];
  const full = (z, t) => !!rule(z, 'moon') && t % 3 === 0, foggy = (z, t) => !!rule(z, 'fog') && t % 3 === 2, low = (z, t) => !!rule(z, 'tide') && (t % 4 === 3 || t % 4 === 0), room = (z, t) => z.seats - (low(z, t) ? 1 : 0);

  // What goes wrong in a group nobody is watching
  const trouble = (z, m, fog, moon) => {
    if (m) for (const q of z.rules) {
      const a = m >> q.a & 1, live = m & z.alive; if (!a) continue;
      if (q.k === 'hit' && m >> q.b & 1 && (fog || !(q.g >= 0 && m >> q.g & 1))) return q; if (q.k === 'lone' && live === 1 << q.a) return q; if (q.k === 'miss' && !(m >> q.b & 1)) return q;
      if (q.k === 'crowd' && bits(m) > 3) return q; if (q.k === 'moon' && moon && live !== 1 << q.a) return q;
    } return null;
  };
  // Why a boatload is not allowed on this crossing
  const cannot = (z, s, sick, t) => {
    if (bits(s) > room(z, t)) return { k: low(z, t) ? 'low' : 'seats' }; if (z.cap && z.who.reduce((n, w, i) => n + (s >> i & 1 ? w.wt : 0), 0) > z.cap) return { k: 'cap' };
    for (const q of z.rules) { const a = s >> q.a & 1, b = s >> q.b & 1; if (q.k === 'row' && !(s & q.m) || q.k === 'own' && a && !b || q.k === 'apart' && a && b || q.k === 'sick' && a && sick) return q; } return null;
  };
  const START = z => ({ a: (1 << z.who.length) - 1, b: 0, p: 0, k: 0, t: 0 });
  // Shortest way to finish: how many crossings, how many equally short ways, and the first move
  const sail = (z, o, most = 36) => {
    const n = z.who.length, ALL = (1 << n) - 1, sick = rule(z, 'sick'), mark = sick ? 1 << sick.a : 0, isle = rule(z, 'isle'), per = (rule(z, 'moon') || rule(z, 'fog') ? 3 : 1) * (rule(z, 'tide') ? 4 : 1), bad = [], loads = {};
    const table = (f, m) => { const i = f | m << 1; if (!bad[i]) { bad[i] = new Uint8Array(ALL + 1); for (let x = 1; x <= ALL; x++) bad[i][x] = trouble(z, x, f, m) ? 1 : 0; } return bad[i]; };
    const carry = t => { const i = room(z, t); if (!loads[i]) { loads[i] = []; for (let s = 0; s <= ALL; s++) if (bits(s) <= i && !cannot(z, s, 0, t)) loads[i].push(s); } return loads[i]; };
    const key = (a, b, p, k, t) => (((a << n | b) * 3 + p) * 2 + k) * 12 + t % per; let row = [{ ...o, w: 1, f: -1 }]; const seen = new Set([key(o.a, o.b, o.p, o.k, o.t)]);
    for (let d = 1; row.length && d <= most && seen.size < 40000; d++) {
      const next = new Map(), t = o.t + d, B = table(foggy(z, t) ? 1 : 0, full(z, t) ? 1 : 0), ls = carry(t); let won = 0, first = -1;
      for (const x of row) {
        const at = [x.a, x.b, ALL & ~x.a & ~x.b], p = x.p, here = at[p]; if (B[at[p === 0 ? 1 : 0]] && B[at[p === 2 ? 1 : 2]]) continue;
        for (const s of ls) {
          if (s & ~here || x.k && s & mark || B[here ^ s]) continue;
          for (let q = 0; q < 3; q++) {
            if (q === p || !isle && q === 1 || B[at[q]] || isle && B[at[3 - p - q]]) continue; const g = at.slice(); g[p] ^= s; g[q] |= s; if (isle && q === 1 && bits(g[1]) > isle.n) continue;
            const f = x.f < 0 ? s | q << n : x.f; if (!g[0] && !g[1]) { won += x.w; if (first < 0) first = f; continue; }
            const k = x.k || s & mark ? 1 : 0, id = key(g[0], g[1], q, k, t); if (seen.has(id)) continue; const y = next.get(id); if (y) y.w += x.w; else next.set(id, { a: g[0], b: g[1], p: q, k, w: x.w, f });
          }
        }
      }
      if (won) return { d, w: won, s: first & ALL, q: first >> n }; next.forEach((_, id) => seen.add(id)); row = [...next.values()];
    } return null;
  };

  // A paper boat with a frog in it, for the home screen
  const PIC = `<clipPath id="ocp"><circle cx="100" cy="56" r="44"/></clipPath><g clip-path="url(#ocp)"><path d="M50 6H150V110H50Z" fill="#1b2747"/>${F('#f8e9bf', C(124, 32, 10))}${L('#2f4a78', 'M50 66L74 40L92 60L112 44L150 68V110H50Z')}${L('#3b73a3', 'M50 72Q75 66 100 72T150 72V110H50Z')}<svg x="79" y="32" width="40" height="45" viewBox="0 0 64 72">${Art.A.frog}</svg>${L('#b06f43', 'M62 68L74 73H126L138 68L128 88H72Z')}</g>`;

  // Journey: ten chapters of six stops, each bringing in one idea, then open water for as long as you like
  const CH = [['Quiet Water', 'Some passengers should not be left together.', 'fox', '#48906d'], ['Keeping the Peace', 'A calm friend can stop a fight. Some hate being alone.', 'wizard', '#7d62ad'], ['Best Friends', 'Some cry without a friend. Others hate a crowd.', 'sheep', '#d996a3'], ['Heavy Cargo', 'Watch the weight, and who may carry what.', 'bear', '#a26a48'], ['The Island', 'A handy place to leave someone for a while.', 'owl', '#4d918d'], ['All Hands', 'Rowers, grudges and seasick sailors.', 'ogre', '#5c8a78'], ['Low Tide', 'When the water drops, the boat loses a seat.', 'mermaid', '#5d83b3'], ['Full Moon', 'Every third crossing, someone turns wild.', 'wolf', '#7986a4'], ['Into the Fog', 'Nobody can keep the peace in fog.', 'ghost', '#8fa3bb'], ['The Long River', 'Two twists at once. Good luck, captain.', 'dragon', '#b5505c']];
  const STOPS = CH.length * 6, SHOW = [['hit'], ['guard', 'lone'], ['miss', 'crowd'], ['cap', 'own'], ['isle'], ['row', 'apart', 'sick'], ['tide'], ['moon'], ['fog'], []];
  const road = (n, r) => {
    const c = Math.min(9, (n - 1) / 6 | 0), i = (n - 1) % 6, late = i > 3 || n > STOPS, W = ['isle', 'row', 'tide', 'moon', 'fog'], show = SHOW[c].length ? [SHOW[c][i % SHOW[c].length]] : [], a = r() * 5 | 0;
    return { lv: [1, 2, 3, 4, 3, 3, 4, 4, 4, 5][c], nc: [3, 4, 4, 4, 4, 4, 4, 4, 5, 5][c] + (late ? 1 : 0), ni: c ? c === 3 ? 2 : 1 : i % 2, lo: [5, 5, 7, 7, 7, 7, 7, 7, 7, 9][c] + (late && c > 1 && c < 9 ? 2 : 0), hi: [9, 9, 11, 11, 13, 13, 13, 13, 13, 19][c], min: [1, 2, 3, 3, 3, 3, 3, 3, 3, 4][c] + (i > 2 ? 1 : 0),
      allow: SHOW.slice(0, c + 1).flat(), show, want: c > 8 ? [W[a], W[(a + 1 + (r() * 4 | 0)) % 5]] : show.filter(k => W.includes(k)), tip: n <= STOPS && i === 0 ? CH[c][1] : '' };
  };
  const FIRST = { who: [{ n: 'fox', v: 'chases', wt: 1 }, { n: 'sheep', v: 'nibbles', wt: 2 }, { n: 'carrot', wt: 1 }], rules: [{ k: 'hit', a: 0, b: 1, g: -1 }, { k: 'hit', a: 1, b: 2, g: -1 }], seats: 1, cap: 0, alive: 3, best: 7 };

  const game = {
    name: 'Odd Cargo', topic: 'River crossing', how: 'Get everyone across. They behave only while you are with them.', color: '#a9bdf0', theme: 'night', art: '⛵', pic: PIC,
    journey: {
      stops: STOPS, name: n => n > STOPS ? 'Open Water' : CH[(n - 1) / 6 | 0][0], tip: n => n === 1 ? 'Welcome aboard! Tap a passenger to board, then cross.' : n > STOPS ? '' : (n - 1) % 6 ? '' : CH[(n - 1) / 6 | 0][1],
      make: (n, r) => n === 1 ? FIRST : game.make(r, 0, null, road(n, r)),
      // done: stop number -> stars
      map(el, done, open) {
        let now = 1; while (done[now]) now++; const X = [9, 27, 44, 61, 77, 92], Y = [58, 24, 56, 28, 60, 34], star = '<svg viewBox="0 0 12 12"><path d="M6 .8 7.600 4.200l3.700.4-2.800 2.500.8 3.700L6 8.900 2.700 10.800l.8-3.700L.7 4.600l3.700-.4z"/></svg>';
        const stop = (n, i) => `<button data-n="${n}" style="left:${X[i]}%;top:${Y[i]}px" class="${n === now ? 'here' : done[n] ? 'did' : ''}" ${n > now ? 'disabled' : ''} aria-label="Stop ${n}, ${done[n] ? done[n] + (done[n] === 1 ? ' star' : ' stars') : n > now ? 'locked' : 'next'}">${n}${done[n] ? `<i>${star.repeat(done[n])}</i>` : ''}</button>`, line = f => `M-10 60${X.map((x, i) => `L${x * 3.6} ${Y[i] + 23}`).join('')}L380 60`;
        const curve = 'M-10 88C10 88 20 81 32 81S78 47 97 47S140 79 158 79S200 51 220 51S258 83 277 83S315 57 331 57S360 74 380 74';
        el.innerHTML = `<div class="jmap">${CH.map(([t, p, a, col], c) => { const got = [1, 2, 3, 4, 5, 6].filter(i => done[c * 6 + i]).length; return `<section class="${c * 6 + 1 > now ? 'dim' : ''}"><div class="jt">${Art.svg(a)}<div><h3>${c + 1}. ${t}</h3><p>${p}</p></div><b>${got}/6</b></div><div class="jw"><svg viewBox="0 0 360 116" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H360V116H0Z" fill="${col}"/><path d="M0 0H360V116H0Z" fill="#141d38" opacity=".45"/><path d="${curve}" fill="none" stroke="#0a1026" stroke-width="46" opacity=".35"/><path d="${curve}" fill="none" stroke="#b89968" stroke-width="43"/><path d="${curve}" fill="none" stroke="#4079a8" stroke-width="37"/><path d="${curve}" fill="none" stroke="#5b95c4" stroke-width="2.500" stroke-dasharray="14 18" stroke-linecap="round"/></svg>${X.map((_, i) => stop(c * 6 + i + 1, i)).join('')}</div></section>`; }).join('')}<section class="${now > STOPS ? '' : 'dim'}"><div class="jt">${Art.svg('octopus')}<div><h3>Open Water</h3><p>${now > STOPS ? `You are at stop ${now}. The river never ends.` : 'Finish the river to sail on forever.'}</p></div></div></section></div>
          <div class="btns ob"><button class="go ln" data-m="day">Daily</button><button class="go ln" data-m="any">Random</button><button class="go" data-n="${now}">${now > 1 ? `Sail to stop ${now}` : 'Set sail'}</button></div>`;
        el.onclick = e => { const n = e.target.closest('[data-n]'), m = e.target.closest('[data-m]'); if (n) open(+n.dataset.n); else if (m) open(m.dataset.m); }; const h = el.querySelector('.here'); if (h && now > 6) h.closest('section').scrollIntoView({ block: 'center' });
      }
    },
    make(r, lv, date, road) {
      const int = (a, b) => a + Math.floor(r() * (b - a + 1)), pick = a => a[Math.floor(r() * a.length)], shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; }, some = (a, n) => shuf(a).slice(0, n);
      if (road) lv = road.lv; const [lo, hi, min] = road ? [road.lo, road.hi, road.min] : [[5, 7, 3], [pick([5, 7]), 9, 3], [7, 9, 4], [7, 11, 4], [9, 13, 5], [pick([11, 13]), 21, 5]][lv] || [7, 9, 4];
      const wish = () => road ? road.want : lv < 2 ? [] : lv === 2 ? r() < .6 ? [pick(['isle', 'row'])] : [] : lv < 5 ? [pick(['isle', 'row', 'tide', 'fog', 'moon'])] : some(['isle', 'row', 'tide', 'fog', 'moon'], 2);
      let want = wish();
      for (let tries = 1; ; tries++) {
        if (tries % (lv > 4 ? 60 : 120) === 0) want = road ? want : tries > 600 ? [] : tries > 100 ? wish().slice(0, 1) : wish(); const late = tries > (lv > 4 ? 50 : 250);
        const nc = road ? road.nc : [4, 4, 5, 5, 5, 6][lv] || 5, ni = road ? road.ni : lv < 2 ? int(0, 1) : lv < 4 ? 1 : int(1, 2), ok = k => !road || road.allow.includes(k), who = [...some(CREW, nc).map(([n, v, wt]) => ({ n, v, wt })), ...some(GOODS, ni).map(([n, wt]) => ({ n, wt }))], rules = [], used = new Set(), crew = [...Array(nc).keys()], I = [...Array(ni).keys()].map(i => i + nc), has = k => want.includes(k);
        const pair = (a, b) => { const k = Math.min(a, b) + '-' + Math.max(a, b); if (a === b || used.has(k)) return false; used.add(k); return true; };
        for (let i = 0, c = int(3, lv < 3 ? 4 : 5); i < c; i++) { const a = pick(crew), b = pick([...crew, ...I, ...I]); if (pair(a, b)) rules.push({ k: 'hit', a, b, g: ok('guard') && (has('fog') || road && road.show[0] === 'guard' ? i < 2 : lv > 1 && r() < .22) ? pick(crew.filter(x => x !== a && x !== b)) : -1 }); }
        if (lv > 1 && r() < .45) rules.push({ k: 'lone', a: pick(crew) }); if (lv > 1 && r() < .4) { const [a, b] = some(crew, 2); if (pair(a, b)) rules.push({ k: 'miss', a, b }); } if (lv > 2 && r() < .3) rules.push({ k: 'crowd', a: pick(crew) });
        if (lv > 2 && r() < .45) rules.push({ k: 'sick', a: pick(crew) }); if (lv > 2) for (const i of I) if (r() < .5) { const o = pick(crew); if (pair(i, o)) rules.push({ k: 'own', a: i, b: o }); } if (lv > 2 && r() < .5) { const [a, b] = some(crew, 2); if (pair(a, b)) rules.push({ k: 'apart', a, b }); }
        if (has('moon')) rules.push({ k: 'moon', a: pick(crew) }); if (has('fog')) rules.push({ k: 'fog' }); if (has('tide')) rules.push({ k: 'tide' }); if (has('isle')) rules.push({ k: 'isle', n: int(1, 2) }); if (has('row')) rules.push({ k: 'row', m: some(crew, int(2, 3)).reduce((m, i) => m | 1 << i, 0) });
        if (road) for (let i = rules.length; i--;) if (!ok(rules[i].k)) rules.splice(i, 1); const seats = has('isle') ? 2 : road && road.show[0] === 'cap' ? pick([2, 3]) : road && lv < 4 ? lv < 2 ? int(1, 2) : 2 : has('row') || has('tide') ? lv > 3 ? pick([2, 3]) : 2 : lv < 2 ? int(1, 2) : lv > 3 && r() < .5 ? 3 : 2, z = { who, rules, seats, cap: ok('cap') && (road && road.show[0] === 'cap' || lv > 3 && r() < .6 || seats === 3) ? int(4, 6) : 0, alive: (1 << nc) - 1 };
        const best = sail(z, START(z), hi); if (!best || best.d < (late ? lv < 2 || road ? Math.min(lo, 7) : Math.min(lo, 9) : lo)) continue;
        // Drop every rule that changes nothing, so each one shown matters
        const same = t => { const b = sail(t, START(t), best.d); return b && b.d === best.d && b.w === best.w; }, trim = () => { for (const q of shuf(z.rules)) { const t = { ...z, rules: z.rules.filter(x => x !== q) }; if (same(t)) z.rules = t.rules; } };
        trim(); if (z.cap && same({ ...z, cap: 0 })) z.cap = 0; for (const q of z.rules) if (q.g >= 0) { const t = { ...z, rules: z.rules.map(x => x === q ? { ...q, g: -1 } : x) }; if (same(t)) z.rules = t.rules; }
        if (rule(z, 'fog') && !z.rules.some(q => q.g >= 0)) z.rules = z.rules.filter(q => q.k !== 'fog');
        if (road && road.show.some(k => k === 'cap' ? !z.cap : k === 'guard' ? !z.rules.some(q => q.g >= 0) : !rule(z, k)) || want.some(k => !rule(z, k)) || z.rules.length + (z.cap ? 1 : 0) < min - (late ? 1 : 0) || best.w > (late ? 80 : 20)) continue;
        const row = rule(z, 'row'), busy = new Set(z.rules.flatMap(q => [q.a, q.b, q.g])); if (!z.cap && who.filter((_, i) => !busy.has(i) && !(row && row.m >> i & 1)).length > 1) continue;
        z.rules.sort((a, b) => SKY.includes(b.k) - SKY.includes(a.k)); return { ...z, best: best.d };
      }
    },

    mount(el, z, ui) {
      const n = z.who.length, ALL = (1 << n) - 1, isle = rule(z, 'isle'), row = rule(z, 'row'), sky = ['moon', 'fog', 'tide'].filter(k => rule(z, k)), N = i => 'the ' + z.who[i].n, U = i => cap(N(i)), ids = z.who.map((_, i) => i), names = (m, w = 'and') => { const a = ids.filter(i => m >> i & 1).map(N); return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ` ${w} ` + a[a.length - 1]; }, PLACE = ['near bank', 'island', 'far bank'];
      let st = START(z), boat = 0, back = [], over = false, ride = null, helped = 0, timer = 0, fast = false, last = -1, g = null; const still = root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      const text = q => ({ hit: () => `${U(q.a)} ${z.who[q.a].v} ${N(q.b)}${q.g >= 0 ? `, unless ${N(q.g)} is there` : ''}.`, lone: () => `${U(q.a)} panics if left alone.`, miss: () => `${U(q.a)} cries if left without ${N(q.b)}.`, crowd: () => `${U(q.a)} hates groups of four or more.`, sick: () => `${U(q.a)} gets seasick and can ride only once.`, own: () => `${U(q.a)} rides only with ${N(q.b)}.`, apart: () => `${U(q.a)} and ${N(q.b)} will not share the boat.`,
        moon: () => `At full moon, ${N(q.a)} ${z.who[q.a].v} any creature left with it.`, fog: () => 'In fog nobody can keep the peace, so every “unless” is off.', tide: () => 'At low tide the boat has one seat less.', isle: () => `The island has room for ${q.n === 1 ? 'one' : 'two'}.`, row: () => `Someone must row: ${names(q.m, 'or')}.`, cap: () => `The boat carries a weight of ${z.cap} at most.` })[q.k]();
      const why = q => q.k === 'seats' ? `The boat holds ${z.seats === 1 ? 'one passenger' : z.seats + ' passengers'}.` : q.k === 'low' ? `The tide is low. There is room for only ${z.seats - 1}.` : q.k === 'cap' ? `That is too heavy. The boat carries ${z.cap}.` : text(q);
      const list = z.rules, about = q => [q.a, q.b, q.g, ...(q.k === 'row' ? ids.filter(i => q.m >> i & 1) : [])], pic = i => Art.svg(z.who[i].n), chip = q => ({ hit: () => `${pic(q.a)}${z.who[q.a].v}${pic(q.b)}${q.g >= 0 ? `unless${pic(q.g)}` : ''}`, lone: () => `${pic(q.a)}panics alone`, miss: () => `${pic(q.a)}cries without${pic(q.b)}`, crowd: () => `${pic(q.a)}hates groups of 4+`, sick: () => `${pic(q.a)}rides only once`, own: () => `${pic(q.a)}rides only with${pic(q.b)}`, apart: () => `${pic(q.a)}won’t ride with${pic(q.b)}`,
        moon: () => `${Art.icon('moon')}${pic(q.a)}${z.who[q.a].v} anyone`, fog: () => `${Art.icon('fog')}no “unless”`, tide: () => `${Art.icon('tide')}one seat less`, isle: () => `${Art.icon('isle')}room for ${q.n === 1 ? 'one' : 'two'}`, row: () => `${Art.icon('row')}rower:${ids.filter(i => q.m >> i & 1).map(pic).join('')}` })[q.k](), tool = Art.tool;
      el.innerHTML = `<div class="oc fy"><div class="sc"></div>${isle ? '<div class="il"></div>' : ''}<div class="bt mv"></div>${z.who.map((w, i) => `<button class="ch" data-p="${i}">${Art.svg(w.n)}<small>${w.n}</small>${z.cap ? `<b>${w.wt}</b>` : ''}</button>`).join('')}<div class="bf mv"></div><div class="fg0" aria-hidden="true"></div><p class="left"></p></div>
        ${sky.length ? '<ol class="fore" aria-label="The next crossings"></ol>' : ''}<ul class="ru">${list.map((q, i) => `<li><button data-r="${i}" aria-label="${text(q)}">${chip(q)}</button></li>`).join('')}</ul>
        <div class="btns ob">${tool('undo', 'Undo')}${tool('new', 'Restart')}${tool('hint', 'Hint')}<span></span></div>`;
      const $ = s => el.querySelector(s), box = $('.oc'), chars = [...el.querySelectorAll('.ch')]; chars.forEach(c => c.style.setProperty('--d', -Math.random() * 6 + 's'));

      // Cut paper: a wavy edge, with a shadow above it and a bright rim
      const sheet = (W, H, y, col, amp, k) => { let d = `M-20 ${y}`; for (let x = -20, i = 0; x < W + 40; x += 60, i++) d += `Q${x + 30} ${y + (i % 2 ? amp : -amp) * (1 + (i * k % 3) / 3)} ${x + 60} ${y}`; d += `V${H + 40}H-20Z`; return `<path d="${d}" fill="#070c1e" opacity=".3" transform="translate(0 -4)"/><path d="${d}" fill="#fff3d2" opacity=".22" transform="translate(0 -1)"/><path d="${d}" fill="${col}"/>`; };
      function layout() {
        const W = box.clientWidth || 360, wide = W > 520, per = Math.floor(W / 62), rows = n > per ? 2 : 1, cols = Math.ceil(n / rows), w = wide ? 66 : rows > 1 ? 52 : 56, h = w * 72 / 64, pitch = h + 14, far = 38 + h, top = far + 20, river = h + (isle ? 92 : 76), shore = top + river, near = shore + h + 6, H = near + (rows - 1) * pitch + 21;
        const bw = 60 + z.seats * (w + 2) + 24, iw = isle ? isle.n * w + 34 : 0, bx = isle ? Math.max(2, (W - bw - iw - 24) / 2) : (W - bw) / 2, ix = isle ? Math.min(W - iw - 4, bx + bw + 24) : 0, iy = top + h * .5 + 62;
        const bank = (i, y0) => { const r = i / cols | 0, k = r ? n - cols : cols; return [(W - k * (W / Math.max(cols, wide ? 7 : 4.2))) / 2 + (i % cols + .5) * (W / Math.max(cols, wide ? 7 : 4.2)) - w / 2, y0 + r * pitch - h]; };
        g = { W, H, w, h, near: i => bank(i, near), far: (j, k) => { const gap = Math.min(wide ? 82 : 70, (W - 8) / k); return [W / 2 + (j - (k - 1) / 2) * gap - w / 2, far - h]; }, dock: p => p === 1 ? [Math.min(ix - bw + 10, bx + 22), iy + 2] : [bx, p ? top + h + 16 : shore + 6], seat: j => 58 + j * (w + 2), isle: j => [ix + 17 + j * w + (isle && isle.n > 1 ? 0 : 0), iy - 14 - h] };
        box.style.height = H + 'px'; box.style.setProperty('--w', w + 'px');
        const mx = W - 58, tree = (x, y, s) => L('#1c3153', `M${x} ${y - 46 * s}L${x + 12 * s} ${y - 22 * s}H${x + 7 * s}L${x + 17 * s} ${y + 6}H${x - 17 * s}L${x - 7 * s} ${y - 22 * s}H${x - 12 * s}Z`), hills = (y, a, col, k) => { let d = `M-10 ${y}`; for (let x = -10, i = 0; x < W + 60; x += 46, i++) d += `L${x + 46} ${y - (i % 2 ? 4 : a * (.55 + (i * k % 5) / 9))}`; return L(col, d + `V${H}H-10Z`); };
        const rnd = i => { const x = Math.sin(i * 127.1 + 11) * 43758.5453; return x - Math.floor(x); }; let stars = ''; for (let i = 0; i < W / 16; i++) stars += `<circle class="${i % 3 ? '' : 'tw'}" style="animation-delay:${-i * .7}s" cx="${rnd(i) * W | 0}" cy="${30 + rnd(i + 99) * (far - h * .5 - 26) | 0}" r="${i % 4 ? .9 : 1.600}"/>`;
        $('.sc').innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><clipPath id="ocm"><circle cx="${mx}" cy="40" r="23"/></clipPath></defs><path d="M0 0H${W}V${H}H0Z" fill="#17213f"/>${F('#1e2b52', C(mx, 40, 62))}${F('#27376533', C(mx, 40, 44))}${F('#263664', C(mx, 40, 38))}<g fill="#f6e7be">${stars}</g>${F('#f8e9bf', C(mx, 40, 23))}${F('#e6d39f', C(mx + 8, 34, 4.500) + C(mx - 7, 48, 3) + C(mx + 5, 50, 2))}<g clip-path="url(#ocm)"><circle class="md" cx="${mx}" cy="40" r="25" fill="#2b3b69"/></g>
          ${hills(far - h * .35, 44, '#2d4573', 3)}${hills(far - h * .12, 24, '#263c66', 2)}${tree(22, far - 12, .9)}${tree(48, far - 8, .65)}${tree(W - 20, far - 10, .95)}${tree(W - 46, far - 8, .6)}${sheet(W, H, far - 20, '#3b765c', 5, 2)}${sheet(W, H, far + 5, '#2f6250', 3, 1)}<path d="M0 ${top}H${W}V${shore + 12}H0Z" fill="#b89968"/>${S('#9d7f53', `M20 ${top + 6}H${W * .3}M${W * .5} ${top + 5}H${W * .8}`, 2)}
          <g class="wa">${sheet(W, H, top + 2, '#4079a8', 3, 2)}<g class="wv">${sheet(W + 60, H, top + river * .28, '#386b97', 4, 1)}</g><g class="wv b">${sheet(W + 60, H, top + river * .54, '#305d86', 4, 2)}</g><g class="wv">${sheet(W + 60, H, top + river * .8, '#284f74', 4, 1)}</g><g class="gl" fill="#f8e9bf">${[[54, 0], [34, 8], [18, 16]].map(([a, y]) => `<rect x="${mx - a / 2}" y="${top + 9 + y}" width="${a}" height="3" rx="1.500"/>`).join('')}</g></g>
          ${sheet(W, H, shore + 8, '#48906d', 5, 1)}${rows > 1 ? sheet(W, H, near + 20, '#3d7f60', 4, 2) : ''}${sheet(W, H, H - 14, '#316a54', 3, 1)}</svg>`;
        if (isle) { const q = $('.il'); q.style.cssText = `left:${ix}px;top:${iy - 30}px;width:${iw}px`; q.innerHTML = `<svg width="${iw}" height="50" viewBox="0 0 ${iw} 50" aria-hidden="true">${L('#c4a673', `M0 32Q${iw * .2} 12 ${iw / 2} 12T${iw} 32Q${iw * .8} 46 ${iw / 2} 46T0 32Z`)}${L('#48906d', `M10 26Q${iw * .25} 6 ${iw / 2} 6T${iw - 10} 26Q${iw * .7} 34 ${iw / 2} 34T10 26Z`)}</svg>`; }
        const hull = `M0 6L18 17H${bw - 18}L${bw} 6L${bw - 14} 36Q${bw - 17} 42 ${bw - 26} 42H26Q17 42 14 36Z`;
        $('.bt').innerHTML = `<svg width="${bw}" height="42" viewBox="0 0 ${bw} 42" aria-hidden="true">${S('#5d3a27', 'M10 14V-8', 3.500)}<circle cx="10" cy="-12" r="17" fill="#ffd766" opacity=".16"/>${L('#5d3a27', 'M3 -22H17V-18H3ZM3 -6H17V-2H3Z')}${F('#ffd766', 'M5 -18H15V-6H5Z')}${L('#7c8fbb', 'M20 26L24 0H50L54 26Z')}${L('#4b8fe0', C(37, -12, 16))}<g class="ey">${F('#141d38', C(32, -14, 2, 2.800) + C(43, -14, 2, 2.800))}</g>${S('#141d38', 'M30 -7Q37.500 1 45 -7', 2)}${L('#e2bf6d', 'M16 -19L37 -36L58 -19Q37 -13 16 -19Z')}${Array.from({ length: z.seats }, (_, j) => `<rect class="st" data-s="${j}" x="${58 + j * (w + 2) + 6}" y="${-w * .55}" width="${w - 12}" height="${w * .72}" rx="9"/>`).join('')}</svg>`;
        $('.bf').innerHTML = `<svg width="${bw}" height="50" viewBox="0 0 ${bw} 50" aria-hidden="true"><path d="M14 40H${bw - 14}Q${bw / 2} 54 14 40Z" fill="#0c1836" opacity=".4"/>${L('#a9693f', hull)}${F('#8a5532', `M9 25H${bw - 9}L${bw - 13} 34H13Z`)}${F('#cb8c59', `M0 6L18 17H${bw - 18}L${bw} 6L${bw - 2} 11L${bw - 17} 22H17L2 11Z`)}${S('#dfbd8b', `M40 4L24 46`, 3.500)}</svg>`;
        const cloud = (x, y, k, c) => `<g class="${c}"><g transform="translate(${x} ${y}) scale(${k} ${k * .8})">${L('#c3d1e2', 'M8 0H172A15 15 0 0 0 176 -30A24 24 0 0 0 134 -44A34 34 0 0 0 74 -46A25 25 0 0 0 32 -34A17 17 0 0 0 8 0Z')}${L('#dbe5ef', 'M-14 14H128A12 12 0 0 0 130 -10A20 20 0 0 0 94 -19A27 27 0 0 0 46 -19A19 19 0 0 0 12 -11A13 13 0 0 0 -14 14Z')}</g></g>`;
        $('.fg0').innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${cloud(W * .5, far + 4, .8, 'c1')}${cloud(-26, top + river * .46, .95, 'c2')}${cloud(W * .56, shore + 4, 1, 'c1')}${cloud(-34, near + 6, .85, 'c2')}${wide ? cloud(W * .25, far - 4, .7, 'c2') + cloud(W * .3, shore + 40, .9, 'c1') : ''}</svg>`;
      }
      const put = (e, [x, y]) => { e.style.transform = `translate(${x}px,${y}px)`; };
      function draw() {
        const t = st.t + 1, pos = ride ? ride.q : st.p, crew = ride ? ride.s : boat, D = g.dock(pos), wt = ids.reduce((s, i) => s + (boat >> i & 1 ? z.who[i].wt : 0), 0); let j = 0, k = 0, v = 0; const across = ALL & ~st.a & ~st.b & ~crew;
        put($('.bt'), [D[0], D[1] - 42]); put($('.bf'), [D[0], D[1] - 42]);
        chars.forEach((c, i) => { const on = crew >> i & 1, at = st.a >> i & 1 ? 0 : st.b >> i & 1 ? 1 : 2; c.classList.toggle('in', !!on); put(c, on ? [D[0] + g.seat(j++), D[1] - 24 - g.h] : at === 1 ? g.isle(k++) : at ? g.far(v++, bits(across)) : g.near(i)); c.setAttribute('aria-label', `${cap(z.who[i].n)}${z.cap ? ', weight ' + z.who[i].wt : ''}, ${on ? 'in the boat' : 'on the ' + PLACE[at]}`); c.setAttribute('aria-pressed', !!on); });
        const fullNow = full(z, t), until = (3 - t % 3) % 3; box.classList.toggle('low', low(z, t)); box.classList.toggle('fog', foggy(z, t)); box.classList.toggle('full', fullNow); const md = $('.md'); if (md) md.style.transform = `translateX(${rule(z, 'moon') ? [-60, -24, -12][until] : -28}px)`;
        el.querySelectorAll('.st').forEach(s => s.classList.toggle('off', +s.dataset.s >= room(z, t)));
        $('.left').innerHTML = over ? '' : `<span>Crossing <b>${t}</b></span><span>Best <b>${z.best}</b></span>${z.cap ? `<span${wt > z.cap ? ' class="hot"' : ''}>Weight <b>${wt} of ${z.cap}</b></span>` : ''}`;
        if (sky.length) $('.fore').innerHTML = over ? '' : [0, 1, 2, 3, 4, 5].map(i => { const u = t + i, on = [full(z, u) && 'moon', foggy(z, u) && 'fog', low(z, u) && 'tide'].filter(Boolean); return `<li class="${i ? '' : 'now'}" aria-label="Crossing ${u}: ${on.map(k => ({ moon: 'full moon', fog: 'fog', tide: 'low tide' })[k]).join(' and ') || 'clear'}"><b>${i ? u : 'Next'}</b><span>${on.map(Art.icon).join('') || '<i></i>'}</span></li>`; }).join('');
        const go = $('.ob span'), dest = [2, 1, 0].filter(q => q !== st.p && (q !== 1 || isle)); if (go) go.innerHTML = dest.map(q => `<button class="go" data-q="${q}">${isle ? q === 1 ? 'Island' : q ? 'Far bank' : 'Near bank' : 'Cross'}</button>`).join('');
        el.querySelectorAll('.ru li').forEach((l, i) => l.classList.toggle('rel', last >= 0 && about(list[i]).includes(last)));
      }
      const pop = (e, c, ms = 700) => { if (fast) return; e.classList.remove(c); void e.offsetWidth; e.classList.add(c); setTimeout(() => e.classList.remove(c), ms); };
      const settle = () => { if (!ride) return; clearTimeout(timer); ride = null; box.classList.remove('sail'); draw(); if (over) chars.forEach((c, i) => { c.style.setProperty('--n', i * 90 + 'ms'); c.classList.add('yay'); }); };
      const flag = q => el.querySelectorAll('.ru li').forEach((l, i) => l.classList.toggle('bad', !!q && (list[i] === q || q.k === 'low' && list[i].k === 'tide')));
      const board = i => {
        if (over) return; settle(); flag(); last = i; const at = [st.a, st.b, ALL & ~st.a & ~st.b]; if (!(at[st.p] >> i & 1)) { draw(); pop(chars[i], 'no'); return ui.say(`${U(i)} is on the ${PLACE[at.findIndex(m => m >> i & 1)]}. You are not.`); }
        const on = boat >> i & 1, b = boat ^ 1 << i; if (!on && bits(b) > room(z, st.t + 1)) { draw(); pop(chars[i], 'no'); return ui.say(why({ k: low(z, st.t + 1) ? 'low' : 'seats' })); } boat = b; ui.say(''); draw(); pop(chars[i], 'hop', 400);
      };
      const refuse = (q, s) => { flag(q); ui.say(s); if (q.a >= 0) pop(chars[q.a], 'no'); };
      const go = q => {
        if (over || q === st.p) return; settle(); const t = st.t + 1, p = st.p, no = cannot(z, boat, st.k, t); if (no) return refuse(no, why(no));
        const at = [st.a, st.b, ALL & ~st.a & ~st.b]; if (q === 1 && bits(at[1]) + bits(boat) > isle.n) return refuse(isle, text(isle)); at[p] ^= boat; const bad = at.map(m => trouble(z, m, foggy(z, t), full(z, t))).find(Boolean);
        if (bad) { flag(bad); ui.miss(); const d = g.dock(q), o = g.dock(p); box.style.setProperty('--rx', (d[0] - o[0]) * .3 + 'px'); box.style.setProperty('--ry', (d[1] - o[1]) * .3 + 'px'); pop(box, 'turn', 900); pop(chars[bad.a], 'mad', 1500); if (bad.k === 'hit') pop(chars[bad.b], 'sad', 1500); return ui.say(`You had to turn back. ${text(bad)}`); }
        const sick = rule(z, 'sick'); flag(); back.push(st); at[q] |= boat; st = { a: at[0], b: at[1], p: q, k: st.k || sick && boat >> sick.a & 1 ? 1 : 0, t }; ride = { s: boat, q }; boat = 0; last = -1; ui.say(''); over = !st.a && !st.b;
        if (fast || still) settle(); else { box.classList.add('sail'); draw(); timer = setTimeout(settle, 850); }
        if (over) { $('.ob').remove(); ui.done(`in ${t} crossings${t === z.best ? ', the fewest possible' : `. The fewest is ${z.best}`}`, { n: t, best: z.best, helped }); }
      };
      const undo = () => { if (over) return; settle(); if (boat) boat = 0; else if (back.length) st = back.pop(); else return ui.say('Nothing to undo yet.'); flag(); ui.say(''); draw(); }, main = () => go(st.p === 2 ? 0 : 2);
      const hint = () => { if (over) return; helped++; settle(); flag(); const b = sail(z, st); if (!b) return ui.say('You cannot finish from here. Undo a crossing or two.'); boat = b.s; draw(); $(`[data-q="${b.q}"]`)?.classList.add('tip'); ui.say(`${boat ? `Take ${names(boat)}` : 'Go alone'}${isle ? ` to the ${PLACE[b.q]}` : ' across'}. ${b.d} ${b.d === 1 ? 'crossing' : 'crossings'} to go.`); };
      el.addEventListener('click', e => { const p = e.target.closest('[data-p]'), q = e.target.closest('[data-q]'), a = e.target.closest('[data-a]'), k = e.target.closest('[data-r]'); if (k) ui.say(text(list[+k.dataset.r])); else if (p) board(+p.dataset.p); else if (q) go(+q.dataset.q); else if (a && !over) { if (a.dataset.a === 'undo') undo(); else if (a.dataset.a === 'hint') hint(); else { settle(); st = START(z); boat = 0; back = []; last = -1; flag(); ui.say('Back to the start.'); draw(); } } });
      layout(); draw(); if (root.ResizeObserver) { const ro = new ResizeObserver(() => { if (!el.isConnected) return ro.disconnect(); if (g.W !== box.clientWidth) { layout(); draw(); } }); ro.observe(box); }
      return { enter: main, save: () => ({ s: st, b: boat, k: back, h: helped }), load(s) { settle(); st = s.s; boat = s.b; back = s.k; helped = s.h; draw(); }, press(k) { if (k === 'Backspace') undo(); else if (/^i$/i.test(k) && isle) go(1); else return false; return true; }, hint, solve() { fast = true; settle(); st = START(z); boat = 0; for (let i = 0; i < 40 && !over; i++) { const b = sail(z, st); boat = b.s; go(b.q); } } };
    }
  };
  root.Cargo = { game, sail, START, trouble, cannot, CREW, GOODS };
})(typeof window === 'undefined' ? globalThis : window);
