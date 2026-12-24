# 그림 주문서: 캐릭터·몬스터·소품 시트 11장 (Google AI Studio용)

> **완료 (2026-12-23).** 11장을 모두 받아 별이 없는 것을 확인하고 `assets/sheets/`의 같은 이름 파일을 바꿨습니다. 옛 파일 11개는 `art_inbox/provenance/originals_replaced/`에 있고, 출처는 `art_extra/CREDITS.md`의 "`assets/`에서 바꾼 원화" 절에 적었습니다. 넣으면서 두 가지를 고쳤습니다.
> - 그림 안에 갇힌 흰 배경(활 안쪽, 지팡이 고리 안, 팔과 몸 사이)은 가장자리에서 이어지지 않아 남았습니다. 그래서 잘라 내는 도구(`tools/extract_sprites.py`)가 거의 순백이고 윤곽선에 닿은 덩어리도 지우게 했습니다. 눈의 흰자처럼 작은 곳과 회색 음영이 든 흰 옷·대리석은 남깁니다.
> - 8번의 암흑술사는 오른쪽을 보고 있어서, 굽는 도구가 이 칸만 좌우를 뒤집어 씁니다.

Google AI Studio에서 직접 그림을 만들 때 보는 안내서입니다. 아래 프롬프트를 복사해 붙여 넣고, 받은 그림을 한 폴더에 모아 두면 됩니다. 크기 맞추기, 별 확인, 잘라 내기, 게임에 넣기는 Claude가 합니다. 방법은 [주인공 주문서](ART_ORDER_HEROES.md)와 거의 같고, **1번을 먼저 Claude에게 보내 시험하는 단계**가 하나 더 있습니다.

## 왜 다시 만드나

`assets/sheets/`의 시트 11장은 2026-12-16~17에 생성 도구로 만든 그림입니다. 그때 지시문에 기존 상용 게임 이름이 화풍 참고로 들어 있었습니다(`UPGRADE_V9.md` 6절). 초상화, 전투 배경, 타이틀에 이어, 남은 이 11장을 게임 이름 없는 지시문으로 새로 만들어 바꿉니다.

시트 한 장은 네 칸으로 나뉘고, 게임이 칸마다 그림을 잘라 씁니다. 마을과 들판을 걷는 인물, 전투에 나오는 동료와 적, 마을의 나무, 분수, 술통이 모두 여기서 나옵니다. 색만 바꿔 만드는 주민과 몬스터 42가지도 이 그림이 바탕입니다.

## 꼭 지킬 것

- **프롬프트에 아무것도 더하지 않습니다.** 특히 게임, 회사, 작가 이름이나 "○○풍" 같은 말을 넣지 않습니다.
- **옛 그림을 참고 그림으로 올리지 않습니다.** `assets/sheets/`, `assets/portraits/`, `assets/battle_*.png`는 모두 해당합니다. 올리면 새 그림이 옛 그림에서 파생된 것이 됩니다.
- **참고 그림은 1~4번에만, 표에 적은 컷인 하나를 씁니다.** `art_extra/cutins/`의 컷인은 게임 이름 없는 지시문으로 그린 그림이라 써도 됩니다. 주인공의 머리, 옷, 무기를 컷인과 맞추려는 것입니다. 5~11번은 참고 그림 없이 만듭니다.
- **다른 게임의 인물이나 몬스터와 닮아 보이면 쓰지 않습니다.** 같은 프롬프트로 다시 만듭니다.
- **별(✦) 표시가 나온 그림은 버립니다.** 지우거나 덧칠하거나 잘라 내지 않습니다. 별은 오른쪽 아래에 붙으므로, 시트에서는 오른쪽 아래 칸의 그림과 겹칠 수 있습니다. 결제가 켜진 API 키를 쓰면 별이 붙지 않는다는 보고가 많습니다([지난 주문서](ART_REORDER.md)와 같습니다). 눈에 보이지 않는 표식(SynthID)과 출처 정보는 그대로 둡니다.

## 설정

| 항목 | 값 |
| :--- | :--- |
| 모델 | Nano Banana 3 (지난번과 같게) |
| 해상도 | 2K |
| 비율 | 11장 모두 **1:1** |
| 대화 | 그림마다 **새 대화**에서 만듭니다 |
| 참고 그림 | 1~4번은 표의 컷인 하나를 올립니다. 5~11번은 올리지 않습니다 |

## 만들고 모으기

1. 1번(카이엔)을 먼저 만듭니다. 오른쪽 아래를 확대해 별이 없는지 봅니다. 별이 있으면 나머지를 만들지 말고 Claude에게 알려 주세요.
2. 1번을 `c:\dev\game\v1\art_inbox\sheets\kaien.png`로 저장하고 Claude에게 알려 줍니다. Claude가 게임 파일은 건드리지 않고 게임과 같은 방법으로 잘라 내어, 배경이 깨끗이 지워지고 네 칸이 제대로 나뉘는지 시험합니다. 결과에 따라 프롬프트를 고칠 수 있습니다.
3. 시험이 끝나면 나머지 10장을 만듭니다. 마음에 들지 않으면 같은 프롬프트로 몇 번 더 만들어 고릅니다.
4. 고를 때 아래를 봅니다. 하나라도 어긋나면 다시 만듭니다.
   - 칸이 네 개이고, 칸마다 하나씩, 표에 적은 자리에 들어 있습니다.
   - 배경이 순수한 흰색입니다. 바닥, 그림자, 칸을 나누는 선, 글자가 없습니다.
   - 그림이 칸 가장자리에 닿거나 옆 칸으로 넘어가지 않습니다.
   - 1~4번은 네 칸이 모두 같은 인물(같은 머리, 옷, 색)이고, 칸마다 정한 방향을 봅니다.
5. 고른 그림을 `c:\dev\game\v1\art_inbox\sheets\` 폴더에 **표의 파일 이름으로** 저장합니다. 확장자는 png, jpg, webp 무엇이든 됩니다. 크기는 맞추지 않아도 됩니다.
6. 프롬프트나 참고 그림을 바꿔 썼다면 어떻게 바꿨는지 메모해 둡니다. 출처 기록에 들어갑니다.
7. Claude에게 "art_inbox/sheets에 넣었다"고 알려 줍니다.

| 순서 | 저장할 이름 | 올릴 참고 그림 | 내용 |
| :--- | :--- | :--- | :--- |
| 1 | `kaien.png` | `art_extra/cutins/kaien.png` | 카이엔의 네 모습 (**먼저 만들 한 장**) |
| 2 | `seria.png` | `art_extra/cutins/seria.png` | 세리아의 네 모습 |
| 3 | `raven.png` | `art_extra/cutins/raven.png` | 레이븐의 네 모습 |
| 4 | `aira.png` | `art_extra/cutins/aira.png` | 아이라의 네 모습 |
| 5 | `npcs_1.png` | 없음 | 길드장 그레그, 대장장이 브론, 도구상 마리나, 사제 알렌 |
| 6 | `npcs_2.png` | 없음 | 경비대원 마르코, 소녀 리나, 음유시인 엘렌, 루미나 여신상 |
| 7 | `monsters_1.png` | 없음 | 푸른 슬라임, 바람 늑대, 붉은 송곳니 척후, 고블린 약탈자 |
| 8 | `monsters_2.png` | 없음 | 오염된 숲정령, 잿빛 해골기사, 성흔교단 암흑술사, 석상 가고일 |
| 9 | `bosses.png` | 없음 | 슬라임 우두머리, 카르곤, 엘더브랜치, 대사교 발렌 |
| 10 | `props.png` | 없음 | 나무, 분수, 가게 계산대, 술통 |
| 11 | `courtyard_props.png` | 없음 | 꽃 화단, 술통, 가게 계산대, 룬 석단 |

**Claude가 하는 일.**
1. 받은 그림마다 별이 없는지 확대해 확인합니다.
2. 512×512로 줄입니다. 지금 시트와 같은 크기입니다.
3. 게임과 같은 방법으로 44칸을 잘라 내어, 배경이 남거나 그림이 잘린 칸이 없는지 봅니다.
4. `assets/sheets/`의 같은 이름 파일 11개를 바꿉니다. 옛 파일은 git에서 제외한 `art_inbox/provenance/originals_replaced/`로 옮겨 보관합니다.
5. 번들을 다시 만들고 화면에서 확인한 뒤 출처 기록을 남깁니다. 다음을 봅니다.
   - 마을과 들판에서 걷는 주인공(네 방향)과 주민
   - 전투의 주인공과 동료(서 있기, 공격), 적 12종, 몬스터 전투 초상화
   - 색만 바꿔 만든 주민과 몬스터 42가지
   - 마을의 나무, 분수, 화단, 술통, 계산대, 꺼지고 켜진 룬 석단

## 알아 둘 것

- **칸마다 쓰이는 곳.** 칸의 자리는 왼쪽 위, 오른쪽 위, 왼쪽 아래, 오른쪽 아래 순서입니다.

  | 시트 | 왼쪽 위 | 오른쪽 위 | 왼쪽 아래 | 오른쪽 아래 |
  | :--- | :--- | :--- | :--- | :--- |
  | 주인공 4장 | 앞모습 (아래로 걸을 때) | 뒷모습 (위로 걸을 때) | 오른쪽 모습 (옆으로 걸을 때, 전투에서 서 있을 때) | 오른쪽을 보는 공격 자세 |
  | `npcs_1` | 그레그 | 브론 (동료) | 마리나 | 알렌 |
  | `npcs_2` | 마르코 (동료) | 리나 | 엘렌 (동료) | 여신상 |
  | `monsters_1` | 푸른 슬라임 | 바람 늑대 | 척후 (동료 가렛) | 고블린 약탈자 |
  | `monsters_2` | 오염된 숲정령 | 해골기사 | 암흑술사 | 석상 가고일 |
  | `bosses` | 슬라임 우두머리 | 카르곤 | 엘더브랜치 | 발렌 |
  | `props` | 마을 나무 | 광장 분수 | 계산대 (예비) | 술통 (예비) |
  | `courtyard_props` | 꽃 화단 | 술통 | 계산대 | 룬 석단 (조사하는 스위치) |

  `props`의 아래 두 칸은 `courtyard_props`를 못 읽을 때만 쓰는 예비 그림입니다.
- **게임이 직접 만드는 것이 있습니다.** 그래서 그림에는 그림자와 효과를 넣지 않습니다.
  - 게임이 만드는 것: 걷는 동작, 발밑 그림자, 전투 효과, 발렌 2단계의 붉은 기운, 룬 석단이 꺼진 모습
  - 왼쪽 모습은 오른쪽 모습을 뒤집어 만듭니다.
  - 주민과 몬스터는 한 모습만 그리고, 게임이 뒤집거나 뒷모습을 만들어 네 방향으로 씁니다. 그래서 주민은 앞을, 몬스터는 왼쪽을 보게 그립니다(적은 전투 화면 오른쪽에서 왼쪽을 봅니다).
- **흰 배경은 그림 바깥에서부터 지웁니다.** 윤곽선이 끊긴 곳이 있으면 흰 옷(세리아, 알렌), 대리석 여신상, 해골의 뼈가 배경과 함께 지워질 수 있습니다. 그래서 프롬프트에 "윤곽선이 그림을 빈틈없이 둘러싼다"고 적었습니다.
- **칸 안의 크기는 맞추지 않아도 됩니다.** 게임이 칸마다 그림을 정해진 틀에 꽉 차게 늘리거나 줄입니다. 대신 옆으로 너무 넓은 자세는 작아 보이므로, 공격 자세는 무기가 조금 나가는 정도로 짧게 했습니다.
- **색을 바꿔 쓰는 그림이 많습니다.** 게임이 색만 바꿔 다른 주민 21가지와 몬스터 21가지를 만듭니다(그림자 기사는 카이엔, 서리 해골은 해골기사, 빵집 주인은 마리나에서 나오는 식). 주민은 살갗과 가죽 색을 두고 옷 색만 바꾸므로, 옷은 살갗과 뚜렷이 다른 색으로 정했습니다.
- **한 그림을 여럿이 씁니다.**
  - 척후 칸은 적 "붉은 송곳니 척후"이면서 동료 가렛의 그림입니다. 그래서 가렛의 모습(붉은 두건, 안대)으로 그립니다.
  - 알렌 칸은 게임이 옷을 초록으로 바꿔 장로 하워드로도 씁니다.
- **새 초상화를 따릅니다.** 옛 시트와 달라지는 곳이 있습니다.
  - 레이븐은 보라색 긴 코트를 입습니다.
  - 아이라는 단발이고, 지팡이 대신 마법서를 듭니다.
  - 엘렌은 여성 음유시인입니다.
  - 발렌은 투구 쓴 기사가 아니라 갑옷 위에 사제복을 입은 대사교입니다.
- **슬라임은 둥근 반구 모양으로 정했습니다.** 위가 뾰족한 물방울 모양은 유명한 게임의 슬라임과 닮아 보여서 피했습니다. 슬라임 우두머리의 왕관도 머리 위에 얹지 않고 몸속에 반쯤 잠기게 했습니다.

---

## 프롬프트

각 칸을 통째로 복사해 붙여 넣습니다. 첫 두 문단(화풍, 칸 나누기)은 11장 모두 글자까지 같아서, 새 시트끼리 그림체가 맞습니다.

### 1. 카이엔 — `kaien.png` (1:1, 참고 그림: `art_extra/cutins/kaien.png`)

```
Use the attached image only as a reference for this character's face, hair, outfit, weapon and colors. Draw new pixel-art sprites; do not copy the pose, the painting style or the background of the attached image.

Original pixel art for a fantasy role-playing game. Detailed retro pixel-art sprites like those of mid-1990s console role-playing games: clearly visible square pixels, a crisp dark outline that fully encloses every figure with no gaps, a limited but rich color palette with two to three steps of shading, and light from the upper left. Bold, simple shapes that stay readable when shown very small. No text, letters, numbers, labels, signature, logo, watermark, frame or border anywhere in the image.

A sprite sheet: a 2 by 2 grid of four equal square cells, with one subject in each cell. The whole background is plain flat pure white, with no gradient, floor, ground shadow, cast shadow, grid lines or dividers. Each subject is centered in its own cell and stays completely inside it, with clear white space on every side; nothing touches or crosses into a neighboring cell or the edge of the image.

All four cells show the same character at the same size: Kaien, full body from head to feet, in short, cute proportions about three heads tall. Kaien is a young knight of the royal border guard: spiky crimson-red hair, warm brown eyes, steel shoulder armor over a dark navy tunic with thin gold trim, a long red scarf around the neck, a brown leather strap across the chest, a brown belt, dark trousers, brown boots and a steel longsword.
Top left: standing and facing the viewer, arms relaxed, the sword in a scabbard at his hip.
Top right: standing, seen from directly behind; the ends of the red scarf hang down his back.
Bottom left: standing in side view, facing right, the sword in its scabbard.
Bottom right: attack pose facing right, stepping forward and swinging the longsword out to the right. Keep the pose compact, with the blade reaching only a little past his body. No motion lines or effects.
```

### 2. 세리아 — `seria.png` (1:1, 참고 그림: `art_extra/cutins/seria.png`)

```
Use the attached image only as a reference for this character's face, hair, outfit, weapon and colors. Draw new pixel-art sprites; do not copy the pose, the painting style or the background of the attached image.

Original pixel art for a fantasy role-playing game. Detailed retro pixel-art sprites like those of mid-1990s console role-playing games: clearly visible square pixels, a crisp dark outline that fully encloses every figure with no gaps, a limited but rich color palette with two to three steps of shading, and light from the upper left. Bold, simple shapes that stay readable when shown very small. No text, letters, numbers, labels, signature, logo, watermark, frame or border anywhere in the image.

A sprite sheet: a 2 by 2 grid of four equal square cells, with one subject in each cell. The whole background is plain flat pure white, with no gradient, floor, ground shadow, cast shadow, grid lines or dividers. Each subject is centered in its own cell and stays completely inside it, with clear white space on every side; nothing touches or crosses into a neighboring cell or the edge of the image.

All four cells show the same character at the same size: Seria, full body from head to feet, in short, cute proportions about three heads tall. Seria is a young priestess who speaks with spirits of light: long straight golden-blonde hair with one braid, soft green eyes, a long white priestess robe with a high collar and gold embroidery, a red jewel brooch at the chest, light brown shoes, and a tall golden staff topped with a sun-shaped ring. Her white robe has a darker outline and soft grey-beige shading so it does not blend into the white background.
Top left: standing and facing the viewer, holding the staff upright at her side.
Top right: standing, seen from directly behind; her long hair and braid hang down her back.
Bottom left: standing in side view, facing right, holding the staff.
Bottom right: casting pose facing right, holding the staff forward with both hands as if calling down a healing light. Keep the pose compact. No glow, sparkles or effects.
```

### 3. 레이븐 — `raven.png` (1:1, 참고 그림: `art_extra/cutins/raven.png`)

```
Use the attached image only as a reference for this character's face, hair, outfit, weapon and colors. Draw new pixel-art sprites; do not copy the pose, the painting style or the background of the attached image.

Original pixel art for a fantasy role-playing game. Detailed retro pixel-art sprites like those of mid-1990s console role-playing games: clearly visible square pixels, a crisp dark outline that fully encloses every figure with no gaps, a limited but rich color palette with two to three steps of shading, and light from the upper left. Bold, simple shapes that stay readable when shown very small. No text, letters, numbers, labels, signature, logo, watermark, frame or border anywhere in the image.

A sprite sheet: a 2 by 2 grid of four equal square cells, with one subject in each cell. The whole background is plain flat pure white, with no gradient, floor, ground shadow, cast shadow, grid lines or dividers. Each subject is centered in its own cell and stays completely inside it, with clear white space on every side; nothing touches or crosses into a neighboring cell or the edge of the image.

All four cells show the same character at the same size: Raven, full body from head to feet, in short, cute proportions about three heads tall. Raven is a free-spirited young mercenary archer: messy silver-white hair, sharp blue-violet eyes, a dark purple long coat with gold trim and a high open collar over a black shirt, a brown leather strap across the chest, brown leather gloves, dark trousers, brown boots, a quiver of arrows on his back and a wooden longbow.
Top left: standing and facing the viewer, the bow held low in one hand.
Top right: standing, seen from directly behind; the quiver of arrows shows on his back.
Bottom left: standing in side view, facing right, the bow held low.
Bottom right: attack pose facing right, drawing the bow with an arrow pointing to the right. Keep the pose compact. No motion lines or effects.
```

### 4. 아이라 — `aira.png` (1:1, 참고 그림: `art_extra/cutins/aira.png`)

```
Use the attached image only as a reference for this character's face, hair, outfit, spellbook and colors. Draw new pixel-art sprites; do not copy the pose, the painting style or the background of the attached image.

Original pixel art for a fantasy role-playing game. Detailed retro pixel-art sprites like those of mid-1990s console role-playing games: clearly visible square pixels, a crisp dark outline that fully encloses every figure with no gaps, a limited but rich color palette with two to three steps of shading, and light from the upper left. Bold, simple shapes that stay readable when shown very small. No text, letters, numbers, labels, signature, logo, watermark, frame or border anywhere in the image.

A sprite sheet: a 2 by 2 grid of four equal square cells, with one subject in each cell. The whole background is plain flat pure white, with no gradient, floor, ground shadow, cast shadow, grid lines or dividers. Each subject is centered in its own cell and stays completely inside it, with clear white space on every side; nothing touches or crosses into a neighboring cell or the edge of the image.

All four cells show the same character at the same size: Aira, full body from head to feet, in short, cute proportions about three heads tall. Aira is a cheerful young elemental mage from a forest of wind spirits: short brown bob hair with a green feather ornament on one side, bright brown eyes, a green hooded tunic with a brown leather shoulder guard and a leather strap across the chest, a brown belt with a small pouch, dark brown leggings, brown boots, and a brown leather-bound spellbook.
Top left: standing and facing the viewer, holding the closed spellbook against her side.
Top right: standing, seen from directly behind; the hood of her tunic shows on her back.
Bottom left: standing in side view, facing right, holding the spellbook.
Bottom right: casting pose facing right, holding the open spellbook in one hand and stretching the other hand out to the right, with a small swirl of green wind at her palm. Keep the pose compact.
```

### 5. 마을 사람 1 — `npcs_1.png` (1:1, 참고 그림 없음)

```
Original pixel art for a fantasy role-playing game. Detailed retro pixel-art sprites like those of mid-1990s console role-playing games: clearly visible square pixels, a crisp dark outline that fully encloses every figure with no gaps, a limited but rich color palette with two to three steps of shading, and light from the upper left. Bold, simple shapes that stay readable when shown very small. No text, letters, numbers, labels, signature, logo, watermark, frame or border anywhere in the image.

A sprite sheet: a 2 by 2 grid of four equal square cells, with one subject in each cell. The whole background is plain flat pure white, with no gradient, floor, ground shadow, cast shadow, grid lines or dividers. Each subject is centered in its own cell and stays completely inside it, with clear white space on every side; nothing touches or crosses into a neighboring cell or the edge of the image.

Four different people of a frontier town, one in each cell, full body from head to feet, in short, cute proportions about three heads tall, each standing and facing the viewer in a relaxed pose.
Top left: Greg, the master of the adventurers' guild, a sturdy man in his early fifties with swept-back grey-brown hair and a short full beard, a crimson long coat with a high collar and gold trim over a dark vest, dark trousers and brown boots.
Top right: Bron, a young blacksmith with short spiky black hair held back by an off-white cloth headband, a cream work shirt with rolled-up sleeves, a heavy brown leather apron, dark trousers, brown boots, and a smithing hammer in one hand.
Bottom left: Marina, a young shopkeeper with long chestnut-brown hair in a loose braid over one shoulder, a green dress with rolled-up sleeves, a cream apron and brown shoes.
Bottom right: Allen, an elderly priest with short, neatly combed grey-white hair, clean-shaven, a long white priest's robe with a high collar and gold bands down the front, hands folded in front. His white robe has a darker outline and soft grey-beige shading so it does not blend into the white background.
```

### 6. 마을 사람 2 — `npcs_2.png` (1:1, 참고 그림 없음)

```
Original pixel art for a fantasy role-playing game. Detailed retro pixel-art sprites like those of mid-1990s console role-playing games: clearly visible square pixels, a crisp dark outline that fully encloses every figure with no gaps, a limited but rich color palette with two to three steps of shading, and light from the upper left. Bold, simple shapes that stay readable when shown very small. No text, letters, numbers, labels, signature, logo, watermark, frame or border anywhere in the image.

A sprite sheet: a 2 by 2 grid of four equal square cells, with one subject in each cell. The whole background is plain flat pure white, with no gradient, floor, ground shadow, cast shadow, grid lines or dividers. Each subject is centered in its own cell and stays completely inside it, with clear white space on every side; nothing touches or crosses into a neighboring cell or the edge of the image.

Three people of a frontier town and one statue, one in each cell. The people are full body from head to feet, in short, cute proportions about three heads tall, each standing and facing the viewer.
Top left: Marco, a young town guard with short brown hair under a round steel helmet with the visor raised, steel plate armor with brown leather straps, a blue scarf around the neck, a tall spear held upright in one hand and a small round shield on the other arm.
Top right: Lina, a village girl of about ten with brown hair in two braids tied with small ribbons, a simple blue dress with a white collar and brown shoes, holding a small yellow wildflower in both hands.
Bottom left: Ellen, a cheerful young woman who is a wandering bard, with wavy shoulder-length reddish-brown hair, a green hat with a white feather, an olive-green hooded capelet over a green laced tunic and a cream shirt, brown boots, holding a wooden lute.
Bottom right: a white marble statue of Lumina, the goddess of light, standing on a square stone pedestal and facing the viewer: a serene young woman with closed eyes, long wavy hair, a thin circlet with a small sun emblem, a simple draped robe, and hands clasped at her chest. Polished white marble with soft blue-grey shading and a darker grey outline so it does not blend into the white background. No wings.
```

### 7. 몬스터 1 — `monsters_1.png` (1:1, 참고 그림 없음)

```
Original pixel art for a fantasy role-playing game. Detailed retro pixel-art sprites like those of mid-1990s console role-playing games: clearly visible square pixels, a crisp dark outline that fully encloses every figure with no gaps, a limited but rich color palette with two to three steps of shading, and light from the upper left. Bold, simple shapes that stay readable when shown very small. No text, letters, numbers, labels, signature, logo, watermark, frame or border anywhere in the image.

A sprite sheet: a 2 by 2 grid of four equal square cells, with one subject in each cell. The whole background is plain flat pure white, with no gradient, floor, ground shadow, cast shadow, grid lines or dividers. Each subject is centered in its own cell and stays completely inside it, with clear white space on every side; nothing touches or crosses into a neighboring cell or the edge of the image.

Four different enemies for battles in grassland and forest, one in each cell, full body, each turned toward the left in a three-quarter view and ready to fight. No motion lines or effects.
Top left: a small blue slime, a round translucent sky-blue jelly blob shaped like a low dome, wider than tall, with a flat bottom and a smooth rounded top with no point or tip, two simple dark oval eyes, a few tiny bubbles inside and a glossy highlight.
Top right: a wild wind wolf, lean and long-legged, with grey fur and pale blue-grey streaks along its back and tail, head low and snarling.
Bottom left: a rogue of a bandit gang, a man with messy dark-brown hair under a red bandana knotted at the side, a black eyepatch, light stubble, a worn and patched brown leather coat over a dark shirt, dark trousers and brown boots, crouching low with a short dagger held forward.
Bottom right: a goblin raider with green skin, long pointed ears and a hunched wiry body, ragged brown leather clothes, a wooden club raised in one hand and a round wooden shield in the other.
```

### 8. 몬스터 2 — `monsters_2.png` (1:1, 참고 그림 없음)

```
Original pixel art for a fantasy role-playing game. Detailed retro pixel-art sprites like those of mid-1990s console role-playing games: clearly visible square pixels, a crisp dark outline that fully encloses every figure with no gaps, a limited but rich color palette with two to three steps of shading, and light from the upper left. Bold, simple shapes that stay readable when shown very small. No text, letters, numbers, labels, signature, logo, watermark, frame or border anywhere in the image.

A sprite sheet: a 2 by 2 grid of four equal square cells, with one subject in each cell. The whole background is plain flat pure white, with no gradient, floor, ground shadow, cast shadow, grid lines or dividers. Each subject is centered in its own cell and stays completely inside it, with clear white space on every side; nothing touches or crosses into a neighboring cell or the edge of the image.

Four different enemies for battles in a forest and in ancient ruins, one in each cell, full body, each turned toward the left in a three-quarter view and ready to fight. No motion lines or effects.
Top left: a small corrupted forest spirit, a walking young tree with a face in its brown bark trunk and glowing yellow eyes, twig-like claw hands, root feet, and a bushy crown of green leaves with a few dark, sickly patches.
Top right: an ash-grey skeleton knight with grey bones, a dented iron helmet, rusty armor pieces on the chest and shoulders, a torn dark red cloth at the waist, a notched sword in one hand and a round iron shield in the other. The bones have a darker grey outline and shading so they do not blend into the white background.
Bottom left: a dark sorcerer of a fallen cult in a deep purple hooded robe with crimson trim, the face hidden in shadow except for two glowing violet eyes, a long staff topped with a pale crystal, one hand raised as if casting.
Bottom right: a grey stone gargoyle from ancient ruins with cracked stone skin, bat-like wings half spread, curved horns, sharp claws and a long tail, crouching on its hind legs.
```

### 9. 보스 — `bosses.png` (1:1, 참고 그림 없음)

```
Original pixel art for a fantasy role-playing game. Detailed retro pixel-art sprites like those of mid-1990s console role-playing games: clearly visible square pixels, a crisp dark outline that fully encloses every figure with no gaps, a limited but rich color palette with two to three steps of shading, and light from the upper left. Bold, simple shapes that stay readable when shown very small. No text, letters, numbers, labels, signature, logo, watermark, frame or border anywhere in the image.

A sprite sheet: a 2 by 2 grid of four equal square cells, with one subject in each cell. The whole background is plain flat pure white, with no gradient, floor, ground shadow, cast shadow, grid lines or dividers. Each subject is centered in its own cell and stays completely inside it, with clear white space on every side; nothing touches or crosses into a neighboring cell or the edge of the image.

Four different boss enemies, one in each cell, full body, each turned toward the left in a three-quarter view, powerful and menacing. Each boss fills most of its cell. No aura, glow, motion lines or effects around them.
Top left: a giant slime king, a huge round translucent deep-blue jelly blob, wider than tall, with a flat bottom and a smooth rounded top with no point or tip, fierce eyes, small bubbles inside, and an old golden crown sunk halfway into the top of its jelly.
Top right: Kargon, captain of the guards of a fallen cult, a tall armored man whose face is hidden by a closed black steel great helm with two short curved horns and a narrow visor slit, through which two crimson eyes glow faintly. Heavy black plate armor with spiked shoulder plates and tarnished crimson trim, a torn dark crimson cloak, a faded silver shield emblem with a deep scratch on one shoulder plate, and a large black greatsword.
Bottom left: Elderbranch, a huge ancient guardian tree corrupted by a dark power: a face in gnarled brown bark with glowing violet eyes and a wide cracked mouth, thick branch arms ending in claw-like twigs, legs of twisted roots, branches spreading from the top like a crown with a few green leaves among many withered ones, dark purple veins of corruption on the bark, and moss hanging from the jaw.
Bottom right: Valen, an archbishop who turned to a forbidden power, a tall man in his late forties with long silver-grey hair and faintly glowing crimson eyes, a high-collared black and crimson priestly vestment over dark plate armor, a gold-trimmed crimson stole, holding a tall black staff whose top ends in a crimson spear blade.
```

### 10. 마을 소품 — `props.png` (1:1, 참고 그림 없음)

```
Original pixel art for a fantasy role-playing game. Detailed retro pixel-art sprites like those of mid-1990s console role-playing games: clearly visible square pixels, a crisp dark outline that fully encloses every figure with no gaps, a limited but rich color palette with two to three steps of shading, and light from the upper left. Bold, simple shapes that stay readable when shown very small. No text, letters, numbers, labels, signature, logo, watermark, frame or border anywhere in the image.

A sprite sheet: a 2 by 2 grid of four equal square cells, with one subject in each cell. The whole background is plain flat pure white, with no gradient, floor, ground shadow, cast shadow, grid lines or dividers. Each subject is centered in its own cell and stays completely inside it, with clear white space on every side; nothing touches or crosses into a neighboring cell or the edge of the image.

Four objects for a peaceful town map, one in each cell, seen from a high three-quarter angle as on a top-down role-playing game map. No people or animals.
Top left: a round leafy tree with a full, bushy crown of green leaves and a short brown trunk.
Top right: a round stone plaza fountain with a carved stone rim, a shallow blue pool and a small spout of water rising from the center.
Bottom left: a simple wooden shop counter with an open ledger book and a small blue potion bottle on top.
Bottom right: an upright wooden barrel with dark iron hoops.
```

### 11. 마당 소품 — `courtyard_props.png` (1:1, 참고 그림 없음)

```
Original pixel art for a fantasy role-playing game. Detailed retro pixel-art sprites like those of mid-1990s console role-playing games: clearly visible square pixels, a crisp dark outline that fully encloses every figure with no gaps, a limited but rich color palette with two to three steps of shading, and light from the upper left. Bold, simple shapes that stay readable when shown very small. No text, letters, numbers, labels, signature, logo, watermark, frame or border anywhere in the image.

A sprite sheet: a 2 by 2 grid of four equal square cells, with one subject in each cell. The whole background is plain flat pure white, with no gradient, floor, ground shadow, cast shadow, grid lines or dividers. Each subject is centered in its own cell and stays completely inside it, with clear white space on every side; nothing touches or crosses into a neighboring cell or the edge of the image.

Four objects for a town courtyard map, one in each cell, seen from a high three-quarter angle as on a top-down role-playing game map. No people or animals.
Top left: a square raised flower bed built of cream stone blocks, filled with green bushes and small red and yellow flowers.
Top right: an upright wooden barrel with dark iron hoops.
Bottom left: a wooden shop counter with carved front panels, an open ledger book and an inkpot on top.
Bottom right: a carved grey stone pedestal with rune carvings on its sides, topped by a glowing cyan-green crystal orb.
```
