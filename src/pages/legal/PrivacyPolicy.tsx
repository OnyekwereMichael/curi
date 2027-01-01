import { LegalPage, type LegalSection } from '../../components/LegalPage';
import { SITE } from '../../lib/siteConfig';

const { legal, contactEmail, name } = SITE;

const SECTIONS: LegalSection[] = [
  {
    id: 'who-we-are',
    title: 'Who we are',
    blocks: [
      { type: 'p', text: `${name} (trycuri.app) is run by ${legal.companyName}, ${legal.registeredAddress}. We are the controller of your personal data. Contact: ${contactEmail}.` },
    ],
  },
  {
    id: 'data-we-collect',
    title: 'What we collect',
    blocks: [
      {
        type: 'ul',
        items: [
          'Account: name, email and password, or your name, email and photo from Google if you sign in with Google.',
          'Profile: your learning plan, settings, friends and friend code.',
          'Activity: words, facts, quizzes and games, streaks, XP, badges, saved words and lists, and your leaderboard rank.',
          'Gems: your gem balance, a record of every gem earned, spent or expired, and what you have bought or booked in the Gem Store (such as frames, titles, themes, Vault cards and Word of the Day slots).',
          'Device and usage: browser and device type, features used, crash reports, and occasional session recordings to fix bugs.',
          'Talk with Curi: what you type or say. If you use the microphone, your browser turns your speech into text and may send the audio to its maker (such as Google or Apple) to do so. Curi receives only the text. Conversations are deleted the next time you start one after 30 days, or when you delete your account.',
          'Snap & Understand and Curi Tutor: photos, notes and questions you add are sent to our AI provider to make your quiz or explanation. Curi does not store them; the result stays on your device.',
          'Push notification token, if you allow notifications.',
          'Cash prize winners only (weeks before 28 December 2026): payment and identity details needed to pay you. Gem rewards need no payment details.',
        ],
      },
    ],
  },
  {
    id: 'how-we-use-it',
    title: 'How we use it',
    blocks: [
      { type: 'p', text: 'To run the app, the leaderboard, weekly rewards and the Gem Store (including fair-play checks); send reminders and emails you can turn off in Settings; keep the service secure; and improve it. Under the Nigeria Data Protection Act 2023 (NDPA) we rely on contract, your consent, our legitimate interests, and legal obligation.' },
    ],
  },
  {
    id: 'public-vs-private',
    title: 'What others can see',
    blocks: [
      { type: 'p', text: 'Public to signed-in users on the leaderboard and Hall of Fame: your display name (first name and last initial), profile photo if you have one, XP, rank, and any champion badge, frame or title you wear. Friends also see your streak and weekly XP. Your email, password and saved words are never shown. You can hide yourself from leaderboards in Settings, but hidden users cannot win weekly rewards, and they are shown as a private learner in the Hall of Fame.' },
    ],
  },
  {
    id: 'third-parties',
    title: 'Services we use',
    blocks: [
      {
        type: 'ul',
        items: [
          'Supabase: database, sign-in and server functions.',
          'Google: optional sign-in.',
          'PostHog: usage analytics.',
          'Sentry: error monitoring and session replays.',
          'Resend: email delivery.',
          'Browser push services: notifications.',
          'A public dictionary API: receives the word you look up.',
          'OpenAI: the AI behind Talk with Curi, Snap & Understand and Curi Tutor. It receives what you type, say (as text) or photograph there, and the words you are practising.',
          `Cash prize payments (weeks before 28 December 2026): via ${legal.payoutMethod}.`,
        ],
      },
      { type: 'p', text: 'Some providers are outside Nigeria; we transfer data only with safeguards the NDPA requires. We do not sell your data.' },
    ],
  },
  {
    id: 'retention',
    title: 'How long we keep it',
    blocks: [
      { type: 'p', text: 'While your account is active. If you delete your account (Settings → Danger zone) we delete or anonymise your data, except records we must keep by law, such as cash prize payments. Any unspent gems are lost when an account is deleted.' },
    ],
  },
  {
    id: 'your-rights',
    title: 'Your rights',
    blocks: [
      { type: 'p', text: `You can access, correct, delete, restrict or port your data, object to processing, and withdraw consent at any time. Email ${contactEmail}. You may also complain to the Nigeria Data Protection Commission.` },
    ],
  },
  {
    id: 'security',
    title: 'Security',
    blocks: [
      { type: 'p', text: 'We use encryption in transit and database access rules so users can only reach their own private data. If a breach affects you, we will notify you and the authorities as required.' },
    ],
  },
  {
    id: 'children',
    title: "Children",
    blocks: [
      { type: 'p', text: `${name} accounts are for people aged ${legal.minimumAge}+. Curi Kids is the one place younger children use ${name}: a parent or guardian aged 18 or older creates the child’s profile inside their own account and consents to it. We keep only the child’s first name, age, words, letters and time played, never show it to others, and turn off analytics and session recording on the child’s screen. The parent can remove a profile at any time. We do not otherwise knowingly collect data from younger children; contact us and we will delete it. Cash prizes (for weeks before 28 December 2026) are for users aged ${legal.prizeMinimumAge}+.` },
    ],
  },
  {
    id: 'cookies',
    title: 'Cookies',
    blocks: [
      { type: 'p', text: 'We use cookies and local storage to keep you signed in, remember settings like theme, and run analytics and error monitoring. You can block them in your browser, but parts of the app may stop working.' },
    ],
  },
  {
    id: 'changes',
    title: 'Updates',
    blocks: [
      { type: 'p', text: 'We will update the date above when this policy changes, and tell you about important changes in the app or by email.' },
    ],
  },
];

export function PrivacyPolicy() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro={`What ${name} collects, why, and your choices. Written to align with the Nigeria Data Protection Act 2023.`}
      sections={SECTIONS}
    />
  );
}
