# 그림 주문서: 전투 영웅 9명의 전신 (Google AI Studio용)

> **완료 (2026-12-27).** 9장을 모두 받아 별이 없는 것을 확인하고 배경을 지워 `art_extra/battlers/`에 넣었습니다(모두 1752×2336 JPEG, 출처 기록 있음). 아홉 명 모두 전투에서 서기·걷기·공격·피격·쓰러짐과 위아래 보기가 제 크기로 나오는 것을 데스크톱과 휴대폰 가로 화면에서 확인했습니다. 마르코의 창, 세리아의 지팡이처럼 머리 위로 든 무기는 키에서 빼고 몸의 키로 맞춥니다. 자세한 내용은 `UPGRADE_V9.md` 20절에 있습니다.

Google AI Studio에서 직접 그림을 만들 때 보는 안내서입니다. 아래 프롬프트를 복사해 붙여 넣고, 받은 그림을 한 폴더에 모아 두면 됩니다. 배경 지우기, 크기 맞추기, 게임에 넣기는 Claude가 합니다.

## 어떤 그림인가

전투 화면의 영웅은 아직 2등신 도트입니다. 몬스터, 전투 배경, 초상화, 오의 컷인은 모두 칠한 그림이라, 세 번째 검토가 "전투에 들어서는 첫 1초에 가장 먼저 눈에 걸린다"고 한 곳입니다. 영웅 9명을 몬스터와 같은 화풍의 전신 그림으로 바꿉니다.

- **전투에만 쓰입니다.** 들판에서 걷는 영웅은 지금처럼 도트로 둡니다.
- **오른쪽을 보고 싸울 준비를 한 전신**입니다. 위에서 살짝 내려다본 3/4 시점이고, 무기까지 몸 전체가 그림 안에 들어와 잘린 데가 없어야 합니다. 왼쪽을 볼 때는 게임이 좌우를 뒤집습니다.
- **게임에서는 작게 보입니다.** 몬스터처럼 칸 하나 높이(화면에서 손가락 한 마디쯤)로 줄여 그립니다. 윤곽이 굵고 단순해야 합니다.
- **한 사람에 한 장**입니다. 공격, 피격, 쓰러짐은 몬스터처럼 이 한 장을 움직여 보여 줍니다. 공격 자세는 써 보고 나중에 따로 정합니다.
- 얼굴, 머리, 옷은 오의 컷인(`art_extra/cutins/`)과 같게 맞춥니다. 화풍과 몸 비율은 일반 몬스터 그림(`art_extra/monsters/bandit_archer.png`)과 맞춥니다.

## 꼭 지킬 것

- **프롬프트에 아무것도 더하지 않습니다.** 특히 게임, 회사, 작가 이름이나 "○○풍" 같은 말을 넣지 않습니다.
- **참고 그림은 아래 표에 적은 두 장만 올립니다.** 옛 도트 그림(`assets/sheets/`, `assets/battle_*.png` 등)은 올리지 않습니다. 올리면 새 그림이 옛 그림에서 파생된 것이 됩니다.
- **다른 게임의 인물과 닮아 보이면 쓰지 않습니다.** 같은 프롬프트로 다시 만듭니다.
- **별(✦) 표시가 나온 그림은 버립니다.** 지우거나 덧칠하거나 잘라 내지 않습니다. 눈에 보이지 않는 표식(SynthID)과 출처 정보는 그대로 둡니다.

## 배경: 단색으로 만들고, 지우는 건 Claude가

전투 그림은 투명 배경이어야 하는데, AI Studio에서 받은 파일은 JPEG일 수 있고 JPEG에는 투명이 없습니다. 그래서 몬스터 때처럼 **영웅마다 정해 둔 단색 배경**으로 만들고, 배경은 Claude가 지웁니다.

- 배경색은 영웅의 옷 색과 겹치지 않게 초록(`#00FF00`)이나 자홍(`#FF00FF`)으로 정해 두었습니다. 프롬프트 맨 끝 줄에 이미 들어 있습니다.
- 땅, 풀, 발밑 그림자처럼 배경에 닿는 것은 그리지 않게 해 두었습니다.
- 투명 배경과 PNG 출력 설정이 보이면 써도 됩니다. 그때는 맨 끝 줄(`Background: ...`)을 `Background: fully transparent.`로 바꿉니다.

## 설정

| 항목 | 값 |
| :--- | :--- |
| 모델 | Nano Banana 3 |
| 해상도 | 2K |
| 비율 | **3:4** (세로로 긴 그림. 없으면 1:1) |
| 대화 | 그림마다 **새 대화**에서 만듭니다 |
| 참고 그림 | 그림마다 **두 장**: ① 그 영웅의 컷인, ② `art_extra/monsters/bandit_archer.png`. 이 순서로 올립니다 |

## 만들고 모으기

1. **1번(카이엔)과 2번(세리아)만 먼저 만듭니다.** 하나는 초록 배경, 하나는 자홍 배경입니다. 오른쪽 아래에 별(✦) 표시가 없는지도 봅니다.
2. 두 장을 `c:\dev\game\v1\art_inbox\battlers\`에 **표의 파일 이름으로** 저장하고 Claude에게 알려 줍니다. Claude가 배경을 지워 전투에 넣어 보고, 크기와 화풍이 몬스터와 맞는지 알려 드립니다.
3. 괜찮으면 나머지 7장을 만들어 같은 폴더에 넣습니다. 마음에 들지 않으면 같은 프롬프트로 몇 번 더 만들어 고릅니다.
4. 프롬프트나 참고 그림을 바꿔 썼다면 어떻게 바꿨는지 메모해 둡니다. 출처 기록(`art_extra/CREDITS.md`)에 들어갑니다.

확장자는 png, jpg, webp 무엇이든 됩니다. 크기는 맞추지 않아도 됩니다.

| 순서 | 저장할 이름 | 이름 | 참고 그림 ① | 배경 |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `kaien` | 카이엔 (**먼저 만들 한 장**) | `art_extra/cutins/kaien.png` | 초록 |
| 2 | `seria` | 세리아 (**먼저 만들 한 장**) | `art_extra/cutins/seria.png` | 자홍 |
| 3 | `raven` | 레이븐 | `art_extra/cutins/raven.png` | 초록 |
| 4 | `aira` | 아이라 | `art_extra/cutins/aira.png` | 자홍 |
| 5 | `marco` | 마르코 | `art_extra/cutins/marco.png` | 자홍 |
| 6 | `ellen` | 엘렌 | `art_extra/cutins/ellen.png` | 자홍 |
| 7 | `bron` | 브론 | `art_extra/cutins/bron.png` | 초록 |
| 8 | `garret` | 가렛 | `art_extra/cutins/garret.png` | 초록 |
| 9 | `mongle` | 몽글이 | `art_extra/cutins/mongle.png` | 초록 |

**Claude가 하는 일.**
1. 받은 그림마다 별이 없는지 확대해 확인합니다.
2. 배경을 지우고 512×512 투명 PNG로 줄여 `art_extra/battlers/`에 넣습니다. 원본은 git에서 제외한 `art_inbox/`에 그대로 둡니다.
3. 전투에서 영웅을 이 그림으로 그립니다. 키는 지금 도트 영웅, 사람 모양 몬스터와 같습니다(몽글이는 슬라임 크기). 걷기, 공격, 피격, 쓰러짐은 움직임과 효과로 보여 줍니다.
4. 데스크톱과 휴대폰 크기에서 전투를 찍어 확인하고 출처 기록을 남깁니다.

---

## 프롬프트

각 칸을 통째로 복사해 붙여 넣습니다. 앞의 세 문단은 몽글이를 빼고 모두 같고, `Subject`와 `Background`만 다릅니다.

### 1. 카이엔 — `kaien` (초록 배경, 참고 그림 ① `art_extra/cutins/kaien.png`)

```
Two reference images are attached. The first shows this character's face, hair and outfit: keep them the same. The second shows the target art style and body proportions only: do not copy its character, pose, outfit or colors.

Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single hero, standing in a ready battle stance and facing toward the right side of the image, seen in three-quarter view from slightly above. Natural, slightly stylized proportions, about five and a half heads tall. The whole body and weapon fit inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other characters, and no effects floating away from the body.

Subject: Kaien, a young knight of the royal border guard. Spiky crimson-red hair, warm brown eyes, a determined face. Steel shoulder armor and steel greaves over a dark navy tunic with thin gold trim, a long red scarf trailing behind him, a brown leather strap across the chest, and brown boots. He holds a steel longsword forward and low in his right hand, ready to strike, and a faint crimson mark glows on the back of that hand.

Background: a perfectly flat, solid pure green (#00FF00) background with no gradient, texture or lighting.
```

### 2. 세리아 — `seria` (자홍 배경, 참고 그림 ① `art_extra/cutins/seria.png`)

```
Two reference images are attached. The first shows this character's face, hair and outfit: keep them the same. The second shows the target art style and body proportions only: do not copy its character, pose, outfit or colors.

Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single hero, standing in a ready battle stance and facing toward the right side of the image, seen in three-quarter view from slightly above. Natural, slightly stylized proportions, about five and a half heads tall. The whole body and weapon fit inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other characters, and no effects floating away from the body.

Subject: Seria, a young priestess who speaks with spirits of light. Long straight golden-blonde hair with one braid falling over her shoulder, soft green eyes, a calm and gentle face. A long white priestess robe with a high collar and gold embroidery, a red jewel brooch at the chest, and white shoes. She holds a tall golden cleric staff topped with a sun-shaped ring upright beside her with both hands.

Background: a perfectly flat, solid pure magenta (#FF00FF) background with no gradient, texture or lighting.
```

### 3. 레이븐 — `raven` (초록 배경, 참고 그림 ① `art_extra/cutins/raven.png`)

```
Two reference images are attached. The first shows this character's face, hair and outfit: keep them the same. The second shows the target art style and body proportions only: do not copy its character, pose, outfit or colors.

Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single hero, standing in a ready battle stance and facing toward the right side of the image, seen in three-quarter view from slightly above. Natural, slightly stylized proportions, about five and a half heads tall. The whole body and weapon fit inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other characters, and no effects floating away from the body.

Subject: Raven, a free-spirited young mercenary archer. Messy silver-white hair, sharp blue-violet eyes, a sly half smile. A dark purple long coat with gold trim and a high open collar over a black shirt, a brown leather strap across the chest, dark trousers and boots, and a quiver of arrows on his back. He holds a recurve bow low in his left hand with an arrow ready in his right hand.

Background: a perfectly flat, solid pure green (#00FF00) background with no gradient, texture or lighting.
```

### 4. 아이라 — `aira` (자홍 배경, 참고 그림 ① `art_extra/cutins/aira.png`)

```
Two reference images are attached. The first shows this character's face, hair and outfit: keep them the same. The second shows the target art style and body proportions only: do not copy its character, pose, outfit or colors.

Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single hero, standing in a ready battle stance and facing toward the right side of the image, seen in three-quarter view from slightly above. Natural, slightly stylized proportions, about five and a half heads tall. The whole body and weapon fit inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other characters, and no effects floating away from the body.

Subject: Aira, a cheerful young elemental mage from a forest of wind spirits. Short brown bob hair with a green feather ornament on one side, bright brown eyes, a lively confident smile. A green hooded tunic with a brown leather shoulder guard, a leather strap across the chest, short brown boots. She holds an open spellbook in her left hand and raises her right hand toward the right, ready to cast, with no magic effects drawn.

Background: a perfectly flat, solid pure magenta (#FF00FF) background with no gradient, texture or lighting.
```

### 5. 마르코 — `marco` (자홍 배경, 참고 그림 ① `art_extra/cutins/marco.png`)

```
Two reference images are attached. The first shows this character's face, hair and outfit: keep them the same. The second shows the target art style and body proportions only: do not copy its character, pose, outfit or colors.

Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single hero, standing in a ready battle stance and facing toward the right side of the image, seen in three-quarter view from slightly above. Natural, slightly stylized proportions, about five and a half heads tall. The whole body and weapon fit inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other characters, and no effects floating away from the body.

Subject: Marco, a young guard of a small frontier town who fights as a spear-and-shield defender. Short brown hair with bangs under a round steel helmet with its visor raised, honest brown eyes, an earnest and brave expression. Steel plate armor with brown leather straps, a blue scarf around the neck, and steel boots. He braces behind a steel kite shield held forward on his left arm, with a long spear held upright in his right hand.

Background: a perfectly flat, solid pure magenta (#FF00FF) background with no gradient, texture or lighting.
```

### 6. 엘렌 — `ellen` (자홍 배경, 참고 그림 ① `art_extra/cutins/ellen.png`)

```
Two reference images are attached. The first shows this character's face, hair and outfit: keep them the same. The second shows the target art style and body proportions only: do not copy its character, pose, outfit or colors.

Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single hero, standing in a ready battle stance and facing toward the right side of the image, seen in three-quarter view from slightly above. Natural, slightly stylized proportions, about five and a half heads tall. The whole body and weapon fit inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other characters, and no effects floating away from the body.

Subject: Ellen, a cheerful wandering bard. Wavy shoulder-length reddish-brown hair, bright amber-brown eyes, a warm open smile. A green hat with a white feather, an olive-green hooded capelet over a green laced tunic and a cream shirt, brown leggings and soft boots. She holds a small carved wooden harp against her side with one arm, her other hand resting on the strings.

Background: a perfectly flat, solid pure magenta (#FF00FF) background with no gradient, texture or lighting.
```

### 7. 브론 — `bron` (초록 배경, 참고 그림 ① `art_extra/cutins/bron.png`)

```
Two reference images are attached. The first shows this character's face, hair and outfit: keep them the same. The second shows the target art style and body proportions only: do not copy its character, pose, outfit or colors.

Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single hero, standing in a ready battle stance and facing toward the right side of the image, seen in three-quarter view from slightly above. Natural, slightly stylized proportions, about five and a half heads tall. The whole body and weapon fit inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other characters, and no effects floating away from the body.

Subject: Bron, a sturdy, broad-shouldered town blacksmith in his late twenties. Short spiky black hair held back by an off-white cloth headband, thick eyebrows, a confident grin, and a soot smudge on one cheek. A cream work shirt with rolled-up sleeves under a heavy brown leather apron, dark trousers and heavy boots. He rests a massive iron forge hammer on his right shoulder, gripping the long handle with both hands.

Background: a perfectly flat, solid pure green (#00FF00) background with no gradient, texture or lighting.
```

### 8. 가렛 — `garret` (초록 배경, 참고 그림 ① `art_extra/cutins/garret.png`)

```
Two reference images are attached. The first shows this character's face, hair and outfit: keep them the same. The second shows the target art style and body proportions only: do not copy its character, pose, outfit or colors.

Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single hero, standing in a ready battle stance and facing toward the right side of the image, seen in three-quarter view from slightly above. Natural, slightly stylized proportions, about five and a half heads tall. The whole body and weapon fit inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other characters, and no effects floating away from the body.

Subject: Garret, a one-eyed rogue in his early thirties with a sly charm. Messy dark-brown hair under a red bandana knotted at the side, a black eyepatch over his left eye with a small scar through the eyebrow, light stubble, and a crooked smirk. A worn, patched brown leather coat with a raised collar over a dark shirt, dark trousers and soft boots. He crouches slightly forward, holding a curved steel dagger in a reverse grip in his right hand.

Background: a perfectly flat, solid pure green (#00FF00) background with no gradient, texture or lighting.
```

### 9. 몽글이 — `mongle` (초록 배경, 참고 그림 ① `art_extra/cutins/mongle.png`)

몽글이는 슬라임이라 세 번째 문단이 다릅니다.

```
Two reference images are attached. The first shows this character's face, colors and crown: keep them the same. The second shows the target art style only: do not copy its character, pose, outfit or colors.

Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single small slime creature, sitting on the ground in a ready, bouncy stance and facing toward the right side of the image, seen in three-quarter view from slightly above. The whole body fits inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under it, no scenery, no other characters, and no effects floating away from the body.

Subject: Mongle, a friendly round slime of glossy rosy-pink gelatin with a soft highlight on top, round dark eyes and a delighted open smile, wearing a tiny antique-gold crown tilted on its head. Cute and brave.

Background: a perfectly flat, solid pure green (#00FF00) background with no gradient, texture or lighting.
```
