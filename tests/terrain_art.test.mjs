// 전투 지형 그림(art_extra/terrain/)을 지키는 시험
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  TERRAIN_ART_IDS, TERRAIN_SETS, TERRAIN_PIECES, HAZARD_ART_IDS, OBSTACLE_ART_IDS, PLACE_SETS, PLACE_ART_IDS,
  PIECE_FIT, OBSTACLE_FIT, PLACE_OBSTACLE_FIT, getTerrainSet, getBaseSet, pickVariant, fitPieceSize, createTerrainArt,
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
/** 게임의 그림 불러오기처럼 같은 이름에는 같은 그림을 돌려준다 */
const keptLoader = () => {
  const kept = new Map();
  return (id) => {
    if (!kept.has(id)) kept.set(id, fakeImage(id));
    return kept.get(id);
  };
};

test('지형 조각 44개가 모두 art_extra/terrain 에 있고 묶음에 들어간다', () => {
  assert.equal(TERRAIN_ART_IDS.length, TERRAIN_SETS.length * TERRAIN_PIECES.length + HAZARD_ART_IDS.length + OBSTACLE_ART_IDS.length + PLACE_ART_IDS.length);
  // 첫 주문서 24조각 + 두 번째 주문서(호수·폐광·늪·탑) 20조각
  assert.equal(PLACE_ART_IDS.length, 20);
  assert.equal(new Set(TERRAIN_ART_IDS).size, 44);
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
  assert.equal(getTerrainSet('ruins', 'ruins'), 'ruins');
  assert.equal(getTerrainSet('crypt', 'ruins'), 'ruins');
  assert.equal(getTerrainSet('sanctum', 'sanctum'), 'sanctum');
  // 호수·폐광·늪·탑은 그 장소의 조각을 쓰고, 없는 조각은 예전에 빌려 쓰던 묶음에서 가져온다
  assert.equal(getTerrainSet('lake', 'road'), 'lake');
  assert.equal(getTerrainSet('mine', 'ruins'), 'mine');
  assert.equal(getTerrainSet('swamp', 'woods'), 'swamp');
  assert.equal(getTerrainSet('tower', 'sanctum'), 'tower');
  assert.deepEqual(['lake', 'mine', 'swamp', 'tower'].map(getBaseSet), ['ruins', 'ruins', 'woods', 'ruins']);
  assert.equal(getBaseSet('woods'), 'woods');
  assert.equal(getBaseSet('nowhere'), 'road');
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

test('장소 묶음은 제 조각을 쓰고, 없는 조각은 빌려 쓰는 묶음의 것을 쓴다', () => {
  installMockSurfaces();
  try {
    const asked = [];
    const load = (id) => { asked.push(id); return fakeImage(id); };
    const idOf = (art, type, col = 0, row = 0) => {
      asked.length = 0;
      const pic = art.piece(type, col, row);
      return pic ? asked[asked.length - 1] : null;
    };
    const mine = createTerrainArt(load, 'mine', 'ruins', 2);
    assert.equal(mine.set, 'mine');
    assert.equal(mine.base, 'ruins');
    assert.equal(idOf(mine, 'high'), 'mine_high');
    assert.equal(idOf(mine, 'cover'), 'mine_cover');
    // 폐광에는 물·수풀 조각을 따로 받지 않았다
    assert.equal(idOf(mine, 'water'), 'ruins_water');
    assert.equal(idOf(mine, 'thicket'), 'ruins_grass');
    assert.equal(idOf(mine, 'ember'), 'ember');
    const tower = createTerrainArt(load, 'tower', 'sanctum', 2);
    assert.equal(idOf(tower, 'ember'), 'tower_ember');
    assert.equal(idOf(tower, 'thorn'), 'tower_thorn');
    assert.equal(idOf(tower, 'water'), 'tower_water');
    const swamp = createTerrainArt(load, 'swamp', 'woods', 2);
    assert.equal(idOf(swamp, 'thorn'), 'thorn');
    assert.equal(idOf(swamp, 'cover'), 'woods_cover');

    // 장소 그림이 아직 없으면 빌려 쓰는 묶음의 그림으로 돌아간다
    const onlyBase = createTerrainArt((id) => (PLACE_ART_IDS.includes(id) ? null : fakeImage(id)), 'lake', 'road', 2);
    assert.ok(onlyBase.piece('water', 0, 0) && onlyBase.piece('water', 1, 0));
    assert.equal(onlyBase.obstacle('rock')?.w, OBSTACLE_FIT.rock.w);
    // 두 번째 모양만 없으면 첫 모양을 쓴다
    const keep = keptLoader();
    const noSecond = createTerrainArt((id) => (id === 'lake_water2' ? null : keep(id)), 'lake', 'road', 2);
    assert.equal(noSecond.piece('water', 1, 0), noSecond.piece('water', 0, 0));
  } finally {
    uninstallMockSurfaces();
  }
});

test('모양이 둘인 조각은 이웃한 칸끼리 다르게, 같은 칸에는 늘 같게 놓는다', () => {
  installMockSurfaces();
  try {
    assert.equal(pickVariant(1, 3, 4), 0);
    assert.equal(pickVariant(0, 3, 4), 0);
    for (let col = 0; col < 10; col += 1) {
      for (let row = 0; row < 6; row += 1) {
        const v = pickVariant(2, col, row);
        assert.notEqual(v, pickVariant(2, col + 1, row));
        assert.notEqual(v, pickVariant(2, col, row + 1));
        assert.equal(v, pickVariant(2, col, row));
      }
    }
    const art = createTerrainArt(keptLoader(), 'lake', 'road', 2);
    const a = art.piece('water', 2, 3);
    const b = art.piece('water', 3, 3);
    assert.ok(a && b && a !== b, '이웃한 물칸은 모양이 다르다');
    assert.equal(art.piece('water', 2, 3), a, '같은 칸은 같은 그림 (줄인 그림은 다시 만들지 않는다)');
    // 그리기도 칸 자리를 넘겨 번갈아 놓는다
    for (const [col, want] of [[2, a], [3, b]]) {
      const ctx = recordingCtx();
      drawTerrainBase(ctx, { col, row: 3, type: 'water' }, 'ruins', 0, art);
      assert.equal(ctx.images[0], want.src);
    }
    // 탑은 고지대·엄폐물이 두 모양, 물은 한 모양
    const tower = createTerrainArt(keptLoader(), 'tower', 'sanctum', 2);
    assert.notEqual(tower.piece('high', 0, 0), tower.piece('high', 1, 0));
    assert.notEqual(tower.piece('cover', 0, 0), tower.piece('cover', 0, 1));
    assert.equal(tower.piece('water', 0, 0), tower.piece('water', 1, 0));
  } finally {
    uninstallMockSurfaces();
  }
});

test('물막은 바닥이 비치게 얹고, 탑의 불은 보랏빛으로 더한다', () => {
  installMockSurfaces();
  try {
    const art = createTerrainArt((id) => fakeImage(id), 'lake', 'road', 2);
    const water = art.piece('water', 0, 0);
    assert.ok(water.alpha > 0.6 && water.alpha < 1, `alpha=${water.alpha}`);
    const ctx = recordingCtx();
    const seen = [];
    const draw = ctx.drawImage;
    ctx.drawImage = (...args) => { seen.push(ctx.globalAlpha); draw(...args); };
    ctx.globalAlpha = 1;
    drawTerrainBase(ctx, { col: 0, row: 0, type: 'water' }, 'ruins', 0, art);
    assert.ok(Math.abs(seen[0] - water.alpha) < 1e-9, `그릴 때 alpha=${seen[0]}`);
    // 늪물은 진흙 테두리가 있어 그대로 얹는다
    assert.equal(createTerrainArt((id) => fakeImage(id), 'swamp', 'woods', 2).piece('water', 0, 0).alpha, 1);

    const fills = (backdrop, theme) => {
      const a = createTerrainArt((id) => fakeImage(id), backdrop, theme, 2);
      const c = recordingCtx();
      const styles = [];
      const fr = c.fillRect.bind(c);
      c.fillRect = (...args) => { styles.push(String(c.fillStyle)); fr(...args); };
      const cell = { col: 2, row: 2, type: 'ember' };
      drawTerrainBase(c, cell, theme, 0.7, a);
      drawTerrainFront(c, cell, theme, 0.7, a);
      return styles;
    };
    const tower = fills('tower', 'sanctum');
    const road = fills('field', 'road');
    assert.ok(tower.some((st) => st.includes('196, 134, 255')), '탑: 보랏빛 불');
    assert.ok(!tower.some((st) => st.includes('255, 112, 32')), '탑: 주황 불은 없다');
    assert.ok(road.some((st) => st.includes('255, 112, 32')), '들판: 주황 불은 그대로');
  } finally {
    uninstallMockSurfaces();
  }
});

test('폐광의 바위와 나무상자는 수정 바위와 부서진 광차로 바뀐다', () => {
  installMockSurfaces();
  try {
    const asked = [];
    const art = createTerrainArt((id) => { asked.push(id); return fakeImage(id, 240, 210); }, 'mine', 'ruins', 2);
    asked.length = 0;
    const rock = art.obstacle('rock');
    assert.deepEqual(asked, ['mine_rock']);
    assert.equal(rock.w, OBSTACLE_FIT.rock.w);
    asked.length = 0;
    const cart = art.obstacle('crate');
    assert.deepEqual(asked, ['mine_cart']);
    assert.equal(cart.w, PLACE_OBSTACLE_FIT.mine_cart.w);
    // 통은 그대로, 다른 곳의 바위도 그대로
    asked.length = 0;
    art.obstacle('barrel');
    assert.deepEqual(asked, ['barrel']);
    asked.length = 0;
    createTerrainArt((id) => { asked.push(id); return fakeImage(id); }, 'ruins', 'ruins', 2).obstacle('rock');
    assert.deepEqual(asked, ['rock']);
    // 장소 묶음의 이름은 모두 그림 이름 목록에 있다
    for (const place of Object.values(PLACE_SETS)) {
      for (const id of [...Object.values(place.pieces).flat(), ...Object.values(place.obstacles)]) assert.ok(TERRAIN_ART_IDS.includes(id), id);
    }
  } finally {
    uninstallMockSurfaces();
  }
});
