import {
  VIRTUAL_WIDTH,
  VIRTUAL_HEIGHT,
  DISPLAY_WIDTH,
  BATTLE_CELL_W,
  BATTLE_CELL_H,
  BATTLE_ORIGIN_X,
  BATTLE_ORIGIN_Y,
} from '../core/constants.mjs';
import { PALETTE } from './palette.mjs';
import { safeNum, safeInt } from './surface.mjs';
import { SANS_FONT_STACK } from '../core/fonts.mjs';

const MAX_AMBIENT = 48;
const MAX_PARTICLES = 900;

/** 분위기 입자 종류별 최대 개수. 안개·빛 먼지는 적게, 홀씨는 많이. */
const AMBIENT_LIMIT = Object.freeze({
  leaves: 26,
  petals: 22,
  pollen: 34,
  fireflies: 22,
  motes: 34,
  embers: 48,
  butterflies: 4,
  ash: 30,
});

const snapHalf = (v) => Math.round(safeNum(v, 0) * 2) / 2;

/** 원소별 명중 잔광 색. */
const IMPACT_TINT = Object.freeze({
  fire: ['#fff2c0', '#ff9a3c', '#e2401c'],
  ice: ['#f2fcff', '#8adcff', '#3f86d8'],
  lightning: ['#ffffff', '#ffe45c', '#c89a1c'],
  wind: ['#f4ffe8', '#9cf0a0', '#3c9a5c'],
  holy: ['#ffffff', '#ffe9a0', '#d8a03c'],
  dark: ['#f6dcff', '#b46cf0', '#5a2490'],
  physical: ['#ffffff', '#ffe2b0', '#c8783c'],
});

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.slashes = [];
    this.arrows = [];
    this.rings = [];
    this.bolts = [];
    this.flashes = [];
    this.shocks = [];
    this.floatingTexts = [];
    this.banners = [];
    this.shakeTime = 0;
    this.shakeDuration = 0;
    this.shakeIntensity = 0;
    this.shakeDir = null;
    this._seed = 1337;
  }

  _rand() {
    this._seed = (this._seed * 1664525 + 1013904223) >>> 0;
    return this._seed / 4294967296;
  }

  clear() {
    this.particles.length = 0;
    this.slashes.length = 0;
    this.arrows.length = 0;
    this.rings.length = 0;
    this.bolts.length = 0;
    this.flashes.length = 0;
    this.shocks.length = 0;
    this.floatingTexts.length = 0;
    this.banners.length = 0;
    this.shakeTime = 0;
    this.shakeDuration = 0;
    this.shakeIntensity = 0;
    this.shakeDir = null;
  }

  /**
   * 맵 분위기 입자를 화면 안에 한 개 뿌린다.
   * leaves·petals(낙엽·꽃잎), pollen(홀씨), fireflies(반딧불), motes(빛 먼지),
   * embers·ash(불티·재), butterflies(나비)
   */
  spawnAmbient(kind = 'leaves', camX = 0, camY = 0, viewW = VIRTUAL_WIDTH, viewH = VIRTUAL_HEIGHT) {
    const cx = safeNum(camX, 0);
    const cy = safeNum(camY, 0);
    const vw = Math.max(160, safeNum(viewW, VIRTUAL_WIDTH));
    const vh = Math.max(120, safeNum(viewH, VIRTUAL_HEIGHT));
    const ambientCount = this.particles.reduce((acc, p) => acc + (p.ambient ? 1 : 0), 0);
    if (ambientCount >= MAX_AMBIENT) return;
    const limit = AMBIENT_LIMIT[kind] ?? MAX_AMBIENT;
    const sameKind = this.particles.reduce((acc, p) => acc + (p.ambient && p.kind === kind ? 1 : 0), 0);
    if (sameKind >= limit) return;

    if (kind === 'pollen' || kind === 'motes') {
      const warm = kind === 'pollen';
      this.particles.push({
        ambient: true,
        kind,
        x: cx + this._rand() * vw,
        y: cy + this._rand() * vh,
        vx: (warm ? 5 : 2) + (this._rand() - 0.5) * 6,
        vy: -(2 + this._rand() * 5),
        size: this._rand() > 0.72 ? 1.5 : 1,
        life: 0,
        maxLife: 3.4 + this._rand() * 2.8,
        phase: this._rand() * Math.PI * 2,
        sway: warm ? 7 : 4,
        color: warm ? '#fff6cf' : '#dfe6ff',
        halo: warm ? 'rgba(255, 240, 170, 0.20)' : 'rgba(170, 190, 255, 0.16)',
      });
    } else if (kind === 'fireflies') {
      this.particles.push({
        ambient: true,
        kind,
        x: cx + this._rand() * vw,
        y: cy + vh * 0.12 + this._rand() * vh * 0.84,
        vx: (this._rand() - 0.5) * 12,
        vy: (this._rand() - 0.5) * 8,
        size: 1.5,
        life: 0,
        maxLife: 4.2 + this._rand() * 3.2,
        phase: this._rand() * Math.PI * 2,
        sway: 12,
        blink: 2.2 + this._rand() * 2.4,
        color: '#eaffa0',
        halo: 'rgba(190, 255, 110, 0.24)',
      });
    } else if (kind === 'butterflies') {
      const tint = ['#ffd9f2', '#ffe58a', '#bfe6ff'][Math.floor(this._rand() * 3)];
      this.particles.push({
        ambient: true,
        kind,
        x: cx + this._rand() * vw,
        y: cy + this._rand() * vh,
        vx: (this._rand() > 0.5 ? 1 : -1) * (12 + this._rand() * 10),
        vy: (this._rand() - 0.5) * 8,
        size: 2,
        life: 0,
        maxLife: 7 + this._rand() * 4,
        phase: this._rand() * Math.PI * 2,
        sway: 16,
        color: tint,
      });
    } else if (kind === 'ash') {
      this.particles.push({
        ambient: true,
        kind,
        x: cx + this._rand() * vw,
        y: cy - 6 + this._rand() * vh * 0.6,
        vx: (this._rand() - 0.5) * 10,
        vy: 8 + this._rand() * 10,
        size: this._rand() > 0.7 ? 1.5 : 1,
        life: 0,
        maxLife: 3.5 + this._rand() * 2,
        phase: this._rand() * Math.PI * 2,
        sway: 9,
        color: this._rand() > 0.5 ? '#b8aeb8' : '#8d7f92',
      });
    } else if (kind === 'petals') {
      const tint = ['#ffc9de', '#ffe3ee', '#f79cbe'][Math.floor(this._rand() * 3)];
      this.particles.push({
        ambient: true,
        kind: 'leaves',
        x: cx + this._rand() * (vw + 60),
        y: cy - 8 + this._rand() * vh * 0.5,
        vx: -(14 + this._rand() * 16),
        vy: 12 + this._rand() * 12,
        size: 2,
        life: 0,
        maxLife: 3.6 + this._rand() * 2.0,
        phase: this._rand() * Math.PI * 2,
        color: tint,
        glow: '#ffffff',
      });
    } else if (kind === 'embers') {
      const ramp = PALETTE.fire;
      this.particles.push({
        ambient: true,
        kind: 'embers',
        x: cx + this._rand() * vw,
        y: cy + vh * (0.4 + this._rand() * 0.65),
        vx: (this._rand() - 0.5) * 14,
        vy: -(16 + this._rand() * 24),
        size: this._rand() > 0.65 ? 2 : 1,
        life: 0,
        maxLife: 1.6 + this._rand() * 1.4,
        phase: this._rand() * Math.PI * 2,
        color: this._rand() > 0.5 ? ramp[1] : ramp[2],
        glow: ramp[0],
        halo: 'rgba(255, 120, 40, 0.18)',
      });
    } else {
      const cols = [PALETTE.leaf[0], PALETTE.leaf[1], PALETTE.gold[1]];
      this.particles.push({
        ambient: true,
        kind: 'leaves',
        x: cx + this._rand() * (vw + 60),
        y: cy - 8 + this._rand() * 40,
        vx: -(12 + this._rand() * 18),
        vy: 14 + this._rand() * 18,
        size: 2,
        life: 0,
        maxLife: 3.2 + this._rand() * 2.0,
        phase: this._rand() * Math.PI * 2,
        color: cols[Math.floor(this._rand() * cols.length)],
        glow: PALETTE.leaf[0],
      });
    }
  }

  /**
   * Spawns a crisp diagonal blade slash arc + metallic hit sparks at (vx, vy).
   */
  spawnSlash(vx, vy, color = '#ffffff') {
    const x = safeNum(vx, 0);
    const y = safeNum(vy, 0);
    const col = color || '#ffffff';

    this.slashes.push({
      x,
      y,
      color: col,
      angle: this._rand() > 0.5 ? 1 : -1,
      life: 0,
      maxLife: 0.30,
    });

    for (let i = 0; i < 12; i += 1) {
      const ang = (Math.PI * 2 * i) / 12 + this._rand() * 0.4;
      const spd = 48 + this._rand() * 82;
      this.particles.push({
        ambient: false,
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: i % 3 === 0 ? 2 : 1,
        life: 0,
        maxLife: 0.25 + this._rand() * 0.22,
        phase: 0,
        color: i % 2 === 0 ? '#ffffff' : col,
        gravity: 95,
      });
    }
  }

  /**
   * Spawns pixel dust puffs behind footsteps or dash takeoffs.
   */
  spawnDust(vx, vy, count = 4, color = '#d6c29f') {
    const x = safeNum(vx, 0);
    const y = safeNum(vy, 0);
    for (let i = 0; i < count; i += 1) {
      this.particles.push({
        ambient: false,
        x: x + (this._rand() - 0.5) * 10,
        y: y + (this._rand() - 0.5) * 4,
        vx: (this._rand() - 0.5) * 26,
        vy: -(8 + this._rand() * 14),
        size: i % 2 === 0 ? 3 : 2,
        life: 0,
        maxLife: 0.26 + this._rand() * 0.14,
        phase: 0,
        color: i === 0 ? '#efe3cb' : color,
        gravity: -8,
      });
    }
  }

  /**
   * Spawns a luminous elemental casting ring under a unit's feet.
   */
  spawnCastCircle(vx, vy, element = 'holy') {
    const key = element in PALETTE ? element : 'holy';
    const ramp = PALETTE[key] || PALETTE.holy;
    this.rings.push({
      x: safeNum(vx, 0),
      y: safeNum(vy, 0),
      element: key,
      colorOuter: ramp[2],
      colorInner: ramp[0],
      maxRadius: 19,
      life: 0,
      maxLife: 0.34,
    });
    for (let i = 0; i < 8; i += 1) {
      this.particles.push({
        ambient: false,
        x: safeNum(vx, 0) + (this._rand() - 0.5) * 20,
        y: safeNum(vy, 0) + 2,
        vx: (this._rand() - 0.5) * 10,
        vy: -(24 + this._rand() * 26),
        size: 2,
        life: 0,
        maxLife: 0.32 + this._rand() * 0.16,
        phase: 0,
        color: ramp[i % 2],
        gravity: 0,
      });
    }
  }

  /** 명중 순간의 십자 섬광. */
  spawnFlash(vx, vy, size = 16, color = '#ffffff', maxLife = 0.13) {
    this.flashes.push({ x: safeNum(vx, 0), y: safeNum(vy, 0), size, color, life: 0, maxLife });
  }

  /** 바닥을 따라 퍼지는 충격파 고리. */
  spawnShockwave(vx, vy, radius = 30, color = '#ffe2b0', maxLife = 0.34, width = 3) {
    this.shocks.push({ x: safeNum(vx, 0), y: safeNum(vy, 0), radius, color, width, life: 0, maxLife });
  }

  /** 진행 방향으로 길게 늘어나는 불꽃 줄기. dir(라디안)을 주면 그쪽으로 부채꼴로 튄다. */
  spawnSparks(vx, vy, count = 10, colors = IMPACT_TINT.physical, { dir = null, spread = 1.1, speed = 150, gravity = 260 } = {}) {
    const x = safeNum(vx, 0);
    const y = safeNum(vy, 0);
    for (let i = 0; i < count; i += 1) {
      const ang = dir === null
        ? this._rand() * Math.PI * 2
        : dir + (this._rand() - 0.5) * spread * 2;
      const spd = speed * (0.45 + this._rand() * 0.75);
      this.particles.push({
        ambient: false,
        kind: 'streak',
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.8 - 24,
        size: i % 3 === 0 ? 1.5 : 1,
        life: 0,
        maxLife: 0.18 + this._rand() * 0.20,
        phase: 0,
        color: colors[i % colors.length],
        gravity,
        drag: 3.4,
      });
    }
  }

  /** 회전하며 떨어지는 파편(저지·격파). */
  spawnShards(vx, vy, count = 14, colors = ['#ffffff', '#ffd77a', '#ff8c5a']) {
    const x = safeNum(vx, 0);
    const y = safeNum(vy, 0);
    for (let i = 0; i < count; i += 1) {
      const ang = -Math.PI * 0.5 + (this._rand() - 0.5) * Math.PI * 1.7;
      const spd = 60 + this._rand() * 110;
      this.particles.push({
        ambient: false,
        kind: 'shard',
        x: x + (this._rand() - 0.5) * 14,
        y: y + (this._rand() - 0.5) * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2 + this._rand() * 2.5,
        life: 0,
        maxLife: 0.45 + this._rand() * 0.40,
        phase: this._rand() * 6,
        color: colors[i % colors.length],
        gravity: 330,
      });
    }
  }

  _gridToPixel(col, row, yRatio = 0.56) {
    return {
      x: BATTLE_ORIGIN_X + (safeNum(col, 0) + 0.5) * BATTLE_CELL_W,
      y: BATTLE_ORIGIN_Y + (safeNum(row, 0) + yRatio) * BATTLE_CELL_H,
    };
  }

  /**
   * Translates high-level BattleEngine VFX IDs and grid coordinates into crisp pixel-art effects.
   */
  spawnBattleVfx(vfxId, col, row, opts = {}) {
    const id = String(vfxId || 'hit');
    const center = this._gridToPixel(col, row, 0.54);
    const feet = this._gridToPixel(col, row, 0.85);

    if (id === 'walk_dust' || id === 'dash_dust') {
      this.spawnDust(feet.x, feet.y, id === 'dash_dust' ? 6 : 3);
      return;
    }

    if (id === 'impact' || id === 'impact_crit') {
      const crit = id === 'impact_crit';
      const tint = IMPACT_TINT[opts.element] || IMPACT_TINT.physical;
      let dir = null;
      if (Number.isFinite(opts.fromCol) && Number.isFinite(opts.fromRow) && (opts.fromCol !== col || opts.fromRow !== row)) {
        dir = Math.atan2(row - opts.fromRow, col - opts.fromCol);
      }
      this.spawnFlash(center.x, center.y, crit ? 30 : 17, tint[0], crit ? 0.18 : 0.11);
      this.spawnSparks(center.x, center.y, crit ? 22 : 10, tint, { dir, speed: crit ? 220 : 150 });
      this.spawnDust(feet.x, feet.y, crit ? 5 : 2);
      if (crit) {
        this.spawnShockwave(feet.x, feet.y, 40, tint[1], 0.36, 4);
        this.triggerShake(5, 0.26);
      }
      return;
    }

    if (id === 'defeat_burst') {
      const tint = opts.isBoss ? ['#ffffff', '#ffb4d0', '#d83a78'] : ['#ffffff', '#ffe2a0', '#ff9a5c'];
      this.spawnFlash(center.x, center.y, opts.isBoss ? 60 : 24, '#ffffff', opts.isBoss ? 0.4 : 0.16);
      this.spawnShockwave(feet.x, feet.y, opts.isBoss ? 90 : 34, tint[1], opts.isBoss ? 0.7 : 0.4, opts.isBoss ? 6 : 3);
      for (let i = 0; i < (opts.isBoss ? 46 : 20); i += 1) {
        this.particles.push({
          ambient: false,
          kind: 'mote',
          x: center.x + (this._rand() - 0.5) * 26,
          y: center.y + (this._rand() - 0.5) * 30,
          vx: (this._rand() - 0.5) * 26,
          vy: -(20 + this._rand() * 52),
          size: this._rand() > 0.6 ? 2 : 1.5,
          life: 0,
          maxLife: 0.6 + this._rand() * 0.7,
          phase: this._rand() * 6,
          color: tint[i % 3],
          halo: 'rgba(255, 220, 170, 0.20)',
          gravity: -12,
        });
      }
      return;
    }

    if (id === 'break_shatter') {
      this.spawnFlash(center.x, center.y - 4, 40, '#ffffff', 0.22);
      this.spawnShockwave(feet.x, feet.y, 52, '#8fe8ff', 0.46, 5);
      this.spawnShards(center.x, center.y - 4, 22, ['#ffffff', '#9cecff', '#4aa8ff', '#ffe27a']);
      this.triggerShake(6, 0.32);
      return;
    }

    if (id === 'danger_mark') {
      this.spawnShockwave(feet.x, feet.y - 4, 20, '#ff5a78', 0.5, 2);
      for (let i = 0; i < 4; i += 1) {
        this.particles.push({
          ambient: false,
          kind: 'mote',
          x: feet.x + (this._rand() - 0.5) * 34,
          y: feet.y - this._rand() * 16,
          vx: 0,
          vy: -(16 + this._rand() * 22),
          size: 1.5,
          life: 0,
          maxLife: 0.5 + this._rand() * 0.3,
          phase: 0,
          color: i % 2 ? '#ff5a78' : '#ffb0c0',
          gravity: 0,
        });
      }
      return;
    }

    if (id === 'cast_circle') {
      this.spawnCastCircle(feet.x, feet.y, opts.element || 'holy');
      return;
    }

    if (id === 'arrow_fly') {
      const from = this._gridToPixel(opts.fromCol ?? col, opts.fromRow ?? row, 0.5);
      const duration = Math.max(0.12, Math.min(0.32, safeNum(opts.duration, 0.2)));
      const dist = Math.hypot(center.x - from.x, center.y - from.y);
      const arrowLife = Math.max(0.10, duration);
      this.arrows.push({
        x1: from.x,
        y1: from.y,
        x2: center.x,
        y2: center.y,
        life: 0,
        maxLife: dist > 1 ? arrowLife : 0.14,
        bursted: false,
      });
      return;
    }

    if (id === 'slash' || id === 'hit' || id === 'claw') {
      this.spawnSlash(center.x, center.y, id === 'claw' ? PALETTE.crimson[0] : '#ffffff');
      if (opts.isCrit) this.triggerShake(3.5, 0.22);
    } else if (id === 'slash_red' || id === 'fire_slash') {
      this.spawnSlash(center.x, center.y, PALETTE.crimson[1]);
      this.spawnSlash(center.x, center.y, PALETTE.fire[1]);
      if (id === 'fire_slash') this.spawnMagic(center.x, center.y, 'fire');
      this.triggerShake(3, 0.2);
    } else if (id === 'slash_cyan') {
      this.spawnSlash(center.x, center.y, PALETTE.ice[1]);
      this.spawnSlash(center.x, center.y, PALETTE.ice[0]);
      this.triggerShake(3, 0.2);
    } else if (id === 'stone_slam' || id === 'slime_splash' || id === 'earth') {
      this.spawnMagic(center.x, center.y, id === 'slime_splash' ? 'ice' : 'fire');
      this.spawnDust(feet.x, feet.y, 7);
      this.triggerShake(3, 0.22);
    } else if (id.startsWith('arrow_')) {
      const colAccent = id === 'arrow_venom' ? PALETTE.dark[1] : id === 'arrow_heavy' ? PALETTE.gold[0] : PALETTE.emerald[0];
      this.spawnSlash(center.x, center.y, colAccent);
      if (id === 'arrow_venom') this.spawnMagic(center.x, center.y, 'dark');
    } else if (id.includes('fire') || id === 'meteor_flare') {
      this.spawnMagic(center.x, center.y, 'fire');
      if (id === 'meteor_flare' || id === 'fire_burst') this.triggerShake(4.5, 0.28);
    } else if (id.includes('ice')) {
      this.spawnMagic(center.x, center.y, 'ice');
    } else if (id.includes('thunder') || id === 'lightning') {
      this.spawnMagic(center.x, center.y, 'lightning');
      this.triggerShake(3.5, 0.22);
    } else if (id.includes('holy') || id.includes('shield') || id === 'buff_gold') {
      this.spawnMagic(center.x, center.y, 'holy');
    } else if (id.includes('dark') || id === 'buff_arcane') {
      this.spawnMagic(center.x, center.y, 'dark');
    } else if (id.includes('heal') || id === 'roots' || id === 'buff_emerald') {
      this.spawnMagic(center.x, center.y, 'heal');
    } else if (id.includes('buff_crimson')) {
      this.spawnMagic(center.x, center.y, 'fire');
    } else if (id.startsWith('ult_')) {
      const elem = id === 'ult_holy' ? 'holy'
        : id === 'ult_wind' ? 'heal'
        : id === 'ult_astral' ? 'lightning'
        : id === 'ult_abyss' ? 'dark'
        : 'fire';
      this.spawnSlash(center.x, center.y, '#ffe875');
      this.spawnSlash(center.x, center.y, PALETTE[elem === 'heal' ? 'emerald' : elem][0]);
      this.spawnMagic(center.x, center.y, elem);
      this.triggerShake(5.5, 0.34);
    } else {
      this.spawnSlash(center.x, center.y, '#ffffff');
    }
  }

  emit(vfxId, col, row, opts = {}) {
    this.spawnBattleVfx(vfxId, col, row, opts);
  }

  spawn(vfxId, col, row, opts = {}) {
    this.spawnBattleVfx(vfxId, col, row, opts);
  }

  /**
   * Spawns an animated feathered arrow from (x1, y1) to (x2, y2).
   */
  spawnArrow(x1, y1, x2, y2) {
    const sx = safeNum(x1, 0);
    const sy = safeNum(y1, 0);
    const ex = safeNum(x2, sx);
    const ey = safeNum(y2, sy);
    const dist = Math.hypot(ex - sx, ey - sy);
    const duration = Math.max(0.16, Math.min(0.45, dist / 650));

    this.arrows.push({
      x1: sx,
      y1: sy,
      x2: ex,
      y2: ey,
      life: 0,
      maxLife: duration,
      bursted: false,
    });
  }

  /**
   * Spawns element-specific pixel magic bursts ('fire'|'ice'|'lightning'|'holy'|'dark'|'heal').
   */
  spawnMagic(vx, vy, element = 'fire') {
    const x = safeNum(vx, 0);
    const y = safeNum(vy, 0);
    const key = element in PALETTE ? element : 'fire';
    const ramp = PALETTE[key] || PALETTE.fire;

    this.rings.push({
      x,
      y,
      element: key,
      colorOuter: ramp[2],
      colorInner: ramp[0],
      maxRadius: key === 'holy' || key === 'dark' ? 28 : 22,
      life: 0,
      maxLife: 0.45,
    });

    if (key === 'lightning') {
      // Jagged sky-to-target thunderbolts
      for (let b = 0; b < 2; b += 1) {
        const pts = [];
        const startX = x + (b === 0 ? -6 : 6);
        let curX = startX;
        let curY = y - 84;
        for (let seg = 0; seg <= 6; seg += 1) {
          pts.push({ x: curX, y: curY });
          curX = x + (seg < 5 ? (this._rand() - 0.5) * 18 : 0);
          curY = y - 84 + ((seg + 1) / 6) * 84;
        }
        this.bolts.push({
          points: pts,
          color: ramp[1],
          core: '#ffffff',
          life: 0,
          maxLife: 0.3,
        });
      }
    }

    const count = key === 'heal' ? 14 : 18;
    for (let i = 0; i < count; i += 1) {
      const ang = (Math.PI * 2 * i) / count + this._rand() * 0.3;
      const spd = key === 'heal' ? 18 + this._rand() * 26 : 30 + this._rand() * 64;
      this.particles.push({
        ambient: false,
        x: x + (key === 'heal' ? (this._rand() - 0.5) * 20 : 0),
        y: y + (key === 'heal' ? 10 : 0),
        vx: key === 'heal' ? (this._rand() - 0.5) * 14 : Math.cos(ang) * spd,
        vy: key === 'heal' ? -(28 + this._rand() * 34) : Math.sin(ang) * spd,
        size: i % 3 === 0 ? 3 : 2,
        life: 0,
        maxLife: 0.4 + this._rand() * 0.35,
        phase: this._rand() * 6,
        color: ramp[i % 3],
        gravity: key === 'fire' ? -24 : key === 'ice' ? 40 : 0,
      });
    }
  }

  /**
   * Spawns floating damage/heal/status text at (vx, vy).
   */
  spawnFloatingText(vx, vy, text, color = '#ffffff') {
    const x = safeNum(vx, 0);
    const y = safeNum(vy, 0);
    if (text === undefined || text === null || String(text).length === 0) return;

    this.floatingTexts.push({
      x,
      y,
      vy: -34,
      text: String(text),
      color: color || '#ffffff',
      life: 0,
      maxLife: 0.95,
    });
  }

  /**
   * Triggers decaying screen shake.
   */
  /** dir({x, y})를 주면 맞은 방향으로 크게, 옆으로는 작게 흔든다. */
  triggerShake(intensity = 4, duration = 0.25, dir = null) {
    const mag = Math.max(0, safeNum(intensity, 0));
    const dur = Math.max(0.01, safeNum(duration, 0.2));
    if (mag >= this.shakeIntensity || this.shakeTime >= this.shakeDuration) {
      this.shakeIntensity = mag;
      this.shakeDuration = dur;
      this.shakeTime = 0;
      const len = dir ? Math.hypot(safeNum(dir.x, 0), safeNum(dir.y, 0)) : 0;
      this.shakeDir = len > 0.01 ? { x: dir.x / len, y: dir.y / len } : null;
    }
  }

  /**
   * Returns current screen shake { x, y } integer pixel offset.
   */
  getShakeOffset() {
    if (this.shakeDuration <= 0 || this.shakeTime >= this.shakeDuration || this.shakeIntensity <= 0) {
      return { x: 0, y: 0 };
    }
    const ratio = 1 - this.shakeTime / this.shakeDuration;
    const amp = this.shakeIntensity * ratio;
    if (this.shakeDir) {
      // 맞은 방향으로 밀렸다 돌아오는 흔들림: 첫 흔들림이 가장 크고 빠르게 잦아든다
      const along = Math.cos(this.shakeTime * 58) * amp * 0.85;
      const side = (this._rand() - 0.5) * amp * 0.3;
      const ox = Math.round(this.shakeDir.x * along - this.shakeDir.y * side);
      const oy = Math.round(this.shakeDir.y * along + this.shakeDir.x * side);
      return { x: safeInt(ox, 0), y: safeInt(oy, 0) };
    }
    const ox = Math.round((Math.sin(this.shakeTime * 75) + (this._rand() - 0.5)) * amp * 0.7);
    const oy = Math.round((Math.cos(this.shakeTime * 63) + (this._rand() - 0.5)) * amp * 0.7);
    return { x: safeInt(ox, 0), y: safeInt(oy, 0) };
  }

  /**
   * Triggers a dramatic JRPG banner overlay ('BACK ATTACK!', 'CRITICAL!', etc.).
   */
  triggerBanner(text, color = PALETTE.gold[0]) {
    if (!text) return;
    this.banners.push({
      text: String(text),
      color: color || PALETTE.gold[0],
      life: 0,
      maxLife: 1.55,
    });
  }

  /**
   * Advances all active particles, projectiles, texts, banners, and screen shake.
   */
  update(dt) {
    const step = Math.max(0, Math.min(0.1, safeNum(dt, 0)));
    if (step <= 0) return;

    if (this.shakeDuration > 0 && this.shakeTime < this.shakeDuration) {
      this.shakeTime += step;
    }

    if (this.particles.length > MAX_PARTICLES) {
      this.particles.splice(0, this.particles.length - MAX_PARTICLES);
    }
    for (const list of [this.flashes, this.shocks]) {
      for (let i = list.length - 1; i >= 0; i -= 1) {
        list[i].life += step;
        if (list[i].life >= list[i].maxLife) list.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life += step;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.kind === 'leaves') {
        p.x += (p.vx + Math.sin(p.life * 4 + p.phase) * 14) * step;
        p.y += p.vy * step;
      } else if (p.sway) {
        p.x += (p.vx + Math.sin(p.life * 1.6 + p.phase) * p.sway) * step;
        p.y += (p.vy + Math.cos(p.life * 2.1 + p.phase * 1.7) * p.sway * 0.7) * step;
      } else {
        if (p.drag) {
          const k = Math.max(0, 1 - p.drag * step);
          p.vx *= k;
          p.vy *= k;
        }
        p.x += p.vx * step;
        p.y += p.vy * step;
        if (p.gravity) p.vy += p.gravity * step;
      }
    }

    for (let i = this.slashes.length - 1; i >= 0; i -= 1) {
      this.slashes[i].life += step;
      if (this.slashes[i].life >= this.slashes[i].maxLife) {
        this.slashes.splice(i, 1);
      }
    }

    for (let i = this.arrows.length - 1; i >= 0; i -= 1) {
      const a = this.arrows[i];
      a.life += step;
      if (a.life >= a.maxLife) {
        if (!a.bursted) {
          a.bursted = true;
          this.spawnSlash(a.x2, a.y2, PALETTE.gold[0]);
        }
        this.arrows.splice(i, 1);
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i -= 1) {
      this.rings[i].life += step;
      if (this.rings[i].life >= this.rings[i].maxLife) {
        this.rings.splice(i, 1);
      }
    }

    for (let i = this.bolts.length - 1; i >= 0; i -= 1) {
      this.bolts[i].life += step;
      if (this.bolts[i].life >= this.bolts[i].maxLife) {
        this.bolts.splice(i, 1);
      }
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i -= 1) {
      const ft = this.floatingTexts[i];
      ft.life += step;
      if (ft.life >= ft.maxLife) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * step;
      ft.vy += 42 * step;
    }

    for (let i = this.banners.length - 1; i >= 0; i -= 1) {
      this.banners[i].life += step;
      if (this.banners[i].life >= this.banners[i].maxLife) {
        this.banners.splice(i, 1);
      }
    }
  }

  /**
   * Renders world/battle-space particles, projectiles, magic bursts, and floating texts.
   */
  render(ctx, camX = 0, camY = 0) {
    if (!ctx) return;
    const ox = safeNum(camX, 0);
    const oy = safeNum(camY, 0);

    if (typeof ctx.save === 'function') ctx.save();

    // 1. Magic expanding pixel rings
    for (const r of this.rings) {
      const t = r.life / r.maxLife;
      const alpha = Math.max(0, 1 - t);
      const rad = Math.max(2, Math.round(r.maxRadius * (0.25 + 0.75 * t)));
      const cx = safeInt(r.x - ox, 0);
      const cy = safeInt(r.y - oy, 0);
      ctx.globalAlpha = alpha;
      for (let a = 0; a < 16; a += 1) {
        const ang = (Math.PI * 2 * a) / 16 + t * 2;
        const px0 = safeInt(cx + Math.cos(ang) * rad, 0);
        const py0 = safeInt(cy + Math.sin(ang) * rad * 0.68, 0);
        ctx.fillStyle = a % 2 === 0 ? r.colorInner : r.colorOuter;
        ctx.fillRect(px0 - 1, py0 - 1, 3, 3);
      }
    }

    // 2. Lightning bolts
    for (const b of this.bolts) {
      const alpha = Math.max(0, 1 - b.life / b.maxLife);
      ctx.globalAlpha = alpha;
      for (let i = 0; i < b.points.length - 1; i += 1) {
        const p1 = b.points[i];
        const p2 = b.points[i + 1];
        const steps = 6;
        for (let s = 0; s <= steps; s += 1) {
          const u = s / steps;
          const bx = safeInt(p1.x + (p2.x - p1.x) * u - ox, 0);
          const by = safeInt(p1.y + (p2.y - p1.y) * u - oy, 0);
          ctx.fillStyle = b.color;
          ctx.fillRect(bx - 1, by - 1, 3, 3);
          ctx.fillStyle = b.core;
          ctx.fillRect(bx, by, 1, 2);
        }
      }
    }

    // 2b. 바닥 충격파
    if (typeof ctx.ellipse === 'function' && typeof ctx.stroke === 'function') {
      for (const s of this.shocks) {
        const t = s.life / s.maxLife;
        const ease = 1 - (1 - t) * (1 - t);
        const rad = Math.max(1, s.radius * ease);
        ctx.globalAlpha = Math.max(0, (1 - t) * 0.9);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = Math.max(0.5, s.width * (1 - t));
        ctx.beginPath();
        ctx.ellipse(snapHalf(s.x - ox), snapHalf(s.y - oy), rad, rad * 0.46, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 3. Slash arcs (bold double-thickness crescent sweep)
    for (const s of this.slashes) {
      const t = s.life / s.maxLife;
      const alpha = Math.max(0, 1 - t);
      ctx.globalAlpha = alpha;
      const cx = safeInt(s.x - ox, 0);
      const cy = safeInt(s.y - oy, 0);
      for (let i = -16; i <= 16; i += 1) {
        const prog = (i + 16) / 32;
        if (prog > Math.min(1, t * 2.8)) continue;
        const arcBow = Math.sin(prog * Math.PI) * 6;
        const sx = safeInt(cx + i * 1.4 - arcBow * 0.45 * s.angle, 0);
        const sy = safeInt(cy + i * s.angle * 1.3 - arcBow, 0);
        ctx.fillStyle = s.color === '#ffffff' ? '#ff6454' : s.color;
        ctx.fillRect(sx - 2, sy - 2, 5, 5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx - 1, sy - 1, 2, 2);
      }
    }

    // 4. Feathered arrows (crisp bright wind-tipped arrow + speed streak)
    for (const a of this.arrows) {
      const t = Math.min(1, a.life / a.maxLife);
      const curX = safeInt(a.x1 + (a.x2 - a.x1) * t - ox, 0);
      const curY = safeInt(a.y1 + (a.y2 - a.y1) * t - Math.sin(t * Math.PI) * 14 - oy, 0);
      const dx = a.x2 - a.x1;
      const dy = a.y2 - a.y1;
      const len = Math.max(1, Math.hypot(dx, dy));
      const ux = dx / len;
      const uy = dy / len;

      ctx.globalAlpha = 1;
      // Glowing wind wake behind arrow
      for (let k = 16; k >= 8; k -= 2) {
        const px = safeInt(curX - ux * k, 0);
        const py = safeInt(curY - uy * k, 0);
        ctx.fillStyle = 'rgba(200, 255, 220, 0.55)';
        ctx.fillRect(px - 1, py - 1, 3, 2);
      }
      // Shaft + steel tip + fletching with dark outline
      ctx.fillStyle = PALETTE.outlineDark;
      ctx.fillRect(safeInt(curX - ux * 7, 0) - 1, safeInt(curY - uy * 7, 0) - 1, 10, 4);
      ctx.fillStyle = PALETTE.wood[1];
      ctx.fillRect(safeInt(curX - ux * 5, 0), safeInt(curY - uy * 5, 0), 7, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(curX, curY - 1, 4, 3);
      ctx.fillStyle = PALETTE.emerald[0];
      ctx.fillRect(safeInt(curX - ux * 8, 0), safeInt(curY - uy * 8, 0) - 1, 3, 3);
    }

    // 4b. 명중 섬광: 가운데가 굵고 끝이 가는 십자 빛
    for (const f of this.flashes) {
      const t = f.life / f.maxLife;
      const fx = snapHalf(f.x - ox);
      const fy = snapHalf(f.y - oy);
      const reach = f.size * (0.55 + t * 0.6);
      ctx.globalAlpha = Math.max(0, 1 - t * t);
      ctx.fillStyle = f.color;
      for (let i = 0; i < 4; i += 1) {
        const len = reach * (1 - i * 0.24);
        const thick = (i + 1) * 1.2 * (1 - t * 0.7);
        ctx.fillRect(fx - len, fy - thick * 0.5, len * 2, thick);
        ctx.fillRect(fx - thick * 0.5, fy - len, thick, len * 2);
      }
      for (let i = -3; i <= 3; i += 1) {
        const d = (i / 3) * reach * 0.55;
        ctx.fillRect(fx + d - 1, fy + d - 1, 2, 2);
        ctx.fillRect(fx + d - 1, fy - d - 1, 2, 2);
      }
    }

    // 5. General particles (sparks, leaves, embers, magic motes)
    const cullW = safeNum(ctx.canvas?.width, VIRTUAL_WIDTH);
    const cullH = safeNum(ctx.canvas?.height, VIRTUAL_HEIGHT);
    for (const p of this.particles) {
      const t = p.life / p.maxLife;
      let alpha = p.ambient ? Math.sin(Math.min(1, t) * Math.PI) * 0.85 : Math.max(0, 1 - t);
      if (p.blink) alpha *= 0.25 + 0.75 * Math.max(0, Math.sin(p.life * p.blink + p.phase));
      const px0 = snapHalf(p.x - ox);
      const py0 = snapHalf(p.y - oy);
      if (px0 < -16 || px0 > cullW + 16 || py0 < -16 || py0 > cullH + 16) continue;
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      if (p.kind === 'streak') {
        // 속도에 비례해 늘어나는 꼬리
        ctx.fillStyle = p.color;
        for (let k = 0; k < 5; k += 1) {
          ctx.fillRect(snapHalf(px0 - p.vx * 0.008 * k), snapHalf(py0 - p.vy * 0.008 * k), Math.max(0.5, p.size * (1 - k * 0.16)), Math.max(0.5, p.size * (1 - k * 0.16)));
        }
        continue;
      }
      if (p.kind === 'shard') {
        const spin = Math.abs(Math.sin(p.life * 16 + p.phase));
        const sw = Math.max(0.5, p.size * spin);
        ctx.fillStyle = p.color;
        ctx.fillRect(snapHalf(px0 - sw * 0.5), snapHalf(py0 - p.size * 0.5), sw, p.size);
        continue;
      }
      if (p.kind === 'butterflies') {
        const flap = Math.abs(Math.sin(p.life * 13 + p.phase)) * 2.5 + 0.5;
        ctx.fillStyle = p.color;
        ctx.fillRect(px0 - flap, py0 - 1, flap, 2);
        ctx.fillRect(px0 + 1, py0 - 1, flap, 2);
        ctx.fillRect(px0 - flap * 0.7, py0 + 1, flap * 0.7, 1.5);
        ctx.fillRect(px0 + 1, py0 + 1, flap * 0.7, 1.5);
        ctx.fillStyle = '#3a2a30';
        ctx.fillRect(px0, py0 - 1.5, 1, 3.5);
        continue;
      }
      if (p.halo) {
        ctx.fillStyle = p.halo;
        ctx.fillRect(px0 - 2, py0 - 1, p.size + 4, p.size + 2);
        ctx.fillRect(px0 - 1, py0 - 2, p.size + 2, p.size + 4);
      }
      ctx.fillStyle = p.color;
      ctx.fillRect(px0, py0, p.size, p.size);
      if (p.glow && p.size >= 2) {
        ctx.fillStyle = p.glow;
        ctx.fillRect(px0, py0, 1, 1);
      }
    }

    // 6. Floating damage / heal / status text
    ctx.globalAlpha = 1;
    if (typeof ctx.fillText === 'function') {
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const ft of this.floatingTexts) {
        const t = ft.life / ft.maxLife;
        ctx.globalAlpha = t > 0.7 ? Math.max(0, (1 - t) / 0.3) : 1;
        const tx = safeInt(ft.x - ox, 0);
        const ty = safeInt(ft.y - oy, 0);
        ctx.fillStyle = PALETTE.outlineDark;
        ctx.fillText(ft.text, tx + 1, ty + 1);
        ctx.fillText(ft.text, tx - 1, ty);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, tx, ty);
      }
    }

    ctx.globalAlpha = 1;
    if (typeof ctx.restore === 'function') ctx.restore();
  }

  /**
   * Renders screen-space dramatic banners (e.g. 'BACK ATTACK!', 'CRITICAL!', 'PHASE 2').
   */
  renderScreenOverlays(ctx) {
    if (!ctx || this.banners.length === 0) return;

    const canvasW = safeNum(ctx.canvas?.width, VIRTUAL_WIDTH);
    const scale = canvasW >= DISPLAY_WIDTH ? 2 : 1;
    const width = canvasW;

    if (typeof ctx.save === 'function') ctx.save();

    for (let idx = 0; idx < this.banners.length; idx += 1) {
      const b = this.banners[idx];
      const t = b.life / b.maxLife;
      const alpha = t < 0.12 ? t / 0.12 : t > 0.78 ? Math.max(0, (1 - t) / 0.22) : 1;
      const slideX = t < 0.14 ? (1 - t / 0.14) * 60 * scale : 0;

      const barH = 26 * scale;
      const barY = (36 + idx * 30) * scale;
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

      // Royal navy / crimson translucent banner bar with gold border
      ctx.fillStyle = 'rgba(14, 18, 44, 0.86)';
      ctx.fillRect(0, barY, width, barH);
      ctx.fillStyle = b.color;
      ctx.fillRect(0, barY, width, 2 * scale);
      ctx.fillRect(0, barY + barH - 2 * scale, width, 2 * scale);

      if (typeof ctx.fillText === 'function') {
        ctx.font = `bold ${14 * scale}px ${SANS_FONT_STACK}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const tx = safeInt(width * 0.5 + slideX, width * 0.5);
        const ty = safeInt(barY + barH * 0.5 + 1, barY + 13 * scale);
        ctx.fillStyle = '#090a18';
        ctx.fillText(b.text, tx + 2 * scale, ty + 2 * scale);
        ctx.fillStyle = b.color;
        ctx.fillText(b.text, tx, ty);
      }
    }

    ctx.globalAlpha = 1;
    if (typeof ctx.restore === 'function') ctx.restore();
  }
}
