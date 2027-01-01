// Real Talk: a short everyday story played by tapping a reply. Written once, so playing costs nothing.

export interface Option {
  text: string;
  /** What the other person says back. */
  reaction: string;
  /** 0 to 2 each. */
  polite: number;
  clear: number;
  english: number;
  why: string;
}

export interface Turn {
  says: string;
  options: Option[];
}

export interface Moment {
  id: string;
  title: string;
  who: string;
  setting: string;
  /** Used by "Practise this with Curi" (10 to 200 characters). */
  practise: string;
  turns: Turn[];
}

const o = (text: string, polite: number, clear: number, english: number, reaction: string, why: string): Option =>
  ({ text, polite, clear, english, reaction, why });
const t = (says: string, ...options: Option[]): Turn => ({ says, options });

export const MOMENTS: Moment[] = [
  {
    id: 'saturday-shift', title: 'The Saturday shift', who: 'Your boss', setting: "You can't work on Saturday.",
    practise: 'My boss wants me to work on Saturday and I cannot. I need to say no politely and offer another time.',
    turns: [
      t('Can you come in on Saturday? We are behind.',
        o("No, I can't.", 0, 2, 2, 'Oh. Okay.', 'Clear, but blunt. A reason or another offer would soften it.'),
        o("I'm sorry, I already have a commitment on Saturday.", 2, 2, 2, 'I see. That is a pity.', 'Polite, honest and clear.'),
        o('I will not be able to coming on Saturday.', 1, 1, 0, 'Sorry, you will not what?', 'Say "able to come", not "able to coming".')),
      t('The report still has to be finished.',
        o('That is not my problem.', 0, 2, 2, 'Excuse me?', 'This sounds as if you do not care about the team.'),
        o('I can stay late on Friday to finish my part.', 2, 2, 2, 'Friday would really help.', 'Offering another time shows you want to help.'),
        o('Maybe somehow it can be done, I will see.', 1, 0, 1, 'So is that a yes or a no?', 'Too vague. Say what you will do and when.')),
      t('All right. Anything you need from me?',
        o('Please send me the latest figures by Friday morning.', 2, 2, 2, 'Done. Thank you for sorting it out.', 'A polite, specific request.'),
        o('Send figures.', 0, 1, 1, '...I will try.', 'This sounds like an order.'),
        o('Please revert back with the figures.', 2, 1, 0, 'Revert back? You mean reply?', 'Say "please reply" or "please send". "Revert back" is not correct.')),
    ],
  },
  {
    id: 'late-assignment', title: 'The late assignment', who: 'Your lecturer', setting: 'Your assignment is one day late.',
    practise: 'My assignment is late and I want to ask my lecturer for two more days to submit it.',
    turns: [
      t('I did not receive your assignment. What happened?',
        o('Sir, I was ill yesterday and could not finish it. I am sorry.', 2, 2, 2, 'I am sorry to hear that.', 'An apology and a clear reason.'),
        o('Ah, everybody was late now.', 0, 1, 1, 'I am asking about you.', 'Blaming others makes it worse.'),
        o('I didn\'t finished it, sir.', 1, 2, 0, 'You did not what?', 'After "didn\'t", use "finish".')),
      t('So when can I expect it?',
        o('Soon.', 1, 0, 2, '"Soon" is not a date.', 'Give a day.'),
        o('Could I please submit it by Thursday?', 2, 2, 2, 'Thursday. Not a day later.', '"Could I please" asks without demanding.'),
        o('I will like to submitting on Thursday.', 1, 1, 0, 'Try that again.', 'Say "I would like to submit".')),
      t('Do you have a medical note?',
        o('Why? You do not believe me?', 0, 2, 2, 'It is the rule, not a question of belief.', 'This challenges the lecturer.'),
        o('Yes, sir. I can bring it to your office tomorrow.', 2, 2, 2, 'Good. Bring it with the work.', 'Direct and helpful.'),
        o('I have it, the note is at home inside.', 1, 1, 0, 'Inside what?', 'Say "it is at home".')),
    ],
  },
  {
    id: 'rent', title: 'Rent is due', who: 'Your landlord', setting: 'You need two more weeks to pay.',
    practise: 'I want to ask my landlord for two more weeks to pay my rent.',
    turns: [
      t('Good evening. I am still waiting for the rent.',
        o('Good evening, sir. I wanted to speak with you about that.', 2, 2, 2, 'I am listening.', 'A greeting and an open start.'),
        o('I know. Stop disturbing me.', 0, 2, 2, 'Disturbing you? In my own house?', 'Rude, and it closes the door.'),
        o('Evening. About the rent, ehn, the thing is that, you see...', 1, 0, 1, 'Please, go straight to the point.', 'Say what you need in one sentence.')),
      t('What is the problem?',
        o('There is no money.', 1, 2, 2, 'And how long should I wait for money?', 'True, but it gives no plan.'),
        o('My salary is delayed. Could you give me two more weeks?', 2, 2, 2, 'Two weeks is a long time.', 'A reason and a clear request.'),
        o('My salary have not enter yet.', 1, 1, 0, 'Hmm.', 'Say "my salary has not come in yet".')),
      t('How do I know you will pay this time?',
        o('I can pay half on Friday and the rest in two weeks.', 2, 2, 2, 'Half on Friday. Fine, I accept.', 'A specific plan builds trust.'),
        o('You have to trust me.', 1, 1, 2, 'Trust does not pay bills.', 'Offer something they can check.'),
        o('I am promising you since that I will paid.', 1, 0, 0, 'You will what?', 'Say "I promise I will pay".')),
    ],
  },
  {
    id: 'interview', title: 'First interview', who: 'The interviewer', setting: 'You want this job.',
    practise: 'I have a job interview for an entry-level office job and I want to answer the questions well.',
    turns: [
      t('Tell me about yourself.',
        o('What do you want to know?', 1, 1, 2, 'Anything that matters for this job.', 'Be ready with a short answer.'),
        o('I studied accounting, and I enjoy organising records and solving problems.', 2, 2, 2, 'Good. That is useful here.', 'Short and linked to the job.'),
        o('Myself is Ada and I am graduate of accounting.', 1, 1, 0, 'I see.', 'Say "My name is Ada and I am an accounting graduate".')),
      t('What is your weakness?',
        o('I have no weakness.', 1, 2, 2, 'None at all? Hmm.', 'Nobody believes this.'),
        o('I used to avoid asking for help, so now I ask early.', 2, 2, 2, 'I like that you are working on it.', 'Honest, with what you are doing about it.'),
        o('I am always coming late.', 1, 2, 1, 'That worries me.', 'Choose a weakness you are fixing. "I often come late" is the usual form.')),
      t('Do you have any questions for us?',
        o('How much is the money?', 0, 2, 1, 'We will come to salary later.', 'Ask about the work first.'),
        o('What would success look like in the first three months?', 2, 2, 2, 'Excellent question.', 'It shows you want to do well.'),
        o('No, I don\'t have no question.', 1, 1, 0, 'Very well.', 'Two negatives. Say "I don\'t have any questions".')),
    ],
  },
  {
    id: 'faulty-phone', title: 'The faulty phone', who: 'The shop assistant', setting: 'The phone you bought last week keeps switching off.',
    practise: 'A phone I bought last week keeps switching off and I want the shop to replace it.',
    turns: [
      t('Good afternoon. How may I help?',
        o('Your shop sold me rubbish!', 0, 1, 2, 'Please calm down.', 'Anger makes people defend themselves.'),
        o('I bought this phone last week, and it keeps switching off.', 2, 2, 2, 'I am sorry about that.', 'When it happened and what is wrong.'),
        o('This phone I buy it is off off.', 1, 0, 0, 'Sorry, say that again?', 'Say "The phone I bought keeps going off".')),
      t('Did you drop it or get it wet?',
        o('No, it has not been dropped or touched water.', 2, 1, 1, 'All right.', 'Clearer: "No, I have not dropped it or got it wet."'),
        o('No, neither. I have been very careful with it.', 2, 2, 2, 'All right, I believe you.', 'A calm, complete answer.'),
        o('Are you calling me careless?', 0, 1, 2, 'No, I have to ask everyone.', 'The question was routine.')),
      t('We can repair it. It takes two weeks.',
        o('Since it is only a week old, could you replace it, please?', 2, 2, 2, 'Let me check... Yes, we can replace it.', 'Firm, polite and with a good reason.'),
        o('Okay.', 2, 1, 2, 'Fine. Come back in two weeks.', 'You accepted less than you wanted.'),
        o('I want that you replace it now now.', 0, 2, 0, 'You will have to speak to my manager.', 'Say "I would like you to replace it today".')),
    ],
  },
  {
    id: 'borrow-money', title: 'The friend who borrowed', who: 'Your friend', setting: 'They owe you money and want more.',
    practise: 'My friend still owes me money and is asking to borrow more. I want to say no kindly.',
    turns: [
      t('Please, can you lend me another five thousand?',
        o('You never paid the last one. Are you okay?', 0, 2, 2, 'Wow. So that is how you see me.', 'True, but it stings.'),
        o('I can\'t this time. You still owe me from last month.', 2, 2, 2, 'Oh. I had forgotten.', 'Kind, honest and clear.'),
        o('I can\'t able to lend you.', 1, 2, 0, 'Can\'t able?', 'Use "can\'t" or "am not able to", not both.')),
      t('It is urgent. I will pay everything next week.',
        o('I understand, but I can\'t lend more until the first one is paid.', 2, 2, 2, 'That is fair.', 'You show care and keep your limit.'),
        o('Hmm, let me see how it goes.', 1, 0, 2, 'So should I wait?', 'They still do not know your answer.'),
        o('No be my business.', 0, 1, 0, 'Okay o.', 'Too cold, even for a friend.')),
      t('So what should I do?',
        o('Would it help if I went with you to talk to your sister?', 2, 2, 2, 'Actually, yes. Thank you.', 'Help without money.'),
        o('Find your way.', 0, 2, 2, 'All right, then.', 'It ends the talk badly.'),
        o('You should to ask your sister.', 1, 2, 0, 'Maybe.', 'Say "You should ask", without "to".')),
    ],
  },
  {
    id: 'group-project', title: 'The silent teammate', who: 'Your coursemate', setting: 'They have done nothing on the group project.',
    practise: 'My teammate has done nothing on our group project and I need to talk to them about it.',
    turns: [
      t('Hey! How is the project going?',
        o('Fine for those of us doing it.', 0, 1, 2, 'What is that supposed to mean?', 'Sarcasm starts a fight.'),
        o('We need to talk. Your section has not come in yet.', 2, 2, 2, 'Ah. Yes, about that.', 'Direct without insulting.'),
        o('It is going, but you, you have not do anything.', 1, 2, 0, 'I have not what?', 'Say "you have not done anything".')),
      t('I have been so busy this week.',
        o('I understand. Which part can you still finish by Monday?', 2, 2, 2, 'I can do the introduction and references.', 'Understanding, then a clear next step.'),
        o('Everybody is busy.', 0, 2, 2, 'Fine, remove my name then.', 'It dismisses them.'),
        o('Okay, no problem at all.', 2, 0, 2, 'Great, thanks!', 'Now nothing will get done.')),
      t('What happens if I cannot finish?',
        o('Then we will have to tell the lecturer who did each part.', 2, 2, 2, 'No need. I will finish it.', 'A fair consequence, said calmly.'),
        o('You will see.', 0, 0, 2, 'Are you threatening me?', 'Say exactly what will happen.'),
        o('We will discuss about it.', 2, 1, 0, 'Okay...', '"Discuss" does not take "about".')),
    ],
  },
  {
    id: 'new-neighbour', title: 'The new neighbour', who: 'Your new neighbour', setting: 'You meet on the stairs.',
    practise: 'I am meeting a new neighbour for the first time and want to keep a friendly conversation going.',
    turns: [
      t('Hello, I just moved into flat three.',
        o('Okay.', 1, 0, 2, 'Right... see you.', 'It ends the conversation.'),
        o('Welcome! I am Tolu, from flat five.', 2, 2, 2, 'Nice to meet you, Tolu.', 'A welcome and an introduction.'),
        o('You are welcomed. Myself, Tolu.', 2, 1, 0, 'Thank you.', 'Say "Welcome" and "I am Tolu".')),
      t('Is the water supply good here?',
        o('It usually comes in the morning, so fill your drums early.', 2, 2, 2, 'That is very helpful, thank you.', 'Useful and friendly.'),
        o('You will find out.', 0, 0, 2, 'Oh. All right.', 'Unfriendly and unhelpful.'),
        o('Water is come on morning time.', 2, 1, 0, 'In the morning?', 'Say "Water comes in the morning".')),
      t('I should finish unpacking.',
        o('Knock if you need anything. I am in most evenings.', 2, 2, 2, 'I will. Thank you!', 'A warm way to end.'),
        o('Bye.', 1, 2, 2, 'Bye.', 'Fine, but a little flat.'),
        o('If you need anything, you can be knocking.', 2, 1, 0, 'Okay.', 'Say "you can knock".')),
    ],
  },
];
