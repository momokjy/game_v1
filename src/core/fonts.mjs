// 게임에 넣은 글꼴. dist/fonts.bundle.js 가 fonts/ 의 woff2 를 base64 로 globalThis.__GAME_FONTS__ 에 담아 두면,
// 시작할 때 FontFace 로 등록한다(file:// 로 열어도, 인터넷이 없어도 쓰인다). 없거나 읽지 못하면 기기의 기본 글꼴로 그린다.

/** 본문: 메뉴·대사·수치. */
export const SANS_FONT_STACK = '"Estellia Sans", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
/** 힘을 주는 글자: 제목·보스 이름·오의 이름·피해 숫자. 없는 글자(기호 등)는 본문 글꼴로 이어 그린다. */
export const DISPLAY_FONT_STACK = '"Estellia Display", "Estellia Sans", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", serif';

/** 묶음 안의 이름과 등록할 굵기 범위. 범위 안의 굵기를 부르면 흉내 낸 굵기(가짜 굵게) 없이 그 글꼴을 쓴다. */
export const GAME_FONT_FACES = Object.freeze([
  Object.freeze({ key: 'sansRegular', family: 'Estellia Sans', weight: '100 550' }),
  Object.freeze({ key: 'sansBold', family: 'Estellia Sans', weight: '551 1000' }),
  Object.freeze({ key: 'display', family: 'Estellia Display', weight: '100 1000' }),
]);

function decodeBase64(b64) {
  if (typeof atob !== 'function') return null;
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

/** 읽어 들일 글꼴 묶음이 있고, 이 브라우저가 글꼴을 등록할 수 있는가. */
export function hasGameFonts() {
  const pack = globalThis.__GAME_FONTS__;
  const fonts = typeof document !== 'undefined' ? document.fonts : null;
  return Boolean(pack && typeof pack === 'object' && typeof FontFace !== 'undefined' && fonts && typeof fonts.add === 'function');
}

/**
 * 글꼴을 등록하고, 다 읽을 때까지(또는 timeoutMs 까지) 기다린다.
 * @returns {Promise<string[]>} 등록한 글꼴의 key. 글꼴 묶음이 없거나 브라우저가 아니면 빈 배열.
 */
export async function loadGameFonts({ timeoutMs = 1500 } = {}) {
  if (!hasGameFonts()) return [];
  const pack = globalThis.__GAME_FONTS__;
  const fonts = document.fonts;
  const jobs = [];
  for (const face of GAME_FONT_FACES) {
    const data = typeof pack[face.key] === 'string' ? decodeBase64(pack[face.key]) : null;
    if (!data) continue;
    try {
      const ff = new FontFace(face.family, data, { weight: face.weight, style: 'normal' });
      fonts.add(ff);
      jobs.push(ff.load().then(() => face.key, () => null));
    } catch {
      // 읽지 못한 글꼴은 건너뛰고 기본 글꼴로 그린다
    }
  }
  if (jobs.length === 0) return [];
  let timer = null;
  const late = new Promise((resolve) => {
    timer = setTimeout(() => resolve(null), timeoutMs);
  });
  const done = await Promise.race([Promise.all(jobs), late]);
  clearTimeout(timer);
  return Array.isArray(done) ? done.filter(Boolean) : [];
}
