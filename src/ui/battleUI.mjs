import {
  DISPLAY_WIDTH,
  DISPLAY_HEIGHT,
  PIXEL_SCALE,
  BATTLE_COLS,
  BATTLE_ROWS,
  BATTLE_CELL_W,
  BATTLE_CELL_H,
  BATTLE_ORIGIN_X,
  BATTLE_ORIGIN_Y,
  DIR_VECTORS,
} from '../core/constants.mjs';
import {
  calcPhysicalDamage,
  calcMagicalDamage,
  getElementMultiplier,
} from '../core/contracts.mjs';
import { SKILLS } from '../data/skills.mjs';
import { ITEMS } from '../data/items.mjs';
import {
  FONT_FAMILY,
  THEME_COLORS,
  ButtonRegistry,
  drawWindow,
  drawBevelButton,
  drawBar,
  drawBadgePill,
  drawPortraitBox,
  drawTextShadow,
  wrapKoreanText,
  drawItemIconBox,
  getItemAccentColor,
} from './uiTheme.mjs';

const COMMAND_DEFS = [
  { id: 'move', label: '이동', hint: '전술 이동' },
  { id: 'attack', label: '공격', hint: '기본 공격' },
  { id: 'skill', label: '기술', hint: 'CP 특기' },
  { id: 'magic', label: '마법', hint: 'MP 마법' },
  { id: 'scraft', label: '필살기', hint: 'CP 100 오의' },
  { id: 'item', label: '아이템', hint: '도구 사용' },
  { id: 'defend', label: '방어', hint: '방어·CP회복' },
];

const ELEMENT_LABELS = Object.freeze({
  physical: '물리',
  fire: '화염',
  ice: '빙결',
  lightning: '뇌전',
  holy: '성',
  dark: '암흑',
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

function isHeroUnit(unit) {
  if (!unit) return false;
  if (typeof unit.isHero === 'boolean') return unit.isHero;
  return unit.team === 'hero' || unit.team === 'ally' || unit.side === 'hero';
}

function isUnitAlive(unit) {
  if (!unit) return false;
  if (typeof unit.alive === 'boolean') return unit.alive;
  return (unit.hp ?? 0) > 0;
}

function inGridBounds(col, row) {
  return col >= 0 && col < BATTLE_COLS && row >= 0 && row < BATTLE_ROWS;
}

function toTileList(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map((t) => {
      if (typeof t === 'string') {
        const [c, r] = t.split(',').map(Number);
        return { col: c, row: r };
      }
      return { col: t.col ?? t.x ?? 0, row: t.row ?? t.y ?? 0 };
    });
  }
  if (raw instanceof Set) {
    return Array.from(raw).map((k) => {
      if (typeof k === 'string') {
        const [c, r] = k.split(',').map(Number);
        return { col: c, row: r };
      }
      return { col: k.col ?? 0, row: k.row ?? 0 };
    });
  }
  return [];
}

function hasTile(tiles, col, row) {
  return tiles.some((t) => t.col === col && t.row === row);
}

function getActiveUnit(engine) {
  if (!engine) return null;
  if (typeof engine.getActiveUnit === 'function') return engine.getActiveUnit();
  return engine.activeUnit || engine.currentUnit || null;
}

function getReachableTiles(engine, unit) {
  if (!engine) return [];
  if (engine.reachableTiles) return toTileList(engine.reachableTiles);
  if (engine.moveTiles) return toTileList(engine.moveTiles);
  if (typeof engine.getReachableTiles === 'function' && unit) {
    return toTileList(engine.getReachableTiles(unit));
  }
  return [];
}

function getTargetableTiles(engine) {
  if (!engine) return [];
  if (engine.attackableTiles) return toTileList(engine.attackableTiles);
  if (engine.targetableTiles) return toTileList(engine.targetableTiles);
  if (engine.attackTiles) return toTileList(engine.attackTiles);
  if (typeof engine.getTargetableTiles === 'function') {
    return toTileList(engine.getTargetableTiles());
  }
  return [];
}

function getSkillDef(skillOrId) {
  if (!skillOrId) return null;
  if (typeof skillOrId === 'object') return skillOrId;
  return SKILLS?.[skillOrId] || null;
}

function getItemDef(itemOrId) {
  if (!itemOrId) return null;
  if (typeof itemOrId === 'object') return itemOrId;
  return ITEMS?.[itemOrId] || null;
}

function callEngine(engine, names, ...args) {
  if (!engine) return undefined;
  for (const name of names) {
    if (typeof engine[name] === 'function') {
      return engine[name](...args);
    }
  }
  return undefined;
}

function computeFallbackAoe(shape, targetCol, targetRow, activeUnit, units) {
  if (!inGridBounds(targetCol, targetRow)) return [];
  if (shape === 'all_enemies') {
    return units.filter((u) => isUnitAlive(u) && !isHeroUnit(u)).map((u) => ({ col: u.col, row: u.row }));
  }
  if (shape === 'all_allies') {
    return units.filter((u) => isUnitAlive(u) && isHeroUnit(u)).map((u) => ({ col: u.col, row: u.row }));
  }
  if (shape === 'self' && activeUnit) {
    return [{ col: activeUnit.col, row: activeUnit.row }];
  }
  if (shape === 'cross') {
    const offsets = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
    return offsets
      .map(([dx, dy]) => ({ col: targetCol + dx, row: targetRow + dy }))
      .filter((t) => inGridBounds(t.col, t.row));
  }
  if (shape === 'square3x3') {
    const list = [];
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        const c = targetCol + dc;
        const r = targetRow + dr;
        if (inGridBounds(c, r)) list.push({ col: c, row: r });
      }
    }
    return list;
  }
  if (shape === 'line4' && activeUnit) {
    const dx = targetCol - activeUnit.col;
    const dy = targetRow - activeUnit.row;
    const stepX = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) || 1 : 0;
    const stepY = Math.abs(dy) > Math.abs(dx) ? Math.sign(dy) : 0;
    const list = [];
    for (let i = 1; i <= 4; i += 1) {
      const c = activeUnit.col + stepX * i;
      const r = activeUnit.row + stepY * i;
      if (inGridBounds(c, r)) list.push({ col: c, row: r });
    }
    return list;
  }
  return [{ col: targetCol, row: targetRow }];
}

function computeFlankPreview(attacker, target, engine) {
  if (!attacker || !target) return { label: '정면', mult: 1.0, critBonus: 0, code: 'FRONT' };
  if (engine && typeof engine.getFlankInfo === 'function') {
    const info = engine.getFlankInfo(attacker, target);
    if (info) {
      const mult = info.multiplier ?? info.mult ?? 1.0;
      const code = info.direction || info.type || (mult >= 1.25 ? 'BACK' : mult >= 1.1 ? 'SIDE' : 'FRONT');
      return {
        code,
        mult,
        critBonus: info.critBonus ?? (code === 'BACK' ? 0.25 : code === 'SIDE' ? 0.1 : 0),
        label: code === 'BACK' ? '배후 1.30x' : code === 'SIDE' ? '측면 1.15x' : '정면 1.00x',
      };
    }
  }
  const facing = target.facing || target.dir || 'left';
  const fVec = DIR_VECTORS[facing] || { dx: -1, dy: 0 };
  const vx = attacker.col - target.col;
  const vy = attacker.row - target.row;
  const dot = vx * fVec.dx + vy * fVec.dy;
  if (dot < 0 && Math.abs(vx * fVec.dx) >= Math.abs(vy * fVec.dx) && Math.abs(vy * fVec.dy) >= Math.abs(vx * fVec.dy)) {
    return { code: 'BACK', mult: 1.3, critBonus: 0.25, label: '배후 1.30x' };
  }
  // Standard directional dot test
  const len = Math.hypot(vx, vy) || 1;
  const cos = dot / len;
  if (cos <= -0.5) {
    return { code: 'BACK', mult: 1.3, critBonus: 0.25, label: '배후 1.30x' };
  }
  if (cos < 0.5) {
    return { code: 'SIDE', mult: 1.15, critBonus: 0.1, label: '측면 1.15x' };
  }
  return { code: 'FRONT', mult: 1.0, critBonus: 0, label: '정면 1.00x' };
}

export class BattleUI {
  constructor(soundEngine = null) {
    this.soundEngine = soundEngine;
    this.buttons = new ButtonRegistry();
    this.commandIndex = 0;
    this.subMenu = null; // null | 'skill' | 'magic' | 'item'
    this.subIndex = 0;
    this.defeatIndex = 0;
    this.cursorCol = 0;
    this.cursorRow = 0;
    this.hoverCol = null;
    this.hoverRow = null;
    this._touchPreviewCol = null;
    this._touchPreviewRow = null;
    this._lastMouseX = -1;
    this._lastMouseY = -1;
    this.previewTiles = [];
    this.lastPhase = null;
    this.lastActiveUnitId = null;
    this.elapsed = 0;
    this._lastInputIsTouch = false;
  }

  setSoundEngine(soundEngine) {
    this.soundEngine = soundEngine;
  }

  _playSfx(id) {
    if (this.soundEngine && typeof this.soundEngine.playSfx === 'function') {
      this.soundEngine.playSfx(id);
    }
  }

  getHoverState() {
    return {
      col: this.hoverCol !== null ? this.hoverCol : this.cursorCol,
      row: this.hoverRow !== null ? this.hoverRow : this.cursorRow,
      previewTiles: this.previewTiles,
    };
  }

  _screenToGrid(mx, my) {
    if (typeof mx !== 'number' || typeof my !== 'number') return null;
    const vx = mx / PIXEL_SCALE;
    const vy = my / PIXEL_SCALE;
    const col = Math.floor((vx - BATTLE_ORIGIN_X) / BATTLE_CELL_W);
    const row = Math.floor((vy - BATTLE_ORIGIN_Y) / BATTLE_CELL_H);
    if (!inGridBounds(col, row)) return null;
    return { col, row };
  }

  _getUnitSkills(unit, kind) {
    if (!unit) return [];
    const rawList = Array.isArray(unit.skills) ? unit.skills : [];
    const result = [];
    for (const entry of rawList) {
      const def = getSkillDef(entry);
      if (!def) continue;
      if (def.id === unit.sCraftId || def.isSCraft || def.category === 'scraft') continue;
      const isMagic = def.category === 'magic' || def.type === 'magic' || ((def.mpCost || 0) > 0 && !(def.cpCost > 0));
      if (kind === 'magic' && isMagic) result.push(def);
      if (kind === 'skill' && !isMagic) result.push(def);
    }
    return result;
  }

  _getBattleItems(engine) {
    const inv = engine?.gameState?.inventory || engine?.inventory || engine?.partyInventory || {};
    const list = [];
    for (const [itemId, qty] of Object.entries(inv)) {
      if (!qty || qty <= 0) continue;
      const def = getItemDef(itemId);
      if (!def) continue;
      const isConsumable =
        def.category === 'consumable' ||
        def.type === 'consumable' ||
        (def.usableInBattle !== false && (def.effect || def.healHp || def.healMp || def.revive));
      if (isConsumable) {
        list.push({ ...def, id: def.id || itemId, qty });
      }
    }
    return list;
  }

  _canUseCommand(engine, activeUnit, cmdId) {
    if (!activeUnit) return false;
    const moved = Boolean(activeUnit.hasMoved ?? activeUnit.moved);
    const acted = Boolean(activeUnit.hasActed ?? activeUnit.acted);
    if (cmdId === 'move') return !moved;
    if (cmdId === 'attack' || cmdId === 'defend') return !acted;
    if (cmdId === 'skill') return !acted && this._getUnitSkills(activeUnit, 'skill').length > 0;
    if (cmdId === 'magic') return !acted && this._getUnitSkills(activeUnit, 'magic').length > 0;
    if (cmdId === 'scraft') {
      const sCraft = getSkillDef(activeUnit.sCraftId);
      const needCp = sCraft?.cpCost ?? 100;
      return !acted && Boolean(sCraft) && (activeUnit.cp ?? 0) >= needCp;
    }
    if (cmdId === 'item') return !acted && this._getBattleItems(engine).length > 0;
    return false;
  }

  _canPaySkill(unit, skill) {
    if (!unit || !skill) return false;
    if ((skill.mpCost || 0) > (unit.mp ?? 0)) return false;
    if ((skill.cpCost || 0) > (unit.cp ?? 0)) return false;
    return true;
  }

  _syncCursorFromEngine(engine, fallbackToTarget = false) {
    if (!engine) return;
    if (typeof engine.cursorCol === 'number' && typeof engine.cursorRow === 'number') {
      this.cursorCol = engine.cursorCol;
      this.cursorRow = engine.cursorRow;
      this.hoverCol = this.cursorCol;
      this.hoverRow = this.cursorRow;
      return;
    }
    if (fallbackToTarget) {
      const targets = getTargetableTiles(engine);
      if (targets.length > 0) {
        const units = engine.units || [];
        const occupied = targets.find((t) =>
          units.some((u) => isUnitAlive(u) && u.col === t.col && u.row === t.row),
        );
        const pick = occupied || targets[0];
        this.cursorCol = pick.col;
        this.cursorRow = pick.row;
        this.hoverCol = this.cursorCol;
        this.hoverRow = this.cursorRow;
      }
    }
  }

  _triggerCommand(engine, activeUnit, cmdId) {
    if (!this._canUseCommand(engine, activeUnit, cmdId)) {
      this._playSfx('cancel');
      return;
    }
    this._playSfx('confirm');
    if (cmdId === 'move') {
      this.subMenu = null;
      callEngine(engine, ['beginMoveSelect', 'startMoveSelect', 'selectCommand'], 'move');
      return;
    }
    if (cmdId === 'attack') {
      this.subMenu = null;
      if (typeof engine.beginTargetSelect === 'function') {
        engine.beginTargetSelect('attack');
      } else {
        callEngine(engine, ['beginAttackSelect', 'startAttackSelect', 'selectCommand'], 'attack');
      }
      this._syncCursorFromEngine(engine, true);
      return;
    }
    if (cmdId === 'skill' || cmdId === 'magic' || cmdId === 'item') {
      this.subMenu = this.subMenu === cmdId ? null : cmdId;
      this.subIndex = 0;
      return;
    }
    if (cmdId === 'scraft') {
      this.subMenu = null;
      const sCraftId = activeUnit.sCraftId;
      if (typeof engine.beginTargetSelect === 'function') {
        engine.beginTargetSelect('scraft', sCraftId);
      } else {
        const called = callEngine(engine, ['beginSCraftSelect', 'beginSkillSelect', 'selectSCraft', 'selectCommand'], sCraftId, 'scraft');
        if (called === undefined && typeof engine.selectCommand === 'function') {
          engine.selectCommand('scraft', sCraftId);
        }
      }
      this._syncCursorFromEngine(engine, true);
      return;
    }
    if (cmdId === 'defend') {
      this.subMenu = null;
      callEngine(engine, ['executeDefend', 'defend', 'selectCommand'], 'defend');
    }
  }

  _triggerSubEntry(engine, activeUnit, entry) {
    if (!entry) return;
    if (this.subMenu === 'skill' || this.subMenu === 'magic') {
      if (!this._canPaySkill(activeUnit, entry)) {
        this._playSfx('cancel');
        return;
      }
      this._playSfx('confirm');
      const kind = this.subMenu === 'magic' ? 'magic' : 'craft';
      this.subMenu = null;
      if (typeof engine.beginTargetSelect === 'function') {
        engine.beginTargetSelect(kind, entry.id);
      } else {
        callEngine(engine, ['beginSkillSelect', 'selectSkill', 'selectCommand'], entry.id);
      }
      this._syncCursorFromEngine(engine, true);
      return;
    }
    if (this.subMenu === 'item') {
      this._playSfx('confirm');
      this.subMenu = null;
      if (typeof engine.beginTargetSelect === 'function') {
        engine.beginTargetSelect('item', entry.id);
      } else {
        callEngine(engine, ['beginItemSelect', 'selectItem', 'selectCommand'], entry.id);
      }
      this._syncCursorFromEngine(engine, true);
    }
  }

  _updatePreviewTiles(engine) {
    const phase = engine?.phase;
    const activeUnit = getActiveUnit(engine);
    const col = this.hoverCol !== null ? this.hoverCol : this.cursorCol;
    const row = this.hoverRow !== null ? this.hoverRow : this.cursorRow;

    if (phase === 'MOVE_SELECT') {
      const reachable = getReachableTiles(engine, activeUnit);
      this.previewTiles = hasTile(reachable, col, row) ? [{ col, row }] : [];
      return;
    }

    if (phase === 'TARGET_SELECT') {
      const targetables = getTargetableTiles(engine);
      if (targetables.length > 0 && !hasTile(targetables, col, row)) {
        this.previewTiles = [];
        return;
      }
      if (engine && typeof engine.getAoEPreview === 'function') {
        const res = engine.getAoEPreview(col, row);
        if (Array.isArray(res)) {
          this.previewTiles = toTileList(res);
          return;
        }
      }
      if (engine && typeof engine.getAoeTiles === 'function') {
        const res = engine.getAoeTiles(col, row);
        if (Array.isArray(res)) {
          this.previewTiles = toTileList(res);
          return;
        }
      }
      const pending = engine.pendingAction || engine.selectedAction || {};
      const skill = getSkillDef(pending.skillId || pending.skill || pending.id);
      const shape = skill?.shape || skill?.aoeShape || skill?.aoe || pending.aoeShape || 'single';
      this.previewTiles = computeFallbackAoe(shape, col, row, activeUnit, engine?.units || []);
      return;
    }

    this.previewTiles = [];
  }

  _syncButtons(engine, callbacks) {
    this.buttons.clear();
    if (!engine) return;
    const phase = engine.phase;
    const activeUnit = getActiveUnit(engine);

    // Top-right AUTO [Q] & Battle Speed [E] tactical controls (available in all live battle phases)
    if (phase !== 'VICTORY' && phase !== 'DEFEAT') {
      this.buttons.register({
        id: 'battle_toggle_auto',
        x: 734,
        y: 18,
        w: 66,
        h: 50,
        data: { type: 'toggle_auto' },
        onClick: () => {
          this._playSfx('confirm');
          if (typeof engine.toggleAutoBattle === 'function') {
            engine.toggleAutoBattle();
          } else {
            engine.autoBattle = !engine.autoBattle;
          }
        },
      });
      this.buttons.register({
        id: 'battle_toggle_speed',
        x: 804,
        y: 18,
        w: 64,
        h: 50,
        data: { type: 'toggle_speed' },
        onClick: () => {
          this._playSfx('cursor');
          if (typeof engine.toggleBattleSpeed === 'function') {
            engine.toggleBattleSpeed();
          } else {
            engine.battleSpeed = engine.battleSpeed === 2 ? 1 : 2;
          }
        },
      });
    }

    if (phase === 'PLAYER_COMMAND' && activeUnit && isHeroUnit(activeUnit)) {
      const menuX = 16;
      const menuY = 152;
      const btnW = 180;
      const btnH = 40;
      const gap = 6;
      COMMAND_DEFS.forEach((cmd, idx) => {
        const enabled = this._canUseCommand(engine, activeUnit, cmd.id);
        this.buttons.register({
          id: `battle_cmd_${cmd.id}`,
          x: menuX + 12,
          y: menuY + 46 + idx * (btnH + gap),
          w: btnW,
          h: btnH,
          disabled: !enabled,
          data: { type: 'cmd', idx, cmdId: cmd.id },
          onClick: () => {
            if (engine.autoBattle) engine.setAutoBattle?.(false);
            this.commandIndex = idx;
            this._triggerCommand(engine, activeUnit, cmd.id);
          },
        });
      });

      if (this.subMenu) {
        const entries =
          this.subMenu === 'item'
            ? this._getBattleItems(engine)
            : this._getUnitSkills(activeUnit, this.subMenu);
        const subX = 224;
        const subY = 152;
        const itemW = 336;
        const itemH = 42;
        const maxRows = 6;
        entries.slice(0, maxRows).forEach((entry, idx) => {
          const affordable = this.subMenu === 'item' ? entry.qty > 0 : this._canPaySkill(activeUnit, entry);
          this.buttons.register({
            id: `battle_sub_${idx}`,
            x: subX + 14,
            y: subY + 46 + idx * (itemH + 6),
            w: itemW,
            h: itemH,
            disabled: !affordable,
            data: { type: 'sub', idx, entry },
            onClick: () => {
              this.subIndex = idx;
              this._triggerSubEntry(engine, activeUnit, entry);
            },
          });
        });
      }
    }

    if (phase === 'MOVE_SELECT' || phase === 'TARGET_SELECT') {
      this.buttons.register({
        id: 'battle_submode_cancel',
        x: 750,
        y: 92,
        w: 116,
        h: 36,
        data: { type: 'cancel_submode' },
        onClick: () => {
          this._playSfx('cancel');
          callEngine(engine, ['cancelSubPhase', 'cancelSelection', 'cancelSubMode', 'cancelCommand']);
        },
      });
    }

    if (phase === 'VICTORY') {
      this.buttons.register({
        id: 'battle_victory_ok',
        x: 510,
        y: 536,
        w: 260,
        h: 46,
        data: { type: 'victory_ok' },
        onClick: () => {
          this._playSfx('confirm');
          if (callbacks?.onVictoryConfirm) {
            callbacks.onVictoryConfirm(engine.victorySummary || engine.rewards || engine.victoryData);
          } else {
            callEngine(engine, ['confirmVictory']);
          }
        },
      });
    }

    if (phase === 'DEFEAT') {
      this.buttons.register({
        id: 'battle_defeat_retry',
        x: 416,
        y: 422,
        w: 214,
        h: 48,
        data: { type: 'defeat', idx: 0 },
        onClick: () => {
          this._playSfx('confirm');
          if (callbacks?.onRetry) {
            callbacks.onRetry();
          } else {
            callEngine(engine, ['retryBattle', 'retry']);
          }
        },
      });
      this.buttons.register({
        id: 'battle_defeat_title',
        x: 650,
        y: 422,
        w: 214,
        h: 48,
        data: { type: 'defeat', idx: 1 },
        onClick: () => {
          this._playSfx('cancel');
          callbacks?.onTitle?.();
        },
      });
    }
  }

  update(dt, input, battleEngine, callbacks = {}) {
    this.elapsed += dt || 0;
    if (!battleEngine) return;

    const phase = battleEngine.phase;
    const activeUnit = getActiveUnit(battleEngine);

    if (phase !== this.lastPhase || (activeUnit && activeUnit.id !== this.lastActiveUnitId)) {
      this._touchPreviewCol = null;
      this._touchPreviewRow = null;
      if (phase === 'PLAYER_COMMAND') {
        this.subMenu = null;
        this.subIndex = 0;
        if (activeUnit) {
          this.cursorCol = activeUnit.col ?? 0;
          this.cursorRow = activeUnit.row ?? 0;
          if (!this._canUseCommand(battleEngine, activeUnit, COMMAND_DEFS[this.commandIndex]?.id)) {
            const firstOk = COMMAND_DEFS.findIndex((c) => this._canUseCommand(battleEngine, activeUnit, c.id));
            this.commandIndex = firstOk >= 0 ? firstOk : 1;
          }
        }
      } else if (phase === 'MOVE_SELECT') {
        this.subMenu = null;
        if (activeUnit) {
          this.cursorCol = activeUnit.col ?? 0;
          this.cursorRow = activeUnit.row ?? 0;
        }
      } else if (phase === 'TARGET_SELECT') {
        this.subMenu = null;
        const targets = getTargetableTiles(battleEngine);
        if (targets.length > 0) {
          // Prefer snapping to an enemy/unit tile if any targetable tile has a unit
          const units = battleEngine.units || [];
          const occupied = targets.find((t) =>
            units.some((u) => isUnitAlive(u) && u.col === t.col && u.row === t.row),
          );
          const pick = occupied || targets[0];
          this.cursorCol = pick.col;
          this.cursorRow = pick.row;
        }
      }
      this.lastPhase = phase;
      this.lastActiveUnitId = activeUnit?.id || null;
    }

    this._syncButtons(battleEngine, callbacks);

    if (input) {
      this._lastInputIsTouch = Boolean(input.mouse?.isTouch);
      battleEngine.setFastForward?.(Boolean(input.isSprintHeld?.()));

      if (phase !== 'VICTORY' && phase !== 'DEFEAT') {
        if (input.wasPressed?.('KeyQ')) {
          this._playSfx('confirm');
          battleEngine.toggleAutoBattle?.();
        }
        if (input.wasPressed?.('KeyE')) {
          this._playSfx('cursor');
          battleEngine.toggleBattleSpeed?.();
        }
      }

      const mx = input.mouse?.x ?? -1;
      const my = input.mouse?.y ?? -1;

      if (input.mouse?.inside) {
        const mouseMoved = mx !== this._lastMouseX || my !== this._lastMouseY || input.mouse?.justClicked;
        this._lastMouseX = mx;
        this._lastMouseY = my;
        if (mouseMoved) {
          const gridCell = this._screenToGrid(mx, my);
          if (gridCell) {
            this.hoverCol = gridCell.col;
            this.hoverRow = gridCell.row;
            this.cursorCol = gridCell.col;
            this.cursorRow = gridCell.row;
            if (phase === 'MOVE_SELECT' || phase === 'TARGET_SELECT') {
              battleEngine.updateCursor?.(gridCell.col, gridCell.row);
            }
          } else {
            this.hoverCol = null;
            this.hoverRow = null;
          }
        }

        const hit = this.buttons.hitTest(mx, my, false);
        if (hit?.data?.type === 'cmd') {
          this.commandIndex = hit.data.idx;
        } else if (hit?.data?.type === 'sub') {
          this.subIndex = hit.data.idx;
        } else if (hit?.data?.type === 'defeat') {
          this.defeatIndex = hit.data.idx;
        }
      }

      // Mouse right click cancels subMenu or sub-mode
      if (input.mouse?.justRightClicked) {
        if (this.subMenu) {
          this._playSfx('cancel');
          this.subMenu = null;
          this._updatePreviewTiles(battleEngine);
          return;
        }
        if (phase === 'MOVE_SELECT' || phase === 'TARGET_SELECT') {
          this._playSfx('cancel');
          callEngine(battleEngine, ['cancelSubPhase', 'cancelSelection', 'cancelSubMode', 'cancelCommand']);
          this._updatePreviewTiles(battleEngine);
          return;
        }
      }

      // Mouse left click
      if (input.mouse?.justClicked) {
        const clickedBtn = this.buttons.clickAt(mx, my);
        if (clickedBtn) {
          this._updatePreviewTiles(battleEngine);
          return;
        }

        const gridCell = this._screenToGrid(mx, my);
        if (gridCell) {
          const isTouch = Boolean(input.mouse?.isTouch);
          const alreadyPreviewed =
            isTouch &&
            this._touchPreviewCol === gridCell.col &&
            this._touchPreviewRow === gridCell.row;

          this.cursorCol = gridCell.col;
          this.cursorRow = gridCell.row;
          if (phase === 'MOVE_SELECT') {
            const reachable = getReachableTiles(battleEngine, activeUnit);
            if (hasTile(reachable, gridCell.col, gridCell.row)) {
              if (isTouch && !alreadyPreviewed) {
                this._touchPreviewCol = gridCell.col;
                this._touchPreviewRow = gridCell.row;
                this._playSfx('cursor');
              } else {
                this._touchPreviewCol = null;
                this._touchPreviewRow = null;
                this._playSfx('step');
                callEngine(battleEngine, ['confirmMove', 'moveActiveUnit', 'executeMove'], gridCell.col, gridCell.row);
              }
            } else {
              this._playSfx('cancel');
            }
          } else if (phase === 'TARGET_SELECT') {
            const targets = getTargetableTiles(battleEngine);
            if (targets.length === 0 || hasTile(targets, gridCell.col, gridCell.row)) {
              if (isTouch && !alreadyPreviewed) {
                this._touchPreviewCol = gridCell.col;
                this._touchPreviewRow = gridCell.row;
                this._playSfx('cursor');
              } else {
                this._touchPreviewCol = null;
                this._touchPreviewRow = null;
                callEngine(battleEngine, ['confirmTarget', 'executeAction', 'confirmAction'], gridCell.col, gridCell.row);
              }
            } else {
              this._playSfx('cancel');
            }
          } else if (phase === 'PLAYER_COMMAND' && !this.subMenu && activeUnit && isHeroUnit(activeUnit)) {
            if (battleEngine.autoBattle) battleEngine.setAutoBattle?.(false);
            const units = battleEngine.units || [];
            const clickedEnemy = units.find(
              (u) => isUnitAlive(u) && !isHeroUnit(u) && u.col === gridCell.col && u.row === gridCell.row
            );
            const reachable = !activeUnit.hasMoved ? getReachableTiles(battleEngine, activeUnit) : [];
            if (
              !activeUnit.hasMoved &&
              hasTile(reachable, gridCell.col, gridCell.row) &&
              (gridCell.col !== activeUnit.col || gridCell.row !== activeUnit.row)
            ) {
              if (isTouch && !alreadyPreviewed) {
                this._touchPreviewCol = gridCell.col;
                this._touchPreviewRow = gridCell.row;
                battleEngine.beginMoveSelect?.();
                battleEngine.updateCursor?.(gridCell.col, gridCell.row);
                this._playSfx('cursor');
              } else {
                this._touchPreviewCol = null;
                this._touchPreviewRow = null;
                this._playSfx('step');
                callEngine(battleEngine, ['confirmMove', 'moveActiveUnit', 'executeMove'], gridCell.col, gridCell.row);
              }
            } else if (clickedEnemy && !activeUnit.hasActed) {
              if (typeof battleEngine.beginTargetSelect === 'function' && battleEngine.beginTargetSelect('attack')) {
                battleEngine.updateCursor?.(gridCell.col, gridCell.row);
                this.cursorCol = gridCell.col;
                this.cursorRow = gridCell.row;
                this._playSfx('cursor');
              }
            }
          }
        }
        this._updatePreviewTiles(battleEngine);
        return;
      }

      // Keyboard handling per phase
      if (phase === 'VICTORY') {
        if (input.isConfirmPressed?.() || input.isCancelPressed?.()) {
          this._playSfx('confirm');
          if (callbacks?.onVictoryConfirm) {
            callbacks.onVictoryConfirm(battleEngine.victorySummary || battleEngine.rewards || battleEngine.victoryData);
          } else {
            callEngine(battleEngine, ['confirmVictory']);
          }
        }
      } else if (phase === 'DEFEAT') {
        const dir = input.getDirPressed?.();
        if (dir === 'left' || dir === 'right' || dir === 'up' || dir === 'down') {
          this.defeatIndex = this.defeatIndex === 0 ? 1 : 0;
          this._playSfx('cursor');
        } else if (input.isConfirmPressed?.()) {
          this._playSfx('confirm');
          if (this.defeatIndex === 0) {
            if (callbacks?.onRetry) callbacks.onRetry();
            else callEngine(battleEngine, ['retryBattle', 'retry']);
          } else {
            callbacks?.onTitle?.();
          }
        }
      } else if (phase === 'PLAYER_COMMAND' && activeUnit && isHeroUnit(activeUnit)) {
        const dir = input.getDirPressed?.();
        if (this.subMenu) {
          const entries =
            this.subMenu === 'item'
              ? this._getBattleItems(battleEngine)
              : this._getUnitSkills(activeUnit, this.subMenu);
          if (entries.length > 0) {
            if (dir === 'up') {
              this.subIndex = (this.subIndex - 1 + entries.length) % entries.length;
              this._playSfx('cursor');
            } else if (dir === 'down') {
              this.subIndex = (this.subIndex + 1) % entries.length;
              this._playSfx('cursor');
            }
          }
          if (input.isConfirmPressed?.() && entries[this.subIndex]) {
            this._triggerSubEntry(battleEngine, activeUnit, entries[this.subIndex]);
          } else if (input.isCancelPressed?.() || dir === 'left') {
            this._playSfx('cancel');
            this.subMenu = null;
          }
        } else {
          if (dir === 'up') {
            this.commandIndex = (this.commandIndex - 1 + COMMAND_DEFS.length) % COMMAND_DEFS.length;
            this._playSfx('cursor');
          } else if (dir === 'down') {
            this.commandIndex = (this.commandIndex + 1) % COMMAND_DEFS.length;
            this._playSfx('cursor');
          } else if (input.isConfirmPressed?.()) {
            this._triggerCommand(battleEngine, activeUnit, COMMAND_DEFS[this.commandIndex].id);
          }
        }
      } else if (phase === 'MOVE_SELECT' || phase === 'TARGET_SELECT') {
        const dir = input.getDirPressed?.();
        if (dir) {
          const vec = DIR_VECTORS[dir];
          const nc = Math.max(0, Math.min(BATTLE_COLS - 1, this.cursorCol + vec.dx));
          const nr = Math.max(0, Math.min(BATTLE_ROWS - 1, this.cursorRow + vec.dy));
          if (nc !== this.cursorCol || nr !== this.cursorRow) {
            this.cursorCol = nc;
            this.cursorRow = nr;
            this.hoverCol = nc;
            this.hoverRow = nr;
            battleEngine.updateCursor?.(nc, nr);
            this._playSfx('cursor');
          }
        } else if (input.isConfirmPressed?.()) {
          if (phase === 'MOVE_SELECT') {
            const reachable = getReachableTiles(battleEngine, activeUnit);
            if (hasTile(reachable, this.cursorCol, this.cursorRow)) {
              this._playSfx('step');
              callEngine(battleEngine, ['confirmMove', 'moveActiveUnit', 'executeMove'], this.cursorCol, this.cursorRow);
            } else {
              this._playSfx('cancel');
            }
          } else {
            const targets = getTargetableTiles(battleEngine);
            if (targets.length === 0 || hasTile(targets, this.cursorCol, this.cursorRow)) {
              callEngine(battleEngine, ['confirmTarget', 'executeAction', 'confirmAction'], this.cursorCol, this.cursorRow);
            } else {
              this._playSfx('cancel');
            }
          }
        } else if (input.isCancelPressed?.()) {
          this._playSfx('cancel');
          callEngine(battleEngine, ['cancelSubPhase', 'cancelSelection', 'cancelSubMode', 'cancelCommand']);
        }
      }
    }

    this._updatePreviewTiles(battleEngine);
  }

  _getPreviewCtbWeight(battleEngine) {
    const activeUnit = getActiveUnit(battleEngine);
    if (!activeUnit || !isHeroUnit(activeUnit)) return null;
    const phase = battleEngine.phase;
    const getW = (type, id = null) =>
      typeof battleEngine.getActionCtbWeight === 'function'
        ? battleEngine.getActionCtbWeight(type, id)
        : (type === 'defend' || type === 'scraft' ? 70 : type === 'item' ? 85 : type === 'magic' ? 120 : 100);

    if (phase === 'TARGET_SELECT' && battleEngine.pendingAction) {
      return getW(battleEngine.pendingAction.actionType, battleEngine.pendingAction.id);
    }
    if (phase === 'PLAYER_COMMAND') {
      if (this.subMenu === 'item') return getW('item');
      if (this.subMenu === 'skill' || this.subMenu === 'magic') {
        const list = this._getUnitSkills(activeUnit, this.subMenu);
        const entry = list[this.subIndex];
        return entry ? getW(this.subMenu, entry.id) : null;
      }
      const cmd = COMMAND_DEFS[this.commandIndex]?.id;
      if (!cmd || cmd === 'move') return null;
      if (cmd === 'scraft') return getW('scraft', activeUnit.sCraftId);
      if (cmd === 'skill') {
        const first = this._getUnitSkills(activeUnit, 'skill')[0];
        return first ? getW('skill', first.id) : 108;
      }
      if (cmd === 'magic') {
        const first = this._getUnitSkills(activeUnit, 'magic')[0];
        return first ? getW('magic', first.id) : 120;
      }
      return getW(cmd);
    }
    return null;
  }

  _renderTurnOrderBar(ctx, battleEngine, renderer) {
    drawWindow(ctx, 16, 10, 862, 66, { alpha: 0.94, cornerOrnaments: false });

    ctx.font = `bold 12px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const previewWeight = this._getPreviewCtbWeight(battleEngine);
    drawTextShadow(ctx, 'CTB 순번', 28, 34, THEME_COLORS.textGold);
    if (previewWeight !== null) {
      const wLabel = previewWeight <= 75 ? '고속' : previewWeight >= 115 ? '영창' : '표준';
      ctx.font = `11px ${FONT_FAMILY}`;
      drawTextShadow(ctx, `지연 ${previewWeight}(${wLabel})`, 28, 53, previewWeight <= 75 ? THEME_COLORS.positive : THEME_COLORS.textMuted);
    }

    let queue = [];
    let nextSelfIndex = -1;
    if (previewWeight !== null && typeof battleEngine.previewTurnQueue === 'function') {
      const sim = battleEngine.previewTurnQueue(7, previewWeight);
      queue = Array.isArray(sim?.queue) ? sim.queue.slice(0, 7) : [];
      nextSelfIndex = typeof sim?.nextSelfIndex === 'number' ? sim.nextSelfIndex : -1;
    } else {
      const rawQueue = typeof battleEngine.getTurnQueue === 'function'
        ? battleEngine.getTurnQueue(7)
        : typeof battleEngine.getTurnOrder === 'function'
          ? battleEngine.getTurnOrder(7)
          : (battleEngine.turnOrder || []);
      queue = Array.isArray(rawQueue) ? rawQueue.slice(0, 7) : [];
    }

    const startX = 104;
    const slotW = 86;
    const gap = 4;

    queue.forEach((entry, idx) => {
      const unit = entry?.unit || entry;
      if (!unit) return;
      const sx = startX + idx * (slotW + gap);
      const sy = 18;
      const sh = 50;
      const hero = isHeroUnit(unit);
      const isNow = idx === 0;
      const isPredictedNext = idx > 0 && idx === nextSelfIndex;

      ctx.fillStyle = isPredictedNext
        ? '#3f3414'
        : hero
          ? (isNow ? '#5a2c18' : '#2a1912')
          : (isNow ? '#731826' : '#3d1018');
      ctx.fillRect(sx, sy, slotW, sh);
      ctx.strokeStyle = isPredictedNext
        ? '#74f0a2'
        : isNow
          ? '#ffe394'
          : (hero ? '#b38844' : '#a83c4e');
      ctx.lineWidth = isNow || isPredictedNext ? 2 : 1;
      ctx.strokeRect(sx, sy, slotW, sh);

      const portrait = resolvePortrait(renderer, unit.portraitId || unit.id);
      drawPortraitBox(
        ctx,
        portrait,
        sx + 3,
        sy + 7,
        34,
        unit.name || '?',
        hero ? THEME_COLORS.goldBright : '#ff7b93',
      );

      ctx.font = `bold 12px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const shortName = String(unit.name || '').slice(0, 4);
      drawTextShadow(ctx, shortName, sx + 41, sy + 18, isNow ? '#fff6dc' : THEME_COLORS.textPrimary);

      ctx.font = `bold 10px ${FONT_FAMILY}`;
      const badge = isNow ? 'NOW' : isPredictedNext ? '▼다음턴' : (hero ? '아군' : '적');
      const badgeCol = isNow
        ? THEME_COLORS.goldHighlight
        : isPredictedNext
          ? THEME_COLORS.positive
          : THEME_COLORS.textMuted;
      drawTextShadow(ctx, badge, sx + 41, sy + 36, badgeCol);
    });

    // AUTO [Q] & Speed [E] Header Toggle Buttons
    const autoOn = Boolean(battleEngine.autoBattle);
    const spd = battleEngine.battleSpeed === 2 ? 2 : 1;
    drawBevelButton(ctx, 734, 18, 66, 50, autoOn ? 'AUTO' : '수동', {
      selected: autoOn,
      accent: autoOn ? '#1e5e3a' : null,
      fontSize: 13,
      subLabel: '[Q]',
      subColor: autoOn ? '#a6ffcb' : THEME_COLORS.textMuted,
    });
    drawBevelButton(ctx, 804, 18, 64, 50, spd === 2 ? '▶▶×2' : '▶×1', {
      selected: spd === 2,
      accent: spd === 2 ? '#784212' : null,
      fontSize: 13,
      subLabel: '[E]',
      subColor: spd === 2 ? '#ffe394' : THEME_COLORS.textMuted,
    });
  }

  _renderHoveredInfoCard(ctx, battleEngine) {
    const units = battleEngine.units || [];
    const activeUnit = getActiveUnit(battleEngine);
    const col = this.hoverCol !== null ? this.hoverCol : this.cursorCol;
    const row = this.hoverRow !== null ? this.hoverRow : this.cursorRow;
    const hoveredUnit = units.find((u) => isUnitAlive(u) && u.col === col && u.row === row);
    const target = hoveredUnit || activeUnit;

    drawWindow(ctx, 892, 10, 372, 132, { alpha: 0.93 });
    if (!target) return;

    const hero = isHeroUnit(target);
    ctx.font = `bold 17px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    drawTextShadow(
      ctx,
      `${target.name || '유닛'}  Lv.${target.level || 1}`,
      908,
      20,
      hero ? THEME_COLORS.textGold : '#ff94a8',
    );

    ctx.font = `12px ${FONT_FAMILY}`;
    ctx.textAlign = 'right';
    drawTextShadow(
      ctx,
      `ATK ${target.atk ?? 0} · DEF ${target.def ?? 0} · MAG ${target.mag ?? 0}`,
      1250,
      22,
      THEME_COLORS.textMuted,
    );

    // HP & MP bars
    const hpRatio = (target.hp ?? 0) / Math.max(1, target.maxHp ?? 1);
    drawBar(
      ctx,
      908,
      46,
      172,
      16,
      hpRatio,
      hpRatio < 0.3 ? THEME_COLORS.hpLow : THEME_COLORS.hpFill,
      '#120a08',
      `HP ${target.hp ?? 0}/${target.maxHp ?? 0}`,
    );

    const mpRatio = (target.mp ?? 0) / Math.max(1, target.maxMp ?? 1);
    drawBar(
      ctx,
      1088,
      46,
      160,
      16,
      mpRatio,
      THEME_COLORS.mpFill,
      '#120a08',
      `MP ${target.mp ?? 0}/${target.maxMp ?? 0}`,
    );

    // Flank & damage preview when hovering an enemy from active hero
    if (activeUnit && hoveredUnit && isHeroUnit(activeUnit) && !isHeroUnit(hoveredUnit)) {
      const flank = computeFlankPreview(activeUnit, hoveredUnit, battleEngine);
      const pending = battleEngine.pendingAction || battleEngine.selectedAction || {};
      const skill = getSkillDef(pending.skillId || pending.skill || (pending.actionType !== 'item' ? pending.id : null));
      const isMagic = skill && (skill.isMagic || skill.category === 'magic' || skill.type === 'magic');
      const elem = skill?.element || activeUnit.element || 'physical';
      const elemMult = getElementMultiplier(elem, hoveredUnit.weaknesses || [], hoveredUnit.resistances || []);
      const power = skill?.power ?? 1.0;

      const estDmg = isMagic
        ? calcMagicalDamage({
            mag: activeUnit.mag ?? 15,
            defMag: hoveredUnit.magDef ?? hoveredUnit.def ?? 10,
            power,
            elemMult,
          })
        : calcPhysicalDamage({
            atk: activeUnit.atk ?? 18,
            def: hoveredUnit.def ?? 10,
            power,
            flankMult: flank.mult,
            elemMult,
          });

      const flankColor = flank.code === 'BACK' ? THEME_COLORS.positive : flank.code === 'SIDE' ? '#70e0ff' : THEME_COLORS.textPrimary;
      ctx.font = `bold 14px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      drawTextShadow(ctx, `방향: ${flank.label}`, 908, 72, flankColor);

      const elemTag = elemMult > 1.0 ? '약점 1.5x!' : elemMult < 1.0 ? '내성 0.65x' : ELEMENT_LABELS[elem] || '물리';
      ctx.textAlign = 'right';
      drawTextShadow(
        ctx,
        `예상 피해 ~${estDmg} (${elemTag})`,
        1250,
        72,
        elemMult > 1 ? '#ffe875' : THEME_COLORS.textPrimary,
      );
    } else {
      ctx.font = `13px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      const statuses = Array.isArray(target.statuses) && target.statuses.length > 0
        ? `상태: ${target.statuses.map((s) => s.id || s).join(', ')}`
        : `이동 ${target.mov ?? 3} · 사거리 ${target.minRng ?? 1}~${target.rng ?? 1} · 위치 (${target.col ?? 0},${target.row ?? 0})`;
      drawTextShadow(ctx, statuses, 908, 73, THEME_COLORS.textMuted);
    }

    // Weaknesses / resistances line
    const weakList = Array.isArray(target.weaknesses) ? target.weaknesses : [];
    const lastLog = Array.isArray(battleEngine.battleLog) && battleEngine.battleLog.length > 0
      ? battleEngine.battleLog[battleEngine.battleLog.length - 1]
      : battleEngine.lastMessage;
    const weakText = weakList.length > 0
      ? `약점: ${weakList.map((w) => ELEMENT_LABELS[w] || w).join(', ')}`
      : (lastLog || '전술 포지셔닝으로 배후/측면을 노리세요');
    ctx.font = `12px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    drawTextShadow(ctx, weakText, 908, 102, THEME_COLORS.textGold);
  }

  _renderCommandMenu(ctx, battleEngine, renderer = null) {
    const activeUnit = getActiveUnit(battleEngine);
    if (!activeUnit || !isHeroUnit(activeUnit)) return;

    const menuX = 16;
    const menuY = 152;
    const menuW = 204;
    const menuH = 382;

    drawWindow(ctx, menuX, menuY, menuW, menuH, {
      alpha: 0.94,
      title: activeUnit.name || '행동 선택',
    });

    const btnW = 180;
    const btnH = 40;
    const gap = 6;

    COMMAND_DEFS.forEach((cmd, idx) => {
      const bx = menuX + 12;
      const by = menuY + 46 + idx * (btnH + gap);
      const enabled = this._canUseCommand(battleEngine, activeUnit, cmd.id);
      const isSCraftReady = cmd.id === 'scraft' && enabled;

      drawBevelButton(ctx, bx, by, btnW, btnH, cmd.label, {
        selected: !this.subMenu && idx === this.commandIndex,
        disabled: !enabled,
        accent: isSCraftReady ? '#944318' : null,
        align: 'left',
        fontSize: 17,
        subLabel: isSCraftReady ? 'READY!' : null,
        subColor: '#ffe97d',
      });
    });

    if (this.subMenu) {
      this._renderSubPanel(ctx, battleEngine, activeUnit, renderer);
    }
  }

  _renderSubPanel(ctx, battleEngine, activeUnit, renderer = null) {
    const subX = 224;
    const subY = 152;
    const subW = 364;
    const subH = 382;
    const title = this.subMenu === 'skill' ? '기술 (CP)' : this.subMenu === 'magic' ? '마법 (MP)' : '아이템';

    drawWindow(ctx, subX, subY, subW, subH, { alpha: 0.96, filigree: true, title });

    const entries =
      this.subMenu === 'item'
        ? this._getBattleItems(battleEngine)
        : this._getUnitSkills(activeUnit, this.subMenu);

    const itemW = 336;
    const itemH = 42;

    if (entries.length === 0) {
      ctx.font = `16px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      drawTextShadow(ctx, '사용 가능한 항목이 없습니다.', subX + subW / 2, subY + 140, THEME_COLORS.textMuted);
      return;
    }

    entries.slice(0, 6).forEach((entry, idx) => {
      const bx = subX + 14;
      const by = subY + 46 + idx * (itemH + 6);
      const affordable = this.subMenu === 'item' ? entry.qty > 0 : this._canPaySkill(activeUnit, entry);
      const costText = this.subMenu === 'item'
        ? `×${entry.qty}`
        : (entry.mpCost ? `MP ${entry.mpCost}` : entry.cpCost ? `CP ${entry.cpCost}` : '');

      drawBevelButton(ctx, bx, by, itemW, itemH, entry.name || entry.id, {
        selected: idx === this.subIndex,
        disabled: !affordable,
        align: 'left',
        fontSize: 16,
        subLabel: costText,
        subColor: affordable ? THEME_COLORS.textGold : '#7a6858',
        ...(this.subMenu === 'item'
          ? {
              iconImg: typeof renderer?.getItemIconImage === 'function' ? renderer.getItemIconImage(entry.id) : null,
              showIconSlot: true,
              iconBorderColor: getItemAccentColor(entry),
            }
          : {}),
      });
    });

    // Description footer
    const focused = entries[this.subIndex];
    const desc = focused?.desc || focused?.description;
    if (desc) {
      ctx.font = `13px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const lines = wrapKoreanText(ctx, desc, subW - 32);
      lines.slice(0, 2).forEach((line, i) => {
        drawTextShadow(ctx, line, subX + 16, subY + subH - 46 + i * 18, THEME_COLORS.textPrimary);
      });
    }
  }

  _renderSubModeBar(ctx, battleEngine) {
    const phase = battleEngine.phase;
    if (phase !== 'MOVE_SELECT' && phase !== 'TARGET_SELECT') return;

    drawWindow(ctx, 232, 82, 644, 56, { alpha: 0.94, cornerOrnaments: false });
    const pending = battleEngine.pendingAction || battleEngine.selectedAction || {};
    const skill = getSkillDef(pending.skillId || pending.skill || (pending.actionType !== 'item' ? pending.id : null));
    const item = getItemDef(pending.itemId || pending.item || (pending.actionType === 'item' ? pending.id : null));
    const confirmHint = this._lastInputIsTouch
      ? (this._touchPreviewCol !== null ? '같은 타일 다시 터치 / A 확정' : '터치로 미리보기 · A 확정')
      : '클릭 / Enter';
    const label = phase === 'MOVE_SELECT'
      ? `이동할 파란색 타일 선택 (${confirmHint})`
      : `대상 선택: ${skill?.name || item?.name || '기본 공격'} (${confirmHint})`;

    ctx.font = `bold 16px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    drawTextShadow(ctx, label, 250, 110, THEME_COLORS.textGold);

    drawBevelButton(ctx, 750, 92, 116, 36, '취소 (Esc)', {
      fontSize: 14,
      accent: '#631d25',
    });
  }

  _renderPartyStrip(ctx, battleEngine, renderer, time) {
    const units = battleEngine.units || [];
    const heroes = units.filter((u) => isHeroUnit(u));
    const activeUnit = getActiveUnit(battleEngine);

    const cardW = 302;
    const cardH = 92;
    const gap = 12;
    const startX = 18;
    const startY = 616;

    heroes.slice(0, 4).forEach((hero, idx) => {
      const cx = startX + idx * (cardW + gap);
      const isTurn = activeUnit && activeUnit.id === hero.id;
      const alive = isUnitAlive(hero);
      const cp = hero.cp ?? 0;
      const maxCp = hero.maxCp ?? 200;
      const sCraftReady = alive && cp >= 100;

      drawWindow(ctx, cx, startY, cardW, cardH, {
        alpha: alive ? 0.95 : 0.72,
        borderInner: isTurn ? '#fff0a6' : (sCraftReady ? '#ffcf4d' : THEME_COLORS.goldBright),
        cornerOrnaments: false,
      });

      const portrait = resolvePortrait(renderer, hero.portraitId || hero.id);
      drawPortraitBox(ctx, portrait, cx + 10, startY + 11, 70, hero.name || '?', THEME_COLORS.goldBright);

      ctx.font = `bold 15px ${FONT_FAMILY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      drawTextShadow(
        ctx,
        `${hero.name || '영웅'} Lv.${hero.level || 1}`,
        cx + 88,
        startY + 10,
        alive ? (isTurn ? '#fff6bd' : THEME_COLORS.textPrimary) : '#8f7d67',
      );

      // Glowing S-CRAFT & Overcharge badge
      if (sCraftReady) {
        const overBonus = Math.round(Math.max(0, cp - 100) / 2);
        const pillLabel = cp >= 200 ? 'MAX +50%!' : overBonus >= 5 ? `S-CRAFT +${overBonus}%` : 'S-CRAFT!';
        const pulse = 0.72 + 0.28 * Math.sin((time || 0) * 7);
        ctx.save();
        ctx.globalAlpha = pulse;
        drawBadgePill(ctx, cx + cardW - 104, startY + 7, 96, 20, pillLabel, {
          bgTop: cp >= 150 ? '#d45500' : '#c43b2b',
          bgBot: '#6b1410',
          borderColor: '#ffe778',
          textColor: '#fff5b8',
          fontSize: 11,
        });
        ctx.restore();
      }

      const barX = cx + 88;
      const barW = cardW - 100;
      const hpRatio = (hero.hp ?? 0) / Math.max(1, hero.maxHp ?? 1);
      drawBar(
        ctx,
        barX,
        startY + 32,
        barW,
        15,
        hpRatio,
        hpRatio < 0.3 ? THEME_COLORS.hpLow : THEME_COLORS.hpFill,
        '#120a08',
        `HP ${hero.hp ?? 0}/${hero.maxHp ?? 0}`,
      );

      const mpRatio = (hero.mp ?? 0) / Math.max(1, hero.maxMp ?? 1);
      drawBar(
        ctx,
        barX,
        startY + 51,
        barW,
        14,
        mpRatio,
        THEME_COLORS.mpFill,
        '#120a08',
        `MP ${hero.mp ?? 0}/${hero.maxMp ?? 0}`,
      );

      const cpRatio = Math.min(1, cp / Math.max(1, maxCp));
      drawBar(
        ctx,
        barX,
        startY + 69,
        barW,
        14,
        cpRatio,
        cp >= 150 ? '#ff7b3b' : sCraftReady ? THEME_COLORS.cpFull : THEME_COLORS.cpFill,
        '#120a08',
        `CP ${cp}/${maxCp}`,
      );
      if (maxCp > 100) {
        const tickX = barX + Math.round(barW * (100 / maxCp));
        ctx.fillStyle = sCraftReady ? '#ffffff' : 'rgba(255, 227, 148, 0.75)';
        ctx.fillRect(tickX, startY + 69, 2, 14);
      }
    });
  }

  _renderOnTileTacticalBadges(ctx, battleEngine) {
    if (!battleEngine || typeof battleEngine.estimateActionPreview !== 'function') return;
    const phase = battleEngine.phase;
    const activeUnit = getActiveUnit(battleEngine);
    if (!activeUnit || !isHeroUnit(activeUnit)) return;

    const col = this.hoverCol !== null ? this.hoverCol : this.cursorCol;
    const row = this.hoverRow !== null ? this.hoverRow : this.cursorRow;
    if (!inGridBounds(col, row)) return;

    let overrideAction = null;
    if (phase === 'TARGET_SELECT') {
      const targets = getTargetableTiles(battleEngine);
      if (targets.length > 0 && !hasTile(targets, col, row)) return;
    } else if (phase === 'PLAYER_COMMAND' && !this.subMenu) {
      const hoveredEnemy = (battleEngine.units || []).find(
        (u) => isUnitAlive(u) && !isHeroUnit(u) && u.col === col && u.row === row
      );
      if (!hoveredEnemy) return;
      overrideAction = { actionType: 'attack', id: null };
    } else {
      return;
    }

    const previews = battleEngine.estimateActionPreview(col, row, overrideAction) || [];
    if (previews.length === 0) return;

    ctx.save();
    for (const p of previews) {
      const tags = [];
      if (p.kind === 'heal') {
        tags.push(`+${p.amount}`);
      } else if (p.kind === 'damage') {
        tags.push(`≈${p.amount}`);
      } else {
        tags.push('지원');
      }
      if (p.flank === 'BACK') tags.push('배후×1.3');
      else if (p.flank === 'SIDE') tags.push('측면×1.15');
      if (p.elemRelation === 'weak') tags.push('약점!');
      else if (p.elemRelation === 'resist') tags.push('내성');
      if (p.hasCombo) tags.push('연계!');
      if (p.knockback) tags.push('밀치기');

      const badgeText = tags.join(' · ');
      ctx.font = `bold 12px ${FONT_FAMILY}`;
      const tw = Math.max(76, Math.min(220, (ctx.measureText?.(badgeText)?.width || badgeText.length * 8) + 20));
      const bh = 24;
      const cx = Math.round((BATTLE_ORIGIN_X + (p.col + 0.5) * BATTLE_CELL_W) * PIXEL_SCALE);
      const by = Math.max(82, Math.round((BATTLE_ORIGIN_Y + p.row * BATTLE_CELL_H) * PIXEL_SCALE - 30));
      const bx = Math.max(12, Math.min(DISPLAY_WIDTH - tw - 12, Math.round(cx - tw * 0.5)));

      const borderCol = p.kind === 'heal'
        ? THEME_COLORS.positive
        : p.flank === 'BACK'
          ? '#6dffb3'
          : p.elemRelation === 'weak'
            ? '#ffe066'
            : p.flank === 'SIDE'
              ? '#70e4ff'
              : THEME_COLORS.goldBright;

      drawBadgePill(ctx, bx, by, tw, bh, badgeText, {
        bgTop: p.kind === 'heal' ? 'rgba(18, 68, 42, 0.94)' : 'rgba(38, 16, 20, 0.94)',
        bgBot: 'rgba(12, 7, 9, 0.96)',
        borderColor: borderCol,
        textColor: borderCol,
        fontSize: 12,
      });
    }
    ctx.restore();
  }

  _renderSCraftCutIn(ctx, cutIn, renderer, time) {
    if (!cutIn) return;
    const bannerY = 215;
    const bannerH = 250;

    ctx.save();
    ctx.fillStyle = 'rgba(8, 4, 16, 0.72)';
    ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);

    // Dramatic crimson-gold band
    if (typeof ctx.createLinearGradient === 'function') {
      const grad = ctx.createLinearGradient(0, bannerY, DISPLAY_WIDTH, bannerY + bannerH);
      if (grad && typeof grad.addColorStop === 'function') {
        grad.addColorStop(0, '#4f0c1e');
        grad.addColorStop(0.5, '#9e1c30');
        grad.addColorStop(1, '#260a1e');
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = '#7a1628';
      }
    } else {
      ctx.fillStyle = '#7a1628';
    }
    ctx.fillRect(0, bannerY, DISPLAY_WIDTH, bannerH);

    // Animated speed lines
    const t = time || this.elapsed;
    ctx.fillStyle = 'rgba(255, 224, 128, 0.25)';
    for (let i = 0; i < 12; i += 1) {
      const ly = bannerY + 14 + i * 20;
      const offset = ((t * 950 + i * 190) % (DISPLAY_WIDTH + 300)) - 300;
      ctx.fillRect(offset, ly, 240, 2);
    }

    // Gold top & bottom trim
    ctx.fillStyle = THEME_COLORS.goldBright;
    ctx.fillRect(0, bannerY, DISPLAY_WIDTH, 4);
    ctx.fillRect(0, bannerY + bannerH - 4, DISPLAY_WIDTH, 4);

    const unit = cutIn.unit || {};
    const skill = getSkillDef(cutIn.skill || cutIn.skillId) || {};
    const portrait = resolvePortrait(renderer, cutIn.portraitId || unit.portraitId || unit.id);
    const heroName = cutIn.heroName || unit.name || '영웅';
    const title = cutIn.title || unit.title || 'S-CRAFT ACTIVATION';
    const skillName = cutIn.skillName || skill.name || '초필살기 발동!';

    drawPortraitBox(ctx, portrait, 130, bannerY + 25, 200, heroName, '#ffe885');

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 20px ${FONT_FAMILY}`;
    drawTextShadow(ctx, `★ S-CRAFT · ${heroName} (${title})`, 368, bannerY + 76, '#ffd875');

    ctx.font = `bold 52px ${FONT_FAMILY}`;
    drawTextShadow(ctx, skillName, 368, bannerY + 146, '#ffffff', 'rgba(30, 0, 10, 0.95)');

    ctx.font = `bold 18px ${FONT_FAMILY}`;
    drawTextShadow(ctx, skill.desc || skill.description || '잠재된 성흔의 힘이 폭발한다!', 372, bannerY + 206, '#ffe7c4');

    ctx.restore();
  }

  _renderVictoryModal(ctx, battleEngine, renderer) {
    const rewards = battleEngine.victorySummary || battleEngine.rewards || battleEngine.victoryData || {};
    const mx = 290;
    const my = 110;
    const mw = 700;
    const mh = 492;

    ctx.save();
    ctx.fillStyle = 'rgba(10, 4, 3, 0.72)';
    ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);

    drawWindow(ctx, mx, my, mw, mh, { alpha: 0.97, filigree: true, title: '전투 승리 · VICTORY' });

    ctx.font = `bold 28px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    drawTextShadow(ctx, '전투에서 승리했습니다!', mx + mw / 2, my + 40, THEME_COLORS.goldHighlight);

    // XP and Gold summary box
    drawWindow(ctx, mx + 36, my + 88, mw - 72, 68, { alpha: 0.85, cornerOrnaments: false });
    ctx.font = `bold 21px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    drawTextShadow(ctx, `획득 경험치: +${rewards.xpGained ?? rewards.xp ?? 0} XP`, mx + 64, my + 110, '#78e8ff');
    ctx.textAlign = 'right';
    drawTextShadow(ctx, `획득 골드: +${rewards.goldGained ?? rewards.gold ?? 0} G`, mx + mw - 64, my + 110, THEME_COLORS.goldHighlight);

    // Drops
    ctx.font = `bold 17px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    drawTextShadow(ctx, '전리품', mx + 40, my + 172, THEME_COLORS.textGold);
    const drops = Array.isArray(rewards.drops) ? rewards.drops : [];
    if (drops.length === 0) {
      ctx.font = `15px ${FONT_FAMILY}`;
      drawTextShadow(ctx, '없음', mx + 48, my + 202, THEME_COLORS.textMuted);
    } else {
      ctx.font = `16px ${FONT_FAMILY}`;
      drops.slice(0, 4).forEach((d, idx) => {
        const itemId = typeof d === 'string' ? d : (d.itemId || d.id);
        const qty = typeof d === 'object' ? (d.qty ?? d.count ?? 1) : 1;
        const name = ITEMS?.[itemId]?.name || d.name || itemId;
        const iy = my + 198 + idx * 30;
        drawItemIconBox(
          ctx,
          typeof renderer?.getItemIconImage === 'function' ? renderer.getItemIconImage(itemId) : null,
          mx + 44,
          iy,
          26,
          { borderColor: getItemAccentColor(ITEMS?.[itemId]) },
        );
        ctx.font = `16px ${FONT_FAMILY}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        drawTextShadow(ctx, `${name} ×${qty}`, mx + 78, iy + 4, THEME_COLORS.textPrimary);
      });
    }

    // Level-ups
    ctx.font = `bold 17px ${FONT_FAMILY}`;
    drawTextShadow(ctx, '성장 & 레벨업', mx + 360, my + 172, THEME_COLORS.textGold);
    const levelUps = Array.isArray(rewards.levelUps) ? rewards.levelUps : [];
    if (levelUps.length === 0) {
      ctx.font = `15px ${FONT_FAMILY}`;
      drawTextShadow(ctx, '파티 전원 경험치 획득', mx + 368, my + 202, THEME_COLORS.textMuted);
    } else {
      levelUps.slice(0, 4).forEach((lu, idx) => {
        const ly = my + 202 + idx * 46;
        const portrait = resolvePortrait(renderer, lu.heroId || lu.portraitId);
        drawPortraitBox(ctx, portrait, mx + 364, ly, 38, lu.name || lu.heroId || '?', THEME_COLORS.positive);
        ctx.font = `bold 15px ${FONT_FAMILY}`;
        drawTextShadow(
          ctx,
          `${lu.name || lu.heroId}  Lv.${lu.fromLevel ?? '?'} → Lv.${lu.toLevel ?? lu.level ?? '?'}`,
          mx + 412,
          ly + 4,
          THEME_COLORS.positive,
        );
        const newSkills = lu.unlockedSkills || lu.learnedSkills;
        if (newSkills?.length) {
          const sNames = newSkills.map((sid) => SKILLS?.[sid]?.name || sid).join(', ');
          ctx.font = `13px ${FONT_FAMILY}`;
          drawTextShadow(ctx, `습득: ${sNames}`, mx + 412, ly + 23, '#ffe794');
        }
      });
    }

    drawBevelButton(ctx, 510, 536, 260, 46, '확인 (Enter / 클릭)', {
      selected: true,
      hovered: true,
      fontSize: 18,
    });
    ctx.restore();
  }

  _renderDefeatModal(ctx) {
    const mx = 370;
    const my = 200;
    const mw = 540;
    const mh = 296;

    ctx.save();
    ctx.fillStyle = 'rgba(12, 4, 8, 0.76)';
    ctx.fillRect(0, 0, DISPLAY_WIDTH, DISPLAY_HEIGHT);

    drawWindow(ctx, mx, my, mw, mh, {
      alpha: 0.97,
      filigree: true,
      bgTop: '#2c1218',
      bgBot: '#13080b',
      borderInner: '#e0667a',
      title: '전멸 · DEFEAT',
    });

    ctx.font = `bold 26px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    drawTextShadow(ctx, '파티가 전멸했습니다...', mx + mw / 2, my + 48, '#ff9aa8');

    ctx.font = `16px ${FONT_FAMILY}`;
    const lines = wrapKoreanText(
      ctx,
      '전투 시작 시점의 상태로 즉시 재도전하거나 타이틀 화면으로 돌아갈 수 있습니다.',
      mw - 68,
    );
    lines.forEach((line, i) => {
      drawTextShadow(ctx, line, mx + mw / 2, my + 104 + i * 26, '#e7d9e4');
    });

    drawBevelButton(ctx, 416, 422, 214, 48, '전투 재도전 (Retry)', {
      selected: this.defeatIndex === 0,
      hovered: this.defeatIndex === 0,
      accent: '#28528f',
      fontSize: 17,
    });
    drawBevelButton(ctx, 650, 422, 214, 48, '타이틀로', {
      selected: this.defeatIndex === 1,
      hovered: this.defeatIndex === 1,
      accent: '#632334',
      fontSize: 17,
    });

    ctx.restore();
  }

  _renderFloatingTexts(ctx, battleEngine) {
    const list = Array.isArray(battleEngine?.floatingTexts) ? battleEngine.floatingTexts : [];
    if (list.length === 0) return;

    ctx.save();
    for (const ft of list) {
      const maxT = Math.max(0.1, ft.maxTimer || 0.9);
      const prog = Math.max(0, Math.min(1, 1 - (ft.timer || 0) / maxT));
      const alpha = prog > 0.72 ? Math.max(0, (1 - prog) / 0.28) : 1;
      const rise = prog * 44;
      const pop = ft.isCrit && prog < 0.16 ? 1 + (0.16 - prog) * 2.2 : 1;
      const tx = Math.round((BATTLE_ORIGIN_X + (ft.col + 0.5) * BATTLE_CELL_W) * PIXEL_SCALE);
      const ty = Math.round((BATTLE_ORIGIN_Y + (ft.row + 0.25) * BATTLE_CELL_H) * PIXEL_SCALE + (ft.yOffset || 0) * 1.35 - rise);

      ctx.save();
      ctx.globalAlpha = alpha;
      if (pop !== 1 && typeof ctx.translate === 'function' && typeof ctx.scale === 'function') {
        ctx.translate(tx, ty);
        ctx.scale(pop, pop);
        ctx.font = `bold ${ft.isCrit ? 24 : 20}px ${FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawTextShadow(ctx, ft.text, 0, 0, ft.color || '#ffffff', '#090304');
      } else {
        ctx.font = `bold ${ft.isCrit ? 24 : 20}px ${FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        drawTextShadow(ctx, ft.text, tx, ty, ft.color || '#ffffff', '#090304');
      }
      ctx.restore();
    }
    ctx.restore();
  }

  _renderBattleBanner(ctx, battleEngine) {
    const b = battleEngine?.banner;
    if (!b || !b.text) return;
    ctx.save();
    const bw = 540;
    const bh = b.subtext ? 58 : 40;
    const bx = Math.round((DISPLAY_WIDTH - bw) / 2);
    const by = 88;
    drawWindow(ctx, bx, by, bw, bh, {
      alpha: 0.92,
      borderInner: b.color || THEME_COLORS.goldBright,
      cornerOrnaments: false,
    });
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 20px ${FONT_FAMILY}`;
    drawTextShadow(ctx, b.text, DISPLAY_WIDTH / 2, b.subtext ? by + 20 : by + bh / 2, b.color || THEME_COLORS.goldHighlight);
    if (b.subtext) {
      ctx.font = `13px ${FONT_FAMILY}`;
      drawTextShadow(ctx, b.subtext, DISPLAY_WIDTH / 2, by + 42, THEME_COLORS.textPrimary);
    }
    ctx.restore();
  }

  render(ctx, battleEngine, renderer = null, time = 0) {
    if (!ctx || !battleEngine) return;
    this._syncButtons(battleEngine, {});

    this._renderTurnOrderBar(ctx, battleEngine, renderer);
    this._renderHoveredInfoCard(ctx, battleEngine);
    this._renderPartyStrip(ctx, battleEngine, renderer, time);
    this._renderOnTileTacticalBadges(ctx, battleEngine);

    const phase = battleEngine.phase;
    if (phase === 'PLAYER_COMMAND') {
      this._renderCommandMenu(ctx, battleEngine, renderer);
    } else if (phase === 'MOVE_SELECT' || phase === 'TARGET_SELECT') {
      this._renderSubModeBar(ctx, battleEngine);
    }

    this._renderFloatingTexts(ctx, battleEngine);
    if (phase !== 'VICTORY' && phase !== 'DEFEAT' && !battleEngine.sCraftCutIn) {
      this._renderBattleBanner(ctx, battleEngine);
    }

    if (battleEngine.sCraftCutIn) {
      this._renderSCraftCutIn(ctx, battleEngine.sCraftCutIn, renderer, time);
    }

    if (phase === 'VICTORY') {
      this._renderVictoryModal(ctx, battleEngine, renderer);
    } else if (phase === 'DEFEAT') {
      this._renderDefeatModal(ctx);
    }
  }
}
