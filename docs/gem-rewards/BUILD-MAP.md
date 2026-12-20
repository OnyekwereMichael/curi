# Curi gem rewards: build map

Source of truth: `Curi_Gem_Rewards_Plan_v1-ideas` (10 rewards, 3 honours, gems expire after 8 weeks).
Timing: **Option A**. Last cash week closes Mon 28 Dec 2026 00:00 Lagos. First gem week starts Mon 28 Dec. Store open by Mon 4 Jan 2027.

Rule for every step: build it, run the automated test, then **you test it by hand** before I start the next step.

## Phase 1: before the first gem week

| # | Step | Doc ref | What you can test when it is done |
|---|------|---------|-----------------------------------|
| 1 | Gem config, wallet and ledger (database) | Sec 2 | Wallet balance and expiry read back correctly; the app cannot edit a balance |
| 2 | Weekly gem award: top 10, 10/6/6/3, 50 XP minimum, after approval | Sec 2, 4 | Close a test week, approve, gems land once; disqualified gets nothing |
| 3 | Champion badge (A1): gold, silver, bronze, Top 10 | A1 | Badge on profile and beside the name on the leaderboard |
| 4 | Gem copy and flow: leaderboard banner, result window, config | Sec 5 | "Top 10 win gems" everywhere; result window shows gems + badge, no bank form |
| 5 | Wallet chip and Gem Store page (shell, spend with confirmation) | Sec 3 | Open the store, see balance, expiry, items, buy with one confirm |
| 6 | Profile frames and titles (G1) | G1 | Buy, equip, see on profile and leaderboard |
| 7 | Share-card themes (G2) | G2 | Buy a theme, share card uses it |
| 8 | Vault cards (G3) | G3 | Unlock a card for 3 gems, it saves to review, full set gives Collector badge |
| 9 | Word of the Day by @you (G6) | G6 | Book a day, Home shows "chosen by @name" |
| 10 | Hall of Fame (A2) and Champion share card (A3) | A2, A3 | Page lists every approved week; winner can share the card |
| 11 | Admin: gem approval, store and slot management, wallet look-up | Sec 5 | Approve a week, manage shortlist and Vault sets, adjust a wallet |
| 12 | Terms, Privacy, landing copy and announcement | Sec 5, 6 | No cash wording left; gems rules stated |

## Phase 2: first 4 weeks of 2027

| # | Step | Doc ref |
|---|------|---------|
| 13 | Theme Setter | G5 |
| 14 | Deep Dive pass (first 50 words) | G4 |
| 15 | Weekly Vault drops | G3 |

## Phase 3: February onwards

| # | Step | Doc ref |
|---|------|---------|
| 16 | Question Master | G7 |
| 17 | Curi Council seat | G8 |
| 18 | Champion Room | G9 |
| 19 | Seasonal Legend frame | G10 |

Always on: cash claim and payout screens keep working for the last cash weeks. Nothing in the store raises XP or rank, and no paid-plan feature is ever a reward.
