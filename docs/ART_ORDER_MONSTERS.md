# 그림 주문서: 일반 몬스터 16종 (Google AI Studio용)

> **완료 (2026-12-23).** 16장을 모두 받아 배경을 지우고 `art_extra/monsters/`에 넣었습니다. 전투와 필드에서 바탕색 테두리 없이 제 크기로 나오는 것을 확인했습니다.

Google AI Studio에서 직접 몬스터 그림을 만들 때 보는 안내서입니다. 아래 프롬프트를 복사해 붙여 넣고, 받은 그림을 한 폴더에 모아 두면 됩니다. 배경 지우기, 크기 맞추기, 게임에 넣기는 Claude가 합니다.

## 어떤 그림인가

이 16종은 지금 기존 도트 원화의 색만 바꾼 모습으로 나옵니다. 앞서 받은 보스 전신 6장(`art_extra/monsters/`)처럼 각자 고유한 그림으로 바꿉니다.

- **전투와 필드에 함께 쓰입니다.** 게임이 지금 모습과 같은 키로 줄여 그리므로, 화면에서는 작게 보입니다. 윤곽이 굵고 단순해야 합니다.
- **왼쪽을 보고 선 전신**입니다. 위에서 살짝 내려다본 3/4 시점이고, 몸 전체가 그림 안에 들어와 잘린 데가 없어야 합니다.
- 화풍은 보스 전신 6장과 같습니다.
- 이번에는 선 자세 한 장씩만 만듭니다. 공격 자세는 나중에 따로 정합니다.

## 배경: 단색으로 만들고, 지우는 건 Claude가

몬스터 그림은 투명 배경이어야 합니다. 그런데 AI Studio에서 받은 파일은 지난번처럼 JPEG일 수 있고, JPEG에는 투명이 없습니다. 그래서 **몬스터마다 정해 둔 단색 배경**으로 만들고, 배경은 Claude가 지웁니다.

- 배경색은 몬스터의 색과 겹치지 않게 초록(`#00FF00`)이나 자홍(`#FF00FF`)으로 정해 두었습니다. 프롬프트 맨 끝 줄에 이미 들어 있습니다.
- 땅, 풀, 발밑 그림자처럼 배경에 닿는 것은 그리지 않게 해 두었습니다.
- 단색 JPEG에서 배경을 지우는 처리는 미리 시험했고, 테두리에 바탕색이 남지 않았습니다. 다만 물이나 유리처럼 비치는 부분은 불투명해집니다.

**투명 배경 설정이 보이면.** Nano Banana 3는 투명 배경을 지원한다는 보도가 있지만, AI Studio 화면에서 어떻게 보이는지는 확인하지 못했습니다. 투명 배경과 PNG 출력 설정이 보이면 써도 됩니다. 그때는 프롬프트 맨 끝 줄(`Background: ...`)을 `Background: fully transparent.`로 바꿉니다. 받은 파일이 PNG가 아니면 투명이 아니므로, 원래 프롬프트로 다시 만듭니다.

## 설정

| 항목 | 값 |
| :--- | :--- |
| 모델 | Nano Banana 3 |
| 해상도 | 2K |
| 비율 | 1:1 |
| 대화 | 그림마다 **새 대화**에서 만듭니다 |

**참고 그림(선택).** 보스 전신 6장과 화풍을 더 가깝게 맞추고 싶으면 `art_extra/monsters/skeleton_king.png`를 함께 올리고, 프롬프트 맨 앞에 `Match the art style of the attached image, but draw new content.`를 붙입니다.

## 만들고 모으기

1. **1번과 2번만 먼저 만듭니다.** 하나는 자홍 배경, 하나는 초록 배경입니다. 오른쪽 아래에 별(✦) 표시가 없는지도 봅니다.
2. 두 장을 `c:\dev\game\v1\art_inbox\monsters\`에 **표의 파일 이름으로** 저장하고 Claude에게 알려 줍니다. Claude가 배경을 지워 게임에 넣어 보고, 괜찮은지 알려 드립니다.
3. 괜찮으면 나머지 14장을 만들어 같은 폴더에 넣습니다. 마음에 들지 않으면 같은 프롬프트로 몇 번 더 만들어 고릅니다.
4. 프롬프트를 바꿔 썼다면 어떻게 바꿨는지 메모해 둡니다. 출처 기록(`art_extra/CREDITS.md`)에 들어갑니다.

확장자는 png, jpg, webp 무엇이든 됩니다. 크기는 맞추지 않아도 됩니다.

| 순서 | 저장할 이름 | 이름 | 배경 |
| :--- | :--- | :--- | :--- |
| 1 | `wolf_frost` | 서리 늑대 (**먼저 만들 한 장**) | 자홍 |
| 2 | `slime_ember` | 불씨 슬라임 (**먼저 만들 한 장**) | 초록 |
| 3 | `slime_moss` | 이끼 슬라임 | 자홍 |
| 4 | `slime_gold` | 황금 슬라임 | 자홍 |
| 5 | `goblin_miner` | 고블린 광부 | 자홍 |
| 6 | `goblin_shaman` | 고블린 주술사 | 자홍 |
| 7 | `bandit_archer` | 붉은 송곳니 궁수 | 초록 |
| 8 | `treant_bog` | 늪에 잠긴 고목 | 자홍 |
| 9 | `cursed_sapling` | 저주받은 묘목 | 초록 |
| 10 | `crystal_shard` | 깨어난 수정 | 자홍 |
| 11 | `mimic` | 미믹 | 초록 |
| 12 | `skeleton_frost` | 서리 맺힌 해골병 | 자홍 |
| 13 | `cult_zealot` | 성흔교단 광신도 | 초록 |
| 14 | `gargoyle_obsidian` | 흑요석 가고일 | 초록 |
| 15 | `shadow_archer` | 그림자 궁수 | 초록 |
| 16 | `shadow_mage` | 그림자 마도사 | 초록 |

---

## 프롬프트

각 칸을 통째로 복사해 붙여 넣습니다. 앞의 두 문단은 모든 그림에 같고, `Subject`와 `Background`만 다릅니다.

### 1. 서리 늑대 — `wolf_frost` (자홍 배경)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single monster, standing and facing toward the left side of the image, seen in three-quarter view from slightly above. The whole body fits inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other creatures, and no effects floating away from the body.

Subject: Frost Wolf, a lean wolf with pale silver-blue fur, white frost crusted on the tips of its fur and around its paws, and icy blue eyes, in a low stalking pose with its head lowered.

Background: a perfectly flat, solid pure magenta (#FF00FF) background with no gradient, texture or lighting.
```

### 2. 불씨 슬라임 — `slime_ember` (초록 배경)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single monster, standing and facing toward the left side of the image, seen in three-quarter view from slightly above. The whole body fits inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other creatures, and no effects floating away from the body.

Subject: Ember Slime, a small round slime of glowing orange-red gel like cooling embers, with a darker charcoal crust on top, a tiny flame flickering on its head, and mischievous round eyes.

Background: a perfectly flat, solid pure green (#00FF00) background with no gradient, texture or lighting.
```

### 3. 이끼 슬라임 — `slime_moss` (자홍 배경)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single monster, standing and facing toward the left side of the image, seen in three-quarter view from slightly above. The whole body fits inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other creatures, and no effects floating away from the body.

Subject: Moss Slime, a small round slime of glossy moss-green gel, with a soft patch of moss and two or three tiny white flowers growing on its back, and big round friendly eyes. Cute and harmless-looking.

Background: a perfectly flat, solid pure magenta (#FF00FF) background with no gradient, texture or lighting.
```

### 4. 황금 슬라임 — `slime_gold` (자홍 배경)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single monster, standing and facing toward the left side of the image, seen in three-quarter view from slightly above. The whole body fits inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other creatures, and no effects floating away from the body.

Subject: Gold Slime, a small round slime of shiny golden gel with a few gold coins visible inside its body and a bright highlight on its surface, with timid, nervous eyes as if it is about to run away.

Background: a perfectly flat, solid pure magenta (#FF00FF) background with no gradient, texture or lighting.
```

### 5. 고블린 광부 — `goblin_miner` (자홍 배경)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single monster, standing and facing toward the left side of the image, seen in three-quarter view from slightly above. The whole body fits inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other creatures, and no effects floating away from the body.

Subject: Goblin Miner, a short, wiry goblin with olive-green skin, big pointed ears and a long nose, wearing a dented miner's helmet with a small candle lantern and a dirty leather vest, holding a pickaxe over its shoulder and a small sack of ore, with a sly grin.

Background: a perfectly flat, solid pure magenta (#FF00FF) background with no gradient, texture or lighting.
```

### 6. 고블린 주술사 — `goblin_shaman` (자홍 배경)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single monster, standing and facing toward the left side of the image, seen in three-quarter view from slightly above. The whole body fits inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other creatures, and no effects floating away from the body.

Subject: Goblin Shaman, a hunched goblin with grey-green skin, a bone necklace, a feathered wooden mask pushed up on its head and a ragged red cloak, beating a small hand drum with a bone stick, with faintly glowing yellow eyes. Proud, as if it is the biggest one in the room.

Background: a perfectly flat, solid pure magenta (#FF00FF) background with no gradient, texture or lighting.
```

### 7. 붉은 송곳니 궁수 — `bandit_archer` (초록 배경)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single monster, standing and facing toward the left side of the image, seen in three-quarter view from slightly above. The whole body fits inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other creatures, and no effects floating away from the body.

Subject: Red Fang Archer, a human bandit archer with the hood up, worn brown leather armor, and a red scarf marked with a white fang covering the lower face, a quiver stuffed with arrows, drawing a short bow aimed to the left.

Background: a perfectly flat, solid pure green (#00FF00) background with no gradient, texture or lighting.
```

### 8. 늪에 잠긴 고목 — `treant_bog` (자홍 배경)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single monster, standing and facing toward the left side of the image, seen in three-quarter view from slightly above. The whole body fits inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other creatures, and no effects floating away from the body.

Subject: Bog Treant, a heavy old tree creature with dark, wet bark covered in moss and hanging weeds, mud dripping from its root feet, long root-like arms, small mushrooms on its shoulders, and a hollow face with tired but kind glowing amber eyes.

Background: a perfectly flat, solid pure magenta (#FF00FF) background with no gradient, texture or lighting.
```

### 9. 저주받은 묘목 — `cursed_sapling` (초록 배경)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single monster, standing and facing toward the left side of the image, seen in three-quarter view from slightly above. The whole body fits inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other creatures, and no effects floating away from the body.

Subject: Cursed Sapling, a small young tree monster with twisted blue-violet bark, a crown of purple-pink blossoms, thin branch arms, little root feet, and a small angry face in its trunk.

Background: a perfectly flat, solid pure green (#00FF00) background with no gradient, texture or lighting.
```

### 10. 깨어난 수정 — `crystal_shard` (자홍 배경)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single monster, standing and facing toward the left side of the image, seen in three-quarter view from slightly above. The whole body fits inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other creatures, and no effects floating away from the body.

Subject: Awakened Crystal, a cluster of pale cyan-blue crystal shards around a softly glowing core, hovering a little above where the ground would be, with faint rings of light inside the crystals.

Background: a perfectly flat, solid pure magenta (#FF00FF) background with no gradient, texture or lighting.
```

### 11. 미믹 — `mimic` (초록 배경)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single monster, standing and facing toward the left side of the image, seen in three-quarter view from slightly above. The whole body fits inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other creatures, and no effects floating away from the body.

Subject: Mimic, a wooden treasure chest with iron bands and gold trim that is really a monster: the lid opens like a jaw with rows of sharp teeth and a long tongue, a few gold coins and a jewel glint inside, and it stands on short stubby legs with a greedy expression.

Background: a perfectly flat, solid pure green (#00FF00) background with no gradient, texture or lighting.
```

### 12. 서리 맺힌 해골병 — `skeleton_frost` (자홍 배경)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single monster, standing and facing toward the left side of the image, seen in three-quarter view from slightly above. The whole body fits inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other creatures, and no effects floating away from the body.

Subject: Frost Skeleton Soldier, a skeleton royal guard in old plate armor covered with frost and small icicles, holding a round shield with a faded crown emblem and a frost-rimmed sword, with pale blue light in its eye sockets. Loyal and grim.

Background: a perfectly flat, solid pure magenta (#FF00FF) background with no gradient, texture or lighting.
```

### 13. 성흔교단 광신도 — `cult_zealot` (초록 배경)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single monster, standing and facing toward the left side of the image, seen in three-quarter view from slightly above. The whole body fits inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other creatures, and no effects floating away from the body.

Subject: Stigma Cult Zealot, a fanatic in a hooded crimson robe with dark iron trim, holding a curved ritual blade, with a red sigil painted on the back of one hand in imitation of a holy mark. The face is shadowed by the hood except for wild, staring eyes.

Background: a perfectly flat, solid pure green (#00FF00) background with no gradient, texture or lighting.
```

### 14. 흑요석 가고일 — `gargoyle_obsidian` (초록 배경)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single monster, standing and facing toward the left side of the image, seen in three-quarter view from slightly above. The whole body fits inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other creatures, and no effects floating away from the body.

Subject: Obsidian Gargoyle, a winged gargoyle carved from glossy black obsidian with sharp violet highlights, bat-like wings half spread, horns and claws, crouching as if about to leap, with a faint violet glow in its eyes and in thin cracks on its body.

Background: a perfectly flat, solid pure green (#00FF00) background with no gradient, texture or lighting.
```

### 15. 그림자 궁수 — `shadow_archer` (초록 배경)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single monster, standing and facing toward the left side of the image, seen in three-quarter view from slightly above. The whole body fits inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other creatures, and no effects floating away from the body.

Subject: Shadow Archer, a living shadow that copies the shape of a young archer with swept-back hair and a high-collared long coat, drawing a bow aimed to the left. Everything is violet-black shadow with softly smoking edges, and two small glowing crimson eyes.

Background: a perfectly flat, solid pure green (#00FF00) background with no gradient, texture or lighting.
```

### 16. 그림자 마도사 — `shadow_mage` (초록 배경)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single monster, standing and facing toward the left side of the image, seen in three-quarter view from slightly above. The whole body fits inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow under the feet, no scenery, no other creatures, and no effects floating away from the body.

Subject: Shadow Mage, a living shadow that copies the shape of a young mage with a short bob and a feather in her hair, holding an open spellbook whose glowing letters are written backwards. Everything is violet-black shadow with softly smoking edges, and two small glowing crimson eyes.

Background: a perfectly flat, solid pure green (#00FF00) background with no gradient, texture or lighting.
```

### 10번 다시: 깨어난 수정 — `crystal_shard` (자홍 배경)

**완료 (2026-12-23).** 아래 프롬프트로 다시 받은 그림으로 바꿨습니다. 처음 받은 그림은 팔다리가 달린 수정 골렘이었습니다. 이 적은 움직이지 않고 제자리에서 마법을 쏘는 적이므로, 팔다리 없이 공중에 뜬 수정 덩어리로 다시 만듭니다. 받은 그림은 `art_inbox\monsters\crystal_shard.jpg`로 덮어써서 저장합니다.

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Full-body battle sprite of a single magical object-creature, floating in place, seen in three-quarter view from slightly above. The whole thing fits inside the image with a small margin and nothing is cut off. Bold, simple silhouette that still reads clearly when shown small. No ground, no floor, no shadow, no scenery, no other creatures, and no effects floating away from it.

Subject: Awakened Crystal, a living cluster of five to seven sharp pale cyan-blue crystals pointing outward from a softly glowing white-blue core, like a floating geode. Faint rings of light pulse inside the crystals. It has no arms, no legs, no hands, no feet, no head and no face. It must not look like a golem, a person or an animal. It hovers in the air with empty space below it.

Background: a perfectly flat, solid pure magenta (#FF00FF) background with no gradient, texture or lighting.
```

---

## 참고한 글

투명 배경에 관한 내용은 아래 글들을 근거로 했습니다. 구글 공식 문서가 아니므로 AI Studio 화면에서 직접 확인합니다.

- [Digital Trends: Nano Banana 3의 투명 배경과 레이어](https://www.digitaltrends.com/computing/geminis-nano-banana-3-is-here-with-precise-object-edits-image-layers-and-transparent-backgrounds/)
- [Atlas Cloud: Nano Banana 3 투명 배경 사용법](https://www.atlascloud.ai/blog/tips/nano-banana-3-transparent-background)
- [Google AI 개발자 포럼: 배경을 투명하게 하려면](https://discuss.ai.google.dev/t/how-can-i-make-the-background-transparent/111698)
