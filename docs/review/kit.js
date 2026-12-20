// 검토용 시작 도구. 게임 화면에서 개발자 도구(F12)의 콘솔에 통째로 붙여 넣는다.
// 지금 하던 게임을 새 게임으로 바꾼다. 반드시 시크릿 창이나 별도 브라우저에서 쓴다.
//
//   kit(5, 2)              레벨 5 동료 전원, 2티어까지의 장비로 엘름하트에서 시작
//   fight('mine_golem')    바로 전투. 이름은 REVIEW_REQUEST.md 의 표 참고
//   go('liberne_harbor')   지도 이동
//   hard('hard')           난이도: story / normal / hard / nightmare
(() => {
  const gear = {
    1: 'bronze_sword oak_staff hunter_bow apprentice_tome leather_mail acolyte_robe hunter_falchion willow_wand short_bow guard_spear pine_lute forge_hammer rusty_dirk jelly_bell iron_cap leather_hood flower_crown traveler_cloak iron_bracer silver_earring relic_ember relic_frost',
    2: 'steel_sword silver_staff composite_bow iron_brigandine mage_coat ranger_vest spirit_ring guard_talisman ember_grimoire boar_spear swallow_harp iron_maul twin_fang honey_bell visor_helm feather_hat witch_hat lucky_ribbon slime_cap chainmail ruby_ring ice_ring storm_ring antidote_charm fireproof_charm scholar_lens relic_storm relic_light relic_shadow relic_lion relic_spring relic_feast',
    3: 'sage_tome gale_boots power_crest lucky_coin ember_blade moonwater_blade pilgrim_staff frostbell_staff viper_bow glacier_grimoire thunder_grimoire tower_lance river_harp quake_maul venom_stiletto horned_helm wolf_hood silver_circlet thorn_plate wolf_coat phoenix_robe vampire_ring berserk_ring holy_rosary night_brooch clear_orb swift_anklet treasure_compass wolf_fang relic_fang relic_hunter relic_wall',
    4: 'crimson_sword saint_staff sylph_bow astral_tome knight_plate saint_robe sylph_cloak crimson_pendant mountain_cleaver bloodoath thornrose_staff storm_bow long_watch field_notes black_pages frost_glaive charger_pike victory_lute magma_hammer gambler_knife thunder_bell bandit_mask golem_plate shadow_garb moon_robe moon_pendant thief_gloves hourglass golem_core relic_mirror relic_gale relic_breaker relic_bond',
    5: 'oathkeeper worldtree_staff verdict_rod harpy_bow worldtree_bow tidal_codex bastion_lance siren_harp golem_fist phantom_edge royal_bell border_helm sage_mitre skull_mask border_plate bone_mail star_robe worldtree_mail relic_phoenix relic_seed relic_tear relic_crown',
    6: 'dawnsword dawnstaff starfall_bow origin_codex sunward_spear endless_song mountain_heart moonless_fang rainbow_bell dawn_tiara dawn_raiment dawn_ring relic_abyss',
  };
  const app = globalThis.__GAME__.app;
  globalThis.kit = (level = 5, tier = 2) => {
    app.startNewGame({ skipIntro: true });
    const s = app.gameState;
    s.party = [];
    s.reserve = [];
    for (const heroId of ['kaien', 'seria', 'raven', 'aira', 'marco', 'ellen', 'bron', 'garret', 'mongle']) {
      app._handleDialogueAction({ type: 'recruit', heroId, level });
    }
    for (const f of ['introDone', 'ravenJoined', 'airaJoined', 'marcoJoined', 'ellenJoined', 'bronJoined', 'garretJoined', 'mongleJoined']) s.flags[f] = true;
    s.gold = 5000;
    for (let t = 1; t <= tier; t += 1) for (const id of (gear[t] || '').split(' ')) if (id) s.inventory['eq_' + id] = 1;
    Object.assign(s.inventory, { it_herb_medium: 9, it_ether_small: 9, mat_iron_ore: 30, mat_mana_shard: 15 });
    app.dialogueUI?.close?.();
    s.scene = 'FIELD';
    return '메뉴의 [장비]에서 동료마다 F(추천 장비 입기)를 누르세요';
  };
  globalThis.fight = (name) => app.startBattle('grp_' + name, 'normal');
  globalThis.go = (mapId) => { app.worldEngine.initMap(app.gameState, mapId, 'default'); };
  globalThis.hard = (id) => { app.gameState.options.difficulty = id; return id; };
  return '준비됨: kit(5, 2)';
})();
