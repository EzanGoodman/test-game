/* ===== SENI PROSEDURAL (semua gambar original, digambar di canvas) ===== */
const TW = 64, TH = 32, TAU = Math.PI*2;
const iso = (i, j, z=0) => [(i-j)*TW/2, (i+j)*TH/2 - z];
const OUT = 'rgba(70,40,20,.55)';

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const ch = s => { let v = (n>>s)&255; v = f < 0 ? v*(1+f) : v+(255-v)*f; return Math.round(v); };
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
function poly(g, pts, fill, stroke, lw=1) {
  g.beginPath(); pts.forEach((p,k) => k ? g.lineTo(p[0],p[1]) : g.moveTo(p[0],p[1])); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
function ell(g, x, y, rx, ry, fill, stroke, rot=0) {
  g.beginPath(); g.ellipse(x, y, Math.max(.1,rx), Math.max(.1,ry), rot, 0, TAU);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1; g.stroke(); }
}
/* ---------- sprite cache: digambar sekali ke canvas kecil, lalu cukup drawImage ---------- */
function makeSprite(x0, y0, x1, y1, scale, draw) {
  const c = document.createElement('canvas');
  c.width = Math.ceil((x1-x0)*scale); c.height = Math.ceil((y1-y0)*scale);
  const g = c.getContext('2d'); g.setTransform(scale,0,0,scale,-x0*scale,-y0*scale);
  draw(g);
  return { c, x0, y0, w:c.width/scale, h:c.height/scale };
}
const blit = (g, s, x=0, y=0, k=1) => g.drawImage(s.c, x+s.x0*k, y+s.y0*k, s.w*k, s.h*k);

/* gradasi bola hanya dibuat sekali per kombinasi warna + ukuran */
const balls = new Map();
function ball(g, x, y, r, color, ry=r) {
  const rx = Math.round(r*4)/4 || .25, rv = Math.round(ry*4)/4 || .25, key = color+'|'+rx+'|'+rv;
  let s = balls.get(key);
  if (!s) {
    s = makeSprite(-rx-1, -rv-1, rx+1, rv+1, 4, c => {
      const gr = c.createRadialGradient(-rx*.35, -rv*.4, rx*.1, 0, 0, Math.max(rx,rv)*1.05);
      gr.addColorStop(0, shade(color,.45)); gr.addColorStop(.5, color); gr.addColorStop(1, shade(color,-.3));
      ell(c, 0, 0, rx, rv, gr, OUT);
    });
    balls.set(key, s);
  }
  blit(g, s, x, y);
}
const glows = {};
function glow(g, x, y, radius, rgb, alpha) {
  const key = rgb+alpha;
  glows[key] = glows[key] || makeSprite(-32,-32,32,32, 1, c => {
    const a = c.createRadialGradient(0,0,2,0,0,32); a.addColorStop(0,`rgba(${rgb},${alpha})`); a.addColorStop(1,`rgba(${rgb},0)`);
    ell(c,0,0,32,32,a);
  });
  blit(g, glows[key], x, y, radius/32);
}
function line(g, x1,y1,x2,y2, color, w) { g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke(); }
const shadow = (g,x,y,rx,ry=rx*.45) => ell(g, x, y, rx, ry, 'rgba(40,60,20,.22)');
const diamond = (i,j,w=1,d=1,z=0) => [iso(i,j,z), iso(i+w,j,z), iso(i+w,j+d,z), iso(i,j+d,z)];

/* ---------- alam ---------- */
function pine(g, x, y, s=1) {
  shadow(g, x, y, 17*s);
  g.fillStyle = '#7a4a26'; g.fillRect(x-3*s, y-10*s, 6*s, 11*s);
  for (let k=0;k<3;k++) {
    const w = (20-k*4.5)*s, b = y-(8+k*13)*s, t = b-24*s;
    poly(g, [[x,t],[x+w,b],[x,b+5*s],[x-w,b]], '#2f8a3c', 'rgba(20,70,30,.5)');
    poly(g, [[x,t],[x-w,b],[x,b+5*s]], '#46a84a');
  }
}
function oak(g, x, y, s=1, fruit) {
  shadow(g, x, y, 20*s);
  poly(g, [[x-5*s,y],[x-3*s,y-20*s],[x+3*s,y-20*s],[x+5*s,y]], '#8a5530', OUT);
  for (const [dx,dy,r] of [[-12,-26,13],[12,-26,13],[0,-38,16],[0,-24,14]]) ball(g, x+dx*s, y+dy*s, r*s, '#55ab38');
  if (fruit) for (const [dx,dy] of [[-12,-28],[9,-36],[3,-22],[14,-24],[-3,-42]]) ball(g, x+dx*s, y+dy*s, 3.2*s, fruit);
}
function bush(g, x, y, s=1, flower) {
  shadow(g, x, y, 12*s);
  ball(g, x-6*s, y-5*s, 7*s, '#4e9e35'); ball(g, x+6*s, y-5*s, 7*s, '#5cb03c'); ball(g, x, y-9*s, 8*s, '#67bd42');
  if (flower) for (const [dx,dy] of [[-7,-8],[2,-13],[7,-5]]) ball(g, x+dx*s, y+dy*s, 2.4*s, flower);
}
function rock(g, x, y, s=1) {
  poly(g, [[x-14*s,y],[x-10*s,y-12*s],[x+2*s,y-16*s],[x+13*s,y-8*s],[x+11*s,y+2*s],[x-2*s,y+5*s]], '#a9a294', OUT);
  poly(g, [[x-10*s,y-12*s],[x+2*s,y-16*s],[x+13*s,y-8*s],[x-1*s,y-6*s]], '#c9c3b4');
}

/* ---------- tanaman ---------- */
function leaf(g, x, y, len, ang, color) {
  ell(g, x+Math.cos(ang)*len/2, y+Math.sin(ang)*len/2, len/2, len/4.2, color, 'rgba(30,80,20,.45)', ang);
}
function sparkle(g, x, y, r, color='#fff') {
  poly(g, [[x,y-r],[x+r*.28,y-r*.28],[x+r,y],[x+r*.28,y+r*.28],[x,y+r],[x-r*.28,y+r*.28],[x-r,y],[x-r*.28,y-r*.28]], color);
}
/* buah/hasil panen, pusat (x,y), ukuran r */
function produce(g, crop, variant, x, y, r, t=0) {
  const v = variant ? VARIANTS[crop][variant] : null;
  let col = v ? v.color : CROPS[crop].color;
  if (v && v.fx==='rainbow') col = '#ff6fb5';
  const fx = v && v.fx;
  if (fx==='ember') glow(g, x, y, r*2.4, '255,130,20', .65);
  else if (fx==='glow') glow(g, x, y, r*2.4, '255,240,140', .7);
  switch (crop) {
    case 'wheat':
      for (const dx of [-.55,0,.55]) {
        line(g, x+dx*r*.6, y+r*1.1, x+dx*r, y-r*.4, shade(col,-.25), r*.18);
        for (let k=0;k<4;k++) { const yy = y-r*.9+k*r*.34; ell(g, x+dx*r-r*.17, yy, r*.14, r*.26, col, OUT, -.5); ell(g, x+dx*r+r*.17, yy, r*.14, r*.26, col, OUT, .5); }
      } break;
    case 'carrot':
      poly(g, [[x-r*.62,y-r*.5],[x,y-r*.75],[x+r*.62,y-r*.5],[x,y+r*1.25]], col, OUT);
      line(g, x-r*.3,y-r*.1, x+r*.05,y, shade(col,-.3), r*.1); line(g, x+r*.3,y+r*.3, x,y+r*.42, shade(col,-.3), r*.1);
      for (const a of [-2.2,-1.57,-.9]) leaf(g, x, y-r*.6, r*.9, a, '#4cae35'); break;
    case 'corn':
      ball(g, x, y, r*.55, col, r*1.05);
      if (fx==='rainbow') ['#ff5252','#ffb01f','#47c95a','#4aa8ff','#a45cf0'].forEach((c,k)=>{ for (const dx of [-.25,.2]) ell(g, x+dx*r, y-r*.65+k*r*.3, r*.16, r*.14, c); });
      else for (let k=-2;k<=2;k++) line(g, x-r*.4, y+k*r*.3, x+r*.4, y+k*r*.3, shade(col,-.2), r*.07);
      leaf(g, x, y+r, r*1.6, -2.1, '#5fb83a'); leaf(g, x, y+r, r*1.6, -1.05, '#4aa532'); break;
    case 'tomato':
      ball(g, x, y, r, col, r*.88);
      for (let k=0;k<5;k++) leaf(g, x, y-r*.72, r*.65, k*TAU/5, '#3f9a2e'); break;
    case 'strawberry':
      g.beginPath();
      if (fx==='heart') { g.moveTo(x,y+r); g.bezierCurveTo(x-r*1.7,y,x-r*.8,y-r*1.3,x,y-r*.45); g.bezierCurveTo(x+r*.8,y-r*1.3,x+r*1.7,y,x,y+r); }
      else { g.moveTo(x,y+r*1.05); g.bezierCurveTo(x-r*1.4,y,x-r*.9,y-r*.95,x,y-r*.6); g.bezierCurveTo(x+r*.9,y-r*.95,x+r*1.4,y,x,y+r*1.05); }
      g.fillStyle = col; g.fill(); g.strokeStyle = OUT; g.lineWidth = 1; g.stroke();
      for (const [dx,dy] of [[-.4,-.1],[.4,-.1],[0,.2],[-.2,.55],[.25,.5]]) ell(g,x+dx*r,y+dy*r,r*.08,r*.11,fx==='frost'?'#e0577f':'#ffe58a');
      for (const a of [.4,1.57,2.74]) leaf(g, x, y-r*.65, r*.65, a, '#3f9a2e'); break;
    case 'blueberry':
      for (const [dx,dy] of [[-.55,.1],[.55,.1],[0,-.45],[0,.45]]) { ball(g, x+dx*r, y+dy*r, r*.55, col); ell(g,x+dx*r,y+dy*r-r*.2,r*.14,r*.1,shade(col,-.4)); } break;
    case 'pumpkin':
      ball(g, x-r*.55, y, r*.62, col, r*.75); ball(g, x+r*.55, y, r*.62, col, r*.75); ball(g, x, y+r*.05, r*.7, col, r*.82);
      line(g, x, y-r*.7, x+r*.15, y-r*1.1, '#5b7a25', r*.24); leaf(g, x, y-r*.75, r*.8, -.3, '#57a832'); break;
    case 'lavender':
      if (fx==='ember' || fx==='crystal') {
        for (let k=0;k<6;k++) { const a = k*TAU/6 - 1.57, px = x+Math.cos(a)*r*.8, py = y+Math.sin(a)*r*.7;
          poly(g, [[x,y],[px-Math.sin(a)*r*.3,py+Math.cos(a)*r*.3],[x+Math.cos(a)*r*1.35,y+Math.sin(a)*r*1.2],[px+Math.sin(a)*r*.3,py-Math.cos(a)*r*.3]], k%2?col:shade(col,.25), OUT); }
        ball(g, x, y, r*.35, fx==='ember'?'#ffd23a':'#fff0ff');
      } else for (let k=0;k<6;k++) { const yy = y+r*.7-k*r*.33, w = r*(.5-k*.05); ball(g, x-w*.5, yy, w*.65, col); ball(g, x+w*.5, yy-r*.1, w*.65, col); }
      break;
  }
  if (fx==='crystal' && crop!=='lavender') for (const [dx,dy,h] of [[-.8,.2,.9],[.8,0,1.1]]) poly(g, [[x+dx*r,y+dy*r-h*r*.7],[x+dx*r+r*.25,y+dy*r],[x+dx*r,y+dy*r+r*.25],[x+dx*r-r*.25,y+dy*r]], 'rgba(150,240,255,.85)', '#2b90b8');
  if (fx==='frost') { for (const dx of [-.7,0,.7]) poly(g, [[x+dx*r-r*.18,y-r*.7],[x+dx*r,y-r*1.45],[x+dx*r+r*.18,y-r*.7]], '#e6fbff', '#77c4e0'); }
  if (fx==='gem') sparkle(g, x, y-r*.2, r*.5, '#ffe0e6');
  if (fx) for (let k=0;k<3;k++) { const a = t/700 + k*2.1; const s = (Math.sin(t/240+k*2)+1.3)/2; sparkle(g, x+Math.cos(a)*r*1.5, y+Math.sin(a)*r*1.1, r*.28*s, fx==='ember'?'#ffd34d':'#fff'); }
}

/* satu tanaman di satu titik */
function sapling(g, crop, variant, stage, x, y, s, t) {
  const c = CROPS[crop], sway = Math.sin(t/650 + x*.13)*1.1;
  if (stage===0) { ell(g,x,y,5*s,2.8*s,'#6f4222'); ell(g,x,y-1.5*s,2.4*s,1.8*s,'#e8c27a',OUT); return; }
  if (stage===1) { line(g,x,y,x+sway*.4,y-6*s,'#3f8f2b',1.6*s); leaf(g,x+sway*.4,y-6*s,7*s,-2.6,'#7ad04a'); leaf(g,x+sway*.4,y-6*s,7*s,-.5,'#8bdc55'); return; }
  const k = stage===2 ? .72 : 1, h = s*k;
  const fx = variant && VARIANTS[crop][variant].fx;
  const green = '#489f31', green2 = '#62bb3d';
  switch (c.kind) {
    case 'grain':
      for (const d of [-5,0,5]) line(g,x+d*.4*s,y,x+d*h+sway,y-14*h,stage===4?'#c9a13a':green,1.5*s);
      if (stage>=3) produce(g,crop,variant,x+sway,y-17*h,6.5*s,t);
      else for (const d of [-5,0,5]) leaf(g,x,y-5*h,10*h,-1.57+d*.12,green2);
      break;
    case 'stalk':
      line(g,x,y,x+sway,y-24*h,green,2.6*s);
      for (const [yy,a] of [[-6,-2.7],[-10,-.4],[-16,-2.4],[-20,-.8]]) leaf(g,x+sway*.5,y+yy*h,13*h,a,green2);
      if (stage===4) produce(g,crop,variant,x+4*s+sway,y-16*s,6*s,t);
      else if (stage===3) { ell(g,x+3*s,y-13*s,2.5*s,5*s,'#a8d65a',OUT); ell(g,x+sway,y-25*s,2*s,4*s,'#e7d17a'); }
      break;
    case 'root':
      for (const a of [-2.6,-2.05,-1.57,-1.1,-.55]) leaf(g,x,y-2*h,(15+(a===-1.57?4:0))*h,a+sway*.03,a<-1.6?green2:green);
      if (stage===4) produce(g,crop,variant,x,y-3*s,6.2*s,t);
      else if (stage===3) ell(g,x,y-1,4*s,2.6*s,variant?VARIANTS[crop][variant].color:c.color,OUT);
      break;
    case 'gourd':
      for (const a of [-2.9,-2.2,-.9,-.25,.4,2.7]) leaf(g,x,y-3*h,14*h,a,a<0?green2:green);
      if (stage===4) produce(g,crop,variant,x,y-7*s,(fx==='giant'?13:8.5)*s,t);
      else if (stage===3) ball(g,x,y-5*s,5*s,'#c4c94a');
      break;
    case 'flower':
      for (const d of [-6,0,6]) {
        line(g,x+d*.3*s,y,x+d*h+sway,y-(d?13:18)*h,green,1.4*s); leaf(g,x,y-2*h,10*h,-1.57+d*.14,green2);
        if (stage===4) { if (!fx || !d) produce(g,crop,variant,x+d*s+sway,y-(d?15:21)*s,(fx?7:4.6)*s,t); }
        else if (stage===3) ell(g,x+d*h+sway,y-(d?14:19)*h,2*s,3.5*s,'#b7a2d8',OUT);
      }
      break;
    default: { // bush, low, berry
      const low = c.kind==='low', H = low?.65:1;
      ball(g,x-4*h+sway*.3,y-6*h*H,6*h,green); ball(g,x+4*h+sway*.3,y-6*h*H,6*h,green2); ball(g,x+sway*.5,y-11*h*H,6.5*h,green2);
      const pts = [[-5,-6],[5,-7],[0,-13]];
      if (stage===4) {
        if (fx==='giant') produce(g,crop,variant,x+sway*.5,y-10*s,9*s,t);
        else pts.forEach(([dx,dy]) => produce(g,crop,variant,x+dx*s+sway*.4,y+dy*s*H,3.8*s,t));
      } else if (stage===3) pts.forEach(([dx,dy]) => ball(g,x+dx*s,y+dy*s*H,2.4*s,'#b9d45a'));
    }
  }
}

function drawSoil(g, soilColor, fertile) {
  const top = diamond(.04,.04,.92,.92,5), base = diamond(.04,.04,.92,.92,0);
  poly(g, [top[3],top[2],base[2],base[3]], '#8a5a30', OUT);
  poly(g, [top[1],top[2],base[2],base[1]], '#6f4626', OUT);
  poly(g, top, '#c08a4e', OUT);
  poly(g, diamond(.11,.11,.78,.78,5), soilColor);
  for (const o of [.3,.5,.7]) { const a = iso(.16,o,5), b = iso(.84,o,5); line(g,a[0],a[1],b[0],b[1],'rgba(50,25,8,.3)',2); }
  if (fertile) for (const [a,b] of [[.2,.55],[.6,.2],[.75,.75]]) { const q = iso(a,b,5); ell(g,q[0],q[1],1.4,1,'#f0d27a'); }
}
const cropSpots = (crop, variant) => CROPS[crop].kind==='gourd' || (variant && VARIANTS[crop][variant].fx==='giant')
  ? { scale:1.25, at:[[.5,.55]] } : { scale:.9, at:[[.32,.32],[.7,.34],[.34,.72],[.72,.72]] };

/* tanah dan tanaman di-cache terpisah, supaya tanaman tetap bisa bergoyang */
const plotSprites = new Map();
function plotSprite(key, draw) {
  let s = plotSprites.get(key);
  if (!s) { s = makeSprite(-52,-60,52,44, 3, draw); plotSprites.set(key, s); }
  return s;
}
function drawPlot(g, i, j, p, stage, t) {
  const [x,y] = iso(i,j);
  const color = p.watered && p.crop ? '#6b3f22' : p.soil ? '#80491f' : '#9a6232';
  blit(g, plotSprite('soil|'+color+'|'+p.soil, c => drawSoil(c, color, p.soil)), x, y);
  if (!p.crop) return;
  const crop = p.crop, variant = stage>=3 ? p.variant || null : null, spots = cropSpots(crop, variant);
  const sway = stage ? Math.sin(t/650 + (i*3+j)*1.3)*.9 : 0;
  blit(g, plotSprite(crop+'|'+variant+'|'+stage, c => spots.at.forEach(([a,b]) => { const q = iso(a,b,5); sapling(c, crop, variant, stage, q[0], q[1], spots.scale, 0); })), x+sway, y);
  /* kilau varian langka tetap bergerak */
  if (variant && stage===4) for (let k=0;k<3;k++) { const a = t/700 + k*2.1 + i, s = (Math.sin(t/240+k*2+j)+1.3)/2; sparkle(g, x+Math.cos(a)*18, y+2+Math.sin(a)*10, 3*s, VARIANTS[crop][variant].fx==='ember'?'#ffd34d':'#fff'); }
}

/* ---------- bangunan ---------- */
/* titik pada dinding kiri-depan (L) / kanan-depan (R): u 0..1, z tinggi */
function faces(i,j,w,d) {
  return { L:(u,z)=>iso(i+u*w, j+d, z), R:(u,z)=>iso(i+w, j+d-u*d, z) };
}
function wallPanel(g, F, u0,u1,z0,z1, fill, frame='#fff1d6') {
  poly(g, [F(u0,z0),F(u1,z0),F(u1,z1),F(u0,z1)], fill, frame, 2);
}
function walls(g,i,j,w,d,h,color) {
  const f = faces(i,j,w,d);
  poly(g, [f.L(0,0),f.L(1,0),f.L(1,h),f.L(0,h)], color, OUT);
  poly(g, [f.R(0,0),f.R(1,0),f.R(1,h),f.R(0,h)], shade(color,-.16), OUT);
  poly(g, [f.L(0,0),f.L(1,0),f.L(1,6),f.L(0,6)], '#9d9384', OUT);
  poly(g, [f.R(0,0),f.R(1,0),f.R(1,6),f.R(0,6)], '#857c70', OUT);
  return f;
}
/* atap pelana, bubungan sejajar sumbu i */
function gable(g,i,j,w,d,h,rise,color,wall) {
  const o = .18, m = j+d/2;
  poly(g, [iso(i+w,j,h), iso(i+w,j+d,h), iso(i+w,m,h+rise)], shade(wall,-.16), OUT);
  poly(g, [iso(i-o,j-o,h-4), iso(i+w+o,j-o,h-4), iso(i+w+o,m,h+rise), iso(i-o,m,h+rise)], shade(color,-.22), OUT);
  const a = iso(i-o,j+d+o,h-4), b = iso(i+w+o,j+d+o,h-4), c = iso(i+w+o,m,h+rise), e = iso(i-o,m,h+rise);
  poly(g, [a,b,c,e], color, OUT);
  for (let k=1;k<5;k++) { const u=k/5; line(g, a[0]+(e[0]-a[0])*u, a[1]+(e[1]-a[1])*u, b[0]+(c[0]-b[0])*u, b[1]+(c[1]-b[1])*u, shade(color,-.18), 1.5); }
  line(g, b[0],b[1],c[0],c[1], shade(color,.45), 4); line(g, e[0],e[1],c[0],c[1], shade(color,.3), 4);
}
function crate(g,x,y,fruit) {
  poly(g, [[x-10,y-9],[x,y-4],[x,y+6],[x-10,y+1]], '#b57a3f', OUT);
  poly(g, [[x+10,y-9],[x,y-4],[x,y+6],[x+10,y+1]], '#94602e', OUT);
  poly(g, [[x-10,y-9],[x,y-14],[x+10,y-9],[x,y-4]], '#6b4522', OUT);
  if (fruit) for (const [dx,dy] of [[-4,-10],[3,-11],[0,-7]]) ball(g,x+dx,y+dy,3.4,fruit);
}
function smoke(g,x,y,t) {
  for (let k=0;k<3;k++) { const p = ((t/2600)+k/3)%1; ell(g, x+Math.sin(p*5+k)*5, y-p*34, 4+p*7, 3+p*6, `rgba(255,255,255,${.8*(1-p)})`); }
}
function chimney(g,i,j,z) {
  const [x,y] = iso(i,j,z);
  g.fillStyle = '#d8cbb5'; g.fillRect(x-6,y-18,12,20); g.strokeStyle = OUT; g.strokeRect(x-6,y-18,12,20);
  g.fillStyle = '#8d8070'; g.fillRect(x-8,y-23,16,6);
}
const chimneySmoke = (g,i,j,z,t) => { const [x,y] = iso(i,j,z); smoke(g,x,y-26,t); };

/* BUILD = bagian diam (di-cache jadi sprite), BUILD_FX = bagian bergerak */
const BUILD = {
  house(g,i,j) {
    const f = walls(g,i,j,2,2,46,'#f5e3c0');
    wallPanel(g,f.L,.6,.84,0,30,'#8a5530'); wallPanel(g,f.L,.14,.4,16,32,'#7fd0ee');
    wallPanel(g,f.R,.18,.42,16,32,'#6dbfe0'); wallPanel(g,f.R,.6,.84,16,32,'#6dbfe0');
    gable(g,i,j,2,2,46,32,'#d9533a','#f5e3c0'); chimney(g,i+.45,j+.6,70);
    const [x,y] = iso(i+.55,j+2.25); bush(g,x,y,.7,'#ff6b8a');
  },
  barn(g,i,j) {
    const f = walls(g,i,j,3,2,48,'#c93c32');
    wallPanel(g,f.R,.28,.72,0,34,'#a82e28','#fff');
    line(g,...f.R(.28,0),...f.R(.72,34),'#fff',2); line(g,...f.R(.72,0),...f.R(.28,34),'#fff',2);
    for (const u of [.12,.42,.72]) wallPanel(g,f.L,u,u+.16,18,32,'#5a3a30','#fff');
    gable(g,i,j,3,2,48,36,'#6d6478','#c93c32');
    const [wx,wy] = iso(i+3,j+1,58); ell(g,wx,wy,6,7,'#5a3a30','#fff');
    const [sx,sy] = iso(i+3.55,j+.3);
    shadow(g,sx,sy,22);
    const gr = g.createLinearGradient(sx-17,0,sx+17,0); gr.addColorStop(0,'#e8665a'); gr.addColorStop(1,'#9e2c28');
    g.fillStyle = gr; g.fillRect(sx-16,sy-96,32,94); ell(g,sx,sy-2,16,7,'#9e2c28');
    for (const z of [30,62]) line(g,sx-16,sy-z,sx+16,sy-z,'#f3d9c0',2);
    ell(g,sx,sy-96,17,13,'#dcd6cc',OUT);
    const [hx,hy] = iso(i+.3,j+2.45); for (const [dx,dy] of [[0,0],[17,7],[8,-6]]) ball(g,hx+dx,hy+dy-6,10,'#e8b93c',7);
  },
  greenhouse(g,i,j) {
    walls(g,i,j,2,2,8,'#a86f3e');
    const f = faces(i,j,2,2);
    for (const F of [f.L,f.R]) {
      for (let k=0;k<4;k++) { const p = F((k+.5)/4, 10); bush(g,p[0],p[1]-1,.55,k%2?'#ff5964':'#ffd23a'); }
      poly(g,[F(0,8),F(1,8),F(1,42),F(0,42)],'rgba(160,225,255,.42)','#f4ead2',2.5);
      for (let k=1;k<4;k++) line(g,...F(k/4,8),...F(k/4,42),'#f4ead2',1.8);
    }
    const m = j+1;
    poly(g,[iso(i,j,42),iso(i+2,j,42),iso(i+2,m,66),iso(i,m,66)],'rgba(120,200,245,.6)','#f4ead2',2);
    poly(g,[iso(i,j+2,42),iso(i+2,j+2,42),iso(i+2,m,66),iso(i,m,66)],'rgba(175,232,255,.62)','#f4ead2',2.5);
    poly(g,[iso(i+2,j,42),iso(i+2,j+2,42),iso(i+2,m,66)],'rgba(140,215,250,.55)','#f4ead2',2.5);
    for (let k=1;k<4;k++) line(g,...iso(i+k*.5,j+2,42),...iso(i+k*.5,m,66),'#f4ead2',1.8);
  },
  bakery(g,i,j) {
    const f = walls(g,i,j,2,2,42,'#f1dcae');
    wallPanel(g,f.R,.2,.8,0,28,'#5b321c','#b98a55');
    const o = f.R(.5,8); ell(g,o[0],o[1],7,6,'#ff9d2e'); ell(g,o[0],o[1]+2,4,4,'#ffe06a');
    wallPanel(g,f.L,.15,.4,14,30,'#7fd0ee'); wallPanel(g,f.L,.6,.85,14,30,'#7fd0ee');
    gable(g,i,j,2,2,42,30,'#66708f','#f1dcae'); chimney(g,i+.5,j+.55,66);
    const [x,y] = iso(i+1.1,j+2,52); ell(g,x,y,13,11,'#fff0c8',OUT); ell(g,x,y+1,9,5.5,'#d18a35',OUT);
    crate(g,...iso(i+2.35,j+1.6),'#d99a48');
  },
  feedmill(g,i,j) {
    const f = walls(g,i,j,2,2,44,'#c8894c');
    for (let k=1;k<6;k++) line(g,...f.L(k/6,6),...f.L(k/6,44),'rgba(80,45,20,.35)',1.5);
    wallPanel(g,f.L,.35,.65,0,26,'#6e4225'); wallPanel(g,f.R,.3,.7,16,32,'#6dbfe0');
    gable(g,i,j,2,2,44,28,'#4f9a58','#c8894c');
    const [sx,sy] = iso(i+.6,j+2.4); ball(g,sx,sy-9,8,'#d9b77c',10); ball(g,sx+13,sy-4,8,'#cfa968',9);
  },
  dairy(g,i,j) {
    const f = walls(g,i,j,2,2,40,'#e8eef2');
    wallPanel(g,f.L,.55,.83,0,27,'#3f7fbf'); wallPanel(g,f.L,.15,.4,14,28,'#8ad6f0','#3f7fbf');
    wallPanel(g,f.R,.2,.45,14,28,'#8ad6f0','#3f7fbf'); wallPanel(g,f.R,.6,.85,14,28,'#8ad6f0','#3f7fbf');
    gable(g,i,j,2,2,40,26,'#3f86d0','#e8eef2'); chimney(g,i+.5,j+.6,58);
    const [x,y] = iso(i+2.3,j+.5);
    const gr = g.createLinearGradient(x-14,0,x+14,0); gr.addColorStop(0,'#f4f7f9'); gr.addColorStop(1,'#93a7b5');
    g.fillStyle = gr; g.fillRect(x-13,y-50,26,46); ell(g,x,y-4,13,6,'#93a7b5'); ell(g,x,y-50,13,7,'#e8eef2',OUT);
    line(g,x-13,y-30,x+13,y-30,'#3f86d0',3);
  },
  stall(g,i,j) {
    const post = (a,b,h) => { line(g,...iso(a,b,0),...iso(a,b,h),'#8a5530',4.5); };
    post(i+.15,j+.25,50); post(i+1.85,j+.25,50);
    walls(g,i+.1,j+.95,1.8,.8,22,'#b57a3f');
    const goods = ['#e5392f','#ffd23a','#5cb03c','#f5831f','#8a54c9'];
    for (let k=0;k<5;k++) { const p = iso(i+.3+k*.35,j+1.3,24); for (const d of [-4,3]) ball(g,p[0]+d,p[1]+(d>0?1:-2),4.3,goods[k]); }
    post(i+.15,j+1.75,44); post(i+1.85,j+1.75,44);
    for (let k=0;k<8;k++) {
      const a = i+k*.25, col = k%2?'#fff4e4':'#e2483d';
      poly(g,[iso(a,j+.1,62),iso(a+.25,j+.1,62),iso(a+.25,j+2,42),iso(a,j+2,42)],col,OUT);
      const p = iso(a+.125,j+2,42); ell(g,p[0],p[1],5,5,col);
    }
    crate(g,...iso(i+2.35,j+1.5),'#e5392f');
  },
  board(g,i,j) {
    const [x,y] = iso(i+.5,j+.5);
    shadow(g,x,y,26);
    g.fillStyle='#7a4a26'; g.fillRect(x-22,y-44,5,45); g.fillRect(x+17,y-44,5,45);
    g.fillStyle='#b57a3f'; g.fillRect(x-24,y-46,48,32); g.strokeStyle=OUT; g.strokeRect(x-24,y-46,48,32);
    for (const [dx,dy,w,h] of [[-19,-42,13,16],[-3,-40,11,21],[10,-43,11,15]]) { g.fillStyle='#fff3d4'; g.fillRect(x+dx,y+dy,w,h); ell(g,x+dx+w/2,y+dy+2,1.6,1.6,'#d9533a'); for (let k=6;k<h-2;k+=4) line(g,x+dx+2,y+dy+k,x+dx+w-2,y+dy+k,'#b79b6a',1); }
    poly(g,[[x-30,y-45],[x,y-62],[x+30,y-45]],'#8a4a2e',OUT);
  },
};

const BUILD_FX = {
  house(g,i,j,t) { chimneySmoke(g,i+.45,j+.6,70,t); },
  bakery(g,i,j,t,active) { if (active) chimneySmoke(g,i+.5,j+.55,66,t); },
  dairy(g,i,j,t,active) { if (active) chimneySmoke(g,i+.5,j+.6,58,t); },
  feedmill(g,i,j,t,active) {
    const [x,y] = iso(i+2.05,j+1,56), a0 = active ? t/600 : .5;
    for (let k=0;k<4;k++) { const a = a0+k*TAU/4; poly(g,[[x,y],[x+Math.cos(a-.13)*30,y+Math.sin(a-.13)*30],[x+Math.cos(a+.22)*28,y+Math.sin(a+.22)*28]],'#f6ecd4',OUT); }
    ball(g,x,y,4.5,'#8a5530');
  },
};
const buildSprites = {};
function buildingBox(o) {
  return [(o.i-o.j-o.d)*TW/2-40, (o.i+o.j)*TH/2-125, (o.i+o.w-o.j)*TW/2+75, (o.i+o.w+o.j+o.d)*TH/2+40];
}
function drawBuilding(g, id, o) {
  buildSprites[id] = buildSprites[id] || makeSprite(...buildingBox(o), 2.5, c => BUILD[id](c,o.i,o.j));
  blit(g, buildSprites[id]);
}

/* ---------- dekorasi ---------- */
const DECO_DRAW = {
  flowerbed(g,x,y) { poly(g,[[x-22,y],[x,y-11],[x+22,y],[x,y+11]],'#9a6232',OUT); ['#ff6b8a','#ffd23a','#fff','#b57cf0','#ff6b8a'].forEach((c,k)=>{ const dx=[-12,0,12,-4,7][k], dy=[0,-5,0,4,4][k]; line(g,x+dx,y+dy,x+dx,y+dy-7,'#3f8f2b',2); for(let a=0;a<5;a++) ell(g,x+dx+Math.cos(a*1.26)*3,y+dy-9+Math.sin(a*1.26)*3,2.4,2.4,c); ell(g,x+dx,y+dy-9,1.8,1.8,'#ffb01f'); }); },
  bench(g,x,y) { shadow(g,x,y,22); line(g,x-18,y-8,x-18,y+2,'#6e4225',4); line(g,x+16,y+2,x+16,y+12,'#6e4225',4); poly(g,[[x-22,y-10],[x-14,y-14],[x+22,y+4],[x+14,y+8]],'#c98a4b',OUT); poly(g,[[x-14,y-28],[x+22,y-10],[x+22,y-2],[x-14,y-20]],'#b57a3f',OUT); },
  lamp(g,x,y) { shadow(g,x,y,9); line(g,x,y,x,y-42,'#3c3a46',4); glow(g,x,y-48,26,'255,220,110',.55); poly(g,[[x-7,y-55],[x+7,y-55],[x+5,y-42],[x-5,y-42]],'#ffe07a','#3c3a46',2); poly(g,[[x-9,y-55],[x,y-63],[x+9,y-55]],'#3c3a46'); },
  hay(g,x,y) { shadow(g,x,y,22); ball(g,x-10,y-8,12,'#e8b93c',10); ball(g,x+10,y-6,12,'#e0ac30',10); ball(g,x,y-18,11,'#f0c448',9); },
  tree(g,x,y) { oak(g,x,y,1,'#e5392f'); },
  fountain(g,x,y,t) { shadow(g,x,y+3,30); ell(g,x,y-4,28,14,'#c9c3b4',OUT); ell(g,x,y-7,23,10,'#4bc0e8'); g.fillStyle='#b8b1a2'; g.fillRect(x-4,y-28,8,22); ell(g,x,y-28,11,5,'#d9d3c5',OUT); for(let k=0;k<8;k++){ const p=((t/900)+k/8)%1, d=k%2?1:-1; ell(g,x+d*p*(8+k),y-34-Math.sin(p*3.14)*12+p*26,2.2,2.6,'rgba(190,240,255,.95)'); } },
  windmill(g,x,y,t) { shadow(g,x,y,24); poly(g,[[x-17,y],[x-10,y-62],[x+10,y-62],[x+17,y],[x,y+7]],'#f0e2c4',OUT); poly(g,[[x-13,y-61],[x,y-78],[x+13,y-61]],'#d9533a',OUT); g.fillStyle='#8a5530'; g.fillRect(x-5,y-14,10,17); for(let k=0;k<4;k++){ const a=t/900+k*TAU/4; poly(g,[[x,y-60],[x+Math.cos(a-.1)*36,y-60+Math.sin(a-.1)*36],[x+Math.cos(a+.26)*34,y-60+Math.sin(a+.26)*34]],'#fff6e0',OUT); } ball(g,x,y-60,4,'#8a5530'); },
  scarecrow(g,x,y) { shadow(g,x,y,13); line(g,x,y,x,y-28,'#8a5530',4); line(g,x-17,y-25,x+17,y-27,'#8a5530',4); poly(g,[[x-10,y-30],[x+10,y-30],[x+8,y-12],[x-8,y-12]],'#3f72c4',OUT); ball(g,x,y-38,8,'#f2d6a0'); ell(g,x-3,y-39,1.2,1.6,'#3b2314'); ell(g,x+3,y-39,1.2,1.6,'#3b2314'); ell(g,x,y-43,13,4.5,'#d9a53c',OUT); ball(g,x,y-47,7,'#e3b04a',5); },
};

const DECO_MOVING = { fountain:true, windmill:true };
const decoSprites = {};
function drawDeco(g, type, x, y, t) {
  if (DECO_MOVING[type]) return DECO_DRAW[type](g,x,y,t);
  decoSprites[type] = decoSprites[type] || makeSprite(-45,-90,45,30, 3, c => DECO_DRAW[type](c,0,0,0));
  blit(g, decoSprites[type], x, y);
}

/* ---------- hewan & petani ---------- */
function animal(g, type, x, y, t, dir, s=1) {
  g.save(); g.translate(x,y); g.scale(dir*s,s);
  const bob = Math.sin(t/300)*.8;
  shadow(g,0,0,type==='chicken'?9:17);
  if (type==='chicken') {
    line(g,-3,-4,-3,0,'#f29a1f',2); line(g,3,-4,3,0,'#f29a1f',2);
    ball(g,-1,-10+bob,10,'#fff8ec',8); poly(g,[[-9,-12+bob],[-16,-19+bob],[-8,-6+bob]],'#f4ead6',OUT);
    ball(g,6,-18+bob,6,'#fff8ec'); for (const d of [3,6,9]) ell(g,d,-24+bob,2,2.4,'#e5392f');
    poly(g,[[11,-19+bob],[16,-17+bob],[11,-15+bob]],'#ffb01f',OUT); ell(g,8,-19+bob,1.3,1.6,'#33231a');
    ell(g,-2,-9+bob,5,3.4,'#efe2c8',OUT);
  } else {
    const cow = type==='cow', body = cow?'#fdfaf3':'#f6f0e2';
    for (const d of [-11,-5,6,11]) line(g,d,-9,d,-1,cow?'#e9e2d5':'#5a4636',4.5);
    if (cow) {
      ball(g,-1,-17+bob,17,body,11);
      for (const [a,b,rx,ry] of [[-9,-19,6,5],[5,-14,5,4],[2,-24,4,3]]) ell(g,a,b+bob,rx,ry,'#3a3130');
      line(g,-17,-19+bob,-20,-9,'#3a3130',2); ell(g,-2,-7+bob,5,3,'#f6a7ad');
    } else {
      for (const [a,b,r] of [[-10,-16,8],[-2,-22,9],[8,-20,8],[-4,-13,9],[6,-13,8]]) ball(g,a,b+bob,r,body);
    }
    const hx = 15, hy = -24+bob;
    ell(g,hx-7,hy-4,4.5,2.4,cow?'#3a3130':'#c9a58a',OUT,-.4); ell(g,hx+7,hy-4,4.5,2.4,cow?'#fdfaf3':'#c9a58a',OUT,.4);
    ball(g,hx,hy,8,cow?'#fdfaf3':'#e8c7a6',9);
    if (cow) { line(g,hx-4,hy-8,hx-5,hy-12,'#e8d5a0',2.5); line(g,hx+4,hy-8,hx+5,hy-12,'#e8d5a0',2.5); ell(g,hx+1,hy+5,6.5,4,'#f6a7ad',OUT); }
    else for (const [a,b] of [[-3,-8],[2,-10],[6,-7]]) ball(g,hx+a,hy+b,4,body);
    ell(g,hx-3,hy-1,1.4,1.8,'#2b1d14'); ell(g,hx+3,hy-1,1.4,1.8,'#2b1d14');
  }
  g.restore();
}
function farmer(g,x,y,t) {
  const b = Math.sin(t/400);
  shadow(g,x,y,11);
  line(g,x-4,y-10,x-4,y-1,'#6e4225',5); line(g,x+4,y-10,x+4,y-1,'#6e4225',5);
  poly(g,[[x-9,y-25+b],[x+9,y-25+b],[x+8,y-9],[x-8,y-9]],'#d9533a',OUT);
  poly(g,[[x-7,y-19+b],[x+7,y-19+b],[x+8,y-8],[x-8,y-8]],'#3f72c4',OUT);
  line(g,x-9,y-23+b,x-12,y-14+b,'#f2c49a',3.5); line(g,x+9,y-23+b,x+12,y-14+b,'#f2c49a',3.5);
  ball(g,x,y-33+b,9.5,'#f6cba0'); ell(g,x-3.5,y-33+b,1.3,1.8,'#33231a'); ell(g,x+3.5,y-33+b,1.3,1.8,'#33231a');
  g.beginPath(); g.arc(x,y-30+b,3,.2,2.9); g.strokeStyle='#a2533a'; g.lineWidth=1.3; g.stroke();
  ell(g,x,y-39+b,15,5,'#e3b04a',OUT); ball(g,x,y-43+b,8.5,'#ecc05a',6);
}

/* ---------- ikon barang untuk UI (digambar sekali, di-cache) ---------- */
const iconCache = {};
function icon(id) {
  if (iconCache[id]) return iconCache[id];
  const c = document.createElement('canvas'); c.width = c.height = 96;
  const g = c.getContext('2d'); g.scale(2,2);
  const x = 24, y = 24, it = ITEMS[id];
  const sack = (fill, mark) => { g.beginPath(); g.moveTo(13,14); g.quadraticCurveTo(5,42,14,43); g.lineTo(34,43); g.quadraticCurveTo(43,42,35,14); g.closePath(); g.fillStyle=fill; g.fill(); g.strokeStyle=OUT; g.lineWidth=1.5; g.stroke(); poly(g,[[13,14],[11,6],[20,9],[25,5],[30,9],[38,6],[35,14]],shade(fill,.2),OUT,1.5); mark(); };
  if (it && it.crop) produce(g, it.crop, it.variant, x, y+(it.crop==='carrot'?-3:2), 13);
  else if (id.startsWith('seed:')) { const k = id.slice(5), p = ITEMS[k]; sack(p.variant?'#e7c8f5':'#e6c58c', () => produce(g,p.crop,p.variant,24,29,8)); }
  else if (id.startsWith('feed_')) sack(id==='feed_chicken'?'#f0d27a':id==='feed_cow'?'#b9d49a':'#e6b98f', () => animal(g,id.slice(5),22,39,0,1,.7));
  else if (id==='compost' || id==='magic') sack(id==='magic'?'#b98ae8':'#a98660', () => id==='magic'? (sparkle(g,24,28,10,'#fff'), sparkle(g,32,20,4,'#fff')) : (leaf(g,24,34,16,-2.2,'#63bd3e'), leaf(g,24,34,16,-.9,'#7ad04a')));
  else if (ANIMALS[id]) animal(g,id,id==='chicken'?24:20,41,0,1,id==='chicken'?1.55:1.05);
  else if (DECOS[id]) { const s = id==='windmill'?.48:id==='tree'?.72:id==='lamp'?.65:id==='fountain'?.75:.85; g.translate(24,40); g.scale(s,s); DECO_DRAW[id](g,0,0,0); }
  else switch (id) {
    case 'egg': ball(g,19,27,10,'#fbe6c4',13); ball(g,31,29,9,'#f6d6a5',11); break;
    case 'milk': poly(g,[[17,17],[21,12],[21,6],[29,6],[29,12],[33,17],[33,43],[17,43]],'#f7fbff',OUT,1.5); g.fillStyle='#e2483d'; g.fillRect(21,4,8,4); g.fillStyle='#8ac6f0'; g.fillRect(18,25,14,10); break;
    case 'wool': for (const [a,b,r] of [[16,28,10],[30,28,11],[23,19,11],[24,32,10]]) ball(g,a,b,r,'#f7f1e4'); break;
    case 'flour': sack('#fbf6e9', () => produce(g,'wheat',null,24,29,7)); break;
    case 'bread': ball(g,24,28,19,'#d99240',13); for (const d of [-8,0,8]) line(g,22+d,19,27+d,28,'#f6d49a',3); break;
    case 'cake': poly(g,[[8,20],[30,12],[42,22],[42,35],[20,43],[8,33]],'#c9823f',OUT,1.5); poly(g,[[8,20],[30,12],[42,22],[20,30]],'#fff3dc',OUT,1.5); produce(g,'carrot',null,25,18,6); break;
    case 'jam': poly(g,[[13,15],[35,15],[37,42],[11,42]],'#d9283f',OUT,1.5); poly(g,[[12,8],[36,8],[36,16],[12,16]],'#f0c448',OUT,1.5); g.fillStyle='#fff3dc'; g.fillRect(16,23,16,13); produce(g,'strawberry',null,24,29,5); break;
    case 'pie': ell(g,24,31,19,11,'#b8743a',OUT); ell(g,24,27,18,10,'#e8a648',OUT); ell(g,24,26,13,7,'#f08a1c'); ball(g,24,23,5,'#fff3dc',4); break;
    case 'butter': poly(g,[[7,26],[28,16],[42,23],[42,32],[21,42],[7,34]],'#f3cb45',OUT,1.5); poly(g,[[7,26],[28,16],[42,23],[21,33]],'#ffe581',OUT,1.5); break;
    case 'cheese': poly(g,[[6,30],[30,12],[43,22],[43,36],[6,42]],'#f5b82e',OUT,1.5); poly(g,[[6,30],[30,12],[43,22]],'#ffd75e',OUT,1.5); for (const [a,b,r] of [[15,36,3],[28,30,4],[37,33,2]]) ell(g,a,b,r,r,'#d99a14'); break;
    case 'yogurt': poly(g,[[12,19],[36,19],[32,43],[16,43]],'#c9b6f2',OUT,1.5); ell(g,24,19,12,5,'#fff',OUT); produce(g,'blueberry',null,24,16,7); break;
    case 'coin': ball(g,24,24,19,'#ffc21a'); ell(g,24,24,12,12,null,'#b9770a'); sparkle(g,24,24,9,'#fff0a8'); break;
    case 'water': poly(g,[[12,19],[32,19],[30,41],[14,41]],'#4aa8ee',OUT,1.5); line(g,31,30,43,16,'#4aa8ee',5); line(g,40,12,46,20,'#2f7fc4',4); g.beginPath(); g.arc(22,19,10,3.14,0); g.strokeStyle='#2f7fc4'; g.lineWidth=3.5; g.stroke(); break;
    case 'hand': for (const [a,b,h] of [[15,11,18],[21,7,20],[27,8,20],[33,13,17]]) { line(g,a,b,a,b+h,'#f6cba0',6.5); } ball(g,24,31,12,'#f6cba0',11); line(g,14,32,8,23,'#f6cba0',7); break;
    case 'scythe': line(g,14,43,32,12,'#9a6232',5); g.beginPath(); g.moveTo(32,10); g.quadraticCurveTo(16,0,5,20); g.quadraticCurveTo(18,11,31,17); g.fillStyle='#dfe7ee'; g.fill(); g.strokeStyle=OUT; g.stroke(); break;
    case 'shop': g.translate(24,42); g.scale(.4,.4); BUILD.stall(g,-1,-1); break;
    case 'bag': ball(g,24,29,15,'#b57a3f',14); g.beginPath(); g.arc(24,17,8,3.14,0); g.strokeStyle='#6e4225'; g.lineWidth=4; g.stroke(); g.fillStyle='#8a5530'; g.fillRect(12,22,24,8); ell(g,24,27,3,3,'#f0c448'); break;
    case 'order': g.fillStyle='#b57a3f'; g.fillRect(9,7,30,37); g.fillStyle='#fff3d4'; g.fillRect(12,12,24,29); g.fillStyle='#8a8f99'; g.fillRect(18,4,12,7); for (const k of [19,26,33]) { line(g,16,k,18,k+2,'#4aa532',2); line(g,18,k+2,22,k-3,'#4aa532',2); line(g,25,k,32,k,'#b79b6a',2); } break;
    case 'quest': ball(g,24,24,19,'#ffd23a'); g.beginPath(); for (let k=0;k<10;k++) { const a=k*TAU/10-1.57, r=k%2?6:13; g.lineTo(24+Math.cos(a)*r,24+Math.sin(a)*r); } g.closePath(); g.fillStyle='#fff'; g.fill(); break;
    case 'book': poly(g,[[9,8],[37,8],[37,42],[9,42]],'#a5522f',OUT,1.5); g.fillStyle='#fff3d4'; g.fillRect(13,37,24,5); leaf(g,23,30,16,-2.2,'#7ad04a'); leaf(g,23,30,16,-.9,'#63bd3e'); break;
    case 'deco': DECO_DRAW.flowerbed(g,24,32,0); break;
    case 'gear': for (let k=0;k<8;k++) { const a=k*TAU/8; line(g,24,24,24+Math.cos(a)*18,24+Math.sin(a)*18,'#f4ead2',8); } ell(g,24,24,13,13,'#f4ead2'); ell(g,24,24,5.5,5.5,'#8a5530'); break;
    case 'lock': g.beginPath(); g.arc(24,19,9,3.14,0); g.strokeStyle='#8d8070'; g.lineWidth=5; g.stroke(); g.fillStyle='#f0c448'; g.fillRect(11,19,26,22); ell(g,24,29,4,4,'#8a5530'); break;
    case 'avatar': farmer(g,24,66,0); break;
  }
  return iconCache[id] = c.toDataURL();
}
