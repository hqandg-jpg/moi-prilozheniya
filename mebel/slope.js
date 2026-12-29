// Секционные шкафы под скос: мансарда, лестница. m.slp={side:'L'|'R' низкая сторона, ang угол от пола, h высота у низкой стороны}
// Скос общий на весь ряд секций: у каждой секции свой сдвиг slOff внутри ряда шириной slTot.
const SLP={min:15,max:75},rad=a=>a*Math.PI/180;
const slNorm=(s,H)=>{const ang=Math.max(SLP.min,Math.min(SLP.max,+s.ang||45));return{side:s.side==='R'?'R':'L',ang,h:Math.max(120,Math.min(H-40,+s.h||600))}};
// линия верха корпуса: y = min(cap, s*x+b), x от левого края этой секции
function slLine(m,d){if(!m.slp||!m.wr||d.sl)return null;const c=WCTX.get(m)||{},off=c.slOff||0,tot=c.slTot||d.W,q=slNorm(m.slp,d.H),k=Math.tan(rad(q.ang)),L=q.side==='L';
  const ln={s:L?k:-k,b:L?q.h+k*off:q.h+k*(tot-off),cap:d.H,ang:q.ang,side:q.side,off,tot,h:q.h,cos:Math.cos(rad(q.ang))};ln.xk=(d.H-ln.b)/ln.s;
  return Math.min(ln.s*0+ln.b,ln.s*d.W+ln.b)>=d.H-.5?null:ln}
const slY=(ln,x,gap=0,cg=gap)=>Math.min(ln.cap-cg,ln.s*x+ln.b-gap/ln.cos); // высота под линией с отступом gap по нормали
const clipH=(P,f)=>{const o=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],u=f(a),v=f(b);if(u>=-1e-6)o.push(a);if(u>1e-6&&v<-1e-6||u<-1e-6&&v>1e-6){const k=u/(u-v);o.push([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k])}}return o};
// обрезать прямоугольник детали линией; fp это контур в плоскости фасада от угла детали
function slCut(p){const q=p.sln,x1=p.x+p.sx,P=clipH(clipH([[p.x,p.y],[x1,p.y],[x1,q.y1],[p.x,q.y1]],a=>q.s*a[0]+q.b-a[1]),a=>q.c-a[1]);delete p.fp;
  if(P.length<3){p.sy=0;return p}const X=P.map(a=>a[0]),Y=P.map(a=>a[1]);
  if(q.free){const a=Math.min(...X),b=Math.max(...X);p.x=r1(a);p.sx=r1(b-a)}
  p.sy=r1(Math.max(...Y)-p.y);const R=P.map(a=>[Math.max(0,r2(a[0]-p.x)),Math.max(0,r2(a[1]-p.y))]).filter((a,i,A)=>{const b=A[(i+A.length-1)%A.length];return Math.hypot(a[0]-b[0],a[1]-b[1])>.05});
  if(!(R.length===4&&R.every(a=>(a[0]<.1||a[0]>p.sx-.1)&&(a[1]<.1||a[1]>p.sy-.1))))p.fp=R;return p}
const slH=(p,x)=>p.sln&&p.fp?Math.max(0,Math.min(p.sy,p.sln.s*(p.x+x)+p.sln.b-p.y)):p.sy; // высота фронта на расстоянии x от его левого края
const slHY=p=>p.fp&&p.door&&p.door.hx!==undefined?slH(p,p.door.hx>0?p.sx-45:45):p.sy;
const slEd=p=>p.fp?slH(p,p.he==='R'?p.sx:0):p.sy;
const slSay=(p,s)=>{p.note=p.note?p.note+', '+s:s};
// контур корпуса секции: для чертежей
const slOut=(ln,W)=>{const P=clipH(clipH([[0,0],[W,0],[W,ln.cap],[0,ln.cap]],a=>ln.s*a[0]+ln.b-a[1]),a=>ln.cap-a[1]);return P};
function slBox(D,o,X,Y,st){const d=o.c.d,W=o.wd||d.W;if(o.c.sln)D.p(slOut(o.c.sln,W).map(a=>[X(a[0]),Y(a[1])]),st);else D.r(X(0),Y(d.H),W,d.H,st)}
const slPt=(D,p,X,Y,st)=>p.fp?D.p(p.fp.map(a=>[X(p.x+a[0]),Y(p.y+a[1])]),st):D.r(X(p.x),Y(p.y+p.sy),p.sx,p.sy,st);

const _wrCtx=wrCtx;wrCtx=function(S){const R=_wrCtx(S);R.forEach(r=>{const tot=r.ms.reduce((s,m)=>s+(+m.W||0),0);let a=0;r.ms.forEach(m=>{Object.assign(WCTX.get(m),{slOff:a,slTot:tot});a+=+m.W||0})});return R};
const _calcW=calcW;calcW=function(A){const{m,d,G}=A,ln=slLine(m,d);if(!ln)return _calcW(A);
  const{W,H,t,ft,bt}=d,lo=ln.side,hi=lo==='L'?'R':'L',skip=[],yI=x=>slY(ln,x,t),low=(a,b)=>Math.min(yI(a),yI(b)),a1=r1(ln.ang);
  // дверь под скосом открывается только от высокой стороны: иначе её верх упрётся в потолок
  const cw=dist(wrSec(m).map(c=>c.w),W-2*t-(wrSec(m).length-1)*t,60);let x=t;
  const m2=Object.assign({},m,{sec:wrSec(m).map((c,i)=>{const a=x,b=x+cw[i];x=b+t;return low(a-t,b+t)<H-t-1?Object.assign({},c,{d:hi}):c})});
  const drawer=(k,l,x0,x1,y,h,...r)=>{if(y+h>low(x0,x1)-3){skip.push(k);return}return A.drawer(k,l,x0,x1,y,h,...r)};
  const c=_calcW(Object.assign({},A,{m:m2,drawer})),{parts,vis,hw,warn}=c;c.sln=ln;
  for(let i=warn.length-1;i>=0;i--)if(/лучше двойная|^Боковина .* длиннее листа/.test(warn[i]))warn.splice(i,1);
  const drop=new Set(),pins=n=>{const e=hw.find(h=>h.n==='Полкодержатель');if(e)e.q-=n};
  const set=(p,gap,cg,o={})=>{p.sln=Object.assign({s:ln.s,b:ln.b-gap/ln.cos,c:H-cg,y1:p.y+p.sy},o);slCut(p);return p};
  let cutS=0;
  parts.forEach(p=>{const k=p.key;if(p.grp!=='body'&&!/^front/.test(k))return;
    if(k==='top'){drop.add(p);return}
    if(p.or==='V'){const top=p.y+p.sy,side=/^side/.test(k),isHi=side&&(k==='sideR')===(hi==='R');
      if(isHi){if(slY(ln,p.x)>=H-.2&&slY(ln,p.x+p.sx)>=H-.2)return;set(p,0,0)}
      else{if(side||top>Math.min(yI(p.x),yI(p.x+p.sx))-.05){if(low(p.x,p.x+p.sx)>=top-.05&&!side)return;set(p,t,t);if(!p.fp&&p.sy<=0){drop.add(p);return}}else return}
      if(p.sy<60){drop.add(p);return}p.L=p.sy;if(p.fp)slSay(p,`верх срезать под ${a1}°`);return}
    if(p.or==='H'){if(low(p.x,p.x+p.sx)>=p.y+p.sy-.05)return;const w0=p.sx;set(p,t,t,{free:1});if(p.sy<t-.2||p.sx<70){drop.add(p);if(/^sh/.test(k))pins(4);return}
      p.L=p.sx;if(w0-p.sx>.05||p.fp){cutS++;if(/^sh/.test(k))pins(2);slSay(p,`${lo==='L'?'левый':'правый'} торец срезать под ${a1}°, крепить к скошенной крышке`)}return}
    if(p.or==='B'){if(low(p.x,p.x+p.sx)>=p.y+p.sy-.05&&p.mat==='c')return;if(p.mat==='b')set(p,0,0);else set(p,t,t);if(p.sy<30){drop.add(p);return}p.L=p.sx;p.B=p.sy;if(p.fp)slSay(p,'срезать по скосу');return}
    if(p.or==='F'){const o=p.y+p.sy;if(p.door&&p.door.pull&&skip.includes(k.slice(5))){drop.add(p);return}
      set(p,d.gT,d.gT);if(!p.fp&&Math.abs(p.y+p.sy-o)<.3){delete p.sln;return}
      if(p.sy<100||p.door&&(p.door.pull||p.door.down)&&p.fp||p.fp&&slHY(p)<140){drop.add(p);if(p.sy>=100)skip.push(k);return}
      p.L=p.sy;if(p.fp){slSay(p,`верх срезать по скосу ${a1}°`);if(p.door&&p.door.hx!==undefined){const h=slH(p,p.door.hx>0?0:p.sx);slSay(p,`высота у низкого края ${r1(h)} мм`)}}}});
  // скошенная крышка и плоский верх, стык по биссектрисе
  const T=[parts.find(p=>p.key==='top')].filter(Boolean)[0],xa=lo==='L'?0:t,xb=lo==='L'?W-t:W,xk=ln.xk,xi=xk+(lo==='L'?1:-1)*t*Math.tan(rad(ln.ang)/2),sg=lo==='L'?1:-1;
  const band=[[xa,-1e4],[xb,-1e4],[xb,1e5],[xa,1e5]],under=a=>ln.s*a[0]+ln.b-a[1],over=a=>a[1]-(ln.s*a[0]+ln.b-t/ln.cos),mit=a=>sg*((xk-a[0])*t-(H-a[1])*(xk-xi));
  const put=(key,name,P,L,note)=>{const X=P.map(a=>a[0]),Y=P.map(a=>a[1]),x0=Math.min(...X),y0=Math.min(...Y),q=Object.assign({},T,{key,name,x:r1(x0),y:r1(y0),sx:r1(Math.max(...X)-x0),sy:r1(Math.max(...Y)-y0),L:r1(L),B:T.sz,T:t,slt:1,note,fp:P.map(a=>[r2(a[0]-x0),r2(a[1]-y0)])});delete q.holes;if(m.edge&&m.edge[key])q.e=m.edge[key];parts.splice(parts.indexOf(T),0,q);return q};
  if(T){const P=clipH(clipH(clipH(band,under),over),mit),knee=xk>xa+1&&xk<xb-1;if(P.length>2){const u=P.map(a=>a[0]*ln.cos+a[1]*Math.sin(Math.atan(ln.s))),L=Math.max(...u)-Math.min(...u);
      put('slTop','Верх скошенный',P,L,`угол ${a1}°, у ${lo==='L'?'левого':'правого'} края торец под ${r1(90-ln.ang)}°${knee?`, у стыка с плоским верхом под ${r1(ln.ang/2)}°`:`, у ${lo==='L'?'правого':'левого'} края тоже`}`);
      if(L>2800-2*G.trim)warn.push(`Скошенный верх ${r1(L)} мм длиннее листа: разделите шкаф на секции`)}
    const F=clipH([[xa,H-t],[xb,H-t],[xb,H],[xa,H]],a=>-mit(a));if(F.length>2){const w=Math.max(...F.map(a=>a[0]))-Math.min(...F.map(a=>a[0]));if(w>=1){put('slFlat','Верх плоский',F,w,`торец у стыка под ${r1(ln.ang/2)}°`);if(w<80)warn.push(`Плоский верх всего ${r1(w)} мм: немного измените угол или высоту`)}}
    if(knee&&P.length>2&&F.length>2){const e=hw.find(h=>h.n==='Конфирмат / стяжка');if(e)e.q+=4}}
  if(cutS){const e=hw.find(h=>h.n==='Уголок для полки под скосом');if(e)e.q+=cutS*2;else hw.push({n:'Уголок для полки под скосом',q:cutS*2,note:''})}
  // ячейки: где потолок, что внутри поместилось
  const zmid=v=>[v.x+v.sx/2,v.y+v.sy/2];
  c.cells.forEach(z=>{const l=yI(z.x0),r=yI(z.x1);if(Math.min(l,r)>=z.y1-.05)return;z.cut=1;z.yl=r1(Math.min(z.y1,l));z.yr=r1(Math.min(z.y1,r));z.yi=Math.min(z.yl,z.yr);z.off=Math.max(z.yl,z.yr)-z.y0<30;if(z.t==='x')return;
    const V=vis.filter(v=>{const q=zmid(v);return!/^(d|w)/.test(v.grp||'')&&v.k!=='led'&&v.k!=='leg'&&q[0]>z.x0-1&&q[0]<z.x1+1&&q[1]>z.y0-1&&q[1]<z.y1+1&&v.z<d.f0-2}),nm=`${CT[z.t]}, ячейка ${r1(z.x1-z.x0)} мм`;
    if(z.off){V.forEach(v=>drop.add(v));return}const room=z.yi-z.y0,dl=z.y1-z.yi;
    if('rRpt'.includes(z.t)){if(room<400){V.forEach(v=>drop.add(v));warn.push(`${nm}: под скосом не хватает высоты. Поменяйте наполнение или разделите ячейку стойкой`);return}
      V.forEach(v=>{if(v.k==='soft')return;if(v.k==='cloth'||v.sy>200)v.sy=Math.max(60,v.sy-dl);else v.y=r1(v.y-dl)});if(z.t!=='t'&&room<750)warn.push(`${nm}: под скосом до штанги меньше 750 мм`)}
    else if('boOih'.includes(z.t)){let n=0;V.forEach(v=>{if(v.y+v.sy>low(v.x,v.x+v.sx)-2){drop.add(v);n++}});if(n)warn.push(`${nm}: часть не помещается под скосом. Уменьшите количество или высоту ячейки`)}
    else V.forEach(v=>{if(v.y+v.sy>low(v.x,v.x+v.sx)){v.sln={s:ln.s,b:ln.b-(t+20)/ln.cos,c:H-t-20,y1:v.y+v.sy};slCut(v);if(v.sy<30)drop.add(v)}})});
  vis.forEach(v=>{if(drop.has(v))return;if(v.k==='mirror'&&/^d/.test(v.grp||'')){v.sln={s:ln.s,b:ln.b-60/ln.cos,c:H-60,y1:v.y+v.sy};slCut(v);if(v.sy<60)drop.add(v)}else if(v.k==='led'){const y=low(v.x,v.x+v.sx)-5;if(v.y+v.sy>y)v.sy=Math.max(10,r1(y-v.y))}});
  const gr=new Set([...drop].filter(p=>p.grp&&/^d/.test(p.grp)).map(p=>p.grp));vis.forEach(v=>{if(gr.has(v.grp))drop.add(v)});
  [parts,vis].forEach(L=>{for(let i=L.length-1;i>=0;i--)if(drop.has(L[i])||L[i]===T)L.splice(i,1)});
  if(skip.length)warn.push(`Под скосом не поместились ящики или фронты: ${skip.length}. Опустите их ниже, уменьшите количество или уберите дверь у этой ячейки`);
  parts.filter(p=>p.fp&&p.door&&p.door.hx!==undefined).forEach(p=>{if(p.sx>650)warn.push(`${p.name} под скосом ${p.sx} мм широкая, а открываться может только от высокой стороны: добавьте секцию`)});
  if(T&&T.sz)for(let i=warn.length-1;i>=0;i--)if(warn.indexOf(warn[i])<i)warn.splice(i,1);
  return c};
// контур косой детали на листе: x вдоль листа, y вверх. Поворот без зеркала, лицом вверх
const slSheet=q=>{const p=q.p;if(!p.fp||p.slt||p.or!=='F'&&p.or!=='B')return null;const along=(p.or==='F')!==!!p.swap,vx=along!==!!q.rot;return p.fp.map(a=>vx?[r1(q.x+a[1]),r1(q.y+a[0])]:[r1(q.x+a[0]),r1(q.y+q.h-a[1])])};
// ---- разделить целый шкаф: секции остаются одним рядом, скос общий
const _wrSplit=wrSplit;wrSplit=function(m,c){const L=_wrSplit(m,c);if(L&&m.slp&&!m.gid){const g='g'+uid();L.forEach(q=>q.gid=g);S.grp=S.grp||{};S.grp[g]={}}return L};
// ---- заготовки под скос
WARD.unshift(['m1','Под скос, низко слева',['s_shelf','s_shelf','s_long','s_shelf8'],'o',{slp:'L'}],['m2','Под скос, низко справа',['s_2rod','s_shelf','s_shelf'],'o',{slp:'R'}],['m3','Под лестницу, с дверями',['s_shelf','s_shelf','s_sd4','s_shelf8'],'h',{slp:'L'}]);
const slWith=(ms,s)=>{const tot=ms.reduce((a,m)=>a+m.W,0);let a=0;ms.forEach(m=>{m.slp=Object.assign({},s);WCTX.set(m,{slOff:a,slTot:tot});a+=m.W});return ms};
const _presetMods=presetMods;presetMods=function(id,q={}){const ms=_presetMods(id,q),s=(presetOf(id)[4]||{}).slp;if(!s||(q.dr||'')==='s')return ms;const W=ms.reduce((a,m)=>a+m.W,0),H=Math.max(...ms.map(m=>m.H)),h=Math.round(H*.17);return slWith(ms,{side:s,h,ang:Math.max(SLP.min,Math.min(SLP.max,Math.round(Math.atan((H-h)/(W*.8))*180/Math.PI)))})};
// ---- интерфейс: угол, высота у низкой стороны, ширина скоса; ручки в 3D
const slRun=m=>{const c=WCTX.get(m)||{};return c.slTot||m.W};
const slSet=(m,f)=>runSet(m,q=>{if(q.slp)f(q.slp)});
const slAng=(dy,dx)=>Math.max(SLP.min,Math.min(SLP.max,r1(Math.atan(Math.max(1,dy)/Math.max(1,dx))*180/Math.PI)));
function slpUI(m,o,r){const d=o.c.d,s=m.slp&&slNorm(m.slp,d.H),W=slRun(m),run=s?(d.H-s.h)/Math.tan(rad(s.ang)):0;
  return det('wslp','Скос: мансарда, лестница',`<div class="rw">${[['','Без скоса'],['L','Низко слева'],['R','Низко справа']].map(([k,n])=>`<button class="btn ${(s?s.side:'')===k?'on':''}" data-slp="${k}">${n}</button>`).join('')}</div>${s?`<div style="height:10px"></div>${sldr('Угол скоса от пола, °',s.ang,SLP.min,SLP.max,'data-ms="SA"','градусы')}${sldr('Высота у низкой стороны',s.h,120,Math.round(d.H-40),'data-ms="SH"')}${sldr('Ширина скоса по полу',run,Math.ceil((d.H-s.h)/Math.tan(rad(SLP.max))),Math.max(Math.ceil(run),Math.round(W)),'data-ms="SX"')}<p class="mut">${run<W?`Скос занимает ${r1(run)} мм, дальше ${r1(W-run)} мм верх плоский.`:`Скос идёт на всю ширину, у высокой стороны ${r1(s.h+Math.tan(rad(s.ang))*W)} мм.`} Высоты без ножек (${d.legs} мм). ${r.ms.length>1?'Скос общий на все секции шкафа. ':''}Угол можно тянуть и в 3D, если включить «Редактирование».</p><p class="mut">Двери под скосом открываются только от высокой стороны, иначе верх двери упрётся в потолок.</p>`:'<p class="mut" style="margin-top:8px">Верх шкафа пойдёт по наклонному потолку или лестнице. Полки, стойки, задняя стенка и двери обрежутся под угол.</p>'}`)}
const _wrNum=wrNum;wrNum=function(D,v,m){if(!/^S[AHX]$/.test(D.ms||''))return _wrNum(D,v,m);if(!m.slp)return;const H=mdims(m,S.G).H,s=slNorm(m.slp,H);
  if(D.ms==='SA')slSet(m,q=>{q.ang=Math.max(SLP.min,Math.min(SLP.max,v))});else if(D.ms==='SH')slSet(m,q=>{q.h=Math.max(120,Math.min(H-40,v))});else{const a=slAng(H-s.h,v);slSet(m,q=>{q.ang=a})}};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-slp]');if(!b)return;const m=S&&S.sel&&selM();if(!m||!m.wr)return;const k=b.dataset.slp,r=runOfM(m)||{ms:[m]},H=mdims(m,S.G).H,g=S.grp&&S.grp[m.gid];
  if(!k)r.ms.forEach(q=>delete q.slp);else{if(g&&g.sl&&g.sl.on){g.sl.on=false;toast('Двери купе под скосом не ездят: купе выключено')}const W=slRun(m),h=Math.round(Math.max(300,Math.min(H*.7,H-W)));r.ms.forEach(q=>{q.slp=q.slp?Object.assign({},q.slp,{side:k}):{side:k,ang:slAng(H-h,Math.min(W,H-h)),h}})}
  openD.wslp=1;commit()});
const _dragList=dragList;dragList=function(){const L=_dragList(),m=S&&S.sel&&selM(),o=m&&oOf(m.id),ln=o&&o.c.sln;if(!m||!m.slp||!L.length)return L;const d=o.c.d,H=d.H,s=slNorm(m.slp,H),W=slRun(m),off=(WCTX.get(m)||{}).slOff||0,lx=u=>(s.side==='L'?u:W-u)-off,z=d.front;
  const R=ln?L.filter(h=>!h.sm||[h.p,...(h.alt||[])].some(p=>p[1]<slY(ln,p[0],d.t))).map(h=>h.sm?Object.assign(h,{p:[h.p,...(h.alt||[])].find(p=>p[1]<slY(ln,p[0],d.t)),alt:[]}):h.id==='H'?Object.assign(h,{p:[lx(W),H,z],alt:[]}):h):L;
  if(lvl()==='part')return R;const xk=(H-s.h)/Math.tan(rad(s.ang)),txt=()=>{const q=slNorm(selM().slp,H);return`Скос ${r1(q.ang)}°, у низкой стороны ${r1(q.h)} мм`};
  R.push({id:'SH',ax:'y',nm:'Н',o:[0,-1],p:[lx(0),s.h,z],in:m.id,v:s.h,set:v=>slSet(m,q=>{const xr=(H-s.h)/Math.tan(rad(s.ang));q.h=Math.max(120,Math.min(H-40,v));q.ang=slAng(H-q.h,xr)}),t:txt});
  if(xk<=W)R.push({id:'SA',ax:'x',nm:'∠',o:[0,-1],p:[lx(xk),H,z],in:m.id,v:lx(xk),set:v=>{const a=slAng(H-s.h,s.side==='L'?v+off:W-v-off);slSet(m,q=>{q.ang=a})},t:txt});
  else R.push({id:'SB',ax:'y',nm:'∠',o:[0,-1],p:[lx(W*.7),s.h+Math.tan(rad(s.ang))*W*.7,z],in:m.id,v:s.h+Math.tan(rad(s.ang))*W*.7,set:v=>{const a=slAng(v-s.h,W*.7);slSet(m,q=>{q.ang=a})},t:txt});return R};
// планка у стены рядом со скосом тоже режется по линии потолка
const _project=project;project=function(S){const R=_project(S);R.gen.forEach(g=>{if(!/^fill/.test(g.key)||!/low/.test(g.key))return;const o=R.mods.find(o=>o.w===g.w&&o.c.sln&&(Math.abs(o.X-g.X-g.sx)<1||Math.abs(o.X+o.wd-g.X)<1));if(!o)return;
    const l=o.c.sln,y0=o.c.d.y0;g.sln={s:l.s,b:l.s*(g.X-o.X)+l.b+y0,c:l.cap+y0,y1:g.y+g.sy};const h0=g.sy;slCut(g);if(Math.abs(h0-g.sy)<.3&&!g.fp){delete g.sln;return}g.L=g.sy;if(g.fp)slSay(g,`верх срезать под ${r1(l.ang)}°`);const q=R.list.find(p=>p.no===g.no);if(q)Object.assign(q,g)});return R};
// настоящая высота секции: у низкого и у высокого края
const slHi=o=>o.c.sln?r1(Math.max(slY(o.c.sln,0),slY(o.c.sln,o.wd))):o.c.d.H,slLo=o=>o.c.sln?r1(Math.min(slY(o.c.sln,0),slY(o.c.sln,o.wd))):o.c.d.H;
const slHt=o=>o.c.sln?`${r1(slLo(o))}–${r1(slHi(o))}`:o.c.d.H;
