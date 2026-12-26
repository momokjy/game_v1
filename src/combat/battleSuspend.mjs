/**
 * 전투 중간 저장. 아군 차례가 막 시작된 순간의 전장을 그대로 남기고, 다시 켰을 때 그 차례부터 잇는다.
 *
 * - 남기는 것: 유닛의 수치·상태·자리, 지형, 차례 게이지, 보스 국면과 영창, 전과, 난수의 상태.
 * - 남기지 않는 것: 움직이던 모습, 떠 있던 숫자, 연출 타이머. 다시 켜면 모두 멈춘 자세로 선다.
 * - 난수의 상태도 남긴다. 껐다 켜도 같은 행동에는 같은 결과가 나오므로, 결과를 다시 굴리는 데 쓸 수 없다.
 */
import { BOSS_SCRIPTS } from '../data/bossScripts.mjs';
import { ENEMIES } from '../data/enemies.mjs';
import { DIFFICULTIES } from '../data/difficulty.mjs';
import { BATTLE_COLS, BATTLE_ROWS } from '../core/constants.mjs';
import { getReachableTiles, tileKey } from './grid.mjs';

/** 담는 꼴이 바뀌면 올린다. 다른 판의 중간 저장은 이어 가지 않고 자동 저장으로 돌아간다. */
export const BATTLE_SUSPEND_VERSION = 1;

/** 화면에만 쓰이는 유닛 값. 남기지 않고, 되살릴 때 멈춘 자세로 맞춘다. */
const UNIT_VISUAL_KEYS = new Set([
  'visualX', 'visualY', 'animOffsetY', 'animPose', 'walkFrame', 'displayHp', 'afterimages',
  'motionTrack', 'walkTrail', 'visualHold', 'flashTimer', 'shakeTimer', 'deathTimer',
]);

/** 데이터 표를 가리키는 값. 남기지 않고 되살릴 때 다시 잇는다. */
const UNIT_LINKED_KEYS = new Set(['script']);

/** 전장의 진행을 담은 엔진 값. 모두 숫자·문자열·평범한 배열과 객체다. */
const ENGINE_KEYS = [
  'turnsTaken', 'itemUses', 'maxDamageDealt', 'stolenItems', 'summonCount', 'crystalSpawnCount', 'tactics',
  'valenPhase2', 'telegraphedTiles', 'gatherTiles', 'gatherCenters', 'safeTiles', 'lastValenAction', 'coach',
];

const LOG_KEEP = 30;

/**
 * 지금 남겨도 되는가. 아군이 아직 움직이지도 행동하지도 않았고, 연출이 모두 끝난 때만 그렇다.
 */
export function isBattleSuspendPoint(engine) {
  if (!engine || engine.phase !== 'PLAYER_COMMAND') return false;
  const unit = engine.activeUnit;
  if (!unit || unit.team !== 'hero' || unit.hp <= 0 || unit.hasMoved || unit.hasActed) return false;
  if (engine.pendingAction || engine.ultimate || engine._onAnimDone) return false;
  if (Array.isArray(engine._scheduledEvents) && engine._scheduledEvents.length > 0) return false;
  if ((engine.units || []).some((u) => u.motionTrack || u.summoning)) return false;
  return true;
}

function captureUnit(unit) {
  const out = {};
  for (const [key, value] of Object.entries(unit)) {
    if (UNIT_VISUAL_KEYS.has(key) || UNIT_LINKED_KEYS.has(key)) continue;
    if (typeof value === 'function') continue;
    out[key] = value;
  }
  return out;
}

/** 엔진의 지금 전장을 JSON으로 옮길 수 있는 값으로 뜬다. */
export function captureBattle(engine) {
  if (!isBattleSuspendPoint(engine)) throw new Error('battle is not at a suspend point');
  const fields = {};
  for (const key of ENGINE_KEYS) fields[key] = engine[key] ?? null;
  const snap = {
    version: BATTLE_SUSPEND_VERSION,
    groupId: engine.groupId,
    mode: engine.mode,
    difficultyId: engine.difficulty?.id || null,
    retryCount: engine.retryCount || 0,
    autoBattle: Boolean(engine.autoBattle),
    activeUnitId: engine.activeUnit.id,
    // 난수의 상태는 32비트를 넘어 자라는 정수다. 그대로 담는다(JSON은 2^53까지 정확하다)
    rngState: Number.isFinite(engine.rng?.state) ? engine.rng.state : null,
    initialSnapshot: engine.initialSnapshot,
    units: engine.units.map(captureUnit),
    terrain: [...(engine.grid?.terrain?.values?.() || [])],
    enemiesKilled: (engine.enemiesKilled || []).map((u) => u.id),
    battleLog: (engine.battleLog || []).slice(-LOG_KEEP),
    fields,
  };
  return JSON.parse(JSON.stringify(snap));
}

function isTile(t) {
  return t && Number.isInteger(t.col) && Number.isInteger(t.row);
}

/** 되살릴 수 있는 꼴인지 본다. 지금 판의 데이터에 없는 적이 있으면 잇지 않는다. */
export function validateBattleSnapshot(snap, groupId = null) {
  if (!snap || typeof snap !== 'object') return 'empty';
  if (snap.version !== BATTLE_SUSPEND_VERSION) return 'version';
  if (typeof snap.groupId !== 'string' || (groupId && snap.groupId !== groupId)) return 'group';
  if (!Array.isArray(snap.units) || snap.units.length === 0) return 'units';
  const ids = new Set();
  for (const u of snap.units) {
    if (!u || typeof u.id !== 'string' || ids.has(u.id)) return 'unit_id';
    ids.add(u.id);
    if (u.team !== 'hero' && u.team !== 'enemy') return 'unit_team';
    if (!isTile(u) || !Number.isFinite(u.hp) || !Number.isFinite(u.maxHp)) return 'unit_stats';
    if (u.team === 'enemy' && !ENEMIES[u.enemyId]) return 'enemy_def';
  }
  const active = snap.units.find((u) => u.id === snap.activeUnitId);
  if (!active || active.team !== 'hero' || active.hp <= 0) return 'active';
  if (!snap.initialSnapshot || !Array.isArray(snap.initialSnapshot.party)) return 'initial';
  return null;
}

function restoreUnit(raw) {
  const unit = { ...raw };
  if (unit.team === 'enemy') unit.script = BOSS_SCRIPTS[unit.enemyId] || null;
  if (!Array.isArray(unit.statuses)) unit.statuses = [];
  const alive = unit.hp > 0;
  Object.assign(unit, {
    visualX: unit.col,
    visualY: unit.row,
    animOffsetY: 0,
    animPose: alive ? 'idle' : 'down',
    walkFrame: 1,
    displayHp: Math.max(0, unit.hp),
    afterimages: [],
    motionTrack: null,
    walkTrail: [],
    visualHold: null,
    flashTimer: 0,
    shakeTimer: 0,
    // 쓰러진 적은 이미 흩어진 뒤다
    deathTimer: alive ? 0 : 99,
  });
  return unit;
}

/**
 * 같은 무리로 막 만든 엔진에 남긴 전장을 입힌다. 아군의 그 차례가 막 시작된 모습이 된다.
 * 꼴이 맞지 않으면 아무것도 바꾸지 않고 오류를 던진다.
 */
export function restoreBattle(engine, snap) {
  const problem = validateBattleSnapshot(snap, engine?.groupId);
  if (problem) throw new Error(`battle snapshot rejected: ${problem}`);

  // 바위 자리가 바뀐 뒤의 판이면, 서 있던 자리가 바위나 판 밖일 수 있다
  for (const u of snap.units) {
    if (u.hp <= 0 || u.summoning) continue;
    const off = u.col < 0 || u.row < 0 || u.col >= BATTLE_COLS || u.row >= BATTLE_ROWS;
    if (off || engine.grid.obstacles.has(tileKey(u.col, u.row))) throw new Error(`battle snapshot rejected: tile ${u.id}`);
  }

  const units = snap.units.map(restoreUnit);
  const byId = new Map(units.map((u) => [u.id, u]));
  const terrain = new Map();
  for (const cell of Array.isArray(snap.terrain) ? snap.terrain : []) {
    if (!isTile(cell) || typeof cell.type !== 'string') continue;
    const key = tileKey(cell.col, cell.row);
    if (engine.grid.obstacles.has(key)) continue;
    terrain.set(key, { ...cell });
  }

  engine.units = units;
  engine.grid.terrain = terrain;
  for (const key of ENGINE_KEYS) {
    if (snap.fields && snap.fields[key] !== undefined) engine[key] = snap.fields[key];
  }
  if (!Array.isArray(engine.stolenItems)) engine.stolenItems = [];
  for (const key of ['telegraphedTiles', 'gatherTiles', 'gatherCenters', 'safeTiles']) {
    if (!Array.isArray(engine[key])) engine[key] = [];
  }
  engine.tactics = { breaks: 0, pincers: 0, backs: 0, counters: 0, hazards: 0, drives: 0, heroKos: 0, ...(engine.tactics || {}) };
  engine.turnsTaken = Number.isFinite(engine.turnsTaken) ? engine.turnsTaken : 0;
  engine.enemiesKilled = (snap.enemiesKilled || []).map((id) => byId.get(id)).filter(Boolean);
  engine.battleLog = Array.isArray(snap.battleLog) ? snap.battleLog.slice(-LOG_KEEP) : [];
  engine.initialSnapshot = snap.initialSnapshot;
  engine.retryCount = Math.max(0, Math.round(Number(snap.retryCount) || 0));
  if (snap.difficultyId && DIFFICULTIES[snap.difficultyId]) engine.difficulty = DIFFICULTIES[snap.difficultyId];
  engine.mode = snap.mode || engine.mode;
  // 다시 켠 사람이 판을 먼저 보도록 자동 전투는 끈 채로 잇는다. 한 번 누르면 다시 켜진다
  engine.autoBattle = false;
  if (Number.isFinite(snap.rngState) && snap.rngState > 0 && engine.rng && 'state' in engine.rng) engine.rng.state = snap.rngState;

  // 연출과 고르던 중인 것은 모두 비운다
  engine.floatingTexts = [];
  engine.vfxEvents = [];
  engine.ultCutIn = null;
  engine.ultimate = null;
  engine.phaseCard = null;
  engine.bossIntro = null;
  engine.introTimer = 0;
  engine.hitStopTimer = 0;
  engine.animTimer = 0;
  engine._scheduledEvents = [];
  engine._deferVisuals = false;
  engine._deferredImpacts = [];
  engine._deferredVfx = [];
  engine._deferredTexts = [];
  engine._deferredSfx = [];
  engine._deferredMoments = [];
  engine._deferredFollowups = [];
  engine._deferredSplits = [];
  engine._onAnimDone = null;
  engine._strikeTally = null;
  engine._moveOrigin = null;
  engine._autoTimer = 0;
  engine.enemyThinkTimer = 0;
  engine.pendingAction = null;
  engine.victorySummary = null;
  engine.fled = false;
  engine.attackableTiles = [];
  engine.previewAoETiles = [];
  engine.previewMovePath = [];

  const active = byId.get(snap.activeUnitId);
  engine.activeUnit = active;
  engine.phase = 'PLAYER_COMMAND';
  engine.cursorCol = active.col;
  engine.cursorRow = active.row;
  engine.reachableTiles = getReachableTiles(engine.grid, active, engine.units);
  engine.banner = { text: '전투 재개', subtext: '멈춘 차례부터 이어 갑니다', color: '#f4d03f', timer: 1.4 };
  return engine;
}

/** 이어하기 목록에 보일 짧은 요약. 큰 상태를 풀지 않고도 그릴 수 있게 따로 담는다. */
export function summarizeBattle(engine) {
  const heroes = (engine.units || []).filter((u) => u.team === 'hero');
  const enemies = (engine.units || []).filter((u) => u.team === 'enemy' && !u.summoning);
  const leader = engine.gameState?.party?.[0] || null;
  return {
    groupName: engine.group?.name || '전투',
    isBoss: Boolean(engine.isBossBattle),
    heroesUp: heroes.filter((u) => u.hp > 0).length,
    heroesTotal: heroes.length,
    enemiesLeft: enemies.filter((u) => u.hp > 0).length,
    leaderName: leader?.name || '카이엔',
    leaderLevel: leader?.level || 1,
  };
}
