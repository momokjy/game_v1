/**
 * 지금 무엇을 해야 하는지(목표)와 어디로 가면 되는지(안내 지점)를 한곳에서 계산한다.
 * 필드 HUD의 목표 문구, 나침반 바늘, 미니맵 표식이 모두 이 결과를 쓴다.
 */
import { MAPS, getMap } from '../data/maps.mjs';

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
      return at('ashen_crypt', '왕의 시를 읽고, 네 룬을 계절이 흐르는 순서로 깨우자', findById(MAPS.ashen_crypt.nodes, 'node_crypt_poem'));
    }
    return at('ashen_crypt', '잿빛 유적 아래, 잠들지 못한 왕을 찾아가자', zoneCenter(findById(MAPS.ashen_crypt.triggers, 'trg_crypt_king')));
  }
  if (!flags.starMapFound) {
    return at('lib_lighthouse', '리베른의 등대에서 별지기를 만나자', findById(MAPS.lib_lighthouse.npcs, 'npc_stargazer'));
  }
  const best = state?.world?.tower?.best || 0;
  return at('trial_tower', best < 30 ? `시련의 탑을 올라 보자 (최고 ${best}층)` : '탑은 끝이 없다. 어디까지 오를 수 있을까', null);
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
      if (!f.garretBeaten) return local('외눈의 가렛과 겨뤄 지갑을 되찾자', npc('npc_ware_garret'));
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
      if (!f.swampLanternsLit) return local('길잡이의 묘비를 읽고, 세 등불을 알맞은 순서로 밝히자', node('node_swamp_grave'));
      if (!f.hagDefeated) return local('안개가 걷힌 북서쪽, 늪의 마녀가 사는 집을 찾아가자', trigger('trg_swamp_hag'));
      return null;
    case 'sylphid_woods':
      return f.woodsSpiritPuzzleSolved ? null : local('비석의 노래를 읽고, 세 정령석을 차례대로 깨우자', node('node_woods_stele'));
    case 'ashen_crypt':
      if (!f.cryptRunesSolved) return local('왕의 시를 읽고, 네 룬을 계절 순서로 깨우자', node('node_crypt_poem'));
      return f.cryptKingDefeated ? null : local('묘역 가장 깊은 곳, 잠들지 못한 왕을 찾아가자', trigger('trg_crypt_king'));
    case 'ashen_ruins':
      return f.ruinsResonanceSolved ? null : local('사방 공명의 석판을 읽고, 네 공명석을 모두 밝히자', node('node_ruins_plaque'));
    default:
      return null;
  }
}

/** 필드 왼쪽 위에 보일 목표. 곁길에서는 그곳의 할 일을 먼저, 이야기 목표를 덧붙인다. */
export function getFieldObjective(state) {
  const main = getObjective(state);
  const local = getLocalObjective(state);
  return local ? { ...local, main } : main;
}

/** 현재 지도에서 목표 지도로 가려면 다음에 밟아야 할 포탈. */
export function findPortalToward(fromMapId, toMapId) {
  if (!fromMapId || !toMapId || fromMapId === toMapId) return null;
  const queue = [{ mapId: fromMapId, first: null }];
  const seen = new Set([fromMapId]);
  while (queue.length > 0) {
    const { mapId, first } = queue.shift();
    for (const portal of getMap(mapId)?.portals || []) {
      if (seen.has(portal.targetMap)) continue;
      const step = first || portal;
      if (portal.targetMap === toMapId) return step;
      seen.add(portal.targetMap);
      queue.push({ mapId: portal.targetMap, first: step });
    }
  }
  return null;
}

/**
 * 지금 서 있는 지도에서 가리켜야 할 지점.
 * @returns {{x:number,y:number,viaPortal:boolean,text:string}|null} 타일 좌표
 */
export function getGuidePoint(state) {
  const local = getLocalObjective(state);
  if (local && local.x !== null) return { x: local.x, y: local.y, viaPortal: false, text: local.text, local: true };
  const objective = getObjective(state);
  if (!objective.mapId || objective.x === null) return null;
  const here = state?.world?.mapId;
  if (objective.mapId === here) {
    return { x: objective.x, y: objective.y, viaPortal: false, text: objective.text };
  }
  const portal = findPortalToward(here, objective.mapId);
  return portal ? { x: portal.x, y: portal.y, viaPortal: true, text: objective.text } : null;
}
