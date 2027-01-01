// The Reading Room. Everything here is written for Curi, so it can be shown in full.
import type { Row } from '../exam/bank';

export interface Chapter {
  title: string;
  paragraphs: string[];
  /** The chapter in simple English. */
  summary: string;
  words: [word: string, meaning: string][];
  questions: Row[];
}

export interface Book {
  id: string;
  shelf: 'story' | 'idea';
  title: string;
  blurb: string;
  chapters: Chapter[];
}

export const BOOKS: Book[] = [
  {
    id: 'the-tailors-ledger',
    shelf: 'story',
    title: "The Tailor's Ledger",
    blurb: 'A young apprentice finds a debt in an old book, and has to decide what to do with it.',
    chapters: [
      {
        title: 'The old book',
        paragraphs: [
          'Ifeoma had been at Baba Sule\'s tailoring shop for three weeks when the rain trapped her there alone. To pass the time, she began to tidy the shelf that nobody ever touched. Behind a tin of rusty buttons lay a ledger, its cover soft with age.',
          'Most of the pages were ordinary: names, measurements, the price of a gown. But one page had been folded down. It said, in careful letters, "Mrs Adaeze Nwosu. Paid in full. 80,000 naira. Wedding clothes." Below it, in fresher ink, someone had added a single word: "Never."',
          'Ifeoma read it twice. Never what? Never made? Outside, the gutter overflowed, and she heard Baba Sule\'s motorcycle cough to a stop.',
        ],
        summary: 'While tidying during a storm, Ifeoma finds an old record book. One page shows that a woman paid for wedding clothes, and someone later wrote "Never" under it.',
        words: [
          ['apprentice', 'a person learning a trade from a skilled worker'],
          ['ledger', 'a book for recording money'],
          ['ordinary', 'usual, not special'],
          ['overflowed', 'came over the top'],
        ],
        questions: [
          ['Why was Ifeoma alone in the shop?', 'The rain kept her there.', 'Baba Sule had closed early.', 'She had slept there.', 'She was hiding.', 'The first line says "the rain trapped her there alone".'],
          ['What made one page stand out?', 'It had been folded down.', 'It was torn.', 'It was written in red.', 'It had a photograph.', '"One page had been folded down."'],
          ['What does the word "fresher" tell us?', '"Never" was added after the rest.', 'The page was wet.', 'Ifeoma wrote it.', 'The book was new.', 'Fresher ink means it was written later.'],
        ],
      },
      {
        title: 'The question',
        paragraphs: [
          'She should have put the book back. Instead she held it out and asked, "Baba, who is Mrs Nwosu?"',
          'The old man did not answer at once. He hung his wet cap on the nail, sat down behind the machine and threaded a needle that did not need threading. "Twelve years ago," he said at last, "a fire took my first shop. It took her cloth with it, and the money was already spent on my son\'s hospital."',
          '"Did you tell her?" Ifeoma asked. He shook his head. "I moved to this side of town. Every year I said, next year I will find her." He reached for the ledger and closed it gently. "Some debts grow heavier the longer you carry them."',
        ],
        summary: 'Baba Sule explains that a fire destroyed the cloth, and he had already spent the money on his sick son. He moved away and never told the customer.',
        words: [
          ['threaded', 'put thread through a needle'],
          ['debts', 'money or favours owed'],
          ['gently', 'softly and carefully'],
        ],
        questions: [
          ['What happened to the cloth?', 'It burnt in a fire.', 'It was stolen.', 'Baba sold it.', 'It was never bought.', '"A fire took my first shop. It took her cloth with it."'],
          ['Why did Baba thread a needle that did not need it?', 'He needed time before answering.', 'He was busy.', 'His eyes were weak.', 'He wanted to sew her clothes.', 'People often busy their hands when a question is hard.'],
          ['"Some debts grow heavier" means that', 'guilt increases the longer it is left', 'the money earns interest', 'the book gets bigger', 'old cloth weighs more', 'He is speaking about how it feels.'],
        ],
      },
      {
        title: 'The search',
        paragraphs: [
          'Ifeoma did not argue. But that evening she asked her aunt, who sold provisions near the old market, whether she remembered a Mrs Nwosu. Her aunt remembered everybody. "The nurse? Her wedding was in borrowed lace. She lives behind the Methodist school now."',
          'Ifeoma carried the news to the shop like a hot pot, unsure where to set it down. Baba Sule listened, and for a long time the only sound was the ticking of the wall clock.',
          '"She will insult me," he said. "Maybe," said Ifeoma. "Maybe she will not. But you will know." He looked at his hands, which had made a thousand garments, and then at the drawer where he kept his savings for a new machine.',
        ],
        summary: 'Ifeoma learns where Mrs Nwosu now lives. Baba fears her anger, but begins to think about using his savings to repay her.',
        words: [
          ['provisions', 'food and household goods'],
          ['garments', 'pieces of clothing'],
          ['savings', 'money put aside for later'],
        ],
        questions: [
          ['How did Ifeoma find Mrs Nwosu?', 'Through her aunt.', 'Through the ledger.', 'At the school.', 'From Baba Sule.', 'Her aunt "remembered everybody".'],
          ['"Like a hot pot" suggests the news was', 'difficult to pass on', 'about cooking', 'very old', 'untrue', 'She was unsure how to bring it up.'],
          ['Why does Baba look at the drawer?', 'He is thinking of repaying her.', 'He wants to hide the book.', 'The clock is inside.', 'He fears a thief.', 'His savings are there.'],
        ],
      },
      {
        title: 'The visit',
        paragraphs: [
          'They went on Sunday. Mrs Nwosu opened the door in her house slippers and did not recognise him until he said the word "lace". Her face changed. Baba Sule held out an envelope and told her everything, without decorating any of it.',
          'She did not take the envelope at first. "I thought you had run off to enjoy my money," she said. "I cried for a week." He nodded. There was nothing to add.',
          'At last she took it and counted slowly. Then she disappeared inside and returned with a bundle of blue cloth. "My daughter marries in April," she said. "This time, finish it." On the way home Ifeoma noticed that Baba was walking faster than she had ever seen him walk.',
        ],
        summary: 'Baba tells Mrs Nwosu the truth and repays her. She is hurt, but then trusts him to sew for her daughter. He leaves feeling lighter.',
        words: [
          ['recognise', 'to know someone you have seen before'],
          ['decorating', 'here, making a story sound better than it is'],
          ['bundle', 'things tied or held together'],
        ],
        questions: [
          ['What had Mrs Nwosu believed all these years?', 'That he had run off with her money.', 'That the shop had burnt.', 'That he had died.', 'That her cloth was safe.', '"I thought you had run off to enjoy my money."'],
          ['Why does she bring out new cloth?', 'She is giving him another chance.', 'She wants to shame him.', 'She is selling it.', 'It is the old lace.', '"This time, finish it."'],
          ['Why was Baba walking faster?', 'A burden had lifted.', 'It was raining.', 'He was angry.', 'He was late for work.', 'The debt no longer weighs on him.'],
        ],
      },
    ],
  },
  {
    id: 'money-that-grows',
    shelf: 'idea',
    title: 'Money that grows on itself',
    blurb: 'Compound growth, in two minutes.',
    chapters: [
      {
        title: 'Money that grows on itself',
        paragraphs: [
          'Suppose you save 10,000 naira and it earns ten per cent a year. After one year you have 11,000. In the second year you earn ten per cent again, but now on 11,000, so you gain 1,100 and not 1,000.',
          'This is called compound growth: your gains begin to earn gains of their own. The difference looks tiny at first and becomes large with time, which is why starting early often matters more than starting big.',
          'It works against you too. A debt that charges interest on unpaid interest grows in exactly the same way. And remember that rising prices reduce what your money can buy, so a high rate is not always a real gain.',
        ],
        summary: 'You can earn money on money you have already earned. Over many years this adds up a lot, for savings and for debts.',
        words: [
          ['suppose', 'imagine that'],
          ['compound', 'built on what was added before'],
          ['interest', 'money paid for the use of money'],
        ],
        questions: [
          ['Why is the second year\'s gain bigger?', 'It is worked out on a larger sum.', 'The rate doubles.', 'You add more money.', 'Banks give a bonus.', 'Ten per cent of 11,000 is 1,100.'],
          ['According to the passage, what often matters most?', 'starting early', 'starting big', 'changing banks', 'spending less on food', '"Starting early often matters more than starting big."'],
          ['When can compound growth harm you?', 'when you owe a debt', 'when you save early', 'when prices fall', 'never', '"It works against you too."'],
        ],
      },
    ],
  },
  {
    id: 'listen-first',
    shelf: 'idea',
    title: 'Listen before you answer',
    blurb: 'A habit that makes people want to talk to you.',
    chapters: [
      {
        title: 'Listen before you answer',
        paragraphs: [
          'Many of us do not really listen. We wait for our turn to speak. While the other person is talking, we are busy preparing a reply, and we miss what they actually mean.',
          'Try this instead. When they finish, repeat the main point in your own words: "So you are worried the work will not be ready by Friday?" If you have it wrong, they will correct you. If you have it right, they will feel heard.',
          'It takes a few seconds and can prevent a long quarrel. It helps in an interview too, because it shows you understood the question before you answered it.',
        ],
        summary: 'Instead of planning your reply while someone talks, listen, then say their point back to check you understood.',
        words: [
          ['preparing', 'getting ready'],
          ['prevent', 'to stop something from happening'],
          ['quarrel', 'an angry argument'],
        ],
        questions: [
          ['What mistake do many people make?', 'planning a reply instead of listening', 'speaking too softly', 'asking too many questions', 'agreeing too quickly', '"We wait for our turn to speak."'],
          ['Why repeat the main point?', 'to check you understood it', 'to win the argument', 'to waste time', 'to show off your English', 'If it is wrong, they can correct you.'],
          ['How does it help in an interview?', 'It shows you understood the question.', 'It makes the interview shorter.', 'It avoids all questions.', 'It impresses by volume.', 'The last sentence says so.'],
        ],
      },
    ],
  },
];
