/* ===== UI: HUD, panel, interaksi ===== */
const $ = id => document.getElementById(id);
const ico = (id, cls='') => `<img class="ico ${cls}" src="${icon(id)}" alt="">`;
const coinTxt = n => `<span class="price">${ico('coin','sm')}${n.toLocaleString('id-ID')}</span>`;
let panel = null, panelTab = null, panelArg = null, store = null;
try { store = window.localStorage; store.getItem('x'); } catch (e) { store = null; }
const doSave = () => store ? save(store) : false;

/* ---------- suara ---------- */
let audio = null;
function beep(notes, type='triangle') {
  if (!S.settings.sound) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    notes.forEach((f,i) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i*.07;
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.001, t+.16);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t+.17);
    });
  } catch (e) {}
}
const SFX = { plant:[330,440], water:[660,880], harvest:[523,659,784], coin:[880,1175], error:[220,180], level:[523,659,784,1047], tap:[500] };

let toastTimer = 0;
function toast(msg, bad) {
  const el = $('toast'); el.textContent = msg; el.className = 'show' + (bad?' bad':'');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.className = '', 2200);
}
/* jalankan aksi, beri umpan balik, simpan, segarkan */
function act(res, sfx='tap', at) {
  if (!res.ok) { toast(res.msg, true); beep(SFX.error,'square'); return res; }
  if (at) floatAt(at[0], at[1], res.msg, res.variant ? '#ffe9ff' : undefined); else toast(res.msg);
  beep(SFX[sfx]);
  after();
  return res;
}
function after() {
  if (S.levelUp) { const l = S.levelUp; delete S.levelUp; showLevel(l); }
  rescue() && toast('Kamu dapat 3 benih gandum bantuan');
  doSave(); hud(); if (panel) renderPanel();
}

/* ---------- HUD ---------- */
const hudCache = {};
const setHtml = (id, html) => { if (hudCache[id] !== html) { hudCache[id] = html; $(id).innerHTML = html; } };
function hud() {
  const now = clock(), w = WEATHERS[weatherAt(now)];
  setHtml('coins', S.coins.toLocaleString('id-ID'));
  setHtml('level', 'Lv. ' + S.level);
  $('xpfill').style.width = Math.min(100, S.xp/xpNeed(S.level)*100) + '%';
  setHtml('weather', `${w.icon} ${w.name}`);
  setHtml('storage', `${invCount()}/${S.storage}`);
  const questReady = S.quests && S.quests.list.some(q=>!q.done && q.have>=q.n);
  $('dot-quest').hidden = !questReady;
  $('dot-order').hidden = !S.orders.some(o => !o.wait && Object.entries(o.want).every(([k,n])=>have(k)>=n));
  setHtml('goal', tutorial());
  $('goal').hidden = !hudCache.goal;
  toolbar();
}
const TUT = [
  { text:'Ketuk petak tanah kosong, lalu pilih benih untuk ditanam.', done:()=>S.plots.some(p=>p.crop) || S.stats.harvested>0 },
  { text:'Pakai alat Siram (kanan bawah) lalu usap tanamanmu.', done:()=>S.plots.some(p=>p.watered) || S.stats.harvested>0 },
  { text:'Tunggu sampai berkilau, lalu ketuk atau usap untuk panen.', done:()=>S.stats.harvested>0 },
  { text:'Ketuk ayam di kandang kanan untuk memberinya pakan.', done:()=>S.animals.some(a=>a.readyAt!=null) || !!have('egg') },
  { text:'Buka Feed Mill (kincir kayu di kiri) dan buat pakan dari gandum.', done:()=>S.buildings.feedmill.queue.length>0 || S.level>1 },
  { text:'Jual hasilmu di Lapak atau penuhi Pesanan untuk dapat koin.', done:()=>S.stats.earned>0 },
];
function tutorial() {
  while (S.tut < TUT.length && TUT[S.tut].done()) S.tut++;
  return S.tut < TUT.length ? `<b>Tujuan ${S.tut+1}/${TUT.length}</b> ${TUT[S.tut].text}` : '';
}

function seedKeys() { return Object.keys(S.seeds).filter(k => S.seeds[k]>0).sort(); }
function toolbar() {
  if (mode.seed && !S.seeds[mode.seed]) mode.seed = null;
  const tools = [['hand','hand','Pilih'],['seed', mode.seed ? 'seed:'+mode.seed : 'seed:wheat', mode.seed ? '×'+S.seeds[mode.seed] : 'Tanam'],['water','water','Siram'],['harvest','scythe','Panen']];
  setHtml('tools', tools.map(([t,ic,label]) => `<button class="tool ${mode.tool===t?'on':''}" data-a="tool" data-v="${t}">${ico(ic)}<span>${label}</span></button>`).join(''));
  const chip = mode.tool==='deco' ? `Mode dekorasi: ketuk kotak putih <button class="btn sm" data-a="tool" data-v="hand">Selesai</button>`
    : mode.tool==='seed' && mode.seed ? `${seedName(mode.seed)} · usap petak kosong <button class="btn sm alt" data-a="pickseed">Ganti</button>` : '';
  setHtml('chip', chip); $('chip').hidden = !chip;
}
function setTool(t) {
  if (t==='seed' && !mode.seed) { const k = seedKeys(); if (!k.length) return open_('shop'); if (k.length===1) mode.seed = k[0]; else return open_('seeds', { plot:-1 }); }
  mode.tool = t; selectedPlot = -1; closePanel(); beep(SFX.tap); hud();
}

/* ---------- panel ---------- */
function open_(name, arg, tab) { panel = name; panelArg = arg ?? null; panelTab = tab ?? null; $('modal').hidden = false; beep(SFX.tap); renderPanel(true); }
function closePanel() { panel = null; $('modal').hidden = true; selectedPlot = -1; }

const card = (ic, title, sub, btn='', cls='') => `<div class="card ${cls}">${ico(ic,'lg')}<div class="ct"><b>${title}</b><small>${sub}</small></div><div class="cb">${btn}</div></div>`;
const btn = (label, a, v='', extra='', dis=false) => `<button class="btn ${extra}" data-a="${a}" data-v="${v}" ${dis?'disabled':''}>${label}</button>`;
const needList = obj => Object.entries(obj).map(([k,n]) => `<span class="need ${have(k)>=n?'':'miss'}">${ico(k,'sm')}${have(k)}/${n}</span>`).join('');
const timer = (at, done='Siap!') => `<span data-t="${at}" data-done="${done}">${clock()>=at?done:fmtTime(at-clock())}</span>`;

const PANELS = {
  seeds() {
    const keys = seedKeys(), p = panelArg.plot;
    return { title:'Pilih Benih', body: keys.length ? `<div class="grid">${keys.map(k => { const i = ITEMS[k]; return card('seed:'+k, seedName(k), `Punya ${S.seeds[k]} · tumbuh ${fmtTime(CROPS[i.crop].time)}`, btn(p>=0?'Tanam':'Pakai','chooseseed',k), i.variant?'rare':''); }).join('')}</div><div class="row">${btn('Beli benih lagi','open','shop','alt')}</div>`
      : `<p class="empty">Benihmu habis.</p><div class="row">${btn('Ke Toko Benih','open','shop')}</div>` };
  },
  plot() {
    const k = panelArg.plot, p = S.plots[k];
    if (!p.crop) return PANELS.seeds();
    resolvePlot(k);
    const st = stageOf(p), v = p.variant ? VARIANTS[p.crop][p.variant] : null;
    const name = v && st>=3 ? v.name : CROPS[p.crop].name;
    const locked = p.variant !== undefined;
    const ch = chances(k), f = factorsOf(k);
    const active = Object.keys(FACTORS).filter(x => x==='parent' ? p.seedVar : f[x]).map(x=>`<span class="pill">${FACTORS[x]}</span>`).join('') || '<small>Belum ada faktor aktif</small>';
    return { title:name, body:`
      <div class="hero">${ico(st>=3 && p.variant ? p.crop+'_'+p.variant : p.crop,'xl')}<div><b>${STAGE_NAMES[st]}</b><div class="bar"><i style="width:${progress(p)*100}%"></i></div><small>Panen dalam ${timer(p.readyAt)}</small></div></div>
      <h4>${locked ? (v?'Bermutasi!':'Tumbuh normal') : 'Peluang mutasi'}</h4>
      ${locked ? '' : `<div class="pills">${Object.entries(ch).map(([id,c]) => `<span class="pill rare">${VARIANTS[p.crop][id].name} ${Math.round(c*100)}%</span>`).join('')}</div>`}
      <div class="pills">${active}</div>
      <div class="row">
        ${st>=4 ? btn('Panen','harvest',k) : btn(p.watered?'Sudah disiram':'Siram','water',k,'blue',p.watered)}
        ${st<4 && !locked && !p.fert ? Object.keys(FERTS).map(t => btn(`${ico(t,'sm')} ${FERTS[t].name} (${S.ferts[t]})`,'fert',t+':'+k,'alt',!S.ferts[t])).join('') : ''}
        ${!p.soil ? btn('Suburkan tanah '+coinTxt(SOIL_COST),'soil',k,'alt') : ''}
        ${btn('Cabut','remove',k,'red')}
      </div>` };
  },
  shop() {
    const tab = panelTab || 'seed';
    let body = '';
    if (tab==='seed') body = Object.entries(CROPS).map(([id,c]) => S.level<c.lvl
      ? card('lock', 'Benih '+c.name, 'Terbuka di level '+c.lvl, '', 'locked')
      : card('seed:'+id, 'Benih '+c.name, `${fmtTime(c.time)} · hasil ${c.yield} × ${c.price} koin · punya ${S.seeds[id]||0}`, btn('+1 '+coinTxt(c.seed),'buyseed',id+':1','',S.coins<c.seed) + btn('+5 '+coinTxt(c.seed*5),'buyseed',id+':5','alt',S.coins<c.seed*5))).join('');
    if (tab==='animal') body = Object.entries(ANIMALS).map(([id,a]) => { const n = S.animals.filter(x=>x.type===id).length;
      return card(id, a.name, S.level<a.lvl ? 'Terbuka di level '+a.lvl : `${n}/${S.pens[id]} di kandang · makan ${ITEMS[a.feed].name} · ${ITEMS[a.product].name} tiap ${fmtTime(a.time)}`,
        S.level<a.lvl ? '' : (n<S.pens[id] ? btn('Beli '+coinTxt(a.price),'buyanimal',id,'',S.coins<a.price) : '') + (S.pens[id]<PEN_MAX ? btn('Perluas '+coinTxt(PEN_COST),'pen',id,'alt',S.coins<PEN_COST) : ''), S.level<a.lvl?'locked':''); }).join('');
    if (tab==='item') body = Object.entries(FERTS).map(([id,f]) => card(id, f.name, S.level<f.lvl?'Terbuka di level '+f.lvl:f.desc+' · punya '+S.ferts[id], S.level<f.lvl?'':btn('Beli '+coinTxt(f.price),'buyfert',id,'',S.coins<f.price))).join('');
    if (tab==='land') {
      const e = EXPANSIONS[S.expansion];
      body = (e ? card('deco', `Buka ${e.cells.length} petak baru`, S.level<e.lvl?'Butuh level '+e.lvl:'Petak bertanda + di ladang', btn('Buka '+coinTxt(e.cost),'expand','', '', S.level<e.lvl||S.coins<e.cost)) : card('deco','Semua lahan terbuka','30 petak aktif'))
        + Object.entries(BUILDINGS).filter(([id])=>!S.buildings[id].open).map(([id,b]) => card('lock', b.name, S.level<b.lvl?'Butuh level '+b.lvl:'Bangunan produksi baru', btn('Bangun '+coinTxt(b.cost),'openb',id,'',S.level<b.lvl||S.coins<b.cost))).join('')
        + card('bag','Perbesar gudang',`Kapasitas ${S.storage} → ${S.storage+UPGRADE_STORE.step}`, btn('Upgrade '+coinTxt(storeCost()),'storage','','',S.coins<storeCost()));
    }
    if (tab==='deco') body = Object.entries(DECOS).map(([id,d]) => card(id, d.name, 'Hiasan peternakan', btn('Pasang '+coinTxt(d.price),'picdeco',id,'',S.coins<d.price))).join('');
    return { title:'Toko', tabs:[['seed','Benih'],['animal','Hewan'],['item','Pupuk'],['land','Lahan'],['deco','Dekorasi']], tab, body:`<div class="grid">${body}</div>` };
  },
  inventory() {
    const tab = panelTab || 'crop';
    const cat = id => ITEMS[id].crop ? 'crop' : id.startsWith('feed_') ? 'other' : 'product';
    let body;
    if (tab==='seed') body = seedKeys().map(k => card('seed:'+k, seedName(k), 'Jumlah '+S.seeds[k], '', ITEMS[k].variant?'rare':'')).join('');
    else {
      body = Object.keys(S.inv).filter(k => cat(k)===tab).map(k => card(k, ITEMS[k].name+' ×'+S.inv[k], coinTxt(sellPrice(k))+' per buah', btn('Jual','sell',k+':1','alt')+btn('Semua','sell',k+':999'), ITEMS[k].variant?'rare':'')).join('');
      if (tab==='other') body += Object.keys(FERTS).filter(t=>S.ferts[t]).map(t => card(t, FERTS[t].name+' ×'+S.ferts[t], FERTS[t].desc)).join('');
    }
    return { title:`Gudang ${invCount()}/${S.storage}`, tabs:[['seed','Benih'],['crop','Panen'],['product','Produk'],['other','Lainnya']], tab, body: body ? `<div class="grid">${body}</div>` : '<p class="empty">Masih kosong.</p>' };
  },
  stall() {
    const hot = hotItem(), list = Object.keys(S.inv).filter(k => !k.startsWith('feed_'));
    return { title:'Lapak Jual', body:`<p class="note">${ico(hot,'sm')} Pasar ramai hari ini: <b>${ITEMS[hot].name}</b> +25%</p>` + (list.length
      ? `<div class="grid">${list.map(k => card(k, ITEMS[k].name+' ×'+S.inv[k], coinTxt(sellPrice(k))+' per buah', btn('Jual 1','sell',k+':1','alt')+btn('Semua '+coinTxt(sellPrice(k)*S.inv[k]),'sell',k+':999'), ITEMS[k].variant?'rare':'')).join('')}</div>`
      : '<p class="empty">Belum ada barang untuk dijual. Panen dulu, ya.</p>') };
  },
  orders() {
    fillOrders();
    return { title:'Papan Pesanan', body:`<div class="orders">${S.orders.map((o,i) => o.wait
      ? `<div class="order wait"><p>Menunggu pelanggan baru</p>${timer(o.wait,'Datang!')}</div>`
      : `<div class="order"><b>${o.who}</b><div class="needs">${Object.entries(o.want).map(([k,n])=>`<span class="need ${have(k)>=n?'':'miss'}">${ico(k)}<em>${ITEMS[k].name}</em>${have(k)}/${n}</span>`).join('')}</div><div class="reward">${coinTxt(o.coins)} <small>+${o.xp} XP</small></div><div class="row">${btn('Kirim','deliver',i,'',!Object.entries(o.want).every(([k,n])=>have(k)>=n))}${btn('Lewati','skip',i,'red')}</div></div>`).join('')}</div>` };
  },
  quests() {
    ensureQuests();
    const e = S.explore;
    return { title:'Quest Harian', body:`<div class="grid">${S.quests.list.map((q,i) => card('quest', q.text, `${q.have}/${q.n} · hadiah ${q.reward} koin + kompos`, q.done?'<span class="pill">Selesai</span>':btn('Klaim','claim',i,'',q.have<q.n))).join('')}</div>
      <h4>Eksplorasi Hutan</h4><div class="grid">${card('bag','Cari benih & koin', e ? 'Kembali dalam '+timer(e.readyAt,'sudah kembali!') : `Butuh ${fmtTime(EXPLORE_TIME)}. Bisa dapat benih langka.`, e ? btn('Ambil hasil','explored','') : btn('Berangkat','explore',''))}</div>` };
  },
  book() {
    let found = 0;
    const rows = Object.entries(CROPS).map(([id,c]) => `<div class="alm"><b>${c.name}</b>${[null,...Object.keys(VARIANTS[id])].map(v => { const k = seedKey(id,v), has = S.found[k]; if (has) found++;
      const info = v ? VARIANTS[id][v] : null;
      const tip = v ? Object.keys(info.boosts).map(x=>FACTORS[x]).join(', ') : '';
      return `<div class="slot ${has?'':'unk'} ${v?info.tier:''}">${ico(k,'lg')}<small>${has ? ITEMS[k].name : '???'}</small>${v?`<span class="tip">${tip}</span>`:''}</div>`; }).join('')}</div>`).join('');
    return { title:`Almanak Benih ${found}/24`, body:`<p class="note">Bingkai ungu = rare, emas = special. Tulisan kecil adalah faktor yang menaikkan peluangnya.</p>${rows}` };
  },
  building() {
    const id = panelArg, d = BUILDINGS[id], st = S.buildings[id], now = clock();
    if (!st.open) return { title:d.name, body:`<p class="empty">Belum dibangun. Butuh level ${d.lvl}.</p><div class="row">${btn('Bangun '+coinTxt(d.cost),'openb',id,'',S.level<d.lvl||S.coins<d.cost)}</div>` };
    const slots = Array.from({length:st.slots}, (_,i) => { const q = st.queue[i]; return q ? `<div class="q ${q.readyAt<=now?'done':''}">${ico(q.r)}<small>${timer(q.readyAt)}</small></div>` : '<div class="q"><small>kosong</small></div>'; }).join('');
    const anyDone = st.queue.some(q=>q.readyAt<=now);
    return { title:d.name, body:`<div class="queue">${slots}</div><div class="row">${btn('Ambil hasil','collectb',id,'',!anyDone)}${st.slots<QUEUE_MAX?btn('+1 slot '+coinTxt(QUEUE_COST),'queue',id,'alt',S.coins<QUEUE_COST):''}</div>
      <div class="grid">${d.recipes.map(r => { const rc = RECIPES[r]; const can = Object.entries(rc.in).every(([k,n])=>have(k)>=n);
        return card(r, ITEMS[r].name+(rc.out>1?' ×'+rc.out:''), `${needList(rc.in)}<br>${fmtTime(rc.time)} · jual ${ITEMS[r].price} · stok ${have(r)}`, btn('Buat','produce',id+':'+r,'',!can||st.queue.length>=st.slots)); }).join('')}</div>` };
  },
  pen() {
    const type = panelArg, a = ANIMALS[type], list = S.animals.filter(x=>x.type===type);
    return { title:a.pen, body:`<p class="note">${ico(a.feed,'sm')} Stok ${ITEMS[a.feed].name}: <b>${have(a.feed)}</b></p><div class="grid">${list.map((x,i) => { const s = animalState(x);
      return card(type, a.name+' '+(i+1), s==='hungry'?'Lapar':s==='busy'?'Kenyang · hasil dalam '+timer(x.readyAt):ITEMS[a.product].name+' siap diambil', s==='hungry'?btn('Beri makan','feed',x.id,'',!have(a.feed)):s==='ready'?btn('Ambil','collecta',x.id):''); }).join('') || '<p class="empty">Kandang masih kosong.</p>'}</div>
      <div class="row">${btn('Feed Mill','building','feedmill','alt')}${list.length<S.pens[type] ? btn(`Beli ${a.name} ${coinTxt(a.price)}`,'buyanimal',type,'',S.level<a.lvl||S.coins<a.price) : ''}</div>` };
  },
  deco() {
    const n = panelArg, t = S.decos[n];
    return t ? { title:DECOS[t].name, body:`<div class="row">${btn('Bongkar (+'+Math.floor(DECOS[t].price/2)+' koin)','rmdeco',n,'red')}</div>` }
      : { title:'Pasang Dekorasi', body:`<div class="grid">${Object.entries(DECOS).map(([id,d]) => card(id,d.name,'Hiasan',btn('Pasang '+coinTxt(d.price),'place',n+':'+id,'',S.coins<d.price))).join('')}</div>` };
  },
  house() {
    return { title:'Rumah Petani', body:`<div class="grid">${card('avatar','Level '+S.level,`XP ${S.xp}/${xpNeed(S.level)}`)}${card('scythe','Total panen',S.stats.harvested+' hasil')}${card('order','Pesanan selesai',S.stats.orders+' pesanan')}${card('coin','Total pendapatan',S.stats.earned.toLocaleString('id-ID')+' koin')}</div><div class="row">${btn('Quest & Eksplorasi','open','quests')}${btn('Almanak','open','book','alt')}</div>` };
  },
  settings() {
    return { title:'Pengaturan', body:`<div class="row">${btn('Suara: '+(S.settings.sound?'Nyala':'Mati'),'sound','','alt')}${btn('Layar penuh','full','','alt')}</div>
      <p class="note">${store ? 'Progres tersimpan otomatis di browser ini, dengan satu cadangan.' : '<b>Penyimpanan browser tidak tersedia.</b> Salin kode save supaya progres tidak hilang.'}</p>
      <h4>Pindah / cadangkan progres</h4><textarea id="code" rows="3" placeholder="Kode save"></textarea>
      <div class="row">${btn('Buat & salin kode','export')}${btn('Muat dari kode','import','','alt')}</div>
      <h4>Mulai ulang</h4><div class="row">${btn(panelArg==='sure'?'Yakin? Ketuk lagi untuk hapus':'Hapus progres','reset','','red')}</div>` };
  },
  welcome() {
    const o = panelArg;
    return { title:'Selamat datang kembali!', body:`<p class="note">Kamu pergi ${fmtTime(o.away)}. Ladangmu tetap bekerja:</p><div class="grid">${card('scythe',o.crops+' petak','siap panen')}${card('egg',o.animals+' hewan','punya hasil')}${card('bread',o.goods+' produk','selesai dibuat')}</div><div class="row">${btn('Lanjut main','close')}</div>` };
  },
  level() {
    const l = panelArg;
    const news = [...Object.values(CROPS).filter(c=>c.lvl===l).map(c=>'Benih '+c.name), ...Object.values(ANIMALS).filter(c=>c.lvl===l).map(a=>a.name), ...Object.values(BUILDINGS).filter(c=>c.lvl===l).map(b=>b.name), ...Object.values(FERTS).filter(c=>c.lvl===l).map(f=>f.name)];
    return { title:'Naik ke Level '+l+'!', body:`<div class="hero">${ico('quest','xl')}<div><b>Bonus ${l*25} koin</b><br><small>${news.length?'Terbuka: '+news.join(', '):'Terus berkembang!'}</small></div></div><div class="row">${btn('Asyik!','close')}</div>` };
  },
};
function showLevel(l) { beep(SFX.level); open_('level', l); }

function renderPanel(fresh) {
  if (!panel) return;
  const body = $('pbody'), y = fresh ? 0 : body.scrollTop;
  const keep = $('code') ? $('code').value : '';
  const d = PANELS[panel]();
  $('ptitle').textContent = d.title;
  $('ptabs').innerHTML = d.tabs ? d.tabs.map(([k,l]) => `<button class="tab ${k===d.tab?'on':''}" data-a="tab" data-v="${k}">${l}</button>`).join('') : '';
  body.innerHTML = d.body; body.scrollTop = y;
  if (keep && $('code')) $('code').value = keep;
}
/* hitung mundur di panel */
function tickPanel() {
  let flipped = false;
  document.querySelectorAll('#pbody [data-t]').forEach(el => {
    const left = +el.dataset.t - clock();
    const txt = left<=0 ? el.dataset.done : fmtTime(left);
    if (el.textContent !== txt) { el.textContent = txt; if (left<=0) flipped = true; }
  });
  if (flipped) renderPanel();
}

/* ---------- semua tombol ---------- */
const split = v => { const i = v.indexOf(':'); return [v.slice(0,i), v.slice(i+1)]; };
const ACTIONS = {
  close:()=>closePanel(),
  open:v=>open_(v),
  building:v=>open_('building', v),
  tab:v=>{ panelTab = v; renderPanel(true); },
  tool:v=>setTool(v),
  pickseed:()=>open_('seeds',{ plot:-1 }),
  chooseseed:v=>{ mode.seed = v; const k = panelArg?.plot ?? -1; closePanel(); if (k>=0) { const r = act(plant(k,v),'plant'); if (r.ok && S.seeds[v]) mode.tool='seed'; hud(); } else { mode.tool='seed'; hud(); } },
  water:v=>act(water(+v),'water'),
  fert:v=>{ const [t,k] = split(v); act(fertilize(+k,t),'water'); },
  harvest:v=>{ const r = act(harvest(+v),'harvest'); if (r.ok) closePanel(); },
  soil:v=>act(upgradeSoil(+v),'plant'),
  remove:v=>{ act(removeCrop(+v)); closePanel(); },
  buyseed:v=>{ const [c,n] = split(v); act(buySeed(c,+n),'coin'); },
  buyanimal:v=>act(buyAnimal(v),'coin'),
  pen:v=>act(upgradePen(v),'coin'),
  buyfert:v=>act(buyFert(v),'coin'),
  expand:()=>act(expand(),'level'),
  openb:v=>act(openBuilding(v),'level'),
  storage:()=>act(upgradeStorage(),'coin'),
  picdeco:v=>{ mode = { tool:'deco', seed:mode.seed, deco:v }; closePanel(); toast('Ketuk kotak putih untuk memasang '+DECOS[v].name); cam.z = fitZoom(); cam.x = 0; cam.y = MAP_N*TH/2; clampCam(); hud(); },
  place:v=>{ const [n,t] = split(v); if (act(placeDeco(+n,t),'coin').ok) closePanel(); },
  rmdeco:v=>{ act(removeDeco(+v),'coin'); closePanel(); },
  sell:v=>{ const [id,n] = split(v); act(sell(id,+n),'coin'); },
  deliver:v=>act(deliver(+v),'coin'),
  skip:v=>act(skipOrder(+v)),
  claim:v=>act(claimQuest(+v),'coin'),
  explore:()=>act(startExplore(),'plant'),
  explored:()=>act(claimExplore(),'level'),
  produce:v=>{ const [b,r] = split(v); act(startRecipe(b,r),'plant'); },
  collectb:v=>act(collectBuilding(v),'harvest'),
  queue:v=>act(upgradeQueue(v),'coin'),
  feed:v=>act(feed(+v),'plant'),
  collecta:v=>act(collectAnimal(+v),'harvest'),
  sound:()=>{ S.settings.sound = !S.settings.sound; after(); },
  full:()=>{ try { const p = document.documentElement.requestFullscreen(); p && p.then(()=>screen.orientation?.lock?.('landscape').catch(()=>{})).catch(()=>toast('Layar penuh tidak didukung di sini',true)); } catch (e) { toast('Layar penuh tidak didukung di sini',true); } },
  export:()=>{ const el = $('code'); el.value = btoa(unescape(encodeURIComponent(encode(S)))); el.select(); (navigator.clipboard?.writeText(el.value) || Promise.reject()).then(()=>toast('Kode tersalin')).catch(()=>toast('Kode sudah dipilih, salin manual')); },
  import:()=>{ let st = null; try { st = decode(decodeURIComponent(escape(atob($('code').value.trim())))); } catch (e) {} if (!st) return toast('Kode tidak valid',true); S = st; closePanel(); after(); toast('Progres dimuat'); },
  reset:()=>{ if (panelArg!=='sure') { panelArg='sure'; return renderPanel(); } S = newState(); ensureQuests(); fillOrders(); closePanel(); mode={tool:'hand',seed:null,deco:null}; try { store?.removeItem(BAK_KEY); store?.removeItem(SAVE_KEY); } catch (e) {} after(); },
  zoom:v=>zoomAt(+v),
  center:()=>focusFarm(),
};
document.addEventListener('click', e => {
  if (e.target.id === 'modal') return closePanel();
  const el = e.target.closest('[data-a]');
  if (el && !el.disabled) ACTIONS[el.dataset.a]?.(el.dataset.v);
});

/* ---------- sentuhan di dunia ---------- */
const pointers = new Map();
let gesture = null;
const paintable = () => mode.tool==='seed' || mode.tool==='water' || mode.tool==='harvest';
function paint(k) {
  if (k<0 || !S.plots[k].open || gesture.done.has(k)) return false;
  const p = S.plots[k], [i,j] = plotPos(k), at = iso(i+.5,j+.5,24);
  let r = null, sfx = 'tap';
  if (gesture.kind==='seed' && !p.crop && mode.seed) { r = plant(k, mode.seed); sfx='plant'; if (r.ok) r.msg = '🌱'; }
  else if (gesture.kind==='water' && p.crop && !p.watered && progress(p)<1) { r = water(k); sfx='water'; if (r.ok) r.msg = '💧'; }
  else if (gesture.kind==='harvest' && p.crop && progress(p)>=1) { r = harvest(k); sfx='harvest'; if (r.ok) r.msg += r.seeds ? '  +'+r.seeds+' benih' : ''; }
  if (!r) return false;
  gesture.done.add(k); act(r, sfx, at);
  if (r.ok && r.variant) toast('✨ Mutasi: '+ITEMS[r.id].name+'!');
  if (gesture.kind==='seed' && mode.seed && !S.seeds[mode.seed]) { mode.seed=null; mode.tool='hand'; toast('Benih habis'); hud(); }
  return true;
}
function tap(sx,sy) {
  const [wx,wy] = toWorld(sx,sy), h = hitTest(wx,wy);
  selectedPlot = -1;
  if (!h) return;
  if (h.type==='animal') {
    const a = S.animals.find(x=>x.id===h.id), st = animalState(a);
    if (st==='busy') return toast(`${ANIMALS[a.type].name} sedang berproduksi, ${fmtTime(a.readyAt-clock())} lagi`);
    return act(st==='ready' ? collectAnimal(a.id) : feed(a.id), st==='ready'?'harvest':'plant', [wx,wy-30]);
  }
  if (h.type==='plot') {
    const p = S.plots[h.id];
    if (!p.open) { const e = EXPANSIONS[S.expansion]; return e ? open_('shop', null, 'land') : null; }
    if (p.crop && progress(p)>=1) { gesture = { kind:'harvest', done:new Set() }; paint(h.id); gesture = null; return; }
    selectedPlot = h.id;
    return open_(p.crop ? 'plot' : 'seeds', { plot:h.id });
  }
  if (h.type==='place') {
    if (BUILDINGS[h.id]) {
      const b = S.buildings[h.id];
      if (b.open && b.queue.length && b.queue[0].readyAt<=clock()) return act(collectBuilding(h.id),'harvest',[wx,wy-30]);
      return open_('building', h.id);
    }
    return open_({ stall:'stall', board:'orders', house:'house', barn:'inventory', greenhouse:'book' }[h.id]);
  }
  if (h.type==='pen') return open_('pen', h.id);
  if (h.type==='deco') {
    if (mode.tool==='deco' && !S.decos[h.id] && mode.deco) return act(placeDeco(h.id, mode.deco),'coin',[wx,wy-30]);
    return open_('deco', h.id);
  }
}
cv.addEventListener('pointerdown', e => {
  try { cv.setPointerCapture(e.pointerId); } catch (x) {}
  pointers.set(e.pointerId, { x:e.clientX, y:e.clientY });
  if (pointers.size===2) { const [a,b] = [...pointers.values()]; gesture = { type:'pinch', d:Math.hypot(a.x-b.x,a.y-b.y) }; return; }
  const [wx,wy] = toWorld(e.clientX,e.clientY), k = plotAt(wx,wy);
  let kind = null;
  if (k>=0 && S.plots[k].open) {
    const p = S.plots[k];
    if (paintable()) kind = mode.tool;
    else if (mode.tool==='hand' && p.crop && progress(p)>=1) kind = 'harvest';
  }
  gesture = { type:kind?'paint':'pan', kind, x:e.clientX, y:e.clientY, sx:e.clientX, sy:e.clientY, moved:false, done:new Set() };
  if (kind) gesture.painted = paint(k);
});
cv.addEventListener('pointermove', e => {
  if (!pointers.has(e.pointerId) || !gesture) return;
  pointers.set(e.pointerId, { x:e.clientX, y:e.clientY });
  if (gesture.type==='pinch') {
    if (pointers.size<2) return;
    const [a,b] = [...pointers.values()], d = Math.hypot(a.x-b.x,a.y-b.y);
    zoomAt(d/gesture.d, (a.x+b.x)/2, (a.y+b.y)/2); gesture.d = d; return;
  }
  if (Math.hypot(e.clientX-gesture.sx, e.clientY-gesture.sy) > 9) gesture.moved = true;
  if (gesture.type==='paint') { const [wx,wy] = toWorld(e.clientX,e.clientY); paint(plotAt(wx,wy)); }
  else if (gesture.type==='pan' && gesture.moved) { cam.x -= (e.clientX-gesture.x)/cam.z; cam.y -= (e.clientY-gesture.y)/cam.z; clampCam(); }
  gesture.x = e.clientX; gesture.y = e.clientY;
});
function endPointer(e) {
  pointers.delete(e.pointerId);
  const g = gesture;
  if (pointers.size) { if (g && g.type==='pinch') gesture = { type:'none' }; return; }
  gesture = null;
  if (e.type==='pointerup' && g && !g.moved && (g.type==='pan' || (g.type==='paint' && !g.painted))) tap(e.clientX,e.clientY);
}
cv.addEventListener('pointerup', endPointer);
cv.addEventListener('pointercancel', endPointer);
cv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.deltaY<0?1.12:.89, e.clientX, e.clientY); }, { passive:false });
window.addEventListener('keydown', e => { if (e.key==='Escape') closePanel(); });

/* ---------- mulai ---------- */
function start(hot) {
  const r = store ? load(store) : { state:newState(), from:'new' };
  S = hot && hot.save ? decode(hot.save) || r.state : r.state;
  const away = r.from==='new' ? null : offlineSummary();
  ensureQuests(); fillOrders(); resolveAll();
  $('avatar').src = icon('avatar');
  document.querySelectorAll('[data-ic]').forEach(el => el.src = icon(el.dataset.ic));
  buildGround(); resize(); focusFarm(); hud(); doSave();
  window.addEventListener('resize', () => resize());
  document.addEventListener('visibilitychange', () => { if (document.hidden) doSave(); });
  window.addEventListener('pagehide', doSave);
  window.claude?.hot?.snapshot(() => ({ save:encode(S) }));
  if (r.from==='backup') toast('Save utama rusak, dipulihkan dari cadangan', true);
  if (r.from==='corrupt') toast('Save lama rusak, mulai baru', true);
  if (away && (away.crops||away.animals||away.goods)) open_('welcome', away);
  let last = 0, acc = 0;
  const loop = t => {
    requestAnimationFrame(loop);
    if (t-last < 10) return; // maks ~60 FPS di layar 120 Hz
    acc += t-last; last = t;
    if (acc > 500) { acc = 0; resolveAll(); fillOrders(); ensureQuests(); hud(); tickPanel(); }
    render(t);
  };
  requestAnimationFrame(loop);
  setInterval(doSave, 8000);
}
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
