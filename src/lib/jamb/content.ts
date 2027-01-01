// JAMB Use of English: lessons and the questions not already in the Exam Drill bank.
// All written for Curi. Rows are [question, right answer, wrong, wrong, wrong, why].
import { BANK, type Row } from '../exam/bank';

export type TopicKey = 'comprehension' | 'similar' | 'opposite' | 'gap' | 'idiom' | 'oral';

export interface Item {
  topic: TopicKey;
  row: Row;
  passage?: string;
}

/** Stress and sounds. Capitals in an option mark the stressed syllable. */
const oral: Row[] = [
  ['Where is the main stress in "photographer"?', 'pho-TOG-ra-pher', 'PHO-tog-ra-pher', 'pho-tog-RA-pher', 'pho-tog-ra-PHER', 'The stress moves from PHO-to-graph to pho-TOG-ra-pher.'],
  ['Where is the main stress in "education"?', 'e-du-CA-tion', 'E-du-ca-tion', 'e-DU-ca-tion', 'e-du-ca-TION', 'Words ending in "-tion" are stressed just before it.'],
  ['Where is the main stress in "economic"?', 'e-co-NOM-ic', 'E-co-nom-ic', 'e-CO-nom-ic', 'e-co-nom-IC', 'Words ending in "-ic" are usually stressed just before it.'],
  ['Where is the main stress in "democracy"?', 'de-MOC-ra-cy', 'DE-moc-ra-cy', 'de-moc-RA-cy', 'de-moc-ra-CY', 'It is de-MOC-ra-cy, but dem-o-CRAT-ic.'],
  ['Where is the main stress in "democratic"?', 'dem-o-CRAT-ic', 'DEM-o-crat-ic', 'dem-O-crat-ic', 'dem-o-crat-IC', 'The "-ic" ending pulls the stress to the syllable before it.'],
  ['Where is the main stress in "development"?', 'de-VEL-op-ment', 'DE-vel-op-ment', 'de-vel-OP-ment', 'de-vel-op-MENT', 'The stress stays where it is in "de-VEL-op".'],
  ['Where is the main stress in "comfortable"?', 'COM-fort-a-ble', 'com-FORT-a-ble', 'com-fort-A-ble', 'com-fort-a-BLE', 'The first syllable is stressed.'],
  ['Where is the main stress in "examination"?', 'ex-am-i-NA-tion', 'EX-am-i-na-tion', 'ex-AM-i-na-tion', 'ex-am-I-na-tion', 'The stress falls just before "-tion".'],
  ['Which word has the same vowel sound as the one in "seat"?', 'machine', 'sit', 'head', 'great', '"Machine" ends with the long "ee" sound.'],
  ['Which word has the same vowel sound as the one in "cup"?', 'blood', 'food', 'put', 'bird', '"Blood" sounds like "bud".'],
  ['Which word has the same vowel sound as the one in "bird"?', 'word', 'beard', 'board', 'bard', '"Word" and "bird" share the long "er" sound.'],
  ['Which word has the same vowel sound as the one in "day"?', 'weigh', 'height', 'said', 'key', '"Weigh" sounds like "way".'],
  ['Which word has the same vowel sound as the one in "go"?', 'sew', 'now', 'do', 'lot', '"Sew" sounds like "so".'],
  ['Which word rhymes with "though"?', 'dough', 'cough', 'rough', 'through', '"Dough" sounds like "doe".'],
  ['Which word has a silent "b"?', 'comb', 'cabin', 'bamboo', 'amber', 'The "b" in "comb" is not said.'],
  ['Which word has a silent "t"?', 'listen', 'winter', 'after', 'sister', '"Listen" is said "LIS-en".'],
  ['In which word does "ch" sound like "k"?', 'chorus', 'chair', 'cheap', 'church', '"Chorus" begins with a "k" sound.'],
  ['Which word begins with the same sound as "sure"?', 'sugar', 'sun', 'soap', 'sea', 'Both begin with the "sh" sound.'],
  ['Which word begins with the same sound as "this"?', 'those', 'think', 'three', 'thank', '"This" and "those" use the voiced "th".'],
  ['Which word has a silent "w"?', 'answer', 'swim', 'twin', 'sweet', '"Answer" is said "AN-ser".'],
];

const PASSAGES: { text: string; rows: Row[] }[] = [
  {
    text: 'When the rains failed for the second year, the farmers of Ode did not wait for help. Led by Mama Ronke, a retired teacher, they dug a shallow pond at the lowest point of the village to catch what little water fell. Many laughed at first, for the clouds were thin and the ground was hard. By the third month, however, the pond held enough to water the vegetable beds every evening. The harvest was small, but it was the only one in the district, and traders travelled two days to buy from it.',
    rows: [
      ['Why did the farmers dig the pond?', 'to collect the little rain that fell', 'to keep fish for sale', 'to stop the village flooding', 'because the government ordered it', 'The passage says it was dug "to catch what little water fell".'],
      ['How did many people react at first?', 'They mocked the idea.', 'They joined eagerly.', 'They reported it.', 'They ignored the drought.', '"Many laughed at first."'],
      ['Why did traders travel so far?', 'No other village in the district had a harvest.', 'The vegetables were very cheap.', 'Mama Ronke invited them.', 'The harvest was unusually large.', 'It "was the only one in the district".'],
      ['What can we infer about Mama Ronke?', 'She takes the lead in solving problems.', 'She is still a teacher.', 'She is a rich trader.', 'She dislikes farming.', 'She led the villagers to act without waiting.'],
      ['The best title for the passage is', 'A village that helped itself', 'The dangers of rain', 'How to trade vegetables', 'Life of a retired teacher', 'The passage is about the villagers solving their own problem.'],
    ],
  },
  {
    text: 'Sleep is often the first thing a student gives up before an examination. It seems a fair trade: one night of rest for eight more hours with the books. Yet the brain does not simply switch off during sleep. It sorts what was studied during the day and stores it where it can be found again. A student who reads all night may recognise a page the next morning and still be unable to recall what it said. Shorter study, followed by proper rest, usually serves better than a heroic vigil.',
    rows: [
      ['According to the writer, what does the brain do during sleep?', 'It organises and stores what was studied.', 'It stops working completely.', 'It forgets the day\'s lessons.', 'It reads the pages again.', 'It "sorts what was studied" and "stores it".'],
      ['Why does staying up seem a fair trade?', 'It appears to give more study time.', 'Sleep is a waste.', 'Night is quieter.', 'Examiners expect it.', 'One night is exchanged for "eight more hours with the books".'],
      ['"Vigil" in the last sentence means', 'staying awake all night', 'a short nap', 'a study group', 'an examination', 'A vigil is a period of keeping awake.'],
      ['What problem may the all-night reader face?', 'failing to remember what was read', 'losing the books', 'being late', 'being unable to see the page', 'They may recognise a page yet not recall it.'],
      ['The writer\'s attitude to studying all night is', 'disapproving', 'admiring', 'indifferent', 'amused', 'The writer says rest "usually serves better".'],
    ],
  },
  {
    text: 'The first mobile phone repairer on Adeniyi Street learned his trade from a broken handset and a borrowed screwdriver. Today there are eleven stalls on the street, and most of their owners were once his apprentices. He charged them no fee. Instead, each was required to work beside him for a year and, later, to train one other person on the same terms. Some competitors now take customers he would once have had. Asked whether he regrets it, he points out that people cross the city to reach a street where almost anything can be fixed.',
    rows: [
      ['How did the first repairer learn?', 'by teaching himself', 'at a technical college', 'from an older repairer', 'from a manufacturer', 'He learned from "a broken handset and a borrowed screwdriver".'],
      ['What did an apprentice have to give?', 'a year of work and later the training of another', 'a large fee', 'a share of profits for life', 'a set of tools', 'These were the terms; "he charged them no fee".'],
      ['What disadvantage has he suffered?', 'He has lost some customers to former apprentices.', 'He has closed his stall.', 'His apprentices never paid him.', 'The street is deserted.', '"Some competitors now take customers he would once have had."'],
      ['Why does he not regret it?', 'The whole street now attracts people.', 'He has retired.', 'He still charges the others.', 'He has no competitors.', 'People "cross the city to reach" the street.'],
      ['"On the same terms" means', 'under the same conditions', 'in the same words', 'at the same time', 'for the same customers', '"Terms" here means conditions.'],
    ],
  },
];

export interface Topic {
  key: TopicKey;
  title: string;
  lesson: string[];
}

export const TOPICS: Topic[] = [
  { key: 'comprehension', title: 'Comprehension', lesson: ['Read the questions first, so you know what to look for.', 'Answer only from the passage, not from what you already know.', 'For "infer" questions, choose what the passage clearly suggests.', 'For a title, pick the one that covers the whole passage, not one sentence of it.'] },
  { key: 'similar', title: 'Similar meanings', lesson: ['Read the whole sentence: a word changes meaning with its context.', 'Replace the word in capitals with each option and see which keeps the meaning.', 'Be wary of options that only look or sound like the word.'] },
  { key: 'opposite', title: 'Opposites', lesson: ['Say the meaning of the word first, then look for its reverse.', 'A synonym is often placed among the options as a trap.', 'Prefixes help: un-, dis-, in- and im- often make opposites.'] },
  { key: 'gap', title: 'Grammar and concord', lesson: ['"Each", "every", "one of" and "neither of" take a singular verb.', 'With "neither… nor" and "either… or", the verb agrees with the nearer subject.', '"Together with" and "as well as" do not make a subject plural.', 'Learn fixed pairs: insist on, good at, comply with, different from.'] },
  { key: 'idiom', title: 'Idioms', lesson: ['An idiom does not mean what its words say.', 'Rule out the answer that takes the words literally.', 'Learn them in sentences, not as lists.'] },
  { key: 'oral', title: 'Stress and sounds', lesson: ['Words ending in -tion, -ic and -ity are usually stressed just before the ending.', 'Judge sounds by how a word is said, not how it is spelt.', 'Say the word quietly to yourself before choosing.'] },
];

const ROWS: Record<Exclude<TopicKey, 'comprehension'>, Row[]> = { similar: BANK.similar, opposite: BANK.opposite, gap: BANK.gap, idiom: BANK.idiom, oral };

/** `count` rows starting where set number `set` begins, wrapping round the bank. */
function take(topic: Exclude<TopicKey, 'comprehension'>, set: number, count: number): Item[] {
  const rows = ROWS[topic];
  return Array.from({ length: count }, (_, i) => ({ topic, row: rows[(set * count + i) % rows.length] }));
}

function passageItems(set: number): Item[] {
  const p = PASSAGES[set % PASSAGES.length];
  return p.rows.map((row) => ({ topic: 'comprehension', row, passage: p.text }));
}

/** A short set for one topic; the next attempt gets the next set. */
export const practiceSet = (topic: TopicKey, attempt: number): Item[] =>
  topic === 'comprehension' ? passageItems(attempt) : take(topic, attempt, 10);

export const PAPER_MINUTES = 25;

/** A 40-question paper across every topic. */
export const paper = (number: number): Item[] => [
  ...passageItems(number),
  ...take('similar', number, 8),
  ...take('opposite', number, 8),
  ...take('gap', number, 9),
  ...take('idiom', number, 5),
  ...take('oral', number, 5),
];
