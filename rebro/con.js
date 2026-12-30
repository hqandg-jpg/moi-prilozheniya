// РеброКит — конструкции: рёбра по кругу, слои на стойках, мебель на пазах. Всё в мм.
// Мир: X вправо, Y вверх, Z вперёд. Деталь: u,v в её плоскости, толщина вдоль третьей оси.
'use strict';
const CON=(()=>{
const {sin,cos,abs,sqrt,hypot,atan2,min,max,PI,round,floor,ceil}=Math,C=CORE;
const FAM={r:'По кругу',l:'Слои',s:'На пазах',h:'Светильники'},cl=(v,a,b)=>max(a,min(b,v));
const rect=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]];
const circ=(x,y,r,n)=>{n=n||max(24,min(220,round(r*1.6)));const p=[];for(let i=0;i<n;i++)p.push([x+r*cos(i*2*PI/n),y+r*sin(i*2*PI/n)]);return p};
const rot=(p,a)=>{const c=cos(a),s=sin(a);return p.map(q=>[q[0]*c-q[1]*s,q[0]*s+q[1]*c])};
const hull=P=>{P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const x=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),h=q=>{const r=[];for(const p of q){while(r.length>1&&x(r[r.length-2],r[r.length-1],p)<=0)r.pop();r.push(p)}r.pop();return r};return h(P).concat(h(P.reverse()))};
/* профиль: 6 радиусов снизу вверх, плавно */
const spl=a=>y=>{const n=a.length-1,f=cl(y,0,1)*n,i=min(n-1,floor(f)),t=f-i,g=j=>a[cl(j,0,n)],p=g(i-1),q=g(i),r=g(i+1),s=g(i+2);return max(.03,q+.5*t*(r-p+t*(2*p-5*q+4*r-s+t*(3*(q-r)+s-p))))};
/* ---------- образцы ---------- */
const L=[],A=(f,b,n,W,H,Ln,p,s)=>L.push({f,b,n,W,H,L:Ln,p,s:s||'',id:L.length});
// по кругу: k вид, n рёбер, wd ширина ребра %, pr профиль, rg колец, top столешница %
A('r','radial','Лампа-фонарик',520,340,520,{k:'lamp',n:32,wd:16,pr:[.42,.8,1,.96,.72,.4],rg:2},'Подвесная, рёбра выгнуты наружу.');
A('r','radial','Лампа-шар',450,430,450,{k:'lamp',n:36,wd:14,pr:[.42,.86,1,1,.86,.42],rg:2},'Почти шар, свет мягкий.');
A('r','radial','Лампа-колокол',480,360,480,{k:'lamp',n:30,wd:14,pr:[1,.88,.7,.55,.42,.32],rg:2},'Раструб вниз, для стола.');
A('r','radial','Лампа-волан',420,560,420,{k:'lamp',n:28,wd:15,pr:[.45,.95,.8,.55,.75,.38],rg:3},'Две волны одна над другой.');
A('r','radial','Лампа-тарелка',700,220,700,{k:'lamp',n:44,wd:12,pr:[.6,.92,1,.9,.62,.3],rg:2},'Широкая и низкая, над обеденным столом.');
A('r','radial','Стол-веер',1000,450,1000,{k:'table',n:36,wd:34,pr:[.78,.62,.48,.42,.42,.46],rg:2,top:100},'Журнальный, ножки расходятся веером.');
A('r','radial','Столик приставной',480,550,480,{k:'table',n:28,wd:34,pr:[.82,.66,.55,.52,.6,.78],rg:2,top:100},'К дивану или кровати.');
A('r','radial','Обеденный стол',1200,750,1200,{k:'table',n:40,wd:26,pr:[.62,.46,.36,.36,.44,.58],rg:3,top:100},'На четверых, центральная опора.');
A('r','radial','Табурет-катушка',400,450,400,{k:'table',n:24,wd:42,pr:[.92,.78,.68,.68,.78,.92],rg:2,top:100},'Сужение посередине.');
A('r','radial','Барный табурет',400,750,400,{k:'table',n:24,wd:40,pr:[.98,.74,.58,.54,.62,.84],rg:3,top:92},'Высокий, широкая база.');
A('r','radial','Фруктовница',420,170,420,{k:'bowl',n:32,wd:15,pr:[.42,.5,.66,.82,.94,1],rg:2},'Чаша из лепестков.');
A('r','radial','Ваза-тюльпан',260,420,260,{k:'bowl',n:24,wd:24,pr:[.6,.84,.98,.9,.72,.8],rg:3},'Для сухих цветов или со стеклянной колбой внутри.');
A('r','radial','Кашпо напольное',420,480,420,{k:'bowl',n:32,wd:16,pr:[.68,.76,.84,.91,.96,1],rg:3},'Внутрь ставится горшок.');
A('r','radial','Подставка для зонтов',300,560,300,{k:'bowl',n:24,wd:18,pr:[1,.86,.78,.76,.8,.92],rg:3},'Для прихожей.');
// слои: lb лепестков, am глубина %, tw поворот, wl стенка %, sq
A('l','layers','Лампа-твист',360,420,360,{k:'lamp',pr:[.8,.94,1,1,.94,.8],lb:5,am:14,tw:70,wl:26,g:9},'Лепестковые кольца с поворотом.');
A('l','layers','Лампа из колец',420,300,420,{k:'lamp',pr:[.66,.9,1,1,.9,.66],lb:0,am:0,tw:0,wl:22,g:10},'Ровные кольца с просветом.');
A('l','layers','Ваза-вихрь',240,420,240,{k:'bowl',pr:[.78,.9,1,.94,.82,.86],lb:6,am:12,tw:110,wl:34,g:0},'Слои впритык, на клею.');
A('l','layers','Табурет-твист',380,450,380,{k:'table',pr:[1,.9,.82,.82,.9,1],lb:4,am:14,tw:90,wl:40,g:6},'Квадрат закручен на четверть.');
A('l','layers','Столик-цветок',600,420,600,{k:'table',pr:[.8,.66,.56,.56,.7,.95],lb:6,am:12,tw:60,wl:40,g:12},'Лепестковая столешница.');
A('l','layers','Колонна-подставка',320,900,320,{k:'table',pr:[1,.86,.8,.8,.86,1],lb:3,am:16,tw:180,wl:42,g:12},'Под скульптуру или цветок.');
A('l','spiral','Винтовая полка',700,1700,700,{n:12,tw:330,pw:40,po:16,ba:78},'Книжная, полки идут вокруг стойки.');
A('l','spiral','Винтовая для цветов',600,1000,600,{n:7,tw:300,pw:46,po:17,ba:84},'Низкая, на семь горшков.');
// на пазах
A('s','round','Круглый стеллаж',1200,1200,300,{rows:4,rim:11,sl:52,dv:1,seg:1},'Обод из двух колец с рейками.');
A('s','round','Круглая полка малая',700,700,200,{rows:2,rim:12,sl:36,dv:1,seg:1},'На комод или тумбу.');
A('s','grid','Тумба',900,600,400,{cols:2,rows:2,leg:100,back:1},'Четыре ячейки на ножках.');
A('s','grid','Стеллаж-сетка',1100,1500,320,{cols:3,rows:4,leg:60,back:0},'Полки и перегородки вполдерева.');
A('s','grid','Тумба под винил',1200,560,380,{cols:3,rows:1,leg:120,back:1},'Ячейки под пластинки, верх под проигрыватель.');
A('s','frame','Табурет-ступенька',420,450,380,{side:[[0,0],[16,0],[24,20],[76,20],[84,0],[100,0],[100,48],[62,48],[52,100],[0,100]],b:[{y:100,z0:0,z1:54,o:1},{y:48,z0:56,z1:100,o:1}],c:[{z:12,y0:58,y1:80},{z:78,y0:24,y1:40}]},'Табурет и подставка для ног.');
A('s','frame','Скамья на пазах',1100,450,360,{side:[[4,0],[24,0],[34,26],[66,26],[76,0],[96,0],[90,100],[10,100]],b:[{y:100,z0:0,z1:100,o:1}],c:[{z:46,y0:48,y1:86}]},'Сиденье на двух боковинах с царгой.');
A('s','frame','Лесенка-стеллаж',600,1500,420,{side:[[0,0],[100,0],[42,100],[0,100]],b:[{y:8,z0:4,z1:90},{y:31,z0:4,z1:76},{y:54,z0:4,z1:63},{y:77,z0:4,z1:50}],c:[{z:4,y0:90,y1:96},{z:4,y0:36,y1:42}]},'Книжные полки, вверх уже.');
A('s','frame','Письменный стол',1200,740,600,{side:[[4,0],[18,0],[24,66],[76,66],[82,0],[96,0],[96,100],[4,100]],b:[{y:100,z0:0,z1:100,o:1}],c:[{z:10,y0:52,y1:88}]},'Столешница, боковины и царга сзади.');
A('s','frame','Детский стульчик',320,560,340,{side:[[0,0],[18,0],[26,22],[74,22],[82,0],[100,0],[96,50],[24,50],[14,100],[0,100]],b:[{y:50,z0:22,z1:100,o:1}],c:[{z:6,y0:66,y1:94},{z:72,y0:26,y1:42}]},'Сиденье и спинка, без железа.');
// линейный светильник: рёбра на двух планках. n рёбер, fm форма, am волна %, wv волн, sy симметрично, tp сужение концов %, hs высота планки, lw×lh светильник, ly его высота %, lip полочки
const LB=(n,W,H,Ln,p,s)=>A('h','beam',n,W,H,Ln,{n:30,fm:'oval',am:28,wv:1,sy:0,tp:8,hs:46,lw:55,lh:33,ly:30,fl:35,lip:0,...p},s);
LB('Светильник-волна',1200,175,280,{am:30},'Как на видео: 30 рёбер A–AD надеваются снизу на две планки, светильник 1100×55×33 вставляется в открытый паз.');
LB('Светильник-кристалл',1200,210,340,{n:28,fm:'hex',am:0,wv:0,sy:1,tp:18,ly:20,hs:38},'Грани вместо скруглений, концы сужаются.');
LB('Светильник-лодка',1000,190,300,{n:26,fm:'boat',am:0,wv:0,sy:1,tp:28,ly:26,hs:38},'Плоский верх, низ как у лодки.');
LB('Светильник-капля',900,240,260,{n:24,fm:'drop',am:26,wv:1.5,sy:1,tp:20,ly:26},'Широкий низ, бока дышат волной.');
/* ---------- проверка параметров ---------- */
const nu=(v,a,b,q)=>isFinite(+v)&&v!==''&&v!=null?cl(+v,a,b):q;
const LP={n:[6,72],wd:[8,70],rg:[2,4],top:[40,140],lb:[0,12],am:[0,40],tw:[-720,720],wl:[12,80],g:[0,60],pw:[20,80],po:[8,30],ba:[50,120],rows:[1,8],cols:[1,8],leg:[0,400],rim:[6,24],sl:[0,120],wv:[0,4],tp:[0,80],hs:[20,90],lw:[10,150],lh:[5,100],ly:[8,60],fl:[0,80]},INT=['n','rg','lb','rows','cols','sl'];
const FORM={oval:'Овал',hex:'Грани',boat:'Лодка',drop:'Капля'};
const KIND={lamp:'Лампа',table:'Стол, табурет',bowl:'Ваза, чаша'};
const fix=c=>{c=c&&typeof c==='object'?c:{};const t=L[+c.t]?+c.t:0,T=L[t],p={},q=c.p&&typeof c.p==='object'?c.p:{};
  for(const k in T.p){const d=T.p[k];if(k==='pr')p.pr=Array.isArray(q.pr)&&q.pr.length===6?q.pr.map((v,i)=>nu(v,.08,1,d[i])):d.slice();else if(k==='k')p.k=KIND[q.k]?q.k:d;else if(k==='fm')p.fm=FORM[q.fm]?q.fm:d;
    else if(k==='side'){const a=Array.isArray(q.side)?q.side.slice(0,40).filter(v=>Array.isArray(v)).map(v=>[nu(v[0],0,100,0),nu(v[1],0,100,0)]):[];p.side=a.length>2&&abs(C.area(a))>150?a:d.map(v=>v.slice())}
    else if(k==='b')p.b=(Array.isArray(q.b)?q.b:d).slice(0,12).filter(v=>v&&typeof v==='object').map(v=>{const a=nu(v.z0,0,95,0);return{y:nu(v.y,3,100,50),z0:a,z1:max(a+5,nu(v.z1,5,100,100)),o:v.o?1:0}});
    else if(k==='c')p.c=(Array.isArray(q.c)?q.c:d).slice(0,8).filter(v=>v&&typeof v==='object').map(v=>{const a=nu(v.y0,1,95,20);return{z:nu(v.z,0,98,50),y0:a,y1:max(a+3,nu(v.y1,4,99,40))}});
    else if(['dv','seg','back','sy','lip'].includes(k))p[k]=(k in q?q[k]:d)?1:0;else{p[k]=nu(q[k],...LP[k],d);if(INT.includes(k))p[k]=round(p[k])}}
  if(T.b==='radial'&&!('top'in p))p.top=nu(q.top,40,140,100);
  if(T.b==='beam'&&!('fl'in q)&&'fm'in q)return fix({t});const o={t,W:nu(c.W,80,3000,T.W),H:nu(c.H,60,3000,T.H),L:nu(c.L,60,2000,T.L),p};if(T.f!=='s'&&T.b!=='beam')o.L=o.W;if(T.b==='round')o.H=o.W;return o};
/* ---------- сборка ---------- */
const I=(a,b,c,o)=>[...a,0,...b,0,...c,0,...o,1];
const Mh=y=>I([1,0,0],[0,0,-1],[0,1,0],[0,y,0]),Mf=z=>I([1,0,0],[0,1,0],[0,0,1],[0,0,z]),Ms=x=>I([0,1,0],[0,0,1],[1,0,0],[x,0,0]);
const fl=P=>P.map(q=>[q[0],-q[1]]); // (x,z) → местные координаты горизонтальной детали
// главный контур и его отверстия
const clean=P=>{const U=C.union(P.map(p=>p.slice()),false).filter(p=>abs(C.area(p))>.5);return U.length<2?U:(m=>[U[m],...U.filter((p,i)=>i!==m&&C.area(p)<0&&C.inside(p[0],[U[m]]))])(U.reduce((b,p,i)=>C.area(p)>C.area(U[b])?i:b,0))};
const orient=P=>C.union(P.map(p=>C.area(p)<0?p.slice().reverse():p));
function dims(S,k){const v=S.v[k],o=S.co,B=max(o.W,o.H,o.L),q=k==='big'?1:min(1,v.L/B),W=o.W*q,H=o.H*q,Ln=o.L*q;return{k,q,W,H,L:Ln,D:Ln,A:W,B:H,t:v.t,tb:v.t,gap:0,cl:v.cl,e:max(.18,min(1.2,max(W,H)/1000)),hb:0,sd:0,f:0,ts:0,st:0,z0:0,d:k==='a1'?0:v.tool.d,dog:k==='a1'?'none':S.dog,hz:false,raised:false,rod:k==='big'?(S.ob.rod||8)+.5:3.4}}
function build(S,k,fast){const d=dims(S,k),T=L[S.co.t],x={S,d,p:S.co.p,k,fast,parts:[],rods:[],warn:[],t:d.t,cl:d.cl,note:{}};
  ({radial,layers,spiral,round:roundShelf,grid,frame,beam})[T.b](x);
  const parts=x.parts.filter(p=>p.polys.length);let vol=0;parts.forEach((p,i)=>{p.i=i;p.kind='con';p.t=d.t;p.col=p.col||0;vol+=abs(C.areaAll(p.polys))*p.t;if(!p.at){const b=C.bbox(p.polys);p.at=[(b[0]+b[2])/2,(b[1]+b[3])/2]}});
  if(d.d&&d.d>d.t+2*d.cl+.01)x.warn.push(`Фреза ${M.fmt(d.d)} мм не входит в паз ${M.fmt(d.t+2*d.cl)} мм. Поставьте фрезу не толще фанеры.`);
  return{obj:true,con:T.b,d,n:parts.length,pitch:0,gap:x.gap||0,parts,bands:[],holes:[],rods:x.rods,warn:x.warn,note:x.note,x0:0,LA:d.W,W:d.W,H:d.H,area:vol/d.t,Z:null}}
const bones=(x,c,ax)=>x.fast?[]:M.bones(c,x.d,ax);
const add=(x,g,name,lb,M4,polys,ex,o={})=>{x.parts.push({name,lb,no:x.parts.length+1,g,M:M4,polys:polys.length?clean(polys):[],ex,...o})};
/* --- рёбра по кругу --- */
function radial(x){const{d,p,t,cl:c,warn}=x,R=d.W/2,cx=R,H=d.H,tab=p.k==='table',lamp=p.k==='lamp',hr=tab?H-t:H,f=spl(p.pr),K=x.fast?50:130;
  let n=p.n,G=null;const tooth=max(x.k==='a1'?1.8:3,t*.25);
  for(;n>=6;n--){const rm=(t/2+1)/Math.tan(PI/n),w=max(R*p.wd/100,t*.8,x.k==='a1'?6:9),ys=Array.from({length:K+1},(_,i)=>i/K*hr);let up=0;
    const ro=ys.map(y=>{const v=R*f(y/hr),q=max(v,rm+w*.75);if(q>v+1)up=max(up,q-v);return min(R,q)});
    const at=(a,y)=>{const g=cl(y/hr,0,1)*K,i=min(K-1,floor(g));return a[i]+(a[i+1]-a[i])*(g-i)};
    let ri=ro.map((_,i)=>{let m=1e9;const s=ceil(w/hr*K);for(let j=max(0,i-s);j<=min(K,i+s);j++){const dy=abs(ys[j]-ys[i]);if(dy<=w)m=min(m,ro[j]-sqrt(w*w-dy*dy))}return max(rm,m)});
    // высоты колец
    const q=p.rg,lo=p.k==='bowl'?max(t*1.1,H*.05):H*(lamp?.1:.14),hi=tab?hr-t/2:lamp?H*.9:H*.8,rs=Array.from({length:q},(_,i)=>lo+(hi-lo)*i/(q-1)),mm=(a,y,g)=>{let r=at(a,y-t/2);for(let i=-4;i<=4;i++)r=g(r,at(a,y+i*t/8));return r};
    const need=max(t,16*d.e),RG=rs.map(y=>{const o=mm(ro,y,min);let a=mm(ri,y,max);if(o-a<need){const b=max(rm,o-need);ri=ri.map((v,i)=>abs(ys[i]-y)<=t*1.15?min(v,b):v);a=mm(ri,y,max)}const av=o-a,ov=min(av*.62,70*d.e+6);return{y,a,ov,rj:a+ov/2,Ro:a+ov}});
    const bad=RG.some(r=>2*PI*(r.rj-c)/n-t-2*c<tooth||r.ov<4);if(bad&&n>6)continue;G={rm,w,ys,ro,ri,RG,up,bad};break}
  if(!G)return;if(n<p.n)warn.push(`Рёбер ${n} вместо ${p.n}: иначе кольца в узком месте не выдержат. Сделайте шейку шире или фанеру тоньше.`);if(G.up>R*.06)warn.push('Узкое место чуть расширено, чтобы рёбра не упирались друг в друга.');if(G.bad)warn.push('Кольца слишком тонкие для этого размера. Увеличьте диаметр.');
  const h=t/2+c,ang=i=>i/n*2*PI,cut=[],bn=[];
  G.RG.forEach((r,j)=>{const top=tab&&j===G.RG.length-1;cut.push(rect(-9,r.y-h,r.rj+c,top?hr+9:r.y+h));bn.push([r.rj+c,r.y-h,-1,1]);if(!top)bn.push([r.rj+c,r.y+h,-1,-1])});
  let P=[[...G.ro.map((v,i)=>[v,G.ys[i]]),...G.ri.map((v,i)=>[v,G.ys[i]]).reverse()]].map(q=>C.rdpC(q,x.fast?.3:.06));P=clean(C.diff(orient(P),cut.concat(bones(x,bn,'u'))));
  const mid=G.ys[K>>1],at0=[(G.ro[K>>1]+G.ri[K>>1])/2,mid];
  for(let i=0;i<n;i++){const a=ang(i),u=[cos(a),0,sin(a)],w=[-sin(a),0,cos(a)];x.parts.push({name:'Ребро '+(i+1),lb:'',lbn:String(i+1),no:i+1,g:'rib',a,M:I(u,[0,1,0],w,[cx-w[0]*t/2,0,cx-w[2]*t/2]),polys:P,ex:[u[0]*R*.9,0,u[2]*R*.9],at:at0,same:1})}
  G.RG.forEach((r,j)=>{const last=j===G.RG.length-1,cu=[],s0=r.rj-c;for(let i=0;i<n;i++){const a=-ang(i);for(const q of[rect(s0,-h,r.Ro+9,h),...bones(x,[[s0,-h,1,1],[s0,h,1,-1]],'u')])cu.push(rot(q,a))}
    const sol=(lamp&&last)||(p.k==='bowl'&&j===0),wd=max(22*d.e,r.ov*.9,t);let Ri=sol?0:max(0,s0-wd);if(Ri<14*d.e)Ri=0;
    if(lamp&&last){const e=x.k==='big'?20.25:d.q>.9?20.25:max(3,20*d.q);if(s0-e<8*d.e+3)warn.push('Для патрона E27 мало места в верхнем кольце. Расширьте верх профиля.');cu.push(circ(0,0,min(e,s0*.6)));const rv=(e+s0)/2,vr=min((s0-e)*.28,26*d.e);if(vr>3&&s0-e>24*d.e)for(let i=0;i<6;i++)cu.push(circ(rv*cos(i*PI/3),rv*sin(i*PI/3),vr))}
    if(Ri)cu.push(circ(0,0,Ri));if(tab&&last){const rs=Ri?(Ri+s0)/2:s0*.6,sc=max(x.k==='big'?5:3.2,d.d?d.d+.02:0)/2;for(let i=0;i<6;i++)cu.push(circ(rs*cos(i*PI/3+.3),rs*sin(i*PI/3+.3),sc));x.note.scr=6}
    let Q=C.diff([circ(0,0,r.Ro)],cu).map(q=>q.map(a=>[a[0]+cx,a[1]-cx]));const at=Ri?[cx+(Ri+s0)/2,-cx]:[cx+s0*.5,-cx-s0*.1];
    add(x,'ring',(sol&&!last?'Дно':'Кольцо '+(j+1)),(sol&&!last?'Д':'К'+(j+1)),Mh(r.y-t/2),Q,[0,(j-(G.RG.length-1)/2)*H*.12,0],{col:2,at})});
  if(tab)add(x,'top','Столешница','С',Mh(hr),[circ(cx,-cx,min(R*p.top/100,R*1.4))],[0,H*.55,0],{col:2});
  x.note.lamp=lamp;x.note.n=n;x.note.same=n;if(lamp)x.note.bulb=[cx,(G.RG[0].y+G.RG[G.RG.length-1].y)/2,cx,min(48*d.q,R*.24)]}
/* --- светильник: рёбра на двух планках --- */
const ABC=i=>{let s='';for(i++;i>0;i=floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s};
// ребро: u вверх, v вглубь; планка: u вдоль, v вверх. Соединение вполдерева: планка входит в рёбра сверху.
const SHP={oval:{m:2.5,c:.5},boat:{m:2,c:.72},drop:{m:2.1,c:.38},hex:{c:.5,P:[[.42,1],[1,.12],[.66,-.72],[.42,-1]]}};
function beam(x){const{d,p,t,cl:c,warn}=x,W=d.W,H=d.H,Z=d.L,e=d.e,sc=min(1,d.q),n0=p.n,F=M.fmt,over=0;
  const hole=max(x.k==='big'?4.2:2.2,d.d?d.d+.02:0),sm=d.q<.98,wall=max(sm?1.2:2.5,6*e),hs=max(p.hs*sc,2*(hole+2*wall)),cw=p.lw*sc+max(.6,3*e),lh=p.lh*sc+max(.4,2*e),lip=p.lip?max(1.4,5*e):0,lt=p.lip?max(2,10*e):0,web=sm?max(1.6,t*.45):max(3,t,10*e);
  const need=t+max(d.d||0,3,t*.4);let n=min(n0,max(3,floor((W-2*over-t)/need)+1));if(n<n0)warn.push(`Рёбер ${n} вместо ${n0}: чаще не помещаются.`);const pitch=(W-2*over-t)/(n-1),X=i=>over+i*pitch;x.gap=pitch-t;
  const yl=max(p.ly/100*H,lt+web),yc=yl+lh,y0=yc+web+hs,f=SHP[p.fm],am=p.am/70,K=x.fast?14:40;
  // сечение: полуширины вправо и влево, общий размер k
  const raw=i=>{const s=i/(n-1),w=sin(2*PI*p.wv*s+.6);return{r:Z/2*(1-am*(1-w)/2),l:Z/2*(1-am*(1+(p.sy?-w:w))/2),k:1-p.tp/100*abs(2*s-1)**2.2,h:1-am*.36*(1-cos(2*PI*p.wv*s))/2}};
  const out=(q,k)=>{const C0=H*f.c,U=(H-C0)*k*q.h,D=C0*k,P=[];if(f.P){for(const[a,b]of f.P)P.push([C0+(b>0?U:D)*b,a*q.r*k]);for(const[a,b]of f.P.slice().reverse())P.push([C0+(b>0?U:D)*b,-a*q.l*k]);return orient([P])}
    const g=v=>Math.sign(v)*abs(v)**(2/f.m);for(let j=0;j<K*4;j++){const a=j/(K*4)*2*PI,y=g(sin(a)),z=g(cos(a));P.push([C0+(y>0?U:D)*y,z*(z>0?q.r:q.l)*k])}return orient([P])};
  const R=Array.from({length:n},(_,i)=>raw(i)),am0=min(...R.map(q=>min(q.r,q.l))),zs=max(am0*.55,t*1.5),h=t/2+c,leg=sm?max(2,t*.5):max(4,t*.8,9*e),mg=sm?max(1,t*.25):max(3,t*.6);
  const pts=[];for(const s of[-1,1]){for(const b of[-1,1])pts.push([y0,s*zs+b*(h+mg)]);pts.push([yl,s*(cw/2+leg)],[yc,s*(cw/2+leg)]);if(lip)pts.push([yl-lt,s*(cw/2+1)])}
  let grown=0,bad=0;const O=R.map(q=>{let k=q.k,P=out(q,k);const ok=()=>pts.every(a=>C.inside(a,P));while(!ok()&&k<1){k=min(1,k+.02);P=out(q,k)}if(!ok())bad++;else if(k>q.k+.05)grown++;return P});
  if(bad)warn.push(`Светильник ${F(p.lw)}×${F(p.lh)} и планки не помещаются в ${bad} рёбрах. Сделайте модель выше и шире, волну меньше или светильник тоньше.`);else if(grown)warn.push('Концы сделаны чуть больше заданного, чтобы поместились светильник и планки.');
  const top=P=>min(...[-1,1].flatMap(s=>[-1,0,1].map(b=>{const z=s*zs+b*h;let m=0;const q=P[0];for(let i=0;i<q.length;i++){const a=q[i],o=q[(i+1)%q.length];if(a[1]!==o[1]&&(a[1]-z)*(o[1]-z)<=0)m=max(m,a[0]+(o[0]-a[0])*(z-a[1])/(o[1]-a[1]))}return m}))),yt=max(y0,min(...O.map(top))),ym=yt-hs/2,cut=[],bn=[];
  for(const s of[-1,1]){cut.push(rect(ym-c,s*zs-h,H+9,s*zs+h));bn.push([ym-c,s*zs-h,1,1],[ym-c,s*zs+h,1,-1])}
  // гнездо светильника, полочки и раструб вниз
  const w2=cw/2,o2=w2-lip,y1=yl-lt;cut.push(rect(yl,-w2,yc,w2));bn.push([yc,-w2,-1,1],[yc,w2,-1,-1]);if(lip)bn.push([yl,-w2,1,1],[yl,w2,1,-1]);const fl2=(max(0,y1)+9)*p.fl/100;cut.push([[yl+1,o2],[y1,o2],[-9,o2+fl2],[-9,-o2-fl2],[y1,-o2],[yl+1,-o2]]);
  const B=bones(x,bn,'u'),room=ym-yc,at=room>14*e?[(ym+yc)/2,0]:[(yl+yc)/2,-(cw/2+am0)/2];
  O.forEach((P,i)=>add(x,'hr','Ребро '+ABC(i),ABC(i),Ms(X(i)),C.diff(C.rdpC?P.map(q=>C.rdpC(q,x.fast?.3:.05)):P,cut.concat(B)),[(i-(n-1)/2)*pitch*.9,0,0],{at:C.inside(at,P)?at:null}));
  // планки с пазами снизу и отверстиями под тросик
  const st=[],sb=[];for(let i=0;i<n;i++){const a=i?X(i)-c:-9,b=i<n-1?X(i)+t+c:W+9;st.push(rect(a,yt-hs-9,b,ym+c));if(i)sb.push([a,ym+c,1,-1]);if(i<n-1)sb.push([b,ym+c,-1,-1])}
  const g0=max(0,round((n-1)*.17)),hx=[g0,n-2-g0].map(i=>X(i)+t+x.gap/2),hy=yt-hs/4;for(const a of hx)st.push(circ(a,hy,hole/2,24));if(x.gap<hole+2)warn.push('Просвет между рёбрами мал: тросик будет неудобно продеть.');
  const SP=C.diff([rect(0,yt-hs,W,yt)],st.concat(bones(x,sb,'v')));[-1,1].forEach((s,i)=>add(x,'str','Планка '+(i+1),'П'+(i+1),Mf(Z/2+s*zs-t/2),SP,[0,H*1.1,0],{col:2}));
  // с полочками светильник вдвигается с торца, поэтому нужны крышки
  if(lip){  const pc=max(.15,c*1.5),ph=max(x.k==='big'?8:3,d.d?d.d+.02:0),PP=[rect(yl+pc,-w2+pc,yc-pc,w2-pc)],hq=ph<min(lh,cw)*.55?C.diff(PP,[circ((yl+yc)/2,cw*.2,ph/2,24)]):PP;[0,n-1].forEach((q,i)=>add(x,'plug','Крышка гнезда '+(i+1),'К'+(i+1),Ms(X(q)),hq,[(i?1:-1)*((n-1)/2*pitch*.9+W*.12),0,0],{col:2,at:[(yl+yc)/2,-cw*.2]}))}
  // рёбра рисуются от середины глубины
  for(const q of x.parts)if(q.g!=='str')q.M[14]=Z/2;
  const inr=X(n-1)-X(0)-t,LL=floor(lip?inr-max(1,4*e):W);x.note={n,beam:1,lip:!!lip,led:[W/2,(yl+yc)/2,Z/2,lip?LL:W*11/12,p.lh*sc,p.lw*sc],ledL:LL,wires:hx.flatMap(a=>[-1,1].map(s=>[a,hy,Z/2+s*zs])),full:d.q>.98,lw:p.lw,lh:p.lh,hole};
  if(d.q<=.98)warn.push(`Это уменьшенный макет: гнездо ${F((p.lw*sc).toFixed(0))}×${F((p.lh*sc).toFixed(0))} мм, настоящий светильник в него не войдёт. Подойдёт светодиодная лента на 12 В.`);
  if(d.t>=15&&x.k==='big')warn.push('Для светильника лучше фанера 6–9 мм: он будет легче.')}
/* --- слои на трёх шпильках --- */
function layers(x){const{d,p,t,warn}=x,R=d.W/2,g0=p.g*(x.k==='big'?1:max(.3,d.q)),tab=p.k==='table',lamp=p.k==='lamp';let n=max(3,floor((d.H+g0)/(t+g0)));n=min(n,160);const pitch=n>1?(d.H-t)/(n-1):t,gap=max(0,pitch-t),glue=p.g<.5,f=spl(p.pr),am=p.lb?p.am/100:0,N=x.fast?72:180;
  const step=glue?t:pitch,rr=d.rod/2,mg=rr+max(4,rr*1.3),ks=Array.from({length:n},(_,i)=>f(n>1?i/(n-1):0)),mn=min(...ks)*R*(1-am)/(1+am);let rc=mn-mg,three=rc>mg*1.6;if(!three)rc=0;
  const out=(i,o=0)=>{const q=n>1?i/(n-1):0,k=ks[i]*R,tw=p.tw*PI/180*q,r=[];for(let j=0;j<N;j++){const a=j/N*2*PI;r.push([(k*(1+am*cos(p.lb*(a-tw)))/(1+am)+o)*cos(a),(k*(1+am*cos(p.lb*(a-tw)))/(1+am)+o)*sin(a)])}return r};
  const sh=Q=>Q.map(q=>q.map(a=>[a[0]+R,a[1]-R])),pos=three?[0,1,2].map(i=>[rc*cos(i*2*PI/3+.5),rc*sin(i*2*PI/3+.5)]):[[0,0]];
  for(let i=0;i<n;i++){const last=i===n-1,o=out(i),lo=ks[i]*R*(1-am)/(1+am),cu=[];let ri=three?min(lo*(1-p.wl/100),rc-mg):0;const nut=tab&&i===n-2;if(!(tab&&last))for(const q of pos)cu.push(circ(q[0],q[1],nut?min(d.rod*1.15,mg-1.5):rr,28));
    if(p.k==='bowl'&&i===0||tab&&last)ri=0;if(lamp&&last)ri=x.k==='big'||d.q>.9?20.25:max(3,20*d.q);if(ri>5*d.e+1)cu.push(circ(0,0,ri));
    const Q=sh(cu.length?C.diff([o],cu):[o]);add(x,'lay',tab&&last?'Верх':'Слой '+(i+1),tab&&last?'В':String(i+1),Mh(i*step),Q,[0,(i-(n-1)/2)*max(t*2.2,d.H*.9/n),0],{at:[R+(ri+lo)/2*cos(2.6),-R+(ri+lo)/2*sin(2.6)]})}
  const nr=tab?n-1:n;pos.forEach(q=>x.rods.push({ax:'y',x:R+q[0],z:R-q[1],y0:tab||p.k==='bowl'||1?0:0,len:(nr-1)*step+t,a:0,b:nr-1}));d.H=(n-1)*step+t;x.gap=glue?0:gap;x.note={glue,lamp,n,rods:pos.length,top:tab};
  if(!three)warn.push('Самое узкое место держит только одну шпильку по центру. Сделайте шейку шире, чтобы встали три.');if(x.k==='big'&&!glue&&gap<4)warn.push('Просвет между слоями меньше 4 мм: втулки будут слишком короткими.');if(n>=160)warn.push('Показано не больше 160 слоёв.');if(lamp)x.note.bulb=[R,d.H*.5,R,min(48*d.q,R*.24)]}
/* --- винтовая полка --- */
function spiral(x){const{d,p,t,warn}=x,R=d.W/2,n=round(p.n),pr=max(R*p.po/100,d.rod*3.2),pw=max(R*p.pw/100,pr),rr=d.rod/2,ms=cl(round((d.H-t)/n/t)-1,1,24),off=pr*.56,pins=[[0,0],[off,0],[-off,0]],Rb=R*p.ba/100;
  let y=0;const parts=[],cuts=a=>pins.map(q=>rot([circ(q[0],q[1],rr,28)][0],a)),pl=P=>P.map(q=>q.map(a=>[a[0]+R,a[1]-R]));
  add(x,'base','Основание','О',Mh(0),pl(C.diff([circ(0,0,Rb)],cuts(0))),[0,-d.H*.12,0],{col:2,at:[R+Rb*.6,-R]});y=t;let no=0;const pit=(ms+1)*t,sp=pl(C.diff([circ(0,0,pr)],cuts(0)));
  for(let i=0;i<n;i++){const a=-(n>1?i/(n-1):0)*p.tw*PI/180;for(let j=0;j<ms;j++){no++;x.parts.push({name:'Шайба '+no,lb:'',no,g:'sp',M:Mh(y),polys:sp,ex:[0,(y-d.H/2)*.25,0],at:[R,-R+pr*.8],col:2,lev:i,same:1});y+=t}
    const h=hull(circ(0,0,pr*1.12,48).concat(circ(R-pw/2,0,pw/2,64)));add(x,'pet','Полка '+(i+1),String(i+1),Mh(y),pl(C.diff([rot(h,a)],cuts(0))),[0,(y-d.H/2)*.25,0],{lev:i,at:[R+R*.55*cos(a),-R+R*.55*sin(a)]});y+=t}
  for(const q of pins)x.rods.push({ax:'y',x:R+q[0],z:R-q[1],y0:0,len:y,a:0,b:0});if(abs(y-d.H)>d.H*.04)warn.push(`Высота по слоям выходит ${round(y)} мм.`);d.H=y;x.note={n,sp:no,rods:3,pr};if(Rb<R*.72)warn.push('Основание узкое: полка может опрокинуться. Сделайте его шире или прикрутите к полу.');if(d.q>.6&&y>900)warn.push('Высокую винтовую полку закрепите верхом к стене.')}
/* --- шипы и пазы --- */
// места шипов на отрезке [a,b]
const tabsOn=(a,b,x)=>{const l=b-a,n=l<150*max(.3,x.d.e)?1:l<520*max(.3,x.d.e)?2:3,w=min(l*.62/n,90*max(.25,x.d.e)+x.t);return Array.from({length:n},(_,i)=>{const c=a+l*(i+.5)/n;return[c-w/2,c+w/2]})};
// паз: прямоугольник с припуском и выборкой в углах
const mort=(x,a,b,c,e,ax)=>{const k=x.cl;a-=k;b-=k;c+=k;e+=k;return[rect(a,b,c,e),...bones(x,[[a,b,1,1],[c,b,-1,1],[c,e,-1,-1],[a,e,1,-1]],ax)]};
const plate=()=>({a:[],c:[]}),fin=(x,q)=>q.c.length?C.diff(orient(q.a),orient(q.c)):orient(q.a);
// шип на краю детали: ось шипа 'u' (вдоль u) или 'v'
const tenon=(x,q,ax,edge,dir,a,b,len)=>{const e2=edge+dir*len,o=dir*.02;if(ax==='u'){q.a.push(rect(min(edge-o,e2),a,max(edge-o,e2),b));q.c.push(...bones(x,[[edge,a,dir,-1],[edge,b,dir,1]],'v'))}else{q.a.push(rect(a,min(edge-o,e2),b,max(edge-o,e2)));q.c.push(...bones(x,[[a,edge,-1,dir],[b,edge,1,dir]],'u'))}};
/* --- сетка: тумба, стеллаж --- */
function grid(x){const{d,p,t,warn,cl:c}=x,{W,H,L:Z}=d,lip=max(8*d.e,t*.8),leg=max(p.leg*d.q,lip),zb=p.back?t:0,yT=H-t,A=[plate(),plate()],top=plate(),bot=plate(),z0=zb,z1=Z,mid=(z0+z1)/2;
  const rows=p.rows,cols=p.cols,iH=yT-leg-t,cw=(W-2*t-(cols-1)*t)/cols,rh=(iH-(rows-1)*t)/rows;if(cw<40*d.e||rh<40*d.e){warn.push('Ячейки слишком мелкие. Уменьшите их число или увеличьте размер.')}
  top.a.push(rect(0,0,W,Z));bot.a.push(rect(t,z0,W-t,z1));const lw=min((z1-z0)*.22,70*d.e+10);
  for(const s of A){s.a.push(rect(0,z0,yT,z1));if(leg>lip+12*d.e)s.c.push([[-9,z0+lw],[-9,z1-lw],[leg-lip,z1-lw-min(18*d.e,leg*.3)],[leg-lip,z0+lw+min(18*d.e,leg*.3)]])}
  const sX=[0,W-t],hor=(q,y)=>{for(const[a,b]of tabsOn(z0,z1,x)){tenon(x,q,'u',t,-1,a,b,t);tenon(x,q,'u',W-t,1,a,b,t);A.forEach(s=>s.c.push(...mort(x,y,a,y+t,b,'v')))}};
  hor(bot,leg);for(const[a,b]of tabsOn(z0+t*.6,z1-t*.6,x))A.forEach((s,i)=>{tenon(x,s,'u',yT,1,a,b,t);top.c.push(...mort(x,sX[i],a,sX[i]+t,b,'v'))});
  const dv=[];for(let i=1;i<cols;i++){const q=plate(),X=t+i*cw+(i-1)*t;q.a.push(rect(leg+t,z0,yT,z1));for(const[a,b]of tabsOn(z0+t*.6,z1-t*.6,x)){tenon(x,q,'u',yT,1,a,b,t);top.c.push(...mort(x,X,a,X+t,b,'v'));tenon(x,q,'u',leg+t,-1,a,b,t);bot.c.push(...mort(x,X,a,X+t,b,'v'))}dv.push({q,X})}
  const sf=[];for(let j=1;j<rows;j++){const q=plate(),Y=leg+t+j*rh+(j-1)*t;q.a.push(rect(t,z0,W-t,z1));hor(q,Y);for(const v of dv){q.c.push(rect(v.X-c,z0-9,v.X+t+c,mid+c),...bones(x,[[v.X-c,mid+c,1,-1],[v.X+t+c,mid+c,-1,-1]],'v'));v.q.c.push(rect(Y-c,mid-c,Y+t+c,z1+9),...bones(x,[[Y-c,mid-c,1,1],[Y+t+c,mid-c,-1,1]],'v'))}sf.push({q,Y})}
  add(x,'side','Боковина левая','Б1',Ms(0),fin(x,A[0]),[-W*.3,0,0],{col:2});add(x,'side','Боковина правая','Б2',Ms(W-t),fin(x,A[1]),[W*.3,0,0],{col:2});
  add(x,'bot','Дно','Д',Mh(leg),fin(x,bot).map(fl),[0,-H*.28,0]);sf.forEach((s,j)=>add(x,'shelf','Полка '+(j+1),'П'+(j+1),Mh(s.Y),fin(x,s.q).map(fl),[0,0,Z*1.5]));dv.forEach((v,i)=>add(x,'div','Перегородка '+(i+1),'В'+(i+1),Ms(v.X),fin(x,v.q),[0,0,0]));add(x,'top','Верх','К',Mh(yT),fin(x,top).map(fl),[0,H*.34,0]);
  if(p.back){const sc=max(x.k==='big'?4.5:3.2,d.d?d.d+.02:0)/2,B=[rect(0,leg,W,yT)],h=[];const nx=max(2,ceil(W/300)),ny=max(2,ceil((yT-leg)/300));for(let i=0;i<nx;i++)h.push([t*2+(W-4*t)*i/(nx-1),leg+t/2]);for(let i=0;i<ny;i++)for(const X of[t/2,W-t/2])h.push([X,leg+t*2+(yT-leg-4*t)*i/(ny-1)]);x.note.scr=h.length;add(x,'back','Задняя стенка','З',Mf(0),C.diff(B,h.map(q=>circ(q[0],q[1],sc,20))),[0,0,-Z*1.3])}
  x.note.cross=dv.length&&sf.length;x.note.back=p.back;if(!p.back&&H>700*d.q&&d.q>.9)warn.push('Без задней стенки высокий стеллаж может качаться вбок: закрепите его к стене.')}
/* --- круглый стеллаж --- */
function roundShelf(x){const{d,p,t,warn}=x,R=d.W/2,rw=max(R*p.rim/50,t*2.4),Ri=R-rw,Z=d.L,m=max(4*d.e,t*.3),ring=plate(),fw=R*.52,fh=R*.3;ring.c.push(circ(0,0,Ri));ring.a.push(circ(0,0,R));ring.a.push([[-fw,-R],[fw,-R],[fw*1.12,-R+fh],[-fw*1.12,-R+fh]]);
  const Y=Array.from({length:p.rows},(_,j)=>-Ri+2*Ri*(j+1)/(p.rows+1)-t/2),sh=[];
  Y.forEach((y,j)=>{const ym=max(abs(y),abs(y+t)),xi=sqrt(max(0,(Ri+m)**2-min(y*y,(y+t)**2,y<0&&y+t>0?0:1e9))),xo=sqrt(max(1,(R-m)**2-ym*ym)),q=plate();if(xo-xi<t*.8){warn.push('Крайняя полка слишком близко к краю круга. Уменьшите число полок или сделайте обод шире.');return}q.a.push(rect(-xo,t,xo,Z-t));for(const s of[-1,1]){const a=s<0?-xo:xi,b=s<0?-xi:xo;tenon(x,q,'v',t,-1,a,b,t);tenon(x,q,'v',Z-t,1,a,b,t);ring.c.push(...mort(x,a,y,b,y+t,'u'))}sh.push({q,y,xi,xo})});
  const dv=[];if(p.dv)for(let j=0;j<sh.length-1;j++){const a=sh[j],b=sh[j+1],w=min(a.xi,b.xi),n=max(1,round(w*2/(380*max(.3,d.e))+(j%2?.5:0))),y0=a.y+t,y1=b.y;for(let i=0;i<n;i++){const X=(-w+2*w*(i+1)/(n+1))+(j%2?1:-1)*t*2.2-t/2,q=plate();if(abs(X)+t*2>w)continue;q.a.push(rect(y0,t,y1,Z-t));for(const[u,v]of tabsOn(t*1.8,Z-t*1.8,x)){tenon(x,q,'u',y0,-1,u,v,t);tenon(x,q,'u',y1,1,u,v,t);a.q.c.push(...mort(x,X,u,X+t,v,'v'));b.q.c.push(...mort(x,X,u,X+t,v,'v'))}dv.push({q,X,j})}}
  const sl=[],rm=R-rw/2,hb=rw*.34,ht=rw*.2,need=t+max(4,t*.6);let ns=min(p.sl,floor(2*PI*(rm-hb)/need));for(let i=0;i<ns;i++){const a=(i+.5)/ns*2*PI,hit=sh.some(s=>{for(let r=rm-hb;r<=rm+hb+.1;r+=hb/4){const yy=r*sin(a),e=t*.5*abs(cos(a))+max(4,t*.35)+(d.d||0)*.5,xx=abs(r*cos(a));if(yy>s.y-e&&yy<s.y+t+e&&xx<s.xo+t)return true}return false});if(hit)continue;const q=plate();q.a.push(rect(rm-hb,t,rm+hb,Z-t));tenon(x,q,'v',t,-1,rm-ht,rm+ht,t);tenon(x,q,'v',Z-t,1,rm-ht,rm+ht,t);for(const c of mort(x,rm-ht,-t/2,rm+ht,t/2,'u'))ring.c.push(rot(c,a));sl.push({q,a})}
  if(ns<p.sl)warn.push(`Реек ${ns} вместо ${p.sl}: чаще не помещаются.`);const RP=fin(x,ring).map(q=>q.map(a=>[a[0]+R,a[1]+R])),mv=(q,a,b)=>q.map(c=>c.map(e=>[e[0]+a,e[1]+b]));
  add(x,'ringb','Кольцо заднее','К1',Mf(0),RP,[0,0,-Z*1.1],{col:2,half:p.seg,at:[R,R-Ri-rw*.6]});sh.forEach((s,j)=>add(x,'shelf','Полка '+(j+1),'П'+(j+1),Mh(s.y+R),mv(fin(x,s.q),R,0).map(fl),[0,0,0]));dv.forEach((v,i)=>add(x,'div','Перегородка '+(i+1),'В'+(i+1),Ms(v.X+R),mv(fin(x,v.q),R,0),[0,0,Z*.75]));
  sl.forEach((s,i)=>{const u=[cos(s.a),sin(s.a),0],w=[sin(s.a),-cos(s.a),0];x.parts.push({name:'Рейка '+(i+1),lb:'',no:i+1,g:'slat',M:I(u,[0,0,1],w,[R-w[0]*t/2,R-w[1]*t/2,0]),polys:clean(fin(x,s.q)),ex:[u[0]*R*.25,u[1]*R*.25,0],same:1})});
  add(x,'ringf','Кольцо переднее','К2',Mf(Z-t),RP,[0,0,Z*1.6],{col:2,half:p.seg,at:[R,R-Ri-rw*.6]});x.note={sl:sl.length};if(d.q>.6&&d.W>800)warn.push('Большой круглый стеллаж закрепите к стене уголком, чтобы не опрокинулся.')}
/* --- боковины и доски --- */
function frame(x){const{d,p,t,warn}=x,{W,H,L:Z}=d,ov=p.b.some(b=>b.o)?min(W*.06,45*d.e):0,X=[ov,W-ov-t],s0=plate();s0.a.push(p.side.map(q=>[q[1]/100*H,q[0]/100*Z]));
  const bs=p.b.map(b=>({...b,Y:b.o?b.y/100*H-t:b.y/100*H,a:b.z0/100*Z,e:b.z1/100*Z})).sort((a,b)=>a.Y-b.Y);let base=orient(s0.a);for(const b of bs)if(b.o)base=C.diff(base,[rect(b.Y,b.a-.5,b.y>=99.5?H+99:b.Y+H,b.e+.5)]);
  base=base.filter(q=>C.area(q)>0).sort((a,b)=>C.area(b)-C.area(a)).slice(0,1).concat(base.filter(q=>C.area(q)<0));if(!base.length){warn.push('Боковина получилась пустой.');return}
  const side=plate();side.a=base;const mg=max(6*d.e,t*.45);// отрезки, где боковина держит паз
  const runs=(lo,hi,test)=>{const r=[],n=160;let on=null;for(let i=0;i<=n;i++){const v=lo+(hi-lo)*i/n,k=test(v);if(k&&on==null)on=v;if((!k||i===n)&&on!=null){const e=k?v:v-(hi-lo)/n;if(e-on>t*1.6)r.push([on,e]);on=null}}return r},ok=(u,v)=>C.inside([u,v],base);
  const out=[];bs.forEach((b,i)=>{const q=plate();if(b.o){q.a.push(rect(0,b.a,W,b.e));const r=runs(b.a+mg,b.e-mg,z=>ok(b.Y-t*.6,z)&&ok(b.Y-.4,z));if(!r.length)warn.push(`Доска ${i+1} не попадает на боковину.`);r.forEach(([a,e])=>tabsOn(a,e,x).forEach(([u,v])=>{tenon(x,side,'u',b.Y,1,u,v,t);X.forEach(s=>q.c.push(...mort(x,s,u,s+t,v,'v')))}))}
    else{q.a.push(rect(X[0]+t,b.a,X[1],b.e));const r=runs(b.a+mg*.5,b.e-mg*.5,z=>ok(b.Y-mg,z)&&ok(b.Y+t+mg,z)&&ok(b.Y+t/2,z-mg*.6)&&ok(b.Y+t/2,z+mg*.6));if(!r.length)warn.push(`Доска ${i+1} не попадает на боковину.`);r.forEach(([a,e])=>tabsOn(a,e,x).forEach(([u,v])=>{tenon(x,q,'u',X[0]+t,-1,u,v,t);tenon(x,q,'u',X[1],1,u,v,t);side.c.push(...mort(x,b.Y,u,b.Y+t,v,'v'))}))}out.push({b,q})});
  const cr=[];p.c.forEach((c,i)=>{const z=cl(c.z/100*Z,0,Z-t);let a=c.y0/100*H,e=c.y1/100*H;for(const b of bs)if(b.a<z+t+1&&b.e>z-1&&b.Y<e+1&&b.Y+t>a-1){if((a+e)/2<b.Y+t/2)e=min(e,b.Y);else a=max(a,b.Y+t)}if(e-a<t*1.5)return;const q=plate(),r=runs(a+mg*.6,e-mg*.6,y=>ok(y,z-mg*.7)&&ok(y,z+t+mg*.7));if(!r.length){warn.push(`Царга ${i+1} не попадает на боковину.`);return}q.a.push(rect(X[0]+t,a,X[1],e));r.forEach(([u,v])=>tabsOn(u,v,x).forEach(([u,v])=>{tenon(x,q,'u',X[0]+t,-1,u,v,t);tenon(x,q,'u',X[1],1,u,v,t);side.c.push(...mort(x,u,z,v,z+t,'u'))}));cr.push({q,z,i})});
  const SP=fin(x,side),im=SP.reduce((b,q,i)=>C.area(q)>C.area(SP[b])?i:b,0),at=(b=>{for(const u of[.5,.35,.65,.8,.2,.9])for(const v of[.5,.3,.7,.12,.88]){const q=[b[0]+(b[2]-b[0])*u,b[1]+(b[3]-b[1])*v];if([-1,0,1].every(i=>[-1,0,1].every(j=>C.inside([q[0]+i*9*d.e,q[1]+j*9*d.e],SP))))return q}return null})(C.bbox([SP[im]]));
  add(x,'side','Боковина левая','Б1',Ms(X[0]),SP,[-W*.3,0,0],{col:2,at});out.filter(o=>!o.b.o).forEach((o,i)=>add(x,'board','Полка '+(i+1),'П'+(i+1),Mh(o.b.Y),fin(x,o.q).map(fl),[0,0,0]));cr.forEach((o,i)=>add(x,'board','Царга '+(i+1),'Ц'+(i+1),Mf(o.z),fin(x,o.q),[0,0,0]));add(x,'side','Боковина правая','Б2',Ms(X[1]),SP,[W*.3,0,0],{col:2,at});out.filter(o=>o.b.o).forEach((o,i)=>add(x,'over',i||out.filter(o=>o.b.o).length>1?'Доска верхняя '+(i+1):'Верх','К'+(i+1),Mh(o.b.Y),fin(x,o.q).map(fl),[0,H*.4,0]));
  if(d.q>.9&&W>900&&d.t<18)warn.push('Пролёт больше 90 см: для сиденья и столешницы возьмите фанеру 18–21 мм.')}
/* ---------- деление больших деталей замком-пазлом ---------- */
function split(p,m,S,k){const v=S.v[k],mg=v.mg,Lx=max(v.sw,v.sh)-2*mg-.5,Ly=min(v.sw,v.sh)-2*mg-.5,d=m.d,rc=max(.6,(d.d||1.2)/2+.1),out=[];
  const isl=P=>{const U=C.union(P);return U.filter(q=>C.area(q)>rc*rc*8).map(o=>[o,...U.filter(h=>C.area(h)<-.3&&C.inside(h[0],[o]))])};
  const cut=(P,dep,half)=>{const b=C.bbox(P),w=b[2]-b[0],h=b[3]-b[1];if(!half&&((w<=Lx&&h<=Ly)||(h<=Lx&&w<=Ly))||dep>5){out.push(P);return}
    let ax=half?0:w>=h?0:1;if(!half&&max(w,h)<=Lx)ax=w>=h?1:0;const T=q=>ax?q.map(c=>c.map(a=>[a[1],a[0]]).reverse()):q,Q=T(P),B=C.bbox(Q),Ln=B[2]-B[0],lim=(half||max(w,h)>Lx?Lx:Ly)-6*rc,n=max(2,ceil(Ln/lim)),want=B[0]+Ln/n;let best=want,bs=1e18;const vs=Q.flat();
    for(let q=-24;q<=24;q++){const u=want+q/24*min(Ln*.12,Ln/n*.4);if(u-B[0]>lim||B[2]-u<rc*8)continue;let near=0;for(const a of vs)if(abs(a[0]-u)<3.4*rc)near++;const s=near+abs(q)*.08;if(s<bs){bs=s;best=u}}
    const u=best,iv=[];let on=null;const N=500;for(let i=0;i<=N;i++){const y=B[1]+(B[3]-B[1])*i/N,g=[-5*rc,-2.5*rc,0,2.5*rc].every(e=>C.inside([u+e,y],Q));if(g&&on==null)on=y;if((!g||i===N)&&on!=null){iv.push([on,y]);on=null}}
    let U=[rect(u,B[1]-9,B[2]+99,B[3]+99)],ks=[];for(const[a,c]of iv){const l=c-a;let R=max(rc+.15,min(l*.2,2.6*rc,14));if(l<2*R+3)continue;const c2=max(1,min(6,round(l/(R*11))));for(let i=0;i<c2;i++){const y=a+l*(i+.5)/c2;ks.push(rect(u-R*.8,y-R*.62,u+1,y+R*.62),M.circ(u-R*1.05,y,R))}}
    if(ks.length){U=C.union(U.concat(ks));U=C.offset(C.offset(U,rc),-rc)}const lo=C.diff(Q,C.offset(U,max(.03,d.cl*.6))),hi=C.inter(Q,U);for(const g of[...isl(lo),...isl(hi)])cut(T(g),dep+1,false)};
  cut(p.polys,0,p.half);if(out.length===1)return[p];return out.map((P,i)=>({...p,polys:P,name:`${p.name}, часть ${i+1}`,lb:(p.lb||p.no)+'.'+(i+1),pc:i+1,of:p,at:null}))}
/* ---------- сборка по шагам ---------- */
const E3=t=>{t=max(0,min(1,t));return t*t*(3-2*t)};
function steps(m,S,parts){const T=L[S.co.t],n=m.note,d=m.d,F=M.fmt,pr=S.use==='a1',r=[],is=(...g)=>p=>g.includes(p.g),all=()=>true,no=()=>false,z=()=>[0,0,0],W=m.W,H=m.H,Z=d.L,ex=k=>(p,q)=>p.ex.map(v=>v*k*q),up=k=>(p,q)=>[0,H*k*q,0],rod=S.use==='big'?`М${S.ob.rod}`:'М3',sand=pr?'Срежьте кайму, если она напечаталась, и проверьте посадку в пазах.':'Срежьте перемычки, пройдите кромки наждачкой 120, затем 180. Пазы не шлифуйте, иначе посадка ослабнет.',gl=pr?'клей для пластика':'столярный клей';
  const seq=(l,p,q)=>{const i=l.indexOf(p),s=1-q,a=i/max(1,l.length)*.62;return 1-E3((s-a)/.38)},by=(f,k)=>{const l=parts.filter(f);return(p,q)=>p.ex.map(v=>v*k*seq(l,p,q))},upq=(f,h)=>{const l=parts.filter(f);return(p,q)=>[0,h*seq(l,p,q),0]};
  r.push({t:'Проверьте и зачистите детали',x:`Всего деталей: ${parts.length}. ${sand} Сначала соберите всё насухо, без клея.`,show:all,move:all,off:p=>p.ex,rods:0,dir:[-.8,.5,1]});
  const pc=parts.filter(p=>p.of);if(pc.length){const o=pc[0].of;r.push({t:'Склейте составные детали',x:`Большие детали поделены замком-пазлом: ${new Set(pc.map(p=>p.of)).size} шт. Части с одной буквой и номером через точку — одна деталь. ${gl[0].toUpperCase()+gl.slice(1)} в стык, сожмите на ровном столе через плёнку и дайте высохнуть сутки.`,show:p=>p.of===o,move:p=>p.of===o&&p.pc>1,off:(p,q)=>{const a=p.M,k=max(W,H)*.12*q*(p.pc-1);return[a[0]*k,a[1]*k,a[2]*k]},dir:o.M[9]>.5?[-.3,1,.5]:[-.3,.25,1]})}
  if(m.con==='radial'){const tb=parts.some(p=>p.g==='top'),k=parts.filter(is('ring'));
    r.push({t:'Поставьте кольца на четыре ребра',x:`Возьмите четыре ребра и расставьте их крест-накрест: по одному на каждую четверть кольца. Вставьте кольца в вырезы с внутренней стороны, снизу вверх: ${[...new Set(k.map(p=>(p.of||p).name))].join(', ').toLowerCase()}. Капля клея в каждый паз.`,show:p=>p.g==='ring'||p.g==='rib'&&p.no%max(1,round(n.n/4))===1,move:is('rib'),off:ex(.7)});
    r.push({t:'Наденьте остальные рёбра',x:`Рёбра одинаковые, порядок не важен. Каждое надвигается снаружи к центру, пока паз ребра не упрётся в паз кольца. Чередуйте стороны, чтобы не перекосило. Всего рёбер: ${n.n}.`,show:is('ring','rib'),move:is('rib'),off:by(is('rib'),.8)});
    if(tb)r.push({t:'Прикрутите столешницу',x:`Положите столешницу лицом вниз, сверху по центру поставьте опору. Шесть саморезов через верхнее кольцо, длиной ${round(d.t*1.7)} мм: они не должны выйти наружу. Рёбра стоят торцами на столешнице и держат вес.`,show:all,move:is('top'),off:up(.5),dir:[-.7,.5,1]});
    if(n.lamp)r.push({t:'Поставьте патрон и лампу',x:'Отверстие 40,5 мм в верхнем кольце — под патрон E27 с кольцом-гайкой. Ставьте только светодиодную лампу до 9 Вт, не ближе 5 см к дереву. Подключение к сети доверьте электрику.',show:all,move:no,off:z})}
  if(m.con==='beam'){r.push({t:'Наденьте рёбра на планки снизу',x:`Держите планки П1 и П2 пазами вниз. Ребро A надевается снизу в паз 1, ребро B в паз 2 и так до ${ABC(n.n-1)} в паз ${n.n}. Буквы смотрят в одну сторону. Планки входят в прорези сверху и становятся заподлицо с крайними рёбрами. ${pr?'Капля клея':'Капля столярного клея'} в каждый паз: на видео мягкий войлок держится сам, а твёрдые рёбра без клея могут соскользнуть.`,show:is('hr','str'),move:is('hr'),off:(p,q)=>{const s=1-q,a=(p.no-1)/n.n*.72;return[0,-H*1.7*(1-E3((s-a)/.28)),0]},dir:[-1,.55,.8]});
    const L0=n.full?`Линейный светодиодный светильник ${n.lw}×${n.lh} мм`:'Полоску со светодиодной лентой на 12 В';
    r.push(n.lip?{t:'Вставьте светильник и крышки',x:`${L0}, длина до ${n.ledL} мм, задвиньте с торца: он ляжет на полочки рёбер. Кабель выведите через отверстие в крышке. Крышки К1 и К2 ставьте без клея, чтобы светильник можно было достать.`,show:all,move:is('plug'),off:(p,q)=>[Math.sign(p.ex[0])*W*.16*q,0,0],led:q=>[-W*1.1*q,0,0],rods:1,dir:[-1,-.12,.8]}
      :{t:'Вставьте светильник снизу',x:`${L0}, длина до ${n.ledL} мм, вставьте снизу в открытый паз до упора. В войлоке он держится трением, в твёрдом материале одного трения мало: наклейте в паз полоски войлока и подстрахуйте двумя петлями из тонкого тросика вокруг корпуса и планок. Или включите «Полочки снизу» во вкладке «Форма».`,show:all,move:no,off:z,led:q=>[0,-H*1.5*q,0],rods:1,dir:[-1,-.45,.8]});
    r.push({t:'Подвесьте',x:`Четыре стальных тросика толщиной 1–1,5 мм проденьте в отверстия планок и обожмите гильзами. Крепите к потолку на анкеры, выровняйте по уровню. Нужен светодиодный светильник с закрытым корпусом, который можно ставить на дерево. Подключение к сети доверьте электрику.`,show:all,move:no,off:z,rods:1,dir:[-.8,-.3,1]})}
  if(m.con==='layers'){const g=n.glue;r.push({t:`Поставьте ${n.rods>1?'три шпильки':'шпильку'}`,x:`Шпильк${n.rods>1?'и':'а'} ${rod}, длина ${ceil(m.rods[0].len+(S.use==='big'?20:8))} мм. Вставьте в нижний слой, снизу шайба и гайка. Нижнюю гайку можно утопить в войлочную ножку.`,show:p=>p.no===1,move:no,off:z,rods:1});
    r.push({t:g?'Склейте слои по порядку':'Нанизайте слои и втулки',x:g?`Тонкий слой клея, следующий слой на шпильки, прижать. Номера по порядку снизу вверх. Стяните гайками и дайте высохнуть сутки.`:`Слой, потом втулка длиной ${F(m.gap.toFixed(1))} мм на каждую шпильку, потом следующий слой. Номера идут снизу вверх, поворот задают сами отверстия.`,show:p=>!(n.top&&p.no===n.n),move:p=>p.no>1,off:upq(p=>!(n.top&&p.no===n.n),H*.9),rods:1});
    if(n.top)r.push({t:'Стяните и приклейте верх',x:'Верхние гайки с шайбами прячутся в широкие отверстия предпоследнего слоя. Лишнюю шпильку отпилите вровень. Верх сажается на клей под груз.',show:all,move:p=>p.no===n.n,off:up(.4),rods:1});else r.push({t:'Стяните гайками',x:`Затяните равномерно по кругу. Удобны колпачковые гайки.${n.lamp?' Патрон E27 ставится в верхний слой. Только светодиодная лампа до 9 Вт, не ближе 5 см к дереву, подключение доверьте электрику.':''}`,show:all,move:no,off:z,rods:1})}
  if(m.con==='spiral'){r.push({t:'Поставьте шпильки в основание',x:`Три шпильки ${rod}, длина ${ceil(m.rods[0].len+20)} мм (можно срастить соединительной гайкой внутри стойки). Снизу шайбы и гайки, под основание войлочные ножки.`,show:is('base'),move:no,off:z,rods:1});
    const l=parts.filter(p=>p.g!=='base'),w=round(n.sp/n.n);r.push({t:'Шайбы, полка, шайбы, полка',x:`Наденьте ${w} шайб, потом полку 1, снова ${w} шайб и полку 2, и так до верха. Две боковые шпильки сами поворачивают каждую полку на нужный угол. Между деталями тонкий слой клея.`,show:all,move:p=>p.g!=='base',off:(p,q)=>{const s=1-q,a=l.indexOf(p)/l.length*.7;return[0,H*.8*(1-E3((s-a)/.3)),0]},rods:1});
    r.push({t:'Стяните верх и закрепите к стене',x:'Затяните три гайки. Высокую полку прикрепите уголком к стене. Тяжёлое ставьте вниз.',show:all,move:no,off:z,rods:1})}
  if(m.con==='grid'){if(n.cross)r.push({t:'Соберите решётку',x:'Полки и перегородки входят друг в друга вырезами вполдерева: поставьте перегородки вырезом к себе и надвиньте полки спереди.',show:is('shelf','div'),move:is('shelf'),off:ex(.7),dir:[-.8,.5,1]});
    if(parts.some(is('div')))r.push({t:'Наденьте дно на шипы',x:'Капля клея в пазы, дно снизу на шипы перегородок.',show:is('shelf','div','bot'),move:is('bot'),off:ex(1)});r.push({t:'Поставьте боковины',x:'Шипы дна и полок входят в боковины насквозь. Подбивайте через брусок, стяните струбцинами и проверьте диагонали: они должны быть равны.',show:is('shelf','div','bot','side'),move:is('side'),off:ex(1)});r.push({t:'Посадите верх',x:'Верх садится сразу на шипы боковин и перегородок. Начните с одной стороны.',show:p=>p.g!=='back',move:is('top'),off:ex(1)});if(n.back)r.push({t:'Прикрутите заднюю стенку',x:`Она держит прямой угол. Отверстий под саморезы: ${n.scr}. Перед этим ещё раз сравните диагонали.`,show:all,move:is('back'),off:ex(.8),dir:[-.9,.4,-.8]})}
  if(m.con==='round'){r.push({t:'Соедините полки с перегородками',x:'Перегородки шипами входят в полки сверху и снизу. Начните с нижней полки и идите вверх.',show:is('shelf','div'),move:is('div'),off:ex(1)});r.push({t:'Наденьте заднее кольцо',x:'Положите кольцо на пол и вставьте в него полки шипами вниз. Потом расставьте рейки по ободу. Все рейки одинаковые.',show:is('shelf','div','ringb','slat'),move:is('slat','ringb'),off:(p,q)=>p.g==='slat'?[0,0,Z*1.2*q]:[0,0,-Z*.5*q],dir:[-.7,.35,1]});r.push({t:'Закройте передним кольцом',x:'Самый долгий шаг: нужно поймать все шипы сразу. Начните с полок, потом заправляйте рейки по кругу. Клей наносите только в пазы кольца.',show:all,move:is('ringf'),off:ex(.8)})}
  if(m.con==='frame'){r.push({t:'Вставьте доски в левую боковину',x:'Положите боковину на стол и вставьте все полки и царги шипами вниз. Клей в пазы.',show:p=>p.g==='board'||p.name.startsWith('Боковина левая'),move:is('board'),off:(p,q)=>[W*.6*q,0,0]});r.push({t:'Закройте правой боковиной',x:'Подбивайте через брусок и стяните струбцинами. Сверьте диагонали.',show:is('board','side'),move:p=>p.name.startsWith('Боковина правая'),off:ex(1)});if(parts.some(is('over')))r.push({t:'Посадите верхние доски',x:'Они садятся на шипы боковин. Торцы шипов зашлифуйте вровень.',show:all,move:is('over'),off:ex(.8)})}
  r.push({t:'Проверьте и покройте',x:pr?'Держите PLA подальше от батареи и прямого солнца.':m.con==='beam'?'Масло или матовый лак наносите до установки светильника и дайте полностью высохнуть. Включите свет на час и проверьте рукой, что дерево рядом с корпусом не горячее.':'Масло или матовый лак в два слоя. Мебель, на которой сидят, сначала нагрузите мешком с песком или понемногу своим весом: программа прочность не рассчитывает.',show:all,move:no,off:z,rods:1,dir:[-.62,.4,1]});r.forEach(s=>s.dir=s.dir||[-.75,.42,1]);return r}
function need(S,k,m){const n=m.note,r=[],rod=k==='big'?'М'+S.ob.rod:'М3';if(n.beam)r.push([n.full?`Линейный LED-светильник ${n.lw}×${n.lh} мм, длина до ${n.ledL} мм`:`Светодиодная лента 12 В с блоком питания, до ${n.ledL} мм`,'1 шт'],['Стальной тросик 1–1,5 мм с потолочным креплением','4 шт'],['Обжимные гильзы под тросик','8 шт'],['Кабель','по месту']);if(m.rods.length){const a=m.rods.length;r.push([`Резьбовая шпилька ${rod}, ${ceil(m.rods[0].len+(k==='big'?20:8))} мм`,a+' шт'],[`Гайки ${rod} и шайбы`,a*2+' + '+a*2+' шт']);if(m.gap>.3)r.push([`Втулки длиной ${M.fmt(m.gap.toFixed(1))} мм`,a*(m.rods[0].b)+' шт'])}
  if(n.scr)r.push([m.con==='grid'?'Саморезы 3,5×30, задняя стенка':`Саморезы 4×${round(m.d.t*1.7)}, столешница`,n.scr+' шт']);if(n.lamp)r.push(['Патрон E27 с кольцом, провод, светодиодная лампа до 9 Вт','1 к-т']);return r}
const DESC={radial:'Рёбра надеваются на кольца пазами',layers:'Слои на шпильках',spiral:'Полки и шайбы на трёх шпильках',round:'Два кольца, полки и рейки на шипах',grid:'Шипы и пазы, решётка вполдерева',frame:'Боковины и доски на шипах',beam:'Рёбра на двух планках, пазы вполдерева'};
return{L,FAM,KIND,FORM,LP,DESC,dims,build,fix,split,steps,need,spl,hull}})();
