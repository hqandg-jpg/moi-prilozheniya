/* ФигурКит: замки пазла, деление фигурки на части, соединение двух фигурок. Радиусы замка не меньше радиуса фрезы. */
(function(root){
"use strict";
const C=root.CORE||require('./core.js'),CL=root.ClipperLib||require('clipper-lib');
const {union,diff,inter,offset,area,areaAll,bbox,inside,tree}=C,F=.62,WN=.62,A0=F+WN,H0=F+Math.sqrt((1+F)**2-A0*A0)+1; // доли от радиуса головки
const rMin=r=>r*1.06/F, HK=H0;
function knob(R,e){const f=F*R,a=A0*R,h=(H0-1)*R,g=Math.atan2(h-f,a),p=[[-a,-e]],arc=(x,y,q,s,t,n)=>{for(let i=0;i<=n;i++){const w=s+(t-s)*i/n;p.push([x+q*Math.cos(w),y+q*Math.sin(w)])}};
  arc(-a,f,f,-Math.PI/2,g,10);arc(0,h,R,Math.PI+g,-g,36);arc(a,f,f,Math.PI-g,1.5*Math.PI,10);p.push([a,-e]);return area(p)<0?p.reverse():p}
const put=(k,x,y,tx,ty,s)=>{const p=k.map(q=>[x+q[0]*tx-q[1]*ty*s,y+q[0]*ty+q[1]*tx*s]);return area(p)<0?p.reverse():p};
function clipLine(p,closed,reg){if(!reg.length)return[];const c=new CL.Clipper(),I=q=>({X:Math.round(q[0]*1000),Y:Math.round(q[1]*1000)}),P=p.map(I);if(closed)P.push({X:P[0].X,Y:P[0].Y});c.AddPath(P,0,false);c.AddPaths(reg.map(q=>q.map(I)),1,true);const t=new CL.PolyTree();c.Execute(0,t,1,1);
  let o=CL.Clipper.OpenPathsFromPolyTree(t).map(q=>q.map(v=>[v.X/1000,v.Y/1000])).filter(q=>q.length>1);
  if(closed)for(let i=0;i<o.length;i++)for(let j=0;j<o.length;j++){if(i===j||!o[i]||!o[j])continue;const a=o[i][o[i].length-1],b=o[j][0];if(Math.hypot(a[0]-b[0],a[1]-b[1])<.003){o[i]=o[i].concat(o[j].slice(1));o.splice(j,1);i=-1;break}}
  return o.map(q=>{const a=q[0],b=q[q.length-1];return closed&&q.length>3&&Math.hypot(a[0]-b[0],a[1]-b[1])<.003?{p:q.slice(0,-1),c:1}:{p:q,c:0}}).filter(q=>{const L=C.lens(q.p,q.c);return L[L.length-1]>.3})}
/* сводит фигурку (рисунок, обводку, надпись) к простым контурам с глубинами */
function bake(it,textOf,T){const w=C.world(it),N=(v,d)=>isFinite(+v)?+v:d;let S=w.S;const lines=w.line.map(q=>({p:q.p,c:q.c,z:q.z??N(it.ez,1.5)})),pk={};const pock=(P,z)=>{(pk[z]=pk[z]||[]).push(...union(P,true))};
  const by={};w.pocket.forEach(q=>(by[q.z??N(it.ez,1.5)]=by[q.z??N(it.ez,1.5)]||[]).push(q.p));Object.entries(by).forEach(([z,P])=>pock(P,z));
  if(it.inset&&it.inset.on)offset(S,-N(it.inset.d,4)).forEach(p=>lines.push({p,c:1,z:N(it.inset.z,1.5)}));
  const t=it.text;if(t&&t.on&&t.s.trim()){const g=textOf(t);if(g){const P=C.textWorld(t,g,w.X);if(t.mode==='through')S=diff(S,union(P.map(q=>q.p),true));else if(t.mode==='pocket')pock(P.map(q=>q.p),N(t.z,1.5));else P.forEach(q=>lines.push({p:q.p,c:q.c,z:N(t.z,1.5)}))}}
  return{S,lines,pockets:Object.entries(pk).map(([z,P])=>({z:+z,P}))}}
function dress(reg,full,g){const out=[];reg.forEach(p=>out.push({p,c:1,r:area(p)>0?'cut':'hole'}));for(const l of g.lines)clipLine(l.p,l.c,full).forEach(q=>out.push({...q,r:'line',z:l.z}));for(const k of g.pockets)inter(k.P,full).forEach(p=>{if(Math.abs(area(p))>.05)out.push({p,c:1,r:'pocket',z:k.z})});return out}
/* ---------- деление ---------- */
const sMin=r=>rMin(r)/.135;
function suggest(S,r){const a=areaAll(S),s=Math.min(70,Math.max(28,sMin(r)*1.25,Math.sqrt(a/9)));return Math.max(2,Math.min(100,Math.round(a/s/s)))}
function split(S,o){const b=bbox(S),W=b[2]-b[0],H=b[3]-b[1],r=o.r,n0=Math.max(2,Math.min(100,Math.round(o.n))),lo=o.locks?sMin(r):Math.max(5,r*4),hk=o.locks?HK:0;
  const q=Math.max(W,H)/150,nx=Math.max(1,Math.ceil(W/q)),ny=Math.max(1,Math.ceil(H/q)),sat=new Float64Array((nx+1)*(ny+1));for(let y=0;y<ny;y++){let s=0;const Y=b[1]+(y+.5)*q,xs=[];for(const p of S)for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>Y)!==(p[j][1]>Y))xs.push((p[j][0]-p[i][0])*(Y-p[i][1])/(p[j][1]-p[i][1])+p[i][0]);xs.sort((a,b)=>a-b);let k=0;for(let x=0;x<nx;x++){const X=b[0]+(x+.5)*q;while(k<xs.length&&xs[k]<X)k++;s+=k&1;sat[(y+1)*(nx+1)+x+1]=sat[y*(nx+1)+x+1]+s}}
  const frac=(x0,y0,x1,y1)=>{const g=v=>v,a=Math.round(x0/q),c=Math.round(x1/q),d=Math.round(y0/q),e=Math.round(y1/q),A=Math.min(nx,a),Cc=Math.min(nx,c),D=Math.min(ny,d),E=Math.min(ny,e),w=nx+1;return(sat[E*w+Cc]-sat[D*w+Cc]-sat[E*w+A]+sat[D*w+A])/Math.max(1,(Cc-A)*(E-D))};
  let cand=[];for(let R=1;R<=60;R++)for(let K=1;K<=60;K++){if(R*K<2||R*K>420)continue;const cw=W/K,ch=H/R;if(K>1&&cw<lo||R>1&&ch<lo||Math.min(cw,ch)<Math.min(lo,W,H)*.999)continue;const kn=Math.min(cw,ch)*.125*hk*2;if(cw+(K>1?kn:0)>o.maxw||ch+(R>1?kn:0)>o.maxh)continue;let c=0;for(let y=0;y<R;y++)for(let x=0;x<K;x++)if(frac(x*cw,y*ch,(x+1)*cw,(y+1)*ch)>=.3)c++;cand.push({R,K,cw,ch,c,s:Math.abs(Math.log(cw/ch))})}
  if(!cand.length)return{err:'size',min:lo};
  let n=n0,ok=cand.filter(c=>c.c>=n),less=false,more=false;if(!ok.length){n=Math.max(...cand.map(c=>c.c));if(n<2)return{err:'size',min:lo};ok=cand.filter(c=>c.c===n);less=true}
  const mn=Math.min(...cand.map(c=>c.c));ok.sort((a,b)=>(a.c-n)/n*1.4+a.s-(b.c-n)/n*1.4-b.s);let best=null;
  for(const g of ok.slice(0,6)){const x=grid(S,b,g,n,o);if(!best||Math.abs(x.pieces.length-n)<Math.abs(best.pieces.length-n))best=x;if(x.pieces.length===n)break}
  best.less=less;best.min=lo;return best}
function grid(S,b,g,n,o){const{R,K,cw,ch}=g,rd=v=>Math.round(v*1000)/1000,X=Array.from({length:K+1},(_,i)=>i===K?b[2]+1:i?rd(b[0]+i*cw):b[0]-1),Y=Array.from({length:R+1},(_,i)=>i===R?b[3]+1:i?rd(b[1]+i*ch):b[1]-1),nodes=[],cell=[];
  for(let y=0;y<R;y++)for(let x=0;x<K;x++){const L=[];for(const t of tree(inter(S,[[[X[x],Y[y]],[X[x+1],Y[y]],[X[x+1],Y[y+1]],[X[x],Y[y+1]]]]))){const P=[area(t.o)<0?t.o.slice().reverse():t.o,...t.h.map(h=>area(h)>0?h.slice().reverse():h)],a=areaAll(P);if(a<.05)continue;const nd={i:nodes.length,P,a};nodes.push(nd);L.push(nd)}cell.push(L)}
  const E=[],e=.02,find=(x,y,p)=>{const c=cell[y*K+x].find(d=>inside(p,d.P));return c?c.i:-1};
  const scan=(v,at,lo,hi,f)=>{const st=Math.min(.6,(hi-lo)/24);let cur=null;for(let t=lo+st/2;t<hi;t+=st){const[a,b]=f(t);if(cur&&cur.a===a&&cur.b===b)cur.t1=t;else{if(cur&&cur.a>=0&&cur.b>=0)E.push(cur);cur={v,at,a,b,t0:t,t1:t}}}if(cur&&cur.a>=0&&cur.b>=0)E.push(cur)};
  for(let x=1;x<K;x++)for(let y=0;y<R;y++)scan(true,X[x],Math.max(Y[y],b[1]),Math.min(Y[y+1],b[3]),t=>[find(x-1,y,[X[x]-e,t]),find(x,y,[X[x]+e,t])]);
  for(let y=1;y<R;y++)for(let x=0;x<K;x++)scan(false,Y[y],Math.max(X[x],b[0]),Math.min(X[x+1],b[2]),t=>[find(x,y-1,[t,Y[y]-e]),find(x,y,[t,Y[y]+e])]);
  const up=nodes.map((_,i)=>i),rt=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},ar=nodes.map(d=>d.a);let cnt=nodes.length,stuck=new Set();
  for(;;){let m=-1;for(let i=0;i<nodes.length;i++)if(rt(i)===i&&!stuck.has(i)&&(m<0||ar[i]<ar[m]))m=i;if(m<0||(cnt<=n&&ar[m]>=.3*cw*ch))break;const nb={};for(const q of E){const a=rt(q.a),c=rt(q.b);if(a!==c&&(a===m||c===m)){const k=a===m?c:a;nb[k]=(nb[k]||0)+q.t1-q.t0-ar[k]/(cw*ch)*Math.min(cw,ch)*.25}}const k=Object.keys(nb).sort((a,b)=>nb[b]-nb[a])[0];if(k==null){stuck.add(m);continue}up[m]=+k;ar[k]+=ar[m];cnt--;stuck.delete(+k)}
  const reg={};nodes.forEach(d=>(reg[rt(d.i)]=reg[rt(d.i)]||[]).push(...d.P));const add={},sub={},used=[];let miss=0,made=0;const s=Math.min(cw,ch),lo=rMin(o.r);let hmax=0;
  if(o.locks)E.forEach((q,ix)=>{const a=rt(q.a),c=rt(q.b);if(a===c)return;const L=q.t1-q.t0;if(L<lo*2.7){return}let done=false;for(let Rk=Math.max(lo,Math.min(.125*s,L*.3));Rk>=lo*.999&&!done;Rk=Rk>lo*1.001?Math.max(lo,Rk*.84):0){const k=knob(Rk,.3),mg=Math.max(1,.32*Rk);
      for(const d of[0,.1,-.1,.2,-.2,.3,-.3]){const t=(q.t0+q.t1)/2+d*L;if(t-A0*Rk<q.t0||t+A0*Rk>q.t1)continue;for(const flip of[ix%2,1-ix%2]){const dir=flip?1:-1,P=q.v?put(k,q.at,t,0,1,-dir):put(k,t,q.at,1,0,dir),big=offset([P],mg);if(areaAll(inter(big,reg[a]))+areaAll(inter(big,reg[c]))<areaAll(big)*.998)continue;if(used.some(u=>inter(big,u).length))continue;
          const from=flip?a:c,to=flip?c:a;(add[from]=add[from]||[]).push(P);(sub[to]=sub[to]||[]).push(P);used.push(big);hmax=Math.max(hmax,HK*Rk);made++;done=true;break}if(done)break}}if(!done)miss++});
  const pieces=Object.keys(reg).map(k=>{let P=union(reg[k]);if(add[k])P=union(P.concat(add[k]));if(sub[k])P=diff(P,union(sub[k]));const bb=bbox(P);return{full:P,S:offset(P,-(o.fit||0)/2).filter(p=>Math.abs(area(p))>.5),cx:(bb[0]+bb[2])/2,cy:(bb[1]+bb[3])/2}}).filter(p=>p.S.length).sort((p,q)=>Math.round((q.cy-p.cy)/ch)||p.cx-q.cx);
  return{pieces,miss,made,cw,ch,h:hmax,c:[(b[0]+b[2])/2,(b[1]+b[3])/2]}}
/* ---------- соединение двух ---------- */
function crossings(A,B){const out=[];for(const p of A)for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),y0=Math.min(a[1],b[1]),y1=Math.max(a[1],b[1]);for(const q of B)for(let j=0;j<q.length;j++){const c=q[j],d=q[(j+1)%q.length];if(c[0]<x0&&d[0]<x0||c[0]>x1&&d[0]>x1||c[1]<y0&&d[1]<y0||c[1]>y1&&d[1]>y1)continue;const k=(b[0]-a[0])*(d[1]-c[1])-(b[1]-a[1])*(d[0]-c[0]);if(Math.abs(k)<1e-12)continue;const t=((c[0]-a[0])*(d[1]-c[1])-(c[1]-a[1])*(d[0]-c[0]))/k,u=((c[0]-a[0])*(b[1]-a[1])-(c[1]-a[1])*(b[0]-a[0]))/k;if(t>=0&&t<1&&u>=0&&u<1){const v=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];if(!out.some(w=>Math.hypot(w[0]-v[0],w[1]-v[1])<.02))out.push(v)}}}return out}
function join(A,B,o){const O=inter(A,B);if(areaAll(O)<.5)return null;const r=o.r;if(areaAll(O)>areaAll(B)*.985||areaAll(O)>areaAll(A)*.985){const inA=areaAll(O)>areaAll(B)*.985;let big=inA?A:B,sm=inA?B:A;const rr=offset(offset(sm,-r*1.05),r*1.05),X=rr.length?rr:sm;big=diff(big,X);const f=p=>offset(p,-(o.fit||0)/2);return{A:f(inA?big:X),B:f(inA?X:big),fullA:inA?big:X,fullB:inA?X:big,made:0,inlay:true,h:0}}
  const parts=p=>tree(p).length;let A1=null,B1=null,seam=null;const X=crossings(A,B);
  if(X.length===2){const[P,Q]=X,d=Math.hypot(Q[0]-P[0],Q[1]-P[1])||1,t=[(Q[0]-P[0])/d,(Q[1]-P[1])/d],nr=[-t[1],t[0]],Z=1e4,half=s=>{const q=[[P[0]-t[0]*Z,P[1]-t[1]*Z],[P[0]+t[0]*Z,P[1]+t[1]*Z],[P[0]+t[0]*Z+nr[0]*Z*s,P[1]+t[1]*Z+nr[1]*Z*s],[P[0]-t[0]*Z+nr[0]*Z*s,P[1]-t[1]*Z+nr[1]*Z*s]];return area(q)<0?[q.reverse()]:[q]};
    const side=areaAll(inter(diff(B,A),half(1)))>areaAll(inter(diff(B,A),half(-1)))?1:-1,a=diff(A,inter(O,half(side))),b=diff(B,inter(O,half(-side)));if(d>2&&parts(a)<=parts(A)&&parts(b)<=parts(B)){A1=a;B1=b;seam=[[P,Q]]}}
  if(!A1){const b=diff(B,A),a=diff(A,B),sw=parts(b)-parts(B)>parts(a)-parts(A);if(sw){const x=join(B,A,o);return x&&{...x,A:x.B,B:x.A,fullA:x.fullB,fullB:x.fullA}}A1=A;B1=b;seam=[];for(const p of A)clipLine(p,1,B).forEach(q=>seam.push(q.c?q.p.concat([q.p[0]]):q.p))}
  const rnd=p=>{let q=offset(offset(p,r*1.05),-r*1.05);q=offset(offset(q,-r*1.05),r*1.05);return q};
  const lo=rMin(r),lim=Math.sqrt(Math.min(areaAll(A1),areaAll(B1)))*.13,used=[];let made=0,h=0;const U=union(A1.concat(B1));let A2=A1;
  const Z=C.lens;for(const sm of seam){const L=Z(sm,0),T=L[L.length-1],k=Math.max(1,Math.min(4,Math.round(T/60)));for(let i=0;i<k;i++){let done=false;for(let R=Math.max(lo,Math.min(lim,T/k*.3,14));R>=lo*.999&&!done;R=R>lo*1.001?Math.max(lo,R*.84):0){const kb=knob(R,Math.max(.4,R*.5)),mg=Math.max(1.2,.35*R);
      for(const dd of[0,.08,-.08,.16,-.16,.24,-.24,.32,-.32]){const s=T*(i+.5)/k+dd*T/k,at=q=>{q=Math.max(0,Math.min(T,q));let j=1;while(j<L.length-1&&L[j]<q)j++;const a=sm[j-1],b=sm[j],w=(q-L[j-1])/((L[j]-L[j-1])||1);return[a[0]+(b[0]-a[0])*w,a[1]+(b[1]-a[1])*w]};if(s-A0*R<0||s+A0*R>T)continue;const p=at(s-A0*R),q=at(s+A0*R),l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l<A0*R*1.5)continue;const tx=(q[0]-p[0])/l,ty=(q[1]-p[1])/l,m=[(p[0]+q[0])/2,(p[1]+q[1])/2],toB=inside([m[0]-ty*R*1.5,m[1]+tx*R*1.5],B1)?1:-1;
        for(const w of[toB,-toB]){const P=put(kb,m[0],m[1],tx,ty,w),big=offset([P],mg);if(areaAll(inter(big,U))<areaAll(big)*.997||used.some(u=>inter(big,u).length))continue;const head=put(knob(R,-R*.8),m[0],m[1],tx,ty,w);if(w===toB){if(areaAll(inter([head],B1))<area(head)*.97)continue;A2=union(A2.concat([P]))}else{if(areaAll(inter([head],A1))<area(head)*.97)continue;A2=diff(A2,[P])}used.push(big);made++;h=Math.max(h,HK*R);done=true;break}if(done)break}}}}
  // скругляем углы шва под фрезу только в зоне наложения
  const zone=union(O.concat(used.length?union(used.flat()):[])),A3=union(diff(A2,zone).concat(inter(rnd(A2),zone)));const fA=union(inter(A3,U)),fB=diff(U,fA),big=p=>p.filter(q=>Math.abs(area(q))>.6);
  const broke=parts(fA)>parts(A)||parts(big(fB))>parts(B);return{broke,A:big(offset(fA,-(o.fit||0)/2)),B:big(offset(fB,-(o.fit||0)/2)),fullA:fA,fullB:fB,made,h}}
Object.assign(C,{pz:{knob,split,join,bake,dress,suggest,sMin,rMin,clipLine}});if(typeof module!=='undefined'&&module.exports)module.exports=C;
})(typeof window!=='undefined'?window:globalThis);
