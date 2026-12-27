// Source of truth for Word Pot levels.
// Run: node scripts/wordpot-levels.mjs path/to/enable1.txt   (public-domain word list, github.com/dolph/dictionary)
// Writes the app data (hashes only, so answers are not readable) and the SQL that gives the server the answers.
import { readFileSync, writeFileSync } from 'node:fs';

// One pot: letters, then plate words with their meanings.
const POTS = [
  /* 1 */ ['STOP', { TOP: 'the highest point', POT: 'a deep pan for cooking', STOP: 'to come to an end' }],
  /* 2 */ ['MEAT', { MAT: 'a small floor covering', TEA: 'a hot drink made from leaves', TEAM: 'people playing on one side' }],
  /* 3 */ ['CARE', { CAR: 'a road vehicle with four wheels', ACE: 'an expert, or a top playing card', RACE: 'a contest of speed' }],
  /* 4 */ ['BREAD', { BAD: 'not good', BEAR: 'a large furry animal', READ: 'to look at and understand writing', BREAD: 'food baked from dough' }],
  /* 5 */ ['LEMON', { ONE: 'the first number', MOLE: 'a small dark spot on the skin', LEMON: 'a sour yellow fruit', MELON: 'a large juicy fruit with many seeds' }],
  /* 6 */ ['HEART', { HAT: 'a covering for the head', RATE: 'the speed or price of something', HEART: 'the organ that pumps blood', EARTH: 'the planet we live on' }],
  /* 7 */ ['PLATE', { PAL: 'a close friend', LATE: 'after the expected time', LEAP: 'to jump far', PETAL: 'one coloured leaf of a flower', PLATE: 'a flat dish for food' }],
  /* 8 */ ['GARDEN', { RAN: 'moved quickly on foot', NEAR: 'close by', DEAR: 'much loved, or costly', DANGER: 'risk of harm', GARDEN: 'ground where plants grow' }],
  /* 9 */ ['SILENT', { TIN: 'a soft silvery metal', LINE: 'a long thin mark', TILE: 'a flat piece that covers a floor', LISTEN: 'to pay attention to sound', SILENT: 'making no sound' }],
  /* 10 */ ['ORANGE', { AGO: 'back in the past', GEAR: 'equipment for a task', EARN: 'to get money by working', ORGAN: 'a body part with a special job', ORANGE: 'a round citrus fruit' }],
  /* 11 */ ['MASTER', { MAT: 'a small floor covering', TEAM: 'people playing on one side', SMART: 'quick to understand', STREAM: 'a small river', MASTER: 'someone highly skilled' }],
  /* 12 */ ['PLANET', { PAN: 'a wide cooking vessel', TAPE: 'a sticky strip', PLAN: 'an idea for how to do something', PLANT: 'a living thing that grows in soil', PLATE: 'a flat dish for food', PLANET: 'a world that circles a star' }],
  /* 13 */ ['CASTLE', { ACT: 'to do something', SEAT: 'a place to sit', SCALE: 'a tool for weighing', STEAL: 'to take what is not yours', LEAST: 'the smallest amount', CASTLE: 'a large fortified home' }],
  /* 14 */ ['FOREST', { TOE: 'a digit on your foot', ROSE: 'a flower with thorns', SOFT: 'easy to press', FROST: 'thin ice on a cold surface', STORE: 'to keep for later', FOREST: 'a large area of trees' }],
  /* 15 */ ['BASKET', { BAT: 'a flying mammal', TASK: 'a piece of work', BEAK: 'the hard mouth of a bird', BEAST: 'a large wild animal', STEAK: 'a thick slice of meat', BASKET: 'a woven container' }],
  /* 16 */ ['KITCHEN', { HEN: 'a female chicken', ITCH: 'a feeling that makes you scratch', KITE: 'a toy that flies on a string', THICK: 'wide from one side to the other', THINK: 'to use your mind', KITCHEN: 'the room for cooking' }],
  /* 17 */ ['JOURNEY', { JOY: 'great happiness', RUN: 'to move fast on foot', YOUR: 'belonging to you', RUNE: 'a letter from an ancient alphabet', ENJOY: 'to take pleasure in', JOURNEY: 'travel from one place to another' }],
  /* 18 */ ['MONSTER', { NEST: 'a home that a bird builds', STORM: 'violent weather', STONE: 'a small piece of rock', TENOR: 'a high male singing voice', MENTOR: 'a trusted adviser', MONSTER: 'a frightening imaginary creature' }],
  /* 19 */ ['BLANKET', { ANT: 'a tiny insect that lives in colonies', LAKE: 'water surrounded by land', BLANK: 'with nothing written on it', TABLE: 'furniture with a flat top', ANKLE: 'the joint above the foot', BLANKET: 'a warm bed covering' }],
  /* 20 */ ['CAPTAIN', { CAT: 'a small pet that purrs', PAIN: 'a hurting feeling', PINT: 'a measure of liquid', PAINT: 'coloured liquid for walls', ANTIC: 'a silly, playful act', PANIC: 'sudden fear', CAPTAIN: 'the leader of a team or ship' }],
  /* 21 */ ['HARVEST', { HAT: 'a covering for the head', SAVE: 'to keep from harm', STARE: 'to look for a long time', SHAVE: 'to cut hair off the skin', HEART: 'the organ that pumps blood', STARVE: 'to suffer from lack of food', HARVEST: 'the gathering of crops' }],
  /* 22 */ ['WEATHER', { RAW: 'not cooked', THEE: 'an old word for you', WHEAT: 'a grain used for flour', WATER: 'what rivers are made of', THREW: 'sent through the air', WREATH: 'a ring of flowers', WEATHER: 'sun, rain and wind outside' }],
  /* 23 */ ['LANTERN', { ART: 'creative work such as painting', RENT: 'money paid to live somewhere', LEARN: 'to gain knowledge', ALERT: 'watchful and ready', ANTLER: 'a branched horn of a deer', RENTAL: 'something you hire', LANTERN: 'a lamp you can carry' }],
  /* 24 */ ['PICTURE', { PIE: 'a baked dish with a crust', CUTE: 'sweetly attractive', PRICE: 'what something costs', TRIPE: 'stomach lining eaten as food', ERUPT: 'to burst out like a volcano', CITE: 'to quote as a source', PICTURE: 'a drawing or photograph' }],
  /* 25 */ ['DIAMOND', { AID: 'help', ODD: 'strange', MAID: 'a woman paid to clean a home', MIND: 'what you think with', NOMAD: 'a person with no fixed home', DOMAIN: 'an area someone controls', DIAMOND: 'a very hard precious stone' }],
  /* 26 */ ['MOUNTAIN', { NUT: 'a seed in a hard shell', AUNT: "a parent's sister", MOAT: 'a water ditch round a castle', MAIN: 'most important', AMOUNT: 'how much there is', NATION: 'a country and its people', MOUNTAIN: 'a very high hill' }],
  /* 27 */ ['ELEPHANT', { PEN: 'a tool for writing in ink', HEEL: 'the back of the foot', PLANE: 'a flying vehicle', PLANT: 'a living thing that grows in soil', LEAPT: 'jumped far', PLANET: 'a world that circles a star', ELEPHANT: 'a huge animal with a trunk' }],
  /* 28 */ ['SANDWICH', { AND: 'a word that joins', WAND: "a magician's stick", DISH: 'a plate, or a prepared food', SWAN: 'a white water bird', DASH: 'to rush', CHAIN: 'linked rings of metal', WINCH: 'a machine that pulls with a rope', SANDWICH: 'filling between slices of bread' }],
  /* 29 */ ['TRIANGLE', { RING: 'a band worn on a finger', GATE: 'a door in a fence', ANGLE: 'the space between two meeting lines', TIGER: 'a striped big cat', ALTER: 'to change', LINGER: 'to stay longer than expected', ALERTING: 'warning of danger', TRIANGLE: 'a shape with three sides' }],
  /* 30a */ ['PAINTERS', { PINE: 'an evergreen tree', SPEAR: 'a long pointed weapon', STRAIN: 'to stretch too hard', PIRATE: 'a robber at sea', PAINTERS: 'people who paint' }],
  /* 30b */ ['UMBRELLA', { BALL: 'a round object for games', MULE: 'a cross between a horse and a donkey', BLAME: 'to say someone is at fault', LABEL: 'a tag that names something', UMBRELLA: 'a shade held against rain' }],
  /* 30c */ ['CHAMPION', { MAP: 'a drawing of an area', CHOP: 'to cut with a blade', PIANO: 'an instrument with keys', CHAMP: 'to chew noisily, or a winner', CHAMPION: 'the winner of a contest' }],
];

const range = (level, table) => table.find(([max]) => level <= max)[1];

/** Everything that makes a level harder. */
function rules(level) {
  const time = [60, 55, 50, 60, 55, 52, 58, 60, 55, 52, 55, 65, 60, 58, 56, 65, 60, 58, 56, 75, 72, 70, 68, 66, 64, 72, 70, 72, 70, 150][level - 1];
  return {
    time,
    cool: range(level, [[3, 5], [11, 4], [30, 3]]),
    penalty: range(level, [[3, 2], [11, 3], [19, 4], [30, 5]]),
    pepperEvery: range(level, [[3, 0], [11, 15], [19, 12], [30, 10]]),
    smokeEvery: range(level, [[7, 0], [11, 8], [19, 7], [30, 5]]),
    oilEvery: range(level, [[11, 0], [19, 11], [30, 8]]),
    lightsEvery: range(level, [[15, 0], [19, 18], [30, 14]]),
    lightsFor: range(level, [[15, 0], [19, 3], [30, 3.5]]),
    golden: [7, 11, 15, 19, 23, 27].includes(level),
    decoy: level >= 12,
  };
}

const canSpell = (word, letters) => {
  const pool = [...letters];
  return [...word].every((c) => {
    const i = pool.indexOf(c);
    if (i < 0) return false;
    pool.splice(i, 1);
    return true;
  });
};

const hash = (level, word) => {
  let h = 0x811c9dc5;
  for (const c of `pot${level}:${word}`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  return h.toString(36);
};

const listPath = process.argv[2];
if (!listPath) throw new Error('Pass the path to enable1.txt');
const dictionary = readFileSync(listPath, 'utf8').split(/\r?\n/).map((w) => w.toUpperCase()).filter((w) => w.length >= 2 && w.length <= 8);
const known = new Set(dictionary);

const answers = [];
const levels = Array.from({ length: 30 }, (_, n) => {
  const level = n + 1;
  const r = rules(level);
  const pots = level === 30 ? POTS.slice(29) : [POTS[n]];
  const rounds = pots.map(([letters, meanings], round) => {
    const plates = Object.keys(meanings).sort((a, b) => a.length - b.length);
    for (const w of plates) {
      if (!canSpell(w, letters)) throw new Error(`Level ${level}: ${w} cannot be spelled from ${letters}`);
      if (!known.has(w)) throw new Error(`Level ${level}: ${w} is not in the word list`);
    }
    answers.push({ level, round: round + 1, words: plates });
    // The pepper letter is the one that appears in the most plate words, but never in all of them.
    const count = (c) => plates.filter((w) => w.includes(c)).length;
    const pepper = r.pepperEvery ? [...new Set(letters)].filter((c) => count(c) < plates.length).sort((a, b) => count(b) - count(a))[0] ?? letters[0] : null;
    const decoy = r.decoy ? [...'QXZJVKWF'].find((c) => !letters.includes(c) && c !== 'Q') : null;
    const golden = r.golden ? plates[plates.length - 1] : null;
    return {
      letters,
      pepper,
      decoy,
      plates: plates.map((w) => ({ id: hash(level, w), length: w.length, golden: w === golden, meaning: Buffer.from(meanings[w]).toString('base64') })),
      bonus: dictionary.filter((w) => !plates.includes(w) && canSpell(w, letters)).map((w) => hash(level, w)),
    };
  });
  const { golden: _g, decoy: _d, ...rest } = r;
  return { level, ...rest, rounds };
});

writeFileSync(new URL('../src/lib/wordPot/levels.generated.json', import.meta.url), JSON.stringify(levels) + '\n');

const sql = [
  '-- Word Pot: the answers the server checks. Generated by scripts/wordpot-levels.mjs.',
  'insert into public.pot_answers (level, words) values',
  levels.map((l) => {
    const words = answers.filter((a) => a.level === l.level).flatMap((a) => a.words).sort();
    return `  (${l.level}, array[${words.map((w) => `'${w}'`).join(',')}])`;
  }).join(',\n'),
  'on conflict (level) do update set words = excluded.words;',
].join('\n');
writeFileSync(new URL('../supabase/migrations/20261227120100_word_pot_answers.sql', import.meta.url), sql + '\n');
console.log(`Wrote ${levels.length} levels`);
