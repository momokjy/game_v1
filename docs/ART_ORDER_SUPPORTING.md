# 그림 주문서: 조연 초상화 12장 (Google AI Studio용)

> **완료 (2026-12-23).** 12장을 모두 받아 별이 없는 것을 확인하고 `assets/portraits/`의 같은 이름 파일을 바꿨습니다. 옛 그림은 224×224였고, 새 그림은 주인공과 같은 448×448입니다. 대화 13장면, 동료의 메뉴와 전투 상태 창, 의뢰 게시판, 보스 소개 카드 두 장, 행동 순서 칸, 색만 바꿔 쓰는 그림 19가지에 새 그림이 나오는 것을 확인했습니다. 옛 파일 12개는 `art_inbox/provenance/originals_replaced/`에 있고, 출처는 `art_extra/CREDITS.md`의 "`assets/`에서 바꾼 원화" 절에 적었습니다.

Google AI Studio에서 직접 그림을 만들 때 보는 안내서입니다. 아래 프롬프트를 복사해 붙여 넣고, 받은 그림을 한 폴더에 모아 두면 됩니다. 크기 맞추기, 별 확인, 게임에 넣기는 Claude가 합니다. 방법은 [주인공 주문서](ART_ORDER_HEROES.md)와 같습니다.

## 왜 다시 만드나

`assets/portraits/`의 조연 초상화 12장은 2026-12-16에 생성 도구로 만든 그림 세 장을 네 칸씩 잘라 낸 것입니다. 그때 지시문에 기존 상용 게임 이름이 화풍 참고로 들어 있었습니다(`UPGRADE_V9.md` 6절). 주인공 다섯 명에 이어, 이 12장을 게임 이름 없는 지시문으로 한 장씩 새로 만들어 바꿉니다.

이 가운데 네 장은 동료로 합류하는 인물(마르코, 엘렌, 브론, 가렛)의 얼굴이라, 대화뿐 아니라 메뉴와 전투 상태 창에도 계속 나옵니다. 두 장은 보스(카르곤, 엘더브랜치)라서 전투를 시작할 때 소개 카드에 크게 나옵니다.

## 꼭 지킬 것

- **프롬프트에 아무것도 더하지 않습니다.** 특히 게임, 회사, 작가 이름이나 "○○풍" 같은 말을 넣지 않습니다.
- **옛 그림을 참고 그림으로 올리지 않습니다.** `assets/portraits/`, `assets/sheets/`, `assets/battle_*.png`는 모두 해당합니다. 올리면 새 그림이 옛 그림에서 파생된 것이 됩니다.
- **참고 그림은 아래 표에 적은 컷인만 씁니다.** `art_extra/cutins/`의 컷인은 게임 이름 없는 지시문으로 그린 그림이라 써도 됩니다. 동료 네 명의 얼굴, 머리, 옷을 컷인과 맞추려는 것입니다. 나머지 8장은 참고 그림 없이 만듭니다.
- **다른 게임의 인물과 닮아 보이면 쓰지 않습니다.** 같은 프롬프트로 다시 만듭니다.
- **별(✦) 표시가 나온 그림은 버립니다.** 지우거나 덧칠하거나 잘라 내지 않습니다. 결제가 켜진 API 키를 쓰면 별이 붙지 않는다는 보고가 많습니다([지난 주문서](ART_REORDER.md)와 같습니다). 눈에 보이지 않는 표식(SynthID)과 출처 정보는 그대로 둡니다.

## 설정

| 항목 | 값 |
| :--- | :--- |
| 모델 | Nano Banana 3 (지난번과 같게) |
| 해상도 | 2K |
| 비율 | 12장 모두 **1:1** |
| 대화 | 그림마다 **새 대화**에서 만듭니다 |
| 참고 그림 | 1~4번은 표의 컷인 하나를 올립니다. 5~12번은 올리지 않습니다 |

## 만들고 모으기

1. 1번(마르코)을 먼저 만들어 별이 없는지 오른쪽 아래를 확대해 봅니다. 별이 있으면 나머지를 만들지 말고 Claude에게 알려 주세요.
2. 나머지 11장을 만듭니다. 마음에 들지 않으면 같은 프롬프트로 몇 번 더 만들어 고릅니다.
3. 고른 그림을 `c:\dev\game\v1\art_inbox\supporting\` 폴더에 **표의 파일 이름으로** 저장합니다. 확장자는 png, jpg, webp 무엇이든 됩니다. 크기는 맞추지 않아도 됩니다.
4. 프롬프트나 참고 그림을 바꿔 썼다면 어떻게 바꿨는지 메모해 둡니다. 출처 기록에 들어갑니다.
5. Claude에게 "art_inbox/supporting에 넣었다"고 알려 줍니다.

| 순서 | 저장할 이름 | 올릴 참고 그림 | 인물 | 게임에서 보이는 곳 |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `npc_guard.png` | `art_extra/cutins/marco.png` | 경비대원 마르코 (동료) | 대화, 메뉴, 전투 상태 창 (**먼저 만들 한 장**) |
| 2 | `npc_bard.png` | `art_extra/cutins/ellen.png` | 음유시인 엘렌 (동료) | 대화, 메뉴, 전투 상태 창 |
| 3 | `npc_smith.png` | `art_extra/cutins/bron.png` | 대장장이 브론 (동료) | 대화, 메뉴, 전투 상태 창 |
| 4 | `bandit_scout.png` | `art_extra/cutins/garret.png` | 외눈 도적 가렛 (동료) | 대화, 메뉴, 전투 상태 창, 적 도적의 행동 순서 칸 |
| 5 | `npc_elder.png` | 없음 | 마을 장로 하워드 | 대화 |
| 6 | `npc_girl.png` | 없음 | 소녀 리나 | 대화 |
| 7 | `npc_guild.png` | 없음 | 길드장 그레그 | 대화, 의뢰 게시판 |
| 8 | `npc_merchant.png` | 없음 | 도구상 마리나 | 대화 (마을 여성 주민 여럿이 색만 바꿔 씀) |
| 9 | `npc_priest.png` | 없음 | 성당 사제 알렌 | 대화 |
| 10 | `cult_captain.png` | 없음 | 성흔교단 수호대장 카르곤 (보스) | 대화, 보스 소개 카드, 행동 순서 칸 |
| 11 | `boss_corrupted_treant.png` | 없음 | 타락한 수호목 엘더브랜치 (보스) | 보스 소개 카드, 행동 순서 칸 |
| 12 | `statue_goddess.png` | 없음 | 루미나 여신상 | 회복 여신상과 비석을 조사할 때 |

**Claude가 하는 일.**
1. 받은 그림마다 별이 없는지 확대해 확인합니다.
2. 448×448로 줄입니다.
3. `assets/portraits/`의 같은 이름 파일을 바꿉니다.
4. 옛 파일 12개는 git에서 제외한 `art_inbox/provenance/originals_replaced/`로 옮겨 보관합니다.
5. 번들을 다시 만들고 화면에서 확인한 뒤 출처 기록을 남깁니다. 대화, 동료의 메뉴와 전투 상태 창, 보스 소개 카드, 행동 순서 칸을 봅니다. 이 그림들의 색만 바꿔 만든 주민 그림 18가지와 도적 궁수도 봅니다.

## 알아 둘 것

- **여러 사람이 한 얼굴을 씁니다.** 이 주문서는 지금의 짜임을 그대로 두고 그림만 바꿉니다.
  - `bandit_scout.png`는 동료 가렛, 레이븐이 합류하는 장면의 도적 두목, 적 "붉은 송곳니 척후"가 함께 씁니다. 새 그림은 가렛으로 그리므로, 적 도적의 행동 순서 칸에도 가렛의 얼굴이 나옵니다(지금도 같습니다).
  - `npc_merchant.png`는 도구상 마리나와 과일 장수 미아가 함께 쓰고, 빵집 주인 소피, 여관 주인 로즈 등 여성 주민 여럿이 색만 바꿔 씁니다.
- **색을 바꿔 쓰는 그림이 있습니다.** 게임이 살갗과 가죽 색은 두고 옷 색만 바꿔 다른 주민을 만듭니다. 그래서 옷은 살갗과 뚜렷이 다른 색이어야 합니다. 프롬프트에 옷 색을 정해 두었으니 그대로 쓰면 됩니다.
- **보스 소개 카드는 그림의 가운데 띠만 보여 줍니다.** 그래서 10번과 11번은 눈이 그림 한가운데보다 조금 위에 오게 했습니다.

---

## 프롬프트

각 칸을 통째로 복사해 붙여 넣습니다. 화풍 문장은 주인공 초상화와 같아서, 새 초상화끼리 그림체가 맞습니다.

### 1. 경비대원 마르코 — `npc_guard.png` (1:1, 참고 그림: `art_extra/cutins/marco.png`)

```
Use the attached image only as a reference for this character's face, hair, outfit and colors. Draw a new head-and-shoulders portrait; do not copy the pose, the shield or the background of the attached image.

Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square character portrait for a dialogue box: head and shoulders, the face in the center, a little empty space above the head, looking at the viewer. Background: a smooth dark navy-blue gradient, with no objects.

Subject: Marco, a young guard of a small frontier town who fights as a spear-and-shield defender. Short brown hair with bangs under a round steel helmet with its visor raised, honest brown eyes, an earnest and brave expression with a slightly nervous smile. Steel plate armor with brown leather straps, and a blue scarf wrapped around the neck.
```

### 2. 음유시인 엘렌 — `npc_bard.png` (1:1, 참고 그림: `art_extra/cutins/ellen.png`)

```
Use the attached image only as a reference for this character's face, hair, outfit and colors. Draw a new head-and-shoulders portrait; do not copy the pose, the harp or the background of the attached image.

Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square character portrait for a dialogue box: head and shoulders, the face in the center, a little empty space above the head, looking at the viewer. Background: a smooth dark navy-blue gradient, with no objects.

Subject: Ellen, a cheerful wandering bard. Wavy shoulder-length reddish-brown hair, bright amber-brown eyes, a warm open smile as if she is about to sing. A green hat with a white feather, an olive-green hooded capelet over a green laced tunic and a cream shirt.
```

### 3. 대장장이 브론 — `npc_smith.png` (1:1, 참고 그림: `art_extra/cutins/bron.png`)

```
Use the attached image only as a reference for this character's face, hair, outfit and colors. Draw a new head-and-shoulders portrait; do not copy the pose, the hammer or the background of the attached image.

Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square character portrait for a dialogue box: head and shoulders, the face in the center, a little empty space above the head, looking at the viewer. Background: a smooth dark navy-blue gradient, with no objects.

Subject: Bron, a sturdy town blacksmith in his late twenties. Short spiky black hair held back by an off-white cloth headband, thick eyebrows, dark eyes, a confident grin, and a few soot smudges on one cheek. A cream work shirt with rolled-up sleeves under a heavy brown leather apron, with the apron straps over broad shoulders.
```

### 4. 외눈 도적 가렛 — `bandit_scout.png` (1:1, 참고 그림: `art_extra/cutins/garret.png`)

```
Use the attached image only as a reference for this character's face, hair, outfit and colors. Draw a new head-and-shoulders portrait; do not copy the pose, the dagger or the background of the attached image.

Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square character portrait for a dialogue box: head and shoulders, the face in the center, a little empty space above the head, looking at the viewer. Background: a smooth dark navy-blue gradient, with no objects.

Subject: Garret, a one-eyed rogue in his early thirties with a sly charm. Messy dark-brown hair under a red bandana knotted at the side, a black eyepatch over his left eye with a small scar through the eyebrow, light stubble, and a crooked, confident smirk. A worn, patched brown leather coat with a raised collar over a dark shirt open at the neck.
```

### 5. 마을 장로 하워드 — `npc_elder.png` (1:1, 참고 그림 없음)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square character portrait for a dialogue box: head and shoulders, the face in the center, a little empty space above the head, looking at the viewer. Background: a smooth dark navy-blue gradient, with no objects.

Subject: Howard, the kind old elder of a frontier village, about seventy years old. Bald on top with white hair at the sides, a full and neatly combed white beard, thick white eyebrows, gentle narrow eyes and a warm, wise smile. A dark green robe with an embroidered gold collar.
```

### 6. 소녀 리나 — `npc_girl.png` (1:1, 참고 그림 없음)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square character portrait for a dialogue box: head and shoulders, the face in the center, a little empty space above the head, looking at the viewer. Background: a smooth dark navy-blue gradient, with no objects.

Subject: Lina, a bright and curious village girl of about ten. Brown hair in two braids tied with small ribbons, large brown eyes, rosy cheeks and a happy smile. A simple blue dress with a white collar, holding a small yellow wildflower near her chest.
```

### 7. 길드장 그레그 — `npc_guild.png` (1:1, 참고 그림 없음)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square character portrait for a dialogue box: head and shoulders, the face in the center, a little empty space above the head, looking at the viewer. Background: a smooth dark navy-blue gradient, with no objects.

Subject: Greg, the hearty master of the adventurers' guild, a retired adventurer in his early fifties. Swept-back grey-brown hair, a short full beard, a thin old scar across one cheek, sharp but friendly eyes and a confident half smile. A crimson long coat with a high collar and gold trim over a dark vest.
```

### 8. 도구상 마리나 — `npc_merchant.png` (1:1, 참고 그림 없음)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square character portrait for a dialogue box: head and shoulders, the face in the center, a little empty space above the head, looking at the viewer. Background: a smooth dark navy-blue gradient, with no objects.

Subject: Marina, a friendly young shopkeeper of a town tool shop, in her early twenties. Long chestnut-brown hair in a loose braid over one shoulder, warm brown eyes and a lively, welcoming smile. A green dress with rolled-up sleeves and a cream apron.
```

### 9. 성당 사제 알렌 — `npc_priest.png` (1:1, 참고 그림 없음)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square character portrait for a dialogue box: head and shoulders, the face in the center, a little empty space above the head, looking at the viewer. Background: a smooth dark navy-blue gradient, with no objects.

Subject: Allen, the gentle priest of a small town chapel of the goddess of light, in his sixties. Short, neatly combed grey-white hair, clean-shaven, kind eyes with smile lines and a calm, reassuring smile. A white priest's robe with a high collar and embroidered gold bands down the front.
```

### 10. 성흔교단 수호대장 카르곤 — `cult_captain.png` (1:1, 참고 그림 없음)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square boss portrait for a dialogue box and a boss title card: head and shoulders, the face in the center with the eyes slightly above the middle of the square, looking at the viewer. Background: a smooth dark gradient from black to deep crimson, with no objects.

Subject: Kargon, captain of the guards of a fallen cult, once a knight of the royal border guard. His face is hidden by a closed black steel great helm with two short curved horns and a narrow visor slit, through which two crimson eyes glow faintly. Heavy black plate armor with spiked shoulder plates and tarnished crimson trim, a torn dark crimson cloak, and on one shoulder plate a faded silver shield emblem with a deep scratch across it. Disciplined, silent and menacing.
```

### 11. 타락한 수호목 엘더브랜치 — `boss_corrupted_treant.png` (1:1, 참고 그림 없음)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square boss portrait for a dialogue box and a boss title card: the face in the center with the eyes slightly above the middle of the square, looking at the viewer. Background: a smooth dark gradient from deep forest green to dark violet, with no objects.

Subject: Elderbranch, a three-hundred-year-old guardian tree of a forest of wind spirits, now corrupted by a dark power from the abyss. A huge, ancient face formed in gnarled brown bark: deep-set eyes glowing violet, heavy brow ridges of bark, and a wide cracked mouth like a split in the trunk. Thick branches spread from the top of the head like a crown, with a few green leaves left among many withered ones. Dark purple veins of corruption creep across the bark, and moss hangs from the jaw. Sorrowful rage rather than simple evil.
```

### 12. 루미나 여신상 — `statue_goddess.png` (1:1, 참고 그림 없음)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square portrait for a dialogue box: head and shoulders of a statue, the face in the center, a little empty space above the head. Background: a smooth dark navy-blue gradient, with no objects.

Subject: a white marble statue of Lumina, the goddess of light worshipped in this world. A serene young woman's face with closed eyes and a faint, gentle smile, long wavy hair carved in soft curls over her shoulders, a thin circlet with a small sun emblem on her forehead, and a simple draped robe at the shoulders. Polished white marble with soft blue-grey shadows and a faint warm golden glow around the head.
```
