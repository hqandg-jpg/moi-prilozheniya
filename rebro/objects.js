// РеброКит — мебель и фигуры из рёбер. Каждая модель — функция f(x,y,z): x поперёк рёбер -1..1,
// y вверх 0..1, z от спинки вперёд 0..1. Меньше нуля — материал. Рёбра нанизаны на стержни с втулками.
'use strict';
const OBJ=(()=>{
const {sin,cos,abs,sqrt,exp,hypot,atan2,min,max,pow,PI}=Math,C=CORE;
const sm=(a,b,t)=>{t=min(1,max(0,(t-a)/(b-a)));return t*t*(3-2*t)},g1=(t,c,w)=>exp(-(((t-c)/w)**2));
const smin=(a,b,k=.06)=>{const h=max(0,min(1,.5+.5*(b-a)/k));return b+(a-b)*h-k*h*(1-h)};
let K=1; // L/H: перевод z в единицы высоты
// толстая линия по точкам [z,y] (z в долях длины)
const tube=(z,y,P,r)=>{let d=1e9;const Z=z*K;for(let i=0;i<P.length-1;i++){const ax=P[i][0]*K,ay=P[i][1],bx=P[i+1][0]*K,by=P[i+1][1],ex=bx-ax,ey=by-ay,k=max(0,min(1,((Z-ax)*ex+(y-ay)*ey)/(ex*ex+ey*ey||1)));d=min(d,hypot(Z-ax-ex*k,y-ay-ey*k))}return d-r};
// контур фигуры, раздутый подушкой: P — контур из узоров, th — толщина в долях ширины
const sil=(P,th=1,R=.25)=>{const f=PAT.poly(P);return(x,y,z)=>{const d=f(2*z-1,2*y-1)/2,q=d<0?th*sqrt(min(1,-d/R)):0;return max(d,abs(x)-q)}};
const rev=(x,z,w)=>hypot(x,2*z-1)-w;
const CAR=[[-1,-.62],[-1,-.2],[-.88,-.02],[-.45,.08],[-.18,.42],[.22,.46],[.52,.14],[.94,.04],[1,-.32],[.96,-.62]];
const MASK=[[0,.95],[.45,.8],[.7,.45],[.72,0],[.55,-.5],[.25,-.85],[0,-.95],[-.25,-.85],[-.55,-.5],[-.72,0],[-.7,.45],[-.45,.8]];
const L=[];const A=(n,gr,W,H,Ln,f,s)=>L.push({n,gr,W,H,L:Ln,f,s:s||''});
/* ---------- мебель ---------- */
A('Шезлонг-волна','m',620,820,1700,(x,y,z)=>{const s=.3+.62*sm(.36,.02,z)+.13*g1(z,.8,.11),b=min(.2*pow(sin(PI*z),.6),s-.13);return max(y-s,b-y,.015-z,z-.985)},'Лежак со спинкой-волной и подъёмом под колени.');
A('Кресло-раковина','m',820,860,800,(x,y,z)=>{const back=.44+.52*sm(.32,.04,z)*(1-.4*x*x),arm=.44+.24*sm(.68,.86,abs(x))*sm(.98,.6,z),s=max(.44,back,arm)-.04*sm(.75,1,z),b=min(.26*sin(PI*z)*(1-.4*x*x),s-.14);return max(y-s,b-y,.02-z,z-.98)},'Глубокое кресло: высокая спинка-ракушка, подлокотники.');
A('Кресло-качалка','m',680,900,1100,(x,y,z)=>{const bot=.12*(2*z-1)**2,s=.5-.12*sin(PI*z)+.46*sm(.3,.02,z),f=max(y-s,bot-y,.02-z,z-.98),h=((z-.55)/.27)**2+((y-.33)/.13)**2-1;return max(f,-h*.08)},'Качалка на полозьях-рёбрах, окно под сиденьем.');
A('Кресло-яйцо','m',900,1300,900,(x,y,z)=>{const o=hypot(x,2*z-1,2*y-1)-1,i=hypot(x/.82,(2*z-1-.16)/.84,(2*y-1.06)/.84)-1,cut=max(.06-(2*z-1),.3-y);return max(o,-i,-cut)},'Кокон-яйцо, открытый спереди.');
A('Кресло-гамак с козырьком','m',800,1200,1150,(x,y,z)=>{const seat=tube(z,y,[[.18,.92],[.05,.6],[.15,.35],[.55,.3],[.9,.38]],.05),roof=tube(z,y,[[.05,.97],[.6,.99],[.97,.9]],.035),base=tube(z,y,[[.02,.02],[.98,.02]],.03),post=tube(z,y,[[.05,.02],[.05,.98]],.035);return min(seat,roof,base,post)},'Лежак-качалка с навесом сверху.');
A('Кресло-S','m',520,860,640,(x,y,z)=>tube(z,y,[[.92,.03],[.1,.03],[.9,.46],[.18,.46],[.06,.98]],.04),'Консольный стул одной линией.');
A('Скамья-волна','m',1800,450,420,(x,y,z)=>{const s=.8+.2*sin(PI*x*1.6+.6),h=max(y-(s-.3)*pow(sin(PI*z),.45),.1-z,z-.9);return max(y-s,-h)},'Сиденье бежит волной по всей длине.');
A('Скамья-бублик','m',1200,450,1200,(x,y,z)=>hypot(hypot(x,2*z-1)-.68,(y-.5)*.75)-.3,'Круглая скамья вокруг дерева или колонны.');
A('Скамья с полкой для обуви','m',1000,480,380,(x,y,z)=>{const s=.9+.1*sin(x*5),c=max(.13-y,y-.6,.12-z,z-.88);return max(y-s,-c)},'Для прихожей: сверху сиденье, внизу ниша.');
A('Диван-волна','m',2000,820,900,(x,y,z)=>{const back=(.82+.12*sin(x*4))*sm(.3,.12,z),arm=.68*sm(.84,.92,abs(x)),s=max(.48,back,arm),b=min(.16*pow(sin(PI*z),.5),s-.2);return max(y-s,b-y,.02-z,z-.98)},'Спинка-волна и подлокотники.');
A('Кровать с изголовьем-волной','m',1600,1050,2100,(x,y,z)=>{const base=max(y-.3,.02-z,-max(.08-y,y-.22,.1-z,z-.9)),head=max(y-(.78+.2*sin(x*3.2)+.05*sin(x*9)),z-.07),b=max(y-.18*pow(sin(PI*z),.4),.15-z,z-.92);return max(min(base,head),-b,z-.995)},'Основа под матрас и высокое изголовье.');
A('Стол-волна под стекло','m',1200,750,700,(x,y,z)=>{const h=((z-.5)/(.36+.08*sin(3*x)))**2+((y-.42)/(.32+.06*cos(4*x)))**2-1;return max(y-1,-h*.1,.02-z,z-.98)},'Стекло кладётся сверху на рёбра.');
A('Журнальный стол','m',1000,400,600,(x,y,z)=>{const h=((z-.5)/.38)**2+((y-.35+.15*sin(x*5))/.3)**2-1;return max(y-1,-h*.1,.02-z,z-.98)},'Низкий стол, волна в проёме.');
A('Консоль-волна','m',1200,800,350,(x,y,z)=>{const top=max(abs(y-.94)-.06,.02-z,z-.98),leg=max(z-(.45+.3*sin(PI*(y*1.3+x*.6))),.02-z,y-.95);return min(top,leg)},'Узкий столик к стене.');
A('Стойка ресепшн','m',2400,1100,700,(x,y,z)=>{const f=.62+.14*sin(x*4),body=max(z-f,y-.97,.02-z),top=max(abs(y-.98)-.02,z-(f+.08)),cut=max(.45-z,y-.72,.02-y);return max(min(body,top),-cut)},'Изогнутая стойка с полкой для посетителей.');
A('Табурет-песочные часы','m',400,450,400,(x,y,z)=>rev(x,z,.56+.4*(2*y-1)**2),'Табурет-колонна, сужение посередине.');
A('Пуф-подушка','m',600,420,600,(x,y,z)=>pow(pow(abs(x),4)+pow(abs(2*z-1),4)+pow(abs(2*y-1),4),.25)-1,'Мягкий по форме пуф-кубик.');
A('Лежанка для кошки','m',560,260,560,(x,y,z)=>{const o=max(rev(x,z,.98-.1*(1-y)),y-1),i=max(rev(x,z,.72),.28-y);return max(o,-i)},'Круглая чаша-гнездо.');
A('Банкетка-гусеница','m',1400,440,400,(x,y,z)=>{const s=.86+.14*cos(x*9),h=max(y-(.55+.12*cos(x*9))*pow(sin(PI*z),.5),.12-z,z-.88);return max(y-s,-h)},'Сиденье из бугорков.');
/* ---------- фигуры ---------- */
const S=PAT.SIL;
A('Слон','f',260,600,600,sil(S.ELE,1,.3),'Слон в профиль, объёмный.');
A('Воющий волк','f',170,600,600,sil(S.WOLF,1,.2));
A('Кошка','f',180,600,600,sil(S.CAT,1,.18));
A('Олень','f',150,650,650,sil(S.DEER,1,.12));
A('Голова коня','f',200,600,600,sil(S.HORSE,1,.25));
A('Сова','f',300,500,500,sil(S.OWL,1,.3));
A('Дельфин','f',200,400,800,sil(S.DOLPH,1,.18));
A('Птица','f',140,400,600,sil(S.BIRD,1,.12));
const solid=k=>(x,y,z)=>{const M=PAT.MAP[k];if(!M)return 1;const u=(x+1)/2,v=1-y,a=PAT.samp(M,u,v,M.f),b=PAT.samp(M,u,v,M.bk);if(!a||!b)return .3;return max(b.h-z,z-a.h,(.5-a.w)*.2)};
const dimsOf=(k,H)=>{const M=PAT.MAP[k];return M?[Math.round(H*M.W/M.H),H,Math.round(H*M.L/M.H)]:[350,H,200]};
{const[w,h,l]=dimsOf('torso3d',600);A('Женский торс','f',w,h,l,solid('torso3d'),'Торс по настоящей 3D-модели тела, плавный, как на фото с шпильками.')}
{const[w,h,l]=dimsOf('head3d',450);A('Голова девушки','f',w,h,l,solid('head3d'),'Голова с шеей по настоящей 3D-модели, слайс-скульптура.')}
A('Каменная голова — подставка для наушников','f',260,500,400,(x,y,z)=>{const f=PAT.poly(S.MAN),d=f(2*z-1,2*y-1)/2;return max(d,abs(x)-.95)},'Большая голова в профиль, сверху лежат наушники.');
A('Рука','f',160,700,700,sil(S.HAND,1,.12));
A('Спорткар без марки','f',420,280,1000,(x,y,z)=>{const f=PAT.poly(CAR),Z=2*z-1,Y=2*y-1,d=f(Z,Y)/2,w=hypot(Z+.55,(Y+.62)*.36)-.17,w2=hypot(Z-.6,(Y+.62)*.36)-.17;return max(d,abs(x)-(1-.45*sm(-.1,.45,Y)),-w,-w2)},'Обтекаемая машина, марки нет.');
A('Капля-пламя','f',360,800,360,(x,y,z)=>{const a=atan2(2*z-1,x),w=.95*pow(sin(PI*min(1,pow(1-y,.8))),.9)*(1-.7*y);return hypot(x,2*z-1)*(1+.14*sin(a*3+y*9))-w},'Скульптура-завиток.');
A('Маска','f',160,600,500,(x,y,z)=>{const f=PAT.poly(MASK),Z=2*z-1,Y=2*y-1,d=f(Z,Y)/2,e=min(hypot(Z+.3,(Y-.2)*1.6),hypot(Z-.3,(Y-.2)*1.6))-.16;return max(d,abs(x)-.9*sqrt(max(0,min(1,-d/.25))),-e)},'Оригинальная маска с прорезями для глаз.');
A('Сердце','f',300,600,600,(x,y,z)=>{const X=(2*z-1)*1.15,Y=(2*y-1)*1.15+.2,h=(X*X+Y*Y-1)**3-X*X*Y**3;return max(h*.2,abs(x)-.95*sqrt(max(0,min(1,-h*2))))});
A('Шар-волна','f',500,500,500,(x,y,z)=>hypot(x,2*z-1,2*y-1)-1+.05*sin(y*25),'Шар с кольцевыми волнами.');
A('Волна-скульптура','f',300,600,900,(x,y,z)=>{const s=.25+.6*sm(.1,.75,z)*(1-sm(.75,1,z)*.4),c=.3*sm(.6,.85,z);return max(y-s-c*sin(x*3),-y,abs(x)-.9)},'Застывшая волна на подставке.');
/* ---------- своя модель из простых тел (её собирает ИИ) ---------- */
// prim: {W,H,L,s:[{k:'e'|'b'|'c',p:[x,y,z],r:[..],q:[x,y,z],m:'+'|'-',g}]} в мм; x поперёк рёбер от середины, y вверх от пола, z от задней кромки
const fixPrim=o=>{if(!o||typeof o!=='object'||!Array.isArray(o.s))return null;const n=(v,a,b,d)=>isFinite(+v)&&v!=null&&v!==''?max(a,min(b,+v)):d,v3=(a,d)=>Array.isArray(a)?[0,1,2].map(i=>n(a[i],-4000,4000,d)):[d,d,d];const s=o.s.slice(0,60).filter(a=>a&&typeof a==='object').map(a=>{const k=['e','b','c'].includes(a.k)?a.k:'e',r=Array.isArray(a.r)?a.r:[a.r,a.r,a.r],c={k,p:v3(a.p,0),r:[0,1,2].map(i=>n(r[i]??r[0],1,3000,30)),m:a.m==='-'?'-':'+',g:n(a.g,0,300,0)};if(k==='c')c.q=v3(a.q,0);if(k!=='c'&&a.a)c.a=n(a.a,-180,180,0);return c});return s.some(a=>a.m==='+')?{W:n(o.W,60,4000,300),H:n(o.H,60,3000,300),L:n(o.L,60,4000,300),s}:null};
const primF=o=>{const S=o.s.map(a=>{const w=a.a*PI/180||0;return{...a,ca:cos(w),sa:sin(w)}}),one=(a,X,Y,Z)=>{if(a.k==='c'){const ex=a.q[0]-a.p[0],ey=a.q[1]-a.p[1],ez=a.q[2]-a.p[2],k=max(0,min(1,((X-a.p[0])*ex+(Y-a.p[1])*ey+(Z-a.p[2])*ez)/(ex*ex+ey*ey+ez*ez||1)));return hypot(X-a.p[0]-ex*k,Y-a.p[1]-ey*k,Z-a.p[2]-ez*k)-(a.r[0]+(a.r[1]-a.r[0])*k)}let x=X-a.p[0],y0=Y-a.p[1],z0=Z-a.p[2],z=z0*a.ca+y0*a.sa,y=y0*a.ca-z0*a.sa;const[p,q,r]=a.r;if(a.k==='e'){const k0=hypot(x/p,y/q,z/r),k1=hypot(x/p/p,y/q/q,z/r/r);return k1<1e-9?-min(p,q,r):k0*(k0-1)/k1}x=abs(x)-p;y=abs(y)-q;z=abs(z)-r;return hypot(max(x,0),max(y,0),max(z,0))+min(max(x,y,z),0)};
  return(x,y,z)=>{const X=x*o.W/2,Y=y*o.H,Z=z*o.L;let d=1e6;for(const a of S){const v=one(a,X,Y,Z);if(a.m==='-')d=max(d,-v);else if(a.g>0){const h=max(0,min(1,.5+.5*(v-d)/a.g));d=d>1e5?v:v+(d-v)*h-a.g*h*(1-h)}else d=min(d,v)}return max(d,-Y)/o.H}};
L.push({n:'Своя модель',gr:'ai',ai:1,W:300,H:300,L:300,s:'Собрана по вашему описанию.',f:()=>1});
/* ---------- построение ---------- */
function dims(S,k){const v=S.v[k],o=S.ob,big=max(o.W,o.H,o.L),q=k==='big'?1:min(1,v.L/big),W=o.W*q,H=o.H*q,Ln=o.L*q;return{k,q,W,H,L:Ln,D:Ln,A:W,B:H,t:v.t,gap:v.gap,tb:v.tb,cl:v.cl,e:max(.18,min(1.2,H/1000)),hb:0,sd:0,f:0,ts:0,st:0,z0:0,d:k==='a1'?0:v.tool.d,dog:'none',hz:false,raised:false,rod:k==='big'?(o.rod||8)+.5:3.4}}
function sdf(S,d){const T=L[S.ob.t]||L[0],o=S.ob,bu=o.bulge/100*.07,P=(o.pts||[]).map(p=>({y:p.y,z:p.z,a:p.a/100*.16,r2:(p.r/100)**2}));K=d.L/d.H;const F=T.ai&&o.prim?primF(o.prim):T.f;
  return(x,y,z)=>{let v=F(x,y,z)-bu;for(const p of P){const dy=y-p.y,dz=(z-p.z)*K;v-=p.a*exp(-(dy*dy+dz*dz)/p.r2)}return v}}
// изолинии на сетке: возвращает петли [[u=y,v=z],...] в мм
function iso(G,ny,nz,ys,zs){const at=(j,i)=>G[j*nz+i],segs=[],P=new Map();
  const H=(j,i)=>{const k='h'+j+'_'+i;if(!P.has(k)){const a=at(j,i),b=at(j,i+1),t=a/(a-b);P.set(k,[ys[j],zs[i]+(zs[i+1]-zs[i])*t])}return k},Vv=(j,i)=>{const k='v'+j+'_'+i;if(!P.has(k)){const a=at(j,i),b=at(j+1,i),t=a/(a-b);P.set(k,[ys[j]+(ys[j+1]-ys[j])*t,zs[i]])}return k};
  for(let j=0;j<ny-1;j++)for(let i=0;i<nz-1;i++){const c=(at(j,i)<0?1:0)|(at(j,i+1)<0?2:0)|(at(j+1,i+1)<0?4:0)|(at(j+1,i)<0?8:0);if(!c||c===15)continue;const bo=()=>H(j,i),ri=()=>Vv(j,i+1),to=()=>H(j+1,i),le=()=>Vv(j,i),ce=(at(j,i)+at(j,i+1)+at(j+1,i+1)+at(j+1,i))<0;
    switch(c){case 1:case 14:segs.push([le(),bo()]);break;case 2:case 13:segs.push([bo(),ri()]);break;case 3:case 12:segs.push([le(),ri()]);break;case 4:case 11:segs.push([ri(),to()]);break;case 6:case 9:segs.push([bo(),to()]);break;case 7:case 8:segs.push([le(),to()]);break;
      case 5:if(ce)segs.push([le(),to()],[bo(),ri()]);else segs.push([le(),bo()],[to(),ri()]);break;case 10:if(ce)segs.push([le(),bo()],[to(),ri()]);else segs.push([bo(),ri()],[le(),to()]);break}}
  const adj=new Map();segs.forEach(([a,b],s)=>{for(const k of[a,b]){if(!adj.has(k))adj.set(k,[]);adj.get(k).push(s)}});const used=new Uint8Array(segs.length),loops=[];
  for(let s=0;s<segs.length;s++){if(used[s])continue;used[s]=1;const st=segs[s][0];let cur=segs[s][1];const lp=[P.get(st)];for(let g=0;g<200000&&cur!==st;g++){lp.push(P.get(cur));const nx=(adj.get(cur)||[]).find(q=>!used[q]);if(nx==null)break;used[nx]=1;cur=segs[nx][0]===cur?segs[nx][1]:segs[nx][0]}if(lp.length>3)loops.push(lp)}return loops}
const circ=(x,y,r)=>{const p=[];for(let i=0;i<24;i++)p.push([x+r*cos(i*PI/12),y+r*sin(i*PI/12)]);return p};
function topAt(P,u){let t=0;for(const c of P)for(let i=0,j=c.length-1;i<c.length;j=i++){const a=c[j],b=c[i];if((a[0]>u)!==(b[0]>u)){const v=a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]);if(v>t)t=v}}return t}
function build(S,k,fast){const d=dims(S,k),warn=[],{t,W,H}=d,f=sdf(S,d);let n=max(2,Math.floor((W+d.gap)/(t+d.gap)));n=min(n,200);const pitch=n>1?(W-t)/(n-1):0,gap=pitch-t;
  const cs=max(H,d.L)/(fast?64:150),ny=Math.ceil(H/cs)+3,nz=Math.ceil(d.L/cs)+3,ys=Array.from({length:ny},(_,j)=>(j-1)*H/(ny-3)),zs=Array.from({length:nz},(_,i)=>(i-1)*d.L/(nz-3));
  const grids=[],parts=[],islands=[];let vol=0;
  for(let r=0;r<n;r++){const xc=r*pitch+t/2,xn=W>t?(xc-W/2)/(W/2):0,G=new Float32Array(ny*nz);for(let j=0;j<ny;j++)for(let i=0;i<nz;i++){const y=ys[j]/H,z=zs[i]/d.L;G[j*nz+i]=j===0||i===0||j===ny-1||i===nz-1?50:f(xn,max(0,y),z)}grids.push(G);
    let loops=iso(G,ny,nz,ys,zs).map(l=>C.rdpC(l,fast?cs*.12:max(.05,cs*.05)));if(!loops.length){islands.push([]);continue}let U=C.union(loops,true);
    const out=U.filter(p=>C.area(p)>0).sort((a,b)=>C.area(b)-C.area(a)),hol=U.filter(p=>C.area(p)<0),isl=[];
    for(const o of out){if(C.area(o)<max(40,(cs*2)**2))continue;isl.push({P:[o,...hol.filter(h=>C.inside(h[0],[o]))],r,rods:0})}islands.push(isl)}
  // стержни: точки, где ребро широкое, держат подряд идущие рёбра
  const rr=d.rod/2,mg=rr+max(5,rr*1.6),ero=Math.ceil(mg/cs),step=max(1,Math.round(max(12,rr*3)/cs)),rods=[];
  const inside=(r,j,i)=>{const G=grids[r];for(let a=-ero;a<=ero;a+=max(1,ero>>1))for(let b=-ero;b<=ero;b+=max(1,ero>>1)){const q=j+a,p=i+b;if(q<1||p<1||q>=ny-1||p>=nz-1||G[q*nz+p]>=0)return false}return true};
  const own=(r,y,z)=>islands[r].findIndex(s=>C.inside([y,z],s.P));
  const cand=[];for(let j=1;j<ny-1;j+=step)for(let i=1;i<nz-1;i+=step){let a=-1;for(let r=0;r<=n;r++){const ok=r<n&&inside(r,j,i);if(ok&&a<0)a=r;if(!ok&&a>=0){if(r-a>=min(2,n))cand.push({j,i,a,b:r-1});a=-1}}}
  const need=new Map();islands.forEach((l,r)=>l.forEach((s,q)=>need.set(r+'_'+q,2)));const sep=max(rr*8,min(H,d.L)*.18);
  for(let g=0;g<60&&cand.length;g++){let best=null,bs=0;for(const c of cand){const y=ys[c.j],z=zs[c.i];if(rods.some(o=>o.a<=c.b&&c.a<=o.b&&hypot(o.y-y,o.z-z)<sep))continue;let s=0;for(let r=c.a;r<=c.b;r++){const q=own(r,y,z);if(q>=0&&need.get(r+'_'+q)>0)s+=need.get(r+'_'+q)}s+=(c.b-c.a)*.01;if(s>bs){bs=s;best=c}}if(!best||bs<1)break;const y=ys[best.j],z=zs[best.i];rods.push({y,z,a:best.a,b:best.b});for(let r=best.a;r<=best.b;r++){const q=own(r,y,z);if(q>=0)need.set(r+'_'+q,need.get(r+'_'+q)-1)}}
  let loose=0;need.forEach(v=>{if(v>=2)loose++});
  islands.forEach((l,r)=>l.forEach((s,q)=>{let P=s.P;const hs=rods.filter(o=>o.a<=r&&r<=o.b&&C.inside([o.y,o.z],[P[0]])).map(o=>circ(o.y,o.z,rr+d.cl*.5));if(hs.length&&!fast)P=C.diff(P,hs);if(!P.length)return;let m0=0;P.forEach((p,i)=>{if(C.area(p)>C.area(P[m0]))m0=i});P=[P[m0],...P.filter((p,i)=>i!==m0&&C.area(p)<-.3)];vol+=C.area(P[0])*t;
    parts.push({kind:'rib',no:r+1,name:'Ребро '+(r+1)+(l.length>1?'абвгдеж'[q]||'':''),t,polys:P,zf:u=>topAt(P,u),e:[0,H],M:[0,1,0,0, 0,0,1,0, 1,0,0,0, r*pitch,0,0,1],col:S.two&&r%2?1:0,i:r})}));
  if(!parts.length)warn.push('Модель получилась пустой: увеличьте выпуклость или размер.');
  if(loose)warn.push(`Отдельных кусочков рёбер без стержня: ${loose}. Добавьте выпуклость или сделайте модель толще.`);
  if(gap<(k==='a1'?1.6:3))warn.push('Просвет между рёбрами меньше 3 мм: втулки будут слишком короткими.');
  const holes=[],rl=rods.map(o=>({...o,x0:o.a*pitch-2*t,x1:o.b*pitch+3*t,len:(o.b-o.a)*pitch+t+4*t}));
  return{obj:true,d,n,pitch,gap,parts,bands:[],holes,rods:rl,warn,x0:0,LA:W,W,H,area:vol/t,Z:null}}
return{L,dims,build,sdf,fixPrim,AI:L.length-1}})();
OBJ.thumb=(c,i)=>{const T=OBJ.L[i],x=c.getContext('2d'),w=c.width,h=c.height,s=Math.min(w/T.L,h/T.H)*.9,ox=(w-T.L*s)/2,oy=(h-T.H*s)/2,D=x.createImageData(w,h),S0={ob:{t:i,bulge:0,pts:[]}},f=OBJ.sdf(S0,{L:T.L,H:T.H});
  for(let py=0;py<h;py++)for(let px=0;px<w;px++){const z=(px-ox)/(T.L*s),y=1-(py-oy)/(T.H*s);if(z<0||z>1||y<0||y>1)continue;let v=1e9;for(const q of[-.85,-.4,0,.4,.85])v=Math.min(v,f(q,y,z));if(v<0){const k=(py*w+px)*4,sh=Math.max(0,Math.min(1,-v*6));D.data[k]=180+60*sh;D.data[k+1]=130+50*sh;D.data[k+2]=80+30*sh;D.data[k+3]=255}}x.putImageData(D,0,0)};
