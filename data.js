/* ===== DATA (semua angka bisa diseimbangkan di sini) ===== */
const SEC = 1000, MIN = 60 * SEC;

const CROPS = {
  wheat:     { name:'Gandum',    lvl:1, seed:4,  time:30*SEC,  yield:3, price:4,   seedChance:.75, xp:2,  kind:'grain',   color:'#e9b93c' },
  carrot:    { name:'Wortel',    lvl:1, seed:7,  time:45*SEC,  yield:2, price:9,   seedChance:.65, xp:3,  kind:'root',    color:'#f5831f' },
  corn:      { name:'Jagung',    lvl:2, seed:12, time:90*SEC,  yield:2, price:16,  seedChance:.6,  xp:5,  kind:'stalk',   color:'#ffd23a' },
  tomato:    { name:'Tomat',     lvl:2, seed:18, time:2*MIN,   yield:3, price:15,  seedChance:.6,  xp:6,  kind:'bush',    color:'#e5392f' },
  strawberry:{ name:'Stroberi',  lvl:3, seed:25, time:3*MIN,   yield:3, price:21,  seedChance:.55, xp:8,  kind:'low',     color:'#f0294f' },
  blueberry: { name:'Blueberry', lvl:4, seed:34, time:4*MIN,   yield:4, price:22,  seedChance:.55, xp:10, kind:'berry',   color:'#4a63d8' },
  pumpkin:   { name:'Labu',      lvl:5, seed:48, time:6*MIN,   yield:1, price:130, seedChance:.55, xp:14, kind:'gourd',   color:'#f59a1c' },
  lavender:  { name:'Lavender',  lvl:6, seed:55, time:8*MIN,   yield:3, price:48,  seedChance:.5,  xp:18, kind:'flower',  color:'#9b63d9' },
};

/* Faktor mutasi. Tiap varian menulis bonus peluang per faktor. */
const FACTORS = {
  watered:'Disiram', compost:'Pupuk Kompos', magic:'Pupuk Ajaib', soil:'Tanah Subur',
  rain:'Cuaca hujan', sunny:'Cuaca cerah', cold:'Cuaca dingin',
  twin:'Tetangga sejenis', flower:'Dekat lavender', parent:'Benih warisan',
};

const V = (name, tier, base, mult, fx, color, boosts) => ({ name, tier, base, mult, fx, color, boosts });
const VARIANTS = {
  wheat:{
    gold:  V('Gandum Emas','rare',.05,3,'glow','#ffd84a',{sunny:.05,compost:.04,magic:.12,soil:.03,twin:.02,parent:.35}),
    star:  V('Gandum Bintang','special',.008,8,'star','#bfe9ff',{magic:.04,flower:.02,parent:.2}),
  },
  carrot:{
    gold:  V('Golden Carrot','rare',.05,3,'glow','#ffc21a',{watered:.04,compost:.05,magic:.12,soil:.03,parent:.35}),
    crystal:V('Wortel Kristal','special',.008,8,'crystal','#63d8ff',{cold:.03,magic:.04,parent:.2}),
  },
  corn:{
    ruby:  V('Jagung Rubi','rare',.05,3,'gem','#d8344f',{sunny:.05,compost:.04,magic:.12,twin:.04,parent:.35}),
    star:  V('Jagung Pelangi','special',.008,8,'rainbow','#ff6fb5',{flower:.03,magic:.04,parent:.2}),
  },
  tomato:{
    giant: V('Tomat Raksasa','rare',.05,3,'giant','#ff4a2c',{watered:.06,compost:.05,magic:.1,soil:.03,parent:.35}),
    sun:   V('Tomat Surya','special',.008,8,'glow','#ffb000',{sunny:.04,magic:.04,parent:.2}),
  },
  strawberry:{
    snow:  V('Stroberi Salju','rare',.05,3,'frost','#ffd9e6',{cold:.08,watered:.03,magic:.1,parent:.35}),
    heart: V('Stroberi Hati','special',.008,8,'heart','#ff2f86',{flower:.04,magic:.04,parent:.2}),
  },
  blueberry:{
    frost: V('Frost Berry','rare',.05,3,'frost','#9fe8ff',{cold:.08,rain:.04,magic:.1,parent:.35}),
    galaxy:V('Berry Galaksi','special',.008,8,'star','#7a3cf0',{magic:.04,twin:.01,parent:.2}),
  },
  pumpkin:{
    giant: V('Giant Pumpkin','rare',.06,3,'giant','#ff8a12',{watered:.05,compost:.06,magic:.1,soil:.04,parent:.35}),
    moon:  V('Labu Bulan','special',.008,8,'glow','#c9d6ff',{cold:.03,magic:.04,parent:.2}),
  },
  lavender:{
    ember: V('Ember Flower','rare',.05,3,'ember','#ff5a1f',{sunny:.06,compost:.04,magic:.12,parent:.35}),
    aurora:V('Bunga Aurora','special',.008,8,'crystal','#4ff0c8',{rain:.02,magic:.04,parent:.2}),
  },
};

const FERTS = {
  compost:{ name:'Pupuk Kompos', price:15, speed:.15, lvl:1, desc:'Sisa waktu -15%, peluang rare naik.' },
  magic:  { name:'Pupuk Ajaib',  price:90, speed:.3,  lvl:3, desc:'Sisa waktu -30%, peluang mutasi naik tajam.' },
};
const WATER_SPEED = .25;

const ANIMALS = {
  chicken:{ name:'Ayam',  lvl:1, price:80,  feed:'feed_chicken', product:'egg',  qty:1, time:60*SEC,  xp:4,  pen:'Kandang Ayam' },
  cow:    { name:'Sapi',  lvl:2, price:250, feed:'feed_cow',     product:'milk', qty:1, time:150*SEC, xp:8,  pen:'Kandang Sapi' },
  sheep:  { name:'Domba', lvl:4, price:420, feed:'feed_sheep',   product:'wool', qty:1, time:4*MIN,   xp:12, pen:'Kandang Domba' },
};
const PEN_BASE = 3, PEN_MAX = 5, PEN_COST = 500;

const ITEMS = {
  feed_chicken:{ name:'Pakan Ayam', price:4 }, feed_cow:{ name:'Pakan Sapi', price:9 }, feed_sheep:{ name:'Pakan Domba', price:9 },
  egg:{ name:'Telur', price:28 }, milk:{ name:'Susu', price:58 }, wool:{ name:'Wol', price:105 },
  flour:{ name:'Tepung', price:22 }, bread:{ name:'Roti', price:68 }, cake:{ name:'Kue Wortel', price:110 },
  jam:{ name:'Selai Stroberi', price:150 }, pie:{ name:'Pai Labu', price:250 },
  butter:{ name:'Mentega', price:150 }, cheese:{ name:'Keju', price:380 }, yogurt:{ name:'Yogurt Berry', price:200 },
};
for (const id in CROPS) {
  ITEMS[id] = { name:CROPS[id].name, price:CROPS[id].price, crop:id };
  for (const v in VARIANTS[id])
    ITEMS[id+'_'+v] = { name:VARIANTS[id][v].name, price:CROPS[id].price*VARIANTS[id][v].mult, crop:id, variant:v };
}

const BUILDINGS = {
  feedmill:{ name:'Feed Mill',     lvl:1, cost:0,   recipes:['feed_chicken','feed_cow','feed_sheep'] },
  bakery:  { name:'Bakery',        lvl:2, cost:200, recipes:['flour','bread','cake','jam','pie'] },
  dairy:   { name:'Dairy Factory', lvl:3, cost:450, recipes:['butter','cheese','yogurt'] },
};
const RECIPES = {
  feed_chicken:{ in:{wheat:2},                  out:2, time:15*SEC, xp:2 },
  feed_cow:    { in:{wheat:2,corn:1},           out:2, time:30*SEC, xp:4 },
  feed_sheep:  { in:{wheat:1,carrot:2},         out:2, time:30*SEC, xp:4 },
  flour:       { in:{wheat:3},                  out:1, time:40*SEC, xp:3 },
  bread:       { in:{flour:2},                  out:1, time:90*SEC, xp:8 },
  cake:        { in:{carrot:3,egg:1,flour:1},   out:1, time:2*MIN,  xp:14 },
  jam:         { in:{strawberry:5},             out:1, time:3*MIN,  xp:14 },
  pie:         { in:{pumpkin:1,egg:1,flour:1},  out:1, time:4*MIN,  xp:22 },
  butter:      { in:{milk:2},                   out:1, time:2*MIN,  xp:12 },
  cheese:      { in:{butter:2},                 out:1, time:4*MIN,  xp:24 },
  yogurt:      { in:{milk:1,blueberry:4},       out:1, time:3*MIN,  xp:18 },
};
const QUEUE_BASE = 3, QUEUE_MAX = 6, QUEUE_COST = 400;

/* Lahan: 30 petak (6 x 5), dibuka bertahap */
const PLOT_COLS = 6, PLOT_ROWS = 5;
const EXPANSIONS = [
  { cost:80,   lvl:1, cells:[[3,0],[3,1],[3,2]] },
  { cost:180,  lvl:2, cells:[[0,3],[1,3],[2,3],[3,3]] },
  { cost:400,  lvl:3, cells:[[4,0],[4,1],[4,2],[4,3]] },
  { cost:800,  lvl:4, cells:[[0,4],[1,4],[2,4],[3,4],[4,4]] },
  { cost:1600, lvl:6, cells:[[5,0],[5,1],[5,2],[5,3],[5,4]] },
];
const SOIL_COST = 120;

const DECOS = {
  flowerbed:{ name:'Petak Bunga', price:60 },  bench:{ name:'Bangku', price:90 },
  lamp:{ name:'Lampu Taman', price:140 },      hay:{ name:'Jerami', price:50 },
  tree:{ name:'Pohon Apel', price:200 },       fountain:{ name:'Air Mancur', price:700 },
  windmill:{ name:'Kincir Angin', price:1200 },
};
/* titik (tile) yang boleh diisi dekorasi */
const DECO_SPOTS = [[5,14],[8,14],[8,4],[3,6],[8,5],[2,16],[1,10],[9,18],[13,18],[16,15],[0,13],[3,18]];

const UPGRADE_STORE = { step:50, baseCost:250 };

const WEATHERS = {
  sunny:{ name:'Cerah', icon:'☀️' }, rain:{ name:'Hujan', icon:'🌧️' },
  cold:{ name:'Dingin', icon:'❄️' }, cloudy:{ name:'Berawan', icon:'⛅' },
};
const WEATHER_BLOCK = 8 * MIN;

const QUEST_POOL = [
  { id:'harvest', text:'Panen {n} hasil tanaman', n:[12,30], reward:80 },
  { id:'plant',   text:'Tanam {n} benih',         n:[8,20],  reward:60 },
  { id:'water',   text:'Siram {n} tanaman',       n:[6,15],  reward:50 },
  { id:'collect', text:'Ambil {n} produk hewan',  n:[3,8],   reward:90 },
  { id:'produce', text:'Ambil {n} hasil produksi',n:[4,10],  reward:100 },
  { id:'order',   text:'Selesaikan {n} pesanan',  n:[2,4],   reward:150 },
];
const EXPLORE_TIME = 5 * MIN;
const CUSTOMERS = ['Bu Sari','Pak Budi','Dewi','Mas Agus','Nenek Wati','Koki Rian','Lina','Pak Lurah'];
