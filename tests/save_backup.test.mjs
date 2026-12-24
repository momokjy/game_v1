// 저장 백업: 저장 4칸을 파일 하나로 내보내고, 그 파일로 이 기기의 저장을 바꾸고, 한 번 되돌린다
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { SAVE_SLOTS, SCENES, DISPLAY_WIDTH, DISPLAY_HEIGHT } from '../src/core/constants.mjs';
import { createHeroInstance, createInitialGameState } from '../src/core/contracts.mjs';
import { InputManager } from '../src/core/input.mjs';
import { SaveManager, SaveBackupError, backupFileName, parseSaveBackup } from '../src/core/save.mjs';
import { ALL_HERO_DEFS } from '../src/data/roster.mjs';
import { GameApp } from '../src/main.mjs';
import { SaveBackupPanel, pickExportRoute } from '../src/ui/backupPanel.mjs';
import { MenuUI } from '../src/ui/menuUI.mjs';
import { createMockCanvas, installMockSurfaces, uninstallMockSurfaces } from './helpers/mockCanvas.mjs';

function memoryStorage(failWhen = null) {
  const store = new Map();
  return {
    store,
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => {
      if (failWhen && failWhen(k, v)) throw new Error('QuotaExceededError');
      store.set(k, String(v));
    },
    removeItem: (k) => store.delete(k),
  };
}

const makeState = (ids = ['kaien', 'seria'], level = 5) => {
  const state = createInitialGameState(ids.map((id) => createHeroInstance(ALL_HERO_DEFS[id], level)));
  state.world = { ...(state.world || {}), mapId: 'elmheart_town' };
  state.gold = 777;
  state.playTimeSec = 3725;
  return state;
};

// ---------- 아주 작은 가짜 문서: 창이 만드는 요소와 단추만 흉내 낸다 ----------
class FakeEl {
  constructor(tag, doc) {
    this.tagName = tag.toUpperCase();
    this.ownerDocument = doc;
    this.children = [];
    this.parent = null;
    this.attrs = {};
    this.listeners = {};
    this.style = {};
    this.hidden = false;
    this.disabled = false;
    this.className = '';
    this._text = '';
    this.value = '';
    this.files = null;
    const self = this;
    this.classList = {
      toggle(name, on) {
        const set = new Set(self.className.split(/\s+/).filter(Boolean));
        if (on) set.add(name);
        else set.delete(name);
        self.className = [...set].join(' ');
      },
      contains: (name) => self.className.split(/\s+/).includes(name),
    };
  }
  set textContent(v) {
    this.children = [];
    this._text = String(v);
  }
  get textContent() {
    return this._text + this.children.map((c) => c.textContent).join(' ');
  }
  appendChild(c) {
    c.parent = this;
    this.children.push(c);
    return c;
  }
  remove() {
    if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this);
    this.parent = null;
  }
  setAttribute(k, v) {
    this.attrs[k] = String(v);
  }
  getAttribute(k) {
    return this.attrs[k] ?? null;
  }
  addEventListener(type, fn) {
    (this.listeners[type] ||= []).push(fn);
  }
  dispatch(type, extra = {}) {
    let stopped = false;
    const ev = { type, target: this, preventDefault() { ev.defaultPrevented = true; }, stopPropagation() { stopped = true; }, ...extra };
    for (let el = this; el && !stopped; el = el.parent) for (const fn of el.listeners[type] || []) fn(ev);
    return ev;
  }
  click() {
    this.ownerDocument.clicks.push(this);
    return this.dispatch('click');
  }
  focus() {
    this.ownerDocument.activeElement = this;
  }
  all() {
    return [this, ...this.children.flatMap((c) => c.all())];
  }
  querySelectorAll(sel) {
    const found = this.all().filter((e) => e !== this && e.tagName === 'BUTTON');
    return sel.includes(':not([disabled])') ? found.filter((b) => !b.disabled) : found;
  }
}

function fakeDocument() {
  const doc = { clicks: [], activeElement: null };
  doc.createElement = (tag) => new FakeEl(tag, doc);
  doc.body = new FakeEl('body', doc);
  doc.documentElement = doc.body;
  return doc;
}

const buttonsOf = (panel) => panel._els.actions.children.filter((b) => b.tagName === 'BUTTON');
const labels = (panel) => buttonsOf(panel).map((b) => b.textContent.trim());
const press = (panel, label) => {
  const b = buttonsOf(panel).find((x) => x.textContent.trim() === label);
  assert.ok(b, `단추 [${label}]가 없다. 있는 단추: ${labels(panel).join(', ')}`);
  assert.equal(b.disabled, false, `[${label}]가 꺼져 있다`);
  b.click();
};

function makePanel({ storage = memoryStorage(), env = {}, allowImport = false } = {}) {
  const doc = fakeDocument();
  const saves = new SaveManager(storage);
  const input = new InputManager(null);
  const sfx = [];
  let imported = 0;
  const panel = new SaveBackupPanel(saves, input, {
    document: doc,
    env: { setTimeout: () => 0, ...env },
    playSfx: (id) => sfx.push(id),
    onImported: () => {
      imported += 1;
    },
  });
  return { doc, saves, input, panel, storage, sfx, imported: () => imported, open: () => panel.open({ allowImport }) };
}

// ---------- 저장 모듈 ----------

test('backup round trip: every slot comes back as it was, and empty slots stay empty', () => {
  const src = new SaveManager(memoryStorage());
  const a = makeState();
  const b = makeState(['kaien'], 12);
  b.flags.gameCleared = true;
  src.save(SAVE_SLOTS.AUTO, a, '엘름하트');
  src.save(SAVE_SLOTS.SLOT_2, b, '은월 호수');
  const out = src.exportBackup(new Date(2026, 11, 24, 9, 5));
  assert.equal(out.count, 2);
  assert.equal(out.fileName, 'estellia-save-20261224-0905.json');

  const dstStorage = memoryStorage();
  const dst = new SaveManager(dstStorage);
  dst.save(SAVE_SLOTS.SLOT_3, makeState(['kaien'], 30), '다른 진행');
  dst.importBackup(parseSaveBackup(out.text));

  assert.deepEqual(dst.load(SAVE_SLOTS.AUTO).state, src.load(SAVE_SLOTS.AUTO).state);
  assert.deepEqual(dst.load(SAVE_SLOTS.SLOT_2).state, src.load(SAVE_SLOTS.SLOT_2).state);
  assert.equal(dst.load(SAVE_SLOTS.SLOT_2).cleared, true);
  assert.equal(dst.load(SAVE_SLOTS.SLOT_2).mapTitle, '은월 호수');
  assert.equal(dst.load(SAVE_SLOTS.SLOT_1), null);
  // 백업에서 빈 칸은 여기서도 비운다(기기의 저장 = 백업의 저장)
  assert.equal(dst.load(SAVE_SLOTS.SLOT_3), null);
  // 목록 화면의 요약도 바로 새것을 보여 준다
  assert.equal(dst.getSlotSummary(SAVE_SLOTS.SLOT_2).leaderLevel, 12);
});

test('undo brings back exactly the saves that were there before the import, once', () => {
  const storage = memoryStorage();
  const saves = new SaveManager(storage);
  saves.save(SAVE_SLOTS.SLOT_1, makeState(['kaien'], 40), '내 진행');
  const before = new Map([...storage.store].filter(([k]) => !k.endsWith('undo_import')));
  assert.equal(saves.hasUndo(), false);

  const other = new SaveManager(memoryStorage());
  other.save(SAVE_SLOTS.AUTO, makeState(['kaien'], 2), '처음');
  saves.importBackup(parseSaveBackup(other.exportBackup().text), new Date('2026-12-24T03:00:00Z'));
  assert.equal(saves.load(SAVE_SLOTS.SLOT_1), null);
  assert.equal(saves.getSlotSummary(SAVE_SLOTS.AUTO).leaderLevel, 2);
  assert.equal(saves.getUndoInfo().savedAt, '2026-12-24T03:00:00.000Z');

  assert.equal(saves.undoImport(), true);
  const after = new Map([...storage.store].filter(([k]) => !k.endsWith('undo_import')));
  assert.deepEqual(after, before);
  assert.equal(saves.getSlotSummary(SAVE_SLOTS.SLOT_1).leaderLevel, 40);
  assert.equal(saves.hasUndo(), false);
  assert.equal(saves.undoImport(), false);
});

test('files that are not this game\'s backup are refused with a message, and nothing changes', () => {
  const good = new SaveManager(memoryStorage());
  good.save(SAVE_SLOTS.SLOT_1, makeState(), '엘름하트');
  const data = JSON.parse(good.exportBackup().text);

  const cases = [
    ['', 'empty'],
    ['hello', 'not_json'],
    ['{"slots":{}}', 'wrong_format'],
    [JSON.stringify({ ...data, format: 'other-game' }), 'wrong_format'],
    [JSON.stringify({ ...data, version: 0 }), 'wrong_format'],
    [JSON.stringify({ ...data, version: 2 }), 'newer'],
    [JSON.stringify({ ...data, slots: {} }), 'no_slots'],
    [JSON.stringify({ ...data, slots: { slot_1: { state: { party: [] } } } }), 'broken_slot'],
    [JSON.stringify({ ...data, slots: { slot_1: { state: { party: [{ id: 'kaien' }], world: 5 } } } }), 'broken_slot'],
    ['x'.repeat(8 * 1024 * 1024 + 1), 'too_big'],
  ];
  for (const [text, code] of cases) {
    assert.throws(() => parseSaveBackup(text), (err) => err instanceof SaveBackupError && err.code === code && err.message.length > 0, code);
  }
  // 상태 시험(불러올 때 쓰는 정리 함수)이 던지면 손상으로 본다
  assert.throws(
    () => parseSaveBackup(JSON.stringify(data), { checkState: () => { throw new Error('bad'); } }),
    (err) => err.code === 'broken_slot' && err.message.includes('슬롯 1'),
  );
  // 앞에 BOM이 붙은 파일은 읽는다
  assert.equal(parseSaveBackup(`\uFEFF${JSON.stringify(data)}`).count, 1);
});

test('a backup cannot change object prototypes or smuggle its own summary text', () => {
  const good = new SaveManager(memoryStorage());
  good.save(SAVE_SLOTS.SLOT_1, makeState(), '엘름하트');
  const data = JSON.parse(good.exportBackup().text);
  data.slots.slot_1.leaderName = '<img src=x onerror=alert(1)>';
  data.slots.slot_1.mapTitle = '가'.repeat(200);
  const text = JSON.stringify(data)
    .replace('{"format"', '{"__proto__":{"polluted":true},"format"')
    .replace('"state":{', '"state":{"__proto__":{"pollutedState":true},');
  const parsed = parseSaveBackup(text);
  assert.equal({}.polluted, undefined);
  assert.equal(Object.prototype.polluted, undefined);
  // 칸 안 깊은 곳의 이름도 지워, 나중에 복사해도 원형이 바뀌지 않는다
  const state = parsed.slots.slot_1.state;
  assert.equal(Object.prototype.hasOwnProperty.call(state, '__proto__'), false);
  const copy = Object.assign({}, state);
  assert.equal(copy.pollutedState, undefined);
  assert.equal(Object.getPrototypeOf(copy), Object.prototype);
  // 요약은 저장 상태에서 다시 만든다
  assert.equal(parsed.slots.slot_1.leaderName, makeState().party[0].name);
  assert.equal(parsed.slots.slot_1.mapTitle.length, 40);
  assert.equal(parsed.slots.slot_1.slotId, 'slot_1');
});

test('backup files are read without a JSON reviver, which once crashed Node 26.14 here on Korean text', () => {
  // 백업 파일에는 늘 한글(게임 제목, 지역 이름)이 들어 있다
  const src = fs.readFileSync(new URL('../src/core/save.mjs', import.meta.url), 'utf8');
  const calls = src.match(/JSON\.parse\([^;]*;/g) || [];
  assert.ok(calls.length > 0);
  for (const call of calls) assert.ok(!/,\s*(\(|function|[A-Za-z_$][\w$]*\s*\))/.test(call), call);
  const saves = new SaveManager(memoryStorage());
  saves.save(SAVE_SLOTS.SLOT_1, makeState(), '은월 호수');
  assert.equal(parseSaveBackup(saves.exportBackup().text).slots.slot_1.mapTitle, '은월 호수');
});

test('when storage runs out mid-import, the device keeps its own saves', () => {
  // 두 번째 칸을 쓸 때 한 번만 공간이 모자라다고 한다
  let armed = true;
  const storage = memoryStorage((k) => {
    if (armed && k.endsWith('slot_2')) {
      armed = false;
      return true;
    }
    return false;
  });
  const saves = new SaveManager(storage);
  saves.save(SAVE_SLOTS.SLOT_1, makeState(['kaien'], 33), '내 진행');
  const before = new Map(storage.store);

  const other = new SaveManager(memoryStorage());
  other.save(SAVE_SLOTS.SLOT_1, makeState(), 'a');
  other.save(SAVE_SLOTS.SLOT_2, makeState(), 'b');
  assert.throws(() => saves.importBackup(parseSaveBackup(other.exportBackup().text)), (err) => err.code === 'quota');
  assert.equal(armed, false);
  assert.deepEqual(new Map([...storage.store].filter(([k]) => !k.endsWith('undo_import'))), before);
  assert.equal(saves.getSlotSummary(SAVE_SLOTS.SLOT_1).leaderLevel, 33);
});

test('backup file names carry the local date and time', () => {
  assert.equal(backupFileName(new Date(2027, 0, 3, 18, 42)), 'estellia-save-20270103-1842.json');
});

// ---------- 창 ----------

test('in the game menu the window only exports, and the game stops reading keys while it is open', () => {
  const { panel, input, saves, doc } = makePanel();
  saves.save(SAVE_SLOTS.AUTO, makeState(), '엘름하트');
  assert.equal(panel.open({ allowImport: false }), true);
  assert.equal(input.isSuspended(), true);
  assert.deepEqual(labels(panel), ['파일로 내보내기', '닫기']);
  assert.match(panel._els.body.textContent, /타이틀 화면의 \[저장 백업\]/);
  assert.match(panel._els.body.textContent, /자동 저장/);
  assert.equal(doc.activeElement?.textContent, '파일로 내보내기');

  // 창 안의 키는 게임으로 가지 않는다. Esc는 창을 닫는다
  let windowSaw = 0;
  doc.body.addEventListener('keydown', () => {
    windowSaw += 1;
  });
  const ev = panel._els.actions.children[0].dispatch('keydown', { key: 'Escape', code: 'Escape' });
  assert.equal(windowSaw, 0);
  assert.equal(ev.defaultPrevented, true);
  assert.equal(panel.isOpen(), false);
  assert.equal(panel.root.hidden, true);
  assert.equal(input.isSuspended(), false);
});

test('export is turned off when there is nothing to export', () => {
  const { panel } = makePanel();
  panel.open({ allowImport: true });
  assert.equal(buttonsOf(panel)[0].textContent, '파일로 내보내기');
  assert.equal(buttonsOf(panel)[0].disabled, true);
});

test('export downloads a file on desktop and Android browsers', async () => {
  const urls = [];
  const env = {
    Blob: class { constructor(parts, opts) { this.parts = parts; this.type = opts.type; } },
    URL: { createObjectURL: (blob) => { urls.push(blob); return 'blob:x'; }, revokeObjectURL: () => {} },
    navigator: { userAgent: 'Mozilla/5.0 (Windows NT 10.0)' },
  };
  const { panel, saves, doc } = makePanel({ env });
  saves.save(SAVE_SLOTS.SLOT_1, makeState(), '엘름하트');
  panel.open({ allowImport: false });
  assert.equal(await panel.exportNow(), 'download');
  const a = doc.clicks.find((el) => el.tagName === 'A');
  assert.match(a.download, /^estellia-save-\d{8}-\d{4}\.json$/);
  assert.equal(urls[0].type, 'application/json');
  assert.equal(parseSaveBackup(urls[0].parts[0]).count, 1);
  assert.match(panel._els.status.textContent, /내려받았습니다/);
  assert.equal(a.parent, null, '내려받기용 링크는 바로 치운다');
});

test('iPhone uses the share sheet; cancelling it is not an error', async () => {
  const shared = [];
  let abort = false;
  const env = {
    File: class { constructor(parts, name, opts) { this.parts = parts; this.name = name; this.type = opts.type; } },
    navigator: {
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',
      canShare: () => true,
      share: async (data) => {
        if (abort) throw Object.assign(new Error('cancel'), { name: 'AbortError' });
        shared.push(data);
      },
    },
  };
  assert.equal(pickExportRoute(env), 'share');
  const { panel, saves } = makePanel({ env });
  saves.save(SAVE_SLOTS.SLOT_1, makeState(), '엘름하트');
  panel.open();
  assert.equal(await panel.exportNow(), 'share');
  assert.match(shared[0].files[0].name, /^estellia-save-/);
  abort = true;
  assert.equal(await panel.exportNow(), 'abort');
  assert.equal(panel._els.status.classList.contains('is-bad'), false);
  // 아이패드는 맥처럼 자신을 밝힌다
  assert.equal(pickExportRoute({ navigator: { userAgent: 'Macintosh', platform: 'MacIntel', maxTouchPoints: 5, share() {} } }), 'share');
  assert.equal(pickExportRoute({ navigator: { userAgent: 'Macintosh', platform: 'MacIntel', maxTouchPoints: 0, share() {} } }), 'download');
});

test('the Android app saves and opens files through its own bridge', () => {
  const calls = [];
  const env = { EstelliaAndroid: { saveFile: (n, t) => calls.push(['save', n, t]), openFile: () => calls.push(['open']) } };
  const { panel, saves } = makePanel({ env });
  saves.save(SAVE_SLOTS.SLOT_1, makeState(), '엘름하트');
  panel.open({ allowImport: true });
  press(panel, '파일로 내보내기');
  assert.equal(calls[0][0], 'save');
  assert.match(calls[0][1], /^estellia-save-.*\.json$/);
  assert.equal(parseSaveBackup(calls[0][2]).count, 1);
  panel.onNativeSaveResult('saved');
  assert.match(panel._els.status.textContent, /저장했습니다/);
  panel.onNativeSaveResult('error');
  assert.equal(panel._els.status.classList.contains('is-bad'), true);

  press(panel, '파일에서 불러오기');
  assert.deepEqual(calls[1], ['open']);
  assert.equal(panel.receiveText(null), false);
  assert.match(panel._els.status.textContent, /그만두었습니다/);
});

test('importing at the title: preview, confirm, replace, then one undo', () => {
  const mine = memoryStorage();
  const { panel, saves, imported } = makePanel({ storage: mine });
  saves.save(SAVE_SLOTS.SLOT_1, makeState(['kaien'], 44), '내 진행');

  const other = new SaveManager(memoryStorage());
  const st = makeState(['kaien', 'seria'], 9);
  other.save(SAVE_SLOTS.SLOT_3, st, '<b>잿빛 묘역</b>');
  const text = other.exportBackup().text;

  panel.open({ allowImport: true });
  assert.deepEqual(labels(panel), ['파일로 내보내기', '파일에서 불러오기', '닫기']);
  assert.equal(panel.receiveText(text), true);
  assert.equal(panel._els.title.textContent, '이 백업으로 바꿀까요?');
  assert.match(panel._els.body.textContent, /<b>잿빛 묘역<\/b>/, '파일의 글은 글자 그대로 보인다');
  assert.match(panel._els.body.textContent, /저장 4칸이 모두/);
  assert.equal(saves.getSlotSummary(SAVE_SLOTS.SLOT_1).leaderLevel, 44, '확인 전에는 바꾸지 않는다');

  press(panel, '이 백업으로 바꾸기');
  assert.equal(saves.getSlotSummary(SAVE_SLOTS.SLOT_1), null);
  assert.equal(saves.getSlotSummary(SAVE_SLOTS.SLOT_3).leaderLevel, 9);
  assert.equal(imported(), 1);
  assert.match(panel._els.status.textContent, /불러왔습니다/);
  assert.deepEqual(labels(panel), ['파일로 내보내기', '파일에서 불러오기', '되돌리기', '닫기']);

  press(panel, '되돌리기');
  assert.equal(panel._els.title.textContent, '불러오기 전으로 되돌릴까요?');
  press(panel, '되돌리기');
  assert.equal(saves.getSlotSummary(SAVE_SLOTS.SLOT_1).leaderLevel, 44);
  assert.equal(saves.getSlotSummary(SAVE_SLOTS.SLOT_3), null);
  assert.equal(imported(), 2);
  assert.deepEqual(labels(panel), ['파일로 내보내기', '파일에서 불러오기', '닫기']);
});

test('a bad file shows why and leaves the device saves alone; going back from the preview changes nothing', () => {
  const { panel, saves, sfx } = makePanel();
  saves.save(SAVE_SLOTS.SLOT_1, makeState(['kaien'], 44), '내 진행');
  panel.open({ allowImport: true });
  assert.equal(panel.receiveText('{"format":"estellia-save-backup","version":9,"slots":{}}'), false);
  assert.match(panel._els.status.textContent, /새로운 판/);
  assert.equal(panel._els.status.classList.contains('is-bad'), true);
  assert.equal(sfx.at(-1), 'cancel');

  const other = new SaveManager(memoryStorage());
  other.save(SAVE_SLOTS.AUTO, makeState(), 'x');
  panel.receiveText(other.exportBackup().text);
  press(panel, '그만두기');
  assert.equal(panel.isOpen(), true, '확인 단계의 [그만두기]는 처음 화면으로 돌아간다');
  assert.equal(panel._els.title.textContent, '저장 백업');
  assert.equal(saves.getSlotSummary(SAVE_SLOTS.SLOT_1).leaderLevel, 44);
  assert.equal(saves.getSlotSummary(SAVE_SLOTS.AUTO), null);
});

test('import is not offered or accepted in the game menu', () => {
  const { panel, saves } = makePanel();
  saves.save(SAVE_SLOTS.SLOT_1, makeState(), 'x');
  panel.open({ allowImport: false });
  const other = new SaveManager(memoryStorage());
  other.save(SAVE_SLOTS.AUTO, makeState(), 'y');
  assert.equal(panel.receiveText(other.exportBackup().text), false);
  assert.equal(panel.pickFile(), false);
  assert.equal(saves.getSlotSummary(SAVE_SLOTS.AUTO), null);
});

test('the window puts file text in as plain text only', () => {
  const src = fs.readFileSync(new URL('../src/ui/backupPanel.mjs', import.meta.url), 'utf8');
  assert.equal(/innerHTML|outerHTML|insertAdjacentHTML/.test(src), false);
});

// ---------- 입력과 메뉴 ----------

test('a suspended input ignores keys and pad taps without blocking the page', () => {
  const input = new InputManager(null);
  input.heldKeys.add('ArrowLeft');
  input.setSuspended(true);
  assert.equal(input.heldKeys.size, 0);
  let prevented = false;
  input._onKeyDown({ code: 'Space', key: ' ', preventDefault: () => { prevented = true; } });
  input.tapKey('KeyZ');
  assert.equal(prevented, false, '창 안의 단추가 Space를 받아야 한다');
  assert.equal(input.isConfirmPressed(), false);
  input.setSuspended(false);
  input._onKeyDown({ code: 'KeyZ', key: 'z', preventDefault() {} });
  assert.equal(input.isConfirmPressed(), true);
});

test('the title has a fourth entry for save backup, reachable by keys and by click', () => {
  const menu = new MenuUI(null);
  const input = new InputManager(null);
  const saves = new SaveManager(memoryStorage());
  let opened = 0;
  const cb = { onBackup: () => { opened += 1; } };
  for (let i = 0; i < 3; i += 1) {
    input.tapKey('ArrowDown');
    menu.updateTitle(0.016, input, {}, saves, cb);
    input.endFrame();
  }
  assert.equal(menu.titleIndex, 3);
  input.tapKey('KeyZ');
  menu.updateTitle(0.016, input, {}, saves, cb);
  input.endFrame();
  assert.equal(opened, 1);
  // 맨 아래에서 한 번 더 내려가면 맨 위로 돈다
  input.tapKey('ArrowDown');
  menu.updateTitle(0.016, input, {}, saves, cb);
  input.endFrame();
  assert.equal(menu.titleIndex, 0);

  const btn = menu.buttons.buttons.find((b) => b.id === 'title_backup');
  assert.ok(btn);
  input.simulateClick(btn.x + 5, btn.y + 5);
  menu.updateTitle(0.016, input, {}, saves, cb);
  input.endFrame();
  assert.equal(opened, 2);
  // 네 단추가 아래 안내 글(y 676)에 닿지 않는다
  assert.ok(btn.y + btn.h < 664);
});

test('the save tab opens backup from the bottom row with right then confirm', () => {
  const menu = new MenuUI(null);
  const input = new InputManager(null);
  const saves = new SaveManager(memoryStorage());
  const state = makeState();
  let opened = 0;
  let titled = 0;
  const cb = { onBackup: () => { opened += 1; }, onTitle: () => { titled += 1; } };
  menu._updateSaveTab(input, 'up', state, saves, cb); // 맨 아래 줄로
  assert.equal(menu.saveIndex, 4);
  menu._updateSaveTab(input, 'right', state, saves, cb);
  input.tapKey('KeyZ');
  menu._updateSaveTab(input, null, state, saves, cb);
  input.endFrame();
  assert.equal(opened, 1);
  assert.equal(titled, 0);
});

test('the game opens the window with import only on the title', () => {
  installMockSurfaces();
  try {
    const doc = fakeDocument();
    const app = new GameApp(createMockCanvas(DISPLAY_WIDTH, DISPLAY_HEIGHT), { storage: memoryStorage(), seed: 3, document: doc });
    assert.equal(app.gameState.scene, SCENES.TITLE);
    assert.equal(app.openBackup(true), true);
    assert.ok(labels(app.backupPanel).includes('파일에서 불러오기'));
    app.backupPanel.close();
    app.startNewGame({ skipIntro: true });
    app.dialogueUI.close?.();
    app.gameState.scene = SCENES.MENU;
    assert.equal(app.openBackup(true), true);
    assert.equal(labels(app.backupPanel).includes('파일에서 불러오기'), false);
    // 창이 떠 있으면 게임은 키를 받지 않는다
    assert.equal(app.input.isSuspended(), true);
    app.backupPanel.back();
    assert.equal(app.input.isSuspended(), false);

    // 문서가 없으면 창 대신 알림을 띄운다
    const bare = new GameApp(createMockCanvas(DISPLAY_WIDTH, DISPLAY_HEIGHT), { storage: memoryStorage(), seed: 3 });
    assert.equal(bare.openBackup(true), false);
    assert.match(bare.noticeText, /저장 백업/);
  } finally {
    uninstallMockSurfaces();
  }
});

test('the Android back button closes the backup window before anything else', () => {
  const java = fs.readFileSync(new URL('../android/app/src/main/java/io/github/momokjy/estellia/MainActivity.java', import.meta.url), 'utf8');
  const back = java.slice(java.indexOf('BACK_JS'), java.indexOf('REQ_SAVE_BACKUP'));
  assert.ok(back.indexOf('backupPanel') > 0 && back.indexOf('backupPanel') < back.indexOf("tapKey('Escape')"));
  assert.match(java, /addJavascriptInterface\(new BackupBridge\(\), "EstelliaAndroid"\)/);
});
