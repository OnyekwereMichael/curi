# Curi: Curiosity, Daily

> Fill in anything in **[brackets]** or delete it before you submit.

## Inspiration

I wanted people to learn one small thing every day and still want to come back tomorrow. Most learning apps fail in one of two ways. They feel like homework, or they turn into streak-guilt machines.

Curi starts from a different idea. **Curiosity compounds.** If one new word and one surprising fact a day take about two minutes, the effect adds up over a year:

$$
\text{knowledge}(t) \approx \sum_{d=1}^{t} \big( w_d + f_d \big)\cdot r^{\,t-d}
$$

Here $w_d$ and $f_d$ are the words and facts learned on day $d$. $r \in (0,1)$ is how much of each item you retain. The $r^{\,t-d}$ term is the forgetting curve, so reviewing an item pushes its $r$ back up. That is why Curi pairs **learning** with **review** and not only a feed of content.

I also wanted learning to be social and rewarding where I live. Weekly leaderboard prizes in **Nigerian Naira** give people a real reason to show up. That made one problem unavoidable: if XP can win money, someone will try to farm it.

## What it does

- **Daily Words and Daily Facts.** You choose how many to take per day. Each comes with a short quiz.
- **Review.** Save any word or fact, then review them filtered by words, facts or all.
- **Dictionary and Collections.** Look words up and keep personal collections.
- **Play.**
  - **Word Duel** is a head-to-head word game.
  - **Daily Challenge** is one shared puzzle a day.
  - **Fact or Fiction** is a live party game for **up to 100 players** per room. The host can mute players, and it has 10 categories and 300+ questions.
- **XP, streaks, quests and leaderboards.** There are weekly and all-time views, with weekly prizes.
- **Stories.** A paid feature (NGN 1,200 a month) with narrated, interactive story-videos that teach a fact. Each story has a neural voice track, generated music, and tap, guess and quiz moments.
- **Notifications.** Daily word and fact nudges, evening reminders, weekly recaps and welcome emails.

## How I built it

**Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4 and Framer Motion. It is a mobile-first PWA with an install nudge and notification onboarding.

**Backend:** Supabase for Postgres, Auth, Row Level Security and Edge Functions. Almost all the logic lives in the database and server functions, so the client can't be trusted with it.

- About 15 edge functions handle notifications, emails, account deletion, admin tools, billing and TURN credentials.
- `pg_cron` schedules the daily reminders.

**Real-time multiplayer:** Fact or Fiction and Word Duel run on WebRTC. I added a TURN credentials function backed by Metered, so players behind strict mobile networks can still connect.

**Stories pipeline:** Narration is generated with a neural TTS voice, and word-level timings are generated alongside it. The page uses those timings to drive on-screen highlights, and the video templates are built with Remotion. The paid gate is a Paystack subscription. A webhook edge function verifies the signature and updates the subscription state, and the client **fails closed**: if access can't be confirmed, the story stays locked.

### The anti-farming XP system

This was the hardest engineering problem. I rebuilt XP so there is **one server-side write path**, and the client never decides what XP it earns. The main parts are:

1. **Rules in the database.** Each action has a row in `xp_rules`, and settings live in `xp_settings`. I can change rewards without shipping an app update.
2. **A daily ceiling per Lagos day.** For user $u$ on day $d$:

   $$
   XP_{u,d} \;=\; \min\!\Big(\sum_{a \in A_{u,d}} r_a,\; C\Big), \qquad C = 85 \ \text{(full)},\ 128 \ \text{(half)}
   $$

   where $r_a$ is the reward for action $a$ and $C$ is the cap.
3. **A ledger constraint.** Every XP entry must satisfy $1 \le r \le 10$, enforced with a `CHECK` constraint.
4. **One award per item.** A word or fact can only pay out once, so repeating a quiz earns nothing.
5. **Too-fast answers don't count.** A pass that comes back faster than a human could read the question is rejected.
6. **Device and network hashing with cheat flags** in `user_flags`, kept for 90 days.
7. **A human gate on money.** A database trigger refuses to mark a weekly winner `paid` unless it has been approved. Winners are finalized as *pending* and I approve each one in an admin review page.

I tested this with SQL tests that run inside a transaction and roll back, so I could hammer production-shaped logic safely.

## What I learned

- **If points can become money, security becomes the core of the product.** I should have designed for abuse from day one and not bolted it on.
- **Put rules in the database.** A trigger or `CHECK` constraint can't be bypassed by a modified client.
- **Fail closed.** For payments and prizes, "I don't know" must mean "no".
- **Content quality is a feature.** I generated 440 draft quiz questions. Many definition questions were too easy and some distractors were silly. So I kept every question in *draft* status until a human reviewed a sample.
- **Ship behind switches.** Flags like `require_question_token` and rules with an `effective_from` date let me deploy safely and turn things on later.
- **Real-time is mostly networking.** Getting 100 people into one room is less about game logic and more about TURN, reconnects and mobile networks.

## Challenges

- **Farming.** Early on, users could repeat quizzes and grind XP. Fixing it meant rebuilding the XP model, correcting past data (with a backup table and an audit log, and only after approval), and keeping it fair for honest players.
- **Scaling the multiplayer room.** Going from a small duel to 100 players meant redesigning the UI for mobile and adding host controls such as muting.
- **Connectivity.** Some players couldn't connect peer-to-peer at all. I moved from the free TURN tier to static credentials to make it reliable.
- **Taking payments responsibly.** I built the subscription, webhook and fail-closed access hook, but I deliberately did not switch it on until the keys and approvals were in place. **[Update this line if Stories billing is live by submission.]**
- **Solo constraints.** Design, backend, content, emails, billing and ops all had to fit into limited time. Prioritizing ruthlessly was a skill in itself.

## What's next

- Per-fact auto-generated story videos, stored in a private bucket and served with signed URLs
- Spaced-repetition scheduling that uses the retention model $r$ above directly
- More languages and local-curriculum content **[adjust to your plans]**

## Built with

React, TypeScript, Vite, Tailwind, Framer Motion, Supabase (Postgres, RLS, Edge Functions, pg_cron), WebRTC, Metered TURN, Remotion, neural TTS, Paystack

**Team:** [names] · **Demo:** [link] · **Repo:** [link]
