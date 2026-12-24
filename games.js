// The wider set of skill games. Adds to the ones in gen.js, using its helpers (Gen.kit).
// Question kinds: opts, tap, grid, plus order (tap in order) and type (type the answer).
(function (root) {
  const G = root.Gen, B = root.Banks, Lex = root.Lex;
  const { R, int, pick, shuf, some, L, usd, cap, opts, NAMES, DAYS, THINGS, CREW, WORDS, byWord, rivals, clash, hidden, sentence, credit, KIND } = G.kit;
  const big = s => `<b class="big">${s}</b>`, num = s => `<b class="num sm">${s}</b>`, story = s => `<p class="story">${s}</p>`;
  const semi = s => s.trim().split(';').map(x => x.split('|')), lines = s => s.trim().split('\n').map(x => x.split('|'));
  const nf = n => n.toLocaleString('en-US', { maximumFractionDigits: 2 });
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  // Number answers: right value, plausible misses, and a formatter
  function numq(v, miss, f, more) {
    const w = [...new Set(shuf(miss).filter(x => isFinite(x) && x > 0 && Math.abs(x - v) > 1e-9).map(f))].filter(x => x !== f(v));
    for (let k = 1; w.length < 3 && k < 12; k++) { const x = f(v + k * Math.max(1, Math.round(v * .1))); if (x !== f(v) && !w.includes(x)) w.push(x); }
    return opts(f(v), w, more);
  }
  const orderq = (right, more) => { let s; do s = shuf(right); while (s.join() === right.join()); return { kind: 'order', items: s, right, ...more }; };

  /* ===== Math ===== */
  function avg(d) {
    const n = d < 4 ? 3 : d < 7 ? 4 : 5, top = d < 4 ? 12 : d < 7 ? 40 : 90, m = int(4, top);
    let a; do { a = Array.from({ length: n - 1 }, () => Math.max(1, m + int(-Math.min(m - 1, 2 + d * 2), 2 + d * 2))); a.push(m * n - a.reduce((x, y) => x + y, 0)); } while (a[n - 1] < 1 || new Set(a).size < 2);
    a = shuf(a);
    if (d > 3 && R() < .4) { const x = a[n - 1]; return numq(x, [x + n, x - n, m, x + 2, x - 2], nf, { key: 'avgx' + a, prompt: `The average is ${m}. What is the missing number?`, body: num(a.slice(0, -1).join(', ') + ', ?'), why: `${n} numbers averaging ${m} add up to ${m * n}. The rest make ${m * n - x}, so ${x} is missing.` }); }
    return numq(m, [m + 1, m - 1, m + 2, m - 2, m + 3], nf, { key: 'avg' + a, prompt: 'What is the average?', body: num(a.join(', ')), why: `They add up to ${m * n}, and ${m * n} ÷ ${n} = ${m}.` });
  }
  const UNITS = [['feet', 'inches', 12, 1], ['hours', 'minutes', 60, 1], ['pounds', 'ounces', 16, 1], ['yards', 'feet', 3, 1], ['meters', 'centimeters', 100, 1], ['kilograms', 'grams', 1000, 1], ['days', 'hours', 24, 1], ['gallons', 'quarts', 4, 1], ['quarts', 'cups', 4, 1], ['weeks', 'days', 7, 1], ['minutes', 'seconds', 60, 1], ['tablespoons', 'teaspoons', 3, 1], ['miles', 'kilometers', 1.609, 0], ['kilograms', 'pounds', 2.205, 0], ['inches', 'centimeters', 2.54, 0], ['gallons', 'liters', 3.785, 0], ['ounces', 'grams', 28.35, 0]];
  function conv(d) {
    if (d > 4 && R() < .2) { const c = int(0, 8) * 5, f = c * 9 / 5 + 32; return numq(f, [f + 9, f - 9, f + 5, f - 14, c * 2], x => nf(x) + '°F', { key: 'convt' + c, prompt: 'What is this in Fahrenheit?', body: num(c + '°C'), why: `Multiply by 9/5 and add 32: ${c}°C is ${f}°F.` }); }
    const [a, b, k, exact] = pick(UNITS.filter(u => d > 3 || u[3])), n = exact ? (d > 5 && R() < .5 && k % 2 === 0 ? int(1, 9) + .5 : int(2, d < 4 ? 6 : 15)) : int(2, 12) * (d > 6 ? 5 : 10);
    if (exact) {
      if (R() < .35 && Number.isInteger(n)) return numq(n, [n + 1, n - 1, n + 2, n * 2], x => nf(x) + ' ' + a, { key: 'convr' + a + b + n, prompt: `How many ${a} is this?`, body: num(nf(n * k) + ' ' + b), why: `${k} ${b} make one of the ${a}, so ${nf(n * k)} ÷ ${k} = ${n}.` });
      return numq(n * k, [(n + 1) * k, (n - 1) * k, n * k + k / 2, n * 10, n * k + 10], x => nf(x) + ' ' + b, { key: 'conv' + a + b + n, prompt: `How many ${b} is this?`, body: num(n + ' ' + a), why: `Multiply by ${k}: ${n} × ${k} = ${nf(n * k)}.` });
    }
    const v = Math.round(n * k), rr = x => 'About ' + nf(Math.round(x)) + ' ' + b;
    return numq(v, [v * .62, v * 1.45, v * 1.9, v * .4], rr, { key: 'conva' + a + b + n, prompt: `Roughly how many ${b}?`, body: num(n + ' ' + a), why: `One of the ${a} is about ${nf(k)} ${b}, so ${n} is about ${nf(v)}.` });
  }
  function disc(d) {
    const p = pick(d < 4 ? [10, 20, 25, 50] : d < 7 ? [15, 20, 30, 35, 40, 60] : [12, 15, 35, 45, 65, 70]), price = d < 5 ? int(2, 20) * 10 : int(5, 60) * 4, f = usd, sale = price * (100 - p) / 100;
    const t = d < 4 ? 0 : int(0, 2);
    if (t === 1) return numq(price, [price + 10, price - 8, sale * (100 + p) / 100, price + 20], f, { key: 'disco' + p + price, prompt: `This is the price after ${p}% off. What was it before?`, body: num(f(sale)), why: `${f(sale)} is ${100 - p}% of ${f(price)}.` });
    if (t === 2) { const q = pick([10, 20, 50]), v = sale * (100 - q) / 100; return numq(v, [price * (100 - p - q) / 100, v * 1.1, v * .9, sale], f, { key: 'disc2' + p + q + price, prompt: `${p}% off, then another ${q}% off. What do you pay?`, body: num(f(price)), why: `First ${f(sale)}, then ${q}% off that is ${f(v)}. The two discounts do not simply add up.` }); }
    return numq(sale, [price * (100 - p - 5) / 100, price * (100 - p + 5) / 100, price * p / 100, price * (100 - p + 10) / 100], f, { key: 'disc' + p + price, prompt: `What is the price after ${p}% off?`, body: num(f(price)), why: `${p}% of ${f(price)} is ${f(price * p / 100)}, leaving ${f(sale)}.` });
  }
  function div(d) {
    const b = int(2, d < 4 ? 9 : d < 7 ? 12 : 25), q = int(3, d < 4 ? 12 : d < 7 ? 30 : 60), t = d < 4 ? 0 : int(0, 2);
    if (t === 1 && b > 2) { const r = int(1, b - 1), a = b * q + r; return numq(r, Array.from({ length: b - 1 }, (_, i) => i + 1), nf, { key: 'divr' + a + '/' + b, prompt: 'What is the remainder?', body: num(`${a} ÷ ${b}`), why: `${b} × ${q} = ${b * q}, with ${r} left over.` }); }
    if (t === 2) { const it = pick(L('chairs into rows|eggs into boxes|books onto shelves|guests at tables')), [x, y] = it.split(/ (?:into|onto|at) /), a = b * q - int(1, b - 1); return numq(q, [q - 1, q + 1, q + 2, q - 2], nf, { key: 'divc' + a + b + x, prompt: `How many ${y} are needed?`, body: story(`There are ${a} ${x}. Each of the ${y} holds ${b}.`), why: `${a} ÷ ${b} is more than ${q - 1}, so ${q} are needed.` }); }
    return numq(q, [q + 1, q - 1, q + 2, q + 10, q - 2], nf, { key: 'div' + b + q, prompt: 'What is the answer?', body: num(`${b * q} ÷ ${b}`), why: `${b} × ${q} = ${b * q}.` });
  }
  function equiv(d) {
    const den = pick(d < 4 ? [2, 4, 5, 10] : d < 7 ? [3, 4, 5, 8, 20, 25] : [6, 8, 12, 16, 25, 40]); let n; do n = int(1, den - 1); while (gcd(n, den) !== 1);
    const v = n / den, pc = x => (Math.round(x * 1000) / 10) + '%', dc = x => String(Math.round(x * 1000) / 1000), fr = (a, b) => `${a}/${b}`;
    const ab = Math.abs(v * 1000 - Math.round(v * 1000)) > 1e-6 ? 'about ' : '', t = int(0, d > 3 ? 3 : 2), near = [v + .05, v - .05, v + .1, v - .1, 1 - v].filter(x => x > 0 && x < 1);
    const why = `${n} ÷ ${den} = ${ab}${dc(v)}, which is ${ab}${pc(v)}.`;
    if (t === 0) return numq(v, near, pc, { key: 'eqp' + n + '/' + den, prompt: 'Which percentage is this?', body: num(fr(n, den)), why });
    if (t === 1) return numq(v, near, dc, { key: 'eqd' + n + '/' + den, prompt: 'Which decimal is this?', body: num(fr(n, den)), why });
    if (t === 2) { const k = int(2, d < 5 ? 4 : 9); return opts(fr(n * k, den * k), [fr(n * k + 1, den * k), fr(n * k, den * k + k), fr(n + k, den + k), fr(n * k, den * (k + 1))].filter(x => { const [a, b] = x.split('/'); return Math.abs(a / b - v) > 1e-9; }), { key: 'eqf' + n + '/' + den + k, prompt: 'Which fraction is equal to this?', body: num(fr(n, den)), why: `Multiply top and bottom by ${k}.` }); }
    const set = new Map(); while (set.size < 4) { const b = pick([3, 4, 5, 6, 7, 8, 9]), a = int(1, b - 1); if (gcd(a, b) === 1) set.set(a / b, fr(a, b)); }
    const s = [...set].sort((a, b) => b[0] - a[0]); return opts(s[0][1], s.slice(1).map(x => x[1]), { key: 'eqb' + s.map(x => x[1]), prompt: 'Which fraction is the largest?', why: s.map(x => `${x[1]} is about ${dc(x[0])}`).join('; ') + '.' });
  }
  const clockT = m => { m = ((m % 1440) + 1440) % 1440; const h = Math.floor(m / 60); return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
  function meas(d) {
    const t = int(0, d < 3 ? 2 : 3);
    if (t === 0) { // ruler
      const step = d < 4 ? 2 : 4, a = d < 5 ? 0 : int(0, 2 * step), len = int(step + 1, 5 * step), f = x => { const w = Math.floor(x / step), r = x % step, g = gcd(r, step); return (w || !r ? w : '') + (r ? (w ? ' ' : '') + `${r / g}/${step / g}` : '') + ' in'; };
      const X = i => 14 + i * 272 / (8 * step), ticks = Array.from({ length: 8 * step + 1 }, (_, i) => `<path d="M${X(i)} 62v${i % step === 0 ? 20 : 11}" stroke="#0a0a0a" stroke-width="2"/>` + (i % step === 0 ? `<text x="${X(i)}" y="98" font-size="13" text-anchor="middle">${i / step}</text>` : '')).join('');
      return numq(len, [len + 1, len - 1, len + 2, len - 2, a ? a + len : len + 3], f, { key: 'ruler' + step + a + len, prompt: 'How long is the bar?', body: `<svg viewBox="0 0 300 108" role="img" aria-label="Ruler"><rect x="4" y="62" width="292" height="44" rx="6" fill="#ffe08a"/>${ticks}<rect x="${X(a)}" y="26" width="${X(a + len) - X(a)}" height="26" rx="4" fill="#0a0a0a"/></svg>`, why: `It runs from ${f(a)} to ${f(a + len)}, so it is ${f(len)} long.` });
    }
    if (t === 1) { const s = int(24, 80) * 15, len = d < 4 ? int(2, 10) * 15 : int(13, 80) * 5, back = d > 4 && R() < .5; const h = Math.floor(len / 60), m = len % 60, say = (h ? h + ' h ' : '') + (m ? m + ' min' : ''); return back ? numq(s + 0, [s + 30, s - 30, s + 60, s - 15], clockT, { key: 'timb' + s + len, prompt: 'When did it start?', body: story(`A film lasting ${say} ended at ${clockT(s + len)}.`), why: `${say} before ${clockT(s + len)} is ${clockT(s)}.` }) : numq(s + len, [s + len + 30, s + len - 30, s + len + 60, s + len - 15], clockT, { key: 'tim' + s + len, prompt: 'When does it end?', body: story(`A class starts at ${clockT(s)} and lasts ${say}.`), why: `${say} after ${clockT(s)} is ${clockT(s + len)}.` }); }
    const w = int(3, d < 4 ? 9 : 16), h = int(2, d < 4 ? 8 : 14), box = `<svg viewBox="0 0 240 130" role="img" aria-label="Rectangle ${w} by ${h}"><rect x="50" y="10" width="150" height="86" rx="4" fill="#0a0a0a"/><text x="125" y="120" font-size="18" text-anchor="middle">${w} ft</text><text x="26" y="58" font-size="18" text-anchor="middle">${h} ft</text></svg>`;
    if (t === 2) return numq(2 * (w + h), [w * h, w + h, 2 * (w + h) + 2, 2 * (w + h) - 4], x => x + ' ft', { key: 'per' + w + h, prompt: 'How far is it around the edge?', body: box, why: `Two sides of ${w} and two of ${h} make ${2 * (w + h)}.` });
    return numq(w * h, [2 * (w + h), w * h + w, w * h - h, w * h + 10], x => x + ' sq ft', { key: 'area' + w + h, prompt: 'What is the area?', body: box, why: `${w} × ${h} = ${w * h}.` });
  }
  function pct(d) {
    const t = d < 3 ? 0 : int(0, 2), p = pick(d < 4 ? [10, 20, 25, 50] : d < 7 ? [5, 15, 30, 40, 60, 75] : [12, 18, 35, 45, 65, 85]);
    if (t === 1) { const b = int(2, 12) * 20, a = b * p / 100; return numq(p, [p + 5, p - 5, p + 10, 100 - p], x => x + '%', { key: 'pw' + a + b, prompt: `What percent of ${b} is this?`, body: num(nf(a)), why: `${nf(a)} ÷ ${b} = ${p}%.` }); }
    if (t === 2) { const b = int(2, 15) * 20, a = b * (100 + p) / 100; return numq(p, [p + 5, p - 5, p + 10, Math.round(p * .8)], x => x + '%', { key: 'pi' + a + b, prompt: 'By what percent did it rise?', body: num(`${b} → ${nf(a)}`), why: `It rose by ${nf(a - b)}, and ${nf(a - b)} ÷ ${b} = ${p}%.` }); }
    const b = int(2, d < 4 ? 15 : 30) * 20, a = b * p / 100; return numq(a, [b * (p + 5) / 100, b * (p - 5) / 100, a * 2, a / 2, b * (p + 10) / 100], nf, { key: 'po' + p + b, prompt: `What is ${p}% of this?`, body: num(b), why: `${p}% of ${b} is ${nf(a)}.` });
  }
  function prop(d) {
    const t = int(0, 2), k = int(2, d < 4 ? 4 : 7), a = int(2, d < 4 ? 6 : 12); let b; do b = int(2, d < 4 ? 8 : 15); while (b === a);
    const m = d > 5 && k % 2 && a % 2 === 0 ? k / 2 : k;
    if (t === 0) { const it = pick(L('cups of flour|spoons of sugar|eggs|onions')); return m * b % 1 ? prop(d) : numq(b * m, [b * m + b, b * m - b, a * m, b * m + m, b * m + 1], nf, { key: 'pr' + a + b + m + it, prompt: `How many ${it} for ${a * m} people?`, body: story(`A recipe for ${a} people uses ${b} ${it}.`), why: `${a * m} is ${nf(m)} times ${a}, so ${nf(m)} × ${b} = ${b * m}.` }); }
    if (t === 1) return numq(b * k, [b * k + b, b * k - b, b * k + 5, a * k], x => nf(x) + ' miles', { key: 'pm' + a + b + k, prompt: 'How far is it really?', body: story(`On a map, ${a} inches stand for ${b} miles. Two towns are ${a * k} inches apart.`), why: `${a * k} is ${k} times ${a}, so ${k} × ${b} = ${b * k}.` });
    const g = gcd(a, b), x = a / g, y = b / g; return numq(y * k, [x * k, y * k + y, y * k + x, y * k - 1, y * k + 2], nf, { key: 'px' + x + y + k, prompt: 'What number is missing?', body: num(`${x} : ${y} = ${x * k} : ?`), why: `Multiply both sides by ${k}: ${y} × ${k} = ${y * k}.` });
  }
  function sub(d) {
    const t = d < 3 ? int(0, 1) : int(0, 2);
    if (t === 1) { const pay = pick(d < 4 ? [10, 20] : [20, 50, 100]), c = int(Math.floor(pay * 40), pay * 100 - 105) / 100, v = pay - c; return numq(v, [v + 1, v - 1, v + .1, v - .1, v + .5], usd, { key: 'chg' + pay + c, prompt: `How much change from $${pay}?`, body: num(usd(c)), why: `${usd(c)} plus ${usd(v)} makes $${pay}.` }); }
    if (t === 2) { let v = int(200, 200 + d * 80), s = [v]; for (let i = 0; i < 3; i++) { const x = int(8, 20 + d * 5); s.push('− ' + x); v -= x; } return numq(v, [v + 10, v - 10, v + 1, v - 2, v + 5], nf, { key: 'subc' + s, prompt: 'What is left?', body: num(s.join(' ')), why: `The answer is ${v}.` }); }
    const a = int(d < 4 ? 30 : 200, d < 4 ? 99 : d < 7 ? 999 : 5000), b = int(Math.floor(a * .2), Math.floor(a * .85)), v = a - b; return numq(v, [v + 10, v - 10, v + 1, v - 1, v + 100], nf, { key: 'sub' + a + '-' + b, prompt: 'What is the answer?', body: num(`${nf(a)} − ${nf(b)}`), why: `${nf(b)} + ${nf(v)} = ${nf(a)}.` });
  }

  /* ===== Reading ===== */
  const CATS = B.CATS.trim().split('\n').map(l => { const [n, m] = l.split(':'); return { n, m: m.split(',') }; }), inCats = w => CATS.filter(c => c.m.includes(w)).map(c => c.n);
  const NOT = {'_top':'shorts','_house':'nut royal green','_line':'gag','_guard':'stand','_time':'some mean','_ship':'salesman','water_':'program project','sun_':'burnt ken','hand_':'down some','back_':'away','under_':'handed lying state','head_':'off home','sea_':'son power','star_':'let','life_':'eternal class','play_':'around','tea_':'ring sing','wind_':'blown','foot_':'age rot','news_':'item','door_':'man','air_':'corps'};
  const PAIR = Lex.compounds.trim().split('\n').map(l => { const [k, m] = l.split(':'), after = k[0] === '_', w = k.replace('_', ''); return { w, after, n: after ? `Words that go before "${w}"` : `Words that go after "${w}"`, m: m.split(',').filter(x => !(NOT[k] || '').split(' ').includes(x)) }; }).filter(x => x.m.length > 3);
  // Groups whose members could sensibly swap places are never set against each other
  const NEAR = ['Fruits|Berries|Vegetables|Things on a pizza|Things in a salad|Desserts from France|Nuts|Herbs|Colors', 'Herbs|Spices|Sauces|Things in a salad|Things on a pizza|Teas|Flowers|Trees', 'Breads|Baked goods|Desserts|Desserts from France|Candy', 'Soups|Sushi and Japanese food|Mexican food|Sauces|Pasta|Things on a pizza|Things in a salad|Cheeses|Cuts of meat', 'Drinks|Drinks with alcohol|Cocktails|Teas|Coffee orders', 'Farm animals|Baby animals|Horses by name|Birds|Mythical creatures|Animal groups|Animal homes', 'Fish|Sea creatures|Zodiac signs|Constellations', 'Rodents|Marsupials|Farm animals|Big cats|Dog breeds|Cat breeds', 'Reptiles|Dinosaurs|Sea creatures', 'Bags|Containers|Camping gear|Things in a hospital|Stationery', 'Body parts|Organs|Bones|Joints|Parts of an eye|Parts of a guitar|Facial hair|Hairstyles', 'Occupations|Doctors|Spiritual leaders|Politicians|Rulers|Royal titles|Military ranks|Rule breakers|Family|Things in a courtroom|Things in a hospital|Things at a wedding|Circus acts|Chess pieces|Things at a circus|Things on a ship|Mythical creatures|Baseball terms|Card suits and ranks', 'Buildings|Rooms|Rooms with water|Shops|Workplaces|Homes of a kind|Animal homes|Barriers|Parts of a castle|Things on a farm|Things in a theater|Landforms|School subjects', 'Tools|Kitchen tools|Things that cut|Weapons|Artists\' tools|Sewing kit|Things in a toolbox|Things in a garden|Stationery|Things in an office|Things in a pencil case|Bathroom items|Furniture|Camping gear|Things you can draw with|Computer parts|Things in a hospital|Parts of a book', 'Metals|Elements|Rocks|Building materials|Gemstones|Fuels|Planets|Colors|Fabrics', 'Planets|Greek gods|Things in the sky|Things in space|Roman gods', 'Weather|Winds|Clouds|Loud noises|Bodies of water', 'Kinds of writing|Kinds of poem|Newspaper words|Parts of a book|Parts of a play|Reference books|Legal documents|Film styles|Music styles', 'Times of day|Units of time|Numbers|Units of length|Palindromes', 'Continents|Countries|Capitals|US states|Rivers|US presidents|Fonts|Cheeses|Hats|Cocktails', 'Ball sports|Winter sports|Martial arts|Swimming strokes and dives|Golf terms|Baseball terms|Tennis terms|Board games|Card games|Playground|Poker hands|Insects', 'Card suits and ranks|Card games|Gemstones|Chess pieces|Weapons|Tools|Poker hands', 'String instruments|Wind instruments|Music styles|Dances|Parts of a guitar|Kinds of dance shoe or step', 'Payments|Currencies|Synonyms for money|Things in a wallet|Legal documents|Units of time', 'Feelings|Phobias and fears|Synonyms for scared|Synonyms for happy|Synonyms for angry|Signs of a cold|Animal groups', 'Clothing|Footwear|Hats|Jewelry|Fabrics|Parts of a shoe|Things at a wedding', 'Vehicles|Boats|Aircraft|Car parts|Parts of a bicycle|Trips|Computer parts', 'Ways to walk|Ways to travel|Ways to jump|Ways to fall|Dances|Trips|Kinds of dance shoe or step', 'Ways to speak|Ways to laugh|Ways to cry|Loud noises|Ways to say goodbye', 'Ways to hit|Ways to cut|Ways to throw|Ways to win|Ways to clean|Ways to fasten|Ways to hold|Ways to cook|Swimming strokes and dives|Loud noises', 'Ways to eat|Ways to drink|Ways to cook', 'Kinds of triangle|Kinds of angle|Shapes|Kinds of bridge', 'Army units|Animal groups|Things on a ship|Computer parts', 'Greek letters|Programming words|Poker hands|Punctuation marks|Parts of speech|Units of time', 'Parts of a flower|Parts of a play|Parts of a castle|Trees|Yoga poses|Reptiles|Dances', 'Synonyms for tired|Ways to win|Ways to hit', 'Painters|Composers|Scientists|US presidents|Art styles|Shakespeare plays|Units of length'].map(x => x.split('|'));
  const near = (a, b) => a === b || a.m.some(x => b.m.includes(x)) || NEAR.some(g => g.includes(a.n) && g.includes(b.n)), LOOSE = /^(Things|Ways|Synonyms|Silent|Homoph|Hidden|Palin|Homes)/, WIDE = /^Things/;
  // Groups fetched from Wikipedia, once a few have arrived
  function oddLive(d) {
    const S = root.Live ? root.Live.lib.set : []; if (S.length < 6 || !root.Live.deal('set')) return null;
    const a = pick(S), far = S.filter(b => b !== a && (b.f !== a.f || (a.x && b.x)) && !b.m.some(x => a.m.includes(x))), own = some(a.m.slice(0, d < 4 ? 8 : 16), 3); if (far.length < 3) return null;
    if (R() < .5) { const b = pick(far.filter(x => x.f === a.f).concat(far)), x = pick(b.m.slice(0, 8)); return opts(x, own, { item: a.n, key: 'odl' + x + own, prompt: 'Which one does not belong?', why: `The others are ${a.n}. ${x} is one of the ${b.n}.`.replace('one of the', 'from the group'), long: [x, ...own].some(y => y.length > 16) }); }
    return opts(a.n, some(far, 3).map(c => c.n), { item: a.n, key: 'grl' + own, prompt: 'What do these have in common?', body: big(own.join(', ')), why: `All three are in the group: ${a.n}.`, long: true });
  }
  const odd = d => { if (R() < .35) { const q = oddLive(d); if (q) return q; } for (;;) {
    const [a, b] = some(CATS, 2), k = d < 4 ? 3 : 4, one = R() < .5; if (near(a, b) || one && (WIDE.test(a.n) || LOOSE.test(b.n) || inCats(a.n).length)) continue; const own = some(a.m, k), x = pick(b.m); if (/^(Things|Synonyms)/.test(a.n) && d < 4) continue;
    if (one) return opts(cap(x), own.slice(0, 3).map(cap), { item: a.n, key: 'odd' + x + own, prompt: 'Which one does not belong?', why: `The others are all in one group: ${a.n.toLowerCase()}.` });
    const form = n => n.split(' ')[1], far = CATS.filter(c => !near(a, c)), wide = WIDE.test(a.n) ? some(far.filter(c => WIDE.test(c.n) && form(c.n) !== form(a.n)), 1) : [], others = [...wide, ...some(far.filter(c => !WIDE.test(c.n)), 3 - wide.length)].map(c => c.n); return opts(a.n, others, { item: a.n, key: 'grp' + own, prompt: 'What do these have in common?', body: big(own.map(cap).join(', ')), why: `They are all in the group: ${a.n.toLowerCase()}.`, long: true }); } };
  const SYN = Lex.synonyms.split('|').map(x => x.split('/').filter(w => byWord[w])).filter(x => x.length > 1), OPP = G.kit.PAIRS;
  function assoc(d) {
    if (R() < .55) { const p = pick(PAIR), s = some(p.m, 3), full = x => p.after ? x + ' + ' + p.w : p.w + ' + ' + x; const w = shuf(PAIR.filter(q => q.after === p.after && q.w !== p.w && s.some(x => !q.m.includes(x)))).map(q => q.w); return opts(cap(p.w), w.map(cap), { item: p.w + p.after, key: 'link' + p.w + s, prompt: `Which word goes ${p.after ? 'after' : 'before'} all three?`, body: big(s.map(cap).join(', ')), why: s.map(full).join('; ') + '.' }); }
    if (R() < .5) { const [p, q] = some(OPP.filter(o => o.every(x => x.t <= (d < 5 ? 2 : 3))), 2), a = shuf(p), b = shuf(q), w = rivals(b[1], x => x !== b[0]); return opts(cap(b[1].w), w.map(x => cap(x.w)), { item: b[1].w, key: 'anao' + a[0].w + b[0].w, prompt: 'Complete the pair in the same way.', body: big(`${cap(a[0].w)} is to ${a[1].w} as ${b[0].w} is to …`), why: `Each pair is opposites: ${b[0].w} and ${b[1].w}.` }); }
    const [a, b] = some(CATS.filter(c => !LOOSE.test(c.n)), 2), x = pick(a.m), y = pick(b.m); if (inCats(x).length > 1 || inCats(y).length > 1) return assoc(d);
    const others = some(CATS.filter(c => c !== a && !near(b, c) && !WIDE.test(c.n)), 3).map(c => c.n); return opts(b.n, others, { item: b.n, key: 'anac' + x + y, prompt: 'Complete the pair in the same way.', body: big(`${cap(x)} is to ${a.n.toLowerCase()} as ${y} is to …`), why: `${cap(y)} belongs with ${b.n.toLowerCase()}.` });
  }
  const CTX = Lex.context.split('\n').map(l => { const [s, w, y, p, m] = l.split('\t'); return { s, w, y, p, m: (p === 'v' && !/^to /.test(m) ? 'to ' : '') + m }; }), TIER = w => byWord[w] ? byWord[w].t : 2;
  const shown = c => story(c.s.replace(new RegExp('\\b' + c.w + '\\b', 'i'), m => `<mark>${m}</mark>`));
  const ctxPick = (d, f) => { let c; do c = pick(CTX); while (!f(c) || hidden.has(c.w) || (d < 4 && TIER(c.w) > 2)); return c; };
  function context(d) {
    const c = ctxPick(d, () => true), a = byWord[c.w] || { w: c.w, p: c.p, dict: true, g: [], m: c.m }, w = rivals({ ...a, p: c.p, m: c.m, dict: true, g: a.g || [] }, () => true).map(x => cap(x.m));
    return opts(cap(c.m), w, { item: c.w, hide: c.w, key: 'ctx' + c.s, prompt: 'What does the marked word mean here?', body: shown(c), why: `${cap(c.w)} here means "${c.m}".`, long: true });
  }
  const table = (h, rows) => `<table><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`;
  function extract(d) {
    const n = d < 4 ? 4 : d < 7 ? 5 : 6, t = int(0, 2);
    if (t === 0) { const towns = some(G.kit.TOWNS, n); let m = int(28, 50) * 15; const rows = towns.map(x => { m += int(2, 9) * 5; return [clockT(m), x, String(int(1, 12)), usd(int(12, 90)), int(0, 3) ? 'On time' : 'Late']; }), a = pick(rows), i = rows.indexOf(a), q = int(0, 3), b = table(['Leaves', 'To', 'Track', 'Fare', 'Status'], rows), key = 'ext' + JSON.stringify(rows) + q + i;
      if (q === 0) return opts(a[1], rows.filter(r => r !== a).map(r => r[1]), { key, prompt: `Where does the ${a[0]} train go?`, body: b, why: `The ${a[0]} goes to ${a[1]}.` });
      if (q === 1) return opts(a[0], shuf(rows.filter(r => r !== a)).map(r => r[0]), { key, prompt: `When does the train to ${a[1]} leave?`, body: b, why: `It leaves at ${a[0]}.` });
      if (q === 2) { const s = rows.slice().sort((x, y) => x[3].slice(1) - y[3].slice(1)); if (s[0][3] === s[1][3]) return extract(d); return opts(s[0][1], s.slice(1).map(r => r[1]), { key, prompt: 'Which trip is cheapest?', body: b, why: `${s[0][1]} costs ${s[0][3]}.` }); }
      const late = rows.filter(r => r[4] === 'Late').length; return numq(late, [late + 1, late - 1, late + 2, 0].map(x => Math.max(x, 0)).filter(x => x !== late), String, { key, prompt: 'How many trains are late?', body: b, why: `${late === 1 ? 'One is' : late + ' are'} marked late.` }); }
    if (t === 1) { const p = some(NAMES, n), room = some([12, 14, 21, 23, 30, 35, 41, 47], n), sj = some(L('Pottery|Chess|Italian|Drawing|Yoga|Guitar|Baking|Coding'), n), rows = p.map((x, i) => [sj[i], x, pick(DAYS).slice(0, 3), 'Room ' + room[i]]), a = pick(rows), b = table(['Class', 'Teacher', 'Day', 'Where'], rows), q = int(0, 2), key = 'cls' + JSON.stringify(rows) + q + a[0], o = (i) => shuf(rows.filter(r => r !== a)).map(r => r[i]);
      return q === 0 ? opts(a[1], o(1), { key, prompt: `Who teaches in ${a[3]}?`, body: b, why: `${a[1]} teaches ${a[0]} there.` }) : q === 1 ? opts(a[3], o(3), { key, prompt: `Where does ${a[1]} teach?`, body: b, why: `${a[1]} is in ${a[3]}.` }) : opts(a[0], o(0), { key, prompt: `Which class does ${a[1]} teach?`, body: b, why: `${a[1]} teaches ${a[0]}.` }); }
    if (R() < .7) { const q = G.GAMES.fact[5](d); return { ...q, key: 'exl' + q.key, body: q.study.html, study: null }; }
    const st = pick(G.kit.STORIES)(), q = pick(st.q); return opts(q[1], q[2], { key: 'exs' + st.s.join('') + q[0], prompt: q[0], body: story(st.s.join(' ')), why: st.s[q[3]] });
  }
  function flash(d) { const q = G.GAMES.fact[5](d), words = q.study.html.replace(/<.*?>/g, '').split(' '); return { ...q, key: 'fl' + q.key, study: { flash: words, secs: words.length * 60 / (170 + d * 38), label: 'Read as the words appear' } }; }
  const DIR = ['north', 'east', 'south', 'west'], VEC = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  function visual(d) {
    const n = d < 4 ? 3 : d < 7 ? 4 : 6;
    if (R() < .45) { let f = int(0, 3); const s = f, say = []; for (let i = 0; i < n; i++) { const t = pick([['turn right', 1], ['turn left', 3], ['turn around', 2]]); if (i && t[1] === 2 && /around/.test(say[i - 1])) { i--; continue; } say.push(t[0]); f = (f + t[1]) % 4; } return opts(cap(DIR[f]), DIR.filter((_, i) => i !== f).map(cap), { key: 'fac' + s + say, prompt: 'Which way are you facing now?', body: story(`You face ${DIR[s]}. You ${say.join(', then ')}.`), why: `You end up facing ${DIR[f]}.` }); }
    let x = 0, y = 0; const say = []; let last = -1; for (let i = 0; i < n; i++) { let k; do k = int(0, 3); while (k === last || k === (last + 2) % 4 && last >= 0); last = k; const s = int(1, 4); x += VEC[k][0] * s; y += VEC[k][1] * s; say.push(`${s} ${DIR[k]}`); }
    const f = (x, y) => [y ? `${Math.abs(y)} ${y > 0 ? 'north' : 'south'}` : '', x ? `${Math.abs(x)} ${x > 0 ? 'east' : 'west'}` : ''].filter(Boolean).join(', ') || 'Back at the start';
    return opts(f(x, y), shuf([f(-x, y), f(x, -y), f(x + 1, y), f(x, y + 1), f(x - 1, y), f(-x, -y)]), { key: 'walk' + say, prompt: 'Where are you, compared with the start?', body: story(`You walk these blocks: ${say.join(', ')}.`), why: `It works out to: ${f(x, y).toLowerCase()}.` });
  }
  const ROOTS = lines(B.ROOTS).map(([r, m, x]) => ({ r, m, x: x.split(',') }));
  const mw = m => m.split(/[ ,]+/).filter(w => w.length > 2 && !/^(the|and|not|out|for)$/.test(w));
  function parts(d) {
    const more = root.Live && R() < .65 && root.Live.deal('root'), all = [...ROOTS, ...(root.Live ? root.Live.lib.root : [])], a = more || pick(ROOTS), oth = shuf(all.filter(o => o.r !== a.r && !o.r.includes(a.r) && !a.r.includes(o.r) && !mw(o.m).some(w => mw(a.m).includes(w)) && !(/(half|two)/.test(a.m) && /(half|two)/.test(o.m)) && !(a.m === 'time' && o.r === 'ann'))), t = int(0, 2), ex = pick(a.x), why = `"${cap(a.r)}" means ${a.m}, as in ${a.x.join(', ')}.`, item = a.r;
    if (t === 0) return opts(cap(a.m), [...new Set(oth.map(o => cap(o.m)))], { item, key: 'rt' + a.r + ex, prompt: `What does "${a.r}" mean in this word?`, body: big(cap(ex).replace(new RegExp(a.r, 'i'), m => `<mark>${m}</mark>`)), why });
    if (t === 1) return opts(cap(a.r), oth.filter(o => o.m !== a.m).map(o => cap(o.r)), { item, key: 'rm' + a.r, prompt: 'Which word part has this meaning?', body: big(cap(a.m)), why });
    return opts(cap(ex), oth.map(o => pick(o.x)).filter(w => !a.x.includes(w) && !w.includes(a.r)).map(cap), { item, key: 'rw' + ex, prompt: `Which word has a part meaning "${a.m}"?`, why });
  }

  /* ===== Writing ===== */
  const VIVID = semi(B.VIVID);
  const SHORT = WORDS.filter(x => x.dict && x.g && x.p !== 'n' && x.m.split(' ').length > (x.p === 'v' ? 2 : 1) && x.m.split(' ').length < 7 && !/^(relating|of or|being|having|to (be|make|cause|give|have) )/.test(x.m));
  function vivid(d) {
    if (R() < .5) { const top = d < 4 ? 1 : d < 7 ? 2 : 3; let a; do a = pick(SHORT); while (a.t > top || hidden.has(a.w)); const w = rivals(a, x => x.t <= top); return opts(cap(a.w), w.map(x => cap(x.w)), { item: a.w, hide: a.w, key: 'vid' + a.w + w.map(x => x.w), prompt: 'Which one word says it better?', body: big(cap(a.m)), why: `"${cap(a.w)}" does the work of "${a.m}".` }); }
    const kind = x => x[2] || (/^very/.test(x[0]) ? 'a' : 'p'), a0 = pick(VIVID), near = x => x[1] === a0[1] || x[0].split(' ').some(w => w.length > 2 && !/^(very|and|the|with|from|for|extremely|completely|intensely|cause)$/.test(w) && a0[0].split(' ').includes(w)), s = [a0, ...some(VIVID.filter(x => kind(x) === kind(a0) && !near(x)), 3)], rev = R() < .35, [a] = s; return opts(cap(a[rev ? 0 : 1]), s.slice(1).map(x => cap(x[rev ? 0 : 1])), { item: a[1], key: 'viv' + rev + s.map(x => x[1]), prompt: rev ? 'What does this vivid word replace?' : 'Which one word says it better?', body: big(cap(a[rev ? 1 : 0])), why: `"${cap(a[1])}" does the work of "${a[0]}".`, long: rev });
  }
  const VERB = L('repaired/repairs/the gate,the clock,the roof|painted/paints/the fence,the mural,the boat|cleaned/cleans/the kitchen,the windows,the oven|delivered/delivers/the package,the letters,the flowers|translated/translates/the poem,the contract,the speech|photographed/photographs/the bridge,the owl,the parade|cooked/cooks/the rice,the dinner,the fish|packed/packs/the boxes,the suitcase,the lunches|locked/locks/the office,the shed,the cabinet|counted/counts/the votes,the tickets,the coins|planted/plants/the tulips,the maple,the beans|designed/designs/the logo,the garden,the poster|tested/tests/the engine,the alarm,the recipe|copied/copies/the file,the drawing,the key|moved/moves/the piano,the desks,the statue|' + B.VERBS2);
  const NEVER = L('Rarely|Never|Seldom|Not once|Only once'), CLAUSE = L('have/we/seen such a storm|had/the team/played so well|has/the river/risen this high|have/critics/agreed so completely|had/the crowd/been so quiet|has/this road/looked so empty|have/the twins/told the truth|' + B.NEVER2);
  function invert(d) {
    if (d > 3 && R() < .4) { const n = pick(NEVER), [a, s, r] = pick(CLAUSE).split('/'); return opts(`${n} ${a} ${s} ${r}.`, [`${n} ${s} ${a} ${r}.`, `${n} ${s} ${r}.`, `${n} ${r.split(' ')[0]} ${s} ${a} ${r.split(' ').slice(1).join(' ')}.`], { item: 'neg' + n + s, key: 'inv' + n + s, prompt: 'Which sentence is in the right order?', why: `When "${n}" comes first, the helping verb moves ahead of the subject.`, long: true }); }
    const [pa, pr, o] = pick(VERB).split('/'), ob = pick(o.split(',')), p = R() < .5 ? pick(NAMES) : 'the ' + pick(CREW), pl = / /.test(p), be = /s$/.test(ob) && !/ss$/.test(ob), A = `${cap(p)} ${pa} ${ob}.`, P = `${cap(ob)} ${be ? 'were' : 'was'} ${pa} by ${p}.`, now = pl ? pr.replace(/ies$/, 'y').replace(/(sh|ss)es$/, '$1').replace(/([^s])s$/, '$1') : pr;
    const toP = R() < .5; return opts(toP ? P : A, toP ? [`${cap(p)} ${pl ? 'were' : 'was'} ${pa} by ${ob}.`, `${cap(ob)} ${be ? 'are' : 'is'} being ${pa} by ${p}.`, `${cap(ob)} will be ${pa} by ${p}.`] : [`${cap(ob)} ${pa} ${p}.`, `${cap(p)} ${now} ${ob}.`, `${cap(p)} will have ${pa} ${ob}.`], { key: 'pas' + toP + p + ob, prompt: 'Which sentence keeps exactly the same meaning?', body: story(toP ? A : P), why: 'The same person does the same thing, at the same time.', long: true });
  }
  const PUNC = [
    p => { const w = pick(L('students|drivers|players|neighbors')), t = pick(L('lounge|meeting|parking lot')); return [[`The ${w}' ${t} is closed.`, `The ${w} ${t} is closed.`, `The ${w}s' ${t} is closed.`, `The ${w.slice(0, -1)}s's ${t} is closed.`], 'A plural ending in s takes only an apostrophe.']; },
    p => { const w = pick(L('children|women|people')), t = pick(L('books|ideas|voices')); return [[`The ${w}'s ${t} mattered most.`, `The ${w}s' ${t} mattered most.`, `The ${w}s ${t} mattered most.`, `The ${w}' ${t} mattered most.`], "A plural that does not end in s takes 's."]; },
    p => { const a = pick(L('The train was late|The rain stopped|The store was closed')), b = pick(L('we waited an hour|everyone went outside|nobody minded')); return [[`${a}; ${b}.`, `${a}, ${b}.`, `${a} ${b}.`, `${a}: and ${b}.`], 'Two full sentences can be joined by a semicolon, but not by a comma alone.']; },
    p => { const [x, y, z] = some(L('rope|tape|water|gloves|a map|a tent'), 3); return [[`Bring three things: ${x}, ${y}, and ${z}.`, `Bring three things; ${x}, ${y}, and ${z}.`, `Bring three things, ${x}, ${y}, and ${z}.`, `Bring: three things ${x}, ${y}, and ${z}.`], 'A colon introduces a list after a full statement.']; },
    p => { const q = pick(L('where the station was|when the shop opened|why the lights were off')); return [[`${p[0]} asked ${q}.`, `${p[0]} asked ${q}?`, `${p[0]} asked, ${q}?`, `${p[0]} asked: "${q}."`], 'A reported question ends with a period.']; },
    p => { const q = pick(L('The door is open|Dinner is ready|The bus is here')); return [[`"${q}," said ${p[0]}.`, `"${q}" said ${p[0]}.`, `"${q}", said ${p[0]}.`, `"${q}." said ${p[0]}.`], 'In American style, the comma goes inside the closing quotation mark.']; },
    p => { const q = pick(L('Are you ready|Is it raining|Did you call')); return [[`"${q}?" asked ${p[0]}.`, `"${q}"? asked ${p[0]}.`, `"${q}," asked ${p[0]}?`, `"${q}?", asked ${p[0]}.`], 'The question mark belongs to the words being quoted, and no comma is added.']; },
    p => { const [a, b] = pick(L('well/known artist|five/year plan|part/time job|high/speed train')).split('/'), [n, m] = b.split(' '); return [[`It was a ${a}-${n} ${m}.`, `It was a ${a} ${n}-${m}.`, `It was a-${a} ${n} ${m}.`, `It was a ${a}-${n}-${m}.`], 'Two words working together before a noun are joined by a hyphen.']; },
    p => { const w = pick(L("can't/cant/ca'nt|don't/dont/do'nt|won't/wont/wo'nt|shouldn't/shouldnt/should'nt")).split('/'); return [w.map(x => `They ${x} leave early.`), 'The apostrophe stands where letters are missing.']; },
    p => { const t = pick(L('museum|bakery|theater')), y = int(18, 19) + '' + int(2, 9) + '0s'; return [[`The ${t} opened in the ${y}.`, `The ${t} opened in the ${y.slice(0, -1)}'s.`, `The ${t} opened in the ${y}'.`], 'Decades are plain plurals and take no apostrophe.']; },
    p => { const a = pick(L('One thing is certain|The answer was simple|The rule is clear')), b = pick(L('we need more time|nobody is to blame|the plan must change')); return [[`${a}: ${b}.`, `${a}, ${b}.`, `${a} ${b}.`, `${a}: ${b.split(' ')[0]}: ${b.split(' ').slice(1).join(' ')}.`], 'A colon can introduce the point that the first sentence promises.']; }];
  // Real sentences, with one mark removed, swapped or moved
  const SPOT = [
    [/\b(\w+)(n't|'re|'ll|'ve)\b/, (m, w, e) => [w + e.replace("'", ''), e === "n't" ? w + "'nt" : w + e.slice(1) + "'", w + (e === "n't" ? "nt'" : ' ' + e.slice(1))], 'The apostrophe stands where letters are missing.'],
    [/\b(a|an|each|every|another|one) ([a-z]+[^s\W])'s (?=[a-z])/i, (m, a, w) => [`${a} ${w}s `, `${a} ${w}s' `, `${a} ${w}s's `], "One owner takes 's, with the apostrophe before the s."],
    [/\b(children|women|men|people)'s\b/i, (m, w) => [w + 's', w + "s'", w + "s's"], "A plural that does not end in s takes 's."],
    [/\bthe (1[5-9]\d0)s\b/, (m, y) => [`the ${y}'s`, `the ${y}s'`, `the ${y}'`], 'Decades are plain plurals and take no apostrophe.']];
  function punctReal() {
    if (R() < .5) { const s = root.Live && root.Live.mark(); if (s) { const k = s.text.search(/[;:]/), c = s.text[k], A = s.text.slice(0, k), Z = s.text.slice(k + 2), z = Z.split(' '), y = A.split(' '); if (z.length > 4 && y.length > 4) return opts(s.text, [`${A} ${Z}`, `${A} ${z.slice(0, 2).join(' ')}${c} ${z.slice(2).join(' ')}`, `${y.slice(0, -2).join(' ')}${c} ${y.slice(-2).join(' ')} ${Z}`], { item: c, key: 'pul' + s.text, prompt: 'Which one is punctuated correctly?', why: (c === ';' ? 'The semicolon belongs exactly between the two linked parts.' : 'The colon belongs right before the detail or list it introduces.') + credit(s), long: true }); } }
    const r = pick(SPOT), s = sentence(x => r[0].test(x) && x.split(' ').length < 22); if (!s) return null; const m = s.text.match(r[0]), f = x => s.text.replace(r[0], () => x); return opts(s.text, r[1](...m).map(f), { item: r[2], key: 'pur' + s.text, prompt: 'Which one is punctuated correctly?', why: r[2] + credit(s), long: true });
  }
  function punct() { if (R() < .65) { const q = punctReal(); if (q) return q; } const c = pick(PUNC)(some(NAMES, 2)); return opts(c[0][0], c[0].slice(1), { item: c[1], key: 'pun' + c[0][0], prompt: 'Which one is punctuated correctly?', why: c[1], long: true }); }
  const REFINE = [
    p => { const [a, b, c] = some(L('swimming/swim|hiking/hike|reading/read|cooking/cook|painting/paint|sailing/sail'), 3).map(x => x.split('/')); return [[`${p[0]} likes ${a[0]}, ${b[0]}, and ${c[0]}.`, `${p[0]} likes ${a[0]}, ${b[0]}, and to ${c[1]}.`, `${p[0]} likes ${a[0]}, to ${b[1]}, and ${c[0]}.`, `${p[0]} likes to ${a[1]}, ${b[0]}, and ${c[0]}.`], 'Items in a list should share the same form.']; },
    p => { const v = pick(L('Walking home/a dog followed|Opening the box/a spider startled|Driving north/the sunset amazed')).split('/'), [n, r] = [v[1].split(' ').slice(0, 2).join(' '), v[1].split(' ')[2]]; return [[`${v[0]}, ${p[0]} was ${r} by ${n}.`, `${v[0]}, ${n} ${r} ${p[0]}.`, `${cap(n)} ${r} ${p[0]}, ${v[0].toLowerCase()}.`], `The opening phrase must describe ${p[0]}, who comes right after the comma.`]; },
    p => { const o = pick(L('about the plan|about the trip|to the reporters')), v = /to/.test(o.slice(0, 2)) ? 'said' : 'knew'; return [[`${p[0]} ${v} nothing ${o}.`, `${p[0]} didn't ${v === 'said' ? 'say' : 'know'} nothing ${o}.`, `${p[0]} never ${v} nothing ${o}.`], 'Two negatives cancel each other out.']; },
    p => { const [a, m] = pick(L('taller/more taller|easier/more easier|quieter/more quieter|warmer/more warmer')).split('/'), t = pick(L('This route|The new office|That chair')); return [[`${t} is ${a} than the old one.`, `${t} is ${m} than the old one.`, `${t} is most ${a} than the old one.`, `${t} is ${a.replace('er', 'est')} than the old one.`], 'Use "-er" or "more", never both.']; },
    p => { const a = pick(L('works/hard|sings/beautifully|drives/carefully')).split('/'); return [[`${p[0]} not only ${a[0]} ${a[1]} but also ${pick(L('helps others|arrives early|stays calm'))}.`, `${p[0]} not only ${a[0]} ${a[1]} but also helping others.`, `Not only ${p[0]} ${a[0]} ${a[1]} but also to help others.`], '"Not only" and "but also" should introduce matching forms.']; },
    p => { const o = pick(L('the report|the budget|the design')); return [[`${p[0]} told ${p[1]}, "${o.replace('the', 'Your')} needs work."`, `${p[0]} told ${p[1]} that their ${o.slice(4)} needed work.`, `${p[0]} told ${p[1]} about how it needed work.`], 'Only the first version makes clear whose work is meant.']; },
    p => { const n = pick([['two', 'eggs'], ['three', 'onions'], ['four', 'lemons']]); return [[`Only add ${n[0]} ${n[1]} if the mixture is dry.`.replace('Only add', 'Add') .replace(' if', ' only if'), `Add ${n[0]} ${n[1]} if only the mixture is dry.`, `Add if the mixture ${n[0]} ${n[1]} is dry only.`], '"Only" should sit next to what it limits.']; },
    p => { const c = pick(L('the coach/the players|the editor/the writers|the guide/the hikers')).split('/'); return [[`${cap(c[0])}, along with ${c[1]}, is ready.`, `${cap(c[0])}, along with ${c[1]}, are ready.`, `${cap(c[0])} along with ${c[1]}, are ready.`], '"Along with" does not make the subject plural.']; },
    p => { const n = pick(L('dog/in the park with a stick|bird/on the roof with binoculars|man/on the hill with a telescope')).split('/'), w = n[1].match(/(with|from) .*/)[0], l = n[1].replace(' ' + w, ''); return [[`${cap(w)}, ${p[0]} watched the ${n[0]} ${l}.`.replace('With a stick, ' + p[0] + ' watched the dog in the park.', `${p[0]} watched the dog carrying a stick in the park.`), `${p[0]} watched the ${n[0]} ${l} ${w}.`], 'Put a phrase next to what it describes, so that it cannot be misread.']; }];
  // Real sentences, padded out or muddled
  const FAT = { because: ['due to the fact that', 'for the reason that', 'on account of the fact that'], although: ['in spite of the fact that', 'despite the fact that', 'regardless of the fact that'], many: ['a large number of different', 'a considerable number of various', 'a great quantity of'], often: ['on many different occasions', 'on a frequent basis', 'a lot of the time'], during: ['during the course of', 'throughout the duration of', 'in the time period of'], before: ['prior to the time of', 'in advance of', 'at a time earlier than'], after: ['subsequent to', 'at a time later than', 'following on after'], about: ['with regard to', 'in relation to the subject of', 'on the topic of'], usually: ['in the majority of cases', 'under normal circumstances', 'more often than not'], quickly: ['in a quick manner', 'in a rapid fashion', 'at a quick rate of speed'], several: ['a number of different', 'more than a couple of', 'some various'], sometimes: ['on certain occasions', 'in some cases or other', 'at various different times'], again: ['one more time again', 'on another repeated occasion', 'once again anew'], soon: ['within a short period of time', 'in the very near future', 'before too much time passes'] };
  delete FAT.about; const ERS = /\b(\w{2,}[^e\W])er than\b/, REAL_ER = /^(old|young|tall|short|long|small|great|strong|weak|high|low|warm|cold|fast|slow|quick|rich|poor|dark|light|cheap|hard|soft|deep|bright|new|loud|few|near|clear|sharp|smooth|sweet|thick|tough|kind|mild|heavi|earli|easi|happi|busi|bigg|hott|bett)$/;
  function refineReal(d) {
    if (R() < .3) { const s = sentence(x => { const m = x.match(ERS); return m && REAL_ER.test(m[1]) && m[1] !== 'bett' && x.split(' ').length < 22; }); if (s) { const w = s.text.match(ERS)[1], b = w.replace(/i$/, 'y').replace(/(g|t)\1$/, '$1'), f = y => s.text.replace(ERS, () => y); return opts(s.text, [f(`more ${w}er than`), f(`${w}est than`), f(`more ${b} then`)], { item: w, key: 'rfe' + s.text, prompt: 'Which version is best written?', why: 'Use "-er" or "more", never both, and compare with "than".' + credit(s), long: true }); } }
    const k = pick(Object.keys(FAT)), re = new RegExp('\\b' + k + '\\b', 'i'), s = sentence(x => { const w = x.split(' '); return w.length < (d < 5 ? 16 : 21) && re.test(x) && !(/^(because|although)$/.test(k) && (!x.includes(',') && new RegExp('^' + k, 'i').test(x) || /^(because|although) of/i.test(x.slice(x.search(re))))) && !new RegExp('(over|finitely|infinitely|so|very|not|how|too|as|just|soon|once|most|least|more|long|shortly|and|or|the|days?|years?|weeks?|months?|immediately|just|named|look|looked|soon) ' + k + '\\b|' + k + ' (as|and|or|of|all|then|being|which)\\b|[a-z]ing ' + k, 'i').test(x) && !(/^(before|after|although)$/.test(k) && /^(I|we|he|she|they|it|you|his|her|the|a|an) /i.test(x.slice(x.search(re) + k.length + 1)) && k !== 'although') && !x.endsWith(k + '.') || (/^(again|quickly|soon)$/.test(k) && re.test(x) && w.length < 18 && !/(over|once|never|soon|very|so|too|as|how|more) (again|quickly|soon)|(again|quickly|soon) (and|as|after)/i.test(x)); }); if (!s) return null;
    const f = y => s.text.replace(re, m => /^[A-Z]/.test(m) ? cap(y) : y); return opts(s.text, FAT[k].map(f), { item: k, key: 'rfw' + s.text, prompt: 'Which version is clear and concise?', why: `"${cap(k)}" says it in one word.` + credit(s), long: true });
  }
  function refine(d) { if (R() < .65) { const q = refineReal(d); if (q) return q; } const c = pick(REFINE)(some(NAMES, 2)); return opts(c[0][0], c[0].slice(1), { item: c[1].replace(/describe \w+/, ''), key: 'ref' + c[0][0], prompt: 'Which version is best written?', why: c[1], long: true }); }
  const REAL = new Set([...L('stationery|stationary|confident|confidant|dependent|dependant|complement|compliment|descendent|descendant|councilor|counselor|ensure|insure|adviser|advisor|pendent|pendant|collectable|collectible|propellent|propellant|preventative|program|programme|gipsy|gypsy|tire|tyre|focussed|benefitted|worshipper|imposter|impostor|principal|principle|precedent|president|elicit|illicit|marital|martial|allusion|illusion|desert|dessert|discreet|discrete|eminent|imminent|prescribe|proscribe|perspective|prospective|personal|personnel|emigrate|immigrate|cannon|canon|ordinance|ordnance|incidence|incidents|resistor|resister|carat|karat|yoghurt|yogurt|whisky|whiskey|grey|gray|enquire|inquire|enquiry|inquiry|despatch|dispatch|artefact|artifact|jewelery|judgement|judgment|acknowledgement|acknowledgment|ageing|aging'), ...Lex.common.split(' '), ...WORDS.map(w => w.w)]);
  function wreck(w) {
    const o = new Set(), add = x => { if (x !== w && !REAL.has(x)) o.add(x); };
    if (/([^aeiou])\1/.test(w)) add(w.replace(/([^aeiou])\1/, '$1'));
    if (/ie/.test(w)) add(w.replace('ie', 'ei')); if (/ei/.test(w)) add(w.replace('ei', 'ie'));
    [['ance', 'ence'], ['ence', 'ance'], ['able', 'ible'], ['ible', 'able'], ['ant', 'ent'], ['ent', 'ant'], ['ary', 'ery'], ['tion', 'sion'], ['ous', 'us'], ['ate', 'ite']].forEach(([a, b]) => { if (w.endsWith(a)) add(w.slice(0, -a.length) + b); });
    const m = [...w.matchAll(/[aeiou]([cdfgmnprt])(?=[aeiou])/g)]; if (m.length) { const k = pick(m), i = k.index + 1; add(w.slice(0, i) + w[i] + w.slice(i)); }
    const v = [...w.matchAll(/(?<=[^aeiou])[aei](?=[^aeiouwy])/g)].slice(1); if (v.length) { const k = pick(v); add(w.slice(0, k.index) + pick('aei'.replace(k[0], '').split('')) + w.slice(k.index + 1)); }
    if (/ph/.test(w)) add(w.replace('ph', 'f')); if (/y(?=[^aeiou])/.test(w)) add(w.replace(/y(?=[^aeiou])/, 'i'));
    return shuf([...o]);
  }
  const SPELL = lines(B.SPELL);
  function spell(d) {
    const hand = R() < .4; let w, bad, m = '';
    if (hand && !(G.hol && R() < .5)) { const x = pick(SPELL); w = x[0]; bad = x[1].split(','); } else do { const x = pick(G.hol && R() < .5 ? G.hol.spell : WORDS); w = x.w; m = x.m; bad = x.t <= (d < 4 ? 1 : d < 7 ? 2 : 3) && w.length > 6 && !hidden.has(w) && !/ll|is(e|ing|ation)$|our/.test(w) ? wreck(w) : []; } while (bad.length < 3);
    const why = `The right spelling is "${w}".`;
    if (R() < .3) { const ok = some(WORDS.filter(x => x.w.length > 6 && x.t < 3), 3).map(x => cap(x.w)); return opts(cap(bad[0]), ok, { item: w, key: 'spw' + bad[0] + ok, prompt: 'Which word is misspelled?', why }); }
    return opts(cap(w), bad.map(cap), { item: w, key: 'sp' + w + bad, prompt: 'Which spelling is right?', body: m ? story(cap(m) + '.') : '', why });
  }
  const ADJ = [L('lovely|ugly|splendid|awful|charming'), L('tiny|huge|tall|short|enormous'), L('old|new|ancient|modern'), L('round|square|narrow|flat'), L('red|green|yellow|purple|white'), L('French|Mexican|Italian|Japanese|Swedish'), L('wooden|metal|silk|leather|glass')], AKIND = L('opinion|size|age|shape|color|origin|material');
  function syntax(d) {
    if (R() < .35) { const k = shuf([0, 1, pick([2, 3]), 4, 5, 6]).slice(0, d < 4 ? 3 : d < 7 ? 4 : 5).sort(), a = k.map(i => pick(ADJ[i])), n = pick(L('box|chair|table|bowl|lamp|mask')); return orderq(a, { key: 'adj' + a + n, prompt: `Put these words in their natural order before "${n}".`, why: `English orders them: ${k.map(i => AKIND[i]).join(', ')}. So: ${a.join(' ')} ${n}.` }); }
    const GL = /^(the|a|an|of|his|her|its|their|from|with|at|by|in|to|for)$/, at = x => { const t = x.split(' '); return t.map((_, i) => i).filter(i => i && i < t.length - 1 && GL.test(t[i]) && /^[a-z]+$/.test(t[i + 1]) && !GL.test(t[i + 1]) && !/^(this|that|which|whom|and|all|both|be|only|not|also|just|so|then|now|up|out|or|no|any|some|every|each|one|more|most|do|go|see|get|it|him|them|us|me|you)$/.test(t[i + 1])); };
    const s = sentence(x => { const n = x.split(' ').length; return n <= (d < 5 ? 12 : 18) && at(x).length > 2; }); if (!s) return invert(d);
    const t = s.text.split(' '), sw = i => { const c = t.slice(); [c[i], c[i + 1]] = [c[i + 1], c[i]]; return c.join(' '); }; return opts(s.text, some(at(s.text), 3).map(sw), { key: 'syn' + s.text, prompt: 'Which sentence has its words in order?', why: `The original reads: ${s.text}` + credit(s), long: true });
  }

  /* ===== Speaking ===== */
  const FORMAL = semi(B.FORMAL);
  // Families of near-synonyms, never offered against each other
  const NEARF = ['stop|end|call off|leave|cease|put off|give up|hold (up|back)|lay off|cut out|get rid|take (out|away)|cross out|wipe|say no|turn down|kick out|throw', 'start|set up|set off|begin|kick off', 'go (up|on)|get bigger|make better|get better|speed|step up|grow|raise', 'go down|get smaller|cut down|make worse|shorten', 'ask|beg|look into|look for|want|need|check|look at|see|find|figure|work out|guess', 'say|tell|talk|answer|point out|show|bring out|let on|bring up|fess|own up', 'big|huge|a lot|lots|whole|enough|tons', 'bad|wrong|awful|mistake|ugly|dirty|messy|mess|worn|trouble|snag|problem|tricky|hard', 'good|great|nice|lucky|likely|smart|friendly', 'mad|angry|crazy|weird|scary|jealous|stubborn|stuck|cocky|brag|nosy|lazy|sneaky|secret|goof', 'give|hand|pass|send|pay|gift|help|back up|let', 'get|buy|own|take|keep|pick|choose|save', 'house|live|move|job|boss|work|hire|fire', 'boy|kid|kids|guy|buddy|friend|crowd|people|folks|thief', 'about|mostly|kind of|sort of|really|maybe|also|but|so|anyway|at first|in the end|before|lately|right away', 'tired|sick|hungry|sad|old|die|pass away|poor|worn', 'break|tear|knock|fall|blow|split|beat|fight|hurt|fix|scare|crack', 'look after|put up with|look up to|look down|make fun|laugh|praise|chew|tell off|blame|warn', 'talk|idea|plan|gut|story|view|goal|rule|lie|fake|proof', 'go away|leave|get away|show up|turn up|come about|happen|meet|run into|drop by|join|happening', 'quiet|calm|cheer|clear|easy|make easier|make sure'].map(x => new RegExp('\\b(' + x + ')\\b'));
  function formal(d) {
    const f0 = pick(FORMAL), like = x => NEARF.some(r => r.test(x[0]) && r.test(f0[0])) || x[0].split(' ').some(w => w.length > 3 && f0[0].split(' ').includes(w)), sort = x => (byWord[x[1]] || { p: 'x' }).p, rest = FORMAL.filter(x => x !== f0 && !like(x)), same = rest.filter(x => sort(x) === sort(f0)), s = [f0, ...some(same.length > 5 ? same : rest, 3)], up = R() < .65, [a] = s, i = up ? 1 : 0; return opts(cap(a[i]), s.slice(1).map(x => cap(x[i])), { item: a[1], key: 'frm' + up + s.map(x => x[1]), prompt: up ? 'How would you say this in a formal speech?' : 'How would you say this to a friend?', body: big(cap(a[1 - i])), why: `"${cap(a[0])}" is casual; "${a[1]}" is formal.` });
  }
  const SAY = lines(B.SAY);
  // Turn dictionary sounds into plain respellings, such as duh-BREE
  const VOW = { AA: ['ah', 'ah'], AE: ['a', 'a'], AH: ['uh', 'u'], AO: ['aw', 'aw'], AW: ['ow', 'ow'], AY: ['y', 'y'], EH: ['eh', 'e'], ER: ['ur', 'ur'], EY: ['ay', 'ay'], IH: ['ih', 'i'], IY: ['ee', 'ee'], OW: ['oh', 'oh'], OY: ['oy', 'oy'], UH: ['oo', 'oo'], UW: ['oo', 'oo'] }, CON = { HH: 'h', JH: 'j', DH: 'th', TH: 'th', ZH: 'zh', SH: 'sh', CH: 'ch', NG: 'ng' }, isV = p => /\d$/.test(p), base = p => p.replace(/\d/, '');
  const ONSET = new Set('B L|B R|D R|F L|F R|G L|G R|K L|K R|K W|P L|P R|S K|S L|S M|S N|S P|S T|S W|T R|T W|TH R|SH R|HH W|K Y|B Y|F Y|M Y|P Y|HH Y|V Y|S K R|S P R|S T R|S P L|S K W'.split('|'));
  function respell(ph, at) {
    const v = ph.map((p, i) => isV(p) ? i : -1).filter(i => i >= 0); let from = 0; const out = [];
    v.forEach((i, n) => { let end = ph.length; if (n < v.length - 1) { const c = ph.slice(i + 1, v[n + 1]); let k = 0; while (k < c.length && !(c.length - k === 1 && c[k] !== 'NG' || ONSET.has(c.slice(k).join(' ')))) k++; if (k < c.length && !k && c.length === 1 && /[12]/.test(ph[i]) && /^(AE|EH|IH|AH)/.test(ph[i]) || (c.length > 1 && !k && c[0] === 'S')) k = 1; end = i + 1 + k; }
      const syl = ph.slice(from, end), shut = i < end - 1; from = end; let s = syl.map((p, q) => isV(p) ? (base(p) === 'AY' && syl.length === 1 ? 'eye' : VOW[base(p)][shut ? 1 : 0]) : CON[p] || p.toLowerCase()).join(''); s = s.replace(/^([^aeiou]*[aeiu])s$/, '$1ss').replace(/y([^aeiouy]+)$/, (m, c) => base(ph[i]) === 'AY' ? 'ye' + c : m); out.push(n === at ? s.toUpperCase() : s); });
    return out.join('-');
  }
  const VARY = new Set('data status either neither route often pecan caramel aunt tomato potato vase address adult advertisement aluminum envelope garage harass mature niche pajamas program research schedule zebra leisure privacy laboratory controversy vitamin economics economic amen almond apricot applicable arctic banal basil bouquet buoy cement coupon coyote crayon creek decade detail diverse divorce drama dynasty evolution exquisite falcon finance forehead genuine handkerchief herb homage hospitable insurance interest jaguar lever library lilac mayonnaise medieval mobile missile mischievous nausea nuclear oregano patent patina pianist plantain process produce progress quarter realtor resource ration roof salmon sauna strength syrup theater transient tyranny valet vehicle water yogurt zoology hover error record permit object project content present contract conduct conflict contest convert desert digest export extract impact import increase decrease insult invite perfect protest rebel refund reject subject survey suspect transfer transport upset close minute excuse house abuse resume invalid attribute combat compact compound discount escort frequent incense refuse buffet polish perfume entrance console essay retail torment segment address ally rewind replay adept comparable irreparable formidable despicable inquiry pejorative acumen cadre chimera dour err flaccid forte grimace kiln longevity machination patronize poignant precedent ribald schism sherbet succinct tarpaulin transparent vagary vehement viscount wary coax quasi gala agile docile fertile fragile futile hostile juvenile versatile volatile sterile virile reptile textile'.split(' '));
  const LEAP = { AA: 'EY OW', AE: 'EY AA', AH: 'UW OW', AO: 'AW EH', AW: 'OW UW', AY: 'IY EH', EH: 'AY OW', ER: 'AA AO', EY: 'AY IY', IH: 'AY OW', IY: 'AY EY', OW: 'AW IH', OY: 'AY OW', UH: 'AH EY', UW: 'AH AW' };
  function sayMade(w, pron) {
    const ph = pron.split(' '), v = ph.map((p, i) => isV(p) ? i : -1).filter(i => i >= 0), at = v.findIndex(i => /1$/.test(ph[i])), n = v.length; if (at < 0 || n > 5) return null;
    const right = respell(ph, at), bad = new Set(), swap = (i, p) => { const c = ph.slice(); c[i] = p + (isV(ph[i]) ? ph[i].slice(-1) : ''); return c; }, add = (c, k) => { const x = respell(c, k === undefined ? at : k); if (x.toLowerCase() !== right.toLowerCase() || n > 2 && x !== right) bad.add(x); };
    const HARD = [[/ch/, 'K', 'CH'], [/ch/, 'SH', 'CH'], [/ch/, 'CH', 'K'], [/ph/, 'F', 'P'], [/g/, 'JH', 'G'], [/g[ei]/, 'G', 'JH'], [/c/, 'S', 'K'], [/c[aou]/, 'K', 'S'], [/s/, 'ZH', 'S'], [/g/, 'ZH', 'G'], [/t/, 'SH', 'T'], [/que/, 'K', 'K W']], first = [];
    for (const [re, a, b] of HARD) if (re.test(w)) { const i = ph.indexOf(a); if (i >= 0 && !(b === 'K W' && ph[i + 1] === 'W')) { const c = ph.slice(); c.splice(i, 1, ...b.split(' ')); first.push(c); } }
    for (const [re, p, q] of [[/^kn/, 'K', 0], [/^gn/, 'G', 0], [/^ps/, 'P', 0], [/^wr/, 'W', 0], [/mb$/, 'B', 1], [/mn$/, 'N', 1], [/^h/, 'HH', 0]]) if (re.test(w) && ph[q ? ph.length - 1 : 0] !== p) first.push(q ? [...ph, p] : [p, ...ph]);
    first.slice(0, 2).forEach(c => add(c, c.filter((p, i) => isV(p) && i < c.findIndex(y => /1$/.test(y))).length));
    if (n > 2) shuf([...Array(n).keys()].filter(k => k !== at)).slice(0, 1).forEach(k => { const c = ph.slice(); if (/^AH/.test(c[v[k]])) c[v[k]] = 'OW1'; add(c, k); });
    for (const p of shuf(LEAP[base(ph[v[at]])].split(' '))) add(swap(v[at], p)); for (const k of shuf([...Array(n).keys()])) if (k !== at && bad.size < 5) add(swap(v[k], LEAP[base(ph[v[k]])].split(' ')[0]));
    return bad.size > 2 ? { w, right, bad: [...bad].slice(0, 3) } : null;
  }
  const SAYX = B.SAYX.split('|').map(x => [x.slice(0, x.indexOf(' ')), x.slice(x.indexOf(' ') + 1)]).filter(x => !VARY.has(x[0]));
  // Words that are easy to say from their spelling make dull questions
  const ODDLY = /ph|gh|ch|qu|gu|eau|ps|kn|gn|mb|mn|wr|ie|ei|eu|ae|sc|rh|xi|ti[ao]|ci[ao]|ough|et$|ous$|y.*[^y]$|.{9}/;
  function say(d) {
    if (R() < .75) { const x = R() < .7 && root.Live && root.Live.deal('say') || pick(SAYX), q = !VARY.has(x[0]) && !/ate[sd]?$/.test(x[0]) && ODDLY.test(x[0]) && (d > 3 || TIER(x[0]) < 3) && sayMade(...x); if (q) return opts(q.right, q.bad, { item: q.w, key: 'saym' + q.w, prompt: 'How is this word usually said in American English?', body: big(q.w), why: `"${cap(q.w)}" is said ${q.right}.` + (byWord[q.w] ? ` It means: ${byWord[q.w].m}.` : '') }); }
    const [w, r, bad] = pick(SAY); if (R() < .3) { const o = some(SAY.filter(x => x[0] !== w), 3); return opts(cap(w), o.map(x => cap(x[0])), { item: w, key: 'sayr' + w + o.map(x => x[0]), prompt: 'Which word is said this way?', body: big(r), why: `"${cap(w)}" is said ${r}.` }); } return opts(r, bad.split(','), { item: w, key: 'say' + w, prompt: 'How is this word usually said in American English?', body: big(w), why: `"${cap(w)}" is said ${r}.` }); }
  function recall(d) {
    const top = d < 4 ? 1 : d < 7 ? 2 : 3; let a; do a = pick(WORDS); while (a.t > top || a.t < top - 1 || a.w.length < 4 || a.w.length > 10 || hidden.has(a.w));
    const show = d < 6 ? 2 : 1, same = WORDS.filter(x => x.p === a.p && x.w.length === a.w.length && x.w.slice(0, show) === a.w.slice(0, show) && (x.m === a.m || (x.g && a.g && x.g.some(g => a.g.includes(g))))).map(x => x.w);
    return { kind: 'type', item: a.w, hide: a.w, key: 'rec' + a.w, prompt: 'Which word is it?', body: big(cap(a.m)) + `<small class="kind">${KIND[a.p]}, ${a.w.length} letters</small>`, start: a.w.slice(0, show), len: a.w.length, accept: [...new Set([a.w, ...same])], why: `The word is "${a.w}".` };
  }
  function synon(d) {
    const top = d < 4 ? 2 : 3; let s; do s = shuf(pick(SYN)); while (byWord[s[0]].t > top || byWord[s[1]].t > top || hidden.has(s[0]) || (d > 6 && byWord[s[0]].t < 2));
    const a = byWord[s[0]], b = byWord[s[1]], w = rivals(b, x => x.t <= top && !s.includes(x.w) && !clash(x, a)); return opts(cap(b.w), w.map(x => cap(x.w)), { item: a.w, also: b.w, hide: a.w, key: 'syo' + a.w + b.w, prompt: 'Which word means nearly the same?', body: big(cap(a.w)) + `<small class="kind">${KIND[a.p]}</small>`, why: `Both can mean: ${b.m}.` });
  }
  const TRANS = lines(B.TRANS), JOIN = { but: ['However', 'Even so', 'Nevertheless'], so: ['As a result', 'Therefore', 'Consequently'], eg: ['For example', 'For instance'], and: ['In addition', 'Furthermore', 'What is more'], then: ['Next', 'After that', 'Afterward'], instead: ['Instead'] };
  const MIXED = { but: ['so', 'eg', 'instead'], so: ['but', 'eg', 'instead'], eg: ['but', 'so', 'then', 'instead'], and: ['but', 'eg', 'instead'], then: ['but', 'eg', 'instead'], instead: ['eg', 'so', 'then'] };
  function trans(d) {
    const t = root.Live && R() < .4 && root.Live.deal('trans'); if (t) { const j = pick(JOIN[t.r]), w = { but: ['eg', 'so'], so: ['eg', 'instead', 'but'], eg: ['but', 'so', 'instead'], and: ['but', 'instead'], then: ['eg', 'instead'], instead: ['eg', 'so'] }[t.r].map(k => pick(JOIN[k])); // real prose is looser, so only clear misfits are offered
      return opts(j, w, { item: t.a, key: 'trl' + t.a, prompt: 'Which link fits best?', body: story(`${t.a}. <i class="gap"></i>, ${t.b}.`), why: { but: 'The second part goes against what came before.', so: 'The second part is a result of the first.', eg: 'The second part gives an example.', and: 'The second part adds a further point.', then: 'The second part comes next in time.', instead: 'The second part replaces the first.' }[t.r] + credit(t) }); }
    const [a, b, r] = pick(TRANS), p = pick(NAMES), j = pick(JOIN[r]), w = shuf(MIXED[r]).slice(0, 3).map(k => pick(JOIN[k])), f = x => x.replace(/\{P\}/g, p); return opts(j, w, { item: a, key: 'trn' + a + j + w, prompt: 'Which link fits best?', body: story(`${f(a)}. <i class="gap"></i>, ${f(b)}.`), why: { but: 'The second part goes against what you would expect.', so: 'The second part is a result of the first.', eg: 'The second part gives an example.', and: 'The second part adds a similar point.', then: 'The second part comes next in time.', instead: 'The second part replaces the first.' }[r] });
  }
  const FAIR = c => { const s = byWord[c.y]; return !!s && s.p === c.p && (s.m === c.m || s.g && byWord[c.w] && byWord[c.w].g && s.g.some(g => byWord[c.w].g.includes(g)) && byWord[c.w].m === c.m); };
  // A sentence is usable when the word has its main meaning there, and a synonym shares that main meaning
  const PAIRED = new Set(B.STANDIN.split(' '));
  const SWAPS = CTX.flatMap(c => { if (!byWord[c.w] || /^(ghostly|cryptic|disruptive|foremost|wobbly|mysterious)$/.test(c.w) || c.y && c.s.includes(c.y)) return []; if (c.y && FAIR(c)) return [c]; const a = byWord[c.w]; if (a.m === c.m && PAIRED.has(c.w + '>' + c.y)) return [c]; const set = a.m === c.m && SYN.find(x => x.includes(c.w)), y = set && set.find(x => x !== c.w && byWord[x].p === c.p); return y ? [{ ...c, y }] : []; });
  // Any real sentence with a word whose synonyms are known; adjectives and plain verbs only, so the forms still fit
  const ODDFIT = new Set('quicksilver goosey airsick carsick seasick neanderthal sebaceous stringy wiry spooky skittish gonzo nubile marriageable copasetic copacetic draughty podgy whiney meagre wroth brickle verboten flossy drawn integral ghostly cryptic disruptive foremost natty'.split(' '));
  const TRADE = {}; for (const raw of SYN) { const set = raw.filter(w => !ODDFIT.has(w)); for (const w of set) { const a = byWord[w], y = set.filter(x => x !== w && byWord[x].p === a.p && byWord[x].m === a.m); if (a.p === 'a' && a.t > 1 && y.length) TRADE[w] = y; } }
  const tradeAt = (t, d) => t.findIndex((x, i) => { const w = x.replace(/[,.]$/, ''); return i && Object.hasOwn(TRADE, w) && (d > 3 || byWord[w].t < 3) && !hidden.has(w) && !/^(more|most|as|so|too|less|of|for|in|to)$/.test(t[i + 1] || '') && !/-/.test(w); });
  function tradeReal(d) {
    const s = sentence(x => { const t = x.split(' '); return t.length < 23 && tradeAt(t, d) > 0; }); if (!s) return null; const t = s.text.split(' '), i = tradeAt(t, d), w = t[i].replace(/[,.]$/, ''), a = byWord[w], y = pick(TRADE[w]), o = rivals(a, x => !TRADE[w].includes(x.w) && !clash(x, byWord[y]));
    return opts(cap(y), o.map(x => cap(x.w)), { item: w, hide: w, key: 'swr' + s.text, prompt: 'Which word is closest to the marked one?', body: story(t.map((x, k) => k === i ? `<mark>${w}</mark>` + x.slice(w.length) : x).join(' ')), why: `"${cap(w)}" and "${y}" can both mean: ${a.m}.` + credit(s) });
  }
  function swap(d) {
    if (R() < .45) { const q = tradeReal(d); if (q) return q; }
    const c = pick(d < 4 ? SWAPS.filter(x => byWord[x.w].t < 3) : SWAPS), a = byWord[c.w] || { w: c.w, p: c.p, g: [], m: c.m }, w = rivals({ ...a, p: c.p, m: c.m, dict: true, g: a.g || [] }, x => x.w !== c.y && !(byWord[c.y] && clash(x, byWord[c.y])));
    return opts(cap(c.y), w.map(x => cap(x.w)), { item: c.w, hide: c.w, key: 'swp' + c.s + c.w, prompt: 'Which word could replace the marked one?', body: shown(c), why: `Here "${c.w}" means "${c.m}", and so can "${c.y}".` });
  }

  /* ===== Memory ===== */
  function seq(d) {
    const n = Math.min(8, 3 + Math.floor(d / 2)), t = int(0, 2); let a = t === 0 ? some(some(CATS, 3).flatMap(c => c.m), n).map(cap) : t === 1 ? Array.from({ length: n }, () => int(10, 99)).map(String) : some(L('Circle|Star|Square|Heart|Moon|Cross|Arrow|Wave|Leaf'), n); a = [...new Set(a)]; if (a.length < 3) return seq(d);
    const back = d > 4 && R() < .4; return orderq(back ? a.slice().reverse() : a, { key: 'seq' + a + back, prompt: back ? 'Tap them in reverse order.' : 'Tap them in the order you saw.', study: { flash: a, big: true, secs: a.length * (1.25 - d * .05), label: 'Watch the order' }, why: `The order was: ${a.join(', ')}.` });
  }
  function synth(d) {
    const n = d < 4 ? 2 : d < 7 ? 3 : 4, p = some(NAMES, n), it = pick(L('coins|books|points|shells|tickets')), v = [int(2, 12)], say = [`${p[0]} has ${v[0]} ${it}.`];
    for (let i = 1; i < n; i++) { const k = int(1, 6), t = int(0, 2), b = v[i - 1]; if (t === 0) { v.push(b + k); say.push(`${p[i]} has ${k} more than ${p[i - 1]}.`); } else if (t === 1 && b > k) { v.push(b - k); say.push(`${p[i]} has ${k} fewer than ${p[i - 1]}.`); } else { v.push(b * 2); say.push(`${p[i]} has twice as many as ${p[i - 1]}.`); } }
    const sum = R() < .5, x = sum ? v.reduce((a, b) => a + b, 0) : v[n - 1]; return numq(x, [x + 1, x - 1, x + 2, x - 2, x + 5], String, { key: 'syh' + say, prompt: sum ? `How many ${it} do they have in total?` : `How many ${it} does ${p[n - 1]} have?`, study: { html: story(shuf(say).join('<br>')), secs: n * (4.2 - d * .15) + 1, label: 'Put these facts together' }, why: p.map((q, i) => `${q}: ${v[i]}`).join(', ') + (sum ? `. Total: ${x}.` : '.') });
  }

  /* ===== Upgrades to earlier games ===== */
  const SCALES = lines(B.SCALES), old = Object.fromEntries(['shade', 'trim', 'order', 'list', 'tip', 'tiles', 'plain'].map(k => [k, G.GAMES[k][5]]));
  const TONEY = SCALES.slice(0, 29);
  function shade(d) {
    if (R() < .4) { const s = pick(R() < .6 ? TONEY : SCALES), kind = TONEY.includes(s); return orderq(s.slice(0, 3).map(cap), { item: s[0] + s[2], key: 'scl' + s[0] + s[1], prompt: kind ? 'Tap these from kindest to harshest.' : 'Tap these from mildest to strongest.', why: `${cap(s[0])}, then ${s[1]}, then ${s[2]}, when ${s[3]}.` }); }
    return old.shade(d);
  }
  const PADS = Object.fromEntries(B.PADS.split('|').map(x => { const m = x.match(/^(.*?)([<>])(.*)$/); return [m[1], { before: m[2] === '<', x: m[3] }]; }));
  const padOk = (w, n) => !/^(about|approximately|nearly)$/.test(w) || /^(\d|two|three|four|five|six|seven|eight|nine|ten|half|all|every|a$|an$)/.test(n) && !(w === 'about' && /^an?$/.test(n));
  const TWIN = /^(large|small|many|numerous|often|frequently|whole|entire|primarily|mainly|now|currently|only|approximately|about|nearly|noon|sunrise|but|because|also|finally|popular|famous|occurred|annual|later|several|various|similar)$/;
  function trim(d) {
    if (R() < .7) { const ok = x => !/(anything|nothing|all|none|cannot|help|everything) but /.test(x) && x.split(' ').some((w, i, t) => i && PADS[w] && t[i + 1] && padOk(w, t[i + 1])), s = sentence(ok); if (s) { const t = s.text.split(' '), i = pick(t.map((w, i) => i).filter(i => i && PADS[t[i]] && t[i + 1] && padOk(t[i], t[i + 1]))), p = PADS[t[i]], at = p.before ? i : i + 1, tk = [...t.slice(0, at), p.x, ...t.slice(at)]; if (!t.includes(p.x) && !(p.before && /^an?$/.test(t[i - 1]) && /^[aeiou]/.test(p.x) !== /^[aeiou]/.test(t[i]))) return { kind: 'tap', key: 'pad' + tk.join(' '), prompt: 'One word adds nothing. Tap it.', tokens: tk, ans: at, alt: TWIN.test(t[i]) ? [p.before ? i + 1 : i] : [], why: `"${p.x}" repeats what "${t[i]}" already says.` + credit(s) }; } }
    return old.trim(d);
  }
  function order(d) {
    if (R() < .5) return old.order(d);
    const n = d < 4 ? 4 : 5, p = some(NAMES, n), seat = R() < .5, slot = seat ? Array.from({ length: n }, (_, i) => `seat ${i + 1}`) : DAYS.slice(0, n), w = seat ? 'sits' : 'presents', at = seat ? 'in' : 'on', c = [];
    // Clues are added until only one arrangement is left
    const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(r => [x, ...r])); let left = perms(p); const right = p.join();
    for (let g = 0; left.length > 1 && g < 60; g++) { const [i, j] = some([...Array(n).keys()], 2), a = p[i], b = p[j], pool = [[`${a} ${w} right ${i < j ? 'before' : 'after'} ${b}.`, o => o.indexOf(a) - o.indexOf(b) === (i < j ? -1 : 1), Math.abs(i - j) === 1], [`${a} ${w} ${i < j ? 'earlier' : 'later'} than ${b}.`.replace('sits earlier', 'has a lower seat number').replace('sits later', 'has a higher seat number'), o => (o.indexOf(a) < o.indexOf(b)) === (i < j), true], [`${a} is not ${at} ${slot[j]}.`, o => o.indexOf(a) !== j, true], [`${a} ${w} ${at} ${slot[i]}.`, o => o.indexOf(a) === i, d < 5 && R() < .5]].filter(x => x[2]), k = pick(pool), l2 = left.filter(k[1]); if (l2.length < left.length) { left = l2; c.push(k[0].replace('sits right before', 'has the seat just before').replace('sits right after', 'has the seat just after')); } }
    if (left.length !== 1 || left[0].join() !== right || c.length > 6) return order(d); const i = int(0, n - 1); return opts(p[i], shuf(p.filter(x => x !== p[i])), { key: 'plan' + c + i, prompt: seat ? `Who is in ${slot[i]}?` : `Who presents on ${slot[i]}?`, body: story(shuf(c).join(' ')) + `<small class="kind">${n} people, ${seat ? `seats 1 to ${n}` : `Monday to ${slot[n - 1]}`}, one each</small>`, why: slot.map((s, k) => `${cap(s)}: ${p[k]}`).join(', ') + '.' });
  }
  function list(d) {
    if (R() < .45) return old.list(d);
    const n = Math.min(9, 4 + Math.floor(d * .5)), c = pick(CATS.filter(c => c.m.length > 6)), mixed = [...new Set([...some(c.m, 4), ...some(some(CATS, 4).flatMap(x => x.m), n)])].slice(0, n + 1), nu = mixed.pop(), a = shuf(mixed), out = pick(a), b = shuf(a.map(x => x === out ? nu : x)), html = x => '<ul class="list">' + x.map(y => `<li>${cap(y)}</li>`).join('') + '</ul>', newOne = R() < .5;
    const st = { html: html(a), secs: Math.round(a.length * (1.7 - d * .06)) + 1, label: 'Remember this list' }, why = `${cap(out)} was swapped for ${nu}.`;
    return newOne ? opts(cap(nu), shuf(b.filter(x => x !== nu)).map(cap), { key: 'chg' + a + nu, prompt: 'One item changed. Which is new?', study: st, why }) : opts(cap(out), some((c.m.includes(out) && c.m.filter(x => !a.includes(x) && x !== nu).length > 2 ? c.m : CATS.filter(x => inCats(out).includes(x.n)).flatMap(x => x.m)).filter(x => !a.includes(x) && x !== nu), 3).map(cap), { key: 'gone' + a + nu, prompt: 'One item is missing. What was it?', body: html(b.filter(x => x !== nu)), study: st, why: `${cap(out)} is missing.` });
  }
  function tip(d) {
    if (d > 2 && R() < .4) { const n = int(2, 6), per = int(8, 40), p = pick([10, 15, 20, 25]), bill = per * n, v = per * (100 + p) / 100; return numq(v, [per, v + 2, v - 1.5, per * (100 + p + 10) / 100, bill * p / 100], usd, { key: 'spl' + n + bill + p, prompt: 'What does each person pay?', body: story(`${n} friends split a $${bill} bill evenly and add a ${p}% tip.`), why: `The total is ${usd(bill * (100 + p) / 100)}, and a ${n}-way split is ${usd(v)}.` }); }
    let q; do q = old.tip(d); while (/% off/.test(q.prompt)); return q;
  }
  function attend(d) {
    if (R() < .5) return old.tiles(d);
    const n = 4 + Math.floor(d * 1.2), sh = L('●|■|▲|★|◆'), k = some(sh, 3), a = Array.from({ length: n + 4 }, () => pick(k)), t = pick(k), v = a.filter(x => x === t).length; if (!v) return attend(d);
    return numq(v, [v + 1, v - 1, v + 2, v + 3], String, { key: 'att' + a.join(''), prompt: `How many ${t} did you see?`, study: { flash: a, big: true, secs: a.length * (.85 - d * .035), label: `Count each shape: ${k.join(' ')}` }, why: k.map(x => `${x} appeared ${a.filter(y => y === x).length} times`).join('; ') + '.' });
  }

  const SAYS = { because: L('due to the fact that|given the fact that|in light of the fact that|for the reason that|owing to the fact that|on the grounds that'), although: L('in spite of the fact that|despite the fact that|notwithstanding the fact that'), if: L('in the event that|on condition that'), before: L('prior to the time that|in advance of the time when'), after: L('subsequent to the time that|following the time when') };
  const ENDS = { because: L('the road was icy/{P} drove slowly|the shop was full/we waited outside|the printer broke/the letters went out late|the lights failed/the show ended early|{P} speaks French/we asked them to translate'), although: L('the road was icy/{P} drove fast|the shop was full/we were served at once|the tickets were expensive/every seat was sold|the map was wrong/{P} found the cabin'), if: L('the alarm sounds/leave by the side door|the parcel is late/call {P}|it rains/the match will move indoors|the door sticks/push it from the bottom'), before: L('{P} left the house/the phone rang twice|the guests arrived/we set the table|the bank closed/{P} paid the bill'), after: L('the guests left/we washed the dishes|the rain stopped/{P} opened the windows|the vote ended/the results were posted') };
  function plain(d) {
    if (R() < .55) return old.plain(d); const j = pick(Object.keys(SAYS)), long = some(SAYS[j], 2), [a, b] = pick(ENDS[j]).replace(/\{P\}/g, pick(NAMES)).split('/'), f = x => `${cap(x)} ${a}, ${b}.`, not = { because: ['although', 'before'], although: ['because', 'if'], if: ['although', 'after'], before: ['after', 'because'], after: ['before', 'although'] }[j];
    return opts(f(j), [f(long[1]), ...not.map(f)], { item: long[0], key: 'pls' + long + a + b, prompt: 'Which rewrite is clearest and keeps the meaning?', body: story(f(long[0])), why: `"${cap(long[0])}" just means "${j}".`, long: true });
  }

  // id: name, skill, seconds, questions, how to play, generator, topic, picture text
  const g = G.GAMES, set = (id, f, topic) => { if (f) g[id][5] = f; g[id][6] = topic; };
  set('fact', null, 'Comprehension'); set('order', order, 'Logic'); set('shade', shade, 'Connotation'); set('trim', trim, 'Brevity'); set('proof', null, 'Detail'); set('comma', null, 'Commas'); set('exact', null, 'Precision'); set('plain', plain, 'Clarity'); set('mixup', null, 'Diction'); set('list', list, 'Retention'); set('faces', null, 'Name recall'); set('tiles', attend, 'Attention'); set('tip', tip, 'Tipping'); set('buy', null, 'Purchasing'); set('ball', null, 'Estimation');
  g.tip[0] = 'Table for Six'; g.tip[4] = 'Work out tips, totals and shares of the bill.'; g.order[2] = 45; g.order[4] = 'Work out rankings, seats and schedules from a few clues.'; g.shade[4] = 'Sort words by tone, from kind to harsh.'; g.tiles[4] = 'Watch tiles and shapes closely, then prove it.'; g.trim[4] = 'Find the word that adds nothing.'; g.list[4] = 'Hold a list in your head and notice what changed.';
  Object.assign(g, {
    odd: ['Odd One Out', 'reading', 9, 12, 'Spot what links a group, fast.', odd, 'Agility', '≠'],
    assoc: ['Common Thread', 'reading', 20, 8, 'Find the word that ties the others together.', assoc, 'Association', '∞'],
    context: ['In Context', 'reading', 20, 8, 'Work out what a word means from its sentence.', context, 'Context', '“ ”'],
    extract: ['Fine Print', 'reading', 18, 8, 'Pull one fact from a crowded table or notice.', extract, 'Extraction', '☰'],
    flash: ['Fast Lane', 'reading', 14, 5, 'Read words as they flash by, then answer.', flash, 'Processing', '»'],
    visual: ['Turn by Turn', 'reading', 28, 7, 'Follow directions in your mind.', visual, 'Visualization', '↱'],
    parts: ['Root Cause', 'reading', 14, 9, 'Decode words from their prefixes and roots.', parts, 'Word parts', 'bio'],
    vivid: ['One Strong Word', 'writing', 12, 9, 'Trade a dull phrase for a vivid word.', vivid, 'Expression', '!'],
    invert: ['Flip Side', 'writing', 20, 7, 'Turn sentences around without changing the meaning.', invert, 'Inversion', '⇄'],
    punct: ['Full Stop', 'writing', 18, 8, 'Get apostrophes, colons, quotes and hyphens right.', punct, 'Punctuation', '; :'],
    refine: ['Second Draft', 'writing', 22, 7, 'Pick the version that reads best.', refine, 'Refinement', '✓'],
    spell: ['Letter Perfect', 'writing', 12, 10, 'Tell the right spelling from close fakes.', spell, 'Spelling', 'abc'],
    syntax: ['Word Order', 'writing', 22, 7, 'Put words where they belong.', syntax, 'Syntax', '1 2 3'],
    formal: ['Black Tie', 'speaking', 11, 10, 'Match your words to the occasion.', formal, 'Eloquence', '§'],
    say: ['Say It Right', 'speaking', 13, 9, 'Choose how tricky words are pronounced.', say, 'Pronunciation', 'ə'],
    recall: ['Tip of the Tongue', 'speaking', 26, 7, 'Read the meaning and type the word.', recall, 'Recall', 'a_ _'],
    synon: ['Same Again', 'speaking', 12, 10, 'Find the closest match in meaning.', synon, 'Synonyms', '≈'],
    trans: ['Smooth Link', 'speaking', 17, 8, 'Join two ideas with the right link.', trans, 'Transitions', '→'],
    swap: ['Trade Up', 'speaking', 17, 8, 'Replace one word and keep the meaning.', swap, 'Word swap', '⇆'],
    seq: ['In Order', 'memory', 22, 6, 'Watch a sequence, then rebuild it.', seq, 'Sequencing', '1→3'],
    synth: ['Add It Up', 'memory', 18, 6, 'Combine facts after they disappear.', synth, 'Synthesis', 'Σ'],
    avg: ['Middle Ground', 'math', 24, 8, 'Find averages and missing numbers.', avg, 'Averages', 'x̄'],
    conv: ['Unit Switch', 'math', 18, 9, 'Move between units of length, weight, time and heat.', conv, 'Conversion', 'ft·m'],
    disc: ['Price Drop', 'math', 22, 8, 'Handle discounts, including double ones.', disc, 'Discounting', '−%'],
    div: ['Fair Share', 'math', 16, 10, 'Divide, share and find what is left.', div, 'Division', '÷'],
    equiv: ['Same Thing', 'math', 17, 9, 'Match fractions, decimals and percentages.', equiv, 'Equivalence', '½'],
    meas: ['Made to Measure', 'math', 20, 8, 'Read rulers, clocks and floor plans.', meas, 'Measuring', '⟷'],
    pct: ['Quick Percent', 'math', 18, 9, 'Find percentages forward and backward.', pct, 'Percentages', '%'],
    prop: ['Scale Up', 'math', 22, 8, 'Scale recipes, maps and ratios.', prop, 'Proportion', '2:3'],
    sub: ['Take Away', 'math', 15, 10, 'Subtract quickly and count change.', sub, 'Subtraction', '−']
  });
  Object.assign(G.kit, { CATS, PAIR, near, LOOSE });
})(typeof window === 'undefined' ? globalThis : window);
