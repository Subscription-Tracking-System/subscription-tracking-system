/**
 * #160 (account switch): the record of delivered reminders that all tabs of this browser read and write.
 *
 * localStorage is not enough for this. In Chrome every tab keeps its own copy of localStorage and a write
 * reaches the other tabs a little later, so a tab that takes the Web Lock right after another tab released
 * it can still read the old map and show the same reminder again (seen when one tab switches the account
 * of all tabs). IndexedDB has one copy for the whole browser profile: once a write transaction has
 * completed, every later transaction, in any tab, sees it.
 *
 * Every function resolves to `undefined` / does nothing when IndexedDB is missing or fails (private modes,
 * old browsers, jsdom); callers then fall back to the localStorage map.
 */
const DB_NAME = "sts-notify";
const STORE = "shown";

let opening: Promise<IDBDatabase | undefined> | undefined;

function open(): Promise<IDBDatabase | undefined> {
  if (typeof indexedDB === "undefined") return Promise.resolve(undefined);
  opening ??= new Promise<IDBDatabase | undefined>((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE); };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => { db.close(); opening = undefined; };
        resolve(db);
      };
      req.onerror = () => { opening = undefined; resolve(undefined); };
      req.onblocked = () => { opening = undefined; resolve(undefined); };
    } catch { opening = undefined; resolve(undefined); }
  });
  return opening;
}

/** Runs one transaction; resolves after it has completed (committed), or to `undefined` if it failed. */
async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await open();
  if (!db) return undefined;
  return new Promise<T | undefined>((resolve) => {
    try {
      const tx = db.transaction(STORE, mode);
      const req = work(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req ? req.result : undefined);
      tx.onerror = () => resolve(undefined);
      tx.onabort = () => resolve(undefined);
    } catch { resolve(undefined); }
  });
}

/** The day `key` was delivered, `undefined` if not delivered, or `null` if the shared record is unavailable. */
export async function sharedMark(key: string): Promise<string | undefined | null> {
  if (!(await open())) return null;
  const day = await run<unknown>("readonly", (s) => s.get(key));
  return typeof day === "string" ? day : undefined;
}

/** Records `key` as delivered on `day`; resolves once the write is visible to every tab. */
export async function setSharedMark(key: string, day: string): Promise<void> {
  await run("readwrite", (s) => { s.put(day, key); });
}

/** Removes the record of `key` (a notification that failed after it was accepted is retried). */
export async function clearSharedMark(key: string): Promise<void> {
  await run("readwrite", (s) => { s.delete(key); });
}

/** Drops records older than `keep(day)` says; called now and then so the store stays small. */
export async function pruneSharedMarks(keep: (day: string) => boolean): Promise<void> {
  await run("readwrite", (s) => {
    const req = s.openCursor();
    req.onsuccess = () => {
      const c = req.result;
      if (!c) return;
      if (typeof c.value !== "string" || !keep(c.value)) c.delete();
      c.continue();
    };
  });
}
