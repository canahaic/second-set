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

  const NAMES = L('Ana|Ben|Carla|Dev|Elena|Felix|Grace|Hugo|Iris|Jonas|Kira|Leo|Maya|Nadia|Omar|Priya|Quinn|Rosa|Sam|Tess|Uma|Victor|Wendy|Yusuf|Zoe|Marcus|Lena|Theo|Amara|Colin|Daria|Emil|Freya|Gavin|Hana|Isaac|Joan|Kofi|Lucia|Mateo|Nina|Oscar|Petra|Rafael|Simone|Tariq');
  const DAYS = L('Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday');

  /* ---------- Math ---------- */
  function tip(d) {
    const pct = pick(d < 3 ? [10, 20, 50] : d < 5 ? [10, 15, 20, 25, 30] : d < 8 ? [15, 18, 20, 22, 25, 35] : [12, 16, 17, 18, 22, 24, 35, 45]);
    const bill = d < 3 ? int(2, 12) * 10 : d < 6 ? int(6, 40) * 4 : int(18, 190);
    const mode = d < 3 ? 'tip' : pick(['tip', 'total', 'sale']);
    const part = bill * pct / 100;
    const f = p => mode === 'tip' ? bill * p / 100 : mode === 'total' ? bill * (1 + p / 100) : bill * (1 - p / 100);
    const near = d < 5 ? [10, -5, 5, 15] : [3, -3, 5, -5, 6, -6];
    const prompt = mode === 'tip' ? `What is a ${pct}% tip on this bill?` : mode === 'total' ? `What do you pay with a ${pct}% tip added?` : `What is the price after ${pct}% off?`;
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
  function fact(d) {
    const st = pick(STORIES)(), k = d < 4 ? 3 : 4, q = pick(st.q.filter(x => x[3] < k)), text = st.s.slice(0, k).join(' ');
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
  const SHADES = L('thrifty/stingy/careful with money|confident/arrogant/sure of yourself|curious/nosy/wanting to know more|determined/stubborn/not giving up|slender/scrawny/thin|relaxed/lazy/not in a hurry|assertive/pushy/speaking up|unique/bizarre/unlike others|youthful/childish/young in manner|meticulous/fussy/attentive to detail|bold/reckless/willing to take risks|spontaneous/impulsive/acting without a plan|diplomatic/evasive/careful with words|ambitious/ruthless/driven to succeed|candid/tactless/saying what you think|cautious/timid/avoiding risk|fragrant/reeking/having a smell|vintage/outdated/from an earlier time|cozy/cramped/small|persuasive/manipulative/able to change minds|imaginative/delusional/full of ideas|energetic/frantic/very active|discerning/snobbish/choosy|easygoing/negligent/not strict|persistent/nagging/asking repeatedly|principled/rigid/holding to rules|modest/spineless/not boastful|passionate/fanatical/caring intensely|shrewd/conniving/clever in dealings|reserved/aloof/quiet with others|eloquent/long-winded/talking at length|generous/wasteful/giving freely|vigilant/paranoid/alert to danger|loyal/servile/devoted to someone').map(x => x.split('/'));
  function shade(d) {
    const k = d < 3 ? 3 : 4, s = some(SHADES, k), good = R() < .5;
    if (d > 5 && R() < .5) {
      const [a] = s, right = good ? a[0] : a[1];
      return opts(cap(right), s.slice(1).map(x => cap(good ? x[0] : x[1])), { key: 'shade2' + right + s.map(x => x[0]), prompt: `Which word means "${a[2]}" in ${good ? 'an admiring' : 'a critical'} way?`, why: `${cap(a[0])} is the admiring word; ${a[1]} is the critical one.` });
    }
    const right = good ? s[0][0] : s[0][1];
    return opts(cap(right), s.slice(1).map(x => cap(good ? x[1] : x[0])), { key: 'shade' + right + s.map(x => x[0]), prompt: good ? 'Which word sounds like praise?' : 'Which word sounds like criticism?', why: `Both mean ${s[0][2]}: ${s[0][0]} is admiring, ${s[0][1]} is critical.` });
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
    return { kind: 'tap', key: 'trim' + tokens.join(' '), prompt: 'Tap the word that repeats what another word already says.', tokens, ans, why: `Cut "${tokens[ans].replace(/\W+$/, '')}": the sentence already says it.` };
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
    () => { const p = pick(NAMES); return [`The ${pick(THINGS)} on ${p}'s desk {need/needs} a second look.`, 'The verb agrees with the plural subject, so "need".', 6]; }
  ];
  function proof(d) {
    let s; do s = pick(SLIPS)(); while (s[2] > d + 1);
    const clean = R() < .22, m = s[0].match(/\{(.+?)\/(.+?)\}/);
    const i = s[0].slice(0, m.index).trim().split(' ').filter(Boolean).length;
    const text = s[0].replace(m[0], clean ? m[1] : m[2]);
    return { kind: 'tap', none: true, key: 'proof' + text, prompt: 'Tap the mistake, if there is one.', tokens: text.split(' '), ans: clean ? -1 : i, why: clean ? `No mistake here. ${s[1]}` : `"${m[2]}" should be "${m[1]}". ${s[1]}` };
  }

  // First string is right, the rest are wrong
  const COMMAS = [
    p => { const a = pick(L('After the meeting ended|When the rain stopped|Before the store opened|Once the guests had left|Although the bus was late')), b = pick(L('called a taxi|went for a walk|locked the door|made some coffee')); return [[`${a}, ${p[0]} ${b}.`, `${a} ${p[0]}, ${b}.`, `${a} ${p[0]} ${b}.`, `${a}, ${p[0]}, ${b}.`], 'An opening clause is followed by a comma.', 1]; },
    p => { const [x, y, z] = some(L('bread|eggs|milk|rice|soap|tea|honey|flour'), 3); return [[`${p[0]} bought ${x}, ${y}, and ${z}.`, `${p[0]} bought, ${x}, ${y}, and ${z}.`, `${p[0]} bought ${x} ${y}, and ${z}.`, `${p[0]} bought ${x}, ${y}, and, ${z}.`], 'Commas go between list items, not after the verb or after "and".', 1]; },
    p => { const a = pick(L('who lives next door|who speaks four languages|who used to be a pilot|who hates flying')), b = pick(L('won the raffle|fixed the gate|missed the train|bought a boat')); return [[`${p[0]}, ${a}, ${b}.`, `${p[0]}, ${a} ${b}.`, `${p[0]} ${a}, ${b}.`, `${p[0]}, who, ${a.slice(4)} ${b}.`], 'Extra detail about a named person sits between two commas.', 3]; },
    p => { const a = pick(L('cooked dinner|painted the fence|read the map')), b = pick(L('washed the dishes|cleaned the brushes|drove the van')); return [[`${p[0]} ${a}, and ${p[1]} ${b}.`, `${p[0]} ${a} and, ${p[1]} ${b}.`, `${p[0]}, ${a} and ${p[1]} ${b}.`, `${p[0]} ${a}, and ${p[1]}, ${b}.`], 'Two full sentences joined by "and" take a comma before "and".', 3]; },
    p => { const a = pick(L('left early|stayed home|took the stairs')), b = pick(L('the train was delayed|the elevator was broken|a storm was coming')); return [[`${p[0]} ${a} because ${b}.`, `${p[0]}, ${a} because ${b}.`, `${p[0]} ${a} because, ${b}.`, `${p[0]} ${a}, because, ${b}.`], 'No comma is needed before this "because".', 5]; },
    p => { const b = pick(L('sold the car and bought a bicycle|closed the laptop and went to bed|opened the window and called for help')), [x, y] = b.split(' and '); return [[`${p[0]} ${x} and ${y}.`, `${p[0]} ${x} and, ${y}.`, `${p[0]}, ${x} and ${y}.`, `${p[0]} ${x}, and, ${y}.`], 'One subject doing two things needs no comma.', 5]; },
    p => { const b = pick(L('you can leave now|can you hear me|your taxi is here')), e = /^can/.test(b) ? '?' : '.'; const [x, ...r] = b.split(' '); return [[`${p[0]}, ${b}${e}`, `${p[0]} ${b}${e}`, `${p[0]} ${x}, ${r.join(' ')}${e}`, `${p[0]}, ${x}, ${r.join(' ')}${e}`], 'A name you speak to directly is set off by a comma.', 2]; }
  ];
  function comma(d) {
    let c; do c = pick(COMMAS)(some(NAMES, 2)); while (c[2] > d + 1);
    return opts(c[0][0], d < 3 ? c[0].slice(1, 3) : c[0].slice(1), { key: 'comma' + c[0][0], prompt: 'Which sentence has its commas right?', why: c[1], long: true });
  }

  /* ---------- Speaking ---------- */
  // tier / part of speech / word / meaning
  const WORDS = L('1/v/postpone/to move to a later time|1/v/clarify/to make easier to understand|1/v/persuade/to convince someone to act|1/v/exaggerate/to make something sound bigger than it is|1/v/hesitate/to pause before acting|1/v/tolerate/to put up with|1/v/imitate/to copy the way someone behaves|1/v/contradict/to say the opposite of|1/a/reliable/able to be trusted|1/a/reluctant/unwilling|1/a/brief/lasting a short time|1/a/fragile/easily broken|1/a/obsolete/no longer in use|1/a/temporary/not permanent|1/a/humid/damp and warm, as air|1/a/grateful/thankful|1/n/remedy/a cure or solution|1/n/rival/a person you compete with|1/n/obstacle/something that blocks the way|1/n/summit/the highest point|1/n/novice/a beginner|1/n/surplus/more than is needed|2/v/alleviate/to make pain or trouble less severe|2/v/corroborate/to support with further evidence|2/v/scrutinize/to examine very closely|2/v/concede/to admit that something is true|2/v/deter/to discourage from acting|2/v/bolster/to strengthen or support|2/v/squander/to waste foolishly|2/v/placate/to calm someone who is angry|2/v/improvise/to make up on the spot|2/a/ambiguous/having more than one possible meaning|2/a/succinct/said in few words|2/a/tedious/long, slow and dull|2/a/candid/open and honest|2/a/plausible/seeming likely to be true|2/a/gregarious/fond of company|2/a/redundant/unnecessarily repeated|2/a/lucid/clear and easy to follow|2/a/futile/having no useful result|2/n/anecdote/a short personal story|2/n/consensus/general agreement|2/n/paradox/a statement that seems to contradict itself|2/n/incentive/a reason that encourages action|2/n/precedent/an earlier case used as a guide|2/n/caveat/a warning or limit attached to a statement|2/n/discrepancy/a difference between things that should match|3/v/obfuscate/to make deliberately unclear|3/v/equivocate/to avoid giving a clear answer|3/v/exacerbate/to make worse|3/v/vacillate/to keep changing your mind|3/v/repudiate/to reject or refuse to accept|3/v/extol/to praise highly|3/v/abscond/to leave secretly to avoid arrest|3/v/elucidate/to explain and make clear|3/a/laconic/using very few words|3/a/ephemeral/lasting a very short time|3/a/fastidious/very hard to please about details|3/a/obsequious/too eager to please|3/a/intransigent/refusing to compromise|3/a/ubiquitous/found everywhere|3/a/magnanimous/generous in forgiving|3/a/perfunctory/done quickly and without care|3/a/trite/dull from overuse|3/n/equanimity/calmness under stress|3/n/harbinger/a sign of what is to come|3/n/penchant/a strong liking|3/n/quandary/a state of not knowing what to do|3/n/panacea/a cure for everything|3/n/candor/honesty in speech|3/n/diatribe/a bitter spoken attack|3/n/nuance/a slight difference in meaning').map(x => { const [t, p, w, m] = x.split('/'); return { t: +t, p, w, m }; });
  function exact(d) {
    const T = d < 4 ? [1] : d < 7 ? [1, 2] : [2, 3], [a] = some(WORDS.filter(x => T.includes(x.t)), 1);
    const w = shuf(WORDS.filter(x => x.p === a.p && T.includes(x.t) && x !== a)).slice(0, 3), rev = R() < .4;
    const why = `${cap(a.w)}: ${a.m}.`, key = 'exact' + rev + a.w + w.map(x => x.w);
    return rev ? opts(cap(a.m), w.map(x => cap(x.m)), { key, prompt: 'What does this word mean?', body: `<b class="big">${cap(a.w)}</b>`, why, long: true })
      : opts(cap(a.w), w.map(x => cap(x.w)), { key, prompt: 'Which word fits this meaning?', body: `<b class="big">${cap(a.m)}</b>`, why });
  }

  const PLAIN = {
    link: L('in the event that/if|due to the fact that/because|in spite of the fact that/although|at this point in time/now|in the near future/soon|prior to/before|subsequent to/after|with regard to/about|in close proximity to/near|for the purpose of/to|on a regular basis/often|in the absence of/without|until such time as/until|at all times/always|on two separate occasions/twice|a large number of/many|in a careful manner/carefully|for the duration of/during'),
    verb: L('make a decision/decide|come to an agreement/agree|give an explanation of/explain|conduct an investigation of/investigate|have the ability to/can|is in need of/needs|provide assistance to/help|make an attempt/try|bring to a conclusion/end|take into consideration/consider|make a payment/pay|put forward a suggestion/suggest|make a comparison between/compare|carry out a repair of/repair|express doubts about/question|hold a meeting/meet|show a preference for/prefer|give approval to/approve')
  };
  function plain(d) {
    const g = pick(['link', 'verb']), k = d < 3 ? 3 : 4, s = some(PLAIN[g], k).map(x => x.split('/')), rev = d > 3 && R() < .4, [a] = s;
    return opts(cap(a[rev ? 0 : 1]), s.slice(1).map(x => cap(x[rev ? 0 : 1])), { key: 'plain' + rev + s.map(x => x[1]), prompt: rev ? 'Which wordy phrase just means this?' : 'What is the plain way to say this?', body: `<b class="big">${cap(a[rev ? 1 : 0])}</b>`, why: `"${cap(a[0])}" is a long way to say "${a[1]}".`, long: rev });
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
    () => [`${pick(NAMES)} was ___ to sign without reading the ${pick(L('contract|lease|form'))}.`, 'loath', L('loathe|loathing|lathe'), '"Loath" is unwilling; "loathe" is to hate.', 7]
  ];
  function mixup(d) {
    let m; do m = pick(MIX)(); while (m[4] > d + 1);
    return opts(cap(m[1]), shuf(m[2]).slice(0, 3).map(cap), { key: 'mix' + m[0], prompt: 'Which word belongs in the gap?', body: `<p class="story">${m[0].replace('___', '<i class="gap"></i>')}</p>`, why: m[3] });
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
  root.Gen = { GAMES, SKILLS, face, make: (id, d) => GAMES[id][5](Math.max(1, Math.min(10, Math.floor(d)))) };
  if (typeof module !== 'undefined') module.exports = root.Gen;
})(typeof window === 'undefined' ? globalThis : window);
