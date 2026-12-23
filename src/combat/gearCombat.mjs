/**
 * 장비 효과를 전투 규칙으로 옮긴다.
 * 예측(미리보기)과 실제 판정이 같은 값을 쓰도록, 배율은 모두 이 파일의 순수 함수로 계산한다.
 */
import { SKILLS } from '../data/skills.mjs';

const NONE = Object.freeze({});
const gearOf = (unit) => unit?.gear || NONE;

/** 공격자와 방어자의 장비가 이 한 번의 타격에 주는 배율과 화면에 보여 줄 꼬리표. */
export function getGearStrikeMods(attacker, target, { element, isMagic = false, flankId = 'FRONT', hasCombo = false }) {
  const a = gearOf(attacker);
  const t = gearOf(target);
  const tags = [];
  let bonus = 0;
  const add = (v, label) => {
    if (!v) return;
    bonus += v;
    if (label) tags.push(`${label} +${Math.round(v * 100)}%`);
  };
  add(a.allDmg);
  if (isMagic) add(a.magicDmg);
  add(a.elem?.[element]);
  if (!isMagic && flankId !== 'FRONT') add(a.backDmg, '기습');
  if (target.isBoss) add(a.bossDmg);
  if (hasCombo) add(a.comboDmg);
  if (a.execute && target.hp <= target.maxHp * 0.35) add(a.execute, '처형');
  if (a.lowHpPower && attacker.hp <= attacker.maxHp * 0.4) add(a.lowHpPower, '역경');
  let mult = 1 + bonus;
  mult *= 1 - (t.guard || 0);
  mult *= 1 - Math.min(0.6, t.elemGuard?.[element] || 0);
  return { mult, tags };
}

export const getGearPierce = (attacker, base = 0) => Math.max(0, Math.min(0.6, base + (gearOf(attacker).pierce || 0)));
export const getGearCritMult = (attacker) => 1.5 + (gearOf(attacker).critDmg || 0);

/** 장비까지 반영한 MP 소모량. 적과 장비가 없는 영웅은 원래 값 그대로다. */
export function getSkillMpCost(unit, skillOrId) {
  const skill = typeof skillOrId === 'string' ? SKILLS[skillOrId] : skillOrId;
  const base = skill?.mpCost || 0;
  const cut = gearOf(unit).mpCost || 0;
  return base > 0 && cut > 0 ? Math.max(1, Math.round(base * (1 - cut))) : base;
}

/** 투지를 얻는다. 실제로 늘어난 양을 돌려준다. */
export function gainCp(unit, amount) {
  if (!unit || unit.hp <= 0) return 0;
  const before = unit.cp || 0;
  const max = unit.maxCp || (unit.team === 'hero' ? 200 : 100);
  unit.cp = Math.min(max, before + Math.round(amount * (1 + (gearOf(unit).cpGain || 0))));
  return unit.cp - before;
}

/** 전투가 시작될 때 한 번만 켜지는 효과. */
export function applyGearOpening(unit) {
  const g = gearOf(unit);
  if (unit.hp <= 0) return;
  if (g.startCp) unit.cp = Math.min(unit.maxCp || 200, (unit.cp || 0) + g.startCp);
  if (g.firstTurn) unit.actionGauge = Math.min(95, (unit.actionGauge || 0) + g.firstTurn);
  if (g.shieldStart) {
    unit.statuses.push({ id: 'shield', duration: 3, value: g.shieldStart, shieldHp: Math.max(1, Math.round(unit.maxHp * g.shieldStart)) });
  }
}

/** 차례가 시작될 때의 회복. */
export function applyGearRegen(engine, unit) {
  const g = gearOf(unit);
  if (unit.hp <= 0) return;
  if (g.regenHp && unit.hp < unit.maxHp) {
    const amt = Math.max(1, Math.round(unit.maxHp * g.regenHp));
    unit.hp = Math.min(unit.maxHp, unit.hp + amt);
    unit.displayHp = unit.hp;
    engine._addFloatingText(unit.col, unit.row, `재생 +${amt}`, '#9df0b8', false, { yOffset: 8 });
  }
  if (g.regenMp && unit.mp < unit.maxMp) unit.mp = Math.min(unit.maxMp, unit.mp + g.regenMp);
}

/** 본 타격이 끝난 뒤: 흡혈, 상태이상, 지연, 연격. */
export function applyGearOnHit(engine, attacker, target, { dealt, skill = null, isMagic = false, hitCol, hitRow }) {
  const g = gearOf(attacker);
  if (dealt <= 0) return;
  const scale = skill?.category === 'ultimate' ? 0.5 : 1; // 오의 한 방으로 끝없이 차오르지 않게 한다
  if (g.lifesteal && attacker.hp > 0 && attacker.hp < attacker.maxHp) {
    const amt = Math.max(1, Math.min(Math.round(attacker.maxHp * 0.25), Math.round(dealt * g.lifesteal * scale)));
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + amt);
    engine._addFloatingText(attacker.col, attacker.row, `흡혈 +${amt}`, '#ff8fb0', false, { yOffset: 6 });
    engine._queueDeferredImpact('support', attacker, attacker, false);
  }
  if (target.hp <= 0) return;
  for (const h of Array.isArray(g.onHit) ? g.onHit : g.onHit ? [g.onHit] : []) {
    const chance = target.isBoss && h.id === 'stun' ? h.chance * 0.3 : h.chance;
    if (!engine.hasStatus(target, h.id) && engine.rng.chance(chance)) {
      engine._applyStatus(target, h.id, h.duration || 2);
      engine._addFloatingText(target.col, target.row, GEAR_STATUS[h.id] || h.id, '#e3b8ff', false, { yOffset: 18 });
    }
  }
  if (g.delayHit) {
    const gauge = Number(target.actionGauge) || 0;
    target.actionGauge = Math.max(Math.min(-50, gauge), gauge - (target.isBoss ? Math.ceil(g.delayHit / 2) : g.delayHit));
  }
  if (!skill && !isMagic && g.double && target.col === hitCol && target.row === hitRow && engine.rng.chance(g.double)) {
    const extra = engine._applyDamage(attacker, target, Math.max(1, Math.round(dealt * 0.6)), { suppressFloatingText: true });
    engine._pushFollowup({
      unit: attacker, target, col: hitCol, row: hitRow, text: `연격! -${extra}`, color: '#ffe08a', sfx: (attacker.rng ?? 1) >= 3 ? 'bow' : 'slash', vfx: 'slash',
    });
  }
}

/** 맞은 쪽의 가시. */
export function applyGearThorns(engine, attacker, target, { dealt, isMagic, adjacent }) {
  const g = gearOf(target);
  if (!g.thorns || isMagic || !adjacent || dealt <= 0 || attacker.hp <= 0) return;
  const back = Math.max(1, Math.round(dealt * g.thorns));
  engine._applyDamage(target, attacker, back, { label: `가시 -${back}`, color: '#b8f08a', isDot: true });
}

export const GEAR_STATUS = Object.freeze({ poison: '중독!', burn: '화상!', stun: '기절!', slow: '둔화!' });

/** 파티 전체가 나눠 갖는 탐험 효과(골드·경험치·행운). 가장 큰 값에 나머지의 3분의 1을 더한다. */
export function getPartyBonus(units, key) {
  const vals = units.map((u) => gearOf(u)[key] || 0).sort((a, b) => b - a);
  return (vals[0] || 0) + vals.slice(1).reduce((s, v) => s + v / 3, 0);
}
