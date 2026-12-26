/** 장비를 보여 주는 공용 부품: 장비 카드, 점수, 추천, 획득 알림. */
import { computeHeroTotalStats } from '../core/contracts.mjs';
import { EQUIPMENT_SLOTS } from '../core/constants.mjs';
import { ITEMS } from '../data/items.mjs';
import { GEAR_KINDS, GEAR_SETS, collectGearFx, describeFx, describeSetBonus, describeStats, getBaseItemId, getSetProgress } from '../data/equipment.mjs';
import { THEME_COLORS, FONT_FAMILY, drawItemIconBox, drawTextShadow, drawWindow, getItemAccentColor, getRarity, wrapKoreanText } from './uiTheme.mjs';

export const SLOT_NAMES = Object.freeze({ weapon: '무기', head: '머리', armor: '갑옷', accessory: '장신구', relic: '성흔석' });

export function itemIcon(renderer, id) {
  return id && typeof renderer?.getItemIconImage === 'function' ? renderer.getItemIconImage(id) : null;
}

export function drawGearIcon(ctx, renderer, def, x, y, size, opts = {}) {
  drawItemIconBox(ctx, itemIcon(renderer, def?.id), x, y, size, { def, borderColor: getItemAccentColor(def), ...opts });
  if (opts.count > 1) {
    ctx.save();
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `bold 12px ${FONT_FAMILY}`;
    drawTextShadow(ctx, `×${opts.count}`, x + size - 2, y + size - 3, '#ffffff');
    ctx.restore();
  }
}

export function canEquip(hero, def) {
  return Boolean(hero && def && def.type === 'equipment' && def.allowedHeroes?.includes(hero.id));
}

const MAGES = new Set(['seria', 'aira', 'ellen', 'mongle']);
const FX_WORTH = {
  lifesteal: 120, double: 70, critDmg: 22, backDmg: 45, execute: 38, bossDmg: 60, allDmg: 130, magicDmg: 110, lowHpPower: 22, comboDmg: 20, pincer: 8,
  pierce: 60, poise: 12, delayHit: 1.2, startCp: 0.16, cpGain: 36, killCp: 0.2, firstTurn: 0.14, mpCost: 34, regenMp: 2, regenHp: 170, heal: 24,
  guard: 150, counter: 20, thorns: 22, shieldStart: 40, lastStand: 14, safeStep: 3, itemPower: 8, gold: 8, xp: 10, luck: 10,
};

/** 능력치와 효과 묶음 하나의 쓸모를 한 숫자로 어림한다. */
function scoreParts(hero, stats, fx) {
  const mage = MAGES.has(hero?.id);
  const w = { atk: mage ? 0.15 : 1.2, mag: mage ? 1.2 : 0.2, def: 0.9, maxHp: 0.13, maxMp: mage ? 0.2 : 0.06, spd: 1.7, crit: mage ? 40 : 75, eva: 60, mov: 10, rng: 12 };
  let s = 0;
  for (const [k, v] of Object.entries(stats || {})) s += (w[k] || 0) * v;
  for (const [k, v] of Object.entries(fx || {})) {
    if (k === 'elem') for (const [el, x] of Object.entries(v)) s += x * (el === hero?.element || mage ? 34 : 8);
    else if (k === 'elemGuard') s += 4;
    else if (k === 'immune') s += 4 * v.length;
    else if (k === 'onHit') for (const h of Array.isArray(v) ? v : [v]) s += h.chance * 14;
    else if (k === 'atkElement') s += mage ? 1 : 4;
    else if (k === 'magicDmg' && !mage) s += 0;
    else if (k === 'heal' && hero?.id !== 'seria' && hero?.id !== 'ellen') s += 1;
    else s += (FX_WORTH[k] || 0) * v;
  }
  return s;
}

/** 장비 하나의 쓸모를 한 숫자로 어림한다. 세트 효과는 scoreLoadout이 따로 센다. */
export function scoreGear(hero, def) {
  if (!def) return 0;
  return scoreParts(hero, def.stats, def.fx);
}

/** 입은 장비 전체의 쓸모. 켜진 세트 효과까지 더한다. */
export function scoreLoadout(hero, equipment) {
  let s = 0;
  for (const id of Object.values(equipment || {})) if (id) s += scoreGear(hero, ITEMS[id]);
  for (const set of getSetProgress(equipment)) for (const b of set.active) s += scoreParts(hero, b.stats, b.fx);
  return s;
}

/**
 * 그 칸을 이 장비로 바꾸면 전체 쓸모가 얼마나 달라지는지. id가 비면 벗는다.
 * 세트 조각을 빼면 잃는 세트 효과도 셈하므로, 추천이 맞춰 입은 세트를 함부로 깨지 않는다.
 */
export function loadoutGain(hero, slot, id) {
  const now = hero?.equipment || {};
  const next = { ...now, [slot]: id || null };
  return scoreLoadout(hero, next) - scoreLoadout(hero, now);
}

/** 그 칸에 입을 수 있는 가방 속 장비. 바꿨을 때 더 좋아지는 차례로 늘어놓는다. */
export function getCandidates(state, hero, slot) {
  const list = [];
  for (const [id, qty] of Object.entries(state?.inventory || {})) {
    const def = qty > 0 ? ITEMS[id] : null;
    if (def?.slot === slot && canEquip(hero, def)) list.push({ id, qty, def, score: scoreGear(hero, def), gain: loadoutGain(hero, slot, id) });
  }
  return list.sort((a, b) => b.gain - a.gain || b.score - a.score);
}

/**
 * 모든 칸에서 더 좋은 장비로 갈아입는다. 세트 효과까지 셈한 전체 쓸모가 오를 때만 바꾼다.
 * 한 칸을 바꾸면 다른 칸의 셈이 달라지므로 두 번 훑는다. 바뀐 칸 수를 돌려준다.
 */
export function equipBest(state, hero, swap) {
  const changed = new Set();
  for (let pass = 0; pass < 2; pass += 1) {
    for (const slot of EQUIPMENT_SLOTS) {
      const best = getCandidates(state, hero, slot)[0];
      if (best && best.gain > 0.01) {
        swap(slot, best);
        changed.add(slot);
      }
    }
  }
  return changed.size;
}

/**
 * 장비를 갈아입기 전과 뒤의 특수 효과(세트 효과 포함)를 견준다.
 * 새로 생기거나 값이 바뀐 효과는 gained, 사라진 효과는 lost에 사람이 읽을 문장으로 담는다.
 */
export function diffGearFx(beforeEquipment, afterEquipment) {
  const before = collectGearFx(beforeEquipment, ITEMS);
  const after = collectGearFx(afterEquipment, ITEMS);
  const gained = [];
  const lost = [];
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const was = describeFx({ [key]: before[key] });
    const now = describeFx({ [key]: after[key] });
    if (JSON.stringify(was) === JSON.stringify(now)) continue;
    // 값만 달라진 효과는 새 값만 알린다. 여러 갈래로 나뉘는 효과(속성·면역 등)는 빠진 갈래도 알린다
    const multi = key === 'elem' || key === 'onHit' || key === 'immune' || key === 'elemGuard';
    gained.push(...now.filter((t) => !was.includes(t)));
    if (!now.length || multi) lost.push(...was.filter((t) => !now.includes(t)));
  }
  return { gained, lost };
}

/** diffGearFx 결과를 알림 한 줄로 줄인다. 바뀐 것이 없으면 빈 글. */
export function summarizeGearFx({ gained = [], lost = [] } = {}) {
  const list = (arr) => (arr.length > 2 ? `${arr.slice(0, 2).join(', ')} 외 ${arr.length - 2}` : arr.join(', '));
  return [gained.length ? `새 효과: ${list(gained)}` : '', lost.length ? `빠진 효과: ${list(lost)}` : ''].filter(Boolean).join('  ·  ');
}

export function previewTotals(hero, slot, id) {
  return computeHeroTotalStats({ ...hero, equipment: { ...(hero.equipment || {}), [slot]: id } }, ITEMS);
}

/**
 * 장비 카드. 그림, 등급, 능력치, 효과, 세트, 이야기를 한 장에 보여 준다.
 * @returns {number} 글이 끝난 높이
 */
export function drawGearCard(ctx, renderer, def, x, y, w, h, { hero = null, time = 0, icon = 92, frame = true, note = '' } = {}) {
  if (!def) return y;
  const rarity = getRarity(def);
  if (frame) drawWindow(ctx, x, y, w, h, { alpha: 0.94, cornerOrnaments: false, borderInner: rarity?.color || '#8c6636' });
  const pad = 14;
  drawGearIcon(ctx, renderer, def, x + pad, y + pad, icon, { pulse: 0.5 + 0.5 * Math.sin(time * 3) });
  const tx = x + pad + icon + 14;
  const tw = w - icon - pad * 2 - 14;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `bold 21px ${FONT_FAMILY}`;
  drawTextShadow(ctx, def.name, tx, y + pad + 13, rarity?.color || THEME_COLORS.goldHighlight);
  ctx.font = `13px ${FONT_FAMILY}`;
  const kind = def.kind ? `${rarity.name} ${GEAR_KINDS[def.kind].name}${def.slot === 'weapon' || def.slot === 'relic' ? '' : ` · ${SLOT_NAMES[def.slot]}`}` : rarity?.name || '';
  drawTextShadow(ctx, [kind, note].filter(Boolean).join('  ·  '), tx, y + pad + 36, THEME_COLORS.textMuted);
  let ly = y + pad + 60;
  const stats = describeStats(def.stats);
  if (stats.length) {
    ctx.font = `bold 16px ${FONT_FAMILY}`;
    for (const line of wrapKoreanText(ctx, stats.join('   '), tw).slice(0, 2)) {
      drawTextShadow(ctx, line, tx, ly, '#f4ecd8');
      ly += 22;
    }
  }
  ctx.font = `bold 14px ${FONT_FAMILY}`;
  for (const line of describeFx(def.fx)) {
    if (ly > y + h - 14) break;
    ctx.fillStyle = rarity?.color || '#ffe394';
    ctx.beginPath();
    ctx.moveTo(tx + 5, ly - 4);
    ctx.lineTo(tx + 9, ly);
    ctx.lineTo(tx + 5, ly + 4);
    ctx.lineTo(tx + 1, ly);
    ctx.closePath();
    ctx.fill();
    drawTextShadow(ctx, line, tx + 16, ly, '#ffe9a8');
    ly += 20;
  }
  ly = Math.max(ly, y + pad + icon + 16);
  if (def.set && ly < y + h - 20) {
    const set = GEAR_SETS[def.set];
    const worn = getSetProgress(hero?.equipment).find((s) => s.setId === def.set)?.count || 0;
    ctx.font = `bold 13px ${FONT_FAMILY}`;
    drawTextShadow(ctx, `세트 「${set.name}」 ${worn}/${set.pieces.length}`, x + pad, ly, '#9ff2c4');
    ly += 19;
    ctx.font = `13px ${FONT_FAMILY}`;
    for (const [need, bonus] of Object.entries(set.bonus)) {
      if (ly > y + h - 12) break;
      drawTextShadow(ctx, `${need}개  ${describeSetBonus(bonus)}`, x + pad + 8, ly, worn >= Number(need) ? '#c8ffd8' : '#8f8674');
      ly += 18;
    }
  }
  if (def.desc && ly < y + h - 14) {
    ctx.font = `italic 13px ${FONT_FAMILY}`;
    for (const line of wrapKoreanText(ctx, def.desc, w - pad * 2).slice(0, 2)) {
      if (ly > y + h - 8) break;
      drawTextShadow(ctx, line, x + pad, ly, '#b9a98c');
      ly += 18;
    }
  }
  ctx.restore();
  return ly;
}

/** 귀한 물건을 얻었을 때 화면 위에 떠오르는 알림. age는 0에서 시작한다. */
export function drawLootToast(ctx, renderer, entry, age, duration) {
  const def = entry.def;
  const rarity = getRarity(def);
  const ease = (v) => 1 - (1 - Math.max(0, Math.min(1, v))) ** 3;
  const a = ease(age / 0.28) * (1 - ease((age - duration + 0.35) / 0.35));
  if (a <= 0.01) return;
  const lines = def.type === 'equipment' ? [...describeStats(def.stats).slice(0, 4).join('  ').split('\n'), ...describeFx(def.fx).slice(0, 2)] : [def.desc];
  const w = 520;
  const h = 128;
  const x = (1280 - w) / 2;
  const y = 92 - (1 - a) * 30;
  const color = rarity?.color || getItemAccentColor(def);
  ctx.save();
  ctx.globalAlpha = a;
  if (rarity?.rank >= 2) {
    // 등급이 높을수록 뒤에서 빛살이 뻗는다
    const cx = x + 66;
    const cy = y + h / 2;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 12; i += 1) {
      const an = (i / 12) * Math.PI * 2 + age * 0.5;
      const r = 70 + rarity.rank * 22 + Math.sin(age * 4 + i * 2) * 12;
      ctx.fillStyle = `${color}38`;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(an - 0.07) * r, cy + Math.sin(an - 0.07) * r);
      ctx.lineTo(cx + Math.cos(an + 0.07) * r, cy + Math.sin(an + 0.07) * r);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  drawWindow(ctx, x, y, w, h, { alpha: 0.95, cornerOrnaments: false, borderInner: color });
  const pop = 1 + 0.35 * Math.max(0, 1 - age / 0.3);
  const size = 92 * pop;
  drawGearIcon(ctx, renderer, def, x + 66 - size / 2, y + h / 2 - size / 2, size, { pulse: 0.5 + 0.5 * Math.sin(age * 6) });
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `bold 13px ${FONT_FAMILY}`;
  drawTextShadow(ctx, `${entry.title || '획득'}${rarity ? ` · ${rarity.name}` : ''}${entry.isNew ? ' · 도감에 새로 기록' : ''}`, x + 128, y + 22, THEME_COLORS.textMuted);
  ctx.font = `bold 22px ${FONT_FAMILY}`;
  drawTextShadow(ctx, `${def.name}${entry.qty > 1 ? ` ×${entry.qty}` : ''}`, x + 128, y + 48, color);
  ctx.font = `bold 14px ${FONT_FAMILY}`;
  let ly = y + 74;
  for (const line of lines.flatMap((l) => wrapKoreanText(ctx, l || '', w - 150)).slice(0, 3)) {
    drawTextShadow(ctx, line, x + 128, ly, '#f4ecd8');
    ly += 19;
  }
  ctx.restore();
}

/** 도감에 적힌 물건인지. */
export function isDiscovered(state, id) {
  return Boolean(state?.codex?.items?.[getBaseItemId(id)]);
}
