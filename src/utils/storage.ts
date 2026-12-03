import { DocumentRecord, Folder, SavedSignature, ScannedPage } from '../types';
import {
  detectDocumentCornersFromCanvas,
  generateSampleDocumentPhoto,
  imageToCanvas,
  loadImage,
  processScannedPage,
} from './imageProcessing';

const DB_NAME = 'waraqa_scanner_db';
const DB_VERSION = 1;

const STORE_DOCS = 'documents';
const STORE_FOLDERS = 'folders';
const STORE_SIGNATURES = 'signatures';
const STORE_META = 'meta';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_DOCS)) {
        db.createObjectStore(STORE_DOCS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_FOLDERS)) {
        db.createObjectStore(STORE_FOLDERS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SIGNATURES)) {
        db.createObjectStore(STORE_SIGNATURES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getAllFromStore<T>(storeName: string): Promise<T[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}

async function putIntoStore<T>(storeName: string, value: T): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteFromStore(storeName: string, id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getMeta<T>(key: string): Promise<T | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readonly');
    const req = tx.objectStore(STORE_META).get(key);
    req.onsuccess = () => resolve(req.result?.value as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function setMeta<T>(key: string, value: T): Promise<void> {
  await putIntoStore(STORE_META, { key, value });
}

export const DEFAULT_FOLDERS: Folder[] = [
  { id: 'contracts', name: 'العقود والهويات', nameAr: 'العقود والهويات', nameEn: 'Contracts & IDs', isDefault: true, createdAt: 1 },
  { id: 'receipts', name: 'الفواتير', nameAr: 'الفواتير', nameEn: 'Receipts', isDefault: true, createdAt: 2 },
  { id: 'work', name: 'العمل والدراسة', nameAr: 'العمل والدراسة', nameEn: 'Work & Study', isDefault: true, createdAt: 3 },
];

export async function initializeStorageIfNeeded(): Promise<{
  documents: DocumentRecord[];
  folders: Folder[];
  signatures: SavedSignature[];
}> {
  const seeded = await getMeta<boolean>('seeded_v1');
  let folders = await getAllFromStore<Folder>(STORE_FOLDERS);
  let documents = await getAllFromStore<DocumentRecord>(STORE_DOCS);
  let signatures = await getAllFromStore<SavedSignature>(STORE_SIGNATURES);

  if (!seeded) {
    for (const f of DEFAULT_FOLDERS) {
      await putIntoStore(STORE_FOLDERS, f);
    }
    folders = DEFAULT_FOLDERS;

    // Seed 2 realistic scanned sample documents so the library is immediately testable
    const invoiceOrig = generateSampleDocumentPhoto('invoice');
    const invImg = await loadImage(invoiceOrig);
    const invCorners = detectDocumentCornersFromCanvas(imageToCanvas(invImg, 400));
    const invProcessed = await processScannedPage(invoiceOrig, invCorners, 0, 'shadow_remove', 0, 0, 85, 1200);

    const invoicePage: ScannedPage = {
      id: 'sample_p1',
      originalDataUrl: invoiceOrig,
      processedDataUrl: invProcessed.dataUrl,
      corners: invCorners,
      rotation: 0,
      filter: 'shadow_remove',
      brightness: 0,
      contrast: 0,
      shadowRemoval: 85,
      signatures: [],
      width: invProcessed.width,
      height: invProcessed.height,
    };

    const contractOrig = generateSampleDocumentPhoto('contract');
    const conImg = await loadImage(contractOrig);
    const conCorners = detectDocumentCornersFromCanvas(imageToCanvas(conImg, 400));
    const conProcessed = await processScannedPage(contractOrig, conCorners, 0, 'natural', 0, 0, 75, 1200);

    const contractPage: ScannedPage = {
      id: 'sample_p2',
      originalDataUrl: contractOrig,
      processedDataUrl: conProcessed.dataUrl,
      corners: conCorners,
      rotation: 0,
      filter: 'natural',
      brightness: 0,
      contrast: 0,
      shadowRemoval: 75,
      signatures: [],
      width: conProcessed.width,
      height: conProcessed.height,
    };

    const now = Date.now();
    const sampleDocs: DocumentRecord[] = [
      {
        id: 'doc_sample_invoice',
        title: 'فاتورة ضريبية — النخبة للتجارة',
        folderId: 'receipts',
        fileType: 'scan',
        pages: [invoicePage],
        pageCount: 1,
        sizeBytes: Math.round(invProcessed.dataUrl.length * 0.75),
        createdAt: now - 3600 * 1000 * 3,
        updatedAt: now - 3600 * 1000 * 3,
      },
      {
        id: 'doc_sample_contract',
        title: 'عقد اتفاق وتقديم خدمات',
        folderId: 'contracts',
        fileType: 'scan',
        pages: [contractPage],
        pageCount: 1,
        sizeBytes: Math.round(conProcessed.dataUrl.length * 0.75),
        createdAt: now - 3600 * 1000 * 28,
        updatedAt: now - 3600 * 1000 * 28,
      },
    ];

    for (const d of sampleDocs) {
      await putIntoStore(STORE_DOCS, d);
    }
    documents = sampleDocs;
    await setMeta('seeded_v1', true);
  }

  documents.sort((a, b) => b.updatedAt - a.updatedAt);
  folders.sort((a, b) => a.createdAt - b.createdAt);
  signatures.sort((a, b) => b.createdAt - a.createdAt);

  return { documents, folders, signatures };
}

export async function saveDocumentRecord(doc: DocumentRecord): Promise<void> {
  await putIntoStore(STORE_DOCS, doc);
}

export async function deleteDocumentRecord(id: string): Promise<void> {
  await deleteFromStore(STORE_DOCS, id);
}

export async function saveFolderRecord(folder: Folder): Promise<void> {
  await putIntoStore(STORE_FOLDERS, folder);
}

export async function deleteFolderRecord(id: string): Promise<void> {
  await deleteFromStore(STORE_FOLDERS, id);
}

export async function saveSignatureRecord(sig: SavedSignature): Promise<void> {
  await putIntoStore(STORE_SIGNATURES, sig);
}

export async function deleteSignatureRecord(id: string): Promise<void> {
  await deleteFromStore(STORE_SIGNATURES, id);
}
