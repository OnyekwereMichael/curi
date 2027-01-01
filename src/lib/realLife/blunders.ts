// Spot the Blunder: a short group chat where some messages have a mistake. Written once.

export interface Line {
  who: string;
  text: string;
  /** Present only when the message has a mistake. */
  fix?: string;
  why?: string;
}

export interface Round {
  id: string;
  title: string;
  lines: Line[];
}

const ok = (who: string, text: string): Line => ({ who, text });
const bad = (who: string, text: string, fix: string, why: string): Line => ({ who, text, fix, why });

export const ROUNDS: Round[] = [
  { id: 'study-group', title: 'Study group', lines: [
    ok('Ada', 'Are we still meeting at four?'),
    bad('Emeka', 'I am looking forward to see you all.', 'I am looking forward to seeing you all.', 'After "look forward to", use the -ing form.'),
    ok('Zainab', 'I might be a little late.'),
    bad('Emeka', 'She have the past questions.', 'She has the past questions.', '"She" takes "has".'),
    ok('Ada', 'Good. I will bring the textbook.'),
    bad('Zainab', 'We need to discuss about chapter two.', 'We need to discuss chapter two.', '"Discuss" does not take "about".'),
  ] },
  { id: 'office', title: 'Office chat', lines: [
    ok('Manager', 'The client is coming on Friday.'),
    bad('Tunde', 'I have gathered all the informations.', 'I have gathered all the information.', '"Information" has no plural.'),
    ok('Ngozi', 'I will prepare the slides tonight.'),
    ok('Manager', 'Thank you both.'),
    bad('Tunde', 'Please revert back to me on the timing.', 'Please get back to me on the timing.', '"Revert" does not mean "reply", and "back" repeats it.'),
    bad('Ngozi', 'Between you and I, we are ready.', 'Between you and me, we are ready.', 'After "between", use "me".'),
  ] },
  { id: 'family', title: 'Family group', lines: [
    bad('Mum', 'Who off the light in the kitchen?', 'Who turned off the light in the kitchen?', '"Off" is not a verb here.'),
    ok('Chidi', 'It was not me, I promise.'),
    bad('Ife', 'I did not saw anyone there.', 'I did not see anyone there.', 'After "did not", use the base form.'),
    ok('Dad', 'Dinner is at seven tonight.'),
    ok('Chidi', 'Can I invite a friend?'),
    bad('Mum', 'Yes, but he should not come with empty hand.', 'Yes, but he should not come empty-handed.', 'The expression is "empty-handed".'),
  ] },
  { id: 'match-day', title: 'Match day', lines: [
    ok('Seun', 'Who is watching the match tonight?'),
    bad('Bola', 'Me I am going to watched it.', 'I am going to watch it.', 'Say "going to watch", and drop the extra "Me".'),
    bad('Kemi', 'Their playing very well this season.', "They're playing very well this season.", '"They\'re" means "they are".'),
    ok('Seun', 'The captain is in great form.'),
    bad('Bola', 'He is more better than last year.', 'He is better than last year.', '"Better" already compares.'),
    ok('Kemi', 'Let us meet at my place.'),
  ] },
  { id: 'market', title: 'Weekend plans', lines: [
    ok('Amaka', 'I am going to the market on Saturday.'),
    bad('Joy', 'Can you borrow me your bag?', 'Can you lend me your bag?', 'You lend to someone; you borrow from someone.'),
    ok('Amaka', 'Sure, I have two.'),
    bad('Femi', 'I have been in this town since three years.', 'I have been in this town for three years.', 'Use "for" with a length of time.'),
    ok('Joy', 'Time really flies.'),
    bad('Femi', 'There are less people there in the morning.', 'There are fewer people there in the morning.', 'Use "fewer" for things you can count.'),
  ] },
  { id: 'job-hunt', title: 'Job hunt', lines: [
    ok('Sani', 'I have an interview on Monday!'),
    ok('Uche', 'Congratulations. You deserve it.'),
    bad('Halima', 'Let me give you an advice.', 'Let me give you some advice.', '"Advice" cannot take "an".'),
    bad('Sani', 'I am knowing the company very well.', 'I know the company very well.', '"Know" is not used in the -ing form like this.'),
    ok('Uche', 'Arrive at least fifteen minutes early.'),
    bad('Halima', 'Each of the candidate will be tested.', 'Each of the candidates will be tested.', '"Each of" is followed by a plural.'),
  ] },
  { id: 'rainy-day', title: 'Rainy day', lines: [
    bad('Dapo', 'Its raining heavily over here.', "It's raining heavily over here.", '"It\'s" means "it is".'),
    ok('Ruth', 'Same here. The road is flooded.'),
    bad('Dapo', 'I cannot be able to come.', 'I will not be able to come.', '"Cannot" and "be able to" say the same thing.'),
    ok('Ruth', 'That is fine. Stay safe.'),
    ok('Musa', 'We can move it to tomorrow.'),
    bad('Dapo', 'I am agree with you.', 'I agree with you.', '"Agree" is a verb, so no "am".'),
  ] },
  { id: 'campus', title: 'Campus gist', lines: [
    ok('Tobi', 'The results are out.'),
    bad('Lara', 'Where is you seeing it?', 'Where are you seeing it?', '"You" takes "are".'),
    ok('Tobi', 'On the school portal.'),
    bad('Kunle', 'The network don\'t work in my hostel.', "The network doesn't work in my hostel.", 'A single thing takes "doesn\'t".'),
    ok('Lara', 'Use mine when you get here.'),
    bad('Kunle', 'Okay, I will return back by six.', 'Okay, I will be back by six.', '"Return" already means "come back".'),
  ] },
];
