// Модель проекта: участок -> постройки -> этажи -> стены, проёмы, мебель, сети
const uid=()=>Math.random().toString(36).slice(2,9);
const clone=o=>JSON.parse(JSON.stringify(o));
const R2=v=>Math.round(v*100)/100, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(v,d=2)=>Number(v||0).toLocaleString('ru-RU',{minimumFractionDigits:0,maximumFractionDigits:d});
const SLAB=.28;

/* ---------- отделка и конструкции ---------- */
const FACADES={
 metal:{n:'Профлист',c:'#26292c'}, plank:{n:'Планкен',c:'#b9733a'}, board:{n:'Имитация бруса',c:'#8b8f8c'},
 plaster:{n:'Штукатурка',c:'#e9e4d9'}, brick:{n:'Кирпич',c:'#a4553d'}, conc:{n:'Бетон',c:'#a9aaa6'} };
const ROOFS={seam:{n:'Фальц',c:'#2b2e31'},tile:{n:'Черепица',c:'#5a3a30'},soft:{n:'Мягкая кровля',c:'#4a4d4c'}};
const FLOORS={oak:{n:'Дуб',c:'#c39a68'},dark:{n:'Тёмное дерево',c:'#7c5538'},tile:{n:'Плитка',c:'#d3d4cf'},gray:{n:'Плитка тёмная',c:'#73797a'},conc:{n:'Бетон',c:'#a7a59f'},deck:{n:'Террасная доска',c:'#a87846'}};
const SYSTEMS={
 frame:{n:'Каркас',ti:.2,tn:.12}, sip:{n:'СИП-панели',ti:.174,tn:.124}, gas:{n:'Газобетон',ti:.36,tn:.12},
 brick:{n:'Керамоблок / кирпич',ti:.38,tn:.12}, steel:{n:'Контейнер / сталь',ti:.12,tn:.08} };
const FOUNDS={pile:{n:'Винтовые сваи',h:.45},strip:{n:'Ленточный',h:.4},slab:{n:'Плита',h:.25}};
const ROOFT={gable:'Двускатная',hip:'Вальмовая',shed:'Односкатная',flat:'Плоская',none:'Без крыши'};
const OPEN={
 win:{n:'Окно',w:1.2,h:1.4,s:.9,g:'win'}, wide:{n:'Окно широкое',w:2.1,h:1.4,s:.9,g:'win'}, strip:{n:'Окно узкое',w:1.2,h:.5,s:1.7,g:'win'},
 pano:{n:'Панорама в пол',w:2.4,h:2.3,s:0,g:'win'}, slide:{n:'Раздвижная стеклянная',w:2.4,h:2.2,s:0,g:'door',ext:1},
 edoor:{n:'Дверь входная',w:1,h:2.1,s:0,g:'door',ext:1}, door:{n:'Дверь межкомнатная',w:.8,h:2.05,s:0,g:'door'},
 gate:{n:'Ворота гаражные',w:2.8,h:2.3,s:0,g:'door',ext:1}, hole:{n:'Проём без двери',w:1,h:2.1,s:0,g:'door'} };
const ZONES={lawn:{n:'Газон',c:'#86a04c'},pave:{n:'Плитка',c:'#bdae98'},gravel:{n:'Гравий',c:'#c9bda7'},deck:{n:'Настил',c:'#b57c45'},bed:{n:'Клумба',c:'#6d5a3c'},asph:{n:'Асфальт',c:'#77787a'},water:{n:'Вода',c:'#6fa9ad'}};
const NETS={
 el:{n:'Электрика',c:'#d9480f',src:'panel',k:{panel:{n:'Щит',h:1.6},sock:{n:'Розетка',h:.3},sw:{n:'Выключатель',h:.9},lamp:{n:'Светильник',h:2.5},power:{n:'Силовой вывод',h:.6}}},
 wa:{n:'Вода',c:'#1971c2',src:'inlet',k:{inlet:{n:'Ввод воды',h:.3},boil:{n:'Бойлер',h:1.2},tap:{n:'Точка воды',h:.5}}},
 se:{n:'Канализация',c:'#7a5230',src:'stack',k:{stack:{n:'Стояк / выпуск',h:.1},drain:{n:'Слив',h:.1}}},
 he:{n:'Отопление',c:'#c2255c',src:'heater',k:{heater:{n:'Котёл / насос',h:1.2},rad:{n:'Радиатор',h:.4}}} };
const netOf=k=>Object.keys(NETS).find(n=>NETS[n].k[k]);

/* ---------- геометрия ---------- */
const dist=(ax,ay,bx,by)=>Math.hypot(bx-ax,by-ay);
function segPt(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy||1e-9;const t=clamp(((px-ax)*dx+(py-ay)*dy)/l,0,1);const x=ax+dx*t,y=ay+dy*t;return{t,x,y,d:dist(px,py,x,y)}}
function area(p){let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2}
function inPoly(x,y,p){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[xi,yi]=p[i],[xj,yj]=p[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c}
function lineX(p,d,q,e){const k=d[0]*e[1]-d[1]*e[0];if(Math.abs(k)<.02)return null;const t=((q[0]-p[0])*e[1]-(q[1]-p[1])*e[0])/k;return[p[0]+d[0]*t,p[1]+d[1]*t]}
// сдвиг контура внутрь (d>0) для обхода с положительной площадью
function inset(p,d){const n=p.length,L=p.map((a,i)=>{const b=p[(i+1)%n],l=dist(a[0],a[1],b[0],b[1])||1,u=[(b[0]-a[0])/l,(b[1]-a[1])/l],k=typeof d==='number'?d:d[i];return{p:[a[0]-u[1]*k,a[1]+u[0]*k],u}});
 return p.map((a,i)=>{const A=L[(i+n-1)%n],B=L[i];return lineX(A.p,A.u,B.p,B.u)||B.p})}
function bbox(p){const x=p.map(a=>a[0]),y=p.map(a=>a[1]);return{x0:Math.min(...x),x1:Math.max(...x),y0:Math.min(...y),y1:Math.max(...y)}}
function polyDist(x,y,p){let m=1e9;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];m=Math.min(m,segPt(x,y,a[0],a[1],b[0],b[1]).d)}return m}
function centerOf(p){const b=bbox(p);let best=[(b.x0+b.x1)/2,(b.y0+b.y1)/2],m=inPoly(...best,p)?polyDist(...best,p)+.15:-1;for(let i=1;i<16;i++)for(let j=1;j<16;j++){const x=b.x0+(b.x1-b.x0)*i/16,y=b.y0+(b.y1-b.y0)*j/16;if(!inPoly(x,y,p))continue;const d=polyDist(x,y,p);if(d>m+.01){m=d;best=[x,y]}}return best}
function despike(p){p=p.slice();for(let ch=true;ch&&p.length>2;){ch=false;for(let i=0;i<p.length;i++){const n=p.length,a=p[(i+n-1)%n],c=p[(i+1)%n];if(dist(...a,...c)<.02){const j=(i+1)%n;p=p.filter((_,k)=>k!==i&&k!==j);ch=true;break}}}return p}
function straighten(p){return p.filter((b,i)=>{const n=p.length,a=p[(i+n-1)%n],c=p[(i+1)%n];return Math.abs((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))>.002})}

let _geo=new WeakMap();
const dirty=()=>{_geo=new WeakMap()};
// граф стен этажа: узлы, рёбра с углами на ус, комнаты, наружный контур
function geo(b,f){let g=_geo.get(f);if(g)return g;
 const W=f.walls,nodes=[],edges=[];
 const node=(x,y)=>{let i=nodes.findIndex(n=>dist(n.x,n.y,x,y)<.035);if(i<0){nodes.push({x,y,out:[]});i=nodes.length-1}return i};
 const seen=new Set();
 W.forEach((w,i)=>{const L=dist(w.ax,w.ay,w.bx,w.by);if(L<.03)return;const ps=[0,L],dx=(w.bx-w.ax)/L,dy=(w.by-w.ay)/L;
  W.forEach((v,j)=>{if(i===j)return;for(const[x,y]of[[v.ax,v.ay],[v.bx,v.by]]){const q=segPt(x,y,w.ax,w.ay,w.bx,w.by);if(q.d<.035)ps.push(q.t*L)}
   const M=dist(v.ax,v.ay,v.bx,v.by)||1,e=[(v.bx-v.ax)/M,(v.by-v.ay)/M],X=lineX([w.ax,w.ay],[dx,dy],[v.ax,v.ay],e);
   if(X){const s=(X[0]-w.ax)*dx+(X[1]-w.ay)*dy,t=(X[0]-v.ax)*e[0]+(X[1]-v.ay)*e[1];if(s>.02&&s<L-.02&&t>.02&&t<M-.02)ps.push(s)}});
  ps.sort((a,b)=>a-b);let p0=0;for(const p of ps){if(p-p0<.03)continue;const a=node(w.ax+dx*p0,w.ay+dy*p0),c=node(w.ax+dx*p,w.ay+dy*p);const k=a<c?a+'_'+c:c+'_'+a;if(a!==c&&!seen.has(k)){seen.add(k);edges.push({w,a,b:c,s0:p0,s1:p,dx,dy})}p0=p}});
 const H=[];edges.forEach((e,i)=>{e.i=i;H.push({e,from:e.a,to:e.b,k:0},{e,from:e.b,to:e.a,k:1})});
 H.forEach((h,i)=>{h.i=i;const A=nodes[h.from],B=nodes[h.to];h.ang=Math.atan2(B.y-A.y,B.x-A.x);h.l=dist(A.x,A.y,B.x,B.y);h.d=[(B.x-A.x)/h.l,(B.y-A.y)/h.l];A.out.push(h)});
 nodes.forEach(n=>n.out.sort((a,b)=>a.ang-b.ang));
 H.forEach(h=>{const r=H[h.i^1],o=nodes[h.to].out;h.next=o[(o.indexOf(r)+o.length-1)%o.length]});
 const faces=[];H.forEach(h=>{if(h.f!=null)return;const f={hs:[]};let c=h,n=0;do{c.f=f;f.hs.push(c);c=c.next}while(c!==h&&n++<2000);const p=f.hs.map(q=>[nodes[q.from].x,nodes[q.from].y]);f.area=area(p);f.raw=p;f.room=f.area>.3;faces.push(f)});
 edges.forEach((e,i)=>{const L=H[i*2],R=H[i*2+1];e.L=L.f;e.R=R.f;e.ext=!L.f.room||!R.f.room;e.t=e.w.t||(e.ext?b.te:b.ti)});
 nodes.forEach(n=>{const o=n.out;n.fill=[];o.forEach(h=>{const t=h.e.t/2,nx=-h.d[1],ny=h.d[0];h.left=[n.x+nx*t,n.y+ny*t];h.right=[n.x-nx*t,n.y-ny*t]});
  if(o.length>1)o.forEach((h,i)=>{const g=o[(i+1)%o.length],t=h.e.t/2,u=g.e.t/2;const P=lineX([n.x-h.d[1]*t,n.y+h.d[0]*t],h.d,[n.x+g.d[1]*u,n.y-g.d[0]*u],g.d);if(P&&dist(...P,n.x,n.y)<4*Math.max(t,u)){h.left=P;g.right=P;n.fill.push(P)}else n.fill.push(h.left)})});
 edges.forEach((e,i)=>{const A=H[i*2],B=H[i*2+1];e.aL=A.left;e.aR=A.right;e.bR=B.left;e.bL=B.right;e.ops=[]});
 for(const o of f.ops||[]){const es=edges.filter(e=>e.w.id===o.w);const e=es.find(e=>o.s>=e.s0&&o.s<=e.s1)||es[0];if(e)e.ops.push(o)}
 edges.forEach(e=>e.ops.sort((a,b)=>a.s-b.s));
 const rooms=[],outs=[];
 faces.forEach(q=>{if(q.room){const d=[],ds=q.hs.map(h=>h.e.t/2);let p=despike(q.raw);if(p.length<3)return;
   const th=p.map((a,i)=>{const c=p[(i+1)%p.length];const h=q.hs.find(h=>dist(nodes[h.from].x,nodes[h.from].y,...a)<.02&&dist(nodes[h.to].x,nodes[h.to].y,...c)<.02);return h?h.e.t/2:.06});
   const inn=inset(p,th);rooms.push({poly:p,inner:inn,area:Math.max(0,area(inn)),c:centerOf(p),hs:q.hs,face:q})}
  else if(q.area<-.3){const t=q.hs.reduce((m,h)=>Math.max(m,h.e.t),0);let p=straighten(despike(q.raw).reverse());if(p.length>2)outs.push({poly:p,outer:inset(p,-t/2),area:area(p)})}});
 const outer=outs.filter(o=>!outs.some(q=>q!==o&&q.area>o.area&&inPoly(...o.poly[0],q.poly)&&inPoly(...o.poly[1],q.poly)));
 rooms.forEach(r=>{r.meta=(f.rooms||[]).find(m=>inPoly(m.x,m.y,r.poly)&&!rooms.some(q=>q!==r&&q.area<r.area&&inPoly(m.x,m.y,q.poly)&&inPoly(...q.poly[0],r.poly)))||null;r.name=r.meta?.name||'Комната';r.fin=r.meta?.fin||'oak'});
 g={nodes,edges,rooms,outs:outer};_geo.set(f,g);return g}
const wallById=(f,id)=>f.walls.find(w=>w.id===id);
const wallLen=w=>dist(w.ax,w.ay,w.bx,w.by);
function baseY(b,i){if(b.ug){let y=0;for(let k=b.floors.length-1;k>=i;k--)y-=(b.floors[k].gap||0)+SLAB+b.floors[k].h;return y}let y=b.found.h;for(let k=0;k<i;k++)y+=b.floors[k].h+SLAB;return y}
const toWorld=(b,x,y)=>{const a=b.rot*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return[b.x+x*c-y*s,b.y+x*s+y*c]};
const toLocal=(b,x,y)=>{const a=-b.rot*Math.PI/180,c=Math.cos(a),s=Math.sin(a);x-=b.x;y-=b.y;return[x*c-y*s,x*s+y*c]};
function bOutline(b,i=0){const r=[];for(const o of (b.floors[i]?geo(b,b.floors[i]).outs:[]))r.push(o.outer.map(p=>toWorld(b,...p)));return r}
// добавить стену, не дублируя уже существующие участки
function addWall(f,ax,ay,bx,by,t){const L=dist(ax,ay,bx,by);if(L<.1)return[];const dx=(bx-ax)/L,dy=(by-ay)/L;let free=[[0,L]];
 for(const w of f.walls){const p=[w.ax-ax,w.ay-ay],q=[w.bx-ax,w.by-ay];if(Math.abs(p[0]*dy-p[1]*dx)>.04||Math.abs(q[0]*dy-q[1]*dx)>.04)continue;let a=p[0]*dx+p[1]*dy,b=q[0]*dx+q[1]*dy;if(a>b)[a,b]=[b,a];free=free.flatMap(([s,e])=>b<=s+.01||a>=e-.01?[[s,e]]:[[s,Math.max(s,a)],[Math.min(e,b),e]].filter(z=>z[1]-z[0]>.08))}
 return free.map(([s,e])=>{const w={id:uid(),ax:R2(ax+dx*s),ay:R2(ay+dy*s),bx:R2(ax+dx*e),by:R2(ay+dy*e)};if(t)w.t=t;f.walls.push(w);return w})}
function addRect(f,x0,y0,x1,y1){addWall(f,x0,y0,x1,y0);addWall(f,x1,y0,x1,y1);addWall(f,x1,y1,x0,y1);addWall(f,x0,y1,x0,y0)}
// проём на ближайшей стене
function nearWall(f,x,y,max=.5){let b=null;for(const w of f.walls){const q=segPt(x,y,w.ax,w.ay,w.bx,w.by);if(q.d<max&&(!b||q.d<b.d))b={...q,w,s:q.t*wallLen(w)}}return b}
function addOp(f,k,x,y,o={}){const n=nearWall(f,x,y,.6);if(!n)return null;const D=OPEN[k],L=wallLen(n.w),w=Math.min(o.w||D.w,L-.1);const op={id:uid(),k,w:n.w.id,s:R2(clamp(n.s,w/2+.05,L-w/2-.05)),W:R2(w),H:o.h||D.h,sill:o.sill??D.s};if(o.flip)op.flip=o.flip;f.ops.push(op);return op}

/* ---------- заготовки ---------- */
const newFloor=(h=2.7)=>({id:uid(),h,walls:[],ops:[],items:[],rooms:[],nets:[]});
function newB(name,x,y,o={}){const s=o.sys||'frame';return{id:uid(),name,x,y,rot:o.rot||0,sys:s,te:o.te||SYSTEMS[s].ti,ti:SYSTEMS[s].tn,fac:o.fac||'plank',facC:o.facC||FACADES[o.fac||'plank'].c,found:{t:o.ft||'pile',h:o.fh??FOUNDS[o.ft||'pile'].h},roof:{t:o.roof||'gable',a:o.a??35,over:o.over??.4,dir:o.dir||'auto',mat:o.rm||'seam',c:o.rc||'#2b2e31'},rail:true,floors:[newFloor(o.h)]}}
const it=(k,x,y,rot=0,o={})=>({id:uid(),k,x,y,rot,...o});
const room=(f,x,y,name,fin='oak')=>f.rooms.push({x,y,name,fin});
const PRE={
 empty:{n:'Пустая постройка',d:'Рисуете стены сами',f:(x,y)=>newB('Новый дом',x,y)},
 box:{n:'Коробка 8 × 10',d:'Только наружные стены',f:(x,y)=>{const b=newB('Дом',x,y);addRect(b.floors[0],-4,-5,4,5);return b}},
 barn:{n:'Барнхаус 6 × 9',d:'Гостиная, спальня, санузел',f:(x,y)=>{const b=newB('Барнхаус',x,y,{fac:'metal',a:40,over:.25,dir:'y'}),f=b.floors[0];addRect(f,-3,-4.5,3,4.5);addWall(f,-3,-.9,3,-.9);addWall(f,.7,-4.5,.7,-.9);
  addOp(f,'pano',0,4.5,{w:4.2,h:2.4});addOp(f,'edoor',3,.1);addOp(f,'wide',-3,2.2);addOp(f,'win',-1.2,-4.5);addOp(f,'strip',1.9,-4.5,{w:.8});addOp(f,'door',-.4,-.9);addOp(f,'door',1.5,-.9,{w:.7});addOp(f,'win',3,2.9);
  const S=f.walls.filter(w=>Math.abs(w.ay-w.by)<.01&&Math.abs(w.ay-4.5)<.01);S.forEach(w=>{w.fac='plank'});
  room(f,0,2,'Кухня-гостиная');room(f,-1.5,-3,'Спальня');room(f,2,-3,'Санузел','tile');
  f.items.push(it('bed',-2.05,-2.7,270),it('ward',.32,-3.6,90,{w:1.4}),it('shower',2.4,-3.95,0),it('wc',1.15,-4.1,0),it('basin',2.62,-2.3,90),it('sofa',-2.4,2.9,270),it('ctable',-1.2,2.9,90),it('kitchen',-1.55,-.53,180,{w:1.5}),it('fridge',-2.62,-.5,180),it('table4',1.4,1.9,90),it('stove',2.5,3.9,0),it('rug',-1.3,2.9,90));return b}},
 bath:{n:'Баня 4 × 6',d:'Парная, душ, комната отдыха',f:(x,y)=>{const b=newB('Баня',x,y,{fac:'metal',roof:'shed',a:8,over:.3,h:2.4,dir:'x'}),f=b.floors[0];addRect(f,-2,-3,2,3);addWall(f,-2,-.8,2,-.8);addWall(f,.3,-3,.3,-.8);
  addOp(f,'slide',-2,1.4,{w:2});addOp(f,'win',0,3,{w:1.6,h:1.2});addOp(f,'door',-.8,-.8,{w:.7,h:1.95});addOp(f,'door',1.1,-.8,{w:.7});addOp(f,'strip',-1,-3,{w:.8});
  room(f,0,1,'Комната отдыха');room(f,-1,-2,'Парная','dark');room(f,1.2,-2,'Душ','gray');f.items.push(it('sbench',-1,-2.6,0,{w:2.1}),it('sstove',-.05,-1.25,0),it('shower',1.5,-2.45,0),it('table4',.6,1.4,0),it('sofas',1.55,1.4,90));return b}},
 two:{n:'Дом 8 × 9, два этажа',d:'Лестница, 3 спальни, 2 санузла',f:(x,y)=>{const b=newB('Дом',x,y,{fac:'plaster',ft:'slab',sys:'gas',a:32,over:.5,rm:'tile',rc:'#5a3a30'}),f=b.floors[0];addRect(f,-4,-4.5,4,4.5);addWall(f,-4,-.8,4,-.8);addWall(f,-1,-4.5,-1,-.8);addWall(f,1.6,-4.5,1.6,-.8);
  addOp(f,'edoor',.3,-4.5);addOp(f,'pano',-1.6,4.5,{w:2.8});addOp(f,'wide',2.4,4.5);addOp(f,'wide',-4,2);addOp(f,'win',4,2);addOp(f,'win',4,-2.6);addOp(f,'strip',-4,-2.6);addOp(f,'hole',.3,-.8,{w:1.4});addOp(f,'door',-1,-1.6);addOp(f,'door',1.6,-1.6);
  room(f,0,2,'Кухня-гостиная');room(f,.3,-3,'Прихожая','tile');room(f,-2.5,-3,'Котельная / санузел','tile');room(f,3,-3,'Кабинет');
  f.items.push(it('stairs',3.35,1.95,180,{w:1,d:3.4}),it('sofa',-3.35,2.6,270),it('ctable',-2.2,2.6,90),it('kitchen',-2.45,-.4,180,{w:2.8}),it('table6',.5,2.4,90),it('desk',2.8,-4.05,0),it('wc',-3.4,-1.35,180),it('basin',-3.7,-2.4,270),it('washer',-1.5,-4.05,0),it('ward',1.25,-3.4,90,{w:1.6}));
  const g=newFloor(2.5);b.floors.push(g);addRect(g,-4,-4.5,4,4.5);addWall(g,-4,-.6,4,-.6);addWall(g,-.6,-4.5,-.6,-.6);addWall(g,1.7,-4.5,1.7,-.6);addWall(g,.2,-.6,.2,4.5);
  addOp(g,'win',-2.4,-4.5);addOp(g,'win',2.8,-4.5);addOp(g,'wide',-1.9,4.5);addOp(g,'win',2,4.5);addOp(g,'strip',.55,-4.5,{w:.8});addOp(g,'door',-.6,-1.3,{});addOp(g,'door',2.3,-.6);addOp(g,'door',.2,.6);addOp(g,'door',.6,-.6,{w:.7});
  room(g,-2,2,'Спальня');room(g,2,2,'Холл');room(g,-2.5,-3,'Детская');room(g,3,-3,'Спальня 2');room(g,.5,-3,'Санузел','tile');
  g.items.push(it('bed',-2.9,2.4,270),it('ward',-.15,3.2,90,{w:2}),it('beds',-3.4,-3.3,0),it('desk',-1.6,-4.05,0),it('beds',3.4,-3.3,0),it('bath',.55,-4.05,0),it('wc',-.2,-2.8,270),it('basin',1.35,-2.6,90));return b}},
 cont:{n:'Контейнер 20 футов',d:'6,06 × 2,44 м, сталь',f:(x,y)=>{const b=newB('Контейнер',x,y,{sys:'steel',fac:'metal',roof:'flat',ft:'slab',fh:.15,h:2.4}),f=b.floors[0];addRect(f,-3,-1.2,3,1.2);addOp(f,'slide',0,1.2);addOp(f,'win',3,0,{w:1});room(f,0,0,'Модуль');return b}},
 garage:{n:'Гараж 4 × 6',d:'Ворота и боковая дверь',f:(x,y)=>{const b=newB('Гараж',x,y,{ft:'slab',fh:.15,fac:'board',roof:'shed',a:7,dir:'y',h:2.6}),f=b.floors[0];addRect(f,-2,-3,2,3);addOp(f,'gate',0,3);addOp(f,'edoor',2,-1.8,{w:.9});addOp(f,'strip',-2,-1);room(f,0,0,'Гараж','conc');f.items.push(it('bench',0,-2.55,0),it('moto',1.2,.3,0));return b}},
 shop:{n:'Мастерская с жилым верхом',d:'Терраса на крыше первого этажа',f:(x,y)=>{const b=newB('Мастерская',x,y,{sys:'steel',fac:'metal',ft:'slab',fh:.15,h:2.7,a:35,over:.3,dir:'y'}),f=b.floors[0];addRect(f,-3.6,-6,3.6,6);addWall(f,-1.2,-6,-1.2,6);addWall(f,1.2,-1,1.2,6);addWall(f,-1.2,-1,3.6,-1);addWall(f,1.2,-6,1.2,-1);
  addOp(f,'gate',-2.4,6,{w:2,h:2.2});addOp(f,'gate',2.4,6,{w:2,h:2.2});addOp(f,'hole',0,6,{w:2,h:2.3});addOp(f,'door',0,-1);addOp(f,'door',-1.2,2);addOp(f,'door',1.2,2);addOp(f,'door',1.2,-2);addOp(f,'strip',3.6,-3.5);addOp(f,'strip',0,-6);
  room(f,-2.4,0,'Хранение','conc');room(f,0,3,'Выдача','conc');room(f,2.4,3,'Сервис','gray');room(f,0,-3,'Раздевалка');room(f,2.4,-3,'Санузел','tile');
  f.items.push(it('moto',-2.9,4.2,0),it('moto',-1.9,4.2,0),it('moto',-2.9,1.6,0),it('moto',-1.9,1.6,0),it('moto',-2.9,-1,0),it('bench',2.4,-.55,0,{w:2}),it('moto',2.4,3,0),it('shelf',-2.4,-5.7,0,{w:2}),it('ward',-.85,-3.5,270,{w:3}),it('shower',3.05,-5.45,0),it('wc',1.75,-5.6,0),it('basin',3.25,-1.8,90),it('stairs',4.2,-1.9,0,{w:1,d:4.4}));
  const g=newFloor(2.5);b.floors.push(g);addRect(g,-2.7,-5.6,2.7,.6);addWall(g,-2.7,-3.4,2.7,-3.4);
  addOp(g,'pano',0,.6,{w:4,h:2.3});addOp(g,'edoor',2.7,-.5);addOp(g,'win',-2.7,-1.6);addOp(g,'strip',0,-5.6);addOp(g,'door',1.6,-3.4);g.walls.forEach(w=>w.fac='plank');
  room(g,0,-1.5,'Гостиная');room(g,0,-4.5,'Санузел','tile');g.items.push(it('kitchen',-1.4,-3.03,180,{w:2.2}),it('sofa',-2.1,-.9,270),it('ctable',-.95,-.9,90),it('bath',-1.7,-5.1,0),it('wc',1.9,-5.2,0),it('table4',1.1,-1.7,0),it('lounge',-1.6,3,0),it('lounge',1.6,3,0),it('table4',0,4.4,0));return b}}
};
const newDoc=(w=24,d=30)=>({plot:{w,d,fence:'metal',fh:1.8,gate:{side:'s',p:.5,w:4},ground:'lawn',m1:4,m2:3},blds:[],items:[],zones:[]});
const newProj=(name,doc)=>({v:1,id:uid(),name,updated:Date.now(),cur:0,vars:[{id:uid(),name:'Вариант 1',doc}],prices:{},links:{}});
function demoDoc(){const d=newDoc(28,24);d.plot.gate={side:'s',p:.72,w:5};
 const a=PRE.barn.f(7.5,8.7);a.rot=0;const s=PRE.bath.f(14.2,7.2);s.name='Баня';s.rot=0;const m=PRE.shop.f(20.3,10.4);d.blds.push(a,s,m);
 const z=(k,x0,y0,x1,y1,n)=>d.zones.push({id:uid(),k,p:[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],name:n||''});
 z('pave',16.4,.2,27.8,23.8);z('deck',10.7,3.9,12.1,10.1);
 d.zones.push({id:uid(),k:'gravel',p:Array.from({length:18},(_,i)=>[R2(8+3*Math.cos(i*Math.PI/9)),R2(17.6+3*Math.sin(i*Math.PI/9))]),name:'Костровая'});
 d.zones.push({id:uid(),k:'pave',path:1,w:1,p:[[16.8,14.6],[12.6,14.6],[10.9,16.6]],name:''},{id:uid(),k:'pave',path:1,w:1,p:[[12.6,14.6],[10.9,8.3]],name:''});
 d.items.push(it('fire',8,17.6,0,{name:'Костровая'}),it('gbench',8,15.5,0),it('gbench',5.9,17.6,270),it('gbench',8,19.7,180),it('chair2',10,18.8,130),it('chair2',9.9,16.4,50),it('tub',11.4,2.5,0),it('carport',19.4,20.6,90,{name:'Навес'}),it('atv',19.4,20.6,90),it('bbq',4.4,20.6,200),it('car',25.2,19.6,0),
  it('tree',2,3,0),it('tree',2.2,13.2,40,{w:2.6,d:2.6,h:6}),it('tree',3,21.6,10),it('birch',1.6,17.4,0),it('birch',12.4,21.8,30),it('fir',14.6,22,0),it('fir',1.7,9.2,0,{h:4}),it('bush',5.4,22.6,0),it('bush',10,22.4,0),it('bush',4,14.2,0),it('bush',12.6,12.2,0),it('bush',2,6.2,0),
  it('hedge',15.6,18.6,90,{w:6}),it('glamp',12.2,16.4,0),it('glamp',5,16,0),it('glamp',11.5,12.4,0),it('glamp',16.2,14,0),it('beds2',13.6,19.2,0),it('septic',14.4,12,0),it('well',13.6,1.4,0),it('pole',26.9,22.8,0));
 for(const b of d.blds)autoNets(b);return d}

/* ---------- сети: автоматическая расстановка и трассы ---------- */
const WET={kitchen:1,basin:1,bath:1,shower:1,wc:1,washer:1,sinkk:1,tub:0};
function autoNets(b,only){b.floors.forEach((f,i)=>{const g=geo(b,f);f.nets=only?f.nets.filter(p=>netOf(p.k)!==only):[];const add=(k,x,y)=>{const n=netOf(k);if(only&&n!==only)return;f.nets.push({id:uid(),k,x:R2(x),y:R2(y),h:k==='lamp'?R2(f.h-.05):NETS[n].k[k].h})};
 if(!g.rooms.length)return;const wetR=g.rooms.filter(r=>/сан|душ|котел|прачеч|ванн|туал/i.test(r.name));const tech=wetR.find(r=>/котел/i.test(r.name))||wetR[0]||g.rooms.slice().sort((a,b)=>a.area-b.area)[0];
 const corner=(r,k)=>{const p=r.inner[k%r.inner.length],c=r.c,l=dist(...p,...c)||1;return[p[0]+(c[0]-p[0])/l*.18,p[1]+(c[1]-p[1])/l*.18]};
 if(i===0){const d=f.ops.find(o=>OPEN[o.k].ext);let q=null;if(d){const w=wallById(f,d.w),L=wallLen(w),ux=(w.bx-w.ax)/L,uy=(w.by-w.ay)/L,s=d.s+d.W/2+.4<L-.2?d.s+d.W/2+.35:d.s-d.W/2-.35;for(const k of[1,-1]){const x=w.ax+ux*s-uy*.2*k,y=w.ay+uy*s+ux*.2*k;if(g.rooms.some(r=>inPoly(x,y,r.inner)))q=[x,y]}}add('panel',...(q||corner(g.rooms[0],0)));
  if(wetR.length||f.items.some(t=>WET[t.k])){add('inlet',...corner(tech,0));add('boil',...corner(tech,1));add('stack',...corner(tech,2))}if(b.floors.reduce((s,f)=>s+geo(b,f).rooms.reduce((x,r)=>x+r.area,0),0)>30)add('heater',...corner(tech,3))}
 g.rooms.forEach(r=>{const steam=/парн/i.test(r.name),wet=wetR.includes(r);const n=Math.max(1,Math.round(r.area/16));if(n===1)add('lamp',...r.c);else{const bb=bbox(r.inner),hz=bb.x1-bb.x0>bb.y1-bb.y0;for(let k=0;k<n;k++){const t=(k+.5)/n,x=hz?bb.x0+(bb.x1-bb.x0)*t:r.c[0],y=hz?r.c[1]:bb.y0+(bb.y1-bb.y0)*t;if(inPoly(x,y,r.inner))add('lamp',x,y);else add('lamp',...r.c)}}
  const dr=f.ops.find(o=>OPEN[o.k].g==='door'&&r.hs.some(h=>h.e.ops.includes(o)));if(dr){const w=wallById(f,dr.w),L=wallLen(w),ux=(w.bx-w.ax)/L,uy=(w.by-w.ay)/L;let done=0;for(const s of[dr.s+dr.W/2+.15,dr.s-dr.W/2-.15])for(const k of[1,-1]){const x=w.ax+ux*s-uy*.14*k,y=w.ay+uy*s+ux*.14*k;if(!done&&s>.1&&s<L-.1&&inPoly(x,y,r.inner)){add('sw',x,y);done=1}}}
  if(steam)return;let per=0;const p=r.inner;const step=wet?5:3.2;let acc=step*.45;for(let k=0;k<p.length;k++){const a=p[k],c=p[(k+1)%p.length],L=dist(...a,...c),ux=(c[0]-a[0])/L,uy=(c[1]-a[1])/L;while(acc<per+L){const s=acc-per,x=a[0]+ux*s-uy*.05,y=a[1]+uy*s+ux*.05;const nw=nearWall(f,x,y,.4);const bad=nw&&f.ops.some(o=>o.w===nw.w.id&&o.sill<.4&&Math.abs(o.s-nw.s)<o.W/2+.1);if(!bad&&s>.15&&s<L-.15){add('sock',x,y);acc+=step}else acc+=.3}per+=L}});
 for(const t of f.items){if(!WET[t.k])continue;const a=t.rot*Math.PI/180,D=CAT[t.k],dd=(t.d||D.d)/2-.08;const x=t.x+Math.sin(a)*dd,y=t.y-Math.cos(a)*dd;add('tap',x,y);add('drain',x+.12*Math.cos(a),y+.12*Math.sin(a));if(t.k==='kitchen')add('power',x-.5*Math.cos(a),y-.5*Math.sin(a))}
 for(const o of f.ops){if(OPEN[o.k].g!=='win')continue;const w=wallById(f,o.w);if(!w)continue;const L=wallLen(w),ux=(w.bx-w.ax)/L,uy=(w.by-w.ay)/L;for(const k of[1,-1]){const x=w.ax+ux*o.s-uy*.2*k,y=w.ay+uy*o.s+ux*.2*k;const r=g.rooms.find(r=>inPoly(x,y,r.inner));if(r&&b.floors[0].nets.some(p=>p.k==='heater')&&!/парн/i.test(r.name))add('rad',x,y)}}})}
const elbow=(a,b)=>Math.abs(a.x-b.x)>Math.abs(a.y-b.y)?[[a.x,a.y],[b.x,a.y],[b.x,b.y]]:[[a.x,a.y],[a.x,b.y],[b.x,b.y]];
// трассы: электрика — группами по комнатам, остальное — кратчайшим деревом от источника
function routes(b,fi){const f=b.floors[fi],g=geo(b,f),out=[];for(const n in NETS){const pts=f.nets.filter(p=>netOf(p.k)===n);if(!pts.length)continue;let src=pts.find(p=>p.k===NETS[n].src),riser=0;if(!src)for(let k=0;k<b.floors.length&&!src;k++){const s=b.floors[k].nets.find(p=>p.k===NETS[n].src);if(s){src={...s,h:.1};riser=Math.abs(baseY(b,fi)-baseY(b,k))}}
 if(!src){out.push({n,lines:[],len:0,noSrc:1,cnt:pts.length});continue}const rest=pts.filter(p=>p.k!==NETS[n].src),lines=[];let len=riser;const M=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);const lay=n==='el'?f.h-.1:n==='he'?.08:n==='wa'?.12:.03;
 if(n==='el'){const gr={};rest.forEach(p=>{const r=g.rooms.findIndex(r=>inPoly(p.x,p.y,r.poly));const k=(p.k==='sock'?'s':p.k==='power'?'p'+p.id:'l')+r;(gr[k]=gr[k]||[]).push(p)});for(const k in gr){let c=src;const L=gr[k].slice();len+=Math.abs(lay-src.h);while(L.length){L.sort((a,b)=>M(c,a)-M(c,b));const p=L.shift();lines.push({p:elbow(c,p),a:c.h,b:p.h,lay});len+=M(c,p)+Math.abs(lay-p.h)*(L.length?2:1);c=p}}out.push({n,lines,len,groups:Object.keys(gr).length,cnt:rest.length})}
 else{const T=[src],L=rest.slice();while(L.length){let bi=0,bt=T[0],bd=1e9;L.forEach((p,i)=>T.forEach(t=>{const d=M(p,t);if(d<bd){bd=d;bi=i;bt=t}}));const p=L.splice(bi,1)[0];lines.push({p:elbow(bt,p),a:bt.h,b:p.h,lay});len+=bd+Math.abs(lay-p.h);T.push(p)}out.push({n,lines,len,cnt:rest.length})}}return out}
function siteRoutes(d){const out=[];const S={pole:['el','panel'],well:['wa','inlet'],septic:['se','stack']};for(const t of d.items){const s=S[t.k];if(!s)continue;for(const b of d.blds){const p=b.floors[0].nets.find(q=>q.k===s[1]);if(!p)continue;const w=toWorld(b,p.x,p.y);const same=d.items.filter(q=>q.k===t.k);const near=same.sort((a,c)=>dist(a.x,a.y,...w)-dist(c.x,c.y,...w))[0];if(near!==t)continue;const l=elbow(t,{x:w[0],y:w[1]});out.push({n:s[0],p:l,len:Math.abs(w[0]-t.x)+Math.abs(w[1]-t.y),b})}}return out}

/* ---------- состояние, история, хранение ---------- */
const S={proj:null,view:'3d',bi:0,fi:0,cut:-1,sel:null,tool:'sel',mode:'look',hour:15,piles:false,nets:false,labels:true,net:'el',netAdd:null,siteNet:false};
const doc=()=>S.proj.vars[S.proj.cur].doc;
const B=()=>doc().blds[S.bi]||null, F=()=>B()?.floors[S.fi]||null;
const hist={u:[],r:[],last:''};
function histReset(){hist.u=[];hist.r=[];hist.last=JSON.stringify(doc())}
function commit(skipUI){dirty();const s=JSON.stringify(doc());if(s!==hist.last){hist.u.push(hist.last);if(hist.u.length>80)hist.u.shift();hist.r=[];hist.last=s;touchProj()}if(!skipUI)refresh();view3dDirty()}
function touchProj(){const p=S.proj;if(p.demo){delete p.demo;p.id=uid()}p.updated=Date.now();p.unsynced=1;Store.save()}
function undo(k){const a=k?hist.r:hist.u,b=k?hist.u:hist.r;if(!a.length)return;b.push(hist.last);hist.last=a.pop();S.proj.vars[S.proj.cur].doc=JSON.parse(hist.last);dirty();S.sel=null;S.bi=clamp(S.bi,0,Math.max(0,doc().blds.length-1));S.fi=clamp(S.fi,0,Math.max(0,(B()?.floors.length||1)-1));touchProj();refresh();view3dDirty()}
const Store={all:{},db:null,ro:false,t:0,busy:false,status:'local',
 load(){try{const j=JSON.parse(localStorage.getItem('dvor.v1')||'null');if(j){this.all=j.all||{};return j.cur}}catch(e){}return null},
 local(){try{localStorage.setItem('dvor.v1',JSON.stringify({cur:S.proj.id,all:this.all}))}catch(e){}},
 save(){const p=S.proj;if(!p.demo)this.all[p.id]=p;clearTimeout(this.t);this.t=setTimeout(()=>{this.local();this.push()},900);this.show()},
 async push(){if(!this.db||this.ro)return this.show();if(this.busy){this.again=1;return}this.busy=true;for(const p of Object.values(this.all)){if(!p.unsynced)continue;const up=p.updated,c=clone(p);delete c.unsynced;const data=JSON.stringify(c);if(new Blob([data]).size>235e3){this.big=1;continue}this.big=0;try{await this.db.doc('projects/'+p.id).set({name:p.name,updated:up,data});this.err=0;if(p.updated===up)delete p.unsynced}catch(e){this.err=1;if(e.code==='invalid_argument'){this.ro=true;break}}}this.busy=false;this.local();this.show();if(this.again){this.again=0;this.push()}},
 async start(){try{this.db=await window.claude?.use?.('db')}catch(e){}if(!this.db)return this.show();
  this.db.collection('projects').onSnapshot(s=>{let ch=false;const ids=new Set();for(const d of s.docs){ids.add(d.id);const v=d.data();const l=this.all[d.id];if(l&&l.updated>=v.updated)continue;try{const p=JSON.parse(v.data);p.updated=v.updated;const cur=S.proj.id===d.id,ci=S.proj.cur;this.all[d.id]=p;ch=true;if(cur||(S.proj.demo&&!this.opened)){this.opened=1;if(cur)p.cur=Math.min(ci,p.vars.length-1);openProj(p,1)}}catch(e){}}
   if(!s.metadata.fromCache&&!s.metadata.hasPendingWrites)for(const id in this.all)if(!ids.has(id)&&!this.all[id].unsynced&&id!==S.proj.id){delete this.all[id];ch=true}
   if(ch)this.local();this.ok=!s.metadata.fromCache;this.show();if(this.ok)this.push()},e=>{this.db=null;this.show()})},
 async del(id){delete this.all[id];this.local();try{await this.db?.doc('projects/'+id).delete()}catch(e){}},
 show(){const el=document.getElementById('sync');if(!el)return;const p=S.proj;el.textContent=p.demo?'Пример':!this.db?'Сохранено здесь':this.ro?'Только просмотр':this.big?'Проект слишком большой':this.err?'Нет связи, сохранено здесь':p.unsynced?'Сохраняю…':'Сохранено везде'}};
