'use strict';
/* 修真大陸模擬器 — 天道視角
   純 vanilla JS，無建置步驟。模擬核心與 UI 分離，Node 可直接 require 做測試。 */

/* ============ 常數：修真界要素 ============ */
const W = 96, H = 64, TILE = 8;

const REALMS = [
  { name: '凡人',     life: 80,      years: 0,      rate: 0,    color: '#8a8a7a' },
  { name: '煉氣期',   life: 140,     years: 26,     rate: 0.74, color: '#7fb069' },
  { name: '築基期',   life: 280,     years: 62,     rate: 0.62, color: '#3ec6a7' },
  { name: '金丹期',   life: 600,     years: 145,    rate: 0.52, color: '#e9c46a' },
  { name: '元嬰期',   life: 1200,    years: 310,    rate: 0.44, color: '#f4a261' },
  { name: '化神期',   life: 2400,    years: 620,    rate: 0.37, color: '#e76f51' },
  { name: '煉虛期',   life: 4500,    years: 1150,   rate: 0.31, color: '#c77dff' },
  { name: '合體期',   life: 8500,    years: 2100,   rate: 0.26, color: '#9d4edd' },
  { name: '大乘期',   life: 16000,   years: 3700,   rate: 0.22, color: '#5a8dee' },
  { name: '渡劫期',   life: 32000,   years: 6200,   rate: 0.18, color: '#4361ee' },
  { name: '真仙',     life: 90000,   years: 10500,  rate: 0.15, color: '#4cc9f0' },
  { name: '金仙',     life: 220000,  years: 18500,  rate: 0.12, color: '#ffd60a' },
  { name: '太乙金仙', life: 550000,  years: 32000,  rate: 0.10, color: '#ffb703' },
  { name: '大羅金仙', life: 1400000, years: 54000,  rate: 0.08, color: '#fb8500' },
  { name: '準聖',     life: 4000000, years: 95000,  rate: 0.06, color: '#ff5d8f' },
  { name: '聖人',     life: 12000000,years: 160000, rate: 0.045,color: '#f72585' },
  { name: '混元聖人', life: Infinity,years: 0,      rate: 0,    color: '#ffffff' },
];
const TRIBULATION_FROM = 3; // 金丹起突破引天劫
/* 業力因果：善業（功德）/惡業（業障）雙軌累計，淨業力以 tanh 壓縮影響，
避免線性失控；上限封頂、逐年緩慢消散（修心/贖罪另加速）。 */
const KARMA_CAP = 999;
const KARMA_GOOD_LABEL = net => net>=120?'✨功德金光':net>=45?'🌟善業':net<=-110?'☠業障纏身':net<=-40?'🌑惡業':'';

const ROOT_ELEMENTS = ['金', '木', '水', '火', '土'];
const MUTANT_ELEMENTS = ['雷', '冰', '風', '暗', '光'];
const ROOT_GRADES = [
  { name: '雜靈根', mult: 0.55, weight: 46 },
  { name: '三靈根', mult: 0.85, weight: 27 },
  { name: '雙靈根', mult: 1.25, weight: 15 },
  { name: '地靈根', mult: 1.8,  weight: 7.5 },
  { name: '天靈根', mult: 2.7,  weight: 3.2 },
  { name: '變異靈根', mult: 2.3, weight: 1.25 },
  { name: '混沌靈根', mult: 4.2, weight: 0.05 },
];
const SPECIAL_BODIES = [
  { name: '先天道體', mult: 2.2 }, { name: '荒古聖體', mult: 2.6 },
  { name: '九陰之體', mult: 2.0 }, { name: '純陽之體', mult: 2.0 },
  { name: '劍骨', mult: 1.9 }, { name: '藥靈之體', mult: 1.7 },
  { name: '天生媚骨', mult: 1.5 }, { name: '厄難毒體', mult: 1.8 },
];

const TERRAINS = {
  ocean:    { name: '無垠海域', color: '#12456b', deep: '#0a2e3f' },
  lake:     { name: '靈湖',     color: '#2a7fa8' },
  beach:    { name: '海濱',     color: '#d9c48f' },
  plains:   { name: '平原',     color: '#7fae56' },
  forest:   { name: '古木林',   color: '#3d7a44' },
  bamboo:   { name: '竹海',     color: '#5da85f' },
  desert:   { name: '荒漠',     color: '#d9a960' },
  hill:     { name: '丘陵',     color: '#8f9a5b' },
  mountain: { name: '峻嶺',     color: '#7d7d84' },
  spiritMt: { name: '靈脈山',   color: '#4f8f7b' },
  snow:     { name: '雪山',     color: '#e8f0f2' },
  volcano:  { name: '火山',     color: '#8a4a3a' },
};

const RESOURCES = {
  spiritMine: { name: '靈石礦脈', icon: '◆', color: '#7df9ff', desc: '蘊藏靈石，宗門必爭之地' },
  herb:       { name: '靈草藥園', icon: '❀', color: '#a7f07a', desc: '靈草遍地，煉丹師的天堂' },
  spring:     { name: '靈泉',     icon: '◎', color: '#6ee7ff', desc: '泉水含靈氣，洗髓伐毛' },
  paradise:   { name: '洞天福地', icon: '✦', color: '#ffe98a', desc: '靈氣濃郁十倍，開宗立派之基' },
  secret:     { name: '秘境入口', icon: '🌀', color: '#c77dff', desc: '古修秘境，機緣與殺機並存' },
  beast:      { name: '妖獸巢穴', icon: '爪', color: '#ff8a5c', desc: '妖獸盤踞，內丹與材料之源' },
  ruin:       { name: '古修遺跡', icon: '碑', color: '#d8c9a3', desc: '上古修士洞府遺跡，藏有傳承' },
  treasure:   { name: '天材地寶', icon: '芝', color: '#ffb3d9', desc: '九葉靈芝、萬年參王之屬' },
  flame:      { name: '異火',     icon: '炎', color: '#ff6b35', desc: '天地異火，煉丹師夢寐以求' },
  swordTomb:  { name: '劍冢',     icon: '劍', color: '#cfd8dc', desc: '萬劍埋骨之地，劍修朝聖之所' },
  dragonVein: { name: '龍脈',     icon: '龍', color: '#ffd60a', desc: '大地龍脈匯聚，氣運所鍾' },
};

const SURNAMES = '李王張劉陳楊黃周吳徐孫胡朱高林何郭馬羅梁宋鄭謝韓唐馮于董蕭程曹袁鄧許傅沈曾彭呂蘇盧蔣蔡賈丁魏薛葉閻余潘杜戴夏鍾汪田任姜范方石姚譚廖鄒熊金陸郝孔白崔康毛邱秦江史顧侯邵孟龍萬段雷錢湯尹黎易常武莫賀賴龔文'.split('');
const GIVEN = ['青雲','長生','無極','子軒','若雪','天行','慕白','靈兒','玄機','清風','明月','劍心','紫霞','浩然','一塵','歸塵','問天','凌霄','扶搖','聽雨','望舒','懷瑾','景行','未央','長安','南柯','北冥','東籬','臨淵','觀海','聽濤','拾光','半夏','青黛','白芷','蒼朮','茯苓','當歸','遠志','重樓','雪見','景天','龍葵','紫萱','天河','菱紗','夢璃','紫英','屠蘇','晴雪','少恭','蘭生','襄鈴','紅玉','千觴','巽芳','白澤','青鸞','麒麟','鳳凰','玄武','朱雀','白虎','青龍','燭龍','應龍','貔貅','畢方','重明','九尾','塗山','青丘','杜若','蘼蕪','江離','秋蘭','木蘭','宿莽','申椒','菌桂','芙蓉','菡萏','芰荷','薜荔','女蘿','石蘭','杜衡','芳芷','幽蘭','空谷','孤峰','懸崖','深淵','幽谷','寒潭','碧落','黃泉','九霄','雲端','桃源','仙境','瑤池','蟠桃','玉膏','石髓','金液','玉液','瓊漿','甘露','醴泉','靈泉','弱水','冥河','忘川','三生','輪迴','因果','宿命','天命','氣運','功德','造化','天機','大道','天道','劍道','丹道','無為','無欲','無求','無爭','清虛','太虛','玄虛','靈虛','玉虛','碧虛','紫虛','青虛','白虛','金虛','銀虛','銅虛','鐵虛','錫虛'];
const VILLAGE_PRE = ['青石','白雲','臨江','望海','落霞','聽松','歸雁','寒山','碧水','金沙','玉泉','桃源','杏花','梨花','梅嶺','竹溪','楓林','蘆葦','漁港','鹽田','茶山','藥谷','劍門','丹陽','雲夢','洞庭','瀟湘','滄浪','汨羅','湘江','漢水','淮河','濟水','渭河','涇河','洛水','伊水','澗水','瀍水','穀水','洛邑','周南','召南','邶風','鄘風','衛風','王風','鄭風','齊風','魏風','唐風','秦風','陳風','檜風','曹風','豳風','小雅','大雅','周頌','魯頌','商頌','離騷','九歌','天問','九章','遠遊','卜居','漁父','九辯','招魂','大招','惜誓','招隱'];
const VILLAGE_SUF = ['鎮','村','城','港','集','坊','莊','寨','堡','原','澤','洲','灣','浦','津','渡','橋','驛','市','鄉','縣','郡','州','府'];
const SECT_PRE = ['青雲','天劍','丹霞','萬獸','玄天','太虛','凌霄','紫霄','碧霄','玉虛','碧遊','八景','兜率','廣寒','瑤池','五莊','火雲','首陽','崑崙','終南','華山','嵩山','泰山','衡山','恆山','峨眉','青城','武當','少林','蜀山','瓊華','天墉','幽都','酆都','冥府','天庭','雷部','斗部','星宿','無量','無邊','無上','無極','無始','無生','無為','清虛','靈虛','玉清','上清','太清','三清','四御','五老','六司','七元','八極','九曜','十都','百花','千秋','萬古','億年','兆載','京華','垓下','秭歸','穰侯','溝渠','澗溪','瀍洛','伊洛','渭涇','漢淮','江河','湖海','山川','日月','星辰','風雲','雷電','雨雪','冰霜','霧露','煙霞','虹霓','霓虹','彩虹','長虹','飛虹','垂虹','斷虹','殘虹','晚虹','朝虹','暮虹'];
const SECT_SUF = ['宗','門','派','教','谷','山','島','宮','殿','閣','樓','堂','院','寺','觀','庵','洞','府','莊','堡','城','寨','幫','會','盟'];
const SECT_COLORS=['#e9c46a','#3ec6a7','#5a8dee','#c77dff','#f4a261','#7fb069','#ff5d8f','#4cc9f0','#e76f51','#a7f07a','#ffd60a','#90caf9','#ce93d8','#80cbc4','#ffab91','#b39ddb'];
const PROFESSIONS=['煉丹師','煉器師','陣法師','符師','御獸師','靈植師'];
const DYNASTIES=['大夏','大周','大秦','大漢','大唐','大宋','大明','大燕','大楚','大齊','大魏','大晉'];
const DEATH_CAUSES={
  killed:{icon:'⚔',label:'被擊殺'},revenge:{icon:'🗡',label:'仇家尋仇'},
  assassination:{icon:'🌑',label:'暗殺'},war:{icon:'🏯',label:'宗門大戰'},
  tribulation:{icon:'⚡',label:'渡劫失敗'},lifespan:{icon:'🕯',label:'壽元耗盡'},
  sitting:{icon:'🧘',label:'坐化'},deviation:{icon:'🔥',label:'走火入魔/心魔'},
  secret:{icon:'🌀',label:'秘境隕落'},beast:{icon:'🐺',label:'妖獸/獸潮'},
  possession:{icon:'👻',label:'奪舍'},selfdetonate:{icon:'💥',label:'自爆兵解'},
  breakthrough:{icon:'🩸',label:'衝關反噬'},heaven:{icon:'🌩',label:'天道雷劫'},
  martyr:{icon:'💔',label:'殉情/相隨坐化'},
  unknown:{icon:'❓',label:'死因不明'},
};
const EVIL_SECTS = ['血煞教','合歡宗','萬毒門','幽冥教','天魔宗','屍傀宗','噬魂殿','血河派'];

/* 功法品階：黃<玄<地<天<仙；bonus 為藏經閣底蘊換算修煉加成的權重（總加成另有上限） */
const TECHNIQUE_GRADES = [
null,
{ name:'黃階', color:'#b8a888'},
{ name:'玄階', color:'#7fb069'},
{ name:'地階', color:'#5a8dee'},
{ name:'天階', color:'#c77dff'},
{ name:'仙階', color:'#ffd60a'},
];
const TECHNIQUE_NAMES = {
1:['青木訣','引氣訣','淬體功','小周天吐納法','鐵布衫','長春功','烈火掌','寒冰訣','厚土功','庚金劍訣'],
2:['玄水真訣','紫霞神功','太乙玄功','九轉玄功殘篇','大衍訣','青元劍訣','玄陰經','烈陽功','厚土載物訣','驚雷訣'],
3:['地煞真經','太玄經','九幽玄冥訣','大日如來經','玄天斬靈劍訣','五行輪轉功','太陰真經','太陽真經','山海經注','龍象般若功'],
4:['天罡真經','太上忘情錄','九天玄女經','大自在天魔經','誅仙劍訣','周天星辰訣','混元一氣功','天魔策','長生訣','戰神圖錄'],
5:['仙帝經','混沌真經','鴻蒙紫氣訣','太初仙經','造化玉牒殘篇','不滅仙經','飛仙訣','羽化仙經'],
};
const DEMON_SPECIES = ['赤焰虎王','九尾妖狐','碧水蛟王','玄甲龜王','雷翼鷹王','噬月狼王','青鱗蟒王','金翅大鵬','幽冥豹王','熔岩巨猿','寒冰鳳王','毒霧蛛后'];
const DEMON_TIERS = {3:'結丹大妖',4:'元嬰妖王',5:'化神妖皇',6:'煉虛妖尊',7:'合體妖聖'};
/* 妖族王庭・人妖勢力：王庭非恆存——強妖足夠才立庭，衰弱/無繼承者即崩解；
   人妖關係 -100（血戰）..100（互市親善）有界；所有戰力/經濟加成封頂。 */
const DEMON_COURT_MIN_KINGS=4;      // 立庭至少在世妖王數
const DEMON_COURT_MIN_TIER_SUM=16;  // 立庭妖王等階總和門檻
const DEMON_RELATION_MIN=-100,DEMON_RELATION_MAX=100;
const DEMON_HUMAN_ROLES={guest:'宗門客卿',rogue:'化形散修',spy:'潛伏細作',envoy:'妖族使者'};
/* 宗門飛地合理性：領地以山門連通主體為常態；遠距小碎片須有洞天/高品靈脈
   錨點並付補給維持費，否則逐年叛離/被吸收。戰爭割地只取與勝者接壤的
   連通塊，或以資源目標為核心的據點塊，不再散取遠方單格。 */
const ENCLAVE_ANCHOR_MIN=5;      // 遠距據點至少連通格數（資源戰核心塊）
const ENCLAVE_TINY=2,ENCLAVE_SMALL=6,ENCLAVE_FAR=8;
const BASIN_OPPORTUNITIES={
  technique:{name:'功法傳承',icon:'📜'},pill:{name:'丹藥靈果',icon:'💊'},
  beast:{name:'靈獸結緣',icon:'🐾'},partner:{name:'道侶緣分',icon:'💞'},
  secret:{name:'秘境線索',icon:'🌀'},refine:{name:'煉化靈石',icon:'💎'},
  seclusion:{name:'閉關悟道',icon:'🧘'}};
const BASIN_PERSONALITIES=['穩健','進取','求道','重情','趨利'];
const BASIN_INTERVENTIONS={
  gift:{name:'賜機緣',icon:'✨',cost:35,cooldown:20},
  trial:{name:'降考驗',icon:'⚔',cost:25,cooldown:25},
  guard:{name:'護道',icon:'🛡',cost:45,cooldown:40},
  enlighten:{name:'點化',icon:'☯',cost:30,cooldown:30},
  fortune:{name:'改運',icon:'🍀',cost:30,cooldown:30},
  guidance:{name:'傳音指引',icon:'🔮',cost:15,cooldown:10}};

/* 勢力邊緣（地圖渲染）：領地邊框偵測、斜紋規格、標籤避碰皆為純函數，
   不碰模擬狀態、不耗 RNG，Node 可直接測試；瀏覽器端只負責把結果畫到
   預渲染的 offscreen 圖層，領地未變動時不重繪。 */
const FACTION_HATCH_BY_RANK=[
  {spacing:12,lineWidth:2,fillAlpha:0.16,hatchAlpha:0.20}, // 小宗門：疏紋淡填
  {spacing:10,lineWidth:2,fillAlpha:0.19,hatchAlpha:0.26}, // 大宗門
  {spacing:8, lineWidth:2.2,fillAlpha:0.22,hatchAlpha:0.33}, // 聖地
  {spacing:6, lineWidth:2.4,fillAlpha:0.26,hatchAlpha:0.42}, // 道統：密紋濃填
];
function factionHatchSpec(rank){
  const r=Math.max(0,Math.min(3,Math.floor(rank)||0));
  return {...FACTION_HATCH_BY_RANK[r],rank:r};
}
/* ownerGrid: 長度 width*height，值為勢力 id（null/0/undefined=無主）。
   回傳每格與「不同勢力或無主」相鄰的邊段，座標為格單位（乘 TILE 即像素），
   dir 為該格的 N/E/S/W 邊。相鄰兩勢力之間雙方各有一段（各自上色）。 */
function territoryBorderSegments(ownerGrid,width,height){
  const segs=[];
  const at=(x,y)=>(x<0||y<0||x>=width||y>=height)?null:(ownerGrid[y*width+x]||null);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const owner=at(x,y);if(owner===null)continue;
    if(at(x,y-1)!==owner)segs.push({owner,x,y,dir:'N',x1:x,y1:y,x2:x+1,y2:y});
    if(at(x+1,y)!==owner)segs.push({owner,x,y,dir:'E',x1:x+1,y1:y,x2:x+1,y2:y+1});
    if(at(x,y+1)!==owner)segs.push({owner,x,y,dir:'S',x1:x,y1:y+1,x2:x+1,y2:y+1});
    if(at(x-1,y)!==owner)segs.push({owner,x,y,dir:'W',x1:x,y1:y,x2:x,y2:y+1});
  }
  return segs;
}
/* 單格內的 45° 斜紋線段（格內 0..1 座標），相位依全域格座標對齊，
   相鄰格的斜紋連續不斷；同輸入必同輸出（確定性）。 */
function hatchSegmentsForTile(x,y,spacing){
  const sp=spacing>0?spacing:0.5,phase=((x+y)%sp+sp)%sp,segs=[];
  for(let c=phase-sp;c<2;c+=sp){
    const pts=[];
    const push=(u,v)=>{if(u>=-1e-9&&u<=1+1e-9&&v>=-1e-9&&v<=1+1e-9)pts.push([Math.min(1,Math.max(0,u)),Math.min(1,Math.max(0,v))]);};
    push(c,0);push(c-1,1);push(0,c);push(1,c-1);
    const uniq=pts.filter((q,i)=>pts.findIndex(r=>Math.abs(r[0]-q[0])<1e-9&&Math.abs(r[1]-q[1])<1e-9)===i);
    if(uniq.length>=2)segs.push({x1:uniq[0][0],y1:uniq[0][1],x2:uniq[1][0],y2:uniq[1][1]});
  }
  return segs;
}
/* 標籤避碰：依 priority 由高至低貪婪接受不重疊（外擴 pad）的標籤盒，
   回傳接受的 id（依 priority 順序），至多 maxLabels 個。 */
function factionLabelLayout(items,maxLabels,pad){
  const limit=maxLabels===undefined?8:maxLabels,expand=pad===undefined?2:pad;
  const sorted=[...items].sort((a,b)=>(b.priority||0)-(a.priority||0));
  const accepted=[],boxes=[];
  for(const it of sorted){
    if(accepted.length>=limit)break;
    const box={x:it.x-expand,y:it.y-expand,w:it.w+expand*2,h:it.h+expand*2};
    if(boxes.some(b=>box.x<b.x+b.w&&box.x+box.w>b.x&&box.y<b.y+b.h&&box.y+box.h>b.y))continue;
    boxes.push(box);accepted.push(it.id);
  }
  return accepted;
}
/* 妖族王庭勢力範圍遮罩：以王庭所在地為圓心、radius 格為半徑的圓形勢力圈。 */
function demonCourtTerritoryMask(cx,cy,width,height,radius){
  const r=radius===undefined?5:radius,mask=new Array(width*height).fill(false);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const dx=x-cx,dy=y-cy;
    if(dx*dx+dy*dy<=r*r)mask[y*width+x]=true;
  }
  return mask;
}

/* ============ Steam 改版工程批次 1：地圖視角＋重大事件通知（純 UI） ============
   以下皆為純函式：不讀寫世界狀態、不進存檔。view={scale,ox,oy}，
   螢幕像素 = 世界像素*scale + (ox,oy)；世界像素範圍為 W*TILE × H*TILE。 */
const VIEW_SCALE_MIN=1,VIEW_SCALE_MAX=4;
function clampView(view,canvasW,canvasH,worldW,worldH){
  const scale=Math.max(VIEW_SCALE_MIN,Math.min(VIEW_SCALE_MAX,view.scale||1));
  const clampAxis=(o,canvas,world)=>{
    const span=world*scale;
    return span>=canvas?Math.max(canvas-span,Math.min(0,o)):(canvas-span)/2;
  };
  return {scale,ox:clampAxis(view.ox||0,canvasW,worldW),oy:clampAxis(view.oy||0,canvasH,worldH)};
}
function screenToWorld(view,px,py){
  return {x:(px-view.ox)/view.scale,y:(py-view.oy)/view.scale};
}
function zoomViewAt(view,px,py,factor,canvasW,canvasH,worldW,worldH){
  const scale=Math.max(VIEW_SCALE_MIN,Math.min(VIEW_SCALE_MAX,view.scale*factor));
  const w=screenToWorld(view,px,py); // 游標下的世界點縮放後仍在游標下
  return clampView({scale,ox:px-w.x*scale,oy:py-w.y*scale},canvasW,canvasH,worldW,worldH);
}
/* 重大事件橫幅判定：kind==='major' 且文字含關鍵詞才彈出，避免洗版。 */
const MAJOR_BANNER_KEYWORDS=['飛升','混元聖人','滅門','覆滅','量劫','立庭','改元','紀元','聖人'];
function isMajorBannerEvent(e){
  return !!e&&e.kind==='major'
    &&MAJOR_BANNER_KEYWORDS.some(k=>String(e.text||'').includes(k));
}

/* ============ Steam 改版工程批次 2：音效與 BGM（純函式部分） ============
   全部 WebAudio 程序合成，無外部音檔。以下為可測的純函式：
   五聲音階頻率、BGM 情緒判定、事件→音效對應、干預音高。 */
const PENTATONIC_MAJOR=[0,2,4,7,9];  // 宮商角徵羽
const PENTATONIC_MINOR=[0,3,5,7,10]; // 小調色彩（緊張情緒）
const BGM_ROOT_HZ=196; // G3
function pentatonicFreq(rootHz,scale,degree){
  const oct=Math.floor(degree/scale.length);
  const semi=scale[((degree%scale.length)+scale.length)%scale.length]+12*oct;
  return rootHz*Math.pow(2,semi/12);
}
/* BGM 情緒：量劫預兆/進行中，或近 30 年有重大戰爭事件 → 緊張。 */
function bgmMoodFor(state){
  if(!state)return 'calm';
  if(state.calamityPhase==='active'||state.calamityPhase==='omen')return 'tense';
  if(typeof state.yearsSinceWar==='number'&&state.yearsSinceWar<=30)return 'tense';
  return 'calm';
}
/* 重大事件文字 → 音效種類（優先序：雷聲 > 鐘聲 > 低鳴 > 琶音 > 提示）。 */
function sfxForEventText(text){
  const t=String(text||'');
  if(/量劫|天劫|渡劫|雷劫/.test(t))return 'thunder';
  if(/飛升|聖人/.test(t))return 'bell';
  if(/滅門|覆滅/.test(t))return 'doom';
  if(/秘境/.test(t))return 'secret';
  return 'banner';
}
const SFX_PRIORITY={thunder:5,bell:4,doom:3,secret:2,banner:1};
/* 天道干預施放音高（Hz）：靈雨低潤、天劫高亢，其餘居中。 */
const INTERVENTION_PITCH={rain:392,secret:587.33,chance:523.25,revival:440,tribulation:783.99};

/* ============ Steam 改版工程批次 3：世界預演・史前史（純函式部分） ============
   新局先快跑 N 年讓世界有過去（宗門興衰、仇怨、編年史），玩家再接手。
   以下純函式不讀寫世界狀態（prehistorySummary 只讀），供 UI 與測試共用。 */
const PREHISTORY_OPTIONS=[0,300,600,1000];
const PREHISTORY_DEFAULT=300;
function normalizePrehistoryYears(v){
  const n=Number(v);
  return PREHISTORY_OPTIONS.includes(n)?n:PREHISTORY_DEFAULT;
}
/* 預演進度階段文案：依完成比例換句。 */
function prehistoryStageLabel(frac){
  if(frac<0.15)return '天地初開，凡人聚落星羅棋布…';
  if(frac<0.4)return '靈根覺醒，第一批修士踏上仙途…';
  if(frac<0.7)return '宗門林立，正魔兩道劃分勢力…';
  if(frac<0.95)return '王朝更替，世家與妖族各據一方…';
  return '天下格局初定，史官開卷…';
}
/* 史官開卷摘要：預演結束（或任何時點）彙整世界現況成一條大事記文字。
   只讀 world，不改狀態；欄位缺失時安全降級（舊存檔/測試替身皆可）。 */
function prehistorySummary(world,years){
  const sects=(world&&world.sects)||[];
  const agents=((world&&world.agents)||[]).filter(a=>a&&a.alive);
  const top=agents.slice().sort((a,b)=>(b.realm||0)-(a.realm||0)
    ||(b.progress||0)-(a.progress||0))[0]||null;
  const ascended=(world&&world.stats&&Number.isFinite(world.stats.ascensions))
    ?world.stats.ascensions:((world&&world.ascended)||[]).length;
  const epochName=(world&&world.epoch&&world.epoch.name)||null;
  const capitalId=world&&world.towns?world.towns.capitalId:null;
  const capital=capitalId!=null
    ?((world.villages||[]).find(v=>v.id===capitalId)||null):null;
  const parts=['📜 史官開卷：天地已運轉 '+years+' 年，'
    +'現存宗門 '+sects.length+' 座'];
  if(top)parts.push('天下最強者為'+top.name+'（'
    +(REALMS[top.realm]?REALMS[top.realm].name:'境界不明')+'）');
  parts.push('歷代飛升 '+ascended+' 人');
  if(epochName)parts.push('今屬'+epochName);
  if(world&&Array.isArray(world.regions)&&world.regions.length)
    parts.push('天下分'+world.regions.length+'州');
  if(capital)parts.push('王都'+capital.name);
  if(world&&world.dynasty&&world.dynasty.name)parts.push(world.dynasty.name+'當國');
  return parts.join('，')+'。天道接手此界，後事如何，且看干預。';
}
/* 預演接手整理：功德重置為滿值 200，讓玩家起點一致（不繼承預演期累積/耗損）。
   主角維持未選（預演不指定，basin 本就無主）。回傳是否為有效世界。 */
function settlePrehistory(world,years){
  if(!world)return false;
  world.merit=200;
  if(typeof world.log==='function')world.log(prehistorySummary(world,years),'major');
  return true;
}

/* ============ Steam 改版工程批次 4：UX 外殼一級/二級分層（純函式部分） ============
   一級常駐：核心統計、地圖、底部操作、主角卡、事件 ticker。
   二級抽屜：統計表藏於右側圖示欄分頁。以下為可測純函式。 */
const DRAWER_PAGES=[
  {key:'overview',icon:'📊',label:'總覽'},
  {key:'sect',icon:'🏯',label:'宗門'},
  {key:'people',icon:'👥',label:'人物'},
  {key:'folk',icon:'🏙',label:'凡人'},
  {key:'hero',icon:'⭐',label:'主角'},
  {key:'log',icon:'📜',label:'大事記'},
  {key:'handbook',icon:'📖',label:'手冊'},
  {key:'settings',icon:'⚙',label:'設定'},
];
function normalizeDrawerPage(v){
  return DRAWER_PAGES.some(p=>p.key===v)?v:null;
}
/* 事件 ticker 文字截斷：超過上限以省略號收尾（依字元數，中文安全）。 */
function truncateEventText(text,max){
  const t=String(text||'');
  const limit=(typeof max==='number'&&max>0)?Math.floor(max):48;
  return t.length>limit?t.slice(0,limit-1)+'…':t;
}
/* ticker 取最近 n 條事件（新→舊），欄位正規化供渲染。 */
function tickerEvents(events,n){
  const list=Array.isArray(events)?events:[];
  const count=(typeof n==='number'&&n>0)?Math.floor(n):3;
  return list.slice(-count).reverse().map(e=>({
    year:e&&typeof e.year==='number'?e.year:0,
    kind:e&&['major','good','bad'].includes(e.kind)?e.kind:'normal',
    text:truncateEventText(e&&e.text,52),
  }));
}

/* ============ Steam 改版工程批次 8：新手引導＋天道手冊（純資料/函式） ============
   體驗層：首次啟動可跳過的非阻塞引導卡、天道手冊（遊戲內百科，
   二級抽屜）、新系統首次出現時的一次性情境提示。全部為純資料與
   純函式，不碰模擬狀態、不耗世界 RNG；完成/跳過/已看提示只存
   UI prefs（localStorage 獨立 key），不進世界存檔——舊存檔的年份/
   功德/人口/主角完全不受影響。手冊內容依現行機制撰寫（數值與
   程式常數一致），不新增任何玩法。 */
const GUIDE_STEPS=[
  {key:'welcome',icon:'☯',title:'你是天道',
   body:'這片大陸會自己運轉：凡人覺醒靈根、修士開宗立派、正魔交戰、妖族立庭。你不操作任何角色，而是俯瞰天下，在關鍵時刻以「天道功德」降下干預——或什麼都不做，看命運自行演化。',
   drawer:null},
  {key:'awaken',icon:'🌱',title:'看凡人覺醒',
   body:'地圖上的亮點是修士，境界越高光芒越盛；凡人聚落會不斷有人覺醒靈根（雜靈根最常見，天靈根、混沌靈根萬中無一）。左下角事件流與📜大事記記錄天下第一次與重大變故，點開可搜尋編年史。',
   drawer:'log'},
  {key:'intervene',icon:'🌧',title:'天道干預與功德',
   body:'底部五個干預消耗功德（上限 200，每年回復 2，里程碑與飛升另有回饋）：🌧降下靈雨 30（靈氣上升、凡人批量覺醒）、🌀開啟秘境 50、✨賜下機緣 40、🌿靈氣復甦 80、⚡降下天劫 60。賞善罰惡時成本會自動打折。先別急著花——看懂局勢再出手。',
   drawer:null},
  {key:'hero',icon:'⭐',title:'指定主角，或看宗門興衰',
   body:'想親自護道一人：點左下角⭐主角卡，選一位凡人認主「聚寶仙盆」（40 功德），他將覺醒五行雜靈根、修煉速度 ×4，你還能賜機緣、護道、點化。也可以不指定——強者自會開宗立派，宗門領地以斜紋勢力範圍呈現在地圖上。',
   drawer:'hero'},
  {key:'controls',icon:'⏩',title:'時間與二級介面',
   body:'左下控制時間：暫停、1×/5×/20×、推進一年。右側圖示欄是二級介面（快捷鍵 1–8）：總覽、宗門、人物、凡人、主角、大事記、手冊、設定——統計表都藏在那裡，一級畫面只留地圖與最要緊的事。地圖可滾輪縮放、拖曳平移，🗺按鈕切換勢力/州界圖層。',
   drawer:null},
  {key:'handbook',icon:'📖',title:'天道手冊',
   body:'境界金字塔、宗門品階、州郡物價、業力因果、紀元量劫……所有系統都在📖天道手冊裡，隨時可查（快捷鍵 7），也能在手冊裡重播這份引導。現在，靜觀其變，或降下第一場靈雨吧。',
   drawer:'handbook'},
];
/* 手冊分類（順序即分頁順序） */
const HANDBOOK_CATEGORIES=[
  {key:'intro',icon:'☯',label:'入門'},
  {key:'cultivation',icon:'🧘',label:'修煉'},
  {key:'sect',icon:'🏯',label:'宗門勢力'},
  {key:'world',icon:'🗺',label:'天下'},
  {key:'people',icon:'👥',label:'人物'},
  {key:'heaven',icon:'⚡',label:'天道'},
];
/* 手冊條目：cat 對應分類、kw 為搜尋關鍵字（標題/內文亦可搜）。
   內文數值皆依現行常數：功德上限 200/年回 2、干預成本、主角 40
   功德×4、州 12–20、貨價 0.4–3.5 倍、套利價差 1.75 等。 */
const HANDBOOK_ENTRIES=[
  {cat:'intro',icon:'☯',title:'你的角色：天道',kw:'天道 角色 目標 玩法 功德',
   body:'你不扮演任何修士，而是天道本身。世界每一年自行演化：凡人出生與覺醒、修士修煉突破、宗門擴張交戰、王朝與坊市興衰。你唯一的主動手段是消耗「天道功德」干預（上限 200，每年回復 2；天下第一次里程碑、飛升、誅惡另有回饋），以及指定一位主角親自護道。沒有勝負條件——看一個修真文明能走到哪一步，就是玩法。'},
  {cat:'intro',icon:'🖥',title:'介面與操作',kw:'介面 操作 快捷鍵 速度 圖層 縮放 全螢幕 存檔 種子',
   body:'一級畫面：頂欄核心統計（紀年/人口/修士/靈氣/量劫/功德）、地圖、左下主角卡與事件流、底部時間與干預。右側圖示欄為二級抽屜（快捷鍵 1–8：總覽/宗門/人物/凡人/主角/大事記/手冊/設定），統計表都在抽屜裡。時間可暫停、1×/5×/20×、推進一年；地圖滾輪縮放、拖曳平移、雙擊放大，🗺切換勢力/州界圖層，⛶全螢幕。世界每 25 年自動存檔、重新整理自動續玩；⚙設定可換種子重塑天地（新世界預設先預演 300 年史前史）、複製分享連結、調整通知與音訊。'},
  {cat:'cultivation',icon:'🪜',title:'境界天梯與金字塔',kw:'境界 煉氣 築基 金丹 元嬰 化神 渡劫 飛升 混元 金字塔 突破 天劫',
   body:'凡人→煉氣→築基→金丹→元嬰→化神→煉虛→合體→大乘→渡劫→真仙→金仙→太乙金仙→大羅金仙→準聖→聖人→混元聖人。低境界人數龐大、高境界鳳毛麟角，形成金字塔：無名弟子以聚合層計入底座，具名修士逐人模擬。境界越高壽元越長（煉氣 140 年、金丹 600 年、化神 2400 年……），突破所需歲月也越久；金丹起突破引天劫，渡劫期以上方有資格引動飛升天劫，飛升者入上界（仍可能降仙緣、托夢，甚至隕落傳回噩耗）。📊總覽的境界天梯可看現存與歷代累計。'},
  {cat:'cultivation',icon:'🌱',title:'靈根、體質與覺醒',kw:'靈根 覺醒 天靈根 混沌 雜靈根 體質 氣運之子',
   body:'凡人覺醒時依權重得靈根：雜靈根最常見（約 46%），三靈根、雙靈根次之，地靈根、天靈根稀有，變異靈根（雷/冰/風/暗/光）與混沌靈根（約 0.05%）萬中無一；靈根品階決定修煉速度倍率（雜靈根 0.55× 至混沌靈根 4.2×），五行屬性受所在州稟賦輕微影響。少數人另具特殊體質（先天道體、荒古聖體等）再加倍率。偶有「氣運之子」降生，氣運遠超常人，是時代的主角候選。靈氣越濃、民生越好，覺醒與突破越容易。'},
  {cat:'cultivation',icon:'🧘',title:'道心、心魔與閉關',kw:'道心 心魔 閉關 瓶頸 悟道 頓悟',
   body:'具名修士有道心與瓶頸（皆 0–100）：瓶頸鬱結拖慢衝關，道心堅定則突破與渡劫較順；衝關時可能引發心魔劫。修士會自行閉關悟道（最長 30 年必出關，閉關修煉較快），頓悟可消瓶頸。👥人物抽屜「閉關悟道」列閉關中修士與道心榜；點任一修士可開人物頁看其道心/瓶頸。'},
  {cat:'cultivation',icon:'📜',title:'功法傳承',kw:'功法 藏經閣 黃階 玄階 地階 天階 仙階 鎮宗 失傳',
   body:'功法分黃<玄<地<天<仙五階，宗門藏經閣底蘊越深、鎮宗功法品階越高，弟子修煉越快（加成有上限）。功法來自秘境、遺跡、飛升傳承與州地傾向；宗門覆滅時功法可能失傳或化作遺落玉簡待有緣人。🏯宗門抽屜「功法傳承」可查各宗底蘊與鎮宗功法。'},
  {cat:'sect',icon:'🏯',title:'宗門、品階與領地',kw:'宗門 品階 小宗門 大宗門 聖地 道統 領地 勢力 護宗大陣 滅門 分裂',
   body:'強者開宗立派，宗門招收弟子、擴張領地（地圖斜紋勢力範圍，紋越密品階越高，旗幟為山門）、爭奪靈脈與資源，也會結盟、結仇、宣戰、滅門或內鬥分裂。依綜合實力分小宗門→大宗門→聖地→道統（魔道對應小魔門→大魔宗→魔道聖地→魔道至尊，同陣營道統至多一席，晉升/跌落有遲滯帶不年年跳動）。護宗大陣最高 Lv.10，護山門亦減災。遠距飛地需有洞天/高品靈脈錨點，否則逐年叛離。點🏯宗門榜或地圖領地可高亮該勢力。'},
  {cat:'sect',icon:'🐉',title:'靈脈洞天與建築',kw:'靈脈 洞天福地 龍脈 藥園 煉丹房 藏經閣 演武場 聚靈陣 資源戰',
   body:'天下靈脈分下品至龍脈五階，靈氣 0–100，開採衰減、休養恢復，約每 120 年靈氣潮汐復甦一批；無龍脈時最佳靈脈山可能喚醒龍脈。洞天福地可開發建築：藥園、煉丹房、藏經閣、演武場、聚靈陣（各 Lv.0–5），提升丹藥產出、修煉與戰力（皆封頂）。宗門為靈脈洞天發動資源戰是常態。'},
  {cat:'sect',icon:'🐺',title:'妖族與王庭',kw:'妖王 妖族 王庭 妖皇 化形 護宗靈獸 獸潮 人妖關係',
   body:'妖獸巢穴孕育妖王（結丹大妖至合體妖聖），妖王盤踞領地、積蓄靈石，偶發獸潮衝擊城鎮。強妖足夠多時立「妖族王庭」：妖皇統諸侯，威望隨實力起伏，衰弱即崩解；部分妖王化形為人（客卿/散修/細作/使者），或被宗門收服為護宗靈獸。人妖關係 -100（血戰）至 100（互市親善），影響獸潮與商路安全。地圖紫紅虛線為王庭勢力。'},
  {cat:'sect',icon:'🤝',title:'恩怨、同盟與大比秘境',kw:'恩怨 結仇 同盟 追殺令 宗門大比 秘境 氣運之子',
   body:'修士與宗門之間會結仇、同盟、背盟、聯姻、賠償，血仇可下追殺令，宿怨能引爆宗門大戰。每 50 年一屆宗門大比，年輕天驕揚名（👥天驕榜）；秘境不定期開啟（或由天道花 50 功德開啟），入內者得機緣、法寶、丹藥與功法玉簡，也可能隕落其中。🏯宗門抽屜「恩怨錄/風雲際會」可查。'},
  {cat:'world',icon:'🗺',title:'州郡劃分',kw:'州郡 州界 州性格 州府 特產 靈氣稟賦',
   body:'大陸劃為 12–20 州，由種子與地形確定性生成：每州有性格（如劍修、丹修、御獸、散修商會）、靈氣稟賦、偏好靈根屬性與功法傾向、特產貨物；州府隨城鎮興衰遷移，主導宗門依領地判定。🗺圖層切到「州界」看淡色填色與州名，懸停地圖看所屬州；🏙凡人抽屜「州郡劃分」列各州詳情。州稟賦只輕微偏靈根屬性分布，不改變境界金字塔。'},
  {cat:'world',icon:'📈',title:'坊市經濟與各州物價',kw:'坊市 經濟 物價 供需 商隊 套利 靈石 丹藥 法寶 糧食',
   body:'八種貨物（靈草/丹藥/法寶/礦材/糧食/符籙/妖丹/靈石）各州供需定價，價格為平常價 0.4–3.5 倍：特產州貨賤、缺貨州貨貴，戰亂/獸潮/饑荒/量劫/天時會推高戰備與民生貨價。價差達 1.75 倍時商隊沿商路套利搬運（真實轉移庫存與靈石、零和封頂），價差隨之收窄。宗門收入依山門州貨價結算（倍率夾界、總量約中性）。🏯宗門抽屜「坊市經濟」看八貨均價、富宗榜與逐州貴賤。'},
  {cat:'world',icon:'🏙',title:'凡人城鎮與民生',kw:'城鎮 郡縣 王都 民生 民怨 糧倉 王朝 書院 科舉 香火 鏢局 工坊 水利',
   body:'30 處聚落依人口分村莊→鎮→縣城→郡城，王都唯一（最大郡城定都/遷都），王朝國力隨歲月漂移更替。每處有民生/民怨/糧倉（0–100）：民生好則人口成長、弟子流入多；饑荒與民變有封頂損失。凡人自建水利/義倉/醫館/驛路、書院（每 3 年科舉）、廟宇香火（正道得供奉、魔道淫祠聚願力）、鏢局商路（至多 24 條）與百工工坊，效應皆小幅封頂。🏙凡人抽屜可查天下大城與民怨沸騰之地。'},
  {cat:'world',icon:'🌦',title:'天時四季與災害',kw:'天時 四季 旱災 洪澇 蝗災 疫病 豐年 災年',
   body:'天下天時在風調雨順/四季如常/久旱/霪雨/嚴寒/酷暑間遲滯轉換（不年年跳動），效應依北境/南疆/西陲/東陲/中原分區放大：旱傷北方、澇傷南方。旱澇蝗疫單次人口損失封頂 1.5%，護宗大陣、職業與凡人設施合計減災封頂 55%。豐年糧倉漸實、弟子流入微增。🏙凡人抽屜「天時四季」列分區與近十年災害。'},
  {cat:'people',icon:'👥',title:'人物頁、志向與性格',kw:'人物頁 志向 求道 求財 復仇 護族 奪寶 揚名 性格 釘選 生平年表',
   body:'煉氣以上具名修士各有一志向：求道☯/求財💰/復仇🗡/護族🏮/奪寶✦/揚名🏆，依道心、業力、氣運、仇怨、道侶兒女等際遇推導，際遇大變時可能轉志（有遲滯與冷卻，不逐年翻覆）。築基以上每年約 18% 依志向自主行動（求道閉關、求財隨商隊、復仇磨劍……效果小幅封頂）。點強者榜/天驕榜任一修士開人物頁：志向性格、師承道侶兒女、仇怨連結、生平年表（上限 40 筆）；可釘選追蹤（上限 12 人，存 UI 偏好不進世界存檔）。逝者入史保留志向與享年。'},
  {cat:'people',icon:'💞',title:'道侶、世家與師徒',kw:'道侶 兒女 世家 師徒 掌門 長老會 凝聚力 傳承',
   body:'修士結道侶（大比相識、秘境共患難、師門聯姻等途徑）、生兒女（境界越高越難孕育、子嗣天賦越好），累世成修真世家（小族→修真世家→名門世家→聖族）。師徒傳承：師尊親傳弟子有上限、傳功加成封頂 +6%；宗門內政有掌門、長老會（至多 5 人）、凝聚力與門規，掌門飛升/隕落時繼承爭議由內政裁決。👥人物抽屜可查世家榜、著名道侶、名師榜與掌門長老。'},
  {cat:'people',icon:'☯',title:'業力因果',kw:'業力 善業 惡業 功德榜 因果報應 天劫 飛升',
   body:'每位修士累計善業與惡業（雙軌、封頂、逐年緩慢消散）：行善積功德、作惡結業障。淨業力影響突破、渡劫與飛升（功德圓滿飛升順，業障纏身天門難開），也影響天道干預成本——賜機緣優先積善者且打折，天劫優先劈惡業滔天者且打折，誅惡另有功德回饋。👥人物抽屜「業力榜」看功德榜與惡業榜；頂欄總覽有天道平衡（善-惡業）。'},
  {cat:'heaven',icon:'🌧',title:'五大天道干預',kw:'干預 靈雨 秘境 機緣 靈氣復甦 天劫 成本 功德',
   body:'底部五鈕（成本依因果打折，鈕上即時顯示）：🌧降下靈雨 30——靈氣 +0.3，5–35 歲凡人約一成當場覺醒，量劫預兆期可延緩爆發，香火鼎盛時更便宜。🌀開啟秘境 50——16 名修士入上古秘境爭機緣（有隕落風險）。✨賜下機緣 40——優先積善者，靈根蛻變混沌天靈根並得特殊體質。🌿靈氣復甦 80——靈氣 +0.55、靈脈齊鳴，量劫預兆期削弱乃至化解、進行中可提前平息。⚡降下天劫 60——劈惡業最重者（無則最強者），誅惡回饋 25 功德，倖存者業障大減、修為精進。'},
  {cat:'heaven',icon:'⭐',title:'主角與聚寶仙盆',kw:'主角 聚寶仙盆 認主 靈石 煉化 機緣傾向 護道 點化 改運',
   body:'⭐主角抽屜選一位凡人認主聚寶仙盆（40 功德）：覺醒五行雜靈根、修煉速度 ×4（地圖金圈標示），直到隕落或飛升才能另選傳人。仙盆每年生 1 枚下品靈石、每存 10 枚多生 1 枚（上限 100）；煉化 30 枚增本境 25% 修為、瓶頸 -10，修為滿立即衝關（仍有隕落風險）；存量達 60 枚後每年 8% 引強者奪走 30 枚。主角預設依性情/氣運/業力/道心與你設定的機緣傾向自行選機緣（功法/丹藥/靈獸/道侶/秘境/煉化/閉關），可關閉改手動。另有六種主角干預（賜機緣 35/降考驗 25/護道 45/點化 30/改運 30/傳音指引 15，皆有冷卻）。'},
  {cat:'heaven',icon:'☄',title:'紀元與天地量劫',kw:'紀元 史官編年 里程碑 量劫 預兆 靈氣衰退 魔道崛起 獸潮 正魔大戰',
   body:'史官依靈氣、王庭、正魔勢力、王朝、坊市判定天下紀元（靈氣盛世/末法寒冬/妖族鼎盛/正道昌隆/魔焰滔天/凡塵盛世/群雄並起），更替有遲滯（一般至少 60 年）；「天下第一次」里程碑（首個宗門、首位金丹、首個道統、首位飛升……）各給一次性功德。天地量劫四種（靈氣衰退/魔道崛起/獸潮大爆發/正魔大戰加劇）先有預兆期：🌧靈雨延緩、🌿靈氣復甦削弱乃至化解；爆發後死亡與衝突上升、靈氣下降，🌿可提前平息。📊總覽看紀元編年與量劫狀態，頂欄量劫欄即時警示。'},
];
/* 情境提示：新系統首次出現時的一次性非阻塞提示。
   hintForState(state,seen) 為純函式：state 為世界摘要、seen 為已看
   id 集合（物件），回傳第一個適用且未看的提示 id，否則 null。
   順序即優先序：量劫預兆最要緊（有應對窗口），其餘依出現時機。 */
const HINT_DEFS=[
  {id:'calamity-omen',icon:'☄',text:'天地量劫預兆已現！預兆期降🌧靈雨可延緩爆發，🌿靈氣復甦可削弱乃至化解（📊總覽看量劫狀態）。'},
  {id:'first-sect',icon:'🏯',text:'首個宗門已立！地圖斜紋是宗門勢力範圍，🏯宗門抽屜看品階、領地與弟子。'},
  {id:'hero-ready',icon:'⭐',text:'功德已夠指定主角（40）：點左下⭐主角卡，選一位凡人認主聚寶仙盆親自護道——或繼續俯瞰天下。'},
  {id:'demon-court',icon:'🐺',text:'妖族王庭已立！紫紅虛線是王庭勢力，🏯宗門抽屜「妖族王庭」看妖皇諸侯與人妖關係。'},
  {id:'first-ascension',icon:'🌌',text:'首位飛升者破空而去！📊總覽「飛升上界」看飛升榜，上界仙人偶爾降仙緣回饋下界。'},
];
const HINT_IDS=HINT_DEFS.map(h=>h.id);
function hintForState(state,seen){
  const s=state||{},done=seen||{};
  const applicable={
    'calamity-omen':s.calamityPhase==='omen',
    'first-sect':(s.sectCount||0)>0,
    'hero-ready':(s.merit||0)>=40&&!s.hasProtagonist,
    'demon-court':!!s.demonCourt,
    'first-ascension':(s.ascendedCount||0)>0,
  };
  for(const h of HINT_DEFS)
    if(applicable[h.id]&&!done[h.id])return h.id;
  return null;
}
/* 引導/提示狀態正規化：畸形輸入一律安全裁決，不崩潰。
   回傳 {done:boolean,hints:{id:true}}，hints 只保留已知 id。 */
function normalizeGuideState(v){
  const out={done:false,hints:{}};
  if(!v||typeof v!=='object')return out;
  out.done=v.done===true;
  if(v.hints&&typeof v.hints==='object')
    for(const id of HINT_IDS)if(v.hints[id]===true)out.hints[id]=true;
  return out;
}
/* 老玩家預設：批次 8 前已有 UI prefs 者視為已完成引導、提示全看過，
   不打擾續玩存檔；全新玩家（無 prefs）才從引導開始。 */
function veteranGuideState(){
  const hints={};for(const id of HINT_IDS)hints[id]=true;
  return {done:true,hints};
}
/* 手冊搜尋（純函式）：query 空白分隔多關鍵字 AND 比對標題/內文/kw，
   cat 指定分類（null/未知=全部）。回傳符合條目陣列（原順序）。 */
function searchHandbook(query,cat){
  const terms=String(query||'').trim().toLowerCase().split(/\s+/).filter(Boolean);
  const catOk=HANDBOOK_CATEGORIES.some(c=>c.key===cat)?cat:null;
  return HANDBOOK_ENTRIES.filter(e=>{
    if(catOk&&e.cat!==catOk)return false;
    if(!terms.length)return true;
    const hay=(e.title+' '+e.body+' '+(e.kw||'')).toLowerCase();
    return terms.every(t=>hay.includes(t));
  });
}

/* ============ Steam 改版工程批次 5：區域層・州郡劃分（純函式部分） ============
   大陸劃為 12–20 州：州界/州名/性格/靈氣稟賦只由種子＋地形（＋聚落位置）
   確定性推導，不耗世界 RNG、不寫入存檔——舊存檔載入即得完整區域層，
   存檔 round-trip 與續玩多年後州界皆不漂移。州府/特產/人口/修士/主導
   宗門則由 regionPanelData() 依即時狀態計算（州府可隨城鎮興衰遷移）。
   耦合有界：州稟賦只偏靈根「屬性」分布（品階權重不動，金字塔不變），
   宗門功法名依山門所在州傾向加權（單次 RNG，不改功法品階分布）。 */
const REGION_MIN=12,REGION_MAX=20;
const REGION_ROOT_BIAS=0.35;      // 偏好屬性權重 1.35（20%→約 25%）
const REGION_ROOT_BIAS_CAP=0.40;  // 屬性權重加成硬上限
const REGION_COLORS=['#e9c46a','#3ec6a7','#5a8dee','#c77dff','#f4a261','#7fb069',
  '#ff5d8f','#4cc9f0','#e76f51','#a7f07a','#ffd60a','#90caf9','#ce93d8','#80cbc4',
  '#ffab91','#b39ddb','#81d4fa','#dce775','#ff8a65','#a1887f'];
const MAP_LAYER_MODES=['faction','region','both','off'];
function normalizeMapLayerMode(v){return MAP_LAYER_MODES.includes(v)?v:'faction';}
function nextMapLayerMode(v){
  const i=MAP_LAYER_MODES.indexOf(normalizeMapLayerMode(v));
  return MAP_LAYER_MODES[(i+1)%MAP_LAYER_MODES.length];
}
function regionCountForLand(landTiles){
  return Math.max(REGION_MIN,Math.min(REGION_MAX,Math.round((landTiles||0)/190)));
}
/* 州性格 → 功法傾向名池（皆為 TECHNIQUE_NAMES 既有功法，依品階） */
const REGION_TECHNIQUE_POOLS={
  '劍修':{1:['庚金劍訣'],2:['青元劍訣'],3:['玄天斬靈劍訣'],4:['誅仙劍訣'],5:['飛仙訣']},
  '體修':{1:['淬體功','鐵布衫'],2:['九轉玄功殘篇'],3:['龍象般若功'],4:['戰神圖錄'],5:['不滅仙經']},
  '丹修':{1:['長春功','青木訣'],2:['紫霞神功'],3:['太玄經'],4:['長生訣'],5:['造化玉牒殘篇']},
  '毒蠱':{1:['青木訣'],2:['玄陰經'],3:['九幽玄冥訣'],4:['天魔策','大自在天魔經'],5:['混沌真經']},
  '散修商會':{1:['引氣訣','小周天吐納法'],2:['大衍訣'],3:['五行輪轉功'],4:['周天星辰訣'],5:['太初仙經']},
  '御獸':{1:['青木訣'],2:['太乙玄功'],3:['山海經注'],4:['天罡真經'],5:['鴻蒙紫氣訣']},
  '陣修':{1:['厚土功'],2:['厚土載物訣'],3:['五行輪轉功'],4:['周天星辰訣'],5:['造化玉牒殘篇']},
  '水修':{1:['寒冰訣'],2:['玄水真訣'],3:['太陰真經'],4:['太上忘情錄'],5:['羽化仙經']},
  '火修':{1:['烈火掌'],2:['烈陽功'],3:['太陽真經','大日如來經'],4:['混元一氣功'],5:['仙帝經']},
  '木修':{1:['青木訣','長春功'],2:['太乙玄功'],3:['山海經注'],4:['長生訣'],5:['鴻蒙紫氣訣']},
};
/* 州名池：依性格種類選名（同種子確定性、同世界不重名） */
const REGION_NAME_POOLS={
  north:['朔北州','寒嶺州','雪原州','北冥州','燕山州'],
  south:['南疆州','瘴澤州','嶺南州','炎州','百越州'],
  eastCoast:['東海州','滄海州','望海州','瀛海州','蓬萊州'],
  westCoast:['西海州','歸雁州','鹽海州','臨淵州'],
  coast:['海濱州','潮汐州','漁鹽州','觀海州'],
  desert:['西漠州','流沙州','瀚海州','玉門州'],
  volcano:['炎山州','地火州','赤嶺州','熔火州'],
  mountain:['群嶺州','劍嶺州','雲嶺州','青冥州','崑山州'],
  forest:['古木州','青林州','藥谷州','竹海州','蒼梧州'],
  water:['雲夢州','洞庭州','澤國州','臨江州','瀟湘州'],
  central:['中州','河洛州','沃野州','冀原州','豫州'],
  plains:['沃野州','糧倉州','青原州','豐原州','平原州'],
  hill:['青丘州','陵原州','丘山州','岡原州'],
  northland:['北地州','邊塞州','朔方州','雁門州'],
  southland:['南嶺州','炎南州','衡陽州','蒼南州'],
  eastland:['東原州','青州','徐州','海岱州'],
  westland:['西原州','雍州','梁州','隴西州'],
  generic:['青州','冀州','兗州','徐州','揚州','荊州','豫州','梁州','雍州','并州','幽州','交州'],
};

/* ============ Steam 改版工程批次 6：真實經濟・物價供需（純函式部分） ============
   八種實體貨物各州供需與價格：供給來自州地形/特產資源、宗門庫存與
   建築、聚落工坊與糧倉；需求來自弟子/人口/民怨；戰亂、獸潮、饑荒、
   量劫以州級衝擊推高戰備與民生貨價，天時推高糧價。價格為「平常價
   倍數」夾界 0.4–3.5、逐年向供需目標平滑靠攏（確定性雜湊微擾，
   不耗世界 RNG）。商隊沿既有商路（不足時補相鄰州）套利搬運：貨物
   存量、宗門丹藥/法寶/妖丹庫存、糧倉與靈石皆真實轉移且零和封頂，
   價差隨之收窄。回饋宗門收入只換掉既有 priceIndex 乘數（夾界），
   總量約中性；priceIndex 改為舊目標與八貨均價的混合，不雙重計價。 */
const GOODS=[
  {key:'herb',       name:'靈草',icon:'❀',base:0.4,unit:'捆',war:0.50},
  {key:'pills',      name:'丹藥',icon:'💊',base:0.9,unit:'枚',war:0.95},
  {key:'artifacts',  name:'法寶',icon:'⚔',base:2.4,unit:'件',war:0.70},
  {key:'ore',        name:'礦材',icon:'⛏',base:0.7,unit:'車',war:0.35},
  {key:'grain',      name:'糧食',icon:'🌾',base:0.6,unit:'石',war:0.85},
  {key:'talisman',   name:'符籙',icon:'🧧',base:1.1,unit:'張',war:0.80},
  {key:'demonCore',  name:'妖丹',icon:'🔮',base:1.8,unit:'枚',war:-0.20},
  {key:'spiritStone',name:'靈石',icon:'◆',base:1.0,unit:'枚',war:0.25},
];
const GOOD_KEYS=GOODS.map(g=>g.key);
const ECON_PRICE_MIN=0.4,ECON_PRICE_MAX=3.5; // 各州貨價倍數夾界
const ECON_ARB_GAP=1.75;        // 套利觸發價差（含運費門檻）
const ECON_ARB_YEAR_CAP=5;     // 每年套利趟次上限（防洗版/防抽乾）
const ECON_LOG_COOLDOWN=24;     // 物價大事記冷卻（年）
const ECON_SHOCK_MAX=60;        // 州級衝擊上限（與坊市 shock 同量級）
/* 州性格 → 貨物供給稟賦倍率（未列者 1）：特產州貨賤、缺貨州貨貴 */
const ECON_KIND_SUPPLY={
  forest:{herb:1.55,pills:1.25,demonCore:1.15},
  south:{herb:1.4,pills:1.2,demonCore:1.3,talisman:1.1},
  mountain:{ore:1.55,artifacts:1.25,spiritStone:1.3,talisman:1.1},
  volcano:{ore:1.5,artifacts:1.35,pills:1.15},
  north:{demonCore:1.35,artifacts:1.1,grain:0.72,herb:0.78},
  northland:{demonCore:1.2,grain:0.85},
  desert:{ore:1.3,talisman:1.2,grain:0.55,herb:0.6},
  plains:{grain:1.5,herb:1.1},
  central:{grain:1.4,talisman:1.2,pills:1.1},
  water:{grain:1.35,herb:1.15},
  eastCoast:{talisman:1.25,artifacts:1.15,spiritStone:1.15},
  westCoast:{talisman:1.15,grain:1.1},
  coast:{talisman:1.15,artifacts:1.1},
  hill:{ore:1.25,demonCore:1.1},
  southland:{herb:1.2,grain:1.15},
  eastland:{grain:1.15,talisman:1.1},
  westland:{ore:1.15,grain:0.9},
};
function econClampPrice(v){
  return Number.isFinite(v)
    ?Math.max(ECON_PRICE_MIN,Math.min(ECON_PRICE_MAX,v)):1;
}

/* 宗門品階：依綜合實力分（sectRankScore）晉升/跌落。
   晉升門檻與跌落門檻相差 8 分形成遲滯帶，邊界宗門不會年年跳動；
   道統（魔道至尊）同陣營至多一席，挑戰者須實力明顯超越現任者方能易主。 */
const SECT_RANKS = [
  { name:'小宗門', evilName:'小魔門',   icon:'🌱', color:'#9db0a8' },
  { name:'大宗門', evilName:'大魔宗',   icon:'🏯', color:'#3ec6a7' },
  { name:'聖地',   evilName:'魔道聖地', icon:'✨', color:'#c77dff' },
  { name:'道統',   evilName:'魔道至尊', icon:'👑', color:'#ffd60a' },
];
const SECT_RANK_UP   = [0, 64, 94, 112]; // 晉升門檻：大宗門/聖地/道統
const SECT_RANK_DOWN = [0, 56, 86, 104]; // 跌落門檻（遲滯帶）
const ARRAY_MAX = 10; // 護宗大陣等級上限
/* 道侶兒女：結緣途徑、生育率（境界越高越難孕育、子嗣天賦越好）、世家品階 */
const PARTNER_ORIGINS=['宗門大比相識','秘境共患難','救命之恩','師門聯姻','青梅竹馬','江湖偶遇','同門日久生情'];
const FERTILITY_BY_REALM=[0,0.013,0.009,0.007,0.0045,0.0025,0.0014,0.0008,0.0005,0.00032,0.0002,0.00013,0.00009,0.00006,0.00004,0.00003,0.00002];
const CLAN_TIERS=[{name:'小族',icon:'🌿',score:0},{name:'修真世家',icon:'🏮',score:45},{name:'名門世家',icon:'🏯',score:120},{name:'聖族',icon:'👑',score:240}];
/* 師徒傳承與宗門內政：每位師尊親傳弟子有上限（依境界 4/6/8），
   長老會至多 5 人，凝聚力/門規/內鬥張力皆 0..100 有界；
   師徒加成封頂，避免與雙修/功法/丹藥疊加失控。 */
const MAX_ELDERS = 5;
const MAX_SECTS_SPLIT = 36; // 內鬥分裂後宗門總數上限（防無限分裂）
const MASTER_BONUS_CAP = 0.06; // 師尊傳功修煉加成封頂 +6%
const MASTER_ORIGINS=['同宗長老收徒','散修拜師','血脈傳承','天才爭搶','救命之恩拜師','掌門親傳'];
/* 閉關悟道・道心心魔・瓶頸突破：道心/瓶頸皆 0..100 有界；
   閉關有硬上限年數必出關；所有加成/懲罰封頂且小幅，不動搖金字塔。 */
const DAO_HEART_DEFAULT = 55;      // 道心預設（舊存檔依業力推導）
const SECLUSION_MAX_YEARS = 30;    // 閉關硬上限：到期必出關，死亡/飛升即清除
const SECLUSION_RATE_BONUS = 0.18; // 閉關修煉加成封頂 +18%
const BOTTLENECK_PENALTY_CAP = 0.12; // 瓶頸衝關懲罰封頂 -12%
const BOTTLENECK_BONUS_CAP = 0.04;   // 瓶頸全消衝關加成封頂 +4%
const DAO_HEART_BREAK_CAP = 0.05;    // 道心衝關加成/懲罰封頂 ±5%
const DAO_HEART_TRIB_CAP = 0.10;     // 道心天劫減免/加重封頂 ±10%
const HEART_DEMON_P_CAP = 0.16;      // 衝關心魔劫機率封頂
/* 個人命運・志向（Steam 批次 7，規格 §12.4）：具名修士（煉氣以上）各有
   一志向，依既有欄位（道心/業力/氣運/仇怨/道侶兒女/職業/境界）確定性
   推導，不耗世界 RNG；舊存檔缺欄位載入時推導，不破存檔格式。轉志需
   分數明顯超越現志（遲滯）且過冷卻期，不逐年翻覆。自主行動效果小幅
   封頂、只動既有數值（修為/瓶頸/道心/業力/宗門財富/仇恨強度），
   不新增經濟來源總量、不動境界金字塔。 */
const ASPIRATIONS={
  dao:{label:'求道',icon:'☯',desc:'閉關悟道，志在長生'},
  wealth:{label:'求財',icon:'💰',desc:'坊市商隊，積攢靈石'},
  revenge:{label:'復仇',icon:'🗡',desc:'血仇未報，磨劍尋仇'},
  family:{label:'護族',icon:'🏮',desc:'守護道侶兒女與宗門'},
  treasure:{label:'奪寶',icon:'✦',desc:'秘境探索，爭奪機緣'},
  fame:{label:'揚名',icon:'🏆',desc:'挑戰比武，名揚天下'}};
const ASPIRATION_KEYS=Object.keys(ASPIRATIONS);
const ASPIRATION_SHIFT_COOLDOWN=12;   // 轉志冷卻（年）；血仇強烈時縮短
const ASPIRATION_SHIFT_MARGIN=2.2;    // 遲滯：新志分數須明顯超越現志
const LIFE_LOG_CAP=40;                // 個人生平年表上限（筆）
const FALLEN_CAP=50;                  // 逝者入史（隕落榜）上限
const ASPIRATION_ACTION_P=0.18;       // 每年自主行動機率（築基以上具名修士）
/* 洞天福地・靈脈經營・宗門資源戰：靈脈五階（龍脈為五階），靈氣 0..100
   開採衰減、休養恢復；洞天建築五類各 Lv.0..5，總量受洞天福地數封頂；
   所有修煉/招收/戰力加成皆小幅封頂，不動搖境界金字塔。 */
const VEIN_GRADES=[null,
  {name:'下品靈脈',icon:'脈',power:1},{name:'中品靈脈',icon:'脈',power:2.2},
  {name:'上品靈脈',icon:'脈',power:4.2},{name:'極品靈脈',icon:'脈',power:7.5},
  {name:'龍脈',icon:'龍',power:13}];
const VEIN_QI_MAX=100;
const BUILDING_TYPES={
  herbGarden:{name:'藥園',icon:'❀',desc:'靈植師培育靈草，丹藥產出提升'},
  alchemyRoom:{name:'煉丹房',icon:'⚗',desc:'煉丹師開爐煉丹，丹藥產出與供給提升'},
  library:{name:'藏經閣',icon:'📜',desc:'功法典籍匯聚，修煉與傳承底蘊提升'},
  arena:{name:'演武場',icon:'⚔',desc:'弟子切磋演武，大比與宗門戰力提升'},
  spiritArray:{name:'聚靈陣',icon:'☯',desc:'聚攏天地靈氣，靈脈恢復與護宗大陣供養提升'},
};
const BUILDING_KEYS=Object.keys(BUILDING_TYPES);
const BUILDING_MAX=5; // 每類建築等級上限
/* 靈脈復甦・龍脈現世：約每 120 年逢靈氣潮汐高點觸發一次復甦，
   枯竭/無主靈脈回升、新靈脈於靈脈山/峻嶺/丘陵新生（總量封頂，
   約新世界量級，不無限增殖）；天下無龍脈時於最佳靈脈山喚醒一條。
   舊存檔載入時靈脈明顯偏低（<70）以座標雜湊確定性補種至 92 處
   （不耗 RNG），並保證至少一處極品靈脈山作為龍脈喚醒候選。 */
const VEIN_REVIVAL_PERIOD=120;      // 復甦週期（年）
const VEIN_TOTAL_CAP=155;           // 天下靈脈總量上限（約新世界量級）
const VEIN_MIGRATION_THRESHOLD=70;  // 舊存檔補種門檻
const VEIN_MIGRATION_TARGET=92;     // 舊存檔補種目標量級

/* 天下紀元・史官編年：只讀既有欄位判定時代（靈氣 qi、王庭威望、
   正魔宗門 sectRankScore 占比、王朝國力 dynasty.prosperity、坊市與量劫），
   不回饋任何模擬加成，僅里程碑給少量一次性天道功德（總量見下）。
   遲滯：每 10 年評估、候選連續 3 次成立且現紀元已滿 60 年才更替；
   量劫爆發/首個道統誕生可例外提前，但現紀元至少滿 20 年。 */
const EPOCH_KINDS={
  spirit:{name:'靈氣盛世',icon:'🌿'},
  winter:{name:'末法寒冬',icon:'❄'},
  demon:{name:'妖族鼎盛',icon:'🐺'},
  righteous:{name:'正道昌隆',icon:'☯'},
  evil:{name:'魔焰滔天',icon:'☠'},
  mortal:{name:'凡塵盛世',icon:'🏮'},
  heroes:{name:'群雄並起',icon:'🏯'},
};
const EPOCH_MIN_YEARS=60;          // 紀元最短存續（一般更替）
const EPOCH_EXCEPTION_MIN_YEARS=20;// 重大事件例外提前的下限（有界）
const EPOCH_EVAL_INTERVAL=10;      // 每 10 年評估一次候選
const EPOCH_STREAK_NEEDED=3;       // 候選連續成立評估次數
const EPOCH_HISTORY_CAP=24;
/* 里程碑（天下第一次）：每項只觸發一次；功德總量 185，單項 5–30，
   受既有功德上限 200 約束。修士破萬/凡人破百萬依現有量級
   （初始人口約 13–15 萬、2000 年修士約 5 萬/人口約 160 萬）選定。 */
const MILESTONE_DEFS=[
  {key:'firstSect',name:'首個宗門',merit:5},
  {key:'realm3',name:'首位金丹',merit:5},
  {key:'realm4',name:'首位元嬰',merit:8},
  {key:'realm5',name:'首位化神',merit:12},
  {key:'realm7',name:'首位合體',merit:20},
  {key:'realm9',name:'首位渡劫',merit:30},
  {key:'holy',name:'首個聖地',merit:15},
  {key:'daotong',name:'首個道統',merit:25},
  {key:'ascension',name:'首位飛升者',merit:30},
  {key:'demonCourt',name:'妖族王庭首度建立',merit:15},
  {key:'cultivators10k',name:'修士總數破萬',merit:10},
  {key:'population1m',name:'凡人人口破百萬',merit:10},
];

/* 凡人城鎮・郡縣民生：30 處聚落依人口分五階（村莊→鎮→縣城→郡城，
王都唯一、由最大郡城定都/遷都），每處有民生/民怨/糧倉（皆 0–100
有界）。民生目標由王朝國力、坊市繁榮、轄地宗門正邪與護宗大陣、
糧倉、擁擠度與量劫共同決定；回饋皆小幅封頂：人口成長倍率
0.945–1.038（民生 60 中性）、聚合弟子流入倍率 0.96–1.06、王朝國力年漂移 ±0.0024，
不動搖境界金字塔。饑荒/民變單次人口損失封頂 1.5%/2%，皆有冷卻。 */
const TOWN_TIERS=[
{name:'村莊',icon:'🏡',pop:0},{name:'鎮',icon:'🏮',pop:6000},
{name:'縣城',icon:'🏯',pop:15000},{name:'郡城',icon:'🌆',pop:35000},
{name:'王都',icon:'👑',pop:60000}];
const TOWN_WELFARE_MIN=5,TOWN_WELFARE_MAX=98;
const TOWN_AWAKEN_MIN=0.96,TOWN_AWAKEN_MAX=1.06; // 民生對弟子流入倍率封頂

/* 天時四季・旱澇蝗疫：天下天時由濕度/溫度兩個潛在指數（-1..1，
   向靈氣潮汐與紀元決定的目標緩慢漂移）判定，入門檻嚴於退出門檻
   （遲滯），且候選須連續成立 3 年、現天時已滿 6 年才轉換，避免
   年年跳動。年度效應依聚落分區（北境/南疆/西陲/東陲/中原）暴露
   倍率放大/縮小，旱傷北方、澇傷南方，不全圖一刀切。回饋皆封頂：
   豐年糧倉年 +0.9（分區 0.9–1.1 倍）、民生 +0.12、弟子流入
   ×1.02；災年流入最低 ×0.985，與城鎮民生倍率相乘後再夾
   0.95–1.08，不疊加失控。災害（旱/澇/蝗/疫）單次人口損失
   嚴格封頂 1.5%，每聚落災後冷卻 12 年；護宗大陣/靈植師/煉丹師
   減災合計封頂 55%。判定全用確定性雜湊，不耗 RNG。 */
const CLIMATE_KINDS={
  fair:   {name:'風調雨順',icon:'🌾',granary:0.9, welfare:0.12, unrest:-0.25,awaken:1.02,
    desc:'四季分明、雨水適中，田疇豐稔、倉廩漸實'},
  normal: {name:'四季如常',icon:'🍃',granary:0.15,welfare:0.03, unrest:-0.05,awaken:1,
    desc:'天時平平，百姓按時耕作、收成中平'},
  drought:{name:'久旱少雨',icon:'☀', granary:-0.9,welfare:-0.16,unrest:0.15, awaken:0.99,
    desc:'赤地千里、井泉漸涸，北方糧倉首當其衝'},
  rain:   {name:'霪雨連綿',icon:'🌧',granary:-0.7,welfare:-0.14,unrest:0.13, awaken:0.99,
    desc:'淫雨霏霏、江河暴漲，南方低地屢受水患'},
  cold:   {name:'嚴寒霜雪',icon:'❄', granary:-0.65,welfare:-0.17,unrest:0.11, awaken:0.985,
    desc:'朔風凜冽、霜雪早降，北境秋收大減'},
  heat:   {name:'酷暑炎炎',icon:'🌡',granary:-0.7,welfare:-0.15,unrest:0.14, awaken:0.99,
    desc:'烈日如焚、暑氣逼人，疫病與蝗蟲易生'},
};
const CLIMATE_MIN_YEARS=6;        // 天時最短存續（遲滯）
const CLIMATE_STREAK_NEEDED=3;    // 候選連續成立年數
const CLIMATE_HISTORY_CAP=24;
const CLIMATE_RECENT_CAP=40;      // 近期災害紀錄上限（面板只顯示近十年）
const CLIMATE_MAX_LOSS_FRAC=0.015;// 單次災害人口損失封頂 1.5%
const CLIMATE_MITIGATION_CAP=0.55;// 大陣/職業減災合計封頂
const CLIMATE_AWAKEN_MIN=0.985,CLIMATE_AWAKEN_MAX=1.02; // 天時對弟子流入倍率封頂
const CLIMATE_REGIONS={
  north:  {name:'北境',exp:{fair:0.95,normal:1,drought:1.35,rain:0.65,cold:1.4, heat:0.7}},
  south:  {name:'南疆',exp:{fair:1.05,normal:1,drought:0.65,rain:1.35,cold:0.55,heat:1.3}},
  west:   {name:'西陲',exp:{fair:0.9, normal:1,drought:1.2, rain:0.8, cold:1.15,heat:1.15}},
  east:   {name:'東陲',exp:{fair:1.05,normal:1,drought:0.85,rain:1.2, cold:0.9, heat:0.95}},
  central:{name:'中原',exp:{fair:1.1, normal:1,drought:1,   rain:1,   cold:1,   heat:1}},
};
const CLIMATE_DISASTERS={
  drought:{name:'旱災',icon:'🌵',stat:'climateDroughts',loss:[0.002,0.006],
    granary:-10,welfare:-2.2,unrest:4},
  flood:  {name:'洪澇',icon:'🌊',stat:'climateFloods',  loss:[0.003,0.009],
    granary:-8, welfare:-2.8,unrest:4},
  locust: {name:'蝗災',icon:'🦗',stat:'climateLocusts', loss:[0.001,0.004],
    granary:-12,welfare:-1.8,unrest:3},
  plague: {name:'疫病',icon:'🦠',stat:'climatePlagues', loss:[0.004,0.013],
    granary:-3, welfare:-3.2,unrest:5},
};

/* 郡縣水利・義倉醫館：凡人自建四類基礎設施（水利/義倉/醫館/驛路，
   各 Lv.0–5），目標等級由城鎮階級、王朝國力、坊市、民生與轄地
   正邪決定，興建/衰敗皆緩慢且有冷卻（確定性雜湊，不耗 RNG）。
   效應皆封頂：民生目標加成合計至多 +1.25；減災貢獻至多 15%，與
   宗門減災合計仍夾 55%；義倉 Lv.2+ 可開倉解饑荒（消耗 1 級）。
   重災可能損毀對應設施 1 級，災後需重建——凡人不再只是被動受災。 */
const INFRA_KINDS={
  water:  {name:'水利',icon:'💧',desc:'堤壩渠道，引水灌溉、防旱防澇'},
  reserve:{name:'義倉',icon:'🍚',desc:'鄉里積穀，荒年開倉賑濟'},
  clinic: {name:'醫館',icon:'🌿',desc:'郎中藥鋪，防疫治病'},
  road:   {name:'驛路',icon:'🛤',desc:'驛站商路，通商傳訊、運糧運藥'},
};
const INFRA_MAX=5;
const INFRA_MITIGATION_CAP=0.15; // 凡人設施減災貢獻封頂
const INFRA_WELFARE_CAP=1.25;       // 設施對民生目標加成封頂

/* 書院科舉・人才流動：每聚落書院 Lv.0–5（目標由階級/國力/坊市/
   民生/驛路/轄地正邪決定，王都額外興學；興建/荒廢緩慢且有冷卻，
   確定性雜湊不耗 RNG），官員質素與貪腐皆 0–100 有界。每 3 年
   科舉一次（年份整除判定）：應試人數隨書院/人口/驛路，狀元僅
   質素卓異或每十屆寫入大事記，不刷屏。效應皆封頂：官員對民生
   目標至多 +0.9、貪腐至多 -0.7；書院對弟子流入倍率
   0.995–1.015，與民生/天時相乘後仍夾既有 0.95–1.08 合併上限；
   士子遊學遷徙每 9 年至多一次、封頂 120 人；貪腐案有 18 年
   冷卻，爆發後清廉回升（負回饋）。 */
const ACADEMY_MAX=5;
const EXAM_PERIOD=3;               // 科舉週期（年）
const EXAM_WELFARE_CAP=0.9;        // 官員質素對民生目標加成封頂
const EXAM_AWAKEN_MIN=0.995,EXAM_AWAKEN_MAX=1.015; // 書院對弟子流入倍率封頂

/* 香火信仰・願力神祇：每聚落廟宇 Lv.0–5 與香火 0–100（目標由
   階級/民生/書院/國力/轄地正邪/紀元決定，災後祈福使香火上升；
   興建/荒廢緩慢且有冷卻，確定性雜湊不耗 RNG）。正道受香火
   供奉得聲望與善業，魔道淫祠聚願力（宗門 wishPower 0–600、
   逐年衰減）換靈石供奉，但結惡業並招正道討伐。效應皆封頂：
   民生目標至多 +0.6（淫祠至多 -0.5）、民怨年緩解至多 -0.028、
   弟子流入倍率 0.995–1.012（合併仍夾 0.95–1.08）、減災貢獻
   至多 5%（合計仍夾 55%）、靈雨干預成本至多 -20%。顯靈與
   淫祠禍亂皆有長冷卻，不刷屏。 */
const TEMPLE_MAX=5;
const FAITH_WELFARE_CAP=0.6;       // 香火對民生目標加成封頂
const FAITH_AWAKEN_MIN=0.995,FAITH_AWAKEN_MAX=1.012; // 香火對弟子流入倍率封頂
const FAITH_WISH_CAP=600;          // 宗門願力池封頂
const FAITH_MITIGATION_CAP=0.05;   // 廟宇護城減災貢獻封頂

/* 商隊鏢局・天下商路：每聚落鏢局 Lv.0–5（目標由階級/驛路/坊市/
   民生/貪腐/轄地正邪決定，正道扶持護鏢、魔道勒索劫鏢；興建/
   荒廢緩慢且有冷卻，確定性雜湊不耗 RNG），天下商路至多 24 條
   連結聚落（依階級/距離確定性派生，舊存檔默默補齊），每條有
   繁榮 0–100（向階級/坊市/民生/驛路目標漂移）與安全 0–100
   （即時派生：驛路/鏢局/民生/民怨/轄地正邪/天時災年/人妖關係/
   坊市衝擊/距離）。商隊往來成功助兩端民生/糧倉（糧倉低時賑糧
   價值更高）與坊市繁榮，偶攜奇貨（靈藥/法寶材料）益宗門；被劫
   只損貨物靈石（封頂、鏢局等級降損失），不傷人口。正道護鏢剿匪
   得聲望善業，魔道/妖族劫鏢結惡業、人妖關係受損。效應皆封頂：
   民生目標至多 +0.5、弟子流入倍率 0.997–1.010（合併仍夾
   0.95–1.08）、單趟貨值至多 600 靈石、被劫率夾 2%–40%。
   大事記僅首支商隊/重大劫案/剿匪/賑糧/奇貨，皆有冷卻。 */
const ESCORT_MAX=5;
const TRADE_ROUTE_CAP=24;          // 天下商路上限
const TRADE_WELFARE_CAP=0.5;       // 商路對民生目標加成封頂
const TRADE_AWAKEN_MIN=0.997,TRADE_AWAKEN_MAX=1.010; // 商路對弟子流入倍率封頂
const TRADE_CARGO_CAP=600;         // 單趟商隊貨值封頂（靈石）
const TRADE_ROB_MIN=0.02,TRADE_ROB_MAX=0.40; // 被劫率夾界

/* 百工工坊・礦冶農桑：每聚落工坊 Lv.0–5（礦冶/織造/農具/百工，
   目標由階級/坊市/驛路/商路繁榮/民生/貪腐/轄地正邪決定，正道
   護工匠、訂農具，魔道強徵兵器、工坊凋零；興建/荒廢緩慢且有
   冷卻，確定性雜湊不耗 RNG），百工產出 0–100 即時派生（工坊/
   階級/驛路/商路繁榮/天時/民生）。農具推廣助糧倉民生，名匠
   誕生偶益正道宗門，礦難/工坊走水損工坊等級與糧倉（醫館/鏢局
   減災，正道賑濟得聲望善業、魔道坐視結惡業），魔道強徵兵器
   得小利積民怨結惡業；皆不傷人口。效應皆封頂：民生目標至多
   +0.4（魔道轄地至多 -0.3）、弟子流入倍率 0.997–1.010（合併
   仍夾 0.95–1.08）、宗門所得皆小量封頂。大事記僅重大興建/
   高級荒廢/名匠/礦難走水，農具推廣與強徵兵器有全域冷卻。 */
const WORKSHOP_MAX=5;
const CRAFT_WELFARE_CAP=0.4;       // 百工對民生目標加成封頂
const CRAFT_AWAKEN_MIN=0.997,CRAFT_AWAKEN_MAX=1.010; // 百工對弟子流入倍率封頂

/* 存檔格式版本：舊版/損壞存檔一律安全忽略，不崩潰 */
const SAVE_VERSION = 1;
const TILE_TYPE_KEYS = Object.keys(TERRAINS);   // 地形壓縮編碼（存檔用）
const RESOURCE_KEYS = Object.keys(RESOURCES);   // 資源壓縮編碼（存檔用）
/* 天地量劫種類：預兆期可由天道干預應對，進行中死亡/衝突上升、靈氣下降 */
const CALAMITY_KINDS = {
  qiDecline:  { icon:'🌑', name:'靈氣衰退',     desc:'天地靈氣枯竭，覺醒與突破愈發艱難' },
  demonRise:  { icon:'☠', name:'魔道崛起',     desc:'魔道氣焰大漲，暗殺與衝突頻仍，正道承壓' },
  beastSurge: { icon:'🐺', name:'獸潮大爆發',   desc:'妖獸躁動，獸潮頻仍，凡人城鎮告急' },
  greatWar:   { icon:'🏯', name:'正魔大戰加劇', desc:'正魔兩道全面開戰，宗門血戰不休' },
};

/* ============ 隨機數（種子化） ============ */
function hashSeed(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function mulberry32(a){const f=function(){a|=0;a=a+0x6D2B79F5|0;f.state=a;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};f.state=a|0;return f} // f.state 為可序列化 RNG 狀態（存檔續玩用）

/* ============ 世界生成 ============ */
function makeNoise(rng, gw, gh){
  const g=[];for(let i=0;i<gw*gh;i++)g.push(rng());
  return (x,y)=>{
    const fx=x/W*(gw-1), fy=y/H*(gh-1);
    const x0=Math.floor(fx), y0=Math.floor(fy), tx=fx-x0, ty=fy-y0;
    const sx=tx*tx*(3-2*tx), sy=ty*ty*(3-2*ty);
    const v=(xx,yy)=>g[Math.min(gh-1,yy)*gw+Math.min(gw-1,xx)];
    return v(x0,y0)*(1-sx)*(1-sy)+v(x0+1,y0)*sx*(1-sy)+v(x0,y0+1)*(1-sx)*sy+v(x0+1,y0+1)*sx*sy;
  };
}
function fbm(rng){const n1=makeNoise(rng,7,5),n2=makeNoise(rng,14,10),n3=makeNoise(rng,28,19);
  return (x,y)=>n1(x,y)*0.55+n2(x,y)*0.3+n3(x,y)*0.15;}

class World{
  constructor(seed){
    this.seed=String(seed);
    this.rng=mulberry32(hashSeed(this.seed));
    this.year=0; this.qi=1.0; this.qiTrend=0; this.merit=60;
    this.tiles=[]; this.villages=[]; this.agents=[]; this.sects=[];
    this.regions=null; this._regionGrid=null; // 州郡劃分（確定性推導，不入存檔）
    this.events=[]; this.nextId=1; this.nextSectId=1;
    this.cumulative=REALMS.map(()=>0);   // 歷代累計登臨各境界人數
    this.totalAwakened=0; this.totalDeaths=0;
    this.pool=REALMS.map(()=>0); // 聚合層：無名弟子（煉氣/築基/金丹），形成金字塔底座
    this.dynasty={name:this.pick(DYNASTIES),since:0,prosperity:1};
    this.maxTerritory=0;
    this.supplyBonus=0;               // 全天下丹藥/法寶供給對聚合弟子突破率的加成（有上限）
    this.lastTournament=null;         // 最近一屆宗門大比名次
    this.lastChosenYear=0;            // 上一位氣運之子降生年份（保底機制用）
    this.chosenHistory=[];            // 歷代氣運之子（上限 12 筆）
    this.fallen=[];               // 隕落榜：強者殞落紀錄（上限 50，依境界/年代）
    this.deathCauses={};          // 死因分佈統計
    this.grudges=[];              // 恩怨錄：結仇紀錄
    this.alliances=[];            // 宗門同盟
    this.bounties=[];             // 追殺令/懸賞榜
     this.reincarnationQueue=[]; // 轉世重修待降生
this.legacyPool=[]; // 遺落世間的傳承玉簡（強者隕落/宗門失傳後待有緣人）
this.techniqueSources={}; // 功法獲得來源統計
this.demonKings=[]; // 妖族：具名妖王（巢穴孕育，可化形/統御獸潮/被收服）
this.nextDemonId=1;
this.lastBeastTideYear=-99; // 獸潮冷卻，避免連年滅村
this.demonCourt=null; // 妖族王庭（null=未立/已崩；妖皇/諸侯/威望/人妖關係/王庭所在地）
this.demonCourtCooldownUntil=0; // 王庭崩解後冷卻，避免年年重立
this.techniquePoolBonus=0; // 全天下功法底蘊對聚合弟子突破率的加成（上限 0.05）
this.market={prosperity:100,priceIndex:1,shock:0,econ:null}; // 坊市繁榮度/靈石物價/衝擊/各州貨價（ensureEconomy 補齊）
this.towns=null; // 郡縣民生總覽（王都/平均民生/弟子流入倍率，ensureTownState 補齊）
this.climate=null; // 天時四季（濕度/溫度/候選遲滯/近期災害，ensureClimateState 補齊）
this.ascended=[]; // 飛升榜/上界仙人（最新在前，上限 80；含已於上界隕落者）
this.clans=[]; // 修真世家（以血脈 familyId 聚合，興衰/滅族/與宗門關係）
this.calamity={phase:'calm',kind:null,intensity:0,omenUntil:0,endYear:0,
  count:0,lastKind:null,nextAt:0}; // 天地量劫：calm 平靜 / omen 預兆 / active 進行中；count=已渡過次數
    this.stats={pillsProduced:0,artifactsProduced:0,pillsConsumed:0,artifactsConsumed:0,
      tournaments:0,chosenBorn:0,secretRuns:0,secretEntrants:0,secretDeaths:0,
      secretFortunes:0,secretArtifacts:0,secretPills:0,
      battles:0,killsByCultivator:0,grudgesFormed:0,alliancesFormed:0,betrayals:0,
      warsTriggered:0,sectsDestroyed:0,reincarnations:0,bountiesIssued:0,
       assassinations:0,rescues:0,compensations:0,marriages:0,
techniquesGained:0,techniquesLost:0,
demonKingsBorn:0,demonTransformed:0,beastTides:0,demonWars:0,
demonSubdued:0,demonKilled:0,
auctions:0,marketFairs:0,marketVolume:0,
prosperityMin:100,prosperityMax:100,
ascensions:0,ascensionBlessings:0,ascendedFallen:0,
calamities:0,calamitiesAverted:0,
karmaGoodGained:0,karmaBadGained:0,karmaAtonements:0,karmaRetributions:0,
karmaGratitude:0,karmaLightning:0,karmaHeartDemons:0,demonFireCultivators:0,
tribAttemptsGood:0,tribDeathsGood:0,tribAttemptsBad:0,tribDeathsBad:0,
tribAttemptsNeutral:0,tribDeathsNeutral:0,
sectPromotions:0,sectDemotions:0,daotongUsurpations:0,rankChallenges:0,
arrayBroken:0,arrayRaidsRepelled:0,arrayMaxLevel:0,
partnerFormed:0,partnerDivorces:0,partnerFeuds:0,partnerMartyrdom:0,
partnerRevenge:0,heartSealed:0,partnerRemarried:0,oldCoupleSitting:0,
childrenBorn:0,mortalChildrenBorn:0,childrenAwakened:0,geniusChildren:0,
childRebels:0,childDemon:0,parentProtect:0,parentInvest:0,inheritanceEvents:0,
clansFormed:0,clanRises:0,clanDeclines:0,clansExtinct:0,clanMarriages:0,
dualCultivationYears:0,partnerHeals:0,partnerRescues:0,
masterFormed:0,masterTransmissions:0,masterRescues:0,masterInheritances:0,
discipleBetrayals:0,masterFeuds:0,masterPurges:0,
leaderSuccessions:0,leaderRetirements:0,successionDisputes:0,
sectSplits:0,elderRebellions:0,internalStrife:0,
seclusions:0,seclusionYears:0,enlightenments:0,
heartDemonEvents:0,deviationDeaths:0,
veinExhausted:0,veinRecovered:0,dragonWars:0,dragonTransfers:0,
buildingsBuilt:0,buildingsDamaged:0,caveCaptured:0,resourceWars:0,
resourceWarWins:0,caveExplorations:0,demonVeinOccupied:0,
veinRevivals:0,veinNewborn:0,dragonAwakenings:0,veinMigrated:0,
demonCourtFounded:0,demonCourtCollapsed:0,demonEmperorSuccessions:0,demonCourtChallenges:0,
demonCourtWars:0,demonCourtWarWins:0,coordinatedBeastTides:0,humanDemonTrades:0,demonEnvoys:0,
antiDemonAlliances:0,demonCollusions:0,demonCollusionsExposed:0,guardianDefections:0,
guardianDefenses:0,transformedGuests:0,demonSpies:0,demonExposures:0,humanDemonPartners:0,
demonCoresTraded:0,demonCoreValue:0,demonEmperorAscensions:0,
enclaveUpkeepPaid:0,enclaveLost:0,enclaveTilesLost:0,enclaveAnchored:0,contiguousSpoils:0,plunderInsteadOfAnnex:0,
basinAutoChoices:0,basinManualChoices:0,basinInterventions:0,basinGuardSaves:0,basinTrials:0,
epochChanges:0,epochExceptions:0,milestonesAchieved:0,milestoneMerit:0,
townPromotions:0,townDemotions:0,townFamines:0,townReliefs:0,
townUprisings:0,townMigrations:0,capitalMoves:0,
climateTransitions:0,climateDroughts:0,climateFloods:0,climateLocusts:0,
climatePlagues:0,climateReliefs:0,climateLootings:0,
climateDisasterLoss:0,climateMaxLossFrac:0,
infraBuilt:0,infraDamaged:0,infraDecayed:0,infraReliefs:0,
academyBuilt:0,academyDecayed:0,examsHeld:0,examCandidates:0,
examTopScholars:0,corruptionCases:0,scholarMigrations:0,academyDisciples:0,
templeBuilt:0,templeDecayed:0,miracles:0,cultTroubles:0,cultRaids:0,
escortBuilt:0,escortDecayed:0,caravans:0,caravanSuccess:0,caravanRobbed:0,
caravanRepels:0,caravanReliefs:0,rareGoods:0,caravanLoss:0,
workshopBuilt:0,workshopDecayed:0,farmTools:0,masterCraftsmen:0,
workshopAccidents:0,weaponLevies:0,
econArbTransfers:0,econArbVolume:0,econArbGoods:0,econPriceLogs:0,
econPriceMin:1,econPriceMax:1,
aspirationActions:0,aspirationShifts:0,aspirationActionsByKind:{}};
    this.veinRevival={nextAt:VEIN_REVIVAL_PERIOD,dragonlessCycles:0}; // 靈脈復甦排程（確定性，不耗 RNG）
    this.calamity.nextAt=this.ri(320,540); // 首場量劫預兆約在三、四百年後
    this.generateLand(); this.placeResources(); this.initVeins(); this.placeVillages();
    this.ensureRegions(); // 州郡劃分先於種人：出生地靈根屬性偏向可用
    this.seedPeople();
 this.ensureTownState(true); // 聚落階級/民生依初始人口與國力推導（不寫大事記）
 this.epoch=null; this.ensureEpochState('天地初開，史官立紀，依天下初勢判定');
 this.ensureClimateState(); // 初始天時依紀元/靈氣推導（不寫大事記）
    this.ensureEconomy(); // 初始各州貨價依地形/人口供需推導（不耗 RNG/不寫大事記）
    this.log('天地初開，靈氣氤氳。凡人聚居成村，修真之路自此始。','major');
  }
  rand(){return this.rng()}
  ri(a,b){return a+Math.floor(this.rng()*(b-a+1))}
  pick(arr){return arr[Math.floor(this.rng()*arr.length)]}
  chance(p){return this.rng()<p}
  log(text,kind){this.events.push({year:this.year,text,kind:kind||''});
    if(this.events.length>900)this.events.splice(0,450);} // 舊→新，UI 反序顯示

  generateLand(){
    const elev=fbm(this.rng), moist=fbm(this.rng), temp=fbm(this.rng);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const dx=(x-W/2)/(W/2), dy=(y-H/2)/(H/2);
      const edge=Math.sqrt(dx*dx+dy*dy);
      let e=elev(x,y)*1.25-edge*0.55+0.08;
      const m=moist(x,y), t=temp(x,y)-Math.abs(dy)*0.35;
      let type;
      if(e<0.30)type='ocean';
      else if(e<0.345)type=m>0.72?'lake':'beach';
      else if(e>0.86)type=t<0.42?'snow':(this.chance(0.16)?'volcano':'mountain');
      else if(e>0.74)type=this.chance(0.42)?'spiritMt':'mountain';
      else if(e>0.63)type='hill';
      else if(m<0.30&&t>0.55)type='desert';
      else if(m>0.68)type=this.chance(0.4)?'bamboo':'forest';
      else if(m>0.50)type='forest';
      else type='plains';
      this.tiles.push({x,y,type,elev:e,moist:m,resource:null,village:null,sectId:null,qiBoost:0});
    }
    // 河流：自高山向海刻一條水道（簡易）
    for(let r=0;r<5;r++){
      let starts=this.tiles.filter(t=>t.elev>0.78);
      if(!starts.length)break;
      let cur=this.pick(starts);
      for(let step=0;step<90;step++){
        if(cur.type==='ocean')break;
        if(cur.elev<0.55&&cur.type!=='mountain'&&cur.type!=='spiritMt')cur.type='lake';
        const nbs=this.neighbors(cur).sort((a,b)=>a.elev-b.elev);
        const nxt=nbs[0];
        if(!nxt||nxt.elev>=cur.elev&&this.chance(0.7))break;
        cur=nxt;
      }
    }
  }
  tile(x,y){return (x<0||y<0||x>=W||y>=H)?null:this.tiles[y*W+x]}
  neighbors(t){return [[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>this.tile(t.x+dx,t.y+dy)).filter(Boolean)}
  landTiles(){if(!this._land)this._land=this.tiles.filter(t=>t.type!=='ocean');return this._land}

  /* ============ 區域層・州郡劃分（Steam 批次 5） ============
     推導輸入只有種子＋地形＋聚落位置（皆不隨歲月改變），且不耗世界 RNG：
     新世界、史前史預演、舊存檔載入、存檔 round-trip 皆得同一套州郡。
     劃分法：宜居地最遠點採樣選州心 → 多源 Dijkstra（入格成本依地形，
     山嶺湖澤為界）→ 海洋阻隔的孤島以歐氏最近州心歸屬，保證每格陸地
     恰屬一州。性格/稟賦/屬性偏向由州內地形組成＋緯度＋臨海程度推導，
     不寫死方位（每張地圖的北境/南疆/東海皆依實際地理而生）。 */
  ensureRegions(){
    if(this.regions&&this._regionGrid&&this._regionGrid.length===W*H)
      return this.regions;
    return this.deriveRegions();
  }
  regionAt(x,y){
    if(x<0||y<0||x>=W||y>=H)return null;
    this.ensureRegions();
    const id=this._regionGrid[y*W+x];
    return id>=0?this.regions[id]:null;
  }
  sectRegion(sect){return sect?this.regionAt(sect.x,sect.y):null;}
  deriveRegions(){
    const land=this.tiles.filter(t=>t.type!=='ocean');
    const count=regionCountForLand(land.length);
    const rng=mulberry32(hashSeed(this.seed+'-regions-v1'));
    const habitable=land.filter(t=>['plains','forest','beach','hill','bamboo'].includes(t.type));
    // 連通塊：小島不自成一州（歸最近州），州心只落在夠大的陸塊上
    const compId=new Array(W*H).fill(-1),compSize=[];
    for(const t of land){
      const idx=t.y*W+t.x;
      if(compId[idx]>=0)continue;
      const id=compSize.length,stack=[t];compId[idx]=id;let size=0;
      while(stack.length){
        const cur=stack.pop();size++;
        for(const nb of this.neighbors(cur)){
          const ni=nb.y*W+nb.x;
          if(nb.type!=='ocean'&&compId[ni]<0){compId[ni]=id;stack.push(nb);}
        }
      }
      compSize.push(size);
    }
    const mainland=habitable.filter(t=>compSize[compId[t.y*W+t.x]]>=50);
    const cand=mainland.length>=count?mainland:(habitable.length>=count?habitable:land);
    // 州心：最遠點採樣（聚落格微加權，州心近人煙；雜湊抖動破同分）
    const seeds=[cand[Math.floor(rng()*cand.length)]];
    const terrainBonus={plains:0.9,beach:0.5,forest:0.4,bamboo:0.4,hill:0.3};
    while(seeds.length<count){
      let best=null,bestScore=-Infinity;
      for(const t of cand){
        let dMin=Infinity;
        for(const sd of seeds){
          const d=Math.hypot(t.x-sd.x,t.y-sd.y);
          if(d<dMin)dMin=d;
        }
        const score=dMin*(0.92+0.16*this.veinHash(t.y*W+t.x,5150))
          +(terrainBonus[t.type]||0)+(t.village?1.6:0);
        if(score>bestScore){bestScore=score;best=t;}
      }
      if(!best)break;
      seeds.push(best);
    }
    // 多源 Dijkstra：山嶺/雪山/火山/靈脈山成本高，州界自然沿山脊水澤
    const enterCost={plains:1,beach:1,forest:1.05,bamboo:1.1,hill:1.6,
      desert:1.8,lake:2.4,mountain:3,spiritMt:2.8,snow:3.2,volcano:3.2};
    const dist=new Array(W*H).fill(Infinity);
    const owner=new Array(W*H).fill(-1);
    const heap=[]; // [dist, idx] 二元堆
    const push=(d,i)=>{heap.push([d,i]);let c=heap.length-1;
      while(c>0){const par=(c-1)>>1;if(heap[par][0]<=heap[c][0])break;
        [heap[par],heap[c]]=[heap[c],heap[par]];c=par;}};
    const pop=()=>{const top=heap[0],last=heap.pop();
      if(heap.length){heap[0]=last;let c=0;
        for(;;){let l=c*2+1,r=l+1,m=c;
          if(l<heap.length&&heap[l][0]<heap[m][0])m=l;
          if(r<heap.length&&heap[r][0]<heap[m][0])m=r;
          if(m===c)break;[heap[m],heap[c]]=[heap[c],heap[m]];c=m;}}
      return top;};
    // 平衡迭代：州過大者州心加罰、過小者減罰，重劃至各州面積趨均
    const penalty=seeds.map(()=>0);
    const assign=()=>{
      dist.fill(Infinity);owner.fill(-1);heap.length=0;
      seeds.forEach((sd,i)=>{const idx=sd.y*W+sd.x;
        dist[idx]=penalty[i];owner[idx]=i;push(penalty[i],idx);});
      while(heap.length){
        const [d,idx]=pop();
        if(d>dist[idx])continue;
        const t=this.tiles[idx];
        for(const nb of this.neighbors(t)){
          if(nb.type==='ocean')continue;
          const ni=nb.y*W+nb.x;
          const nd=d+(enterCost[nb.type]||1.2);
          if(nd<dist[ni]-1e-9){dist[ni]=nd;owner[ni]=owner[idx];push(nd,ni);}
        }
      }
      for(const t of land){ // 海洋阻隔孤島歸歐氏最近州心
        const idx=t.y*W+t.x;
        if(owner[idx]>=0)continue;
        let bi=0,bd=Infinity;
        seeds.forEach((sd,i)=>{const dd=Math.hypot(t.x-sd.x,t.y-sd.y);
          if(dd<bd){bd=dd;bi=i;}});
        owner[idx]=bi;
      }
    };
    const meanSize=land.length/seeds.length;
    for(let iter=0;iter<10;iter++){
      assign();
      const sizes=seeds.map(()=>0);
      for(const t of land)sizes[owner[t.y*W+t.x]]++;
      let maxDev=0;
      sizes.forEach((size,i)=>{
        const dev=(size-meanSize)/meanSize;
        maxDev=Math.max(maxDev,Math.abs(dev));
        penalty[i]=Math.max(-7,Math.min(7,penalty[i]+dev*2.2));
      });
      if(maxDev<0.22)break;
    }
    assign();
    // 依重心緯度排序（北→南、再西→東），州序號穩定可讀
    const agg=seeds.map(()=>({n:0,sx:0,sy:0,types:{},coast:0}));
    for(const t of land){
      const a=agg[owner[t.y*W+t.x]];
      a.n++;a.sx+=t.x;a.sy+=t.y;
      a.types[t.type]=(a.types[t.type]||0)+1;
      if(this.neighbors(t).some(nb=>nb.type==='ocean'))a.coast++;
    }
    const order=agg.map((a,i)=>i).sort((i,j)=>{
      const ai=agg[i],aj=agg[j];
      return (ai.sy/Math.max(1,ai.n)-aj.sy/Math.max(1,aj.n))
        ||(ai.sx/Math.max(1,ai.n)-aj.sx/Math.max(1,aj.n))||i-j;
    });
    const remap=new Array(seeds.length);
    order.forEach((oldId,newId)=>{remap[oldId]=newId;});
    const grid=new Array(W*H).fill(-1);
    for(const t of land)grid[t.y*W+t.x]=remap[owner[t.y*W+t.x]];
    const usedNames=new Set();
    const regions=order.map((oldId,id)=>{
      const a=agg[oldId],n=Math.max(1,a.n);
      const cx=a.sx/n,cy=a.sy/n;
      const frac=k=>(a.types[k]||0)/n;
      const coast=a.coast/n;
      const prof=this.regionCharacter({
        cx:cx/W,cy:cy/H,coast,
        plains:frac('plains'),forest:frac('forest'),bamboo:frac('bamboo'),
        beach:frac('beach'),hill:frac('hill'),mountain:frac('mountain'),
        spiritMt:frac('spiritMt'),snow:frac('snow'),volcano:frac('volcano'),
        desert:frac('desert'),lake:frac('lake'),
      });
      // 州名：性格名池雜湊選名，不重名（池盡則九州名，再盡加方位）
      const pool=REGION_NAME_POOLS[prof.kind]||REGION_NAME_POOLS.generic;
      let name=null;
      const start=Math.floor(this.veinHash(oldId*7919+13,6001)*pool.length);
      for(let k=0;k<pool.length&&!name;k++){
        const candName=pool[(start+k)%pool.length];
        if(!usedNames.has(candName))name=candName;
      }
      if(!name)for(const candName of REGION_NAME_POOLS.generic)
        if(!usedNames.has(candName)){name=candName;break;}
      if(!name)name=(cy<H/3?'北':cy>H*2/3?'南':cx<W/2?'西':'東')+'原州'+(id+1);
      usedNames.add(name);
      // 靈氣稟賦：只依地形組成（靈脈山/山林湖澤加分，荒漠雪原減分）
      const qiEndowment=Math.max(0.82,Math.min(1.18,Math.round((
        0.88+frac('spiritMt')*1.2+frac('mountain')*0.35
        +(frac('forest')+frac('bamboo'))*0.25+frac('lake')*0.2
        -frac('desert')*0.3-frac('snow')*0.1)*100)/100));
      const qiLabel=qiEndowment>=1.08?'靈氣濃郁':qiEndowment>=1.0?'靈氣充沛'
        :qiEndowment>=0.93?'靈氣平平':'靈氣稀薄';
      const rootWeights={};
      for(const el of ROOT_ELEMENTS)rootWeights[el]=1;
      rootWeights[prof.element]=1+Math.min(REGION_ROOT_BIAS,REGION_ROOT_BIAS_CAP);
      if(prof.secondary&&prof.secondary!==prof.element)
        rootWeights[prof.secondary]=1+0.15;
      // 州名標籤位置：州內最接近重心的陸地格
      let labelTile=seeds[oldId],labelDist=Infinity;
      for(const t of land){
        if(grid[t.y*W+t.x]!==id)continue;
        const d=Math.hypot(t.x-cx,t.y-cy);
        if(d<labelDist){labelDist=d;labelTile=t;}
      }
      return {id,name,kind:prof.kind,character:prof.character,desc:prof.desc,
        tendency:prof.tendency,element:prof.element,secondary:prof.secondary,
        mutantElement:prof.mutant||null,qiEndowment,qiLabel,rootWeights,
        color:REGION_COLORS[id%REGION_COLORS.length],
        tileCount:a.n,centroidX:Math.round(cx*10)/10,centroidY:Math.round(cy*10)/10,
        seedX:seeds[oldId].x,seedY:seeds[oldId].y,
        labelX:labelTile.x,labelY:labelTile.y};
    });
    this.regions=regions;
    this._regionGrid=grid;
    return regions;
  }
  /* 性格推導：緯度/臨海/地形組成 → 性格、功法傾向、偏好屬性（純依地理） */
  regionCharacter(st){
    const mountainous=st.mountain+st.spiritMt+st.snow;
    const wooded=st.forest+st.bamboo;
    let prof;
    if(st.volcano>=0.02)
      prof={kind:'volcano',character:'炎山地火',tendency:'火修',element:'火',secondary:'土',
        desc:'火山地火充沛，煉丹煉器者借地火成道，民風剛烈'};
    else if(st.desert>=0.08)
      prof={kind:'desert',character:'瀚海風沙',tendency:'陣修',element:'金',secondary:'土',
        desc:'荒漠風沙，商旅驛路穿越其間，修士多苦修陣法護身'};
    else if(st.cy<=0.30&&(mountainous>=0.10||st.cy<=0.22))
      prof={kind:'north',character:'北境苦寒',tendency:'體修',element:'水',secondary:'金',mutant:'冰',
        desc:'北境苦寒，民風悍勇，多體修以肉身抗嚴寒，冰系靈根常見'};
    else if(st.cy>=0.70&&wooded>=0.22)
      prof={kind:'south',character:'南疆瘴氣',tendency:'毒蠱',element:'木',secondary:'火',mutant:'暗',
        desc:'南疆瘴氣瀰漫，毒蟲蠱術盛行，藥修與毒修並立'};
    else if(st.coast>=0.26&&st.cx>=0.58)
      prof={kind:'eastCoast',character:'東海商會',tendency:'散修商會',element:'水',secondary:'金',mutant:'風',
        desc:'東海之濱商會林立，散修往來如織，消息與靈石皆通達'};
    else if(st.coast>=0.26&&st.cx<=0.42)
      prof={kind:'westCoast',character:'西海漁鹽',tendency:'散修商會',element:'水',secondary:'木',mutant:'風',
        desc:'西海漁鹽之利，港市繁盛，散修多依商會立足'};
    else if(st.coast>=0.34)
      prof={kind:'coast',character:'海濱商旅',tendency:'散修商會',element:'水',secondary:'木',mutant:'風',
        desc:'海濱商旅雲集，風系靈根與水系修士常見'};
    else if(mountainous>=0.20)
      prof={kind:'mountain',character:st.spiritMt>=0.08?'靈脈群山':'群山劍修',
        tendency:'劍修',element:'金',secondary:'土',mutant:'雷',
        desc:'群山峻嶺靈脈交錯，劍修憑山勢磨劍，宗門多據險而立'};
    else if(wooded>=0.40)
      prof={kind:'forest',
        character:st.cy>=0.55?'古木御獸':st.cy<=0.38?'北林藥修':'古木藥修',
        tendency:st.cy>=0.55?'御獸':'丹修',element:'木',secondary:'水',
        desc:'古木參天靈草遍地，藥修採藥、御獸者與妖獸共生'};
    else if(st.lake+st.beach>=0.18)
      prof={kind:'water',character:'水鄉澤國',tendency:'水修',element:'水',secondary:'木',
        desc:'湖澤水鄉，漁樵耕讀，水系靈根輩出'};
    else if(st.plains>=0.42&&st.cx>0.34&&st.cx<0.66&&st.cy>0.34&&st.cy<0.66)
      prof={kind:'central',character:'中原沃野',tendency:'陣修',element:'土',secondary:'木',
        desc:'中原沃野，世家與書院林立，科舉人才輩出，陣法傳承深厚'};
    else if(st.plains>=0.38&&st.cy<=0.35)
      prof={kind:'plains',character:'北原沃野',tendency:'體修',element:'土',secondary:'金',mutant:'冰',
        desc:'北原沃野，農耕與邊塞尚武之風並存，多體修'};
    else if(st.plains>=0.38&&st.cy>=0.65)
      prof={kind:'plains',character:'南原沃野',tendency:'丹修',element:'土',secondary:'火',
        desc:'南原沃野，稻作豐饒，丹藥與農耕並盛'};
    else if(st.plains>=0.38&&st.coast>=0.18)
      prof={kind:'plains',character:'臨海沃野',tendency:'散修商會',element:'土',secondary:'水',mutant:'風',
        desc:'臨海沃野，農商並重，散修與商會往來頻繁'};
    else if(st.plains>=0.38&&wooded>=0.25)
      prof={kind:'plains',character:'林原交錯',tendency:'木修',element:'木',secondary:'土',
        desc:'林原交錯，樵採與耕作並行，木系靈根常見'};
    else if(st.plains>=0.38)
      prof={kind:'plains',character:'沃野糧倉',tendency:'丹修',element:'土',secondary:'木',
        desc:'沃野千里糧倉所在，凡人殷實，測靈根者眾'};
    else if(st.hill>=0.24)
      prof={kind:'hill',character:'青丘陵原',tendency:'劍修',element:'金',secondary:'土',
        desc:'丘陵起伏，山寨與劍修小派散布其間'};
    else if(st.cy<=0.35)
      prof={kind:'northland',character:'北地邊塞',tendency:'體修',element:'金',secondary:'水',mutant:'冰',
        desc:'北地邊塞，民風尚武，體修與邊軍子弟多投身修行'};
    else if(st.cy>=0.65)
      prof={kind:'southland',character:'南嶺炎熱',tendency:'火修',element:'火',secondary:'木',
        desc:'南嶺炎熱多雨，火系靈根常見，修士性情熱烈'};
    else if(st.cx>=0.65)
      prof={kind:'eastland',character:'東原通達',tendency:'散修商會',element:'木',secondary:'水',mutant:'風',
        desc:'東原通達，商路與散修往來頻繁'};
    else if(st.cx<=0.35)
      prof={kind:'westland',character:'西原蒼茫',tendency:'體修',element:'土',secondary:'金',
        desc:'西原蒼茫，民風質樸堅韌，多苦修之士'};
    else
      prof={kind:'generic',character:'河洛中州',tendency:'陣修',element:'土',secondary:'木',
        desc:'山川形勝，農耕與修行並重'};
    // 次要地理標籤，讓同性格的州亦可分辨
    const tags=[];
    if(st.coast>=0.26&&!prof.character.includes('海'))tags.push('臨海');
    if(mountainous>=0.18&&prof.kind!=='mountain'&&prof.kind!=='north')tags.push('多山');
    if(wooded>=0.38&&prof.kind!=='forest'&&prof.kind!=='south')tags.push('多林');
    if(st.lake>=0.05)tags.push('多湖澤');
    if(tags.length)prof.character=prof.character+'·'+tags[0];
    return prof;
  }
  /* 州郡面板資料：靜態性格/稟賦 + 即時州府/特產/人口/修士/主導宗門 */
  regionPanelData(){
    const regions=this.ensureRegions();
    const rows=regions.map(r=>({...r,pop:0,villages:[],cultivators:0,
      sectDisciples:0,sectTiles:new Map(),resources:{},terrain:{}}));
    for(let i=0;i<this.tiles.length;i++){
      const id=this._regionGrid[i];
      if(id<0)continue;
      const row=rows[id],t=this.tiles[i];
      row.terrain[t.type]=(row.terrain[t.type]||0)+1;
      if(t.resource)row.resources[t.resource]=(row.resources[t.resource]||0)+1;
      if(t.sectId)row.sectTiles.set(t.sectId,(row.sectTiles.get(t.sectId)||0)+1);
    }
    for(const v of this.villages){
      const reg=this.regionAt(v.x,v.y);
      if(!reg)continue;
      rows[reg.id].pop+=v.pop;
      rows[reg.id].villages.push(v);
    }
    for(const a of this.agents){
      if(!a.alive||a.realm<1)continue;
      const reg=this.regionAt(a.x,a.y);
      if(reg)rows[reg.id].cultivators++;
    }
    for(const s of this.sects){
      const reg=this.regionAt(s.x,s.y);
      if(reg)rows[reg.id].sectDisciples+=s.disciples||0;
    }
    const terrainProduct={plains:'糧倉沃野',forest:'靈木藥材',bamboo:'竹海靈筍',
      beach:'漁鹽',hill:'山貨礦石',mountain:'靈礦',spiritMt:'靈脈山珍',
      desert:'荒漠奇珍',lake:'湖鮮靈藕',snow:'雪山寒玉',volcano:'地火礦石'};
    for(const row of rows){
      // 州府：州內人口最大聚落；無聚落則取距重心最近者（標境外）
      const inState=row.villages.slice().sort((a,b)=>b.pop-a.pop||a.id-b.id)[0];
      if(inState){row.capital=inState;row.capitalExternal=false;}
      else{
        row.capital=this.villages.slice().sort((a,b)=>
          Math.hypot(a.x-row.centroidX,a.y-row.centroidY)
          -Math.hypot(b.x-row.centroidX,b.y-row.centroidY)||a.id-b.id)[0]||null;
        row.capitalExternal=true;
      }
      // 特產：州內實際資源前二；無資源則以主導地形產物
      const resTop=Object.entries(row.resources)
        .sort((a,b)=>RESOURCE_KEYS.indexOf(a[0])-RESOURCE_KEYS.indexOf(b[0]))
        .sort((a,b)=>b[1]-a[1]).slice(0,2)
        .map(([k,n])=>({key:k,name:RESOURCES[k].name,count:n}));
      if(resTop.length)row.specialties=resTop;
      else{
        const dom=Object.entries(row.terrain).sort((a,b)=>b[1]-a[1])[0];
        row.specialties=dom?[{key:dom[0],name:terrainProduct[dom[0]]||TERRAINS[dom[0]].name,count:dom[1]}]:[];
      }
      // 主導宗門：州內領地格數最多者（同格數比宗門實力）
      let domSect=null,domTiles=0;
      for(const [sectId,n] of row.sectTiles){
        const sect=this.sectById(sectId);
        if(!sect)continue;
        if(n>domTiles||(n===domTiles&&domSect
          &&this.sectStrength(sect)>this.sectStrength(domSect))){
          domSect=sect;domTiles=n;
        }
      }
      row.dominantSect=domSect;
      row.dominantTiles=domTiles;
      delete row.sectTiles;
    }
    return rows;
  }

  placeResources(){
    const place=(key,count,predicate)=>{
      let pool=this.tiles.filter(t=>!t.resource&&predicate(t));
      for(let i=0;i<count&&pool.length;i++){
        const idx=Math.floor(this.rng()*pool.length);
        pool[idx].resource=key; pool.splice(idx,1);
      }
    };
    const land=t=>t.type!=='ocean'&&t.type!=='lake';
    place('spiritMine',26,t=>['mountain','spiritMt','hill'].includes(t.type));
    place('herb',24,t=>['forest','bamboo','plains'].includes(t.type));
    place('spring',14,t=>land(t)&&t.moist>0.55);
    place('paradise',7,t=>['spiritMt','forest','bamboo'].includes(t.type));
    place('secret',9,land);
    place('beast',20,t=>['forest','mountain','desert','bamboo'].includes(t.type));
    place('ruin',12,land);
    place('treasure',8,t=>land(t)&&t.moist>0.45);
    place('flame',4,t=>t.type==='volcano'||t.type==='desert');
    place('swordTomb',4,t=>['mountain','hill','desert'].includes(t.type));
    place('dragonVein',3,t=>t.type==='spiritMt');
  }
  resourceCounts(){const c={};for(const t of this.tiles)if(t.resource)c[t.resource]=(c[t.resource]||0)+1;return c}

  /* ============ 洞天福地・靈脈經營 ============ */
  veinGradeForTile(t,rand){
    if(!t||t.type==='ocean')return 0;
    const r=rand===undefined?this.rng():rand;
    if(t.resource==='dragonVein')return 5;
    if(t.resource==='paradise')return r<0.35?4:3;
    if(t.resource==='spiritMine')return r<0.18?3:r<0.58?2:1;
    if(t.resource==='spring')return r<0.3?2:1;
    if(t.type==='spiritMt')return r<0.22?2:1;
    return 0;
  }
  initVeins(deterministic){ // 品階/靈氣以座標雜湊推導，不耗 RNG（不擾動既有世界生成軌跡）
    for(let i=0;i<this.tiles.length;i++){
      const t=this.tiles[i];
      const pseudo=((i*2654435761)>>>0)/4294967296;
      const grade=this.veinGradeForTile(t,pseudo);
      t.veinGrade=grade;
      t.veinQi=grade?Math.round(62+pseudo*36):0;
      t.veinExhausted=false;
      if(t.resource==='paradise'&&!Number.isFinite(t.caveLevel))t.caveLevel=0;
      else if(t.resource!=='paradise')t.caveLevel=0;
    }
  }
  ensureBuildings(s){
    if(!s.buildings||typeof s.buildings!=='object')s.buildings={};
    for(const k of BUILDING_KEYS){
      const v=Number(s.buildings[k]);
      s.buildings[k]=Number.isFinite(v)?Math.max(0,Math.min(BUILDING_MAX,Math.floor(v))):0;
    }
    return s.buildings;
  }
  buildingTotal(s){this.ensureBuildings(s);return BUILDING_KEYS.reduce((sum,k)=>sum+s.buildings[k],0);}
  buildingCap(s){ // 山門洞府可建 3 級；每處洞天福地另增 5 級容量，總上限 18
    const caves=(s.resByType&&s.resByType.paradise)||0;
    return Math.min(18,3+caves*5+(s.rank||0));
  }
  sectVeinSummary(s){
    let count=0,best=0,score=0,qiSum=0,dragon=0,paradise=0,exhausted=0;
    if(s&&s.territory)for(const idx of s.territory){
      const t=this.tiles[idx];if(!t)continue;
      if(t.resource==='paradise')paradise++;
      const g=t.veinGrade||0;if(!g)continue;
      count++;best=Math.max(best,g);qiSum+=t.veinQi||0;
      score+=VEIN_GRADES[g].power*Math.max(0,Math.min(1,(t.veinQi||0)/100));
      if(g>=5)dragon++;
      if((t.veinQi||0)<15)exhausted++;
    }
    return {count,best,score,avgQi:count?qiSum/count:0,dragon,paradise,exhausted};
  }
  refreshSectVein(s){
    const v=this.sectVeinSummary(s);
    s.veinCount=v.count;s.veinBest=v.best;s.veinScore=v.score;
    s.veinAvgQi=v.avgQi;s.dragonVeins=v.dragon;s.paradiseCount=v.paradise;
    // 修煉加成封頂 +9%，靈脈枯竭反噬至 -4%
    s.veinBonus=Math.max(-0.04,Math.min(0.09,Math.sqrt(v.score)*0.016-(v.exhausted?0.012:0)));
    return v;
  }
  /* ============ 靈脈復甦・龍脈現世 ============ */
  veinHash(i,salt){ // 座標/種子雜湊 0..1：補種與喚醒判定用，不耗 RNG、不擾動既有軌跡
    let h=((i*2654435761)^((salt|0)*40503)^hashSeed(this.seed))>>>0;
    h^=h>>>16;h=Math.imul(h,2246822519);h^=h>>>13;
    return (h>>>0)/4294967296;
  }
  veinTotals(){
    let veins=0,dragons=0;
    for(const t of this.tiles)if(t.veinGrade){veins++;if(t.veinGrade>=5)dragons++;}
    return {veins,dragons};
  }
  ensureVeinRevivalState(){ // 復甦排程預設/夾值：舊存檔無欄位時，靈脈偏低或無龍脈者近期復甦，否則對齊週期
    if(!this.veinRevival||typeof this.veinRevival!=='object')
      this.veinRevival={nextAt:null,dragonlessCycles:0};
    const st=this.veinRevival;
    const dc=Math.floor(Number(st.dragonlessCycles));
    st.dragonlessCycles=Number.isFinite(dc)?Math.max(0,Math.min(9,dc)):0;
    if(!Number.isFinite(st.nextAt)){
      const {veins,dragons}=this.veinTotals();
      st.nextAt=(this.year>0&&(veins<VEIN_MIGRATION_THRESHOLD||dragons===0))
        ?this.year+10+Math.floor(this.veinHash(this.year,7919)*15)
        :this.year+VEIN_REVIVAL_PERIOD-(this.year%VEIN_REVIVAL_PERIOD);
    }
    return st;
  }
  seedNewVeins(want,salt){ // 新靈脈新生/補種：靈脈山>峻嶺>丘陵，座標雜湊選址，不覆蓋既有資源、不耗 RNG
    if(!(want>0))return 0;
    const tiers=[
      t=>!t.veinGrade&&!t.village&&!t.resource&&['spiritMt','mountain','hill'].includes(t.type),
      t=>!t.veinGrade&&!t.village&&['spiritMine','spring'].includes(t.resource)
        &&['spiritMt','mountain','hill'].includes(t.type),
      t=>!t.veinGrade&&!t.village&&t.resource!=='paradise'&&t.resource!=='dragonVein'
        &&['spiritMt','mountain','hill','snow'].includes(t.type),
      t=>!t.veinGrade&&!t.village&&!t.resource&&['forest','bamboo','plains'].includes(t.type),
    ];
    let seeded=0;
    for(const pred of tiers){
      if(seeded>=want)break;
      const pool=[];
      for(let i=0;i<this.tiles.length;i++)if(pred(this.tiles[i]))
        pool.push({t:this.tiles[i],i,h:this.veinHash(i,salt)});
      // 地形優先序在 tier 內再分：靈脈山先於峻嶺、丘陵，同地形以雜湊定序
      const rank={spiritMt:0,mountain:1,hill:2,snow:3,forest:4,bamboo:5,plains:6};
      pool.sort((a,b)=>(rank[a.t.type]-rank[b.t.type])||(a.h-b.h));
      for(const {t,i} of pool){
        if(seeded>=want)break;
        const r=this.veinHash(i,salt+101);
        t.veinGrade=t.type==='spiritMt'?(r<0.18?3:r<0.55?2:1)
          :t.type==='mountain'?(r<0.12?3:r<0.45?2:1)
          :t.type==='hill'?(r<0.25?2:1):1;
        t.veinQi=Math.round(66+this.veinHash(i,salt+202)*30);
        t.veinExhausted=false;
        seeded++;
      }
    }
    return seeded;
  }
  bestDragonCandidate(){ // 最佳龍脈喚醒候選：靈脈山優先、品階/靈氣高、無資源覆蓋損失者優先
    let best=null,bestScore=-Infinity;
    for(let i=0;i<this.tiles.length;i++){
      const t=this.tiles[i];
      if(t.village||t.resource==='paradise')continue;
      if(!['spiritMt','mountain','hill'].includes(t.type))continue;
      const score=(t.type==='spiritMt'?40:t.type==='mountain'?25:10)
        +(t.veinGrade||0)*12+(t.veinQi||0)*0.25
        +(t.resource==='dragonVein'?80:!t.resource?15:t.resource==='spiritMine'?0:-35)
        +(t.sectId?5:0)+this.veinHash(i,31337)*2;
      if(score>bestScore){bestScore=score;best=t;}
    }
    return best;
  }
  ensureDragonCandidate(){ // 保證龍脈喚醒路徑：無龍脈且無極品靈脈山候選時，擢升最佳靈脈山為極品（不改資源）
    const {dragons}=this.veinTotals();
    if(dragons>0)return null;
    const has=this.tiles.some(t=>t.type==='spiritMt'&&(t.veinGrade||0)>=4
      &&t.resource!=='paradise'&&!t.village);
    if(has)return null;
    const t=this.bestDragonCandidate();
    if(!t)return null;
    const wasNew=!t.veinGrade;
    t.veinGrade=Math.max(t.veinGrade||0,4);
    t.veinQi=Math.max(t.veinQi||0,85);
    t.veinExhausted=false;
    return {tile:t,wasNew};
  }
  migrateLegacyVeins(){ // 舊存檔遷移（僅載入時）：靈脈明顯偏低則確定性補種至合理量級並保證龍脈候選
    const before=this.veinTotals();
    if(before.veins>=VEIN_MIGRATION_THRESHOLD)return null;
    this.ensureVeinRevivalState();
    // 既有資源格品階下限只升不降（龍脈格下限四階，降階龍脈待復甦喚醒，不直接還原）
    const floor={dragonVein:4,paradise:3,spiritMine:1,spring:1};
    let floored=0;
    for(const t of this.tiles){
      const f=floor[t.resource]||0;
      if(f&&(t.veinGrade||0)<f){
        if(!t.veinGrade)floored++;
        t.veinGrade=f;t.veinQi=Math.max(t.veinQi||0,72);t.veinExhausted=false;
      }
    }
    const mid=this.veinTotals().veins;
    const seeded=this.seedNewVeins(Math.max(0,VEIN_MIGRATION_TARGET-mid),0);
    const cand=this.ensureDragonCandidate();
    const added=floored+seeded+(cand&&cand.wasNew?1:0);
    this.stats.veinMigrated=(this.stats.veinMigrated||0)+added;
    // 復甦排程拉近：讓玩家續玩不久即可見龍脈現世（確定性雜湊 10–24 年）
    if(this.veinRevival.nextAt>this.year+30)
      this.veinRevival.nextAt=this.year+10+Math.floor(this.veinHash(this.year,7919)*15);
    const after=this.veinTotals();
    this.log(`🌿 天地靈脈復甦前兆：舊日枯竭的靈脈重新湧動，天下靈脈由 ${before.veins} 處補種回升至 ${after.veins} 處`
      +(after.dragons?'。':'，靈脈山深處龍氣暗聚，似有龍脈將醒。'),'major');
    return {before:before.veins,after:after.veins,seeded:added,dragons:after.dragons};
  }
  veinRevivalYear(force){ // 天地靈脈復甦：週期到且逢靈氣潮汐高點（或逾期）觸發；force 供測試探針
    const st=this.ensureVeinRevivalState();
    if(!force){
      if(this.year<st.nextAt)return null;
      if(this.qi<0.82&&(this.qiTrend||0)<=0&&this.year<st.nextAt+30)return null; // 待潮汐高點/上漲，至多延後 30 年
    }
    this.stats.veinRevivals=(this.stats.veinRevivals||0)+1;
    st.nextAt=this.year+VEIN_REVIVAL_PERIOD;
    // 既有靈脈回升：無主/枯竭者受益最深，有主者次之（不超 100）
    let revived=0;
    for(const t of this.tiles){
      if(!t.veinGrade)continue;
      const wasExhausted=t.veinExhausted||(t.veinQi||0)<12;
      const before=t.veinQi||0;
      if(before<78)
        t.veinQi=Math.min(VEIN_QI_MAX,before+(78-before)*(t.sectId?0.22:0.34)+(wasExhausted?10:0));
      if(wasExhausted)t.veinQi=Math.max(t.veinQi,48);
      if(wasExhausted&&t.veinQi>=45){
        t.veinExhausted=false;
        this.stats.veinRecovered=(this.stats.veinRecovered||0)+1;
        revived++;
      }else if(t.veinQi-before>=8)revived++;
    }
    // 新靈脈新生：朝復甦目標量（125 處，約新世界中量級）補齊一部分，
    // 靈脈愈稀缺新生愈多；已達目標只回升靈氣、不再增殖，總量另有硬上限
    const totalBefore=this.veinTotals().veins;
    const deficit=125-totalBefore;
    const want=deficit<=0?0
      :Math.min(VEIN_TOTAL_CAP-totalBefore,
        Math.max(totalBefore<VEIN_MIGRATION_THRESHOLD?10:3,
          Math.min(16,Math.round(deficit*0.35))));
    const newborn=this.seedNewVeins(want,this.year);
    this.stats.veinNewborn=(this.stats.veinNewborn||0)+newborn;
    const totalAfter=this.veinTotals().veins;
    this.log(`🌿【天地靈脈復甦】第 ${this.stats.veinRevivals} 次靈氣潮汐高點，${revived} 處枯竭/衰弱靈脈靈氣回升`
      +(newborn?`，${newborn} 處新靈脈於靈脈山、峻嶺與丘陵間新生`:'')
      +`，天下靈脈共 ${totalAfter} 處，下次復甦約在第 ${st.nextAt} 年。`,'major');
    // 龍脈現世：天下無龍脈時喚醒一條（極品候選必醒，否則機率隨連續無龍脈週期遞增至必醒）
    let dragon=null;
    if(this.veinTotals().dragons===0){
      const cand=this.bestDragonCandidate();
      if(cand){
        const idx=cand.y*W+cand.x;
        const guaranteed=(cand.veinGrade||0)>=4||st.dragonlessCycles>=1;
        if(guaranteed||this.veinHash(idx,this.year*31+7)<0.62){
          dragon=cand;
          cand.resource='dragonVein'; // 與 normalizeVeinState 夾值一致：龍脈格品階 4–5，此處定五階
          cand.veinGrade=5;
          cand.veinQi=Math.max(cand.veinQi||0,88);
          cand.veinExhausted=false;cand.caveLevel=0;
          this.stats.dragonAwakenings=(this.stats.dragonAwakenings||0)+1;
          st.dragonlessCycles=0;
          const owner=cand.sectId?this.sectById(cand.sectId):null;
          if(owner)owner._resCacheSize=-1; // 資源變更，宗門資源快取失效重算
          this.log(`🐉【龍脈現世】${TERRAINS[cand.type].name}龍氣沖霄，大地龍脈喚醒！`
            +(owner?`此地屬【${owner.name}】領地，天下宗門無不覬覦，龍脈之爭恐再起。`
              :'此地尚屬無主，天下宗門聞風而動，龍脈之爭恐再起。'),'major');
        }else st.dragonlessCycles++;
      }
    }else st.dragonlessCycles=0;
    for(const s of this.sects)this.refreshSectVein(s);
    return {revived,newborn,total:totalAfter,dragon};
  }
  normalizeVeinState(){ // 載入/年末/存檔前：夾值、修復畸形、建築不超容量（確定性，不耗 RNG）
    this.ensureVeinRevivalState();
    let any=false;
    for(let i=0;i<this.tiles.length;i++){
      const t=this.tiles[i];
      if(t.veinGrade===undefined){any=true;break;}
    }
    if(any)this.initVeins(true);
    for(const t of this.tiles){
      let g=Math.floor(Number(t.veinGrade));
      if(!Number.isFinite(g))g=this.veinGradeForTile(t,((t.y*W+t.x)*2654435761>>>0)/4294967296);
      if(t.resource==='dragonVein')g=Math.max(4,Math.min(5,g||5));
      t.veinGrade=Math.max(0,Math.min(5,g));
      const q=Number(t.veinQi);
      t.veinQi=t.veinGrade?(Number.isFinite(q)?Math.max(0,Math.min(VEIN_QI_MAX,q)):75):0;
      // 枯竭旗標遲滯：靈氣<12 進入枯竭，須回升至 45 才解除，避免邊界震盪重複計枯竭事件
      t.veinExhausted=!!t.veinGrade&&(t.veinQi<12||(!!t.veinExhausted&&t.veinQi<45));
      const cl=Number(t.caveLevel);
      t.caveLevel=t.resource==='paradise'&&Number.isFinite(cl)
        ?Math.max(0,Math.min(5,Math.floor(cl))):0;
    }
    for(const s of this.sects){
      this.ensureBuildings(s);
      // 領地資源快取可能未更新（載入時），先重算再裁建築容量
      if(s.territory&&(!s.resByType||s._resCacheSize!==s.territory.size)){
        s.resByType={};s.resources=0;
        for(const idx of s.territory){const r=this.tiles[idx]&&this.tiles[idx].resource;
          if(r){s.resources++;s.resByType[r]=(s.resByType[r]||0)+1}}
        s._resCacheSize=s.territory.size;
      }
      let excess=this.buildingTotal(s)-this.buildingCap(s);
      for(const k of [...BUILDING_KEYS].reverse()){
        if(excess<=0)break;
        const cut=Math.min(s.buildings[k],excess);
        s.buildings[k]-=cut;excess-=cut;
      }
      this.refreshSectVein(s);
    }
  }
  veinStats(){
    const counts=[0,0,0,0,0,0];let qiSum=0,veins=0,exhausted=0,caves=0,caveLevels=0;
    for(const t of this.tiles){
      const g=t.veinGrade||0;
      if(g){counts[g]++;veins++;qiSum+=t.veinQi||0;if((t.veinQi||0)<15)exhausted++;}
      if(t.resource==='paradise'){caves++;caveLevels+=t.caveLevel||0;}
    }
    const buildingLevels=this.sects.reduce((sum,s)=>sum+this.buildingTotal(s),0);
    const top=[...this.sects].sort((a,b)=>(b.veinScore||0)-(a.veinScore||0))[0]||null;
    const revival=this.ensureVeinRevivalState();
    return {counts,veins,avgQi:veins?qiSum/veins:0,exhausted,caves,caveLevels,buildingLevels,top,
      revivals:this.stats.veinRevivals||0,newborn:this.stats.veinNewborn||0,
      dragonAwakenings:this.stats.dragonAwakenings||0,nextRevival:revival.nextAt};
  }
  damageBuildings(s,amount,cause){
    if(!s||!(amount>0))return 0;
    this.ensureBuildings(s);
    let left=amount,damaged=0;
    const keys=BUILDING_KEYS.filter(k=>s.buildings[k]>0);
    while(left>0&&keys.length){
      const k=this.pick(keys);
      if(s.buildings[k]<=0){keys.splice(keys.indexOf(k),1);continue;}
      s.buildings[k]--;damaged++;left--;
      if(s.buildings[k]<=0)keys.splice(keys.indexOf(k),1);
    }
    if(damaged){
      this.stats.buildingsDamaged=(this.stats.buildingsDamaged||0)+damaged;
      this.log(`🏚【${s.name}】洞天建築受損（${cause||'戰火'}），${damaged} 處建築降級，弟子連夜搶修。`,'bad');
    }
    return damaged;
  }
  sectVeinYear(s){ // 開採/休養/建築經營：耗靈石與弟子人力，逐級升級
    this.ensureBuildings(s);
    const before=this.refreshSectVein(s);
    const spiritArray=s.buildings.spiritArray||0;
    const disciples=s.disciples||0;
    // 開採強度：弟子愈多、品階愈高採得愈狠；靈氣低時多數宗門休養（魔道更貪）
    const greedy=s.evil?1.45:1;
    let harvested=0;
    if(s.territory)for(const idx of s.territory){
      const t=this.tiles[idx];const g=t&&t.veinGrade||0;if(!g)continue;
      // 正道多休養、魔道貪採；弟子愈眾供養壓力愈大，休養令愈難行（巨宗長年亦可能枯竭）
      const restP=s.evil?Math.max(0.08,0.18-disciples/20000)
        :Math.max(0.34,0.72-disciples/12000);
      const resting=t.veinQi<48&&(((this.year*31+idx*17)%100)/100)<restP; // 確定性，不耗 RNG
      if(resting){
        t.veinQi=Math.min(VEIN_QI_MAX,t.veinQi+1.7+spiritArray*0.40+this.qi*0.6);
      }else{
        // 貪採衰減：弟子愈多、品階愈高採得愈狠，魔道與靈氣低潮時尤甚——
        // 大宗門長年貪採高品靈脈真會枯竭（正道低靈氣時多休養，見上 resting）
        const drain=(0.26+g*0.13)*greedy*Math.min(3.2,0.35+disciples/2200)
          *(1-spiritArray*0.045)*(this.qi<0.75?1.15:1);
        const regen=0.13+g*0.040+spiritArray*0.10+this.qi*0.08;
        t.veinQi=Math.max(0,Math.min(VEIN_QI_MAX,t.veinQi+regen-drain));
        harvested+=Math.max(0,drain-regen)*VEIN_GRADES[g].power;
      }
      if(t.veinQi<12&&!t.veinExhausted){
        t.veinExhausted=true;this.stats.veinExhausted=(this.stats.veinExhausted||0)+1;
        s.cohesion=Math.max(0,(s.cohesion===undefined?55:s.cohesion)-3);
        s.moraleShock=Math.min(0.3,(s.moraleShock||0)+0.06);
        if(g>=3||this.chance(0.25))
          this.log(`🌑【${s.name}】領地${VEIN_GRADES[g].name}靈氣枯竭（靈氣${Math.round(t.veinQi)}）！過度開採反噬山門，弟子修煉滯澀，宗門聲勢衰敗。`,'major');
        if(g>=5&&this.chance(0.12)){t.veinGrade=4;
          this.log(`🐉【${s.name}】龍脈靈氣耗盡，龍氣潰散，降為極品靈脈，天下修士無不扼腕。`,'major');}
      }else if(t.veinQi>=45&&t.veinExhausted){
        t.veinExhausted=false;this.stats.veinRecovered=(this.stats.veinRecovered||0)+1;
        this.log(`🌿【${s.name}】休養靈脈有成，${VEIN_GRADES[t.veinGrade].name}靈氣恢復至 ${Math.round(t.veinQi)}，山門重現生機。`,'good');
      }
    }
    if(harvested>0)s.wealth=(s.wealth||0)+harvested*0.8*this.market.priceIndex; // 開採靈石入庫（衰減加重後下調換算，總量約與舊制相當）
    this.refreshSectVein(s);
    // 洞天建築：有洞天福地者優先開發，耗靈石＋弟子人力（職業弟子加權）
    const cap=this.buildingCap(s),total=this.buildingTotal(s);
    const labor=(s.professions||0)+(s.alchemists||0)+(s.forgers||0)+(s.arrayMasters||0)
      +disciples*0.004;
    if(total<cap&&(s.wealth||0)>900&&disciples>60){
      const prefs=[];
      if((s.resByType&&s.resByType.herb)||(s.alchemists||0)>0)prefs.push('herbGarden','alchemyRoom');
      if((s.techniques||[]).length>=2)prefs.push('library');
      prefs.push('arena','spiritArray','alchemyRoom','library');
      const key=prefs.find(k=>s.buildings[k]<BUILDING_MAX)||BUILDING_KEYS.find(k=>s.buildings[k]<BUILDING_MAX);
      if(key){
        const cost=Math.round((420+s.buildings[key]*520+total*90)*this.market.priceIndex);
        const p=Math.min(0.30,0.05+labor*0.006+before.paradise*0.035+(s.rank||0)*0.02);
        if((s.wealth||0)>cost+600&&(((this.year*13+s.id*29)%100)/100)<p){ // 確定性建造節奏，不耗 RNG
          s.wealth-=cost;s.buildings[key]++;
          this.stats.buildingsBuilt=(this.stats.buildingsBuilt||0)+1;
          // 洞天福地本身開發等級隨建築總量提升（地圖標記/易主掠奪用）
          if(s.territory)for(const idx of s.territory){
            const t=this.tiles[idx];
            if(t&&t.resource==='paradise')
              t.caveLevel=Math.max(t.caveLevel||0,Math.min(5,Math.ceil(this.buildingTotal(s)/3)));
          }
          if(s.buildings[key]>=3||before.paradise>0)
            this.log(`🏯【${s.name}】經營洞天福地，${BUILDING_TYPES[key].icon}${BUILDING_TYPES[key].name}升至 Lv.${s.buildings[key]}（耗靈石 ${cost.toLocaleString()}），${BUILDING_TYPES[key].desc}。`,'good');
        }
      }
    }
    // 建築維護：無力維護時緩慢荒廢
    const upkeep=this.buildingTotal(s)*14*this.market.priceIndex;
    if(upkeep>0){
      if((s.wealth||0)>=upkeep)s.wealth-=upkeep;
      else if(this.chance(0.10))this.damageBuildings(s,1,'無力維護');
    }
    this.refreshSectVein(s);
  }
  veinYear(){ // 無主靈脈休養恢復；復甦週期到則天地靈脈復甦/龍脈現世；妖王盤踞者被抽取靈氣
    for(const t of this.tiles){
      if(!t.veinGrade||t.sectId)continue;
      t.veinQi=Math.min(VEIN_QI_MAX,(t.veinQi||0)+0.35+t.veinGrade*0.08+this.qi*0.12);
      if(t.veinQi>=45)t.veinExhausted=false;
    }
    this.veinRevivalYear(); // 復甦先於宗門開採：新生/回升靈脈本年即可經營
    for(const s of this.sects)this.sectVeinYear(s);
  }
  caveExploreYear(){ // 散修洞府遺跡探索（與秘境分開：小機緣、小風險）
    if(!this.chance(0.07))return;
    const sites=this.tiles.filter(t=>(t.resource==='ruin'||t.resource==='paradise')&&!t.sectId);
    if(!sites.length)return;
    const owner=this.basinOwner();
    const pool=this.livingCultivators().filter(a=>!a.sectId&&a.realm>=1&&!this.isSecluded(a));
    const a=owner&&!owner.sectId&&this.chance(0.35)?owner:(pool.length?this.pick(pool):null);
    if(!a)return;
    const t=this.pick(sites);
    a.x=t.x;a.y=t.y;
    this.stats.caveExplorations=(this.stats.caveExplorations||0)+1;
    if(this.chance(0.08)){
      a.injuredUntil=Math.max(a.injuredUntil||0,this.year+this.ri(1,4));
      a.progress=Math.max(0,a.progress-0.15);
      if(a.realm>=3||this.basin?.id===a.id)
        this.log(`🕳 散修 ${a.name} 探索${RESOURCES[t.resource].name}時觸動禁制，重傷遁走。`,'bad');
      if(this.basin?.id===a.id)this.basinNote(a,'探索洞府遺跡觸動禁制，重傷而歸。','bad');
      return;
    }
    a.progress+=0.22+this.rng()*0.35;a.luck=Math.min(2.6,a.luck+0.04);
    if(t.veinGrade)t.veinQi=Math.max(0,t.veinQi-2);
    if(this.chance(0.10))this.gainPersonalTechnique(a,this.rollTechniqueGrade('ruin'),'洞府遺跡');
    if(this.basin?.id===a.id){
      const got=this.ri(3,10);
      this.basin.stones=Math.min(100,this.basin.stones+got);
      this.basinNote(a,`探索${RESOURCES[t.resource].name}得機緣，仙盆靈石 +${got}。`);
    }else if(a.realm>=3||a.chosen){
      this.log(`🕳 散修 ${a.name} 探索${RESOURCES[t.resource].name}，得古修遺澤，修為精進。`,'good');
    }
  }

  placeVillages(){
    const pool=this.tiles.filter(t=>['plains','forest','beach','hill','bamboo'].includes(t.type)&&!t.resource);
    const usedNames=new Set();
    for(let i=0;i<30&&pool.length;i++){
      let best=null,bestScore=-1;
      for(let k=0;k<24;k++){
        const t=this.pick(pool);
        const dMin=this.villages.reduce((m,v)=>Math.min(m,Math.hypot(v.x-t.x,v.y-t.y)),999);
        const score=dMin+this.rng()*6+(t.type==='plains'?3:0);
        if(score>bestScore){bestScore=score;best=t}
      }
      if(!best)break;
      let name;do{name=this.pick(VILLAGE_PRE)+this.pick(VILLAGE_SUF)}while(usedNames.has(name));
      usedNames.add(name);
      const pop=this.ri(600,9000);
      const v={id:this.nextId++,name,x:best.x,y:best.y,pop,capacity:pop*this.ri(3,7)};
      best.village=v; this.villages.push(v);
    }
  }
  newName(){return this.pick(SURNAMES)+this.pick(GIVEN)}
  seedPeople(){
    for(const v of this.villages){
      const n=Math.max(6,Math.round(v.pop/450));
      for(let i=0;i<n;i++)this.agents.push(this.makeMortal(v,this.ri(1,62)));
    }
    // 開局已有少數散修
    for(let i=0;i<14;i++){
      const a=this.pick(this.agents.filter(p=>p.age>16&&p.age<50));
      if(a)this.awaken(a,true);
    }
  }
  makeMortal(village,age){
    const name=this.newName();
    return {id:this.nextId++,name,age:age||0,realm:0,progress:0,
      root:null,body:null,luck:0.5+this.rng()*1.3,sectId:null,
      x:village.x,y:village.y,villageId:village.id,alive:true,peak:0,karmaGood:0,karmaBad:0,
      regionId:(this.regionAt(village.x,village.y)||{}).id??null, // 出生州（靈根屬性偏向；舊存檔載入時依所在格補齊）
      familySurname:name[0],familyId:null,family:null,generation:1,birthYear:this.year-(age||0),
      parentIds:[],parentNames:[],childrenIds:[],childrenCount:0,
      partnerId:null,partnerName:null,partnerSince:null,partnerBond:0,partnerOrigin:null,
      formerPartnerName:null,widowedYear:null,mourningUntil:0,heartSealed:false,injuredUntil:0,
      masterId:null,masterName:null,masterSince:null,masterBond:0,masterOrigin:null,
      formerMasterId:null,formerMasterName:null,discipleIds:[],
      daoHeart:null,bottleneck:0,seclusionUntil:0,seclusionSince:0,
      aspiration:null,aspirationSince:0,lifeLog:[],
      seclusionCooldownUntil:0,enlightenments:0};
  }
  /* 依權重選屬性（單次 RNG，與舊 pick 同次數，不擾動世界軌跡） */
  pickWeightedElement(elements,weights){
    const total=elements.reduce((sum,el)=>sum+(weights[el]||1),0);
    let r=this.rng()*total;
    for(const el of elements){r-=(weights[el]||1);if(r<=0)return el;}
    return elements[elements.length-1];
  }
  agentRegionId(a){
    if(a&&Number.isInteger(a.regionId)&&this.regions&&this.regions[a.regionId])
      return a.regionId;
    const reg=a?this.regionAt(a.x,a.y):null;
    return reg?reg.id:null;
  }
  /* 靈根：品階權重恆定（金字塔不變）；出生州只偏屬性分布（有界） */
  rollRoot(regionId){
    const total=ROOT_GRADES.reduce((s,g)=>s+g.weight,0);
    let r=this.rng()*total,grade=ROOT_GRADES[0];
    for(const g of ROOT_GRADES){r-=g.weight;if(r<=0){grade=g;break}}
    const region=Number.isInteger(regionId)?this.ensureRegions()[regionId]:null;
    let element;
    if(grade.name==='變異靈根'){
      const weights={};
      if(region&&region.mutantElement)
        weights[region.mutantElement]=1+Math.min(REGION_ROOT_BIAS,REGION_ROOT_BIAS_CAP);
      element=this.pickWeightedElement(MUTANT_ELEMENTS,weights);
    }else if(grade.name==='混沌靈根')element='混沌';
    else element=this.pickWeightedElement(ROOT_ELEMENTS,region?region.rootWeights:{});
    return {grade:grade.name,element,mult:grade.mult,
      label:(grade.name==='雜靈根'||grade.name==='三靈根'||grade.name==='雙靈根')
        ?element+'系'+grade.name:element+grade.name.replace('靈根','')+'靈根'};
  }
  awaken(a,silent){
    const presetRoot=a.root,presetBody=a.body; // 子嗣/氣運之子預設靈根體質不被重擲覆蓋
    a.realm=1;a.progress=0;a.root=presetRoot||this.rollRoot(this.agentRegionId(a));a.peak=1;
    this.ensureDaoFields(a); // 覺醒時依業力/封心推導道心（子嗣/轉世承業力）
    this.ensureAspiration(a); // 覺醒即立志（依當下際遇確定性推導）
    if(a.chosen||a.body||(a.root&&a.root.mult>=1.8))this.lifeNote(a,'覺醒'+(a.root?a.root.label:'靈根')+'，踏入煉氣期，立志【'+ASPIRATIONS[a.aspiration].label+'】。',true);
    if(!presetBody&&this.chance(0.012))a.body=this.pick(SPECIAL_BODIES);
    this.cumulative[1]++;this.totalAwakened++;
    const notable=a.root.mult>=1.8||a.body;
    if(!silent&&(notable||this.chance(0.12))){
      this.log(`${a.name}（${a.age}歲）覺醒${a.root.label}${a.body?'，身具'+a.body.name:''}，踏入煉氣期。`,
        notable?'good':'');
    }
    this.onAwaken(a);
    return a;
  }
  onAwaken(a){ // 子嗣覺醒：拜師、歸宗、天才引各宗爭搶
    if(!a.parentIds||!a.parentIds.length)return;
    this.stats.childrenAwakened=(this.stats.childrenAwakened||0)+1;
    const parents=a.parentIds.map(id=>this.agents.find(p=>p.id===id)).filter(p=>p&&p.alive);
    const genius=(a.root&&a.root.mult>=2.3)||!!a.body;
    if(genius)this.stats.geniusChildren=(this.stats.geniusChildren||0)+1;
    const parentSect=parents.map(p=>p.sectId?this.sectById(p.sectId):null).find(Boolean);
    if(genius&&this.sects.length>=2&&this.chance(0.75)){
      const contenders=[...this.sects].sort((x,y)=>this.sectStrength(y)-this.sectStrength(x)).slice(0,3);
      const chosenSect=parentSect&&this.chance(0.45)?parentSect:this.pick(contenders);
      a.sectId=chosenSect.id;a.x=chosenSect.x;a.y=chosenSect.y;
      const master=parents.find(p=>p.realm>=3)||chosenSect.strongest;
      if(!(master&&this.formMasterDisciple(master,a,'天才爭搶')))
        this.trySectMaster(a,chosenSect,'天才爭搶');
      chosenSect.fame=(chosenSect.fame||0)+6;
      this.log(`天才子嗣出世！${parents.map(p=>p.name).join('與')}之子 ${a.name} 覺醒${a.root?a.root.label:''}${a.body?'，身具'+a.body.name:''}，${contenders.map(s=>'【'+s.name+'】').join('')}爭相收徒，最終拜入【${chosenSect.name}】${a.masterName?'，師從'+a.masterName:''}。`,'major');
    }else if(parentSect&&this.chance(0.68)){
      a.sectId=parentSect.id;a.x=parentSect.x;a.y=parentSect.y;
      const master=parents.find(p=>p.realm>=2)||parentSect.strongest;
      if(!(master&&this.formMasterDisciple(master,a,(a.parentIds||[]).includes(master.id)?'血脈傳承':'同宗長老收徒')))
        this.trySectMaster(a,parentSect,'同宗長老收徒');
      if(genius)this.log(`${a.name} 承父母血脈覺醒${a.root?a.root.label:''}，拜入【${parentSect.name}】${a.masterName?'，師從'+a.masterName:''}。`,'good');
    }else{
      const master=parents.find(p=>p.realm>=2);
      if(master)this.formMasterDisciple(master,a,'血脈傳承');
    }
  }

  /* ============ 每年推進 ============ */
  sectById(id){if(this._sectMap&&this._sectMap.has(id))return this._sectMap.get(id);return this.sects.find(s=>s.id===id)}
  basinOwner(){
    return this.basin?.id ? this.agents.find(a=>a.id===this.basin.id&&a.alive&&a.realm>0) : null;
  }
  canInherit(a){
    return a.alive&&a.realm===0&&!a.root&&!a.pendingAwaken&&a.age>=6&&a.age<=40;
  }
  basinNote(a,text,kind='good'){
    const line=a.name+'（'+a.age+'歲）'+text;
    this.basin.notes.unshift('第'+this.year+'年 · '+line);
    this.basin.notes.length=Math.min(40,this.basin.notes.length);
    this.log('聚寶仙盆 · '+line,kind);
  }
  ensureBasinState(){
    if(!this.basin||typeof this.basin!=='object')return null;
    const b=this.basin;
    b.stones=Number.isFinite(b.stones)?Math.max(0,Math.min(100,Math.floor(b.stones))):0;
    if(!Array.isArray(b.notes))b.notes=[];
    b.notes=b.notes.filter(t=>typeof t==='string').slice(0,40);
    if(b.autoChoice===undefined)b.autoChoice=true; // 預設自行選機緣，不需玩家微操
    b.autoChoice=!!b.autoChoice;
    if(!BASIN_PERSONALITIES.includes(b.personality))b.personality='穩健';
    if(b.tendency&&!BASIN_OPPORTUNITIES[b.tendency])b.tendency=null;
    b.tendencyUntil=Number.isFinite(b.tendencyUntil)?b.tendencyUntil:0;
    if(b.tendencyUntil<=this.year)b.tendency=null;
    b.nextOpportunityYear=Number.isFinite(b.nextOpportunityYear)?b.nextOpportunityYear:this.year+4;
    if(b.pendingOpportunity&&(!Array.isArray(b.pendingOpportunity.options)
      ||!b.pendingOpportunity.options.length))b.pendingOpportunity=null;
    if(b.pendingOpportunity)b.pendingOpportunity.options=
      [...new Set(b.pendingOpportunity.options.filter(k=>BASIN_OPPORTUNITIES[k]))].slice(0,3);
    if(b.pendingOpportunity&&!b.pendingOpportunity.options.length)b.pendingOpportunity=null;
    b.guardCharges=Math.max(0,Math.min(1,Math.floor(b.guardCharges||0)));
    b.guardUntil=Number.isFinite(b.guardUntil)?b.guardUntil:0;
    if(b.guardUntil<=this.year)b.guardCharges=0;
    if(!b.cooldowns||typeof b.cooldowns!=='object'||Array.isArray(b.cooldowns))b.cooldowns={};
    for(const k of Object.keys(BASIN_INTERVENTIONS))
      b.cooldowns[k]=Number.isFinite(b.cooldowns[k])?b.cooldowns[k]:0;
    b.autoChoices=Math.max(0,Math.floor(b.autoChoices||0));
    b.lastChoice=typeof b.lastChoice==='string'?b.lastChoice:null;
    return b;
  }
  bindBasin(id){
    const a=this.agents.find(p=>p.id===id);
    if(this.basinOwner()||this.merit<40||!a||!this.canInherit(a))return false;
    this.merit-=40;
    a.root={grade:'雜靈根',element:'五行',label:'五行雜靈根',mult:ROOT_GRADES[0].mult};
    this.awaken(a,true);
    // 性格由氣運/業力/道心傾向推導（確定性優先，綁定時定型）
    const personality=this.karmaNet(a)>=30?'重情':a.luck>=1.55?'趨利'
      :this.daoHeartOf(a)>=68?'求道':a.age<=14?'進取':'穩健';
    this.basin={id:a.id,stones:10,notes:this.basin?.notes||[],autoChoice:true,
      personality,tendency:null,tendencyUntil:0,nextOpportunityYear:this.year+this.ri(3,6),
      pendingOpportunity:null,guardCharges:0,guardUntil:0,cooldowns:{},autoChoices:0,lastChoice:null};
    this.basinNote(a,'以五行雜靈根踏入煉氣期，仙盆認主，得下品靈石 10 枚。性情'+personality+'，機緣將至時會自行抉擇。','major');
    return true;
  }
  releaseBasin(a,reason){
    if(this.basin?.id!==a.id)return;
    this.ensureBasinState();
    this.basinNote(a,'於'+REALMS[a.realm].name+reason+'，仙盆歸隱。','major');
    this.basin.id=null;this.basin.stones=0;this.basin.pendingOpportunity=null;
    this.basin.guardCharges=0;this.basin.tendency=null;
  }
  basinPartnerCandidate(a){
    if(!a||a.partnerId||a.heartSealed||a.realm<2)return null;
    const pool=this.agents.filter(p=>p.alive&&p.id!==a.id&&p.realm>=2&&!p.partnerId
      &&!p.heartSealed&&Math.abs(p.realm-a.realm)<=2);
    // partnerCompatible 含正魔小機率擲骰；此處只做靜態篩選，結緣時再裁決
    const ok=pool.filter(p=>!(a.parentIds||[]).includes(p.id)&&!(p.parentIds||[]).includes(a.id)
      &&!(a.familyId&&p.familyId===a.familyId)&&a.masterId!==p.id&&p.masterId!==a.id);
    return ok.length?ok.sort((x,y)=>(y.luck||1)-(x.luck||1))[0]:null;
  }
  basinOpportunityOptions(a){
    const b=this.ensureBasinState();if(!a||!b)return [];
    const kinds=['technique','pill','secret','seclusion'];
    if(!a.pet)kinds.push('beast');
    if(this.basinPartnerCandidate(a))kinds.push('partner');
    if(b.stones>=60&&a.realm<REALMS.length-1)kinds.push('refine'); // 平時煉化不佔機緣名額
    const score=k=>{
      let v=this.rng()*1.4;
      if(k==='pill'||k==='seclusion')v+=(a.bottleneck||0)/28;
      if(k==='technique')v+=a.realm<4?0.8:0.25;
      if(k==='secret')v+=(a.luck-1)*0.9+(this.karmaNet(a)<-30?0.5:0);
      if(k==='beast')v+=a.pet?-9:0.75;
      if(k==='partner')v+=0.55;
      if(k==='refine')v+=b.stones>=60?1.45:0.05; // 寶光外洩風險促使及時煉化，平時優先其他機緣
      const pref={穩健:['pill','seclusion','refine'],進取:['secret','technique','refine'],
        求道:['seclusion','technique'],重情:['partner','beast','pill'],
        趨利:['secret','refine','beast']}[b.personality]||[];
      if(pref.includes(k))v+=1.15;
      if(b.tendency===k)v+=4; // 天道傳音指引：主角原則上順指引而行
      if(this.daoHeartOf(a)<38&&(k==='seclusion'||k==='pill'))v+=0.8;
      return v;
    };
    return kinds.map(k=>[k,score(k)]).sort((x,y)=>y[1]-x[1]).slice(0,3).map(x=>x[0]);
  }
  applyBasinOpportunity(kind,source){
    const a=this.basinOwner(),b=this.ensureBasinState();
    if(!a||!b||!BASIN_OPPORTUNITIES[kind])return false;
    const meta=BASIN_OPPORTUNITIES[kind],strong=source==='gift';
    let text='';
    if(kind==='refine'){
      if(b.stones<30)return false;
      b.stones-=30;a.progress+=strong?0.34:0.25;
      a.bottleneck=Math.max(0,(a.bottleneck||0)-10);
      text='煉化 30 枚靈石，修為增進，瓶頸鬆動。';
    }else if(kind==='technique'){
      a.progress+=strong?0.34:0.16+this.rng()*0.12;
      a.bottleneck=Math.max(0,(a.bottleneck||0)-6);
      const sect=a.sectId?this.sectById(a.sectId):null;
      if(sect&&this.chance(strong?0.8:0.45))
        this.gainTechnique(sect,this.rollTechniqueGrade('ruin'),'主角機緣',{quiet:true});
      text='偶得古修玉簡，參悟功法，修為精進。';
    }else if(kind==='pill'){
      a.progress+=strong?0.32:0.15+this.rng()*0.10;
      a.bottleneck=Math.max(0,(a.bottleneck||0)-(strong?22:13));
      a.injuredUntil=0;text='服下靈果丹藥，傷勢盡復，瓶頸大鬆。';
    }else if(kind==='beast'){
      if(!a.pet){a.pet=this.pick(['赤焰虎','青鸞幼鳥','玄龜','九尾靈狐','雷鷹','碧水蛟','尋寶鼠']);
        text='與靈獸【'+a.pet+'】結緣，收為夥伴。';}
      else text='靈獸【'+a.pet+'】尋得靈草，助其修行。';
      a.luck=Math.min(2.8,(a.luck||1)+0.08);a.progress+=0.10;
    }else if(kind==='partner'){
      const mate=this.basinPartnerCandidate(a);
      if(mate&&this.formPartner(a,mate,'機緣相遇',{force:true}))
        text='機緣巧合，與'+mate.name+'結為道侶。';
      else{a.luck=Math.min(2.8,(a.luck||1)+0.06);a.progress+=0.08;
        text='紅塵歷練，道心愈發通透（緣分未至）。';}
    }else if(kind==='secret'){
      const danger=Math.max(0.05,0.24-(a.luck-1)*0.08-(strong?0.10:0));
      if(this.chance(danger)){
        a.injuredUntil=Math.max(a.injuredUntil||0,this.year+this.ri(1,3));
        a.bottleneck=Math.min(100,(a.bottleneck||0)+6);
        text='循秘境線索探險，觸動禁制重傷而歸，僅帶回殘篇。';
        a.progress+=0.12;
      }else{
        const got=this.ri(strong?12:6,strong?24:16);
        b.stones=Math.min(100,b.stones+got);a.progress+=strong?0.42:0.28;
        a.luck=Math.min(2.8,(a.luck||1)+0.05);
        text='循秘境線索得寶，仙盆靈石 +'+got+'，修為躍升。';
      }
    }else{ // seclusion
      this.adjustDaoHeart(a,strong?10:6);
      a.bottleneck=Math.max(0,(a.bottleneck||0)-(strong?24:14));
      a.progress+=strong?0.20:0.10;text='閉關悟道，道心清明，瓶頸消解。';
    }
    b.lastChoice=kind;b.pendingOpportunity=null;
    if(source!=='auto-refine')b.nextOpportunityYear=this.year+this.ri(4,9);
    if(source==='auto'||source==='auto-refine'){b.autoChoices++;this.stats.basinAutoChoices=(this.stats.basinAutoChoices||0)+1;}
    if(source==='manual')this.stats.basinManualChoices=(this.stats.basinManualChoices||0)+1;
    const who=source==='auto-refine'?'靈石將滿，自行煉化避寶光：':source==='auto'?'自行抉擇機緣「'+meta.name+'」：'
      :source==='gift'?'蒙天道賜下機緣「'+meta.name+'」：':'抉擇機緣「'+meta.name+'」：';
    this.basinNote(a,who+text,source==='gift'?'major':'good');
    if(a.progress>=1&&a.alive)this.attemptBreakthrough(a);
    return true;
  }
  basinOpportunityYear(){
    const a=this.basinOwner(),b=this.ensureBasinState();
    if(!a||!b||this.year<b.nextOpportunityYear||b.pendingOpportunity)return;
    const options=this.basinOpportunityOptions(a);
    if(!options.length)return;
    if(b.autoChoice)this.applyBasinOpportunity(options[0],'auto');
    else{
      b.pendingOpportunity={year:this.year,options};
      this.basinNote(a,'機緣將至（'+options.map(k=>BASIN_OPPORTUNITIES[k].name).join('／')
        +'），靜候天道抉擇。','major');
    }
  }
  chooseBasinOpportunity(kind){
    const b=this.ensureBasinState();
    if(!b||!b.pendingOpportunity||!b.pendingOpportunity.options.includes(kind))return false;
    return this.applyBasinOpportunity(kind,'manual');
  }
  setBasinAutoChoice(on){
    const b=this.ensureBasinState();if(!b||!this.basinOwner())return false;
    b.autoChoice=!!on;
    if(b.autoChoice&&b.pendingOpportunity)
      this.applyBasinOpportunity(b.pendingOpportunity.options[0],'auto');
    return true;
  }
  basinInterveneInfo(action,arg){
    const a=this.basinOwner(),b=this.ensureBasinState(),meta=BASIN_INTERVENTIONS[action];
    if(!meta)return {ok:false,reason:'未知干預',cost:0,cooldownUntil:0};
    if(!a||!b)return {ok:false,reason:'尚無主角',cost:meta.cost,cooldownUntil:0};
    const cd=b.cooldowns[action]||0;
    if(action==='gift'&&arg&&!BASIN_OPPORTUNITIES[arg])
      return {ok:false,reason:'機緣方向無效',cost:meta.cost,cooldownUntil:cd};
    if(action==='gift'&&arg==='refine'&&b.stones<30)
      return {ok:false,reason:'靈石不足 30',cost:meta.cost,cooldownUntil:cd};
    if(action==='gift'&&arg==='partner'&&!this.basinPartnerCandidate(a))
      return {ok:false,reason:'暫無合適道侶緣分',cost:meta.cost,cooldownUntil:cd};
    if(action==='guard'&&b.guardCharges>0&&b.guardUntil>this.year)
      return {ok:false,reason:'護道已生效至第 '+b.guardUntil+' 年',cost:meta.cost,cooldownUntil:cd};
    if(this.year<cd)return {ok:false,reason:'冷卻至第 '+cd+' 年',cost:meta.cost,cooldownUntil:cd};
    if(this.merit<meta.cost)return {ok:false,reason:'功德不足',cost:meta.cost,cooldownUntil:cd};
    return {ok:true,reason:'',cost:meta.cost,cooldownUntil:cd};
  }
  basinIntervene(action,arg){
    const a=this.basinOwner(),b=this.ensureBasinState();
    const info=this.basinInterveneInfo(action,arg);
    if(!info.ok)return false;
    const meta=BASIN_INTERVENTIONS[action];
    this.merit-=meta.cost;b.cooldowns[action]=this.year+meta.cooldown;
    this.stats.basinInterventions=(this.stats.basinInterventions||0)+1;
    if(action==='gift'){
      const kind=arg&&BASIN_OPPORTUNITIES[arg]?arg:this.basinOpportunityOptions(a)[0];
      return this.applyBasinOpportunity(kind,'gift');
    }
    if(action==='trial'){
      this.stats.basinTrials=(this.stats.basinTrials||0)+1;
      const p=Math.max(0.25,Math.min(0.88,0.48+(a.luck-1)*0.16
        +(this.daoHeartOf(a)-55)/180+a.realm*0.012));
      if(this.chance(p)){
        a.progress+=0.38;this.adjustDaoHeart(a,7);
        a.bottleneck=Math.max(0,(a.bottleneck||0)-12);
        a.luck=Math.min(2.8,(a.luck||1)+0.06);
        this.basinNote(a,'蒙天道降下考驗，於強敵與心魔磨礪中勝出，修為與道心俱進。','major');
        if(a.progress>=1)this.attemptBreakthrough(a);
      }else{
        a.injuredUntil=Math.max(a.injuredUntil||0,this.year+this.ri(2,4));
        a.bottleneck=Math.min(100,(a.bottleneck||0)+10);this.adjustDaoHeart(a,-5);
        a.progress=Math.max(0,a.progress-0.08);
        this.basinNote(a,'天道考驗未過，重傷閉關療養，道心受挫。','bad');
      }
      return true;
    }
    if(action==='guard'){
      b.guardCharges=1;b.guardUntil=this.year+30;
      this.basinNote(a,'蒙天道護道：三十年內可擋一次死劫。','major');return true;
    }
    if(action==='enlighten'){
      this.adjustDaoHeart(a,12);a.bottleneck=Math.max(0,(a.bottleneck||0)-18);
      a.progress+=0.14;this.basinNote(a,'蒙天道點化，悟性大開，道心通明。','major');
      if(a.progress>=1)this.attemptBreakthrough(a);return true;
    }
    if(action==='fortune'){
      const delta=arg==='down'?-0.22:0.28;
      a.luck=Math.max(0.35,Math.min(2.8,(a.luck||1)+delta));
      this.basinNote(a,delta>0?'蒙天道改運，氣運陡增。':'天道撥動命盤，氣運暫衰，磨礪其心。',
        delta>0?'major':'bad');return true;
    }
    if(action==='guidance'){
      const kind=arg&&BASIN_OPPORTUNITIES[arg]?arg:'technique';
      b.tendency=kind;b.tendencyUntil=this.year+25;
      b.nextOpportunityYear=Math.min(b.nextOpportunityYear,this.year+2);
      this.basinNote(a,'聞天道傳音指引，下次機緣傾向「'+BASIN_OPPORTUNITIES[kind].name+'」。','major');
      return true;
    }
    return false;
  }
  basinYear(){
    const a=this.basinOwner();
    if(!a)return;
    const b=this.ensureBasinState();
    b.stones=Math.min(100,b.stones+1+Math.floor(b.stones/10));
    this.basinOpportunityYear();
    if(!a.alive)return; // 自行機緣衝關可能隕落
    if(b.stones>=60&&this.chance(0.08)){
      const rivals=this.agents.filter(p=>p.alive&&p.realm>a.realm&&(!a.sectId||p.sectId!==a.sectId));
      if(!rivals.length)return;
      const rival=this.pick(rivals);
      b.stones-=30;
      this.basinNote(a,'寶光外洩，遭'+REALMS[rival.realm].name+'修士'+rival.name+'奪走 30 枚靈石。','bad');
    }
  }
  refineBasin(){
    const a=this.basinOwner();
    if(!a||this.basin.stones<30||a.realm>=REALMS.length-1)return false;
    return this.applyBasinOpportunity('refine','manual');
  }

  livingCultivators(){return this.agents.filter(a=>a.alive&&a.realm>=1)}
  population(){return this.villages.reduce((s,v)=>s+v.pop,0)}

  tick(){
    this.year++;
    // 靈氣潮汐
    this.qiTrend+=(this.rng()-0.5)*0.012;
    this.qiTrend*=0.985;
    this.qi=Math.max(0.45,Math.min(2.1,this.qi+this.qiTrend+(1.0-this.qi)*0.004+Math.sin(this.year/180)*0.0016));
    this.basinYear();
    this.merit=Math.min(200,this.merit+2);
    this.calamityYear(); // 天地量劫：預兆/進行/渡過（影響本年靈氣、衝突與獸潮）
    this.climateYear(); // 天時四季：遲滯轉換/分區年效應/旱澇蝗疫/賑災劫掠（城鎮結算前）

    // 村莊人口（聚合層）
    for(const v of this.villages){
      v.capacity*=1.00045; // 城鎮緩慢擴張，人口上限隨世紀成長
      const welfareF=0.94+(Number.isFinite(v.welfare)?v.welfare:60)/100*0.10; // 民生 60 為中性（0.945–1.038 封頂）
      const growth=v.pop*0.011*(1-v.pop/v.capacity)*(0.7+this.qi*0.3)*this.dynasty.prosperity*welfareF;
      v.pop=Math.max(80,Math.round(v.pop+growth+(this.rng()-0.5)*v.pop*0.01));
    }
    // 出生（具名個體，總量受控）
    const named=this.agents.length; // 近似具名總量（效能）
    if(named<620){
      const births=Math.min(14,Math.round(this.population()/9000)+this.ri(0,5));
      // 凡人夫妻亦生兒育女：部分具名新生兒有父母血脈，靈根覺醒率略高於常人
      const mortalParents=this.agents.filter(a=>a.alive&&a.realm===0&&a.age>=20&&a.age<=45);
      for(let i=0;i<births;i++){
        const v=this.pick(this.villages);const baby=this.makeMortal(v,0);
        if(mortalParents.length&&this.chance(0.18)){
          const par=this.pick(mortalParents);
          baby.name=(par.familySurname||par.name[0])+this.pick(GIVEN);
          baby.parentIds=[par.id];baby.parentNames=[par.name];
          baby.familySurname=par.familySurname||par.name[0];
          baby.familyId=par.familyId||par.id;baby.family=baby.familySurname+'氏';
          baby.generation=(par.generation||1)+1;baby.birthYear=this.year;
          par.childrenIds=par.childrenIds||[];par.childrenIds.push(baby.id);if(par.childrenIds.length>16)par.childrenIds.splice(0,par.childrenIds.length-16);
          par.childrenCount=(par.childrenCount||0)+1;
          if(this.chance(0.05)){baby.root=this.rollRoot(baby.regionId);baby.pendingAwaken=true;}
          this.stats.mortalChildrenBorn=(this.stats.mortalChildrenBorn||0)+1;
        }
        this.agents.push(baby);
      }
    }

    for(const a of this.agents){
      if(!a.alive)continue;
      a.age++;
      if(a.realm===0)this.mortalYear(a);else this.cultivatorYear(a);
    }
    if(this.year%5===0)this.agents=this.agents.filter(a=>a.alive||a.realm>=8); // 渡劫以上留名青史（其餘強者見隕落榜）
    this.poolYear();
    this.relationsYear(); // 戰鬥/結仇/同盟/尋仇/追殺令
    this.familyYear(); // 道侶兒女：結緣/感情/雙修/生育/親子事件/修真世家
    this.veinYear(); // 洞天福地・靈脈經營：開採/休養/建築（供本年產出與戰爭結算）
    this.caveExploreYear(); // 散修洞府遺跡探索
     this.sectYear();
    this.masterYear(); // 師徒傳承：拜師/傳功/護道/叛師/反目（依 sectYear 新局）
    this.governanceYear(true); // 宗門內政：掌門/長老/嫡傳/凝聚力/繼承爭議/內鬥分裂
this.demonYear(); // 妖族：妖王孕育/化形/獸潮/爭奪靈脈
this.demonCourtYear(); // 妖族王庭：立庭/繼承/人妖戰和/互市/勾結/化形入世
this.marketYear(); // 坊市：繁榮度與靈石物價隨勢力、供給、戰亂波動
if(this.year%50===0)this.holdTournament(); // 宗門大比：每 50 年一屆
    this.chosenYear();
     this.karmaYear(); // 業力因果：善惡報應、贖罪、圍剿、報恩
 this.daoYear(); // 閉關悟道：閉關起訖/頓悟、道心與瓶頸演化
 this.aspirationYear(); // 個人命運：志向轉移（遲滯+冷卻）與自主行動（封頂）
 this.ascensionYear(); // 飛升上界：渡劫期以上強者飛升，上界仙人降下仙緣/傳訊
    this.dynastyYear();
    this.worldEvents();
    this.townYear(); // 郡縣民生：階級升降/民生民怨糧倉/饑荒賑災/民變/遷徙/定都遷都
    this.cleanupRelations(); // tick 結束再裁決一次：本年後段系統新建的關係也不得同盟+仇敵並存
    this.normalizeMasterRelations(); // 年末師徒對稱/上限/禁忌再裁決（後段死亡/飛升/秘境亦涵蓋）
    this.governanceYear(false); // 年末內政修復：掌門必為在世宗門成員（後段隕落/飛升即補繼承）
    this.normalizeDaoState(); // 年末道心/瓶頸夾值、閉關到期/失效裁決（後段死亡/飛升亦涵蓋）
    this.normalizeAspirationState(); // 年末志向/生平年表/逝者入史裁決（上限與畸形值）
    this.normalizeVeinState(); // 年末靈脈靈氣/建築容量裁決（戰爭易主後亦有界）
    this.normalizeDemonCourtState(); // 年末王庭/化形身分/護宗立場裁決（失效參照清除）
    this.epochYear(); // 史官編年：里程碑（每年）＋紀元遲滯評估（每 10 年/重大事件例外）
  }

  /* 聚合弟子池：凡人測靈根→煉氣大軍，逐級淘汰形成金字塔 */
  poolYear(){
    const territory=this.sects.reduce((sum,s)=>sum+(s.territory?s.territory.size:0),0);
    const avgWealth=this.sects.length?this.sects.reduce((sum,s)=>sum+(s.wealth||0),0)/this.sects.length:0;
const recruit=1+Math.min(1.2,this.sects.length*0.05+territory/1400)+Math.min(0.25,avgWealth/60000); // 宗門招收弟子/測靈根，富宗招收更廣
 const townF=(this.towns&&Number.isFinite(this.towns.awakenFactor))
?Math.max(TOWN_AWAKEN_MIN,Math.min(TOWN_AWAKEN_MAX,this.towns.awakenFactor)):1; // 民生佳則測靈根者眾（封頂）
 const climateF=(this.climate&&Number.isFinite(this.climate.awakenFactor))
?Math.max(CLIMATE_AWAKEN_MIN,Math.min(CLIMATE_AWAKEN_MAX,this.climate.awakenFactor)):1; // 豐年弟子流入微增（封頂）
 const examF=(this.towns&&Number.isFinite(this.towns.examFactor))
?Math.max(EXAM_AWAKEN_MIN,Math.min(EXAM_AWAKEN_MAX,this.towns.examFactor)):1; // 書院興學，測靈根士子微增（封頂）
 const faithF=(this.towns&&Number.isFinite(this.towns.faithFactor))
?Math.max(FAITH_AWAKEN_MIN,Math.min(FAITH_AWAKEN_MAX,this.towns.faithFactor)):1; // 香火鼎盛，測靈根者微增（封頂）
 const tradeF=(this.towns&&Number.isFinite(this.towns.tradeFactor))
?Math.max(TRADE_AWAKEN_MIN,Math.min(TRADE_AWAKEN_MAX,this.towns.tradeFactor)):1; // 商路通達，測靈根者微增（封頂）
 const craftF=(this.towns&&Number.isFinite(this.towns.craftFactor))
?Math.max(CRAFT_AWAKEN_MIN,Math.min(CRAFT_AWAKEN_MAX,this.towns.craftFactor)):1; // 百工興盛，測靈根者微增（封頂）
 const inflow=this.population()*0.00012*this.qi*recruit*this.dynasty.prosperity
 *Math.max(0.95,Math.min(1.08,townF*climateF*examF*faithF*tradeF*craftF)); // 民生×天時×書院×香火×商路×百工合併再夾，避免回饋疊加失控
    this.pool[1]+=inflow; this.cumulative[1]+=Math.round(inflow); this.totalAwakened+=Math.round(inflow);
    const flow=(from,upRate,deathRate)=>{
      // 丹藥/法寶供給充足時，無名弟子突破率小幅提升（supplyBonus 上限 0.15）
      const up=this.pool[from]*upRate*(0.7+this.qi*0.3)*(1+this.supplyBonus+this.techniquePoolBonus);
      const dead=this.pool[from]*deathRate;
      this.pool[from]-=up+dead; this.pool[from+1]+=up;
      this.cumulative[from+1]+=Math.round(up);
    };
    flow(1,0.0026,0.016);  // 煉氣：多數終老或放棄，極少築基
    flow(2,0.0016,0.0075); // 築基
    flow(3,0.00028,0.0042); // 金丹
    flow(4,0.00012,0.0016); // 元嬰（聚合層止於此，化神以上皆具名）
    // 金丹池溢出轉化為具名精英（偶爾有無名金丹嶄露頭角）
    if(this.pool[3]>60&&this.agents.length<1050&&this.chance(0.25)){
      const v=this.pick(this.villages);const a=this.makeMortal(v,this.ri(60,220));
      a.realm=3;a.peak=3;a.root=this.rollRoot(a.regionId);this.pool[3]--;
      this.agents.push(a);
      this.log(`散修 ${a.name} 結丹成功，名動一方。`,'good');
    }
    for(let i=1;i<=4;i++)this.pool[i]=Math.max(0,this.pool[i]);
  }
  cultivatorTotal(){return this.livingCultivators().length+Math.round(this.pool[1]+this.pool[2]+this.pool[3]+this.pool[4])}
  dynastyYear(){
    const age=this.year-this.dynasty.since;
    if(age>140&&this.chance(0.004+(age-140)*0.00004)){
      const old=this.dynasty.name;
      let name=this.pick(DYNASTIES); if(name===old)name=this.pick(DYNASTIES);
      this.dynasty={name,since:this.year,prosperity:0.82};
      for(const v of this.villages)v.pop=Math.max(60,Math.round(v.pop*0.93));
      this.log(`凡人王朝更迭：${old}氣數已盡，${name}立國，天下初定、百廢待興。`,'major');
    }else{
      this.dynasty.prosperity=Math.max(0.8,Math.min(1.25,this.dynasty.prosperity+(this.rng()-0.47)*0.01));
      if(this.chance(0.004))this.log(`${this.dynasty.name}國力${this.dynasty.prosperity>1.05?'鼎盛，萬國來朝':'衰微，邊患四起'}，凡人${this.dynasty.prosperity>1.05?'安居樂業，靈根覺醒者漸多':'流離失所'}。`,this.dynasty.prosperity>1.05?'good':'bad');
    }
  }
  mortalYear(a){
    if(a.age>58&&this.chance((a.age-58)/38))return this.kill(a,'壽終正寢',false,{cat:'lifespan'});
    if(a.pendingAwaken&&a.age>=6){a.pendingAwaken=false;const r=a.root;this.awaken(a,true);a.root=r;
      if(!(a.parentIds&&a.parentIds.length&&((r&&r.mult>=2.3)||a.body)))
        this.log(`${a.name} ${a.parentNames&&a.parentNames.length?'出身'+(a.family||'修真家族')+'（'+a.parentNames.join('與')+'之子）':'出身修真家族'}，幼年便覺醒${r?r.label:'靈根'}。`,'good');return;}
    if(a.age>=5&&a.age<=42){
      const nearSpirit=this.tile(a.x,a.y)&&['spiritMt','bamboo','forest'].includes(this.tile(a.x,a.y).type);
      let p=0.0038*this.qi*a.luck*(nearSpirit?1.7:1);
      if(a.age>26)p*=0.35;
      if(this.chance(p))this.awaken(a);
    }
    if(this.chance(0.03)){const v=this.pick(this.villages);a.x=v.x;a.y=v.y;a.villageId=v.id;}
  }

  cultivationRate(a){
    let r=(a.root?a.root.mult:1)*(a.body?a.body.mult:1)*a.luck*this.qi;
    if(a.chosen)r*=1.35; // 氣運之子：天命所歸，修煉速度遠勝常人
    if(a.sectId){r*=1.55;const s=this.sectById(a.sectId);
      if(s&&s.professions)r*=1+Math.min(0.35,s.professions*0.05);
      if(s)r*=1+(s.pillBonus||0)*0.6+(s.artifactBonus||0)*0.4+(s.techniqueBonus||0)
        +(s.veinBonus||0)+(((s.buildings&&s.buildings.arena)||0)*0.004)
        +(((s.cohesion===undefined?55:s.cohesion)-50)*0.0006); // 丹藥/法寶/功法/靈脈/演武場＋凝聚力
      const tt=this.tile(a.x,a.y);
      if(tt&&tt.sectId===a.sectId&&tt.resource)r*=1.3; // 宗門領地內的資源加成
    }
     if(a.technique)r*=1+a.technique.grade*0.025; // 個人功法（仙階封頂約+12.5%）
r*=1+0.06*this.karmaFactor(a); // 功德護持道心清明；業障纏身修煉滯澀（±6% 封頂）
if(a.partnerId)r*=1.02+Math.min(0.03,Math.max(0,(a.partnerBond||50))/100*0.03); // 雙修功法：感情越深加成越高（封頂+5%）
if(a.masterId)r*=1+this.masterBonus(a); // 師尊傳功指點（封頂+6%，見 masterBonus）
if(a.heartSealed)r*=1.12; // 封心絕情：斷情絕愛，修煉加速（心魔另增）
if(this.isSecluded(a))r*=1+SECLUSION_RATE_BONUS; // 閉關悟道：心無旁騖（封頂+18%）
r*=1+(this.daoHeartOf(a)-DAO_HEART_DEFAULT)/100*0.04; // 道心清明修煉順（約±1.8%）
if((a.progress||0)>0.7&&(a.bottleneck||0)>0)r*=1-Math.min(0.05,(a.bottleneck||0)/100*0.05); // 瓶頸滯澀（封頂-5%）
if(a.clanTier)r*=1+Math.min(0.03,a.clanTier*0.01); // 世家底蘊供養
if((a.injuredUntil||0)>this.year)r*=0.55; // 重傷未癒，道侶療傷可縮短
const aSectK=a.sectId?this.sectById(a.sectId):null;
if(aSectK&&aSectK.evil&&(a.karmaBad||0)>=60)r*=1+Math.min(0.15,(a.karmaBad-100)/4000); // 魔道業火：以業障為薪，修煉加速但劫更重
const t=this.tile(a.x,a.y);
if(t){
if(t.type==='spiritMt')r*=1.45;
      if(t.resource==='paradise')r*=1.8;
      if(t.resource==='dragonVein')r*=2.0;
      if(t.resource==='spring'||t.resource==='herb')r*=1.25;
      if(t.veinGrade)r*=1+Math.min(0.22,t.veinGrade*0.028*((t.veinQi||0)/100)); // 靈脈品階×靈氣濃度
      if(t.qiBoost>0)r*=1+t.qiBoost;
    }
    if(this.basin?.id===a.id)r*=4;
    return r*0.30; // 整體節奏校準：多重加成疊加後仍需漫長歲月
  }

  cultivatorYear(a){
    const realm=REALMS[a.realm];
    // 壽元
    if(a.age>realm.life*0.92&&this.chance(0.10+(a.age/realm.life-0.92)*2)){
      return this.kill(a,'壽元耗盡，坐化而去',a.realm>=4,{cat:a.realm>=6?'sitting':'lifespan'});
    }
 // 走火入魔 / 心魔：惡業招心魔，善業鎮道心
const daoH=this.daoHeartOf(a);
const heartP=Math.min(0.01,0.0016*(1+0.9*Math.max(0,-this.karmaFactor(a)))*(1-0.45*Math.max(0,this.karmaFactor(a)))*(a.heartSealed?2.2:1)*(a.partnerId?1-Math.min(0.35,Math.max(0,(a.partnerBond||50))/100*0.35):1)
*(1+Math.max(0,45-daoH)/45*0.9)*(1-Math.max(0,daoH-70)/30*0.35) // 道心低招心魔、道心高鎮心魔
*(1+Math.min(100,a.bottleneck||0)/100*0.35)*(this.isSecluded(a)?0.55:1)); // 瓶頸鬱結招心魔；閉關靜修壓制
if(this.chance(heartP)){
this.stats.heartDemonEvents=(this.stats.heartDemonEvents||0)+1;
if((a.karmaBad||0)>=50)this.stats.karmaHeartDemons++;
this.adjustDaoHeart(a,-5);a.bottleneck=Math.min(100,(a.bottleneck||0)+8);
      if(this.chance(0.35)){this.stats.deviationDeaths=(this.stats.deviationDeaths||0)+1;
        return this.kill(a,daoH<30?'道心崩潰，心魔噬體，走火入魔而亡':'走火入魔，爆體而亡',a.realm>=3,{cat:'deviation'});}
      a.progress=Math.max(0,a.progress-0.4);
      if(a.realm>=4)this.log(`${a.name} 心魔入侵，道心受損（道心${Math.round(this.daoHeartOf(a))}），閉關三年方才壓制。`,'bad');
    }
    // 奪舍（高階老怪對低階下手，罕見）
    if(a.realm<=2&&this.chance(0.00035)){
      return this.kill(a,'遭老怪奪舍，神魂俱滅',true,{cat:'possession'});
    }
     // 修心贖罪 / 行善積德：業障深重者偶爾閉關贖罪，代價是修為停滯
if((a.karmaBad||0)>=50&&this.chance(0.010)){
const shed=Math.min(a.karmaBad,this.ri(10,30));
a.karmaBad-=shed;a.progress=Math.max(0,a.progress-0.25);this.stats.karmaAtonements++;
this.adjustDaoHeart(a,3);a.bottleneck=Math.max(0,(a.bottleneck||0)-10); // 修心贖罪，道心漸明、瓶頸鬆動
if(a.realm>=4)this.log(`${a.name} 業障深重，閉關修心贖罪，散去惡業 ${shed}，道心漸明。`,'good');
}else if(a.realm>=2&&this.chance(0.010)){
const sect=a.sectId?this.sectById(a.sectId):null;
if(sect&&sect.evil)this.addKarma(a,0,this.ri(3,8)); // 魔道日常作惡，業障漸積
else this.addKarma(a,this.ri(1,5),0); // 護佑凡人/傳道授業，善業漸積
}
// 遷移：尋靈地 / 入宗門（閉關中不問世事：不遷移、不入宗、不兼修、不收靈獸）
    const secluded=this.isSecluded(a);
    if(!secluded&&this.chance(0.05))this.wander(a);
    if(!secluded&&!a.sectId&&this.sects.length&&this.chance(this.sects.length<=2&&a.realm>=3?0.022:0.06))this.joinSect(a); // 宗門稀少時高階散修保留開宗機會
    if(!secluded&&a.realm>=2&&!a.profession&&this.chance(0.01)){
      a.profession=this.pick(PROFESSIONS);
      if(a.realm>=3)this.log(`${a.name} 兼修${a.profession}之道，小有所成。`,'good');
    }
    if(!secluded&&a.realm>=2&&!a.pet&&this.chance(0.002)){
      a.pet=this.pick(['赤焰虎','青鸞幼鳥','玄龜','九尾靈狐','雷鷹','碧水蛟','尋寶鼠']);
      a.luck=Math.min(2.4,a.luck+0.08);
      this.log(`${a.name} 收服靈獸【${a.pet}】為夥伴，戰力大增。`,'good');
    }
    // 道侶/兒女由 familyYear 中央處理（結緣途徑、感情、生育、世家）
    // 氣運之子奇遇不斷：墜崖得傳承、坊市撿漏、古洞府認主……
    if(!secluded&&a.chosen&&this.chance(0.02)){
      a.progress+=0.3;a.luck=Math.min(2.8,a.luck+0.05);
if(this.chance(0.35))this.gainPersonalTechnique(a,this.pick([3,3,4]),'奇遇傳承');
      this.log(`氣運之子 ${a.name} ${this.pick(['墜崖不死，反得上古傳承','於坊市低價淘得蒙塵古寶','誤入古修洞府，禁制自行開啟','救下重傷妖王，得其精血洗髓'])}，修為精進！`,'major');
    }
    if(a.realm>=REALMS.length-1)return; // 混元聖人，與天同壽
    a.progress+=this.cultivationRate(a)/REALMS[a.realm].years;
    if(a.progress>=1)this.attemptBreakthrough(a);
  }

  wander(a){
    // 傾向移往靈氣濃郁/有資源之地
    let best=this.tile(a.x,a.y),bestScore=this.tileScore(best);
    for(let i=0;i<8;i++){
      const t=this.pick(this.landTiles());
      const s=this.tileScore(t)+this.rng()*0.6;
      if(s>bestScore){bestScore=s;best=t}
    }
    if(best){a.x=best.x;a.y=best.y}
  }
  tileScore(t){
    if(!t)return -9;
    let s=t.type==='spiritMt'?1.2:t.type==='forest'||t.type==='bamboo'?0.5:0.1;
    if(t.resource)s+=['paradise','dragonVein'].includes(t.resource)?1.6:0.7;
    if(t.veinGrade)s+=t.veinGrade*0.28*((t.veinQi||0)/100); // 強者擇靈脈而居
    return s;
  }

  attemptBreakthrough(a){
    const from=a.realm,to=a.realm+1;
    // 心魔劫：道心低/瓶頸鬱結/惡業深重者衝關先過心魔（機率封頂，道侶師尊護法可壓制）
    const heartDemonP=this.heartDemonBreakP(a);
    if(heartDemonP>0&&this.chance(heartDemonP)){
      this.stats.heartDemonEvents=(this.stats.heartDemonEvents||0)+1;
      this.adjustDaoHeart(a,-4);a.bottleneck=Math.min(100,(a.bottleneck||0)+10);
      if(this.chance(0.18)){this.stats.deviationDeaths=(this.stats.deviationDeaths||0)+1;
        return this.kill(a,`衝擊${REALMS[to].name}時心魔劫至，道心崩潰，走火入魔而亡`,a.realm>=3,{cat:'deviation'});}
      a.progress=0.3;a.injuredUntil=Math.max(a.injuredUntil||0,this.year+this.ri(2,5));
      if(a.realm>=4||a.chosen)this.log(`😈 ${a.name} 衝擊【${REALMS[to].name}】時心魔劫至，幻象叢生，強行壓制後元氣大傷，道心受損（道心${Math.round(this.daoHeartOf(a))}），衝關功虧一簣。`,'major');
      return;
    }
    let p=REALMS[from].rate*(0.72+a.luck*0.28)*(a.root?Math.min(1.35,0.65+a.root.mult*0.28):1);
    if(a.sectId){p*=1.12;const s=this.sectById(a.sectId);
      if(s){
        p*=1+(s.pillBonus||0)+(s.artifactBonus||0)*0.5+(s.techniqueBonus||0)*0.7; // 丹藥護法、法寶鎮壓心魔、功法指引衝關
        const dose=Math.min(s.pills||0,1+from);         // 衝關實際消耗丹藥庫存
        s.pills-=dose;this.stats.pillsConsumed+=dose;
      }}
     p*=1+0.10*this.karmaFactor(a); // 功德金光護持衝關；業障纏身瓶頸更堅（±10%）
if(a.partnerId)p*=1+0.01+Math.min(0.03,Math.max(0,(a.partnerBond||50))/100*0.03); // 道侶護法衝關
if(a.masterId)p*=1+Math.min(0.04,this.masterBonus(a)*0.6); // 師尊傳功護持衝關（封頂+4%）
 if(a.body)p*=1.15;
if(a.chosen)p*=1.15;
if(a.technique)p*=1+a.technique.grade*0.02;
p*=this.breakthroughDaoFactor(a); // 瓶頸懲罰/全消加成＋道心加成（皆封頂，見 breakthroughDaoFactor）
    p=Math.min(0.97,p);
    a.progress=0;
    if(this.chance(p)){
      // 天劫
 if(to>=TRIBULATION_FROM){
let tribDeath=Math.max(0.02,0.30-to*0.018-(a.luck-1)*0.08);
if(a.chosen)tribDeath*=0.45; // 天道眷顧，雷劫亦留一線生機
const kf=this.karmaFactor(a);
tribDeath*=1-0.38*kf; // 善業減劫（功德金光）、惡業加重雷劫（業火焚身），±38% 封頂
if(a.partnerId)tribDeath*=1-Math.min(0.14,Math.max(0,(a.partnerBond||50))/100*0.14); // 道侶護法分擔天劫
if(a.masterId)tribDeath*=1-Math.min(0.08,Math.max(0,(a.masterBond||50))/100*0.08); // 師尊護道分擔天劫（封頂-8%）
const tribSect=a.sectId?this.sectById(a.sectId):null;
if(tribSect&&tribSect.evil&&(a.karmaBad||0)>=60)tribDeath*=1.18; // 魔道業火反噬
tribDeath*=1-Math.max(-1,Math.min(1,(this.daoHeartOf(a)-DAO_HEART_DEFAULT)/45))*DAO_HEART_TRIB_CAP; // 道心圓滿減劫、道心崩壞劫更重（±10%封頂）
if((a.bottleneck||0)>70)tribDeath*=1.05; // 瓶頸未破強行衝關，天劫反噬略重
tribDeath=Math.max(0.005,Math.min(0.85,tribDeath));
const bucket=this.karmaNet(a)<=-60?'Bad':this.karmaNet(a)>=60?'Good':'Neutral';
this.stats['tribAttempts'+bucket]++;
if(this.chance(tribDeath)){
this.stats['tribDeaths'+bucket]++;
          return this.kill(a,`渡${REALMS[to].name}天劫失敗，形神俱滅`,true,{cat:'tribulation'});
        }
      }
      if(this.basin?.id===a.id)this.basinNote(a,'突破至'+REALMS[to].name+'。','major');
      a.realm=to;a.peak=Math.max(a.peak,to);
      if(to>=3||a.chosen)this.lifeNote(a,'突破至【'+REALMS[to].name+'】。',true);
      this.adjustDaoHeart(a,2); // 破境明心，道心更堅
      a.bottleneck=Math.max(0,(a.bottleneck||0)*0.25-5); // 瓶頸隨破境大半消散
      this.cumulative[to]++;
      this.merit=Math.min(200,this.merit+to*1.5);
      if(to>=3){
        const omen=to>=10?'天地異象，紫氣東來三萬里！':to>=7?'天降甘霖，地湧金蓮。':to>=5?'風雲變色，靈氣成漩。':'';
        this.log(`${a.name} 突破至【${REALMS[to].name}】！${omen}`,to>=5?'major':'good');
      }else if(this.chance(0.25)){
        this.log(`${a.name} 築基成功，壽元大增。`,'good');
      }
      if(a.chosen&&[2,3,5,7,10,16].includes(to)){
        this.log(to>=16?`氣運之子 ${a.name} 登臨混元聖人，與天同壽，一代傳奇圓滿！`
          :to>=10?`氣運之子 ${a.name} 羽化飛升，成就真仙，舉世矚目！`
          :`氣運之子 ${a.name} 僅 ${a.age} 歲便踏入【${REALMS[to].name}】，同輩望塵莫及。`,'major');
      }
      // 開宗立派（氣運之子更易自立門戶；宗門稀少時門下強者亦可分宗自立，避免一家壟斷）
      if(to>=3&&!a.sectId&&this.sects.length<48
        &&this.chance(a.chosen?0.75:this.sects.length<4?0.58:0.38))this.foundSect(a);
      else if(to>=4&&a.sectId&&this.sects.length<6&&this.chance(0.20)){
        const oldSect=this.sectById(a.sectId);
        this.dissolveMasterDisciple(a,'出師自立'); // 出師另開一脈，師徒名分了結（情誼入 formerMaster）
        this.leaveSect(a,'自立門戶');
        this.log(`${a.name} 突破【${REALMS[to].name}】後自立門戶，離開${oldSect?'【'+oldSect.name+'】':'師門'}另開一脈。`,'major');
        this.foundSect(a);
      }
      if(a.sectId){const s=this.sectById(a.sectId);if(s&&a.realm>s.peakRealm)s.peakRealm=a.realm;}
    }else{
      a.progress=0.25;
      a.bottleneck=Math.min(100,(a.bottleneck||0)+12); // 衝關失敗，瓶頸更堅
      this.adjustDaoHeart(a,-1.5);
      if(this.chance(0.06))return this.kill(a,`衝擊${REALMS[to].name}失敗，反噬而亡`,a.realm>=4,{cat:'breakthrough'});
      if(a.realm>=5)this.log(`${a.name} 衝擊${REALMS[to].name}失敗，元氣大傷。`,'bad');
    }
  }

  kill(a,cause,notable,opts){
    if(!a.alive)return;
    // 天道護道：擋一次非壽元死劫（壽終/坐化不逆天改命）
    if(this.basin?.id===a.id){
      const b=this.ensureBasinState(),cat=opts&&opts.cat;
      if(b&&b.guardCharges>0&&b.guardUntil>this.year
        &&cat!=='lifespan'&&cat!=='sitting'){
        b.guardCharges=0;b.guardUntil=0;
        a.injuredUntil=Math.max(a.injuredUntil||0,this.year+this.ri(2,5));
        a.progress=Math.max(0,(a.progress||0)-0.15);
        a.bottleneck=Math.min(100,(a.bottleneck||0)+12);
        this.adjustDaoHeart(a,-4);
        this.stats.basinGuardSaves=(this.stats.basinGuardSaves||0)+1;
        this.basinNote(a,'死劫臨身（'+cause+'），天道護道金光擋下致命一擊，重傷保命。','major');
        return;
      }
    }
    this.releaseBasin(a,'隕落（'+cause+'）');
    a.alive=false;this.totalDeaths++;
    a.seclusionUntil=0;a.seclusionSince=0; // 隕落即出關，閉關狀態不殘留
    this.onMasterDeparture(a,'death',opts||{}); // 師尊隕落：衣缽傳承、弟子 formerMaster 留痕供復仇判定
    this.onLeaderDeparture(a,(opts&&opts.cat==='war')?'戰死':(opts&&(opts.cat==='sitting'||opts.cat==='lifespan'))?'坐化':'隕落');
    this.onFamilyDeath(a,cause,opts||{}); // 道侶殉情/復仇/封心、子女繼承遺產（殉情遞迴已防護）
    this.recordFallen(a,cause,opts);
    if(a.sectId){const s=this.sectById(a.sectId);if(s)s.members=Math.max(0,s.members-1)}
    if(a.chosen){
      this.chosenHistory.unshift({name:a.name,born:a.bornYear,died:this.year,peak:a.peak,cause});
      if(this.chosenHistory.length>12)this.chosenHistory.length=12;
      this.log(`氣運之子 ${a.name}（${REALMS[a.realm].name}，享年${a.age}歲）${cause}，一代天驕就此落幕，天地同悲。`,'major');
    }else if(notable||a.realm>=5){
      this.log(`${a.name}（${REALMS[a.realm].name}，享年${a.age}歲）${cause}。`,'bad');
    }
    if(a.realm>=6&&this.chance(0.6)){
      const t=this.tile(a.x,a.y);
      if(t&&t.type!=='ocean'&&!t.resource){
        t.resource=this.chance(0.5)?'ruin':'paradise';
        if(t.resource==='paradise'){t.veinGrade=Math.max(t.veinGrade||0,3);t.veinQi=Math.max(t.veinQi||0,78);t.caveLevel=0;}
        this.log(`${a.name} 坐化之地化為${RESOURCES[t.resource].name}，留待後世有緣人。`,'major');
      }
    }
  }

  foundSect(founder){
    const evil=this.chance(0.22);
    const name=evil?this.pick(EVIL_SECTS):this.pick(SECT_PRE)+this.pick(SECT_SUF);
    if(this.sects.some(s=>s.name===name))return;
    // 強者擇靈地開宗：搜尋資源豐富、靈氣濃郁之地為山門
    let home=this.tile(founder.x,founder.y),bestScore=-1;
    for(let i=0;i<260;i++){
      const t=this.pick(this.landTiles());
      if(t.type==='ocean'||t.sectId)continue;
      const score=this.tileScore(t)*3+(t.resource?2.2:0)+this.rng()*1.2
        -Math.hypot(t.x-founder.x,t.y-founder.y)*0.015;
      if(score>bestScore){bestScore=score;home=t}
    }
    founder.x=home.x;founder.y=home.y;
    const sect={id:this.nextSectId++,name,evil,
      alignment:evil?'魔道':(this.chance(0.3)?'中立':'正道'),
      color:SECT_COLORS[(this.nextSectId-2)%SECT_COLORS.length],
      founder:founder.name,founded:this.year,
      x:home.x,y:home.y,members:1,peakRealm:founder.realm,prestige:founder.realm*10,
      territory:new Set(),radius:2,disciples:0,professions:0,resources:0,resByType:{},
      buildings:{herbGarden:0,alchemyRoom:0,library:0,arena:0,spiritArray:0},
      veinCount:0,veinBest:0,veinScore:0,veinAvgQi:0,veinBonus:0,dragonVeins:0,paradiseCount:0,
      pills:12,artifacts:4,pillBonus:0,artifactBonus:0,alchemists:0,forgers:0,
      fame:0,tournamentWins:0,techniques:[],techniqueBonus:0,
wealth:200+founder.realm*140,guardianBeast:null,guardianTier:0,
rank:0,rankScore:0,rankSince:this.year,arrayLevel:0,arrayMasters:0,
founderId:founder.id,leaderId:founder.id,leaderName:founder.name,leaderSince:this.year,
leaderGeneration:1,elderIds:[],heirId:null,cohesion:62,discipline:evil?38:58,
internalTension:8,pendingSuccession:null,lastSuccessionYear:this.year,lastSplitYear:-999,
splitFrom:null,
 karmaGood:Math.round((founder.karmaGood||0)*0.5),karmaBad:Math.round((founder.karmaBad||0)*0.5)}; // 創始人業力化為宗門共業
    this.sects.push(sect);if(this._sectMap)this._sectMap.set(sect.id,sect);
    if(founder.masterId){const m=this.agents.find(x=>x.id===founder.masterId);
      if(m&&m.sectId!==sect.id)this.dissolveMasterDisciple(founder,'開宗立派');}
    founder.sectId=sect.id;sect.strongest=founder;
this.claimTerritory(sect,2,true);
// 鎮宗功法：創始人畢生所學入藏經閣（氣運之子/高階創始人品階更高）
if(founder.technique)this.gainTechnique(sect,founder.technique.grade,'創始人傳承',{name:founder.technique.name});
else this.gainTechnique(sect,Math.min(5,this.rollTechniqueGrade('founding')+(founder.chosen?1:0)+(founder.realm>=5?1:0)),'開宗傳承');
    const homeRegion=this.regionAt(home.x,home.y);
    this.log(`${founder.chosen?'氣運之子 ':''}${founder.name} 於${homeRegion?homeRegion.name+'·':''}${TERRAINS[home.type].name}${home.resource?'（'+RESOURCES[home.resource].name+'）':''}開宗立派，創立【${name}】（${sect.alignment}）！`,'major');
  }
  sectStrength(s){
    return s.peakRealm*2.2+Math.log10((s.prestige||0)+10)*2+Math.log10((s.disciples||0)+10)*1.6
+s.resources*0.5+Math.min(2,(s.fame||0)/40) // 大比聲望亦助領地爭奪（有上限）
+Math.min(2.5,Math.log10((s.wealth||0)+10)*0.55) // 財富供養護山大陣/招攬客卿
+(s.guardianTier||0)*0.8+(s.techniqueBonus||0)*6
+this.karmaFactor(s)*1.4+(s.rank||0)*1.1
+Math.min(2.2,Math.sqrt(s.veinScore||0)*0.28)+((s.buildings&&s.buildings.arena)||0)*0.35 // 靈脈供養＋演武場
+(((s.cohesion===undefined?55:s.cohesion)-50)*0.02); // 共業/品階/凝聚力（凝聚力戰力±1封頂）
  }
  /* ============ 宗門品階與護宗大陣 ============ */
  rankLabel(s){
    const r=SECT_RANKS[Math.max(0,Math.min(3,(s&&s.rank)||0))];
    return s&&s.evil?r.evilName:r.name;
  }
  /* 綜合實力分：只用既有欄位（最強者境界/弟子/領地/藏經/資源/聲望/
     財富/共業/飛升先輩/護宗靈獸/精英威望），各項封頂避免單項灌水。 */
  sectRankScore(s){
    if(!s)return 0;
    const terr=s.territory?(s.territory.size!==undefined?s.territory.size:s.territory.length||0):0;
    const karmaMerit=s.evil?Math.max(0,-this.karmaNet(s)):Math.max(0,this.karmaNet(s)); // 正道以善業立威，魔道以惡業立威
    return (s.peakRealm||0)*5
      +Math.log10((s.disciples||0)+10)*6
      +Math.min(14,Math.sqrt(terr)*0.55)
      +Math.min(11,this.libraryDepth(s)*0.10)
      +Math.min(5,(s.resources||0)*0.25)
      +Math.min(6,(s.fame||0)/12)
      +Math.min(6,Math.log10((s.wealth||0)+10)*1.2)
      +Math.min(4.5,karmaMerit*0.03)
      +Math.min(10,(s.ascendedCount||0)*2.5)
      +Math.min(3.5,(s.guardianTier||0)*0.5)
      +Math.min(7,Math.sqrt(s.veinScore||0)*0.75)+Math.min(4,this.buildingTotal(s)*0.28) // 靈脈/洞天經營
      +Math.log10((s.prestige||0)+10)*2;
  }
  /* 遲滯判定：升階看 UP 門檻，守階只需不低於 DOWN 門檻 */
  rankForScore(score,currentRank){
    let r=0;
    for(let i=1;i<=3;i++)if(score>=SECT_RANK_UP[i])r=i;
    const cur=Math.max(0,Math.min(3,currentRank||0));
    if(cur>r&&score>=SECT_RANK_DOWN[cur])return cur; // 遲滯帶內守住現品階
    return r;
  }
  arrayDefenseBonus(s){return Math.max(0,Math.min(ARRAY_MAX,(s&&s.arrayLevel)||0))*1.15;}
  sectDefensePower(s){return this.sectStrength(s)+this.arrayDefenseBonus(s);} // 守山門戰力（品階已含於 sectStrength）
  nightRaidRepelP(s){return Math.min(0.55,Math.max(0,(s&&s.arrayLevel)||0)*0.065);} // 背盟夜襲被大陣示警擊退機率
  nightRaidLootFactor(s){return Math.max(0.25,1-Math.max(0,(s&&s.arrayLevel)||0)*0.09);} // 夜襲得手時掠奪比例
  damageArray(s,amount,cause){
    if(!s||!(amount>0))return 0;
    const before=Math.max(0,Math.min(ARRAY_MAX,s.arrayLevel||0));
    if(before<=0){s.arrayLevel=0;return 0;}
    s.arrayLevel=Math.max(0,before-amount);
    if(before>=2&&s.arrayLevel<1){ // 僅具規模大陣崩毀才稱「告破」（小陣受損不計）
      this.stats.arrayBroken=(this.stats.arrayBroken||0)+1;
      this.log(`🛡💥【${s.name}】護宗大陣告破（${cause||'大戰'}）！陣紋崩裂，山門一時門戶大開。`,'major');
    }else if(Math.floor(s.arrayLevel)<Math.floor(before)&&before>=3){
      this.log(`🛡【${s.name}】護宗大陣受損（${cause||'大戰'}），降至 Lv.${Math.floor(s.arrayLevel)}，陣法師連夜搶修。`,'bad');
    }
    return before-s.arrayLevel;
  }
  /* 護宗大陣逐年修建/維護：陣法師弟子（具名＋無名弟子兼修）為核心，
     靈石財富與領地靈石礦脈供養；財力/人力不足以支撐時緩慢衰減。 */
  sectArrayYear(s){
    s.arrayLevel=Math.max(0,Math.min(ARRAY_MAX,Number.isFinite(s.arrayLevel)?s.arrayLevel:0));
    const effMasters=(s.arrayMasters||0)+(s.disciples||0)*0.0008; // 無名弟子中約 0.08% 兼修陣法
    const mines=(s.resByType&&s.resByType.spiritMine)||0;
    const support=Math.min(ARRAY_MAX,0.4+Math.sqrt(effMasters)*0.95+Math.min(1.2,mines*0.2)
      +Math.min(1.2,(s.wealth||0)/25000)+(s.rank||0)*0.35
      +((s.buildings&&s.buildings.spiritArray)||0)*0.32+Math.min(0.9,Math.sqrt(s.veinScore||0)*0.10)); // 聚靈陣/靈脈供養大陣
    const price=this.market?this.market.priceIndex:1;
    const upkeep=s.arrayLevel*s.arrayLevel*2.2*price; // 年度維護靈石（與宗門年收入同量級，不抽乾財富）
    const paid=Math.min(s.wealth||0,upkeep);
    s.wealth=Math.max(0,(s.wealth||0)-paid);
    const maintained=upkeep<=0||paid>=upkeep*0.7;
    if(s.arrayLevel<support&&(s.wealth||0)>800+s.arrayLevel*400){ // 留戰備財富，富餘才修建
      const buildCost=(12+s.arrayLevel*22)*price;
      if((s.wealth||0)>buildCost+500){
        s.wealth-=buildCost;
        const gain=Math.min(0.18,(0.03+Math.sqrt(effMasters)*0.03)*(1-s.arrayLevel/14));
        const before=Math.floor(s.arrayLevel);
        s.arrayLevel=Math.min(ARRAY_MAX,s.arrayLevel+gain);
        if(Math.floor(s.arrayLevel)>before&&s.arrayLevel>=4)
          this.log(`🛡【${s.name}】護宗大陣修建有成，升至 Lv.${Math.floor(s.arrayLevel)}，陣光籠罩山門，宵小不敢近。`,'good');
      }
    }else if(s.arrayLevel>support){
      s.arrayLevel=Math.max(0,s.arrayLevel-(s.arrayLevel-support)*0.03-(maintained?0:0.04)); // 超出供養能力，緩慢衰減
    }else if(!maintained){
      s.arrayLevel=Math.max(0,s.arrayLevel-0.05-s.arrayLevel*0.01); // 無力維護，陣紋日漸黯淡
    }
    s.arrayLevel=Math.max(0,Math.min(ARRAY_MAX,s.arrayLevel));
    this.stats.arrayMaxLevel=Math.max(this.stats.arrayMaxLevel||0,s.arrayLevel);
  }
  /* 品階年度裁決：一次只升/降一階、兩次變動間隔至少 12 年，
     配合遲滯帶避免邊界跳動；道統同陣營唯一，須明顯超越現任者方易主。 */
  updateSectRanks(){
    for(const s of this.sects){
      s.rank=Math.max(0,Math.min(3,Number.isInteger(s.rank)?s.rank:0));
      s.rankScore=this.sectRankScore(s);
    }
    const ordered=[...this.sects].sort((a,b)=>b.rankScore-a.rankScore);
    for(const s of ordered){
      // 聖地/道統護佑一方（正道積善業）或魔威鎮世（魔道積惡業）
      if((s.rank||0)>=2&&this.chance(0.08)){
        if(s.evil)this.addKarma(s,0,3);else this.addKarma(s,4,0);
      }
      const desired=this.rankForScore(s.rankScore,s.rank);
      if(desired===s.rank)continue;
      if(this.year-(s.rankSince||0)<12)continue; // 品階變動冷卻
      if(desired>s.rank){
        const target=s.rank+1;
        let usurped=null;
        if(target>=3){
          const incumbent=this.sects.find(x=>x!==s&&!!x.evil===!!s.evil&&(x.rank||0)>=3);
          if(incumbent){
            if(s.rankScore<=(incumbent.rankScore||this.sectRankScore(incumbent))+6)continue; // 未明顯超越，道統不輕易易主
            usurped=incumbent;
          }
        }
        s.rank=target;s.rankSince=this.year;
        this.stats.sectPromotions=(this.stats.sectPromotions||0)+1;
        s.fame=(s.fame||0)+[0,5,15,30][target];
        if(target>=2){if(s.evil)this.addKarma(s,0,target>=3?18:12);else this.addKarma(s,target>=3?18:12,0);}
        if(usurped){
          usurped.rank=2;usurped.rankSince=this.year;
          this.stats.daotongUsurpations=(this.stats.daotongUsurpations||0)+1;
          this.stats.sectDemotions=(this.stats.sectDemotions||0)+1;
          this.addKarma(s,0,25); // 道統爭奪，殺戮與逼宮皆結惡業
          this.addGrudge({sectId:usurped.id},{sectId:s.id},45,'道統易主之恨',false);
          this.log(`👑 道統易主！【${s.name}】實力凌駕【${usurped.name}】，逼其退位讓賢，登臨${this.rankLabel(s)}之位，天下震動，舊主含恨在心。`,'major');
        }else if(target>=2){
          this.log(`${SECT_RANKS[target].icon}【${s.name}】晉升${this.rankLabel(s)}！綜合實力 ${Math.round(s.rankScore)} 分，${target>=3?'道統所歸，天下宗門無不側目':'一方聖地，弟子慕名來投'}。`,'major');
        }else{
          this.log(`🏯【${s.name}】晉升${this.rankLabel(s)}（綜合實力 ${Math.round(s.rankScore)} 分），聲勢日隆。`,'good');
        }
      }else{
        const from=s.rank;
        s.rank=s.rank-1;s.rankSince=this.year;
        this.stats.sectDemotions=(this.stats.sectDemotions||0)+1;
        if(from>=2)s.fame=Math.max(0,(s.fame||0)-8);
        this.log(`【${s.name}】實力衰退（綜合實力 ${Math.round(s.rankScore)} 分），自${SECT_RANKS[from][s.evil?'evilName':'name']}跌落為${this.rankLabel(s)}。`,from>=2?'major':'bad');
      }
    }
  }
  sectRankStats(){
    const counts=[0,0,0,0];
    let topArray=null;
    for(const s of this.sects){
      counts[Math.max(0,Math.min(3,s.rank||0))]++;
      if(!topArray||(s.arrayLevel||0)>(topArray.arrayLevel||0))topArray=s;
    }
    return {counts,topArray,
      holy:counts[2],daotong:counts[3]};
  }
  /* ============ 領地連通性與飛地治理 ============
     審查結論：舊制戰爭/大比按「距勝者山門最近」散取敗者領地、資源戰只取
     目標單格、擴張圓盤跳過強宗/海洋，長跑後多數宗門有大量遠距碎片。
     新制：擴張沿連通路徑、割地取接壤連通塊（或資源據點塊）、飛地付補給費，
     無錨點遠距小碎片逐年叛離/被鄰宗吸收。 */
  neighborIdx(idx){
    const x=idx%W,y=Math.floor(idx/W),out=[];
    if(x>0)out.push(idx-1);if(x<W-1)out.push(idx+1);
    if(y>0)out.push(idx-W);if(y<H-1)out.push(idx+W);
    return out;
  }
  territoryComponents(sect){
    const set=sect&&sect.territory?sect.territory:new Set(),seen=new Set(),comps=[];
    for(const idx of set){
      if(seen.has(idx)||!this.tiles[idx])continue;
      const q=[idx],comp=[];seen.add(idx);
      while(q.length){const i=q.pop();comp.push(i);
        for(const n of this.neighborIdx(i))
          if(set.has(n)&&!seen.has(n)){seen.add(n);q.push(n);}}
      comps.push(comp);
    }
    return comps.sort((a,b)=>b.length-a.length);
  }
  tileAnchorKind(t){
    if(!t)return null;
    if(t.resource==='dragonVein'||(t.veinGrade||0)>=5)return '龍脈';
    if(t.resource==='paradise')return '洞天福地';
    if((t.veinGrade||0)>=4)return '極品靈脈';
    if((t.caveLevel||0)>0)return '洞天建築';
    if(t.resource==='spiritMine'&&(t.veinGrade||0)>=3)return '靈石礦脈';
    return null;
  }
  enclaveInfo(sect){
    const comps=this.territoryComponents(sect);
    if(!comps.length)return {components:0,mainSize:0,enclaves:[]};
    const hqIdx=sect.y*W+sect.x;
    let main=comps.find(c=>c.includes(hqIdx));
    if(!main||main.length<10)main=comps[0]; // 山門格易主/主體遷移時以最大塊為主體
    const enclaves=comps.filter(c=>c!==main).map(comp=>{
      let dist=Infinity,anchor=null;
      for(const idx of comp){const t=this.tiles[idx];
        dist=Math.min(dist,Math.hypot(t.x-sect.x,t.y-sect.y));
        anchor=anchor||this.tileAnchorKind(t);}
      return {tiles:comp,size:comp.length,dist,anchored:!!anchor,anchor};
    }).sort((a,b)=>b.size-a.size);
    return {components:comps.length,mainSize:main.length,enclaves};
  }
  enclaveMetrics(){
    let sectsWith=0,components=0,enclaves=0,enclaveTiles=0,single=0,singleFar=0,
      anchored=0,distSum=0,maxComponents=0;
    for(const s of this.sects){
      const info=this.enclaveInfo(s);
      components+=info.components;maxComponents=Math.max(maxComponents,info.components);
      if(info.enclaves.length)sectsWith++;
      for(const e of info.enclaves){enclaves++;enclaveTiles+=e.size;distSum+=e.dist;
        if(e.anchored)anchored++;
        if(e.size===1){single++;if(e.dist>ENCLAVE_FAR)singleFar++;}}
    }
    return {sects:this.sects.length,sectsWithEnclaves:sectsWith,components,enclaves,
      enclaveTiles,single,singleFar,anchored,maxComponents,
      avgEnclaveDist:enclaves?distSum/enclaves:0};
  }
  /* 連通割地：勝者只接收與自家領地接壤、且彼此連通的敗者邊境塊；
     有資源目標時以目標為核心取至少 ENCLAVE_ANCHOR_MIN 格據點塊。
     無接壤又無目標時不割地（改掠奪，見呼叫端），杜絕遠方散格飛地。 */
  transferTerritoryBlock(winner,loser,count,objectiveTile){
    if(!winner||!loser||winner===loser||count<=0)return [];
    const want=objectiveTile?Math.max(count,ENCLAVE_ANCHOR_MIN):count;
    const selected=new Set();
    const frontier=new Map();
    const addFrontier=idx=>{
      if(selected.has(idx)||frontier.has(idx)||!loser.territory.has(idx))return;
      const t=this.tiles[idx];if(!t||t.type==='ocean')return;
      let adjWinner=0,adjSelected=0;
      for(const n of this.neighborIdx(idx)){
        if(winner.territory.has(n))adjWinner++;
        if(selected.has(n))adjSelected++;}
      if(!objectiveTile&&!adjWinner&&!adjSelected)return;
      if(objectiveTile&&selected.size&&!adjSelected)return;
      frontier.set(idx,adjWinner*3+adjSelected*2
        +Math.min(3,this.resourceObjectiveScore(t)/35)
        -Math.hypot(t.x-winner.x,t.y-winner.y)*0.03);
    };
    if(objectiveTile){
      const oi=objectiveTile.y*W+objectiveTile.x;
      if(loser.territory.has(oi))frontier.set(oi,100);
    }else{
      for(const idx of loser.territory)
        if(this.neighborIdx(idx).some(n=>winner.territory.has(n)))addFrontier(idx);
    }
    while(selected.size<want&&frontier.size){
      let best=null,bestScore=-Infinity;
      for(const [idx,score] of frontier)if(score>bestScore){bestScore=score;best=idx;}
      frontier.delete(best);selected.add(best);
      for(const n of this.neighborIdx(best))addFrontier(n);
      // 已選集合改變後，邊境格的接壤分需更新
      for(const idx of [...frontier.keys()]){frontier.delete(idx);addFrontier(idx);}
    }
    const moved=[...selected];
    for(const idx of moved){
      loser.territory.delete(idx);winner.territory.add(idx);this.tiles[idx].sectId=winner.id;
    }
    if(moved.length)this.stats.contiguousSpoils=(this.stats.contiguousSpoils||0)+1;
    return moved;
  }
  /* 移除領地（妖王進犯/衰弱收縮）：優先邊緣、遠山門、少鄰居的格，
     盡量不把主體攔腰切斷製造新飛地；山門格永不移除。 */
  removeTerritoryTiles(sect,count,nearTile){
    const removed=[],hqIdx=sect.y*W+sect.x;
    while(removed.length<count&&sect.territory.size>1){
      let best=null,bestScore=-Infinity;
      for(const idx of sect.territory){
        if(idx===hqIdx)continue;
        const t=this.tiles[idx];
        const ownNb=this.neighborIdx(idx).filter(n=>sect.territory.has(n)).length;
        let score=(4-ownNb)*2+Math.hypot(t.x-sect.x,t.y-sect.y)*0.22
          -(this.tileAnchorKind(t)?6:0);
        if(nearTile)score-=Math.hypot(t.x-nearTile.x,t.y-nearTile.y)*0.30;
        if(score>bestScore){bestScore=score;best=idx;}
      }
      if(best===null)break;
      sect.territory.delete(best);this.tiles[best].sectId=null;removed.push(best);
    }
    return removed;
  }
  loseEnclaveTiles(sect,tiles,reason){
    let absorbed=0;
    for(const idx of tiles){
      if(!sect.territory.has(idx))continue;
      sect.territory.delete(idx);
      const owners={};
      for(const n of this.neighborIdx(idx)){
        const oid=this.tiles[n]&&this.tiles[n].sectId;
        if(oid&&oid!==sect.id)owners[oid]=(owners[oid]||0)+1;}
      const top=Object.entries(owners).sort((a,b)=>b[1]-a[1])[0];
      const taker=top?this.sectById(Number(top[0])):null;
      if(taker){taker.territory.add(idx);this.tiles[idx].sectId=taker.id;absorbed++;}
      else this.tiles[idx].sectId=null;
    }
    if(tiles.length){
      this.stats.enclaveLost=(this.stats.enclaveLost||0)+1;
      this.stats.enclaveTilesLost=(this.stats.enclaveTilesLost||0)+tiles.length;
      if(tiles.length>=4)this.log(`【${sect.name}】遠距飛地補給斷絕，${tiles.length} 格領地${absorbed?'被鄰宗吸收':'叛離重歸無主'}（${reason}）。`,'bad');
    }
    return absorbed;
  }
  enclaveYear(sect){
    const info=this.enclaveInfo(sect);
    sect.enclaveCount=info.enclaves.length;
    sect.anchoredEnclaves=info.enclaves.filter(e=>e.anchored).length;
    let changed=false;
    for(const e of info.enclaves){
      const upkeep=Math.ceil(e.size*(0.7+e.dist*0.10)*(e.anchored?1:1.7));
      const canPay=(sect.wealth||0)>=upkeep*2.5; // 留戰備財富：補給費不得抽乾山門
      if(e.anchored||e.size>=12){ // 有錨點據點/分舵規模：付補給費可合理存續
        if(canPay){sect.wealth-=upkeep;
          this.stats.enclaveUpkeepPaid=(this.stats.enclaveUpkeepPaid||0)+upkeep;
          if(e.anchored)this.stats.enclaveAnchored=(this.stats.enclaveAnchored||0)+1;
          continue;}
        const shrink=e.tiles.slice().sort((x,y)=>
          Math.hypot(this.tiles[y].x-sect.x,this.tiles[y].y-sect.y)
          -Math.hypot(this.tiles[x].x-sect.x,this.tiles[x].y-sect.y))
          .slice(0,Math.max(1,Math.ceil(e.size*0.2)));
        this.loseEnclaveTiles(sect,shrink,'無力維持據點');changed=true;continue;
      }
      if(e.size<=ENCLAVE_TINY&&e.dist>ENCLAVE_FAR){
        if(this.chance(0.50)){this.loseEnclaveTiles(sect,e.tiles,'孤懸遠方');changed=true;}
        continue;
      }
      if(e.size<ENCLAVE_SMALL&&e.dist>ENCLAVE_FAR){
        if(canPay)sect.wealth-=upkeep;
        if(this.chance(canPay?0.16:0.38)){
          this.loseEnclaveTiles(sect,e.tiles,'補給線過長');changed=true;}
        continue;
      }
      if(canPay){sect.wealth-=upkeep;
        this.stats.enclaveUpkeepPaid=(this.stats.enclaveUpkeepPaid||0)+upkeep;}
      else if(this.chance(0.30)){
        this.loseEnclaveTiles(sect,e.tiles.slice(0,Math.ceil(e.size/2)),'無力補給');
        changed=true;}
    }
    if(changed){const after=this.enclaveInfo(sect);
      sect.enclaveCount=after.enclaves.length;
      sect.anchoredEnclaves=after.enclaves.filter(e=>e.anchored).length;
      this.refreshSectVein(sect);}
    return changed;
  }
  claimTerritory(sect,radius,force){
    // 沿山門連通路徑擴張：海洋/強宗阻隔處不跳格圈地，避免圓盤碎成飛地
    const hq=this.tile(sect.x,sect.y);if(!hq||hq.type==='ocean')return;
    const inDisc=t=>Math.hypot(t.x-sect.x,t.y-sect.y)<=radius+0.4;
    const eligible=t=>{
      if(!t||t.type==='ocean'||!inDisc(t))return false;
      if(t.sectId&&t.sectId!==sect.id&&!force){
        const other=this.sectById(t.sectId);
        if(other&&this.sectStrength(other)>=this.sectStrength(sect))return false;
      }
      return true;
    };
    const seen=new Set([hq.y*W+hq.x]),queue=[hq];
    while(queue.length){
      const t=queue.shift(),idx=t.y*W+t.x;
      if(eligible(t)||sect.territory.has(idx)){
        if(t.sectId&&t.sectId!==sect.id){
          const other=this.sectById(t.sectId);
          if(other)other.territory.delete(idx);
        }
        t.sectId=sect.id;sect.territory.add(idx);
        for(const n of this.neighborIdx(idx)){
          if(seen.has(n))continue;seen.add(n);
          const nt=this.tiles[n];
          if(nt&&(eligible(nt)||sect.territory.has(n)))queue.push(nt);
        }
      }
    }
    sect.radius=Math.max(sect.radius||0,radius);
    this.maxTerritory=Math.max(this.maxTerritory,sect.territory.size);
  }
  expandSect(s){
    const target=Math.min(7+(s.rank||0),2+Math.floor(this.sectStrength(s)/4.2)); // 品階愈高，領地擴張上限愈大（小宗門7格半徑→道統10格）
    if(target>(s.radius||2)&&this.chance(Math.min(0.74,0.5+(s.rank||0)*0.08))){
      const before=s.territory.size;
      this.claimTerritory(s,(s.radius||2)+1,false);
      if(s.territory.size>before+6&&this.chance(0.4))
        this.log(`【${s.name}】勢力擴張，領地已達 ${s.territory.size} 格，門下弟子遍布一方。`,'good');
    }else if(s.peakRealm<=2&&s.territory.size>24&&this.chance(0.3)){
      this.removeTerritoryTiles(s,6,null); // 衰弱收縮先棄邊緣，不切主體
      s.radius=Math.max(2,(s.radius||2)-1);
    }
    if(s._resCacheSize!==s.territory.size||this.year%10===0){
      s._resCacheSize=s.territory.size;
      s.resByType={};s.resources=0;
      for(const idx of s.territory){const r=this.tiles[idx].resource;
        if(r){s.resources++;s.resByType[r]=(s.resByType[r]||0)+1}}
    }
  }
  /* 丹藥與法寶：職業弟子＋領地資源產出，弟子消耗、庫存衰減、加成有上限 */
  sectSupplyYear(s){
    const res=s.resByType||{};
    // 具名職業弟子為核心，無名弟子中亦有約 0.8% 兼修煉丹/煉器
    const effAlchemists=(s.alchemists||0)+s.disciples*0.008;
    const effForgers=(s.forgers||0)+s.disciples*0.008;
    const pillCap=60+s.disciples*0.08, artifactCap=30+s.disciples*0.04;
    this.ensureBuildings(s);
    const pillProd=effAlchemists*(0.75+(res.herb||0)*0.07+(res.flame||0)*0.55
      +(res.spring||0)*0.08+(res.treasure||0)*0.25+(res.paradise||0)*0.15
      +s.buildings.herbGarden*0.16+s.buildings.alchemyRoom*0.22)*(0.7+this.qi*0.3); // 藥園/煉丹房
    const artifactProd=effForgers*(0.42+(res.spiritMine||0)*0.05+(res.beast||0)*0.05
      +(res.swordTomb||0)*0.28+(res.flame||0)*0.24+(res.ruin||0)*0.08)*(0.7+this.qi*0.3);
    s.pills=(s.pills||0)+pillProd; s.artifacts=(s.artifacts||0)+artifactProd;
    this.stats.pillsProduced+=pillProd; this.stats.artifactsProduced+=artifactProd;
    // 消耗：弟子日常修煉服丹、法寶磨損；另有庫存衰減與超上限溢散，避免無限膨脹
    const pillUse=Math.min(s.pills,s.disciples*0.010+s.members*0.18);
    const artifactUse=Math.min(s.artifacts,s.disciples*0.0075+s.members*0.08);
    s.pills-=pillUse; s.artifacts-=artifactUse;
    this.stats.pillsConsumed+=pillUse; this.stats.artifactsConsumed+=artifactUse;
    s.pills*=0.985; s.artifacts*=0.992;
    if(s.pills>pillCap)s.pills=pillCap+(s.pills-pillCap)*0.8;
    if(s.artifacts>artifactCap)s.artifacts=artifactCap+(s.artifacts-artifactCap)*0.8;
    s.pills=Math.max(0,s.pills); s.artifacts=Math.max(0,s.artifacts);
    // 供給加成：依人均庫存，封頂避免突破率失控
    s.pillBonus=Math.min(0.20,s.pills/(s.disciples+50)*0.9+s.buildings.alchemyRoom*0.004);
    s.artifactBonus=Math.min(0.12,s.artifacts/(s.disciples+50)*0.7);
  }
  inventoryTotals(){
    return {pills:this.sects.reduce((sum,s)=>sum+(s.pills||0),0),
            artifacts:this.sects.reduce((sum,s)=>sum+(s.artifacts||0),0)};
  }
  joinSect(a){
    const candidates=this.sects.filter(s=>s.members<400);
    if(!candidates.length)return;
    // 高品階宗門更吸引覺醒者投靠（加權抽選）
    let totalW=0;const weights=candidates.map(x=>{const w=(1+(x.rank||0)*0.22)
      *(0.85+((x.cohesion===undefined?55:x.cohesion)/100)*0.3);totalW+=w;return w}); // 凝聚力高者更吸引投靠
    let roll=this.rng()*totalW,s=candidates[candidates.length-1];
    for(let i=0;i<candidates.length;i++){roll-=weights[i];if(roll<=0){s=candidates[i];break}}
     a.sectId=s.id;s.members++;a.x=s.x;a.y=s.y;
if(s.evil)this.addKarma(a,0,4);else if(s.alignment==='正道')this.addKarma(a,3,0);
    if(a.masterId){const m=this.agentById().get(a.masterId);
      if(m&&m.sectId!==s.id&&!(a.parentIds||[]).includes(m.id))
        this.dissolveMasterDisciple(a,'改換門庭');} // 散修師徒入宗後名分了結（父母師承除外）
    if(!a.masterId)this.trySectMaster(a,s,'同宗長老收徒'); // 拜長老/掌門/最強者為師（受上限約束）
  }

/* ============ 師徒傳承與宗門內政 ============ */
agentById(){ // id 索引快取：agents 長度/nextId 變化即重建（組成變化必伴隨其一）
if(this._byIdCache&&this._byIdLen===this.agents.length&&this._byIdNext===this.nextId)
return this._byIdCache;
this._byIdCache=new Map(this.agents.map(a=>[a.id,a]));
this._byIdLen=this.agents.length;this._byIdNext=this.nextId;
return this._byIdCache;
}
sortByLeaderScore(members,s,formerLeaderId){
return members.map(a=>[this.leaderScore(a,s,formerLeaderId),a])
.sort((x,y)=>y[0]-x[0]).map(x=>x[1]);
}
ensureMasterFields(a){
if(!a)return a;
if(a.masterId===undefined)a.masterId=null;
if(a.masterName===undefined)a.masterName=null;
if(a.masterSince===undefined)a.masterSince=null;
if(!Number.isFinite(a.masterBond))a.masterBond=a.masterId?55:0;
if(a.masterOrigin===undefined)a.masterOrigin=null;
if(a.formerMasterId===undefined)a.formerMasterId=null;
if(a.formerMasterName===undefined)a.formerMasterName=null;
if(!Array.isArray(a.discipleIds))a.discipleIds=[];
return a;
}
maxDisciples(master){return!master?0:master.realm>=7?6:master.realm>=5?5:4;} // 親傳弟子上限依師尊境界
isParentOf(master,disciple){return!!(disciple&&disciple.parentIds&&master&&disciple.parentIds.includes(master.id));}
masterCompatible(master,disciple){
if(!master||!disciple||master.id===disciple.id||!master.alive||!disciple.alive)return false;
if(this.isSecluded(master)||this.isSecluded(disciple))return false; // 閉關中不收徒/不拜師
this.ensureMasterFields(master);this.ensureMasterFields(disciple);
this.ensureFamilyFields(master);this.ensureFamilyFields(disciple);
if(disciple.realm<1||disciple.masterId)return false;
const parent=this.isParentOf(master,disciple);
if(master.realm<disciple.realm+1)return false; // 境界差距：師尊至少高一階
if(master.realm<4&&!(parent&&master.realm>=2))return false; // 同宗長老/散修強者（元嬰以上）；父母師承放寬至築基
if(master.partnerId===disciple.id||disciple.partnerId===master.id)return false; // 道侶不拜師
if((master.parentIds||[]).includes(disciple.id))return false; // 子女不可為父母師尊
if(master.parentIds&&disciple.parentIds&&master.parentIds.some(id=>disciple.parentIds.includes(id)))return false; // 手足不拜師
if(!parent&&master.familyId&&disciple.familyId&&master.familyId===disciple.familyId)return false; // 同血脈世家不拜師（父母血脈傳承除外）
if(master.masterId===disciple.id)return false; // 不可互為師徒
// 師徒鏈防環：沿師尊的師承上溯
let cur=(disciple.discipleIds||[]).length?master:null; // 弟子無門下者不可能是師尊祖師，免上溯
for(let i=0;i<8&&cur&&cur.masterId;i++){
if(cur.masterId===disciple.id)return false;
cur=this.agentById().get(cur.masterId);
}
const sameSect=master.sectId&&disciple.sectId&&master.sectId===disciple.sectId;
const bothRogue=!master.sectId&&!disciple.sectId;
if(!sameSect&&!bothRogue&&!parent)return false; // 同宗長老或散修拜散修強者（父母除外）
if((master.discipleIds||[]).length>=this.maxDisciples(master))return false; // 親傳人數上限
return true;
}
formMasterDisciple(master,disciple,origin,opts){
opts=opts||{};
if(!this.masterCompatible(master,disciple))return false;
origin=origin||(master.sectId?'同宗長老收徒':'散修拜師');
const bondBase={'血脈傳承':76,'天才爭搶':66,'救命之恩拜師':68,'掌門親傳':62,'散修拜師':60,'同宗長老收徒':56}[origin]||56;
disciple.masterId=master.id;disciple.masterName=master.name;
disciple.masterSince=this.year;disciple.masterOrigin=origin;
disciple.masterBond=Math.max(25,Math.min(92,bondBase+this.ri(-5,8)));
disciple.masterRealmCache=master.realm;
disciple.formerMasterId=null;disciple.formerMasterName=null;
if(!master.discipleIds.includes(disciple.id))master.discipleIds.push(disciple.id);
if(!opts.noCount)this.stats.masterFormed=(this.stats.masterFormed||0)+1;
if(opts.log)this.log(`🎓 ${disciple.name} 拜 ${master.name}（${REALMS[master.realm].name}）為師（${origin}），師徒名分就此定下。`,'good');
return true;
}
dissolveMasterDisciple(disciple,reason){
if(!disciple||!disciple.masterId)return false;
this.ensureMasterFields(disciple);
const master=this.agentById().get(disciple.masterId);
if(master&&Array.isArray(master.discipleIds))
master.discipleIds=master.discipleIds.filter(id=>id!==disciple.id);
disciple.formerMasterId=disciple.masterId;
disciple.formerMasterName=disciple.masterName||(master?master.name:null);
disciple.masterId=null;disciple.masterName=null;disciple.masterSince=null;
disciple.masterBond=0;disciple.masterOrigin=null;delete disciple.masterRealmCache;
return true;
}
trySectMaster(disciple,sect,origin){
if(!disciple||!sect||disciple.masterId||disciple.sectId!==sect.id)return false;
const ids=[sect.leaderId,...(sect.elderIds||[]),sect.strongest?sect.strongest.id:null];
const seen=new Set();const candidates=[];
for(const id of ids){
if(!id||seen.has(id))continue;seen.add(id);
const m=this.agentById().get(id);
if(m&&this.masterCompatible(m,disciple))candidates.push(m);
}
if(!candidates.length)return false;
candidates.sort((x,y)=>(y.realm*2-(y.discipleIds||[]).length)-(x.realm*2-(x.discipleIds||[]).length));
const master=candidates[0];
return this.formMasterDisciple(master,disciple,
master.id===sect.leaderId?'掌門親傳':(origin||'同宗長老收徒'));
}
masterBonus(a){ // 傳功加成：師徒感情＋境界差距，封頂 +8%
if(!a||!a.masterId)return 0;
const bond=Math.max(0,Math.min(100,a.masterBond||50));
const gap=Math.max(0,(a.masterRealmCache||a.realm+1)-a.realm);
return Math.min(MASTER_BONUS_CAP,0.015+bond/100*0.03+Math.min(0.015,gap*0.004));
}
normalizeMasterRelations(){ // 對稱/上限/禁忌/失效參照裁決（舊存檔、年末、存檔前呼叫；不擲骰）
const byId=this.agentById();
for(const a of this.agents){this.ensureMasterFields(a);
if(!a._familyReady)this.ensureFamilyFields(a);}
const clear=(d)=>{
d.formerMasterId=d.masterId;d.formerMasterName=d.masterName||d.formerMasterName;
d.masterId=null;d.masterName=null;d.masterSince=null;d.masterBond=0;
d.masterOrigin=null;delete d.masterRealmCache;};
for(const d of this.agents){
if(!d.alive||!d.masterId)continue;
const m=byId.get(d.masterId);
const parent=m?this.isParentOf(m,d):false;
const sectOk=m&&(((m.sectId&&d.sectId&&m.sectId===d.sectId)||(!m.sectId&&!d.sectId))||parent);
const taboo=m&&(m.partnerId===d.id||d.partnerId===m.id
||(m.parentIds||[]).includes(d.id)
||(m.parentIds&&d.parentIds&&m.parentIds.some(id=>d.parentIds.includes(id)))
||(!parent&&m.familyId&&d.familyId&&m.familyId===d.familyId));
if(!m||!m.alive||m.id===d.id||m.realm<1||!sectOk||taboo)clear(d);
}
// 師徒環裁決：沿鏈上溯遇重訪即解除該弟子名分
for(const d of this.agents){
if(!d.alive||!d.masterId)continue;
const seen=[d.id];let cur=d;
for(let i=0;i<12&&cur&&cur.masterId;i++){
if(seen.includes(cur.masterId)){clear(d);break;}
seen.push(cur.masterId);cur=byId.get(cur.masterId);
}
}
// 親傳上限：超額者出師（保留感情深/境界高者）
const byMaster=new Map();
for(const d of this.agents)if(d.alive&&d.masterId){
if(!byMaster.has(d.masterId))byMaster.set(d.masterId,[]);
byMaster.get(d.masterId).push(d);
}
for(const [mid,list] of byMaster){
const m=byId.get(mid);const cap=this.maxDisciples(m);
if(list.length<=cap)continue;
list.sort((x,y)=>((y.masterBond||0)-(x.masterBond||0))||(y.realm-x.realm)||(x.id-y.id));
for(const d of list.slice(cap))clear(d);
}
// 重建對稱弟子名冊（以 disciple.masterId 為準；僅清有舊名冊者，減配置）
for(const a of this.agents)if(a.discipleIds&&a.discipleIds.length)a.discipleIds=[];
let pairs=0;
for(const d of this.agents){
if(!d.alive||!d.masterId)continue;
const m=byId.get(d.masterId);
if(!m)continue;
m.discipleIds.push(d.id);pairs++;
d.masterName=m.name;d.masterRealmCache=m.realm;
d.masterBond=Math.max(0,Math.min(100,Number.isFinite(d.masterBond)&&d.masterBond?d.masterBond:55));
if(!Number.isFinite(d.masterSince))d.masterSince=this.year;
}
return pairs;
}
onMasterDeparture(a,mode,opts){ // 師尊隕落/飛升：衣缽傳承；弟子離世/飛升：自師尊名冊除名
if(!a)return;
this.ensureMasterFields(a);
if(a.masterId){
const m=this.agentById().get(a.masterId);
if(m&&Array.isArray(m.discipleIds))m.discipleIds=m.discipleIds.filter(id=>id!==a.id);
}
const byId=this.agentById();
const disciples=(a.discipleIds||[]).map(id=>byId.get(id))
.filter(p=>p&&p.alive&&p.masterId===a.id); // 名冊由各系統維護，免全表掃描
a._discipleCountAtDeath=disciples.length;
a.discipleIds=[];
if(!disciples.length)return;
const chief=[...disciples].sort((x,y)=>(y.realm-x.realm)||((y.masterBond||0)-(x.masterBond||0)))[0];
this.stats.masterInheritances=(this.stats.masterInheritances||0)+1;
const sect=a.sectId?this.sectById(a.sectId):null;
const core=sect?this.coreTechnique(sect):null;
let techInherited=false;
for(const d of disciples){
this.adjustDaoHeart(d,mode==='ascend'?-3:-7); // 師尊隕落/飛升，弟子道心受創
d.progress=Math.min(1.05,(d.progress||0)+(d===chief?0.22:0.10)+a.realm*0.01); // 遺產/修為指點
d.luck=Math.min(2.6,(d.luck||1)+0.04);
if(a.technique&&d.realm>=1&&(!d.technique||d.technique.grade<a.technique.grade)
&&this.chance(d===chief?0.75:0.35)){
d.technique={name:a.technique.name,grade:a.technique.grade,since:this.year};
techInherited=true;
}else if(d===chief&&core&&!d.technique&&this.chance(0.40)){
d.technique={name:core.name,grade:Math.min(core.grade,1+Math.floor(d.realm/2)),since:this.year};
techInherited=true;
}
if(d===chief&&a.pet&&!d.pet&&this.chance(0.30))d.pet=a.pet; // 首徒繼承靈獸
if(!(sect&&sect.evil))this.addKarma(d,3,0); // 為師守孝，積小善業
d.formerMasterId=a.id;d.formerMasterName=a.name;
d.masterId=null;d.masterName=null;d.masterSince=null;d.masterBond=0;
d.masterOrigin=null;delete d.masterRealmCache;
}
if(sect&&sect.leaderId===a.id&&chief.sectId===sect.id)sect.heirId=chief.id; // 衣缽弟子為掌門候選
if(a.realm>=4||chief.realm>=3)
this.log(`🎓 ${a.name} ${mode==='ascend'?'飛升上界':'隕落'}，衣缽傳承：首徒 ${chief.name} 等 ${disciples.length} 名弟子繼承遺產${techInherited?'與功法':''}${sect&&sect.leaderId===a.id?'，'+chief.name+' 亦為掌門候選':''}，師恩難忘。`,'major');
}
leaveSect(a,reason){
const sect=a&&a.sectId?this.sectById(a.sectId):null;
if(sect){
if(sect.leaderId===a.id){
sect.leaderId=null;sect.leaderName=null;
sect.pendingSuccession={reason:reason||'離宗',formerLeaderId:a.id,formerLeaderName:a.name,year:this.year};
sect.internalTension=Math.min(100,(sect.internalTension||0)+12);
}
sect.elderIds=(sect.elderIds||[]).filter(id=>id!==a.id);
if(sect.heirId===a.id)sect.heirId=null;
sect.members=Math.max(0,(sect.members||1)-1);
}
if(a)a.sectId=null;
return sect;
}
onLeaderDeparture(a,reason){
const sect=a&&a.sectId?this.sectById(a.sectId):null;
if(!sect)return;
sect.elderIds=(sect.elderIds||[]).filter(id=>id!==a.id);
if(sect.heirId===a.id)sect.heirId=null;
if(sect.leaderId===a.id){
a._wasLeader=true;
sect.leaderId=null;sect.leaderName=null;
sect.pendingSuccession={reason:reason||'隕落',formerLeaderId:a.id,formerLeaderName:a.name,year:this.year};
sect.internalTension=Math.min(100,(sect.internalTension||0)+12);
sect.cohesion=Math.max(0,(sect.cohesion===undefined?55:sect.cohesion)-3);
}
}
ensureGovernanceFields(s){
if(!s)return s;
s.cohesion=Number.isFinite(s.cohesion)?Math.max(0,Math.min(100,s.cohesion)):55+(s.rank||0)*4;
s.discipline=Number.isFinite(s.discipline)?Math.max(0,Math.min(100,s.discipline)):(s.evil?38:58);
s.internalTension=Number.isFinite(s.internalTension)?Math.max(0,Math.min(100,s.internalTension)):10;
if(!Array.isArray(s.elderIds))s.elderIds=[];
s.elderIds=[...new Set(s.elderIds.filter(id=>Number.isFinite(id)))].slice(0,MAX_ELDERS);
if(s.leaderId===undefined)s.leaderId=null;
if(s.leaderName===undefined)s.leaderName=null;
if(!Number.isFinite(s.leaderSince))s.leaderSince=s.founded||this.year;
if(!Number.isInteger(s.leaderGeneration)||s.leaderGeneration<1)s.leaderGeneration=1;
if(s.heirId===undefined)s.heirId=null;
if(s.founderId===undefined)s.founderId=null;
if(s.splitFrom===undefined)s.splitFrom=null;
if(!Number.isFinite(s.lastSuccessionYear))s.lastSuccessionYear=s.founded||this.year;
if(!Number.isFinite(s.lastSplitYear))s.lastSplitYear=-999;
if(!s.pendingSuccession||typeof s.pendingSuccession!=='object')s.pendingSuccession=null;
return s;
}
leaderScore(a,s,formerLeaderId){
const merit=s&&s.evil?(a.karmaBad||0):(a.karmaGood||0);
return a.realm*10+(a.progress||0)*5+Math.log10((a.age||0)+10)*3
+Math.min(10,merit*0.025) // 德高望重（魔道以惡業立威）
+((a.discipleIds||[]).length)*1.6+(a.clanTier||0)*2+(a.chosen?6:0)
+(s&&(s.elderIds||[]).includes(a.id)?5:0)
+(s&&s.heirId===a.id?10:0)
+(formerLeaderId&&a.formerMasterId===formerLeaderId?16:0) // 嫡傳弟子
+(formerLeaderId&&(a.parentIds||[]).includes(formerLeaderId)?14:0) // 掌門子女（世家血脈）
+(a.luck||1)*1.5;
}
updateEldersHeir(s,members){
let pool=members.filter(a=>a.id!==s.leaderId&&a.realm>=3);
if(pool.length<2)pool=members.filter(a=>a.id!==s.leaderId&&a.realm>=2);
if(!pool.length)pool=members.filter(a=>a.id!==s.leaderId);
s.elderIds=this.sortByLeaderScore(pool,s,null).slice(0,MAX_ELDERS).map(a=>a.id);
const heirPool=members.filter(a=>a.id!==s.leaderId
&&(a.masterId===s.leaderId||(a.parentIds||[]).includes(s.leaderId)));
const heir=heirPool.length?this.sortByLeaderScore(heirPool,s,null)[0]
:(s.elderIds.length?members.find(a=>a.id===s.elderIds[0]):null);
s.heirId=heir?heir.id:null;
return s;
}
successionLabel(a,formerLeaderId,s){
if(formerLeaderId&&(a.parentIds||[]).includes(formerLeaderId))return '掌門子女';
if(formerLeaderId&&a.formerMasterId===formerLeaderId)return '嫡傳弟子';
if(s&&(s.elderIds||[]).includes(a.id))return '長老派系';
if(a.clanName)return a.clanName+'世家';
return '宗門精英';
}
resolveSuccession(s,members,reason,former,opts){
opts=opts||{};
this.ensureGovernanceFields(s);
members=(members||[]).filter(a=>a.alive&&a.sectId===s.id);
if(!members.length){s.leaderId=null;s.leaderName=null;s.elderIds=[];s.heirId=null;return null;}
const formerId=former?former.formerLeaderId:null;
const ranked=this.sortByLeaderScore(members,s,formerId);
let winner=ranked[0];const runner=ranked[1]||null;
let disputed=false;
if(opts.allowDispute&&former&&runner&&members.length>=4){
const gap=this.leaderScore(winner,s,formerId)-this.leaderScore(runner,s,formerId);
const clash=this.successionLabel(winner,formerId,s)!==this.successionLabel(runner,formerId,s)
&&(this.successionLabel(winner,formerId,s)!=='宗門精英'||this.successionLabel(runner,formerId,s)!=='宗門精英');
const p=Math.min(0.55,0.10+(gap<14?0.16:0)+(clash?0.14:0)
+Math.max(0,50-s.cohesion)*0.004+s.internalTension*0.002);
if(this.chance(p)){
disputed=true;
this.adjustDaoHeart(winner,-4);this.adjustDaoHeart(runner,-4); // 繼承爭議，雙方道心受損
this.stats.successionDisputes=(this.stats.successionDisputes||0)+1;
s.internalTension=Math.min(100,s.internalTension+22);
s.cohesion=Math.max(0,s.cohesion-7);
this.log(`🏯繼承爭議！${former.formerLeaderName||'前掌門'}${reason}後，${this.successionLabel(winner,formerId,s)} ${winner.name} 與${this.successionLabel(runner,formerId,s)} ${runner.name} 相爭掌門之位，長老會爭論不休，門中人心浮動。`,'major');
if((s.cohesion<48||s.internalTension>60)&&members.length>=8
&&this.sects.length<MAX_SECTS_SPLIT&&this.year-(s.lastSplitYear||-999)>160
&&this.chance(0.14)){
this.splitSect(s,runner,'繼承爭議'); // 爭議演變為宗門分裂
}else if(this.chance(0.30)){
this.stats.internalStrife=(this.stats.internalStrife||0)+1;
this.fight(winner,runner,'繼承爭議',{revenge:true});
if((!winner.alive||winner.sectId!==s.id)&&!opts.noRecurse){
const rest=this.agents.filter(a=>a.alive&&a.sectId===s.id);
return this.resolveSuccession(s,rest,reason,former,{allowDispute:false,noRecurse:true});
}
}else{
this.addGrudge(runner,winner,38,'繼承爭議落敗，懷恨在心',false);
}
}
}
if(!winner.alive||winner.sectId!==s.id){
const rest=this.agents.filter(a=>a.alive&&a.sectId===s.id);
if(!rest.length){s.leaderId=null;s.leaderName=null;return null;}
winner=this.sortByLeaderScore(rest,s,formerId)[0];
members=rest;
}
s.leaderId=winner.id;s.leaderName=winner.name;s.leaderSince=this.year;
s.pendingSuccession=null;s.lastSuccessionYear=this.year;
s.internalTension=Math.max(0,s.internalTension-6);
if(reason==='退位傳賢')s.cohesion=Math.min(100,s.cohesion+3);
if(former){
s.leaderGeneration=(s.leaderGeneration||1)+1;
this.stats.leaderSuccessions=(this.stats.leaderSuccessions||0)+1;
this.log(`👑掌門更替：${former.formerLeaderName||'前掌門'}${reason}，${this.successionLabel(winner,formerId,s)} ${winner.name}（${REALMS[winner.realm].name}）繼任第 ${s.leaderGeneration} 代掌門${disputed?'，爭議終告平息':''}。`,'major');
}
const nowMembers=this.agents.filter(a=>a.alive&&a.sectId===s.id);
this.updateEldersHeir(s,nowMembers.length?nowMembers:members);
return winner;
}
splitSect(s,rebel,reason){
if(!s||!rebel||!rebel.alive||rebel.sectId!==s.id)return null;
if(this.sects.length>=MAX_SECTS_SPLIT)return null;
this.ensureGovernanceFields(s);
const members=this.agents.filter(a=>a.alive&&a.sectId===s.id);
if(members.length<6)return null;
// 派系成員：叛門者＋其弟子/道侶/族人，至多四成二，至少留兩人守原宗
const faction=new Set([rebel.id]);
for(const a of members){
if(a.masterId===rebel.id||a.partnerId===rebel.id
||(rebel.familyId&&a.familyId===rebel.familyId))faction.add(a.id);
}
for(const a of members)if(a.masterId&&faction.has(a.masterId))faction.add(a.id);
let factionList=members.filter(a=>faction.has(a.id));
const maxFaction=Math.max(2,Math.min(members.length-2,Math.floor(members.length*0.42)));
if(factionList.length<2){
const ally=members.filter(a=>a.id!==rebel.id&&a.id!==s.leaderId)
.sort((x,y)=>y.realm-x.realm)[0];
if(ally)factionList.push(ally);
}
factionList=[rebel,...factionList.filter(a=>a.id!==rebel.id)].slice(0,maxFaction);
if(factionList.length<2)return null;
let name=null;
for(let i=0;i<30&&!name;i++){
const cand=s.evil?this.pick(SECT_PRE)+this.pick(['教','門','宗','殿','派'])
:this.pick(SECT_PRE)+this.pick(SECT_SUF);
if(!this.sects.some(x=>x.name===cand))name=cand;
}
if(!name)name=(rebel.familySurname||rebel.name[0])+'氏'+this.pick(SECT_SUF)+this.nextSectId;
// 新山門：原領地邊緣靈地
let home=this.tile(rebel.x,rebel.y),bestScore=-1e9;
for(const idx of s.territory){
const t=this.tiles[idx];if(!t||t.type==='ocean')continue;
const score=Math.hypot(t.x-s.x,t.y-s.y)*2+this.tileScore(t)*3+(t.resource?2:0);
if(score>bestScore){bestScore=score;home=t;}
}
if(!home)home=this.tile(s.x,s.y);
const share=0.22;
const movedPills=Math.floor((s.pills||0)*share),movedArt=Math.floor((s.artifacts||0)*share);
const movedWealth=Math.floor((s.wealth||0)*share);
s.pills-=movedPills;s.artifacts-=movedArt;s.wealth-=movedWealth;
const movedTechs=[];
if((s.techniques||[]).length>2){
const sorted=[...s.techniques].sort((x,y)=>x.grade-y.grade);
for(const t of sorted.slice(0,2)){movedTechs.push(t);s.techniques.splice(s.techniques.indexOf(t),1);}
this.sectTechniqueBonus(s);
}
const sect={id:this.nextSectId++,name,evil:!!s.evil,alignment:s.alignment,
color:SECT_COLORS[(this.nextSectId-2)%SECT_COLORS.length],
founder:rebel.name,founderId:rebel.id,founded:this.year,
x:home.x,y:home.y,members:factionList.length,peakRealm:rebel.realm,
prestige:rebel.realm*10,territory:new Set(),radius:2,
disciples:Math.max(factionList.length,Math.round((s.disciples||0)*share)),
professions:0,resources:0,resByType:{},
buildings:Object.fromEntries(BUILDING_KEYS.map(k=>[k,Math.floor(((s.buildings&&s.buildings[k])||0)*share)])),
veinCount:0,veinBest:0,veinScore:0,veinAvgQi:0,veinBonus:0,dragonVeins:0,paradiseCount:0,
pills:movedPills,artifacts:movedArt,pillBonus:0,artifactBonus:0,alchemists:0,forgers:0,
fame:Math.round((s.fame||0)*0.2),tournamentWins:0,techniques:movedTechs,techniqueBonus:0,
wealth:movedWealth,guardianBeast:null,guardianTier:0,
rank:0,rankScore:0,rankSince:this.year,
arrayLevel:Math.min(3,(s.arrayLevel||0)*0.35),arrayMasters:0,
leaderId:rebel.id,leaderName:rebel.name,leaderSince:this.year,leaderGeneration:1,
elderIds:[],heirId:null,cohesion:56,discipline:s.discipline,internalTension:18,
pendingSuccession:null,lastSuccessionYear:this.year,lastSplitYear:this.year,splitFrom:s.id,
ascendedCount:0,moraleShock:0.1,
karmaGood:Math.round((s.karmaGood||0)*0.3),karmaBad:Math.round((s.karmaBad||0)*0.3)};
this.sectTechniqueBonus(sect);
this.sects.push(sect);if(this._sectMap)this._sectMap.set(sect.id,sect);
const wasLeader=s.leaderId===rebel.id;
for(const a of factionList){a.sectId=sect.id;a.x=home.x;a.y=home.y;}
sect.strongest=[...factionList].sort((x,y)=>y.realm-x.realm)[0];
// 領地分家：新山門周邊＋原領地近新址一小部分
this.claimTerritory(sect,2,true);
// 分家領地取新山門周邊連通塊（不散取近格碎片）；原山門格不分
const transfer=[];{const want=Math.floor(s.territory.size*0.16);
const frontier=new Set([...sect.territory].flatMap(i=>this.neighborIdx(i))
  .filter(i=>s.territory.has(i)&&!(this.tiles[i].x===s.x&&this.tiles[i].y===s.y)));
while(transfer.length<want&&frontier.size){
  const best=[...frontier].sort((x,y)=>
    Math.hypot(this.tiles[x].x-home.x,this.tiles[x].y-home.y)
    -Math.hypot(this.tiles[y].x-home.x,this.tiles[y].y-home.y))[0];
  frontier.delete(best);transfer.push(best);
  for(const n of this.neighborIdx(best))
    if(s.territory.has(n)&&!transfer.includes(n)&&!sect.territory.has(n)
      &&!(this.tiles[n].x===s.x&&this.tiles[n].y===s.y))frontier.add(n);
}}
for(const idx of transfer){s.territory.delete(idx);sect.territory.add(idx);this.tiles[idx].sectId=sect.id;}
this.damageArray(s,0.8,'宗門分裂');
this.refreshSectVein(s);this.refreshSectVein(sect);
// 跨宗師徒名分了結（父母師承除外）
const byId=this.agentById();
for(const a of members){
if(!a.masterId)continue;
const m=byId.get(a.masterId);
if(m&&m.sectId!==a.sectId&&!this.isParentOf(m,a))this.dissolveMasterDisciple(a,'宗門分裂');
}
if(wasLeader){
s.leaderId=null;s.leaderName=null;
s.pendingSuccession={reason:'掌門叛門分裂',formerLeaderId:rebel.id,formerLeaderName:rebel.name,year:this.year};
}
s.elderIds=(s.elderIds||[]).filter(id=>{const a=byId.get(id);return a&&a.alive&&a.sectId===s.id;});
if(s.heirId){const h=byId.get(s.heirId);if(!h||h.sectId!==s.id)s.heirId=null;}
s.cohesion=Math.max(0,s.cohesion-8);
s.internalTension=Math.max(15,s.internalTension-25);
s.lastSplitYear=this.year;
this.stats.sectSplits=(this.stats.sectSplits||0)+1;
if(/叛門|長老/.test(reason||''))this.stats.elderRebellions=(this.stats.elderRebellions||0)+1;
this.addKarma(rebel,0,26); // 叛門分裂，結惡業
this.adjustDaoHeart(rebel,-8); // 叛門自立，道心大傷
this.addGrudge({sectId:s.id},{sectId:sect.id},48,'宗門分裂之恨',false);
const oldLeader=s.leaderId?byId.get(s.leaderId):null;
if(oldLeader&&oldLeader.alive)this.adjustDaoHeart(oldLeader,-5);
if(oldLeader&&oldLeader.alive)this.addGrudge(oldLeader,rebel,45,'叛門分裂，恩斷義絕',false);
this.updateEldersHeir(sect,factionList);
const remain=this.agents.filter(a=>a.alive&&a.sectId===s.id);
if(s.leaderId)this.updateEldersHeir(s,remain);
this.log(`🏯💔 宗門分裂！${reason||'內鬥'}，${rebel.name} 率 ${factionList.length} 名弟子叛門自立，創立，分走領地 ${sect.territory.size} 格與部分庫存，兩宗自此結下分裂之恨。`,'major');
return sect;
}
governanceYear(full){ // full=true：退位/爭議/分裂/內鬥；false：僅修復掌門長老嫡傳（不擲骰）
const byId=this.agentById();
if(!full){ // 快路徑：掌門/長老/嫡傳皆有效則僅夾值，免建宗門成員表
let ok=true;
for(const s of this.sects){
this.ensureGovernanceFields(s);
const leader=s.leaderId?byId.get(s.leaderId):null;
if(!leader||!leader.alive||leader.sectId!==s.id){ok=false;break;}
if((s.elderIds||[]).some(id=>{const a=byId.get(id);
return !a||!a.alive||a.sectId!==s.id||a.id===s.leaderId;})){ok=false;break;}
if(s.heirId){const h=byId.get(s.heirId);
if(!h||!h.alive||h.sectId!==s.id||h.id===s.leaderId){ok=false;break;}}
s.cohesion=Math.max(0,Math.min(100,s.cohesion));
s.discipline=Math.max(0,Math.min(100,s.discipline));
s.internalTension=Math.max(0,Math.min(100,s.internalTension));
}
if(ok)return;
}
const bySect=new Map();
for(const a of this.agents)if(a.alive&&a.sectId){
if(!bySect.has(a.sectId))bySect.set(a.sectId,[]);
bySect.get(a.sectId).push(a);
}
for(const s of [...this.sects]){
this.ensureGovernanceFields(s);
let members=bySect.get(s.id)||[];
if(!members.length){s.leaderId=null;s.leaderName=null;s.elderIds=[];s.heirId=null;continue;}
let leader=s.leaderId?byId.get(s.leaderId):null;
if(!leader||!leader.alive||leader.sectId!==s.id){
const former=s.pendingSuccession;
leader=this.resolveSuccession(s,members,former?former.reason:'掌門空缺',former,{allowDispute:!!full});
members=this.agents.filter(a=>a.alive&&a.sectId===s.id);
if(!leader||!members.length)continue;
}else if(full){
const tenure=this.year-(s.leaderSince||this.year);
const life=REALMS[leader.realm].life;
const ageFrac=Number.isFinite(life)?leader.age/life:0;
let pRetire=0;
if(tenure>=130)pRetire+=Math.min(0.035,0.008+(tenure-130)*0.00007);
if(ageFrac>0.62)pRetire+=0.012;
if(leader.realm>=9)pRetire+=0.004; // 閉關衝擊飛升，傳賢讓位
const challenger=this.sortByLeaderScore(members.filter(a=>a.id!==leader.id),s,null)[0];
if(challenger&&tenure>=40
&&this.leaderScore(challenger,s,null)>this.leaderScore(leader,s,null)+22)pRetire+=0.04;
if(pRetire>0&&members.length>=3&&this.chance(pRetire)){
const former={reason:'退位傳賢',formerLeaderId:leader.id,formerLeaderName:leader.name,year:this.year};
this.stats.leaderRetirements=(this.stats.leaderRetirements||0)+1;
this.log(`👑掌門 ${leader.name} 在位 ${tenure} 年，退位傳賢，退居太上長老，專心大道。`,'major');
s.leaderId=null;s.leaderName=null;s.pendingSuccession=former;
leader=this.resolveSuccession(s,members,'退位傳賢',former,{allowDispute:true});
members=this.agents.filter(a=>a.alive&&a.sectId===s.id);
const elder=byId.get(former.formerLeaderId);
if(elder&&elder.alive&&elder.sectId===s.id&&leader&&elder.id!==leader.id)
s.elderIds=[elder.id,...(s.elderIds||[]).filter(id=>id!==elder.id)].slice(0,MAX_ELDERS);
if(!leader||!members.length)continue;
}
}
if(full)this.updateEldersHeir(s,members);
else{ // 年末修復：長老/嫡傳參照失效才重排，避免重複排序
const eldersOk=(s.elderIds||[]).every(id=>{const a=byId.get(id);
return a&&a.alive&&a.sectId===s.id&&a.id!==s.leaderId;});
const heir=s.heirId?byId.get(s.heirId):null;
const heirOk=!s.heirId||(heir&&heir.alive&&heir.sectId===s.id&&heir.id!==s.leaderId);
if(!eldersOk||!heirOk)this.updateEldersHeir(s,members);
}
if(!full){
s.cohesion=Math.max(0,Math.min(100,s.cohesion));
s.discipline=Math.max(0,Math.min(100,s.discipline));
s.internalTension=Math.max(0,Math.min(100,s.internalTension));
continue;
}
// 門規與凝聚力逐年演化（有界、緩變）
const discTarget=s.evil?40:s.alignment==='中立'?52:62;
s.discipline=Math.max(10,Math.min(95,s.discipline
+Math.max(-0.08,Math.min(0.08,(discTarget-s.discipline)*0.01))));
const target=34+s.discipline*0.18+(s.rank||0)*2
+Math.min(5,(s.elderIds||[]).length)
+(leader.realm>=(s.peakRealm||0)?6:-4)
+this.karmaFactor(s)*(s.evil?-3:4)
-(s.moraleShock||0)*30-s.internalTension*0.15+Math.min(4,(s.fame||0)/40);
s.cohesion=Math.max(5,Math.min(96,s.cohesion
+Math.max(-0.7,Math.min(0.7,target-s.cohesion))+(this.rng()-0.5)*0.4));
const tensionTarget=Math.max(0,70-s.cohesion)*1.2+(s.pendingSuccession?15:0);
s.internalTension=Math.max(0,Math.min(100,s.internalTension
+Math.max(-0.8,Math.min(0.8,tensionTarget-s.internalTension))));
// 內鬥分裂 / 長老叛門自立
if(members.length>=7&&s.cohesion<50&&s.internalTension>48
&&this.year-(s.lastSplitYear||-999)>160&&this.sects.length<MAX_SECTS_SPLIT){
const p=Math.min(0.01,0.002+(50-s.cohesion)*0.00025+(s.internalTension-48)*0.00015);
if(this.chance(p)){
const rebel=this.sortByLeaderScore(members.filter(a=>a.id!==s.leaderId&&(s.elderIds||[]).includes(a.id)),s,null)[0]
||members.filter(a=>a.id!==s.leaderId).sort((x,y)=>y.realm-x.realm)[0];
if(rebel){this.splitSect(s,rebel,'長老叛門自立');continue;}
}
}
if(s.internalTension>62&&members.length>=5&&this.chance(0.03)){
const foe=this.sortByLeaderScore(members.filter(a=>a.id!==s.leaderId),s,null)[0];
if(foe&&leader&&leader.alive){
this.stats.internalStrife=(this.stats.internalStrife||0)+1;
this.adjustDaoHeart(leader,-4);this.adjustDaoHeart(foe,-4); // 宗門內鬥，道心受損
s.cohesion=Math.max(0,s.cohesion-4);s.internalTension=Math.max(0,s.internalTension-10);
this.log(`🏯宗門內鬥！掌門 ${leader.name} 與 ${foe.name} 一派刀兵相見，門規蕩然。`,'major');
this.fight(leader,foe,'宗門內鬥',{revenge:true});
members=this.agents.filter(a=>a.alive&&a.sectId===s.id);
const cur=s.leaderId?byId.get(s.leaderId):null;
if(members.length&&(!cur||!cur.alive||cur.sectId!==s.id)){
const former=s.pendingSuccession;
this.resolveSuccession(s,members,former?former.reason:'內鬥後掌門空缺',former,{allowDispute:false});
}else if(members.length)this.updateEldersHeir(s,members);
}
}
}
}
betrayMaster(master,disciple,sect){
this.stats.discipleBetrayals=(this.stats.discipleBetrayals||0)+1;
if(sect){sect.cohesion=Math.max(0,(sect.cohesion===undefined?55:sect.cohesion)-6);
sect.internalTension=Math.min(100,(sect.internalTension||0)+10);}
this.dissolveMasterDisciple(disciple,'叛師');
this.adjustDaoHeart(disciple,-10);this.adjustDaoHeart(master,-6); // 叛師：雙方道心大傷
disciple.betrayedMaster=true;disciple.betrayedYear=this.year;
this.addKarma(disciple,0,48); // 欺師滅祖，惡業深重
this.addGrudge(master,disciple,68,'弟子叛師，欺師滅祖',true);
const masterSectId=master.sectId;
let dest=null,destText='遁走江湖，淪為散修';
const notAllied=x=>!masterSectId||!this.allianceBetween(masterSectId,x.id);
if(sect&&!sect.evil){
const evils=this.sects.filter(x=>x.evil&&x.id!==sect.id&&notAllied(x));
if(evils.length&&this.chance(0.62)){dest=this.pick(evils);destText='投身魔道，入魔叛師';}
}else if(sect&&sect.evil&&this.chance(0.40)){
const goods=this.sects.filter(x=>!x.evil&&x.id!==sect.id&&notAllied(x));
if(goods.length){dest=this.pick(goods);destText='棄暗投明，投奔';}
}
this.leaveSect(disciple,'叛師');
if(dest){
disciple.sectId=dest.id;disciple.x=dest.x;disciple.y=dest.y;dest.members=(dest.members||0)+1;
if(dest.evil)this.addKarma(disciple,0,20);
if(sect&&sect.id!==dest.id)
this.addGrudge({sectId:sect.id},{sectId:dest.id},35,'叛徒投敵',false);
}
this.log(`🗡 叛師！${disciple.name} 背叛師尊 ${master.name}${sect?'與':''}，${destText}，欺師滅祖，天下修士無不唾棄。`,'major');
if(master.alive&&this.chance(0.38)){ // 清理門戶
this.stats.masterPurges=(this.stats.masterPurges||0)+1;
this.log(`🎓 ${master.name} 怒髮衝冠，親自出手清理門戶，追殺叛徒 ${disciple.name}！`,'major');
this.fight(master,disciple,'清理門戶',{revenge:true});
}
}
masterYear(){
this.normalizeMasterRelations();
const byId=this.agentById();
const pairs=[];
for(const d of this.agents)if(d.alive&&d.masterId){
const m=byId.get(d.masterId);
if(m&&m.alive)pairs.push([m,d]);
}
for(const [master,disciple] of pairs){
if(!master.alive||!disciple.alive||disciple.masterId!==master.id)continue;
const sect=disciple.sectId?this.sectById(disciple.sectId):null;
const cohesion=sect?(sect.cohesion===undefined?55:sect.cohesion):55;
let bond=Math.max(0,Math.min(100,disciple.masterBond||55));
bond+=(58-bond)*0.004; // 師徒情誼隨歲月趨穩
if(sect&&master.sectId===sect.id)bond+=0.25;
else if(!master.sectId&&!disciple.sectId)bond+=0.10;
if(this.isParentOf(master,disciple))bond+=0.20;
if(cohesion>70)bond+=0.20;else if(cohesion<40)bond-=0.30;
const divergence=(this.karmaNet(master)>40&&(disciple.karmaBad||0)>70)
||(this.karmaNet(master)<-40&&(disciple.karmaGood||0)>70);
if(divergence)bond-=1.10; // 正邪/善惡殊途，師徒漸行漸遠
bond=Math.max(0,Math.min(100,bond));
disciple.masterBond=bond;disciple.masterRealmCache=master.realm;
// 師尊傳功：修為指點、功法傾向、職業傳承、傳道積善
if(this.chance(0.012+bond/100*0.008)){
this.stats.masterTransmissions=(this.stats.masterTransmissions||0)+1;
disciple.progress=Math.min(1.05,(disciple.progress||0)
+(0.03+this.rng()*0.05)/(1+disciple.realm*0.35)); // 傳功指點（境界越高相對增益越小）
disciple.bottleneck=Math.max(0,(disciple.bottleneck||0)-3); // 師尊指點關竅，瓶頸鬆動
this.adjustDaoHeart(disciple,0.3);this.adjustDaoHeart(master,0.2); // 傳道授業，道心漸明
disciple.masterBond=Math.min(100,bond+1.5);
if(this.chance(0.15)){if(sect&&sect.evil)this.addKarma(master,0,1);
else this.addKarma(master,this.ri(1,2),0);} // 傳道授業，善業漸積
let learned=null;
if(master.technique&&disciple.realm>=2
&&(!disciple.technique||disciple.technique.grade<master.technique.grade)
&&this.chance(0.004)){
disciple.technique={name:master.technique.name,grade:master.technique.grade,since:this.year};
learned=master.technique;
}else if(sect&&disciple.realm>=2&&!disciple.technique&&this.chance(0.003)){
const core=this.coreTechnique(sect);
if(core){disciple.technique={name:core.name,
grade:Math.min(core.grade,1+Math.floor(disciple.realm/2)),since:this.year};learned=disciple.technique;}
}
if(learned){
this.stats.techniquesGained++;
this.techniqueSources['師尊傳功']=(this.techniqueSources['師尊傳功']||0)+1;
if(learned.grade>=4)
this.log(`🎓 ${master.name} 傳功於弟子 ${disciple.name}，授以《${learned.name}》（${TECHNIQUE_GRADES[learned.grade].name}），衣缽有人。`,'major');
}
if(master.profession&&!disciple.profession&&disciple.realm>=2&&this.chance(0.05))
disciple.profession=master.profession; // 兼修之道亦隨師承
}
// 叛師 / 師徒反目
if(disciple.realm>=2&&disciple.age>=16){
let pBetray=0.000015; // 野心/功法誘惑：太平盛世亦偶有叛師
if(bond<45)pBetray+=0.0001;
if(bond<30)pBetray+=0.0003;
if((disciple.karmaBad||0)>=60)pBetray+=0.00015;
if((disciple.karmaBad||0)>=110)pBetray+=0.0003;
if(cohesion<38)pBetray+=0.0001;
if(divergence)pBetray+=0.00025;
if(sect&&sect.evil)pBetray+=0.00015; // 魔道師徒恩義更薄
if(disciple.realm>=master.realm-1)pBetray+=0.00005; // 青出於藍，野心漸生
if(disciple.chosen||(disciple.root&&disciple.root.mult>=2.3))pBetray+=0.00005; // 天才桀驁
if(sect&&(sect.internalTension||0)>55)pBetray+=0.00015; // 宗門內鬥，弟子另投明主
if((master.discipleIds||[]).length>=5)pBetray+=0.00005; // 師尊弟子眾多，偏心之怨
if(this.isParentOf(master,disciple))pBetray*=0.35; // 叛親師更罕見
pBetray=Math.min(0.002,pBetray);
if(pBetray>0&&this.chance(pBetray)){this.betrayMaster(master,disciple,sect);continue;}
if(bond<25&&this.chance(0.008)){
this.adjustDaoHeart(master,-6);this.adjustDaoHeart(disciple,-6); // 師徒反目，道心大傷
this.stats.masterFeuds=(this.stats.masterFeuds||0)+1;
this.dissolveMasterDisciple(disciple,'師徒反目');
this.addGrudge(master,disciple,42,'師徒反目，恩斷義絕',false);
this.addGrudge(disciple,master,36,'師徒反目，恩斷義絕',false);
if(sect){sect.cohesion=Math.max(0,cohesion-3);
sect.internalTension=Math.min(100,(sect.internalTension||0)+6);}
this.log(`💔 師徒反目！${master.name} 與弟子 ${disciple.name} 理念相左、恩斷義絕，自此形同陌路。`,'major');
continue;
}
}
}
// 拜師：同宗長老收徒 / 散修拜散修強者（每年至多兩對，貴精不貴多）
const disciplesPool=[];const mastersBySect=new Map();const rogueMasters=[];
for(const a of this.agents){
if(!a.alive)continue;
if(a.realm>=1&&a.realm<=5&&!a.masterId&&a.age>=8)disciplesPool.push(a);
if(a.realm>=4&&(a.discipleIds||[]).length<this.maxDisciples(a)){
if(a.sectId){if(!mastersBySect.has(a.sectId))mastersBySect.set(a.sectId,[]);mastersBySect.get(a.sectId).push(a);}
else rogueMasters.push(a);
}}
if(disciplesPool.length){
for(let attempt=0;attempt<2&&disciplesPool.length;attempt++){
const disciple=this.pick(disciplesPool);
disciplesPool.splice(disciplesPool.indexOf(disciple),1);
if(disciple.masterId||!disciple.alive)continue;
let pool=disciple.sectId?(mastersBySect.get(disciple.sectId)||[]):rogueMasters;
// 父母師承優先（血脈傳承）
const parent=(disciple.parentIds||[]).map(id=>byId.get(id))
.find(p=>p&&p.alive&&this.masterCompatible(p,disciple));
let master=parent||null;
if(!master){
const cands=pool.filter(m=>this.masterCompatible(m,disciple))
.sort((x,y)=>(y.realm*2-(y.discipleIds||[]).length)-(x.realm*2-(x.discipleIds||[]).length));
master=cands.length?this.pick(cands.slice(0,Math.min(4,cands.length))):null;
}
if(!master)continue;
const sect=disciple.sectId?this.sectById(disciple.sectId):null;
const cohesion=sect?(sect.cohesion===undefined?55:sect.cohesion):55;
const discipline=sect?(sect.discipline===undefined?55:sect.discipline):55;
if(!this.chance(0.34+cohesion/300+discipline/500))continue; // 凝聚力/門規助師徒結成
const origin=parent?'血脈傳承':sect?(master.id===sect.leaderId?'掌門親傳':'同宗長老收徒'):'散修拜師';
if(this.formMasterDisciple(master,disciple,origin)){
if(disciple.chosen||master.realm>=6||disciple.realm>=4||this.chance(0.06))
this.log(`🎓 ${disciple.name}（${REALMS[disciple.realm].name}）拜 ${master.name}（${REALMS[master.realm].name}）為師（${origin}）${sect?'，入師門':''}。`,'good');
}
}
}
}
governanceStats(){
const byId=this.agentById();
let pairs=0;const masters=[];
for(const a of this.agents)if(a.alive&&a.realm>=1){
if(a.masterId)pairs++;
if((a.discipleIds||[]).length)
masters.push({master:a,discipleCount:a.discipleIds.length,
disciples:a.discipleIds.map(id=>byId.get(id)).filter(x=>x&&x.alive)});
}
masters.sort((x,y)=>(y.discipleCount-x.discipleCount)||(y.master.realm-x.master.realm));
const leaders=[...this.sects].sort((x,y)=>(y.prestige||0)-(x.prestige||0)).map(s=>{
this.ensureGovernanceFields(s);
return {sect:s,
leader:s.leaderId?byId.get(s.leaderId):null,
elders:(s.elderIds||[]).map(id=>byId.get(id)).filter(x=>x&&x.alive),
heir:s.heirId?byId.get(s.heirId):null};
});
const avg=key=>this.sects.length
?this.sects.reduce((sum,s)=>sum+(s[key]===undefined?55:s[key]),0)/this.sects.length:0;
return {pairs,masters,leaders,avgCohesion:avg('cohesion'),
avgDiscipline:avg('discipline'),avgTension:avg('internalTension'),
totalElders:leaders.reduce((n,x)=>n+x.elders.length,0)};
}


/* ============ 閉關悟道・道心心魔・瓶頸突破 ============ */
/* 不變量：道心/瓶頸恆在 0..100；閉關僅限在世築基以上，
   seclusionUntil 恆在 (year, year+30] 或為 0（未閉關），到期/死亡/飛升必清除，
   無人能永久閉關。舊存檔缺欄位時道心依業力/封心推導、瓶頸依修為進度推導；
   異常/字串/超界值於載入、年末與存檔前正規化（normalizeDaoState）。 */
daoNum(v){ // 舊存檔容錯：數字字串亦可讀，其餘視為缺值
if(typeof v==='number'&&Number.isFinite(v))return v;
if(typeof v==='string'&&v.trim()!==''&&Number.isFinite(Number(v)))return Number(v);
return NaN;}
derivedDaoHeart(a){ // 缺值推導：善業護持道心、惡業/封心傷道心
return Math.max(5,Math.min(95,DAO_HEART_DEFAULT+18*this.karmaFactor(a)-(a.heartSealed?8:0)));}
daoHeartOf(a){const v=a?this.daoNum(a.daoHeart):NaN;
return Number.isFinite(v)?Math.max(0,Math.min(100,v)):this.derivedDaoHeart(a||{});}
adjustDaoHeart(a,delta){if(!a||!Number.isFinite(delta))return;
a.daoHeart=Math.max(0,Math.min(100,this.daoHeartOf(a)+delta));}
isSecluded(a){return !!(a&&a.alive&&a.realm>=2&&Number.isFinite(a.seclusionUntil)
&&a.seclusionUntil>this.year);}
ensureDaoFields(a){
if(!a)return a;
const dh=this.daoNum(a.daoHeart);
a.daoHeart=Number.isFinite(dh)?Math.max(0,Math.min(100,Math.round(dh*10)/10))
:Math.round(this.derivedDaoHeart(a)*10)/10;
const bn=this.daoNum(a.bottleneck);
a.bottleneck=Number.isFinite(bn)?Math.max(0,Math.min(100,Math.round(bn*10)/10))
:Math.max(0,Math.min(30,((a.progress||0)-0.7)*60)); // 舊存檔：修為近衝關者瓶頸略高
let until=this.daoNum(a.seclusionUntil);
if(a.alive&&a.realm>=2&&Number.isFinite(until)&&until>0&&until<=this.year){
// 到期出關（確定性、不擲骰：載入/年末/存檔前正規化皆可安全執行）
a.seclusionUntil=0;a.seclusionSince=0;
if(until>=this.year-1){ // 剛到期者功行圓滿；久遠殘留僅清除
a.daoHeart=Math.max(0,Math.min(100,a.daoHeart+1.5));
a.bottleneck=Math.max(0,a.bottleneck-8);
const cd0=this.daoNum(a.seclusionCooldownUntil);
a.seclusionCooldownUntil=Math.max(Number.isFinite(cd0)?cd0:0,this.year+6+Math.min(10,a.realm));}
}else if(!a.alive||a.realm<2||!Number.isFinite(until)||until<=this.year){
a.seclusionUntil=0;a.seclusionSince=0;
}else{
until=Math.min(Math.floor(until),this.year+SECLUSION_MAX_YEARS); // 硬上限：最長再閉 30 年
let since=this.daoNum(a.seclusionSince);
if(!Number.isFinite(since)||since>this.year||since>=until)since=this.year;
if(until-since>SECLUSION_MAX_YEARS)since=until-SECLUSION_MAX_YEARS;
a.seclusionUntil=until;a.seclusionSince=Math.floor(since);
}
const cd=this.daoNum(a.seclusionCooldownUntil);
a.seclusionCooldownUntil=Number.isFinite(cd)
?Math.max(0,Math.min(Math.floor(cd),this.year+60)):0;
const en=this.daoNum(a.enlightenments);
a.enlightenments=Number.isFinite(en)?Math.max(0,Math.floor(en)):0;
return a;}
normalizeDaoState(){ // 載入/年末/存檔前裁決（確定性，不擲骰）
for(const a of this.agents)this.ensureDaoFields(a);
for(const k of ['seclusions','seclusionYears','enlightenments',
'heartDemonEvents','deviationDeaths']){
const v=this.daoNum(this.stats[k]);
this.stats[k]=Number.isFinite(v)?Math.max(0,Math.floor(v)):0;}
}
breakthroughDaoFactor(a){ // 瓶頸＋道心對衝關率的淨倍率（有界約 0.83..1.09）
const bn=Math.max(0,Math.min(100,a.bottleneck||0));
let f=1-Math.min(BOTTLENECK_PENALTY_CAP,bn/100*BOTTLENECK_PENALTY_CAP);
if(bn<15)f+=BOTTLENECK_BONUS_CAP*(1-bn/15); // 瓶頸全消，心無掛礙
f*=1+Math.max(-1,Math.min(1,(this.daoHeartOf(a)-DAO_HEART_DEFAULT)/45))*DAO_HEART_BREAK_CAP;
return f;}
heartDemonBreakP(a){ // 衝關心魔劫機率（封頂；道侶/師尊護法鎮心魔）
const dh=this.daoHeartOf(a),bn=Math.max(0,Math.min(100,a.bottleneck||0));
let p=0;
if(dh<40)p+=(40-dh)/40*0.10;
if(bn>70)p+=(bn-70)/30*0.05;
if((a.karmaBad||0)>=90)p+=0.03;
if(a.heartSealed)p+=0.03;
if(a.partnerId)p*=1-Math.min(0.35,Math.max(0,(a.partnerBond||50))/100*0.35);
if(a.masterId)p*=1-Math.min(0.25,Math.max(0,(a.masterBond||50))/100*0.25);
return Math.min(HEART_DEMON_P_CAP,Math.max(0,p));}
seclusionDuration(realm){ // 境界越高閉關越久，恆在 3..30 年
const lo=Math.min(12,2+realm),hi=Math.min(SECLUSION_MAX_YEARS,Math.round(4+realm*2.6));
return this.ri(Math.max(3,lo),Math.max(3,hi));}
startSeclusion(a,reason){
if(!a||!a.alive||a.realm<2||this.isSecluded(a))return false;
this.ensureDaoFields(a);
const dur=this.seclusionDuration(a.realm);
a.seclusionSince=this.year;a.seclusionUntil=this.year+dur;
this.stats.seclusions=(this.stats.seclusions||0)+1;
if(a.realm>=6||a.chosen||this.chance(0.03))
this.log(`🧘 ${this.agentLabel(a)}${reason?'因'+reason+'，':''}封閉洞府，閉關悟道（預計 ${dur} 年），${(a.bottleneck||0)>=50?'欲破瓶頸（瓶頸'+Math.round(a.bottleneck)+'）':'靜參大道'}，不問世事。`,'good');
return true;}
endSeclusion(a,reason){
if(!a||!(a.seclusionUntil>0))return false;
const years=Math.max(0,this.year-(a.seclusionSince||this.year));
a.seclusionUntil=0;a.seclusionSince=0;
a.seclusionCooldownUntil=this.year+this.ri(4,14)+Math.min(10,a.realm);
this.adjustDaoHeart(a,1.5); // 出關明心
a.bottleneck=Math.max(0,(a.bottleneck||0)-8);
if(a.realm>=6||a.chosen||years>=15)
this.log(`🧘 ${this.agentLabel(a)}閉關 ${years} 年後${reason||'功行圓滿'}出關，道心${Math.round(this.daoHeartOf(a))}、瓶頸${Math.round(a.bottleneck||0)}，氣息愈發深沉。`,'good');
return true;}
tryEnlightenment(a){ // 悟道頓悟：閉關中稀有觸發，境界越高越罕（氣運/體質/功法/道心助之）
if(!this.isSecluded(a))return false;
let p=0.0015*Math.pow(0.65,Math.max(0,a.realm-3));
p*=(0.6+0.4*Math.min(2.4,a.luck||1))*(a.body?1.5:1)
*(a.technique?1+a.technique.grade*0.12:1)*(a.chosen?2:1)
*(0.7+this.daoHeartOf(a)/100*0.6)*(1-Math.min(100,a.bottleneck||0)/250);
if(!this.chance(Math.min(0.006,p)))return false;
this.stats.enlightenments=(this.stats.enlightenments||0)+1;
a.enlightenments=(a.enlightenments||0)+1;
a.progress=Math.min(1.05,(a.progress||0)+(0.45+this.rng()*0.55)/(1+a.realm*0.12));
if(a.progress>=1&&this.chance(0.5))a.progress=1.01; // 頓悟衝關，一鼓作氣
a.bottleneck=Math.max(0,(a.bottleneck||0)-45);
this.adjustDaoHeart(a,this.ri(6,10));
a.luck=Math.min(2.8,(a.luck||1)+0.03);
this.log(`✨🧘 悟道頓悟！${this.agentLabel(a)}閉關之中忽有所悟，天地異象，靈氣成漩，瓶頸頓消、道心大進（道心${Math.round(this.daoHeartOf(a))}），修為躍升！`,'major');
return true;}

/* ============ 個人命運・志向與生平（Steam 批次 7，規格 §12.4） ============
   LOD：只模擬具名修士（煉氣以上立志、築基以上自主行動），凡人與聚合
   弟子不逐人模擬。推導與行動皆用確定性雜湊，不耗世界 RNG，不擾動
   既有隨機序列；效果封頂且只動既有數值。 */
aspirationHash01(a,salt){ // 確定性 0..1（種子+id+年份+鹽）
  return (hashSeed(this.seed+'-asp-'+(a?a.id:0)+'-'+this.year+'-'+salt)%100000)/100000;}
personalityOf(a){ // 性格：依業力/氣運/道心/年齡確定性推導（不入存檔）
  if(!a)return '穩健';
  if((a.karmaBad||0)>=80)return '狠厲';
  if(this.karmaNet(a)>=40)return '重情';
  if((a.luck||1)>=1.55)return '趨利';
  if(this.daoHeartOf(a)>=70)return '清修';
  if(a.age<=25)return '進取';
  return '穩健';}
personalGrudgesOf(a){ // 個人恩怨（holder 為本人，非宗門）
  if(!a)return [];
  const key='a'+a.id+'>';
  return this.grudges.filter(g=>g.key&&g.key.startsWith(key));}
aspirationScores(a){ // 六志向分數：只讀既有欄位，確定性、無 RNG
  const h=hashSeed(this.seed+'-aspbase-'+a.id+'-'+a.name);
  const jit=i=>(((h>>>(i*4))%100)/100)*1.2; // 個人稟賦微擾，破同分
  const grudges=this.personalGrudgesOf(a);
  const maxGrudge=grudges.reduce((m,g)=>Math.max(m,g.intensity||0),0);
  const blood=grudges.some(g=>g.blood&&(g.intensity||0)>=40);
  const sect=a.sectId?this.sectById(a.sectId):null;
  return {
    dao:2.6+(this.daoHeartOf(a)-55)/18+((a.root?a.root.mult:1)-1)*1.2
      +(this.isSecluded(a)?1.5:0)+((a.bottleneck||0)>=50?0.8:0)+jit(0),
    wealth:1.8+Math.max(0,(a.luck||1)-1)*2+(a.profession?1.6:0)
      +(sect&&sect.evil?0.5:0)+(a.karmaBad||0)/150+jit(1),
    revenge:maxGrudge/22+(blood?3.6:0)+(a.avengerOf?3:0)+jit(2)*0.3,
    family:1.7+(sect?0.5:0)+(a.partnerId?2.2:0)+Math.min(a.childrenCount||0,4)*0.9
      +(a.clanName?1.2:0)+(this.karmaNet(a)>=40?0.8:0)
      +Math.min((a.discipleIds||[]).length,3)*0.3+jit(3),
    treasure:1.2+Math.max(0,(a.luck||1)-1)*2.4+(a.pet?0.6:0)
      +(a.realm<=3?0.5:0)+(this.karmaNet(a)<=-30?0.7:0)+jit(4),
    fame:1.4+(a.realm||0)*0.22+(a.chosen?1.5:0)+(a.age<40?0.5:0)
      +((a.root&&a.root.mult>=1.8)?0.8:0)+jit(5)};}
deriveAspiration(a){
  const sc=this.aspirationScores(a);
  let best=ASPIRATION_KEYS[0];
  for(const k of ASPIRATION_KEYS)if(sc[k]>sc[best])best=k;
  return best;}
ensureAspiration(a){ // 缺值/畸形推導；凡人不立志。回傳志向 key 或 null
  if(!a||(a.realm||0)<1)return null;
  if(!ASPIRATIONS[a.aspiration]){
    a.aspiration=this.deriveAspiration(a);
    a.aspirationSince=this.year;}
  const since=this.daoNum(a.aspirationSince);
  a.aspirationSince=Number.isFinite(since)
    ?Math.max(0,Math.min(this.year,Math.floor(since))):this.year;
  if(!Array.isArray(a.lifeLog))a.lifeLog=[];
  return a.aspiration;}
lifeNote(a,text,major){ // 生平年表：上限 40 筆、單筆截斷、同年同文不重複
  if(!a||!text)return;
  if((a.realm||0)<1&&!major)return;
  if(!Array.isArray(a.lifeLog))a.lifeLog=[];
  const t=String(text).slice(0,64);
  const last=a.lifeLog[a.lifeLog.length-1];
  if(last&&last.y===this.year&&last.t===t)return;
  a.lifeLog.push({y:this.year,t});
  if(a.lifeLog.length>LIFE_LOG_CAP)a.lifeLog.splice(0,a.lifeLog.length-LIFE_LOG_CAP);}
normalizeAspirationState(){ // 載入/年末/存檔前裁決（確定性，不擲骰）
  for(const a of this.agents){
    if((a.realm||0)>=1)this.ensureAspiration(a);
    else if(a.aspiration&&!ASPIRATIONS[a.aspiration])a.aspiration=null;
    if(Array.isArray(a.lifeLog)){
      a.lifeLog=a.lifeLog.map(e=>Array.isArray(e)?{y:e[0],t:e[1]}:e)
        .filter(e=>e&&Number.isFinite(e.y)&&typeof e.t==='string')
        .map(e=>({y:Math.floor(e.y),t:e.t.slice(0,64)})).slice(-LIFE_LOG_CAP);
    }else a.lifeLog=[];
  }
  if(!Array.isArray(this.fallen))this.fallen=[];
  for(const f of this.fallen){
    if(f.aspiration&&!ASPIRATIONS[f.aspiration])f.aspiration=null;
    f.aspirationLabel=f.aspiration?ASPIRATIONS[f.aspiration].label:(f.aspirationLabel||null);
    if(!Number.isFinite(f.livedYears))f.livedYears=Number.isFinite(f.age)?f.age:null;
    if(!Number.isFinite(f.birthYear))
      f.birthYear=(Number.isFinite(f.year)&&Number.isFinite(f.age))?f.year-f.age:null;
  }
  if(this.fallen.length>FALLEN_CAP)this.fallen.length=FALLEN_CAP;
  for(const k of ['aspirationActions','aspirationShifts']){
    const v=this.daoNum(this.stats[k]);
    this.stats[k]=Number.isFinite(v)?Math.max(0,Math.floor(v)):0;}
  if(!this.stats.aspirationActionsByKind
    ||typeof this.stats.aspirationActionsByKind!=='object')
    this.stats.aspirationActionsByKind={};
  for(const k of Object.keys(this.stats.aspirationActionsByKind))
    if(!ASPIRATIONS[k])delete this.stats.aspirationActionsByKind[k];
}
maybeShiftAspiration(a){ // 轉志：遲滯（分數明顯超越）＋冷卻；血仇可加速
  const cur=this.ensureAspiration(a);if(!cur)return false;
  const sc=this.aspirationScores(a);
  let best=cur;
  for(const k of ASPIRATION_KEYS)if(sc[k]>sc[best])best=k;
  if(best===cur)return false;
  const bloodStrong=best==='revenge'&&this.personalGrudgesOf(a)
    .some(g=>g.blood&&(g.intensity||0)>=70);
  const cooldown=bloodStrong?3:ASPIRATION_SHIFT_COOLDOWN;
  if(this.year-(a.aspirationSince||0)<cooldown)return false;
  const margin=bloodStrong?1.0:ASPIRATION_SHIFT_MARGIN;
  if(sc[best]-sc[cur]<margin)return false;
  const reason=best==='revenge'?'血仇未報，立誓雪恨'
    :best==='family'?'道侶兒女在側，轉而守護家人'
    :best==='dao'?'歷經世事，道心漸明'
    :best==='wealth'?'看透修行耗費，轉而積攢靈石'
    :best==='treasure'?'機緣屢至，志在奪寶'
    :'聲名漸起，志在揚名天下';
  a.aspiration=best;a.aspirationSince=this.year;
  this.stats.aspirationShifts=(this.stats.aspirationShifts||0)+1;
  this.lifeNote(a,'志向轉變：'+reason+'，改志【'+ASPIRATIONS[best].label+'】。',true);
  if(a.realm>=5||a.chosen)
    this.log(ASPIRATIONS[best].icon+' '+this.agentLabel(a)+reason+'，改志【'+ASPIRATIONS[best].label+'】。','good');
  return true;}
aspirationYear(){
  for(const a of this.agents){
    if(!a.alive||a.realm<2)continue; // LOD：築基以上具名修士才自主行動
    this.ensureAspiration(a);
    this.maybeShiftAspiration(a);
    const kind=a.aspiration;
    const pers=this.personalityOf(a);
    let p=ASPIRATION_ACTION_P
      +(pers==='進取'?0.05:pers==='清修'&&kind==='dao'?0.05:0)
      +(a.chosen?0.04:0);
    p=Math.min(0.28,p);
    if(this.aspirationHash01(a,'act')>=p)continue;
    if(this.isSecluded(a)&&kind!=='dao')continue; // 閉關中不問世事
    if((a.injuredUntil||0)>this.year
      &&(kind==='revenge'||kind==='treasure'||kind==='fame'))continue;
    this.aspirationAction(a,kind);
  }
}
aspirationAction(a,kind){ // 自主行動：效果小幅封頂，只動既有數值
  const sect=a.sectId?this.sectById(a.sectId):null;
  const gainProgress=d=>{ // 修為增益封頂且不越過衝關門檻（衝關仍走原流程）
    a.progress=Math.min(0.995,Math.max(0,(a.progress||0)+Math.min(0.015,d)));};
  let note=null;
  if(kind==='dao'){
    if(!this.isSecluded(a)&&(a.bottleneck||0)>=60
      &&(a.seclusionCooldownUntil||0)<=this.year
      &&this.aspirationHash01(a,'seclude')<0.5){
      // 確定性閉關（不用 startSeclusion 的擲骰版，避免擾動世界 RNG 序列）
      const dur=3+Math.floor(this.aspirationHash01(a,'seclude-dur')
        *Math.min(12,2+a.realm*2));
      a.seclusionSince=this.year;a.seclusionUntil=this.year+dur;
      this.stats.seclusions=(this.stats.seclusions||0)+1;
      if(a.realm>=6||a.chosen)
        this.log('🧘 '+this.agentLabel(a)+'因志在求道，封閉洞府，閉關悟道（預計 '+dur+' 年），不問世事。','good');
      note='瓶頸鬱結，封閉洞府閉關悟道（預計 '+dur+' 年）。';
    }
    if(!note){gainProgress(0.008+a.realm*0.001);
      a.bottleneck=Math.max(0,(a.bottleneck||0)-3);
      this.adjustDaoHeart(a,0.6);
      note='靜坐參悟，道心漸明，瓶頸微鬆。';}
  }else if(kind==='wealth'){
    const gain=Math.min(48,4+a.realm*6); // 單次獲利封頂（靈石）
    if(sect)sect.wealth=Math.max(0,(sect.wealth||0)+gain);
    else gainProgress(0.005); // 散修以靈石換丹藥，微助修為
    note='隨商隊往來坊市，獲利約 '+Math.round(gain)+' 靈石'
      +(sect?'，充實宗門庫房。':'，換得丹藥助修行。');
  }else if(kind==='revenge'){
    const gs=this.personalGrudgesOf(a)
      .sort((x,y)=>(y.intensity||0)-(x.intensity||0));
    const g=gs[0];
    gainProgress(0.008);this.adjustDaoHeart(a,-0.3);
    if(g){
      g.intensity=Math.max(0,(g.intensity||0)-6); // 尋仇逼近，仇恨漸消解/了結
      if(g.intensity<=0){
        this.grudges=this.grudges.filter(x=>x!==g);
        a.karmaGood=Math.min(KARMA_CAP,(a.karmaGood||0)+5);
        note='與仇家'+g.targetName+'的恩怨就此了結，放下執念。';
        this.lifeNote(a,note,true);note=null;
      }else note='磨劍尋仇，追索仇家'+g.targetName+'的蹤跡。';
    }else note='仇家已杳，仍日夜磨劍，劍意漸盛。';
  }else if(kind==='family'){
    if(a.partnerId)a.partnerBond=Math.min(100,(a.partnerBond||50)+2);
    if(sect&&Number.isFinite(sect.cohesion))
      sect.cohesion=Math.min(100,sect.cohesion+0.4);
    a.karmaGood=Math.min(KARMA_CAP,(a.karmaGood||0)+2);
    this.adjustDaoHeart(a,0.4);
    note=a.partnerId||(a.childrenCount||0)>0
      ?'守護家人，傳授兒女修行心得，闔家安穩。'
      :'巡護山門，照拂同門後輩。';
  }else if(kind==='treasure'){
    if(this.aspirationHash01(a,'treasure-risk')<0.08){
      a.bottleneck=Math.min(100,(a.bottleneck||0)+6);
      note='探秘境遇險，鎩羽而歸，瓶頸反增。';
    }else{
      gainProgress(0.01);
      a.luck=Math.min(2.8,(a.luck||1)+0.01);
      a.bottleneck=Math.min(100,(a.bottleneck||0)+2);
      note='深入秘境探索，略有所獲，修為精進。';
    }
  }else{ // fame
    gainProgress(0.008);this.adjustDaoHeart(a,0.3);
    a.bottleneck=Math.min(100,(a.bottleneck||0)+1);
    if(sect&&Number.isFinite(sect.prestige))
      sect.prestige=Math.min(400,sect.prestige+0.3);
    note='挑戰同輩高手切磋比武，聲名漸起。';
  }
  this.stats.aspirationActions=(this.stats.aspirationActions||0)+1;
  const byKind=this.stats.aspirationActionsByKind
    ||(this.stats.aspirationActionsByKind={});
  byKind[kind]=(byKind[kind]||0)+1;
  if(note){ // 年表節流：高境界/主角必記，其餘至少間隔 4 年
    const last=a.lifeLog&&a.lifeLog[a.lifeLog.length-1];
    const gap=a.realm>=5||a.chosen?0:a.realm>=4?4:a.realm>=3?8:12;
    if(!last||this.year-last.y>=gap)this.lifeNote(a,note,false);
  }
  return kind;
}
aspirationDistribution(){ // 當世具名修士志向分佈（UI/測試用）
  const dist={};for(const k of ASPIRATION_KEYS)dist[k]=0;
  for(const a of this.agents)
    if(a.alive&&a.realm>=1&&ASPIRATIONS[a.aspiration])dist[a.aspiration]++;
  return dist;}
personPage(a){ // 人物頁資料：關係連結只取既有欄位，缺失即空
  if(!a)return null;
  this.ensureAspiration(a);
  const byId=this.agentById();
  const link=id=>{const p=id?byId.get(id):null;
    return p?{id:p.id,name:p.name,realm:p.realm,alive:!!p.alive}:null;};
  const children=(a.childrenIds||[]).map(link).filter(Boolean);
  const disciples=(a.discipleIds||[]).map(link).filter(Boolean);
  const grudges=this.personalGrudgesOf(a).map(g=>({
    targetId:g.targetAgentId||null,targetName:g.targetName,
    intensity:Math.round(g.intensity||0),blood:!!g.blood,reason:g.reason}));
  return {id:a.id,name:a.name,age:a.age,realm:a.realm,peak:a.peak||a.realm,
    sect:a.sectId?this.sectName(a.sectId):'散修',
    aspiration:a.aspiration,personality:this.personalityOf(a),
    daoHeart:Math.round(this.daoHeartOf(a)),bottleneck:Math.round(a.bottleneck||0),
    root:a.root?a.root.label:null,body:a.body?a.body.name:null,
    profession:a.profession||null,chosen:!!a.chosen,
    master:link(a.masterId)||(a.masterName?{id:null,name:a.masterName}:null),
    formerMaster:a.formerMasterName||null,
    partner:link(a.partnerId)||(a.partnerName?{id:null,name:a.partnerName}:null),
    children,childrenCount:a.childrenCount||children.length,
    disciples,grudges,clan:a.clanName||a.family||null,
    lifeLog:Array.isArray(a.lifeLog)?a.lifeLog.slice():[]};}

daoYear(){
this.normalizeDaoState();
const leaderIds=new Set(this.sects.map(x=>x.leaderId).filter(Boolean));
for(const a of [...this.agents]){
if(!a.alive||a.realm<1)continue;
const secluded=this.isSecluded(a);
// 道心演化：趨向業力/感情決定的常態，緩變有界
const sect=a.sectId?this.sectById(a.sectId):null;
let target=DAO_HEART_DEFAULT+20*this.karmaFactor(a);
if((a.karmaBad||0)>=90)target-=10; // 惡業深重，道心蒙塵
if(a.partnerId&&(a.partnerBond||0)>=70)target+=4; // 道侶感情深厚，道心安定
if(a.masterId&&(a.masterBond||0)>=70)target+=3; // 師徒情深
if(a.heartSealed)target-=10;
if(sect&&sect.evil)target-=4;
target=Math.max(8,Math.min(94,target));
const dh=this.daoHeartOf(a);
a.daoHeart=Math.max(0,Math.min(100,dh+Math.max(-0.35,Math.min(0.35,target-dh))
+(this.rng()-0.5)*0.12+(secluded?0.22:0))); // 閉關靜修養道心
if(a.realm>=2&&this.karmaNet(a)>60&&this.chance(0.02))this.adjustDaoHeart(a,1.5); // 傳道行善
if((a.karmaBad||0)>=90&&this.chance(0.05))this.adjustDaoHeart(a,-2);
// 瓶頸演化：修為近衝關而未破則鬱結；丹藥/師尊/道侶/閉關可疏解
let bn=a.bottleneck||0;
if((a.progress||0)>=0.6)bn+=(a.progress-0.55)*8*(1+a.realm*0.08);
else if((a.progress||0)<0.45)bn-=0.8;
if(secluded)bn-=4+a.realm*0.4; // 閉關悟道疏解瓶頸
if(sect&&(sect.pillBonus||0)>0&&(a.progress||0)>=0.7&&this.chance(0.10))bn-=4; // 丹藥沖關
if(a.partnerId&&(a.partnerBond||0)>=70&&this.chance(0.06)){bn-=3;this.adjustDaoHeart(a,0.4);} // 道侶護法
a.bottleneck=Math.max(0,Math.min(100,bn));
// 閉關生命週期：計年、頓悟、到期必出關
if(secluded){
this.stats.seclusionYears=(this.stats.seclusionYears||0)+1;
if((a.injuredUntil||0)>this.year&&this.chance(0.3))
a.injuredUntil=Math.max(this.year,a.injuredUntil-1); // 閉關療傷
this.tryEnlightenment(a);
if(a.alive&&this.year>=a.seclusionUntil)this.endSeclusion(a);
continue;
}
if(a.realm<2||this.year<(a.seclusionCooldownUntil||0))continue;
let p=0.007+bn/100*0.028+((a.progress||0)>0.8?0.018:0)
+(this.daoHeartOf(a)<35?0.012:0)+(a.realm>=7?0.008:0);
if(leaderIds.has(a.id))p*=0.45; // 掌門俗務纏身，較少長閉關
if(a.chosen)p*=0.8;
if(this.chance(Math.min(0.07,p)))
this.startSeclusion(a,bn>=55?'瓶頸難破':this.daoHeartOf(a)<35?'道心動搖':null);
}
}
daoStats(){
this.normalizeDaoState();
const cult=this.livingCultivators().filter(a=>a.realm>=2);
const secluded=cult.filter(a=>this.isSecluded(a))
.sort((x,y)=>y.realm-x.realm||x.seclusionUntil-y.seclusionUntil);
const avg=cult.length?cult.reduce((n,a)=>n+this.daoHeartOf(a),0)/cult.length:0;
const avgBn=cult.length?cult.reduce((n,a)=>n+(a.bottleneck||0),0)/cult.length:0;
return {secluded,secludedCount:secluded.length,avgDaoHeart:avg,avgBottleneck:avgBn,
daoBoard:[...cult].sort((x,y)=>this.daoHeartOf(y)-this.daoHeartOf(x)||y.realm-x.realm).slice(0,6),
enlightenmentBoard:[...cult].filter(a=>(a.enlightenments||0)>0)
.sort((x,y)=>(y.enlightenments-x.enlightenments)||y.realm-x.realm).slice(0,6)};
}

  /* ============ 隕落榜 / 結仇 / 同盟 / 戰鬥 ============ */
   /* ============ 業力因果 ============ */
ensureKarma(o){if(o){o.karmaGood=Math.max(0,Math.min(KARMA_CAP,o.karmaGood||0));
o.karmaBad=Math.max(0,Math.min(KARMA_CAP,o.karmaBad||0));}return o;}
karmaNet(o){return o?(o.karmaGood||0)-(o.karmaBad||0):0;}
karmaFactor(o){return Math.tanh(this.karmaNet(o)/220);} // -1..1 壓縮因子，邊際遞減
karmaIcon(o){return KARMA_GOOD_LABEL(this.karmaNet(o));}
addKarma(target,good,bad){
if(!target||(!good&&!bad))return;
this.ensureKarma(target);
if(good){const g=Math.min(good,KARMA_CAP-target.karmaGood);
target.karmaGood+=g;this.stats.karmaGoodGained+=g;}
if(bad){const b=Math.min(bad,KARMA_CAP-target.karmaBad);
target.karmaBad+=b;this.stats.karmaBadGained+=b;}
// 宗門共業：弟子善惡，宗門分擔近兩成；宗門善惡亦沾染門下最強者
if(target.sectId&&target.realm!==undefined){
const s=this.sectById(target.sectId);
if(s){this.ensureKarma(s);
s.karmaGood=Math.min(KARMA_CAP,(s.karmaGood||0)+(good||0)*0.18);
s.karmaBad=Math.min(KARMA_CAP,(s.karmaBad||0)+(bad||0)*0.18);}
}
}
killKarma(killer,victim,reason,opts){
opts=opts||{};
const vSect=victim.sectId?this.sectById(victim.sectId):null;
const kSect=killer.sectId?this.sectById(killer.sectId):null;
const victimEvil=(vSect&&vSect.evil)||(victim.karmaBad||0)>=90
||this.bounties.some(b=>b.targetId===victim.id);
if(victimEvil&&!(kSect&&kSect.evil)){
this.addKarma(killer,20+victim.realm*7,opts.assassination?10:0); // 斬妖除魔積善業
this.adjustDaoHeart(killer,2); // 斬妖除魔，道心清明
return;
}
let bad=opts.assassination?48:opts.revenge?12:reason==='殺人奪寶'?42:26;
bad+=victim.realm*8;
if(victim.chosen)bad+=70; // 殺氣運之子，天怒人怨
if(victim.realm<=1)bad+=18; // 欺凌弱小
this.addKarma(killer,0,bad);
this.adjustDaoHeart(killer,-Math.min(8,bad/12)); // 殺戮結惡業，道心蒙塵
if((killer.karmaBad||0)>=160&&this.chance(0.5))
this.log(`${killer.name} 惡業滔天（惡業${Math.round(killer.karmaBad)}），黑氣纏身，正道修士人人得而誅之！`,'major');
}
karmaTotals(){
let good=0,bad=0;
for(const a of this.agents)if(a.alive&&a.realm>=1){good+=a.karmaGood||0;bad+=a.karmaBad||0;}
for(const s of this.sects){good+=s.karmaGood||0;bad+=s.karmaBad||0;}
for(const k of this.demonKings)if(k.alive){good+=k.karmaGood||0;bad+=k.karmaBad||0;}
return {good:Math.round(good),bad:Math.round(bad),net:Math.round(good-bad)};
}
karmaBoards(n){
const cult=this.livingCultivators();
return {
good:[...cult].filter(a=>(a.karmaGood||0)>0)
.sort((a,b)=>(b.karmaGood||0)-(a.karmaGood||0)).slice(0,n||6),
bad:[...cult].filter(a=>(a.karmaBad||0)>0)
.sort((a,b)=>(b.karmaBad||0)-(a.karmaBad||0)).slice(0,n||6),
sectGood:[...this.sects].sort((a,b)=>this.karmaNet(b)-this.karmaNet(a)).slice(0,3),
sectBad:[...this.sects].sort((a,b)=>this.karmaNet(a)-this.karmaNet(b)).slice(0,3),
};
}
karmaYear(){
// 業力緩慢消散 + 氣運隨業力漂移（封頂，避免雪球）
for(const a of this.agents){
if(!a.alive)continue;
this.ensureKarma(a);
a.karmaBad*=0.997;a.karmaGood*=0.9985;
if(a.realm>=1)a.luck=Math.max(0.35,Math.min(2.8,a.luck+this.karmaFactor(a)*0.0035));
}
for(const s of this.sects){this.ensureKarma(s);s.karmaBad*=0.985;s.karmaGood*=0.990;}
for(const k of this.demonKings)if(k.alive){this.ensureKarma(k);
k.karmaBad*=k.state==='guardian'?0.985:0.997; // 護宗靈獸業障漸消
if(k.state==='guardian')this.addKarma(k,0.6,0);}
const cult=this.livingCultivators().filter(a=>a.realm>=2);
if(!cult.length)return;
// 善行：護佑凡人村莊 / 斬妖除魔 / 傳道授業
if(this.chance(0.16)){
const righteous=cult.filter(a=>{const s=a.sectId?this.sectById(a.sectId):null;return!s||!s.evil;});
if(righteous.length){
const a=this.pick(righteous),v=this.pick(this.villages);
const deed=this.pick(['護佑','斬妖除魔於','傳道授業於','施藥救人於']);
this.addKarma(a,this.ri(8,20),0);this.adjustDaoHeart(a,2); // 傳道行善，道心漸明
if(a.realm>=4)this.log(`${a.name} ${deed}${v.name}，百姓焚香禮拜，善業漸積（善業${Math.round(a.karmaGood)}）。`,'good');
}
}
// 惡行：魔道屠村 / 掠奪坊市（罕見但業障極重）
if(this.chance(0.012)){
const evils=cult.filter(a=>{const s=a.sectId?this.sectById(a.sectId):null;return s&&s.evil&&a.realm>=3;});
if(evils.length){
const a=this.pick(evils),v=this.pick(this.villages);
const loss=Math.round(v.pop*0.02);
v.pop=Math.max(80,v.pop-loss);
this.addKarma(a,0,110);this.adjustDaoHeart(a,-12); // 屠村惡業，道心崩壞
this.stats.karmaRetributions++;
this.log(`魔道屠村！${this.agentLabel(a)}血洗${v.name}，凡人死傷 ${loss.toLocaleString()} 人，惡業滔天，天怒人怨！`,'major');
this.issueBounty(a,{name:v.name+'百姓',sectId:null,realm:0});
}
}
// 惡有惡報：惡業深重者遭雷劈 / 正道圍剿
const wicked=cult.filter(a=>(a.karmaBad||0)>=90);
if(wicked.length&&this.chance(0.05)){
const a=this.pick(wicked);
this.stats.karmaRetributions++;
if(this.chance(0.4)){
this.stats.karmaLightning++;
a.progress=Math.max(0,a.progress-0.5);
a.karmaBad*=0.82;
this.log(`惡有惡報！${a.name}（惡業${Math.round(a.karmaBad)}）行功之際天雷驟降，劈得其重傷吐血，業障消去一層。`,'major');
if(this.chance(0.10))this.kill(a,'惡貫滿盈，遭天雷劈死',true,{cat:'heaven'});
}else{
const hunters=cult.filter(x=>x.id!==a.id&&Math.abs(x.realm-a.realm)<=1
&&!(x.sectId&&a.sectId&&x.sectId===a.sectId)
&&!(x.sectId&&a.sectId&&this.allianceBetween(x.sectId,a.sectId)));
if(hunters.length){
this.log(`正道圍剿！${a.name} 惡業滔天，眾修士群起而攻之，殺人者人恆殺之！`,'major');
this.fight(this.pick(hunters),a,'正道圍剿惡徒',{revenge:true});
}
}
}
// 善有善報：受恩凡人後代覺醒報恩 / 奇遇降臨積善者
const virtuous=cult.filter(a=>this.karmaNet(a)>=70);
if(virtuous.length&&this.chance(0.025)){
const a=this.pick(virtuous);
this.stats.karmaGratitude++;
if(this.chance(0.5)&&this.agents.length<1050){
const v=this.pick(this.villages);const child=this.makeMortal(v,this.ri(8,16));
child.root=this.rollRoot(child.regionId);if(child.root.mult<1.25)child.root.mult=1.25;
child.pendingAwaken=true;child.karmaGood=20;
this.agents.push(child);
this.log(`善有善報！${a.name} 早年救下的凡人之後代 ${child.name} 覺醒靈根，登門拜謝，願隨侍左右報恩。`,'major');
a.luck=Math.min(2.8,a.luck+0.08);
}else{
a.progress+=0.35;a.luck=Math.min(2.8,a.luck+0.06);
this.log(`善有善報！${a.name} 積善成德，功德金光護體，奇遇自來，修為精進。`,'good');
}
}
// 魔道業火統計（當世修業火者）
this.stats.demonFireCultivators=cult.filter(a=>{
const s=a.sectId?this.sectById(a.sectId):null;
return s&&s.evil&&(a.karmaBad||0)>=60;}).length;
}
sectName(id){const s=id?this.sectById(id):null;return s?s.name:'散修'}
  agentLabel(a){return a?(a.sectId?'【'+this.sectName(a.sectId)+'】':'')+a.name+'（'+REALMS[a.realm].name+'）':'無名強者'}
  recordFallen(a,cause,opts){
  opts=opts||{};
  const cat=opts.cat||'unknown';
  if(!(a.realm>=3||a.peak>=3||a.chosen))return;
  this.deathCauses[cat]=(this.deathCauses[cat]||0)+1;
  const sect=a.sectId?this.sectById(a.sectId):null;
  const entry={name:a.name,realm:a.realm,peak:a.peak,age:a.age,year:this.year,
  sect:sect?sect.name:'散修',cause,cat,chosen:!!a.chosen,
  killer:opts.killer?opts.killer.name:null,
  killerSect:opts.killer?(opts.killer.sectId?this.sectName(opts.killer.sectId):'散修'):null,
  killerRealm:opts.killer?opts.killer.realm:null,
   karmaGood:Math.round(a.karmaGood||0),karmaBad:Math.round(a.karmaBad||0),
karmaNet:Math.round(this.karmaNet(a)),
karmaNote:this.karmaNet(a)<=-90?'業障纏身而亡':this.karmaNet(a)>=110?'功德圓滿':null,
  daoHeart:Math.round(this.daoHeartOf(a)),
  daoNote:cat==='deviation'?'心魔噬體，道心崩潰':this.daoHeartOf(a)<25?'道心崩潰，心魔纏身':this.daoHeartOf(a)>=85?'道心圓滿':null,
  partnerName:a.partnerName||a.formerPartnerName||null,
  masterName:a.masterName||a.formerMasterName||null,
  discipleCount:a._discipleCountAtDeath||0,wasLeader:!!a._wasLeader,
  masterNote:(()=>{const parts=[];
    if(a._wasLeader&&sect)parts.push('【'+sect.name+'】掌門');
    if(a._discipleCountAtDeath)parts.push('遺弟子'+a._discipleCountAtDeath+'人繼承衣缽');
    else if(a.masterName)parts.push('師從'+a.masterName);
    return parts.length?parts.join('；'):null;})(),
  familyName:a.family||(a.familySurname?a.familySurname+'氏':null),
  childrenCount:a.childrenCount||0,
  familyNote:(()=>{const parts=[];
    if(a.partnerName)parts.push('道侶'+a.partnerName+(opts.killer?'立誓復仇':'相守一生'));
    if(a.childrenCount)parts.push('遺子女'+a.childrenCount+'人'+(opts.killer?'，血仇已結':'繼承遺產'));
    return parts.length?parts.join('；'):null;})(),
  aspiration:(a.aspiration&&ASPIRATIONS[a.aspiration])?a.aspiration:null,
  aspirationLabel:(a.aspiration&&ASPIRATIONS[a.aspiration])?ASPIRATIONS[a.aspiration].label:null,
  birthYear:Number.isFinite(a.birthYear)?a.birthYear:this.year-a.age,
  livedYears:a.age,
  lastWords:this.pick(['大道無情……','若有來世，必報此仇！','吾道不孤，後人自有來者。','長生路上，終究倒在半途。','莫忘師門，莫負道心。','天不假年，奈何！'])};
  this.fallen.push(entry);
  this.fallen.sort((x,y)=>y.realm-x.realm||y.year-x.year||y.age-x.age);
  if(this.fallen.length>FALLEN_CAP)this.fallen.length=FALLEN_CAP;
  if(sect&&a.realm>=4)
  this.log(`魂燈殿中，${a.name} 的魂燈驟然熄滅，門中長老默然良久。`,'bad');
  if(a.realm>=6&&this.chance(0.06)){
   this.reincarnationQueue.push({name:a.name,peak:a.peak,at:this.year+this.ri(18,90),
karmaGood:Math.round((a.karmaGood||0)*0.45),karmaBad:Math.round((a.karmaBad||0)*0.45),
rivalName:opts.killer?opts.killer.name:null}); // 前世因今世果：業力與宿敵隨輪迴而來
  this.log(`${a.name} 一縷殘魂遁入輪迴，似留有前世記憶碎片，轉世重修之機緣已種下。`,'major');
  }
  this.legacyTechnique(a); // 傳承玉簡入宗門藏經閣或遺落江湖
  }
  /* 宗門關係單一狀態模型：任一宗門對同時只能是 同盟 / 中立 / 結仇（血仇）其一。
     交戰為瞬時事件（開戰前檢查非同盟）；背盟是唯一「同盟→血仇」的顯式轉換。 */
  allianceBetween(aId,bId){
  return this.alliances.find(al=>(al.a===aId&&al.b===bId)||(al.a===bId&&al.b===aId))||null;
  }
  relationBetween(aId,bId){ // 'ally' | 'blood' | 'grudge' | 'neutral'
  if(!aId||!bId||aId===bId)return 'neutral';
  if(this.allianceBetween(aId,bId))return 'ally';
  const pair=this.grudges.filter(g=>
  (g.holderSectId===aId&&g.targetSectId===bId)||(g.holderSectId===bId&&g.targetSectId===aId));
  if(pair.some(g=>g.blood))return 'blood';
  return pair.length?'grudge':'neutral';
  }
  dissolveAlliance(aId,bId,reason){
  const al=this.allianceBetween(aId,bId);if(!al)return false;
  this.alliances.splice(this.alliances.indexOf(al),1);
  const a=this.sectById(aId),b=this.sectById(bId);
  if(a&&b)this.log(`盟約破裂！【${a.name}】與【${b.name}】同盟就此解除（${reason||'恩怨難平'}）。`,'major');
  return true;
  }
  clearGrudgesBetween(aId,bId){
  const before=this.grudges.length;
  this.grudges=this.grudges.filter(g=>!(
  (g.holderSectId===aId&&g.targetSectId===bId)||(g.holderSectId===bId&&g.targetSectId===aId)));
  return before-this.grudges.length;
  }
  cleanupRelations(){ // 清除自指/重複/已滅宗門殘留/超上限，並裁決同盟+仇恨衝突（存檔載入、每年、tick 結束、存檔前呼叫）
  // 舊存檔正規化：id 可能是字串、欄位可能是 aId/bId、或只剩宗門名稱（holderName/targetName）。
  // 若不正規化，嚴格 === 比對會讓衝突裁決與 enemiesOf 同時失效，UI 便同盟+仇敵並列。
  const byName=new Map(this.sects.map(x=>[x.name,x.id]));
  const resolveSectId=v=>{
    if(v==null)return null;
    if(typeof v==='number')return v;
    if(typeof v==='string'&&/^\d+$/.test(v))return Number(v);
    if(typeof v==='string'&&byName.has(v))return byName.get(v);
    if(typeof v==='object')return resolveSectId(v.sectId??v.id??v.name);
    return null;};
  for(const al of (this.alliances||[])){
    if(!al||typeof al!=='object')continue;
    al.a=resolveSectId(al.a??al.aId??al.fromSectId??al.from??al.aName);
    al.b=resolveSectId(al.b??al.bId??al.toSectId??al.to??al.bName);
    al.strength=Number(al.strength)||50;}
  for(const g of (this.grudges||[])){
    if(!g||typeof g!=='object')continue;
    g.intensity=Number(g.intensity);
    g.holderSectId=resolveSectId(g.holderSectId??g.holderIdSect??g.fromSectId)
      ??(g.holderName&&byName.has(g.holderName)?byName.get(g.holderName):null);
    g.targetSectId=resolveSectId(g.targetSectId??g.targetIdSect??g.toSectId)
      ??(g.targetName&&byName.has(g.targetName)?byName.get(g.targetName):null);
    if(g.holderSectId)g.holderName=this.sectName(g.holderSectId);
    if(g.targetSectId)g.targetName=this.sectName(g.targetSectId);
    if(g.holderSectId&&g.targetSectId)
      g.key='s'+g.holderSectId+'>s'+g.targetSectId;}
  const alive=new Set(this.sects.map(x=>x.id));
  const seen=new Set();
  this.alliances=(this.alliances||[]).filter(al=>{
  if(!al||al.a===al.b||!alive.has(al.a)||!alive.has(al.b))return false;
  const k=[al.a,al.b].sort((x,y)=>x-y).join('-');
  if(seen.has(k))return false;seen.add(k);return true;});
  // 同盟上限 3：超額保留盟約強度最高者
  this.alliances.sort((x,y)=>(y.strength||0)-(x.strength||0));
  const deg=new Map();
  this.alliances=this.alliances.filter(al=>{
  const da=deg.get(al.a)||0,db=deg.get(al.b)||0;
  if(da>=3||db>=3)return false;
  deg.set(al.a,da+1);deg.set(al.b,db+1);return true;});
  const gseen=new Set();
  this.grudges=(this.grudges||[]).filter(g=>{
  if(!g||!Number.isFinite(g.intensity)||g.intensity<=0)return false;
  if(g.holderSectId&&!alive.has(g.holderSectId))return false;
  if(g.targetSectId&&!alive.has(g.targetSectId))return false;
  if(g.holderSectId&&g.holderSectId===g.targetSectId)return false;
  if(g.key){if(gseen.has(g.key))return false;gseen.add(g.key);}
  return true;});
  // 衝突裁決：血仇/深仇 → 解除同盟；小怨 → 盟約吸收（扣盟約強度、移除仇恨紀錄）
  for(const al of [...this.alliances]){
  const pair=this.grudges.filter(g=>
  (g.holderSectId===al.a&&g.targetSectId===al.b)||(g.holderSectId===al.b&&g.targetSectId===al.a));
  if(!pair.length)continue;
  const total=pair.reduce((sum,g)=>sum+g.intensity,0);
  if(pair.some(g=>g.blood)||total>=30)this.dissolveAlliance(al.a,al.b,'血仇/深仇難平');
  else{al.strength=Math.max(0,(al.strength||50)-total);this.clearGrudgesBetween(al.a,al.b);}
  }
  }
  addGrudge(holder,target,intensity,reason,blood){
  if(!holder||!target)return;
  // 身分正規化：具名個體（有 id）為個人恩怨，不冒充宗門；只有 {sectId} 純參照才是宗門恩怨
  const holderSectId=holder.id?null:(holder.sectId||null);
  const targetSectId=target.id?null:(target.sectId||null);
  if(holderSectId&&targetSectId&&holderSectId===targetSectId)return;
  if(holder.id&&target.id&&holder.id===target.id)return;
  if(holder.id&&targetSectId&&holder.sectId===targetSectId)return; // 不仇視自家宗門
  if(target.id&&holderSectId&&target.sectId===holderSectId)return; // 宗門不仇視自家弟子（門規處置，個人仇另計）
  // 宗門對宗門：若為同盟，小怨由盟約吸收（扣強度）；血仇/深仇先解除同盟再結仇，絕不同時並存
  if(holderSectId&&targetSectId){
  const al=this.allianceBetween(holderSectId,targetSectId);
  if(al){
  if(!blood&&intensity<30){
  al.strength=Math.max(0,(al.strength||50)-intensity*0.8);
  if(al.strength>=12)return null; // 盟約尚存，摩擦化解，不留仇恨紀錄
  this.dissolveAlliance(holderSectId,targetSectId,'盟友屢生摩擦，盟約名存實亡');
  }else{
  this.dissolveAlliance(holderSectId,targetSectId,blood?'盟友下殺手，血仇難平':'盟友相殘，深仇結下');
  }
  }
  }
  const key=(holderSectId?'s'+holderSectId:'a'+holder.id)+'>'+(targetSectId?'s'+targetSectId:'a'+target.id);
  let g=this.grudges.find(x=>x.key===key);
  if(!g){
  g={key,holderSectId,holderName:holderSectId?this.sectName(holderSectId):holder.name,
  targetSectId,targetName:targetSectId?this.sectName(targetSectId):target.name,
  targetAgentId:target.id||null,intensity:0,reason,since:this.year,blood:false};
  this.grudges.push(g);this.stats.grudgesFormed++;
  }
  g.intensity=Math.min(100,g.intensity+intensity);
  g.reason=reason;g.lastYear=this.year;
  if(blood)g.blood=true;
  if(this.grudges.length>140){
  this.grudges.sort((a,b)=>b.intensity-a.intensity);
  this.grudges.length=140;
  }
  return g;
  }
  grudgeBetween(sectA,sectB){
  return this.grudges.filter(g=>
  (g.holderSectId===sectA&&g.targetSectId===sectB)||
  (g.holderSectId===sectB&&g.targetSectId===sectA))
  .reduce((s,g)=>s+g.intensity,0);
  }
  alliesOf(sectId){
  return this.alliances.filter(al=>al.a===sectId||al.b===sectId)
  .map(al=>this.sectById(al.a===sectId?al.b:al.a)).filter(Boolean);
  }
  enemiesOf(sectId){
  const allyIds=new Set(this.alliesOf(sectId).map(x=>x.id)); // UI 保證：盟友永不列入仇敵
  const ids=new Set();
  for(const g of this.grudges){
  if(g.intensity<25)continue;
  if(g.holderSectId===sectId&&g.targetSectId)ids.add(g.targetSectId);
  if(g.targetSectId===sectId&&g.holderSectId)ids.add(g.holderSectId);
  }
  return [...ids].filter(id=>!allyIds.has(id)).map(id=>this.sectById(id)).filter(Boolean);
  }
  formAlliance(a,b,reason){
  if(!a||!b||a.id===b.id)return false;
  if(!this.sectById(a.id)||!this.sectById(b.id))return false; // 已滅宗門不可結盟
  const pairGrudges=this.grudges.filter(g=>
  (g.holderSectId===a.id&&g.targetSectId===b.id)||(g.holderSectId===b.id&&g.targetSectId===a.id));
  if(pairGrudges.some(g=>g.blood)||pairGrudges.reduce((sum,g)=>sum+g.intensity,0)>=25)
  return false; // 血仇/深仇須先賠償/聯姻化解，不可帶仇結盟
  this.clearGrudgesBetween(a.id,b.id); // 小怨隨結盟一筆勾銷
  if(this.alliesOf(a.id).length>=3||this.alliesOf(b.id).length>=3)return false;
  if(this.alliances.some(al=>(al.a===a.id&&al.b===b.id)||(al.a===b.id&&al.b===a.id)))return false;
  this.alliances.push({a:a.id,b:b.id,since:this.year,reason,strength:this.ri(40,80)});
  this.stats.alliancesFormed++;
  this.log('【'+a.name+'】與【'+b.name+'】結為同盟（'+reason+'），互為犄角，共禦外敵。','major');
  return true;
  }
  issueBounty(killer,victim){
  if(!killer||!killer.alive||this.bounties.some(b=>b.targetId===killer.id))return;
  const reward=20+killer.realm*30;
  this.bounties.push({targetId:killer.id,name:killer.name,realm:killer.realm,
  sect:killer.sectId?this.sectName(killer.sectId):'散修',reward,
  by:victim.sectId?this.sectName(victim.sectId):victim.name+'親友',since:this.year});
  if(this.bounties.length>20)this.bounties.shift();
  this.stats.bountiesIssued++;
  this.log('追殺令出！'+(victim.sectId?'【'+this.sectName(victim.sectId)+'】':victim.name+'親友')+'懸賞 '+reward+' 靈石，追殺 '+this.agentLabel(killer)+'，生死不論。','major');
  }
  onViolentDeath(victim,killer,reason){
  if(!killer)return;
  const blood=victim.realm>=5||victim.chosen||
  (victim.sectId&&this.sectById(victim.sectId)&&this.sectById(victim.sectId).founder===victim.name);
  // 宗門結仇
  if(victim.sectId)this.addGrudge({sectId:victim.sectId},
  killer.sectId&&killer.sectId!==victim.sectId?{sectId:killer.sectId}:killer,
  18+victim.realm*7,`${victim.name}被${killer.name}擊殺（${reason}）`,blood);
  // 道侶 / 師徒 / 家族親友結仇
  const kin=(victim.partnerId||victim.masterId||victim.family||victim.realm>=3)
    ?this.agents.filter(p=>p.alive&&p.id!==victim.id&&p.id!==killer.id&&(
  p.id===victim.partnerId||p.masterId===victim.id||p.formerMasterId===victim.id||p.id===victim.masterId
  ||(p.parentIds&&p.parentIds.includes(victim.id))
  ||(victim.parentIds&&victim.parentIds.includes(p.id))
  ||(victim.familyId&&p.familyId===victim.familyId&&p.realm>=2))):[];
  for(const p of kin.slice(0,4)){
  this.addGrudge(p,killer,45,`${p.id===victim.partnerId?'道侶':(p.parentIds&&p.parentIds.includes(victim.id))?'父母':(victim.parentIds&&victim.parentIds.includes(p.id))?'子女':(p.masterId===victim.id||p.formerMasterId===victim.id)?'師尊':p.id===victim.masterId?'弟子':'族人'}${victim.name}被${killer.name}擊殺`,true);
  p.avengerOf=victim.name;p.luck=Math.min(2.6,p.luck+0.1);
  }
  if(kin.length)this.log(`${victim.name} 的${kin.map(p=>p.name).join('、')}立下血誓：此仇不共戴天，必尋${killer.name}雪恨！`,'major');
  const vSect=victim.sectId?this.sectById(victim.sectId):null;
  const kSect=killer.sectId?this.sectById(killer.sectId):null;
   if(vSect&&(!kSect||kSect.evil)&&!vSect.evil)this.issueBounty(killer,victim);
else if((killer.karmaBad||0)>=90)this.issueBounty(killer,victim); // 惡業滔天，正道共討之
  else if(!vSect&&victim.realm>=4)this.issueBounty(killer,victim);
  }
  combatPower(a){
  const s=a.sectId?this.sectById(a.sectId):null;
  return a.realm*10+a.progress*6+(a.luck-1)*5+(a.pet?2:0)+(a.chosen?6:0)+(a.partnerId?Math.min(1.5,Math.max(0,(a.partnerBond||50))/100*1.5):0) // 雙修默契
+(s?(s.artifactBonus||0)*18+(s.techniqueBonus||0)*14+(((s.cohesion===undefined?55:s.cohesion)-50)*0.01):0)
+(a.masterId?Math.min(1,Math.max(0,(a.masterBond||50))/100):0) // 凝聚力戰力±0.5、師徒默契封頂+1
+(a.technique?a.technique.grade*0.9:0)+(a.body?3:0)+this.rng()*7
+(s&&s.evil&&(a.karmaBad||0)>=60?Math.min(6,(a.karmaBad-100)/90):0); // 業火戰力（魔道特色，劫亦更重）
  }
  fight(attacker,defender,reason,opts){
  opts=opts||{};
  if(!attacker||!defender||!attacker.alive||!defender.alive||attacker.id===defender.id)return null;
  if(attacker.sectId&&defender.sectId&&attacker.sectId!==defender.sectId
  &&this.allianceBetween(attacker.sectId,defender.sectId)&&!opts.betrayal)return 'allied'; // 盟友不可相殘（背盟為顯式事件）
  if(this.isSecluded(attacker))return 'secluded'; // 閉關中不主動出手
  if(this.isSecluded(defender)){
    if(this.chance(0.7))return 'secluded'; // 洞府禁制護持，避戰不出
    this.endSeclusion(defender,'被強敵驚擾');this.adjustDaoHeart(defender,-3); // 被迫出關，道心受擾
  }
  this.stats.battles++;
  const ap=this.combatPower(attacker),dp=this.combatPower(defender);
  const diff=ap-dp;
  // 護道救援：守方宗門有更強長老在側
  const dSect=defender.sectId?this.sectById(defender.sectId):null;
  defender.lastAttackerId=attacker.id;defender.lastAttackedYear=this.year; // 親子護短依據
  // 道侶護道：感情深厚者及時趕到（與長老護道互斥，先判道侶）
  const partner=defender.partnerId?this.agents.find(p=>p.alive&&p.id===defender.partnerId):null;
  if(partner&&partner.realm>=attacker.realm-1&&(defender.partnerBond||0)>=55
    &&this.chance(0.16+Math.min(0.20,(defender.partnerBond||0)/100*0.20))){
    this.stats.partnerRescues=(this.stats.partnerRescues||0)+1;
    defender.partnerBond=Math.min(100,(defender.partnerBond||50)+6);
    partner.partnerBond=defender.partnerBond;
    this.log(`${partner.name} 感應道侶 ${defender.name} 危在旦夕，御劍趕到護道，逼退${attacker.name}！夫妻同心，其利斷金。`,'major');
    this.addGrudge(defender,attacker,24,`遭${attacker.name}襲擊，道侶護道擊退`,false);
    this.addGrudge(partner,attacker,24,`道侶${defender.name}遭${attacker.name}襲擊`,false);
    return 'partner-rescued';
  }
  // 師尊護道 / 弟子護師：師徒情深者及時趕到（與道侶護道互斥，次判師徒）
  const masterGuard=defender.masterId?this.agents.find(p=>p.alive&&p.id===defender.masterId):null;
  const discipleGuard=!masterGuard&&(defender.discipleIds||[]).length
    ?defender.discipleIds.map(id=>this.agents.find(p=>p.alive&&p.id===id))
      .filter(p=>p&&p.realm>=attacker.realm-1).sort((x,y)=>y.realm-x.realm)[0]:null;
  const guard=masterGuard&&masterGuard.realm>=attacker.realm?masterGuard:discipleGuard;
  if(guard&&guard.id!==attacker.id
    &&this.chance(0.05+Math.min(0.07,Math.max(0,(defender.masterBond||55))/100*0.07))){
    this.stats.masterRescues=(this.stats.masterRescues||0)+1;
    this.stats.rescues++;
    this.addKarma(guard,this.ri(12,24),0); // 護道救人，善業
    this.addKarma(attacker,0,this.ri(8,16));
    if(defender.masterId)defender.masterBond=Math.min(100,(defender.masterBond||55)+6);
    defender.progress=Math.max(0,defender.progress-0.2);
    this.log(`${guard.name} 感應${masterGuard?'弟子':'師尊'} ${defender.name} 危在旦夕，御劍趕到護道，逼退${attacker.name}！師徒同心，其利斷金。`,'major');
    this.addGrudge(defender,attacker,24,`遭${attacker.name}襲擊，師徒護道擊退`,false);
    this.addGrudge(guard,attacker,24,`${masterGuard?'弟子':'師尊'}${defender.name}遭${attacker.name}襲擊`,false);
    return 'master-rescued';
  }
  if(dSect&&dSect.strongest&&dSect.strongest.id!==defender.id&&
  dSect.strongest.realm>attacker.realm&&this.chance(0.25+Math.min(0.2,(dSect.arrayLevel||0)*0.025))){ // 護宗大陣示警，長老更易及時護道
   this.stats.rescues++;
if(dSect.strongest)this.addKarma(dSect.strongest,this.ri(14,28),0); // 護道救人，善業
this.addKarma(attacker,0,this.ri(8,16)); // 行兇未遂亦結惡業
  defender.progress=Math.max(0,defender.progress-0.3);
  this.log(`${this.agentLabel(attacker)}欲${reason}，${this.agentLabel(defender)}危在旦夕，長老${dSect.strongest.name}及時趕到護道，逼退強敵！`,'major');
  this.addGrudge(defender,attacker,22,`遭${attacker.name}襲擊（${reason}）`,false);
  if(defender.sectId)this.addGrudge({sectId:defender.sectId},attacker.sectId&&attacker.sectId!==defender.sectId?{sectId:attacker.sectId}:attacker,16,`${defender.name}遭襲`,false);
  // 救命之恩以身相許：雙方單身、境界相近時小機率結緣
  if(!defender.partnerId&&!dSect.strongest.partnerId&&Math.abs(dSect.strongest.realm-defender.realm)<=2
    &&this.chance(0.10))this.formPartner(defender,dSect.strongest,'救命之恩');
  return 'rescued';
  }
  let killP=0.16+diff*0.035;
  if(opts.assassination){killP+=0.18;
  if(dSect)killP*=Math.max(0.45,1-(dSect.arrayLevel||0)*0.06)*(1-(dSect.rank||0)*0.03);} // 夜襲暗殺受護宗大陣與品階威懾壓制
  if(defender.realm-attacker.realm>=2)killP*=Math.pow(0.15,defender.realm-attacker.realm-1); // 越階擊殺極難
  if(defender.chosen)killP*=0.4;
  killP=Math.max(0.002,Math.min(0.78,killP));
  const counterP=Math.max(0.01,Math.min(0.4,0.10-diff*0.028));
  if(this.chance(killP)){
  // 守方自爆/兵解：高階修士寧死不辱
  if(defender.realm>=4&&this.chance(0.10)){
  attacker.progress=Math.max(0,attacker.progress-0.7);
   attacker.luck=Math.max(0.4,attacker.luck-0.15);
 this.addKarma(attacker,0,14+defender.realm*3); // 逼人自爆，惡業深重
  this.log(`${defender.name} 自知不敵，悍然自爆元嬰，與${attacker.name}兩敗俱傷！`,'major');
  this.kill(defender,`與${this.agentLabel(attacker)}激戰中自爆兵解（${reason}）`,true,
  {cat:'selfdetonate',killer:attacker});
  this.onViolentDeath(defender,attacker,reason);
  return 'selfdetonate';
  }
 attacker.kills=(attacker.kills||0)+1;
this.stats.killsByCultivator++;
this.killKarma(attacker,defender,reason,opts); // 殺人奪寶/暗殺結惡業；斬魔除惡積善業
  // 殺人奪寶：掠奪丹藥法寶與氣運
  const aSect=attacker.sectId?this.sectById(attacker.sectId):null;
  if(aSect&&dSect){
  const lootP=Math.min(dSect.pills||0,this.ri(3,18)),lootA=Math.min(dSect.artifacts||0,this.ri(0,6));
  dSect.pills-=lootP;dSect.artifacts-=lootA;
  aSect.pills=(aSect.pills||0)+lootP;aSect.artifacts=(aSect.artifacts||0)+lootA;
  }
  attacker.luck=Math.min(2.7,attacker.luck+0.05);
  attacker.progress+=0.12;
  const cat=opts.assassination?'assassination':opts.revenge?'revenge':'killed';
  this.log(`${this.agentLabel(attacker)}於${reason}中擊殺${this.agentLabel(defender)}！${attacker.sectId&&this.sectById(attacker.sectId)&&this.sectById(attacker.sectId).evil?'魔威赫赫，正道震怒。':''}`,'major');
  this.kill(defender,`被${this.agentLabel(attacker)}擊殺（${reason}）`,true,{cat,killer:attacker});
  this.onViolentDeath(defender,attacker,reason);
  this.bounties=this.bounties.filter(b=>b.targetId!==defender.id);
  return 'killed';
  }
  if(this.chance(counterP)){
 defender.kills=(defender.kills||0)+1;
this.stats.killsByCultivator++;
this.killKarma(defender,attacker,reason,{revenge:true}); // 絕地反殺，業力較輕
  this.log(`${this.agentLabel(defender)}絕地反殺，擊斃來犯的${this.agentLabel(attacker)}（${reason}）！`,'major');
  this.kill(attacker,`被${this.agentLabel(defender)}反殺（${reason}）`,true,
  {cat:opts.revenge?'revenge':'killed',killer:defender});
  this.onViolentDeath(attacker,defender,reason);
  return 'counterkill';
  }
  // 重傷遁走：修為受損，結下仇怨
   this.addKarma(attacker,0,opts.assassination?12:5); // 傷人結惡業（暗殺更重）
 defender.progress=Math.max(0,defender.progress-0.45);
  defender.injuredUntil=this.year+this.ri(2,6); // 重傷：修煉大減，道侶可療傷
  defender.luck=Math.max(0.4,defender.luck-0.05);
  if(defender.realm>=4||attacker.realm>=4)
  this.log(`${this.agentLabel(attacker)}與${this.agentLabel(defender)}因${reason}激戰，${defender.name}重傷遁走，此仇記下了。`,'bad');
  this.addGrudge(defender,attacker,26,`遭${attacker.name}重傷（${reason}）`,false);
  if(defender.sectId)this.addGrudge({sectId:defender.sectId},attacker.sectId&&attacker.sectId!==defender.sectId?{sectId:attacker.sectId}:attacker,14,`${defender.name}遭重傷`,false);
  return 'wounded';
  }
  relationsYear(){
  this.cleanupRelations(); // 每年裁決關係衝突、清已滅宗門殘留
  // 轉世重修者降生
  for(const q of [...this.reincarnationQueue]){
  if(this.year>=q.at){
  this.reincarnationQueue.splice(this.reincarnationQueue.indexOf(q),1);
 const v=this.pick(this.villages);const a=this.makeMortal(v,6);
a.name=q.name;a.reincarnated=true;a.luck=1.9;
a.karmaGood=q.karmaGood||0;a.karmaBad=q.karmaBad||0; // 前世業力隨輪迴（已折減）
const pastNet=(q.karmaGood||0)-(q.karmaBad||0);
a.root=pastNet<=-140?{grade:'三靈根',element:this.pickWeightedElement(ROOT_ELEMENTS,(this.regions&&this.regions[a.regionId])?this.regions[a.regionId].rootWeights:{}),mult:0.85,label:'三靈根'} // 惡業深重，轉世靈根受損
:pastNet>=140?{grade:'天靈根',element:'混沌',mult:3.4,label:'混沌天靈根'} // 功德圓滿，轉世天資更勝
:{grade:'天靈根',element:this.pickWeightedElement(ROOT_ELEMENTS,(this.regions&&this.regions[a.regionId])?this.regions[a.regionId].rootWeights:{}),mult:2.7,label:'天靈根'};
if(q.rivalName){const rival=this.agents.find(p=>p.alive&&p.name===q.rivalName);
if(rival){a.avengerOf=q.name;this.addGrudge(a,rival,60,'前世宿敵，今世再遇',true);
this.log(`宿敵轉世相遇！${a.name} 覺醒前世記憶，認出殺身仇人 ${rival.name}，因果輪迴，報應不爽！`,'major');}}
  a.pendingAwaken=true;this.agents.push(a);this.stats.reincarnations++;
  this.log(`轉世重修！${q.name} 帶著前世記憶碎片重生於${v.name}，修行一日千里。`,'major');
  }
  }
  // 仇怨隨歲月淡忘（血仇衰減極慢）；賠償/聯姻化解
  for(const g of [...this.grudges]){
  g.intensity-=g.blood?0.25:1.1;
  if(g.intensity<=0){this.grudges.splice(this.grudges.indexOf(g),1);continue}
  const hs=g.holderSectId?this.sectById(g.holderSectId):null;
  const ts=g.targetSectId?this.sectById(g.targetSectId):null;
  if(hs&&ts&&!g.blood&&g.intensity<72
  &&!this.grudges.some(x=>x.blood&&((x.holderSectId===hs.id&&x.targetSectId===ts.id)||(x.holderSectId===ts.id&&x.targetSectId===hs.id)))
  &&this.chance(0.02+Math.min(0.03,(ts.wealth||0)/900000))){
if(this.chance(0.5)){
const pay=Math.min(ts.pills||0,this.ri(15,60));
const stones=Math.min(ts.wealth||0,Math.round(this.ri(120,650)*this.market.priceIndex));
ts.pills-=pay;hs.pills=(hs.pills||0)+pay;
ts.wealth-=stones;hs.wealth=(hs.wealth||0)+stones;this.stats.compensations++;this.addKarma(ts,this.ri(8,16),0);this.addKarma(hs,this.ri(3,8),0); // 賠償化解仇恨，雙方積善業
this.log('【'+ts.name+'】送上丹藥 '+pay+' 枚、靈石 '+stones.toLocaleString()+' 枚賠償【'+hs.name+'】，勉強化干戈為玉帛。','good');
}else{
this.stats.marriages++;this.addKarma(hs,this.ri(6,12),0);this.addKarma(ts,this.ri(6,12),0); // 聯姻化干戈，善業
const bride=this.agents.find(p=>p.alive&&p.sectId===hs.id&&p.realm>=2&&!p.partnerId&&!p.heartSealed);
const groom=this.agents.find(p=>p.alive&&p.sectId===ts.id&&p.realm>=2&&!p.partnerId&&!p.heartSealed&&Math.abs(p.realm-(bride?bride.realm:2))<=2);
if(bride&&groom)this.formPartner(bride,groom,'師門聯姻',{quiet:true});
this.log('【'+hs.name+'】與【'+ts.name+'】聯姻結親'+(bride&&groom?'，'+bride.name+'與'+groom.name+'結為道侶':'，兩宗弟子結為道侶')+'，宿怨漸消。','good');
  this.clearGrudgesBetween(hs.id,ts.id); // 先清雙向宿怨，再結盟
  this.formAlliance(hs,ts,'聯姻之好');
  }
  if(this.grudges.includes(g))this.grudges.splice(this.grudges.indexOf(g),1);
  if(this.grudges.some(x=>(x.holderSectId===hs.id&&x.targetSectId===ts.id)||(x.holderSectId===ts.id&&x.targetSectId===hs.id)))
  this.clearGrudgesBetween(hs.id,ts.id); // 賠償亦一次結清雙向恩怨
  }
  }
  // 同盟形成：共同仇家 / 同陣營 / 貿易往來；背盟奪寶
  if(this.sects.length>=2&&this.chance(0.055)){
  const a=this.pick(this.sects),b=this.pick(this.sects);
  if(a!==b){
  const sharedEnemy=this.grudges.some(g=>g.targetSectId&&
  ((g.holderSectId===a.id)||(g.holderSectId===b.id))&&
  this.grudges.some(h=>h.targetSectId===g.targetSectId&&h.holderSectId!==g.holderSectId));
  if(sharedEnemy)this.formAlliance(a,b,'共同仇家');
  else if(a.alignment===b.alignment&&a.alignment!=='中立'&&this.chance(0.6))
  this.formAlliance(a,b,a.alignment==='魔道'?'魔道同氣連枝':'正道同氣連枝');
  else if(this.chance(0.3))this.formAlliance(a,b,'坊市貿易往來');
  }
  }
  for(const al of [...this.alliances]){
  const a=this.sectById(al.a),b=this.sectById(al.b);
  if(!a||!b){this.alliances.splice(this.alliances.indexOf(al),1);continue}
  al.strength=Math.max(0,al.strength+(this.rng()-0.515)*2);
  if(al.strength<12&&this.chance(0.25)){
  this.alliances.splice(this.alliances.indexOf(al),1);
  const betrayer=this.sectStrength(a)<this.sectStrength(b)?a:b;
  const victim=betrayer===a?b:a;
   this.stats.betrayals++;
 this.addKarma(betrayer,0,70); // 背盟夜襲，宗門共業大增
 for(const m of this.agents)if(m.alive&&m.sectId===betrayer.id&&m.realm>=3)this.addKarma(m,0,10);
  let loot=Math.min(victim.pills||0,this.ri(10,50));
  if(this.chance(this.nightRaidRepelP(victim))){ // 護宗大陣示警，夜襲被擊退
  loot=0;this.stats.arrayRaidsRepelled=(this.stats.arrayRaidsRepelled||0)+1;
  this.damageArray(victim,0.35,'背盟夜襲');
  this.log('背盟！【'+betrayer.name+'】為奪寶物撕毀盟約，夜襲【'+victim.name+'】，卻觸動護宗大陣（Lv.'+Math.floor(victim.arrayLevel||0)+'）示警，被守山弟子擊退，空手而歸，天下譁然。','major');
  }else{
  loot=Math.round(loot*this.nightRaidLootFactor(victim));
  victim.pills-=loot;betrayer.pills=(betrayer.pills||0)+loot;
  this.damageArray(victim,0.5+(victim.arrayLevel||0)*0.05,'背盟夜襲');
  this.log('背盟！【'+betrayer.name+'】為奪寶物撕毀盟約，夜襲【'+victim.name+'】，掠走丹藥 '+loot+' 枚'+((victim.arrayLevel||0)>=3?'（護宗大陣阻其深入，損失大減）':'')+'，天下譁然。','major');
  }
  this.addGrudge({sectId:victim.id},{sectId:betrayer.id},70,'背盟夜襲奪寶',true);
  }
  }
  // 日常衝突：爭奪資源/天材地寶/殺人奪寶/護道
  const fighters=this.agents.filter(a=>a.alive&&a.realm>=2&&!this.isSecluded(a)); // 閉關者不捲入日常衝突
  const attempts=1;
  for(let i=0;i<attempts;i++){
  if(fighters.length<2||!this.chance(Math.min(0.72,0.38*this.calamityMult('fight'))))continue;
  const attacker=this.pick(fighters);
  const aSect=attacker.sectId?this.sectById(attacker.sectId):null;
  // 魔道修士更嗜殺人奪寶；有仇家者優先尋仇；有追殺令者被獵殺
  let defender=null,reason=null,opts={};
  const bounty=this.bounties.length&&this.chance(0.35)?this.pick(this.bounties):null;
  if(bounty){
  defender=this.agents.find(a=>a.alive&&a.id===bounty.targetId);
  if(defender&&defender.id!==attacker.id){reason='追殺令懸賞';opts={revenge:true}}
  else defender=null;
  }
  if(!defender){
  const myGrudge=this.grudges.find(g=>g.intensity>=35&&
  (g.holderSectId===attacker.sectId||g.holderName===attacker.name));
  if(myGrudge&&this.chance(0.6)){
  defender=this.agents.find(a=>a.alive&&a.id===myGrudge.targetAgentId)
  ||fighters.find(a=>a.sectId===myGrudge.targetSectId&&a.id!==attacker.id);
  if(defender){reason='尋仇雪恨';opts={revenge:true}}
  }
  }
  if(!defender){
  const pool=fighters.filter(a=>a.id!==attacker.id&&Math.abs(a.realm-attacker.realm)<=2&&
  (!a.sectId||a.sectId!==attacker.sectId)&&
  !(attacker.sectId&&a.sectId&&this.allianceBetween(attacker.sectId,a.sectId)));
  if(!pool.length)continue;
  defender=this.pick(pool);
  reason=aSect&&aSect.evil&&this.chance(0.55)?'殺人奪寶'
  :this.pick(['爭奪天材地寶','爭奪靈石礦脈','秘境爭奪','坊市衝突','護道之爭','爭奪古修傳承']);
  if(this.chance(0.10)){reason='暗殺伏擊';opts={assassination:true};this.stats.assassinations++}
  }
  if(defender&&defender.alive)this.fight(attacker,defender,reason,opts);
  }
  // 散修殺手組織接懸賞暗殺
  if(this.bounties.length&&this.chance(0.05)){
  const bounty=this.pick(this.bounties);
  const target=this.agents.find(a=>a.alive&&a.id===bounty.targetId);
  const assassins=fighters.filter(a=>!a.sectId&&a.realm>=3&&a.id!==bounty.targetId);
  if(target&&assassins.length){
  this.stats.assassinations++;
  this.log(`散修殺手組織「影樓」接下追殺令，派出殺手夜襲 ${this.agentLabel(target)}！`,'major');
  this.fight(this.pick(assassins),target,'影樓暗殺',{assassination:true,revenge:true});
  }
  }
  this.bounties=this.bounties.filter(b=>this.agents.some(a=>a.alive&&a.id===b.targetId));
  }

  /* ============ 道侶兒女 / 修真世家 ============ */
  ensureFamilyFields(a){
    if(!a)return a;
    if(a._familyReady&&Array.isArray(a.parentIds)&&Array.isArray(a.childrenIds))return a;
    if(!Array.isArray(a.parentIds))a.parentIds=[];
    if(!Array.isArray(a.parentNames))a.parentNames=[];
    if(!Array.isArray(a.childrenIds))a.childrenIds=[];
    if(!Number.isFinite(a.childrenCount))a.childrenCount=a.childrenIds.length;
    if(!a.familySurname)a.familySurname=a.name?a.name[0]:'無';
    if(a.familyId===undefined)a.familyId=null;
    if(!Number.isFinite(a.generation))a.generation=1;
    if(a.partnerId&&!Number.isFinite(a.partnerBond))a.partnerBond=55;
    if(!Number.isFinite(a.partnerBond))a.partnerBond=0;
    if(!Number.isFinite(a.mourningUntil))a.mourningUntil=0;
    if(!Number.isFinite(a.injuredUntil))a.injuredUntil=0;
    a._familyReady=true;
    return a;
  }
  partnerCompatible(a,b){
    if(!a||!b||a.id===b.id||!a.alive||!b.alive)return false;
    if(this.isSecluded(a)||this.isSecluded(b))return false; // 閉關中不結新緣
    if(a.partnerId||b.partnerId||a.demonPartnerId||b.demonPartnerId||a.heartSealed||b.heartSealed)return false;
    if(this.year<(a.mourningUntil||0)||this.year<(b.mourningUntil||0))return false;
    if(Math.abs(a.realm-b.realm)>2)return false;
    if(a.parentIds&&a.parentIds.includes(b.id))return false;
    if(b.parentIds&&b.parentIds.includes(a.id))return false;
    if(a.parentIds&&b.parentIds&&a.parentIds.some(id=>b.parentIds.includes(id)))return false; // 手足不結緣
    if(a.familyId&&b.familyId&&a.familyId===b.familyId)return false; // 同血脈世家不結緣
    if(a.masterId===b.id||b.masterId===a.id)return false; // 師徒不結緣
    const sa=a.sectId?this.sectById(a.sectId):null,sb=b.sectId?this.sectById(b.sectId):null;
    if(sa&&sb&&!!sa.evil!==!!sb.evil&&!this.chance(0.04))return false; // 正魔殊途（極罕見例外）
    return true;
  }
  formPartner(a,b,origin,opts){
    opts=opts||{};
    this.ensureFamilyFields(a);this.ensureFamilyFields(b);
    if(!opts.force&&!this.partnerCompatible(a,b))return false;
    if(!a||!b||a.id===b.id||a.partnerId||b.partnerId)return false;
    origin=origin||'江湖偶遇';
    const bondBase={'青梅竹馬':66,'救命之恩':64,'秘境共患難':60,'師門聯姻':46,'宗門大比相識':52,'同門日久生情':56,'江湖偶遇':50}[origin]||50;
    const bond=Math.max(30,Math.min(92,bondBase+this.ri(-8,10)));
    const remarried=!!(a.formerPartnerName||b.formerPartnerName);
    a.partnerId=b.id;a.partnerName=b.name;a.partnerSince=this.year;a.partnerBond=bond;a.partnerOrigin=origin;
    b.partnerId=a.id;b.partnerName=a.name;b.partnerSince=this.year;b.partnerBond=bond;b.partnerOrigin=origin;
    a.heartSealed=false;b.heartSealed=false;
    this.adjustDaoHeart(a,2);this.adjustDaoHeart(b,2); // 結緣共修，道心安定
    this.stats.partnerFormed=(this.stats.partnerFormed||0)+1;
    if(remarried)this.stats.partnerRemarried=(this.stats.partnerRemarried||0)+1;
    // 師門聯姻連動宗門關係：同盟加固、宿怨未深者藉聯姻結盟
    const sa=a.sectId?this.sectById(a.sectId):null,sb=b.sectId?this.sectById(b.sectId):null;
    if(sa&&sb&&sa.id!==sb.id){
      this.stats.clanMarriages=(this.stats.clanMarriages||0)+1;
      const al=this.allianceBetween(sa.id,sb.id);
      if(al)al.strength=Math.min(100,(al.strength||50)+10);
      else if(origin==='師門聯姻')this.formAlliance(sa,sb,'聯姻之好');
    }
    if(!opts.quiet&&(Math.max(a.realm,b.realm)>=5||this.chance(0.10)))
      this.log(`💞 ${a.name} 與 ${b.name} ${origin}，結為道侶，雙修共進${remarried?'（再結新緣，往事如煙）':''}，羨煞旁人。`,'good');
    return true;
  }
  dissolvePartner(a,b,mode){
    if(!a||!b)return;
    a.formerPartnerName=b.name;b.formerPartnerName=a.name;
    a.partnerId=null;a.partnerName=null;a.partnerBond=0;
    b.partnerId=null;b.partnerName=null;b.partnerBond=0;
    a.mourningUntil=this.year+this.ri(2,8);b.mourningUntil=this.year+this.ri(2,8);
    if(mode==='feud'){
      this.adjustDaoHeart(a,-7);this.adjustDaoHeart(b,-7); // 道侶反目，道心大傷
      this.stats.partnerFeuds=(this.stats.partnerFeuds||0)+1;
      this.addGrudge(a,b,42,'道侶反目，恩斷義絕',false);
      this.addGrudge(b,a,36,'道侶反目，恩斷義絕',false);
      if(Math.max(a.realm,b.realm)>=4||this.chance(0.25))this.log(`💔 ${a.name} 與 ${b.name} 感情破裂、反目成仇，昔日道侶今日仇敵，江湖唏噓。`,'major');
    }else{
      this.adjustDaoHeart(a,-2);this.adjustDaoHeart(b,-2);
      this.stats.partnerDivorces=(this.stats.partnerDivorces||0)+1;
      this.addKarma(a,4,0);this.addKarma(b,4,0);
      if(Math.max(a.realm,b.realm)>=4||this.chance(0.20))this.log(`💔 ${a.name} 與 ${b.name} 感情漸淡，和離分手，各自修行，江湖再見亦是故人。`,'bad');
    }
  }
  fertilityP(a,b){
    if(this.isSecluded(a)||this.isSecluded(b))return 0; // 閉關中不育子嗣
    const maxRealm=Math.max(a.realm,b.realm);
    if(maxRealm<2)return 0;
    let p=FERTILITY_BY_REALM[Math.min(16,maxRealm)]||0.001;
    p*=0.6+Math.max(0,Math.min(100,(a.partnerBond||50)))/100*0.7; // 感情深厚更易孕育
    const kids=Math.max(a.childrenCount||0,b.childrenCount||0);
    p*=[1,0.72,0.48,0.28,0.15][Math.min(4,kids)]; // 子嗣越多越難再孕，防人口爆炸
    if(a.age>REALMS[a.realm].life*0.78||b.age>REALMS[b.realm].life*0.78)p*=0.35;
    if((a.injuredUntil||0)>this.year||(b.injuredUntil||0)>this.year)p*=0.5;
    return p;
  }
  rollChildRoot(a,b){
    const ma=a.root?a.root.mult:0.7,mb=b.root?b.root.mult:0.7;
    const avg=(ma+mb)/2,maxRealm=Math.max(a.realm,b.realm);
    // 高境界父母子嗣天賦更好；父母靈根融合、偶有變異/混沌
    let mult=avg*(0.60+this.rng()*0.62)+(maxRealm>=6?0.20:maxRealm>=4?0.10:maxRealm>=3?0.05:0);
    if(this.chance(0.03))mult*=1.45; // 血脈返祖
    mult=Math.max(0.45,Math.min(4.2,mult));
    const parentElements=[a.root&&a.root.element,b.root&&b.root.element].filter(e=>e&&e!=='混沌');
    let element,grade;
    if(((a.root&&a.root.element==='混沌')||(b.root&&b.root.element==='混沌'))&&this.chance(0.28)){
      element='混沌';grade='混沌靈根';mult=Math.max(mult,3.4);
    }else if(avg>=2.1&&this.chance(0.035)){
      element='混沌';grade='混沌靈根';mult=Math.max(mult,3.4);
    }else if(this.chance(0.065)){
      element=this.pick(MUTANT_ELEMENTS);grade='變異靈根';mult=Math.max(mult,2.0);
    }else{
      element=parentElements.length&&this.chance(0.72)?this.pick(parentElements):this.pick(ROOT_ELEMENTS);
      grade=mult>=2.45?'天靈根':mult>=1.65?'地靈根':mult>=1.12?'雙靈根':mult>=0.78?'三靈根':'雜靈根';
    }
    const label=(grade==='雜靈根'||grade==='三靈根'||grade==='雙靈根')
      ?element+'系'+grade:element+grade.replace('靈根','')+'靈根';
    return {grade,element,mult:Math.round(mult*100)/100,label};
  }
  birthChild(a,b){
    const surnameParent=a; // 以一方姓氏/血脈立家
    if(!surnameParent.familyId)surnameParent.familyId=surnameParent.id;
    const village=this.villages.find(v=>v.id===a.villageId)||this.pick(this.villages);
    const child=this.makeMortal(village,0);
    child.name=(surnameParent.familySurname||surnameParent.name[0])+this.pick(GIVEN);
    child.x=a.x;child.y=a.y;
    child.parentIds=[a.id,b.id];child.parentNames=[a.name,b.name];
    child.familySurname=surnameParent.familySurname||surnameParent.name[0];
    child.familyId=surnameParent.familyId;
    child.family=child.familySurname+'氏';
    child.generation=Math.max(a.generation||1,b.generation||1)+1;
    child.birthYear=this.year;
    child.homeSectId=a.sectId||b.sectId||null;
    child.karmaGood=Math.round(((a.karmaGood||0)+(b.karmaGood||0))/2*0.12); // 祖上積德，餘蔭子孫
    child.karmaBad=Math.round(((a.karmaBad||0)+(b.karmaBad||0))/2*0.12); // 父債子償
    child.luck=Math.max(0.5,Math.min(2.4,(a.luck+b.luck)/2+(this.rng()-0.35)*0.35));
    if(this.chance(0.78)){child.root=this.rollChildRoot(a,b);child.pendingAwaken=true;}
    const bodyP=0.018+((a.body||b.body)?0.035:0)+(Math.max(a.realm,b.realm)>=5?0.02:0);
    if(this.chance(bodyP))child.body=this.pick(SPECIAL_BODIES);
    for(const par of [a,b]){
      par.childrenIds=par.childrenIds||[];par.childrenIds.push(child.id);if(par.childrenIds.length>16)par.childrenIds.splice(0,par.childrenIds.length-16);
      par.childrenCount=(par.childrenCount||0)+1;
      par.partnerBond=Math.min(100,(par.partnerBond||50)+4);
    }
    this.agents.push(child);
    this.stats.childrenBorn=(this.stats.childrenBorn||0)+1;
    const genius=(child.root&&child.root.mult>=2.3)||child.body;
    if(genius||this.chance(0.10))
      this.log(`👶 ${a.name} 與道侶 ${b.name} 喜得子嗣 ${child.name}${child.root?'，天生'+child.root.label:''}${child.body?'，身具'+child.body.name:''}，${child.family}再添血脈。`,genius?'major':'good');
    return child;
  }
  inheritFromParent(child,parent,reason){
    let gained=false;
    child.progress=Math.min(1.05,(child.progress||0)+0.12+(parent.realm||0)*0.02);
    child.luck=Math.min(2.6,(child.luck||1)+0.06);
    if(parent.technique&&child.realm>=1&&this.chance(0.55)
      &&(!child.technique||child.technique.grade<parent.technique.grade)){
      child.technique={name:parent.technique.name,grade:parent.technique.grade,since:this.year};
      gained=true;
    }
    if(parent.pet&&!child.pet&&this.chance(0.30)){child.pet=parent.pet;gained=true;}
    return gained;
  }
  onFamilyDeath(a,cause,opts){
    if(a._familyDeathHandled)return;a._familyDeathHandled=true;
    if(!a.partnerId&&!(a.childrenCount>0))return; // 無道侶無子女者免全表掃描
    this.ensureFamilyFields(a);
    const killer=opts&&opts.killer;
    // 子女繼承遺產/功法，血仇由 onViolentDeath 另結
    const children=this.agents.filter(p=>p.alive&&p.parentIds&&p.parentIds.includes(a.id));
    if(children.length){
      let techInherited=false;
      for(const child of children){this.adjustDaoHeart(child,-4); // 父母隕落，道心受創
        if(this.inheritFromParent(child,a,cause))techInherited=true;}
      if(a.realm>=3||techInherited)this.stats.inheritanceEvents=(this.stats.inheritanceEvents||0)+1;
      if(a.realm>=4)this.log(`${a.name} 隕落，子女${children.map(c=>c.name).join('、')}繼承其遺產${techInherited?'與功法傳承':''}${killer?'，立誓為父/母報仇雪恨':''}。`,'major');
    }
    const partner=a.partnerId?this.agents.find(p=>p.alive&&p.id===a.partnerId):null;
    if(!partner)return;
    const bond=a.partnerBond||partner.partnerBond||50;
    this.adjustDaoHeart(partner,-Math.min(18,8+bond/10)); // 道侶隕落，道心大傷、心魔易生
    // 先解除倖存者道侶關係（死者保留 partnerId 供隕落榜/親屬結仇判定）
    partner.formerPartnerName=a.name;partner.widowedYear=this.year;
    partner.partnerId=null;partner.partnerName=null;partner.partnerBond=0;
    partner.mourningUntil=this.year+Math.round(4+bond/6);
    const oldCouple=(opts.cat==='lifespan'||opts.cat==='sitting')
      &&partner.age>REALMS[partner.realm].life*0.80&&bond>=60;
    const youngKids=children.some(c=>c.age<16);
    let martyrP=oldCouple?0.30:bond>=80?0.06:bond>=72?0.025:0;
    if(killer)martyrP*=0.45; // 有仇家在世，多半先復仇而非殉情
    if(youngKids)martyrP*=0.45; // 幼子未長成，強忍悲痛撫孤
    if(martyrP>0&&this.chance(martyrP)){
      this.stats.partnerMartyrdom=(this.stats.partnerMartyrdom||0)+1;
      if(oldCouple)this.stats.oldCoupleSitting=(this.stats.oldCoupleSitting||0)+1;
      this.log(oldCouple
        ?`💔 ${partner.name} 與 ${a.name} 相守一生，見道侶坐化，亦含笑閉目，相隨而去，神仙眷侶傳為佳話。`
        :`💔 ${partner.name} 聞道侶 ${a.name} 隕落，悲慟欲絕，殉情而去，江湖聞者無不動容。`,'major');
      this.kill(partner,oldCouple?`與道侶${a.name}相隨坐化`:`為道侶${a.name}殉情`,true,{cat:'martyr'});
      return;
    }
    if(killer&&killer.id!==partner.id&&partner.realm>=2&&bond>=55){
      this.stats.partnerRevenge=(this.stats.partnerRevenge||0)+1;
      partner.avengerOf=a.name;
      partner.progress=Math.min(1.05,(partner.progress||0)+0.30); // 悲憤化修為
      partner.luck=Math.min(2.6,(partner.luck||1)+0.10);
      if(partner.realm>=4||bond>=72)this.log(`🗡 ${partner.name} 抱著道侶 ${a.name} 的遺物立下血誓：不殺${killer.name}，誓不為人！`,'major');
    }
    if(bond>=70&&this.chance(0.11)){
      partner.heartSealed=true;this.adjustDaoHeart(partner,-6);
      this.stats.heartSealed=(this.stats.heartSealed||0)+1;
      this.log(`${partner.name} 道侶隕落後封心絕情，斷情絕愛專心大道，修煉雖速，心魔亦盛。`,'major');
    }else if(bond>=55&&a.realm>=4){
      this.log(`${partner.name} 為道侶 ${a.name} 守喪多年，青燈古佛，不問世事。`,'bad');
    }
  }
  onFamilyAscension(a){
    this.ensureFamilyFields(a);
    const children=this.agents.filter(p=>p.alive&&p.parentIds&&p.parentIds.includes(a.id));
    if(children.length){
      for(const child of children)this.inheritFromParent(child,a,'飛升');
      this.stats.inheritanceEvents=(this.stats.inheritanceEvents||0)+1;
      this.log(`${a.name} 飛升上界，子女${children.map(c=>c.name).join('、')}繼承其下界傳承與遺產。`,'major');
    }
    const partner=a.partnerId?this.agents.find(p=>p.alive&&p.id===a.partnerId):null;
    if(partner){
      const bond=a.partnerBond||50;
      partner.formerPartnerName=a.name;partner.widowedYear=this.year;
      partner.partnerId=null;partner.partnerName=null;partner.partnerBond=0;
      partner.mourningUntil=this.year+Math.round(10+bond/4);
      this.adjustDaoHeart(partner,-4); // 道侶飛升，思念傷道心（亦為追隨之念）
      if(bond>=65&&this.chance(0.45)){
        partner.heartSealed=true;this.stats.heartSealed=(this.stats.heartSealed||0)+1;
        this.log(`${partner.name} 目送道侶 ${a.name} 飛升，封心絕情，誓要追隨其腳步登臨上界。`,'major');
      }else{
        partner.progress=Math.min(1.05,(partner.progress||0)+0.35);
        this.log(`${partner.name} 目送道侶 ${a.name} 飛升上界，化思念為修為，誓要早日重逢。`,'major');
      }
    }
  }
  familyYear(){
    const byId=new Map();
    for(const a of this.agents){this.ensureFamilyFields(a);byId.set(a.id,a);}
    // 清理失效/不對稱道侶參照（舊存檔、飛升、死亡殘留）
    for(const a of this.agents){
      if(!a.alive||!a.partnerId)continue;
      const p=byId.get(a.partnerId);
      if(!p||!p.alive||p.partnerId!==a.id){
        a.formerPartnerName=a.partnerName||a.formerPartnerName;
        a.partnerId=null;a.partnerName=null;a.partnerBond=0;
        if(!a.mourningUntil)a.mourningUntil=this.year+3;
      }
    }
    const couples=[];
    for(const a of this.agents)
      if(a.alive&&a.partnerId&&a.id<a.partnerId){
        const b=byId.get(a.partnerId);
        if(b&&b.alive)couples.push([a,b]);
      }
    this.stats.dualCultivationYears=(this.stats.dualCultivationYears||0)+couples.length;
    const livingNamed=this.agents.reduce((n,x)=>n+(x.alive?1:0),0);
    for(const [a,b] of [...couples]){
      let bond=Math.max(0,Math.min(100,(a.partnerBond||50)));
      const dist=Math.hypot(a.x-b.x,a.y-b.y);
      bond+=(52-bond)*0.008; // 激情隨歲月趨於平淡，需相處維繫
      if(a.sectId&&a.sectId===b.sectId)bond+=0.30;
      else if(a.sectId&&b.sectId)bond-=0.45; // 分屬兩宗，聚少離多
      if(dist<=2)bond+=0.20;else if(dist>28)bond-=0.9; // 長期分離感情漸淡
      const maxBad=Math.max(a.karmaBad||0,b.karmaBad||0);
      if(maxBad>=130)bond-=2.0;else if(maxBad>=70)bond-=0.8; // 一方殺戮過重，業力傷情
      if((a.childrenCount||0)>0)bond+=0.15; // 子女牽絆（近似，免逐年查表）
      if(this.chance(0.014)){bond-=this.ri(5,12);
        if(Math.max(a.realm,b.realm)>=5)this.log(`${a.name} 與道侶 ${b.name} 因修行理念爭執，冷戰多日。`,'bad');}
      if(this.chance(0.008)){bond+=6;
        if(Math.max(a.realm,b.realm)>=5)this.log(`${a.name} 與道侶 ${b.name} 共歷風雨，感情愈深。`,'good');}
      bond=Math.max(0,Math.min(100,bond));
      a.partnerBond=bond;b.partnerBond=bond;
      // 道侶同行：多半相伴左右（地圖愛心標記）
      if(this.chance(0.38)){const mover=a.realm<=b.realm?a:b,anchor=mover===a?b:a;
        mover.x=anchor.x;mover.y=anchor.y;}
      // 道侶療傷
      for(const [hurt,healer] of [[a,b],[b,a]]){
        if((hurt.injuredUntil||0)>this.year&&this.chance(0.38)){
          hurt.injuredUntil=Math.max(this.year,hurt.injuredUntil-this.ri(1,3));
          this.stats.partnerHeals=(this.stats.partnerHeals||0)+1;
          a.partnerBond=b.partnerBond=Math.min(100,bond+2);
          if(hurt.realm>=4)this.log(`${healer.name} 以雙修真氣為道侶 ${hurt.name} 療傷，傷勢大減。`,'good');
        }
      }
      // 感情破裂：和離或反目
      const together=this.year-(a.partnerSince||this.year);
      if(bond<20&&together>=8&&this.chance(0.12)){
        const feud=maxBad>=90||this.chance(0.32);
        this.dissolvePartner(a,b,feud?'feud':'divorce');
        continue;
      }
      // 生育（具名個體上限管理，防人口爆炸）
      if(livingNamed<780&&this.agents.length<1150&&this.chance(this.fertilityP(a,b)))
        this.birthChild(a,b);
    }
    // 結緣：中央配對（途徑依情境判定）
    const singles=this.agents.filter(a=>a.alive&&a.realm>=2&&a.age>=18&&!a.partnerId
      &&!a.heartSealed&&this.year>=(a.mourningUntil||0));
    if(singles.length>=2){
      const attempts=this.chance(0.62)?1:0; // 結緣貴精不貴多，避免人人成雙
      for(let i=0;i<attempts;i++){
        const a=this.pick(singles);
        if(a.partnerId)continue;
        let best=null,bestScore=-1;
        for(let k=0;k<14;k++){
          const cand=this.pick(singles);
          if(!this.partnerCompatible(a,cand))continue;
          let score=this.rng()*2-Math.abs(a.realm-cand.realm)*0.35;
          if(a.sectId&&a.sectId===cand.sectId)score+=1.1;
          if(a.villageId&&a.villageId===cand.villageId)score+=1.0;
          if(a.sectId&&cand.sectId&&this.allianceBetween(a.sectId,cand.sectId))score+=0.9;
          if(a.root&&cand.root&&a.root.element===cand.root.element)score+=0.25;
          if(score>bestScore){bestScore=score;best=cand;}
        }
        if(!best||!this.chance(0.38))continue;
        let origin='江湖偶遇';
        if(a.villageId&&a.villageId===best.villageId&&this.chance(0.65))origin='青梅竹馬';
        else if(a.sectId&&best.sectId&&a.sectId!==best.sectId&&this.allianceBetween(a.sectId,best.sectId))origin='師門聯姻';
        else if(a.sectId&&a.sectId===best.sectId)origin='同門日久生情';
        else if(this.year%50<=2&&this.stats.tournaments>0&&this.chance(0.5))origin='宗門大比相識';
        else if(this.lastSecretYear&&this.year-this.lastSecretYear<=2&&this.chance(0.5))origin='秘境共患難';
        this.formPartner(a,best,origin);
      }
    }
    this.parentChildYear(byId);
    this.updateClans(byId);
  }
  parentChildYear(byId){
    const children=this.agents.filter(a=>a.alive&&a.parentIds&&a.parentIds.length);
    if(!children.length)return;
    // 護短：子女被欺，父母出頭
    for(const child of children){
      if(!child.lastAttackerId||this.year-(child.lastAttackedYear||-99)>5)continue;
      if(child.protectYear&&this.year-child.protectYear<5)continue;
      const attacker=byId.get(child.lastAttackerId);
      if(!attacker||!attacker.alive||attacker.id===child.id)continue;
      const parent=child.parentIds.map(id=>byId.get(id))
        .filter(p=>p&&p.alive&&p.realm>=2&&p.id!==attacker.id)
        .sort((x,y)=>y.realm-x.realm)[0];
      if(!parent||parent.partnerId===attacker.id)continue;
      if(!this.chance(0.60))continue;
      child.protectYear=this.year;
      this.stats.parentProtect=(this.stats.parentProtect||0)+1;
      this.log(`護短！${parent.name} 聞子女 ${child.name} 被 ${attacker.name} 欺凌，勃然大怒，親自出頭討還公道！`,'major');
      if(parent.realm>=attacker.realm-1)this.fight(parent,attacker,'護短出頭',{revenge:true});
      else this.addGrudge(parent,attacker,55,`子女${child.name}被${attacker.name}欺凌`,true);
      break; // 每年至多一場護短大戰，控節奏
    }
    // 望子成龍：傾注修為/丹藥栽培子女
    for(let i=0;i<1;i++){
      if(!this.chance(0.25))break;
      const child=this.pick(children);
      const parent=child.parentIds.map(id=>byId.get(id))
        .filter(p=>p&&p.alive&&p.realm>=2).sort((x,y)=>y.realm-x.realm)[0];
      if(!parent)continue;
      const sect=parent.sectId?this.sectById(parent.sectId):null;
      if(sect&&(sect.pills||0)>=3&&this.chance(0.5)){
        sect.pills-=3;child.progress=Math.min(1.05,(child.progress||0)+0.18);
        child.luck=Math.min(2.5,(child.luck||1)+0.03);
      }else if((parent.progress||0)>=0.25){
        parent.progress-=0.12;child.progress=Math.min(1.05,(child.progress||0)+0.16);
      }else continue;
      this.stats.parentInvest=(this.stats.parentInvest||0)+1;
      if(parent.realm>=4&&this.chance(0.4))
        this.log(`望子成龍：${parent.name} 傾注資源栽培子女 ${child.name}，盼其早日成才。`,'good');
    }
    // 子女叛逆：離家散修或墮入魔道
    for(const child of children){
      if(child.rebelled||child.age<16||child.age>48||child.realm<1)continue;
      const parents=child.parentIds.map(id=>byId.get(id)).filter(p=>p&&p.alive);
      if(!parents.length)continue;
      let p=0.00055;
      if((child.karmaBad||0)>=60)p+=0.0018;
      if(parents.some(par=>par.heartSealed))p+=0.002;
      const parentEvil=parents.some(par=>{const s=par.sectId?this.sectById(par.sectId):null;return s&&s.evil;});
      const childSect=child.sectId?this.sectById(child.sectId):null;
      if(parentEvil!==(childSect?!!childSect.evil:false))p+=0.002;
      if(!this.chance(p))continue;
      child.rebelled=true;
      this.stats.childRebels=(this.stats.childRebels||0)+1;
      const evilSects=this.sects.filter(s=>s.evil);
      if(evilSects.length&&this.chance(0.5)){
        const es=this.pick(evilSects);
        this.leaveSect(child,'叛逆入魔');
        if(child.masterId){const m=this.agents.find(x=>x.id===child.masterId);
          if(m&&m.sectId!==es.id&&!this.isParentOf(m,child))this.dissolveMasterDisciple(child,'叛逆入魔');}
        child.sectId=es.id;child.x=es.x;child.y=es.y;
        child.karmaBad=Math.min(KARMA_CAP,(child.karmaBad||0)+45);
        this.stats.childDemon=(this.stats.childDemon||0)+1;
        this.log(`叛逆入魔！${parents.map(par=>par.name).join('與')}之子 ${child.name} 與父母決裂，投身魔道【${es.name}】，正魔兩道皆譁然。`,'major');
      }else{
        this.leaveSect(child,'離家出走');
        this.log(`離家出走：${parents.map(par=>par.name).join('與')}之子 ${child.name} 不願活在父母羽翼之下，離家成為散修，闖蕩江湖。`,'major');
      }
      for(const par of parents)if(par.partnerId){
        const mate=byId.get(par.partnerId);
        if(mate){par.partnerBond=Math.max(0,(par.partnerBond||50)-5);mate.partnerBond=par.partnerBond;}
      }
      break;
    }
  }
  clanTierForScore(score){
    let tier=0;
    for(let i=1;i<CLAN_TIERS.length;i++)if(score>=CLAN_TIERS[i].score)tier=i;
    return tier;
  }
  updateClans(byId){
    const groups=new Map();
    const existingIds=new Set((this.clans||[]).map(c=>String(c.id)));
    for(const a of this.agents){
      if(!a.alive||!a.familyId)continue;
      // 只聚合血脈相關者（有父母或子女）與既有世家族人，減少無謂分組
      if(!(a.parentIds&&a.parentIds.length)&&!(a.childrenCount>0)
        &&!existingIds.has(String(a.familyId)))continue;
      if(!groups.has(a.familyId))groups.set(a.familyId,[]);
      groups.get(a.familyId).push(a);
    }
    const existing=new Map((this.clans||[]).map(c=>[String(c.id),c]));
    const next=[];const extinctHandled=new Set();
    for(const [fid,members] of groups){
      let cultivatorCount=0,score=members.length*1.5,peak=0,secondGen=0;
      const sectCounts=new Map();
      for(const a of members){
        if(a.realm>=1){cultivatorCount++;score+=Math.pow(a.realm,1.6);
          if(a.sectId)sectCounts.set(a.sectId,(sectCounts.get(a.sectId)||0)+1);}
        if((a.peak||0)>peak)peak=a.peak||0;
        if((a.generation||1)>=2)secondGen++;
      }
      score+=peak*1.5;
      const cultivators={length:cultivatorCount};
      let clan=existing.get(String(fid));
      const qualifies=members.length>=3&&cultivators.length>=2&&secondGen>=1;
      if(clan&&members.length<=1&&cultivators.length===0){
        this.stats.clansExtinct=(this.stats.clansExtinct||0)+1;
        extinctHandled.add(String(clan.id));
        if((clan.tier||0)>=1||this.chance(0.3))this.log(`🏮💔【${clan.name}】血脈凋零，族中再無修士，修真世家就此滅族，祖祠香火斷絕。`,'major');
        for(const a of members){a.clanTier=0;a.clanName=null;}
        continue;
      }
      if(!clan&&!qualifies)continue;
      const surname=members[0].familySurname||members[0].name[0];
      if(!clan){
        clan={id:fid,surname,name:surname+'氏',founded:this.year,fame:0,tier:0,score:0,
          members:0,cultivators:0,stance:'獨立',sectId:null,peakScore:0,extinct:false};
        this.stats.clansFormed=(this.stats.clansFormed||0)+1;
        this.log(`🏮 ${surname}氏血脈漸盛，族中修士 ${cultivators.length} 人，修真世家【${surname}氏】就此形成。`,'major');
      }
      // 世家與宗門關係：多數族人所屬宗門=依附；分屬多宗且有跨宗道侶=聯姻連宗；否則獨立
      const topSect=[...sectCounts.entries()].sort((x,y)=>y[1]-x[1])[0];
      const crossMarriage=members.some(a=>{
        if(!a.partnerId)return false;
        const mate=byId.get(a.partnerId);
        return mate&&mate.alive&&a.sectId&&mate.sectId&&a.sectId!==mate.sectId;});
      if(topSect&&topSect[1]>=Math.max(2,cultivators.length*0.5)){
        const sect=this.sectById(topSect[0]);
        clan.stance=sect?'依附【'+sect.name+'】':'獨立';clan.sectId=topSect[0];
      }else if(crossMarriage&&sectCounts.size>=2){
        clan.stance='聯姻連宗';clan.sectId=null;
      }else{clan.stance='獨立';clan.sectId=null;}
      clan.fame=Math.max(0,(clan.fame||0)*0.995+score*0.002);
      const totalScore=score+(clan.fame||0);
      const newTier=this.clanTierForScore(totalScore);
      if(newTier>clan.tier){
        this.stats.clanRises=(this.stats.clanRises||0)+1;
        this.log(`${CLAN_TIERS[newTier].icon}【${clan.name}】晉升${CLAN_TIERS[newTier].name}！族中修士 ${cultivators.length} 人，最強者【${REALMS[Math.max(0,...members.map(a=>a.realm))].name}】，${clan.stance}。`,'major');
      }else if(newTier<clan.tier){
        this.stats.clanDeclines=(this.stats.clanDeclines||0)+1;
        this.log(`【${clan.name}】家道中落，自${CLAN_TIERS[clan.tier].name}跌落為${CLAN_TIERS[newTier].name}。`,'bad');
      }
      clan.tier=newTier;clan.score=Math.round(totalScore);
      clan.members=members.length;clan.cultivators=cultivators.length;
      clan.peakScore=Math.max(clan.peakScore||0,clan.score);
      clan.strongest=members.reduce((best,a)=>!best||a.realm>best.realm?a:best,null);
      clan.strongestName=clan.strongest?clan.strongest.name:null;
      clan.strongestRealm=clan.strongest?clan.strongest.realm:0;
      // 名門世家自立：獨立世家強者開宗立派，世家轉為宗門世家
      if(newTier>=2&&clan.stance==='獨立'&&clan.strongest&&clan.strongest.realm>=4
        &&!clan.strongest.sectId&&this.sects.length<10&&this.chance(0.03)){
        const founder=clan.strongest;
        this.log(`🏮【${clan.name}】家勢鼎盛，族長 ${founder.name} 開宗立派，世家自此兼為宗門。`,'major');
        this.foundSect(founder);
      }
      delete clan.strongest; // 不存物件參照（存檔用）
      for(const a of members){a.clanTier=newTier;a.clanName=clan.name;}
      next.push(clan);
    }
    // 滅族/凋零：已成世家者血脈斷絕
    for(const clan of (this.clans||[])){
      if(extinctHandled.has(String(clan.id)))continue;
      if(next.some(c=>String(c.id)===String(clan.id)))continue;
      const members=groups.get(clan.id)||groups.get(String(clan.id))||[];
      const cultivators=members.filter(a=>a.realm>=1);
      if(members.length===0||(members.length<=1&&cultivators.length===0)){
        this.stats.clansExtinct=(this.stats.clansExtinct||0)+1;
        this.log(`🏮💔【${clan.name}】血脈凋零，族中再無修士，修真世家就此滅族，祖祠香火斷絕。`,'major');
      }else{
        clan.members=members.length;clan.cultivators=cultivators.length;
        next.push(clan);
      }
    }
    next.sort((x,y)=>(y.score||0)-(x.score||0));
    this.clans=next.slice(0,80);
  }
  familyStats(){
    const byId=this.agentById();
    const couples=[];
    for(const a of this.agents)
      if(a.alive&&a.partnerId&&a.id<a.partnerId){
        const b=byId.get(a.partnerId);
        if(b&&b.alive)couples.push({a,b,bond:a.partnerBond||0,origin:a.partnerOrigin,
          since:a.partnerSince,score:(a.partnerBond||0)+Math.max(a.realm,b.realm)*12});
      }
    couples.sort((x,y)=>y.score-x.score);
    const geniusChildren=this.agents.filter(a=>a.alive&&a.parentIds&&a.parentIds.length
      &&a.age<=70&&((a.root&&a.root.mult>=2.0)||a.body||a.realm>=3))
      .sort((x,y)=>(y.realm-x.realm)||((y.root?y.root.mult:0)-(x.root?x.root.mult:0)));
    return {couples,coupleCount:couples.length,
      clans:[...(this.clans||[])].sort((x,y)=>(y.score||0)-(x.score||0)),
      geniusChildren,
      livingChildren:this.agents.filter(a=>a.alive&&a.parentIds&&a.parentIds.length).length};
  }

  /* ============ 功法傳承 ============ */
rollTechniqueGrade(source){
const weights={secret:[40,32,18,8,2],auction:[25,35,25,12,3],
ruin:[30,35,22,10,3],founding:[55,35,9,1,0]}[source]||[45,33,15,6,1];
let r=this.rng()*100;
for(let g=1;g<=5;g++){r-=weights[g-1];if(r<=0)return g}
return 1;
}
techniqueName(grade,legacyName,sect,agent){
if(legacyName)return legacyName;
/* 山門（或修士出生）所在州功法傾向：半數機會取傾向名池，單次 RNG，
   不改品階分布與藏經閣底蘊，只讓功法名帶地方色彩。 */
const region=sect?this.regionAt(sect.x,sect.y)
  :(agent?this.ensureRegions()[this.agentRegionId(agent)]:null);
const pool=region&&REGION_TECHNIQUE_POOLS[region.tendency]
  ?REGION_TECHNIQUE_POOLS[region.tendency][grade]:null;
const names=TECHNIQUE_NAMES[grade];
const r=this.rng();
if(pool&&pool.length&&r<0.5)return pool[Math.floor(r*2*pool.length)];
const t=pool&&pool.length?(r-0.5)*2:r;
return names[Math.min(names.length-1,Math.floor(t*names.length))];
}
coreTechnique(s){
if(!s||!s.techniques||!s.techniques.length)return null;
return s.techniques.reduce((best,t)=>t.grade>best.grade?t:best,s.techniques[0]);
}
libraryDepth(s){ // 藏經閣底蘊：高階功法權重陡增
return (s.techniques||[]).reduce((sum,t)=>sum+Math.pow(t.grade,1.6),0);
}
sectTechniqueBonus(s){ // 修煉加成封頂 +25%，突破另取其七成，避免金字塔失衡
const core=this.coreTechnique(s);
s.techniqueBonus=Math.min(0.20,Math.sqrt(this.libraryDepth(s))*0.02+(core?core.grade*0.012:0)
+(((s.buildings&&s.buildings.library)||0)*0.006)); // 藏經閣建築底蘊
return s.techniqueBonus;
}
gainTechnique(sect,grade,source,opts){
opts=opts||{};
if(!sect)return false;
sect.techniques=sect.techniques||[];
let name=this.techniqueName(grade,opts.name,sect);
if(sect.techniques.some(t=>t.name===name))name=name+'·殘卷';
if(sect.techniques.some(t=>t.name===name))return false;
if(sect.techniques.length>=10){ // 藏經閣有上限：只留更高階，低階淘汰
const lowest=sect.techniques.reduce((lo,t)=>t.grade<lo.grade?t:lo,sect.techniques[0]);
if(grade<=lowest.grade){
sect.wealth=(sect.wealth||0)+grade*40*this.market.priceIndex; // 售予坊市換靈石
return false;
}
sect.techniques.splice(sect.techniques.indexOf(lowest),1);
}
sect.techniques.push({name,grade,since:this.year,source});
this.stats.techniquesGained++;
this.techniqueSources[source]=(this.techniqueSources[source]||0)+1;
this.sectTechniqueBonus(sect);
if((grade>=3||opts.log)&&!opts.quiet)
this.log('【'+sect.name+'】自'+source+'得【'+TECHNIQUE_GRADES[grade].name+'功法《'+name+'》】，藏經閣底蘊大增，門下修煉事半功倍！','major');
return true;
}
gainPersonalTechnique(a,grade,source){
if(a.technique&&a.technique.grade>=grade)return false;
a.technique={name:this.techniqueName(grade,null,null,a),grade,since:this.year};
this.stats.techniquesGained++;
this.techniqueSources[source]=(this.techniqueSources[source]||0)+1;
if(grade>=3||a.chosen)
this.log((a.chosen?'氣運之子 ':'')+a.name+' 自'+source+'得【'+TECHNIQUE_GRADES[grade].name+'功法《'+a.technique.name+'》】，從此修行一日千里！','major');
return true;
}
loseSectTechniques(s,reason){ // 宗門衰亡：功法失傳，偶有玉簡遺落世間待有緣人
const lib=s.techniques||[];
if(!lib.length)return;
this.stats.techniquesLost+=lib.length;
const core=this.coreTechnique(s);
if(core&&core.grade>=3)
this.log('【'+s.name+'】'+reason+'，鎮宗功法《'+core.name+'》（'+TECHNIQUE_GRADES[core.grade].name+'）就此失傳，藏經閣 '+lib.length+' 部功法散佚殆盡。','major');
if(core&&this.chance(0.4)){
this.legacyPool.push({name:core.name,grade:core.grade,from:s.name});
const t=this.tile(s.x,s.y);
if(t&&t.type!=='ocean'&&!t.resource)t.resource='ruin';
this.log('傳聞【'+s.name+'】遺下一枚傳承玉簡，藏有《'+core.name+'》，散落江湖待有緣人。','good');
}
s.techniques=[];s.techniqueBonus=0;
}
legacyTechnique(a){ // 強者隕落留下傳承：入宗門藏經閣，或遺落為玉簡
if(a.realm<6||!this.chance(0.30))return; // 煉虛以上強者隕落方留傳承玉簡
const grade=a.realm>=9?this.pick([4,5]):a.realm>=7?this.pick([3,4]):this.pick([2,3]);
const name=a.name+'真經';
const sect=a.sectId?this.sectById(a.sectId):null;
this.log(`${a.name} 隕落前留下一枚傳承玉簡，內藏畢生所學《${name}》（${TECHNIQUE_GRADES[grade].name}）。`,'major');
if(sect)this.gainTechnique(sect,grade,'傳承玉簡',{name,quiet:true});
else this.legacyPool.push({name,grade,from:a.name});
}

/* ============ 妖族崛起 ============ */
demonLabel(k){return `${k.name}（${DEMON_TIERS[k.tier]||'大妖'}${k.transformed?'·已化形':''}）`}
spawnDemonKing(){
const nests=this.tiles.filter(t=>t.resource==='beast'
&&!this.demonKings.some(k=>k.alive&&Math.hypot(k.x-t.x,k.y-t.y)<7));
if(!nests.length)return;
const nest=this.pick(nests);
const tier=this.qi>1.3&&this.chance(0.3)?4:3;
const veinTile=this.tiles.filter(t=>t.veinGrade>=2&&Math.hypot(t.x-nest.x,t.y-nest.y)<=6)
.sort((x,y)=>this.resourceObjectiveScore(y)-this.resourceObjectiveScore(x))[0]||null;
const king={id:this.nextDemonId++,name:this.pick(DEMON_SPECIES)+'・'+this.pick(GIVEN),
tier,x:nest.x,y:nest.y,age:0,power:tier*10+this.rng()*8,transformed:false,
alive:true,state:'wild',sectId:null,hoard:this.ri(100,600),bornYear:this.year,
lifespan:520+tier*260+this.ri(0,300),karmaGood:0,karmaBad:this.ri(30,90),
veinIdx:veinTile?veinTile.y*W+veinTile.x:null,
courtRole:null,courtLoyalty:this.ri(35,75),guardianLoyalty:this.ri(55,88),
humanRole:null,hostSectId:null,identityKnown:false,partnerAgentId:null,partnerName:null,partnerBond:0}; // 妖王盤踞靈脈，天生帶業障
if(veinTile)this.stats.demonVeinOccupied=(this.stats.demonVeinOccupied||0)+1;
this.demonKings.push(king);this.stats.demonKingsBorn++;
const owner=nest.sectId?this.sectById(nest.sectId):null;
this.log(`妖氣沖天！${TERRAINS[nest.type].name}妖獸巢穴孕育出${this.demonLabel(king)}，盤踞一方${veinTile?'，佔據'+VEIN_GRADES[veinTile.veinGrade].name+'抽取靈氣':''}${owner?'，與【'+owner.name+'】領地相鄰，靈脈之爭一觸即發':''}。`,'major');
}
killDemonKing(king,cause,sect){
if(!king.alive)return;
king.alive=false;
if(king.state==='guardian'&&king.sectId){
const s=this.sectById(king.sectId);
if(s&&s.guardianBeast===king.name){s.guardianBeast=null;s.guardianTier=0}
}
if(sect){ // 斬妖奪寶：內丹煉丹、巢穴積蓄入宗門；斬妖除魔積善業
this.addKarma(sect,12+king.tier*5,0);
if(sect.strongest&&sect.strongest.alive)this.addKarma(sect.strongest,16+king.tier*7,0);
sect.pills=(sect.pills||0)+king.tier*4;
sect.artifacts=(sect.artifacts||0)+king.tier;
sect.demonCores=Math.min(999,(sect.demonCores||0)+king.tier); // 內丹入庫，坊市/互市流通
sect.wealth=(sect.wealth||0)+king.hoard;
}
const wasEmperor=this.demonCourt&&this.demonCourt.emperorId===king.id;
king.courtRole=null;king.humanRole=null;king.hostSectId=null;
this.log(`${this.demonLabel(king)}${cause}，妖族勢力為之一挫${wasEmperor?'，妖皇隕落，王庭諸侯爭位在即':''}。`,'major');
if(wasEmperor)this.normalizeDemonCourtState();
}
leadBeastTide(king,force){
if(!force&&this.year-this.lastBeastTideYear<25)return false; // 冷卻：獸潮不連年滅村（量劫獸潮大爆發可突破冷卻，仍有單村損失上限）
this.lastBeastTideYear=this.year;this.stats.beastTides++;
this.market.shock=Math.min(60,this.market.shock+10); // 坊市受衝擊
let v;
if(king){ // 妖王統御獸潮，襲擊巢穴附近村莊
v=[...this.villages].sort((a,b)=>Math.hypot(a.x-king.x,a.y-king.y)-Math.hypot(b.x-king.x,b.y-king.y))[0];
}else v=this.pick(this.villages);
this.addRegionShock(v.x,v.y,14,'beast'); // 獸潮所在州貨價衝擊
// 護宗靈獸鎮守一方時，獸潮損失大減
const tile=this.tile(v.x,v.y);
const owner=tile&&tile.sectId?this.sectById(tile.sectId):null;
const guarded=owner&&owner.guardianBeast;
const arrayLv=owner?(owner.arrayLevel||0):0;
const lossCap=Math.max(2,(guarded?3:7)-Math.floor(arrayLv/2)); // 護宗大陣庇護領地村莊
const lossPct=this.ri(2,lossCap); // 上限 7%：不滅絕人口
const loss=Math.round(v.pop*lossPct/100);
v.pop=Math.max(80,v.pop-loss);
if(owner){owner.wealth=Math.max(0,(owner.wealth||0)-lossPct*18);
owner.pills=Math.max(0,(owner.pills||0)-lossPct);}
if(king){king.power+=2;this.addKarma(king,0,Math.min(80,10+loss/60));} // 屠戮凡人，妖王惡業滔天
if(guarded&&owner){this.addKarma(owner,10,0); // 護宗靈獸鎮守一方，宗門積善業
const gk=this.demonKings.find(k=>k.alive&&k.name===owner.guardianBeast);
if(gk)this.addKarma(gk,14,0);}
if(owner&&arrayLv>=3){this.damageArray(owner,0.06,'獸潮衝擊'); // 大陣抵禦獸潮，略有損耗
if(!owner.evil)this.addKarma(owner,6+(owner.rank||0)*3,0);} // 聖地/大宗護佑一方，積善業
this.log(king
?`獸潮來襲！${this.demonLabel(king)}統御群妖圍攻${v.name}，凡人死傷 ${loss.toLocaleString()} 人${guarded?'，幸有護宗靈獸鎮守，損失大減':arrayLv>=3?'，幸有【'+owner.name+'】護宗大陣庇護，損失大減':''}。`
:`獸潮來襲！${v.name}遭妖獸圍攻，凡人死傷 ${loss.toLocaleString()} 人${arrayLv>=3?'（【'+owner.name+'】護宗大陣庇護，損失大減）':''}。`,'bad');
for(const a of this.agents.filter(p=>p.alive&&p.realm<=1&&p.villageId===v.id)){
if(this.chance(0.05))this.kill(a,'死於獸潮，葬身妖獸之口',a.realm>=1,{cat:'beast'});
}
// 聚合弟子亦有折損（小幅，不動搖金字塔底座）
this.pool[1]=Math.max(0,this.pool[1]-Math.min(this.pool[1]*0.004,this.ri(5,40)));
return true;
}
demonWar(king){ // 妖王與宗門爭奪靈脈/巢穴領地
const nestTile=this.tile(king.x,king.y);
let sect=nestTile&&nestTile.sectId?this.sectById(nestTile.sectId):null;
if(!sect){
const near=this.sects.filter(s=>Math.hypot(s.x-king.x,s.y-king.y)<16);
sect=near.length?this.pick(near):(this.sects.length&&this.chance(0.5)?this.pick(this.sects):null);
}
if(!sect||sect.guardianBeast===king.name)return;
this.stats.demonWars++;this.market.shock=Math.min(60,this.market.shock+6);
this.addRegionShock(sect.x,sect.y,10,'war');
const kingPower=king.tier*4.6+king.power*0.12+(king.transformed?4:0)+this.rng()*8;
const sectPower=this.sectDefensePower(sect)+this.alliesOf(sect.id).reduce((sum,al)=>sum+this.sectStrength(al)*0.25,0)+this.rng()*6; // 守方品階+護宗大陣加成
this.log('靈脈之爭！'+this.demonLabel(king)+'率群妖進犯【'+sect.name+'】領地，欲奪靈脈巢穴，雙方大戰一場。','major');
if(kingPower>sectPower){ // 妖王勝：奪領地、掠財富丹藥
const spoils=this.removeTerritoryTiles(sect,this.ri(2,7),king); // 妖王掠邊境，不切碎主體
this.addKarma(king,0,36); // 妖王奪靈脈掠山門，惡業
const loot=Math.min(sect.wealth||0,this.ri(80,500));
sect.wealth-=loot;king.hoard+=loot;
sect.pills=Math.max(0,(sect.pills||0)-this.ri(0,12));
if(sect.techniques&&sect.techniques.length>1&&this.chance(0.35)){
const burned=this.pick(sect.techniques);
sect.techniques.splice(sect.techniques.indexOf(burned),1);
this.stats.techniquesLost++;this.sectTechniqueBonus(sect);
this.log('妖王攻入山門，藏經閣遭焚，《'+burned.name+'》就此失傳。','bad');
}
this.damageArray(sect,1.3,'妖王進犯');
this.damageBuildings(sect,1,'妖王攻山');
const obj=this.bestResourceObjective(sect);
if(obj&&this.chance(0.65)){
  const idx=obj.tile.y*W+obj.tile.x;
  sect.territory.delete(idx);obj.tile.sectId=null;
  obj.tile.veinQi=Math.max(0,(obj.tile.veinQi||0)-12);
  king.x=obj.tile.x;king.y=obj.tile.y;king.veinIdx=idx;
  this.stats.demonVeinOccupied=(this.stats.demonVeinOccupied||0)+1;
  this.log('🐺 '+this.demonLabel(king)+'盤踞【'+sect.name+'】'+(obj.tile.resource?RESOURCES[obj.tile.resource].name:VEIN_GRADES[obj.tile.veinGrade].name)+'，抽取靈氣滋養妖力！','major');
}
this.refreshSectVein(sect);
this.log('【'+sect.name+'】不敵妖王，退讓 '+spoils.length+' 格領地，被掠走靈石 '+Math.round(loot)+' 枚，元氣受損。','bad');
this.addGrudge({sectId:sect.id},{sectId:null,name:king.name},30,`妖王${king.name}奪靈脈掠山門`,false);
}else if(sect.peakRealm>=king.tier&&!sect.guardianBeast&&this.chance(0.18)){
// 收服為護宗靈獸
king.state='guardian';king.sectId=sect.id;king.courtRole=null;king.humanRole=null;king.hostSectId=null;king.guardianLoyalty=this.ri(58,88);
sect.guardianBeast=king.name;sect.guardianTier=king.tier;
this.stats.demonSubdued++;this.addKarma(sect,12,0);this.addKarma(king,14,0); // 化干戈、收服護宗，雙方善業
this.log('【'+sect.name+'】強者出手鎮壓，'+this.demonLabel(king)+'俯首稱臣，成為護宗靈獸，鎮守山門、震懾群妖！','major');
}else if(this.chance(0.42)){ // 斬妖
this.damageArray(sect,0.15,'妖王進犯');
if((sect.rank||0)>=2&&!sect.evil)this.addKarma(sect,8,0); // 聖地斬妖護佑一方，積善業
this.stats.demonKilled++;
this.killDemonKing(king,'進犯【'+sect.name+'】時被斬於山門之外，內丹與巢穴積蓄盡歸【'+sect.name+'】',sect);
}else{ // 擊退重傷
king.power=Math.max(8,king.power*0.62);
this.damageArray(sect,0.15,'妖王進犯');
if((sect.rank||0)>=2&&!sect.evil)this.addKarma(sect,8,0); // 聖地擊退妖王護佑一方，積善業
this.log('【'+sect.name+'】擊退'+this.demonLabel(king)+'，妖王重傷遁回巢穴，數十年不敢再犯。','good');
}
}
/* ============ 妖族王庭・人妖勢力 ============ */
demonCourtMembers(){return this.demonKings.filter(k=>k.alive&&(k.courtRole==='emperor'||k.courtRole==='prince'));}
demonEmperor(){const c=this.demonCourt;if(!c)return null;
return this.demonKings.find(k=>k.alive&&k.id===c.emperorId)||null;}
demonCourtStrength(){const c=this.demonCourt;if(!c)return 0;
const mem=this.demonCourtMembers();
return mem.reduce((sum,k)=>sum+k.tier*3.2+k.power*0.10+(k.transformed?3:0),0)
+Math.min(12,(c.prestige||0)*0.08);}
demonRelationLabel(v){return v<=-60?'血戰不休':v<=-25?'劍拔弩張':v<15?'互不相犯':v<55?'互市往來':'人妖親善';}
ensureDemonFields(k){if(!k||typeof k!=='object')return k;
if(!['emperor','prince','rebel',null].includes(k.courtRole))k.courtRole=null;
if(!Number.isFinite(k.courtLoyalty))k.courtLoyalty=55;
k.courtLoyalty=Math.max(0,Math.min(100,k.courtLoyalty));
if(!Number.isFinite(k.guardianLoyalty))k.guardianLoyalty=70;
k.guardianLoyalty=Math.max(0,Math.min(100,k.guardianLoyalty));
if(k.humanRole&&!DEMON_HUMAN_ROLES[k.humanRole])k.humanRole=null;
if(k.hostSectId&&!this.sectById(k.hostSectId)){k.hostSectId=null;if(k.humanRole==='guest'||k.humanRole==='spy')k.humanRole=null;}
if(!Number.isFinite(k.partnerBond))k.partnerBond=0;
k.partnerBond=Math.max(0,Math.min(100,k.partnerBond));
return k;}
normalizeDemonCourtState(){ // 確定性裁決（不耗 RNG）：舊存檔/畸形值/失效參照
for(const k of this.demonKings||[])this.ensureDemonFields(k);
for(const s of this.sects||[]){
if(!Number.isFinite(s.demonCores)||s.demonCores<0)s.demonCores=0;
s.demonCores=Math.min(999,s.demonCores);
if(s.demonPact&&typeof s.demonPact!=='object')s.demonPact=null;
}
// 人妖道侶雙向參照裁決
for(const k of this.demonKings||[]){
if(!k.partnerAgentId)continue;
const a=this.agents.find(p=>p.id===k.partnerAgentId);
if(!k.alive||!a||!a.alive||a.demonPartnerId!==k.id){
if(a&&a.demonPartnerId===k.id){a.demonPartnerId=null;a.demonPartnerName=null;
a.formerPartnerName=k.name;a.mourningUntil=Math.max(a.mourningUntil||0,this.year+3);}
k.partnerAgentId=null;k.partnerName=null;k.partnerBond=0;
}
}
for(const a of this.agents||[]){
if(!a.demonPartnerId)continue;
const k=(this.demonKings||[]).find(x=>x.id===a.demonPartnerId);
if(!a.alive||!k||!k.alive||k.partnerAgentId!==a.id){a.demonPartnerId=null;a.demonPartnerName=null;}
}
if(!Number.isFinite(this.demonCourtCooldownUntil))this.demonCourtCooldownUntil=0;
const c=this.demonCourt;
if(!c||typeof c!=='object'){this.demonCourt=null;
for(const k of this.demonKings||[])if(k.courtRole==='emperor'||k.courtRole==='prince')k.courtRole=null;
return null;}
c.prestige=Number.isFinite(c.prestige)?Math.max(0,Math.min(200,c.prestige)):50;
c.relation=Number.isFinite(c.relation)?Math.max(DEMON_RELATION_MIN,Math.min(DEMON_RELATION_MAX,c.relation)):-10;
c.generation=Number.isInteger(c.generation)&&c.generation>0?c.generation:1;
c.founded=Number.isFinite(c.founded)?c.founded:this.year;
c.corePrice=Number.isFinite(c.corePrice)?Math.max(20,Math.min(900,c.corePrice)):180;
for(const f of ['lastWarYear','lastTradeYear','peaceUntil'])
if(!Number.isFinite(c[f]))c[f]=0;
for(const k of this.demonKings||[])
if(k.alive&&k.state==='guardian'&&(k.courtRole==='emperor'||k.courtRole==='prince')){
  if(c.emperorId===k.id)c.emperorId=null; // 妖皇被收服為護宗靈獸，視同退位
  k.courtRole=null;}
const emp=this.demonKings.find(k=>k.alive&&k.id===c.emperorId);
if(!emp){ // 妖皇失效：諸侯中最強者繼位，否則王庭崩解
const heir=this.demonCourtMembers().filter(k=>k.tier>=4)
.sort((x,y)=>y.tier-x.tier||y.power-x.power)[0];
if(heir&&this.demonCourtMembers().length>=2){
heir.courtRole='emperor';c.emperorId=heir.id;c.x=heir.x;c.y=heir.y;c.generation++;
this.stats.demonEmperorSuccessions=(this.stats.demonEmperorSuccessions||0)+1;
this.log('👑🐺 妖皇之位懸空，'+this.demonLabel(heir)+'登基為第 '+c.generation+' 代妖皇，諸侯俯首，王庭再定。','major');
}else{this.collapseDemonCourt('妖皇隕落且無強者繼位');return null;}
}else{
emp.courtRole='emperor';if(emp.humanRole&&emp.humanRole!=='envoy'){emp.humanRole=null;emp.hostSectId=null;}
for(const k of this.demonKings)
if(k.alive&&k.id!==emp.id&&k.courtRole==='emperor')k.courtRole='prince';
if(!Number.isFinite(c.x)||!Number.isFinite(c.y)){c.x=emp.x;c.y=emp.y;}
c.x=Math.max(0,Math.min(W-1,Math.round(c.x)));c.y=Math.max(0,Math.min(H-1,Math.round(c.y)));
}
if(this.demonCourtMembers().length<2)this.collapseDemonCourt('諸侯凋零');
return this.demonCourt;
}
collapseDemonCourt(reason){const c=this.demonCourt;if(!c)return false;
this.demonCourt=null;this.demonCourtCooldownUntil=this.year+this.ri(60,140);
for(const k of this.demonKings)if(k.courtRole==='emperor'||k.courtRole==='prince')k.courtRole=null;
for(const s of this.sects)if(s.demonPact&&!s.demonPact.exposed)s.demonPact=null; // 勾結隨王庭崩解而斷
this.stats.demonCourtCollapsed=(this.stats.demonCourtCollapsed||0)+1;
this.log('🐺💥 妖族王庭崩解（'+reason+'），諸侯各據山頭，天下妖族重歸散亂。','major');
return true;}
foundDemonCourt(force){
if(this.demonCourt||this.year<this.demonCourtCooldownUntil)return false;
const alive=this.demonKings.filter(k=>k.alive);
const tierSum=alive.reduce((s,k)=>s+k.tier,0);
const cand=alive.filter(k=>k.tier>=5||(k.tier>=4&&k.power>=55))
.sort((x,y)=>y.tier-x.tier||y.power-x.power)[0];
if(!cand||alive.length<DEMON_COURT_MIN_KINGS||tierSum<DEMON_COURT_MIN_TIER_SUM)return false;
if(!force&&!this.chance(0.014*this.qi*(0.6+tierSum/30)*(cand.state==='guardian'?Math.max(0.15,1.05-(cand.guardianLoyalty||70)/100):1)))return false;
if(cand.state==='guardian')this.guardianDefect(cand,'受群妖擁戴，破誓離宗自立王庭');
cand.courtRole='emperor';cand.humanRole=null;cand.hostSectId=null;
this.demonCourt={emperorId:cand.id,x:cand.x,y:cand.y,founded:this.year,generation:1,
prestige:45+cand.tier*6,relation:-18,corePrice:180,lastWarYear:0,lastTradeYear:0,peaceUntil:0};
this.stats.demonCourtFounded=(this.stats.demonCourtFounded||0)+1;
let joined=0,rebels=0;
for(const k of alive){
if(k===cand)continue;
if(k.state==='guardian'){
if((k.guardianLoyalty||70)<38&&this.chance(0.55)){this.guardianDefect(k,'響應妖皇號召，叛宗歸庭');}
else continue;
}
if(this.chance(0.42+k.tier*0.07)){k.courtRole='prince';k.courtLoyalty=this.ri(45,85);joined++;}
else if(k.tier>=4){k.courtRole='rebel';rebels++;}
}
this.log('👑🐺 萬妖來朝！'+this.demonLabel(cand)+'於巢穴立妖族王庭，自號妖皇，'
+joined+' 位妖王稱臣為諸侯'+(rebels?'，另有 '+rebels+' 位強妖不服王令、割據自立':'')
+'，人族各宗為之震動。','major');
this.formAntiDemonAlliance('妖族王庭新立');
return true;
}
guardianDefect(king,reason){ // 護宗靈獸叛宗歸庭/歸山
if(!king||king.state!=='guardian')return false;
const s=king.sectId?this.sectById(king.sectId):null;
if(s&&s.guardianBeast===king.name){s.guardianBeast=null;s.guardianTier=0;
s.cohesion=Math.max(0,(s.cohesion===undefined?55:s.cohesion)-6);}
king.state='wild';king.sectId=null;king.guardianLoyalty=30;
if(this.demonCourt&&king.courtRole!=='emperor'){king.courtRole='prince';king.courtLoyalty=this.ri(55,88);}
this.stats.guardianDefections=(this.stats.guardianDefections||0)+1;
this.addKarma(king,0,18);
if(s)this.addGrudge({sectId:s.id},{sectId:null,name:king.name},34,'護宗靈獸'+king.name+'叛宗',false);
this.log('🐺💔 護宗靈獸'+this.demonLabel(king)+(reason||'叛宗而去')
+(s?'，山門震動，鎮宗靈獸就此反目。':'。'),'major');
return true;
}
formAntiDemonAlliance(reason){
const righteous=this.sects.filter(s=>!s.evil&&!s.demonPact)
.sort((x,y)=>this.sectStrength(y)-this.sectStrength(x)).slice(0,5);
let formed=0;
for(let i=0;i<righteous.length&&formed<2;i++)for(let j=i+1;j<righteous.length&&formed<2;j++){
if(this.allianceBetween(righteous[i].id,righteous[j].id))continue;
if(this.formAlliance(righteous[i],righteous[j],'抗妖聯盟（'+reason+'）')){
formed++;this.stats.antiDemonAlliances=(this.stats.antiDemonAlliances||0)+1;
}
}
return formed;
}
demonCourtWar(force){
const c=this.demonCourt,emp=this.demonEmperor();
if(!c||!emp||!this.sects.length)return false;
if(!force&&(this.year<c.peaceUntil||this.year-(c.lastWarYear||0)<40))return false;
// 目標：龍脈/洞天/高品靈脈宗門優先，勾結宗門與盟友宗門不打
const targets=this.sects.filter(s=>!s.demonPact)
.map(s=>({s,obj:this.bestResourceObjective(s),
score:(this.bestResourceObjective(s)?this.bestResourceObjective(s).score:0)
+(s.dragonVeins?70:0)+(s.rank||0)*8-Math.hypot(s.x-c.x,s.y-c.y)*0.7}))
.sort((x,y)=>y.score-x.score);
if(!targets.length)return false;
const target=this.pick(targets.slice(0,Math.min(4,targets.length))).s;
const obj=this.bestResourceObjective(target);
c.lastWarYear=this.year;c.peaceUntil=0;
this.stats.demonCourtWars=(this.stats.demonCourtWars||0)+1;
this.market.shock=Math.min(60,this.market.shock+12);
this.addRegionShock(target.x,target.y,18,'war');
this.formAntiDemonAlliance('王庭進犯');
// 護宗靈獸立場：忠誠者護宗抗同族，離心者臨陣叛歸王庭
let guardianBonus=0;const gk=this.demonKings.find(k=>k.alive&&k.state==='guardian'&&k.sectId===target.id);
if(gk){
if((gk.guardianLoyalty||70)<34&&this.chance(0.6))this.guardianDefect(gk,'王庭大軍壓境，臨陣叛歸妖族');
else{guardianBonus=gk.tier*1.6;gk.guardianLoyalty=Math.min(100,(gk.guardianLoyalty||70)+7);
this.stats.guardianDefenses=(this.stats.guardianDefenses||0)+1;
this.addKarma(gk,12,0);
this.log('🐺🛡 護宗靈獸'+this.demonLabel(gk)+'不念同族之情，鎮守山門迎戰王庭群妖！','major');}
}
const allyPower=this.alliesOf(target.id).filter(a=>!a.demonPact)
.reduce((sum,a)=>sum+this.sectStrength(a)*0.30,0);
const courtPower=this.demonCourtStrength()*(0.85+this.rng()*0.4);
const sectPower=this.sectDefensePower(target)+allyPower+guardianBonus+this.rng()*7;
const objName=obj?(obj.tile.resource?RESOURCES[obj.tile.resource].name:VEIN_GRADES[obj.tile.veinGrade].name):'領地靈脈';
this.log('🐺⚔ 人妖勢力戰！妖皇'+emp.name+'率王庭諸侯進犯，覬覦其'+objName
+'，抗妖聯盟與護宗大陣齊出迎敵。','major');
// 王庭強盛時獸潮協同進犯（仍受單村損失上限約束）
if(c.prestige>=70&&this.chance(0.55)){
this.stats.coordinatedBeastTides=(this.stats.coordinatedBeastTides||0)+1;
this.leadBeastTide(emp,true);
}
if(courtPower>sectPower){
this.stats.demonCourtWarWins=(this.stats.demonCourtWarWins||0)+1;
c.prestige=Math.min(200,c.prestige+6);c.relation=Math.max(DEMON_RELATION_MIN,c.relation-11);
const spoils=this.removeTerritoryTiles(target,this.ri(2,8),c);
const loot=Math.min(target.wealth||0,this.ri(150,900));
target.wealth-=loot;emp.hoard+=loot;
target.pills=Math.max(0,(target.pills||0)-this.ri(0,16));
this.damageArray(target,1.5,'王庭進犯');this.damageBuildings(target,1,'王庭攻山');
if(obj&&this.chance(0.7)){
const idx=obj.tile.y*W+obj.tile.x;
target.territory.delete(idx);obj.tile.sectId=null;
obj.tile.veinQi=Math.max(obj.tile.veinGrade>=5?26:0,(obj.tile.veinQi||0)-8);
emp.x=obj.tile.x;emp.y=obj.tile.y;emp.veinIdx=idx;c.x=obj.tile.x;c.y=obj.tile.y;
this.stats.demonVeinOccupied=(this.stats.demonVeinOccupied||0)+1;
this.log('🐉🐺 王庭奪下'+objName+'，妖皇遷庭盤踞，抽取靈氣滋養群妖！','major');
}
this.addKarma(emp,0,42);
this.addGrudge({sectId:target.id},{sectId:null,name:emp.name},46,'妖族王庭奪'+objName,true);
this.refreshSectVein(target);
this.log('不敵王庭群妖，退讓 '+spoils.length+' 格領地、被掠靈石 '
+Math.round(loot)+' 枚，人妖仇恨再深一層。','bad');
}else{
c.prestige=Math.max(0,c.prestige-7);c.relation=Math.max(DEMON_RELATION_MIN,c.relation-6);
const reparations=Math.min(emp.hoard,this.ri(100,600));
emp.hoard-=reparations;target.wealth=(target.wealth||0)+reparations;
if(!target.evil)this.addKarma(target,18,0);
this.damageArray(target,0.25,'王庭進犯');
// 敗退諸侯可能被斬，內丹入宗門（內丹經濟）
const princes=this.demonCourtMembers().filter(k=>k!==emp);
if(princes.length&&this.chance(0.22)){
const fallen=this.pick(princes);
this.stats.demonKilled=(this.stats.demonKilled||0)+1;
this.killDemonKing(fallen,'隨王庭進犯時被斬，內丹歸',target);
}else if(this.chance(0.30)){emp.power=Math.max(10,emp.power*0.72);
this.log('妖皇'+emp.name+'重傷遁回王庭，數十年不敢輕犯人族山門。','good');}
c.peaceUntil=this.year+this.ri(18,40);
this.log('🛡聯抗妖盟友擊退王庭進犯，得賠靈石 '+Math.round(reparations)
+' 枚，王庭退兵休養，人妖暫入對峙和平。','good');
}
return true;
}
humanDemonTrade(force){
const c=this.demonCourt,emp=this.demonEmperor();
if(!c||!emp)return false;
if(!force&&(c.relation<-55||this.year-(c.lastTradeYear||0)<18))return false;
c.lastTradeYear=this.year;
this.stats.humanDemonTrades=(this.stats.humanDemonTrades||0)+1;
this.stats.demonEnvoys=(this.stats.demonEnvoys||0)+1;
const envoy=this.demonCourtMembers().find(k=>k.transformed&&k!==emp)||emp;
if(envoy.transformed){envoy.humanRole='envoy';}
// 互市：宗門售內丹/丹藥，王庭以巢穴積蓄與天材地寶換購，坊市受惠
let cores=0,value=0;
for(const s of this.sects){
const sell=Math.min(s.demonCores||0,this.ri(0,3));
if(sell>0){s.demonCores-=sell;cores+=sell;
const gain=Math.round(sell*(c.corePrice||180)*this.market.priceIndex);
s.wealth=(s.wealth||0)+gain;value+=gain;}
if(this.chance(0.5))s.pills=(s.pills||0)+this.ri(0,4); // 妖族靈草入市
}
emp.hoard=Math.max(0,emp.hoard-Math.round(value*0.35));
this.stats.demonCoresTraded=(this.stats.demonCoresTraded||0)+cores;
this.stats.demonCoreValue=(this.stats.demonCoreValue||0)+value;
this.stats.marketVolume=(this.stats.marketVolume||0)+value;
this.market.prosperity=Math.min(230,this.market.prosperity+4);
c.relation=Math.min(DEMON_RELATION_MAX,c.relation+8);
c.prestige=Math.min(200,c.prestige+2);
if(this.year>=c.peaceUntil)c.peaceUntil=this.year+this.ri(12,30);
this.log('🏮🐺 人妖互市開市！妖族使者'+envoy.name+'入坊市交易，宗門售出妖獸內丹 '+cores
+' 枚（值 '+value.toLocaleString()+' 靈石），妖族靈草亦流入人族坊市，人妖關係緩和。','good');
return true;
}
demonCollusionYear(){
const c=this.demonCourt;if(!c)return;
// 魔道暗中勾結王庭：得靈石/內丹/庇護，事發則正道圍剿
const evilSects=this.sects.filter(s=>s.evil&&!s.demonPact);
if(evilSects.length&&this.chance(0.010)){
const s=this.pick(evilSects);
s.demonPact={since:this.year,exposed:false};
const gain=this.ri(300,1200);s.wealth=(s.wealth||0)+gain;
s.demonCores=(s.demonCores||0)+this.ri(1,4);
this.stats.demonCollusions=(this.stats.demonCollusions||0)+1;
this.addKarma(s,0,16);
this.log('🌑 坊間傳聞夜間有妖氣出入山門，似與妖族王庭暗通款曲，正道各宗暗自戒備。','bad');
}
for(const s of this.sects){
if(!s.demonPact||s.demonPact.exposed)continue;
s.wealth=(s.wealth||0)+this.ri(20,90); // 王庭暗中輸送
if(this.chance(0.025)){
s.demonPact.exposed=true;
this.stats.demonCollusionsExposed=(this.stats.demonCollusionsExposed||0)+1;
this.addKarma(s,0,42);
if(s.strongest&&s.strongest.alive)this.addKarma(s.strongest,0,20);
c.relation=Math.max(DEMON_RELATION_MIN,c.relation-6);
const righteous=this.sects.filter(x=>!x.evil&&x!==s)
.sort((x,y)=>this.sectStrength(y)-this.sectStrength(x)).slice(0,3);
for(const r of righteous)
this.addGrudge({sectId:r.id},{sectId:s.id},44,'勾結妖族王庭',false);
this.formAntiDemonAlliance('勾結妖族事發');
const fine=Math.min(s.wealth||0,this.ri(400,1500));s.wealth-=fine;
s.cohesion=Math.max(0,(s.cohesion===undefined?55:s.cohesion)-10);
this.log('☠勾結妖族王庭事發！正道各宗震怒圍剿，賠付靈石 '+Math.round(fine)+' 枚、聲名掃地，抗妖聯盟更形鞏固。','major');
}
}
}
transformedDemonYear(){
// 化形妖修入世：客卿/散修/細作/使者，身分暴露，人妖道侶（極罕）
for(const k of this.demonKings){
if(!k.alive||!k.transformed)continue;
this.ensureDemonFields(k);
if(k.state==='guardian'){k.humanRole=null;k.hostSectId=null;}else{
if(!k.humanRole&&k.courtRole!=='emperor'&&this.chance(0.030)){
const roll=this.rng();
const hosts=this.sects.filter(s=>!s.demonPact);
if(roll<0.42&&hosts.length){
const host=this.pick(hosts);k.humanRole='guest';k.hostSectId=host.id;
k.identityKnown=this.chance(0.55);k.x=host.x;k.y=host.y;
this.stats.transformedGuests=(this.stats.transformedGuests||0)+1;
if(k.identityKnown)this.addKarma(k,8,0);
this.log('🧑🐺 化形妖修'+this.demonLabel(k)+'入為客卿'
+(k.identityKnown?'，身分公開，宗門以禮相待，人妖往來添一佳話。':'，隱瞞妖族身分，行事低調。'),
k.identityKnown?'good':'major');
}else if(roll<0.68&&this.demonCourt&&k.courtRole&&hosts.length){
const host=this.pick(hosts);k.humanRole='spy';k.hostSectId=host.id;k.identityKnown=false;
k.x=host.x;k.y=host.y;
this.stats.demonSpies=(this.stats.demonSpies||0)+1;
this.log('🌑 一名來歷不明的化形修士拜入，言行謹慎，無人知其底細。','bad');
}else{
k.humanRole='rogue';k.hostSectId=null;
const v=this.pick(this.villages);k.x=v.x;k.y=v.y;
this.log('🧑🐺 化形妖修'+this.demonLabel(k)+'化作散修行走江湖，與人族修士論道交易。','major');
}
}
if(k.humanRole==='guest'||k.humanRole==='spy'){
const host=k.hostSectId?this.sectById(k.hostSectId):null;
if(!host){k.humanRole='rogue';k.hostSectId=null;continue;}
k.x=host.x;k.y=host.y;
if(k.humanRole==='guest'&&k.identityKnown){
host.prestige=(host.prestige||0)+1; // 客卿鎮場
if(this.chance(0.02))this.addKarma(k,3,0);
}
const exposeP=k.humanRole==='spy'?0.030:(k.identityKnown?0:0.016);
if(exposeP&&this.chance(exposeP)){
this.stats.demonExposures=(this.stats.demonExposures||0)+1;
const wasSpy=k.humanRole==='spy';
k.humanRole='rogue';k.hostSectId=null;k.identityKnown=true;
k.power=Math.max(8,k.power*0.82);
if(this.demonCourt)this.demonCourt.relation=Math.max(DEMON_RELATION_MIN,this.demonCourt.relation-(wasSpy?14:7));
this.addGrudge({sectId:host.id},{sectId:null,name:k.name},wasSpy?48:30,
'化形妖修'+k.name+(wasSpy?'潛伏細作身分暴露':'隱瞞妖族身分'),wasSpy);
this.addKarma(k,0,wasSpy?30:12);
this.log('💥查出客卿'+this.demonLabel(k)+'妖族身分'
+(wasSpy?'，竟是王庭派來的潛伏細作':'，原是隱瞞來歷的化形妖修')
+'，雙方大打出手，妖修重傷遁走，人妖互信受創。','major');
if(wasSpy)this.formAntiDemonAlliance('王庭細作暴露');
}
}
} // 護宗靈獸不入世為客卿/細作，但仍可結人妖道侶
// 人妖道侶：化形妖修與人族修士結緣（極罕，需身分或感情先行）
if(!k.partnerAgentId&&this.chance(0.0016)){
const cands=this.agents.filter(a=>a.alive&&a.realm>=3&&!a.partnerId&&!a.demonPartnerId
&&!a.heartSealed&&Math.abs(a.realm-k.tier)<=2&&this.year>=(a.mourningUntil||0));
if(cands.length){
const a=this.pick(cands);
k.partnerAgentId=a.id;k.partnerName=a.name;k.partnerBond=this.ri(58,82);
a.demonPartnerId=k.id;a.demonPartnerName=k.name;
a.partnerBond=k.partnerBond;this.adjustDaoHeart(a,2);
this.stats.humanDemonPartners=(this.stats.humanDemonPartners||0)+1;
if(this.demonCourt)this.demonCourt.relation=Math.min(DEMON_RELATION_MAX,this.demonCourt.relation+5);
this.log('💞🐺 人妖之戀！化形妖修'+this.demonLabel(k)+'與'+a.name
+'（'+REALMS[a.realm].name+'）結為道侶，跨越人妖之別，天下議論紛紛，亦為人妖和解添一線機緣。','major');
}
}
if(k.partnerAgentId){
const a=this.agents.find(p=>p.id===k.partnerAgentId);
if(a&&a.alive){k.partnerBond=Math.min(100,(k.partnerBond||60)+(this.chance(0.3)?1:0));
a.partnerBond=k.partnerBond;k.x=a.x;k.y=a.y;}
}
}
}
demonCourtYear(){
this.normalizeDemonCourtState();
if(!this.demonCourt){this.foundDemonCourt(false);this.transformedDemonYear();return;}
const c=this.demonCourt,emp=this.demonEmperor();
if(!emp)return;
// 妖皇飛升（合體妖聖以上，極罕）：繼承由 normalize/下年裁決
if(emp.tier>=7&&this.chance(0.0012)){
emp.alive=false;emp.courtRole=null;
this.stats.demonEmperorAscensions=(this.stats.demonEmperorAscensions||0)+1;
this.log('🌌🐺 妖皇'+emp.name+'渡過飛升天劫，霞舉登臨上界，王庭諸侯爭位在即！','major');
this.normalizeDemonCourtState();return;
}
// 諸侯招攬/叛離/爭位
for(const k of this.demonKings){
if(!k.alive||k===emp)continue;
this.ensureDemonFields(k);
if(k.state==='guardian'){
// 護宗立場演化：宗門強盛凝聚則忠，王庭威望高則動搖
const s=k.sectId?this.sectById(k.sectId):null;
const pull=(c.prestige-60)*0.012-((s?(s.cohesion===undefined?55:s.cohesion):40)-55)*0.02;
k.guardianLoyalty=Math.max(0,Math.min(100,(k.guardianLoyalty||70)-pull+(((this.year*31+k.id*17)%13)-6)*0.09));
if(k.guardianLoyalty<26&&this.chance(0.05))this.guardianDefect(k,'受王庭感召，叛宗歸庭');
continue;
}
if(k.courtRole==='prince'){
k.courtLoyalty=Math.max(0,Math.min(100,(k.courtLoyalty||55)
+(c.prestige>=80?0.5:c.prestige<35?-0.8:0)+(((this.year*37+k.id*19)%13)-6)*0.12));
if(k.courtLoyalty<22&&this.chance(0.06)){
k.courtRole='rebel';c.prestige=Math.max(0,c.prestige-5);
this.log('🐺⚔ 諸侯'+this.demonLabel(k)+'不服妖皇'+emp.name+'，叛出王庭割據一方！','major');
}else if(k.tier>=emp.tier&&k.power>emp.power*1.08&&this.chance(0.010)){
// 妖王爭位：挑戰妖皇，勝者登基
this.stats.demonCourtChallenges=(this.stats.demonCourtChallenges||0)+1;
const challengerPower=k.tier*4+k.power*0.12+this.rng()*9;
const emperorPower=emp.tier*4+emp.power*0.12+6+this.rng()*9;
if(challengerPower>emperorPower){
emp.courtRole='prince';emp.courtLoyalty=this.ri(25,50);
k.courtRole='emperor';c.emperorId=k.id;c.x=k.x;c.y=k.y;c.generation++;
c.prestige=Math.max(20,c.prestige-6);
this.stats.demonEmperorSuccessions=(this.stats.demonEmperorSuccessions||0)+1;
this.log('👑🐺 妖王爭位！'+this.demonLabel(k)+'擊敗妖皇'+emp.name
+'，登基為第 '+c.generation+' 代妖皇，舊皇退居諸侯，王庭權柄易手。','major');
}else{
k.power=Math.max(8,k.power*0.7);k.courtLoyalty=Math.max(0,(k.courtLoyalty||55)-18);
c.prestige=Math.min(200,c.prestige+3);
this.log('🐺⚔ 諸侯'+this.demonLabel(k)+'挑戰妖皇'+emp.name+'爭位失敗，重傷臣服，王威更盛。','major');
}
return; // 本年王庭大局已定
}
}else if(k.tier>=3&&this.chance(k.courtRole==='rebel'?0.008:0.02)){
k.courtRole='prince';k.courtLoyalty=this.ri(40,75);
this.log('🐺 '+this.demonLabel(k)+'入朝稱臣，封為王庭諸侯，妖族勢力再盛。','major');
}
}
const mem=this.demonCourtMembers();
c.prestige=Math.max(0,Math.min(200,c.prestige+(72-c.prestige)*0.012
+(mem.length>=4?0.12:mem.length<2?-1.2:-0.05)+(((this.year*41)%13)-6)*0.06));
// 人妖關係漂移：王庭威望/量劫推向衝突，互市與道侶推向緩和
const drift=(-8-c.relation)*0.005+(c.prestige>110?-0.15:0)+(this.calamity.phase==='active'&&this.calamity.kind==='beastSurge'?-0.5:0)
+(this.year<c.peaceUntil?0.18:0)+(c.relation<-60?0.10:c.relation>60?-0.10:0);
c.relation=Math.max(DEMON_RELATION_MIN,Math.min(DEMON_RELATION_MAX,c.relation+drift));
// 內丹價格：戰時需求高、互市供給穩
const coreSupply=this.sects.reduce((sum,s)=>sum+(s.demonCores||0),0);
const coreTarget=Math.max(60,Math.min(760,240+(c.relation<-40?190:0)
+(this.market.shock||0)*3-coreSupply*4));
c.corePrice+=(coreTarget-c.corePrice)*0.08;
this.demonCollusionYear();
this.transformedDemonYear();
// 戰和抉擇：關係惡劣/威望高漲則進犯；和平期互市
const warP=c.relation<=-40?0.025:c.relation<=0?0.012:c.prestige>=90?0.008:0.003;
if(this.chance(warP*this.calamityMult('beast')))this.demonCourtWar(false);
else if(c.relation>=-55&&this.chance(0.022))this.humanDemonTrade(false);
else if(c.relation>25&&this.chance(0.008)){
this.stats.demonEnvoys=(this.stats.demonEnvoys||0)+1;
c.peaceUntil=Math.max(c.peaceUntil,this.year+this.ri(15,35));
this.log('🕊🐺 妖族使者入人族坊市遞交王庭國書，人妖約定互不相犯、互市往來，邊境一時安寧。','good');
}
if(mem.length<2||c.prestige<8&&this.chance(0.05))this.collapseDemonCourt('威望掃地、諸侯離心');
this.normalizeDemonCourtState();
}
demonCourtStats(){
const c=this.demonCourt,emp=this.demonEmperor();
const mem=this.demonCourtMembers();
return {court:c,emperor:emp,members:mem,
princes:mem.filter(k=>k!==emp),
rebels:this.demonKings.filter(k=>k.alive&&k.courtRole==='rebel'),
guardians:this.demonKings.filter(k=>k.alive&&k.state==='guardian'),
transformed:this.demonKings.filter(k=>k.alive&&k.transformed),
humanRoles:this.demonKings.filter(k=>k.alive&&k.humanRole),
strength:this.demonCourtStrength(),
relation:c?c.relation:null,
corePrice:c?c.corePrice:180,
colluding:this.sects.filter(s=>s.demonPact&&!s.demonPact.exposed),
exposedColluding:this.sects.filter(s=>s.demonPact&&s.demonPact.exposed)};
}

demonYear(){
// 巢穴隨靈氣與歲月孕育妖王（同時在世有上限）
const alive=this.demonKings.filter(k=>k.alive);
if(this.year>50&&alive.length<7&&this.chance(0.014*this.qi*this.calamityMult('beast')))this.spawnDemonKing();
for(const king of this.demonKings){
if(!king.alive)continue;
king.age++;
king.power+=this.qi*0.05+(king.state==='guardian'?0.04:0); // 靈氣滋養妖力
if(king.state==='wild'&&Number.isInteger(king.veinIdx)&&this.tiles[king.veinIdx]){
  const vt=this.tiles[king.veinIdx];
  if(vt.veinGrade){const drain=Math.min(Math.max(0,(vt.veinQi||0)-(vt.veinGrade>=5?24:0)),0.22+vt.veinGrade*0.07);
    vt.veinQi-=drain;king.power+=drain*0.05;king.hoard+=Math.round(drain*2);}
}
king.hoard+=this.ri(0,3);
if(king.age>king.lifespan&&this.chance(0.05)){
this.killDemonKing(king,'壽元耗盡，坐化於巢穴深處',null);continue;
}
// 境界等階提升與化形
if(king.tier<7&&king.age>90&&this.chance(0.0032*this.qi/(king.tier-2))){
king.tier++;king.lifespan+=260;
this.log(this.demonLabel(king)+'妖力大進，晉升【'+DEMON_TIERS[king.tier]+'】，妖氣籠罩一方！','major');
}
if(!king.transformed&&king.tier>=5&&this.chance(0.015)){
king.transformed=true;this.stats.demonTransformed++;
this.log(`${this.demonLabel(king)}渡過化形雷劫，化為人形，開口能言，自此與人族修士分庭抗禮！`,'major');
}
if(king.state==='guardian'){
const s=this.sectById(king.sectId);
if(!s){king.state='wild';king.sectId=null;continue}
s.guardianTier=king.tier;
if(s.peakRealm<king.tier-2&&this.chance(0.01)){ // 宗門衰弱，護宗靈獸離去
s.guardianBeast=null;s.guardianTier=0;king.state='wild';king.sectId=null;king.guardianLoyalty=35;
this.log('【'+s.name+'】日漸衰弱，護宗靈獸'+this.demonLabel(king)+'破誓離去，重歸山林為王。','bad');
}
continue;
}
if(this.chance(0.003*this.calamityMult('beast')))this.leadBeastTide(king);
else if(this.chance(0.005))this.demonWar(king);
}
if(this.demonKings.length>40)this.demonKings=this.demonKings.filter(k=>k.alive);
}

/* ============ 坊市經濟・真實物價供需（Steam 批次 6） ============ */
/* 各州靜態稟賦快取：地形占比＋資源處數（不入存檔，載入重算） */
econStatic(){
  const regions=this.ensureRegions();
  if(this._econStatic&&this._econStatic.length===regions.length)
    return this._econStatic;
  const rows=regions.map(()=>({terrain:{},resources:{}}));
  for(let i=0;i<this.tiles.length;i++){
    const id=this._regionGrid[i];
    if(id<0)continue;
    const t=this.tiles[i],row=rows[id];
    row.terrain[t.type]=(row.terrain[t.type]||0)+1;
    if(t.resource)row.resources[t.resource]=(row.resources[t.resource]||0)+1;
  }
  for(let i=0;i<regions.length;i++){
    const n=Math.max(1,regions[i].tileCount),row=rows[i];
    row.frac=k=>(row.terrain[k]||0)/n;
    row.res=k=>row.resources[k]||0;
  }
  this._econStatic=rows;
  return rows;
}
/* 各州即時聚合：人口/糧倉/工坊/宗門庫存與建築/妖王（供需輸入） */
econAggregates(){
  const regions=this.ensureRegions(),stat=this.econStatic();
  const rows=regions.map((r,i)=>({region:r,static:stat[i],pop:0,villages:[],
    granaryW:0,welfareW:0,unrestW:0,workshop:0,escort:0,tierSum:0,
    sects:[],disciples:0,members:0,pills:0,artifacts:0,cores:0,wealth:0,
    alchemy:0,herbGarden:0,library:0,arena:0,spiritArray:0,evilDisc:0,
    res:{},demonKings:0}));
  for(const v of this.villages||[]){
    const reg=this.regionAt(v.x,v.y);if(!reg)continue;
    const row=rows[reg.id],pop=Number.isFinite(v.pop)?v.pop:0;
    row.pop+=pop;row.villages.push(v);
    row.granaryW+=pop*(Number.isFinite(v.granary)?v.granary:55);
    row.welfareW+=pop*(Number.isFinite(v.welfare)?v.welfare:55);
    row.unrestW+=pop*(Number.isFinite(v.unrest)?v.unrest:15);
    row.workshop+=Number.isFinite(v.workshop)?v.workshop:0;
    row.escort+=Number.isFinite(v.escort)?v.escort:0;
    row.tierSum+=v.tier||0;
  }
  for(const s of this.sects||[]){
    const reg=this.regionAt(s.x,s.y);if(!reg)continue;
    const row=rows[reg.id],b=s.buildings||{};
    row.sects.push(s);
    row.disciples+=s.disciples||0;row.members+=s.members||0;
    row.pills+=s.pills||0;row.artifacts+=s.artifacts||0;
    row.cores+=s.demonCores||0;row.wealth+=s.wealth||0;
    row.alchemy+=b.alchemyRoom||0;row.herbGarden+=b.herbGarden||0;
    row.library+=b.library||0;row.arena+=b.arena||0;
    row.spiritArray+=b.spiritArray||0;
    if(s.evil)row.evilDisc+=s.disciples||0;
    for(const k of Object.keys(s.resByType||{}))
      row.res[k]=(row.res[k]||0)+(s.resByType[k]||0);
  }
  for(const k of this.demonKings||[]){
    if(!k.alive)continue;
    const reg=this.regionAt(k.x,k.y);
    if(reg)rows[reg.id].demonKings++;
  }
  for(const row of rows){
    const pop=Math.max(1,row.pop);
    row.granary=row.pop?row.granaryW/pop:55;
    row.welfare=row.pop?row.welfareW/pop:55;
    row.unrest=row.pop?row.unrestW/pop:15;
  }
  return rows;
}
/* 供需原始量與目標價：相對天下平均的供需比（平滑防零）× 全域稀缺
   × 天時 × 州衝擊 × 存量壓力，夾界 0.4–3.5。純讀狀態、不耗 RNG。 */
econTargets(rows){
  const econ=this.market&&this.market.econ;
  const discTotal=rows.reduce((s,r)=>s+r.disciples,0);
  const popTotal=rows.reduce((s,r)=>s+r.pop,0);
  const granaryAvg=popTotal
    ?rows.reduce((s,r)=>s+r.granary*r.pop,0)/popTotal:55;
  const qi=Number.isFinite(this.qi)?this.qi:1;
  const prosp=(this.market&&Number.isFinite(this.market.prosperity))
    ?this.market.prosperity:100;
  const gShock=(this.market&&Number.isFinite(this.market.shock))
    ?this.market.shock:0;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const global={
    herb:clamp(1.05-(qi-1)*0.25,0.85,1.30),
    pills:clamp(1.18-(rows.reduce((s,r)=>s+r.pills,0)
      /Math.max(1,discTotal))*1.15,0.78,1.45),
    artifacts:clamp(1.16-(rows.reduce((s,r)=>s+r.artifacts,0)
      /Math.max(1,discTotal))*1.60,0.78,1.45),
    ore:clamp(1.02-(prosp-100)/500,0.85,1.25),
    grain:clamp(1.58-granaryAvg/95,0.78,1.55),
    talisman:clamp(1.00+gShock/300,0.90,1.30),
    demonCore:clamp(1.10-(rows.reduce((s,r)=>s+r.cores,0)
      /Math.max(1,discTotal))*2.20,0.80,1.40),
    spiritStone:clamp(1.10-(qi-1)*0.35,0.80,1.40),
  };
  const supply=[],demand=[];
  for(const row of rows){
    const r=row.region,st=row.static,kind=ECON_KIND_SUPPLY[r.kind]||{};
    const kf=k=>kind[k]||1;
    const sup={
      herb:(2+st.res('herb')*2.2+st.frac('forest')*15+st.frac('bamboo')*11
        +row.herbGarden*1.5+r.qiEndowment*2)*kf('herb'),
      pills:(1.5+row.pills/450+row.alchemy*2+row.herbGarden
        +st.res('herb')*0.8)*kf('pills'),
      artifacts:(1.2+row.artifacts/260+row.workshop*0.55
        +(st.res('flame')+st.res('swordTomb'))*1.5+row.arena*0.5)*kf('artifacts'),
      ore:(1.5+st.frac('mountain')*17+st.frac('hill')*9+st.frac('volcano')*22
        +st.res('spiritMine')*1.2)*kf('ore'),
      grain:(2+st.frac('plains')*23+(st.frac('lake')+st.frac('beach'))*7
        +row.pop/60000*(0.5+st.frac('plains'))+row.granary/16)*kf('grain'),
      talisman:(1.2+row.library*1.4+row.workshop*0.4
        +row.sects.length*0.7)*kf('talisman'),
      demonCore:(0.8+st.res('beast')*1.6+row.demonKings*1.5
        +row.cores/18)*kf('demonCore'),
      spiritStone:(1.2+st.res('spiritMine')*2+st.res('dragonVein')*3
        +st.res('paradise')+r.qiEndowment*2.5+row.wealth/9000)*kf('spiritStone'),
    };
    const dem={
      herb:3+row.disciples/900+row.alchemy*1.2+row.pop/90000,
      pills:2+row.disciples/650+row.members/25,
      artifacts:1.6+row.disciples/800+row.members/30,
      ore:2+row.workshop*0.8+row.disciples/1200,
      grain:2+row.pop/42000+row.disciples/4000+row.unrest/45,
      talisman:1.5+row.disciples/900+row.unrest/45
        +(row.disciples?row.evilDisc/row.disciples:0),
      demonCore:1.4+row.disciples/1000+row.alchemy*0.7,
      spiritStone:2+row.disciples/700
        +(row.alchemy+row.herbGarden+row.library+row.arena+row.spiritArray)/6
        +row.pop/120000,
    };
    supply.push(GOOD_KEYS.map(k=>Math.max(0.05,sup[k])));
    demand.push(GOOD_KEYS.map(k=>Math.max(0.05,dem[k])));
  }
  const meanS=GOOD_KEYS.map((_,g)=>
    supply.reduce((s,row)=>s+row[g],0)/Math.max(1,rows.length));
  const meanD=GOOD_KEYS.map((_,g)=>
    demand.reduce((s,row)=>s+row[g],0)/Math.max(1,rows.length));
  const ck=this.climate&&this.climate.kind;
  // 供需比逐貨幾何平均正規化：州際價差保留、天下均價回到全域稀缺水準（總量中性）
  const ratios=rows.map((row,ri)=>GOODS.map((good,g)=>
    Math.pow((demand[ri][g]+0.30*meanD[g])/meanD[g],0.30)
    /Math.pow((supply[ri][g]+0.30*meanS[g])/meanS[g],0.30)));
  for(let g=0;g<GOODS.length;g++){
    const geo=Math.exp(ratios.reduce((sum,row)=>sum+Math.log(row[g]),0)
      /Math.max(1,rows.length));
    if(geo>0)for(const row of ratios)row[g]/=geo;
  }
  const targets=rows.map((row,ri)=>{
    const lat=row.region.centroidY/H;
    return GOODS.map((good,g)=>{
      let climate=1;
      if(good.key==='grain'){
        if(ck==='fair')climate=0.92;
        else if(ck==='drought')climate=1.16+(lat<0.4?0.12:0);
        else if(ck==='rain')climate=1.10+(lat>0.6?0.10:0);
        else if(ck==='cold')climate=1.08+(lat<0.35?0.14:0);
        else if(ck==='heat')climate=1.13;
      }else if(good.key==='herb'){
        if(ck==='drought')climate=1.12;
        else if(ck==='heat')climate=1.10;
        else if(ck==='cold')climate=1.08;
        else if(ck==='fair')climate=0.95;
        else if(ck==='rain')climate=0.96;
      }
      const shock=econ&&Array.isArray(econ.shock)
        &&Number.isFinite(econ.shock[ri])?econ.shock[ri]:0;
      const stock=econ&&Array.isArray(econ.stock)&&Array.isArray(econ.stock[ri])
        &&Number.isFinite(econ.stock[ri][g])?econ.stock[ri][g]:60;
      const ratio=ratios[ri][g];
      return econClampPrice(global[good.key]*climate
        *(1+shock/ECON_SHOCK_MAX*good.war)
        *clamp(1-(stock-60)/300,0.85,1.18)*ratio);
    });
  });
  return {targets,supply,demand,meanS,meanD};
}
/* 經濟狀態補齊/裁決：舊存檔無 econ 時依現況供需推導完整貨價（非薄版），
   畸形/缺格逐格補齊夾界；不改功德/人口/主角、不刷大事記、不耗 RNG。
   存檔僅 market.econ 一小塊（州×貨價格/存量＋州衝擊），版本容忍。 */
ensureEconomy(){
  if(!this.market||typeof this.market!=='object')
    this.market={prosperity:100,priceIndex:1,shock:0,econ:null};
  if(!this.stats||typeof this.stats!=='object')this.stats={};
  for(const k of ['econArbTransfers','econArbVolume','econArbGoods',
    'econPriceLogs'])
    if(!Number.isFinite(this.stats[k]))this.stats[k]=0;
  if(!Number.isFinite(this.stats.econPriceMin))this.stats.econPriceMin=1;
  if(!Number.isFinite(this.stats.econPriceMax))this.stats.econPriceMax=1;
  const regions=this.ensureRegions();
  let econ=this.market.econ;
  const fresh=!econ||typeof econ!=='object'||Array.isArray(econ);
  if(fresh)econ={v:1,prices:null,stock:null,shock:null,cause:null,
    lastLogYear:-999,lastArb:null};
  const needTargets=!Array.isArray(econ.prices)
    ||econ.prices.length!==regions.length
    ||econ.prices.some(row=>!Array.isArray(row)
      ||row.some(v=>!Number.isFinite(v)));
  const targets=needTargets?this.econTargets(this.econAggregates()).targets:null;
  const round3=v=>Math.round(v*1000)/1000;
  econ.prices=regions.map((r,ri)=>GOODS.map((good,g)=>{
    const cur=Array.isArray(econ.prices)&&Array.isArray(econ.prices[ri])
      ?econ.prices[ri][g]:null;
    return round3(econClampPrice(Number.isFinite(cur)?cur:targets[ri][g]));
  }));
  econ.stock=regions.map((r,ri)=>GOODS.map((good,g)=>{
    const cur=Array.isArray(econ.stock)&&Array.isArray(econ.stock[ri])
      ?econ.stock[ri][g]:null;
    return Number.isFinite(cur)?Math.max(0,Math.min(170,round3(cur)))
      :round3(42+this.veinHash(ri*131+g*17,9200+g)*36);
  }));
  const gShock=Number.isFinite(this.market.shock)?this.market.shock:0;
  econ.shock=regions.map((r,ri)=>{
    const cur=Array.isArray(econ.shock)?econ.shock[ri]:null;
    return Number.isFinite(cur)
      ?Math.max(0,Math.min(ECON_SHOCK_MAX,Math.round(cur*100)/100))
      :(fresh?Math.min(24,gShock*0.5):0);
  });
  econ.cause=regions.map((r,ri)=>{
    const cur=Array.isArray(econ.cause)?econ.cause[ri]:null;
    return ['war','beast','famine','calamity','uprising'].includes(cur)
      ?cur:(fresh&&econ.shock[ri]>=8?'war':null);
  });
  if(!Number.isFinite(econ.lastLogYear))econ.lastLogYear=-999;
  if(typeof econ.lastLogKey!=='string')econ.lastLogKey=null;
  if(!econ.lastArb||typeof econ.lastArb!=='object'
    ||!GOOD_KEYS.includes(econ.lastArb.good)
    ||!regions[econ.lastArb.from]||!regions[econ.lastArb.to])
    econ.lastArb=null;
  econ.v=1;
  this.market.econ=econ;
  return econ;
}
/* 州級衝擊：戰亂/獸潮/饑荒/量劫/民變推高當地貨價，逐年衰減 */
addRegionShock(x,y,amount,cause){
  const reg=this.regionAt(x,y);
  if(!reg||!(amount>0))return;
  const econ=this.ensureEconomy();
  econ.shock[reg.id]=Math.min(ECON_SHOCK_MAX,econ.shock[reg.id]+amount);
  if(amount>=8||!econ.cause[reg.id])econ.cause[reg.id]=cause||'war';
}
goodPrice(regionId,key){
  const econ=this.ensureEconomy(),g=GOOD_KEYS.indexOf(key);
  if(g<0||!econ.prices[regionId])return 1;
  return econ.prices[regionId][g];
}
avgGoodPrice(key){
  const econ=this.ensureEconomy(),g=GOOD_KEYS.indexOf(key);
  if(g<0)return 1;
  return econ.prices.reduce((s,row)=>s+row[g],0)/econ.prices.length;
}
/* 宗門結算用貨價倍率：夾界 0.65–1.65，取代原 priceIndex 乘數 */
sectPriceFactor(s,key){
  const reg=s?this.regionAt(s.x,s.y):null;
  const price=reg?this.goodPrice(reg.id,key):this.avgGoodPrice(key);
  // 與天下物價指數幾何混合：州價差有感、總量貼近舊制（約中性）
  const idx=(this.market&&Number.isFinite(this.market.priceIndex))
    ?this.market.priceIndex:1;
  return Math.max(0.65,Math.min(1.65,Math.sqrt(price*idx)));
}
/* 套利州對：優先既有商路跨州段（容量依繁榮/安全），不足補相鄰州 */
econPairs(){
  const pairs=new Map();
  const add=(a,b,cap,route)=>{
    if(a===b||a<0||b<0)return;
    const key=Math.min(a,b)+'-'+Math.max(a,b);
    const cur=pairs.get(key);
    if(!cur||cap>cur.cap)pairs.set(key,{a:Math.min(a,b),b:Math.max(a,b),
      cap,route:!!route});
  };
  const routes=(this.towns&&Array.isArray(this.towns.tradeRoutes))
    ?this.towns.tradeRoutes:[];
  for(const r of routes){
    const ends=this.routeEnds(r);if(!ends)continue;
    const ra=this.regionAt(ends[0].x,ends[0].y);
    const rb=this.regionAt(ends[1].x,ends[1].y);
    if(!ra||!rb||ra.id===rb.id)continue;
    const safety=this.routeSafety(r);
    add(ra.id,rb.id,(9+(r.prosperity||40)/5)*(0.55+safety/130),true);
  }
  if(pairs.size<8){ // 商路未通跨州時，相鄰州驛道補位（容量較小）
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const id=this._regionGrid[y*W+x];
      if(id<0)continue;
      if(x+1<W)add(id,this._regionGrid[y*W+x+1],14,false);
      if(y+1<H)add(id,this._regionGrid[(y+1)*W+x],14,false);
    }
  }
  return [...pairs.values()].sort((p,q)=>p.a-q.a||p.b-q.b);
}
/* 單趟套利搬運：存量/庫存/糧倉/靈石真實轉移（零和、封頂），價差收窄 */
econTransfer(rows,cheapId,dearId,g,cap){
  const econ=this.ensureEconomy(),good=GOODS[g];
  const cheapPrice=econ.prices[cheapId][g],dearPrice=econ.prices[dearId][g];
  const gap=dearPrice/Math.max(0.01,cheapPrice);
  if(gap<ECON_ARB_GAP||econ.stock[cheapId][g]<=14)return null;
  let qty=Math.min(cap,econ.stock[cheapId][g]*0.22,
    4+(gap-ECON_ARB_GAP)*20);
  qty=Math.round(qty*10)/10;
  if(qty<2)return null;
  const value=qty*good.base*dearPrice;
  econ.stock[cheapId][g]=Math.round((econ.stock[cheapId][g]-qty)*100)/100;
  econ.stock[dearId][g]=Math.min(170,
    Math.round((econ.stock[dearId][g]+qty*0.94)*100)/100); // 運損 6%
  econ.prices[cheapId][g]=Math.round(econClampPrice(
    cheapPrice*(1+Math.min(0.09,qty/450)))*1000)/1000;
  econ.prices[dearId][g]=Math.round(econClampPrice(
    dearPrice*(1-Math.min(0.12,qty/380)))*1000)/1000;
  const sellers=rows[cheapId].sects,buyers=rows[dearId].sects;
  // 靈石零和轉移：買方宗門付貨款（封頂其財富 2.5%/趟），賣方宗門收款
  if(buyers.length){
    const buyerWealth=buyers.reduce((s,x)=>s+(x.wealth||0),0);
    let pay=Math.min(value,buyerWealth*0.025,240);
    if(pay>0&&buyerWealth>0){
      for(const b of buyers)
        b.wealth=Math.max(0,(b.wealth||0)-pay*(b.wealth||0)/buyerWealth);
      if(sellers.length){
        const weights=sellers.map(x=>Math.sqrt((x.wealth||0)+100));
        const wSum=weights.reduce((s,w)=>s+w,0);
        sellers.forEach((x,i)=>{x.wealth=(x.wealth||0)+pay*weights[i]/wSum;});
      } // 無賣方宗門：貨款歸散修商會（小額沉沒，不創造財富）
    }
  }
  // 實體庫存轉移：丹藥/法寶/妖丹自賣方宗門庫存搬至買方宗門（留儲備）
  const invMap={pills:{field:'pills',scale:0.30,cap:8,reserve:25},
    artifacts:{field:'artifacts',scale:0.12,cap:3,reserve:10},
    demonCore:{field:'demonCores',scale:0.18,cap:5,reserve:0}};
  const inv=invMap[good.key];
  if(inv&&sellers.length&&buyers.length){
    const avail=sellers.map(x=>Math.max(0,(x[inv.field]||0)-inv.reserve));
    const totalAvail=avail.reduce((s,v)=>s+v,0);
    const move=Math.min(qty*inv.scale,inv.cap,totalAvail);
    if(move>0.1){
      sellers.forEach((x,i)=>{
        if(totalAvail>0)x[inv.field]=Math.max(0,(x[inv.field]||0)
          -move*avail[i]/totalAvail);});
      const weights=buyers.map(x=>(x.disciples||0)+50);
      const wSum=weights.reduce((s,w)=>s+w,0);
      buyers.forEach((x,i)=>{x[inv.field]=(x[inv.field]||0)
        +move*weights[i]/wSum;});
    }
  }
  // 糧食搬運落到糧倉：貴州得補、賤州微減（不跌破 15）
  if(good.key==='grain'){
    const dearV=rows[dearId].villages,cheapV=rows[cheapId].villages;
    for(const v of dearV)
      v.granary=Math.min(100,(Number.isFinite(v.granary)?v.granary:55)
        +Math.min(1.2,qty*0.30/Math.max(1,dearV.length)));
    for(const v of cheapV){
      const cur=Number.isFinite(v.granary)?v.granary:55;
      v.granary=Math.max(Math.min(cur,15),
        cur-Math.min(0.8,qty*0.25/Math.max(1,cheapV.length)));
    }
  }
  this.stats.econArbTransfers=(this.stats.econArbTransfers||0)+1;
  this.stats.econArbVolume=(this.stats.econArbVolume||0)+Math.round(value);
  this.stats.econArbGoods=(this.stats.econArbGoods||0)+qty;
  this.stats.marketVolume=(this.stats.marketVolume||0)+value;
  if(this.market)this.market.prosperity=Math.min(230,
    this.market.prosperity+Math.min(0.4,value/900));
  const rec={year:this.year,good:good.key,from:cheapId,to:dearId,qty,
    gap:Math.round(gap*100)/100,
    cheapPrice:Math.round(cheapPrice*100)/100,
    dearPrice:Math.round(dearPrice*100)/100,
    value:Math.round(value)};
  econ.lastArb=rec;
  return rec;
}
/* 年度套利：價差最大者優先，每年至多 5 趟、每州對至多 2 趟 */
econArbitrage(rows){
  rows=rows||this.econAggregates();
  const econ=this.ensureEconomy();
  const candidates=[];
  for(const pair of this.econPairs()){
    for(let g=0;g<GOODS.length;g++){
      const pa=econ.prices[pair.a][g],pb=econ.prices[pair.b][g];
      const cheapId=pa<=pb?pair.a:pair.b,dearId=pa<=pb?pair.b:pair.a;
      const gap=Math.max(pa,pb)/Math.max(0.01,Math.min(pa,pb));
      if(gap>=ECON_ARB_GAP&&econ.stock[cheapId][g]>14)
        candidates.push({cheapId,dearId,g,gap,cap:pair.cap,
          pairKey:pair.a+'-'+pair.b});
    }
  }
  candidates.sort((x,y)=>y.gap-x.gap||x.g-y.g
    ||x.cheapId-y.cheapId||x.dearId-y.dearId);
  const done=[],pairCount={};
  for(const c of candidates){
    if(done.length>=ECON_ARB_YEAR_CAP)break;
    if((pairCount[c.pairKey]||0)>=2)continue;
    const rec=this.econTransfer(rows,c.cheapId,c.dearId,c.g,c.cap);
    if(rec){done.push(rec);pairCount[c.pairKey]=(pairCount[c.pairKey]||0)+1;}
  }
  return done;
}
/* 物價大事記：僅當真有高價＋真有套利搬運時，數字全取自模型，冷卻 18 年 */
econNarrative(transfers,rows){
  const econ=this.ensureEconomy();
  if(!transfers||!transfers.length
    ||this.year-econ.lastLogYear<ECON_LOG_COOLDOWN)return null;
  const cand=transfers.filter(t=>t.dearPrice>=1.8&&t.gap>=1.6
    &&!(econ.lastLogKey===t.to+':'+t.good
      &&this.year-econ.lastLogYear<60)) // 同州同貨 60 年內不重複敘事
    .sort((a,b)=>b.dearPrice-a.dearPrice)[0];
  if(!cand)return null;
  const regions=this.ensureRegions();
  const dear=regions[cand.to],cheap=regions[cand.from];
  const good=GOODS[GOOD_KEYS.indexOf(cand.good)];
  const shock=econ.shock[cand.to],cause=econ.cause[cand.to];
  let why='供不應求';
  // 妖丹戰時供給反增，不以戰亂解釋其漲價（避免因果誤述）
  if(shock>=12&&cause==='war'&&cand.good!=='demonCore')why='戰亂未平';
  else if(shock>=12&&cause==='beast'&&cand.good!=='demonCore')why='獸潮之後市井未復';
  else if(shock>=12&&cause==='famine')why='饑荒未退';
  else if(shock>=12&&cause==='calamity')why='量劫波及';
  else if(shock>=12&&cause==='uprising')why='民變初定';
  else if(cand.good==='grain'&&rows&&rows[cand.to].granary<34)why='糧倉見底';
  else if((cand.good==='grain'||cand.good==='herb')
    &&['drought','cold','rain','heat'].includes(this.climate&&this.climate.kind))
    why='天時不順、收成大減';
  if(why==='供不應求'&&cand.dearPrice<2.6)return null; // 無明確成因只報極端價
  const dx=dear.centroidX-cheap.centroidX,dy=dear.centroidY-cheap.centroidY;
  const dir=Math.abs(dy)>=Math.abs(dx)
    ?(dy>0?'北貨南運':'南商北運'):(dx>0?'西貨東運':'東貨西運');
  const text='📈 物價騰貴：'+dear.name+why+'，'+good.name+'價漲至平常 '
    +cand.dearPrice.toFixed(2)+' 倍（'+cheap.name+'僅 '
    +cand.cheapPrice.toFixed(2)+' 倍），商隊'+dir+'，'
    +cand.qty+' '+good.unit+good.name+'入市平抑。';
  this.log(text,'bad');
  econ.lastLogYear=this.year;
  econ.lastLogKey=cand.to+':'+cand.good;
  this.stats.econPriceLogs=(this.stats.econPriceLogs||0)+1;
  return text;
}
/* 經濟年結算：貨價向供需目標平滑靠攏、存量隨供需盈虧、衝擊衰減、
   商隊套利、物價敘事。回傳八貨天下均價（供 priceIndex 混合）。 */
economyYear(){
  const econ=this.ensureEconomy();
  const rows=this.econAggregates();
  const {targets,supply,demand,meanS,meanD}=this.econTargets(rows);
  for(let ri=0;ri<rows.length;ri++){
    for(let g=0;g<GOODS.length;g++){
      const old=econ.prices[ri][g];
      const noise=(this.veinHash((ri*31+g)*100003+this.year,9100+g)-0.5)*0.02;
      const next=econClampPrice(old+(targets[ri][g]-old)*0.22+noise*old);
      econ.prices[ri][g]=Math.round(next*1000)/1000;
      this.stats.econPriceMin=Math.min(this.stats.econPriceMin,next);
      this.stats.econPriceMax=Math.max(this.stats.econPriceMax,next);
      const flow=Math.max(-1.6,Math.min(1.6,
        supply[ri][g]/meanS[g]-demand[ri][g]/meanD[g]))*5.5
        -(econ.stock[ri][g]-60)*0.045;
      econ.stock[ri][g]=Math.max(0,Math.min(170,
        Math.round((econ.stock[ri][g]+flow)*100)/100));
    }
    econ.shock[ri]=Math.round(econ.shock[ri]*0.88*100)/100;
    if(econ.shock[ri]<0.5){econ.shock[ri]=0;econ.cause[ri]=null;}
  }
  const transfers=this.econArbitrage(rows);
  this.econNarrative(transfers,rows);
  const all=econ.prices.flat();
  return all.reduce((s,v)=>s+v,0)/Math.max(1,all.length);
}
/* 物價面板資料：天下均價/極值＋各州最貴/最便宜貨（即時計算） */
econPanelData(){
  const econ=this.ensureEconomy(),regions=this.ensureRegions();
  const goods=GOODS.map((good,g)=>{
    let min=Infinity,max=-Infinity,minId=0,maxId=0,sum=0;
    econ.prices.forEach((row,ri)=>{
      sum+=row[g];
      if(row[g]<min){min=row[g];minId=ri;}
      if(row[g]>max){max=row[g];maxId=ri;}
    });
    return {key:good.key,name:good.name,icon:good.icon,base:good.base,
      unit:good.unit,avg:sum/econ.prices.length,min,max,
      minRegion:regions[minId].name,maxRegion:regions[maxId].name};
  });
  const regionRows=regions.map((r,ri)=>{
    const priced=GOODS.map((good,g)=>({name:good.name,icon:good.icon,
      price:econ.prices[ri][g]}));
    const dearest=priced.slice().sort((a,b)=>b.price-a.price)[0];
    const cheapest=priced.slice().sort((a,b)=>a.price-b.price)[0];
    return {id:r.id,name:r.name,color:r.color,dearest,cheapest,
      shock:econ.shock[ri],cause:econ.cause[ri]};
  });
  const last=econ.lastArb?{...econ.lastArb,
    fromName:regions[econ.lastArb.from].name,
    toName:regions[econ.lastArb.to].name,
    goodName:GOODS[GOOD_KEYS.indexOf(econ.lastArb.good)].name}:null;
  return {goods,regions:regionRows,lastArb:last,
    arbTransfers:this.stats.econArbTransfers||0,
    arbVolume:this.stats.econArbVolume||0,
    priceLogs:this.stats.econPriceLogs||0};
}
sectEconomyYear(s){ // 宗門財富：領地資源/弟子/坊市繁榮進帳，維持與供奉支出
const res=s.resByType||{};
const prosp=this.market.prosperity/100;
let income=s.disciples*0.010*prosp+s.members*0.9
+(res.spiritMine||0)*16*this.sectPriceFactor(s,'spiritStone')
+(res.herb||0)*3.5*Math.sqrt(this.sectPriceFactor(s,'herb'))
 +(res.paradise||0)*6+(res.dragonVein||0)*10+(res.beast||0)*2.5
+Math.min(45,(s.veinScore||0)*0.65)+this.buildingTotal(s)*3.5; // 靈脈開採/洞天經營收入（礦石靈草依山門州貨價，夾界）
// 丹藥/法寶盈餘售予坊市（庫存轉財富，價格隨山門州丹藥/法寶貨價，夾界中性）
const pillExcess=Math.max(0,(s.pills||0)-(40+s.disciples*0.05));
const artExcess=Math.max(0,(s.artifacts||0)-(20+s.disciples*0.025));
const sales=(pillExcess*0.25*0.9*this.sectPriceFactor(s,'pills')
+artExcess*0.2*2.4*this.sectPriceFactor(s,'artifacts'))*prosp;
s.pills-=pillExcess*0.25;s.artifacts-=artExcess*0.2;
const coreSell=Math.min(s.demonCores||0,Math.ceil((s.demonCores||0)*0.22));
if(coreSell>0){s.demonCores-=coreSell;
  const coreGain=coreSell*(this.demonCourt?this.demonCourt.corePrice:180)*0.01*this.sectPriceFactor(s,'demonCore');
  s.wealth=(s.wealth||0)+coreGain;
  this.stats.demonCoresTraded=(this.stats.demonCoresTraded||0)+coreSell;
  this.stats.demonCoreValue=(this.stats.demonCoreValue||0)+Math.round(coreGain*100);}
const upkeep=s.disciples*0.008+s.territory.size*0.18+s.members*0.6;
s.wealth=Math.max(0,(s.wealth||0)+income+sales-upkeep);
if(s.wealth>30000)s.wealth-=(s.wealth-30000)*0.06; // 供奉/山門維護，財富不無限膨脹
s.wealth=Math.max(0,s.wealth);
}
marketYear(){
const m=this.market;
m.shock*=0.90; // 戰爭/獸潮衝擊逐年平復
const inv=this.inventoryTotals();
const discTotal=this.sects.reduce((sum,s)=>sum+s.disciples,0)||1;
const supply=(inv.pills+inv.artifacts*2)/discTotal; // 人均丹藥法寶供給
const sectPower=this.sects.reduce((sum,s)=>sum+this.sectStrength(s),0);
const target=40+Math.min(34,sectPower*0.35)+this.qi*18+this.dynasty.prosperity*15
+Math.min(30,supply*90)-m.shock;
m.prosperity=Math.max(25,Math.min(230,m.prosperity+(target-m.prosperity)*0.045+(this.rng()-0.5)*2.4));
// 各州貨價供需結算（不耗 RNG）；priceIndex 改為舊目標與八貨均價混合，避免雙重計價
const avgGoods=this.economyYear();
const legacyTarget=Math.max(0.6,Math.min(1.9,1.28-supply*0.7+(m.prosperity-100)/320));
const priceTarget=Math.max(0.6,Math.min(1.9,
  legacyTarget*0.72+Math.max(0.6,Math.min(1.9,avgGoods))*0.28));
m.priceIndex+=(priceTarget-m.priceIndex)*0.08;
this.stats.prosperityMin=Math.min(this.stats.prosperityMin,m.prosperity);
this.stats.prosperityMax=Math.max(this.stats.prosperityMax,m.prosperity);
if(this.sects.length>=2&&this.chance(0.025))this.holdMarketFair();
}
holdMarketFair(){ // 坊市大集：交易丹藥法寶、化解小怨、或結貿易之盟
this.stats.marketFairs++;
this.market.prosperity=Math.min(230,this.market.prosperity+5);
let volume=0;
for(const s of this.sects){
const sellP=Math.min(s.pills||0,this.ri(0,14)),sellA=Math.min(s.artifacts||0,this.ri(0,5));
s.pills-=sellP;s.artifacts-=sellA;
const gain=sellP*0.9*this.sectPriceFactor(s,'pills')
+sellA*2.4*this.sectPriceFactor(s,'artifacts'); // 依各宗山門州貨價結算
s.wealth=(s.wealth||0)+gain;volume+=gain;
}
this.stats.marketVolume+=volume;
const a=this.pick(this.sects),b=this.pick(this.sects);
let extra='';
if(a!==b){
const g=this.grudges.find(x=>!x.blood&&
((x.holderSectId===a.id&&x.targetSectId===b.id)||(x.holderSectId===b.id&&x.targetSectId===a.id)));
if(g){g.intensity=Math.max(0,g.intensity-14);extra='，【'+a.name+'】與【'+b.name+'】藉貿易往來，宿怨稍解';}
else if(this.chance(0.35)&&this.formAlliance(a,b,'坊市貿易往來'))extra='，【'+a.name+'】與【'+b.name+'】結貿易之盟';
}
this.log(`坊市大集開市，各宗交易丹藥法寶，靈石流通 ${Math.round(volume)} 枚，坊市繁榮度升至 ${Math.round(this.market.prosperity)}${extra}。`,'good');
}
holdAuction(){ // 拍賣會：壓軸功法/丹藥/法寶由富宗競得，實際增減庫存與財富
this.stats.auctions++;
const hostVillage=this.pick(this.villages),host=hostVillage.name;
const roll=this.rng();
const lot=roll<0.55?'technique':roll<0.8?'pills':'artifacts';
const grade=lot==='technique'?this.rollTechniqueGrade('auction'):0;
const base=lot==='technique'?[0,120,380,950,2600,7500][grade]
:lot==='pills'?this.ri(150,420):this.ri(220,650);
// 丹藥/法寶拍品依主辦地所在州貨價（夾界）；功法玉簡仍隨天下物價指數
const hostReg=this.regionAt(hostVillage.x,hostVillage.y);
const lotFactor=lot==='technique'?this.market.priceIndex
:Math.max(0.65,Math.min(1.65,
  Math.sqrt((hostReg?this.goodPrice(hostReg.id,lot):1)*this.market.priceIndex)));
const price=Math.round(base*lotFactor*(0.85+this.rng()*0.55));
const lotName=lot==='technique'?`${TECHNIQUE_GRADES[grade].name}功法玉簡`
:lot==='pills'?'整爐結金丹與元嬰丹':'極品靈器與古寶殘片';
const bidders=this.sects.filter(s=>(s.wealth||0)>price*0.55);
this.market.prosperity=Math.min(230,this.market.prosperity+3);
if(!bidders.length){ // 無宗門出得起價：散修撿漏得機緣
const pool=this.livingCultivators().filter(a=>a.realm>=2);
if(pool.length){
const a=this.pick(pool);
if(lot==='technique')this.gainPersonalTechnique(a,grade,'拍賣會撿漏');
else a.progress+=0.5;
this.log(host+'坊市拍賣會壓軸【'+lotName+'】無宗門競得，竟被散修 '+a.name+' 低價撿漏，傳為佳話。','good');
}
return;
}
const winner=bidders.sort((x,y)=>(Math.sqrt(y.wealth||0)*this.rng())-(Math.sqrt(x.wealth||0)*this.rng()))[0];
const paid=Math.min(winner.wealth||0,price);
winner.wealth-=paid;this.stats.marketVolume+=paid;
let gained='';
if(lot==='technique'){
gained=this.gainTechnique(winner,grade,'拍賣會',{log:grade<3})
?`，藏經閣再添《${this.coreTechnique(winner).name}》底蘊`:'，玉簡轉手售予坊市';
}else if(lot==='pills'){
const got=this.ri(18,45);winner.pills=(winner.pills||0)+got;gained=`，丹藥庫存 +${got}`;
}else{
const got=this.ri(6,16);winner.artifacts=(winner.artifacts||0)+got;gained=`，法寶庫存 +${got}`;
}
this.log(host+'坊市拍賣會落槌：【'+winner.name+'】以 '+Math.round(paid).toLocaleString()+' 靈石競得壓軸【'+lotName+'】'+gained+'。',
grade>=4?'major':'good');
}


  resourceObjectiveScore(t){
    if(!t)return 0;
    let score=(t.veinGrade||0)*11+((t.veinQi||0)/6);
    if(t.resource==='dragonVein')score+=95;
    else if(t.resource==='paradise')score+=62+(t.caveLevel||0)*9;
    else if(t.resource==='spiritMine')score+=38;
    else if(t.resource==='spring')score+=16;
    return score;
  }
  bestResourceObjective(sect){
    let best=null,bestScore=0;
    if(sect&&sect.territory)for(const idx of sect.territory){
      const t=this.tiles[idx],score=this.resourceObjectiveScore(t);
      if(score>bestScore){bestScore=score;best=t;}
    }
    return bestScore>=42?{tile:best,score:bestScore}:null;
  }
  pickResourceWar(){
    const candidates=[];
    for(const defender of this.sects){
      const obj=this.bestResourceObjective(defender);
      if(!obj)continue;
      for(const attacker of this.sects){
        if(attacker===defender||this.allianceBetween(attacker.id,defender.id))continue;
        const dist=Math.hypot(attacker.x-defender.x,attacker.y-defender.y);
        if(dist>52)continue;
        const ratio=this.sectStrength(attacker)/Math.max(1,this.sectStrength(defender));
        if(ratio<0.48)continue;
        const need=Math.max(0,(defender.veinScore||0)-(attacker.veinScore||0));
        const desire=obj.score+need*1.4+(attacker.evil?18:0)
          +((defender.rank||0)>=2&&obj.tile.veinGrade>=5?26:0)-dist*0.55;
        candidates.push({attacker,defender,tile:obj.tile,score:obj.score,desire});
      }
    }
    if(!candidates.length)return null;
    candidates.sort((x,y)=>y.desire-x.desire);
    return this.pick(candidates.slice(0,Math.min(8,candidates.length)));
  }
  basinInResourceWar(attacker,defender,winner,tile){
    const owner=this.basinOwner();if(!owner||!tile)return;
    const involved=owner.sectId===attacker.id||owner.sectId===defender.id;
    const near=Math.hypot(owner.x-tile.x,owner.y-tile.y)<=18;
    if(!involved&&!(near&&this.chance(0.45)))return;
    const objName=tile.resource?RESOURCES[tile.resource].name:VEIN_GRADES[tile.veinGrade].name;
    if(involved&&owner.sectId===winner.id){
      const got=this.ri(4,14);
      this.basin.stones=Math.min(100,this.basin.stones+got);
      owner.progress=Math.min(1.05,owner.progress+0.10);
      this.basinNote(owner,`捲入${objName}資源戰並隨宗門獲勝，仙盆靈石 +${got}。`);
    }else if(involved){
      const lost=Math.min(this.basin.stones,this.ri(3,12));
      this.basin.stones-=lost;
      if(this.chance(0.35))owner.injuredUntil=Math.max(owner.injuredUntil||0,this.year+this.ri(1,3));
      this.basinNote(owner,`捲入${objName}資源戰，宗門敗退，仙盆靈石 -${lost}。`,'bad');
    }else{
      const got=this.ri(3,10);
      this.basin.stones=Math.min(100,this.basin.stones+got);
      this.addKarma(owner,0,6); // 趁亂奪寶，結小惡業；後續寶光奪寶仍走既有 basinYear
      this.basinNote(owner,`趁${objName}資源戰混亂奪寶，仙盆靈石 +${got}。`);
    }
  }
  resolveResourceWar(attacker,defender,winner,loser,tile,spoils){
    if(!tile)return;
    const objName=tile.resource?RESOURCES[tile.resource].name:VEIN_GRADES[tile.veinGrade||1].name;
    const isDragon=tile.resource==='dragonVein'||tile.veinGrade>=5;
    const isCave=tile.resource==='paradise';
    this.stats.resourceWars=(this.stats.resourceWars||0)+1;
    if(isDragon)this.stats.dragonWars=(this.stats.dragonWars||0)+1;
    if(winner===attacker){
      this.stats.resourceWarWins=(this.stats.resourceWarWins||0)+1;
      const idx=tile.y*W+tile.x;
      defender.territory.delete(idx);attacker.territory.add(idx);tile.sectId=attacker.id;
      if(isDragon)this.stats.dragonTransfers=(this.stats.dragonTransfers||0)+1;
      if(isCave){
        this.stats.caveCaptured=(this.stats.caveCaptured||0)+1;
        tile.caveLevel=Math.max(0,(tile.caveLevel||0)-1); // 攻破掠奪，洞天受損易主
        this.damageBuildings(defender,this.ri(1,2),'洞天攻破');
        const lootPills=Math.min(defender.pills||0,this.ri(5,20));
        defender.pills-=lootPills;attacker.pills=(attacker.pills||0)+lootPills;
      }
      tile.veinQi=Math.max(0,(tile.veinQi||0)-this.ri(6,16)); // 戰火損耗靈脈
      this.addKarma(attacker,0,isDragon?42:isCave?30:20); // 掠奪靈脈洞天，惡業深重
      if(attacker.strongest&&attacker.strongest.alive)this.addKarma(attacker.strongest,0,12);
      this.addGrudge({sectId:defender.id},{sectId:attacker.id},isDragon?58:42,
        `${objName}遭【${attacker.name}】奪取`,isDragon);
      this.log(`${isDragon?'🐉 龍脈易主':isCave?'✦ 洞天易主':'⛏ 資源易主'}！【${attacker.name}】攻下【${defender.name}】${objName}（${VEIN_GRADES[tile.veinGrade||1].name}，靈氣${Math.round(tile.veinQi)}），戰後分配歸【${attacker.name}】經營，【${defender.name}】含恨結仇。`,'major');
    }else{
      const reparations=Math.min(attacker.wealth||0,Math.round(180+this.resourceObjectiveScore(tile)*4));
      attacker.wealth-=reparations;defender.wealth=(defender.wealth||0)+reparations;
      tile.veinQi=Math.max(0,(tile.veinQi||0)-this.ri(2,7));
      if(!defender.evil)this.addKarma(defender,isDragon?24:16,0); // 守護靈脈洞天，積善業
      this.addKarma(attacker,0,10);
      this.log(`🛡【${defender.name}】守住${objName}，擊退【${attacker.name}】進犯，獲賠靈石 ${reparations.toLocaleString()} 枚，山門聲望大振。`,'major');
    }
    this.basinInResourceWar(attacker,defender,winner,tile);
    this.refreshSectVein(attacker);this.refreshSectVein(defender);
  }

 sectYear(){
    this._sectMap=new Map(this.sects.map(s=>[s.id,s]));
    const bySect={};
    for(const a of this.agents)if(a.alive&&a.sectId)(bySect[a.sectId]=bySect[a.sectId]||[]).push(a);
    for(const s of this.sects){
      const members=bySect[s.id]||[];
      s.members=members.length;
      // 單趟聚合（效能）：聲望/最高境界/職業/最強者/前三精英/天驕分
      let prestige=0,peak=0,prof=0,alch=0,forg=0,arrM=0,elite=0,prodigy=0;
      const top=[0,0,0];let strongest=null;
      for(const a of members){
        const rr=a.realm*a.realm;prestige+=rr;
        if(a.realm>peak)peak=a.realm;
        if(a.profession){prof++;if(a.profession==='煉丹師')alch++;else if(a.profession==='煉器師')forg++;else if(a.profession==='陣法師')arrM++;}
        if(!strongest||a.realm>strongest.realm||(a.realm===strongest.realm&&a.progress>strongest.progress))strongest=a;
        if(rr>top[0]){top[2]=top[1];top[1]=top[0];top[0]=rr}
        else if(rr>top[1]){top[2]=top[1];top[1]=rr}
        else if(rr>top[2])top[2]=rr;
        if(a.realm>=2)prodigy+=Math.min(6,a.realm/Math.max(20,a.age)*60);
      }
      s.prestige=prestige;s.peakRealm=peak;s.professions=prof;
      s.alchemists=alch;s.forgers=forg;s.arrayMasters=arrM;s.strongest=strongest;
      s.eliteScore=top[0]+top[1]+top[2]+prodigy; // 大比戰力
      s.fame=(s.fame||0)*0.98; // 大比聲望逐年淡忘
    }
    // 聚合弟子依宗門實力分配（其餘為散修）
    const poolTotal=this.pool[1]+this.pool[2];
    const weights=this.sects.map(s=>(Math.max(1,s.prestige)+s.territory.size*2+Math.min(150,(s.wealth||0)*0.012))
       *(1-(s.moraleShock||0))*(1+this.karmaFactor(s)*0.10)*(1+(s.rank||0)*0.08)
       *(1+(s.veinBonus||0)*0.9+this.buildingTotal(s)*0.006) // 靈脈洞天吸引弟子投靠
       *(0.85+((s.cohesion===undefined?55:s.cohesion)/100)*0.3)); // 富宗/功德/品階/凝聚力招收更廣
    const wSum=weights.reduce((a,b)=>a+b,0)||1;
    this.sects.forEach((s,i)=>{s.disciples=s.members+Math.round(poolTotal*0.72*weights[i]/wSum)});
    for(const s of this.sects)if(s.moraleShock)s.moraleShock*=0.90; // 士氣震盪逐年平復
    for(const s of this.sects){this.expandSect(s);this.sectSupplyYear(s);this.sectEconomyYear(s);this.enclaveYear(s);this.sectTechniqueBonus(s);
if(s.peakRealm<=3&&s.techniques&&s.techniques.length>1&&this.chance(0.015)){ // 衰弱宗門功法漸失傳
const lowest=s.techniques.reduce((lo,t)=>t.grade<lo.grade?t:lo,s.techniques[0]);
s.techniques.splice(s.techniques.indexOf(lowest),1);this.stats.techniquesLost++;
if(lowest.grade>=3)this.log('【'+s.name+'】日漸衰弱，《'+lowest.name+'》傳承斷絕，就此失傳。','bad');
}}
    // 全天下供給加成（依弟子數加權，供聚合弟子池使用，上限 0.15）
    const discTotal=this.sects.reduce((sum,s)=>sum+s.disciples,0);
    this.supplyBonus=discTotal?Math.min(0.15,
this.sects.reduce((sum,s)=>sum+(s.pillBonus+s.artifactBonus*0.5)*s.disciples,0)/discTotal):0;
this.techniquePoolBonus=discTotal?Math.min(0.05,
this.sects.reduce((sum,s)=>sum+(s.techniqueBonus||0)*s.disciples,0)/discTotal*0.35):0;
    this.sects=this.sects.filter(s=>{
      if(s.members===0){this.loseSectTechniques(s,s.destroyedBy?'遭滅門':'傳承斷絕');
for(const idx of s.territory)this.tiles[idx].sectId=null;
        this.alliances=this.alliances.filter(al=>al.a!==s.id&&al.b!==s.id);
        this.grudges=this.grudges.filter(g=>g.holderSectId!==s.id&&g.targetSectId!==s.id); // 已滅宗門恩怨隨山門消散（倖存者個人血仇另計）
        this.log(s.destroyedBy
          ?`【${s.name}】遭【${s.destroyedBy}】滅門，山門焚毀，倖存弟子遁走江湖，立誓復仇！`
          :`【${s.name}】傳承斷絕，領地重歸無主，消散於歲月長河。`,'major');return false}
      return true;
    });
    for(const s of this.sects)this.sectArrayYear(s); // 護宗大陣修建/維護/衰減
    this.updateSectRanks(); // 品階晉升/跌落/道統易主（遲滯+冷卻）
    // 正魔大戰 / 宗門戰爭
    if(this.sects.length>=2&&this.chance(Math.min(0.14,0.045*this.calamityMult('war')))){
      let a=this.pick(this.sects);let b=this.pick(this.sects);
      // 宿怨深重者優先開戰（結仇引發宗門戰/正魔大戰升級）
      let hotWar=false;
      const hot=this.grudges.filter(g=>g.holderSectId&&g.targetSectId&&g.intensity>=45
        &&!this.allianceBetween(g.holderSectId,g.targetSectId));
      if(hot.length&&this.chance(0.65)){
        const g=this.pick(hot);
        const ga=this.sectById(g.holderSectId),gb=this.sectById(g.targetSectId);
        if(ga&&gb){a=ga;b=gb;this.stats.warsTriggered++;hotWar=true;}
      }
      let rankChallenge=false;
      let resourceWar=null;
      if(!hotWar&&this.chance(0.52)){ /* 資源戰：為龍脈/洞天/礦脈宣戰，目標明確 */
        resourceWar=this.pickResourceWar();
        if(resourceWar){a=resourceWar.attacker;b=resourceWar.defender;
          if((b.rank||0)>=2&&resourceWar.tile.veinGrade>=5){
            rankChallenge=true;this.stats.rankChallenges=(this.stats.rankChallenges||0)+1;
          }
        }
      }
      if(!hotWar&&!resourceWar){ /* 高品階招忌：低品階聯手挑戰、魔道覬覦聖地/道統 */
        const high=this.sects.filter(s=>(s.rank||0)>=2);
        if(high.length&&this.chance(0.38)){
          const target=this.pick(high);
          const challengers=this.sects.filter(s=>s!==target&&!this.allianceBetween(s.id,target.id)
            &&((s.rank||0)<(target.rank||0)||s.evil!==target.evil));
          if(challengers.length){
            const evilCh=challengers.filter(s=>s.evil&&!target.evil);
            a=this.pick(evilCh.length&&this.chance(0.6)?evilCh:challengers);
            b=target;rankChallenge=true;
            this.stats.rankChallenges=(this.stats.rankChallenges||0)+1;
          }
        }
      }
      if(a!==b&&this.allianceBetween(a.id,b.id))b=null; // 同盟不開戰（背盟另為事件）
      if(a&&b&&a!==b){
        const righteousVsEvil=a.evil!==b.evil;
        const warObjective=resourceWar?resourceWar.tile
          :(()=>{const o=this.bestResourceObjective(b);return o&&this.chance(0.55)?o.tile:null;})();
        if(resourceWar){
          const t=resourceWar.tile;
          const objName=t.resource?RESOURCES[t.resource].name:VEIN_GRADES[t.veinGrade].name;
          this.log(`⚔ 資源戰宣戰！【${a.name}】覬覦【${b.name}】${objName}（${VEIN_GRADES[t.veinGrade].name}，靈氣${Math.round(t.veinQi)}${t.resource==='paradise'?'，洞天開發Lv.'+(t.caveLevel||0):''}），傳檄天下，盟友助戰、勝者得靈脈經營權！`,'major');
        }
        this.log(rankChallenge
          ?`${a.evil&&!b.evil?'魔道覬覦':'道統爭奪'}！【${a.name}】挑戰${this.rankLabel(b)}【${b.name}】，欲奪其聲望與領地，血戰於${this.pick(this.villages).name}外。`
          :righteousVsEvil
          ?`正魔大戰爆發！【${a.name}】與【${b.name}】血戰於${this.pick(this.villages).name}外。`
          :`【${a.name}】與【${b.name}】為爭奪靈石礦脈開戰。`,'major');
        // 同時為雙方盟友者左右為難、保持中立，不兩邊出兵
        const aAllies=this.alliesOf(a.id).filter(s=>s.id!==b.id&&!this.allianceBetween(s.id,b.id));
        const bAllies=this.alliesOf(b.id).filter(s=>s.id!==a.id&&!this.allianceBetween(s.id,a.id));
        const allyBonus=(s,allies)=>allies.reduce((sum,al)=>sum+this.sectStrength(al)*0.35,0);
        let coalitionBonus=0;
        if(rankChallenge){ // 低品階宗門聯手挑戰高品階（非雙方盟友者助陣挑戰方）
          const coalition=this.sects.filter(s=>s!==a&&s!==b&&(s.rank||0)<(b.rank||0)
            &&!this.allianceBetween(s.id,b.id)&&!this.allianceBetween(s.id,a.id))
            .sort((x,y)=>this.sectStrength(y)-this.sectStrength(x)).slice(0,2);
          coalitionBonus=coalition.reduce((sum,s)=>sum+this.sectStrength(s)*0.18,0);
          if(coalition.length)this.log(`低品階宗門聯手！${coalition.map(s=>'【'+s.name+'】').join('')}助【${a.name}】挑戰${this.rankLabel(b)}【${b.name}】。`,'major');
        }
        if(aAllies.length)this.log(`【${a.name}】盟友${aAllies.map(s=>'【'+s.name+'】').join('')}依約出兵相助！`,'major');
        if(bAllies.length)this.log(`【${b.name}】盟友${bAllies.map(s=>'【'+s.name+'】').join('')}依約出兵相助！`,'major');
        const aPower=this.sectStrength(a)+allyBonus(a,aAllies)+coalitionBonus; // 攻方：實力（含品階）+盟友+聯手
        const bPower=this.sectDefensePower(b)+allyBonus(b,bAllies); // 守方另享護宗大陣加成
        const winner=aPower>=bPower?a:b;
        const loser=winner===a?b:a;
        const spoilCount=loser===b?Math.max(1,this.ri(3,10)-Math.floor((b.arrayLevel||0)/2)):this.ri(3,10); // 守方大陣護住核心領地，戰利品減少
        // 割地只取接壤連通塊；資源目標則取據點塊。無接壤不製造遠方飛地，改掠奪靈石
        const spoils=this.transferTerritoryBlock(winner,loser,spoilCount,
          winner===a?warObjective:null);
        if(spoils.length<spoilCount){
          const plunder=Math.min(loser.wealth||0,(spoilCount-spoils.length)*90);
          loser.wealth-=plunder;winner.wealth=(winner.wealth||0)+plunder;
          this.stats.plunderInsteadOfAnnex=(this.stats.plunderInsteadOfAnnex||0)+1;
        }
        if(warObjective)this.resolveResourceWar(a,b,winner,loser,warObjective,spoils);
        else{ // 一般宗門戰偶然奪得龍脈/洞天，亦記錄易主
          for(const idx of spoils){const t=this.tiles[idx];
            if(t.resource==='dragonVein'){this.stats.dragonTransfers=(this.stats.dragonTransfers||0)+1;
              this.log(`🐉【${winner.name}】戰中奪得龍脈，龍氣易主，天下側目！`,'major');}
            if(t.resource==='paradise'){this.stats.caveCaptured=(this.stats.caveCaptured||0)+1;
              t.caveLevel=Math.max(0,(t.caveLevel||0)-1);}
          }
        }
        this.refreshSectVein(winner);this.refreshSectVein(loser);
        this.maxTerritory=Math.max(this.maxTerritory,winner.territory.size);
        if(spoils.length)this.log(`【${winner.name}】大勝，奪取【${loser.name}】${spoils.length} 格領地與資源。`,'major');
this.damageArray(loser,Math.min(2.0,0.7+Math.abs(aPower-bPower)*0.035),'宗門大戰'); // 大敗者護宗大陣受損
this.damageArray(winner,0.2,'宗門大戰');
if(rankChallenge&&winner===a)this.addKarma(a,0,22); // 道統爭奪殺戮，挑戰得手者結惡業
if(rankChallenge&&winner===b&&!b.evil)this.addKarma(b,14,0); // 聖地/道統守土護道，積善業
this.addKarma(winner,0,winner.evil?18:8); // 宗門戰掠地，勝者結惡業（正道亦然，較輕）
if(loser.evil&&!winner.evil)this.addKarma(winner,12,0); // 伐魔有功，善業相抵
this.market.shock=Math.min(60,this.market.shock+8); // 戰亂衝擊坊市
this.addRegionShock(a.x,a.y,16,'war');this.addRegionShock(b.x,b.y,16,'war'); // 兩宗所在州貨價受戰亂推高
winner.cohesion=Math.min(100,(winner.cohesion===undefined?55:winner.cohesion)+2); // 勝者凝聚力上升
loser.cohesion=Math.max(0,(loser.cohesion===undefined?55:loser.cohesion)-4);
loser.internalTension=Math.min(100,(loser.internalTension||0)+8); // 敗者內部問責，張力上升
const warLoot=Math.min(loser.wealth||0,Math.round((loser.wealth||0)*0.12)+this.ri(0,200));
loser.wealth-=warLoot;winner.wealth=(winner.wealth||0)+warLoot;
if(warLoot>50)this.log('【'+winner.name+'】掠得【'+loser.name+'】靈石 '+warLoot.toLocaleString()+' 枚，坊市物價為之波動。','bad');
if(loser.techniques&&loser.techniques.length&&this.chance(0.15)){
const seized=this.pick(loser.techniques);
loser.techniques.splice(loser.techniques.indexOf(seized),1);
this.sectTechniqueBonus(loser);
if(this.gainTechnique(winner,seized.grade,'戰利品',{name:seized.name,quiet:true}))
this.log('【'+winner.name+'】自【'+loser.name+'】藏經閣奪得《'+seized.name+'》（'+TECHNIQUE_GRADES[seized.grade].name+'）！','major');
}else if(loser.techniques&&loser.techniques.length>1&&this.chance(0.12)){ // 戰火焚毀藏經閣
const burned=this.pick(loser.techniques);
loser.techniques.splice(loser.techniques.indexOf(burned),1);
this.stats.techniquesLost++;this.sectTechniqueBonus(loser);
this.log('戰火波及藏經閣，《'+burned.name+'》焚毀失傳。','bad');
}
        for(const s of [a,b]){
          const foe=s===a?b:a;
          for(const m of this.agents.filter(p=>p.alive&&p.sectId===s.id)){
            if(this.chance(s===b?0.045*(1-Math.min(0.45,(b.arrayLevel||0)*0.05)):0.045)){ // 守方弟子受護宗大陣庇護，傷亡減少
              const killer=foe.strongest&&foe.strongest.alive?foe.strongest:null;
              this.kill(m,`隕落於與【${foe.name}】的宗門大戰${killer?'，死於'+killer.name+'之手':''}`,
                m.realm>=4,{cat:'war',killer});
              if(killer)this.onViolentDeath(m,killer,'宗門大戰');
            }
          }
        }
        // 滅門：敗者元氣大傷且實力懸殊
        const loserAlive=this.agents.filter(p=>p.alive&&p.sectId===loser.id);
        const destroyThreat=(loserAlive.length<=2||loser.territory.size<40)&&this.sectStrength(winner)>this.sectStrength(loser)*1.6;
        if(destroyThreat&&(loser.arrayLevel||0)>=2.5){
          this.damageArray(loser,2.2,'滅門之戰');
          this.log(`【${winner.name}】欲滅【${loser.name}】滿門，卻被其護宗大陣死死擋住，攻山三日不下，只得退兵——大陣護住了山門香火！`,'major');
        }else if(destroyThreat&&this.chance(0.30)){
           loser.destroyedBy=winner.name;this.stats.sectsDestroyed++;
this.addKarma(winner,0,80); // 滅門之禍，宗門共業極重
if(winner.strongest&&winner.strongest.alive)this.addKarma(winner.strongest,0,36);
          for(const m of loserAlive){
            this.leaveSect(m,'宗門滅門');m.avengerOf=loser.name;
            this.addGrudge(m,{sectId:winner.id},85,`宗門【${loser.name}】遭【${winner.name}】滅門`,true);
          }
          this.log(`滅門之禍！【${winner.name}】攻破【${loser.name}】山門，倖存者淪為復仇散修，血仇就此結下。`,'major');
        }
      }
    }
  }

  /* 宗門大比：每 50 年，依精英戰力/天驕/最強者排名，勝者得聲望、獎勵與小塊領地 */
  holdTournament(){
    const contenders=this.sects.filter(s=>s.members>0);
    if(contenders.length<2)return;
    const scored=contenders.map(s=>({sect:s,
      score:(s.eliteScore||0)+s.peakRealm*8+Math.log10(s.disciples+10)*6+(s.rank||0)*3
+Math.min(10,(s.artifacts||0)*0.05)+this.alliesOf(s.id).length*3
+Math.min(9,Math.log10((s.wealth||0)+10)*2.2)+(s.guardianTier||0)*3.5
+(s.techniqueBonus||0)*22+(((s.buildings&&s.buildings.arena)||0)*2.4)
+(((s.cohesion===undefined?55:s.cohesion)-50)*0.08) // 演武場弟子戰力
+(this.rng()-0.5)*36})) // 臨場發揮＋盟友/財富/護宗靈獸/功法/凝聚力助陣
      .sort((a,b)=>b.score-a.score);
    const fameGain=[30,15,8];
    scored.slice(0,3).forEach((r,i)=>{r.sect.fame=(r.sect.fame||0)+fameGain[i]*(1+(r.sect.rank||0)*0.15)}); // 高品階大比聲望更盛
    const winner=scored[0].sect;
    const last=[...scored].reverse().map(r=>r.sect)
      .find(s=>s!==winner&&!this.allianceBetween(winner.id,s.id))||winner; // 大比領地不取自盟友
     winner.tournamentWins=(winner.tournamentWins||0)+1;
    winner.cohesion=Math.min(100,(winner.cohesion===undefined?55:winner.cohesion)+3); // 魁首凝聚力大振
for(const r of scored.slice(0,3))this.addKarma(r.sect,this.ri(4,10),0); // 大比點到為止，勝者亦積善業
    winner.pills=(winner.pills||0)+25; winner.artifacts=(winner.artifacts||0)+8;
winner.wealth=(winner.wealth||0)+Math.round(420*this.market.priceIndex); // 坊市贊助靈石
    this.stats.tournaments++;
    this.lastTournament={year:this.year,results:scored.slice(0,5).map(r=>({
      name:r.sect.name,score:Math.round(r.score),
      strongest:r.sect.strongest?r.sect.strongest.name:null,peakRealm:r.sect.peakRealm}))};
    const podium=scored.slice(0,3).map((r,i)=>`${['魁首','次席','第三'][i]}【${r.sect.name}】`).join('、');
    this.log(`宗門大比（第 ${this.stats.tournaments} 屆）落幕：${podium}。魁首得丹藥法寶獎勵，聲望大振！`,'major');
    // 勝者自末席宗門取得一小塊領地（末席領地過小則免）
    // 大比相識：各宗天驕於擂台惺惺相惜，結為道侶
    if(this.chance(0.55)){
      const singles=this.agents.filter(a=>a.alive&&a.realm>=2&&!a.partnerId&&!a.heartSealed&&a.sectId);
      if(singles.length>=2){
        const x=this.pick(singles);
        const ys=singles.filter(a=>a.id!==x.id&&a.sectId!==x.sectId&&Math.abs(a.realm-x.realm)<=2);
        if(ys.length)this.formPartner(x,this.pick(ys),'宗門大比相識');
      }
    }
    if(last!==winner&&last.territory.size>30){
      const spoils=this.transferTerritoryBlock(winner,last,this.ri(2,5),null);
      if(spoils.length)this.log(`【${winner.name}】依大比之約，自【${last.name}】取得接壤領地 ${spoils.length} 格。`,'good');
      else{const comp=Math.min(last.wealth||0,320);last.wealth-=comp;
        winner.wealth=(winner.wealth||0)+comp;
        this.stats.plunderInsteadOfAnnex=(this.stats.plunderInsteadOfAnnex||0)+1;
        this.log(`【${winner.name}】與【${last.name}】領地不接壤，大比之約改以 ${comp} 靈石折抵，不割遠方飛地。`,'good');}
    }
  }

  /* 氣運之子：極稀有主角型人物，同時代最多 2 人；450 年無人降生則天道保底 */
  chosenYear(){
    let alive=0;for(const a of this.agents)if(a.alive&&a.chosen&&++alive>=2)break;
    if(alive>=2||this.year<20)return;
    const p=alive===0?0.0025:0.0008;
    if(!this.chance(p)&&this.year-this.lastChosenYear<450)return;
    const v=this.pick(this.villages);
    const a=this.makeMortal(v,this.ri(5,11));
    a.chosen=true;a.bornYear=this.year-a.age;a.luck=1.8;
    a.root=this.chance(0.3)
      ?{grade:'混沌靈根',element:'混沌',mult:4.2,label:'混沌靈根'}
      :{grade:'天靈根',element:this.pickWeightedElement(ROOT_ELEMENTS,
          (this.regions&&this.regions[a.regionId])?this.regions[a.regionId].rootWeights:{}),
        mult:2.7,label:'天靈根'};
    a.body=this.pick(SPECIAL_BODIES);
    a.pendingAwaken=true; // 幼年即覺醒（mortalYear 處理，保留預設靈根/體質）
    this.agents.push(a);
    this.lastChosenYear=this.year;this.stats.chosenBorn++;
    this.log(`天生異象，紫氣東來！氣運之子 ${a.name} 降生於${v.name}，身具${a.body.name}，天命所歸。`,'major');
  }
  livingChosen(){return this.agents.filter(a=>a.alive&&a.chosen)}

  worldEvents(){
    const r=this.rng();
    if(r<0.030){ // 秘境開啟
      const spots=this.tiles.filter(t=>t.resource==='secret');
      if(spots.length){
        const t=this.pick(spots);
        this.log(`秘境開啟！${TERRAINS[t.type].name}上空出現空間裂縫，各路修士蜂擁而至。`,'major');
        this.exploreSecretRealm(this.ri(8,14));
      }
    }else if(r<0.042){ // 獸潮（妖王在世時多由其統御，有冷卻與損失上限）
const wildKings=this.demonKings.filter(k=>k.alive&&k.state==='wild');
this.leadBeastTide(wildKings.length&&this.chance(0.65)?this.pick(wildKings):null);
}else if(r<0.062){ // 坊市拍賣會：功法/丹藥/法寶競拍，財富與庫存實增減
this.holdAuction();
    }else if(r<0.074){ // 靈氣潮汐異動
      const up=this.chance(0.55);
      this.qi=Math.max(0.45,Math.min(2.1,this.qi+(up?0.22:-0.18)));
      this.log(up?'靈氣潮汐上漲，天地靈氣愈發濃郁，覺醒靈根者大增。':'靈氣退潮，修真界進入寒冬，突破愈發艱難。',up?'good':'bad');
    }else if(r<0.078){ // 靈脈枯竭 / 新生
      const resTiles=this.tiles.filter(t=>t.resource);
      if(resTiles.length&&this.chance(0.5)){
        const t=this.pick(resTiles);const old=RESOURCES[t.resource].name;t.resource=null;
        t.caveLevel=0;if(t.type!=='spiritMt'){t.veinGrade=0;t.veinQi=0;t.veinExhausted=false;}
        else{t.veinGrade=Math.min(t.veinGrade||1,2);t.veinQi=Math.min(t.veinQi||0,35);}
        this.log(`${old}靈氣耗盡，化為凡土。`,'bad');
      }else{
        const t=this.pick(this.landTiles());
        if(t&&!t.resource){t.resource=this.pick(['spiritMine','spring','herb','paradise']);
          t.veinGrade=this.veinGradeForTile(t);t.veinQi=t.veinGrade?this.ri(70,98):0;
          t.veinExhausted=false;t.caveLevel=0;
          this.log(`地底靈脈湧動，${TERRAINS[t.type].name}新生成【${RESOURCES[t.resource].name}】${t.veinGrade?'（'+VEIN_GRADES[t.veinGrade].name+'）':''}！`,'good');}
      }
    }else if(r<0.082){ // 天材地寶出世
      this.log(`${this.pick(['九葉靈芝','萬年參王','菩提子','悟道茶樹','蟠桃','人參果','玄天仙藤'])}出世，異香飄百里，引來群修爭奪！`,'major');
this.secretRealmRewards(3);
if(this.sects.length&&this.chance(0.5)) // 天材地寶旁古修遺跡，藏有傳承功法
this.gainTechnique(this.pick(this.sects),this.rollTechniqueGrade('ruin'),'古修遺跡');
    }
  }
  /* 秘境探索：修士入內，有人隕落、有人得機緣/法寶/丹藥，影響人數與宗門庫存 */
  exploreSecretRealm(n){
    const pool=this.livingCultivators().filter(a=>!this.isSecluded(a)); // 閉關者不入秘境
    if(!pool.length)return;
    this.stats.secretRuns++;this.lastSecretYear=this.year;
    const entrants=[];
    const seen=new Set();
    for(let i=0;i<n*3&&entrants.length<Math.min(n,pool.length);i++){
      const a=this.pick(pool);
      if(!seen.has(a.id)){seen.add(a.id);entrants.push(a)}
    }
    let deaths=0,fortunes=0,artifacts=0,pills=0,techsFound=0;
    for(const a of entrants){
      this.stats.secretEntrants++;
       const deathP=(a.chosen?0.02:Math.max(0.03,0.15-a.realm*0.012-(a.luck-1)*0.03))*(1-0.25*this.karmaFactor(a)); // 功德護身，業障招禍
      if(this.chance(deathP)){
        deaths++;this.stats.secretDeaths++;
        this.kill(a,'隕落於秘境探索，屍骨無存',a.realm>=3,{cat:'secret'});
        continue;
      }
      fortunes++;this.stats.secretFortunes++;
      a.progress+=0.35+this.rng()*0.5;
      a.luck=Math.min(2.6,a.luck+0.06);
      const sect=a.sectId?this.sectById(a.sectId):null;
      if(this.chance(a.chosen?0.65:0.28)){ // 獲法寶：入宗門庫存，散修則自用精進
        const got=this.ri(1,3);artifacts+=got;this.stats.secretArtifacts+=got;
        if(sect)sect.artifacts=(sect.artifacts||0)+got;else a.progress+=0.25;
        if(a.chosen||a.realm>=4)
          this.log(`${a.chosen?'氣運之子 ':''}${a.name} 於秘境深處奪得法寶 ${got} 件${sect?'，獻入【'+sect.name+'】寶庫':''}！`,'good');
      }
      if(this.chance(0.30)){ // 獲丹藥/靈藥
        const got=this.ri(2,6);pills+=got;this.stats.secretPills+=got;
        if(sect)sect.pills=(sect.pills||0)+got;else a.progress+=0.15;
      }
      if(this.chance(a.chosen?0.14:0.030)){ // 秘境傳承：功法玉簡入藏經閣/散修自修
let grade=this.rollTechniqueGrade('secret'),src='秘境探索',legacyName=null;
if(this.legacyPool.length&&this.chance(0.45)){const leg=this.legacyPool.shift();grade=leg.grade;legacyName=leg.name;src='遺落玉簡';}
const got=sect?this.gainTechnique(sect,grade,src,{name:legacyName}):this.gainPersonalTechnique(a,grade,src);
if(got)techsFound++;
}
if(this.chance(a.chosen?0.22:0.10)&&a.realm<REALMS.length-1)a.progress=1.01; // 機緣觸發突破
    }
    // 秘境內為寶物大打出手
    const aliveEntrants=entrants.filter(a=>a.alive&&a.realm>=2);
    // 秘境共患難：生死與共者結為道侶；已有道侶者感情大增
    if(aliveEntrants.length>=2&&this.chance(0.45)){
      const x=this.pick(aliveEntrants),y=this.pick(aliveEntrants);
      if(x.id!==y.id){
        if(!x.partnerId&&!y.partnerId&&!x.heartSealed&&!y.heartSealed&&Math.abs(x.realm-y.realm)<=2)
          this.formPartner(x,y,'秘境共患難');
        else if(x.partnerId===y.id){x.partnerBond=Math.min(100,(x.partnerBond||50)+10);y.partnerBond=x.partnerBond;
          this.log(`${x.name} 與道侶 ${y.name} 秘境共患難，感情愈深。`,'good');}
      }
    }
    if(aliveEntrants.length>=2&&this.chance(0.5)){
      const x=this.pick(aliveEntrants),y=this.pick(aliveEntrants);
      if(x.id!==y.id)this.fight(x,y,'秘境奪寶');
    }
    // 無名弟子亦有入秘境者：小幅影響聚合池（築基弟子隕落/得機緣結丹）
    const poolDeaths=Math.floor(Math.min(this.pool[2],this.ri(0,14)));
    const poolFortunes=Math.floor(Math.min(this.pool[2]-poolDeaths,this.ri(0,6)));
    this.pool[2]-=poolDeaths+poolFortunes; this.pool[3]+=poolFortunes;
    this.cumulative[3]+=poolFortunes;
    deaths+=poolDeaths;
    this.log(`秘境探索落幕：${entrants.length} 名修士入內，隕落 ${deaths} 人${poolDeaths?'（含無名弟子 '+poolDeaths+' 人）':''}，得機緣 ${fortunes} 人，帶出法寶 ${artifacts} 件、丹藥 ${pills} 枚${techsFound?'、功法玉簡 '+techsFound+' 部':''}。`,
      deaths>fortunes?'bad':'good');
  }
  /* 坊市/天材地寶等一般機緣（無隕落風險） */
  secretRealmRewards(n){
    const pool=this.livingCultivators();
    for(let i=0;i<n&&pool.length;i++){
      const a=this.pick(pool);
      a.progress+=0.35+this.rng()*0.5;
      a.luck=Math.min(2.4,a.luck+0.06);
      if(this.chance(0.10)&&a.realm<REALMS.length-1)a.progress=1.01;
    }
  }

  /* ============ 天道干預 ============ */
 interveneCost(action){ // 天道因果：懲惡/賞善皆省功德
const costs={rain:30,secret:50,chance:40,revival:80,tribulation:60};
let cost=costs[action];if(cost===undefined)return undefined;
if(action==='rain'){ // 萬民祈雨，香火鼎盛時天道垂憐，成本至多 -20%
const inc=(this.towns&&Number.isFinite(this.towns.avgIncense))?this.towns.avgIncense:0;
if(inc>55)cost=Math.max(18,Math.round(cost*(1-Math.min(0.2,(inc-55)*0.004))));
}else if(action==='tribulation'){
const worst=this.livingCultivators().reduce((m,a)=>Math.max(m,a.karmaBad||0),0);
if(worst>=80)cost=Math.max(15,Math.round(cost*(1-Math.min(0.6,(worst-80)/450))));
}else if(action==='chance'){
const best=this.agents.filter(a=>a.alive&&a.realm<=1)
.reduce((m,a)=>Math.max(m,this.karmaNet(a)),0);
if(best>=40)cost=Math.max(12,Math.round(cost*(1-Math.min(0.55,(best-40)/400))));
}
return cost;
}
intervene(action){
const cost=this.interveneCost(action);
    if(cost===undefined||this.merit<cost)return false;
    this.merit-=cost;
    if(action==='rain'){
      this.qi=Math.min(2.1,this.qi+0.3);
      let n=0;
      for(const a of this.agents)if(a.alive&&a.realm===0&&a.age>=5&&a.age<=35&&this.chance(0.10)){this.awaken(a);n++}
      this.log(`天道降下靈雨，甘霖遍灑大陸，${n} 名凡人當場覺醒靈根！`,'major');
      this.calamityIntervene('rain'); // 量劫預兆期：靈雨延緩爆發
    }else if(action==='secret'){
      this.log('天道開啟上古秘境，霞光萬道，機緣現世！','major');
      this.exploreSecretRealm(16);
}else if(action==='chance'){
const pool=this.agents.filter(a=>a.alive&&a.realm<=1&&a.age>=8)
.sort((x,y)=>this.karmaNet(y)-this.karmaNet(x));
if(pool.length){
const a=this.karmaNet(pool[0])>=40?pool[0]:this.pick(pool); // 善有善報：優先賜機緣予積善者
if(this.karmaNet(a)>=40)this.log(`天道垂青積善之人，機緣降臨 ${a.name}（善業${Math.round(a.karmaGood||0)}），善有善報！`,'major');
        if(a.realm===0)this.awaken(a,true);
        a.root={grade:'天靈根',element:'混沌',mult:3.4,label:'混沌天靈根'};
        if(!a.body)a.body=this.pick(SPECIAL_BODIES);
        a.luck=2.3;a.progress=0.9;
        this.log(`天道賜下機緣！${a.name} 獲上古傳承，靈根蛻變為混沌天靈根，身具${a.body.name}！`,'major');
      }
    }else if(action==='revival'){
      this.qi=Math.min(2.1,this.qi+0.55);this.qiTrend+=0.01;
      for(const t of this.tiles)if(t.type==='spiritMt')t.qiBoost=Math.min(1,(t.qiBoost||0)+0.4);
      this.log('靈氣復甦！大陸靈脈齊鳴，修真黃金大世降臨！','major');
      this.calamityIntervene('revival'); // 量劫預兆期：削弱/化解；進行中：提前平息
}else if(action==='tribulation'){
const byBad=this.livingCultivators().filter(a=>(a.karmaBad||0)>=60)
.sort((a,b)=>(b.karmaBad||0)-(a.karmaBad||0));
const pool=this.livingCultivators().sort((a,b)=>b.realm-a.realm||b.age-a.age);
const a=byBad.length?byBad[0]:pool[0]; // 惡業滔天者優先受天罰
if(a){
const evil=(a.karmaBad||0)>=80;
this.log(evil
?`天道降下九重雷劫，劈向惡業滔天的 ${a.name}（${REALMS[a.realm].name}，惡業${Math.round(a.karmaBad)}）！因果報應，天理昭彰！`
:`天道降下九重雷劫，劈向當世最強者 ${a.name}（${REALMS[a.realm].name}）！`,'major');
const killP=evil?Math.min(0.85,0.45+((a.karmaBad||0)-80)/420):0.45;
if(this.chance(killP)){
this.kill(a,evil?'惡貫滿盈，隕落於天道九重雷劫':'隕落於天道九重雷劫',true,{cat:'heaven'});
if(evil){this.merit=Math.min(200,this.merit+25);
this.log('天道誅惡，功德回饋，天下修士無不警醒：莫作惡，惡有惡報。','major');}
}else{a.progress+=0.6;a.luck=Math.min(2.6,a.luck+0.2);
a.karmaBad=Math.max(0,(a.karmaBad||0)*0.55); // 雷劫洗業，倖存者業障大減
this.log(`${a.name} 硬扛雷劫不死，業障被雷火洗去大半，肉身與道心皆受淬煉！`,'good');}
}
}
    return true;
  }

  /* ============ 飛升上界 ============ */
  /* 渡劫期（9）以上強者每年有機會引動飛升天劫：境界越高越易，
     渡劫期年機率僅 0.16%（2000 年累計渡劫者不過數人，飛升極稀有，
     且移出下界只削金字塔尖，不破壞分佈）。量劫期間天門不穩，機率降低。 */
  ascensionYear(){
    for(const a of [...this.agents]){
      if(!a.alive||a.realm<9)continue;
       let p=Math.min(0.08,0.0016*Math.pow(2,a.realm-9))*(1+0.55*this.karmaFactor(a)); // 功德圓滿飛升順，業障纏身天門難開
      if(a.chosen)p*=1.8;
      if(this.calamity.phase==='active')p*=0.6;
      if(!this.chance(p))continue;
       if(this.chance(Math.max(0.03,0.15-0.09*this.karmaFactor(a)))){ // 飛升劫失敗（善業減劫）：天門復閉，重傷閉關
        a.progress=Math.max(0,a.progress-0.5);
        a.bottleneck=Math.min(100,(a.bottleneck||0)+15);this.adjustDaoHeart(a,-3);
        a.luck=Math.max(0.4,a.luck-0.1);
        this.log(`${a.name}（${REALMS[a.realm].name}）引動飛升天劫，卻功虧一簣，天門復閉，重傷閉關。`,'major');
        continue;
      }
      this.ascendAgent(a);
    }
    // 上界仙人：偶爾降下仙緣/傳訊回饋原宗門，也可能在上界隕落傳回噩耗
    for(const im of this.ascended){
      if(!im.alive)continue;
      const yearsAbove=this.year-im.year;
      if(this.chance(0.0006+Math.min(0.001,yearsAbove/300000))){
        im.alive=false;im.diedYear=this.year;this.stats.ascendedFallen++;
        const sect=im.sectId?this.sectById(im.sectId):null;
        if(sect){sect.fame=Math.max(0,(sect.fame||0)-10);
          sect.moraleShock=Math.min(0.3,(sect.moraleShock||0)+0.15);}
        this.log(`上界傳來噩耗：飛升仙人 ${im.name}（第${im.year}年飛升）於上界爭鬥中隕落，${sect?'【'+sect.name+'】上下舉哀，魂燈殿長明燈熄。':'下界故人唏噓。'}`,'major');
        continue;
      }
      if(this.chance(0.006))this.ascensionBlessing(im);
      else if(this.chance(0.004)){ // 傳訊托夢
        const sect=im.sectId?this.sectById(im.sectId):null;
        if(sect){sect.fame=(sect.fame||0)+4;sect.moraleShock=0;}
        this.log(`上界傳訊：仙人 ${im.name} 托夢${sect?'【'+sect.name+'】掌門':'故人'}，指點修行關竅，${sect?'門下士氣大振':'聞者皆有所悟'}。`,'good');
      }
    }
  }
  ascendAgent(a){
    const sect=a.sectId?this.sectById(a.sectId):null;
    const entry={name:a.name,sect:sect?sect.name:'散修',sectId:a.sectId||null,
      realm:a.realm,year:this.year,age:a.age,chosen:!!a.chosen,
       alive:true,blessings:0,diedYear:null,karmaGood:Math.round(a.karmaGood||0),karmaBad:Math.round(a.karmaBad||0)};
    this.ascended.unshift(entry);
    if(this.ascended.length>80)this.ascended.length=80;
    this.stats.ascensions++;
    this.onMasterDeparture(a,'ascend',{}); // 師尊飛升：衣缽傳承、弟子繼承
    this.onLeaderDeparture(a,'飛升'); // 掌門飛升：繼承爭議/嫡傳繼位由內政裁決
    this.onFamilyAscension(a); // 道侶守候/封心、子女繼承
    this.releaseBasin(a,'飛升');
    a.alive=false;a.ascended=true;a.seclusionUntil=0;a.seclusionSince=0; // 飛升即出關
    const idx=this.agents.indexOf(a);
    if(idx>=0)this.agents.splice(idx,1); // 離開下界，不再佔具名名額（飛升榜留名）
    this.bounties=this.bounties.filter(b=>b.targetId!==a.id);
    if(a.chosen){
      this.chosenHistory.unshift({name:a.name,born:a.bornYear,died:this.year,peak:a.peak,cause:'飛升上界'});
      if(this.chosenHistory.length>12)this.chosenHistory.length=12;
    }
    if(sect){
      sect.fame=(sect.fame||0)+30; // 飛升榮耀，天下來賀
      sect.ascendedCount=(sect.ascendedCount||0)+1;
      sect.moraleShock=0.25; // 失去鎮宗強者青黃不接，招收暫減（sectYear 逐年平復）
      sect.wealth=(sect.wealth||0)+Math.round(600*this.market.priceIndex); // 各宗賀禮
      if(sect.strongest===a)sect.strongest=null; // 最強者/聲望/弟子分配下一年依新局重算
      this.gainTechnique(sect,a.realm>=11?5:4,'飛升傳承',{name:a.name+'飛仙經',quiet:true});
    }
    this.merit=Math.min(200,this.merit+15);
    this.log(`🌌 飛升上界！${sect?'【'+sect.name+'】':''}${a.name}（${REALMS[a.realm].name}，${a.age}歲）渡過飛升天劫，霞舉飛升，破空而去！${sect?'【'+sect.name+'】榮耀加身，卻失鎮宗強者，青黃不接。':'散修飛升，傳為千古佳話。'}`,'major');
    return entry;
  }
  ascensionBlessing(im){
    im.blessings++;this.stats.ascensionBlessings++;
    const sect=im.sectId?this.sectById(im.sectId):null;
    if(sect){
      const roll=this.rng();
      if(roll<0.4){const got=this.ri(20,60);sect.pills=(sect.pills||0)+got;
        this.log(`仙緣降臨！上界仙人 ${im.name} 賜下仙丹 ${got} 枚予【${sect.name}】，丹香滿山。`,'major');}
      else if(roll<0.7){const got=this.ri(6,18);sect.artifacts=(sect.artifacts||0)+got;
        this.log(`仙緣降臨！上界仙人 ${im.name} 賜下仙器 ${got} 件予【${sect.name}】，寶光沖霄。`,'major');}
      else if(roll<0.9){sect.fame=(sect.fame||0)+12;sect.moraleShock=0;
        for(const m of this.agents)if(m.alive&&m.sectId===sect.id)m.progress+=0.15;
        this.log(`仙緣降臨！上界仙人 ${im.name} 降下護佑金光籠罩【${sect.name}】山門，門下修煉事半功倍，士氣大振。`,'major');}
      else this.gainTechnique(sect,5,'上界仙緣',{name:im.name+'上界真經'});
    }else{
      const pool=this.livingCultivators().filter(x=>x.realm>=2);
      if(pool.length){const a=this.pick(pool);
        a.progress+=0.6;a.luck=Math.min(2.6,a.luck+0.15);
        this.log(`仙緣降臨！上界仙人 ${im.name} 隨手點化散修 ${a.name}，其修為大進。`,'major');}
      else this.log(`上界仙人 ${im.name} 降下仙緣，化作靈雨滋潤大地。`,'good');
    }
  }

  /* ============ 凡人城鎮・郡縣民生 ============ */
  townTierForPop(pop){ // 非王都最高郡城；王都由定都/遷都授予
    let t=0;for(let i=1;i<=3;i++)if(pop>=TOWN_TIERS[i].pop)t=i;return t;
  }
  townOwner(v){const t=this.tile(v.x,v.y);
    return t&&t.sectId?this.sectById(t.sectId):null;}
  /* 城鎮狀態補齊/裁決（確定性、不耗 RNG、不寫大事記、不給功德）：
  舊存檔聚落無民生欄位時，階級依人口、民生依王朝國力/坊市/階級/
  擁擠度、民怨與糧倉依民生推導；王都失效時由最大郡城默默遞補。 */
  ensureTownState(deriveCapital){
    if(!this.stats||typeof this.stats!=='object')this.stats={};
    for(const k of ['townPromotions','townDemotions','townFamines','townReliefs',
      'townUprisings','townMigrations','capitalMoves',
      'infraBuilt','infraDamaged','infraDecayed','infraReliefs',
      'academyBuilt','academyDecayed','examsHeld','examCandidates',
      'examTopScholars','corruptionCases','scholarMigrations',
      'academyDisciples','templeBuilt','templeDecayed','miracles',
      'cultTroubles','cultRaids','escortBuilt','escortDecayed',
      'caravans','caravanSuccess','caravanRobbed','caravanRepels',
      'caravanReliefs','rareGoods','caravanLoss',
      'workshopBuilt','workshopDecayed','farmTools','masterCraftsmen',
      'workshopAccidents','weaponLevies'])
    if(!Number.isFinite(this.stats[k]))this.stats[k]=0;
    if(!this.towns||typeof this.towns!=='object'||Array.isArray(this.towns))
    this.towns={capitalId:null,capitalSince:this.year,lastMigrationYear:-99,
        avgWelfare:55,avgUnrest:15,awakenFactor:1,
        avgAcademy:0,avgOfficials:50,avgCorruption:25,examFactor:1,
        avgTemple:0,avgIncense:40,faithFactor:1,
        avgEscort:0,avgRouteProsperity:40,avgRouteSafety:50,tradeFactor:1,
        avgWorkshop:0,avgCraftOutput:40,craftFactor:1,
        tradeRoutes:[],lastCaravanLogYear:-999,lastRareGoodsYear:-999,
        lastCaravanReliefYear:-999,lastCraftLogYear:-999,
        lastWeaponLevyLogYear:-999,
        lastScholarMigrationYear:-99,
        exam:{lastYear:null,lastTopName:null,lastTopTown:null,
          lastCandidates:0,lastQuality:0}};
    const dyn=(this.dynasty&&Number.isFinite(this.dynasty.prosperity))
      ?this.dynasty.prosperity:1;
    const mkt=(this.market&&Number.isFinite(this.market.prosperity))
      ?this.market.prosperity:100;
    for(const v of this.villages||[]){
      v.pop=Number.isFinite(v.pop)?Math.max(80,v.pop):80;
      if(!Number.isFinite(v.capacity)||v.capacity<=0)v.capacity=v.pop*3; // 容量不因人口超限而重置放大
      if(!Number.isInteger(v.tier)||v.tier<0||v.tier>4)
      v.tier=this.townTierForPop(v.pop);
      if(!Number.isInteger(v.peakTier)||v.peakTier<v.tier)v.peakTier=v.tier;
      if(!Number.isFinite(v.welfare))
      v.welfare=42+dyn*12+Math.min(10,mkt/100*7)+v.tier*3
      -Math.min(1,v.pop/v.capacity)*10;
      v.welfare=Math.max(TOWN_WELFARE_MIN,Math.min(TOWN_WELFARE_MAX,v.welfare));
      if(!Number.isFinite(v.unrest))v.unrest=Math.max(0,55-v.welfare)*0.7;
      v.unrest=Math.max(0,Math.min(100,v.unrest));
      if(!Number.isFinite(v.granary))v.granary=42+v.welfare*0.32;
      v.granary=Math.max(0,Math.min(100,v.granary));
      if(!Number.isFinite(v.tierSince))v.tierSince=this.year;
      if(!Number.isFinite(v.townCooldownUntil))v.townCooldownUntil=0;
      if(!Number.isFinite(v.climateCooldownUntil))v.climateCooldownUntil=0; // 災害冷卻（舊存檔預設 0）
      this.ensureInfra(v); // 水利/義倉/醫館/驛路（舊存檔依階級/民生推導）
      this.ensureAcademy(v); // 書院/官員/貪腐（舊存檔依階級/民生/國力推導）
      this.ensureFaith(v); // 廟宇/香火（舊存檔依階級/民生/書院/國力推導）
      this.ensureEscort(v); // 鏢局（舊存檔依階級/驛路/民生/國力推導）
      this.ensureWorkshop(v); // 工坊（舊存檔依階級/驛路/民生/國力推導）
    }
    const towns=this.towns;
    let capital=(this.villages||[]).find(v=>v.id===towns.capitalId)||null;
    if(capital&&capital.pop<TOWN_TIERS[3].pop*0.72)capital=null; // 王都衰落至郡城門檻下，另立
    if(!capital&&deriveCapital){ // 僅開局/載入推導時默默定都；運行中定都由 townYear 宣告
      capital=(this.villages||[]).find(v=>v.tier===4)
        ||[...(this.villages||[])].sort((a,b)=>b.pop-a.pop)
          .find(v=>v.pop>=TOWN_TIERS[4].pop)||null;
      if(capital){towns.capitalId=capital.id;towns.capitalSince=this.year;}
      else towns.capitalId=null;
    }else if(!capital)towns.capitalId=null;
    for(const v of this.villages||[])
    v.tier=(capital&&v.id===capital.id)?4:Math.min(3,v.tier);
    if(capital)capital.peakTier=4;
    if(!Number.isFinite(towns.capitalSince))towns.capitalSince=this.year;
    if(!Number.isFinite(towns.lastMigrationYear))towns.lastMigrationYear=-99;
    if(!Number.isFinite(towns.lastScholarMigrationYear))
      towns.lastScholarMigrationYear=-99;
    // 科舉紀錄裁決（舊存檔無 exam：默默補空紀錄，下屆依年份整除開考）
    if(!towns.exam||typeof towns.exam!=='object'||Array.isArray(towns.exam))
      towns.exam={lastYear:null,lastTopName:null,lastTopTown:null,
        lastCandidates:0,lastQuality:0};
    const ex=towns.exam;
    ex.lastYear=Number.isFinite(ex.lastYear)?Math.min(ex.lastYear,this.year):null;
    ex.lastTopName=typeof ex.lastTopName==='string'?ex.lastTopName:null;
    ex.lastTopTown=typeof ex.lastTopTown==='string'?ex.lastTopTown:null;
    ex.lastCandidates=Number.isFinite(ex.lastCandidates)
      ?Math.max(0,Math.round(ex.lastCandidates)):0;
    ex.lastQuality=Number.isFinite(ex.lastQuality)
      ?Math.max(0,Math.min(120,ex.lastQuality)):0;
    // 人口加權平均民生/民怨與弟子流入倍率（封頂）
    let popSum=0,wSum=0,uSum=0,aSum=0,oSum=0,cSum=0,tSum=0,iSum=0,eSum=0,wsSum=0;
    for(const v of this.villages||[]){
      popSum+=v.pop;wSum+=v.pop*v.welfare;uSum+=v.pop*v.unrest;
      aSum+=this.academyLevel(v);oSum+=v.pop*this.officialsOf(v);
      cSum+=v.pop*this.corruptionOf(v);
      tSum+=this.templeLevel(v);iSum+=v.pop*this.incenseOf(v);
      eSum+=this.escortLevel(v);wsSum+=this.workshopLevel(v);}
    towns.avgWelfare=popSum?wSum/popSum:55;
    towns.avgUnrest=popSum?uSum/popSum:15;
    towns.avgAcademy=(this.villages||[]).length
      ?aSum/this.villages.length:0;
    towns.avgOfficials=popSum?oSum/popSum:50;
    towns.avgCorruption=popSum?cSum/popSum:25;
    towns.awakenFactor=Math.max(TOWN_AWAKEN_MIN,Math.min(TOWN_AWAKEN_MAX,
      1+(towns.avgWelfare-60)/600));
    towns.examFactor=Math.max(EXAM_AWAKEN_MIN,Math.min(EXAM_AWAKEN_MAX,
      1+(towns.avgAcademy-2.2)*0.004+(towns.avgOfficials-58)*0.00012));
    towns.avgTemple=(this.villages||[]).length
      ?tSum/this.villages.length:0;
    towns.avgIncense=popSum?iSum/popSum:40;
    towns.faithFactor=Math.max(FAITH_AWAKEN_MIN,Math.min(FAITH_AWAKEN_MAX,
      1+(towns.avgIncense-45)*0.00012+(towns.avgTemple-1.8)*0.0015));
    towns.avgEscort=(this.villages||[]).length
      ?eSum/this.villages.length:0;
    this.ensureTradeRoutes(); // 商路裁決/派生（舊存檔默默補齊，不耗 RNG）
    const routes=towns.tradeRoutes;
    towns.avgRouteProsperity=routes.length
      ?routes.reduce((sum,r)=>sum+r.prosperity,0)/routes.length:40;
    towns.avgRouteSafety=routes.length
      ?routes.reduce((sum,r)=>sum+this.routeSafety(r),0)/routes.length:50;
    towns.tradeFactor=Math.max(TRADE_AWAKEN_MIN,Math.min(TRADE_AWAKEN_MAX,
      1+(towns.avgRouteProsperity-45)*0.00012
      +(towns.avgRouteSafety-55)*0.00008+(towns.avgEscort-1.8)*0.0012));
    towns.avgWorkshop=(this.villages||[]).length
      ?wsSum/this.villages.length:0;
    let craftSum=0;
    for(const v of this.villages||[])craftSum+=v.pop*this.craftOutput(v);
    towns.avgCraftOutput=popSum?craftSum/popSum:40;
    towns.craftFactor=Math.max(CRAFT_AWAKEN_MIN,Math.min(CRAFT_AWAKEN_MAX,
      1+(towns.avgCraftOutput-45)*0.00012
      +(towns.avgWorkshop-1.8)*0.0012));
    if(!Number.isFinite(towns.lastCraftLogYear))towns.lastCraftLogYear=-999;
    if(!Number.isFinite(towns.lastWeaponLevyLogYear))
      towns.lastWeaponLevyLogYear=-999;
    return towns;
  }
  /* 設施等級讀取（畸形/缺失安全回 0，供災害機率等純函數用） */
  infraLevel(v,kind){
    const n=v&&v.infra?v.infra[kind]:0;
    return Number.isFinite(n)?Math.max(0,Math.min(INFRA_MAX,Math.floor(n))):0;
  }
  /* 設施補齊/裁決（確定性、不耗 RNG、不寫大事記）：舊存檔無 infra
     時依階級/民生/國力推導起始等級（大城較完備、村莊多為 0–1），
     已有等級逐項夾 0–5。 */
  ensureInfra(v){
    if(!v.infra||typeof v.infra!=='object'||Array.isArray(v.infra))v.infra={};
    const dyn=(this.dynasty&&Number.isFinite(this.dynasty.prosperity))
      ?this.dynasty.prosperity:1;
    for(const kind of Object.keys(INFRA_KINDS)){
      if(!Number.isFinite(v.infra[kind])){
        const jitter=((((v.id||1)*2654435761
          ^Object.keys(INFRA_KINDS).indexOf(kind)*40503)>>>0)%100)/100;
        v.infra[kind]=Math.max(0,Math.min(INFRA_MAX,Math.floor(
          (v.tier||0)*0.5+((v.welfare||55)-52)/34+(dyn-0.9)*1.2
          +jitter*0.9-0.45)));
      }
      v.infra[kind]=Math.max(0,Math.min(INFRA_MAX,Math.floor(v.infra[kind])));
    }
    if(!Number.isFinite(v.infraCooldownUntil))v.infraCooldownUntil=0;
    return v.infra;
  }
  /* 設施目標等級：階級/國力/坊市/民生為底，轄地正道扶持、魔道
     苛政荒廢；水利在旱澇分區需求高，醫館隨擁擠、驛路隨階級、
     義倉在糧倉偏低/災年天時時更受重視。王都額外完備。 */
  infraTarget(v,kind){
    const dyn=(this.dynasty&&this.dynasty.prosperity)||1;
    const mkt=(this.market&&this.market.prosperity)||100;
    const owner=this.townOwner(v);
    let t=(v.tier||0)*0.55+(dyn-0.9)*1.2+(mkt-100)/90
      +((v.welfare||55)-55)/60+(owner?(owner.evil?-0.7:0.3):0)
      +(v.tier===4?0.5:0);
    const region=this.climateRegionOf(v);
    if(kind==='water')t+=({north:0.35,south:0.3,west:0.2,east:0.2,central:0.1}[region]||0);
    if(kind==='clinic')t+=Math.min(0.4,(v.pop/Math.max(1,v.capacity||v.pop*3))*0.4);
    if(kind==='road')t+=(v.tier>=2?0.3:0)+(mkt>=115?0.2:0);
    if(kind==='reserve')t+=((v.granary||50)<35?0.25:0)
      +(this.climate&&this.climate.kind!=='fair'&&this.climate.kind!=='normal'?0.15:0);
    return Math.max(0,Math.min(INFRA_MAX,t));
  }
  /* 設施年結算（townYear 內）：低於目標逾 0.6 且過冷卻才興建
     （每城每 10 年至多一項工程，年機率隨差距上升）；高於目標逾
     1.2 才可能衰敗（國力衰/魔道轄地/民怨高時更快）。僅重大
     工程（升至 Lv.5、王都 Lv.4+）寫大事記，不刷屏。 */
  infraYear(){
    const salts={water:101,reserve:103,clinic:107,road:109};
    for(const v of this.villages||[]){
      this.ensureInfra(v);
      for(const kind of Object.keys(INFRA_KINDS)){
        const level=v.infra[kind],target=this.infraTarget(v,kind);
        const roll=this.climateRoll(v,salts[kind]);
        if(level<target-0.6&&this.year>=(v.infraCooldownUntil||0)
          &&roll<0.05+(target-level)*0.025){
          v.infra[kind]=level+1;v.infraCooldownUntil=this.year+10;
          this.stats.infraBuilt=(this.stats.infraBuilt||0)+1;
          if(v.infra[kind]>=INFRA_MAX||(v.tier===4&&v.infra[kind]>=4))
            this.log(INFRA_KINDS[kind].icon+' 郡縣興建：'+v.name+'【'
              +INFRA_KINDS[kind].name+'】修至 Lv.'+v.infra[kind]
              +'，'+INFRA_KINDS[kind].desc+'，百姓稱便。','good');
          break; // 每城同年至多一項工程
        }
        if(level>target+1.2){
          const decayP=0.03+((v.unrest||0)>=60?0.03:0)
            +(((this.dynasty&&this.dynasty.prosperity)||1)<0.88?0.025:0);
          if(roll<decayP){
            v.infra[kind]=level-1;
            this.stats.infraDecayed=(this.stats.infraDecayed||0)+1;
            if(level>=4)
              this.log('🏚 設施荒廢：'+v.name+'【'+INFRA_KINDS[kind].name
                +'】年久失修，降至 Lv.'+v.infra[kind]+'。','bad');
            break;
          }
        }
      }
    }
  }
  /* 書院等級/官員質素/貪腐讀取（畸形/缺失安全回中性值） */
  academyLevel(v){
    const n=v?v.academy:0;
    return Number.isFinite(n)?Math.max(0,Math.min(ACADEMY_MAX,Math.floor(n))):0;
  }
  officialsOf(v){
    const n=v?v.officials:50;
    return Number.isFinite(n)?Math.max(0,Math.min(100,n)):50;
  }
  corruptionOf(v){
    const n=v?v.corruption:25;
    return Number.isFinite(n)?Math.max(0,Math.min(100,n)):25;
  }
  /* 書院/官員/貪腐補齊（確定性、不耗 RNG、不寫大事記）：舊存檔
     無欄位時依階級/民生/國力/驛路推導（大城書院較盛、官員較
     佳；國力衰時貪腐偏高），已有值逐項夾界。 */
  ensureAcademy(v){
    const dyn=(this.dynasty&&Number.isFinite(this.dynasty.prosperity))
      ?this.dynasty.prosperity:1;
    if(!Number.isFinite(v.academy)){
      const jitter=((((v.id||1)*2654435761^0x9e3779b9)>>>0)%100)/100;
      v.academy=Math.max(0,Math.min(ACADEMY_MAX,Math.floor(
        (v.tier||0)*0.55+((v.welfare||55)-52)/30+(dyn-0.9)*1.4
        +this.infraLevel(v,'road')*0.12+jitter*0.9-0.45)));
    }
    v.academy=Math.max(0,Math.min(ACADEMY_MAX,Math.floor(v.academy)));
    if(!Number.isFinite(v.officials))
      v.officials=38+(v.tier||0)*4+v.academy*4+(dyn-0.9)*18
        +((v.welfare||55)-55)*0.15;
    v.officials=Math.max(0,Math.min(100,v.officials));
    if(!Number.isFinite(v.corruption)){
      const jitter=((((v.id||1)*40503^0x85ebca6b)>>>0)%100)/100;
      v.corruption=46-v.officials*0.35
        +(dyn<0.9?(0.9-dyn)*40:0)+jitter*8;
    }
    v.corruption=Math.max(0,Math.min(100,v.corruption));
    if(!Number.isFinite(v.academyCooldownUntil))v.academyCooldownUntil=0;
    if(!Number.isFinite(v.corruptionCooldownUntil))v.corruptionCooldownUntil=0;
    if(!Number.isFinite(v.talentCooldownUntil))v.talentCooldownUntil=0;
    return v.academy;
  }
  /* 書院目標等級：階級/國力/坊市/民生為底，驛路通達助士子
     往來（人才流動），正道扶持興學、魔道轄地壓制，王都額外
     興學，民怨沸騰時無心讀書。 */
  academyTarget(v){
    const dyn=(this.dynasty&&this.dynasty.prosperity)||1;
    const mkt=(this.market&&this.market.prosperity)||100;
    const owner=this.townOwner(v);
    const t=(v.tier||0)*0.62+(dyn-0.9)*1.5+(mkt-100)/110
      +((v.welfare||55)-55)/55+this.infraLevel(v,'road')*0.16
      +(owner?(owner.evil?-0.85:0.35):0)+(v.tier===4?0.7:0)
      +((v.unrest||0)>=65?-0.3:0);
    return Math.max(0,Math.min(ACADEMY_MAX,t));
  }
  /* 書院年結算（townYear 內，科舉前）：興建/荒廢同設施節奏
     （差距遲滯＋12 年冷卻，僅重大興學/高級荒廢入大事記）；
     官員質素向書院/國力/貪腐決定的目標緩慢漂移，貪腐向國力/
     轄地正邪/書院決定的目標漂移；貪腐過高可能爆發貪腐案
     （18 年冷卻，查辦後貪腐回落、民怨短升）。另含士子遊學
     遷徙與書院薦才（宗門發現靈根苗子，僅聲望事件）。 */
  academyYear(){
    const towns=this.ensureTownState();
    const dyn=(this.dynasty&&this.dynasty.prosperity)||1;
    for(const v of this.villages||[]){
      this.ensureAcademy(v);
      const owner=this.townOwner(v);
      const level=v.academy,target=this.academyTarget(v);
      const roll=this.climateRoll(v,211);
      if(level<target-0.6&&this.year>=(v.academyCooldownUntil||0)
        &&roll<0.045+(target-level)*0.03){
        v.academy=level+1;v.academyCooldownUntil=this.year+12;
        this.stats.academyBuilt=(this.stats.academyBuilt||0)+1;
        if(v.academy>=ACADEMY_MAX||(v.tier===4&&v.academy>=4))
          this.log('📚 書院興學：'+v.name+'【書院】擴至 Lv.'+v.academy
            +'，弦歌不輟、士子雲集，鄉里文風大盛。','good');
      }else if(level>target+1.2){
        const decayP=0.03+((v.unrest||0)>=60?0.03:0)
          +(dyn<0.88?0.025:0)+(owner&&owner.evil?0.02:0);
        if(roll<decayP){
          v.academy=level-1;
          this.stats.academyDecayed=(this.stats.academyDecayed||0)+1;
          if(level>=4)
            this.log('🏚 書院荒廢：'+v.name+'【書院】年久失修、師生星散，降至 Lv.'
              +v.academy+'。','bad');
        }
      }
      // 貪腐/官員漂移（有界、負回饋：書院與清廉官員壓制貪腐）
      const corrTarget=Math.max(2,Math.min(88,
        36+(0.95-dyn)*55+(owner?(owner.evil?26:-6):0)
        -v.academy*1.6-(v.officials-50)*0.12
        +Math.max(0,(v.unrest||0)-55)*0.12));
      v.corruption=Math.max(0,Math.min(100,v.corruption
        +(corrTarget-v.corruption)*0.04+(this.townNoise(v,213)+0.5)*0.6));
      const offTarget=Math.max(5,Math.min(95,
        34+v.academy*6.5+(v.tier||0)*2.5+(dyn-0.9)*16
        -v.corruption*0.22+(owner?(owner.evil?-8:3):0)));
      v.officials=Math.max(0,Math.min(100,
        v.officials+(offTarget-v.officials)*0.045));
      // 貪腐案：貪腐過高且過冷卻才可能爆發，查辦後回落
      if(v.corruption>=62&&this.year>=(v.corruptionCooldownUntil||0)
        &&this.climateRoll(v,217)<0.05+(v.corruption-62)*0.004){
        v.corruptionCooldownUntil=this.year+18;
        v.corruption=Math.max(0,v.corruption-14);
        v.officials=Math.max(5,v.officials-4);
        v.unrest=Math.min(100,(v.unrest||0)+3.5);
        v.granary=Math.max(0,(v.granary||0)-3);
        this.stats.corruptionCases=(this.stats.corruptionCases||0)+1;
        this.log('⚖ 貪腐案：'+v.name+'官員貪墨賑糧、鬻官賣爵，事發後'
          +(this.dynasty?this.dynasty.name+'朝廷':'朝廷')
          +'查辦革職，百姓拍手稱快，然民怨未平。','bad');
      }
      // 書院薦才：正道宗門偶於書院發現靈根苗子（聲望事件，不動弟子池）
      if(v.academy>=4&&owner&&!owner.evil
        &&this.year>=(v.talentCooldownUntil||0)
        &&this.climateRoll(v,223)<0.012){
        v.talentCooldownUntil=this.year+40;
        owner.fame=(owner.fame||0)+2;
        this.stats.academyDisciples=(this.stats.academyDisciples||0)+1;
        this.log('🔭 書院薦才：【'+owner.name+'】長老遊歷'+v.name
          +'書院，發現一名身具靈根的寒門士子，收入門牆，傳為佳話。','good');
      }
    }
    // 士子遊學：書院盛、驛路通之城吸引人才（9 年至多一次、封頂 120 人）
    if(this.year-towns.lastScholarMigrationYear>=9){
      const dest=[...(this.villages||[])]
        .filter(v=>v.academy>=3&&this.infraLevel(v,'road')>=2)
        .sort((a,b)=>(b.academy*2+this.infraLevel(b,'road'))
          -(a.academy*2+this.infraLevel(a,'road')))[0];
      const source=dest?[...(this.villages||[])]
        .filter(v=>v.id!==dest.id&&v.academy<=1&&v.pop>=8000)
        .sort((a,b)=>b.pop-a.pop)[0]:null;
      if(dest&&source){
        const move=Math.min(Math.round(source.pop*0.0015),120);
        if(move>=20){
          source.pop=Math.max(80,source.pop-move);dest.pop+=move;
          towns.lastScholarMigrationYear=this.year;
          this.stats.scholarMigrations=(this.stats.scholarMigrations||0)+1;
          if(move>=80)
            this.log('🎒 士子遊學：'+move.toLocaleString()+' 名士子自'
              +source.name+'沿驛路赴'+dest.name+'書院求學，文脈漸通天下。','');
        }
      }
    }
  }
  /* 科舉（每 EXAM_PERIOD 年，年份整除判定，確定性不耗 RNG）：
     應試人數隨各城書院/人口/驛路；狀元出自質素最高之城，
     姓名由雜湊生成；各城官員質素因新科進士注入而提升
     （封頂 +1.6/屆），貪腐微降。僅質素卓異或每十屆入大事記。 */
  examYear(){
    if(this.year<=0||this.year%EXAM_PERIOD!==0)return null;
    const towns=this.ensureTownState();
    if(towns.exam.lastYear===this.year)return null; // 同年不重考
    const dyn=(this.dynasty&&this.dynasty.prosperity)||1;
    let candidates=0,top=null,topScore=-Infinity;
    for(const v of this.villages||[]){
      this.ensureAcademy(v);
      const cand=Math.round((v.pop/1800)*(0.35+v.academy*0.32)
        *(0.7+this.infraLevel(v,'road')*0.09));
      candidates+=cand;
      const quality=v.officials*0.4+v.academy*5+dyn*8
        +this.climateRoll(v,229)*14-v.corruption*0.18;
      const score=quality+Math.log10(Math.max(10,v.pop))*1.5;
      if(score>topScore){topScore=score;top=v;}
      const gain=Math.max(0,Math.min(1.6,
        0.25+v.academy*0.28+(dyn-0.9)*1.2-v.corruption*0.01));
      v.officials=Math.min(95,v.officials+gain);
      v.corruption=Math.max(0,v.corruption-(v.academy>=3?0.8:0.3));
    }
    if(!top)return null;
    const surname=SURNAMES[Math.floor(
      (this.townNoise(top,231)+1)*SURNAMES.length)%SURNAMES.length];
    const given=GIVEN[Math.floor(
      (this.townNoise(top,233)+1)*GIVEN.length)%GIVEN.length];
    const topName=surname+given;
    this.stats.examsHeld=(this.stats.examsHeld||0)+1;
    this.stats.examCandidates=(this.stats.examCandidates||0)+candidates;
    this.stats.examTopScholars=(this.stats.examTopScholars||0)+1;
    towns.exam={lastYear:this.year,lastTopName:topName,
      lastTopTown:top.name,lastCandidates:candidates,
      lastQuality:Math.round(topScore)};
    if(topScore>=88||this.stats.examsHeld%10===1)
      this.log('📜 科舉放榜：'+(this.dynasty?this.dynasty.name:'王朝')
        +'開科取士，應試 '+candidates.toLocaleString()+' 人，狀元'
        +topName+'（出自'+top.name+'書院），新科進士分赴郡縣，吏治為之一清。',
        topScore>=94?'major':'good');
    return towns.exam;
  }
  /* 廟宇等級/香火讀取（畸形/缺失安全回中性值） */
  templeLevel(v){
    const n=v?v.temple:0;
    return Number.isFinite(n)?Math.max(0,Math.min(TEMPLE_MAX,Math.floor(n))):0;
  }
  incenseOf(v){
    const n=v?v.incense:40;
    return Number.isFinite(n)?Math.max(0,Math.min(100,n)):40;
  }
  /* 廟宇/香火補齊（確定性、不耗 RNG、不寫大事記）：舊存檔無欄位
     時依階級/民生/書院/國力推導（大城廟宇較盛、香火較旺），
     已有值逐項夾界；冷卻欄位缺失補 0。 */
  ensureFaith(v){
    const dyn=(this.dynasty&&Number.isFinite(this.dynasty.prosperity))
      ?this.dynasty.prosperity:1;
    if(!Number.isFinite(v.temple)){
      const jitter=((((v.id||1)*2654435761^0x27d4eb2f)>>>0)%100)/100;
      v.temple=Math.max(0,Math.min(TEMPLE_MAX,Math.floor(
        (v.tier||0)*0.55+((v.welfare||55)-52)/34+(dyn-0.9)*1.1
        +this.academyLevel(v)*0.12+jitter*0.9-0.4)));
    }
    v.temple=Math.max(0,Math.min(TEMPLE_MAX,Math.floor(v.temple)));
    if(!Number.isFinite(v.incense)){
      const jitter=((((v.id||1)*40503^0x165667b1)>>>0)%100)/100;
      v.incense=24+v.temple*8+((v.welfare||55)-55)*0.2
        +(dyn-0.9)*12+jitter*10;
    }
    v.incense=Math.max(0,Math.min(100,v.incense));
    if(!Number.isFinite(v.templeCooldownUntil))v.templeCooldownUntil=0;
    if(!Number.isFinite(v.miracleCooldownUntil))v.miracleCooldownUntil=0;
    if(!Number.isFinite(v.cultCooldownUntil))v.cultCooldownUntil=0;
    return v.temple;
  }
  /* 宗門願力池補齊/夾界（舊存檔無 wishPower 補 0） */
  ensureSectFaith(s){
    if(!s)return 0;
    s.wishPower=Number.isFinite(s.wishPower)
      ?Math.max(0,Math.min(FAITH_WISH_CAP,s.wishPower)):0;
    return s.wishPower;
  }
  /* 廟宇目標等級：階級/國力/坊市/民生/書院為底，正道扶持正祠、
     魔道立淫祠聚願力，王都額外建廟，民怨高時百姓更求神拜佛。 */
  templeTarget(v){
    const dyn=(this.dynasty&&this.dynasty.prosperity)||1;
    const mkt=(this.market&&this.market.prosperity)||100;
    const owner=this.townOwner(v);
    const t=(v.tier||0)*0.6+(dyn-0.9)*1.3+(mkt-100)/120
      +((v.welfare||55)-55)/60+this.academyLevel(v)*0.14
      +(owner?(owner.evil?0.25:0.35):0)+(v.tier===4?0.6:0)
      +((v.unrest||0)>=65?0.2:0);
    return Math.max(0,Math.min(TEMPLE_MAX,t));
  }
  /* 香火目標：廟宇/民生/書院/國力為底，紀元影響信仰氛圍，
     災後祈福（近十年受災）使香火上升，淫祠惑眾、正祠感化。 */
  incenseTarget(v){
    const dyn=(this.dynasty&&this.dynasty.prosperity)||1;
    const owner=this.townOwner(v);
    const ek=this.epoch&&this.epoch.kind;
    const epochAdj={righteous:6,mortal:5,spirit:4,winter:8,
      evil:-4,demon:-2,heroes:2}[ek]||0;
    let prayer=0;
    const recent=(this.climate&&Array.isArray(this.climate.recent))
      ?this.climate.recent:[];
    for(const r of recent)
      if(r&&r.name===v.name&&this.year-r.year<=10)
        prayer=Math.max(prayer,this.year-r.year<=3?20:14);
    const t=18+this.templeLevel(v)*9+((v.welfare||55)-55)*0.25
      +this.academyLevel(v)*1.2+(dyn-0.9)*14+epochAdj+prayer
      +(owner?(owner.evil?8:4):0);
    return Math.max(5,Math.min(96,t));
  }
  /* 香火年結算（townYear 內）：廟宇興建/荒廢同書院節奏（差距
     遲滯＋12 年冷卻，僅重大興建/高級荒廢入大事記）；香火向目標
     緩慢漂移；轄地宗門按香火聚合得聲望/善業（正道）或願力/
     惡業（魔道，願力逐年衰減並換靈石供奉，皆封頂）；偶發顯靈
     （護城減災/賜福良才，45 年冷卻）與淫祠禍亂（30 年冷卻，
     可能招正道討伐拆廟）。確定性雜湊，不耗 RNG。 */
  faithYear(){
    this.ensureTownState();
    const dyn=(this.dynasty&&this.dynasty.prosperity)||1;
    for(const s of this.sects||[]){
      this.ensureSectFaith(s);
      s.wishPower=Math.max(0,s.wishPower*0.97-0.2); // 願力逐年消散
    }
    const offering=new Map(); // sectId -> 香火供奉聚合
    for(const v of this.villages||[]){
      this.ensureFaith(v);
      const owner=this.townOwner(v);
      const level=v.temple,target=this.templeTarget(v);
      const roll=this.climateRoll(v,241);
      if(level<target-0.6&&this.year>=(v.templeCooldownUntil||0)
        &&roll<0.045+(target-level)*0.03){
        v.temple=level+1;v.templeCooldownUntil=this.year+12;
        this.stats.templeBuilt=(this.stats.templeBuilt||0)+1;
        if(v.temple>=TEMPLE_MAX||(v.tier===4&&v.temple>=4))
          this.log('⛩ '+(owner&&owner.evil?'淫祠擴建':'廟宇興建')+'：'
            +v.name+'【'+(owner&&owner.evil?'淫祠':'廟宇')+'】擴至 Lv.'
            +v.temple+(owner&&owner.evil
              ?'，【'+owner.name+'】魔修惑眾聚斂願力，香火詭盛。'
              :'，香火鼎盛、祈福者眾，鄉里安寧。'),
            owner&&owner.evil?'bad':'good');
      }else if(level>target+1.2){
        const decayP=0.03+((v.unrest||0)>=60?0.03:0)
          +(dyn<0.88?0.025:0);
        if(roll<decayP){
          v.temple=level-1;
          this.stats.templeDecayed=(this.stats.templeDecayed||0)+1;
          if(level>=4)
            this.log('🏚 廟宇荒廢：'+v.name+'【廟宇】香火凋零、'
              +'廟祝星散，降至 Lv.'+v.temple+'。','bad');
        }
      }
      // 香火漂移（有界、災後祈福由 incenseTarget 反映）
      v.incense=Math.max(0,Math.min(100,v.incense
        +(this.incenseTarget(v)-v.incense)*0.06
        +(this.townNoise(v,243)+0.5)*1.2));
      if(owner&&v.temple>0)
        offering.set(owner.id,(offering.get(owner.id)||0)
          +v.temple*v.incense/100);
      // 顯靈：正祠香火鼎盛偶有神蹟（護城/賜福良才）
      if(v.temple>=3&&v.incense>=65&&!(owner&&owner.evil)
        &&this.year>=(v.miracleCooldownUntil||0)
        &&this.climateRoll(v,247)<0.004+(v.incense-65)*0.00025){
        v.miracleCooldownUntil=this.year+45;
        this.stats.miracles=(this.stats.miracles||0)+1;
        if(this.climateRoll(v,251)<0.5){
          v.granary=Math.min(100,(v.granary||0)+8);
          v.welfare=Math.min(TOWN_WELFARE_MAX,(v.welfare||55)+2);
          v.unrest=Math.max(0,(v.unrest||0)-6);
          this.log('✨ 顯靈護城：'+v.name+'廟宇夜放金光，'
            +'神祇顯靈護佑一方，倉廩漸實、民心大安，香火更盛。','good');
        }else{
          if(owner){owner.fame=(owner.fame||0)+3;this.addKarma(owner,4,0);}
          v.unrest=Math.max(0,(v.unrest||0)-4);
          this.log('🌟 神蹟賜福：'+v.name+'廟會之日天降祥光，'
            +'一名身具靈根的良才於神前覺醒'
            +(owner?'，【'+owner.name+'】聞訊收入門牆':'，傳為佳話')
            +'，百姓爭相還願。','good');
        }
        v.incense=Math.min(100,v.incense+5);
      }
      // 淫祠禍亂：魔道聚願力惑眾，偶招正道討伐
      if(owner&&owner.evil&&v.temple>=2&&v.incense>=55
        &&this.year>=(v.cultCooldownUntil||0)
        &&this.climateRoll(v,257)<0.02+(v.incense-55)*0.0006){
        v.cultCooldownUntil=this.year+30;
        this.stats.cultTroubles=(this.stats.cultTroubles||0)+1;
        v.unrest=Math.min(100,(v.unrest||0)+6);
        v.welfare=Math.max(TOWN_WELFARE_MIN,(v.welfare||55)-2);
        v.granary=Math.max(0,(v.granary||0)-4);
        this.ensureSectFaith(owner);
        owner.wishPower=Math.min(FAITH_WISH_CAP,owner.wishPower+12);
        this.addKarma(owner,0,6);
        const righteous=(this.sects||[]).filter(x=>!x.evil)
          .sort((a,b)=>(b.prestige||0)-(a.prestige||0))[0];
        if(righteous&&this.climateRoll(v,263)<0.5){
          this.stats.cultRaids=(this.stats.cultRaids||0)+1;
          v.temple=Math.max(0,v.temple-1);
          v.incense=Math.max(0,v.incense-25);
          v.unrest=Math.max(0,v.unrest-5);
          righteous.fame=(righteous.fame||0)+4;
          this.addKarma(righteous,6,0);
          this.log('⚔ 討伐淫祠：'+v.name+'淫祠惑眾、獻祭斂財，'
            +'【'+righteous.name+'】修士夜襲拆廟、解救百姓，'
            +'【'+owner.name+'】願力受挫，民心稍安。','major');
        }else{
          this.log('🕯 淫祠禍亂：'+v.name+'淫祠大開法會，'
            +'【'+owner.name+'】魔修以願力惑眾斂財，百姓沉迷獻祭、'
            +'田疇荒蕪，民怨暗積。','bad');
        }
      }
    }
    // 香火供奉結算（每宗封頂，負回饋：聲望逐年淡忘、願力消散）
    for(const [sectId,sum] of offering){
      const s=this.sectById(sectId);
      if(!s)continue;
      this.ensureSectFaith(s);
      if(s.evil){
        s.wishPower=Math.min(FAITH_WISH_CAP,
          s.wishPower+Math.min(6,sum*0.25));
        s.wealth=(s.wealth||0)+Math.min(3,s.wishPower*0.004);
        this.addKarma(s,0,Math.min(0.4,sum*0.015));
      }else{
        s.fame=(s.fame||0)+Math.min(0.3,sum*0.012);
        s.wishPower=Math.min(FAITH_WISH_CAP,
          s.wishPower+Math.min(3,sum*0.12));
        this.addKarma(s,Math.min(0.5,sum*0.02),0);
      }
    }
  }
  /* 鏢局等級讀取（畸形/缺失安全回 0） */
  escortLevel(v){
    const n=v?v.escort:0;
    return Number.isFinite(n)?Math.max(0,Math.min(ESCORT_MAX,Math.floor(n))):0;
  }
  /* 鏢局補齊（確定性、不耗 RNG、不寫大事記）：舊存檔無欄位時依
     階級/驛路/民生/國力推導（大城商旅多、鏢局較盛），已有值夾界。 */
  ensureEscort(v){
    const dyn=(this.dynasty&&Number.isFinite(this.dynasty.prosperity))
      ?this.dynasty.prosperity:1;
    if(!Number.isFinite(v.escort)){
      const jitter=((((v.id||1)*2654435761^0x51ed270b)>>>0)%100)/100;
      v.escort=Math.max(0,Math.min(ESCORT_MAX,Math.floor(
        (v.tier||0)*0.55+this.infraLevel(v,'road')*0.22
        +((v.welfare||55)-52)/36+(dyn-0.9)*1.1+jitter*0.9-0.45)));
    }
    v.escort=Math.max(0,Math.min(ESCORT_MAX,Math.floor(v.escort)));
    if(!Number.isFinite(v.escortCooldownUntil))v.escortCooldownUntil=0;
    return v.escort;
  }
  /* 鏢局目標等級：階級/驛路/坊市/民生為底，正道扶持護鏢、魔道
     勒索壓制（鏢局凋零、劫案頻仍），貪腐傷商旅，王都商旅輻輳。 */
  escortTarget(v){
    const dyn=(this.dynasty&&this.dynasty.prosperity)||1;
    const mkt=(this.market&&this.market.prosperity)||100;
    const owner=this.townOwner(v);
    const t=(v.tier||0)*0.55+this.infraLevel(v,'road')*0.22
      +(dyn-0.9)*1.2+(mkt-100)/110+((v.welfare||55)-55)/60
      -Math.max(0,this.corruptionOf(v)-45)*0.012
      +(owner?(owner.evil?-0.85:0.35):0)+(v.tier===4?0.6:0)
      +((v.unrest||0)>=65?-0.3:0);
    return Math.max(0,Math.min(ESCORT_MAX,t));
  }
  /* 商路兩端聚落（失效回 null） */
  routeEnds(r){
    const a=(this.villages||[]).find(v=>v.id===r.aId);
    const b=(this.villages||[]).find(v=>v.id===r.bId);
    return a&&b&&a.id!==b.id?[a,b]:null;
  }
  /* 商路安全 0–100（即時派生、純函數不耗 RNG）：驛路/鏢局/民生
     助之，民怨/魔道轄地/災年天時/坊市衝擊/路程遠傷之；妖族王庭
     關係佳則邊境商路安、交惡則妖族劫鏢頻仍（人妖互市連結）。 */
  routeSafety(r){
    const ends=this.routeEnds(r);if(!ends)return 50;
    const [a,b]=ends;
    const road=(this.infraLevel(a,'road')+this.infraLevel(b,'road'))/2;
    const escort=(this.escortLevel(a)+this.escortLevel(b))/2;
    const welfare=((a.welfare||55)+(b.welfare||55))/2;
    const unrest=((a.unrest||0)+(b.unrest||0))/2;
    let align=0;
    for(const v of ends){const o=this.townOwner(v);
      if(o)align+=o.evil?-7:4;}
    const ck=this.climate&&this.climate.kind;
    const climateAdj={fair:6,normal:0,drought:-9,rain:-12,cold:-11,heat:-8}[ck]||0;
    const demonAdj=this.demonCourt&&Number.isFinite(this.demonCourt.relation)
      ?Math.max(-7,Math.min(6,this.demonCourt.relation*0.08)):0;
    const dist=Math.hypot(a.x-b.x,a.y-b.y);
    const shock=(this.market&&Number.isFinite(this.market.shock))
      ?this.market.shock:0;
    return Math.max(5,Math.min(97,40+road*4.5+escort*4.2
      +(welfare-55)*0.22-unrest*0.22+align+climateAdj+demonAdj
      -Math.max(0,dist-18)*0.35-shock*0.15));
  }
  /* 商路繁榮目標 0–100：階級/坊市/民生/驛路/鏢局為底，災年與
     魔道轄地傷商，妖族互市關係佳助邊境貿易。 */
  routeProsperityTarget(r){
    const ends=this.routeEnds(r);if(!ends)return 40;
    const [a,b]=ends;
    const mkt=(this.market&&this.market.prosperity)||100;
    const road=(this.infraLevel(a,'road')+this.infraLevel(b,'road'))/2;
    const escort=(this.escortLevel(a)+this.escortLevel(b))/2;
    let align=0;
    for(const v of ends){const o=this.townOwner(v);
      if(o)align+=o.evil?-6:3;}
    const ck=this.climate&&this.climate.kind;
    const climateAdj={fair:6,normal:0,drought:-8,rain:-9,cold:-8,heat:-7}[ck]||0;
    const demonAdj=this.demonCourt&&Number.isFinite(this.demonCourt.relation)
      ?Math.max(-5,Math.min(5,this.demonCourt.relation*0.05)):0;
    return Math.max(3,Math.min(100,10+(a.tier+b.tier)*5.5
      +(mkt-100)*0.16+(((a.welfare||55)+(b.welfare||55))/2-55)*0.3
      +road*2.6+escort*1.8+align+climateAdj+demonAdj));
  }
  /* 商路派生（確定性、不耗 RNG、不寫大事記）：每處階級≥1 聚落連
     向最近的更高階/同階大城，王都另連最近數城；去重、封頂 24 條。
     舊存檔無商路時依現況默默補齊，起始繁榮取目標值，不薄於新世界。 */
  deriveTradeRoutes(){
    const vs=[...(this.villages||[])];
    const seen=new Set(),routes=[];
    const add=(a,b)=>{
      if(!a||!b||a.id===b.id||routes.length>=TRADE_ROUTE_CAP)return;
      const key=Math.min(a.id,b.id)+'-'+Math.max(a.id,b.id);
      if(seen.has(key))return;seen.add(key);
      const r={aId:a.id,bId:b.id,prosperity:40,trips:0,success:0,robbed:0,
        lastYear:null};
      r.prosperity=Math.round(this.routeProsperityTarget(r));
      routes.push(r);};
    const hubs=[...vs].sort((x,y)=>y.tier-x.tier||y.pop-x.pop);
    for(const v of [...vs].sort((x,y)=>y.tier-x.tier||y.pop-x.pop)){
      if(v.tier<1&&routes.length>=10)continue;
      const cand=hubs.filter(h=>h.id!==v.id
        &&(h.tier>v.tier||(h.tier===v.tier&&h.pop>v.pop)))
        .sort((x,y)=>Math.hypot(x.x-v.x,x.y-v.y)
          -Math.hypot(y.x-v.x,y.y-v.y))[0]
        ||hubs.filter(h=>h.id!==v.id)
          .sort((x,y)=>Math.hypot(x.x-v.x,x.y-v.y)
            -Math.hypot(y.x-v.x,y.y-v.y))[0];
      add(v,cand);
    }
    const capital=vs.find(v=>v.id===(this.towns&&this.towns.capitalId))
      ||hubs[0];
    if(capital)for(const h of hubs.filter(h=>h.id!==capital.id&&h.tier>=2)
      .sort((x,y)=>Math.hypot(x.x-capital.x,x.y-capital.y)
        -Math.hypot(y.x-capital.x,y.y-capital.y)).slice(0,4))add(capital,h);
    return routes;
  }
  /* 商路裁決：畸形/失效/重複路線清除、欄位夾界；不足 6 條時
     確定性補派生（舊存檔/損壞存檔皆安全，不刷大事記）。 */
  ensureTradeRoutes(){
    const towns=this.towns;
    if(!Array.isArray(towns.tradeRoutes))towns.tradeRoutes=[];
    const seen=new Set(),kept=[];
    for(const r of towns.tradeRoutes){
      if(!r||typeof r!=='object'||!this.routeEnds(r))continue;
      const key=Math.min(r.aId,r.bId)+'-'+Math.max(r.aId,r.bId);
      if(seen.has(key)||kept.length>=TRADE_ROUTE_CAP)continue;
      seen.add(key);
      r.prosperity=Number.isFinite(r.prosperity)
        ?Math.max(0,Math.min(100,r.prosperity))
        :Math.round(this.routeProsperityTarget(r));
      for(const k of ['trips','success','robbed'])
        r[k]=Number.isFinite(r[k])?Math.max(0,Math.round(r[k])):0;
      if(r.success+r.robbed>r.trips)r.trips=r.success+r.robbed;
      r.lastYear=Number.isFinite(r.lastYear)
        ?Math.min(r.lastYear,this.year):null;
      kept.push(r);
    }
    towns.tradeRoutes=kept;
    if(kept.length<6){
      for(const r of this.deriveTradeRoutes()){
        const key=Math.min(r.aId,r.bId)+'-'+Math.max(r.aId,r.bId);
        if(seen.has(key)||kept.length>=TRADE_ROUTE_CAP)continue;
        seen.add(key);kept.push(r);
      }
    }
    for(const k of ['lastCaravanLogYear','lastRareGoodsYear',
      'lastCaravanReliefYear'])
      if(!Number.isFinite(towns[k]))towns[k]=-999;
    return towns.tradeRoutes;
  }
  /* 商路確定性雜湊 0..1（不耗 RNG，鹽值區分往來/被劫/奇貨等） */
  routeRoll(r,salt){
    let h=(Math.imul(Math.min(r.aId,r.bId),2654435761)
      ^Math.imul(Math.max(r.aId,r.bId),40503)
      ^Math.imul(this.year+1,2246822519)
      ^Math.imul(salt||1,3266489917))>>>0;
    h^=h>>>16;h=Math.imul(h,0x21f0aaad);h^=h>>>15;
    h=Math.imul(h,0x735a2d97);h^=h>>>15;
    return (h>>>0)/4294967296;
  }
  /* 商隊鏢局年結算（townYear 內）：鏢局興建/荒廢同廟宇節奏；
     各商路繁榮向目標漂移，商隊依繁榮/驛路機率往來（確定性
     雜湊）：成功助兩端民生/糧倉（低糧時賑糧加倍）與坊市、偶攜
     奇貨益轄地宗門；被劫只損貨值（鏢局降損失、不傷人口），
     山匪/魔道/妖族依轄地與人妖關係判定，正道護鏢剿匪可擊退
     劫匪（計成功）得聲望善業，魔道劫鏢得贓結惡業、妖族劫鏢
     損人妖關係。災年天時經安全/繁榮目標壓低往來並提高被劫率。 */
  tradeYear(){
    const towns=this.ensureTownState();
    const dyn=(this.dynasty&&this.dynasty.prosperity)||1;
    for(const v of this.villages||[]){
      this.ensureEscort(v);
      const owner=this.townOwner(v);
      const level=v.escort,target=this.escortTarget(v);
      const roll=this.climateRoll(v,271);
      if(level<target-0.6&&this.year>=(v.escortCooldownUntil||0)
        &&roll<0.045+(target-level)*0.03){
        v.escort=level+1;v.escortCooldownUntil=this.year+12;
        this.stats.escortBuilt=(this.stats.escortBuilt||0)+1;
        if(v.escort>=ESCORT_MAX||(v.tier===4&&v.escort>=4))
          this.log('🛡 鏢局興盛：'+v.name+'【鏢局】擴至 Lv.'+v.escort
            +'，鏢師雲集、商旅爭相託鏢，往來商路為之安靖。','good');
      }else if(level>target+1.2){
        const decayP=0.03+((v.unrest||0)>=60?0.03:0)
          +(dyn<0.88?0.025:0)+(owner&&owner.evil?0.02:0);
        if(roll<decayP){
          v.escort=level-1;
          this.stats.escortDecayed=(this.stats.escortDecayed||0)+1;
          if(level>=4)
            this.log('🏚 鏢局凋零：'+v.name+'【鏢局】鏢師星散，降至 Lv.'
              +v.escort+'，商旅聞之裹足。','bad');
        }
      }
    }
    for(const r of towns.tradeRoutes){
      const ends=this.routeEnds(r);if(!ends)continue;
      const [a,b]=ends;
      r.prosperity=Math.max(0,Math.min(100,r.prosperity
        +(this.routeProsperityTarget(r)-r.prosperity)*0.08
        +(this.routeRoll(r,277)-0.5)*1.6));
      const roadAvg=(this.infraLevel(a,'road')
        +this.infraLevel(b,'road'))/2;
      const escortAvg=(this.escortLevel(a)+this.escortLevel(b))/2;
      const tripP=Math.max(0.03,Math.min(0.32,
        0.05+r.prosperity/650+roadAvg*0.014+escortAvg*0.008));
      if(this.routeRoll(r,281)>=tripP)continue;
      const first=(this.stats.caravans||0)===0;
      this.stats.caravans=(this.stats.caravans||0)+1;
      r.trips++;r.lastYear=this.year;
      const price=(this.market&&Number.isFinite(this.market.priceIndex))
        ?this.market.priceIndex:1;
      const cargo=Math.min(TRADE_CARGO_CAP,Math.round(
        (45+r.prosperity*2.1+(a.tier+b.tier)*34)*price));
      const safety=this.routeSafety(r);
      const robP=Math.max(TRADE_ROB_MIN,Math.min(TRADE_ROB_MAX,
        (100-safety)/100*0.42-escortAvg*0.012));
      const robbed=this.routeRoll(r,283)<robP;
      // 正道護鏢剿匪：轄地正道（或天下最強正道）依鏢局/安全擊退劫匪
      let guard=null;
      for(const v of ends){const o=this.townOwner(v);
        if(o&&!o.evil&&(!guard||(o.prestige||0)>(guard.prestige||0)))guard=o;}
      if(!guard)guard=(this.sects||[]).filter(x=>!x.evil)
        .sort((x,y)=>(y.prestige||0)-(x.prestige||0))[0]||null;
      const repelled=robbed&&guard
        &&this.routeRoll(r,293)<Math.min(0.55,0.12+escortAvg*0.07
          +safety*0.002);
      if(!robbed||repelled){
        this.stats.caravanSuccess=(this.stats.caravanSuccess||0)+1;
        r.success++;
        if(repelled){
          this.stats.caravanRepels=(this.stats.caravanRepels||0)+1;
          guard.fame=(guard.fame||0)+1;this.addKarma(guard,1.5,0);
          if(this.year-towns.lastCaravanLogYear>=15){
            towns.lastCaravanLogYear=this.year;
            this.log('⚔ 護鏢剿匪：'+a.name+'⇄'+b.name
              +'商隊途中遇劫，【'+guard.name
              +'】修士與鏢師合力擊退劫匪、貨物無損，商旅稱頌。','good');
          }
        }
        let relief=false;
        for(const v of ends){
          const lowGrain=(v.granary||0)<38;
          if(lowGrain)relief=true;
          v.granary=Math.min(100,(v.granary||0)
            +(lowGrain?2+(38-(v.granary||0))*0.12:0.8)); // 低糧時賑糧價值更高（封頂約 +6.5）
          v.welfare=Math.min(TOWN_WELFARE_MAX,(v.welfare||55)
            +Math.min(0.18,0.04+r.prosperity/600));
          v.unrest=Math.max(0,(v.unrest||0)-0.4);
        }
        if(this.market){
          this.market.prosperity=Math.min(230,
            this.market.prosperity+0.05+r.prosperity/1200);
          this.stats.marketVolume=(this.stats.marketVolume||0)+cargo;
        }
        if(relief){
          this.stats.caravanReliefs=(this.stats.caravanReliefs||0)+1;
          const hungry=ends.find(v=>(v.granary||0)<36);
          if(hungry&&this.year-towns.lastCaravanReliefYear>=20){
            towns.lastCaravanReliefYear=this.year;
            this.log('🐎 商隊賑糧：'+a.name+'⇄'+b.name
              +'商隊滿載糧秣抵達，'+hungry.name
              +'糧倉得補、米價回落，百姓感念商旅義舉。','good');
          }
        }
        // 奇貨：偶攜靈藥/法寶材料，益目的地轄地宗門（封頂小量）
        if(this.routeRoll(r,307)<0.03){
          const ownerB=this.townOwner(b)||this.townOwner(a);
          if(ownerB){
            this.stats.rareGoods=(this.stats.rareGoods||0)+1;
            const herb=this.routeRoll(r,311)<0.6;
            if(herb)ownerB.pills=(ownerB.pills||0)+3;
            else ownerB.artifacts=(ownerB.artifacts||0)+1;
            if(this.year-towns.lastRareGoodsYear>=25){
              towns.lastRareGoodsYear=this.year;
              this.log('🎁 商隊奇貨：'+a.name+'⇄'+b.name+'商隊攜來'
                +(herb?'珍稀靈藥':'法寶材料')+'，【'+ownerB.name
                +'】重金購得，坊市傳為佳話。','good');
            }
          }
        }
        if(first)this.log('🐎 天下商路開通：首支商隊自'+a.name+'啟程、'
          +'平安抵達'+b.name+'，貨值 '+cargo.toLocaleString()
          +' 靈石，郡縣通商自此漸興。','major');
      }else{
        this.stats.caravanRobbed=(this.stats.caravanRobbed||0)+1;
        r.robbed++;
        const loss=Math.min(cargo,Math.round(cargo
          *(0.35+this.routeRoll(r,313)*0.35)
          *(1-escortAvg*0.06)));
        this.stats.caravanLoss=(this.stats.caravanLoss||0)+loss;
        for(const v of ends){
          v.unrest=Math.min(100,(v.unrest||0)+0.8);
          v.welfare=Math.max(TOWN_WELFARE_MIN,(v.welfare||55)-0.2);
        }
        if(this.market){
          this.market.shock=Math.min(60,(this.market.shock||0)+1);
          this.market.prosperity=Math.max(30,this.market.prosperity-0.3);
        }
        // 劫匪判定：魔道轄地多魔修劫鏢；人妖交惡時妖族劫鏢；餘為山匪
        const evilOwner=ends.map(v=>this.townOwner(v)).find(o=>o&&o.evil);
        const demonRob=!evilOwner&&this.demonCourt
          &&Number.isFinite(this.demonCourt.relation)
          &&this.demonCourt.relation<-20&&this.routeRoll(r,317)<0.4;
        let robber='山匪';
        if(evilOwner){
          robber='【'+evilOwner.name+'】魔修';
          evilOwner.wealth=(evilOwner.wealth||0)+Math.round(loss*0.5);
          this.addKarma(evilOwner,0,4);
        }else if(demonRob){
          robber='妖族';
          this.demonCourt.relation=Math.max(DEMON_RELATION_MIN,
            this.demonCourt.relation-2);
          const emp=this.demonEmperor?this.demonEmperor():null;
          if(emp)this.addKarma(emp,0,4);
        }
        if(loss>=240&&this.year-towns.lastCaravanLogYear>=12){
          towns.lastCaravanLogYear=this.year;
          this.log('🏴 商隊被劫：'+a.name+'⇄'+b.name+'商隊遭'+robber
            +'劫掠，損失貨值 '+loss.toLocaleString()
            +' 靈石，商旅震恐、坊市受衝擊。','bad');
        }
      }
    }
  }
  /* 工坊等級讀取（畸形/缺失安全回 0） */
  workshopLevel(v){
    const n=v?v.workshop:0;
    return Number.isFinite(n)?Math.max(0,Math.min(WORKSHOP_MAX,Math.floor(n))):0;
  }
  /* 工坊補齊（確定性、不耗 RNG、不寫大事記）：舊存檔無欄位時依
     階級/驛路/民生/國力推導（大城百工較盛，郡城至少 Lv.1、王都
     至少 Lv.2，不薄於新世界），已有值夾界；事件冷卻缺失補 0。 */
  ensureWorkshop(v){
    const dyn=(this.dynasty&&Number.isFinite(this.dynasty.prosperity))
      ?this.dynasty.prosperity:1;
    if(!Number.isFinite(v.workshop)){
      const jitter=((((v.id||1)*2654435761^0x9fb21c65)>>>0)%100)/100;
      v.workshop=Math.max(0,Math.min(WORKSHOP_MAX,Math.floor(
        (v.tier||0)*0.55+this.infraLevel(v,'road')*0.18
        +((v.welfare||55)-52)/36+(dyn-0.9)*1.1+jitter*0.9-0.45)));
      if((v.tier||0)>=4)v.workshop=Math.max(2,v.workshop);
      else if((v.tier||0)>=3)v.workshop=Math.max(1,v.workshop);
    }
    v.workshop=Math.max(0,Math.min(WORKSHOP_MAX,Math.floor(v.workshop)));
    if(!Number.isFinite(v.workshopCooldownUntil))v.workshopCooldownUntil=0;
    if(!Number.isFinite(v.craftCooldownUntil))v.craftCooldownUntil=0;
    if(!Number.isFinite(v.levyCooldownUntil))v.levyCooldownUntil=0;
    return v.workshop;
  }
  /* 工坊目標等級：階級/坊市/驛路/商路繁榮/民生為底，正道護
     工匠、訂農具扶持百工，魔道強徵兵器、工坊凋零，貪腐傷
     工匠，王都百工輻輳。 */
  workshopTarget(v){
    const dyn=(this.dynasty&&this.dynasty.prosperity)||1;
    const mkt=(this.market&&this.market.prosperity)||100;
    const owner=this.townOwner(v);
    const routeP=(this.towns&&Number.isFinite(this.towns.avgRouteProsperity))
      ?this.towns.avgRouteProsperity:45;
    const t=(v.tier||0)*0.55+this.infraLevel(v,'road')*0.18
      +(dyn-0.9)*1.2+(mkt-100)/110+((v.welfare||55)-55)/60
      +(routeP-45)*0.006
      -Math.max(0,this.corruptionOf(v)-45)*0.012
      +(owner?(owner.evil?-0.85:0.35):0)+(v.tier===4?0.6:0)
      +((v.unrest||0)>=65?-0.3:0);
    return Math.max(0,Math.min(WORKSHOP_MAX,t));
  }
  /* 百工產出 0–100（即時派生、純函數不耗 RNG）：工坊/階級/驛路/
     商路繁榮/民生助之，災年天時傷之（貪腐經工坊目標等級間接
     傷之，不直接扣產出，免與吏治民生扣減疊加）。 */
  craftOutput(v){
    const routeP=(this.towns&&Number.isFinite(this.towns.avgRouteProsperity))
      ?this.towns.avgRouteProsperity:45;
    const ck=this.climate&&this.climate.kind;
    const climateAdj={fair:6,normal:0,drought:-7,rain:-6,cold:-6,heat:-5}[ck]||0;
    return Math.max(0,Math.min(100,8+this.workshopLevel(v)*11
      +(v.tier||0)*4+this.infraLevel(v,'road')*2.2
      +(routeP-45)*0.18+((v.welfare||55)-55)*0.12+climateAdj));
  }
  /* 百工工坊年結算（townYear 內，商路結算之後）：工坊興建/荒廢
     同鏢局節奏（差距遲滯＋12 年冷卻，僅重大興建/高級荒廢入
     大事記）；農具推廣（工坊 Lv.3+）小助糧倉民生；名匠誕生
     （Lv.4+，40 年冷卻）偶益轄地正道宗門小量法寶/靈石；礦難/
     工坊走水（Lv.2+，30 年冷卻）損工坊 1 級與糧倉，醫館/鏢局
     減災，正道賑濟得聲望善業、魔道坐視結惡業；魔道強徵兵器
     （Lv.2+，12 年冷卻）得小量靈石、民怨積、結惡業。皆不傷
     人口，確定性雜湊不耗 RNG。 */
  craftYear(){
    const towns=this.ensureTownState();
    const dyn=(this.dynasty&&this.dynasty.prosperity)||1;
    const ck=this.climate&&this.climate.kind;
    for(const v of this.villages||[]){
      this.ensureWorkshop(v);
      const owner=this.townOwner(v);
      const level=v.workshop,target=this.workshopTarget(v);
      const roll=this.climateRoll(v,331);
      if(level<target-0.6&&this.year>=(v.workshopCooldownUntil||0)
        &&roll<0.045+(target-level)*0.03){
        v.workshop=level+1;v.workshopCooldownUntil=this.year+12;
        this.stats.workshopBuilt=(this.stats.workshopBuilt||0)+1;
        if(v.workshop>=WORKSHOP_MAX||(v.tier===4&&v.workshop>=4))
          this.log('🔨 工坊興盛：'+v.name+'【工坊】擴至 Lv.'+v.workshop
            +'，礦冶織造、百工雲集，農具兵器甲於一方。','good');
      }else if(level>target+1.2){
        const decayP=0.03+((v.unrest||0)>=60?0.03:0)
          +(dyn<0.88?0.025:0)+(owner&&owner.evil?0.02:0);
        if(roll<decayP){
          v.workshop=level-1;
          this.stats.workshopDecayed=(this.stats.workshopDecayed||0)+1;
          if(level>=4)
            this.log('🏚 工坊凋零：'+v.name+'【工坊】爐火漸熄、工匠星散，'
              +'降至 Lv.'+v.workshop+'，百工為之蕭條。','bad');
        }
      }
      const lv=v.workshop;
      // 農具推廣：工坊興盛之城，新式農具助耕（封頂小助，不刷屏）
      if(lv>=3&&this.year>=(v.craftCooldownUntil||0)
        &&this.climateRoll(v,337)<0.012+(lv-3)*0.006){
        v.craftCooldownUntil=this.year+15;
        this.stats.farmTools=(this.stats.farmTools||0)+1;
        v.granary=Math.min(100,(v.granary||0)+2.5+lv*0.5);
        v.welfare=Math.min(TOWN_WELFARE_MAX,(v.welfare||55)+0.15);
        v.unrest=Math.max(0,(v.unrest||0)-0.5);
        if(this.year-towns.lastCraftLogYear>=20){
          towns.lastCraftLogYear=this.year;
          this.log('🌾 農具推廣：'+v.name+'工坊鑄造新式農具遍及鄉里，'
            +'深耕易耨、倉廩漸實，農人稱便。','good');
        }
      }
      // 名匠誕生：高級工坊偶出名匠，轄地正道得其器（封頂小量）
      if(lv>=4&&this.year>=(v.craftCooldownUntil||0)
        &&this.climateRoll(v,347)<0.003+(lv-4)*0.002){
        v.craftCooldownUntil=this.year+40;
        this.stats.masterCraftsmen=(this.stats.masterCraftsmen||0)+1;
        if(owner&&!owner.evil){
          if(this.climateRoll(v,349)<0.6)
            owner.artifacts=(owner.artifacts||0)+1;
          else owner.wealth=(owner.wealth||0)+45;
          owner.fame=(owner.fame||0)+1;
          this.log('⚒ 名匠誕生：'+v.name+'工坊名匠鑄成寶器，【'+owner.name
            +'】重金禮聘、護其爐火，百工爭相拜師。','good');
        }else{
          if(this.market)this.market.prosperity=Math.min(230,
            this.market.prosperity+0.2);
          this.log('⚒ 名匠誕生：'+v.name+'工坊名匠技驚四座，'
            +'所鑄器物遠銷郡縣，坊市傳為佳話。','good');
        }
      }
      // 礦難/工坊走水：損工坊與糧倉（醫館/鏢局減災），不傷人口
      if(lv>=2&&this.year>=(v.craftCooldownUntil||0)){
        const clinic=this.infraLevel(v,'clinic');
        const escort=this.escortLevel(v);
        const accP=Math.max(0.0008,0.0022+lv*0.0006
          +Math.max(0,this.corruptionOf(v)-50)*0.00004
          +(owner&&owner.evil?0.0015:0)
          +((ck==='heat'||ck==='drought')?0.001:0)
          -clinic*0.0004-escort*0.0003);
        if(this.climateRoll(v,353)<accP){
          v.craftCooldownUntil=this.year+30;
          this.stats.workshopAccidents=(this.stats.workshopAccidents||0)+1;
          v.workshop=Math.max(0,lv-1);
          const mitigated=clinic>=3||escort>=3;
          v.granary=Math.max(0,(v.granary||0)-(mitigated?2:4.5));
          v.welfare=Math.max(TOWN_WELFARE_MIN,(v.welfare||55)
            -(mitigated?0.5:1.1));
          v.unrest=Math.min(100,(v.unrest||0)+(mitigated?1.5:3));
          const fire=this.climateRoll(v,359)<0.5;
          if(owner&&!owner.evil){
            owner.fame=(owner.fame||0)+1.5;this.addKarma(owner,3,0);
            v.unrest=Math.max(0,v.unrest-1.5);
            this.log('⛏ '+(fire?'工坊走水':'礦難')+'：'+v.name
              +(fire?'工坊夜半走水、爐房焚毀':'礦洞崩塌、工坊停工')
              +'，【工坊】降至 Lv.'+v.workshop+'；【'+owner.name
              +'】修士救火賑濟、安置工匠，民心稍安。','bad');
          }else if(owner&&owner.evil){
            this.addKarma(owner,0,3);
            this.log('⛏ '+(fire?'工坊走水':'礦難')+'：'+v.name
              +(fire?'工坊夜半走水、爐房焚毀':'礦洞崩塌、工坊停工')
              +'，【工坊】降至 Lv.'+v.workshop+'；【'+owner.name
              +'】魔修坐視不理，工匠怨聲載道。','bad');
          }else{
            this.log('⛏ '+(fire?'工坊走水':'礦難')+'：'+v.name
              +(fire?'工坊夜半走水、爐房焚毀':'礦洞崩塌、工坊停工')
              +'，【工坊】降至 Lv.'+v.workshop
              +'，鄉里合力善後，百工元氣大傷。','bad');
          }
        }
      }
      // 強徵兵器：魔道轄地工坊被迫鑄兵（得小利、積民怨、結惡業）
      if(owner&&owner.evil&&lv>=2&&this.year>=(v.levyCooldownUntil||0)
        &&this.climateRoll(v,367)<0.02){
        v.levyCooldownUntil=this.year+12;
        this.stats.weaponLevies=(this.stats.weaponLevies||0)+1;
        owner.wealth=(owner.wealth||0)+Math.min(90,15+lv*12);
        v.unrest=Math.min(100,(v.unrest||0)+2.5);
        v.welfare=Math.max(TOWN_WELFARE_MIN,(v.welfare||55)-0.6);
        this.addKarma(owner,0,3);
        if(this.year-towns.lastWeaponLevyLogYear>=15){
          towns.lastWeaponLevyLogYear=this.year;
          this.log('⚔ 強徵兵器：【'+owner.name+'】魔修強徵'+v.name
            +'工坊日夜鑄兵，工匠敢怒不敢言，民怨暗積。','bad');
        }
      }
    }
  }
  townWelfareTarget(v){
    const dyn=(this.dynasty&&this.dynasty.prosperity)||1;
    const mkt=(this.market&&this.market.prosperity)||100;
    const owner=this.townOwner(v);
    const calamity=this.calamity&&this.calamity.phase==='active'
      ?-Math.min(12,4*(this.calamity.intensity||1))
      :this.calamity&&this.calamity.phase==='omen'?-4:0;
    const infraBonus=Math.min(INFRA_WELFARE_CAP,
      this.infraLevel(v,'water')*0.085+this.infraLevel(v,'clinic')*0.11
      +this.infraLevel(v,'road')*0.12+this.infraLevel(v,'reserve')*0.06);
    const faithBonus=(owner&&owner.evil)
      ?-Math.min(0.5,this.templeLevel(v)*0.06
        +Math.max(0,this.incenseOf(v)-55)*0.003) // 淫祠惑眾傷民生（封頂）
      :Math.min(FAITH_WELFARE_CAP,this.templeLevel(v)*0.08
        +Math.max(0,this.incenseOf(v)-50)*0.004); // 香火安民助民生（封頂）
    const officialsBonus=Math.min(EXAM_WELFARE_CAP,
      Math.max(0,this.officialsOf(v)-60)*0.025)
      -Math.min(0.7,Math.max(0,this.corruptionOf(v)-45)*0.014); // 清廉吏治助民生，貪腐傷之（封頂）
    const tradeBonus=Math.max(-0.2,Math.min(TRADE_WELFARE_CAP,
      this.escortLevel(v)*0.055
      +(((this.towns&&this.towns.avgRouteProsperity)||45)-45)*0.004)); // 商路通商助民生（封頂）
    const craftBonus=(owner&&owner.evil)
      ?-Math.min(0.3,this.workshopLevel(v)*0.04) // 魔道強徵鑄兵，工坊傷民生（封頂）
      :Math.max(-0.15,Math.min(CRAFT_WELFARE_CAP,
        this.workshopLevel(v)*0.05+(this.craftOutput(v)-45)*0.002)); // 百工產出助民生（封頂）
    return Math.max(TOWN_WELFARE_MIN,Math.min(TOWN_WELFARE_MAX,
      42+dyn*16+Math.min(14,mkt/100*9)+Math.min(3,v.tier)*2.5+infraBonus
      +officialsBonus+faithBonus+tradeBonus+craftBonus
    -Math.min(1,v.pop/v.capacity)*10+v.granary*0.08
      +(owner?(owner.evil?-7:6+Math.min(4,owner.arrayLevel||0)):0)
      +(v.tier===4?6:0)+calamity));
  }
  townNoise(v,salt){ // 確定性雜湊噪聲（-0.5..0.5）：不耗 RNG，不擾動既有隨機串流
    let h=(Math.imul(v.id||1,2654435761)^Math.imul(this.year+1,40503)
      ^Math.imul(salt||1,2246822519))>>>0;
    h^=h>>>13;h=Math.imul(h,3266489917)>>>0;h^=h>>>16;
    return h/4294967296-0.5;
  }
  townYear(){
    const towns=this.ensureTownState();
    this.infraYear(); // 水利/義倉/醫館/驛路興建與衰敗（本年民生結算前）
    this.academyYear(); // 書院興廢/官員貪腐漂移/貪腐案/士子遊學/書院薦才
    this.examYear(); // 科舉（每 3 年）：新科進士注入，官員質素提升
    this.faithYear(); // 香火信仰：廟宇興廢/香火漂移/供奉願力/顯靈/淫祠禍亂
    this.tradeYear(); // 商隊鏢局：鏢局興廢/商路繁榮/商隊往來被劫剿匪
    this.craftYear(); // 百工工坊：工坊興廢/農具推廣/名匠/礦難走水/強徵兵器
    for(const v of this.villages){
      const owner=this.townOwner(v);
      // 階級升降（遲滯：降級門檻 72%、升降間隔至少 30 年；
      // 容量獎勵只在首度達到該階時給，避免升降循環刷容量）
      if(v.tier<4&&this.year-v.tierSince>=30){
        const desired=this.townTierForPop(v.pop);
        if(desired>v.tier){
          v.tier=desired;v.tierSince=this.year;
          if(desired>v.peakTier){v.peakTier=desired;v.capacity*=1.04;}
          this.stats.townPromotions++;
          this.log('🏙 郡縣升格：'+v.name+'人口達 '+Math.round(v.pop).toLocaleString()
            +'，'+(this.dynasty?this.dynasty.name:'王朝')+'敕封為【'+TOWN_TIERS[desired].name+'】，市井漸興、商旅輻輳。',
            desired>=3?'major':'good');
        }else if(v.tier>0&&v.pop<TOWN_TIERS[v.tier].pop*0.72){
          v.tier--;v.tierSince=this.year;this.stats.townDemotions++;
          this.log('🏚 郡縣衰落：'+v.name+'人口凋零至 '+Math.round(v.pop).toLocaleString()
            +'，降為【'+TOWN_TIERS[v.tier].name+'】，昔日繁華不再。','bad');
        }
      }
      // 民生向目標緩慢靠攏；糧倉隨民生/國力豐歉；民怨隨民生與轄地正邪
      v.welfare=Math.max(TOWN_WELFARE_MIN,Math.min(TOWN_WELFARE_MAX,
        v.welfare+(this.townWelfareTarget(v)-v.welfare)*0.05+this.townNoise(v,1)*0.6));
      const dyn=(this.dynasty&&this.dynasty.prosperity)||1;
      v.granary=Math.max(0,Math.min(100,v.granary+(v.welfare-44)*0.06
        +(dyn-0.9)*1.2-Math.min(3,v.tier)*0.15+this.townNoise(v,2)*1.6
        +(this.officialsOf(v)-50)*0.004
        -Math.max(0,this.corruptionOf(v)-50)*0.003)); // 官員善治糧倉，貪腐耗之（封頂約 ±0.18/年）
      let unrestDelta=v.welfare<42?(42-v.welfare)*0.07
        :v.welfare>62?-(v.welfare-62)*0.10-0.25:-0.08;
      if(owner&&owner.evil)unrestDelta+=0.12; // 魔道轄地苛政，民怨漸積
      unrestDelta-=this.infraLevel(v,'road')*0.003
        +this.infraLevel(v,'clinic')*0.002; // 驛路通商/醫館防疫，民怨緩解（封頂 -0.025）
      unrestDelta-=Math.max(0,this.officialsOf(v)-50)*0.0008; // 清廉吏治緩民怨（封頂 -0.04）
      unrestDelta+=Math.max(0,this.corruptionOf(v)-50)*0.0012; // 貪腐積民怨（封頂 +0.06）
      if(owner&&owner.evil)
        unrestDelta+=Math.min(0.03,this.templeLevel(v)*0.004); // 淫祠惑眾積民怨（封頂 +0.03）
      else
        unrestDelta-=Math.min(0.028,this.templeLevel(v)*0.002
          +Math.max(0,this.incenseOf(v)-55)*0.0004); // 香火安民緩民怨（封頂 -0.028）
      if(this.calamity&&this.calamity.phase==='active')
      unrestDelta+=0.3*(this.calamity.intensity||1);
      v.unrest=Math.max(0,Math.min(100,v.unrest+unrestDelta));
      // 饑荒與賑災（糧倉見底才觸發，冷卻 30 年，損失封頂 1.5%）
      if(v.granary<=5&&this.year>=v.townCooldownUntil&&this.chance(0.15)){
        v.townCooldownUntil=this.year+30;
        const outsideRelief=(owner&&!owner.evil)
          ||(this.market.prosperity>=115)||dyn>=0.95;
        const useReserve=!outsideRelief&&this.infraLevel(v,'reserve')>=2;
        const relieved=useReserve||outsideRelief;
        if(relieved){
          v.granary=55;
          v.welfare=Math.min(TOWN_WELFARE_MAX,
            v.welfare+4+Math.min(1.5,this.officialsOf(v)/60)); // 官員質素佳，賑災更有效（封頂 +1.5）
          v.unrest=Math.max(0,v.unrest-10-Math.min(4,this.officialsOf(v)/25));
          this.stats.townReliefs++;
          if(useReserve){ // 義倉開倉：消耗 1 級積穀，無外援時凡人自救
            v.infra.reserve-=1;
            this.stats.infraReliefs=(this.stats.infraReliefs||0)+1;
          }else if(owner&&!owner.evil){owner.fame=(owner.fame||0)+3;this.addKarma(owner,3,0);}
          this.log('🍚 賑災安民：'+v.name+'糧倉見底，'
            +(useReserve?'鄉里義倉開倉放糧（義倉降至 Lv.'+v.infra.reserve+'）'
            :owner&&!owner.evil?'【'+owner.name+'】開倉放糧、修士護送賑糧'
            :dyn>=1.05?(this.dynasty.name+'朝廷撥糧賑濟'):'坊市商賈平糶濟民')
            +'，百姓感念，民怨稍平。','good');
        }else{
          const loss=Math.round(v.pop*0.015);
          v.pop=Math.max(80,v.pop-loss);v.granary=16;
          v.unrest=Math.min(100,v.unrest+10);this.stats.townFamines++;
          this.addRegionShock(v.x,v.y,16,'famine'); // 饑荒州糧價/丹藥價衝擊
          this.log('🌾 饑荒：'+v.name+'連年歉收、糧倉見底，餓殍流離 '+loss.toLocaleString()
            +' 人，民怨沸騰。','bad');
        }
      }
      // 民變與安撫（民怨爆表才觸發，冷卻 30 年，損失封頂 2%）
      if(v.unrest>=90&&this.year>=v.townCooldownUntil){
        v.townCooldownUntil=this.year+30;
        if(owner&&!owner.evil&&this.chance(0.55)){
          v.unrest=42;v.welfare=Math.min(TOWN_WELFARE_MAX,v.welfare+5);
          v.granary=Math.min(100,v.granary+12);this.stats.townReliefs++;
          owner.fame=(owner.fame||0)+5;this.addKarma(owner,5,0);
          this.log('🕊 安撫民變：'+v.name+'民怨沸騰，【'+owner.name+'】修士入城賑濟安撫、懲治貪官，化干戈於未起，百姓立生祠祀之。','good');
        }else{
          const loss=Math.round(v.pop*0.02);
          v.pop=Math.max(80,v.pop-loss);v.unrest=45;
          v.welfare=Math.max(TOWN_WELFARE_MIN,v.welfare-6);
          if(this.dynasty)this.dynasty.prosperity=Math.max(0.8,this.dynasty.prosperity-0.008);
          this.market.shock=Math.min(60,(this.market.shock||0)+4);
          this.addRegionShock(v.x,v.y,12,'uprising');
          this.stats.townUprisings++;
          this.log('🔥 民變：'+v.name+'民怨積至爆發，百姓揭竿而起，死傷流離 '
            +loss.toLocaleString()+' 人，'+(this.dynasty?this.dynasty.name:'王朝')
            +'朝廷震動、坊市受衝擊。','major');
        }
      }
    }
    // 定都/遷都：王都唯一；遷都需新城人口逾舊都 30% 且舊都已立至少 100 年
    const largest=[...this.villages].sort((a,b)=>b.pop-a.pop)[0];
    const capital=this.villages.find(v=>v.id===towns.capitalId)||null;
    if(largest&&largest.pop>=TOWN_TIERS[4].pop){
      if(!capital){
        towns.capitalId=largest.id;towns.capitalSince=this.year;
        largest.tier=4;largest.peakTier=4;largest.tierSince=this.year;
        this.log('👑 定都：'+(this.dynasty?this.dynasty.name:'王朝')+'定都'+largest.name
          +'（人口 '+Math.round(largest.pop).toLocaleString()
          +'），敕封【王都】，萬民來朝、市井鼎盛。','major');
      }else if(largest.id!==capital.id&&largest.pop>capital.pop*1.3
      &&this.year-towns.capitalSince>=100){
        capital.tier=3;capital.tierSince=this.year;
        towns.capitalId=largest.id;towns.capitalSince=this.year;
        largest.tier=4;largest.peakTier=4;largest.tierSince=this.year;
        this.stats.capitalMoves++;
        this.log('👑 遷都：'+largest.name+'人口逾舊都'+capital.name
          +'三成，'+(this.dynasty?this.dynasty.name:'王朝')+'遷都於此，'
          +capital.name+'降為郡城。','major');
      }
    }
    // 流民遷徙：困苦之地向安樂之城緩慢流動（15 年至多一次、封頂 1%）
    if(this.year-towns.lastMigrationYear>=15){
      const worst=[...this.villages].filter(v=>v.unrest>=60&&v.welfare<=45)
        .sort((a,b)=>b.unrest-a.unrest)[0];
      const best=[...this.villages].filter(v=>v.welfare>=65&&v.unrest<=30)
        .sort((a,b)=>b.welfare-a.welfare)[0];
      if(worst&&best&&worst.id!==best.id){
        const move=Math.min(Math.round(worst.pop*0.01),800);
        if(move>=50){
          worst.pop=Math.max(80,worst.pop-move);best.pop+=move;
          worst.unrest=Math.max(0,worst.unrest-8);
          best.unrest=Math.min(100,best.unrest+3);
          towns.lastMigrationYear=this.year;this.stats.townMigrations++;
          this.log('🧳 流民遷徙：'+worst.name+'民不聊生，'+move.toLocaleString()
            +' 名百姓扶老攜幼遷往安樂的'+best.name+'，另謀生路。','');
        }
      }
    }
    this.ensureTownState(); // 重算平均民生/流入倍率（本年變化即時反映）
    if(this.dynasty) // 民生回饋國力（年漂移封頂 ±0.0024，不改既有國力範圍）
    this.dynasty.prosperity=Math.max(0.8,Math.min(1.25,
      this.dynasty.prosperity+Math.max(-0.0024,Math.min(0.0024,
      (towns.avgWelfare-55)*0.00006))));
  }
  /* 面板資料（有界）：階級分布＋王都＋人口前 8 城＋民怨前 3 困苦之地。 */
  townPanelData(){
    const towns=this.ensureTownState();
    const counts=[0,0,0,0,0];
    for(const v of this.villages)counts[v.tier]++;
    const row=v=>{const owner=this.townOwner(v);return {
        id:v.id,name:v.name,tier:v.tier,tierName:TOWN_TIERS[v.tier].name,
          icon:TOWN_TIERS[v.tier].icon,pop:Math.round(v.pop),
          welfare:Math.round(v.welfare),unrest:Math.round(v.unrest),
          granary:Math.round(v.granary),
          infra:{water:this.infraLevel(v,'water'),
            reserve:this.infraLevel(v,'reserve'),
            clinic:this.infraLevel(v,'clinic'),
            road:this.infraLevel(v,'road')},
          academy:this.academyLevel(v),
          temple:this.templeLevel(v),escort:this.escortLevel(v),
          workshop:this.workshopLevel(v),
          craftOutput:Math.round(this.craftOutput(v)),
          incense:Math.round(this.incenseOf(v)),
          officials:Math.round(this.officialsOf(v)),
          corruption:Math.round(this.corruptionOf(v)),
          ownerName:owner?owner.name:null,ownerEvil:!!(owner&&owner.evil)};};
    const capital=this.villages.find(v=>v.id===towns.capitalId)||null;
    return {
      counts,avgWelfare:Math.round(towns.avgWelfare),
        avgUnrest:Math.round(towns.avgUnrest),
        awakenFactor:towns.awakenFactor,
        dynastyName:this.dynasty?this.dynasty.name:null,
        dynastyProsperity:this.dynasty?this.dynasty.prosperity:1,
        capital:capital?row(capital):null,
        top:[...this.villages].sort((a,b)=>b.pop-a.pop).slice(0,8).map(row),
        troubled:[...this.villages].filter(v=>v.unrest>=55)
        .sort((a,b)=>b.unrest-a.unrest).slice(0,3).map(row),
        promotions:this.stats.townPromotions||0,
        demotions:this.stats.townDemotions||0,
        famines:this.stats.townFamines||0,reliefs:this.stats.townReliefs||0,
        uprisings:this.stats.townUprisings||0,
        migrations:this.stats.townMigrations||0,
        capitalMoves:this.stats.capitalMoves||0,
        infraAvg:Object.fromEntries(Object.keys(INFRA_KINDS).map(k=>[k,
          this.villages.length?this.villages.reduce(
            (sum,v)=>sum+this.infraLevel(v,k),0)/this.villages.length:0])),
        infraBuilt:this.stats.infraBuilt||0,
        infraDamaged:this.stats.infraDamaged||0,
        infraDecayed:this.stats.infraDecayed||0,
        infraReliefs:this.stats.infraReliefs||0,
        academyAvg:towns.avgAcademy,officialsAvg:Math.round(towns.avgOfficials),
        corruptionAvg:Math.round(towns.avgCorruption),
        examFactor:towns.examFactor,
        exam:{lastYear:towns.exam.lastYear,
          lastTopName:towns.exam.lastTopName,
          lastTopTown:towns.exam.lastTopTown,
          lastCandidates:towns.exam.lastCandidates,
          lastQuality:towns.exam.lastQuality,
          nextYear:this.year+(EXAM_PERIOD-this.year%EXAM_PERIOD)},
        examsHeld:this.stats.examsHeld||0,
        examCandidates:this.stats.examCandidates||0,
        topScholars:this.stats.examTopScholars||0,
        corruptionCases:this.stats.corruptionCases||0,
        scholarMigrations:this.stats.scholarMigrations||0,
        academyDisciples:this.stats.academyDisciples||0,
        academyBuilt:this.stats.academyBuilt||0,
        academyDecayed:this.stats.academyDecayed||0,
        templeAvg:towns.avgTemple,incenseAvg:Math.round(towns.avgIncense),
        faithFactor:towns.faithFactor,
        templeBuilt:this.stats.templeBuilt||0,
        templeDecayed:this.stats.templeDecayed||0,
        miracles:this.stats.miracles||0,
        cultTroubles:this.stats.cultTroubles||0,
        cultRaids:this.stats.cultRaids||0,
        escortAvg:towns.avgEscort,
        routeProsperityAvg:Math.round(towns.avgRouteProsperity),
        routeSafetyAvg:Math.round(towns.avgRouteSafety),
        tradeFactor:towns.tradeFactor,
        routeCount:towns.tradeRoutes.length,
        topRoutes:[...towns.tradeRoutes]
          .sort((x,y)=>y.prosperity-x.prosperity).slice(0,5)
          .map(r=>{const ends=this.routeEnds(r);return {
            aName:ends?ends[0].name:'?',bName:ends?ends[1].name:'?',
            prosperity:Math.round(r.prosperity),
            safety:Math.round(this.routeSafety(r)),
            trips:r.trips,success:r.success,robbed:r.robbed};}),
        escortBuilt:this.stats.escortBuilt||0,
        escortDecayed:this.stats.escortDecayed||0,
        caravans:this.stats.caravans||0,
        caravanSuccess:this.stats.caravanSuccess||0,
        caravanRobbed:this.stats.caravanRobbed||0,
        caravanRepels:this.stats.caravanRepels||0,
        caravanReliefs:this.stats.caravanReliefs||0,
        rareGoods:this.stats.rareGoods||0,
        caravanLoss:this.stats.caravanLoss||0,
        workshopAvg:towns.avgWorkshop,
        craftOutputAvg:Math.round(towns.avgCraftOutput),
        craftFactor:towns.craftFactor,
        workshopBuilt:this.stats.workshopBuilt||0,
        workshopDecayed:this.stats.workshopDecayed||0,
        farmTools:this.stats.farmTools||0,
        masterCraftsmen:this.stats.masterCraftsmen||0,
        workshopAccidents:this.stats.workshopAccidents||0,
        weaponLevies:this.stats.weaponLevies||0,
        wishTop:(()=>{const top=[...(this.sects||[])]
          .sort((a,b)=>(b.wishPower||0)-(a.wishPower||0))[0];
          return top&&(top.wishPower||0)>=1
            ?{name:top.name,evil:!!top.evil,
              wishPower:Math.round(top.wishPower)}:null;})(),
    };
  }

  /* ============ 天時四季・旱澇蝗疫 ============ */
  /* 確定性均勻雜湊 0..1（不耗 RNG）：既有 townNoise 因有號
     32 位元實際範圍為 -1..0，故 +1 正規化（不改 townNoise 本身，
     免擾動城鎮既有平衡）。 */
  climateRoll(v,salt){
    return Math.max(0,Math.min(1,this.townNoise(v,salt)+1));
  }
  climateRegionOf(v){ // 依聚落位置分區：南北緯度優先，其次東西，中間為中原
    if(v.y<H/3)return 'north';
    if(v.y>=H*2/3)return 'south';
    if(v.x<W/3)return 'west';
    if(v.x>=W*2/3)return 'east';
    return 'central';
  }
  /* 分區暴露倍率：天時直接查表；災害旱災同久旱、洪澇同霪雨，
     蝗災偏中原/北境糧區，疫病偏南疆/東陲人口稠密之地。 */
  climateExposure(kind,region){
    const r=CLIMATE_REGIONS[region]||CLIMATE_REGIONS.central;
    if(kind==='locust')return {north:1.25,south:0.85,west:0.9,east:1,central:1.3}[region]||1;
    if(kind==='plague')return {north:0.85,south:1.2,west:0.9,east:1.15,central:1.1}[region]||1;
    const ck=kind==='flood'?'rain':kind;
    return (r.exp&&r.exp[ck])||1;
  }
  /* 初始/舊存檔天時推導（確定性）：末法寒冬或靈氣枯竭偏嚴寒，
     靈氣盛世/凡塵盛世/正道昌隆或靈氣濃郁偏風調雨順，
     魔焰滔天或靈氣偏低偏久旱，其餘四季如常。 */
  deriveClimateKind(){
    const ek=this.epoch&&this.epoch.kind;
    const qi=Number.isFinite(this.qi)?this.qi:1;
    if(ek==='winter'||qi<=0.58)return 'cold';
    if(ek==='spirit'||ek==='mortal'||ek==='righteous'||qi>=1.5)return 'fair';
    if(ek==='evil'||qi<0.8)return 'drought';
    return 'normal';
  }
  /* 天時狀態補齊/裁決（確定性、不耗 RNG、不寫大事記、不給功德、
     不選主角）：climate 缺失（舊存檔）時依紀元/靈氣推導，
     since=載入年份；欄位畸形逐項夾值修復。 */
  ensureClimateState(){
    if(!this.stats||typeof this.stats!=='object')this.stats={};
    for(const k of ['climateTransitions','climateDroughts','climateFloods',
      'climateLocusts','climatePlagues','climateReliefs','climateLootings',
      'climateDisasterLoss','climateMaxLossFrac'])
      if(!Number.isFinite(this.stats[k])||this.stats[k]<0)this.stats[k]=0;
    const seedIndex={fair:[0.08,0.05],normal:[0,0],drought:[-0.42,0.22],
      rain:[0.44,0.08],cold:[-0.12,-0.46],heat:[-0.18,0.44]};
    if(!this.climate||typeof this.climate!=='object'||Array.isArray(this.climate)
      ||!CLIMATE_KINDS[this.climate.kind]){
      const kind=this.deriveClimateKind();
      this.climate={kind,since:this.year,
        moisture:seedIndex[kind][0],temp:seedIndex[kind][1],
        candidate:null,candidateStreak:0,
        history:[{kind,since:this.year,until:null,reason:'依紀元/靈氣推導'}],
        recent:[],yearsTracked:0,yearsByKind:{},
        awakenFactor:CLIMATE_KINDS[kind].awaken};
      for(const k of Object.keys(CLIMATE_KINDS))this.climate.yearsByKind[k]=0;
      return this.climate;
    }
    const c=this.climate;
    c.since=Number.isFinite(c.since)?Math.min(c.since,this.year):this.year;
    const seed=seedIndex[c.kind];
    c.moisture=Number.isFinite(c.moisture)
      ?Math.max(-1,Math.min(1,c.moisture)):seed[0];
    c.temp=Number.isFinite(c.temp)?Math.max(-1,Math.min(1,c.temp)):seed[1];
    if(!CLIMATE_KINDS[c.candidate]||c.candidate===c.kind){
      c.candidate=null;c.candidateStreak=0;
    }else c.candidateStreak=Number.isFinite(c.candidateStreak)
      ?Math.max(0,Math.floor(c.candidateStreak)):0;
    c.history=(Array.isArray(c.history)?c.history:[])
      .filter(h=>h&&CLIMATE_KINDS[h.kind]&&Number.isFinite(h.since))
      .map(h=>({kind:h.kind,since:h.since,
        until:Number.isFinite(h.until)?h.until:null,
        reason:typeof h.reason==='string'?h.reason:''}))
      .sort((a,b)=>a.since-b.since).slice(-CLIMATE_HISTORY_CAP);
    const last=c.history[c.history.length-1];
    if(!last||last.kind!==c.kind||last.since!==c.since){
      if(last&&last.until===null)last.until=c.since;
      c.history.push({kind:c.kind,since:c.since,until:null,reason:'天時補記'});
      c.history=c.history.slice(-CLIMATE_HISTORY_CAP);
    }
    c.recent=(Array.isArray(c.recent)?c.recent:[])
      .filter(r=>r&&CLIMATE_DISASTERS[r.kind]&&Number.isFinite(r.year)
        &&typeof r.name==='string')
      .map(r=>({year:r.year,kind:r.kind,name:r.name,
        region:CLIMATE_REGIONS[r.region]?r.region:'central',
        loss:Number.isFinite(r.loss)?Math.max(0,Math.round(r.loss)):0,
        lossFrac:Number.isFinite(r.lossFrac)
          ?Math.max(0,Math.min(CLIMATE_MAX_LOSS_FRAC,r.lossFrac)):0,
        relieved:!!r.relieved,looted:!!r.looted,
        mitigation:Number.isFinite(r.mitigation)
          ?Math.max(0,Math.min(CLIMATE_MITIGATION_CAP,r.mitigation)):0,
        infraDamaged:INFRA_KINDS[r.infraDamaged]?r.infraDamaged:null}))
      .slice(-CLIMATE_RECENT_CAP);
    c.yearsTracked=Number.isFinite(c.yearsTracked)
      ?Math.max(0,Math.floor(c.yearsTracked)):0;
    if(!c.yearsByKind||typeof c.yearsByKind!=='object'
      ||Array.isArray(c.yearsByKind))c.yearsByKind={};
    let trackedSum=0;
    for(const k of Object.keys(CLIMATE_KINDS)){
      c.yearsByKind[k]=Number.isFinite(c.yearsByKind[k])
        ?Math.max(0,Math.floor(c.yearsByKind[k])):0;
      trackedSum+=c.yearsByKind[k];
    }
    if(trackedSum>c.yearsTracked)c.yearsTracked=trackedSum;
    c.awakenFactor=CLIMATE_KINDS[c.kind].awaken; // 依天時重算，不信任存檔值
    return c;
  }
  /* 候選天時判定（不改狀態）：極端天時入門檻嚴、退出門檻寬
     （遲滯帶），多項同時成立取指數絕對值最大者；濕溫適中為
     風調雨順，其餘四季如常。 */
  climateCandidate(){
    const c=this.ensureClimateState();
    const m=c.moisture,t=c.temp,cur=c.kind;
    const extremes=[];
    if(m<(cur==='drought'?-0.22:-0.34))extremes.push(['drought',-m]);
    if(m>(cur==='rain'?0.24:0.36))extremes.push(['rain',m]);
    if(t<(cur==='cold'?-0.24:-0.38))extremes.push(['cold',-t]);
    if(t>(cur==='heat'?0.22:0.34))extremes.push(['heat',t]);
    if(extremes.length)
      return extremes.sort((a,b)=>b[1]-a[1])[0][0];
    const fairNow=cur==='fair';
    if(m>=(fairNow?-0.18:-0.10)&&m<=(fairNow?0.24:0.16)
      &&t>=(fairNow?-0.22:-0.14)&&t<=(fairNow?0.26:0.18))return 'fair';
    return 'normal';
  }
  /* 減災（合計封頂 55%）：護宗大陣主防旱澇蝗、疫病次之；
     煉丹師（＋煉丹房/藥園）主防疫病，靈植師（＋藥園）主防蝗災
     並輔助旱澇。魔道轄地大陣護己不護民，減災打四折。 */
  climateMitigation(v,kind,owner,profCounts){
    // 凡人設施減災（封頂 22%，無主/魔道轄地亦有效——百姓自建自護）
    let infraMit=0;
    if(kind==='plague')infraMit=this.infraLevel(v,'clinic')*0.03
      +this.infraLevel(v,'road')*0.004;
    else if(kind==='locust')infraMit=this.infraLevel(v,'reserve')*0.02
      +this.infraLevel(v,'water')*0.01;
    else infraMit=this.infraLevel(v,'water')*0.025
      +this.infraLevel(v,'reserve')*0.007;
    infraMit=Math.min(INFRA_MITIGATION_CAP,infraMit);
    // 廟宇護城：正祠香火鼎盛偶減災（封頂 5%，合計仍夾 55%）；淫祠不護民
    const faithMit=(owner&&owner.evil)?0:Math.min(FAITH_MITIGATION_CAP,
      this.templeLevel(v)*0.006+Math.max(0,this.incenseOf(v)-60)*0.0005);
    if(!owner)return Math.min(CLIMATE_MITIGATION_CAP,infraMit+faithMit);
    const counts=(profCounts&&profCounts[owner.id])||{};
    const alch=Math.max(counts['煉丹師']||0,owner.alchemists||0);
    const plant=counts['靈植師']||0;
    const b=owner.buildings||{};
    const array=Math.min(0.30,(owner.arrayLevel||0)*0.03);
    let mit=0;
    if(kind==='plague')
      mit=Math.min(0.40,alch*0.06+(b.alchemyRoom||0)*0.04
        +(b.herbGarden||0)*0.02)+array*0.4;
    else if(kind==='locust')
      mit=Math.min(0.40,plant*0.06+(b.herbGarden||0)*0.04)+array*0.7;
    else
      mit=array+Math.min(0.15,plant*0.03+(b.herbGarden||0)*0.02);
    if(owner.evil)mit*=0.4; // 宗門減災打折，凡人設施不打折
    return Math.max(0,Math.min(CLIMATE_MITIGATION_CAP,mit+infraMit+faithMit));
  }
  /* 災害年機率（每聚落）：與天時、分區暴露、糧倉、民怨、
     人口密度連動；疫病在民怨高/擁擠/糧倉低/霪雨酷暑時易生。 */
  climateDisasterProb(v,kind){
    const c=this.ensureClimateState();
    const exp=this.climateExposure(kind,this.climateRegionOf(v));
    const granary=Number.isFinite(v.granary)?v.granary:50;
    if(kind==='drought')
      return ({drought:0.0055,heat:0.0035,normal:0.0012,fair:0.0008,
        rain:0.0003,cold:0.0008}[c.kind]||0.001)*exp*(granary<30?1.3:1)
        *(1-this.infraLevel(v,'water')*0.03); // 水利引水，旱災機率下降
    if(kind==='flood')
      return ({rain:0.0055,normal:0.0012,fair:0.001,drought:0.0002,
        heat:0.0005,cold:0.0015}[c.kind]||0.001)*exp
        *(1-this.infraLevel(v,'water')*0.03); // 堤壩防洪
    if(kind==='locust')
      return ({drought:0.0028,heat:0.0032,fair:0.0012,normal:0.0016,
        rain:0.0008,cold:0.0004}[c.kind]||0.001)*exp*(granary>60?1.2:0.85)
        *(1-this.infraLevel(v,'water')*0.012);
    const density=Math.min(1.5,v.pop/Math.max(1,v.capacity||v.pop*3));
    const unrest=Number.isFinite(v.unrest)?v.unrest:0;
    const base=0.0003+unrest*0.00002+density*0.0007
      +(granary<25?0.001:granary<45?0.0004:0)
      +({rain:0.001,heat:0.0012,cold:0.0004,drought:0.0006}[c.kind]||0);
    return Math.min(0.011,base*exp*(1-this.infraLevel(v,'clinic')*0.035)); // 醫館防疫
  }
  /* 單次災害結算：人口損失封頂 1.5%（減災後更低），糧倉/民生/
     民怨衝擊有界；正道轄地多賑災（聲望＋善業），無主之地坊市
     繁榮或國力尚可時平糶賑濟，魔道轄地可能趁災劫掠（惡業）。
     重大災害才寫大事記，小災只入面板紀錄，不刷屏。 */
  applyClimateDisaster(v,kind,severityNorm,profCounts){
    const def=CLIMATE_DISASTERS[kind];
    if(!def||!v)return null;
    const c=this.ensureClimateState();
    const region=this.climateRegionOf(v);
    const exp=this.climateExposure(kind,region);
    const owner=this.townOwner(v);
    const mitigation=this.climateMitigation(v,kind,owner,profCounts);
    const sev=Math.max(0,Math.min(1,Number.isFinite(severityNorm)
      ?severityNorm:0.5));
    const popBefore=Math.max(80,v.pop);
    const lossFrac=Math.min(CLIMATE_MAX_LOSS_FRAC,
      (def.loss[0]+(def.loss[1]-def.loss[0])*sev)
      *(0.75+0.25*exp)*(1-mitigation));
    const loss=Math.min(Math.round(popBefore*CLIMATE_MAX_LOSS_FRAC),
      Math.round(popBefore*lossFrac));
    v.pop=Math.max(80,popBefore-loss);
    const impact=(0.6+0.8*sev)*(0.7+0.3*exp)*(1-mitigation*0.7);
    v.granary=Math.max(Math.min(v.granary||0,5),Math.min(100,(v.granary||0)
      +def.granary*impact*(0.4+0.6*(v.granary||0)/100))); // 災害不直接抽乾（底線 5）
    v.welfare=Math.max(TOWN_WELFARE_MIN,Math.min(TOWN_WELFARE_MAX,
      (Number.isFinite(v.welfare)?v.welfare:55)+def.welfare*impact));
    v.unrest=Math.max(0,Math.min(100,(v.unrest||0)+def.unrest*impact));
    v.climateCooldownUntil=this.year+12; // 災後冷卻，避免同城連年受災
    this.stats[def.stat]++;
    this.stats.climateDisasterLoss+=loss;
    if(lossFrac>this.stats.climateMaxLossFrac)
      this.stats.climateMaxLossFrac=lossFrac;
    // 賑災與劫掠（確定性雜湊擲骰，不耗 RNG）
    const roll=this.climateRoll(v,91);
    const dyn=(this.dynasty&&this.dynasty.prosperity)||1;
    const mkt=(this.market&&this.market.prosperity)||100;
    let relieved=false,looted=false,reliefNote='';
    if(owner&&!owner.evil&&roll<0.68){
      relieved=true;
      owner.fame=(owner.fame||0)+2;this.addKarma(owner,3,0);
      reliefNote='【'+owner.name+'】開倉賑災、修士護送糧藥，百姓感念';
    }else if(owner&&owner.evil&&roll<0.45){
      looted=true;
      owner.wealth=(owner.wealth||0)+40;this.addKarma(owner,0,5);
      v.granary=Math.max(0,v.granary-6);
      v.welfare=Math.max(TOWN_WELFARE_MIN,v.welfare-1);
      v.unrest=Math.min(100,v.unrest+4.5);
      reliefNote='【'+owner.name+'】魔修趁災劫掠糧倉，民怨更甚';
    }else if(!owner&&(mkt>=105||dyn>=0.9)&&roll<0.55){
      relieved=true;
      reliefNote=(dyn>=1.08?(this.dynasty.name+'朝廷撥糧賑濟')
        :'坊市商賈平糶濟民');
    }
    if(relieved){
      this.stats.climateReliefs++;
      v.granary=Math.min(100,v.granary+(kind==='plague'?6:8)
        +Math.min(3,this.officialsOf(v)/30)); // 官員調度得宜，賑糧多到（封頂 +3）
      v.welfare=Math.min(TOWN_WELFARE_MAX,v.welfare+1.2);
      v.unrest=Math.max(0,v.unrest-3.5);
    }
    if(looted)this.stats.climateLootings++;
    // 重災損毀對應設施 1 級（旱澇傷水利、蝗災耗義倉、疫病耗醫館、
    // 洪澇沖驛路），災後由 infraYear 緩慢重建
    let infraDamaged=null;
    const damageKind={drought:'water',flood:'water',locust:'reserve',
      plague:'clinic'}[kind];
    this.ensureInfra(v);
    if(sev>0.65&&v.infra[damageKind]>0
      &&this.climateRoll(v,97)<0.35){
      v.infra[damageKind]-=1;infraDamaged=damageKind;
      this.stats.infraDamaged=(this.stats.infraDamaged||0)+1;
    }else if(kind==='flood'&&sev>0.8&&v.infra.road>0
      &&this.climateRoll(v,98)<0.3){
      v.infra.road-=1;infraDamaged='road';
      this.stats.infraDamaged=(this.stats.infraDamaged||0)+1;
    }
    const record={year:this.year,kind,name:v.name,region,loss,
      lossFrac,relieved,looted,mitigation,infraDamaged};
    c.recent.push(record);
    c.recent=c.recent.slice(-CLIMATE_RECENT_CAP);
    if(loss>=450||lossFrac>=0.009||(looted&&loss>=200)){
      const mitNote=mitigation>=0.25&&owner
        ?'，幸有【'+owner.name+'】'
          +(kind==='plague'?'煉丹師施藥防疫'
            :kind==='locust'?'靈植師與護宗大陣驅蝗護田'
            :'護宗大陣調雨護城')+'，損失大減':'';
      this.log(def.icon+' '+def.name+'：'+CLIMATE_REGIONS[region].name
        +v.name+'遭'+def.name+'，死傷流離 '+loss.toLocaleString()
        +' 人'+mitNote+(infraDamaged?'，【'+INFRA_KINDS[infraDamaged].name
          +'】亦遭損毀（降至 Lv.'+v.infra[infraDamaged]+'）':'')
        +(reliefNote?'；'+reliefNote:'')+'。',
        lossFrac>=0.01?'major':'bad');
    }
    return record;
  }
  /* 天時年結算：濕溫指數向靈氣/紀元目標漂移（輕微影響、不被
     決定）→ 候選遲滯轉換 → 分區年度效應 → 災害擲骰（雜湊）。
     豐年回饋與災年衝擊皆封頂，見 CLIMATE_KINDS 表。 */
  climateYear(){
    const c=this.ensureClimateState();
    // 聚落民生/災害冷卻欄位由建構/載入 ensureTownState 保證齊備，
    // 此處不重跑城鎮裁決，避免改變王都/階級結算時點
    for(const v of this.villages||[])
      if(!Number.isFinite(v.climateCooldownUntil))v.climateCooldownUntil=0;
    const ek=this.epoch&&this.epoch.kind;
    const qi=Number.isFinite(this.qi)?this.qi:1;
    const calamityActive=this.calamity&&this.calamity.phase==='active';
    const mTarget=Math.max(-0.65,Math.min(0.65,(qi-1)*0.16
      +({spirit:0.08,winter:-0.20,mortal:0.07,righteous:0.04,
        evil:-0.08,demon:-0.04,heroes:0}[ek]||0)
      +(calamityActive&&this.calamity.kind==='qiDecline'?-0.12:0)));
    const tTarget=Math.max(-0.65,Math.min(0.65,(qi-1)*0.12
      +({spirit:0.04,winter:-0.32,mortal:0.02,righteous:0,
        evil:0.10,demon:0.02,heroes:0}[ek]||0)
      +(calamityActive&&this.calamity.kind==='qiDecline'?-0.08:0)));
    const anchor={id:7919}; // 全球雜湊噪聲（不耗 RNG）
    // 物極必反：災年天時持續逾 40 年，濕溫指數額外向中性回歸
    // （年增 0.2%、封頂 10%），避免數百年旱寒鎖死天下
    const adverse=c.kind!=='fair'&&c.kind!=='normal';
    const reversion=adverse&&this.year-c.since>40
      ?Math.min(0.10,(this.year-c.since-40)*0.002):0;
    c.moisture=Math.max(-1,Math.min(1,c.moisture
      +(mTarget-c.moisture)*0.05-c.moisture*reversion
      +(this.townNoise(anchor,71)+0.5)*0.12));
    c.temp=Math.max(-1,Math.min(1,c.temp
      +(tTarget-c.temp)*0.05-c.temp*reversion
      +(this.townNoise(anchor,73)+0.5)*0.11));
    // 遲滯轉換：候選連續 3 年成立且現天時滿 6 年才轉換
    const cand=this.climateCandidate();
    if(cand===c.kind){c.candidate=null;c.candidateStreak=0;}
    else{
      if(c.candidate===cand)c.candidateStreak++;
      else{c.candidate=cand;c.candidateStreak=1;}
      if(c.candidateStreak>=CLIMATE_STREAK_NEEDED
        &&this.year-c.since>=CLIMATE_MIN_YEARS){
        const prev=c.kind,prevSince=c.since;
        const last=c.history[c.history.length-1];
        if(last&&last.until===null)last.until=this.year;
        c.kind=cand;c.since=this.year;
        c.candidate=null;c.candidateStreak=0;
        c.awakenFactor=CLIMATE_KINDS[cand].awaken;
        c.history.push({kind:cand,since:this.year,until:null,
          reason:'濕溫指數連續 '+CLIMATE_STREAK_NEEDED+' 年達門檻'});
        c.history=c.history.slice(-CLIMATE_HISTORY_CAP);
        this.stats.climateTransitions++;
        const def=CLIMATE_KINDS[cand];
        this.log(def.icon+' 天時轉換：天下由【'+CLIMATE_KINDS[prev].name
          +'】轉入【'+def.name+'】（前者持續 '+(this.year-prevSince)
          +' 年）。'+def.desc+'。',
          cand==='fair'?'good':cand==='normal'?'':'bad');
      }
    }
    c.yearsTracked++;
    c.yearsByKind[c.kind]=(c.yearsByKind[c.kind]||0)+1;
    c.awakenFactor=CLIMATE_KINDS[c.kind].awaken;
    // 職業弟子計數（具名）：供煉丹師/靈植師減災，一年掃一次
    const profCounts={};
    for(const a of this.agents||[]){
      if(!a.alive||!a.sectId||!a.profession)continue;
      if(a.profession!=='煉丹師'&&a.profession!=='靈植師')continue;
      if(!profCounts[a.sectId])profCounts[a.sectId]={};
      profCounts[a.sectId][a.profession]
        =(profCounts[a.sectId][a.profession]||0)+1;
    }
    const def=CLIMATE_KINDS[c.kind];
    const disasterSalts={drought:81,flood:83,locust:85,plague:87};
    for(const v of this.villages||[]){
      const region=this.climateRegionOf(v);
      const exp=this.climateExposure(c.kind,region);
      // 分區年度效應（封頂見 CLIMATE_KINDS，暴露倍率 0.55–1.4）；
      // 糧倉效應遞減：倉滿豐年少加、倉低災年少扣（節糧自救），
      // 避免長災年把糧倉抽乾後饑荒/民怨螺旋失控
      const granaryScale=def.granary>=0?1-v.granary/130
        :0.2+0.8*v.granary/100;
      // 天時年效應不直接抽乾糧倉（底線 10）：饑荒仍由郡縣民生
      // 系統在民生崩壞、糧倉真正見底時觸發，避免長災年連環饑荒
      v.granary=def.granary<0
        ?Math.max(Math.min(v.granary,10),
          Math.min(100,v.granary+def.granary*exp*granaryScale))
        :Math.max(0,Math.min(100,v.granary+def.granary*exp*granaryScale));
      v.welfare=Math.max(TOWN_WELFARE_MIN,Math.min(TOWN_WELFARE_MAX,
        v.welfare+def.welfare*exp));
      v.unrest=Math.max(0,Math.min(100,v.unrest+def.unrest*exp));
      if(this.year<(v.climateCooldownUntil||0))continue;
      for(const dk of Object.keys(CLIMATE_DISASTERS)){
        const roll=this.climateRoll(v,disasterSalts[dk]);
        if(roll<this.climateDisasterProb(v,dk)){
          const severity=this.climateRoll(v,disasterSalts[dk]+1);
          this.applyClimateDisaster(v,dk,severity,profCounts);
          break; // 同城同年至多一災
        }
      }
    }
    return c;
  }
  /* 面板資料（有界）：目前天時＋分區概況＋近十年災害（至多 10 筆）
     ＋歷代災害/賑災/劫掠與豐年占比。 */
  climatePanelData(){
    const c=this.ensureClimateState();
    const def=CLIMATE_KINDS[c.kind];
    const regions=Object.keys(CLIMATE_REGIONS).map(key=>{
      const vs=(this.villages||[]).filter(v=>this.climateRegionOf(v)===key);
      const avg=f=>vs.length
        ?Math.round(vs.reduce((sum,v)=>sum+(v[f]||0),0)/vs.length):0;
      return {key,name:CLIMATE_REGIONS[key].name,count:vs.length,
        avgGranary:avg('granary'),avgWelfare:avg('welfare'),
        exposure:this.climateExposure(c.kind,key)};
    });
    const recent=c.recent.filter(r=>r.year>this.year-10).slice(-10)
      .reverse().map(r=>({...r,
        kindName:CLIMATE_DISASTERS[r.kind].name,
        icon:CLIMATE_DISASTERS[r.kind].icon,
        regionName:CLIMATE_REGIONS[r.region].name}));
    return {
      kind:c.kind,name:def.name,icon:def.icon,desc:def.desc,
      since:c.since,duration:Math.max(0,this.year-c.since),
      moisture:c.moisture,temp:c.temp,awakenFactor:c.awakenFactor,
      candidate:c.candidate,candidateStreak:c.candidateStreak,
      regions,recent,
      transitions:this.stats.climateTransitions||0,
      droughts:this.stats.climateDroughts||0,
      floods:this.stats.climateFloods||0,
      locusts:this.stats.climateLocusts||0,
      plagues:this.stats.climatePlagues||0,
      reliefs:this.stats.climateReliefs||0,
      lootings:this.stats.climateLootings||0,
      disasterLoss:this.stats.climateDisasterLoss||0,
      maxLossFrac:this.stats.climateMaxLossFrac||0,
      yearsTracked:c.yearsTracked,
      fairYears:c.yearsByKind.fair||0,
      fairRatio:c.yearsTracked?(c.yearsByKind.fair||0)/c.yearsTracked:0,
      yearsByKind:{...c.yearsByKind},
      history:c.history.slice(-6),
    };
  }

  /* ============ 天下紀元・史官編年 ============ */
  /* 候選紀元判定（不耗 RNG、不改狀態）：各候選先過門檻再以正規化
     強度分競爭，最高者為候選；皆未過門檻則群雄並起（預設）。
     門檻：靈氣盛世 qi>=1.45／末法寒冬 qi<=0.65（qi 範圍 0.45–2.1）；
     妖族鼎盛 王庭威望>=78 且王庭成員>=3；正道昌隆 正道占正魔綜合
     實力>=68%／魔焰滔天 魔道占比>=58%（皆需宗門>=6 且正魔實力總和
     >=120，避開開局小樣本）；凡塵盛世 王朝國力>=0.98、量劫平靜且
     坊市繁榮>=115（國力典型值 0.82–0.95，0.98 已屬相對高位）。
     綜合實力用既有 sectRankScore。 */
  epochCandidate(){
    const sects=this.sects||[];
    let good=0,evil=0;
    for(const sec of sects){
      const v=Math.max(0,this.sectRankScore(sec));
      if(sec.evil)evil+=v;else if(sec.alignment==='正道')good+=v;
    }
    const total=good+evil;
    const goodShare=total>0?good/total:0,evilShare=total>0?evil/total:0;
    const court=this.demonCourt||null;
    const emperor=court?this.demonEmperor():null;
    const courtMembers=court?this.demonCourtMembers().length:0;
    const prosperity=(this.dynasty&&this.dynasty.prosperity)||1;
    const market=(this.market&&this.market.prosperity)||100;
    const metrics={qi:this.qi,goodShare,evilShare,sects:sects.length,
      demonPrestige:court?(court.prestige||0):0,courtMembers,
      prosperity,market};
    const cands=[];
    if(this.qi>=1.45)cands.push({kind:'spirit',score:(this.qi-1.45)/0.65,
      basis:'天地靈氣 '+this.qi.toFixed(2)+'×，潮汐高漲、覺醒者眾'});
    if(this.qi<=0.65)cands.push({kind:'winter',score:(0.65-this.qi)/0.20,
      basis:'天地靈氣僅 '+this.qi.toFixed(2)+'×，靈脈沉寂、修行維艱'});
    if(court&&emperor&&(court.prestige||0)>=78&&courtMembers>=3)
      cands.push({kind:'demon',
        score:((court.prestige||0)-78)/20+Math.max(0,(emperor.tier||0)-5)*0.2,
        basis:'妖族王庭威望 '+Math.round(court.prestige||0)+'，妖皇'+emperor.name
          +'（'+(DEMON_TIERS[emperor.tier]||'妖王')+'）統御諸侯 '+courtMembers+' 位'});
    if(sects.length>=6&&total>=120&&goodShare>=0.68)
      cands.push({kind:'righteous',score:(goodShare-0.68)/0.32,
        basis:'正道宗門綜合實力占正魔 '+Math.round(goodShare*100)+'%，魔道退避'});
    if(sects.length>=6&&total>=120&&evilShare>=0.58)
      cands.push({kind:'evil',score:(evilShare-0.58)/0.42,
        basis:'魔道宗門綜合實力占正魔 '+Math.round(evilShare*100)+'%，正道承壓'});
    if(prosperity>=0.98&&(!this.calamity||this.calamity.phase==='calm')&&market>=115)
      cands.push({kind:'mortal',score:(prosperity-0.98)/0.12,
        basis:(this.dynasty?this.dynasty.name:'王朝')+'國力 '+prosperity.toFixed(2)
          +'、坊市繁榮 '+Math.round(market)+'，天下相對安定'});
    cands.sort((a,b)=>b.score-a.score);
    const top=cands[0];
    if(top)return {kind:top.kind,name:EPOCH_KINDS[top.kind].name,
      basis:top.basis,score:top.score,metrics};
    return {kind:'heroes',name:EPOCH_KINDS.heroes.name,score:0,metrics,
      basis:sects.length?'宗門 '+sects.length+' 家林立，靈氣 '+this.qi.toFixed(2)
        +'×、正魔占比 '+Math.round(goodShare*100)+'/'+Math.round(evilShare*100)
        +'，無一勢獨大':'宗門未興，天下未定，群雄蓄勢'};
  }
  /* 里程碑達成狀態（只讀既有欄位）：境界用歷代累計天梯 cumulative，
     首宗用 nextSectId（歷代曾創宗），王庭/飛升用 stats 累計，
     聖地/道統看現存宗門品階 rank，人口/修士看現值。 */
  milestoneStates(){
    const sects=this.sects||[];
    const firstSect=[...sects].sort((a,b)=>(a.founded||0)-(b.founded||0))[0];
    const holy=sects.find(x=>(x.rank||0)>=2);
    const daotong=sects.find(x=>(x.rank||0)>=3);
    const realmDetail=r=>'歷代累計天梯首度有人登臨【'+REALMS[r].name+'】';
    const cult=this.cultivatorTotal(),pop=Math.round(this.population());
    return {
      firstSect:{achieved:(this.nextSectId||1)>1||sects.length>0,
        detail:firstSect?'【'+firstSect.name+'】開宗立派，天下始有宗門':'天下首個宗門誕生'},
      realm3:{achieved:(this.cumulative[3]||0)>0,detail:realmDetail(3)},
      realm4:{achieved:(this.cumulative[4]||0)>0,detail:realmDetail(4)},
      realm5:{achieved:(this.cumulative[5]||0)>0,detail:realmDetail(5)},
      realm7:{achieved:(this.cumulative[7]||0)>0,detail:realmDetail(7)},
      realm9:{achieved:(this.cumulative[9]||0)>0,detail:realmDetail(9)},
      holy:{achieved:!!holy,detail:holy?'【'+holy.name+'】晉升'+this.rankLabel(holy)+'，天下始有聖地':'天下首個聖地誕生'},
      daotong:{achieved:!!daotong,detail:daotong?'【'+daotong.name+'】登臨'+this.rankLabel(daotong)+'，道統所歸':'天下首個道統誕生'},
      ascension:{achieved:((this.stats&&this.stats.ascensions)||0)>0||(this.ascended||[]).length>0,
        detail:(this.ascended&&this.ascended.length)?this.ascended[this.ascended.length-1].name+'霞舉飛升，天下首位飛升者誕生':'天下首位飛升者誕生'},
      demonCourt:{achieved:((this.stats&&this.stats.demonCourtFounded)||0)>0||!!this.demonCourt,
        detail:'妖族王庭首度建立，萬妖來朝'},
      cultivators10k:{achieved:cult>=10000,detail:'天下修士總數破萬（現 '+cult.toLocaleString()+' 人）'},
      population1m:{achieved:pop>=1000000,detail:'凡人人口破百萬（現 '+pop.toLocaleString()+' 人）'},
    };
  }
  /* 紀元狀態補齊/裁決（確定性、不耗 RNG、不寫大事記、不給功德）：
     epoch 缺失（舊存檔）時依現況判定目前紀元、since=載入年份，
     已達成里程碑標「載入前已達成」；欄位畸形逐項夾值修復。 */
  ensureEpochState(initialReason){
    if(!this.stats||typeof this.stats!=='object')this.stats={};
    for(const k of ['epochChanges','epochExceptions','milestonesAchieved','milestoneMerit'])
      if(!Number.isFinite(this.stats[k]))this.stats[k]=0;
    if(!this.epoch||typeof this.epoch!=='object'||!EPOCH_KINDS[this.epoch.kind]){
      const cand=this.epochCandidate();
      const milestones={};
      const states=this.milestoneStates();
      for(const def of MILESTONE_DEFS)
        if(states[def.key]&&states[def.key].achieved)
          milestones[def.key]={year:null,merit:0,preexisting:true,
            detail:'載入前已達成（年份不詳）：'+states[def.key].detail};
      this.epoch={kind:cand.kind,name:cand.name,since:this.year,basis:cand.basis,
        history:[{kind:cand.kind,name:cand.name,since:this.year,until:null,
          reason:initialReason||'史官補紀：依載入時天下大勢判定',exception:false}],
        milestones,candidate:null,urgent:null};
      return this.epoch;
    }
    const e=this.epoch;
    e.name=EPOCH_KINDS[e.kind].name;
    e.since=Number.isFinite(e.since)?Math.min(e.since,this.year):this.year;
    if(typeof e.basis!=='string'||!e.basis)e.basis=this.epochCandidate().basis;
    if(!e.milestones||typeof e.milestones!=='object'||Array.isArray(e.milestones)){
      e.milestones={};
      const states=this.milestoneStates();
      for(const def of MILESTONE_DEFS)
        if(states[def.key]&&states[def.key].achieved)
          e.milestones[def.key]={year:null,merit:0,preexisting:true,
            detail:'載入前已達成（年份不詳）：'+states[def.key].detail};
    }
    for(const key of Object.keys(e.milestones)){
      const m=e.milestones[key];
      if(!MILESTONE_DEFS.some(d=>d.key===key)||!m||typeof m!=='object'){
        delete e.milestones[key];continue;
      }
      m.year=Number.isFinite(m.year)?m.year:null;
      m.merit=Number.isFinite(m.merit)?Math.max(0,m.merit):0;
      m.preexisting=!!m.preexisting;
      if(typeof m.detail!=='string')m.detail='';
    }
    e.history=(Array.isArray(e.history)?e.history:[])
      .filter(h=>h&&EPOCH_KINDS[h.kind]&&Number.isFinite(h.since))
      .map(h=>({kind:h.kind,name:EPOCH_KINDS[h.kind].name,since:h.since,
        until:Number.isFinite(h.until)?h.until:null,
        reason:typeof h.reason==='string'?h.reason:'',exception:!!h.exception}))
      .sort((a,b)=>a.since-b.since).slice(-EPOCH_HISTORY_CAP);
    const last=e.history[e.history.length-1];
    if(!last||last.kind!==e.kind||last.since!==e.since){
      if(last&&last.until===null)last.until=e.since;
      e.history.push({kind:e.kind,name:e.name,since:e.since,until:null,
        reason:'史官補紀',exception:false});
      e.history=e.history.slice(-EPOCH_HISTORY_CAP);
    }
    if(e.candidate&&(!EPOCH_KINDS[e.candidate.kind]
      ||!Number.isFinite(e.candidate.streak)))e.candidate=null;
    if(e.candidate)e.candidate.streak=Math.max(0,Math.floor(e.candidate.streak));
    if(e.urgent&&(!EPOCH_KINDS[e.urgent.kind]||!Number.isFinite(e.urgent.year)))
      e.urgent=null;
    return e;
  }
  setEpochUrgent(kind,reason){
    const e=this.ensureEpochState();
    if(!EPOCH_KINDS[kind]||kind===e.kind)return false;
    e.urgent={kind,year:this.year,reason:String(reason||'重大事件')};
    return true;
  }
  switchEpoch(kind,basis,reason,exception){
    const e=this.ensureEpochState();
    if(!EPOCH_KINDS[kind]||kind===e.kind)return false;
    const prevName=e.name,prevSince=e.since;
    const last=e.history[e.history.length-1];
    if(last&&last.until===null)last.until=this.year;
    e.kind=kind;e.name=EPOCH_KINDS[kind].name;e.since=this.year;
    e.basis=basis||this.epochCandidate().basis;
    e.history.push({kind,name:e.name,since:this.year,until:null,
      reason:String(reason||e.basis),exception:!!exception});
    e.history=e.history.slice(-EPOCH_HISTORY_CAP);
    e.candidate=null;e.urgent=null;
    this.stats.epochChanges=(this.stats.epochChanges||0)+1;
    if(exception)this.stats.epochExceptions=(this.stats.epochExceptions||0)+1;
    this.log('📜 史官編年：天下入【'+e.name+'】紀元（前為【'+prevName+'】，自第 '
      +prevSince+' 年歷 '+(this.year-prevSince)+' 年）。'+(reason?reason+'。':'')
      +'判定依據：'+e.basis+'。','major');
    return true;
  }
  /* 里程碑檢查（每年）：新達成者寫大事記並給一次性功德（上限 200），
     每項至多一次；首個道統另發例外改元訊號（正道→正道昌隆、
     魔道至尊→魔焰滔天）。回傳本次新達成 key 陣列。 */
  checkMilestones(){
    const e=this.ensureEpochState();
    const states=this.milestoneStates();
    const fresh=[];
    for(const def of MILESTONE_DEFS){
      if(e.milestones[def.key])continue;
      const st=states[def.key];
      if(!st||!st.achieved)continue;
      e.milestones[def.key]={year:this.year,merit:def.merit,
        preexisting:false,detail:st.detail};
      this.merit=Math.min(200,(this.merit||0)+def.merit);
      this.stats.milestonesAchieved=(this.stats.milestonesAchieved||0)+1;
      this.stats.milestoneMerit=(this.stats.milestoneMerit||0)+def.merit;
      fresh.push(def.key);
      this.log('🏆 天下第一次【'+def.name+'】：'+st.detail
        +'。史官載入編年，天道功德 +'+def.merit+'。','major');
      if(def.key==='daotong'){
        const holder=(this.sects||[]).find(x=>(x.rank||0)>=3);
        this.setEpochUrgent(holder&&holder.evil?'evil':'righteous',
          '首個道統【'+(holder?holder.name:'')+'】誕生');
      }
    }
    return fresh;
  }
  epochYear(){
    const e=this.ensureEpochState();
    this.checkMilestones();
    const age=this.year-e.since;
    if(e.urgent){
      if(this.year-e.urgent.year>50)e.urgent=null; // 例外訊號逾期失效
      else if(e.urgent.kind===e.kind)e.urgent=null;
      else if(age>=EPOCH_EXCEPTION_MIN_YEARS){
        const u=e.urgent;
        const cand=this.epochCandidate();
        return this.switchEpoch(u.kind,
          cand.kind===u.kind?cand.basis:u.reason,u.reason+'，史官提前改元',true);
      }
    }
    if(this.year%EPOCH_EVAL_INTERVAL!==0)return false;
    const cand=this.epochCandidate();
    if(cand.kind===e.kind){e.candidate=null;return false;}
    if(e.candidate&&e.candidate.kind===cand.kind)e.candidate.streak++;
    else e.candidate={kind:cand.kind,streak:1};
    e.candidate.lastEvalYear=this.year;
    if(e.candidate.streak>=EPOCH_STREAK_NEEDED&&age>=EPOCH_MIN_YEARS)
      return this.switchEpoch(cand.kind,cand.basis,
        '候選紀元連續 '+e.candidate.streak+' 次評估成立',false);
    return false;
  }
  /* 面板資料（有界）：目前紀元＋最近 8 筆歷史（時間序）＋最近 8 筆
     里程碑（新→舊，載入前達成者排最後）。 */
  epochPanelData(){
    const e=this.ensureEpochState();
    const milestones=MILESTONE_DEFS
      .filter(d=>e.milestones[d.key])
      .map(d=>({key:d.key,name:d.name,...e.milestones[d.key]}))
      .sort((a,b)=>(b.year===null?-1:b.year)-(a.year===null?-1:a.year));
    return {
      current:{kind:e.kind,name:e.name,icon:EPOCH_KINDS[e.kind].icon,
        since:e.since,duration:Math.max(0,this.year-e.since),basis:e.basis},
      history:e.history.slice(-8),
      milestones:milestones.slice(0,8),
      milestoneCount:milestones.length,milestoneTotal:MILESTONE_DEFS.length,
      changes:this.stats.epochChanges||0,
      exceptions:this.stats.epochExceptions||0,
    };
  }

  /* ============ 天地量劫 ============ */
  /* 每數百年一劫：預兆期（24–40 年）→ 進行期（30–75 年）→ 渡過後靈氣回升、
     倖存宗門得聲望。預兆期可用天道干預應對（靈雨延緩、靈氣復甦削弱/化解）。
     平靜期所有倍率恆為 1，不改動既有平衡。 */
  calamityMult(what){
    const c=this.calamity;
    if(!c||c.phase!=='active')return 1;
    const table={fight:{demonRise:0.35,greatWar:0.30},
                 war:{greatWar:0.55,demonRise:0.30},
                 beast:{beastSurge:0.80}}[what]||{};
    return 1+(table[c.kind]||0.15)*c.intensity;
  }
  startCalamityOmen(){
    const c=this.calamity;
    c.phase='omen';c.kind=this.pick(Object.keys(CALAMITY_KINDS));
    c.intensity=this.ri(1,3);c.omenUntil=this.year+this.ri(24,40);
    const kind=CALAMITY_KINDS[c.kind];
    this.log(`☄ 量劫預兆！${kind.icon}【${kind.name}】之劫將至（強度${'★'.repeat(c.intensity)}，約 ${c.omenUntil-this.year} 年後爆發）：${kind.desc}。天道可降靈雨延緩、行靈氣復甦削弱乃至化解此劫。`,'major');
  }
  beginCalamity(){
    const c=this.calamity;
    c.phase='active';c.endYear=this.year+this.ri(30,45)+c.intensity*10;
    // 史官編年例外訊號：量劫爆發可提前改元（仍受 20 年下限約束）
    const epochKind={qiDecline:'winter',demonRise:'evil',beastSurge:'demon',greatWar:'heroes'}[c.kind];
    if(epochKind)this.setEpochUrgent(epochKind,'天地量劫【'+CALAMITY_KINDS[c.kind].name+'】爆發');
    const kind=CALAMITY_KINDS[c.kind];
    this.market.shock=Math.min(60,this.market.shock+10*c.intensity);
    for(const r of this.ensureRegions()) // 量劫席捲各州貨價
      this.addRegionShock(r.labelX,r.labelY,6*c.intensity,'calamity');
    this.log(`☄ 天地量劫爆發！${kind.icon}【${kind.name}】（強度${'★'.repeat(c.intensity)}）席捲大陸，預計持續至第 ${c.endYear} 年：靈氣下降、衝突與死亡上升，天下修士共渡此劫！`,'major');
  }
  endCalamity(){
    const c=this.calamity;const kind=CALAMITY_KINDS[c.kind];
    c.phase='calm';c.count++;this.stats.calamities++;
    c.lastKind=c.kind;c.kind=null;c.nextAt=this.year+this.ri(340,620);
    this.qi=Math.min(2.1,this.qi+0.32);this.qiTrend+=0.010; // 渡劫後靈氣回升
    for(const s of this.sects){s.fame=(s.fame||0)+8+c.intensity*4+(s.arrayLevel||0); // 倖存宗門聲望獎勵（大陣護山者更盛）
      if((s.arrayLevel||0)>=4){if(s.evil)this.addKarma(s,0,6);else this.addKarma(s,10,0);}} // 大陣護佑一方渡劫，正道積善業
    this.merit=Math.min(200,this.merit+20);
    this.log(`🌅 量劫渡過！【${kind.name}】之劫終告平息（歷代第 ${c.count} 次渡劫），靈氣回升，倖存宗門聲望大振，修真界百廢待興。`,'major');
    c.intensity=0;
  }
  avertCalamity(){
    const c=this.calamity;const kind=CALAMITY_KINDS[c.kind];
    c.phase='calm';c.lastKind=c.kind;c.kind=null;c.intensity=0;
    c.nextAt=this.year+this.ri(340,620);this.stats.calamitiesAverted++;
    this.log(`✨ 天道干預化解量劫！【${kind.name}】預兆消散於無形，天下修士只道是虛驚一場，唯天道知曉方才凶險。`,'major');
  }
  calamityYear(){
    const c=this.calamity;
    if(c.phase==='calm'){if(this.year>=c.nextAt)this.startCalamityOmen();return;}
    if(c.phase==='omen'){
      this.qiTrend-=0.00008*c.intensity; // 預兆期靈氣微亂（輕微，不壓垮靈氣潮汐）
      if(this.year>=c.omenUntil)this.beginCalamity();
      return;
    }
    const kind=c.kind,inten=c.intensity; // active
    this.qi=Math.max(0.50,this.qi-(kind==='qiDecline'?0.0040:0.0012)*inten);
    this.market.shock=Math.min(60,this.market.shock+0.35*inten);
    const arrayCover=this.sects.length?Math.min(0.5,
      this.sects.reduce((sum,s)=>sum+Math.min(0.5,(s.arrayLevel||0)*0.05)*(s.disciples||0),0)
      /Math.max(1,this.sects.reduce((sum,s)=>sum+(s.disciples||0),0))):0; // 護宗大陣覆蓋弟子比例，量劫減損
    this.pool[1]=Math.max(0,this.pool[1]*(1-0.0010*inten*(1-arrayCover))); // 無名弟子折損（小幅，不動搖底座）
    this.pool[2]=Math.max(0,this.pool[2]*(1-0.0007*inten*(1-arrayCover)));
    for(const s of this.sects)if((s.arrayLevel||0)>0)s.arrayLevel=Math.max(0,s.arrayLevel-0.01*inten); // 大陣抵禦量劫，陣紋損耗
    if(kind==='beastSurge'&&this.chance(0.045*inten)){
      const wild=this.demonKings.filter(k=>k.alive&&k.state==='wild');
      this.leadBeastTide(wild.length?this.pick(wild):null,true); // 突破獸潮冷卻，仍有單村損失上限
    }
    if(kind==='demonRise')
      for(const s of this.sects)if(s.evil)s.wealth=(s.wealth||0)+6*inten; // 魔道趁劫斂財擴張
    if((kind==='greatWar'||kind==='beastSurge')&&this.chance(0.10*inten)){
      const v=this.pick(this.villages);
      const vTile=this.tile(v.x,v.y);
      const vOwner=vTile&&vTile.sectId?this.sectById(vTile.sectId):null;
      const loss=Math.round(v.pop*0.004*inten*(1-Math.min(0.5,(vOwner?(vOwner.arrayLevel||0):0)*0.06))); // 領地大陣庇護凡人
      v.pop=Math.max(80,v.pop-loss);
      if(loss>200)this.log(`量劫波及凡人：${v.name}受${kind==='greatWar'?'戰火':'獸潮'}波及，死傷流離 ${loss.toLocaleString()} 人。`,'bad');
    }
    if(this.year>=c.endYear)this.endCalamity();
  }
  calamityIntervene(action){ // 天道干預對量劫的應對（預兆期為主）
    const c=this.calamity;
    if(action==='revival'&&c.phase==='omen'){
      c.intensity--;
      if(c.intensity<=0)this.avertCalamity();
      else this.log(`靈氣復甦削弱量劫預兆，【${CALAMITY_KINDS[c.kind].name}】強度降至 ${'★'.repeat(c.intensity)}。`,'major');
    }else if(action==='revival'&&c.phase==='active'){
      c.endYear=Math.max(this.year+1,c.endYear-8);
      this.log(`靈氣復甦衝擊量劫，【${CALAMITY_KINDS[c.kind].name}】預計提前平息（至第 ${c.endYear} 年）。`,'major');
    }else if(action==='rain'&&c.phase==='omen'){
      c.omenUntil+=6;
      this.log(`靈雨潤澤大地，量劫預兆延緩，【${CALAMITY_KINDS[c.kind].name}】約延至第 ${c.omenUntil} 年爆發。`,'major');
    }
  }

  /* ============ 存檔序列化 / 還原 ============ */
  /* 完整還原 World 狀態：種子 RNG 狀態、agents、sects（territory Set 轉陣列）、
     tiles（地形/資源/海拔壓縮為字串，村莊與領地歸屬由 villages/sects 重建）、
     demonKings、grudges/alliances/bounties、fallen、功法（sects 內）、market、
     ascended、calamity、events（截斷最近 300 筆控大小）、merit、year 等。
     函數與暫存參照（sect.strongest、_sectMap、_land）不存，還原時重建。 */
  serialize(){
    this.normalizeDaoState(); // 存檔前道心/瓶頸夾值、閉關裁決，異常狀態不寫回存檔
    this.cleanupRelations(); // 存檔前裁決，衝突狀態不寫回存檔
    this.normalizeMasterRelations(); // 存檔前師徒對稱/上限/禁忌裁決
    this.governanceYear(false); // 存檔前掌門/長老/嫡傳修復（確定性，不擲骰）
    this.normalizeVeinState(); // 存檔前靈脈/建築裁決，異常狀態不寫回存檔
 this.normalizeDemonCourtState(); // 存檔前王庭/化形身分裁決
 this.ensureTownState(); // 存檔前郡縣民生裁決（階級/王都唯一/平均值）
 this.ensureClimateState(); // 存檔前天時裁決（濕溫/候選/近期災害夾值）
    this.ensureEconomy(); // 存檔前各州貨價/存量/衝擊裁決（小塊入 market.econ）
    this.normalizeAspirationState(); // 存檔前志向/年表/逝者入史裁決
 const plain=v=>JSON.parse(JSON.stringify(v));
    const sects=this.sects.map(s=>{
      const o={...s,territory:[...s.territory]};
      delete o.strongest;delete o._resCacheSize;
      return plain(o);
    });
    return {
      v:SAVE_VERSION,seed:this.seed,rngState:this.rng.state>>>0,
      year:this.year,qi:this.qi,qiTrend:this.qiTrend,merit:this.merit,
      nextId:this.nextId,nextSectId:this.nextSectId,nextDemonId:this.nextDemonId,
      cumulative:this.cumulative.slice(),pool:this.pool.slice(),
      totalAwakened:this.totalAwakened,totalDeaths:this.totalDeaths,
      dynasty:plain(this.dynasty),maxTerritory:this.maxTerritory,
      supplyBonus:this.supplyBonus,techniquePoolBonus:this.techniquePoolBonus,
      lastTournament:plain(this.lastTournament),lastChosenYear:this.lastChosenYear,
      chosenHistory:plain(this.chosenHistory),fallen:plain(this.fallen),
      deathCauses:plain(this.deathCauses),grudges:plain(this.grudges),
      alliances:plain(this.alliances),bounties:plain(this.bounties),
      reincarnationQueue:plain(this.reincarnationQueue),
      legacyPool:plain(this.legacyPool.slice(-80)),
      techniqueSources:plain(this.techniqueSources),
      demonKings:plain(this.demonKings),lastBeastTideYear:this.lastBeastTideYear,
      demonCourt:this.demonCourt?plain(this.demonCourt):null,demonCourtCooldownUntil:this.demonCourtCooldownUntil||0,
      market:plain(this.market),stats:plain(this.stats),
      ascended:plain(this.ascended),calamity:plain(this.calamity),
      clans:plain(this.clans||[]),lastSecretYear:this.lastSecretYear||null,
      veinRevival:plain(this.ensureVeinRevivalState()), // 靈脈復甦排程（舊存檔無此欄位，載入推導）
 villages:plain(this.villages), // 含階級/民生/民怨/糧倉（舊存檔無此欄位，載入推導）
 towns:plain(this.ensureTownState()),
      climate:plain(this.ensureClimateState()), // 天時四季（舊存檔無此欄位，載入推導）
      agents:this.agents.map(a=>{const o=plain(a);
        // 省略家族系統預設值，控制存檔大小（載入時 ensureFamilyFields 補齊）
        for(const k of ['parentIds','parentNames','childrenIds'])
          if(Array.isArray(o[k])&&!o[k].length)delete o[k];
        for(const k of ['partnerId','partnerName','partnerSince','partnerOrigin',
          'formerPartnerName','widowedYear','homeSectId','clanName','masterId','masterName',
          'masterSince','masterOrigin','formerMasterId','formerMasterName',
          'profession','pet','body','family','avengerOf','lastAttackerId'])
          if(o[k]===null||o[k]===undefined)delete o[k];
        for(const k of ['partnerBond','childrenCount','mourningUntil','injuredUntil','clanTier','protectYear','lastAttackedYear','masterBond','betrayedYear'])
          if(!o[k])delete o[k];
        if(Array.isArray(o.discipleIds)&&!o.discipleIds.length)delete o.discipleIds;
        if(!o.heartSealed)delete o.heartSealed;
        // 閉關悟道欄位：預設值省略（道心凡人省略、瓶頸近零省略、未閉關省略）
        if(o.realm<1||o.daoHeart===null||o.daoHeart===undefined)delete o.daoHeart;
        if(!(o.bottleneck>=2))delete o.bottleneck;
        if(!o.seclusionUntil){delete o.seclusionUntil;delete o.seclusionSince;}
        if(!(o.seclusionCooldownUntil>this.year))delete o.seclusionCooldownUntil;
        if(!o.enlightenments)delete o.enlightenments;
        if(!o.rebelled)delete o.rebelled;
        if(!o.betrayedMaster)delete o.betrayedMaster;
        delete o.masterRealmCache;delete o._discipleCountAtDeath;delete o._wasLeader;
        if(!o.pendingAwaken)delete o.pendingAwaken;
        // 志向/年表預設值省略（凡人無志向、空年表不入存檔，控大小）
        if(!o.aspiration){delete o.aspiration;delete o.aspirationSince;}
        if(!Array.isArray(o.lifeLog)||!o.lifeLog.length)delete o.lifeLog;
        else o.lifeLog=o.lifeLog.map(e=>[e.y,e.t]); // 緊湊編碼控存檔大小
        delete o._familyDeathHandled;delete o._familyReady;
        return o;}),
      sects,
      basin:this.basin?plain(this.basin):null,
      epoch:plain(this.ensureEpochState()),
      events:plain(this.events.slice(-300)),
      tiles:{
        types:this.tiles.map(t=>TILE_TYPE_KEYS.indexOf(t.type).toString(36)).join(''),
        res:this.tiles.map(t=>t.resource?(RESOURCE_KEYS.indexOf(t.resource)+1).toString(36):'0').join(''),
        elev:this.tiles.map(t=>Math.max(0,Math.min(35,Math.round(t.elev/1.2*35))).toString(36)).join(''),
        qiBoost:this.tiles.map((t,i)=>t.qiBoost?[i,Math.round(t.qiBoost*100)/100]:null).filter(Boolean),
        // 領地歸屬逐格編碼（宗門 territory Set 可能重疊，不能只靠 Set 重建 sectId）
        veins:this.tiles.map((t,i)=>t.veinGrade?[i,t.veinGrade,Math.round(t.veinQi||0)]:null).filter(Boolean),
        cave:this.tiles.map((t,i)=>t.resource==='paradise'&&(t.caveLevel||0)>0?[i,t.caveLevel]:null).filter(Boolean),
        sect:this.tiles.map(t=>{
          if(!t.sectId)return '0';
          const i=this.sects.findIndex(s=>s.id===t.sectId);
          return i>=0?'0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'[i+1]:'0';
        }).join(''),
      },
    };
  }
  toSaveString(){ // 浮點數四捨五入至 4 位小數，控制存檔大小
    return JSON.stringify(this.serialize(),(k,val)=>
      typeof val==='number'&&!Number.isInteger(val)?Math.round(val*10000)/10000:val);
  }
  static deserialize(data){ // 舊版/損壞存檔回傳 null，絕不崩潰
    try{
      const d=typeof data==='string'?JSON.parse(data):data;
      if(!d||typeof d!=='object'||d.v!==SAVE_VERSION)return null;
      if(typeof d.seed!=='string'||!Number.isFinite(d.year)||!d.tiles
        ||typeof d.tiles.types!=='string'||d.tiles.types.length!==W*H
        ||!Array.isArray(d.agents)||!Array.isArray(d.sects)
        ||!Array.isArray(d.villages))return null;
      const w=Object.create(World.prototype);
      w.seed=d.seed;
      w.rng=mulberry32(Number.isFinite(d.rngState)?d.rngState>>>0:hashSeed(d.seed));
      w.year=d.year;w.qi=d.qi;w.qiTrend=d.qiTrend||0;w.merit=d.merit;
      w.nextId=d.nextId;w.nextSectId=d.nextSectId;w.nextDemonId=d.nextDemonId||1;
      w.cumulative=d.cumulative;w.pool=d.pool;
      w.totalAwakened=d.totalAwakened;w.totalDeaths=d.totalDeaths;
      w.dynasty=d.dynasty;w.maxTerritory=d.maxTerritory||0;
      w.supplyBonus=d.supplyBonus||0;w.techniquePoolBonus=d.techniquePoolBonus||0;
      w.lastTournament=d.lastTournament||null;w.lastChosenYear=d.lastChosenYear||0;
      w.chosenHistory=d.chosenHistory||[];w.fallen=d.fallen||[];
      w.deathCauses=d.deathCauses||{};w.grudges=d.grudges||[];
      w.alliances=d.alliances||[];w.bounties=d.bounties||[];
      w.reincarnationQueue=d.reincarnationQueue||[];
      w.legacyPool=d.legacyPool||[];w.techniqueSources=d.techniqueSources||{};
      w.demonKings=d.demonKings||[];w.lastBeastTideYear=d.lastBeastTideYear;
      w.demonCourt=(d.demonCourt&&typeof d.demonCourt==='object')?d.demonCourt:null; // 舊存檔無王庭欄位，預設未立庭
      w.demonCourtCooldownUntil=Number.isFinite(d.demonCourtCooldownUntil)?d.demonCourtCooldownUntil:0;
      w.market=Object.assign({prosperity:100,priceIndex:1,shock:0},d.market);
      w.stats=Object.assign({ascensions:0,ascensionBlessings:0,ascendedFallen:0,
        calamities:0,calamitiesAverted:0},d.stats);
      w.ascended=d.ascended||[];
      w.calamity=Object.assign({phase:'calm',kind:null,intensity:0,omenUntil:0,
        endYear:0,count:0,lastKind:null,nextAt:w.year+400},d.calamity);
      w.clans=Array.isArray(d.clans)?d.clans:[]; // 舊存檔無世家欄位，familyYear 重建
 w.epoch=(d.epoch&&typeof d.epoch==='object')?d.epoch:null; // 舊存檔無紀元欄位，載入末尾補紀
 w.towns=(d.towns&&typeof d.towns==='object')?d.towns:null; // 舊存檔無郡縣欄位，載入推導
 w.climate=(d.climate&&typeof d.climate==='object')?d.climate:null; // 舊存檔無天時欄位，載入推導
      w.veinRevival=(d.veinRevival&&typeof d.veinRevival==='object')?d.veinRevival:null; // 舊存檔無復甦排程，ensure/migrate 推導
      w.lastSecretYear=Number.isFinite(d.lastSecretYear)?d.lastSecretYear:null;
       w.events=Array.isArray(d.events)?d.events:[];
// 業力欄位預設：舊存檔無 karma 欄位時補 0，不崩潰
const fixKarma=o=>{if(o&&typeof o==='object'){
o.karmaGood=Number.isFinite(o.karmaGood)?Math.max(0,Math.min(KARMA_CAP,o.karmaGood)):0;
o.karmaBad=Number.isFinite(o.karmaBad)?Math.max(0,Math.min(KARMA_CAP,o.karmaBad)):0;}};
(d.agents||[]).forEach(fixKarma);(d.sects||[]).forEach(fixKarma);
(d.demonKings||[]).forEach(fixKarma);(d.ascended||[]).forEach(fixKarma);
(d.fallen||[]).forEach(f=>{fixKarma(f);
if(!Number.isFinite(f.karmaNet))f.karmaNet=Math.round((f.karmaGood||0)-(f.karmaBad||0));});
w.stats=Object.assign({karmaGoodGained:0,karmaBadGained:0,karmaAtonements:0,
karmaRetributions:0,karmaGratitude:0,karmaLightning:0,karmaHeartDemons:0,
demonFireCultivators:0,tribAttemptsGood:0,tribDeathsGood:0,
tribAttemptsBad:0,tribDeathsBad:0,tribAttemptsNeutral:0,tribDeathsNeutral:0,
sectPromotions:0,sectDemotions:0,daotongUsurpations:0,rankChallenges:0,
arrayBroken:0,arrayRaidsRepelled:0,arrayMaxLevel:0,
partnerFormed:0,partnerDivorces:0,partnerFeuds:0,partnerMartyrdom:0,
partnerRevenge:0,heartSealed:0,partnerRemarried:0,oldCoupleSitting:0,
childrenBorn:0,mortalChildrenBorn:0,childrenAwakened:0,geniusChildren:0,
childRebels:0,childDemon:0,parentProtect:0,parentInvest:0,inheritanceEvents:0,
clansFormed:0,clanRises:0,clanDeclines:0,clansExtinct:0,clanMarriages:0,
dualCultivationYears:0,partnerHeals:0,partnerRescues:0,
masterFormed:0,masterTransmissions:0,masterRescues:0,masterInheritances:0,
discipleBetrayals:0,masterFeuds:0,masterPurges:0,
leaderSuccessions:0,leaderRetirements:0,successionDisputes:0,
sectSplits:0,elderRebellions:0,internalStrife:0,
seclusions:0,seclusionYears:0,enlightenments:0,
heartDemonEvents:0,deviationDeaths:0,
veinExhausted:0,veinRecovered:0,dragonWars:0,dragonTransfers:0,
buildingsBuilt:0,buildingsDamaged:0,caveCaptured:0,resourceWars:0,
resourceWarWins:0,caveExplorations:0,demonVeinOccupied:0,
veinRevivals:0,veinNewborn:0,dragonAwakenings:0,veinMigrated:0,
demonCourtFounded:0,demonCourtCollapsed:0,demonEmperorSuccessions:0,demonCourtChallenges:0,
demonCourtWars:0,demonCourtWarWins:0,coordinatedBeastTides:0,humanDemonTrades:0,demonEnvoys:0,
antiDemonAlliances:0,demonCollusions:0,demonCollusionsExposed:0,guardianDefections:0,
guardianDefenses:0,transformedGuests:0,demonSpies:0,demonExposures:0,humanDemonPartners:0,
demonCoresTraded:0,demonCoreValue:0,demonEmperorAscensions:0,
enclaveUpkeepPaid:0,enclaveLost:0,enclaveTilesLost:0,enclaveAnchored:0,contiguousSpoils:0,plunderInsteadOfAnnex:0,
basinAutoChoices:0,basinManualChoices:0,basinInterventions:0,basinGuardSaves:0,basinTrials:0,
epochChanges:0,epochExceptions:0,milestonesAchieved:0,milestoneMerit:0,
townPromotions:0,townDemotions:0,townFamines:0,townReliefs:0,
townUprisings:0,townMigrations:0,capitalMoves:0,
climateTransitions:0,climateDroughts:0,climateFloods:0,climateLocusts:0,
climatePlagues:0,climateReliefs:0,climateLootings:0,
climateDisasterLoss:0,climateMaxLossFrac:0,
infraBuilt:0,infraDamaged:0,infraDecayed:0,infraReliefs:0,
academyBuilt:0,academyDecayed:0,examsHeld:0,examCandidates:0,
examTopScholars:0,corruptionCases:0,scholarMigrations:0,
academyDisciples:0,templeBuilt:0,templeDecayed:0,miracles:0,
cultTroubles:0,cultRaids:0,escortBuilt:0,escortDecayed:0,caravans:0,
caravanSuccess:0,caravanRobbed:0,caravanRepels:0,caravanReliefs:0,
rareGoods:0,caravanLoss:0,workshopBuilt:0,workshopDecayed:0,
farmTools:0,masterCraftsmen:0,workshopAccidents:0,weaponLevies:0,
econArbTransfers:0,econArbVolume:0,econArbGoods:0,econPriceLogs:0,
econPriceMin:1,econPriceMax:1,
aspirationActions:0,aspirationShifts:0,aspirationActionsByKind:{}},w.stats);
      w.agents=d.agents;w.villages=d.villages;
      // 道侶兒女欄位預設：舊存檔補齊、修復不對稱/失效道侶參照
      {const byId=new Map(w.agents.map(a=>[a.id,a]));
      for(const a of w.agents){
        w.ensureFamilyFields(a);
        if(!a.family&&a.familySurname)a.family=a.familySurname+'氏';
        if(a.partnerId){
          const mate=byId.get(a.partnerId);
          if(!mate||!mate.alive){
            a.formerPartnerName=a.partnerName||a.formerPartnerName;
            a.partnerId=null;a.partnerName=null;a.partnerBond=0;
          }else if(mate.partnerId!==a.id&&!mate.partnerId){
            mate.partnerId=a.id;mate.partnerName=a.name;
            mate.partnerBond=a.partnerBond||55;mate.partnerSince=a.partnerSince||w.year;
            mate.partnerOrigin=a.partnerOrigin||'江湖偶遇';
          }else if(mate.partnerId!==a.id){
            a.formerPartnerName=a.partnerName||a.formerPartnerName;
            a.partnerId=null;a.partnerName=null;a.partnerBond=0;
          }
        }
      }}
      // tiles 重建（moist 僅生成期使用，還原為中性值）
      w.tiles=[];
      for(let i=0;i<W*H;i++){
        const ti=parseInt(d.tiles.types[i],36);
        if(!(ti>=0&&ti<TILE_TYPE_KEYS.length))return null;
        const ri=d.tiles.res?parseInt(d.tiles.res[i],36):0;
        const ei=d.tiles.elev?parseInt(d.tiles.elev[i],36):18;
        w.tiles.push({x:i%W,y:Math.floor(i/W),type:TILE_TYPE_KEYS[ti],
          elev:(Number.isFinite(ei)?ei:18)/35*1.2,moist:0.5,
          resource:ri>0?(RESOURCE_KEYS[ri-1]||null):null,
          village:null,sectId:null,qiBoost:0});
      }
      if(Array.isArray(d.tiles.qiBoost))
        for(const e of d.tiles.qiBoost)
          if(Array.isArray(e)&&w.tiles[e[0]])w.tiles[e[0]].qiBoost=e[1]||0;
      // 靈脈/洞天欄位：新存檔還原品階與靈氣；舊存檔依地形資源確定性推導
      w.initVeins(true);
      if(Array.isArray(d.tiles.veins)){
        // 新格式存檔的 veins 陣列為權威值：先清推導結果再還原，
        // 已枯竭/消失的靈脈不得在載入時被地形推導復活
        for(const t of w.tiles){t.veinGrade=0;t.veinQi=0;t.veinExhausted=false;}
        for(const e of d.tiles.veins)
          if(Array.isArray(e)&&w.tiles[e[0]]){
            w.tiles[e[0]].veinGrade=e[1];w.tiles[e[0]].veinQi=e[2];
          }
      }
      if(Array.isArray(d.tiles.cave))
        for(const e of d.tiles.cave)
          if(Array.isArray(e)&&w.tiles[e[0]])w.tiles[e[0]].caveLevel=e[1];
      for(const v of w.villages){const t=w.tile(v.x,v.y);if(t)t.village=v;}
      // sects 重建：territory 陣列還原 Set、回填 tile.sectId、重算 strongest
      w.sects=d.sects;
      for(const s of w.sects){
        s.territory=new Set(Array.isArray(s.territory)?s.territory:[]);
        for(const idx of s.territory)if(w.tiles[idx])w.tiles[idx].sectId=s.id;
        s.strongest=null;
        for(const a of w.agents)
          if(a.alive&&a.sectId===s.id&&(!s.strongest||a.realm>s.strongest.realm
            ||(a.realm===s.strongest.realm&&a.progress>s.strongest.progress)))
            s.strongest=a;
        // 品階/大陣欄位預設：舊存檔無此欄位時依現況推算品階、大陣以弟子/財富估計
        if(!Number.isFinite(s.arrayLevel))
          s.arrayLevel=Math.min(6,(s.disciples||0)/900+(s.wealth||0)/15000);
        s.arrayLevel=Math.max(0,Math.min(ARRAY_MAX,s.arrayLevel));
        w.ensureSectFaith(s); // 舊存檔無願力池補 0、畸形值夾界
        if(!Number.isFinite(s.arrayMasters))s.arrayMasters=0;
        s.rankScore=w.sectRankScore(s);
        if(!Number.isInteger(s.rank)||s.rank<0||s.rank>3){
          s.rank=w.rankForScore(s.rankScore,0);s.rankSince=w.year;
        }
        if(!Number.isFinite(s.rankSince))s.rankSince=w.year;
        // 洞天建築預設：舊存檔無此欄位時依弟子/財富估計（不超容量，normalize 再裁）
        if(!s.buildings||typeof s.buildings!=='object'){
          const est=Math.min(6,Math.floor((s.disciples||0)/1400+(s.wealth||0)/9000));
          s.buildings={herbGarden:0,alchemyRoom:0,library:0,arena:0,spiritArray:0};
          const order=['arena','library','alchemyRoom','herbGarden','spiritArray'];
          for(let i=0;i<est;i++)s.buildings[order[i%order.length]]++;
        }
        w.ensureBuildings(s);
      }
      // 道統唯一性裁決（舊存檔推算或損壞存檔可能出現多席道統）
      for(const evilFlag of [false,true]){
        const holders=w.sects.filter(s=>!!s.evil===evilFlag&&(s.rank||0)>=3)
          .sort((x,y)=>y.rankScore-x.rankScore);
        for(const extra of holders.slice(1))extra.rank=2;
      }
      if(typeof d.tiles.sect==='string'&&d.tiles.sect.length===W*H){
        const alphabet='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
        for(let i=0;i<W*H;i++){
          const si=alphabet.indexOf(d.tiles.sect[i]);
          w.tiles[i].sectId=si>0&&w.sects[si-1]?w.sects[si-1].id:null;
        }
      }
      w._sectMap=new Map(w.sects.map(s=>[s.id,s]));
      w._land=null; // landTiles() 惰性重建
      // 師徒/內政欄位預設：舊存檔補凝聚力/門規、修復失效 masterId/掌門/長老/嫡傳參照
      for(const a of w.agents)w.ensureMasterFields(a);
      w.normalizeMasterRelations();
      for(const s of w.sects)w.ensureGovernanceFields(s);
      w.governanceYear(false); // 掌門必為在世宗門成員；無掌門欄位舊存檔依德高/境界推選
      w.normalizeDaoState(); // 舊存檔無道心/瓶頸/閉關欄位：依業力推導、異常值夾值、閉關硬上限裁決
      w.normalizeVeinState(); // 舊存檔無靈脈/建築欄位：推導品階、建築夾容量、重算宗門靈脈
      w.migrateLegacyVeins(); // 靈脈復甦遷移：總數明顯偏低（舊存檔枯竭）確定性補種並保證龍脈候選
      w.normalizeVeinState(); // 補種後再裁決：品階/靈氣夾值、宗門靈脈重算
      for(const f of w.fallen){const dh=w.daoNum(f.daoHeart);
        f.daoHeart=Number.isFinite(dh)?Math.max(0,Math.min(100,Math.round(dh))):null;
        if(f.daoNote!==null&&typeof f.daoNote!=='string')f.daoNote=null;}
      w.cleanupRelations(); // 舊存檔可能含同盟+仇恨衝突/已滅宗門殘留，載入即裁決
      w.normalizeDemonCourtState(); // 舊存檔無王庭/化形欄位補預設，畸形王庭裁決繼承或崩解
      const b=d.basin;
      if(b&&typeof b==='object'){
        // 舊存檔只有 id/stones/notes：ensureBasinState 補 autoChoice=true 等預設
        w.basin={...b,id:Number.isSafeInteger(b.id)?b.id:null,
          stones:Number.isFinite(b.stones)?Math.max(0,Math.min(100,Math.floor(b.stones))):0,
          notes:Array.isArray(b.notes)?b.notes.filter(t=>typeof t==='string').slice(0,40):[]};
        w.ensureBasinState();
        if(!w.basinOwner()){w.basin.id=null;w.basin.stones=0;w.basin.pendingOpportunity=null;w.basin.guardCharges=0;}
      }
 w.ensureTownState(true); // 舊存檔聚落無民生欄位：依人口/國力/坊市推導（不刷大事記/不給功德）
 w.ensureEpochState(); // 舊存檔補紀：依現況判定紀元、已達成里程碑標載入前（不刷大事記/不給功德）
 w.ensureClimateState(); // 舊存檔無天時：依紀元/靈氣推導（不刷大事記/不給功德/不選主角）
      w.regions=null;w._regionGrid=null;
      w.ensureRegions(); // 舊存檔無州郡欄位：依種子＋地形確定性推導完整區域層（不改功德/年份/主角）
      w.ensureEconomy(); // 舊存檔無貨價欄位：依現況供需推導完整各州貨價（不改功德/人口/主角/不刷大事記）
      w.normalizeAspirationState(); // 舊存檔無志向/年表：依現況際遇推導志向（不改功德/年份/主角/不刷大事記）
      for(const a of w.agents) // 出生州缺失（舊存檔）依所在格補齊，之後 round-trip 保留
        if(!Number.isInteger(a.regionId)||!w.regions[a.regionId]){
          const reg=w.regionAt(a.x,a.y);
          a.regionId=reg?reg.id:null;
        }
      return w;
    }catch(e){return null;}
  }

  realmCounts(){
    const cur=REALMS.map(()=>0);
    for(const a of this.agents)if(a.alive)cur[a.realm]++;
    for(let i=1;i<=4;i++)cur[i]+=Math.round(this.pool[i]);
    return cur;
  }
  prodigies(n){ // 天驕榜：年輕高境界
    return this.livingCultivators().filter(a=>a.realm>=2)
      .sort((a,b)=>(b.realm/Math.max(20,b.age))-(a.realm/Math.max(20,a.age))).slice(0,n||5);
  }
  leaderboard(n){
    return this.livingCultivators()
      .sort((a,b)=>b.realm-a.realm||b.progress-a.progress||b.age-a.age).slice(0,n||10);
  }
}

/* ============ Node 測試匯出 ============ */
if(typeof module!=='undefined'&&module.exports){
  module.exports={World,REALMS,TERRAINS,RESOURCES,DEATH_CAUSES,TECHNIQUE_GRADES,DEMON_TIERS,W,H,SAVE_VERSION,CALAMITY_KINDS,SECT_RANKS,SECT_RANK_UP,SECT_RANK_DOWN,ARRAY_MAX,PARTNER_ORIGINS,FERTILITY_BY_REALM,CLAN_TIERS,MAX_ELDERS,MAX_SECTS_SPLIT,MASTER_BONUS_CAP,MASTER_ORIGINS,DAO_HEART_DEFAULT,SECLUSION_MAX_YEARS,SECLUSION_RATE_BONUS,BOTTLENECK_PENALTY_CAP,BOTTLENECK_BONUS_CAP,DAO_HEART_BREAK_CAP,DAO_HEART_TRIB_CAP,HEART_DEMON_P_CAP,VEIN_GRADES,VEIN_QI_MAX,BUILDING_TYPES,BUILDING_KEYS,BUILDING_MAX,VEIN_REVIVAL_PERIOD,VEIN_TOTAL_CAP,VEIN_MIGRATION_THRESHOLD,VEIN_MIGRATION_TARGET,DEMON_COURT_MIN_KINGS,DEMON_COURT_MIN_TIER_SUM,DEMON_RELATION_MIN,DEMON_RELATION_MAX,DEMON_HUMAN_ROLES,FACTION_HATCH_BY_RANK,factionHatchSpec,territoryBorderSegments,hatchSegmentsForTile,factionLabelLayout,demonCourtTerritoryMask,BASIN_OPPORTUNITIES,BASIN_INTERVENTIONS,BASIN_PERSONALITIES,ENCLAVE_ANCHOR_MIN,EPOCH_KINDS,EPOCH_MIN_YEARS,EPOCH_EXCEPTION_MIN_YEARS,EPOCH_EVAL_INTERVAL,EPOCH_STREAK_NEEDED,EPOCH_HISTORY_CAP,MILESTONE_DEFS,TOWN_TIERS,TOWN_WELFARE_MIN,TOWN_WELFARE_MAX,TOWN_AWAKEN_MIN,TOWN_AWAKEN_MAX,CLIMATE_KINDS,CLIMATE_REGIONS,CLIMATE_DISASTERS,CLIMATE_MIN_YEARS,CLIMATE_STREAK_NEEDED,CLIMATE_HISTORY_CAP,CLIMATE_RECENT_CAP,CLIMATE_MAX_LOSS_FRAC,CLIMATE_MITIGATION_CAP,CLIMATE_AWAKEN_MIN,CLIMATE_AWAKEN_MAX,INFRA_KINDS,INFRA_MAX,INFRA_MITIGATION_CAP,INFRA_WELFARE_CAP,ACADEMY_MAX,EXAM_PERIOD,EXAM_WELFARE_CAP,EXAM_AWAKEN_MIN,EXAM_AWAKEN_MAX,TEMPLE_MAX,FAITH_WELFARE_CAP,FAITH_AWAKEN_MIN,FAITH_AWAKEN_MAX,FAITH_WISH_CAP,FAITH_MITIGATION_CAP,ESCORT_MAX,TRADE_ROUTE_CAP,TRADE_WELFARE_CAP,TRADE_AWAKEN_MIN,TRADE_AWAKEN_MAX,TRADE_CARGO_CAP,TRADE_ROB_MIN,TRADE_ROB_MAX,WORKSHOP_MAX,CRAFT_WELFARE_CAP,CRAFT_AWAKEN_MIN,CRAFT_AWAKEN_MAX,VIEW_SCALE_MIN,VIEW_SCALE_MAX,clampView,screenToWorld,zoomViewAt,MAJOR_BANNER_KEYWORDS,isMajorBannerEvent,PENTATONIC_MAJOR,PENTATONIC_MINOR,BGM_ROOT_HZ,pentatonicFreq,bgmMoodFor,sfxForEventText,SFX_PRIORITY,INTERVENTION_PITCH,PREHISTORY_OPTIONS,PREHISTORY_DEFAULT,normalizePrehistoryYears,prehistoryStageLabel,prehistorySummary,settlePrehistory,DRAWER_PAGES,normalizeDrawerPage,truncateEventText,tickerEvents,GUIDE_STEPS,HANDBOOK_CATEGORIES,HANDBOOK_ENTRIES,HINT_DEFS,HINT_IDS,hintForState,normalizeGuideState,veteranGuideState,searchHandbook,REGION_MIN,REGION_MAX,REGION_ROOT_BIAS,REGION_ROOT_BIAS_CAP,REGION_TECHNIQUE_POOLS,MAP_LAYER_MODES,normalizeMapLayerMode,nextMapLayerMode,regionCountForLand,ASPIRATIONS,ASPIRATION_KEYS,ASPIRATION_SHIFT_COOLDOWN,ASPIRATION_SHIFT_MARGIN,LIFE_LOG_CAP,FALLEN_CAP,ASPIRATION_ACTION_P,GOODS,GOOD_KEYS,ECON_PRICE_MIN,ECON_PRICE_MAX,ECON_ARB_GAP,ECON_ARB_YEAR_CAP,ECON_LOG_COOLDOWN,ECON_SHOCK_MAX,ECON_KIND_SUPPLY,econClampPrice};
}

/* ============ 瀏覽器 UI ============ */
if(typeof document!=='undefined'){
  const $=id=>document.getElementById(id);
  const canvas=$('map'),ctx=canvas.getContext('2d');
  ctx.imageSmoothingEnabled=false; // 像素風：縮放不平滑
  /* 地圖視角（Steam 批次 1）：純 UI 狀態，不進世界存檔。 */
  let view={scale:1,ox:0,oy:0};
  const WORLD_PX_W=W*TILE,WORLD_PX_H=H*TILE;
  function updateZoomLabel(){
    const el=$('zoom-label');
    if(el)el.textContent=Math.round(view.scale*100)+'%';
  }
  function setView(next){view=clampView(next,canvas.width,canvas.height,WORLD_PX_W,WORLD_PX_H);updateZoomLabel();}
  function resetView(){setView({scale:1,ox:0,oy:0});draw();}
  /* 重大事件通知偏好：獨立 localStorage key，不進世界存檔。 */
  const UI_PREFS_KEY='xiuzhen-simulator-ui-prefs-v1';
  let uiPrefs={banner:true,bannerPause:false,audioMuted:false,bgm:true,sfx:true,volume:0.7,
    prehistory:PREHISTORY_DEFAULT,drawer:null,mapLayer:'faction',pinnedPersons:[],
    guide:{done:false,hints:{}}};
  try{
    const raw=localStorage.getItem(UI_PREFS_KEY);
    if(raw){const parsed=JSON.parse(raw);
      uiPrefs={banner:parsed.banner!==false,bannerPause:parsed.bannerPause===true,
        audioMuted:parsed.audioMuted===true,bgm:parsed.bgm!==false,sfx:parsed.sfx!==false,
        volume:(typeof parsed.volume==='number'&&parsed.volume>=0&&parsed.volume<=1)?parsed.volume:0.7,
        prehistory:normalizePrehistoryYears(parsed.prehistory),
        drawer:normalizeDrawerPage(parsed.drawer),
        mapLayer:normalizeMapLayerMode(parsed.mapLayer),
        pinnedPersons:Array.isArray(parsed.pinnedPersons)
          ?parsed.pinnedPersons.filter(x=>x&&typeof x.seed==='string'
            &&Number.isFinite(x.id)&&typeof x.name==='string').slice(0,12):[],
        // 批次 8 前已有 prefs 者為老玩家：引導視為完成、提示全看過，不打擾續玩
        guide:parsed.guide!==undefined?normalizeGuideState(parsed.guide)
          :veteranGuideState()};}

  }catch(e){/* 偏好讀取失敗用預設 */}
  function saveUiPrefs(){try{localStorage.setItem(UI_PREFS_KEY,JSON.stringify(uiPrefs));}catch(e){}}
  /* ============ 音效與 BGM（Steam 批次 2）：WebAudio 程序合成 ============
     無外部音檔。AudioContext 懶建立，首次使用者手勢後才啟動（autoplay 政策）。
     三軌：master（主音量/靜音）← bgmGain / sfxGain；BGM 另有 feedback delay 殘響。 */
  let actx=null,masterGain=null,bgmGain=null,sfxGain=null,bgmDelaySend=null;
  let audioStarted=false,bgmTimer=null,nextNoteTime=0,melodyDegree=4,noteCount=0;
  let bgmMood='calm',lastWarYear=-10000;
  const lastSfxAt={};let lastEventSfxAt=0;
  function ensureAudio(){
    if(actx)return true;
    const AC=typeof window!=='undefined'&&(window.AudioContext||window.webkitAudioContext);
    if(!AC)return false;
    try{
      actx=new AC();
      masterGain=actx.createGain();masterGain.connect(actx.destination);
      bgmGain=actx.createGain();bgmGain.gain.value=0.5;bgmGain.connect(masterGain);
      sfxGain=actx.createGain();sfxGain.gain.value=0.9;sfxGain.connect(masterGain);
      // 簡易殘響：feedback delay + 低通，送入 bgmGain
      const delay=actx.createDelay(1);delay.delayTime.value=0.38;
      const fb=actx.createGain();fb.gain.value=0.34;
      const damp=actx.createBiquadFilter();damp.type='lowpass';damp.frequency.value=1700;
      bgmDelaySend=actx.createGain();bgmDelaySend.gain.value=0.32;
      bgmDelaySend.connect(delay);delay.connect(damp);damp.connect(fb);fb.connect(delay);
      damp.connect(bgmGain);
      applyAudioPrefs(true);
      return true;
    }catch(e){actx=null;return false;}
  }
  function applyAudioPrefs(immediate){
    if(!actx||!masterGain)return;
    const target=uiPrefs.audioMuted?0:uiPrefs.volume;
    if(immediate)masterGain.gain.value=target;
    else masterGain.gain.setTargetAtTime(target,actx.currentTime,0.05);
  }
  function syncAudioButtons(){
    const set=(id,label,on,title)=>{
      const el=$(id);if(!el)return;
      el.textContent=label;el.classList.toggle('active',!!on);
      el.setAttribute('aria-pressed',String(!!on));if(title)el.title=title;
    };
    set('btn-audio-toggle',(uiPrefs.audioMuted?'🔇 聲音：關':'🔊 聲音：開')
      +(audioStarted?'':'（點擊任意處啟動）'),!uiPrefs.audioMuted,
      '總開關：BGM 與音效。瀏覽器政策需首次點擊/按鍵後才啟動音訊');
    set('btn-bgm-toggle','🎵 BGM：'+(uiPrefs.bgm?'開':'關'),uiPrefs.bgm,'生成式古琴風背景音樂');
    set('btn-sfx-toggle','🔔 音效：'+(uiPrefs.sfx?'開':'關'),uiPrefs.sfx,'事件與操作音效');
    const vol=$('audio-volume');
    if(vol&&document.activeElement!==vol)vol.value=String(Math.round(uiPrefs.volume*100));
  }
  function startAudio(){
    if(!ensureAudio())return;
    if(actx.state==='suspended')actx.resume();
    if(!audioStarted){audioStarted=true;syncAudioButtons();}
    startBgmScheduler();
  }
  document.addEventListener('pointerdown',startAudio);
  document.addEventListener('keydown',startAudio);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)stopBgmScheduler();
    else if(audioStarted)startBgmScheduler();
  });
  /* 古琴撥弦合成：三角波基音＋正弦八度泛音，指數衰減＋低通掃頻。 */
  function pluck(freq,when,vel,dest){
    if(!actx)return;
    const out=actx.createGain();out.gain.value=0;
    const filt=actx.createBiquadFilter();filt.type='lowpass';filt.Q.value=0.6;
    filt.frequency.setValueAtTime(Math.min(4200,freq*7),when);
    filt.frequency.exponentialRampToValueAtTime(Math.max(420,freq*1.6),when+1.6);
    out.connect(filt);filt.connect(dest||bgmGain);
    if(bgmDelaySend&&(!dest||dest===bgmGain))filt.connect(bgmDelaySend);
    const peak=vel||0.16;
    out.gain.setValueAtTime(0,when);
    out.gain.linearRampToValueAtTime(peak,when+0.006);
    out.gain.exponentialRampToValueAtTime(0.0001,when+2.9);
    const o1=actx.createOscillator();o1.type='triangle';o1.frequency.value=freq;
    const o2=actx.createOscillator();o2.type='sine';o2.frequency.value=freq*2;
    const g2=actx.createGain();g2.gain.value=0.32;
    o1.connect(out);o2.connect(g2);g2.connect(out);
    o1.start(when);o2.start(when);o1.stop(when+3);o2.stop(when+3);
  }
  function scheduleBgmNote(when){
    const tense=bgmMood==='tense';
    const scale=tense?PENTATONIC_MINOR:PENTATONIC_MAJOR;
    noteCount++;
    if(noteCount%4===1) // 低音根音（緊張時更重、更頻繁）
      pluck(BGM_ROOT_HZ/2,when,tense?0.22:0.15);
    const restP=tense?0.12:0.3;
    if(Math.random()>=restP){
      // 旋律隨機漫步，範圍約兩個八度，傾向回歸中段
      const step=[-2,-1,-1,0,1,1,2][Math.floor(Math.random()*7)];
      melodyDegree=Math.max(0,Math.min(9,melodyDegree+step));
      if(melodyDegree<=0||melodyDegree>=9)melodyDegree+=melodyDegree<=0?1:-1;
      pluck(pentatonicFreq(BGM_ROOT_HZ,scale,melodyDegree),when,tense?0.17:0.15);
      if(tense&&Math.random()<0.3) // 緊張時偶有低八度應和
        pluck(pentatonicFreq(BGM_ROOT_HZ/2,scale,melodyDegree),when+0.02,0.1);
    }
    const gap=tense?1.1+Math.random()*1.4:1.8+Math.random()*1.4; // 1.8–3.2 秒一音
    return gap;
  }
  function startBgmScheduler(){
    if(!actx||bgmTimer||!uiPrefs.bgm||uiPrefs.audioMuted)return;
    nextNoteTime=Math.max(nextNoteTime,actx.currentTime+0.15);
    bgmTimer=setInterval(()=>{ // lookahead：每 250ms 排未來 0.7 秒的音符
      if(!actx||document.hidden)return;
      while(nextNoteTime<actx.currentTime+0.7)
        nextNoteTime+=scheduleBgmNote(nextNoteTime);
    },250);
  }
  function stopBgmScheduler(){
    if(bgmTimer){clearInterval(bgmTimer);bgmTimer=null;}
    nextNoteTime=0;
  }
  function updateBgmMood(){
    const phase=world&&world.calamity?world.calamity.phase:null;
    const mood=bgmMoodFor({calamityPhase:phase,
      yearsSinceWar:world?world.year-lastWarYear:9999});
    bgmMood=mood; // 只改參數，不重啟排程，無斷音
  }
  /* ---- 事件音效合成 ---- */
  function noiseBuffer(dur){
    const len=Math.max(1,Math.floor(actx.sampleRate*dur));
    const buf=actx.createBuffer(1,len,actx.sampleRate);
    const d=buf.getChannelData(0);
    for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
    return buf;
  }
  function sfxThunder(when){
    const src=actx.createBufferSource();src.buffer=noiseBuffer(1.8);
    const filt=actx.createBiquadFilter();filt.type='lowpass';filt.Q.value=0.4;
    filt.frequency.setValueAtTime(4200,when);
    filt.frequency.exponentialRampToValueAtTime(110,when+1.5);
    const g=actx.createGain();
    g.gain.setValueAtTime(0,when);
    g.gain.linearRampToValueAtTime(0.55,when+0.03);
    g.gain.exponentialRampToValueAtTime(0.0001,when+1.8);
    src.connect(filt);filt.connect(g);g.connect(sfxGain);
    src.start(when);src.stop(when+1.9);
    const sub=actx.createOscillator();sub.type='sine';
    sub.frequency.setValueAtTime(58,when);
    sub.frequency.exponentialRampToValueAtTime(34,when+1.4);
    const sg=actx.createGain();
    sg.gain.setValueAtTime(0.3,when);
    sg.gain.exponentialRampToValueAtTime(0.0001,when+1.6);
    sub.connect(sg);sg.connect(sfxGain);sub.start(when);sub.stop(when+1.7);
  }
  function sfxBell(when){
    const base=392,partials=[[1,0.3,3.4],[2.02,0.18,2.4],[2.74,0.12,1.7],[3.76,0.07,1.1],[5.4,0.04,0.6]];
    for(const [ratio,amp,dur] of partials){
      const o=actx.createOscillator();o.type='sine';o.frequency.value=base*ratio;
      const g=actx.createGain();
      g.gain.setValueAtTime(amp,when);
      g.gain.exponentialRampToValueAtTime(0.0001,when+dur);
      o.connect(g);g.connect(sfxGain);if(bgmDelaySend)g.connect(bgmDelaySend);
      o.start(when);o.stop(when+dur+0.05);
    }
  }
  function sfxDoom(when){
    const o=actx.createOscillator();o.type='sawtooth';
    o.frequency.setValueAtTime(98,when);
    o.frequency.exponentialRampToValueAtTime(46,when+1.8);
    const filt=actx.createBiquadFilter();filt.type='lowpass';filt.frequency.value=320;
    const g=actx.createGain();
    g.gain.setValueAtTime(0,when);
    g.gain.linearRampToValueAtTime(0.26,when+0.12);
    g.gain.exponentialRampToValueAtTime(0.0001,when+2.1);
    o.connect(filt);filt.connect(g);g.connect(sfxGain);
    o.start(when);o.stop(when+2.2);
  }
  function sfxSecret(when){
    [0,1,2,4].forEach((deg,i)=>
      pluck(pentatonicFreq(523.25,PENTATONIC_MAJOR,deg),when+i*0.13,0.13,sfxGain));
  }
  function sfxCast(when,action){
    const base=INTERVENTION_PITCH[action]||523.25;
    const o=actx.createOscillator();o.type='sine';
    o.frequency.setValueAtTime(base*0.75,when);
    o.frequency.exponentialRampToValueAtTime(base*1.5,when+0.32);
    const g=actx.createGain();
    g.gain.setValueAtTime(0,when);
    g.gain.linearRampToValueAtTime(0.14,when+0.05);
    g.gain.exponentialRampToValueAtTime(0.0001,when+0.55);
    o.connect(g);g.connect(sfxGain);if(bgmDelaySend)g.connect(bgmDelaySend);
    o.start(when);o.stop(when+0.6);
    pluck(base*2,when+0.1,0.06,sfxGain);
  }
  function sfxBlip(when,freq,amp,dur){
    const o=actx.createOscillator();o.type='sine';o.frequency.value=freq;
    const g=actx.createGain();
    g.gain.setValueAtTime(amp,when);
    g.gain.exponentialRampToValueAtTime(0.0001,when+dur);
    o.connect(g);g.connect(sfxGain);o.start(when);o.stop(when+dur+0.02);
  }
  function playSfx(name,action){
    if(!actx||!audioStarted||uiPrefs.audioMuted||!uiPrefs.sfx)return;
    const now=performance.now();
    if(now-(lastSfxAt[name]||0)<120)return; // 同類節流
    const isEvent=['thunder','bell','doom','secret','banner'].includes(name);
    if(isEvent&&now-lastEventSfxAt<350)return; // 20× 速度下事件音效頻率上限
    lastSfxAt[name]=now;if(isEvent)lastEventSfxAt=now;
    const when=actx.currentTime+0.01;
    if(name==='thunder')sfxThunder(when);
    else if(name==='bell')sfxBell(when);
    else if(name==='doom')sfxDoom(when);
    else if(name==='secret')sfxSecret(when);
    else if(name==='cast')sfxCast(when,action);
    else if(name==='banner'){sfxBlip(when,659.25,0.09,0.35);sfxBlip(when+0.14,987.77,0.08,0.45);}
    else if(name==='confirm')sfxBlip(when,880,0.07,0.18);
    else sfxBlip(when,660,0.045,0.09); // click
  }
  /* 音訊控制列接線 */
  const audioToggle=$('btn-audio-toggle'),bgmToggle=$('btn-bgm-toggle'),
    sfxToggle=$('btn-sfx-toggle'),volumeSlider=$('audio-volume');
  if(audioToggle)audioToggle.onclick=()=>{
    uiPrefs.audioMuted=!uiPrefs.audioMuted;saveUiPrefs();
    startAudio();applyAudioPrefs(false);
    if(uiPrefs.audioMuted)stopBgmScheduler();else startBgmScheduler();
    syncAudioButtons();
  };
  if(bgmToggle)bgmToggle.onclick=()=>{
    uiPrefs.bgm=!uiPrefs.bgm;saveUiPrefs();startAudio();
    if(uiPrefs.bgm)startBgmScheduler();else stopBgmScheduler();
    syncAudioButtons();
  };
  if(sfxToggle)sfxToggle.onclick=()=>{
    uiPrefs.sfx=!uiPrefs.sfx;saveUiPrefs();startAudio();syncAudioButtons();
    if(uiPrefs.sfx)playSfx('confirm');
  };
  if(volumeSlider)volumeSlider.addEventListener('input',()=>{
    uiPrefs.volume=Math.max(0,Math.min(1,Number(volumeSlider.value)/100));
    saveUiPrefs();startAudio();applyAudioPrefs(false);
  });
  document.addEventListener('click',ev=>{
    const btn=ev.target&&ev.target.closest?ev.target.closest('button'):null;
    if(!btn||btn.disabled)return;
    if(btn.classList.contains('intervention')||btn.dataset.basinAction)return; // 施放音另播
    if(btn.id==='btn-audio-toggle'||btn.id==='btn-bgm-toggle'||btn.id==='btn-sfx-toggle')return;
    playSfx('click');
  });
  syncAudioButtons();
  let lastSeenEvent=null; // 橫幅基準：此事件（含）之前皆視為舊事件
  const bannerQueue=[];let bannerTimer=null,bannerShowing=false;
  function resetBannerBaseline(){
    lastSeenEvent=world.events.length?world.events[world.events.length-1]:null;
    bannerQueue.length=0;bannerShowing=false;
    if(bannerTimer){clearTimeout(bannerTimer);bannerTimer=null;}
    const el=$('major-banner');if(el){el.hidden=true;el.classList.remove('fade-out');}
  }
  function showNextBanner(){
    const el=$('major-banner'),textEl=$('major-banner-text');
    if(!el||!textEl){bannerQueue.length=0;bannerShowing=false;return;}
    const ev=bannerQueue.shift();
    if(!ev){bannerShowing=false;el.hidden=true;return;}
    bannerShowing=true;
    textEl.textContent='第'+ev.year+'年 · '+ev.text;
    el.hidden=false;el.classList.remove('fade-out');
    if(bannerTimer)clearTimeout(bannerTimer);
    bannerTimer=setTimeout(()=>{ // 顯示 6 秒後淡出，再播下一條
      el.classList.add('fade-out');
      bannerTimer=setTimeout(()=>{el.hidden=true;el.classList.remove('fade-out');showNextBanner();},650);
    },6000);
  }
  function enqueueBanner(ev){
    if(bannerQueue.length>=5)bannerQueue.shift(); // 佇列上限，避免洗版
    bannerQueue.push(ev);
    if(!bannerShowing)showNextBanner();
  }
  function checkMajorBanners(prevYear){
    const idx=lastSeenEvent?world.events.indexOf(lastSeenEvent):-1;
    const fresh=idx>=0?world.events.slice(idx+1):[];
    lastSeenEvent=world.events.length?world.events[world.events.length-1]:lastSeenEvent;
    const freshEvents=fresh.filter(e=>e.year>prevYear);
    if(freshEvents.some(e=>/大戰|戰爭|攻打|滅門|覆滅|獸潮|量劫/.test(String(e.text||''))))
      lastWarYear=world.year; // BGM 情緒：近期重大戰爭 → 緊張
    const majors=freshEvents.filter(isMajorBannerEvent);
    if(majors.length){ // 每步至多一聲，取優先序最高者，避免 20× 洗版
      const best=majors.map(e=>sfxForEventText(e.text))
        .sort((a,b)=>(SFX_PRIORITY[b]||0)-(SFX_PRIORITY[a]||0))[0];
      playSfx(best);
    }
    if(!majors.length)return;
    if(uiPrefs.banner)for(const ev of majors)enqueueBanner(ev);
    if(uiPrefs.bannerPause&&!paused){
      paused=true;$('btn-pause').textContent='▶ 繼續';schedule();
    }
  }
  /* 存檔/續玩/種子分享：localStorage 自動存檔（每 25 年、干預後、離開頁面前），
     ?seed=xxx 開啟即用該種子；分享種子與存檔種子相同時續玩存檔，
     不同時以分享種子開新局且暫停自動存檔，以免覆蓋訪客自己的存檔。 */
  const SAVE_KEY='xiuzhen-simulator-save-v1';
  let autosavePaused=false;
  function setSaveStatus(t){const el=$('save-status');if(el)el.textContent=t;}
  function saveWorld(manual){
    if(prehistoryRunning)return false; // 預演中不存檔，避免存到半成品世界
    try{
      const str=world.toSaveString();
      localStorage.setItem(SAVE_KEY,str);
      autosavePaused=false;
      setSaveStatus((manual?'💾 已存檔':'💾 自動存檔')+'：第 '+world.year+' 年（約 '
        +Math.max(1,Math.round(str.length/1024))+' KB）');
      return true;
    }catch(e){ // 儲存空間超限/被封鎖：提示但不崩潰，世界照常運行
      setSaveStatus('⚠ 存檔失敗（瀏覽器儲存空間不足或被封鎖），世界仍可繼續運行');
      return false;
    }
  }
  function readSavedWorld(){
    try{
      const str=localStorage.getItem(SAVE_KEY);
      return str?World.deserialize(str):null; // 舊版/損壞存檔回傳 null，安全忽略
    }catch(e){return null;}
  }
  function updateUrlSeed(){
    try{
      const url=new URL(location.href);
      url.searchParams.set('seed',world.seed);
      history.replaceState(null,'',url.toString());
    }catch(e){/* file:// 等環境忽略 */}
  }
  function shareLink(){
    updateUrlSeed();
    let link;
    try{const url=new URL(location.href);url.searchParams.set('seed',world.seed);link=url.toString();}
    catch(e){link=location.href.split('?')[0]+'?seed='+encodeURIComponent(world.seed);}
    const done=()=>setSaveStatus('🔗 分享連結已複製（種子：'+world.seed+'），開啟即以此種子開局');
    const fallback=()=>{ // clipboard API 不可用/被拒時的 fallback
      try{
        const ta=document.createElement('textarea');
        ta.value=link;ta.style.position='fixed';ta.style.opacity='0';
        document.body.appendChild(ta);ta.select();
        const ok=document.execCommand&&document.execCommand('copy');
        document.body.removeChild(ta);
        if(ok)done();else setSaveStatus('🔗 分享連結：'+link);
      }catch(e){setSaveStatus('🔗 分享連結：'+link);}
    };
    if(navigator.clipboard&&navigator.clipboard.writeText)
      navigator.clipboard.writeText(link).then(done,fallback);
    else fallback();
  }

  let urlSeed=null;
  try{urlSeed=new URLSearchParams(location.search).get('seed');}catch(e){}
  const savedWorld=readSavedWorld();
  let world,needsPrehistory=false,prehistoryRunning=false; // 新世界（首次造訪/分享種子）才預演；續玩不預演
  if(savedWorld&&(!urlSeed||urlSeed===savedWorld.seed)){
    world=savedWorld;
    world.log('💾 已續玩第 '+world.year+' 年存檔（種子：'+world.seed+'），天地運轉如初。','major');
    setSaveStatus('📂 已續玩第 '+world.year+' 年存檔（種子：'+world.seed+'）');
  }else{
    world=new World(urlSeed||new Date().toISOString().slice(0,10));
    needsPrehistory=uiPrefs.prehistory>0;
    if(urlSeed&&savedWorld){
      autosavePaused=true;
      setSaveStatus('🌍 已以分享種子「'+urlSeed+'」開局（自動存檔暫停，以免覆蓋你第 '
        +savedWorld.year+' 年存檔；按💾存檔即覆蓋）');
    }else if(urlSeed)setSaveStatus('🌍 已以分享種子「'+urlSeed+'」開局');
  }
  let speed=1,paused=false,timer=null;

  $('seed-input').value=world.seed;

  function shade(hex,amt){
    const n=parseInt(hex.slice(1),16);
    let r=(n>>16)+amt,g=((n>>8)&255)+amt,b=(n&255)+amt;
    r=Math.max(0,Math.min(255,r));g=Math.max(0,Math.min(255,g));b=Math.max(0,Math.min(255,b));
    return `rgb(${r},${g},${b})`;
  }
  // 預先產生每格的像素噪點，讓點陣風更豐富
  let speckle=[];
  function buildSpeckle(){
    const rng=mulberry32(hashSeed(world.seed+'-px'));
    speckle=world.tiles.map(()=>Array.from({length:6},()=>({x:Math.floor(rng()*7),y:Math.floor(rng()*7),d:rng()<0.5?-14:14})));
  }
  buildSpeckle();

  /* ============ 勢力邊緣（領地邊框・斜紋・旗幟標籤） ============
     參考勢力圖式渲染：領地以宗門色半透明填色＋45° 斜紋（品階愈高紋愈密、
     色愈濃），邊界逐格偵測後畫發光粗邊＋亮色核心線；妖族王庭為紫紅
     虛線鋸齒邊＋反向斜紋。領地圖層預渲染至 offscreen canvas，只在領地/
     品階/王庭位置變動（簽章改變）時重繪，hover 高亮與爭奪脈動走動態
     疊加層，不觸發重繪。純渲染，不寫入存檔。 */
  /* 地圖圖層（批次 5）：勢力 → 州界 → 勢力+州界 → 關，偏好存 UI prefs */
  let mapLayerMode=normalizeMapLayerMode(uiPrefs.mapLayer);
  let factionLayerOn=mapLayerMode==='faction'||mapLayerMode==='both';
  let regionLayerOn=mapLayerMode==='region'||mapLayerMode==='both';
  let hoverSectId=null,hoverDemonCourt=false;
  let pinnedSectId=null,pinnedDemonCourt=false;
  let terrainLayer=null,terrainLayerKey='';
  let regionLayer=null,regionLayerKey='';
  let territoryLayer=null,territoryLayerSig='',territoryMeta=null;
  let prevOwnerGrid=null,prevOwnerWorld=null,prevOwnerSeed=null;
  const contestedTiles=new Map(); // idx -> 脈動截止時間（最近易主的格）
  let contestedPulseScheduled=false,lastContestedPulse=0;
  function invalidateMapCaches(){
    terrainLayer=null;terrainLayerKey='';
    regionLayer=null;regionLayerKey='';
    territoryLayer=null;territoryLayerSig='';territoryMeta=null;
    prevOwnerGrid=null;prevOwnerWorld=null;prevOwnerSeed=null;
    contestedTiles.clear();
    hoverSectId=null;hoverDemonCourt=false;pinnedSectId=null;pinnedDemonCourt=false;
  }
  function hexRgb(hex){
    const n=parseInt(String(hex).replace('#',''),16);
    return [(n>>16)&255,(n>>8)&255,n&255];
  }
  function rgba(hex,a){const c=hexRgb(hex);return `rgba(${c[0]},${c[1]},${c[2]},${a})`;}
  function mixHex(hex,target,t){
    const a=hexRgb(hex),b=hexRgb(target);
    return `rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')})`;
  }
  function makeLayerCanvas(){
    const c=document.createElement('canvas');
    c.width=canvas.width;c.height=canvas.height;return c;
  }
  function ensureTerrainLayer(){
    const key=world.seed+'|'+world.tiles.length;
    if(terrainLayer&&terrainLayerKey===key)return terrainLayer;
    terrainLayer=makeLayerCanvas();terrainLayerKey=key;
    const g=terrainLayer.getContext('2d');
    for(const t of world.tiles){
      const base=TERRAINS[t.type];
      g.fillStyle=t.type==='ocean'&&t.elev<0.20?base.deep:base.color;
      g.fillRect(t.x*TILE,t.y*TILE,TILE,TILE);
      for(const sp of speckle[t.y*W+t.x]){
        g.fillStyle=shade(base.color,sp.d);
        g.fillRect(t.x*TILE+sp.x,t.y*TILE+sp.y,1,1);
      }
      if(t.type==='mountain'||t.type==='spiritMt'||t.type==='snow'||t.type==='volcano'){
        g.fillStyle=t.type==='snow'?'#ffffff':t.type==='volcano'?'#ff6b35':t.type==='spiritMt'?'#b8ffe9':'#c9c9d1';
        g.fillRect(t.x*TILE+3,t.y*TILE+1,2,2);
        g.fillRect(t.x*TILE+2,t.y*TILE+3,4,2);
      }
      if(t.type==='forest'||t.type==='bamboo'){
        g.fillStyle=t.type==='forest'?'#26532e':'#3f7d43';
        g.fillRect(t.x*TILE+1,t.y*TILE+2,2,3);g.fillRect(t.x*TILE+5,t.y*TILE+4,2,3);
      }
    }
    return terrainLayer;
  }
  function ownerGridNow(){
    const ids=new Set(world.sects.map(s=>s.id));
    return world.tiles.map(t=>(t.sectId&&ids.has(t.sectId))?t.sectId:null);
  }
  function territorySignature(ownerGrid){
    let h=2166136261;
    const mix=v=>{h^=v|0;h=Math.imul(h,16777619);};
    for(const o of ownerGrid)mix(o||0);
    for(const s of world.sects){mix(s.id);mix((s.rank||0)+1);for(const ch of String(s.color))mix(ch.charCodeAt(0));}
    if(world.demonCourt){mix(world.demonCourt.x+1);mix(world.demonCourt.y+1);mix(world.demonCourt.generation||1);}
    return (h>>>0).toString(36)+'|'+world.sects.length+'|'+(world.demonCourt?1:0);
  }
  const hatchPatternCache=new Map(); // 斜紋圖案依顏色/規格快取，重繪圖層不重建
  function hatchPattern(g,color,spec,reverse){
    const cacheKey=color+'|'+spec.spacing+'|'+spec.lineWidth+'|'+spec.hatchAlpha+'|'+(reverse?1:0);
    if(hatchPatternCache.has(cacheKey))return hatchPatternCache.get(cacheKey);
    const size=Math.max(4,Math.round(spec.spacing));
    const c=document.createElement('canvas');c.width=size;c.height=size;
    const p=c.getContext('2d');
    p.strokeStyle=rgba(color,spec.hatchAlpha);p.lineWidth=spec.lineWidth;p.lineCap='square';
    p.beginPath();
    for(const off of [-size,0,size]){
      if(reverse){p.moveTo(off,0);p.lineTo(off+size,size);}
      else{p.moveTo(off+size,0);p.lineTo(off,size);}
    }
    p.stroke();
    const pattern=g.createPattern(c,'repeat');
    hatchPatternCache.set(cacheKey,pattern);
    return pattern;
  }
  function strokeBorderSegments(g,segs,style,width,opts){
    opts=opts||{};
    g.save();
    g.strokeStyle=style;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';
    if(opts.dash)g.setLineDash(opts.dash);
    if(opts.shadow){g.shadowColor=opts.shadow;g.shadowBlur=opts.shadowBlur||6;}
    g.beginPath();
    for(const seg of segs){
      const x1=seg.x1*TILE,y1=seg.y1*TILE,x2=seg.x2*TILE,y2=seg.y2*TILE;
      g.moveTo(x1,y1);
      if(opts.jagged){
        const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy)||1;
        const sign=((seg.x*31+seg.y*17+seg.dir.charCodeAt(0))%2)?1:-1;
        g.lineTo((x1+x2)/2-dy/len*1.3*sign,(y1+y2)/2+dx/len*1.3*sign);
      }
      g.lineTo(x2,y2);
    }
    g.stroke();
    g.restore();
  }
  function borderCornerDots(g,segs,style,radius){
    const counts=new Map();
    for(const seg of segs){
      for(const pt of [[seg.x1,seg.y1],[seg.x2,seg.y2]]){
        const k=pt[0]+','+pt[1];counts.set(k,(counts.get(k)||0)+1);
      }
    }
    g.save();g.fillStyle=style;g.beginPath();
    for(const [k,n] of counts){
      if(n===2)continue; // 直線/轉角由圓頭線帽銜接，端點與 T 型交會補圓點
      const [x,y]=k.split(',').map(Number);
      g.moveTo(x*TILE+radius,y*TILE);
      g.arc(x*TILE,y*TILE,radius,0,Math.PI*2);
    }
    g.fill();g.restore();
  }
  function buildTerritoryLayer(ownerGrid){
    territoryLayer=makeLayerCanvas();
    const g=territoryLayer.getContext('2d');
    const sectById=new Map(world.sects.map(s=>[s.id,s]));
    const tilesByOwner=new Map();
    ownerGrid.forEach((owner,idx)=>{
      if(owner===null)return;
      if(!tilesByOwner.has(owner))tilesByOwner.set(owner,[]);
      tilesByOwner.get(owner).push(idx);
    });
    // 宗門填色＋斜紋（圖案以畫布原點對齊，跨格連續如勢力圖條紋省分）
    for(const [owner,idxs] of tilesByOwner){
      const sect=sectById.get(owner);if(!sect)continue;
      const spec=factionHatchSpec(sect.rank||0);
      g.fillStyle=rgba(sect.color,spec.fillAlpha);
      for(const idx of idxs){const t=world.tiles[idx];g.fillRect(t.x*TILE,t.y*TILE,TILE,TILE);}
      g.fillStyle=hatchPattern(g,sect.color,spec,false);
      for(const idx of idxs){const t=world.tiles[idx];g.fillRect(t.x*TILE,t.y*TILE,TILE,TILE);}
    }
    // 妖族王庭勢力圈：紫紅填色＋反向斜紋，與宗門領地重疊處交叉紋示爭奪
    let demonMask=null,demonSegments=[];
    if(world.demonCourt){
      demonMask=demonCourtTerritoryMask(world.demonCourt.x,world.demonCourt.y,W,H,5);
      const spec={spacing:7,lineWidth:2.2,fillAlpha:0.13,hatchAlpha:0.34};
      const pattern=hatchPattern(g,'#ff4d6d',spec,true);
      demonMask.forEach((on,idx)=>{
        if(!on)return;const t=world.tiles[idx];
        g.fillStyle=rgba('#9d4edd',spec.fillAlpha);
        g.fillRect(t.x*TILE,t.y*TILE,TILE,TILE);
        g.fillStyle=pattern;
        g.fillRect(t.x*TILE,t.y*TILE,TILE,TILE);
        if(ownerGrid[idx]!==null){ // 人妖重疊＝爭奪前線，交叉紋
          g.strokeStyle='rgba(255,235,235,0.30)';g.lineWidth=1.1;
          g.beginPath();
          g.moveTo(t.x*TILE,t.y*TILE);g.lineTo(t.x*TILE+TILE,t.y*TILE+TILE);
          g.moveTo(t.x*TILE+TILE,t.y*TILE);g.lineTo(t.x*TILE,t.y*TILE+TILE);
          g.stroke();
        }
      });
      demonSegments=territoryBorderSegments(demonMask.map(on=>on?'demon':null),W,H);
    }
    // 宗門邊緣：暗色襯底＋宗門色發光粗邊＋亮色核心線
    const allSegments=territoryBorderSegments(ownerGrid,W,H);
    const bordersByOwner=new Map();
    for(const seg of allSegments){
      if(!bordersByOwner.has(seg.owner))bordersByOwner.set(seg.owner,[]);
      bordersByOwner.get(seg.owner).push(seg);
    }
    for(const [owner,segs] of bordersByOwner){
      const sect=sectById.get(owner);if(!sect)continue;
      strokeBorderSegments(g,segs,'rgba(4,8,12,0.55)',3.4);
      strokeBorderSegments(g,segs,rgba(sect.color,0.45),4.6,{shadow:sect.color,shadowBlur:6});
      const core=mixHex(sect.color,'#ffffff',0.55);
      strokeBorderSegments(g,segs,core,1.7);
      borderCornerDots(g,segs,core,0.95);
    }
    // 王庭邊緣：紫色光暈＋粉紅虛線鋸齒核心，與宗門實線邊區分
    if(demonSegments.length){
      strokeBorderSegments(g,demonSegments,'rgba(157,78,221,0.50)',5,{jagged:true,dash:[5,3],shadow:'#9d4edd',shadowBlur:7});
      strokeBorderSegments(g,demonSegments,'#ff5d8f',1.8,{jagged:true,dash:[5,3]});
    }
    territoryMeta={ownerGrid,bordersByOwner,demonMask,demonSegments,tilesByOwner};
    return territoryLayer;
  }
  function ensureTerritoryLayer(){
    const ownerGrid=ownerGridNow();
    const sig=territorySignature(ownerGrid);
    if(territoryLayer&&territoryLayerSig===sig)return territoryLayer;
    // 最近易主的格標記為爭奪中（脈動交叉紋，純渲染狀態不入存檔）
    if(prevOwnerGrid&&prevOwnerWorld===world&&prevOwnerSeed===world.seed){
      const until=Date.now()+6000;
      ownerGrid.forEach((owner,idx)=>{
        if(owner!==prevOwnerGrid[idx]&&(owner!==null||prevOwnerGrid[idx]!==null))
          contestedTiles.set(idx,until);
      });
    }
    prevOwnerGrid=ownerGrid;prevOwnerWorld=world;prevOwnerSeed=world.seed;
    territoryLayerSig=sig;
    return buildTerritoryLayer(ownerGrid);
  }
  function scheduleContestedPulse(){
    if(contestedPulseScheduled||!factionLayerOn||!contestedTiles.size)return;
    if(typeof requestAnimationFrame!=='function')return;
    contestedPulseScheduled=true;
    requestAnimationFrame(ts=>{
      contestedPulseScheduled=false;
      if(!factionLayerOn)return;
      if(ts-lastContestedPulse<90){scheduleContestedPulse();return;}
      lastContestedPulse=ts;
      const now=Date.now();
      for(const [idx,until] of contestedTiles)if(until<=now)contestedTiles.delete(idx);
      if(contestedTiles.size){draw();scheduleContestedPulse();}
    });
  }
  function drawContestedTiles(){
    if(!contestedTiles.size)return;
    const now=Date.now();
    const alpha=0.30+0.28*(0.5+0.5*Math.sin(now/280));
    ctx.save();
    ctx.strokeStyle=`rgba(255,84,84,${alpha.toFixed(3)})`;ctx.lineWidth=1.5;ctx.lineCap='round';
    ctx.beginPath();
    for(const idx of contestedTiles.keys()){
      const t=world.tiles[idx];if(!t)continue;
      ctx.moveTo(t.x*TILE+0.5,t.y*TILE+0.5);ctx.lineTo(t.x*TILE+TILE-0.5,t.y*TILE+TILE-0.5);
      ctx.moveTo(t.x*TILE+TILE-0.5,t.y*TILE+0.5);ctx.lineTo(t.x*TILE+0.5,t.y*TILE+TILE-0.5);
    }
    ctx.stroke();ctx.restore();
    scheduleContestedPulse();
  }
  function highlightFaction(ownerId,isDemon){
    if(!territoryMeta)return;
    const idxs=isDemon
      ?(territoryMeta.demonMask?territoryMeta.demonMask.map((on,i)=>on?i:-1).filter(i=>i>=0):[])
      :(territoryMeta.tilesByOwner.get(ownerId)||[]);
    const segs=isDemon?territoryMeta.demonSegments:(territoryMeta.bordersByOwner.get(ownerId)||[]);
    const sect=isDemon?null:world.sectById(ownerId);
    const color=isDemon?'#ff5d8f':(sect?sect.color:'#ffffff');
    ctx.save();
    ctx.fillStyle=isDemon?'rgba(255,93,143,0.16)':rgba(color,0.20);
    for(const idx of idxs){const t=world.tiles[idx];ctx.fillRect(t.x*TILE,t.y*TILE,TILE,TILE);}
    ctx.fillStyle='rgba(255,255,255,0.10)';
    for(const idx of idxs){const t=world.tiles[idx];ctx.fillRect(t.x*TILE,t.y*TILE,TILE,TILE);}
    strokeBorderSegments(ctx,segs,rgba(color,0.65),6.5,{jagged:isDemon,dash:isDemon?[5,3]:null,shadow:color,shadowBlur:9});
    strokeBorderSegments(ctx,segs,'#ffffff',2.1,{jagged:isDemon,dash:isDemon?[5,3]:null});
    ctx.restore();
  }
  function drawFactionHighlight(){
    const sectId=hoverSectId!==null?hoverSectId:pinnedSectId;
    if(sectId!==null)highlightFaction(sectId,false);
    if(hoverDemonCourt||pinnedDemonCourt)highlightFaction(null,true);
  }
  function roundedRectPath(g,x,y,w,h,r){
    g.beginPath();
    g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.arcTo(x+w,y,x+w,y+r,r);
    g.lineTo(x+w,y+h-r);g.arcTo(x+w,y+h,x+w-r,y+h,r);
    g.lineTo(x+r,y+h);g.arcTo(x,y+h,x,y+h-r,r);
    g.lineTo(x,y+r);g.arcTo(x,y,x+r,y,r);g.closePath();
  }
  function drawFactionFlag(cx,cy,color,icon,scale){
    const k=scale||1;
    ctx.save();
    ctx.strokeStyle='rgba(8,12,16,0.9)';ctx.lineWidth=2*k;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(cx,cy+5*k);ctx.lineTo(cx,cy-15*k);ctx.stroke();
    ctx.strokeStyle='#e8e2d0';ctx.lineWidth=1.1*k;
    ctx.beginPath();ctx.moveTo(cx,cy+5*k);ctx.lineTo(cx,cy-15*k);ctx.stroke();
    ctx.beginPath(); // 旗面：宗門色三角燕尾旗
    ctx.moveTo(cx,cy-15*k);ctx.lineTo(cx+14*k,cy-11.5*k);ctx.lineTo(cx+10.5*k,cy-8*k);
    ctx.lineTo(cx+14*k,cy-4.5*k);ctx.lineTo(cx,cy-1*k);ctx.closePath();
    ctx.fillStyle=color;ctx.fill();
    ctx.strokeStyle='rgba(4,8,12,0.85)';ctx.lineWidth=1;ctx.stroke();
    ctx.beginPath();ctx.arc(cx,cy+5*k,5.2*k,0,Math.PI*2); // 品階徽記
    ctx.fillStyle='rgba(8,14,18,0.92)';ctx.fill();
    ctx.strokeStyle=color;ctx.lineWidth=1.4;ctx.stroke();
    ctx.font=`${Math.round(8*k)}px serif`;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(icon,cx,cy+5.5*k);
    ctx.restore();
  }
  /* 州界圖層（批次 5）：淡色填色＋州色邊界，預渲染快取（州郡不隨歲月變，
     只在換世界時重繪）；州名標籤動態繪製以配合縮放。純渲染，不入存檔。 */
  function ensureRegionLayer(){
    const regions=world.ensureRegions();
    const key=world.seed+'|'+regions.map(r=>r.name).join(',');
    if(regionLayer&&regionLayerKey===key)return regionLayer;
    regionLayer=makeLayerCanvas();regionLayerKey=key;
    const g=regionLayer.getContext('2d');
    const grid=world._regionGrid;
    for(let i=0;i<grid.length;i++){
      const id=grid[i];
      if(id<0)continue;
      const t=world.tiles[i];
      g.fillStyle=rgba(regions[id].color,0.10);
      g.fillRect(t.x*TILE,t.y*TILE,TILE,TILE);
    }
    const segs=territoryBorderSegments(
      grid.map(id=>id>=0?id+1:null),W,H);
    const byRegion=new Map();
    for(const seg of segs){
      if(!byRegion.has(seg.owner))byRegion.set(seg.owner,[]);
      byRegion.get(seg.owner).push(seg);
    }
    for(const [owner,own] of byRegion){
      const region=regions[owner-1];
      if(!region)continue;
      strokeBorderSegments(g,own,'rgba(4,8,12,0.55)',3.2);
      strokeBorderSegments(g,own,rgba(region.color,0.85),1.6);
    }
    return regionLayer;
  }
  function drawRegionLabels(){
    if(!regionLayerOn)return;
    const regions=world.ensureRegions();
    ctx.save();
    ctx.font='bold 12px "Noto Serif TC",serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    for(const r of regions){
      const cx=r.labelX*TILE+4,cy=r.labelY*TILE+4;
      const w=Math.ceil(ctx.measureText(r.name).width)+14,h=18;
      roundedRectPath(ctx,cx-w/2,cy-h/2,w,h,5);
      ctx.fillStyle='rgba(5,10,14,0.72)';ctx.fill();
      ctx.strokeStyle=rgba(r.color,0.9);ctx.lineWidth=1.1;ctx.stroke();
      ctx.shadowColor='rgba(0,0,0,0.9)';ctx.shadowBlur=3;
      ctx.fillStyle='#ffffff';
      ctx.fillText(r.name,cx,cy+0.5);
      ctx.shadowBlur=0;
    }
    ctx.restore();
  }
  function drawFactionFlags(){
    if(!factionLayerOn)return;
    // 標籤 clamp 以目前可見世界範圍計算（縮放/平移後不爆版）
    const vx0=-view.ox/view.scale,vy0=-view.oy/view.scale;
    const vx1=(canvas.width-view.ox)/view.scale,vy1=(canvas.height-view.oy)/view.scale;
    const clampLabel=(cx,cy,w,h,dy)=>{
      return {x:Math.max(vx0+2,Math.min(vx1-w-2,cx-w/2)),
        y:Math.max(vy0+2,Math.min(vy1-h-2,cy-dy<vy0+2?cy+14:cy-dy))};
    };
    const items=[];
    for(const s of world.sects){
      const cx=s.x*TILE+4,cy=s.y*TILE+4;
      const label=`${SECT_RANKS[s.rank||0].icon} ${s.name}`;
      ctx.font='bold 11px "Noto Serif TC",serif';
      const w=Math.ceil(ctx.measureText(label).width)+16,h=17;
      const pos=clampLabel(cx,cy,w,h,38),lx=pos.x,ly=pos.y;
      const boosted=(s.id===hoverSectId||s.id===pinnedSectId)?1000000:0;
      items.push({id:'sect-'+s.id,sect:s,cx,cy,label,color:s.color,x:lx,y:ly,w,h,
        priority:boosted+(s.rank||0)*10000+s.territory.size*4+(s.prestige||0)});
    }
    if(world.demonCourt){
      const c=world.demonCourt,cx=c.x*TILE+4,cy=c.y*TILE+4;
      const label='👑 妖族王庭';
      ctx.font='bold 11px "Noto Serif TC",serif';
      const w=Math.ceil(ctx.measureText(label).width)+16,h=17;
      items.push({id:'demon-court',demon:true,cx,cy,label,color:'#ff5d8f',
        ...clampLabel(cx,cy,w,h,42),w,h,
        priority:(hoverDemonCourt||pinnedDemonCourt?1000000:0)+50000});
    }
    const owner=world.basinOwner();
    if(owner){
      const cx=owner.x*TILE+4,cy=owner.y*TILE+4,label=`⭐ ${owner.name}`;
      ctx.font='bold 11px "Noto Serif TC",serif';
      const w=Math.ceil(ctx.measureText(label).width)+16,h=17;
      items.push({id:'protagonist',protagonist:owner,cx,cy,label,color:'#ffd60a',
        ...clampLabel(cx,cy,w,h,38),w,h,
        priority:900000});
    }
    const labeled=new Set(factionLabelLayout(items,9,2));
    for(const it of items){
      if(it.sect)drawFactionFlag(it.cx,it.cy,it.color,SECT_RANKS[it.sect.rank||0].icon,1);
      else if(it.demon)drawFactionFlag(it.cx,it.cy,it.color,'庭',1.25);
      else if(it.protagonist)drawFactionFlag(it.cx,it.cy,it.color,'⭐',0.95);
    }
    for(const it of items){
      if(!labeled.has(it.id))continue;
      ctx.save();
      roundedRectPath(ctx,it.x,it.y,it.w,it.h,5);
      ctx.fillStyle='rgba(5,10,14,0.84)';ctx.fill();
      ctx.strokeStyle=it.color;ctx.lineWidth=1.2;ctx.stroke();
      ctx.fillStyle=it.color;ctx.fillRect(it.x+2,it.y+3,3,it.h-6);
      ctx.font='bold 11px "Noto Serif TC",serif';
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.shadowColor='rgba(0,0,0,0.9)';ctx.shadowBlur=3;
      ctx.fillStyle='#ffffff';
      ctx.fillText(it.label,it.x+it.w/2+2,it.y+it.h/2+0.5);
      ctx.restore();
    }
  }


  function draw(){
    ctx.save();
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle='#0a2e3f';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.imageSmoothingEnabled=false;
    ctx.setTransform(view.scale,0,0,view.scale,view.ox,view.oy);
    ctx.drawImage(ensureTerrainLayer(),0,0);
    if(regionLayerOn)ctx.drawImage(ensureRegionLayer(),0,0);
    if(factionLayerOn){
      ctx.drawImage(ensureTerritoryLayer(),0,0);
      drawContestedTiles();
      drawFactionHighlight();
    }
    for(const t of world.tiles){
      if(t.resource){
        const r=RESOURCES[t.resource];
        ctx.fillStyle=r.color;
        ctx.font='bold 7px serif';ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.shadowColor=r.color;ctx.shadowBlur=4;
        ctx.fillText(r.icon,t.x*TILE+4,t.y*TILE+4.5);
        ctx.shadowBlur=0;
      }
    }
    // 洞天福地開發標記（金色「洞」）與龍脈光環
    for(const t of world.tiles){
      if(t.resource==='dragonVein'&&(t.veinGrade||0)>=5){
        ctx.strokeStyle='rgba(255,214,10,0.75)';ctx.lineWidth=1.2;
        ctx.beginPath();ctx.arc(t.x*TILE+4,t.y*TILE+4,6.5,0,Math.PI*2);ctx.stroke();
      }
      if(t.resource==='paradise'&&(t.caveLevel||0)>0){
        ctx.fillStyle='#ffe98a';ctx.font='bold 7px serif';
        ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.shadowColor='#ffe98a';ctx.shadowBlur=4;
        ctx.fillText('洞',t.x*TILE+4,t.y*TILE-1);ctx.shadowBlur=0;
      }
    }
    // 村莊（像素小屋）
    for(const v of world.villages){
      const x=v.x*TILE,y=v.y*TILE;
      ctx.fillStyle='#5b3a22';ctx.fillRect(x+1,y+4,6,4);
      ctx.fillStyle='#a33b2e';ctx.fillRect(x,y+2,8,2);ctx.fillRect(x+2,y+1,4,1);
      ctx.fillStyle='#ffd98a';ctx.fillRect(x+3,y+5,2,2);
    }
    // 宗門駐地改以旗幟標記（drawFactionFlags，繪於最上層）
    // 妖王巢穴領地與標記
for(const k of world.demonKings){
if(!k.alive)continue;
const x=k.x*TILE+4,y=k.y*TILE+4;
ctx.globalAlpha=0.10;ctx.fillStyle=k.state==='guardian'?'#3ec6a7':'#e05a4e';
ctx.beginPath();ctx.arc(x,y,TILE*2.6,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
ctx.strokeStyle=k.transformed?'#ffd60a':k.state==='guardian'?'#3ec6a7':'#e05a4e';
ctx.lineWidth=1.4;ctx.setLineDash([3,2]);
ctx.beginPath();ctx.arc(x,y,TILE*2.6,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
ctx.fillStyle=k.state==='guardian'?'#0d3b31':'#4a1410';
ctx.beginPath();ctx.arc(x,y,5.2,0,Math.PI*2);ctx.fill();
ctx.strokeStyle=k.transformed?'#ffd60a':'#ff8a5c';ctx.lineWidth=1.2;ctx.stroke();
ctx.fillStyle='#ffd9c9';ctx.font='bold 7px serif';ctx.textAlign='center';ctx.textBaseline='middle';
ctx.fillText('妖',x,y+0.5);
}
// 妖族王庭標記（金冠「庭」+王庭勢力圈）
if(world.demonCourt){const c=world.demonCourt,x=c.x*TILE+4,y=c.y*TILE+4;
// 王庭勢力圈改由勢力圖層繪製（紫紅斜紋＋虛線鋸齒邊），此處只留中心徽記
ctx.fillStyle='#4a1410';ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fill();
ctx.strokeStyle='#ffd60a';ctx.lineWidth=1.4;ctx.stroke();
ctx.fillStyle='#ffd60a';ctx.font='bold 8px serif';ctx.textAlign='center';ctx.textBaseline='middle';
ctx.fillText('庭',x,y+0.5);}
// 修士光點
    for(const a of world.agents){
      if(!a.alive||a.realm<1)continue;
      const jx=((a.id*37)%5)-2,jy=((a.id*53)%5)-2;
      const x=a.x*TILE+4+jx*0.7,y=a.y*TILE+4+jy*0.7;
      const size=a.realm>=10?3:a.realm>=6?2.4:a.realm>=3?1.8:1.2;
      ctx.fillStyle=REALMS[a.realm].color;
      ctx.shadowColor=REALMS[a.realm].color;
      ctx.shadowBlur=a.realm>=6?9:a.realm>=3?5:2;
      ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.fill();
      ctx.shadowBlur=0;
    }
    const owner=world.basinOwner();
    if(owner){ // 主角標記：金色雙圈＋菱形，與宗門旗幟區分
      const ox=owner.x*TILE+4,oy=owner.y*TILE+4;
      ctx.save();
      ctx.strokeStyle='#ffe179';ctx.lineWidth=2;
      ctx.shadowColor='#ffd60a';ctx.shadowBlur=7;
      ctx.beginPath();ctx.arc(ox,oy,9,0,Math.PI*2);ctx.stroke();
      ctx.lineWidth=1.1;ctx.strokeStyle='rgba(255,214,10,0.75)';
      ctx.beginPath();ctx.arc(ox,oy,12,0,Math.PI*2);ctx.stroke();
      ctx.shadowBlur=0;ctx.fillStyle='#ffd60a';
      ctx.beginPath();
      ctx.moveTo(ox,oy-15);ctx.lineTo(ox+4,oy-11);ctx.lineTo(ox,oy-7);ctx.lineTo(ox-4,oy-11);
      ctx.closePath();ctx.fill();
      ctx.strokeStyle='rgba(4,8,12,0.85)';ctx.lineWidth=0.8;ctx.stroke();
      ctx.restore();
    }
    // 道侶同行愛心標記（相伴左右的道侶對，上限防渲染負擔）
    {const byId=new Map(world.agents.map(a=>[a.id,a]));let hearts=0;
    for(const a of world.agents){
      if(hearts>=90)break;
      if(!a.alive||a.realm<1||!a.partnerId||a.id>a.partnerId)continue;
      const b=byId.get(a.partnerId);
      if(!b||!b.alive||b.realm<1||Math.hypot(a.x-b.x,a.y-b.y)>2.5)continue;
      const x=(a.x+b.x)/2*TILE+4,y=(a.y+b.y)/2*TILE+1;
      ctx.fillStyle='#ff5d8f';ctx.font='bold 7px serif';
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.shadowColor='#ff5d8f';ctx.shadowBlur=3;
      ctx.fillText('♥',x,y);ctx.shadowBlur=0;hearts++;
    }}
    // 掌門標記（金色「掌」字，上限防渲染負擔）
    {const byId=new Map(world.agents.map(a=>[a.id,a]));let marks=0;
    for(const s of world.sects){
      if(marks>=32)break;
      const leader=s.leaderId?byId.get(s.leaderId):null;
      if(!leader||!leader.alive)continue;
      const x=leader.x*TILE+4,y=leader.y*TILE-1;
      ctx.fillStyle='#ffd60a';ctx.font='bold 7px serif';
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.shadowColor='#ffd60a';ctx.shadowBlur=3;
      ctx.fillText('掌',x,y);ctx.shadowBlur=0;marks++;
    }}
    // 閉關標記（青色「閉」字，上限防渲染負擔）
    {let marks=0;
    for(const a of world.agents){
      if(marks>=60)break;
      if(!world.isSecluded(a))continue;
      const x=a.x*TILE+4,y=a.y*TILE-1;
      ctx.fillStyle='#3ec6a7';ctx.font='bold 7px serif';
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.shadowColor='#3ec6a7';ctx.shadowBlur=3;
      ctx.fillText('閉',x,y);ctx.shadowBlur=0;marks++;
    }}
    drawRegionLabels(); // 州名標籤（州界圖層開啟時）
    drawFactionFlags(); // 勢力旗幟與名稱標籤繪於最上層
    ctx.restore();
  }

  function fmt(n){return n.toLocaleString('zh-TW')}
  const logQuery=$('log-query'), logKind=$('log-kind'), logList=$('event-log');
  const logPageSize=80;
  let logLimit=logPageSize;
  function renderEvents(){
    const query=logQuery.value.trim().toLowerCase(), kind=logKind.value;
    const matches=world.events.filter(e=>
      (!kind || (e.kind||'normal')===kind) &&
      (!query || String(e.text).toLowerCase().includes(query)));
    const visible=matches.slice(-logLimit).reverse();
    $('log-count').textContent=matches.length
      ? '保留 '+world.events.length+' 筆 · 符合 '+matches.length+' 筆 · 顯示最新 '+visible.length+' 筆'
      : world.events.length ? '找不到符合的事件，請調整條件或重設。' : '尚無事件。';
    $('log-more').hidden=matches.length<=logLimit;
    logList.replaceChildren(...visible.map(e=>{
      const item=document.createElement('li'), year=document.createElement('span');
      if(['major','good','bad'].includes(e.kind))item.className=e.kind;
      year.className='yr';
      year.textContent='第'+e.year+'年';
      item.append(year,String(e.text));
      return item;
    }));
  }
  function resetLogPage(){
    logLimit=logPageSize;
    logList.scrollTop=0;
    renderEvents();
  }
  logQuery.addEventListener('input',resetLogPage);
  logKind.addEventListener('change',resetLogPage);
  $('log-reset').onclick=()=>{
    logQuery.value=logKind.value='';
    resetLogPage();
  };
  $('log-more').onclick=()=>{
    logLimit+=logPageSize;
    renderEvents();
  };

  const heir=$('basin-heir');
  let listedWorld, listedYear;
  function renderBasin(){
    const a=world.basinOwner(), b=world.basin;
    $('basin-choice').hidden=!!a;
    $('basin-active').hidden=!a;
    if(a){
      const sect=world.sectById(a.sectId);
      $('basin-title').textContent=a.name+' · '+a.age+'歲 · '+REALMS[a.realm].name+' · '+(sect?.name||'散修');
      $('basin-stats').textContent='五行雜靈根 · 修為 '+Math.floor(a.progress*100)+'% · 瓶頸 '+Math.round(a.bottleneck||0)+' · 道心 '+Math.round(world.daoHeartOf(a));
      $('basin-meter').value=b.stones;
      $('basin-stock').textContent='下品靈石 '+b.stones+' / 100 · '+(b.stones>=60?'⚠ 寶光外洩':'寶光內斂');
      $('basin-use').disabled=b.stones<30||a.realm>=REALMS.length-1;
      world.ensureBasinState();
      $('basin-auto-line').textContent='性情'+b.personality+' · 自行選機緣'+(b.autoChoice?'開':'關')
        +'（已自行抉擇 '+b.autoChoices+' 次）'
        +(b.lastChoice?' · 上次「'+BASIN_OPPORTUNITIES[b.lastChoice].name+'」':'')
        +' · 下次機緣約第 '+b.nextOpportunityYear+' 年'
        +(b.guardCharges?' · 🛡護道生效至第 '+b.guardUntil+' 年':'');
      const tog=$('basin-auto-toggle');
      tog.textContent='🤖 自行選機緣：'+(b.autoChoice?'開':'關');
      tog.classList.toggle('active',!!b.autoChoice);
      const tend=$('basin-tendency');
      if(document.activeElement!==tend)tend.value=b.tendency||'';
      const pend=$('basin-pending');
      if(b.pendingOpportunity){
        pend.hidden=false;
        pend.replaceChildren(...b.pendingOpportunity.options.map(k=>{
          const btn=document.createElement('button');btn.className='btn primary';
          btn.textContent=BASIN_OPPORTUNITIES[k].icon+' 選「'+BASIN_OPPORTUNITIES[k].name+'」';
          btn.onclick=()=>basinAction(world.chooseBasinOpportunity(k));return btn;}));
      }else pend.hidden=true;
      const notes=[];
      document.querySelectorAll('[data-basin-action]').forEach(btn=>{
        const act=btn.dataset.basinAction;
        const arg=(act==='gift'||act==='guidance')?($('basin-tendency').value||undefined):undefined;
        const info=world.basinInterveneInfo(act,arg);
        const span=btn.querySelector('.cost');
        if(span)span.textContent='功德 '+info.cost;
        btn.disabled=!info.ok;btn.title=info.ok?'':info.reason;
        if(!info.ok)notes.push(BASIN_INTERVENTIONS[act].name+'：'+info.reason);
      });
      $('basin-intervene-note').textContent=notes.length?notes.join(' · '):'賜機緣/傳音指引依上方「機緣傾向」方向（未選則依性情）。';
    }else{
      if(listedWorld!==world||listedYear!==world.year){
        const prev=listedWorld===world?heir.value:'';
        const people=world.agents.filter(p=>world.canInherit(p));
        heir.replaceChildren(new Option(people.length?'選擇凡人（6～40 歲）':'暫無合適凡人',''),
          ...people.map(p=>new Option(p.name+' · '+p.age+'歲 · 氣運 '+p.luck.toFixed(2),p.id)));
        if(people.some(p=>String(p.id)===prev))heir.value=prev;
        listedWorld=world;listedYear=world.year;
      }
      $('basin-bind').disabled=!heir.value||world.merit<40;
    }
    $('basin-notes').textContent=b?.notes.join('\n')||'尚無傳人。';
  }
  heir.onfocus=()=>{if(!paused)$('btn-pause').click();};
  heir.onchange=renderBasin;
  function basinAction(ok){
    if(!ok)return;
    playSfx('cast','chance');
    refresh();
    if(!autosavePaused)saveWorld(false);
  }
  $('basin-bind').onclick=()=>basinAction(world.bindBasin(Number(heir.value)));
  $('basin-use').onclick=()=>basinAction(world.refineBasin());
  $('basin-auto-toggle').onclick=()=>basinAction(
    world.setBasinAutoChoice(!(world.basin&&world.basin.autoChoice)));
  $('basin-tendency').onchange=e=>{
    const b=world.ensureBasinState();if(!b)return;
    b.tendency=e.target.value||null;
    b.tendencyUntil=b.tendency?world.year+100000:0; // 玩家設定傾向長期有效
    refresh();if(!autosavePaused)saveWorld(false);};
  document.querySelectorAll('[data-basin-action]').forEach(btn=>{
    btn.onclick=()=>{
      const act=btn.dataset.basinAction;
      const arg=(act==='gift'||act==='guidance')?($('basin-tendency').value||undefined):undefined;
      basinAction(world.basinIntervene(act,arg));};});


  /* ============ 人物頁（Steam 批次 7）：二級抽屜內，釘選存 UI prefs ============ */
  let selectedPersonId=null;
  function isPinnedPerson(a){
    return !!(a&&(uiPrefs.pinnedPersons||[])
      .some(x=>x.seed===world.seed&&x.id===a.id));}
  function togglePinPerson(a){
    if(!a)return;
    const list=uiPrefs.pinnedPersons||(uiPrefs.pinnedPersons=[]);
    const i=list.findIndex(x=>x.seed===world.seed&&x.id===a.id);
    if(i>=0)list.splice(i,1);
    else{list.unshift({seed:world.seed,id:a.id,name:a.name});
      if(list.length>12)list.length=12;}
    saveUiPrefs();renderPersonPanel();renderPanels();}
  function personLinkHtml(link,label){
    if(!link)return '';
    const inner=label+'<b>'+link.name+'</b>'
      +(link.realm!==undefined?'（'+REALMS[link.realm].name+(link.alive===false?'·已逝':'')+'）':'');
    return link.id?'<span class="person-link" data-person-id="'+link.id
      +'" title="點選看人物頁">'+inner+'</span>':inner;}
  function renderPersonPanel(){
    const statsEl=$('aspiration-stats');
    if(statsEl){
      const dist=world.aspirationDistribution();
      const tot=Object.values(dist).reduce((x,y)=>x+y,0);
      statsEl.textContent='當世具名修士 '+tot+' 人志向：'
        +ASPIRATION_KEYS.map(k=>ASPIRATIONS[k].icon+ASPIRATIONS[k].label+' '+dist[k]).join(' · ')
        +' ｜ 歷代自主行動 '+(world.stats.aspirationActions||0)
        +' 次 · 轉志 '+(world.stats.aspirationShifts||0)+' 次';
    }
    const pinEl=$('pinned-list');
    if(pinEl){
      const pins=(uiPrefs.pinnedPersons||[]).filter(x=>x.seed===world.seed);
      pinEl.innerHTML=pins.length?pins.map(x=>{
        const a=world.agents.find(p=>p.id===x.id);
        if(!a)return '<li>📌<b>'+x.name+'</b> <span class="meta">已不在世／查無此人</span></li>';
        const asp=a.aspiration&&ASPIRATIONS[a.aspiration];
        return '<li class="person-row pinned" data-person-id="'+a.id+'" title="點選看人物頁">📌<b>'+a.name+'</b> '
          +'<span class="realm-tag" style="background:'+REALMS[a.realm].color+'">'+REALMS[a.realm].name+'</span> '
          +'<span class="meta">'+a.age+'歲'+(a.alive?'':' · 已逝')
          +(asp?' · '+asp.icon+'志向【'+asp.label+'】':'')
          +' · '+(a.sectId?world.sectName(a.sectId):'散修')+'</span></li>';
      }).join(''):'<li class="meta">尚未釘選；在人物頁按「釘選追蹤」即可追蹤其命運。</li>';
    }
    const pageEl=$('person-page');
    if(pageEl){
      const a=selectedPersonId?world.agents.find(p=>p.id===selectedPersonId):null;
      if(!a){
        pageEl.innerHTML='<p class="meta-line">點選下方強者榜／天驕榜任一修士，看其志向、師承道侶與生平年表。</p>';
      }else{
        const pg=world.personPage(a);
        const asp=pg.aspiration&&ASPIRATIONS[pg.aspiration];
        const rels=[];
        if(pg.master)rels.push(personLinkHtml(pg.master,'🎓師承 '));
        else if(pg.formerMaster)rels.push('🎓前師尊 <b>'+pg.formerMaster+'</b>');
        if(pg.partner)rels.push(personLinkHtml(pg.partner,'💞道侶 '));
        if(pg.children.length)rels.push('👶兒女 '+pg.children.map(c=>personLinkHtml(c,'')).join('、'));
        else if(pg.childrenCount)rels.push('👶兒女 '+pg.childrenCount+' 人');
        if(pg.disciples.length)rels.push('🎓弟子 '+pg.disciples.map(c=>personLinkHtml(c,'')).join('、'));
        if(pg.grudges.length)rels.push('⚔仇怨 '+pg.grudges.map(g=>
          (g.blood?'🩸':'')+(g.targetId
            ?'<span class="person-link" data-person-id="'+g.targetId+'"><b>'+g.targetName+'</b></span>'
            :'<b>'+g.targetName+'</b>')
          +'（仇恨'+g.intensity+'）').join('、'));
        if(pg.clan)rels.push('🏮'+pg.clan);
        pageEl.innerHTML='<h3 class="subhead">'+(pg.chosen?'⭐':'')+pg.name+' '
          +'<span class="realm-tag" style="background:'+REALMS[pg.realm].color+'">'+REALMS[pg.realm].name+'</span> '
          +'<button class="btn" id="person-pin-btn">'+(isPinnedPerson(a)?'📌 取消釘選':'📌 釘選追蹤')+'</button></h3>'
          +'<p class="meta-line">'+pg.age+'歲'+(a.alive?'':' · 已逝')+' · '+pg.sect
          +(asp?' · '+asp.icon+'志向【'+asp.label+'】'+asp.desc:'')
          +' · 性格【'+pg.personality+'】'
          +' · 道心'+pg.daoHeart+' · 瓶頸'+pg.bottleneck
          +(pg.root?' · '+pg.root:'')+(pg.body?' · '+pg.body:'')
          +(pg.profession?' · '+pg.profession:'')+'</p>'
          +(rels.length?'<p class="meta-line">'+rels.join(' ｜ ')+'</p>':'')
          +'<h3 class="subhead">📜 生平年表</h3>'
          +(pg.lifeLog.length?'<ul class="life-log">'+pg.lifeLog.slice().reverse()
            .map(e=>'<li><span class="yr">第'+e.y+'年</span> '+e.t+'</li>').join('')+'</ul>'
            :'<p class="meta-line">生平尚淺，年表未載大事。</p>');
        const pinBtn=$('person-pin-btn');
        if(pinBtn)pinBtn.onclick=()=>togglePinPerson(a);
      }
    }
    const decEl=$('deceased-list');
    if(decEl){
      decEl.innerHTML=world.fallen.length?world.fallen.slice(0,15).map(f=>
        '<li><b>'+f.name+'</b> <span class="realm-tag" style="background:'+REALMS[f.realm].color+'">'+REALMS[f.realm].name+'</span> '
        +'<span class="meta">第'+f.year+'年逝 · 享年'+(f.livedYears??f.age)+'歲 · '+f.sect
        +(f.aspirationLabel?' · 志向【'+f.aspirationLabel+'】':'')
        +(f.killer?' · 死於'+f.killer+'之手':'')
        +'<br>'+f.cause+'</span></li>').join('')
        :'<li class="meta">尚無強者逝者入史。</li>';
    }
  }
  document.addEventListener('click',ev=>{
    const row=ev.target&&ev.target.closest?ev.target.closest('[data-person-id]'):null;
    if(!row)return;
    const id=Number(row.dataset.personId);
    if(!Number.isFinite(id))return;
    selectedPersonId=id;
    setDrawer('people');
    renderPersonPanel();
  });

  function renderPanels(){
    renderBasin();
    $('stat-year').textContent='第 '+fmt(world.year)+' 年';
    $('stat-pop').textContent=fmt(world.population());
    $('stat-cult').textContent=fmt(world.cultivatorTotal());
    $('stat-qi').textContent=world.qi.toFixed(2)+'×'+(world.qi>1.35?' 濃郁':world.qi<0.7?' 稀薄':'');
    const inv=world.inventoryTotals();
    $('stat-pills').textContent=fmt(Math.floor(inv.pills));
    $('stat-artifacts').textContent=fmt(Math.floor(inv.artifacts));
const demonCourtStatEl=$('stat-demon-court');
if(demonCourtStatEl){const dc=world.demonCourtStats();
  demonCourtStatEl.textContent=dc.court&&dc.emperor?('妖皇'+dc.emperor.name+' · 關係'+Math.round(dc.relation)):'未立庭';}
const veinStatEl=$('stat-vein');
if(veinStatEl){const vs=world.veinStats();
  veinStatEl.textContent='龍脈'+vs.counts[5]+' · 洞天'+vs.caves+' · 建築'+vs.buildingLevels+'級';}
const marketEl=$('stat-market');
if(marketEl)marketEl.textContent=Math.round(world.market.prosperity)+' · 物價'+world.market.priceIndex.toFixed(2);
const townStatEl=$('stat-town');
if(townStatEl){const tp=world.townPanelData();
townStatEl.textContent='民生'+tp.avgWelfare+' · 📚'+tp.academyAvg.toFixed(1)
+' · ⛩'+tp.templeAvg.toFixed(1)+' · 🐎'+tp.routeProsperityAvg
+' · 🔨'+tp.workshopAvg.toFixed(1)
+' · '+(tp.capital?'👑'+tp.capital.name:'未定都');}
const climateStatEl=$('stat-climate');
if(climateStatEl){const cp=world.climatePanelData();
climateStatEl.textContent=cp.icon+cp.name+'·'+cp.duration+'年';}
    $('stat-merit').textContent=Math.floor(world.merit);
const kt=world.karmaTotals();
const karmaEl=$('stat-karma');
if(karmaEl)karmaEl.textContent=(kt.net>=0?'+':'')+fmt(kt.net)+(kt.net>=300?' ✨':kt.net<=-300?' ☠':'');
document.querySelectorAll('.intervention').forEach(btn=>{
const c=world.interveneCost(btn.dataset.action);
const span=btn.querySelector('.cost');
if(span&&c!==undefined)span.textContent='功德 '+c;
btn.disabled=world.merit<c;});

    const cur=world.realmCounts();
    const maxLog=Math.log10(Math.max(10,...world.cumulative));
    $('realm-chart').innerHTML=REALMS.slice(1).map((r,i)=>{
      const idx=i+1;
      const pct=world.cumulative[idx]?Math.max(2,Math.log10(world.cumulative[idx]+1)/maxLog*100):0;
      return `<div class="realm-row${idx>=10?' top':''}">
        <span class="realm-name" style="color:${r.color}">${r.name}</span>
        <span class="realm-bar-bg"><span class="realm-bar" style="display:block;width:${pct}%;background:${r.color}"></span></span>
        <span class="realm-counts">現存 <b>${cur[idx]}</b> · 累計 <b>${fmt(world.cumulative[idx])}</b></span>
      </div>`;
    }).join('');

    const epochEl=$('epoch-current');
    if(epochEl){
      const ep=world.epochPanelData();
      epochEl.textContent=ep.current.icon+'【'+ep.current.name+'】自第 '+ep.current.since
        +' 年起，已持續 '+ep.current.duration+' 年｜判定依據：'+ep.current.basis
        +'｜歷代更替 '+ep.changes+' 次，里程碑 '+ep.milestoneCount+'/'+ep.milestoneTotal;
      $('epoch-history').innerHTML=ep.history.map(h=>
        '<li>'+(EPOCH_KINDS[h.kind]?EPOCH_KINDS[h.kind].icon:'📜')+' <b>'+h.name+'</b>'
        +' <span class="meta">第 '+h.since+' 年'+(h.until===null?' 至今':'–第 '+h.until+' 年')
        +(h.exception?' · 重大事件提前改元':'')+(h.reason?' · '+h.reason:'')+'</span></li>'
      ).join('')||'<li class="meta">尚無紀元紀錄。</li>';
      $('epoch-milestones').innerHTML=ep.milestones.map(m=>
        '<li>🏆 <b>'+m.name+'</b> <span class="meta">'
        +(m.preexisting?'載入前已達成':'第 '+m.year+' 年')
        +(m.detail?' · '+m.detail:'')+'</span></li>'
      ).join('')||'<li class="meta">天下第一次尚未發生。</li>';
    }

 const townEl=$('town-stats');
if(townEl){
const tp=world.townPanelData();
townEl.textContent=(tp.dynastyName?tp.dynastyName+'國力 '+tp.dynastyProsperity.toFixed(2)+'｜':'')
+'👑王都 '+tp.counts[4]+' · 🌆郡城 '+tp.counts[3]+' · 🏯縣城 '+tp.counts[2]
+' · 🏮鎮 '+tp.counts[1]+' · 🏡村莊 '+tp.counts[0]
+'｜平均民生 '+tp.avgWelfare+' · 平均民怨 '+tp.avgUnrest
+' · 測靈根流入 ×'+tp.awakenFactor.toFixed(2)
+'｜設施平均 💧水利 '+tp.infraAvg.water.toFixed(1)+' 🍚義倉 '+tp.infraAvg.reserve.toFixed(1)
+' 🌿醫館 '+tp.infraAvg.clinic.toFixed(1)+' 🛤驛路 '+tp.infraAvg.road.toFixed(1)
+'（歷代興建 '+tp.infraBuilt+' · 災損 '+tp.infraDamaged+' · 荒廢 '+tp.infraDecayed
+' · 義倉開倉 '+tp.infraReliefs+'）'
+'｜📚書院平均 '+tp.academyAvg.toFixed(1)+' · 官員質素 '+tp.officialsAvg
+' · 貪腐 '+tp.corruptionAvg+' · 書院流入 ×'+tp.examFactor.toFixed(3)
+(tp.exam.lastYear?'｜📜上屆科舉 第'+tp.exam.lastYear+'年 狀元'+tp.exam.lastTopName
  +'（'+tp.exam.lastTopTown+'）應試 '+tp.exam.lastCandidates+' 人':'｜📜科舉未開')
+' · 下屆第'+tp.exam.nextYear+'年（歷代科舉 '+tp.examsHeld+' 次 · 狀元 '
+tp.topScholars+' 人 · 貪腐案 '+tp.corruptionCases+' · 士子遊學 '
+tp.scholarMigrations+' · 書院薦才 '+tp.academyDisciples+'）'
+'｜⛩廟宇平均 '+tp.templeAvg.toFixed(1)+' · 香火 '+tp.incenseAvg
+' · 香火流入 ×'+tp.faithFactor.toFixed(3)
+(tp.wishTop?' · 願力最盛 '+(tp.wishTop.evil?'☠':'☯')+'【'+tp.wishTop.name
  +'】'+tp.wishTop.wishPower:'')
+'（歷代興建 '+tp.templeBuilt+' · 荒廢 '+tp.templeDecayed
+' · ✨顯靈 '+tp.miracles+' · 🕯淫祠禍亂 '+tp.cultTroubles
+' · ⚔討伐淫祠 '+tp.cultRaids+'）'
+'｜🐎商路 '+tp.routeCount+' 條 · 繁榮 '+tp.routeProsperityAvg
+' · 安全 '+tp.routeSafetyAvg+' · 🛡鏢局平均 '+tp.escortAvg.toFixed(1)
+' · 商路流入 ×'+tp.tradeFactor.toFixed(3)
+(tp.topRoutes.length?' · 繁盛商路 '+tp.topRoutes.slice(0,3)
  .map(r=>r.aName+'⇄'+r.bName+'（繁'+r.prosperity+'安'+r.safety+'）')
  .join('、'):'')
+'（歷代商隊 '+tp.caravans+' · 成功 '+tp.caravanSuccess
+' · 被劫 '+tp.caravanRobbed+' · ⚔剿匪 '+tp.caravanRepels
+' · 賑糧 '+tp.caravanReliefs+' · 🎁奇貨 '+tp.rareGoods
+' · 鏢局興建 '+tp.escortBuilt+' · 荒廢 '+tp.escortDecayed+'）'
+'｜🔨工坊平均 '+tp.workshopAvg.toFixed(1)+' · 百工產出 '+tp.craftOutputAvg
+' · 工坊流入 ×'+tp.craftFactor.toFixed(3)
+'（歷代工坊興建 '+tp.workshopBuilt+' · 荒廢 '+tp.workshopDecayed
+' · 🌾農具推廣 '+tp.farmTools+' · ⚒名匠 '+tp.masterCraftsmen
+' · ⛏礦難走水 '+tp.workshopAccidents+' · ⚔強徵兵器 '+tp.weaponLevies+'）'
+'｜歷代升格 '+tp.promotions+' · 衰落 '+tp.demotions
+' · 饑荒 '+tp.famines+' · 賑災安民 '+tp.reliefs
+' · 民變 '+tp.uprisings+' · 流民遷徙 '+tp.migrations
+' · 遷都 '+tp.capitalMoves;
const townRow=t=>'<li>'+t.icon+' <b>'+t.name+'</b> <span class="meta">【'+t.tierName
+'】人口 '+fmt(t.pop)+' · 民生 '+t.welfare+' · 民怨 '+t.unrest
+' · 糧倉 '+t.granary+' · 💧'+t.infra.water+'🍚'+t.infra.reserve+'🌿'+t.infra.clinic+'🛤'+t.infra.road
+' 📚'+t.academy+'·官'+t.officials+' ⛩'+t.temple+'·香'+t.incense+' 🛡'+t.escort+' 🔨'+t.workshop
+(t.ownerName?' · '+(t.ownerEvil?'☠':'☯')+'【'+t.ownerName+'】轄地':'')
+'</span></li>';
$('town-list').innerHTML=tp.top.map(townRow).join('')
||'<li class="meta">尚無聚落。</li>';
$('town-troubled').innerHTML=tp.troubled.length?tp.troubled.map(townRow).join('')
:'<li class="meta">天下暫無民怨沸騰之地。</li>';
const climateEl=$('climate-stats');
if(climateEl){
const cp=world.climatePanelData();
climateEl.textContent=cp.icon+'【'+cp.name+'】自第 '+cp.since+' 年起，已持續 '
+cp.duration+' 年｜'+cp.desc+'｜濕度 '+(cp.moisture>=0?'+':'')+cp.moisture.toFixed(2)
+' · 溫度 '+(cp.temp>=0?'+':'')+cp.temp.toFixed(2)
+' · 弟子流入 ×'+cp.awakenFactor.toFixed(3)
+'｜豐年占比 '+(cp.yearsTracked?Math.round(cp.fairRatio*100)+'%（'+cp.fairYears+'/'+cp.yearsTracked+' 年）':'—')
+'｜歷代轉換 '+cp.transitions+' 次 · 旱災 '+cp.droughts+' · 洪澇 '+cp.floods
+' · 蝗災 '+cp.locusts+' · 疫病 '+cp.plagues
+' · 賑災 '+cp.reliefs+' · 趁災劫掠 '+cp.lootings;
$('climate-regions').innerHTML=cp.regions.map(r=>'<li>🧭 <b>'+r.name+'</b> <span class="meta">'
+r.count+' 城 · 平均糧倉 '+r.avgGranary+' · 平均民生 '+r.avgWelfare
+' · 本天時暴露 ×'+r.exposure.toFixed(2)+'</span></li>').join('')
||'<li class="meta">尚無聚落。</li>';
$('climate-disasters').innerHTML=cp.recent.length?cp.recent.map(r=>'<li>'+r.icon
+' <b>'+r.kindName+'</b> <span class="meta">第 '+r.year+' 年 · '+r.regionName+r.name
+' · 死傷流離 '+fmt(r.loss)+' 人'
+(r.mitigation>=0.25?' · 減災 '+Math.round(r.mitigation*100)+'%':'')
+(r.relieved?' · 已賑災':r.looted?' · 遭劫掠':'')+'</span></li>').join('')
:'<li class="meta">近十年天下無重大災害。</li>';
}
}

const regionEl=$('region-stats');
if(regionEl){
  const rows=world.regionPanelData();
  regionEl.textContent='天下分 '+rows.length+' 州（州界依山川地形劃定，不隨歲月漂移；'
    +'出生州偏靈根屬性、山門州定功法傾向）｜人口最多 '
    +rows.slice().sort((a,b)=>b.pop-a.pop)[0].name
    +' · 靈氣最盛 '+rows.slice().sort((a,b)=>b.qiEndowment-a.qiEndowment)[0].name;
  $('region-list').innerHTML=rows.map(r=>
    '<li><span class="sect-dot" style="background:'+r.color+'"></span><b>'+r.name+'</b>'
    +' <span class="meta">'+r.character+' · '+r.qiLabel+'（稟賦 '+r.qiEndowment.toFixed(2)+'）'
    +' · 偏'+r.element+'系'+(r.mutantElement?'·變異'+r.mutantElement:'')
    +' · 功法傾向'+r.tendency
    +'<br>🏙州府 '+(r.capital?r.capital.name+(r.capitalExternal?'（境外最近）':''):'無')
    +' · 特產 '+r.specialties.map(x=>x.name).join('、')
    +' · 人口 '+fmt(r.pop)+' · 具名修士 '+r.cultivators
    +(r.sectDisciples?' · 宗門弟子 '+fmt(r.sectDisciples):'')
    +' · 主導 '+(r.dominantSect?(r.dominantSect.evil?'☠':'☯')+'【'+r.dominantSect.name+'】（州內領地'+r.dominantTiles+'格）':'無主·散修之地')
    +'<br>'+r.desc+'</span></li>').join('');
}

const top=world.leaderboard(10);
    const leaderIds=new Set(world.sects.map(x=>x.leaderId).filter(Boolean));
    const elderIds=new Set(world.sects.flatMap(x=>x.elderIds||[]));
    $('leaderboard').innerHTML=top.length?top.map(a=>{
      const sect=a.sectId?world.sectById(a.sectId):null;
      const title=leaderIds.has(a.id)?' 👑掌門':elderIds.has(a.id)?' 🏯長老':'';
      const masterInfo=a.masterName?' · 🎓師從'+a.masterName
        :((a.discipleIds||[]).length?' · 🎓弟子'+a.discipleIds.length+'人':'');
      return `<li class="person-row${isPinnedPerson(a)?' pinned':''}" data-person-id="${a.id}" title="點選看人物頁">${isPinnedPerson(a)?'📌':''}${a.chosen?'⭐':''}<b>${a.name}</b>${title}${world.isSecluded(a)?' 🧘閉關中':''}${world.karmaIcon(a)?' '+world.karmaIcon(a):''} <span class="realm-tag" style="background:${REALMS[a.realm].color}">${REALMS[a.realm].name}</span>
        <span class="meta">${a.age}歲 · 道心${Math.round(world.daoHeartOf(a))}${(a.bottleneck||0)>=60?' · ⚠瓶頸'+Math.round(a.bottleneck):''}${world.isSecluded(a)?' · 閉關至第'+a.seclusionUntil+'年':''} · 善業${Math.round(a.karmaGood||0)}/惡業${Math.round(a.karmaBad||0)} · ${a.root?a.root.label:''}${a.body?' · '+a.body.name:''}${sect?' · '+sect.name:' · 散修'}${masterInfo}${a.partnerName?' · 💞道侶'+a.partnerName+'（感情'+Math.round(a.partnerBond||0)+'）':a.heartSealed?' · ❄封心絕情':''}${a.childrenCount?' · 子女'+a.childrenCount+'人':''}${a.clanName?' · '+a.clanName:''}</span></li>`;
    }).join(''):'<li class="meta">尚無修士，等待靈根覺醒…</li>';

    const sects=[...world.sects].sort((a,b)=>b.prestige-a.prestige).slice(0,12);
    const champion=world.lastTournament&&world.lastTournament.results[0]
      ?world.lastTournament.results[0].name:null;
    const rankStatsEl=$('sect-rank-stats');
    if(rankStatsEl){
      const rs=world.sectRankStats();
      rankStatsEl.textContent='品階：👑道統/魔道至尊 '+rs.counts[3]+' · ✨聖地 '+rs.counts[2]
        +' · 🏯大宗門 '+rs.counts[1]+' · 🌱小宗門 '+rs.counts[0]
        +(rs.topArray&&(rs.topArray.arrayLevel||0)>=1?' ｜ 🛡大陣最高【'+rs.topArray.name+'】Lv.'+Math.floor(rs.topArray.arrayLevel):'')
        +' ｜ 歷代晉升 '+world.stats.sectPromotions+' 次 · 道統爭奪 '+(world.stats.rankChallenges||0)
        +' 次 · 大陣告破 '+(world.stats.arrayBroken||0)+' 次';
    }
    $('sect-list').innerHTML=sects.length?sects.map(s=>
      `<li class="faction-row${pinnedSectId===s.id?' map-highlighted':''}" data-sect-id="${s.id}" title="點選在地圖高亮此宗門勢力"><span class="sect-dot" style="background:${s.color}"></span><span class="${s.evil?'evil':'righteous'}">${s.evil?'☠':'☯'} ${s.name}</span>${s.name===champion?' 🏆':''} <span class="rank-badge rank-${s.rank||0}">${SECT_RANKS[s.rank||0].icon}${world.rankLabel(s)}</span>${(s.arrayLevel||0)>=1?' <span class="meta">🛡大陣Lv.'+Math.floor(s.arrayLevel)+'</span>':''}${s.veinBest?' <span class="meta">'+(s.dragonVeins?'🐉龍脈':'⛰'+VEIN_GRADES[s.veinBest].name)+'·靈氣'+Math.round(s.veinAvgQi||0)+'</span>':''}${world.buildingTotal(s)?' <span class="meta">🏯洞天建築'+world.buildingTotal(s)+'級</span>':''} <span class="meta">[${s.alignment}]${(()=>{const r=world.sectRegion(s);return r?' · 🗺'+r.name+'·'+r.tendency:''})()}</span>
       <span class="meta">${world.alliesOf(s.id).length?'🤝盟友'+world.alliesOf(s.id).map(x=>x.name).join('/')+' · ':''}${world.enemiesOf(s.id).length?'⚔仇敵'+world.enemiesOf(s.id).map(x=>x.name).join('/')+' · ':''}領地${s.territory.size}格${s.enclaveCount?' · 飛地'+s.enclaveCount+'處'+(s.anchoredEnclaves?'（據點'+s.anchoredEnclaves+'）':''):''} · 資源${s.resources}處 · 弟子${fmt(s.disciples)} · ${(()=>{const c=world.coreTechnique(s);return c?'📜《'+c.name+'》'+TECHNIQUE_GRADES[c.grade].name+' · ':''})()}💰${fmt(Math.round(s.wealth||0))}靈石${s.guardianBeast?' · 🐺護宗'+s.guardianBeast:''} · 💊${fmt(Math.floor(s.pills||0))} ⚔${fmt(Math.floor(s.artifacts||0))}（突破+${Math.round(((s.pillBonus||0)+(s.artifactBonus||0)*0.5)*100)}%）· 👑掌門${s.leaderName||'—'}（第${s.leaderGeneration||1}代）· 長老${(s.elderIds||[]).length}人 · 凝聚力${Math.round(s.cohesion===undefined?55:s.cohesion)} · 門規${Math.round(s.discipline===undefined?55:s.discipline)}${(s.internalTension||0)>=55?' · ⚠內鬥張力'+Math.round(s.internalTension):''} · 最強${s.strongest?s.strongest.name+'（'+REALMS[s.peakRealm].name+'）':'—'} · 創於${s.founded}年${world.karmaIcon(s)?' · '+world.karmaIcon(s):''} · 共業善${Math.round(s.karmaGood||0)}/惡${Math.round(s.karmaBad||0)}</span></li>`
    ).join(''):'<li class="meta">尚無宗門，金丹修士或將開宗立派。</li>';

    const veinEl=$('vein-stats');
    if(veinEl){
      const vs=world.veinStats();
      veinEl.textContent='靈脈 '+vs.veins+' 處（下品'+vs.counts[1]+' · 中品'+vs.counts[2]
        +' · 上品'+vs.counts[3]+' · 極品'+vs.counts[4]+' · 🐉龍脈'+vs.counts[5]
        +'）· 平均靈氣 '+Math.round(vs.avgQi)+' · 枯竭 '+vs.exhausted+' 處'
        +' ｜ 洞天福地 '+vs.caves+' 處（開發總Lv.'+vs.caveLevels+'）· 天下建築 '+vs.buildingLevels+' 級'
        +' ｜ 歷代資源戰 '+(world.stats.resourceWars||0)+' 次（攻方得手 '+(world.stats.resourceWarWins||0)
        +'）· 龍脈爭奪 '+(world.stats.dragonWars||0)+' · 龍脈易主 '+(world.stats.dragonTransfers||0)
        +' · 洞天攻破 '+(world.stats.caveCaptured||0)+' · 建築建成 '+(world.stats.buildingsBuilt||0)
        +' · 靈脈枯竭 '+(world.stats.veinExhausted||0)+' · 散修探洞 '+(world.stats.caveExplorations||0)
        +' ｜ 🌿靈脈復甦 '+vs.revivals+' 次（新生靈脈 '+vs.newborn+' 處 · 🐉龍脈現世 '+vs.dragonAwakenings+' 次）'
        +' · 下次復甦 '+(world.year>=vs.nextRevival?'待靈氣潮汐高點':'約第 '+vs.nextRevival+' 年');
      const veinListEl=$('vein-list');
      if(veinListEl){
        const topVein=[...world.sects].sort((x,y)=>(y.veinScore||0)-(x.veinScore||0)).slice(0,6);
        veinListEl.innerHTML=topVein.length?topVein.map(s=>{
          const b=BUILDING_KEYS.filter(k=>s.buildings&&s.buildings[k]>0)
            .map(k=>BUILDING_TYPES[k].icon+BUILDING_TYPES[k].name+'Lv.'+s.buildings[k]).join(' ');
          return '<li><span class="sect-dot" style="background:'+s.color+'"></span><b>'+s.name+'</b>'
            +' <span class="meta">'+(s.dragonVeins?'🐉龍脈×'+s.dragonVeins+' · ':'')
            +(s.veinBest?VEIN_GRADES[s.veinBest].name+' · 靈脈'+(s.veinCount||0)+'處 · 平均靈氣'+Math.round(s.veinAvgQi||0)
              +' · 修煉'+((s.veinBonus||0)>=0?'+':'')+Math.round((s.veinBonus||0)*100)+'%':'無靈脈')
            +(s.paradiseCount?' · ✦洞天×'+s.paradiseCount:'')
            +(b?' · '+b:' · 洞天未建')+'</span></li>';
        }).join(''):'<li class="meta">尚無宗門經營靈脈。</li>';
      }
    }
    const chosen=world.livingChosen();
    $('chosen-list').innerHTML=(chosen.length?chosen.map(a=>{
      const sect=a.sectId?world.sectById(a.sectId):null;
      return `<li>⭐<b>${a.name}</b> <span class="realm-tag" style="background:${REALMS[a.realm].color}">${REALMS[a.realm].name}</span>
       <span class="meta">${a.age}歲 · ${a.root?a.root.label:''}${a.body?' · '+a.body.name:''}${sect?' · '+sect.name:' · 散修'}</span></li>`;
    }).join(''):'<li class="meta">當世無氣運之子，天命未至。</li>')
      +`<li class="meta">歷代共 ${world.stats.chosenBorn} 人${world.chosenHistory.length?'，上一位 '+world.chosenHistory[0].name+' 止步【'+REALMS[world.chosenHistory[0].peak].name+'】':''}</li>`;
    const tourney=world.lastTournament;
    $('tournament-meta').textContent=tourney
      ?`第 ${world.stats.tournaments} 屆 · 第 ${tourney.year} 年`:'每 50 年一屆，尚未舉辦';
    $('tournament-list').innerHTML=tourney?tourney.results.map((r,i)=>
      `<li>${i===0?'🏆':''}<b>${r.name}</b> <span class="meta">戰力${r.score}${r.strongest?' · 領軍 '+r.strongest+'（'+REALMS[r.peakRealm].name+'）':''}</span></li>`
    ).join(''):'<li class="meta">宗門林立之後，大比自會開啟。</li>';
    const st=world.stats;
    $('secret-stats').textContent=st.secretRuns
      ?`🌀 秘境探索 ${st.secretRuns} 次 · 入內 ${fmt(st.secretEntrants)} 人 · 隕落 ${st.secretDeaths} · 得機緣 ${fmt(st.secretFortunes)} · 帶出法寶 ${st.secretArtifacts} 件、丹藥 ${st.secretPills} 枚`
      :'🌀 秘境尚未開啟。';
    const prod=world.prodigies(5);
    const prodEl=$('prodigy-list');
    if(prodEl)prodEl.innerHTML=prod.length?prod.map(a=>
      `<li class="person-row${isPinnedPerson(a)?' pinned':''}" data-person-id="${a.id}" title="點選看人物頁">${isPinnedPerson(a)?'📌':''}${a.chosen?'⭐':''}<b>${a.name}</b> <span class="realm-tag" style="background:${REALMS[a.realm].color}">${REALMS[a.realm].name}</span>
       <span class="meta">僅${a.age}歲 · ${a.root?a.root.label:''}${a.profession?' · '+a.profession:''}${a.pet?' · 靈獸'+a.pet:''}</span></li>`
    ).join(''):'<li class="meta">天驕未出，靜待風雲。</li>';

    const kb=world.karmaBoards(6);
const kStatsEl=$('karma-stats');
if(kStatsEl)kStatsEl.textContent='天下善業 '+fmt(kt.good)+' · 惡業 '+fmt(kt.bad)+' · 天道平衡 '+(kt.net>=0?'+':'')+fmt(kt.net)
+' · 贖罪閉關 '+world.stats.karmaAtonements+' 次 · 惡有惡報 '+world.stats.karmaRetributions+' 次 · 善有善報 '+world.stats.karmaGratitude+' 次'
+(world.stats.demonFireCultivators?' · 魔道業火修士 '+world.stats.demonFireCultivators+' 人':'');
const kRow=(a,val,label)=>'<li><b>'+a.name+'</b> '+(world.karmaIcon(a)||'')+' <span class="realm-tag" style="background:'+REALMS[a.realm].color+'">'+REALMS[a.realm].name+'</span> <span class="meta">'+label+Math.round(val)+' · '+(a.sectId?world.sectName(a.sectId):'散修')+'</span></li>';
const kgEl=$('karma-good');if(kgEl)kgEl.innerHTML=kb.good.length?kb.good.map(a=>kRow(a,a.karmaGood,'善業')).join(''):'<li class="meta">尚無積善之人。</li>';
const kbEl=$('karma-bad');if(kbEl)kbEl.innerHTML=kb.bad.length?kb.bad.map(a=>kRow(a,a.karmaBad,'惡業')).join(''):'<li class="meta">天下清平，無大惡之人。</li>';
const ksEl=$('karma-sects');
if(ksEl)ksEl.textContent=(kb.sectGood.length?'功德宗門：'+kb.sectGood.map(x=>x.name+'（淨業+'+Math.round(world.karmaNet(x))+'）').join('、'):'')
+(kb.sectBad.length?' · 業障宗門：'+kb.sectBad.map(x=>x.name+'（淨業'+Math.round(world.karmaNet(x))+'）').join('、'):'');
const fallenEl=$('fallen-list');
    if(fallenEl){
      const dc=Object.entries(world.deathCauses).sort((a,b)=>b[1]-a[1]);
      $('death-cause-stats').textContent=dc.length
        ?'死因分佈：'+dc.map(([k,v])=>(DEATH_CAUSES[k]?DEATH_CAUSES[k].icon+' '+DEATH_CAUSES[k].label:k)+' '+v).join(' · ')
        :'尚無強者隕落。';
      fallenEl.innerHTML=world.fallen.length?world.fallen.slice(0,15).map(f=>
        `<li>${f.chosen?'⭐':''}<b>${f.name}</b> <span class="realm-tag" style="background:${REALMS[f.realm].color}">${REALMS[f.realm].name}</span>
         <span class="meta">第${f.year}年 · 享年${f.age}歲 · ${f.sect}</span>
         <div class="fallen-cause">${DEATH_CAUSES[f.cat]?DEATH_CAUSES[f.cat].icon:''} ${f.cause}${f.karmaNote?' · '+f.karmaNote+'（善業'+(f.karmaGood||0)+'/惡業'+(f.karmaBad||0)+'）':''}${f.daoNote?' · ☯'+f.daoNote+'（道心'+f.daoHeart+'）':''}${f.familyNote?' · 💞'+f.familyNote:''}${f.masterNote?' · 🎓'+f.masterNote:''}${f.familyName?' · '+f.familyName:''}</div></li>`
      ).join(''):'<li class="meta">尚無金丹以上強者隕落。</li>';
    }
    const grudgeEl=$('grudge-list');
    if(grudgeEl){
      const top=[...world.grudges]
        .filter(g=>!(g.holderSectId&&g.targetSectId&&world.allianceBetween(g.holderSectId,g.targetSectId)))
        .sort((a,b)=>b.intensity-a.intensity).slice(0,10);
      grudgeEl.innerHTML=top.length?top.map(g=>
        `<li>${g.blood?'🩸':''}<b>${g.holderName}</b> ⚔ <b>${g.targetName}</b>
         <span class="meta">仇恨${Math.round(g.intensity)} · ${g.reason}（始於第${g.since}年）</span></li>`
      ).join(''):'<li class="meta">天下暫無深仇大恨。</li>';
      const alEl=$('alliance-list');
      if(alEl)alEl.innerHTML=world.alliances.length?world.alliances.slice(0,10).map(al=>{
        const a=world.sectById(al.a),b=world.sectById(al.b);
        return a&&b?`<li>🤝 <b>${a.name}</b> — <b>${b.name}</b> <span class="meta">${al.reason} · 結盟於第${al.since}年 · 盟約強度${Math.round(al.strength)}</span></li>`:'';
      }).join(''):'<li class="meta">尚無宗門同盟。</li>';
      const bEl=$('bounty-list');
      if(bEl)bEl.innerHTML=world.bounties.length?world.bounties.slice(0,8).map(b=>
        `<li>🎯 <b>${b.name}</b> <span class="realm-tag" style="background:${REALMS[b.realm].color}">${REALMS[b.realm].name}</span>
         <span class="meta">${b.sect} · 懸賞${b.reward}靈石 · ${b.by}發布（第${b.since}年）</span></li>`
      ).join(''):'<li class="meta">追殺令上暫無名字。</li>';
    }

    const techEl=$('technique-list');
if(techEl){
const gradeCounts=[0,0,0,0,0,0];
for(const s of world.sects)for(const t of (s.techniques||[]))gradeCounts[t.grade]++;
$('technique-stats').textContent='天下功法：'+[1,2,3,4,5].map(g=>TECHNIQUE_GRADES[g].name+' '+gradeCounts[g]+' 部').join(' · ')
+'｜歷代獲得 '+st.techniquesGained+' 部 · 失傳 '+st.techniquesLost+' 部 · 遺落玉簡 '+world.legacyPool.length+' 枚';
const byLibrary=[...world.sects].sort((a,b)=>world.libraryDepth(b)-world.libraryDepth(a)).slice(0,8);
techEl.innerHTML=byLibrary.length?byLibrary.map(s=>{
const c=world.coreTechnique(s);
return '<li><span class="sect-dot" style="background:'+s.color+'"></span><b>'+s.name+'</b> '
+(c?'<span class="meta">鎮宗《'+c.name+'》</span> <span class="realm-tag" style="background:'+TECHNIQUE_GRADES[c.grade].color+'">'+TECHNIQUE_GRADES[c.grade].name+'</span>':'<span class="meta">無鎮宗功法</span>')
+'<span class="meta"> 藏經閣 '+(s.techniques||[]).length+' 部 · 底蘊 '+Math.round(world.libraryDepth(s))+' · 修煉+'+Math.round((s.techniqueBonus||0)*100)+'%</span></li>';
}).join(''):'<li class="meta">尚無宗門藏經閣，功法傳承未興。</li>';
}
const demonEl=$('demon-list');
if(demonEl){
const kings=world.demonKings.filter(k=>k.alive).sort((a,b)=>b.tier-a.tier||b.power-a.power);
const dc=world.demonCourtStats();
const courtStatsEl=$('demon-court-stats');
if(courtStatsEl)courtStatsEl.textContent=dc.court&&dc.emperor
?'👑 第'+dc.court.generation+'代妖皇 '+dc.emperor.name+'（'+DEMON_TIERS[dc.emperor.tier]+'）· 王庭威望'+Math.round(dc.court.prestige)
+' · 王庭戰力'+Math.round(dc.strength)+' · 諸侯'+dc.princes.length+' 位'+(dc.rebels.length?' · 叛王'+dc.rebels.length+' 位':'')
+' ｜ 人妖關係 '+Math.round(dc.relation)+'（'+world.demonRelationLabel(dc.relation)+'）'
+' · 內丹價 '+Math.round(dc.corePrice)+' 靈石'
+(world.year<dc.court.peaceUntil?' · 和平至第'+dc.court.peaceUntil+'年':'')
+' ｜ 歷代立庭 '+(st.demonCourtFounded||0)+' · 崩解 '+(st.demonCourtCollapsed||0)
+' · 人妖戰 '+(st.demonCourtWars||0)+'（王庭勝 '+(st.demonCourtWarWins||0)+'）· 互市 '+(st.humanDemonTrades||0)
+' · 抗妖聯盟 '+(st.antiDemonAlliances||0)+' · 勾結事發 '+(st.demonCollusionsExposed||0)
:'妖族散亂，王庭未立（強妖足夠時或將立庭）｜ 歷代立庭 '+(st.demonCourtFounded||0)
+' · 崩解 '+(st.demonCourtCollapsed||0)+' · 人妖戰 '+(st.demonCourtWars||0)+' · 互市 '+(st.humanDemonTrades||0);
const courtListEl=$('demon-court-list');
if(courtListEl)courtListEl.innerHTML=dc.members.length?dc.members
.slice().sort((a,b)=>(b.courtRole==='emperor')-(a.courtRole==='emperor')||b.tier-a.tier).map(k=>
'<li>'+(k.courtRole==='emperor'?'👑🐺':'🐺')+'<b>'+k.name+'</b> <span class="realm-tag" style="background:'+(k.courtRole==='emperor'?'#ffd60a':'#ff8a5c')+'">'
+(k.courtRole==='emperor'?'妖皇':'諸侯')+' · '+DEMON_TIERS[k.tier]+(k.transformed?'·化形':'')+'</span>'
+'<span class="meta"> '+k.age+'歲 · 忠誠'+Math.round(k.courtLoyalty||0)+' · 積蓄'+fmt(Math.round(k.hoard))+'靈石'
+(k.partnerName?' · 💞道侶'+k.partnerName:'')+'</span></li>').join('')
+(dc.rebels.length?dc.rebels.map(k=>'<li>⚔🐺<b>'+k.name+'</b> <span class="meta">叛王割據 · '+DEMON_TIERS[k.tier]+'</span></li>').join(''):'')
:'<li class="meta">尚無王庭諸侯，妖王各據巢穴。</li>';
const humanListEl=$('demon-human-list');
if(humanListEl){
const rows=[];
for(const k of dc.humanRoles){
const host=k.hostSectId?world.sectById(k.hostSectId):null;
rows.push('<li>🧑🐺<b>'+k.name+'</b> <span class="meta">'+(DEMON_HUMAN_ROLES[k.humanRole]||k.humanRole)
+(host?' · ':'')+(k.identityKnown?' · 身分公開':' · 身分未明')
+(k.partnerName?' · 💞道侶'+k.partnerName+'（感情'+Math.round(k.partnerBond||0)+'）':'')+'</span></li>');
}
for(const k of dc.guardians){
const gs=k.sectId?world.sectById(k.sectId):null;
rows.push('<li>🛡🐺<b>'+k.name+'</b> <span class="meta">護宗靈獸'+(gs?' · ':'')
+' · 忠誠'+Math.round(k.guardianLoyalty||0)+((k.guardianLoyalty||70)<35?' ⚠離心':'')+'</span></li>');
}
humanListEl.innerHTML=rows.length?rows.slice(0,10).join('')
:'<li class="meta">尚無化形妖修入世，亦無護宗靈獸。</li>';}
$('demon-stats').textContent='歷代妖王 '+st.demonKingsBorn+' 位 · 化形 '+st.demonTransformed+' 位 · 獸潮 '+st.beastTides+' 次（王庭協同 '+(st.coordinatedBeastTides||0)+'）· 靈脈之爭 '+st.demonWars+' 次 · 被收服 '+st.demonSubdued+' · 護宗叛宗 '+(st.guardianDefections||0)+' · 護宗抗妖 '+(st.guardianDefenses||0)+' · 被斬 '+st.demonKilled+' · 內丹流通 '+(st.demonCoresTraded||0)+' 枚';
demonEl.innerHTML=kings.length?kings.map(k=>{
const gs=k.state==='guardian'?world.sectById(k.sectId):null;
const role=k.courtRole==='emperor'?'妖皇':k.courtRole==='prince'?'王庭諸侯':k.courtRole==='rebel'?'叛王':null;
return '<li>'+(k.courtRole==='emperor'?'👑':k.transformed?'🧑':'🐺')+'<b>'+k.name+'</b> <span class="realm-tag" style="background:'+(k.transformed?'#ffd60a':'#ff8a5c')+'">'+DEMON_TIERS[k.tier]+(k.transformed?'·化形':'')+'</span>'
+'<span class="meta"> '+k.age+'歲 · '+(gs?'護宗靈獸（忠誠'+Math.round(k.guardianLoyalty||0)+'）':role?role+'（'+k.x+','+k.y+'）':'盤踞巢穴（'+k.x+','+k.y+'）')
+(k.humanRole?' · '+(DEMON_HUMAN_ROLES[k.humanRole]||k.humanRole):'')
+(k.partnerName?' · 💞'+k.partnerName:'')+'</span></li>';
}).join(''):'<li class="meta">妖獸巢穴尚在孕育，未有妖王出世。</li>';
}
const richEl=$('rich-list');
if(richEl){
$('market-stats').textContent='坊市繁榮度 '+Math.round(world.market.prosperity)+'（歷代 '+Math.round(st.prosperityMin)+'–'+Math.round(st.prosperityMax)+'）'
+' · 靈石物價 '+world.market.priceIndex.toFixed(2)+'× · 拍賣會 '+st.auctions+' 場 · 坊市大集 '+st.marketFairs+' 次 · 靈石流通 '+fmt(Math.round(st.marketVolume))+' 枚';
const rich=[...world.sects].sort((a,b)=>(b.wealth||0)-(a.wealth||0)).slice(0,5);
richEl.innerHTML=rich.length?rich.map(s=>
'<li><span class="sect-dot" style="background:'+s.color+'"></span><b>'+s.name+'</b> <span class="meta">💰'+fmt(Math.round(s.wealth||0))+' 靈石 · 弟子'+fmt(s.disciples)+' · 領地'+s.territory.size+'格</span></li>'
).join(''):'<li class="meta">尚無宗門，坊市未興。</li>';
}
const goodsEl=$('goods-stats');
if(goodsEl){
const ep=world.econPanelData();
goodsEl.textContent='八貨天下均價（平常價倍數）：'
+ep.goods.map(g=>g.icon+g.name+' '+g.avg.toFixed(2)+'×').join(' · ')
+'｜歷代商隊套利 '+fmt(ep.arbTransfers)+' 趟 · 貨值 '+fmt(ep.arbVolume)+' 靈石'
+(ep.lastArb?'｜最近一趟：第 '+ep.lastArb.year+' 年 '+ep.lastArb.fromName
  +'→'+ep.lastArb.toName+' '+ep.lastArb.goodName+' '+ep.lastArb.qty
  +'（價差 '+ep.lastArb.gap.toFixed(2)+' 倍）':'');
const causeLabel={war:'戰亂',beast:'獸潮',famine:'饑荒',calamity:'量劫',uprising:'民變'};
$('goods-list').innerHTML=ep.regions.map(r=>
'<li><span class="sect-dot" style="background:'+r.color+'"></span><b>'+r.name+'</b>'
+' <span class="meta">最貴 <span class="price-up">'+r.dearest.icon+r.dearest.name
+' '+r.dearest.price.toFixed(2)+'×</span>'
+' · 最便宜 <span class="price-down">'+r.cheapest.icon+r.cheapest.name
+' '+r.cheapest.price.toFixed(2)+'×</span>'
+(r.shock>=8?' · ⚠'+(causeLabel[r.cause]||'衝擊')+'推高物價':'')
+'</span></li>').join('');
}
const ascStatEl=$('stat-ascended');
if(ascStatEl)ascStatEl.textContent=world.ascended.filter(x=>x.alive).length;
const calStatEl=$('stat-calamity');
const cal=world.calamity;
if(calStatEl)calStatEl.textContent=cal.phase==='active'?'☄進行中':cal.phase==='omen'?'預兆':'平靜';
const ascListEl=$('ascended-list');
if(ascListEl){
const aliveImmortals=world.ascended.filter(x=>x.alive).length;
$('ascended-stats').textContent=world.stats.ascensions
?'歷代飛升 '+world.stats.ascensions+' 人 · 上界現存 '+aliveImmortals+' 位仙人 · 降下仙緣 '+world.stats.ascensionBlessings+' 次 · 於上界隕落 '+world.stats.ascendedFallen+' 人'
:'尚無強者飛升，渡劫期以上方有資格引動飛升天劫。';
ascListEl.innerHTML=world.ascended.length?world.ascended.slice(0,12).map(im=>
'<li class="'+(im.alive?'':'ascended-dead')+'">'+(im.chosen?'⭐':'🌌')+'<b>'+im.name+'</b> <span class="realm-tag" style="background:'+REALMS[im.realm].color+'">'+REALMS[im.realm].name+'</span>'
+' <span class="meta">第'+im.year+'年飛升 · '+im.age+'歲 · '+im.sect+(im.blessings?' · 降仙緣'+im.blessings+'次':'')+(im.alive?'':' · ☠ 第'+im.diedYear+'年隕落於上界')+'</span></li>'
).join(''):'<li class="meta">天門未開，靜待渡劫強者霞舉飛升。</li>';
}
const calStatusEl=$('calamity-status');
if(calStatusEl){
const kind=cal.kind?CALAMITY_KINDS[cal.kind]:null;
calStatusEl.className='meta-line '+(cal.phase==='active'?'active':cal.phase==='omen'?'omen':'');
calStatusEl.textContent=cal.phase==='omen'
?'☄ 量劫預兆：'+kind.icon+'【'+kind.name+'】強度'+'★'.repeat(cal.intensity)+'，約 '+(cal.omenUntil-world.year)+' 年後爆發（第 '+cal.omenUntil+' 年）。'+kind.desc+'。已渡過 '+cal.count+' 次、化解 '+world.stats.calamitiesAverted+' 次。'
:cal.phase==='active'
?'☄ 量劫進行中：'+kind.icon+'【'+kind.name+'】強度'+'★'.repeat(cal.intensity)+'，預計持續至第 '+cal.endYear+' 年（尚餘 '+(cal.endYear-world.year)+' 年）。靈氣下降、衝突與死亡上升。已渡過 '+cal.count+' 次。'
:'🌅 天地平靜，量劫未至。已渡過 '+cal.count+' 次'+(cal.lastKind?'（上次：'+CALAMITY_KINDS[cal.lastKind].name+'）':'')+'、天道化解 '+world.stats.calamitiesAverted+' 次。';
}
    const famEl=$('family-stats');
    if(famEl){
      const fs=world.familyStats();
      famEl.textContent='道侶 '+fs.coupleCount+' 對 · 在世子嗣 '+fs.livingChildren+' 人 · 世家 '+fs.clans.length+' 家'
        +' ｜ 歷代結緣 '+st.partnerFormed+' 對 · 生子 '+st.childrenBorn+' 人（覺醒 '+st.childrenAwakened+'）'
        +' · 和離 '+st.partnerDivorces+' · 反目 '+st.partnerFeuds+' · 殉情 '+st.partnerMartyrdom
        +' · 道侶復仇 '+st.partnerRevenge+' · 封心 '+st.heartSealed+' · 世家興起 '+st.clansFormed+' · 滅族 '+st.clansExtinct;
      const clanEl=$('clan-list');
      if(clanEl)clanEl.innerHTML=fs.clans.length?fs.clans.slice(0,8).map(c=>
        '<li>'+CLAN_TIERS[c.tier||0].icon+'<b>'+c.name+'</b> <span class="realm-tag" style="background:#ffb3d9">'+CLAN_TIERS[c.tier||0].name+'</span>'
        +' <span class="meta">族人'+c.members+' · 修士'+c.cultivators+' · 實力'+c.score+' · '+c.stance
        +(c.strongestName?' · 最強'+c.strongestName+'（'+REALMS[c.strongestRealm||0].name+'）':'')+' · 創於'+c.founded+'年</span></li>').join('')
        :'<li class="meta">尚無修真世家，血脈傳承未成氣候。</li>';
      const coupleEl=$('couple-list');
      if(coupleEl)coupleEl.innerHTML=fs.couples.length?fs.couples.slice(0,6).map(c=>
        '<li>💞<b>'+c.a.name+'</b> ♥ <b>'+c.b.name+'</b> <span class="meta">'
        +REALMS[c.a.realm].name+'/'+REALMS[c.b.realm].name+' · 感情'+Math.round(c.bond)
        +(c.origin?' · '+c.origin:'')+(c.since?' · 結緣於第'+c.since+'年':'')
        +' · 子女'+Math.max(c.a.childrenCount||0,c.b.childrenCount||0)+'人</span></li>').join('')
        :'<li class="meta">當世尚無道侶，修士皆孤身求道。</li>';
      const geniusEl=$('genius-child-list');
      if(geniusEl)geniusEl.innerHTML=fs.geniusChildren.length?fs.geniusChildren.slice(0,6).map(a=>
        '<li>👶<b>'+a.name+'</b> <span class="realm-tag" style="background:'+REALMS[a.realm].color+'">'+REALMS[a.realm].name+'</span>'
        +' <span class="meta">'+a.age+'歲 · '+(a.root?a.root.label:'')+(a.body?' · '+a.body.name:'')
        +' · '+(a.parentNames||[]).join('與')+'之子'+(a.clanName?' · '+a.clanName:'')
        +(a.sectId?' · '+world.sectName(a.sectId):' · 散修')+'</span></li>').join('')
        :'<li class="meta">尚無天才子嗣出世。</li>';
    }
const govEl=$('governance-stats');
    if(govEl){
      const gs=world.governanceStats();
      govEl.textContent='師徒 '+gs.pairs+' 對 · 名師 '+gs.masters.length+' 位 · 長老共 '+gs.totalElders+' 人'
        +' · 平均凝聚力 '+Math.round(gs.avgCohesion)+' · 平均門規 '+Math.round(gs.avgDiscipline)
        +' ｜ 歷代拜師 '+st.masterFormed+' · 傳功 '+st.masterTransmissions+' · 師徒護道 '+st.masterRescues
        +' · 衣缽傳承 '+st.masterInheritances+' · 叛師 '+st.discipleBetrayals+' · 清理門戶 '+st.masterPurges
        +' · 掌門更替 '+st.leaderSuccessions+'（退位傳賢 '+st.leaderRetirements+'）'
        +' · 繼承爭議 '+st.successionDisputes+' · 宗門分裂 '+st.sectSplits+' · 內鬥 '+st.internalStrife;
      const leaderEl=$('leader-list');
      if(leaderEl)leaderEl.innerHTML=gs.leaders.length?gs.leaders.slice(0,10).map(x=>{
        const s=x.sect;
        return '<li><span class="sect-dot" style="background:'+s.color+'"></span><b>'+s.name+'</b>'
          +' <span class="meta">👑掌門 '+(x.leader?x.leader.name+'（'+REALMS[x.leader.realm].name+'，第'+(s.leaderGeneration||1)+'代，在位'+Math.max(0,world.year-(s.leaderSince||world.year))+'年）':'—')
          +(x.heir?' · 嫡傳 '+x.heir.name:'')
          +' · 長老 '+(x.elders.length?x.elders.map(e=>e.name).join('/'):'—')
          +' · 凝聚力'+Math.round(s.cohesion)+' 門規'+Math.round(s.discipline)
          +((s.internalTension||0)>=40?' ⚠張力'+Math.round(s.internalTension):'')+'</span></li>';
      }).join(''):'<li class="meta">尚無宗門，掌門未立。</li>';
      const masterEl=$('master-list');
      if(masterEl)masterEl.innerHTML=gs.masters.length?gs.masters.slice(0,8).map(x=>{
        const m=x.master;
        return '<li>🎓<b>'+m.name+'</b> <span class="realm-tag" style="background:'+REALMS[m.realm].color+'">'+REALMS[m.realm].name+'</span>'
          +' <span class="meta">'+(m.sectId?world.sectName(m.sectId):'散修')
          +' · 親傳弟子 '+x.discipleCount+' 人'
          +(x.disciples.length?'（'+x.disciples.slice(0,4).map(d=>d.name).join('/')+(x.disciples.length>4?'等':'')+'）':'')
          +(m.masterName?' · 師從'+m.masterName:'')+'</span></li>';
      }).join(''):'<li class="meta">尚無名師收徒，師徒傳承未興。</li>';
    }
const daoEl=$('dao-stats');
    if(daoEl){
      const ds=world.daoStats();
      daoEl.textContent='閉關中 '+ds.secludedCount+' 人 · 平均道心（築基以上）'+Math.round(ds.avgDaoHeart)
        +' · 平均瓶頸 '+Math.round(ds.avgBottleneck)
        +' ｜ 歷代閉關 '+fmt(st.seclusions||0)+' 次（'+fmt(st.seclusionYears||0)+' 人年）'
        +' · 悟道頓悟 '+(st.enlightenments||0)+' 次 · 心魔事件 '+fmt(st.heartDemonEvents||0)
        +' 次 · 走火入魔隕落 '+(st.deviationDeaths||0)+' 人';
      const secEl=$('seclusion-list');
      if(secEl)secEl.innerHTML=ds.secluded.length?ds.secluded.slice(0,6).map(a=>
        '<li>🧘<b>'+a.name+'</b> <span class="realm-tag" style="background:'+REALMS[a.realm].color+'">'+REALMS[a.realm].name+'</span>'
        +' <span class="meta">'+(a.sectId?world.sectName(a.sectId):'散修')
        +' · 閉關至第'+a.seclusionUntil+'年（已閉'+Math.max(0,world.year-(a.seclusionSince||world.year))+'年）'
        +' · 道心'+Math.round(world.daoHeartOf(a))+' · 瓶頸'+Math.round(a.bottleneck||0)
        +((a.enlightenments||0)?' · 頓悟'+a.enlightenments+'次':'')+'</span></li>').join('')
        :'<li class="meta">當世無人閉關，修士皆在紅塵打滾。</li>';
      const daoListEl=$('dao-list');
      if(daoListEl)daoListEl.innerHTML=ds.daoBoard.length?ds.daoBoard.map(a=>
        '<li>☯<b>'+a.name+'</b> <span class="realm-tag" style="background:'+REALMS[a.realm].color+'">'+REALMS[a.realm].name+'</span>'
        +' <span class="meta">道心'+Math.round(world.daoHeartOf(a))
        +' · '+(a.sectId?world.sectName(a.sectId):'散修')
        +(world.isSecluded(a)?' · 🧘閉關中':'')
        +((a.enlightenments||0)?' · 頓悟'+a.enlightenments+'次':'')
        +' · 瓶頸'+Math.round(a.bottleneck||0)+'</span></li>').join('')
        :'<li class="meta">尚無築基修士，道心榜未立。</li>';
    }
    renderPersonPanel();
    renderEvents();

    // 干預成本與停用狀態已於上方依業力動態更新
  }

  function renderLegend(){
    const counts=world.resourceCounts();
    const terrainHtml=Object.values(TERRAINS).map(t=>
      `<span><span class="sw" style="background:${t.color}"></span>${t.name}</span>`).join('');
    const resHtml=Object.entries(RESOURCES).map(([k,r])=>
      `<span style="color:${r.color}">${r.icon} ${r.name}×${counts[k]||0}</span>`).join('');
    $('legend').innerHTML=terrainHtml+'<span style="flex-basis:100%"></span>'+resHtml+'<span style="flex-basis:100%">⬢ 斜紋填色＋發光邊緣＝宗門勢力範圍（紋愈密品階愈高，旗幟為山門） · <span style="color:#ff5d8f">紫紅虛線鋸齒邊</span>＝妖族王庭勢力 · 紅色交叉紋＝最近易主的爭奪地 · 懸停或點宗門榜可高亮勢力 · <span style="color:#ff8a5c">妖</span>＝妖王巢穴領地（金邊已化形，青色為護宗靈獸） · <span style="color:#ffd60a">庭</span>＝妖族王庭 · <span style="color:#3ec6a7">閉</span>＝閉關悟道中 · <span style="color:#ffd60a">掌</span>＝宗門掌門 · <span style="color:#ffe98a">洞</span>＝已開發洞天福地 · 金圈＝龍脈 · 底部按鈕循環切換勢力/州界圖層，州界淡色填色＋州名標籤，懸停看所屬州性格</span>';
  }

  /* ============ Steam 批次 4：UX 外殼（一級常駐＋二級抽屜） ============ */
  let drawerPage=null; // 目前開啟的二級分頁（null=關閉）
  function setDrawer(page){
    drawerPage=normalizeDrawerPage(page);
    const drawer=$('drawer');
    if(drawer){
      drawer.classList.toggle('open',!!drawerPage);
      drawer.setAttribute('aria-hidden',String(!drawerPage));
    }
    document.querySelectorAll('.drawer-page').forEach(el=>{
      el.hidden=el.dataset.page!==drawerPage;
    });
    document.querySelectorAll('.rail-btn').forEach(el=>{
      const on=el.dataset.drawer===drawerPage;
      el.classList.toggle('active',on);
      el.setAttribute('aria-pressed',String(on));
    });
    if(drawerPage){
      const def=DRAWER_PAGES.find(p=>p.key===drawerPage);
      const title=$('drawer-title');
      if(title&&def)title.textContent=def.icon+' '+def.label;
    }
    uiPrefs.drawer=drawerPage;saveUiPrefs();
  }
  function toggleDrawer(page){
    setDrawer(drawerPage===page?null:page);
  }
  document.querySelectorAll('.rail-btn').forEach(el=>{
    el.onclick=()=>toggleDrawer(el.dataset.drawer);
  });
  const drawerClose=$('drawer-close');
  if(drawerClose)drawerClose.onclick=()=>setDrawer(null);
  /* 全螢幕切換：整個 app shell 進全螢幕，fullscreenchange 同步標示。 */
  const fsBtn=$('btn-fullscreen');
  function syncFullscreenBtn(){
    if(!fsBtn)return;
    const on=!!document.fullscreenElement;
    fsBtn.textContent=on?'⛶ 退出全螢幕':'⛶ 全螢幕';
    fsBtn.classList.toggle('active',on);
    fsBtn.setAttribute('aria-pressed',String(on));
  }
  if(fsBtn)fsBtn.onclick=()=>{
    try{
      if(document.fullscreenElement)document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    }catch(e){/* 不支援全螢幕的環境忽略 */}
  };
  document.addEventListener('fullscreenchange',syncFullscreenBtn);
  syncFullscreenBtn();
  /* 一級浮動層：主角快速卡＋最近大事記 ticker，隨 refresh 更新。 */
  function renderShell(){
    const card=$('hero-card');
    if(card){
      const owner=world.basinOwner();
      if(owner){
        const sect=world.sectById(owner.sectId);
        card.innerHTML='⭐ '+owner.name+' · '+REALMS[owner.realm].name
          +' · 修為 '+Math.floor(owner.progress*100)+'%'
          +'<span class="hero-sub">'+owner.age+'歲 · '+(sect?sect.name:'散修')
          +' · 靈石 '+(world.basin?world.basin.stones:0)+'/100（點開主角頁）</span>';
      }else{
        card.innerHTML='⭐ 指定主角'
          +'<span class="hero-sub">選一位凡人認主聚寶仙盆，親自護道（40 功德）</span>';
      }
    }
    const ticker=$('event-ticker');
    if(ticker){
      ticker.replaceChildren(...tickerEvents(world.events,3).map(e=>{
        const div=document.createElement('div');
        div.className='tick'+(e.kind!=='normal'?' '+e.kind:'');
        const yr=document.createElement('span');
        yr.className='yr';yr.textContent='第'+e.year+'年';
        div.append(yr,e.text);
        return div;
      }));
    }
  }
  const heroCard=$('hero-card');
  if(heroCard)heroCard.onclick=()=>setDrawer('hero');
  const tickerEl=$('event-ticker');
  if(tickerEl)tickerEl.onclick=()=>setDrawer('log');
  setDrawer(uiPrefs.drawer); // 還原上次抽屜狀態（預設關閉）

  /* ============ Steam 批次 8：新手引導＋天道手冊＋情境提示 ============
     引導卡非阻塞（不暫停世界、不花功德、不選主角），完成/跳過與
     提示已看狀態只存 uiPrefs.guide（獨立 localStorage key），不進
     世界存檔。手冊為二級抽屜分頁，內容來自 HANDBOOK_ENTRIES。 */
  let guideStep=-1; // -1=未顯示
  function finishGuide(){
    guideStep=-1;
    const card=$('guide-card');if(card)card.hidden=true;
    uiPrefs.guide.done=true;saveUiPrefs();
  }
  function renderGuide(){
    const card=$('guide-card');if(!card||guideStep<0)return;
    const step=GUIDE_STEPS[guideStep],last=guideStep===GUIDE_STEPS.length-1;
    card.hidden=false;
    $('guide-progress').textContent='新手引導 '+(guideStep+1)+' / '+GUIDE_STEPS.length;
    $('guide-title').textContent=step.icon+' '+step.title;
    $('guide-body').textContent=step.body;
    $('guide-prev').disabled=guideStep===0;
    $('guide-next').textContent=last?'開始俯瞰天下 ✓':'下一步 →';
    const openBtn=$('guide-open');
    if(step.drawer){
      const def=DRAWER_PAGES.find(p=>p.key===step.drawer);
      openBtn.hidden=false;
      openBtn.textContent='打開'+(def?def.icon+def.label:'')+'看看';
      openBtn.onclick=()=>setDrawer(step.drawer);
    }else openBtn.hidden=true;
  }
  function startGuide(){guideStep=0;renderGuide();}
  function maybeShowGuide(){if(!uiPrefs.guide.done&&guideStep<0)startGuide();}
  const guideNext=$('guide-next'),guidePrev=$('guide-prev'),guideSkip=$('guide-skip');
  if(guideNext)guideNext.onclick=()=>{
    if(guideStep>=GUIDE_STEPS.length-1)finishGuide();
    else{guideStep++;renderGuide();}
  };
  if(guidePrev)guidePrev.onclick=()=>{if(guideStep>0){guideStep--;renderGuide();}};
  if(guideSkip)guideSkip.onclick=finishGuide;
  /* 天道手冊：分類分頁＋關鍵字搜尋，靜態內容渲染一次即可。 */
  let handbookCat=null;
  function renderHandbook(){
    const tabs=$('handbook-tabs'),list=$('handbook-list'),q=$('handbook-query');
    if(!tabs||!list)return;
    tabs.replaceChildren(...[{key:null,icon:'📖',label:'全部'},...HANDBOOK_CATEGORIES]
      .map(c=>{
        const b=document.createElement('button');
        b.className='btn handbook-tab'+(handbookCat===c.key?' active':'');
        b.textContent=c.icon+' '+c.label;
        b.setAttribute('aria-pressed',String(handbookCat===c.key));
        b.onclick=()=>{handbookCat=c.key;renderHandbook();};
        return b;
      }));
    const entries=searchHandbook(q?q.value:'',handbookCat);
    const count=$('handbook-count');
    if(count)count.textContent=entries.length
      ?'共 '+entries.length+' 條（點分類或輸入關鍵字篩選）'
      :'查無此條——換個關鍵字試試（如：量劫、物價、主角）。';
    list.replaceChildren(...entries.map(e=>{
      const sec=document.createElement('section');
      sec.className='handbook-entry';
      const h=document.createElement('h3');
      const cat=HANDBOOK_CATEGORIES.find(c=>c.key===e.cat);
      h.textContent=e.icon+' '+e.title;
      const tag=document.createElement('small');
      tag.textContent=' '+(cat?cat.icon+cat.label:'');
      h.appendChild(tag);
      const p=document.createElement('p');p.textContent=e.body;
      sec.append(h,p);
      return sec;
    }));
  }
  const handbookQuery=$('handbook-query');
  if(handbookQuery)handbookQuery.addEventListener('input',renderHandbook);
  const guideReplay=$('btn-guide-replay');
  if(guideReplay)guideReplay.onclick=()=>{setDrawer(null);startGuide();};
  renderHandbook();
  /* 情境提示：新系統首次出現時一次性 toast（非阻塞、自動消失）。
     只在引導完成後檢查；老玩家 hints 預設全看過，不會被打擾。 */
  let hintTimer=null,hintShowing=null;
  function dismissHint(){
    const el=$('hint-toast');if(el)el.hidden=true;
    hintShowing=null;
    if(hintTimer){clearTimeout(hintTimer);hintTimer=null;}
  }
  function checkHints(){
    if(!uiPrefs.guide.done||guideStep>=0||hintShowing||prehistoryRunning)return;
    const id=hintForState({
      calamityPhase:world.calamity?world.calamity.phase:null,
      sectCount:world.sects.length,
      merit:world.merit,
      hasProtagonist:!!world.basinOwner(),
      ascendedCount:world.ascended?world.ascended.length:0,
      demonCourt:!!world.demonCourt,
    },uiPrefs.guide.hints);
    if(!id)return;
    const def=HINT_DEFS.find(h=>h.id===id),el=$('hint-toast');
    if(!def||!el)return;
    uiPrefs.guide.hints[id]=true;saveUiPrefs(); // 先標記已看，確保只出現一次
    hintShowing=id;
    $('hint-text').textContent=def.icon+' '+def.text;
    el.hidden=false;
    hintTimer=setTimeout(dismissHint,14000);
  }
  const hintClose=$('hint-close');
  if(hintClose)hintClose.onclick=dismissHint;

  function refresh(){draw();renderPanels();renderShell()}
  function step(n){
    if(prehistoryRunning)return;
    const prevYear=world.year;
    for(let i=0;i<n;i++)world.tick();
    refresh();
    checkHints();
    checkMajorBanners(prevYear);
    updateBgmMood();
    if(!autosavePaused&&Math.floor(world.year/25)>Math.floor(prevYear/25))saveWorld(false);
  }
  function schedule(){
    clearInterval(timer);
    if(paused||prehistoryRunning)return;
    timer=setInterval(()=>step(speed===20?4:1),speed===1?650:speed===5?180:60);
  }

  /* ============ 世界預演・史前史（Steam 批次 3） ============
     新世界先分片快跑 N 年（每片 ~30ms 時間預算，讓出主執行緒不凍結頁面），
     overlay 顯示進度與階段文案；預演中停用控制、不播音效/橫幅、不存檔。
     結束後功德重置 200、寫史官開卷、重置橫幅基準，再正常運行。 */
  function setControlsEnabled(enabled){
    document.querySelectorAll('button,select,input').forEach(el=>{
      if(enabled){if(el.dataset.prehistDisabled){el.disabled=false;delete el.dataset.prehistDisabled;}}
      else if(!el.disabled){el.disabled=true;el.dataset.prehistDisabled='1';}
    });
  }
  function runPrehistory(years,done){
    years=normalizePrehistoryYears(years);
    if(!years||prehistoryRunning){if(done)done();return;}
    prehistoryRunning=true;
    clearInterval(timer);
    setControlsEnabled(false);
    const overlay=$('prehistory-overlay'),bar=$('prehistory-bar'),
      label=$('prehistory-label'),stage=$('prehistory-stage');
    if(overlay)overlay.hidden=false;
    const targetYear=world.year+years,startYear=world.year;
    const finish=()=>{
      settlePrehistory(world,years); // 功德重置 200＋史官開卷大事記
      prehistoryRunning=false;
      if(overlay)overlay.hidden=true;
      setControlsEnabled(true);
      buildSpeckle();invalidateMapCaches();
      resetBannerBaseline(); // 預演期事件不彈橫幅/不播音效
      lastWarYear=-10000;updateBgmMood();
      renderLegend();refresh();
      if(done)done();
      schedule();
    };
    const slice=()=>{
      const deadline=performance.now()+30; // 每片 ~30ms，避免凍結頁面
      while(world.year<targetYear&&performance.now()<deadline)world.tick();
      const frac=years?(world.year-startYear)/years:1;
      if(bar)bar.style.width=Math.round(frac*100)+'%';
      if(label)label.textContent='天地初開…第 '+world.year+' 年（史前史 '+years+' 年）';
      if(stage)stage.textContent=prehistoryStageLabel(frac);
      draw(); // 地圖隨預演演化（面板結束後才刷新，省效能）
      if(world.year<targetYear)setTimeout(slice,0);
      else finish();
    };
    slice();
  }

  $('btn-pause').onclick=()=>{
    paused=!paused;
    $('btn-pause').textContent=paused?'▶ 繼續':'⏸ 暫停';
    schedule();
  };
  document.querySelectorAll('.speed-btn').forEach(btn=>{
    btn.onclick=()=>{
      speed=Number(btn.dataset.speed);paused=false;
      $('btn-pause').textContent='⏸ 暫停';
      document.querySelectorAll('.speed-btn').forEach(b=>b.classList.toggle('active',b===btn));
      schedule();
    };
  });
  document.querySelector('.speed-btn[data-speed="1"]').classList.add('active');
  $('btn-step').onclick=()=>step(1);
  const factionToggle=$('btn-faction-layer');
  const MAP_LAYER_LABELS={faction:'🗺 圖層：勢力',region:'🗺 圖層：州界',
    both:'🗺 圖層：勢力+州界',off:'🗺 圖層：關'};
  function syncMapLayerButton(){
    factionLayerOn=mapLayerMode==='faction'||mapLayerMode==='both';
    regionLayerOn=mapLayerMode==='region'||mapLayerMode==='both';
    if(!factionToggle)return;
    factionToggle.classList.toggle('active',mapLayerMode!=='off');
    factionToggle.setAttribute('aria-pressed',String(mapLayerMode!=='off'));
    factionToggle.textContent=MAP_LAYER_LABELS[mapLayerMode];
  }
  if(factionToggle){
    syncMapLayerButton();
    factionToggle.onclick=()=>{
      mapLayerMode=nextMapLayerMode(mapLayerMode);
      uiPrefs.mapLayer=mapLayerMode;saveUiPrefs();
      syncMapLayerButton();
      draw();
    };
  }
  $('sect-list').addEventListener('click',ev=>{
    const row=ev.target.closest('[data-sect-id]');
    if(!row)return;
    const id=Number(row.dataset.sectId);
    pinnedSectId=pinnedSectId===id?null:id;
    if(pinnedSectId!==null)pinnedDemonCourt=false;
    draw();renderPanels();
  });

  function regen(seed){
    if(prehistoryRunning)return;
    world=new World(seed);
    $('seed-input').value=world.seed;
    updateUrlSeed(); // 重塑天地同步更新 URL 種子
    buildSpeckle();invalidateMapCaches();resetBannerBaseline();renderLegend();refresh();
    const years=uiPrefs.prehistory;
    const after=()=>{
      saveWorld(false); // 預演完成才存檔，重新整理續玩此世界（同時解除自動存檔暫停）
      setSaveStatus('🌍 已重塑天地（種子：'+world.seed
        +(years?'，史前史 '+years+' 年':'')+'）並自動存檔');
    };
    if(years>0)runPrehistory(years,after);else after();
  }
  $('btn-regen').onclick=()=>regen($('seed-input').value.trim()||'天道');
  $('btn-random-seed').onclick=()=>regen(Math.random().toString(36).slice(2,9));
  $('btn-share').onclick=shareLink;
  $('btn-save').onclick=()=>saveWorld(true);
  $('btn-load').onclick=()=>{
    const saved=readSavedWorld();
    if(!saved){setSaveStatus('📂 無可用存檔（不存在、版本不符或已損壞）');return;}
    world=saved;
    $('seed-input').value=world.seed;
    updateUrlSeed();
    world.log('📂 已讀取第 '+world.year+' 年存檔，時光倒流，天地重演。','major');
    autosavePaused=false;
    buildSpeckle();invalidateMapCaches();resetBannerBaseline();renderLegend();refresh();
    setSaveStatus('📂 已讀檔：第 '+world.year+' 年（種子：'+world.seed+'）');
  };
  $('btn-clear-save').onclick=()=>{
    try{localStorage.removeItem(SAVE_KEY);}catch(e){}
    autosavePaused=true; // 避免自動存檔立刻重建；手動存檔或重塑天地後恢復
    setSaveStatus('🗑 存檔已清除（自動存檔暫停，按💾存檔或重塑天地後恢復）');
  };
  window.addEventListener('beforeunload',()=>{if(!autosavePaused)saveWorld(false);});

  document.querySelectorAll('.intervention').forEach(btn=>{
    btn.onclick=()=>{if(world.intervene(btn.dataset.action)){
      playSfx(btn.dataset.action==='tribulation'?'thunder'
        :btn.dataset.action==='secret'?'secret':'cast',btn.dataset.action);
      refresh();
      if(!autosavePaused)saveWorld(false); // 干預後自動存檔
    }};
  });

  // 地圖懸停資訊＋視角操作（滾輪縮放/拖曳平移/雙擊/鍵盤）
  const tooltip=$('tile-tooltip');
  function eventCanvasPx(ev){
    const rect=canvas.getBoundingClientRect();
    return {px:(ev.clientX-rect.left)/rect.width*canvas.width,
      py:(ev.clientY-rect.top)/rect.height*canvas.height};
  }
  function tileAtEvent(ev){
    const {px,py}=eventCanvasPx(ev);
    const w=screenToWorld(view,px,py);
    return {x:Math.floor(w.x/TILE),y:Math.floor(w.y/TILE)};
  }
  let dragStart=null,dragging=false,suppressClick=false;
  canvas.addEventListener('mousedown',ev=>{
    const {px,py}=eventCanvasPx(ev);
    dragStart={px,py,ox:view.ox,oy:view.oy};dragging=false;
  });
  window.addEventListener('mouseup',()=>{
    if(dragging)suppressClick=true; // 拖曳結束不觸發 click 釘選
    dragStart=null;dragging=false;canvas.style.cursor='';
  });
  canvas.addEventListener('wheel',ev=>{
    ev.preventDefault();
    const {px,py}=eventCanvasPx(ev);
    setView(zoomViewAt(view,px,py,ev.deltaY<0?1.2:1/1.2,
      canvas.width,canvas.height,WORLD_PX_W,WORLD_PX_H));
    tooltip.hidden=true;draw();
  },{passive:false});
  canvas.addEventListener('dblclick',ev=>{
    if(ev.shiftKey){resetView();return;}
    const {px,py}=eventCanvasPx(ev);
    setView(zoomViewAt(view,px,py,1.6,canvas.width,canvas.height,WORLD_PX_W,WORLD_PX_H));
    tooltip.hidden=true;draw();
  });
  window.addEventListener('keydown',ev=>{
    const tag=ev.target&&ev.target.tagName;
    if(tag==='INPUT'||tag==='SELECT'||tag==='TEXTAREA'||(ev.target&&ev.target.isContentEditable))return;
    const cx=canvas.width/2,cy=canvas.height/2,pan=48;
    if(ev.key==='Escape'){if(drawerPage){setDrawer(null);ev.preventDefault();}return;}
    if(/^[1-8]$/.test(ev.key)){toggleDrawer(DRAWER_PAGES[Number(ev.key)-1].key);ev.preventDefault();return;}
    if(ev.key==='+'||ev.key==='=')setView(zoomViewAt(view,cx,cy,1.25,canvas.width,canvas.height,WORLD_PX_W,WORLD_PX_H));
    else if(ev.key==='-'||ev.key==='_')setView(zoomViewAt(view,cx,cy,1/1.25,canvas.width,canvas.height,WORLD_PX_W,WORLD_PX_H));
    else if(ev.key==='0'){resetView();return;}
    else if(ev.key==='ArrowLeft')setView({...view,ox:view.ox+pan});
    else if(ev.key==='ArrowRight')setView({...view,ox:view.ox-pan});
    else if(ev.key==='ArrowUp')setView({...view,oy:view.oy+pan});
    else if(ev.key==='ArrowDown')setView({...view,oy:view.oy-pan});
    else return;
    ev.preventDefault();tooltip.hidden=true;draw();
  });
  canvas.addEventListener('mousemove',ev=>{
    if(dragStart){
      const {px,py}=eventCanvasPx(ev);
      if(!dragging&&Math.hypot(px-dragStart.px,py-dragStart.py)>=4){
        dragging=true;canvas.style.cursor='grabbing';tooltip.hidden=true;
      }
      if(dragging){
        setView({...view,ox:dragStart.ox+(px-dragStart.px),oy:dragStart.oy+(py-dragStart.py)});
        draw();return;
      }
    }
    const {x,y}=tileAtEvent(ev);
    const t=world.tile(x,y);
    if(!t){tooltip.hidden=true;return}
    const nextHoverSect=(t.sectId&&world.sectById(t.sectId))?t.sectId:null;
    const nextHoverDemon=!!(world.demonCourt
      &&(x-world.demonCourt.x)*(x-world.demonCourt.x)
      +(y-world.demonCourt.y)*(y-world.demonCourt.y)<=25);
    if(nextHoverSect!==hoverSectId||nextHoverDemon!==hoverDemonCourt){
      hoverSectId=nextHoverSect;hoverDemonCourt=nextHoverDemon;draw();
    }
    let html=`<b>${TERRAINS[t.type].name}</b>`;
    const hoverRegion=world.regionAt(x,y);
    if(hoverRegion)html+=`<br><span style="color:${hoverRegion.color}">🗺 ${hoverRegion.name}</span>（${hoverRegion.character} · ${hoverRegion.qiLabel} · 偏${hoverRegion.element}系 · 功法傾向${hoverRegion.tendency}）`;
    if(t.resource)html+=`<br><span style="color:${RESOURCES[t.resource].color}">${RESOURCES[t.resource].icon} ${RESOURCES[t.resource].name}</span><br>${RESOURCES[t.resource].desc}`;
    if(t.veinGrade)html+=`<br>⛰ ${VEIN_GRADES[t.veinGrade].name} · 靈氣 ${Math.round(t.veinQi||0)}/100${(t.veinQi||0)<15?' · ⚠枯竭':''}${t.resource==='paradise'?' · ✦洞天開發 Lv.'+(t.caveLevel||0):''}`;
    if(t.village)html+=`<br>🏠 ${t.village.name}（人口 ${fmt(t.village.pop)}）`;
    if(t.sectId){const s=world.sectById(t.sectId);if(s)html+=`<br><span style="color:${s.color}">⬢ ${s.name} 領地</span>（${SECT_RANKS[s.rank||0].icon}${world.rankLabel(s)} · ${s.alignment} · 弟子 ${fmt(s.disciples)} · 領地 ${s.territory.size} 格）<br>👑掌門 ${s.leaderName||'—'}（第${s.leaderGeneration||1}代）· 長老 ${(s.elderIds||[]).length} 人 · 凝聚力 ${Math.round(s.cohesion===undefined?55:s.cohesion)} · 門規 ${Math.round(s.discipline===undefined?55:s.discipline)}${s.veinBest?'<br>⛰ 宗門靈脈：'+VEIN_GRADES[s.veinBest].name+'等 '+(s.veinCount||0)+' 處 · 平均靈氣 '+Math.round(s.veinAvgQi||0)+(world.buildingTotal(s)?' · 🏯洞天建築 '+world.buildingTotal(s)+' 級':''):''}`;}
    for(const k of world.demonKings){
if(k.alive&&Math.abs(k.x-x)<=1&&Math.abs(k.y-y)<=1){
const gs=k.state==='guardian'?world.sectById(k.sectId):null;
html+='<br><span style="color:#ff8a5c">🐺 '+world.demonLabel(k)+'</span><br>'+k.age+'歲 · '+(k.courtRole==='emperor'?'妖族王庭妖皇':k.courtRole==='prince'?'王庭諸侯':k.courtRole==='rebel'?'叛王割據':gs?'【'+gs.name+'】護宗靈獸（忠誠'+Math.round(k.guardianLoyalty||0)+'）':'盤踞妖獸巢穴，統御群妖')+(k.humanRole?' · '+(DEMON_HUMAN_ROLES[k.humanRole]||k.humanRole):'')+' · 巢穴積蓄 '+fmt(Math.round(k.hoard))+' 靈石';
}}
if(hoverDemonCourt&&world.demonCourt)html+='<br><span style="color:#ff5d8f">👑 妖族王庭勢力</span>（第'+world.demonCourt.generation+'代妖皇 · 威望 '+Math.round(world.demonCourt.prestige||0)+' · 人妖關係 '+Math.round(world.demonCourt.relation||0)+'）';
const here=world.agents.filter(a=>a.alive&&a.realm>=1&&a.x===x&&a.y===y)
      .sort((a,b)=>b.realm-a.realm).slice(0,4);
    for(const a of here)html+=`<br>· ${a.name}（${REALMS[a.realm].name}，${a.age}歲）${world.sects.some(s=>s.leaderId===a.id)?' 👑掌門':''}${world.isSecluded(a)?' 🧘閉關中（至第'+a.seclusionUntil+'年）':''} · 道心${Math.round(world.daoHeartOf(a))}${(a.bottleneck||0)>=40?' · 瓶頸'+Math.round(a.bottleneck):''}${a.masterName?' · 🎓師從'+a.masterName:''}${(a.discipleIds||[]).length?' · 弟子'+a.discipleIds.length+'人':''}`;
    tooltip.innerHTML=html;tooltip.hidden=false;
    const wrap=canvas.parentElement.getBoundingClientRect();
    tooltip.style.left=Math.min(wrap.width-270,ev.clientX-wrap.left+14)+'px';
    tooltip.style.top=(ev.clientY-wrap.top+14)+'px';
  });
  canvas.addEventListener('mouseleave',()=>{
    tooltip.hidden=true;
    if(hoverSectId!==null||hoverDemonCourt){hoverSectId=null;hoverDemonCourt=false;draw();}
  });
  canvas.addEventListener('click',ev=>{
    if(suppressClick){suppressClick=false;return;}
    const {x,y}=tileAtEvent(ev);
    const t=world.tile(x,y);if(!t)return;
    if(t.sectId&&world.sectById(t.sectId)){
      pinnedSectId=pinnedSectId===t.sectId?null:t.sectId;
      if(pinnedSectId!==null)pinnedDemonCourt=false;
    }else if(world.demonCourt
      &&(x-world.demonCourt.x)*(x-world.demonCourt.x)
      +(y-world.demonCourt.y)*(y-world.demonCourt.y)<=25){
      pinnedDemonCourt=!pinnedDemonCourt;
      if(pinnedDemonCourt)pinnedSectId=null;
    }else{pinnedSectId=null;pinnedDemonCourt=false;}
    draw();renderPanels();
  });

  const viewResetBtn=$('btn-view-reset');
  if(viewResetBtn)viewResetBtn.onclick=resetView;
  const bannerToggle=$('btn-banner-toggle'),bannerPauseToggle=$('btn-banner-pause-toggle');
  function syncBannerButtons(){
    if(bannerToggle){
      bannerToggle.textContent='🔔 重大事件通知：'+(uiPrefs.banner?'開':'關');
      bannerToggle.classList.toggle('active',uiPrefs.banner);
      bannerToggle.setAttribute('aria-pressed',String(uiPrefs.banner));
    }
    if(bannerPauseToggle){
      bannerPauseToggle.textContent='⏸ 重大事件自動暫停：'+(uiPrefs.bannerPause?'開':'關');
      bannerPauseToggle.classList.toggle('active',uiPrefs.bannerPause);
      bannerPauseToggle.setAttribute('aria-pressed',String(uiPrefs.bannerPause));
    }
  }
  if(bannerToggle)bannerToggle.onclick=()=>{
    uiPrefs.banner=!uiPrefs.banner;saveUiPrefs();syncBannerButtons();
    if(!uiPrefs.banner)resetBannerBaseline();
  };
  if(bannerPauseToggle)bannerPauseToggle.onclick=()=>{
    uiPrefs.bannerPause=!uiPrefs.bannerPause;saveUiPrefs();syncBannerButtons();
  };
  const bannerClose=$('major-banner-close');
  if(bannerClose)bannerClose.onclick=()=>{
    if(bannerTimer){clearTimeout(bannerTimer);bannerTimer=null;}
    const el=$('major-banner');if(el){el.hidden=true;el.classList.remove('fade-out');}
    bannerShowing=false;showNextBanner();
  };
  syncBannerButtons();updateZoomLabel();
  const prehistSelect=$('prehistory-years');
  if(prehistSelect){
    prehistSelect.value=String(uiPrefs.prehistory);
    prehistSelect.onchange=()=>{
      uiPrefs.prehistory=normalizePrehistoryYears(prehistSelect.value);
      prehistSelect.value=String(uiPrefs.prehistory);
      saveUiPrefs();
      setSaveStatus('📜 史前史設定：'+(uiPrefs.prehistory
        ?'新世界預演 '+uiPrefs.prehistory+' 年':'從元年開始')
        +'（下次重塑天地/隨機開局時生效）');
    };
  }
  resetBannerBaseline(); // 續玩/新局：舊事件不彈橫幅
  renderLegend();refresh();
  if(needsPrehistory){
    runPrehistory(uiPrefs.prehistory,()=>{
      if(!autosavePaused)saveWorld(false); // 首次造訪存下預演後世界；分享種子不覆蓋原存檔
      setSaveStatus(autosavePaused
        ?'🌍 已以分享種子「'+world.seed+'」預演 '+uiPrefs.prehistory
          +' 年開局（自動存檔暫停，以免覆蓋你原有存檔；按💾存檔即覆蓋）'
        :'📜 史前史 '+uiPrefs.prehistory+' 年預演完成，天道接手第 '+world.year+' 年');
      maybeShowGuide(); // 預演結束才出引導，不與 overlay 搶畫面
    });
  }else{schedule();maybeShowGuide();}
}
