# 기술 아키텍처 & 멀티모델 오케스트레이션 명세서

## 1. 듀얼 해상도 & 무설치 번들 파이프라인
- **이중 환경 호환성 (`file://` & `http://`)**:
  - `src/**/*.mjs`는 표준 ES Module로 작성되어 Node 26 `node --test`에서 직접 임포트·검증됩니다.
  - `tools/bundle.mjs`가 `src/main.mjs`부터 정적 의존성 그래프를 순회해 각 모듈을 스코프 격리 클로저(`__define`)로 감싼 단일 IIFE 스크립트 `dist/game.bundle.js`를 생성합니다.
  - `tools/generate_fallback_art.py`가 `assets/portraits/*.png`를 Base64 데이터 URI로 인라인화한 `dist/assets.bundle.js` (`window.__GAME_ASSETS__`)를 생성합니다.
  - `index.html`은 `<script src="./dist/assets.bundle.js">`와 `<script src="./dist/game.bundle.js">`만 로드하므로 CORS 제약 없이 로컬 `file://` 직접 실행과 `node server.mjs` HTTP 실행 모두 100% 동일하게 동작합니다.
- **이중 레이어 렌더링**:
  - 픽셀 아트 월드 및 `10×6` 전술 배틀 그리드는 `640×360` 오프스크린 버퍼에 `imageSmoothingEnabled = false`로 렌더링 (타일 `32×32`, 캐릭터 `32×48`, 미드보스/보스 `48×64`, Y-정렬 + 머리 위 수관/지붕 오버헤드 패스).
  - 이를 `1280×720` 메인 캔버스에 정확히 `2×` 니어리스트 네이버 업스케일 블릿한 뒤, 고전 로열 네이비·이중 금테 창과 한글 텍스트 UI를 선명하게 중첩 렌더링합니다.

---

## 2. 모듈 의존성 DAG & 작성 규칙
1. **Strict ESM Rules**: 모든 `src/**/*.mjs`는 **named export**와 **정적 상대 경로 named import**만 사용합니다 (`export default`, `export *`, 동적 `import()`, 순환 참조 금지).
2. **계층 구조**:
   - `src/core/*`: `constants.mjs`, `contracts.mjs`, `rng.mjs`, `input.mjs`, `save.mjs`
   - `src/data/*`: `heroes.mjs`, `skills.mjs`, `items.mjs`, `enemies.mjs`, `maps.mjs`, `quests.mjs`, `dialogues.mjs`
   - `src/audio/*`: `soundEngine.mjs` (WebAudio 8 BGM + 17 SFX, Headless Node 안전)
   - `src/gfx/*`: `palette.mjs`, `surface.mjs`, `spriteGenerator.mjs`, `tileGenerator.mjs`, `particles.mjs`, `renderer.mjs`
   - `src/combat/*`: `grid.mjs`, `ai.mjs`, `battleEngine.mjs`
   - `src/world/*`: `worldEngine.mjs`
   - `src/ui/*`: `uiTheme.mjs`, `dialogueUI.mjs`, `battleUI.mjs`, `menuUI.mjs`
   - `src/main.mjs`: 통합 게임 루프 및 `globalThis.__GAME__` 디버그/테스트 훅

---

## 3. 멀티모델 오케스트레이션 티어링 (Orchestrator Allocation)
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
