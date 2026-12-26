# 그림 주문서: 전투 지형·장애물 6장 + 슬라임 우두머리 1장 (Google AI Studio용)

Google AI Studio에서 직접 그림을 만들 때 보는 안내서입니다. 아래 프롬프트를 복사해 붙여 넣고, 받은 그림을 한 폴더에 모아 두면 됩니다. 크기 맞추기, 별 확인, 잘라 내기, 게임에 넣기는 Claude가 합니다. 방법은 [시트 주문서](ART_ORDER_SHEETS.md)와 같습니다. **1번을 먼저 Claude에게 보내 시험하는 단계**도 같습니다.

## 왜 만드나

두 번째 검토(`docs/review/round2/1_play.md`, `4_product.md`)가 두 가지를 짚었습니다.

- **전투 지형과 장애물이 배경과 따로 놉니다.** 전투 배경은 손으로 칠한 그림인데, 그 위의 지형은 코드가 네모와 선으로 그립니다.
  - 고지대는 벽돌 앞면이 붙은 네모 상자이고, 엄폐물은 회색 블록 몇 개입니다.
  - 물은 파란 타원, 수풀은 초록 줄무늬, 불타는 땅은 가는 불꽃 몇 줄입니다.
  - 바위, 덤불, 기둥, 나무상자, 술통 같은 장애물은 들판 지도용 작은 점 그림을 그대로 씁니다.

  이것들을 배경과 같은 그림체의 그림으로 바꿉니다. 성흔 문양은 빛나는 마법진이라 지금처럼 코드가 그립니다. 불길과 물결처럼 움직이는 부분도 새 그림 위에 코드가 더합니다.
- **슬라임 우두머리가 유명한 게임의 왕관 쓴 슬라임을 떠올리게 합니다.** 이름은 PR #18에서 바꿨지만, 그림은 아직 머리에 금관을 얹은 파란 슬라임입니다. 이 그림 하나가 전투, 들판, 도감, 행동 순서 칸에 모두 쓰이므로, 왕관 없는 새 모습으로 바꿉니다.

## 꼭 지킬 것

- **프롬프트에 아무것도 더하지 않습니다.** 특히 게임, 회사, 작가 이름이나 "○○풍" 같은 말을 넣지 않습니다.
- **참고 그림을 올리지 않습니다.** 옛 그림(`assets/` 안의 모든 그림)은 물론이고, 다른 그림도 올리지 않습니다. 그림체는 프롬프트의 화풍 문장으로 맞춥니다.
- **다른 게임의 그림과 닮아 보이면 쓰지 않습니다.** 같은 프롬프트로 다시 만듭니다. 7번에 왕관이나 모자, 투구가 나오면 그 그림도 버립니다.
- **별(✦) 표시가 나온 그림은 버립니다.** 지우거나 덧칠하거나 잘라 내지 않습니다. 별은 오른쪽 아래에 붙으므로 오른쪽 아래 칸의 그림과 겹칠 수 있습니다. 결제가 켜진 API 키를 쓰면 별이 붙지 않는다는 보고가 많습니다([지난 주문서](ART_REORDER.md)와 같습니다). 눈에 보이지 않는 표식(SynthID)과 출처 정보는 그대로 둡니다.

## 설정

| 항목 | 값 |
| :--- | :--- |
| 모델 | Nano Banana 3 (지난번과 같게) |
| 해상도 | 2K |
| 비율 | 7장 모두 **1:1** |
| 대화 | 그림마다 **새 대화**에서 만듭니다 |
| 참고 그림 | 올리지 않습니다 |

## 만들고 모으기

1. 1번(바람결 가도 지형)을 먼저 만듭니다. 오른쪽 아래를 확대해 별이 없는지 봅니다. 별이 있으면 나머지를 만들지 말고 Claude에게 알려 주세요.
2. 1번을 `c:\dev\game\v1\art_inbox\terrain\terrain_road.png`로 저장하고 Claude에게 알려 줍니다. Claude가 게임 파일은 건드리지 않고 잘라 내어 실제 전투 화면에 얹어 봅니다. 결과에 따라 프롬프트를 고칠 수 있습니다.
3. 시험이 끝나면 나머지 6장을 만듭니다. 마음에 들지 않으면 같은 프롬프트로 몇 번 더 만들어 고릅니다.
4. 고를 때 아래 "고를 때 볼 것"을 봅니다. 하나라도 어긋나면 다시 만듭니다.
5. 고른 그림을 `c:\dev\game\v1\art_inbox\terrain\` 폴더에 **표의 파일 이름으로** 저장합니다. 확장자는 png, jpg, webp 무엇이든 됩니다. 크기는 맞추지 않아도 됩니다.
6. 프롬프트를 바꿔 썼다면 어떻게 바꿨는지 메모해 둡니다. 출처 기록에 들어갑니다.
7. Claude에게 "art_inbox/terrain에 넣었다"고 알려 줍니다. 7번은 네 칸 가운데 마음에 드는 칸이 있으면 함께 알려 주세요.

| 순서 | 저장할 이름 | 내용 | 이 그림을 쓰는 전투 |
| :--- | :--- | :--- | :--- |
| 1 | `terrain_road.png` | 가도의 고지대, 엄폐물, 물웅덩이, 수풀 (**먼저 만들 한 장**, 받음) | 바람결 가도 |
| 2 | `terrain_woods.png` | 숲의 고지대, 엄폐물, 물웅덩이, 수풀 (받음) | 실피드 정령의 숲, 늪 |
| 3 | `terrain_ruins.png` | 유적의 고지대, 엄폐물, 물웅덩이, 수풀 (받음) | 잿빛 고대 유적, 은월 호수, 폐광, 지하 묘역, 시련의 탑 |
| 4 | `terrain_sanctum.png` | 성소의 고지대, 엄폐물, 물웅덩이, 수풀 (받음) | 잿빛 성소 |
| 5 | `obstacles.png` | 바위, 덤불, 부러진 돌기둥, 나무 그루터기 (받음) | 장애물이 있는 모든 전투 |
| 6 | `hazards.png` | 불타는 땅, 가시덤불, 나무상자, 술통 (받음) | 불타는 땅·가시덤불·상자가 있는 모든 전투 |
| 7 | `slime_leader.png` | 왕관 없는 슬라임 우두머리, 같은 적의 네 가지 모습 (받음, 오른쪽 위 칸을 고름) | 바람결 가도의 슬라임 무리 |

폐광, 은월 호수, 안개 늪, 시련의 탑은 세 번째 검토에서 빌려 쓴 조각이 어색하다는 지적을 받아, 전용 조각을 [두 번째 지형 주문서](ART_ORDER_TERRAIN2.md)로 따로 주문합니다.

**1번 시험 결과 (2026-12-25).** `terrain_road.jpg`(2048×2048)를 받아 실제 전투 화면에 얹어 봤습니다. 나머지 6장은 **프롬프트를 바꾸지 않고** 그대로 만들면 됩니다.
- 네 모서리에 별이 없고, 출처 기록(C2PA)이 남아 있습니다. 흰 배경은 깨끗이 지워지고, 안쪽의 흰 꽃과 물빛은 남았습니다.
- 조각이 주문보다 납작하게 나왔습니다(고지대 1.66:1, 물웅덩이 1.92:1, 수풀 1.81:1). 코드에서 세로로 1.15~1.45배 늘려 칸에 맞추면 그림이 상하지 않아, 다시 만들 필요는 없습니다.
- 수풀이 가도의 풀밭 바닥과 색이 비슷해 잘 보이지 않습니다. 코드에서 조금 진하게 하고 밑에 그늘을 깔아 구별되게 합니다.
- 은월 호수의 전투 바닥은 어두운 돌바닥이라, 풀과 흙으로 된 1번 조각이 어울리지 않았습니다. 호수는 회색 돌로 된 3번(유적) 조각을 씁니다.

**넣은 결과 (2026-12-25).** 7장을 모두 받아 게임에 넣었습니다(모두 2048×2048 JPEG, 출처 기록 있음, 네 모서리에 별 없음).
- 1~6번을 24조각으로 잘라 `art_extra/terrain/`에 넣었습니다. 한 조각도 칸 가장자리에 닿지 않았습니다. 가시덤불, 성소 난간, 숲·유적·성소 수풀 사이에 갇힌 흰 틈은 따로 지웠습니다.
- 시련의 탑은 전투 바닥이 밝은 대리석이라 어두운 성소 조각이 겉돌았습니다. 탑도 3번(유적) 조각을 씁니다. 표를 그에 맞게 고쳤습니다.
- 숲의 통나무 엄폐물은 높이를 26까지 허락해 너무 작아 보이지 않게 했습니다. 불타는 땅은 그림에 불길이 있으므로 코드가 더하는 불꽃을 셋으로 줄였습니다.
- 7번은 사용자가 고른 오른쪽 위 칸을 256×256으로 줄여 `assets/sheets/bosses.png`의 왼쪽 위 칸에만 넣었습니다. 나머지 세 칸은 그대로이고, 바꾸기 전 시트는 `art_inbox/provenance/originals_replaced/`에 보관합니다.

## 고를 때 볼 것

**1~6번 (지형과 장애물).** 게임은 이 그림을 잘라 전투 격자의 한 칸(가로가 세로보다 조금 긴 네모)에 하나씩 얹습니다.

- **칸이 네 개이고, 칸마다 하나씩 표의 자리에 들어 있습니다.** 1~4번은 왼쪽 위가 고지대, 오른쪽 위가 엄폐물, 왼쪽 아래가 물웅덩이, 오른쪽 아래가 수풀입니다. 5~6번은 프롬프트에 적은 차례입니다.
- **배경이 순수한 흰색입니다.** 바닥, 그림자, 칸을 나누는 선, 글자가 없습니다.
- **조각 둘레에 땅이 붙어 있지 않습니다.** 조각은 이미 칠한 바닥 위에 얹히므로, 둘레에 풀밭이나 돌바닥이 그려져 있으면 네모난 땅 조각처럼 보입니다.
- **위에서 비스듬히 내려다본 모습입니다.** 마름모 모양(쿼터뷰)이면 다시 만듭니다. 전투 격자는 반듯한 네모라서, 조각의 앞쪽 가장자리가 그림 아래 변과 나란해야 합니다.
- **고지대는 윗면이 평평합니다.** 인물이 그 위에 올라섭니다.
- **5~6번은 색이 한 장소에 치우치지 않습니다.** 여러 장소에서 함께 쓰고, 성소처럼 어두운 곳에서는 게임이 색을 조금 어둡게 바꿉니다.
- **조각이 칸 가장자리에 닿거나 옆 칸으로 넘어가지 않습니다.**
- **그림체가 전투 배경과 비슷합니다.** 점(픽셀)으로 찍은 그림이 아니라 선이 있고 칠한 그림입니다.

**7번 (슬라임 우두머리).** 네 칸에 같은 적이 조금씩 다르게 그려집니다. Claude가 그중 한 칸을 골라 씁니다.

- 왕관, 모자, 투구, 뿔, 장식이 없습니다. 위가 매끈하게 둥급니다.
- 위가 뾰족한 물방울 모양이 아니라, 옆으로 넓은 둥근 덩어리입니다.
- 몸속에 녹슨 단검, 낡은 말굽, 동전 같은 삼킨 물건이 비쳐 보입니다.
- 왼쪽을 보고 있습니다. 적은 전투 화면 오른쪽에서 왼쪽을 봅니다.
- 배경이 순수한 흰색이고, 칸마다 하나씩 칸 안에 들어 있습니다.

## Claude가 하는 일

**지형과 장애물 (1~6번).**
1. 받은 그림마다 별이 없는지 확대해 확인합니다.
2. 시트와 같은 방법으로 흰 배경을 지우고 24조각을 잘라 냅니다.
3. 새 폴더 `art_extra/terrain/`에 넣습니다. `assets/`의 원화는 바꾸지 않습니다.
4. 전투에서 지금의 네모·선 그림과 점 그림 장애물 대신 이 조각을 그리게 합니다.
   - 엄폐물과 수풀의 아랫부분은 인물 앞에 그려 발을 가립니다.
   - 물의 반짝임과 물결, 불타는 땅의 불길은 지금처럼 코드가 그 위에 더합니다.
   - 들판 지도의 바위와 덤불은 지금 그림을 그대로 씁니다. 바꾸는 것은 전투 화면뿐입니다.
   - 그림이 없는 조각은 지금 그림을 그대로 씁니다.
5. 아홉 곳의 전투를 화면에서 확인합니다. 지형이 바닥에서 떠 보이지 않는지, 인물과 행동 범위 표시가 잘 보이는지 봅니다. 휴대폰 화면도 봅니다.
6. 출처를 `art_extra/CREDITS.md`에 적습니다.

**슬라임 우두머리 (7번).**
1. 별이 없는지 확인하고, 네 칸 가운데 한 칸을 고릅니다. 알려 주신 칸이 있으면 그 칸을 씁니다.
2. 그 칸을 256×256으로 줄여 `assets/sheets/bosses.png`의 왼쪽 위 칸만 바꿉니다. 카르곤, 엘더브랜치, 발렌 칸은 그대로 둡니다. 옛 파일은 git에서 제외한 `art_inbox/provenance/originals_replaced/`에 보관합니다.
3. 2026-12-23과 같은 방법으로 전투·들판 그림을 다시 굽습니다. 전투, 들판, 도감 얼굴, 행동 순서 칸을 확인합니다. 같은 틀을 바탕으로 크기를 맞추는 호수의 여왕 멜루네도 함께 봅니다.
4. 출처를 `art_extra/CREDITS.md`에 적습니다.

---

## 프롬프트

각 칸을 통째로 복사해 붙여 넣습니다.
- 1~6번의 앞 세 문단은 여섯 장 모두 글자까지 같습니다. 첫 문단은 전투 배경 주문서와 같은 화풍 문장이라, 조각이 배경과 어울립니다.
- 7번의 앞 두 문단은 [시트 주문서](ART_ORDER_SHEETS.md)와 글자까지 같습니다. 그래서 새 슬라임 우두머리가 나머지 보스 그림과 같은 그림체로 나옵니다.

### 1. 바람결 가도 지형 — `terrain_road.png` (1:1, 참고 그림 없음)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

A sheet of four separate terrain pieces for a tactics RPG battle map: a 2 by 2 grid of four equal square cells, with one piece in each cell. The whole background is plain flat pure white, with no gradient, floor, ground, cast shadow, grid lines or dividers. Each piece is centered in its own cell, fills most of the cell's width and stays completely inside it, with clear white space on every side; nothing touches or crosses into a neighboring cell or the edge of the image. A dark-brown outline fully encloses each piece with no gaps.

Every piece is seen from above at the same steep angle as the floor of a tactics battle map, as if looking down at a tabletop while standing. Edges that run from left to right stay straight and level, parallel to the bottom of the image; this is not an isometric or diamond-shaped view. Each piece will be placed on one square of a grid over an already painted floor, so it has no surrounding floor, grass or ground around its own edges. No people or creatures, and nothing besides the pieces described below.

These four pieces belong to the Windwhisper Road, a country road through open grassland on a clear day, whose floor is short green grass and worn dirt.
Top left: high ground. A raised block of earth that a character can stand on, about one and a quarter times as wide as it is tall in the picture. Its flat, level top of short green grass fills the upper three quarters of the piece; below it, the front side shows a short wall of brown soil with small stones and a few roots.
Top right: cover. A crumbled low wall of rounded grey field stones with a little moss, waist high, about three times as wide as it is tall, seen from the front and a little above.
Bottom left: shallow water. A small puddle of clear, shallow blue water with a thin rim of wet brown earth and two or three pebbles; an irregular rounded shape about one and a third times as wide as it is tall, with soft ripples.
Bottom right: tall grass. A dense, wide clump of tall green grass bent slightly by the wind, with a few small white and yellow wildflowers, about one and a half times as wide as it is tall.
```

### 2. 실피드 정령의 숲 지형 — `terrain_woods.png` (1:1, 참고 그림 없음)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

A sheet of four separate terrain pieces for a tactics RPG battle map: a 2 by 2 grid of four equal square cells, with one piece in each cell. The whole background is plain flat pure white, with no gradient, floor, ground, cast shadow, grid lines or dividers. Each piece is centered in its own cell, fills most of the cell's width and stays completely inside it, with clear white space on every side; nothing touches or crosses into a neighboring cell or the edge of the image. A dark-brown outline fully encloses each piece with no gaps.

Every piece is seen from above at the same steep angle as the floor of a tactics battle map, as if looking down at a tabletop while standing. Edges that run from left to right stay straight and level, parallel to the bottom of the image; this is not an isometric or diamond-shaped view. Each piece will be placed on one square of a grid over an already painted floor, so it has no surrounding floor, grass or ground around its own edges. No people or creatures, and nothing besides the pieces described below.

These four pieces belong to the Sylphid Spirit Woods, an old forest where wind spirits once played, whose floor is soft grass and moss with patches of bare earth.
Top left: high ground. A raised mound of dark earth that a character can stand on, about one and a quarter times as wide as it is tall in the picture. Its flat, level top, covered in thick green moss with a few tiny ferns, fills the upper three quarters of the piece; below it, the front side shows dark soil with old tree roots running down it.
Top right: cover. A fallen old tree trunk lying on its side, covered in moss, with a broken branch stub and a few small mushrooms, about three times as wide as it is tall, seen from the front and a little above.
Bottom left: shallow water. A small, clear, shallow forest pool with a mossy edge and one floating green leaf; an irregular rounded shape about one and a third times as wide as it is tall, with soft ripples.
Bottom right: tall grass. A dense, wide clump of ferns and tall dark-green grass, about one and a half times as wide as it is tall.
```

### 3. 잿빛 고대 유적 지형 — `terrain_ruins.png` (1:1, 참고 그림 없음)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

A sheet of four separate terrain pieces for a tactics RPG battle map: a 2 by 2 grid of four equal square cells, with one piece in each cell. The whole background is plain flat pure white, with no gradient, floor, ground, cast shadow, grid lines or dividers. Each piece is centered in its own cell, fills most of the cell's width and stays completely inside it, with clear white space on every side; nothing touches or crosses into a neighboring cell or the edge of the image. A dark-brown outline fully encloses each piece with no gaps.

Every piece is seen from above at the same steep angle as the floor of a tactics battle map, as if looking down at a tabletop while standing. Edges that run from left to right stay straight and level, parallel to the bottom of the image; this is not an isometric or diamond-shaped view. Each piece will be placed on one square of a grid over an already painted floor, so it has no surrounding floor, grass or ground around its own edges. No people or creatures, and nothing besides the pieces described below.

These four pieces belong to the Ashen Ancient Ruins, a ruined temple of grey stone, whose floor is large cracked grey flagstones lightly dusted with ash.
Top left: high ground. A raised stone dais that a character can stand on, about one and a quarter times as wide as it is tall in the picture. Its flat, level top of large cracked grey flagstones fills the upper three quarters of the piece; below it, the front side shows fitted grey stone blocks with worn edges.
Top right: cover. A crumbled low wall of broken grey stone blocks, waist high, with one fallen block at one end, about three times as wide as it is tall, seen from the front and a little above.
Bottom left: shallow water. A shallow puddle of clear rainwater with a thin edge of wet grey stone; an irregular rounded shape about one and a third times as wide as it is tall, with soft ripples.
Bottom right: tall grass. A wide clump of dry yellow-green weeds and tall grass, the kind that grows through the cracks between old stones, about one and a half times as wide as it is tall.
```

### 4. 잿빛 성소 지형 — `terrain_sanctum.png` (1:1, 참고 그림 없음)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

A sheet of four separate terrain pieces for a tactics RPG battle map: a 2 by 2 grid of four equal square cells, with one piece in each cell. The whole background is plain flat pure white, with no gradient, floor, ground, cast shadow, grid lines or dividers. Each piece is centered in its own cell, fills most of the cell's width and stays completely inside it, with clear white space on every side; nothing touches or crosses into a neighboring cell or the edge of the image. A dark-brown outline fully encloses each piece with no gaps.

Every piece is seen from above at the same steep angle as the floor of a tactics battle map, as if looking down at a tabletop while standing. Edges that run from left to right stay straight and level, parallel to the bottom of the image; this is not an isometric or diamond-shaped view. Each piece will be placed on one square of a grid over an already painted floor, so it has no surrounding floor, grass or ground around its own edges. No people or creatures, and nothing besides the pieces described below.

These four pieces belong to the Abyssal Altar in the Ashen Sanctum, the stronghold of a fallen cult, whose floor is polished grey-violet stone tiles inlaid with thin, faintly glowing crimson lines.
Top left: high ground. A raised dais of polished grey-violet stone that a character can stand on, about one and a quarter times as wide as it is tall in the picture. Its flat, level top, with a thin crimson inlaid line along its border, fills the upper three quarters of the piece; below it, the front side shows black stone with one simple carved band.
Top right: cover. A broken low section of a black stone balustrade, waist high, with one cracked post and a fallen piece, about three times as wide as it is tall, seen from the front and a little above.
Bottom left: shallow water. A shallow pool of dark, still water with a faint violet sheen and a thin edge of grey-violet stone; an irregular rounded shape about one and a third times as wide as it is tall, with soft ripples.
Bottom right: tall grass. A wide clump of withered, dark violet-grey grass with thin thorny stems, about one and a half times as wide as it is tall.
```

### 5. 장애물 — `obstacles.png` (1:1, 참고 그림 없음)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

A sheet of four separate terrain pieces for a tactics RPG battle map: a 2 by 2 grid of four equal square cells, with one piece in each cell. The whole background is plain flat pure white, with no gradient, floor, ground, cast shadow, grid lines or dividers. Each piece is centered in its own cell, fills most of the cell's width and stays completely inside it, with clear white space on every side; nothing touches or crosses into a neighboring cell or the edge of the image. A dark-brown outline fully encloses each piece with no gaps.

Every piece is seen from above at the same steep angle as the floor of a tactics battle map, as if looking down at a tabletop while standing. Edges that run from left to right stay straight and level, parallel to the bottom of the image; this is not an isometric or diamond-shaped view. Each piece will be placed on one square of a grid over an already painted floor, so it has no surrounding floor, grass or ground around its own edges. No people or creatures, and nothing besides the pieces described below.

These four pieces are obstacles, each blocking one square of a battle map. They are used in many different places, so their colors are natural and not tinted by any one place.
Top left: a large round grey boulder with patches of green moss and pale lichen, about as wide as it is tall.
Top right: a round, dense green bush with small leaves, about one and a quarter times as wide as it is tall.
Bottom left: the broken base of an old grey stone column, chest high, its top snapped off unevenly, standing on a low square stone footing.
Bottom right: an old tree stump with thick roots spreading at its base and moss on one side, about as wide as it is tall.
```

### 6. 위험 지형과 상자 — `hazards.png` (1:1, 참고 그림 없음)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

A sheet of four separate terrain pieces for a tactics RPG battle map: a 2 by 2 grid of four equal square cells, with one piece in each cell. The whole background is plain flat pure white, with no gradient, floor, ground, cast shadow, grid lines or dividers. Each piece is centered in its own cell, fills most of the cell's width and stays completely inside it, with clear white space on every side; nothing touches or crosses into a neighboring cell or the edge of the image. A dark-brown outline fully encloses each piece with no gaps.

Every piece is seen from above at the same steep angle as the floor of a tactics battle map, as if looking down at a tabletop while standing. Edges that run from left to right stay straight and level, parallel to the bottom of the image; this is not an isometric or diamond-shaped view. Each piece will be placed on one square of a grid over an already painted floor, so it has no surrounding floor, grass or ground around its own edges. No people or creatures, and nothing besides the pieces described below.

These four pieces are used on many different battle maps, so their colors are natural and not tinted by any one place.
Top left: burning ground. A patch of scorched, cracked black earth with glowing orange-red embers in the cracks and a few small, low flames; an irregular rounded shape about one and a third times as wide as it is tall.
Top right: thorn bramble. A low, wide tangle of dark purple bramble stems with sharp pale thorns and no leaves, about one and a half times as wide as it is tall.
Bottom left: a sturdy old wooden supply crate with iron-bound corners, seen from the front and a little above.
Bottom right: an old wooden barrel with dark iron hoops, standing upright, seen from the front and a little above.
```

### 7. 슬라임 우두머리 — `slime_leader.png` (1:1, 참고 그림 없음)

```
Original pixel art for a fantasy role-playing game. Detailed retro pixel-art sprites like those of mid-1990s console role-playing games: clearly visible square pixels, a crisp dark outline that fully encloses every figure with no gaps, a limited but rich color palette with two to three steps of shading, and light from the upper left. Bold, simple shapes that stay readable when shown very small. No text, letters, numbers, labels, signature, logo, watermark, frame or border anywhere in the image.

A sprite sheet: a 2 by 2 grid of four equal square cells, with one subject in each cell. The whole background is plain flat pure white, with no gradient, floor, ground shadow, cast shadow, grid lines or dividers. Each subject is centered in its own cell and stays completely inside it, with clear white space on every side; nothing touches or crosses into a neighboring cell or the edge of the image.

Four variations of the same boss enemy, one in each cell, each with a slightly different pose and expression. Full body, each turned toward the left in a three-quarter view, powerful and menacing. Each one fills most of its cell. No aura, glow, motion lines or effects around them.
The boss is the slime leader of the Windwhisper Road, the huge slime that forms when about a hundred small blue slimes merge and choose a leader: a huge round translucent deep-blue jelly blob, wider than tall, with a flat bottom and a smooth, bare, rounded top with no point or tip. Its body swells in a few soft rounded lobes where smaller slimes have merged into it. It has one pair of fierce eyes and a wide, stern mouth, small bubbles inside, and a few things it has swallowed showing through its jelly: a rusty dagger, an old horseshoe and a few copper coins. Nothing sits on top of it or on its head: no crown, hat, helmet, horns or ornament.
```
