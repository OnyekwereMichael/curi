// Goal Packs: 30 days of words, ready-to-use lines and a scored challenge. Written once.

export interface Word {
  word: string;
  meaning: string;
  /** Contains the word exactly, so it can be blanked for practice. */
  sentence: string;
}

export interface Pack {
  id: string;
  title: string;
  goal: string;
  challenge: string;
  lines: { when: string; text: string }[];
  words: Word[];
}

export const DAYS = 30;
export const WORDS_PER_DAY = 2;

const words = (block: string): Word[] =>
  block.trim().split('\n').map((row) => {
    const [word, meaning, sentence] = row.split('|');
    return { word, meaning, sentence };
  });

const lines = (...rows: [string, string][]) => rows.map(([when, text]) => ({ when, text }));

export const PACKS: Pack[] = [
  {
    id: 'interview',
    title: 'Job interview',
    goal: 'Answer interview questions clearly and with confidence.',
    challenge: 'A full interview for an entry-level job.',
    lines: lines(
      ['Tell me about yourself', 'I studied [your course], and I enjoy [something you do well]. I am looking for a role where I can put that to use.'],
      ['Why this company?', 'I like how your company [something specific], and I would be glad to contribute to it.'],
      ['Your strength', 'One of my strengths is staying organised, even when there is a lot to do.'],
      ['Your weakness', 'I used to avoid asking for help, so I now ask early when I am stuck.'],
      ['No experience yet', 'I have not done this job before, but I learn quickly. For example, I [a short example].'],
      ['Buying time', 'That is a good question. Let me think for a moment.'],
      ['Did not catch it', 'Sorry, could you please repeat the question?'],
      ['Your question to them', 'What would success look like in the first three months?'],
      ['Salary', 'I am open to discussing it. Could you share the range for this role?'],
      ['Closing', 'Thank you for your time. I enjoyed our conversation and I hope to hear from you.'],
    ),
    words: words(`
candidate|a person applying for a job|The panel asked each candidate the same questions.
vacancy|a job that is open|The company has a vacancy in accounts.
punctual|always on time|She is punctual and never misses a meeting.
diligent|careful and hard-working|A diligent worker checks the details.
initiative|acting without being told|He showed initiative by fixing the problem early.
deadline|the latest time to finish|We met the deadline with a day to spare.
colleague|someone you work with|I asked a colleague to check my figures.
collaborate|to work together|Our teams collaborate on every project.
adaptable|able to change easily|You must be adaptable when plans shift.
reliable|able to be trusted|A reliable person does what they promise.
experience|what you learn by doing|I gained experience during my internship.
qualification|proof you have studied or trained|This role needs a qualification in nursing.
strength|something you do well|Listening is my greatest strength.
weakness|something you need to improve|Public speaking used to be my weakness.
achieve|to succeed in doing|I want to achieve something useful here.
contribute|to add or help|I hope to contribute fresh ideas.
responsibility|a duty you must handle|Handling cash was my responsibility.
supervise|to watch over work|I will supervise two new staff.
efficient|working well without waste|We found a more efficient way to file records.
priority|what must come first|Customer safety is our priority.
confident|sure of yourself|He sounded confident but not proud.
enthusiastic|showing eager interest|She was enthusiastic about the role.
probation|a trial period in a new job|New staff serve three months of probation.
salary|monthly pay|The salary is paid on the last Friday.
negotiate|to discuss to reach a deal|You may negotiate the start date.
allowance|extra money for a purpose|The job includes a transport allowance.
referee|a person who can speak for you|My former lecturer agreed to be my referee.
internship|short work to gain training|I did an internship at a bank.
objective|an aim|My objective is to grow into a manager.
motivate|to make someone want to act|Clear goals motivate me.
analyse|to study carefully|I had to analyse the sales figures.
resolve|to solve a problem|I helped resolve a complaint quickly.
communicate|to share information|Good leaders communicate clearly.
approachable|easy to talk to|Be approachable so people can ask you things.
accurate|correct in every detail|The report must be accurate.
proficient|skilled|I am proficient in spreadsheets.
versatile|able to do many things|A versatile employee can fill several roles.
commitment|a promise to keep working at something|The job needs real commitment.
integrity|honesty and good character|Integrity matters when handling money.
feedback|comments on your work|I welcome feedback from my manager.
progress|movement forward|We reviewed my progress each month.
opportunity|a good chance|This is an opportunity to learn.
ambitious|wanting to succeed|She is ambitious but patient.
persistent|not giving up|He was persistent until the client replied.
resourceful|good at finding solutions|A resourceful person works with what is available.
delegate|to give a task to someone|A manager must learn to delegate.
schedule|a plan of times|I can work a flexible schedule.
flexible|able to adjust|My hours are flexible this month.
recruit|to hire new people|The firm plans to recruit graduates.
orientation|introduction for new staff|Orientation starts on Monday.
appraisal|a review of your work|Staff get an appraisal once a year.
promotion|a move to a higher job|Hard work earned her a promotion.
retain|to keep|Good firms retain their best staff.
resign|to leave a job by choice|He decided to resign and study further.
notice|warning before leaving a job|I must give one month of notice.
portfolio|a collection of your work|Bring a portfolio of your designs.
relevant|connected to the matter|Mention only relevant experience.
concise|short and clear|Keep your answers concise.
impression|the idea people form of you|First impression counts in an interview.
follow-up|a later message about something|I sent a follow-up email the next day.
`),
  },
  {
    id: 'university',
    title: 'First year at university',
    goal: 'Understand campus words and speak up with lecturers and classmates.',
    challenge: "A meeting in a lecturer's office about a missed test.",
    lines: lines(
      ['Introducing yourself', 'Hello, I am [name]. I am a first-year student of [course].'],
      ['Asking to repeat', 'Excuse me, sir or ma, could you please explain that last point again?'],
      ['Visiting an office', 'Good afternoon. Do you have a few minutes? I have a question about the lecture.'],
      ['Extension', 'Could I please have two more days? I want to submit my best work.'],
      ['Missed class', 'I was absent on Tuesday. Is there anything I should read to catch up?'],
      ['Email opening', 'Dear Dr [name], I am writing about the [course code] assignment.'],
      ['Joining a group', 'Do you have room in your group? I can take the research part.'],
      ['Disagreeing', 'I see your point, but I think there is another side to it.'],
      ['Result query', 'Could you please help me check my score? I believe something may be missing.'],
      ['Thanks', 'Thank you for your time. That has made it much clearer.'],
    ),
    words: words(`
lecture|a lesson given to a large class|The lecture starts at eight.
tutorial|a small class for questions|We solve problems during the tutorial.
semester|half of an academic year|I take six courses this semester.
curriculum|all that a course teaches|The curriculum includes a research project.
assignment|work set for students|The assignment is due on Friday.
submit|to hand in|Please submit your work online.
prerequisite|something needed first|Maths is a prerequisite for this course.
elective|a course you choose|I picked music as my elective.
registration|signing up for courses|Registration closes next week.
matriculation|the ceremony of joining a university|My parents came for matriculation.
faculty|a group of related departments|I belong to the Faculty of Science.
department|a unit teaching one subject|The department posted the timetable.
syllabus|the list of topics to cover|Check the syllabus before the test.
reference|a source you mention|Add a reference for every quotation.
plagiarism|copying work as your own|Plagiarism can get you a zero.
research|careful study to find facts|My research is about clean water.
thesis|a long final-year paper|Her thesis took eight months.
supervisor|the lecturer who guides your project|My supervisor approved the topic.
hypothesis|an idea to be tested|The hypothesis was proved wrong.
evidence|facts that support a claim|Give evidence for your answer.
analyse|to study carefully|You must analyse the poem.
summarise|to give the main points briefly|Summarise the chapter in five lines.
argument|reasons for a view|Your argument is clear and strong.
conclusion|the final part or decision|End with a short conclusion.
revise|to study again|I will revise before the exam.
attendance|being present|Attendance counts for ten marks.
transcript|an official record of grades|I requested my transcript.
cumulative|added up over time|My cumulative score improved.
carryover|a failed course taken again|He has one carryover to clear.
defer|to put off to later|She had to defer her admission.
scholarship|money awarded for study|He won a scholarship.
tuition|fees for teaching|Tuition is paid each session.
hostel|a building where students live|The hostel gate closes at ten.
orientation|introduction for new students|Orientation helped me find the library.
timetable|a plan of class times|The timetable clashes on Monday.
clarify|to make clear|Could you clarify the second question?
participate|to take part|Try to participate in class.
collaborate|to work together|We collaborate on lab reports.
deadline|the latest time to finish|I missed the deadline by an hour.
extension|extra time allowed|The lecturer gave us an extension.
academic|connected with study|Her academic record is excellent.
discipline|a field of study|Law is a demanding discipline.
concept|an idea|I now understand the concept.
theory|an explanation of how something works|The theory was tested many times.
practical|a lesson done by doing|Wear your coat for the practical.
journal|a magazine of research|I found the study in a journal.
bibliography|a list of sources used|Put the bibliography at the end.
presentation|a talk to an audience|My presentation lasts ten minutes.
feedback|comments on your work|The feedback helped me improve.
assessment|a way of measuring learning|Continuous assessment is thirty marks.
mentor|an experienced adviser|A final-year student became my mentor.
enrol|to join a course|You can enrol until Friday.
convocation|the graduation ceremony|We look forward to convocation.
alumni|former students|The alumni donated computers.
campus|university grounds|The campus is quiet at weekends.
resit|to take an exam again|She will resit the paper in June.
distinction|a very high grade|He passed with distinction.
punctual|on time|Be punctual for your tests.
diligent|careful and hard-working|Diligent students read ahead.
integrity|honesty|Exams depend on integrity.
`),
  },
  {
    id: 'office',
    title: 'Office English',
    goal: 'Write and speak well at work.',
    challenge: 'A talk with your manager about a late task.',
    lines: lines(
      ['Email opening', 'Good morning, [name]. I hope your week is going well.'],
      ['Sending a file', 'Please find attached the report for your review.'],
      ['Asking politely', 'Could you please send me the figures by Thursday?'],
      ['Chasing a reply', 'I am following up on my message from Monday. Is there any update?'],
      ['Running late', 'I will need until tomorrow noon to finish. I am sorry for the delay.'],
      ['Saying no', 'I cannot take that on today, but I can start it first thing tomorrow.'],
      ['In a meeting', 'May I add something to that point?'],
      ['Checking understanding', 'Just to confirm, you would like the draft by Friday?'],
      ['Admitting a mistake', 'That was my error. I have corrected it and will check more carefully.'],
      ['Closing', 'Thank you, and please let me know if you have any questions.'],
    ),
    words: words(`
agenda|a list of things to discuss|The first item on the agenda is sales.
minutes|a written record of a meeting|She will take the minutes.
attach|to add a file to a message|Remember to attach the invoice.
forward|to send on a message you received|Please forward the email to me.
invoice|a request for payment|The invoice is due in two weeks.
budget|a plan for spending|The budget is very tight.
quarterly|every three months|We send a quarterly report.
deadline|the latest time to finish|The deadline moved to Monday.
schedule|to fix a time|Let us schedule a call.
postpone|to move to a later time|We had to postpone the meeting.
confirm|to say something is certain|Please confirm your attendance.
approve|to agree officially|The manager must approve it.
draft|a first version|I sent a draft for comments.
review|to check carefully|Can you review this today?
update|the latest information|Give me an update at noon.
follow-up|a later message about something|A follow-up reminded the client.
client|a person you serve|The client wants a new design.
vendor|a business that sells to you|Our vendor delivers on Tuesdays.
proposal|a suggested plan|They accepted our proposal.
contract|a written agreement|Read the contract before signing.
policy|a rule of an organisation|The leave policy has changed.
procedure|the steps to do something|Follow the safety procedure.
delegate|to give a task to someone|I will delegate the filing.
escalate|to take a problem higher|Escalate it if the client complains again.
prioritise|to decide what comes first|We must prioritise urgent orders.
allocate|to set aside for a purpose|They will allocate more staff.
target|a result to reach|We passed our sales target.
revenue|money a business earns|Revenue grew this year.
expense|money spent|Keep a receipt for each expense.
reimburse|to pay someone back|The company will reimburse your fare.
memo|a short office notice|A memo announced the new hours.
colleague|someone you work with|My colleague covered my shift.
department|a section of an organisation|The legal department replied.
workload|the amount of work to do|My workload doubled this month.
overtime|work beyond normal hours|We did overtime before the launch.
leave|time off work|I applied for annual leave.
appraisal|a review of your work|My appraisal went well.
feedback|comments on your work|Her feedback was useful.
negotiate|to discuss to reach a deal|We will negotiate the price.
quotation|a stated price|Send us a quotation for ten chairs.
acknowledge|to say you received something|Please acknowledge this message.
clarify|to make clear|Let me clarify what I meant.
implement|to put into action|We will implement the plan in May.
objective|an aim|Our objective is faster delivery.
stakeholder|someone affected by a decision|Every stakeholder was consulted.
compliance|following rules|The audit checks compliance.
audit|an official check of records|The audit starts on Monday.
resolve|to solve a problem|IT will resolve the fault.
outstanding|not yet paid or done|Two payments are still outstanding.
tentative|not yet certain|Friday is a tentative date.
adjourn|to stop a meeting until later|We will adjourn until three.
consensus|general agreement|We reached a consensus.
initiative|a new plan|The paperless initiative saved money.
streamline|to make simpler and faster|The app will streamline orders.
liaise|to work as a link with others|I will liaise with the bank.
summary|the main points|Send a short summary after the call.
notify|to inform officially|Notify HR if you will be absent.
amend|to change to correct or improve|We had to amend the contract.
recipient|the person receiving something|Check each recipient before sending.
courteous|polite and respectful|Stay courteous even when annoyed.
`),
  },
  {
    id: 'speaking',
    title: 'Public speaking',
    goal: 'Open, argue and close a talk that people remember.',
    challenge: 'A short speech followed by questions from a judge.',
    lines: lines(
      ['Greeting', 'Good morning, distinguished judges, ladies and gentlemen.'],
      ['Opening', 'Let me begin with a question: when did you last [something your listeners do]?'],
      ['Stating your side', 'I stand to argue that [your view], and I have three reasons.'],
      ['Moving on', 'That brings me to my second point.'],
      ['Giving an example', 'Consider this example.'],
      ['Answering the other side', 'My opponent says [their point]. However, that leaves out [what they missed].'],
      ['Gaining a moment', 'That is an important question. Let me answer it carefully.'],
      ['Not sure', 'I do not have that figure with me, but what I can say is this.'],
      ['Summing up', 'So, to bring it all together, [your main point].'],
      ['Closing', 'I urge you to agree with me. Thank you.'],
    ),
    words: words(`
audience|the people listening|The audience clapped loudly.
motion|the topic being debated|The motion is that exams should end.
propose|to argue for|I rise to propose the motion.
oppose|to argue against|We strongly oppose this idea.
argument|reasons for a view|Her argument was easy to follow.
rebuttal|an answer against a point|His rebuttal was sharp and fair.
evidence|facts that support a claim|Where is your evidence?
persuade|to make someone agree|Stories persuade better than lists.
convince|to make someone believe|You have to convince the judges.
emphasise|to stress|I must emphasise this point.
illustrate|to explain with an example|Let me illustrate with a story.
contrast|to show differences|I will contrast city and village life.
assert|to state firmly|They assert that costs will fall.
concede|to admit a point|I concede that change is hard.
refute|to prove wrong|I can refute that claim.
rhetorical|asked for effect, not for an answer|He opened with a rhetorical question.
anecdote|a short true story|A short anecdote warmed the room.
analogy|a comparison that explains|She used the analogy of a leaking bucket.
statistics|facts in numbers|The statistics surprised everyone.
credible|able to be believed|Use a credible source.
bias|unfair leaning to one side|The report shows clear bias.
relevant|connected to the matter|Keep every example relevant.
concise|short and clear|A concise ending works best.
fluent|speaking smoothly|She is fluent and calm.
articulate|able to express ideas clearly|He is articulate under pressure.
eloquent|speaking beautifully and with effect|It was an eloquent speech.
pause|a short stop|A pause lets an idea sink in.
gesture|a movement that adds meaning|One open gesture is enough.
posture|how you stand|Good posture shows confidence.
projection|sending your voice far|Projection matters in a big hall.
pronounce|to say the sounds of a word|Practise until you pronounce it well.
tone|the feeling in your voice|Keep your tone respectful.
pace|how fast you speak|Slow your pace at key points.
clarity|being easy to understand|Clarity beats big words.
structure|the order of parts|Your speech needs a clear structure.
introduction|the opening part|The introduction should be short.
transition|a move from one point to another|Use a transition between ideas.
conclusion|the final part|End with a strong conclusion.
summarise|to give the main points briefly|Let me summarise our case.
urge|to strongly advise|I urge you to act now.
advocate|to speak in support of|We advocate free school meals.
perspective|a way of seeing something|Consider it from a parent's perspective.
controversial|causing disagreement|School uniform can be controversial.
impact|a strong effect|The video had a real impact.
consequence|a result|Every choice has a consequence.
benefit|a good result|The main benefit is time saved.
drawback|a disadvantage|Cost is the only drawback.
alternative|another choice|We offer a cheaper alternative.
priority|what must come first|Safety should be our priority.
assumption|something taken as true without proof|That assumption is mistaken.
valid|based on sound reason|You raise a valid point.
flawed|having a mistake|Their logic is flawed.
logic|sound reasoning|The logic is simple.
insight|a deep understanding|Her answer showed real insight.
compelling|very convincing|He made a compelling case.
engage|to hold attention|Questions engage a tired crowd.
rehearse|to practise before performing|Rehearse in front of a friend.
moderator|the person who runs a debate|The moderator called time.
adjudicate|to judge a contest|Three teachers will adjudicate.
applause|clapping|The speech ended to applause.
`),
  },
];
