import {
  DISPLAY_WIDTH,
  DISPLAY_HEIGHT,
  TILE_SIZE,
  GAME_TITLE,
  GAME_SUBTITLE,
  QUEST_IDS,
  EQUIPMENT_SLOTS,
  SAVE_SLOTS,
} from '../core/constants.mjs';
import { computeHeroTotalStats, nextLevelXp } from '../core/contracts.mjs';
import { SKILLS } from '../data/skills.mjs';
import { ITEMS, SHOP_STOCK } from '../data/items.mjs';
import { QUESTS } from '../data/quests.mjs';
import { MAPS } from '../data/maps.mjs';
import {
  FONT_FAMILY,
  THEME_COLORS,
  ButtonRegistry,
  drawWindow,
  drawBevelButton,
  drawBar,
  drawBadgePill,
  drawPortraitBox,
  drawGothicFiligree,
  drawCrestRibbon,
  drawTextShadow,
  wrapKoreanText,
  drawItemIconBox,
  getItemAccentColor,
} from './uiTheme.mjs';

const PAUSE_TABS = [
  { id: 'status', label: '상태·장비' },
  { id: 'items', label: '아이템' },
  { id: 'skills', label: '기술·마법' },
  { id: 'quests', label: '의뢰·퀘스트' },
  { id: 'save', label: '저장·불러오기' },
];

const EQUIP_SLOT_LABELS = Object.freeze({
  weapon: '무기',
  armor: '방어구',
  accessory: '장신구',
});

const STAT_DELTA_KEYS = [
  { key: 'atk', label: 'ATK' },
  { key: 'def', label: 'DEF' },
  { key: 'mag', label: 'MAG' },
  { key: 'spd', label: 'SPD' },
  { key: 'maxHp', label: 'HP' },
  { key: 'maxMp', label: 'MP' },
  { key: 'mov', label: 'MOV' },
  { key: 'rng', label: 'RNG' },
];

const SLOT_LABELS = Object.freeze({
  [SAVE_SLOTS.AUTO]: '자동 저장',
  [SAVE_SLOTS.SLOT_1]: '슬롯 1',
  [SAVE_SLOTS.SLOT_2]: '슬롯 2',
  [SAVE_SLOTS.SLOT_3]: '슬롯 3',
});

function resolvePortrait(renderer, portraitId) {
  if (!portraitId || !renderer) return null;
  if (typeof renderer.getPortraitImage === 'function') {
    const img = renderer.getPortraitImage(portraitId);
    if (img) return img;
  }
  if (typeof renderer.getPortrait === 'function') {
    const img = renderer.getPortrait(portraitId);
    if (img) return img;
  }
  if (renderer.portraits && renderer.portraits[portraitId]) {
    return renderer.portraits[portraitId];
  }
  return null;
}

function resolveItemIcon(renderer, itemId) {
  if (!itemId || !renderer) return null;
  if (typeof renderer.getItemIconImage === 'function') {
    return renderer.getItemIconImage(itemId) || null;
  }
  return null;
}

function itemIconOptions(renderer, def) {
  if (!def) return {};
  return {
    iconImg: resolveItemIcon(renderer, def.id),
    showIconSlot: true,
    iconBorderColor: getItemAccentColor(def),
  };
}

const ITEM_TYPE_LABELS = Object.freeze({
  weapon: '무기',
  armor: '방어구',
  accessory: '장신구',
  consumable: '소모품',
  key: '중요 아이템',
});

function itemTypeLabel(def) {
  if (!def) return '';
  return ITEM_TYPE_LABELS[def.slot] || ITEM_TYPE_LABELS[def.type] || '';
}

const ITEM_STAT_LABELS = Object.freeze({
  atk: '공격',
  def: '방어',
  mag: '마력',
  spd: '속도',
  maxHp: '최대HP',
  maxMp: '최대MP',
  mov: '이동',
  rng: '사거리',
  crit: '치명',
  eva: '회피',
});

function formatItemStatsSummary(def) {
  if (!def || !def.stats) return '';
  const parts = [];
  for (const [key, val] of Object.entries(def.stats)) {
    if (!val) continue;
    const label = ITEM_STAT_LABELS[key] || key;
    const isPct = key === 'crit' || key === 'eva';
    const num = isPct ? Math.round(val * 100) : val;
    parts.push(`${label} ${num > 0 ? '+' : ''}${num}${isPct ? '%' : ''}`);
  }
  return parts.join(' · ');
}

function getQuestRewardEntries(q) {
  return (q?.rewardItems || q?.rewards?.items || []).map((ri) => {
    const iid = typeof ri === 'string' ? ri : (ri.itemId || ri.id);
    const qty = typeof ri === 'object' ? (ri.qty ?? ri.count ?? 1) : 1;
    return { id: iid, qty, def: ITEMS?.[iid] || null };
  });
}

function drawRewardRow(ctx, renderer, quest, x, y, size, fontSize = 15) {
  const gold = quest.rewardGold ?? quest.rewards?.gold ?? 0;
  ctx.save();
  ctx.font = `${fontSize}px ${FONT_FAMILY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const goldText = `보상: ${gold} G`;
  drawTextShadow(ctx, goldText, x, y + size / 2, '#9ff2c4');
  let cx = x + (ctx.measureText?.(goldText)?.width ?? goldText.length * 12) + 16;
  for (const entry of getQuestRewardEntries(quest)) {
    drawItemIconBox(ctx, resolveItemIcon(renderer, entry.id), cx, y, size, {
      borderColor: getItemAccentColor(entry.def),
    });
    const label = `${entry.def?.name || entry.id}${entry.qty > 1 ? ` ×${entry.qty}` : ''}`;
    drawTextShadow(ctx, label, cx + size + 8, y + size / 2, '#ffe9a8');
    cx += size + 8 + (ctx.measureText?.(label)?.width ?? label.length * 12) + 18;
  }
  ctx.restore();
}

function resolveTitleBg(renderer) {
  if (!renderer) return null;
  if (typeof renderer.getTitleBgImage === 'function') {
    const bg = renderer.getTitleBgImage();
    if (bg) return bg;
  }
  if (typeof renderer.getTitleBg === 'function') {
    const bg = renderer.getTitleBg();
    if (bg) return bg;
  }
  if (renderer.titleBg) return renderer.titleBg;
  return null;
}

function formatDuration(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mm).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function getQuestDef(questId) {
  if (!QUESTS) return null;
  if (Array.isArray(QUESTS)) return QUESTS.find((q) => q.id === questId) || null;
  return QUESTS[questId] || null;
}

function getAllQuests() {
  if (!QUESTS) return [];
  if (Array.isArray(QUESTS)) return QUESTS;
  return QUEST_IDS.map((id) => QUESTS[id]).filter(Boolean);
}

function getQuestStatus(quest, gameState, worldEngine) {
  const qid = quest.id;
  const qState = gameState?.quests || {};
  if (qState.completed?.[qid]) return '보상 수령';
  const prog = qState.progress?.[qid] || 0;
  const target = quest.targetCount ?? quest.requiredCount ?? quest.count ?? 1;
  const canComplete = worldEngine && typeof worldEngine.canTurnInQuest === 'function'
    ? worldEngine.canTurnInQuest(gameState, qid)
    : worldEngine && typeof worldEngine.canCompleteQuest === 'function'
      ? worldEngine.canCompleteQuest(qid)
      : (Boolean(qState.active?.[qid]) && prog >= target);
  if (canComplete) return '완료 가능';
  if (qState.active?.[qid]) return '진행중';
  return '미수락';
}

function getItemSlot(item) {
  if (!item) return null;
  if (EQUIPMENT_SLOTS.includes(item.slot)) return item.slot;
  if (EQUIPMENT_SLOTS.includes(item.category)) return item.category;
  if (EQUIPMENT_SLOTS.includes(item.type)) return item.type;
  return null;
}

function canHeroEquip(hero, item) {
  if (!hero || !item) return false;
  if (!getItemSlot(item)) return false;
  if (Array.isArray(item.allowedHeroes) && !item.allowedHeroes.includes(hero.id)) return false;
  if (Array.isArray(item.usableBy) && !item.usableBy.includes(hero.id)) return false;
  return true;
}

function computeEquipStatDeltas(hero, slot, candidateItem) {
  if (!hero || !slot) return [];
  const before = computeHeroTotalStats(hero, ITEMS || {});
  const afterHero = {
    ...hero,
    equipment: {
      ...(hero.equipment || {}),
      [slot]: candidateItem ? candidateItem.id : null,
    },
  };
  const after = computeHeroTotalStats(afterHero, ITEMS || {});
  const deltas = [];
  for (const { key, label } of STAT_DELTA_KEYS) {
    const diff = (after[key] ?? 0) - (before[key] ?? 0);
    if (diff !== 0) {
      deltas.push({ key, label, diff });
    }
  }
  return deltas;
}

function isConsumableItem(item) {
  if (!item) return false;
  return Boolean(
    item.category === 'consumable' ||
    item.type === 'consumable' ||
    item.healHp ||
    item.healMp ||
    item.revive ||
    item.effect?.healHp ||
    item.effect?.healMp ||
    item.effect?.revive,
  );
}

function getShopItems(shopType) {
  if (!ITEMS) return [];
  const isEquipShop = shopType === 'weapon' || shopType === 'blacksmith' || shopType === 'armor' || shopType === 'equip';
  const stockKey = isEquipShop ? 'weapon' : 'item';
  if (SHOP_STOCK && Array.isArray(SHOP_STOCK[stockKey])) {
    return SHOP_STOCK[stockKey].map((id) => ITEMS[id]).filter(Boolean);
  }
  return Object.values(ITEMS).filter((item) => {
    if (!item || !item.price || item.price <= 0 || item.shop === false || item.unbuyable) return false;
    const slot = getItemSlot(item);
    if (isEquipShop) return Boolean(slot);
    return isConsumableItem(item);
  });
}

function getObjectiveText(gameState) {
  const flags = gameState?.flags || {};
  if (!flags.introDone) return '엘름하트 마을을 둘러보고 모험 채비를 갖추자';
  if (!flags.ravenJoined) return '바람결 가도를 지나 실피드 고대림으로 향하자';
  if (!flags.treantDefeated) return '실피드 고대림 심부의 타락한 수호수를 정화하자';
  if (!flags.sanctumGateOpen) return '잿빛 지하유적의 홍연·창월 봉인석을 해제하자';
  if (!flags.valenDefeated) return '잿빛 제단 심층부에서 집행관 발렌과 결전하자';
  return '에스텔리아의 여명을 맞이했다';
}

function computeClearRank(gameState) {
  if (gameState?.clearRank) return gameState.clearRank;
  const playSec = gameState?.playTimeSec || 0;
  const completedQuests = Object.keys(gameState?.quests?.completed || {}).length;
  if (completedQuests >= 3 && playSec < 3600) return 'S';
  if (completedQuests >= 2) return 'A';
  return 'B';
}

export class MenuUI {
  constructor(soundEngine = null) {
    this.soundEngine = soundEngine;
    this.buttons = new ButtonRegistry();
    this.elapsed = 0;

    // Title state
    this.titleIndex = 0;
    this.titleModal = null; // null | 'continue' | 'controls'
    this.continueIndex = 0;

    // Field HUD state
    this.showMinimap = false;

    // Pause menu state
    this.tabIndex = 0;
    this.heroIndex = 0;
    this.slotIndex = 0;
    this.equipPickerOpen = false;
    this.equipPickIndex = 0;
    this.itemIndex = 0;
    this.itemTargetMode = false;
    this.itemTargetIndex = 0;
    this.skillIndex = 0;
    this.questIndex = 0;
    this.saveIndex = 0;
    this.saveActionMode = 0; // 0: save, 1: load (for manual slots)
    this.toastText = '';
    this.toastTimer = 0;

    // Shop state
    this.shopMode = 'buy'; // 'buy' | 'sell'
    this.shopIndex = 0;
    this.shopHeroIndex = 0;
    this.shopQty = 1;

    // Guild state
    this.guildIndex = 0;

    // Ending state
    this.endingIndex = 0;
  }

  setSoundEngine(soundEngine) {
    this.soundEngine = soundEngine;
  }

  _playSfx(id) {
    if (this.soundEngine && typeof this.soundEngine.playSfx === 'function') {
      this.soundEngine.playSfx(id);
    }
  }

  _showToast(msg) {
    this.toastText = msg;
    this.toastTimer = 2.2;
  }

  _tickToast(dt) {
    if (this.toastTimer > 0) {
      this.toastTimer = Math.max(0, this.toastTimer - (dt || 0));
      if (this.toastTimer === 0) this.toastText = '';
    }
  }

  // ==================== TITLE SCREEN ====================

  _syncTitleButtons(saveManager, callbacks) {
    this.buttons.clear();
    const hasSave = Boolean(saveManager && saveManager.hasAnySave());

    if (this.titleModal === 'controls') {
      this.buttons.register({
        id: 'title_controls_close',
        x: 520,
        y: 540,
        w: 240,
        h: 46,
        onClick: () => {
          this._playSfx('cancel');
          this.titleModal = null;
        },
      });
      return;
    }

    if (this.titleModal === 'continue') {
      const slots = saveManager ? saveManager.listSlots() : [];
      slots.forEach((slot, idx) => {
        const sy = 214 + idx * 74;
        this.buttons.register({
          id: `title_slot_${slot.slotId}`,
          x: 340,
          y: sy,
          w: 600,
          h: 62,
          disabled: !slot.meta,
          data: { type: 'continue_slot', idx, slotId: slot.slotId },
          onClick: () => {
            if (!slot.meta) return;
            this._playSfx('confirm');
            this.titleModal = null;
            callbacks?.onLoadGame?.(slot.slotId);
          },
        });
      });
      this.buttons.register({
        id: 'title_continue_back',
        x: 520,
        y: 526,
        w: 240,
        h: 44,
        onClick: () => {
          this._playSfx('cancel');
          this.titleModal = null;
        },
      });
      return;
    }

    const entries = [
      { id: 'new_game', label: '새 게임', disabled: false },
      { id: 'continue', label: '이어하기', disabled: !hasSave },
      { id: 'controls', label: '조작 안내', disabled: false },
    ];
    entries.forEach((entry, idx) => {
      this.buttons.register({
        id: `title_${entry.id}`,
        x: 490,
        y: 432 + idx * 62,
        w: 300,
        h: 48,
        disabled: entry.disabled,
        data: { type: 'title_cmd', idx, id: entry.id },
        onClick: () => {
          this.titleIndex = idx;
          this._triggerTitleAction(entry.id, saveManager, callbacks);
        },
      });
    });
  }

  _triggerTitleAction(actionId, saveManager, callbacks) {
    if (actionId === 'new_game') {
      this._playSfx('confirm');
      callbacks?.onNewGame?.();
    } else if (actionId === 'continue') {
      if (!saveManager || !saveManager.hasAnySave()) {
        this._playSfx('cancel');
        return;
      }
      this._playSfx('confirm');
      const slots = saveManager.listSlots();
      const firstPopulated = slots.findIndex((s) => s.meta !== null);
      this.continueIndex = firstPopulated >= 0 ? firstPopulated : 0;
      this.titleModal = 'continue';
    } else if (actionId === 'controls') {
      this._playSfx('confirm');
      this.titleModal = 'controls';
    }
  }

  updateTitle(dt, input, gameState, saveManager, callbacks = {}) {
    this.elapsed += dt || 0;
    this._syncTitleButtons(saveManager, callbacks);
    if (!input) return;

    const mx = input.mouse?.x ?? -1;
    const my = input.mouse?.y ?? -1;
    if (input.mouse?.inside) {
      const hit = this.buttons.hitTest(mx, my, false);
      if (hit?.data?.type === 'title_cmd') this.titleIndex = hit.data.idx;
      if (hit?.data?.type === 'continue_slot') this.continueIndex = hit.data.idx;
    }

    if (input.mouse?.justClicked) {
      this.buttons.clickAt(mx, my);
      return;
    }

    if (this.titleModal === 'controls') {
      if (input.isConfirmPressed?.() || input.isCancelPressed?.()) {
        this._playSfx('cancel');
        this.titleModal = null;
      }
      return;
    }

    if (this.titleModal === 'continue') {
      const slots = saveManager ? saveManager.listSlots() : [];
      const dir = input.getDirPressed?.();
      if (dir === 'up' && slots.length > 0) {
        this.continueIndex = (this.continueIndex - 1 + slots.length) % slots.length;
        this._playSfx('cursor');
      } else if (dir === 'down' && slots.length > 0) {
        this.continueIndex = (this.continueIndex + 1) % slots.length;
        this._playSfx('cursor');
      } else if (input.isConfirmPressed?.()) {
        const chosen = slots[this.continueIndex];
        if (chosen && chosen.meta) {
          this._playSfx('confirm');
          this.titleModal = null;
          callbacks?.onLoadGame?.(chosen.slotId);
        } else {
          this._playSfx('cancel');
        }
      } else if (input.isCancelPressed?.()) {
        this._playSfx('cancel');
        this.titleModal = null;
      }
      return;
    }

    const dir = input.getDirPressed?.();
    if (dir === 'up') {
      this.titleIndex = (this.titleIndex + 2) % 3;
      this._playSfx('cursor');
    } else if (dir === 'down') {
      this.titleIndex = (this.titleIndex + 1) % 3;
      this._playSfx('cursor');
    } else if (input.isConfirmPressed?.()) {
      const ids = ['new_game', 'continue', 'controls'];
      this._triggerTitleAction(ids[this.titleIndex], saveManager, callbacks);
    }
  }

  renderTitle(ctx, gameState, renderer, saveManager, time = 0) {
    if (!ctx) return;
    this._syncTitleButtons(saveManager, {});
    const t = time || this.elapsed;

    ctx.save();
    const titleBg = resolveTitleBg(renderer);
    if (titleBg && typeof ctx.drawImage === 'function') {
      try {
        ctx.drawImage(titleBg, 0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);
      } catch {
        // Fallback below
      }
    }
    if (!titleBg) {
      if (typeof ctx.createLinearGradient === 'function') {
        const g = ctx.createLinearGradient(0, 0, 0, DISPLAY_HEIGHT);
        if (g && typeof g.addColorStop === 'function') {
          g.addColorStop(0, '#1a0c0e');
          g.addColorStop(0.56, '#5c1824');
          g.addColorStop(1, '#120a09');
          ctx.fillStyle = g;
        } else {
          ctx.fillStyle = '#241015';
        }
      } else {
        ctx.fillStyle = '#241015';
      }
      ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);
    }

    // Subtle atmospheric vignette
    ctx.fillStyle = 'rgba(12, 5, 4, 0.36)';
    ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);

    // Animated crimson & golden embers
    for (let i = 0; i < 34; i += 1) {
      const seedX = (i * 173 + 47) % DISPLAY_WIDTH;
      const speed = 26 + (i % 5) * 11;
      const ey = DISPLAY_HEIGHT - (((t * speed + i * 53) % (DISPLAY_HEIGHT + 40)) - 20);
      const ex = seedX + Math.sin(t * 1.4 + i) * 22;
      const r = 1.5 + (i % 3) * 1.1;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 224, 130, 0.72)' : 'rgba(255, 96, 86, 0.68)';
      ctx.fillRect(ex, ey, r * 2, r * 2);
    }

    // Ornate game logo plaque
    drawWindow(ctx, 210, 88, 860, 210, { alpha: 0.88, filigree: true });
    drawCrestRibbon(ctx, DISPLAY_WIDTH / 2, 88, 340, 'LEGEND OF ESTELLIA IV');

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 15px ${FONT_FAMILY}`;
    drawTextShadow(ctx, GAME_SUBTITLE.toUpperCase(), DISPLAY_WIDTH / 2, 136, THEME_COLORS.goldBright);

    ctx.font = `bold 44px ${FONT_FAMILY}`;
    drawTextShadow(ctx, `《${GAME_TITLE}》`, DISPLAY_WIDTH / 2, 192, '#fff5d4', 'rgba(28, 6, 8, 0.96)');

    ctx.font = `16px ${FONT_FAMILY}`;
    drawTextShadow(ctx, '32-Bit Tactical Story JRPG · 1996 Classic Homage', DISPLAY_WIDTH / 2, 248, '#e6d4b8');

    // Menu buttons
    const hasSave = Boolean(saveManager && saveManager.hasAnySave());
    const entries = [
      { label: '새 게임', disabled: false },
      { label: '이어하기', disabled: !hasSave },
      { label: '조작 안내', disabled: false },
    ];
    entries.forEach((entry, idx) => {
      drawBevelButton(ctx, 490, 432 + idx * 62, 300, 48, entry.label, {
        selected: !this.titleModal && idx === this.titleIndex,
        disabled: entry.disabled,
        fontSize: 20,
      });
    });

    ctx.font = `13px ${FONT_FAMILY}`;
    drawTextShadow(
      ctx,
      '방향키/WASD 선택 · Z/Enter/클릭 결정 · X/Esc 취소',
      DISPLAY_WIDTH / 2,
      676,
      '#dfd0b8',
    );

    // Modals
    if (this.titleModal === 'continue') {
      drawWindow(ctx, 300, 146, 680, 444, { alpha: 0.96, title: '저장 데이터 불러오기' });
      const slots = saveManager ? saveManager.listSlots() : [];
      slots.forEach((slot, idx) => {
        const sy = 214 + idx * 74;
        const meta = slot.meta;
        const selected = idx === this.continueIndex;
        const label = SLOT_LABELS[slot.slotId] || slot.slotId;
        if (!meta) {
          drawBevelButton(ctx, 340, sy, 600, 62, `${label}  —  빈 슬롯`, {
            selected,
            disabled: true,
            align: 'left',
            fontSize: 17,
          });
        } else {
          const clearedTag = meta.cleared ? ' ★CLEAR' : '';
          const titleLine = `${label} · ${meta.mapTitle || '에스텔리아'}${clearedTag}`;
          const sub = `${meta.leaderName || '카이엔'} Lv.${meta.leaderLevel || 1} · ${formatDuration(meta.playTimeSec)}`;
          drawBevelButton(ctx, 340, sy, 600, 62, titleLine, {
            selected,
            align: 'left',
            fontSize: 17,
            subLabel: sub,
          });
        }
      });
      drawBevelButton(ctx, 520, 526, 240, 44, '뒤로 (Esc)', { fontSize: 16 });
    } else if (this.titleModal === 'controls') {
      drawWindow(ctx, 290, 130, 700, 476, { alpha: 0.97, title: '조작 안내' });
      const rows = [
        ['필드 이동', '방향키 / WASD (Shift: 달리기)'],
        ['대화 · 조사 · 결정', 'Z / Enter / Space / 마우스 좌클릭'],
        ['메뉴 · 취소', 'X / Esc / 마우스 우클릭'],
        ['미니맵 토글', 'M 키 또는 우측 상단 [지도(M)] 버튼'],
        ['전술 전투', '그리드 타일 클릭 또는 방향키 커서, 배후(1.3x)/측면(1.15x) 공략'],
        ['S-Craft 필살기', 'CP 100 도달 시 [필살기] 커맨드로 전용 컷인 초필살기 발동'],
      ];
      rows.forEach(([k, v], i) => {
        const ry = 196 + i * 52;
        ctx.font = `bold 17px ${FONT_FAMILY}`;
        ctx.textAlign = 'left';
        drawTextShadow(ctx, k, 334, ry, THEME_COLORS.textGold);
        ctx.font = `16px ${FONT_FAMILY}`;
        drawTextShadow(ctx, v, 504, ry, '#eef3ff');
      });
      drawBevelButton(ctx, 520, 540, 240, 46, '닫기 (Esc / 클릭)', { selected: true, fontSize: 17 });
    }

    ctx.restore();
  }

  // ==================== FIELD HUD & MINIMAP ====================

  _syncFieldHudButtons(callbacks) {
    this.buttons.clear();
    this.buttons.register({
      id: 'hud_menu',
      x: 974,
      y: 74,
      w: 92,
      h: 28,
      onClick: () => {
        this._playSfx('confirm');
        callbacks?.onOpenMenu?.();
      },
    });
    this.buttons.register({
      id: 'hud_map',
      x: 1072,
      y: 74,
      w: 90,
      h: 28,
      onClick: () => {
        this._playSfx('cursor');
        this.showMinimap = !this.showMinimap;
      },
    });
    this.buttons.register({
      id: 'hud_mute',
      x: 1168,
      y: 74,
      w: 84,
      h: 28,
      onClick: () => {
        callbacks?.onToggleMute?.();
      },
    });
  }

  _drawSunCompassMedallion(ctx, cx, cy, r = 24, angle = 0) {
    if (!ctx) return;
    ctx.save();
    if (typeof ctx.beginPath === 'function' && typeof ctx.arc === 'function') {
      // Dark bronze rim & golden bezel
      ctx.beginPath();
      ctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
      ctx.fillStyle = THEME_COLORS.mahoganyDeep;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = '#331d12';
      ctx.fill();
      ctx.strokeStyle = THEME_COLORS.goldBright;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, r - 4, 0, Math.PI * 2);
      ctx.strokeStyle = THEME_COLORS.bronzeMid;
      ctx.lineWidth = 1;
      ctx.stroke();

      // 8-point golden sun-compass needles
      if (typeof ctx.moveTo === 'function' && typeof ctx.lineTo === 'function') {
        for (let i = 0; i < 8; i += 1) {
          const theta = angle * 0.15 + (i * Math.PI) / 4;
          const major = i % 2 === 0;
          const tipR = major ? r - 3 : r - 8;
          const sideR = major ? 4.2 : 2.6;
          const tx = cx + Math.cos(theta) * tipR;
          const ty = cy + Math.sin(theta) * tipR;
          const px1 = cx + Math.cos(theta + Math.PI / 2) * sideR;
          const py1 = cy + Math.sin(theta + Math.PI / 2) * sideR;
          const px2 = cx + Math.cos(theta - Math.PI / 2) * sideR;
          const py2 = cy + Math.sin(theta - Math.PI / 2) * sideR;

          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(px1, py1);
          ctx.lineTo(px2, py2);
          ctx.closePath();
          ctx.fillStyle = major
            ? (i === 6 ? THEME_COLORS.rubyBright : THEME_COLORS.goldHighlight)
            : THEME_COLORS.bronzeLip;
          ctx.fill();
        }
      }

      // Ruby core jewel
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = THEME_COLORS.rubyDark;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx - 0.5, cy - 0.5, 3, 0, Math.PI * 2);
      ctx.fillStyle = THEME_COLORS.rubyBright;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx - 1.3, cy - 1.3, 1.1, 0, Math.PI * 2);
      ctx.fillStyle = THEME_COLORS.rubySpec;
      ctx.fill();
    } else {
      ctx.fillStyle = THEME_COLORS.goldBright;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.fillStyle = THEME_COLORS.rubyBright;
      ctx.fillRect(cx - 4, cy - 4, 8, 8);
    }

    ctx.font = `bold 9px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawTextShadow(ctx, 'N', cx, cy - r + 5, THEME_COLORS.goldHighlight);
    ctx.restore();
  }

  updateFieldHud(arg0, arg1, arg2, arg3) {
    let input = arg0;
    let worldEngine = arg1;
    let gameState = arg2;
    let callbacks = arg3;
    if (typeof arg0 === 'number') {
      this.elapsed += arg0;
      input = arg1;
      worldEngine = arg2;
      gameState = arg3;
      callbacks = arguments[4] || {};
    }
    this._syncFieldHudButtons(callbacks || {});
    if (!input) return false;

    if (input.wasPressed?.('KeyM')) {
      this._playSfx('cursor');
      this.showMinimap = !this.showMinimap;
      return true;
    }

    if (input.mouse?.justClicked) {
      const hit = this.buttons.clickAt(input.mouse.x, input.mouse.y);
      if (hit) return true;
    }
    return false;
  }

  renderFieldHud(ctx, worldEngine, gameState, time = 0) {
    if (!ctx || !gameState) return;
    this._syncFieldHudButtons({});

    ctx.save();

    // Top-left: Ornate antique-bronze location & current story objective plaque
    const mapId = gameState.world?.mapId;
    const mapDef = worldEngine?.getMapForState?.(gameState) || worldEngine?.currentMap || MAPS?.[mapId];
    const mapName = mapDef?.name || mapId || '에스텔리아';

    drawWindow(ctx, 16, 14, 424, 86, { alpha: 0.92, cornerOrnaments: true });
    ctx.font = `bold 18px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    drawTextShadow(ctx, `✦ ${mapName}`, 32, 24, THEME_COLORS.textGold);

    ctx.font = `13px ${FONT_FAMILY}`;
    const objLines = wrapKoreanText(ctx, `목표: ${getObjectiveText(gameState)}`, 390);
    objLines.slice(0, 2).forEach((line, i) => {
      drawTextShadow(ctx, line, 32, 50 + i * 18, THEME_COLORS.textPrimary);
    });

    // Top-right: Golden Sun-Compass Medallion + Crimson-Framed Gold (G) & Party Mini-Strip
    drawWindow(ctx, 820, 14, 444, 98, { alpha: 0.92, cornerOrnaments: true });
    this._drawSunCompassMedallion(ctx, 856, 46, 22, time || this.elapsed);

    const party = Array.isArray(gameState.party) ? gameState.party : [];
    party.slice(0, 4).forEach((hero, idx) => {
      const totals = computeHeroTotalStats(hero, ITEMS || {});
      const hx = 890 + idx * 91;
      const hy = 22;
      ctx.font = `bold 11px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawTextShadow(ctx, `${hero.name} L${hero.level}`, hx, hy, THEME_COLORS.textPrimary);
      drawBar(ctx, hx, hy + 15, 86, 9, (hero.hp ?? 0) / Math.max(1, totals.maxHp), THEME_COLORS.hpFill);
      drawBar(ctx, hx, hy + 27, 86, 7, (hero.mp ?? 0) / Math.max(1, totals.maxMp), THEME_COLORS.mpFill);
    });

    drawBadgePill(ctx, 830, 74, 136, 28, `${gameState.gold ?? 0} G`, {
      bgTop: '#6b1d26',
      bgBot: '#2e0b11',
      borderColor: THEME_COLORS.goldBright,
      textColor: THEME_COLORS.goldHighlight,
      fontSize: 14,
      align: 'center',
    });

    const muted = Boolean(this.soundEngine?.isMuted?.());
    drawBevelButton(ctx, 974, 74, 92, 28, '메뉴(Esc)', { fontSize: 12 });
    drawBevelButton(ctx, 1072, 74, 90, 28, '지도(M)', { selected: this.showMinimap, fontSize: 12 });
    drawBevelButton(ctx, 1168, 74, 84, 28, muted ? '음소거됨' : '음소거', {
      accent: muted ? '#6b1d26' : null,
      fontSize: 12,
    });

    if (this.showMinimap) {
      this._renderMinimap(ctx, worldEngine, gameState, mapDef, time);
    }

    ctx.restore();
  }

  _renderMinimap(ctx, worldEngine, gameState, mapDef, time) {
    const mx = 894;
    const my = 122;
    const mw = 370;
    const mh = 290;

    drawWindow(ctx, mx, my, mw, mh, { alpha: 0.88, title: '지역 미니맵 (M)' });

    const grid = mapDef?.tiles || mapDef?.grid || mapDef?.layout;
    const cols = mapDef?.width || mapDef?.cols || (Array.isArray(grid?.[0]) ? grid[0].length : (typeof grid?.[0] === 'string' ? grid[0].length : 30));
    const rows = mapDef?.height || mapDef?.rows || (Array.isArray(grid) ? grid.length : 22);

    const areaX = mx + 18;
    const areaY = my + 38;
    const areaW = mw - 36;
    const areaH = mh - 76;
    const cellW = areaW / Math.max(1, cols);
    const cellH = areaH / Math.max(1, rows);

    ctx.fillStyle = '#140b09';
    ctx.fillRect(areaX, areaY, areaW, areaH);

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        let walkable = true;
        let isWater = false;
        if (worldEngine && typeof worldEngine.isTileSolid === 'function') {
          walkable = !worldEngine.isTileSolid(gameState, mapDef, c, r);
          if (mapDef?.ground?.[r]?.[c] === 'water') {
            isWater = true;
          }
        } else if (worldEngine && typeof worldEngine.isTileWalkable === 'function') {
          walkable = worldEngine.isTileWalkable(c, r);
        } else if (mapDef?.collision?.[r]) {
          walkable = !mapDef.collision[r][c];
          if (mapDef?.ground?.[r]?.[c] === 'water') {
            isWater = true;
          }
        } else if (grid && grid[r]) {
          const cell = grid[r][c];
          if (cell === 1 || cell === '#' || cell === 'W' || cell === 'wall' || cell === 'tree' || cell === 'rock') {
            walkable = false;
          } else if (cell === '~' || cell === 'water' || cell === 2) {
            walkable = false;
            isWater = true;
          }
        }
        ctx.fillStyle = isWater ? '#24587a' : walkable ? '#6e563d' : '#2a1a13';
        ctx.fillRect(areaX + c * cellW, areaY + r * cellH, Math.ceil(cellW), Math.ceil(cellH));
      }
    }

    const toMiniPos = (tx, ty) => ({
      x: areaX + (tx + 0.5) * cellW,
      y: areaY + (ty + 0.5) * cellH,
    });

    // Portals
    const portals = mapDef?.portals || [];
    portals.forEach((p) => {
      const pos = toMiniPos(p.x ?? p.tx ?? 0, p.y ?? p.ty ?? 0);
      ctx.fillStyle = '#5ee8ff';
      ctx.fillRect(pos.x - 3, pos.y - 3, 6, 6);
    });

    // Chests
    const chests = mapDef?.chests || [];
    const opened = gameState.world?.openedChests || {};
    chests.forEach((ch) => {
      const isOpened = Boolean(opened[ch.id]);
      const pos = toMiniPos(ch.x ?? ch.tx ?? 0, ch.y ?? ch.ty ?? 0);
      ctx.fillStyle = isOpened ? '#6e6844' : '#ffe066';
      ctx.fillRect(pos.x - 3, pos.y - 3, 6, 6);
    });

    // NPCs
    const npcs = worldEngine?.npcs || mapDef?.npcs || [];
    npcs.forEach((npc) => {
      const tx = npc.tx ?? Math.floor((npc.x ?? 0) / TILE_SIZE);
      const ty = npc.ty ?? Math.floor((npc.y ?? 0) / TILE_SIZE);
      const pos = toMiniPos(tx, ty);
      ctx.fillStyle = '#62f295';
      ctx.fillRect(pos.x - 2.5, pos.y - 2.5, 5, 5);
    });

    // Enemies
    const enemies = worldEngine?.getActiveSymbols?.(gameState) || worldEngine?.enemies || worldEngine?.enemySymbols || mapDef?.symbols || mapDef?.enemies || [];
    const defeated = gameState.world?.defeatedSymbols || {};
    enemies.forEach((en) => {
      if (en.defeated || defeated[en.id]) return;
      const tx = en.tx ?? (en.x >= cols ? Math.floor(en.x / TILE_SIZE) : (en.x ?? 0));
      const ty = en.ty ?? (en.y >= rows ? Math.floor(en.y / TILE_SIZE) : (en.y ?? 0));
      const pos = toMiniPos(tx, ty);
      ctx.fillStyle = '#ff546b';
      ctx.fillRect(pos.x - 3, pos.y - 3, 6, 6);
    });

    // Player pulsing marker
    const ptx = (gameState.world?.x ?? 0) / TILE_SIZE;
    const pty = (gameState.world?.y ?? 0) / TILE_SIZE;
    const pPos = toMiniPos(ptx, pty);
    const pulse = 3.5 + Math.sin((time || this.elapsed) * 7) * 1.2;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(pPos.x - pulse, pPos.y - pulse, pulse * 2, pulse * 2);
    ctx.strokeStyle = '#ffd447';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pPos.x - pulse, pPos.y - pulse, pulse * 2, pulse * 2);

    ctx.font = `11px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const legendItems = [
      ['#ffffff', '플레이어'],
      ['#62f295', 'NPC'],
      ['#ff546b', '적'],
      ['#ffe066', '상자'],
      ['#5ee8ff', '포탈'],
    ];
    let lx = mx + 20;
    const ly = my + mh - 20;
    legendItems.forEach(([swatch, lbl]) => {
      ctx.fillStyle = swatch;
      ctx.fillRect(lx, ly - 4, 8, 8);
      drawTextShadow(ctx, lbl, lx + 11, ly, THEME_COLORS.textPrimary);
      lx += lbl.length * 11 + 22;
    });
  }

  // ==================== PAUSE MENU ====================

  _getInventoryEntries(gameState) {
    const inv = gameState?.inventory || {};
    return Object.entries(inv)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => ({ id, qty, def: ITEMS?.[id] || { id, name: id, description: '' } }));
  }

  _getEquippableCandidates(gameState, hero, slot) {
    const inv = gameState?.inventory || {};
    const list = [];
    if (hero?.equipment?.[slot]) {
      list.push({ id: null, name: '[장비 해제]', qty: 1, isUnequip: true });
    }
    for (const [id, qty] of Object.entries(inv)) {
      if (!qty || qty <= 0) continue;
      const def = ITEMS?.[id];
      if (!def || getItemSlot(def) !== slot) continue;
      if (!canHeroEquip(hero, def)) continue;
      list.push({ ...def, id, qty });
    }
    return list;
  }

  _equipCandidate(gameState, hero, slot, candidate) {
    if (!gameState || !hero) return;
    if (!hero.equipment) hero.equipment = { weapon: null, armor: null, accessory: null };
    if (!gameState.inventory) gameState.inventory = {};

    const prevId = hero.equipment[slot];
    if (prevId) {
      gameState.inventory[prevId] = (gameState.inventory[prevId] || 0) + 1;
    }

    if (!candidate || candidate.isUnequip) {
      hero.equipment[slot] = null;
    } else {
      hero.equipment[slot] = candidate.id;
      gameState.inventory[candidate.id] = Math.max(0, (gameState.inventory[candidate.id] || 0) - 1);
      if (gameState.inventory[candidate.id] === 0) delete gameState.inventory[candidate.id];
    }

    const totals = computeHeroTotalStats(hero, ITEMS || {});
    hero.hp = Math.min(hero.hp, totals.maxHp);
    hero.mp = Math.min(hero.mp, totals.maxMp);
    this._playSfx('switch');
  }

  _useFieldItem(gameState, entry, targetHero) {
    if (!gameState || !entry || !targetHero) return false;
    const def = entry.def;
    if (!isConsumableItem(def)) return false;

    const totals = computeHeroTotalStats(targetHero, ITEMS || {});
    const isRevive = Boolean(def.revive || def.effect?.revive);
    if (targetHero.hp <= 0 && !isRevive) {
      this._playSfx('cancel');
      return false;
    }

    const healHp = def.healHp ?? def.effect?.healHp ?? 0;
    const healMp = def.healMp ?? def.effect?.healMp ?? 0;
    if (isRevive && targetHero.hp <= 0) {
      const ratio = def.reviveRatio ?? def.effect?.healRatio ?? 0.5;
      targetHero.hp = Math.max(1, Math.round(totals.maxHp * ratio));
    } else if (healHp > 0) {
      targetHero.hp = Math.min(totals.maxHp, targetHero.hp + healHp);
    }
    if (healMp > 0) {
      targetHero.mp = Math.min(totals.maxMp, targetHero.mp + healMp);
    }

    gameState.inventory[entry.id] = Math.max(0, (gameState.inventory[entry.id] || 0) - 1);
    if (gameState.inventory[entry.id] === 0) delete gameState.inventory[entry.id];
    this._playSfx('heal');
    this._showToast(`${targetHero.name}에게 ${def.name} 사용!`);
    return true;
  }

  _syncPauseButtons(gameState, saveManager, callbacks) {
    this.buttons.clear();
    const party = gameState?.party || [];

    PAUSE_TABS.forEach((tab, idx) => {
      this.buttons.register({
        id: `pause_tab_${tab.id}`,
        x: 34 + idx * 212,
        y: 28,
        w: 202,
        h: 42,
        data: { type: 'tab', idx },
        onClick: () => {
          this._playSfx('cursor');
          this.tabIndex = idx;
          this.equipPickerOpen = false;
          this.itemTargetMode = false;
        },
      });
    });

    this.buttons.register({
      id: 'pause_close',
      x: 1112,
      y: 28,
      w: 134,
      h: 42,
      onClick: () => {
        this._playSfx('cancel');
        callbacks?.onClose?.();
      },
    });

    const activeTab = PAUSE_TABS[this.tabIndex]?.id;

    if (activeTab === 'status' || activeTab === 'skills') {
      party.forEach((hero, idx) => {
        this.buttons.register({
          id: `pause_hero_${idx}`,
          x: 42,
          y: 102 + idx * 116,
          w: 266,
          h: 104,
          data: { type: 'hero', idx },
          onClick: () => {
            this._playSfx('cursor');
            this.heroIndex = idx;
            this.equipPickerOpen = false;
            this.skillIndex = 0;
          },
        });
      });
    }

    if (activeTab === 'status') {
      EQUIPMENT_SLOTS.forEach((slot, idx) => {
        this.buttons.register({
          id: `pause_slot_${slot}`,
          x: 696,
          y: 134 + idx * 54,
          w: 536,
          h: 44,
          data: { type: 'slot', idx },
          onClick: () => {
            this._playSfx('confirm');
            this.slotIndex = idx;
            this.equipPickerOpen = true;
            this.equipPickIndex = 0;
          },
        });
      });

      if (this.equipPickerOpen) {
        const hero = party[this.heroIndex];
        const slot = EQUIPMENT_SLOTS[this.slotIndex];
        const candidates = this._getEquippableCandidates(gameState, hero, slot);
        candidates.slice(0, 6).forEach((cand, idx) => {
          this.buttons.register({
            id: `pause_equip_cand_${idx}`,
            x: 696,
            y: 344 + idx * 48,
            w: 536,
            h: 42,
            data: { type: 'equip_cand', idx, cand },
            onClick: () => {
              this.equipPickIndex = idx;
              this._equipCandidate(gameState, hero, slot, cand);
              this.equipPickerOpen = false;
            },
          });
        });
      }
    } else if (activeTab === 'items') {
      const items = this._getInventoryEntries(gameState);
      items.slice(0, 10).forEach((entry, idx) => {
        this.buttons.register({
          id: `pause_item_${idx}`,
          x: 44,
          y: 106 + idx * 50,
          w: 636,
          h: 44,
          data: { type: 'item', idx, entry },
          onClick: () => {
            this.itemIndex = idx;
            if (isConsumableItem(entry.def)) {
              this._playSfx('confirm');
              this.itemTargetMode = true;
              this.itemTargetIndex = 0;
            }
          },
        });
      });

      if (this.itemTargetMode) {
        const entry = items[this.itemIndex];
        party.forEach((hero, idx) => {
          this.buttons.register({
            id: `pause_item_target_${idx}`,
            x: 710,
            y: 320 + idx * 62,
            w: 516,
            h: 54,
            data: { type: 'item_target', idx },
            onClick: () => {
              this.itemTargetIndex = idx;
              this._useFieldItem(gameState, entry, hero);
              if (!gameState.inventory?.[entry?.id]) {
                this.itemTargetMode = false;
              }
            },
          });
        });
      }
    } else if (activeTab === 'save') {
      const slots = saveManager ? saveManager.listSlots() : [];
      slots.forEach((slot, idx) => {
        const sy = 122 + idx * 124;
        const isManual = slot.slotId !== SAVE_SLOTS.AUTO;
        if (isManual) {
          this.buttons.register({
            id: `pause_save_btn_${idx}`,
            x: 880,
            y: sy + 24,
            w: 158,
            h: 46,
            data: { type: 'save_btn', idx },
            onClick: () => {
              this.saveIndex = idx;
              const mapName = MAPS?.[gameState?.world?.mapId]?.name || '';
              if (callbacks?.onSave) callbacks.onSave(slot.slotId);
              else saveManager?.save(slot.slotId, gameState, mapName);
              this._playSfx('confirm');
              this._showToast(`${SLOT_LABELS[slot.slotId]}에 저장되었습니다!`);
            },
          });
        }
        this.buttons.register({
          id: `pause_load_btn_${idx}`,
          x: 1054,
          y: sy + 24,
          w: 158,
          h: 46,
          disabled: !slot.meta,
          data: { type: 'load_btn', idx },
          onClick: () => {
            if (!slot.meta) return;
            this.saveIndex = idx;
            this._playSfx('confirm');
            callbacks?.onLoadGame?.(slot.slotId);
          },
        });
      });
    }
  }

  updatePauseMenu(dt, input, gameState, saveManager, callbacks = {}) {
    this.elapsed += dt || 0;
    this._tickToast(dt);
    this._syncPauseButtons(gameState, saveManager, callbacks);
    if (!input || !gameState) return;

    const mx = input.mouse?.x ?? -1;
    const my = input.mouse?.y ?? -1;
    if (input.mouse?.inside) {
      const hit = this.buttons.hitTest(mx, my, false);
      if (hit?.data?.type === 'equip_cand') this.equipPickIndex = hit.data.idx;
      if (hit?.data?.type === 'item') this.itemIndex = hit.data.idx;
      if (hit?.data?.type === 'item_target') this.itemTargetIndex = hit.data.idx;
    }

    if (input.mouse?.justClicked) {
      this.buttons.clickAt(mx, my);
      return;
    }

    if (input.mouse?.justRightClicked || input.isCancelPressed?.()) {
      if (this.equipPickerOpen) {
        this._playSfx('cancel');
        this.equipPickerOpen = false;
        return;
      }
      if (this.itemTargetMode) {
        this._playSfx('cancel');
        this.itemTargetMode = false;
        return;
      }
      this._playSfx('cancel');
      callbacks?.onClose?.();
      return;
    }

    if (input.wasPressed?.('KeyQ')) {
      this.tabIndex = (this.tabIndex - 1 + PAUSE_TABS.length) % PAUSE_TABS.length;
      this.equipPickerOpen = false;
      this.itemTargetMode = false;
      this._playSfx('cursor');
      return;
    }
    if (input.wasPressed?.('KeyE')) {
      this.tabIndex = (this.tabIndex + 1) % PAUSE_TABS.length;
      this.equipPickerOpen = false;
      this.itemTargetMode = false;
      this._playSfx('cursor');
      return;
    }

    const dir = input.getDirPressed?.();
    const activeTab = PAUSE_TABS[this.tabIndex]?.id;
    const party = gameState.party || [];

    // Left/Right switches top tab unless inside an inner modal
    if ((dir === 'left' || dir === 'right') && !this.equipPickerOpen && !this.itemTargetMode) {
      if (activeTab === 'save') {
        this.saveActionMode = this.saveActionMode === 0 ? 1 : 0;
        this._playSfx('cursor');
        return;
      }
      this.tabIndex = dir === 'left'
        ? (this.tabIndex - 1 + PAUSE_TABS.length) % PAUSE_TABS.length
        : (this.tabIndex + 1) % PAUSE_TABS.length;
      this._playSfx('cursor');
      return;
    }

    if (activeTab === 'status') {
      const hero = party[this.heroIndex];
      const slot = EQUIPMENT_SLOTS[this.slotIndex];
      if (this.equipPickerOpen) {
        const candidates = this._getEquippableCandidates(gameState, hero, slot);
        if (candidates.length > 0) {
          if (dir === 'up') {
            this.equipPickIndex = (this.equipPickIndex - 1 + candidates.length) % candidates.length;
            this._playSfx('cursor');
          } else if (dir === 'down') {
            this.equipPickIndex = (this.equipPickIndex + 1) % candidates.length;
            this._playSfx('cursor');
          } else if (input.isConfirmPressed?.()) {
            this._equipCandidate(gameState, hero, slot, candidates[this.equipPickIndex]);
            this.equipPickerOpen = false;
          }
        }
      } else {
        if (dir === 'up') {
          this.slotIndex = (this.slotIndex - 1 + EQUIPMENT_SLOTS.length) % EQUIPMENT_SLOTS.length;
          this._playSfx('cursor');
        } else if (dir === 'down') {
          this.slotIndex = (this.slotIndex + 1) % EQUIPMENT_SLOTS.length;
          this._playSfx('cursor');
        } else if (input.isConfirmPressed?.()) {
          this.equipPickerOpen = true;
          this.equipPickIndex = 0;
          this._playSfx('confirm');
        }
      }
    } else if (activeTab === 'items') {
      const items = this._getInventoryEntries(gameState);
      if (this.itemTargetMode) {
        if (dir === 'up' && party.length > 0) {
          this.itemTargetIndex = (this.itemTargetIndex - 1 + party.length) % party.length;
          this._playSfx('cursor');
        } else if (dir === 'down' && party.length > 0) {
          this.itemTargetIndex = (this.itemTargetIndex + 1) % party.length;
          this._playSfx('cursor');
        } else if (input.isConfirmPressed?.()) {
          const entry = items[this.itemIndex];
          this._useFieldItem(gameState, entry, party[this.itemTargetIndex]);
          if (!gameState.inventory?.[entry?.id]) this.itemTargetMode = false;
        }
      } else if (items.length > 0) {
        if (dir === 'up') {
          this.itemIndex = (this.itemIndex - 1 + items.length) % items.length;
          this._playSfx('cursor');
        } else if (dir === 'down') {
          this.itemIndex = (this.itemIndex + 1) % items.length;
          this._playSfx('cursor');
        } else if (input.isConfirmPressed?.()) {
          const entry = items[this.itemIndex];
          if (entry && isConsumableItem(entry.def)) {
            this.itemTargetMode = true;
            this.itemTargetIndex = 0;
            this._playSfx('confirm');
          }
        }
      }
    } else if (activeTab === 'skills') {
      if (dir === 'up' && party.length > 0) {
        this.heroIndex = (this.heroIndex - 1 + party.length) % party.length;
        this._playSfx('cursor');
      } else if (dir === 'down' && party.length > 0) {
        this.heroIndex = (this.heroIndex + 1) % party.length;
        this._playSfx('cursor');
      }
    } else if (activeTab === 'quests') {
      const quests = getAllQuests();
      if (quests.length > 0) {
        if (dir === 'up') {
          this.questIndex = (this.questIndex - 1 + quests.length) % quests.length;
          this._playSfx('cursor');
        } else if (dir === 'down') {
          this.questIndex = (this.questIndex + 1) % quests.length;
          this._playSfx('cursor');
        }
      }
    } else if (activeTab === 'save') {
      const slots = saveManager ? saveManager.listSlots() : [];
      if (slots.length > 0) {
        if (dir === 'up') {
          this.saveIndex = (this.saveIndex - 1 + slots.length) % slots.length;
          this._playSfx('cursor');
        } else if (dir === 'down') {
          this.saveIndex = (this.saveIndex + 1) % slots.length;
          this._playSfx('cursor');
        } else if (input.isConfirmPressed?.()) {
          const slot = slots[this.saveIndex];
          if (!slot) return;
          const isManual = slot.slotId !== SAVE_SLOTS.AUTO;
          if (this.saveActionMode === 0 && isManual) {
            const mapName = MAPS?.[gameState?.world?.mapId]?.name || '';
            if (callbacks?.onSave) callbacks.onSave(slot.slotId);
            else saveManager?.save(slot.slotId, gameState, mapName);
            this._playSfx('confirm');
            this._showToast(`${SLOT_LABELS[slot.slotId]}에 저장되었습니다!`);
          } else if (slot.meta) {
            this._playSfx('confirm');
            callbacks?.onLoadGame?.(slot.slotId);
          } else {
            this._playSfx('cancel');
          }
        }
      }
    }
  }

  renderPauseMenu(ctx, gameState, saveManager, renderer = null) {
    if (!ctx || !gameState) return;
    this._syncPauseButtons(gameState, saveManager, {});

    ctx.save();
    ctx.fillStyle = 'rgba(10, 4, 3, 0.76)';
    ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);

    // Top tab bar
    drawWindow(ctx, 18, 16, 1244, 66, { alpha: 0.96, cornerOrnaments: false });
    PAUSE_TABS.forEach((tab, idx) => {
      drawBevelButton(ctx, 34 + idx * 212, 28, 202, 42, tab.label, {
        selected: idx === this.tabIndex,
        fontSize: 17,
      });
    });
    drawBevelButton(ctx, 1112, 28, 134, 42, '닫기 (Esc)', {
      accent: '#631d25',
      fontSize: 15,
    });

    const activeTab = PAUSE_TABS[this.tabIndex]?.id;
    const party = gameState.party || [];

    if (activeTab === 'status') {
      this._renderStatusEquipTab(ctx, gameState, party, renderer);
    } else if (activeTab === 'items') {
      this._renderItemsTab(ctx, gameState, party, renderer);
    } else if (activeTab === 'skills') {
      this._renderSkillsTab(ctx, party, renderer);
    } else if (activeTab === 'quests') {
      this._renderQuestsTab(ctx, gameState, renderer);
    } else if (activeTab === 'save') {
      this._renderSaveTab(ctx, gameState, saveManager);
    }

    if (this.toastText) {
      drawBadgePill(ctx, 430, 654, 420, 40, this.toastText, {
        bgTop: '#1f5438',
        bgBot: '#103020',
        borderColor: THEME_COLORS.positive,
        textColor: '#ffffff',
        fontSize: 16,
      });
    }

    ctx.restore();
  }

  _renderStatusEquipTab(ctx, gameState, party, renderer) {
    // Left: party list
    drawWindow(ctx, 18, 92, 314, 558, { alpha: 0.95 });
    party.slice(0, 4).forEach((hero, idx) => {
      const hy = 102 + idx * 116;
      const sel = idx === this.heroIndex;
      drawWindow(ctx, 36, hy, 278, 104, {
        alpha: 0.95,
        borderInner: sel ? '#ffe394' : '#8c6636',
        cornerOrnaments: false,
      });
      const portrait = resolvePortrait(renderer, hero.portraitId || hero.id);
      drawPortraitBox(ctx, portrait, 48, hy + 14, 76, hero.name, THEME_COLORS.goldBright);

      const totals = computeHeroTotalStats(hero, ITEMS || {});
      const cp = hero.cp ?? 0;
      const maxCp = hero.maxCp ?? 200;
      ctx.font = `bold 17px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawTextShadow(ctx, `${hero.name} Lv.${hero.level}`, 136, hy + 12, sel ? THEME_COLORS.goldHighlight : THEME_COLORS.textPrimary);
      drawBar(ctx, 136, hy + 38, 162, 16, (hero.hp ?? 0) / Math.max(1, totals.maxHp), THEME_COLORS.hpFill, '#120a08', `HP ${hero.hp}/${totals.maxHp}`);
      drawBar(ctx, 136, hy + 58, 162, 14, (hero.mp ?? 0) / Math.max(1, totals.maxMp), THEME_COLORS.mpFill, '#120a08', `MP ${hero.mp}/${totals.maxMp}`);
      drawBar(ctx, 136, hy + 76, 162, 13, cp / Math.max(1, maxCp), cp >= 100 ? THEME_COLORS.cpFull : THEME_COLORS.cpFill, '#120a08', `CP ${cp}/${maxCp}`);
    });

    ctx.font = `bold 16px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    drawTextShadow(ctx, `소지금: ${gameState.gold ?? 0} G`, 42, 588, THEME_COLORS.goldHighlight);
    ctx.font = `14px ${FONT_FAMILY}`;
    drawTextShadow(ctx, `플레이 시간: ${formatDuration(gameState.playTimeSec)}`, 42, 616, THEME_COLORS.textMuted);

    const hero = party[this.heroIndex];
    if (!hero) return;
    const totals = computeHeroTotalStats(hero, ITEMS || {});

    // Center: detailed stats
    drawWindow(ctx, 344, 92, 326, 558, { alpha: 0.95, filigree: true, title: `${hero.name} 능력치` });
    ctx.font = `15px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    drawTextShadow(ctx, `${hero.title || ''} · ${hero.role || ''}`, 366, 136, THEME_COLORS.textGold);

    const needXp = nextLevelXp(hero.level);
    drawBar(ctx, 366, 166, 282, 18, (hero.xp || 0) / Math.max(1, needXp), '#a072e8', '#120a08', `EXP ${hero.xp || 0} / ${needXp}`);

    const statRows = [
      ['최대 HP', totals.maxHp],
      ['최대 MP', totals.maxMp],
      ['공격력 ATK', totals.atk],
      ['방어력 DEF', totals.def],
      ['마력 MAG', totals.mag],
      ['속도 SPD', totals.spd],
      ['치명타 CRIT', `${Math.round(totals.crit * 100)}%`],
      ['회피 EVA', `${Math.round(totals.eva * 100)}%`],
      ['이동력 MOV', totals.mov],
      ['사거리 RNG', `${totals.minRng}~${totals.rng}`],
    ];
    statRows.forEach(([k, v], i) => {
      const sy = 204 + i * 38;
      ctx.font = `16px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      drawTextShadow(ctx, k, 368, sy, THEME_COLORS.textMuted);
      ctx.font = `bold 17px ${FONT_FAMILY}`;
      ctx.textAlign = 'right';
      drawTextShadow(ctx, String(v), 644, sy, THEME_COLORS.textPrimary);
    });

    // Right: equipment slots & live stat delta preview
    drawWindow(ctx, 682, 92, 580, 558, { alpha: 0.95, filigree: true, title: '장비 장착 & 능력 변화' });
    EQUIPMENT_SLOTS.forEach((slot, idx) => {
      const itemId = hero.equipment?.[slot];
      const itemDef = itemId ? ITEMS?.[itemId] : null;
      const isSel = idx === this.slotIndex;
      drawBevelButton(
        ctx,
        696,
        134 + idx * 54,
        536,
        44,
        `${EQUIP_SLOT_LABELS[slot]}: ${itemDef?.name || '없음'}`,
        {
          selected: !this.equipPickerOpen && isSel,
          align: 'left',
          fontSize: 16,
          subLabel: isSel ? '변경 ▶' : '',
          ...(itemDef ? itemIconOptions(renderer, itemDef) : { showIconSlot: true }),
        },
      );
    });

    const selectedSlot = EQUIPMENT_SLOTS[this.slotIndex];
    const candidates = this._getEquippableCandidates(gameState, hero, selectedSlot);

    ctx.font = `bold 15px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    drawTextShadow(
      ctx,
      this.equipPickerOpen
        ? `${EQUIP_SLOT_LABELS[selectedSlot]} 교체 선택 (Enter/클릭)`
        : `${EQUIP_SLOT_LABELS[selectedSlot]} 교체 가능 장비 (${Math.max(0, candidates.length - (hero.equipment?.[selectedSlot] ? 1 : 0))}종)`,
      700,
      314,
      THEME_COLORS.textGold,
    );

    if (candidates.length === 0) {
      ctx.font = `15px ${FONT_FAMILY}`;
      drawTextShadow(ctx, '장착 가능한 장비가 소지품에 없습니다.', 704, 360, THEME_COLORS.textMuted);
    } else {
      candidates.slice(0, 6).forEach((cand, idx) => {
        const isSel = this.equipPickerOpen && idx === this.equipPickIndex;
        const deltas = computeEquipStatDeltas(hero, selectedSlot, cand.isUnequip ? null : cand);
        const deltaStr = deltas.map((d) => `${d.diff > 0 ? '+' : ''}${d.diff} ${d.label}`).join(' ');
        const deltaColor = deltas.some((d) => d.diff > 0)
          ? THEME_COLORS.positive
          : deltas.some((d) => d.diff < 0)
            ? THEME_COLORS.negative
            : THEME_COLORS.textMuted;

        drawBevelButton(
          ctx,
          696,
          344 + idx * 48,
          536,
          42,
          cand.isUnequip ? cand.name : `${cand.name} (×${cand.qty})`,
          {
            selected: isSel,
            align: 'left',
            fontSize: 15,
            subLabel: deltaStr || '변화 없음',
            subColor: deltaColor,
            ...(cand.isUnequip ? {} : itemIconOptions(renderer, ITEMS?.[cand.id] || cand)),
          },
        );
      });
    }
  }

  _renderItemsTab(ctx, gameState, party, renderer = null) {
    drawWindow(ctx, 18, 92, 676, 558, { alpha: 0.95, title: '소지품 목록' });
    const items = this._getInventoryEntries(gameState);
    if (items.length === 0) {
      ctx.font = `17px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      drawTextShadow(ctx, '소지한 아이템이 없습니다.', 356, 300, THEME_COLORS.textMuted);
    } else {
      items.slice(0, 10).forEach((entry, idx) => {
        const usable = isConsumableItem(entry.def);
        drawBevelButton(ctx, 44, 106 + idx * 50, 636, 44, entry.def.name || entry.id, {
          selected: !this.itemTargetMode && idx === this.itemIndex,
          align: 'left',
          fontSize: 16,
          subLabel: `${usable ? '[사용가능] ' : ''}×${entry.qty}`,
          subColor: usable ? THEME_COLORS.positive : THEME_COLORS.textGold,
          ...itemIconOptions(renderer, entry.def),
        });
      });
    }

    const selected = items[this.itemIndex];
    drawWindow(ctx, 706, 92, 556, 558, { alpha: 0.95, filigree: true, title: '아이템 상세 & 사용' });
    if (selected) {
      drawItemIconBox(ctx, resolveItemIcon(renderer, selected.id), 728, 122, 76, {
        borderColor: getItemAccentColor(selected.def),
      });
      ctx.font = `bold 20px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawTextShadow(ctx, selected.def.name || selected.id, 820, 126, THEME_COLORS.goldHighlight);
      ctx.font = `14px ${FONT_FAMILY}`;
      const priceTag = selected.def.sellPrice ? ` · 판매가 ${selected.def.sellPrice} G` : '';
      drawTextShadow(ctx, `${itemTypeLabel(selected.def)} · 보유 ×${selected.qty}${priceTag}`, 820, 156, THEME_COLORS.textMuted);
      ctx.font = `16px ${FONT_FAMILY}`;
      const lines = wrapKoreanText(ctx, selected.def.desc || selected.def.description || '모험에 도움이 되는 물품입니다.', 420);
      lines.slice(0, 3).forEach((line, i) => {
        drawTextShadow(ctx, line, 820, 180 + i * 24, THEME_COLORS.textPrimary);
      });
      const statLine = formatItemStatsSummary(selected.def);
      if (statLine) {
        ctx.font = `bold 15px ${FONT_FAMILY}`;
        drawTextShadow(ctx, statLine, 728, 256, THEME_COLORS.positive);
      }

      if (this.itemTargetMode) {
        ctx.font = `bold 16px ${FONT_FAMILY}`;
        drawTextShadow(ctx, '사용할 대상을 선택하세요:', 728, 286, THEME_COLORS.positive);
        party.forEach((hero, idx) => {
          const totals = computeHeroTotalStats(hero, ITEMS || {});
          drawBevelButton(
            ctx,
            710,
            320 + idx * 62,
            516,
            54,
            `${hero.name} (Lv.${hero.level})`,
            {
              selected: idx === this.itemTargetIndex,
              align: 'left',
              fontSize: 16,
              subLabel: `HP ${hero.hp}/${totals.maxHp} · MP ${hero.mp}/${totals.maxMp}`,
            },
          );
        });
      }
    }
  }

  _renderSkillsTab(ctx, party, renderer) {
    drawWindow(ctx, 18, 92, 314, 558, { alpha: 0.95 });
    party.slice(0, 4).forEach((hero, idx) => {
      const hy = 102 + idx * 116;
      const sel = idx === this.heroIndex;
      drawWindow(ctx, 36, hy, 278, 104, {
        alpha: 0.95,
        borderInner: sel ? '#ffe394' : '#8c6636',
        cornerOrnaments: false,
      });
      const portrait = resolvePortrait(renderer, hero.portraitId || hero.id);
      drawPortraitBox(ctx, portrait, 48, hy + 14, 76, hero.name, THEME_COLORS.goldBright);
      const cp = hero.cp ?? 0;
      const maxCp = hero.maxCp ?? 200;
      ctx.font = `bold 17px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawTextShadow(ctx, `${hero.name} Lv.${hero.level}`, 136, hy + 18, sel ? THEME_COLORS.goldHighlight : THEME_COLORS.textPrimary);
      ctx.font = `14px ${FONT_FAMILY}`;
      drawTextShadow(ctx, hero.role || '', 136, hy + 46, THEME_COLORS.textMuted);
      drawBar(ctx, 136, hy + 72, 162, 14, cp / Math.max(1, maxCp), cp >= 100 ? THEME_COLORS.cpFull : THEME_COLORS.cpFill, '#120a08', `CP ${cp}/${maxCp}`);
    });

    const hero = party[this.heroIndex];
    drawWindow(ctx, 344, 92, 918, 558, { alpha: 0.95, filigree: true, title: `${hero?.name || ''} 기술 · 마법 · S-Craft` });
    if (!hero) return;

    const allSkills = [...(hero.skills || [])];
    if (hero.sCraftId && !allSkills.includes(hero.sCraftId)) allSkills.push(hero.sCraftId);

    allSkills.slice(0, 7).forEach((sid, idx) => {
      const sk = SKILLS?.[sid];
      if (!sk) return;
      const sy = 136 + idx * 68;
      const isSCraft = sid === hero.sCraftId || sk.isSCraft || sk.category === 'scraft';
      const costStr = sk.mpCost ? `MP ${sk.mpCost}` : `CP ${sk.cpCost ?? 100}`;
      const baseDesc = sk.desc || sk.description || '';
      const descStr = isSCraft && !baseDesc.includes('오버차지')
        ? `${baseDesc} (CP 100~200 오버차지 시 최대 +50% 위력)`
        : baseDesc;

      drawWindow(ctx, 364, sy, 878, 58, {
        alpha: 0.88,
        borderInner: isSCraft ? '#ffcf56' : '#8c6636',
        cornerOrnaments: false,
      });
      ctx.font = `bold 17px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      drawTextShadow(ctx, `${isSCraft ? '★ [S-Craft] ' : ''}${sk.name}`, 382, sy + 12, isSCraft ? '#ffe680' : THEME_COLORS.textPrimary);
      ctx.textAlign = 'right';
      drawTextShadow(ctx, `${costStr} · 범위 ${sk.shape || sk.aoeShape || 'single'}`, 1224, sy + 12, THEME_COLORS.textGold);
      ctx.font = `14px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      drawTextShadow(ctx, descStr, 382, sy + 36, THEME_COLORS.textMuted);
    });

    const heroCp = hero.cp ?? 0;
    const heroMaxCp = hero.maxCp ?? 200;
    ctx.font = `bold 14px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    drawTextShadow(
      ctx,
      `현재 CP: ${heroCp}/${heroMaxCp} · S-Craft는 CP 100~200 오버차지 시 최대 +50% 위력`,
      366,
      618,
      heroCp >= 100 ? THEME_COLORS.cpFull : THEME_COLORS.textGold,
    );
  }

  _renderQuestsTab(ctx, gameState, renderer = null) {
    drawWindow(ctx, 18, 92, 1244, 558, { alpha: 0.95, filigree: true, title: '모험가 길드 의뢰 현황' });
    const quests = getAllQuests();
    quests.forEach((q, idx) => {
      const qy = 134 + idx * 120;
      const status = getQuestStatus(q, gameState, null);
      const prog = gameState?.quests?.progress?.[q.id] || 0;
      const target = q.targetCount ?? q.requiredCount ?? q.count ?? 1;
      const badgeColor = status === '보상 수령'
        ? '#8f7d67'
        : status === '완료 가능'
          ? THEME_COLORS.positive
          : status === '진행중'
            ? THEME_COLORS.goldHighlight
            : THEME_COLORS.textMuted;

      drawWindow(ctx, 42, qy, 1196, 106, {
        alpha: 0.9,
        borderInner: idx === this.questIndex ? '#ffe394' : '#8c6636',
        cornerOrnaments: false,
      });
      ctx.font = `bold 19px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      drawTextShadow(ctx, q.title || q.name || q.id, 64, qy + 16, THEME_COLORS.textGold);
      ctx.textAlign = 'right';
      drawTextShadow(ctx, `[${status}] (${Math.min(prog, target)}/${target})`, 1216, qy + 16, badgeColor);

      ctx.font = `15px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      drawTextShadow(ctx, q.desc || q.description || '', 64, qy + 46, THEME_COLORS.textPrimary);
      drawRewardRow(ctx, renderer, q, 64, qy + 70, 28, 15);
    });
  }

  _renderSaveTab(ctx, gameState, saveManager) {
    drawWindow(ctx, 18, 92, 1244, 558, { alpha: 0.95, filigree: true, title: '저장 · 불러오기' });
    const slots = saveManager ? saveManager.listSlots() : [];
    slots.forEach((slot, idx) => {
      const sy = 122 + idx * 124;
      const meta = slot.meta;
      const isManual = slot.slotId !== SAVE_SLOTS.AUTO;
      const sel = idx === this.saveIndex;

      drawWindow(ctx, 44, sy, 1192, 106, {
        alpha: 0.92,
        borderInner: sel ? '#ffe394' : '#8c6636',
        cornerOrnaments: false,
      });

      ctx.font = `bold 20px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      drawTextShadow(ctx, SLOT_LABELS[slot.slotId] || slot.slotId, 68, sy + 20, THEME_COLORS.textGold);

      ctx.font = `16px ${FONT_FAMILY}`;
      if (meta) {
        drawTextShadow(
          ctx,
          `${meta.mapTitle || '에스텔리아'} · ${meta.leaderName || '카이엔'} Lv.${meta.leaderLevel || 1} · 파티 ${meta.partyCount || 1}명 · ${formatDuration(meta.playTimeSec)}${meta.cleared ? ' ★CLEAR' : ''}`,
          68,
          sy + 54,
          THEME_COLORS.textPrimary,
        );
      } else {
        drawTextShadow(ctx, '저장된 데이터가 없습니다.', 68, sy + 54, THEME_COLORS.textMuted);
      }

      if (isManual) {
        drawBevelButton(ctx, 880, sy + 24, 158, 46, '저장하기', {
          selected: sel && this.saveActionMode === 0,
          accent: '#235940',
          fontSize: 17,
        });
      }
      drawBevelButton(ctx, 1054, sy + 24, 158, 46, '불러오기', {
        selected: sel && (this.saveActionMode === 1 || !isManual),
        disabled: !meta,
        fontSize: 17,
      });
    });
  }

  // ==================== SHOP SCREEN ====================

  _getShopContext(gameState, shopType) {
    const list = this.shopMode === 'buy'
      ? getShopItems(shopType)
      : this._getInventoryEntries(gameState).filter((e) => (e.def.price || 0) > 0);

    if (list.length === 0) {
      this.shopIndex = 0;
    } else if (this.shopIndex >= list.length) {
      this.shopIndex = list.length - 1;
    } else if (this.shopIndex < 0) {
      this.shopIndex = 0;
    }

    const focusedRaw = list[this.shopIndex] || null;
    const focused = focusedRaw ? (this.shopMode === 'buy' ? focusedRaw : focusedRaw.def) : null;
    const slot = getItemSlot(focused);
    const unitPrice = focused
      ? (this.shopMode === 'buy'
        ? (focused.price ?? 0)
        : (focused.sellPrice ?? Math.max(1, Math.floor((focused.price || 10) * 0.5))))
      : 0;

    let maxQty = 1;
    if (focused && !slot) {
      if (this.shopMode === 'buy') {
        const affordable = unitPrice > 0 ? Math.floor((gameState?.gold || 0) / unitPrice) : 10;
        maxQty = Math.max(1, Math.min(10, affordable));
      } else {
        maxQty = Math.max(1, focusedRaw?.qty ?? gameState?.inventory?.[focused.id] ?? 1);
      }
    }

    const qty = slot ? 1 : Math.max(1, Math.min(maxQty, Math.floor(this.shopQty || 1)));
    return { list, focusedRaw, focused, slot, unitPrice, maxQty, qty };
  }

  _buyShopItem(gameState, item, qty = this.shopQty || 1) {
    if (!gameState || !item) return;
    const count = Math.max(1, Math.floor(qty || 1));
    const totalCost = (item.price || 0) * count;
    if ((gameState.gold || 0) < totalCost) {
      this._playSfx('cancel');
      this._showToast('골드가 부족합니다!');
      return;
    }
    gameState.gold -= totalCost;
    if (!gameState.inventory) gameState.inventory = {};
    gameState.inventory[item.id] = (gameState.inventory[item.id] || 0) + count;
    this.shopQty = 1;
    this._playSfx('confirm');
    this._showToast(count > 1 ? `${item.name} ×${count} 구매 완료!` : `${item.name} 구매 완료!`);
  }

  _sellInventoryItem(gameState, entry, qty = this.shopQty || 1) {
    if (!gameState || !entry) return;
    const owned = Math.max(0, gameState.inventory?.[entry.id] || 0);
    if (owned <= 0) return;
    const count = Math.max(1, Math.min(owned, Math.floor(qty || 1)));
    const sellPrice = entry.def.sellPrice ?? Math.max(1, Math.floor((entry.def.price || 10) * 0.5));
    const totalGain = sellPrice * count;
    gameState.gold = (gameState.gold || 0) + totalGain;
    gameState.inventory[entry.id] = Math.max(0, owned - count);
    if (gameState.inventory[entry.id] === 0) delete gameState.inventory[entry.id];
    this.shopQty = 1;
    this._playSfx('confirm');
    this._showToast(count > 1 ? `${entry.def.name} ×${count} 판매 (+${totalGain} G)` : `${entry.def.name} 판매 (+${totalGain} G)`);
  }

  _syncShopButtons(gameState, shopType, callbacks) {
    this.buttons.clear();
    this.buttons.register({
      id: 'shop_tab_buy',
      x: 42,
      y: 34,
      w: 150,
      h: 40,
      onClick: () => {
        this._playSfx('cursor');
        this.shopMode = 'buy';
        this.shopIndex = 0;
        this.shopQty = 1;
      },
    });
    this.buttons.register({
      id: 'shop_tab_sell',
      x: 204,
      y: 34,
      w: 150,
      h: 40,
      onClick: () => {
        this._playSfx('cursor');
        this.shopMode = 'sell';
        this.shopIndex = 0;
        this.shopQty = 1;
      },
    });
    this.buttons.register({
      id: 'shop_close',
      x: 1094,
      y: 34,
      w: 150,
      h: 40,
      onClick: () => {
        this._playSfx('cancel');
        this.shopQty = 1;
        callbacks?.onClose?.();
      },
    });

    const { list, focusedRaw, focused, slot, unitPrice, maxQty, qty } = this._getShopContext(gameState, shopType);

    list.slice(0, 9).forEach((entry, idx) => {
      this.buttons.register({
        id: `shop_row_${idx}`,
        x: 40,
        y: 112 + idx * 52,
        w: 640,
        h: 46,
        data: { type: 'shop_row', idx, entry },
        onClick: () => {
          if (this.shopIndex !== idx) {
            this.shopIndex = idx;
            this.shopQty = 1;
          }
          const entryDef = this.shopMode === 'buy' ? entry : entry.def;
          const actionQty = getItemSlot(entryDef) ? 1 : (this.shopQty || 1);
          if (this.shopMode === 'buy') this._buyShopItem(gameState, entry, actionQty);
          else this._sellInventoryItem(gameState, entry, actionQty);
        },
      });
    });

    if (focused && slot) {
      (gameState?.party || []).slice(0, 4).forEach((hero, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        this.buttons.register({
          id: `shop_hero_${idx}`,
          x: 726 + col * 266,
          y: 332 + row * 138,
          w: 254,
          h: 126,
          onClick: () => {
            this._playSfx('cursor');
            this.shopHeroIndex = idx;
          },
        });
      });
    } else if (focused && !slot) {
      this.buttons.register({
        id: 'shop_qty_dec',
        x: 752,
        y: 362,
        w: 46,
        h: 38,
        disabled: qty <= 1,
        onClick: () => {
          this._playSfx('cursor');
          this.shopQty = Math.max(1, Math.floor(this.shopQty || 1) - 1);
        },
      });
      this.buttons.register({
        id: 'shop_qty_inc',
        x: 930,
        y: 362,
        w: 46,
        h: 38,
        disabled: qty >= maxQty,
        onClick: () => {
          this._playSfx('cursor');
          this.shopQty = Math.min(maxQty, Math.floor(this.shopQty || 1) + 1);
        },
      });
      this.buttons.register({
        id: 'shop_qty_max',
        x: 992,
        y: 362,
        w: 88,
        h: 38,
        disabled: maxQty <= 1,
        onClick: () => {
          this._playSfx('cursor');
          this.shopQty = maxQty;
        },
      });
    }

    if (focused) {
      const totalPrice = unitPrice * qty;
      const canConfirm = this.shopMode === 'buy'
        ? (gameState?.gold || 0) >= totalPrice
        : Boolean(focusedRaw && (focusedRaw.qty ?? 0) > 0);
      this.buttons.register({
        id: 'shop_confirm_action',
        x: 734,
        y: 626,
        w: 506,
        h: 48,
        disabled: !canConfirm,
        onClick: () => {
          const actionQty = slot ? 1 : Math.max(1, Math.min(maxQty, Math.floor(this.shopQty || 1)));
          if (this.shopMode === 'buy') this._buyShopItem(gameState, focused, actionQty);
          else this._sellInventoryItem(gameState, focusedRaw, actionQty);
        },
      });
    }
  }

  updateShop(arg0, arg1, arg2, arg3, arg4) {
    let dt = 0;
    let input = arg0;
    let gameState = arg1;
    let shopType = arg2;
    let callbacks = arg3;
    if (typeof arg0 === 'number') {
      dt = arg0;
      input = arg1;
      gameState = arg2;
      shopType = arg3;
      callbacks = arg4;
    }
    this.elapsed += dt;
    this._tickToast(dt);
    this._syncShopButtons(gameState, shopType, callbacks || {});
    if (!input || !gameState) return;

    const mx = input.mouse?.x ?? -1;
    const my = input.mouse?.y ?? -1;
    if (input.mouse?.inside) {
      const hit = this.buttons.hitTest(mx, my, false);
      if (hit?.data?.type === 'shop_row' && hit.data.idx !== this.shopIndex) {
        this.shopIndex = hit.data.idx;
        this.shopQty = 1;
      }
    }
    if (input.mouse?.justClicked) {
      this.buttons.clickAt(mx, my);
      return;
    }
    if (input.mouse?.justRightClicked || input.isCancelPressed?.()) {
      this._playSfx('cancel');
      this.shopQty = 1;
      callbacks?.onClose?.();
      return;
    }

    const { list, focusedRaw, focused, qty } = this._getShopContext(gameState, shopType);

    const dir = input.getDirPressed?.();
    if (dir === 'left' || dir === 'right') {
      this.shopMode = this.shopMode === 'buy' ? 'sell' : 'buy';
      this.shopIndex = 0;
      this.shopQty = 1;
      this._playSfx('cursor');
    } else if (dir === 'up' && list.length > 0) {
      this.shopIndex = (this.shopIndex - 1 + list.length) % list.length;
      this.shopQty = 1;
      this._playSfx('cursor');
    } else if (dir === 'down' && list.length > 0) {
      this.shopIndex = (this.shopIndex + 1) % list.length;
      this.shopQty = 1;
      this._playSfx('cursor');
    } else if (input.isConfirmPressed?.() && focused) {
      if (this.shopMode === 'buy') this._buyShopItem(gameState, focused, qty);
      else this._sellInventoryItem(gameState, focusedRaw, qty);
    }
  }

  _renderShopEquipComparisonGrid(ctx, gameState, focused, slot, renderer) {
    const party = (gameState?.party || []).slice(0, 4);
    if (party.length === 0) {
      ctx.font = `15px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      drawTextShadow(ctx, '파티원이 없습니다.', 986, 450, THEME_COLORS.textMuted);
      return;
    }

    party.forEach((hero, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cardX = 726 + col * 266;
      const cardY = 332 + row * 138;
      const cardW = 254;
      const cardH = 126;

      const equippable = canHeroEquip(hero, focused);
      const currentId = hero.equipment?.[slot];
      const isCurrentlyEquipped = currentId === focused.id;
      const currentDef = currentId ? ITEMS?.[currentId] : null;
      const equippedText = currentDef ? `장착중: ${currentDef.name}` : '비어 있음';

      drawWindow(ctx, cardX, cardY, cardW, cardH, {
        alpha: equippable ? 0.94 : 0.55,
        cornerOrnaments: false,
        shadow: false,
        borderOuter: equippable ? THEME_COLORS.bronzeMid : '#3b2b20',
        borderInner: isCurrentlyEquipped
          ? '#ffe394'
          : equippable
            ? '#b38844'
            : '#5a4332',
      });

      ctx.save();
      if (!equippable) {
        ctx.globalAlpha = 0.55;
      }

      drawPortraitBox(
        ctx,
        resolvePortrait(renderer, hero.portraitId || hero.id),
        cardX + 10,
        cardY + 10,
        48,
        hero.name || '',
        equippable ? THEME_COLORS.goldBright : '#7a6858',
      );

      ctx.font = `bold 15px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawTextShadow(
        ctx,
        hero.name || '',
        cardX + 66,
        cardY + 12,
        equippable ? THEME_COLORS.goldHighlight : THEME_COLORS.textMuted,
      );

      ctx.font = `12px ${FONT_FAMILY}`;
      drawTextShadow(
        ctx,
        equippedText,
        cardX + 66,
        cardY + 34,
        currentDef ? THEME_COLORS.textPrimary : THEME_COLORS.textMuted,
      );

      ctx.fillStyle = 'rgba(179, 136, 68, 0.25)';
      ctx.fillRect(cardX + 10, cardY + 64, cardW - 20, 1);

      if (!equippable) {
        ctx.font = `bold 13px ${FONT_FAMILY}`;
        drawTextShadow(ctx, '장착 불가', cardX + 12, cardY + 82, THEME_COLORS.negative);
      } else if (isCurrentlyEquipped) {
        drawBadgePill(ctx, cardX + 12, cardY + 75, 114, 28, '현재 장착중', {
          bgTop: '#4e3914',
          bgBot: '#291c08',
          borderColor: '#ffe394',
          textColor: '#ffe394',
          fontSize: 13,
        });
      } else {
        const deltas = computeEquipStatDeltas(hero, slot, focused);
        if (deltas.length === 0) {
          ctx.font = `13px ${FONT_FAMILY}`;
          drawTextShadow(ctx, '변화 없음', cardX + 12, cardY + 82, THEME_COLORS.textMuted);
        } else {
          deltas.slice(0, 4).forEach((d, di) => {
            const bx = cardX + 10 + (di % 2) * 118;
            const by = cardY + 71 + Math.floor(di / 2) * 25;
            const isPos = d.diff > 0;
            const badgeColor = isPos ? THEME_COLORS.positive : THEME_COLORS.negative;
            const sign = isPos ? '▲+' : '▼';
            drawBadgePill(ctx, bx, by, 112, 21, `${d.label} ${sign}${d.diff}`, {
              bgTop: isPos ? '#183d28' : '#4a181c',
              bgBot: isPos ? '#0d2216' : '#290b0e',
              borderColor: badgeColor,
              textColor: badgeColor,
              fontSize: 12,
            });
          });
        }
      }

      ctx.restore();
    });
  }

  _renderShopQuantityBox(ctx, gameState, unitPrice, qty, maxQty) {
    drawWindow(ctx, 734, 344, 506, 114, {
      alpha: 0.9,
      cornerOrnaments: false,
      shadow: false,
      borderInner: '#8c6636',
    });

    drawBevelButton(ctx, 752, 362, 46, 38, '-', {
      disabled: qty <= 1,
      fontSize: 18,
    });
    drawBevelButton(ctx, 930, 362, 46, 38, '+', {
      disabled: qty >= maxQty,
      fontSize: 18,
    });
    drawBevelButton(ctx, 992, 362, 88, 38, '최대', {
      selected: maxQty > 1 && qty === maxQty,
      disabled: maxQty <= 1,
      fontSize: 15,
    });

    const totalCost = unitPrice * qty;
    const canAfford = this.shopMode === 'sell' || (gameState?.gold || 0) >= totalCost;

    ctx.save();
    ctx.font = `bold 16px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawTextShadow(ctx, `수량: ${qty}개`, 864, 381, THEME_COLORS.textPrimary);

    ctx.font = `14px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    drawTextShadow(
      ctx,
      `${this.shopMode === 'buy' ? '단가' : '판매 단가'}: ${unitPrice} G`,
      754,
      428,
      THEME_COLORS.textMuted,
    );

    ctx.font = `bold 17px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    drawTextShadow(
      ctx,
      `합계: ${totalCost} G`,
      1220,
      428,
      canAfford ? THEME_COLORS.goldHighlight : THEME_COLORS.negative,
    );
    ctx.restore();
  }

  renderShop(ctx, gameState, shopType = 'weapon', renderer = null) {
    if (!ctx || !gameState) return;
    this._syncShopButtons(gameState, shopType, {});
    const isEquip = shopType === 'weapon' || shopType === 'blacksmith' || shopType === 'armor' || shopType === 'equip';

    ctx.save();
    ctx.fillStyle = 'rgba(10, 4, 3, 0.76)';
    ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);

    drawWindow(ctx, 18, 18, 1244, 72, { alpha: 0.96, cornerOrnaments: false });
    drawBevelButton(ctx, 42, 34, 150, 40, '구매', { selected: this.shopMode === 'buy', fontSize: 17 });
    drawBevelButton(ctx, 204, 34, 150, 40, '판매', { selected: this.shopMode === 'sell', fontSize: 17 });
    ctx.font = `bold 20px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawTextShadow(ctx, isEquip ? '엘름하트 대장간 (무기·방어구)' : '약초·잡화 상점', 640, 54, THEME_COLORS.textGold);
    ctx.textAlign = 'right';
    drawTextShadow(ctx, `보유 골드: ${gameState.gold ?? 0} G`, 1072, 54, THEME_COLORS.goldHighlight);
    drawBevelButton(ctx, 1094, 34, 150, 40, '나가기 (Esc)', { accent: '#631d25', fontSize: 15 });

    drawWindow(ctx, 18, 98, 684, 598, { alpha: 0.95, filigree: true });
    const { list, focusedRaw, focused, slot, unitPrice, maxQty, qty } = this._getShopContext(gameState, shopType);

    if (list.length === 0) {
      ctx.font = `17px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      drawTextShadow(ctx, '품목이 없습니다.', 360, 320, THEME_COLORS.textMuted);
    } else {
      list.slice(0, 9).forEach((entry, idx) => {
        const def = this.shopMode === 'buy' ? entry : entry.def;
        const price = this.shopMode === 'buy'
          ? def.price
          : (def.sellPrice ?? Math.max(1, Math.floor((def.price || 10) * 0.5)));
        const owned = gameState.inventory?.[def.id] || 0;
        const canAfford = this.shopMode === 'sell' || (gameState.gold || 0) >= price;
        drawBevelButton(
          ctx,
          40,
          112 + idx * 52,
          640,
          46,
          `${def.name} (보유 ${owned})`,
          {
            selected: idx === this.shopIndex,
            disabled: !canAfford,
            align: 'left',
            fontSize: 16,
            subLabel: `${price} G`,
            subColor: canAfford ? THEME_COLORS.goldHighlight : THEME_COLORS.negative,
            ...itemIconOptions(renderer, def),
          },
        );
      });
    }

    // Right: comparison & description panel
    drawWindow(ctx, 712, 98, 550, 598, { alpha: 0.95, filigree: true, title: '장비 비교 & 상세 정보' });
    if (focused) {
      drawItemIconBox(ctx, resolveItemIcon(renderer, focused.id), 734, 124, 76, {
        borderColor: getItemAccentColor(focused),
      });
      ctx.font = `bold 21px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawTextShadow(ctx, focused.name, 826, 128, THEME_COLORS.goldHighlight);
      ctx.font = `14px ${FONT_FAMILY}`;
      const priceLabel = this.shopMode === 'buy' ? `구매가 ${unitPrice} G` : `판매가 ${unitPrice} G`;
      drawTextShadow(
        ctx,
        `${itemTypeLabel(focused)} · ${priceLabel} · 보유 ${gameState.inventory?.[focused.id] || 0}`,
        826,
        160,
        THEME_COLORS.textMuted,
      );

      ctx.font = `15px ${FONT_FAMILY}`;
      const descLines = wrapKoreanText(ctx, focused.desc || focused.description || '', 414);
      descLines.slice(0, 3).forEach((line, i) => {
        drawTextShadow(ctx, line, 826, 186 + i * 24, THEME_COLORS.textPrimary);
      });
      const statLine = formatItemStatsSummary(focused);
      if (statLine) {
        ctx.font = `bold 15px ${FONT_FAMILY}`;
        drawTextShadow(ctx, statLine, 734, 296, THEME_COLORS.positive);
      }

      if (slot) {
        this._renderShopEquipComparisonGrid(ctx, gameState, focused, slot, renderer);
      } else {
        this._renderShopQuantityBox(ctx, gameState, unitPrice, qty, maxQty);
      }

      const totalPrice = unitPrice * qty;
      const canConfirm = this.shopMode === 'buy'
        ? (gameState.gold || 0) >= totalPrice
        : Boolean(focusedRaw && (focusedRaw.qty ?? 0) > 0);
      drawBevelButton(
        ctx,
        734,
        626,
        506,
        48,
        this.shopMode === 'buy' ? '구매하기 (Enter)' : '판매하기 (Enter)',
        {
          selected: canConfirm,
          disabled: !canConfirm,
          accent: canConfirm ? '#5a2228' : null,
          fontSize: 18,
          subLabel: `${totalPrice} G`,
          subColor: canConfirm ? THEME_COLORS.goldHighlight : THEME_COLORS.negative,
        },
      );
    }

    if (this.toastText) {
      drawBadgePill(ctx, 120, 634, 480, 38, this.toastText, {
        bgTop: '#1f5438',
        bgBot: '#103020',
        borderColor: THEME_COLORS.positive,
        textColor: '#ffffff',
        fontSize: 15,
      });
    }
    ctx.restore();
  }

  // ==================== ADVENTURER'S GUILD BOARD ====================

  _acceptOrClaimQuest(quest, gameState, worldEngine) {
    if (!quest || !gameState) return;
    const status = getQuestStatus(quest, gameState, worldEngine);
    if (status === '미수락') {
      if (worldEngine && typeof worldEngine.acceptQuest === 'function') {
        worldEngine.acceptQuest(gameState, quest.id);
      } else {
        if (!gameState.quests) gameState.quests = { active: {}, progress: {}, completed: {} };
        gameState.quests.active[quest.id] = true;
        gameState.quests.progress[quest.id] = gameState.quests.progress[quest.id] || 0;
      }
      this._playSfx('confirm');
      this._showToast(`의뢰 [${quest.title || quest.name}] 수락!`);
    } else if (status === '완료 가능') {
      if (worldEngine && typeof worldEngine.claimQuestReward === 'function') {
        worldEngine.claimQuestReward(gameState, quest.id);
      } else if (worldEngine && typeof worldEngine.completeQuest === 'function') {
        worldEngine.completeQuest(quest.id);
      } else {
        gameState.quests.completed[quest.id] = true;
        delete gameState.quests.active[quest.id];
        const gold = quest.rewardGold ?? quest.rewards?.gold ?? 0;
        gameState.gold = (gameState.gold || 0) + gold;
        const rewardItems = quest.rewardItems || quest.rewards?.items || [];
        rewardItems.forEach((ri) => {
          const itemId = typeof ri === 'string' ? ri : (ri.itemId || ri.id);
          const qty = typeof ri === 'object' ? (ri.qty ?? ri.count ?? 1) : 1;
          gameState.inventory[itemId] = (gameState.inventory[itemId] || 0) + qty;
        });
      }
      this._playSfx('levelup');
      this._showToast(`의뢰 [${quest.title || quest.name}] 보상 수령 완료!`);
    } else {
      this._playSfx('cancel');
    }
  }

  _syncGuildButtons(gameState, worldEngine, callbacks) {
    this.buttons.clear();
    this.buttons.register({
      id: 'guild_close',
      x: 1084,
      y: 36,
      w: 150,
      h: 40,
      onClick: () => {
        this._playSfx('cancel');
        callbacks?.onClose?.();
      },
    });

    const quests = getAllQuests();
    quests.forEach((q, idx) => {
      const qy = 120 + idx * 136;
      const status = getQuestStatus(q, gameState, worldEngine);
      const actionable = status === '미수락' || status === '완료 가능';
      this.buttons.register({
        id: `guild_action_${q.id}`,
        x: 1018,
        y: qy + 38,
        w: 196,
        h: 46,
        disabled: !actionable,
        data: { type: 'guild_quest', idx, quest: q },
        onClick: () => {
          this.guildIndex = idx;
          this._acceptOrClaimQuest(q, gameState, worldEngine);
        },
      });
    });
  }

  updateGuild(arg0, arg1, arg2, arg3, arg4) {
    let dt = 0;
    let input = arg0;
    let gameState = arg1;
    let worldEngine = arg2;
    let callbacks = arg3;
    if (typeof arg0 === 'number') {
      dt = arg0;
      input = arg1;
      gameState = arg2;
      worldEngine = arg3;
      callbacks = arg4;
    }
    this.elapsed += dt;
    this._tickToast(dt);
    this._syncGuildButtons(gameState, worldEngine, callbacks || {});
    if (!input || !gameState) return;

    const mx = input.mouse?.x ?? -1;
    const my = input.mouse?.y ?? -1;
    if (input.mouse?.inside) {
      const hit = this.buttons.hitTest(mx, my, true);
      if (hit?.data?.type === 'guild_quest') this.guildIndex = hit.data.idx;
    }
    if (input.mouse?.justClicked) {
      this.buttons.clickAt(mx, my);
      return;
    }
    if (input.mouse?.justRightClicked || input.isCancelPressed?.()) {
      this._playSfx('cancel');
      callbacks?.onClose?.();
      return;
    }

    const quests = getAllQuests();
    const dir = input.getDirPressed?.();
    if (dir === 'up' && quests.length > 0) {
      this.guildIndex = (this.guildIndex - 1 + quests.length) % quests.length;
      this._playSfx('cursor');
    } else if (dir === 'down' && quests.length > 0) {
      this.guildIndex = (this.guildIndex + 1) % quests.length;
      this._playSfx('cursor');
    } else if (input.isConfirmPressed?.() && quests[this.guildIndex]) {
      this._acceptOrClaimQuest(quests[this.guildIndex], gameState, worldEngine);
    }
  }

  renderGuild(ctx, gameState, worldEngine, renderer = null) {
    if (!ctx || !gameState) return;
    this._syncGuildButtons(gameState, worldEngine, {});

    ctx.save();
    ctx.fillStyle = 'rgba(10, 4, 3, 0.76)';
    ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);

    drawWindow(ctx, 24, 22, 1232, 674, { alpha: 0.96, filigree: true, title: '모험가 길드 의뢰 게시판' });
    ctx.font = `bold 17px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    drawPortraitBox(ctx, resolvePortrait(renderer, 'npc_guild'), 46, 36, 56, '그렉', THEME_COLORS.goldBright);
    drawTextShadow(ctx, `길드장 그렉: "실력 있는 모험가라면 의뢰를 완수하고 보상을 받아가게!"   |   보유 골드: ${gameState.gold ?? 0} G`, 116, 56, THEME_COLORS.textPrimary);
    drawBevelButton(ctx, 1084, 36, 150, 40, '나가기 (Esc)', { accent: '#631d25', fontSize: 15 });

    const quests = getAllQuests();
    quests.forEach((q, idx) => {
      const qy = 120 + idx * 136;
      const status = getQuestStatus(q, gameState, worldEngine);
      const prog = gameState?.quests?.progress?.[q.id] || 0;
      const target = q.targetCount ?? q.requiredCount ?? q.count ?? 1;
      const sel = idx === this.guildIndex;

      drawWindow(ctx, 44, qy, 1190, 122, {
        alpha: 0.92,
        borderInner: sel ? '#ffe394' : '#8c6636',
        cornerOrnaments: false,
      });

      const statusColor = status === '완료 가능'
        ? THEME_COLORS.positive
        : status === '진행중'
          ? THEME_COLORS.goldHighlight
          : status === '보상 수령'
            ? '#8f7d67'
            : THEME_COLORS.textMuted;

      ctx.font = `bold 20px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      drawTextShadow(ctx, q.title || q.name || q.id, 66, qy + 18, THEME_COLORS.textGold);
      drawTextShadow(ctx, `[${status}] (${Math.min(prog, target)}/${target})`, 430, qy + 20, statusColor);

      ctx.font = `15px ${FONT_FAMILY}`;
      drawTextShadow(ctx, q.desc || q.description || '', 66, qy + 52, THEME_COLORS.textPrimary);

      drawRewardRow(ctx, renderer, q, 66, qy + 80, 30, 15);

      const btnLabel = status === '미수락'
        ? '의뢰 수락'
        : status === '완료 가능'
          ? '보상 수령!'
          : status === '진행중'
            ? '진행중'
            : '완료됨';
      drawBevelButton(ctx, 1018, qy + 38, 196, 46, btnLabel, {
        selected: sel && (status === '미수락' || status === '완료 가능'),
        disabled: status === '진행중' || status === '보상 수령',
        accent: status === '완료 가능' ? '#256b43' : null,
        fontSize: 17,
      });
    });

    if (this.toastText) {
      drawBadgePill(ctx, 420, 650, 440, 38, this.toastText, {
        bgTop: '#1f5438',
        bgBot: '#103020',
        borderColor: THEME_COLORS.positive,
        textColor: '#ffffff',
        fontSize: 15,
      });
    }
    ctx.restore();
  }

  // ==================== ENDING SCREEN ====================

  _syncEndingButtons(gameState, saveManager, callbacks) {
    this.buttons.clear();
    this.buttons.register({
      id: 'ending_save_clear',
      x: 376,
      y: 620,
      w: 244,
      h: 50,
      data: { idx: 0 },
      onClick: () => {
        this.endingIndex = 0;
        if (callbacks?.onSaveClear) callbacks.onSaveClear();
        else saveManager?.save(SAVE_SLOTS.SLOT_1, gameState, '클리어 데이터');
        this._playSfx('confirm');
        this._showToast('클리어 데이터가 슬롯 1에 저장되었습니다!');
      },
    });
    this.buttons.register({
      id: 'ending_title',
      x: 660,
      y: 620,
      w: 244,
      h: 50,
      data: { idx: 1 },
      onClick: () => {
        this.endingIndex = 1;
        this._playSfx('confirm');
        callbacks?.onTitle?.();
      },
    });
  }

  updateEnding(arg0, arg1, arg2, arg3, arg4) {
    let dt = 0;
    let input = arg0;
    let gameState = arg1;
    let saveManager = arg2;
    let callbacks = arg3;
    if (typeof arg0 === 'number') {
      dt = arg0;
      input = arg1;
      gameState = arg2;
      saveManager = arg3;
      callbacks = arg4;
    }
    this.elapsed += dt;
    this._tickToast(dt);
    this._syncEndingButtons(gameState, saveManager, callbacks || {});
    if (!input) return;

    const mx = input.mouse?.x ?? -1;
    const my = input.mouse?.y ?? -1;
    if (input.mouse?.inside) {
      const hit = this.buttons.hitTest(mx, my, false);
      if (hit?.data && typeof hit.data.idx === 'number') this.endingIndex = hit.data.idx;
    }
    if (input.mouse?.justClicked) {
      this.buttons.clickAt(mx, my);
      return;
    }

    const dir = input.getDirPressed?.();
    if (dir === 'left' || dir === 'right') {
      this.endingIndex = this.endingIndex === 0 ? 1 : 0;
      this._playSfx('cursor');
    } else if (input.isConfirmPressed?.()) {
      if (this.endingIndex === 0) {
        if (callbacks?.onSaveClear) callbacks.onSaveClear();
        else saveManager?.save(SAVE_SLOTS.SLOT_1, gameState, '클리어 데이터');
        this._playSfx('confirm');
        this._showToast('클리어 데이터가 슬롯 1에 저장되었습니다!');
      } else {
        this._playSfx('confirm');
        callbacks?.onTitle?.();
      }
    }
  }

  renderEnding(ctx, gameState, renderer = null, time = 0) {
    if (!ctx || !gameState) return;
    this._syncEndingButtons(gameState, null, {});
    const t = time || this.elapsed;

    ctx.save();
    // Dawn sky gradient
    if (typeof ctx.createLinearGradient === 'function') {
      const g = ctx.createLinearGradient(0, 0, 0, DISPLAY_HEIGHT);
      if (g && typeof g.addColorStop === 'function') {
        g.addColorStop(0, '#182b63');
        g.addColorStop(0.5, '#994e66');
        g.addColorStop(1, '#f2b872');
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = '#283668';
      }
    } else {
      ctx.fillStyle = '#283668';
    }
    ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);

    // Floating dawn motes
    for (let i = 0; i < 28; i += 1) {
      const x = (i * 197 + 60) % DISPLAY_WIDTH;
      const y = DISPLAY_HEIGHT - (((t * (18 + (i % 4) * 8) + i * 71) % DISPLAY_HEIGHT));
      ctx.fillStyle = 'rgba(255, 245, 196, 0.55)';
      ctx.fillRect(x, y, 4, 4);
    }

    drawWindow(ctx, 110, 44, 1060, 548, { alpha: 0.92, filigree: true });
    drawCrestRibbon(ctx, DISPLAY_WIDTH / 2, 44, 360, 'EPILOGUE · A TEAR OF VERMILLION');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `bold 34px ${FONT_FAMILY}`;
    drawTextShadow(ctx, '에필로그 · 홍연의 여명', DISPLAY_WIDTH / 2, 74, THEME_COLORS.goldHighlight);

    ctx.font = `17px ${FONT_FAMILY}`;
    const epilogue = '심연의 집행관 발렌이 쓰러지고, 홍연의 물방울은 다시금 평온한 빛을 되찾았다. 카이엔과 세리아, 레이븐, 아이라는 엘름하트 성당 위로 떠오르는 따스한 여명을 바라보며 에스텔리아의 새로운 내일을 약속한다.';
    const lines = wrapKoreanText(ctx, epilogue, 920);
    lines.forEach((line, i) => {
      drawTextShadow(ctx, line, DISPLAY_WIDTH / 2, 134 + i * 28, THEME_COLORS.textPrimary);
    });

    // Party portraits row
    const party = gameState.party || [];
    const startX = DISPLAY_WIDTH / 2 - (party.length * 144 - 24) / 2;
    party.slice(0, 4).forEach((hero, idx) => {
      const px = startX + idx * 144;
      const portrait = resolvePortrait(renderer, hero.portraitId || hero.id);
      drawPortraitBox(ctx, portrait, px, 232, 120, hero.name, THEME_COLORS.goldBright);
      ctx.font = `bold 16px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      drawTextShadow(ctx, `${hero.name} Lv.${hero.level}`, px + 60, 360, '#fff7de');
    });

    // Stats & Rank card
    const rank = computeClearRank(gameState);
    const stats = gameState.stats || {};
    drawWindow(ctx, 210, 404, 860, 160, { alpha: 0.85, cornerOrnaments: false });
    ctx.font = `bold 28px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    drawTextShadow(ctx, `최종 평가 RANK ${rank}`, 248, 430, '#ffe678');

    ctx.font = `17px ${FONT_FAMILY}`;
    drawTextShadow(ctx, `플레이 시간: ${formatDuration(gameState.playTimeSec)}`, 248, 484, '#e6eeff');
    drawTextShadow(ctx, `전투 승리: ${stats.battlesWon ?? 0}회`, 248, 516, '#e6eeff');
    drawTextShadow(ctx, `격파한 적: ${stats.enemiesDefeated ?? 0}체`, 610, 484, '#e6eeff');
    drawTextShadow(ctx, `최대 피해량: ${stats.maxDamageDealt ?? 0}`, 610, 516, '#e6eeff');

    drawBevelButton(ctx, 376, 620, 244, 50, '클리어 저장', {
      selected: this.endingIndex === 0,
      accent: '#235940',
      fontSize: 18,
    });
    drawBevelButton(ctx, 660, 620, 244, 50, '타이틀로', {
      selected: this.endingIndex === 1,
      fontSize: 18,
    });

    if (this.toastText) {
      drawBadgePill(ctx, 420, 574, 440, 36, this.toastText, {
        bgTop: '#1f5438',
        bgBot: '#103020',
        borderColor: THEME_COLORS.positive,
        textColor: '#ffffff',
        fontSize: 15,
      });
    }
    ctx.restore();
  }
}
