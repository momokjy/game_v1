import { SAVE_SLOTS, SCENES } from './constants.mjs';

const STORAGE_PREFIX = 'crimson_stigma_estellia_save_v1_';
// 백업을 불러오기 직전의 저장 4칸을 한 벌 남겨 두는 자리. 한 번 되돌릴 수 있다
const UNDO_KEY = `${STORAGE_PREFIX}undo_import`;
// 전투 중간 저장. 저장 4칸과 따로 한 벌만 두고, 자동 저장이 새로 쓰이면 지운다
const SUSPEND_KEY = `${STORAGE_PREFIX}battle_suspend`;
const SUSPEND_FORMAT = 1;
const BACKUP_FORMAT = 'estellia-save-backup';
const BACKUP_VERSION = 1;
// 저장 한 칸은 수십 KB다. 이보다 큰 파일은 이 게임의 백업이 아니다
export const MAX_BACKUP_BYTES = 8 * 1024 * 1024;

export const SLOT_ORDER = Object.freeze([SAVE_SLOTS.AUTO, SAVE_SLOTS.SLOT_1, SAVE_SLOTS.SLOT_2, SAVE_SLOTS.SLOT_3]);
export const SAVE_SLOT_LABELS = Object.freeze({
  [SAVE_SLOTS.AUTO]: '자동 저장',
  [SAVE_SLOTS.SLOT_1]: '슬롯 1',
  [SAVE_SLOTS.SLOT_2]: '슬롯 2',
  [SAVE_SLOTS.SLOT_3]: '슬롯 3',
});

/** 백업 파일을 읽거나 쓰지 못했을 때. message는 그대로 화면에 보여 준다 */
export class SaveBackupError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'SaveBackupError';
    this.code = code;
  }
}

function buildPayload(slotId, snapshot, mapTitle = '', savedAt = null) {
  const leader = snapshot.party?.[0];
  return {
    slotId,
    savedAt: savedAt || new Date().toISOString(),
    mapTitle: mapTitle || snapshot.world?.mapId || '',
    chapter: snapshot.chapter || 1,
    playTimeSec: Math.floor(snapshot.playTimeSec || 0),
    leaderName: leader?.name || '카이엔',
    leaderLevel: leader?.level || 1,
    partyCount: snapshot.party?.length || 1,
    cleared: Boolean(snapshot.flags?.gameCleared),
    state: snapshot,
  };
}

function isPlainObject(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

/** 불러와도 게임이 멈추지 않을 만한 저장인지 본다. 일행이 비었거나 모양이 다르면 손상으로 본다 */
function isUsableState(state) {
  if (!isPlainObject(state)) return false;
  if (!Array.isArray(state.party) || state.party.length === 0) return false;
  if (!state.party.every((h) => isPlainObject(h) && typeof h.id === 'string')) return false;
  if (state.world !== undefined && !(isPlainObject(state.world) && typeof state.world.mapId === 'string')) return false;
  return true;
}

function twoDigits(n) {
  return String(n).padStart(2, '0');
}

/** 내려받을 파일 이름. 기기의 시각으로 적어, 여러 번 내보내도 어느 것이 새것인지 알 수 있게 한다 */
export function backupFileName(date = new Date()) {
  const d = `${date.getFullYear()}${twoDigits(date.getMonth() + 1)}${twoDigits(date.getDate())}`;
  const t = `${twoDigits(date.getHours())}${twoDigits(date.getMinutes())}`;
  return `estellia-save-${d}-${t}.json`;
}

/**
 * JSON.parse가 만든 값에서 '__proto__'라는 자기 키를 모두 지운다.
 * JSON.parse는 그 이름을 보통 키로 만들지만, Object.assign 같은 복사를 거치면 원형을 바꿀 수 있다.
 */
function stripProtoKeys(root) {
  const stack = [root];
  while (stack.length > 0) {
    const node = stack.pop();
    if (!node || typeof node !== 'object') continue;
    if (Object.prototype.hasOwnProperty.call(node, '__proto__')) delete node.__proto__;
    for (const value of Object.values(node)) {
      if (value && typeof value === 'object') stack.push(value);
    }
  }
  return root;
}

/**
 * 백업 파일의 글을 읽어 저장 4칸으로 바꾼다. 이 게임의 백업이 아니거나 손상되었으면 SaveBackupError를 던진다.
 * checkState를 주면 각 칸의 상태를 그것으로도 한 번 시험한다(던지면 손상으로 본다).
 */
export function parseSaveBackup(text, { checkState = null } = {}) {
  if (typeof text !== 'string' || text.length === 0) {
    throw new SaveBackupError('empty', '파일이 비어 있습니다.');
  }
  if (text.length > MAX_BACKUP_BYTES) {
    throw new SaveBackupError('too_big', '파일이 너무 큽니다. 이 게임의 저장 백업 파일이 아닙니다.');
  }
  let data;
  try {
    // reviver(두 번째 인자)는 쓰지 않는다. 개발 컴퓨터의 Node 26.14가 한때 한글이 든 글을 reviver와 함께 읽다 죽은 적이 있다
    data = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new SaveBackupError('not_json', '저장 백업 파일이 아닙니다. 내용을 읽을 수 없습니다.');
  }
  // 남이 만든 파일일 수도 있다. 나중에 복사될 때 객체의 원형을 바꾸지 못하게 그 이름을 지운다
  stripProtoKeys(data);
  if (!isPlainObject(data) || data.format !== BACKUP_FORMAT || !isPlainObject(data.slots)) {
    throw new SaveBackupError('wrong_format', '이 게임의 저장 백업 파일이 아닙니다.');
  }
  const version = Number(data.version);
  if (!Number.isFinite(version) || version < 1) {
    throw new SaveBackupError('wrong_format', '이 게임의 저장 백업 파일이 아닙니다.');
  }
  if (version > BACKUP_VERSION) {
    throw new SaveBackupError('newer', '더 새로운 판의 게임에서 만든 백업입니다. 게임을 새 판으로 바꾼 뒤 불러오세요.');
  }
  const slots = {};
  let count = 0;
  for (const slotId of SLOT_ORDER) {
    const raw = data.slots[slotId];
    if (raw === undefined || raw === null) {
      slots[slotId] = null;
      continue;
    }
    const label = SAVE_SLOT_LABELS[slotId];
    if (!isPlainObject(raw) || !isUsableState(raw.state)) {
      throw new SaveBackupError('broken_slot', `백업 안의 「${label}」 저장이 손상되어 불러올 수 없습니다.`);
    }
    if (typeof checkState === 'function') {
      try {
        checkState(structuredClone(raw.state));
      } catch {
        throw new SaveBackupError('broken_slot', `백업 안의 「${label}」 저장이 손상되어 불러올 수 없습니다.`);
      }
    }
    // 요약은 상태에서 다시 만든다. 파일에 적힌 다른 값은 믿지 않는다
    const savedAt = typeof raw.savedAt === 'string' && !Number.isNaN(Date.parse(raw.savedAt)) ? raw.savedAt : null;
    const mapTitle = typeof raw.mapTitle === 'string' ? raw.mapTitle.slice(0, 40) : '';
    slots[slotId] = buildPayload(slotId, raw.state, mapTitle, savedAt);
    count += 1;
  }
  if (count === 0) {
    throw new SaveBackupError('no_slots', '백업에 저장이 하나도 없습니다.');
  }
  const exportedAt = typeof data.exportedAt === 'string' && !Number.isNaN(Date.parse(data.exportedAt)) ? data.exportedAt : null;
  return { exportedAt, slots, count };
}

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
    const payload = buildPayload(slotId, snapshot, mapTitle);
    this.storage.setItem(this._key(slotId), JSON.stringify(payload));
    // 자동 저장이 전투 뒤의 자리를 담았다. 그 전의 멈춘 전투는 더 이을 일이 없다
    if (slotId === SAVE_SLOTS.AUTO) this.clearSuspend();
    return payload;
  }

  /**
   * 전투 중간 저장을 쓴다. state는 그 순간의 게임 상태, battle은 captureBattle의 결과,
   * summary는 이어하기 목록에 보일 짧은 요약이다(summarizeBattle).
   */
  saveSuspend({ state, context = null, battle, summary = {}, mapTitle = '' }, now = new Date()) {
    if (!isPlainObject(state) || !isPlainObject(battle)) throw new Error('saveSuspend needs state and battle');
    const snapshot = structuredClone(state);
    const leader = snapshot.party?.[0];
    const payload = {
      format: SUSPEND_FORMAT,
      savedAt: now.toISOString(),
      mapTitle: mapTitle || snapshot.world?.mapId || '',
      playTimeSec: Math.floor(snapshot.playTimeSec || 0),
      leaderName: leader?.name || '카이엔',
      leaderLevel: leader?.level || 1,
      ...summary,
      context: context ? structuredClone(context) : null,
      battle,
      state: snapshot,
    };
    this.storage.setItem(SUSPEND_KEY, JSON.stringify(payload));
    return payload;
  }

  /** 멈춘 전투를 읽는다. 없거나 읽을 수 없으면 null. */
  loadSuspend() {
    const raw = this.storage.getItem(SUSPEND_KEY);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (!isPlainObject(parsed) || parsed.format !== SUSPEND_FORMAT) return null;
      stripProtoKeys(parsed);
      if (!isUsableState(parsed.state) || !isPlainObject(parsed.battle)) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  /** 이어하기 목록이 매 프레임 묻는다. 내용이 그대로면 다시 풀지 않는다 */
  getSuspendSummary() {
    const raw = this.storage.getItem(SUSPEND_KEY);
    const hit = this._summaryCache.get(SUSPEND_KEY);
    if (hit && hit.raw === raw) return hit.meta;
    const parsed = raw ? this.loadSuspend() : null;
    let meta = null;
    if (parsed) {
      const { state: _s, battle: _b, context: _c, ...rest } = parsed;
      meta = rest;
    }
    this._summaryCache.set(SUSPEND_KEY, { raw, meta });
    return meta;
  }

  hasSuspend() {
    return this.getSuspendSummary() !== null;
  }

  clearSuspend() {
    try {
      this.storage.removeItem(SUSPEND_KEY);
    } catch {
      // 지우지 못해도 다음 자동 저장이 다시 지운다
    }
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
    return SLOT_ORDER.map((slotId) => ({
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

  /**
   * 저장 4칸을 파일 하나에 담는다. 칸이 모두 비었으면 count가 0이다.
   * 읽을 수 없게 망가진 칸은 빼고 담는다(그 칸은 어차피 불러올 수 없다).
   */
  exportBackup(now = new Date()) {
    const slots = {};
    let count = 0;
    for (const slotId of SLOT_ORDER) {
      const payload = this.load(slotId);
      const ok = payload && isUsableState(payload.state);
      slots[slotId] = ok ? payload : null;
      if (ok) count += 1;
    }
    const data = {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      game: '홍연의 성흔: 에스텔리아 연대기',
      exportedAt: now.toISOString(),
      slots,
    };
    return { text: JSON.stringify(data), fileName: backupFileName(now), count };
  }

  /**
   * 읽어 둔 백업(parseSaveBackup의 결과)으로 이 기기의 저장 4칸을 모두 바꾼다. 백업에서 빈 칸은 여기서도 비운다.
   * 바꾸기 전의 저장은 한 벌 남겨 두어 undoImport로 되살린다. 쓰다가 실패하면 처음 상태로 돌리고 던진다.
   */
  importBackup(parsed, now = new Date()) {
    if (!parsed || !isPlainObject(parsed.slots)) {
      throw new SaveBackupError('wrong_format', '이 게임의 저장 백업 파일이 아닙니다.');
    }
    const before = {};
    for (const slotId of SLOT_ORDER) before[slotId] = this.storage.getItem(this._key(slotId));
    try {
      this.storage.setItem(UNDO_KEY, JSON.stringify({ savedAt: now.toISOString(), slots: before }));
    } catch {
      throw new SaveBackupError('quota', '기기의 저장 공간이 모자라 불러오지 못했습니다. 이 기기의 저장은 그대로입니다.');
    }
    try {
      for (const slotId of SLOT_ORDER) {
        const payload = parsed.slots[slotId];
        if (payload) this.storage.setItem(this._key(slotId), JSON.stringify({ ...payload, slotId }));
        else this.storage.removeItem(this._key(slotId));
      }
    } catch {
      try {
        this._writeRaw(before);
        this.storage.removeItem(UNDO_KEY);
      } catch {
        // 되돌리기 한 벌은 남아 있으니 [되돌리기]로 다시 시도할 수 있다
      }
      this._summaryCache.clear();
      throw new SaveBackupError('quota', '기기의 저장 공간이 모자라 불러오지 못했습니다. 이 기기의 저장은 그대로입니다.');
    }
    this._summaryCache.clear();
    // 다른 기기의 저장으로 바꿨다. 이 기기에서 멈춘 전투는 그 저장과 이어지지 않는다
    this.clearSuspend();
    return true;
  }

  /** 되돌릴 수 있으면 그 저장을 남긴 시각을, 없으면 null을 준다 */
  getUndoInfo() {
    const raw = this.storage.getItem(UNDO_KEY);
    if (!raw) return null;
    try {
      const data = JSON.parse(raw);
      if (!isPlainObject(data) || !isPlainObject(data.slots)) return null;
      return { savedAt: typeof data.savedAt === 'string' ? data.savedAt : null };
    } catch {
      return null;
    }
  }

  hasUndo() {
    return this.getUndoInfo() !== null;
  }

  /** 마지막으로 백업을 불러오기 직전의 저장 4칸으로 되돌린다. 한 번 쓰면 사라진다 */
  undoImport() {
    const raw = this.storage.getItem(UNDO_KEY);
    if (!raw) return false;
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      this.storage.removeItem(UNDO_KEY);
      return false;
    }
    if (!isPlainObject(data) || !isPlainObject(data.slots)) {
      this.storage.removeItem(UNDO_KEY);
      return false;
    }
    try {
      this._writeRaw(data.slots);
    } catch {
      this._summaryCache.clear();
      return false;
    }
    this.storage.removeItem(UNDO_KEY);
    this._summaryCache.clear();
    return true;
  }

  _writeRaw(rawBySlot) {
    for (const slotId of SLOT_ORDER) {
      const raw = rawBySlot[slotId];
      if (typeof raw === 'string') this.storage.setItem(this._key(slotId), raw);
      else this.storage.removeItem(this._key(slotId));
    }
  }
}
