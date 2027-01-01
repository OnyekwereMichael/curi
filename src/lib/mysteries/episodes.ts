// Curi Mysteries, season one. A continuing story: the player is the detective. A polite, correct
// reply earns a secret clue; a rude or broken one does not. All written for Curi.

export interface Option {
  text: string;
  reply: string;
  /** Set on the one good reply: what the person tells you because you asked well. */
  secret?: string;
}

export interface Beat {
  /** Evidence everyone sees. The case can always be solved from these and what people say. */
  clue?: { from: string; text: string };
  who: string;
  line: string;
  options: Option[];
}

export interface Episode {
  id: string;
  title: string;
  opening: string;
  beats: Beat[];
  question: string;
  suspects: string[];
  answer: string;
  proof: string;
  cliffhanger: string;
}

export const EPISODES: Episode[] = [
  {
    id: 'class-money',
    title: 'The Missing Class Money',
    opening: 'The class rep, Amaka Obi, pulls you aside after lectures. The handout money has disappeared, and she wants you to find it.',
    question: 'Who took the envelope?',
    suspects: ['Tunde, the treasurer', 'Kemi, a course mate', 'Dr Okoro, the course adviser'],
    answer: 'Kemi, a course mate',
    proof: 'Kemi spoke of a "brown envelope". Amaka told only you what colour it was.',
    cliffhanger: 'Kemi starts to cry. "I took it," she says, "but I was told to." She shows you a message. It came from Amaka\'s own number.',
    beats: [
      {
        clue: { from: "Amaka's note to you", text: 'I put ₦48,000 in a brown envelope, put it in my bag at 1:30 and left the bag on my seat in Hall B. At 2:15 it was gone. You are the only person I have told.' },
        who: 'Tunde',
        line: 'Why are you asking me? I left before 2 o\'clock.',
        options: [
          { text: 'Sorry to bother you. Could you tell me what you saw before you left?', reply: 'Since you ask nicely, yes.', secret: 'Tunde: "When I left the hall, Kemi was still sitting beside Amaka\'s seat."' },
          { text: 'Stop lying. We know it was you.', reply: 'Then don\'t ask me anything. Goodbye.' },
          { text: 'Tell me what you was seeing before you go.', reply: 'What? I have nothing to tell you.' },
        ],
      },
      {
        clue: { from: 'The gate book', text: 'Tunde A. Signed out: 2:25 p.m.' },
        who: 'Dr Okoro',
        line: 'You want to know about Tunde? I am rather busy.',
        options: [
          { text: 'Oga, just answer me quick.', reply: 'You may leave my office.' },
          { text: 'I understand, ma. Could you spare one minute? It is important.', reply: 'One minute, then.', secret: 'Dr Okoro: "Tunde was in my office from 2:00 to 2:20, asking for help with his mother\'s hospital bill. He did not want anyone to know."' },
          { text: 'I will like you answering me now.', reply: 'I did not understand that. Come back later.' },
        ],
      },
      {
        who: 'Kemi',
        line: 'I don\'t know anything about any brown envelope. I didn\'t even go near her seat.',
        options: [
          { text: 'You must be the thief.', reply: 'How dare you!' },
          { text: 'Okay. Where was you by 2 o\'clock?', reply: 'Around. Why?' },
          { text: 'I see. Would you mind telling me where you were at 2 o\'clock?', reply: 'I was in the hall, reading.', secret: 'Kemi admits she was in the hall at 2 o\'clock.' },
        ],
      },
    ],
  },
  {
    id: 'the-message',
    title: 'The Message',
    opening: 'The message on Kemi\'s phone says: "Keep the envelope from my bag for me. Don\'t tell anyone." It was sent from Amaka\'s number at 1:40.',
    question: 'Who sent the message?',
    suspects: ['Amaka, the class rep', 'Femi, who runs the photocopy shop', 'Tunde, the treasurer'],
    answer: 'Femi, who runs the photocopy shop',
    proof: 'Femi said his shop was locked from 1 to 3. At 1:40 the door was open and a man in his red cap was holding a phone.',
    cliffhanger: 'Femi sits down slowly. "Yes, I sent it. Kemi was to bring me the money." He looks up. "She never came." So where is it?',
    beats: [
      {
        who: 'Amaka',
        line: 'I never sent that! My phone was charging at Femi\'s shop from 1 o\'clock until 3.',
        options: [
          { text: 'I believe you. Did you see anyone near your phone when you left it?', reply: 'Let me think.', secret: 'Amaka: "Femi watched me type my password when I dropped it off."' },
          { text: 'You are only saying that.', reply: 'If you don\'t believe me, find someone else.' },
          { text: 'Who is it that touch your phone?', reply: 'I have told you what I know.' },
        ],
      },
      {
        who: 'Femi',
        line: 'Nobody touched any phone. I locked the shop at 1, went to pray and came back at 3.',
        options: [
          { text: 'You are hiding something, abi?', reply: 'Please leave my shop.' },
          { text: 'Thank you. Do you mind if I ask who else has a key?', reply: 'Only me.', secret: 'Femi says nobody else has a key to the shop.' },
          { text: 'Who else is having the key of here?', reply: 'Buy something or go.' },
        ],
      },
      {
        clue: { from: 'A photo on the shop wall', text: 'Femi at his counter, in the red cap he wears every day.' },
        who: 'Tunde',
        line: 'I passed the shop at 1:40. The door was open, and a man in a red cap was holding a phone.',
        options: [
          { text: 'Why you didn\'t said this before?', reply: 'Because nobody asked me.' },
          { text: 'That is very helpful, thank you. What did the phone look like?', reply: 'It was hard to miss.', secret: 'Tunde: "The phone had a purple case, like Amaka\'s."' },
          { text: 'Finally you are useful.', reply: 'And now I am leaving.' },
        ],
      },
    ],
  },
  {
    id: 'locker-seven',
    title: 'Locker Seven',
    opening: 'Kemi confesses the rest. She was afraid, so at 2:05 she locked the envelope in class locker 7. At 4 o\'clock the locker was empty.',
    question: 'Who opened locker 7?',
    suspects: ['Amaka Obi', 'Dr Ada Okoro', 'Mr Bello, the gateman'],
    answer: 'Amaka Obi',
    proof: 'The key was signed "A.O." at 3:05. Dr Okoro was chairing a meeting then, but Amaka, who said she was at the clinic, did not arrive until 3:40.',
    cliffhanger: '"I took it," Amaka says. "Kemi texted me where it was. But count Tunde\'s figures. Ask him where the other ₦30,000 went."',
    beats: [
      {
        clue: { from: 'The key book', text: 'Spare key, locker 7. Taken 3:05, returned 3:15. Signed: A.O.' },
        who: 'Mr Bello',
        line: 'People collect keys all day. I give the key, they sign. I don\'t study faces.',
        options: [
          { text: 'Good afternoon, sir. Do you remember anything at all about the person?', reply: 'Good afternoon. Maybe one thing.', secret: 'Mr Bello: "It was a young voice. A student, I think."' },
          { text: 'So you don\'t do your work.', reply: 'Then ask somebody who does.' },
          { text: 'You can\'t remember nothing?', reply: 'No.' },
        ],
      },
      {
        clue: { from: 'Staff meeting minutes', text: '2:30 to 4:00 p.m. Dr Ada Okoro chaired the whole meeting.' },
        who: 'Dr Okoro',
        line: 'A.O. are my initials, I know. But they are not only mine.',
        options: [
          { text: 'So it is you, then?', reply: 'Be very careful, young person.' },
          { text: 'Who else is bearing it?', reply: 'Think about it yourself.' },
          { text: 'Of course, ma. Do you know anyone else with those initials?', reply: 'Your own class rep.', secret: 'Dr Okoro: "Amaka asked me on Monday where spare keys are kept."' },
        ],
      },
      {
        clue: { from: "Amaka's clinic card", text: 'Amaka Obi. Arrived: 3:40 p.m.' },
        who: 'Amaka',
        line: 'At 3 o\'clock I was at the clinic. I have the card to prove it.',
        options: [
          { text: 'I see. May I look at the card again with you?', reply: 'If you must.', secret: 'Amaka will not meet your eyes when you read out "3:40".' },
          { text: 'You are a liar like the others.', reply: 'I am the one who asked you to help!' },
          { text: 'The card is showing that you are not being there.', reply: 'You are not making sense.' },
        ],
      },
    ],
  },
  {
    id: 'account-book',
    title: 'The Account Book',
    opening: 'Amaka hands you the treasurer\'s book: 39 students paid ₦2,000 each. Only ₦48,000 reached her.',
    question: 'Who has the missing ₦30,000?',
    suspects: ['Tunde kept it', 'Amaka kept it', 'Nobody: it was spent for the class'],
    answer: 'Nobody: it was spent for the class',
    proof: '39 students at ₦2,000 is ₦78,000. ₦48,000 went to Amaka and ₦30,000 paid for printing, with a receipt.',
    cliffhanger: 'Case closed. That night your phone buzzes. It is Dr Okoro: "Come early tomorrow. The exam questions are gone." To be continued.',
    beats: [
      {
        who: 'Tunde',
        line: 'You think I ate the money. Everyone does.',
        options: [
          { text: 'Did you chop it or not?', reply: 'You have already decided.' },
          { text: 'I have not decided anything. Could you show me where it went?', reply: 'Thank you. Nobody else asked.', secret: 'Tunde: "Ask Femi about printing. I paid him before all this started."' },
          { text: 'Explain me where the money gone.', reply: 'Explain yourself first.' },
        ],
      },
      {
        clue: { from: 'A printed receipt', text: 'Femi\'s Copy Shop. Received ₦30,000 from Tunde A. for class handouts.' },
        who: 'Femi',
        line: 'That receipt? It is old business. I don\'t want more trouble.',
        options: [
          { text: 'I understand. Could you kindly confirm that it is yours?', reply: 'Yes, it is mine.', secret: 'Femi: "He paid in full. The handouts are still in my back room."' },
          { text: 'You like trouble too much.', reply: 'No comment.' },
          { text: 'Confirm me this paper now.', reply: 'No comment.' },
        ],
      },
      {
        who: 'Amaka',
        line: 'He should have told me. How was I to know?',
        options: [
          { text: 'It is your fault for not asking.', reply: 'That is unfair.' },
          { text: 'You people should be telling yourself things.', reply: 'What do you mean?' },
          { text: 'I can see why you were worried. Shall we count it together?', reply: 'Yes. Let us do that.', secret: 'Amaka counts with you and goes quiet.' },
        ],
      },
    ],
  },
];
