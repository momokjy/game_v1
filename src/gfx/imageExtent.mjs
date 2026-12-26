// 그림에서 실제로 칠해진 자리를 잰다. 오의 컷인의 이름판을 인물 그림(손·무기 끝)과 겹치지 않게 놓을 때 쓴다.
// 그림마다 한 번만 재서 기억해 둔다. 캔버스가 없거나(시험 환경) 읽을 수 없는 그림이면 null.

const BANDS = 64;
const SAMPLE_W = 256;
const ALPHA_MIN = 48;
const profiles = new WeakMap();

/** 그림을 위아래 64줄로 나눠, 줄마다 칠해진 가장 오른쪽 자리를 그림 폭에 대한 비율(0~1)로 돌려준다. */
export function getOpaqueRightProfile(img) {
  if (!img || typeof img !== 'object') return null;
  if (profiles.has(img)) return profiles.get(img);
  let profile = null;
  try {
    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      const h = BANDS * 4;
      const canvas = document.createElement('canvas');
      canvas.width = SAMPLE_W;
      canvas.height = h;
      const cx = canvas.getContext('2d', { willReadFrequently: true });
      cx.drawImage(img, 0, 0, SAMPLE_W, h);
      const data = cx.getImageData(0, 0, SAMPLE_W, h).data;
      profile = new Float32Array(BANDS);
      for (let b = 0; b < BANDS; b += 1) {
        let right = -1;
        for (let y = b * 4; y < b * 4 + 4; y += 1) {
          for (let x = SAMPLE_W - 1; x > right; x -= 1) {
            if (data[(y * SAMPLE_W + x) * 4 + 3] > ALPHA_MIN) {
              right = x;
              break;
            }
          }
        }
        profile[b] = (right + 1) / SAMPLE_W;
      }
    }
  } catch {
    profile = null;
  }
  profiles.set(img, profile);
  return profile;
}

/** 그림 높이의 top~bottom 비율 사이에서 칠해진 가장 오른쪽 자리(0~1). 잴 수 없으면 1(그림 폭 전체). */
export function opaqueRightBetween(img, top, bottom) {
  const profile = getOpaqueRightProfile(img);
  if (!profile) return 1;
  const lo = Math.max(0, Math.min(BANDS - 1, Math.floor(Math.min(top, bottom) * BANDS)));
  const hi = Math.max(0, Math.min(BANDS - 1, Math.ceil(Math.max(top, bottom) * BANDS) - 1));
  let right = 0;
  for (let b = lo; b <= hi; b += 1) right = Math.max(right, profile[b]);
  return right;
}
