export type PdfRevision = {
  id: string;
  name: string;
  size: number;
  type: string;
  blob: Blob;
  operation: string;
  createdAt: number;
};

export type StoredPdfFile = {
  id: string;
  name: string;
  size: number;
  type: string;
  blob: Blob;
  createdAt: number;
  updatedAt: number;
  revisions: PdfRevision[];
};

export type StorageUsage = {
  usage: number;
  quota: number;
};

const DATABASE = "stirling-pdf-library";
const STORE = "files";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 2);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE)) {
        database.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Unable to open file library."));
  });
}

export const fileLibrary = {
  async save(file: File): Promise<StoredPdfFile> {
    const record: StoredPdfFile = {
      id: crypto.randomUUID(),
      name: file.name,
      size: file.size,
      type: file.type || "application/pdf",
      blob: file,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      revisions: [],
    };
    const database = await openDatabase();
    await transaction(database, "readwrite", STORE, (store) => store.put(record));
    database.close();
    return record;
  },

  async saveBlob(name: string, blob: Blob): Promise<StoredPdfFile> {
    const file = new File([blob], name, { type: blob.type || "application/pdf" });
    return this.save(file);
  },

  async list(): Promise<StoredPdfFile[]> {
    const database = await openDatabase();
    const records = await transaction<StoredPdfFile[]>(database, "readonly", STORE, (store) => store.getAll());
    database.close();
    return records
      .map((record) => ({ ...record, revisions: record.revisions ?? [] }))
      .sort((left, right) => right.updatedAt - left.updatedAt);
  },

  async get(id: string): Promise<StoredPdfFile | undefined> {
    const database = await openDatabase();
    const record = await transaction<StoredPdfFile | undefined>(database, "readonly", STORE, (store) => store.get(id));
    database.close();
    return record;
  },

  async rename(id: string, name: string) {
    const record = await this.get(id);
    if (!record) return;
    const updated = { ...record, name, updatedAt: Date.now() };
    const database = await openDatabase();
    await transaction(database, "readwrite", STORE, (store) => store.put(updated));
    database.close();
  },

  async remove(id: string) {
    const database = await openDatabase();
    await transaction(database, "readwrite", STORE, (store) => store.delete(id));
    database.close();
  },

  async removeMany(ids: string[]) {
    const database = await openDatabase();
    await transaction(database, "readwrite", STORE, (store) => {
      ids.forEach((id) => store.delete(id));
      return store.count();
    });
    database.close();
  },

  async clear() {
    const database = await openDatabase();
    await transaction(database, "readwrite", STORE, (store) => store.clear());
    database.close();
  },

  async findOrSaveOriginal(file: File): Promise<StoredPdfFile> {
    const records = await this.list();
    const existing = records.find((record) => record.name === file.name && record.size === file.size);
    return existing ?? this.save(file);
  },

  async addRevision(id: string, blob: Blob, name: string, operation: string, limit = 10) {
    const record = await this.get(id);
    if (!record) return;
    const revision: PdfRevision = {
      id: crypto.randomUUID(),
      name,
      size: blob.size,
      type: blob.type || "application/pdf",
      blob,
      operation,
      createdAt: Date.now(),
    };
    const existingRevisions = record.revisions ?? [];
    const originalRevision: PdfRevision | null = existingRevisions.length === 0
      ? {
          id: crypto.randomUUID(),
          name: record.name,
          size: record.size,
          type: record.type,
          blob: record.blob,
          operation: "Original",
          createdAt: record.createdAt,
        }
      : null;
    const revisions = limit === 0
      ? []
      : [...(originalRevision ? [originalRevision] : existingRevisions), revision].slice(-limit);
    const updated: StoredPdfFile = {
      ...record,
      blob,
      name,
      size: blob.size,
      type: blob.type || "application/pdf",
      updatedAt: Date.now(),
      revisions,
    };
    const database = await openDatabase();
    await transaction(database, "readwrite", STORE, (store) => store.put(updated));
    database.close();
    return updated;
  },

  async revert(id: string, revisionId: string) {
    const record = await this.get(id);
    if (!record) return;
    const revision = (record.revisions ?? []).find((item) => item.id === revisionId);
    if (!revision) return;
    const reverted: StoredPdfFile = { ...record, blob: revision.blob, name: revision.name, size: revision.size, type: revision.type, updatedAt: Date.now() };
    const database = await openDatabase();
    await transaction(database, "readwrite", STORE, (store) => store.put(reverted));
    database.close();
    return reverted;
  },

  async removeRevision(id: string, revisionId: string) {
    const record = await this.get(id);
    if (!record) return;
    const updated = { ...record, revisions: (record.revisions ?? []).filter((revision) => revision.id !== revisionId), updatedAt: Date.now() };
    const database = await openDatabase();
    await transaction(database, "readwrite", STORE, (store) => store.put(updated));
    database.close();
  },

  async pruneRevisions(id: string, keep: number) {
    const record = await this.get(id);
    if (!record) return;
    const revisions = keep === 0 ? [] : (record.revisions ?? []).slice(-keep);
    const updated = { ...record, revisions, updatedAt: Date.now() };
    const database = await openDatabase();
    await transaction(database, "readwrite", STORE, (store) => store.put(updated));
    database.close();
  },

  async storageUsage(): Promise<StorageUsage> {
    if (navigator.storage?.estimate) {
      const estimate = await navigator.storage.estimate();
      return { usage: estimate.usage ?? 0, quota: estimate.quota ?? 0 };
    }
    const records = await this.list();
    return {
      usage: records.reduce((total, record) => total + record.size + (record.revisions ?? []).reduce((sum, revision) => sum + revision.size, 0), 0),
      quota: 0,
    };
  },
};

function transaction<T>(
  database: IDBDatabase,
  mode: IDBTransactionMode,
  storeName: string,
  operation: (store: IDBObjectStore) => IDBRequest,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const request = database.transaction(storeName, mode).objectStore(storeName);
    let result: T;
    const transactionRequest = operation(request);
    transactionRequest.onsuccess = () => { result = transactionRequest.result as T; };
    const transaction = transactionRequest.transaction;
    if (transaction) {
      transaction.oncomplete = () => resolve(result);
      transaction.onerror = () => reject(transaction.error ?? new Error("File library operation failed."));
      transaction.onabort = () => reject(transaction.error ?? new Error("File library operation was cancelled."));
    }
  });
}
