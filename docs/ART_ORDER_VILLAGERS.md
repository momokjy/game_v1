# 그림 주문서: 주민 얼굴 (Google AI Studio용)

Google AI Studio에서 직접 그림을 만들 때 보는 안내서입니다. 아래 프롬프트를 복사해 붙여 넣고, 받은 그림을 한 폴더에 모아 두면 됩니다. 크기 맞추기, 별 확인, 게임에 넣기는 Claude가 합니다. 방법은 [조연 초상화 주문서](ART_ORDER_SUPPORTING.md)와 같습니다.

> **완료 (2026-12-24).** 3장을 모두 받아 별이 없는 것을 확인하고 448×448로 줄여 `art_extra/portraits/`에 새로 넣었습니다. 세 사람의 대화창에 새 얼굴이 나오는 것을 확인했습니다. 마을을 걷는 작은 그림의 옷 색도 얼굴에 맞췄습니다. 할머니는 연보라, 헬가는 포도주색이고, 베르타는 원래 초록 목도리라 그대로 뒀습니다. 헬가는 장로 집의 붉은 양탄자와 옷 색이 겹쳐 한 칸 왼쪽의 나무 바닥(탁자 앞)으로 옮겼습니다. 출처는 `art_extra/CREDITS.md`에 적었습니다.

## 추가 주문: 마르코의 어머니 1장 (2026-12-24)

> **완료 (2026-12-24).** 받은 그림에 별이 없는 것을 확인하고 448×448로 줄여 `art_extra/portraits/folk_mother.png`로 새로 넣었습니다. 대화창에 새 얼굴이 나오는 것을 확인했습니다. 마르코의 집을 걷는 작은 그림은 회갈색이던 옷을 얼굴의 적갈색 원피스에 맞춰 칠했습니다. 작은 그림은 마리나 원화를 다시 칠한 것이라, 머리는 여전히 붉은 갈색으로 땋은 모양이고 파란 손수건은 없습니다. 출처는 `art_extra/CREDITS.md`에 적었습니다.

마르코의 어머니는 도구상 마리나의 원화에 옷 색만 바꾼 모습입니다(`UPGRADE_V9.md` 7절). 그래서 대화창에 젊은 마리나의 얼굴이 나와, 스무 살 남짓한 아들보다 어머니가 더 어려 보입니다. 이 사람도 혼자 쓰는 그림 이름(`folk_mother`)이 있어서, 얼굴 그림을 넣기만 하면 대화창이 바뀝니다.

- 만드는 법, 지킬 것, 설정은 아래 1~3번과 같습니다. 참고 그림은 올리지 않고, 비율은 1:1, 새 대화에서 만듭니다.
- 프롬프트는 맨 아래 **4번**입니다. 별(✦)이 없는 그림을 골라 `c:\dev\game\v1\art_inbox\villagers\folk_mother.png`로 저장하고 Claude에게 알려 주세요.
- 옷은 적갈색 원피스에 크림색 앞치마, 목에 작은 파란 손수건입니다. 마을 집 안을 걷는 작은 그림이 이미 적갈색이라 맞춘 것이고, 파란 손수건은 아들 마르코의 파란 목도리와 짝을 이룹니다. 머리와 눈은 마르코처럼 갈색입니다.
- 할머니(연보라), 헬가(포도주색)와도 옷 색이 겹치지 않습니다.

## 왜 만드나

주민 원화 가운데 여성은 도구상 마리나, 소녀 리나, 음유시인 엘렌 셋뿐입니다. 할머니나 여성 경비 원화는 없습니다. 그래서 아래 세 사람은 남성 원화의 색만 바꾼 모습이라 대화창에 남자 얼굴로 나옵니다(`UPGRADE_V9.md` 6절).

| 인물 | 지금 대화창에 나오는 얼굴 |
| :--- | :--- |
| 뜨개질하는 할머니 | 마을 장로 하워드(대머리에 흰 수염) |
| 장로 부인 헬가 | 성당 사제 알렌 |
| 항만 경비 베르타 | 경비대원 마르코 |

세 사람은 각자 혼자 쓰는 그림 이름을 갖고 있습니다. 얼굴 그림을 `art_extra/portraits/`에 그 이름으로 넣기만 하면, 코드를 고치지 않아도 대화창 얼굴이 바뀝니다. 새 파일을 더하는 일이라 `assets/`의 원화는 건드리지 않습니다.

## 꼭 지킬 것

- **프롬프트에 아무것도 더하지 않습니다.** 특히 게임, 회사, 작가 이름이나 "○○풍" 같은 말을 넣지 않습니다.
- **참고 그림을 올리지 않습니다.** 세 장 모두 글로만 만듭니다. 옛 그림(`assets/` 안의 모든 그림)은 특히 올리면 안 됩니다. 올리면 새 그림이 옛 그림에서 파생된 것이 됩니다.
- **다른 게임의 인물과 닮아 보이면 쓰지 않습니다.** 같은 프롬프트로 다시 만듭니다.
- **별(✦) 표시가 나온 그림은 버립니다.** 지우거나 덧칠하거나 잘라 내지 않습니다. 결제가 켜진 API 키를 쓰면 별이 붙지 않는다는 보고가 많습니다([지난 주문서](ART_REORDER.md)와 같습니다). 눈에 보이지 않는 표식(SynthID)과 출처 정보는 그대로 둡니다.

## 설정

| 항목 | 값 |
| :--- | :--- |
| 모델 | Nano Banana 3 (지난번과 같게) |
| 해상도 | 2K |
| 비율 | 모두 **1:1** |
| 대화 | 그림마다 **새 대화**에서 만듭니다 |
| 참고 그림 | 올리지 않습니다 |

## 만들고 모으기

1. 1번(할머니)을 먼저 만들어 별이 없는지 오른쪽 아래를 확대해 봅니다. 별이 있으면 나머지를 만들지 말고 Claude에게 알려 주세요.
2. 나머지 2장을 만듭니다. 마음에 들지 않으면 같은 프롬프트로 몇 번 더 만들어 고릅니다.
3. 고른 그림을 `c:\dev\game\v1\art_inbox\villagers\` 폴더에 **표의 파일 이름으로** 저장합니다. 확장자는 png, jpg, webp 무엇이든 됩니다. 크기는 맞추지 않아도 됩니다.
4. 프롬프트를 바꿔 썼다면 어떻게 바꿨는지 메모해 둡니다. 출처 기록에 들어갑니다.
5. Claude에게 "art_inbox/villagers에 넣었다"고 알려 줍니다.

| 순서 | 저장할 이름 | 인물 | 있는 곳 |
| :--- | :--- | :--- | :--- |
| 1 | `folk_granny.png` | 뜨개질하는 할머니 | 엘름하트 마을, 장로의 집 근처 (**먼저 만들 한 장**) |
| 2 | `folk_sister.png` | 장로 부인 헬가 | 엘름하트 장로의 집 |
| 3 | `folk_guard_lady.png` | 항만 경비 베르타 | 리베른 항구, 은월 호수로 나가는 북쪽 길목 |
| 4 | `folk_mother.png` | 마르코의 어머니 (추가 주문) | 엘름하트 마을, 마르코의 집 |

2번 파일 이름은 헬가가 쓰는 그림 이름(`folk_sister`)을 그대로 따른 것입니다. 수녀 그림이 아닙니다.

**Claude가 하는 일.**
1. 받은 그림마다 별이 없는지 확대해 확인하고, 생성 도구의 출처 정보(C2PA)가 들었는지 봅니다.
2. 448×448로 줄여 `art_extra/portraits/`에 넣습니다. 다른 초상화와 같은 크기입니다.
3. 그림 묶음(`dist/art.bundle.js`)을 다시 만듭니다.
4. 마을을 걷는 작은 그림의 옷 색을 새 얼굴의 옷 색에 맞춥니다. 작은 그림은 지금처럼 원화의 색만 바꾼 모습이라, 회색 머리 노인과 투구 쓴 경비로 보입니다.
5. 세 사람의 대화창과 마을 화면을 확인하고, 출처를 `art_extra/CREDITS.md`에 적습니다.

## 알아 둘 것

- **이 그림은 색을 바꾸지 않고 그대로 나옵니다.** 색만 바꿔 다른 주민을 만드는 데 쓰지 않으니, 옷과 살갗의 색을 일부러 다르게 할 필요는 없습니다.
- **세 사람의 옷 색을 서로 다르게 정해 두었습니다.** 할머니는 연보라, 헬가는 짙은 포도주색, 베르타는 초록 목도리입니다. 같은 마을에 사는 할머니와 헬가가 헷갈리지 않게 하려는 것입니다.
- **베르타의 갑옷과 투구는 마르코와 비슷합니다.** 마을을 걷는 작은 그림이 마르코의 그림에서 색만 바꾼 것이라 맞춘 것입니다. 목도리 색(마르코는 파랑), 머리 모양, 어깨의 닻 무늬로 구별합니다.

---

## 프롬프트

각 칸을 통째로 복사해 붙여 넣습니다. 화풍 문장과 구도 문장은 조연 초상화와 같아서, 다른 초상화와 그림체가 맞습니다.

### 1. 뜨개질하는 할머니 — `folk_granny.png` (1:1, 참고 그림 없음)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square character portrait for a dialogue box: head and shoulders, the face in the center, a little empty space above the head, looking at the viewer. Background: a smooth dark navy-blue gradient, with no objects.

Subject: an old woman of a frontier village who is always knitting, about seventy-five years old, kind but sharp-witted. Silver-white hair pulled back into a small round bun, a softly wrinkled face, small half-moon reading glasses low on her nose, knowing eyes looking over the glasses, and a small wry smile. A hand-knitted lavender shawl over a plain dark plum dress. She holds two knitting needles with a little lavender knitting near her chest.
```

### 2. 장로 부인 헬가 — `folk_sister.png` (1:1, 참고 그림 없음)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square character portrait for a dialogue box: head and shoulders, the face in the center, a little empty space above the head, looking at the viewer. Background: a smooth dark navy-blue gradient, with no objects.

Subject: Helga, the wife of the old elder of a frontier village, in her late sixties, dignified and warm with a dry sense of humor. Silver-grey hair braided and neatly pinned up around her head, gentle eyes with fine wrinkles at the corners, and a calm, faintly teasing smile. Small pearl earrings. A deep wine-red dress with a high neck and a cream lace collar, fastened at the throat with a simple round silver brooch.
```

### 3. 항만 경비 베르타 — `folk_guard_lady.png` (1:1, 참고 그림 없음)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square character portrait for a dialogue box: head and shoulders, the face in the center, a little empty space above the head, looking at the viewer. Background: a smooth dark navy-blue gradient, with no objects.

Subject: Berta, a guard of a harbor town, a woman in her early thirties, tough and good-humored. Dark auburn hair in a short braid falling over one shoulder from under a round steel helmet with its visor raised, a few freckles from the sea sun, hazel eyes and a confident, friendly grin. Steel plate armor with brown leather straps, a green scarf wrapped around the neck, and a small anchor emblem engraved on one shoulder plate.
```

### 4. 마르코의 어머니 — `folk_mother.png` (1:1, 참고 그림 없음, 추가 주문)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square character portrait for a dialogue box: head and shoulders, the face in the center, a little empty space above the head, looking at the viewer. Background: a smooth dark navy-blue gradient, with no objects.

Subject: the mother of a young town guard in a frontier village, in her early fifties, warm and talkative, always a little worried about her son, with a teasing sense of humor. Brown hair with streaks of grey, gathered into a loose low bun with a few strands falling at the temples, honest brown eyes with laugh lines, and a fond, slightly exasperated smile. Sleeves rolled up. A russet-brown homespun dress with a cream linen apron, and a small blue kerchief tied around her neck.
```
