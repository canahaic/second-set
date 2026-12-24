// Puzzle generators. Each takes a level d (1-10) and returns one question:
// { key, prompt, body?, study?: {html, secs}, kind: 'opts'|'tap'|'grid', opts|tokens|size+cells, ans, why }
(function (root) {
  const R = Math.random;
  const int = (a, b) => a + Math.floor(R() * (b - a + 1));
  const pick = a => a[Math.floor(R() * a.length)];
  const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const some = (a, n) => shuf(a).slice(0, n);
  const L = s => s.trim().split('|');
  const usd = n => '$' + (Math.round(n * 100) / 100).toFixed(2);
  const cap = s => s[0].toUpperCase() + s.slice(1);

  // Mix the right answer into the wrong ones
  function opts(right, wrong, more) {
    const seen = new Set([right]), w = [];
    for (const x of wrong) if (!seen.has(x) && w.length < 3) { seen.add(x); w.push(x); }
    const o = shuf([right, ...w]);
    return { kind: 'opts', opts: o, ans: o.indexOf(right), ...more };
  }

  const M = root.MoreWords, near = {};
  for (const l of M.CLOSE.split('\n')) { const w = l.split(' '); for (const x of w) near[x] = new Set([...(near[x] || []), ...w]); }
  const close = (a, b) => a === b || !!(near[a] && near[a].has(b));
  // Take one entry, then n others that could not also be right
  const apart = (list, n, name) => { const [a, ...r] = shuf(list), o = [a]; for (const x of r) if (o.length < n && !close(name(a), name(x)) && !o.some(y => name(y) === name(x))) o.push(x); return o; };

  const NAMES = L('Ana|Ben|Carla|Dev|Elena|Felix|Grace|Hugo|Iris|Jonas|Kira|Leo|Maya|Nadia|Omar|Priya|Quinn|Rosa|Sam|Tess|Uma|Victor|Wendy|Yusuf|Zoe|Marcus|Lena|Theo|Amara|Colin|Daria|Emil|Freya|Gavin|Hana|Isaac|Joan|Kofi|Lucia|Mateo|Nina|Oscar|Petra|Rafael|Simone|Tariq');
  const DAYS = L('Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday');

  /* ---------- Puzzles made from real sentences ---------- */
  const Live = root.Live, Lex = root.Lex || { words: '', opposites: '', sentences: '' }, STOCK = Lex.sentences.split('\n').filter(Boolean);
  // word ; wrong forms (first one is used in Red Pen) ; note ; level ; words that must come just before it
  const EXTRA = root.Banks.LOOK.split('|').flatMap(g => { const w = g.split(' '); return w.map(x => `${x};${w.filter(y => y !== x)};"${w.map(y => y[0].toUpperCase() + y.slice(1)).join('" and "')}" are easy to mix up. Only "${x}" makes sense here.;3`); });
  const USAGE = `its;it's,its';"Its" shows ownership; "it's" means "it is".;1
their;there,they're;"Their" shows ownership; "there" is a place.;1
than;then,that;Comparisons use "than"; "then" is about time.;1
too;to,two;"Too" means "also" or "excessively".;1
whose;who's,whom;"Whose" shows ownership; "who's" means "who is".;3
lose;loose,loss;"Lose" is to misplace or be beaten; "loose" is not tight.;2
effect;affect,infect;"Effect" is the noun here.;3;the|an|no|any|this|little|its|in
affect;effect,effort;"Affect" is the verb here.;3
led;lead,lid;The past form of "lead" is "led".;3;was|were|been|he|she|it|has|had
passed;past,paste;"Passed" is the verb.;4
past;passed,paste;"Past" is not a verb; "passed" is.;4
quite;quiet,quit;"Quite" means "fairly"; "quiet" is silent.;2
quiet;quite,quit;"Quiet" is silent; "quite" means "fairly".;2
through;threw,thorough,though;"Through" is a direction; "threw" is the past of "throw".;2
whether;weather,wither;"Whether" introduces a choice.;2
weather;whether,wither;"Weather" is rain or sun.;2
were;was,where,wear;"They", "we" and "you" take "were".;2;they|we|you
was;were;"He", "she" and "it" take "was".;2;he|she|it
has;have;"He", "she" and "it" take "has".;2;he|she|it
have;has;"They" and "we" take "have".;2;they|we
principal;principle,principality;"Principal" means main; a "principle" is a belief.;5
except;accept,excerpt;"Except" means "not including".;3
accept;except,excerpt;"Accept" is to receive; "except" means "not including".;3
advice;advise;"Advice" is the noun.;3
piece;peace,peas;A "piece" is a part; "peace" is calm.;2
peace;piece,peas;"Peace" is calm; a "piece" is a part.;2
whole;hole,howl;"Whole" means entire.;2
knew;new,knee;"Knew" is the past of "know".;2
hear;here,heir;You "hear" sounds; "here" is a place.;1
breathe;breath,breadth;"Breathe" is the verb.;3
role;roll,rolled;A "role" is a part played.;4
steel;steal,stale;"Steel" is a metal; to "steal" is to take.;3
course;coarse,cores;"Coarse" means rough.;4
plane;plain;A "plane" flies; a "plain" is flat land.;3
break;brake;A "brake" stops a car.;3
later;latter,lather;"Later" is about time; the "latter" is the second of two.;5
weak;week,wick;"Weak" is not strong; a "week" is seven days.;1
waist;waste,wasted;Your "waist" is your middle.;3
allowed;aloud,allow;"Allowed" means permitted; "aloud" is out loud.;3
board;bored,bard;"Bored" means without interest.;3
born;borne,barn;"Borne" means carried.;6
site;sight,cite;A "site" is a place.;4
seen;scene,seem;A "scene" is a place or part of a play.;3
council;counsel,consul;A "council" is a group; "counsel" is advice.;6
won;one,wan;"Won" is the past of "win".;2`.split('\n').concat(EXTRA).map(l => { const m = l.match(/^([^;]+);([^;]+);(.*?);(\d)(?:;(.*))?$/); return { w: m[1], bad: m[2].split(','), note: m[3], t: +m[4], pre: m[5] ? new RegExp('^(' + m[5] + ')$', 'i') : null }; });
  const byUse = {}; for (const u of USAGE) byUse[u.w] = byUse[u.w] || u; // hand-written notes win
  const bare = t => t.replace(/^[^A-Za-z]+|[^A-Za-z']+$/g, '').replace(/'s$/, "'s");
  const AN = { w: 'an', bad: ['a'], note: 'Use "an" before a vowel sound.', t: 2 }, A = { w: 'a', bad: ['an'], note: 'Use "a" before a consonant sound.', t: 2 };
  // Places in a sentence where a known mix-up could be planted
  function spots(text, d, forGap) {
    const t = text.split(' '), out = [];
    t.forEach((x, i) => {
      const w = bare(x); let u = byUse[w];
      if (!forGap && !u && t[i + 1] && i) { if (w === 'an' && /^[aeio]/.test(t[i + 1])) u = AN; else if (w === 'a' && /^[bcdfgjklmnpqrstvwyz]/.test(t[i + 1])) u = A; }
      if (!u || w !== u.w || u.t > d + 1 || (forGap && u.bad.length < 2) || (u.pre && !u.pre.test(bare(t[i - 1] || '')))) return;
      out.push({ i, u });
    });
    return { t, out };
  }
  // Prefer a live sentence, else one from the dictionary
  function sentence(fits) {
    if (HOL && R() < .5) for (const x of shuf(HOL.say)) if (fits(x)) return { text: x };
    const s = Live && R() < .8 && Live.sentence(fits); if (s) return s;
    for (let k = 0; k < 400 && STOCK.length; k++) { const x = pick(STOCK); if (fits(x)) return { text: x }; }
    return null;
  }
  const credit = s => s.url ? ` <a href="${s.url}" target="_blank" rel="noopener">From Wikipedia: ${s.title}</a>` : '';
  // "a" and "an" are everywhere, so give the other mix-ups a better chance
  const spot = o => { const r = o.filter(x => x.u !== A && x.u !== AN); return pick(r.length && R() < .85 ? r : o); };
  const wantRare = (d, gap) => { const a = R() < .85; return x => spots(x, d, gap).out.some(o => !a || (o.u !== A && o.u !== AN)); };
  function textProof(d) {
    const s = sentence(wantRare(d, false)); if (!s) return null;
    const { t, out } = spots(s.text, d, false), { i, u } = spot(out), clean = R() < .22;
    const tokens = t.slice(); if (!clean) tokens[i] = tokens[i].replace(u.w, u.bad[0]);
    return { kind: 'tap', none: true, key: 'tp' + tokens.join(' '), prompt: 'Tap the mistake, if there is one.', tokens, ans: clean ? -1 : i, why: (clean ? 'No mistake here.' : `"${u.bad[0]}" should be "${u.w}". ${u.note}`) + credit(s) };
  }
  function textGap(d) {
    const s = sentence(wantRare(d, true)); if (!s) return null;
    const { t, out } = spots(s.text, d, true), { i, u } = pick(out), shown = t.slice(); shown[i] = shown[i].replace(u.w, '<i class="gap"></i>');
    return opts(u.w, u.bad, { key: 'tg' + i + s.text, prompt: 'Which word belongs in the gap?', body: `<p class="story">${shown.join(' ')}</p>`, why: u.note + credit(s) });
  }
  const GLUE = /^(the|a|an|of|his|her|its|their|from|with|at|by)$/i;
  function textComma(d) {
    const cut = x => { const t = x.split(' ').map(y => y.replace(/,$/, '')), c = []; x.split(' ').forEach((y, i) => { if (/,$/.test(y)) c.push(i); }); return { t, c, g: t.map((y, i) => i).filter(i => GLUE.test(t[i]) && t[i + 1] && !c.includes(i)) }; };
    const s = sentence(x => { const k = cut(x), n = k.t.length; return n <= (d < 5 ? 15 : 20) && k.c.length > 0 && k.c.length < 3 && k.g.length > 2 && !/\d,\d/.test(x); }); if (!s) return null;
    const { t, c, g } = cut(s.text), [g1, g2, g3] = shuf(g), put = a => t.map((y, i) => a.includes(i) ? y + ',' : y).join(' ');
    return opts(s.text, [put([...c.slice(1), g1]), put([...c.slice(0, -1), g2]), put([...c, g3])], { key: 'tc' + s.text, prompt: 'Which sentence has its commas right?', why: `A comma should not cut off a small word such as "${t[g1].toLowerCase()}" from what follows it.` + credit(s), long: true });
  }
  const YEAR = /^(1\d{3}|20[0-2]\d)$/;
  function article(d) {
    const a = Live && Live.article(); if (!a) return null;
    const most = d < 3 ? 45 : d < 6 ? 65 : 90; let n = 0; const s = [];
    for (const x of a.s) { const w = x.split(' ').length; if (n + w > most) break; s.push(x); n += w; }
    if (s.length < 2 || n < 22) return null;
    const text = s.join(' '), found = [];
    s.forEach((x, j) => {
      for (const m of x.matchAll(/(^|[\s$])(\d[\d,]*(?:\.\d+)?)(?=[\s,.;]|$)/g)) found.push({ j, a: m[2].replace(/,$/, ''), num: true });
      for (const m of x.matchAll(/(\b[a-z]+) ((?:[A-Z][a-z]{2,})(?: [A-Z][a-z]{2,}){0,2})(?=[,.;]|$| (?:and|or|in|on|by|to|for|from|with|at|is|was|are|were|has|had|as|until|after|before|during|between|since|where|when|who|which)\b)/g)) if (!a.title.includes(m[2]) && !m[2].includes(a.title)) found.push({ j, a: m[2], before: m[1] });
    });
    for (const f of shuf(found)) {
      const x = s[f.j]; if (x.split(f.a).length !== 2) continue;
      let w;
      if (f.num) {
        const v = +f.a.replace(/,/g, ''), year = YEAR.test(f.a); if (!isFinite(v) || v < 2 || /\./.test(f.a)) continue;
        const step = year ? pick([1, 2, 3, 5]) : v < 20 ? 1 : v < 100 ? pick([3, 5, 8]) : Math.max(1, Math.round(v * .12));
        w = shuf([-2, -1, 1, 2, 3]).map(k => v + k * step).filter(k => k > 0 && !(year && k > new Date().getFullYear())).map(k => /,/.test(f.a) ? k.toLocaleString('en-US') : String(k));
      } else {
        const len = f.a.split(' ').length, pool = Live.names.filter(k => k.title !== a.title && k.name.split(' ').length === len && k.name !== f.a);
        const same = pool.filter(k => k.before === f.before); w = shuf(new Set(same.map(k => k.name)).size > 3 ? same : []).map(k => k.name);
      }
      w = [...new Set(w)].filter(k => !text.includes(k)); if (w.length < 3) continue;
      const wrap = `<p class="story">`;
      return opts(f.a, w, { key: 'art' + a.title + f.a, prompt: 'What did the passage say?', body: `${wrap}${x.replace(f.a, '<i class="gap"></i>')}</p>`, study: { html: `${wrap}${text}</p>`, secs: Math.round(n / (1.8 + d * .32)) + 3, label: 'Read this once' }, why: `The answer is ${f.a}.` + credit(a) });
    }
    return null;
  }

  /* ---------- Math ---------- */
  function tip(d) {
    const pct = pick(d < 3 ? [10, 20, 50] : d < 5 ? [10, 15, 20, 25, 30] : d < 8 ? [15, 18, 20, 22, 25, 35] : [12, 16, 17, 18, 22, 24, 35, 45]);
    const bill = d < 3 ? int(2, 12) * 10 : d < 6 ? int(6, 40) * 4 : int(18, 190);
    const mode = d < 3 ? 'tip' : pick(['tip', 'total', 'sale']);
    const part = bill * pct / 100;
    const f = p => mode === 'tip' ? bill * p / 100 : mode === 'total' ? bill * (1 + p / 100) : bill * (1 - p / 100);
    const near = d < 5 ? [10, -5, 5, 15] : [3, -3, 5, -5, 6, -6];
    const prompt = mode === 'tip' ? `What is ${pct === 18 ? 'an' : 'a'} ${pct}% tip on this bill?` : mode === 'total' ? `What do you pay with a ${pct}% tip added?` : `What is the price after ${pct}% off?`;
    const why = `${pct}% of $${bill} is ${usd(part)}` + (mode === 'tip' ? '.' : `, so ${usd(f(pct))}.`);
    return opts(usd(f(pct)), shuf(near).map(x => usd(f(pct + x))), { key: `tip${mode}${pct}/${bill}`, prompt, body: `<b class="num">$${bill}</b>`, why });
  }

  const GOODS = L('batteries|oranges|yogurts|light bulbs|bagels|pens|tea bags|granola bars|sponges|candles|muffins|cans of soup');
  function buy(d) {
    for (;;) {
      const n = d < 5 ? 2 : 3, gap = d < 4 ? .3 : d < 7 ? .18 : .1;
      const unit = int(40, 320) / 100, item = pick(GOODS);
      const sizes = some(d < 4 ? [2, 3, 4, 5, 6, 10] : [3, 4, 5, 6, 8, 9, 12, 15, 16], n);
      const rank = shuf([...Array(n).keys()]);
      const deals = sizes.map((q, i) => { const p = Math.round(unit * (1 + gap * rank[i]) * q * 10) / 10; return { q, p, u: p / q, t: `${q} for ${usd(p)}` }; });
      const s = deals.slice().sort((a, b) => a.u - b.u);
      if (s[1].u / s[0].u < 1.05) continue;
      return opts(s[0].t, s.slice(1).map(x => x.t), { key: 'buy' + item + deals.map(x => x.t).join(), prompt: 'Which is the better deal?', body: `<b class="big">${cap(item)}</b>`, why: 'Price each: ' + s.map(x => `${x.t} is ${usd(x.u)}`).join('; ') + '.' });
    }
  }

  const SHOP = L('Bread|Coffee|Cheese|Apples|Olive oil|Rice|Salmon|Butter|Honey|Cereal|Spinach|Pasta|Eggs|Shampoo|Chocolate|Tomatoes|Almonds|Juice');
  function ball(d) {
    const n = Math.min(7, 3 + Math.floor(d / 2.5)), gap = d < 4 ? .25 : d < 7 ? .16 : .1;
    const it = some(SHOP, n).map(x => [x, int(249, d < 4 ? 999 : 1899) / 100]);
    const sum = it.reduce((a, x) => a + x[1], 0), t = Math.round(sum), step = Math.max(2, Math.round(t * gap));
    const lo = int(0, Math.min(3, Math.floor((t - 1) / step))), o = [0, 1, 2, 3].map(i => t + (i - lo) * step);
    return opts('$' + t, o.map(x => '$' + x), { key: 'ball' + it.join(), prompt: 'Which is closest to the total?', body: '<ul class="bill">' + it.map(x => `<li><span>${x[0]}</span><b>${usd(x[1])}</b></li>`).join('') + '</ul>', why: `The exact total is ${usd(sum)}.` });
  }

  /* ---------- Reading ---------- */
  const JOBS = L('architect|baker|librarian|geologist|violinist|carpenter|beekeeper|translator|nurse|photographer|sailor|gardener');
  const TOWNS = L('Lisbon|Oslo|Kyoto|Denver|Galway|Nairobi|Quebec City|Tallinn|Cusco|Hobart|Porto|Bergen|Tucson|Ghent');
  const nums = (n, step) => [n + step, n - step, n + 2 * step, n + 3 * step].filter(x => x > 0).map(String);
  const STORIES = [
    () => {
      const p = some(NAMES, 3), [t, t2] = some(TOWNS, 2), j = pick(JOBS), day = pick(DAYS), n = int(4, 19) * 5;
      const [why, ...no] = shuf(L('the old roof had started to leak|the rent had doubled|the street was closed for repairs|a larger space had opened nearby|the lease was about to end'));
      return { s: [`${p[0]}, ${/^[aeiou]/.test(j) ? 'an' : 'a'} ${j} from ${t}, opened a small studio in ${t2} last spring.`, `The studio moved after a year because ${why}.`, `${p[1]} arranged the move, which took place on a ${day}.`, `About ${n} neighbors came to the reopening, where ${p[2]} gave a short speech.`],
        q: [['Who arranged the move?', p[1], [p[0], p[2], ...some(NAMES, 4)], 2], [`Where did ${p[0]} come from?`, t, [t2, ...some(TOWNS, 5)], 0], ['Why did the studio move?', cap(why), no.map(cap), 1], ['On which day was the move?', day, some(DAYS, 5), 2], ['About how many neighbors came?', '' + n, nums(n, 5), 3], ['Who gave the speech?', p[2], [p[0], p[1], ...some(NAMES, 4)], 3], [`What was ${p[0]}'s job?`, cap(j), some(JOBS, 5).map(cap), 0]] };
    },
    () => {
      const p = some(NAMES, 2), t = pick(TOWNS), y = int(1890, 1960), n = int(12, 60), day = pick(DAYS);
      const [obj, ...no] = shuf(L('a brass clock|a painted globe|a silver compass|a carved chess set|a leather atlas|a glass lantern'));
      const [pl, ...pn] = shuf(L('behind a bookcase|under the stairs|inside a piano bench|in a locked trunk|above the kitchen'));
      return { s: [`A museum in ${t} has announced an unusual gift: ${obj} made in ${y}.`, `${p[0]} found it ${pl} while clearing out a relative's house.`, `The curator, ${p[1]}, says only ${n} like it are known to survive.`, `It goes on display this ${day}, and entry will be free for the first week.`],
        q: [['What was given to the museum?', cap(obj), no.map(cap), 0], ['Where was the object found?', cap(pl), pn.map(cap), 1], ['When was the object made?', '' + y, nums(y, 10), 0], ['How many are known to survive?', '' + n, nums(n, 6), 2], ['Who is the curator?', p[1], [p[0], ...some(NAMES, 5)], 2], ['Which day does it go on display?', day, some(DAYS, 5), 3], ['How long will entry be free?', 'One week', ['One day', 'One month', 'The whole year'], 3]] };
    },
    () => {
      const p = some(NAMES, 3), a = int(3, 9), b = a + int(2, 6), day = pick(DAYS), t = some(TOWNS, 2);
      const [prob, ...no] = shuf(L('a flat tire|heavy fog|a missed ferry|a broken chain|a wrong turn|strong headwinds'));
      return { s: [`${p[0]} and ${p[1]} planned to cycle from ${t[0]} to the coast in ${a} days.`, `Because of ${prob}, the trip took ${b} days instead.`, `They stayed two nights with ${p[2]}, who lives on a farm along the route.`, `They reached the sea on a ${day} and are already planning a ride near ${t[1]}.`],
        q: [['How many days did the trip really take?', '' + b, ['' + a, ...nums(b, 1)], 1], ['What caused the delay?', cap(prob), no.map(cap), 1], ['Who lives on a farm?', p[2], [p[0], p[1], ...some(NAMES, 4)], 2], ['Where is the next ride planned?', 'Near ' + t[1], [t[0], ...some(TOWNS, 5)].map(x => 'Near ' + x), 3], ['Which day did they reach the sea?', day, some(DAYS, 5), 3], ['Where did the trip start?', t[0], [t[1], ...some(TOWNS, 5)], 0]] };
    },
    () => {
      const p = some(NAMES, 2), n = int(3, 12) * 10, m = int(2, 9), [d1, d2] = some(DAYS, 2);
      const [dept, ...no] = shuf(L('the finance team|the design team|the legal team|the support team|the warehouse team|the sales team'));
      return { s: [`The office will close its ${m === 2 ? 'second' : 'main'} entrance on ${d1} so that the doors can be replaced.`, `${cap(dept)} will work from home that day, since its rooms are next to the noise.`, `The work costs $${n},000 and was approved by ${p[0]}.`, `Send questions to ${p[1]} before ${d2}.`],
        q: [['Which day does the entrance close?', d1, [d2, ...some(DAYS, 5)], 0], ['Who works from home that day?', cap(dept), no.map(cap), 1], ['Who approved the work?', p[0], [p[1], ...some(NAMES, 5)], 2], ['Who takes questions?', p[1], [p[0], ...some(NAMES, 5)], 3], ['How much does the work cost?', `$${n},000`, nums(n, 10).map(x => `$${x},000`), 2], ['Questions are due before which day?', d2, [d1, ...some(DAYS, 5)], 3]] };
    }
  ];
  // Holiday passages, built from the season's own nouns
  const YULE = [
    h => { const p = some(NAMES, 3), t = pick(TOWNS), day = pick(DAYS), n = int(3, 18) * 10, s = h.story, [wh, ...no] = shuf(s.what), [why, ...ny] = shuf(s.why), [pz, ...np] = shuf(s.prize), [tr, ...nt] = shuf(s.treat), th = pick(s.thing);
      return { s: [`The ${wh} in ${t} was moved to ${day} because of ${why}.`, `${p[0]} spent the extra time hanging ${n} ${th} along the main street.`, `First prize went to ${p[1]} for ${pz}.`, `${p[2]} sold ${tr} by the door and ran out within an hour.`],
        q: [['What was moved?', 'The ' + wh, no.map(x => 'The ' + x), 0], ['Why was it moved?', cap(why), ny.map(cap), 0], ['Which day was it moved to?', day, some(DAYS, 5), 0], [`How many ${th} went up?`, '' + n, nums(n, 10), 1], [`Who hung the ${th}?`, p[0], [p[1], p[2], ...some(NAMES, 4)], 1], ['What won first prize?', cap(pz), np.map(cap), 2], ['Who won first prize?', p[1], [p[0], p[2], ...some(NAMES, 4)], 2], ['What was sold by the door?', cap(tr), nt.map(cap), 3]] }; },
    h => { const p = some(NAMES, 3), day = pick(DAYS), n = int(4, 15) * 6, s = h.story, [tr, ...nt] = shuf(s.treat), [ing, ...ni] = shuf(s.ing), y = int(6, 40);
      return { s: [`${p[0]} has baked ${tr} for the whole street every year for ${y} years.`, `This time ${p[1]} added ${ing} to the recipe, and all ${n} of them were gone by noon.`, `${p[2]} asked for the recipe and got a very polite no.`, `The next batch comes out of the oven on ${day}.`],
        q: [['What does the baker make?', cap(tr), nt.map(cap), 0], ['Who does the baking every year?', p[0], [p[1], p[2], ...some(NAMES, 4)], 0], ['For how many years has this gone on?', '' + y, nums(y, 3), 0], ['What was added this time?', cap(ing), ni.map(cap), 1], ['How many were gone by noon?', '' + n, nums(n, 6), 1], ['Who asked for the recipe?', p[2], [p[0], p[1], ...some(NAMES, 4)], 2], ['When is the next batch ready?', day, some(DAYS, 5), 3]] }; }
  ];
  function fact(d) {
    if (R() < (HOL ? .35 : .85)) for (let i = 0; i < 6; i++) { const q = article(d); if (q) return q; }
    const st = HOL && R() < .8 ? pick(YULE)(HOL) : pick(STORIES)(), k = d < 4 ? 3 : 4, q = pick(st.q.filter(x => x[3] < k)), text = st.s.slice(0, k).join(' ');
    return opts(q[1], q[2], { key: 'fact' + text + q[0], prompt: q[0], study: { html: `<p class="story">${text}</p>`, secs: Math.round(text.split(' ').length / (1.8 + d * .32)) + 3, label: 'Read this once' }, why: st.s[q[3]] });
  }

  const RELS = [['older', 'younger', 'oldest', 'youngest', 'is'], ['taller', 'shorter', 'tallest', 'shortest', 'is'], ['faster', 'slower', 'fastest', 'slowest', 'is'], ['richer', 'poorer', 'richest', 'poorest', 'is'], ['louder', 'quieter', 'loudest', 'quietest', 'is']];
  function order(d) {
    const n = d < 4 ? 3 : d < 8 ? 4 : 5, o = some(NAMES, n), r = pick(RELS);
    const clues = shuf(o.slice(1).map((b, i) => d > 2 && R() < .5 ? `${b} is ${r[1]} than ${o[i]}.` : `${o[i]} is ${r[0]} than ${b}.`));
    const i = int(0, n - 1), w = i === 0 ? r[2] : i === n - 1 ? r[3] : (i === 1 ? 'second ' : i === 2 ? 'third ' : 'fourth ') + r[2];
    return opts(o[i], shuf(o.filter(x => x !== o[i])), { key: 'order' + clues.join('') + w, prompt: `Who is the ${w}?`, body: `<p class="story">${clues.join(' ')}</p>`, why: `From ${r[2]} to ${r[3]}: ${o.join(', ')}.`, clues, orderCheck: { o, i } });
  }

  // praise | criticism | what both describe
  const SHADES = L('thrifty/stingy/careful with money|confident/arrogant/sure of yourself|curious/nosy/wanting to know more|determined/stubborn/not giving up|slender/scrawny/thin|relaxed/lazy/not in a hurry|assertive/pushy/speaking up|unique/bizarre/unlike others|youthful/childish/young in manner|meticulous/fussy/attentive to detail|bold/reckless/willing to take risks|spontaneous/impulsive/acting without a plan|diplomatic/evasive/careful with words|ambitious/ruthless/driven to succeed|candid/tactless/saying what you think|cautious/timid/avoiding risk|fragrant/reeking/having a smell|vintage/outdated/from an earlier time|cozy/cramped/small|persuasive/manipulative/able to change minds|imaginative/delusional/full of ideas|energetic/frantic/very active|discerning/snobbish/choosy|easygoing/negligent/not strict|persistent/nagging/asking repeatedly|principled/rigid/holding to rules|modest/spineless/not boastful|passionate/fanatical/caring intensely|shrewd/conniving/clever in dealings|reserved/aloof/quiet with others|eloquent/long-winded/talking at length|generous/wasteful/giving freely|vigilant/paranoid/alert to danger|loyal/servile/devoted to someone').concat(L(M.SHADES)).map(x => x.split('/'));
  function shade(d) {
    const k = d < 3 ? 3 : 4, s = apart(SHADES, k, x => x[0]), good = R() < .5;
    if (d > 5 && R() < .5) {
      const [a] = s, right = good ? a[0] : a[1];
      return opts(cap(right), s.slice(1).map(x => cap(good ? x[0] : x[1])), { item: s[0][0], key: 'shade2' + right + s.map(x => x[0]), prompt: `Which word means "${a[2]}" in ${good ? 'an admiring' : 'a critical'} way?`, why: `${cap(a[0])} is the admiring word; ${a[1]} is the critical one.` });
    }
    const right = good ? s[0][0] : s[0][1];
    return opts(cap(right), s.slice(1).map(x => cap(good ? x[1] : x[0])), { item: s[0][0], key: 'shade' + right + s.map(x => x[0]), prompt: good ? 'Which word sounds like praise?' : 'Which word sounds like criticism?', why: `Both mean ${s[0][2]}: ${s[0][0]} is admiring, ${s[0][1]} is critical.` });
  }

  /* ---------- Writing ---------- */
  const NOUNS = L('*free gift|*added bonus|*unexpected surprise|*final outcome|*general consensus|*personal opinion|*new innovation|*advance planning|*advance warning|*mutual cooperation|*joint collaboration|*exact replica|*true fact|*basic fundamentals|*necessary requirement|*tiny speck|*difficult dilemma|*sudden impulse|*opening introduction|*foreign imports|*advance reservation');
  const VERBS = L('combine the two lists *together|repeat the question *again|return the forms *back|merge the files *together|join the panels *together|gather the notes *together|refer *back to the first page|proceed *forward with the plan|descend *down the ladder|climb *up the ladder|lift *up the boxes|continue *on with the work|*completely eliminate the delay|*totally destroy the old copies|*briefly glance at the draft|*quickly rush to the station|*silently whisper the answer|*firmly insist on a refund|*first begin with the budget|collaborate *together on the budget|plan *ahead for the trip');
  const mark = s => { const t = s.split(' '), i = t.findIndex(x => x[0] === '*'); if (i >= 0) t[i] = t[i].slice(1); return [t, i]; };
  function trim(d) {
    const p = pick(NAMES), day = pick(DAYS), [q] = some(NAMES.filter(x => x !== p), 1);
    const tail = d < 4 ? '' : pick([` before ${day}`, ` while ${q} was away`, ` so that ${q} could leave`]);
    const s = R() < .5
      ? pick([`${p} told ${q} about the ${pick(NOUNS)}`, `The report mentioned the ${pick(NOUNS)}`, `${p} and ${q} discussed the ${pick(NOUNS)}`, `Nobody told ${p} about the ${pick(NOUNS)}`]) + tail + '.'
      : pick([`${p} asked us to `, `${p} decided to `, `The plan was to `, `${p} and ${q} agreed to `]) + pick(VERBS) + (d < 4 ? '' : ` before ${day}`) + '.';
    const [tokens, ans] = mark(s);
    return { kind: 'tap', item: tokens[ans] + (tokens[ans + 1] || '') + (ans ? tokens[ans - 1] : ''), key: 'trim' + tokens.join(' '), prompt: 'Tap the word that repeats what another word already says.', tokens, ans, why: `Cut "${tokens[ans].replace(/\W+$/, '')}": the sentence already says it.` };
  }

  const THINGS = L('reports|invoices|tickets|letters|photos|samples|packages|recipes');
  const CREW = L('neighbors|students|drivers|editors|nurses|volunteers|players|tenants');
  // [sentence with {right/wrong}, rule, first level]
  const SLIPS = [
    () => [`The ${pick(L('box|stack|list|folder|set'))} of ${pick(THINGS)} {was/were} missing on ${pick(DAYS)}.`, 'The verb agrees with the single container, so "was".', 3],
    () => [`The ${pick(L('company|museum|school|city|bakery'))} changed {its/it's} ${pick(L('hours|logo|website|policy'))} last ${pick(L('week|month|year'))}.`, '"Its" shows ownership; "it\'s" means "it is".', 1],
    () => [`The ${pick(CREW)} left {their/there} ${pick(L('coats|keys|bags|notes'))} in the hall.`, '"Their" shows ownership; "there" is a place.', 1],
    () => [`${pick(NAMES)} arrived earlier {than/then} the ${pick(CREW)} did.`, 'Comparisons use "than".', 1],
    () => [`${pick(NAMES)} should {have/of} mailed the ${pick(THINGS)} on ${pick(DAYS)}.`, 'It is "should have", never "should of".', 1],
    () => [`There were {fewer/less} ${pick(THINGS)} than anyone expected.`, 'Use "fewer" for things you can count.', 4],
    () => [`Let me know if {you're/your} coming with the ${pick(CREW)}.`, '"You\'re" means "you are".', 1],
    () => { const t = pick(THINGS); return [`The {${t}/${t.slice(0, -1)}'s} arrived late on ${pick(DAYS)}.`, 'Plain plurals take no apostrophe.', 2]; },
    () => [`${pick(NAMES)} asked {whose/who's} ${pick(L('coat|umbrella|bicycle|laptop'))} was in the hall.`, '"Whose" shows ownership; "who\'s" means "who is".', 3],
    () => [`Each of the ${pick(CREW)} {has/have} a copy of the plan.`, '"Each" is singular, so "has".', 5],
    () => [`Please keep this between you and {me/I} until ${pick(DAYS)}.`, 'After a preposition such as "between", use "me".', 5],
    () => [`${pick(NAMES)} has {gone/went} home with the ${pick(CREW)}.`, '"Has" takes the participle "gone".', 2],
    () => [`Try not to {lose/loose} the ${pick(THINGS)} before ${pick(DAYS)}.`, '"Lose" is to misplace; "loose" is not tight.', 2],
    () => [`${pick(NAMES)} gave the ${pick(THINGS)} to ${pick(L('Ruth|Alan|Dana'))} and {me/I} on ${pick(DAYS)}.`, 'You would say "gave them to me", so "me".', 6],
    () => [`${pick(NAMES)} was {too/to} tired to read the ${pick(THINGS)}.`, '"Too" means "excessively".', 1],
    () => { const p = pick(NAMES); return [`The ${pick(THINGS)} on ${p}'s desk {need/needs} a second look.`, 'The verb agrees with the plural subject, so "need".', 6]; },
    ...M.SLIPS.split('\n').map(l => () => { const [, t, r, v] = l.match(/^([^;]*);(.*);(\d+)$/), [p, q] = some(NAMES, 2); return [t.replace(/\b[PQCTD]\b/g, x => ({ P: p, Q: q, C: pick(CREW), T: pick(THINGS), D: pick(DAYS) })[x]), r, +v]; })
  ];
  function proof(d) {
    if (R() < .7) { const q = textProof(d); if (q) return q; }
    let s; do s = pick(SLIPS)(); while (s[2] > d + 1);
    const clean = R() < .22, m = s[0].match(/\{(.+?)\/(.+?)\}/);
    const i = s[0].slice(0, m.index).trim().split(' ').filter(Boolean).length;
    const text = s[0].replace(m[0], clean ? m[1] : m[2]);
    return { kind: 'tap', none: true, item: s[1], key: 'proof' + text, prompt: 'Tap the mistake, if there is one.', tokens: text.split(' '), ans: clean ? -1 : i, why: clean ? `No mistake here. ${s[1]}` : `"${m[2]}" should be "${m[1]}". ${s[1]}` };
  }

  // First string is right, the rest are wrong
  const COMMAS = [
    p => { const a = pick(L('After the meeting ended|When the rain stopped|Before the store opened|Once the guests had left|Although the bus was late')), b = pick(L('called a taxi|went for a walk|locked the door|made some coffee')); return [[`${a}, ${p[0]} ${b}.`, `${a} ${p[0]}, ${b}.`, `${a} ${p[0]} ${b}.`, `${a}, ${p[0]}, ${b}.`], 'An opening clause is followed by a comma.', 1]; },
    p => { const [x, y, z] = some(L('bread|eggs|milk|rice|soap|tea|honey|flour'), 3); return [[`${p[0]} bought ${x}, ${y}, and ${z}.`, `${p[0]} bought, ${x}, ${y}, and ${z}.`, `${p[0]} bought ${x} ${y}, and ${z}.`, `${p[0]} bought ${x}, ${y}, and, ${z}.`], 'Commas go between list items, not after the verb or after "and".', 1]; },
    p => { const a = pick(L('who lives next door|who speaks four languages|who used to be a pilot|who hates flying')), b = pick(L('won the raffle|fixed the gate|missed the train|bought a boat')); return [[`${p[0]}, ${a}, ${b}.`, `${p[0]}, ${a} ${b}.`, `${p[0]} ${a}, ${b}.`, `${p[0]}, who, ${a.slice(4)} ${b}.`], 'Extra detail about a named person sits between two commas.', 3]; },
    p => { const a = pick(L('cooked dinner|painted the fence|read the map')), b = pick(L('washed the dishes|cleaned the brushes|drove the van')); return [[`${p[0]} ${a}, and ${p[1]} ${b}.`, `${p[0]} ${a} and, ${p[1]} ${b}.`, `${p[0]}, ${a} and ${p[1]} ${b}.`, `${p[0]} ${a}, and ${p[1]}, ${b}.`], 'Two full sentences joined by "and" take a comma before "and".', 3]; },
    p => { const a = pick(L('left early|stayed home|took the stairs')), b = pick(L('the train was delayed|the elevator was broken|a storm was coming')); return [[`${p[0]} ${a} because ${b}.`, `${p[0]}, ${a} because ${b}.`, `${p[0]} ${a} because, ${b}.`, `${p[0]} ${a}, because, ${b}.`], 'No comma is needed before this "because".', 5]; },
    p => { const b = pick(L('sold the car and bought a bicycle|closed the laptop and went to bed|opened the window and called for help')), [x, y] = b.split(' and '); return [[`${p[0]} ${x} and ${y}.`, `${p[0]} ${x} and, ${y}.`, `${p[0]}, ${x} and ${y}.`, `${p[0]} ${x}, and, ${y}.`], 'One subject doing two things needs no comma.', 5]; },
    p => { const b = pick(L('you can leave now|can you hear me|your taxi is here')), e = /^can/.test(b) ? '?' : '.'; const [x, ...r] = b.split(' '); return [[`${p[0]}, ${b}${e}`, `${p[0]} ${b}${e}`, `${p[0]} ${x}, ${r.join(' ')}${e}`, `${p[0]}, ${x}, ${r.join(' ')}${e}`], 'A name you speak to directly is set off by a comma.', 2]; },
    p => { const b = pick(L('caught the last train|finished on time|found the keys|kept the receipt')), w = pick(L('However|Fortunately|Meanwhile|In the end')); return [[`${w}, ${p[0]} ${b}.`, `${w} ${p[0]}, ${b}.`, `${w} ${p[0]} ${b}.`, `${w}, ${p[0]}, ${b}.`], `"${w}" at the start is followed by a comma.`, 3]; },
    p => { const [a, b] = pick(L("The store is open/isn't it|You locked the door/didn't you|The train has left/hasn't it|We can park here/can't we")).split('/'), i = a.lastIndexOf(' '); return [[`${a}, ${b}?`, `${a} ${b}?`, `${a.slice(0, i)}, ${a.slice(i + 1)} ${b}?`, `${a.slice(0, i)}, ${a.slice(i + 1)}, ${b}?`], 'A short question added at the end is set off by a comma.', 2]; },
    () => { const [x, y] = pick(L('long tiring|cold dark|warm friendly|slow noisy')).split(' '), n = pick(L('trip|evening|place')); return [[`It was a ${x}, ${y} ${n}.`, `It was a ${x} ${y}, ${n}.`, `It was a, ${x} ${y} ${n}.`, `It was a ${x}, ${y}, ${n}.`], 'Two equal adjectives take a comma between them, not after them.', 4]; },
    p => { const a = pick(L('wanted to stay|liked the house|ordered the soup')), b = pick(L('had to leave|did not agree|was not hungry')); return [[`${p[0]} ${a}, but ${p[1]} ${b}.`, `${p[0]} ${a} but, ${p[1]} ${b}.`, `${p[0]}, ${a} but ${p[1]} ${b}.`, `${p[0]} ${a}, but, ${p[1]} ${b}.`], 'Two full sentences joined by "but" take a comma before "but".', 3]; }
  ];
  function comma(d) {
    if (R() < .5) { const q = textComma(d); if (q) return q; }
    let c; do c = pick(COMMAS)(some(NAMES, 2)); while (c[2] > d + 1);
    return opts(c[0][0], d < 3 ? c[0].slice(1, 3) : c[0].slice(1), { item: c[1], key: 'comma' + c[0][0], prompt: 'Which sentence has its commas right?', why: c[1], long: true });
  }

  /* ---------- Speaking ---------- */
  // tier / part of speech / word / meaning
  const WORDS = L('1/v/postpone/to move to a later time|1/v/clarify/to make easier to understand|1/v/persuade/to convince someone to act|1/v/exaggerate/to make something sound bigger than it is|1/v/hesitate/to pause before acting|1/v/tolerate/to put up with|1/v/imitate/to copy the way someone behaves|1/v/contradict/to say the opposite of|1/a/reliable/able to be trusted|1/a/reluctant/unwilling|1/a/brief/lasting a short time|1/a/fragile/easily broken|1/a/obsolete/no longer in use|1/a/temporary/not permanent|1/a/humid/damp and warm, as air|1/a/grateful/thankful|1/n/remedy/a cure or solution|1/n/rival/a person you compete with|1/n/obstacle/something that blocks the way|1/n/summit/the highest point|1/n/novice/a beginner|1/n/surplus/more than is needed|2/v/alleviate/to make pain or trouble less severe|2/v/corroborate/to support with further evidence|2/v/scrutinize/to examine very closely|2/v/concede/to admit that something is true|2/v/deter/to discourage from acting|2/v/bolster/to strengthen or support|2/v/squander/to waste foolishly|2/v/placate/to calm someone who is angry|2/v/improvise/to make up on the spot|2/a/ambiguous/having more than one possible meaning|2/a/succinct/said in few words|2/a/tedious/long, slow and dull|2/a/candid/open and honest|2/a/plausible/seeming likely to be true|2/a/gregarious/fond of company|2/a/redundant/unnecessarily repeated|2/a/lucid/clear and easy to follow|2/a/futile/having no useful result|2/n/anecdote/a short personal story|2/n/consensus/general agreement|2/n/paradox/a statement that seems to contradict itself|2/n/incentive/a reason that encourages action|2/n/precedent/an earlier case used as a guide|2/n/caveat/a warning or limit attached to a statement|2/n/discrepancy/a difference between things that should match|3/v/obfuscate/to make deliberately unclear|3/v/equivocate/to avoid giving a clear answer|3/v/exacerbate/to make worse|3/v/vacillate/to keep changing your mind|3/v/repudiate/to reject or refuse to accept|3/v/extol/to praise highly|3/v/abscond/to leave secretly to avoid arrest|3/v/elucidate/to explain and make clear|3/a/laconic/using very few words|3/a/ephemeral/lasting a very short time|3/a/fastidious/very hard to please about details|3/a/obsequious/too eager to please|3/a/intransigent/refusing to compromise|3/a/ubiquitous/found everywhere|3/a/magnanimous/generous in forgiving|3/a/perfunctory/done quickly and without care|3/a/trite/dull from overuse|3/n/equanimity/calmness under stress|3/n/harbinger/a sign of what is to come|3/n/penchant/a strong liking|3/n/quandary/a state of not knowing what to do|3/n/panacea/a cure for everything|3/n/candor/honesty in speech|3/n/diatribe/a bitter spoken attack|3/n/nuance/a slight difference in meaning').concat(M.WORDS.split('\n')).map(x => { const [t, p, w, m] = x.split('/'); return { t: +t, p, w, m }; });
  const byWord = Object.fromEntries(WORDS.map(x => [x.w, Object.assign(x, { core: true })])), hidden = new Set();
  // Built-in dictionary: g holds groups of related meanings, so near-synonyms are never offered as wrong answers
  for (const l of Lex.words.split('\n')) {
    const [w, p, t, g, m] = l.split('\t'); if (!m) continue;
    const gs = g ? g.split(',') : [];
    if (byWord[w]) byWord[w].g = gs; else WORDS.push(byWord[w] = { t: +t, p, w, m: (p === 'v' && !/^to /.test(m) ? 'to ' : '') + m, g: gs, dict: true });
  }
  const clash = (a, b) => a.m === b.m || close(a.w, b.w) || !!(a.g && b.g && a.g.some(x => b.g.includes(x))) || a.m.includes(b.w) || b.m.includes(a.w);
  // Words with no group data are only ever mixed with other hand-picked words
  const rivals = (a, ok) => { const o = []; for (let i = 0; i < 4000 && o.length < 3; i++) { const x = pick(WORDS); if (x.p === a.p && ok(x) && (a.dict ? !!x.g : x.core) && !clash(x, a) && !o.includes(x)) o.push(x); } return o; };
  const KIND = { v: 'verb', a: 'adjective', n: 'noun' };
  const PAIRS = L(M.OPPOSITES + (Lex.opposites ? '|' + Lex.opposites : '')).map(x => x.split('/').map(w => byWord[w])).filter(p => p[0] && p[1] && p[0].p === p[1].p);
  function clueWord(d) {
    const a = pick(HOL.w), k = root.Season, w = [], ok = x => x !== a && !k.near(a.w, x.w) && !w.some(y => y.w === x.w) && !a.m.toLowerCase().includes(x.w) && !x.m.toLowerCase().includes(a.w); for (const x of shuf(HOL.w)) if (w.length < 3 && ok(x)) w.push(x);
    return opts(cap(a.w), w.map(x => cap(x.w)), { item: a.w, key: 'hol' + a.w + w.map(x => x.w), prompt: 'Which holiday word fits this clue?', body: `<b class="big">${a.m}</b>`, why: `${cap(a.w)}: ${a.m}.` });
  }
  function exact(d) {
    if (HOL && R() < .5) return clueWord(d);
    const T = d < 4 ? [1] : d < 7 ? [1, 2] : [2, 3], fits = x => T.includes(x.t) && !hidden.has(x.w), top = Math.max(...T);
    if (R() < .12) { // opposites
      const P = PAIRS.filter(p => p[0].t <= top && p[1].t <= top);
      const [a, b] = shuf(pick(P)), w = rivals(b, x => x.t <= top && x !== a && !(a.g && x.g && a.g.some(y => x.g.includes(y))));
      return opts(cap(b.w), w.map(x => cap(x.w)), { item: b.w, also: a.w, key: 'opp' + a.w + w.map(x => x.w), prompt: 'Which word means the opposite?', body: `<b class="big">${cap(a.w)}</b>`, why: `${cap(a.w)}: ${a.m}. ${cap(b.w)}: ${b.m}.` });
    }
    let a; do a = pick(WORDS); while (!fits(a) || (a.dict && R() < .1));
    const w = rivals(a, fits), rev = R() < .45;
    const why = `${cap(a.w)}: ${a.m}.`, key = 'exact' + rev + a.w + w.map(x => x.w), item = a.w, hide = a.w, kind = `<small class="kind">${KIND[a.p]}</small>`;
    return rev ? opts(cap(a.m), w.map(x => cap(x.m)), { item, key, hide, prompt: 'What does this word mean?', body: `<b class="big">${cap(a.w)}</b>${kind}`, why, long: true })
      : opts(cap(a.w), w.map(x => cap(x.w)), { item, key, hide, prompt: 'Which word fits this meaning?', body: `<b class="big">${cap(a.m)}</b>${kind}`, why });
  }

  const PLAIN = {
    link: L('in the event that/if|due to the fact that/because|in spite of the fact that/although|at this point in time/now|in the near future/soon|prior to/before|subsequent to/after|with regard to/about|in close proximity to/near|for the purpose of/to|on a regular basis/often|in the absence of/without|until such time as/until|at all times/always|on two separate occasions/twice|a large number of/many|in a careful manner/carefully|for the duration of/during').concat(L(M.LINKS)),
    verb: L('make a decision/decide|come to an agreement/agree|give an explanation of/explain|conduct an investigation of/investigate|have the ability to/can|is in need of/needs|provide assistance to/help|make an attempt/try|bring to a conclusion/end|take into consideration/consider|make a payment/pay|put forward a suggestion/suggest|make a comparison between/compare|carry out a repair of/repair|express doubts about/question|hold a meeting/meet|show a preference for/prefer|give approval to/approve').concat(L(M.VERBS))
  };
  function plain(d) {
    const g = pick(['link', 'verb']), k = d < 3 ? 3 : 4, s = apart(PLAIN[g].map(x => x.split('/')), k, x => x[1]), rev = d > 3 && R() < .4, [a] = s;
    return opts(cap(a[rev ? 0 : 1]), s.slice(1).map(x => cap(x[rev ? 0 : 1])), { item: a[0], key: 'plain' + rev + s.map(x => x[1]), prompt: rev ? 'Which wordy phrase just means this?' : 'What is the plain way to say this?', body: `<b class="big">${cap(a[rev ? 1 : 0])}</b>`, why: `"${cap(a[0])}" is a long way to say "${a[1]}".`, long: rev });
  }

  const MIX = [
    () => [`The ${pick(L('weather|news|delay|price'))} did not ___ our plans.`, 'affect', L('effect|infect|inflect'), '"Affect" is the verb; "effect" is usually the noun.', 1],
    () => [`The new rule had no ___ on ${pick(L('sales|traffic|prices|attendance'))}.`, 'effect', L('affect|defect|infect'), '"Effect" is the noun here.', 1],
    () => [`${pick(NAMES)} gave me some useful ___ about the ${pick(L('trip|lease|interview|contract'))}.`, 'advice', L('advise|device|advance'), '"Advice" is the noun; "advise" is the verb.', 1],
    () => [`Everyone was there ___ ${pick(NAMES)}.`, 'except', L('accept|expect|excerpt'), '"Except" means "not including".', 1],
    () => [`${pick(NAMES)} paid the ${pick(L('hotel|nurse|speaker|host'))} a kind ___.`, 'compliment', L('complement|supplement|implement'), 'A "compliment" is praise; a "complement" completes something.', 3],
    () => [`The ${pick(L('school|college'))} ___ spoke to the ${pick(CREW)} first.`, 'principal', L('principle|principality|provincial'), 'The "principal" is a person; a "principle" is a belief.', 3],
    () => [`We need a ___ judge for the ${pick(L('contest|dispute|debate|trial'))}, one with nothing to gain.`, 'disinterested', L('uninterested|disheartened|disoriented'), '"Disinterested" is impartial; "uninterested" is bored.', 6],
    () => [`I did not mean to ___ that ${pick(NAMES)} was wrong; I only hinted at it.`, 'imply', L('infer|impede|inform'), 'Speakers imply; listeners infer.', 5],
    () => [`From ${pick(NAMES)}'s tone, I could ___ that the news was bad.`, 'infer', L('imply|incur|confer'), 'Listeners infer; speakers imply.', 5],
    () => [`The ${pick(L('witness|lawyer|reporter'))} tried to ___ an honest answer.`, 'elicit', L('illicit|solicit|explicit'), '"Elicit" is to draw out; "illicit" is illegal.', 6],
    () => [`${pick(NAMES)} walked ___ the ${pick(L('bakery|station|library|harbor'))} without stopping.`, 'past', L('passed|paste|pasted'), 'After a verb of motion, use "past".', 2],
    () => [`A ${pick(L('storm|strike|recession'))} seemed ___, only hours away.`, 'imminent', L('eminent|immanent|emanating'), '"Imminent" is about to happen; "eminent" is distinguished.', 6],
    () => [`Please ___ that the ${pick(L('door|gate|valve|window'))} is closed.`, 'ensure', L('insure|assure|endure'), '"Ensure" is to make certain; "assure" is to tell a person.', 5],
    () => [`${pick(NAMES)} kept the ${pick(THINGS)} in a ___ folder, apart from the rest.`, 'discrete', L('discreet|discarded|disgraced'), '"Discrete" is separate; "discreet" is careful about privacy.', 7],
    () => [`We hiked ${pick(L('two|three|five|six'))} miles ___ than planned.`, 'farther', L('father|further more|furthest'), '"Farther" compares distance.', 2],
    () => [`${pick(NAMES)} was ___ to sign without reading the ${pick(L('contract|lease|form'))}.`, 'loath', L('loathe|loathing|lathe'), '"Loath" is unwilling; "loathe" is to hate.', 7],
    ...M.MIX.split('\n').map(l => () => { const m = l.match(/^(.*?);([^;]*);([^;]*);(.*);(\d+)$/), n = pick(NAMES); return [m[1].replace(/\{(.*?)\}/g, (_, x) => x === 'P' ? n : pick(x.split(','))), m[2], m[3].split(','), m[4], +m[5]]; })
  ];
  function mixup(d) {
    if (R() < .6) { const q = textGap(d); if (q) return q; }
    let m; do m = pick(MIX)(); while (m[4] > d + 1);
    return opts(cap(m[1]), shuf(m[2]).slice(0, 3).map(cap), { item: m[1], key: 'mix' + m[0], prompt: 'Which word belongs in the gap?', body: `<p class="story">${m[0].replace('___', '<i class="gap"></i>')}</p>`, why: m[3] });
  }

  /* ---------- Memory ---------- */
  const ITEMS = L('stamps|lemons|tape|a ladder|candles|milk|a passport|gloves|paint|walnuts|a birthday card|keys|toothpaste|basil|a novel|ribbon|garlic|an umbrella|screws|honey|sunscreen|a lamp|vinegar|envelopes|a kettle|olives|socks|a hammer|pears|dog food|a notebook|matches|soap|a scarf|charcoal|yogurt|a plant pot|batteries|ginger|a towel|cherries|string|a mirror|mustard|a battery charger|rice|seeds|a mug|glue|tulips').filter(x => x !== 'a battery charger');
  function list(d) {
    const n = Math.min(10, 3 + Math.ceil(d * .7)), a = some(ITEMS, n + 3), on = a.slice(0, n), off = a.slice(n), k = d < 3 ? 0 : int(0, 2);
    const study = { html: '<ul class="list">' + on.map(x => `<li>${cap(x)}</li>`).join('') + '</ul>', secs: Math.round(n * (1.7 - d * .07)) + 1, label: 'Remember this list' }, why = 'The list: ' + on.join(', ') + '.';
    if (k === 0) return opts(cap(off[0]), some(on, 3).map(cap), { key: 'list' + a, prompt: 'Which was not on the list?', study, why });
    if (k === 1) return opts(cap(pick(on)), off.map(cap), { key: 'list' + a, prompt: 'Which was on the list?', study, why });
    const i = int(0, n - 2);
    return opts(cap(on[i + 1]), shuf(on.filter((x, j) => j !== i && j !== i + 1)).map(cap), { key: 'list' + a, prompt: `What came right after ${on[i]}?`, study, why });
  }

  const SKIN = ['#f6cfae', '#e3a877', '#b97a4c', '#8a5433', '#5f3823'], HAIR = ['#1d1a1a', '#6b3a1e', '#d9a441', '#c4502a', '#a9adb5'], TOP = ['#2b9dff', '#ff5a8f', '#ffc928', '#8b6cff', '#16c26b', '#ff7a3d'];
  function face(f) {
    const [s, h, c, st, gl, bd] = f, hair = HAIR[h];
    const back = ['', `<path d="M24 50q0-34 26-34t26 34v30H24z" fill="${hair}"/>`, `<circle cx="50" cy="12" r="11" fill="${hair}"/>`, `<g fill="${hair}"><circle cx="28" cy="36" r="13"/><circle cx="38" cy="22" r="13"/><circle cx="54" cy="18" r="13"/><circle cx="69" cy="26" r="13"/><circle cx="74" cy="41" r="12"/></g>`, ''][st];
    const front = [`<path d="M28 42q0-24 22-24t22 24q-10-10-22-10t-22 10z" fill="${hair}"/>`, `<path d="M28 46q2-26 22-26t22 26q-14-4-22-16-6 12-22 16z" fill="${hair}"/>`, `<path d="M28 42q0-24 22-24t22 24q-22-16-44 0z" fill="${hair}"/>`, `<path d="M29 40q8-16 21-16t21 16q-20-9-42 0z" fill="${hair}"/>`, `<path d="M26 40q0-22 24-22t24 22z" fill="${TOP[(c + 2) % 6]}"/><rect x="22" y="37" width="56" height="7" rx="3.5" fill="${TOP[(c + 3) % 6]}"/>`][st];
    return `<svg viewBox="0 0 100 100" aria-hidden="true">${back}<path d="M12 100q2-24 38-24t38 24z" fill="${TOP[c]}"/><rect x="42" y="64" width="16" height="18" rx="8" fill="${SKIN[s]}"/><rect x="28" y="24" width="44" height="50" rx="22" fill="${SKIN[s]}"/>${bd ? `<path d="M28 52q22 10 44 0 0 23-22 23t-22-23z" fill="${h === 0 ? '#3a3433' : hair}"/>` : ''}${front}<circle cx="41" cy="49" r="2.8" fill="#111"/><circle cx="59" cy="49" r="2.8" fill="#111"/>${gl ? '<g fill="none" stroke="#111" stroke-width="2.4"><circle cx="41" cy="49" r="8"/><circle cx="59" cy="49" r="8"/><path d="M49 49h2"/></g>' : ''}<path d="M43 62q7 6 14 0" fill="none" stroke="${bd ? '#fff' : '#111'}" stroke-width="2.6" stroke-linecap="round"/></svg>`;
  }
  function faces(d) {
    const n = d < 3 ? 3 : d < 5 ? 4 : d < 8 ? 5 : 6, nm = some(NAMES, Math.max(n, 4)), fs = [];
    while (fs.length < n) { const st = int(0, 4), f = [int(0, 4), int(0, 4), int(0, 5), st, int(0, 1), st !== 1 && st !== 2 && R() < .3 ? 1 : 0]; if (!fs.some(x => x[3] === f[3] && x[1] === f[1] || x.join() === f.join())) fs.push(f); }
    const i = int(0, n - 1);
    return opts(nm[i], shuf(nm.filter(x => x !== nm[i])), { key: 'faces' + fs.join('/') + nm, prompt: 'Who is this?', body: `<div class="who">${face(fs[i])}</div>`, study: { html: '<div class="people">' + fs.map((f, j) => `<figure>${face(f)}<figcaption>${nm[j]}</figcaption></figure>`).join('') + '</div>', secs: Math.round(n * (2.6 - d * .1)) + 1, label: 'Learn their names' }, why: `This is ${nm[i]}.` });
  }

  function tiles(d) {
    const size = d < 3 ? 3 : d < 7 ? 4 : 5, k = Math.min(size * size - 3, 3 + Math.floor(d * .75)), cells = some([...Array(size * size).keys()], k).sort((a, b) => a - b);
    return { kind: 'grid', key: 'tiles' + size + ':' + cells, prompt: `Tap the ${k} tiles that lit up.`, size, cells, study: { grid: true, secs: 1.6 + k * .18, label: 'Watch the tiles' }, why: 'The outlined tiles are the ones that lit up.' };
  }

  const SKILLS = { reading: ['Reading', '#ffc928'], writing: ['Writing', '#2b9dff'], speaking: ['Speaking', '#ff7fab'], memory: ['Memory', '#9b83ff'], math: ['Math', '#2ecb71'] };
  // id: name, skill, seconds to answer, questions in a round, how to play, generator
  const GAMES = {
    fact: ['One Read', 'reading', 14, 6, 'Read a short passage once, then answer from memory.', fact],
    order: ['Pecking Order', 'reading', 30, 7, 'Work out who ranks where from a few clues.', order],
    shade: ['Undertone', 'reading', 11, 10, 'Tell praise from criticism in words that nearly match.', shade],
    trim: ['Dead Weight', 'writing', 15, 10, 'Find the word that adds nothing.', trim],
    proof: ['Red Pen', 'writing', 15, 10, 'Catch the mistake. Some sentences are already right.', proof],
    comma: ['Pause Point', 'writing', 20, 8, 'Pick the sentence with its commas in the right place.', comma],
    exact: ['Exact Word', 'speaking', 14, 10, 'Match words to their precise meanings.', exact],
    plain: ['Plain Speech', 'speaking', 11, 10, 'Swap a wordy phrase for a direct one.', plain],
    mixup: ['Near Miss', 'speaking', 14, 9, 'Choose between words that are easy to confuse.', mixup],
    list: ['Errand Run', 'memory', 12, 6, 'Hold a list in your head, then answer a question about it.', list],
    faces: ['New Faces', 'memory', 12, 6, 'Meet a group, then put a name to one face.', faces],
    tiles: ['Afterglow', 'memory', 14, 7, 'Watch the tiles light up, then tap them from memory.', tiles],
    tip: ['Quick Percent', 'math', 18, 10, 'Work out tips, totals and discounts in your head.', tip],
    buy: ['Better Buy', 'math', 24, 8, 'Compare pack sizes and prices to find the best deal.', buy],
    ball: ['Ballpark', 'math', 20, 8, 'Estimate the total before the timer runs out.', ball]
  };
  // Holiday dress: the everyday nouns in the games become the season's, and go back afterwards
  let HOL = null; const base = new Map(), swap = (a, b) => { if (!base.has(a)) base.set(a, a.slice()); a.splice(0, a.length, ...(b || base.get(a))); }, old = a => base.get(a) || a;
  function dress(h) { HOL = h || null; swap(THINGS, h && h.things); swap(CREW, h && h.crew); swap(ITEMS, h && h.items); swap(GOODS, h && h.goods); swap(SHOP, h && h.shop); swap(JOBS, h && h.jobs); swap(NAMES, h && [...old(NAMES), ...h.extra.filter(n => !old(NAMES).includes(n))]); const C = root.Gen.kit.CATS; if (C) swap(C, h && [...old(C), ...h.cats, ...h.cats, ...h.cats, ...h.cats]); }
  root.Gen = { dress, get hol() { return HOL; }, hidden, kit: { R, int, pick, shuf, some, L, usd, cap, opts, NAMES, DAYS, THINGS, CREW, TOWNS, STORIES, WORDS, DICT: WORDS.filter(x => x.dict && !/^(imbecile|cretin)$/.test(x.w)), byWord, rivals, clash, hidden, sentence, credit, KIND, PAIRS }, GAMES, SKILLS, face, make: (id, d) => { let q; for (let k = 0; k < 40; k++) { q = GAMES[id][5](Math.max(1, Math.min(10, Math.floor(d)))); if (q && (q.kind !== 'opts' || q.opts.length > 1)) break; } return q; } };
  if (typeof module !== 'undefined') module.exports = root.Gen;
})(typeof window === 'undefined' ? globalThis : window);
