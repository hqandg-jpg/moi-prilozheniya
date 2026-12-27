/* ФигурКит: геометрия, траектории и G-code. Все размеры в мм, ось Y вверх, Z=0 на верхе заготовки, глубины положительные. */
(function(root){
"use strict";
const CL=root.ClipperLib||require('clipper-lib'),K=1000;
const toI=ps=>ps.map(p=>p.map(q=>({X:Math.round(q[0]*K),Y:Math.round(q[1]*K)})));
const toF=ps=>ps.map(p=>p.map(q=>[q.X/K,q.Y/K]));
const area=p=>{let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return a/2};
const areaAll=ps=>ps.reduce((s,p)=>s+area(p),0);
function bool(type,A,B,even){const c=new CL.Clipper();if(A.length)c.AddPaths(toI(A),0,true);if(B&&B.length)c.AddPaths(toI(B),1,true);const o=[];const f=even?0:1;c.Execute(type,o,f,1);return toF(o)}
const union=(A,even)=>A.length?bool(1,A,null,even):[];
const diff=(A,B)=>A.length?bool(2,A,B):[];
const inter=(A,B)=>A.length&&B.length?bool(0,A,B):[];
function offset(A,d){if(!A.length)return[];const o=new CL.ClipperOffset(2,20);o.AddPaths(toI(A),1,4);const r=[];o.Execute(r,d*K);return toF(CL.Clipper.CleanPolygons(r,4)).filter(p=>p.length>2)}
function sweep2(paths,closed,r){const o=new CL.ClipperOffset(2,30),ET=CL.EndType;for(const p of paths){if(p.length===1){const q=p[0];o.AddPath(toI([[q,[q[0]+.01,q[1]]]])[0],1,ET.etOpenRound)}else o.AddPath(toI([p])[0],1,closed?ET.etClosedLine:ET.etOpenRound)}const res=[];o.Execute(res,Math.max(.01,r)*K);return toF(res)}
function tree(A,B){const c=new CL.Clipper();if(!A.length)return[];c.AddPaths(toI(A),0,true);if(B&&B.length)c.AddPaths(toI(B),1,true);const t=new CL.PolyTree();c.Execute(2,t,1,1);const out=[];
  (function walk(n){for(const ch of n.Childs()){if(!ch.IsHole()){out.push({o:toF([ch.Contour()])[0],h:toF(ch.Childs().map(x=>x.Contour()))});ch.Childs().forEach(walk)}else walk(ch)}})(t);return out}
function rdp(p,t){if(p.length<3)return p;const keep=new Uint8Array(p.length);keep[0]=keep[p.length-1]=1;const st=[[0,p.length-1]];while(st.length){const[a,b]=st.pop();let m=0,k=-1;const A=p[a],B=p[b],dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy);for(let i=a+1;i<b;i++){const d=l<1e-9?Math.hypot(p[i][0]-A[0],p[i][1]-A[1]):Math.abs((p[i][0]-A[0])*dy-(p[i][1]-A[1])*dx)/l;if(d>m){m=d;k=i}}if(m>t){keep[k]=1;st.push([a,k],[k,b])}}return p.filter((_,i)=>keep[i])}
function rdpC(p,t){if(p.length<5)return p;let k=0,m=0;p.forEach((q,i)=>{const d=Math.hypot(q[0]-p[0][0],q[1]-p[0][1]);if(d>m){m=d;k=i}});const a=rdp(p.slice(0,k+1),t),b=rdp(p.slice(k).concat([p[0]]),t);return a.concat(b.slice(1,-1))}
const bbox=ps=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of ps)for(const q of p){a=Math.min(a,q[0]);b=Math.min(b,q[1]);c=Math.max(c,q[0]);d=Math.max(d,q[1])}return ps.length?[a,b,c,d]:[0,0,0,0]};
function inside(pt,ps){let c=false;for(const p of ps)for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>pt[1])!==(p[j][1]>pt[1])&&pt[0]<(p[j][0]-p[i][0])*(pt[1]-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c}
const lens=(p,closed)=>{const L=[0];for(let i=1;i<p.length+(closed?1:0);i++){const a=p[i-1],b=p[i%p.length];L.push(L[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]))}return L};

/* ---------- SVG path ---------- */
function parsePath(d,step=.6){const out=[];let cur=null,x=0,y=0,sx=0,sy=0,cx=0,cy=0,qx=0,qy=0,prev='';
  const tk=d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g)||[];let i=0,cmd='';
  const flags=[];const num=()=>{const v=+tk[i++];return isFinite(v)?v:0};
  const flag=()=>{let t=tk[i];if(t==null)return 0;if(t.length>1&&/^[01]/.test(t)&&t!=='0.'&&t!=='1.'){tk[i]=t.slice(1);return +t[0]}i++;return +t};
  const start=()=>{if(!cur){cur={p:[[x,y]],c:0};out.push(cur)}};
  const bez=(x1,y1,x2,y2,X,Y)=>{start();const l=Math.hypot(x1-x,y1-y)+Math.hypot(x2-x1,y2-y1)+Math.hypot(X-x2,Y-y2),n=Math.max(6,Math.min(80,Math.ceil(l/step)));for(let k=1;k<=n;k++){const t=k/n,u=1-t;cur.p.push([u*u*u*x+3*u*u*t*x1+3*u*t*t*x2+t*t*t*X,u*u*u*y+3*u*u*t*y1+3*u*t*t*y2+t*t*t*Y])}x=X;y=Y};
  const line=(X,Y)=>{start();x=X;y=Y;cur.p.push([x,y])};
  while(i<tk.length){if(/[a-zA-Z]/.test(tk[i]))cmd=tk[i++];else if(!cmd)break;const r=cmd===cmd.toLowerCase(),C=cmd.toUpperCase(),ox=r?x:0,oy=r?y:0;
    if(C==='M'){x=ox+num();y=oy+num();sx=x;sy=y;cur=null;cmd=r?'l':'L'}
    else if(C==='Z'){if(cur){cur.c=1;x=sx;y=sy;cur=null}if(i<tk.length&&!/[a-zA-Z]/.test(tk[i]))i++}
    else if(C==='L')line(ox+num(),oy+num());else if(C==='H')line(ox+num(),y);else if(C==='V')line(x,oy+num());
    else if(C==='C'){const a=ox+num(),b=oy+num();cx=ox+num();cy=oy+num();bez(a,b,cx,cy,ox+num(),oy+num())}
    else if(C==='S'){const a=/[CS]/.test(prev)?2*x-cx:x,b=/[CS]/.test(prev)?2*y-cy:y;cx=ox+num();cy=oy+num();bez(a,b,cx,cy,ox+num(),oy+num())}
    else if(C==='Q'||C==='T'){if(C==='Q'){qx=ox+num();qy=oy+num()}else{const w=/[QT]/.test(prev);qx=w?2*x-qx:x;qy=w?2*y-qy:y}const X=ox+num(),Y=oy+num();bez(x+(qx-x)*2/3,y+(qy-y)*2/3,X+(qx-X)*2/3,Y+(qy-Y)*2/3,X,Y)}
    else if(C==='A'){let rx=Math.abs(num()),ry=Math.abs(num());const f=num()*Math.PI/180,la=flag(),sw=flag(),X=ox+num(),Y=oy+num();if(!rx||!ry)line(X,Y);else if(X!==x||Y!==y){start();const c=Math.cos(f),s=Math.sin(f),dx=(x-X)/2,dy=(y-Y)/2,a=c*dx+s*dy,b=-s*dx+c*dy,l=a*a/rx/rx+b*b/ry/ry;if(l>1){rx*=Math.sqrt(l);ry*=Math.sqrt(l)}
        const q=Math.max(0,(rx*rx*ry*ry-rx*rx*b*b-ry*ry*a*a)/(rx*rx*b*b+ry*ry*a*a)),k=(la===sw?-1:1)*Math.sqrt(q),u=k*rx*b/ry,v=-k*ry*a/rx,mx=c*u-s*v+(x+X)/2,my=s*u+c*v+(y+Y)/2,t1=Math.atan2((b-v)/ry,(a-u)/rx);let dt=Math.atan2((-b-v)/ry,(-a-u)/rx)-t1;if(sw&&dt<0)dt+=2*Math.PI;if(!sw&&dt>0)dt-=2*Math.PI;
        const n=Math.max(4,Math.min(120,Math.ceil(Math.abs(dt)*Math.max(rx,ry)/step)));for(let j=1;j<=n;j++){const t=t1+dt*j/n,p=rx*Math.cos(t),w=ry*Math.sin(t);cur.p.push([c*p-s*w+mx,s*p+c*w+my])}x=X;y=Y;cur.p[cur.p.length-1]=[x,y]}}
    else i++;
    prev=C}
  for(const o of out){const a=o.p[0],b=o.p[o.p.length-1];if(o.p.length>3&&Math.hypot(a[0]-b[0],a[1]-b[1])<1e-4){o.p.pop();o.c=1}}
  return out.filter(o=>o.p.length>1)}
function shape(s){if(s[0]==='e'){const[a,b,rx,ry=rx,f=0]=s.slice(1).trim().split(/\s+/).map(Number),t=f*Math.PI/180,n=Math.max(16,Math.min(72,Math.ceil(Math.max(rx,ry)*2.6)));return[{c:1,p:Array.from({length:n},(_,i)=>{const w=i/n*2*Math.PI,x=rx*Math.cos(w),y=ry*Math.sin(w);return[a+x*Math.cos(t)-y*Math.sin(t),b+x*Math.sin(t)+y*Math.cos(t)]})}]}return parsePath(s)}

/* ---------- контуры из картинки ---------- */
function trace(f,w,h,thr){ // f: Float32Array, внутри > thr; поля по краю считаются пустыми
  const g=(x,y)=>x<0||y<0||x>=w||y>=h?0:f[y*w+x],next=new Map(),W=w+3;
  const seg=(a,b)=>next.set(a[2],{b:b[2],p:a});
  for(let y=-1;y<h;y++)for(let x=-1;x<w;x++){const a=g(x,y),b=g(x+1,y),c=g(x+1,y+1),d=g(x,y+1),n=(a>thr?8:0)|(b>thr?4:0)|(c>thr?2:0)|(d>thr?1:0);if(!n||n===15)continue;
    const I=(u,v)=>(thr-u)/(v-u),id=(X,Y,k)=>((Y+1)*W+X+1)*2+k,
    T=()=>[x+I(a,b),y,id(x,y,0)],B=()=>[x+I(d,c),y+1,id(x,y+1,0)],L=()=>[x,y+I(a,d),id(x,y,1)],R=()=>[x+1,y+I(b,c),id(x+1,y,1)];
    switch(n){case 1:seg(L(),B());break;case 2:seg(B(),R());break;case 3:seg(L(),R());break;case 4:seg(R(),T());break;case 5:seg(L(),T());seg(R(),B());break;case 6:seg(B(),T());break;case 7:seg(L(),T());break;case 8:seg(T(),L());break;case 9:seg(T(),B());break;case 10:seg(T(),R());seg(B(),L());break;case 11:seg(T(),R());break;case 12:seg(R(),L());break;case 13:seg(R(),B());break;case 14:seg(B(),L())}}
  const out=[];while(next.size){let k=next.keys().next().value;const p=[];while(next.has(k)){const e=next.get(k);next.delete(k);p.push([e.p[0],e.p[1]]);k=e.b}if(p.length>3)out.push(p)}return out}

/* ---------- однолинейный шрифт: сетка base36, высота прописной 14 ---------- */
const G={'А':'044i84 1878','Б':'7i0i04 ~0b8b8404','В':'040i ~0i7i7b0b ~0b8b8404','Г':'040i7i','Д':'01049491 142i8i84','Е':'7i0i0474 0b6b','Ж':'5i54 0i5b04 ai5ba4','З':'~0g0i8i8b3b ~3b8b840406','И':'0i048i84','К':'0i04 8i0a84','Л':'042i8i84','М':'040i5aaia4','Н':'040i 848i 0b8b','О':'o040i8i84','П':'040i8i84','Р':'040i ~0i8i8a0a','С':'~8f8i0i048487','Т':'0i8i 4i44','У':'0i4b 8i14','Ф':'5i54 o070fafa7','Х':'0i84 048i','Ц':'0i049491 8i84','Ч':'~0i0b8b 8i84','Ш':'0i04a4ai 5i54','Щ':'0i04b4b1 aia4 5i54','Ъ':'0i2i24 ~2b9b9424','Ы':'0i04 ~0b6b6404 9i94','Ь':'0i04 ~0b8b8404','Э':'~0f0i8i840407 3b8b','Ю':'0i04 0b3b o343iaia4','Я':'848i ~8i0i0b8b 3b04','Є':'~8f8i0i048487 0b5b',
D:'040i ~0i9i9404',F:'040i7i 0b6b',G:'~8f8i0i04848a 8a5a',I:'0i04',J:'~7i740407',L:'0i0474',N:'040i848i',Q:'o040i8i84 5892',R:'040i ~0i8i8b0b 4b84',S:'~8g8i0i0b8b840406',U:'~0i04848i',V:'0i448i',W:'0i345c74ai',Y:'0i4b8i 4b44',Z:'0i8i0484','Ł':'0i0474 095d',
0:'o040i8i84',1:'1f4i44',2:'~0e0i8i8b04 0484',3:'~0g0i8i8b3b ~3b8b840406',4:'646i0888',5:'7i1i0b ~0b8b840406',6:'~7i0i04848c0c08',7:'0i8i34',8:'o1b1i7i7b o040b8b84',9:'~14848i0i0a8a8e',
'.':'0405',',':'1502','!':'0i0a 0405','?':'~0f0i8i8b4b48 4445','-':'0b6b','—':'0b8b','+':'0b8b 474f',':':'0607 0e0f','/':'047i',"'":'0i0e','"':'0i0e 3i3e','(':'~3k0h0532',')':'~0k3h3502','&':'~841f1i6i6f0a046489','=':'0989 0d8d','♥':'440a ~0a0i4i4d ~4d4i8i8a 8a44'};
for(const[a,b]of Object.entries({A:'А',B:'В',C:'С',E:'Е',H:'Н',K:'К',M:'М',O:'О',P:'Р',T:'Т',X:'Х','І':'I','Ø':'О'}))G[a]=G[b];
const MARK={'\u0301':'3k5n','\u0307':'4k4l','\u0306':'~2m2k6k6m','\u0308':'2k2l 6k6l','\u0328':'~74618081'};
function stroke(s){const c=s[0],sm=c==='~',cl=c==='o',t=(sm||cl)?s.slice(1):s,p=[];for(let i=0;i<t.length;i+=2)p.push([parseInt(t[i],36),parseInt(t[i+1],36)-4]);if(!sm&&!cl)return{p,c:0};
  const out=[],mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],q=(a,b,d)=>{for(let k=1;k<=10;k++){const t=k/10,u=1-t;out.push([u*u*a[0]+2*u*t*b[0]+t*t*d[0],u*u*a[1]+2*u*t*b[1]+t*t*d[1]])}};
  if(cl){const n=p.length;for(let i=0;i<n;i++)q(mid(p[i],p[(i+1)%n]),p[(i+1)%n],mid(p[(i+1)%n],p[(i+2)%n]));return{p:out,c:1}}
  out.push(p[0]);let a=p[0];for(let i=1;i<p.length-1;i++){const e=i===p.length-2?p[i+1]:mid(p[i],p[i+1]);q(a,p[i],e);a=e}return{p:out,c:0}}
function strokeText(str,size,o={}){const sp=(+o.sp||0)*.14,lh=(+o.lh||100)/100,al=o.al||'c',rows=[];const all=[],miss=new Set();String(str).split('\n').forEach((ln,row)=>{let x=0;const L=[];for(const ch0 of ln.toUpperCase().normalize('NFC')){if(/\s/.test(ch0)){x+=7;continue}let ch=ch0,marks='';if(!G[ch]){const n=ch.normalize('NFD');ch=n[0];marks=n.slice(1)}if(!G[ch]){miss.add(ch0);continue}
    let w=0;const S=(G[ch]+[...marks].map(m=>MARK[m]?' '+MARK[m]:'').join('')).split(' ').map(stroke);S.forEach(s=>s.p.forEach(p=>w=Math.max(w,p[0])));S.forEach(s=>L.push({c:s.c,p:s.p.map(p=>[p[0]+x,p[1]-row*22*lh])}));x+=w+4.5+sp}
    rows.push({W:Math.max(0,x-4.5-sp),L});all.push(...L)});const mw=Math.max(0,...rows.map(r=>r.W));rows.forEach(({W,L})=>{const d=al==='l'?mw/2:al==='r'?W-mw/2:W/2;L.forEach(s=>s.p.forEach(p=>p[0]-=d))});
  const b=bbox(all.map(s=>s.p)),cy=(b[1]+b[3])/2,k=size/14;return{paths:all.map(s=>({c:s.c,p:s.p.map(p=>[p[0]*k,(p[1]-cy)*k])})),miss:[...miss]}}

/* ширина букв, наклон, дуга */
function deform(P,t,size){const kx=(+t.kx||100)/100,sh=Math.tan((+t.sl||0)*Math.PI/180),arc=+t.arc||0;if(kx===1&&!sh&&!arc)return P;P=P.map(q=>({...q,p:q.p.map(v=>[v[0]*kx+v[1]*sh,v[1]])}));if(!arc)return P;const b=bbox(P.map(q=>q.p)),w=Math.max(.1,b[2]-b[0]),mx=(b[0]+b[2])/2,R=w/(Math.abs(arc)*Math.PI/180),s=arc>0?1:-1,st=Math.max(.3,size/14);
  P=P.map(q=>{const o=[];for(let i=0;i<q.p.length;i++){const a=q.p[i];o.push(a);const c=q.p[i+1]||(q.c?q.p[0]:null);if(!c)break;const n=Math.floor(Math.abs(c[0]-a[0])/st);for(let k=1;k<=n;k++)o.push([a[0]+(c[0]-a[0])*k/(n+1),a[1]+(c[1]-a[1])*k/(n+1)])}return{...q,p:o.map(v=>{const f=(v[0]-mx)/R,r=Math.max(.05*R,R+s*v[1]);return[r*Math.sin(f),s*(r*Math.cos(f)-R)]})}});const c=bbox(P.map(q=>q.p)),y=(c[1]+c[3])/2;return P.map(q=>({...q,p:q.p.map(v=>[v[0],v[1]-y])}))}
function textWorld(t,g,X){const a=(+t.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return g.paths.map(q=>({c:q.c,p:q.p.map(v=>X.t([v[0]*c-v[1]*s+(+t.x||0),v[0]*s+v[1]*c+(+t.y||0)]))}))}

/* ---------- фигура → мировые координаты ---------- */
function xf(it){const a=(it.rot||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),kx=it.w/it.b[0]*(it.mir?-1:1),ky=it.h/it.b[1];
  const rot=(x,y)=>[x*c-y*s+it.x,x*s+y*c+it.y];return{p:q=>rot(q[0]*kx,q[1]*ky),t:q=>rot(q[0],q[1]),inv:q=>{const x=q[0]-it.x,y=q[1]-it.y;return[(x*c+y*s)/kx,(-x*s+y*c)/ky]},invT:q=>{const x=q[0]-it.x,y=q[1]-it.y;return[x*c+y*s,-x*s+y*c]}}}
function world(it){const X=xf(it),g={cut:[],hole:[],pocket:[],line:[]};for(const q of it.paths)if(g[q.r]&&(q.c||q.r==='line'))g[q.r].push({c:q.c,z:q.z,p:q.p.map(X.p)});
  let S=union(g.cut.map(q=>q.p),true);if(g.hole.length)S=diff(S,union(g.hole.map(q=>q.p),true));return{S,pocket:g.pocket,line:g.line,X}}

/* ---------- траектории ---------- */
const N=(v,d=0)=>isFinite(+v)?+v:d;
function reach(t,h){const r=t.d/2;if(t.type==='v')return Math.min(r,N(t.tip)/2+Math.max(0,h)*Math.tan(N(t.angle,60)*Math.PI/360));if(t.type==='ball')return h>=r?r:Math.sqrt(Math.max(0,r*r-(r-h)*(r-h)));return r}
function findTabs(p,L,n,w){const T=L[L.length-1],out=[];if(n<1||T<n*w*2.2)return out;const at=s=>{s=((s%T)+T)%T;let i=1;while(L[i]<s)i++;const a=p[i-1],b=p[i%p.length],k=(s-L[i-1])/((L[i]-L[i-1])||1);return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]};
  for(let k=0;k<n;k++){const c=T*(k+.5)/n;let best=c,sc=-1;for(let j=-6;j<=6;j++){const s=c+j*T/n/22;if(s-w/2<0||s+w/2>T)continue;const a=at(s-w/2),b=at(s+w/2),q=Math.hypot(a[0]-b[0],a[1]-b[1])/w-Math.abs(j)*.002;if(q>sc){sc=q;best=s}}out.push([best-w/2,best+w/2])}return out}
function plan(doc,textOf){
  const T=N(doc.stock.t,10),t1=doc.tool,t2=doc.two?doc.tool2:doc.tool,r1=t1.d/2,over=N(doc.cut.over,.2),warn=[],info=[],items=[],ops=[],through=T+over,tabZ=doc.tabs.on?T-Math.min(T*.8,N(doc.tabs.h,2)):null;
  if(t1.type!=='flat')warn.push('Для вырезки насквозь нужна прямая фреза. Конусной или шаровой край получится скошенным.');
  const addPocket=(it,reg,z,name)=>{if(!reg.length)return;z=Math.min(z,T);const R=Math.max(.05,reach(t2,z)),rings=[];let q=offset(reg,-R),k=0;const step=Math.max(.05,R*2*.42);while(q.length&&k<400){rings.unshift(...q);k++;q=offset(reg,-R-step*k)}
    const cov=rings.length?sweep2(rings,true,R):[],lost=[],left=tree(reg,cov.length?union(cov):[]);for(const s of left){const a=Math.abs(area(s.o));if(a>Math.PI*R*R*.12&&!inter([s.o],cov).length&&a<Math.PI*R*R*4){const b=bbox([s.o]);lost.push([[(b[0]+b[2])/2,(b[1]+b[3])/2]])}}
    if(rings.length)ops.push({it,kind:'pocket',name,tool:2,paths:rings,c:1,z});if(lost.length)ops.push({it,kind:'drill',name,tool:2,paths:lost,c:0,z});
    const miss=areaAll(reg)-areaAll(inter(reg,union(cov.concat(sweep2(lost,false,R)))));if(miss>areaAll(reg)*.35)info.push(`«${it.name}»: ${name} мельче фрезы, часть рисунка не выберется. Возьмите фрезу тоньше или режим «одной линией».`)};
  for(const it of doc.items){const w=world(it),S=w.S,mode=it.mode||'cut';items.push({it,S:mode==='cut'?S:[]});const ez=Math.min(N(it.ez,1.5),T);
    const ln=w.line.filter(q=>q.p.length>1);for(const z of new Set(ln.map(q=>q.z??ez)))for(const c of[0,1]){const P=ln.filter(q=>!!q.c===!!c&&(q.z??ez)===z).map(q=>c?rdpC(q.p,.01):rdp(q.p,.01));if(P.length)ops.push({it,kind:'line',name:'рисунок',tool:2,paths:P,c,z:Math.min(z,T)})}
    for(const z of new Set(w.pocket.map(q=>q.z??ez)))addPocket(it,union(w.pocket.filter(q=>(q.z??ez)===z).map(q=>q.p),true),z,'рисунок');
    if(mode==='line'&&S.length)ops.push({it,kind:'line',name:'контур',tool:2,paths:S.map(p=>rdpC(p,.01)),c:1,z:Math.min(N(it.cz,2),T)});if(mode==='pocket')addPocket(it,S,N(it.cz,2),'углубление');
    if(it.inset&&it.inset.on&&S.length){const P=offset(S,-N(it.inset.d,4));if(P.length)ops.push({it,kind:'line',name:'обводка',tool:2,paths:P,c:1,z:Math.min(N(it.inset.z,1.5),T)});else info.push(`«${it.name}»: обводка не помещается, уменьшите отступ.`)}
    let hole=[];
    if(it.text&&it.text.on&&it.text.s.trim()&&textOf){const t=it.text,tg=textOf(t);if(tg){const P=textWorld(t,tg,w.X),z=Math.min(N(t.z,1.5),T);
      if(t.mode==='pocket')addPocket(it,union(P.map(q=>q.p),true),z,'надпись');else if(t.mode==='through')hole=union(P.map(q=>q.p),true);
      else for(const c of[0,1]){const L=P.filter(q=>!!q.c===!!c).map(q=>q.p);if(L.length)ops.push({it,kind:'line',name:'надпись',tool:2,paths:L,c,z})}
      if(tg.miss&&tg.miss.length)info.push(`«${it.name}»: нет знаков ${tg.miss.join(' ')} в однолинейном шрифте.`);
      if(S.length&&t.mode!=='through'){const o=P.some(q=>q.p.some(v=>!inside(v,S)));if(o)info.push(`«${it.name}»: надпись выходит за край фигурки.`)}}}
    const F=hole.length?diff(S,hole):S;if(mode==='cut')items[items.length-1].S=F;else if(hole.length)info.push(`«${it.name}»: надпись насквозь работает только у вырезаемой фигурки.`);
    if(F.length&&mode==='cut'){const C=offset(F,r1),out=C.filter(p=>area(p)>0),inn=C.filter(p=>area(p)<0),h0=F.filter(p=>area(p)<-.2);
      const lostH=h0.filter(h=>{const m=offset([h.slice().reverse()],-r1);return!m.length});if(lostH.length)info.push(`«${it.name}»: в ${lostH.length} отв. фреза ${t1.d} мм не проходит, они не вырежутся.`);
      const nook=areaAll(offset(C,-r1))-areaAll(F)-lostH.reduce((s,h)=>s+Math.abs(area(h)),0);if(nook>Math.max(3,r1*r1*2))info.push(`«${it.name}»: в узких углах останется около ${Math.round(nook)} мм² лишнего. Фреза тоньше даст точнее.`);
      const mk=(P,kind)=>{if(!P.length)return;P=P.map(p=>rdpC(p,.015));ops.push({it,kind,name:kind==='hole'?'отверстие':'контур',tool:1,paths:P,c:1,z:through,tabs:P.map(p=>{const L=lens(p,1);if(tabZ==null||(kind==='hole'&&L[L.length-1]<80))return[];return findTabs(p,L,Math.round(N(doc.tabs.n,3)),N(doc.tabs.w,5)+t1.d)})})};
      mk(inn,'hole');mk(out,'cut')}}
  const cuts=ops.filter(o=>o.tool===1&&o.tabs),sw=cuts.length?union(cuts.flatMap(o=>sweep2(o.paths,true,r1-.03))):[],all=items.flatMap(i=>i.S);
  if(all.length&&areaAll(inter(all,sw))>.6){const bad=items.filter(i=>i.S.length&&areaAll(inter(i.S,sw))>.3).map(i=>i.it.name);warn.push('Фигурки стоят слишком близко, рез одной заденет другую: '+[...new Set(bad)].join(', ')+'. Нажмите «Разложить».')}
  const B=bbox(ops.flatMap(o=>o.paths)),W=N(doc.stock.w),H=N(doc.stock.h);
  for(const i of items)if(i.it.pz&&i.it.pz.r&&r1>i.it.pz.r*1.03){warn.push(`Пазл рассчитан на фрезу ${+(i.it.pz.r*2).toFixed(3)} мм, а выбрана ${t1.d} мм. Замки не совпадут, нажмите «Пересчитать» у детали пазла.`);break}
  if(ops.length){const q=B;if(q[0]-r1<-.01||q[1]-r1<-.01||q[2]+r1>W+.01||q[3]+r1>H+.01)warn.push('Рез выходит за край доски. Сдвиньте или уменьшите фигурки.');
    if(q[2]-q[0]>doc.m.x||q[3]-q[1]>doc.m.y||W>doc.m.x+1&&q[2]>doc.m.x||H>doc.m.y+1&&q[3]>doc.m.y)warn.push(`Рез больше хода станка ${doc.m.x} × ${doc.m.y} мм.`)}
  if(cuts.length&&N(t1.len)<through)warn.push(`Режущая часть фрезы ${t1.len} мм короче, чем нужно на толщину ${T} мм.`);
  if(T+N(doc.cut.safe)*2>doc.m.z)warn.push(`Заготовка ${T} мм с подъёмом не помещается в ход Z ${doc.m.z} мм.`);
  if(N(doc.tool.doc)>t1.d*1.01)warn.push('Глубина за проход больше диаметра фрезы. Для этого станка слишком много.');
  return{ops,items,warn,info,T,through,tabZ,r1,t1,t2}}

/* ---------- 3D-модель: слои по глубине ---------- */
function model(doc,pl,parts){const T=pl.T,br=new Set([0,T]);const O=pl.ops.map(o=>({o,t:o.tool===1?pl.t1:pl.t2}));
  for(const{o,t}of O){const z=Math.min(T,o.z);if(t.type==='flat'||o.tabs)br.add(z);else for(const k of[.25,.5,.75,1])br.add(+(z*k).toFixed(3));if(o.tabs&&pl.tabZ!=null)br.add(pl.tabZ)}
  const Z=[...br].sort((a,b)=>a-b).filter((z,i,a)=>!i||z-a[i-1]>.02),base=parts?pl.items.flatMap(i=>i.S):[[[0,0],[N(doc.stock.w),0],[N(doc.stock.w),N(doc.stock.h)],[0,N(doc.stock.h)]]],out=[];const cache=new Map();
  for(let i=1;i<Z.length;i++){const a=Z[i-1],b=Z[i],m=(a+b)/2,cut=[];O.forEach(({o,t},k)=>{if(o.z<b-.03||(parts&&o.tabs))return;const R=reach(t,Math.min(o.z,T)-m),tab=o.tabs&&pl.tabZ!=null&&m>pl.tabZ&&o.tabs.some(x=>x.length),key=k+'|'+R.toFixed(3)+'|'+tab;if(!cache.has(key)){let r;if(tab){r=[];o.paths.forEach((p,j)=>{if(!o.tabs[j].length)r.push(...sweep2([p],true,R));else r.push(...sweep2(split(p,o.tabs[j]),false,R))})}else r=sweep2(o.paths,!!o.c,R);cache.set(key,union(r))}cut.push(...cache.get(key))});
    out.push({a,b,s:tree(union(base),cut.length?union(cut):[])})}
  return out}
function split(p,tabs){const L=lens(p,1),T=L[L.length-1],at=s=>{let i=1;while(i<L.length-1&&L[i]<s)i++;const a=p[i-1],b=p[i%p.length],k=(s-L[i-1])/((L[i]-L[i-1])||1);return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]},sub=(a,b)=>{const r=[at(a)];for(let i=0;i<p.length;i++)if(L[i]>a&&L[i]<b)r.push(p[i]);r.push(at(b));return r},out=[];
  for(let i=0;i<tabs.length-1;i++)out.push(sub(tabs[i][1],tabs[i+1][0]));const e=tabs[tabs.length-1][1],s=tabs[0][0];out.push(sub(e,T).concat(sub(0,s).slice(1)));return out}

/* ---------- ходы и G-code ---------- */
function moves(doc,pl,tool){const M=[],safe=N(doc.cut.safe,5);let cx=0,cy=0;const t=tool===1?doc.tool:doc.tool2,F=N(t.feed,400),P=N(t.plunge,120),dp=Math.max(.05,N(t.doc,.5));
  const one=!doc.two,ops=pl.ops.filter(o=>one||o.tool===tool);const go=(g,x,y,z,f)=>{const l=M[M.length-1];if(l&&Math.abs(l.x-x)<5e-4&&Math.abs(l.y-y)<5e-4&&Math.abs(l.z-z)<5e-4)return;M.push({g,x,y,z,f})};
  go(0,0,0,safe);
  const rank={line:0,pocket:0,drill:0,hole:1,cut:2},J=[];ops.forEach(o=>o.paths.forEach((p,i)=>J.push({o,p,i,tabs:o.tabs?o.tabs[i]:[],k:rank[o.kind],seq:o.kind==='pocket'})));
  const dir=doc.cut.dir==='climb';
  for(const k of[0,1,2]){const left=J.filter(j=>j.k===k);while(left.length){let bi=0,bd=1e18,bv=0;
      for(let i=0;i<left.length;i++){const j=left[i];if(j.seq&&i&&left[i-1].o===j.o)continue;const c=j.o.c&&!j.tabs.length?j.p:j.o.c?[j.p[0]]:[j.p[0],j.p[j.p.length-1]];for(let v=0;v<c.length;v++){const d=(c[v][0]-cx)**2+(c[v][1]-cy)**2;if(d<bd){bd=d;bi=i;bv=v}}}
      const j=left.splice(bi,1)[0];let p=j.p,tabs=j.tabs;const c=j.o.c,zE=j.o.z;
      if(c){if(!tabs.length&&bv)p=p.slice(bv).concat(p.slice(0,bv));
        if(j.o.tabs){const ccw=area(p)>0,hole=j.o.kind==='hole';/* встречное: снаружи против часовой, внутри по часовой */const want=hole?dir:!dir;if(ccw!==want){const L=lens(p,1),TT=L[L.length-1];p=[p[0]].concat(p.slice(1).reverse());tabs=tabs.map(a=>[TT-a[1],TT-a[0]]).reverse()}}}
      else if(bv)p=p.slice().reverse();
      const n=Math.max(1,Math.ceil(zE/dp-1e-6)),st=zE/n;
      go(0,p[0][0],p[0][1],safe);go(0,p[0][0],p[0][1],Math.min(1,safe));
      if(p.length===1){for(let q=1;q<=n;q++){go(1,p[0][0],p[0][1],-st*q,P);if(q<n)go(0,p[0][0],p[0][1],Math.min(1,safe))}}
      else{const L=lens(p,c),TT=L[L.length-1],ramp=Math.min(TT,Math.max(3,st*8)),marks=new Set(L);tabs.forEach(a=>{marks.add(a[0]);marks.add(a[1])});if(c)marks.add(ramp);
        const S=[...marks].sort((a,b)=>a-b).filter((s,i,a)=>!i||s-a[i-1]>1e-4);let ix=1;const at=s=>{while(ix<L.length-1&&L[ix]<s-1e-9)ix++;while(ix>1&&L[ix-1]>s+1e-9)ix--;const a=p[ix-1],b=p[ix%p.length],k=(s-L[ix-1])/((L[ix]-L[ix-1])||1);return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]};
        const lift=pl.tabZ==null?0:-pl.tabZ,inT=s=>tabs.some(a=>s>a[0]+1e-6&&s<a[1]-1e-6);
        const run=(from,to,z0,z1)=>{for(let i=1;i<S.length;i++){const a=S[i-1],b=S[i];if(b>to+1e-6||a<from-1e-6)continue;const za=z0+(z1-z0)*Math.min(1,(a-from)/((ramp)||1)),zb=z0+(z1-z0)*Math.min(1,(b-from)/((ramp)||1)),m=inT((a+b)/2),A=at(a),fa=m?Math.max(za,lift):za,fb=m?Math.max(zb,lift):zb;go(1,A[0],A[1],fa,P);const Bp=at(b);go(1,Bp[0],Bp[1],fb,Math.abs(fb-fa)>1e-4&&!m?Math.min(F,Math.max(P,F*.6)):F)}};
        go(1,p[0][0],p[0][1],0,P);
        if(c){for(let q=1;q<=n;q++)run(0,TT,-st*(q-1),-st*q);run(0,ramp,-zE,-zE)}
        else{let fw=true;for(let q=1;q<=n;q++){const Q=fw?p:p.slice().reverse(),l=lens(Q,0),r=Math.min(l[l.length-1],Math.max(2,st*8));go(1,Q[0][0],Q[0][1],-st*(q-1),P);let done=false;for(let i=1;i<Q.length;i++){if(!done&&l[i]>=r){const kk=(r-l[i-1])/((l[i]-l[i-1])||1);go(1,Q[i-1][0]+(Q[i][0]-Q[i-1][0])*kk,Q[i-1][1]+(Q[i][1]-Q[i-1][1])*kk,-st*q,P);done=true}go(1,Q[i][0],Q[i][1],done?-st*q:-st*(q-1)-st*l[i]/r,done?F:P)}fw=!fw}
          {const Q=fw?p:p.slice().reverse(),l=lens(Q,0),r=Math.min(l[l.length-1],Math.max(2,st*8));for(let i=1;i<Q.length;i++){go(1,Q[i][0],Q[i][1],-zE,F);if(l[i]>=r)break}}}}
      const e=M[M.length-1];go(0,e.x,e.y,safe);cx=e.x;cy=e.y}}
  return M}
function time(M){let t=0;for(let i=1;i<M.length;i++){const a=M[i-1],b=M[i],d=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);t+=d/(b.g?b.f:1500)}return t*1.12}
const TR={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'c',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'};
const ascii=s=>String(s).toLowerCase().replace(/[а-яё]/g,c=>TR[c]).replace(/ł/g,'l').normalize('NFD').replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'')||'figurki';
function gcode(doc,pl,tool,M,opt={}){M=M||moves(doc,pl,tool);const map=opt.map;const t=tool===1?doc.tool:doc.tool2,z0=doc.zero.z==='bottom'?pl.T:0,zo=z0+(opt.lift||0),ox=doc.zero.xy==='center'?doc.stock.w/2:0,oy=doc.zero.xy==='center'?doc.stock.h/2:0,f=v=>{const s=v.toFixed(3).replace(/\.?0+$/,'');return s==='-0'?'0':s};
  const typ={flat:'end mill',v:'V-bit',ball:'ball nose'}[t.type];
  const L=[`(${ascii(doc.name)} - FoxAlien Masuter Pro, GRBL 1.1)`,`(Tool: ${typ} D${f(+t.d)}${t.type==='v'?' A'+f(+t.angle):''})`,`(Stock: ${f(+doc.stock.w)} x ${f(+doc.stock.h)} x ${f(pl.T)} mm)`,`(Zero XY: ${doc.zero.xy==='center'?'stock center':'front left corner'}, Z: ${z0?'bed surface':'stock top'})`,'G21','G90','G17','G94',`G0 Z${f(M[0].z+zo)}`,...(opt.dry?['M5']:[`M3 S${Math.round(N(t.rpm,10000))}`,'G4 P3'])];
  let p={x:NaN,y:NaN,z:M[0].z,f:NaN,g:-1};
  let mi=(ox||oy?1:0)-1;for(const m of M.slice(ox||oy?1:0)){mi++;let s='';if(!(Math.abs(m.x-p.x)<5e-4))s+=' X'+f(m.x-ox);if(!(Math.abs(m.y-p.y)<5e-4))s+=' Y'+f(m.y-oy);if(!(Math.abs(m.z-p.z)<5e-4))s+=' Z'+f(m.z+zo);if(!s)continue;let c='G'+m.g+s;if(m.g&&m.f!==p.f){c+=' F'+Math.round(m.f);p.f=m.f}p={...p,x:m.x,y:m.y,z:m.z};if(map)map[L.length]=mi;L.push(c)}
  L.push('M5','G0 X0 Y0','M2');return L.join('\n')+'\n'}

/* ---------- режимы ---------- */
const MAT={pine:['Сосна, ель',1],ply:['Берёзовая фанера',.8],hard:['Дуб, бук, ясень',.6],mdf:['МДФ',.9],acr:['Акрил',.45]};
const SP={s60:['60 Вт (штатный 775)',.15,450,10000],s300:['300 Вт',.33,800,12000],r710:['Ручной фрезер 65 мм',.55,1400,16000]};
function regime(d,mat,sp){const m=MAT[mat][1],s=SP[sp],k=Math.min(1.15,Math.max(.45,d/3.175)),dd=Math.min(d,4),r=(v,q)=>Math.round(v/q)*q;const feed=r(s[2]*k*(.55+.45*m),10);return{doc:+Math.max(.1,r(dd*s[1]*m,.05)).toFixed(2),feed,plunge:Math.max(40,r(feed*.3,10)),rpm:s[3]}}

/* ---------- DXF ---------- */
function dxf(txt){const L=txt.split(/\r\n|\r|\n/),P=[];for(let i=0;i+1<L.length;i+=2)P.push([parseInt(L[i]),L[i+1].trim()]);let u=1;for(let i=0;i<P.length;i++)if(P[i][1]==='$INSUNITS'&&P[i+1])u={1:25.4,4:1,5:10,6:1000}[+P[i+1][1]]||1;
  const ents=[],blocks={};let sec='',blk=null,e=null;for(let i=0;i<P.length;i++){const[c,v]=P[i];if(c===0){if(v==='SECTION'){sec=P[i+1]?P[i+1][1]:'';e=null;continue}if(v==='ENDSEC'){sec='';e=null;continue}if(sec==='BLOCKS'&&v==='BLOCK'){blk={e:[],g:[]};e={t:'BLOCK',g:blk.g};continue}if(v==='ENDBLK'){if(blk){const n=(blk.g.find(x=>x[0]===2)||[])[1];blocks[n]=blk}blk=null;e=null;continue}if(sec==='ENTITIES'||blk){e={t:v,g:[]};(blk?blk.e:ents).push(e)}else e=null}else if(e)e.g.push([c,v])}
  const out=[],g=(e,c,d=0)=>{const x=e.g.find(q=>q[0]===c);return x?+x[1]:d},arc=(x,y,r,a,b)=>{const n=Math.max(6,Math.ceil(Math.abs(b-a)/(Math.PI/36)));return Array.from({length:n+1},(_,i)=>{const t=a+(b-a)*i/n;return[x+r*Math.cos(t),y+r*Math.sin(t)]})};
  const bulge=(V,c)=>{const p=[];const n=V.length;for(let i=0;i<n;i++){const a=V[i],b=V[(i+1)%n];p.push([a.x,a.y]);if(a.b&&(c||i<n-1)){const th=4*Math.atan(a.b),dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy);if(l<1e-9)continue;const r=l/2/Math.sin(th/2),h=r*Math.cos(th/2),mx=(a.x+b.x)/2-dy/l*h,my=(a.y+b.y)/2+dx/l*h,s=Math.atan2(a.y-my,a.x-mx);p.push(...arc(mx,my,Math.abs(r),s,s+th).slice(1,-1))}}return p};
  const conv=(list,T,dep)=>{for(let i=0;i<list.length;i++){const e=list[i],mir=g(e,230,1)<0,push=(p,c)=>{if(mir)p=p.map(q=>[-q[0],q[1]]);out.push({p:p.map(T),c:c?1:0})};
      if(e.t==='LINE')push([[g(e,10),g(e,20)],[g(e,11),g(e,21)]],0);else if(e.t==='CIRCLE')push(arc(g(e,10),g(e,20),g(e,40),0,2*Math.PI).slice(0,-1),1);
      else if(e.t==='ARC'){let a=g(e,50)*Math.PI/180,b=g(e,51)*Math.PI/180;if(b<=a)b+=2*Math.PI;push(arc(g(e,10),g(e,20),g(e,40),a,b),0)}
      else if(e.t==='ELLIPSE'){const cx=g(e,10),cy=g(e,20),mx=g(e,11),my=g(e,21),k=g(e,40,1);let a=g(e,41),b=g(e,42,2*Math.PI);if(b<=a)b+=2*Math.PI;const full=Math.abs(b-a-2*Math.PI)<1e-3,p=arc(0,0,1,a,b).map(q=>[cx+mx*q[0]-my*k*q[1],cy+my*q[0]+mx*k*q[1]]);push(full?p.slice(0,-1):p,full)}
      else if(e.t==='LWPOLYLINE'){const V=[];for(const[c,v]of e.g){if(c===10)V.push({x:+v,y:0,b:0});else if(c===20&&V.length)V[V.length-1].y=+v;else if(c===42&&V.length)V[V.length-1].b=+v}const c=g(e,70)&1;if(V.length>1)push(bulge(V,c),c)}
      else if(e.t==='POLYLINE'){const V=[];while(list[i+1]&&list[i+1].t==='VERTEX'){i++;V.push({x:g(list[i],10),y:g(list[i],20),b:g(list[i],42)})}const c=g(e,70)&1;if(V.length>1)push(bulge(V,c),c)}
      else if(e.t==='SPLINE'){const kn=[],cp=[],w=[];const fp=[];for(const[c,v]of e.g){if(c===40)kn.push(+v);else if(c===10)cp.push([+v,0]);else if(c===20&&cp.length)cp[cp.length-1][1]=+v;else if(c===41)w.push(+v);else if(c===11)fp.push([+v,0]);else if(c===21&&fp.length)fp[fp.length-1][1]=+v}const d=g(e,71,3),n=cp.length;if(n>d&&kn.length===n+d+1){const N2=Math.min(600,n*12),p=[];for(let q=0;q<=N2;q++){const u=kn[d]+(kn[n]-kn[d])*q/N2;let k=d;while(k<n-1&&u>=kn[k+1])k++;const D=[];for(let j=0;j<=d;j++){const W=w[k-d+j]||1,c=cp[k-d+j];D.push([c[0]*W,c[1]*W,W])}for(let r=1;r<=d;r++)for(let j=d;j>=r;j--){const i0=k-d+j,al=(u-kn[i0])/((kn[i0+d-r+1]-kn[i0])||1);D[j]=D[j].map((v,z)=>(1-al)*D[j-1][z]+al*v)}p.push([D[d][0]/D[d][2],D[d][1]/D[d][2]])}const cl=Math.hypot(p[0][0]-p[N2][0],p[0][1]-p[N2][1])<1e-3;push(cl?p.slice(0,-1):p,cl)}else if(fp.length>1)push(fp,g(e,70)&1)}
      else if(e.t==='INSERT'&&dep<5){const b=blocks[(e.g.find(x=>x[0]===2)||[])[1]];if(b){const bx=+(b.g.find(x=>x[0]===10)||[0,0])[1],by=+(b.g.find(x=>x[0]===20)||[0,0])[1],a=g(e,50)*Math.PI/180,sx=g(e,41,1),sy=g(e,42,1),X=g(e,10),Y=g(e,20);conv(b.e,q=>{const x=(q[0]-bx)*sx,y=(q[1]-by)*sy;return T([X+x*Math.cos(a)-y*Math.sin(a),Y+x*Math.sin(a)+y*Math.cos(a)])},dep+1)}}}};
  conv(ents,q=>[q[0]*u,q[1]*u],0);return join(out)}
function join(list){const closed=list.filter(q=>q.c),op=list.filter(q=>!q.c&&q.p.length>1).map(q=>({p:q.p.slice(),c:0}));if(op.length>4000)return closed.concat(op);const b=bbox(list.map(q=>q.p)),tol=Math.max(.01,Math.hypot(b[2]-b[0],b[3]-b[1])*2e-4),nr=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<tol,out=[];
  while(op.length){const c=op.pop();let go=true;while(go){go=false;const e=c.p[c.p.length-1],s=c.p[0];if(c.p.length>2&&nr(s,e))break;for(let i=0;i<op.length;i++){const q=op[i].p,a=q[0],z=q[q.length-1];if(nr(e,a))c.p.push(...q.slice(1));else if(nr(e,z))c.p.push(...q.slice().reverse().slice(1));else if(nr(s,z))c.p.unshift(...q.slice(0,-1));else if(nr(s,a))c.p.unshift(...q.slice().reverse().slice(0,-1));else continue;op.splice(i,1);go=true;break}}
    if(c.p.length>3&&nr(c.p[0],c.p[c.p.length-1])){c.p.pop();c.c=1}out.push(c)}return closed.concat(out)}
/* импорт: внешние замкнутые контуры — вырезать, вложенные — по выбору, открытые — рисунок */
function classify(list,inner='hole'){const C=list.filter(q=>q.c&&q.p.length>2&&Math.abs(area(q.p))>1e-6).sort((a,b)=>Math.abs(area(b.p))-Math.abs(area(a.p))),out=[];C.forEach((q,i)=>{const s=q.p[0],m=[(q.p[0][0]+q.p[1][0])/2,(q.p[0][1]+q.p[1][1])/2];let dup=false,ins=false;for(let j=0;j<i;j++)if(inside(s,[C[j].p])&&inside(m,[C[j].p])){ins=true;if(Math.abs(area(C[j].p))<Math.abs(area(q.p))*1.002)dup=true}if(!dup)out.push({p:q.p,c:1,r:ins?inner:'cut'})});list.filter(q=>!q.c).forEach(q=>out.push({p:q.p,c:0,r:'line'}));return out}
function norm(paths){const b=bbox(paths.map(q=>q.p)),w=Math.max(1e-6,b[2]-b[0]),h=Math.max(1e-6,b[3]-b[1]),x=(b[0]+b[2])/2,y=(b[1]+b[3])/2,t=Math.max(w,h)*4e-4,R=v=>Math.round(v*1e4)/1e4;return{b:[w,h],paths:paths.map(q=>({c:q.c,r:q.r,p:(q.c?rdpC(q.p,t):rdp(q.p,t)).map(p=>[R(p[0]-x),R(p[1]-y)])}))}}

const api={parsePath,shape,trace,strokeText,deform,textWorld,union,diff,inter,offset,area,areaAll,bbox,inside,lens,rdp,rdpC,xf,world,plan,model,moves,time,gcode,ascii,regime,MAT,SP,dxf,join,classify,norm,tree,sweep:sweep2,split,reach};
if(typeof module!=='undefined'&&module.exports)module.exports=api;root.CORE=api;
})(typeof window!=='undefined'?window:globalThis);
