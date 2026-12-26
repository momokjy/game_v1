# 게임에 넣은 글꼴

기기마다 기본 고딕이 달라 글이 다르게 보이던 것을 막으려고 글꼴 두 가지를 게임에 넣었습니다.
두 글꼴 모두 **SIL 오픈 폰트 라이선스 1.1**(OFL)이라 유료 게임에 넣어 팔아도 됩니다. 글꼴 파일만 따로 팔 수는 없습니다.

| 파일 | 게임 안 이름 | 원본 글꼴 | 쓰는 곳 | 크기 |
| :--- | :--- | :--- | :--- | ---: |
| `EstelliaSans-Regular.woff2` | Estellia Sans (보통) | Pretendard v1.3.9 Regular | 메뉴, 대사, 설명 | 77,576 B |
| `EstelliaSans-Bold.woff2` | Estellia Sans (굵게) | Pretendard v1.3.9 Bold | 굵은 메뉴 글, 단추 | 79,288 B |
| `EstelliaDisplay.woff2` | Estellia Display | Noto Serif KR(가변 글꼴)을 굵기 700으로 고정 | 제목, 보스 이름, 오의 이름, 피해 숫자, 승리·패배 글 | 165,080 B |

## 원본

- **Pretendard** v1.3.9: https://github.com/orioncactus/pretendard
  `packages/pretendard/dist/public/static/Pretendard-Regular.otf`, `Pretendard-Bold.otf`
  (저장소 커밋 `7aeb0698819be2b4097dae8ec8fe6a795e5cf3ae`)
  - Regular sha256 `3ffbacde6ab8411f1d2db54bb9b1f0b3ee2a738932033722cf0388c06aed1c93`
  - Bold sha256 `2e91915fab54df71cc9598ebf608b2bdb54c6fe3c066ac61dff0bc44fca71cc7`
  - 라이선스: [OFL-Pretendard.txt](OFL-Pretendard.txt)
- **Noto Serif KR**: https://github.com/google/fonts
  `ofl/notoserifkr/NotoSerifKR[wght].ttf` (경로의 마지막 커밋 `8b0a1d0f5983c89bc2b93f1b5fb55f9e252744b5`, 2026-03-12)
  - sha256 `11f8d5de6f1b79195efba3828aaa2ec95c1178f5ae976fb23c8d53250a9938f3`
  - 라이선스: [OFL-NotoSerifKR.txt](OFL-NotoSerifKR.txt)

원본 파일은 크기가 커서(합쳐 약 27MB) 저장소에 넣지 않았습니다. 위 주소에서 다시 받을 수 있습니다.

## 이름을 바꾼 까닭

OFL은 원본 저작자가 "예약된 이름"을 정할 수 있게 하고, 글꼴을 고친 판에는 그 이름을 쓰지 못하게 합니다.
Pretendard는 `Pretendard`와 `Source`를 예약된 이름으로 둡니다. 게임에 넣은 판은 쓰는 글자만 남기고 굵기를 고정한
**고친 판**이므로 원래 이름 대신 `Estellia Sans`, `Estellia Display`라는 이름을 붙였습니다.
글꼴 파일 안의 저작권 표시(이름표 0번)와 라이선스 안내(13·14번)는 원본 그대로 남아 있습니다.

## 들어 있는 글자

`src/`의 모든 `.mjs`와 `index.html`에 나오는 글자, 그리고 인쇄 가능한 영문·숫자·기호(0x20~0x7E)만 남겼습니다.
남긴 글자는 [charset.txt](charset.txt)에 있습니다(1,172자). 두 글꼴 모두에 없는 기호 `☰ ✕ ✦ ➤` 네 개는
기기의 기본 글꼴로 나옵니다.

게임 글을 고쳐 새 글자가 생기면 `tests/fonts.test.mjs`가 빠진 글자를 알려 줍니다. 그때 아래처럼 다시 만듭니다.

## 다시 만드는 법

글꼴을 만드는 데에만 `fontTools`와 `brotli`가 필요합니다(`pip install fonttools brotli`). 게임을 돌리는 데는 필요 없습니다.

```sh
python tools/build_fonts.py \
  --sans-regular Pretendard-Regular.otf --sans-bold Pretendard-Bold.otf \
  --display "NotoSerifKR[wght].ttf" --display-wght 700 --out fonts
node tools/pack_fonts.mjs      # fonts/*.woff2 -> dist/fonts.bundle.js
npm run build                  # 게임 묶음 파일도 다시 만들 때
```

`dist/fonts.bundle.js`는 글꼴을 base64로 담아 `file://`로 열어도, 인터넷이 없어도 쓰이게 합니다.
게임은 시작할 때 `src/core/fonts.mjs`의 `loadGameFonts`로 글꼴을 등록하고, 1.5초 안에 다 읽지 못하면 기본 글꼴로 먼저 시작합니다.
