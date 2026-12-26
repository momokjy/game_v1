# 그림 주문서 2: 폐광·은월 호수·안개 늪·시련의 탑의 전투 지형 5장 (Google AI Studio용)

Google AI Studio에서 직접 그림을 만들 때 보는 안내서입니다. 만드는 방법, 꼭 지킬 것, 고를 때 볼 것은 [첫 지형 주문서](ART_ORDER_TERRAIN.md)와 같습니다. 이 문서에는 다른 점만 따로 적었습니다. 크기 맞추기, 별 확인, 잘라 내기, 게임에 넣기는 Claude가 합니다. 이번에도 **1번을 먼저 Claude에게 보내 시험합니다.**

## 왜 만드나

세 번째 검토(`docs/review/round3/2_visual.md`)는 전투 장소 아홉 곳 가운데 네 곳을 "못 씀"으로 매겼습니다. 이유는 지형 조각이 네 묶음(가도·숲·유적·성소)뿐이라 다른 장소의 조각을 빌려 쓰기 때문입니다. 검토 사진으로 다시 확인한 모습은 이렇습니다.

| 장소 | 지금 빌려 쓰는 조각 | 사진에서 보이는 것 |
| :--- | :--- | :--- |
| 바람결 폐광 | 유적 | 흙과 판자 바닥 한가운데에 흰 돌 단상과 무너진 벽돌 담이 있습니다. |
| 은월 호수 | 유적 | 똑같은 둥근 돌 분수대 같은 물웅덩이가 대여섯 개 늘어서 있고, 누런 마른 풀이 납니다. |
| 안개 늪 | 숲 | 늪인데 맑은 숲속 샘물이 고여 있습니다. |
| 시련의 탑 | 유적 | 밝은 대리석 바닥에서 보라색 가시덤불이 자라고, 불타는 땅은 흙바닥 불씨입니다. |

네 곳이 실제로 쓰는 지형만 주문합니다. 예를 들어 폐광 전투에는 물웅덩이와 수풀이 하나도 없고, 호수 전투에는 엄폐물이 없습니다.
- 호수와 늪은 물웅덩이를 가장 많이 씁니다(호수는 전투마다 4칸, 늪은 3~4칸). 그래서 모양이 다른 물웅덩이를 둘씩 주문합니다. 게임이 칸마다 번갈아 놓아, 같은 모양이 줄지어 서지 않게 합니다.
- 시련의 탑은 층마다 다섯 가지 배치를 돌려 씁니다. 한 층에 고지대나 엄폐물이 두 칸씩 나란히 놓이는 일이 많아, 이 둘도 두 가지 모양을 주문합니다.

## 첫 주문서와 다른 점

- **물웅덩이에 테두리가 없습니다.** 호수와 탑의 물은 돌바닥 위에 얇게 번진 물막입니다. 둥근 돌 테두리나 대야, 우물처럼 둘러싼 것이 있으면 다시 만듭니다. 늪의 물은 흙 가장자리가 무른 진흙 웅덩이입니다.
- **물 아래에 바닥을 그리지 않습니다.** 물 조각은 이미 칠한 바닥 위에 반쯤 비치게 얹습니다. 물 밑에 돌이나 타일이 그려져 있으면 실제 바닥 무늬와 어긋나 보입니다.
- **폐광 시트의 아래 두 칸과 탑 둘째 시트는 칸마다 하는 일이 다릅니다.** 표의 "칸" 열을 봅니다.

## 설정

첫 주문서와 같습니다: Nano Banana 3, 2K, 다섯 장 모두 **1:1**, 그림마다 **새 대화**, 참고 그림은 올리지 않습니다.

## 만들고 모으기

1. **1번(은월 호수)을 먼저 만듭니다.** 테두리 없는 물막이 이번에 처음 해 보는 주문이라 이것부터 시험합니다. 오른쪽 아래를 확대해 별(✦)이 없는지 봅니다. 별이 있으면 나머지를 만들지 말고 Claude에게 알려 주세요.
2. 1번을 `c:\dev\game\v1\art_inbox\terrain\terrain_lake.png`로 저장하고 Claude에게 알려 줍니다. Claude가 게임 파일은 건드리지 않고 잘라 내어 실제 호수 전투 화면에 얹어 봅니다. 결과에 따라 2~5번 프롬프트를 고칠 수 있습니다.
3. 시험이 끝나면 2~5번을 만듭니다. 마음에 들지 않으면 같은 프롬프트로 몇 번 더 만들어 고릅니다.
4. 고를 때 첫 주문서의 "고를 때 볼 것"과 이 문서의 "첫 주문서와 다른 점"을 봅니다. 하나라도 어긋나면 다시 만듭니다.
5. 고른 그림을 `c:\dev\game\v1\art_inbox\terrain\` 폴더에 **표의 파일 이름으로** 저장합니다. 확장자는 png, jpg, webp 무엇이든 됩니다.
6. 프롬프트를 바꿔 썼다면 어떻게 바꿨는지 메모해 둡니다. 출처 기록에 들어갑니다.
7. Claude에게 "art_inbox/terrain에 넣었다"고 알려 줍니다.

| 순서 | 저장할 이름 | 칸 (왼쪽 위 → 오른쪽 위 → 왼쪽 아래 → 오른쪽 아래) | 이 그림을 쓰는 전투 |
| :--- | :--- | :--- | :--- |
| 1 | `terrain_lake.png` | 고지대, 물막, 물막(다른 모양), 물억새 (**먼저 만들 한 장**) | 은월 호수 |
| 2 | `terrain_mine.png` | 고지대, 엄폐물(나무 바리케이드), 수정 박힌 바위(장애물), 부서진 광차(장애물) | 바람결 폐광, 수정 공동 |
| 3 | `terrain_swamp.png` | 고지대, 늪물, 늪물(다른 모양), 부들과 사초 | 안개 늪 |
| 4 | `terrain_tower.png` | 고지대, 엄폐물(대리석 난간), 물막, 대리석 화분의 생울타리 | 시련의 탑 |
| 5 | `terrain_tower2.png` | 불타는 땅(마법의 불), 가시(마법 결정), 고지대(다른 모양), 엄폐물(다른 모양) | 시련의 탑 |

**받은 결과 (2026-12-26).** 다섯 장을 한꺼번에 받아 모두 게임에 넣었습니다. 다섯 장 모두 네 모서리에 별이 없고 출처 기록(C2PA)이 남아 있으며, 칸 배치가 표와 같습니다. 테두리 없는 물막(1번)은 호수의 어두운 돌바닥 위에서 안개처럼 옅어 보여, 게임에서 짙은 물빛을 덮어 씁니다. 탑의 두 장은 흰 대리석이 바탕과 비슷해 바탕을 지우는 기준을 더 엄하게 잡았습니다. 자세한 내용은 `UPGRADE_V9.md` 17절에 있습니다.

## Claude가 하는 일

1. 받은 그림마다 네 모서리를 확대해 별이 없는지, 출처 기록(C2PA)이 남아 있는지 확인합니다.
2. 첫 주문서와 같은 방법으로 흰 배경을 지우고 20조각을 잘라 `art_extra/terrain/`에 넣습니다. `assets/`의 원화와 이미 넣은 24조각은 바꾸지 않습니다.
3. 전투가 장소별로 새 조각을 쓰게 합니다.
   - 네 곳에 새 묶음(`lake`, `mine`, `swamp`, `tower`)을 만듭니다. 새 묶음에 없는 조각은 지금처럼 빌려 쓰는 묶음의 조각을 씁니다(예: 폐광의 물웅덩이는 유적 조각).
   - 폐광의 바위와 나무상자는 수정 박힌 바위와 부서진 광차로, 탑의 불타는 땅과 가시덤불은 마법의 불과 마법 결정으로 바꿉니다. 칸이 하는 일(막힘, 피해)은 그대로입니다.
   - 모양이 둘인 조각은 칸 자리에 따라 번갈아 놓습니다. 같은 전투를 다시 해도 같은 자리에 같은 모양이 놓입니다.
   - 물막은 바닥이 비치도록 조금 투명하게 얹고, 물결과 반짝임은 지금처럼 코드가 더합니다.
4. 네 곳의 전투를 데스크톱과 휴대폰 화면에서 찍어, 검토 사진과 나란히 놓고 봅니다.
5. 출처를 `art_extra/CREDITS.md`에 적습니다.

그림 묶음(`dist/art.bundle.js`)은 지난번에 24조각으로 2.3MB 늘었으니, 이번 20조각은 2MB 안팎으로 봅니다. 넣은 뒤 실제 크기를 알려 드립니다.

---

## 프롬프트

각 칸을 통째로 복사해 붙여 넣습니다. 앞 세 문단은 첫 주문서의 1~6번과 글자까지 같습니다. 그래서 새 조각이 이미 넣은 조각, 전투 배경과 같은 그림체로 나옵니다.

### 1. 은월 호수 — `terrain_lake.png` (1:1, 참고 그림 없음)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

A sheet of four separate terrain pieces for a tactics RPG battle map: a 2 by 2 grid of four equal square cells, with one piece in each cell. The whole background is plain flat pure white, with no gradient, floor, ground, cast shadow, grid lines or dividers. Each piece is centered in its own cell, fills most of the cell's width and stays completely inside it, with clear white space on every side; nothing touches or crosses into a neighboring cell or the edge of the image. A dark-brown outline fully encloses each piece with no gaps.

Every piece is seen from above at the same steep angle as the floor of a tactics battle map, as if looking down at a tabletop while standing. Edges that run from left to right stay straight and level, parallel to the bottom of the image; this is not an isometric or diamond-shaped view. Each piece will be placed on one square of a grid over an already painted floor, so it has no surrounding floor, grass or ground around its own edges. No people or creatures, and nothing besides the pieces described below.

These four pieces belong to the Silver Moon Lake, a quiet lakeside under cool silver moonlight, whose floor is old grey flagstones with moss in the cracks, darker and wet near the water.
Top left: high ground. A raised shelf of flat, smooth grey lakeside rock that a character can stand on, about one and a quarter times as wide as it is tall in the picture. Its flat, level top of wet grey stone with a little moss fills the upper three quarters of the piece; below it, the front side shows layered dark grey rock, darker and wetter toward the bottom.
Top right: shallow water. A thin, shallow film of clear lake water lying on the floor, like water left behind by a wave. It has no rim, basin, wall or raised edge; its border is a soft, irregular wet outline. The surface is a calm blue-grey with soft silver reflections and a few faint ripples; do not draw floor stones under or around it. A wide, uneven shape about one and a half times as wide as it is tall.
Bottom left: shallow water, a second shape. Another thin film of the same clear lake water with no rim, basin or raised edge, but a different, longer shape that curves gently like a crescent, about one and a third times as wide as it is tall, with one small pebble at its edge.
Bottom right: tall grass. A dense, wide clump of tall blue-green reeds and water grass with a few slender silver plumes at the top, about one and a half times as wide as it is tall.
```

### 2. 바람결 폐광 — `terrain_mine.png` (1:1, 참고 그림 없음)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

A sheet of four separate terrain pieces for a tactics RPG battle map: a 2 by 2 grid of four equal square cells, with one piece in each cell. The whole background is plain flat pure white, with no gradient, floor, ground, cast shadow, grid lines or dividers. Each piece is centered in its own cell, fills most of the cell's width and stays completely inside it, with clear white space on every side; nothing touches or crosses into a neighboring cell or the edge of the image. A dark-brown outline fully encloses each piece with no gaps.

Every piece is seen from above at the same steep angle as the floor of a tactics battle map, as if looking down at a tabletop while standing. Edges that run from left to right stay straight and level, parallel to the bottom of the image; this is not an isometric or diamond-shaped view. Each piece will be placed on one square of a grid over an already painted floor, so it has no surrounding floor, grass or ground around its own edges. No people or creatures, and nothing besides the pieces described below.

These four pieces belong to the Windwhisper Old Mine, an abandoned mine lit by old lanterns, with pale blue crystals growing from its walls, whose floor is packed brown earth with scattered old wooden planks.
Top left: high ground. A raised ledge of dark brown rock and packed earth that a character can stand on, about one and a quarter times as wide as it is tall in the picture. Its flat, level top of packed earth with a few loose stones fills the upper three quarters of the piece; below it, the front side shows rough dark rock with a thin vein of copper-colored ore, propped up by one short, old wooden post.
Top right: cover. A low barricade of old mine timber: two weathered wooden planks nailed across short wooden posts, with a few small rocks piled at its foot, waist high, about three times as wide as it is tall, seen from the front and a little above.
Bottom left: a large rock of dark grey stone with a cluster of small pale blue crystals growing from one side and a thin vein of ore across it, about as wide as it is tall.
Bottom right: a small, broken wooden mine cart tipped slightly to one side, with a cracked plank, rusty iron bands and one wheel missing, holding a few lumps of rock, about one and a quarter times as wide as it is tall.
```

### 3. 안개 늪 — `terrain_swamp.png` (1:1, 참고 그림 없음)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

A sheet of four separate terrain pieces for a tactics RPG battle map: a 2 by 2 grid of four equal square cells, with one piece in each cell. The whole background is plain flat pure white, with no gradient, floor, ground, cast shadow, grid lines or dividers. Each piece is centered in its own cell, fills most of the cell's width and stays completely inside it, with clear white space on every side; nothing touches or crosses into a neighboring cell or the edge of the image. A dark-brown outline fully encloses each piece with no gaps.

Every piece is seen from above at the same steep angle as the floor of a tactics battle map, as if looking down at a tabletop while standing. Edges that run from left to right stay straight and level, parallel to the bottom of the image; this is not an isometric or diamond-shaped view. Each piece will be placed on one square of a grid over an already painted floor, so it has no surrounding floor, grass or ground around its own edges. No people or creatures, and nothing besides the pieces described below.

These four pieces belong to the Mist Swamp, a gloomy marsh under thin fog, whose floor is dark green moss and soft brown mud with a few old wooden boardwalk planks.
Top left: high ground. A raised hummock of firm dark peat that a character can stand on, about one and a quarter times as wide as it is tall in the picture. Its flat, level top of thick dark-green moss, with a half-buried rotting log lying along its back edge, fills the upper three quarters of the piece; below it, the front side shows wet black-brown peat with a few pale roots.
Top right: shallow water. A shallow pool of still, cloudy green-brown swamp water with patches of floating duckweed and two small lily pads. It has a soft, muddy edge and no stone rim. An irregular rounded shape about one and a half times as wide as it is tall.
Bottom left: shallow water, a second shape. Another pool of the same murky green-brown swamp water with a soft, muddy edge, but a smaller, longer shape with two reeds standing in it and a few small bubbles on its surface, about one and a third times as wide as it is tall.
Bottom right: tall grass. A dense, wide clump of tall marsh sedge and cattails in dull green and brown, about one and a half times as wide as it is tall.
```

### 4. 시련의 탑 — `terrain_tower.png` (1:1, 참고 그림 없음)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

A sheet of four separate terrain pieces for a tactics RPG battle map: a 2 by 2 grid of four equal square cells, with one piece in each cell. The whole background is plain flat pure white, with no gradient, floor, ground, cast shadow, grid lines or dividers. Each piece is centered in its own cell, fills most of the cell's width and stays completely inside it, with clear white space on every side; nothing touches or crosses into a neighboring cell or the edge of the image. A dark-brown outline fully encloses each piece with no gaps.

Every piece is seen from above at the same steep angle as the floor of a tactics battle map, as if looking down at a tabletop while standing. Edges that run from left to right stay straight and level, parallel to the bottom of the image; this is not an isometric or diamond-shaped view. Each piece will be placed on one square of a grid over an already painted floor, so it has no surrounding floor, grass or ground around its own edges. No people or creatures, and nothing besides the pieces described below.

These four pieces belong to the Tower of Trials, a bright, airy tower built by an old order of mages, whose floor is polished cream-white marble tiles with thin gold lines inlaid in a large circle.
Top left: high ground. A raised dais of polished cream-white marble that a character can stand on, about one and a quarter times as wide as it is tall in the picture. Its flat, level top, with a thin gold line along its border, fills the upper three quarters of the piece; below it, the front side shows white marble blocks with one simple gold band.
Top right: cover. A broken low section of a white marble balustrade from an observatory terrace, waist high, with short round balusters, a gold-trimmed top rail and one cracked end, about three times as wide as it is tall, seen from the front and a little above.
Bottom left: shallow water. A thin, shallow sheet of clear water spilled across the floor. It has no rim, basin, wall or raised edge; its border is a soft, irregular wet outline. The surface is pale blue with soft white reflections; do not draw floor tiles under or around it. A wide, uneven shape about one and a half times as wide as it is tall.
Bottom right: tall grass. A low, dense hedge of trimmed dark-green shrubs with tiny white flowers, growing in a long, low white marble planter box, about one and a half times as wide as it is tall.
```

### 5. 시련의 탑 둘째 시트 — `terrain_tower2.png` (1:1, 참고 그림 없음)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

A sheet of four separate terrain pieces for a tactics RPG battle map: a 2 by 2 grid of four equal square cells, with one piece in each cell. The whole background is plain flat pure white, with no gradient, floor, ground, cast shadow, grid lines or dividers. Each piece is centered in its own cell, fills most of the cell's width and stays completely inside it, with clear white space on every side; nothing touches or crosses into a neighboring cell or the edge of the image. A dark-brown outline fully encloses each piece with no gaps.

Every piece is seen from above at the same steep angle as the floor of a tactics battle map, as if looking down at a tabletop while standing. Edges that run from left to right stay straight and level, parallel to the bottom of the image; this is not an isometric or diamond-shaped view. Each piece will be placed on one square of a grid over an already painted floor, so it has no surrounding floor, grass or ground around its own edges. No people or creatures, and nothing besides the pieces described below.

These four pieces also belong to the Tower of Trials, a bright, airy tower built by an old order of mages, whose floor is polished cream-white marble tiles with thin gold lines inlaid in a large circle.
Top left: burning ground. A patch of scorched, cracked marble floor with low violet and gold magical flames rising from the cracks, about one and a half times as wide as it is tall.
Top right: thorns. A low cluster of sharp, pale violet magic crystal shards jutting up at different angles from a patch of cracked marble, about one and a half times as wide as it is tall.
Bottom left: high ground, a second shape. A raised block of the same polished cream-white marble that a character can stand on, with its corners cut off at an angle, about one and a quarter times as wide as it is tall in the picture. Its flat, level top with a small gold star inlaid at its center fills the upper three quarters of the piece; below it, the front side shows plain white marble.
Bottom right: cover, a second shape. A waist-high, low white marble wall with a gold-trimmed top, and an old brass telescope on a toppled stand lying against it, about three times as wide as it is tall, seen from the front and a little above.
```
