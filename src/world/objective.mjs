/**
 * 지금 무엇을 해야 하는지(목표)와 어디로 가면 되는지(안내 지점)를 한곳에서 계산한다.
 * 필드 HUD의 목표 문구, 나침반 바늘, 미니맵 표식, 자동 이동이 모두 이 결과를 쓴다.
 * 길 안내를 켠 의뢰가 있으면 그 의뢰가 이야기 목표보다 앞선다.
 */
import { TILE_SIZE } from '../core/constants.mjs';
import { getEnemyGroup } from '../data/enemies.mjs';
import { nodeRested } from '../data/events.mjs';
import { MAPS, getMap } from '../data/maps.mjs';
import { QUESTS, getQuestProgress } from '../data/quests.mjs';

function findById(list, id) {
  return (list || []).find((e) => e.id === id) || null;
}

function zoneCenter(trigger) {
  if (!trigger) return null;
  return {
    x: trigger.x + Math.floor(((trigger.w || 1) - 1) / 2),
    y: trigger.y + Math.floor(((trigger.h || 1) - 1) / 2),
  };
}

function at(mapId, text, point) {
  return { mapId, text, x: point?.x ?? null, y: point?.y ?? null };
}

/** 이야기 진행도에 따른 현재 목표. */
export function getObjective(state) {
  const flags = state?.flags || {};
  const switches = state?.world?.switches || {};
  const town = MAPS.elmheart_town;
  const road = MAPS.windwhisper_road;
  const woods = MAPS.sylphid_woods;
  const ruins = MAPS.ashen_ruins;
  const sanctum = MAPS.ashen_sanctum;

  if (!flags.introDone) {
    return at('elmheart_town', '엘름하트 마을을 둘러보고 모험 채비를 갖추자', findById(town.npcs, 'npc_guild_greg'));
  }
  if (!flags.ravenJoined) {
    return at('windwhisper_road', '동쪽 바람결 가도를 지나 실피드 정령의 숲으로 향하자', zoneCenter(findById(road.triggers, 'trg_raven_ambush')));
  }
  if (!flags.treantDefeated) {
    if (!switches.sw_woods_vine) {
      return at('sylphid_woods', '숲 서쪽의 에메랄드 정령석을 깨워 덩굴 다리를 놓자', findById(woods.switches, 'sw_woods_vine'));
    }
    return at('sylphid_woods', '다리 너머 숲 심부의 타락한 수호목을 정화하자', zoneCenter(findById(woods.triggers, 'trg_woods_treant')));
  }
  if (!flags.sanctumGateOpen) {
    const crimson = Boolean(switches.sw_seal_crimson);
    const azure = Boolean(switches.sw_seal_azure);
    if (!crimson) {
      return at('ashen_ruins', azure ? '잿빛 유적 서쪽의 홍연 봉인석을 마저 해제하자' : '잿빛 유적 서쪽의 홍연 봉인석을 찾아 해제하자', findById(ruins.switches, 'sw_seal_crimson'));
    }
    return at('ashen_ruins', '잿빛 유적 동쪽의 창공 봉인석을 마저 해제하자', findById(ruins.switches, 'sw_seal_azure'));
  }
  if (!flags.cultCaptainDefeated) {
    return at('ashen_sanctum', '열린 성소로 들어가 수호대장 카르곤을 돌파하자', zoneCenter(findById(sanctum.triggers, 'trg_sanctum_captain')));
  }
  if (!flags.valenDefeated) {
    return at('ashen_sanctum', '심연의 제단에서 대사교 발렌과 결전을 치르자', zoneCenter(findById(sanctum.triggers, 'trg_sanctum_valen')));
  }
  if (!flags.postGame) return { mapId: null, text: '에스텔리아의 여명을 맞이했다', x: null, y: null };
  // 엔딩 뒤: 남은 이야기를 하나씩 가리킨다
  if (!flags.cryptKingDefeated) {
    if (!flags.cryptRunesSolved && state?.world?.mapId === 'ashen_crypt') {
      const p = puzzlePoint(state, MAPS.ashen_crypt, 'node_crypt_poem', 'crypt_runes');
      return at('ashen_crypt', p.read ? '왕의 시대로 네 룬을 계절이 흐르는 순서로 깨우자' : '왕의 시를 읽고, 네 룬을 계절이 흐르는 순서로 깨우자', p.point);
    }
    return at('ashen_crypt', '잿빛 유적 아래, 잠들지 못한 왕을 찾아가자', zoneCenter(findById(MAPS.ashen_crypt.triggers, 'trg_crypt_king')));
  }
  if (!flags.starMapFound) {
    return at('lib_lighthouse', '리베른의 등대에서 별지기를 만나자', findById(MAPS.lib_lighthouse.npcs, 'npc_stargazer'));
  }
  const best = state?.world?.tower?.best || 0;
  const altar = findById(MAPS.trial_tower.nodes, 'ev_tower_altar');
  return at('trial_tower', best < 30 ? `시련의 탑을 올라 보자 (최고 ${best}층)` : '탑은 끝이 없다. 어디까지 오를 수 있을까', altar);
}

/**
 * 차례 퍼즐의 안내 지점. 실마리 비석을 아직 안 읽었으면 비석, 읽었으면 아직 켜지 않은 장치
 * 가운데 가장 가까운 것. 어느 차례가 맞는지는 알려 주지 않는다. 비석 앞만 맴돌지 않게 한다.
 */
function puzzlePoint(state, map, clueId, group, { unlitOnly = true } = {}) {
  const clue = findById(map?.nodes, clueId);
  if (!state?.world?.readTablets?.[clueId]) return { point: clue, read: false };
  const devices = (map?.switches || []).filter((sw) => sw.puzzleGroup === group && !(unlitOnly && state.world.switches?.[sw.id]));
  return { point: nearestTo(devices, state) || clue, read: true };
}

/**
 * 곁길에 들어섰을 때 그곳에서 할 수 있는 일. 이야기 목표가 다른 지도에 있을 때만 알린다.
 * 할 일이 남지 않았으면 null. 지점이 없으면 글만 보이고 바늘은 이야기 목표를 가리킨다.
 */
export function getLocalObjective(state) {
  const here = state?.world?.mapId;
  const map = here ? MAPS[here] : null;
  if (!map || getObjective(state).mapId === here) return null;
  const f = state?.flags || {};
  const has = (id) => (state?.inventory?.[id] || 0) > 0;
  const local = (text, point = null) => ({ ...at(here, text, point), local: true });
  const node = (id) => findById(map.nodes, id);
  const npc = (id) => findById(map.npcs, id);
  const trigger = (id) => zoneCenter(findById(map.triggers, id));
  const exit = (id) => findById(map.portals, id);

  switch (here) {
    case 'liberne_harbor':
      if (!f.garretMet) return local('부두 어귀를 둘러보자. 외눈 소매치기가 나온다고 한다', trigger('trg_lib_pickpocket'));
      if (!f.garretJoined) return local('지갑을 가져간 외눈의 사내는 부두 창고에 숨어 있다', exit('pt_lib_ware'));
      return null;
    case 'lib_warehouse':
      if (!f.garretMet || f.garretJoined) return null;
      if (!f.garretBeaten) return local('외눈의 사내와 겨뤄 지갑을 되찾자', npc('npc_ware_garret'));
      if (!has('key_old_locket')) return local('가렛의 로켓은 안개 늪의 마녀 그리멜다가 가지고 있다');
      return local('늪에서 찾은 로켓을 가렛에게 돌려주자', npc('npc_ware_garret'));
    case 'moon_lake':
      if (!f.mongleJoined) {
        return has('key_pudding')
          ? local('호숫가의 분홍 슬라임에게 푸딩을 건네 보자', npc('npc_mongle'))
          : local('분홍 슬라임은 푸딩을 좋아한다. 엘름하트 여관에서 구하자', npc('npc_mongle'));
      }
      if (!f.lakeQueenDefeated) return local('호수 한가운데에서 호수의 여왕 멜루네와 겨루자', trigger('trg_lake_queen'));
      return null;
    case 'old_mine':
      if (f.golemDefeated) return null;
      if (!f.mineDoorOpen) {
        return has('key_mine_key')
          ? local('브론에게 받은 열쇠로 안쪽 쇠문을 열자', node('ev_mine_door'))
          : local('안쪽 쇠문이 잠겼다. 열쇠는 엘름하트 대장장이에게 있다', node('ev_mine_door'));
      }
      return local('열린 문 너머, 폐광 깊은 곳으로 내려가자', exit('pt_mine_deep'));
    case 'old_mine_deep':
      return f.golemDefeated ? null : local('수정 공동을 지키는 파수 골렘을 멈추자', trigger('trg_mine_golem'));
    case 'mist_swamp':
      if (!f.swampLanternsLit) {
        const p = puzzlePoint(state, map, 'node_swamp_grave', 'swamp_lanterns');
        return local(p.read ? '묘비의 실마리대로 세 등불을 알맞은 순서로 밝히자' : '길잡이의 묘비를 읽고, 세 등불을 알맞은 순서로 밝히자', p.point);
      }
      if (!f.hagDefeated) return local('안개가 걷힌 북서쪽, 늪의 마녀가 사는 집을 찾아가자', trigger('trg_swamp_hag'));
      return null;
    case 'sylphid_woods':
      if (f.woodsSpiritPuzzleSolved) return null;
      {
        const p = puzzlePoint(state, map, 'node_woods_stele', 'woods_spirit_trio');
        return local(p.read ? '비석의 노래대로 세 정령석을 차례대로 깨우자' : '비석의 노래를 읽고, 세 정령석을 차례대로 깨우자', p.point);
      }
    case 'ashen_crypt':
      if (!f.cryptRunesSolved) {
        const p = puzzlePoint(state, map, 'node_crypt_poem', 'crypt_runes');
        return local(p.read ? '왕의 시대로 네 룬을 계절 순서로 깨우자' : '왕의 시를 읽고, 네 룬을 계절 순서로 깨우자', p.point);
      }
      return f.cryptKingDefeated ? null : local('묘역 가장 깊은 곳, 잠들지 못한 왕을 찾아가자', trigger('trg_crypt_king'));
    case 'ashen_ruins':
      if (f.ruinsResonanceSolved) return null;
      {
        // 공명석은 켰다 껐다 하는 장치라 켠 것도 다시 가리킬 수 있다
        const p = puzzlePoint(state, map, 'node_ruins_plaque', 'ruins_resonance', { unlitOnly: false });
        return local(p.read ? '석판에 적힌 대로 네 공명석의 빛을 맞추자' : '사방 공명의 석판을 읽고, 네 공명석을 모두 밝히자', p.point);
      }
    default:
      return null;
  }
}

/** 이 출구로 지금 지나갈 수 있는지. state가 없으면 잠긴 문도 길로 친다. */
function portalOpen(portal, state) {
  return !state || !portal.requiresFlag || Boolean(state.flags?.[portal.requiresFlag]);
}

/** 지도 사이 길. [출발, …,도착] 지도 id 목록. 갈 수 없으면 null. */
export function findRoute(fromMapId, toMapId, state = null) {
  if (!fromMapId || !toMapId) return null;
  if (fromMapId === toMapId) return [fromMapId];
  const prev = new Map([[fromMapId, null]]);
  const queue = [fromMapId];
  for (let head = 0; head < queue.length; head += 1) {
    const mapId = queue[head];
    for (const portal of getMap(mapId)?.portals || []) {
      if (prev.has(portal.targetMap) || !portalOpen(portal, state)) continue;
      prev.set(portal.targetMap, { mapId, portal });
      if (portal.targetMap === toMapId) {
        const route = [toMapId];
        for (let step = prev.get(toMapId); step; step = prev.get(step.mapId)) route.unshift(step.mapId);
        return route;
      }
      queue.push(portal.targetMap);
    }
  }
  return null;
}

/** 현재 지도에서 목표 지도로 가려면 다음에 밟아야 할 포탈. state를 주면 잠긴 문은 건너뛴다. */
export function findPortalToward(fromMapId, toMapId, state = null) {
  const route = findRoute(fromMapId, toMapId, state);
  if (!route || route.length < 2) return null;
  return (getMap(fromMapId)?.portals || []).find((p) => p.targetMap === route[1] && portalOpen(p, state)) || null;
}

// ---------------------------------------------------------------------------
// 의뢰 길 안내
// ---------------------------------------------------------------------------

const REPORT_PLACE = Object.freeze({ maps: ['elmheart_town'], npc: 'npc_guild_greg', text: '엘름하트의 길드장 그레그에게 보고하자' });
const HUNT_WAIT_TEXT = '지금은 보이지 않는다. 다른 곳에 들렀다 오면 다시 나타난다';
const asList = (v) => (v === undefined || v === null ? [] : Array.isArray(v) ? v : [v]);

/** 지도 위 움직이는 것들의 지금 자리. 없으면 지도 자료의 처음 자리로 센다. */
export function guideLive(worldEngine, state) {
  if (!worldEngine || !state) return null;
  return {
    symbols: worldEngine.getActiveSymbols?.(state) || [],
    npcs: worldEngine.getActiveNpcs?.(state) || [],
  };
}

function groupHasEnemy(groupId, enemyIds) {
  return (getEnemyGroup(groupId)?.members || []).some((m) => enemyIds.includes(m.enemyId));
}

/** 이미 다 쓴 조사 지점. 숨은 지점과 이미 켠 장치도 건너뛴다. keep 단계는 몇 번이고 다시 가리킨다. */
function nodeSpent(node, state, place) {
  const flags = state?.flags || {};
  if ((node.requireFlag && !flags[node.requireFlag]) || (node.hideFlag && flags[node.hideFlag])) return true;
  if (state?.world?.switches?.[node.id]) return true;
  if (node.repeat || place.keep) return false;
  return Boolean(state?.world?.collectedNodes?.[node.id] || state?.world?.readTablets?.[node.id]);
}

/** 한 지도 안에서 그 단계를 해낼 수 있는 자리들. ready가 비면 쉬는 자리(rested)라도 돌려준다. */
function placeSpots(place, mapId, state, live) {
  const map = MAPS[mapId];
  if (!map) return { ready: [], resting: [] };
  const here = state?.world?.mapId === mapId;
  const ready = [];
  const resting = [];
  for (const id of asList(place.npc)) {
    const npc = findById(map.npcs, id);
    if (!npc) continue;
    const now = here ? (live?.npcs || []).find((n) => n.id === id) : null;
    ready.push(now && Number.isFinite(now.px)
      ? { x: Math.round(now.px / TILE_SIZE), y: Math.round(now.py / TILE_SIZE), kind: 'npc' }
      : { x: npc.x, y: npc.y, kind: 'npc' });
  }
  for (const id of asList(place.nodes)) {
    const node = findById(map.nodes, id) || findById(map.switches, id);
    if (!node || nodeSpent(node, state, place)) continue;
    const spot = { x: node.x, y: node.y, kind: 'node' };
    if (place.rest && state?.world && !nodeRested(state, id, place.rest)) resting.push(spot);
    else ready.push(spot);
  }
  if (place.trigger) {
    const trg = findById(map.triggers, place.trigger);
    if (trg && !(trg.onceFlag && state?.flags?.[trg.onceFlag])) {
      ready.push({ ...zoneCenter(trg), kind: 'zone', zone: { x: trg.x, y: trg.y, w: trg.w || 1, h: trg.h || 1 } });
    }
  }
  if (place.hunt) {
    const enemyIds = asList(place.hunt);
    // 드물게만 나타나는 무리(chance)는 뒤로 미룬다
    const defs = (map.symbols || [])
      .filter((sym) => groupHasEnemy(sym.groupId, enemyIds) && !(sym.requireFlag && !state?.flags?.[sym.requireFlag]))
      .sort((a, b) => Number(a.chance !== undefined) - Number(b.chance !== undefined));
    const ids = new Set(defs.map((d) => d.id));
    if (here && live?.symbols) {
      for (const sym of live.symbols) {
        if (ids.has(sym.id)) ready.push({ x: Math.round(sym.x / TILE_SIZE), y: Math.round(sym.y / TILE_SIZE), kind: 'hunt' });
      }
    } else {
      for (const sym of defs) {
        if (!state?.world?.defeatedSymbols?.[sym.id]) ready.push({ x: sym.x, y: sym.y, kind: 'hunt' });
      }
    }
    if (!ready.some((p) => p.kind === 'hunt')) for (const sym of defs) resting.push({ x: sym.x, y: sym.y, kind: 'hunt' });
  }
  return { ready, resting };
}

function nearestTo(spots, state) {
  if (spots.length <= 1) return spots[0] || null;
  const px = (state?.world?.x || 0) / TILE_SIZE;
  const py = (state?.world?.y || 0) / TILE_SIZE;
  return spots.reduce((best, s) => (Math.abs(s.x - px) + Math.abs(s.y - py) < Math.abs(best.x - px) + Math.abs(best.y - py) ? s : best));
}

/**
 * 한 단계(place)를 어느 지도의 어느 자리에서 하면 되는지.
 * 지금 있는 지도에 할 자리가 있으면 그곳, 아니면 출구를 가장 덜 지나는 지도.
 */
export function resolvePlace(place, state, live = null) {
  const here = state?.world?.mapId;
  const maps = asList(place.maps || place.map).filter((id) => MAPS[id]);
  if (maps.length === 0) return null;
  const hops = (id) => (id === here ? 0 : (findRoute(here, id, state)?.length ?? Infinity));
  const options = maps
    .map((mapId, order) => ({ mapId, order, hops: hops(mapId), ...placeSpots(place, mapId, state, live) }))
    .sort((a, b) => a.hops - b.hops || a.order - b.order);
  const pick = options.find((o) => o.ready.length > 0) || options.find((o) => o.resting.length > 0) || options[0];
  const waiting = pick.ready.length === 0;
  const spot = pick.mapId === here ? nearestTo(waiting ? pick.resting : pick.ready, state) : (waiting ? pick.resting : pick.ready)[0];
  return {
    mapId: pick.mapId,
    x: spot?.x ?? null,
    y: spot?.y ?? null,
    kind: spot?.kind || null,
    zone: spot?.zone || null,
    waiting: waiting && Boolean(spot),
    reachable: pick.hops !== Infinity,
  };
}

/** 의뢰의 지금 단계. 다 모았으면 길드에 보고하는 단계. */
export function getQuestStep(state, quest) {
  if (!quest) return null;
  const need = quest.requiredCount || 1;
  if (getQuestProgress(state, quest) >= need && state?.quests?.active?.[quest.id]) return REPORT_PLACE;
  return asList(quest.where).find((step) => (!step.until || !state?.flags?.[step.until]) && !(step.untilRead && state?.world?.readTablets?.[step.untilRead])) || null;
}

/** 길 안내를 켠 의뢰. 끝냈거나 맡지 않은 의뢰면 null. */
export function getTrackedQuestId(state) {
  const id = state?.quests?.tracked;
  if (!id || !QUESTS[id]) return null;
  if (!state.quests.active?.[id] || state.quests.completed?.[id]) return null;
  return id;
}

/** 길 안내를 이 의뢰로 바꾼다. null이면 이야기 목표로 돌아간다. 저장에는 quests.tracked 한 칸만 남는다. */
export function setTrackedQuest(state, questId) {
  if (!state) return;
  if (!state.quests) state.quests = { active: {}, progress: {}, completed: {} };
  if (questId && QUESTS[questId]) state.quests.tracked = questId;
  else delete state.quests.tracked;
}

/** 의뢰가 지금 가리키는 곳과 HUD에 쓸 문구. 맡은 의뢰만 계산한다. */
export function getQuestObjective(state, questOrId, live = null) {
  const quest = typeof questOrId === 'string' ? QUESTS[questOrId] : questOrId;
  if (!quest || !state?.quests?.active?.[quest.id] || state.quests.completed?.[quest.id]) return null;
  const step = getQuestStep(state, quest);
  if (!step) return null;
  const spot = resolvePlace(step, state, live);
  if (!spot) return null;
  const need = quest.requiredCount || 1;
  const report = step === REPORT_PLACE;
  const prog = getQuestProgress(state, quest);
  const count = report || need <= 1 ? '' : quest.type === 'tower' ? ` (최고 ${prog}층)` : ` (${prog}/${need})`;
  return {
    ...spot,
    text: `${step.text}${count}`,
    waitText: spot.waiting ? step.waitText || HUNT_WAIT_TEXT : null,
    report,
    quest: true,
    questId: quest.id,
    title: quest.title,
  };
}

/** 의뢰 화면에 보일 장소와 가는 길. 맡기 전에도 보여 준다. */
export function describeQuestPlace(state, quest) {
  const step = getQuestStep(state, quest) || asList(quest?.where)[0];
  if (!step) return null;
  const spot = resolvePlace(step, state);
  if (!spot) return null;
  const here = state?.world?.mapId;
  const route = (findRoute(here, spot.mapId, state) || []).map((id) => MAPS[id]?.name || id);
  return {
    mapId: spot.mapId,
    mapName: MAPS[spot.mapId]?.name || spot.mapId,
    route,
    report: step === REPORT_PLACE,
    reachable: spot.reachable,
  };
}

/** 지금 지도에서 그 목표로 가는 다음 지점(목표 자체, 아니면 다음 출구). */
function pointToward(state, goal) {
  if (!goal?.mapId) return null;
  const here = state?.world?.mapId;
  if (goal.mapId === here) {
    if (goal.x === null || goal.x === undefined) return null;
    return { x: goal.x, y: goal.y, viaPortal: false, text: goal.text, kind: goal.kind || null, zone: goal.zone || null };
  }
  const portal = findPortalToward(here, goal.mapId, state);
  return portal ? { x: portal.x, y: portal.y, viaPortal: true, text: goal.text, kind: 'portal', zone: null, toMapId: goal.mapId } : null;
}

/** 필드 왼쪽 위에 보일 목표. 길 안내 중인 의뢰, 곁길의 할 일, 이야기 목표 차례로 앞선다. */
export function getFieldObjective(state, live = null) {
  const main = getObjective(state);
  const local = getLocalObjective(state);
  const trackedId = getTrackedQuestId(state);
  const quest = trackedId ? getQuestObjective(state, trackedId, live) : null;
  if (quest) return { ...quest, main: local || main };
  return local ? { ...local, main } : main;
}

/**
 * 지금 서 있는 지도에서 가리켜야 할 지점.
 * @returns {{x:number,y:number,viaPortal:boolean,text:string,kind:string|null,zone:object|null}|null} 타일 좌표
 */
export function getGuidePoint(state, live = null) {
  const trackedId = getTrackedQuestId(state);
  if (trackedId) {
    const guide = pointToward(state, getQuestObjective(state, trackedId, live));
    if (guide) return { ...guide, quest: true, questId: trackedId };
  }
  const local = getLocalObjective(state);
  if (local && local.x !== null) return { x: local.x, y: local.y, viaPortal: false, text: local.text, kind: null, zone: null, local: true };
  const objective = getObjective(state);
  const zone = objective.mapId === state?.world?.mapId ? storyZone(objective) : null;
  const guide = pointToward(state, objective);
  return guide && zone && !guide.viaPortal ? { ...guide, kind: 'zone', zone } : guide;
}

/** 이야기 목표가 보스 자리(트리거)면 그 범위. 자동 이동이 그 앞에서 멈추는 데 쓴다. */
function storyZone(objective) {
  for (const trg of MAPS[objective.mapId]?.triggers || []) {
    if (zoneCenter(trg)?.x === objective.x && zoneCenter(trg)?.y === objective.y) {
      return { x: trg.x, y: trg.y, w: trg.w || 1, h: trg.h || 1 };
    }
  }
  return null;
}
