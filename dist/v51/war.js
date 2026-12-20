'use strict';
if(typeof module==='object'&&module.exports&&typeof require==='function'&&typeof process==='object'&&!process.env.NO_WASM){
 try{require('./kernel.js')}catch{}
}
const W=4320,H=2700,TAU=Math.PI*2,DT=.05,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),sq=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2,dist=(a,b)=>Math.sqrt(sq(a,b)),bank=y=>W/2+54*Math.sin((y-H/2)*Math.PI/420)+27*Math.sin((y-H/2)*Math.PI/210);
// Retain deterministic combat steps for recorded orders. Four displayed
// match seconds elapse per legacy simulation second, in every game mode.
const PACE=4,matchSeconds=t=>Math.round(t*PACE*1000)/1000;
const GAME_RATES=Object.freeze([.25,.5,.75,1,1.5,2]), DEFAULT_RATE=1;
const teams=['娲皇氏','共工氏','帝俊氏'],gods=['补天','决水','十日'],levels=['初阵','交锋','鏖战'],paint=['#66ffdc','#ff7762','#ffcf54'];
const maps=['不周川','昆仑隘','扶桑野'],mapPics=['field.webp','snow.webp','sand.webp'];
const mapInfo=['五矿分布在河岸与腹地。三座渡口争夺神力，洪峰时共工氏可离桥横渡。','对角出生，东西两关夹着天门。破开山口封石，暴雪中空军保有视野。','环形林带保护侧翼，南北外矿收益高。烈日时林外地面部众减速。'];
// Each authored half is rotated by 180 degrees. Ledges, escarpments, chasms
// and seals share navigation, tactical map and terrain coordinates.
const weatherNames=['涨水','暴雪','烈日','归潮','火雨','花隐','沙暴','雷涌'];
const weatherNotes=['洪峰到来 · 共工氏可涉水','风雪遮眼 · 地面视野缩短','烈日当空 · 林外地面减速',
 '潮雾漫过海眼 · 低地地面部众减速','熔风四起 · 高地部众攻击加快','夜樱花开 · 林中部众恢复生命',
 '黄沙蔽日 · 离开高地的部众视野缩短','雷泽激荡 · 飞行部众移动加快'];
const frontier=[
 {name:'归墟海眼',pic:'field',start:[480,1000],fort:[1790,410],names:['潮生','定海','潮落'],
  info:'两座深渊夹住狭窄中堤。绕外圈争夺潮汐台，归潮时低地地面部众减速 35%。',
  camps:[[973,770],[627,2020],[1390,2260],[1590,1370]],
  cuts:[[2120,820,267],[1040,1640,170]],walls:[[1230,318,125],[1400,402,100],[1710,934,103],[822,1470,106],[1830,1870,122],[1575,1920,98],[296,1635,116]],
  high:[[1530,670,155],[1890,1348,140],[1324,1810,122],[986,2205,118]],forest:[[825,1080,105],[1240,1140,112],[512,1456,90],[1625,2118,92],[1510,284,87]],seal:[[1820,1650,55]]},
 {name:'祝融裂谷',pic:'sand',start:[520,2090],fort:[1210,1220],names:['铸关','赤炉','燎原'],
  info:'斜向熔沟将战场切成三段，击碎封石打通近路。火雨时高地部众攻速增加 30%。',
  camps:[[1040,1870],[496,870],[1650,505],[1868,1680]],
  cuts:[[1280,1510,140],[1480,1310,159],[1660,1120,135],[1830,933,119],[2110,526,179]],
  walls:[[285,1370,145],[515,1480,120],[744,1530,108],[1300,2400,126],[1332,2216,102],[1465,2080,94],[1623,1950,86],[990,545,162],[1190,612,98],[1910,2120,110]],
  high:[[1080,931,166],[1494,1645,148],[2030,1120,105],[1830,2350,146]],forest:[[840,2242,97],[615,1140,82],[1030,1420,76],[1630,855,84],[1780,1850,66]],seal:[[1506,1840,56],[1532,1750,44]]},
 {name:'青丘夜樱',pic:'field',start:[536,1360],fort:[1910,640],names:['望舒','月轮','羲和'],
  info:'双环林道藏伏兵，绕开月轮可偷袭丰矿。花隐时林内地面部众每秒恢复 1.5 生命。',
  camps:[[941,1040],[847,2160],[1360,446],[1710,1750]],
  cuts:[],walls:[[1220,1240,135],[1235,1450,122],[1360,1640,105],[1440,1805,98],[1590,880,120],[1750,981,102],[1906,1054,81],[1195,2038,105],[566,639,141],[716,573,115],[1570,2285,128],[1878,2170,96],[2150,226,170]],
  high:[[1635,1300,162],[864,663,112],[1280,2330,108],[2070,880,120]],forest:[[726,1111,120],[764,1620,148],[964,1738,152],[1067,1522,149],[1203,932,143],[1355,765,146],[1560,638,143],[1642,366,137],[1533,1524,119],[1797,1494,136],[1920,1350,112],[1640,2050,89],[1737,1998,100],[966,2340,80]],seal:[[1420,1060,45]]},
 {name:'流沙故都',pic:'sand',start:[500,571],fort:[1175,2006],names:['玉门','王庭','阳关'],
  info:'方城四门通向高台，封石后有穿城捷径。沙暴使未占高地的部众视野缩短 40%。',
  camps:[[880,1010],[525,1834],[1410,438],[1580,1410]],
  cuts:[],walls:[[1310,837,104],[1490,837,108],[1668,837,108],[1846,837,108],[2024,837,108],[1310,1018,103],[1310,1193,104],[1310,1600,104],[1310,1770,104],[316,1280,151],[544,1270,117],[865,1680,108],[842,1910,92],[1765,2345,150],[2010,2345,122],[1850,393,97]],
  high:[[1590,1070,124],[1140,1550,111],[984,2260,150],[2180,554,111],[1980,1430,129]],forest:[[700,843,74],[1260,630,86],[1616,1655,106],[1050,1145,83],[808,1436,102],[1394,2094,75]],seal:[[1310,1334,55],[1310,1438,58],[2204,837,58],[2304,837,58]]},
 {name:'雷泽悬峰',pic:'snow',start:[680,1505],fort:[2020,510],names:['引雷','天枢','风眼'],
  info:'悬峰把两翼分成多条山径，空军可跨崖截击。雷涌时飞行部众移动加快 45%。',
  camps:[[1045,1840],[512,586],[1656,352],[1558,1095]],
  cuts:[[1192,791,172],[2070,2066,151]],
  walls:[[310,1032,130],[561,1010,122],[815,921,116],[950,736,97],[1160,1245,138],[1196,1440,111],[1395,1543,126],[1547,1670,102],[1620,1840,95],[1560,2053,91],[1510,2270,118],[1870,828,146],[2180,972,126],[2375,1065,82],[961,2310,120]],
  high:[[1257,465,123],[1398,1923,96],[1780,1350,158],[1850,2357,129],[645,2015,139]],forest:[[829,1151,111],[1475,790,110],[1354,2165,83],[746,2154,99],[1960,1166,70],[1247,1674,87]],seal:[[1829,1530,54]]}
];
for(const zone of frontier){
 maps.push(zone.name);mapPics.push(zone.pic+'.webp');mapInfo.push(zone.info)
}
const lineages=['本营连通防御台、矿坊和息壤坛，连网增产。回春修复建筑，加快生产。','建筑消耗一名拾玉人。潮卵可并行孵化四批，琥珀能催生。','蓄日增加琥珀收入，燃日加速生产和研究。集结点靠近日晷可前线降生。'];
const spellInfo=['半径 140 内每秒治疗 3，免疫洪水减速，持续 48 秒。','立刻对区域内敌军造成 37 伤害，随后友军加速、敌军减速 40 秒。','先照亮选区，7.2 秒后降下天火，对敌军造成 39 伤害，之后灼烧 20 秒。'];
const names=[
 ['采玉人','玄甲卫','灵巫','麒麟','娲皇宫','镇水台','白泽','云鹤','负岳','司战堂','璇玑台','玉坊'],
 ['拾玉人','鳞爪','赤巫','赤虬','共工殿','望潮台','九尾','鸣蛇','相柳','万鳞巢','赤渊坛','潮坊'],
 ['负日人','日卫','曦使','狻猊','帝俊宫','照日台','文豹','金乌','天象','金阙营','观星台','金坊']
];
const icons=[[0,1,2,3,8,9,12,13,14,15,31,8],[4,5,6,7,10,11,16,17,18,19,32,10],[20,21,22,23,27,28,24,25,26,29,30,27]],icon=(f,k)=>icons[f][k];
const isArmy=e=>e.k>0&&(e.k<=3||e.k>=6&&e.k<=8||e.k>=13&&e.k<=21),buildType=k=>k===4||k===5||k>=9&&k<=12,ground=e=>e.k!==7&&e.k!==18&&e.k!==19,canAir=k=>[2,4,5,7,14,16,18,20].includes(k);
const recruits=[0,1,2,6,13,3,7,8,18],builds=[5,9,10,11,12],cmdKeys=['Q','W','E','R','T','Y','U','O'];
const jobs=['采集','前排','对空','灵兽','主城','防御','侦察','飞行','攻坚','兵营','研究','分矿'];
const blurbs=[
['运回灵玉或琥珀','重甲，抵挡正面伤害','对飞行单位加伤','持续恢复身边小型友军','招募、收矿、守住此地','防空、恢复友军、人口 +12','快速侦察，近距识破林中埋伏','越过障碍，反隐并克制轻甲','远程破城，近身时伤害骤减','增加一条独立征召队列','开启研究、灵兽与空军','收矿、训练工人、人口 +8'],
['运回灵玉或琥珀','每次招募两只，适合围攻','对飞行单位加伤','吐息溅射邻近敌军','招募、收矿、守住此地','自动防空、人口 +12','善于潜伏，扑击采集者','飞越山脊，攻击使目标减速','溅射破城，近身时伤害骤减','增加一条独立征召队列','开启研究、灵兽与空军','收矿、训练工人、人口 +8'],
['运回灵玉或琥珀','坚韧前排，擅长缠斗','远距对空，克制飞行单位','鼓舞周围其他部众提高攻速','招募、收矿、守住此地','自动防空、人口 +12','高速探路，克制采集者','远距袭扰，可绕过地形','长射程摧城，近身时伤害骤减','增加一条独立征召队列','开启研究、灵兽与空军','收矿、训练工人、人口 +8']];
/* HP, speed, power, reach, cycle, jade, seconds, supply (per batch), radius, display width, amber, armor, vision */
const common=[
[65,104,0,0,1,42,4,1,11,39,0,0,145],
[153,77,17,22,1,58,4,1,14,47,0,2,173],
[86,78,18,139,1.22,74,5,1,13,47,0,0,196],
[300,79,31,44,1.1,146,9,3,21,69,45,2,190],
[4560,0,27,172,.95,0,0,0,52,145,0,3,255],
[1000,0,21,167,1.05,114,8,0,28,71,0,2,240],
[87,133,11,24,.89,54,4,1,12,46,0,0,312],
[103,125,17,108,1.04,98,7,2,15,59,25,0,251],
[222,50,40,223,2.23,162,11,3,21,73,52,1,193],
[1240,0,0,0,1,118,9,0,34,94,0,2,171],
[1060,0,0,0,1,136,10,0,34,90,22,1,183],
[1200,0,0,0,1,132,9,0,33,90,0,1,183]];
const kinds=teams.map(()=>common.map(d=>d.slice()));
function tune(f,k,d){Object.assign(kinds[f][k],d)}
tune(0,1,{0:169,1:72,2:16,11:3});tune(0,7,{0:113,1:115});
tune(1,1,{0:89,1:106,2:12,4:.90,5:67,6:4.7,7:2,8:12,9:41,11:0});
tune(1,2,{0:86,1:86,2:20,3:142});tune(1,3,{0:265,1:86,2:29,3:92,4:1.32,11:1});
tune(1,6,{1:142,0:76});tune(1,7,{2:16});tune(1,8,{2:34,3:212,1:57});
tune(2,1,{1:85,2:18,0:140});tune(2,2,{0:77,2:18,3:145,4:1.28});tune(2,3,{0:265,2:32,3:60});tune(2,7,{2:20,3:126,4:1.18,0:90});tune(2,8,{3:245,1:46,0:195});
for(let f=0;f<3;f++){
 names[f].push(['息壤坛','潮卵池','日晷'][f]);icons[f].push([31,32,30][f]);
 blurbs[f].push(['延展地脉，积攒息壤发动回春','扩充潮卵并加速孵卵，可直接出兵','集结点在 340 内时，新兵从日晷出现'][f]);
 kinds[f].push([1220,0,0,0,1,162,12,0,38,104,38,2,313])
}
jobs.push('族建');
const extra=[
[
 ['陆吾','扑击破甲，目标 16 秒内护甲降低 3','rend',186,122,22,31,1.12,88,16,1,2],
 ['青鸾使','对空追加 90% 伤害并短暂减速','frost',111,86,18,186,1.46,96,25,2,0],
 ['玄武','每次受击固定减伤 3，近身反伤 6','shell',352,62,23,36,1.36,128,25,3,4],
 ['玉兔','每秒治疗身边伤势最重的友军 3.5','medic',95,106,10,115,1.18,86,34,2,0],
 ['夸父','重击建筑，附带自身周围震荡伤害','quake',344,75,41,49,1.94,165,49,3,3],
 ['应龙','飞行，对空强袭并向近邻引雷','arc',186,151,26,148,1.3,140,54,3,1],
 ['精卫','飞行投石，对建筑双倍伤害并溅射','bomb',148,130,31,151,1.6,120,44,2,0],
 ['洛神','命中冻结 3.6 秒，同目标有冷却','freeze',147,91,27,175,1.55,173,65,3,1],
 ['烛龙','日夜吐息溅射，附近友军缓慢回血','dawn',560,72,58,183,1.8,283,108,6,4]
],[
 ['蛊雕','林中疾行，潜行首击造成额外伤害','ambush',134,157,21,26,.99,79,16,1,0],
 ['鲛卫','追击飞行单位，命中为自身回血','leechAir',124,101,17,167,1.14,92,22,2,1],
 ['凿齿','生命越低，攻击越快','rage',272,89,24,36,1.16,123,26,3,2],
 ['蠃鱼','攻击施毒，持续 20 秒，能侦破伏兵','venom',97,106,14,155,1.44,98,29,2,0],
 ['巴蛇','近身束缚，吞噬目标生命','bite',319,107,35,35,1.22,154,41,3,1],
 ['飞廉','飞行突袭，对受伤目标额外增伤','hunt',139,180,19,118,.93,128,43,2,1],
 ['蜚','飞行散疫，攻击使周围地面单位中毒','plague',178,115,23,136,1.77,143,55,3,1],
 ['河伯','压制敌军攻速，并使友军加速','ebb',168,90,25,178,1.32,172,61,3,1],
 ['九婴','九首齐鸣，对多个目标造成额外伤害','hydra',532,83,53,163,1.58,280,104,6,3]
],[
 ['驳','疾驰突进，移动蓄力强化首击','charge',149,154,19,33,.96,86,15,1,1],
 ['羽民','远距射击，对飞行单位溅射','flak',106,92,21,185,1.48,96,23,2,0],
 ['犀渠','每 36 秒生成一次护盾抵消伤害','aegis',310,66,24,38,1.26,130,30,3,3],
 ['羲和使','令附近友军攻速提升，命中积攒日辉','prayer',106,92,13,157,1.22,94,30,2,0],
 ['刑天','贴身横扫，克制成群轻甲部众','cleave',303,92,34,45,1.18,146,44,3,2],
 ['重明鸟','飞行反隐，优先攻击空军，伤害翻倍','hawk',128,168,23,157,1.08,126,46,2,0],
 ['毕方','飞行纵火，附加持续灼伤','fire',162,127,26,163,1.4,144,58,3,0],
 ['望舒','远程月蚀，压制目标护甲与速度','moon',137,92,29,197,1.46,179,59,3,1],
 ['三足神乌','地面法相，连续照射同一目标时增伤','beam',480,67,44,211,1.35,279,110,6,3]
]];
const traits=extra.map(()=>Array(13).fill(''));
for(let f=0;f<3;f++)for(let [n,d,t,h,v,p,r,cd,j,a,pop,armor] of extra[f]){
 let k=names[f].length;names[f].push(n);blurbs[f].push(d);traits[f].push(t);
 icons[f].push(icons[f][[6,2,1,2,8,7,7,2,3][k-13]]);
 kinds[f].push([h,v,p,r,cd,j,Math.round(j/19+1),pop,pop>=5?27:pop===3?19:15,pop>=5?92:pop===3?68:56,a,armor,[16,18].includes(k)?292:Math.max(208,r+44)])
}
jobs.push('突进','防空','重甲','辅战','近攻','截击','空袭','术士','神将');
// Keep model identifiers stable for the art library. Gameplay only accepts the nine entries above.
const fronts41=[1,2,6],mid41=[13,3,7],late41=[8,18];
const ranks41={0:'采集',1:'前卫',2:'射手',6:'游骑',13:'突袭',3:'军阵',7:'飞翼',8:'攻城',18:'天将'};
const prey41={1:[6,13],2:[1,7,18],6:[2],13:[2,8],3:[1],7:[6,8],8:[1],18:[7,13]};
const reply41={1:2,2:6,6:1,13:1,3:8,7:2,8:13,18:2};
const phase41=k=>fronts41.includes(k)?'初':mid41.includes(k)?'中':late41.includes(k)?'后':'本';
function matchBase51(e,a){
 if(!e||!a||a.id<0||e.structure||a.structure||!a.k||!e.k)return 1;
 if(e.k===2&&!ground(a))return 1.9;
 if(e.k===18&&!ground(a))return e.trait==='hawk'?2:1.45;
 if(e.k===1&&[6,13].includes(a.k))return a.k===6?1.35:1.18;
 if(e.k===2&&a.k===1)return e.f===1?1.6:1.83;
 if(e.k===6&&a.k===2)return 1.58;
 if(e.k===13&&(a.k===2||a.k===8))return 1.6;
 if(e.k===3&&a.k===1)return 1.3;
 if(e.k===7&&(a.k===6||a.k===8))return 1.45;
 if(e.k===18&&a.k===13)return 1.38;
 if(e.k===8&&a.k===1)return 1.35;
 if(e.k===1&&a.k===2||e.k===6&&a.k===1||e.k===2&&a.k===6)return .74;
 return 1
}
function counter41(enemy,own){
 // Demand is deliberately capped. Two visible scouts must not trigger a whole army of guards.
 const score=new Map();
 for(const a of enemy){
  const answer=reply41[a.k];if(!answer||!isArmy(a))continue;
  score.set(answer,(score.get(answer)||0)+1)
 }
 let best=0,need=0;
 for(const [k,n] of score){
  const missing=Math.min(6,Math.ceil(n*.7))-own.filter(a=>a.k===k).length;
  if(missing>need){need=missing;best=k}
 }
 return best
}
for(let f=0;f<3;f++){
 tune(f,6,{0:f===1?90:97,2:13});
 tune(f,2,{0:f===2?81:89});
 // A pair is a single purchase. Faster movement already gives the swarm an advantage.
 if(f===1)tune(f,1,{0:82,2:11,5:72});
}

const skillName=(k,f=0)=>arts[f*100+k]?.name||'';
const doctrines=[['息壤','防御台和矿坊附近的地面部众承伤降低 22%','归元','麒麟每秒额外恢复 1.25 点，治疗范围扩大 35'],['汐行','全图地面移速提升 17%，不受暴晒影响','蜕鳞','鳞爪孵化加快，单次招募只需 59 玉、16 秒'],['追日','飞行单位射程增加 38，视野增加 50','余晖','地面部众在天象期间攻速提升 35%']];
const research=['锐意','坚甲','精采','远眺','破阵','宗法甲','宗法乙'], techDesc=['部众基础伤害每级提高 12%','部众护甲每级 +1','每次运回的灵玉 +3，琥珀 +2','巫者射程 +23，斥候视野 +55','解锁攻坚巨兽和神将'];
const techCost=[[80,16,11],[80,16,11],[86,20,13],[100,28,15],[114,35,16],[130,46,19],[130,46,19]];
const nearest=(list,a,ok=()=>true)=>{let best,d=Infinity;for(const b of list)if(ok(b)){let v=sq(a,b);if(v<d){d=v;best=b}}return best};
const closest=nearest;
const coords=a=>({x:a.x,y:a.y}),xy=(x,y)=>({x,y}), point=a=>a&&Number.isFinite(a.x)&&Number.isFinite(a.y)&&a.x>=0&&a.y>=0&&a.x<=W&&a.y<=H;
const NX=160,NY=100,L=NX*NY,C=27,cell=a=>clamp(Math.floor(a.y/C),0,NY-1)*NX+clamp(Math.floor(a.x/C),0,NX-1);
const centers=Array.from({length:L},(_,i)=>xy(13.5+i%NX*C,13.5+Math.floor(i/NX)*C));
const within=(a,arr)=>arr.some(b=>sq(a,b)<b.r*b.r);
const mirror=a=>({...a,x:W-a.x,y:H-a.y});
function landscape(id){
 const ridges=[],trees=[],heights=[],blocks=[],routes=[],deposits=[];
 function pair(list,arr){for(let [x,y,r] of list){let b={x,y,r};arr.push(b,mirror(b))}}
 const zone=frontier[id-3];
 const start=zone?xy(...zone.start):[xy(460,1350),xy(539,647),xy(540,1700)][id];
 const sites=zone?[zone.fort,[W/2,H/2],[W-zone.fort[0],H-zone.fort[1]]]:[[[2160,510],[2160,1350],[2160,2190]],[[1570,1850],[2160,1350],[2750,850]],[[1630,610],[2160,1350],[2690,2090]]][id];
 const forts=sites.map(([x,y],i)=>({x,y,idx:i,owner:-1,value:0,title:zone?zone.names[i]:[['北渡','中渡','南渡'],['西关','天门','东关'],['朝阳','神木','暮鼓']][id][i]}));
 const spots=zone?zone.camps:[[[900,920],[1070,2020],[1710,530],[1700,1710]],[[1040,1030],[515,2010],[1610,445],[1890,2260]],[[1010,1350],[790,530],[1500,2170],[1780,1030]]][id];
 const camps=[start,...spots.map(([x,y])=>xy(x,y))];
 for(let [i,a] of camps.entries()){
  deposits.push({...xy(a.x-(i?64:35),a.y-(i?125:185)),ore:0,left:[3420,3280,3860,4500,4180][i],camp:i});
  deposits.push({...xy(a.x-(i?116:90),a.y+(i?70:168)),ore:1,left:i>2?1680:1280,camp:i})
 }
 if(zone){
  pair(zone.walls,ridges);
  for(const [x,y,r] of zone.cuts){const b={x,y,r,chasm:true};ridges.push(b,mirror(b))}
  pair(zone.high,heights);pair(zone.forest,trees);pair(zone.seal,blocks);
 }else if(!id){
  pair([[630,505,154],[800,560,93],[1150,1190,99],[1300,1150,107],[1420,1040,84],[1390,1990,112],[1490,2130,102],[1210,2420,132],[680,1800,112],[480,1807,119],[1880,870,88],[288,734,102],[1180,350,100],[1770,2380,72]],ridges);
  pair([[730,1120,109],[940,1610,136],[1250,1770,120],[1600,1300,120],[1880,2240,84],[1510,740,102],[1870,305,86],[660,2250,131]],trees);
  pair([[930,1310,118],[1790,1120,125],[1330,600,114],[1720,1990,100]],heights);
  pair([[200,2360,99],[268,2190,99]],ridges);
  pair([[1180,1450,42]],blocks);
 }else if(id===1){
  pair([[172,1210,165],[400,1190,120],[607,1250,129],[764,1380,118],[889,1500,97],[1120,550,146],[1290,575,122],[1390,729,88],[1100,1980,138],[1100,2160,112],[1320,2380,103],[1510,273,76],[1810,183,149],[1940,390,116],[1905,610,109],[1800,880,92],[1750,1040,94],[1700,1190,76],[1475,1400,75],[1545,1510,79],[2220,870,132],[2080,750,81],[2540,270,143],[2900,215,98],[3200,483,98],[3230,620,101]],ridges);
  pair([[1630,1300,65],[1550,1345,53]],blocks);
  pair([[850,1160,88],[1370,970,105],[1210,1725,145],[2030,1080,110],[650,1770,95],[2430,580,101]],trees);
  pair([[1010,800,109],[1410,1625,105],[1960,1440,87],[2360,980,108],[1360,352,86]],heights)
 }else{
  pair([[349,965,135],[556,1015,123],[660,1110,76],[1170,705,116],[1320,740,96],[1330,1840,153],[1530,1750,120],[1660,1690,87],[1940,1980,123],[2000,2180,108],[880,2210,160],[1190,2410,92],[1980,460,91],[2040,600,88],[1920,1300,101],[268,329,110]],ridges);
  pair([[740,1440,105],[969,1740,139],[1130,1550,125],[1250,1090,152],[1440,1120,130],[1580,1260,112],[1440,412,101],[590,655,107],[1850,790,100],[1770,2100,143],[430,2170,120],[2180,1070,105]],trees);
  pair([[884,951,92],[1410,1420,125],[1610,1970,94],[1650,810,98],[2090,1530,90]],heights);
  pair([[1760,1505,48]],blocks)
 }
 // Open construction courtyards and mine access even at the edges of a mountain chain.
 const all=camps.concat(camps.map(mirror)),ores=deposits.concat(deposits.map(mirror));
 for(let arr of [trees,ridges,heights,blocks])for(let i=arr.length-1;i>=0;i--){
  let b=arr[i];if(all.some(a=>dist(a,b)<b.r+90)||ores.some(a=>dist(a,b)<b.r+46)||forts.some(a=>dist(a,b)<b.r+95))arr.splice(i,1)
 }
 blocks.forEach((a,i)=>Object.assign(a,{id:-i-1,hp:420,max:420}));
 for(let v of forts){routes.push([start,camps[1],v]);routes.push([mirror(start),mirror(camps[1]),v])}
 return {start,camps:all,ores,ridges,trees,heights,blocks,forts,routes}
}
const offsets=[1,-1,NX,-NX,NX+1,-NX-1,NX-1,1-NX];
const neighbors=centers.map((p,i)=>offsets.map(d=>i+d).filter(n=>centers[n]&&sq(centers[n],p)<1500));
const heuristic=(i,j)=>{let a=Math.abs(i%NX-j%NX),b=Math.abs((i/NX|0)-(j/NX|0));return Math.max(a,b)*10+Math.min(a,b)*4};
// Hierarchical group navigation for the independent pass scenario. Each
// 8x8 destination sector shares a reverse integration field. An individual
// A* path takes over for the last approach to the assigned formation slot.
class Flow5{
 constructor(g){this.revision=g.version;this.fields=new Map();this.builds=0;this.hits=0}
 route(g,from,goal,f){
  const sx=(goal%NX)>>3,sy=Math.floor(goal/NX)>>3,key=(f*20+sy)*20+sx;
  const ok=g.walkable[f];
  let next=this.fields.get(key);
  if(!next){
   const q=new Uint16Array(L);let first=0,last=0;
   next=new Int16Array(L).fill(-1);
   for(let y=sy*8;y<Math.min(NY,sy*8+8);y++)for(let x=sx*8;x<sx*8+8;x++){
    const i=y*NX+x;if(ok[i]){next[i]=i;q[last++]=i}
   }
   while(first<last){
    const a=q[first++];
    for(const b of neighbors[a]){
     if(!ok[b]||next[b]>=0)continue;
     const d=b-a,k=Math.sign(d)*NX;
     if(Math.abs(d)!==1&&Math.abs(d)!==NX&&(!ok[a+k]||!ok[b-k]))continue;
     next[b]=a;q[last++]=b
    }
   }
   if(this.fields.size>=48)this.fields.delete(this.fields.keys().next().value);
   this.fields.set(key,next);this.builds++
  }else this.hits++;
  if(next[from]<0)return null;
  const path=[];let end=from;
  while(next[end]!==end){end=next[end];path.push(end)}
  if(end!==goal){
   const final=g.router.find(end,goal,ok);
   if(final.at(-1)!==goal)return null;
   path.push(...final)
  }
  return path
 }
}
class Routes{
 constructor(){
  this.scores=new Float64Array(L);this.parent=new Int32Array(L);this.visit=new Int32Array(L);this.end=new Int32Array(L);this.epoch=0;
 }
 find(from,target,ok){
  if(from===target)return [target];
  let h=this.heap??=[],costs=this.weights??=[],t=++this.epoch,{scores,parent,visit,end}=this;
  h.length=costs.length=0;
  function push(v,c){let i=h.length;while(i){let p=(i-1)>>1;if(costs[p]<=c)break;h[i]=h[p];costs[i]=costs[p];i=p}h[i]=v;costs[i]=c}
  function pop(){
   let x=h[0],v=h.pop(),c=costs.pop(),i=0;
   if(h.length){for(;;){let l=i*2+1;if(l>=h.length)break;let p=costs[l+1]<costs[l]?l+1:l;if(costs[p]>=c)break;h[i]=h[p];costs[i]=costs[p];i=p}h[i]=v;costs[i]=c}return x
  }
  push(from,0);scores[from]=0;visit[from]=t;let best=from,near=heuristic(from,target);
  while(h.length){
   const u=pop();if(end[u]===t)continue;
   end[u]=t;const x=heuristic(u,target);if(x<near){best=u;near=x}if(!x)break;
   for(let n of neighbors[u]){
    if(!ok[n]||end[n]===t)continue;
    let delta=n-u,d=Math.abs(delta),diag=d!==1&&d!==NX;
    if(diag&&(!ok[u+Math.sign(delta)*NX]||!ok[n-Math.sign(delta)*NX]))continue;
    let g=scores[u]+(diag?14:10);
    if(visit[n]===t&&scores[n]<=g)continue;
    scores[n]=g;visit[n]=t;parent[n]=u;push(n,g+heuristic(n,target)*1.002)
   }
  }
  let path=[];for(let n=best;n!==from;n=parent[n])path.push(n);return path.reverse()
 }
}
class War{
 constructor(f=0,level=1,notify=()=>{},seed=137,map=0,foe=(f+1)%3,mode=0,clear=false){
  Object.assign(this,{level,notify,seed,map,mode,clear,fields:[],shots:[],frame:0,time:0,over:-1,id:0,seal:false,people:[],mines:[],rites:[],fx:[],sides:[],flood:false,until:60,stats:[],events:[],...landscape(map)});
  // The world still advances at 5 Hz. Only battles with fractional skill
  // timings need a second dispatch point between two world ticks.
  this.splitSkills=TQBalance.splitSkills;
  this.halfAt=-1;this.skillUpdate=0;
  this.fords=this.forts;this.initNav();
  for(let m of this.ores){
   let left=Math.max(1,Math.round(m.left*val51('e.reserves')/100));
   this.mines.push({...m,n:0,left,total:left,idx:this.mines.length})
  }
  for(let s=0;s<2;s++){
   let b=s?mirror(this.start):this.start,dir=s?-1:1,side=s?foe:f;
   const p={s,tree:[],path:-1,perk:-1,steps:0,opening:side*5+(seed+s)%5,f:side,jade:val51('e.jade'),amber:val51('e.amber'),faith:val51('e.faith'),hold:0,tech:[0,0,0,0,0,0,0],moves41:{guard:0,retreat:0,flank:0,evade:0,hit:0,casts:0,combo:0},kills:0,lost:0,harvest:0,gems:0,trained:0,skillUsed:0,actions:0,beacons:[],scouted:[],nextAI:1,nextMarch:[51,31,18][level]+this.rnd()*7,waves:0,plan:Math.floor(this.rnd()*3),warning:0,lastSkill:0,stock:[35,4,52][side],stockMax:[100,5,100][side],on:false,concd:0,shrines:0,links:0,molts:0};
   this.sides.push(p);p.hq=this.add(s,4,b.x,b.y);
   for(let i=0;i<val51('e.workers');i++){let a=this.add(s,0,b.x+dir*(-117+i%4*35),b.y+dir*(i>=8?148:i>=4?108:-122));a.mine=s*10+(i>=4?1:0)}
   for(let [k,x,key] of [[1,175,'army'],[2,120,'ranged'],[6,222,'scout']]){
    const n=val51('g.'+key);
    for(let i=0;i<n;i++){
     const y=k===1&&n===2?(i?-34:34):((i%8)-(Math.min(8,n)-1)/2)*33;
     this.add(s,k,b.x+(x+Math.floor(i/8)*140)*dir,b.y+y*dir)
    }
   }
   if(side===1)for(let i=0;i<val51('g.pairs');i++)this.add(s,1,b.x+(141+Math.floor(i/10)*118)*dir,b.y+(65+Math.floor(i%10/2)*29)*(i%2?1:-1)*dir)
  }
  this.initNav();this.network();this.vision();this.spatial()
 }
 rnd(){this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;return this.seed/4294967296}
 note(s,msg,kind=''){this.notify(msg,kind,s)}
 event(msg){this.events.push([this.time,msg]);if(this.events.length>150)this.events.shift()}
 initNav(){
  this.router??=new Routes;
  this.version=(this.version||0)+1;
  this.paths=new Map;
  this.land??=[0,1].map(free=>Uint8Array.from(centers,p=>{
   if(p.x<26||p.y<30||p.x>W-26||p.y>H-30||this.ridges.some(q=>sq(p,q)<(q.r+15)**2))return 0;
   if(!this.map&&!free&&Math.abs(p.x-bank(p.y))<84&&!this.fords.some(q=>Math.abs(q.y-p.y)<(q.idx===1?96:72)))return 0;
   return 1
  }));
  this.walkable=this.land.map(m=>m.slice());
  for(let e of this.people.concat(this.blocks)){
   if(e.hp<=0||!e.structure&&e.id>0)continue;
   let r=e.r+10;
   for(let y=Math.max(0,Math.floor((e.y-r)/C));y<=Math.min(NY-1,Math.ceil((e.y+r)/C));y++)
    for(let x=Math.max(0,Math.floor((e.x-r)/C));x<=Math.min(NX-1,Math.ceil((e.x+r)/C));x++){
     let i=y*NX+x;if(sq(centers[i],e)<r*r)this.walkable[0][i]=this.walkable[1][i]=0
    }
  }
 }
 free(e){return !this.map&&this.flood&&e.f===1?1:0}
 snap(b,free=0,source){
  const v=cell(b),ok=this.walkable[free];if(ok[v])return v;
  const x=v%NX,y=v/NX|0;let best=1e20,idx=v;
  for(let r=1;r<64;r++){
   for(let j=Math.max(0,y-r);j<=Math.min(y+r,NY-1);j++)for(let i=Math.max(0,x-r);i<=Math.min(x+r,NX-1);i++){
    const n=j*NX+i;if(!ok[n]||Math.max(Math.abs(i-x),Math.abs(j-y))!==r)continue;
    let val=dist(b,centers[n])+(source?.x!=null?.82*dist(source,centers[n]):0);
    if(val<best){idx=n;best=val}
   }
   if(best<1e20)return idx
  }return idx
 }
 line(a,b,ok){
  let dx=b.x-a.x,dy=b.y-a.y,n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/10),prev=cell(a);
  for(let i=1;i<=n;i++){
   let k=cell({x:a.x+dx*i/n,y:a.y+dy*i/n});
   if(!ok[k])return false;
   let d=k-prev;if(Math.abs(d)>1&&Math.abs(d)!==NX&&(!ok[prev+Math.sign(d)*NX]||!ok[k-Math.sign(d)*NX]))return false;
   prev=k
  }return true
 }
 towards(e,b){
  if(!ground(e))return b;
  const f=this.free(e),ok=this.walkable[f],from=cell(e),to=cell(b);
  if(!ok[from])return centers[this.snap(e,f,b)];
  const goal=ok[to]?to:this.snap(b,f,e),end=ok[to]?b:centers[goal];
  if(from===goal||sq(e,end)<280**2&&this.line(e,end,ok))return end;
  let route=e.route;
  if(!route||route.f!==f||route.v!==this.version||route.dest!==goal||this.frame>route.check){
   let key=(f*L+from)*L+goal,path=this.paths.get(key);
   if(!path){
    if(this.crossing?.pass&&sq(e,end)>300**2){
     if(this.flow5?.revision!==this.version)this.flow5=new Flow5(this);
     path=this.flow5.route(this,from,goal,f)
    }
    if(!path)path=this.router.find(from,goal,ok);
    if(this.paths.size>2000)this.paths.clear();this.paths.set(key,path)
   }
   route=e.route={path,f,v:this.version,check:this.frame+140,dest:goal,i:0,next:0}
  }
  const {path}=route;
  if(!path.length)return e;
  while(route.i<path.length-1&&sq(e,centers[path[route.i]])<10**2)route.i++;
  if(this.frame>=route.next||!this.line(e,centers[path[route.i]],ok)){
   let n=Math.min(path.length-1,route.i+14);
   while(n>=route.i&&!this.line(e,centers[path[n]],ok))n--;
   if(n<route.i){e.route=null;return e}
   route.i=n;route.next=this.frame+9
  }
  return route.i===path.length-1&&this.line(e,end,ok)?end:centers[path[route.i]]
 }
 add(s,k,x,y,building=false){
  const p=this.sides[s],f=p.f;
  const [max,speed,atk,range,period,cost,sec,pop,r,w,amber,armor,sight]=kinds[f][k];
  const e={s,k,f,id:++this.id,x,y,max,speed,atk,range,period,pop:k===1&&f===1?pop/2:pop,r,w,armor,sight,hp:building?max*(val51('g.supply')/100):max,work:building?sec:0,cd:0,hit:0,swing:0,face:s?-1:1,im:icon(f,k),structure:buildType(k),q:[],orders:[],goal:null,lock:0,mode:'march',mine:-1,wait:0,carrying:0,cool:0,boost:0,exposed:0,slow:0,seen:[s===0,s===1]};
  e.trait=traits[f][k];e.dir=s?Math.PI:0;e.shield=e.trait==='aegis'?49:0;
  if(k===1&&f===1){let n=p.hatch||0;e.pair=n>>1;p.hatch=n+1}this.people.push(e);this.live5?.set(e.id,e);if(k===0)e.mine=this.pickMine(e);if(isArmy(e))p.trained++;return e
 }
 own(s,k){return this.people.filter(e=>e.s===s&&e.hp>0&&(k==null||e.k===k))}
 army(s){return this.people.filter(e=>e.s===s&&e.hp>0&&isArmy(e))}
 has(s,k){return this.people.some(e=>e.s===s&&e.k===k&&!e.work&&e.hp>0)}
 supply(s){
  let n=0,q=0,cap=val51('e.base');
  for(let e of this.people)if(e.s===s&&e.hp>0){
   n+=e.pop;if(!e.work)cap+=e.k===5?val51('e.tower'):e.k===11?val51('e.mine'):0;
   for(let a of e.q)q+=a.pop
  }return {n,q,cap:Math.min(val51('e.cap'),cap)}
 }
 pickMine(e){
  const posts=this.own(e.s).filter(a=>receivesOre(this.sides[e.s],a));
  let score=Infinity,idx=-1;
  for(let m of this.mines){
   if(m.left<=0)continue;
   let n=this.people.filter(a=>a.s===e.s&&a.mine===m.idx&&a!==e).length;
   const d=dist(m,nearest(posts,m)||e)+dist(m,e)*.1+Math.max(0,n-(m.ore?1:4)+1)*200+(m.ore?36:0);
   if(d<score){score=d;idx=m.idx}
  }return idx
 }
 sight(e){
  let t=this.sides[e.s].tech;
  return (e.sight+(e.k===6?t[3]*55:!ground(e)&&e.f===2&&t[5]?50:0)+(e.high?62:0))*(this.map===1&&this.flood&&ground(e)&&!e.structure?.7:this.map===6&&this.flood&&!e.high&&!e.structure?.6:1)
 }
 visible(s,b){return this.clear||this.sides[s].beacons.some(p=>sq(p,b)<p.r*p.r)}
 sees(s,e){return s===e.s||(!e.carrier&&(this.clear||e.seen[s]))}
 vision(){
  for(const e of this.people){e.wood=ground(e)&&!e.structure&&within(e,this.trees);e.high=ground(e)&&within(e,this.heights)}
  for(let s=0;s<2;s++){
   const p=this.sides[s];let list=p.beacons=[];
   for(const a of this.people)if(a.s===s&&a.hp>0)list.push({x:a.x,y:a.y,r:a.work?98:this.sight(a),detect:[5,6,7].includes(a.k)||a.k===18||a.k===16||a.boost>0&&a.k===2,high:a.high||!ground(a)});
   for(let z of this.fields)if(z.s===s&&z.scan)list.push({...coords(z),r:z.r,high:true,detect:z.scan===2});
   for(const a of this.fords)if(a.owner===s)list.push({...coords(a),r:270,detect:true,high:true});
   for(const a of this.rites)if(a.s===s)list.push({...coords(a),r:a.r+32,detect:true,high:true});
   if(globalThis.TQKernel?.observe?.(this,s,list))continue;
   for(const e of this.people)if(e.s!==s){
    e.seen[s]=this.clear||list.some(a=>{const d=sq(a,e);return d<a.r*a.r&&(d<87**2||e.exposed>0||((!e.wood||a.detect)&&(!e.high||a.high||d<140**2)))});
   }
  }
 }
 plan(s,k){
  let f=this.sides[s].f,[,,,,,j,sec,pop,,,a]=kinds[f][k];
  if(f===1&&k===1&&this.sides[s].tech[6]){j=Math.max(1,j-8);sec=Math.max(.05,sec-.7)}

  if(f===1&&builds.includes(k))j=Math.ceil(j*.53);
  const path=this.sides[s].path;
  if(path===0&&k===0)sec*=.75;
  if(path===0&&k===11||path===1&&k===9)j-=34;
  if(path===2&&k===10)a-=16;
  return {k,j,a,sec,pop,left:sec,eggs:f!==1?0:k===1?1:pop>=4?2:1}
 }
 cost(s,id){
  let p=this.sides[s],lv=p.tech[id],d=techCost[id],j=d[0]+lv*45,a=d[1]+lv*14,sec=d[2]+lv*5;
  return {id,j,a,sec,left:sec,pop:0}
 }
 pay(s,d){let p=this.sides[s];if(p.jade<d.j)return '灵玉还差 '+Math.ceil(d.j-p.jade);if(p.amber<d.a)return '琥珀还差 '+Math.ceil(d.a-p.amber)+'，可改派工人采集';p.jade-=d.j;p.amber-=d.a;return ''}
 checkTech(s,id){
  const pre=val51('t.'+id+'.require');
  if(pre>=0&&!this.sides[s].tech[pre])return '先研究「'+research[pre]+'」';
  const p=this.sides[s];if(!this.has(s,10))return '需要先建成'+names[p.f][10];
  if(p.tech[id]>=(id<2?3:1))return '研究已完成';
  const qs=this.own(s,10).flatMap(e=>e.q);
  if(qs.some(q=>q.id===id))return '正在研究';
  if(id>=5&&(p.tech[11-id]||qs.some(q=>q.id===11-id)))return '两条宗法只能选一条';
  return ''
 }
 network(){
  for(let s=0;s<2;s++){
   const p=this.sides[s];if(!p)continue;
   let a=this.own(s).filter(e=>e.structure&&!e.work),n=a.filter(e=>e.k===12).length;
   p.shrines=n;
   if(p.f===0){
    for(let e of a){e.powered=e.k===4;e.link=0}
    let sources=[p.hq];
    for(let parent of sources)for(let e of a)if(!e.powered&&sq(parent,e)<(parent.k===12?645:490)**2){
     e.powered=true;e.link=parent.id;if([5,11,12].includes(e.k))sources.push(e)
    }
    p.links=a.filter(e=>e.powered&&e.k!==4).length
   }
   if(p.f===1)p.stockMax=5+2*n;
   if(p.f===2)p.stockMax=100+25*n
  }
 }
 income(p){
  let s=p.s;p.jade+=DT*(val51('e.income')/15);p.concd=Math.max(0,p.concd-DT);
  if(p.f===0){
   p.jade+=DT*.24*p.links;
   if(p.shrines&&p.concd<.01)p.stock=Math.min(100,p.stock+DT*(1.45+.23*p.links))
  }else if(p.f===1){
   p.stock=Math.min(p.stockMax,p.stock+DT*(.217+.055*p.shrines+(this.flood?.07:0)))
  }else{
   p.stock=clamp(p.stock+DT*(p.on?-4.5:1.65+.45*p.shrines+(this.flood?2:0)),0,p.stockMax);
   if(p.stock<=(p.reserve||0))p.on=false
  }
 }
 invoke(s){
  let p=this.sides[s];
  if(p.f===0){
   if(!p.shrines)return '需先建造息壤坛';
   if(p.stock<45)return '息壤不足 45';
   p.stock-=45;p.concd=8;
   for(let e of this.own(s))if(e.powered&&!e.work){e.hp=Math.min(e.max,e.hp+e.max*.18);this.ring(e,paint[0],72)}
   this.note(s,'回春 · 相连建筑恢复，生产加速 32 秒','done')
  }else if(p.f===1){
   if(p.stock>p.stockMax-1)return '卵池已满';
   if(p.amber<24)return '催生需要 24 琥珀';
   p.amber-=24;p.stock=Math.min(p.stockMax,p.stock+3);this.note(s,'催生 · 获得至多三枚潮卵','done')
  }else{
   if(!p.on&&p.stock<20)return '日辉不足 20';
   p.on=!p.on;this.note(s,p.on?'燃日 · 生产与研究加速，归矿减产':'蓄日 · 采集琥珀增产','done')
  }
  return ''
 }
 need(s,k){
  let f=this.sides[s].f;
  if(!recruits.includes(k)&&!builds.includes(k))return "该兵种已离开战场";
  if(k===12&&!this.has(s,10))return '先建成'+names[f][10];
  if([3,7,8,16,17,18,19,20,21].includes(k)&&!this.has(s,10))return '先建成'+names[f][10];
  if((k===8||k===21)&&!this.sides[s].tech[4])return '先研究「破阵」';
  if(k>=18&&!this.has(s,12))return '先建成'+names[f][12];
  if(([3,7,8].includes(k)||k>=13)&&!this.has(s,9))return '先建成'+names[f][9];
  return ''
 }
 queue(s,d,producer){
  const tech=d.id!=null,p=this.sides[s],k=d.k;
  if(!tech&&!recruits.includes(k))return "不可征召";
  let err=tech?this.checkTech(s,d.id):this.need(s,k);if(err)return err;
  let valid=tech?[10]:k===0?[4,11]:k>=18?[12]:[3,7,8].includes(k)||k>=13?[9]:[4,9];
  if(!tech&&p.f===1&&k!==0)valid=[4,9,11,12];
  let a=this.own(s).filter(e=>valid.includes(e.k)&&!e.work&&e.q.length<val51(p.f===1&&!tech?'g.eggs':'g.queue'));
  let e=a.find(x=>x.id===producer)||a.sort((x,y)=>x.q.reduce((n,b)=>n+b.left,0)-y.q.reduce((n,b)=>n+b.left,0))[0];
  if(!e)return '生产队列已满';
  const u=this.supply(s);
  if(!tech&&u.n+u.q+d.pop>u.cap)return u.cap===val51('e.cap')?'人口已达上限':'人口不足，请建防御台或矿坊';
  if(!tech&&p.f===1&&p.stock<d.eggs)return '潮卵不足，可用 L 消耗 24 珀催生';
  err=this.pay(s,d);if(err)return err;
  if(!tech&&p.f===1)p.stock-=d.eggs;
  e.q.push(d);return ''
 }
 canBuild(s,b,k){
  let p=this.sides[s];if(!point(b)||!builds.includes(k))return '无效建造位置';
  let pre=this.need(s,k);if(pre)return pre;
  if(b.x<72||b.x>W-72||b.y<99||b.y>H-60||!this.walkable[0][cell(b)]||!this.map&&Math.abs(b.x-bank(b.y))<165)return '请在平地上建造';
  const allied=this.own(s).some(a=>!a.work&&ground(a)&&dist(a,b)<(a.k===4?352:a.k===12?320:235));
  const feed=p.f===0&&this.own(s).some(e=>e.powered&&[4,5,11,12].includes(e.k)&&sq(e,b)<(e.k===12?645:490)**2);
  if(!feed&&(!this.visible(s,b)||!allied))return '派地面部众到附近提供视野';
  if(this.people.some(a=>a.structure&&a.hp>0&&dist(b,a)<a.r+63)||this.mines.some(m=>dist(b,m)<78)||this.fords.some(m=>dist(b,m)<143)||this.ridges.some(m=>dist(b,m)<m.r+64)||this.blocks.some(m=>m.hp&&dist(b,m)<m.r+55))return '请避开矿脉、据点、山石或其他建筑';
  if(p.f===1&&!this.own(s,0).length)return '需要一名拾玉人化为建筑';
  if(this.own(s,k).length>=({5:9,9:5,10:2,11:6,12:3})[k])return '此类建筑已达上限';return ''
 }
 build(s,b,k){
  let msg=this.canBuild(s,b,k)||this.pay(s,this.plan(s,k));if(msg)return msg;
  let p=this.sides[s];
  if(p.f===1){
   let u=nearest(this.own(s,0),b);if(p.tree.includes('G2')){p.refill=u.mine;area(this,u,b,72,80,'潮痕')}u.hp=0;u.mine=-1;this.ring(u,paint[1]);p.molts++
  }
  this.add(s,k,b.x,b.y,true);this.initNav();this.network();
  for(let e of this.people)if(!e.structure&&ground(e)&&sq(e,b)<100**2&&!this.walkable[this.free(e)][cell(e)]){
   const pt=centers[this.snap(e,this.free(e))];Object.assign(e,pt);e.route=null
  }
  this.ring(b,paint[p.f],48);return ''
 }
 ring(b,c,r=35){this.fx.push({type:0,...coords(b),c,r,life:.52,d:.52})}
 cast(s,b){
  let p=this.sides[s];if(p.faith<val51('g.magic'))return '需要 '+val51('g.magic')+' 神力，占点可加快累积';
  if(!this.visible(s,b))return '神通只能落在己方视野内';
  p.faith-=val51('g.magic');p.skillUsed++;
  if(p.path===2&&p.perk===1){
   for(const a of this.army(s))if(!a.carrier&&sq(a,b)<=140**2){
    a.cool=Math.max(0,a.cool-4);shield(this,a,18,60)
   }
   area(this,p.hq,b,140,16,'玉契',null,{color:'#ffe8a2'})
  }
  const z={...coords(b),f:p.f,s,r:140,left:[12,10,6.8][p.f],delay:p.f===2?1.8:0};
  this.rites.push(z);
  if(p.f===1)for(let e of this.people)if(e.s!==s&&!e.structure&&dist(e,z)<=z.r)this.damage(e,37,s);
  this.note(-1,teams[p.f]+'施展「'+gods[p.f]+'」','god');this.event(teams[p.f]+' · '+gods[p.f]);this.ring(z,paint[p.f],135);return ''
 }
 order(e,o){
  if(e.wind&&(o.mode==='stop'||o.mode==='move')){e.wind=null;e.cool=1}
  if(e.channel){e.channel=0;e.bind=0}
  e.route=null;e.goal=null;e.lock=0;e.mode=o.mode;e.patrol=null;e.focus=0;e.mine=-1;e.wait=0;
  e.wall=null;
  if(o.mode==='hold'&&e.k===1)e.wall={at:this.frame+4,dir:e.dir};
  if(o.mode==='move'&&e.k===2&&e.stride>this.frame){e.glide=this.frame+9;e.stride=0;this.sides[e.s].moves41.retreat++}
  if(o.mode==='hold'||o.mode==='stop')return;
  if(!e.k&&o.mine>=0){e.mine=o.mine;return}
  e.goal=coords(o.pos);
  if(o.mode==='patrol')e.patrol=coords(e);
  if(e.atk&&o.enemy)e.lock=o.enemy
 }
 command(s,ids,b,o){
  const wanted5=new Set(ids),a=this.own(s).filter(e=>wanted5.has(e.id)&&!e.structure).sort((a,b)=>a.k-b.k||a.id-b.id);
  if(!a.length)return '请先选择部众';
  const cols=Math.ceil(Math.sqrt(a.length)),gap=[41,72,31][o.form]||41;
  const mid=a.reduce((p,e)=>xy(p.x+e.x/a.length,p.y+e.y/a.length),xy(0,0));
  let angle=Math.atan2(b.y-mid.y,b.x-mid.x),cx=Math.cos(angle),cy=Math.sin(angle);
  a.sort((u,v)=>(u.range>60)-(v.range>60)||((u.y-v.y)*cx-(u.x-v.x)*cy));
  let victim=this.people.find(e=>e.id===o.enemy&&this.sees(s,e)&&e.s!==s)||this.blocks.find(e=>e.id===o.enemy&&e.hp>0);
  if(victim&&!a.some(e=>e.atk))return "采集者无法攻击";if(victim&&!ground(victim)&&!a.some(e=>canAir(e.k)))return '这支部队无法对空，请补充巫者或飞行部众';
  let i=0;
  for(let e of a){
   let depth=((Math.ceil(a.length/cols)-1)/2-Math.floor(i/cols))*gap,side=(i%cols-(Math.min(cols,a.length-Math.floor(i/cols)*cols)-1)/2)*gap;i++;
   let pos=xy(clamp(b.x+depth*cx-side*cy,40,W-40),clamp(b.y+depth*cy+side*cx,60,H-40));
   if(ground(e)&&!this.walkable[this.free(e)][cell(pos)])pos=centers[this.snap(pos,this.free(e),e)];
   if(o.append&&e.orders.length>=10)continue;
   const obj={mode:o.mode,pos,enemy:victim&&(ground(victim)||canAir(e.k))?victim.id:undefined,mine:this.mines[o.mine]?.idx};
   if(o.append&&e.goal&&e.orders.length<10)e.orders.push(obj);else{e.orders=[];this.order(e,obj)}
  }
  return ''
 }
 execute(s,o){
  if(this.over>=0||!o)return '本局已结束';
  let p=this.sides[s],k=o.k,b=o.pos,id=o.id,err='指令无效';
  if(o.kind==='path')err=adoptPath(this,s,id);
  if(o.kind==='legacy')err=study(this,s,o.id);
  if(o.kind==='reserve'&&p.tree.includes('J3')){p.reserve=((p.reserve||0)+10)%30;err=''}
  if(o.kind==='transfer'&&p.tree.includes('G2B')){
   let qs=this.own(s).filter(a=>a.structure&&a.k!==10),a=qs.find(a=>a.id===id),b=qs.find(b=>b.k===12&&!b.work&&b!==a&&b.q.length<4);
   let i=a?.q.findIndex(q=>!q.moved);
   if(b&&i>=0&&qs.reduce((n,x)=>n+x.q.length,0)>=3){let q=a.q.splice(i,1)[0];q.moved=true;b.q.push(q);err=''}else err='需三批在孵与空闲卵池'
  }
  if(o.kind==='invoke')err=this.invoke(s);
  if(o.kind==='train'&&recruits.includes(k))err=this.queue(s,this.plan(s,k),o.producer);
  if(o.kind==='tech'&&Number.isInteger(id)&&id>=0&&id<7)err=this.queue(s,this.cost(s,id),o.producer);
  if(o.kind==='cancel'){
   let e=this.own(s).find(a=>a.id===id);
   if(e&&e.q[o.i]&&Number.isInteger(o.i)&&o.i>=0){let d=e.q.splice(o.i,1)[0];p.jade+=d.j;p.amber+=d.a;if(d.eggs)p.stock=Math.min(p.stockMax,p.stock+d.eggs);err=''}
  }
  if(o.kind==='build'&&point(b)&&builds.includes(k))err=this.build(s,b,k);
  if(o.kind==='cast'&&point(b))err=this.cast(s,b);
  if(o.kind==='rally'&&point(b)){let e=this.own(s).find(e=>e.id===id&&[4,9,11,12].includes(e.k));if(e){e.rally=coords(b);err=''}}
  if(o.kind==='skill'&&Array.isArray(o.ids))err=useD(this,s,o);
  if(o.kind==='order'&&Array.isArray(o.ids)&&point(b)&&['march','hold','stop','patrol','move'].includes(o.mode))err=this.command(s,o.ids,b,o);
  if(!err)p.actions++;return err
 }
 walk(e,b,mult,reach=9){
  if(dist(e,b)<=reach)return true;
  if(mult<=0)return false;
  let target=this.towards(e,b),dx=target.x-e.x,dy=target.y-e.y,d=Math.hypot(dx,dy);
  if(d<.1){
   e.stalled=(e.stalled||0)+1;
   if(e.stalled>65){e.stalled=0;e.route=null;if(b===e.goal)return true}
   return false
  }
  let v=Math.min(d,e.speed*mult*DT),ux=dx/d,uy=dy/d;
  let step={x:e.x+ux*v,y:e.y+uy*v},ok=this.walkable[this.free(e)];
  if(ground(e)&&ok[cell(e)]&&!ok[cell(step)]){e.route=null;return false}
  if(e.trait==="charge")e.run=(e.run||0)+v;e.stalled=0;e.x=step.x;e.y=step.y;e.walking=true;e.dir=Math.atan2(uy,ux);
  if(Math.abs(dx)>1)e.face=Math.sign(dx);return false
 }
 spatial(){
  const s=this.bins||(this.bins=new Map);
  for(const bucket of s.values())bucket.length=0;
  for(let e of this.people)if(e.hp>0){
   let id=(e.x/135|0)+40*(e.y/135|0);let b=s.get(id);if(b)b.push(e);else s.set(id,[e])
  }
 }
 separate(){
  if(globalThis.TQKernel?.solve?.(this))return;
  this.spatial();
  for(let e of this.people){
   if(e.structure||e.hp<=0)continue;
   const id=(e.x/135|0)+40*(e.y/135|0);
   for(let j of [-41,-40,-39,-1,0,1,39,40,41]){
    let bucket=this.bins.get(id+j);if(!bucket)continue;
    for(let b of bucket){
     if(b===e||ground(e)!==ground(b)||(!b.structure&&e.id>b.id))continue;
     let dx=e.x-b.x,dy=e.y-b.y,r=b.structure?b.r+e.r*.78:(b.r+e.r)*.95;
     if(Math.abs(dx)>=r||Math.abs(dy)>=r)continue;
     let d=Math.sqrt(dx*dx+dy*dy);if(d>=r)continue;
     if(!d){dx=1;dy=0;d=1}
     let force=(r-d)*(b.structure?.9:.38)/d;
     let anchored=a=>a.mode==='hold'||a.k===8&&a.boost>0;
     const push=(a,m)=>{
      let x=clamp(a.x+dx*force*m,30,W-30),y=clamp(a.y+dy*force*m,34,H-34);
      if(!ground(a)||this.walkable[this.free(a)][cell({x,y})]){a.x=x;a.y=y}
     };
     push(e,anchored(e)&&!b.structure?.12:1);
     if(!b.structure)push(b,anchored(b)?-.12:-1)
    }
   }
  }
 }
 gather(e,mult){
  const p=this.sides[e.s],m=this.mines[e.mine];
  if(!m)return;
  if(!e.carrying&&m.left<=0){e.mine=this.pickMine(e);return}
  let t=e.carrying?nearest(this.people,e,a=>a.s===e.s&&receivesOre(p,a))||p.hq:m;
  if(e.carrying){
   // Aim for the receiving edge facing this mine. Pathing toward the blocked
   // centre made crews take different detours at symmetric spawn points.
   let r=t.r+30;
   if(dist(e,t)>r){
    let norm=(r-7)/Math.max(1,dist(m,t));
    let edge=xy(t.x+(m.x-t.x)*norm,t.y+(m.y-t.y)*norm);
    if(!this.walk(e,edge,mult,6)&&dist(e,t)>r)return
   }
  }else if(!this.walk(e,t,mult,39))return;
  e.wait+=DT;
  if(e.carrying&&e.wait>=.15){
   let n=p.f===2&&p.on?Math.floor(e.carrying*.8):e.carrying;if(p.f===2&&!p.on&&e.ore)n+=2;
   if(e.store){if(n>=4&&p.stockMax-p.stock>=effect51(200)){n-=4;p.stock+=effect51(200)}e.store=false}
   if(e.ore){p.amber+=n;p.gems+=n}else{p.jade+=n;p.harvest+=n}
   if(p.path===0){
    if(t.k===11)pathStep(this,p);
    if(p.perk===0&&t.k!==4)e.sprint=this.frame+80;
    if(p.perk===1&&t.k===11){
     p.cargo=((p.cargo||0)+1)%4;
     if(!p.cargo){
      p.faith=Math.min(100,p.faith+7);
      for(const a of this.army(e.s))if(!a.carrier&&sq(a,t)<=150**2)shield(this,a,20,80);
      area(this,t,t,150,14,'玉契',null,{color:'#82f8c4'});
      this.ring(t,'#82f8c4',150)
     }
    }
   }
   this.fx.push({type:2,s:e.s,x:e.x,y:e.y-25,c:e.ore?'#ffbb57':'#a5ffe0',text:'+'+n,d:.7,life:.7});
   e.wait=0;e.carrying=0
  }else if(!e.carrying&&e.wait>=1.4+Math.max(0,m.n-(m.ore?2:5))*.91){
   e.ore=m.ore;e.carrying=Math.min(m.left,Math.max(1,Math.round(val51(m.ore?'e.ore':'e.gather')/100*(m.ore?(e.f===1?8:7)+val51("t.2.ore")*p.tech[2]:(e.f===1?15:14)+val51("t.2.bonus")*p.tech[2]))));m.left-=e.carrying;e.wait=0;
   if(!m.left)this.note(e.s,'矿脉枯竭，工人将自动转场','warn')
  }
 }
 produce(e){
  let p=this.sides[e.s];
  if(e.work>0){
   const dt=DT*(val51('g.build')/100);
   e.work=Math.max(0,e.work-dt);e.hp=Math.min(e.max,e.hp+e.max*((100-val51('g.supply'))/100)*dt/kinds[e.f][e.k][6]);
   if(!e.work){
    this.network();this.note(e.s,names[e.f][e.k]+'建成','done');this.event(teams[e.f]+' · '+names[e.f][e.k]+'建成');
    if(e.k===11){
     let m=nearest(this.mines,e,m=>m.left>0&&!m.ore);
     if(m&&dist(e,m)<260){let pool=this.own(e.s,0).filter(a=>this.mines[a.mine]&&!this.mines[a.mine].ore&&a.mine!==m.idx);for(let u of pool.slice(0,Math.min(2,Math.floor(pool.length/2))))u.mine=m.idx}
    }
   }return
  }
  if(!e.q.length)return;
  let rate=e.f===0?(e.powered?p.concd>0?1.8:1.13:.7):e.f===2?(p.on?1.87:1)*(this.flood?1.25:1):1;
  let parallel=e.f===1&&e.k!==10;
  rate*=(val51('h.'+codeOf(e)+'.rate')??100)/100;
  for(let t of parallel?e.q:[e.q[0]])t.left-=DT*rate*(val51(t.id!=null?'g.study':'g.train')/100);
  for(let q of [...e.q]){
   if(e.f===2&&q.k&&e.rally&&q.left<=rate&&!q.warn){
    let gate=nearest(this.own(e.s,12),e.rally,b=>!b.work&&dist(b,e.rally)<(p.tree.includes('J1')?val51('b.J1.bonus'):340));
    if(gate){q.warn=gate.id;area(this,e,gate,65,20,'援军')}
   }
   if(q.left>0)continue;
   e.q.splice(e.q.indexOf(q),1);
   if(p.path===2&&q.id!=null)pathStep(this,p);
   if(q.branch){p.tree.push(q.id);this.event(teams[e.f]+' · '+branches[q.id][0]);continue}
   if(q.id!=null){
    p.tech[q.id]++;let t=q.id<5?research[q.id]:doctrines[e.f][(q.id-5)*2];
    this.note(e.s,t+'研究完成','done');this.event(teams[e.f]+' · '+t+' '+p.tech[q.id]);continue
   }
   let origin=e;
   if(e.f===2&&q.k&&e.rally){
    let gate=nearest(this.people,e.rally,b=>b.s===e.s&&b.k===12&&b.hp>0&&!b.work);
    if(p.tree.includes('J1A')&&p.alt)gate=this.own(e.s,12).find(a=>a!==gate&&!a.work&&dist(a,e.rally)<val51('b.J1.bonus'))||gate;
    p.alt=!p.alt;
    if(gate&&dist(gate,e.rally)<(p.tree.includes('J1')?val51('b.J1.bonus'):340)){origin=gate;this.ring(gate,paint[2],80)}
   }
   for(let i=0;i<(q.k===1&&e.f===1?2:1);i++){
    const z=centers[this.snap(xy(origin.x+(e.s?-1:1)*(origin.r+30),origin.y+(e.s?-1:1)*(this.rnd()*90-45)))];
    let a=this.add(e.s,q.k,z.x,z.y);
    if(q.warn&&origin===e&&p.tree.includes('J1B'))a.sprint=this.frame+5*val51('b.J1B.bonus');
    if(!q.k&&p.refill!=null&&p.tree.includes('G2A')){a.mine=p.refill;p.refill=null;shield(this,a,val51('b.G2A.bonus'),60)}
    if(q.k)this.order(a,{mode:'march',pos:e.rally||xy(clamp(origin.x+(e.s?-1:1)*(origin.r+104),45,W-45),clamp(origin.y+(e.s?-1:1)*(this.rnd()*157-78),60,H-35))});
    else if(e.k===11){let m=nearest(this.mines,e,m=>m.left>0&&!m.ore&&dist(e,m)<230);if(m)a.mine=m.idx}
   }
  }
 }
 damage(a,n,s){
  if(a.hp<=0)return;
  if(a.defer>this.frame){let m=Math.min(90-(a.debt||0),n*.4);a.debt=(a.debt||0)+m;n-=m}
  if(a.ward>0){let v=Math.min(n,a.ward);a.ward-=v;n-=v}
  if(a.shield>0){let absorb=Math.min(a.shield,n);a.shield-=absorb;n-=absorb}
  a.hp=Math.max(0,a.hp-n);a.hit=.15;
  if(a.id<0){if(!a.hp){this.initNav();this.note(-1,'封石崩解，通路改变','warn');this.event('封石崩解')}return}
  let v=this.sides[a.s];
  if((a.k===4||a.k===0)&&this.time>v.warning){
    this.note(a.s,a.k===4?'本营遇袭 · 空格回防':'采集队遇袭','danger');v.warning=this.time+6
  }
  if(a.hp<=0){
   this.ring(a,'#ffcc86',a.r*2.1);this.fx.push({type:3,...coords(a),f:a.f,k:a.k,dir:a.dir,s:a.s,w:a.w,d:.9,life:.9});v.lost++;this.sides[s].kills++;
   if(a.structure){for(let q of a.q)if(q.branch){v.jade+=q.j*q.left/q.sec*.5;v.amber+=q.a*q.left/q.sec*.5}this.event(names[a.f][a.k]+'失守');this.initNav();this.network()}
   if(a.k===4&&this.over===-1)this.over=s
  }
 }
 viaPrism(e,a){
  return e.relay&&e.prism>this.frame&&a.id>0&&sq(e,e.mirror)<=150**2&&sq(e.mirror,a)<=140**2
 }
 reach(e){
  const p=this.sides[e.s];return e.range+(e.k===2?val51('t.3.bonus')*p.tech[3]:0)+(!ground(e)&&e.f===2&&p.tech[5]?38:0)+(e.k===8&&e.boost>0?53:0)+(e.high&&e.range>80?19:0)
 }
 fight(e,a,calibrated=false){
  let p=this.sides[e.s],d=dist(e,a);
  e.dir=Math.atan2(a.y-e.y,a.x-e.x);e.face=a.x>e.x?1:-1;e.cd=e.period;e.swing=.21;e.exposed=1.7;
  let damage=e.atk*(e.structure?1:1+p.tech[0]*(val51('t.0.bonus')/100));
  const via=this.viaPrism(e,a);
  if(e.k===8)damage*=d<85?.35:(a.structure||a.id<0?2.3:1);
  let t=e.trait;
  damage*=match41(e,a);
  if(e.k===2)e.stride=this.frame+7;
  if(e.k===2&&e.f===2&&via&&this.fields.some(z=>z.s===e.s&&z.tag==='划昼'&&contains(z,a))){
   damage+=14;p.moves41.combo++;this.ring(a,'#ffce64',26)
  }
  if(a.wall&&a.wall.at<=this.frame&&ground(e)&&front(a,e,.5,a.wall.dir)){
   if(e.k===6||e.k===13){damage*=.48;this.sides[a.s].moves41.guard++;if(this.drill&&a.s===0)this.drill.parries++;this.damage(e,9,a.s)}
   else if(e.k===2)damage*=.82
  }
  if(e.k===13&&ground(a)&&!a.structure&&!front(a,e,-.25,a.wall?.dir??a.dir)){damage*=1.35;p.moves41.flank++}
  if(t==='ambush'&&e.veil)damage*=2.05;
  if(t==='charge'&&e.run>=115){damage+=28;e.run=0}
  if(t==='moon'||t==='rend')a.rent=4;
  if(t==='quake'&&a.structure)damage*=2.5;
  if(t==='bomb'&&a.structure)damage*=2;
  if(t==='hunt'&&a.hp<a.max*.67)damage*=1.55;
  if(t==='beam'){e.beam=e.prey===a.id?Math.min(5,(e.beam||0)+1):0;e.prey=a.id;damage*=1+.18*e.beam}
  if(a.id>0&&!a.structure){
   if(t==='freeze'&&!(a.safe>0)){a.stun=.9;a.safe=6}
   if(t==='venom'||t==='fire'){a.dot=5;a.dotD=t==='fire'?5.5:3.9;a.dotS=e.s}
   if(t==='ebb')a.weary=3;
   if(t==='frost'||t==='moon'||t==='bite')a.slow=1.5;
   if(t==='bite'||t==='leechAir')e.hp=Math.min(e.max,e.hp+damage*.36);
   if(t==='prayer')p.stock=Math.min(p.stockMax,p.stock+2.5);
   if(a.trait==='shell'){damage-=3;if(d<87)this.damage(e,6,a.s)}
  }
  if(e.k===6&&a.k===0)damage*=1.65;
  if(!ground(e)&&a.k===0)damage*=1.15;
  if(e.k===1&&a.k===8)damage*=1.5;
  if(a.id>0){
   damage=Math.max(2,damage-Math.max(0,a.armor+(a.structure?0:this.sides[a.s].tech[1]*val51('t.1.bonus'))-(a.rent>0?3:0)));
   if(a.brace>this.frame)damage*=.65;
   if(a.anchor&&a.k===1&&a.f===2&&front(a,e,.643))damage*=.75;
   if(e.echo>this.frame){damage*=1.35;e.echo=0}
   if(!e.relay&&e.prism>this.frame&&dist(a,e.mirror)<=140){damage*=.85;e.prism=0}
   if(via){
    damage*=.85;e.prism=0;e.follow=0;
    const lens=this.fields.find(z=>z.id===e.id&&z.tag===arts[202].name);
    if(lens)lens.end=this.frame;
    this.fx.push({type:1,x:e.x,y:e.y,tx:e.mirror.x,ty:e.mirror.y,srcW:e.w,dstW:e.w,c:paint[e.f],life:.19,d:.19})
   }
   if(e.eye===a.id&&e.anchor&&viewAngle(a,e,e.anchor)>.785){damage+=25;e.eye=0}
   let turtle=(this.covers5||this.people).find(v=>v.s===a.s&&v!==a&&v.cover>this.frame&&v.pool>0&&v.hp>0&&dist(v,a)<100);
   if(turtle){let n=Math.min(turtle.pool,damage*.3);turtle.pool-=n;damage-=n;this.damage(turtle,n,e.s)}
   if(!ground(a))for(let z of this.fields)if(z.tag==='夺浪'&&z.s===e.s&&z.end>this.frame&&dist(z,a)<85){damage+=20;heal(e,20);z.tag='潮痕';break}
   if(a.guard)damage*=.78;
   if(e.k===7&&e.f===1)a.slow=1.1
  }
  this.fx.push({type:1,trait:t,kind:e.k,x:via?e.mirror.x:e.x,y:via?e.mirror.y:e.y,tx:a.x,ty:a.y,srcW:e.w,dstW:a.w||55,srcAir:!ground(e),dstAir:!ground(a),c:paint[e.f],melee:e.range<62,d:e.range<62?.15:.26,life:e.range<62?.15:.26});
  if(e.k===8&&a.id>0&&!a.structure&&d>=85&&!calibrated){
   // A locked impact point may be dodged after the attacker fires. No tracking and no immediate splash.
   area(this,e,a,42,16,'落石',null,{blast:damage,inner:a.id,color:'#ff8054'});
   return
  }
  if(e.range>=80&&a.id>0)this.shots.push({end:this.frame+5,id:a.id,n:damage,s:e.s,start:this.frame});
  else this.damage(a,damage,e.s);
  if(['arc','hydra','cleave','bomb','quake','flak','plague','dawn'].includes(t)){
   let limit=t==='arc'?1:t==='hydra'?3:7;
   let center=['quake','cleave'].includes(t)?e:a;
   for(let v of this.people){
    if(v===a||v.s===e.s||v.structure||v.hp<=0||t==='flak'&&ground(v)||!['flak','arc'].includes(t)&&!ground(v))continue;
    if(sq(v,center)>(t==='hydra'?117:t==='arc'?142:t==='cleave'||t==='quake'?95:72)**2)continue;
    if(t==='plague'){v.dot=4;v.dotD=4;v.dotS=e.s}
    else this.damage(v,t==='arc'?17:t==='hydra'?24:t==='cleave'?16:t==='flak'?12:15,e.s);
    if(t==='arc'||t==='hydra')this.fx.push({type:1,x:a.x,y:a.y,tx:v.x,ty:v.y,srcW:a.w||55,dstW:v.w||55,srcAir:!ground(a),dstAir:!ground(v),c:paint[e.f],life:.26,d:.26});
    if(!--limit)break
   }
  }
  if((e.k===3&&e.f===1)||e.k===8)for(let v of this.people)if(v!==a&&v.s!==e.s&&!v.structure&&ground(v)&&sq(a,v)<(e.k===8?58:49)**2)this.damage(v,e.k===8?(e.f===1?16:11):10,e.s)
 }
 stepUnit(e){
  if(e.hp<=0)return;
  for(let tag of ['safe','stun','dot','rent','weary'])if(e[tag]>0)e[tag]-=DT;
  if(e.dot>0){this.damage(e,e.dotD*DT,e.dotS);if(!e.hp)return}
  if(e.trait==='aegis'&&this.frame%180===0)e.shield=49;
  e.veil=e.wood&&e.exposed<=0;
  e.hit=Math.max(0,e.hit-DT);e.swing=Math.max(0,e.swing-DT);e.walking=false;
  e.exposed-=DT;e.slow-=DT;e.boost-=DT;stepCooldown(e,e.midCool?DT/2:DT);
  if(e.wind||e.channel>this.frame||e.cover>this.frame||e.carrier)return;
  if(e.structure){this.produce(e);if(e.work||!e.atk)return}
  let v=e.slow>0?.68:1,h=e.haste?1.17:1;
  if(e.stun>0)return;
  if(e.weary>0)h*=.65;
  if(e.trait==='rage')h*=1+(1-e.hp/e.max)*.95;
  if(e.trait==='ambush'&&e.wood)v*=1.29;
  if(!e.structure){
   let sealed=e.paved>this.frame;
   for(let z of this.rites)if(sq(e,z)<z.r*z.r){
    if(z.f===0&&z.s===e.s){sealed=true;e.hp=Math.min(e.max,e.hp+12*DT)}
    if(z.f===1){if(z.s===e.s){v*=1.34;h*=1.25}else v*=.65}
    if(z.f===2&&z.delay<=0&&z.s!==e.s)this.damage(e,4*DT,z.s)
   }
   let t=this.sides[e.s].tech;
   if(this.flood&&!e.structure){
    if(this.map===3&&ground(e)&&!e.high&&!sealed)v*=.65;
    if(this.map===4&&e.high)h*=1.30;
    if(this.map===5&&e.wood)e.hp=Math.min(e.max,e.hp+6*DT);
    if(this.map===7&&!ground(e))v*=1.45
   }
   if(ground(e)){
    if(e.f===1&&t[5])v*=1.17;
    if(this.flood){
     if(this.map===0&&Math.abs(e.x-bank(e.y))<135&&Math.abs(e.y-H/2)>98&&!sealed)v*=e.f===1?1.29:.48;
     if(this.map===2&&!e.wood&&!(e.f===1&&t[5]))v*=.71;
     if(e.f===2&&t[6])h*=1.35
    }
   }
   if(e.wet&&e.f===1)v*=1.12;
   if(e.glide>this.frame)v*=1.70;
   if(e.sprint>this.frame)v*=1.25;
   else if(this.sides[e.s].path===1&&e.k===6&&!e.hit)v*=1.18;
   if(e.rooted>this.frame||e.boost>0&&e.k===8)v=0;
   if(!e.k&&e.mine>=0){this.gather(e,v);return}
  }
  e.cd-=h*DT;
  let a=e.lock?(e.lock<0?this.blocks[-e.lock-1]:this.people.find(t=>t.id===e.lock)):null;
  if(a&&(a.hp<=0||a.id>0&&!this.sees(e.s,a)||!ground(a)&&!canAir(e.k)))a=null;
  if(!a&&e.lock){
   e.lock=0;
   if(e.orders.length){this.order(e,e.orders.shift());return}
  }
  if(a&&e.lock&&a.id>0)e.goal=coords(a);

  let reach=this.reach(e),stuck=e.structure||e.mode==='hold'||e.k===8&&e.boost>0;
  if(!a&&e.atk&&e.mode!=='move'){
   let best=1e6;
   if(this.fast&&!e.relay)a=this.fast.choose(this,e,reach,stuck,canAir(e.k));
   else for(const t of this.people){
    if(Math.abs(t.x-e.x)>reach+168||Math.abs(t.y-e.y)>reach+168||e.s===t.s||t.hp<=0||!this.sees(e.s,t)||!ground(t)&&!canAir(e.k))continue;
    let d=dist(e,t)-t.r;
    if(d>reach+(stuck?0:e.range>65?46:99)&&!this.viaPrism(e,t))continue;
    let score=d+(d>reach?46:0)+(t.id===e.focus?-26:0)+(t.k===0?(e.k===6?-68:12):t.structure?(e.k===8?-110:45):0)-([2,14,18].includes(e.k)&&!ground(t)?95:0);
    if(score<best){a=t;best=score}
   }
  }
  e.focus=a?.id||0;
  if(a){
   let gap=dist(e,a);
   let inRange=gap<=reach+a.r+(a.structure||a.id<0?12:1)||this.viaPrism(e,a);
   if(inRange&&reach<70&&ground(e)&&!a.structure&&a.id>0&&ground(a)&&!this.line(e,a,this.walkable[this.free(e)]))inRange=false;
   if(inRange){if(e.cd<=0&&!e.passenger&&!(e.f===0&&e.k===8&&e.boost>0&&!front(e,a,.707,e.facing)))this.fight(e,a)}
   else if(!stuck)this.walk(e,a,v)
  }else if(!stuck&&e.goal&&this.walk(e,e.goal,v,14)){
   if(e.orders.length)this.order(e,e.orders.shift());
   else if(e.patrol)[e.goal,e.patrol]=[e.patrol,e.goal];
   else{e.goal=null;e.mode='march'}
  }
 }
 auras(){
  for(let a of this.people){a.haste=false;a.guard=false;a.regen=0}
  for(let e of this.people){
   if(e.hp<=0||e.work||![3,5,11,16,20,21].includes(e.k))continue;
   if(e.trait==='medic'){
    let u;for(let v of this.people)if(v.s===e.s&&v!==e&&!v.structure&&v.hp>0&&v.hp<v.max&&sq(v,e)<178**2&&(!u||u.hp/u.max>v.hp/v.max))u=v;
    if(u)u.hp=Math.min(u.max,u.hp+2.8)
   }
   let t=this.sides[e.s].tech;
   if(e.f===1&&e.trait!=='ebb'&&e.trait!=='prayer'&&e.trait!=='dawn')continue;
   for(let u of this.people){
    if(u.s!==e.s||e===u||u.structure||u.hp<=0)continue;
    let d=sq(e,u);
    if(!e.garden&&e.f===0&&e.k===3&&u.k!==3&&d<(112+35*t[6])**2)u.regen=Math.max(u.regen,4+5*t[6]);
    if(e.f===0&&e.k===5&&d<135**2)u.regen=Math.max(u.regen,3);
    if(e.f===0&&[5,11].includes(e.k)&&t[5]&&d<157**2&&ground(u))u.guard=true;
    if((e.f===2&&e.k===3&&!(e.drum>this.frame)||e.trait==='prayer'||e.trait==='ebb')&&d<142**2)u.haste=true;
    if(e.trait==='dawn'&&d<184**2)u.regen=Math.max(u.regen,5)
   }
  }
  for(let a of this.people)if(a.regen&&a.hp>0)a.hp=Math.min(a.max,a.hp+a.regen*.2)
 }
 capture(){
  for(const a of this.fords){
   let n=[0,0];for(let e of this.people)if(!e.carrier&&isArmy(e)&&ground(e)&&sq(a,e)<115**2)n[e.s]++;
   a.contest=!!(n[0]&&n[1]);if(a.contest)continue;
   let s=n[0]?0:n[1]?1:-1;
   if(s<0){let anchor=[1,-1,0][a.owner<0?2:a.owner];a.value+=clamp(anchor-a.value,-DT*.12,DT*.12);continue}
   a.value=clamp(a.value+(s?-1:1)*DT*(PACE/val51('g.capture')),-1,1);
   let old=a.owner;
   if(Math.abs(a.value)>=1)a.owner=a.value>0?0:1;
   else if(a.owner===0&&a.value<=0||a.owner===1&&a.value>=0)a.owner=-1;
   if(old!==a.owner){
    if(a.owner>=0){if(this.sides[a.owner].path===1)pathStep(this,this.sides[a.owner]);let msg=teams[this.sides[a.owner].f]+'占领'+a.title;this.note(-1,msg,'done');this.event(msg)}
    else this.note(-1,a.title+'已失守','warn')
   }
  }
  for(const p of this.sides){
   let n=this.fords.filter(c=>c.owner===p.s).length;
   p.faith=Math.min(100,p.faith+DT*(val51('e.regen')/15+n*val51('e.ford')/15));
   p.hold=this.mode===0&&n===3?p.hold+DT:0;
   if(p.hold>=val51('g.control')/PACE&&this.over<0){this.over=p.s;this.seal=true}
  }
 }
 ai(s){
  let p=this.sides[s],l=this.level,dir=s?-1:1,u=this.supply(s),a=this.army(s),home=p.hq,clock=this.time;
  let own=this.own(s),workers=own.filter(e=>!e.k),foe=this.people.filter(e=>e.s!==s&&e.hp>0&&this.sees(s,e)),threat=foe.filter(e=>isArmy(e)&&dist(e,home)<525);
  const count=k=>own.filter(e=>e.k===k).length,local=(dx,dy)=>xy(home.x+dx*dir,home.y+dy*dir);
  let camp=this.camps[5*s+1],third=this.camps[5*s+2];
  const order=(arr,b,enemy=0,mode='march')=>{if(arr.length)this.command(s,arr.map(e=>e.id),b,{mode,enemy,form:arr.length>14?2:0})};
  const place=(k,pos)=>{if(!pos)return false;for(let [x,y] of [[0,0],[56,-75],[-73,35],[87,38],[-103,100],[0,124],[116,-124],[-85,-115]])if(!this.build(s,xy(pos.x+x*dir,pos.y+y*dir),k))return true;return false};
  if(p.f===1&&p.stock<1.25&&p.amber>70)this.invoke(s);
  if(p.f===0&&p.stock>=50&&(threat.length||a.length>=4))this.invoke(s);
  if(p.f===2){
   let busy=own.filter(e=>e.q.length);
   if(p.on&&!busy.length)this.invoke(s);
   else if(!p.on&&p.stock>=36&&(busy.length>1||busy.some(e=>e.q[0].left>=5)))this.invoke(s)
  }
  let campCount=count(11),lab=this.has(s,10);
  let needBase=!count(9)&&clock>12?9:!count(10)&&clock>27?10:u.n+u.q>u.cap-6&&count(5)<8?5:lab&&!count(12)&&clock>65?12:!count(5)&&clock>79?5:0;
  let built=false;
  if(needBase){
   let pos=({9:local(160,-145),10:local(120,169),12:local(-182,-61),5:local(...[[244,42],[-192,96],[178,254],[79,-242],[-235,-162],[232,-196],[312,160],[-240,192]][Math.min(7,count(5))])})[needBase];
   built=place(needBase,pos)
  }
  let next=clock>45&&!campCount?camp:clock>158&&campCount===1?third:null;
  if(next&&!built){
   if(place(11,next))built=true;
   else if(clock>=(p.survey||0)){
    let team=a.filter(e=>ground(e)&&!e.focus&&e.k!==8).sort((x,y)=>sq(x,next)-sq(y,next)).slice(0,2);
    if(team.length){order(team,next);for(let e of team)e.pioneer=clock+17;p.survey=clock+16}
   }
  }
  if(lab&&!this.own(s,10).some(e=>e.q.length)&&clock>=(p.nextStudy||0)){
   let path=[[2,0,1,4,5,0,3,1,0,1],[4,0,6,1,3,2,0,1,0,1],[2,3,0,1,5,4,0,1,0,1]][p.plan];
   let id=path.find(i=>!this.checkTech(s,i));
   if(id!=null&&p.jade>=this.cost(s,id).j+36&&!this.queue(s,this.cost(s,id)))p.nextStudy=clock+[28,18,11][l]
  }
  const reserve=needBase&&p.jade<this.plan(s,needBase).j+8&&a.length>5&&!threat.length;
  if(clock>=(p.recruit||0)&&(!reserve||workers.length<6)){
   const deck=[[1,2,1,6,3,2,13,1,8,2,18],[1,6,1,2,13,3,2,7,8,18],[2,1,6,13,2,7,3,1,18,8]][p.f];
   let k=deck[(p.cycle||0)%deck.length];
   if(workers.length<7+4*campCount)k=0;
   else if((p.cycle||0)%3!==0){
    const counter=counter41(foe,a);
    if(counter&&!this.need(s,counter))k=counter;
   }
   if(this.need(s,k))k=this.rnd()>.45?1:2;
   let msg=this.queue(s,this.plan(s,k));
   if(msg&&k>2&&p.jade>=84&&(p.amber<this.plan(s,k).a||a.length<6))msg=this.queue(s,this.plan(s,2));
   if(!msg){if(k)p.cycle=(p.cycle||0)+1;p.recruit=clock+(k?[7.6,4.7,3.1][l]*(p.f===2&&p.on?.88:1):p.f===1?2.1:3.3)}
  }
  if(threat.length&&clock>=(p.rescue||0)){
   order(a.filter(e=>dist(e,home)<1700||a.length<7),threat[0]);p.rescue=clock+6
  }else if(!threat.length&&clock>=p.nextMarch&&a.length){
   let options=(s?this.fords.slice().reverse():this.fords).filter(z=>z.owner!==s),group=a.filter(e=>!e.focus&&!(e.pioneer>clock));
   let b=options[(p.waves+p.plan)%options.length];
   if(this.sides[1-s].hold>0)b=nearest(options,home);
   else if(!p.waves)b=this.fords[s?2-p.plan:p.plan];
   else if(this.mode&&p.waves>=1||!b||p.waves%3===2||group.length>=19)b=this.sides[1-s].hq;
   if(group.length>=8&&l>0&&!this.sides[1-s].hold){
    let raid=group.filter(e=>[6,7,13,18,19].includes(e.k));order(raid,this.mines[(1-s)*10]);group=group.filter(e=>!raid.includes(e))
   }
   let wall=nearest(this.blocks,home,q=>q.hp>0);
   if(this.map===1&&b===this.fords[1]&&wall&&dist(wall,home)<1500&&group.length>=4){
    order(group,wall,wall.id);this.command(s,group.map(e=>e.id),b,{mode:'march',append:true})
   }else order(group,b);
   p.nextMarch=clock+[32,22,17][l]+this.rnd()*3;p.waves++
  }
  let fights=a.filter(e=>e.focus);
  if(l>0)for(const e of fights){
   const target=unitBy(this,e.focus);
   if(e.k===1&&target&&[6,13].includes(target.k)&&dist(e,target)<50&&e.mode!=='hold')this.order(e,{mode:'hold'});
   if(l===2&&e.k===2&&e.stride>this.frame&&target&&ground(target)&&dist(e,target)<90){
    this.order(e,{mode:'move',pos:polar(e,angle(target,e),55)})
   }
  }
  if(fights.length&&clock>p.lastSkill){
   // The tide faction benefits from concentrating its three ground abilities.
   // Use only a visible target, the normal UI cooldown, and at most one cast per decision.
   let used=false;
   if(p.f===1&&l>0){
    for(const k of [2,3,7]){
     const caster=fights.find(e=>e.k===k&&!e.cool&&!e.wind);
     if(!caster)continue;
     const found=foe.filter(v=>!v.structure&&ground(v)&&dist(caster,v)<arts[100+k].range&&(k!==2||onTide(this,s,v)));
     const target=nearest(found,caster);
     if(target){
      const pos=k===2?polar(target,angle(target,caster),34):coords(target);
      if(!this.execute(s,{kind:'skill',ids:[caster.id],target:target.id,pos})){used=true;break}
     }
    }
   }
   if(!used)for(let e of fights)if(!this.execute(s,{kind:'skill',ids:[e.id]}))break;
   p.lastSkill=clock+[8,3,1][l]
  }
  if(lab&&clock>58&&p.jade>180&&p.amber>50){
   let key=p.tree[0]||'WGJ'[p.f]+[1,3,2,1,3,1,2,3,3,3,3,1,2,2,1][p.opening];
   if(p.path<0){
    study(this,s,p.tree.length?key+(threat.length||foe.some(e=>!ground(e))?'A':'B'):key)
   }else{
    // Threats at the front determine the fork. A second school competes
    // with reinforcements for resources, under the same rules as a player.
    const needsAir=foe.some(e=>!ground(e));
    const fork=threat.length||needsAir?'A':'B';
    const sideline=p.tree.find(k=>k.length===2&&k!==key)||
      'WGJ'[p.f]+((+key[1]+(needsAir?1:0))%3+1);
    for(const id of [key,key+fork,sideline,sideline+(fork==='A'?'B':'A')]){
     if(!p.tree.includes(id)&&!study(this,s,id))break
    }
   }
  }
  if(p.faith>=val51('g.magic')&&clock>=(p.magic||0)){
   let center=a.find(e=>foe.filter(t=>isArmy(t)&&sq(e,t)<156**2).length>=2);
   if(center){
    let b=p.f?nearest(foe,center,t=>isArmy(t)):center;
    if(b&&!this.cast(s,b))p.magic=clock+[53,34,23][l]
   }
  }
 }
 get orderFrame(){return this.frame+(this.halfAt===this.frame ? .5 : 0)}
 skillMidpoint(){
  if(!this.splitSkills||this.over!==-1||this.halfAt===this.frame)return;
  this.halfAt=this.frame;
  for(const e of this.people){
   if(e.hp<=0)continue;
   if(e.midCool){
    stepCooldown(e,DT/2);
    if(!e.midCool)this.skillUpdate++
   }
   if(e.wind&&e.wind.end<=this.frame+.5){resolveWind(this,e);this.skillUpdate++}
  }
 }
 tick(cpu=2){
  if(this.over!==-1)return;
  this.skillMidpoint();
  this.time=++this.frame*DT;let phase=this.time%76,was=this.flood;this.flood=phase>=60;this.until=(this.flood?76:60)-phase;
  if(this.frame%1520===1000)this.note(-1,'40 秒后'+weatherNames[this.map]+'来临','warn');
  if(was!==this.flood)this.note(-1,this.flood?weatherNotes[this.map]:'天象平息','water');
  const live=this.live5=new Map();
  for(const e of this.people)live.set(e.id,e);
  stepD(this);
  this.live5=null;
  if(this.frame%4===1){this.vision();this.auras();for(let m of this.mines)m.n=this.people.filter(e=>e.mine===m.idx).length}
  for(let s=0;s<2;s++){
   let p=this.sides[s];this.income(p);
   // Old solo recordings never pick a path and retain their original opener.
   if((cpu&(1<<s))&&(cpu===3||this.sides[1-s].path>=0)){
    if(p.path<0)adoptPath(this,s,openingPaths[p.opening]);
    if(pathInfo(this,s).ready)adoptPath(this,s,3+((p.opening+p.plan)%2))
   }
   if((cpu&(1<<s))&&!p.started){
    if(this.frame%5===1)p.started=opener(this,s,p.opening)||this.time>54||p.lost>0;
    if(!p.started)continue
   }
   if((cpu&(1<<s))&&this.time>=p.nextAI){this.ai(s);p.nextAI=this.time+1.1}
  }
  for(let z of this.rites){
   z.left-=DT;
   if(z.delay>0&&(z.delay-=DT)<=0){
    this.ring(z,'#ffdc63',140);
    for(let e of this.people)if(e.s!==z.s&&!e.structure&&sq(e,z)<z.r**2)this.damage(e,39,z.s)
   }
  }
  const count=this.people.length;
  this.covers5=this.people.filter(v=>v.cover>this.frame);
  this.fast=globalThis.TQKernel?.start(this);
  for(let i=0;i<count;i++){
   const j=this.frame%2?i:count-i-1,u=this.people[j];
   this.stepUnit(u);
   if(count!==this.people.length)this.fast=null;
   if(this.fast)this.fast.move(j,u)
  }
  this.fast=null;this.covers5=null;
  this.people=this.people.filter(e=>e.hp>0);this.separate();this.capture();
  this.fx=this.fx.filter(e=>(e.life-=DT)>0);this.rites=this.rites.filter(e=>e.left>0);
  if(this.frame%200===0)this.stats.push(this.sides.map(p=>[p.harvest,p.gems,this.army(p.s).length,p.kills,p.tech.reduce((a,b)=>a+b,0),Math.ceil(p.hq.hp)]));
 }
}
if(typeof module!=='undefined')module.exports={War,Flow5,phase41,ranks41,prey41,reply41,match41,counter41,frontier,weatherNames,PACE,matchSeconds,mapPics,GAME_RATES,DEFAULT_RATE,dist,teams,names,maps,kinds,cell,DT,ground,isArmy,centers,W,H,builds,recruits,landscape,mirror,blurbs,jobs,bank,canAir,traits,skillName};

const arts={
 "0": {
  "name": "缀隙",
  "target": "友建",
  "range": 90,
  "wind": 6,
  "cd": 18,
  "text": "停采引导 12 秒，花 12 玉为完工建筑修复 90。每栋最多两人。无玉不能开工",
  "counter": "切走工人或打断。卸篓、跪地按合裂纹，玉屑沿缝回填"
 },
 "1": {
  "name": "易位",
  "target": "友地",
  "range": 125,
  "wind": 5,
  "cd": 17,
  "text": "和一名不超过 3 人口的非建筑友军交换，自己减伤 35% 持续 8 秒。若自身有脉印，消耗一枚给被救者 24 盾 12 秒",
  "counter": "预判换位后抓落点。侧身扎步，两枚相对玉扣同时闭合"
 },
 "2": {
  "name": "牵星",
  "target": "敌",
  "range": 210,
  "wind": 9,
  "cd": 15,
  "text": "对空牵引 12 秒，移速 26，施法者移动或相距超过 255 即断。对地减速 8 秒；目标若在辨迹内，再破甲 12 秒。",
  "counter": "退出半径或迫其移动。抬手、丝线绷紧，断线有回弹声"
 },
 "3": {
  "name": "甘霖移庭",
  "target": "点",
  "range": 185,
  "wind": 10,
  "cd": 21,
  "text": "把自身治疗光环移到指定区域 24 秒，范围按归元结算，本体失去光环。再按提前收回",
  "counter": "迫使部队离开。低头点地，足下玉花依次移往远端"
 },
 "6": {
  "name": "辨迹",
  "target": "向",
  "range": 285,
  "wind": 4,
  "cd": 14,
  "text": "扫过前方 65°，显出地面敌军近 12 秒残迹。8 秒内可再扫另一方向，补一道半径 90 的侦测。",
  "counter": "假撤再转向，等扫描过去。睁眼、角纹展开，脚印随年龄变淡"
 },
 "7": {
  "name": "衔风",
  "target": "友地",
  "range": 95,
  "wind": 6,
  "cd": 24,
  "text": "提起一名非工人、人口不超过 2 的友军，最多 10 秒，二段在 155 内可落地处放下。携带时无法攻击，被击落则乘员就近落地并受 20",
  "counter": "逼迫早落。双足收紧、翼频加快，地面持续显示落点"
 },
 "8": {
  "name": "镇脊",
  "target": "向",
  "range": 260,
  "wind": 18,
  "cd": 18,
  "text": "定向部署 32 秒，增程 53，仅攻击前方 90°。二段以 1.8 秒收势。近距惩罚保留",
  "counter": "从侧面近身。四足陷地、背岩逐层张开，明示内圈和扇区"
 },
 "13": {
  "name": "叩关",
  "target": "敌地",
  "range": 155,
  "wind": 6,
  "cd": 16,
  "text": "冲向第一名拦路目标并普攻，保留破甲。若命中已有破甲者，12 秒内再按后撤 90",
  "counter": "前排替脆弱目标截停。肩背先伏、尾部平衡、着地刮痕"
 },
 "14": {
  "name": "迴翎",
  "target": "向",
  "range": 245,
  "wind": 7,
  "cd": 14,
  "text": "发出宽 44 的往返翎羽，去程对空 23、回程对空 30。施法者移动可改变回程终点",
  "counter": "侧移脱离二段。手腕翻转，去程实线、回程羽尖虚线"
 },
 "15": {
  "name": "驮城",
  "target": "自",
  "range": 0,
  "wind": 8,
  "cd": 25,
  "text": "收足 16 秒，不能移动或攻击，替 100 内友军承担 30% 普攻最终伤害，累计最多 125，不能再转移",
  "counter": "换目标或后撤。甲片拢合，龟甲上逐格显示剩余分担量"
 },
 "16": {
  "name": "分药",
  "target": "友",
  "range": 165,
  "wind": 3,
  "cd": 14,
  "text": "投两份各 24 治疗，第一份立即送出，第二份 12 秒内另选目标。重复同一目标第二份减半",
  "counter": "让伤员分离。药臼敲击两次，手边留一枚可见药丸"
 },
 "17": {
  "name": "逐山",
  "target": "向",
  "range": 190,
  "wind": 13,
  "cd": 23,
  "text": "直线奔跑，在第一栋敌方建筑前停下并造成 95。若途中遇到至少两名敌人则提前停下，周围 75 造成 24",
  "counter": "以散兵截断路线。迈步震尘、重心前倾、撞停后扶膝"
 },
 "18": {
  "name": "引霆",
  "target": "敌",
  "range": 190,
  "wind": 9,
  "cd": 19,
  "text": "给首个目标标雷，8 秒内再选距首个目标 165 内的另一敌人，连线宽 35 内最多四个空地目标各受 32。无二段仅首目标受 18",
  "counter": "分离并远离连线。龙须起电、两端先出现雷结再贯穿"
 },
 "19": {
  "name": "填隙",
  "target": "点",
  "range": 160,
  "wind": 8,
  "cd": 22,
  "text": "投石修补长 130 宽 65 的已可通行地段，持续 28 秒，抵消该处天气减速且抵挡第一次敌方地面推移。不能造跨河捷径",
  "counter": "诱其过早交石。收翼悬停，数枚石片按行军方向咬合"
 },
 "20": {
  "name": "留波",
  "target": "点",
  "range": 205,
  "wind": 11,
  "cd": 24,
  "text": "放半径 90 水镜，4.8 秒后使仍在其中且无保护的敌人定身 3 秒。命中后开启原有冻结保护",
  "counter": "看涟漪离圈。水袖先环绕后收束，冻结跟随脚踝"
 },
 "21": {
  "name": "昼夜两仪",
  "target": "向",
  "range": 290,
  "wind": 20,
  "cd": 45,
  "text": "铺宽 105、持续 24 秒的明暗带。明态每秒治疗友军 2，二段切暗后改为每秒伤敌 2.5，不能切回",
  "counter": "逼它早切暗再反打。闭眼至睁眼，光沿脊柱逐节转移，地面始终留边界"
 },
 "100": {
  "name": "泥衣",
  "target": "自",
  "range": 0,
  "wind": 4,
  "cd": 20,
  "text": "暂停采集，蜕下可见空壳并向后滑 75。空壳仅吸收正在追踪本体的一次普通弹道，8 秒消失。携货保留",
  "counter": "改派近战或延后出手。壳留在水面，本体现出湿亮新皮"
 },
 "101": {
  "name": "分汊",
  "target": "点",
  "range": 135,
  "wind": 3,
  "cd": 13,
  "text": "同批存活双体分向目标左右各 45 绕行，各留 16 秒潮痕。只有一只存活则沿玩家指定偏侧突进。可再次下令中止",
  "counter": "留兵守住两翼，放过中央诱饵。鳞片交错翻动，水迹分成 Y 形"
 },
 "102": {
  "name": "倒灌",
  "target": "点",
  "range": 170,
  "wind": 9,
  "cd": 16,
  "text": "对 80 内敌地面造成 18，把踏在己方潮痕上的敌人拉向中心 42，不能跨障碍",
  "counter": "离开水迹或等它干涸。双掌向内翻，水纹先外扩后回卷"
 },
 "103": {
  "name": "画潮",
  "target": "向",
  "range": 220,
  "wind": 10,
  "cd": 19,
  "text": "按拖动方向吐出长 220、宽 62 潮痕，前沿造成 28，拖动决定起止朝向。每目标限一次",
  "counter": "横向离开弧线。躯体逐节扭转，水头按弧扫过"
 },
 "106": {
  "name": "歧踪",
  "target": "点",
  "range": 210,
  "wind": 3,
  "cd": 21,
  "text": "派出幻尾侦察 20 秒，可再改一次方向。它会引走首个射程内、未锁敌的远程兵一次普攻；侦测者识破幻尾。",
  "counter": "带侦察兵前行或提前点选真身集火"
 },
 "107": {
  "name": "回音",
  "target": "敌",
  "range": 155,
  "wind": 5,
  "cd": 18,
  "text": "钉一枚声印，12 秒后仅在落印时位置回响，周围 88 内敌方空地部众减速 35% 共 8 秒",
  "counter": "记住施印点并绕开。喉部鼓动，音波留在原地"
 },
 "108": {
  "name": "九曲",
  "target": "向",
  "range": 255,
  "wind": 16,
  "cd": 22,
  "text": "扎根 24 秒，射程 +45，朝初始方向展开三股错时吐息，每股宽 46、间隔 2 秒、伤害 25。重叠命中后续减半，二段收回",
  "counter": "在两股交错处抢时间。三组头颈错峰前探，地面显示出手顺序"
 },
 "113": {
  "name": "藏声",
  "target": "点",
  "range": 160,
  "wind": 6,
  "cd": 18,
  "text": "在连通的同一林带中滑向另一点，若全程未出林，落点保留 6 秒伏击资格，攻击即消耗。侦测或受击破除",
  "counter": "先扫林缘。羽毛贴伏，枝叶沿真实路径抖动"
 },
 "114": {
  "name": "夺浪",
  "target": "敌空",
  "range": 195,
  "wind": 8,
  "cd": 16,
  "text": "在目标投影下方设 85 大小的追猎区 16 秒。区域内首次成功对空普攻额外偷取 20 生命并留下潮痕",
  "counter": "飞离区域，逼其空放。背鳍竖起、潮环追至投影后停住"
 },
 "115": {
  "name": "逆鳞",
  "target": "自",
  "range": 0,
  "wind": 2,
  "cd": 24,
  "text": "12 秒内把所受伤害的 40% 暂存，最多 90。期满分 16 秒偿还。二段提前结算并换 8 秒移速 +25%。不能借此免死",
  "counter": "等暂存结束再逼战。背部鳞片依欠血量逐片发白"
 },
 "116": {
  "name": "孵瘴",
  "target": "敌地",
  "range": 175,
  "wind": 8,
  "cd": 17,
  "text": "引爆目标身上己方剧毒的剩余伤害，清除此毒。若目标站在潮痕上，在 80 内留下 12 秒可侦测毒雾，每秒 1.25",
  "counter": "离潮或治疗抵消。腹囊缩紧，气泡自下而上破裂"
 },
 "117": {
  "name": "系岸",
  "target": "敌地",
  "range": 105,
  "wind": 7,
  "cd": 20,
  "text": "缠住不超过 3 人口目标，双方最多 5.6 秒不能移动，巴蛇不普攻，每秒吸 3.75。可主动松开，受控即断",
  "counter": "用队友打断。蛇尾先固定，身体绕目标弯曲，头部仍朝对方"
 },
 "118": {
  "name": "掠影",
  "target": "敌",
  "range": 185,
  "wind": 5,
  "cd": 19,
  "text": "俯冲造成 24 并穿至目标身后 70。若目标在 8 秒内倒下，可再按回到起点。死亡或失去落点不得返回",
  "counter": "给残血目标护盾，守住撤退点。掠过处压低水面，回航留反向风痕"
 },
 "119": {
  "name": "迁疫",
  "target": "点",
  "range": 180,
  "wind": 11,
  "cd": 24,
  "text": "移走 100 内最多三个敌方地面单位身上的己方疫毒，在目标点重新凝成 16 秒、范围 90 的疫区，每层每秒 1。未取到毒则不施放",
  "counter": "主动分散带毒者。背囊变暗，三道毒素汇入地面斑块"
 },
 "120": {
  "name": "逆流渡",
  "target": "向",
  "range": 215,
  "wind": 12,
  "cd": 23,
  "text": "沿己方潮痕反向推送最多 5 名友方地面部众 115，优先框中同队。不会越过阻挡或搬运部署单位",
  "counter": "逼正面离开水道。河纹依次翻白，乘流单位有落地缓冲"
 },
 "121": {
  "name": "九声",
  "target": "点",
  "range": 240,
  "wind": 17,
  "cd": 46,
  "text": "三轮各三次落点，轮间隔 3.2 秒。二段引导下一轮中心，九处半径 48，每次 29，每轮每人至多吃两次",
  "counter": "看亮起的头颈反向移动，眩晕可断后续轮。每轮三首吸气、俯冲、收颈"
 },
 "200": {
  "name": "储光",
  "target": "自",
  "range": 0,
  "wind": 8,
  "cd": 20,
  "text": "下一趟交货主动少交 4 份换 6 日辉。携货不足或储量空间不足时保留正常交货，不扣货。每人限一趟待生效",
  "counter": "打断归矿，观察经济是否转向爆发。把发光碎屑封进肩背小轮"
 },
 "201": {
  "name": "折曜",
  "target": "向",
  "range": 120,
  "wind": 4,
  "cd": 16,
  "text": "留影向前踏进，12 秒内二段返回。停在前方时，朝向正面 100° 的普攻伤害降低 25%",
  "counter": "绕侧或守住原位。前肩下沉，太阳纹在起点保持跪姿"
 },
 "202": {
  "name": "折光",
  "target": "点",
  "range": 150,
  "wind": 8,
  "cd": 16,
  "text": "布一道棱镜 16 秒。下一发普攻可经镜折转到镜旁 140 内已识别目标，伤害 85%。射出前可移镜一次。",
  "counter": "退出镜面可达范围。掌心转镜，先显示两段路径"
 },
 "203": {
  "name": "鼓阳",
  "target": "自",
  "range": 0,
  "wind": 11,
  "cd": 22,
  "text": "收起原攻速光环 20 秒，改为前方 120°、长 160 扇区内友军首次普攻可再打一次 35% 伤害，最多 6 人。再按锁定朝向",
  "counter": "从背面逼迫转头。胸腔吸气，鬃毛随吐息扩散"
 },
 "206": {
  "name": "借影",
  "target": "点",
  "range": 175,
  "wind": 3,
  "cd": 17,
  "text": "抵达点位后留下一枚 16 秒斑影，二段换回。仅抵达时做一次半径 125 的侦测，影子本身没有持续视野",
  "counter": "卡住返影或设伏。贴地疾跑，斑点在落地瞬间亮成环"
 },
 "207": {
  "name": "划昼",
  "target": "向",
  "range": 240,
  "wind": 7,
  "cd": 21,
  "text": "横掠并照亮宽 65 的航迹 12 秒，不反隐。掠过敌人时每个目标受 14，最多 6 人。飞行段无法普攻",
  "counter": "防空预放在终点。翼尖展开两道连续亮线，尾迹逐段熄灭"
 },
 "208": {
  "name": "校晷",
  "target": "点",
  "range": 285,
  "wind": 22,
  "cd": 20,
  "text": "标出半径 65 的落区，5 秒后命中最近的地面目标。标定期间可修正一次，最多移动 45。完成后自动收起",
  "counter": "近身压制或迫使修正。前足固定，背部晷盘旋至刻度后落光"
 },
 "213": {
  "name": "日驰",
  "target": "向",
  "range": 155,
  "wind": 5,
  "cd": 15,
  "text": "首段突进 95，8 秒内可改向再冲 60；行程累积冲势。研习借道且落在友军近影旁时，二段可改为返影。",
  "counter": "以窄口或前排阻挡。前肢刨地、侧倾转弯、急停甩尾"
 },
 "214": {
  "name": "列宿",
  "target": "敌空",
  "range": 205,
  "wind": 8,
  "cd": 17,
  "text": "把目标 12 秒内的航线每 2 秒标一点。再按使最近三个点各爆开半径 48 的对空光团，单次 20，单目标最多两次",
  "counter": "换航线并拉开空军。手指依次划出星位，触发时逆序点亮"
 },
 "215": {
  "name": "分晖",
  "target": "友",
  "range": 130,
  "wind": 5,
  "cd": 18,
  "text": "将身上现有护盾最多 35 转给友军 16 秒，未耗尽的部分返还，原盾上限 49。空盾不能施放",
  "counter": "等盾转移再转火。甲缝剥离出护片，返还沿原路径飞回"
 },
 "216": {
  "name": "拨时",
  "target": "友",
  "range": 145,
  "wind": 9,
  "cd": 26,
  "text": "为非神将、非工人的一名友军缩短当前 D 冷却 16 秒，同目标 48 秒内只接收一次。禁止对同类、持续施法者或未冷却单位使用",
  "counter": "识别被拨时者并留第二次规避。小日轮逆转四格"
 },
 "217": {
  "name": "断拍",
  "target": "向",
  "range": 105,
  "wind": 9,
  "cd": 19,
  "text": "首段扇面击退 32，伤害 20。6 秒内再按朝新方向追击 60，造成 24。保留二段可先骗出撤退",
  "counter": "贴其转身慢侧。胸腹面纹先收紧，左右脚依二段交替踏地"
 },
 "218": {
  "name": "双瞳",
  "target": "敌空",
  "range": 215,
  "wind": 5,
  "cd": 20,
  "text": "以自身和日影形成视差，12 秒内若二者到敌机夹角超过 45°，下一次普攻附 25。影子不攻击、不提供视野",
  "counter": "向两点连线外侧拉远，消除夹角。双眼逐个亮起，满足角度才合鸣"
 },
 "219": {
  "name": "走火",
  "target": "点",
  "range": 180,
  "wind": 12,
  "cd": 23,
  "text": "画长 180 宽 42 的火径，持续 16 秒，每秒 2。二段可提前熄灭，将剩余区域压向终点形成一次 18 伤害，范围 58",
  "counter": "看火尾朝向绕过终点。单足掠地，火星从接触点向前传播"
 },
 "220": {
  "name": "月缺",
  "target": "点",
  "range": 200,
  "wind": 13,
  "cd": 24,
  "text": "生成持续 16 秒的半径 95 月盘。仅外环 60–95 对敌人施加移速 −30% 和护甲 −2。二段将内外作用区对换一次",
  "counter": "移入空心或退出大圈。圆盘有明确缺口与内外两种纹理"
 },
 "221": {
  "name": "日食",
  "target": "向",
  "range": 300,
  "wind": 23,
  "cd": 48,
  "text": "地面站定引导 12 秒，扇形可每秒转向 7.5°，中心宽 48 光束每 1 秒造成 8。自身断普攻，原连击清零，提前取消可移动",
  "counter": "从背侧近身或打断。三足依次钉地，胸前先黑蚀再透出金线，光束不遮血条"
 }
};
// Every recruit has a tactical prompt. Follow-up text is only offered while
// the simulated unit has a real follow window (not merely on cooldown).
const techniques={
 0:['受袭时先撤回交货。把两名工人派到受伤的防御台旁同时修复。'],
 1:['把残血灵巫换到身后。先站在地脉连线上，易位可以送盾。'],
 2:['白泽先用辨迹照亮敌阵，牵星对被照出的地面目标再破甲。'],
 3:['把治疗区送到前排，再折回照顾身后伤兵。','收回治疗区'],
 6:['先扫渡口，再反向扫林带。灵巫可以借侦测破甲。','转向追迹'],
 7:['把友军从合围里提走，越过窄口再落地。','指定落点'],
 8:['面向据点展开；绕侧敌人切入内圈前收势或转向。','收势或耗印转向'],
 13:['白泽辨迹、灵巫牵星破甲。陆吾命中后可再按撤出。','后撤 90'],
 14:['瞄准敌机来向。羽刃飞出后横移，让回程扫到另一翼。'],
 15:['挡在背靠矿坊的友军旁，集火停止后再回收护甲。','消耗分担量回血'],
 16:['先救最危险的友军，第二份留给受击后的玄甲卫。','投出余药'],
 17:['沿敌方建筑侧面突进，避开两人的拦截。'],
 18:['先给后排标雷，再选前排，让雷光穿过人群。','选另一名导体'],
 19:['把石带铺在撤离路线，抵抗天象减速与敌方推移。'],
 20:['把水镜放在敌人退路，给夸父留下突进窗口。'],
 21:['沿交战线治疗前排，等敌人压上后切换为伤害。','明转暗'],
 100:['接近矿坊时留意追踪弹道。投射物飞来后脱壳保货。'],
 101:['让双体绕到两翼，赤巫再把踏潮的敌人拉回中间。','循潮返程'],
 102:['等赤虬画潮，在敌阵一侧倒灌，把他们拽离前卫。'],
 103:['沿路口画潮，赤巫在潮上倒灌，把目标拉入相柳的吐息。'],
 106:['幻尾先探草木，改向消耗远程敌军的第一击。','改引幻尾'],
 107:['预判退路落印，用赤巫把目标拉回声印。'],
 108:['瞄准交叉路口。发现侧面有人逼近就收势转移。','收回吐息'],
 113:['先用幻尾引开敌方侦察，再沿林带突入矿区。'],
 114:['把追猎区钉在敌机下方，接一次对空普攻偷血。'],
 115:['残血时用逆鳞撑过爆发，等友军掩护时提前结算撤离。','提前结算并疾行'],
 116:['普攻挂上剧毒，趁目标踩着潮痕引爆，留下瘴区。'],
 117:['在九声、回音的落点缠住敌人，遇到增援就松开。','松开缠绕'],
 118:['扑向即将倒下的目标，击破后及时返回。','击破后返航'],
 119:['先让疫毒扩散，再将毒层搬到敌军必经处。'],
 120:['面朝敌军施法，把潮痕上的友军送向身后。'],
 121:['等赤巫把人拉拢后出手，再移动后续落点追击。','转移落点'],
 200:['日辉将尽时储光，再启燃日加速第二轮生产。'],
 201:['向敌方后排突进，吸引火力后趁日影仍在返回。','返回日影'],
 202:['让金乌先划昼，再经镜折射，命中光路上的目标额外增加 14 基础伤害。','转移棱镜'],
 203:['对准友军即将穿过的扇区，锁向后可侧移。','锁定朝向'],
 206:['先借影到林缘，再走入矿区侦察。被追击时折返。','返回斑影'],
 207:['照亮敌人后，让曦使经镜命中光路上的目标。'],
 208:['先封退路，敌人转向时微调落区，让前排拖住目标。','修正落区'],
 213:['第一段避开正面，第二段折向脆弱目标，冲够 115 强化下一击。','折向再冲或返影'],
 214:['锁定移动的空军，等最近三处星位交叠再引爆。','引爆最近星位'],
 215:['把盾先借给折曜突进的日卫，在护盾重生前掩护他。'],
 216:['等同伴战技进入冷却再拨时。每个目标 48 秒内只生效一次。'],
 217:['先把人推入火径，再折向追上或切过前排。','转向追击'],
 218:['先留影，再从侧面绕过敌机，拉开夹角补强普攻。','放弃增伤返航'],
 219:['沿撤军路线布火，敌人快到终点时提前引爆。','火径收向终点'],
 220:['用外环卡住敌人；对方进入内圈后切换月相。','翻转内外环'],
 221:['用月缺和断拍留人，照射聚集的敌军。被绕后时及时收起。','停止引导']
};
for(const [id,[combo,again]] of Object.entries(techniques))Object.assign(arts[id],{combo,again});
// Combat abilities use the visible match clock. Former 52–96 second lockouts
// prevented a second decision during most skirmishes. Never overlap a recast window.
const activeSeconds41={0:24,1:16,2:14,6:12,13:15,3:26,7:22,8:36,18:22};
for(const f of [0,1,2])for(const k of recruits){
 const a=arts[f*100+k];
 a.cd=(k===2&&f===2?18:k===6&&f!==0?22:activeSeconds41[k])/PACE;
 a.wind=Math.max(1,Math.round(a.wind*.56))
}
Object.assign(arts[113],{text:'平地可跃 85，同一林带内可远跃并进入伏击。被侦测或攻击则显形。',combo:'穿林绕开前卫，从背后切入射手或攻城部队。'});
Object.assign(arts[107],{text:'钉住原地，4.8 秒后半径 88 内减速 8 秒，潮痕上的敌军额外受 18 伤害。',counter:'离开声印，别留在潮痕上。'});
const openingPaths=Object.freeze([0,1,2,2,1,1,0,1,2,2,2,0,1,1,2]);
const openings=[
['地脉双矿','P b5 u0 b11 u0 b9 u1 u2'],
['陆吾探后','b9 u6 u13 u13 u0 b5 u2'],
['归元续战','b10 b9 u0 u3 t6 u2'],
['负岳破关','b10 b9 t4 u0 b5 u8 u1'],
['云鹤巡天','b9 b10 u7 u6 u7 t3 u2'],
['群卵压渡','b9 u0 u1 u1 u1 u0 b5 u1 u2'],
['近潮繁育','P u0 b11 u0 b10 u0 b12 u0 u1'],
['林隐夺矿','b9 u0 u6 u13 u13 b10 t5 u0'],
['赤虬蚀地','b9 u0 b10 u0 u3 u2 u1'],
['飞廉收割','b9 u0 b10 u0 b12 u0 u7 u18'],
['燃日抢研','b10 b9 L t4 u0 u8 u1'],
['双矿蓄光','P u0 b11 u0 b10 t2 u0 b9'],
['逐日截空','b10 b9 u7 b12 t5 u18 u0'],
['驳群夺隙','b9 u6 u13 u13 u0 b5 u1'],
['日晷前移','P b9 b10 u0 b12 R u2 u13']
];
function opener(g,s,i){const p=g.sides[s],h=p.hq,near=g.camps[5*s+1],d=s?-1:1; let steps=openings[i][1].split(' '),j=0,buf=[],last='',marks=[];
 let issue=o=>{last=g.execute(s,o);return !last};
 function step(token){
  const k=+token.slice(1);
  if(token==='P')return issue({kind:'order',mode:'move',ids:g.army(s).filter(ground).slice(0,2).map(u=>u.id),pos:{x:near.x,y:near.y},form:0});
  if(token==='L')return issue({kind:'invoke'});
  if(token==='R'){let a=g.own(s,9)[0],b=g.own(s,12)[0];if(!a||!b||a.work||b.work)return false;return issue({kind:'rally',id:a.id,pos:{x:b.x+d*90,y:b.y}})}
  if(token[0]==='u')return issue({kind:'train',k,producer:i===14?g.own(s,9)[0]?.id:undefined});
  if(token[0]==='t')return issue({kind:'tech',id:k});
  if(token[0]==='b'){
   let [x,y]={5:[200,42],9:[160,-145],10:[120,169],12:[-182,-61],11:[0,0]}[k],a=(k===11||i===14&&k===12)?near:h;
   if(i===14&&k===12){x=0;y=0}
   for(let [dx,dy] of [[0,0],[56,-75],[-73,35],[87,38],[-103,100],[0,124],[116,-124],[-85,-115],[20,70],[45,-50],[-50,-40],[35,55]]){
    let pos={x:a.x+d*(x+dx),y:a.y+d*(y+dy)};
    if(issue({kind:'build',k,pos})){marks.push([k,pos.x,pos.y]);return true}
   }
  }
  return false
 }
 j=p.cursor||0;while(j<steps.length&&step(steps[j]))j++;p.cursor=j;return j===steps.length}
// One civic commitment per player. The follow-up is earned by play, not a timer.
// IDs 0..2 select the route, 3/4 commit to one of its two exclusive rewards.
const paths=[
 {name:'凿井',desc:'矿坊少用 34 玉，工人训练时间缩短 25%。',goal:'向矿坊交货 8 趟',total:8,choices:[
  {name:'行商',desc:'防御台也能收矿。交货给矿坊或防御台的工人疾行 16 秒。'},
  {name:'泉涌',desc:'每向矿坊交货 4 趟，得 7 神力，周围 150 内友军获 20 点盾，持续 16 秒。'}]},
 {name:'先登',desc:'兵营少用 34 玉，斥候脱离受击时移速提高 18%。',goal:'占领一座据点',total:1,choices:[
  {name:'接力',desc:'两种兵在相距 180 内先后施放战技，间隔不超过 12 秒，各减 8 秒冷却并疾行 8 秒。'},
  {name:'望烽',desc:'在高地、林带或己方据点施放战技，留下 24 秒烽火，侦破伏兵并削弱敌甲。'}]},
 {name:'问天',desc:'研究所少用 16 珀，基础传承少耗 8 秒。',goal:'完成 2 次研究或传承',total:2,choices:[
  {name:'并修',desc:'辅修无需矿坊，主修与辅修可各进阶一次。同一条传承仍需二选一。'},
  {name:'天赐',desc:'施展神通时，范围内友军战技冷却缩短 16 秒，并获 18 点盾，持续 12 秒。'}]}
];
function pathInfo(g,s){
 const p=g.sides[s],total=paths[p.path]?.total||0;
 const progress=Math.min(total,p.steps||0);
 return {progress,total,ready:total>0&&progress>=total&&p.perk===-1}
}
function pathStep(g,p){
 const path=paths[p.path];
 if(path&&p.steps<path.total&&++p.steps===path.total)
  g.note(p.s,path.name+' · 已达成'+path.goal+'，可选择进阶','done')
}
function adoptPath(g,s,id){
 const p=g.sides[s];
 if(!Number.isInteger(id)||id<0||id>4)return '无效的路线';
 if(id<3){
  if(p.path!==-1)return '开局路线已定';
  p.path=id;
  if(id===1&&g.fords.some(a=>a.owner===s))pathStep(g,p);
 }else{
  if(p.path<0)return '先选开局路线';
  if(p.perk!==-1)return '进阶已定';
  if(!pathInfo(g,s).ready)return '尚需'+paths[p.path].goal;
  p.perk=id-3
 }
 const item=id<3?paths[id]:paths[p.path].choices[p.perk];
 g.event(teams[p.f]+' · '+item.name);
 g.note(s,item.name+' · '+item.desc,'done');
 return ''
}
function receivesOre(p,a){
 return a.hp>0&&!a.work&&(a.k===4||a.k===11||a.k===5&&p.path===0&&p.perk===0)
}
function pathCast(g,e){
 const p=g.sides[e.s],t=g.frame;
 if(p.path!==1||p.perk<0||!e.k)return;
 if(p.perk===0){
  const prev=unitBy(g,p.relay);
  if(prev&&prev.k!==e.k&&!prev.carrier&&prev.lastD+60>=t&&sq(prev,e)<=180**2){
   for(let a of [prev,e]){
    a.cool=Math.max(0,a.cool-2);a.sprint=Math.max(a.sprint||0,t+40);
    g.ring(a,'#ffdb8a',26)
   }
   area(g,e,e,11,16,'疾风',prev,{color:'#ffd582'});
   p.relay=0
  }else p.relay=e.id
 }else if(e.high||e.wood||g.fords.some(a=>a.owner===e.s&&sq(a,e)<115**2)){
  area(g,e,e,125,120,'望烽',null,{scan:2,color:'#eeb469'})
 }
}
const branches={
 W1:['织土','脉带拓宽至 54，印记延至 24 秒'],W1A:['并蒂','断线后保留印源 20 秒'],W1B:['搬山','负岳二段耗印旋转 45°'],
 W2:['泽被','麒麟移庭的治疗半径增加 25'],W2A:['收露','麒麟收庭时给区域内友军 18 盾，持续 8 秒'],W2B:['续命','换位留 12 秒治疗池'],
 W3:['照野','辨迹额外追溯 8 秒'],W3A:['天隙','引霆可用有印友军导电'],W3B:['归巢','云鹤带走乘员时给 25 盾，持续 16 秒'],
 G1:['分潮','潮痕延长 8 秒'],G1A:['回汐','分汊后 8 秒可返程'],G1B:['奔流','分汊的鳞爪得到 18 盾，持续 8 秒'],
 G2:['蜕生','化建留潮 16 秒'],G2A:['留蜕','下一工人回原矿，得盾 15'],G2B:['借卵','三批并孵时可迁一批至卵池'],
 G3:['蚀野','赤虬画潮伤害从 28 提至 36'],G3A:['伏泽','藏声落地留潮'],G3B:['卷涡','赤巫对潮痕上的敌人拉动上限由 42 提至 72'],
 J1:['迁日','日晷出口距离增至 385'],J1A:['双晷','交替从两个合法出口增援'],J1B:['余烬','预告失效回营时获得 12 秒加速'],
 J2:['游光','日卫与文豹返影延长 4 秒'],J2A:['借道','驳冲刺后可折返己方近影'],J2B:['返照','重明鸟可放弃加伤返航'],
 J3:['司时','可切换燃日保留量'],J3A:['午正','校正超过 45 时耗 10 辉增至 75，延迟 1 秒'],J3B:['薄暮','金乌划昼伤害从 14 提至 23']
};
function study(g,s,id,preview=false){
 let p=g.sides[s],t=p.tree,adv=id?.length===3,aux=!adv&&!!t.length;
 let j,a,sec,pre=-1;
 if(typeof id==='string'&&Object.hasOwn(branches,id)){
  const read=k=>val51('b.'+id+'.'+k);
  [j,a,sec]=(aux?['altJade','altAmber','altTime']:['jade','amber','time']).map(read);
  sec/=PACE;pre=read('require')
 }
 const dual=p.path===2&&p.perk===0;
 if(p.path===2&&!adv)sec=Math.max(.05,sec-2);
 const q={id,branch:true,j,a,sec,left:sec,pop:0};
 let labs=g.own(s,10).filter(e=>!e.work).sort((a,b)=>a.q.length-b.q.length);
 let err=typeof id!=='string'||!Object.hasOwn(branches,id)||id[0]!=='WGJ'[p.f]?'传承无效':pre>=0&&!p.tech[pre]?'先研究「'+research[pre]+'」':!labs.length?'需要研究所':t.includes(id)?'已完成':
 labs.some(e=>e.q.some(o=>o.branch&&o.id.length===id.length))?'同层在研':
 adv?(!(dual?t.includes(id.slice(0,2)):t[0]===id.slice(0,2))?'需要对应主修':t.some(x=>x.length===3&&(!dual||x.slice(0,2)===id.slice(0,2)))?'进阶互斥':!g.has(s,12)?'需要族建':''):
 aux?(t.filter(x=>x.length===2).length>=2?'辅修已满':!dual&&!g.has(s,11)?'需要矿坊':''):'';
 if(preview)return {...q,err};
 if(err)return err;if(labs[0].q.length>=val51('g.queue'))return '队列已满';err=g.pay(s,q);if(!err)labs[0].q.push(q);return err
}
const codeOf=e=>100*e.f+e.k,unitBy=(g,id)=>{if(!id)return;const e=g.live5?g.live5.get(id):g.people.find(x=>x.id===id);return e?.hp>0?e:undefined},angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x),
 polar=(a,d,r)=>xy(clamp(a.x+r*Math.cos(d),1,W-1),clamp(a.y+r*Math.sin(d),1,H-1)),
 front=(a,b,cos,d=a.dir)=>Math.cos(angle(a,b)-d)>=cos,
 viewAngle=(a,b,c)=>Math.acos(Math.cos(angle(a,b)-angle(a,c))),
 heal=(a,n)=>{if(a?.hp>0)a.hp=Math.min(a.max,a.hp+n)};
function segment(p,a,b){let k=clamp(((p.x-a.x)*(b.x-a.x)+(p.y-a.y)*(b.y-a.y))/(sq(a,b)||1),0,1);return Math.hypot(p.x-a.x-(b.x-a.x)*k,p.y-a.y-(b.y-a.y)*k)}
function slide(g,e,b){
 let src=coords(e),q=src,n=Math.ceil(dist(e,b)/6);
 for(let i=1;i<=n;i++){let p=xy(src.x+(b.x-src.x)*i/n,src.y+(b.y-src.y)*i/n);if(ground(e)&&!g.line(q,p,g.walkable[g.free(e)]))break;q=p}
 Object.assign(e,q);e.route=null;return q
}
function area(g,e,a,r,n,tag,b=null,extra={}){
 let z={...coords(a),s:e.s,r,tag,b:b&&coords(b),end:g.frame+n,from:g.frame,id:e.id,...extra};
 if(tag==='潮痕'){if(g.sides[e.s].tree.includes('G1'))z.end+=5*val51('b.G1.bonus');let q=g.fields.filter(u=>u.s===e.s&&u.tag===tag);if(q.length>=12)g.fields.splice(g.fields.indexOf(q[0]),1);z.color='#60e4ff'}
 g.fields.push(z);return z
}
function shield(g,e,n,t){e.ward=Math.min(e.max*.35,(e.ward||0)+n);e.wardEnd=g.frame+t}
function legal(g,e,q){
 let {target,range}=arts[codeOf(e)],a=unitBy(g,q.id),p=g.sides[e.s],k=codeOf(e);
 if(q.auto&&k===2)target='敌空';
 if(k===116&&p.tree.includes('G3'))range+=20;
 if(e.hp<=0||e.carrier||e.stun>0||e.channel>g.frame||e.rooted>g.frame)return false;
 if(target==='点'&&(!point(q.pos)||!g.visible(e.s,q.pos)||dist(e,q.pos)>range))return false;
 if(/^[友敌]/.test(target)){
 if(!a||a===e||a.carrier||!g.sees(e.s,a)||(a.s===e.s)!==target.startsWith('友')||dist(e,a)>range||!!a.structure!==(target==='友建')||target.endsWith('地')&&!ground(a)||target.endsWith('空')&&ground(a))return false;
 if(k===0&&(a.work||p.jade<12||a.hp>=a.max||g.people.filter(u=>u.channel>g.frame&&u.bind===a.id).length>=2))return false;
 if(k===1&&(a.pop>3||a.k===8&&a.boost>0||a.wind||a.channel>g.frame||a.shift===g.frame||!g.line(e,a,g.walkable[0])))return false;
 if(k===7&&(!a.k||a.pop>2||a.k===8&&a.boost>0||a.wind||a.channel>g.frame))return false;
 if(k===117&&a.pop>3||k===116&&(!(a.dot>0)||a.dotS!==e.s||a.dotD!==3.9))return false;
 if(k===216&&(!a.k||[16,21].includes(a.k)||a.channel>g.frame||a.cool<=0||a.reset>g.frame))return false
 }
 if(k===113&&(!g.line(e,q.pos,g.walkable[0])||dist(e,q.pos)>effect51(113)&&!g.trees.some(a=>sq(e,a)<a.r**2&&sq(q.pos,a)<a.r**2)))return false;
 if(k===119&&!g.people.some(u=>ground(u)&&u.s!==e.s&&u.dot>0&&u.dotS===e.s&&dist(e,u)<=100))return false;
 if(k===215&&!e.shield||k===200&&e.store)return false;
 return true
}
// Report a usable correction without revealing units hidden by fog.
function explainD(g,e,o){
 const k=codeOf(e),d=arts[k],p=g.sides[e.s];
 if(e.stun>0||e.carrier||e.rooted>g.frame)return '受控中，暂时无法施放';
 if(e.wind||e.channel>g.frame)return '正在施法，可先按 S 停止';
 if(e.cool>0)return '还需冷却 '+matchSeconds(e.cool).toFixed(1)+' 秒';
 const range=d.range+(k===116&&p.tree.includes('G3')?20:0);
 if(d.target==='点'){
  if(!point(o.pos))return '请在地图内选择落点';
  if(dist(e,o.pos)>range)return '落点过远，请靠近至 '+range+' 以内';
  if(!g.visible(e.s,o.pos))return '需要落点视野'
 }
 if(/^[友敌]/.test(d.target)){
  const a=unitBy(g,o.target);
  const labels={友建:'受损的己方建筑',友地:'己方地面部众',友:'其他友军',敌:'敌方部众',敌地:'敌方地面部众',敌空:'敌方空中部众'};
  if(!a||a===e||a.carrier||!g.sees(e.s,a)||!!a.structure!==(d.target==='友建')||
    (a.s===e.s)!==d.target.startsWith('友')||d.target.endsWith('地')&&!ground(a)||d.target.endsWith('空')&&ground(a))
   return '请选中'+labels[d.target];
  if(dist(e,a)>range)return '目标过远，请靠近至 '+range+' 以内'
 }
 return ({
  0:p.jade<12?'修复需要 12 玉':'仅可修复受损的已完工建筑，每栋至多两人',
  1:'双方间需有通路，目标最多 3 人口，不能正在施法或部署',
  7:'请选择不超过 2 人口的地面战士',
  113:'平地 85 内，远距需要同一片可通行的林地',
  116:'先普攻给地面目标施加剧毒',
  117:'目标不能超过 3 人口',
  119:'靠近带有己方毒素的地面敌人至 100 以内',
  200:'等待下一趟交货结算储光',
  215:'护盾耗尽，等待重新生成',
  216:'选择冷却中的其他兵种，同伴 48 秒内只能拨时一次'
 })[k]||'当前无法施放'
}
function useD(g,s,o){
 let group=g.own(s).filter(e=>!e.structure&&o.ids.includes(e.id));
 if(point(o.pos))group.sort((a,b)=>sq(a,o.pos)-sq(b,o.pos)||a.id-b.id);
 for(let e of group){
 let k=codeOf(e),d=arts[k],b=o.pos,id=o.target;
 // Legacy replays contain auto-targeted orders with no pointer position.
 // Explicit orders and games with an opening path use the new timing.
 const auto=b===undefined&&!g.sides.some(p=>p.path>=0);
 if(e.follow>g.frame&&!(e.stun>0)&&!e.carrier){
  if(o.pos!==undefined&&!point(o.pos))return '二段位置无效';
  return second(g,e,o)
 }
 if(e.cool>0||e.wind)continue;
 if(b===undefined){
 let ally=d.target.startsWith('友'),t=nearest(g.people,e,u=>u!==e&&u.hp>0&&g.sees(s,u)&&(u.s===s)===ally&&!u.structure&&(!d.target.endsWith('空')||!ground(u))&&(!d.target.endsWith('地')||ground(u)));
 id=t?.id;b=t?polar(e,angle(e,t),Math.min(d.range,dist(e,t))):polar(e,e.dir,d.range)
 }
 if(!point(b))continue;
 let q={pos:coords(b),id,name:d.name,end:(e.k?g.orderFrame:g.frame)+d.wind,auto};
 if(!legal(g,e,q))continue;
 e.wind=q;e.wall=null;if(d.target!=="自")e.dir=angle(e,b);return ''
 }
 const caster=group.find(a=>!a.wind&&!(a.cool>0))||group[0];
 return caster?arts[codeOf(caster)].name+' · '+explainD(g,caster,o):'请先选中己方部众'
}
function drop(g,e,b,hurt=false){
 let a=unitBy(g,e.passenger);if(a){a.carrier=0;Object.assign(a,centers[g.snap(b)]);a.route=null;if(hurt)g.damage(a,20,1-e.s)}
 e.passenger=0;e.follow=0
}
function second(g,e,o){
 let k=codeOf(e),p=g.sides[e.s],a=unitBy(g,o.target),b=o.pos,t=g.frame,z=g.fields.find(z=>z.id===e.id&&z.end>t&&z.tag===arts[k].name),bad='二段目标或位置无效';
 if(!point(b))b=coords(e);
 switch(k){
 case 3:if(p.tree.includes('W2A')&&e.garden)for(let ally of g.own(e.s))if(!ally.structure&&dist(ally,e.garden)<=effect51(3)+35*p.tech[6]+val51('b.W2.bonus'))shield(g,ally,val51('b.W2A.bonus'),40);e.garden=0;break;
 case 6:{
  let u=polar(e,angle(e,b),195);
  area(g,e,u,90,40,arts[k].name,null,{scan:2});
  e.dir=angle(e,b);break
 }
 case 106:
  if(!z?.ghost||!g.visible(e.s,b)||dist(e,b)>210)return bad;
  z.ghost=coords(b);break;
 case 202:
  if(!z||!(e.prism>t)||!g.visible(e.s,b)||dist(e,b)>effect51(202))return bad;
  e.mirror=coords(b);Object.assign(z,e.mirror);break;
 case 213:
  if(e.anchor){
   if(!g.line(e,e.anchor,g.walkable[0]))return bad;
   Object.assign(e,e.anchor);e.anchor=null;e.route=null
  }else{
   const x=coords(e);e.dir=angle(e,b);slide(g,e,polar(e,e.dir,60));e.run=(e.run||0)+dist(e,x)
  }
  break;
 case 7:if(dist(e,b)>effect51(7)||!g.walkable[0][cell(b)])return bad;drop(g,e,b);break;
 case 8:if(e.mark>t&&p.tree.includes('W1B')){e.facing+=Math.PI/4;e.mark=0;e.noMark=t+160}else e.boost=.45;break;
 case 13:slide(g,e,polar(e,e.dir,-effect51(13)));break;
 case 15:heal(e,e.pool*.25);e.cover=0;break;
 case 16:if(!a||a===e||a.carrier||a.structure||a.s!==e.s||dist(e,a)>165)return bad;heal(a,a.id===e.bind?12:24);break;
 case 18:{let first=unitBy(g,e.bind);if(!first||!g.sees(e.s,first)||!a||a===first||a.structure||!g.sees(e.s,a)||dist(first,a)>165||a.s===e.s&&!(p.tree.includes('W3A')&&a.mark>t))return bad;
 for(let u of g.people.filter(u=>u.s!==e.s&&!u.structure&&segment(u,first,a)<17.5).slice(0,4))g.damage(u,effect51(18),e.s);area(g,e,first,17,8,'雷',a);break}
 case 21:if(z){z.heal=0;z.harm=10}break;
 case 108:e.boost=0;break;
 case 115:e.defer=t;e.sprint=t+40;break;
 case 117:e.channel=0;break;
 case 121:if(!z||dist(e,b)>240||!g.visible(e.s,b))return bad;Object.assign(z,coords(b));break;
 case 118:if(unitBy(g,e.bind))return bad;
 case 101:case 201:case 206:case 218:
 if(!e.anchor||ground(e)&&!g.line(e,e.anchor,g.walkable[g.free(e)]))return bad;Object.assign(e,e.anchor);e.route=null;e.anchor=null;e.eye=0;break;
 case 203:e.fixed=e.dir;break;
 case 208:if(!z||!(e.channel>t)||!g.visible(e.s,b))return bad;if(dist(z,b)>45){if(!p.tree.includes('J3A')||dist(z,b)>75||p.stock<10)return bad;p.stock-=10;z.end+=5;e.channel+=5}Object.assign(z,coords(b));break;
 case 214:{let count={};for(let h of e.track.slice(-3))for(let u of g.people)if(u.s!==e.s&&!ground(u)&&dist(h,u)<48&&(count[u.id]||0)<2){g.damage(u,20,e.s);count[u.id]=(count[u.id]||0)+1;g.ring(h,paint[2],48)}break}
 case 217:slide(g,e,polar(e,angle(e,b),60));for(let u of g.people)if(u.s!==e.s&&ground(u)&&!u.structure&&dist(u,e)<65)g.damage(u,24,e.s);break;
 case 219:if(z){z.end=t;for(let u of g.people)if(u.s!==e.s&&!u.structure&&ground(u)&&dist(u,z.b)<58)g.damage(u,18,e.s)}break;
 case 220:if(z){if(o.extra&&p.tree.includes('J3B')&&p.stock>=10){p.stock-=10;z.flip=t+20}else z.flip=t}break;
 case 221:if(z)z.end=t;e.channel=t;break;
 }
 e.follow=0;g.ring(e,paint[e.f]);return ''
}
function resolveWind(g,e){
 const q=e.wind;e.wind=null;
 if(e.stun>0){e.cool=1;return}
 if(legal(g,e,q))commit(g,e,q);
 else g.note(e.s,'战技中断 · 目标已失效','warn')
}
function stepCooldown(e,elapsed){
 e.cool-=elapsed;
 if(e.cool<.00001){e.cool=0;if(e.midCool)e.midCool=false}
}
function startCooldown(g,e,d){
 // An integer-frame commit is followed by stepUnit in the very same tick.
 const mid=g.halfAt===g.frame;
 e.midCool=mid||Math.round(d.cd*PACE*10)%2===1;
 e.cool=d.cd+(mid?0:e.midCool?DT/2:DT)
}
function commit(g,e,q){
 let k=codeOf(e),d=arts[k],a=unitBy(g,q.id),b=coords(q.pos),s=e.s,p=g.sides[s],t=g.frame,x=coords(e),dir=angle(e,b),end=polar(e,dir,d.range),has=id=>p.tree.includes(id);
 let foes=g.people.filter(u=>u.s!==s&&u.hp>0&&!u.structure&&!u.carrier),land=foes.filter(ground),
 hit=(u,n)=>g.damage(u,n,s),field=(b,r,n,more={},to=null)=>area(g,e,b,r,n,d.name,to,more),
 tide=(a,b,r=28,n=120)=>area(g,e,a,r,n,'潮痕',b),again=n=>e.follow=t+n,
 back=(u,n)=>{u.anchor=coords(u);u.follow=t+n};
 p.moves41.casts++;startCooldown(g,e,d);e.swing=.24;e.commits=(e.commits||0)+1;e.lastD=t;if(d.target!=="自")e.dir=dir;
 if(e.k===2)e.boost=3;
 if(e.k===6)e.glide=t+12;
 g.ring(e,paint[e.f],46);g.event(names[e.f][e.k]+' · '+d.name);pathCast(g,e);
 switch(k){
 case 0:p.jade-=12;e.channel=t+60;e.bind=a.id;break;
 case 1:{let saved=e.mark>t;Object.assign(e,coords(a));Object.assign(a,x);a.shift=e.shift=t;a.route=e.route=null;e.brace=t+Math.round(effect51(1)*5);if(saved){shield(g,a,24,60);e.mark=0;e.noMark=t+160}if(has('W2B'))field(x,65,60,{heal:6});g.ring(a,paint[0]);break}
 case 2:
  if(ground(a)){
   a.slow=Math.max(effect51(2)/PACE,a.slow||0);
   if(g.fields.some(z=>z.tag===arts[6].name&&z.s===s&&contains(z,a))){a.rent=Math.max(3,a.rent||0);p.moves41.combo++}
   field(a,15,12,{},x)
  }else{e.tether=t+60;e.bind=a.id;e.origin=x}
  break;
 case 3:e.garden=b;again(120);field(b,effect51(3)+35*p.tech[6]+(has('W2')?val51('b.W2.bonus'):0),120,{heal:4+5*p.tech[6]});break;
 case 6:if(!q.auto)again(40);for(let j=-2;j<=2;j++)field(polar(e,dir+j*.21,Math.min(d.range,198)),effect51(6),40,{scan:2});
 for(let u of land)for(let h of u.history||[])if(t-h.t<=(has('W3')?5*val51('b.W3.bonus'):60)&&dist(e,h)<d.range&&front(e,h,.843,dir))area(g,e,h,6,45,'',{x:h.x,y:h.y},{private:true});break;
 case 7:e.passenger=a.id;a.carrier=e.id;if(has('W3B'))shield(g,a,val51('b.W3B.bonus'),80);again(50);break;
 case 8:e.boost=effect51(8)/PACE;e.facing=dir;again(Math.round(effect51(8)*5));break;
 case 13:{let u=land.filter(v=>segment(v,e,a)<v.r+10).sort((l,r)=>sq(l,e)-sq(r,e))[0]||a;slide(g,e,polar(u,angle(u,e),25));if(dist(e,u)<55){if(u.rent>0)again(60);g.fight(e,u)}break}
 case 14:for(let u of foes)if(!ground(u)&&segment(u,x,end)<22)hit(u,23);field(x,22,13,{},end);break;
 case 15:e.cover=t+80;e.pool=125;if(has('W2A'))again(80);break;
 case 16:heal(a,24);again(has('W2')?120:60);e.bind=a.id;break;
 case 17:{let near=land.filter(u=>segment(u,x,end)<32).sort((a,b)=>sq(a,x)-sq(b,x));slide(g,e,near[1]||end);let tower=nearest(g.people,e,u=>u.s!==s&&u.structure&&dist(e,u)<u.r+39);if(tower)hit(tower,95);else for(let u of land)if(dist(u,e)<75)hit(u,24);break}
 case 18:e.bind=a.id;again(40);break;
 case 19:field(polar(b,dir,-65),32,140,{give:has('W3B')},polar(b,dir,65));break;
 case 20:field(b,90,24);break;
 case 21:field(e,52,120,{heal:8},end);again(120);break;
 case 100:e.shell=t;field(e,15,40);slide(g,e,polar(e,e.dir,-effect51(100)));break;
 case 101:{let mate=g.own(s,1).find(u=>u!==e&&u.pair===e.pair&&!u.wind&&!u.cool&&!u.carrier&&!(u.stun>0)&&dist(u,e)<120);
 for(let u of mate?[e,mate]:[e]){let src=coords(u);if(has('G1A'))back(u,40);if(has('G1B'))shield(g,u,val51('b.G1B.bonus'),40);slide(g,u,mate?polar(b,dir+Math.PI/2,u===e?45:-45):b);startCooldown(g,u,d);tide(src,u,effect51(101),80)}break}
 case 102:for(let u of land)if(dist(b,u)<=80){hit(u,effect51(102));if(onTide(g,s,u)&&!(u.paved>t)){
  const start=coords(u);slide(g,u,polar(u,angle(u,b),Math.min(has('G3B')?val51('b.G3B.bonus'):42,dist(u,b))));
  if(dist(start,u)>1)p.moves41.combo++;if(g.drill&&e.s===0)g.drill.pulled+=dist(start,u)
 }}field(b,80,10);break;
 case 103:{let h={...e};slide(g,h,end);tide(x,h,31);for(let u of land)if(segment(u,x,h)<31)hit(u,has('G3')?val51('b.G3.bonus'):effect51(103));break}
 case 106:if(q.auto)field(e,17,100,{ghost:b});else{field(e,effect51(106),100,{ghost:b,scan:1});again(100)}break;
 case 107:field(a,88,24);break;
 case 108:e.boost=6;again(120);for(let i=-1;i<=1;i++)field(x,effect51(108),11+i*10,{},polar(e,dir+i*.26,d.range));break;
 case 113:slide(g,e,b);e.exposed=-1.5;if(has('G3A'))tide(x,e,45);break;
 case 114:field(a,85,80);break;
 case 115:e.defer=t+60;e.debt=0;again(60);break;
 case 116:hit(a,a.dot*a.dotD);a.dot=0;if(onTide(g,s,a))field(a,80,60,{harm:5});break;
 case 117:e.channel=t+28;e.bind=a.id;again(28);break;
 case 118:back(e,40);e.bind=a.id;hit(a,effect51(118));slide(g,e,polar(a,dir,70));break;
 case 119:{let list=land.filter(u=>u.dot>0&&u.dotS===s&&dist(e,u)<=100).slice(0,3);for(let u of list)u.dot=0;field(b,90,has('G3B')?60:80,has('G3B')?{scan:2}:{harm:4*list.length});break}
 case 120:for(let u of g.own(s).filter(u=>u!==e&&!u.structure&&ground(u)&&!u.carrier&&!(u.boost>0)&&dist(e,u)<215&&onTide(g,s,u)).slice(0,has('G1B')?6:5)){slide(g,u,polar(u,dir,-115));if(has('G1B'))tide(u,u,60)}break;
 case 121:field(b,87,33);again(32);break;
 case 200:e.store=true;break;
 case 201:back(e,Math.round(effect51(201)*5)+(has('J2')?val51('b.J2.bonus')*5:0));slide(g,e,end);break;
 case 202:e.prism=t+80;e.mirror=b;e.relay=!q.auto;field(b,16,80);if(!q.auto)again(80);break;
 case 203:e.drum=t+100;e.fixed=null;e.chorus=[];again(100);
 if(q.auto){
  for(let u of g.own(s).filter(u=>u!==e&&!u.structure&&front(e,u,.5)&&dist(e,u)<effect51(203)).slice(0,6))u.echo=t+100;
  e.chorus=null
 }break;
 case 206:slide(g,e,b);back(e,80+(has('J2')?val51('b.J2.bonus')*5:0));field(e,effect51(206),5,{scan:2});break;
 case 207:slide(g,e,end);field(x,32,60,{},end);for(let i=0;i<6;i++)area(g,e,polar(x,dir,20+i*40),33,60,'',null,{scan:1});for(let u of foes.filter(u=>segment(u,x,end)<32.5).slice(0,6))hit(u,has('J3B')?val51('b.J3B.bonus'):effect51(207));break;
 case 208:e.channel=t+25;again(25);field(b,effect51(208),25);break;
 case 213:if(!q.auto)again(40);slide(g,e,q.auto?end:polar(e,dir,Math.min(d.range,effect51(213))));e.run=(e.run||0)+dist(e,x);if(has('J2A')){let v=g.own(s).find(u=>u.anchor&&dist(u.anchor,e)<75);if(v){e.anchor=coords(v.anchor);again(40)}}break;
 case 214:e.bind=a.id;e.track=[coords(a)];again(60);break;
 case 215:{let n=Math.min(35,e.shield);e.shield-=n;shield(g,a,n,80);e.loan={id:a.id,n,end:t+80};break}
 case 216:a.cool=Math.max(0,a.cool-4);a.reset=t+240;break;
 case 217:for(let u of land)if(dist(e,u)<=105&&front(e,u,.5)){hit(u,20);if(!(u.paved>t))slide(g,u,polar(u,angle(e,u),32))}again(30);break;
 case 218:e.eye=a.id;e.anchor=x;e.anchorEnd=t+Math.round(effect51(218)*5);if(has('J2B'))again(Math.round(effect51(218)*5));break;
 case 219:field(x,21,80,{harm:8},end);again(80);break;
 case 220:field(b,95,80);again(80);break;
 case 221:e.channel=t+60;e.beam=0;field(x,24,60,{},end);again(60);break
 }
}
function contains(z,u){return z.b?segment(u,z,z.b)<=z.r:sq(u,z)<=z.r*z.r}
function onTide(g,s,u){return g.fields.some(z=>z.s===s&&z.tag==='潮痕'&&contains(z,u))||!g.map&&g.flood&&Math.abs(u.x-bank(u.y))<84}
function stepD(g){
 let t=g.frame;
 const sources5=t%4===1?g.people.filter(a=>a.structure):null;
 for(let e of g.people){
 let k=codeOf(e),p=g.sides[e.s],has=id=>p.tree.includes(id);
 if(e.hp<=0)continue;
 if(e.structure){
 if(!e.f){if(e.powered)e.pulse=t+(has('W1A')?100:0)}
 continue}
 if(t%10===0&&ground(e)){e.history??=[];e.history.push({...coords(e),t});if(e.history.length>11)e.history.shift()}
 if(e.carrier){let u=unitBy(g,e.carrier);if(!u){e.carrier=0;Object.assign(e,centers[g.snap(e)]);g.damage(e,20,1-e.s)}else Object.assign(e,coords(u))}
 if(e.wind&&(e.stun>0||t>=e.wind.end))resolveWind(g,e);
 if(e.stun>0)e.channel=0;
 if((k===208||k===221||k===117)&&e.follow&&!(e.channel>t))e.follow=0;
 let a=unitBy(g,e.bind);
 if(e.channel>t){
 if(k===0){if(!a||dist(e,a)>arts[0].range)e.channel=0;else heal(a,effect51(0))}
 if(k===117&&a){a.rooted=t+2;g.damage(a,.75,e.s);heal(e,.75)}
 }
 if(e.tether>t&&a){if(dist(e,a)>255||dist(e,e.origin)>2)e.tether=0;else slide(g,a,polar(a,angle(a,e),1.3))}
 if(k===115&&e.debt>0&&t>=e.defer){let n=e.debt/Math.max(1,e.defer+80-t);e.debt-=n;g.damage(e,n,1-e.s)}
 if(e.loan&&t>=e.loan.end){let u=unitBy(g,e.loan.id);if(u){let n=Math.min(u.ward||0,e.loan.n);e.shield=Math.min(49,e.shield+n);u.ward-=n}e.loan=null}
 if(k===203&&e.drum>t&&e.chorus?.length<6){
  for(const u of g.people){
   if(e.chorus.length===6)break;
   if(u.s!==e.s||u===e||u.carrier||u.hp<=0||!isArmy(u)||e.chorus.includes(u.id))continue;
   if(sq(e,u)<effect51(203)**2&&front(e,u,.5,e.fixed??e.dir)){u.echo=e.drum;e.chorus.push(u.id)}
  }
 }
 if(k===214&&e.follow>t&&t%10===0&&a&&g.sees(e.s,a))e.track.push(coords(a));
 if(e.follow&&e.follow<=t){if(k===18&&a)g.damage(a,18,e.s);if(e.passenger)drop(g,e,e);e.follow=0;e.anchor=null;e.garden=null}
 if(k===218&&e.anchorEnd<=t)e.anchor=null;
 if(e.wardEnd<t)e.ward=0;
 if(t%4===1&&ground(e)){
 if(e.f===1)e.wet=onTide(g,e.s,e);
 if(!e.f&&!(e.noMark>t)&&sources5.some(b=>b.structure&&b.s===e.s&&(b.powered||b.pulse>t)&&(dist(b,e)<75||b.link&&segment(e,b,unitBy(g,b.link)||b)<(has('W1')?val51('b.W1.bonus'):42))))e.mark=t+(has('W1')?120:80)
 }
 }
 for(let z of g.fields){
 let caster=unitBy(g,z.id),age=t-z.from,last=z.end===t;
 if(z.tag==='落石'){
  if(last){
   const intended=unitBy(g,z.inner);
   if(intended&&!intended.carrier)g.sides[intended.s].moves41[contains(z,intended)?'hit':'evade']++;
   for(const u of g.people)if(u.s!==z.s&&u.hp>0&&!u.structure&&!u.carrier&&ground(u)&&contains(z,u)){
    if(u.id===z.inner&&u.shell>=z.from){u.shell=-1;continue}
    g.damage(u,z.blast*(u.id===z.inner?1:.48),z.s)
   }
   g.ring(z,'#ffac6a',42)
  }
  continue
 }
 if(z.ghost){
  let h=polar(z,angle(z,z.ghost),Math.min(4,dist(z,z.ghost)));Object.assign(z,h);
  // A phantom redirects one uncommitted basic shot, but detector vision defeats it.
  let enemy=1-z.s;
  if(z.scan&&g.visible(enemy,z)&&!g.sides[enemy].beacons.some(b=>b.detect&&sq(z,b)<b.r*b.r)){
   let bait=nearest(g.people,z,u=>u.s===enemy&&u.range>=80&&u.hp>0&&!u.structure&&!u.focus&&!u.lock&&!u.wind&&!u.carrier&&u.mode!=='move'&&!(u.stun>0)&&!(u.channel>t)&&u.cd<=0&&sq(z,u)<g.reach(u)**2);
   if(bait){
    bait.cd=bait.period;bait.swing=.21;bait.dir=angle(bait,z);z.end=t;
    if(caster)caster.follow=0;
    g.fx.push({type:1,x:bait.x,y:bait.y,tx:z.x,ty:z.y,srcW:bait.w,dstW:34,srcAir:!ground(bait),c:paint[bait.f],life:.26,d:.26});
    g.ring(z,'#a8e7ef');continue
   }
  }
 }
 if((z.tag==='甘霖移庭'&&!caster?.garden)||(['日食','九声','校晷','九曲'].includes(z.tag)&&(!caster||caster.stun>0||(z.tag==='日食'||z.tag==='校晷')&&!(caster.channel>=t)||z.tag==='九曲'&&caster.boost<=0))){z.end=t;continue}
 if(z.tag==='迴翎'&&last&&caster)Object.assign(z,coords(caster));
 if(z.tag==='校晷'&&last&&caster){let u=nearest(g.people,z,u=>u.s!==z.s&&u.hp>0&&ground(u)&&dist(u,z)<z.r);if(u)g.fight(caster,u,true)}
 if(z.tag==='望烽'&&age%4===0){
  for(let u of g.people)if(u.hp>0&&!u.structure&&u.s!==z.s&&!u.carrier&&contains(z,u))u.rent=Math.max(u.rent||0,.25)
 }
 if(!z.harm&&!z.heal&&!['填隙','月缺','日食','九声'].includes(z.tag)&&!last)continue;
 for(let u of g.people){
 if(!u.hp||u.structure||u.carrier||!contains(z,u))continue;
 if(u.s===z.s){if(z.heal&&u!==caster)heal(u,z.heal*DT);if(z.tag==='填隙'){u.paved=t+2;if(z.give)u.mark=t+80}continue}
 let hit=n=>g.damage(u,n,z.s);
 if(z.tag==='回音'&&last){u.slow=2;if(onTide(g,z.s,u))hit(effect51(107))}
 if(!ground(u)){if(z.tag==='迴翎'&&last)hit(30);continue}
 if(z.harm&&age>0)hit(z.harm*DT);
 if(z.tag==='留波'&&last&&!(u.safe>0)){u.stun=.75;u.safe=6}
 if(z.tag==='九曲'&&last){hit(u.breath===z.from?12.5:25);u.breath=z.from}
 if(z.tag==='九声'&&age%16===0){let n=0;for(let i=0;i<3;i++)if(dist(u,polar(z,i*TAU/3+age*.11,35))<48)n++;hit(Math.min(2,n)*29)}
 if(z.tag==='月缺'&&(dist(z,u)<60)===(z.flip<=t)){u.slow=.11;u.rent=.11}
 if(z.tag==='日食'&&age%5===0&&age<60)hit(8)
 }
 }
 g.fields=g.fields.filter(z=>z.end>t);
 for(let q of g.shots)if(q.end===t){let u=unitBy(g,q.id);if(u){if(u.shell>=q.start)u.shell=-1;else g.damage(u,q.n,q.s)}}
 g.shots=g.shots.filter(q=>q.end>t)
}
if(typeof module!=='undefined')Object.assign(module.exports,{paths,pathInfo,openingPaths,arts,branches,openings,study,opener,stepD,codeOf});

// Rulebook 51. Values crossing the API are sparse numeric overrides in display
// units. The authoritative simulation and editor share one whitelist and clock.
const TQBalance=(()=>{
 const fields=Object.create(null),base=Object.create(null),changes=new Map();
 let applied={},current={id:0,values:{}};
 function field(key,label,v,min,max,step=1,set=null,options=null){
  base[key]=+v.toFixed(5);
  fields[key]={label,min,max,step,options};
  if(set)changes.set(key,set)
 }
 const stats=[
  ['hp','生命值',0,1,5000],['attack','攻击力',2,0,800],['armor','护甲',11,0,150],
  ['speed','移动速度',1,1,450],['period','攻击间隔 · 秒',4,.2,40,.01,PACE],['range','攻击距离',3,0,500],
  ['sight','视野',12,40,900],['jade','灵玉 / 批',5,1,3000],['amber','琥珀 / 批',10,0,3000],
  ['time','训练时间 · 秒',6,.2,600,.1,PACE],['pop','人口 / 批',7,1,20]
 ];
 const effects={
  0:['每步修复',1.5],1:['减伤持续 · 秒',8],2:['地面减速 · 秒',8],3:['治疗半径',112],6:['侦测半径',85],7:['投放距离',155],8:['架设持续 · 秒',32],13:['撤步距离',90],18:['二段雷击伤害',32],
  100:['撤步距离',75],101:['潮痕宽度半径',28],102:['冲击伤害',18],103:['画潮伤害',28],106:['幻影侦测半径',80],107:['潮痕伤害',18],108:['波纹半径',23],113:['平地跳跃距离',85],118:['突袭伤害',24],
  200:['转化日辉',6],201:['返影窗口 · 秒',12],202:['二段移动距离',150],203:['战鼓作用距离',160],206:['侦测半径',125],207:['划昼伤害',14],208:['打击半径',65],213:['冲刺距离',95],218:['标记持续 · 秒',12]
 };
 for(let f=0;f<3;f++)for(const k of recruits){
  const id=f*100+k,u=kinds[f][k],d=arts[id];
  if(id===100){u[5]=29;u[6]=2.8}
  for(let [key,label,i,min,max,step=1,factor=1] of stats){
   if(id===101&&key==='pop')step=2;
   field('u.'+id+'.'+key,label,u[i]*factor,id===101&&key==='pop'?2:min,max,step,x=>u[i]=x/factor)
  }
  for(const enemy of recruits.slice(1)){
   const mod=matchBase51({f,k,trait:traits[f][k]},{id:99,k:enemy});
   field('m.'+id+'.'+enemy,ranks41[enemy],mod,.1,5,.01)
  }
  field('s.'+id+'.cd','冷却 · 秒',d.cd*PACE,.2,360,k ? .1 : .2,x=>d.cd=x/PACE);
  field('s.'+id+'.wind','前摇 · 秒',d.wind*.2,k ? .1 : .2,12,k ? .1 : .2,x=>d.wind=Math.round(x*10)/2);
  if(d.range>0&&id!==8)field('s.'+id+'.range','施法距离',d.range,1,740,1,x=>d.range=x);
  const [title,value]=effects[id];
  field('s.'+id+'.effect',title,value,id===0?.1:1,title.endsWith('秒')?120:id===200?50:500,id===0?.1:title.endsWith('秒')?.2:1)
 }
 for(const [i,d] of techCost.entries()){
  for(const [n,key,title] of [[0,'jade','灵玉'],[1,'amber','琥珀'],[2,'time','研究时间 · 秒']]){
   let scale=n===2?PACE:1;
   field('t.'+i+'.'+key,title,d[n]*scale,n===2?1:0,n===2?800:3000,1,x=>d[n]=x/scale)
  }
  field('t.'+i+'.require','前置研究',-1,-1,4,1,null,{'-1':'无',...Object.fromEntries(research.slice(0,5).map((r,j)=>[j,r]).filter(([j])=>j!==i))})
 }
 field('t.0.bonus','每级攻击增幅 %',12,0,100);
 field('t.1.bonus','每级护甲',1,0,30);
 field('t.2.bonus','灵玉额外运量',3,0,80);
 field('t.2.ore','琥珀额外运量',2,0,80);
 field('t.3.bonus','远程射程增量',23,0,250);
 for(const key of Object.keys(branches)){
  const adv=key.length===3;
  for(const [p,label,d] of [['jade','灵玉',adv?125:80],['amber','琥珀',adv?40:18],['time','研究时间 · 秒',adv?72:48]])
   field('b.'+key+'.'+p,label,d,p==='time'?1:0,3000);
  if(!adv){
   field('b.'+key+'.altJade','辅修灵玉',110,0,3000);
   field('b.'+key+'.altAmber','辅修琥珀',32,0,3000);
   field('b.'+key+'.altTime','辅修时间 · 秒',64,1,3000)
  }
  field('b.'+key+'.require','附加前置研究',-1,-1,4,1,null,{'-1':'无',...Object.fromEntries(research.slice(0,5).map((r,j)=>[j,r]))})
 }
 for(const [id,name,v] of [['W1','脉带宽度',54],['W2','治疗半径增量',25],['W3','追溯总秒数',20],['G1','潮痕延长 · 秒',8],['G1B','额外护盾',18],['G2A','返矿护盾',15],['G3','画潮伤害',36],['G3B','拉动上限',72],['J1','出口距离',385],['J1B','加速秒数',12],['J2','额外返影 · 秒',4],['J3B','划昼伤害',23],['W2A','收庭护盾',18],['W3B','乘员护盾',25]]){
  field('b.'+id+'.bonus',name,v,1,800)
 }
 for(const a of [
  ['jade','初始灵玉',335,0,50000],['amber','初始琥珀',38,0,50000],['faith','初始神力',37,0,100],
  ['base','基础人口',24,12,300],['cap','人口上限',110,12,300],['tower','防御台人口',12,0,100],['mine','矿坊人口',8,0,100],
  ['income','灵玉 / 分钟',11.7,0,500,.1],['regen','神力 / 分钟',11.1,0,500,.1],['ford','每座渡口神力 / 分钟',11.25,0,500,.05],
  ['gather','灵玉采集量 %',100,1,500],['ore','琥珀采集量 %',100,1,500],['reserves','矿脉储量 %',100,5,500],
  ['workers','起始采集者',6,1,12]
 ])field('e.'+a[0],...a.slice(1));
 // Global tuning, per-faction buildings and safe home presentation.
 for(let f=0;f<3;f++)for(const k of [4,...builds]){
  const id=f*100+k,u=kinds[f][k];
  for(const [key,label,i,min,max,step=1,factor=1] of stats){
   if(['pop','speed'].includes(key)||k===4&&['time','amber','jade'].includes(key))continue;
   if(['period','attack','range'].includes(key)&&![4,5].includes(k))continue;
   field('h.'+id+'.'+key,key==='time'?'建造时间 · 秒':key==='jade'?'灵玉造价':key==='amber'?'琥珀造价':label,u[i]*factor,min,key==='hp'?99999:max,step,x=>u[i]=x/factor)
  }
  if([4,9,10,11].includes(k)||k===12&&f===1)field('h.'+id+'.rate','生产与研究速度 %',100,10,600)
 }
 for(const [key,name,v,min,max] of [
  ['magic','神通消耗',60,1,100],['control','三地坚守 · 秒',160,5,1200],['capture','中立点占领 · 秒',16,1,600],
  ['army','起始前卫 / 方',2,0,24],['ranged','起始射手 / 方',1,0,24],['scout','起始游骑 / 方',1,0,24],['pairs','共工氏额外前卫',2,0,20],
  ['supply','建造初始生命 %',27,1,100],['queue','单建筑队列上限',6,1,15],['eggs','共工并孵队列上限',4,1,15],
  ['study','全局研究速度 %',100,10,500],['train','全局训练速度 %',100,10,500],['build','全局建造速度 %',100,10,500]
 ])field('g.'+key,name,v,min,max);
 for(const [key,name,v,opts] of [
  ['map','默认地图',0,maps],['difficulty','默认难度',0,levels],['clan','默认阵营',0,teams],
  ['fog','默认视野',0,['战争迷雾','全图可见']],['mode','默认胜利条件',0,['占领或破城','仅破城']],
  ['speed','单机默认倍速',3,GAME_RATES.map(x=>x+' ×')]
 ])field('g.'+key,name,v,0,opts.length-1,1,null,opts);
 for(const [key,name] of Object.entries({pass5:'千军争渡',begin:'单人对战',online:'联网对战',dojo:'演武场',trial:'中渡之战',atlas:'山海图录',guide:'战场指南',watch:'回放入口',benchOpen:'性能测试',classic:'旧版入口',brand:'顶部题字',logo:'标题与印章',studioLink:'造化工坊',audio:'声音按钮',fullscreen:'全屏按钮',version:'版本信息'})){
  field('home.'+key,name,1,0,1,1,null,['隐藏','显示'])
 }
 for(const [key,label,initial,length] of [['title','首页副标题','昆仑千军',8],['notice','首页公告','',56]]){
  base['home.'+key]=initial;fields['home.'+key]={label,length}
 }
 // Combat rates operate on editable base stats. Workers, rooms and replays
 // exchange the raw rule set, never an already scaled table.
 const rateKeys=new Map(),combatKeys=new Map();
 for(const [rate,label,initial,pattern] of [
  ['move','移动速度',1,'u.#.speed'],['attack','普通攻击速度',1,'u.#.period'],
  ['cooldown','技能冷却时长',1,'s.#.cd'],['windup','技能前摇时长',1,'s.#.wind'],
  ['mouse','锁定鼠标灵敏度',1],['edge','边缘移屏速度',1.25]
 ]){
  const key='rate.'+rate;
  field(key,label,initial,.25,4,.05);
  if(!pattern)continue;
  const list=[];
  for(let f=0;f<teams.length;f++)for(const k of recruits)if(k){
   const stat=pattern.replace('#',100*f+k);
   rateKeys.set(stat,key);list.push(stat)
  }
  combatKeys.set(key,list)
 }
 function effective(key,values){
  const raw=values[key]??base[key],rate=rateKeys.get(key);
  if(!rate||!Object.hasOwn(values,rate))return raw;
  const n=rate==='rate.attack'?raw/values[rate]:raw*values[rate];
  const {min,max}=fields[key],scale=key.startsWith('s.')?10:100;
  return clamp(Math.round(n*scale+1e-8)/scale,min,max)
 }
 // Fold old uniform per-unit edits only when all 24 entries agree exactly.
 // A mixed table, even one with a single exception, remains editable as is.
 function asDraft(data){
  const values=validate(data);
  if(Object.keys(values).some(k=>k.startsWith('rate.')))return values;
  for(const [rate,list] of combatKeys){
   if(!list.every(key=>Object.hasOwn(values,key)))continue;
   const first=list[0],ratio=values[first]/base[first];
   const n=Math.round((rate==='rate.attack'?1/ratio:ratio)*20)/20;
   if(n===1||n<fields[rate].min||n>fields[rate].max)continue;
   if(!list.every(key=>Math.abs(values[key]/base[key]-ratio)<1e-8&&effective(key,{[rate]:n})===values[key]))continue;
   for(const key of list)delete values[key];
   values[rate]=n
  }
  return values
 }
 function validate(data){
  if(!data||typeof data!=='object'||Array.isArray(data))throw Error('配置格式不正确');
  const clean={};
  for(const [key,v] of Object.entries(data)){
   const f=fields[key];
   if(f?.length){
    if(typeof v!=='string'||v.length>f.length||/[<>\x00-\x1f&"'\x7f]/.test(v))throw Error('首页文字含不支持的字符或过长');
    if(v!==base[key])clean[key]=v;
    continue
   }
   if(!f||!Number.isFinite(v)||v<f.min||v>f.max||Math.abs(v/f.step-Math.round(v/f.step))>1e-6||f.options&&!Object.hasOwn(f.options,v))throw Error('参数不合法 · '+(f?.label||'未知字段')+' '+key.slice(0,45));
   if(v!==base[key])clean[key]=v
  }
  const read=k=>clean[k]??base[k];
  if(!['begin','online','pass5','trial','dojo'].some(k=>read('home.'+k)))throw Error('请保留至少一个可玩入口');
  if(read('e.base')>read('e.cap'))throw Error('基础人口不能超过人口上限');
  for(let j=0;j<7;j++){
   const seen=new Set();
   for(let k=j;k>=0;k=read('t.'+k+'.require')){
    if(seen.has(k))throw Error('前置研究出现循环 · '+research[k]);
    seen.add(k)
   }
  }
  return clean
 }
 let splitSkills=false;
 function apply(revision){
  const values=validate(revision.values),resolved={...values};
  for(const [rate,list] of combatKeys)if(Object.hasOwn(values,rate)){
   for(const key of list)resolved[key]=effective(key,values)
  }
  for(const k of new Set([...Object.keys(applied),...Object.keys(resolved)]))changes.get(k)?.(resolved[k]??base[k]);
  splitSkills=Object.keys(resolved).some(k=>k.startsWith('s.')&&(k.endsWith('.wind')||k.endsWith('.cd'))&&Math.round(resolved[k]*10)%2===1);
  applied=Object.freeze(resolved);current=Object.freeze({id:revision.id,values:Object.freeze(values)});
  return current
 }
 return {validate,apply,asDraft,effective,rateKey:k=>rateKeys.get(k),get splitSkills(){return splitSkills},base:Object.freeze(base),fields,stats,get current(){return current},get(k){return applied[k]??base[k]},research,branches,teams,names,arts,recruits,ranks:ranks41}
})();
function val51(k){return TQBalance.get(k)}
function effect51(id){return val51('s.'+id+'.effect')}
function match41(e,a){
 if(!e||!a||a.id<0||e.structure||a.structure||!a.k||!e.k)return 1;
 return val51('m.'+codeOf(e)+'.'+a.k)??matchBase51(e,a)
}
globalThis.TQBalance=TQBalance;
if(typeof module==='object'&&module.exports)module.exports.TQBalance=TQBalance;
