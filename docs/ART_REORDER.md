# 그림 다시 주문서: 별 표시가 남은 10장 (Google AI Studio용)

> **완료 (2026-12-23).** Google AI Studio의 Nano Banana 3로 아래 프롬프트를 그대로 써서 만든 10장을 받아, 별이 없는 것을 확인하고 `art_extra/`에 넣었습니다.

Google AI Studio에서 직접 그림을 만들 때 보는 안내서입니다. 아래 프롬프트를 복사해 붙여 넣고, 받은 그림을 한 폴더에 모아 두면 됩니다. 크기 맞추기, 별 확인, 게임에 넣기는 Claude가 합니다.

## 왜 다시 만드나

지난번에 받은 27장 가운데 10장의 오른쪽 아래에 생성 도구가 붙인 반투명한 별(✦)이 있습니다. 유료 앱에 넣으려면 이 표시가 없는 그림이 필요합니다. 장면과 구도는 지금 그림이 좋으므로 같은 내용으로 다시 만듭니다.

## 시작하기 전에: 별이 붙지 않게

- **결제가 켜진 API 키를 씁니다.** AI Studio에서도 무료로 쓰면 별이 붙는다는 보고가 많습니다. 결제가 켜진 구글 클라우드 프로젝트의 API 키를 연결하면 별이 붙지 않는다는 보고가 대부분입니다. 다만 구글 공식 문서에서는 확인하지 못했고, 키를 바꿔도 별이 남았다는 보고도 하나 있습니다. 그림마다 요금이 듭니다.
- **한 장만 먼저 만들어 봅니다.** 아래 1번(붉은 갈기)을 만들어 내려받고, 오른쪽 아래 구석을 크게 확대해 봅니다. 별이 있으면 나머지를 만들지 말고 Claude에게 알려 주세요.
- **별을 지우거나 덧칠하거나 잘라 내지 않습니다.** 구글의 생성 AI 사용 정책과 부딪칠 수 있고, 출처 기록과도 맞지 않습니다. 별이 나온 그림은 버립니다.
- 눈에 보이지 않는 표식(SynthID)과 출처 정보는 어떻게 만들어도 그림에 남습니다. 지우거나 숨기지 않습니다.

**다른 길.** Gemini 앱에는 보이는 표시를 끄는 '미디어 워터마크' 설정이 생겼다고 합니다. 법으로 표시를 요구하는 나라에서는 이 설정이 나오지 않으며, 한국에서 보이는지는 확인하지 못했습니다.

## 설정

| 항목 | 값 |
| :--- | :--- |
| 모델 | 이미지 모델(Nano Banana 계열). Pro가 있으면 Pro |
| 해상도 | 2K를 고를 수 있으면 2K |
| 비율 | 초상화 4장은 **1:1**, 나머지 6장은 **16:9** |
| 대화 | 그림마다 **새 대화**에서 만듭니다. 앞 그림을 따라 하지 않게 하려는 것입니다 |

> **덧붙임 (2026-12-23).** 아래에 적은 원화 세 장은 생성 지시문에 기존 상용 게임 이름이 들어 있었거나(초상화, 타이틀), 그런 지시문의 참고 그림으로 쓰인 그림입니다(가도 배경. 생성 기록은 찾지 못함). 이제 참고 그림으로 쓰지 않습니다([주인공 주문서](ART_ORDER_HEROES.md)의 "꼭 지킬 것"). 세 파일 모두 같은 날 게임 이름 없는 새 그림으로 바뀌었습니다.

**참고 그림(선택).** 기존 원화와 화풍을 더 가깝게 맞추고 싶으면, 프롬프트와 함께 아래 그림 하나를 올리고 프롬프트 맨 앞에 `Match the art style of the attached image, but draw new content.`를 붙입니다. 원화를 구글에 올려도 괜찮을 때만 합니다.

- 초상화: `assets/portraits/kaien.png`
- 전투 배경: `assets/battle_road.png`
- 타이틀: `assets/portraits/title_bg.png` (이때는 `Continue the scene of the attached image.`를 붙입니다)

**`art_extra/` 안의 지금 그림 10장은 올리지 않습니다.** 별까지 따라 그릴 수 있습니다.

## 만들고 모으기

1. 아래 1번을 만들어 별이 없는지 확인합니다.
2. 나머지 9장을 만듭니다. 마음에 들지 않으면 같은 프롬프트로 몇 번 더 만들어 고릅니다.
3. 고른 그림을 `c:\dev\game\v1\art_inbox\` 폴더에 **표의 파일 이름으로** 저장합니다. 확장자는 png, jpg, webp 무엇이든 됩니다. 크기는 맞추지 않아도 됩니다.
4. 프롬프트를 바꿔 썼다면 어떻게 바꿨는지, 그리고 쓴 모델 이름과 날짜를 메모해 둡니다. 출처 기록(`art_extra/CREDITS.md`)에 들어갑니다.
5. Claude에게 "art_inbox에 넣었다"고 알려 줍니다.

Claude는 받은 그림마다 별이 없는지 확대해 확인하고, 크기를 맞춰(초상화 448×448, 나머지 1280×720) `art_extra/`의 같은 이름 파일과 바꿉니다. 그다음 출처 기록을 고치고, `npm run art:extra`로 묶어 게임 화면에서 확인합니다.

| 순서 | 저장할 이름 | 비율 | 내용 |
| :--- | :--- | :--- | :--- |
| 1 | `wolf_alpha.png` | 1:1 | 붉은 갈기 초상화 (**먼저 만들 한 장**) |
| 2 | `shadow_knight.png` | 1:1 | 그림자 기사 초상화 |
| 3 | `skeleton_king.png` | 1:1 | 잿빛 왕 오르덴 초상화 |
| 4 | `swamp_hag.png` | 1:1 | 늪의 마녀 그리멜다 초상화 |
| 5 | `lake.png` | 16:9 | 밤의 은월 호수 전투 배경 |
| 6 | `mine.png` | 16:9 | 폐광 전투 배경 |
| 7 | `swamp.png` | 16:9 | 안개 늪 전투 배경 |
| 8 | `crypt.png` | 16:9 | 지하 묘역 전투 배경 |
| 9 | `tower.png` | 16:9 | 시련의 탑 전투 배경 |
| 10 | `title.png` | 16:9 | 타이틀 배경 |

---

## 프롬프트

각 칸을 통째로 복사해 붙여 넣습니다. 앞부분의 화풍 문장은 모든 그림에 같습니다.

### 1. 붉은 갈기 — `wolf_alpha.png` (1:1)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square boss portrait for a dialogue box: head and shoulders, the face in the center, a little empty space above the head, looking at the viewer. Background: a smooth dark gradient from deep purple to dark crimson, with no objects.

Subject: Crimson Mane, a huge alpha wolf with dark crimson fur. One ear is torn and notched, the eyes glow amber-red, the thick mane rises around the neck like flames, and the mouth is open in a snarl showing sharp fangs. Fierce and proud.
```

### 2. 그림자 기사 — `shadow_knight.png` (1:1)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square boss portrait for a dialogue box: head and shoulders, the face in the center, a little empty space above the head, looking at the viewer. Background: a smooth dark gradient from deep purple to dark crimson, with no objects.

Subject: the Shadow Knight, a living shadow that copies the shape of a young knight hero: short messy hair, steel shoulder armor over a dark tunic, a long scarf around the neck. Everything is violet-black shadow; the face is a dark silhouette with two glowing crimson eyes, and the ends of the scarf dissolve into drifting black smoke. Silent and eerie.
```

### 3. 잿빛 왕 오르덴 — `skeleton_king.png` (1:1)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square boss portrait for a dialogue box: head and shoulders, the face in the center, a little empty space above the head, looking at the viewer. Background: a smooth dark gradient from deep purple to dark crimson, with no objects.

Subject: Orden, the Ashen King, a skeleton king who has ruled his tomb for three hundred years. A tarnished gold crown, a tattered crimson mantle over dark, worn plate armor, pale blue frost light in the eye sockets, and a thin layer of frost on the bones and armor. Dignified and sorrowful rather than scary.
```

### 4. 늪의 마녀 그리멜다 — `swamp_hag.png` (1:1)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Square boss portrait for a dialogue box: head and shoulders, the face in the center, a little empty space above the head, looking at the viewer. Background: a smooth dark gradient from deep purple to dark crimson, with no objects.

Subject: Grimelda, the Swamp Hag, a hunched old witch with long wild grey hair with twigs caught in it. Mossy green-brown rags, and many stolen trinkets hanging from her neck and clothes: pocket watches, lockets, spoons and keys. A greedy, sly grin, one bony hand raised, and thin pale green mist curling around her.
```

### 5. 밤의 은월 호수 — `lake.png` (16:9)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Battle map background for a tactics RPG. Seen from above at a steep angle, like the floor of a game map; no horizon and no sky. The central area, about three quarters of the width and two thirds of the height, is open, flat, evenly lit floor of medium brightness with nothing on it, because characters and a grid will be drawn on top. Put all props only along the outer edges. No people or creatures.

Place: the shore of the Silver Moon Lake at night. Wet stone paving shining softly in moonlight. Along the top edge, dark lake water with moonlight reflections; along the side edges, blue-tinted trees, reeds and a few small red flowers.
```

### 6. 폐광 — `mine.png` (16:9)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Battle map background for a tactics RPG. Seen from above at a steep angle, like the floor of a game map; no horizon and no sky. The central area, about three quarters of the width and two thirds of the height, is open, flat, evenly lit floor of medium brightness with nothing on it, because characters and a grid will be drawn on top. Put all props only along the outer edges. No people or creatures.

Place: an abandoned mine. Floor of packed earth and gravel. Along the edges, wooden support beams, broken mine-cart rails, a coil of rope, warm orange lanterns and glowing blue crystals in the rock.
```

### 7. 안개 늪 — `swamp.png` (16:9)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Battle map background for a tactics RPG. Seen from above at a steep angle, like the floor of a game map; no horizon and no sky. The central area, about three quarters of the width and two thirds of the height, is open, flat, evenly lit floor of medium brightness with nothing on it, because characters and a grid will be drawn on top. Put all props only along the outer edges. No people or creatures.

Place: a misty swamp. Floor of mossy damp earth crossed by a few flat wooden boardwalk planks. Along the edges, dead twisted trees, dark bog pools and drifting pale green mist.
```

### 8. 지하 묘역 — `crypt.png` (16:9)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Battle map background for a tactics RPG. Seen from above at a steep angle, like the floor of a game map; no horizon and no sky. The central area, about three quarters of the width and two thirds of the height, is open, flat, evenly lit floor of medium brightness with nothing on it, because characters and a grid will be drawn on top. Put all props only along the outer edges. No people or creatures.

Place: an underground crypt. Floor of large grey flagstones with frost in the cracks. Along the edges, stone coffins with carved lids, arched burial niches, broken pillars, urns and pale blue candles.
```

### 9. 시련의 탑 — `tower.png` (16:9)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Battle map background for a tactics RPG. Seen from above at a steep angle, like the floor of a game map; no horizon and no sky. The central area, about three quarters of the width and two thirds of the height, is open, flat, evenly lit floor of medium brightness with nothing on it, because characters and a grid will be drawn on top. Put all props only along the outer edges. No people or creatures.

Place: the top floor of the Tower of Trials. A large circular marble floor inlaid with thin gold and silver lines of constellations and star maps. Along the edges, marble pillars, stone balustrades, stairs going down, and braziers burning with pale blue starlight flames.
```

### 10. 타이틀 배경 — `title.png` (16:9)

```
Original artwork for a fantasy role-playing game. 1990s Japanese fantasy anime illustration style: crisp dark-brown line art, two to three steps of cel shading with a subtle painterly texture, muted but rich colors, light from the upper left. No text, letters, signature, logo, watermark, frame or border anywhere in the image.

Title screen key art. A peaceful frontier town seen from a grassy hilltop at a crimson sunset: a cathedral with twin spires, red-roofed houses, stone town walls, a river with arched stone bridges, forested hills and distant mountains. A large red crystal floats high in the sky, glowing softly.

In the foreground on the hilltop, four young adventurers seen from behind, about to set out: on the left, a red-haired knight with a red scarf and silver shoulder armor, and a priestess with long blonde hair in white robes holding a staff; on the right, a silver-haired archer in a dark long coat, and a mage with a short brown bob and a green feather in her hair, wearing green clothes.

Keep the upper middle of the sky calm and simple, because the game title will be written there. Keep the lower middle of the image open and uncluttered, because menu buttons will sit there.
```

---

## 참고한 글

별 표시와 결제 키에 관한 내용은 아래 글들을 근거로 했습니다. 구글 공식 문서가 아니므로 첫 장에서 직접 확인합니다.

- [Google AI 개발자 포럼: 보이는 별 표시에 관한 글](https://discuss.ai.google.dev/t/regression-forced-visible-star-watermark-breaks-gemini-nano-banana-pro-image-to-image-and-flow-frame-to-video-workflows/114193)
- [Gemini API로 그림을 만들며 겪은 문제 (결제 키와 별 표시)](https://note.com/regal_marten5720/n/n39826a8914c6?hl=en)
- [Gemini 앱의 보이는 워터마크 끄기 설정 (TechRadar)](https://techradar.com/ai-platforms-assistants/gemini/gemini-now-lets-you-turn-off-the-visible-watermark-on-your-ai-creations-heres-how-to-do-it-and-how-your-content-is-still-flagged-as-ai)
- [별 표시를 잘라 내도 되는지에 관한 Gemini 커뮤니티 글](https://support.google.com/gemini/thread/415574967/is-it-okay-to-remove-or-crop-out-the-watermark-on-nano-banana-generated-images?hl=en)
