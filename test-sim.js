'use strict';
/* Node 測試：node test-sim.js [年數] [種子] */
const { World, REALMS } = require('./game.js');

const years = Number(process.argv[2] || 2000);
const seed = process.argv[3] || 'test-seed';
const t0 = Date.now();
const world = new World(seed);
let cult500 = null;

console.log(`種子=${seed} 村莊=${world.villages.length} 初始人口=${world.population()} 資源=${JSON.stringify(world.resourceCounts())}`);
for (let y = 0; y < years; y++) {
  world.tick();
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
assert(world.sects.every(s => Number.isFinite(s.pills) && s.pills >= 0
  && Number.isFinite(s.artifacts) && s.artifacts >= 0), '各宗庫存無 NaN/負數');
assert(inv.pills < 100000 && inv.artifacts < 100000, '庫存總量未無限膨脹');
assert(world.supplyBonus >= 0 && world.supplyBonus <= 0.15, '供給加成在上限內');
assert(world.population() > 0 && Number.isFinite(world.population()), '人口正常');
assert(cur.every(n => Number.isFinite(n) && n >= 0), '境界人數無 NaN/負數');
assert(world.pool.every(n => Number.isFinite(n) && n >= 0), '弟子池無 NaN/負數');
console.log('ALL ASSERTIONS PASSED');
