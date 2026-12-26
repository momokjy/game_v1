/**
 * art_extra/ 폴더의 새 그림을 dist/art.bundle.js 로 묶는다.
 *
 *   node tools/pack_extra_art.mjs
 *
 * 원본(assets/)은 읽지도 고치지도 않는다. 같은 이름의 새 그림이 있으면 게임이 그쪽을 먼저 쓰고,
 * 파일을 지우고 다시 묶으면 원래 그림으로 돌아온다.
 *
 *   art_extra/portraits/<인물>.png   정사각형 얼굴 (448×448 권장)
 *   art_extra/cutins/<인물>.png      오의 컷인용 상반신, 배경 투명 (1000×720 권장)
 *   art_extra/battles/<장소>.png     전투 배경 (1280×720)
 *   art_extra/title/title.png        타이틀 배경 (1280×720)
 *   art_extra/monsters/<적>.png      왼쪽을 보고 선 전신, 배경 투명 (512×512)
 *                     <적>_attack.png  공격·영창(_cast)·피격(_hit) 자세. 없으면 선 그림을 쓴다
 *   art_extra/terrain/<조각>.png     전투 지형·장애물 조각, 배경 투명 (긴 쪽 240px). 이름은 src/gfx/terrainArt.mjs
 *   art_extra/battlers/<영웅>.png    전투 영웅의 오른쪽을 보고 선 전신, 배경 투명 (512×512). 이름은 영웅 번호(kaien, marco…)
 *                     <영웅>_attack.png  공격·영창(_cast)·피격(_hit) 자세. 없으면 선 그림을 움직여 보여 준다
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { COMPANION_DEFS } from '../src/data/companions.mjs';
import { ENEMIES } from '../src/data/enemies.mjs';
import { HERO_DEFS } from '../src/data/heroes.mjs';
import { SPRITE_VARIANTS } from '../src/gfx/spriteVariants.mjs';
import { BATTLE_SCENES } from '../src/gfx/wildFx.mjs';
import { TERRAIN_ART_IDS } from '../src/gfx/terrainArt.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
const MAX_BYTES = 3 * 1024 * 1024;

const people = new Set([
  ...Object.values(HERO_DEFS).flatMap((h) => [h.id, h.portraitId || h.id]),
  ...Object.values(COMPANION_DEFS).flatMap((h) => [h.id, h.portraitId]),
  ...Object.values(ENEMIES).flatMap((e) => [e.id, e.spriteId || e.id]),
  ...Object.keys(SPRITE_VARIANTS),
  'valen', 'npc_guild', 'npc_smith', 'npc_merchant', 'npc_priest', 'npc_elder', 'npc_girl', 'npc_guard', 'npc_bard', 'statue_goddess',
]);

// 원화를 다시 칠해 쓰는 적만 새 그림으로 바꿀 수 있다. 원화가 따로 있는 적은 그대로 둔다
const recolored = Object.values(ENEMIES).map((e) => e.spriteId || e.id).filter((id) => SPRITE_VARIANTS[id]);

/** 전투 영웅 그림의 이름. 겉모습 번호(npc_guard 등)는 마을 사람·적과 같이 쓰므로 영웅 번호로 찾는다 */
export const BATTLER_IDS = Object.freeze([...Object.keys(HERO_DEFS), ...Object.keys(COMPANION_DEFS)].filter((id) => id !== 'valen'));
export const BATTLER_POSES = Object.freeze(['attack', 'cast', 'hit']);

export const ART_SLOTS = Object.freeze({
  portraits: { ids: people, min: [224, 224], square: true },
  cutins: { ids: people, min: [600, 480], clear: true },
  battles: { ids: new Set(['road', 'woods', 'ruins', 'sanctum', ...Object.keys(BATTLE_SCENES)]), min: [1280, 720], ratio: 16 / 9 },
  monsters: { ids: new Set(recolored.flatMap((id) => [id, `${id}_attack`, `${id}_cast`, `${id}_hit`])), min: [256, 256], clear: true },
  title: { ids: new Set(['title']), min: [960, 540], ratio: 16 / 9 },
  terrain: { ids: new Set(TERRAIN_ART_IDS), min: [96, 48], clear: true },
  battlers: { ids: new Set(BATTLER_IDS.flatMap((id) => [id, ...BATTLER_POSES.map((pose) => `${id}_${pose}`)])), min: [256, 256], clear: true },
});

/** PNG 머리글에서 크기와 투명 여부를 읽는다. 다른 형식은 크기를 확인하지 않는다. */
function readPng(buf) {
  if (buf.length < 33 || buf.readUInt32BE(0) !== 0x89504e47) return null;
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), alpha: [4, 6].includes(buf[25]) || buf.includes('tRNS') };
}

export function collectArt(root = ROOT) {
  const art = {};
  const notes = [];
  for (const [slot, rule] of Object.entries(ART_SLOTS)) {
    const dir = path.join(root, 'art_extra', slot);
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir).sort()) {
      const ext = path.extname(file).toLowerCase();
      if (!MIME[ext]) continue;
      const id = path.basename(file, path.extname(file));
      const where = `${slot}/${file}`;
      if (!rule.ids.has(id)) {
        notes.push(`건너뜀 ${where}: 게임에 없는 이름입니다`);
        continue;
      }
      const buf = fs.readFileSync(path.join(dir, file));
      if (buf.length > MAX_BYTES) {
        notes.push(`건너뜀 ${where}: ${(buf.length / 1048576).toFixed(1)}MB (3MB 이하로 줄여 주세요)`);
        continue;
      }
      const png = ext === '.png' ? readPng(buf) : null;
      if (ext === '.png' && !png) {
        notes.push(`건너뜀 ${where}: PNG 파일이 아닙니다`);
        continue;
      }
      if (png) {
        if (png.w < rule.min[0] || png.h < rule.min[1]) notes.push(`확인 ${where}: ${png.w}×${png.h} — ${rule.min.join('×')}보다 작아 흐려 보일 수 있습니다`);
        if (rule.square && png.w !== png.h) notes.push(`확인 ${where}: 정사각형이 아니어서 찌그러져 보입니다 (${png.w}×${png.h})`);
        if (rule.ratio && Math.abs(png.w / png.h - rule.ratio) > 0.02) notes.push(`확인 ${where}: 16:9가 아니어서 늘어나 보입니다 (${png.w}×${png.h})`);
      }
      if (rule.clear && !png?.alpha) notes.push(`확인 ${where}: 투명 배경이 아니면 네모난 바탕이 보입니다`);
      (art[slot] ||= {})[id] = `data:${MIME[ext]};base64,${buf.toString('base64')}`;
    }
  }
  return { art, notes };
}

export function writeArtBundle(root = ROOT) {
  const { art, notes } = collectArt(root);
  const out = path.join(root, 'dist', 'art.bundle.js');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, `// art_extra/ 에서 묶은 그림 (node tools/pack_extra_art.mjs)\n(function(root){root.__GAME_ART__=${JSON.stringify(art)};})(typeof globalThis!=="undefined"?globalThis:window);\n`);
  return { art, notes, out };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { art, notes, out } = writeArtBundle();
  for (const n of notes) console.log(`[extra-art] ${n}`);
  const total = Object.values(art).reduce((s, g) => s + Object.keys(g).length, 0);
  console.log(`[extra-art] ${total}장을 묶었습니다 -> ${path.relative(ROOT, out)} (${(fs.statSync(out).size / 1024).toFixed(0)} KB)`);
}
