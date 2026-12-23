// uji logika tanpa browser
const fs=require('fs');
const src=['data.js','logic.js'].map(f=>fs.readFileSync(__dirname+'/src/'+f,'utf8').replace(/if \(typeof module.*$/m,'')).join('\n');
const tests=`
let T=Date.UTC(2026,11,23,7); setClock(()=>T); let pass=0,fail=0;
const t=(n,c)=>{c?pass++:(fail++,console.log('GAGAL:',n))};
S=newState(); setRng(()=>0.99); ensureQuests(); fillOrders();
t('beli benih', buySeed('wheat').ok && S.coins===146 && S.seeds.wheat===7);
t('tanam', plant(0,'wheat').ok && S.seeds.wheat===6);
t('tanam ganda ditolak', !plant(0,'wheat').ok && S.seeds.wheat===6);
t('lahan terkunci', !plant(5,'wheat').ok);
t('panen dini ditolak', !harvest(0).ok);
T+=CROPS.wheat.time; t('panen', harvest(0).ok && S.inv.wheat===3);
t('panen ganda ditolak', !harvest(0).ok && S.inv.wheat===3);
S.inv.wheat=4; t('produksi', startRecipe('feedmill','feed_chicken').ok && S.inv.wheat===2);
t('bahan kurang tidak memotong', !startRecipe('feedmill','feed_cow').ok && S.inv.wheat===2);
startRecipe('feedmill','feed_chicken'); t('antrean berurutan', S.buildings.feedmill.queue[1].readyAt===T+2*RECIPES.feed_chicken.time);
T+=RECIPES.feed_chicken.time*2; t('ambil produksi', collectBuilding('feedmill').ok && S.inv.feed_chicken===6);
t('pakan', feed(1).ok && S.inv.feed_chicken===5); t('belum ada telur', !collectAnimal(1).ok);
T+=ANIMALS.chicken.time; t('telur', collectAnimal(1).ok && S.inv.egg===1);
const c=S.coins; t('jual', sell('egg',5).ok && !S.inv.egg && S.coins===c+sellPrice('egg'));
t('jual kosong', !sell('egg',1).ok);
S.orders[0]={id:9,who:'x',want:{wheat:2,egg:1},coins:50,xp:1};
S.inv.wheat=2; t('pesanan kurang barang', !deliver(0).ok && S.inv.wheat===2);
S.inv.egg=1; const c2=S.coins; t('pesanan', deliver(0).ok && !S.inv.wheat && !S.inv.egg && S.coins>=c2+50);
S.inv={wheat:99}; plant(1,'wheat'); T+=CROPS.wheat.time; t('gudang penuh aman', !harvest(1).ok && S.plots[1].crop==='wheat' && S.inv.wheat===99); S.inv={};
setRng(()=>0.0); plant(2,'carrot'); water(2); T+=CROPS.carrot.time; let r=harvest(2);
t('mutasi', r.ok && r.variant && S.inv['carrot_'+r.variant]>0 && S.seeds['carrot_'+r.variant]>0);
t('benih varian bisa ditanam', plant(2,'carrot_'+r.variant).ok && S.plots[2].seedVar===r.variant);
S.coins=5000; S.level=9;
t('buka lahan', expand().ok && S.plots[3].open); t('bangun bakery', openBuilding('bakery').ok && openBuilding('dairy').ok);
t('sapi & domba', buyAnimal('cow').ok && buyAnimal('sheep').ok);
S.inv={milk:4}; startRecipe('dairy','butter'); startRecipe('dairy','butter'); T+=RECIPES.butter.time*2; collectBuilding('dairy'); t('rantai susu-mentega-keju', startRecipe('dairy','cheese').ok);
t('dekorasi', placeDeco(0,'bench').ok && !placeDeco(0,'bench').ok && removeDeco(0).ok);
// simpan, muat, offline, korupsi
const mem={}, st={getItem:k=>mem[k]??null,setItem:(k,v)=>mem[k]=v};
plant(3,'wheat'); save(st); save(st); const snap=JSON.stringify(S);
t('muat sama', JSON.stringify(load(st).state)===snap);
T+=3600e3; S=load(st).state; const o=offlineSummary();
t('offline', o && o.crops>=1 && progress(S.plots[3])===1 && animalState(S.animals[0])!=='busy');
mem[SAVE_KEY]=mem[SAVE_KEY].slice(0,-9)+'zzz'; t('cadangan', load(st).from==='backup');
mem[BAK_KEY]='{'; t('rusak total', load(st).from==='corrupt');
// ekonomi: tiap tanaman untung
for(const id in CROPS){const c=CROPS[id]; t('untung '+id, c.yield*c.price>c.seed);}
for(const k in RECIPES){const v=Object.entries(RECIPES[k].in).reduce((a,[i,n])=>a+ITEMS[i].price*n,0); if(!k.startsWith('feed')) t('resep untung '+k+' '+v, ITEMS[k].price*RECIPES[k].out>v);}
console.log(pass+' lulus, '+fail+' gagal'); if(fail) process.exit(1);
`;
eval(src+tests);
