/* ===== LOGIKA GAME (tanpa DOM, bisa diuji di Node) ===== */
const SAVE_KEY = 'harvest_haven_save', BAK_KEY = 'harvest_haven_backup', SAVE_VERSION = 1;
let S = null;                       // state
let rng = Math.random;
let clock = () => Date.now();
const setClock = f => clock = f;
const setRng = f => rng = f;

const hash = n => { let x = Math.imul(n ^ 0x5bd1e995, 0x27d4eb2d); x ^= x >>> 15; return (Math.imul(x, 0x2545f491) >>> 0) / 4294967296; };
function weatherAt(t) {
  const r = hash(Math.floor(t / WEATHER_BLOCK));
  return r < .4 ? 'sunny' : r < .62 ? 'cloudy' : r < .82 ? 'rain' : 'cold';
}
const dayKey = t => { const d = new Date(t); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); };

function newState() {
  const now = clock();
  return {
    v:SAVE_VERSION, coins:150, xp:0, level:1,
    seeds:{ wheat:6, carrot:4 }, inv:{ feed_chicken:2 }, ferts:{ compost:2, magic:0 },
    storage:100,
    plots:Array.from({length:PLOT_COLS*PLOT_ROWS}, (_,i) => ({
      open: i%PLOT_COLS < 3 && Math.floor(i/PLOT_COLS) < 3, soil:false, crop:null })),
    expansion:0,
    animals:[{ id:1, type:'chicken', readyAt:null }], nextId:2,
    pens:{ chicken:PEN_BASE, cow:PEN_BASE, sheep:PEN_BASE },
    buildings:{
      feedmill:{ open:true,  slots:QUEUE_BASE, queue:[] },
      bakery:  { open:false, slots:QUEUE_BASE, queue:[] },
      dairy:   { open:false, slots:QUEUE_BASE, queue:[] },
    },
    decos:{}, orders:[], quests:null, explore:null, found:{},
    stats:{ harvested:0, orders:0, earned:0 },
    settings:{ sound:true }, tut:0, lastSeen:now,
  };
}

/* ---------- inventory ---------- */
const invCount = () => Object.values(S.inv).reduce((a,b)=>a+b, 0);
const have = id => S.inv[id] || 0;
function addItem(id, n) { S.inv[id] = have(id) + n; if (S.inv[id] <= 0) delete S.inv[id]; }
const fits = n => invCount() + n <= S.storage;
const ok = (msg, extra) => Object.assign({ ok:true, msg }, extra);
const no = msg => ({ ok:false, msg });

function spend(cost) { if (S.coins < cost) return false; S.coins -= cost; return true; }
const xpNeed = l => Math.round(30 * Math.pow(l, 1.6));
function addXp(n) {
  S.xp += n; let up = 0;
  while (S.xp >= xpNeed(S.level)) { S.xp -= xpNeed(S.level); S.level++; up++; S.coins += S.level*25; }
  if (up) S.levelUp = S.level;
}

/* ---------- tanaman ---------- */
const progress = (p, now=clock()) => p.crop ? Math.min(1, Math.max(0, 1 - (p.readyAt - now) / p.dur)) : 0;
const stageOf = (p, now=clock()) => { const g = progress(p, now); return g >= 1 ? 4 : g >= .65 ? 3 : g >= .35 ? 2 : g >= .12 ? 1 : 0; };
const STAGE_NAMES = ['Benih','Tunas','Tumbuh','Dewasa','Siap Panen'];

function neighbors(i) {
  const c = i % PLOT_COLS, r = Math.floor(i / PLOT_COLS), out = [];
  for (const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    const x = c+dc, y = r+dr;
    if (x >= 0 && x < PLOT_COLS && y >= 0 && y < PLOT_ROWS) out.push(S.plots[y*PLOT_COLS+x]);
  }
  return out;
}
function factorsOf(i) {
  const p = S.plots[i], near = neighbors(i);
  return {
    watered:p.watered, compost:p.fert==='compost', magic:p.fert==='magic', soil:p.soil,
    rain:p.weather==='rain', sunny:p.weather==='sunny', cold:p.weather==='cold',
    twin:near.some(n=>n.crop===p.crop), flower:p.crop!=='lavender' && near.some(n=>n.crop==='lavender'),
  };
}
/* peluang tiap varian untuk satu petak */
function chances(i) {
  const p = S.plots[i], f = factorsOf(i), out = {};
  for (const [id, v] of Object.entries(VARIANTS[p.crop])) {
    let c = v.base;
    for (const k in v.boosts) if (k === 'parent' ? p.seedVar === id : f[k]) c += v.boosts[k];
    out[id] = Math.min(.9, c);
  }
  return out;
}
/* Varian dikunci saat tanaman dewasa; angka acak sudah disimpan sejak tanam. */
function resolvePlot(i, now=clock()) {
  const p = S.plots[i];
  if (!p.crop || p.variant !== undefined || progress(p, now) < .65) return;
  const ch = chances(i);
  const tiers = Object.keys(ch).sort(a => VARIANTS[p.crop][a].tier === 'special' ? -1 : 1);
  let acc = 0; p.variant = null;
  for (const id of tiers) { acc += ch[id]; if (p.roll < acc) { p.variant = id; break; } }
}
const resolveAll = (now=clock()) => S.plots.forEach((_,i) => resolvePlot(i, now));

const seedKey = (crop, v) => v ? crop+'_'+v : crop;
const parseSeed = key => { const [crop, v] = key.split('_'); return { crop, v:v||null }; };
const seedName = key => 'Benih ' + ITEMS[key].name;

function plant(i, key) {
  const p = S.plots[i], { crop, v } = parseSeed(key), c = CROPS[crop];
  if (!p || !p.open) return no('Lahan ini belum dibuka');
  if (p.crop) return no('Petak sudah terisi');
  if (!(S.seeds[key] > 0)) return no('Benih habis. Beli di Toko Benih');
  if (--S.seeds[key] <= 0) delete S.seeds[key];
  const now = clock(), w = weatherAt(now);
  const dur = c.time * (p.soil ? .85 : 1);
  Object.assign(p, { crop, seedVar:v, plantedAt:now, dur, readyAt:now+dur, watered:false, fert:null, weather:w, roll:rng() });
  delete p.variant;
  if (w === 'rain') { p.watered = true; p.readyAt -= dur*WATER_SPEED; }
  questTick('plant', 1);
  return ok(seedName(key)+' ditanam');
}
function water(i) {
  const p = S.plots[i], now = clock();
  if (!p.crop) return no('Belum ada tanaman');
  if (p.watered) return no('Sudah disiram');
  if (stageOf(p, now) >= 4) return no('Sudah siap panen');
  p.watered = true; p.readyAt -= (p.readyAt - now) * WATER_SPEED;
  questTick('water', 1);
  return ok('Disiram');
}
function fertilize(i, type) {
  const p = S.plots[i], now = clock();
  resolvePlot(i, now);
  if (!p.crop) return no('Belum ada tanaman');
  if (p.fert) return no('Sudah dipupuk');
  if (p.variant !== undefined) return no('Terlambat, tanaman sudah dewasa');
  if (!(S.ferts[type] > 0)) return no('Pupuk habis. Beli di Toko');
  S.ferts[type]--; p.fert = type; p.readyAt -= (p.readyAt - now) * FERTS[type].speed;
  return ok(FERTS[type].name+' dipakai');
}
function harvest(i) {
  const p = S.plots[i], now = clock();
  if (!p.crop || progress(p, now) < 1) return no('Belum siap panen');
  resolvePlot(i, now);
  const c = CROPS[p.crop], id = seedKey(p.crop, p.variant), qty = c.yield + (p.soil && c.yield > 1 ? 1 : 0);
  if (!fits(qty)) return no('Gudang penuh! Jual atau olah dulu');
  addItem(id, qty);
  const got = { id, qty, seeds:0, variant:p.variant };
  if (rng() < (p.variant ? .85 : c.seedChance)) {
    got.seeds = 1 + (rng() < .2 ? 1 : 0);
    S.seeds[id] = (S.seeds[id]||0) + got.seeds;
  }
  S.found[id] = (S.found[id]||0) + qty;
  S.stats.harvested += qty;
  addXp(c.xp * (p.variant ? 3 : 1));
  questTick('harvest', qty);
  p.crop = null; delete p.variant; delete p.seedVar;
  return ok('+'+qty+' '+ITEMS[id].name, got);
}
function removeCrop(i) { const p = S.plots[i]; p.crop = null; delete p.variant; return ok('Tanaman dicabut'); }
function upgradeSoil(i) {
  const p = S.plots[i];
  if (p.soil) return no('Tanah sudah subur');
  if (!spend(SOIL_COST)) return no('Koin kurang');
  p.soil = true; return ok('Tanah jadi subur');
}
function expand() {
  const e = EXPANSIONS[S.expansion];
  if (!e) return no('Semua lahan sudah terbuka');
  if (S.level < e.lvl) return no('Butuh level '+e.lvl);
  if (!spend(e.cost)) return no('Koin kurang');
  for (const [c,r] of e.cells) S.plots[r*PLOT_COLS+c].open = true;
  S.expansion++;
  return ok('Lahan baru terbuka!');
}

/* ---------- hewan ---------- */
const animalState = (a, now=clock()) => a.readyAt == null ? 'hungry' : now >= a.readyAt ? 'ready' : 'busy';
function buyAnimal(type) {
  const d = ANIMALS[type];
  if (S.level < d.lvl) return no('Butuh level '+d.lvl);
  if (S.animals.filter(a=>a.type===type).length >= S.pens[type]) return no('Kandang penuh');
  if (!spend(d.price)) return no('Koin kurang');
  S.animals.push({ id:S.nextId++, type, readyAt:null });
  return ok(d.name+' masuk kandang');
}
function upgradePen(type) {
  if (S.pens[type] >= PEN_MAX) return no('Kandang sudah maksimal');
  if (!spend(PEN_COST)) return no('Koin kurang');
  S.pens[type]++; return ok('Kandang diperluas');
}
function feed(id) {
  const a = S.animals.find(x=>x.id===id), d = ANIMALS[a.type];
  if (animalState(a) !== 'hungry') return no(d.name+' sudah kenyang');
  if (!have(d.feed)) return no('Butuh '+ITEMS[d.feed].name+' dari Feed Mill');
  addItem(d.feed, -1); a.readyAt = clock() + d.time;
  return ok(d.name+' diberi makan');
}
function collectAnimal(id) {
  const a = S.animals.find(x=>x.id===id), d = ANIMALS[a.type];
  if (animalState(a) !== 'ready') return no('Belum ada hasil');
  if (!fits(d.qty)) return no('Gudang penuh!');
  addItem(d.product, d.qty); a.readyAt = null; addXp(d.xp); questTick('collect', d.qty);
  return ok('+'+d.qty+' '+ITEMS[d.product].name, { id:d.product, qty:d.qty });
}

/* ---------- produksi ---------- */
function openBuilding(b) {
  const d = BUILDINGS[b];
  if (S.buildings[b].open) return no('Sudah terbuka');
  if (S.level < d.lvl) return no('Butuh level '+d.lvl);
  if (!spend(d.cost)) return no('Koin kurang');
  S.buildings[b].open = true; return ok(d.name+' dibangun!');
}
function startRecipe(b, r) {
  const st = S.buildings[b], rc = RECIPES[r], now = clock();
  if (!st.open) return no('Bangunan belum dibuka');
  if (!BUILDINGS[b].recipes.includes(r)) return no('Resep tidak cocok');
  if (st.queue.length >= st.slots) return no('Antrean penuh');
  for (const k in rc.in) if (have(k) < rc.in[k]) return no('Bahan kurang: '+ITEMS[k].name);
  for (const k in rc.in) addItem(k, -rc.in[k]);
  const last = st.queue.length ? st.queue[st.queue.length-1].readyAt : now;
  st.queue.push({ r, readyAt:Math.max(now, last) + rc.time });
  return ok(ITEMS[r].name+' masuk antrean');
}
function collectBuilding(b) {
  const st = S.buildings[b], now = clock(), got = {};
  let n = 0;
  while (st.queue.length && st.queue[0].readyAt <= now) {
    const { r } = st.queue[0], rc = RECIPES[r];
    if (!fits(rc.out)) break;
    st.queue.shift(); addItem(r, rc.out); got[r] = (got[r]||0) + rc.out; n += rc.out; addXp(rc.xp);
  }
  if (!n) return no(st.queue.length && st.queue[0].readyAt <= now ? 'Gudang penuh!' : 'Belum ada yang matang');
  questTick('produce', n);
  return ok(Object.entries(got).map(([k,q])=>'+'+q+' '+ITEMS[k].name).join(', '), { got });
}
function upgradeQueue(b) {
  const st = S.buildings[b];
  if (st.slots >= QUEUE_MAX) return no('Sudah maksimal');
  if (!spend(QUEUE_COST)) return no('Koin kurang');
  st.slots++; return ok('Slot antrean bertambah');
}

/* ---------- ekonomi ---------- */
function hotItem(now=clock()) {
  const pool = ['wheat','carrot','corn','tomato','egg','milk','bread','strawberry','wool','butter'];
  const d = new Date(now);
  return pool[Math.floor(hash(d.getFullYear()*400 + d.getMonth()*32 + d.getDate()) * pool.length)];
}
const sellPrice = id => Math.round(ITEMS[id].price * (id === hotItem() ? 1.25 : 1));
function buySeed(crop, n=1) {
  const c = CROPS[crop];
  if (S.level < c.lvl) return no('Butuh level '+c.lvl);
  if (!spend(c.seed*n)) return no('Koin kurang');
  S.seeds[crop] = (S.seeds[crop]||0) + n;
  return ok('+'+n+' Benih '+c.name);
}
function buyFert(type) {
  const f = FERTS[type];
  if (S.level < f.lvl) return no('Butuh level '+f.lvl);
  if (!spend(f.price)) return no('Koin kurang');
  S.ferts[type]++; return ok('+1 '+f.name);
}
function sell(id, n) {
  n = Math.min(n, have(id));
  if (n <= 0) return no('Stok kosong');
  const total = sellPrice(id) * n;
  addItem(id, -n); S.coins += total; S.stats.earned += total;
  return ok('Terjual '+n+' '+ITEMS[id].name+' +'+total+' koin', { total });
}
const storeCost = () => UPGRADE_STORE.baseCost * ((S.storage-100)/UPGRADE_STORE.step + 1);
function upgradeStorage() {
  if (!spend(storeCost())) return no('Koin kurang');
  S.storage += UPGRADE_STORE.step; return ok('Gudang diperbesar');
}

/* ---------- pesanan ---------- */
function orderPool() {
  const pool = [];
  for (const id in CROPS) if (CROPS[id].lvl <= S.level) pool.push(id);
  for (const t in ANIMALS) if (S.animals.some(a=>a.type===t)) pool.push(ANIMALS[t].product);
  for (const b in BUILDINGS) if (b !== 'feedmill' && S.buildings[b].open)
    for (const r of BUILDINGS[b].recipes)
      if (Object.keys(RECIPES[r].in).every(k => !CROPS[k] || CROPS[k].lvl <= S.level)) pool.push(r);
  return pool;
}
function makeOrder() {
  const pool = orderPool(), want = {};
  const kinds = 1 + (S.level > 1 && rng() < .55 ? 1 : 0) + (S.level > 4 && rng() < .3 ? 1 : 0);
  for (let k = 0; k < kinds; k++) {
    const id = pool[Math.floor(rng()*pool.length)];
    const p = ITEMS[id].price;
    want[id] = p < 10 ? 4+Math.floor(rng()*6) : p < 40 ? 2+Math.floor(rng()*4) : 1+Math.floor(rng()*2);
  }
  const value = Object.entries(want).reduce((a,[id,n]) => a + ITEMS[id].price*n, 0);
  return { id:S.nextId++, who:CUSTOMERS[Math.floor(rng()*CUSTOMERS.length)], want,
    coins:Math.round(value*1.6)+10, xp:Math.max(4, Math.round(value/8)), at:0 };
}
function fillOrders(now=clock()) {
  while (S.orders.length < 3) S.orders.push(makeOrder());
  S.orders.forEach((o,i) => { if (o.wait && now >= o.wait) S.orders[i] = makeOrder(); });
}
function deliver(idx) {
  const o = S.orders[idx];
  if (!o || o.wait) return no('Pesanan belum ada');
  for (const k in o.want) if (have(k) < o.want[k]) return no('Barang kurang: '+ITEMS[k].name);
  for (const k in o.want) addItem(k, -o.want[k]);
  S.coins += o.coins; S.stats.earned += o.coins; S.stats.orders++; addXp(o.xp); questTick('order', 1);
  S.orders[idx] = makeOrder();
  return ok('Pesanan selesai! +'+o.coins+' koin');
}
function skipOrder(idx) { S.orders[idx] = { wait: clock() + 45*SEC }; return ok('Pesanan baru segera datang'); }

/* ---------- quest harian ---------- */
function ensureQuests(now=clock()) {
  const day = dayKey(now);
  if (S.quests && S.quests.day === day) return;
  const pool = QUEST_POOL.filter(q => !(q.id==='produce' && S.level < 2)).slice(), list = [];
  while (list.length < 3) {
    const q = pool.splice(Math.floor(rng()*pool.length), 1)[0];
    const n = S.level < 3 ? q.n[0] : q.n[1];
    list.push({ id:q.id, text:q.text.replace('{n}', n), n, have:0, reward:q.reward, done:false });
  }
  S.quests = { day, list };
}
function questTick(id, n) {
  if (!S.quests) return;
  for (const q of S.quests.list) if (q.id === id) q.have = Math.min(q.n, q.have + n);
}
function claimQuest(i) {
  const q = S.quests.list[i];
  if (q.done || q.have < q.n) return no('Belum selesai');
  q.done = true; S.coins += q.reward; S.ferts.compost++; addXp(15);
  return ok('+'+q.reward+' koin, +1 Pupuk Kompos');
}

/* ---------- eksplorasi & dekorasi ---------- */
function startExplore() {
  if (S.explore) return no('Ekspedisi sedang berjalan');
  S.explore = { readyAt: clock() + EXPLORE_TIME };
  return ok('Berangkat menjelajah hutan');
}
function claimExplore() {
  if (!S.explore || clock() < S.explore.readyAt) return no('Belum kembali');
  const crops = Object.keys(CROPS).filter(c => CROPS[c].lvl <= S.level + 1);
  const crop = crops[Math.floor(rng()*crops.length)];
  const rare = rng() < .25, v = rare ? Object.keys(VARIANTS[crop])[0] : null;
  const key = seedKey(crop, v), n = rare ? 1 : 2 + Math.floor(rng()*3), coins = 15 + Math.floor(rng()*40);
  S.seeds[key] = (S.seeds[key]||0) + n; S.coins += coins; S.explore = null;
  return ok('Ketemu '+n+' '+seedName(key)+' dan '+coins+' koin!');
}
function placeDeco(spot, type) {
  if (S.decos[spot]) return no('Sudah ada dekorasi');
  if (!spend(DECOS[type].price)) return no('Koin kurang');
  S.decos[spot] = type; return ok(DECOS[type].name+' dipasang');
}
function removeDeco(spot) {
  const t = S.decos[spot];
  if (!t) return no('Kosong');
  const back = Math.floor(DECOS[t].price/2);
  S.coins += back; delete S.decos[spot]; return ok('Dibongkar, +'+back+' koin');
}

/* pengaman agar pemain tidak macet */
function rescue() {
  const cheap = CROPS.wheat.seed;
  if (S.coins < cheap && !Object.keys(S.seeds).length && !invCount() && !S.plots.some(p=>p.crop)) {
    S.seeds.wheat = 3; return true;
  }
  return false;
}

/* ---------- simpan / muat ---------- */
const checksum = s => { let h = 2166136261; for (let i=0;i<s.length;i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
function encode(state) { const d = JSON.stringify(state); return JSON.stringify({ v:SAVE_VERSION, c:checksum(d), d }); }
function migrate(st) {
  const base = newState();
  const out = Object.assign(base, st);
  out.v = SAVE_VERSION;
  for (const k of ['ferts','pens','buildings','stats','settings']) out[k] = Object.assign(newState()[k], st[k]);
  return out;
}
function decode(raw) {
  try {
    const w = JSON.parse(raw);
    if (!w || checksum(w.d) !== w.c || w.v > SAVE_VERSION) return null;
    const st = JSON.parse(w.d);
    if (!Array.isArray(st.plots) || st.plots.length !== PLOT_COLS*PLOT_ROWS || typeof st.coins !== 'number') return null;
    return migrate(st);
  } catch (e) { return null; }
}
function save(store) {
  try {
    S.lastSeen = clock();
    const prev = store.getItem(SAVE_KEY);
    if (prev && decode(prev)) store.setItem(BAK_KEY, prev);
    store.setItem(SAVE_KEY, encode(S));
    return true;
  } catch (e) { return false; }
}
function load(store) {
  let raw = null, bak = null;
  try { raw = store.getItem(SAVE_KEY); bak = store.getItem(BAK_KEY); } catch (e) {}
  if (raw) { const s = decode(raw); if (s) return { state:s, from:'main' }; }
  if (bak) { const s = decode(bak); if (s) return { state:s, from:'backup' }; }
  return { state:newState(), from: raw ? 'corrupt' : 'new' };
}
function offlineSummary(now=clock()) {
  const away = now - (S.lastSeen || now);
  if (away < 60*SEC) return null;
  return {
    away,
    crops: S.plots.filter(p => p.crop && p.readyAt <= now).length,
    animals: S.animals.filter(a => animalState(a, now) === 'ready').length,
    goods: Object.values(S.buildings).reduce((n,b) => n + b.queue.filter(q=>q.readyAt<=now).length, 0),
  };
}

if (typeof module !== 'undefined') module.exports = null;
