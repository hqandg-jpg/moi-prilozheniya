// МодульКит — геометрия. Все детали строятся сразу в положении для печати (Z вверх, стол Z=0).
// A — матрица «печать → сборка» (4x4 по столбцам). Сборка: X ширина, Y глубина (перед Y=0), Z высота, мм.
'use strict';
const G={ready:false,fonts:{}};
const K={t:3.6,bw:4,bt:4,fT:4,pT:2.25,pd:2.4,tong:9.6,ledge:6,key:1.6,gap:.5}; // толщины и глубины, мм
const FONT_LIST=[['russo','Russo One'],['oswald','Oswald'],['mono','JetBrains Mono'],['play','Play'],['unb','Unbounded'],['rubikb','Rubik']];
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));

G.init=async()=>{
  for(const [k] of FONT_LIST) G.fonts[k]=LIB.opentype.parse(b64(FONTS[k].data).buffer);
  const m=await LIB.Manifold({wasmBinary:b64(MANIFOLD_WASM)}); m.setup();
  // учёт временных объектов WASM, чтобы не утекала память
  G.trash=[]; const keep=o=>{ if(Array.isArray(o)) o.forEach(keep); else if(o&&typeof o==='object'&&typeof o.delete==='function') G.trash.push(o); return o; };
  const wrap=(o,names)=>names.forEach(n=>{ const f=o[n]; if(typeof f==='function') o[n]=function(...a){return keep(f.apply(this,a));}; });
  for(const c of [m.Manifold,m.CrossSection]){
    // у самих объектов прототип на уровень глубже: если обернуть только c.prototype, память не освобождается
    wrap(Object.getPrototypeOf(c.prototype),['_ToPolygons','add','subtract','intersect','translate','rotate','scale','transform','mirror','warp','extrude','revolve','offset','simplify','hull','decompose','trimByPlane','asOriginal']);
    wrap(c,['cube','cylinder','sphere','union','difference','intersection','hull','compose','square','circle','ofPolygons','extrude','ofMesh']);
  }
  G.M=m.Manifold; G.C=m.CrossSection; G.M.setCircularSegments?.(0); m.setCircularSegments(40); G.ready=true;
};
const flush=()=>{ for(const o of G.trash){try{o.delete();}catch(e){}} G.trash.length=0; };

/* ---------- 2D ---------- */
const poly=p=>G.C.ofPolygons([p],'NonZero');
const box2=(x0,y0,x1,y1)=>poly([[x0,y0],[x1,y0],[x1,y1],[x0,y1]]);
const oct=(x0,y0,x1,y1,c)=>{ c=Math.max(0,Math.min(c,(x1-x0)/2-.1,(y1-y0)/2-.1)); return c<.05?box2(x0,y0,x1,y1):poly([[x0+c,y0],[x1-c,y0],[x1,y0+c],[x1,y1-c],[x1-c,y1],[x0+c,y1],[x0,y1-c],[x0,y0+c]]); };
const uni2=a=>a.length?G.C.union(a):null;
const ext=(cs,h,z=0)=>cs.extrude(h).translate([0,0,z]);
const exX=(cs,len,x=0)=>cs.extrude(len).transform([0,1,0,0, 0,0,1,0, 1,0,0,0, x,0,0,1]);   // (a,b)→(y,z), вдоль X
const exY=(cs,len,y=0)=>cs.extrude(len).transform([1,0,0,0, 0,0,1,0, 0,-1,0,0, 0,y+len,0,1]); // (a,b)→(x,z), вдоль Y
const cube=(x0,y0,z0,x1,y1,z1)=>G.M.cube([x1-x0,y1-y0,z1-z0]).translate([x0,y0,z0]);

/* ---------- элементы дизайна → многоугольники (мм, центр 0,0, Y вверх) ---------- */
const rot=(p,a)=>{ if(!a) return p; const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180); return p.map(([x,y])=>[x*c-y*s,x*s+y*c]); };
const ngon=(n,r,a=0)=>Array.from({length:n},(_,i)=>{const t=a+i*2*Math.PI/n;return[r*Math.cos(t),r*Math.sin(t)];});
const ribbon=(pts,w)=>pts.slice(1).map((b,i)=>{ const a=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,e=w*.207,ux=dx/l,uy=dy/l,nx=-uy*w/2,ny=ux*w/2; const A=[a[0]-ux*(i?e:0),a[1]-uy*(i?e:0)],B=[b[0]+ux*(i<pts.length-2?e:0),b[1]+uy*(i<pts.length-2?e:0)]; return[[A[0]-nx,A[1]-ny],[B[0]-nx,B[1]-ny],[B[0]+nx,B[1]+ny],[A[0]+nx,A[1]+ny]]; });
function textPolys(txt,font,cap){
  const f=G.fonts[font]||G.fonts.russo, TR=.05, size=cap/((f.charToGlyph('H').getMetrics().yMax||700)/f.unitsPerEm);
  const out=[]; let cur=null; const path=f.getPath(txt,0,0,size,{kerning:false,features:{},letterSpacing:TR}); let px=0,py=0;
  for(const c of path.commands){
    if(c.type==='M'){ cur=[[c.x,-c.y]]; out.push(cur); }
    else if(c.type==='L') cur.push([c.x,-c.y]);
    else if(c.type==='Q') for(let i=1;i<=5;i++){const t=i/5,u=1-t;cur.push([u*u*px+2*u*t*c.x1+t*t*c.x,-(u*u*py+2*u*t*c.y1+t*t*c.y)]);}
    else if(c.type==='C') for(let i=1;i<=6;i++){const t=i/6,u=1-t;cur.push([u*u*u*px+3*u*u*t*c.x1+3*u*t*t*c.x2+t*t*t*c.x,-(u*u*u*py+3*u*u*t*c.y1+3*u*t*t*c.y2+t*t*t*c.y)]);}
    if(c.x!==undefined){px=c.x;py=c.y;}
  }
  if(!out.length) return [];
  let a=1e9,b=-1e9; out.forEach(p=>p.forEach(q=>{a=Math.min(a,q[0]);b=Math.max(b,q[0]);}));
  return out.filter(p=>p.length>2).map(p=>p.map(([x,y])=>[x-(a+b)/2,y-cap/2]));
}
// w,h — размер панели; ctx — {n,label}; flip — зеркально расположить (левая боковина)
G.elem=(e,w,h,ctx={},flip=false)=>{
  const s=e.s/100*h, L=(e.len||30)/100*w, t=e.t||1.2, n=Math.max(1,e.n||3), gap=e.gap||3; let P=[];
  const row=(k,step)=>Array.from({length:k},(_,i)=>(i-(k-1)/2)*step);
  switch(e.type){
    case'text':{ const txt=cap(e.txt,ctx); P=textPolys(txt,e.font,s); let q=0; P.forEach(p=>p.forEach(v=>q=Math.max(q,Math.abs(v[0])))); const lim=w*.485-Math.abs(e.x)/100*w; if(!(e.a%180)&&q>lim&&lim>3){ const k=lim/q; P=P.map(p=>p.map(v=>[v[0]*k,v[1]*k])); } break; }
    case'line': P=[[[-L/2,-t/2],[L/2,-t/2],[L/2,t/2],[-L/2,t/2]]]; break;
    case'jog':{ const k=s/2; P=ribbon([[-L/2,-k],[-k,-k],[k,k],[L/2,k]],t); break; }
    case'stripes':{ const sl=(e.sl??0)/100*s; P=row(n,t+gap).map(x=>[[x-t/2-sl/2,-s/2],[x+t/2-sl/2,-s/2],[x+t/2+sl/2,s/2],[x-t/2+sl/2,s/2]]); break; }
    case'chev': P=row(n,t+gap).map(x=>{const k=s/2;return[[x-t/2-k/2,-k],[x+t/2-k/2,-k],[x+t/2+k/2,0],[x+t/2-k/2,k],[x-t/2-k/2,k],[x-t/2+k/2,0]];}); break;
    case'rect': P=[[[-L/2,-s/2],[L/2,-s/2],[L/2,s/2],[-L/2,s/2]]]; break;
    case'icon': P=G.icon(e.ic,s); break;
    case'tri': P=[ngon(3,s*.58)]; break;
    case'circle': P=[ngon(36,s/2)]; break;
    case'ring': P=[ngon(36,s/2),ngon(36,Math.max(.3,s/2-t)).reverse()]; break;
    case'hex': P=[ngon(6,s/2)]; break;
    case'comb':{ const r=Math.max(1.5,t),dx=r*1.732+gap*.6,dy=dx*.866; const ny=Math.floor((s-2*r)/dy/2),nx=Math.floor((L-2*r)/dx/2);
      for(let j=-ny;j<=ny;j++) for(let i=-nx;i<=nx;i++){const x=i*dx+(j&1?dx/2:0); if(Math.abs(x)+r*.87>L/2+.01) continue; P.push(ngon(6,r,Math.PI/6).map(q=>[q[0]+x,q[1]+j*dy]));} break; }
    case'dots':{ const r=t/2,d=t+gap; const ny=Math.floor((s-t)/d/2),nx=Math.floor((L-t)/d/2); for(let j=-ny;j<=ny;j++)for(let i=-nx;i<=nx;i++)P.push(ngon(16,r).map(q=>[q[0]+i*d,q[1]+j*d])); break; }
    case'frame':{ const c=Math.min(s*.25,6); const o=(k)=>{const a=L/2-k,b=s/2-k,cc=Math.max(.2,c-k*.586);return[[-a+cc,-b],[a-cc,-b],[a,-b+cc],[a,b-cc],[a-cc,b],[-a+cc,b],[-a,b-cc],[-a,-b+cc]];}; P=[o(0),o(t).reverse()]; break; }
  }
  let ang=e.a||0, x=e.x/100*w, y=e.y/100*h; if(flip){ x=-x; if(e.type!=='text'){ P=P.map(p=>p.map(([a,b])=>[-a,b]).reverse()); ang=-ang; } }
  return P.map(p=>rot(p,ang).map(([a,b])=>[a+x,b+y]));
};

/* ---------- панель с рисунком: лицом на стол ---------- */
const inkDepth=S=>({fine:.56,hq:.52,opt:.52,std:.6,str:.6})[S.print.q]||.6;
const LH=S=>({fine:.12,hq:.16,opt:.16,std:.2,str:.2})[S.print.q]||.2;
const layers=(z,S)=>+(.2+Math.round((z-.2)/LH(S))*LH(S)).toFixed(3); // высота, кратная слою
const TN={line:'линия',jog:'ломаная',stripes:'полоска',chev:'шеврон',frame:'рамка',rect:'плашка',circle:'круг',ring:'кольцо',tri:'треугольник',hex:'шестигранник',icon:'значок',comb:'сота',dots:'точка'};
const hits=(a,b,min=.02)=>!!(a&&b)&&a.intersect(b).area()>min;
// {n} — номер, {label} — название ящика, {t1}, {t2}… — другие надписи, свои у каждого ящика
const cap=(txt,ctx)=>String(txt||'').replace(/\{(n|label|t\d+)\}/g,(_,k)=>k==='n'?ctx.n??'01':k==='label'?ctx.label??'':ctx.t?.[k]??'');
/* План рисунка. Цвет не печатается внутри панели: каждый цветной элемент — отдельная вставка.
   back  — буквы и фигуры на общей основе, вставляются сзади в окна и зажаты корпусом;
   front — вставка в карман с лица (большие фигуры, рамки, соприкасающиеся цвета). */
function plan(out,elems,w,h,ctx,S,slot,o={}){
  const parts=S.ink==='parts', lim=out.offset(-1.2,'Miter'), limB=out.offset(-2.2,'Miter'), limCut=out.offset(-(o.cutIn||3),'Miter');
  let cut=null, eng=null; let R=[];
  for(const e0 of elems||[]){ if(e0.off) continue; const e=parts&&e0.t&&['line','jog','frame','ring','stripes','chev'].includes(e0.type)&&(e0.mode||'ink')==='ink'?{...e0,t:Math.max(1.2,e0.t)}:e0;
    const P=G.elem(e,w,h,ctx,o.flip); if(!P.length) continue;
    let c=G.C.ofPolygons(P.map(p=>p.map(([x,y])=>[x,-y]).reverse()),'NonZero'); let mode=e.mode||'ink'; if(mode==='ink'&&S.ink==='eng') mode='eng';
    if(mode==='cut'){ c=c.intersect(limCut); cut=cut?cut.add(c):c; continue; }
    c=c.intersect(lim); R.forEach(r=>r.cs=r.cs.subtract(c));
    if(mode==='eng') eng=eng?eng.add(c):c; else { if(eng) eng=eng.subtract(c); if(+e.c!==slot) R.push({e,cs:c,slot:+e.c,front:(e.fix||o.fix)==='front',name:e.type==='text'?'«'+cap(e.txt,ctx)+'»':TN[e.type]}); }
  }
  const keep=(cut||o.hole)?(cut&&o.hole?cut.add(o.hole):cut||o.hole):null; const near=parts?1.2:0;
  if(keep) R.forEach(r=>r.cs=r.cs.subtract(near?keep.offset(near,'Miter'):keep)); R=R.filter(r=>r.cs.area()>.4);
  const res={cut,eng,ink:{},base:[],front:[],R}; if(!parts){ for(const r of R) res.ink[r.slot]=res.ink[r.slot]?res.ink[r.slot].add(r.cs):r.cs; return res; }
  // соприкасаются разные цвета — обе вставки ставим с лица
  const fronts=()=>{ R.forEach((a,i)=>R.forEach((b,j)=>{ if(j>i&&(a.slot!==b.slot||a.front!==b.front)&&!(a.front&&b.front)&&hits(a.cs.offset(1.5,'Round'),b.cs)) a.front=b.front=true; })); if(o.reserve) R.forEach(r=>{ if(!r.front&&hits(r.cs.offset(1.4,'Round'),o.reserve)) r.front=true; }); };
  const bridge=(I,U)=>{ const b=I.bounds(),cx=(b.min[0]+b.max[0])/2,cy=(b.min[1]+b.max[1])/2,F=400,k=.5,c=[];
    for(const [bar,ax,s] of [[box2(cx-k,-F,cx+k,F),1,1],[box2(cx-k,-F,cx+k,F),1,-1],[box2(-F,cy-k,F,cy+k),0,1],[box2(-F,cy-k,F,cy+k),0,-1]]){ const q=I.intersect(bar); if(q.isEmpty()) continue; const qb=q.bounds(),edge=s>0?qb.max[ax]:qb.min[ax]; let best=null; for(const p of U.intersect(bar).decompose()){ const pb=p.bounds(); const d=s>0?pb.min[ax]-edge:edge-pb.max[ax]; if(d<-1.2||(s>0?pb.max[ax]<=edge:pb.min[ax]>=edge)) continue; if(!best||d<best.d) best={d,pb}; } if(best) c.push({ax,s,len:best.pb.max[ax]-best.pb.min[ax],pb:best.pb}); }
    c.sort((x,y)=>x.len-y.len); if(!c.length) return null; const m=c[0],op=c.find(x=>x.ax===m.ax&&x.s!==m.s&&x.len<m.len*1.7+.3); return{len:m.len,cs:uni2([m,op].filter(Boolean).map(x=>{const a=[...x.pb.min],z=[...x.pb.max];a[x.ax]-=.25;z[x.ax]+=.25;return box2(a[0],a[1],z[0],z[1]);}))}; };
  for(let it=0;it<8;it++){ fronts(); const back=R.filter(r=>!r.front).map(r=>r.cs); let U=back.length?uni2(back):null; if(cut) U=U?U.add(cut):cut; if(!U) break; const comps=out.subtract(U).decompose().sort((x,y)=>y.area()-x.area()).slice(1); let again=false; const br=[];
    for(const I of comps){ const ar=I.area(), own=R.filter(r=>!r.front&&hits(I.offset(.3,'Round'),r.cs)); if(ar<.3){ if(own[0]) own[0].cs=own[0].cs.add(I.offset(.03,'Miter')); continue; } const B=bridge(I,U); if(own.length&&(!B||B.len>4.6||ar>45)&&!own.some(r=>r.e.fix==='back')){ own.forEach(r=>r.front=true); again=true; continue; } if(B) br.push(B.cs); }
    if(again) continue; if(br.length){ const b=uni2(br); R.forEach(r=>{ if(!r.front) r.cs=r.cs.subtract(b); }); if(cut) res.cut=cut=cut.subtract(b); continue; } break; }
  const all=k=>{ const a=R.filter(k).map(r=>r.cs); return a.length?uni2(a):null; };
  const F=all(r=>r.front); let used=null;
  for(const k of [...new Set(R.filter(r=>!r.front).map(r=>r.slot))]){ const ink=all(r=>!r.front&&r.slot===k).intersect(limB); if(ink.isEmpty()) continue; let b=ink.offset(3.2,'Round',2,24).offset(-1.8,'Round',2,24).intersect(lim); const oth=all(r=>!r.front&&r.slot!==k); if(oth) b=b.subtract(oth.offset(1.0,'Round')); if(F) b=b.subtract(F.offset(.8,'Round')); if(cut) b=b.subtract(cut.offset(.7,'Round')); if(o.hole) b=b.subtract(o.hole.offset(o.holeM||.7,'Miter')); if(o.reserve) b=b.subtract(o.reserve); if(used) b=b.subtract(used.offset(.5,'Miter'));
    for(const c of b.decompose()){ const q=ink.intersect(c); if(q.area()<.5) continue; res.base.push({slot:k,base:c,ink:q,name:R.filter(r=>!r.front&&r.slot===k&&hits(r.cs,c,.3)).map(r=>r.name)}); used=used?used.add(c):c; } }
  for(const r of R) if(r.front) for(const c of r.cs.decompose()) if(c.area()>1.5) res.front.push({slot:r.slot,cs:c,name:[r.name]});
  return res;
}
// рёбра натяга: выступают на 0,08 мм за стенку кармана и держат вставку без клея
const grip=(cs,ci)=>{ const add=[]; for(const p of cs.toPolygons()){ let A=0,L=0; const n=p.length,sg=p.map((a,i)=>{const b=p[(i+1)%n];A+=a[0]*b[1]-b[0]*a[1];const l=Math.hypot(b[0]-a[0],b[1]-a[1]);L+=l;return l;}); if(A<=0||L<4) continue; const N=Math.max(3,Math.min(10,Math.round(L/12))); for(let k=0;k<N;k++){ let t=(k+.5)*L/N,i=0; while(t>sg[i]&&i<n-1){t-=sg[i];i++;} const a=p[i],b=p[(i+1)%n],l=sg[i]||1; if(l<2){ const u=p[(i+n-1)%n],v=p[(i+2)%n],an=(x,y)=>Math.atan2(y[1]-x[1],y[0]-x[0]),df=(x,y)=>Math.abs(Math.atan2(Math.sin(x-y),Math.cos(x-y))); if(df(an(u,a),an(a,b))>.5||df(an(a,b),an(b,v))>.5) continue; } const f=l>2?Math.max(.8,Math.min(l-.8,t))/l:.5; const nx=(b[1]-a[1])/l,ny=-(b[0]-a[0])/l,q=.5-(ci+.08); add.push(poly(ngon(12,.5)).translate([a[0]+(b[0]-a[0])*f-nx*q,a[1]+(b[1]-a[1])*f-ny*q])); } } return add.length?cs.add(uni2(add).intersect(cs.offset(ci+.08,'Round'))):cs; };
function decorate(solid,T,out2,elems,w,h,ctx,S,slot,o={}){
  const p=plan(out2,elems,w,h,ctx,S,slot,o), d=inkDepth(S), bodies=[], ins=[]; let base=solid, rec=p.eng; const cut=p.cut&&o.hole?p.cut.add(o.hole):p.cut||o.hole||null;
  for(const k in p.ink){ if(p.ink[k].isEmpty()) continue; rec=rec?rec.add(p.ink[k]):p.ink[k]; bodies.push({slot:+k,man:ext(p.ink[k],d)}); }
  const C=[]; if(rec&&!rec.isEmpty()) C.push(ext(rec,d+.5,-.5)); if(cut&&!cut.isEmpty()) C.push(ext(cut,T+2,-1));
  const ci=S.ci, up=cs=>cs.scale([1,-1]), sk=layers(T>3?1.8:1.16,S), Z=+(.2+Math.floor((T-.2+1e-6)/LH(S))*LH(S)).toFixed(3), dep=layers(T>3?2:1.16,S), fh=dep-.08;
  for(const b of p.base){ C.push(ext(b.ink,sk+1,-.5),ext(b.base,T-sk+1,sk)); const hb=Z-sk-.05; const top=b.ink.offset(-ci,'Miter'); if(top.isEmpty()) continue; ins.push({slot:b.slot,type:'back',name:b.name,Z,man:ext(up(grip(b.base.offset(-ci,'Round'),ci)),hb).add(ext(up(top),Z-hb+.2,hb-.2))}); }
  for(const f of p.front){ const q=f.cs.offset(-ci,'Miter'); if(q.area()<.6) continue; C.push(ext(f.cs,dep+.5,-.5)); ins.push({slot:f.slot,type:'front',name:f.name,Z:fh,man:ext(up(grip(q,ci)),fh)}); }
  if(C.length) base=base.subtract(G.M.union(C));
  bodies.unshift({slot,man:base}); ins.forEach(i=>i.M=[1,0,0,0, 0,-1,0,0, 0,0,-1,0, 0,0,i.Z,1]); return{bodies,ins};
}
const bevel=(cs,h,b)=>{ const k=ext(cs.offset(-b,'Miter'),.01).add(ext(cs,h-b,b)).hull(); return k; };

/* ---------- размеры ---------- */
G.dims=S=>{
  const {W,D,bz}=S, ch=S.ch, m=ch+2.5, d={W,D,bz,ch,m};
  d.kx=bz+10; d.KL=Math.min(110,Math.round(D*.62)); d.TW=W-2*bz-1; d.TD=D-3.5; d.OW=W-2*bz;
  d.sideL=D-K.ledge-10-.4; d.sideC=(10+D-K.ledge)/2; d.lidW=W-2*m; d.lidL=D-K.ledge-.4;
  const off=14.0<bz+5?bz+5:14, p=S.mount.pitch; const sp=p*Math.max(0,Math.floor((W-2*off)/p)); d.hx=sp?[W/2-sp/2,W/2+sp/2]:[W/2];
  if(sp>=3*p&&S.mount.many){ const k=sp/p; const mid=Math.round(k/2); d.hx.splice(1,0,W/2-sp/2+mid*p); }
  let z=0; d.mz=S.mods.map(q=>{const a=z;z+=q.h;return a;}); d.H=z;
  // ряды прорезей: верхний крючок у верха верхнего модуля, дальше вниз шагом сетки
  const top=S.mods.length-1, z0=z-8; d.hz=S.mods.map((q,i)=>{ if(S.mount.type==='none') return null; if(S.mount.type==='screw') return i===top||i===0||S.mount.many?q.h/2+4:null;
    const lo=d.mz[i]+22.7, hi=d.mz[i]+q.h-6.6; const k=Math.ceil((z0-hi)/p-1e-6); const zc=z0-k*p; return zc>=lo-1e-6?+(zc-d.mz[i]).toFixed(3):null; });
  return d;
};
const TH=h=>h-2*K.t-.9, FH=h=>h-2*K.t-1, sideH=(S,h)=>h-2*(S.ch+2.5);
G.surf=(S,which,h)=>{ if(which==='case') return G.caseSurf(S); if(which==='hook') return G.hookSurf(S); const d=G.dims(S); return which==='front'?[d.OW-1,FH(h)]:which==='side'?[d.sideL,sideH(S,h)]:[d.lidW,d.lidL]; };

/* профили «ласточкин хвост»: a — полуширина у горловины */
const dt=(a,cl,dep,lip,grow)=>poly([[-a+cl,0],[a-cl,0],[a-cl,lip],[a-cl+grow,lip+grow],[a-cl+grow,dep],[-a+cl-grow,dep],[-a+cl-grow,lip+grow],[-a+cl,lip]]);
const chF=a=>poly([[-a,-.5],[a,-.5],[a,.4],[a+1.4,1.8],[a+1.4,K.pd],[-a-1.4,K.pd],[-a-1.4,1.8],[-a,.4]]); // паз
const chM=(a,cl)=>dt(a,cl,K.pT,.4,1.25);
const keyF=()=>poly([[-3,-.5],[3,-.5],[3,.2],[4.4,1.6],[4.4,1.7],[-4.4,1.7],[-4.4,1.6],[-3,.2]]);
const swap=(cs,x,sgn)=>cs.transform([0,1,0, sgn,0,0, x,0,1]);

const B={}; // строители: возвращают {bodies,A,...}
const house=(a0,a1,z0,z1)=>{ const w=(a1-a0)/2; return poly([[a0,z0],[a1,z0],[a1,z1-w],[(a0+a1)/2,z1],[a0,z1-w]]); };

B.shell=(S,d,{h,top,hz})=>{
  const {W,D,bz,ch,m}=d,t=K.t, lid=top&&S.lid; const out=oct(0,0,W,h,ch); let cav=oct(t,t,W-t,h-t,Math.min(ch,bz-t));
  if(bz>t+.8){ const r=[]; for(const z of [t+5,h-t-7.4]) r.push(box2(t-.1,z,bz,z+2.4),box2(W-bz,z,W-t+.1,z+2.4)); cav=cav.subtract(uni2(r)); }
  let s=ext(out,D).subtract(ext(cav,D,K.bw));
  const cutters=[]; const hs=sideH(S,h);
  const chL=chF(hs/2).transform([0,1,0, 1,0,0, 0,h/2,1]), chR=chF(hs/2).transform([0,1,0, -1,0,0, W,h/2,1]);
  cutters.push(ext(chL,D,K.ledge),ext(chR,D,K.ledge));
  for(const x of [K.pd-.1,W-K.pd-.55]) cutters.push(cube(x,h/2-6.5,D-6.8,x+.65,h/2+6.5,D-5.2));
  for(const x of [d.kx,W-d.kx]){ cutters.push(ext(keyF().translate([x,0]),d.KL+.5,-.5)); if(!top) cutters.push(ext(keyF().scale([1,-1]).translate([x,h]),d.KL+.5,-.5)); }
  if(lid) cutters.push(ext(chF(d.lidW/2).scale([1,-1]).translate([W/2,h]),D,K.ledge));
  if(S.light){
    const z0=K.bw+5,z1=D-14, rows=(w)=>{const n=Math.max(1,Math.round((z1-z0)/Math.max(46,w*1.7))),L=(z1-z0+6)/n;return Array.from({length:n},(_,i)=>[z0+i*L,z0+i*L+L-6]);};
    const a0=d.kx+9,a1=W-d.kx-9; if(a1-a0>14){ const n=Math.ceil((a1-a0+6)/32),w=(a1-a0+6)/n; const c=[]; for(let i=0;i<n;i++)for(const[r0,r1]of rows(w-6))c.push(house(a0+i*w,a0+i*w+w-6,r0,r1));
      cutters.push(exY(uni2(c),(top&&!S.lid?t+1:h+2),-1)); }
    const b0=m+3,b1=h-m-3; if(b1-b0>9){ const c=[]; const n=Math.ceil((b1-b0+5)/34),w=(b1-b0+5)/n; for(let i=0;i<n;i++)for(const[r0,r1]of rows(w-5))c.push(house(b0+i*w,b0+i*w+w-5,r0,r1)); const u=uni2(c);
      cutters.push(exX(u,t+1.02,-1),exX(u,t+1.02,W-t-.02)); }
  }
  if(S.mount.type==='skadis'&&hz!=null){ const x2=(S.mount.sw-.4)/2+.15; const nh=S.mount.sh-9; for(const x of d.hx) cutters.push(cube(x-x2,hz-7.5-7.2,-1,x+x2,hz-7.5+nh+.2,K.bw+1), cube(x-x2,hz-7.5-11.2,K.bw-2.2,x+x2,hz-7.5+nh+4.2,K.bw+1)); }
  if(S.mount.type==='screw'&&hz!=null) for(const x of d.hx){ const c=G.C.circle(4.6).translate([x,hz-9]), sl=box2(x-2.3,hz-9,x+2.3,hz).add(G.C.circle(2.3).translate([x,hz])); cutters.push(ext(c.add(sl),K.bw+2,-1), ext(box2(x-4.6,hz-9,x+4.6,hz).add(G.C.circle(4.6).translate([x,hz])).add(c),3,1.8)); }
  const wx0=(S.mount.type==='none'?bz+4:Math.min(...d.hx)+8), wx1=W-wx0; const ww=d.hx.length===3?[[d.hx[0]+8,d.hx[1]-8],[d.hx[1]+8,d.hx[2]-8]]:[[wx0,W/2-3],[W/2+3,wx1]];
  if(S.backWin&&h>=30) for(const[a,b]of ww) if(b-a>10) cutters.push(ext(oct(a,8,b,h-8,3),K.bw+2,-1));
  s=s.subtract(G.M.union(cutters));
  return{bodies:[{slot:S.slot.shell,man:s}],A:[1,0,0,0, 0,0,1,0, 0,-1,0,0, 0,D,0,1]};
};

B.bezel=(S,d,{h})=>{
  const {W,bz}=d,t=K.t,cl=S.cl; const out=oct(0,0,W,h,d.ch), hole=oct(bz,t,W-bz,h-t,.8); let s=bevel(out,K.bt,.8).subtract(ext(hole,K.bt+2,-1));
  const hs=sideH(S,h), p=chM(hs/2,cl);
  const TL=ext(p.transform([0,1,0, 1,0,0, 0,h/2,1]),K.tong+.5,K.bt-.5), TR=ext(p.transform([0,1,0, -1,0,0, W,h/2,1]),K.tong+.5,K.bt-.5);
  // защёлка: гребень 0,3 мм на язычке
  const rx=K.pT, rid=(x,s)=>exY(poly([[0,-.6],[.3*s,0],[0,.6],[-.3*s,0]]),12,h/2-6).translate([x,0,K.bt+6]);
  s=G.M.union([s,TL,TR,rid(rx,1),rid(W-rx,-1)]);
  const e=[], c=S.bezelC, k=bz*.30, el=(o)=>e.push({mode:'ink',c,a:0,...o}), pc=v=>v/h*100, px=x=>(x-W/2)/W*100;
  const xs=[bz/2,W-bz/2];
  if(bz>=6) for(const [i,x] of xs.entries()){ const X=px(x);
    if(S.bezel==='pins'){ for(const y of [-30,30]) el({type:'circle',x:X,y,s:pc(k*2)}); el({type:'rect',x:X,y:0,s:pc(h*.2),len:k*2/W*100}); }
    if(S.bezel==='bars') el({type:'rect',x:X,y:0,s:55,len:k*1.2/W*100});
    if(S.bezel==='hazard'){ const n=Math.max(2,Math.floor((h*.66)/7)); for(let j=0;j<n;j++) el({type:'stripes',x:X,y:pc((j-(n-1)/2)*7),n:1,s:pc(k*2),t:3,sl:i?-70:70,a:90}); }
    if(S.bezel==='dots') for(const y of [-32,-16,0,16,32]) el({type:'circle',x:X,y,s:pc(k*1.3)});
    if(S.bezel==='tri') for(const y of [-28,0,28]) el({type:'tri',x:X,y,s:pc(k*2.2),a:i?180:0});
  }
  const ring=out.subtract(hole).translate([-W/2,-h/2]);
  // узор рисуем в центрированных координатах
  const q=decorate(s.translate([-W/2,-h/2,0]),K.bt,ring,e,W,h,{},S,S.slot.bezel,{fix:'front'}); const bodies=q.bodies.map(b=>({slot:b.slot,man:b.man.translate([W/2,h/2,0])})); q.ins.forEach(i=>{i.M[12]=W/2;i.M[13]=h/2;});
  return{bodies,ins:q.ins,A:[-1,0,0,0, 0,0,1,0, 0,1,0,0, W,-K.bt,0,1]};
};

B.side=(S,d,{h,left})=>{
  const hs=sideH(S,h),L=d.sideL,cl=S.cl; const s=exX(chM(hs/2,cl),L,-L/2);
  const out=box2(-L/2,-hs/2+cl,L/2,hs/2-cl); const {bodies,ins}=decorate(s,K.pT,out,S.decor.side,L,hs,{},S,S.slot.side,{flip:left,cutIn:2.5});
  // печать(px=u, py=-v, pz=T-w) → сборка
  const A=left?[0,-1,0,0, 0,0,-1,0, 1,0,0,0, 0,d.sideC,h/2,1]:[0,1,0,0, 0,0,-1,0, -1,0,0,0, d.W,d.sideC,h/2,1];
  return{bodies,ins,A};
};

B.lid=(S,d)=>{
  const w=d.lidW,L=d.lidL,cl=S.cl; const s=exY(chM(w/2,cl),L,-L/2); const out=box2(-w/2+cl,-L/2,w/2-cl,L/2);
  const {bodies,ins}=decorate(s,K.pT,out,S.decor.lid,w,L,{label:S.brand,n:String(S.mods.length)},S,S.slot.lid,{cutIn:3});
  return{bodies,ins,A:[1,0,0,0, 0,-1,0,0, 0,0,-1,0, d.W/2,L/2+.2,0,1]}; // z = верх корпуса
};

const handleDims=(S,d,h)=>{ const H=S.handle, type=H.type; let hh=Math.max(7,Math.min(H.h,FH(h)-9)), hw=Math.max(14,Math.min(H.w,d.OW-31)); const mx=(d.OW-1)/2-hw/2-7, my=(FH(h)-hh)/2-3.5; return{type,hh,hw,x:Math.max(-mx,Math.min(mx,H.x/100*(d.OW-1))),y:Math.max(-my,Math.min(my,H.y/100*FH(h)))}; };
G.handleDims=handleDims;
// язычки фасада: ищем места, свободные от вставок, одинаковые для всех ящиков этой высоты
const padCache=new Map();
G.pads=(S,d,h)=>{ const key=JSON.stringify([S.decor.front,S.ink,S.fch,S.handle,S.print.q,S.slot.face,d.OW,h,S.mods.map((m,i)=>m.h===h?[i,m.label,m.t]:0)]); if(padCache.has(key)) return padCache.get(key);
  const w=d.OW-1,H=FH(h),Hn=handleDims(S,d,h),z0=K.t+.1+2.2-h/2,z1=Math.min(K.t+.1+TH(h),K.t+.5+H)-.4-h/2; const X0=-Math.ceil(w/2),nx=-2*X0,Y0=-Math.ceil(H/2),ny=-2*Y0,g=new Uint8Array(nx*ny);
  const fill=(P,g)=>{ for(let j=0;j<ny;j++){ const y=Y0+j+.5; for(const poly of P){ const xs=[]; for(let i=0;i<poly.length;i++){ const a=poly[i],b=poly[(i+1)%poly.length]; if((a[1]>y)!==(b[1]>y)) xs.push(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1])); } xs.sort((p,q)=>p-q); for(let k=0;k+1<xs.length;k+=2) for(let i=Math.max(0,Math.floor(xs[k]-X0));i<=Math.min(nx-1,Math.floor(xs[k+1]-X0));i++) g[j*nx+i]=1; } } };
  if(S.ink==='parts') S.mods.forEach((m,i)=>{ if(m.h!==h) return; const f=faceArgs(S,d,h,i+1,m.label||'',m.t); const p=plan(f.out,S.decor.front,w,H,f.ctx,S,S.slot.face,f.o); p.base.forEach(b=>fill(b.base.toPolygons().map(q=>q.map(([x,y])=>[x,-y])),g)); });
  const hb=new Uint8Array(nx*ny); if(Hn.type!=='none') for(const q of [g,hb]) fill([Hn.type==='notch'?[[Hn.x-Hn.hw/2-1,H/2-Hn.hh-1],[Hn.x+Hn.hw/2+1,H/2-Hn.hh-1],[Hn.x+Hn.hw/2+1,H],[Hn.x-Hn.hw/2-1,H]]:[[Hn.x-Hn.hw/2-3.4,Hn.y-Hn.hh/2-1],[Hn.x+Hn.hw/2+3.4,Hn.y-Hn.hh/2-1],[Hn.x+Hn.hw/2+3.4,Hn.y+Hn.hh/2+1],[Hn.x-Hn.hw/2-3.4,Hn.y+Hn.hh/2+1]]],q);
  const free=(x,a,b,g)=>{ for(let j=Math.max(0,Math.floor(a-.4-Y0));j<=Math.min(ny-1,Math.floor(b+.4-Y0));j++) for(let i=Math.floor(x-5-X0);i<=Math.floor(x+5-X0);i++) if(g[j*nx+i]) return false; return true; };
  const out=[], full=z1-z0; for(const s of [-1,1]){ let B=null; for(const gr of [g,hb]) if(!B) for(let q=6;q<=d.TW/2-6.5;q+=1) for(const L of [full,18,12,8,6]) if(L<=full+.01) for(let z=z0;z+L<=z1+.01;z+=1.5){ const x=s*q; const sc=Math.min(L,20)*1.6-Math.abs(q-.32*w)*.45-(z-z0)*.03; if((!B||sc>B.sc)&&free(x,z,z+L,gr)) B={x,z0:z,z1:z+L,sc}; }
    if(!B){ B={x:s*.32*w,z0,z1:z0+9,forced:1}; } out.push({x:+B.x.toFixed(2),z0:+B.z0.toFixed(2),z1:+B.z1.toFixed(2)}); let C=null; for(const L of [18,12,8]) for(let z=z0;z+L<=z1+.01;z+=1) if((z>=B.z1+2||z+L<=B.z0-2)&&(!C||L>C.z1-C.z0+.1)&&free(B.x,z,z+L,g)) C={x:+B.x.toFixed(2),z0:+z.toFixed(2),z1:+(z+L).toFixed(2)}; if(C) out.push(C); }
  flush(); if(padCache.size>60) padCache.clear(); padCache.set(key,out); return out; };
const faceArgs=(S,d,h,n,label,t)=>{ const w=d.OW-1,H=FH(h),Hn=handleDims(S,d,h),o={cutIn:3}; if(Hn.type==='notch') o.hole=notch2(Hn,H/2).scale([1,-1]); else if(Hn.type!=='none'){ o.hole=box2(Hn.x-Hn.hw/2-.15,-Hn.y-Hn.hh/2-.15,Hn.x+Hn.hw/2+.15,-Hn.y+Hn.hh/2+.15); o.holeM=3.6; } return{out:oct(-w/2,-H/2,w/2,H/2,S.fch),o,ctx:{n:String(n).padStart(2,'0'),label,t}}; };
const notch2=(H,yTop)=>{ const r=H.hw/2,dep=Math.min(H.hh,r*.9); return poly([[-r,yTop+1],[-r,yTop],[-r*.72,yTop-dep],[r*.72,yTop-dep],[r,yTop],[r,yTop+1]]).translate([H.x,0]); };

B.face=(S,d,{h,n,label,t,pads})=>{
  const w=d.OW-1,H=FH(h),cl=S.cl,Hn=handleDims(S,d,h),f=faceArgs(S,d,h,n,label,t); const s=bevel(f.out,K.fT,.8),add=[];
  for(const p of pads) add.push(exY(dt(3,cl,1.55,.2,1.3).translate([p.x,K.fT]),p.z1-p.z0,-p.z1), cube(p.x-2.5,-p.z1,K.fT-.5,p.x+2.5,-p.z0,K.fT+.1)); // v→-y
  if(S.ink==='parts') f.o.reserve=uni2(pads.map(p=>box2(p.x-4.8,-p.z1-.3,p.x+4.8,-p.z0+.3)));
  const {bodies,ins}=decorate(s,K.fT,f.out,S.decor.front,w,H,f.ctx,S,S.slot.face,f.o);
  if(Hn.type!=='none'&&Hn.type!=='notch') bodies[0].man=bodies[0].man.subtract(cube(Hn.x-Hn.hw/2-2.7,-Hn.y-Hn.hh/2-.15,K.fT-1.8,Hn.x+Hn.hw/2+2.7,-Hn.y+Hn.hh/2+.15,K.fT+1));
  bodies[0].man=G.M.union([bodies[0].man,...add]);
  return{bodies,ins,A:[1,0,0,0, 0,0,-1,0, 0,1,0,0, d.W/2,-1-K.fT,h/2,1]};
};

B.tray=(S,d,{h,pads})=>{
  const w=d.TW,D=d.TD,H=TH(h),f=3.2,t=1.6; const o=oct(0,0,w,D,1); let s=ext(o.offset(-1.2,'Miter'),.01).add(ext(o,H-1.2,1.2)).hull().subtract(cube(t,f,1.6,w-t,D-t,H+1));
  const cut=[]; const col={}; for(const p of pads) col[p.x]=Math.min(col[p.x]??1e9,p.z0); for(const x in col) cut.push(ext(keyF().translate([w/2+ +x,0]),H+9,col[x]+h/2-K.t-.1-.2));
  const Hn=handleDims(S,d,h); if(Hn.type==='notch') cut.push(exY(notch2(Hn,FH(h)/2+h/2-K.t-.1).translate([w/2,0]),f+2,-1));
  if(cut.length) s=s.subtract(G.M.union(cut));
  return{bodies:[{slot:S.slot.tray,man:s}],A:[1,0,0,0, 0,1,0,0, 0,0,1,0, (d.W-w)/2,-1,K.t+.1,1]};
};

B.handle=(S,d,{h})=>{
  const H=handleDims(S,d,h),r=H.hw/2,T=K.fT; let p=box2(-r-2.4,0,r+2.4,1.65).add(box2(-r,0,r,T));
  if(H.type==='loop') p=p.add(poly([[-r,T-1],[r,T-1],[r,T+8],[r-4,T+12.5],[-r+4,T+12.5],[-r,T+8]]).subtract(poly([[-r+4,T],[r-4,T],[r-4,T+6.5],[r-5.8,T+8.7],[-r+5.8,T+8.7],[-r+4,T+6.5]])));
  if(H.type==='knob') p=p.add(poly([[-r*.45,T-1],[r*.45,T-1],[r*.45,T+5],[r,T+8.5],[r,T+10.5],[r-2,T+12.5],[-r+2,T+12.5],[-r,T+10.5],[-r,T+8.5],[-r*.45,T+5]]));
  if(H.type==='wing') p=p.add(poly([[-r,T-1],[r,T-1],[r-6,T+13],[-r+6,T+13]])).subtract(G.C.circle(7).translate([-r-1.8,T+7.2])).subtract(G.C.circle(7).translate([r+1.8,T+7.2]));
  return{bodies:[{slot:S.slot.handle,man:ext(p,H.hh)}],A:[-1,0,0,0, 0,-1,0,0, 0,0,1,0, d.W/2+H.x,-1,h/2+H.y-H.hh/2,1]};
};

B.key=(S,d)=>{ const c=S.cl,L=d.KL-.6,w=4.2-c,n=3-c; const p=poly([[-w,0],[w,0],[w,.1],[n,1.3],[n,1.7],[w,2.9],[w,3],[-w,3],[-w,2.9],[-n,1.7],[-n,1.3],[-w,.1]]); return{bodies:[{slot:S.slot.key,man:exX(p,L)}],A:[0,1,0,0, -1,0,0,0, 0,0,1,0, 0,d.D-L-.3,-1.5,1]}; };

B.hook=(S,d)=>{ const M=S.mount,th=M.sw-.4,nh=M.sh-9,g=M.th+.35; const p=poly([[-4+.0,-11],[-2.2,-11],[-2.2,-7],[-.15,-7],[-.15,0],[g,0],[g,-6],[g+1.2,-7],[g+3,-7],[g+3.8,-5.5],[g+3.8,nh-1.5],[g+2.3,nh],[-2.2,nh],[-2.2,nh+4],[-4,nh+4]]).add(poly([[-.15,0],[-.15,-1],[0,0]]));
  return{bodies:[{slot:S.slot.hook,man:ext(p,th)}],A:[0,1,0,0, 0,0,1,0, 1,0,0,0, -th/2,d.D,-7.5,1]}; }; // z0 = центр прорези

B.foot=(S,d)=>{ const p=keyF(),c=S.cl; const s=ext(oct(-8,0,8,24,2),4).add(exY(poly([[-3+c,3.9],[3-c,3.9],[3-c,4.2],[4.4-c,5.5],[-4.4+c,5.5],[-3+c,4.2]]),24)); return{bodies:[{slot:S.slot.key,man:s}],A:[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,-4,1]}; };

/* ---------- наполнение ---------- */
const ITEMS={bit:{n:'Биты ¼″ (6,35 мм)',k:'hex',d:7.6,dep:14},aa:{n:'Батарейки AA',k:'c',d:14.9,dep:22},aaa:{n:'Батарейки AAA',k:'c',d:10.9,dep:20},b18650:{n:'Аккумуляторы 18650',k:'c',d:19,dep:25},cr2032:{n:'Таблетки CR2032',k:'slot',w:21,t:3.9,dep:13},sd:{n:'Карты SD',k:'slot',w:25,t:2.9,dep:18},msd:{n:'Карты microSD',k:'slot',w:12,t:1.6,dep:9},drill:{n:'Свёрла (Ø свой)',k:'c',d:6.4,dep:20,own:1},noz:{n:'Сопла M6',k:'c',d:6.4,dep:7},pen:{n:'Маркеры, карандаши (Ø свой)',k:'c',d:11.4,dep:35,own:1},slot:{n:'Пазы (размер свой)',k:'slot',w:30,t:4,dep:16,own:1}};
G.ITEMS=ITEMS;
// раскладка зон ящика: [{type,x,y,w,d,...}] в координатах лотка
G.fill=(S,d,mod)=>{ const X0=1.6+.3,Y0=3.2+.3,IW=d.TW-3.2-.6,ID=d.TD-4.8-.6,iH=TH(mod.h)-1.6; const Z=mod.zones||[]; const sum=Z.reduce((a,z)=>a+(+z.w||1),0)||1; let x=X0; const out=[];
  for(const z of Z){ const w=IW*(+z.w||1)/sum; const c=Math.max(1,z.cols|0),r=Math.max(1,z.rows|0);
    if(z.type==='bins') for(let i=0;i<c;i++)for(let j=0;j<r;j++) out.push({type:'bin',x:x+i*w/c+.15,y:Y0+j*ID/r+.15,w:+(w/c-.3).toFixed(2),d:+(ID/r-.3).toFixed(2),H:+(iH-1.2).toFixed(2)});
    if(z.type==='holder') out.push({type:'holder',x:x+.15,y:Y0+.15,w:+(w-.3).toFixed(2),d:+(ID-.3).toFixed(2),item:z.item||'bit',dia:z.dia,H:+(iH-1).toFixed(2)});
    x+=w; }
  return out; };
B.bin=(S,d,{w,d:D,H})=>{ const o=oct(0,0,w,D,2),i=oct(1.2,1.2,w-1.2,D-1.2,1.4); return{bodies:[{slot:S.slot.bin,man:ext(o,H).subtract(ext(i,H,1.2))}],A:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}; };
G.holderGrid=(p)=>{ const it=ITEMS[p.item]||ITEMS.bit, own=it.own&&p.dia?+p.dia:0; const dep=Math.min(it.dep,p.H-2), wl=2; let cw,cd,shape;
  if(it.k==='slot'){ const t=own||it.t; cw=it.w+3; cd=Math.max(t+3.2,it.k==='slot'&&p.item==='sd'?7:t+3.2); shape=[it.w,t]; } else { const q=own?own+.4:it.d; cw=cd=q+wl+(it.k==='hex'?1:0); shape=[q,q]; }
  const nx=Math.max(0,Math.floor((p.w-3)/cw)),ny=Math.max(0,Math.floor((p.d-3)/cd)); return{it,dep,cw,cd,shape,nx,ny,count:nx*ny}; };
B.holder=(S,d,p)=>{ const g=G.holderGrid(p), h=g.dep+1.6; let s=ext(oct(0,0,p.w,p.d,2),h); const c=[]; const sx=Math.min((p.w-3)/Math.max(1,g.nx),g.cw*1.35),sy=Math.min((p.d-3)/Math.max(1,g.ny),g.cd*1.35);
  for(let i=0;i<g.nx;i++)for(let j=0;j<g.ny;j++){ const x=p.w/2+(i-(g.nx-1)/2)*sx,y=p.d/2+(j-(g.ny-1)/2)*sy; c.push((g.it.k==='slot'?box2(-g.shape[0]/2,-g.shape[1]/2,g.shape[0]/2,g.shape[1]/2):g.it.k==='hex'?poly(ngon(6,g.shape[0]/2)):poly(ngon(32,g.shape[0]/2))).translate([x,y])); }
  if(c.length) s=s.subtract(ext(uni2(c),h,1.6)); return{bodies:[{slot:S.slot.bin,man:s}],A:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}; };

/* пробник посадок */
B.testA=(S)=>{ let s=ext(oct(0,0,34,26,2),24); s=s.subtract(ext(chF(6).transform([0,1,0,1,0,0,0,13,1]),24,3)).subtract(ext(keyF().scale([1,-1]).translate([17,26]),25,-.5)); return{bodies:[{slot:S.slot.key,man:s}],A:null}; };
B.testB=(S)=>({bodies:[{slot:S.slot.key,man:exX(chM(6,S.cl),20)}],A:null});
B.testC=(S,d)=>({bodies:[{slot:S.slot.key,man:B.key(S,{...d,KL:22}).bodies[0].man}],A:null});

// пробник вставок: табличка с буквами и плашкой
B.testD=(S)=>{ const o=oct(-19,-9,19,9,2); const q=decorate(bevel(o,K.fT,.8),K.fT,o,[{type:'text',txt:'А04',font:'russo',x:-14,y:0,s:42,c:9},{type:'circle',x:33,y:0,s:36,c:9,fix:'front'}],38,18,{},{...S,ink:'parts'},S.slot.face,{}); return{bodies:q.bodies,ins:q.ins.map(i=>({...i,slot:S.slot.face})),A:null}; };

/* ---------- сборка модели ---------- */
const mul=(a,b)=>{const r=new Array(16);for(let c=0;c<4;c++)for(let i=0;i<4;i++){r[c*4+i]=0;for(let k=0;k<4;k++)r[c*4+i]+=a[k*4+i]*b[c*4+k];}return r;};
const tr=(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1];
G.mul=mul; G.tr=tr; G.cache=new Map();
function mesh(b){ const m=b.man.getMesh(); const st=b.man.status?.(); if(b.man.isEmpty()) return null; const np=m.numProp,vp=m.vertProperties; let v=vp; if(np!==3){v=new Float32Array(vp.length/np*3);for(let i=0;i<v.length/3;i++)v.set(vp.subarray(i*np,i*np+3),i*3);} return{slot:b.slot,st:b.st,v:new Float32Array(v),t:new Uint32Array(m.triVerts),vol:b.man.volume(),area:b.man.surfaceArea()}; }
G.part=(kind,S,d,p,deps)=>{ const key=kind+JSON.stringify([p,deps]); let c=G.cache.get(key); if(!c){ const r=B[kind](S,d,p); const bodies=r.bodies.map(mesh).filter(Boolean); 
    let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9]; for(const b of bodies)for(let i=0;i<b.v.length;i++){const k=i%3;if(b.v[i]<mn[k])mn[k]=b.v[i];if(b.v[i]>mx[k])mx[k]=b.v[i];}
    c={key,kind,bodies,A:r.A||tr(0,0,0),min:mn,max:mx,size:mx.map((v,i)=>v-mn[i]),ins:(r.ins||[]).map(insMesh).filter(Boolean)}; flush(); G.cache.set(key,c); if(G.cache.size>160) G.cache.delete(G.cache.keys().next().value); } return c; };
// вставка: сдвигаем в ноль и снимаем «отпечаток» формы, чтобы одинаковые считались одной деталью
function insMesh(i){ const b=mesh(i); if(!b) return null; const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9]; for(let k=0;k<b.v.length;k++){const a=k%3;mn[a]=Math.min(mn[a],b.v[k]);mx[a]=Math.max(mx[a],b.v[k]);} for(let k=0;k<b.v.length;k++) b.v[k]-=mn[k%3]; const size=mx.map((v,k)=>v-mn[k]); let m=[0,0,0,0,0]; for(let t=0;t<b.t.length;t+=3){ const p=[0,1,2].map(k=>b.t[t+k]*3).map(q=>[b.v[q],b.v[q+1],b.v[q+2]]); const V=(p[0][0]*(p[1][1]*p[2][2]-p[1][2]*p[2][1])-p[0][1]*(p[1][0]*p[2][2]-p[1][2]*p[2][0])+p[0][2]*(p[1][0]*p[2][1]-p[1][1]*p[2][0]))/6; const x=(p[0][0]+p[1][0]+p[2][0])/4,y=(p[0][1]+p[1][1]+p[2][1])/4; m[0]+=V*x;m[1]+=V*y;m[2]+=V*x*y;m[3]+=V*x*x*y;m[4]+=V*x*y*y; } const R=Math.hypot(size[0],size[1])||1,v=b.vol||1; return{slot:i.slot,type:i.type,name:i.name,bodies:[b],min:[0,0,0],max:size,size,sig:[b.vol/ (b.area||1)*8,b.area/60,...size.map(q=>q/1),m[0]/v/R*20,m[1]/v/R*20,m[2]/v/R/R*30,m[3]/v/R/R/R*40,m[4]/v/R/R/R*40],M:mul(i.M,tr(mn[0],mn[1],mn[2]))}; }
const NAMES={ins:'Вставка',shell:'Корпус',bezel:'Рамка',side:'Боковая панель',lid:'Крышка',face:'Фасад',tray:'Ящик',handle:'Ручка',key:'Замок-шпонка',hook:'Крючок SKÅDIS',foot:'Ножка',bin:'Лоток',holder:'Ложемент',cbase:'Корпус',clid:'Крышка',latch:'Защёлка',pin:'Штифт',ctray:'Вкладыш с отсеками',chold:'Ложемент'}; G.NAMES=NAMES;

const putter=(S,d,EX)=>{ const use=(s,q)=>{S=s;d=q;};
  const U=new Map(),I=[],INS=[];
  const put=(kind,p,deps,M,mod,ex,grp)=>{ const c=G.part(kind,S,d,p,deps); for(const n of c.ins){ let q=INS.find(z=>z.slot===n.slot&&z.type===n.type&&(z.sig.every((v,k)=>Math.abs(v-n.sig[k])<.06)||n.type==='front'&&n.name.join()==='круг'&&z.name.join()==='круг'&&z.size.every((v,k)=>Math.abs(v-n.size[k])<.25))); if(!q){ q={...n,key:'ins'+INS.length+c.key,kind:'ins',qty:0,mods:new Set(),A:tr(0,0,0),p:{name:[...new Set(n.name)],par:kind,type:n.type}}; INS.push(q); U.set(q.key,q); } q.qty++; q.mods.add(mod); const e=EX[kind][n.type==='front'?1:0]; I.push({part:q,kind:'ins',par:kind,type:n.type,name:n.name,M:mul(mul(M,c.A),n.M),mod,ex:kind==='side'?[p.left?-e:e,0,0]:e,grp:grp||kind}); }
    let u=U.get(c.key); if(!u){u={...c,qty:0,mods:new Set(),p};U.set(c.key,u);} u.qty++; u.mods.add(mod); I.push({part:u,kind,M:mul(M,c.A),mod,ex,grp:grp||kind}); };
  return{U,I,put,use}; };
G.build=S=>{ // → {parts:[уникальные],inst:[{part,M,mod,ex}],d}
  if(S.kind==='case') return G.buildCase(S); if(S.kind==='hook') return G.buildHook(S); if(S.kind==='grid') return G.buildGrid(S); if(S.kind==='word') return G.buildWord(S); const d=G.dims(S); const N=S.mods.length, base=[S.W,S.D,S.bz,S.ch,S.cl,S.slot]; const q=S.print.q;
  const {U,I,put}=putter(S,d,{face:[[0,-1.5,0],[0,-2.15,0]],side:[.52,.92],lid:[[0,0,.55],[0,0,1.05]],bezel:[[0,-.4,0],[0,-.75,0]]});
  const hd=[S.handle], dk=e=>[S.decor[e],S.ink,S.ci,q];
  S.mods.forEach((m,i)=>{ const z=d.mz[i],h=m.h,top=i===N-1,T=tr(0,0,z);
    put('shell',{h,top,hz:d.hz[i]},[base,S.light,S.backWin,S.mount,top&&S.lid],T,i,[0,0,0]);
    if(d.hz[i]!=null&&S.mount.type==='skadis') for(const x of d.hx) put('hook',{},[base,S.mount],tr(x,0,z+d.hz[i]),i,[0,1.1,0]);
    put('side',{h,left:true},[base,...dk('side')],T,i,[-.7,0,0]); put('side',{h,left:false},[base,...dk('side')],T,i,[.7,0,0]);
    put('bezel',{h},[base,S.bezel,S.bezelC,S.ink,S.ci,q],T,i,[0,-.55,0]);
    if(top&&S.lid) put('lid',{},[base,...dk('lid'),S.brand,N],tr(0,0,z+h),i,[0,0,.75]);
    const lab=m.label||''; const usesN=JSON.stringify(S.decor.front).includes('{n}'),usesL=JSON.stringify(S.decor.front).includes('{label}'),usesT=/\{t\d+\}/.test(JSON.stringify(S.decor.front));
    const pads=G.pads(S,d,h); put('tray',{h,pads},[base,hd,S.fch],T,i,[0,-1.15,0],'dr'); put('face',{h,n:usesN?i+1:0,label:usesL?lab:'',...(usesT?{t:m.t}:{}),pads},[base,...dk('front'),hd,S.fch],T,i,[0,-1.75,0],'dr');
    if(!['none','notch'].includes(S.handle.type)) put('handle',{h},[base,hd],T,i,[0,-1.45,0],'dr');
    for(const f of G.fill(S,d,m)){ const {type,x,y,...p}=f; put(type,p,[S.slot,base[4]],tr((S.W-d.TW)/2+x,-1+y,z+K.t+.1+1.6),i,[0,-1.15,.62],'dr'); }
    if(i>0) for(const x of [d.kx,S.W-d.kx]) put('key',{},[base],tr(x,0,z),i,[0,1.1,0]);
  });
  if(S.feet) for(const x of [d.kx,S.W-d.kx]) for(const y of [S.D-d.KL+.5,S.D-26]) put('foot',{},[base],tr(x,y,0),0,[0,0,-.4]);
  return{parts:[...U.values()].sort((a,b)=>(a.kind==='ins')-(b.kind==='ins')),inst:I,d,S};
};

/* ---------- масса и время (оценка) ---------- */
G.DENS={matte:1.32,basic:1.26,petg:1.28,gpla:1.24,gpetg:1.27};
// несущие детали (st) печатаются с толстыми стенками, см. G.STRONG
G.STRONG={walls:6,infill:40};
G.grams=(b,S)=>{ const q=b.st?{walls:Math.max(S.print.walls,G.STRONG.walls),infill:Math.max(S.print.infill,G.STRONG.infill)}:S.print; const solid=Math.min(b.vol,b.area*(.45*q.walls+.14)); return (solid+(b.vol-solid)*q.infill/100)/1000*G.DENS[S.print.mat]; };

// скрытые детали можно печатать слоем 0,20: лицо остаётся качественным
G.HIDDEN=['shell','tray','bin','holder','key','hook','foot','ctray','chold','cbase'];
G.fast=(S,u)=>S.print.fast&&(S.print.q==='fine'||S.print.q==='hq'||S.print.q==='opt')&&G.HIDDEN.includes(u.kind);
const RATE={fine:[11,12,19],hq:[15,16,26],opt:[18,20,27],std:[21,23.5,30],str:[19,21,28]}; // г/ч: корпуса, лотки, плоские — по пробной нарезке
/* ---------- раскладка по столам 256×256 ---------- */
G.pack=(model,S)=>{ let best=null; const A=u=>u.size[0]*u.size[1],Mx=u=>Math.max(u.size[0],u.size[1]);
  for(const cmp of [(a,b)=>(b.u.size[2]>60)-(a.u.size[2]>60)||A(b.u)-A(a.u),(a,b)=>Mx(b.u)-Mx(a.u)||A(b.u)-A(a.u),(a,b)=>Math.min(...b.u.size.slice(0,2))-Math.min(...a.u.size.slice(0,2)),(a,b)=>b.u.size[1]-a.u.size[1]||b.u.size[0]-a.u.size[0]]) { const r=packWith(model,S,cmp); if(!best||r.length<best.length) best=r; } return best; };
const packWith=(model,S,cmp)=>{
  const BED=256,MG=5,GAP=5; const items=[]; for(const u of model.parts){ const slots=[...new Set(u.bodies.map(b=>b.slot))].sort(); for(let i=0;i<u.qty;i++) items.push({u,slots,key:slots.length>1?'mix':'c'+slots[0]}); }
  const groups={}; items.forEach(i=>(groups[i.key]??=[]).push(i)); const plates=[];
  for(const key of Object.keys(groups).sort((a,b)=>(a==='mix')-(b==='mix')||a.localeCompare(b))){ const list=groups[key].slice().sort(cmp); const mix=key==='mix'; const mine=[];
    const newPlate=(tower)=>{ const p={key,mix,items:[],tower,free:[{x:MG,y:MG,w:BED-2*MG+GAP,h:BED-2*MG+GAP}]}; if(tower) take(p,{x:BED-MG-52,y:BED-MG-52,w:60,h:60}); mine.push(p); return p; };
    const take=(p,r)=>{ const nf=[]; for(const f of p.free){ if(r.x>=f.x+f.w||r.x+r.w<=f.x||r.y>=f.y+f.h||r.y+r.h<=f.y){nf.push(f);continue;} if(r.x>f.x)nf.push({...f,w:r.x-f.x}); if(r.x+r.w<f.x+f.w)nf.push({...f,x:r.x+r.w,w:f.x+f.w-r.x-r.w}); if(r.y>f.y)nf.push({...f,h:r.y-f.y}); if(r.y+r.h<f.y+f.h)nf.push({...f,y:r.y+r.h,h:f.y+f.h-r.y-r.h}); } p.free=nf.filter((a,i)=>a.w>4&&a.h>4&&!nf.some((b,j)=>j!==i&&a.x>=b.x&&a.y>=b.y&&a.x+a.w<=b.x+b.w&&a.y+a.h<=b.y+b.h&&(j<i||a.w!==b.w||a.h!==b.h||a.x!==b.x||a.y!==b.y))); };
    const place=(p,it)=>{ const GP=Math.max(it.u.size[0],it.u.size[1])<40?3:GAP; const w=it.u.size[0]+GP,h=it.u.size[1]+GP; let best=null; for(const f of p.free) for(const r of [0,1]){ const a=r?h:w,b=r?w:h; if(a<=f.w+.01&&b<=f.h+.01){ const sc=(f.y+b)*1000+f.x; if(!best||sc<best.sc) best={sc,x:f.x,y:f.y,r,a,b}; } } if(!best) return false; take(p,{x:best.x,y:best.y,w:best.a,h:best.b}); p.items.push({u:it.u,x:best.x,y:best.y,r:best.r,w:best.a-GP,h:best.b-GP}); return true; };
    for(const it of list){ if(mine.some(p=>place(p,it))) continue; let p=newPlate(mix); if(!place(p,it)){ mine.pop(); p=newPlate(false); if(!place(p,it)){ p.items.push({u:it.u,x:(BED-it.u.size[0])/2,y:(BED-it.u.size[1])/2,r:0,w:it.u.size[0],h:it.u.size[1],bad:it.u.size[0]>BED||it.u.size[1]>BED}); p.free=[]; } } }
    // по центру стола
    for(const p of mine){ if(!p.tower){ let a=1e9,b=-1e9,c=1e9,e=-1e9; p.items.forEach(i=>{a=Math.min(a,i.x);b=Math.max(b,i.x+i.w);c=Math.min(c,i.y);e=Math.max(e,i.y+i.h);}); const dx=(BED-a-b)/2,dy=(BED-c-e)/2; p.items.forEach(i=>{i.x+=dx;i.y+=dy;}); } }
    plates.push(...mine);
  }
  for(const p of plates){ p.gr=[0,0,0,0]; p.zmax=0; p.items.forEach(i=>{i.u.bodies.forEach(b=>p.gr[b.slot]+=G.grams(b,S)); p.zmax=Math.max(p.zmax,i.u.size[2]);
      // матрица печати: поворот на 90° и перенос
      const mn=i.u.min; i.M=i.r?[0,1,0,0,-1,0,0,0,0,0,1,0, i.x+i.u.max[1],i.y-mn[0],-mn[2],1]:[1,0,0,0,0,1,0,0,0,0,1,0, i.x-mn[0],i.y-mn[1],-mn[2],1]; });
    p.g=p.gr.reduce((a,b)=>a+b,0); p.slots=p.gr.map((g,i)=>g>0?i:-1).filter(i=>i>=0);
    p.min=Math.round(8+p.items.reduce((t,i)=>{ const g=i.u.bodies.reduce((a,b)=>a+G.grams(b,S),0),z=i.u.size[2],k=z>60?0:z>18?1:2; return t+g/RATE[G.fast(S,i.u)?'std':S.print.q][k]*60; },0)+(p.mix?(p.slots.length-1)*4*2.5:0)); }
  return plates;
};
