/* ===== DUNIA: peta, kamera, gambar, sentuhan ===== */
const MAP_N = 20;
const PLOT_I = 6, PLOT_J = 7;
const PLACES = {
  greenhouse:{ i:1, j:4, w:2, d:2, h:70 },
  house:     { i:5, j:2, w:2, d:2, h:85 },
  barn:      { i:9, j:1, w:3, d:2, h:90 },
  bakery:    { i:2, j:8, w:2, d:2, h:78 },
  feedmill:  { i:2, j:12, w:2, d:2, h:80 },
  dairy:     { i:6, j:15, w:2, d:2, h:72 },
  stall:     { i:10, j:14, w:2, d:2, h:64 },
  board:     { i:14, j:15, w:1, d:1, h:62 },
};
const PENS = { chicken:{ i:13, j:2, w:3, d:3 }, cow:{ i:13, j:6.5, w:3, d:3 }, sheep:{ i:13, j:11, w:3, d:3 } };
const PATHS = [[12,0,1,20],[0,6,13,1],[4,6,1,14],[0,12.5,12,1],[4,17,11,1],[6,13,1,2],[12,5.25,4,1],[12,9.75,8,1],[12,14,4,1]];
const POND = { i:17, j:11.5, w:3.6, d:6 };
const RIVER = { i:17.4, j:1, w:1.9, d:7.6 };

const cv = document.getElementById('world'), ctx = cv.getContext('2d');
const cam = { x:0, y:MAP_N*TH/2, z:1 };
let DPR = 1, VW = 0, VH = 0, ground = null;
const floaters = [];
let mode = { tool:'hand', seed:null, deco:null };

function seeded(n) { return () => hash(n++); }

/* tanah statis digambar sekali */
function buildGround() {
  const W = 2000, H = 1300, S2 = 1.5;
  const c = document.createElement('canvas'); c.width = W*S2; c.height = H*S2;
  const g = c.getContext('2d'); g.scale(S2,S2); g.translate(W/2, H/2 - MAP_N*TH/2);
  const rnd = seeded(11);
  g.fillStyle = '#8cc94c'; g.fillRect(-W,-H,W*2,H*3);
  for (let i=-14;i<MAP_N+14;i++) for (let j=-14;j<MAP_N+14;j++) if ((i+j)&1) poly(g, diamond(i,j), 'rgba(255,255,190,.07)');
  for (let k=0;k<2600;k++) { const x = rnd()*W-W/2, y = rnd()*H-H/2+MAP_N*TH/2; line(g,x,y,x+(rnd()-.5)*3,y-3-rnd()*3, rnd()<.5?'rgba(60,130,30,.35)':'rgba(220,245,140,.45)', 1.4); }
  for (const [i,j,w,d] of PATHS) poly(g, diamond(i-.07,j-.07,w+.14,d+.14), '#c99a57');
  for (const [i,j,w,d] of PATHS) poly(g, diamond(i+.03,j+.03,w-.06,d-.06), '#ecc884');
  for (let k=0;k<700;k++) { const [i,j,w,d] = PATHS[Math.floor(rnd()*PATHS.length)], p = iso(i+rnd()*w, j+rnd()*d); ell(g,p[0],p[1],1+rnd()*2,.8+rnd(),'rgba(160,110,50,.35)'); }
  for (const t of Object.values(PENS)) poly(g, diamond(t.i,t.j,t.w,t.d), '#d9ac69', '#b98c4e', 2);
  for (const q of [POND, RIVER]) {
    const pts = (m) => [[q.i-m,q.j+.6],[q.i+.6,q.j-m],[q.i+q.w-.6,q.j-m],[q.i+q.w+m,q.j+.6],[q.i+q.w+m,q.j+q.d-.6],[q.i+q.w-.6,q.j+q.d+m],[q.i+.6,q.j+q.d+m],[q.i-m,q.j+q.d-.6]].map(a=>iso(...a));
    poly(g, pts(.3), '#a9a294'); poly(g, pts(.05), '#2f9fd4'); poly(g, pts(-.3), '#4cc0e8');
    const r2 = seeded(q === POND ? 90 : 190);
    for (let k=0;k<22;k++) { const side = r2()<.5; const p = iso(side?q.i+r2()*q.w:(r2()<.5?q.i-.1:q.i+q.w+.1), side?(r2()<.5?q.j-.15:q.j+q.d+.15):q.j+r2()*q.d); rock(g,p[0],p[1],.45+r2()*.3); }
  }
  for (const [a,b] of [[18,12.5],[19.5,13],[18.6,16.3],[19.8,15.5]]) { const p = iso(a,b); ell(g,p[0],p[1],11,6,'#4fae45',OUT); ell(g,p[0]+2,p[1]-2,3,2,'#ffd9e8'); }
  /* dermaga & jembatan */
  poly(g, diamond(16.4,14,1.8,.9,8), '#c98a4b', OUT, 1.5);
  for (let k=1;k<6;k++) line(g,...iso(16.4+k*.3,14,8),...iso(16.4+k*.3,14.9,8),'#8a5530',1.5);
  const bz = u => 6 + Math.sin(u*Math.PI)*12;
  for (let k=0;k<8;k++) { const u=k/8, a=17+u*2.8, b=17+(k+1)/8*2.8; poly(g,[iso(a,4.2,bz(u)),iso(b,4.2,bz(u+1/8)),iso(b,5.4,bz(u+1/8)),iso(a,5.4,bz(u))], k%2?'#c98a4b':'#b97c40', OUT); }
  for (const jj of [4.2,5.4]) { let prev=null; for (let k=0;k<=4;k++) { const u=k/4, base=iso(17+u*2.8,jj,bz(u)), top=iso(17+u*2.8,jj,bz(u)+14); line(g,...base,...top,'#8a5530',3); if (prev) line(g,...prev,...top,'#a86f3e',3); prev=top; } }
  /* bunga liar */
  for (let k=0;k<170;k++) { const p = iso(rnd()*24-2, rnd()*24-2); const col = ['#fff','#ffd23a','#ff8fb0','#c79bf5'][Math.floor(rnd()*4)]; ell(g,p[0],p[1],2,1.6,col); ell(g,p[0]+5,p[1]+2,1.6,1.3,col); }
  /* pohon di tepi belakang tidak pernah menutupi objek lain: tempel permanen di tanah */
  for (const o of SCENERY.filter(isBaked).sort((a,b) => a.i+a.j-b.i-b.j)) blit(g, scenerySprite(o), ...iso(o.i,o.j), o.s);
  ground = { c, W, H, S:S2, x:-W/2, y:MAP_N*TH/2-H/2 };
  buildStatics();
}

/* pohon & semak di sekeliling */
const SCENERY = (() => {
  const list = [], rnd = seeded(500);
  const near = (i,j,o,m) => i>o.i-m && i<o.i+o.w+m && j>o.j-m && j<o.j+o.d+m;
  for (let i=-10;i<MAP_N+10;i+=1.25) for (let j=-10;j<MAP_N+10;j+=1.25) {
    const a = i+(rnd()-.5)*.8, b = j+(rnd()-.5)*.8, inside = a>0.3 && a<MAP_N-.3 && b>.3 && b<MAP_N-.3;
    if (inside || near(a,b,POND,1) || near(a,b,RIVER,1) || near(a,b,{i:12,j:0,w:1,d:20},1.3)) continue;
    if (rnd() < .12) continue;
    const r = rnd();
    list.push({ i:a, j:b, t: r<.55?'pine':r<.85?'oak':r<.93?'bush':'rock', s:.85+rnd()*.35, f: r>.55&&r<.62?'#ff9a1f':null });
  }
  for (const [i,j,t] of [[.6,2,'oak'],[4,1,'oak'],[8,.6,'pine'],[.7,10.6,'pine'],[.8,15,'oak'],[1.2,18,'pine'],[3,19,'bush'],[8,19.2,'bush'],[11,19,'oak'],[16.5,.8,'pine'],[16.3,19,'bush'],[7.6,4.7,'bush'],[11.4,4.4,'bush'],[9,13.7,'bush'],[1,7.6,'bush'],[16.4,9,'bush']])
    list.push({ i, j, t, s:.95, f: t==='oak'?'#e5392f':null });
  return list;
})();

/* sprite pohon/semak/batu: satu per jenis, diskalakan saat digambar */
const sceneryCache = {};
function scenerySprite(o) {
  const flower = o.i>5 ? '#fff' : '#ffd23a';
  const key = o.t + (o.t==='oak' ? o.f||'' : o.t==='bush' ? flower : '');
  return sceneryCache[key] = sceneryCache[key] || makeSprite(-38,-85,38,20, 3, g =>
    o.t==='pine' ? pine(g,0,0) : o.t==='oak' ? oak(g,0,0,1,o.f) : o.t==='bush' ? bush(g,0,0,1,flower) : rock(g,0,0));
}
function isBaked(o) {
  if (o.i >= 0 && o.j >= 0) return false;
  if (Math.abs(o.i+.6) < 3 && Math.abs(o.j-4.4) < 3) return false; // dekat air terjun
  const [x,y] = iso(o.i,o.j);
  return Math.abs(x) < 950 && y > -240 && y < 940;                 // muat di kanvas tanah
}

function fenceRun(items, i0,j0,i1,j1, color='#b57a3f', gap=null) {
  const len = Math.hypot(i1-i0,j1-j0), n = Math.max(1,Math.round(len));
  for (let k=0;k<n;k++) {
    const a = [i0+(i1-i0)*k/n, j0+(j1-j0)*k/n], b = [i0+(i1-i0)*(k+1)/n, j0+(j1-j0)*(k+1)/n];
    if (gap === k) continue;
    const p = iso(...a), q = iso(...b);
    items.push({ d:(a[0]+a[1]+b[0]+b[1])/2,
      box:[Math.min(p[0],q[0])-6, Math.min(p[1],q[1])-24, Math.max(p[0],q[0])+6, Math.max(p[1],q[1])+4], draw:g => {
      for (const z of [8,14]) line(g,p[0],p[1]-z,q[0],q[1]-z,color,3);
      for (const r of [p,q]) { line(g,r[0],r[1],r[0],r[1]-18,shade(color,-.2),4.5); ell(g,r[0],r[1]-18,3,1.8,shade(color,.3)); }
    }});
  }
}
const FENCES = [];
for (const t of Object.values(PENS)) {
  fenceRun(FENCES,t.i,t.j,t.i+t.w,t.j); fenceRun(FENCES,t.i,t.j,t.i,t.j+t.d,'#b57a3f',1);
  fenceRun(FENCES,t.i+t.w,t.j,t.i+t.w,t.j+t.d); fenceRun(FENCES,t.i,t.j+t.d,t.i+t.w,t.j+t.d);
}
fenceRun(FENCES,5.6,6.75,11.9,6.75,'#e8dcc0'); fenceRun(FENCES,5.6,12.3,11.9,12.3,'#e8dcc0',3);
fenceRun(FENCES,5.45,6.9,5.45,12.2,'#e8dcc0',2);
fenceRun(FENCES,16.6,11.2,16.6,13.6,'#c98a4b'); fenceRun(FENCES,16.6,15.3,16.6,18,'#c98a4b'); fenceRun(FENCES,17,18,20.6,18,'#c98a4b');

/* objek diam: disiapkan dan diurutkan SEKALI saja */
let STATICS = [];
const boxAt = (x,y,w,up,down) => [x-w, y-up, x+w, y+down];
function buildStatics() {
  const list = FENCES.slice();
  for (const o of SCENERY) if (!isBaked(o)) {
    const [x,y] = iso(o.i,o.j), s = scenerySprite(o);
    list.push({ d:o.i+o.j, box:boxAt(x,y,38*o.s,85*o.s,20*o.s), draw:g => blit(g,s,x,y,o.s) });
  }
  const fixed = (d, at, draw) => { const [x,y] = iso(...at); list.push({ d, box:boxAt(x,y,30,60,20), draw:g => draw(g,x,y) }); };
  fixed(19, [12.5,6.2], (g,x,y) => drawDeco(g,'scarecrow',x,y,0));
  fixed(30.2, [14.6,13.6], (g,x,y) => crate(g,x,y,'#f5831f'));
  fixed(30.2, [1.6,11], (g,x,y) => crate(g,x,y,'#5cb03c'));
  STATICS = list.sort((a,b) => a.d-b.d);
}

/* posisi hewan berkeliaran */
const walkers = {};
function walker(a, idx, now, dt) {
  const pen = PENS[a.type];
  let w = walkers[a.id];
  if (!w) { const sx = pen.i+.6+(idx%3)*.85, sy = pen.j+.7+Math.floor(idx/3)*1.3; w = walkers[a.id] = { i:sx, j:sy, ti:sx, tj:sy, next:now+Math.random()*4000, dir:1 }; }
  if (now > w.next) { w.ti = pen.i+.45+Math.random()*(pen.w-.9); w.tj = pen.j+.45+Math.random()*(pen.d-.9); w.next = now+3000+Math.random()*6000; }
  const di = w.ti-w.i, dj = w.tj-w.j, m = Math.hypot(di,dj);
  if (m > .03) { const step = Math.min(m, dt*.0002); w.i += di/m*step; w.j += dj/m*step; if (Math.abs(di-dj)>.05) w.dir = di-dj>0?1:-1; }
  return w;
}

function bubble(g, x, y, ic, t, color='#fff8e6') {
  y += Math.sin(t/280 + x)*2.5;
  ell(g,x,y,15,15,color,'#a8743c'); poly(g,[[x-5,y+13],[x,y+21],[x+5,y+13]],color);
  const img = imgOf(ic); if (img.complete) g.drawImage(img,x-12,y-12,24,24);
}
const imgs = {};
function imgOf(id) { if (!imgs[id]) { imgs[id] = new Image(); imgs[id].src = icon(id); } return imgs[id]; }
function tag(g, x, y, text, bg='#fff8e6', fg='#5a3418') {
  g.font = '700 11px Fredoka, system-ui, sans-serif'; const w = g.measureText(text).width+12;
  g.fillStyle = bg; g.beginPath(); g.roundRect(x-w/2,y-9,w,18,9); g.fill(); g.strokeStyle='#a8743c'; g.lineWidth=1; g.stroke();
  g.fillStyle = fg; g.textAlign='center'; g.textBaseline='middle'; g.fillText(text,x,y+1);
}
const fmtTime = ms => { const s = Math.max(0,Math.ceil(ms/1000)); return s>=3600 ? Math.floor(s/3600)+'j '+Math.floor(s%3600/60)+'m' : s>=60 ? Math.floor(s/60)+'m '+String(s%60).padStart(2,'0')+'dtk' : s+' dtk'; };

const plotPos = k => [PLOT_I + k%PLOT_COLS, PLOT_J + Math.floor(k/PLOT_COLS)];
let selectedPlot = -1;

/* DPR 1 selama kamera bergerak, kembali tajam (maks 1.5) setelah diam */
let lastCam = '', movedAt = 0, lastT = 0;
const baseDPR = () => Math.min(1.5, window.devicePixelRatio || 1);
function applyDPR(v) {
  DPR = v;
  const w = Math.round(VW*v), h = Math.round(VH*v);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
}
const view = { x0:0, y0:0, x1:0, y1:0 };
const seen = b => b[2] > view.x0 && b[0] < view.x1 && b[3] > view.y0 && b[1] < view.y1;

let fallsBack = null;
function drawWaterfall(g, t) {
  const [x,y] = iso(-.6,4.4);
  fallsBack = fallsBack || makeSprite(x-90, y-110, x+90, y+30, 2.5, c => {
    for (const [dx,dy,s] of [[-34,-20,2.2],[30,-28,2.4],[-4,-50,2.6],[-44,8,1.4],[40,2,1.5]]) rock(c,x+dx,y+dy,s);
    const gr = c.createLinearGradient(0,y-70,0,y); gr.addColorStop(0,'#bdeeff'); gr.addColorStop(1,'#3fb4e4');
    poly(c,[[x-14,y-66],[x+14,y-66],[x+20,y],[x-20,y]],gr);
  });
  blit(g, fallsBack);
  for (let k=0;k<6;k++) { const p=((t/900)+k/6)%1; line(g,x-10+k*4,y-64+p*56,x-10+k*4,y-52+p*56,'rgba(255,255,255,.85)',2); }
  ell(g,x,y+4,34,13,'#4cc0e8'); for (let k=0;k<5;k++) ball(g,x-20+k*10,y+1+Math.sin(t/200+k)*2,6,'#e9fbff');
}

function render(t) {
  const now = clock(), g = ctx, dt = Math.min(100, t-lastT); lastT = t;
  const camKey = cam.x+','+cam.y+','+cam.z;
  if (camKey !== lastCam) { if (lastCam) movedAt = t; lastCam = camKey; }
  applyDPR(movedAt && t-movedAt < 200 ? Math.min(1, baseDPR()) : baseDPR());

  const m = 40; // margin aman (satuan dunia)
  view.x0 = cam.x - VW/2/cam.z - m; view.x1 = cam.x + VW/2/cam.z + m;
  view.y0 = cam.y - VH/2/cam.z - m; view.y1 = cam.y + VH/2/cam.z + m;

  g.setTransform(1,0,0,1,0,0);
  if (view.x0 < ground.x || view.x1 > ground.x+ground.W || view.y0 < ground.y || view.y1 > ground.y+ground.H) { g.fillStyle = '#8cc94c'; g.fillRect(0,0,cv.width,cv.height); }
  g.setTransform(DPR*cam.z,0,0,DPR*cam.z, DPR*(VW/2-cam.x*cam.z), DPR*(VH/2-cam.y*cam.z));
  /* hanya potongan tanah yang terlihat */
  const gx = Math.max(view.x0, ground.x), gy = Math.max(view.y0, ground.y);
  const gw = Math.min(view.x1, ground.x+ground.W) - gx, gh = Math.min(view.y1, ground.y+ground.H) - gy;
  if (gw > 0 && gh > 0) g.drawImage(ground.c, (gx-ground.x)*ground.S, (gy-ground.y)*ground.S, gw*ground.S, gh*ground.S, gx, gy, gw, gh);
  /* kilau air */
  for (let k=0;k<14;k++) { const q = k<9?POND:RIVER, p = iso(q.i+.5+hash(k*3)*(q.w-1), q.j+.6+hash(k*7)*(q.d-1.2)); if (!seen([p[0],p[1],p[0],p[1]])) continue; const a = (Math.sin(t/600+k*1.7)+1)/2; line(g,p[0]-6*a,p[1],p[0]+6*a,p[1],`rgba(255,255,255,${.6*a})`,1.6); }

  /* objek dinamis: hanya yang terlihat yang dimasukkan */
  const items = [];
  const add = (d, box, draw) => { if (seen(box)) items.push({ d, draw }); };
  const [fx0,fy0] = iso(-.6,4.4);
  add(-3, boxAt(fx0,fy0,90,110,30), g => drawWaterfall(g,t));

  const ready = [];
  for (const [id,o] of Object.entries(PLACES)) {
    const b = S.buildings[id];
    add(o.i+o.w/2+o.j+o.d/2 + .3, buildingBox(o), g => {
      poly(g, diamond(o.i-.12,o.j-.12,o.w+.24,o.d+.24), 'rgba(60,80,20,.2)');
      if (b && !b.open) { g.globalAlpha = .42; drawBuilding(g,id,o); BUILD_FX[id]?.(g,o.i,o.j,t,false); g.globalAlpha = 1; const [x,y]=iso(o.i+o.w/2,o.j+o.d/2,40); bubble(g,x,y,'lock',t); tag(g,x,y+34,BUILDINGS[id].name+' · Lv'+BUILDINGS[id].lvl); return; }
      drawBuilding(g,id,o);
      BUILD_FX[id]?.(g,o.i,o.j,t, b && b.queue.length && b.queue[b.queue.length-1].readyAt>now);
      const [x,y] = iso(o.i+o.w/2,o.j+o.d/2,o.h+12);
      if (b) { const q = b.queue[0]; if (q && q.readyAt<=now) bubble(g,x,y,q.r,t); else if (q) tag(g,x,y+8,fmtTime(q.readyAt-now)); }
      if (id==='board' && S.orders.some(o => !o.wait && Object.entries(o.want).every(([k,n])=>have(k)>=n))) bubble(g,x,y-4,'order',t,'#d8ffc4');
      if (id==='house' && S.explore && S.explore.readyAt<=now) bubble(g,x,y,'bag',t,'#d8ffc4');
    });
  }
  /* lahan */
  for (let k=0;k<S.plots.length;k++) {
    const p = S.plots[k], [i,j] = plotPos(k), [cx,cy] = iso(i+.5,j+.5), box = boxAt(cx,cy,48,70,24);
    if (!seen(box)) continue;
    if (!p.open) {
      const next = EXPANSIONS[S.expansion], mine = next && next.cells.some(([c,r])=>r*PLOT_COLS+c===k);
      add(i+j-.6, box, g => { poly(g, diamond(i+.08,j+.08,.84,.84), mine?'rgba(255,230,150,.55)':'rgba(70,120,40,.3)', mine?'#b9883c':'rgba(50,90,30,.45)', 1.5); if (mine) { line(g,cx-6,cy,cx+6,cy,'#8a5a20',3); line(g,cx,cy-4,cx,cy+4,'#8a5a20',3); } else bush(g,cx,cy+3,.45); });
      continue;
    }
    const st = stageOf(p, now);
    add(i+j+.01, box, g => {
      drawPlot(g,i,j,p,st,t);
      if (k===selectedPlot) poly(g, diamond(i+.02,j+.02,.96,.96,6), null, '#fff', 3);
    });
    if (p.crop && st===4) ready.push({ k, i, j, p });
  }
  /* dekorasi */
  DECO_SPOTS.forEach(([i,j],n) => {
    const type = S.decos[n], [x,y] = iso(i+.5,j+.5), box = boxAt(x,y,50,95,30);
    if (type) add(i+j+1, box, g => drawDeco(g,type,x,y,t));
    else if (mode.tool==='deco') add(i+j+1, box, g => { poly(g,diamond(i+.1,j+.1,.8,.8),'rgba(255,255,255,.4)','#fff',2); line(g,x-6,y,x+6,y,'#fff',3); line(g,x,y-5,x,y+5,'#fff',3); });
  });
  const [px,py] = iso(12.45,13.4);
  add(27.3, boxAt(px,py,20,60,10), g => farmer(g,px,py,t));
  const count = {};
  for (const a of S.animals) {
    const idx = count[a.type] = (count[a.type]||0)+1, w = walker(a, idx-1, t, dt), [x,y] = iso(w.i,w.j);
    add(w.i+w.j, boxAt(x,y,30,75,12), g => { animal(g,a.type,x,y,t+a.id*400,w.dir);
      const st = animalState(a,now);
      if (st==='ready') bubble(g,x,y-48,ANIMALS[a.type].product,t,'#d8ffc4'); else if (st==='hungry') bubble(g,x,y-48,ANIMALS[a.type].feed,t,'#ffe2d0'); });
  }
  for (const [type,pen] of Object.entries(PENS)) {
    const [x,y] = iso(pen.i+pen.w, pen.j+pen.d), n = count[type]||0;
    add(pen.i+pen.w+pen.j+pen.d-.2, boxAt(x,y,70,12,14), g => tag(g, x, y+2, ANIMALS[type].name+' '+n+'/'+S.pens[type] + (S.level<ANIMALS[type].lvl?' · Lv'+ANIMALS[type].lvl:'')));
  }
  items.sort((a,b) => a.d-b.d);
  /* gabungkan dengan daftar statis yang sudah terurut */
  let k = 0;
  for (const s of STATICS) {
    while (k < items.length && items[k].d < s.d) items[k++].draw(g);
    if (seen(s.box)) s.draw(g);
  }
  while (k < items.length) items[k++].draw(g);

  for (const r of ready) { const [x,y] = iso(r.i+.5,r.j+.5,38); const a=(Math.sin(t/220+r.k)+1)/2; sparkle(g,x+10,y+a*3,3+a*3,'#fff'); if (mode.tool==='hand' || mode.tool==='harvest') sparkle(g,x-9,y+12-a*3,2+a*2,'#ffe45c'); }
  if (selectedPlot>=0 && S.plots[selectedPlot].crop) { const [i,j]=plotPos(selectedPlot), p=S.plots[selectedPlot], [x,y]=iso(i+.5,j+.5,48); if (progress(p,now)<1) tag(g,x,y,fmtTime(p.readyAt-now)); }

  for (let k=floaters.length-1;k>=0;k--) {
    const f = floaters[k], a = (t-f.t)/1300;
    if (a>=1) { floaters.splice(k,1); continue; }
    g.globalAlpha = a>.7 ? (1-a)/.3 : 1; tag(g,f.x,f.y-a*44,f.text,f.bg||'#fff8e6'); g.globalAlpha = 1;
  }
  drawWeather(g, weatherAt(now), t);
}
function drawWeather(g, w, t) {
  g.setTransform(DPR,0,0,DPR,0,0);
  if (w==='rain') { g.fillStyle='rgba(60,90,150,.12)'; g.fillRect(0,0,VW,VH); for (let k=0;k<90;k++) { const x=(hash(k)*VW+t*.08)%VW, y=(hash(k+99)*VH+t*.55)%VH; line(g,x,y,x-3,y+11,'rgba(220,240,255,.55)',1.3); } }
  if (w==='cold') { g.fillStyle='rgba(170,215,255,.13)'; g.fillRect(0,0,VW,VH); for (let k=0;k<55;k++) { const x=(hash(k)*VW+Math.sin(t/900+k)*22+VW)%VW, y=(hash(k+99)*VH+t*.035)%VH; ell(g,x,y,2,2,'rgba(255,255,255,.85)'); } }
  if (w==='cloudy') { g.fillStyle='rgba(90,100,120,.07)'; g.fillRect(0,0,VW,VH); }
}
function floatAt(wx, wy, text, bg) { floaters.push({ x:wx, y:wy, text, t:performance.now(), bg }); }

/* ---------- kamera ---------- */
function fitZoom() { return Math.max(VW/1320, VH/720); }
function clampCam() {
  const zmin = Math.max(VW/1750, VH/1100, .3);
  cam.z = Math.min(2.6, Math.max(zmin, cam.z));
  cam.x = Math.min(600, Math.max(-600, cam.x));
  cam.y = Math.min(MAP_N*TH+20, Math.max(0, cam.y));
}
function resize() {
  VW = window.innerWidth; VH = window.innerHeight;
  applyDPR(baseDPR()); clampCam();
}
function focusFarm() {
  cam.z = Math.max(fitZoom(), Math.min(1.35, VW/800));
  const [x,y] = iso(PLOT_I+2.5, PLOT_J+2.5); cam.x = x; cam.y = y;
  clampCam();
}
function zoomAt(f, sx=VW/2, sy=VH/2) {
  const wx = cam.x+(sx-VW/2)/cam.z, wy = cam.y+(sy-VH/2)/cam.z;
  cam.z *= f; clampCam();
  cam.x = wx-(sx-VW/2)/cam.z; cam.y = wy-(sy-VH/2)/cam.z; clampCam();
}

/* ---------- apa yang disentuh ---------- */
const toWorld = (sx,sy) => [cam.x+(sx-VW/2)/cam.z, cam.y+(sy-VH/2)/cam.z];
function tileAt(wx,wy) { return [(wx/(TW/2)+wy/(TH/2))/2, (wy/(TH/2)-wx/(TW/2))/2]; }
function plotAt(wx,wy) {
  const [i,j] = tileAt(wx,wy+4), c = Math.floor(i-PLOT_I), r = Math.floor(j-PLOT_J);
  return c>=0 && c<PLOT_COLS && r>=0 && r<PLOT_ROWS ? r*PLOT_COLS+c : -1;
}
function hitTest(wx,wy) {
  /* hewan dulu (kecil, paling depan) */
  let best = null;
  for (const a of S.animals) { const w = walkers[a.id]; if (!w) continue; const [x,y] = iso(w.i,w.j);
    const bubbleUp = animalState(a)!=='busy' ? 66 : 36;
    if (Math.abs(wx-x)<22 && wy<y+8 && wy>y-bubbleUp && (!best || w.i+w.j > best.d)) best = { type:'animal', id:a.id, d:w.i+w.j }; }
  if (best) return best;
  if (mode.tool==='deco') { const [i,j] = tileAt(wx,wy); const n = DECO_SPOTS.findIndex(([a,b]) => i>=a && i<a+1 && j>=b && j<b+1); if (n>=0) return { type:'deco', id:n }; }
  const k = plotAt(wx,wy);
  if (k>=0) return { type:'plot', id:k };
  const places = Object.entries(PLACES).sort((a,b) => (b[1].i+b[1].j)-(a[1].i+a[1].j));
  for (const [id,o] of places) {
    const l = iso(o.i,o.j+o.d)[0], r = iso(o.i+o.w,o.j)[0], bot = iso(o.i+o.w,o.j+o.d)[1], top = iso(o.i+o.w/2,o.j+o.d/2,o.h+28)[1];
    if (wx>l && wx<r && wy<bot && wy>top) return { type:'place', id };
  }
  const [i,j] = tileAt(wx,wy);
  for (const [type,p] of Object.entries(PENS)) if (i>p.i && i<p.i+p.w && j>p.j && j<p.j+p.d) return { type:'pen', id:type };
  const d = DECO_SPOTS.findIndex(([a,b],n) => S.decos[n] && i>=a && i<a+1 && j>=b && j<b+1);
  if (d>=0) return { type:'deco', id:d };
  return null;
}
