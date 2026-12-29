// Секционные шкафы под скос: мансарда, лестница. m.slp={side:'L'|'R' низкая сторона, ang угол от пола, h высота у низкой стороны}
// Скос общий на весь ряд секций: у каждой секции свой сдвиг slOff внутри ряда шириной slTot.
const SLP={min:15,max:75},rad=a=>a*Math.PI/180;
const slNorm=(s,H)=>{const ang=Math.max(SLP.min,Math.min(SLP.max,+s.ang||45));return{side:s.side==='R'||s.side==='B'?s.side:'L',ang,h:Math.max(120,Math.min(H-40,+s.h||600))}};
// линия верха корпуса: y = min(cap, s*x+b), x от левого края этой секции
function slLine(m,d){if(!m.slp||!m.wr||d.sl||m.slp.side==='B')return null;const c=WCTX.get(m)||{},off=c.slOff||0,tot=c.slTot||d.W,q=slNorm(m.slp,d.H),k=Math.tan(rad(q.ang)),L=q.side==='L';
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
const slHY=p=>p.hyz?Math.max(60,Math.min(p.sy,p.hyz)):p.fp&&p.door&&p.door.hx!==undefined?slH(p,p.door.hx>0?p.sx-45:45):p.sy;
const slEd=p=>p.fp?slH(p,p.he==='R'?p.sx:0):p.sy;
const SLBAD='НЕ ВЛЕЗАЮТ под скос: ящики, выделенные красным. Опустите их ниже, уменьшите количество или измените угол';
// всё, что создаёт fn, помечаем красным
const slBad=(A,fn)=>{const a=A.parts.length,b=A.vis.length,r=fn();A.parts.slice(a).forEach(p=>p.bad=1);A.vis.slice(b).forEach(v=>v.bad=1);return r};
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
  const drawer=(k,l,x0,x1,y,h,...r)=>{if(y+h<=low(x0,x1)-3)return A.drawer(k,l,x0,x1,y,h,...r);skip.push(k);return slBad(A,()=>A.drawer(k,l,x0,x1,y,h,...r))};
  const c=_calcW(Object.assign({},A,{m:m2,drawer})),{parts,vis,hw,warn}=c;c.sln=ln;
  for(let i=warn.length-1;i>=0;i--)if(/лучше двойная|^Боковина .* длиннее листа/.test(warn[i]))warn.splice(i,1);
  const drop=new Set(),pins=n=>{const e=hw.find(h=>h.n==='Полкодержатель');if(e)e.q-=n};
  const set=(p,gap,cg,o={})=>{p.sln=Object.assign({s:ln.s,b:ln.b-gap/ln.cos,c:H-cg,y1:p.y+p.sy},o);slCut(p);return p};
  let cutS=0,gone=0;
  parts.forEach(p=>{const k=p.key;if(p.grp!=='body'&&!/^front/.test(k))return;
    if(k==='top'){drop.add(p);return}
    if(p.or==='V'){const top=p.y+p.sy,side=/^side/.test(k),isHi=side&&(k==='sideR')===(hi==='R');
      if(isHi){if(slY(ln,p.x)>=H-.2&&slY(ln,p.x+p.sx)>=H-.2)return;set(p,0,0)}
      else{if(side||top>Math.min(yI(p.x),yI(p.x+p.sx))-.05){if(low(p.x,p.x+p.sx)>=top-.05&&!side)return;set(p,t,t);if(!p.fp&&p.sy<=0){drop.add(p);return}}else return}
      if(p.sy<60){drop.add(p);return}p.L=p.sy;if(p.fp)slSay(p,`верх срезать под ${a1}°`);return}
    if(p.or==='H'){if(low(p.x,p.x+p.sx)>=p.y+p.sy-.05)return;const w0=p.sx;set(p,t,t,{free:1});if(p.sy<t-.2||p.sx<70){drop.add(p);if(/^sh/.test(k))pins(4);return}
      p.L=p.sx;if(w0-p.sx>.05||p.fp){cutS++;if(/^sh/.test(k))pins(2);slSay(p,`${lo==='L'?'левый':'правый'} торец срезать под ${a1}°, крепить к скошенной крышке`)}return}
    if(p.or==='B'){if(low(p.x,p.x+p.sx)>=p.y+p.sy-.05&&p.mat==='c')return;if(p.mat==='b')set(p,0,0);else set(p,t,t);if(p.sy<30){drop.add(p);return}p.L=p.sx;p.B=p.sy;if(p.fp)slSay(p,'срезать по скосу');return}
    if(p.or==='F'){const o=p.y+p.sy;if(p.door&&p.door.pull&&skip.includes(k.slice(5))){p.bad=1;return}
      set(p,d.gT,d.gT);if(!p.fp&&Math.abs(p.y+p.sy-o)<.3){delete p.sln;return}
      if(p.door&&(p.door.pull||p.door.down)&&(p.fp||p.sy<100)){p.sy=r1(o-p.y);p.bad=1;delete p.sln;delete p.fp;skip.push(k);return}if(p.sy<100||p.fp&&slHY(p)<140){drop.add(p);if(p.sy>=100)gone++;return}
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
    if(V.some(v=>v.bad)||parts.some(p=>p.bad&&p.x>z.x0-20&&p.x+p.sx<z.x1+20&&p.y>=z.y0-20&&p.y<z.y1)){z.bad=1;return}if(z.off){V.forEach(v=>/^in/.test(v.grp||'')&&'bo'.includes(z.t)?v.bad=1:drop.add(v));if(V.some(v=>v.bad)){z.bad=1;skip.push(z.p)}return}const room=z.yi-z.y0,dl=z.y1-z.yi;
    if('rRpt'.includes(z.t)){if(room<400){V.forEach(v=>drop.add(v));warn.push(`${nm}: под скосом не хватает высоты. Поменяйте наполнение или разделите ячейку стойкой`);return}
      V.forEach(v=>{if(v.k==='soft')return;if(v.k==='cloth'||v.sy>200)v.sy=Math.max(60,v.sy-dl);else v.y=r1(v.y-dl)});if(z.t!=='t'&&room<750)warn.push(`${nm}: под скосом до штанги меньше 750 мм`)}
    else if('boOih'.includes(z.t)){let n=0;V.forEach(v=>{if(v.y+v.sy>low(v.x,v.x+v.sx)-2){if('bo'.includes(z.t)){v.bad=1;n++}else{drop.add(v);n++}}});if(n){if('bo'.includes(z.t)){z.bad=1;skip.push(z.p)}else warn.push(`${nm}: часть не помещается под скосом. Уменьшите количество или высоту ячейки`)}}
    else V.forEach(v=>{if(v.y+v.sy>low(v.x,v.x+v.sx)){v.sln={s:ln.s,b:ln.b-(t+20)/ln.cos,c:H-t-20,y1:v.y+v.sy};slCut(v);if(v.sy<30)drop.add(v)}})});
  vis.forEach(v=>{if(drop.has(v))return;if(v.k==='mirror'&&/^d/.test(v.grp||'')){v.sln={s:ln.s,b:ln.b-60/ln.cos,c:H-60,y1:v.y+v.sy};slCut(v);if(v.sy<60)drop.add(v)}else if(v.k==='led'){const y=low(v.x,v.x+v.sx)-5;if(v.y+v.sy>y)v.sy=Math.max(10,r1(y-v.y))}});
  const gr=new Set([...drop].filter(p=>p.grp&&/^d/.test(p.grp)).map(p=>p.grp));vis.forEach(v=>{if(gr.has(v.grp))drop.add(v)});
  [parts,vis].forEach(L=>{for(let i=L.length-1;i>=0;i--)if(drop.has(L[i])||L[i]===T)L.splice(i,1)});
  if(skip.length){for(let i=c.run.length-1;i>=0;i--)if(skip.includes(c.run[i].k))c.run.splice(i,1);warn.unshift(SLBAD);c.bad=skip.length}if(gone)warn.push('Дверца под скосом слишком маленькая, программа её не делает: откройте эту ячейку или поднимите низкую сторону');
  parts.filter(p=>p.fp&&p.door&&p.door.hx!==undefined).forEach(p=>{if(p.sx>650)warn.push(`${p.name} под скосом ${p.sx} мм широкая, а открываться может только от высокой стороны: добавьте секцию`)});
  if(T&&T.sz)for(let i=warn.length-1;i>=0;i--)if(warn.indexOf(warn[i])<i)warn.splice(i,1);
  return c};
// контур косой детали на листе: x вдоль листа, y вверх. Поворот без зеркала, лицом вверх
const slSheet=q=>{const p=q.p;const F=p.fz||p.fp;if(!F||p.slt||!'FBV'.includes(p.or)||p.or==='V'&&!p.fz)return null;const along=(p.or!=='B')!==!!p.swap,vx=along!==!!q.rot;return F.map(a=>vx?[r1(q.x+a[1]),r1(q.y+a[0])]:[r1(q.x+a[0]),r1(q.y+q.h-a[1])])};
// ---- разделить целый шкаф: секции остаются одним рядом, скос общий
const _wrSplit=wrSplit;wrSplit=function(m,c){const L=_wrSplit(m,c);if(L&&m.slp&&!m.gid){const g='g'+uid();L.forEach(q=>q.gid=g);S.grp=S.grp||{};S.grp[g]={}}return L};
// ---- заготовки под скос
WARD.unshift(['m1','Под скос, низко слева',['s_shelf','s_shelf','s_long','s_shelf8'],'o',{slp:'L'}],['m2','Под скос, низко справа',['s_2rod','s_shelf','s_shelf'],'o',{slp:'R'}],['m3','Под лестницу, с дверями',['s_shelf','s_shelf','s_sd4','s_shelf8'],'h',{slp:'L'}],['m4','Под скос к стене (мансарда)',['s_sd4','s_long','s_shelf8'],'h',{slp:'B'}]);
const slWith=(ms,s)=>{const tot=ms.reduce((a,m)=>a+m.W,0);let a=0;ms.forEach(m=>{m.slp=Object.assign({},s);WCTX.set(m,{slOff:a,slTot:tot});a+=m.W});return ms};
const _presetMods=presetMods;presetMods=function(id,q={}){const ms=_presetMods(id,q),s=(presetOf(id)[4]||{}).slp;if(!s||(q.dr||'')==='s'&&s!=='B')return ms;if(s==='B'){const H=Math.max(...ms.map(m=>m.H)),D=Math.min(...ms.map(m=>m.D)),h=Math.round(H*.7);return slWith(ms,{side:s,h,ang:Math.round(slAng(H-h,D*.65))})}const W=ms.reduce((a,m)=>a+m.W,0),H=Math.max(...ms.map(m=>m.H)),h=Math.round(H*.17);return slWith(ms,{side:s,h,ang:Math.max(SLP.min,Math.min(SLP.max,Math.round(Math.atan((H-h)/(W*.8))*180/Math.PI)))})};
// ---- интерфейс: угол, высота у низкой стороны, ширина скоса; ручки в 3D
const slRun=m=>{const c=WCTX.get(m)||{};return c.slTot||m.W};
const slSet=(m,f)=>runSet(m,q=>{if(q.slp)f(q.slp)});
const slAng=(dy,dx)=>Math.max(SLP.min,Math.min(SLP.max,r1(Math.atan(Math.max(1,dy)/Math.max(1,dx))*180/Math.PI)));
function slpUI(m,o,r){const d=o.c.d,s=m.slp&&slNorm(m.slp,d.H),B=!!s&&s.side==='B',W=B?d.front:slRun(m),run=s?(d.H-s.h)/Math.tan(rad(s.ang)):0;
  return det('wslp','Скос: мансарда, лестница',`<div class="rw">${[['','Без скоса'],['L','Низко слева'],['R','Низко справа'],['B','Низко у стены, сзади']].map(([k,n])=>`<button class="btn ${(s?s.side:'')===k?'on':''}" data-slp="${k}">${n}</button>`).join('')}</div>${s?`<div style="height:10px"></div>${sldr('Угол скоса от пола, °',s.ang,SLP.min,SLP.max,'data-ms="SA"','градусы')}${sldr(B?'Высота у стены, сзади':'Высота у низкой стороны',s.h,120,Math.round(d.H-40),'data-ms="SH"')}${sldr(B?'Глубина скоса от стены':'Ширина скоса по полу',run,Math.ceil((d.H-s.h)/Math.tan(rad(SLP.max))),Math.max(Math.ceil(run),Math.round(W)),'data-ms="SX"')}${B?slProf(o):''}<p class="mut">${B?(run<d.f0-d.sl?`Скос занимает ${r1(run)} мм от стены, спереди верх плоский на ${r1(d.f0-run)} мм, двери полной высоты.`:`Скос доходит до фасада, поэтому спереди шкаф ниже: ${r1(s.h+Math.tan(rad(s.ang))*d.f0)} мм.`):run<W?`Скос занимает ${r1(run)} мм, дальше ${r1(W-run)} мм верх плоский.`:`Скос идёт на всю ширину, у высокой стороны ${r1(s.h+Math.tan(rad(s.ang))*W)} мм.`} Высоты без ножек (${d.legs} мм). ${r.ms.length>1?'Скос общий на все секции шкафа. ':''}Угол можно тянуть и в 3D, если включить «Редактирование».</p><p class="mut">${B?'Полки и ящики у скоса сами становятся мельче.':'Двери под скосом открываются только от высокой стороны, иначе верх двери упрётся в потолок.'}</p>`:'<p class="mut" style="margin-top:8px">Верх шкафа пойдёт по наклонному потолку или лестнице. Полки, стойки, задняя стенка и двери обрежутся под угол.</p>'}`)}
const _wrNum=wrNum;wrNum=function(D,v,m){if(!/^S[AHX]$/.test(D.ms||''))return _wrNum(D,v,m);if(!m.slp)return;const H=mdims(m,S.G).H,s=slNorm(m.slp,H);
  if(D.ms==='SA')slSet(m,q=>{q.ang=Math.max(SLP.min,Math.min(SLP.max,v))});else if(D.ms==='SH')slSet(m,q=>{q.h=Math.max(120,Math.min(H-40,v))});else{const a=slAng(H-s.h,v);slSet(m,q=>{q.ang=a})}};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-slp]');if(!b)return;const m=S&&S.sel&&selM();if(!m||!m.wr)return;const k=b.dataset.slp,r=runOfM(m)||{ms:[m]},H=mdims(m,S.G).H,g=S.grp&&S.grp[m.gid];
  if(!k)r.ms.forEach(q=>delete q.slp);else{if(k!=='B'&&g&&g.sl&&g.sl.on){g.sl.on=false;toast('Двери купе под скосом не ездят: купе выключено')}const W=slRun(m),h=Math.round(Math.max(300,Math.min(H*.7,H-W)));const back=k==='B'||m.slp&&m.slp.side==='B',hb=Math.round(H*.7);if(back){const q0=k==='B'?{side:k,h:hb,ang:slAng(H-hb,o0(m).front*.65)}:{side:k,ang:slAng(H-h,Math.min(W,H-h)),h};r.ms.forEach(q=>{if(q.slp&&q.slp.side===k)return;q.slp=Object.assign({},q0)})}else r.ms.forEach(q=>{q.slp=q.slp?Object.assign({},q.slp,{side:k}):{side:k,ang:slAng(H-h,Math.min(W,H-h)),h}})}
  openD.wslp=1;commit()});
const o0=m=>mdims(m,S.G);const _dragList=dragList;dragList=function(){const L=_dragList(),m=S&&S.sel&&selM();if(m&&m.slp&&m.slp.side==='B')return slDragB(L,m);const o=m&&oOf(m.id),ln=o&&o.c.sln;if(!m||!m.slp||!L.length)return L;const d=o.c.d,H=d.H,s=slNorm(m.slp,H),W=slRun(m),off=(WCTX.get(m)||{}).slOff||0,lx=u=>(s.side==='L'?u:W-u)-off,z=d.front;
  const R=ln?L.filter(h=>!h.sm||[h.p,...(h.alt||[])].some(p=>p[1]<slY(ln,p[0],d.t))).map(h=>h.sm?Object.assign(h,{p:[h.p,...(h.alt||[])].find(p=>p[1]<slY(ln,p[0],d.t)),alt:[]}):h.id==='H'?Object.assign(h,{p:[lx(W),H,z],alt:[]}):h):L;
  if(lvl()==='part')return R;const xk=(H-s.h)/Math.tan(rad(s.ang)),txt=()=>{const q=slNorm(selM().slp,H);return`Скос ${r1(q.ang)}°, у низкой стороны ${r1(q.h)} мм`};
  R.push({id:'SH',ax:'y',nm:'Н',o:[0,-1],p:[lx(0),s.h,z],in:m.id,v:s.h,set:v=>slSet(m,q=>{const xr=(H-s.h)/Math.tan(rad(s.ang));q.h=Math.max(120,Math.min(H-40,v));q.ang=slAng(H-q.h,xr)}),t:txt});
  if(xk<=W)R.push({id:'SA',ax:'x',nm:'∠',o:[0,-1],p:[lx(xk),H,z],in:m.id,v:lx(xk),set:v=>{const a=slAng(H-s.h,s.side==='L'?v+off:W-v-off);slSet(m,q=>{q.ang=a})},t:txt});
  else R.push({id:'SB',ax:'y',nm:'∠',o:[0,-1],p:[lx(W*.7),s.h+Math.tan(rad(s.ang))*W*.7,z],in:m.id,v:s.h+Math.tan(rad(s.ang))*W*.7,set:v=>{const a=slAng(v-s.h,W*.7);slSet(m,q=>{q.ang=a})},t:txt});return R};
// планка у стены рядом со скосом тоже режется по линии потолка
const _project=project;project=function(S){const R=_project(S);R.gen.forEach(g=>{if(!/^fill/.test(g.key)||!/low/.test(g.key))return;const o=R.mods.find(o=>o.w===g.w&&o.c.sln&&(Math.abs(o.X-g.X-g.sx)<1||Math.abs(o.X+o.wd-g.X)<1));if(!o)return;
    const l=o.c.sln,y0=o.c.d.y0;if(l.side==='B')return;g.sln={s:l.s,b:l.s*(g.X-o.X)+l.b+y0,c:l.cap+y0,y1:g.y+g.sy};const h0=g.sy;slCut(g);if(Math.abs(h0-g.sy)<.3&&!g.fp){delete g.sln;return}g.L=g.sy;if(g.fp)slSay(g,`верх срезать под ${r1(l.ang)}°`);const q=R.list.find(p=>p.no===g.no);if(q)Object.assign(q,g)});return R};
// настоящая высота секции: у низкого и у высокого края
const slHi=o=>o.c.sln?r1(Math.max(slY(o.c.sln,0),slY(o.c.sln,o.wd))):o.c.d.H,slLo=o=>o.c.sln?r1(Math.min(slY(o.c.sln,0),slY(o.c.sln,o.wd))):o.c.d.H;
const slHt=o=>o.c.sln?`${r1(slLo(o))}–${r1(slHi(o))}`:o.c.d.H;
// ---- скос от фасада к стене: потолок опускается к задней стенке. Линия y=k*z+b, z от стены
function slZ(m,d){if(!m.slp||!m.wr||m.slp.side!=='B')return null;const q=slNorm(m.slp,d.H),k=Math.tan(rad(q.ang));return{k,b:q.h,h:q.h,ang:q.ang,cap:d.H,cos:Math.cos(rad(q.ang)),zk:(d.H-q.h)/k}}
const _calcL=calcW;calcW=function(A){const{m,d,G}=A,ln=slZ(m,d);if(!ln)return _calcL(A);
  const{H,t,f0,bt,dc}=d,zb=A.zb,yO=z=>Math.min(H,ln.k*z+ln.b),yI=z=>Math.min(H-t,ln.k*z+ln.b-t/ln.cos),zAt=y=>(y-ln.b+t/ln.cos)/ln.k,a1=r1(ln.ang),fr=r1(yO(f0)),skip=[];
  // ящик у скоса берём короче, а если и короткий не влезает, красим
  const drawer=(k,l,x0,x1,y,h,inner,r,grp,o)=>{const dp=o&&o.dep||dc-3,fz=o?o.fz:f0,room=fz-zAt(y+h-15),S1=sysOf(G,r.sys||m.sys||G.sys),mn=(r.nl?+r.nl:Math.min(...S1.nl))+(S1.xd||0);
    if(room>=dp)return A.drawer(k,l,x0,x1,y,h,inner,r,grp,o);if(room>=mn&&y+h<=yI(f0)+2)return A.drawer(k,l,x0,x1,y,h,inner,r,grp,Object.assign({fz},o,{dep:room}));
    skip.push(k);return slBad(A,()=>A.drawer(k,l,x0,x1,y,h,inner,r,grp,o))};
  const c=_calcL(Object.assign({},A,{drawer})),{parts,vis,hw,warn}=c,drop=new Set();c.slz=ln;
  if(fr<H-.5)c.sln={s:0,b:fr,cap:H,ang:ln.ang,side:'B',off:0,tot:d.W,h:fr,cos:1,xk:1e9};if(d.sl&&yO(f0-d.sl)<H-.5)warn.push('Купе: скос доходит до дверей, они не встанут. Сделайте скос круче или выше у стены');
  const pins=n=>{const e=hw.find(h=>h.n==='Полкодержатель');if(e)e.q-=n};let sh=0;
  parts.forEach(p=>{const k=p.key;if(p.bad||p.grp!=='body'&&!/^front/.test(k)||k==='top')return;const top=p.y+p.sy;
    if(p.or==='V'){const out=/^side/.test(k)&&p.y<1,Y=out?yO:yI;if(Y(p.z)>=top-.05)return;const g=out?0:t/ln.cos;let P=clipH([[p.z,p.y],[p.z+p.sz,p.y],[p.z+p.sz,top],[p.z,top]],a=>ln.k*a[0]+ln.b-g-a[1]);if(P.length<3||Math.max(...P.map(a=>a[1]))-p.y<60){drop.add(p);return}
      const z0=r1(Math.min(...P.map(a=>a[0]))),z1=r1(Math.max(...P.map(a=>a[0])));p.z=z0;p.sz=r1(z1-z0);p.sy=r1(Math.max(...P.map(a=>a[1]))-p.y);p.L=p.sy;p.B=p.sz;p.fz=P.map(a=>[Math.max(0,r2(a[0]-z0)),Math.max(0,r2(a[1]-p.y))]);slSay(p,`задний верхний угол срезать под ${a1}°, сзади высота ${r1(Math.max(0,Y(p.z)-p.y))} мм`);return}
    if(p.or==='H'){const z=zAt(top);if(z<=p.z+.05)return;const s=r1(p.z+p.sz-z-1);if(top>yI(f0)+.1||s<80){drop.add(p);if(/^sh/.test(k))pins(4);sh++;return}p.z=r1(p.z+p.sz-s);p.sz=s;p.B=s;slSay(p,'мельче из-за скоса сзади');return}
    if(p.or==='B'){if(p.mat==='b'){const y=yO(0);if(y<top){p.sy=r1(y-p.y);if(p.sy<30){drop.add(p);return}p.B=p.sy;if(p.B>p.L)p.L=p.sx}}return}
    if(p.or==='F'){if(yO(f0-60)<top)p.hyz=r1(yO(f0-60)-p.y);const y=yO(f0)-(fr<H-.5?d.gT/ln.cos:0);if(y>=top-.05||fr>=H-.5)return;if(p.door&&(p.door.pull||p.door.down)){p.bad=1;skip.push(k);return}p.sy=r1(y-p.y);if(p.sy<100){drop.add(p);return}p.L=p.sy;slSay(p,'ниже из-за скоса')}});
  if(sh)warn.push(`Верхние полки не поместились под скосом: ${sh} шт., программа их не делает`);
  const T=parts.find(p=>p.key==='top');if(T){const z0=T.z,z1=T.z+T.sz,zi=ln.zk+t*Math.tan(rad(ln.ang)/2),bx=[[z0,-1e4],[z1,-1e4],[z1,1e5],[z0,1e5]],mit=a=>(ln.zk-a[0])*t-(H-a[1])*(ln.zk-zi),knee=ln.zk<z1-1;
    const put=(key,name,P,B,e,note)=>{const Z=P.map(a=>a[0]),Y=P.map(a=>a[1]),a=Math.min(...Z),y=Math.min(...Y),q=Object.assign({},T,{key,name,y:r1(y),z:r1(a),sy:r1(Math.max(...Y)-y),sz:r1(Math.max(...Z)-a),L:T.sx,B:r1(B),T:t,slt:1,note,e,fz:P.map(v=>[r2(v[0]-a),r2(v[1]-y)])});if(m.edge&&m.edge[key])q.e=m.edge[key];parts.splice(parts.indexOf(T),0,q)};
    const P=clipH(clipH(clipH(bx,a=>ln.k*a[0]+ln.b-a[1]),a=>a[1]-(ln.k*a[0]+ln.b-t/ln.cos)),mit);if(P.length>2){const u=P.map(a=>a[0]*ln.cos+a[1]*Math.sin(rad(ln.ang)));put('slTop','Верх скошенный',P,Math.max(...u)-Math.min(...u),knee?[0,0,0,0]:T.e,`угол ${a1}°, задний край под ${r1(90-ln.ang)}°, ${knee?`стык с плоским верхом под ${r1(ln.ang/2)}°`:'передний край тоже'}`)}
    const F=knee?clipH([[z0,H-t],[z1,H-t],[z1,H],[z0,H]],a=>-mit(a)):[];if(F.length>2){const w=Math.max(...F.map(a=>a[0]))-Math.min(...F.map(a=>a[0]));put('slFlat','Верх плоский',F,w,T.e,`задний край под ${r1(ln.ang/2)}°`);if(w<60)warn.push(`Плоский верх всего ${r1(w)} мм: немного измените угол или высоту`);const e=hw.find(h=>h.n==='Конфирмат / стяжка');if(e)e.q+=4}drop.add(T)}
  c.cells.forEach(z=>{const nm=`${CT[z.t]}, ячейка ${r1(z.x1-z.x0)} мм`,yf=yI(f0);if(yf<z.y1-.05){z.cut=1;z.yl=z.yr=z.yi=r1(yf);z.off=yf-z.y0<30}if(z.t==='x')return;
    const V=vis.filter(v=>{const x=v.x+v.sx/2,y=v.y+v.sy/2;return!/^(d|w)/.test(v.grp||'')&&v.k!=='led'&&v.k!=='leg'&&x>z.x0-1&&x<z.x1+1&&y>z.y0-1&&y<z.y1+1&&v.z<f0-2});if(V.some(v=>v.bad)||parts.some(p=>p.bad&&p.x>z.x0-20&&p.x+p.sx<z.x1+20&&p.y>=z.y0-20&&p.y<z.y1)){z.bad=1;return}
    const zm=zb+(dc-d.sl)/2;if('rRpi'.includes(z.t)){const lim=z.t==='R'?yI(zb+80):Math.min(yI(zm-190)+60,yI(zm-14)),dl=z.y1-lim;if(dl>0){if(lim-z.y0<400){V.forEach(v=>drop.add(v));warn.push(`${nm}: под скосом не хватает высоты, поменяйте наполнение`);return}V.forEach(v=>{if(v.k==='soft'&&z.t!=='i')return;if(v.k==='cloth'||v.sy>200)v.sy=Math.max(60,v.sy-dl);else v.y=r1(v.y-dl)});if(z.t!=='i'&&lim-z.y0<750)warn.push(`${nm}: под скосом до штанги меньше 750 мм`)}}
    else if('hm'.includes(z.t)){const dl=z.y1-yI(zb);if(dl>0){const hk=parts.filter(p=>/^hk/.test(p.key)&&p.x>=z.x0-1&&p.x+p.sx<=z.x1+1&&p.y>=z.y0-1&&p.y<=z.y1);if(z.y1-dl-z.y0<200){V.concat(hk).forEach(v=>drop.add(v));warn.push(`${nm}: у стены не хватает высоты`);return}if(z.t==='h')V.concat(hk).forEach(v=>v.y=r1(v.y-dl));else V.forEach(v=>v.sy=r1(v.sy-dl))}}
    else V.forEach(v=>{const y=v.y+v.sy;if(y>yI(f0)+1){v.bad=1}else{const a=zAt(y);if(a<=v.z)return;const s=v.z+v.sz-a;if(v.sz<40||s<(v.sz>200?200:60)){if(v.sz<40&&v.k!=='rod'&&z.t==='t')return;v.bad=1}else{v.z=r1(a);v.sz=r1(s)}}});
    if(V.some(v=>v.bad)){z.bad=1;skip.push(z.p)}});
  vis.forEach(v=>{if(v.k==='led'&&!v.bad){const y=yI(v.z)-5;if(v.y+v.sy>y)v.sy=Math.max(10,r1(y-v.y))}else if(v.k==='mirror'&&/^d/.test(v.grp||'')&&v.y+v.sy>fr-60){v.sy=r1(fr-60-v.y);if(v.sy<60)drop.add(v)}});
  [parts,vis].forEach(L=>{for(let i=L.length-1;i>=0;i--)if(drop.has(L[i]))L.splice(i,1)});
  if(skip.length){for(let i=c.run.length-1;i>=0;i--)if(skip.includes(c.run[i].k))c.run.splice(i,1);warn.unshift(SLBAD);c.bad=skip.length}return c};
const _project2=project;project=function(S){const R=_project2(S);R.gen.forEach(g=>{if(!/^fill/.test(g.key)||!/low/.test(g.key))return;const o=R.mods.find(o=>o.w===g.w&&o.c.slz&&(Math.abs(o.X-g.X-g.sx)<1||Math.abs(o.X+o.wd-g.X)<1));if(!o)return;const l=o.c.slz,y0=o.c.d.y0,top=g.y+g.sy;
    if(l.k*g.z+l.b+y0>=top-.05)return;const P=clipH([[g.z,g.y],[g.z+g.sz,g.y],[g.z+g.sz,top],[g.z,top]],a=>l.k*a[0]+l.b+y0-a[1]);if(P.length<3)return;g.sy=r1(Math.max(...P.map(a=>a[1]))-g.y);g.L=g.sy;g.fz=P.map(a=>[r2(a[0]-g.z),r2(a[1]-g.y)]);slSay(g,`задний верхний угол срезать под ${r1(l.ang)}°`);const q=R.list.find(p=>p.no===g.no);if(q)Object.assign(q,g)});return R};
// вид сбоку для панели
function slProf(o){const l=o.c.slz,d=o.c.d;if(!l)return'';const D=Dr(),H=d.H,F=d.front,fs=H/26,P=clipH([[0,0],[d.f0,0],[d.f0,H],[0,H]],a=>l.k*a[0]+l.b-a[1]);D.l(-fs*.5,0,-fs*.5,H,{lw:3});D.p(P.map(a=>[a[0],H-a[1]]),{f:'#f6f2ea',s0:'#222',lw:1.4});const fr=Math.min(H,l.k*d.f0+l.b);if(F>d.f0)D.r(d.f0,H-fr,F-d.f0,fr,{f:'#e4dccd',s0:'#222',lw:1});
  dimV(D,-fs*2,H-l.h,H,r1(l.h),fs);dimV(D,F+fs*2,H-fr,H,r1(fr),fs);if(l.zk<d.f0)dimH(D,0,l.zk,-fs*1.2,r1(l.zk),fs);D.t(d.f0/2,H*.6,'вид сбоку',{fs,a:'m',c:'#777'});D.t(-fs*.9,H+fs*1.3,'стена',{fs:fs*.85,a:'m',c:'#777'});D.t(F,H+fs*1.3,'фасад',{fs:fs*.85,a:'m',c:'#777'});return`<div style="max-width:220px;margin:4px auto 10px">${toSVG(D,{label:'Шкаф сбоку',pad:10})}</div>`}
function slDragB(L,m){if(!L.length||lvl()==='part')return L;const o=oOf(m.id),H=o.c.d.H,s=slNorm(m.slp,H),z1=o.c.d.f0,k=Math.tan(rad(s.ang)),zk=(H-s.h)/k,x=0,txt=()=>{const q=slNorm(selM().slp,H);return`Скос к стене ${r1(q.ang)}°, у стены ${r1(q.h)} мм`};
  L.push({id:'SH',ax:'y',nm:'Н',o:[0,-1],p:[x,s.h,0],in:m.id,v:s.h,set:v=>slSet(m,q=>{const h=Math.max(120,Math.min(H-40,v));q.h=h;q.ang=slAng(H-h,zk)}),t:txt});
  if(zk<=z1)L.push({id:'SA',ax:'z',nm:'∠',o:[0,-1],p:[x,H,zk],in:m.id,v:zk,set:v=>{const a=slAng(H-s.h,v);slSet(m,q=>{q.ang=a})},t:txt});else L.push({id:'SB',ax:'y',nm:'∠',o:[0,-1],p:[x,s.h+k*z1,z1],in:m.id,v:s.h+k*z1,set:v=>{const a=slAng(v-s.h,z1);slSet(m,q=>{q.ang=a})},t:txt});return L}
// предупреждение, когда что-то перестало влезать
let badN=0;function badT(){const n=PR.mods.reduce((s,o)=>s+(o.c.bad||0),0);if(n>badN)toast(`Не влезает под скос: ${n}. Выделено красным. Опустите ящики ниже, уменьшите количество или измените угол`);badN=n}
