# 그림 주문서: 주인공 초상화 5장과 앱 아이콘 (Google AI Studio용)

> **완료 (2026-12-23).** 6장을 모두 받아 별이 없는 것을 확인하고 `assets/portraits/`의 다섯 장과 `assets/pwa_icon*.png`를 바꿨습니다. 대화, 메뉴, 전투 상태 창, 행동 순서 표(발렌 보스전 포함)에 새 얼굴이 나오는 것을 확인했습니다. 옛 파일 7개는 `art_inbox/provenance/originals_replaced/`에 있고, 출처는 `art_extra/CREDITS.md`의 "`assets/`에서 바꾼 원화" 절에 적었습니다.

Google AI Studio에서 직접 그림을 만들 때 보는 안내서입니다. 아래 프롬프트를 복사해 붙여 넣고, 받은 그림을 한 폴더에 모아 두면 됩니다. 크기 맞추기, 별 확인, 게임에 넣기는 Claude가 합니다.

## 왜 다시 만드나

지금 주인공 초상화(`assets/portraits/`의 카이엔, 세리아, 레이븐, 아이라, 발렌)와 앱 아이콘(`assets/pwa_icon.png`, `assets/pwa_icon_512.png`)은 2026-12-16에 생성 도구로 만든 그림입니다. 그때 지시문에 기존 상용 게임 이름이 화풍 참고로 들어 있었습니다(`UPGRADE_V9.md` 6절). 유료 판매 전에 이 6개를 게임 이름 없는 지시문으로 새로 만들어 바꿉니다. 대화, 메뉴, 행동 순서 표, 홈 화면에 가장 자주 보이는 그림이라 먼저 합니다.

## 꼭 지킬 것

- **프롬프트에 아무것도 더하지 않습니다.** 특히 게임, 회사, 작가 이름이나 "○○풍" 같은 말을 넣지 않습니다.
- **옛 그림을 참고 그림으로 올리지 않습니다.** `assets/portraits/`, `assets/sheets/`, `assets/battle_*.png`, `assets/pwa_icon*.png`는 모두 해당합니다. 올리면 새 그림이 옛 그림에서 파생된 것이 됩니다.
- **참고 그림은 아래 표에 적은 컷인만 씁니다.** `art_extra/cutins/`의 컷인은 게임 이름 없는 지시문으로 그린 그림이라 써도 됩니다. 인물의 얼굴, 머리, 옷을 컷인과 맞추려는 것입니다.
- **다른 게임의 인물과 닮아 보이면 쓰지 않습니다.** 같은 프롬프트로 다시 만듭니다.
- **별(✦) 표시가 나온 그림은 버립니다.** 지우거나 덧칠하거나 잘라 내지 않습니다. 결제가 켜진 API 키를 쓰면 별이 붙지 않는다는 보고가 많습니다([지난 주문서](ART_REORDER.md)와 같습니다). 눈에 보이지 않는 표식(SynthID)과 출처 정보는 그대로 둡니다.

## 설정

| 항목 | 값 |
| :--- | :--- |
| 모델 | Nano Banana 3 (지난번과 같게) |
| 해상도 | 2K |
| 비율 | 6장 모두 **1:1** |
| 대화 | 그림마다 **새 대화**에서 만듭니다 |
| 참고 그림 | 1~4번과 6번은 표의 컷인 하나를 올립니다. 5번(발렌)은 올리지 않습니다 |

## 만들고 모으기

1. 1번(카이엔)을 먼저 만들어 별이 없는지 오른쪽 아래를 확대해 봅니다. 별이 있으면 나머지를 만들지 말고 Claude에게 알려 주세요.
2. 나머지 5장을 만듭니다. 마음에 들지 않으면 같은 프롬프트로 몇 번 더 만들어 고릅니다.
3. 고른 그림을 `c:\dev\game\v1\art_inbox\heroes\` 폴더에 **표의 파일 이름으로** 저장합니다. 확장자는 png, jpg, webp 무엇이든 됩니다. 크기는 맞추지 않아도 됩니다.
4. 프롬프트나 참고 그림을 바꿔 썼다면 어떻게 바꿨는지 메모해 둡니다. 출처 기록에 들어갑니다.
5. Claude에게 "art_inbox/heroes에 넣었다"고 알려 줍니다.

| 순서 | 저장할 이름 | 올릴 참고 그림 | 내용 |
| :--- | :--- | :--- | :--- |
| 1 | `kaien.png` | `art_extra/cutins/kaien.png` | 카이엔 초상화 (**먼저 만들 한 장**) |
| 2 | `seria.png` | `art_extra/cutins/seria.png` | 세리아 초상화 |
| 3 | `raven.png` | `art_extra/cutins/raven.png` | 레이븐 초상화 |
| 4 | `aira.png` | `art_extra/cutins/aira.png` | 아이라 초상화 |
| 5 | `valen.png` | 없음 | 대사교 발렌 초상화 |
| 6 | `icon.png` | `art_extra/cutins/kaien.png` | 앱 아이콘 |

**Claude가 하는 일.**
1. 받은 그림마다 별이 없는지 확대해 확인합니다.
2. 크기를 맞춥니다. 초상화는 448×448, 아이콘은 512×512와 192×192입니다.
3. `assets/portraits/`의 같은 이름 파일과 `assets/pwa_icon*.png`를 바꿉니다.
4. 옛 파일 7개(초상화 5장, 아이콘 2장)는 git에서 제외한 `art_inbox/provenance/`로 옮겨 보관합니다.
5. 번들을 다시 만들고 대화, 메뉴, 행동 순서 표, 아이콘을 화면에서 확인한 뒤 출처 기록을 남깁니다.

---

## 프롬프트

각 칸을 통째로 복사해 붙여 넣습니다. 화풍 문장은 `art_extra/`의 보스 초상화와 같아서, 새 초상화끼리 그림체가 맞습니다.

### 1. 카이엔 — `kaien.png` (1:1, 참고 그림: `art_extra/cutins/kaien.png`)

```
Use the attached image only as a reference for this character's face, hair, outfit and colors. Draw a new head-and-shoulders portrait; do not copy the pose, the weapon or the background of the attached image.

Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square character portrait for a dialogue box: head and shoulders, the face in the center, a little empty space above the head, looking at the viewer. Background: a smooth dark navy-blue gradient, with no objects.

Subject: Kaien, a young knight of the royal border guard. Spiky crimson-red hair, warm brown eyes, a determined but kind face with a faint confident smile. Steel shoulder armor over a dark navy tunic with thin gold trim, a long red scarf wrapped around the neck, and a brown leather strap across the chest.
```

### 2. 세리아 — `seria.png` (1:1, 참고 그림: `art_extra/cutins/seria.png`)

```
Use the attached image only as a reference for this character's face, hair, outfit and colors. Draw a new head-and-shoulders portrait; do not copy the pose, the weapon or the background of the attached image.

Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square character portrait for a dialogue box: head and shoulders, the face in the center, a little empty space above the head, looking at the viewer. Background: a smooth dark navy-blue gradient, with no objects.

Subject: Seria, a young priestess who speaks with spirits of light. Long straight golden-blonde hair with one braid falling over her shoulder, soft green eyes, a gentle and calm smile. A white priestess robe with a high collar and gold embroidery, and a red jewel brooch at the chest.
```

### 3. 레이븐 — `raven.png` (1:1, 참고 그림: `art_extra/cutins/raven.png`)

```
Use the attached image only as a reference for this character's face, hair, outfit and colors. Draw a new head-and-shoulders portrait; do not copy the pose, the weapon or the background of the attached image.

Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square character portrait for a dialogue box: head and shoulders, the face in the center, a little empty space above the head, looking at the viewer. Background: a smooth dark navy-blue gradient, with no objects.

Subject: Raven, a free-spirited young mercenary archer. Messy silver-white hair, sharp blue-violet eyes, a sly half smile. A dark purple long coat with gold trim and a high open collar over a black shirt, and a brown leather strap across the chest.
```

### 4. 아이라 — `aira.png` (1:1, 참고 그림: `art_extra/cutins/aira.png`)

```
Use the attached image only as a reference for this character's face, hair, outfit and colors. Draw a new head-and-shoulders portrait; do not copy the pose, the book or the background of the attached image.

Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square character portrait for a dialogue box: head and shoulders, the face in the center, a little empty space above the head, looking at the viewer. Background: a smooth dark navy-blue gradient, with no objects.

Subject: Aira, a cheerful young elemental mage from a forest of wind spirits. Short brown bob hair with a green feather ornament on one side, bright brown eyes, a lively smile. A green hooded tunic with a brown leather shoulder guard and a leather strap across the chest.
```

### 5. 대사교 발렌 — `valen.png` (1:1, 참고 그림 없음)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square boss portrait for a dialogue box: head and shoulders, the face in the center, a little empty space above the head, looking at the viewer. Background: a smooth dark gradient from black to deep crimson, with no objects.

Subject: Valen, an archbishop who lost his daughter and turned to a forbidden power. A man in his late forties with long silver-grey hair, a tired, stern face with deep lines, and eyes that glow faintly crimson. A high-collared black and crimson priestly vestment worn over dark plate armor, a gold-trimmed crimson stole, and a faint black-and-crimson aura rising behind his shoulders. Grief and cold resolve rather than simple cruelty.
```

### 6. 앱 아이콘 — `icon.png` (1:1, 참고 그림: `art_extra/cutins/kaien.png`)

```
Use the attached image only as a reference for this character's face, hair, outfit and colors. Draw a new image; do not copy the pose, the weapon or the background of the attached image.

Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square app icon artwork that must stay readable when shown very small. Close-up of Kaien's face and shoulders, turned slightly to the side and looking at the viewer with determination. His right hand is raised beside his face, and a glowing crimson mark shines on the back of the hand. Bold, simple shapes, strong contrast and few small details. Keep the face and the glowing hand inside the central 80% of the square. Background: a smooth gradient from deep crimson to dark navy, with no objects.

Subject: Kaien, a young knight of the royal border guard. Spiky crimson-red hair, warm brown eyes, steel shoulder armor over a dark navy tunic, and a long red scarf.
```
