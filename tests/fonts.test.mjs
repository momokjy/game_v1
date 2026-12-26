// 게임에 넣은 글꼴(fonts/, dist/fonts.bundle.js, src/core/fonts.mjs)을 지키는 시험.
// 게임 글에 새 글자가 생겼는데 글꼴을 다시 만들지 않으면 그 글자만 기기 글꼴로 나오므로, 빠진 글자를 알려 준다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import { DISPLAY_FONT_STACK, GAME_FONT_FACES, SANS_FONT_STACK, hasGameFonts, loadGameFonts } from '../src/core/fonts.mjs';
import { DISPLAY_FONT_FAMILY, FONT_FAMILY } from '../src/ui/uiTheme.mjs';
import { FONT_FILES } from '../tools/pack_fonts.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

/** tools/build_fonts.py 의 collect_text 와 같은 방법으로 게임 글의 글자를 모은다. */
function gameChars() {
  const chars = new Set();
  for (let c = 0x20; c < 0x7f; c += 1) chars.add(String.fromCharCode(c));
  const files = [];
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (ent.name.endsWith('.mjs')) files.push(p);
    }
  };
  walk(path.join(ROOT, 'src'));
  files.push(path.join(ROOT, 'index.html'));
  for (const f of files) {
    for (const ch of fs.readFileSync(f, 'utf8')) {
      if (ch.codePointAt(0) >= 0x20 && !'\u2028\u2029\ufeff'.includes(ch)) chars.add(ch);
    }
  }
  return chars;
}

test('게임 글의 모든 글자가 글꼴에 들어 있다(빠졌으면 fonts/README.md 대로 다시 만든다)', () => {
  const charset = new Set(read('fonts/charset.txt').replace(/\n$/, ''));
  const missing = [...gameChars()].filter((ch) => !charset.has(ch));
  assert.deepEqual(
    missing.map((ch) => `${ch} U+${ch.codePointAt(0).toString(16).toUpperCase()}`),
    [],
    '글꼴에 없는 글자가 있습니다: python tools/build_fonts.py ... 후 node tools/pack_fonts.mjs',
  );
});

test('글꼴 파일 셋과 라이선스·출처가 있고, 묶음 파일이 지금의 글꼴과 같다', () => {
  for (const file of Object.values(FONT_FILES)) {
    const buf = fs.readFileSync(path.join(ROOT, 'fonts', file));
    assert.equal(buf.subarray(0, 4).toString('latin1'), 'wOF2', `${file} 은 woff2 여야 한다`);
    assert.ok(buf.length < 260 * 1024, `${file} 이 너무 크다: ${buf.length}`);
  }
  for (const file of ['OFL-Pretendard.txt', 'OFL-NotoSerifKR.txt']) {
    assert.match(read(`fonts/${file}`), /SIL OPEN FONT LICENSE Version 1\.1/);
  }
  assert.match(read('fonts/OFL-Pretendard.txt'), /Reserved Font Name 'Pretendard'/);
  const readme = read('fonts/README.md');
  for (const token of ['orioncactus/pretendard', 'google/fonts', 'Estellia Sans', 'Estellia Display', '--display-wght 700']) {
    assert.ok(readme.includes(token), `fonts/README.md 에 ${token} 가 없다`);
  }
  assert.ok(read('art_extra/CREDITS.md').includes('fonts/README.md'));

  const sandbox = {};
  vm.runInNewContext(read('dist/fonts.bundle.js'), { globalThis: sandbox, window: sandbox });
  const pack = sandbox.__GAME_FONTS__;
  assert.ok(pack, 'dist/fonts.bundle.js 가 __GAME_FONTS__ 를 채워야 한다');
  assert.deepEqual(Object.keys(pack).sort(), Object.keys(FONT_FILES).sort());
  for (const [key, file] of Object.entries(FONT_FILES)) {
    const want = fs.readFileSync(path.join(ROOT, 'fonts', file)).toString('base64');
    assert.equal(pack[key], want, `dist/fonts.bundle.js 가 낡았다(${key}): node tools/pack_fonts.mjs`);
  }
});

test('글꼴은 원래 이름(Pretendard, Noto)을 쓰지 않고, 묶음 안의 이름과 등록 굵기가 맞는다', () => {
  assert.deepEqual(GAME_FONT_FACES.map((f) => f.key).sort(), Object.keys(FONT_FILES).sort());
  for (const stack of [SANS_FONT_STACK, DISPLAY_FONT_STACK]) {
    assert.ok(!/Pretendard|Noto Serif/.test(stack), stack);
  }
  assert.ok(SANS_FONT_STACK.startsWith('"Estellia Sans"'));
  assert.ok(DISPLAY_FONT_STACK.startsWith('"Estellia Display", "Estellia Sans"'), '없는 기호는 본문 글꼴로 이어 그린다');
  assert.equal(FONT_FAMILY, SANS_FONT_STACK);
  assert.equal(DISPLAY_FONT_FAMILY, DISPLAY_FONT_STACK);
  const sans = GAME_FONT_FACES.filter((f) => f.family === 'Estellia Sans').map((f) => f.weight.split(' ').map(Number));
  sans.sort((a, b) => a[0] - b[0]);
  assert.equal(sans[0][0], 100);
  assert.equal(sans[1][0], sans[0][1] + 1, '보통과 굵게의 굵기 범위가 이어져야 가짜 굵게가 생기지 않는다');
  assert.equal(sans[1][1], 1000);
});

test('페이지가 게임보다 먼저 글꼴 묶음을 읽고, 앱 저장(오프라인)과 안드로이드 앱에도 들어간다', () => {
  const html = read('index.html');
  const fontsAt = html.indexOf('<script src="./dist/fonts.bundle.js"></script>');
  const gameAt = html.indexOf('<script src="./dist/game.bundle.js"></script>');
  assert.ok(fontsAt > 0 && gameAt > fontsAt);
  assert.match(html, /font-family:\s*"Estellia Sans"/);
  assert.ok(read('sw.js').includes("'./dist/fonts.bundle.js'"));
  const gradle = read('android/app/build.gradle.kts');
  for (const f of ['"dist/fonts.bundle.js"', '"fonts/OFL-Pretendard.txt"', '"fonts/OFL-NotoSerifKR.txt"']) {
    assert.ok(gradle.includes(f), f);
  }
  const main = read('src/main.mjs');
  assert.ok(main.includes('loadGameFonts({ timeoutMs: 1500 }).then(() => startGame(canvas)'), '게임을 만들기 전에 글꼴을 기다린다');
  assert.ok(main.includes('if (hasGameFonts())'), '읽을 글꼴이 없으면 바로 시작한다');
});

test('브라우저가 아니거나 묶음이 없으면 글꼴을 건너뛰고 기본 글꼴로 시작한다', async () => {
  assert.equal(hasGameFonts(), false);
  assert.deepEqual(await loadGameFonts({ timeoutMs: 10 }), []);
  const had = globalThis.__GAME_FONTS__;
  globalThis.__GAME_FONTS__ = { sansRegular: 'AAAA' };
  try {
    assert.deepEqual(await loadGameFonts({ timeoutMs: 10 }), []);
  } finally {
    globalThis.__GAME_FONTS__ = had;
  }
});

test('글꼴을 고르는 곳: 제목·보스 이름·오의 이름·피해 숫자는 Display, 나머지는 Sans', () => {
  const uses = (file) => read(file).includes('DISPLAY_FONT_FAMILY');
  for (const file of ['src/ui/menuUI.mjs', 'src/ui/battleUI.mjs', 'src/ui/damageText.mjs', 'src/main.mjs']) {
    assert.ok(uses(file), `${file} 이 Display 글꼴을 써야 한다`);
  }
  const hardcoded = [];
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (ent.name.endsWith('.mjs') && !p.endsWith(path.join('core', 'fonts.mjs'))) {
        if (/font\s*=\s*[`'"][^`'"]*Malgun Gothic/.test(fs.readFileSync(p, 'utf8'))) hardcoded.push(path.relative(ROOT, p));
      }
    }
  };
  walk(path.join(ROOT, 'src'));
  assert.deepEqual(hardcoded, [], '글꼴 이름을 직접 적지 말고 FONT_FAMILY 를 쓴다');
});
