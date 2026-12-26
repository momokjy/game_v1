/**
 * fonts/ 의 woff2 글꼴을 dist/fonts.bundle.js 로 묶는다(file:// 로 열어도 쓰이게 base64 로 담는다).
 *   node tools/pack_fonts.mjs
 * 글꼴 자체는 tools/build_fonts.py 로 만든다. 게임은 src/core/fonts.mjs 의 loadGameFonts 로 등록한다.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const FONT_FILES = Object.freeze({
  sansRegular: 'EstelliaSans-Regular.woff2',
  sansBold: 'EstelliaSans-Bold.woff2',
  display: 'EstelliaDisplay.woff2',
});

export function writeFontBundle(root = ROOT) {
  const pack = {};
  for (const [key, file] of Object.entries(FONT_FILES)) {
    const p = path.join(root, 'fonts', file);
    if (!fs.existsSync(p)) throw new Error(`글꼴이 없습니다: fonts/${file}`);
    pack[key] = fs.readFileSync(p).toString('base64');
  }
  const out = path.join(root, 'dist', 'fonts.bundle.js');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, `// fonts/ 에서 묶은 글꼴 (node tools/pack_fonts.mjs). 출처와 라이선스는 fonts/README.md\n(function(root){root.__GAME_FONTS__=${JSON.stringify(pack)};})(typeof globalThis!=="undefined"?globalThis:window);\n`);
  return { out, pack };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { out } = writeFontBundle();
  console.log(`[fonts] ${Object.keys(FONT_FILES).length}개를 묶었습니다 -> ${path.relative(ROOT, out)} (${(fs.statSync(out).size / 1024).toFixed(0)} KB)`);
}
