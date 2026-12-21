/** 앞말의 받침에 맞는 조사를 고른다. */
function endingOf(word) {
  // 닫는 괄호·따옴표와 강화 수치(+3) 뒤의 기호는 건너뛴다
  const text = String(word).replace(/[\s)\]】」』"'”’!?.%]+$/u, '');
  const ch = text.charCodeAt(text.length - 1);
  if (ch >= 0xac00 && ch <= 0xd7a3) {
    const tail = (ch - 0xac00) % 28;
    return { closed: tail > 0, rieul: tail === 8 };
  }
  // 숫자는 한국어로 읽은 끝소리를 따른다 (영 일 이 삼 사 오 육 칠 팔 구)
  const digit = '0123456789'.indexOf(text[text.length - 1]);
  if (digit >= 0) return { closed: [true, true, false, true, false, false, true, true, true, false][digit], rieul: [1, 7, 8].includes(digit) };
  return { closed: /[lmnrLMNR]$/.test(text), rieul: /[lrLR]$/.test(text) };
}

export function josa(word, closed, open) {
  return endingOf(word).closed ? closed : open;
}

const PAIRS = { '이(가)': ['이', '가'], '을(를)': ['을', '를'], '은(는)': ['은', '는'], '와(과)': ['과', '와'] };

/** 글 속의 이(가) · 을(를) · 은(는) · 와(과) · (으)로 를 앞말에 맞춰 바꾼다. */
export function fixJosa(text) {
  return String(text).replace(/(.+?)(이\(가\)|을\(를\)|은\(는\)|와\(과\)|\(으\)로)/gu, (all, before, mark) => {
    if (mark === '(으)로') {
      const end = endingOf(before);
      return before + (end.closed && !end.rieul ? '으로' : '로');
    }
    return before + josa(before, ...PAIRS[mark]);
  });
}
