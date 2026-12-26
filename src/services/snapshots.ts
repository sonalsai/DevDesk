/** Recovery snapshots kept in IndexedDB. Every call resolves to null when IndexedDB is unavailable. */
const DB_NAME = 'DevDeskEnterpriseDB'; // existing name, so older snapshots stay readable
const STORE = 'snapshots';

export interface SnapshotInfo {
  id: string;
  timestamp: string;
  label: string;
  sizeBytes: number;
}

type StoredSnapshot = SnapshotInfo & { data: unknown };

function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') return resolve(null);
    try {
      const open = indexedDB.open(DB_NAME, 1);
      open.onupgradeneeded = () => {
        open.result.createObjectStore(STORE, { keyPath: 'id' });
      };
      open.onerror = () => resolve(null);
      open.onsuccess = () => {
        const db = open.result;
        try {
          const tx = db.transaction(STORE, mode);
          const request = action(tx.objectStore(STORE));
          // Wait for the transaction, not the request: a full disk only fails at commit.
          tx.oncomplete = () => {
            db.close();
            resolve(request.result);
          };
          tx.onabort = () => {
            db.close();
            resolve(null);
          };
        } catch {
          db.close();
          resolve(null);
        }
      };
    } catch {
      resolve(null);
    }
  });
}

/** Resolves to false when the snapshot could not be stored. Reusing an id replaces that snapshot. */
export async function saveSnapshot(
  label: string,
  data: unknown,
  id = `snap-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
): Promise<boolean> {
  const snapshot: StoredSnapshot = {
    id,
    label,
    data,
    timestamp: new Date().toISOString(),
    sizeBytes: new Blob([JSON.stringify(data)]).size,
  };
  return (await run('readwrite', (s) => s.put(snapshot))) !== null;
}

export async function listSnapshots(): Promise<SnapshotInfo[]> {
  const all = ((await run('readonly', (s) => s.getAll())) || []) as StoredSnapshot[];
  return all
    .map(({ id, timestamp, label, sizeBytes }) => ({ id, timestamp, label, sizeBytes }))
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

export async function getSnapshotData(id: string): Promise<unknown> {
  const snapshot = (await run('readonly', (s) => s.get(id))) as StoredSnapshot | null | undefined;
  return snapshot?.data ?? null;
}

export async function deleteSnapshot(id: string): Promise<void> {
  await run('readwrite', (s) => s.delete(id));
}

export async function clearSnapshots(): Promise<void> {
  await run('readwrite', (s) => s.clear());
}
