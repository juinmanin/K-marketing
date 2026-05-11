"use client";

const DB_NAME = "kexport-shortform-assets";
const STORE_NAME = "assets";
const DB_VERSION = 1;

export type ShortformAssetKind = "image" | "video" | "audio" | "final-video";

export type ShortformAssetRecord = {
  id: string;
  projectId: string;
  platform: string;
  sceneIndex: number;
  sceneTitle: string;
  kind: ShortformAssetKind;
  mimeType: string;
  name: string;
  url?: string;
  blob?: Blob;
  createdAt: number;
};

export type ShortformAssetInput = Omit<ShortformAssetRecord, "id" | "createdAt">;

function openDatabase() {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve<IDBDatabase | null>(null);
  }

  return new Promise<IDBDatabase | null>((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        const store = database.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("projectId", "projectId", { unique: false });
        store.createIndex("createdAt", "createdAt", { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transaction<T>(
  mode: IDBTransactionMode,
  runner: (store: IDBObjectStore, resolve: (value: T) => void, reject: (error?: unknown) => void) => void
) {
  return openDatabase().then(
    (database) =>
      new Promise<T>((resolve, reject) => {
        if (!database) {
          reject(new Error("IndexedDB is not available."));
          return;
        }

        const tx = database.transaction(STORE_NAME, mode);
        const store = tx.objectStore(STORE_NAME);
        runner(store, resolve, reject);
        tx.onerror = () => reject(tx.error);
      })
  );
}

export async function saveShortformAsset(input: ShortformAssetInput) {
  const id = `${input.projectId}-${input.platform}-${input.sceneIndex}-${input.kind}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
  const record: ShortformAssetRecord = {
    ...input,
    id,
    createdAt: Date.now(),
  };

  await transaction<void>("readwrite", (store, resolve, reject) => {
    const request = store.put(record);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });

  return record;
}

export async function listShortformAssets(projectId: string) {
  return transaction<ShortformAssetRecord[]>("readonly", (store, resolve, reject) => {
    const index = store.index("projectId");
    const request = index.getAll(projectId);
    request.onsuccess = () => {
      const records = (request.result as ShortformAssetRecord[])
        .filter((asset) => asset.projectId === projectId)
        .sort((a, b) => b.createdAt - a.createdAt);
      resolve(records);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function getShortformAsset(id: string) {
  return transaction<ShortformAssetRecord | null>("readonly", (store, resolve, reject) => {
    const request = store.get(id);
    request.onsuccess = () => resolve((request.result as ShortformAssetRecord | undefined) || null);
    request.onerror = () => reject(request.error);
  });
}

export function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export function dataUrlToBlob(dataUrl: string) {
  const [meta, data] = dataUrl.split(",");
  const mimeType = meta.match(/^data:(.*?);base64$/)?.[1] || "application/octet-stream";
  const bytes = Uint8Array.from(atob(data || ""), (char) => char.charCodeAt(0));
  return new Blob([bytes], { type: mimeType });
}

export function assetPreviewUrl(asset: ShortformAssetRecord) {
  if (asset.blob) return URL.createObjectURL(asset.blob);
  return asset.url || "";
}
