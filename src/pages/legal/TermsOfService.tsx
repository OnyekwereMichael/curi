import { LegalPage, type LegalSection } from '../../components/LegalPage';
import { COMPETITION, GEM_ERA, WEEKLY_PRIZES, formatPrize, isGemEra } from '../../lib/leaderboardConfig';
import { SITE } from '../../lib/siteConfig';

const { legal, contactEmail, name } = SITE;

const ORDINAL = ['1st', '2nd', '3rd'];
const prizeList = WEEKLY_PRIZES.map((p) => `${ORDINAL[p.place - 1] ?? `${p.place}th`} place: ${formatPrize(p.amount)}`);
const GEM_START = new Date(GEM_ERA.startsAt).toLocaleDateString('en-NG', { timeZone: COMPETITION.timezone, day: 'numeric', month: 'long', year: 'numeric' });
const STORE_OPEN = new Date(GEM_ERA.storeOpensAt).toLocaleDateString('en-NG', { timeZone: COMPETITION.timezone, day: 'numeric', month: 'long', year: 'numeric' });
const gemList = GEM_ERA.awards.map((a) => `${a.from === a.to ? ORDINAL[a.from - 1] ?? `${a.from}th` : `${ORDINAL[a.from - 1] ?? `${a.from}th`} to ${ORDINAL[a.to - 1] ?? `${a.to}th`}`} place: ${a.gems} gems`);
const startDate = new Date(COMPETITION.startsAt).toLocaleDateString('en-NG', {
  timeZone: COMPETITION.timezone,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

function buildSections(gems: boolean): LegalSection[] {
  const gemRules = [
    `Gems have no cash value. They cannot be transferred, gifted, traded, sold or cashed out, and they are not refundable.`,
    `Gems expire ${GEM_ERA.expiryWeeks} weeks after they are earned. Gems earned before the Gem Store opens on ${STORE_OPEN} count from that date.`,
    'Each person has one wallet. Gems are spent in the Gem Store on cosmetic and community rewards. Nothing in the Gem Store changes XP or leaderboard rank.',
    'Gems are added to your wallet only after our fair-play checks and approval. We may remove gems, or stop a purchase, that came from cheating or an error.',
    'We may change Gem Store items, prices and availability at any time. Gems you already hold keep their expiry date. Unspent or expired gems are not paid out in any form, and they are lost if your account is closed.',
  ];
  const cashRules = [
    `Winners must be ${legal.prizeMinimumAge}+, may be asked to verify identity, and are paid by ${legal.payoutMethod} within ${legal.payoutWindow} of confirmation. Unclaimed prizes may be forfeited. Winners handle any tax on prizes.`,
    'We may disqualify anyone we reasonably believe cheated, withhold or reclaim their prize, and award it to the next eligible user.',
  ];
  const common = [
    'Ranking is by XP earned in the week. Each week runs Monday 00:00 to Sunday 23:59 Lagos time (WAT), then resets.',
    `You need at least ${COMPETITION.minWeeklyXp} XP that week and must not be hidden from the leaderboard.`,
    'Ties: whoever reached the tied XP first ranks higher.',
  ];
  const prizesBlocks: LegalSection['blocks'] = gems
    ? [
        { type: 'p', text: `From the week beginning ${GEM_START}, the top ${GEM_ERA.topN} learners each week win gems instead of cash:` },
        { type: 'ul', items: gemList },
        { type: 'ul', items: [...common, ...gemRules, 'If someone is disqualified their place stays empty and nobody moves up.', 'We may change or end weekly rewards at any time with notice in the app; weeks already confirmed are not affected.'] },
        { type: 'p', text: `Cash prizes for weeks before ${GEM_START} (1st to 3rd place) were paid, and any still owed are paid, on the cash terms below.` },
        { type: 'ul', items: [...prizeList, ...cashRules] },
      ]
    : [
        { type: 'ul', items: prizeList },
        {
          type: 'ul',
          items: [
            ...common.slice(0, 1),
            `Prizes start with the week beginning ${startDate}. Earlier XP does not count.`,
            ...common.slice(1),
            ...cashRules,
            'We may change or end prizes at any time with notice in the app; confirmed weeks are not affected.',
          ],
        },
        { type: 'p', text: `Change from ${GEM_START}: weekly cash prizes end. The last cash week is the one that ends on ${GEM_START}. From the week beginning ${GEM_START} the top ${GEM_ERA.topN} each week win gems (${gemList.join('; ')}), spent in the Gem Store, which opens on ${STORE_OPEN}.` },
        { type: 'ul', items: gemRules },
      ];

  return [
  {
    id: 'accepting',
    title: 'Agreement',
    blocks: [
      { type: 'p', text: `By creating an account or using ${name}, run by ${legal.companyName}, you agree to these terms and our Privacy Policy.` },
    ],
  },
  {
    id: 'accounts',
    title: 'Accounts',
    blocks: [
      { type: 'p', text: `You must be ${legal.minimumAge} or older, give accurate details, and keep your password safe. One person, one account. The only exception to the age rule is Curi Kids, where a parent or guardian aged 18 or older may let a child aged 6 to 12 use a child profile, under the parent’s supervision. You can delete your account any time in Settings.` },
    ],
  },
  {
    id: 'fair-play',
    title: 'Fair play',
    blocks: [
      { type: 'p', text: 'Do not:' },
      {
        type: 'ul',
        items: [
          'use multiple accounts or share an account;',
          'use bots, scripts or exploits to earn XP, streaks or game wins;',
          'manipulate rankings or collude with others;',
          'harass others or use offensive names;',
          'attack, scrape or reverse-engineer the service.',
        ],
      },
    ],
  },
  {
    id: 'prizes',
    title: gems ? 'Weekly rewards (gems)' : 'Weekly prizes',
    blocks: prizesBlocks,
  },
  {
    id: 'ip',
    title: 'Content and ownership',
    blocks: [
      { type: 'p', text: `${name}'s words, facts, design, mascot and software belong to us. You may use them for personal learning only. What you create (such as display name and saved lists) stays yours, and you let us display it to run the service, e.g. on leaderboards.` },
    ],
  },
  {
    id: 'liability',
    title: 'Disclaimers and liability',
    blocks: [
      { type: 'p', text: `${name} is provided “as is”. Content is for general learning, not professional advice, and we cannot promise it is error-free or always available. To the extent the law allows, we are not liable for indirect or consequential loss, and our total liability is limited to ₦10,000.` },
    ],
  },
  {
    id: 'termination',
    title: 'Termination',
    blocks: [
      { type: 'p', text: 'We may suspend or end accounts that break these terms, including removing weekly reward eligibility and any gems in the wallet.' },
    ],
  },
  {
    id: 'governing-law',
    title: 'Governing law',
    blocks: [
      { type: 'p', text: `Nigerian law governs these terms. Disputes go to the courts of ${legal.courtLocation} after we try to settle them informally.` },
    ],
  },
  {
    id: 'changes',
    title: 'Changes and contact',
    blocks: [
      { type: 'p', text: `We may update these terms and will tell you about important changes. Continued use means you accept them. Questions: ${contactEmail}.` },
    ],
  },
  ];
}

export function TermsOfService() {
  const gems = isGemEra();
  return (
    <LegalPage
      title="Terms of Service"
      intro={`The short rules for using ${name}, including fair play and ${gems ? 'weekly gem rewards' : 'weekly prizes'}.`}
      sections={buildSections(gems)}
    />
  );
}
