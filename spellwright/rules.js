/* The 20 abilities and 20 forms: what each one does and every number behind it. Nothing here touches the page, so the game can use this file as it is.

   How a spell works
   - Every word on a spell (its own, its augments, crosswords through it) has a strength. The spell's strength is all of them added up.
   - Each ability has a number of its own: the strength of every word that has it, times that word's share (1, .65 or .45 for one, two or three abilities).
   - Each pulse a spell adds half its strength, and then each ability adds something that depends only on its own number.
   So adding a word can never make an ability weaker.

   How to change an ability
   - Its numbers are in its num list, each with a few words about what it does. Nothing else uses them.
   - hit:   power the spell adds itself in a pulse
   - join:  power it adds that depends on other spells. It counts as the spell's own, so others can repeat it
   - act:   anything it does to other spells or to the cauldron
   - says:  what it is doing right now, in words. n is its number, q its num list, o the spell, f its share of the magic
   Percentages use curve(n, most, half): it climbs toward most, and is halfway there when the ability's number is half.
   It never stops, though. From ten times half on, every doubling of the number adds a little more, so it can pass most.
   Counts (spells before a Surge, times a Spell grew) use past(n, most): everything after most still counts, but only for half.
   No ability may have a ceiling. If one gets too strong, make it grow slower, never stop it.
   Below 40 it rises in a straight line instead, so small numbers (from starlight, say) are worth their fair part and no more. */
(root => {
  const curve = (n, most, half) => { const f = Q.Rules.full; return n < f ? n / f * most * f / (f + half) : most * (n / (n + half) + Q.Rules.slow * Math.max(0, Math.log2(n / (10 * half)))); }, past = (n, most) => Math.min(n, most) + Math.max(0, n - most) * Q.Rules.past, whole = Math.round, pc = x => whole(x * 100) + '%', s = n => n === 1 ? '' : 's';
  const RULE = {
    base: [.5, 'Power each pulse, per strength'], two: [.65, 'Share with two abilities'], three: [.45, 'Share with three abilities'],
    need: [40, 'Needed in both abilities to ascend'], twice: [4, 'Ascended abilities are multiplied by'], line: [.25, 'Crossword gives its own spells'], aura: [.1, 'Crossword letter gives spells touching it'], curse: [1.5, 'Cursed words are multiplied by'], risk: [.1, 'Chance for a cursed spell to shatter, for each square off the vein'], risky: [.5, 'The most that chance can be'], full: [40, 'Percentages rise evenly up to this number'], sigil: [.5, 'A spell on a sigil is stronger by'],
    slow: [.05, 'Percentages: what each doubling adds once they level off'], past: [.5, 'Counts: what each one past the most is worth'],
    long: [3, 'Spells and augments: what the extra power of runes past the fourth is multiplied by'], level: [1.5, 'Crosswords of 5 runes or more: how quickly longer ones level off'], match: [5, 'Best matches: the augment is stronger by'], low: [3, 'Weakest matches: stronger by']
  };
  // Starlight gives a letter an ability. Every word spelled with it from then on adds this much to that ability's number, but no strength.
  // The levels are set around the 40 that Ascension needs: Basic gets there with three words, Silver with two, Diamond with one
  const STAR = { one: [14, 'Basic adds'], two: [20, 'Silver adds'], three: [30, 'Gold adds'], four: [40, 'Diamond adds'], all: [20, 'Harvest adds to each of its three'], light: [.6, 'How often Sun, Moon, Star and Harvest come up'], cost: [4, 'First one costs'], more: [2, 'Each one after costs this much more'] };
  // Upgrades from the shop, kept between items. Each step makes an ability's number bigger, so it counts toward Ascension too.
  // Percentages grow slowly once they are high. Without that brake, a row of Echoes with 20 steps each repeats more than it hears and runs away
  const SHOP = { step: [.03, 'Each step makes its number bigger by'], cost: [25, 'First step costs'], rise: [1.32, 'Each step after costs this many times more'] };
  // The rule of the item being made. S.twist is its name below, and S.like is the ability it favors, if it has one
  const ITEM = { some: [.3, 'Ember and Brew items: their spells are stronger by'], like: [.4, 'Other abilities an item favors: stronger by'], book: [.25, 'Spell Book: words of 6 runes or more'], mirror: [.4, 'Mirror: words with a double rune'], locket: [.6, 'Heart Locket: words that start and end the same'], crown: [.5, 'Crown: crosswords help around them more by'] };
  const twin = w => /(.)\1/.test(w);
  const lightHit = { base: [2.2, 'Light gathered, at least'], per: [.14, 'More light, per number'], reach: [2.45, 'How far it reaches, in squares'] };
  const gathers = (n, q, o) => `${whole((q.base + q.per * n) * Math.min(1, .4 + o.f))} light from a well close by`;

  const A = {
    z: { n: 'Flash', c: '#f7d9a0', d: '#7d3f12', t: 'Goes off with a huge burst in the first pulse.',
      num: { burst: [6, 'Burst, per number'] },
      hit: (n, q, e) => e.u === 1 ? n * q.burst : 0,
      act: (n, q, e) => { if (e.u === 1 && e.is('Supernova')) e.touching(e.L).forEach(c => e.put(c, e.alone(c) * Q.Supernova.burst, 'z', 'burst')); },
      says: (n, q, o) => `${whole(n * q.burst * o.f)} more in the first pulse` },
    h: { n: 'Tide', c: '#9fd3dc', d: '#1c5f70', t: 'Sends a huge wave every second pulse.',
      num: { wave: [3.5, 'Wave, per number'] },
      hit: (n, q, e) => e.u % 2 === 0 ? n * q.wave : 0,
      says: (n, q, o) => `${whole(n * q.wave * o.f)} more every second pulse` },
    s: { n: 'Frost', c: '#b9d3ee', d: '#2f5583', t: 'Saves up power, then shatters in the last pulse.',
      num: { save: [.55, 'Saved each pulse, per number'] },
      hit: (n, q, e) => e.u === e.n ? n * q.save * e.n : 0,
      says: (n, q, o) => `Saves ${whole(n * q.save * o.f)} each pulse for the last one` },
    u: { n: 'Ember', c: '#f2a08c', d: '#8d2f2c', t: 'Burning spells go off again, but weaker. The fire spreads to one more touching spell each pulse.',
      num: { burn: [.4, 'Burn on each spell, per number'], again: [.5, 'Burning spells go off again: where the percentage levels off'], half: [40, 'Number where it is halfway'] },
      act: (n, q, e) => { const F = e.fire; if (e.u > 1 && !e.again) (e.is('Wildfire') ? F.slice() : [e.b]).forEach(a => { const c = e.touching(e.all, a).filter(c => !F.includes(c)).sort((x, y) => y.P - x.P || x.id - y.id)[0]; if (c) F.push(c); }); F.forEach(c => e.put(c, (n * q.burn + (e.L.includes(c) ? e.alone(c) * curve(n, q.again, q.half) : 0)) * e.f, 'u', 'fire')); },
      says: (n, q, o) => `Each burning spell adds ${whole(n * q.burn * o.f)} and goes off again at ${pc(curve(n, q.again, q.half) * o.f)}` },
    p: { n: 'Brew', c: '#a9cf8f', d: '#3f6b35', t: 'Pours some of its power into a cauldron that pays out every pulse and never empties.',
      num: { pour: [.5, 'Poured in each pulse, per number'], share: [.5, 'Share of its own hit it pours in: where the percentage levels off'], half: [40, 'Number where it is halfway'] },
      act: (n, q, e) => { e.pour(n * q.pour * e.f + e.v * curve(n, q.share, q.half)); if (e.is('Plague')) e.touching(e.L).forEach(c => e.pour(e.st.by[c.id].pow * e.st.by[c.id].f * Q.Plague.pour)); },
      says: (n, q, o) => `Pours ${whole(n * q.pour * o.f)} and ${pc(curve(n, q.share, q.half))} of its own hit into the cauldron each pulse` },
    b: { n: 'Smite', c: '#efb48d', d: '#8a4420', t: 'Hits very hard, but only on the vein.',
      num: { hit: [1.5, 'Extra hit on the vein, per number'] },
      hit: (n, q, e) => e.o.on ? n * q.hit : 0,
      says: (n, q, o) => o.on ? `${whole(n * q.hit * o.f)} more each pulse` : 'Nothing extra. It is not on the vein' },
    x: { n: 'Surge', c: '#e3b3a4', d: '#75301f', t: 'Gets stronger for every spell the pulse passed before it.',
      num: { each: [.15, 'For each spell before it, per number'], most: [10, 'Spells that count in full'] },
      hit: (n, q, e) => n * q.each * past(e.i, q.most),
      says: (n, q, o) => `${whole(n * q.each * o.f)} more for each spell before it` },
    n: { n: 'Echo', c: '#cfdc9a', d: '#50601a', t: 'Repeats the spell that went off just before it.',
      num: { most: [.6, 'Where its percentage levels off'], half: [8, 'Number where it is halfway'], chain: [0, 'How loud an echo of an echo is, from 0 to 1'] },
      // An echo repeats the spell itself, not the echoes in it. When it did, a row of Echoes multiplied down the line and ran away to 40-digit numbers. Even .5 does
      join: (n, q, e) => { const heard = e.is('Banshee') ? Math.max(0, ...e.L.map((c, j) => c === e.b ? 0 : e.alone(c, j))) : e.is('Siren') && e.u % 2 === 0 ? e.past.reduce((t, p) => t + p.own, 0) : e.past.length ? (p => p.own + (p.v - p.own) * q.chain)(e.past[e.past.length - 1]) : 0; return heard * curve(n, q.most, q.half) * e.f; },
      says: (n, q, o) => `Repeats the spell before it at ${pc(curve(n, q.most, q.half) * o.f)}` },
    y: { n: 'Rewind', c: '#a6dcc9', d: '#1f6650', t: 'Turns the pulse around. The three spells before it go off again, but weaker.',
      num: { most: [.45, 'Where its percentage levels off'], half: [8, 'Number where it is halfway'], back: [3, 'Spells it goes back'] },
      act: (n, q, e) => { let from = e.b.id; (e.is('Timewalker') ? e.past : e.past.slice(-q.back)).slice().reverse().forEach((p, i) => { if (p.b === e.b) return; e.put(p.b, p.v * curve(n, q.most, q.half) * e.f * Math.min(1, Q.Timewalker.full / (i + 1)), 'y', 'back', from); from = p.b.id; }); },
      says: (n, q, o) => `Repeats ${o.is('Timewalker') ? 'every spell' : `the ${q.back} spells`} before it at ${pc(curve(n, q.most, q.half) * o.f)}` },
    c: { n: 'Storm', c: '#f5e08a', d: '#7a5f10', t: 'Sets off a random spell again each pulse.',
      num: { most: [3, 'Where its percentage levels off'], half: [20, 'Number where it is halfway'] },
      act: (n, q, e) => { const L = e.L.map((c, j) => [c, c === e.b ? 0 : e.alone(c, j)]).filter(p => p[1] > 0); for (let k = 0; k < (e.is('Maelstrom') ? Q.Maelstrom.storms : 1) && L.length; k++) { const [[c, v]] = L.splice(Math.floor(e.rand(k) * L.length), 1); e.put(c, v * curve(n, q.most, q.half) * e.f, 'c', 'storm'); } if (e.is('Poltergeist')) e.dark.forEach(c => e.put(c, e.alone(c, e.L.length, 1) * Q.Poltergeist.haunt * e.f, 'c', 'haunt')); },
      says: (n, q, o) => `Sets off ${o.is('Maelstrom') ? 'three random spells' : 'a random spell'} at ${pc(curve(n, q.most, q.half) * o.f)}` },
    r: { n: 'Bolt', c: '#d5cde6', d: '#51427c', t: 'Sends magic down a straight line without it fading.',
      num: { hit: [.8, 'Extra hit, per number'], step: [8, 'One square for every'], most: [9, 'Most squares, which is the whole item'] },
      hit: (n, q) => n * q.hit,
      reach: (n, q, o) => { o.pierce = Math.min(q.most, Math.floor(n / q.step)); },
      says: (n, q, o) => `${o.pierce} square${s(o.pierce)} at full magic, and ${whole(n * q.hit * o.f)} more each pulse` },
    k: { n: 'Blink', c: '#f3c582', d: '#80501a', t: 'Its magic jumps over empty squares.',
      num: { hit: [.8, 'Extra hit, per number'], step: [20, 'One square for about every'], most: [4, 'Squares before the next ones take twice as much'] },
      hit: (n, q) => n * q.hit,
      reach: (n, q, o) => { const k = Math.round(n / q.step); o.knock = k <= q.most ? k : q.most + Math.floor(Math.log2(n / q.step / q.most)); },
      says: (n, q, o) => `${o.knock ? `Jumps ${o.knock} square${s(o.knock)}` : 'Too weak to jump'}, and adds ${whole(n * q.hit * o.f)} more each pulse` },
    q: { n: 'Swarm', c: '#f4b9cf', d: '#8c3358', t: 'Gets stronger for every spell touching it.',
      num: { each: [.2, 'For each spell touching it, per number'] },
      hit: (n, q, e) => n * q.each * e.o.near,
      says: (n, q, o) => `${whole(n * q.each * o.f)} more for each of ${o.near} touching` },
    a: { n: 'Bless', c: '#ecd08f', d: '#6f5312', t: 'Makes every spell touching it stronger.',
      num: { most: [.4, 'Where its percentage levels off'], half: [30, 'Number where it is halfway'] },
      says: (n, q, o) => `${o.is('Archangel') ? 'Spells on the vein or touching it' : 'Spells touching it'} get ${pc(curve(o.n.a, q.most, q.half))} stronger` },
    w: { n: 'Feast', c: '#e9a3a3', d: '#7a2230', t: 'Eats the weakest spell touching it and keeps its strength for good.',
      num: { hit: [1.2, 'Extra hit, per number'], keep: [1, 'Strength it keeps'] },
      hit: (n, q) => n * q.hit,
      act: (n, q, e) => { if (e.is('Hydra')) for (let h = Math.min(Q.Hydra.heads, (e.b.fed || 0) + (e.o.ate ? 1 : 0)); h > 0; h--) e.put(e.b, e.v * Q.Hydra.head, 'w', 'head'); },
      says: (n, q, o) => `${o.hungry ? `Eats spells up to ${whole(o.power.w)} strength` : `Starts eating at ${Q.Rules.need}`}, and adds ${whole(n * q.hit * o.f)} more each pulse` },
    e: { n: 'Grow', c: '#bfe3b4', d: '#2c6338', t: 'Gets stronger after every good Enchant.',
      num: { most: [.2, 'Where each growth levels off'], half: [8, 'Number where it is halfway'], times: [10, 'Times it grows in full'] },
      says: (n, q, o) => `The whole spell grows ${pc(o.step)} after each good Enchant` },
    g: { n: 'Ward', c: '#b8c0e0', d: '#39437a', t: 'Saves you from a failed Enchant, then breaks. A save takes 40 Ward, and five times as much each time after.',
      num: { save: [40, 'Ward the first save takes'], more: [5, 'Each one after takes this many times more'] },
      says: (n, q, o) => `${o.ward < n ? `${whole(o.ward)} left unbroken. ` : ''}Your spells have ${whole(o.pool)} Ward together, and the next save takes ${whole(q.save)}` },
    t: { n: 'Sun', c: '#ffce7d', d: '#84490a', t: 'Gathers sunlight from a sun well close by.', num: { ...lightHit }, says: gathers },
    o: { n: 'Moon', c: '#c7d2e6', d: '#3b4866', t: 'Gathers moonlight from a moon well close by.', num: { ...lightHit }, says: gathers },
    m: { n: 'Star', c: '#dcb6e0', d: '#713a78', t: 'Gathers starlight from a star well close by.', num: { ...lightHit }, says: gathers }
  };
  const ring = (...p) => p.map(([x, y]) => `M${x - 2.1} ${y}a2.100 2.100 0 1 0 4.200 0a2.100 2.100 0 1 0 -4.200 0Z`).join('');
  const SIGN = {
    y: 'M0 -7A7 7 0 1 1 -7 0H-4A4 4 0 1 0 0 -4V-1L-6 -5.500L0 -10Z', q: ring([-5, -4], [1, -6], [6, -1.5], [0, 0], [-5, 4], [2, 6]), e: 'M-1.200 8V1.500Q-7 1 -7 -5Q-1 -5 0 -1Q1 -7 7 -7Q7 1 1.200 1.500V8Z',
    w: 'M-8 -5Q0 -10 8 -5L6 .5L4 -3L2 .5L0 -3L-2 .5L-4 -3L-6 .5ZM-7 2L-4.500 5.500L-2.250 2.500L0 5.500L2.250 2.500L4.500 5.500L7 2Q6 9 0 9Q-6 9 -7 2Z', h: 'M-8 7Q-6 -7 1 -7Q7 -6.500 7 -1Q4 -4 1.500 -2Q-.5 1 4 3.500H8V7Z', b: 'M-8 -7H6V-1H1.200V8H-3.200V-1H-8Z'
  };
  /* Ascension. A spell with enough in both abilities of a form turns into it: both abilities get four times as strong and it gets the form's own power.
     A spell that reaches two forms at once gets that for all its abilities. What each power does is next to the ability it changes, wherever is('Form') is asked.
     A few descriptions (t) mention a number, like 10% or three. If you change that number, change the words too */
  const FORMS = {
    Phoenix: { of: 'uy', t: 'It goes off once more after the last pulse.', num: { again: [1, 'How strong the extra time is'] } },
    Leviathan: { of: 'hw', t: 'It keeps the abilities of what it eats, too.', num: { soul: [1, 'How much of them it keeps'] } },
    Eclipse: { of: 'to', t: 'It gathers from every sun and moon well, however far.', num: {} },
    Supernova: { of: 'mz', t: 'Its burst sets off every spell touching it.', num: { burst: [1, 'How strong they go off'] } },
    Wildfire: { of: 'ue', t: 'Spells it burns spread the fire too.', num: {} },
    Plague: { of: 'pq', t: 'Every spell touching it fills the cauldron.', num: { pour: [.3, 'Poured in, per strength of theirs'] } },
    Poltergeist: { of: 'ck', t: 'It sets off spells that magic can’t reach.', num: { haunt: [1, 'How strong they go off'] } },
    Avalanche: { of: 'sx', t: 'It shatters 4% harder for every spell on the board.', num: { each: [.04, 'Harder for each spell'] } },
    Thunderlord: { of: 'rb', t: 'Every spell in its row and column gets full magic.', num: { magic: [1, 'Magic they get'] } },
    Archangel: { of: 'ab', t: 'It blesses every spell on the vein.', num: {} },
    Titan: { of: 'eg', t: 'Its Ward comes back after a good Enchant.', num: {} },
    Hydra: { of: 'wq', t: 'It goes off again at half power for each spell it has eaten, up to three times.', num: { heads: [3, 'Most extra times'], head: [.5, 'How strong each one is'] } },
    Siren: { of: 'hn', t: 'Its huge wave repeats every spell before it.', num: {} },
    Maelstrom: { of: 'xc', t: 'It sets off three random spells, not one.', num: { storms: [3, 'Spells it sets off'] } },
    Comet: { of: 'mr', t: 'It gathers starlight from every spell in its row and column.', num: { light: [2, 'Starlight from each'] } },
    Seraph: { of: 'ta', t: 'Spells it blesses gather sunlight too.', num: { share: [.65, 'How much of their strength counts'] } },
    Timewalker: { of: 'yk', t: 'It turns the pulse back to the very start. Spells more than ten back repeat more quietly.', num: { full: [10, 'Spells it repeats in full'] } },
    Lich: { of: 'sg', t: 'If the Enchant fails, its frozen power is added to the next one.', num: { keep: [1, 'How much it keeps'] } },
    Witchfire: { of: 'zp', t: 'Half the cauldron is kept for the next Enchant.', num: { keep: [.5, 'How much is kept'] } },
    Banshee: { of: 'no', t: 'It repeats the strongest spell on the board.', num: {} }
  };

  /* ---- relics. A bonus for the whole item, on for good once you have it ----
     word:   how much stronger it makes a word, for the word itself (w) and its letters
     boost:  how much stronger it makes a spell. b is the spell, o what stats knows about it, e the board. It doesn't count toward Ascension
     nums:   ability numbers it multiplies, like { n: ['most'] } for Echo's most. by is how much
     The rest are asked for by name, with has(S, 'key'). Ones marked off don't change power, so the testing area can't show them */
    const RELICS = {
    long: { n: 'Phoenix Quill', t: 'Words of 6 runes or more are 60% stronger.', num: { more: [.6, 'Stronger by'] }, word: (w, q) => w.length > 5 ? 1 + q.more : 1 },
    short: { n: 'Pixie Wand', t: 'Words of 3 or 4 runes are 30% stronger.', num: { more: [.3, 'Stronger by'] }, word: (w, q) => w && w.length < 5 ? 1 + q.more : 1 },
    dbl: { n: 'Twin Rings', t: 'Words with a double rune, like BALLOON, are twice as strong.', num: { more: [1, 'Stronger by'] }, word: (w, q) => twin(w) ? 1 + q.more : 1 },
    rare: { n: 'Dragon Ink', t: 'J, K, Q, V, W, X and Z are worth four times as much.', num: { times: [3, 'Their points are added this many more times'] }, plus: (w, q) => [...w].reduce((n, c) => n + ({ j: 8, k: 5, q: 10, v: 4, w: 4, x: 8, z: 10 }[c] || 0), 0) * q.times },
    cut: { n: 'Silver Chisel', t: 'Every spell is 20% stronger.', num: { more: [.2, 'Stronger by'] }, boost: q => q.more },
    old: { n: 'Old Grimoire', t: 'Spells get 4% stronger with every good Enchant.', num: { more: [.04, 'Each time'] }, boost: (q, b) => q.more * (b.age || 0) },
    save: { n: 'Dragon’s Hoard', t: 'Spells are 1% stronger for each light you have not spent, up to 40%.', num: { more: [.01, 'For each light'], most: [.4, 'Most'] }, boost: (q, b, o, e) => Math.min(q.most, q.more * Object.values(e.S.res || {}).reduce((n, v) => n + v, 0)) },
    full: { n: 'Full Regalia', t: 'Spells with every augment slot filled are 35% stronger.', num: { more: [.35, 'Stronger by'] }, boost: (q, b, o, e) => room(b, slots(e.S)) < 1 ? q.more : 0 },
    set: { n: 'Coven', t: 'Three or more spells with the same ability are 60% stronger.', num: { more: [.6, 'Stronger by'], need: [3, 'Spells it takes'] }, boost: (q, b, o, e) => b.ab.some(k => e.L.filter(c => c.ab.includes(k)).length >= q.need) ? q.more : 0 },
    mix: { n: 'Prism', t: 'Each different ability on the item makes every spell 4% stronger.', num: { more: [.04, 'For each'] }, boost: (q, b, o, e) => q.more * e.sorts },
    soup: { n: 'Rune Stew', t: 'Each different first rune on the item makes every spell 2% stronger.', num: { more: [.02, 'For each'] }, boost: (q, b, o, e) => q.more * e.firsts },
    rude: { n: 'Hex Jar', t: 'Each cursed spell on the item makes every spell 30% stronger.', num: { more: [.3, 'For each'] }, boost: (q, b, o, e) => q.more * e.L.filter(c => c.ck).length },
    cros: { n: 'Crossed Wands', t: 'Spells in two or more crosswords are 60% stronger.', num: { more: [.6, 'Stronger by'] }, boost: (q, b, o) => o.x.length > 1 ? q.more : 0 },
    shiny: { n: 'Magpie Feather', t: 'Spells are 15% stronger for each starlight rune in them and their augments.', num: { more: [.15, 'For each'] }, boost: (q, b) => q.more * [b, ...(b.mods || [])].reduce((n, w) => n + (w.stars || []).length, 0) },
    star: { n: 'Spilled Gold', t: 'Sigils also help the spells next to them.', num: {} },
    thick: { n: 'Storm Jar', t: 'Every spell adds 60% more in the last pulse.', num: { more: [.6, 'More'] } },
    burst: { n: 'Aftershock', t: 'The last pulse happens twice.', num: { pow: [1, 'How strong it is the second time'] } },
    hot: { n: 'Salamander Oil', t: 'Ember and Brew are two and a half times as strong.', num: { by: [2.5, 'Multiplied by'] }, nums: { u: ['burn', 'again'], p: ['pour', 'share'] } },
    near: { n: 'Binding Thread', t: 'Swarm and Bless are 60% stronger.', num: { by: [1.6, 'Multiplied by'] }, nums: { q: ['each'], a: ['most'] } },
    box: { n: 'Bottomless Cup', t: 'Sun, Moon and Star spells gather 60% more.', num: { by: [1.6, 'Multiplied by'] }, nums: { t: ['base', 'per'], o: ['base', 'per'], m: ['base', 'per'] } },
    aid: { n: 'Silver Wire', t: 'Magic fades only a quarter as much from spell to spell.', num: { keep: [.5, 'Of what still fades, how much is kept'] } },
    eye: { n: 'Wide Vein', t: 'Spells right beside the vein get 90% of the magic, not 60%.', num: {} },
    fork: { n: 'Cracking Hammer', t: 'The vein grows branches to the two nearest wells out of its reach.', num: {} },
    fan: { n: 'Runic Compass', t: 'Crosswords help 50% more.', num: { by: [1.5, 'Multiplied by'] } },
    head: { n: 'Wizard’s Staff', t: 'Crosswords of 5 runes or more help three times as much.', num: { by: [3, 'Multiplied by'] } },
    loud: { n: 'Singing Bowl', t: 'Crosswords also help spells two squares away, but half as much.', num: { far: [.5, 'How much of it reaches two squares'] } },
    back: { n: 'Witch’s Mirror', t: 'Crosswords also work backwards, at half strength.', num: { less: [.5, 'How strong they are backwards'] } },
    slot: { n: 'Third Eye', t: 'Every spell can hold a third augment.', num: {} },
    poet: { n: 'Bard’s Tongue', t: 'Matching augments get twice the bonus.', num: { by: [2, 'Bonus multiplied by'] } },
    snob: { n: 'Herald’s Horn', t: 'Spells ascend at 30, not 40.', num: { need: [30, 'Needed in both abilities'] } },
    tile: { n: 'Bigger Inside', t: 'Your tray holds 2 more runes.', num: {}, off: 1 }, roll: { n: 'Loose Sleeves', t: 'One extra free swap each time you Enchant.', num: {}, off: 1 }, wind: { n: 'Cat’s Paw', t: 'The item can take one more flaw.', num: {}, off: 1 },
    ever: { n: 'Rain Dance', t: 'Every well that is left holds 5 more.', num: {}, off: 1 }, bank: { n: 'Moon Jar', t: 'After each good Enchant, get 1 more light for every 5 you have saved.', num: {}, off: 1 },
    // New ones
    halo: { n: 'Halo', t: 'Ascended abilities are five times as strong, not four.', num: { times: [5, 'Multiplied by'] }, fresh: 1 },
    choir: { n: 'Choir Bell', t: 'Each ascended spell makes every spell 10% stronger, up to 40%.', num: { more: [.1, 'For each'], most: [.4, 'Most'] }, boost: (q, b, o, e) => Math.min(q.most, q.more * e.up), fresh: 1 },
    key: { n: 'Skeleton Key', t: 'Words with two or three abilities give 130% of each one.', num: { share: [1.3, 'How much of each'] }, fresh: 1 },
    tuner: { n: 'Tuning Fork', t: 'Echo, Rewind and Storm are 20% stronger.', num: { by: [1.2, 'Multiplied by'] }, nums: { n: ['most'], y: ['most'], c: ['most'] }, fresh: 1 },
    glass: { n: 'Weather Glass', t: 'Flash, Tide and Frost are twice as strong.', num: { by: [2, 'Multiplied by'] }, nums: { z: ['burst'], h: ['wave'], s: ['save'] }, fresh: 1 },
    dial: { n: 'Sundial', t: 'Grow spells grow twice as fast.', num: { by: [2, 'Multiplied by'] }, nums: { e: ['most'] }, fresh: 1 },
    scar: { n: 'Mended Bowl', t: 'Every flaw makes your spells 20% stronger.', num: { more: [.2, 'For each flaw'] }, boost: (q, b, o, e) => q.more * (e.S.flaws || 0), fresh: 1 },
    sky: { n: 'Star Chart', t: 'Starlight runes add three times as much.', num: { by: [3, 'Multiplied by'] }, fresh: 1 }
  };

  /* ---- the numbers in use. tune('Smite', 'hit', .7) changes one, tune() puts them all back, and changed() lists the ones that differ ---- */
  const LISTS = { Rules: RULE, Starlight: STAR, Shop: SHOP, Items: ITEM }, Q = {}; Object.values(A).forEach(a => { LISTS[a.n] = a.num; }); Object.keys(FORMS).forEach(f => { LISTS[f] = FORMS[f].num; }); Object.values(RELICS).forEach(r => { LISTS[r.n] = r.num; });
  const tune = (name, key, v) => { if (name) { if (!LISTS[name] || !LISTS[name][key] || !isFinite(v)) throw Error(`No number called ${name} ${key}`); Q[name][key] = +v; } else for (const n in LISTS) { Q[n] = Q[n] || {}; for (const k in LISTS[n]) Q[n][k] = LISTS[n][k][0]; } };
  const changed = () => Object.keys(LISTS).flatMap(n => Object.keys(LISTS[n]).filter(k => Q[n][k] !== LISTS[n][k][0]).map(k => [n, k, Q[n][k], LISTS[n][k][0]]));
  tune(); const G = Q.Rules, has = (S, c) => (S.charms || []).includes(c), relic = c => Q[RELICS[c].n], held = S => (S.charms || []).filter(c => RELICS[c]);
  const bought = (S, k) => 1 + Q.Shop.step * ((S.shop || {})[k] || 0), shopCost = n => { const c = Q.Shop.cost * Q.Shop.rise ** n, p = 10 ** Math.max(0, Math.floor(Math.log10(c)) - 1); return Math.round(c / p) * p; };
  // The numbers of one ability, with what the shop and the relics do to them
  const of = (S, k) => { let q = Q[A[k].n]; const up = bought(S, k); if (up > 1 && 'tom'.includes(k)) q = { ...q, base: q.base * up }; if (k === 'g') q = { ...q, save: q.save * q.more ** (S.warded || 0) }; held(S).forEach(c => { const l = (RELICS[c].nums || {})[k]; if (l) { q = { ...q }; l.forEach(x => { q[x] *= relic(c).by; }); } }); return q; };
  // How many saves some Ward is enough for. S.warded is how many the item has had, and each one makes the next dearer
  const savesIn = (S, pool) => { const q = of(S, 'g'); let n = 0, c = q.save; while (pool >= c - 1e-9 && n < 99) { pool -= c; c *= q.more; n++; } return n; };
  const needs = S => has(S, 'snob') ? Math.min(G.need, relic('snob').need) : G.need, wordy = (S, w, P) => held(S).reduce((p, c) => RELICS[c].plus ? p + RELICS[c].plus(w || '', relic(c)) : p, P) * held(S).reduce((p, c) => RELICS[c].word ? p * RELICS[c].word(w || '', relic(c)) : p, 1) * themed(S, w || '');
  const themed = (S, w) => { const q = Q.Items, t = S.twist; return t === 'book' && w.length > 5 ? 1 + q.book : t === 'mirror' && twin(w) ? 1 + q.mirror : t === 'locket' && w && w[0] === w[w.length - 1] ? 1 + q.locket : 1; };

  /* ---- words ---- */
  const SLOTS = 2;
  const slots = S => SLOTS + has(S, 'slot'), share = (S, ab) => ab.length > 1 && has(S, 'key') ? relic('key').share : [1, 1, G.two, G.three][ab.length], room = (b, n = SLOTS) => n - (b.mods || []).length;
  // How good a match is, from its place in the list of 150: the first 50 are worth the most, then it falls in a straight line
  const bonusOf = i => i < 0 ? 0 : i < 50 ? Q.Rules.match : Q.Rules.match - (Q.Rules.match - Q.Rules.low) * (i - 49) / 101;
  // The words of a spell, its own first, each with the letters that had starlight when it was spelled: [letter, ability, level]
  const TIER = ['', 'Basic', 'Silver', 'Gold', 'Diamond'], ALL = 'v', LIGHTS = 'tom' + ALL, topOf = k => LIGHTS.includes(k) ? 3 : 4, nextOf = (k, n) => n >= topOf(k) ? 0 : LIGHTS.includes(k) ? 3 : n + 1;
  const starName = k => k === ALL ? 'Harvest' : A[k].n, amount = (k, n) => k === ALL ? Q.Starlight.all : Q.Starlight[['', 'one', 'two', 'three', 'four'][n]], starsIn = (w, letters) => [...new Set(w)].filter(c => letters[c]).map(c => [c, ...letters[c]]);
  const shine = (S, l) => (l || []).flatMap(([c, k, n]) => (k === ALL ? [...'tom'] : [k]).map(a => ({ w: c, ab: [a], P: amount(k, n) * (has(S, 'sky') ? relic('sky').by : 1), soul: 1, star: 1, from: `${TIER[n]} ${starName(k)}` })));
  // Three abilities to choose from. They stay the same until one is taken, whichever letter it is for
  const starOffer = roll => { const left = [...Object.keys(A), ALL], out = []; while (out.length < 3) { const odds = left.map(k => LIGHTS.includes(k) ? Q.Starlight.light : 1); let r = roll() * odds.reduce((a, b) => a + b, 0), i = 0; while (i < left.length - 1 && (r -= odds[i]) >= 0) i++; out.push(left.splice(i, 1)[0]); } return out; };
  // Every word on a spell with the strength it brings. more is what crosswords and meals add
  const wordsOn = (S, b, ate = 0, more = []) => [{ w: b.word, ab: b.ab, P: worth(S, b.word, b.P, b.ck) + ate * (b.ck ? G.curse : 1) }, ...(b.mods || []).map(m => ({ w: m.w, ab: m.ab, bonus: m.bonus, P: wordy(S, m.w, m.P) * (1 + (m.bonus || 0) * (has(S, 'poet') ? relic('poet').by : 1)) * (m.ck ? G.curse : 1) })), ...shine(S, b.stars), ...(b.mods || []).flatMap(m => shine(S, m.stars)), ...(b.kept || []), ...more];
  // The spell's strength and each ability's number. A soul (starlight, or what a Leviathan ate) brings abilities but no strength.
  // Feast that comes only from starlight doesn't eat until its number is enough to ascend, or a common letter would set your spells on each other
  const tally = (S, b, words) => { let P = 0; const n = {}; words.forEach(w => { if (!w.soul) P += w.P; w.ab.forEach(k => { n[k] = (n[k] || 0) + w.P * share(S, w.ab); }); }); const step = n.e ? curve(n.e * bought(S, 'e'), of(S, 'e').most, of(S, 'e').half) : 0, up = 1 + step * past(b.age || 0, of(S, 'e').times); for (const k in n) n[k] *= up * bought(S, k); return { P: P * up, n, step, grown: up - 1, hungry: n.w > 0 && (n.w >= needs(S) || words.some(w => !w.star && w.ab.includes('w'))) }; };

  // The extra power a word gets for its runes past the fourth. Spells and augments get it RULE.long times over, crosswords once and then less and less for longer ones.
  // Long crosswords already reach more spells and hold shorter words that count too
  const LONG = [3.4, 6.8, 9, 9, 7, 5, 4, 3], extra = w => { let t = 0; for (let i = 0; i < w.length - 4; i++) t += LONG[Math.min(i, 7)]; return t; }, leveled = (w, P) => w.length < 5 ? P : P * (4 / w.length) ** G.level;
  // A word's strength right now, with the relics, the item's rule and the curse.
  const worth = (S, w, P, ck) => wordy(S, w, P) * (ck ? G.curse : 1);
  // The chance that a spell shatters after an Enchant. Only a cursed one, or one with a cursed augment, and only off the vein. Farther away is worse
  const risk = (S, b) => { if (!b.ck && !(b.mods || []).some(m => m.ck)) return 0; const d = Math.min(...S.vein.flat().concat(S.taps || []).map(i => Math.max(Math.abs(i % 10 - b.x), Math.abs((i / 10 | 0) - b.y)))); return Math.min(G.risky, G.risk * d); };

  /* ---- the board ---- */
  const touching = (L, b, far = 2) => L.filter(c => c !== b && Math.max(Math.abs(c.x - b.x), Math.abs(c.y - b.y)) < far), inLine = (b, c) => c !== b && (c.x === b.x || c.y === b.y);
  const rand = (...n) => { let h = 2166136261; n.forEach(v => { h = Math.imul(h ^ v, 16777619); h ^= h >>> 13; }); h = Math.imul(h ^ h >>> 15, 0x5bd1e995); return ((h ^ h >>> 14) >>> 0) / 4294967296; };
  // Feast goes first. Each one eats the weakest spell touching it that its number can manage, but never a letter of a crossword or a spell that has just eaten
  const meals = (S, b, safe) => { const gone = new Map(), got = {}, all = {}; b.forEach(q => { all[q.id] = tally(S, q, wordsOn(S, q)); }); b.filter(q => all[q.id].hungry).sort((p, q) => p.id - q.id).forEach(q => { if (gone.has(q.id)) return; const c = touching(b, q).filter(c => !safe.has(c.id) && !gone.has(c.id) && !got[c.id] && all[c.id].P <= all[q.id].n.w).sort((p, r) => all[p.id].P - all[r.id].P || p.id - r.id)[0]; if (c) { gone.set(c.id, q.id); got[q.id] = all[c.id].P * of(S, 'w').keep; } }); return { gone, got }; };
  // What each crossword gives: some to the spells it is made of, and some around each of its letters
  const gifts = (S, X, L) => { const out = {}, reach = has(S, 'loud') ? 3 : 2; L.forEach(b => { out[b.id] = X.flatMap(c => { const q = root.Rules.word(c.w), P = wordy(S, c.w, leveled(c.w, q.P)) * (q.ck ? G.curse : 1) * (has(S, 'fan') ? relic('fan').by : 1) * (has(S, 'head') && c.w.length > 4 ? relic('head').by : 1), less = c.ids.length !== c.w.length || c.ids.map(i => L.find(b => b.id === i).w[0]).join('') === c.w ? 1 : relic('back').less, n = less * touching(L, b, reach).filter(t => c.ids.includes(t.id)).reduce((n, t) => n + (Math.max(Math.abs(t.x - b.x), Math.abs(t.y - b.y)) > 1 ? relic('loud').far : 1), 0); return [...(c.ids.includes(b.id) ? [{ w: c.w, ab: q.ab, P: P * G.line * less, from: 'crossword' }] : []), ...(n ? [{ w: c.w, ab: q.ab, P: P * G.aura * n * (S.twist === 'crown' ? 1 + Q.Items.crown : 1), from: 'aura' }] : [])]; }); }); return out; };

  /* Everything about each spell before the first pulse:
     pow its strength, n each ability's number, num the same once blessed, power the numbers Ascension looks at, f its share of the magic, on if it is on the vein */
  const stats = S => {
    const X = root.Craft.crosses(S).filter(c => root.Rules.word(c.w)), { gone, got } = meals(S, S.b, new Set(X.flatMap(c => c.ids))), L = S.b.filter(b => !gone.has(b.id)), given = gifts(S, X, L), by = {};
    S.b.forEach(b => {
      const more = given[b.id] || [], power = tally(S, b, wordsOn(S, b, 0, more)).n, titles = gone.has(b.id) ? [] : Object.keys(FORMS).filter(f => [...FORMS[f].of].every(k => power[k] >= needs(S)));
      const by2 = has(S, 'halo') ? relic('halo').times : G.twice, twice = titles.length > 1 ? Object.keys(power) : titles.flatMap(f => [...FORMS[f].of]), is = f => !S.plain && titles.includes(f), ate = (got[b.id] || 0) * (twice.includes('w') ? by2 : 1);
      const meal = ate && is('Leviathan') ? S.b.find(c => gone.get(c.id) === b.id) : null, soul = meal && { w: meal.w, ab: meal.ab, P: ate * Q.Leviathan.soul, soul: 1, from: 'eaten, abilities only' };
      const words = wordsOn(S, b, ate, soul ? [...more, soul] : more), { P, n, step, grown, hungry } = tally(S, b, words); twice.forEach(k => { n[k] *= by2; });
      const o = by[b.id] = { is, titles, words, soul, power, P, n, step, grown, hungry, ate, eaten: gone.get(b.id) || 0, near: touching(L, b).length, up: 0, f: 0, ward: Math.max(0, (n.g || 0) - (b.broke || 0)), pool: 0, pierce: 0, knock: 0,
        x: X.filter(c => c.ids.includes(b.id)), la: [], gave: [], by: [], draw: 0, keep: 0 }; // the board's drawing reads this last row
      for (const k in n) if (A[k].reach) A[k].reach(n[k], of(S, k), o);
    });
    if (has(S, 'aid')) L.forEach(b => { by[b.id].keep = Math.max(by[b.id].keep, relic('aid').keep); });
    const F = root.Craft.flow({ ...S, b: L }, [], by);
    L.filter(b => by[b.id].is('Thunderlord') && F.has(b.id)).forEach(b => { const h = F.get(b.id); L.filter(c => inLine(b, c)).forEach(c => { const g = F.get(c.id) || { at: h.at, from: b.id, deep: h.deep + 1, f: 0 }; F.set(c.id, { ...g, f: Math.max(g.f, Q.Thunderlord.magic) }); }); });
    L.forEach(b => { const o = by[b.id]; if (!o.n.a) return; const near = touching(L, b), add = curve(o.n.a, of(S, 'a').most, of(S, 'a').half); L.forEach(c => { if (near.includes(c) || c !== b && o.is('Archangel') && F.has(c.id) && F.get(c.id).deep === 0) by[c.id].up += add; }); });
    // Sigils and relics. They make everything the spell does stronger, but come too late to count toward Ascension
    const e = { S, L, sorts: new Set(L.flatMap(b => b.ab)).size, firsts: new Set(L.map(b => (b.word || '')[0]).filter(Boolean)).size, up: L.filter(b => by[b.id].titles.length).length };
    const onSigil = b => (S.dbl || []).some(i => { const x = Math.abs(i % 10 - b.x) + Math.abs((i / 10 | 0) - b.y); return !x || x === 1 && has(S, 'star'); });
    S.b.forEach(b => { const o = by[b.id], h = F.get(b.id); o.extra = (onSigil(b) ? G.sigil : 0) + (S.like && o.n[S.like] ? 'up'.includes(S.like) ? Q.Items.some : Q.Items.like : 0) + held(S).reduce((n, c) => n + (RELICS[c].boost ? RELICS[c].boost(relic(c), b, o, e) : 0), 0); o.last = has(S, 'thick') ? 1 + relic('thick').more : 1; const up = (1 + o.up) * (1 + o.extra); o.q = {}; for (const k in o.n) o.q[k] = of(S, k); o.at = h; o.on = !!h && h.deep === 0; o.f = h ? Math.max(.05, h.f) : 0; o.pow = o.P * up; o.num = {}; for (const k in o.n) o.num[k] = o.n[k] * up; });
    const pool = L.reduce((t, b) => t + (by[b.id].f ? by[b.id].ward : 0), 0); L.forEach(b => { by[b.id].pool = pool; });
    return { by, X, gone, saves: savesIn(S, pool) };
  };

  /* ---- one Enchant ---- */
  // What a spell adds by itself in pulse u of n. i is how many spells went off before it
  const alone = (o, u, n, i, f = o.f) => { let v = o.pow * G.base; const e = { o, u, n, i }; for (const k in o.num) if (A[k].hit) v += A[k].hit(o.num[k], o.q[k], e); return v * f * (u === n ? o.last : 1); };
  // Every hit in order. by is the spell it came from, b is where it lands
  const strike = (S, st = stats(S)) => {
    const n = S.pulses || 3, shocks = [...(has(S, 'burst') ? [relic('burst').pow] : []), ...(S.twist === 'clock' ? [1] : [])], all = S.b.filter(b => !st.gone.has(b.id)), dark = all.filter(b => !st.by[b.id].f), H = [], fires = {}, shatter = {}; let P = 0, pot = S.brewed || 0;
    const L = all.filter(b => st.by[b.id].f > 0).sort((a, b) => { const p = st.by[a.id].at, q = st.by[b.id].at; return p.at - q.at || p.deep - q.deep || a.id - b.id; });
    for (let u = 1; u <= n; u++) {
      const past = [], act = (b, i, again) => {
        const o = st.by[b.id], scale = again ? Q.Phoenix.again : 1, put = (c, add, k, why, from = b.id) => { add *= scale; why = again || why; if (add <= 0 && why) return; P += add; H.push({ b: c.id, by: b.id, u, add, P, k, from, src: o.at.src, at: o.at.at, ...(why ? { why } : {}) }); };
        const e = { S, st, L, all, dark, b, o, u, n, i, past, again, put, is: o.is, f: o.f, fire: fires[b.id] = fires[b.id] || [b], touching: (l, c = b) => touching(l, c), alone: (c, j = L.indexOf(c), f) => alone(st.by[c.id], u, n, j, f), pour: x => { pot += x * scale; }, rand: k => rand(S.seed || 1, S.wave || 1, b.id, u, k) };
        e.v = alone(o, u, n, i); let heard = 0; for (const k in o.num) if (A[k].join) heard += A[k].join(o.num[k], o.q[k], e); e.v += heard;
        if (u === n) { if (o.is('Avalanche')) { const x = 1 + Q.Avalanche.each * all.length; e.v *= x; heard *= x; } if (!again) { e.v += b.saved || 0; shatter[b.id] = e.v; } }
        put(b, e.v, b.k, '', o.at.from || 0); for (const k in o.num) if (A[k].act) A[k].act(o.num[k], o.q[k], e);
        if (!again) past.push({ b, v: e.v, own: e.v - heard }); };
      L.forEach((b, i) => act(b, i)); if (u === n) L.forEach((b, i) => { if (st.by[b.id].is('Phoenix')) act(b, i, 'again'); });
      if (pot) { P += pot; H.push({ pot: 1, u, add: pot, P }); }
    }
    // Aftershock and a Clock play the last pulse back as it was, so no ability's timing changes
    const end = H.filter(h => h.u === n); shocks.forEach((x, i) => end.forEach(h => { const add = h.add * x; P += add; H.push({ ...h, u: n + 1 + i, add, P }); }));
    return { H, P: Math.round(P), pulses: n + shocks.length, ward: 0, goal: Math.max(1, Math.round(root.Craft.goal(S))), lit: L.length, sharp: 1, st, saves: st.saves, pot, shatter };
  };
  /* Light a good Enchant gathers. A spell takes from the nearest well of its kind first and goes on to the next one if that runs dry.
     An Eclipse takes its full share from every sunwell and moonwell. What the Bottomless Cup and deeper wells add doesn't come out of the well.
     hits is [kind, amount, spell], nodes is what is left in the wells, and open the squares of wells that ran dry. An empty well becomes part of the vein */
  const gather = (S, st) => { const nodes = S.nodes.map(n => ({ ...n })), hits = [], open = [], real = (has(S, 'box') ? relic('box').by : 1) * (1 + .25 * (S.tools || 0)), size = (k, n, f) => (Q[A[k].n].base * bought(S, k) + Q[A[k].n].per * n) * real * Math.min(1, .4 + f);
    const take = (q, want) => { const use = Math.min(q.left, Math.ceil(want / real)); q.left -= use; if (!q.left) open.push({ k: q.k, i: q.y * 10 + q.x }); return Math.min(want, Math.round(use * real)); };
    S.b.forEach(b => { const o = st.by[b.id]; if (!o.f) return; const L = S.b.filter(c => c !== b && st.by[c.id].f > 0);
      ['t', 'o', 'm'].filter(k => o.num[k]).forEach(k => { const far = o.is('Eclipse') && k !== 'm', all = Math.round(size(k, o.num[k], o.f)), at = q => Math.hypot(q.x - b.x, q.y - b.y), near = nodes.filter(q => q.k === k && q.left > 0 && (far || at(q) < of(S, k).reach)).sort((p, q) => at(p) - at(q)); let got = 0;
        near.forEach(q => { if (far) got += take(q, all); else if (got < all) got += take(q, all - got); }); if (got) hits.push([k, got, b.id]); });
      if (o.is('Comet')) L.filter(c => inLine(b, c)).forEach(() => hits.push(['m', Q.Comet.light, b.id])); if (o.is('Seraph')) touching(L, b).forEach(c => hits.push(['t', Math.round(size('t', st.by[c.id].pow * Q.Seraph.share, st.by[c.id].f)), b.id])); });
    return { hits, nodes, open }; };
  const light = (S, st) => gather(S, st).hits;
  /* What an Enchant leaves behind. Eaten spells are gone and their eater keeps the strength. A good one makes every spell older and mends a Titan's Ward.
     A failed one uses up the Ward of one save if there is enough, from Titans first and then the smallest, and a Lich saves its shatter. A Witchfire keeps some of the cauldron */
  const after = (S, r) => { const st = r.st, good = r.P >= r.goal, ward = !good && r.saves > 0, cost = ward ? of(S, 'g').save : 0, used = {};
    if (ward) { let owed = cost; S.b.filter(b => !st.gone.has(b.id) && st.by[b.id].f && st.by[b.id].ward).sort((p, q) => st.by[q.id].is('Titan') - st.by[p.id].is('Titan') || st.by[p.id].ward - st.by[q.id].ward).forEach(b => { const x = Math.min(owed, st.by[b.id].ward); used[b.id] = x; owed -= x; }); }
    const b = S.b.filter(q => !st.gone.has(q.id)).map(q => { const o = st.by[q.id]; return { id: q.id, P: q.P + o.ate, age: (q.age || 0) + good, fed: (q.fed || 0) + (o.ate ? 1 : 0), kept: [...(q.kept || []), ...(o.soul ? [o.soul] : [])], saved: !good && o.f && o.is('Lich') ? r.shatter[q.id] * Q.Lich.keep : 0, broke: good && o.is('Titan') ? 0 : (q.broke || 0) + (used[q.id] || 0) }; });
    return { good, ward, cost, warded: (S.warded || 0) + ward, left: r.saves - ward, b, brewed: S.b.some(q => st.by[q.id].f && st.by[q.id].is('Witchfire')) ? r.pot * Q.Witchfire.keep : 0, eaten: [...st.gone] }; };

  /* Cracking Hammer. A branch is a list of squares that starts on the main vein. Each one takes the shortest way to a square right beside a well,
     to the two nearest wells that spells on the vein can't gather from yet. With no such well left, it grows the usual kind */
  const crack = S => { S.vein = S.vein.slice(); const id = (x, y) => y * 10 + x, sides = i => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i % 10 + a, (i / 10 | 0) + b]).filter(([x, y]) => x >= 0 && y >= 0 && x < 10 && y < 10).map(([x, y]) => id(x, y));
    const wells = S.nodes.filter(q => q.left > 0), shut = new Set([...wells, ...(S.ink || [])].map(q => id(q.x, q.y)));
    for (let n = 0; n < 2; n++) { const on = new Set(S.vein.flat()), goal = new Set(wells.filter(q => ![...on].some(i => Math.hypot(i % 10 - q.x, (i / 10 | 0) - q.y) < lightHit.reach[0])).flatMap(q => sides(id(q.x, q.y)))), from = new Map(S.vein[0].map(i => [i, -1])), line = S.vein[0].slice(); let end = -1;
      while (line.length && end < 0) { const i = line.shift(); if (goal.has(i)) end = i; else sides(i).forEach(j => { if (!from.has(j) && !on.has(j) && !shut.has(j)) { from.set(j, i); line.push(j); } }); }
      if (end < 0) root.Craft.branch(S); else { const p = []; for (let i = end; i >= 0; i = from.get(i)) p.unshift(i); S.vein.push(p); } } };

  // word(w) comes from the page: { ab, P, ck } for a real word, or null
  root.Rules = { word: () => null, A, SIGN, FORMS, LISTS, Q, tune, changed, risk, SLOTS, slots, needs, RELICS, TIER, topOf, nextOf, starName, amount, starsIn, starOffer, room, bonusOf, extra, touching, stats, strike, light, gather, after, crack, bought, shopCost, worth, share };
})(typeof window === 'undefined' ? globalThis : window);
