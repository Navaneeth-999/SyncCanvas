import type { Canvas, CanvasElement, LocalCanvasState } from '../types';

const DB_NAME = 'synccanvas_offline';
const DB_VERSION = 1;

const STORES = {
  canvases: 'canvases',
  elements: 'elements',
  localState: 'localState',
} as const;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORES.canvases)) {
        db.createObjectStore(STORES.canvases, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.elements)) {
        const store = db.createObjectStore(STORES.elements, { keyPath: 'id' });
        store.createIndex('canvasId', 'canvasId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.localState)) {
        db.createObjectStore(STORES.localState, { keyPath: 'canvasId' });
      }
    };
  });
}

async function getStore<T>(
  storeName: string,
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    const request = operation(store);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Canvases
export async function saveCanvasLocal(canvas: Canvas): Promise<void> {
  await getStore(STORES.canvases, 'readwrite', (s) => s.put(canvas));
}

export async function getLocalCanvases(): Promise<Canvas[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.canvases, 'readonly');
    const store = tx.objectStore(STORES.canvases);
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Elements
export async function saveElementLocal(element: CanvasElement): Promise<void> {
  await getStore(STORES.elements, 'readwrite', (s) => s.put(element));
}

export async function getLocalElements(canvasId: string): Promise<CanvasElement[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.elements, 'readonly');
    const store = tx.objectStore(STORES.elements);
    const index = store.index('canvasId');
    const request = index.getAll(canvasId);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function deleteElementLocal(id: string): Promise<void> {
  await getStore(STORES.elements, 'readwrite', (s) => s.delete(id));
}

// Local state
export async function saveLocalState(state: LocalCanvasState & { canvasId: string }): Promise<void> {
  await getStore(STORES.localState, 'readwrite', (s) => s.put(state));
}

export async function getLocalState(canvasId: string): Promise<(LocalCanvasState & { canvasId: string }) | undefined> {
  return getStore(STORES.localState, 'readonly', (s) => s.get(canvasId));
}
