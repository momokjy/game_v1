// 마감 손질(세 번째 검토 docs/review/round3/2_visual.md·3_recheck.md의 지적).
// 피해 숫자를 숫자와 꼬리표로 나눠 크게 튀어 나오게 그리기, 맞는 무게에 따라 멈춤·흔들림·당김을 달리하기,
// 맞은 방향으로 흔들기, 오의 컷인 이름판이 손과 무기를 덮지 않게 폭 정하기.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { BattleEngine, IMPACT_WEIGHTS, impactWeightOf } from '../src/combat/battleEngine.mjs';
import { createHeroInstance, createInitialGameState } from '../src/core/contracts.mjs';
import { createRNG } from '../src/core/rng.mjs';
import { ALL_HERO_DEFS } from '../src/data/roster.mjs';
import { ParticleSystem } from '../src/gfx/particles.mjs';
import { cutInPlateRoom } from '../src/ui/battleUI.mjs';
import { classifyFloatingText, floatingRise, floatingTextSize, popScale } from '../src/ui/damageText.mjs';

function startBattle() {
  const state = createInitialGameState(['kaien', 'seria', 'raven', 'aira'].map((id) => createHeroInstance(ALL_HERO_DEFS[id], 7)));
  const engine = new BattleEngine(state, 'grp_road_slimes', { rng: createRNG(7), instant: true, particles: new ParticleSystem() });
  engine.skipIntro();
  return engine;
}

test('피해 글자를 숫자와 꼬리표(치명타·약점·연타)로 나눈다', () => {
  const both = classifyFloatingText('CRIT! WEAK! -380');
  assert.equal(both.kind, 'damage');
  assert.equal(both.number, '-380');
  assert.equal(both.value, 380);
  assert.ok(both.crit && both.weak);
  assert.deepEqual(both.badges.map((b) => b.text), ['치명타', '약점']);

  assert.deepEqual(classifyFloatingText('3HIT -300').badges.map((b) => b.text), ['3연타']);
  assert.deepEqual(classifyFloatingText('-45').badges, []);

  const heal = classifyFloatingText('+120');
  assert.equal(heal.kind, 'heal');
  assert.equal(heal.number, '+120');

  for (const word of ['기절!', '배후 ×1.30!', 'MISS', '']) {
    assert.equal(classifyFloatingText(word).kind, 'word', word);
  }
});

test('치명타 > 약점 > 보통 > 나눠 맞은 한 대 순으로 숫자가 크고, 모두 예전(22px)보다 작지 않다', () => {
  const size = (text, ft = {}) => floatingTextSize(classifyFloatingText(text), ft);
  const crit = size('CRIT! -300');
  const weak = size('WEAK! -300');
  const plain = size('-300');
  const part = size('-100', { part: true });
  assert.ok(crit > weak && weak > plain && plain > part, `${crit} ${weak} ${plain} ${part}`);
  assert.ok(part >= 22);
  assert.ok(size('+50') > size('기절!'));
});

test('숫자는 크게 튀어 나왔다가 살짝 줄어든 뒤 제 크기로 돌아오고, 계속 떠오른다', () => {
  assert.equal(popScale(0, 2), 2);
  assert.ok(Math.abs(popScale(0.09, 2) - 0.88) < 1e-9, '처음엔 제 크기보다 조금 작아진다');
  assert.ok(popScale(0.15, 2) < 1 && popScale(0.15, 2) > 0.88);
  assert.equal(popScale(0.2, 2), 1);
  assert.equal(popScale(0.7, 2), 1);

  assert.equal(floatingRise(0), 0);
  let prev = -1;
  for (let p = 0; p <= 1.0001; p += 0.05) {
    const r = floatingRise(p);
    assert.ok(r >= prev, `떠오름이 줄어들면 안 된다: ${p}`);
    prev = r;
  }
  assert.ok(Math.abs(floatingRise(1) - 46) < 1e-9);
  assert.ok(floatingRise(0.3) > floatingRise(1) * 0.6, '처음에 빠르게 떠오른다');
});

test('맞는 무게: 보스 처치 > 영창 끊기 > 처치 > 치명타 > 약점·기술 > 보통', () => {
  assert.equal(impactWeightOf(null), 'light');
  assert.equal(impactWeightOf({ hpAfter: 10 }), 'light');
  assert.equal(impactWeightOf({ hpAfter: 10, weak: true }), 'heavy');
  assert.equal(impactWeightOf({ hpAfter: 10, heavy: true }), 'heavy');
  assert.equal(impactWeightOf({ hpAfter: 10, isCrit: true, weak: true }), 'crit');
  assert.equal(impactWeightOf({ hpAfter: 0, isCrit: true, target: {} }), 'kill');
  assert.equal(impactWeightOf({ hpAfter: 0, target: { isBoss: true } }), 'bossKill');

  const order = ['light', 'heavy', 'crit', 'kill', 'break', 'bossKill'];
  for (let i = 1; i < order.length; i += 1) {
    assert.ok(IMPACT_WEIGHTS[order[i]].stop > IMPACT_WEIGHTS[order[i - 1]].stop, order[i]);
  }
  assert.equal(IMPACT_WEIGHTS.light.punch, 0, '보통 공격은 화면을 당기지 않는다');
  assert.ok(IMPACT_WEIGHTS.bossKill.stop <= 0.25, '가장 무거운 멈춤도 0.25초를 넘지 않는다');
  assert.ok(Object.isFrozen(IMPACT_WEIGHTS));
});

test('치명타는 화면을 멈추고, 맞은 방향으로 흔들고, 맞은 칸으로 당긴다(바로 끝내기에서는 하지 않는다)', () => {
  const instant = startBattle();
  instant._applyImpactWeight('crit', 3, 2, 1, 0);
  assert.equal(instant.hitStopTimer, 0);
  assert.equal(instant.impactPunch, null);

  const engine = startBattle();
  engine.options = { ...engine.options, instant: false };
  engine._applyImpactWeight('crit', 3, 2, 1, 0);
  assert.equal(engine.hitStopTimer, IMPACT_WEIGHTS.crit.stop);
  assert.deepEqual(
    { col: engine.impactPunch.col, row: engine.impactPunch.row, strength: engine.impactPunch.strength },
    { col: 3, row: 2, strength: IMPACT_WEIGHTS.crit.punch },
  );
  assert.deepEqual(engine.particles.shakeDir, { x: 1, y: 0 });

  // 약한 타격은 이미 걸린 강한 당김을 덮어쓰지 않는다
  engine._applyImpactWeight('light', 0, 0, 0, 1);
  assert.equal(engine.impactPunch.col, 3);
  // 더 무거운 타격은 덮어쓴다
  engine._applyImpactWeight('break', 5, 1, -1, 0);
  assert.equal(engine.impactPunch.col, 5);
  assert.equal(engine.hitStopTimer, IMPACT_WEIGHTS.break.stop);

  // 당김은 정한 시간이 지나면 풀린다
  engine._stepVisualTimers(IMPACT_WEIGHTS.break.punchDur + 0.01);
  assert.equal(engine.impactPunch, null);
});

test('방향을 준 흔들림은 그 방향으로 크게, 옆으로는 작게 흔든다', () => {
  const ps = new ParticleSystem();
  ps.triggerShake(6, 0.3, { x: 3, y: 0 });
  assert.deepEqual(ps.shakeDir, { x: 1, y: 0 });
  const o = ps.getShakeOffset();
  assert.ok(Math.abs(o.x) >= 4, `맞은 방향으로 밀린다: ${o.x}`);
  assert.ok(Math.abs(o.y) <= 1, `옆으로는 조금만: ${o.y}`);

  const plain = new ParticleSystem();
  plain.triggerShake(6, 0.3);
  assert.equal(plain.shakeDir, null, '방향이 없으면 예전처럼 사방으로 흔든다');

  // 약한 흔들림은 진행 중인 강한 흔들림을 덮지 않는다
  ps.triggerShake(2, 0.1, { x: 0, y: 1 });
  assert.deepEqual(ps.shakeDir, { x: 1, y: 0 });
});

test('오의 컷인 이름판 폭: 그림을 모르면 가장 넓게, 늘 300~660 사이', () => {
  assert.equal(cutInPlateRoom(null, false, 300), 660);
  assert.equal(cutInPlateRoom({ naturalWidth: 0, naturalHeight: 0 }, true, 300), 660);
  const src = fs.readFileSync(new URL('../src/ui/battleUI.mjs', import.meta.url), 'utf8');
  assert.match(src, /Math\.max\(300, Math\.min\(660, room\)\)/);
});

test('작은 휴대폰: 패드가 상태창·글을 가리지 않게 줄이고, 컷인 동안에는 감춘다', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /and \(max-height: 639px\)/, '태블릿은 작은 휴대폰 배치에서 뺀다');
  assert.match(html, /body\.scene-store\.pad-compact \.ab-cluster \{[^}]*left:/, '상점·길드에서는 B를 왼쪽 아래로 옮긴다');
  assert.match(html, /body\.scene-battle\.battle-cinematic \.ab-cluster,[\s\S]{0,80}opacity: 0 !important/);
  const main = fs.readFileSync(new URL('../src/main.mjs', import.meta.url), 'utf8');
  assert.ok(main.includes('{ cinematic: Boolean(this.battleEngine?.ultCutIn) }'));
});

test('글 없는 단추(난이도·저장 칸의 바탕)를 고르면 가운데에 ▶ 가 홀로 그려지지 않는다', async () => {
  const { drawBevelButton } = await import('../src/ui/uiTheme.mjs');
  const { createMockCanvas } = await import('./helpers/mockCanvas.mjs');
  const texts = [];
  const ctx = createMockCanvas(640, 360).getContext('2d');
  const base = ctx.fillText.bind(ctx);
  ctx.fillText = (text, ...rest) => {
    texts.push(String(text));
    base(text, ...rest);
  };
  drawBevelButton(ctx, 10, 10, 300, 60, '', { selected: true });
  assert.ok(!texts.some((t) => t.includes('▶')), JSON.stringify(texts));
  texts.length = 0;
  drawBevelButton(ctx, 10, 10, 300, 60, '새 게임', { selected: true });
  assert.ok(texts.includes('▶ 새 게임'), JSON.stringify(texts));
});
