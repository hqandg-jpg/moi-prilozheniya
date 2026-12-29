// РеброКит — модель: поле высот → рёбра → крепление → деление → раскладка. Всё в мм.
// Мир: X вправо, Y вверх, Z от стены. Ребро в своей плоскости: u вдоль ребра, v от стены.
'use strict';
const M=(()=>{
const C=CORE,cl01=t=>t<0?0:t>1?1:t;
const MOUNT={comb:{n:'Гребёнка',s:'Две планки с пазами. Рёбра надвигаются до упора.'},hook:{n:'Гребёнка с замком',s:'Ребро заводится и опускается: крючок держит сам.'},panel:{n:'Задний щит',s:'Шипы рёбер входят в пазы щита.'},lock:{n:'Щит с замком',s:'Шип с крючком проходит щит и садится вниз. Пазов не видно.'}};
const SHAPE={rect:'Прямоугольник',round:'Круг, овал',arch:'Арка',hex:'Шестигранник',wave:'Волнистый край',steps:'Ступени'};
const DOG={none:'Без выборки',diag:'По диагонали',side:'Вбок',up:'Вдоль паза'};
// размеры варианта: большой / FoxAlien / печать A1
function dims(S,k){const v=S.v[k],big=Math.max(S.W,S.H),q=k==='big'?1:Math.min(1,v.L/big),W=S.W*q,H=S.H*q,hz=S.orient==='h'&&(S.mount==='comb'||S.mount==='panel');
  const A=hz?H:W,B=hz?W:H; // A поперёк рёбер, B вдоль ребра
  const t=v.t,tb=v.tb,e=Math.max(.18,Math.min(1.2,B/1000)),hb=Math.max(S.mount==='hook'?18:14,Math.round((S.mount==='hook'?78:60)*e));
  const st={comb:tb,hook:2*tb,panel:tb,lock:2*tb}[S.mount],need=st+Math.max(4,10*e);
  const D=Math.max(S.D*q,need+Math.max(8,S.D*q*.4)),z0=Math.min(D-3,Math.max(S.z0*q,need));
  return{k,q,W,H,A,B,hz,t,gap:v.gap,tb,cl:v.cl,e,hb,sd:S.mount==='hook'?hb*.28:hb*.2,f:Math.max(4,hb*.22),ts:tb,st,D,z0,d:k==='a1'?0:v.tool.d,dog:k==='a1'?'none':S.dog,raised:z0>S.z0*q+.5||D>S.D*q+.5}}
function extent(S,d,a){const A=d.A,B=d.B,x=(a-A/2)/(A/2);let lo=0,hi=B;const s=S.shape;
  if(s==='round'){const h=B/2*Math.sqrt(Math.max(0,1-x*x));lo=B/2-h;hi=B/2+h}
  else if(s==='arch'){const R=Math.min(A/2,B*.7);hi=B-R+R*Math.sqrt(Math.max(0,1-x*x))}
  else if(s==='hex'){const h=Math.abs(x)<.5?0:(Math.abs(x)-.5)*B/2*.98;lo=h;hi=B-h}
  else if(s==='wave'){lo=B*.06*(1+Math.sin(x*4+1));hi=B-B*.06*(1+Math.sin(x*3.3-.6))}
  else if(s==='steps'){const j=Math.min(4,Math.floor((x+1)*2.5));lo=B*[.12,.04,.1,0,.08][j];hi=B-B*[.1,0,.08,.03,.13][j]}
  return[lo,hi]}
/* ---------- поле высот ---------- */
let imgC={};
function decode(s){const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
function dt(m,w,h){const I=1e9,d=new Float32Array(w*h);for(let i=0;i<w*h;i++)d[i]=m[i]?I:0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!d[i])continue;let v=Math.min(x,y,w-1-x,h-1-y)+1;if(x)v=Math.min(v,d[i-1]+1);if(y)v=Math.min(v,d[i-w]+1);if(x&&y)v=Math.min(v,d[i-w-1]+1.414);if(y&&x<w-1)v=Math.min(v,d[i-w+1]+1.414);d[i]=v}for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;let v=d[i];if(!v)continue;if(x<w-1)v=Math.min(v,d[i+1]+1);if(y<h-1)v=Math.min(v,d[i+w]+1);if(x<w-1&&y<h-1)v=Math.min(v,d[i+w+1]+1.414);if(x&&y<h-1)v=Math.min(v,d[i+w-1]+1.414);d[i]=v}return d}
function blur(a,w,h,R){R=Math.round(R);if(R<1)return a;for(let p=0;p<2;p++)for(const[nx,ny,sx,sy]of[[w,h,1,w],[h,w,w,1]]){const o=new Float32Array(w*h);for(let j=0;j<ny;j++){let s=0;const g=i=>a[Math.max(0,Math.min(nx-1,i))*sx+j*sy];for(let i=-R;i<=R;i++)s+=g(i);for(let i=0;i<nx;i++){o[i*sx+j*sy]=s/(2*R+1);s+=g(i+R+1)-g(i-R)}}a=o}return a}
function image(I){const key=[I.mode,I.inv,I.bl,I.th,I.puff,I.id].join();if(imgC.key===key)return imgC;const raw=imgC.id===I.id?imgC.raw:decode(I.data),{w,h}=I;let a=new Float32Array(w*h);
  const inv=!!I.inv;if(I.mode==='depth'){for(let i=0;i<w*h;i++)a[i]=(inv?255-raw[i]:raw[i])/255;a=blur(a,w,h,I.bl);const s=Float32Array.from(a).sort(),lo=s[Math.floor(s.length*.01)],hi=s[Math.floor(s.length*.99)]||1;for(let i=0;i<a.length;i++)a[i]=cl01((a[i]-lo)/Math.max(.02,hi-lo))}
  else{const th=I.th*2.55,m=new Uint8Array(w*h);for(let i=0;i<w*h;i++)m[i]=(raw[i]<th)!==inv?1:0;const d=dt(m,w,h);let mx=1;for(const v of d)if(v>mx)mx=v;const R=Math.max(1.5,mx*Math.max(.05,I.puff/100));
    if(I.mode==='shape')for(let i=0;i<a.length;i++){const q=Math.min(1,d[i]/R);a[i]=d[i]?.35+.65*Math.sqrt(1-(1-q)*(1-q)):0}else for(let i=0;i<a.length;i++)a[i]=m[i];
    a=blur(a,w,h,I.mode==='shape'?Math.max(1,I.bl/3):Math.max(1,I.bl))}
  return imgC={key,id:I.id,raw,a,w,h}}
function sampleImg(G,x,y){const u=x*G.w-.5,v=y*G.h-.5;if(u<-.5||v<-.5||u>G.w-.5||v>G.h-.5)return null;const i=Math.max(0,Math.min(G.w-2,Math.floor(u))),j=Math.max(0,Math.min(G.h-2,Math.floor(v))),a=cl01(u-i),b=cl01(v-j),q=j*G.w+i;return(G.a[q]*(1-a)+G.a[q+1]*a)*(1-b)+(G.a[q+G.w]*(1-a)+G.a[q+G.w+1]*a)*b}
// f(x,y) в координатах узора с учётом настроек
function surface(S){const P=PAT.L[S.pat]||PAT.L[0],m=S.mod,a=m.rot*Math.PI/180,c=Math.cos(a),s=Math.sin(a),z=100/m.zoom,wob=m.wob/100;
  return(x,y)=>{if(m.mir)x=-x;let u=(x*c+y*s)*z-m.dx/50,v=(-x*s+y*c)*z-m.dy/50;if(wob){const p=u+wob*.6*PAT.n(u*1.1,v*1.1,m.seed),q=v+wob*.6*PAT.n(u*1.1+7,v*1.1,m.seed+3);u=p;v=q}return P.f(u,v)}}
function field(S,d,as,bs){ // матрица высот [ребро][точка], 0..1
  const f=surface(S),n=as.length,K=bs.length,hu=Math.min(S.W,S.H)/2/1,ax=S.W/2/hu,ay=S.H/2/hu,Z=as.map(()=>new Float32Array(K));
  const G=S.img&&S.src==='own'?image(S.img):null,Q=G?{r:G.w/G.h,R:S.W/S.H}:null;let kx=1,ky=1;if(G){const fit=S.img.fit;if(fit==='cover'){if(Q.r>Q.R)kx=Q.R/Q.r;else ky=Q.r/Q.R}else if(fit==='contain'){if(Q.r>Q.R)ky=Q.r/Q.R;else kx=Q.R/Q.r}const zz=100/(S.img.zoom||100);kx*=zz;ky*=zz}
  const bg=G?S.img.bg/100:1;let lo=1/0,hi=-1/0;
  if(!G||bg>0){for(let i=0;i<n;i++)for(let k=0;k<K;k++){const nx=d.hz?bs[k]/d.B:as[i]/d.A,ny=d.hz?1-as[i]/d.A:bs[k]/d.B,v=f((nx*2-1)*ax,(ny*2-1)*ay);Z[i][k]=v;if(v<lo)lo=v;if(v>hi)hi=v}}else{lo=0;hi=1}
  const sp=hi-lo||1;let l2=1/0,h2=-1/0;
  const da=n>1?Math.abs(as[1]-as[0]):1,db=bs[1]-bs[0],sm=S.mod.smooth/100*.06*Math.min(d.A,d.B);
  for(let i=0;i<n;i++)for(let k=0;k<K;k++)Z[i][k]=(Z[i][k]-lo)/sp;
  if(G){const amp=S.img.amp/100;for(let i=0;i<n;i++)for(let k=0;k<K;k++){const nx=d.hz?bs[k]/d.B:as[i]/d.A,ny=d.hz?1-as[i]/d.A:bs[k]/d.B;const q=sampleImg(G,(nx-.5)*kx+.5+(S.img.dx||0)/200,.5-(ny-.5)*ky+(S.img.dy||0)/200)||0;Z[i][k]=S.img.mode==='depth'?q*amp+Z[i][k]*bg*.6:Math.max(q*amp,0)+Z[i][k]*bg*.5*(1-.7*q)}}
  if(sm>db*.6){const R=Math.round(sm/db);for(let p=0;p<2;p++)for(let i=0;i<n;i++){const a=Z[i],o=new Float32Array(K);let s=0;const g=k=>a[k<0?0:k>=K?K-1:k];for(let k=-R;k<=R;k++)s+=g(k);for(let k=0;k<K;k++){o[k]=s/(2*R+1);s+=g(k+R+1)-g(k-R)}Z[i]=o}}
  if(sm>da*.6){const R=Math.round(sm/da);for(let p=0;p<2;p++)for(let k=0;k<K;k++){const a=Z.map(z=>z[k]);for(let i=0;i<n;i++){let s=0;for(let j=-R;j<=R;j++)s+=a[Math.max(0,Math.min(n-1,i+j))];Z[i][k]=s/(2*R+1)}}}
  for(const z of Z)for(const v of z){if(v<l2)l2=v;if(v>h2)h2=v}
  const PT=(S.pts||[]).map(p=>({x:p.x,y:p.y,a:p.a/100,r2:(p.r/100*2)**2})),hu2=Math.min(d.A,d.B)/2,q2=h2-l2||1,pw=Math.pow(2,-S.mod.con/50),ed=S.mod.edge/100*.35;
  for(let i=0;i<n;i++){const [e0,e1]=ed?extent(S,d,as[i]):[0,1];for(let k=0;k<K;k++){let v=Math.pow(cl01((Z[i][k]-l2)/q2),pw);if(S.mod.inv)v=1-v;if(PT.length){const X=(d.hz?bs[k]/d.B:as[i]/d.A),Y=(d.hz?1-as[i]/d.A:bs[k]/d.B);for(const p of PT){const dx=(X-p.x)*(d.hz?d.B:d.A)/hu2,dy=(Y-p.y)*(d.hz?d.A:d.B)/hu2;v+=p.a*Math.exp(-(dx*dx+dy*dy)/p.r2)}v=cl01(v)}if(ed){const w=ed*Math.min(d.A,d.B),m=Math.min(as[i]-as[0],as[n-1]-as[i],bs[k]-e0,e1-bs[k])/w;v*=cl01(m)*(2-cl01(m))}Z[i][k]=v}}
  return Z}
/* ---------- выборки под фрезу ---------- */
const circ=(x,y,r)=>{const p=[];for(let i=0;i<20;i++)p.push([x+r*Math.cos(i*Math.PI/10),y+r*Math.sin(i*Math.PI/10)]);return p};
// c=[u,v,su,sv]: угол и направление внутрь выреза. ax: вдоль какой оси идёт паз ('u'|'v')
function bones(cs,d,ax){if(d.dog==='none'||!d.d)return[];const r=d.d/2+.05;return cs.map(([u,v,a,b])=>d.dog==='diag'?circ(u+a*r*.7071,v+b*r*.7071,r):(d.dog==='side')===(ax==='u')?circ(u+a*r,v,r):circ(u,v+b*r,r))}
const rect=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]];
/* ---------- сборка модели ---------- */
function build(S,k,fast){if(S.type==='con')return CON.build(S,k,fast);if(S.type==='obj')return OBJ.build(S,k,fast);const d=dims(S,k),warn=[],{t,tb,A,B,cl}=d;let n=Math.max(3,Math.floor((A+d.gap)/(t+d.gap)));n=Math.min(n,260);const pitch=(A-t)/(n-1),gap=pitch-t;
  let as=Array.from({length:n},(_,i)=>i*pitch+t/2);
  // где идут опорные пояса
  const sh=S.shape,fr=sh==='round'||sh==='hex'?[.4,.6]:sh==='arch'?[.18,.52]:B>1400*Math.max(.3,d.q)&&d.q>.6?(sh==='rect'?[.12,.5,.88]:[.21,.5,.79]):sh==='rect'?[.2,.8]:[.24,.76],half=S.mount==='lock'||S.mount==='panel'?d.hb*.55+d.f:d.hb*.6+d.f,bands=fr.map(q=>q*B);
  const ok=as.map(a=>{const[e0,e1]=extent(S,d,a);return e0<=bands[0]-half-d.f&&e1>=bands[bands.length-1]+half+d.f});
  let i0=ok.indexOf(true),i1=ok.lastIndexOf(true);if(i0<0){i0=0;i1=n-1}as=as.slice(i0,i1+1);n=as.length;const x0=as[0]-t/2,LA=as[n-1]+t/2-x0;
  const K=Math.min(fast?160:440,Math.max(80,Math.round(B/(fast?6:Math.max(.6,B/440)))))+1,bs=Array.from({length:K},(_,i)=>i/(K-1)*B),Z=field(S,d,as,bs);
  const parts=[],hb=d.hb,zb=S.mount==='panel'?tb:S.mount==='lock'?d.ts+tb:0;
  // вырезы / шипы, одинаковые для всех рёбер
  const cut=[],add=[],bn=[];
  for(const y of bands){
    if(S.mount==='comb'){const h=hb/2-d.sd+cl,z=tb+cl;cut.push(rect(y-h,-1,y+h,z));bn.push([y-h,z,1,-1],[y+h,z,-1,-1])}
    if(S.mount==='hook'){const yT=y+hb/2,yS=yT-d.sd,yA=yS-d.f,y0=y-hb/2-d.f-1.5,z=2*tb+cl;cut.push(rect(y0,-1,yA-cl,z),rect(yA-cl-.01,tb-cl,yS+cl,z));bn.push([y0,z,1,-1],[yS+cl,z,-1,-1],[yS+cl,tb-cl,-1,1])}
    if(S.mount==='panel'){add.push(rect(y-hb/2,0,y+hb/2,zb+.01));bn.push([y-hb/2,zb,-1,-1],[y+hb/2,zb,1,-1])}
    if(S.mount==='lock'){const a=y-hb/2,b=y+hb/2;add.push(rect(a+d.f,d.ts-cl-.01,b,zb+.01),rect(a,0,b,d.ts-cl));bn.push([a+d.f,zb,-1,-1],[b,zb,1,-1],[a+d.f,d.ts-cl,-1,1])}
  }
  const bones1=fast?[]:bones(bn,d,'v');let zMin=1e9,vol=0;
  for(let i=0;i<n;i++){const[e0,e1]=extent(S,d,as[i]),z=q=>{const f=q/B*(K-1),j=Math.max(0,Math.min(K-2,Math.floor(f)));return d.z0+(d.D-d.z0)*(Z[i][j]+(Z[i][j+1]-Z[i][j])*(f-j))};
    let fr=[[e0,z(e0)]];for(let j=0;j<K;j++)if(bs[j]>e0+.2&&bs[j]<e1-.2)fr.push([bs[j],d.z0+(d.D-d.z0)*Z[i][j]]);fr.push([e1,z(e1)]);fr=C.rdp(fr,fast?.25:Math.max(.02,.05*d.q));
    let P=[[[e0,zb],[e1,zb],...fr.slice().reverse()]];if(add.length)P=C.union(P.concat(add));if(cut.length||bones1.length)P=C.diff(P,cut.concat(bones1));
    P=big(P);const Lm=C.area(P[0]);vol+=Lm*t;
    parts.push({kind:'rib',no:i+1,name:'Ребро '+(i+1),t,polys:P,zf:z,e:[e0,e1],M:[0,1,0,0, 0,0,1,0, 1,0,0,0, x0+i*pitch,0,0,1],col:S.two&&i%2?1:0,i})}
  // пазы на планках и щитах
  const sx=i=>[i===0?-2:i*pitch-cl,i===n-1?LA+2:i*pitch+t+cl],mids=[];for(let i=0;i<n-1;i++)mids.push(i*pitch+t+gap/2);
  const sc=Math.max(k==='big'?5:3.2,d.d?d.d+.02:0),screws=(max,off=0)=>{const m=Math.max(2,Math.ceil(LA/max)+1),r=[];for(let j=0;j<m;j++){const x=(j/(m-1)*.9+.05)*LA,q=Math.max(0,Math.min(mids.length-1,mids.reduce((b,v,i)=>Math.abs(v-x)<Math.abs(mids[b]-x)?i:b,0)+off));if(!r.includes(mids[q]))r.push(mids[q])}return r},holes=[];
  const slotB=(y0,y1,corn)=>{const cu=[],cs=[];for(let i=0;i<n;i++){const[a,b]=sx(i);cu.push(rect(a,y0,b,y1));for(const[q,s]of corn){if(i)cs.push([a,q,1,s]);if(i<n-1)cs.push([b,q,-1,s])}}return cu.concat(fast?[]:bones(cs,d,'v'))};
  const flat=(kind,name,no,polys,z,th,extra={})=>parts.push({kind,name,no,t:th,polys,M:[1,0,0,0,0,1,0,0,0,0,1,0,x0,0,z,1],col:2,...extra});
  const drill=(x,y,z)=>{holes.push([x0+x,y,z]);return circ(x,y,sc/2)};
  bands.forEach((y,b)=>{const nm=bands.length>2?['нижняя','средняя','верхняя'][b]:['нижняя','верхняя'][b],a=y-hb/2,c=y+hb/2;
    if(S.mount==='comb'){let P=C.diff([rect(0,a,LA,c)],slotB(a-2,a+d.sd,[[a+d.sd,-1]]).concat(slotB(c-d.sd,c+2,[[c-d.sd,1]])));P=C.diff(P,screws(S.scr).map(x=>drill(x,y,0)));flat('beam','Гребёнка '+nm,b+1,big(P),0,tb,{band:b})}
    if(S.mount==='hook'){const s0=c-d.sd;let P=C.diff([rect(0,a,LA,c)],slotB(s0,c+2,[[s0,1]]));const h2=screws(S.scr,1);P=C.diff(P,h2.map(x=>circ(x,(a+s0-d.f)/2,sc/2)));flat('beam','Гребёнка '+nm,b+1,big(P),tb,tb,{band:b});
      const top=s0-d.f-cl;P=C.diff([rect(0,a,LA,top)],screws(S.scr).map(x=>drill(x,(a+top)/2,0)));flat('rail','Планка стеновая '+nm,b+1,big(P),0,tb,{band:b})}});
  if(S.mount==='panel'||S.mount==='lock'){const inn=sh==='rect'?0:Math.max(1,4*d.q),lo=[],hi=[];for(let i=0;i<n;i++){const[e0,e1]=extent(S,d,as[i]);for(const x of i===0?[0,t]:i===n-1?[LA-t,LA]:[i*pitch+t/2]){lo.push([x,e0+inn]);hi.push([x,e1-inn])}}
    let P=[C.rdpC(lo.concat(hi.reverse()),.05)];const L=S.mount==='lock';let sl=[];for(const y of bands){const a=y-hb/2+(L?d.f:0)-cl,c=y+hb/2+(L?d.f:0)+cl;sl=sl.concat(slotB(a,c,[[a,1],[c,-1]]))}
    P=C.diff(P,sl);const z=L?d.ts:0,ys=[];const ext=y=>{const r=[];for(let i=0;i<n;i++){const[e0,e1]=extent(S,d,as[i]);if(y>e0+inn+3&&y<e1-inn-3)r.push(i)}return r.length?[r[0]*pitch,r[r.length-1]*pitch+t]:null};
    const bw=Math.max(10,hb*.7),up=bands[bands.length-1]+hb/2+2*d.f+4*d.e,dn=bands[0]-hb/2-4*d.e;
    const cand=[[dn-bw,dn],[up,up+bw]];if(bands[bands.length-1]-bands[0]>420*Math.max(.35,d.q)||L){const m=(bands[0]+bands[1])/2;cand.splice(1,0,[m-bw/2,m+bw/2])}
    const sq=[];cand.forEach(([a,b],i)=>{const y=(a+b)/2,X=ext(a),Y=ext(b);if(!X||!Y||a<inn+1||b>B-inn-1){warn.push('Для одной из реек щита не хватило места: увеличьте высоту');return}const l=Math.max(X[0],Y[0])+(inn?4:0),r=Math.min(X[1],Y[1])-(inn?4:0);const xs=screws(S.scr).filter(x=>x>l+6&&x<r-6);if(L){const x2=screws(S.scr,1).filter(x=>x>l+6&&x<r-6);sq.push(...x2.map(x=>circ(x,y,sc/2)));xs.forEach(x=>holes.push([x0+x,y,0]));flat('batten','Рейка '+['нижняя','средняя','верхняя'][cand.length===2&&i?2:i],i+1,big(C.diff([rect(l,a,r,b)],xs.map(x=>circ(x,y,sc/2)))),0,d.ts)}else sq.push(...xs.map(x=>drill(x,y,0)))});
    P=C.diff(P,sq);flat('panel','Щит',1,P.length?big(P):P,z,tb)}
  // повернуть всё для горизонтальных рёбер: a → вниз, b → вправо
  if(d.hz){const R=m=>{const r=m.slice();for(const c of[0,4,8]){r[c]=m[c+1];r[c+1]=-m[c]}r[12]=m[13];r[13]=A-m[12];return r};parts.forEach(p=>p.M=R(p.M));holes.forEach(h=>{const x=h[0];h[0]=h[1];h[1]=A-x})}
  // предупреждения
  if(d.d&&d.d>t+2*cl+.01)warn.push(`Фреза ${fmt(d.d)} мм не входит в паз ${fmt(t+2*cl)} мм. Поставьте фрезу не толще фанеры.`);
  if(S.mount==='hook'&&d.d>tb)warn.push('Для замка фреза должна быть не толще планки.');
  if(gap<(k==='a1'?1.6:3))warn.push(`Между рёбрами всего ${fmt(gap)} мм: зубья гребёнки будут хрупкими. Увеличьте просвет.`);
  if(n>=260)warn.push('Показано не больше 260 рёбер.');
  if(LA<A*.93)warn.push('Крайние рёбра короче крепления, поэтому край формы слегка срезан.');
  return{d,n,pitch,gap,parts,bands,holes,warn,x0,LA,W:d.hz?B:LA,H:d.hz?LA:B,area:vol/t,Z}}
// главный контур + дырки (мелкие осколки отбрасываем)
function big(P){if(P.length<2)return P;let m=0;P.forEach((p,i)=>{if(C.area(p)>C.area(P[m]))m=i});const o=P[m];return[o,...P.filter((p,i)=>i!==m&&C.area(p)<-.3)]}
const fmt=v=>String(+(+v).toFixed(2)).replace('.',',');
/* ---------- деление длинных деталей ---------- */
function split(m,S,k){const v=S.v[k],d=m.d,mg=v.mg,Lx=Math.max(v.sw,v.sh)-2*mg-.5,Ly=Math.min(v.sw,v.sh)-2*mg-.5,out=[];let cuts=0;const rc=Math.max(.6,(d.d||1.2)/2+.1);
  for(const p of m.parts){if(p.kind==='con'){const q=CON.split(p,m,S,k);cuts+=q.length-1;out.push(...q);continue}const b=C.bbox(p.polys),L=b[2]-b[0],h=b[3]-b[1];
    if(p.kind==='panel'){const o=[[Lx,Ly],[Ly,Lx]].map(([x,y])=>[Math.ceil(L/x),Math.ceil(h/y),x,y]).sort((a,b)=>a[0]*a[1]-b[0]*b[1])[0];if(o[0]*o[1]===1){out.push(p);continue}
      const xs=[b[0]-1],ys=[b[1]-1];while(b[2]-xs[xs.length-1]>o[2]){const lim=xs[xs.length-1]+Math.min(o[2]-1,L/Math.max(1,o[0])+m.pitch);let q=0;for(let i=0;i<m.n-1;i++){const c=i*m.pitch+d.t+m.gap/2;if(c<lim)q=c}if(q<=xs[xs.length-1]+5)break;xs.push(q)}xs.push(b[2]+1);
      const ban=m.bands.map(y=>[y-d.hb/2-d.f*2-4,y+d.hb/2+d.f*3+4]);while(b[3]-ys[ys.length-1]>o[3]){let q=ys[ys.length-1]+Math.min(o[3]-1,h/o[1]+5);for(const[a,c]of ban)if(q>a&&q<c)q=a;if(q<=ys[ys.length-1]+5)break;ys.push(q)}ys.push(b[3]+1);let j=0;
      for(let a=0;a<xs.length-1;a++)for(let c=0;c<ys.length-1;c++){const P=C.inter(p.polys,[rect(xs[a],ys[c],xs[a+1],ys[c+1])]);if(P.length){j++;cuts++;out.push({...p,polys:P.length>1?big(P):P,name:`${p.name}, часть ${j}`,pc:j,of:p})}}continue}
    if(L<=Lx){out.push(p);continue}
    const nS=Math.ceil(L/(Lx*.9)),seams=[],ban=p.kind==='rib'?m.bands.map(y=>[y-d.hb/2-d.f*2-rc*3,y+d.hb/2+d.f*2+rc*3]):[];let s=b[0];const stag=p.kind==='rib'?(p.i&1?.055:-.055)*Lx:p.kind==='rail'?.06*Lx:-.02*Lx;
    const dep=u=>p.kind==='rib'?p.zf(u):h;
    for(let g=1;g<30&&b[2]-s>Lx-5.7*rc;g++){const max=s+Lx-5.7*rc,want=Math.min(max,b[0]+L*g/nS+stag);let best=null,bs=1e9;for(let q=0;q<140;q++){let u=s+Lx*.25+(max-s-Lx*.25)*q/139;if(p.kind!=='rib'){const f=(u-d.t-m.gap/2)/m.pitch;u=Math.round(f)*m.pitch+d.t+m.gap/2;if(u>max||u<s+5)continue}if(ban.some(([a,c])=>u>a&&u<c))continue;const dd=Math.min(dep(u-3*rc),dep(u),dep(u+3*rc))-(p.kind==='rib'?m.d.st&&(S.mount==='panel'||S.mount==='lock')?m.d.st:0:0);const cost=Math.abs(u-want)+(dd<4*rc+5?400:0)+(b[2]-u<20?600:0);if(cost<bs){bs=cost;best=u}}
      if(best==null)best=max;if(best<=s+2)break;seams.push(best);s=best}
    let rest=p.polys,z0=p.kind==='rib'&&(S.mount==='panel'||S.mount==='lock')?m.d.st:p.kind==='rib'?0:b[1],j=0;
    for(const u of seams){const top=p.kind==='rib'?Math.min(dep(u-2*rc),dep(u),dep(u+2*rc)):b[3],mid=p.kind==='beam'&&S.mount==='hook'?z0+(top-z0-m.d.sd)/2:(z0+top)/2,av=(p.kind==='beam'?(S.mount==='hook'?h-m.d.sd:h-2*m.d.sd):top-z0),R=Math.max(rc+.15,Math.min(av*.2,2.6*rc));let U=[rect(u,b[1]-9,b[2]+99,b[3]+99)];
      if(av>=2*R+3){U=C.union(U.concat([rect(u-R*.8,mid-R*.62,u+1,mid+R*.62),circ(u-R*1.05,mid,R)]));U=C.offset(C.offset(U,rc),-rc)}
      const lower=C.diff(rest,C.offset(U,Math.max(.03,d.cl*.6)));rest=C.inter(rest,U);j++;cuts++;out.push({...p,polys:big(lower),name:`${p.name}.${j}`,pc:j,of:p})}
    out.push({...p,polys:big(rest),name:`${p.name}.${j+1}`,pc:j+1,of:p})}
  return{parts:out,cuts}}
/* ---------- номера ---------- */
function label(p,size,m){if(!(size>1)||p.same)return;const st=m.d.st,s0=p.pc&&p.kind!=='panel'?p.no+'.'+p.pc:String(p.no),txt=p.kind==='con'?p.lb||s0:p.kind==='rib'?s0:{beam:'Г',rail:'П',panel:'Щ',batten:'Р'}[p.kind]+(p.kind==='panel'&&p.pc?p.pc:s0),b=C.bbox(p.polys);
  for(let z=size;z>=Math.max(2.2,size*.4);z*=.8){const g=C.strokeText(txt,z,{}),q=C.bbox(g.paths.map(a=>a.p)),w=q[2]-q[0],h=q[3]-q[1],pad=z*.22;
    for(let i=0;i<60;i++){const u=b[0]+w/2+pad+(b[2]-b[0]-w-2*pad)*((i*.618+.07)%1);for(const v of p.kind==='rib'?[st+h/2+pad+1,(b[1]+b[3])/2]:[(b[1]+b[3])/2,b[1]+(b[3]-b[1])*.3]){const c=[[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]].map(([x,y])=>[u+x*(w/2+pad),v+y*(h/2+pad)]);if(c.every(a=>C.inside(a,p.polys))&&!p.polys.some(P=>P.some(a=>Math.abs(a[0]-u)<w/2+pad&&Math.abs(a[1]-v)<h/2+pad))){const ox=(q[0]+q[2])/2,oy=(q[1]+q[3])/2;p.txt=g.paths.map(a=>({c:a.c,p:a.p.map(e=>[e[0]-ox+u,e[1]-oy+v])}));p.txtS=z;return}}}}}
/* ---------- раскладка по листам ---------- */
function nest(parts,v,g){let best=null;let it=0;for(const o of[[3.9,9,1],[3.9,9],[2,16,1],[7,16,1],[7,16],[3.9,40,1],[1,9],[12,60,1]]){const r=nest1(parts,v,g,o),q=r.sheets.length+(r.sheets.length?r.sheets[r.sheets.length-1].top/1e4:0)+r.bad.length*50;if(!best||q<best.q)best={...r,q};if(r.sheets.length<=1||(parts.length>120&&it++))break}return best}
function nest1(parts,v,g,[ww,look,tn]){const SX=Math.max(v.sw,v.sh),SY=Math.min(v.sw,v.sh),mg=v.mg,W=SX-2*mg,H=SY-2*mg,bin=Math.max(.5,W/900),N=Math.ceil(W/bin),gb=Math.ceil(g/bin);
  const prof=p=>{const b=C.bbox(p.polys);let P=p.polys,tr=[1,0,0,1],w=b[2]-b[0],h=b[3]-b[1];const R=[];
    for(const a of p.kind==='panel'?(w>W||(h>w&&h<=W&&w<=H)?[90]:h>H?[90]:[0]):tn&&w<=H?[0,180,90,270]:[0,180]){const f=a===0?q=>[q[0]-b[0],q[1]-b[1]]:a===180?q=>[b[2]-q[0],b[3]-q[1]]:a===90?q=>[b[3]-q[1],q[0]-b[0]]:q=>[q[1]-b[1],b[2]-q[0]];const o=P[0].map(f),ww=a%180?h:w,hh=a%180?w:h,n=Math.max(1,Math.ceil(ww/bin)),lo=new Float32Array(n).fill(1e9),up=new Float32Array(n).fill(-1e9);
      for(let i=0;i<o.length;i++){let A=o[i],B=o[(i+1)%o.length];if(A[0]>B[0])[A,B]=[B,A];const i0=Math.max(0,Math.floor(A[0]/bin)),i1=Math.min(n-1,Math.floor(B[0]/bin)),dx=B[0]-A[0]||1e-9;for(let j=i0;j<=i1;j++)for(const x of[Math.max(A[0],j*bin),Math.min(B[0],(j+1)*bin)]){const y=A[1]+(B[1]-A[1])*Math.max(0,Math.min(1,(x-A[0])/dx));if(y<lo[j])lo[j]=y;if(y>up[j])up[j]=y}if(dx<1e-6){lo[i0]=Math.min(lo[i0],A[1],B[1]);up[i0]=Math.max(up[i0],A[1],B[1])}}
      // верх с отступом на фрезу
      const u2=new Float32Array(n+2*gb).fill(-1e9);for(let j=0;j<n;j++)for(let e=-gb;e<=gb;e++){const y=up[j]+Math.sqrt(Math.max(0,g*g-(e*bin)**2));if(y>u2[j+e+gb])u2[j+e+gb]=y}R.push({a,w:ww,h:hh,n,lo,u2,f})}return p.pf=R};
  const rank={panel:0,batten:3,rail:2,beam:2,rib:1},left=parts.slice().sort((a,b)=>rank[a.kind]-rank[b.kind]||0);left.forEach(prof);const pan=left.filter(p=>p.kind==='panel'),oth=left.filter(p=>p.kind!=='panel').sort((a,b)=>Math.round((b.pf[0].w-a.pf[0].w)/20)||a.no-b.no);let Q=pan.concat(oth);const sheets=[],bad=[];
  while(Q.length){const sky=new Float32Array(N).fill(0),it=[],xs=[0];let rem=Q;for(;;){let best=null;const seen=Math.min(rem.length,it.length?look:1),L=rem.slice(0,seen);if(rem.length>look){const s=rem[rem.length-1];L.push(s)}
        for(const p of L)for(const r of p.pf){if(r.w>W+.01||r.h>H+.01)continue;const xx=new Set(xs);xx.add(Math.max(0,Math.floor((W-r.w)/bin)));for(const x of xx){if(p.kind!=='panel'&&r.a%180&&!x)continue;if(x+r.n>N||x*bin+r.w>W+.01)continue;let y=0;for(let j=0;j<r.n;j++){const q=sky[x+j]-r.lo[j];if(q>y)y=q}if(y+r.h>H+.01)continue;let ws=0;for(let j=0;j<r.n;j+=3)ws+=y+r.lo[j]-sky[x+j];const sc=y+ws/r.n*ww-r.w/W*4;if(!best||sc<best.sc)best={sc,p,r,x,y}}}
        if(!best){let hit=null;for(const p of rem.slice(look)){for(const r of p.pf){for(const x of xs){if(x+r.n>N||x*bin+r.w>W+.01)continue;let y=0;for(let j=0;j<r.n;j++){const q=sky[x+j]-r.lo[j];if(q>y)y=q}if(y+r.h<=H+.01&&(!hit||y<hit.y))hit={p,r,x,y}}}if(hit)break}best=hit}
        if(!best)break;const{p,r,x,y}=best;for(let j=0;j<r.n+2*gb;j++){const q=x+j-gb;if(q>=0&&q<N&&r.u2[j]>-1e8)sky[q]=Math.max(sky[q],y+r.u2[j])}const e=x+r.n+gb;if(e<N&&!xs.includes(e)&&xs.length<14)xs.push(e);it.push({p,r,x:mg+x*bin,y:mg+y,f:q=>{const a=r.f(q);return[a[0]+mg+x*bin,a[1]+mg+y]}});rem=rem.filter(q=>q!==p)}
    if(!it.length){bad.push(Q[0]);Q=Q.slice(1);continue}Q=rem;const ar=it.reduce((s,i)=>s+Math.abs(C.areaAll(i.p.polys)),0);sheets.push({items:it,w:SX,h:SY,use:ar/(SX*SY),top:Math.max(...sky)})}
  return{sheets,bad}}
function layout(S,k,m){const v=S.v[k],s=split(m,S,k),g=k==='a1'?2.5:v.tool.d+Math.max(1,v.tool.d*.35),lb=S.label?(k==='a1'?6:Math.max(5,Math.min(16,12*m.d.e+2))):0;s.parts.forEach(p=>label(p,lb,m));
  const groups=k==='a1'?[0,1,2].map(c=>s.parts.filter(p=>p.col===c)):(m.con||v.t===v.tb&&!S.two?[s.parts]:S.two?[0,1,2].map(c=>s.parts.filter(p=>p.col===c)):[s.parts.filter(p=>p.kind==='rib'),s.parts.filter(p=>p.kind!=='rib')]);const sheets=[],bad=[];
  for(const q of groups)if(q.length){const r=nest(q,v,g);r.sheets.forEach(x=>{x.t=q[0].t;x.col=q[0].col;sheets.push(x)});bad.push(...r.bad)}
  return{parts:s.parts,cuts:s.cuts,sheets,bad}}
// пробник посадки: полоска с пазами разного зазора и язычок
function tester(S,k){const m=dims(S,k),{t,tb}=m,v=S.v[k],W=Math.max(10,t*2),o=[];const cls=[0,.05,.1,.15,.2,.3],step=t+Math.max(7,t),L=step*6+8,h=Math.max(20,t*2.5),dp=h*.45,cu=[];cls.forEach((c,i)=>{const x=8+i*step;cu.push(rect(x-c,h-dp,x+t+c,h+2));if(m.d)cu.push(...bones([[x-c,h-dp,1,1],[x+t+c,h-dp,-1,1]],{...m,dog:S.dog},'v'))});
  const P=big(C.diff([rect(0,0,L,h)],cu)),I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];const txt=[];cls.forEach((c,i)=>{const g=C.strokeText(String(Math.round(c*100)),Math.max(3.4,t*.9),{});g.paths.forEach(a=>txt.push({c:a.c,p:a.p.map(q=>[q[0]+8+i*step+t/2,q[1]+(h-dp)/2]) }))});
  o.push({kind:'beam',no:1,name:'Пробник: пазы',t:tb,polys:P,txt,M:I,col:2},{kind:'rib',no:1,name:'Пробник: язычок',t,polys:[rect(0,0,h*1.6,h)],M:I,col:0});return nest(o,v,k==='a1'?3:v.tool.d*1.5+1)}
return{MOUNT,SHAPE,DOG,bones,dims,build,layout,split,nest,surface,field,fmt,tester,extent,circ,image}})();
if(typeof module!=='undefined')module.exports=M;
