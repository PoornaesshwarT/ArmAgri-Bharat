import {
  HistoryStore,
  HistoryScanRecord,
  UserProfile,
  AskExpertCase,
  OutboxItem,
} from '@armagri/core';

const DB_NAME = 'ArmAgriDB';
const DB_VERSION = 2;

export class WebProductStore implements HistoryStore {
  private db: IDBDatabase | null = null;
  private deviceId: string;

  constructor() {
    this.deviceId = this.getOrCreateDeviceId();
  }

  private getOrCreateDeviceId(): string {
    if (typeof window !== 'undefined' && window.localStorage) {
      let id = localStorage.getItem('armagri_device_id');
      if (!id) {
        id = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `arm_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
        localStorage.setItem('armagri_device_id', id);
      }
      return id;
    }
    return `arm_${Date.now()}`;
  }

  getDeviceId(): string {
    return this.deviceId;
  }

  async init(): Promise<void> {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      return;
    }

    return new Promise((resolve) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains('scans')) {
          db.createObjectStore('scans', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('profile')) {
          db.createObjectStore('profile', { keyPath: 'deviceId' });
        }
        if (!db.objectStoreNames.contains('crops')) {
          db.createObjectStore('crops', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('contentPacks')) {
          db.createObjectStore('contentPacks', { keyPath: 'version' });
        }
        if (!db.objectStoreNames.contains('cases')) {
          db.createObjectStore('cases', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('outbox')) {
          db.createObjectStore('outbox', { keyPath: 'id' });
        }
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onerror = () => {
        console.warn('IndexedDB failed to open:', request.error);
        resolve();
      };
    });
  }

  // --- Scans (HistoryStore interface) ---
  async saveScan(scan: HistoryScanRecord): Promise<void> {
    if (!this.db) await this.init();
    if (!this.db) return;

    return new Promise((resolve) => {
      const tx = this.db!.transaction('scans', 'readwrite');
      const store = tx.objectStore('scans');
      const req = store.put(scan);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    });
  }

  async getScans(): Promise<HistoryScanRecord[]> {
    if (!this.db) await this.init();
    if (!this.db) return [];

    return new Promise((resolve) => {
      const tx = this.db!.transaction('scans', 'readonly');
      const store = tx.objectStore('scans');
      const req = store.getAll();

      req.onsuccess = () => {
        const results = req.result as HistoryScanRecord[];
        results.sort((a, b) => b.timestamp - a.timestamp);
        resolve(results);
      };

      req.onerror = () => resolve([]);
    });
  }

  async getScanById(id: string): Promise<HistoryScanRecord | null> {
    if (!this.db) await this.init();
    if (!this.db) return null;

    return new Promise((resolve) => {
      const tx = this.db!.transaction('scans', 'readonly');
      const store = tx.objectStore('scans');
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  }

  async exportJson(): Promise<string> {
    const scans = await this.getScans();
    return JSON.stringify(scans, null, 2);
  }

  async clear(): Promise<void> {
    if (!this.db) await this.init();
    if (!this.db) return;

    return new Promise((resolve) => {
      const tx = this.db!.transaction('scans', 'readwrite');
      const store = tx.objectStore('scans');
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    });
  }

  // --- Profile Store ---
  async getProfile(): Promise<UserProfile> {
    if (!this.db) await this.init();
    const defaultProfile: UserProfile = {
      deviceId: this.deviceId,
      language: 'en',
      state: 'Tamil Nadu',
      district: 'Coimbatore',
      name: 'Farmer',
      phone: '',
      village: '',
      farmSizeAcres: 2.5,
      avatarInitial: '🌾',
      selectedCrops: ['Rice', 'Tomato', 'Potato'],
      plots: [
        {
          id: 'plot_1',
          cropId: 'rice',
          cropName: 'Rice (Paddy)',
          cropNameTa: 'நெல்',
          areaAcres: 1.5,
          sowingDate: new Date(Date.now() - 35 * 86400000).toISOString().split('T')[0], // 35 days ago
          irrigationType: 'canal',
          soilType: 'clay_loam',
        },
        {
          id: 'plot_2',
          cropId: 'tomato',
          cropName: 'Tomato',
          cropNameTa: 'தக்காளி',
          areaAcres: 1.0,
          sowingDate: new Date(Date.now() - 20 * 86400000).toISOString().split('T')[0], // 20 days ago
          irrigationType: 'drip',
          soilType: 'red_loam',
        },
      ],
      batterySaver: false,
      dataSharingConsent: false,
      aiHelperOptIn: false,
      llamaModelSize: '1B',
      onboarded: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    if (!this.db) return defaultProfile;

    return new Promise((resolve) => {
      const tx = this.db!.transaction('profile', 'readonly');
      const store = tx.objectStore('profile');
      const req = store.get(this.deviceId);
      req.onsuccess = () => resolve(req.result ? { ...defaultProfile, ...req.result } : defaultProfile);
      req.onerror = () => resolve(defaultProfile);
    });
  }

  async saveProfile(profile: UserProfile): Promise<void> {
    if (!this.db) await this.init();
    if (!this.db) return;

    return new Promise((resolve) => {
      const tx = this.db!.transaction('profile', 'readwrite');
      const store = tx.objectStore('profile');
      const req = store.put({ ...profile, deviceId: this.deviceId, updatedAt: Date.now() });
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    });
  }

  // --- Outbox Store (Offline queues for Crop Requests & Cases) ---
  async getOutbox(): Promise<OutboxItem[]> {
    if (!this.db) await this.init();
    if (!this.db) return [];

    return new Promise((resolve) => {
      const tx = this.db!.transaction('outbox', 'readonly');
      const store = tx.objectStore('outbox');
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  }

  async addToOutbox(item: OutboxItem): Promise<void> {
    if (!this.db) await this.init();
    if (!this.db) return;

    return new Promise((resolve) => {
      const tx = this.db!.transaction('outbox', 'readwrite');
      const store = tx.objectStore('outbox');
      const req = store.put(item);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    });
  }

  async removeFromOutbox(id: string): Promise<void> {
    if (!this.db) await this.init();
    if (!this.db) return;

    return new Promise((resolve) => {
      const tx = this.db!.transaction('outbox', 'readwrite');
      const store = tx.objectStore('outbox');
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    });
  }

  // --- Extension Cases Store ---
  async getCases(): Promise<AskExpertCase[]> {
    if (!this.db) await this.init();
    if (!this.db) return [];

    return new Promise((resolve) => {
      const tx = this.db!.transaction('cases', 'readonly');
      const store = tx.objectStore('cases');
      const req = store.getAll();
      req.onsuccess = () => {
        const results = req.result as AskExpertCase[];
        results.sort((a, b) => b.timestamp - a.timestamp);
        resolve(results);
      };
      req.onerror = () => resolve([]);
    });
  }

  async saveCase(c: AskExpertCase): Promise<void> {
    if (!this.db) await this.init();
    if (!this.db) return;

    return new Promise((resolve) => {
      const tx = this.db!.transaction('cases', 'readwrite');
      const store = tx.objectStore('cases');
      const req = store.put(c);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    });
  }
}
