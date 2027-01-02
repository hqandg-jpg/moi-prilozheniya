/* КартаКит: расчёт. Карта → детали → соединения → подсветка → раскладка по столам. Всё в мм, ось Y вверх, 0,0 — левый нижний угол карты. */
(function(root){
"use strict";
const C=root.CORE||require('./core.js'),CL=root.ClipperLib||require('clipper-lib');
const {union,diff,inter,area,areaAll,bbox,inside,tree,lens,rdp,sweep,strokeText}=C;
const PI=Math.PI,RAD=PI/180,hyp=Math.hypot;
const rect=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]];
const circ=(x,y,r,n=0)=>{n=n||Math.max(12,Math.min(64,Math.round(r*4)));return Array.from({length:n},(_,i)=>[x+r*Math.cos(i/n*2*PI),y+r*Math.sin(i/n*2*PI)])};
/* быстрый отступ для сглаживания: допуск дуги .07 мм; точный — только для траекторий */
const fine=C.offset;function offset(A,d){if(!A.length)return[];const o=new CL.ClipperOffset(2,70);o.AddPaths(A.map(p=>p.map(q=>({X:Math.round(q[0]*1000),Y:Math.round(q[1]*1000)}))),1,4);const r=[];o.Execute(r,d*1000);return CL.Clipper.CleanPolygons(r,25).filter(p=>p.length>2).map(p=>p.map(q=>[q.X/1000,q.Y/1000]))}
const opening=(S,r)=>offset(offset(S,-r),r),closing=(S,r)=>offset(offset(S,r),-r);
const flat=t=>[t.o,...t.h];
const perim=ps=>ps.reduce((s,p)=>{const L=lens(p,1);return s+L[L.length-1]},0);
const over=(a,b,m=0)=>a[0]<b[2]+m&&b[0]<a[2]+m&&a[1]<b[3]+m&&b[1]<a[3]+m;

/* линии, обрезанные областью */
function clipLines(L,reg){const o=[];if(!reg.length||!L.length)return o;const c=new CL.Clipper(),I=q=>({X:Math.round(q[0]*1000),Y:Math.round(q[1]*1000)});
  const b=bbox(reg);let n=0;for(const l of L){const q=l.c?l.p.concat([l.p[0]]):l.p;if(q.length<2||!over(bbox([q]),b))continue;c.AddPath(q.map(I),0,false);n++}if(!n)return o;
  c.AddPaths(reg.map(q=>q.map(I)),1,true);const t=new CL.PolyTree();c.Execute(0,t,1,1);
  return CL.Clipper.OpenPathsFromPolyTree(t).map(q=>q.map(v=>[v.X/1000,v.Y/1000])).filter(q=>{const l=lens(q);return l[l.length-1]>.35})}

/* ---------- проекции ---------- */
const mY=(k,f)=>k<.02?f:Math.log(Math.tan(PI/4+k*f/2))/k;
const natE=(l,f)=>{const a=f*f,b=a*a;return[l*(.8707-.131979*a+b*(-.013791+b*(.003971*a-.001529*b))),f*(1.007226+a*(.015085+b*(-.044475+.028874*a-.005916*b)))]};
const laea=(l0,f0)=>{const s0=Math.sin(f0),c0=Math.cos(f0);return(l,f)=>{const s=Math.sin(f),c=Math.cos(f),d=l-l0,k=Math.sqrt(2/Math.max(.02,1+s0*s+c0*c*Math.cos(d)));return[k*c*Math.sin(d),k*(c0*s-s0*c*Math.cos(d))]}};

const GN={EA:['Eurasia','Евразия','Eurazja','Eurasien'],AF:['Africa','Африка','Afryka','Afrika'],NA:['North America','Северная Америка','Ameryka Północna','Nordamerika'],SA:['South America','Южная Америка','Ameryka Południowa','Südamerika'],OC:['Australia','Австралия','Australia','Australien'],AN:['Antarctica','Антарктида','Antarktyda','Antarktis']};
const ISL=[[-2,53,'Великобритания (остров)'],[-8,53.3,'Ирландия (остров)'],[-18.5,65,'Исландия'],[138,36.3,'Хонсю'],[143,43.4,'Хоккайдо'],[131,32.7,'Кюсю'],[133.4,33.7,'Сикоку'],[114,1,'Борнео'],[102,-.5,'Суматра'],[110,-7.3,'Ява'],[120.3,-1.9,'Сулавеси'],[141,-5,'Новая Гвинея'],[146.5,-42,'Тасмания'],[175.8,-38.8,'Новая Зеландия, северный'],[170.5,-43.8,'Новая Зеландия, южный'],[142.8,51,'Сахалин'],[57,72.8,'Новая Земля, южный'],[62,75.3,'Новая Земля, северный'],[-71,69,'Баффинова Земля'],[-109,70.8,'Остров Виктория'],[-78,80,'Элсмир'],[-56,48.7,'Ньюфаундленд'],[-125.5,49.6,'Ванкувер (остров)'],[-78.5,21.6,'Куба'],[-71,18.9,'Гаити (остров)'],[80.7,7.5,'Шри-Ланка'],[121,23.7,'Тайвань'],[109.8,19.2,'Хайнань'],[121,16.5,'Лусон'],[125,7.8,'Минданао'],[14.1,37.5,'Сицилия'],[9,40,'Сардиния'],[9.1,42.2,'Корсика'],[24.9,35.2,'Крит'],[33.1,35,'Кипр'],[17,78.8,'Шпицберген'],[-69,-54,'Огненная Земля'],[-121,73,'Остров Банкс'],[47,-19,'Мадагаскар'],[-41,74,'Гренландия'],[126,-8.9,'Тимор'],[151.5,-5.5,'Новая Британия'],[165.5,-21.4,'Новая Каледония'],[-88,75,'Девон'],[-99,73,'Принс-оф-Уэльс'],[-94,73,'Сомерсет'],[-84,64.5,'Саутгемптон'],[105,79,'Северная Земля'],[-77.3,18.1,'Ямайка'],[-66.4,18.2,'Пуэрто-Рико'],[142,75.3,'Новосибирские острова'],[-59,-51.7,'Фолкленды']];
const OCN=[[-38,33,['ATLANTIC\nOCEAN','АТЛАНТИЧЕСКИЙ\nОКЕАН','OCEAN\nATLANTYCKI','ATLANTISCHER\nOZEAN']],[-135,-12,['PACIFIC\nOCEAN','ТИХИЙ\nОКЕАН','OCEAN\nSPOKOJNY','PAZIFISCHER\nOZEAN']],[78,-22,['INDIAN\nOCEAN','ИНДИЙСКИЙ\nОКЕАН','OCEAN\nINDYJSKI','INDISCHER\nOZEAN']],[166,18,['PACIFIC\nOCEAN','ТИХИЙ\nОКЕАН','OCEAN\nSPOKOJNY','PAZIFISCHER\nOZEAN']],[5,79,['ARCTIC\nOCEAN','СЕВЕРНЫЙ ЛЕДОВИТЫЙ\nОКЕАН','OCEAN\nARKTYCZNY','ARKTISCHER\nOZEAN']],[20,-52,['SOUTHERN\nOCEAN','ЮЖНЫЙ\nОКЕАН','OCEAN\nPOŁUDNIOWY','SÜDLICHER\nOZEAN']]];
/* свои рисунки украшений, поле ±50 */
const DEC={
 ship:{cut:['M-42 -20 L42 -20 L28 -42 L-30 -42Z','M-32 -22 C-22 -4 -12 22 -3 50 L4 50 C20 32 34 6 36 -22Z'],line:['M-33 -31 H33','M0 -20 V46','M-24 -14 H-4','M4 -14 H31']},
 plane:{cut:['M0 50 C6 50 7 38 7 28 L7 -30 C7 -42 3 -48 0 -50 C-3 -48 -7 -42 -7 -30 L-7 28 C-7 38 -6 50 0 50Z','M5 18 L48 -8 L48 -17 L5 -4Z','M-5 18 L-48 -8 L-48 -17 L-5 -4Z','M4 -30 L20 -40 L20 -47 L4 -41Z','M-4 -30 L-20 -40 L-20 -47 L-4 -41Z'],line:[]},
 whale:{cut:['M-50 -2 C-50 18 -34 26 -14 22 C6 18 16 8 30 10 C36 11 37 20 34 27 C31 34 24 37 18 38 C26 44 36 42 41 35 C46 42 56 43 62 37 C56 35 50 31 49 24 C49 4 38 -16 18 -24 C-8 -34 -50 -28 -50 -2Z'],line:['M-49 -6 C-38 -4 -30 -8 -26 -14','e-28 2 1.6','M-20 -26 C-14 -16 0 -10 14 -12','M-6 -27 C0 -20 10 -17 20 -19']}
};
function compass(){const st=(r,q,n,a0)=>Array.from({length:n*2},(_,i)=>{const a=a0+i*PI/n,R=i%2?q:r;return[R*Math.cos(a),R*Math.sin(a)]});return{cut:union([st(50,8,4,PI/2),st(30,9,4,PI/4),circ(0,0,13)]).concat(),ring:[circ(0,0,27),circ(0,0,21.5).reverse()]}}

/* ---------- замки ---------- */
const F=.62,A0=2*F,H0=F+Math.sqrt((1+F)**2-A0*A0)+1;
function knob(R,e){const f=F*R,a=A0*R,h=(H0-1)*R,g=Math.atan2(h-f,a),p=[[-a,-e]],arc=(x,y,q,s,t,n)=>{for(let i=0;i<=n;i++){const w=s+(t-s)*i/n;p.push([x+q*Math.cos(w),y+q*Math.sin(w)])}};
  arc(-a,f,f,-PI/2,g,10);arc(0,h,R,PI+g,-g,32);arc(a,f,f,PI-g,1.5*PI,10);p.push([a,-e]);return p}
function dove(R,e,r){const w=1.05*R,W=1.65*R,h=1.9*R;let s=union([rect(-40*R,-20*R,40*R,0),[[-w,-1],[w,-1],[w,0],[W,h],[-W,h],[-w,0]]]);s=closing(opening(s,r),r);const p=inter(s,[rect(-W-r*2-1,-e,W+r*2+1,h+9)]);return p.sort((a,b)=>area(b)-area(a))[0]}
const put=(k,x,y,tx,ty,s)=>{const p=k.map(q=>[x+q[0]*tx-q[1]*ty*s,y+q[0]*ty+q[1]*tx*s]);return area(p)<0?p.reverse():p};

/* отрезки прямой внутри области */
function cross(P,v,at){const x=[];for(const p of P)for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[j],b=p[i],u=v?0:1,w=1-u;if((a[u]>at)!==(b[u]>at))x.push(a[w]+(b[w]-a[w])*(at-a[u])/(b[u]-a[u]))}x.sort((a,b)=>a-b);const s=[];for(let i=0;i+1<x.length;i+=2)s.push([x[i],x[i+1]]);return s}

/* делит контур S на части не больше mw×mh и ставит соединения */
function cut(S,o){let q=null;for(let i=0;i<6;i++){q=cut1(S,{...o,res:o.res*(1+i*.45),R:o.R*(1-i*.13),tight:i});if(q.parts.every(p=>{const b=bbox(p.S),w=b[2]-b[0],h=b[3]-b[1];return(w<=o.mw+.5&&h<=o.mh+.5)||(w<=o.mh+.5&&h<=o.mw+.5)}))break}return q}
function cut1(S,o){const leaves=[],cuts=[],mw=o.mw,mh=o.mh,crumb=o.crumb||60;let guard=0;
  let depth=0;const fits=(w,h)=>{const k=depth?(o.res||0)*(o.tight?1.2:.6):0,a=Math.max(20,mw-k),c=Math.max(20,mh-k);return(w<=a&&h<=c)||(w<=c&&h<=a)};
  (function rec(P){const b=bbox(P),w=b[2]-b[0],h=b[3]-b[1],q=o.res||0;if(fits(w,h)||guard++>400){leaves.push(P);return}
    const M=Math.max(20,Math.min(mw,mh)-q*2),Mw=mw>=mh||w<=h?Math.max(20,mw-q*2):M,Mh=Math.max(20,mh-q*2);
    const v=w/Mw>=h/Mh,D=v?w:h,mx=v?Mw:Mh,n=Math.max(2,Math.ceil(D/mx-1e-6)),k=Math.floor(n/2),lo=v?b[0]:b[1];
    const tg=lo+D*k/n+(o.shift||0),a=Math.max(lo+D-(n-k)*mx,lo+D*.12),z=Math.min(lo+k*mx,lo+D*.88);let best=null;
    const st=Math.max(1,(z-a)/70);for(let x=Math.min(a,z);x<=Math.max(a,z)+.01;x+=st){const s=cross(P,v,x),L=s.reduce((t,q)=>t+q[1]-q[0],0),sh=s.filter(q=>q[1]-q[0]<9).length;
      const near=(o.avoid||[]).some(c=>c.v===v&&Math.abs(c.at-x)<o.stag)?80:0;const c=L*.45+s.length*14+sh*45+Math.abs(x-tg)*.22+near;if(!best||c<best.c)best={c,x}}
    const at=best.x,B=1e5,A1=inter(P,[v?rect(-B,-B,at,B):rect(-B,-B,B,at)]),B1=inter(P,[v?rect(at,-B,B,B):rect(-B,at,B,B)]);
    let TA=tree(A1).map(flat),TB=tree(B1).map(flat);const sm=T=>T.filter(t=>areaAll(t)<crumb),bg=T=>T.filter(t=>areaAll(t)>=crumb);const sa=sm(TA),sb=sm(TB);TA=bg(TA);TB=bg(TB);
    const join=(T,cr)=>{for(const c of cr){let ok=false;for(let i=0;i<T.length;i++){const u=union(T[i].concat(c));if(tree(u).length===1){T[i]=u;ok=true;break}}if(!ok&&areaAll(c)>8)T.push(c)}};
    if(TB.length)join(TB,sa);else TA.push(...sa);if(TA.length)join(TA,sb);else TB.push(...sb);
    cuts.push({v,at});const nx=TA.concat(TB);if(nx.length<2){leaves.push(P);return}depth++;nx.forEach(rec);depth--})(S);
  const N=leaves.length,add=leaves.map(()=>[]),sub=leaves.map(()=>[]),bb=leaves.map(l=>bbox(l)),keys=[],plates=[],back=leaves.map(()=>[]),front=leaves.map(()=>[]),seams=[];
  if(N<2)return{parts:[{S,nb:[],back:[],front:[]}],cuts,seams,keys,plates};
  const find=(x,y)=>{for(let i=0;i<N;i++){const b=bb[i];if(x>b[0]&&x<b[2]&&y>b[1]&&y<b[3]&&inside([x,y],leaves[i]))return i}return-1};
  const b=bbox(S),e=.03;for(const c of cuts){const lo=c.v?b[1]:b[0],hi=c.v?b[3]:b[2];let cur=null;const st=.5;for(let t=lo+.25;t<=hi+st;t+=st){let i=c.v?find(c.at-e,t):find(t,c.at-e),j=i<0?-1:c.v?find(c.at+e,t):find(t,c.at+e);if(i===j)i=j=-1;
    if(cur&&(cur.a!==i||cur.b!==j||j<0)){if(cur.t1-cur.t0>1.2)seams.push(cur);cur=null}if(!cur&&i>=0&&j>=0)cur={v:c.v,at:c.at,a:i,b:j,t0:t,t1:t};else if(cur)cur.t1=t}}
  const J=o.joint,r=o.r,used=[];const lock=J==='puzzle'||J==='dove'||J==='bow';
  let made=0,miss=0;seams.forEach((s,ix)=>{const L=s.t1-s.t0,P=(t,d)=>s.v?[s.at+d,t]:[t,s.at+d];s.n=0;
    if(lock){const lo=J==='puzzle'?r*1.06/F:r*1.9,n=Math.max(1,Math.min(5,Math.round(L/o.step)));for(let i=0;i<n;i++){let ok=false;const sl=L/n,wa=s.t0+sl*(i-.1)-8,wb=s.t0+sl*(i+1.1)+8,wd=o.R*5+12,SL=inter(S,[s.v?rect(s.at-wd,wa-wd,s.at+wd,wb+wd):rect(wa-wd,s.at-wd,wb+wd,s.at+wd)]);
        for(let R=Math.max(lo,Math.min(sl*.24,o.R));R>=lo*.999&&!ok&&sl>lo*2.9;R=R>lo*1.001?Math.max(lo,R*.82):0){const k=J==='puzzle'?knob(R,.4):dove(R,.4,r*1.04),mg=Math.max(1.8,R*.42),hw=J==='puzzle'?A0*R:1.65*R+r;
          for(const d of[0,.12,-.12,.25,-.25,.36,-.36]){const t=s.t0+sl*(i+.5+d);if(t-hw<s.t0||t+hw>s.t1)continue;
            for(const f of J==='bow'?[0]:[(ix+i)%2,1-(ix+i)%2]){const dir=f?1:-1,mk=q=>s.v?put(k,s.at,t,0,1,-q):put(k,t,s.at,1,0,q),A=mk(dir),A2=J==='bow'?mk(-dir):null,big=offset(A2?[A,A2]:[A],mg);
              if(areaAll(inter(big,SL))<areaAll(big)*.996||used.some(u=>inter(big,u).length))continue;
              if(J==='bow'){let K=union([A,A2]);keys.push({S:K,at:P(t,0),a:s.a,b:s.b});sub[s.a].push(K);sub[s.b].push(K)}else{const fr=dir>0?s.a:s.b,to=dir>0?s.b:s.a;if(areaAll(inter([A],leaves[to]))<area(A)*.8)continue;add[fr].push([A]);sub[to].push([A])}
              used.push(big);made++;s.n++;ok=true;break}if(ok)break}}if(!ok)miss++}}
    else if(J==='lap'&&L>6){const w=o.lap,band=inter(leaves[s.b],[s.v?rect(s.at-.02,s.t0-1,s.at+w,s.t1+1):rect(s.t0-1,s.at-.02,s.t1+1,s.at+w)]).filter(p=>area(p)>4);const near=band.filter(p=>p.some(q=>Math.abs(q[s.v?0:1]-s.at)<.1));if(near.length){const oth=leaves.some((l,k)=>k!==s.a&&k!==s.b&&over(bbox(near),bb[k])&&areaAll(inter(near,l))>1);if(!oth){add[s.a].push(near);front[s.a].push({v:s.v,at:s.at,w,t0:s.t0-3,t1:s.t1+3,near});back[s.b].push({v:s.v,at:s.at,w,t0:s.t0-3,t1:s.t1+3,near});s.n=1;made++}else miss++}}
    else if(J==='plate'&&L>10){const w=o.plate/2,I=inter(offset(S,-o.pin),[s.v?rect(s.at-w,s.t0,s.at+w,s.t1):rect(s.t0,s.at-w,s.t1,s.at+w)]);for(const t of tree(opening(I,r+1))){if(areaAll(flat(t))>150){plates.push({S:flat(t),a:s.a,b:s.b});s.n=1;made++}}}});
  const g=(o.gap||0)/2;return{cuts,seams,keys:keys.map(k=>({...k,S:offset(k.S,-g)})),plates,made,miss,parts:leaves.map((l,i)=>{let P=l;if(J==='lap')P=add[i].length?union(P.concat(...add[i])):P;else{if(add[i].length)P=union(P.concat(...add[i]));if(sub[i].length)P=diff(P,union(sub[i].flat()))}
    if(g)P=offset(P,-g);const T=tree(P).sort((a,b)=>areaAll(flat(b))-areaAll(flat(a)));return{S:T.length?flat(T[0]):[],nb:[...new Set(seams.filter(s=>s.a===i||s.b===i).map(s=>s.a===i?s.b:s.a))],back:back[i],front:front[i]}})}}

/* ---------- растр ---------- */
function fill(ps,W,H,c,x0,y0,cb){const b=bbox(ps),r0=Math.max(0,Math.floor((b[1]-y0)/c)),r1=Math.min(H-1,Math.ceil((b[3]-y0)/c));const E=[];for(const p of ps)for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[j],q=p[i];if(a[1]!==q[1])E.push(a[1]<q[1]?[a[1],q[1],a[0],(q[0]-a[0])/(q[1]-a[1])]:[q[1],a[1],q[0],(a[0]-q[0])/(a[1]-q[1])])}
  E.sort((a,b)=>a[0]-b[0]);let k=0,act=[];for(let y=r0;y<=r1;y++){const Y=y0+(y+.5)*c;while(k<E.length&&E[k][0]<=Y)act.push(E[k++]);act=act.filter(e=>e[1]>Y);const xs=act.map(e=>e[2]+(Y-e[0])*e[3]).sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2){const a=Math.max(0,Math.ceil((xs[i]-x0)/c-.5)),z=Math.min(W-1,Math.floor((xs[i+1]-x0)/c-.5));if(a<=z)cb(y,a,z)}}}
/* самая «глубокая» точка фигуры */
function pole(S){const b=bbox(S),w=b[2]-b[0],h=b[3]-b[1];const E=[];for(const p of S)for(let i=0,j=p.length-1;i<p.length;j=i++)E.push([p[j],p[i]]);const st=Math.max(1,Math.floor(E.length/400));
  const D=(x,y)=>{if(!inside([x,y],S))return-1;let m=1e9;for(let i=0;i<E.length;i+=st){const[a,q]=E[i],dx=q[0]-a[0],dy=q[1]-a[1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/l)):0,d=(a[0]+t*dx-x)**2+(a[1]+t*dy-y)**2;if(d<m)m=d}return Math.sqrt(m)};
  let B=[S[0][0][0],S[0][0][1],0],s=Math.max(w,h)/12;for(let y=b[1]+s/3;y<b[3];y+=s)for(let x=b[0]+s/3;x<b[2];x+=s){const d=D(x,y);if(d>B[2])B=[x,y,d]}for(let i=0;i<3;i++){s/=2.5;const q=B;for(let a=-2;a<=2;a++)for(let c=-2;c<=2;c++){const x=q[0]+a*s,y=q[1]+c*s,d=D(x,y);if(d>B[2])B=[x,y,d]}}return B}

/* ---------- надписи: у каждой есть своё место, поворот и размер, их можно менять без полного пересчёта ---------- */
const labSet=(l,v,o)=>{v=v||{};l.x=v.x==null?l.x0:l.ax!=null?l.ax+v.x:v.x*o.w;l.y=v.y==null?l.y0:l.ax!=null?l.ay+v.y:v.y*o.h;l.r=v.r==null?l.r0:v.r;l.k=v.k||1;l.del=!!v.del;l.off=l.del||(v.off==null?l.off0:v.off)};
const labT=l=>{const c=Math.cos(l.r*RAD)*l.k,s=Math.sin(l.r*RAD)*l.k;return p=>[l.x+p[0]*c-p[1]*s,l.y+p[0]*s+p[1]*c]};
const labBox=(l,m=.4)=>{const a=l.w/2+m,b=l.h/2+m;return[[-a,-b],[a,-b],[a,b],[-a,b]].map(labT(l))};
const LK=['panel','island','country'];
function engrave(p,R){const dead=new Set(R.labels.filter(l=>l.del).map(l=>l.id));const lb=R.lb||(R.lb=R.lines.map(l=>bbox([l.p]))),S=offset(p.S,-.35),A=R.labels.filter(l=>!l.off&&!l.lift).map(l=>({l,q:labBox(l,.5)})).filter(a=>over(bbox([a.q]),p.b));p.E=[];
  for(const k of['b','r','t']){let L=R.lines.filter((l,i)=>l.k===k&&over(lb[i],p.b)&&!(l.d&&dead.has(l.d)));if(k==='t')L=L.concat(A.flatMap(({l})=>l.P.map(q=>({p:q.p.map(labT(l)),c:q.c}))));if(!L.length)continue;let Q=S;if((k==='r'||R.clipB&&k==='b')&&A.length)Q=diff(S,union(A.map(a=>area(a.q)<0?a.q.slice().reverse():a.q)));clipLines(L,Q).forEach(q=>p.E.push({p:k==='t'?q:rdp(q,.05),c:0,k}))}}
/* применяет правки надписей к готовому расчёту, возвращает изменённые детали */
function labels(R,ov,lift){const B=[];for(const l of R.labels){const a=JSON.stringify([l.x,l.y,l.r,l.k,l.off,!!l.lift,l.del]),was=labBox(l,1);labSet(l,ov&&ov[l.id],R.o);l.lift=l.id===lift;if(JSON.stringify([l.x,l.y,l.r,l.k,l.off,l.lift,l.del])!==a)B.push(...(l.ax!=null?[[l.ax-2,l.ay-2,l.ax+2,l.ay+2]]:[]),bbox([was]),bbox([labBox(l,1)]))}
  return B.length?R.parts.filter(p=>LK.includes(p.kind)&&B.some(b=>over(b,p.b))).map(p=>{engrave(p,R);return p}):[]}

/* ---------- главный расчёт ---------- */
const DEF={name:'Карта мира',region:'world',proj:'auto',w:1200,h:800,ant:true,lang:0,style:'solid',tones:5,relief:false,nC:150,borders:true,regions:true,adm:true,admLv:'small',admNames:true,names:true,nCity:40,caps:false,cityNames:true,txt:3,lakes:'cut',minIsl:9,glue:1.2,neck:4,
 joint:'puzzle',gap:.2,R:9,step:75,lap:14,plate:46,mount:'raise',led:true,rise:18,inset:14,ring:14,ledW:9.6,volt:12,hold:7,T:6,Tb:4,Ts:9,fw:400,fh:400,mg:8,d:2,grain:false,ownIsl:true,oceans:'plate',ships:2,planes:3,whale:1,compass:true,off:[],lab:{}};
const dec=(a,cb)=>{let x=0,y=0;const o=[];for(let i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];o.push([x/1000,y/1000])}return o};

const CACHE={};
function build(W,opt,say=()=>{}){const o={...DEF,...opt},r=o.d/2,warn=[],t0=Date.now();
  say('Читаю карту',.04);
  /* 1. Выбор стран */
  const reg=o.region,one=reg[0]==='c'&&reg[1]===':'?reg.slice(2):null,world=reg==='world',box={EU:[-25,34,60,72],AS:[25,-11,191,78],OC:[110,-50,181,2],NA:[-170,7,-10,84],AF:[-26,-36,58,38],SA:[-82,-57,-34,13]}[reg];
  const grpOf=(c,id)=>c==='EU'||c==='AS'?'EA':id==='PNG'?'EA':c;
  if(one)o.style='solid';
  const items=[];W.countries.forEach((c,i)=>{if(one&&c.id!==one)return;for(const g of c.g){const cc=g.c||c.c,G=g.r||g;if(cc==='AN'){if(world&&o.ant&&c.id==='ATA')items.push({i,k:'AN',g:G.map(a=>dec(a))});continue}
      if(!world&&!one){if(reg==='EU'){if(cc!=='EU'&&!['TUR','CYP','GEO','ARM','AZE'].includes(c.id))continue}else if(reg==='AS'){if(cc!=='AS'&&c.id!=='RUS')continue}else if(cc!==reg)continue}
      if(one&&g.c)continue;let P=G.map(a=>dec(a));
      if(box){const b=bbox([P[0]]);if(b[0]>=box[2]||b[2]<=box[0]||b[1]>=box[3]||b[3]<=box[1])continue;if(b[0]<box[0]||b[2]>box[2]||b[1]<box[1]||b[3]>box[3]){P=inter(union(P,true),[rect(...box)]);if(!P.length)continue}}
      items.push({i,k:world?grpOf(cc,c.id):'X',g:P})}});
  /* одна страна: подробный контур из областей */
  const AD=one&&W.adm&&W.adm[one],unit=[];let mainB=null;
  if(AD){const ci=W.countries.findIndex(c=>c.id===one);let m=null,ma=0;for(const t of items){const a=Math.abs(area(t.g[0]));if(a>ma){ma=a;m=t}}if(m)mainB=bbox([m.g[0]]);
    const arcs=AD.a.map(a=>{let x=0,y=0;const o=[];for(let i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];o.push([x/1e4,y/1e4])}return o}),ring=R=>{const o=[];for(const k of R){const a=k<0?arcs[~k].slice().reverse():arcs[k];o.push(...(o.length?a.slice(1):a))}o.pop();return o};
    items.length=0;for(const[u,P]of AD.g)items.push({i:ci,k:'X',u,g:P.map(ring).filter(r=>r.length>2)});for(let i=items.length-1;i>=0;i--)if(!items[i].g.length)items.splice(i,1)}
  if(one&&items.length>1){const A=items.map(t=>Math.abs(area(t.g[0]))),m=Math.max(...A),B=mainB||bbox([items[A.indexOf(m)].g[0]]),w=Math.max(B[2]-B[0],B[3]-B[1]);for(let i=items.length-1;i>=0;i--){const b=bbox([items[i].g[0]]);if(b[0]>B[2]+w*.6||b[2]<B[0]-w*.6||b[1]>B[3]+w*.6||b[3]<B[1]-w*.6)items.splice(i,1)}}
  if(!items.length)return{err:'Для этого региона нет контуров'};
  /* 2. Проекция под нужный размер */
  let lon0=1e9,lon1=-1e9,la0=1e9,la1=-1e9;for(const t of items)if(t.k!=='AN')for(const q of t.g[0]){lon0=Math.min(lon0,q[0]);lon1=Math.max(lon1,q[0]);la0=Math.min(la0,q[1]);la1=Math.max(la1,q[1])}
  const antH=world&&o.ant?o.h*.085:0,antG=antH?o.h*.02:0,H1=o.h-antH-antG;let raw,kk=null;
  if(world){if(o.proj==='nat')raw=(l,f)=>natE((l-11)*RAD,f*RAD);else{const R=H1/o.w,span=(lon1-lon0)*RAD,rat=k=>(mY(k,la1*RAD)-mY(k,la0*RAD))/span;let a=.02,b=1;for(let i=0;i<40;i++){const m=(a+b)/2;rat(m)<R?a=m:b=m}kk=(a+b)/2;raw=(l,f)=>[l*RAD,mY(kk,Math.min(f,la1)*RAD)]}}
  else raw=(l,f)=>laea((lon0+lon1)/2*RAD,(la0+la1)/2*RAD)(l*RAD,f*RAD);
  const mainP=items.filter(t=>t.k!=='AN').map(t=>t.g[0].map(q=>raw(q[0],q[1]))),bR=bbox(mainP),s=Math.min((o.w-5)/(bR[2]-bR[0]),(H1-4)/(bR[3]-bR[1])),ox=(o.w-(bR[2]-bR[0])*s)/2-bR[0]*s,oy=antH+antG+(H1-(bR[3]-bR[1])*s)/2-bR[1]*s;
  const pj=(l,f)=>{const q=raw(l,f);return[q[0]*s+ox,q[1]*s+oy]},antX0=o.w*.24,antW=o.w*.5,pa=(l,f)=>[antX0+(l+180)/360*antW,2+Math.max(0,(Math.max(f,-84)+84)/(84-64)*(antH-2))];
  const q0=Math.max(.22,Math.max(o.w,o.h)/5200),rep=new Map(),snap=(p)=>{const k=Math.round(p[0]/q0)+','+Math.round(p[1]/q0);let v=rep.get(k);if(!v){v=[p[0],p[1],k];rep.set(k,v)}return v};
  const ringOf=(g,f)=>{const o=[];for(const p of g){const v=snap(f(p[0],p[1]));if(!o.length||o[o.length-1]!==v)o.push(v)}while(o.length>1&&o[0]===o[o.length-1])o.pop();return o};
  say('Строю берега и границы',.1);
  const N=W.countries.length,shape=new Map(),edges=new Map(),uEdge=new Map();
  for(const t of items){const f=t.k==='AN'?pa:pj,R=t.g.map(g=>ringOf(g,f)).filter(p=>p.length>2);if(!R.length)continue;const id=t.i;if(!shape.has(id))shape.set(id,{i:id,k:world?grpOf(W.countries[id].c,W.countries[id].id):'X',raw:[]});const UR=union(R,true);shape.get(id).raw.push(...UR);if(t.u!=null)(unit[t.u]=unit[t.u]||[]).push(...UR);
    for(const p of R)for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[j][2],b=p[i][2],k=a<b?a+'|'+b:b+'|'+a;let e=edges.get(k);if(!e)edges.set(k,e={a:p[j],b:p[i],o:[]});if(!e.o.includes(id))e.o.push(id);if(t.u!=null){let e=uEdge.get(k);if(!e)uEdge.set(k,e={a:p[j],b:p[i],o:[]});const v=o.admLv==='big'&&AD.r?AD.r[t.u]:t.u;if(!e.o.includes(v))e.o.push(v)}}}
  for(const c of shape.values()){c.S=union(c.raw);c.a=areaAll(c.S);c.k=c.k||'X'}
  const chain=E=>{const m=new Map(),ad=(p,e)=>{let l=m.get(p);if(!l)m.set(p,l=[]);l.push(e)};E.forEach(e=>{e.u=0;ad(e.a,e);ad(e.b,e)});const out=[],go=(p,e)=>{const L=[p];while(e){e.u=1;p=e.a===p?e.b:e.a;L.push(p);const n=m.get(p);e=n.length===2?n.find(x=>!x.u):null}out.push({p:L.map(q=>[q[0],q[1]]),c:0})};for(const[p,l]of m)if(l.length!==2)l.forEach(e=>!e.u&&go(p,e));E.forEach(e=>!e.u&&go(e.a,e));return out};
  /* 3. Какие страны показываем; остальные вливаются в соседей */
  const list=[...shape.values()].sort((a,b)=>b.a-a.a),x0_=0;
  const nbLen=new Map();for(const e of edges.values())if(e.o.length===2){const L=hyp(e.a[0]-e.b[0],e.a[1]-e.b[1]);for(const[x,y]of[[e.o[0],e.o[1]],[e.o[1],e.o[0]]]){let m=nbLen.get(x);if(!m)nbLen.set(x,m=new Map());m.set(y,(m.get(y)||0)+L)}}
  const show=new Set(list.filter(c=>c.k!=='AN').slice(0,Math.max(1,o.nC)).map(c=>c.i));if(world&&o.ant)list.filter(c=>c.k==='AN').forEach(c=>show.add(c.i));
  const kOf=i=>shape.get(i).k,vis=new Map(list.map(c=>[c.i,c.i]));// границы рисуются все; счётчик стран управляет подписями и отдельными деталями
  const borderLines=o.borders?chain([...edges.values()].filter(e=>e.o.length===2&&vis.get(e.o[0])!==vis.get(e.o[1])&&kOf(e.o[0])===kOf(e.o[1])).map(e=>({a:e.a,b:e.b,o:e.o}))):[];
  /* 4. Суша по материкам: берег сглажен под фрезу, тонкие места усилены */
  say('Сглаживаю берег под фрезу',.2);
  const lakes=o.lakes==='none'?[]:W.lakes.map(l=>({n:l.n,P:l.g.map(g=>ringOf(dec(g),pj)).filter(p=>p.length>2)})).filter(l=>l.P.length).map(l=>({n:l.n,P:union(l.P,true)})).filter(l=>areaAll(l.P)>Math.max(30,o.d*o.d*7));
  const lakeR=lakes.flatMap(l=>l.P),cr=Math.max(r*1.03,o.glue/2),groups=[],nk=o.neck/2;let done=[];
  const order=['EA','NA','AF','SA','OC','AN','X'];
  const lite=(P,t)=>P.filter(p=>Math.abs(area(p))>1.6).map(p=>C.rdpC(p,t));const each=(U,f)=>tree(U).flatMap(t=>{const S=flat(t);return areaAll(S)<2?[]:f(S)}),solid=(U,cr)=>{U=lite(closing(lite(U,.16),cr),.08);return each(U,solidC)},solidC=U=>{const op=opening(U,nk*.97),thin=diff(U,offset(op,.05)).filter(p=>area(p)>1.2);if(thin.length)U=union(U.concat(offset(thin,nk*.8)));U=opening(U,nk*.9);return closing(U,r*1.03)};
  const ck=JSON.stringify([reg,o.proj,o.w,o.h,o.ant,o.lakes,o.glue,o.neck,o.minIsl,o.d,!!AD]),hit=CACHE.k===ck?CACHE.v:null;
  for(const k of order){const cs=list.filter(c=>c.k===k);if(!cs.length)continue;if(hit){groups.push({k,cs,comps:hit[k]});continue}let U=union(cs.flatMap(c=>c.S));if(o.lakes==='cut'&&k!=='AN'&&lakeR.length)U=diff(U,opening(closing(lakeR,r),r*1.05));
    U=solid(U,cr);if(done.length)U=opening(diff(U,offset(done,.15)),r);
    const comps=tree(U).map(t=>[t.o,...t.h.filter(h=>offset([h.slice().reverse()],-r*1.15).length&&-area(h)>9)]).filter(S=>{const a=areaAll(S),b=bbox([S[0]]);return Math.max(b[2]-b[0],b[3]-b[1])>=o.minIsl&&a>=o.minIsl*o.minIsl*.28}).sort((a,b)=>areaAll(b)-areaAll(a));
    done=done.concat(comps.flat());groups.push({k,cs,comps})}
  if(!hit){CACHE.k=ck;CACHE.v=Object.fromEntries(groups.map(g=>[g.k,g.comps]))}
  /* растр: какая страна и суша ли */
  const c0=Math.max(.7,Math.max(o.w,o.h)/1700),RW=Math.ceil(o.w/c0)+2,RH=Math.ceil(o.h/c0)+2,cc=new Int16Array(RW*RH).fill(-1),land=new Uint8Array(RW*RH),occ=new Uint8Array(RW*RH);
  for(const c of list)fill(c.S,RW,RH,c0,0,0,(y,a,z)=>cc.fill(vis.get(c.i),y*RW+a,y*RW+z+1));
  const cell=(x,y)=>{const a=Math.floor(x/c0),b=Math.floor(y/c0);return a<0||b<0||a>=RW||b>=RH?-1:b*RW+a};
  const inv=[];/* части острова: имена */
  const islP=world?ISL.map(q=>[...pj(q[0],q[1]),q[2]]):ISL.map(q=>[...pj(q[0],q[1]),q[2]]);
  const comps=[];for(const g of groups)g.comps.forEach((S,n)=>{const p=pole(S);let own=cc[cell(p[0],p[1])];if(own==null||own<0){let bd=1e9;for(const c of g.cs)for(const q of c.S){const d=(q[0][0]-p[0])**2+(q[0][1]-p[1])**2;if(d<bd){bd=d;own=vis.get(c.i)}}}
      const a=areaAll(S),b=bbox(S),big=n===0&&(world||!one)&&a>2500*(o.w/1200)**2||g.k==='AN'&&a>800;let nm=null;const is=islP.find(q=>q[0]>b[0]&&q[0]<b[2]&&q[1]>b[1]&&q[1]<b[3]&&inside(q,S));
      if(big&&g.k!=='X')nm=GN[g.k][1];else if(one&&n===0)nm=W.countries[own].n[1];else if(is)nm=is[2];else nm=W.countries[own]?W.countries[own].n[1]+(big?'':', остров'):'Остров';
      if(reg.length===2&&n===0)nm={EU:'Европа',AS:'Азия',AF:'Африка',NA:'Северная Америка',SA:'Южная Америка',OC:'Австралия'}[reg];
      const key=g.k+':'+Math.round(p[0]/o.w*200)+':'+Math.round(p[1]/o.h*200);comps.push({k:g.k,S,p,a,b,own,nm,big:big||n===0&&!world,key,off:o.off.includes(key)})});
  const live=comps.filter(c=>!c.off);
  if(!live.length)return{err:'Все детали убраны'};
  for(const c of live)fill(c.S,RW,RH,c0,0,0,(y,a,z)=>land.fill(1,y*RW+a,y*RW+z+1));
  /* 5. Деление на детали */
  say('Делю на детали и ставлю соединения',.35);
  const parts=[],spare=2*(o.mg+o.d*.6),mw=o.fw-spare,mh=o.fh-spare,res=o.joint==='lap'?o.lap/2+1:o.joint==='puzzle'||o.joint==='dove'?Math.min(o.R*2.4,mw*.09):1;
  if(mw<60||mh<60)return{err:'Поле станка слишком маленькое'};
  const cutO=x=>({mw,mh,r,gap:o.gap,joint:o.joint,R:o.R,step:o.step,lap:o.lap,plate:o.plate,pin:Math.max(5,o.inset*.45),res,crumb:Math.max(60,o.minIsl**2),stag:25,...x});
  const cnt={},num=k=>(cnt[k]=(cnt[k]||0)+1),push=p=>{parts.push(p);return p};let joints=0,missJ=0;const mos=o.style==='mosaic',seamL=[];
  const code={EA:'EA',AF:'AF',NA:'NA',SA:'SA',OC:'AU',AN:'AN',X:'M'};
  const addCut=(q,mk)=>{const off=parts.length;q.parts.forEach((p,i)=>mk(p,i));joints+=q.made||0;missJ+=q.miss||0;q.parts.forEach((p,i)=>{const me=parts[off+i];if(me)me.nb=p.nb.map(j=>parts[off+j]&&parts[off+j].id).filter(Boolean)});
    q.seams.forEach(s=>seamL.push(s.v?[[s.at,s.t0],[s.at,s.t1]]:[[s.t0,s.at],[s.t1,s.at]]));
    q.keys.forEach(k=>push({id:'K-'+num('K'),kind:'key',m:'face',name:'Ключ-бабочка',S:k.S,nb:[parts[off+k.a].id,parts[off+k.b].id]}));q.plates.forEach(k=>push({id:'N-'+num('N'),kind:'plate',m:'spacer',name:'Накладка сзади',S:k.S,nb:[parts[off+k.a].id,parts[off+k.b].id]}))};
  let vis2=null;
  if(!mos){for(const c of live){const q=cut(c.S,cutO({}));addCut(q,(p)=>{const pan=c.big||q.parts.length>1;push({id:pan?code[c.k]+'-'+num(c.k):'I-'+num('I'),kind:pan?'panel':'island',m:'face',name:c.nm,comp:c.key,S:p.S,front:p.front,back:p.back})})}}
  else{ /* цветная мозаика: подложка материка + страны сверху */
    const smap=new Map();for(const c of list){const v=vis.get(c.i);if(!smap.has(v))smap.set(v,{v,k:c.k,S:[]});smap.get(v).S.push(...c.S)}for(const m of smap.values()){m.S=union(m.S);m.a=areaAll(m.S)}
    const u2=new Map([...smap.keys()].map(v=>[v,v])),rt=v=>{while(u2.get(v)!==v)v=u2.get(v);return v},nb2=new Map();for(const[a,m]of nbLen)for(const[b,L]of m){const x=vis.get(a),y=vis.get(b);if(x===y)continue;if(!nb2.has(x))nb2.set(x,new Map());nb2.get(x).set(y,(nb2.get(x).get(y)||0)+L)}
    const sm=[...smap.values()].sort((a,b)=>a.a-b.a),minA=Math.max(70,o.d*o.d*18);for(const m of sm){const op=opening(m.S,Math.max(r*1.6,2)),oa=areaAll(op);if(show.has(m.v)&&oa>=minA&&oa>m.a*.72)continue;const n=nb2.get(m.v);if(!n)continue;const t=[...n].filter(([j])=>rt(j)!==rt(m.v)&&smap.get(j).k===m.k).sort((a,b)=>b[1]*(smap.get(b[0]).a>minA?3:1)-a[1]*(smap.get(a[0]).a>minA?3:1))[0];if(t)u2.set(rt(m.v),rt(t[0]))}
    vis2=v=>rt(v);const mg=new Map();for(const m of smap.values()){const t=rt(m.v);if(!mg.has(t))mg.set(t,{v:t,k:m.k,S:[]});mg.get(t).S.push(...m.S)}
    const M=[...mg.values()].sort((a,b)=>areaAll(b.S)-areaAll(a.S));/* раскраска */
    const adj=new Map(M.map(m=>[m.v,new Set()]));for(const[a,n]of nb2)for(const[b]of n){const x=rt(a),y=rt(b);if(x!==y&&adj.has(x)&&adj.has(y)){adj.get(x).add(y);adj.get(y).add(x)}}
    const col=new Map(),use=Array(o.tones).fill(0);M.slice().sort((a,b)=>adj.get(b.v).size-adj.get(a.v).size||areaAll(b.S)-areaAll(a.S)).forEach(m=>{const bad=new Set([...adj.get(m.v)].map(x=>col.get(x)));let b=-1;for(let k=0;k<o.tones;k++)if(!bad.has(k)&&(b<0||use[k]<use[b]))b=k;if(b<0)b=m.v%o.tones;use[b]+=Math.sqrt(areaAll(m.S));col.set(m.v,b)});
    let i0=0;for(const c of live){say('Вырезаю страны: '+c.nm,.35+.2*(i0++/live.length));
      if(c.big||c.a>1500){const B=opening(offset(c.S,-2.2),Math.max(r*1.05,2.5));for(const t of tree(B)){const S=flat(t);if(areaAll(S)<120)continue;const q=cut(S,cutO({shift:Math.min(45,mw*.14)}));addCut(q,p=>push({id:'B-'+num('B'),kind:'base',m:'base',name:'Подложка: '+c.nm,comp:c.key,S:p.S,front:p.front,back:p.back}))}}
      const seen=new Map();let sn=0;fill(c.S,RW,RH,c0,0,0,(y,a,z)=>{for(let x=a;x<=z;x++){const v=cc[y*RW+x];if(v>=0){const t=rt(v);seen.set(t,(seen.get(t)||0)+1);sn++}}});const top=[...seen].sort((a,b)=>b[1]-a[1])[0],solo=top&&(c.a<minA*2||top[1]>sn*.985)?mg.get(top[0]):null;
      const tiles=[];if(!solo)(function sp(P,d){const b=bbox(P);if(!P.length)return;if(!d||P.reduce((s,p)=>s+p.length,0)<500){tiles.push({b,P});return}const v=b[2]-b[0]>b[3]-b[1],m=v?(b[0]+b[2])/2:(b[1]+b[3])/2;sp(inter(P,[v?rect(b[0]-1,b[1]-1,m,b[3]+1):rect(b[0]-1,b[1]-1,b[2]+1,m)]),d-1);sp(inter(P,[v?rect(m,b[1]-1,b[2]+1,b[3]+1):rect(b[0]-1,m,b[2]+1,b[3]+1)]),d-1)})(c.S,5);
      const loc=b=>tiles.filter(t=>over(t.b,b,1)).flatMap(t=>t.P),nearP=(L,P)=>{const b=bbox(P);return L.filter(q=>over(q.b,b,.1)).flatMap(q=>q.P)};
      const cand=solo?[]:M.filter(m=>m.k===c.k&&over(m.bb||(m.bb=bbox(m.S)),c.b)&&seen.has(m.v)),G=solo?[{m:solo,I:c.S}]:cand.map(m=>{const Q=offset(closing(m.S,.3),.05);return{m,I:inter(Q,loc(bbox(Q)))}}).filter(x=>areaAll(x.I)>1);
      let taken=[];const tk=[],big=G.filter(x=>areaAll(x.I)>=minA*.6).sort((a,b)=>areaAll(b.I)-areaAll(a.I));const ent=big.length?big:[{m:G[0]?G[0].m:M[0],I:c.S}];
      const pcs=ent.map((x,i)=>{let P=i===ent.length-1&&ent.length===1?c.S:solid2(x.I,r);if(tk.length)P=diff(P,nearP(tk,P));P=opening(P,r*1.2);if(P.length)tk.push({b:bbox(P),P});return{m:x.m,P}});taken=union(tk.flatMap(q=>q.P));
      /* остатки (вода между страной и сглаженным берегом, крошки) отдаём соседу */
      const rest=pcs.length<2?[]:opening(diff(c.S,taken),.4);for(const t of tree(rest)){const R=flat(t);if(areaAll(R)<1.5)continue;const gR=offset(R,.3);let b=null,ba=0;const gb=bbox(gR);for(const x of pcs){if(!x.P.length||!over(x.bb||(x.bb=bbox(x.P)),gb))continue;const a=areaAll(inter(gR,x.P));if(a>ba){ba=a;b=x}}if(b){b.P=union(b.P.concat(gR));b.bb=null}}
      const T2=[];if(pcs.length>1)for(const x of pcs){let P=inter(x.P,loc(bbox(x.P)));if(T2.length)P=diff(P,nearP(T2,P));P=closing(opening(P,r*1.1),r*1.02);if(T2.length)P=diff(P,nearP(T2,P));if(P.length)T2.push({b:bbox(P),P});x.P=P}
      for(const x of pcs)for(const t of tree(x.P)){const S=[t.o,...t.h.filter(h=>-area(h)>9)],a=areaAll(S);if(a<Math.max(25,o.d*o.d*4))continue;const cn=W.countries[x.m.v],lone=pcs.length===1,q=cut(S,cutO({joint:o.joint==='puzzle'||o.joint==='dove'?o.joint:'butt'}));
        addCut(q,p=>{const e=push({id:lone&&!c.big?'I-'+num('I'):code[c.k]+'-'+num(c.k),kind:lone&&!c.big?'island':'country',m:'face',col:col.get(x.m.v),name:lone&&!c.big?c.nm:cn.n[1],comp:c.key,S:p.S,front:[],back:[]});
          if(o.relief&&!lone&&col.get(x.m.v)%2===1){const L=opening(offset(p.S,-2),Math.max(r*1.05,1.5));for(const t of tree(L)){if(areaAll(flat(t))>40)push({id:'L-'+num('L'),kind:'lift',m:'base',name:'Подъём под '+e.id,S:flat(t),nb:[e.id]})}e.up=1}})}}}
  function solid2(S,r){return opening(closing(S,r*1.03),r*1.03)}
  /* 6. Надписи */
  say('Расставляю надписи и города',.58);
  const lines=[],LB=[],ov=(o.lab||{})[reg]||{},LG=o.lang;const add=(L,z,k)=>L.forEach(q=>lines.push({p:q.p,c:q.c,k}));
  add(borderLines,0,'b');
  if(o.lakes==='line')lakes.forEach(l=>l.P.forEach(p=>lines.push({p,c:1,k:'b'})));
  if(AD&&o.adm)add(chain([...uEdge.values()].filter(e=>e.o.length>1)),0,'b');
  if(o.regions&&!one){const E=new Map();W.regions.forEach((a,n)=>{const ci=W.countries.findIndex(c=>c.id===a.c);if(!shape.has(ci))return;if(shape.get(ci).a<900)return;for(const G of a.g){const P=G.map(g=>dec(g));for(const R of P.map(g=>ringOf(g,pj)))if(R.length>2)for(let i=0,j=R.length-1;i<R.length;j=i++){const x=R[j][2],y=R[i][2],k=x<y?x+'|'+y:y+'|'+x;let e=E.get(k);if(!e)E.set(k,e={a:R[j],b:R[i],o:[]});if(!e.o.includes(n))e.o.push(n)}}});
    add(chain([...E.values()].filter(e=>e.o.length===2)),0,'r')}
  const mark=(x0,y0,x1,y1)=>{const a=Math.max(0,Math.floor(x0/c0)),b=Math.min(RW-1,Math.ceil(x1/c0)),c=Math.max(0,Math.floor(y0/c0)),d=Math.min(RH-1,Math.ceil(y1/c0));for(let y=c;y<=d;y++)occ.fill(1,y*RW+a,y*RW+b+1)};
  const SB=['puzzle','dove'].includes(o.joint)?Math.ceil(o.R*2.3/c0):1,seamR=new Uint8Array(RW*RH);for(const[a,b]of seamL){const n=Math.ceil(hyp(a[0]-b[0],a[1]-b[1])/c0)+1;for(let i=0;i<=n;i++){const k=cell(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n);if(k>=0)for(let u=-SB;u<=SB;u++)for(let v=-SB;v<=SB;v++)seamR[k+u+v*RW]=1}}
  const isl2=new Map();const wOf=(s,h,sp)=>{const g=strokeText(s,h,{sp}),b=bbox(g.paths.map(q=>q.p));return{g,w:b[2]-b[0],h:b[3]-b[1],b}};
  function fitText(ok,bb,strs,hMax,hMin,ctr){const x0=Math.max(1,Math.floor(bb[0]/c0)),y0=Math.max(1,Math.floor(bb[1]/c0)),x1=Math.min(RW-2,Math.ceil(bb[2]/c0)),y1=Math.min(RH-2,Math.ceil(bb[3]/c0)),w=x1-x0+1,h=y1-y0+1;if(w<3||h<3)return null;const S=new Int32Array((w+1)*(h+1));for(let y=0;y<h;y++){let a=0;for(let x=0;x<w;x++){a+=ok((y+y0)*RW+x+x0)?1:0;S[(y+1)*(w+1)+x+1]=S[y*(w+1)+x+1]+a}}
    const full=(a,b,W,H)=>S[(b+H)*(w+1)+a+W]-S[b*(w+1)+a+W]-S[(b+H)*(w+1)+a]+S[b*(w+1)+a]===W*H;
    for(let H=hMax;H>=hMin*.999;H=H>hMin*1.001?Math.max(hMin,H*.86):0)for(const st of strs){const t=wOf(st.s,H,st.sp);const W0=Math.ceil(t.w/c0)+1,H0=Math.ceil(t.h/c0)+1;for(const v of st.rot?[0,1]:[0]){const ww=v?H0:W0,hh=v?W0:H0;if(ww>w||hh>h)continue;let bst=null;const sx=Math.max(1,Math.floor((w-ww)/70)),sy=Math.max(1,Math.floor((h-hh)/70));
          for(let y=0;y+hh<=h;y+=sy)for(let x=0;x+ww<=w;x+=sx)if(full(x,y,ww,hh)){const X=(x+x0+ww/2)*c0,Y=(y+y0+hh/2)*c0,d=hyp(X-ctr[0],(Y-ctr[1])*1.4);if(!bst||d<bst.d)bst={d,X,Y}}
          if(bst)return{...bst,H,t,v,ww:ww*c0,hh:hh*c0}}}return null}
  const drawT=(f,id,kind,s,at,off)=>{const l={id,kind,s,x0:f.X,y0:f.Y,r0:f.v?90:0,off0:!!off,w:f.t.w,h:f.t.h,P:f.t.g.paths.map(q=>({p:q.p,c:q.c})),...(at?{ax:at[0],ay:at[1]}:{})};labSet(l,ov[id],o);LB.push(l);if(!off)mark(f.X-f.ww/2,f.Y-f.hh/2,f.X+f.ww/2,f.Y+f.hh/2);if(ov[id]&&!l.off){const b=bbox([labBox(l)]);mark(...b)}};
  const pcid=new Int16Array(RW*RH).fill(-1);if(mos)parts.forEach((p,i)=>{if(p.kind==='country'||p.kind==='island')fill(p.S,RW,RH,c0,0,0,(y,a,z)=>pcid.fill(i,y*RW+a,y*RW+z+1))});
  let named=0,admNamed=0;const plq=AD&&o.adm&&o.admNames;if(o.names&&!plq){const vs=[...new Set(list.map(c=>vis.get(c.i)))];const by=new Map(vs.map(v=>[v,[]]));list.forEach(c=>by.get(vis.get(c.i)).push(...c.S));
    for(const v of vs){const c=W.countries[v];if(!show.has(v))continue;const P=by.get(v);let m=P[0];if(!m)continue;P.forEach(p=>{if(area(p)>area(m))m=p});const bb=bbox([m]),a=area(m),ctr=[0,0];if(a<14)continue;let n=0;for(let y=Math.floor(bb[1]/c0);y<bb[3]/c0;y+=2)for(let x=Math.floor(bb[0]/c0);x<bb[2]/c0;x+=2){const k=y*RW+x;if(cc[k]===v&&land[k]){ctr[0]+=x*c0;ctr[1]+=y*c0;n++}}if(!n)continue;ctr[0]/=n;ctr[1]/=n;
      const s=c.id==='ATA'?GN.AN[LG]:c.n[LG]||c.n[0],hm=Math.max(o.txt,Math.min(Math.sqrt(a)*.15,o.w*(world?.014:.022))),two=s.includes(' ')?s.replace(/\s+(?=\S*$)/,'\n'):null,strs=[{s,sp:a>9000?14:0,rot:0},{s,rot:1}];if(two)strs.push({s:two});
      const E=k=>cc[k]===v&&land[k]&&land[k+1]&&land[k-1]&&land[k+RW]&&land[k-RW]&&!occ[k]&&(!mos||pcid[k]>=0),E2=k=>E(k)&&!seamR[k];
      let f=fitText(E2,bb,strs,hm,o.txt,ctr);if(!f||f.H<hm*.55){const g=fitText(E,bb,strs,hm,o.txt,ctr);if(g&&(!f||g.H>f.H*1.4))f=g}
      if(!f)f=fitText(E,bb,[{s:c.a2}],o.txt*1.1,o.txt*.85,ctr);if(f){drawT(f,'n:'+c.id,'name',s);named++}}}
  if(AD&&o.adm&&o.admNames){const N=new Map();AD.u.forEach((n,i)=>{if(!unit[i])return;const k=o.admLv==='big'&&AD.r?AD.r[i]:i;if(!N.has(k))N.set(k,{id:k,s:typeof k==='string'?k.replace(/\s*\(.*\)/,''):n[LG]||n[0],S:[]});N.get(k).S.push(...unit[i])});
    const ur=new Int16Array(RW*RH).fill(-1);let j=0;const L=[...N.values()];for(const n of L){n.j=j++;n.S=union(n.S);fill(n.S,RW,RH,c0,0,0,(y,a,z)=>ur.fill(n.j,y*RW+a,y*RW+z+1))}
    for(const n of L){let m=n.S[0];if(!m)continue;n.S.forEach(p=>{if(area(p)>area(m))m=p});const bb=bbox([m]),a=area(m);let cx=0,cy=0,c=0;for(let y=Math.floor(bb[1]/c0);y<bb[3]/c0;y+=2)for(let x=Math.floor(bb[0]/c0);x<bb[2]/c0;x+=2)if(ur[y*RW+x]===n.j){cx+=x*c0;cy+=y*c0;c++}if(!c)continue;
      const hm=Math.max(o.txt,Math.min(Math.sqrt(a)*.085,o.w*.0085)),two=/[\s-]/.test(n.s)?n.s.replace(/([\s-])(?=[^\s-]*$)/,(q)=>q==='-'?'-\n':'\n'):null,E=k=>ur[k]===n.j&&land[k]&&ur[k+1]===n.j&&ur[k-1]===n.j&&ur[k+RW]===n.j&&ur[k-RW]===n.j&&!occ[k],E2=k=>E(k)&&!seamR[k],st=[{s:n.s},...(two?[{s:two}]:[]),{s:n.s,rot:1}];
      let f=fitText(E2,bb,st,hm,o.txt,[cx/c,cy/c]);if(!f)f=fitText(E,bb,st,hm,o.txt,[cx/c,cy/c]);if(f){drawT(f,'a:'+n.id,'adm',n.s);admNamed++}}}
  /* города */
  const drills=[],cityOut=[];if(o.nCity>0){const rk=W.cities.filter(c=>c[6]>=0&&shape.has(c[6])&&(!o.caps||c[7]));rk.sort((a,b)=>(world?(b[7]?1:0)*.0:0)+a[8]-b[8]||b[7]-a[7]||b[9]-a[9]);const sel=[],mind=Math.max(4,o.txt*1.6);
    for(const c of rk){if(sel.length>=o.nCity)break;let p=pj(c[0],c[1]);let k=cell(p[0],p[1]);if(k<0)continue;if(!land[k]){let b=null;for(let u=-5;u<=5;u++)for(let v=-5;v<=5;v++){const q=k+u+v*RW;if(q>=0&&q<land.length&&land[q]){const d=u*u+v*v;if(!b||d<b.d)b={d,u,v}}}if(!b)continue;p=[p[0]+b.u*c0*1.15,p[1]+b.v*c0*1.15];k=cell(p[0],p[1])}
      if(occ[k]||sel.some(q=>hyp(q.p[0]-p[0],q.p[1]-p[1])<mind))continue;const s=c[2+LG];sel.push({p,s,cap:c[7]});const R=c[7]?1.5:.8,cid='c:'+c[0]+','+c[1];
      lines.push({p:circ(p[0],p[1],R*.55,10),c:1,k:'t',d:cid});if(c[7])lines.push({p:circ(p[0],p[1],R,16),c:1,k:'t',d:cid});mark(p[0]-R,p[1]-R,p[0]+R,p[1]+R);
      if(o.cityNames){const t=wOf(s,o.txt),g=R+1;let put=false;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const X=p[0]+dx*(t.w/2+g),Y=p[1]+dy*(t.h/2+g*(dx?.4:1));let ok=true;for(let y=Y-t.h/2-.4;y<=Y+t.h/2+.5&&ok;y+=c0)for(let x=X-t.w/2-.4;x<=X+t.w/2+.5;x+=c0){const q=cell(x,y);if(q<0||!land[q]||occ[q]||mos&&pcid[q]!==pcid[k]||!mos&&cc[q]!==cc[k]&&cc[q]>=0&&!world){ok=false;break}}if(ok){drawT({t,X,Y,v:0,ww:t.w,hh:t.h},cid,'city',s,p);put=true;break}}if(!put)drawT({t,X:p[0]+t.w/2+g,Y:p[1],v:0,ww:t.w,hh:t.h},cid,'city',s,p,true)}}
    sel.forEach(q=>cityOut.push(q.s))}
  /* 7. Украшения в океане */
  const seaFree=(w,h,x,y,lim)=>{const W0=Math.ceil(w/c0)+3,H0=Math.ceil(h/c0)+3;if(W0>=RW||H0>=RH)return null;let b=null;const st=Math.max(2,Math.round(4/c0));for(let Y=0;Y+H0<RH;Y+=st)for(let X=0;X+W0<RW;X+=st){const d=hyp((X+W0/2)*c0-x,(Y+H0/2)*c0-y);if(d>lim||b&&d>=b.d)continue;let ok=true;for(let v=0;v<=H0&&ok;v+=2)for(let u=0;u<=W0;u+=2){const q=(Y+v)*RW+X+u;if(land[q]||occ[q]){ok=false;break}}if(ok)b={d,x:(X+W0/2)*c0,y:(Y+H0/2)*c0}}return b};
  const km=Math.sqrt(o.w*o.h/960000);
  const dn={},deco=(S,ln,name,x,y,lim)=>{const b=bbox(S),w=b[2]-b[0],h=b[3]-b[1],f=seaFree(w,h,x,y,lim);if(!f)return false;const dx=f.x-(b[0]+b[2])/2,dy=f.y-(b[1]+b[3])/2,mv=p=>p.map(q=>[q[0]+dx,q[1]+dy]);mark(f.x-w/2-2,f.y-h/2-2,f.x+w/2+2,f.y+h/2+2);const key='D:'+name+':'+(dn[name]=(dn[name]||0)+1);if(o.off.includes(key))return true;push({id:'D-'+num('D'),kind:'decor',key,m:'face',name,S:S.map(mv),own:ln.map(q=>({...q,p:mv(q.p)}))});return true};
  if(o.compass){const c=compass(),R=Math.max(26,Math.min(75,46*km))/50,S=closing(opening(union(c.cut.concat(c.ring)).map(p=>p.map(q=>[q[0]*R,q[1]*R])),r*1.02),r*1.03);deco(tree(S).map(flat).sort((a,b)=>areaAll(b)-areaAll(a))[0],[{p:circ(0,0,7*R),c:1,k:'b'},{p:[[0,8*R],[0,40*R]],c:0,k:'b'},{p:[[0,-8*R],[0,-40*R]],c:0,k:'b'},{p:[[8*R,0],[40*R,0]],c:0,k:'b'},{p:[[-8*R,0],[-40*R,0]],c:0,k:'b'}],'Роза ветров',o.w*.09,o.h*.27,o.w*.35)}
  if(o.names&&plq){const c=W.countries.find(c=>c.id===one),s=c.n[LG]||c.n[0],mk=(s,h)=>{const T=strokeText(s,h,{lh:92}).paths,S=closing(union(T.flatMap(z=>sweep([z.p],z.c,h*.4))),h*.5).sort((a,b)=>area(b)-area(a));return[[S[0]],T.map(z=>({...z,k:'t'}))]};let ok=false;for(const h of[34*km,26*km,20*km,15*km,11*km].map(v=>Math.max(8,v))){for(const t of s.includes(' ')?[s,s.replace(/\s+(?=\S*$)/,'\n')]:[s]){const[S,l]=mk(t,h);if(deco(S,l,'Табличка «'+s+'»',o.w*.5,0,1e9)){ok=true;break}}if(ok)break}if(!ok)warn.push('Для таблички с названием страны не хватило места рядом с контуром.')}
  if(o.oceans!=='off')for(const q of OCN){const h=Math.max(8,o.d*4.2,11*km),lw=Math.max(2.6,h*.24),s=q[2][LG];let p=world?pj(q[0],q[1]):null;if(!world||q[1]<-50&&!o.ant)continue;const t=strokeText(s,h,{lh:o.oceans==='plate'?92:78}),T=t.paths;let S,ln=[];
      if(o.oceans==='plate'){S=closing(union(T.flatMap(z=>sweep([z.p],z.c,h*.36))),h*.5);S=[S.sort((a,b)=>area(b)-area(a))[0]];ln=T.map(z=>({...z,k:'t'}))}
      else{const bars=[];const rows=s.split('\n').length,b=bbox(T.map(z=>z.p)),lh=22*.78*h/14;for(let i=0;i<rows;i++){const y=b[3]-h/2-i*lh,rw=T.flatMap(z=>z.p).filter(v=>Math.abs(v[1]-y)<h*.62).map(v=>v[0]);bars.push(rect(Math.min(...rw),y-lw*.45,Math.max(...rw),y+lw*.45))}if(rows>1){for(const x of[-h*1.1,h*1.1])bars.push(rect(x-lw*.45,b[1]+h*.45,x+lw*.45,b[3]-h*.45))}
        S=union(T.flatMap(z=>sweep([z.p],z.c,lw/2)).concat(bars));S=closing(S,r*1.03);const TT=tree(S).map(flat).sort((a,b)=>areaAll(b)-areaAll(a));S=TT[0].filter(p=>area(p)>0||offset([p.slice().reverse()],-r*1.1).length)}
      deco(S,ln,'Надпись «'+s.replace('\n',' ')+'»',p[0],p[1],o.w*.11)}
  const pic=(k,size,rot,name,x,y,l)=>{const g=DEC[k],a=rot*RAD,c=Math.cos(a),z=Math.sin(a),f=size/100,T=q=>[(q[0]*c-q[1]*z)*f,(q[0]*z+q[1]*c)*f];let S=union(g.cut.flatMap(d=>C.shape(d).map?[].concat(C.shape(d)).map(v=>(v.p||v)):[]).map(p=>p.map(T)).map(p=>area(p)<0?p.reverse():p));S=closing(opening(S,Math.min(r,1.2)),r*1.03);S=flat(tree(S).sort((a,b)=>areaAll(flat(b))-areaAll(flat(a)))[0]);const ln=g.line.flatMap(d=>[].concat(C.shape(d)).map(v=>({p:v.p.map(T),c:v.c,k:'b'})));return deco(S,ln,name,x,y,l)};
  const wp=(l,f)=>world?pj(l,f):null;if(world){const zs=Math.max(24,38*km);[[-28,-20],[70,-38],[-150,25],[150,-48],[-105,-42]].slice(0,o.ships).forEach(q=>pic('ship',zs,0,'Парусник',...wp(...q),o.w*.14));[[-45,48,-65],[-20,8,-40],[88,2,60],[172,40,-80],[-120,8,50],[60,-52,75]].slice(0,o.planes).forEach(q=>pic('plane',zs*1.05,q[2],'Самолёт',...wp(q[0],q[1]),o.w*.14));if(o.whale)pic('whale',zs*1.15,0,'Кит',...wp(-95,-30),o.w*.16)}
  /* 8. Гравировка по деталям */
  say('Режу линии по деталям',.7);
  const LR={o,lines,labels:LB,clipB:!!AD};
  for(const p of parts){p.b=bbox(p.S);p.a=areaAll(p.S);p.p=pole(p.S);p.E=[];if(p.own){p.E=p.own.map(q=>({p:q.p,c:q.c,k:q.k}));delete p.own;continue}if(LK.includes(p.kind))engrave(p,LR)}
  /* 9. Подсветка, проставки, крепёж */
  say('Считаю подсветку и крепёж',.76);
  const led=[],screws=[],raise=o.led||o.mount==='raise';let ledLen=0;const dowels=[],layers=raise?Math.max(1,Math.round(o.rise/o.Ts)):0,anchors=[];
  if(raise)for(const c of live){let I=offset(c.S,-o.inset);I=closing(opening(I,9),9);I=inter(I,offset(c.S,-Math.min(6,o.inset*.6)));const T=tree(I).filter(t=>area(t.o)>o.ring*o.ring*5);
      if(T.length){for(const t of T){const R0=[t.o],L=perim(R0);if(o.led){led.push({p:t.o,L,k:c.key,n:c.nm});ledLen+=L}let Rg=diff(R0,offset(R0,-o.ring));
          const bz=t.o.reduce((a,q)=>q[1]<a[1]?q:a),scr=[],mid=offset(R0,-o.ring/2);for(const m of mid){const l=lens(m,1),n=Math.max(3,Math.round(l[l.length-1]/220));for(let i=0;i<n;i++){const s=(i+.35)/n*l[l.length-1];let j=1;while(j<l.length-1&&l[j]<s)j++;const a=m[j-1],b=m[j%m.length],f=(s-l[j-1])/((l[j]-l[j-1])||1);scr.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])}}
          screws.push(...scr);for(let y=0;y<layers;y++){let G=Rg;if(!y&&o.led)G=diff(G,[rect(bz[0]-4,bz[1]-1,bz[0]+4,bz[1]+o.ring*1.6)]);for(const u of tree(G)){const q=cut(flat(u),{mw:Math.min(mw,300),mh:Math.min(mh,300),r,gap:0,joint:'butt',res:0,crumb:o.ring*o.ring*.5,shift:y%2?34:-20});q.parts.forEach(p=>{if(!p.S.length||areaAll(p.S)<o.ring*o.ring*.3)return;const e=push({id:'R'+(y+1)+'-'+num('R'+y),kind:'ring',m:'spacer',name:'Проставка: '+c.nm+(layers>1?', слой '+(y+1):''),comp:c.key,layer:y+1,S:p.S});e.b=bbox(p.S);e.a=areaAll(p.S);e.p=pole(p.S);e.E=[];const In=offset(p.S,-3.4);e.D=scr.filter(s=>inside(s,In)).map(s=>[...s,Math.max(4,o.d+.2)])})}}}}
      else{let P=opening(offset(c.S,-Math.min(4,Math.max(1.5,c.p[2]*.35))),Math.max(r,1.5));P=tree(P).map(flat).sort((a,b)=>areaAll(b)-areaAll(a))[0];const pb=P?bbox(P):[0,0,0,0];if(!P||areaAll(P)<55||Math.min(pb[2]-pb[0],pb[3]-pb[1])<6){dowels.push([c.p[0],c.p[1],c.key]);continue}const PP=cut(P,{mw,mh,r,gap:0,joint:'butt',res:0,crumb:20}).parts.map(x=>x.S).filter(x=>x.length);for(let y=0;y<layers;y++)for(const P of PP){const e=push({id:'P'+(y+1)+'-'+num('P'+y),kind:'pad',m:'spacer',name:'Подставка: '+c.nm,comp:c.key,layer:y+1,S:P});e.b=bbox(P);e.a=areaAll(P);e.p=pole(P);e.E=[]}}}
  if(o.mount==='hold'&&!o.led)for(const p of parts){if(!['panel','island'].includes(p.kind)&&!(mos&&p.kind==='base'))continue;const m=o.hold/2+5,I=offset(p.S,-m).filter(q=>area(q)>1);if(!I.length)continue;const n=p.a<4000?1:p.a<20000?2:p.a<45000?3:4,b=bbox(I),K=[],Eb=p.E.map(e=>bbox([e.p]));const st=Math.max(4,Math.max(b[2]-b[0],b[3]-b[1])/26);for(let y=b[1];y<=b[3]+.01;y+=st)for(let x=b[0];x<=b[2]+.01;x+=st)if(inside([x,y],I)){const hit=Eb.some((e,i)=>p.E[i].k==='t'&&x>e[0]-m&&x<e[2]+m&&y>e[1]-m&&y<e[3]+m);K.push([x,y,hit?1:0])}if(!K.length)K.push([p.p[0],p.p[1],0]);const S=[];const top=b[3];K.sort((a,b)=>a[2]-b[2]);for(let i=0;i<n;i++){let B=null;for(const k of K){let d=S.length?Math.min(...S.map(s=>hyp(s[0]-k[0],s[1]-k[1]))):(k[1]-b[1])*.8+500;d-=k[2]*(S.length?25:200);if(!B||d>B.d)B={d,k}}S.push(B.k)}p.D=S.map(k=>[k[0],k[1],o.hold]);S.forEach(k=>anchors.push([k[0],k[1]]))}
  if(o.mount==='hold'&&!o.led)parts.forEach(p=>{if(p.kind==='island'&&!p.D)dowels.push([p.p[0],p.p[1],p.comp])});
  parts.forEach(p=>{p.D=p.D||[]});
  /* раззенковка внахлёст: зоны выборки */
  for(const p of parts)for(const side of['front','back'])p[side]=(p[side]||[]).map(k=>{const e=r+.2,Z=k.v?rect(k.at-(side==='back'?e:0),k.t0-9,k.at+k.w+(side==='back'?0:e+1),k.t1+9):rect(k.t0-9,k.at-(side==='back'?e:0),k.t1+9,k.at+k.w+(side==='back'?0:e+1));return inter([Z],offset(k.near,e+.8)).filter(q=>area(q)>2)}).filter(z=>z.length);
  /* 10. Раскладка */
  const sheets=[],mats=[['face',o.T],['base',o.Tb],['spacer',o.Ts]];let done2=0;
  const sets=[];for(const[m]of mats){const P=parts.filter(p=>p.m===m&&p.S.length);if(!P.length)continue;const isI=p=>['island','decor','key'].includes(p.kind);if(m==='face'&&o.ownIsl&&P.some(isI)&&!P.every(isI)){sets.push({m,g:'main',P:P.filter(p=>!isI(p))},{m,g:'isl',P:P.filter(isI)})}else sets.push({m,g:'main',P})}
  const tot=sets.reduce((s,x)=>s+x.P.length,0);for(const st of sets)for(const sh of nest(st.P,o,()=>{done2++;if(done2%6===0)say('Раскладываю по столам',.78+.2*done2/tot)},warn)){sh.m=st.m;sh.g=st.g;sh.T={face:o.T,base:o.Tb,spacer:o.Ts}[st.m];sh.n=sheets.length+1;sheets.push(sh)}
  const where={};sheets.forEach(s=>s.it.forEach(t=>where[t.id]=s.n));parts.forEach(p=>p.sheet=where[p.id]||0);
  const W1=ledLen/1000*o.ledW,psu=[12,24,36,60,75,100,120,150,200,250,300,350,400,500,600].find(v=>v>=W1*1.25)||Math.ceil(W1*1.25/100)*100;
  if(missJ&&['puzzle','dove','bow'].includes(o.joint))warn.push(`На ${missJ} коротких швах замок не поместился, там будет ровный стык на клею.`);
  const b=bbox(live.flatMap(c=>c.S));if(world&&o.proj==='auto'&&(b[2]-b[0]<o.w*.97||b[3]-b[1]<o.h*.97))warn.push(`Без искажений в ${o.w}×${o.h} мм карта займёт ${Math.round(b[2]-b[0])}×${Math.round(b[3]-b[1])} мм.`);
  if(o.txt<2.5)warn.push('Надписи ниже 2,5 мм получаются только острой V-фрезой на ровном материале.');
  say('Готово',1);
  return{o,parts,lines,labels:LB,clipB:!!AD,dowels,adm:AD?{n:o.admLv==='big'&&AD.r?new Set(AD.r).size:AD.u.length,named:admNamed}:null,sheets,led,ledLen,ledPower:W1,psu,screws,anchors,layers,joints,missJ,warn,seams:seamL,comps:comps.map(c=>({key:c.key,nm:c.nm,off:c.off,S:c.off?c.S:null,big:c.big})),cities:cityOut,named,shown:show.size-(world&&o.ant?1:0),total:list.filter(c=>c.k!=='AN').length,bbox:b,ms:Date.now()-t0}}

/* ---------- раскладка по столам (по растру, детали заходят в вырезы соседей) ---------- */
const turn=(p,a)=>a===0?p:p.map(q=>a===1?[-q[1],q[0]]:a===2?[-q[0],-q[1]]:[q[1],-q[0]]);
function nest(P,o,tick,warn){const W=o.fw-2*o.mg,H=o.fh-2*o.mg,c=Math.min(3.6,Math.max(1.2,Math.max(W,H)/230)),NW=Math.floor(W/c),NH=Math.floor(H/c),gap=o.d+1.2,lap=o.joint==='lap',sh=[];
  const L=P.slice().sort((a,b)=>{const m=p=>{const b=p.b;return Math.max(b[2]-b[0],b[3]-b[1])};return b.a+m(b)*20-(a.a+m(a)*20)});
  const fresh=()=>{const s={g:new Uint8Array(NW*NH),it:[],full:0};if(lap&&P.some(p=>p.back&&p.back.length)){const x=Math.floor(NW/2),k=Math.ceil(9/c);for(let i=0;i<k;i++)for(let u=x-k;u<=x+k;u++){s.g[i*NW+u]=1;s.g[(NH-1-i)*NW+u]=1}s.dow=1}return s};
  for(const p of L){tick();const rots=[];for(const a of o.grain?[0,2]:[0,1,2,3]){let S=p.S.map(q=>turn(q,a));const b=bbox(S);S=S.map(q=>q.map(v=>[v[0]-b[0],v[1]-b[1]]));const w=b[2]-b[0],h=b[3]-b[1];if(w>W+.01||h>H+.01)continue;
      const pad=Math.ceil(gap/c)+1,bw=Math.ceil(w/c)+2*pad,bh=Math.ceil(h/c)+2*pad,m=new Uint8Array(bw*bh),raw=[];const D=offset([S[0]],gap/2+c*.52);fill(D,bw,bh,c,-pad*c,-pad*c,(y,x,z)=>m.fill(1,y*bw+x,y*bw+z+1));/* отверстия-озёра не используем */
      const edge=[],inn=[];for(let y=0;y<bh;y++)for(let x=0;x<bw;x++)if(m[y*bw+x]){const e=!x||!y||x===bw-1||y===bh-1||!m[y*bw+x-1]||!m[y*bw+x+1]||!m[(y-1)*bw+x]||!m[(y+1)*bw+x];if(e)edge.push([x-pad,y-pad]);else if(x%3===0&&y%3===0)inn.push([x-pad,y-pad]);raw.push([x-pad,y-pad])}
      for(let i=edge.length-1;i>0;i--){const j=(i*7919+13)%(i+1);[edge[i],edge[j]]=[edge[j],edge[i]]}
      rots.push({a,b,w,h,pr:edge.concat(inn),raw,mx:Math.floor((W-w)/c),my:Math.floor((H-h)/c)})}
    if(!rots.length){warn.push(`Деталь ${p.id} больше поля станка.`);continue}
    const tryOn=s=>{let best=null;for(const r of rots){const pr=r.pr,n=pr.length;let hit=false;for(let y=0;y<=r.my&&!hit;y++){if(best&&y+r.h/c>=best.top)break;for(let x=0;x<=r.mx;x++){let ok=true;for(let i=0;i<n;i++){const u=x+pr[i][0],v=y+pr[i][1];if(u<0||v<0||u>=NW||v>=NH)continue;if(s.g[v*NW+u]){ok=false;if(i){const t=pr[i];pr[i]=pr[i>>1];pr[i>>1]=t}break}}if(ok){best={r,x,y,top:y+r.h/c};hit=true;break}}}}return best};
    let ok=null;for(const s of sh){if(s.full&&p.a>s.full)continue;ok=tryOn(s);if(ok){ok.s=s;break}else if(!s.full||p.a<s.full)s.full=Math.max(p.a,1)}
    if(!ok){const s=fresh();sh.push(s);ok=tryOn(s);if(!ok){warn.push(`Деталь ${p.id} не помещается на стол.`);continue}ok.s=s}
    const{r,x,y,s}=ok;for(const q of r.raw){const u=x+q[0],v=y+q[1];if(u>=0&&v>=0&&u<NW&&v<NH)s.g[v*NW+u]=1}
    s.it.push({id:p.id,a:r.a,dx:x*c+o.mg-r.b[0],dy:y*c+o.mg-r.b[1]})}
  sh.forEach(s=>{delete s.g;delete s.full});return sh}
const place=(t,p)=>turn(p,t.a).map(q=>[q[0]+t.dx,q[1]+t.dy]);

/* ---------- траектории и G-code ---------- */
const CAM={zc:5,cut:{doc:1,feed:600,plunge:200,rpm:10000},v:{feed:700,plunge:250,rpm:10000,zb:.8,zt:.6,zr:.4,ang:30,tip:.2,type:'v',dia:1,doc:1},order:'two',zch:30,tabs:true,tabW:4,tabH:1.2,extra:.2,skin:0,zero:'corner',ramp:14};
/* гравировка: глубина не глубже, чем толщина минус 1 мм; ширина линии на дереве зависит от фрезы */
const engZ=(k,cam,T)=>Math.min(k==='b'?cam.v.zb:k==='r'?cam.v.zr:cam.v.zt,Math.max(.1,T-1));
const engW=(k,cam,T)=>cam.v.type==='end'?cam.v.dia:cam.v.tip+2*engZ(k,cam,T)*Math.tan(cam.v.ang/2*RAD);
const engTool=cam=>cam.v.type==='end'?'end mill D'+cam.v.dia:'V-bit '+cam.v.ang+' deg, tip '+cam.v.tip+' mm';
/* файлы одного стола: изнанка отдельно (лист переворачивается), гравировка всегда раньше вырезки */
function files(R,s,cam){const nn='stol-'+String(s.n).padStart(2,'0'),a={n:s.n,f:[],time:0},O=s.ops=ops(R,s,cam),g=(k,sf)=>{const x=gcode(R,s,cam,k);a.f.push({name:nn+sf+'.nc',k,t:x.t,time:x.time,te:x.te,len:x.len});a.time+=x.time};
  if(O.back.length)g('back','_0_iznanka');if(O.eng.length&&cam.order!=='two')g('all','_1_gravirovka_i_vyrezka');else{if(O.eng.length)g('eng','_1_gravirovka');g('cut','_2_vyrezka')}delete s.ops;return a}
function ops(R,sh,cam){const o=R.o,r=o.d/2,ix=new Map(R.parts.map(p=>[p.id,p])),eng=[],pock=[],cutp=[],back=[],T=sh.T;
  for(const t of sh.it){const p=ix.get(t.id),S=p.S.map(q=>place(t,q)),f=q=>place(t,q);
    p.E.forEach(e=>eng.push({p:e.c?f(e.p).concat([f([e.p[0]])[0]]):f(e.p),z:engZ(e.k,cam,T)}));
    p.front.forEach(z=>pock.push(...rings(z.map(f),r).map(q=>({p:q,z:T/2}))));p.back.forEach(z=>back.push(...rings(z.map(f),r).map(q=>({p:q.map(v=>[o.fw-v[0],v[1]]),z:T/2}))));
    const inn=[],out=[];p.D.forEach(d=>{const c=f([d])[0];inn.push({p:d[2]/2-r>.12?circ(c[0],c[1],d[2]/2-r,28):[c],hole:1})});
    fine(S,r).forEach(q=>{const k={p:C.rdpC(q,.012).reverse(),a:area(q)};k.a<0?inn.push({...k,hole:1}):out.push(k)});cutp.push({inn,out,x:t})}
  /* порядок: ближайший следующий; мелкие детали раньше крупных */
  const near=(L,at)=>{const o=[],left=L.slice();let c=at||[0,0];while(left.length){let b=0,bd=1e18,rv=false;for(let i=0;i<left.length;i++){const p=left[i].p,a=p[0],z=p[p.length-1],d=(a[0]-c[0])**2+(a[1]-c[1])**2,e=(z[0]-c[0])**2+(z[1]-c[1])**2;if(d<bd){bd=d;b=i;rv=false}if(e<bd){bd=e;b=i;rv=true}}const q=left.splice(b,1)[0];if(rv)q.p=q.p.slice().reverse();o.push(q);c=q.p[q.p.length-1]}return o};
  const G=[];const cs=cutp.sort((a,b)=>Math.max(...a.out.map(q=>q.a),0)-Math.max(...b.out.map(q=>q.a),0));cs.forEach(c=>G.push(...c.inn));cs.forEach(c=>G.push(...c.out));
  return{eng:near(eng),pock,cut:G,back}}
function rings(Z,r){const o=[];let P=fine(Z,-r);let g=0;while(P.length&&g++<60){P.forEach(p=>o.push(p.concat([p[0]])));P=fine(P,-r*.9)}return o.reverse()}
function gcode(R,sh,cam,kind){const o=R.o,T=sh.T,O=sh.ops||(sh.ops=ops(R,sh,cam)),L=[],f=v=>{const s=v.toFixed(3).replace(/\.?0+$/,'');return s==='-0'?'0':s},cx=cam.zero==='center'?o.fw/2:0,cy=cam.zero==='center'?o.fh/2:0;let x=0,y=0,z=cam.zc,F=0,time=0,len=0,te=0;
  const all=kind==='all';let eg=kind==='eng'||all,V=eg?cam.v:cam.cut;const go=(a,b,c,q)=>{let s='';if(Math.abs(a-x)>5e-4)s+=' X'+f(a-cx);if(Math.abs(b-y)>5e-4)s+=' Y'+f(b-cy);if(Math.abs(c-z)>5e-4)s+=' Z'+f(c);if(!s)return;const d=hyp(a-x,b-y,c-z);time+=d/(q||1500);len+=q?d:0;if(q&&q!==F){s+=' F'+Math.round(q);F=q}L.push((q?'G1':'G0')+s);x=a;y=b;z=c};
  const nm={all:'1: engraving, '+engTool(cam)+'. 2: tool change. 3: cutting, end mill D'+o.d,eng:'engraving, '+engTool(cam),cut:'cutting, end mill D'+o.d,back:'BACK SIDE pockets, mirror over X, end mill D'+o.d}[kind];
  L.push(`(KartaKit: ${C.ascii(o.name)}, sheet ${sh.n} of ${R.sheets.length})`,`(${nm})`,`(Stock ${o.fw} x ${o.fh} x ${T} mm, zero: ${cam.zero==='center'?'center':'front left corner'}, Z0 = stock top)`,'G21','G90','G17','G94','G0 Z'+f(cam.zc),'M3 S'+Math.round(V.rpm),'G4 P3');
  const lift=()=>go(x,y,cam.zc),line=(p,d)=>{const n=Math.max(1,Math.ceil(d/V.doc-1e-6));if(eg&&hyp(x-p[0][0],y-p[0][1])<.02&&z<0){}else{lift();go(p[0][0],p[0][1],cam.zc)}for(let i=1;i<=n;i++){const Z=-d*i/n,q=i%2?p:p.slice().reverse();if(hyp(x-q[0][0],y-q[0][1])>.02){lift();go(q[0][0],q[0][1],cam.zc)}go(q[0][0],q[0][1],Z,V.plunge);for(let j=1;j<q.length;j++)go(q[j][0],q[j][1],Z,V.feed)}};
  if(eg)O.eng.forEach(e=>line(e.p,e.z));
  if(all){lift();te=time*1.12;L.push('M5','G0 Z'+f(Math.max(cam.zch,cam.zc)),'G0 X0 Y0',`(MSG, CHANGE TOOL: end mill D${o.d}, then resume)`,...(cam.order==='m6'?['T2 M6']:['M0']),'G21','G90','G17','G94','G0 Z'+f(Math.max(cam.zch,cam.zc)),'M3 S'+Math.round(cam.cut.rpm),'G4 P3','(STAGE 2: cutting)');x=cx;y=cy;z=Math.max(cam.zch,cam.zc);F=0;eg=false;V=cam.cut}
  if(eg);else if(kind==='back'){if(sh.dow)for(const Y of[o.mg+3.5,o.fh-o.mg-3.5]){loop(circ(o.fw/2,Y,Math.max(.05,3-o.d/2),24),T+6,0)}O.back.forEach(e=>line(e.p,e.z))}
  else{O.pock.forEach(e=>line(e.p,e.z));O.cut.forEach(e=>e.p.length<2?peck(e.p[0]):loop(e.p,T+cam.extra-(e.hole?0:cam.skin),cam.tabs&&(!e.hole||-e.a>900)?1:0))}
  function peck(p){lift();go(p[0],p[1],cam.zc);for(let d=V.doc;d<T+cam.extra+V.doc;d+=V.doc){go(p[0],p[1],-Math.min(d,T+cam.extra),V.plunge);go(p[0],p[1],.5)}}
  function loop(p,D,tab){const l=lens(p,1),P=l[l.length-1],rp=Math.min(P,cam.ramp),n=Math.max(1,Math.ceil(D/V.doc-1e-6)),tz=-(T-cam.tabH),w=cam.tabW+o.d;const tb=[];if(tab&&P>w*2.6){const k=Math.max(2,Math.min(10,Math.round(P/150)));for(let i=0;i<k;i++){const c=P*(i+.6)/k;tb.push([c-w/2,c+w/2])}}
    const br=[...new Set([0,rp,...l,...tb.flat()])].filter(s=>s>=0&&s<=P+1e-6).sort((a,b)=>a-b),at=s=>{let i=1;while(i<l.length-1&&l[i]<s)i++;const a=p[i-1],b=p[i%p.length],k=(s-l[i-1])/((l[i]-l[i-1])||1);return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]},pt=br.map(at);
    lift();go(p[0][0],p[0][1],cam.zc);go(p[0][0],p[0][1],0.3);let pv=0;const run=(z0,z1,end)=>{for(let i=1;i<br.length;i++){if(end&&br[i]>end+1e-6)break;const m=(br[i]+br[i-1])/2,on=tb.some(t=>m>t[0]&&m<t[1]),zz=s=>z0+(z1-z0)*Math.min(1,s/rp);let a=zz(br[i-1]),b=zz(br[i]);if(on){a=Math.max(a,tz);b=Math.max(b,tz)}if(Math.abs(a-z)>1e-3)go(pt[i-1][0],pt[i-1][1],a,V.plunge);go(pt[i][0],pt[i][1],b,V.feed)}};
    for(let i=1;i<=n;i++){const c=-D*i/n;run(pv,c);pv=c}run(pv,pv,rp)}
  lift();L.push('M5','G0 X0 Y0','M2');return{t:L.join('\n')+'\n',time:time*1.12,te,len,n:L.length}}

const api={labels,labBox,labT,build,cut,nest,place,ops,gcode,files,engZ,engW,DEF,CAM,pole,perim,circ,rect,clipLines,flat,GN};
root.ENG=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof self!=='undefined'?self:globalThis);
