# 그림 주문서: 전투 배경 4장 (Google AI Studio용)

> **완료 (2026-12-23).** 4장을 모두 받아 별이 없는 것을 확인하고 `assets/battle_*.png`를 바꿨습니다. 가도(첫 매복전, 가렛과의 결투), 숲(엘더브랜치 보스전 포함), 유적, 성소(카르곤과 발렌 보스전 포함) 전투에서 격자, 지형, 인물이 잘 보이는 것을 확인했습니다. 옛 파일 4개는 `art_inbox/provenance/originals_replaced/`에 있고, 출처는 `art_extra/CREDITS.md`의 "`assets/`에서 바꾼 원화" 절에 적었습니다.

Google AI Studio에서 직접 그림을 만들 때 보는 안내서입니다. 아래 프롬프트를 복사해 붙여 넣고, 받은 그림을 한 폴더에 모아 두면 됩니다. 크기 맞추기, 별 확인, 게임에 넣기는 Claude가 합니다. 방법은 [조연 주문서](ART_ORDER_SUPPORTING.md)와 같습니다.

## 왜 다시 만드나

`assets/`의 전투 배경 4장(`battle_road.png`, `battle_woods.png`, `battle_ruins.png`, `battle_sanctum.png`)은 2026-12-16~17에 생성 도구로 만든 그림입니다(`UPGRADE_V9.md` 6절).

- 숲, 유적, 성소 세 장은 지시문에 기존 상용 게임 이름이 화풍 참고로 들어 있었습니다. 셋 다 가도 그림을 참고 그림으로 올려 만들었습니다.
- 가도 그림은 생성 기록을 찾지 못했습니다. 다만 같은 시기에 같은 방식으로 만든 초기 원화이고, 나머지 세 장의 바탕이 된 그림이라 함께 바꿉니다.

초상화에 이어 이 4장을 게임 이름 없는 지시문으로 새로 만들어 바꿉니다.

이 4장은 게임의 기본 전투 배경입니다. 16번의 전투가 이 그림 위에서 벌어집니다.

| 배경 | 장소 | 이 배경을 쓰는 전투 |
| :--- | :--- | :--- |
| `road` | 바람결 가도 | 슬라임 무리, 사냥 늑대 떼, 매복 도적단(첫 매복전), 송곳니 단의 잔당, 반짝이는 무언가(금빛 슬라임, 호수와 늪에서도 나옴), 창고의 그림자(가렛과의 결투) (6번) |
| `woods` | 실피드 정령의 숲 | 숲에 숨은 도적, 타락 정령, 타락한 수호목 엘더브랜치 (3번) |
| `ruins` | 잿빛 고대 유적 | 교단의 광신도, 수상한 보물상자(미믹), 잿빛 폐허의 수호병, 성흔교단 정찰대 (4번) |
| `sanctum` | 잿빛 성소: 심연의 제단 | 성소의 불침번, 수호대장 카르곤, 대사교 발렌 (3번) |

나머지 다섯 곳(호수, 광산, 늪, 지하 묘역, 시련의 탑)은 2026-12-23에 [다시 주문서](ART_REORDER.md)로 받은 새 그림을 이미 씁니다. 이번 4장은 그 다섯 장과 같은 틀의 프롬프트로 만들어 그림체를 맞춥니다.

## 꼭 지킬 것

- **프롬프트에 아무것도 더하지 않습니다.** 특히 게임, 회사, 작가 이름이나 "○○풍" 같은 말을 넣지 않습니다.
- **참고 그림을 올리지 않습니다.** 옛 전투 배경(`assets/battle_*.png`)은 물론이고, 다른 그림도 올리지 않습니다. 그림체는 프롬프트의 화풍 문장으로 맞춥니다. 지난번 다섯 장도 그렇게 만들었습니다.
- **다른 게임의 장면과 닮아 보이면 쓰지 않습니다.** 같은 프롬프트로 다시 만듭니다.
- **별(✦) 표시가 나온 그림은 버립니다.** 지우거나 덧칠하거나 잘라 내지 않습니다. 결제가 켜진 API 키를 쓰면 별이 붙지 않는다는 보고가 많습니다([지난 주문서](ART_REORDER.md)와 같습니다). 눈에 보이지 않는 표식(SynthID)과 출처 정보는 그대로 둡니다.

## 설정

| 항목 | 값 |
| :--- | :--- |
| 모델 | Nano Banana 3 (지난번과 같게) |
| 해상도 | 2K |
| 비율 | 4장 모두 **16:9** |
| 대화 | 그림마다 **새 대화**에서 만듭니다 |
| 참고 그림 | 올리지 않습니다 |

## 고를 때 볼 것

게임은 이 그림 위에 가로 10칸, 세로 6칸의 격자를 긋고 인물, 바위, 물웅덩이, 불길 같은 지형을 직접 그립니다. 격자는 그림 가로의 약 3/4, 세로의 약 2/3를 차지하고, 가운데보다 조금 아래에 놓입니다. 그래서 몇 장 만들어 고를 때 아래를 봅니다.

- **가운데가 비어 있는가.** 가운데 넓은 바닥에 큰 물건, 사람, 짐승이 없어야 합니다. 작은 돌이나 풀 정도는 괜찮습니다.
- **바닥이 너무 어둡지 않은가.** 인물이 바닥 위에서 잘 보여야 합니다. 특히 4번(성소)은 어두운 곳이지만 바닥은 중간 밝기여야 합니다.
- **위에서 내려다본 모습인가.** 지평선이나 하늘이 보이면 다시 만듭니다. 격자가 반듯한 사각형이라 바닥이 기울어 보이면 어색합니다.
- **볼거리는 위쪽 가장자리에.** 전투 화면에서 아래쪽 가장자리는 동료 상태 창에 거의 가려지고, 위쪽과 좌우 가장자리가 보입니다.

## 만들고 모으기

1. 1번(바람결 가도)을 먼저 만들어 별이 없는지 오른쪽 아래를 확대해 봅니다. 별이 있으면 나머지를 만들지 말고 Claude에게 알려 주세요.
2. 나머지 3장을 만듭니다. 마음에 들지 않으면 같은 프롬프트로 몇 번 더 만들어 고릅니다.
3. 고른 그림을 `c:\dev\game\v1\art_inbox\battles\` 폴더에 **표의 파일 이름으로** 저장합니다. 확장자는 png, jpg, webp 무엇이든 됩니다. 크기는 맞추지 않아도 됩니다.
4. 프롬프트를 바꿔 썼다면 어떻게 바꿨는지 메모해 둡니다. 출처 기록에 들어갑니다.
5. Claude에게 "art_inbox/battles에 넣었다"고 알려 줍니다.

| 순서 | 저장할 이름 | 장소 | 바꿀 파일 |
| :--- | :--- | :--- | :--- |
| 1 | `road.png` | 바람결 가도 (**먼저 만들 한 장**) | `assets/battle_road.png` |
| 2 | `woods.png` | 실피드 정령의 숲 | `assets/battle_woods.png` |
| 3 | `ruins.png` | 잿빛 고대 유적 | `assets/battle_ruins.png` |
| 4 | `sanctum.png` | 잿빛 성소: 심연의 제단 | `assets/battle_sanctum.png` |

**Claude가 하는 일.**
1. 받은 그림마다 별이 없는지 확대해 확인합니다.
2. 1280×720으로 줄입니다.
3. `assets/`의 같은 장소 파일을 바꿉니다.
4. 옛 파일 4개는 git에서 제외한 `art_inbox/provenance/originals_replaced/`로 옮겨 보관합니다.
5. 번들을 다시 만듭니다. 번들에 넣을 때 그림이 256색으로 줄어듭니다. 이미 받은 호수와 늪 그림으로 시험해 보니 원본과 거의 구별되지 않았고, 파일은 약 1.5MB에서 0.5MB로 줄었습니다.
6. 네 곳의 전투를 화면에서 확인합니다. 격자, 지형, 인물이 잘 보이는지 보고, 엘더브랜치, 카르곤, 발렌의 보스전도 봅니다. 그 뒤 출처 기록을 남깁니다.

---

## 프롬프트

각 칸을 통째로 복사해 붙여 넣습니다. 앞의 두 문단은 지난번 전투 배경 다섯 장과 똑같습니다.

### 1. 바람결 가도 — `road.png` (16:9)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Battle map background for a tactics RPG. Seen from above at a steep angle, like the floor of a game map; no horizon and no sky. The central area, about three quarters of the width and two thirds of the height, is open, flat, evenly lit floor of medium brightness with nothing on it, because characters and a grid will be drawn on top. Put all props only along the outer edges. No people or creatures.

Place: the Windwhisper Road, a country road through open grassland on a clear, breezy day. Floor of short green grass crossed by a worn dirt path, with a few small flat stones. Along the top edge, a shallow river bank with clear water, smooth pebbles and pale silver-blue herbs; along the side edges, wind-bent tall grass, wildflowers, small round trees and a low wooden fence.
```

### 2. 실피드 정령의 숲 — `woods.png` (16:9)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Battle map background for a tactics RPG. Seen from above at a steep angle, like the floor of a game map; no horizon and no sky. The central area, about three quarters of the width and two thirds of the height, is open, flat, evenly lit floor of medium brightness with nothing on it, because characters and a grid will be drawn on top. Put all props only along the outer edges. No people or creatures.

Place: a clearing deep in the Sylphid Spirit Woods, an old forest where wind spirits once played. Floor of soft grass and moss with a few patches of bare earth, lit by gentle shafts of sunlight. Along the edges, huge old trees with twisting roots, ferns, small glowing emerald crystals set in the moss, and drifting motes of green light. In one corner, a few roots are darkened by creeping purple corruption.
```

### 3. 잿빛 고대 유적 — `ruins.png` (16:9)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Battle map background for a tactics RPG. Seen from above at a steep angle, like the floor of a game map; no horizon and no sky. The central area, about three quarters of the width and two thirds of the height, is open, flat, evenly lit floor of medium brightness with nothing on it, because characters and a grid will be drawn on top. Put all props only along the outer edges. No people or creatures.

Place: the Ashen Ancient Ruins, the roofless hall of a ruined temple of grey stone in dim reddish daylight. Floor of large cracked grey flagstones with faint worn carved patterns, lightly dusted with ash. Along the top edge, a crumbling wall with arched window openings, weathered stone tablets with carved patterns, and torches in iron brackets; along the side edges, broken pillars, fallen stone blocks, dry ivy and small drifts of grey ash. A faint crimson glow at the left edge and a faint sky-blue glow at the right edge.
```

### 4. 잿빛 성소: 심연의 제단 — `sanctum.png` (16:9)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Battle map background for a tactics RPG. Seen from above at a steep angle, like the floor of a game map; no horizon and no sky. The central area, about three quarters of the width and two thirds of the height, is open, flat, evenly lit floor of medium brightness with nothing on it, because characters and a grid will be drawn on top. Put all props only along the outer edges. No people or creatures.

Place: the Abyssal Altar at the heart of the Ashen Sanctum, the stronghold of a fallen cult. Floor of polished grey-violet stone tiles inlaid with thin crimson lines that glow faintly; the floor stays bright enough to see clearly. Along the top edge, a black stone balustrade overlooking a swirling crimson and violet abyss far below; along the side edges, black gothic pillars, iron braziers burning with crimson flames, and torn plain black-and-crimson banners.
```
