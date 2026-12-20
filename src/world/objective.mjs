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
    return at('ashen_crypt', '잿빛 유적 아래, 잠들지 못한 왕을 찾아가자', zoneCenter(findById(MAPS.ashen_crypt.triggers, 'trg_crypt_king')));
  }
  if (!flags.starMapFound) {
    return at('lib_lighthouse', '리베른의 등대에서 별지기를 만나자', findById(MAPS.lib_lighthouse.npcs, 'npc_stargazer'));
  }
  const best = state?.world?.tower?.best || 0;
  return at('trial_tower', best < 30 ? `시련의 탑을 올라 보자 (최고 ${best}층)` : '탑은 끝이 없다. 어디까지 오를 수 있을까', null);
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
  const objective = getObjective(state);
  if (!objective.mapId || objective.x === null) return null;
  const here = state?.world?.mapId;
  if (objective.mapId === here) {
    return { x: objective.x, y: objective.y, viaPortal: false, text: objective.text };
  }
  const portal = findPortalToward(here, objective.mapId);
  return portal ? { x: portal.x, y: portal.y, viaPortal: true, text: objective.text } : null;
}
