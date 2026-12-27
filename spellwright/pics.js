/* Spellwright, the picture for any word, and how close two words are. The word lists behind it are in spellwright-src/words. */
(function (root) {
  'use strict';
  const D = root.PicData, { R, P, IN } = root.Rigs, Toons = root.Toons, { L, F, C } = root.CargoArt;
  const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  // One entry per picture: its name, what it is a kind of, and how it is drawn
  const E = D.pics.trim().split('\n').map(l => { const [n, up, d, inn] = l.split('|'), [k, a, b, ...v] = d.split(' '); return { n, up, k, a: a === '-' ? '' : a, b: b === '-' ? '' : b, v: v.join(' ') === '-' ? '' : v.join(' '), inn }; });
  const IX = new Map(E.map((e, i) => [e.n, i])), OWN = new Map(D.own.trim().split('\n').map(l => { const [w, a, b, v, inn] = l.split('|'); return [w, { a: a === '-' ? '' : a, b: b === '-' ? '' : b, v, inn }]; })), VIA = new Map(D.via.split(' ').map(p => p.split(':')));
  let AT = null; const place = w => { if (!AT) { AT = new Map(); let p = '', i = 0; for (const m of root.Words.all.matchAll(/([A-Z])([a-z]*)\.?/g)) { p = p.slice(0, m[1].charCodeAt(0) - 65) + m[2]; AT.set(p, i++); } } return AT.get(w); };
  // Which picture a word uses, and how surely: 3 its own, 2 the thing itself, 1 a kind of it, 0 only its general type
  const find = w => { const i = place(w); if (i === undefined) { const n = IX.get(w); return n === undefined ? { e: E[IX.get('rune')], lv: 0, i: IX.get('rune') } : { e: E[n], lv: 2, i: n }; } const c = D.code, k = A64.indexOf(c[i * 3]) * 64 + A64.indexOf(c[i * 3 + 1]); return { e: E[k], lv: +c[i * 3 + 2], i: k }; };
  const hash = w => { let h = 7; for (const c of w) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h ^ h >>> 13) >>> 0; };

  /* ---- drawing ---- */
  // A drawing with fixed colors gets its largest one swapped
  const PLAIN = new Set(['#141d38', '#080d20', '#fff3d2', '#fff', '#ffffff', '#e6e9ee', '#eef0f2', '#2c2646']);
  const recolor = (s, to) => { const n = {}; for (const m of s.matchAll(/fill="(#[0-9a-f]{3,6})"/gi)) if (!PLAIN.has(m[1])) n[m[1]] = (n[m[1]] || 0) + 1; const top = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; return top ? s.split(`"${top}"`).join(`"${to}"`) : s; };
  const HELD = new Set(['who', 'pose', 'beast', 'home', 'go']);
  // Kinds of the older drawings, such as a poodle for the dog, are drawn with the kit
  const KITS = { bird: 'bird chicken duck turkey penguin owl eagle crow gull flamingo parrot', fish: 'fish whale shark', bug: 'bee butterfly bug worm snail', crab: 'crab spider', beast: 'dragon', tree: 'tree', leaf: 'leaf' }, KITOF = e => { for (const k in KITS) if (KITS[k].split(' ').includes(e.n)) return k; const l = []; for (let x = e; x && l.length < 9; x = E[IX.get(x.up)]) l.push(x.n); return l.includes('mammal') ? 'beast' : l.includes('person') ? 'who' : ''; };
  // Colors for drawings whose list entry does not say
  const BASIC = { mood: 'yellow', hand: 'skin', ear: 'skin', head: 'skin', nose: 'skin', arm: 'skin', leg: 'skin', foot: 'skin', finger: 'skin', torso: 'skin', belly: 'skin', butt: 'skin', mouth: 'red', tongue: 'pink', eye: 'blue', eyes: 'blue', paper: 'white', papers: 'white', news: 'white', clip: 'brown', bone: 'white', spine: 'white', ribs: 'white', plate: 'white', wind: 'sky', fog: 'silver', snow: 'white', ice: 'ice', sea: 'blue', river: 'blue', falls: 'blue', sky: 'sky', bill: 'green', bagcash: 'tan', chart: 'green', beach: 'sand', desert: 'sand', sand: 'sand', claw: 'cream', nest: 'brown', ball: 'white', coffin: 'brown', tomb: 'silver', stage: 'red', cuffs: 'silver', thermo: 'red', check: 'green', cross: 'red', ban: 'red', family: 'blue', confetti: 'pink', block: 'blue', garden: 'green', think: 'white' };
  const draw = (e, o, seed, deep) => { const a = o.a || e.a, b = o.b || e.b, v = o.v || e.v, inn = o.inn || e.inn; let s;
    const kit = e.k[0] === '*' && o.v && KITOF(e); if (kit) { const c = e.n === 'king' ? 'purple' : e.n === 'frog' ? 'green' : 'brown'; if (e.n === 'frog') { const q = E[IX.get('lizard')]; s = draw(q, { a: a || 'green', b }, seed, 1); } else s = R[kit](P[a || c], P[b] || '#dfbd8b', v, hash(seed)); }
    else if (e.k[0] === '*') { s = Toons.art(e.k.slice(1)); if (a) s = recolor(s, P[a]); } else s = R[e.k](P[a || BASIC[e.k]] || '#a26a48', P[b] || '#dfbd8b', v, hash(seed));
    if (inn && !deep && e.k !== 'glyph') { const t = picture(inn, 1), p = IN[e.k]; if (t) s += p ? `<g transform="translate(${p[0]} ${p[1]}) scale(${p[2]})">${t}</g>` : HELD.has(e.k) ? `<g transform="translate(37 37) scale(.46)">${t}</g>` : F('#080d20', C(51.5, 57.5, 14)) + F('#f3e3ba', C(50.5, 56.5, 14)) + `<g transform="translate(40 45) scale(.33)">${t}</g>`; }
    return s; };
  // A word that is not a thing at all gets a rune stone with the sign of its magic on it
  const stone = w => { const K = root.Craft, k = K && K.abilityOf(w), c = K && K.KIND[k] || { c: '#cdb9ee', d: '#46297a' }; return L('#8a94ac', 'M12 66Q4 44 12 22Q18 4 34 5Q52 6 55 26Q60 50 52 66Q32 73 12 66Z') + F('#a7b0c4', 'M17 61Q11 42 18 24Q23 11 34 11Q47 12 49 28Q53 48 47 61Q32 66 17 61Z') + F('#717c96', 'M12 66Q32 73 52 66L51 70Q32 76 13 70Z') + (k ? `<g transform="translate(33 39) scale(1.75)"><path d="${K.SIGN[k]}" fill="${c.d}" transform="translate(.5 .7)" opacity=".35"/><path d="${K.SIGN[k]}" fill="${c.d}"/></g>` : ''); };
  const kept = new Map();
  const picture = (w, deep = 0) => { const key = w + deep; let s = kept.get(key); if (s !== undefined) return s; try { const { e, lv } = find(w), base = VIA.get(w) || w; s = e.n === 'rune' && !lv ? stone(w) : draw(e, lv === 3 && OWN.get(base) || {}, lv > 1 && !OWN.has(base) ? e.n : base, deep); } catch (x) { s = stone(w); } if (kept.size > 900) kept.clear(); kept.set(key, s); return s; };
  // The word on the little tag, for a picture that was borrowed
  const TYPE = { animal: 'some animal', person: 'somebody', plant: 'some plant', food: 'some food', tool: 'some tool', clothes: 'something to wear', building: 'some place', vehicle: 'some ride', music: 'some tune', nature: 'out in nature', body: 'part of a body', money: 'about money', game: 'some game', calendar: 'about time', science: 'some substance', germ: 'about health', rays: 'about light' };
  const label = w => { const { e, lv } = find(w); if (lv > 1) return ''; if (!lv) return TYPE[e.n] || ''; const n = e.n.replace(/_(thing|color|it|big|small)$/, '').replace(/_/g, ' '), a = n.replace(/ /g, ''); return w.includes(a) || a.includes(w) || w.slice(0, 5) === a.slice(0, 5) && a.length > 4 ? '' : n; };
  const move = w => { const { e } = find(w); if (e.k[0] === '*') return Toons.move(e.k.slice(1)); return { beast: 'hop', bird: 'hop', fish: 'float', jelly: 'float', bug: 'float', go: 'shake', tree: 'sway', flower: 'sway', leaf: 'sway', vine: 'sway', mood: 'grow', heart: 'grow', gear: 'spin', wheel: 'spin', coin: 'spin' }[e.k] || 'hop'; };

  /* ---- how close two words are: 4 the same thing, 3 nearly the same, 2 close, 1 a stretch, 0 nothing like it ---- */
  const chain = i => { const l = []; let e = E[i]; while (e && !l.includes(e.n)) { l.push(e.n); e = E[IX.get(e.up)]; } return l; };
  const KIN = D.kin.split(' ').map(l => new Set(l.split(',').map(Number))), VAGUE = new Set(['idea', 'action', 'talk', 'feeling', 'number', 'rune', 'science', 'color', 'shape', 'thought']);
  const same = (a, b) => a === b || a + 's' === b || b + 's' === a || a + 'es' === b || b + 'es' === a || (VIA.get(a) || a) === (VIA.get(b) || b);
  const near = (a, b) => { if (same(a, b)) return 4; const p = find(a), q = find(b), x = chain(p.i), y = chain(q.i), top = x[x.length - 1];
    if (p.i === q.i) return !p.lv || !q.lv ? (VAGUE.has(top) ? 0 : 1) : 3;
    if (p.lv && q.lv) { if (KIN.some(k => k.has(p.i) && k.has(q.i))) return 2; if (x.length > 1 && y.length > 1 && (x[1] === y[0] || y[1] === x[0]) && x[0] !== top && y[0] !== top) return 2; }
    return top === y[y.length - 1] && !VAGUE.has(top) ? 1 : 0; };
  // Of several words that are equally close, which one is the best stand-in
  const tie = (a, b) => { const p = find(a), q = find(b), x = chain(p.i), y = chain(q.i); return KIN.filter(k => k.has(p.i) && k.has(q.i)).length + (x[x.length - 1] === y[y.length - 1] ? 3 : 0) + (p.lv > 1 ? 2 : 0); };
  const top = w => { const { i } = find(w), l = chain(i); return l[l.length - 1]; };
  root.Pics = { names: E.map(e => e.n).filter(n => !n.includes('_') && place(n) !== undefined), find, art: w => picture(w), label, move, near, tie, top, chain: w => chain(find(w).i), svg: (w, s, c = 'it') => `<svg class="${c}" viewBox="-4 -5 72 82" ${s ? `width="${s}" height="${s}"` : ''} aria-hidden="true">${picture(w)}</svg>` };
})(typeof window === 'undefined' ? globalThis : window);
