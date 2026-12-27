// КуполКит — геометрия: сетка купола, узлы, рёбра, детали
'use strict';
const C={};
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(a[0],a[1],a[2]),norm=a=>mul(a,1/(len(a)||1)),deg=r=>r*180/Math.PI,rad=d=>d*Math.PI/180;
const M4=(x,y,z,o)=>[...x,0,...y,0,...z,0,...o,1];
C.DEF={name:'Мой купол',D:6000,H:3200,v:0,cut:0,maxL:1500,base:'ground',hw:1000,leg:0,legAlt:true,sys:'slot',
  slot:{t:18,h:150,boards:1,gap:30,ten:45,bolt:12,sp:450,cl:.15,disc:'round'},
  beam:{shape:'rect',b:30,h:30,wall:4,sock:35,screw:4,cl:.3},tube:{d:25,wall:1.5,hole:10,edge:18,flat:55},frame:{b:45,h:95},
  clad:{type:'none',t:9,gap:6},sheet:{L:2500,W:1250,m:12,s:10},stock:3000,
  cnc:{d:6,ap:4,feed:1800,plunge:500,rpm:18000,tabs:4,tabH:4,tabW:8},mat:{sheet:'birch',wood:'pine',tube:'steel'},mark:{num:true,hint:true,depth:.6,size:14,text:''},model:{fit:'asm',D:240,auto:true,t:2,cl:.12,mat:'basic',q:'std'},
  load:{snow:.9,wind:.4,clad:8},cur:'zł',prices:{},removed:[]};
C.SYS={slot:'Фанера в паз',print:'Печатные узлы',bolt:'Труба на болт',frame:'Треугольные рамы'};
C.BASE={ground:'На землю',wall:'На стенах',legs:'На ножках'};
C.CLAD={none:'Без обшивки',ply:'Фанера',osb:'ОСП',poly:'Поликарбонат',film:'Плёнка или тент'};

// ——— материалы: прочность расчётная, Н/мм²; pr — цена листа 2500×1250 за 1 мм толщины или м³
C.SHEET={birch:{n:'Фанера берёзовая',E:9000,G:600,fc:14,ft:16,fm:17,rho:680,al:.2,pr:15,th:[4,6,9,12,15,18,21,24,27,30],d:'Самая прочная для шипов и пазов.'},
 soft:{n:'Фанера хвойная',E:7000,G:350,fc:9,ft:8,fm:10,rho:520,al:.2,pr:9,th:[9,12,15,18,21,24],d:'Легче и дешевле, но слабее берёзовой.'},
 osb:{n:'ОСП-3',E:3800,G:1000,fc:7.5,ft:4.8,fm:8,rho:620,al:.2,pr:4.5,th:[9,12,15,18,22,25],d:'Дёшево. Шипы крошатся, берите от 18 мм и две доски в ребро.'},
 mdf:{n:'МДФ',E:2700,G:700,fc:6,ft:5,fm:8,rho:750,al:.2,pr:7,th:[6,8,10,12,16,18,19,22,25,28],d:'Только внутри помещения: от влаги разбухает.'},
 board:{n:'Мебельный щит, сосна',E:9000,G:500,fc:11,ft:6,fm:12,rho:480,al:.2,pr:14,th:[18,20,28,40],d:'Волокна пускайте вдоль рёбер. Диски из щита могут расколоться, для них лучше фанера.'}};
C.WOOD={pine:{n:'сосна или ель C24',s:'Сосна, ель',E:11000,G:690,fc:14.5,ft:10,fm:16.6,rho:480,al:.2,pr:2600},larch:{n:'лиственница C30',s:'Лиственница',E:12000,G:750,fc:16,ft:12.5,fm:20,rho:600,al:.2,pr:4400},oak:{n:'дуб D30',s:'Дуб',E:11000,G:690,fc:16.6,ft:12.5,fm:20.8,rho:690,al:.2,pr:8500}};
C.TUBE={steel:{n:'сталь S235',s:'Сталь оцинкованная',E:210000,G:81000,fc:213,ft:213,fm:213,fk:235,rho:7850,al:.34,pr:.55},alu:{n:'алюминий 6060 T66',s:'Алюминий',E:70000,G:27000,fc:136,ft:136,fm:136,fk:150,rho:2700,al:.32,pr:.95}};
C.matOf=S=>S.sys==='slot'?C.SHEET[S.mat.sheet]:S.sys==='bolt'?C.TUBE[S.mat.tube]:C.WOOD[S.mat.wood];
C.matName=(S,s)=>s.mat==='main'?C.SHEET[S.mat.sheet].n:C.CLAD[s.mat]||'Лист';

// ——— сетка: икосаэдр вершиной вверх, частота v, до ряда n
const cacheU={};
C.unit=v=>{ if(cacheU[v]) return cacheU[v]; const z=1/Math.sqrt(5),r=2/Math.sqrt(5),P=[[0,0,1]]; for(let i=0;i<5;i++) P.push([r*Math.cos(rad(72*i)),r*Math.sin(rad(72*i)),z]); for(let i=0;i<5;i++) P.push([r*Math.cos(rad(72*i+36)),r*Math.sin(rad(72*i+36)),-z]); P.push([0,0,-1]);
  const rowOf=i=>i===0?0:i<6?1:i<11?2:3,U=i=>1+(i+5)%5,L=i=>6+(i+5)%5,F=[]; for(let i=0;i<5;i++) F.push([0,U(i),U(i+1)],[U(i),L(i-1),L(i)],[U(i),L(i),U(i+1)],[L(i),11,L(i+1)]);
  const V=[],T=[],ix=new Map(); const at=(f,a,b,c)=>{ const q=norm(add(add(mul(P[f[0]],a),mul(P[f[1]],b)),mul(P[f[2]],c))),k=q.map(x=>Math.round(x*1e5)).join(); if(!ix.has(k)){ ix.set(k,V.length); V.push({p:q,row:Math.round((rowOf(f[0])*a+rowOf(f[1])*b+rowOf(f[2])*c))}); } return ix.get(k); };
  for(const f of F) for(let i=0;i<v;i++) for(let j=0;j<v-i;j++){ const g=(x,y)=>at(f,v-x-y,x,y); T.push([g(i,j),g(i+1,j),g(i,j+1)]); if(i+j<v-1) T.push([g(i+1,j),g(i+1,j+1),g(i,j+1)]); }
  const rows={}; V.forEach((q,i)=>(rows[q.row]??=[]).push(i)); for(const k in rows){ rows[k].sort((a,b)=>((Math.atan2(V[a].p[1],V[a].p[0])+6.28319+1e-6)%6.28319)-((Math.atan2(V[b].p[1],V[b].p[0])+6.28319+1e-6)%6.28319)); rows[k].forEach((i,j)=>V[i].k=j); }
  return cacheU[v]={V,T,rows}; };
C.cuts=v=>{ const u=C.unit(v),r=[]; for(let n=Math.max(v,1);n<=2*v;n++){ const q=u.rows[n].map(i=>u.V[i].p),zb=q.reduce((a,p)=>a+p[2],0)/q.length; if(Math.abs(zb)<.56) r.push({n,zb,label:`${n}/${3*v}`}); } return r; };
// размеры узла
C.dims=S=>{ const s=S.slot; if(S.sys==='slot'){ const T=s.boards*s.t+(s.boards-1)*s.gap; return{off:s.h/2+s.t,zb0:S.base==='legs'?Math.max(35,s.bolt*2+15)*(S.mini?.2:1)+s.t:T/2+s.t,T}; }
  if(S.sys==='print'){ const b=S.beam,h=b.shape==='rect'?b.h:b.b; return{off:h/2+b.wall,zb0:b.b/2+b.wall+(S.base==='legs'?10:0),T:b.b+2*b.wall}; }
  if(S.sys==='bolt') return{off:S.tube.d/2,zb0:S.tube.d*.82,T:S.tube.flat*.8}; return{off:0,zb0:0,T:0}; };
C.fit=(S,v,cut)=>{ const u=C.unit(v),d=C.dims(S),extra=S.base==='wall'?S.hw:S.base==='legs'?S.leg:0; let R=S.D/2-d.off,sz=1; const id=[]; u.V.forEach((q,i)=>q.row<=cut.n&&id.push(i));
  const br=u.rows[cut.n].reduce((a,i)=>a+Math.hypot(u.V[i].p[0],u.V[i].p[1]),0)/u.rows[cut.n].length; let N;
  for(let it=0;it<14;it++){ const zt=d.zb0+extra,oz=S.base==='legs'?d.zb0:zt; N=id.map(i=>{ const q=u.V[i]; let p=q.p; if(q.row===cut.n){ const k=br/Math.hypot(p[0],p[1]); p=[p[0]*k*R,p[1]*k*R,S.base==='legs'?d.zb0:zt]; } else p=[p[0]*R,p[1]*R,zt+(p[2]-cut.zb)*sz*R]; return{u:i,row:q.row,k:q.k,p,n:norm(sub(p,[0,0,oz]))}; });
    const w=Math.max(...N.map(q=>Math.hypot(q.p[0],q.p[1])+d.off*Math.hypot(q.n[0],q.n[1]))); R*=S.D/2/w; sz=Math.max(.05,(S.H-d.off-zt)/((1-cut.zb)*R)); }
  return{N,R,sz,v,cut,d,extra}; };
C.pick=S=>{ const best=v=>{ let b=null; for(const c of C.cuts(v)){ if(S.cut&&S.v&&c.n!==S.cut) continue; const f=C.fit(S,v,c); f.cost=Math.abs(Math.log(f.sz))+1.1*c.zb*c.zb; if(!b||f.cost<b.cost) b=f; } return b||C.fit(S,v,C.cuts(v)[0]); };
  const maxE=f=>{ const u=C.unit(f.v),m=new Map(f.N.map(q=>[q.u,q.p])); let L=0; for(const t of u.T) if(t.every(i=>m.has(i))) for(let k=0;k<3;k++) L=Math.max(L,len(sub(m.get(t[k]),m.get(t[(k+1)%3])))); return L; };
  if(S.v) return best(S.v); for(let v=2;v<=6;v++){ const f=best(v); if(maxE(f)<=S.maxL||v===6) return f; } };

// ——— каркас: узлы, рёбра, грани
C.mesh=S=>{ const f=C.pick(S),u=C.unit(f.v),n=f.cut.n,nodes=[],map=new Map(); const gone=new Set(S.removed); const alt=S.base==='legs'&&S.legAlt&&f.v%2===0&&S.sys!=='frame';
  const push=(o)=>{ o.id=nodes.length; nodes.push(o); return o.id; };
  for(const q of f.N){ const foot=S.base==='legs'&&q.row===n; if(foot&&alt&&q.k%2) continue; const key=`${q.row}.${q.k}`; if(gone.has(key)) continue; map.set(q.u,push({key,row:q.row,k:q.k,p:q.p,n:q.n,kind:foot?'foot':'dome',floor:q.row===n&&S.base!=='wall'})); }
  const E=new Map(),faces=[]; const mk=(a,b,kind)=>{ const A=nodes[a],B=nodes[b]; if(A.kind==='foot'&&B.kind==='foot') return; const key=[A.key,B.key].sort().join('-'); if(gone.has(key)||E.has(key)) return; E.set(key,{key,a,b,kind:kind||(A.row===n&&B.row===n?'ring':A.kind==='foot'||B.kind==='foot'?'leg':'dome'),row:Math.min(A.row,B.row)}); };
  for(const t of u.T){ const q=t.map(i=>map.get(i)); for(let k=0;k<3;k++){ const a=q[k],b=q[(k+1)%3]; if(a!=null&&b!=null) mk(a,b); } if(q.every(x=>x!=null)) faces.push(q); }
  if(S.base==='wall'){ const top=nodes.filter(q=>q.row===n).sort((a,b)=>a.k-b.k),cnt=u.rows[n].length,bot={}; top.forEach(q=>{ const key=`${n+1}.${q.k}`; if(!gone.has(key)) bot[q.k]=push({key,row:n+1,k:q.k,p:[q.p[0],q.p[1],f.d.zb0],n:q.n,kind:'wall',floor:true}); }); top.forEach(q=>{ if(bot[q.k]!=null) mk(q.id,bot[q.k],'post'); const k2=(q.k+1)%cnt,t2=top.find(z=>z.k===k2); if(bot[q.k]!=null&&bot[k2]!=null) mk(bot[q.k],bot[k2],'ring'); if(t2&&bot[q.k]!=null&&bot[k2]!=null) faces.push([q.id,bot[q.k],bot[k2],t2.id]); }); }
  // узел без рёбер не нужен
  let edges=[...E.values()]; const degr=nodes.map(()=>0); edges.forEach(e=>{degr[e.a]++;degr[e.b]++;}); const re=[],nn=[]; nodes.forEach((q,i)=>{ if(degr[i]>0){ re[i]=nn.length; q.id=nn.length; nn.push(q); } }); edges.forEach(e=>{e.a=re[e.a];e.b=re[e.b];});
  const ek=new Set(edges.map(e=>e.a<e.b?e.a+'_'+e.b:e.b+'_'+e.a)); const has=(a,b)=>ek.has(a<b?a+'_'+b:b+'_'+a);
  const fs=faces.map(q=>q.map(i=>re[i])).filter(q=>q.every(i=>i!=null)).map(q=>({q,full:q.every((a,k)=>has(a,q[(k+1)%q.length])),row:Math.min(...q.map(i=>nn[i].row))}));
  // грани: обход против часовой, если смотреть снаружи
  for(const F of fs){ const [a,b,c]=F.q.map(i=>nn[i].p); if(dot(cross(sub(b,a),sub(c,a)),nn[F.q[0]].n)<0) F.q.reverse(); }
  // рёбра: плоскость, углы
  for(const e of edges){ const A=nn[e.a],B=nn[e.b],d=sub(B.p,A.p); e.L=len(d); e.x=mul(d,1/e.L); e.y=norm(sub(A.n,mul(e.x,dot(A.n,e.x)))); e.z=cross(e.x,e.y); e.dA=Math.asin(-dot(e.x,A.n)); e.dB=Math.asin(dot(e.x,B.n)); e.tw=Math.abs(dot(B.n,e.z)); }
  for(const q of nn){ q.e1=Math.hypot(q.n[0],q.n[1])<1e-6?[1,0,0]:norm(cross([0,0,1],q.n)); q.e2=cross(q.n,q.e1); q.ed=[]; }
  edges.forEach((e,i)=>{ e.i=i; for(const [k,s] of [[e.a,1],[e.b,-1]]){ const q=nn[k],d=mul(e.x,s); q.ed.push({e:i,end:s>0?0:1,az:(deg(Math.atan2(dot(d,q.e2),dot(d,q.e1)))+360)%360,del:s>0?e.dA:e.dB}); } });
  let th=180; nn.forEach(q=>{ q.ed.sort((a,b)=>a.az-b.az); for(let i=0;i<q.ed.length&&q.ed.length>1;i++) th=Math.min(th,(q.ed[(i+1)%q.ed.length].az-q.ed[i].az+360)%360||360); });
  return{fit:f,nodes:nn,edges,faces:fs,th,n,S}; };

// ——— типы рёбер и узлов
C.letter=i=>i<26?String.fromCharCode(65+i):C.letter(Math.floor(i/26)-1)+String.fromCharCode(65+i%26);
C.types=m=>{ const T=[]; for(const e of m.edges){ const fl=e.dA<e.dB-1e-4,a=fl?e.dB:e.dA,b=fl?e.dA:e.dB; let t=T.find(t=>Math.abs(t.L-e.L)<.3*Math.min(1,m.S.D/1000)&&Math.abs(t.a-a)<.002&&Math.abs(t.b-b)<.002); if(!t) T.push(t={L:e.L,a,b,qty:0,kinds:new Set()}); t.qty++; t.kinds.add(e.kind); e.flip=fl; e.t=t; }
  T.sort((a,b)=>a.L-b.L).forEach((t,i)=>t.name=C.letter(i));
  const H=[]; for(const q of m.nodes){ const L=q.ed.map(x=>({az:x.az,n:m.edges[x.e].t.name,del:x.del})); if(q.floor) L.push({az:270,n:'_',del:0}); L.sort((a,b)=>a.az-b.az); let best=null; const N=L.length;
      for(const s of m.S.sys==='print'?[1]:[1,-1]) for(let i=0;i<N;i++){ const seq=[]; for(let j=0;j<N;j++){ const c=L[((i+s*j)%N+N)%N],d=L[((i+s*(j+1))%N+N)%N]; seq.push(c.n+(Math.round(((s*(d.az-c.az)%360+360)%360||360)*4)/4).toFixed(1)+'/'+Math.round(deg(c.del)*4)); } const k=seq.join(' '); if(!best||k<best.k) best={k,i,s}; }
      let h=H.find(h=>h.k===best.k); if(!h){ h={k:best.k,qty:0,row:q.row,floor:q.floor,kind:q.kind,arms:[]}; for(let j=0;j<N;j++){ const c=L[((best.i+best.s*j)%N+N)%N]; h.arms.push({az:((best.s*(c.az-L[best.i].az))%360+360)%360,n:c.n,del:c.del}); } H.push(h); }
      h.qty++; q.t=h; q.rot=L[best.i].az; q.mir=best.s<0; }
  H.sort((a,b)=>a.row-b.row||b.qty-a.qty).forEach((h,i)=>h.name=String(i+1));
  const mr=Math.max(...m.nodes.map(q=>q.row)); T.forEach(t=>{t.to=[new Set(),new Set()];t.rows=new Set();}); for(const e of m.edges){ if(Math.abs(e.dA-e.dB)<=1e-4) e.flip=+m.nodes[e.a].t.name>+m.nodes[e.b].t.name; const a=m.nodes[e.flip?e.b:e.a].t.name,b=m.nodes[e.flip?e.a:e.b].t.name; e.t.to[0].add(a); e.t.to[1].add(b); e.t.rows.add(mr-e.row+1); } return{edges:T,hubs:H}; };

// ——— контуры
C.circle=(x,y,r,n=48)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(2*Math.PI*i/n),y+r*Math.sin(2*Math.PI*i/n)]);
C.area=p=>{ let a=0; for(let i=0;i<p.length;i++){ const [x,y]=p[i],[u,v]=p[(i+1)%p.length]; a+=x*v-u*y; } return a/2; };
C.bbox=p=>{ let a=1e9,b=1e9,c=-1e9,d=-1e9; for(const [x,y] of p){ a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y); } return[a,b,c,d]; };
// «собачья косточка» в углу p: пустота между направлениями на соседей
C.bone=(pv,p,nx,r)=>{ if(r<=0) return[p]; const a=[pv[0]-p[0],pv[1]-p[1]],b=[nx[0]-p[0],nx[1]-p[1]],la=Math.hypot(...a),lb=Math.hypot(...b),ua=[a[0]/la,a[1]/la],ub=[b[0]/lb,b[1]/lb]; let d=[ua[0]+ub[0],ua[1]+ub[1]]; const ld=Math.hypot(...d); if(ld<.05) return[p]; d=[d[0]/ld,d[1]/ld]; const cs=ua[0]*d[0]+ua[1]*d[1],k=2*r*cs; if(k>Math.min(la,lb)*.9) return[p]; const c=[p[0]+d[0]*r,p[1]+d[1]*r],s=[p[0]+ua[0]*k,p[1]+ua[1]*k],e=[p[0]+ub[0]*k,p[1]+ub[1]*k],a0=Math.atan2(s[1]-c[1],s[0]-c[0]),am=Math.atan2(p[1]-c[1],p[0]-c[0]),a1=Math.atan2(e[1]-c[1],e[0]-c[0]),w=x=>{x%=2*Math.PI;return x>Math.PI?x-2*Math.PI:x<-Math.PI?x+2*Math.PI:x;},n=5,o=[]; for(let i=0;i<=n;i++) o.push(a0+w(am-a0)*i/n); for(let i=1;i<=n;i++) o.push(am+w(a1-am)*i/n); return o.map(t=>[c[0]+r*Math.cos(t),c[1]+r*Math.sin(t)]); };
C.boned=(pts,r)=>{ const o=[]; pts.forEach((q,i)=>{ if(q[2]) o.push(...C.bone(pts[(i-1+pts.length)%pts.length],q,pts[(i+1)%pts.length],r)); else o.push([q[0],q[1]]); }); return o; };
C.rect=(cx,cy,w,h,az=0,r=0)=>{ const c=Math.cos(az),s=Math.sin(az); return C.boned([[-w/2,-h/2,1],[w/2,-h/2,1],[w/2,h/2,1],[-w/2,h/2,1]],r).map(([x,y])=>[cx+x*c-y*s,cy+x*s+y*c]); };
// однолинейный шрифт для гравировки, клетка 4×6
const FN={'0':[[0,0,4,0,4,6,0,6,0,0]],'1':[[1,5,2,6,2,0],[1,0,3,0]],'2':[[0,5,1,6,3,6,4,5,4,4,0,0,4,0]],'3':[[0,6,4,6,2,3.5,4,2.5,4,1,3,0,1,0,0,1]],'4':[[3,0,3,6,0,2,4,2]],'5':[[4,6,0,6,0,3.5,3,3.5,4,2.5,4,1,3,0,0,0]],'6':[[4,6,1,6,0,5,0,0,4,0,4,3,0,3]],'7':[[0,6,4,6,1.5,0]],'8':[[0,0,4,0,4,6,0,6,0,0],[0,3,4,3]],'9':[[0,0,3,0,4,1,4,6,0,6,0,3,4,3]],
A:[[0,0,0,4,2,6,4,4,4,0],[0,2.5,4,2.5]],B:[[0,0,0,6,3,6,4,5,4,4,3,3.2,4,2.4,4,1,3,0,0,0],[0,3.2,3,3.2]],C:[[4,5,3,6,1,6,0,5,0,1,1,0,3,0,4,1]],D:[[0,0,0,6,2.5,6,4,4.5,4,1.5,2.5,0,0,0]],E:[[4,6,0,6,0,0,4,0],[0,3,3,3]],F:[[4,6,0,6,0,0],[0,3,3,3]],G:[[4,5,3,6,1,6,0,5,0,1,1,0,4,0,4,3,2,3]],H:[[0,0,0,6],[4,0,4,6],[0,3,4,3]],I:[[2,0,2,6],[1,0,3,0],[1,6,3,6]],J:[[4,6,4,1,3,0,1,0,0,1]],K:[[0,0,0,6],[4,6,0,2.5],[1.4,3.7,4,0]],L:[[0,6,0,0,4,0]],M:[[0,0,0,6,2,3,4,6,4,0]],N:[[0,0,0,6,4,0,4,6]],O:[[1,0,3,0,4,1,4,5,3,6,1,6,0,5,0,1,1,0]],P:[[0,0,0,6,3,6,4,5,4,4,3,3,0,3]],Q:[[1,0,3,0,4,1,4,5,3,6,1,6,0,5,0,1,1,0],[2.5,1.5,4.3,-.4]],R:[[0,0,0,6,3,6,4,5,4,4,3,3,0,3],[2,3,4,0]],S:[[4,5,3,6,1,6,0,5,0,4,1,3,3,3,4,2,4,1,3,0,1,0,0,1]],T:[[0,6,4,6],[2,0,2,6]],U:[[0,6,0,1,1,0,3,0,4,1,4,6]],V:[[0,6,2,0,4,6]],W:[[0,6,1,0,2,4,3,0,4,6]],X:[[0,0,4,6],[0,6,4,0]],Y:[[0,6,2,3,4,6],[2,3,2,0]],Z:[[0,6,4,6,0,0,4,0]],'-':[[1,3,3,3]],'.':[[1.8,0,2.2,0]]};
Object.assign(FN,{'^':[[2,0,2,6],[.4,4,2,6,3.6,4]],'/':[[.5,0,3.5,6]],',':[[2,.8,1.6,-.8]],'+':[[2,1.2,2,4.8],[.2,3,3.8,3]],'№':[[0,0,0,6,2.4,0,2.4,6],[3.2,3.4,4.2,3.4,4.2,5,3.2,5,3.2,3.4],[3.2,2.4,4.2,2.4]],
'Б':[[4,6,0,6,0,0,3,0,4,1,4,2.4,3,3.4,0,3.4]],'Г':[[0,0,0,6,4,6]],'Д':[[0,-1,0,0,4,0,4,-1],[.7,0,1.4,6,3.4,6,3.4,0]],'Ж':[[2,0,2,6],[0,0,2,3,0,6],[4,0,2,3,4,6]],'И':[[0,6,0,0,4,6,4,0]],'Й':[[0,5.2,0,0,4,5.2,4,0],[1.2,6.6,2,6,2.8,6.6]],'Л':[[0,0,1,.6,1.6,6,4,6,4,0]],'П':[[0,0,0,6,4,6,4,0]],'У':[[0,6,2,2.6],[4,6,1.4,0,.4,0]],'Ф':[[2,0,2,6],[1,1.4,3,1.4,4,2.4,4,4,3,5,1,5,0,4,0,2.4,1,1.4]],'Ц':[[0,6,0,0,4,0,4,6],[4,0,4.4,0,4.4,-1]],'Ч':[[0,6,0,3.6,1,2.8,4,2.8],[4,6,4,0]],'Ш':[[0,6,0,0,4,0,4,6],[2,0,2,6]],'Щ':[[0,6,0,0,4,0,4,6],[2,0,2,6],[4,0,4.5,0,4.5,-1]],'Ъ':[[0,6,1,6,1,0,3.2,0,4,.8,4,2.4,3.2,3.2,1,3.2]],'Ы':[[0,6,0,0,2,0,2.6,.8,2.6,2.4,2,3.2,0,3.2],[4,0,4,6]],'Ь':[[0,6,0,0,3,0,4,1,4,2.4,3,3.4,0,3.4]],'Э':[[0,5,1,6,3,6,4,5,4,1,3,0,1,0,0,1],[1.4,3,4,3]],'Ю':[[0,0,0,6],[0,3,1.6,3],[1.6,1,2.2,0,3.4,0,4,1,4,5,3.4,6,2.2,6,1.6,5,1.6,1]],'Я':[[4,0,4,6,1,6,0,5,0,4,1,3,4,3],[2,3,0,0]]});
for(const [a,b] of Object.entries({'А':'A','В':'B','Е':'E','К':'K','М':'M','Н':'H','О':'O','Р':'P','С':'C','Т':'T','Х':'X','З':'3'})) FN[a]=FN[b]; FN['Ё']=FN['E'];
C.tw=(s,h)=>(s.length*5.4-1.4)*h/6;
C.CH=s=>[...String(s||'').toUpperCase()].filter(c=>FN[c]||c===' ').join('').slice(0,40);
// надписи на ребре: концы — номера узлов, середина — буква, стрелка наружу, ряд, свой текст
C.ribMarks=(S,t,xa,xb,sp)=>{ const k=S.mark,H=S.slot.h,two=S.slot.boards===2,mini=S.mini; let h=mini?Math.min(H*.6,5):Math.min(k.size,H*(two?.24:.5)); const y=two?H*.29:0,pad=mini?1:Math.min(12,(xb-xa)*.05),W=xb-xa-2*pad; const j=q=>q.size&&q.size<4?[...q].sort((a,b)=>a-b).join('/'):''; const a=k.hint?j(t.to[0]):'',b=k.hint?j(t.to[1]):'',nm=k.num?t.name:'',row=k.hint&&t.rows.size===1?'РЯД '+[...t.rows][0]:''; const own=C.CH(k.text),gp=h*1.1;
  const tries=[[a&&'УЗЕЛ '+a,[nm+(k.hint?' ^':''),row,own],b&&'УЗЕЛ '+b],[a&&'№'+a,[nm+(k.hint?' ^':''),row,own],b&&'№'+b],[a,[nm+(k.hint?'^':''),own],b],[a,[nm+(k.hint?'^':'')],b],[a,[nm],b],['',[nm],'']]; if(mini) tries.splice(0,2);
  for(const f of mini?[1,.85,.7,.55]:[1,.8,.65]) for(const [l,md,rr] of tries){ const q=h*f,m=md.filter(x=>x&&x.trim()).join('   '),wl=l?C.tw(l,q):0,wr=rr?C.tw(rr,q):0,wm=m?C.tw(m,q):0; if(2*Math.max(wl,wr)+wm+2*gp*f>W) continue; return[...(l?C.text(l,xa+pad+wl/2,y,q):[]),...(m?C.text(m,(xa+xb)/2,y,q):[]),...(rr?C.text(rr,xb-pad-wr/2,y,q):[])]; } return[]; };
C.text=(s,x,y,h,az=0)=>{ const k=h/6,w=s.length*5.4-1.4,c=Math.cos(az),n=Math.sin(az),o=[]; [...s].forEach((ch,i)=>(FN[ch]||[]).forEach(l=>{ const q=[]; for(let j=0;j<l.length;j+=2){ const a=(l[j]+i*5.4-w/2)*k,b=(l[j+1]-3)*k; q.push([x+a*c-b*n,y+a*n+b*c]); } o.push(q); })); return o; };

// ——— детали системы «фанера в паз»
C.slotGeo=(S,th)=>{ const s=S.slot,T=s.boards*s.t+(s.boards-1)*s.gap,web=Math.max(1.2,.28*s.t),u1=Math.max((T/2+web)/Math.tan(rad(th/2)),s.bolt/2+Math.max(2,.4*s.t)),u2=u1+s.ten,Rd=u2+(S.mini&&S.mark.hint?Math.max(Math.min(5,1+1.7*s.t),s.t):Math.max(S.mini?2:3,s.t)),c=Math.max(.4,.1*s.t); return{T,u1,u2,Rd,c,a:s.h/2,td:s.t}; };
C.rib=(S,g,t,r)=>{ const h=S.slot.h/2,{u1,u2,Rd,c,a,td}=g,cl=S.slot.cl; // начало в узле A, x вдоль ребра, y наружу
  const end=(del,L,mir)=>{ const cs=Math.cos(del),sn=Math.sin(del),W=(u,w)=>{ const x=u*cs-w*sn,y=u*sn+w*cs; return[mir?L-x:x,y]; }; const at=(sgn)=>{ const U=Rd+c,o=[W(u1,sgn*a),W(u1,sgn*(a+td)),W(u2,sgn*(a+td)),[...W(u2,sgn*a),1],W(U,sgn*a)]; const wq=(sgn*h-U*sn)/cs,q=W(U,wq); if(sgn*(wq-sgn*a)<-.05){ const dr=Math.abs(wq-sgn*a); o.push([q[0]+(mir?-1:1)*Math.max(dr*1.5,1),sgn*h]); } else o.push(q); return o; }; const wT=(h-(Rd+c)*sn)/cs,wB=(-h-(Rd+c)*sn)/cs; return{t:at(1),b:at(-1),neck:Math.min(wT,a)-Math.max(wB,-a)}; };
  const A=end(t.a,t.L),B=end(t.b,t.L,1); const raw=[...A.b,...B.b.slice().reverse(),...B.t,...A.t.slice().reverse()]; // против часовой
  const pts=C.boned(raw,r); const holes=[],xa=Math.max(...A.t.map(p=>p[0]),...A.b.map(p=>p[0])),xb=Math.min(...B.t.map(p=>p[0]),...B.b.map(p=>p[0])); const sp=[]; if(S.slot.boards===2){ const Ls=xb-xa,n=Math.max(1,Math.round(Ls/S.slot.sp)); for(let i=0;i<n;i++) sp.push(xa+Ls*(i+.5)/n); const w=Math.min(2.4*S.slot.t,Ls*.5); sp.forEach(x=>holes.push(C.rect(x,0,w+2*cl,S.slot.t+2*cl,0,r))); }
  return{o:pts,holes,marks:C.ribMarks(S,t,xa,xb,sp),neck:Math.min(A.neck,B.neck),xa,xb,sp,circles:[]}; };
C.disc=(S,g,h,r)=>{ const s=S.slot,cl=s.cl,holes=[],marks=[],eh=S.mini?Math.min(g.Rd-g.u2,16)*.62:Math.min(g.Rd-g.u2,20)*.55; let out; const down=h.arms.find(a=>a.n==='_'); const real=h.arms.filter(a=>a.n!=='_');
  if(s.disc==='poly'&&!down){ const n=real.length>=5?real.length*2:12,R=g.Rd/Math.cos(Math.PI/n); out=C.circle(0,0,R,n); } else out=C.circle(0,0,g.Rd,72);
  if(down){ const a=rad(down.az),dx=Math.cos(a),dy=Math.sin(a),cd=S.base==='legs'?S.dim.zb0-s.t:S.dim.zb0; const hw=Math.sqrt(Math.max(0,g.Rd**2-cd**2)),A=Math.atan2(hw,cd),q=[],n=60; for(let i=0;i<=n;i++){ const f=a+A+(2*Math.PI-2*A)*i/n; q.push([g.Rd*Math.cos(f),g.Rd*Math.sin(f)]); }
    if(S.base==='legs'){ const w=C.tab(S,g),P=(u,v)=>[dx*u-dy*v,dy*u+dx*v]; // шип в пятку
      const v=w/2; q.push(...C.boned([P(cd,-hw),[...P(cd,-v),1],P(cd+s.t,-v),P(cd+s.t,v),[...P(cd,v),1],P(cd,hw)],r).slice(1,-1)); } out=q; }
  for(const a of real){ const f=rad(a.az),cu=(g.u1+g.u2)/2,cx=Math.cos(f),sx=Math.sin(f); for(let j=0;j<s.boards;j++){ const o=s.boards===2?(j?1:-1)*(s.gap+s.t)/2:0; holes.push(C.rect(cx*cu-sx*o,sx*cu+cx*o,s.ten+2*cl,s.t+2*cl,f,r)); } if(S.mark.hint) marks.push(...C.text(a.n,cx*(g.u2+(g.Rd-g.u2)/2),sx*(g.u2+(g.Rd-g.u2)/2),eh,f-Math.PI/2)); }
  let bi=0,bw=0; const srt=real.slice().sort((a,b)=>a.az-b.az); srt.forEach((a,i)=>{ const nx=srt[(i+1)%srt.length],d=(nx.az-a.az+360)%360||360,mid=a.az+d/2,bad=down&&Math.abs(((mid-down.az+540)%360)-180)<50; if(!bad&&d>bw){bw=d;bi=mid;} }); const f=rad(bi),rr=S.mini?(g.u2+g.Rd)/2-.3:(g.u1+g.u2)/2+s.ten*.2; if(S.mark.num) marks.push(...C.text(h.name,Math.cos(f)*rr,Math.sin(f)*rr,eh*(S.mini?1:1.3),f-Math.PI/2));
  return{o:out,holes,marks,circles:[[0,0,s.bolt/2+Math.max(.15,cl)]]}; };
C.tab=(S,g)=>Math.min(g.Rd*.9,Math.max(12*(S.mini?.6:1),g.Rd*.7));
C.sole=(S,g,r)=>{ const s=S.slot,w=2*(g.a+g.td)+Math.max(8,g.Rd*.8),l=2*g.Rd+Math.max(8,g.Rd*.4),tb=C.tab(S,g),k=g.a+g.td/2; const q=[[-w/2,-l/2],[w/2,-l/2],[w/2,l/2],[-w/2,l/2]],e=Math.max(4,g.Rd*.18); return{o:q,holes:[C.rect(k,0,g.td+2*s.cl,tb+2*s.cl,0,r),C.rect(-k,0,g.td+2*s.cl,tb+2*s.cl,0,r)],marks:[],circles:[[w/2-e,l/2-e],[-w/2+e,l/2-e],[w/2-e,-l/2+e],[-w/2+e,-l/2+e]].map(c=>[...c,S.mini?1.1:s.bolt/2+.3])}; };
C.spacer=(S,r)=>{ const s=S.slot,w=Math.min(2.4*s.t,1e4),b=w+Math.max(4,1.1*s.t),g=s.gap/2,e=g+s.t; return{o:C.boned([[-b/2,-g],[-w/2,-g,1],[-w/2,-e],[w/2,-e],[w/2,-g,1],[b/2,-g],[b/2,g],[w/2,g,1],[w/2,e],[-w/2,e],[-w/2,g,1],[-b/2,g]],r),holes:[],marks:[],circles:[]}; };

// ——— сборка всей модели
C.build=S0=>{ const S={...S0}; S.dim=C.dims(S); if(S.sys==='frame'&&S.base==='legs'){ S.base='ground'; S.dim=C.dims(S); }
  const m=C.mesh(S),ty=C.types(m); m.ty=ty; const warn=[],inst=[],parts=[]; m.warn=warn; const r=S.mini?0:S.cnc.d/2+.1; const P=o=>{ o.qty=0; parts.push(o); return o; }; const put=(p,M,x)=>{ p.qty++; inst.push({p,M,...x}); };
  const mxD=Math.max(...m.edges.map(e=>Math.max(Math.abs(e.dA),Math.abs(e.dB))));
  if(S.sys==='slot'){ const g=m.g=C.slotGeo(S,m.th),s=S.slot; let neck=1e9;
    for(const t of ty.edges){ const q=C.rib(S,g,t,r); if(q.xb-q.xa<20*(S.mini?.2:1)) t.bad=1; neck=Math.min(neck,q.neck/s.h); t.part=P({name:t.name,kind:'rib',th:s.t,...q,type:t}); t.part.sizeL=t.L; }
    if(ty.edges.some(t=>t.bad)) warn.push('Рёбра слишком короткие для таких узлов: уменьшите частоту, длину шипа или зазор между досками.'); else if(neck<.45) warn.push(`Ребро у узла ослаблено до ${Math.round(neck*100)} % высоты: увеличьте глубину ребра или возьмите частоту больше.`);
    const sp=s.boards===2?P({name:'S1',kind:'spacer',th:s.t,...C.spacer(S,r)}):null; const shim=S.base!=='legs'&&!S.mini?P({name:'S2',kind:'shim',th:s.t,o:[[0,0],[120,0],[120,s.h],[0,s.h]].map(q=>q.map(v=>v)),holes:[],marks:[],circles:[]}):null;
    for(const e of m.edges){ const A=m.nodes[e.flip?e.b:e.a],x=e.flip?mul(e.x,-1):e.x,z=e.flip?mul(e.z,-1):e.z,pt=e.t.part; for(let j=0;j<s.boards;j++){ const o=s.boards===2?(j?1:-1)*(s.gap+s.t)/2:0; put(pt,M4(x,e.y,z,add(A.p,mul(z,o-s.t/2))),{ref:e,row:e.row,j}); } if(sp) pt.sp.forEach(q=>put(sp,M4(x,z,mul(e.y,-1),add(add(A.p,mul(x,q)),mul(e.y,s.t/2))),{ref:e,row:e.row,sub:1})); if(shim&&e.kind==='ring'&&A.floor){ const c=add(A.p,mul(x,e.L/2)); const o=[c[0]-x[0]*60-e.y[0]*s.h/2,c[1]-x[1]*60-e.y[1]*s.h/2,0]; put(shim,M4(x,e.y,cross(x,e.y),cross(x,e.y)[2]>0?o:[o[0],o[1],s.t]),{ref:e,row:m.n+2,sub:1}); } }
    let sole=null; for(const h of ty.hubs) h.part=P({name:h.name,kind:'disc',th:s.t,...C.disc(S,g,h,r),type:h}); if(S.base==='legs') sole=P({name:'S3',kind:'sole',th:s.t,...C.sole(S,g,r)});
    for(const q of m.nodes){ const c=Math.cos(rad(q.rot)),n=Math.sin(rad(q.rot)); let X=add(mul(q.e1,c),mul(q.e2,n)),Y=add(mul(q.e1,-n),mul(q.e2,c)),Z=q.n; if(q.mir){ Y=mul(Y,-1); Z=mul(Z,-1); } for(const w of [g.a,-g.a-g.td]) put(q.t.part,M4(X,Y,Z,add(q.p,mul(q.n,q.mir?w+g.td:w))),{node:q,row:q.row,out:w>0}); if(sole&&q.floor) put(sole,M4(q.n,q.e1.map((v,i)=>v),cross(q.n,q.e1),[q.p[0],q.p[1],cross(q.n,q.e1)[2]>0?0:s.t]),{node:q,row:q.row,sub:1}); }
    m.hubR=g.Rd; if(2*g.Rd>Math.min(...ty.edges.map(t=>t.L))*.8) warn.push('Диски почти касаются друг друга: уменьшите частоту или длину шипа.'); }
  if(S.sys==='print') C.buildPrint(S,m,P,put,warn);
  if(S.sys==='bolt') C.buildBolt(S,m,P,put,warn);
  if(S.sys==='frame') C.buildFrame(S,m,P,put,warn);
  if(mxD>rad(38)) warn.push(`Есть крутой излом в узле, ${Math.round(deg(mxD))}°. Возьмите частоту больше или другую высоту.`);
  if(m.fit.sz<.7||m.fit.sz>1.4) warn.push(`Купол ${m.fit.sz<1?'сплющен':'вытянут'} по высоте в ${(m.fit.sz<1?1/m.fit.sz:m.fit.sz).toFixed(2).replace('.',',')} раза. Круглее станет при высоте около ${Math.round((m.fit.d.zb0+m.fit.extra+(1-m.fit.cut.zb)*m.fit.R+m.fit.d.off)/50)*50} мм${S.base==='ground'?' или на стенах':''}.`);
  if(m.edges.some(e=>e.tw>.01)) warn.push('Часть рёбер скручена относительно узлов. Поменяйте высоту или основание.');
  if(!S.mini) C.cladding(S,m,P,inst,warn);
  m.parts=parts.filter(p=>p.qty>0); m.inst=inst; m.S=S; C.facts(m); return m; };

// печатные узлы: брусок или труба вставляется в гнездо
C.box=(x0,x1,b,h)=>{ const v=[]; for(const x of [x0,x1]) v.push([x,-h/2,-b/2],[x,h/2,-b/2],[x,h/2,b/2],[x,-h/2,b/2]); return{v,t:[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0]}; };
C.cyl=(x0,x1,r,n=28)=>{ const v=[],t=[]; for(const x of [x0,x1]) for(let i=0;i<n;i++) v.push([x,r*Math.cos(2*Math.PI*i/n),r*Math.sin(2*Math.PI*i/n)]); for(let i=0;i<n;i++){ const j=(i+1)%n; t.push(i,i+n,j+n,i,j+n,j); if(i&&i<n-1) t.push(0,i,i+1,n,n+i+1,n+i); } for(let i=0;i<t.length;i+=3){ const k=t[i+1]; t[i+1]=t[i+2]; t[i+2]=k; } return{v,t}; };
C.outw=q=>{ let vol=0; for(let i=0;i<q.t.length;i+=3) vol+=dot(q.v[q.t[i]],cross(q.v[q.t[i+1]],q.v[q.t[i+2]])); if(vol<0) for(let i=0;i<q.t.length;i+=3){ const k=q.t[i+1]; q.t[i+1]=q.t[i+2]; q.t[i+2]=k; } return q; };
C.buildPrint=(S,m,P,put,warn)=>{ const b=S.beam,rd=b.shape==='round',B=b.b,H=rd?b.b:b.h,Wo=B+2*b.wall; const r0=Wo/2/Math.tan(rad(m.th/2))+3; m.r0=r0; m.hubR=r0+b.sock;
  for(const t of m.ty.edges){ const L=t.L-2*(r0+1); t.cut=L; if(L<2*b.sock+20) t.bad=1; t.part=P({name:t.name,kind:'beam',mesh:C.outw(rd?C.cyl(0,L,B/2):C.box(0,L,B,H)),len:L,type:t,sec:rd?`Ø${B}`:`${B}×${H}`}); }
  if(m.ty.edges.some(t=>t.bad)) warn.push('Рёбра слишком короткие для таких гнёзд: уменьшите частоту или глубину гнезда.');
  for(const e of m.edges){ const A=m.nodes[e.flip?e.b:e.a],x=e.flip?mul(e.x,-1):e.x,z=e.flip?mul(e.z,-1):e.z; put(e.t.part,M4(x,e.y,z,add(A.p,mul(x,r0+1))),{ref:e,row:e.row}); }
  let big=0; for(const h of m.ty.hubs){ h.part=P({name:h.name,kind:'hub',type:h,mesh:C.hubMesh(S,h,r0)}); const R=r0+b.sock; big=Math.max(big,C.minBox(h.part.mesh.v)); }
  if(big>250) warn.push(`Узел ${Math.round(big)} мм не помещается на стол A1 (256 мм): уменьшите гнездо или сечение.`);
  C.placeHubs(m,put); };
C.minBox=v=>{ let b=1e9; for(let a=0;a<90;a+=5){ const c=Math.cos(rad(a)),s=Math.sin(rad(a)),q=C.bbox(v.map(p=>[p[0]*c-p[1]*s,p[0]*s+p[1]*c])); b=Math.min(b,Math.max(q[2]-q[0],q[3]-q[1])); } return b; };
C.placeHubs=(m,put)=>{ for(const q of m.nodes){ const c=Math.cos(rad(q.rot)),n=Math.sin(rad(q.rot)); const X=add(mul(q.e1,c),mul(q.e2,n)); let Y=add(mul(q.e1,-n),mul(q.e2,c)); if(q.mir){ Y=mul(Y,-1); } put(q.t.part,M4(X,Y,q.n,q.p),{node:q,row:q.row,mir:q.mir}); } };
let MF=null; C.initCSG=async()=>{ if(MF) return MF; const w=typeof MANIFOLD_WASM==='string'?Uint8Array.from(atob(MANIFOLD_WASM),c=>c.charCodeAt(0)):MANIFOLD_WASM; MF=await LIB.Manifold({wasmBinary:w.buffer||w}); MF.setup(); return C.MF=MF; };
C.fromMF=s=>{ const g=s.getMesh(),v=[],t=Array.from(g.triVerts),k=g.numProp; for(let i=0;i<g.vertProperties.length;i+=k) v.push([g.vertProperties[i],g.vertProperties[i+1],g.vertProperties[i+2]]); return{v,t}; };
const Wt=(B,b)=>B+2*b.wall;
C.strokes=(ls,w)=>{ const rs=[]; for(const l of ls) for(let i=0;i<l.length-1;i++){ const [a,b]=[l[i],l[i+1]],d=[b[0]-a[0],b[1]-a[1]],L=Math.hypot(...d)||1,u=[d[0]/L*w,d[1]/L*w],q=[[a[0]-u[0]+u[1],a[1]-u[1]-u[0]],[b[0]+u[0]+u[1],b[1]+u[1]-u[0]],[b[0]+u[0]-u[1],b[1]+u[1]+u[0]],[a[0]-u[0]-u[1],a[1]-u[1]+u[0]]]; rs.push(q); } return new MF.CrossSection(rs,'NonZero'); };
C.hubMesh=(S,h,r0,txt)=>{ const {Manifold:K}=MF,b=S.beam,rd=b.shape==='round',B=b.b,H=rd?B:b.h,end=r0+b.sock,out=[],inn=[],trash=[]; const T=(o)=>{trash.push(o);return o;}; const real=h.arms.filter(a=>a.n!=='_'); const place2=(o,a)=>T(T(o.rotate([0,deg(a.del),0])).rotate([0,0,a.az]));
  for(const a of real){ const place=o=>T(T(o.rotate([0,deg(a.del),0])).rotate([0,0,a.az])); // ось x вдоль ребра, z наружу
    const O=rd?T(T(K.cylinder(end,B/2+b.wall,B/2+b.wall,40)).rotate([0,90,0])):T(T(K.cube([end,B+2*b.wall,H+2*b.wall])).translate([0,-B/2-b.wall,-H/2-b.wall]));
    const I=rd?T(T(T(K.cylinder(b.sock+5,B/2+b.cl,B/2+b.cl,40)).rotate([0,90,0])).translate([r0,0,0])):T(T(K.cube([b.sock+5,B+2*b.cl,H+2*b.cl])).translate([r0,-B/2-b.cl,-H/2-b.cl]));
    const W=T(T(T(K.cylinder(H+4*b.wall+20,b.screw/2+.2,b.screw/2+.2,20)).translate([0,0,-H/2-2*b.wall-10])).translate([r0+b.sock*.55,0,0])); out.push(place(O)); inn.push(place(I),place(W)); }
  out.push(rd?T(K.sphere(B/2+b.wall,40)):T(T(K.cylinder(H+2*b.wall,(B/2+b.wall)*1.05,(B/2+b.wall)*1.05,40)).translate([0,0,-H/2-b.wall]))); let s=T(T(K.union(out)).subtract(T(K.union(inn)))); const dn=h.arms.find(a=>a.n==='_'); if(dn){ const c=T(T(T(K.cube([400,1000,1000])).translate([S.dim.zb0,-500,-500])).rotate([0,0,dn.az])); s=T(s.subtract(c)); }
  if(txt){ const wi=.55,zz=-H/2-b.wall,L=[]; if(S.mark.hint) for(const a of real){ const fr=b.sock*.55-b.screw/2-1.5,q=Math.min(B*.65,fr,14)/(a.n.length>1?1.4:1),x=r0+fr/2-.5; const st=C.text(a.n,0,0,q); L.push({a,st:st.map(l=>l.map(([u,v])=>[x-v,-u])),z:zz}); } if(S.mark.num) L.push({a:null,st:C.text(h.name,0,0,Math.min(12,Wt(B,b)*.45)).map(l=>l.map(([u,v])=>[u,-v])),z:zz}); for(const l of L){ if(!l.st.length) continue; const cs=T(C.strokes(l.st,wi)),e=T(T(cs.extrude(l.a?(rd?2.6:1.8):9)).translate([0,0,l.a?l.z-(rd?1.2:.8):l.z-8])); s=T(s.subtract(l.a?place2(e,l.a):e)); } }
  const o=C.fromMF(s); trash.forEach(x=>x.delete()); return o; };

// труба со сплющенными концами на болт
C.buildBolt=(S,m,P,put,warn)=>{ const q=S.tube,R=q.d/2,W=Math.PI*q.d/2*1.02,ft=Math.max(2*q.wall,1); m.hubR=q.edge+4;
  for(const t of m.ty.edges){ const L=t.L; t.cut=L+2*q.edge; const seg=[],end=(del,s)=>{ const p=(u,w)=>[u*Math.cos(del)-w*Math.sin(del),u*Math.sin(del)+w*Math.cos(del)]; return{p,s}; }; const v=[],T=[]; const ring=(pts)=>{ const i=v.length; v.push(...pts); return i; }; const n=24,rings=[]; const sec=(del,u,k,mir)=>{ const o=[]; for(let i=0;i<n;i++){ const a=2*Math.PI*i/n; let w=Math.sin(a)*(R*(1-k)+ft/2*k),z=Math.cos(a)*(R*(1-k)+W/2*k); let x,y; if(k===1){ x=u*Math.cos(del)-w*Math.sin(del); y=u*Math.sin(del)+w*Math.cos(del); } else { x=u; y=w; } o.push([mir?L-x:x,y,z]); } return o; };
      const D=q.flat*.55; rings.push(ring(sec(t.a,-q.edge,1)),ring(sec(t.a,D*.6,1)),ring(sec(0,D*1.7,0)),ring(sec(0,D*1.7,0,1)),ring(sec(t.b,D*.6,1,1)),ring(sec(t.b,-q.edge,1,1)));
      for(let k=0;k<rings.length-1;k++) for(let i=0;i<n;i++){ const j=(i+1)%n,a=rings[k],b=rings[k+1]; T.push(a+i,b+i,b+j,a+i,b+j,a+j); } for(let i=1;i<n-1;i++){ T.push(rings[0],rings[0]+i,rings[0]+i+1); const z=rings[5]; T.push(z,z+i+1,z+i); }
      t.part=P({name:t.name,kind:'tube',mesh:C.outw({v,t:T}),len:t.cut,type:t,sec:`Ø${q.d}×${q.wall}`}); }
  const st=2*q.wall+.4,bolt=C.outw(C.cyl(-10,20+6*st,q.hole/2,16)); const nut=C.outw(C.cyl(6*st/2,6*st/2+q.hole*.6,q.hole*.95,6)),nb=C.outw(C.cyl(-ft/2-q.hole*.7,-ft/2,q.hole*.95,6)); const all={v:[...nut.v,...nb.v],t:[...nut.t,...nb.t.map(i=>i+nut.v.length)]}; for(const h of m.ty.hubs) h.part=P({name:h.name,kind:'bolt',type:h,mesh:{v:all.v.map(p=>[p[1],p[2],p[0]]),t:all.t}});
  for(const e of m.edges){ const A=m.nodes[e.flip?e.b:e.a],x=e.flip?mul(e.x,-1):e.x,z=e.flip?mul(e.z,-1):e.z; const lv=m.nodes[e.a].ed.findIndex(k=>k.e===e.i); put(e.t.part,M4(x,e.y,z,add(A.p,mul(e.y,lv*st*.5))),{ref:e,row:e.row}); }
  C.placeHubs(m,put); };

// треугольные рамы без узлов: доски стоят на плоскостях стыка
C.buildFrame=(S,m,P,put,warn)=>{ const {b,h}=S.frame,ty=[]; m.hubR=0; const F=m.faces.filter(f=>f.full); m.frames=F; const FT=[];
  for(const f of F){ const Q=f.q,N=Q.length,pl=Q.map((a,k)=>{ const c=Q[(k+1)%N],A=m.nodes[a],B=m.nodes[c],x=norm(sub(B.p,A.p)); let y=norm(cross(A.n,x)); const o=norm(sub(m.nodes[Q[(k+2)%N]].p,A.p)); if(dot(y,o)<0) y=mul(y,-1); return{x,y,z:norm(cross(x,y)),A,B}; }); const seq=[];
    pl.forEach((p,k)=>{ if(dot(p.z,p.A.n)<0) p.z=mul(p.z,-1); }); f.boards=pl.map((p,k)=>{ const pv=pl[(k-1+N)%N],nx=pl[(k+1)%N],L=len(sub(p.B.p,p.A.p)); // плоскость уса: биссектриса двух плоскостей стыка
      const nA=norm(sub(p.y,pv.y)),nB=norm(sub(p.y,nx.y)); const cut=(n,y,z,at)=>{ const d=dot(p.x,n); return at-(dot(p.y,n)*y+dot(p.z,n)*z)/d; }; const v=[]; for(const [n,at] of [[nA,0],[nB,L]]) for(const [y,z] of [[0,-h],[0,0],[b,0],[b,-h]]) v.push([cut(n,y,z,at),y,z]);
      const mi=(n)=>({mit:Math.abs(deg(Math.atan2(dot(p.y,n),dot(p.x,n)))),bev:Math.abs(deg(Math.asin(dot(p.z,n))))}); const eA=mi(nA),eB=mi(nB); for(const q of [eA,eB]) if(q.mit>90) q.mit=180-q.mit; const xs=v.map(q=>q[0]),len0=Math.max(...xs)-Math.min(...xs); const sg=x=>x.map(q=>q.toFixed(1)).join(); const sig=[L,eA.mit,eA.bev,eB.mit,eB.bev,len0]; const alt=[L,eB.mit,eB.bev,eA.mit,eA.bev,len0];
      let mirr=false,t=ty.find(t=>t.sig.every((q,i)=>Math.abs(q-sig[i])<.25)); if(!t){ const t2=ty.find(t=>t.sig.every((q,i)=>Math.abs(q-alt[i])<.25)); if(t2){ t=t2; mirr=true; } } if(!t){ t={sig,L,eA,eB,len:len0,v,qty:0}; ty.push(t); } t.qty++; p.t=t; p.v=v; p.mirr=mirr; return p; }); }
  ty.sort((a,c)=>a.len-c.len).forEach((t,i)=>{ t.name=C.letter(i); t.part=P({name:t.name,kind:'board',len:t.len,type:t,sec:`${b}×${h}`,mesh:C.outw(C.hex(t.v))}); });
  for(const f of F){ const names=f.boards.map(p=>p.t.name); const N=names.length; let k=null; for(const s of [1,-1]) for(let i=0;i<N;i++){ const q=Array.from({length:N},(_,j)=>names[((i+s*j)%N+N)%N]).join('-'); if(!k||q<k) k=q; } let t=FT.find(t=>t.k===k); if(!t) FT.push(t={k,qty:0,f}); t.qty++; f.ft=t; for(const p of f.boards) put(p.t.part,M4(p.x,p.y,p.z,p.A.p),{face:f,row:f.row,own:C.outw(C.hex(p.v)),mirr:p.mirr}); }
  FT.forEach((t,i)=>t.name=String(i+1)); m.ty.frames=FT; m.ty.boards=ty; m.ty.hubs=[]; if(!F.length) warn.push('Не осталось целых треугольников.'); if(Math.min(...ty.map(t=>t.len))<4*b) warn.push('Рамы слишком мелкие для такой доски: возьмите частоту меньше.'); };
C.hex=v=>({v:v.map(q=>q.slice()),t:[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0]});

// ——— обшивка
C.cladding=(S,m,P,inst,warn)=>{ const off=S.sys==='slot'?S.slot.h/2:S.sys==='print'?(S.beam.shape==='rect'?S.beam.h:S.beam.b)/2:S.sys==='bolt'?S.tube.d/2:0; const T=[]; let area=0; m.faces.forEach(f=>{ const N=f.q.length; f.p=f.q.map((i,k)=>{ const q=m.nodes[i],a=m.nodes[f.q[(k+1)%N]],d=norm(sub(a.p,q.p)); return add(q.p,mul(q.n,off/Math.max(.6,Math.sqrt(1-dot(d,q.n)**2)))); }); const [a,b,c]=f.p; f.nn=norm(cross(sub(b,a),sub(c,a))); f.area=N===3?len(cross(sub(b,a),sub(c,a)))/2:len(cross(sub(b,a),sub(c,a))); if(f.full) area+=f.area; }); m.cladArea=area/1e6;
  if(S.clad.type==='none'||S.clad.type==='film') return; const trim=S.sys==='slot'?m.hubR+5:S.sys==='print'?S.beam.b/2+S.beam.wall+2:S.sys==='bolt'?S.tube.edge+8:0;
  for(const f of m.faces) if(f.full){ const N=f.q.length; let best=0,bl=-1; f.p.forEach((p,i)=>{ const l=len(sub(f.p[(i+1)%N],p)); if(l>bl+.4){bl=l;best=i;} }); const rot=f.p.map((_,i)=>f.p[(i+best)%N]); const X=norm(sub(rot[1],rot[0])),Y=cross(f.nn,X); const q=rot.map(p=>{const d=sub(p,rot[0]);return[dot(d,X),dot(d,Y)];}); const ls=q.map((p,i)=>Math.hypot(q[(i+1)%N][0]-p[0],q[(i+1)%N][1]-p[1])); let mir=false; let t=T.find(t=>t.ls.length===N&&t.ls.every((l,i)=>Math.abs(l-ls[i])<.6)); if(!t&&N===3){ const al=[ls[0],ls[2],ls[1]]; const t2=T.find(t=>t.ls.length===N&&t.ls.every((l,i)=>Math.abs(l-al[i])<.6)); if(t2){t=t2;mir=true;} }
      if(!t){ t={ls,q}; t.part=P({name:'',kind:'panel',th:S.clad.t,...C.panel(q,S.clad.gap/2,trim),type:t,clad:S.clad.type}); T.push(t); } t.part.qty++; inst.push({p:t.part,face:f,row:f.row,clad:1,M:mir?M4(mul(X,-1),Y,mul(f.nn,-1),add(rot[1],mul(f.nn,S.clad.t))):M4(X,Y,f.nn,rot[0])}); }
  T.sort((a,b)=>a.part.qty-b.part.qty).forEach((t,i)=>{ t.part.name='T'+(i+1); const c=t.q.reduce((a,p)=>[a[0]+p[0]/t.q.length,a[1]+p[1]/t.q.length],[0,0]); const z=Math.min(S.mark.size*1.6,t.ls[0]*.06),ow=C.CH(S.mark.text); t.part.marks=[...(S.mark.num?C.text(t.part.name,c[0],c[1],z):[]),...(ow&&C.tw(ow,z*.7)<t.ls[0]*.4?C.text(ow,c[0],c[1]-z*1.6,z*.7):[])]; }); m.ty.panels=T; };
C.panel=(q,in_,trim)=>{ const N=q.length,L=q.map((p,i)=>{ const n=q[(i+1)%N],d=[n[0]-p[0],n[1]-p[1]],l=Math.hypot(...d),nx=[-d[1]/l,d[0]/l]; return{p:[p[0]+nx[0]*in_,p[1]+nx[1]*in_],d:[d[0]/l,d[1]/l]}; }); const X=(a,b)=>{ const c=a.d[0]*b.d[1]-a.d[1]*b.d[0],s=((b.p[0]-a.p[0])*b.d[1]-(b.p[1]-a.p[1])*b.d[0])/c; return[a.p[0]+a.d[0]*s,a.p[1]+a.d[1]*s]; }; const o=[]; q.forEach((p,i)=>{ const a=L[(i-1+N)%N],b=L[i]; if(trim<=0){ o.push(X(a,b)); return; } let bi=[b.d[0]-a.d[0],b.d[1]-a.d[1]]; const l=Math.hypot(...bi); bi=[bi[0]/l,bi[1]/l]; const c={p:[p[0]+bi[0]*trim,p[1]+bi[1]*trim],d:[-bi[1],bi[0]]}; o.push(X(a,c),X(c,b)); }); return{o,holes:[],marks:[],circles:[]}; };

// ——— общие цифры
C.facts=m=>{ const S=m.S; const fl=m.nodes.filter(q=>q.floor).sort((a,b)=>Math.atan2(a.p[1],a.p[0])-Math.atan2(b.p[1],b.p[0])); let A=0,V=0; const O=[0,0,0]; for(let i=0;i<fl.length;i++){ const a=fl[i].p,b=fl[(i+1)%fl.length].p; A+=(a[0]*b[1]-a[1]*b[0])/2; } for(const f of m.faces) for(let k=1;k<f.q.length-1;k++) V+=dot(m.nodes[f.q[0]].p,cross(m.nodes[f.q[k]].p,m.nodes[f.q[k+1]].p))/6; const w=Math.max(...m.nodes.map(q=>Math.hypot(q.p[0],q.p[1])+m.fit.d.off*Math.hypot(q.n[0],q.n[1])))*2,h=Math.max(...m.nodes.map(q=>q.p[2]))+m.fit.d.off; m.f={floor:Math.abs(A)/1e6,vol:Math.abs(V)/1e9,W:w,H:h,baseR:fl.length?Math.hypot(fl[0].p[0],fl[0].p[1]):0,base:fl,maxL:Math.max(...m.edges.map(e=>e.L)),minL:Math.min(...m.edges.map(e=>e.L))}; };
// дверь: проём со стороны +X
C.door=S=>{ const T={...S,removed:[]},m=C.mesh({...T,dim:C.dims(T)}); if(S.base==='wall'){ const rg=m.edges.filter(e=>e.kind==='ring'&&m.nodes[e.a].kind==='wall'); const c=e=>{const p=add(m.nodes[e.a].p,m.nodes[e.b].p);return Math.abs(Math.atan2(p[1],p[0]));}; rg.sort((a,b)=>c(a)-c(b)); return[rg[0].key]; } const r=m.nodes.filter(q=>q.row===m.n-1).sort((a,b)=>Math.abs(Math.atan2(a.p[1],a.p[0]))-Math.abs(Math.atan2(b.p[1],b.p[0]))); return r.length?[r[0].key]:[]; };
// толщина деталей макета по размеру: кратна слою 0,2 мм и не тоньше четырёх линий сопла 0,4
C.modelT=D=>Math.round(Math.max(1.6,Math.min(4,.9+D*.0042))*5)/5;
C.modelState=(S,D,o={})=>{ D=D||S.model.D; const k=D/S.D,t=o.t||(S.model.auto?C.modelT(D):S.model.t); return{...S,mini:1,sys:'slot',D,H:S.H*k,hw:S.hw*k,leg:S.leg*k,maxL:S.maxL*k,slot:{t,h:Math.max(4.5*t,D*.035)*(o.h||1),boards:1,gap:0,ten:Math.max(2.4*t,3.4),bolt:3,sp:1e4,cl:S.model.cl,disc:S.slot.disc},clad:{type:'none',t:1,gap:1}}; };
if(typeof module!=='undefined') module.exports=C;
