/**
 * Every Supabase request goes through `appFetch`. It does two jobs:
 *
 * 1. Keeps a short in-memory copy of reads, so going back to a tab doesn't ask the server again.
 * 2. Tells the screen when something is loading, so Curi's loader can show (see GlobalLoader):
 *    `blocking` = a tap started a save / purchase (further taps are held until it answers),
 *    `reading`  = a page is waiting for data it didn't have.
 */

export const CACHE_MS = 2 * 60_000;
const BUSY_LIMIT_MS = 15_000; // never hold the screen longer than this, whatever the network does
const TAP_WINDOW_MS = 1000; // a request this soon after a tap was caused by it

/** Reads that are safe to reuse. Anything live, or that hands out a one-time token, is left out on purpose. */
const CACHED_RPCS = new Set([
  'get_champion_badges', 'get_champion_card', 'get_champion_room', 'get_cosmetics', 'get_council',
  'get_current_theme', 'get_daily_facts', 'get_deep_dive', 'get_deep_dive_pass', 'get_equipped',
  'get_friends_data', 'get_hall_of_fame', 'get_leaderboard', 'get_my_results', 'get_or_build_daily_plan',
  'get_question_master', 'get_review_overview', 'get_store', 'get_theme_slots', 'get_vault', 'get_wallet',
  'get_word_cooldowns', 'get_wotd_slots', 'get_xp_status', 'has_share_themes', 'is_admin', 'stories_access_status',
]);

/** Background traffic: changes nothing the user cares about and never shows a loader. */
const BACKGROUND_RPCS = new Set([
  'get_duel_state', 'fof_get_state', 'get_live_showcase', 'fof_find_room', 'fof_heartbeat', 'fof_advance',
  'fof_claim_host', 'mark_results_seen', 'mark_support_read', 'mark_notifications_seen', 'get_or_create_invite',
]);

/** Changes that already answer instantly on screen (game moves, toggles), so they must not be covered. */
const INSTANT_RPCS = new Set([
  'fof_vote', 'submit_answer', 'submit_challenge_answer', 'fof_set_picks', 'fof_set_settings',
  'set_item_saved', 'answer_quiz', 'flag_quiz_leave',
]);

/** Table writes that happen by themselves while a page opens. */
const QUIET_TABLES = new Set(['user_word_progress', 'user_fact_progress', 'user_activity_log']);

/** What an XP change makes out of date. */
const XP_READS = /get_xp_status|get_leaderboard|get_wallet|\/xp_events|\/daily_quests|\/user_badges|\/users/;
let lastXp = '';

/** Conversations: always read fresh, and checked in the background so they never show a loader. */
const LIVE_TABLES = new Set(['feedback', 'feedback_replies', 'notifications', 'notification_seen']);

interface Entry { at: number; status: number; headers: [string, string][]; body: string }

const cache = new Map<string, Entry>();
let generation = 0; // bumped by every change, so a read that started before it is never stored

export function clearCache(match?: (key: string) => boolean) {
  generation++;
  if (!match) return cache.clear();
  for (const key of cache.keys()) if (match(key)) cache.delete(key);
}

// ── What is in flight ────────────────────────────────────────
export interface Activity { blocking: number; reading: number }
let activity: Activity = { blocking: 0, reading: 0 };
const listeners = new Set<() => void>();

export const getActivity = () => activity;
export function subscribeActivity(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

function begin(kind: keyof Activity) {
  const change = (by: number) => {
    activity = { ...activity, [kind]: activity[kind] + by };
    listeners.forEach((fn) => fn());
  };
  change(1);
  let open = true;
  const end = () => {
    if (!open) return;
    open = false;
    clearTimeout(limit);
    change(-1);
  };
  const limit = setTimeout(end, BUSY_LIMIT_MS);
  return end;
}

let tappedAt = 0;
export const noteTap = () => { tappedAt = Date.now(); };
if (typeof document !== 'undefined') {
  // Tabs and links are not counted: opening a page is covered by `reading`.
  document.addEventListener('click', (e) => { if ((e.target as Element | null)?.closest?.('button, [role="button"]')) noteTap(); }, true);
  document.addEventListener('submit', noteTap, true);
}

// ── The fetch itself ─────────────────────────────────────────
function describe(url: string, method: string) {
  const path = new URL(url).pathname;
  const rpc = path.match(/\/rest\/v1\/rpc\/([^/]+)/)?.[1];
  const table = rpc ? undefined : path.match(/\/rest\/v1\/([^/]+)/)?.[1];
  return { rpc, table, auth: path.includes('/auth/v1/'), read: method === 'GET' || method === 'HEAD' };
}

function replay(e: Entry) {
  const empty = e.status === 204 || e.status === 205 || e.body === '';
  return new Response(empty ? null : e.body, { status: e.status, headers: e.headers });
}

export async function appFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const url = input instanceof Request ? input.url : String(input);
  const method = (init.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase();
  const { rpc, table, auth, read } = describe(url, method);

  // The device id is for the database's fair-play checks. Server functions don't read it, and
  // their CORS rules refuse it, which makes the browser drop the whole request.
  if (url.includes('/functions/v1/')) {
    const headers = new Headers(init.headers);
    headers.delete('x-device-id');
    init = { ...init, headers };
  }

  // Signing in or out: nothing kept from before may be shown.
  if (auth) {
    if (!read) clearCache();
    return fetch(input, init);
  }

  if (rpc && BACKGROUND_RPCS.has(rpc)) return fetch(input, init);
  if (table && read && LIVE_TABLES.has(table)) return fetch(input, init);
  // Sent after a reply is already saved; nothing on screen waits for it.
  if (url.includes('/functions/v1/send-support-email')) return fetch(input, init);

  // Admin screens are for checking what is true right now.
  const admin = typeof location !== 'undefined' && location.pathname.startsWith('/admin');
  const cacheable = !admin && ((table && read) || (rpc && CACHED_RPCS.has(rpc)));
  // get_daily_challenge is a read we always want fresh.
  const freshRead = rpc === 'get_daily_challenge';

  if (cacheable) {
    const headers = new Headers(init.headers);
    const key = [method, url, init.body ?? '', headers.get('authorization'), headers.get('accept'), headers.get('prefer')].join('|');
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < CACHE_MS) return replay(hit);

    const done = begin('reading');
    const startedAt = generation;
    try {
      const res = await fetch(input, init);
      if (!res.ok) return res;
      const entry: Entry = { at: Date.now(), status: res.status, headers: [...res.headers], body: await res.text() };
      if (startedAt === generation) cache.set(key, entry);
      return replay(entry);
    } finally {
      done();
    }
  }

  if (freshRead || read) {
    const done = begin('reading');
    try {
      return await fetch(input, init);
    } finally {
      done();
    }
  }

  // Tabs run the XP sync every time they open. It only outdates something when the XP really moved.
  if (rpc === 'sync_xp') {
    const res = await fetch(input, init);
    if (res.ok) {
      const xp = await res.clone().text();
      if (xp !== lastXp) clearCache((key) => XP_READS.test(key));
      lastXp = xp;
    }
    return res;
  }

  // Anything left is a change.
  const quiet = !!table && QUIET_TABLES.has(table);
  const blocks = !quiet && !(rpc && INSTANT_RPCS.has(rpc)) && Date.now() - tappedAt < TAP_WINDOW_MS;
  // A table write only outdates that table. A function can touch anything, so it drops everything.
  const invalidate = () => clearCache(table ? (key) => key.includes(`/rest/v1/${table}`) : undefined);
  const done = blocks ? begin('blocking') : undefined;
  invalidate();
  try {
    return await fetch(input, init);
  } finally {
    invalidate();
    done?.();
  }
}
