// 전투 지형 그림(art_extra/terrain/)을 지키는 시험
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  TERRAIN_ART_IDS, TERRAIN_SETS, TERRAIN_PIECES, HAZARD_ART_IDS, OBSTACLE_ART_IDS,
  PIECE_FIT, OBSTACLE_FIT, getTerrainSet, fitPieceSize, createTerrainArt,
} from '../src/gfx/terrainArt.mjs';
import { drawTerrainBase, drawTerrainFront } from '../src/gfx/battlefieldFx.mjs';
import { collectArt } from '../tools/pack_extra_art.mjs';
import { createMockCanvas, installMockSurfaces, uninstallMockSurfaces } from './helpers/mockCanvas.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** drawImage 에 넘어온 그림을 모아 두는 가짜 화면 */
function recordingCtx() {
  const ctx = createMockCanvas(640, 360).getContext('2d');
  const base = ctx.drawImage.bind(ctx);
  ctx.images = [];
  ctx.drawImage = (img, ...rest) => {
    ctx.images.push(img);
    base(img, ...rest);
  };
  return ctx;
}

/** 다 불러온 그림처럼 보이는 가짜 그림 */
const fakeImage = (id, w = 240, h = 160) => ({ id, width: w, height: h, naturalWidth: w, naturalHeight: h, complete: true });

test('지형 조각 24개가 모두 art_extra/terrain 에 있고 묶음에 들어간다', () => {
  assert.equal(TERRAIN_ART_IDS.length, TERRAIN_SETS.length * TERRAIN_PIECES.length + HAZARD_ART_IDS.length + OBSTACLE_ART_IDS.length);
  assert.equal(new Set(TERRAIN_ART_IDS).size, 24);
  for (const id of TERRAIN_ART_IDS) {
    assert.ok(fs.existsSync(path.join(ROOT, 'art_extra', 'terrain', `${id}.png`)), `${id}.png 가 없습니다`);
  }
  const { art, notes } = collectArt(ROOT);
  assert.deepEqual(Object.keys(art.terrain || {}).sort(), [...TERRAIN_ART_IDS].sort());
  assert.deepEqual(notes.filter((n) => n.includes('terrain/')), [], '지형 그림에 경고가 없어야 합니다');
  // 다른 칸의 그림은 그대로 묶인다
  for (const slot of ['portraits', 'cutins', 'battles', 'monsters', 'title']) assert.ok(Object.keys(art[slot] || {}).length > 0, slot);
});

test('전투 장소마다 맞는 지형 묶음을 고른다', () => {
  assert.equal(getTerrainSet('field', 'road'), 'road');
  assert.equal(getTerrainSet('woods', 'woods'), 'woods');
  assert.equal(getTerrainSet('swamp', 'woods'), 'woods');
  assert.equal(getTerrainSet('ruins', 'ruins'), 'ruins');
  assert.equal(getTerrainSet('mine', 'ruins'), 'ruins');
  assert.equal(getTerrainSet('crypt', 'ruins'), 'ruins');
  assert.equal(getTerrainSet('sanctum', 'sanctum'), 'sanctum');
  // 호수 바닥은 어두운 돌, 탑 바닥은 밝은 대리석이라 풀밭·성소 조각 대신 유적 조각이 어울린다
  assert.equal(getTerrainSet('lake', 'road'), 'ruins');
  assert.equal(getTerrainSet('tower', 'sanctum'), 'ruins');
  // 모르는 장소는 테마를 따르고, 테마도 모르면 가도
  assert.equal(getTerrainSet(undefined, 'woods'), 'woods');
  assert.equal(getTerrainSet('nowhere', 'nothing'), 'road');
});

test('납작한 조각은 정해진 만큼만 세로로 늘리고, 너무 높으면 줄인다', () => {
  // 고지대: 폭 52, 비율 1.3 까지 늘리되 1.35배를 넘지 않는다
  const flat = fitPieceSize(PIECE_FIT.high, 240, 240 / 1.66);
  assert.equal(flat.w, 52);
  assert.ok(Math.abs(flat.h - 52 / 1.3) <= 0.5, `h=${flat.h}`);
  const veryFlat = fitPieceSize(PIECE_FIT.high, 240, 80);
  assert.ok(Math.abs(veryFlat.h - (52 / 3) * 1.35) <= 0.5, `h=${veryFlat.h}`);
  // 이미 비율 안이면 그대로
  const tall = fitPieceSize(PIECE_FIT.high, 200, 200);
  assert.deepEqual(tall, { w: 52, h: 52 });
  // 엄폐물은 높이 26 을 넘지 않게 함께 줄인다
  const log = fitPieceSize(PIECE_FIT.cover, 240, 150);
  assert.equal(log.h, 26);
  assert.ok(log.w < 50);
  // 높이로 맞추는 장애물
  const pillar = fitPieceSize(OBSTACLE_FIT.pillar_base, 195, 240);
  assert.equal(pillar.h, 46);
  assert.equal(fitPieceSize(PIECE_FIT.high, 0, 10), null);
  assert.equal(fitPieceSize(null, 10, 10), null);
});

test('그림이 있으면 지형 칸에 그림을 얹고, 없으면 지금처럼 코드로 그린다', () => {
  installMockSurfaces();
  try {
    const asked = [];
    const art = createTerrainArt((id) => { asked.push(id); return fakeImage(id); }, 'woods', 'woods', 2);
    assert.equal(art.set, 'woods');
    for (const type of ['high', 'cover', 'water', 'thicket', 'ember', 'thorn']) {
      const cell = { col: 4, row: 2, type };
      const base = recordingCtx();
      drawTerrainBase(base, cell, 'woods', 1.5, art);
      // 엄폐물은 인물 앞에 그리므로 밑면에는 그늘만 둔다
      if (type === 'cover') assert.equal(base.images.length, 0, 'cover: 밑면은 그늘만');
      else assert.ok(base.images.length >= 1, `${type}: 밑면에 그림이 그려져야 합니다`);
      const front = recordingCtx();
      drawTerrainFront(front, cell, 'woods', 1.5, art);
      if (type === 'cover' || type === 'thicket' || type === 'thorn') assert.ok(front.images.length >= 1, `${type}: 앞면도 그림으로 가린다`);
      if (type === 'high' || type === 'water') assert.equal(front.images.length, 0, `${type}: 앞면은 그리지 않는다`);
    }
    assert.ok(asked.includes('woods_high') && asked.includes('woods_grass') && asked.includes('ember') && asked.includes('thorn'));
    // 성흔 문양은 그림이 없으므로 코드로만 그린다
    assert.equal(art.piece('sigil'), null);

    // 그림이 없거나 아직 불러오지 못했으면 코드로 그린다 (drawImage 를 쓰지 않는다)
    const none = createTerrainArt(() => null, 'woods', 'woods', 2);
    const loading = createTerrainArt((id) => ({ ...fakeImage(id), complete: false }), 'woods', 'woods', 2);
    for (const a of [null, none, loading]) {
      for (const type of ['high', 'cover', 'water', 'thicket', 'ember', 'thorn']) {
        const ctx = recordingCtx();
        drawTerrainBase(ctx, { col: 3, row: 3, type }, 'woods', 0.5, a);
        drawTerrainFront(ctx, { col: 3, row: 3, type }, 'woods', 0.5, a);
        assert.equal(ctx.images.length, 0, `${type}: 코드 그림`);
        assert.ok(ctx.drawCalls > 0, `${type}: 무언가는 그려야 합니다`);
      }
    }
  } finally {
    uninstallMockSurfaces();
  }
});

test('장애물 그림은 아는 이름에만 쓰고, 줄인 그림은 다시 만들지 않는다', () => {
  installMockSurfaces();
  try {
    const imgs = new Map();
    const load = (id) => {
      if (!imgs.has(id)) imgs.set(id, fakeImage(id, 240, 200));
      return imgs.get(id);
    };
    const art = createTerrainArt(load, 'field', 'road', 2);
    for (const id of OBSTACLE_ART_IDS) {
      const pic = art.obstacle(id);
      assert.ok(pic && pic.src && pic.w > 0 && pic.h > 0, id);
      // 화면 배율 2 에 맞춘 크기로 미리 줄여 둔다
      assert.equal(pic.src.width, Math.round(pic.w * 2), id);
      assert.equal(art.obstacle(id), pic, `${id}: 캐시`);
    }
    assert.equal(art.obstacle('house_wall'), null);
    assert.equal(art.obstacle('stairs_up'), null);
    // 줄인 조각은 정해 둔 폭을 따른다
    assert.equal(art.obstacle('rock').w, OBSTACLE_FIT.rock.w);
    assert.equal(art.obstacle('barrel').h, OBSTACLE_FIT.barrel.h);
  } finally {
    uninstallMockSurfaces();
  }
});
