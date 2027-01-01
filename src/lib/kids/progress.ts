/** Child profiles and what each child has done. Only a first name, an age and progress are kept. */
export interface Child {
  id: string;
  name: string;
  age: number;
  /** Minutes a day. */
  limit: number;
  /** When the parent last changed the settings, so the newer ones win between phones. */
  changed: number;
  /** word → 1 to 3 stars. */
  stars: Record<string, number>;
  traced: string[];
  /** date → seconds played. */
  days: Record<string, number>;
  removed?: boolean;
}

export interface Kids {
  /** Keeps a child out of the grown-ups' screens. Not a secret worth more than that. */
  pin: string;
  pinAt: number;
  children: Child[];
}

export const MOST_CHILDREN = 3;
export const AGES = [6, 7, 8, 9, 10, 11, 12];
export const LIMITS = [10, 20, 30, 45, 60];
const DAYS_KEPT = 14;

export const noKids = (): Kids => ({ pin: '', pinAt: 0, children: [] });
export const shown = (kids: Kids) => kids.children.filter((c) => !c.removed);

export const today = (now = new Date()) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

export const newChild = (name: string, age: number, now = Date.now()): Child => ({
  id: `${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`,
  name: name.trim().slice(0, 20), age, limit: 20, changed: now, stars: {}, traced: [], days: {},
});

export const secondsLeft = (child: Child, date = today()) => Math.max(0, child.limit * 60 - (child.days[date] ?? 0));

export function change(kids: Kids, id: string, edit: (child: Child) => Child): Kids {
  return { ...kids, children: kids.children.map((c) => (c.id === id && !c.removed ? edit(c) : c)) };
}

export const addStar = (child: Child, word: string): Child =>
  ({ ...child, stars: { ...child.stars, [word]: Math.min(3, (child.stars[word] ?? 0) + 1) } });

export const addTraced = (child: Child, letter: string): Child =>
  child.traced.includes(letter) ? child : { ...child, traced: [...child.traced, letter] };

export function addSeconds(child: Child, seconds: number, date = today()): Child {
  const days = { ...child.days, [date]: (child.days[date] ?? 0) + seconds };
  return { ...child, days: Object.fromEntries(Object.entries(days).sort().slice(-DAYS_KEPT)) };
}

/** Removing a child wipes their name and progress; only the id stays, so another phone cannot bring them back. */
export const remove = (kids: Kids, id: string): Kids => ({
  ...kids,
  children: kids.children.map((c) => (c.id === id ? { ...c, name: '', age: 0, stars: {}, traced: [], days: {}, removed: true } : c)),
});

const most = (a: Record<string, number>, b: Record<string, number>) => {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = Math.max(v, out[k] ?? 0);
  return out;
};

export function mergeKids(remote: Kids, local: Kids): Kids {
  const all = new Map(remote.children.map((c) => [c.id, c]));
  for (const mine of local.children) {
    const theirs = all.get(mine.id);
    if (!theirs) all.set(mine.id, mine);
    else if (mine.removed || theirs.removed) all.set(mine.id, mine.removed ? mine : theirs);
    else {
      const newer = mine.changed >= theirs.changed ? mine : theirs;
      all.set(mine.id, {
        ...newer,
        stars: most(theirs.stars, mine.stars),
        traced: [...new Set([...theirs.traced, ...mine.traced])],
        days: most(theirs.days, mine.days),
      });
    }
  }
  const pin = local.pinAt >= remote.pinAt ? local : remote;
  return { pin: pin.pin, pinAt: pin.pinAt, children: [...all.values()] };
}

const key = (userId: string) => `curi_kids_${userId}`;

export function readKids(userId: string): Kids {
  try {
    return { ...noKids(), ...(JSON.parse(localStorage.getItem(key(userId)) ?? '{}') as Partial<Kids>) };
  } catch {
    return noKids();
  }
}

export function saveKids(userId: string, kids: Kids) {
  try {
    localStorage.setItem(key(userId), JSON.stringify(kids));
  } catch {
    // Storage full or private browsing: the child can still play.
  }
}

// Which child is playing on this device. While set, every other signed-in screen sends you back.
const playing = (userId: string) => `curi_kid_playing_${userId}`;

export function playingChild(userId: string): string | null {
  try {
    return localStorage.getItem(playing(userId));
  } catch {
    return null;
  }
}

export function setPlayingChild(userId: string, id: string | null) {
  try {
    if (id) localStorage.setItem(playing(userId), id);
    else localStorage.removeItem(playing(userId));
  } catch {
    // Without storage there is no lock; the play screen still has no menu.
  }
}
