import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appFetch, clearCache, getActivity, noteTap } from './netActivity';

const api = 'https://x.supabase.co/rest/v1';
const post = { method: 'POST', body: '{}' };

describe('appFetch', () => {
  let calls = 0;
  beforeEach(() => {
    calls = 0;
    clearCache();
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ n: ++calls }), { status: 200 })));
  });
  afterEach(() => vi.unstubAllGlobals());

  const n = async (url: string, init?: RequestInit) => (await (await appFetch(url, init)).json()).n;

  it('answers a repeated read from the cache', async () => {
    expect(await n(`${api}/rpc/get_leaderboard`, post)).toBe(1);
    expect(await n(`${api}/rpc/get_leaderboard`, post)).toBe(1);
    expect(await n(`${api}/users?select=*`)).toBe(2);
    expect(await n(`${api}/users?select=*`)).toBe(2);
  });

  it('never caches live game data or the daily challenge', async () => {
    for (const rpc of ['get_duel_state', 'fof_get_state', 'get_daily_challenge']) {
      const first = await n(`${api}/rpc/${rpc}`, post);
      expect(await n(`${api}/rpc/${rpc}`, post)).toBe(first + 1);
    }
  });

  it('always reads support replies fresh', async () => {
    const first = await n(`${api}/feedback_replies?select=*`);
    expect(await n(`${api}/feedback_replies?select=*`)).toBe(first + 1);
  });

  it('forgets everything after a purchase, but only one table after a table write', async () => {
    await n(`${api}/rpc/get_wallet`, post); // 1
    await n(`${api}/users?select=*`); // 2
    await n(`${api}/user_word_progress?select=*`, { method: 'POST', body: '{}' }); // 3
    expect(await n(`${api}/rpc/get_wallet`, post)).toBe(1);
    await n(`${api}/rpc/buy_store_item`, post); // 4
    expect(await n(`${api}/rpc/get_wallet`, post)).toBe(5);
  });

  it('keeps the cache through an XP sync that changed nothing', async () => {
    let xp = 10;
    vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(JSON.stringify(url.endsWith('sync_xp') ? { xp } : { n: ++calls }))));
    await n(`${api}/rpc/sync_xp`, post).catch(() => {});
    const first = await n(`${api}/rpc/get_leaderboard`, post);
    await appFetch(`${api}/rpc/sync_xp`, post);
    expect(await n(`${api}/rpc/get_leaderboard`, post)).toBe(first);
    xp = 20;
    await appFetch(`${api}/rpc/sync_xp`, post);
    expect(await n(`${api}/rpc/get_leaderboard`, post)).toBe(first + 1);
  });

  it('blocks the screen only for a change that follows a tap', async () => {
    let release!: () => void;
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((ok) => { release = () => ok(new Response('{}')); })));

    noteTap();
    const buy = appFetch(`${api}/rpc/buy_store_item`, post);
    expect(getActivity().blocking).toBe(1);
    release();
    await buy;
    expect(getActivity().blocking).toBe(0);

    noteTap();
    const vote = appFetch(`${api}/rpc/fof_vote`, post);
    expect(getActivity().blocking).toBe(0);
    release();
    await vote;
  });
});


describe('appFetch device id', () => {
  afterEach(() => vi.unstubAllGlobals());

  async function sentHeaders(url: string) {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response('{}'));
    vi.stubGlobal('fetch', fetchMock);
    await appFetch(url, { method: 'POST', headers: { 'x-device-id': 'abc', apikey: 'k' } });
    return new Headers(fetchMock.mock.calls[0][1]?.headers);
  }

  it('is left off server function calls, which would be blocked by CORS', async () => {
    const headers = await sentHeaders('https://x.supabase.co/functions/v1/talk-with-curi');
    expect(headers.has('x-device-id')).toBe(false);
    expect(headers.get('apikey')).toBe('k');
  });

  it('is still sent to the database', async () => {
    const headers = await sentHeaders(`${api}/rpc/sync_xp`);
    expect(headers.get('x-device-id')).toBe('abc');
  });
});
