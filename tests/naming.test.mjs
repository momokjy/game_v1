// 다른 게임을 떠올리게 하는 이름을 화면에서 치운 것을 지키는 시험
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ENEMIES } from '../src/data/enemies.mjs';
import { SKILLS } from '../src/data/skills.mjs';
import { ITEMS } from '../src/data/items.mjs';
import { TURN_BONUS_INFO } from '../src/combat/battleEngine.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');

function listModules(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return listModules(p);
    return e.name.endsWith('.mjs') ? [p] : [];
  });
}

// CP라는 낱말 하나. DRIVE_CP_COST 같은 내부 이름은 앞뒤에 영문자나 _가 붙어 걸리지 않는다
const CP_WORD = /(^|[^A-Za-z_])CP([^A-Za-z_]|$)/;
const COMMENT_LINE = /^\s*(\/\/|\*|\/\*)/;

test('the slime leader no longer uses the King Slime name, and its id stays for saves', () => {
  assert.ok(ENEMIES.slime_king, 'the internal id slime_king must stay: saves and the codex key on it');
  assert.equal(ENEMIES.slime_king.name, '슬라임 우두머리');
  for (const enemy of Object.values(ENEMIES)) {
    assert.ok(!/킹\s*슬라임/.test(enemy.name || ''), `${enemy.id} is named ${enemy.name}`);
    assert.ok(!/킹\s*슬라임/.test(enemy.lore || ''), `${enemy.id} lore mentions King Slime`);
  }
});

test('the fighting-spirit gauge is called 투지 everywhere a player can read it', () => {
  assert.equal(TURN_BONUS_INFO.cp.name, '투지');
  assert.ok(!CP_WORD.test(TURN_BONUS_INFO.cp.desc), TURN_BONUS_INFO.cp.desc);
  for (const skill of Object.values(SKILLS)) assert.ok(!CP_WORD.test(skill.desc || ''), `${skill.id}: ${skill.desc}`);
  for (const item of Object.values(ITEMS)) assert.ok(!CP_WORD.test(item.desc || ''), `${item.id}: ${item.desc}`);

  const hits = [];
  for (const file of listModules(SRC)) {
    fs.readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
      if (!COMMENT_LINE.test(line) && CP_WORD.test(line)) hits.push(`${path.relative(ROOT, file)}:${i + 1}: ${line.trim()}`);
    });
  }
  assert.deepEqual(hits, [], `CP still shown to players:\n${hits.join('\n')}`);
});
