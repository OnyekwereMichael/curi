// Curi Plus: a small IndexedDB-backed cache of today's word/fact/story content, so it can be
// used with no connection. IndexedDB (not the Cache API / Service Worker) specifically: it
// works identically in the web PWA and inside the Capacitor WebView, where the service worker
// is explicitly skipped (see src/main.tsx's isNativeApp check) — a SW-based cache would
// silently do nothing in the installed Android app.
import type { Fact, Word } from '../pages/home/hooks';

const DB_NAME = 'curi-offline';
const STORE = 'kv';
const DB_VERSION = 1;

export interface OfflineBundle {
  date: string; // 'YYYY-MM-DD', UTC — matches dailyPlan.ts's convention
  words: Word[];
  fact: Fact | null;
  savedAt: string;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet(key: string, value: unknown): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

async function idbGet<T>(key: string): Promise<T | undefined> {
  const db = await openDb();
  const result = await new Promise<T | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return result;
}

async function idbDelete(key: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

const bundleKey = (userId: string) => `bundle:${userId}`;
const audioKey = (userId: string) => `story-audio:${userId}`;

export async function saveOfflineBundle(
  userId: string,
  bundle: Omit<OfflineBundle, 'savedAt'>,
  narrationBlob?: Blob,
): Promise<void> {
  await idbSet(bundleKey(userId), { ...bundle, savedAt: new Date().toISOString() });
  if (narrationBlob) await idbSet(audioKey(userId), narrationBlob);
}

export async function getOfflineBundle(userId: string): Promise<OfflineBundle | undefined> {
  try {
    return await idbGet<OfflineBundle>(bundleKey(userId));
  } catch {
    return undefined; // IndexedDB unavailable (e.g. private mode) — just means no offline copy
  }
}

/** An ObjectURL for the cached narration audio, or null if nothing was downloaded. The caller
 * is responsible for revoking it (URL.revokeObjectURL) once it's no longer needed. */
export async function getOfflineStoryAudioUrl(userId: string): Promise<string | null> {
  try {
    const blob = await idbGet<Blob>(audioKey(userId));
    return blob ? URL.createObjectURL(blob) : null;
  } catch {
    return null;
  }
}

export async function clearOfflineBundle(userId: string): Promise<void> {
  await idbDelete(bundleKey(userId));
  await idbDelete(audioKey(userId));
}
