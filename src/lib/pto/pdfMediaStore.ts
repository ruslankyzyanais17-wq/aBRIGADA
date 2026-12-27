"use client";

/**
 * Browser IndexedDB + In-Memory Store for real uploaded PDF page images
 * so high-resolution blueprint sheets persist across reloads without hitting localStorage's 5MB limit.
 */

const DB_NAME = "abrigada_pto_pdf_media_v1";
const STORE_NAME = "sheet_images";

const memoryCache = new Map<string, string>();
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // ignore subscriber errors
    }
  });
}

export function subscribeSheetImages(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function getCachedSheetImageSync(sheetId: string): string | null {
  return memoryCache.get(sheetId) ?? null;
}

export async function saveSheetImage(
  sheetId: string,
  dataUrl: string
): Promise<void> {
  memoryCache.set(sheetId, dataUrl);
  notifyListeners();

  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(dataUrl, sheetId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadSheetImage(sheetId: string): Promise<string | null> {
  const cached = memoryCache.get(sheetId);
  if (cached) return cached;

  const db = await openDb();
  if (!db) return null;
  return new Promise<string | null>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(sheetId);
      req.onsuccess = () => {
        const val = typeof req.result === "string" ? req.result : null;
        if (val) {
          memoryCache.set(sheetId, val);
          notifyListeners();
        }
        resolve(val);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function preloadSheetImages(sheetIds: string[]): Promise<void> {
  const missing = sheetIds.filter((id) => !memoryCache.has(id));
  if (missing.length === 0) return;

  const db = await openDb();
  if (!db) return;

  await Promise.all(
    missing.map(
      (id) =>
        new Promise<void>((resolve) => {
          try {
            const tx = db.transaction(STORE_NAME, "readonly");
            const req = tx.objectStore(STORE_NAME).get(id);
            req.onsuccess = () => {
              if (typeof req.result === "string") {
                memoryCache.set(id, req.result);
              }
              resolve();
            };
            req.onerror = () => resolve();
          } catch {
            resolve();
          }
        })
    )
  );
  notifyListeners();
}
