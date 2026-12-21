import { SAVE_SLOTS, SCENES } from './constants.mjs';

const STORAGE_PREFIX = 'crimson_stigma_estellia_save_v1_';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, val) {
      store.set(key, String(val));
    },
    removeItem(key) {
      store.delete(key);
    },
  };
}

const memoryFallback = createMemoryStorage();

function getStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Ignore restricted storage environments and fall back to memory
  }
  return memoryFallback;
}

export class SaveManager {
  constructor(storage = null) {
    this.storage = storage || getStorage();
    this._summaryCache = new Map();
  }

  _key(slotId) {
    return `${STORAGE_PREFIX}${slotId}`;
  }

  save(slotId, gameState, mapTitle = '') {
    if (!Object.values(SAVE_SLOTS).includes(slotId)) {
      throw new Error(`Invalid save slot: ${slotId}`);
    }
    const snapshot = structuredClone(gameState);
    // Always restore into FIELD (unless cleared ending saved)
    if (snapshot.scene !== SCENES.FIELD && snapshot.scene !== SCENES.ENDING) {
      snapshot.scene = SCENES.FIELD;
    }
    const leader = snapshot.party?.[0];
    const payload = {
      slotId,
      savedAt: new Date().toISOString(),
      mapTitle: mapTitle || snapshot.world?.mapId || '',
      chapter: snapshot.chapter || 1,
      playTimeSec: Math.floor(snapshot.playTimeSec || 0),
      leaderName: leader?.name || '카이엔',
      leaderLevel: leader?.level || 1,
      partyCount: snapshot.party?.length || 1,
      cleared: Boolean(snapshot.flags?.gameCleared),
      state: snapshot,
    };
    this.storage.setItem(this._key(slotId), JSON.stringify(payload));
    return payload;
  }

  load(slotId) {
    const raw = this.storage.getItem(this._key(slotId));
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.state) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  getSlotSummary(slotId) {
    // 목록 화면은 매 프레임 묻는다. 저장 내용이 그대로면 큰 JSON을 다시 풀지 않는다
    const raw = this.storage.getItem(this._key(slotId));
    const hit = this._summaryCache.get(slotId);
    if (hit && hit.raw === raw) return hit.meta;
    const parsed = this.load(slotId);
    let meta = null;
    if (parsed) {
      const { state: _ignored, ...rest } = parsed;
      meta = rest;
    }
    this._summaryCache.set(slotId, { raw, meta });
    return meta;
  }

  listSlots() {
    return [
      SAVE_SLOTS.AUTO,
      SAVE_SLOTS.SLOT_1,
      SAVE_SLOTS.SLOT_2,
      SAVE_SLOTS.SLOT_3,
    ].map((slotId) => ({
      slotId,
      meta: this.getSlotSummary(slotId),
    }));
  }

  hasAnySave() {
    return this.listSlots().some((s) => s.meta !== null);
  }

  deleteSlot(slotId) {
    this.storage.removeItem(this._key(slotId));
  }
}
