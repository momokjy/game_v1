// 타이틀 배치: 제목 상자가 배경의 빨간 수정과 성당 첨탑을 가리지 않고,
// 16:9 전화기의 [화면 설정] 단추와도 겹치지 않으며, 전화기 설치 띠가 마지막 단추를 덮지 않는다
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { InputManager } from '../src/core/input.mjs';
import { SaveManager } from '../src/core/save.mjs';
import { MenuUI, TITLE_LOGO_BOX } from '../src/ui/menuUI.mjs';

const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

// art_extra/title/title.png(1280×720)에서 잰 자리
const CRYSTAL = { x: 860, y: 56, w: 100, h: 150 };
const SPIRES = { x: 756, y: 226, w: 90, h: 60 };
// 16:9 전화기(640×360)에서 [화면 설정] 단추가 게임 화면 위에 앉는 자리(게임 좌표)
const SETTINGS_PILL = { x: 0, y: 116, w: 144, h: 90 };

test('the title plaque leaves the crystal, the spires and the phone settings pill uncovered', () => {
  assert.equal(overlaps(TITLE_LOGO_BOX, CRYSTAL), false);
  assert.equal(overlaps(TITLE_LOGO_BOX, SPIRES), false);
  assert.equal(overlaps(TITLE_LOGO_BOX, SETTINGS_PILL), false);
  // 맨 위 리본(높이 28)이 화면 밖으로 나가지 않는다
  assert.ok(TITLE_LOGO_BOX.y - 14 >= 0);
});

test('the four title buttons end above the bottom install banner on phones', () => {
  const menu = new MenuUI(null);
  const input = new InputManager(null);
  const store = new Map();
  const saves = new SaveManager({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) });
  menu.updateTitle(0.016, input, {}, saves, {});
  const rows = menu.buttons.buttons.filter((b) => /^title_/.test(b.id) && b.id !== 'title_modal_back');
  assert.ok(rows.length >= 4);
  for (const b of rows) {
    assert.equal(overlaps(b, TITLE_LOGO_BOX), false, b.id);
  }
  // 844×390 전화기에서 띠의 윗변은 게임 좌표 약 615, 640×360에서는 약 608이다
  const bottom = Math.max(...rows.map((b) => b.y + b.h));
  assert.ok(bottom <= 604, `last title row ends at ${bottom}`);
});

test('on touch screens the install banner is pinned to the bottom, not over the title plaque', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const block = html.match(/@media \(pointer: coarse\), \(max-width: 920px\), \(max-height: 560px\) \{\s*\.pwa-install-banner \{([^}]*)\}/);
  assert.ok(block, 'phone banner rule');
  assert.match(block[1], /bottom:/);
  assert.doesNotMatch(block[1], /\btop:/);
});
