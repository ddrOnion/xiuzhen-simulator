'use strict';
/* Node 測試：node test-sim.js [年數] [種子] */
const { World, REALMS, DEATH_CAUSES, TECHNIQUE_GRADES, DEMON_TIERS, SECT_RANKS, SECT_RANK_UP, SECT_RANK_DOWN, ARRAY_MAX, PARTNER_ORIGINS, FERTILITY_BY_REALM, CLAN_TIERS, MAX_ELDERS, MAX_SECTS_SPLIT, MASTER_BONUS_CAP, MASTER_ORIGINS, DAO_HEART_DEFAULT, SECLUSION_MAX_YEARS, SECLUSION_RATE_BONUS, BOTTLENECK_PENALTY_CAP, BOTTLENECK_BONUS_CAP, DAO_HEART_BREAK_CAP, HEART_DEMON_P_CAP, VEIN_GRADES, VEIN_QI_MAX, BUILDING_KEYS, BUILDING_MAX, VEIN_TOTAL_CAP, VEIN_MIGRATION_THRESHOLD, VEIN_MIGRATION_TARGET, DEMON_RELATION_MIN, DEMON_RELATION_MAX, DEMON_HUMAN_ROLES, FACTION_HATCH_BY_RANK, factionHatchSpec, territoryBorderSegments, hatchSegmentsForTile, factionLabelLayout, demonCourtTerritoryMask, EPOCH_KINDS, EPOCH_MIN_YEARS, EPOCH_EXCEPTION_MIN_YEARS, EPOCH_HISTORY_CAP, MILESTONE_DEFS, TOWN_TIERS, TOWN_WELFARE_MIN, TOWN_WELFARE_MAX, TOWN_AWAKEN_MIN, TOWN_AWAKEN_MAX, CLIMATE_KINDS, CLIMATE_REGIONS, CLIMATE_DISASTERS, CLIMATE_MIN_YEARS, CLIMATE_STREAK_NEEDED, CLIMATE_HISTORY_CAP, CLIMATE_RECENT_CAP, CLIMATE_MAX_LOSS_FRAC, CLIMATE_MITIGATION_CAP, CLIMATE_AWAKEN_MIN, CLIMATE_AWAKEN_MAX, INFRA_KINDS, INFRA_MAX, INFRA_MITIGATION_CAP, INFRA_WELFARE_CAP, ACADEMY_MAX, EXAM_PERIOD, EXAM_WELFARE_CAP, EXAM_AWAKEN_MIN, EXAM_AWAKEN_MAX, TEMPLE_MAX, FAITH_WELFARE_CAP, FAITH_AWAKEN_MIN, FAITH_AWAKEN_MAX, FAITH_WISH_CAP, FAITH_MITIGATION_CAP, ESCORT_MAX, TRADE_ROUTE_CAP, TRADE_WELFARE_CAP, TRADE_AWAKEN_MIN, TRADE_AWAKEN_MAX, TRADE_CARGO_CAP, TRADE_ROB_MIN, TRADE_ROB_MAX, WORKSHOP_MAX, CRAFT_WELFARE_CAP, CRAFT_AWAKEN_MIN, CRAFT_AWAKEN_MAX, VIEW_SCALE_MIN, VIEW_SCALE_MAX, clampView, screenToWorld, zoomViewAt, isMajorBannerEvent, PENTATONIC_MAJOR, PENTATONIC_MINOR, BGM_ROOT_HZ, pentatonicFreq, bgmMoodFor, sfxForEventText, SFX_PRIORITY, INTERVENTION_PITCH, PREHISTORY_OPTIONS, PREHISTORY_DEFAULT, normalizePrehistoryYears, prehistoryStageLabel, prehistorySummary, settlePrehistory, DRAWER_PAGES, normalizeDrawerPage, truncateEventText, tickerEvents, GUIDE_STEPS, HANDBOOK_CATEGORIES, HANDBOOK_ENTRIES, HINT_DEFS, HINT_IDS, hintForState, normalizeGuideState, veteranGuideState, searchHandbook, REGION_MIN, REGION_MAX, REGION_ROOT_BIAS, REGION_ROOT_BIAS_CAP, REGION_TECHNIQUE_POOLS, MAP_LAYER_MODES, normalizeMapLayerMode, nextMapLayerMode, regionCountForLand, ASPIRATIONS, ASPIRATION_KEYS, ASPIRATION_SHIFT_COOLDOWN, LIFE_LOG_CAP, FALLEN_CAP, GOODS, GOOD_KEYS, ECON_PRICE_MIN, ECON_PRICE_MAX, ECON_ARB_GAP, ECON_ARB_YEAR_CAP, ECON_LOG_COOLDOWN, ECON_SHOCK_MAX, econClampPrice } = require('./game.js');

const years = Number(process.argv[2] || 2000);
const seed = process.argv[3] || 'test-seed';
const t0 = Date.now();
const world = new World(seed);
let cult500 = null;
let courtYears = 0;

console.log(`種子=${seed} 村莊=${world.villages.length} 初始人口=${world.population()} 資源=${JSON.stringify(world.resourceCounts())}`);
for (let y = 0; y < years; y++) {
  world.tick();
  if (world.demonCourt) courtYears++;
  if (y + 1 === 500) cult500 = world.cultivatorTotal();
  if ((y + 1) % 500 === 0) {
    console.log(`第${y + 1}年 人口=${world.population()} 修士=${world.cultivatorTotal()} 宗門=${world.sects.length} 最大領地=${world.maxTerritory}格 靈氣=${world.qi.toFixed(2)} 王朝=${world.dynasty.name}`);
  }
}
const cur = world.realmCounts();
console.log('\n境界        現存   歷代累計登臨');
REALMS.slice(1).forEach((r, i) => {
  console.log(`${r.name.padEnd(6, '　')} ${String(cur[i + 1]).padStart(6)} ${String(Math.round(world.cumulative[i + 1])).padStart(10)}`);
});
console.log('宗門:', world.sects.map(s => `${s.name}[${s.alignment}] 領地${s.territory.size}格 弟子${s.disciples} 💊${Math.floor(s.pills)} ⚔${Math.floor(s.artifacts)}`).join('；'));
const inv = world.inventoryTotals();
const st = world.stats;
console.log(`丹藥: 產出${Math.round(st.pillsProduced)} 消耗${Math.round(st.pillsConsumed)} 現存庫存${Math.round(inv.pills)}`);
console.log(`法寶: 產出${Math.round(st.artifactsProduced)} 消耗${Math.round(st.artifactsConsumed)} 現存庫存${Math.round(inv.artifacts)}`);
console.log(`宗門大比: 已辦${st.tournaments}屆 最近一屆=${world.lastTournament ? '第' + world.lastTournament.year + '年 魁首' + world.lastTournament.results[0].name : '無'}`);
console.log(`氣運之子: 歷代${st.chosenBorn}人 當世${world.livingChosen().map(a => `${a.name}(${REALMS[a.realm].name},${a.age}歲)`).join(' ') || '無'}`);
console.log(`秘境探索: ${st.secretRuns}次 入內${st.secretEntrants} 隕落${st.secretDeaths} 得機緣${st.secretFortunes} 法寶${st.secretArtifacts} 丹藥${st.secretPills}`);
console.log(`\n總覺醒=${world.totalAwakened} 總死亡（具名）=${world.totalDeaths} 耗時=${Date.now() - t0}ms`);
console.log('強者榜:', world.leaderboard(5).map(a => `${a.name}(${REALMS[a.realm].name},${a.age}歲)`).join(' '));
console.log('隕落榜:', world.fallen.slice(0,5).map(f => `${f.name}(${REALMS[f.realm].name},第${f.year}年,${f.sect}) ${f.cause}`).join('；') || '無');
console.log('死因分佈:', Object.entries(world.deathCauses).sort((a,b)=>b[1]-a[1])
  .map(([k,v]) => `${DEATH_CAUSES[k] ? DEATH_CAUSES[k].label : k}${v}`).join(' '));
console.log(`恩怨: 結仇累計${st.grudgesFormed} 現存${world.grudges.length} 同盟累計${st.alliancesFormed} 現存${world.alliances.length} 背盟${st.betrayals} 賠償${st.compensations} 聯姻${st.marriages}`);
console.log(`戰鬥: 交手${st.battles} 擊殺${st.killsByCultivator} 暗殺${st.assassinations} 護道救援${st.rescues} 追殺令${st.bountiesIssued} 宿怨引戰${st.warsTriggered} 滅門${st.sectsDestroyed} 轉世${st.reincarnations}`);
const gradeCounts=[0,0,0,0,0,0];
for(const s of world.sects)for(const t of (s.techniques||[]))gradeCounts[t.grade]++;
console.log(`功法: 獲得${st.techniquesGained} 失傳${st.techniquesLost} 遺落玉簡${world.legacyPool.length} 現存天下${gradeCounts.slice(1).reduce((a,b)=>a+b,0)}部 (${[1,2,3,4,5].map(g=>TECHNIQUE_GRADES[g].name+gradeCounts[g]).join(' ')}) 來源=${JSON.stringify(world.techniqueSources)}`);
console.log('藏經閣:', [...world.sects].sort((a,b)=>world.libraryDepth(b)-world.libraryDepth(a)).slice(0,4)
.map(s=>{const c=world.coreTechnique(s);return s.name+' 鎮宗《'+(c?c.name:'無')+'》'+(c?TECHNIQUE_GRADES[c.grade].name:'')+' 藏經'+(s.techniques||[]).length+'部 修煉+'+Math.round((s.techniqueBonus||0)*100)+'%'}).join('；'));
const aliveKings=world.demonKings.filter(k=>k.alive);
console.log(`妖族: 妖王歷代${st.demonKingsBorn} 化形${st.demonTransformed} 獸潮${st.beastTides} 靈脈之爭${st.demonWars} 收服${st.demonSubdued} 斬殺${st.demonKilled} 現存${aliveKings.length}位`);
console.log('當世妖王:', aliveKings.map(k=>world.demonLabel(k)+(k.state==='guardian'?'(護宗)':'(野)')).join(' ')||'無');
console.log(`坊市: 繁榮現值${world.market.prosperity.toFixed(1)} 範圍${st.prosperityMin.toFixed(1)}-${st.prosperityMax.toFixed(1)} 物價${world.market.priceIndex.toFixed(2)} 拍賣${st.auctions}場 大集${st.marketFairs}次 流通${Math.round(st.marketVolume)}靈石`);
console.log('富宗榜:', [...world.sects].sort((a,b)=>(b.wealth||0)-(a.wealth||0)).slice(0,4)
.map(s=>s.name+' '+Math.round(s.wealth||0)+'靈石').join('；'));
console.log(`飛升: 歷代${st.ascensions}人 上界現存${world.ascended.filter(x=>x.alive).length}位 降仙緣${st.ascensionBlessings}次 上界隕落${st.ascendedFallen}人`);
console.log('飛升榜:', world.ascended.slice(0,5).map(x=>`${x.name}(${REALMS[x.realm].name},第${x.year}年,${x.sect})${x.alive?'':'☠上界隕落'}`).join('；') || '無');
console.log(`量劫: 已渡過${st.calamities}次 化解${st.calamitiesAverted}次 目前階段=${world.calamity.phase}${world.calamity.kind?'('+world.calamity.kind+'★'+world.calamity.intensity+')':''}`);
{
  const rs=world.sectRankStats();
  const arrDist=[0,0,0,0]; // 大陣 Lv.0 / 1-3 / 4-6 / 7+
  for(const s of world.sects){const lv=Math.floor(s.arrayLevel||0);arrDist[lv===0?0:lv<=3?1:lv<=6?2:3]++;}
  console.log(`宗門品階: 小宗門${rs.counts[0]} 大宗門${rs.counts[1]} 聖地${rs.counts[2]} 道統${rs.counts[3]}`
    +`（晉升${st.sectPromotions} 跌落${st.sectDemotions} 道統易主${st.daotongUsurpations} 挑戰${st.rankChallenges}）`
    +` 護宗大陣: 無陣${arrDist[0]} Lv1-3:${arrDist[1]} Lv4-6:${arrDist[2]} Lv7+:${arrDist[3]}`
    +` 最高${rs.topArray?rs.topArray.name+' Lv.'+(rs.topArray.arrayLevel||0).toFixed(1):'無'}`
    +` 告破${st.arrayBroken} 夜襲擊退${st.arrayRaidsRepelled}`);
}

{
  const fs = world.familyStats();
  console.log(`道侶兒女: 現存道侶${fs.coupleCount}對 世家${fs.clans.length}家 在世子嗣${fs.livingChildren}人`
    + `（結緣${st.partnerFormed} 和離${st.partnerDivorces} 反目${st.partnerFeuds} 殉情${st.partnerMartyrdom}`
    + ` 復仇${st.partnerRevenge} 封心${st.heartSealed} 再結新緣${st.partnerRemarried}）`
    + ` 生子${st.childrenBorn} 凡人子嗣${st.mortalChildrenBorn} 子嗣覺醒${st.childrenAwakened} 天才${st.geniusChildren}`
    + ` 護短${st.parentProtect} 栽培${st.parentInvest} 叛逆${st.childRebels} 入魔${st.childDemon} 繼承${st.inheritanceEvents}`
    + ` 世家形成${st.clansFormed} 晉升${st.clanRises} 跌落${st.clanDeclines} 滅族${st.clansExtinct}`
    + ` 療傷${st.partnerHeals} 護道${st.partnerRescues}`);
  console.log('世家榜:', fs.clans.slice(0,5).map(c=>`${c.name}[${CLAN_TIERS[c.tier].name}] 族人${c.members} 修士${c.cultivators} ${c.stance}`).join('；') || '無');
  console.log('著名道侶:', fs.couples.slice(0,3).map(c=>`${c.a.name}♥${c.b.name}(感情${Math.round(c.bond)},${c.origin||''})`).join('；') || '無');
}

{
  const gs = world.governanceStats();
  console.log(`師徒內政: 當世師徒${gs.pairs}對 名師${gs.masters.length}位 長老共${gs.totalElders}人`
    + ` 平均凝聚力${gs.avgCohesion.toFixed(1)} 門規${gs.avgDiscipline.toFixed(1)} 張力${gs.avgTension.toFixed(1)}`
    + `（拜師${st.masterFormed} 傳功${st.masterTransmissions} 護道${st.masterRescues} 衣缽${st.masterInheritances}`
    + ` 叛師${st.discipleBetrayals} 反目${st.masterFeuds} 清理門戶${st.masterPurges}`
    + ` 掌門更替${st.leaderSuccessions} 退位${st.leaderRetirements} 爭議${st.successionDisputes}`
    + ` 分裂${st.sectSplits} 長老叛門${st.elderRebellions} 內鬥${st.internalStrife}）`);
  console.log('掌門榜:', gs.leaders.slice(0,5).map(x=>`${x.sect.name} 掌門${x.leader?x.leader.name:'—'}(第${x.sect.leaderGeneration}代) 長老${x.elders.length} 凝聚力${Math.round(x.sect.cohesion)}`).join('；') || '無');
  console.log('名師榜:', gs.masters.slice(0,5).map(x=>`${x.master.name}(${REALMS[x.master.realm].name}) 弟子${x.discipleCount}人`).join('；') || '無');
}

{
  const ds = world.daoStats();
  console.log(`閉關悟道: 閉關中${ds.secludedCount}人 平均道心${ds.avgDaoHeart.toFixed(1)} 平均瓶頸${ds.avgBottleneck.toFixed(1)}`
    + `（歷代閉關${st.seclusions}次 ${st.seclusionYears}人年 頓悟${st.enlightenments}次 心魔事件${st.heartDemonEvents}次 走火入魔隕落${st.deviationDeaths}人）`);
  console.log('閉關榜:', ds.secluded.slice(0,5).map(a=>`${a.name}(${REALMS[a.realm].name},至第${a.seclusionUntil}年,道心${Math.round(world.daoHeartOf(a))})`).join(' ') || '無');
  console.log('道心榜:', ds.daoBoard.slice(0,5).map(a=>`${a.name}(${REALMS[a.realm].name},道心${Math.round(world.daoHeartOf(a))})`).join(' ') || '無');
}

{
  const vs = world.veinStats();
  console.log(`洞天靈脈: 靈脈${vs.veins}處(下${vs.counts[1]}/中${vs.counts[2]}/上${vs.counts[3]}/極${vs.counts[4]}/龍${vs.counts[5]}) 平均靈氣${vs.avgQi.toFixed(1)} 枯竭${vs.exhausted} 洞天${vs.caves}處 建築${vs.buildingLevels}級` 
    + `（資源戰${st.resourceWars} 攻方得手${st.resourceWarWins} 龍脈爭奪${st.dragonWars} 易主${st.dragonTransfers} 洞天攻破${st.caveCaptured} 建成${st.buildingsBuilt} 受損${st.buildingsDamaged} 枯竭${st.veinExhausted} 恢復${st.veinRecovered} 探洞${st.caveExplorations} 妖王佔脈${st.demonVeinOccupied}`
    + ` 靈脈復甦${st.veinRevivals} 新生${st.veinNewborn} 龍脈現世${st.dragonAwakenings} 下次復甦約第${vs.nextRevival}年）`);
}
const assert = (cond, msg) => { if (!cond) { console.error('FAIL:', msg); process.exit(1); } };
assert(world.cumulative[2] > 0, '應有人築基');
assert(world.year === years, '年數正確');
assert(world.events.length > 0, '有大事記');
if (years >= 2000) {
  // 金字塔分佈：現存與累計皆 煉氣>築基>金丹>元嬰
  assert(cur[1] > cur[2] && cur[2] > cur[3] && cur[3] > cur[4],
    `現存金字塔 煉氣${cur[1]}>築基${cur[2]}>金丹${cur[3]}>元嬰${cur[4]}`);
  const cum = world.cumulative;
  assert(cum[1] > cum[2] && cum[2] > cum[3] && cum[3] > cum[4], '累計金字塔');
  assert(cult500 !== null && world.cultivatorTotal() > cult500,
    `修士總數成長 500年${cult500} -> ${years}年${world.cultivatorTotal()}`);
  assert(world.maxTerritory > 40, `宗門領地擴張（初始約13格，最大曾達${world.maxTerritory}格）`);
  assert(world.sects.some(s => s.territory.size > 20), '現存宗門領地大於初始');
}
if (years >= 1000) {
  assert(st.pillsProduced > 0 && st.artifactsProduced > 0, '丹藥/法寶有產出');
  assert(st.pillsConsumed > 0 && st.artifactsConsumed > 0, '丹藥/法寶有消耗');
  assert(st.tournaments >= 5, `宗門大比至少舉辦過（已辦${st.tournaments}屆）`);
  assert(world.lastTournament && world.lastTournament.results.length >= 2, '大比有最近一屆名次');
  assert(st.chosenBorn > 0, `氣運之子機制可觸發（歷代${st.chosenBorn}人）`);
  assert(st.secretRuns > 0 && st.secretEntrants > 0, '秘境探索有發生');
  assert(st.secretDeaths + st.secretFortunes > 0, '秘境探索有隕落/機緣結果');
}
assert(world.livingChosen().length <= 2, '同時代氣運之子至多 2 人');
if (years >= 1000) {
  assert(world.fallen.length > 0 && world.fallen.length <= 50, `隕落榜有紀錄且不超上限（${world.fallen.length}筆）`);
  assert(world.fallen.every(f => f.name && f.cause && f.year > 0 && f.realm >= 3), '隕落紀錄含姓名/死因/年份/境界');
  assert(world.fallen.some(f => f.killer), '有強者被擊殺且紀錄兇手');
  assert(Object.keys(world.deathCauses).length >= 4, '死因分佈多樣');
  assert(st.battles > 0 && st.killsByCultivator > 0, `戰鬥擊殺有發生（交手${st.battles} 擊殺${st.killsByCultivator}）`);
  assert(st.grudgesFormed > 0, `結仇機制有觸發（累計${st.grudgesFormed}）`);
  assert(st.alliancesFormed > 0, `同盟機制有觸發（累計${st.alliancesFormed}）`);
  assert(world.grudges.every(g => Number.isFinite(g.intensity) && g.intensity > 0), '仇恨值無 NaN');
  assert(world.alliances.every(al => al.a !== al.b), '同盟雙方不同宗門');
}
assert(world.sects.every(s => Number.isFinite(s.pills) && s.pills >= 0
  && Number.isFinite(s.artifacts) && s.artifacts >= 0), '各宗庫存無 NaN/負數');
assert(inv.pills < 100000 && inv.artifacts < 100000, '庫存總量未無限膨脹');
assert(world.supplyBonus >= 0 && world.supplyBonus <= 0.15, '供給加成在上限內');
assert(world.population() > 0 && Number.isFinite(world.population()), '人口正常');
if (years >= 1000) {
assert(st.techniquesGained > 0, `功法獲得機制有觸發（獲得${st.techniquesGained}）`);
assert(world.sects.some(s => (s.techniques||[]).length > 0 && world.coreTechnique(s)), '有宗門具鎮宗功法/藏經閣');
assert(st.demonKingsBorn > 0, `妖王孕育機制有觸發（歷代${st.demonKingsBorn}）`);
assert(st.beastTides > 0, `獸潮有發生（${st.beastTides}次）`);
assert(st.auctions > 0 && st.marketFairs > 0, `拍賣/坊市大集有舉辦（拍賣${st.auctions} 大集${st.marketFairs}）`);
assert(st.prosperityMax > st.prosperityMin, '坊市繁榮度有波動');
}
assert(world.sects.every(s => Number.isFinite(s.wealth||0) && (s.wealth||0) >= 0), '各宗財富無 NaN/負數');
assert(world.sects.every(s => (s.techniqueBonus||0) >= 0 && (s.techniqueBonus||0) <= 0.20), '功法修煉加成在上限內');
assert(world.sects.every(s => (s.techniques||[]).length <= 10), '藏經閣部數有上限');
assert(world.techniquePoolBonus >= 0 && world.techniquePoolBonus <= 0.05, '功法聚合加成在上限內');
assert(world.demonKings.filter(k=>k.alive).length <= 7, '當世妖王不超上限');
assert(world.demonKings.every(k => Number.isFinite(k.power) && k.tier >= 3 && k.tier <= 7), '妖王等階/妖力正常');
assert(Number.isFinite(world.market.prosperity) && world.market.prosperity >= 25 && world.market.prosperity <= 230, '坊市繁榮度在範圍內');
assert(Number.isFinite(world.market.priceIndex) && world.market.priceIndex >= 0.5 && world.market.priceIndex <= 2.0, '靈石物價在範圍內');
assert(cur.every(n => Number.isFinite(n) && n >= 0), '境界人數無 NaN/負數');
assert(world.pool.every(n => Number.isFinite(n) && n >= 0), '弟子池無 NaN/負數');
if (years >= 2000) {
  assert(st.calamities >= 1, `量劫在長跑中有渡過紀錄（已渡過${st.calamities}次）`);
}
assert(world.ascended.every(x => x.name && x.realm >= 9 && x.year > 0 && x.sect),
  '飛升紀錄含姓名/渡劫以上境界/年份/宗門');
assert(world.ascended.length <= 80, '飛升榜不超上限');
assert(['calm','omen','active'].includes(world.calamity.phase), '量劫階段合法');
assert(world.calamity.count === st.calamities, '量劫渡過次數與統計一致');
assert(world.calamityMult('fight') >= 1 && world.calamityMult('war') >= 1
  && world.calamityMult('beast') >= 1, '量劫倍率不低於 1（平靜期恆為 1）');

/* 存檔序列化 round-trip：關鍵狀態一致、RNG 續演一致、能繼續 tick 不崩潰 */
{
  const saveStr = world.toSaveString();
  const saveKB = Math.round(saveStr.length / 1024);
  const restored = World.deserialize(saveStr);
  const restored2 = World.deserialize(saveStr);
  assert(restored && restored2, '存檔可還原');
  assert(restored.seed === world.seed && restored.year === world.year, 'round-trip 種子/年份一致');
  assert(Math.abs(restored.qi - world.qi) < 0.001 && Math.abs(restored.merit - world.merit) < 0.001,
    'round-trip 靈氣/功德一致');
  assert(restored.agents.length === world.agents.length
    && restored.agents.filter(a => a.alive).length === world.agents.filter(a => a.alive).length,
    'round-trip agents 一致');
  assert(restored.sects.length === world.sects.length
    && restored.sects.every((s, i) => s.territory instanceof Set
      && s.territory.size === world.sects[i].territory.size
      && (s.techniques || []).length === (world.sects[i].techniques || []).length),
    'round-trip sects 領地 Set/功法一致');
  assert(restored.tiles.length === world.tiles.length
    && restored.tiles.every((t, i) => t.type === world.tiles[i].type
      && t.resource === world.tiles[i].resource && t.sectId === world.tiles[i].sectId),
    'round-trip tiles 地形/資源/領地歸屬一致');
  assert(restored.villages.length === world.villages.length
    && restored.population() === world.population(), 'round-trip 村莊/人口一致');
  assert(restored.demonKings.length === world.demonKings.length
    && restored.grudges.length === world.grudges.length
    && restored.alliances.length === world.alliances.length
    && restored.bounties.length === world.bounties.length
    && restored.fallen.length === world.fallen.length
    && restored.ascended.length === world.ascended.length
    && restored.calamity.count === world.calamity.count
    && restored.calamity.phase === world.calamity.phase,
    'round-trip 妖王/恩怨/同盟/追殺令/隕落榜/飛升榜/量劫一致');
  assert(Math.abs(restored.market.prosperity - world.market.prosperity) < 0.001
    && restored.pool.every((n, i) => Math.abs(n - world.pool[i]) < 0.01)
    && restored.cumulative.every((n, i) => n === world.cumulative[i]),
    'round-trip 坊市/弟子池/累計登臨一致');
  assert(restored.events.length === Math.min(300, world.events.length),
    'round-trip 大事記截斷至最近 300 筆');
  // RNG 狀態還原：兩份還原世界續演 30 年必須完全一致
  for (let y = 0; y < 30; y++) { restored.tick(); restored2.tick(); }
  assert(restored.year === world.year + 30, '還原後可繼續 tick');
  assert(restored.population() === restored2.population()
    && restored.cultivatorTotal() === restored2.cultivatorTotal()
    && restored.qi === restored2.qi
    && restored.events.length === restored2.events.length,
    'round-trip RNG 狀態還原，續演結果一致');
  // 舊版/損壞存檔安全忽略
  assert(World.deserialize('not json') === null, '損壞存檔回傳 null 不崩潰');
  assert(World.deserialize('{"v":999}') === null, '舊版/未知版本存檔回傳 null');
  assert(World.deserialize(saveStr.slice(0, 120)) === null, '截斷存檔回傳 null');
  assert(World.deserialize(null) === null && World.deserialize({}) === null, '空存檔回傳 null');
  console.log(`存檔: 大小約 ${saveKB} KB，round-trip 關鍵狀態一致，RNG 續演一致，損壞/舊版存檔安全忽略`);

  /* 飛升/量劫機制可觸發（在還原副本上強制觸發，不影響主世界統計） */
  const probe = World.deserialize(saveStr);
  const candidate = probe.agents.find(a => a.alive && a.realm >= 3) || probe.agents.find(a => a.alive);
  assert(candidate, '有可飛升測試的修士');
  candidate.realm = 10; candidate.peak = 10; // 真仙
  const ascBefore = probe.ascended.length;
  const sectBefore = candidate.sectId ? probe.sectById(candidate.sectId) : null;
  const fameBefore = sectBefore ? (sectBefore.fame || 0) : 0;
  probe.ascendAgent(candidate);
  assert(probe.ascended.length === ascBefore + 1 && probe.ascended[0].name === candidate.name,
    '飛升機制可觸發並進飛升榜');
  assert(!probe.agents.includes(candidate), '飛升者離開下界 agents');
  if (sectBefore) {
    assert((sectBefore.fame || 0) > fameBefore && sectBefore.moraleShock > 0,
      '飛升後原宗門聲望上升且士氣震盪（招收暫減）');
  }
  probe.ascensionBlessing(probe.ascended[0]);
  assert(probe.ascended[0].blessings >= 1, '上界仙緣回饋可觸發');
  // 量劫：預兆 → 爆發 → 渡過；以及預兆期干預化解
  probe.calamity.phase = 'calm'; probe.calamity.nextAt = probe.year;
  probe.calamityYear();
  assert(probe.calamity.phase === 'omen' && probe.calamity.kind, '量劫預兆可觸發');
  probe.merit = 200;
  const intensityBefore = probe.calamity.intensity;
  probe.intervene('revival');
  assert(probe.calamity.phase === 'calm' || probe.calamity.intensity === intensityBefore - 1,
    '預兆期靈氣復甦可削弱/化解量劫');
  probe.calamity.phase = 'omen'; probe.calamity.kind = 'greatWar';
  probe.calamity.intensity = 2; probe.calamity.omenUntil = probe.year;
  probe.calamityYear();
  assert(probe.calamity.phase === 'active' && probe.calamityMult('war') > 1,
    '量劫爆發且戰爭倍率上升');
  const countBefore = probe.calamity.count;
  const fameSumBefore = probe.sects.reduce((s, x) => s + (x.fame || 0), 0);
  probe.calamity.endYear = probe.year;
  probe.calamityYear();
  assert(probe.calamity.phase === 'calm' && probe.calamity.count === countBefore + 1,
    '量劫可渡過且次數累計');
  assert(probe.sects.reduce((s, x) => s + (x.fame || 0), 0) > fameSumBefore,
    '渡過量劫後倖存宗門聲望獎勵');
  for (let y = 0; y < 20; y++) probe.tick();
  assert(Number.isFinite(probe.population()) && probe.population() > 0,
    '飛升/量劫觸發後世界繼續 tick 不崩潰');
  console.log('飛升/量劫機制觸發測試通過（飛升入榜、宗門影響、仙緣、預兆→爆發→渡過、干預化解）');
}

// 宗門關係不變量：任一宗門對不可同時為同盟與仇敵（單一關係狀態模型）
{
  const sectIds = new Set(world.sects.map(s => s.id));
  const pairKey = (a, b) => [a, b].sort((x, y) => x - y).join('-');
  const allyPairs = new Set();
  for (const al of world.alliances) {
    assert(al.a !== al.b, '同盟不可自指');
    assert(sectIds.has(al.a) && sectIds.has(al.b), '同盟不指向已滅宗門');
    assert(!allyPairs.has(pairKey(al.a, al.b)), '同盟無重複對');
    allyPairs.add(pairKey(al.a, al.b));
    assert(world.grudgeBetween(al.a, al.b) === 0,
      `同盟與仇恨不可並存（${world.sectName(al.a)}-${world.sectName(al.b)}）`);
    assert(world.relationBetween(al.a, al.b) === 'ally'
      && world.relationBetween(al.b, al.a) === 'ally', '同盟關係對稱');
    const allies = world.alliesOf(al.a).map(x => x.id);
    const enemies = world.enemiesOf(al.a).map(x => x.id);
    assert(!enemies.includes(al.b) && allies.includes(al.b), 'UI 盟友/仇敵標籤不重疊');
  }
  for (const s of world.sects)
    assert(world.alliesOf(s.id).length <= 3, `同盟上限 3（${s.name}）`);
  const grudgeKeys = new Set();
  for (const g of world.grudges) {
    if (g.holderSectId) assert(sectIds.has(g.holderSectId), '仇恨持有方非已滅宗門');
    if (g.targetSectId) assert(sectIds.has(g.targetSectId), '仇恨目標非已滅宗門');
    assert(!(g.holderSectId && g.holderSectId === g.targetSectId), '仇恨不可自指宗門');
    if (g.key) { assert(!grudgeKeys.has(g.key), '仇恨無重複 key'); grudgeKeys.add(g.key); }
    if (g.holderSectId && g.targetSectId)
      assert(!allyPairs.has(pairKey(g.holderSectId, g.targetSectId)), '仇敵對不可同時為同盟');
  }
  // 機制探針：帶血仇不可結盟；盟友相殘先破盟再結仇；小怨由盟約吸收
  const probe = new World('relation-probe');
  for (let y = 0; y < 300 && probe.sects.length < 2; y++) probe.tick();
  if (probe.sects.length >= 2) {
    const [x, y] = probe.sects;
    probe.clearGrudgesBetween(x.id, y.id);
    probe.dissolveAlliance(x.id, y.id, '測試');
    probe.addGrudge({ sectId: x.id }, { sectId: y.id }, 80, '測試血仇', true);
    assert(probe.formAlliance(x, y, '測試') === false, '血仇未解不可結盟');
    probe.clearGrudgesBetween(x.id, y.id);
    assert(probe.formAlliance(x, y, '測試') === true, '化解後可結盟');
    probe.addGrudge({ sectId: x.id }, { sectId: y.id }, 10, '測試小摩擦', false);
    assert(probe.allianceBetween(x.id, y.id) && probe.grudgeBetween(x.id, y.id) === 0,
      '盟友小怨由盟約吸收，不留仇恨');
    probe.addGrudge({ sectId: y.id }, { sectId: x.id }, 80, '測試盟友下殺手', true);
    assert(!probe.allianceBetween(x.id, y.id) && probe.grudgeBetween(x.id, y.id) > 0,
      '盟友血仇先破盟再結仇，不並存');
    assert(probe.relationBetween(x.id, y.id) === 'blood'
      && probe.relationBetween(y.id, x.id) === 'blood', '血仇關係對稱判定');
  }
  console.log(`關係不變量通過（同盟現存${world.alliances.length} 仇恨現存${world.grudges.length} 無同盟+仇敵並存）`);
}

// 回歸：衝突存檔 round-trip（同盟+仇敵並存，含舊格式）-> 載入後 UI 資料零重疊
{
  const base = new World('relation-save-regression');
  for (let y = 0; y < 2000 && base.sects.length < 2; y++) base.tick();
  assert(base.sects.length >= 1, '回歸測試需至少一宗門');
  const data = JSON.parse(base.toSaveString());
  while (data.sects.length < 4) { // 補足四宗（複製既有宗門、改 id/名、清領地）
    const c = JSON.parse(JSON.stringify(data.sects[0]));
    c.id = data.nextSectId++; c.name = '回歸測試宗' + c.id; c.territory = [];
    data.sects.push(c);
  }
  const [ra, rb, rc, rd] = data.sects;
  // 雷部堂情境：ra 同時與 rb/rc/rd 結盟又結仇；混用正規、字串 id、舊欄位、僅名稱四種舊格式
  data.alliances = [
    { a: ra.id, b: rb.id, since: 1, reason: '舊存檔', strength: 50 },
    { a: String(ra.id), b: String(rc.id), since: 1, reason: '舊存檔字串id', strength: 50 },
    { aId: ra.id, bId: rd.id, since: 1, reason: '舊存檔舊欄位', strength: 50 },
  ];
  data.grudges = [
    { key: 's' + ra.id + '>s' + rb.id, holderSectId: ra.id, holderName: ra.name,
      targetSectId: rb.id, targetName: rb.name, intensity: 80, reason: '血仇', since: 1, blood: true },
    { holderSectId: String(rc.id), holderName: rc.name, targetSectId: String(ra.id),
      targetName: ra.name, intensity: '60', reason: '深仇字串格式', since: 1, blood: false },
    { holderName: ra.name, targetName: rd.name, intensity: 26, reason: '僅名稱舊格式', since: 1, blood: false },
  ];
  const loaded = World.deserialize(JSON.stringify(data));
  assert(loaded, '衝突存檔可載入不崩潰');
  for (const s of loaded.sects) {
    const allies = new Set(loaded.alliesOf(s.id).map(x => x.id));
    const enemies = loaded.enemiesOf(s.id).map(x => x.id);
    assert(!enemies.some(id => allies.has(id)),
      `載入後 UI 盟友/仇敵零重疊（${s.name}）`);
  }
  for (const al of loaded.alliances)
    assert(loaded.grudgeBetween(al.a, al.b) === 0, '載入後同盟對無殘留仇恨（恩怨錄不重疊）');
  // 血仇/深仇應破盟保留仇恨；小怨應被盟約吸收保留同盟
  assert(!loaded.allianceBetween(ra.id, rb.id) && loaded.grudgeBetween(ra.id, rb.id) > 0,
    '血仇破盟保留仇恨');
  assert(!loaded.allianceBetween(ra.id, rc.id) && loaded.grudgeBetween(ra.id, rc.id) > 0,
    '字串 id 深仇破盟保留仇恨');
  assert(loaded.allianceBetween(ra.id, rd.id) && loaded.grudgeBetween(ra.id, rd.id) === 0,
    '僅名稱小怨被盟約吸收');
  // 再存檔 round-trip 仍零重疊（衝突不寫回存檔）
  const reloaded = World.deserialize(loaded.toSaveString());
  for (const s of reloaded.sects) {
    const allies = new Set(reloaded.alliesOf(s.id).map(x => x.id));
    assert(!reloaded.enemiesOf(s.id).some(x => allies.has(x.id)),
      `再存檔載入仍零重疊（${s.name}）`);
  }
  console.log('衝突存檔回歸通過（正規/字串id/舊欄位/僅名稱格式載入後盟友仇敵零重疊）');
}

// 業力因果：有界、雙軌累積、渡劫報應、舊存檔預設、干預連動
{
  const allKarma=[...world.agents,...world.sects,...world.demonKings];
  assert(allKarma.every(o=>Number.isFinite(o.karmaGood||0)&&Number.isFinite(o.karmaBad||0)
    &&(o.karmaGood||0)>=0&&(o.karmaGood||0)<=999&&(o.karmaBad||0)>=0&&(o.karmaBad||0)<=999),
    '業力值有界（0..999）且無 NaN');
  assert(st.karmaGoodGained>0&&st.karmaBadGained>0,
    '善業/惡業雙軌皆有累積（善'+Math.round(st.karmaGoodGained)+' 惡'+Math.round(st.karmaBadGained)+'）');
  const kt=world.karmaTotals();
  assert(Number.isFinite(kt.good)&&Number.isFinite(kt.bad)&&kt.good>0&&kt.bad>0,
    '天下善惡業總量正常（善'+kt.good+' 惡'+kt.bad+' 淨'+kt.net+'）');
  const boards=world.karmaBoards(6);
  assert(boards.good.length>0&&boards.bad.length>0,'功德榜/惡業榜皆有人上榜');
  assert(boards.good.every((a,i,arr)=>i===0||arr[i-1].karmaGood>=a.karmaGood)
    &&boards.bad.every((a,i,arr)=>i===0||arr[i-1].karmaBad>=a.karmaBad),'業力榜排序正確');
  // 渡劫報應探針：同條件下惡業 vs 善業修士各衝關 500 次
  const probe=new World('karma-trib-probe');
  for(let y=0;y<60;y++)probe.tick();
  const mk=(good,bad)=>{
    const v=probe.villages[0];const a=probe.makeMortal(v,200);
    a.realm=3;a.peak=3;a.progress=1;a.luck=1;a.sectId=null;
    a.root={grade:'三靈根',element:'火',mult:1,label:'三靈根'};
    a.karmaGood=good;a.karmaBad=bad;probe.agents.push(a);return a;};
  const trial=(good,bad)=>{
    let deaths=0,attempts=0;
    for(let i=0;i<500;i++){
      const a=mk(good,bad);
      const before=probe.stats.tribDeathsBad+probe.stats.tribDeathsGood+probe.stats.tribDeathsNeutral;
      probe.attemptBreakthrough(a);
      attempts++;
      const after=probe.stats.tribDeathsBad+probe.stats.tribDeathsGood+probe.stats.tribDeathsNeutral;
      if(after>before)deaths++;
      a.alive=false;
    }
    return deaths/attempts;};
  const badRate=trial(0,600),goodRate=trial(600,0),neutralRate=trial(0,0);
  assert(badRate>goodRate+0.03,
    '惡業修士渡劫死亡率顯著高於善業修士（惡'+(badRate*100).toFixed(1)+'% 中性'+(neutralRate*100).toFixed(1)+'% 善'+(goodRate*100).toFixed(1)+'%）');
  assert(probe.karmaFactor({karmaGood:999,karmaBad:0})<1
    &&probe.karmaFactor({karmaGood:0,karmaBad:999})>-1,'業力影響因子 tanh 封頂（邊際遞減）');
  // 舊存檔（無 karma 欄位）載入預設
  const oldData=JSON.parse(world.toSaveString());
  for(const list of ['agents','sects','demonKings','ascended','fallen'])
    for(const o of oldData[list]||[]){delete o.karmaGood;delete o.karmaBad;delete o.karmaNet;delete o.karmaNote;}
  for(const k of Object.keys(oldData.stats))if(k.startsWith('karma')||k.startsWith('trib'))delete oldData.stats[k];
  const oldLoaded=World.deserialize(JSON.stringify(oldData));
  assert(oldLoaded,'舊存檔（無業力欄位）可載入');
  assert(oldLoaded.agents.every(a=>(a.karmaGood||0)===0&&(a.karmaBad||0)===0)
    &&oldLoaded.sects.every(x=>(x.karmaGood||0)===0&&(x.karmaBad||0)===0)
    &&oldLoaded.demonKings.every(x=>Number.isFinite(x.karmaBad)),
    '舊存檔業力欄位預設為 0');
  for(let y=0;y<20;y++)oldLoaded.tick();
  assert(Number.isFinite(oldLoaded.karmaTotals().net),'舊存檔載入後續演業力正常');
  // 天道干預連動：惡業滔天者使天劫更便宜；積善者使賜機緣更便宜
  const ip=new World('karma-intervene-probe');
  for(let y=0;y<80;y++)ip.tick();
  const baseTrib=ip.interveneCost('tribulation');
  const villain=ip.livingCultivators()[0]||ip.agents.find(a=>a.alive);
  villain.realm=Math.max(villain.realm,3);villain.karmaBad=600;villain.karmaGood=0;
  assert(ip.interveneCost('tribulation')<baseTrib||baseTrib<60,
    '懲惡天劫功德成本下降（'+baseTrib+' -> '+ip.interveneCost('tribulation')+'）');
  const youth=ip.agents.find(a=>a.alive&&a.realm<=1);
  if(youth){youth.karmaGood=400;youth.karmaBad=0;
    assert(ip.interveneCost('chance')<40,'賞善賜機緣功德成本下降（40 -> '+ip.interveneCost('chance')+'）');}
  console.log('業力因果通過（天下善業'+kt.good+' 惡業'+kt.bad+' 淨'+kt.net
    +'；累計善'+Math.round(st.karmaGoodGained)+' 惡'+Math.round(st.karmaBadGained)
    +'；贖罪'+st.karmaAtonements+' 惡報'+st.karmaRetributions+' 善報'+st.karmaGratitude
    +' 雷劈'+st.karmaLightning+' 心魔(惡業)'+st.karmaHeartDemons
    +'；渡劫死亡率 惡'+(badRate*100).toFixed(1)+'% 中性'+(neutralRate*100).toFixed(1)+'% 善'+(goodRate*100).toFixed(1)+'%'
    +'；主世界渡劫 惡業組'+st.tribDeathsBad+'/'+st.tribAttemptsBad+' 善業組'+st.tribDeathsGood+'/'+st.tribAttemptsGood+'）');
}

// 宗門品階與護宗大陣：遲滯、有界、防禦探針、舊存檔預設、round-trip
{
  const rs=world.sectRankStats();
  assert(world.sects.every(s=>Number.isInteger(s.rank)&&s.rank>=0&&s.rank<=3
    &&Number.isFinite(s.arrayLevel)&&s.arrayLevel>=0&&s.arrayLevel<=ARRAY_MAX
    &&Number.isFinite(s.rankScore)),'品階/大陣等級有界且無 NaN');
  assert(rs.counts.reduce((a,b)=>a+b,0)===world.sects.length,'品階分布合計=宗門總數');
  for(const evilFlag of [false,true])
    assert(world.sects.filter(s=>!!s.evil===evilFlag&&s.rank>=3).length<=1,
      '道統/魔道至尊同陣營至多一席（不滿地都是）');
  if(years>=1000){
    assert(st.sectPromotions>0,`品階晉升機制有觸發（晉升${st.sectPromotions} 跌落${st.sectDemotions}）`);
    assert(rs.topArray&&(rs.topArray.arrayLevel||0)>=2,
      `護宗大陣有修建（最高 ${rs.topArray?rs.topArray.name+' Lv.'+(rs.topArray.arrayLevel||0).toFixed(1):'無'}）`);
  }
  // 遲滯邊界（純函式）：升階看 UP、守階看 DOWN，帶內不跳動
  const rf=(score,cur)=>world.rankForScore(score,cur);
  assert(rf(SECT_RANK_UP[1]-1,0)===0&&rf(SECT_RANK_UP[1],0)===1,'大宗門晉升門檻');
  assert(rf(90,1)===1&&rf(SECT_RANK_UP[2],1)===2,'未達聖地門檻不晉升');
  assert(rf(90,2)===2&&rf(SECT_RANK_DOWN[2],2)===2&&rf(SECT_RANK_DOWN[2]-1,2)===1,
    '聖地遲滯帶內守階、跌破下限才跌落');
  assert(rf(110,2)===2&&rf(SECT_RANK_UP[3],2)===3,'道統晉升門檻');
  assert(rf(108,3)===3&&rf(SECT_RANK_DOWN[3]-1,3)===2,'道統遲滯守階/跌落');
  assert(rf(SECT_RANK_DOWN[1],1)===1&&rf(SECT_RANK_DOWN[1]-1,1)===0,'大宗門遲滯守階/跌落');
  // 綜合實力分由既有欄位決定且單調
  const fakeSect=(peak,disc,terr,asc)=>({peakRealm:peak,disciples:disc,
    territory:new Set(Array.from({length:terr},(_,i)=>i)),techniques:[],resources:0,
    fame:0,wealth:1000,karmaGood:0,karmaBad:0,ascendedCount:asc||0,guardianTier:0,prestige:100,evil:false});
  assert(world.sectRankScore(fakeSect(8,5000,200,2))>world.sectRankScore(fakeSect(5,500,50,0)),
    '綜合實力分隨境界/弟子/領地/飛升先輩上升');
  // 邊界整合探針：在還原副本上把一宗調進遲滯帶，守階；再削弱至跌破下限，跌落
  const probe=World.deserialize(world.toSaveString());
  assert(probe&&probe.sects.length>0,'品階探針世界可還原');
  const ps=probe.sects[0];
  const setFields=(peak,disc,terr,asc,prestige,wealth)=>{
    ps.peakRealm=peak;ps.disciples=disc;ps.territory=new Set(Array.from({length:terr},(_,i)=>i));
    ps.techniques=[];ps.resources=0;ps.fame=0;ps.wealth=wealth;ps.karmaGood=0;ps.karmaBad=0;
    ps.ascendedCount=asc;ps.guardianTier=0;ps.prestige=prestige;ps.evil=false;ps.rankSince=probe.year-20;
    ps.veinScore=0;ps.buildings={herbGarden:0,alchemyRoom:0,library:0,arena:0,spiritArray:0};};
  setFields(9,5000,225,0,1000,10000); // 分數約 86-93（聖地遲滯帶，未達晉升門檻 94）
  const bandScore=probe.sectRankScore(ps);
  assert(bandScore>=SECT_RANK_DOWN[2]&&bandScore<SECT_RANK_UP[2],
    `探針分數落在聖地遲滯帶（${bandScore.toFixed(1)}）`);
  ps.rank=2;probe.updateSectRanks();
  assert(ps.rank===2,'遲滯帶內聖地守階不跌落');
  ps.rank=1;ps.rankSince=probe.year-20;probe.updateSectRanks();
  assert(ps.rank===1,'遲滯帶分數不足以由大宗門晉升聖地');
  setFields(10,10000,225,2,1000,10000); // 分數 >94
  ps.rank=1;probe.updateSectRanks();
  assert(ps.rank===2,'達門檻後晉升聖地（一次一階）');
  setFields(5,500,50,0,100,1000); // 分數遠低於聖地跌落下限
  ps.rank=2;probe.updateSectRanks();
  assert(ps.rank===1,'跌破遲滯下限後跌落一階');
  // 大陣修建/衰減/有界
  const arrSect=probe.sects[0];
  arrSect.arrayLevel=5;arrSect.arrayMasters=0;arrSect.disciples=0;arrSect.wealth=0;
  arrSect.resByType={};arrSect.rank=0;
  for(let i=0;i<50;i++)probe.sectArrayYear(arrSect);
  assert(arrSect.arrayLevel<5&&arrSect.arrayLevel>=0,
    `無陣法師/無財力維護時大陣衰減且不為負（Lv.${arrSect.arrayLevel.toFixed(2)}）`);
  arrSect.arrayLevel=1;arrSect.arrayMasters=12;arrSect.disciples=3000;arrSect.wealth=60000;
  const wealthBefore=arrSect.wealth;
  for(let i=0;i<20;i++)probe.sectArrayYear(arrSect);
  assert(arrSect.arrayLevel>1&&arrSect.arrayLevel<=ARRAY_MAX&&arrSect.wealth<wealthBefore,
    `陣法師+靈石逐年修建大陣（Lv.${arrSect.arrayLevel.toFixed(2)}，耗靈石${Math.round(wealthBefore-arrSect.wealth)}）`);
  const brokenBefore=probe.stats.arrayBroken||0;
  arrSect.arrayLevel=3;probe.damageArray(arrSect,2.5,'測試');
  assert(arrSect.arrayLevel===0.5&&(probe.stats.arrayBroken||0)===brokenBefore+1,'大陣受重創告破並計數');
  probe.damageArray(arrSect,99,'測試');
  assert(arrSect.arrayLevel===0,'大陣等級不為負');
  // 防禦探針：同條件有陣 vs 無陣（戰爭守方戰力/夜襲擊退與掠奪/暗殺擊殺率）
  const defSect={...fakeSect(7,2000,100,0),rank:2,arrayLevel:0,name:'探針宗',evil:false};
  const powNoArray=probe.sectDefensePower(defSect);
  defSect.arrayLevel=8;
  assert(probe.sectDefensePower(defSect)>powNoArray+8,
    `護宗大陣提升守方戰力（${powNoArray.toFixed(1)} -> ${probe.sectDefensePower(defSect).toFixed(1)}）`);
  assert(probe.nightRaidRepelP(defSect)>probe.nightRaidRepelP({...defSect,arrayLevel:0})
    &&probe.nightRaidLootFactor(defSect)<probe.nightRaidLootFactor({...defSect,arrayLevel:0}),
    '大陣提高夜襲擊退率、降低掠奪比例');
  const raidTrial=lv=>{let repelled=0;const fake={arrayLevel:lv};
    for(let i=0;i<2000;i++)if(probe.chance(probe.nightRaidRepelP(fake)))repelled++;
    return repelled/2000;};
  const repel0=raidTrial(0),repel8=raidTrial(8);
  assert(repel8>repel0+0.3,`夜襲擊退率有陣顯著高於無陣（無陣${(repel0*100).toFixed(1)}% Lv8 ${(repel8*100).toFixed(1)}%）`);
  // 暗殺探針：守方宗門大陣壓制擊殺率（同境界、同條件各 600 次）
  const hostSect=probe.sects[0];
  hostSect.strongest=null;hostSect.pillBonus=0;hostSect.artifactBonus=0;hostSect.techniqueBonus=0;hostSect.rank=0;
  const assassTrial=arrayLv=>{
    hostSect.arrayLevel=arrayLv;let kills=0;
    for(let i=0;i<600;i++){
      const mk=sectId=>{const a=probe.makeMortal(probe.villages[0],200);
        a.realm=4;a.peak=4;a.progress=0;a.luck=1;a.sectId=sectId;
        a.root={grade:'三靈根',element:'火',mult:1,label:'三靈根'};
        probe.agents.push(a);return a;};
      const atk=mk(null),def=mk(hostSect.id);
      probe.fight(atk,def,'暗殺伏擊',{assassination:true});
      if(!def.alive)kills++;
      atk.alive=false;def.alive=false;
    }
    return kills/600;};
  const killNoArray=assassTrial(0),killArray=assassTrial(10);
  assert(killArray<killNoArray-0.03,
    `暗殺擊殺率受大陣壓制（無陣${(killNoArray*100).toFixed(1)}% Lv10 ${(killArray*100).toFixed(1)}%）`);
  // 存檔 round-trip：品階/大陣一致
  const restored=World.deserialize(world.toSaveString());
  assert(restored.sects.every((s,i)=>s.rank===world.sects[i].rank
    &&Math.abs(s.arrayLevel-(world.sects[i].arrayLevel||0))<0.001),
    'round-trip 品階/大陣等級一致');
  // 舊存檔（無品階/大陣欄位）：預設補值、依現況推算品階、續演正常
  const oldData=JSON.parse(world.toSaveString());
  for(const s of oldData.sects){delete s.rank;delete s.rankScore;delete s.rankSince;
    delete s.arrayLevel;delete s.arrayMasters;}
  for(const k of ['sectPromotions','sectDemotions','daotongUsurpations','rankChallenges',
    'arrayBroken','arrayRaidsRepelled','arrayMaxLevel'])delete oldData.stats[k];
  const oldLoaded=World.deserialize(JSON.stringify(oldData));
  assert(oldLoaded,'舊存檔（無品階/大陣欄位）可載入');
  assert(oldLoaded.sects.every(s=>{
    const expected=oldLoaded.rankForScore(oldLoaded.sectRankScore(s),0);
    return Number.isFinite(s.arrayLevel)&&s.arrayLevel>=0&&s.arrayLevel<=ARRAY_MAX
      &&(s.rank===expected||(expected===3&&s.rank===2)); // 道統唯一性裁決可降為聖地
  }),'舊存檔依現況推算品階、大陣預設補值有界');
  for(const evilFlag of [false,true])
    assert(oldLoaded.sects.filter(s=>!!s.evil===evilFlag&&s.rank>=3).length<=1,
      '舊存檔推算後道統仍同陣營至多一席');
  for(let y=0;y<20;y++)oldLoaded.tick();
  assert(oldLoaded.sects.every(s=>Number.isInteger(s.rank)&&s.arrayLevel>=0&&s.arrayLevel<=ARRAY_MAX),
    '舊存檔載入後續演品階/大陣正常');
  console.log('宗門品階與護宗大陣通過（分布 小'+rs.counts[0]+'/大'+rs.counts[1]+'/聖地'+rs.counts[2]+'/道統'+rs.counts[3]
    +'；晉升'+st.sectPromotions+' 跌落'+st.sectDemotions+' 易主'+st.daotongUsurpations+' 挑戰'+st.rankChallenges
    +'；大陣告破'+st.arrayBroken+' 夜襲擊退'+st.arrayRaidsRepelled
    +'；夜襲擊退率 無陣'+(repel0*100).toFixed(1)+'% Lv8 '+(repel8*100).toFixed(1)+'%'
    +'；暗殺擊殺率 無陣'+(killNoArray*100).toFixed(1)+'% Lv10 '+(killArray*100).toFixed(1)+'%）');
}


// 道侶兒女與修真世家：結緣/生育/覺醒/世家/和離殉情復仇、人口上限、舊存檔預設、探針
{
  const fs = world.familyStats();
  const byId = new Map(world.agents.map(a => [a.id, a]));
  // 道侶關係對稱、感情有界、無自指/失效參照
  for (const a of world.agents) {
    if (!a.alive || !a.partnerId) continue;
    const mate = byId.get(a.partnerId);
    assert(mate && mate.alive && mate.partnerId === a.id,
      `道侶關係對稱且指向在世者（${a.name}）`);
    assert(a.partnerId !== a.id, '道侶不可自指');
    assert(Number.isFinite(a.partnerBond) && a.partnerBond >= 0 && a.partnerBond <= 100,
      '感情值有界（0..100）');
    assert(!(a.parentIds || []).includes(a.partnerId), '道侶非父母');
  }
  assert(fs.coupleCount === world.agents.filter(a => a.alive && a.partnerId).length / 2,
    '道侶對數統計一致');
  assert(world.agents.filter(a => a.alive).length < 900,
    `具名個體總量受控（在世${world.agents.filter(a => a.alive).length}，生育未致人口爆炸）`);
  assert(fs.clans.every(c => Number.isInteger(c.tier) && c.tier >= 0 && c.tier < CLAN_TIERS.length
    && Number.isFinite(c.score) && c.members >= 1 && c.stance),
    '世家品階/實力/關係合法');
  if (years >= 1000) {
    assert(st.partnerFormed > 50, `道侶結緣機制有觸發（歷代${st.partnerFormed}對）`);
    assert(fs.coupleCount > 0, `當世有道侶（${fs.coupleCount}對）`);
    assert(st.childrenBorn > 20, `道侶生育機制有觸發（生子${st.childrenBorn}人）`);
    assert(st.childrenAwakened > 20, `子嗣覺醒機制有觸發（覺醒${st.childrenAwakened}人）`);
    assert(st.clansFormed > 0, `修真世家形成機制有觸發（歷代${st.clansFormed}家，現存${fs.clans.length}家）`);
    assert(st.partnerDivorces + st.partnerFeuds > 0,
      `和離/反目事件有發生（和離${st.partnerDivorces} 反目${st.partnerFeuds}）`);
    assert(st.partnerMartyrdom > 0, `殉情/相隨坐化事件有發生（${st.partnerMartyrdom}次）`);
    assert(st.partnerRevenge > 0, `道侶復仇事件有發生（${st.partnerRevenge}次）`);
    assert(st.heartSealed > 0 && st.partnerRemarried > 0,
      `封心絕情與再結新緣有發生（封心${st.heartSealed} 再結${st.partnerRemarried}）`);
    assert(st.parentProtect + st.parentInvest > 0,
      `親子事件有發生（護短${st.parentProtect} 栽培${st.parentInvest}）`);
    assert(st.inheritanceEvents > 0, `子女繼承遺產有發生（${st.inheritanceEvents}次）`);
  }
  // 生育率：境界越高越難孕育（函式單調，感情/子女數另計）
  assert(FERTILITY_BY_REALM[2] > FERTILITY_BY_REALM[4]
    && FERTILITY_BY_REALM[4] > FERTILITY_BY_REALM[7]
    && FERTILITY_BY_REALM[7] > FERTILITY_BY_REALM[10],
    '生育率隨境界上升而下降');
  // 機制探針：結緣途徑、子嗣繼承、和離/反目、道侶隕落處置、世家聚合
  const probe = new World('family-probe');
  for (let y = 0; y < 120; y++) probe.tick();
  const mkCult = (realm, rootMult) => {
    const a = probe.makeMortal(probe.villages[0], 80);
    a.realm = realm; a.peak = realm; a.luck = 1.2;
    a.root = { grade: '雙靈根', element: '火', mult: rootMult, label: '火系雙靈根' };
    probe.agents.push(a); return a;
  };
  const pa = mkCult(4, 1.8), pb = mkCult(4, 1.6);
  assert(probe.formPartner(pa, pb, '秘境共患難') === true
    && pa.partnerId === pb.id && pb.partnerId === pa.id && pa.partnerBond > 0,
    '道侶結緣（秘境共患難）雙向建立');
  assert(probe.formPartner(pa, mkCult(4, 1.2), '江湖偶遇') === false,
    '已有道侶者不可再結緣');
  const child = probe.birthChild(pa, pb);
  assert(child.parentIds.includes(pa.id) && child.parentIds.includes(pb.id)
    && child.familyId === (pa.familyId || pa.id) && child.familySurname === pa.familySurname
    && pa.childrenCount >= 1 && pb.childrenCount >= 1,
    '子嗣繼承姓氏/血脈/雙親關係');
  assert(!child.root || (Number.isFinite(child.root.mult)
    && child.root.mult >= 0.45 && child.root.mult <= 4.2),
    '子嗣靈根繼承有界');
  // 高境界父母子嗣天賦平均優於低境界（同靈根條件各擲 300 次）
  const avgRoot = (realm) => {
    const x = mkCult(realm, 1.25), y = mkCult(realm, 1.25);
    let sum = 0; for (let i = 0; i < 300; i++) sum += probe.rollChildRoot(x, y).mult;
    x.alive = false; y.alive = false; return sum / 300;
  };
  assert(avgRoot(7) > avgRoot(2), '高境界父母子嗣靈根天賦平均更佳');
  // 和離與反目
  const divBefore = probe.stats.partnerDivorces;
  probe.dissolvePartner(pa, pb, 'divorce');
  assert(!pa.partnerId && !pb.partnerId && probe.stats.partnerDivorces === divBefore + 1,
    '和離解除道侶關係');
  pa.mourningUntil = 0; pb.mourningUntil = 0;
  assert(probe.formPartner(pa, pb, '江湖偶遇') === true, '守喪期後可再結緣');
  const feudBefore = probe.stats.partnerFeuds;
  probe.dissolvePartner(pa, pb, 'feud');
  assert(probe.stats.partnerFeuds === feudBefore + 1
    && probe.grudges.some(g => g.holderName === pa.name && g.targetName === pb.name),
    '反目成仇結下個人仇恨');
  // 道侶隕落：倖存者關係清除、子女繼承、復仇標記
  const pc = mkCult(5, 2.0), pd = mkCult(5, 1.8);
  pc.technique = { name: '探針真經', grade: 4, since: probe.year };
  probe.formPartner(pc, pd, '青梅竹馬');
  const heir = probe.birthChild(pc, pd);
  heir.realm = 2; heir.peak = 2; heir.age = 30;
  const killer = mkCult(5, 1.5);
  probe.kill(pc, '被探針擊殺', true, { cat: 'killed', killer });
  probe.onViolentDeath(pc, killer, '探針');
  assert(!pd.partnerId && pd.formerPartnerName === pc.name,
    '道侶隕落後倖存者關係清除並記前道侶');
  assert(heir.parentIds.includes(pc.id) && probe.stats.inheritanceEvents > 0,
    '子女繼承遺產事件觸發');
  assert(probe.grudges.some(g => g.holderName === pd.name || g.holderName === heir.name),
    '道侶/子女為亡者結仇復仇');
  // 世家聚合：同血脈多代成員形成世家
  const famId = 987654;
  for (let i = 0; i < 5; i++) {
    const m = mkCult(i === 0 ? 5 : 2 + (i % 2), 1.4);
    m.familyId = famId; m.familySurname = '探'; m.family = '探氏';
    m.generation = i < 2 ? 1 : 2;
    m.parentIds = i < 2 ? [] : [famId];
    m.childrenCount = i < 2 ? 3 : 0;
  }
  probe.updateClans(new Map(probe.agents.map(a => [a.id, a])));
  assert(probe.clans.some(c => String(c.id) === String(famId) && c.members >= 5),
    '同血脈多代成員聚合為修真世家');
  // 存檔 round-trip：道侶/世家一致
  const restored = World.deserialize(world.toSaveString());
  assert(restored.familyStats().coupleCount === fs.coupleCount
    && restored.clans.length === world.clans.length,
    'round-trip 道侶對數/世家數一致');
  // 舊存檔（無家族欄位）載入預設與續演
  const oldData = JSON.parse(world.toSaveString());
  delete oldData.clans; delete oldData.lastSecretYear;
  for (const a of oldData.agents) {
    for (const k of ['partnerId','partnerName','partnerSince','partnerBond','partnerOrigin',
      'formerPartnerName','widowedYear','mourningUntil','heartSealed','injuredUntil',
      'parentIds','parentNames','childrenIds','childrenCount','familyId','familySurname',
      'family','generation','birthYear','clanTier','clanName','homeSectId','rebelled'])
      delete a[k];
  }
  for (const k of Object.keys(oldData.stats))
    if (/^(partner|children|child|parent|clan|heartSealed|oldCouple|dualCultivation|inheritance|geniusChildren|mortalChildren)/.test(k))
      delete oldData.stats[k];
  const oldLoaded = World.deserialize(JSON.stringify(oldData));
  assert(oldLoaded, '舊存檔（無家族欄位）可載入');
  assert(oldLoaded.agents.every(a => Array.isArray(a.parentIds)
    && Array.isArray(a.childrenIds) && Number.isFinite(a.partnerBond)),
    '舊存檔家族欄位預設補齊');
  assert(Array.isArray(oldLoaded.clans), '舊存檔世家欄位預設為陣列');
  for (let y = 0; y < 30; y++) oldLoaded.tick();
  assert(Number.isFinite(oldLoaded.familyStats().coupleCount),
    '舊存檔載入後續演家族系統正常');
  console.log('道侶兒女通過（現存道侶' + fs.coupleCount + '對 世家' + fs.clans.length + '家'
    + '；結緣' + st.partnerFormed + ' 和離' + st.partnerDivorces + ' 反目' + st.partnerFeuds
    + ' 殉情' + st.partnerMartyrdom + ' 復仇' + st.partnerRevenge
    + '；生子' + st.childrenBorn + ' 覺醒' + st.childrenAwakened + ' 天才' + st.geniusChildren
    + '；世家形成' + st.clansFormed + ' 滅族' + st.clansExtinct + '）');
}



// 師徒傳承與宗門內政：對稱/上限/禁忌、掌門長老嫡傳、凝聚力有界、事件發生、探針、舊存檔
{
  const gs = world.governanceStats();
  const byId = new Map(world.agents.map(a => [a.id, a]));
  let pairCount = 0;
  for (const a of world.agents) {
    if (!a.alive) continue;
    assert(Array.isArray(a.discipleIds), '弟子名冊為陣列');
    assert(a.discipleIds.length <= world.maxDisciples(a),
      `親傳弟子不超上限（${a.name} ${a.discipleIds.length}/${world.maxDisciples(a)}）`);
    assert(new Set(a.discipleIds).size === a.discipleIds.length, '弟子名冊無重複');
    for (const id of a.discipleIds) {
      const d = byId.get(id);
      assert(d && d.alive && d.masterId === a.id, `師徒關係對稱（${a.name}->${d ? d.name : id}）`);
    }
    if (!a.masterId) continue;
    pairCount++;
    const m = byId.get(a.masterId);
    assert(m && m.alive && m.id !== a.id, `師尊在世且非自指（${a.name}）`);
    assert(m.discipleIds.includes(a.id), `師徒關係對稱（${a.name} 師從 ${m.name}）`);
    assert(a.partnerId !== m.id && m.partnerId !== a.id, '師徒非道侶（禁忌）');
    assert(!(a.parentIds || []).some(id => (m.parentIds || []).includes(id)), '師徒非手足（禁忌）');
    const parent = (a.parentIds || []).includes(m.id);
    assert(parent || !(a.familyId && m.familyId && a.familyId === m.familyId),
      '師徒非同血脈世家（父母血脈傳承除外）');
    assert(parent || (a.sectId && a.sectId === m.sectId) || (!a.sectId && !m.sectId),
      '師徒同宗或同為散修（父母除外）');
    assert(Number.isFinite(a.masterBond) && a.masterBond >= 0 && a.masterBond <= 100,
      '師徒感情有界（0..100）');
    assert(world.masterBonus(a) >= 0 && world.masterBonus(a) <= MASTER_BONUS_CAP,
      '師尊傳功加成封頂');
  }
  assert(pairCount === gs.pairs, '師徒對數統計一致');
  assert(world.sects.length <= 48, `宗門總數有界（${world.sects.length}）`);
  for (const s of world.sects) {
    const members = world.agents.filter(a => a.alive && a.sectId === s.id);
    assert(Number.isFinite(s.cohesion) && s.cohesion >= 0 && s.cohesion <= 100,
      `凝聚力有界（${s.name} ${s.cohesion}）`);
    assert(Number.isFinite(s.discipline) && s.discipline >= 0 && s.discipline <= 100,
      `門規有界（${s.name}）`);
    assert(Number.isFinite(s.internalTension) && s.internalTension >= 0 && s.internalTension <= 100,
      `內鬥張力有界（${s.name}）`);
    assert(Array.isArray(s.elderIds) && s.elderIds.length <= MAX_ELDERS, '長老會不超上限');
    if (!members.length) continue;
    const leader = byId.get(s.leaderId);
    assert(leader && leader.alive && leader.sectId === s.id,
      `掌門存在且為在世宗門成員（${s.name} 掌門 ${s.leaderName}）`);
    assert(s.leaderName === leader.name && s.leaderGeneration >= 1, '掌門姓名/代數一致');
    for (const id of s.elderIds) {
      const e = byId.get(id);
      assert(e && e.alive && e.sectId === s.id && e.id !== s.leaderId,
        `長老為在世宗門成員且非掌門（${s.name}）`);
    }
    if (s.heirId) {
      const h = byId.get(s.heirId);
      assert(h && h.alive && h.sectId === s.id && h.id !== s.leaderId,
        `嫡傳為在世宗門成員且非掌門（${s.name}）`);
    }
  }
  if (years >= 1000) {
    assert(st.masterFormed > 100, `拜師機制有觸發（歷代${st.masterFormed}對，當世${gs.pairs}對）`);
    assert(gs.pairs > 0 && gs.masters.length > 0, '當世有師徒與名師');
    assert(st.masterTransmissions > 100, `師尊傳功有發生（${st.masterTransmissions}次）`);
    assert(st.masterRescues > 0, `師徒護道救援有發生（${st.masterRescues}次）`);
    assert(st.masterInheritances > 0, `衣缽傳承有發生（${st.masterInheritances}次）`);
    assert(st.discipleBetrayals > 0, `叛師事件有發生（${st.discipleBetrayals}次，清理門戶${st.masterPurges}次）`);
    assert(st.leaderSuccessions > 0, `掌門更替有發生（${st.leaderSuccessions}次，退位傳賢${st.leaderRetirements}次）`);
    assert(st.successionDisputes > 0, `繼承爭議有發生（${st.successionDisputes}次）`);
    assert(st.internalStrife > 0, `宗門內鬥有發生（${st.internalStrife}次）`);
    assert(gs.totalElders > 0, `長老會有人（共${gs.totalElders}人）`);
  }
  // 機制探針：拜師禁忌/上限、叛師、衣缽、繼承、分裂
  const probe = new World('master-probe');
  for (let y = 0; y < 120; y++) probe.tick();
  const mkCult = (realm, sectId) => {
    const a = probe.makeMortal(probe.villages[0], 100);
    a.realm = realm; a.peak = realm; a.luck = 1.2; a.sectId = sectId || null;
    a.root = { grade: '雙靈根', element: '火', mult: 1.25, label: '火系雙靈根' };
    probe.agents.push(a); return a;
  };
  const master = mkCult(6), disciple = mkCult(2);
  assert(probe.formMasterDisciple(master, disciple, '散修拜師') === true
    && disciple.masterId === master.id && master.discipleIds.includes(disciple.id),
    '散修拜散修強者雙向建立');
  assert(probe.formMasterDisciple(master, mkCult(6), '散修拜師') === false,
    '境界差距不足不可拜師');
  const partnerCand = mkCult(2);
  partnerCand.partnerId = master.id; master.partnerId = partnerCand.id;
  assert(probe.formMasterDisciple(master, partnerCand, '散修拜師') === false,
    '道侶不可拜師（禁忌）');
  master.partnerId = null; partnerCand.partnerId = null;
  const sibling = mkCult(2);
  master.parentIds = [424242]; sibling.parentIds = [424242];
  assert(probe.formMasterDisciple(master, sibling, '散修拜師') === false,
    '手足不可拜師（禁忌）');
  master.parentIds = []; sibling.parentIds = [];
  // 親傳上限：填滿後不可再收
  const capMaster = mkCult(4); // 上限 4
  for (let i = 0; i < probe.maxDisciples(capMaster); i++)
    assert(probe.formMasterDisciple(capMaster, mkCult(1), '散修拜師') === true, '上限內可收徒');
  assert(probe.formMasterDisciple(capMaster, mkCult(1), '散修拜師') === false,
    '親傳弟子達上限不可再收');
  // 衣缽傳承：師尊隕落，弟子繼承並留 formerMaster
  master.technique = { name: '探針師門真經', grade: 4, since: probe.year };
  const progressBefore = disciple.progress || 0;
  const inheritBefore = probe.stats.masterInheritances;
  probe.kill(master, '壽元耗盡，坐化而去', true, { cat: 'sitting' });
  assert(!disciple.masterId && disciple.formerMasterId === master.id
    && probe.stats.masterInheritances === inheritBefore + 1
    && (disciple.progress || 0) > progressBefore,
    '師尊隕落衣缽傳承（弟子繼承遺產/留痕）');
  // 叛師：結仇、惡業、formerMaster
  const m2 = mkCult(6), d2 = mkCult(3);
  probe.formMasterDisciple(m2, d2, '散修拜師');
  const betrayBefore = probe.stats.discipleBetrayals;
  const badBefore = d2.karmaBad || 0;
  probe.betrayMaster(m2, d2, null);
  assert(probe.stats.discipleBetrayals === betrayBefore + 1
    && !d2.masterId && d2.formerMasterId === m2.id && d2.betrayedMaster
    && (d2.karmaBad || 0) > badBefore
    && probe.grudges.some(g => g.holderName === m2.name && g.targetName === d2.name && g.blood),
    '叛師結血仇並結惡業');
  // 掌門繼承與分裂（在還原副本上強制觸發）
  const gov = World.deserialize(world.toSaveString());
  const sect = [...gov.sects].sort((x, y) =>
    gov.agents.filter(a => a.alive && a.sectId === y.id).length
    - gov.agents.filter(a => a.alive && a.sectId === x.id).length)[0];
  assert(sect, '內政探針需宗門');
  const members0 = gov.agents.filter(a => a.alive && a.sectId === sect.id);
  assert(members0.length >= 6, `內政探針宗門成員足夠（${members0.length}）`);
  const oldLeader = gov.agents.find(a => a.id === sect.leaderId);
  const genBefore = sect.leaderGeneration, succBefore = gov.stats.leaderSuccessions;
  gov.kill(oldLeader, '隕落於宗門大戰', true, { cat: 'war' });
  gov.governanceYear(false);
  const newLeader = gov.agents.find(a => a.id === sect.leaderId);
  assert(newLeader && newLeader.alive && newLeader.sectId === sect.id && newLeader.id !== oldLeader.id
    && sect.leaderGeneration === genBefore + 1
    && gov.stats.leaderSuccessions === succBefore + 1,
    '掌門戰死後繼承（新掌門為在世成員、代數+1）');
  // 分裂：長老叛門自立，新宗掌門/成員/仇恨/關係不變量
  const sectCountBefore = gov.sects.length;
  const rebel = gov.agents.filter(a => a.alive && a.sectId === sect.id && a.id !== sect.leaderId)
    .sort((x, y) => y.realm - x.realm)[0];
  sect.cohesion = 30; sect.internalTension = 85; sect.lastSplitYear = -999;
  const split = gov.splitSect(sect, rebel, '長老叛門自立');
  assert(split && gov.sects.length === sectCountBefore + 1
    && split.leaderId === rebel.id && rebel.sectId === split.id
    && gov.stats.sectSplits >= 1,
    '內鬥分裂出新宗，叛門長老為新掌門');
  assert(gov.agents.filter(a => a.alive && a.sectId === split.id).length >= 2
    && gov.agents.filter(a => a.alive && a.sectId === sect.id).length >= 2,
    '分裂後兩宗皆有成員');
  assert(gov.grudgeBetween(sect.id, split.id) > 0
    && !gov.allianceBetween(sect.id, split.id)
    && gov.relationBetween(sect.id, split.id) !== 'ally',
    '分裂兩宗結仇且不同盟（關係不變量）');
  gov.governanceYear(false);
  for (const s of [sect, split]) {
    const l = gov.agents.find(a => a.id === s.leaderId);
    assert(l && l.alive && l.sectId === s.id, `分裂後掌門有效（${s.name}）`);
  }
  // 存檔 round-trip：師徒對數/掌門/凝聚力一致
  const restored = World.deserialize(world.toSaveString());
  assert(restored.governanceStats().pairs === gs.pairs, 'round-trip 師徒對數一致');
  assert(restored.sects.every((s, i) => s.leaderId === world.sects[i].leaderId
    && Math.abs(s.cohesion - world.sects[i].cohesion) < 0.01
    && (s.elderIds || []).length === (world.sects[i].elderIds || []).length),
    'round-trip 掌門/凝聚力/長老一致');
  // 舊存檔（無師徒/內政欄位＋失效參照）載入預設與修復
  const oldData = JSON.parse(world.toSaveString());
  for (const a of oldData.agents) {
    for (const k of ['masterSince','masterBond','masterOrigin','formerMasterId',
      'formerMasterName','discipleIds','betrayedMaster','betrayedYear']) delete a[k];
  }
  // 保留部分 masterId 但指向不存在者，驗證修復
  const someDisciple = oldData.agents.find(a => a.alive && a.masterId);
  if (someDisciple) someDisciple.masterId = 999999999;
  for (const s of oldData.sects) {
    for (const k of ['leaderId','leaderName','leaderSince','leaderGeneration','elderIds',
      'heirId','cohesion','discipline','internalTension','pendingSuccession',
      'lastSuccessionYear','lastSplitYear','founderId','splitFrom']) delete s[k];
  }
  if (oldData.sects[0]) { oldData.sects[0].leaderId = 999999999; oldData.sects[0].elderIds = [999999999]; }
  for (const k of ['masterFormed','masterTransmissions','masterRescues','masterInheritances',
    'discipleBetrayals','masterFeuds','masterPurges','leaderSuccessions','leaderRetirements',
    'successionDisputes','sectSplits','elderRebellions','internalStrife']) delete oldData.stats[k];
  const oldLoaded = World.deserialize(JSON.stringify(oldData));
  assert(oldLoaded, '舊存檔（無師徒/內政欄位）可載入');
  const oldById = new Map(oldLoaded.agents.map(a => [a.id, a]));
  for (const a of oldLoaded.agents) {
    if (!a.alive || !a.masterId) continue;
    const m = oldById.get(a.masterId);
    assert(m && m.alive && m.discipleIds.includes(a.id),
      '舊存檔失效 masterId 修復且師徒對稱');
  }
  for (const s of oldLoaded.sects) {
    const members = oldLoaded.agents.filter(a => a.alive && a.sectId === s.id);
    assert(Number.isFinite(s.cohesion) && s.cohesion >= 0 && s.cohesion <= 100,
      '舊存檔凝聚力預設有界');
    if (!members.length) continue;
    const l = oldById.get(s.leaderId);
    assert(l && l.alive && l.sectId === s.id,
      `舊存檔掌門參照修復（${s.name}）`);
    assert((s.elderIds || []).every(id => { const e = oldById.get(id);
      return e && e.alive && e.sectId === s.id && e.id !== s.leaderId; }),
      '舊存檔長老參照修復');
  }
  for (let y = 0; y < 30; y++) oldLoaded.tick();
  assert(Number.isFinite(oldLoaded.governanceStats().avgCohesion),
    '舊存檔載入後續演師徒/內政正常');
  console.log('師徒內政通過（當世師徒' + gs.pairs + '對 名師' + gs.masters.length + '位'
    + '；拜師' + st.masterFormed + ' 傳功' + st.masterTransmissions + ' 護道' + st.masterRescues
    + ' 衣缽' + st.masterInheritances + ' 叛師' + st.discipleBetrayals + ' 反目' + st.masterFeuds
    + ' 清理門戶' + st.masterPurges
    + '；掌門更替' + st.leaderSuccessions + ' 退位' + st.leaderRetirements
    + ' 爭議' + st.successionDisputes + ' 分裂' + st.sectSplits
    + ' 長老叛門' + st.elderRebellions + ' 內鬥' + st.internalStrife
    + '；平均凝聚力' + gs.avgCohesion.toFixed(1) + ' 門規' + gs.avgDiscipline.toFixed(1)
    + ' 張力' + gs.avgTension.toFixed(1) + '）');
}


// 閉關悟道・道心心魔・瓶頸突破：有界/必出關/禁忌/封頂、事件發生、探針、舊存檔回歸
{
  const ds = world.daoStats();
  const daoInvariant = (w, label) => {
    for (const a of w.agents) {
      assert(Number.isFinite(a.daoHeart) && a.daoHeart >= 0 && a.daoHeart <= 100,
        `${label} 道心有界（${a.name} ${a.daoHeart}）`);
      assert(Number.isFinite(a.bottleneck) && a.bottleneck >= 0 && a.bottleneck <= 100,
        `${label} 瓶頸有界（${a.name} ${a.bottleneck}）`);
      assert(Number.isInteger(a.enlightenments) && a.enlightenments >= 0,
        `${label} 頓悟次數為非負整數（${a.name}）`);
      if (a.seclusionUntil > 0) {
        assert(a.alive && a.realm >= 2, `${label} 閉關者必在世且築基以上（${a.name}）`);
        assert(a.seclusionUntil > w.year && a.seclusionUntil <= w.year + SECLUSION_MAX_YEARS,
          `${label} 閉關必在硬上限內結束（${a.name} 至第${a.seclusionUntil}年，現第${w.year}年）`);
        assert(a.seclusionSince <= w.year && a.seclusionUntil - a.seclusionSince <= SECLUSION_MAX_YEARS,
          `${label} 閉關總長不超硬上限（${a.name}）`);
      }
      if (!a.alive) assert(!a.seclusionUntil, `${label} 隕落者無閉關殘留（${a.name}）`);
    }
    for (const k of ['seclusions','seclusionYears','enlightenments','heartDemonEvents','deviationDeaths'])
      assert(Number.isFinite(w.stats[k]) && w.stats[k] >= 0, `${label} 統計 ${k} 非負有限`);
  };
  daoInvariant(world, '主世界');
  const eligible = world.agents.filter(a => a.alive && a.realm >= 2).length;
  assert(ds.secludedCount <= eligible, '閉關人數不超築基以上具名修士');
  assert(eligible === 0 || ds.secludedCount < eligible * 0.45,
    `閉關者佔比受控（${ds.secludedCount}/${eligible}）`);
  assert(ds.avgDaoHeart >= 30 && ds.avgDaoHeart <= 85,
    `平均道心在合理範圍（${ds.avgDaoHeart.toFixed(1)}）`);
  assert(world.agents.filter(a => a.alive).length < 900, '具名個體總量受控（人口上限）');
  if (years >= 1000) {
    assert(st.seclusions > 500, `閉關機制有觸發（歷代${st.seclusions}次）`);
    assert(st.seclusionYears > st.seclusions, `閉關人年累積（${st.seclusionYears}人年）`);
    assert(st.enlightenments > 0 && st.enlightenments < 400,
      `悟道頓悟稀有但有發生（${st.enlightenments}次/${years}年）`);
    assert(st.heartDemonEvents > 0, `心魔事件有發生（${st.heartDemonEvents}次）`);
    assert(st.deviationDeaths > 0, `走火入魔隕落有發生（${st.deviationDeaths}人）`);
    assert(ds.secludedCount > 0, `當世有人閉關（${ds.secludedCount}人）`);
    assert(ds.daoBoard.length > 0
      && ds.daoBoard.every((a, i, arr) => i === 0 || world.daoHeartOf(arr[i-1]) >= world.daoHeartOf(a)),
      '道心榜依道心排序');
  }
  // 統計單調不減 + 長跑不卡死：還原副本推進 60 年
  const mono = World.deserialize(world.toSaveString());
  const before = ['seclusions','seclusionYears','enlightenments','heartDemonEvents','deviationDeaths']
    .map(k => mono.stats[k]);
  for (let y = 0; y < 60; y++) mono.tick();
  ['seclusions','seclusionYears','enlightenments','heartDemonEvents','deviationDeaths']
    .forEach((k, i) => assert(mono.stats[k] >= before[i], `統計單調不減 ${k}`));
  daoInvariant(mono, '推進60年後');

  // 機制探針
  const probe = new World('dao-probe');
  for (let y = 0; y < 80; y++) probe.tick();
  const mkCult = (realm) => {
    const a = probe.makeMortal(probe.villages[0], 100);
    a.realm = realm; a.peak = realm; a.luck = 1.2;
    a.root = { grade: '雙靈根', element: '火', mult: 1.25, label: '火系雙靈根' };
    probe.ensureDaoFields(a);
    probe.agents.push(a); return a;
  };
  const hermit = mkCult(4), other = mkCult(4), junior = mkCult(2);
  assert(probe.startSeclusion(hermit) === true && probe.isSecluded(hermit), '築基以上可閉關');
  assert(hermit.seclusionUntil - probe.year >= 3
    && hermit.seclusionUntil - probe.year <= SECLUSION_MAX_YEARS, '閉關年數在 3..30 硬上限內');
  assert(probe.startSeclusion(hermit) === false, '閉關中不可重複閉關');
  assert(probe.startSeclusion(mkCult(1)) === false, '煉氣期不可長閉關');
  assert(probe.partnerCompatible(hermit, other) === false
    && probe.formPartner(hermit, other, '江湖偶遇') === false, '閉關中不結新道侶');
  assert(probe.masterCompatible(hermit, junior) === false
    && probe.masterCompatible(mkCult(6), hermit) === false, '閉關中不收徒/不拜師');
  assert(probe.fight(hermit, other, '探針') === 'secluded', '閉關中不主動出手');
  assert(probe.cultivationRate(hermit) > 0, '閉關修煉率為正（加成封頂 ' + SECLUSION_RATE_BONUS + '）');
  // 閉關必終止：到期出關 + 冷卻；超界 until 正規化夾回硬上限
  hermit.seclusionUntil = probe.year + 2;
  for (let i = 0; i < 4 && probe.isSecluded(hermit); i++) { probe.year++; probe.daoYear(); }
  assert(!probe.isSecluded(hermit) && hermit.seclusionUntil === 0
    && hermit.seclusionCooldownUntil > probe.year, '閉關到期必出關並進入冷卻');
  const stuck = mkCult(5);
  stuck.seclusionSince = probe.year - 500; stuck.seclusionUntil = probe.year + 9999;
  probe.normalizeDaoState();
  assert(stuck.seclusionUntil <= probe.year + SECLUSION_MAX_YEARS
    && stuck.seclusionUntil - stuck.seclusionSince <= SECLUSION_MAX_YEARS,
    '異常閉關年數正規化至硬上限，無人永久閉關');
  probe.kill(stuck, '壽元耗盡，坐化而去', true, { cat: 'sitting' });
  assert(stuck.seclusionUntil === 0, '隕落清除閉關狀態');
  // 瓶頸/道心衝關倍率：有界且方向正確
  const lowDao = mkCult(4); lowDao.daoHeart = 5; lowDao.bottleneck = 100;
  const highDao = mkCult(4); highDao.daoHeart = 98; highDao.bottleneck = 0;
  const fLow = probe.breakthroughDaoFactor(lowDao), fHigh = probe.breakthroughDaoFactor(highDao);
  assert(fLow >= 1 - BOTTLENECK_PENALTY_CAP - DAO_HEART_BREAK_CAP - 0.01 && fLow < 1,
    `高瓶頸低道心衝關受罰且封頂（×${fLow.toFixed(3)}）`);
  assert(fHigh <= (1 + BOTTLENECK_BONUS_CAP) * (1 + DAO_HEART_BREAK_CAP) + 0.001 && fHigh > 1,
    `瓶頸全消高道心衝關加成且封頂（×${fHigh.toFixed(3)}）`);
  assert(probe.heartDemonBreakP(lowDao) > probe.heartDemonBreakP(highDao)
    && probe.heartDemonBreakP(lowDao) <= HEART_DEMON_P_CAP
    && probe.heartDemonBreakP(highDao) === 0,
    `心魔劫機率：低道心高瓶頸者高、道心圓滿者零、封頂（${probe.heartDemonBreakP(lowDao).toFixed(3)}）`);
  // 頓悟稀有性探針：閉關中反覆嘗試，觸發率低但非零
  const seeker = mkCult(3); seeker.luck = 1.6;
  probe.startSeclusion(seeker);
  const enBefore = probe.stats.enlightenments;
  let hits = 0;
  for (let i = 0; i < 4000; i++) {
    seeker.progress = 0.2; seeker.bottleneck = 60;
    if (probe.tryEnlightenment(seeker)) hits++;
    assert(seeker.progress <= 1.05 && seeker.bottleneck >= 0 && seeker.daoHeart <= 100,
      '頓悟後修為/瓶頸/道心有界');
  }
  assert(hits > 0 && hits < 200, `頓悟稀有（4000 次閉關年嘗試觸發 ${hits} 次）`);
  assert(probe.stats.enlightenments === enBefore + hits, '頓悟統計與觸發一致');

  // 舊存檔回歸：缺欄位 + 畸形/字串/超界值，經真實載入路徑 + round-trip
  const legacy = JSON.parse(world.toSaveString());
  for (const a of legacy.agents)
    for (const k of ['daoHeart','bottleneck','seclusionUntil','seclusionSince',
      'seclusionCooldownUntil','enlightenments']) delete a[k];
  for (const k of ['seclusions','seclusionYears','enlightenments','heartDemonEvents','deviationDeaths'])
    delete legacy.stats[k];
  const aliveHigh = legacy.agents.filter(a => a.alive && a.realm >= 2);
  assert(aliveHigh.length >= 6, '舊存檔探針需足夠築基以上修士');
  aliveHigh[0].daoHeart = 9999; aliveHigh[0].bottleneck = 500;
  aliveHigh[0].seclusionUntil = legacy.year + 9999; aliveHigh[0].seclusionSince = legacy.year - 500;
  aliveHigh[1].daoHeart = -50; aliveHigh[1].bottleneck = -3; aliveHigh[1].seclusionUntil = 'soon';
  aliveHigh[2].daoHeart = '72'; aliveHigh[2].bottleneck = 'x'; aliveHigh[2].enlightenments = '3';
  aliveHigh[3].karmaGood = 400; aliveHigh[3].karmaBad = 0; delete aliveHigh[3].daoHeart;
  aliveHigh[4].karmaGood = 0; aliveHigh[4].karmaBad = 400; delete aliveHigh[4].daoHeart;
  const deadOne = legacy.agents.find(a => !a.alive) || aliveHigh[5];
  deadOne.alive = false; deadOne.seclusionUntil = legacy.year + 10;
  const lowRealm = legacy.agents.find(a => a.alive && a.realm === 1);
  if (lowRealm) lowRealm.seclusionUntil = legacy.year + 10;
  const loaded = World.deserialize(JSON.stringify(legacy));
  assert(loaded, '舊存檔（無閉關悟道欄位＋畸形值）可載入不崩潰');
  daoInvariant(loaded, '舊存檔載入後');
  const byIdL = new Map(loaded.agents.map(a => [a.id, a]));
  assert(byIdL.get(aliveHigh[0].id).daoHeart === 100
    && byIdL.get(aliveHigh[0].id).bottleneck === 100
    && byIdL.get(aliveHigh[0].id).seclusionUntil <= loaded.year + SECLUSION_MAX_YEARS,
    '超界道心/瓶頸/閉關年數夾回上限');
  assert(byIdL.get(aliveHigh[1].id).daoHeart === 0
    && byIdL.get(aliveHigh[1].id).seclusionUntil === 0, '負道心夾至 0、畸形閉關清除');
  assert(byIdL.get(aliveHigh[2].id).daoHeart === 72
    && byIdL.get(aliveHigh[2].id).enlightenments === 3, '字串數值正規化讀取');
  assert(byIdL.get(aliveHigh[3].id).daoHeart > DAO_HEART_DEFAULT
    && byIdL.get(aliveHigh[4].id).daoHeart < DAO_HEART_DEFAULT,
    '缺道心欄位依善惡業推導（積善者高、惡業重者低）');
  assert(byIdL.get(deadOne.id).seclusionUntil === 0, '死者閉關殘留清除');
  if (lowRealm) assert(byIdL.get(lowRealm.id).seclusionUntil === 0, '煉氣期閉關殘留清除');
  assert(loaded.stats.seclusions === 0 && loaded.stats.enlightenments === 0,
    '舊存檔統計缺值預設為 0');
  const reloaded = World.deserialize(loaded.toSaveString());
  assert(reloaded, '舊存檔修復後可再存檔/讀檔 round-trip');
  daoInvariant(reloaded, 'round-trip 後');
  for (let y = 0; y < 30; y++) reloaded.tick();
  daoInvariant(reloaded, '舊存檔續演 30 年後');
  assert(Number.isFinite(reloaded.daoStats().avgDaoHeart), '舊存檔續演閉關悟道系統正常');
  console.log('閉關悟道通過（閉關中' + ds.secludedCount + '人 平均道心' + ds.avgDaoHeart.toFixed(1)
    + ' 平均瓶頸' + ds.avgBottleneck.toFixed(1)
    + '；歷代閉關' + st.seclusions + '次/' + st.seclusionYears + '人年 頓悟' + st.enlightenments
    + '次 心魔事件' + st.heartDemonEvents + '次 走火入魔隕落' + st.deviationDeaths + '人）');
}


// 洞天福地・靈脈經營・宗門資源戰：有界/上限/事件/探針/舊存檔/仙盆不回歸
{
  const vs = world.veinStats();
  const veinInvariant = (w, label) => {
    for (const t of w.tiles) {
      assert(Number.isInteger(t.veinGrade) && t.veinGrade >= 0 && t.veinGrade <= 5,
        `${label} 靈脈品階合法（${t.veinGrade}）`);
      assert(Number.isFinite(t.veinQi) && t.veinQi >= 0 && t.veinQi <= VEIN_QI_MAX,
        `${label} 靈脈靈氣有界不負（${t.veinQi}）`);
      if (!t.veinGrade) assert(t.veinQi === 0, `${label} 無靈脈格靈氣為零`);
      assert(Number.isInteger(t.caveLevel) && t.caveLevel >= 0 && t.caveLevel <= 5,
        `${label} 洞天開發等級有界（${t.caveLevel}）`);
      if (t.resource !== 'paradise') assert(t.caveLevel === 0, `${label} 非洞天格無開發等級`);
    }
    for (const s of w.sects) {
      for (const k of BUILDING_KEYS)
        assert(Number.isInteger(s.buildings[k]) && s.buildings[k] >= 0 && s.buildings[k] <= BUILDING_MAX,
          `${label} 建築 ${k} 等級有界（${s.name} ${s.buildings[k]}）`);
      assert(w.buildingTotal(s) <= w.buildingCap(s),
        `${label} 建築總量不超洞天容量（${s.name} ${w.buildingTotal(s)}/${w.buildingCap(s)}）`);
      assert(Number.isFinite(s.veinScore) && s.veinScore >= 0
        && Number.isFinite(s.veinBonus) && s.veinBonus >= -0.04 && s.veinBonus <= 0.09,
        `${label} 宗門靈脈分/加成有界（${s.name}）`);
      assert(Number.isFinite(s.wealth) && s.wealth >= 0, `${label} 宗門財富不負（${s.name}）`);
    }
    for (const k of ['veinExhausted','veinRecovered','dragonWars','dragonTransfers',
      'buildingsBuilt','buildingsDamaged','caveCaptured','resourceWars','resourceWarWins',
      'caveExplorations','demonVeinOccupied',
      'veinRevivals','veinNewborn','dragonAwakenings','veinMigrated'])
      assert(Number.isFinite(w.stats[k]) && w.stats[k] >= 0, `${label} 統計 ${k} 非負有限`);
    // 靈脈復甦：總量不超上限、排程合法、龍脈格品階 4–5（與 normalize 夾值一致）
    assert(w.veinTotals().veins <= VEIN_TOTAL_CAP + 60,
      `${label} 靈脈總量有界（${w.veinTotals().veins}，新生上限 ${VEIN_TOTAL_CAP}）`);
    assert(w.veinRevival && Number.isFinite(w.veinRevival.nextAt),
      `${label} 靈脈復甦排程合法`);
    for (const t of w.tiles)
      if (t.resource === 'dragonVein')
        assert(t.veinGrade >= 4 && t.veinGrade <= 5, `${label} 龍脈格品階 4–5`);
    // 關係不變量（資源戰不得製造同盟+仇敵並存）
    for (const al of w.alliances)
      assert(!w.grudges.some(g => g.holderSectId && g.targetSectId
        && ((g.holderSectId === al.a && g.targetSectId === al.b)
          || (g.holderSectId === al.b && g.targetSectId === al.a))),
        `${label} 同盟與仇敵不並存`);
  };
  veinInvariant(world, '主世界');
  assert(vs.veins > 30 && vs.counts[5] >= 1, `靈脈遍布且龍脈存續（${vs.veins}處 龍脈${vs.counts[5]}）`);
  assert(vs.avgQi > 5 && vs.avgQi <= 100, `平均靈氣合理（${vs.avgQi.toFixed(1)}）`);
  if (years >= 1000) {
    assert(st.resourceWars > 0, `資源戰有發生（${st.resourceWars}次）`);
    assert(st.buildingsBuilt > 0 && vs.buildingLevels > 0,
      `洞天建築有建成且現存（建成${st.buildingsBuilt} 現存${vs.buildingLevels}級）`);
    assert(st.caveExplorations > 0, `散修洞府探索有發生（${st.caveExplorations}次）`);
    assert(st.demonVeinOccupied > 0, `妖王盤踞靈脈有發生（${st.demonVeinOccupied}次）`);
    assert(st.veinRevivals >= 5, `靈脈復甦週期有發生（${st.veinRevivals}次）`);
    assert(world.sects.some(s => (s.veinScore || 0) > 0), '有宗門經營靈脈');
  }
  // 探針：開採衰減/休養恢復/枯竭/建築容量/資源戰分配/仙盆捲入
  const probe = new World('vein-probe');
  for (let y = 0; y < 160; y++) probe.tick();
  assert(probe.sects.length >= 2, '探針世界已有宗門');
  const sect = probe.sects[0];
  const dragon = probe.tiles.find(t => t.resource === 'dragonVein');
  assert(dragon && dragon.veinGrade === 5, '龍脈品階為五階');
  // 把龍脈劃入宗門領地，貪採應衰減、休養應恢復
  for (const s of probe.sects) s.territory.delete(dragon.y * 96 + dragon.x);
  sect.territory.add(dragon.y * 96 + dragon.x); dragon.sectId = sect.id;
  sect.disciples = 9000; sect.evil = true; sect.wealth = 50000;
  probe.refreshSectVein(sect);
  assert(sect.dragonVeins >= 1 && sect.veinBonus > 0, '宗門佔龍脈得靈脈加成');
  dragon.veinQi = 90;
  probe.chance = () => false; // 不休養，強制開採
  for (let i = 0; i < 30; i++) probe.sectVeinYear(sect);
  assert(dragon.veinQi < 90, `過度開採靈氣衰減（90→${dragon.veinQi.toFixed(1)}）`);
  sect.evil = false; dragon.veinQi = 20;
  probe.chance = () => true; // 休養
  for (let i = 0; i < 10; i++) probe.sectVeinYear(sect);
  assert(dragon.veinQi > 20, `休養靈氣恢復（20→${dragon.veinQi.toFixed(1)}）`);
  delete probe.chance;
  // 建築容量：超量建築正規化裁回容量
  for (const k of BUILDING_KEYS) sect.buildings[k] = BUILDING_MAX;
  probe.normalizeVeinState();
  assert(probe.buildingTotal(sect) <= probe.buildingCap(sect), '建築超容量正規化裁減');
  // 資源戰分配：攻方勝得龍脈+惡業+結仇；守方勝得賠償+善業
  const attacker = probe.sects.find(s => s !== sect) || sect;
  if (attacker !== sect) {
    const badBefore = attacker.karmaBad || 0;
    probe.resolveResourceWar(attacker, sect, attacker, sect, dragon, []);
    assert(dragon.sectId === attacker.id && attacker.territory.has(dragon.y * 96 + dragon.x),
      '資源戰攻方勝，龍脈易主分配');
    assert((attacker.karmaBad || 0) > badBefore, '掠奪龍脈積惡業');
    assert(probe.grudges.some(g => g.holderSectId === sect.id && g.targetSectId === attacker.id),
      '失龍脈宗門結仇');
    const wealthBefore = sect.wealth || 0; attacker.wealth = 10000;
    // 換回守方再戰：守方勝守住並得賠償
    attacker.territory.delete(dragon.y * 96 + dragon.x);
    sect.territory.add(dragon.y * 96 + dragon.x); dragon.sectId = sect.id;
    probe.resolveResourceWar(attacker, sect, sect, attacker, dragon, []);
    assert(dragon.sectId === sect.id && (sect.wealth || 0) > wealthBefore,
      '資源戰守方勝，守住龍脈並得賠償');
  }
  // 仙盆不回歸：認主/增殖/煉化/資源戰捲入
  const heir = probe.agents.find(a => probe.canInherit(a));
  if (heir && !probe.basinOwner()) {
    probe.merit = 100;
    assert(probe.bindBasin(heir.id), '仙盆認主不回歸');
    heir.sectId = sect.id; heir.x = dragon.x; heir.y = dragon.y;
    probe.basin.stones = 50;
    probe.basinInResourceWar(attacker, sect, sect, dragon);
    assert(probe.basin.stones > 50 && probe.basin.stones <= 100,
      `主角捲入資源戰仙盆得靈石且有界（${probe.basin.stones}）`);
    assert(probe.basin.notes.some(n => n.includes('資源戰')), '歷代傳人紀事記錄資源戰');
    probe.basin.stones = 30;
    assert(probe.refineBasin(), '仙盆煉化不回歸');
  }
  veinInvariant(probe, '探針');
  // 舊存檔：刪除靈脈/建築欄位+畸形值，載入推導、round-trip、續演
  const legacy = JSON.parse(world.toSaveString());
  delete legacy.tiles.veins; delete legacy.tiles.cave;
  for (const s of legacy.sects) {
    delete s.buildings; delete s.veinScore; delete s.veinBonus;
    delete s.veinCount; delete s.veinBest; delete s.dragonVeins; delete s.paradiseCount;
  }
  for (const k of ['veinExhausted','dragonWars','buildingsBuilt','resourceWars','caveExplorations'])
    delete legacy.stats[k];
  const loaded = World.deserialize(JSON.stringify(legacy));
  assert(loaded, '舊存檔（無靈脈/建築欄位）可載入');
  veinInvariant(loaded, '舊存檔載入後');
  assert(loaded.veinStats().veins > 30, '舊存檔靈脈依地形資源推導');
  assert(loaded.stats.resourceWars === 0 && loaded.stats.buildingsBuilt === 0,
    '舊存檔新統計預設為 0');
  // 畸形值夾值
  const broken = JSON.parse(world.toSaveString());
  broken.tiles.veins = [[0, 99, -50], [10, 'x', 9999], [999999, 5, 50]];
  broken.tiles.cave = [[0, 99]];
  if (broken.sects[0]) broken.sects[0].buildings = { herbGarden: 99, library: 'x', arena: -3 };
  const fixed = World.deserialize(JSON.stringify(broken));
  assert(fixed, '畸形靈脈/建築存檔可載入不崩潰');
  veinInvariant(fixed, '畸形存檔修復後');
  const reloaded = World.deserialize(loaded.toSaveString());
  assert(reloaded, '舊存檔修復後 round-trip');
  veinInvariant(reloaded, 'round-trip 後');
  for (let y = 0; y < 30; y++) reloaded.tick();
  veinInvariant(reloaded, '舊存檔續演30年後');
  // 靈脈復甦・龍脈現世探針：模擬舊存檔（靈脈清到 50 處且無龍脈、無復甦欄位）
  {
    const legacyWorld = new World('vein-legacy-probe');
    for (let y = 0; y < 200; y++) legacyWorld.tick();
    let kept = 0;
    for (const t of legacyWorld.tiles) {
      if (!t.veinGrade) continue;
      if (t.veinGrade >= 5 || kept >= 50) {
        t.veinGrade = 0; t.veinQi = 0; t.veinExhausted = false;
        if (t.resource === 'dragonVein') t.resource = null;
      } else kept++;
    }
    assert(legacyWorld.veinTotals().veins === 50 && legacyWorld.veinTotals().dragons === 0,
      '探針舊存檔靈脈 50 處且無龍脈');
    const legacySave = JSON.parse(legacyWorld.toSaveString());
    delete legacySave.veinRevival;
    for (const k of ['veinRevivals','veinNewborn','dragonAwakenings','veinMigrated'])
      delete legacySave.stats[k];
    const migrated = World.deserialize(JSON.stringify(legacySave));
    assert(migrated, '靈脈偏低舊存檔可載入');
    veinInvariant(migrated, '補種後');
    assert(migrated.veinTotals().veins >= VEIN_MIGRATION_TARGET,
      `舊存檔補種回升至合理量級（50→${migrated.veinTotals().veins}）`);
    assert(migrated.stats.veinMigrated > 0, '補種統計有記錄');
    assert(migrated.tiles.some(t => t.type === 'spiritMt' && t.veinGrade >= 4
      && t.resource !== 'paradise'), '保證龍脈喚醒候選（極品靈脈山）存在');
    assert(migrated.veinRevival.nextAt <= migrated.year + 30,
      `舊存檔復甦排程拉近（下次約第${migrated.veinRevival.nextAt}年）`);
    const revival = migrated.veinRevivalYear(true);
    assert(revival && revival.dragon, '復甦時龍脈現世');
    assert(migrated.veinTotals().dragons >= 1 && migrated.stats.dragonAwakenings >= 1,
      '龍脈現世後天下有龍脈且統計有記錄');
    assert(revival.dragon.resource === 'dragonVein' && revival.dragon.veinGrade === 5,
      '現世龍脈 resource/品階同步（normalize 夾值一致）');
    assert(migrated.events.some(e => e.text.includes('龍脈現世')), '龍脈現世入大事記');
    veinInvariant(migrated, '龍脈現世後');
    // 已有龍脈時復甦不重複刷龍脈；round-trip 不重複補種
    const dragonsBefore = migrated.veinTotals().dragons;
    const revival2 = migrated.veinRevivalYear(true);
    assert(revival2 && !revival2.dragon
      && migrated.veinTotals().dragons === dragonsBefore, '已有龍脈不重複現世');
    const roundTrip = World.deserialize(migrated.toSaveString());
    assert(roundTrip && roundTrip.veinTotals().veins === migrated.veinTotals().veins
      && roundTrip.stats.veinMigrated === migrated.stats.veinMigrated,
      '補種後 round-trip 靈脈數不變、不重複補種');
    veinInvariant(roundTrip, '補種 round-trip 後');
    console.log('靈脈復甦探針通過（舊存檔 50 處無龍脈 → 補種 '
      + migrated.stats.veinMigrated + ' 處至 ' + roundTrip.veinTotals().veins
      + ' 處，復甦龍脈現世 ' + migrated.stats.dragonAwakenings + ' 次）');
  }
  console.log('洞天靈脈通過（靈脈' + vs.veins + '處 龍脈' + vs.counts[5]
    + ' 平均靈氣' + vs.avgQi.toFixed(1) + ' 洞天' + vs.caves + '處 建築' + vs.buildingLevels + '級'
    + '；資源戰' + st.resourceWars + ' 攻方得手' + st.resourceWarWins
    + ' 龍脈爭奪' + st.dragonWars + ' 易主' + st.dragonTransfers
    + ' 洞天攻破' + st.caveCaptured + ' 建成' + st.buildingsBuilt
    + ' 枯竭' + st.veinExhausted + ' 探洞' + st.caveExplorations
    + ' 復甦' + st.veinRevivals + ' 新生' + st.veinNewborn
    + ' 龍脈現世' + st.dragonAwakenings + '）');
}



// ---- 妖族王庭・人妖勢力 ----
{
  const courtInvariant = (w, label) => {
    const dc = w.demonCourtStats();
    for (const k of ['demonCourtFounded','demonCourtCollapsed','demonEmperorSuccessions',
      'demonCourtChallenges','demonCourtWars','demonCourtWarWins','coordinatedBeastTides',
      'humanDemonTrades','demonEnvoys','antiDemonAlliances','demonCollusions',
      'demonCollusionsExposed','guardianDefections','guardianDefenses','transformedGuests',
      'demonSpies','demonExposures','humanDemonPartners','demonCoresTraded','demonCoreValue'])
      assert(Number.isFinite(w.stats[k]) && w.stats[k] >= 0, `${label} 統計 ${k} 非負有限`);
    if (w.demonCourt) {
      assert(dc.emperor && dc.emperor.alive && dc.emperor.courtRole === 'emperor',
        `${label} 妖皇在世且唯一`);
      assert(w.demonKings.filter(k => k.alive && k.courtRole === 'emperor').length === 1,
        `${label} 妖皇至多一位`);
      assert(dc.members.length >= 2, `${label} 王庭成員至少 2（妖皇+諸侯）`);
      assert(dc.relation >= DEMON_RELATION_MIN && dc.relation <= DEMON_RELATION_MAX,
        `${label} 人妖關係有界（${dc.relation}）`);
      assert(dc.court.prestige >= 0 && dc.court.prestige <= 200, `${label} 王庭威望有界`);
      assert(dc.corePrice >= 20 && dc.corePrice <= 900, `${label} 內丹價有界`);
      assert(Number.isFinite(dc.strength) && dc.strength > 0, `${label} 王庭戰力有限為正`);
    } else {
      assert(!w.demonKings.some(k => k.alive && (k.courtRole === 'emperor' || k.courtRole === 'prince')),
        `${label} 無王庭時無妖皇/諸侯殘留`);
    }
    for (const k of w.demonKings) {
      if (!k.alive) continue;
      assert(k.courtLoyalty >= 0 && k.courtLoyalty <= 100, `${label} 諸侯忠誠有界`);
      assert(k.guardianLoyalty >= 0 && k.guardianLoyalty <= 100, `${label} 護宗忠誠有界`);
      if (k.humanRole) assert(DEMON_HUMAN_ROLES[k.humanRole], `${label} 化形身分合法`);
      if (k.humanRole === 'guest' || k.humanRole === 'spy')
        assert(k.hostSectId && w.sectById(k.hostSectId), `${label} 客卿/細作宿主宗門存在`);
      if (k.state === 'guardian') {
        const gs = w.sectById(k.sectId);
        assert(gs && gs.guardianBeast === k.name, `${label} 護宗靈獸與宗門參照一致`);
        assert(k.courtRole !== 'emperor' && k.courtRole !== 'prince',
          `${label} 護宗靈獸不同時為王庭成員`);
      }
      if (k.partnerAgentId) {
        const a = w.agents.find(p => p.id === k.partnerAgentId);
        assert(a && a.alive && a.demonPartnerId === k.id && !a.partnerId,
          `${label} 人妖道侶雙向參照一致`);
      }
    }
    for (const s of w.sects)
      assert(Number.isFinite(s.demonCores || 0) && (s.demonCores || 0) >= 0,
        `${label} 宗門內丹庫存非負有限`);
    for (const al of w.alliances)
      assert(!w.grudges.some(g => g.holderSectId && g.targetSectId
        && ((g.holderSectId === al.a && g.targetSectId === al.b)
          || (g.holderSectId === al.b && g.targetSectId === al.a))),
        `${label} 抗妖聯盟不製造同盟+仇敵並存`);
  };
  courtInvariant(world, '主世界');
  if (years >= 1000) {
    assert(st.demonCourtFounded >= 1, `妖族王庭曾立庭（${st.demonCourtFounded}次）`);
    assert(courtYears > 0 && courtYears < years,
      `王庭有時存在有時不存在（${courtYears}/${years}年）`);
    assert(st.humanDemonTrades >= 1, `人妖互市有發生（${st.humanDemonTrades}次）`);
    assert(st.demonCourtWars + st.humanDemonTrades >= 2, '人妖戰和皆有演化');
  }
  // 探針：合成強妖立庭→互市→勢力戰→勾結事發→細作暴露→護宗叛宗→妖皇繼承
  const probe = new World('demon-court-probe');
  for (let y = 0; y < 600 && probe.sects.length < 2; y++) probe.tick(); // 開宗時機隨機，跑到有宗門為止
  assert(probe.sects.length >= 2, '探針世界已有宗門');
  probe.demonCourt = null; probe.demonCourtCooldownUntil = 0;
  for (const k of probe.demonKings) { k.alive = false; k.courtRole = null; }
  const mkKing = (i, tier, transformed) => ({
    id: probe.nextDemonId++, name: '探針妖王' + i, tier, x: 20 + i * 3, y: 20,
    age: 300, power: 60 + tier * 8, transformed: !!transformed, alive: true,
    state: 'wild', sectId: null, hoard: 2000, bornYear: 0, lifespan: 3000,
    karmaGood: 0, karmaBad: 60, veinIdx: null, courtRole: null,
    courtLoyalty: 70, guardianLoyalty: 70, humanRole: null, hostSectId: null,
    identityKnown: false, partnerAgentId: null, partnerName: null, partnerBond: 0 });
  const kings = [mkKing(1, 6, true), mkKing(2, 5, true), mkKing(3, 5, false),
    mkKing(4, 4, false), mkKing(5, 4, true)];
  probe.demonKings.push(...kings);
  probe.chance = () => true; // 諸侯皆入朝
  assert(probe.foundDemonCourt(true), '強妖足夠可立王庭');
  delete probe.chance;
  assert(probe.demonEmperor() === kings[0], '最強者為妖皇');
  assert(probe.demonCourtMembers().length >= 3, '諸侯入朝');
  courtInvariant(probe, '立庭後');
  // 互市：宗門內丹售出、關係緩和
  const relBefore = probe.demonCourt.relation;
  // 售量 ri(0,3) 單次可能全擲 0（宗門少時尤甚）：重複開市至內丹流通，
  // 測的是互市機制本身，不賭單次擲骰
  let traded = false;
  for (let i = 0; i < 12 && !traded; i++) {
    for (const s of probe.sects) s.demonCores = 5;
    assert(probe.humanDemonTrade(true), '人妖互市可舉行');
    traded = probe.stats.demonCoresTraded > 0;
  }
  assert(probe.demonCourt.relation > relBefore, '互市緩和人妖關係');
  assert(traded, '內丹經互市流通');
  // 勢力戰：強制開戰，戰後關係下降、統計記錄
  const warsBefore = probe.stats.demonCourtWars;
  assert(probe.demonCourtWar(true), '人妖勢力戰可舉行');
  assert(probe.stats.demonCourtWars === warsBefore + 1, '勢力戰統計記錄');
  courtInvariant(probe, '勢力戰後');
  // 魔道勾結事發：正道結仇、業力加重（同盟不變量由 courtInvariant 驗）
  const evil = probe.sects.find(s => s.evil) || probe.sects[0];
  evil.evil = true; evil.demonPact = { since: probe.year, exposed: false };
  const badBefore = evil.karmaBad || 0;
  probe.chance = () => true;
  probe.demonCollusionYear();
  delete probe.chance;
  assert(evil.demonPact.exposed && probe.stats.demonCollusionsExposed > 0, '勾結妖族事發');
  assert((evil.karmaBad || 0) > badBefore, '勾結事發積惡業');
  courtInvariant(probe, '勾結事發後');
  // 化形細作暴露
  const spy = kings[1];
  spy.humanRole = 'spy'; spy.hostSectId = probe.sects[0].id; spy.identityKnown = false;
  probe.chance = () => true;
  probe.transformedDemonYear();
  delete probe.chance;
  assert(spy.humanRole === 'rogue' && spy.identityKnown && probe.stats.demonExposures > 0,
    '潛伏細作身分暴露遁走');
  // 護宗靈獸叛宗歸庭
  const guardian = kings[3];
  const home = probe.sects[0];
  guardian.state = 'guardian'; guardian.sectId = home.id; guardian.courtRole = null;
  home.guardianBeast = guardian.name; home.guardianTier = guardian.tier;
  guardian.guardianLoyalty = 20;
  assert(probe.guardianDefect(guardian, '受王庭感召，叛宗歸庭'), '護宗靈獸可叛宗');
  assert(home.guardianBeast === null && guardian.state === 'wild'
    && guardian.courtRole === 'prince', '叛宗後歸庭為諸侯、宗門護宗清空');
  courtInvariant(probe, '護宗叛宗後');
  // 妖皇隕落繼承
  const oldEmperor = probe.demonEmperor();
  const genBefore = probe.demonCourt.generation;
  probe.killDemonKing(oldEmperor, '探針隕落', null);
  assert(probe.demonCourt && probe.demonEmperor() && probe.demonEmperor() !== oldEmperor,
    '妖皇隕落諸侯繼位');
  assert(probe.demonCourt.generation === genBefore + 1, '繼承代數遞增');
  courtInvariant(probe, '妖皇繼承後');
  // 仙盆不回歸
  const heir = probe.agents.find(a => probe.canInherit(a));
  if (heir && !probe.basinOwner()) {
    probe.merit = 100;
    assert(probe.bindBasin(heir.id), '仙盆認主不回歸（王庭批次）');
    probe.basin.stones = 30;
    assert(probe.refineBasin(), '仙盆煉化不回歸（王庭批次）');
  }
  // 舊存檔：刪除王庭/化形/勾結欄位，載入補預設、round-trip、續演
  const legacy = JSON.parse(world.toSaveString());
  delete legacy.demonCourt; delete legacy.demonCourtCooldownUntil;
  for (const k of legacy.demonKings) {
    delete k.courtRole; delete k.courtLoyalty; delete k.guardianLoyalty;
    delete k.humanRole; delete k.hostSectId; delete k.partnerAgentId;
  }
  for (const s of legacy.sects) { delete s.demonPact; delete s.demonCores; }
  for (const k of ['demonCourtFounded','demonCourtWars','humanDemonTrades','guardianDefections'])
    delete legacy.stats[k];
  const loaded = World.deserialize(JSON.stringify(legacy));
  assert(loaded, '舊存檔（無王庭欄位）可載入');
  assert(loaded.demonCourt === null && loaded.stats.demonCourtFounded === 0,
    '舊存檔王庭預設未立庭、統計預設 0');
  courtInvariant(loaded, '舊存檔載入後');
  // 畸形王庭：妖皇失效+關係超界，載入裁決繼承或崩解不崩潰
  const broken = JSON.parse(probe.toSaveString());
  broken.demonCourt.emperorId = 999999;
  broken.demonCourt.relation = 9999; broken.demonCourt.prestige = -50;
  broken.demonCourt.corePrice = 'x';
  const fixed = World.deserialize(JSON.stringify(broken));
  assert(fixed, '畸形王庭存檔可載入不崩潰');
  courtInvariant(fixed, '畸形王庭修復後');
  const reloaded = World.deserialize(loaded.toSaveString());
  assert(reloaded, '舊存檔修復後 round-trip');
  for (let y = 0; y < 30; y++) reloaded.tick();
  courtInvariant(reloaded, '舊存檔續演30年後');
  const dc = world.demonCourtStats();
  console.log('妖族王庭通過（立庭' + st.demonCourtFounded + ' 崩解' + st.demonCourtCollapsed
    + ' 王庭存續' + courtYears + '年 繼承' + st.demonEmperorSuccessions
    + ' 爭位' + st.demonCourtChallenges + ' 人妖戰' + st.demonCourtWars
    + '（王庭勝' + st.demonCourtWarWins + '）協同獸潮' + st.coordinatedBeastTides
    + ' 互市' + st.humanDemonTrades + ' 抗妖聯盟' + st.antiDemonAlliances
    + ' 勾結' + st.demonCollusions + '/事發' + st.demonCollusionsExposed
    + ' 護宗叛宗' + st.guardianDefections + '/護宗抗妖' + st.guardianDefenses
    + ' 客卿' + st.transformedGuests + ' 細作' + st.demonSpies + ' 暴露' + st.demonExposures
    + ' 人妖道侶' + st.humanDemonPartners + ' 內丹流通' + st.demonCoresTraded
    + (dc.court ? '；現存第' + dc.court.generation + '代妖皇' + dc.emperor.name
      + ' 關係' + Math.round(dc.relation) : '；期末無王庭') + '）');
}


/* 勢力邊緣渲染純函數：邊框偵測/斜紋/標籤避碰/王庭遮罩（不碰模擬狀態） */
{
  const assert = require('node:assert/strict');
  // 全同勢力 3x3：只有外框 12 段，內部無邊
  const full = territoryBorderSegments(new Array(9).fill(7), 3, 3);
  assert.equal(full.length, 12, '3x3 全同勢力邊段=外框12');
  assert.ok(full.every(seg => seg.owner === 7), '邊段 owner 正確');
  // 兩勢力相鄰 2x2 [1,2;1,1]：勢力1 共8段、勢力2 共4段，交界雙方各一段
  const mixed = territoryBorderSegments([1, 2, 1, 1], 2, 2);
  assert.equal(mixed.length, 12, '2x2 混合勢力邊段總數');
  assert.equal(mixed.filter(seg => seg.owner === 1).length, 8, '勢力1邊段數');
  assert.equal(mixed.filter(seg => seg.owner === 2).length, 4, '勢力2邊段數');
  assert.ok(mixed.some(seg => seg.owner === 1 && seg.x === 0 && seg.y === 0 && seg.dir === 'E'),
    '交界處勢力1有東邊段');
  assert.ok(mixed.some(seg => seg.owner === 2 && seg.x === 1 && seg.y === 0 && seg.dir === 'W'),
    '交界處勢力2有西邊段');
  // 孤格與無主：中心孤格4段、全無主0段、邊段座標在格界上
  const lone = territoryBorderSegments([null, null, null, null, 9, null, null, null, null], 3, 3);
  assert.equal(lone.length, 4, '孤格邊段=4');
  assert.equal(territoryBorderSegments(new Array(9).fill(null), 3, 3).length, 0, '全無主無邊段');
  for (const seg of mixed.concat(full, lone)) {
    assert.ok(seg.x1 === seg.x2 || seg.y1 === seg.y2, '邊段為水平/垂直');
    assert.ok(seg.x1 >= 0 && seg.x2 <= 3 && seg.y1 >= 0 && seg.y2 <= 3, '邊段座標有界');
  }
  // 斜紋規格：品階愈高紋愈密、填色與紋色愈濃；超界 rank 夾值
  for (let r = 1; r < 4; r++) {
    assert.ok(FACTION_HATCH_BY_RANK[r].spacing < FACTION_HATCH_BY_RANK[r - 1].spacing,
      '品階愈高斜紋間距愈小');
    assert.ok(FACTION_HATCH_BY_RANK[r].hatchAlpha > FACTION_HATCH_BY_RANK[r - 1].hatchAlpha,
      '品階愈高斜紋愈濃');
    assert.ok(FACTION_HATCH_BY_RANK[r].fillAlpha > FACTION_HATCH_BY_RANK[r - 1].fillAlpha,
      '品階愈高填色愈濃');
  }
  assert.equal(factionHatchSpec(99).rank, 3, 'rank 超界夾至道統');
  assert.equal(factionHatchSpec(-2).rank, 0, 'rank 負值夾至小宗門');
  assert.equal(factionHatchSpec(undefined).rank, 0, 'rank 缺值預設小宗門');
  // 斜紋線段：確定性、格內有界、間距愈小線段愈多
  const h1 = hatchSegmentsForTile(3, 4, 0.5);
  assert.deepEqual(h1, hatchSegmentsForTile(3, 4, 0.5), '斜紋確定性');
  assert.ok(h1.length >= 2, '斜紋至少兩段');
  for (const seg of h1)
    for (const v of [seg.x1, seg.y1, seg.x2, seg.y2])
      assert.ok(v >= 0 && v <= 1, '斜紋座標在格內');
  assert.ok(hatchSegmentsForTile(3, 4, 0.25).length > h1.length, '間距小斜紋密');
  // 標籤避碰：重疊者只留高 priority、不重疊者全留、數量封頂
  const labels = factionLabelLayout([
    { id: 'a', x: 0, y: 0, w: 50, h: 17, priority: 10 },
    { id: 'b', x: 10, y: 2, w: 50, h: 17, priority: 30 },
    { id: 'c', x: 200, y: 0, w: 50, h: 17, priority: 20 },
    { id: 'd', x: 400, y: 0, w: 50, h: 17, priority: 1 },
  ], 9, 2);
  assert.deepEqual(labels, ['b', 'c', 'd'], '標籤避碰保留高優先且不重疊者');
  assert.equal(factionLabelLayout([
    { id: 'x', x: 0, y: 0, w: 10, h: 10, priority: 2 },
    { id: 'y', x: 100, y: 0, w: 10, h: 10, priority: 1 },
  ], 1, 2).length, 1, '標籤數量封頂');
  // 王庭遮罩：半徑1十字5格、半徑5共81格、邊界裁切不溢出
  assert.equal(demonCourtTerritoryMask(5, 5, 11, 11, 1).filter(Boolean).length, 5,
    '王庭遮罩半徑1=5格');
  assert.equal(demonCourtTerritoryMask(10, 10, 21, 21, 5).filter(Boolean).length, 81,
    '王庭遮罩半徑5=81格');
  const corner = demonCourtTerritoryMask(0, 0, 4, 4, 5);
  assert.equal(corner.length, 16, '王庭遮罩邊界裁切長度正確');
  assert.ok(corner[0], '王庭中心格在遮罩內');
  // 實世界領地邊段：owner 皆為現存宗門（渲染不改模擬狀態）
  if (world.sects.length) {
    const ids = new Set(world.sects.map(s2 => s2.id));
    const grid = world.tiles.map(t => (t.sectId && ids.has(t.sectId)) ? t.sectId : null);
    const segs = territoryBorderSegments(grid, 96, 64);
    assert.ok(segs.length > 0, '實世界領地有邊段');
    assert.ok(segs.every(seg => ids.has(seg.owner)), '邊段 owner 皆現存宗門');
    console.log('勢力邊緣通過（實世界邊段' + segs.length + ' 宗門' + world.sects.length
      + '；合成格/斜紋/標籤/遮罩探針全過）');
  } else {
    console.log('勢力邊緣通過（合成格/斜紋/標籤/遮罩探針全過；本局尚無宗門）');
  }
}


/* 飛地治理 + 天道主角機緣/干預 */
{
  const m = world.enclaveMetrics();
  assert(m.maxComponents <= 5, '單宗領地連通塊有界（max=' + m.maxComponents + '）');
  assert(m.enclaves <= 12, '天下飛地總數有界（' + m.enclaves + '）');
  assert(m.singleFar === 0, '期末無遠距單格飛地');
  assert(m.sectsWithEnclaves <= Math.ceil(m.sects / 2), '有飛地宗門不超過半數');
  // 合成探針：接壤割地為連通塊、遠距無接壤不割地、孤格飛地叛離
  const probe = new World('enclave-probe');
  const land = probe.tiles.filter(t => t.type !== 'ocean' && t.x > 5 && t.x < 30 && t.y > 5 && t.y < 30);
  const mkSect = (id, x, y) => ({ id, name: '探針宗' + id, x, y, territory: new Set(),
    wealth: 5000, rank: 0, evil: false, disciples: 100, prestige: 10, peakRealm: 3 });
  const A = mkSect(9001, land[0].x, land[0].y), B = mkSect(9002, land[0].x + 6, land[0].y);
  probe.sects.push(A, B); probe._sectMap = new Map(probe.sects.map(x => [x.id, x]));
  const claim = (sect, x, y) => { const t = probe.tile(x, y); if (!t || t.type === 'ocean') return;
    sect.territory.add(y * 96 + x); t.sectId = sect.id; };
  for (let dx = 0; dx < 3; dx++) for (let dy = 0; dy < 3; dy++) claim(A, A.x + dx, A.y + dy);
  for (let dx = 3; dx < 9; dx++) for (let dy = 0; dy < 3; dy++) claim(B, A.x + dx, A.y + dy);
  const moved = probe.transferTerritoryBlock(A, B, 4, null);
  assert(moved.length === 4, '接壤割地取得 4 格');
  assert(probe.territoryComponents(A).length === 1, '割地後勝者領地仍連通');
  const C = mkSect(9003, 90, 58); probe.sects.push(C);
  claim(C, 90, 58); claim(C, 91, 58);
  assert(probe.transferTerritoryBlock(A, C, 2, null).length === 0, '無接壤不割遠方飛地');
  claim(A, 90, 50); // A 的遠距孤格飛地
  probe.chance = () => true;
  probe.enclaveYear(A);
  assert(!A.territory.has(50 * 96 + 90), '遠距孤格飛地叛離/被吸收');
  // 主角：預設自行選機緣、傾向指引、關閉後手動抉擇
  const bw = new World('basin-auto');
  const heir = bw.agents.find(a => bw.canInherit(a));
  bw.merit = 200; assert(bw.bindBasin(heir.id), '主角認主');
  assert(bw.basin.autoChoice === true, '預設自行選機緣開');
  bw.basin.nextOpportunityYear = bw.year;
  bw.basinYear();
  assert(bw.basin.autoChoices >= 1 && bw.basin.lastChoice, '主角自行抉擇機緣並記錄');
  assert(bw.basinIntervene('guidance', 'secret'), '傳音指引可用');
  assert(bw.basin.tendency === 'secret', '指引設定傾向');
  bw.basin.nextOpportunityYear = bw.year; bw.basinYear();
  assert(bw.basin.lastChoice === 'secret', '自行抉擇尊重天道傾向');
  assert(bw.setBasinAutoChoice(false), '可關閉自行抉擇');
  bw.basin.nextOpportunityYear = bw.year; bw.basinYear();
  assert(bw.basin.pendingOpportunity && bw.basin.pendingOpportunity.options.length === 3,
    '關閉後機緣待玩家抉擇');
  assert(bw.chooseBasinOpportunity(bw.basin.pendingOpportunity.options[0]), '手動抉擇機緣');
  // 干預選項：成本/冷卻/效果/護道擋死劫
  bw.merit = 200;
  const beforeDao = bw.daoHeartOf(heir);
  assert(bw.basinIntervene('enlighten'), '點化可用');
  assert(bw.daoHeartOf(heir) > beforeDao, '點化提升道心');
  assert(!bw.basinInterveneInfo('enlighten').ok, '點化冷卻中不可重複');
  const beforeLuck = heir.luck;
  assert(bw.basinIntervene('fortune'), '改運可用');
  assert(heir.luck > beforeLuck, '改運提升氣運');
  assert(bw.basinIntervene('trial'), '降考驗可用');
  assert(bw.basinIntervene('gift', 'pill'), '賜機緣（丹藥方向）可用');
  assert(bw.basinIntervene('guard'), '護道可用');
  bw.kill(heir, '測試死劫', true, { cat: 'killed' });
  assert(heir.alive && bw.basinOwner() === heir, '護道擋下一次死劫');
  assert(bw.stats.basinGuardSaves >= 1, '護道救援計數');
  bw.merit = 0;
  assert(!bw.basinInterveneInfo('trial').ok, '功德不足干預不可用');
  // 舊存檔 basin 無新欄位：載入預設 autoChoice=true
  const legacy = JSON.parse(bw.toSaveString());
  for (const k of ['autoChoice','personality','tendency','nextOpportunityYear',
    'pendingOpportunity','guardCharges','cooldowns','autoChoices','lastChoice'])
    delete legacy.basin[k];
  const loaded = World.deserialize(JSON.stringify(legacy));
  assert(loaded && loaded.basin.autoChoice === true, '舊存檔主角預設自行選機緣');
  console.log('飛地治理通過（宗門' + m.sects + ' 有飛地' + m.sectsWithEnclaves
    + ' 飛地' + m.enclaves + '處/' + m.enclaveTiles + '格 錨點據點' + m.anchored
    + ' 遠距單格' + m.singleFar + ' 最大連通塊數' + m.maxComponents
    + '；累計補給費' + (world.stats.enclaveUpkeepPaid || 0)
    + ' 飛地喪失' + (world.stats.enclaveLost || 0) + '次/'
    + (world.stats.enclaveTilesLost || 0) + '格 連通割地'
    + (world.stats.contiguousSpoils || 0) + '次 改掠奪'
    + (world.stats.plunderInsteadOfAnnex || 0) + '次）');
  console.log('天道主角通過（自行抉擇' + bw.basin.autoChoices
    + ' 干預' + bw.stats.basinInterventions + ' 護道救援' + bw.stats.basinGuardSaves + '）');
}


/* 天下紀元・史官編年：遲滯更替、里程碑只觸發一次、舊存檔補紀 */
{
  const e = world.epoch;
  assert(e && EPOCH_KINDS[e.kind], '目前紀元合法');
  assert(e.history.length >= 1 && e.history.length <= EPOCH_HISTORY_CAP,
    '紀元歷史有界（' + e.history.length + '筆）');
  for (let i = 1; i < e.history.length; i++) {
    assert(e.history[i].since > e.history[i - 1].since, '紀元歷史年份單調遞增');
    assert(e.history[i - 1].until === e.history[i].since, '紀元起訖相接');
  }
  assert(e.history[e.history.length - 1].until === null
    && e.history[e.history.length - 1].kind === e.kind
    && e.history[e.history.length - 1].since === e.since, '目前紀元與歷史末筆一致');
  for (let i = 0; i < e.history.length; i++) {
    const h = e.history[i];
    if (h.until === null) continue;
    const dur = h.until - h.since;
    assert(dur >= EPOCH_EXCEPTION_MIN_YEARS,
      '紀元存續不低於例外下限（' + h.name + ' ' + dur + '年）');
    // exception 標在「因例外而開始」的新紀元上；舊紀元短於 60 年
    // 只允許發生在下一個紀元為例外提前改元時
    const next = e.history[i + 1];
    if (!(next && next.exception)) assert(dur >= EPOCH_MIN_YEARS,
      '一般更替紀元最短存續 60 年（' + h.name + ' ' + dur + '年）');
  }
  assert(st.epochChanges === e.history.length - 1
    || e.history.length === EPOCH_HISTORY_CAP, '更替次數與歷史一致（封頂時除外）');
  // 里程碑：每項至多一次、功德與定義一致、統計一致
  const mKeys = Object.keys(e.milestones);
  assert(mKeys.length <= MILESTONE_DEFS.length, '里程碑總數有界');
  let meritSum = 0, freshCount = 0;
  for (const k of mKeys) {
    const def = MILESTONE_DEFS.find(d => d.key === k);
    assert(def, '里程碑 key 合法 ' + k);
    const m = e.milestones[k];
    if (m.preexisting) assert(m.merit === 0 && m.year === null, '載入前里程碑不給功德');
    else {
      assert(m.merit === def.merit && m.year > 0 && m.year <= world.year,
        '里程碑功德/年份正確 ' + k);
      meritSum += m.merit; freshCount++;
    }
  }
  assert(st.milestoneMerit === meritSum && st.milestonesAchieved === freshCount,
    '里程碑功德統計一致（+' + meritSum + '）');
  assert(MILESTONE_DEFS.reduce((n, d) => n + d.merit, 0) === 185, '里程碑功德總量 185');
  // 面板資料有界
  const panel = world.epochPanelData();
  assert(panel.history.length <= 8 && panel.milestones.length <= 8, '面板資料有界');
  assert(panel.current.kind === e.kind && panel.current.duration === world.year - e.since
    && typeof panel.current.basis === 'string' && panel.current.basis.length > 0,
    '面板目前紀元/持續年數/依據正確');
  // 候選分類探針（靈氣門檻/預設）
  const probe = new World('epoch-probe');
  probe.qi = 1.9; assert(probe.epochCandidate().kind === 'spirit', '靈氣高→靈氣盛世候選');
  probe.qi = 0.5; assert(probe.epochCandidate().kind === 'winter', '靈氣低→末法寒冬候選');
  probe.qi = 1.0; assert(probe.epochCandidate().kind === 'heroes', '無勢獨大→群雄並起');
  // 遲滯：候選連續成立但未滿 60 年不更替，滿 60 年才更替
  probe.qi = 1.9;
  for (const y of [10, 20, 30]) { probe.year = y; probe.epochYear(); }
  assert(probe.epoch.kind === 'heroes' && probe.epoch.candidate.streak === 3,
    '候選連續 3 次成立但紀元未滿 60 年不更替');
  probe.year = 60; probe.epochYear();
  assert(probe.epoch.kind === 'spirit' && probe.epoch.since === 60,
    '滿 60 年且候選持續成立才更替');
  // 例外提前：未滿 20 年不更替，滿 20 年可提前且標記 exception
  const ex = new World('epoch-exception');
  ex.year = 100; ex.epoch.since = 90; ex.epoch.history[0].since = 90;
  assert(ex.setEpochUrgent('winter', '天地量劫【靈氣衰退】爆發'), '例外訊號可設定');
  ex.epochYear();
  assert(ex.epoch.kind === 'heroes', '例外提前仍受 20 年下限約束');
  ex.epoch.since = 75; ex.epoch.history[0].since = 75;
  ex.epochYear();
  assert(ex.epoch.kind === 'winter' && ex.stats.epochExceptions === 1
    && ex.epoch.history[0].until - ex.epoch.history[0].since === 25
    && ex.epoch.history[1].exception === true, '滿 20 年例外提前改元且有界標記');
  // 里程碑只觸發一次
  const ms = new World('epoch-milestone');
  ms.cumulative[3] = 1; ms.merit = 0;
  assert(ms.checkMilestones().includes('realm3') && ms.merit === 5, '首位金丹里程碑給功德');
  assert(!ms.checkMilestones().includes('realm3') && ms.merit === 5, '里程碑不重複觸發');
  assert(ms.events.filter(ev => ev.text.includes('天下第一次【首位金丹】')).length === 1,
    '里程碑大事記只寫一次');
  // 舊存檔：刪 epoch 欄位模擬，載入補紀不刷里程碑/不給功德
  const legacy = JSON.parse(world.toSaveString());
  delete legacy.epoch;
  legacy.merit = 37;
  const epochLogsBefore = legacy.events
    .filter(ev => /史官編年|天下第一次/.test(ev.text)).length;
  const loaded = World.deserialize(JSON.stringify(legacy));
  assert(loaded && loaded.epoch && EPOCH_KINDS[loaded.epoch.kind], '舊存檔紀元可判定');
  assert(loaded.epoch.since === loaded.year, '舊存檔目前紀元 since=載入年份');
  assert(loaded.merit === 37, '舊存檔載入不給里程碑功德');
  assert(Object.values(loaded.epoch.milestones)
    .every(m => m.preexisting && m.merit === 0 && m.year === null),
    '舊存檔已達成里程碑皆標載入前已達成');
  assert(loaded.events.filter(ev => /史官編年|天下第一次/.test(ev.text)).length
    === epochLogsBefore, '舊存檔載入不刷紀元/里程碑大事記');
  const preKeys = Object.keys(loaded.epoch.milestones);
  for (let y = 0; y < 30; y++) loaded.tick();
  for (const k of preKeys)
    assert(loaded.epoch.milestones[k].preexisting
      && loaded.epoch.milestones[k].year === null, '續演不重刷載入前里程碑 ' + k);
  const reloaded = World.deserialize(loaded.toSaveString());
  assert(reloaded && reloaded.epoch.kind === loaded.epoch.kind
    && reloaded.epoch.since === loaded.epoch.since, '紀元 round-trip 一致');
  const dist = {};
  for (const h of e.history) dist[h.name] = (dist[h.name] || 0) + 1;
  console.log('天下紀元通過（目前【' + e.name + '】自第' + e.since + '年 更替'
    + st.epochChanges + '次 例外' + st.epochExceptions + '次 分布'
    + JSON.stringify(dist) + ' 里程碑' + mKeys.length + '/' + MILESTONE_DEFS.length
    + '：' + mKeys.map(k => MILESTONE_DEFS.find(d => d.key === k).name
      + '@' + e.milestones[k].year).join(' ') + ' 功德+' + meritSum + '）');
}

/* 凡人城鎮・郡縣民生：階級/民生有界、王都唯一、升降遲滯、舊存檔推導 */
{
  const tp = world.townPanelData();
  assert(tp.counts.reduce((a, b) => a + b, 0) === world.villages.length,
    '階級分布總和=聚落數');
  assert(tp.counts[4] <= 1, '王都至多一處');
  assert(tp.top.length <= 8 && tp.troubled.length <= 3, '城鎮面板資料有界');
  assert(tp.awakenFactor >= TOWN_AWAKEN_MIN && tp.awakenFactor <= TOWN_AWAKEN_MAX,
    '弟子流入倍率封頂（' + tp.awakenFactor.toFixed(3) + '）');
  for (const v of world.villages) {
    assert(Number.isInteger(v.tier) && v.tier >= 0 && v.tier <= 4, '階級合法 ' + v.name);
    assert(v.welfare >= TOWN_WELFARE_MIN && v.welfare <= TOWN_WELFARE_MAX
      && v.unrest >= 0 && v.unrest <= 100 && v.granary >= 0 && v.granary <= 100,
      '民生/民怨/糧倉有界 ' + v.name);
    if (v.tier === 4) assert(world.towns.capitalId === v.id, '王都與 capitalId 一致');
  }
  if (tp.capital) assert(tp.capital.tier === 4 && tp.counts[4] === 1, '面板王都正確');
  // ensure/panel 不耗 RNG（確定性裁決）
  const rngState = world.rng.state;
  world.ensureTownState(); world.townPanelData();
  assert(world.rng.state === rngState, 'ensureTownState/townPanelData 不耗 RNG');
  // 升格與容量獎勵只給首度達階（升降循環不刷容量）
  const probe = new World('town-probe');
  for (const v of probe.villages) { v.welfare = 70; v.unrest = 0; v.granary = 80; v.tierSince = probe.year; }
  const pv = probe.villages[0];
  pv.pop = 16000; pv.capacity = 100000; pv.tier = 1; pv.peakTier = 1;
  pv.tierSince = probe.year - 40;
  const capBefore = pv.capacity;
  probe.townYear();
  assert(pv.tier === 2 && probe.stats.townPromotions === 1, '人口達門檻升格縣城');
  assert(Math.abs(pv.capacity - capBefore * 1.04) < 1, '首度達階容量 +4%');
  pv.pop = 100; pv.tierSince = probe.year - 40; probe.townYear();
  assert(pv.tier === 1 && probe.stats.townDemotions === 1, '人口凋零降格（遲滯門檻）');
  const capAfterDemote = pv.capacity;
  pv.pop = 16000; pv.tierSince = probe.year - 40; probe.townYear();
  assert(pv.tier === 2 && pv.capacity === capAfterDemote, '重返舊階不重複給容量獎勵');
  // 定都與遷都（遷都需逾舊都三成且舊都已立百年）
  const cap = new World('town-capital');
  for (const v of cap.villages) { v.pop = 1000; v.capacity = 500000; v.welfare = 70; v.unrest = 0; v.granary = 80; v.tier = 0; v.peakTier = 0; v.tierSince = cap.year; }
  cap.villages[0].pop = 70000;
  cap.townYear();
  assert(cap.towns.capitalId === cap.villages[0].id && cap.villages[0].tier === 4,
    '最大城達門檻定都為王都');
  assert(cap.events.some(e => e.text.includes('定都')), '定都寫入大事記');
  cap.villages[1].pop = 100000;
  cap.townYear();
  assert(cap.towns.capitalId === cap.villages[0].id, '舊都未滿百年不遷都');
  cap.towns.capitalSince = cap.year - 150;
  cap.townYear();
  assert(cap.towns.capitalId === cap.villages[1].id && cap.villages[1].tier === 4
    && cap.villages[0].tier === 3 && cap.stats.capitalMoves === 1,
    '新城逾舊都三成且滿百年遷都，舊都降郡城');
  // 饑荒賑災與民變（損失封頂、冷卻、國力受損有界）
  const dis = new World('town-disaster');
  for (const v of dis.villages) { v.welfare = 70; v.unrest = 0; v.granary = 80; v.tierSince = dis.year; }
  const dv = dis.villages[0];
  dv.granary = 0; dv.welfare = 20; dv.townCooldownUntil = 0;
  dis.market.prosperity = 200; dis.dynasty.prosperity = 1.2;
  dis.chance = () => true;
  dis.townYear();
  assert(dis.stats.townReliefs === 1 && dv.granary === 55, '糧倉見底逢坊市繁榮得賑災');
  dv.unrest = 99; dv.welfare = 20; dv.granary = 80; dv.townCooldownUntil = 0;
  const popBefore = dv.pop, dynBefore = dis.dynasty.prosperity;
  dis.townYear();
  assert(dis.stats.townUprisings === 1 && dv.unrest === 45, '民怨爆表爆發民變後回落');
  assert(popBefore - dv.pop <= Math.round(popBefore * 0.02) + 1, '民變人口損失封頂 2%');
  assert(Math.abs((dynBefore - dis.dynasty.prosperity) - 0.008) < 0.003,
    '民變國力受損有界（-0.008，含民生漂移）');
  // 舊存檔：刪 towns 與聚落民生欄位，載入推導不刷大事記/不給功德
  const legacy = JSON.parse(world.toSaveString());
  delete legacy.towns;
  for (const v of legacy.villages) {
    delete v.tier; delete v.peakTier; delete v.welfare;
    delete v.unrest; delete v.granary; delete v.tierSince; delete v.townCooldownUntil;
  }
  legacy.merit = 37;
  const townLogsBefore = legacy.events
    .filter(e => /郡縣升格|郡縣衰落|定都|遷都/.test(e.text)).length;
  const loaded = World.deserialize(JSON.stringify(legacy));
  assert(loaded && loaded.towns, '舊存檔郡縣狀態可推導');
  assert(loaded.merit === 37, '舊存檔載入不給功德');
  assert(loaded.events.filter(e => /郡縣升格|郡縣衰落|定都|遷都/.test(e.text)).length
    === townLogsBefore, '舊存檔載入不刷郡縣大事記');
  for (const v of loaded.villages)
    assert(Number.isInteger(v.tier) && v.welfare >= TOWN_WELFARE_MIN
      && v.welfare <= TOWN_WELFARE_MAX && v.unrest >= 0 && v.unrest <= 100
      && v.granary >= 0 && v.granary <= 100, '舊存檔推導欄位有界 ' + v.name);
  assert(loaded.villages.filter(v => v.tier === 4).length <= 1, '舊存檔王都至多一處');
  for (let y = 0; y < 30; y++) loaded.tick();
  const lp = loaded.townPanelData();
  assert(lp.counts.reduce((a, b) => a + b, 0) === loaded.villages.length
    && lp.counts[4] <= 1, '舊存檔續演階級/王都不變量成立');
  const reloaded = World.deserialize(loaded.toSaveString());
  assert(reloaded && reloaded.towns.capitalId === loaded.towns.capitalId
    && reloaded.villages.every((v, i) => v.tier === loaded.villages[i].tier),
    '郡縣 round-trip 一致（王都/階級）');
  console.log('郡縣民生通過（分布 王都' + tp.counts[4] + '/郡城' + tp.counts[3]
    + '/縣城' + tp.counts[2] + '/鎮' + tp.counts[1] + '/村莊' + tp.counts[0]
    + ' 平均民生' + tp.avgWelfare + ' 平均民怨' + tp.avgUnrest
    + ' 流入×' + tp.awakenFactor.toFixed(3)
    + ' 升格' + tp.promotions + ' 衰落' + tp.demotions
    + ' 饑荒' + tp.famines + ' 賑災' + tp.reliefs
    + ' 民變' + tp.uprisings + ' 遷徙' + tp.migrations
    + ' 遷都' + tp.capitalMoves + '）');
}

/* 天時四季・旱澇蝗疫：遲滯轉換、分區暴露、災害封頂、舊存檔推導 */
{
  const cp = world.climatePanelData();
  assert(CLIMATE_KINDS[world.climate.kind], '目前天時合法');
  assert(world.climate.moisture >= -1 && world.climate.moisture <= 1
    && world.climate.temp >= -1 && world.climate.temp <= 1, '濕溫指數有界');
  assert(cp.awakenFactor >= CLIMATE_AWAKEN_MIN
    && cp.awakenFactor <= CLIMATE_AWAKEN_MAX, '天時弟子流入倍率封頂');
  assert(cp.transitions <= Math.floor(world.year / CLIMATE_MIN_YEARS) + 1,
    '天時年均轉換次數有界（遲滯，' + cp.transitions + '次/' + world.year + '年）');
  assert(world.climate.history.length <= CLIMATE_HISTORY_CAP
    && world.climate.recent.length <= CLIMATE_RECENT_CAP, '天時歷史/災害紀錄有界');
  for (let i = 1; i < world.climate.history.length; i++)
    assert(world.climate.history[i].since > world.climate.history[i - 1].since,
      '天時歷史年份單調遞增');
  const yearsSum = Object.values(cp.yearsByKind).reduce((a, b) => a + b, 0);
  assert(yearsSum === cp.yearsTracked && cp.yearsTracked <= world.year,
    '天時年數統計一致');
  assert(cp.fairRatio >= 0 && cp.fairRatio <= 1, '豐年比例有界');
  assert(cp.regions.length === Object.keys(CLIMATE_REGIONS).length
    && cp.regions.reduce((a, r) => a + r.count, 0) === world.villages.length,
    '分區概況涵蓋全部聚落');
  assert(cp.recent.length <= 10
    && cp.recent.every(r => r.year > world.year - 10
      && r.lossFrac <= CLIMATE_MAX_LOSS_FRAC), '近十年災害面板有界且損失封頂');
  assert(cp.maxLossFrac <= CLIMATE_MAX_LOSS_FRAC,
    '歷代單次災害人口損失封頂 1.5%（最大 ' + (cp.maxLossFrac * 100).toFixed(2) + '%）');
  if (world.year >= 1000)
    assert(cp.droughts + cp.floods + cp.locusts + cp.plagues > 0, '災害確有發生');
  for (const v of world.villages)
    assert(v.welfare >= TOWN_WELFARE_MIN && v.welfare <= TOWN_WELFARE_MAX
      && v.unrest >= 0 && v.unrest <= 100 && v.granary >= 0 && v.granary <= 100,
      '天時下民生/民怨/糧倉仍有界 ' + v.name);
  assert(world.townPanelData().counts[4] <= 1, '天時下王都至多一處');
  assert(cur[1] > cur[2] && cur[2] > cur[3] && cur[3] > cur[4],
    '天時下金字塔分布不變');
  // ensure/panel 不耗 RNG
  const rngState = world.rng.state;
  world.ensureClimateState(); world.climatePanelData(); world.climateCandidate();
  assert(world.rng.state === rngState, 'ensureClimateState/panel/candidate 不耗 RNG');
  // 分區差異：旱傷北方、澇傷南方、嚴寒傷北方、蝗傷中原
  assert(world.climateExposure('drought', 'north')
    > world.climateExposure('drought', 'south'), '旱災暴露北境>南疆');
  assert(world.climateExposure('flood', 'south')
    > world.climateExposure('flood', 'north'), '洪澇暴露南疆>北境');
  assert(world.climateExposure('cold', 'north')
    > world.climateExposure('cold', 'south'), '嚴寒暴露北境>南疆');
  assert(world.climateExposure('locust', 'central')
    > world.climateExposure('locust', 'south'), '蝗災暴露中原>南疆');
  // 遲滯：候選連續成立但現天時未滿 6 年不轉換，滿 6 年才轉換
  const probe = new World('climate-probe');
  for (const v of probe.villages) v.climateCooldownUntil = 99999;
  probe.climate.kind = 'normal'; probe.climate.since = probe.year;
  probe.climate.moisture = -0.9; probe.climate.temp = 0;
  probe.climate.candidate = null; probe.climate.candidateStreak = 0;
  for (let i = 0; i < CLIMATE_STREAK_NEEDED; i++) probe.climateYear();
  assert(probe.climate.kind === 'normal'
    && probe.climate.candidateStreak >= CLIMATE_STREAK_NEEDED,
    '候選連續成立但天時未滿 6 年不轉換（遲滯）');
  probe.climate.since = probe.year - 10;
  probe.climate.history[probe.climate.history.length - 1].since = probe.year - 10;
  probe.climateYear();
  assert(probe.climate.kind === 'drought' && probe.stats.climateTransitions === 1,
    '滿 6 年且候選持續成立才轉入久旱');
  // 豐年回饋封頂：糧倉/民生小幅上升、流入 ×1.01
  const fair = new World('climate-fair');
  for (const v of fair.villages) {
    v.climateCooldownUntil = 99999; v.granary = 50; v.welfare = 60; v.unrest = 20;
  }
  fair.climate.kind = 'fair'; fair.climate.since = fair.year;
  fair.climate.moisture = 0.05; fair.climate.temp = 0.05;
  fair.climate.candidate = null; fair.climate.candidateStreak = 0;
  const fv = fair.villages[0];
  fair.climateYear();
  assert(fv.granary > 50.3 && fv.granary < 51, '豐年糧倉回升有界（+' + (fv.granary - 50).toFixed(2) + '）');
  assert(fv.welfare > 60.05 && fv.welfare < 60.3, '豐年民生微升有界');
  assert(fv.unrest < 20 && fv.unrest > 19.5, '豐年民怨微降有界');
  assert(fair.climate.awakenFactor === CLIMATE_AWAKEN_MAX, '豐年弟子流入倍率封頂 1.02');
  // 災年衝擊封頂且不抽乾糧倉（底線 10）
  const dry = new World('climate-dry');
  for (const v of dry.villages) {
    v.climateCooldownUntil = 99999; v.granary = 50; v.welfare = 60; v.unrest = 20;
  }
  dry.climate.kind = 'drought'; dry.climate.since = dry.year;
  dry.climate.moisture = -0.6; dry.climate.temp = 0.1;
  dry.climate.candidate = null; dry.climate.candidateStreak = 0;
  const dv = dry.villages[0]; dv.granary = 8;
  const dv2 = dry.villages[1];
  dry.climateYear();
  assert(dv2.granary < 49.7 && dv2.granary > 48.5, '旱年糧倉下降有界');
  assert(dv.granary >= 8, '天時年效應不抽乾糧倉（底線保護）');
  assert(dry.climate.awakenFactor >= CLIMATE_AWAKEN_MIN
    && dry.climate.awakenFactor < 1, '災年弟子流入倍率有界');
  // 災害機率連動：疫病隨民怨/密度/糧倉低上升；旱災隨天時/分區上升
  const sickTown = { x: 48, y: 60, pop: 90000, capacity: 100000, granary: 10, unrest: 80 };
  const calmTown = { x: 48, y: 60, pop: 10000, capacity: 100000, granary: 90, unrest: 0 };
  assert(world.climateDisasterProb(sickTown, 'plague')
    > world.climateDisasterProb(calmTown, 'plague') * 2,
    '疫病機率隨民怨/密度/糧倉低上升');
  const northTown = { x: 48, y: 2, pop: 10000, capacity: 100000, granary: 50, unrest: 0 };
  const southTown = { x: 48, y: 60, pop: 10000, capacity: 100000, granary: 50, unrest: 0 };
  probe.climate.kind = 'drought';
  const droughtNorthP = probe.climateDisasterProb(northTown, 'drought');
  probe.climate.kind = 'fair';
  assert(droughtNorthP > probe.climateDisasterProb(southTown, 'drought') * 3,
    '旱災機率隨久旱天時與北境暴露上升');
  // 單次災害結算：損失封頂、冷卻、減災封頂、賑災善業、劫掠惡業
  const dis = new World('climate-disaster');
  const tv = dis.villages[0];
  const tile = dis.tile(tv.x, tv.y); tile.sectId = null;
  Object.assign(tv, { pop: 100000, capacity: 300000, granary: 80, welfare: 70, unrest: 10 });
  const rec = dis.applyClimateDisaster(tv, 'plague', 1, {});
  assert(rec.loss <= Math.round(100000 * CLIMATE_MAX_LOSS_FRAC)
    && rec.lossFrac <= CLIMATE_MAX_LOSS_FRAC, '疫病單次人口損失封頂 1.5%');
  assert(tv.climateCooldownUntil === dis.year + 12, '災後冷卻 12 年');
  assert(dis.stats.climatePlagues === 1, '疫病統計計數');
  const fakeSect = { id: 99991, name: '試煉宗', evil: false, arrayLevel: 10,
    alchemists: 5, buildings: { alchemyRoom: 3, herbGarden: 3 },
    fame: 0, karmaGood: 0, karmaBad: 0, wealth: 0 };
  dis.sects.push(fakeSect); tile.sectId = fakeSect.id;
  const profs = { 99991: { '煉丹師': 5, '靈植師': 5 } };
  tv.infra = { water: 0, reserve: 0, clinic: 0, road: 0 }; // 隔離宗門減災（設施另測）
  const plagueMit = dis.climateMitigation(tv, 'plague', fakeSect, profs);
  assert(plagueMit > 0.4 && plagueMit <= CLIMATE_MITIGATION_CAP,
    '煉丹師防疫減災有界（' + plagueMit.toFixed(2) + '）');
  const locustMit = dis.climateMitigation(tv, 'locust', fakeSect, profs);
  assert(locustMit <= CLIMATE_MITIGATION_CAP && locustMit > plagueMit,
    '靈植師+護宗大陣驅蝗減災封頂 55%');
  let relieved = false;
  for (let i = 0; i < 30 && !relieved; i++) {
    dis.year++;
    Object.assign(tv, { pop: 100000, granary: 80, welfare: 70, unrest: 10 });
    relieved = dis.applyClimateDisaster(tv, 'drought', 0.5, profs).relieved;
  }
  assert(relieved && fakeSect.karmaGood > 0 && dis.stats.climateReliefs >= 1,
    '正道轄地賑災得善業聲望');
  fakeSect.evil = true;
  let looted = false;
  for (let i = 0; i < 30 && !looted; i++) {
    dis.year++;
    Object.assign(tv, { pop: 100000, granary: 80, welfare: 70, unrest: 10 });
    looted = dis.applyClimateDisaster(tv, 'flood', 0.5, profs).looted;
  }
  assert(looted && fakeSect.karmaBad > 0 && dis.stats.climateLootings >= 1,
    '魔道趁災劫掠得惡業');
  assert(dis.climateMitigation(tv, 'plague', fakeSect, profs) < plagueMit,
    '魔道轄地減災打折（護己不護民）');
  // 舊存檔：刪 climate 與聚落災害冷卻/天時統計，載入推導不刷事件/不給功德/不選主角
  const legacy = JSON.parse(world.toSaveString());
  delete legacy.climate;
  for (const v of legacy.villages) delete v.climateCooldownUntil;
  for (const k of Object.keys(legacy.stats))
    if (k.startsWith('climate')) delete legacy.stats[k];
  legacy.merit = 37;
  const basinIdBefore = legacy.basin ? legacy.basin.id : null;
  const climateLogsBefore = legacy.events
    .filter(e => /天時轉換|旱災：|洪澇：|蝗災：|疫病：/.test(e.text)).length;
  const loaded = World.deserialize(JSON.stringify(legacy));
  assert(loaded && loaded.climate && CLIMATE_KINDS[loaded.climate.kind],
    '舊存檔天時可依紀元/靈氣推導');
  assert(loaded.climate.since === loaded.year, '舊存檔天時 since=載入年份');
  assert(loaded.merit === 37, '舊存檔載入不給功德');
  assert((loaded.basin ? loaded.basin.id : null) === basinIdBefore,
    '舊存檔載入不選/不換主角');
  assert(loaded.events.filter(e => /天時轉換|旱災：|洪澇：|蝗災：|疫病：/.test(e.text)).length
    === climateLogsBefore, '舊存檔載入不刷天時/災害大事記');
  assert(loaded.villages.every(v => Number.isFinite(v.climateCooldownUntil)),
    '舊存檔聚落災害冷卻預設補齊');
  for (let y = 0; y < 30; y++) loaded.tick();
  const lp = loaded.climatePanelData();
  assert(CLIMATE_KINDS[lp.kind] && lp.maxLossFrac <= CLIMATE_MAX_LOSS_FRAC
    && loaded.townPanelData().counts[4] <= 1, '舊存檔續演天時/王都不變量成立');
  const reloaded = World.deserialize(loaded.toSaveString());
  assert(reloaded && reloaded.climate.kind === loaded.climate.kind
    && reloaded.climate.since === loaded.climate.since,
    '天時 round-trip 一致');
  console.log('天時四季通過（目前【' + cp.name + '】持續' + cp.duration + '年 分布'
    + Object.keys(CLIMATE_KINDS).map(k => CLIMATE_KINDS[k].name
      + (cp.yearsTracked ? Math.round(cp.yearsByKind[k] / cp.yearsTracked * 100) : 0) + '%').join(' ')
    + ' 轉換' + cp.transitions + '次 災害 旱' + cp.droughts + '/澇' + cp.floods
    + '/蝗' + cp.locusts + '/疫' + cp.plagues + ' 賑災' + cp.reliefs
    + ' 劫掠' + cp.lootings + ' 災損人口' + cp.disasterLoss
    + ' 單次最大損失' + (cp.maxLossFrac * 100).toFixed(2) + '%）');
}


/* 郡縣水利・義倉醫館：設施有界、興建/衰敗、減災封頂、義倉解饑、舊存檔推導 */
{
  const tp = world.townPanelData();
  for (const v of world.villages)
    for (const k of Object.keys(INFRA_KINDS))
      assert(Number.isInteger(v.infra[k]) && v.infra[k] >= 0
        && v.infra[k] <= INFRA_MAX, '設施等級有界 ' + v.name + k);
  for (const k of Object.keys(INFRA_KINDS))
    assert(tp.infraAvg[k] >= 0 && tp.infraAvg[k] <= INFRA_MAX,
      '設施平均有界 ' + k);
  if (world.year >= 1000)
    assert(tp.infraBuilt > 0, '設施確有興建（歷代 ' + tp.infraBuilt + '）');
  assert(tp.top.every(t => t.infra
    && Object.keys(INFRA_KINDS).every(k => t.infra[k] >= 0 && t.infra[k] <= INFRA_MAX)),
    '面板城鎮列含設施等級');
  assert(cur[1] > cur[2] && cur[2] > cur[3] && cur[3] > cur[4],
    '設施下金字塔分布不變');
  // ensure/panel/target 不耗 RNG
  const rngState = world.rng.state;
  world.ensureTownState(); world.townPanelData();
  world.infraTarget(world.villages[0], 'water');
  assert(world.rng.state === rngState, 'ensureInfra/panel/target 不耗 RNG');
  // 設施減災：無主之地亦有效、封頂 22% 貢獻、合計夾 55%
  const probe = new World('infra-probe');
  const pv = probe.villages[0];
  probe.tile(pv.x, pv.y).sectId = null;
  pv.infra = { water: 5, reserve: 5, clinic: 5, road: 5 };
  const plagueMit = probe.climateMitigation(pv, 'plague', null, {});
  assert(plagueMit > 0.1 && plagueMit <= INFRA_MITIGATION_CAP,
    '醫館防疫減災（無主亦有效，' + plagueMit.toFixed(3) + '）');
  assert(probe.climateMitigation(pv, 'drought', null, {}) > 0.1,
    '水利防旱減災');
  pv.infra = { water: 0, reserve: 0, clinic: 0, road: 0 };
  assert(probe.climateMitigation(pv, 'plague', null, {}) === 0,
    '無設施無主減災為 0');
  // 設施降低災害機率
  const base = { x: 48, y: 60, pop: 50000, capacity: 100000, granary: 50, unrest: 40 };
  const withClinic = { ...base, infra: { clinic: 5 } };
  assert(probe.climateDisasterProb(withClinic, 'plague')
    < probe.climateDisasterProb(base, 'plague'), '醫館降低疫病機率');
  probe.climate.kind = 'drought';
  const northBase = { x: 48, y: 2, pop: 10000, capacity: 100000, granary: 50, unrest: 0 };
  assert(probe.climateDisasterProb({ ...northBase, infra: { water: 5 } }, 'drought')
    < probe.climateDisasterProb(northBase, 'drought') * 0.9, '水利降低旱災機率');
  // 興建：目標高、等級低、過冷卻 → 數年內升級且每城冷卻 10 年
  const build = new World('infra-build');
  const bv = build.villages[0];
  Object.assign(bv, { tier: 4, welfare: 85, unrest: 0, granary: 60 });
  bv.infra = { water: 0, reserve: 0, clinic: 0, road: 0 };
  bv.infraCooldownUntil = 0;
  for (const v of build.villages.slice(1)) v.infraCooldownUntil = 99999;
  build.dynasty.prosperity = 1.2; build.market.prosperity = 140;
  let builtYear = null;
  for (let y = 0; y < 60 && builtYear === null; y++) {
    build.year++; build.infraYear();
    if (build.stats.infraBuilt > 0) builtYear = build.year;
  }
  assert(builtYear !== null, '高目標城鎮設施確有興建');
  assert(bv.infraCooldownUntil === builtYear + 10, '興建後工程冷卻 10 年');
  assert(Object.values(bv.infra).reduce((a, b) => a + b, 0) === 1,
    '每城同年至多一項工程');
  // 衰敗：目標低、等級高 → 數十年內荒廢
  const decay = new World('infra-decay');
  const dv = decay.villages[0];
  Object.assign(dv, { tier: 0, welfare: 25, unrest: 80, granary: 20 });
  dv.infra = { water: 5, reserve: 5, clinic: 5, road: 5 };
  for (const v of decay.villages.slice(1)) {
    v.infra = { water: 0, reserve: 0, clinic: 0, road: 0 };
  }
  decay.dynasty.prosperity = 0.8; decay.market.prosperity = 70;
  for (let y = 0; y < 200; y++) { decay.year++; decay.infraYear(); }
  assert(decay.stats.infraDecayed > 0
    && Object.values(dv.infra).reduce((a, b) => a + b, 0) < 20,
    '低目標城鎮設施荒廢（衰敗 ' + decay.stats.infraDecayed + '）');
  // 義倉解饑：糧倉見底 + 義倉 Lv.2+ → 開倉消耗 1 級、不餓死人
  const famine = new World('infra-famine');
  const fv = famine.villages[0];
  famine.tile(fv.x, fv.y).sectId = null;
  famine.dynasty.prosperity = 0.8; famine.market.prosperity = 80;
  let reserveUsed = false;
  for (let y = 0; y < 80 && !reserveUsed; y++) {
    Object.assign(fv, { pop: 50000, capacity: 150000, tier: 3,
      welfare: 55, unrest: 20, granary: 3, townCooldownUntil: 0 });
    fv.infra = { water: 0, reserve: 3, clinic: 0, road: 0 };
    fv.infraCooldownUntil = 99999; // 隔離興建，專測開倉
    const reliefsBefore = famine.stats.infraReliefs || 0;
    famine.townYear();
    reserveUsed = (famine.stats.infraReliefs || 0) > reliefsBefore;
    if (reserveUsed)
      assert(fv.infra.reserve === 2 && fv.granary >= 50,
        '義倉開倉消耗 1 級並補糧倉');
  }
  assert(reserveUsed, '義倉 Lv.2+ 確能開倉解饑');
  // 重災損毀設施
  const dmg = new World('infra-damage');
  const gv = dmg.villages[0];
  dmg.tile(gv.x, gv.y).sectId = null;
  let damaged = false;
  for (let y = 0; y < 40 && !damaged; y++) {
    dmg.year++;
    Object.assign(gv, { pop: 80000, capacity: 240000, granary: 80,
      welfare: 70, unrest: 10 });
    gv.infra = { water: 4, reserve: 4, clinic: 4, road: 4 };
    const rec = dmg.applyClimateDisaster(gv, 'flood', 1, {});
    damaged = !!rec.infraDamaged;
    if (damaged)
      assert(gv.infra[rec.infraDamaged] === 3
        && dmg.stats.infraDamaged >= 1, '重災損毀設施 1 級');
  }
  assert(damaged, '重災確能損毀設施');
  // 舊存檔：刪 infra 與設施統計，載入推導不刷事件/不給功德/不選主角
  const legacy = JSON.parse(world.toSaveString());
  for (const v of legacy.villages) { delete v.infra; delete v.infraCooldownUntil; }
  for (const k of Object.keys(legacy.stats))
    if (k.startsWith('infra')) delete legacy.stats[k];
  legacy.merit = 37;
  const basinIdBefore = legacy.basin ? legacy.basin.id : null;
  const infraLogsBefore = legacy.events
    .filter(e => /郡縣興建|設施荒廢/.test(e.text)).length;
  const loaded = World.deserialize(JSON.stringify(legacy));
  assert(loaded && loaded.villages.every(v => v.infra
    && Object.keys(INFRA_KINDS).every(k => Number.isInteger(v.infra[k])
      && v.infra[k] >= 0 && v.infra[k] <= INFRA_MAX)),
    '舊存檔設施可依階級/民生推導');
  assert(loaded.merit === 37, '舊存檔載入不給功德');
  assert((loaded.basin ? loaded.basin.id : null) === basinIdBefore,
    '舊存檔載入不選/不換主角');
  assert(loaded.events.filter(e => /郡縣興建|設施荒廢/.test(e.text)).length
    === infraLogsBefore, '舊存檔載入不刷設施大事記');
  for (let y = 0; y < 30; y++) loaded.tick();
  assert(loaded.townPanelData().counts[4] <= 1
    && loaded.villages.every(v => v.welfare >= TOWN_WELFARE_MIN
      && v.welfare <= TOWN_WELFARE_MAX && v.granary >= 0 && v.granary <= 100),
    '舊存檔續演設施/民生不變量成立');
  const reloaded = World.deserialize(loaded.toSaveString());
  assert(reloaded && reloaded.villages.every((v, i) =>
    Object.keys(INFRA_KINDS).every(k => v.infra[k] === loaded.villages[i].infra[k])),
    '設施 round-trip 一致');
  console.log('郡縣設施通過（平均 💧' + tp.infraAvg.water.toFixed(2)
    + ' 🍚' + tp.infraAvg.reserve.toFixed(2)
    + ' 🌿' + tp.infraAvg.clinic.toFixed(2)
    + ' 🛤' + tp.infraAvg.road.toFixed(2)
    + ' 興建' + tp.infraBuilt + ' 災損' + tp.infraDamaged
    + ' 荒廢' + tp.infraDecayed + ' 義倉開倉' + tp.infraReliefs + '）');
}



/* 書院科舉・人才流動：書院/官員/貪腐有界、科舉週期、貪腐案、舊存檔推導 */
{
  const tp = world.townPanelData();
  for (const v of world.villages) {
    assert(Number.isInteger(v.academy) && v.academy >= 0
      && v.academy <= ACADEMY_MAX, '書院等級有界 ' + v.name);
    assert(v.officials >= 0 && v.officials <= 100
      && v.corruption >= 0 && v.corruption <= 100,
      '官員質素/貪腐有界 ' + v.name);
  }
  assert(tp.academyAvg >= 0 && tp.academyAvg <= ACADEMY_MAX
    && tp.officialsAvg >= 0 && tp.officialsAvg <= 100
    && tp.corruptionAvg >= 0 && tp.corruptionAvg <= 100, '書院面板平均有界');
  assert(tp.examFactor >= EXAM_AWAKEN_MIN && tp.examFactor <= EXAM_AWAKEN_MAX,
    '書院弟子流入倍率封頂（' + tp.examFactor.toFixed(4) + '）');
  assert(tp.top.every(t => t.academy >= 0 && t.academy <= ACADEMY_MAX
    && t.officials >= 0 && t.officials <= 100), '面板城鎮列含書院/官員');
  if (world.year >= 1000) {
    assert(tp.examsHeld >= Math.floor(world.year / EXAM_PERIOD) - 1
      && tp.examsHeld <= Math.floor(world.year / EXAM_PERIOD) + 1,
      '科舉約每 ' + EXAM_PERIOD + ' 年一屆（歷代 ' + tp.examsHeld + '）');
    assert(tp.topScholars === tp.examsHeld && tp.examCandidates > 0,
      '每屆有狀元且應試人數累計');
    assert(tp.exam.lastYear % EXAM_PERIOD === 0
      && tp.exam.nextYear > world.year
      && tp.exam.nextYear - world.year <= EXAM_PERIOD, '科舉年份/下屆正確');
    assert(tp.academyBuilt > 0, '書院確有興建（歷代 ' + tp.academyBuilt + '）');
  }
  assert(cur[1] > cur[2] && cur[2] > cur[3] && cur[3] > cur[4],
    '書院科舉下金字塔分布不變');
  // ensure/panel/target 不耗 RNG
  const rngState = world.rng.state;
  world.ensureTownState(); world.townPanelData();
  world.academyTarget(world.villages[0]);
  assert(world.rng.state === rngState, 'ensureAcademy/panel/target 不耗 RNG');
  // 官員/貪腐對民生目標效應封頂
  const wv = { ...world.villages[0], tier: 2, pop: 20000, capacity: 60000,
    granary: 50, welfare: 60, unrest: 10, academy: 3 };
  const baseT = world.townWelfareTarget({ ...wv, officials: 60, corruption: 45 });
  const goodT = world.townWelfareTarget({ ...wv, officials: 100, corruption: 0 });
  const badT = world.townWelfareTarget({ ...wv, officials: 60, corruption: 100 });
  assert(goodT > baseT && goodT - baseT <= EXAM_WELFARE_CAP + 1e-9,
    '清廉官員民生加成封頂 +' + EXAM_WELFARE_CAP);
  assert(badT < baseT && baseT - badT <= 0.7 + 1e-9, '貪腐民生扣減封頂 -0.7');
  // 科舉週期與同年不重考、官員提升封頂
  const exam = new World('exam-probe');
  for (const v of exam.villages)
    Object.assign(v, { pop: 30000, capacity: 90000, academy: 3,
      officials: 50, corruption: 0 });
  exam.year = 100;
  assert(exam.examYear() === null && (exam.stats.examsHeld || 0) === 0,
    '非科舉年不開考');
  exam.year = 102;
  const rec = exam.examYear();
  assert(rec && rec.lastYear === 102 && rec.lastCandidates > 0
    && typeof rec.lastTopName === 'string' && rec.lastTopName.length >= 2,
    '科舉年放榜（狀元 ' + (rec && rec.lastTopName) + '）');
  assert(exam.villages.every(v => v.officials > 50 && v.officials <= 51.6 + 1e-9),
    '科舉官員質素提升封頂 +1.6/屆');
  assert(exam.examYear() === null && exam.stats.examsHeld === 1, '同年不重考');
  exam.year = 105; exam.examYear();
  assert(exam.stats.examsHeld === 2 && exam.stats.examTopScholars === 2,
    '三年後再開科舉');
  // 書院興建與荒廢
  const build = new World('academy-build');
  const bv = build.villages[0];
  Object.assign(bv, { tier: 4, welfare: 85, unrest: 0, academy: 0,
    academyCooldownUntil: 0 });
  bv.infra = { water: 3, reserve: 3, clinic: 3, road: 5 };
  for (const v of build.villages.slice(1)) v.academyCooldownUntil = 99999;
  build.dynasty.prosperity = 1.2; build.market.prosperity = 140;
  let builtYear = null;
  for (let y = 0; y < 80 && builtYear === null; y++) {
    build.year++; build.academyYear();
    if (build.stats.academyBuilt > 0) builtYear = build.year;
  }
  assert(builtYear !== null && bv.academy === 1, '高目標城鎮書院確有興建');
  assert(bv.academyCooldownUntil === builtYear + 12, '書院興建後冷卻 12 年');
  const decay = new World('academy-decay');
  const dv = decay.villages[0];
  Object.assign(dv, { tier: 0, welfare: 25, unrest: 80, academy: 5 });
  for (const v of decay.villages.slice(1)) v.academy = 0;
  decay.dynasty.prosperity = 0.8; decay.market.prosperity = 70;
  for (let y = 0; y < 200; y++) { decay.year++; decay.academyYear(); }
  assert(decay.stats.academyDecayed > 0 && dv.academy < 5,
    '低目標城鎮書院荒廢（衰敗 ' + decay.stats.academyDecayed + '）');
  // 貪腐案：貪腐過高爆發查辦（冷卻、回落、有界）
  const graft = new World('corruption-probe');
  const gv = graft.villages[0];
  for (const v of graft.villages)
    Object.assign(v, { corruption: 0, corruptionCooldownUntil: 99999 });
  Object.assign(gv, { corruption: 95, corruptionCooldownUntil: 0,
    officials: 40, unrest: 30, granary: 60, academy: 0 });
  graft.dynasty.prosperity = 0.82;
  let caseYear = null;
  for (let y = 0; y < 120 && caseYear === null; y++) {
    graft.year++;
    Object.assign(gv, { corruption: Math.max(gv.corruption, 80) });
    graft.academyYear();
    if (graft.stats.corruptionCases > 0) caseYear = graft.year;
  }
  assert(caseYear !== null, '貪腐過高確爆發貪腐案');
  assert(gv.corruptionCooldownUntil === caseYear + 18, '貪腐案後冷卻 18 年');
  assert(graft.villages.every(v => v.corruption >= 0 && v.corruption <= 100
    && v.officials >= 0 && v.officials <= 100), '貪腐案後欄位仍有界');
  // 士子遊學：書院盛/驛路通之城吸引人才，人口守恆、封頂
  const flow = new World('scholar-flow');
  for (const v of flow.villages)
    Object.assign(v, { pop: 1000, capacity: 200000, academy: 0 });
  const dest = flow.villages[0], source = flow.villages[1];
  Object.assign(dest, { pop: 50000, academy: 4 });
  dest.infra = { water: 0, reserve: 0, clinic: 0, road: 3 };
  Object.assign(source, { pop: 50000, academy: 0 });
  const popSumBefore = flow.villages.reduce((a, v) => a + v.pop, 0);
  flow.academyYear();
  assert(flow.stats.scholarMigrations >= 1 && dest.pop > 50000
    && source.pop < 50000 && dest.pop - 50000 <= 120,
    '士子遊學遷往書院之城（+' + (dest.pop - 50000) + ' 人，封頂 120）');
  assert(flow.villages.reduce((a, v) => a + v.pop, 0) === popSumBefore,
    '士子遊學人口守恆');
  // 舊存檔：刪書院/官員/貪腐/科舉欄位，載入推導不刷事件/不給功德/不選主角
  const legacy = JSON.parse(world.toSaveString());
  for (const v of legacy.villages) {
    delete v.academy; delete v.officials; delete v.corruption;
    delete v.academyCooldownUntil; delete v.corruptionCooldownUntil;
    delete v.talentCooldownUntil;
  }
  if (legacy.towns) {
    delete legacy.towns.exam; delete legacy.towns.avgAcademy;
    delete legacy.towns.avgOfficials; delete legacy.towns.avgCorruption;
    delete legacy.towns.examFactor; delete legacy.towns.lastScholarMigrationYear;
  }
  for (const k of Object.keys(legacy.stats))
    if (/^(academy|exam|corruption|scholar)/.test(k)) delete legacy.stats[k];
  legacy.merit = 37;
  const basinIdBefore = legacy.basin ? legacy.basin.id : null;
  const examLogsBefore = legacy.events
    .filter(e => /科舉放榜|書院興學|書院荒廢|貪腐案|士子遊學|書院薦才/.test(e.text)).length;
  const loaded = World.deserialize(JSON.stringify(legacy));
  assert(loaded && loaded.villages.every(v => Number.isInteger(v.academy)
    && v.academy >= 0 && v.academy <= ACADEMY_MAX
    && v.officials >= 0 && v.officials <= 100
    && v.corruption >= 0 && v.corruption <= 100),
    '舊存檔書院/官員/貪腐可依階級/民生/國力推導');
  assert(loaded.towns.exam && loaded.towns.exam.lastYear === null,
    '舊存檔科舉紀錄默默補空');
  assert(loaded.merit === 37, '舊存檔載入不給功德');
  assert((loaded.basin ? loaded.basin.id : null) === basinIdBefore,
    '舊存檔載入不選/不換主角');
  assert(loaded.events
    .filter(e => /科舉放榜|書院興學|書院荒廢|貪腐案|士子遊學|書院薦才/.test(e.text)).length
    === examLogsBefore, '舊存檔載入不刷書院科舉大事記');
  for (let y = 0; y < 30; y++) loaded.tick();
  const lp = loaded.townPanelData();
  assert(lp.counts[4] <= 1 && lp.examsHeld >= 9
    && loaded.villages.every(v => v.academy >= 0 && v.academy <= ACADEMY_MAX
      && v.officials >= 0 && v.officials <= 100
      && v.corruption >= 0 && v.corruption <= 100
      && v.welfare >= TOWN_WELFARE_MIN && v.welfare <= TOWN_WELFARE_MAX),
    '舊存檔續演書院科舉不變量成立（科舉 ' + lp.examsHeld + ' 次）');
  const reloaded = World.deserialize(loaded.toSaveString());
  assert(reloaded && reloaded.villages.every((v, i) =>
    v.academy === loaded.villages[i].academy
    && Math.abs(v.officials - loaded.villages[i].officials) < 0.01
    && Math.abs(v.corruption - loaded.villages[i].corruption) < 0.01)
    && reloaded.towns.exam.lastYear === loaded.towns.exam.lastYear
    && reloaded.towns.exam.lastTopName === loaded.towns.exam.lastTopName,
    '書院科舉 round-trip 一致');
  console.log('書院科舉通過（書院平均 ' + tp.academyAvg.toFixed(2)
    + ' 官員質素 ' + tp.officialsAvg + ' 貪腐 ' + tp.corruptionAvg
    + ' 流入×' + tp.examFactor.toFixed(4)
    + ' 科舉 ' + tp.examsHeld + ' 次 狀元 ' + tp.topScholars
    + ' 應試累計 ' + tp.examCandidates
    + ' 貪腐案 ' + tp.corruptionCases
    + ' 士子遊學 ' + tp.scholarMigrations
    + ' 書院薦才 ' + tp.academyDisciples
    + ' 興建 ' + tp.academyBuilt + ' 荒廢 ' + tp.academyDecayed + '）');
}


/* 香火信仰・願力神祇：廟宇/香火/願力有界、顯靈/淫祠、舊存檔推導 */
{
  const tp = world.townPanelData();
  for (const v of world.villages) {
    assert(Number.isInteger(v.temple) && v.temple >= 0
      && v.temple <= TEMPLE_MAX, '廟宇等級有界 ' + v.name);
    assert(v.incense >= 0 && v.incense <= 100, '香火有界 ' + v.name);
  }
  for (const s of world.sects)
    assert((s.wishPower || 0) >= 0 && (s.wishPower || 0) <= FAITH_WISH_CAP,
      '宗門願力池有界 ' + s.name);
  assert(tp.templeAvg >= 0 && tp.templeAvg <= TEMPLE_MAX
    && tp.incenseAvg >= 0 && tp.incenseAvg <= 100, '香火面板平均有界');
  assert(tp.faithFactor >= FAITH_AWAKEN_MIN && tp.faithFactor <= FAITH_AWAKEN_MAX,
    '香火弟子流入倍率封頂（' + tp.faithFactor.toFixed(4) + '）');
  assert(tp.top.every(x => x.temple >= 0 && x.temple <= TEMPLE_MAX
    && x.incense >= 0 && x.incense <= 100), '面板城鎮列含廟宇/香火');
  if (world.year >= 1000) {
    assert(tp.templeBuilt > 0, '廟宇確有興建（歷代 ' + tp.templeBuilt + '）');
    assert(tp.miracles > 0, '顯靈確有發生（歷代 ' + tp.miracles + '）');
    assert(tp.templeAvg > 0.8 && tp.templeAvg < 4.2
      && tp.incenseAvg > 25 && tp.incenseAvg < 85,
      '廟宇/香火平均合理（廟 ' + tp.templeAvg.toFixed(2)
      + ' 香 ' + tp.incenseAvg + '）');
  }
  assert(cur[1] > cur[2] && cur[2] > cur[3] && cur[3] > cur[4],
    '香火信仰下金字塔分布不變');
  // ensure/panel/target 不耗 RNG
  const rngState = world.rng.state;
  world.ensureTownState(); world.townPanelData();
  world.templeTarget(world.villages[0]);
  world.incenseTarget(world.villages[0]);
  assert(world.rng.state === rngState, '香火推導/面板不耗 RNG');
  // 減災：廟宇護城貢獻封頂、合計仍夾 55%；淫祠不護民
  const mit = new World('faith-mitigation');
  const mv = mit.villages[0];
  Object.assign(mv, { temple: 5, incense: 100 });
  mv.infra = { water: 5, reserve: 5, clinic: 5, road: 5 };
  const mitNoOwner = mit.climateMitigation(mv, 'drought', null, {});
  assert(mitNoOwner <= CLIMATE_MITIGATION_CAP
    && mitNoOwner >= Math.min(INFRA_MITIGATION_CAP, 5 * 0.025 + 5 * 0.007),
    '廟宇護城減災有貢獻且合計封頂（' + mitNoOwner.toFixed(3) + '）');
  const evilFake = { id: 99001, name: '試魔宗', evil: true, arrayLevel: 0,
    buildings: {}, wishPower: 0, karmaGood: 0, karmaBad: 0 };
  const mitEvil = mit.climateMitigation(mv, 'drought', evilFake, {});
  assert(mitEvil < mitNoOwner, '淫祠不護民（減災低於正祠）');
  // 災後祈福：近災城鎮香火目標高於無災
  const pray = new World('faith-prayer');
  const pv = pray.villages[0];
  pray.ensureClimateState();
  const before = pray.incenseTarget(pv);
  pray.climate.recent.push({ year: pray.year, kind: 'drought',
    name: pv.name, region: 'central', loss: 100, lossFrac: 0.005,
    relieved: false, looted: false, mitigation: 0, infraDamaged: null });
  assert(pray.incenseTarget(pv) > before + 10, '災後祈福香火目標上升');
  // 靈雨干預成本：香火鼎盛至多 -20%、下限 18
  const costW = new World('faith-cost');
  costW.ensureTownState();
  costW.towns.avgIncense = 40;
  assert(costW.interveneCost('rain') === 30, '香火平平靈雨成本不變');
  costW.towns.avgIncense = 100;
  const discounted = costW.interveneCost('rain');
  assert(discounted < 30 && discounted >= 24,
    '香火鼎盛靈雨成本折扣封頂（' + discounted + '）');
  // 廟宇興建與荒廢
  const build = new World('temple-build');
  const bv = build.villages[0];
  Object.assign(bv, { tier: 4, welfare: 85, unrest: 0, temple: 0,
    templeCooldownUntil: 0, academy: 5 });
  for (const v of build.villages.slice(1)) v.templeCooldownUntil = 99999;
  build.dynasty.prosperity = 1.2; build.market.prosperity = 140;
  let builtYear = null;
  for (let y = 0; y < 80 && builtYear === null; y++) {
    build.year++; build.faithYear();
    if (build.stats.templeBuilt > 0) builtYear = build.year;
  }
  assert(builtYear !== null && bv.temple === 1, '高目標城鎮廟宇確有興建');
  assert(bv.templeCooldownUntil === builtYear + 12, '廟宇興建後冷卻 12 年');
  const decay = new World('temple-decay');
  const dv = decay.villages[0];
  Object.assign(dv, { tier: 0, welfare: 25, unrest: 80, temple: 5, academy: 0 });
  for (const v of decay.villages.slice(1)) v.temple = 0;
  decay.dynasty.prosperity = 0.8; decay.market.prosperity = 70;
  for (let y = 0; y < 200; y++) { decay.year++; decay.faithYear(); }
  assert(decay.stats.templeDecayed > 0 && dv.temple < 5,
    '低目標城鎮廟宇荒廢（衰敗 ' + decay.stats.templeDecayed + '）');
  // 顯靈：正祠香火鼎盛終有神蹟、冷卻 45 年
  const mir = new World('faith-miracle');
  for (const v of mir.villages)
    Object.assign(v, { temple: 5, incense: 95, miracleCooldownUntil: 0,
      cultCooldownUntil: 99999 });
  let mirYear = null;
  for (let y = 0; y < 300 && mirYear === null; y++) {
    mir.year++;
    for (const v of mir.villages) v.incense = Math.max(v.incense, 90);
    mir.faithYear();
    if (mir.stats.miracles > 0) mirYear = mir.year;
  }
  assert(mirYear !== null, '香火鼎盛確有顯靈');
  assert(mir.villages.some(v => v.miracleCooldownUntil === mirYear + 45),
    '顯靈後冷卻 45 年');
  // 淫祠禍亂與討伐：魔道轄地香火盛終生禍亂，願力/惡業有界
  const cult = new World('faith-cult');
  const evilSect = { id: 99002, name: '試淫祠魔宗', evil: true,
    prestige: 10, wishPower: 0, karmaGood: 0, karmaBad: 0, fame: 0,
    wealth: 0, disciples: 100, territory: new Set(), arrayLevel: 0 };
  const goodSect = { id: 99003, name: '試討伐正宗', evil: false,
    prestige: 999, wishPower: 0, karmaGood: 0, karmaBad: 0, fame: 0,
    wealth: 0, disciples: 100, territory: new Set(), arrayLevel: 0 };
  cult.sects.push(evilSect, goodSect);
  cult._sectMap = new Map(cult.sects.map(s => [s.id, s]));
  const cv = cult.villages[0];
  cult.tile(cv.x, cv.y).sectId = evilSect.id;
  Object.assign(cv, { temple: 4, incense: 90, cultCooldownUntil: 0,
    miracleCooldownUntil: 99999 });
  for (const v of cult.villages.slice(1))
    Object.assign(v, { temple: 0, cultCooldownUntil: 99999,
      miracleCooldownUntil: 99999 });
  let cultYear = null;
  for (let y = 0; y < 400 && cultYear === null; y++) {
    cult.year++;
    Object.assign(cv, { temple: Math.max(cv.temple, 3),
      incense: Math.max(cv.incense, 85) });
    cult.faithYear();
    if (cult.stats.cultTroubles > 0) cultYear = cult.year;
  }
  assert(cultYear !== null, '淫祠香火盛確生禍亂');
  assert(cv.cultCooldownUntil === cultYear + 30, '淫祠禍亂後冷卻 30 年');
  assert(evilSect.wishPower > 0 && evilSect.wishPower <= FAITH_WISH_CAP
    && evilSect.karmaBad > 0, '淫祠聚願力並結惡業（有界）');
  assert(cv.temple >= 0 && cv.incense >= 0 && cv.incense <= 100,
    '討伐/禍亂後廟宇香火仍有界');
  // 舊存檔：刪廟宇/香火/願力欄位，載入推導不刷事件/不給功德/不選主角
  const legacy = JSON.parse(world.toSaveString());
  for (const v of legacy.villages) {
    delete v.temple; delete v.incense;
    delete v.templeCooldownUntil; delete v.miracleCooldownUntil;
    delete v.cultCooldownUntil;
  }
  for (const s of legacy.sects) delete s.wishPower;
  if (legacy.towns) {
    delete legacy.towns.avgTemple; delete legacy.towns.avgIncense;
    delete legacy.towns.faithFactor;
  }
  for (const k of Object.keys(legacy.stats))
    if (/^(temple|miracles|cult)/.test(k)) delete legacy.stats[k];
  legacy.merit = 37;
  const basinIdBefore = legacy.basin ? legacy.basin.id : null;
  const faithLogsBefore = legacy.events
    .filter(e => /顯靈|神蹟賜福|淫祠|廟宇興建|廟宇荒廢/.test(e.text)).length;
  const loaded = World.deserialize(JSON.stringify(legacy));
  assert(loaded && loaded.villages.every(v => Number.isInteger(v.temple)
    && v.temple >= 0 && v.temple <= TEMPLE_MAX
    && v.incense >= 0 && v.incense <= 100),
    '舊存檔廟宇/香火可依階級/民生/書院/國力推導');
  const lp0 = loaded.townPanelData();
  assert(lp0.templeAvg > 0.5 && lp0.templeAvg < 4.2
    && lp0.incenseAvg > 20 && lp0.incenseAvg < 90,
    '舊存檔推導廟宇/香火不薄於新世界量級（廟 ' + lp0.templeAvg.toFixed(2)
    + ' 香 ' + lp0.incenseAvg + '）');
  assert(loaded.sects.every(s => (s.wishPower || 0) === 0),
    '舊存檔願力池默默補 0');
  assert(loaded.merit === 37, '舊存檔載入不給功德（香火）');
  assert((loaded.basin ? loaded.basin.id : null) === basinIdBefore,
    '舊存檔載入不選/不換主角（香火）');
  assert(loaded.events
    .filter(e => /顯靈|神蹟賜福|淫祠|廟宇興建|廟宇荒廢/.test(e.text)).length
    === faithLogsBefore, '舊存檔載入不刷香火大事記');
  for (let y = 0; y < 30; y++) loaded.tick();
  const lp = loaded.townPanelData();
  assert(loaded.villages.every(v => v.temple >= 0 && v.temple <= TEMPLE_MAX
    && v.incense >= 0 && v.incense <= 100
    && v.welfare >= TOWN_WELFARE_MIN && v.welfare <= TOWN_WELFARE_MAX)
    && loaded.sects.every(s => (s.wishPower || 0) <= FAITH_WISH_CAP),
    '舊存檔續演香火不變量成立（顯靈 ' + lp.miracles + '）');
  const reloaded = World.deserialize(loaded.toSaveString());
  assert(reloaded && reloaded.villages.every((v, i) =>
    v.temple === loaded.villages[i].temple
    && Math.abs(v.incense - loaded.villages[i].incense) < 0.01)
    && reloaded.sects.every((s, i) =>
      Math.abs((s.wishPower || 0) - (loaded.sects[i].wishPower || 0)) < 0.01),
    '香火信仰 round-trip 一致');
  console.log('香火信仰通過（廟宇平均 ' + tp.templeAvg.toFixed(2)
    + ' 香火 ' + tp.incenseAvg + ' 流入×' + tp.faithFactor.toFixed(4)
    + ' 興建 ' + tp.templeBuilt + ' 荒廢 ' + tp.templeDecayed
    + ' 顯靈 ' + tp.miracles + ' 淫祠禍亂 ' + tp.cultTroubles
    + ' 討伐 ' + tp.cultRaids
    + (tp.wishTop ? ' 願力最盛 ' + tp.wishTop.name + tp.wishTop.wishPower : '')
    + '）');
}

/* 商隊鏢局・天下商路：鏢局/商路有界、往來被劫剿匪、舊存檔推導 */
{
  const tp = world.townPanelData();
  for (const v of world.villages)
    assert(Number.isInteger(v.escort) && v.escort >= 0
      && v.escort <= ESCORT_MAX, '鏢局等級有界 ' + v.name);
  assert(tp.routeCount >= 6 && tp.routeCount <= TRADE_ROUTE_CAP,
    '商路條數有界（' + tp.routeCount + '）');
  assert(tp.escortAvg >= 0 && tp.escortAvg <= ESCORT_MAX
    && tp.routeProsperityAvg >= 0 && tp.routeProsperityAvg <= 100
    && tp.routeSafetyAvg >= 5 && tp.routeSafetyAvg <= 97,
    '商路面版平均有界');
  assert(tp.tradeFactor >= TRADE_AWAKEN_MIN
    && tp.tradeFactor <= TRADE_AWAKEN_MAX,
    '商路弟子流入倍率封頂（' + tp.tradeFactor.toFixed(4) + '）');
  assert(tp.top.every(x => x.escort >= 0 && x.escort <= ESCORT_MAX),
    '面板城鎮列含鏢局');
  assert(tp.topRoutes.length > 0 && tp.topRoutes.every(r =>
    r.prosperity >= 0 && r.prosperity <= 100
    && r.safety >= 5 && r.safety <= 97
    && r.success + r.robbed === r.trips), '繁盛商路列有界且往來結算一致');
  assert(tp.caravanSuccess + tp.caravanRobbed === tp.caravans,
    '商隊成功+被劫=往來總數');
  assert(tp.caravanLoss >= 0 && tp.caravanRepels <= tp.caravanSuccess,
    '被劫損失/剿匪統計有界');
  if (world.year >= 1000) {
    assert(tp.caravans > 0 && tp.caravanSuccess > tp.caravanRobbed
      && tp.caravanRobbed > 0,
      '商隊確有往來且成功多於被劫（往來 ' + tp.caravans
      + ' 成功 ' + tp.caravanSuccess + ' 被劫 ' + tp.caravanRobbed + '）');
    assert(tp.escortAvg > 0.8 && tp.escortAvg < 4.4
      && tp.routeProsperityAvg > 25 && tp.routeProsperityAvg < 96,
      '鏢局/商路繁榮平均合理（鏢 ' + tp.escortAvg.toFixed(2)
      + ' 繁 ' + tp.routeProsperityAvg + ' 安 ' + tp.routeSafetyAvg + '）');
  }
  assert(cur[1] > cur[2] && cur[2] > cur[3] && cur[3] > cur[4],
    '商隊鏢局下金字塔分布不變');
  // ensure/panel/派生不耗 RNG；routeRoll 分佈均勻
  const rngState = world.rng.state;
  world.ensureTownState(); world.townPanelData();
  world.escortTarget(world.villages[0]);
  world.routeSafety(world.towns.tradeRoutes[0]);
  world.routeProsperityTarget(world.towns.tradeRoutes[0]);
  world.deriveTradeRoutes();
  assert(world.rng.state === rngState, '商路推導/面板不耗 RNG');
  {
    const probe = new World('trade-roll');
    let sum = 0, n = 0;
    for (let y = 0; y < 500; y++) {
      probe.year = y;
      for (const r of probe.towns.tradeRoutes) {
        sum += probe.routeRoll(r, 281); n++;
      }
    }
    assert(sum / n > 0.42 && sum / n < 0.58,
      '商路雜湊分佈均勻（均值 ' + (sum / n).toFixed(3) + '）');
  }
  // 安全派生：鏢局/驛路助之，魔道轄地/災年天時傷之，人妖關係佳助之
  const safe = new World('trade-safety');
  safe.ensureClimateState(); safe.climate.kind = 'normal';
  const sr = safe.towns.tradeRoutes[0];
  const [sa, sb] = safe.routeEnds(sr);
  for (const v of [sa, sb]) {
    Object.assign(v, { welfare: 60, unrest: 10, escort: 0 });
    v.infra = { water: 0, reserve: 0, clinic: 0, road: 0 };
    safe.tile(v.x, v.y).sectId = null;
  }
  safe.market.shock = 0; safe.demonCourt = null;
  const baseSafety = safe.routeSafety(sr);
  for (const v of [sa, sb]) { v.escort = 5; v.infra.road = 5; }
  assert(safe.routeSafety(sr) > baseSafety + 25,
    '鏢局/驛路提升商路安全（' + baseSafety.toFixed(0)
    + '→' + safe.routeSafety(sr).toFixed(0) + '）');
  const evilFake = { id: 99011, name: '試劫鏢魔宗', evil: true,
    prestige: 10, fame: 0, wealth: 0, karmaGood: 0, karmaBad: 0,
    disciples: 100, territory: new Set(), arrayLevel: 0, wishPower: 0 };
  safe.sects.push(evilFake);
  safe._sectMap = new Map(safe.sects.map(x => [x.id, x]));
  const guardedSafety = safe.routeSafety(sr);
  for (const v of [sa, sb]) safe.tile(v.x, v.y).sectId = evilFake.id;
  assert(safe.routeSafety(sr) < guardedSafety - 8, '魔道轄地商路較危');
  for (const v of [sa, sb]) safe.tile(v.x, v.y).sectId = null;
  safe.climate.kind = 'rain';
  assert(safe.routeSafety(sr) < guardedSafety - 8, '災年天時商路較危');
  safe.climate.kind = 'normal';
  safe.demonCourt = { relation: 80 };
  const friendlySafety = safe.routeSafety(sr);
  safe.demonCourt = { relation: -80 };
  assert(friendlySafety > safe.routeSafety(sr) + 8,
    '人妖關係佳商路較安、交惡較危');
  // 鏢局興建與荒廢
  const build = new World('escort-build');
  const bv = build.villages[0];
  Object.assign(bv, { tier: 4, welfare: 85, unrest: 0, escort: 0,
    escortCooldownUntil: 0, corruption: 5 });
  bv.infra = { water: 5, reserve: 5, clinic: 5, road: 5 };
  for (const v of build.villages.slice(1)) v.escortCooldownUntil = 99999;
  build.dynasty.prosperity = 1.2; build.market.prosperity = 140;
  let builtYear = null;
  for (let y = 0; y < 80 && builtYear === null; y++) {
    build.year++; build.tradeYear();
    if (build.stats.escortBuilt > 0) builtYear = build.year;
  }
  assert(builtYear !== null && bv.escort === 1, '高目標城鎮鏢局確有興建');
  assert(bv.escortCooldownUntil === builtYear + 12, '鏢局興建後冷卻 12 年');
  const decay = new World('escort-decay');
  const dv = decay.villages[0];
  Object.assign(dv, { tier: 0, welfare: 25, unrest: 80, escort: 5,
    corruption: 90 });
  dv.infra = { water: 0, reserve: 0, clinic: 0, road: 0 };
  for (const v of decay.villages.slice(1)) v.escort = 0;
  decay.dynasty.prosperity = 0.8; decay.market.prosperity = 70;
  for (let y = 0; y < 200; y++) { decay.year++; decay.tradeYear(); }
  assert(decay.stats.escortDecayed > 0 && dv.escort < 5,
    '低目標城鎮鏢局荒廢（衰敗 ' + decay.stats.escortDecayed + '）');
  // 商隊成功與賑糧：商路安靖、糧倉低，成功往來補糧
  const okW = new World('caravan-success');
  okW.ensureClimateState(); okW.climate.kind = 'fair';
  for (const v of okW.villages) {
    Object.assign(v, { welfare: 80, unrest: 0, escort: 5, granary: 10 });
    v.infra = { water: 5, reserve: 5, clinic: 5, road: 5 };
    okW.tile(v.x, v.y).sectId = null;
  }
  okW.market.shock = 0; okW.demonCourt = null;
  for (let y = 0; y < 60 && okW.stats.caravanReliefs === 0; y++) {
    okW.year++;
    for (const v of okW.villages) v.granary = Math.min(v.granary, 20);
    okW.tradeYear();
  }
  assert(okW.stats.caravans > 0 && okW.stats.caravanSuccess > 0,
    '安靖商路商隊確有成功往來');
  assert(okW.stats.caravanReliefs > 0, '低糧城鎮商隊賑糧');
  assert(okW.villages.every(v => v.welfare <= TOWN_WELFARE_MAX
    && v.granary <= 100), '商隊成功效應有界');
  // 商隊被劫：魔道轄地、災年、無鏢局，只損貨值不傷人口，魔道得贓結惡業
  const robW = new World('caravan-robbed');
  robW.ensureClimateState(); robW.climate.kind = 'rain';
  const robEvil = { id: 99012, name: '試劫鏢魔宗二', evil: true,
    prestige: 10, fame: 0, wealth: 0, karmaGood: 0, karmaBad: 0,
    disciples: 100, territory: new Set(), arrayLevel: 0, wishPower: 0,
    pills: 0, artifacts: 0 };
  robW.sects = [robEvil];
  robW._sectMap = new Map([[robEvil.id, robEvil]]);
  for (const v of robW.villages) {
    Object.assign(v, { welfare: 25, unrest: 90, escort: 0 });
    v.infra = { water: 0, reserve: 0, clinic: 0, road: 0 };
    robW.tile(v.x, v.y).sectId = robEvil.id;
  }
  robW.market.shock = 60; robW.demonCourt = null;
  const popBefore = robW.population();
  for (let y = 0; y < 200 && robW.stats.caravanRobbed === 0; y++) {
    robW.year++; robW.tradeYear();
  }
  assert(robW.stats.caravanRobbed > 0 && robW.stats.caravanLoss > 0,
    '危險商路商隊確有被劫（損失 ' + robW.stats.caravanLoss + '）');
  assert(robW.population() === popBefore, '商隊被劫不傷人口');
  assert(robEvil.wealth > 0 && robEvil.karmaBad > 0,
    '魔道劫鏢得贓並結惡業');
  // 舊存檔：刪鏢局/商路欄位，載入推導不刷事件/不給功德/不選主角
  const legacy = JSON.parse(world.toSaveString());
  for (const v of legacy.villages) {
    delete v.escort; delete v.escortCooldownUntil;
  }
  if (legacy.towns) {
    delete legacy.towns.tradeRoutes; delete legacy.towns.avgEscort;
    delete legacy.towns.avgRouteProsperity;
    delete legacy.towns.avgRouteSafety; delete legacy.towns.tradeFactor;
    delete legacy.towns.lastCaravanLogYear;
    delete legacy.towns.lastRareGoodsYear;
    delete legacy.towns.lastCaravanReliefYear;
  }
  for (const k of Object.keys(legacy.stats))
    if (/^(escort|caravan|rareGoods)/.test(k)) delete legacy.stats[k];
  legacy.merit = 41;
  const basinIdBefore = legacy.basin ? legacy.basin.id : null;
  const tradeLogsBefore = legacy.events
    .filter(e => /商隊|商路開通|鏢局|護鏢剿匪/.test(e.text)).length;
  const loaded = World.deserialize(JSON.stringify(legacy));
  assert(loaded && loaded.villages.every(v => Number.isInteger(v.escort)
    && v.escort >= 0 && v.escort <= ESCORT_MAX),
    '舊存檔鏢局可依階級/驛路/民生/國力推導');
  const lp0 = loaded.townPanelData();
  assert(lp0.routeCount >= 6 && lp0.routeCount <= TRADE_ROUTE_CAP
    && lp0.escortAvg > 0.5 && lp0.escortAvg < 4.4
    && lp0.routeProsperityAvg > 15 && lp0.routeProsperityAvg < 96,
    '舊存檔推導商路/鏢局不薄於新世界量級（路 ' + lp0.routeCount
    + ' 鏢 ' + lp0.escortAvg.toFixed(2)
    + ' 繁 ' + lp0.routeProsperityAvg + '）');
  assert(loaded.merit === 41, '舊存檔載入不給功德（商路）');
  assert((loaded.basin ? loaded.basin.id : null) === basinIdBefore,
    '舊存檔載入不選/不換主角（商路）');
  assert(loaded.events
    .filter(e => /商隊|商路開通|鏢局|護鏢剿匪/.test(e.text)).length
    === tradeLogsBefore, '舊存檔載入不刷商路大事記');
  for (let y = 0; y < 30; y++) loaded.tick();
  const lp = loaded.townPanelData();
  assert(loaded.villages.every(v => v.escort >= 0
    && v.escort <= ESCORT_MAX
    && v.welfare >= TOWN_WELFARE_MIN && v.welfare <= TOWN_WELFARE_MAX)
    && lp.caravanSuccess + lp.caravanRobbed === lp.caravans,
    '舊存檔續演商路不變量成立（商隊 ' + lp.caravans + '）');
  const reloaded = World.deserialize(loaded.toSaveString());
  assert(reloaded && reloaded.villages.every((v, i) =>
    v.escort === loaded.villages[i].escort)
    && reloaded.towns.tradeRoutes.length
      === loaded.towns.tradeRoutes.length
    && reloaded.towns.tradeRoutes.every((r, i) =>
      r.aId === loaded.towns.tradeRoutes[i].aId
      && r.bId === loaded.towns.tradeRoutes[i].bId
      && Math.abs(r.prosperity
        - loaded.towns.tradeRoutes[i].prosperity) < 0.01
      && r.trips === loaded.towns.tradeRoutes[i].trips),
    '商隊鏢局 round-trip 一致');
  console.log('商隊鏢局通過（鏢局平均 ' + tp.escortAvg.toFixed(2)
    + ' 商路 ' + tp.routeCount + ' 條 繁榮 ' + tp.routeProsperityAvg
    + ' 安全 ' + tp.routeSafetyAvg
    + ' 流入×' + tp.tradeFactor.toFixed(4)
    + ' 商隊 ' + tp.caravans + ' 成功 ' + tp.caravanSuccess
    + ' 被劫 ' + tp.caravanRobbed + ' 剿匪 ' + tp.caravanRepels
    + ' 賑糧 ' + tp.caravanReliefs + ' 奇貨 ' + tp.rareGoods
    + ' 損失 ' + tp.caravanLoss + '）');
}


/* 百工工坊・礦冶農桑：工坊/產出有界、農具名匠礦難強徵、舊存檔推導 */
{
  const tp = world.townPanelData();
  for (const v of world.villages)
    assert(Number.isInteger(v.workshop) && v.workshop >= 0
      && v.workshop <= WORKSHOP_MAX, '工坊等級有界 ' + v.name);
  assert(tp.workshopAvg >= 0 && tp.workshopAvg <= WORKSHOP_MAX
    && tp.craftOutputAvg >= 0 && tp.craftOutputAvg <= 100,
    '百工面板平均有界');
  assert(tp.craftFactor >= CRAFT_AWAKEN_MIN
    && tp.craftFactor <= CRAFT_AWAKEN_MAX,
    '百工弟子流入倍率封頂（' + tp.craftFactor.toFixed(4) + '）');
  assert(tp.top.every(x => x.workshop >= 0 && x.workshop <= WORKSHOP_MAX
    && x.craftOutput >= 0 && x.craftOutput <= 100),
    '面板城鎮列含工坊/產出');
  for (const k of ['workshopBuilt', 'workshopDecayed', 'farmTools',
    'masterCraftsmen', 'workshopAccidents', 'weaponLevies'])
    assert(Number.isInteger(tp[k]) && tp[k] >= 0, '百工統計非負 ' + k);
  if (world.year >= 1000) {
    assert(tp.workshopAvg > 0.8 && tp.workshopAvg < 4.4
      && tp.craftOutputAvg > 25 && tp.craftOutputAvg < 96,
      '工坊/產出平均合理（工 ' + tp.workshopAvg.toFixed(2)
      + ' 產 ' + tp.craftOutputAvg + '）');
    assert(tp.workshopBuilt > 0 && tp.farmTools > 0
      && tp.masterCraftsmen > 0 && tp.workshopAccidents > 0,
      '百工事件確有發生（興建 ' + tp.workshopBuilt
      + ' 農具 ' + tp.farmTools + ' 名匠 ' + tp.masterCraftsmen
      + ' 礦難 ' + tp.workshopAccidents
      + ' 強徵 ' + tp.weaponLevies + '）');
  }
  assert(cur[1] > cur[2] && cur[2] > cur[3] && cur[3] > cur[4],
    '百工工坊下金字塔分布不變');
  // ensure/panel/派生不耗 RNG
  const rngState = world.rng.state;
  world.ensureTownState(); world.townPanelData();
  world.workshopTarget(world.villages[0]);
  world.craftOutput(world.villages[0]);
  assert(world.rng.state === rngState, '百工推導/面板不耗 RNG');
  // 產出派生：工坊/驛路/商路繁榮助之，災年天時傷之
  const out = new World('craft-output');
  out.ensureClimateState(); out.climate.kind = 'normal';
  const ov = out.villages[0];
  Object.assign(ov, { tier: 2, welfare: 60, workshop: 0, corruption: 10 });
  ov.infra = { water: 0, reserve: 0, clinic: 0, road: 0 };
  out.towns.avgRouteProsperity = 45;
  const baseOutput = out.craftOutput(ov);
  ov.workshop = 5; ov.infra.road = 5;
  assert(out.craftOutput(ov) > baseOutput + 50,
    '工坊/驛路提升百工產出（' + baseOutput.toFixed(0)
    + '→' + out.craftOutput(ov).toFixed(0) + '）');
  const goodOutput = out.craftOutput(ov);
  out.towns.avgRouteProsperity = 90;
  assert(out.craftOutput(ov) > goodOutput, '商路繁榮助百工產出');
  out.towns.avgRouteProsperity = 45;
  out.climate.kind = 'drought';
  assert(out.craftOutput(ov) < goodOutput - 4, '災年天時傷百工產出');
  out.climate.kind = 'normal'; ov.corruption = 95;
  assert(out.craftOutput(ov) === goodOutput,
    '貪腐不直接扣百工產出（經工坊目標間接傷之）');
  // 目標等級：正道扶持、魔道壓制、貪腐傷之、王都加成
  const tgt = new World('craft-target');
  const tv = tgt.villages[0];
  Object.assign(tv, { tier: 3, welfare: 65, unrest: 10, corruption: 10 });
  tv.infra = { water: 3, reserve: 3, clinic: 3, road: 3 };
  tgt.tile(tv.x, tv.y).sectId = null;
  const noOwnerTarget = tgt.workshopTarget(tv);
  const fakeSect = (id, evil) => ({ id, name: evil ? '試強徵魔宗' : '試護匠正宗',
    evil, prestige: 10, fame: 0, wealth: 0, karmaGood: 0, karmaBad: 0,
    disciples: 100, territory: new Set(), arrayLevel: 0, wishPower: 0,
    pills: 0, artifacts: 0 });
  const rightFake = fakeSect(99021, false), evilFake = fakeSect(99022, true);
  tgt.sects.push(rightFake, evilFake);
  tgt._sectMap = new Map(tgt.sects.map(x => [x.id, x]));
  tgt.tile(tv.x, tv.y).sectId = rightFake.id;
  assert(tgt.workshopTarget(tv) > noOwnerTarget, '正道扶持工坊目標較高');
  tgt.tile(tv.x, tv.y).sectId = evilFake.id;
  assert(tgt.workshopTarget(tv) < noOwnerTarget - 0.5,
    '魔道壓制工坊目標較低');
  tgt.tile(tv.x, tv.y).sectId = null; tv.corruption = 95;
  assert(tgt.workshopTarget(tv) < noOwnerTarget - 0.3, '貪腐傷工坊目標');
  tv.corruption = 10; tv.tier = 4;
  assert(tgt.workshopTarget(tv) > noOwnerTarget + 0.8, '王都工坊目標加成');
  // 工坊興建與荒廢
  const build = new World('workshop-build');
  const bv = build.villages[0];
  Object.assign(bv, { tier: 4, welfare: 85, unrest: 0, workshop: 0,
    workshopCooldownUntil: 0, craftCooldownUntil: 99999,
    levyCooldownUntil: 99999, corruption: 5 });
  bv.infra = { water: 5, reserve: 5, clinic: 5, road: 5 };
  build.tile(bv.x, bv.y).sectId = null;
  for (const v of build.villages.slice(1)) v.workshopCooldownUntil = 99999;
  build.dynasty.prosperity = 1.2; build.market.prosperity = 140;
  let builtYear = null;
  for (let y = 0; y < 80 && builtYear === null; y++) {
    build.year++; build.craftYear();
    if (build.stats.workshopBuilt > 0) builtYear = build.year;
  }
  assert(builtYear !== null && bv.workshop === 1, '高目標城鎮工坊確有興建');
  assert(bv.workshopCooldownUntil === builtYear + 12, '工坊興建後冷卻 12 年');
  const decay = new World('workshop-decay');
  const dv = decay.villages[0];
  Object.assign(dv, { tier: 0, welfare: 25, unrest: 80, workshop: 5,
    craftCooldownUntil: 99999, levyCooldownUntil: 99999, corruption: 90 });
  dv.infra = { water: 0, reserve: 0, clinic: 0, road: 0 };
  decay.tile(dv.x, dv.y).sectId = null;
  for (const v of decay.villages.slice(1)) {
    v.workshop = 0; v.craftCooldownUntil = 99999;
    v.levyCooldownUntil = 99999;
  }
  decay.dynasty.prosperity = 0.8; decay.market.prosperity = 70;
  for (let y = 0; y < 200; y++) { decay.year++; decay.craftYear(); }
  assert(decay.stats.workshopDecayed > 0 && dv.workshop < 5,
    '低目標城鎮工坊荒廢（衰敗 ' + decay.stats.workshopDecayed + '）');
  // 農具推廣與名匠：工坊興盛、正道轄地，助糧倉且名匠益宗門
  const okW = new World('craft-farm-master');
  const okRight = fakeSect(99023, false);
  okW.sects = [okRight];
  okW._sectMap = new Map([[okRight.id, okRight]]);
  for (const v of okW.villages) {
    Object.assign(v, { welfare: 80, unrest: 0, workshop: 5, granary: 30,
      corruption: 5, craftCooldownUntil: 0, levyCooldownUntil: 99999 });
    v.infra = { water: 5, reserve: 5, clinic: 5, road: 5 };
    okW.tile(v.x, v.y).sectId = okRight.id;
  }
  const okPop = okW.population();
  for (let y = 0; y < 400
    && (okW.stats.farmTools === 0 || okW.stats.masterCraftsmen === 0); y++) {
    okW.year++; okW.craftYear();
  }
  assert(okW.stats.farmTools > 0, '工坊興盛之城農具推廣');
  assert(okW.stats.masterCraftsmen > 0
    && (okRight.artifacts > 0 || okRight.wealth > 0) && okRight.fame > 0,
    '名匠誕生益轄地正道宗門');
  assert(okW.population() === okPop, '農具/名匠不傷人口');
  assert(okW.villages.every(v => v.welfare <= TOWN_WELFARE_MAX
    && v.granary <= 100 && v.workshop <= WORKSHOP_MAX),
    '農具/名匠效應有界');
  // 礦難/走水：高貪腐、無醫館鏢局、酷暑，正道賑濟得聲望善業，不傷人口
  const accW = new World('craft-accident');
  accW.ensureClimateState(); accW.climate.kind = 'heat';
  const accRight = fakeSect(99024, false);
  accW.sects = [accRight];
  accW._sectMap = new Map([[accRight.id, accRight]]);
  for (const v of accW.villages) {
    Object.assign(v, { welfare: 60, unrest: 10, workshop: 3, escort: 0,
      granary: 60, corruption: 95, craftCooldownUntil: 0,
      levyCooldownUntil: 99999 });
    v.infra = { water: 0, reserve: 0, clinic: 0, road: 0 };
    accW.tile(v.x, v.y).sectId = accRight.id;
  }
  const accPop = accW.population();
  for (let y = 0; y < 300 && accW.stats.workshopAccidents === 0; y++) {
    accW.year++; accW.craftYear();
  }
  assert(accW.stats.workshopAccidents > 0, '礦難/工坊走水確有發生');
  assert(accW.population() === accPop, '礦難/走水不傷人口');
  assert(accRight.fame > 0 && accRight.karmaGood > 0,
    '正道賑濟礦難得聲望善業');
  assert(accW.villages.every(v => v.workshop >= 0
    && v.granary >= 0 && v.welfare >= TOWN_WELFARE_MIN),
    '礦難/走水效應有界');
  // 強徵兵器：魔道轄地得小利、積民怨、結惡業，不傷人口
  const levyW = new World('craft-levy');
  const levyEvil = fakeSect(99025, true);
  levyW.sects = [levyEvil];
  levyW._sectMap = new Map([[levyEvil.id, levyEvil]]);
  for (const v of levyW.villages) {
    Object.assign(v, { welfare: 60, unrest: 10, workshop: 4,
      corruption: 50, craftCooldownUntil: 99999, levyCooldownUntil: 0 });
    levyW.tile(v.x, v.y).sectId = levyEvil.id;
  }
  const levyPop = levyW.population();
  for (let y = 0; y < 200 && levyW.stats.weaponLevies === 0; y++) {
    levyW.year++; levyW.craftYear();
  }
  assert(levyW.stats.weaponLevies > 0 && levyEvil.wealth > 0
    && levyEvil.karmaBad > 0, '魔道強徵兵器得利並結惡業');
  assert(levyW.population() === levyPop, '強徵兵器不傷人口');
  // 畸形欄位夾界
  const malformed = new World('craft-malformed');
  malformed.villages[0].workshop = 99;
  malformed.villages[1].workshop = -3;
  malformed.villages[2].workshop = 'x';
  malformed.ensureTownState();
  assert(malformed.villages[0].workshop === WORKSHOP_MAX
    && malformed.villages[1].workshop === 0
    && Number.isInteger(malformed.villages[2].workshop),
    '工坊畸形欄位夾界/推導');
  // 舊存檔：刪工坊欄位，載入推導不刷事件/不給功德/不選主角
  const legacy = JSON.parse(world.toSaveString());
  for (const v of legacy.villages) {
    delete v.workshop; delete v.workshopCooldownUntil;
    delete v.craftCooldownUntil; delete v.levyCooldownUntil;
  }
  if (legacy.towns) {
    delete legacy.towns.avgWorkshop; delete legacy.towns.avgCraftOutput;
    delete legacy.towns.craftFactor; delete legacy.towns.lastCraftLogYear;
    delete legacy.towns.lastWeaponLevyLogYear;
  }
  for (const k of Object.keys(legacy.stats))
    if (/^(workshop|farmTools|masterCraftsmen|weaponLevies)/.test(k))
      delete legacy.stats[k];
  legacy.merit = 41;
  const basinIdBefore = legacy.basin ? legacy.basin.id : null;
  const craftLogsBefore = legacy.events
    .filter(e => /工坊興盛|工坊凋零|農具推廣|名匠誕生|礦難|工坊走水|強徵兵器/
      .test(e.text)).length;
  const loaded = World.deserialize(JSON.stringify(legacy));
  assert(loaded && loaded.villages.every(v => Number.isInteger(v.workshop)
    && v.workshop >= 0 && v.workshop <= WORKSHOP_MAX),
    '舊存檔工坊可依階級/驛路/民生/國力推導');
  assert(loaded.villages.filter(v => v.tier >= 3)
    .every(v => v.workshop > 0), '舊存檔大城工坊推導大於 0');
  const lp0 = loaded.townPanelData();
  assert(lp0.workshopAvg > 0.5 && lp0.workshopAvg < 4.4
    && lp0.craftOutputAvg > 15 && lp0.craftOutputAvg < 96
    && lp0.craftFactor >= CRAFT_AWAKEN_MIN
    && lp0.craftFactor <= CRAFT_AWAKEN_MAX,
    '舊存檔推導工坊/產出不薄於新世界量級（工 '
    + lp0.workshopAvg.toFixed(2) + ' 產 ' + lp0.craftOutputAvg + '）');
  assert(loaded.merit === 41, '舊存檔載入不給功德（百工）');
  assert((loaded.basin ? loaded.basin.id : null) === basinIdBefore,
    '舊存檔載入不選/不換主角（百工）');
  assert(loaded.events
    .filter(e => /工坊興盛|工坊凋零|農具推廣|名匠誕生|礦難|工坊走水|強徵兵器/
      .test(e.text)).length === craftLogsBefore,
    '舊存檔載入不刷百工大事記');
  for (let y = 0; y < 30; y++) loaded.tick();
  const lp = loaded.townPanelData();
  assert(loaded.villages.every(v => v.workshop >= 0
    && v.workshop <= WORKSHOP_MAX
    && v.welfare >= TOWN_WELFARE_MIN && v.welfare <= TOWN_WELFARE_MAX)
    && lp.craftFactor >= CRAFT_AWAKEN_MIN
    && lp.craftFactor <= CRAFT_AWAKEN_MAX,
    '舊存檔續演百工不變量成立（產出 ' + lp.craftOutputAvg + '）');
  const reloaded = World.deserialize(loaded.toSaveString());
  assert(reloaded && reloaded.villages.every((v, i) =>
    v.workshop === loaded.villages[i].workshop)
    && reloaded.stats.workshopBuilt === loaded.stats.workshopBuilt
    && reloaded.stats.farmTools === loaded.stats.farmTools
    && reloaded.stats.masterCraftsmen === loaded.stats.masterCraftsmen
    && reloaded.stats.workshopAccidents
      === loaded.stats.workshopAccidents
    && reloaded.stats.weaponLevies === loaded.stats.weaponLevies,
    '百工工坊 round-trip 一致');
  console.log('百工工坊通過（工坊平均 ' + tp.workshopAvg.toFixed(2)
    + ' 百工產出 ' + tp.craftOutputAvg
    + ' 流入×' + tp.craftFactor.toFixed(4)
    + ' 興建 ' + tp.workshopBuilt + ' 荒廢 ' + tp.workshopDecayed
    + ' 農具 ' + tp.farmTools + ' 名匠 ' + tp.masterCraftsmen
    + ' 礦難 ' + tp.workshopAccidents + ' 強徵 ' + tp.weaponLevies
    + '）');
}

/* Steam 工程批次 1：地圖視角換算＋重大事件判定（純函式） */
{
  const check = (cond, msg) => { if (!cond) { console.error('FAIL:', msg); process.exit(1); } };
  const CW = 768, CH = 512, WW = 96 * 8, WH = 64 * 8;
  check(VIEW_SCALE_MIN === 1 && VIEW_SCALE_MAX === 4, 'view scale 範圍 1–4');
  const v0 = clampView({ scale: 1, ox: 0, oy: 0 }, CW, CH, WW, WH);
  check(v0.scale === 1 && v0.ox === 0 && v0.oy === 0, 'clampView 基準視角不變');
  check(clampView({ scale: 99, ox: 0, oy: 0 }, CW, CH, WW, WH).scale === 4, 'clampView scale 上限');
  check(clampView({ scale: 0.1, ox: 0, oy: 0 }, CW, CH, WW, WH).scale === 1, 'clampView scale 下限');
  const vPan = clampView({ scale: 2, ox: 500, oy: -9999 }, CW, CH, WW, WH);
  check(vPan.ox === 0 && vPan.oy === CH - WH * 2, 'clampView 平移不露白邊');
  const wPt = screenToWorld({ scale: 2, ox: -100, oy: -50 }, 300, 200);
  check(wPt.x === 200 && wPt.y === 125, 'screenToWorld 反算');
  const vZoom = zoomViewAt({ scale: 1, ox: 0, oy: 0 }, 384, 256, 2, CW, CH, WW, WH);
  const back = screenToWorld(vZoom, 384, 256);
  check(vZoom.scale === 2 && Math.abs(back.x - 384) < 1e-9 && Math.abs(back.y - 256) < 1e-9,
    'zoomViewAt 游標下世界點不動');
  const vMax = zoomViewAt({ scale: 4, ox: -1000, oy: -700 }, 384, 256, 2, CW, CH, WW, WH);
  check(vMax.scale === 4, 'zoomViewAt 不超過上限');
  check(isMajorBannerEvent({ kind: 'major', text: '🌌 某人飛升上界' }), '橫幅判定：飛升');
  check(isMajorBannerEvent({ kind: 'major', text: '混元聖人誕生' }), '橫幅判定：混元聖人');
  check(isMajorBannerEvent({ kind: 'major', text: '【某宗】滅門' }), '橫幅判定：滅門');
  check(isMajorBannerEvent({ kind: 'major', text: '天地量劫降臨' }), '橫幅判定：量劫');
  check(isMajorBannerEvent({ kind: 'major', text: '妖族立庭' }), '橫幅判定：立庭');
  check(isMajorBannerEvent({ kind: 'major', text: '史官改元，紀元更替' }), '橫幅判定：改元/紀元');
  check(!isMajorBannerEvent({ kind: 'good', text: '某人飛升' }), '橫幅判定：非 major 不彈');
  check(!isMajorBannerEvent({ kind: 'major', text: '王朝更迭，天下初定' }), '橫幅判定：major 無關鍵詞不彈');
  check(!isMajorBannerEvent(null) && !isMajorBannerEvent({}), '橫幅判定：空值安全');
  console.log('Steam 批次 1 純函式通過（view 換算/縮放錨點/橫幅判定）');
}

/* Steam 工程批次 2：音訊純函式（音階/情緒/事件音效對應） */
{
  const check = (cond, msg) => { if (!cond) { console.error('FAIL:', msg); process.exit(1); } };
  check(JSON.stringify(PENTATONIC_MAJOR) === '[0,2,4,7,9]', '五聲音階（大調）');
  check(JSON.stringify(PENTATONIC_MINOR) === '[0,3,5,7,10]', '五聲音階（小調色彩）');
  check(Math.abs(pentatonicFreq(BGM_ROOT_HZ, PENTATONIC_MAJOR, 0) - BGM_ROOT_HZ) < 1e-9, 'pentatonicFreq 根音');
  check(Math.abs(pentatonicFreq(BGM_ROOT_HZ, PENTATONIC_MAJOR, 5) - BGM_ROOT_HZ * 2) < 1e-9, 'pentatonicFreq 高八度');
  check(Math.abs(pentatonicFreq(440, PENTATONIC_MAJOR, 1) - 440 * Math.pow(2, 2 / 12)) < 1e-9, 'pentatonicFreq 商音');
  check(Math.abs(pentatonicFreq(440, PENTATONIC_MINOR, 1) - 440 * Math.pow(2, 3 / 12)) < 1e-9, 'pentatonicFreq 小調色彩半音');
  check(bgmMoodFor({ calamityPhase: 'active', yearsSinceWar: 999 }) === 'tense', '情緒：量劫進行中緊張');
  check(bgmMoodFor({ calamityPhase: 'omen', yearsSinceWar: 999 }) === 'tense', '情緒：量劫預兆緊張');
  check(bgmMoodFor({ calamityPhase: 'calm', yearsSinceWar: 10 }) === 'tense', '情緒：近期戰爭緊張');
  check(bgmMoodFor({ calamityPhase: 'calm', yearsSinceWar: 31 }) === 'calm', '情緒：戰爭遠去平靜');
  check(bgmMoodFor(null) === 'calm' && bgmMoodFor({}) === 'calm', '情緒：空值安全');
  check(sfxForEventText('天地量劫降臨') === 'thunder', '音效對應：量劫雷聲');
  check(sfxForEventText('某人渡劫失敗') === 'thunder', '音效對應：渡劫雷聲');
  check(sfxForEventText('🌌 某人飛升上界') === 'bell', '音效對應：飛升鐘聲');
  check(sfxForEventText('混元聖人誕生') === 'bell', '音效對應：聖人鐘聲');
  check(sfxForEventText('【某宗】滅門') === 'doom', '音效對應：滅門低鳴');
  check(sfxForEventText('秘境開啟') === 'secret', '音效對應：秘境琶音');
  check(sfxForEventText('妖族立庭') === 'banner', '音效對應：其餘提示音');
  check(sfxForEventText('') === 'banner' && sfxForEventText(null) === 'banner', '音效對應：空值安全');
  check(SFX_PRIORITY.thunder > SFX_PRIORITY.bell && SFX_PRIORITY.bell > SFX_PRIORITY.doom
    && SFX_PRIORITY.doom > SFX_PRIORITY.banner, '音效優先序');
  check(INTERVENTION_PITCH.tribulation > INTERVENTION_PITCH.rain, '干預音高：天劫高於靈雨');
  console.log('Steam 批次 2 純函式通過（五聲音階/BGM 情緒/事件音效對應）');
}

/* Steam 工程批次 3：世界預演・史前史（純函式＋300 年預演不變量） */
{
  const check = (cond, msg) => { if (!cond) { console.error('FAIL:', msg); process.exit(1); } };
  check(JSON.stringify(PREHISTORY_OPTIONS) === '[0,300,600,1000]', '史前史選項');
  check(PREHISTORY_DEFAULT === 300, '史前史預設 300 年');
  check(normalizePrehistoryYears(600) === 600 && normalizePrehistoryYears('1000') === 1000, '史前史年數正規化');
  check(normalizePrehistoryYears(123) === 300 && normalizePrehistoryYears(undefined) === 300, '史前史非法值回預設');
  check(prehistoryStageLabel(0).includes('天地初開'), '階段文案：開頭');
  check(prehistoryStageLabel(0.5).includes('宗門林立'), '階段文案：中段');
  check(prehistoryStageLabel(1).includes('史官開卷'), '階段文案：結尾');
  check(prehistorySummary(null, 300).includes('史官開卷'), '摘要空值安全');
  // 300 年預演：同種子確定性＋不變量＋接手整理
  const run = () => { const w = new World('prehistory-test'); for (let i = 0; i < 300; i++) w.tick(); return w; };
  const a = run(), b = run();
  check(a.year === 300 && b.year === 300, '預演年數');
  check(a.sects.length > 0, '預演後宗門已成立');
  check(a.cultivatorTotal() > 0, '預演後修士已成群');
  check(a.events.length <= 900, '預演事件有界（截斷上限）');
  const counts = a.realmCounts();
  check(counts[1] >= counts[3] && counts[3] >= counts[6], '預演後境界金字塔（煉氣≥金丹≥煉虛）');
  check(a.sects.length === b.sects.length && a.population() === b.population()
    && a.cultivatorTotal() === b.cultivatorTotal(), '同種子同年數預演確定性');
  check(a.basinOwner() === null, '預演不指定主角');
  a.merit = 37;
  check(settlePrehistory(a, 300) === true && a.merit === 200, '接手功德重置 200');
  const last = a.events[a.events.length - 1];
  check(last && last.kind === 'major' && last.text.includes('史官開卷')
    && last.text.includes('300 年') && last.text.includes('宗門'), '史官開卷大事記寫入');
  check(settlePrehistory(null, 300) === false, '接手整理空值安全');
  console.log('Steam 批次 3 通過（史前史純函式/300 年預演不變量/確定性/接手整理）');
}

/* Steam 工程批次 4：UX 外殼一級/二級分層（純函式） */
{
  const check = (cond, msg) => { if (!cond) { console.error('FAIL:', msg); process.exit(1); } };
  check(DRAWER_PAGES.length === 8, '二級抽屜八分頁（批次 8 加手冊）');
  check(DRAWER_PAGES.map(p => p.key).join(',') === 'overview,sect,people,folk,hero,log,handbook,settings', '抽屜分頁順序（快捷鍵 1-8）');
  check(normalizeDrawerPage('sect') === 'sect' && normalizeDrawerPage('nope') === null
    && normalizeDrawerPage(undefined) === null && normalizeDrawerPage(null) === null, '抽屜分頁正規化');
  check(truncateEventText('短文', 48) === '短文', 'ticker 短文不截斷');
  const long = truncateEventText('修'.repeat(80), 52);
  check(long.length === 52 && long.endsWith('…'), 'ticker 長文截斷加省略號');
  check(truncateEventText(null) === '' && truncateEventText(undefined, 0).length <= 48, 'ticker 截斷空值安全');
  const evs = [
    { year: 1, kind: 'normal', text: '甲' },
    { year: 2, kind: 'major', text: '乙飛升' },
    { year: 3, kind: 'weird', text: '丙' },
    { year: 4, kind: 'bad', text: '丁'.repeat(80) },
  ];
  const tick = tickerEvents(evs, 3);
  check(tick.length === 3 && tick[0].year === 4 && tick[2].year === 2, 'ticker 取最近三條新到舊');
  check(tick[0].text.length === 52 && tick[1].kind === 'normal' && tick[2].kind === 'major', 'ticker 欄位正規化');
  check(tickerEvents(null).length === 0 && tickerEvents([], 3).length === 0, 'ticker 空值安全');
  console.log('Steam 批次 4 純函式通過（抽屜分頁/ticker 截斷與正規化）');
}

/* Steam 工程批次 5：區域層・州郡劃分 */
{
  const check = (cond, msg) => { if (!cond) { console.error('FAIL:', msg); process.exit(1); } };
  check(REGION_MIN === 12 && REGION_MAX === 20, '州數範圍 12–20');
  check(regionCountForLand(0) === 12 && regionCountForLand(99999) === 20
    && regionCountForLand(3128) >= 12 && regionCountForLand(3128) <= 20, '州數依陸地面積夾界');
  check(JSON.stringify(MAP_LAYER_MODES) === '["faction","region","both","off"]', '圖層模式順序');
  check(nextMapLayerMode('faction') === 'region' && nextMapLayerMode('region') === 'both'
    && nextMapLayerMode('both') === 'off' && nextMapLayerMode('off') === 'faction'
    && nextMapLayerMode('nope') === 'region' && normalizeMapLayerMode(undefined) === 'faction',
    '圖層循環切換與正規化');
  check(REGION_ROOT_BIAS <= REGION_ROOT_BIAS_CAP && REGION_ROOT_BIAS_CAP <= 0.4,
    '靈根屬性偏向有界');

  // 多種子：州數、陸地全覆蓋且恰屬一州、州名不重、性格/稟賦齊全
  for (const seed of ['test-seed', '天道', '2026-12-16', 'hello', 'a']) {
    const w = new World(seed);
    const regions = w.ensureRegions();
    check(regions.length >= 12 && regions.length <= 20, seed + ' 州數 12–20（' + regions.length + '）');
    check(new Set(regions.map(r => r.name)).size === regions.length, seed + ' 州名不重');
    let landCount = 0;
    for (let i = 0; i < w.tiles.length; i++) {
      if (w.tiles[i].type === 'ocean') {
        check(w._regionGrid[i] === -1, seed + ' 海洋不屬州');
      } else {
        landCount++;
        check(Number.isInteger(w._regionGrid[i])
          && w._regionGrid[i] >= 0 && w._regionGrid[i] < regions.length,
          seed + ' 每格陸地恰屬一州');
      }
    }
    check(regions.reduce((sum, r) => sum + r.tileCount, 0) === landCount,
      seed + ' 各州面積總和＝陸地格數');
    for (const r of regions) {
      check(r.name && r.character && r.tendency && r.element && r.desc,
        seed + ' ' + r.name + ' 性格/傾向/偏好屬性齊全');
      check(r.qiEndowment >= 0.82 && r.qiEndowment <= 1.18 && r.qiLabel,
        seed + ' ' + r.name + ' 靈氣稟賦有界');
      const weights = Object.values(r.rootWeights);
      check(weights.length === 5 && Math.max(...weights) <= 1 + REGION_ROOT_BIAS_CAP
        && Math.min(...weights) >= 1, seed + ' ' + r.name + ' 屬性權重有界');
      check(w.regionAt(r.labelX, r.labelY).id === r.id,
        seed + ' ' + r.name + ' 標籤落在州內');
      check(REGION_TECHNIQUE_POOLS[r.tendency], seed + ' ' + r.name + ' 功法傾向有名池');
    }
    // 面板資料：州府/特產/人口即時計算，人口總和＝天下人口
    const rows = w.regionPanelData();
    check(rows.length === regions.length, seed + ' 面板州數一致');
    check(rows.reduce((sum, r) => sum + r.pop, 0) === w.population(),
      seed + ' 各州人口總和＝天下人口');
    for (const r of rows) {
      check(r.capital && r.capital.name, seed + ' ' + r.name + ' 有州府');
      check(r.specialties.length >= 1 && r.specialties[0].name,
        seed + ' ' + r.name + ' 有特產');
      check(Number.isFinite(r.cultivators) && r.cultivators >= 0,
        seed + ' ' + r.name + ' 修士數可算');
    }
  }

  // 確定性：同種子兩世界州劃分/州名/稟賦完全一致
  const wa = new World('region-determinism');
  const wb = new World('region-determinism');
  check(JSON.stringify(wa._regionGrid) === JSON.stringify(wb._regionGrid),
    '同種子州界一致');
  check(JSON.stringify(wa.regions) === JSON.stringify(wb.regions),
    '同種子州名/性格/稟賦一致');

  // 靈根偏向有界且有效：偏好屬性占比上升但不失控，品階分布不動
  {
    const w = new World('region-bias');
    const region = w.regions[0];
    const N = 6000;
    let favored = 0, graded = 0;
    for (let i = 0; i < N; i++) {
      const root = w.rollRoot(region.id);
      if (root.element === region.element) favored++;
      if (root.grade === '雜靈根') graded++;
    }
    const favoredRatio = favored / N;
    check(favoredRatio > 0.21 && favoredRatio < 0.30,
      '出生州偏好屬性占比有界上升（' + favoredRatio.toFixed(3) + '）');
    check(Math.abs(graded / N - 46 / 100) < 0.035,
      '靈根品階分布不因州偏向改變（雜靈根 ' + (graded / N).toFixed(3) + '）');
    // 無州偏向時屬性均勻
    let plain = 0;
    for (let i = 0; i < N; i++) if (w.rollRoot(null).element === region.element) plain++;
    check(Math.abs(plain / N - 0.2) < 0.03, '無州偏向屬性均勻');
  }

  // 功法傾向：山門所在州傾向名池命中率明顯高於隨機，且品階不變
  {
    const w = new World('region-technique');
    for (let i = 0; i < 200 && !w.sects.length; i++) w.tick();
    check(w.sects.length > 0, '功法傾向測試需有宗門');
    const sect = w.sects[0];
    const region = w.sectRegion(sect);
    check(region && region.tendency, '宗門山門有所屬州與傾向');
    const pool = REGION_TECHNIQUE_POOLS[region.tendency][2];
    let hits = 0;
    const N = 800;
    for (let i = 0; i < N; i++)
      if (pool.includes(w.techniqueName(2, null, sect))) hits++;
    check(hits / N > 0.35, '功法名依州傾向加權（命中 ' + (hits / N).toFixed(2) + '）');
  }

  // 舊存檔：無州郡欄位、無出生州 → 載入推導完整區域層，不改功德/年份/主角
  {
    const w = new World('region-legacy');
    for (let i = 0; i < 169; i++) w.tick();
    w.merit = 200;
    const data = JSON.parse(w.toSaveString());
    check(!('regions' in data), '存檔不存州郡（推導而非儲存）');
    data.agents.forEach(a => { delete a.regionId; }); // 模擬批次 5 前舊存檔
    const loaded = World.deserialize(JSON.stringify(data));
    check(loaded, '舊存檔可載入');
    check(loaded.year === 169 && loaded.merit === 200, '舊存檔載入不改年份/功德');
    check(loaded.basinOwner() === null, '舊存檔載入不選主角');
    check(loaded.regions.length === w.regions.length
      && JSON.stringify(loaded._regionGrid) === JSON.stringify(w._regionGrid)
      && loaded.regions.map(r => r.name).join() === w.regions.map(r => r.name).join(),
      '舊存檔推導出完整且相同的州郡');
    check(loaded.agents.every(a => a.regionId === null
      || (Number.isInteger(a.regionId) && loaded.regions[a.regionId])),
      '舊存檔出生州補齊');
    const rows = loaded.regionPanelData();
    check(rows.every(r => r.capital && r.specialties.length >= 1),
      '舊存檔州府/特產可算（非薄版）');
    // round-trip：再存再讀州郡不變
    const rt = World.deserialize(loaded.toSaveString());
    check(rt && JSON.stringify(rt._regionGrid) === JSON.stringify(w._regionGrid)
      && JSON.stringify(rt.regions) === JSON.stringify(w.regions),
      '存檔 round-trip 州郡完全一致');
    // 續玩後再存讀，州界仍不漂移
    for (let i = 0; i < 30; i++) rt.tick();
    const rt2 = World.deserialize(rt.toSaveString());
    check(JSON.stringify(rt2._regionGrid) === JSON.stringify(w._regionGrid),
      '續玩 30 年後州界不漂移');
  }
  console.log('Steam 批次 5 通過（州郡劃分/覆蓋/確定性/靈根與功法偏向有界/舊存檔推導與 round-trip）');
}


/* Steam 工程批次 6：真實經濟・物價供需 */
{
  const check = (cond, msg) => { if (!cond) { console.error('FAIL:', msg); process.exit(1); } };
  check(GOODS.length === 8 && new Set(GOOD_KEYS).size === 8, '八種貨物且 key 不重');
  check(GOOD_KEYS.join() === 'herb,pills,artifacts,ore,grain,talisman,demonCore,spiritStone',
    '貨物清單：靈草/丹藥/法寶/礦材/糧食/符籙/妖丹/靈石');
  check(ECON_PRICE_MIN === 0.4 && ECON_PRICE_MAX === 3.5
    && econClampPrice(99) === 3.5 && econClampPrice(0) === 0.4
    && econClampPrice(NaN) === 1, '貨價倍數夾界 0.4–3.5');
  check(ECON_ARB_GAP > 1 && ECON_ARB_YEAR_CAP <= 10 && ECON_LOG_COOLDOWN >= 12,
    '套利門檻/年上限/敘事冷卻有界');

  const econInvariant = (w, label) => {
    const econ = w.ensureEconomy();
    check(econ.prices.length === w.regions.length
      && econ.prices.every(row => row.length === 8
        && row.every(v => v >= ECON_PRICE_MIN && v <= ECON_PRICE_MAX)),
      label + ' 各州八貨價格齊全且有界');
    check(econ.stock.every(row => row.every(v => v >= 0 && v <= 170)),
      label + ' 貨物存量有界');
    check(econ.shock.every(v => v >= 0 && v <= ECON_SHOCK_MAX),
      label + ' 州衝擊有界');
    const panel = w.econPanelData();
    check(panel.goods.length === 8 && panel.regions.length === w.regions.length
      && panel.goods.every(g => g.avg >= ECON_PRICE_MIN && g.avg <= ECON_PRICE_MAX
        && g.minRegion && g.maxRegion)
      && panel.regions.every(r => r.dearest.price >= r.cheapest.price),
      label + ' 物價面板資料完整（均價/極值州/貴賤）');
    return panel;
  };

  // 長模擬（主世界，預設 2000 年）：價格界限、套利與敘事統計、均價中性
  {
    const panel = econInvariant(world, '長模擬');
    check(world.stats.econPriceMin >= ECON_PRICE_MIN
      && world.stats.econPriceMax <= ECON_PRICE_MAX,
      '長模擬歷代貨價不越界（' + world.stats.econPriceMin.toFixed(2)
      + '–' + world.stats.econPriceMax.toFixed(2) + '）');
    check(world.stats.econArbTransfers > 100 && world.stats.econArbVolume > 0,
      '長模擬商隊套利持續發生（' + world.stats.econArbTransfers + ' 趟）');
    const avgGoods = panel.goods.reduce((s, g) => s + g.avg, 0) / 8;
    check(avgGoods > 0.7 && avgGoods < 1.45,
      '八貨天下均價約中性（' + avgGoods.toFixed(2) + '）');
    check(world.market.priceIndex >= 0.6 && world.market.priceIndex <= 1.9,
      'priceIndex 與貨價混合後仍有界');
    const logs = world.events.filter(e => e.text.includes('物價騰貴'));
    check(logs.every(e => /價漲至平常 \d+\.\d+ 倍/.test(e.text)
      && e.text.includes('商隊')), '物價大事記皆帶真實倍數與商隊搬運');
    console.log('批次6長模擬：套利 ' + world.stats.econArbTransfers + ' 趟/貨值 '
      + world.stats.econArbVolume + ' 靈石，物價敘事 ' + world.stats.econPriceLogs
      + ' 次，歷代貨價 ' + world.stats.econPriceMin.toFixed(2) + '–'
      + world.stats.econPriceMax.toFixed(2) + ' 倍，均價 ' + avgGoods.toFixed(2)
      + (logs.length ? '，例：' + logs[logs.length - 1].text : ''));
  }

  // 第二種子 300 年：界限與套利不依賴單一種子；價格逐年移動
  {
    const w = new World('econ-second-seed');
    let snapshot = null, moved = 0;
    for (let i = 0; i < 300; i++) {
      w.tick();
      if (i === 149) snapshot = JSON.stringify(w.market.econ.prices);
      if (i === 299) {
        const before = JSON.parse(snapshot);
        w.market.econ.prices.forEach((row, ri) => row.forEach((v, g) => {
          if (Math.abs(v - before[ri][g]) > 0.05) moved++;
        }));
      }
    }
    econInvariant(w, '第二種子');
    check(w.stats.econArbTransfers > 0, '第二種子套利發生');
    check(moved >= 8, '貨價隨歲月移動（150 年間顯著變動 ' + moved + ' 格）');
  }

  // 確定性：經濟結算不耗世界 RNG（不擾動既有軌跡的隨機序列）
  {
    const w = new World('econ-rng');
    for (let i = 0; i < 60; i++) w.tick();
    const state = w.rng.state;
    w.economyYear(); w.econPanelData(); w.econTargets(w.econAggregates());
    check(w.rng.state === state, 'economyYear/面板/供需目標不耗 RNG');
  }

  // 衝擊反應：同種子雙世界，一州戰亂衝擊推高丹藥目標價與實際價
  {
    const mk = () => { const w = new World('econ-shock');
      for (let i = 0; i < 150; i++) w.tick(); return w; };
    const control = mk(), shocked = mk();
    const region = shocked.regions[0];
    const g = GOOD_KEYS.indexOf('pills');
    const before = shocked.econTargets(shocked.econAggregates()).targets[0][g];
    shocked.addRegionShock(region.labelX, region.labelY, 45, 'war');
    const after = shocked.econTargets(shocked.econAggregates()).targets[0][g];
    check(after > before * 1.25,
      '戰亂衝擊推高丹藥目標價（' + before.toFixed(2) + '→' + after.toFixed(2) + '）');
    control.market.econ.prices[0][g] = 1;
    shocked.market.econ.prices[0][g] = 1;
    control.economyYear(); shocked.economyYear();
    check(shocked.market.econ.prices[0][g]
      > control.market.econ.prices[0][g] + 0.05,
      '戰亂州丹藥實際價高於對照（' + shocked.market.econ.prices[0][g].toFixed(2)
      + ' vs ' + control.market.econ.prices[0][g].toFixed(2) + '）');
    // 糧倉見底推高糧價目標
    const grain = GOOD_KEYS.indexOf('grain');
    const rows = control.econAggregates();
    const full = control.econTargets(rows).targets[0][grain];
    rows[0].granary = 4;
    const empty = control.econTargets(rows).targets[0][grain];
    check(empty > full, '糧倉見底推高糧價目標');
  }

  // 套利真實轉移：存量/宗門庫存/糧倉/靈石零和、價差收窄
  {
    const w = new World('econ-arb');
    for (let i = 0; i < 220 && w.sects.length < 2; i++) w.tick();
    check(w.sects.length >= 2, '套利測試需有宗門');
    let rows = w.econAggregates();
    let withSect = rows.map((r, i) => i).filter(i => rows[i].sects.length);
    if (withSect.length < 2) { // 探針：移一宗山門至他州，湊跨州買賣雙方
      const other = w.regions.find(r => r.id !== withSect[0]);
      w.sects[1].x = other.labelX; w.sects[1].y = other.labelY;
      rows = w.econAggregates();
      withSect = rows.map((r, i) => i).filter(i => rows[i].sects.length);
    }
    check(withSect.length >= 2, '套利測試需兩州有宗門');
    const cheapId = withSect[0], dearId = withSect[withSect.length - 1];
    const econ = w.ensureEconomy();
    econ.prices.forEach(row => row.fill(1));
    econ.stock.forEach(row => row.fill(60));
    const g = GOOD_KEYS.indexOf('pills');
    econ.prices[cheapId][g] = 0.6; econ.prices[dearId][g] = 2.4;
    econ.stock[cheapId][g] = 100; econ.stock[dearId][g] = 20;
    const seller = rows[cheapId].sects[0], buyer = rows[dearId].sects[0];
    seller.pills = 500; buyer.pills = 10;
    seller.wealth = 5000; buyer.wealth = 5000;
    const wealthBefore = rows[cheapId].sects.concat(rows[dearId].sects)
      .reduce((s, x) => s + (x.wealth || 0), 0);
    const gapBefore = econ.prices[dearId][g] / econ.prices[cheapId][g];
    const rec = w.econTransfer(rows, cheapId, dearId, g, 24);
    check(rec && rec.qty >= 2 && rec.from === cheapId && rec.to === dearId,
      '套利搬運成立');
    check(econ.stock[cheapId][g] < 100 && econ.stock[dearId][g] > 20,
      '貨物存量自賤州移往貴州');
    check(seller.pills < 500 && buyer.pills > 10,
      '丹藥庫存真實轉移（賣方 ' + Math.round(seller.pills)
      + '、買方 ' + Math.round(buyer.pills) + '）');
    const wealthAfter = rows[cheapId].sects.concat(rows[dearId].sects)
      .reduce((s, x) => s + (x.wealth || 0), 0);
    check(Math.abs(wealthAfter - wealthBefore) < 1,
      '靈石零和轉移（總量不變）');
    check(econ.prices[dearId][g] / econ.prices[cheapId][g] < gapBefore,
      '套利後價差收窄');
    // 糧食套利落到糧倉
    const gg = GOOD_KEYS.indexOf('grain');
    econ.prices[cheapId][gg] = 0.6; econ.prices[dearId][gg] = 2.2;
    econ.stock[cheapId][gg] = 100;
    rows[dearId].villages.forEach(v => { v.granary = 30; });
    rows[cheapId].villages.forEach(v => { v.granary = 70; });
    const dearGranary = rows[dearId].villages.length
      ? rows[dearId].villages[0].granary : null;
    const grainRec = w.econTransfer(rows, cheapId, dearId, gg, 24);
    check(grainRec && (dearGranary === null
      || rows[dearId].villages[0].granary > dearGranary),
      '糧食套利補貴州糧倉');
    // 年度套利入口：人造價差必被搬運
    econ.prices.forEach(row => row.fill(1));
    econ.stock.forEach(row => row.fill(80));
    econ.prices[cheapId][g] = 0.5; econ.prices[dearId][g] = 2.5;
    // 確保兩州在套利州對中（商路或相鄰）；否則改用州對首尾
    const pairs = w.econPairs();
    check(pairs.length >= 4, '套利州對可派生（商路/相鄰）');
    const pair = pairs[0];
    econ.prices[pair.a][g] = 0.5; econ.prices[pair.b][g] = 2.5;
    const transfers = w.econArbitrage(rows);
    check(transfers.length >= 1 && transfers.length <= ECON_ARB_YEAR_CAP,
      '年度套利搬運人造價差且不超上限');
    // 回饋夾界
    econ.prices[cheapId][g] = 3.5;
    check(w.sectPriceFactor(seller, 'pills') === 1.65,
      '宗門收入貨價倍率夾界 1.65');
  }

  // 敘事僅在真實條件下：無搬運/低價/無成因中價皆不寫；戰亂高價才寫且冷卻
  {
    const w = new World('econ-narrative');
    for (let i = 0; i < 80; i++) w.tick();
    const econ = w.ensureEconomy();
    econ.lastLogYear = -999; econ.lastLogKey = null;
    const logsBefore = w.stats.econPriceLogs || 0;
    check(w.econNarrative([], w.econAggregates()) === null,
      '無套利搬運不寫物價敘事');
    const mkRec = (dearPrice, gap) => ({ year: w.year, good: 'pills',
      from: 1, to: 0, qty: 7.2, gap, cheapPrice: dearPrice / gap, dearPrice,
      value: 100 });
    econ.shock[0] = 0; econ.cause[0] = null;
    check(w.econNarrative([mkRec(1.5, 1.7)], w.econAggregates()) === null,
      '價格未達門檻不寫敘事');
    check(w.econNarrative([mkRec(2.0, 1.9)], w.econAggregates()) === null,
      '無明確成因的中價不寫敘事');
    econ.shock[0] = 34; econ.cause[0] = 'war';
    const text = w.econNarrative([mkRec(2.3, 2.1)], w.econAggregates());
    check(text && text.includes(w.regions[0].name) && text.includes('戰亂未平')
      && text.includes('丹藥價漲至平常 2.30 倍') && text.includes('7.2 枚丹藥'),
      '戰亂高價敘事帶真實數字：' + text);
    check((w.stats.econPriceLogs || 0) === logsBefore + 1, '敘事計數');
    check(w.econNarrative([mkRec(2.4, 2.2)], w.econAggregates()) === null,
      '敘事冷卻內不重複');
  }

  // 舊存檔（無 econ/無經濟統計）：載入推導完整貨價，不改功德/人口/主角，
  // round-trip 穩定、續玩 30 年不漂移不崩；畸形 econ 逐格裁決
  {
    const w = new World('econ-legacy');
    for (let i = 0; i < 169; i++) w.tick();
    w.merit = 200;
    const popBefore = w.population();
    const data = JSON.parse(w.toSaveString());
    check(data.market.econ && data.market.econ.prices.length === w.regions.length,
      '新存檔含小塊 market.econ');
    delete data.market.econ; // 模擬批次 6 前舊存檔
    for (const k of ['econArbTransfers', 'econArbVolume', 'econArbGoods',
      'econPriceLogs', 'econPriceMin', 'econPriceMax']) delete data.stats[k];
    const loaded = World.deserialize(JSON.stringify(data));
    check(loaded, '舊存檔（無貨價欄位）可載入');
    check(loaded.year === 169 && loaded.merit === 200
      && loaded.population() === popBefore && loaded.basinOwner() === null,
      '舊存檔載入不改年份/功德/人口/主角');
    econInvariant(loaded, '舊存檔推導');
    check(loaded.stats.econArbTransfers === 0, '舊存檔經濟統計預設 0');
    const pricesBefore = JSON.stringify(loaded.market.econ.prices);
    const rt = World.deserialize(loaded.toSaveString());
    check(rt && JSON.stringify(rt.market.econ.prices) === pricesBefore,
      '存檔 round-trip 貨價完全一致');
    for (let i = 0; i < 30; i++) rt.tick();
    econInvariant(rt, '舊存檔續玩 30 年');
    const rt2 = World.deserialize(rt.toSaveString());
    check(rt2 && rt2.year === 199, '續玩後再存讀正常');
    // 畸形 econ
    const bad = JSON.parse(w.toSaveString());
    bad.market.econ = { prices: [[999, 'x']], stock: null,
      shock: [999, -5], cause: ['bogus'], lastLogYear: 'x', lastArb: { good: 'nope' } };
    const badLoaded = World.deserialize(JSON.stringify(bad));
    check(badLoaded, '畸形 econ 存檔可載入');
    econInvariant(badLoaded, '畸形 econ 裁決後');
    for (let i = 0; i < 10; i++) badLoaded.tick();
    econInvariant(badLoaded, '畸形 econ 續玩');
  }
  console.log('Steam 批次 6 通過（八貨供需/價格界限/衝擊反應/套利真實轉移/敘事條件/舊存檔推導與 round-trip）');
}


/* Steam 工程批次 7：個人命運・人物頁（志向/自主行動/生平年表/逝者入史） */
{
  const check = (cond, msg) => { if (!cond) { console.error('FAIL:', msg); process.exit(1); } };
  check(ASPIRATION_KEYS.join() === 'dao,wealth,revenge,family,treasure,fame'
    && ASPIRATION_KEYS.every(k => ASPIRATIONS[k].label && ASPIRATIONS[k].icon),
    '六志向清單：求道/求財/復仇/護族/奪寶/揚名');
  check(LIFE_LOG_CAP === 40 && FALLEN_CAP === 50 && ASPIRATION_SHIFT_COOLDOWN >= 10,
    '年表/逝者入史上限與轉志冷卻有界');

  const aspInvariant = (w, label) => {
    const cult = w.agents.filter(a => a.alive && a.realm >= 1);
    check(cult.every(a => ASPIRATION_KEYS.includes(a.aspiration)),
      label + ' 每位具名修士恰有一志向（' + cult.length + ' 人）');
    check(w.agents.every(a => Array.isArray(a.lifeLog)
      && a.lifeLog.length <= LIFE_LOG_CAP
      && a.lifeLog.every(e => Number.isFinite(e.y) && typeof e.t === 'string'
        && e.t.length <= 64)), label + ' 生平年表上限 ' + LIFE_LOG_CAP + ' 筆且格式正確');
    check(w.fallen.length <= FALLEN_CAP
      && w.fallen.every(f => !f.aspiration || ASPIRATION_KEYS.includes(f.aspiration)),
      label + ' 逝者入史上限 ' + FALLEN_CAP + ' 且志向合法');
    const dist = w.aspirationDistribution();
    check(Object.values(dist).reduce((x, y) => x + y, 0) === cult.length,
      label + ' 志向分佈總和＝具名修士數');
    return dist;
  };

  // 長模擬（主世界）：分佈、行動量、年表、逝者入史、金字塔
  {
    const dist = aspInvariant(world, '長模擬');
    const tot = Object.values(dist).reduce((x, y) => x + y, 0);
    check(ASPIRATION_KEYS.every(k => dist[k] / tot < 0.55),
      '長模擬無單一志向壟斷（最高 ' + Math.max(...Object.values(dist)) + '/' + tot + '）');
    check(world.stats.aspirationActions > 1000,
      '長模擬自主行動持續發生（' + world.stats.aspirationActions + ' 次）');
    check(ASPIRATION_KEYS.every(k => (world.stats.aspirationActionsByKind[k] || 0) > 0),
      '六志向皆有自主行動：' + JSON.stringify(world.stats.aspirationActionsByKind));
    check(world.fallen.length > 0
      && world.fallen.some(f => f.aspirationLabel && f.livedYears > 0),
      '逝者入史含志向與享年');
    const cur = world.realmCounts();
    check(cur[1] > cur[2] && cur[2] > cur[3] && cur[3] > cur[4],
      '批次7後境界金字塔仍成立（' + cur.slice(1, 5).join('>') + '）');
    console.log('批次7長模擬：志向分佈 '
      + ASPIRATION_KEYS.map(k => ASPIRATIONS[k].label + dist[k]).join(' ')
      + '，自主行動 ' + world.stats.aspirationActions + ' 次（約 '
      + (world.stats.aspirationActions / Math.max(1, world.year)).toFixed(1)
      + '/年），轉志 ' + world.stats.aspirationShifts + ' 次，逝者入史 '
      + world.fallen.length + ' 人，存檔 '
      + Math.round(world.toSaveString().length / 1024) + 'KB');
  }

  // 推導確定性：同際遇舊存檔形狀物件 → 同志向；際遇驅動方向正確
  {
    const w = new World('asp-derive');
    for (let i = 0; i < 60; i++) w.tick();
    const base = w.livingCultivators().find(a => a.realm >= 2);
    check(base, '推導測試有築基修士');
    const clone = JSON.parse(JSON.stringify(base));
    delete clone.aspiration; delete clone.aspirationSince; delete clone.lifeLog;
    const d1 = w.deriveAspiration(clone);
    const d2 = w.deriveAspiration(JSON.parse(JSON.stringify(clone)));
    check(d1 === d2 && ASPIRATION_KEYS.includes(d1), '志向推導確定性（同際遇同結果）');
    // 血仇際遇 → 復仇；道侶兒女際遇 → 護族分數上升
    const avenger = JSON.parse(JSON.stringify(base));
    w.grudges.push({ key: 'a' + avenger.id + '>a999999', holderSectId: null,
      holderName: avenger.name, targetSectId: null, targetName: '仇家',
      targetAgentId: 999999, intensity: 95, reason: '血仇', since: w.year,
      blood: true, lastYear: w.year });
    check(w.deriveAspiration(avenger) === 'revenge', '血仇際遇推導為復仇');
    w.grudges = w.grudges.filter(g => g.targetAgentId !== 999999);
    const fam = JSON.parse(JSON.stringify(base));
    const before = w.aspirationScores(fam).family;
    fam.partnerId = 888888; fam.childrenCount = 3; fam.clanName = '測試氏';
    check(w.aspirationScores(fam).family > before + 4, '道侶兒女際遇大幅推高護族分數');
  }

  // 轉志冷卻與遲滯：冷卻內不轉、冷卻後血仇可轉、不逐年翻覆
  {
    const w = new World('asp-shift');
    for (let i = 0; i < 80; i++) w.tick();
    const a = w.livingCultivators().find(x => x.realm >= 2 && x.aspiration !== 'revenge');
    check(a, '轉志測試有人選');
    w.addGrudge(a, { id: 777777, name: '血仇仇家' }, 60, '親人被擊殺', true);
    a.aspirationSince = w.year; // 冷卻內
    check(w.maybeShiftAspiration(a) === false && a.aspiration !== 'revenge',
      '轉志冷卻內不翻覆（血仇強度 60）');
    a.aspirationSince = w.year - ASPIRATION_SHIFT_COOLDOWN - 1; // 冷卻已過
    check(w.maybeShiftAspiration(a) === true && a.aspiration === 'revenge',
      '冷卻後血仇際遇轉志復仇');
    check(w.maybeShiftAspiration(a) === false, '轉志後同年不再次翻覆');
    check(a.lifeLog.some(e => e.t.includes('改志【復仇】')), '轉志寫入生平年表');
  }

  // 自主行動效果封頂：逐志向驗證增量界限
  {
    const w = new World('asp-action');
    for (let i = 0; i < 200; i++) w.tick();
    const a = w.livingCultivators().find(x => x.realm >= 2 && x.sectId);
    check(a, '行動測試有宗門修士');
    for (const kind of ASPIRATION_KEYS) {
      a.progress = 0.5; a.bottleneck = 50; a.alive = true;
      a.seclusionUntil = 0; a.injuredUntil = 0;
      const sect = w.sectById(a.sectId);
      const wealthBefore = sect.wealth || 0;
      const karmaBefore = (a.karmaGood || 0) + (a.karmaBad || 0);
      w.aspirationAction(a, kind);
      check(a.progress >= 0.5 - 0.001 && a.progress <= 0.5 + 0.015 + 0.001,
        ASPIRATIONS[kind].label + ' 行動修為增量封頂（' + a.progress.toFixed(3) + '）');
      check(a.bottleneck >= 0 && a.bottleneck <= 100
        && w.daoHeartOf(a) >= 0 && w.daoHeartOf(a) <= 100,
        ASPIRATIONS[kind].label + ' 行動後瓶頸/道心有界');
      check((sect.wealth || 0) - wealthBefore <= 48,
        ASPIRATIONS[kind].label + ' 行動宗門獲利封頂 48 靈石');
      check((a.karmaGood || 0) + (a.karmaBad || 0) - karmaBefore <= 5,
        ASPIRATIONS[kind].label + ' 行動業力增量封頂');
    }
    // 年表上限：灌入超量條目後正規化裁至上限
    a.lifeLog = Array.from({ length: 90 }, (_, i) => ({ y: i, t: '條目' + i }));
    w.normalizeAspirationState();
    check(a.lifeLog.length === LIFE_LOG_CAP
      && a.lifeLog[a.lifeLog.length - 1].t === '條目89', '年表正規化裁至上限並保留最新');
    // 逝者入史上限
    w.fallen = Array.from({ length: 80 }, (_, i) => ({ name: '逝者' + i,
      realm: 3, age: 100, year: w.year, sect: '散修', cause: '坐化', cat: 'sitting' }));
    w.normalizeAspirationState();
    check(w.fallen.length === FALLEN_CAP, '逝者入史正規化裁至上限');
  }

  // 人物頁資料：關係連結與年表
  {
    const w = new World('asp-page');
    for (let i = 0; i < 200; i++) w.tick();
    const top = w.leaderboard(1)[0];
    const pg = w.personPage(top);
    check(pg && pg.name === top.name && ASPIRATION_KEYS.includes(pg.aspiration)
      && typeof pg.personality === 'string' && Array.isArray(pg.lifeLog)
      && Array.isArray(pg.children) && Array.isArray(pg.grudges),
      '人物頁資料完整（志向/性格/關係/年表）');
  }

  // 舊存檔（無志向/年表/統計）：載入推導、不改功德/年份/主角、
  // round-trip 穩定、續玩 30 年不漂移
  {
    const w = new World('asp-legacy');
    for (let i = 0; i < 169; i++) w.tick();
    w.merit = 200;
    const popBefore = w.population();
    const data = JSON.parse(w.toSaveString());
    for (const ag of data.agents) {
      delete ag.aspiration; delete ag.aspirationSince; delete ag.lifeLog;
    }
    for (const f of data.fallen) {
      delete f.aspiration; delete f.aspirationLabel;
      delete f.birthYear; delete f.livedYears;
    }
    for (const k of ['aspirationActions', 'aspirationShifts',
      'aspirationActionsByKind']) delete data.stats[k];
    const loaded = World.deserialize(JSON.stringify(data));
    check(loaded, '舊存檔（無志向欄位）可載入');
    check(loaded.year === 169 && loaded.merit === 200
      && loaded.population() === popBefore && loaded.basinOwner() === null,
      '舊存檔載入不改年份/功德/人口/主角');
    aspInvariant(loaded, '舊存檔推導');
    check(loaded.stats.aspirationActions === 0, '舊存檔志向統計預設 0');
    const aspBefore = JSON.stringify(loaded.agents
      .filter(a => a.alive && a.realm >= 1).map(a => [a.id, a.aspiration]));
    const rt = World.deserialize(loaded.toSaveString());
    check(rt && JSON.stringify(rt.agents
      .filter(a => a.alive && a.realm >= 1).map(a => [a.id, a.aspiration])) === aspBefore,
      '存檔 round-trip 志向完全一致');
    const meritBefore = rt.merit;
    for (let i = 0; i < 30; i++) rt.tick();
    aspInvariant(rt, '舊存檔續玩 30 年');
    check(rt.year === 199 && rt.merit >= 0 && rt.merit <= 200
      && Number.isFinite(meritBefore), '續玩 30 年年份/功德正常');
    const rt2 = World.deserialize(rt.toSaveString());
    check(rt2 && rt2.year === 199, '續玩後再存讀正常');
    // 畸形志向/年表裁決
    const bad = JSON.parse(w.toSaveString());
    if (bad.agents[0]) {
      bad.agents[0].aspiration = 'bogus';
      bad.agents[0].lifeLog = [{ y: 'x', t: 5 }, [12, '正常條目'], null];
    }
    const badLoaded = World.deserialize(JSON.stringify(bad));
    check(badLoaded, '畸形志向存檔可載入');
    aspInvariant(badLoaded, '畸形志向裁決後');
  }
  console.log('Steam 批次 7 通過（志向推導/轉志冷卻/行動封頂/年表與逝者入史上限/人物頁資料/舊存檔推導與 round-trip）');
}

/* Steam 改版工程批次 8：新手引導＋天道手冊＋情境提示（純資料/函式）。
   引導/手冊/提示不進世界存檔：舊存檔載入年份/功德/人口/主角不變，
   存檔字串不含 guide/handbook 欄位；老玩家 prefs 視為已完成引導。 */
{
  const check = (cond, msg) => { if (!cond) { console.error('FAIL:', msg); process.exit(1); } };
  // 引導步驟完整性：6 步、key 唯一、標題/內文非空、drawer 指向存在分頁
  check(GUIDE_STEPS.length === 6, '引導 6 步');
  check(new Set(GUIDE_STEPS.map(s => s.key)).size === 6, '引導 key 唯一');
  check(GUIDE_STEPS.every(s => s.title && s.body && s.body.length >= 40),
    '引導每步有標題與實質內文');
  check(GUIDE_STEPS.every(s => s.drawer === null
    || DRAWER_PAGES.some(p => p.key === s.drawer)), '引導 drawer 指向存在分頁');
  check(GUIDE_STEPS[0].body.includes('天道') && GUIDE_STEPS.some(s => s.body.includes('靈雨'))
    && GUIDE_STEPS.some(s => s.body.includes('主角'))
    && GUIDE_STEPS[GUIDE_STEPS.length - 1].drawer === 'handbook',
    '引導涵蓋角色/靈雨干預/主角/手冊指引');
  // 手冊完整性：分類齊全、每類至少 2 條、條目欄位完整、cat 合法
  check(HANDBOOK_CATEGORIES.length === 6, '手冊 6 分類');
  check(HANDBOOK_ENTRIES.length >= 18, '手冊至少 18 條');
  for (const c of HANDBOOK_CATEGORIES)
    check(HANDBOOK_ENTRIES.filter(e => e.cat === c.key).length >= 2,
      '手冊分類「' + c.label + '」至少 2 條');
  check(HANDBOOK_ENTRIES.every(e => e.title && e.body && e.body.length >= 60
    && HANDBOOK_CATEGORIES.some(c => c.key === e.cat)), '手冊條目欄位完整且分類合法');
  check(new Set(HANDBOOK_ENTRIES.map(e => e.title)).size === HANDBOOK_ENTRIES.length,
    '手冊標題唯一');
  // 手冊關鍵系統覆蓋（與現行機制對應）
  const allText = HANDBOOK_ENTRIES.map(e => e.title + e.body).join('');
  for (const kw of ['境界', '金字塔', '宗門', '州郡', '物價', '業力', '主角',
    '量劫', '紀元', '志向', '靈雨', '功德', '妖族王庭', '坊市'])
    check(allText.includes(kw), '手冊涵蓋「' + kw + '」');
  // 手冊搜尋：空查詢=全部、關鍵字命中、分類過濾、多詞 AND、查無回空
  check(searchHandbook('').length === HANDBOOK_ENTRIES.length, '手冊空搜尋回全部');
  check(searchHandbook('量劫').length >= 1
    && searchHandbook('量劫').every(e => (e.title + e.body + e.kw).includes('量劫')),
    '手冊關鍵字搜尋命中且不誤報');
  check(searchHandbook('', 'heaven').every(e => e.cat === 'heaven')
    && searchHandbook('', 'heaven').length >= 2, '手冊分類過濾');
  check(searchHandbook('主角 聚寶仙盆').length >= 1
    && searchHandbook('主角 不存在詞彙xyz').length === 0, '手冊多關鍵字 AND');
  check(searchHandbook('', 'bogus-cat').length === HANDBOOK_ENTRIES.length,
    '手冊未知分類視為全部');
  // 情境提示：優先序（量劫預兆先）、已看不再出、無適用回 null
  check(HINT_DEFS.length === 5 && HINT_IDS.length === 5, '情境提示 5 條');
  check(hintForState({ calamityPhase: 'omen', sectCount: 3, merit: 200 }, {})
    === 'calamity-omen', '量劫預兆提示優先');
  check(hintForState({ sectCount: 1, merit: 10 }, {}) === 'first-sect',
    '首個宗門提示');
  check(hintForState({ merit: 40, hasProtagonist: false }, {}) === 'hero-ready'
    && hintForState({ merit: 200, hasProtagonist: true }, {}) === null,
    '主角提示依功德與是否已指定');
  check(hintForState({ sectCount: 1 }, { 'first-sect': true }) === null,
    '已看提示不再出現');
  check(hintForState({}, {}) === null && hintForState(null, null) === null,
    '無適用提示回 null 且不崩潰');
  // 引導狀態正規化：畸形裁決、未知 hint id 剔除
  check(normalizeGuideState(null).done === false
    && normalizeGuideState('bogus').done === false
    && normalizeGuideState({ done: 'yes' }).done === false, '引導狀態畸形裁決');
  const norm = normalizeGuideState({ done: true,
    hints: { 'first-sect': true, 'bogus-id': true, 'hero-ready': 'yes' } });
  check(norm.done === true && norm.hints['first-sect'] === true
    && !('bogus-id' in norm.hints) && !norm.hints['hero-ready'],
    '引導狀態只保留已知已看提示');
  // 老玩家預設：引導完成、提示全看過（不打擾續玩存檔）
  const vet = veteranGuideState();
  check(vet.done === true && HINT_IDS.every(id => vet.hints[id] === true),
    '老玩家引導完成且提示全看過');
  check(hintForState({ calamityPhase: 'omen', sectCount: 9, merit: 200,
    demonCourt: true, ascendedCount: 3 }, vet.hints) === null,
    '老玩家不再收到任何情境提示');
  // 抽屜新增手冊分頁（快捷鍵 7），設定移至 8
  check(DRAWER_PAGES.length === 8
    && DRAWER_PAGES.map(p => p.key).join(',')
      === 'overview,sect,people,folk,hero,log,handbook,settings',
    '抽屜八分頁含手冊（快捷鍵 1-8）');
  check(normalizeDrawerPage('handbook') === 'handbook', '手冊分頁正規化');
  // 舊存檔不變性：引導/手冊不進世界存檔，載入不改年份/功德/人口/主角
  {
    const w = new World('guide-legacy');
    for (let i = 0; i < 169; i++) w.tick();
    w.merit = 200;
    const popBefore = w.population();
    const saveStr = w.toSaveString();
    check(!saveStr.includes('"guide"') && !saveStr.includes('handbook')
      && !saveStr.includes('新手引導'), '世界存檔不含引導/手冊欄位');
    const loaded = World.deserialize(saveStr);
    check(loaded && loaded.year === 169 && loaded.merit === 200
      && loaded.population() === popBefore && loaded.basinOwner() === null,
      '舊存檔載入不改年份/功德/人口/主角（批次 8）');
    const rt = World.deserialize(loaded.toSaveString());
    check(rt && rt.year === 169 && rt.merit === 200
      && rt.population() === popBefore, '存檔 round-trip 不變（批次 8）');
    for (let i = 0; i < 30; i++) rt.tick();
    check(rt.year === 199 && rt.merit >= 0 && rt.merit <= 200,
      '續玩 30 年正常（批次 8）');
  }
  console.log('Steam 批次 8 通過（引導 6 步/手冊 ' + HANDBOOK_ENTRIES.length
    + ' 條 6 分類/搜尋/情境提示優先序與一次性/老玩家不打擾/舊存檔不變）');
}

console.log('ALL ASSERTIONS PASSED');
