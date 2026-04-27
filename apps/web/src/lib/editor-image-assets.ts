"use client";

import { cloneLayoutDocument, type LayoutDocument } from "@/lib/layout-document";

const DB_NAME = "kexport-editor-assets";
const STORE_NAME = "images";
const DB_VERSION = 1;
const ASSET_PREFIX = "kexport-asset://";

type StoredEditorImageAsset = {
  id: string;
  projectId: string;
  blob: Blob;
  createdAt: number;
};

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

function readTransaction<T>(
  mode: IDBTransactionMode,
  runner: (store: IDBObjectStore, resolve: (value: T) => void, reject: (error?: unknown) => void) => void
) {
  return openDatabase().then(
    (database) =>
      new Promise<T>((resolve, reject) => {
        if (!database) {
          reject(new Error("IndexedDB is not available"));
          return;
        }

        const transaction = database.transaction(STORE_NAME, mode);
        const store = transaction.objectStore(STORE_NAME);
        runner(store, resolve, reject);
        transaction.onerror = () => reject(transaction.error);
      })
  );
}

function assetIdFromRef(ref: string) {
  return ref.startsWith(ASSET_PREFIX) ? ref.slice(ASSET_PREFIX.length) : ref;
}

export function createEditorImageAssetRef(id: string) {
  return `${ASSET_PREFIX}${id}`;
}

export function isEditorImageAssetRef(src: string | null | undefined) {
  return Boolean(src && src.startsWith(ASSET_PREFIX));
}

export async function saveEditorImageAsset(projectId: string, blob: Blob) {
  const id = `${projectId}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const record: StoredEditorImageAsset = {
    id,
    projectId,
    blob,
    createdAt: Date.now(),
  };

  await readTransaction<void>("readwrite", (store, resolve, reject) => {
    const request = store.put(record);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });

  return {
    id,
    ref: createEditorImageAssetRef(id),
  };
}

export async function getEditorImageAssetBlob(ref: string) {
  const id = assetIdFromRef(ref);

  return readTransaction<Blob | null>("readonly", (store, resolve, reject) => {
    const request = store.get(id);
    request.onsuccess = () => {
      const record = request.result as StoredEditorImageAsset | undefined;
      resolve(record?.blob || null);
    };
    request.onerror = () => reject(request.error);
  });
}

function blobToDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function getEditorImageAssetObjectUrl(ref: string) {
  const blob = await getEditorImageAssetBlob(ref);
  return blob ? URL.createObjectURL(blob) : null;
}

export async function getEditorImageAssetDataUrl(ref: string) {
  const blob = await getEditorImageAssetBlob(ref);
  return blob ? blobToDataUrl(blob) : null;
}

export async function resolveLayoutDocumentImageAssets(
  document: LayoutDocument,
  mode: "object-url" | "data-url" = "object-url"
) {
  const draft = cloneLayoutDocument(document);

  await Promise.all(
    draft.sections.map(async (section) => {
      await Promise.all(
        section.blocks.map(async (block) => {
          if (block.kind !== "image" || !isEditorImageAssetRef(block.src)) return;
          const resolved =
            mode === "data-url"
              ? await getEditorImageAssetDataUrl(block.src)
              : await getEditorImageAssetObjectUrl(block.src);
          if (resolved) {
            block.src = resolved;
          }
        })
      );
    })
  );

  return draft;
}
