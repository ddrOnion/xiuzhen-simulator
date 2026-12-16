'use strict';
/* Node 測試：node test-sim.js [年數] [種子] */
const { World, REALMS } = require('./game.js');

const years = Number(process.argv[2] || 2000);
const seed = process.argv[3] || 'test-seed';
const t0 = Date.now();
const world = new World(seed);

console.log(`種子=${seed} 村莊=${world.villages.length} 初始人口=${world.population()} 資源=${JSON.stringify(world.resourceCounts())}`);
for (let y = 0; y < years; y++) {
  world.tick();
  if ((y + 1) % 500 === 0) {
    const cur = world.realmCounts();
    console.log(`第${y + 1}年 人口=${world.population()} 修士=${world.livingCultivators().length} 宗門=${world.sects.length} 靈氣=${world.qi.toFixed(2)} 現存最高=${REALMS[Math.max(...world.livingCultivators().map(a => a.realm), 0)].name}`);
  }
}
console.log('\n境界        現存   歷代累計登臨');
REALMS.slice(1).forEach((r, i) => {
  console.log(`${r.name.padEnd(6, '　')} ${String(world.realmCounts()[i + 1]).padStart(6)} ${String(world.cumulative[i + 1]).padStart(10)}`);
});
console.log(`\n總覺醒=${world.totalAwakened} 總死亡（具名）=${world.totalDeaths} 耗時=${Date.now() - t0}ms`);
console.log('強者榜:', world.leaderboard(5).map(a => `${a.name}(${REALMS[a.realm].name},${a.age}歲)`).join(' '));

// 基本斷言
const assert = (cond, msg) => { if (!cond) { console.error('FAIL:', msg); process.exit(1); } };
assert(world.cumulative[2] > 0, '應有人築基');
assert(world.year === years, '年數正確');
assert(world.events.length > 0, '有大事記');
console.log('ALL ASSERTIONS PASSED');
