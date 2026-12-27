// Local IndexedDB Persistence for Sittuyin 3D Studio
// Automatically saves & restores ALL settings, custom GLB presets, uploaded .glb/.hdr/.exr/textures, and per-GLB shader edits across reloads!

const DB_NAME = 'Sittuyin3DStudioDB';
const DB_VERSION = 1;
const STORE_STATE = 'projectState';
const STORE_ASSETS = 'binaryAssets';

class StudioPersistence {
  constructor() {
    this._dbPromise = null;
    this._saveTimer = null;
  }

  openDB() {
    if (this._dbPromise) return this._dbPromise;
    this._dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_STATE)) {
          db.createObjectStore(STORE_STATE);
        }
        if (!db.objectStoreNames.contains(STORE_ASSETS)) {
          db.createObjectStore(STORE_ASSETS);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }).catch((err) => {
      console.warn('IndexedDB unavailable:', err);
      return null;
    });
    return this._dbPromise;
  }

  async saveProjectState(snapshot) {
    const db = await this.openDB();
    if (!db) return false;
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_STATE, 'readwrite');
      tx.objectStore(STORE_STATE).put(snapshot, 'current');
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  }

  scheduleSaveState(getSnapshotFn, onSaved, delayMs = 300) {
    clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(async () => {
      try {
        const snap = getSnapshotFn();
        const ok = await this.saveProjectState(snap);
        if (ok) onSaved?.();
      } catch (err) {
        console.warn('Auto-save failed:', err);
      }
    }, delayMs);
  }

  async loadProjectState() {
    const db = await this.openDB();
    if (!db) return null;
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_STATE, 'readonly');
      const req = tx.objectStore(STORE_STATE).get('current');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  }

  async saveBinaryAsset(key, { file, kind, meta = {} }) {
    const db = await this.openDB();
    if (!db || !file) return false;
    const buffer = await file.arrayBuffer();
    const record = {
      key,
      kind, // 'glb' | 'hdri' | 'texture'
      name: file.name,
      mimeType: file.type || 'application/octet-stream',
      buffer,
      meta,
      savedAt: Date.now()
    };
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_ASSETS, 'readwrite');
      tx.objectStore(STORE_ASSETS).put(record, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  }

  async deleteBinaryAsset(key) {
    const db = await this.openDB();
    if (!db) return false;
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_ASSETS, 'readwrite');
      tx.objectStore(STORE_ASSETS).delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  }

  async deleteBinaryAssetsByPrefix(prefix) {
    const db = await this.openDB();
    if (!db || !prefix) return false;
    const all = await this.loadAllBinaryAssets();
    const keys = all.map((a) => a.key).filter((k) => typeof k === 'string' && k.startsWith(prefix));
    if (!keys.length) return true;
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_ASSETS, 'readwrite');
      const store = tx.objectStore(STORE_ASSETS);
      keys.forEach((k) => store.delete(k));
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  }

  async loadAllBinaryAssets() {
    const db = await this.openDB();
    if (!db) return [];
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_ASSETS, 'readonly');
      const req = tx.objectStore(STORE_ASSETS).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  }

  // Fast selective loader: reads ONLY tiny key strings first, then fetches ONLY matching binary records!
  async loadBinaryAssetsMatching(keyPredicate) {
    const db = await this.openDB();
    if (!db) return [];
    const keys = await new Promise((resolve) => {
      const tx = db.transaction(STORE_ASSETS, 'readonly');
      const req = tx.objectStore(STORE_ASSETS).getAllKeys();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
    const wanted = keys.filter((k) => typeof k === 'string' && keyPredicate(k));
    if (!wanted.length) return [];
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_ASSETS, 'readonly');
      const store = tx.objectStore(STORE_ASSETS);
      const out = [];
      let remaining = wanted.length;
      wanted.forEach((k) => {
        const req = store.get(k);
        req.onsuccess = () => {
          if (req.result) out.push(req.result);
          if (--remaining === 0) resolve(out);
        };
        req.onerror = () => {
          if (--remaining === 0) resolve(out);
        };
      });
    });
  }

  async clearAll() {
    clearTimeout(this._saveTimer);
    const db = await this.openDB();
    if (!db) return false;
    return new Promise((resolve) => {
      const tx = db.transaction([STORE_STATE, STORE_ASSETS], 'readwrite');
      tx.objectStore(STORE_STATE).clear();
      tx.objectStore(STORE_ASSETS).clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  }
}

export const persistence = new StudioPersistence();
