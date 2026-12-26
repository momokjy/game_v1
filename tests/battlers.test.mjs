// 전투 영웅의 칠한 전신 그림(art_extra/battlers/)을 지키는 시험.
// 그림이 없으면 지금의 도트 영웅을 그대로 쓰고, 있으면 전투에서만 그 한 장으로 서기·걷기·공격·피격·쓰러짐을 보여 준다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { BattleEngine } from '../src/combat/battleEngine.mjs';
import { createHeroInstance, createInitialGameState } from '../src/core/contracts.mjs';
import { createRNG } from '../src/core/rng.mjs';
import { ALL_HERO_DEFS } from '../src/data/roster.mjs';
import { Renderer } from '../src/gfx/renderer.mjs';
import { fitMonsterArt } from '../src/gfx/spriteVariants.mjs';
import { setSurfaceFactory } from '../src/gfx/surface.mjs';
import { BATTLER_IDS, collectArt } from '../tools/pack_extra_art.mjs';
import { createMockCanvas, installMockSurfaces, uninstallMockSurfaces } from './helpers/mockCanvas.mjs';

const png = (w, h, type = 6) => {
  const b = Buffer.alloc(40);
  b.writeUInt32BE(0x89504e47, 0);
  b.writeUInt32BE(w, 16);
  b.writeUInt32BE(h, 20);
  b[25] = type;
  return b;
};

/** 다 불러온 그림처럼 보이는 가짜 그림과 칠한 영웅 그림을 깔고 fn 을 돌린다. */
function withBattlers(battlers, fn) {
  installMockSurfaces();
  const before = { art: globalThis.__GAME_ART__, Image: globalThis.Image };
  try {
    globalThis.Image = class { constructor() { this.complete = true; this.naturalWidth = 384; this.naturalHeight = 512; } };
    globalThis.__GAME_ART__ = { battlers };
    return fn(new Renderer(createMockCanvas(1280, 720), {}));
  } finally {
    globalThis.__GAME_ART__ = before.art;
    globalThis.Image = before.Image;
    uninstallMockSurfaces();
  }
}

test('전투 영웅 그림은 영웅 번호로 받고, 겉모습 번호(npc_guard 등)나 없는 이름은 건너뛴다', () => {
  assert.deepEqual([...BATTLER_IDS], ['kaien', 'seria', 'raven', 'aira', 'marco', 'ellen', 'bron', 'garret', 'mongle']);
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'battlers-'));
  const put = (file, data) => {
    fs.mkdirSync(path.join(root, 'art_extra', path.dirname(file)), { recursive: true });
    fs.writeFileSync(path.join(root, 'art_extra', file), data);
  };
  try {
    put('battlers/kaien.png', png(512, 512));
    put('battlers/kaien_attack.png', png(512, 512));
    put('battlers/marco.png', png(512, 512, 2)); // 투명이 아니다
    put('battlers/npc_guard.png', png(512, 512)); // 마르코의 겉모습 번호는 마을 경비병도 쓴다
    put('battlers/valen.png', png(512, 512));
    put('battlers/kaien_walk.png', png(512, 512));
    const { art, notes } = collectArt(root);
    assert.deepEqual(Object.keys(art.battlers).sort(), ['kaien', 'kaien_attack', 'marco']);
    const said = (file, word) => notes.some((n) => n.includes(file) && n.includes(word));
    for (const file of ['npc_guard.png', 'valen.png', 'kaien_walk.png']) assert.ok(said(file, '없는 이름'), file);
    assert.ok(said('marco.png', '투명'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('칠한 영웅 그림은 오른쪽을 보고, 키와 발 높이는 지금의 도트 영웅과 같다', () => {
  withBattlers({ kaien: 'new-kaien', kaien_attack: 'new-kaien-attack', marco: 'new-marco' }, (renderer) => {
    assert.equal(renderer._getBattlerArt('seria', 'seria', 'idle'), null, '그림이 없는 영웅은 도트 그대로');
    assert.equal(renderer._getBattlerArt(null, 'kaien', 'idle'), null);

    const pixel = renderer._resolveSpriteBattleDrawable('kaien', 'idle');
    const stand = renderer._getBattlerArt('kaien', 'kaien', 'idle');
    assert.ok(stand?.painted);
    assert.equal(stand.sheet.battleFacing, 'right');
    assert.equal(stand.height, pixel.height, '전투에서 키가 바뀌지 않는다');
    assert.notEqual(stand.drawSrc, pixel.drawSrc);
    assert.equal(renderer._getBattlerArt('kaien', 'kaien', 'idle'), stand, '한 번만 맞춘다');

    const attack = renderer._getBattlerArt('kaien', 'kaien', 'attack');
    assert.equal(attack.posed, true, '공격 자세 그림이 있으면 쓴다');
    assert.notEqual(attack.drawSrc, stand.drawSrc);
    for (const pose of ['walk', 'down', 'hit', 'cast']) {
      const look = renderer._getBattlerArt('kaien', 'kaien', pose);
      assert.equal(look.drawSrc, stand.drawSrc, `${pose} 는 선 그림을 움직여 보여 준다`);
      assert.equal(look.posed, false);
    }

    // 마르코의 그림은 같은 겉모습(npc_guard)을 쓰는 마을 경비병과 적에게 번지지 않는다
    const guard = renderer._resolveSpriteBattleDrawable('npc_guard', 'idle');
    assert.equal(guard.painted, undefined);
    assert.ok(renderer._getBattlerArt('marco', 'npc_guard', 'idle')?.painted);
  });
});

test('영웅 그림은 머리 위로 든 창끝을 빼고 몸의 키로 맞춘다', () => {
  const masked = (w, h, filled) => ({ naturalWidth: w, naturalHeight: h, complete: true, filled });
  // 20×40 그림: 위 8줄은 폭 1의 창끝, 아래 32줄은 폭 12의 몸
  const marco = masked(20, 40, (x, y) => (y < 8 ? x === 15 : x >= 4 && x < 16));
  // 32×48 도트: 키 42, 발밑 여백 2
  const pixel = masked(32, 48, (x, y) => y >= 4 && y < 46 && x >= 8 && x < 24);
  setSurfaceFactory((w, h) => {
    let src = null;
    const ctx = {
      drawImage(img) { if (img?.filled) src = img; },
      getImageData() {
        const data = new Uint8ClampedArray(w * h * 4);
        for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (src?.filled(x, y)) data[(y * w + x) * 4 + 3] = 255;
        return { data };
      },
      translate() {},
      scale() {},
    };
    return { width: w, height: h, getContext: () => ctx };
  });
  try {
    const look = { drawSrc: pixel, height: 48 };
    const whole = fitMonsterArt(marco, marco, look, 1, false);
    assert.equal(whole.height, 42 + 2, '창끝까지를 키로 재면 몸이 작아진다');
    const body = fitMonsterArt(marco, marco, look, 1, false, true);
    const scale = (body.height - 2) / 40;
    assert.equal(Math.round(32 * scale), 42, '몸의 키가 도트 영웅과 같다');
    assert.ok(body.height > whole.height, '창끝은 머리 위로 솟는다');
  } finally {
    setSurfaceFactory(null);
  }
});

test('전투 화면: 칠한 영웅이 서기·걷기·위를 보기·공격·피격·쓰러짐 모두 문제없이 그려진다', () => {
  withBattlers({ kaien: 'new-kaien', seria: 'new-seria', raven: 'new-raven', aira: 'new-aira' }, (renderer) => {
    const state = createInitialGameState(['kaien', 'seria', 'raven', 'aira'].map((id) => createHeroInstance(ALL_HERO_DEFS[id], 7)));
    const engine = new BattleEngine(state, 'grp_road_slimes', { rng: createRNG(7), instant: true });
    engine.skipIntro();
    const hero = (id) => engine.units.find((u) => u.id === id);
    const drawn = [];
    const ctx = renderer.virtualCtx || renderer.displayCtx;
    const base = ctx.drawImage.bind(ctx);
    ctx.drawImage = (img, ...rest) => {
      drawn.push(img);
      base(img, ...rest);
    };
    const paintedSrc = () => new Set(['kaien', 'seria', 'raven', 'aira'].map((id) => renderer._getBattlerArt(id, hero(id).spriteId, 'idle').drawSrc));

    renderer.renderBattle(engine, null, 1);
    const want = paintedSrc();
    assert.ok(drawn.filter((img) => want.has(img)).length >= 4, '네 영웅 모두 칠한 그림으로 그린다');

    hero('kaien').animPose = 'walk';
    hero('kaien').walkFrame = 2;
    hero('seria').facing = 'up';
    hero('raven').animPose = 'attack';
    hero('aira').hp = 0;
    hero('aira').displayHp = 0;
    hero('aira').animPose = 'down';
    drawn.length = 0;
    assert.doesNotThrow(() => renderer.renderBattle(engine, null, 2));
    assert.ok(drawn.filter((img) => want.has(img)).length >= 4, '걷거나 위를 보거나 쓰러져도 칠한 그림을 쓴다');
  });
});
