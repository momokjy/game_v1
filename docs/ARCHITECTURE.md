# 기술 아키텍처 & 멀티모델 오케스트레이션 명세서

## 1. 듀얼 해상도 & 무설치 번들 파이프라인
- **이중 환경 호환성 (`file://` & `http://`)**:
  - `src/**/*.mjs`는 표준 ES Module로 작성되어 Node 26 `node --test`에서 직접 임포트·검증됩니다.
  - `tools/bundle.mjs`가 `src/main.mjs`부터 정적 의존성 그래프를 순회해 각 모듈을 스코프 격리 클로저(`__define`)로 감싼 단일 IIFE 스크립트 `dist/game.bundle.js`를 생성합니다.
  - `tools/generate_pixel_assets.py`가 원화(`assets/`)와 코드로 그린 아이콘을 구워 `dist/assets.bundle.js` (`globalThis.__GAME_ASSETS__`)를 만듭니다. (`tools/generate_fallback_art.py`는 초상화만 담는 예전 도구입니다. 실행하면 번들이 초상화만 남으니 쓰지 않습니다.)
  - `tools/pack_extra_art.mjs`가 `art_extra/`의 새 그림을 `dist/art.bundle.js` (`globalThis.__GAME_ART__`)로 묶습니다. 화면은 새 그림을 먼저 찾고, 없으면 원래 그림을 씁니다.
  - `index.html`은 `dist/` 아래의 스크립트 세 개(`assets` · `art` · `game`)만 로드하므로 CORS 제약 없이 로컬 `file://` 직접 실행과 `node server.mjs` HTTP 실행 모두 100% 동일하게 동작합니다.
- **이중 레이어 렌더링**:
  - 픽셀 아트 월드 및 `10×6` 전술 배틀 그리드는 `640×360` 오프스크린 버퍼에 `imageSmoothingEnabled = false`로 렌더링 (타일 `32×32`, 캐릭터 `32×48`, 미드보스/보스 `48×64`, Y-정렬 + 머리 위 수관/지붕 오버헤드 패스).
  - 이를 `1280×720` 메인 캔버스에 정확히 `2×` 니어리스트 네이버 업스케일 블릿한 뒤, 고전 로열 네이비·이중 금테 창과 한글 텍스트 UI를 선명하게 중첩 렌더링합니다.

---

## 2. 모듈 의존성 DAG & 작성 규칙
1. **Strict ESM Rules**: 모든 `src/**/*.mjs`는 **named export**와 **정적 상대 경로 named import**만 사용합니다 (`export default`, `export *`, 동적 `import()`, 순환 참조 금지).
2. **계층 구조**:
   - `src/core/*` — 화면과 무관한 규칙
     - 기반: `constants.mjs`, `contracts.mjs`, `rng.mjs`, `input.mjs`, `save.mjs`, `korean.mjs`(조사 처리)
     - 성장: `progression.mjs`(레벨·축복·예전 저장 보정), `partyOps.mjs`(편성·인연)
     - 물건: `loot.mjs`(전리품), `forge.mjs`(제작·강화·분해), `fieldItems.mjs`, `codex.mjs`(도감), `effects.mjs`(사건의 결과 적용)
   - `src/data/*` — 내용. 새 내용은 대부분 여기만 고치면 됩니다
     - 사람: `heroes.mjs`(처음 네 명), `companions.mjs`(추가 다섯 명), `roster.mjs`(둘을 합친 출처), `skills.mjs`, `ultimates.mjs`, `bonds.mjs`, `campTalks.mjs`
     - 적: `enemies.mjs`, `wildlands.mjs`(곁길과 탑), `bossScripts.mjs`(보스 국면), `enemyTuning.mjs`(장비 수준에 맞춘 적의 세기), `difficulty.mjs`
     - 물건: `items.mjs`, `equipment.mjs`(장비·접두사·세트), `recipes.mjs`, `shops.mjs`
     - 세계: `maps.mjs`(합친 출처), `mapsTown.mjs`, `mapsWild.mjs`, `mapKit.mjs`(지도 그리는 도구), `events.mjs`, `quests.mjs`, `dialogues.mjs`, `epilogues.mjs`
   - `src/combat/*`: `battleEngine.mjs`, `ai.mjs`, `grid.mjs`, `terrain.mjs`(지형 규칙. 엔진·AI·예측이 공유), `bossPatterns.mjs`(위험 칸 모양), `gearCombat.mjs`(장비 효과), `companionCombat.mjs`(추가 동료의 기술)
   - `src/world/*`: `worldEngine.mjs`, `objective.mjs`(목표 문구·나침반·미니맵 표식의 공통 출처)
   - `src/gfx/*`: `renderer.mjs`, `fieldFx.mjs`, `battlefieldFx.mjs`, `wildFx.mjs`(곁길의 풍경과 전투 배경), `ultimateFx.mjs`(성흔 오의 연출), `spriteVariants.mjs`(원화를 실행 중에 다시 칠한 몬스터·주민, 새 몬스터 그림 맞추기), `particles.mjs`, `tileGenerator.mjs`, `spriteGenerator.mjs`, `surface.mjs`, `palette.mjs`
   - `src/audio/*`: `soundEngine.mjs`(WebAudio 합성 엔진과 효과음), `areaTracks.mjs`(지역 음악). 배경 음악 17곡, 효과음 36종
   - `src/ui/*`: `menuUI.mjs`(틀) + `panels/*`(장비·동료·기술·가방·의뢰·도감·대장간·설정), `battleUI.mjs`, `dialogueUI.mjs`, `gearView.mjs`(장비 표시 공통), `mobileOverlay.mjs`, `uiTheme.mjs`
   - `src/main.mjs`: 통합 게임 루프 및 `globalThis.__GAME__` 디버그/테스트 훅

---

## 3. 내용을 더하는 법

| 하고 싶은 것 | 고칠 곳 |
| :--- | :--- |
| 새 장비 | `equipment.mjs`에 항목 추가 → `tools/generate_equipment_icons.py`에 그림 추가 → `npm run art` |
| 새 몬스터 | `wildlands.mjs`에 능력치와 무리 추가 → `spriteVariants.mjs`에 색 지정(또는 `art_extra/monsters/`에 새 그림) |
| 보스 국면 | `bossScripts.mjs`에 `at`(체력 비율)과 `rotation`(행동 순서) 작성. 위험 칸 모양은 `bossPatterns.mjs` |
| 새 지도 | `mapsWild.mjs`나 `mapsTown.mjs`에 글자 지도 작성. 범례는 `mapKit.mjs`의 `LEGEND` |
| 새 사건 | `events.mjs`에 상태를 받아 대화를 돌려주는 함수 추가. 결과는 `effects.mjs`가 적용 |

저장 형식에는 **선택 항목만** 더합니다. 예전 저장에 없는 값은 `progression.mjs`가 불러올 때 채웁니다.
코드를 고치면 `npm run build`와 `npm test`를 실행하고, 배포할 때는 `sw.js`의 `CACHE_NAME`을 올려야 설치한 사람에게 새 판이 전달됩니다.

---

## 4. v7까지의 멀티모델 오케스트레이션 티어링 (Orchestrator Allocation)
구현 난이도와 품질 중요도에 따라 아래와 같이 모델과 전문 에이전트를 배분하고, 병렬 작업 시 파일 소유 디렉터리를 완전히 분리했습니다:

| 단계 / 워크스트림 | 에이전트 & 모델 티어 | 할당 사유 | 소유 경로 |
| :--- | :--- | :--- | :--- |
| **아키텍처·계약·통합** | Orchestrator (Main) | 모듈 간 시그니처 동결 및 최종 통합 책임 | `docs/*`, `src/core/*`, `src/main.mjs` |
| **포트레이트·타이틀 아트** | `image-generator` + Python(NumPy) | 90년대 JRPG 감성 애니메이션 포트레이트 및 Base64 패킹 | `assets/portraits/*`, `tools/generate_fallback_art.py`, `dist/assets.bundle.js` |
| **32비트 픽셀 렌더러** | `self` (`Model: "pro"`) | 다층 타일, `32×48` 입체 도트, Y-소팅, 광원/파티클 고난도 그래픽 | `src/gfx/*` |
| **전술 전투 & 2페이즈 AI** | `self` (`Model: "pro"`) | BFS 이동/사거리, CTB 타임라인, AoE, 발렌 2페이즈 결정체·예고 AI | `src/combat/*` |
| **시나리오·맵·월드 엔진** | `self` (`Model: "flash"`) | 5개 맵, 4개 길드 퀘스트, 방대한 한국어 대사, 캐터필러/심볼 인카운터 | `src/data/*`, `src/world/*` |
| **JRPG UI & 신스 오디오** | `self` (`Model: "flash"`) | 한글 줄바꿈, 마우스+키보드 겸용 창 시스템, 8트랙 FM/칩튠 신스 | `src/ui/*`, `src/audio/*` |
| **번들러·셸·로컬 서버** | `self` (`Model: "flash_lite"`) | 경량 유틸리티(IIFE 번들러, HTML 래퍼, HTTP 서버 및 스모크 체크) | `tools/bundle.mjs`, `tools/verify_http.mjs`, `index.html`, `server.mjs`, `play.bat`, `README.md` |
| **자동화 테스트·밸런스** | `self` (`Model: "flash"`) + Orchestrator | MockCanvas, 맵 BFS 도달성, AI 밸런스 시뮬레이션, E2E 클리어 봇 | `tests/*` |
| **실브라우저 비주얼 QA** | `browser` (Chrome DevTools) | 실제 `file:///.../index.html` 렌더링, 레이아웃, 콘솔 무결성 확인 | Live Chrome Verification |
