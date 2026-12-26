import type { DemoState } from './previewData';

const DATABASE = `returnable-inventory-demo:${import.meta.env.BASE_URL}`;
const STORE = 'workspace';
const KEY = 'current';
let connection: Promise<IDBDatabase> | undefined;
let pendingWrite: Promise<void> = Promise.resolve();

function openDatabase() {
  if (!connection) {
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DATABASE, 1);
      let blocked = false;
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onerror = () => reject(request.error);
      request.onblocked = () => {
        blocked = true;
        reject(new Error('Close other demo tabs and try again.'));
      };
      request.onsuccess = () => {
        const database = request.result;
        if (blocked) { database.close(); return; }
        database.onversionchange = () => { database.close(); connection = undefined; };
        resolve(database);
      };
    }).catch((error) => { connection = undefined; throw error; });
  }
  return connection;
}

async function transaction(mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest): Promise<unknown> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE, mode);
    const request = operation(transaction.objectStore(STORE));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error ?? new Error('Local save was interrupted.'));
    transaction.onerror = () => reject(transaction.error);
  });
}

export async function readDemoState(): Promise<DemoState | undefined> {
  const stored = await transaction('readonly', (store) => store.get(KEY));
  if (stored === undefined) return undefined;
  const record = stored as { version?: number; state?: Partial<DemoState> };
  if (record?.version !== 1 || !record.state
    || !['people', 'items', 'loans', 'returns'].every((key) => Array.isArray(record.state?.[key as keyof DemoState]))) {
    throw new Error('Saved demo data is incompatible.');
  }
  return record.state as DemoState;
}

export function writeDemoState(state: DemoState): Promise<void> {
  // Serialize writes so an older photo or issue cannot overwrite a later save.
  pendingWrite = pendingWrite.catch(() => undefined).then(async () => {
    await transaction('readwrite', (store) => store.put({ version: 1, state }, KEY));
  });
  return pendingWrite;
}
