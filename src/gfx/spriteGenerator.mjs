import { DIRS, EMOTE_TYPES } from '../core/constants.mjs';
import { PALETTE, hexToRgba } from './palette.mjs';
import {
  createSurface,
  getSurfaceEpoch,
  px,
  rect,
  hline,
  vline,
  ellipseFill,
  circleFill,
  drawPixelGrid,
} from './surface.mjs';

export const SPRITE_IDS = Object.freeze([
  // Heroes (32x48)
  'kaien',
  'seria',
  'raven',
  'aira',
  // NPCs & Statues (32x48)
  'npc_guild',
  'npc_blacksmith',
  'npc_smith',
  'npc_merchant',
  'npc_priest',
  'npc_guard',
  'npc_villager_m',
  'npc_villager_f',
  'npc_girl',
  'npc_elder',
  'npc_bard',
  'goddess_statue',
  'statue_goddess',
  'statue_fairy',
  // Enemies (32x48) & Bosses (48x64)
  'slime_azure',
  'slime_king',
  'wolf_wild',
  'bandit_scout',
  'goblin_raider',
  'treant_wild',
  'skeleton_knight',
  'cult_mage',
  'cult_captain',
  'stone_gargoyle',
  'abyssal_crystal',
  'boss_corrupted_treant',
  'boss_valen',
  'boss_valen_p2',
  // Props (32x32 or 32x48)
  'chest_closed',
  'chest_open',
  'switch_off',
  'switch_on',
  'herb_node',
  'tablet_node',
  'lockbox_node',
]);

const KNOWN_SPRITE_SET = new Set(SPRITE_IDS);

let cachedEpoch = -1;
const spriteCache = new Map();
const emoteCache = new Map();

function syncCacheEpoch() {
  const epoch = getSurfaceEpoch();
  if (epoch !== cachedEpoch) {
    spriteCache.clear();
    emoteCache.clear();
    cachedEpoch = epoch;
  }
}

export function clearSpriteCache() {
  spriteCache.clear();
  emoteCache.clear();
}

// ---------- Low-level 32-bit JRPG Character Pixel Helpers ----------

function drawShadow(ctx, cx, cy, rx = 8, ry = 3) {
  ellipseFill(ctx, cx, cy, rx, ry, PALETTE.shadow);
  ellipseFill(ctx, cx, cy, Math.max(2, rx - 3), Math.max(1, ry - 1), PALETTE.shadowDeep);
}

/**
 * Draws a crisp 32-bit rounded-corner shape with dark colored outline and 1px bevel shading.
 */
function drawOutlinedRect(ctx, x, y, w, h, fill, outline, hi = null, shade = null) {
  rect(ctx, x, y + 1, w, h - 2, outline);
  rect(ctx, x + 1, y, w - 2, h, outline);
  rect(ctx, x + 1, y + 1, w - 2, h - 2, fill);
  if (hi && w > 3) hline(ctx, x + 1, y + 1, w - 2, hi);
  if (shade && h > 3) hline(ctx, x + 1, y + h - 2, w - 2, shade);
}

const BLACKSMITH_CFG = {
  skin: PALETTE.skinTan,
  hair: PALETTE.hairDark,
  hairStyle: 'bandana',
  headband: PALETTE.crimson,
  eyeColor: '#362418',
  tunic: PALETTE.stone,
  trim: PALETTE.leather,
  apron: PALETTE.leather,
  pants: PALETTE.slate,
  boots: PALETTE.leather,
  weapon: 'hammer',
  weaponColor: PALETTE.steel,
  castElement: 'fire',
};

const HUMANOID_CONFIGS = {
  kaien: {
    skin: PALETTE.skin,
    hair: PALETTE.hairAuburn,
    hairStyle: 'spiky',
    eyeColor: '#b85c18',
    rosyCheeks: true,
    tunic: PALETTE.navy,
    trim: PALETTE.gold,
    pants: PALETTE.slate,
    boots: PALETTE.leather,
    armor: PALETTE.steel,
    scarf: PALETTE.crimson,
    weapon: 'sword',
    weaponColor: PALETTE.steel,
    castElement: 'fire',
  },
  seria: {
    skin: PALETTE.skin,
    hair: PALETTE.hairBlonde,
    hairStyle: 'long_braid',
    eyeColor: '#2ea86e',
    rosyCheeks: true,
    tunic: PALETTE.ivory,
    trim: PALETTE.gold,
    pants: PALETTE.ivory,
    boots: PALETTE.leather,
    sash: PALETTE.navy,
    brooch: PALETTE.crimson,
    robe: true,
    weapon: 'staff',
    weaponColor: PALETTE.ice,
    castElement: 'holy',
  },
  raven: {
    skin: PALETTE.skinPale,
    hair: PALETTE.hairSilver,
    hairStyle: 'swept',
    eyeColor: '#7e48d8',
    tunic: PALETTE.navy,
    trim: PALETTE.gold,
    pants: PALETTE.slate,
    boots: PALETTE.slate,
    cape: PALETTE.navy,
    collar: true,
    quiver: true,
    weapon: 'bow',
    weaponColor: PALETTE.wood,
    castElement: 'dark',
  },
  aira: {
    skin: PALETTE.skin,
    hair: PALETTE.hairChestnut,
    hairStyle: 'bob_feather',
    eyeColor: '#c48622',
    rosyCheeks: true,
    tunic: PALETTE.emerald,
    trim: PALETTE.leather,
    armor: PALETTE.leather,
    pants: PALETTE.slate,
    boots: PALETTE.leather,
    featherClip: PALETTE.emerald,
    weapon: 'rod',
    weaponColor: PALETTE.lightning,
    castElement: 'lightning',
  },
  npc_guild: {
    skin: PALETTE.skinTan,
    hair: PALETTE.hairBrown,
    hairStyle: 'short',
    beard: PALETTE.hairBrown,
    eyeColor: '#483020',
    tunic: PALETTE.crimson,
    trim: PALETTE.gold,
    pants: PALETTE.leather,
    boots: PALETTE.leather,
    cape: PALETTE.leather,
    weapon: 'none',
    castElement: 'fire',
  },
  npc_blacksmith: BLACKSMITH_CFG,
  npc_smith: BLACKSMITH_CFG,
  npc_merchant: {
    skin: PALETTE.skin,
    hair: PALETTE.hairBrown,
    hairStyle: 'beret',
    headband: PALETTE.emerald,
    eyeColor: '#3e5e2e',
    rosyCheeks: true,
    tunic: PALETTE.emerald,
    trim: PALETTE.gold,
    pants: PALETTE.dirt,
    boots: PALETTE.leather,
    pack: true,
    weapon: 'none',
    castElement: 'heal',
  },
  npc_priest: {
    skin: PALETTE.skin,
    hair: PALETTE.hairSilver,
    hairStyle: 'short',
    eyeColor: '#3d72b8',
    tunic: PALETTE.ivory,
    trim: PALETTE.gold,
    sash: PALETTE.gold,
    pants: PALETTE.ivory,
    boots: PALETTE.wood,
    robe: true,
    weapon: 'staff',
    weaponColor: PALETTE.gold,
    castElement: 'holy',
  },
  npc_guard: {
    skin: PALETTE.skin,
    hair: PALETTE.hairBrown,
    hairStyle: 'helmet',
    eyeColor: '#283858',
    tunic: PALETTE.navy,
    trim: PALETTE.steel,
    armor: PALETTE.steel,
    pants: PALETTE.slate,
    boots: PALETTE.steel,
    weapon: 'spear',
    weaponColor: PALETTE.steel,
    castElement: 'holy',
  },
  npc_villager_m: {
    skin: PALETTE.skin,
    hair: PALETTE.hairBrown,
    hairStyle: 'spiky',
    eyeColor: '#483424',
    tunic: PALETTE.wood,
    trim: PALETTE.ivory,
    pants: PALETTE.slate,
    boots: PALETTE.leather,
    weapon: 'none',
    castElement: 'heal',
  },
  npc_villager_f: {
    skin: PALETTE.skin,
    hair: PALETTE.hairAuburn,
    hairStyle: 'long_braid',
    eyeColor: '#3c789c',
    rosyCheeks: true,
    tunic: PALETTE.roofBlue,
    trim: PALETTE.ivory,
    apron: PALETTE.ivory,
    pants: PALETTE.roofBlue,
    boots: PALETTE.leather,
    robe: true,
    weapon: 'none',
    castElement: 'heal',
  },
  npc_girl: {
    skin: PALETTE.skin,
    hair: PALETTE.hairChestnut,
    hairStyle: 'twintails',
    eyeColor: '#3e8e68',
    rosyCheeks: true,
    tunic: PALETTE.crimson,
    trim: PALETTE.ivory,
    apron: PALETTE.ivory,
    pants: PALETTE.ivory,
    boots: PALETTE.leather,
    robe: true,
    basket: true,
    weapon: 'none',
    castElement: 'heal',
  },
  npc_elder: {
    skin: PALETTE.skinPale,
    hair: PALETTE.hairValen,
    hairStyle: 'bald_side',
    beard: PALETTE.hairValen,
    eyeColor: '#485878',
    tunic: PALETTE.emerald,
    trim: PALETTE.gold,
    pants: PALETTE.emerald,
    boots: PALETTE.leather,
    robe: true,
    weapon: 'cane',
    weaponColor: PALETTE.wood,
    castElement: 'holy',
  },
  npc_bard: {
    skin: PALETTE.skin,
    hair: PALETTE.hairBlonde,
    hairStyle: 'beret',
    eyeColor: '#4b68c8',
    rosyCheeks: true,
    tunic: PALETTE.purple,
    trim: PALETTE.gold,
    cape: PALETTE.navy,
    pants: PALETTE.slate,
    boots: PALETTE.leather,
    weapon: 'lute',
    weaponColor: PALETTE.wood,
    castElement: 'holy',
  },
  bandit_scout: {
    skin: PALETTE.skinTan,
    hair: PALETTE.hairDark,
    hairStyle: 'hood',
    mask: PALETTE.crimson,
    eyeColor: '#e85838',
    tunic: PALETTE.leather,
    trim: PALETTE.crimson,
    pants: PALETTE.slate,
    boots: PALETTE.leather,
    cape: PALETTE.slate,
    weapon: 'dagger',
    weaponColor: PALETTE.steel,
    castElement: 'dark',
    isEnemy: true,
  },
  cult_mage: {
    skin: PALETTE.skinPale,
    hair: PALETTE.hairDark,
    hairStyle: 'hood_deep',
    eyeColor: '#ff3b7d',
    tunic: PALETTE.purple,
    trim: PALETTE.crimson,
    pants: PALETTE.slate,
    boots: PALETTE.slate,
    robe: true,
    stigma: true,
    weapon: 'staff',
    weaponColor: PALETTE.abyss,
    castElement: 'dark',
    isEnemy: true,
  },
  cult_captain: {
    skin: PALETTE.skinPale,
    hair: PALETTE.hairValen,
    hairStyle: 'horned_helm',
    eyeColor: '#ff2b4a',
    tunic: PALETTE.slate,
    trim: PALETTE.crimson,
    armor: PALETTE.slate,
    cape: PALETTE.crimson,
    pants: PALETTE.slate,
    boots: PALETTE.steel,
    stigma: true,
    weapon: 'greatsword',
    weaponColor: PALETTE.crimson,
    castElement: 'dark',
    isEnemy: true,
  },
};

function drawHumanoidWeapon(ctx, cfg, x, y, mode = 'idle', facing = 'right') {
  const dir = facing === 'left' ? -1 : 1;
  const col = cfg.weaponColor || PALETTE.steel;
  const wType = cfg.weapon || 'none';
  if (wType === 'none') return;

  if (wType === 'sword' || wType === 'greatsword' || wType === 'dagger') {
    const len = wType === 'greatsword' ? 14 : wType === 'dagger' ? 7 : 11;
    px(ctx, x, y, PALETTE.gold[4]);
    rect(ctx, x - dir, y - 1, 2, 2, PALETTE.gold[2]);
    rect(ctx, x - 1, y - 2, 3, 2, PALETTE.gold[1]);
    if (mode === 'attack') {
      for (let i = 1; i <= len; i += 1) {
        const bx = x + dir * i;
        const by = y - Math.floor(i * 0.45);
        px(ctx, bx, by - 1, col[4]);
        px(ctx, bx, by + 1, col[4]);
        px(ctx, bx, by, i > len - 3 ? col[0] : col[1]);
      }
      for (let a = -5; a <= 5; a += 1) {
        const sx = x + dir * (len - Math.abs(a) * 0.6 + 2);
        const sy = y - 3 + a;
        px(ctx, sx, sy, Math.abs(a) < 2 ? '#ffffff' : col[0]);
        px(ctx, sx - dir, sy, col[2]);
      }
    } else if (mode === 'cast') {
      vline(ctx, x, y - len - 2, len, col[1]);
      vline(ctx, x - dir, y - len - 1, len - 1, col[4]);
      px(ctx, x, y - len - 2, '#ffffff');
    } else {
      for (let i = 1; i <= len; i += 1) {
        const bx = x + dir * Math.floor(i * 0.7);
        const by = y - i;
        px(ctx, bx + dir, by, col[4]);
        px(ctx, bx, by - 1, col[4]);
        px(ctx, bx, by, i % 3 === 0 ? col[0] : col[1]);
      }
    }
  } else if (wType === 'staff' || wType === 'rod' || wType === 'spear' || wType === 'cane') {
    const shaftLen = wType === 'cane' ? 12 : 18;
    const topY = mode === 'cast' ? y - shaftLen - 3 : y - shaftLen + 2;
    vline(ctx, x - 1, topY + 2, shaftLen, PALETTE.wood[4]);
    vline(ctx, x, topY + 2, shaftLen, wType === 'spear' ? PALETTE.wood[2] : PALETTE.wood[1]);
    if (wType === 'spear') {
      rect(ctx, x - 1, topY - 4, 3, 5, PALETTE.steel[4]);
      vline(ctx, x, topY - 5, 6, PALETTE.steel[0]);
    } else if (wType !== 'cane') {
      rect(ctx, x - 2, topY - 2, 5, 5, col[4]);
      rect(ctx, x - 1, topY - 1, 3, 3, col[2]);
      px(ctx, x, topY - 1, col[0]);
      px(ctx, x, topY, '#ffffff');
    } else {
      hline(ctx, x - 1, topY + 1, 3, PALETTE.gold[2]);
    }
  } else if (wType === 'bow') {
    const bx = x + dir * 2;
    const by = y - 6;
    px(ctx, bx - dir, by - 6, PALETTE.wood[4]);
    px(ctx, bx, by - 5, PALETTE.wood[1]);
    vline(ctx, bx + dir, by - 4, 9, PALETTE.wood[2]);
    px(ctx, bx, by + 5, PALETTE.wood[1]);
    px(ctx, bx - dir, by + 6, PALETTE.wood[4]);
    vline(ctx, bx - dir, by - 5, 11, PALETTE.ivory[1]);
    if (mode === 'attack') {
      hline(ctx, bx - dir, by, 7, PALETTE.ivory[0]);
      px(ctx, bx + dir * 5, by, PALETTE.gold[0]);
    }
  } else if (wType === 'hammer') {
    vline(ctx, x, y - 10, 12, PALETTE.wood[2]);
    rect(ctx, x - 3, y - 14, 7, 5, PALETTE.steel[4]);
    rect(ctx, x - 2, y - 13, 5, 3, PALETTE.steel[1]);
    hline(ctx, x - 2, y - 13, 5, PALETTE.steel[0]);
  } else if (wType === 'lute') {
    ellipseFill(ctx, x + dir, y - 3, 3, 4, PALETTE.wood[4]);
    ellipseFill(ctx, x + dir, y - 3, 2, 3, PALETTE.wood[1]);
    px(ctx, x + dir, y - 3, PALETTE.wood[4]);
    vline(ctx, x + dir, y - 10, 5, PALETTE.wood[3]);
  }
}

function drawHumanoidFrame(ctx, cfg, dir, frameIdx, battleMode = null) {
  const isBattle = battleMode !== null;
  const stride = frameIdx === 0 ? -1 : frameIdx === 2 ? 1 : 0;
  // Bouncy 2.2-head SD walk bob: step frames (0, 2) lift 1px!
  const bob = frameIdx === 1 ? 0 : -1;
  const lunge = battleMode === 'attack' ? 3 : battleMode === 'hit' ? -2 : 0;
  const facingDir = dir === 'left' ? -1 : 1;

  if (battleMode === 'down') {
    drawShadow(ctx, 16, 42, 11, 3);
    drawOutlinedRect(ctx, 5, 34, 12, 8, cfg.tunic[2], cfg.tunic[4], cfg.tunic[1], cfg.tunic[3]);
    drawOutlinedRect(ctx, 15, 30, 12, 12, cfg.skin[2], cfg.skin[4], cfg.skin[1], cfg.skin[3]);
    drawOutlinedRect(ctx, 16, 29, 11, 7, cfg.hair[2], cfg.hair[4], cfg.hair[0], cfg.hair[3]);
    if (cfg.scarf) {
      rect(ctx, 11, 35, 6, 3, cfg.scarf[2]);
      hline(ctx, 11, 35, 5, cfg.scarf[0]);
    }
    rect(ctx, 3, 37, 5, 4, cfg.boots[3]);
    return;
  }

  // 2.2-head SD layout: Head/Hair = y 6..23 (18x16), Torso = y 23..35, Legs/Boots = y 35..44
  const cx = 16 + (isBattle ? facingDir * lunge : 0);
  const headY = 6 + bob + (battleMode === 'hit' ? 1 : 0);
  const torsoY = 23 + bob;
  const legY = 35 + bob;

  // 1. Contact Ground Shadow
  drawShadow(ctx, cx, 45, 7, 2);

  // 2. Back Cape / Scarf tail
  const capeSway = stride * -1;
  if (cfg.cape && dir !== 'up') {
    const capeX = dir === 'down' ? cx - 6 : cx - facingDir * 6 + capeSway;
    drawOutlinedRect(ctx, capeX, torsoY + 1, 11, 15, cfg.cape[2], cfg.cape[4], cfg.cape[1], cfg.cape[3]);
  }
  if (cfg.scarf && dir !== 'up') {
    const tailX = dir === 'down' ? cx + 4 : cx - facingDir * 7 + capeSway;
    rect(ctx, tailX, torsoY + 1, 4, 8, cfg.scarf[4]);
    rect(ctx, tailX + 1, torsoY + 2, 2, 6, cfg.scarf[2]);
    px(ctx, tailX + 1, torsoY + 2, cfg.scarf[0]);
  }

  // 3. Sturdy Chibi Legs & Cuffed Boots
  if (dir === 'down' || dir === 'up') {
    const leftLift = frameIdx === 0 ? -2 : 0;
    const rightLift = frameIdx === 2 ? -2 : 0;
    if (!cfg.robe) {
      rect(ctx, cx - 5, legY, 4, 5 + leftLift, cfg.pants[2]);
      vline(ctx, cx - 5, legY, 5 + leftLift, cfg.pants[4]);
      drawOutlinedRect(ctx, cx - 6, legY + 4 + leftLift, 5, 5, cfg.boots[2], cfg.boots[4], cfg.boots[1], cfg.boots[3]);
      rect(ctx, cx + 1, legY, 4, 5 + rightLift, cfg.pants[2]);
      vline(ctx, cx + 4, legY, 5 + rightLift, cfg.pants[4]);
      drawOutlinedRect(ctx, cx + 1, legY + 4 + rightLift, 5, 5, cfg.boots[2], cfg.boots[4], cfg.boots[1], cfg.boots[3]);
    } else {
      drawOutlinedRect(ctx, cx - 6, legY - 1, 12, 9, cfg.tunic[2], cfg.tunic[4], cfg.tunic[1], cfg.tunic[3]);
      if (cfg.trim) hline(ctx, cx - 5, legY + 6, 10, cfg.trim[1]);
      if (frameIdx !== 1) {
        rect(ctx, cx + (frameIdx === 0 ? -4 : 1), legY + 7, 3, 3, cfg.boots[3]);
      }
    }
  } else {
    const backOffset = -stride * 2;
    const frontOffset = stride * 2;
    if (!cfg.robe) {
      rect(ctx, cx - 2 + backOffset, legY, 4, 5, cfg.pants[3]);
      drawOutlinedRect(ctx, cx - 2 + backOffset, legY + 4, 5, 5, cfg.boots[3], cfg.boots[4], cfg.boots[2], cfg.boots[4]);
      rect(ctx, cx - 2 + frontOffset, legY, 4, 5, cfg.pants[1]);
      drawOutlinedRect(ctx, cx - 2 + frontOffset, legY + 4, 5, 5, cfg.boots[2], cfg.boots[4], cfg.boots[0], cfg.boots[3]);
    } else {
      drawOutlinedRect(ctx, cx - 5, legY - 1, 10, 9, cfg.tunic[2], cfg.tunic[4], cfg.tunic[1], cfg.tunic[3]);
      if (cfg.trim) hline(ctx, cx - 4, legY + 6, 8, cfg.trim[1]);
      rect(ctx, cx - 1 + frontOffset, legY + 7, 3, 3, cfg.boots[3]);
    }
  }

  // 4. Cylindrical Shaded Torso, Armor, Pauldrons, Collar, Brooch, Apron, Scarf
  const torsoW = dir === 'down' || dir === 'up' ? 12 : 10;
  const torsoX = cx - Math.floor(torsoW / 2);
  drawOutlinedRect(ctx, torsoX, torsoY, torsoW, 13, cfg.tunic[2], cfg.tunic[4], cfg.tunic[1], cfg.tunic[3]);

  if (dir === 'down' || dir === 'left' || dir === 'right') {
    // Cylindrical chest specular highlight strip
    rect(ctx, torsoX + 2, torsoY + 2, torsoW - 5, 7, cfg.tunic[1]);
    vline(ctx, torsoX + 3, torsoY + 2, 6, cfg.tunic[0]);
    if (cfg.apron) {
      rect(ctx, torsoX + 2, torsoY + 3, torsoW - 4, 9, cfg.apron[1]);
      hline(ctx, torsoX + 2, torsoY + 3, torsoW - 4, cfg.apron[0]);
    }
    if (cfg.sash) {
      rect(ctx, torsoX + 1, torsoY + 9, torsoW - 2, 2, cfg.sash[2]);
    }
    if (cfg.brooch) {
      rect(ctx, cx - 1, torsoY + 3, 2, 3, cfg.brooch[1]);
      px(ctx, cx - 1, torsoY + 3, '#ffffff');
    }
    if (cfg.stigma) {
      px(ctx, cx, torsoY + 5, PALETTE.crimson[0]);
      px(ctx, cx - 1, torsoY + 6, PALETTE.crimson[1]);
      px(ctx, cx + 1, torsoY + 6, PALETTE.crimson[1]);
      px(ctx, cx, torsoY + 7, PALETTE.crimson[2]);
    }
    hline(ctx, torsoX + 1, torsoY + 10, torsoW - 2, PALETTE.leather[4]);
    rect(ctx, cx - 1, torsoY + 10, 2, 2, cfg.trim ? cfg.trim[1] : PALETTE.gold[1]);
  }

  if (cfg.armor) {
    rect(ctx, torsoX + 1, torsoY + 1, torsoW - 2, 7, cfg.armor[2]);
    hline(ctx, torsoX + 2, torsoY + 2, torsoW - 4, cfg.armor[0]);
    drawOutlinedRect(ctx, torsoX - 2, torsoY, 4, 5, cfg.armor[1], cfg.armor[4], cfg.armor[0], cfg.armor[3]);
    drawOutlinedRect(ctx, torsoX + torsoW - 2, torsoY, 4, 5, cfg.armor[1], cfg.armor[4], cfg.armor[0], cfg.armor[3]);
  }
  if (cfg.collar) {
    rect(ctx, torsoX - 1, torsoY - 2, 3, 4, cfg.tunic[1]);
    rect(ctx, torsoX + torsoW - 2, torsoY - 2, 3, 4, cfg.tunic[1]);
    px(ctx, torsoX, torsoY - 2, PALETTE.gold[0]);
    px(ctx, torsoX + torsoW - 1, torsoY - 2, PALETTE.gold[0]);
  }
  if (cfg.trim && !cfg.armor) {
    hline(ctx, torsoX + 1, torsoY + 1, torsoW - 2, cfg.trim[1]);
  }
  if (cfg.scarf) {
    rect(ctx, torsoX + 1, torsoY - 1, torsoW - 2, 4, cfg.scarf[4]);
    rect(ctx, torsoX + 2, torsoY, torsoW - 4, 2, cfg.scarf[1]);
    hline(ctx, torsoX + 2, torsoY, Math.max(2, torsoW - 5), cfg.scarf[0]);
  }

  if (dir === 'up') {
    if (cfg.quiver) {
      drawOutlinedRect(ctx, cx + 1, torsoY + 1, 4, 9, PALETTE.leather[2], PALETTE.leather[4], PALETTE.leather[0], PALETTE.leather[3]);
      px(ctx, cx + 2, torsoY, PALETTE.ivory[0]);
      px(ctx, cx + 4, torsoY, PALETTE.crimson[1]);
    }
    if (cfg.pack) {
      drawOutlinedRect(ctx, cx - 4, torsoY + 1, 8, 9, PALETTE.leather[2], PALETTE.leather[4], PALETTE.leather[1], PALETTE.leather[3]);
    }
    if (cfg.cape) {
      drawOutlinedRect(ctx, cx - 6 + capeSway, torsoY + 1, 12, 16, cfg.cape[2], cfg.cape[4], cfg.cape[1], cfg.cape[3]);
    }
    if (cfg.scarf) {
      drawOutlinedRect(ctx, cx - 3 + capeSway, torsoY + 1, 6, 10, cfg.scarf[2], cfg.scarf[4], cfg.scarf[0], cfg.scarf[3]);
    }
  }

  // 5. Arms + Hands + Weapon / Flower Basket
  const armSwing = dir === 'down' || dir === 'up' ? stride : stride * facingDir;
  if (dir === 'down' || dir === 'up') {
    const lArmY = torsoY + 2 + armSwing;
    const rArmY = torsoY + 2 - armSwing;
    drawOutlinedRect(ctx, torsoX - 3, lArmY, 4, 7, cfg.tunic[2], cfg.tunic[4], cfg.tunic[1], cfg.tunic[3]);
    rect(ctx, torsoX - 2, lArmY + 5, 2, 2, cfg.skin[2]);
    drawOutlinedRect(ctx, torsoX + torsoW - 1, rArmY, 4, 7, cfg.tunic[2], cfg.tunic[4], cfg.tunic[1], cfg.tunic[3]);
    rect(ctx, torsoX + torsoW, rArmY + 5, 2, 2, cfg.skin[2]);
    if (cfg.basket && dir === 'down') {
      drawOutlinedRect(ctx, torsoX - 5, lArmY + 4, 5, 4, PALETTE.wood[2], PALETTE.wood[4]);
      px(ctx, torsoX - 4, lArmY + 3, PALETTE.crimson[0]);
      px(ctx, torsoX - 2, lArmY + 3, PALETTE.gold[0]);
    }
    if (dir === 'down' && cfg.weapon !== 'none') {
      drawHumanoidWeapon(ctx, cfg, torsoX + torsoW + 1, rArmY + 5, 'idle', 'right');
    }
  } else {
    const armY = battleMode === 'cast' ? torsoY - 3 : torsoY + 3;
    const handX = cx + facingDir * (battleMode === 'attack' ? 6 : 4) + armSwing;
    drawOutlinedRect(ctx, cx - 2, armY, 5, 7, cfg.tunic[1], cfg.tunic[4], cfg.tunic[0], cfg.tunic[3]);
    rect(ctx, handX, armY + 4, 3, 3, cfg.skin[1]);
    if (cfg.weapon !== 'none') {
      drawHumanoidWeapon(ctx, cfg, handX + facingDir, armY + 5, battleMode || 'idle', dir);
    }
  }

  // 6. 2.2-Head Chibi SD Head (Rounded dome crown + tapered chin + 2x4 Expressive Eyes + Crown Specular Halo)
  const headX = cx - 9;
  const faceX = cx - 7;
  // Base head silhouette with tapered chin
  rect(ctx, faceX + 2, headY + 3, 10, 12, cfg.skin[4]);
  rect(ctx, faceX, headY + 5, 14, 8, cfg.skin[4]);
  rect(ctx, faceX + 1, headY + 4, 12, 10, cfg.skin[2]);
  rect(ctx, faceX + 2, headY + 13, 10, 2, cfg.skin[2]);
  rect(ctx, faceX + 3, headY + 14, 8, 1, cfg.skin[3]);
  rect(ctx, faceX + 2, headY + 5, 10, 8, cfg.skin[1]);
  hline(ctx, faceX + 3, headY + 4, 8, cfg.skin[0]);

  if (dir === 'down') {
    // Expressive 2x4 eyes with dark lash, white catchlight & rosy cheek pixels
    const eyeY = headY + 8;
    // Left eye (2x4)
    hline(ctx, cx - 5, eyeY, 3, cfg.hair[4]);
    rect(ctx, cx - 5, eyeY + 1, 2, 3, PALETTE.ivory[0]);
    rect(ctx, cx - 4, eyeY + 1, 2, 3, cfg.eyeColor);
    px(ctx, cx - 5, eyeY + 1, '#ffffff');
    px(ctx, cx - 4, eyeY + 3, PALETTE.outlineDark);
    // Right eye (2x4)
    hline(ctx, cx + 2, eyeY, 3, cfg.hair[4]);
    rect(ctx, cx + 3, eyeY + 1, 2, 3, PALETTE.ivory[0]);
    rect(ctx, cx + 2, eyeY + 1, 2, 3, cfg.eyeColor);
    px(ctx, cx + 4, eyeY + 1, '#ffffff');
    px(ctx, cx + 3, eyeY + 3, PALETTE.outlineDark);

    // Rosy cheek pixels + soft mouth
    if (cfg.rosyCheeks) {
      px(ctx, cx - 6, eyeY + 4, PALETTE.blush);
      px(ctx, cx + 5, eyeY + 4, PALETTE.blush);
    }
    px(ctx, cx, eyeY + 5, cfg.skin[3]);

    if (cfg.mask) {
      rect(ctx, faceX + 1, eyeY + 3, 12, 4, cfg.mask[2]);
      hline(ctx, faceX + 2, eyeY + 3, 10, cfg.mask[0]);
    }
    if (cfg.beard) {
      rect(ctx, cx - 4, eyeY + 4, 8, 4, cfg.beard[2]);
      hline(ctx, cx - 3, eyeY + 7, 6, cfg.beard[4]);
    }
  } else if (dir === 'left' || dir === 'right') {
    const eyeX = cx + facingDir * 2;
    const eyeY = headY + 8;
    hline(ctx, eyeX - 1, eyeY, 3, cfg.hair[4]);
    rect(ctx, eyeX, eyeY + 1, 2, 3, PALETTE.ivory[0]);
    rect(ctx, eyeX + (facingDir > 0 ? 0 : 0), eyeY + 1, 2, 3, cfg.eyeColor);
    px(ctx, eyeX + (facingDir > 0 ? 1 : 0), eyeY + 1, '#ffffff');
    px(ctx, eyeX + (facingDir > 0 ? 0 : 1), eyeY + 3, PALETTE.outlineDark);
    if (cfg.rosyCheeks) {
      px(ctx, eyeX - facingDir * 2, eyeY + 4, PALETTE.blush);
    }
    px(ctx, cx - facingDir * 4, eyeY + 2, cfg.skin[3]);
    if (cfg.mask) {
      rect(ctx, faceX + 1, eyeY + 3, 12, 4, cfg.mask[2]);
    }
    if (cfg.beard) {
      rect(ctx, cx - 2 + facingDir * 2, eyeY + 4, 5, 4, cfg.beard[2]);
    }
  }

  // Hair Volume (18x16) + Curved Specular Crown Halo
  const hRamp = cfg.hair;
  if (cfg.hairStyle === 'helmet' || cfg.hairStyle === 'horned_helm') {
    drawOutlinedRect(ctx, headX + 1, headY, 16, 10, PALETTE.steel[2], PALETTE.steel[4], PALETTE.steel[0], PALETTE.steel[3]);
    hline(ctx, headX + 4, headY + 2, 10, '#ffffff');
    if (cfg.hairStyle === 'helmet') {
      rect(ctx, cx - 2, headY - 3, 4, 4, PALETTE.navy[1]);
      px(ctx, cx - 1, headY - 3, PALETTE.navy[0]);
    } else {
      rect(ctx, headX - 1, headY - 3, 4, 6, PALETTE.crimson[1]);
      rect(ctx, headX + 15, headY - 3, 4, 6, PALETTE.crimson[1]);
      hline(ctx, headX + 4, headY + 7, 10, PALETTE.crimson[2]);
    }
  } else if (cfg.hairStyle === 'hood' || cfg.hairStyle === 'hood_deep') {
    const hood = cfg.tunic;
    drawOutlinedRect(ctx, headX, headY, 18, 12, hood[2], hood[4], hood[1], hood[3]);
    if (dir === 'up') {
      drawOutlinedRect(ctx, headX, headY, 18, 16, hood[2], hood[4], hood[1], hood[3]);
    } else if (cfg.hairStyle === 'hood_deep') {
      rect(ctx, headX + 3, headY + 5, 12, 5, PALETTE.slate[4]);
      px(ctx, cx - 3, headY + 9, cfg.eyeColor);
      px(ctx, cx + 2, headY + 9, cfg.eyeColor);
    }
  } else {
    // Rounded dome hair crown (10 -> 14 -> 16 -> 18) + specular band
    hline(ctx, headX + 4, headY - 1, 10, hRamp[4]);
    hline(ctx, headX + 3, headY, 12, hRamp[4]);
    hline(ctx, headX + 4, headY, 10, hRamp[1]);
    hline(ctx, headX + 2, headY + 1, 14, hRamp[4]);
    hline(ctx, headX + 3, headY + 1, 12, hRamp[2]);
    rect(ctx, headX + 1, headY + 2, 16, 5, hRamp[2]);
    rect(ctx, headX, headY + 3, 18, 4, hRamp[2]);
    vline(ctx, headX + 1, headY + 2, 1, hRamp[4]);
    vline(ctx, headX + 16, headY + 2, 1, hRamp[4]);
    vline(ctx, headX, headY + 3, 4, hRamp[4]);
    vline(ctx, headX + 17, headY + 3, 4, hRamp[4]);
    // Curved bright specular hair-highlight halo across crown
    hline(ctx, headX + 4, headY + 2, 10, hRamp[0]);
    px(ctx, headX + 3, headY + 3, hRamp[0]);
    px(ctx, headX + 14, headY + 3, hRamp[0]);
    hline(ctx, headX + 6, headY + 2, 4, PALETTE.hairHighlight);

    if (dir === 'up') {
      drawOutlinedRect(ctx, headX + 1, headY, 16, 16, hRamp[2], hRamp[4], hRamp[1], hRamp[3]);
      hline(ctx, headX + 4, headY + 2, 10, hRamp[0]);
      hline(ctx, headX + 6, headY + 2, 4, PALETTE.hairHighlight);
      if (cfg.hairStyle === 'long_braid') {
        drawOutlinedRect(ctx, cx - 4, headY + 11, 8, 11, hRamp[2], hRamp[4], hRamp[1], hRamp[3]);
      } else if (cfg.hairStyle === 'twintails') {
        drawOutlinedRect(ctx, headX - 1, headY + 8, 4, 10, hRamp[2], hRamp[4], hRamp[0], hRamp[3]);
        drawOutlinedRect(ctx, headX + 15, headY + 8, 4, 10, hRamp[2], hRamp[4], hRamp[0], hRamp[3]);
      }
    } else if (dir === 'down') {
      // Thick parted bangs & side locks framing cheeks
      rect(ctx, headX + 1, headY + 5, 3, 9, hRamp[2]);
      vline(ctx, headX, headY + 5, 8, hRamp[4]);
      rect(ctx, headX + 14, headY + 5, 3, 9, hRamp[2]);
      vline(ctx, headX + 17, headY + 5, 8, hRamp[4]);
      rect(ctx, cx - 5, headY + 6, 3, 3, hRamp[1]);
      rect(ctx, cx + 2, headY + 6, 3, 3, hRamp[1]);
      px(ctx, cx - 1, headY + 7, hRamp[2]);
      px(ctx, cx + 1, headY + 7, hRamp[2]);

      if (cfg.hairStyle === 'spiky' || cfg.hairStyle === 'swept') {
        px(ctx, headX + 2, headY - 1, hRamp[2]);
        px(ctx, cx, headY - 2, hRamp[1]);
        px(ctx, cx + 1, headY - 1, hRamp[2]);
        px(ctx, headX + 14, headY - 1, hRamp[2]);
      }
      if (cfg.hairStyle === 'long_braid') {
        rect(ctx, headX + 1, headY + 9, 3, 11, hRamp[3]);
        rect(ctx, headX + 14, headY + 9, 3, 11, hRamp[3]);
      }
      if (cfg.hairStyle === 'twintails') {
        drawOutlinedRect(ctx, headX - 1, headY + 8, 3, 9, hRamp[2], hRamp[4], hRamp[0], hRamp[3]);
        drawOutlinedRect(ctx, headX + 16, headY + 8, 3, 9, hRamp[2], hRamp[4], hRamp[0], hRamp[3]);
        px(ctx, headX, headY + 7, PALETTE.crimson[1]);
        px(ctx, headX + 17, headY + 7, PALETTE.crimson[1]);
      }
    } else {
      const backHairX = dir === 'right' ? headX + 1 : headX + 11;
      rect(ctx, backHairX, headY + 5, 6, 10, hRamp[2]);
      px(ctx, cx + facingDir * 4, headY + 7, hRamp[1]);
      if (cfg.hairStyle === 'twintails' || cfg.hairStyle === 'long_braid') {
        const ptX = cx - facingDir * 8 + capeSway;
        drawOutlinedRect(ctx, ptX, headY + 7, 4, 11, hRamp[2], hRamp[4], hRamp[0], hRamp[3]);
      }
    }

    if (cfg.featherClip) {
      px(ctx, headX + 13, headY + 2, cfg.featherClip[0]);
      px(ctx, headX + 14, headY + 1, cfg.featherClip[1]);
      px(ctx, headX + 15, headY, cfg.featherClip[0]);
    }
    if (cfg.headband) {
      hline(ctx, headX + 2, headY + 4, 14, cfg.headband[1]);
      hline(ctx, headX + 4, headY + 4, 10, cfg.headband[0]);
    }
    if (cfg.hairStyle === 'beret') {
      drawOutlinedRect(ctx, headX + 1, headY - 2, 15, 5, cfg.tunic[2], cfg.tunic[4], cfg.tunic[0], cfg.tunic[3]);
      px(ctx, headX + 14, headY - 3, PALETTE.gold[0]);
    }
  }

  // 7. Battle Mode Overlays
  if (battleMode === 'cast') {
    const elem = PALETTE[cfg.castElement] || PALETTE.holy;
    px(ctx, cx - 10, headY + 3, elem[0]);
    px(ctx, cx + 10, headY + 5, elem[1]);
    px(ctx, cx - 9, torsoY + 7, elem[2]);
    px(ctx, cx + 9, torsoY + 1, elem[0]);
    hline(ctx, cx - 8, 44, 16, elem[1]);
  } else if (battleMode === 'hit') {
    px(ctx, cx - 8, torsoY + 2, '#ffffff');
    px(ctx, cx + 8, torsoY + 5, PALETTE.crimson[0]);
    px(ctx, cx - 6, headY + 5, '#ffffff');
  }
}

// ---------- Dedicated Non-Humanoid Monster & Statue Painters ----------

function drawGoddessStatue(ctx) {
  drawShadow(ctx, 16, 45, 11, 3);
  drawOutlinedRect(ctx, 5, 38, 22, 8, PALETTE.stone[2], PALETTE.stone[4], PALETTE.stone[0], PALETTE.stone[3]);
  drawOutlinedRect(ctx, 7, 34, 18, 5, PALETTE.ivory[2], PALETTE.ivory[4], PALETTE.ivory[0], PALETTE.ivory[3]);
  hline(ctx, 9, 36, 14, PALETTE.gold[1]);
  drawOutlinedRect(ctx, 3, 17, 7, 13, PALETTE.ivory[2], PALETTE.ivory[4], PALETTE.ivory[0], PALETTE.ivory[3]);
  drawOutlinedRect(ctx, 22, 17, 7, 13, PALETTE.ivory[2], PALETTE.ivory[4], PALETTE.ivory[0], PALETTE.ivory[3]);
  drawOutlinedRect(ctx, 10, 17, 12, 18, PALETTE.ivory[1], PALETTE.ivory[4], PALETTE.ivory[0], PALETTE.ivory[3]);
  rect(ctx, 14, 21, 4, 3, PALETTE.ivory[0]);
  vline(ctx, 15, 24, 9, PALETTE.gold[1]);
  ellipseFill(ctx, 16, 9, 7, 6, PALETTE.gold[1]);
  ellipseFill(ctx, 16, 9, 5, 4, PALETTE.ice[1]);
  drawOutlinedRect(ctx, 11, 7, 10, 10, PALETTE.ivory[1], PALETTE.ivory[4], PALETTE.ivory[0], PALETTE.ivory[2]);
  hline(ctx, 13, 12, 2, PALETTE.stone[3]);
  hline(ctx, 17, 12, 2, PALETTE.stone[3]);
  px(ctx, 8, 6, PALETTE.ice[0]);
  px(ctx, 23, 5, PALETTE.gold[0]);
}

function drawFairyStatue(ctx) {
  drawShadow(ctx, 16, 45, 11, 3);
  // Mossy Sylphid shrine pedestal
  drawOutlinedRect(ctx, 5, 37, 22, 9, PALETTE.stone[2], PALETTE.stone[4], PALETTE.stone[0], PALETTE.stone[3]);
  rect(ctx, 7, 38, 6, 3, PALETTE.ruinMoss[1]);
  rect(ctx, 19, 41, 6, 3, PALETTE.ruinMoss[2]);
  // Translucent emerald/aqua sylph wings
  drawOutlinedRect(ctx, 3, 14, 8, 15, PALETTE.heal[1], PALETTE.emerald[4], PALETTE.heal[0], PALETTE.emerald[2]);
  drawOutlinedRect(ctx, 21, 14, 8, 15, PALETTE.heal[1], PALETTE.emerald[4], PALETTE.heal[0], PALETTE.emerald[2]);
  // Carved maiden body & glowing spirit crystal
  drawOutlinedRect(ctx, 10, 17, 12, 20, PALETTE.ivory[1], PALETTE.emerald[4], PALETTE.ivory[0], PALETTE.ivory[2]);
  circleFill(ctx, 16, 23, 3, PALETTE.heal[0]);
  px(ctx, 16, 23, '#ffffff');
  drawOutlinedRect(ctx, 11, 7, 10, 10, PALETTE.ivory[0], PALETTE.emerald[4], '#ffffff', PALETTE.ivory[2]);
  px(ctx, 13, 12, PALETTE.emerald[3]);
  px(ctx, 18, 12, PALETTE.emerald[3]);
  px(ctx, 7, 8, PALETTE.heal[0]);
  px(ctx, 25, 9, PALETTE.heal[0]);
}

function drawSlimeFrame(ctx, isKing, dir, frameIdx, battleMode = null) {
  const ramp = isKing ? PALETTE.navy : PALETTE.slime;
  const cx = 16 + (battleMode === 'attack' ? -3 : battleMode === 'hit' ? 2 : 0);
  const squish = battleMode === 'down' ? 5 : frameIdx === 1 ? 1 : 0;
  const lift = frameIdx === 0 || frameIdx === 2 ? -2 : 0;
  const cy = (battleMode === 'down' ? 40 : 35) + lift;

  drawShadow(ctx, cx, 45, 10, 3);
  if (battleMode === 'down') {
    ellipseFill(ctx, cx, 41, 12, 4, ramp[4]);
    ellipseFill(ctx, cx, 40, 11, 3, ramp[2]);
    ellipseFill(ctx, cx - 3, 39, 4, 1, ramp[0]);
    return;
  }

  const rx = 10 + squish;
  const ry = Math.max(5, 9 - squish);
  if (isKing) {
    // 우두머리는 작은 슬라임이 뭉친 덩어리: 옆구리에 혹이 붙는다 (2026-12-25 새 원화에 맞춰 왕관을 뺌)
    ellipseFill(ctx, cx - rx + 1, cy + 3, 5, 4, ramp[4]);
    ellipseFill(ctx, cx + rx - 1, cy + 3, 5, 4, ramp[4]);
    ellipseFill(ctx, cx - rx + 1, cy + 3, 4, 3, ramp[2]);
    ellipseFill(ctx, cx + rx - 1, cy + 3, 4, 3, ramp[2]);
  }
  ellipseFill(ctx, cx, cy, rx + 1, ry + 1, ramp[4]);
  ellipseFill(ctx, cx, cy, rx, ry, ramp[2]);
  ellipseFill(ctx, cx, cy - 1, rx - 2, ry - 2, ramp[1]);
  rect(ctx, cx - 5, cy - ry + 2, 4, 2, ramp[0]);
  px(ctx, cx - 6, cy - ry + 3, '#ffffff');

  if (dir !== 'up') {
    const off = dir === 'left' ? -2 : dir === 'right' ? 2 : 0;
    rect(ctx, cx - 4 + off, cy - 1, 2, 3, PALETTE.outlineDark);
    rect(ctx, cx + 2 + off, cy - 1, 2, 3, PALETTE.outlineDark);
    px(ctx, cx - 4 + off, cy - 1, '#ffffff');
    px(ctx, cx + 2 + off, cy - 1, '#ffffff');
    if (isKing) {
      // 성난 눈썹과 벌린 입
      px(ctx, cx - 5 + off, cy - 3, PALETTE.outlineDark);
      px(ctx, cx - 4 + off, cy - 2, PALETTE.outlineDark);
      px(ctx, cx + 4 + off, cy - 3, PALETTE.outlineDark);
      px(ctx, cx + 3 + off, cy - 2, PALETTE.outlineDark);
      rect(ctx, cx - 1 + off, cy + 2, 3, 2, ramp[4]);
    }
  }

  if (isKing) {
    // 삼킨 단검 한 자루와 동전이 젤리 속에 비친다
    rect(ctx, cx + 5, cy - 4, 1, 4, PALETTE.steel[2]);
    px(ctx, cx + 5, cy - 5, PALETTE.steel[0]);
    rect(ctx, cx + 4, cy, 3, 1, PALETTE.gold[3]);
    px(ctx, cx - 6, cy + 3, PALETTE.gold[2]);
    px(ctx, cx + 2, cy + 5, PALETTE.gold[2]);
  }

  if (battleMode === 'cast') {
    px(ctx, cx - 11, cy - 6, PALETTE.ice[0]);
    px(ctx, cx + 11, cy - 4, PALETTE.ice[1]);
  }
}

function drawWolfFrame(ctx, dir, frameIdx, battleMode = null) {
  const cx = 16 + (battleMode === 'attack' ? -3 : battleMode === 'hit' ? 2 : 0);
  const bob = frameIdx === 1 ? 1 : 0;
  const f = dir === 'right' ? 1 : -1;
  drawShadow(ctx, cx, 45, 11, 3);

  if (battleMode === 'down') {
    ellipseFill(ctx, cx, 40, 11, 5, PALETTE.stone[4]);
    ellipseFill(ctx, cx, 39, 9, 4, PALETTE.stone[2]);
    return;
  }

  const bodyY = 29 + bob;
  const stride = frameIdx === 0 ? -1 : frameIdx === 2 ? 1 : 0;
  rect(ctx, cx - 7 + stride, bodyY + 7, 3, 7, PALETTE.stone[3]);
  rect(ctx, cx + 4 - stride, bodyY + 7, 3, 7, PALETTE.stone[3]);
  rect(ctx, cx - 4 - stride, bodyY + 7, 3, 8, PALETTE.stone[2]);
  rect(ctx, cx + 1 + stride, bodyY + 7, 3, 8, PALETTE.stone[2]);

  drawOutlinedRect(ctx, cx - 9, bodyY, 18, 9, PALETTE.stone[2], PALETTE.stone[4], PALETTE.stone[0], PALETTE.stone[3]);
  drawOutlinedRect(ctx, cx - f * 10, bodyY + 1, 5, 4, PALETTE.stone[3], PALETTE.stone[4], PALETTE.stone[1], PALETTE.stone[3]);

  const hx = dir === 'down' || dir === 'up' ? cx - 5 : cx + f * 4 - 4;
  drawOutlinedRect(ctx, hx, bodyY - 7, 10, 9, PALETTE.stone[1], PALETTE.stone[4], PALETTE.stone[0], PALETTE.stone[3]);
  rect(ctx, hx + 1, bodyY - 10, 3, 4, PALETTE.stone[4]);
  px(ctx, hx + 2, bodyY - 9, PALETTE.stone[0]);
  rect(ctx, hx + 6, bodyY - 10, 3, 4, PALETTE.stone[4]);
  px(ctx, hx + 7, bodyY - 9, PALETTE.stone[0]);
  if (dir !== 'up') {
    px(ctx, hx + (f > 0 ? 7 : 2), bodyY - 4, PALETTE.gold[0]);
    if (dir === 'down') px(ctx, hx + 7, bodyY - 4, PALETTE.gold[0]);
    if (battleMode === 'attack') {
      px(ctx, hx + (f > 0 ? 9 : 0), bodyY - 1, '#ffffff');
    }
  }
}

function drawGoblinFrame(ctx, dir, frameIdx, battleMode = null) {
  const cx = 16 + (battleMode === 'attack' ? -3 : battleMode === 'hit' ? 2 : 0);
  const bob = frameIdx === 1 ? 0 : -1;
  const f = dir === 'right' ? 1 : -1;
  drawShadow(ctx, cx, 45, 8, 2);

  if (battleMode === 'down') {
    drawOutlinedRect(ctx, 8, 36, 15, 7, PALETTE.goblin[2], PALETTE.goblin[4]);
    return;
  }

  const headY = 12 + bob;
  const torsoY = 26 + bob;
  const stride = frameIdx === 0 ? -1 : frameIdx === 2 ? 1 : 0;

  rect(ctx, cx - 5, torsoY + 9, 4, 7 + stride, PALETTE.goblin[3]);
  rect(ctx, cx + 1, torsoY + 9, 4, 7 - stride, PALETTE.goblin[3]);
  drawOutlinedRect(ctx, cx - 6, torsoY, 12, 10, PALETTE.leather[2], PALETTE.leather[4], PALETTE.leather[1], PALETTE.leather[3]);

  const clubX = cx + f * 7;
  vline(ctx, clubX, torsoY - 5, 11, PALETTE.wood[2]);
  rect(ctx, clubX - 2, torsoY - 8, 5, 5, PALETTE.wood[4]);
  rect(ctx, clubX - 1, torsoY - 7, 3, 3, PALETTE.wood[1]);
  px(ctx, clubX - 2, torsoY - 6, PALETTE.steel[0]);

  // Chibi oversized green goblin head + long pointed ears
  drawOutlinedRect(ctx, cx - 7, headY, 14, 13, PALETTE.goblin[2], PALETTE.goblin[4], PALETTE.goblin[0], PALETTE.goblin[3]);
  rect(ctx, cx - 11, headY + 4, 4, 3, PALETTE.goblin[1]);
  rect(ctx, cx + 7, headY + 4, 4, 3, PALETTE.goblin[1]);
  if (dir !== 'up') {
    px(ctx, cx - 3, headY + 6, PALETTE.gold[0]);
    px(ctx, cx + 2, headY + 6, PALETTE.gold[0]);
    hline(ctx, cx - 2, headY + 10, 5, PALETTE.ivory[0]);
  }
}

function drawSkeletonKnightFrame(ctx, dir, frameIdx, battleMode = null) {
  const cx = 16 + (battleMode === 'attack' ? -3 : battleMode === 'hit' ? 2 : 0);
  const bob = frameIdx === 1 ? 0 : -1;
  drawShadow(ctx, cx, 45, 8, 2);

  if (battleMode === 'down') {
    drawOutlinedRect(ctx, 7, 37, 16, 6, PALETTE.bone[2], PALETTE.bone[4]);
    rect(ctx, 18, 34, 7, 7, PALETTE.bone[1]);
    return;
  }

  const headY = 8 + bob;
  const torsoY = 23 + bob;
  const stride = frameIdx === 0 ? -1 : frameIdx === 2 ? 1 : 0;

  drawOutlinedRect(ctx, cx - 6, torsoY + 1, 12, 15, PALETTE.crimson[3], PALETTE.crimson[4], PALETTE.crimson[2], PALETTE.crimson[4]);
  rect(ctx, cx - 4, torsoY + 11, 3, 9 + stride, PALETTE.bone[2]);
  rect(ctx, cx + 1, torsoY + 11, 3, 9 - stride, PALETTE.bone[2]);
  rect(ctx, cx - 5, torsoY + 17, 4, 5, PALETTE.steel[3]);
  rect(ctx, cx + 1, torsoY + 17, 4, 5, PALETTE.steel[3]);

  drawOutlinedRect(ctx, cx - 5, torsoY, 10, 12, PALETTE.steel[3], PALETTE.steel[4], PALETTE.steel[1], PALETTE.steel[4]);
  hline(ctx, cx - 3, torsoY + 3, 6, PALETTE.bone[1]);
  hline(ctx, cx - 3, torsoY + 6, 6, PALETTE.bone[1]);
  drawOutlinedRect(ctx, cx - 8, torsoY, 4, 5, PALETTE.steel[2], PALETTE.steel[4], PALETTE.steel[0], PALETTE.steel[3]);
  drawOutlinedRect(ctx, cx + 4, torsoY, 4, 5, PALETTE.steel[2], PALETTE.steel[4], PALETTE.steel[0], PALETTE.steel[3]);

  drawOutlinedRect(ctx, cx - 6, headY, 12, 14, PALETTE.bone[1], PALETTE.bone[4], PALETTE.bone[0], PALETTE.bone[3]);
  if (dir !== 'up') {
    rect(ctx, cx - 4, headY + 6, 3, 3, PALETTE.outlineDark);
    rect(ctx, cx + 1, headY + 6, 3, 3, PALETTE.outlineDark);
    px(ctx, cx - 3, headY + 7, PALETTE.ice[1]);
    px(ctx, cx + 2, headY + 7, PALETTE.ice[1]);
    hline(ctx, cx - 2, headY + 11, 5, PALETTE.bone[3]);
  }
  drawHumanoidWeapon(ctx, { weapon: 'sword', weaponColor: PALETTE.steel }, cx - 7, torsoY + 6, battleMode || 'idle', 'left');
}

function drawTreantFrame(ctx, dir, frameIdx, battleMode = null) {
  const cx = 16 + (battleMode === 'attack' ? -3 : battleMode === 'hit' ? 2 : 0);
  const bob = frameIdx === 1 ? 1 : 0;
  drawShadow(ctx, cx, 45, 10, 3);

  if (battleMode === 'down') {
    drawOutlinedRect(ctx, 5, 34, 22, 10, PALETTE.wood[3], PALETTE.wood[4]);
    return;
  }

  drawOutlinedRect(ctx, cx - 7, 17 + bob, 14, 24, PALETTE.wood[2], PALETTE.wood[4], PALETTE.wood[1], PALETTE.wood[3]);
  rect(ctx, cx - 9, 36 + bob, 5, 7, PALETTE.wood[3]);
  rect(ctx, cx + 4, 36 + bob, 5, 7, PALETTE.wood[3]);
  drawOutlinedRect(ctx, cx - 12, 22 + bob, 5, 9, PALETTE.wood[3], PALETTE.wood[4], PALETTE.wood[1], PALETTE.wood[3]);
  drawOutlinedRect(ctx, cx + 7, 22 + bob, 5, 9, PALETTE.wood[3], PALETTE.wood[4], PALETTE.wood[1], PALETTE.wood[3]);
  ellipseFill(ctx, cx, 13 + bob, 11, 7, PALETTE.leaf[4]);
  ellipseFill(ctx, cx, 12 + bob, 10, 6, PALETTE.leaf[2]);
  ellipseFill(ctx, cx - 2, 10 + bob, 6, 3, PALETTE.leaf[0]);

  if (dir !== 'up') {
    rect(ctx, cx - 4, 23 + bob, 2, 2, PALETTE.gold[0]);
    rect(ctx, cx + 2, 23 + bob, 2, 2, PALETTE.gold[0]);
    rect(ctx, cx - 2, 27 + bob, 4, 3, PALETTE.wood[4]);
  }
}

function drawGargoyleFrame(ctx, dir, frameIdx, battleMode = null) {
  const cx = 16 + (battleMode === 'attack' ? -3 : battleMode === 'hit' ? 2 : 0);
  const hover = frameIdx === 1 ? -1 : 1;
  drawShadow(ctx, cx, 45, 9, 2);

  if (battleMode === 'down') {
    drawOutlinedRect(ctx, 6, 36, 20, 8, PALETTE.stone[3], PALETTE.stone[4]);
    return;
  }

  const cy = 22 + hover;
  drawOutlinedRect(ctx, cx - 14, cy - 6, 8, 12, PALETTE.stone[3], PALETTE.stone[4], PALETTE.stone[1], PALETTE.stone[4]);
  drawOutlinedRect(ctx, cx + 6, cy - 6, 8, 12, PALETTE.stone[3], PALETTE.stone[4], PALETTE.stone[1], PALETTE.stone[4]);
  drawOutlinedRect(ctx, cx - 6, cy - 2, 12, 15, PALETTE.stone[2], PALETTE.stone[4], PALETTE.stone[0], PALETTE.stone[3]);
  rect(ctx, cx - 5, cy + 12, 4, 7, PALETTE.stone[3]);
  rect(ctx, cx + 1, cy + 12, 4, 7, PALETTE.stone[3]);
  drawOutlinedRect(ctx, cx - 5, cy - 12, 10, 10, PALETTE.stone[1], PALETTE.stone[4], PALETTE.stone[0], PALETTE.stone[3]);
  rect(ctx, cx - 6, cy - 16, 3, 5, PALETTE.stone[4]);
  rect(ctx, cx + 3, cy - 16, 3, 5, PALETTE.stone[4]);
  if (dir !== 'up') {
    px(ctx, cx - 3, cy - 8, PALETTE.crimson[0]);
    px(ctx, cx + 2, cy - 8, PALETTE.crimson[0]);
  }
}

function drawAbyssalCrystalFrame(ctx, frameIdx, battleMode = null) {
  const cx = 16;
  const floatY = frameIdx === 1 ? -2 : 0;
  drawShadow(ctx, cx, 44, 8, 2);
  if (battleMode === 'down') {
    rect(ctx, 10, 39, 12, 4, PALETTE.abyss[3]);
    px(ctx, 13, 38, PALETTE.abyss[1]);
    return;
  }
  const topY = 10 + floatY;
  for (let row = 0; row < 26; row += 1) {
    const halfW = row < 13 ? Math.floor((row + 2) * 0.7) : Math.floor((26 - row + 1) * 0.7);
    hline(ctx, cx - halfW - 1, topY + row, halfW * 2 + 2, PALETTE.abyss[4]);
    hline(ctx, cx - halfW, topY + row, halfW * 2, row % 2 === 0 ? PALETTE.abyss[2] : PALETTE.abyss[3]);
    if (halfW > 2) {
      hline(ctx, cx - halfW + 1, topY + row, Math.max(1, halfW - 1), PALETTE.abyss[1]);
    }
  }
  circleFill(ctx, cx, topY + 13, 3, PALETTE.abyss[0]);
  px(ctx, cx, topY + 13, '#ffffff');
  px(ctx, cx - 10, topY + 9 + (frameIdx % 2), PALETTE.abyss[0]);
  px(ctx, cx + 10, topY + 16 - (frameIdx % 2), PALETTE.abyss[0]);
}

// ---------- 48x64 Boss Painters ----------

function drawBossCorruptedTreant(ctx, dir, frameIdx, battleMode = null) {
  const cx = 24 + (battleMode === 'attack' ? -4 : battleMode === 'hit' ? 3 : 0);
  const bob = frameIdx === 1 ? 1 : 0;
  drawShadow(ctx, cx, 59, 17, 4);

  if (battleMode === 'down') {
    drawOutlinedRect(ctx, 8, 44, 32, 14, PALETTE.wood[3], PALETTE.wood[4]);
    ellipseFill(ctx, cx, 46, 14, 6, PALETTE.abyss[3]);
    return;
  }

  drawOutlinedRect(ctx, cx - 12, 24 + bob, 24, 33, PALETTE.wood[2], PALETTE.wood[4], PALETTE.wood[1], PALETTE.wood[3]);
  drawOutlinedRect(ctx, cx - 16, 48 + bob, 8, 10, PALETTE.wood[3], PALETTE.wood[4], PALETTE.wood[2], PALETTE.wood[4]);
  drawOutlinedRect(ctx, cx + 8, 48 + bob, 8, 10, PALETTE.wood[3], PALETTE.wood[4], PALETTE.wood[2], PALETTE.wood[4]);

  drawOutlinedRect(ctx, cx - 21, 26 + bob, 9, 18, PALETTE.wood[3], PALETTE.wood[4], PALETTE.wood[1], PALETTE.wood[4]);
  drawOutlinedRect(ctx, cx + 12, 26 + bob, 9, 18, PALETTE.wood[3], PALETTE.wood[4], PALETTE.wood[1], PALETTE.wood[4]);
  vline(ctx, cx - 16, 29 + bob, 10, PALETTE.abyss[1]);
  vline(ctx, cx + 16, 29 + bob, 10, PALETTE.abyss[1]);

  ellipseFill(ctx, cx, 16 + bob, 18, 11, PALETTE.leaf[4]);
  ellipseFill(ctx, cx, 15 + bob, 16, 9, PALETTE.leaf[3]);
  ellipseFill(ctx, cx - 4, 12 + bob, 10, 5, PALETTE.leaf[2]);
  circleFill(ctx, cx - 8, 14 + bob, 2, PALETTE.abyss[1]);
  circleFill(ctx, cx + 8, 16 + bob, 2, PALETTE.abyss[1]);
  circleFill(ctx, cx + 1, 10 + bob, 2, PALETTE.abyss[0]);

  if (dir !== 'up') {
    rect(ctx, cx - 6, 30 + bob, 3, 3, PALETTE.abyss[0]);
    rect(ctx, cx + 3, 30 + bob, 3, 3, PALETTE.abyss[0]);
    rect(ctx, cx - 1, 26 + bob, 3, 3, PALETTE.crimson[0]);
    rect(ctx, cx - 4, 37 + bob, 8, 5, PALETTE.abyss[4]);
    hline(ctx, cx - 3, 38 + bob, 6, PALETTE.abyss[1]);
  }
}

function drawBossValen(ctx, phase2, dir, frameIdx, battleMode = null) {
  const cx = 24 + (battleMode === 'attack' ? -4 : battleMode === 'hit' ? 3 : 0);
  const bob = frameIdx === 1 ? 0 : -1;
  const stride = frameIdx === 0 ? -1 : frameIdx === 2 ? 1 : 0;
  const f = dir === 'right' ? 1 : -1;

  drawShadow(ctx, cx, 60, 13, 3);
  if (battleMode === 'down') {
    drawOutlinedRect(ctx, 10, 48, 26, 10, PALETTE.slate[2], PALETTE.slate[4]);
    drawOutlinedRect(ctx, 28, 45, 10, 10, PALETTE.hairValen[2], PALETTE.hairValen[4]);
    return;
  }

  if (phase2) {
    const auraShift = frameIdx % 2;
    ellipseFill(ctx, cx, 36 + bob, 19 + auraShift, 22, hexToRgba(PALETTE.abyss[2], 0.42));
    ellipseFill(ctx, cx, 34 + bob, 14, 18, hexToRgba(PALETTE.crimson[1], 0.35));
    for (let i = -14; i <= 14; i += 7) {
      vline(ctx, cx + i, 12 + Math.abs(i % 3) + bob, 8, PALETTE.abyss[1]);
      px(ctx, cx + i, 10 + bob, PALETTE.abyss[0]);
    }
  }

  const headY = 8 + bob;
  const torsoY = 27 + bob;
  const legY = 43 + bob;

  // Flowing crimson cloak + high collar
  drawOutlinedRect(ctx, cx - 11 + stride, torsoY + 1, 22, 25, PALETTE.crimson[2], PALETTE.crimson[4], PALETTE.crimson[1], PALETTE.crimson[3]);
  rect(ctx, cx - 10, torsoY - 3, 4, 6, PALETTE.crimson[2]);
  rect(ctx, cx + 6, torsoY - 3, 4, 6, PALETTE.crimson[2]);

  rect(ctx, cx - 6, legY, 4, 11 + stride, PALETTE.slate[3]);
  rect(ctx, cx + 2, legY, 4, 11 - stride, PALETTE.slate[3]);
  drawOutlinedRect(ctx, cx - 7, legY + 9 + stride, 5, 7, PALETTE.steel[3], PALETTE.steel[4], PALETTE.steel[1], PALETTE.steel[4]);
  drawOutlinedRect(ctx, cx + 2, legY + 9 - stride, 5, 7, PALETTE.steel[3], PALETTE.steel[4], PALETTE.steel[1], PALETTE.steel[4]);

  drawOutlinedRect(ctx, cx - 8, torsoY, 16, 17, PALETTE.slate[2], PALETTE.slate[4], PALETTE.slate[0], PALETTE.slate[3]);
  vline(ctx, cx - 1, torsoY + 2, 14, PALETTE.gold[1]);
  vline(ctx, cx, torsoY + 2, 14, PALETTE.crimson[1]);
  drawOutlinedRect(ctx, cx - 12, torsoY, 6, 7, PALETTE.steel[2], PALETTE.steel[4], PALETTE.steel[0], PALETTE.steel[3]);
  drawOutlinedRect(ctx, cx + 6, torsoY, 6, 7, PALETTE.steel[2], PALETTE.steel[4], PALETTE.steel[0], PALETTE.steel[3]);

  if (phase2) {
    circleFill(ctx, cx, torsoY + 7, 2, PALETTE.abyss[0]);
    px(ctx, cx, torsoY + 7, '#ffffff');
  }

  const swordX = dir === 'right' ? cx + 11 : cx - 11;
  drawHumanoidWeapon(
    ctx,
    { weapon: 'greatsword', weaponColor: phase2 ? PALETTE.abyss : PALETTE.crimson },
    swordX,
    torsoY + 9,
    battleMode || 'idle',
    dir === 'right' ? 'right' : 'left'
  );

  // Chibi-proportioned head + silver-white hair + dark winged brow-circlet
  drawOutlinedRect(ctx, cx - 8, headY + 2, 16, 16, PALETTE.skinPale[2], PALETTE.skinPale[4], PALETTE.skinPale[1], PALETTE.skinPale[3]);
  drawOutlinedRect(ctx, cx - 9, headY - 1, 18, 8, PALETTE.hairValen[2], PALETTE.hairValen[4], PALETTE.hairValen[0], PALETTE.hairValen[3]);
  hline(ctx, cx - 5, headY + 1, 10, '#ffffff');
  // Winged dark steel crown/circlet matching Valen portrait
  drawOutlinedRect(ctx, cx - 9, headY + 3, 18, 4, PALETTE.slate[2], PALETTE.slate[4], PALETTE.steel[1], PALETTE.slate[4]);
  px(ctx, cx - 10, headY + 1, PALETTE.steel[2]);
  px(ctx, cx + 9, headY + 1, PALETTE.steel[2]);
  px(ctx, cx, headY + 4, PALETTE.crimson[1]);

  if (dir === 'up') {
    drawOutlinedRect(ctx, cx - 9, headY - 1, 18, 19, PALETTE.hairValen[2], PALETTE.hairValen[4], PALETTE.hairValen[0], PALETTE.hairValen[3]);
  } else {
    rect(ctx, cx - 9, headY + 6, 3, 13, PALETTE.hairValen[2]);
    rect(ctx, cx + 6, headY + 6, 3, 13, PALETTE.hairValen[2]);
    const eyeOff = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
    rect(ctx, cx - 4 + eyeOff, headY + 10, 2, 3, PALETTE.crimson[0]);
    rect(ctx, cx + 2 + eyeOff, headY + 10, 2, 3, PALETTE.crimson[0]);
    px(ctx, cx - 4 + eyeOff, headY + 10, '#ffffff');
    px(ctx, cx + 2 + eyeOff, headY + 10, '#ffffff');
  }
  if (battleMode === 'cast' || phase2) {
    px(ctx, cx - 14 + f, headY + 4, PALETTE.abyss[0]);
    px(ctx, cx + 14 + f, headY + 9, PALETTE.abyss[1]);
  }
}

// ---------- Prop Painters (32x32 or 32x48) ----------

function drawPropSurface(spriteId) {
  const isTablet = spriteId === 'tablet_node';
  const w = 32;
  const h = isTablet ? 48 : 32;
  const surf = createSurface(w, h);
  const ctx = surf.getContext('2d');

  if (spriteId === 'chest_closed' || spriteId === 'chest_open') {
    drawShadow(ctx, 16, 28, 11, 3);
    drawOutlinedRect(ctx, 5, 13, 22, 15, PALETTE.wood[2], PALETTE.wood[4], PALETTE.wood[1], PALETTE.wood[3]);
    vline(ctx, 8, 14, 13, PALETTE.gold[2]);
    vline(ctx, 23, 14, 13, PALETTE.gold[2]);
    hline(ctx, 6, 19, 20, PALETTE.gold[1]);
    if (spriteId === 'chest_closed') {
      hline(ctx, 7, 15, 18, PALETTE.wood[0]);
      rect(ctx, 14, 18, 4, 4, PALETTE.gold[0]);
      px(ctx, 15, 20, PALETTE.outlineDark);
    } else {
      drawOutlinedRect(ctx, 5, 7, 22, 8, PALETTE.wood[3], PALETTE.wood[4], PALETTE.wood[1], PALETTE.wood[3]);
      rect(ctx, 7, 14, 18, 5, PALETTE.slate[4]);
      hline(ctx, 7, 19, 18, PALETTE.gold[0]);
    }
  } else if (spriteId === 'switch_off' || spriteId === 'switch_on') {
    const on = spriteId === 'switch_on';
    const orb = on ? PALETTE.emerald : PALETTE.stone;
    drawShadow(ctx, 16, 28, 10, 3);
    drawOutlinedRect(ctx, 7, 18, 18, 11, PALETTE.stone[2], PALETTE.stone[4], PALETTE.stone[0], PALETTE.stone[3]);
    drawOutlinedRect(ctx, 10, 10, 12, 10, PALETTE.slate[2], PALETTE.slate[4], PALETTE.slate[0], PALETTE.slate[3]);
    circleFill(ctx, 16, 14, 4, orb[4]);
    circleFill(ctx, 16, 14, 3, orb[1]);
    px(ctx, 15, 13, on ? '#ffffff' : orb[0]);
    if (on) {
      px(ctx, 9, 8, PALETTE.emerald[0]);
      px(ctx, 22, 8, PALETTE.emerald[0]);
      px(ctx, 16, 5, '#ffffff');
    }
  } else if (spriteId === 'herb_node') {
    drawShadow(ctx, 16, 27, 9, 3);
    drawOutlinedRect(ctx, 8, 16, 7, 10, PALETTE.emerald[2], PALETTE.emerald[4], PALETTE.emerald[0], PALETTE.emerald[3]);
    drawOutlinedRect(ctx, 17, 16, 7, 10, PALETTE.emerald[2], PALETTE.emerald[4], PALETTE.emerald[0], PALETTE.emerald[3]);
    drawOutlinedRect(ctx, 12, 13, 8, 13, PALETTE.heal[2], PALETTE.heal[4], PALETTE.heal[0], PALETTE.heal[3]);
    circleFill(ctx, 11, 13, 2, PALETTE.ice[1]);
    circleFill(ctx, 20, 14, 2, PALETTE.ice[1]);
    circleFill(ctx, 16, 10, 2, '#ffffff');
  } else if (spriteId === 'tablet_node') {
    drawShadow(ctx, 16, 44, 11, 3);
    drawOutlinedRect(ctx, 6, 34, 20, 11, PALETTE.stone[3], PALETTE.stone[4], PALETTE.stone[1], PALETTE.stone[4]);
    drawOutlinedRect(ctx, 8, 8, 16, 28, PALETTE.stone[2], PALETTE.stone[4], PALETTE.stone[0], PALETTE.stone[3]);
    hline(ctx, 11, 14, 10, PALETTE.ice[1]);
    hline(ctx, 11, 19, 8, PALETTE.ice[0]);
    hline(ctx, 12, 24, 9, PALETTE.ice[1]);
    hline(ctx, 11, 29, 7, PALETTE.gold[1]);
  } else if (spriteId === 'lockbox_node') {
    drawShadow(ctx, 16, 28, 10, 3);
    drawOutlinedRect(ctx, 6, 12, 20, 16, PALETTE.navy[2], PALETTE.navy[4], PALETTE.navy[1], PALETTE.navy[3]);
    hline(ctx, 7, 14, 18, PALETTE.gold[1]);
    hline(ctx, 7, 25, 18, PALETTE.gold[2]);
    rect(ctx, 13, 18, 6, 5, PALETTE.gold[0]);
    px(ctx, 16, 20, PALETTE.crimson[1]);
  }

  return surf;
}

// ---------- Emote Bubbles (20x20) ----------

const EMOTE_GRIDS = {
  '!': [
    '........rrrr........',
    '........rrrr........',
    '........ryyr........',
    '........rrrr........',
    '........rrrr........',
    '.........rr.........',
    '.........rr.........',
    '....................',
    '........rrrr........',
    '........ryyr........',
  ],
  '?': [
    '.......bbbbbb.......',
    '......bbcbbbbb......',
    '......bb....bb......',
    '............bb......',
    '..........bbb.......',
    '.........bbb........',
    '.........bb.........',
    '....................',
    '.........bb.........',
    '.........bb.........',
  ],
  '...': [
    '....................',
    '....................',
    '....................',
    '....................',
    '....ss...ss...ss....',
    '....dd...dd...dd....',
    '....................',
    '....................',
    '....................',
    '....................',
  ],
  heart: [
    '....................',
    '....rrr......rrr....',
    '...rpppr....rpppr...',
    '..rpppppr..rpppppr..',
    '..rppppppppppppppr..',
    '...rppppppppppppr...',
    '....rppppppppppr....',
    '.....rppppppppr.....',
    '......rppppppr......',
    '........rppr........',
  ],
  anger: [
    '...rr..........rr...',
    '....rr........rr....',
    '..rrrrr......rrrrr..',
    '....................',
    '....................',
    '..rrrrr......rrrrr..',
    '....rr........rr....',
    '...rr..........rr...',
    '....................',
    '....................',
  ],
  sweat: [
    '.........cc.........',
    '........cccc........',
    '.......ccwwcc.......',
    '......cccwwccc......',
    '.....ccccwccccc.....',
    '.....cccccccccc.....',
    '.....cccbbbcccc.....',
    '......ccbbbbcc......',
    '.......cccccc.......',
    '....................',
  ],
};

function buildEmoteSurface(type) {
  const surf = createSurface(20, 20);
  const ctx = surf.getContext('2d');

  rect(ctx, 2, 1, 16, 14, PALETTE.navy[4]);
  rect(ctx, 1, 2, 18, 12, PALETTE.navy[4]);
  rect(ctx, 2, 2, 16, 12, PALETTE.ivory[0]);
  hline(ctx, 3, 13, 14, PALETTE.ivory[2]);
  rect(ctx, 8, 14, 4, 2, PALETTE.navy[4]);
  rect(ctx, 9, 14, 2, 2, PALETTE.ivory[0]);
  rect(ctx, 9, 16, 2, 2, PALETTE.navy[4]);

  const grid = EMOTE_GRIDS[type] || EMOTE_GRIDS['!'];
  const colorMap = {
    r: PALETTE.crimson[1],
    y: PALETTE.gold[0],
    b: PALETTE.navy[1],
    c: PALETTE.ice[2],
    w: '#ffffff',
    s: PALETTE.stone[1],
    d: PALETTE.stone[3],
    p: PALETTE.abyss[1],
  };
  drawPixelGrid(ctx, 0, 3, grid, colorMap, 1);
  return surf;
}

/**
 * Returns a cached 20x20 emote bubble surface for '!', '?', '...', 'heart', 'anger', or 'sweat'.
 */
export function getEmoteSurface(type) {
  syncCacheEpoch();
  const key = EMOTE_TYPES.includes(type) ? type : '!';
  if (emoteCache.has(key)) {
    return emoteCache.get(key);
  }
  const surf = buildEmoteSurface(key);
  emoteCache.set(key, surf);
  return surf;
}

// ---------- Unified Sprite Sheet Builder & Cache ----------

function buildSingleFrame(spriteId, dir, frameIdx, battleMode) {
  const isBoss =
    spriteId === 'boss_corrupted_treant' ||
    spriteId === 'boss_valen' ||
    spriteId === 'boss_valen_p2';
  const w = isBoss ? 48 : 32;
  const h = isBoss ? 64 : 48;
  const surf = createSurface(w, h);
  const ctx = surf.getContext('2d');

  if (spriteId === 'goddess_statue' || spriteId === 'statue_goddess') {
    drawGoddessStatue(ctx);
  } else if (spriteId === 'statue_fairy') {
    drawFairyStatue(ctx);
  } else if (spriteId === 'slime_azure') {
    drawSlimeFrame(ctx, false, dir, frameIdx, battleMode);
  } else if (spriteId === 'slime_king') {
    drawSlimeFrame(ctx, true, dir, frameIdx, battleMode);
  } else if (spriteId === 'wolf_wild') {
    drawWolfFrame(ctx, dir, frameIdx, battleMode);
  } else if (spriteId === 'goblin_raider') {
    drawGoblinFrame(ctx, dir, frameIdx, battleMode);
  } else if (spriteId === 'skeleton_knight') {
    drawSkeletonKnightFrame(ctx, dir, frameIdx, battleMode);
  } else if (spriteId === 'treant_wild') {
    drawTreantFrame(ctx, dir, frameIdx, battleMode);
  } else if (spriteId === 'stone_gargoyle') {
    drawGargoyleFrame(ctx, dir, frameIdx, battleMode);
  } else if (spriteId === 'abyssal_crystal') {
    drawAbyssalCrystalFrame(ctx, frameIdx, battleMode);
  } else if (spriteId === 'boss_corrupted_treant') {
    drawBossCorruptedTreant(ctx, dir, frameIdx, battleMode);
  } else if (spriteId === 'boss_valen') {
    drawBossValen(ctx, false, dir, frameIdx, battleMode);
  } else if (spriteId === 'boss_valen_p2') {
    drawBossValen(ctx, true, dir, frameIdx, battleMode);
  } else {
    const cfg = HUMANOID_CONFIGS[spriteId] || HUMANOID_CONFIGS.npc_villager_m;
    drawHumanoidFrame(ctx, cfg, dir, frameIdx, battleMode);
  }

  return surf;
}

function isPropSprite(spriteId) {
  return (
    spriteId === 'chest_closed' ||
    spriteId === 'chest_open' ||
    spriteId === 'switch_off' ||
    spriteId === 'switch_on' ||
    spriteId === 'herb_node' ||
    spriteId === 'tablet_node' ||
    spriteId === 'lockbox_node'
  );
}

function isEnemySprite(spriteId) {
  return (
    spriteId === 'slime_azure' ||
    spriteId === 'slime_king' ||
    spriteId === 'wolf_wild' ||
    spriteId === 'bandit_scout' ||
    spriteId === 'goblin_raider' ||
    spriteId === 'treant_wild' ||
    spriteId === 'skeleton_knight' ||
    spriteId === 'cult_mage' ||
    spriteId === 'cult_captain' ||
    spriteId === 'stone_gargoyle' ||
    spriteId === 'abyssal_crystal' ||
    spriteId === 'boss_corrupted_treant' ||
    spriteId === 'boss_valen' ||
    spriteId === 'boss_valen_p2'
  );
}

function buildSpriteSheet(spriteId) {
  const resolvedId = KNOWN_SPRITE_SET.has(spriteId) ? spriteId : 'npc_villager_m';

  if (isPropSprite(resolvedId)) {
    const base = drawPropSurface(resolvedId);
    return {
      id: resolvedId,
      width: base.width,
      height: base.height,
      battleFacing: 'right',
      frames: {
        down: [base, base, base],
        left: [base, base, base],
        right: [base, base, base],
        up: [base, base, base],
      },
      battle: {
        idle: base,
        attack: base,
        cast: base,
        hit: base,
        down: base,
      },
    };
  }

  const isBoss =
    resolvedId === 'boss_corrupted_treant' ||
    resolvedId === 'boss_valen' ||
    resolvedId === 'boss_valen_p2';
  const width = isBoss ? 48 : 32;
  const height = isBoss ? 64 : 48;
  const battleFacing = isEnemySprite(resolvedId) ? 'left' : 'right';

  const frames = {};
  for (const dir of DIRS) {
    frames[dir] = [
      buildSingleFrame(resolvedId, dir, 0, null),
      buildSingleFrame(resolvedId, dir, 1, null),
      buildSingleFrame(resolvedId, dir, 2, null),
    ];
  }

  const battle = {
    idle: buildSingleFrame(resolvedId, battleFacing, 1, 'idle'),
    attack: buildSingleFrame(resolvedId, battleFacing, 0, 'attack'),
    cast: buildSingleFrame(resolvedId, battleFacing, 1, 'cast'),
    hit: buildSingleFrame(resolvedId, battleFacing, 1, 'hit'),
    down: buildSingleFrame(resolvedId, battleFacing, 1, 'down'),
  };

  return {
    id: resolvedId,
    width,
    height,
    battleFacing,
    frames,
    battle,
  };
}

const SPRITE_ALIASES = Object.freeze({
  valen: 'boss_valen',
  valen_p2: 'boss_valen_p2',
});

/**
 * Returns a cached sprite sheet for any hero, NPC, enemy, boss, or prop ID.
 */
export function getSpriteSheet(spriteId) {
  syncCacheEpoch();
  const aliased = SPRITE_ALIASES[spriteId] || spriteId;
  const cacheKey = KNOWN_SPRITE_SET.has(aliased) ? aliased : '__fallback__';
  if (spriteCache.has(cacheKey)) {
    return spriteCache.get(cacheKey);
  }
  const sheet = buildSpriteSheet(aliased);
  spriteCache.set(cacheKey, sheet);
  return sheet;
}
