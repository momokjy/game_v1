# 2. 전투 코드 검토

- **본 범위**:
  - `git show b92ab79 -- src/combat src/data/wildlands.mjs`
  - `src/combat/battleEngine.mjs` (`_findFollowupPartner`, `_getPincerDamage`, `_canCounter`, `_computeStrikePreview`, `_resolveOffensiveStrike`, `_resolveFollowups`, `_applyDamage`, `executeAttack`, `executeSkill`, `_executeEnemyTurn`)
  - `src/combat/grid.mjs` (`findPincerPartner`, `findSurroundPartner`, `computeFlankBonus`, `getKnockbackDestination`)
  - `src/combat/ai.mjs` (`pickBestOffensiveAction`, `chooseHeroAutoAction`, `decideEnemyAction`)
  - `src/combat/gearCombat.mjs` (`applyGearOnHit`, `applyGearThorns`), `src/combat/companionCombat.mjs` (`findDashTile`, `dashToTarget`)
  - `src/ui/battleUI.mjs` (`_getPreviewGaugeShifts`)
  - `src/data/wildlands.mjs` (`sk_moon_tide`, `lake_queen`), `src/data/equipment.mjs` / `items.mjs` (`pincer`, `counter`, `thorns` 장비)
  - `tests/v9_review_fixes.test.mjs`, `tests/v9_combat.test.mjs`, `tests/combat_tactical.test.mjs` 및 `npm test`(109개 통과)
  - 별도 Node 재현 스크립트(`r2_combat_repro.mjs`)로 엣지 케이스 8건 직접 실행·재현.

---

## 찾은 문제

| 심각도 | 파일 · 함수 | 문제 | 일어나는 상황 (배치나 순서를 구체적으로) | 확인 정도 | 고칠 방향 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 잘못된 결과 | `src/ui/battleUI.mjs` · `_getPreviewGaugeShifts` / `src/combat/battleEngine.mjs` · `_computeStrikePreview` | 저지 시 행동 지연 `+45`가 **예고에서 두 번 더해져 `-90`으로 표시**됨 | 파수 골렘(`sk_golem_quake` 영창, `poise: 1`)을 카이엔이 기본 공격할 때 `estimateActionPreview`가 이미 `delay: 45`를 넣은 뒤 `_getPreviewGaugeShifts`가 `p.willBreak ? 45 : 0`을 한 번 더 더해 `uiPreviewShift: 90` 반환 | 재현함 | `_getPreviewGaugeShifts`에서 `+ (p.willBreak ? 45 : 0)`를 제거해 `p.delay || 0`만 쓴다. |
| 잘못된 결과 | `src/combat/battleEngine.mjs` · `_resolveOffensiveStrike`, `_resolveFollowups`, `_computeStrikePreview` | 밀치기(`knockback`)가 붙은 근접 기술로 비보스 영창 적을 치면 **예고된 에워싸기/협공과 영창 저지가 실제에서 취소**됨 | 늑대(`wolf_alpha`, `isBoss: false`) `(4,2)` 영창(`poise`가 본 타격 + 4) 상태에서 카이엔 `(3,2)`이 `방패 밀치기(sk_shield_bash)` 시전, 마르코 `(4,3)`이 곁에 서 있음. 예고는 `에워싸기 +20, 저지 54(willBreak: true)`였지만, 밀치기가 늑대를 `(5,2)`로 옮긴 뒤 `_resolveFollowups`가 `target.col === hitCol`을 검사해 **협공 0회, 잔여 저지 4로 영창 유지**됨 | 재현함 | 예고(`_computeStrikePreview`)에서 `knockback`이 막히지 않는 비보스 대상이면 밀치기로 인한 이탈을 반영해 `pincer: null`로 계산하거나, 밀치기 전에 `_resolveFollowups`를 먼저 판정한다. |
| 잘못된 결과 | `src/combat/battleEngine.mjs` · `_computeStrikePreview`, `_resolveFollowups` | 반격 예고(`counter`)가 **장비 반격을 빠뜨리고, 사망·기절·밀치기에는 거짓 경고를 띄움** | (a) 방어 중이 아니어도 `gear.counter` 1.0인 적 정면 공격 시 예고 `counter: false`, 실제 `반격` 발동. (b) HP 1인 방어 적 공격 시 예고 `counter: true`, 실제 적 사망으로 반격 없음. | 재현함 | 예고에서 `gear: true`를 넘기되 확률로 표시하고, `dmg >= target.hp`·확정 밀치기·확정 기절이면 `counter: false`로 내린다. |
| 잘못된 결과 | `src/combat/battleEngine.mjs` · `_getPincerDamage` | 협공·에워싸기 피해가 **동료의 `atk_up`, 대상의 `def_up`·`armor_break`·`방어`를 전부 무시**함 | 마르코에게 `atk_up +35%`, 보스에게 `def_up +35%` + `defending` 또는 `armor_break`를 건 상태에서 `_getPincerDamage` 호출 시 모두 **24 → 24 → 24**로 변화 없음 | 재현함 | `_getPincerDamage`에도 `_getBuffMult(partner, 'atk_up')`, `_getBuffMult(target, 'def_up')`, `getArmorMult(target)`, `target.defending` 배율을 반영한다. |
| 잘못된 결과 | `src/combat/battleEngine.mjs` · `_computeStrikePreview`, `_applyDamage` | 발렌 2형태 경계(`<= 45%`)를 본 타격이 넘으면 **예고한 협공 피해가 실제에서 약 1/5로 급감**함 | 발렌 HP가 `45% + 5`일 때 카이엔 `(4,2)`·마르코 `(6,2)` 협공. 예고는 `56`이었으나 본 타격이 2형태 전환과 수정 소환을 일으킨 뒤 `_resolveFollowups`가 실행되어 실제 협공 피해가 **`10`**만 들어감(`phaseGuard * 0.35` + 수정 장갑 `0.5` 중복) | 재현함 | 예고 시점에 `phaseGuard`/`gate` 경계 도달 여부를 주석/아이콘으로 알리거나, 2형태 전환 시점을 `_resolveFollowups` 이후(`_afterScene`)로 미룬다. |
| 잘못된 결과 | `src/combat/battleEngine.mjs` · `_executeEnemyTurn` (`charge_release`) | 곁길 보스 3종(골렘·멜루네·오르덴)의 패턴 기술이 **피격 타일 VFX 없이 터짐** | `if (!skill.pattern) this._emitVfx(...)`로 건너뛰는데, 세 보스의 패턴 기술은 `ULTIMATES` 전용 장면도 없음(코드 확인) | 추정 | `ULTIMATES[skill.id]`가 없는 패턴 기술은 기본 `skill.vfx`를 타일마다 재생한다. |
| 균형 | `src/data/equipment.mjs`, `src/combat/grid.mjs` · `findSurroundPartner`, `src/combat/battleEngine.mjs` · `_getPincerDamage` | `인연의 성흔석(pincer: +0.9)` 1개와 반격 장비 중첩(합 100%)이 **한 명의 앵커 근접 동료에게 과도한 이득을 몰아줌** | 브론 1명만 `eq_relic_bond(+90%)`를 끼고 보스 곁에 서도 `findSurroundPartner`가 매번 최고 공격력 아군(브론)을 고르고 `Math.max(partner, lead)`를 쓰므로 카이엔·마르코 턴의 에워싸기가 `29 → 56`(+93%)이 되어 **일반 협공(49)보다 세짐**. 마르코는 `eq_bastion_lance`(40%)+`eq_border_plate`(25%)+`eq_relic_mirror`(35%)로 **확정 100% 반격(67 피해) + 가시 15%** 달성 | 재현함 | `pincer` 장비의 공유 기준을 `lead`와 `partner` 중 최댓값 대신 평균 또는 `partner` 본인 장비 기준으로 바꾸고, `eq_relic_bond`(+0.9)와 `gear.counter` 상한(예: 0.65)을 둔다. |
| 균형 | `src/combat/ai.mjs` · `pickBestOffensiveAction`, `src/data/wildlands.mjs` · `sk_moon_tide` | 멜루네가 **혼자 선 원거리 대상(거리 4)에게 `달물결`(8 MP, 0.9배)을 낭비**함 | 멜루네 `(8,2)`, `mov: 0`, 레이븐 1명 `(4,2)`(거리 4). 기본 공격과 `여왕의 입맞춤` 사거리가 3이라 0개 대상인 반면, `달물결` 십자 끝이 거리 4에 닿아 빈 칸 `(5,2)`에 `sk_moon_tide` 시전 | 재현함 | `pickBestOffensiveAction`에서 광역 주문(`shape === 'cross'`)이 1명만 맞히고 약한 배율(<1.0)이면 감점하거나, 멜루네의 단일 공격 사거리를 `4`로 맞춘다. |
| 사소함 | `src/combat/grid.mjs` · `findPincerPartner`, `findSurroundPartner` | 큰 그림 보스도 **논리 격자는 1×1 칸만 점유** | `lake_queen`은 그림 크기 `48×48`이나 점유 칸은 `"8,2"` 한 칸뿐. 다른 대형 보스도 화면상 몸체가 이웃 칸에 걸치는데 인접 판정은 중심 좌표 1칸 기준 | 재현함 | 대형 보스 바닥에 현재 논리 점유 칸 테두리(그림자 링)를 분명히 그려 판정 위치를 시각화한다. |
| 사소함 | `src/combat/ai.mjs` · `chooseHeroAutoAction` | 자동 전투가 **에워싸기 점수(12)와 협공(24)을 기본 공격에만 주고, 기술/기절·장비 반격은 계산하지 않음** | `chooseHeroAutoAction`의 `breakBonus`에도 `+8 / +12` 협공·에워싸기 저지 보너스가 빠졌고, `partner`가 기절(`stun`) 상태여도 `findPincerPartner` / `findSurroundPartner`에 `awake` 필터를 넘기지 않아 허위 점수 부여 | 추정 | `ai.mjs`에서 `awake = u => !hasStatus(u, 'stun')` 필터를 넘기고 `breakBonus`에 협공(+12)/에워싸기(+8) 저지량을 포함한다. |

---

## 질문에 대한 답

**1. 공격 전에 보여 주는 예고(`_computeStrikePreview`)와 실제 결과(`_resolveFollowups`)가 어긋나는 경우가 있습니까?**
- **예, 다섯 가지 이상 어긋남을 직접 재현·확인했습니다.**
  1. **밀치기(`knockback`)**: 비보스 영창 적(`wolf_alpha`)을 밀치면 `_resolveOffensiveStrike`에서 먼저 이동시킨 뒤 `_resolveFollowups`가 원좌표(`hitCol, hitRow`) 일치 여부를 검사하므로, 예고됐던 **에워싸기 + 저지(`willBreak: true`)가 통째로 취소**됩니다(`REPRO_1_KB_CANCEL`).
  2. **저지 지연 중복**: `_getPreviewGaugeShifts`가 이미 `_computeStrikePreview`에 포함된 `+45`를 한 번 더 더해 **`-90`으로 표시**합니다(`REPRO_2_DOUBLE_BREAK_DELAY`).
  3. **반격 예고**: 장비 반격(`gear.counter`)을 빼먹고, 본 타격에 죽거나 밀려나는 방어 적에게도 `counter: true`가 뜹니다(`REPRO_3a`, `REPRO_3b`).
  4. **버프·방어 무시**: `_getPincerDamage`가 `atk_up`, `def_up`, `armor_break`, `defending`을 모두 무시합니다(`REPRO_4_PINCER_IGNORES_MODS`). (예고와 실제가 둘 다 같은 함수를 써서 숫자 자체는 맞지만, 정작 게임 규칙 직관과 어긋납니다.)
  5. **발렌 2형태 경계 / `phaseGuard`**: 본 타격이 45% 경계를 넘으면 수정이 즉시 소환되어 예고 협공 피해 `56`이 실제 **`10`**으로 급감합니다(`REPRO_6_VALEN_MID_STRIKE_PINCER`).

**2. 따라 치기나 반격이 끝없이 이어지거나, 한 번에 두 번 나가거나, 쓰러진 유닛이 치는 경우가 있습니까?**
- **무한 연쇄는 없음**: `_resolveFollowups`는 `_applyDamage`만 직접 호출하며 `_resolveOffensiveStrike`를 재호출하지 않으므로, 반격이나 협공이 또 다른 협공/반격을 부르는 무한 루프 구조는 아닙니다(코드 확인).
- **사망 유닛 공격 방지**: `findPincerPartner`·`findSurroundPartner` 모두 `isUnitAlive(u)`를 검사하고, 반격도 `attacker.hp > 0 && defender.hp > 0`을 확인하므로 쓰러진 유닛이 되받아치는 일은 없습니다.
- **이중 발동 여부**: 한 번의 본 타격에서 `findPincerPartner`가 있으면 `findSurroundPartner`는 부르지 않으므로 협공과 에워싸기가 동시에 2회 나가지는 않습니다. 다만 `gear.double`(연격)이 별도로 붙어 있으면 `_resolveFollowups` 직전에 `applyGearOnHit`이 추가 타격을 1회 더 넣을 수 있습니다(설계 의도, 단 `연격 + 협공 + 반격 + 가시`가 한 턴에 연달아 떠서 연출 대기 시간이 길어질 수 있음 — 추정).

**3. 여러 칸을 차지하는 큰 보스에서 ‘마주 섬’과 ‘곁에 붙음’ 판정이 맞습니까?**
- **논리적으로는 1×1이라 일관되지만, 시각적으로는 어긋날 수 있습니다.** `lake_queen`·`mine_golem`·`skeleton_king`·`boss_corrupted_treant` 등은 이미지 크기(`width: 48, height: 48~56`, 추가 원화 `512×512`)가 크지만, 격자 점유와 `manhattan === 1` 판정은 **전부 단일 칸 `(col, row)` 기준**입니다(`REPRO_7_BOSS_SIZE`). 플레이어가 보스의 뻗은 팔이나 망토 칸을 인접 칸으로 착각할 여지가 있으므로, 보스 발밑의 1×1 점유 칸 테두리를 더 또렷하게 보여 주어야 합니다.

**4. 이 규칙으로 보스를 너무 쉽게 만드는 배치나 장비 조합이 있습니까? 수치로 보여 주세요.**
- **예, ‘앵커 1인 집중’ 조합이 수치를 크게 왜곡합니다.**
  - `eq_relic_bond`(`인연의 성흔석`)는 **협공 피해 `+90%` (`pincer: 0.9`)**를 줍니다. `_getPincerDamage`가 `Math.max(partner.gear.pincer, lead.gear.pincer)`를 쓰기 때문에 **브론 1명에게만 끼워도** 카이엔·마르코가 때릴 때 브론이 곁에서 거드는 **에워싸기가 `29 → 56` (+93%)**으로 뛰며, 장비 없는 **정면 협공(`49`)보다 곁 에워싸기(`56`)가 더 강해집니다.**
  - 게다가 `findSurroundPartner`가 매번 `atk`가 가장 높은 아군을 고정 선택하므로, 한 명에게 `인연의 성흔석` + `CP` 보조를 몰아주면 동료 3명의 매 턴마다 **무료 피해 `56` + `CP +6` + `저지 +8`**이 그 한 명에게 쏟아집니다.
  - 반격 장비도 **`eq_bastion_lance`(40%) + `eq_border_plate`(25%) + `eq_relic_mirror`(35%) = 반격 확률 `1.00` (100%!) + 가시 `15%`**가 중첩되어, 방어 태세를 취하지 않고도 정면 근접 물리 타격마다 **파수 골렘 기준 `67` 확정 반격 피해** + 가시 반사가 나갑니다.
  - 단, 실제 `r2_boss_sim.mjs`에서 `crypt_king(도전)` 상대로 자동 전투를 돌렸을 때는 AI가 마법·광역·회피 패턴에 말려들며 `BASE_MELEE` 13턴 패배 / `STACKED_MELEE` 18턴 패배(5턴 더 버팀)로 나타났습니다. 즉, **수동 플레이에서 근접 물리 보스 상대로 극단적인 효율이 나오는 잠재 균형 문제**로 분류합니다.

**5. 멜루네가 달물결을 의도대로(여럿이 모였을 때) 씁니까? 혼자 선 대상에게 낭비합니까?**
- **여럿이 모였을 때는 잘 쓰지만, 거리 4에 혼자 선 대상에게도 낭비합니다.**
  - `pickBestOffensiveAction`이 `sk_moon_tide`(십자, `power 0.9`, `range 3`)를 평가할 때 2명 이상 맞으면 `multiHitBonus`(+45)가 더해져 `여왕의 입맞춤`(1.4배)을 확실히 이깁니다. (`r2_boss_sim.mjs`에서도 탱커 4인 근접 편성 상대로 **`달물결` 4회**, 원거리 분산 편성 상대로 **1회** 시전 확인.)
  - 그러나 십자 범위 끝이 **거리 4**까지 닿아, 기본 공격·`여왕의 입맞춤`(사거리 3)이 닿지 않는 **거리 4의 혼자 선 영웅**에게도 빈 칸 `(5,2)`를 중심으로 `달물결`(8 MP, 0.9배)을 낭비 시전합니다(`REPRO_5_MELUNE_LONE_DIST4`).

**6. `tests/`의 시험이 이 규칙을 충분히 덮습니까? 빠진 시험은 어떤 상황을 확인해야 하는지 적어 주세요.**
- 현재 `tests/v9_review_fixes.test.mjs`에는 *에워싸기 1건(카이엔·마르코 기본 배치, 적 편 미발동, 배율 비교)*만 있고, 아래 핵심 경계 시험이 빠져 있습니다.
  1. **밀치기(`knockback`) + 협공/에워싸기 예고와 실제 결과 일치 시험** (비보스 영창 적 대상).
  2. **UI 턴 순서 지연 예고(`_getPreviewGaugeShifts`)가 저지 시 `+45`를 중복 가산하지 않는지** 검증하는 시험.
  3. **반격 예고(`_computeStrikePreview.counter`)가 사망·기절·밀치기·반격 장비 상황에서 실제와 맞는지** 시험.
  4. **기절(`stun`) 상태인 동료가 `ai.mjs` 자동 전투에서 협공/에워싸기 파트너로 잡히지 않는지** 시험.
  5. **발렌 2형태 경계 타격 시 협공 피해와 `phaseGuard`/수정 장갑 적용 순서** 시험.
  6. **멜루네 `달물결`이 거리 4 혼자 선 대상에게 낭비되지 않는지** AI 선택 시험.
  7. **`gear.pincer` 장비 1개 공유 및 `gear.counter` 100% 중첩 상한** 검증 시험.

**7. 그 밖에 전투 코드에서 눈에 띈 문제가 있다면 중요한 것만 적어 주세요.**
- **곁길 보스 3종 패턴 타격 연출 누락(`_executeEnemyTurn`, `charge_release`)**: 앞서 표에 적은 대로 `!skill.pattern` 조건 때문에 `mine_golem`·`lake_queen`·`skeleton_king`의 대표 패턴 기술들이 전용 장면도, 일반 타격 VFX도 없이 피해 숫자만 뜬다(추정 — 실화면 발동 프레임 전체 청취/관찰 미실시).
- **적 단일 물리 기술의 협공 허용(`allowPincer: (skill.shape || 'single') === 'single'`)**: 적이 1칸짜리 물리 기술을 쓸 때도 협공이 나가는 것은 일관되지만, `battleEngine.mjs`의 `_resolveFollowups` 로그 메시지가 적/아군 구분 없이 같은 문구를 써서 플레이어가 적의 협공 조건을 한눈에 읽기 어렵다.
- **내부 `hero.hp > hero.maxHp` 상태 유지(`1_play.md` 연동)**: 전투 밖에서는 UI가 장비 합산 최대치로 클램핑해 보여주나, 데이터 구조상 `hero.maxHp`가 장비 미포함 기본치이므로 새 코드를 짤 때 `hero.hp / hero.maxHp` 비율 계산 버그가 재발할 위험이 크다.
