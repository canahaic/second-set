/* Spellwright, the finished items: how good they are, what they are called and the odd things they do. All of it comes from the spells on them. */
(function (root) {
  'use strict';
  const cap = w => w[0].toUpperCase() + w.slice(1), up = w => w.toUpperCase();
  // [name, how much more it sells for, color, ink]
  const GRADE = [['Wobbly', .5, '#d9c8ad', '#5d4a33'], ['Decent', 1, '#c9dcae', '#36521f'], ['Fine', 2, '#a9d8e0', '#17495a'], ['Superb', 4, '#cdb9ee', '#46297a'], ['Dazzling', 8, '#ffd06e', '#5b3503'], ['Legendary', 16, '#ff9f7a', '#5e1c08']];
  // How well the enchanting went: how far each spark passed its goal, less for every flaw, and a little for incantations
  const score = (S, crosses) => { const l = (S.log || []).filter(r => r >= 1); if (!l.length) return Math.min(2, Math.log2(Math.max(1, S.over || 1))); const t = l.reduce((a, r) => a + Math.min(9, Math.log2(r)), 0) / l.length; return t - .2 * S.flaws + .08 * Math.min(6, crosses); };
  // A meticulously crafted item is Decent at least, and a masterwork Fine. What each break point does to the price: good to go, meticulously crafted, one of a kind masterwork
  const TIER = [1, 1, 1.5, 2.5], FAME = [1, 1, 1.2, 1.6]; // price, then skill and reputation
  const CUT = [.3, 1.5, 3.2, 5.4, 7.6], grade = q => CUT.filter(c => q >= c).length;

  // "When rung," comes from the shape, the rest of the sentence from the ability of its strongest spell
  const WHEN = { lantern: 'When lit', cauldron: 'When stirred', book: 'When opened', hat: 'When worn', clock: 'At midnight', mirror: 'When you look into it', bell: 'When rung', locket: 'When held close', crown: 'When worn', phoenix: 'When kept warm', wand: 'When waved', boots: 'With every step', teapot: 'When poured', ring: 'When turned three times', cloak: 'When swirled', broom: 'When swept with', compass: 'When lost', umbrella: 'When opened indoors' };
  // For every other word, by what kind of thing it is
  const WHENOF = { animal: 'When fed', plant: 'When watered', person: 'When asked nicely', body: 'When tickled', food: 'When served warm', clothes: 'When worn', home_thing: 'When touched', tool: 'When used', music: 'When played', game: 'When you win', building: 'When you knock', vehicle: 'When it sets off', nature: 'When the wind turns', feeling: 'When you sigh', talk: 'When spoken aloud', money: 'When counted', shape: 'When turned around', sparkle: 'When waved', science: 'When shaken', number: 'When counted', action: 'When nobody is looking', color: 'In the right light', idea: 'When you think about it' };
  const whenOf = w => WHEN[w] || WHENOF[root.Pics.top(w)] || 'When used';
  // What customers ask for: [level it starts at, what to call the group, the things]
  const WISH = [
    [1, 'kitchen things', 'teapot cauldron jug bowl spoon mug bottle bucket basket candle lantern kettle fork plate jar'],
    [1, 'treats', 'cake cookie pie donut apple soup bread cheese pizza cupcake honey lollipop'],
    [2, 'clothes', 'hat boots scarf glove sock coat dress belt cloak slippers sweater mitten apron cape'],
    [2, 'flowers and trees', 'rose tulip sunflower daisy cactus mushroom fern ivy acorn bouquet'],
    [3, 'things for the home', 'mirror broom pillow blanket chair lamp rug clock vase stool bell key'],
    [3, 'toys', 'kite doll balloon yoyo puzzle robot puppet ball swing'],
    [4, 'pets', 'cat dog rabbit owl frog parrot hedgehog turtle mouse fish goose pony'],
    [4, 'tools', 'hammer shovel ladder wand compass telescope axe anvil magnet umbrella rope saw'],
    [5, 'instruments', 'flute drum harp violin trumpet guitar piano bagpipe harmonica banjo'],
    [6, 'jewels', 'ring necklace locket bracelet diamond crown tiara pearl brooch medal'],
    [7, 'things for a quest', 'sword shield map torch dagger helmet potion scroll tent bow backpack'],
    [8, 'ways to travel', 'boat sled carriage bicycle airship canoe rocket train sailboat unicycle'],
    [9, 'creatures', 'dragon unicorn griffin phoenix mermaid fairy goblin ghost yeti gnome'],
    [10, 'wonders', 'castle lighthouse volcano island rainbow moon star fountain windmill comet']
  ];
  const DOES = {
    p: ['it brews a strong tea that tastes of {w}', 'it bubbles and burps the word “{w}”', 'it turns the nearest drink into {w}'], u: ['it sets fire to anything called {w}', 'it glows red and smells of burnt {w}', 'it toasts bread, and prints “{w}” on every slice'],
    s: ['it covers the room in snow shaped like {w}', 'it freezes one sock, always the left', 'it chills soup and shouts “{w}”'], r: ['it fires a small bolt at the word “{w}”', 'it points straight at the closest {w}', 'it zaps whoever said {w} last'],
    h: ['it floods the floor, but only to the ankles', 'it calls in the tide, and some {w} with it', 'it rains indoors, mostly {w}'], k: ['it blinks one step to the left', 'it swaps places with the nearest {w}', 'it vanishes, and comes back smelling of {w}'],
    c: ['it makes a tiny thundercloud that rumbles “{w}”', 'everyone’s hair stands up and spells {w}', 'it hums like a storm full of {w}'], q: ['it does everything twice, {w} included', 'it finishes your sentences, usually with {w}', 'it runs off and has to be caught'],
    b: ['it hits the table and yells “{w}”', 'it lands like a sack of {w}', 'it knocks politely, then breaks the door'], w: ['it does nothing for an hour, then {w} everywhere', 'it saves up its magic and sneezes {w}', 'it counts down from ten and never says why'],
    g: ['it keeps out burglars, ghosts and {w}', 'it hides you from anyone who fears {w}', 'it stands guard and mutters about {w}'], e: ['it mends one thing you had given up on', 'it fixes teacups, bruises and {w}', 'it sews your buttons back on, slightly wrong'],
    a: ['everyone near it feels brave about {w}', 'it says something kind about your {w}', 'it blesses the room, and the {w} in it'], t: ['it fills with sunlight and a little {w}', 'it shines at noon, whatever the hour', 'plants lean toward it and whisper “{w}”'],
    o: ['it shows tomorrow’s moon, with {w} on it', 'it pulls at the tide and at loose {w}', 'it howls softly, then says sorry'], m: ['stars fall out of it, and now and then {w}', 'it grants one very small wish about {w}', 'it draws your star sign, which is {w}'],
    z: ['there is a bright flash, and everyone forgets {w}', 'it takes your picture, with {w} behind you', 'it stops time just long enough for {w}'], n: ['it repeats the last thing you said, plus “{w}”', 'you hear {w}, then {w} again, farther away', 'it answers back in your mother’s voice'],
    x: ['the lights dim and {w} gets louder', 'it makes the next spell far too strong', 'everything nearby turns up a notch, {w} most of all'], y: ['the kettle boils at once', 'it hurries everyone along, shouting “{w}”', 'an afternoon goes by, and all you have is {w}']
  };
  // The second line comes from the kind of thing its second strongest spell is
  const HABIT = {
    A: ['It follows you home, and it thinks you are {w}.', 'At night it makes {w} noises.', 'It wants feeding twice a day.'], F: ['It tastes faintly of {w}. Please do not check.', 'Goes well with {w}.', 'It makes everyone hungry for {w}.'], P: ['It is sure it used to be {w}.', 'It argues with portraits about {w}.', 'It introduces itself as {w}.'],
    T: ['It comes with {w}, for reasons nobody wrote down.', 'It works better if you hit it with {w}.', 'It will not work near {w}.'], L: ['It leaves a little {w} on wherever it goes.', 'It is afraid of the dark, so it brought {w}.', 'You can read by it, if you like reading about {w}.'], N: ['Something is growing on it. Probably {w}.', 'Water it on Tuesdays.', 'It has roots now, and dreams of {w}.'],
    W: ['It smells of rain and {w}.', 'Hold it to your ear and you can hear {w}.', 'It would rather be outside with {w}.'], C: ['It matches {w} and nothing else.', 'It shrinks in the wash, and so does {w}.', 'It has opinions about your {w}.'], H: ['It is bigger on the inside. There is {w} in there.', 'Something lives in it. It says {w} is home.', 'It creaks like {w} in winter.'],
    V: ['It has been farther than you have, mostly by {w}.', 'It drifts toward {w} when nobody holds it.', 'It gets seasick thinking about {w}.'], M: ['It hums {w} when it thinks it is alone.', 'It keeps time, badly, to {w}.', 'Critics compared it to {w}.'], B: ['It has a pulse. Nobody put one in.', 'It scratches where {w} itches.', 'It feels warm, like {w}.'],
    I: ['It has strong views on {w}.', 'It has been thinking about {w} for some time.', 'Ask it about {w} and lose an hour.'], $: ['It hides coins, then blames {w}.', 'It knows what {w} costs.', 'It will only accept {w} as payment.'], S: ['It is stronger than it looks, thanks to the {w}.', 'Dwarves would pay extra for the {w}.', 'It rings if you tap the {w}.'],
    G: ['It cheats at cards and says “{w}”.', 'It bets on {w} every time.', 'It never loses, and never explains {w}.'], E: ['It cannot sit still, because of all the {w}.', 'It starts every morning with {w}.', 'Do not say {w} near it unless you mean it.'], D: ['It is always early, or very late, for {w}.', 'It remembers {w} from before it happened.', 'It ages backwards on weekends.']
  };
  const TAIL = [['Mostly works.', 'Do not look at it from the left.', 'Comes with a spare part.', 'No refunds.'], ['Does what it says.', 'A solid piece of magic.'], ['Nicely made.', 'The runes barely smoke.'], ['Other tinkerers are asking how.', 'It purrs when polished.'], ['People stop talking when it comes in.', 'It sparkles in rooms it is not in.'], ['Wizards write letters about it.', 'There is already a song about it.', 'One day it will be in a museum, and it knows.']];
  // How close a word comes to the thing somebody asked for: 4 the thing itself, 3 nearly the same, 2 close, 1 a stretch, 0 nothing like it
  const NEAR = {
    lantern: ['lantern lanterns', 'lamp light torch candle lamplight nightlight flashlight lightbulb chandelier beacon headlight', 'candlestick bulb flame fire glow spotlight firefly wick campfire bonfire lighthouse', 'sun moon star spark match sunshine ember wax oil flare'],
    teapot: ['teapot teapots', 'kettle pitcher jug', 'pot teacup mug cup flask thermos pan', 'tea coffee cocoa saucer water spoon breakfast'],
    cauldron: ['cauldron cauldrons', 'pot bowl basin vat crock saucepan', 'kettle pan bucket tub pail jar casserole skillet dish wok barrel', 'soup stew broth potion cup brew spoon ladle witch bath sink kitchen'],
    book: ['book books', 'notebook journal diary novel textbook storybook tome album volume scrapbook cookbook', 'magazine page story comic dictionary atlas manual letter scroll pamphlet booklet', 'paper library poem pen chapter author pencil ink tale word school newspaper'],
    hat: ['hat hats', 'cap helmet hood bonnet beret beanie sombrero fedora bowler', 'crown headband turban scarf wig visor mask', 'head hair witch wizard cloth costume'],
    boots: ['boots boot', 'shoes shoe sneakers sneaker sandals sandal slippers slipper clogs', 'socks sock skates skate heels heel', 'foot feet leather step walk toe lace ladder'],
    mirror: ['mirror mirrors', 'glass reflection', 'window lens glasses picture portrait crystal', 'face pond water silver frame lake image'],
    broom: ['broom brooms broomstick', 'mop brush sweeper', 'rake vacuum duster shovel', 'witch dust straw bucket floor stick'],
    clock: ['clock clocks', 'watch timer alarm hourglass stopwatch sundial', 'pendulum calendar', 'time hour minute second morning midnight cuckoo gear bell'],
    wand: ['wand wands', 'stick staff rod baton', 'twig branch cane pole scepter stake', 'magic wizard fairy spell spark wood pencil sword'],
    bell: ['bell bells', 'doorbell gong chime cowbell', 'whistle horn siren cymbal drum triangle alarm', 'tower music ring phone church sound noise song'],
    umbrella: ['umbrella umbrellas', 'parasol', 'raincoat tent canopy tarp', 'rain storm cloud shade puddle roof beach'],
    ring: ['ring rings', 'band', 'bracelet jewel earring necklace diamond', 'gem gold finger wedding circle ruby silver hand'],
    locket: ['locket lockets', 'necklace pendant amulet medallion charm', 'bracelet brooch earring ring chain jewelry', 'heart gem photo love key pearl gold jewel'],
    compass: ['compass', 'map globe', 'atlas magnet needle telescope watch', 'north sailor ship direction travel pirate star journey'],
    cloak: ['cloak cloaks', 'cape coat robe shawl jacket', 'blanket poncho gown dress scarf hood sweater', 'cloth shadow vampire curtain wool silk shirt'],
    crown: ['crown crowns', 'tiara', 'hat helmet headband wreath halo', 'king queen princess prince throne royal gold jewel castle'],
    phoenix: ['phoenix egg eggs', 'nest', 'bird eagle chick hen dragon', 'fire ash flame feather wing sunrise chicken']
  };
  const TIERS = Object.fromEntries(Object.entries(NEAR).map(([k, l]) => { const o = new Map(); l.forEach((t, i) => t.split(' ').forEach(w => { if (!o.has(w)) o.set(w, 4 - i); })); return [k, o]; }));
  const near = (w, item) => { if (!w) return 0; const t = TIERS[item], n = t && (t.get(w) || t.get(w.replace(/s$/, ''))) || 0; return Math.max(n, root.Pics.near(w, item)); };
  // What somebody pays for each closeness
  const CLOSE = [['Nothing like it', .4, '#e3c4bd', '#6d2a1f'], ['A stretch', .7, '#e8d6a8', '#5d4310'], ['Close', 1, '#c9dcae', '#36521f'], ['Very close', 1.4, '#a9d8e0', '#17495a'], ['Exactly right', 2, '#ffd06e', '#5b3503']];
  const pick = (l, h) => l[(h >>> 0) % l.length], fill = (t, w) => t.split('{w}').join(up(w));

  // Everything about a finished item. K is the crafting code, z the item that was made, S how it went
  const finish = (K, z, S) => {
    const L = w => K.look(w) || {}, sum = S.sum || {}, on = S.b, all = [...new Set(on.concat(on.flatMap(b => b.mods)).map(i => i.w))], X = [...new Set(K.crosses(S).map(c => c.w))], best = [...new Set(on.map(b => b.w))].sort((a, b) => (sum[b] || 0) - (sum[a] || 0) || K.powerOf(b) - K.powerOf(a));
    const tier = Math.max(1, K.tierOf(K.heldOf(S))), q = score(S, X.length), g = Math.max(tier - 1, grade(q)), h = K.hashOf(best.slice(0, 3).join('') + z.item), base = z.word ? cap(z.word) : K.ITEMS[z.item].n, a = all.concat(best).filter(w => L(w).m && !L(w).n && w !== z.word).sort((p, r) => K.powerOf(r) - K.powerOf(p))[0], lead = best.find(w => w !== z.word && w.length > 2) || best[0] || z.word || 'magic', two = best.find(w => w !== lead && w !== z.word) || z.word || lead;
    const of = !z.word && !base.toLowerCase().includes(lead) ? ` of ${cap(lead)}` : '', name = `${g > 4 ? 'The ' : ''}${a ? cap(a) + ' ' : ''}${z.word ? z.name : base + of}`, k = K.abilityOf(lead), f = K.trait(two).fam;
    const text = [`${z.word ? whenOf(z.word) : WHEN[z.item] || 'When used'}, ${fill(pick(DOES[k] || DOES.q, h), lead)}.`, fill(pick(HABIT[f] || HABIT.I, h >>> 5), two), pick(TAIL[g], h >>> 9)].join(' ');
    const words = [...new Set(all.concat(best, S.seen || [], X))], base$ = z.price || K.ITEMS[z.item].price / 10, left = 1 + Math.min(10, (S.res.t + S.res.o + S.res.m) / 6) / 100;
    return { item: z.item, word: z.word || '', name, text, g, tier, held: K.heldOf(S), q: +q.toFixed(2), top: best.slice(0, 3), words, n: on.length, x: X.length, cracks: S.flaws, k, price: Math.max(1, Math.round(base$ * GRADE[g][1] * TIER[tier] * left)) };
  };
  root.Wares = { finish, near, WISH, CLOSE, GRADE, CUT, TIER, FAME, WHEN, score, grade, up, cap };
})(typeof window === 'undefined' ? globalThis : window);
