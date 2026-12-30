// МодульКит — сетка для ящиков по открытому стандарту Gridfinity (Zack Freedman, лицензия MIT):
// шаг 42 мм, высота кратна 7 мм, профиль ножки 0,8 / 1,8 / 2,15 мм, профиль сетки 0,7 / 1,8 / 2,15 мм.
'use strict';
const GS={g:42,u:7,gap:.5,wall:1.2,md:6,mh:2}; // размеры стандарта
const GK={ph:4.65,fh:4.75,fl:1.2,lip:4,max:246,pm:252}; // высота сетки, ножки, дно, бортик, предел стола для деталей и для плоской сетки
const gb=(x,y,w,d,h,o={})=>({x,y,w,d,h,type:'bin',cols:1,rows:1,item:'aa',scoop:false,tab:false,label:'',...o});
const gh=(x,y,w,d,h,item,o={})=>gb(x,y,w,d,h,{type:'holder',item,...o});
const GFS={
  desk:{n:'Письменный стол',colors:['#2b2f36','#5b6068','#f0713a','#e9e7e1'],gf:{nx:5,ny:4,bins:[gb(0,0,1,4,3),gb(1,0,2,1,3,{cols:2}),gb(1,1,2,1,3,{cols:3}),gb(1,2,2,2,3),gb(3,0,1,2,3,{rows:2}),gb(4,0,1,1,3),gb(4,1,1,1,3),gb(3,2,2,1,3),gb(3,3,2,1,3,{cols:2})]}},
  tools:{n:'Инструмент',colors:['#1d1f22','#6f6a66','#ff7a45','#3b4048'],gf:{nx:8,ny:6,bins:[gb(0,0,4,1,4),gb(4,0,4,2,4),gb(0,1,3,1,4),gh(3,1,1,1,4,'drill',{dia:5}),gh(0,2,2,2,4,'aa'),gh(2,2,2,2,4,'bit'),gb(4,2,1,4,4),gb(5,2,1,4,4),gb(6,2,2,4,4),gb(0,4,4,1,4),gb(0,5,2,1,4),gb(2,5,2,1,4,{cols:2})]}},
  parts:{n:'Крепёж',colors:['#20242a','#f3b61f','#20242a','#fff7e0'],gf:{nx:5,ny:4,mat:false,bins:['М3','М4','М5','М6','М8','ШАЙБЫ','ГАЙКИ','ВИНТЫ','ДЮБЕЛИ','ШУРУПЫ'].map((t,i)=>gb(i%5,3-(i/5|0),1,1,4,{tab:true,scoop:true,label:t})).concat([gb(0,0,2,2,4,{tab:true,scoop:true,label:'РАЗНОЕ'}),gb(2,0,3,1,4,{cols:3,scoop:true,tab:true}),gb(2,1,3,1,4,{cols:3,scoop:true,tab:true})])}},
  power:{n:'Батарейки и карты',colors:['#3d3b38','#ffd21a','#e2592a','#6d6a65'],gf:{nx:4,ny:4,bins:[gh(0,0,2,2,4,'aa'),gh(2,0,2,2,4,'aaa'),gh(0,2,2,2,5,'b18650'),gh(2,2,1,1,4,'sd'),gh(3,2,1,1,4,'msd'),gh(2,3,2,1,4,'cr2032')]}},
  empty:{n:'Только сетка',colors:['#2b2f36','#c9ccd1','#f0501e','#17191d'],gf:{nx:5,ny:5,bins:[]}},
};
const gfMinH=q=>Math.ceil((GK.fh+GK.fl+3)/q.u); // ниже дна ножек места уже нет
const newGrid=(k='desk')=>({preset:k,fit:'count',dw:300,dd:250,dh:80,nx:5,ny:4,align:'c',pad:true,plate:true,base:'open',mag:false,lip:true,mat:true,...GS,slot:{grid:0,bin:1,holder:1,mat:2},colors:[...GFS[k].colors],...clone(GFS[k].gf)});
function fixGrid(q){ const D=newGrid(GFS[q?.preset]?q.preset:'desk'); q=q&&typeof q==='object'?q:{}; const R={...D,...q}, c=(k,a,b)=>R[k]=clamp(R[k],a,b,D[k]), one=(k,l)=>{ if(!l.includes(R[k])) R[k]=l[0]; };
  c('g',21,84);c('u',3,20);c('gap',.2,1.5);c('wall',.8,2.4);c('md',3,10);c('mh',1,4); c('dw',R.g+1,1000);c('dd',R.g+1,1000);c('dh',20,400); c('nx',1,20);c('ny',1,20); R.nx|=0;R.ny|=0; one('fit',['count','drawer']);one('align',['c','l']);one('base',['open','magnet']); for(const k of ['pad','plate','mag','lip','mat']) R[k]=!!R[k];
  if(R.g/2-8-R.md/2<2.5){ R.mag=false; R.base='open'; }
  const m=Math.max(1,Math.floor((GK.max+R.gap)/R.g)), H=Math.floor(240/R.u), i=(v,a,b)=>Math.round(clamp(v,a,b,a));
  R.bins=(Array.isArray(R.bins)?R.bins:[]).slice(0,200).map(b=>({x:i(b?.x,0,40),y:i(b?.y,0,40),w:i(b?.w,1,m),d:i(b?.d,1,m),h:i(b?.h,gfMinH(R),H),type:b?.type==='holder'?'holder':'bin',cols:i(b?.cols,1,10),rows:i(b?.rows,1,10),item:G.ITEMS[b?.item]?b.item:'aa',scoop:!!b?.scoop,tab:!!b?.tab,label:String(b?.label??'').slice(0,20),...(b?.dia?{dia:clamp(b.dia,1,60,6)}:{}),...(b?.sw?{sw:clamp(b.sw,2,120,30)}:{}),...(b?.dep?{dep:clamp(b.dep,3,100,16)}:{})}));
  R.slot={...D.slot,...(q.slot||{})}; for(const k in R.slot) R.slot[k]=clamp(R.slot[k],0,3,0)|0; R.colors=[0,1,2,3].map(i=>/^#[0-9a-f]{6}$/i.test(R.colors?.[i])?R.colors[i]:D.colors[i]); return R; }
G.gridState=S=>{ const q=S.gf; return{...S,colors:q.colors,slot:{...S.slot,...q.slot},mods:[{h:40,label:'',zones:[]}],mount:{...S.mount,type:'none'},feet:false}; };

/* ---------- раскладка ---------- */
// ряд клеток с полями делится на куски, которые помещаются на стол
const gfSplit=(n,g,a,b)=>{ for(let k=1;;k++){ const r=[]; let at=0; for(let i=0;i<k;i++){ const c=Math.floor(n/k)+(i<n%k?1:0); r.push({at,n:c,a:i?0:a,b:i===k-1?b:0}); at+=c; } if(k>=n||r.every(p=>p.n*g+p.a+p.b<=GK.pm)) return r; } };
const gfLayout=q=>{ const dr=q.fit==='drawer',f=(s,n)=>{ if(!dr) return[n,0,0]; const k=Math.max(1,Math.floor((s-1)/q.g+1e-6)),rest=q.pad?Math.max(0,s-1-k*q.g):0; return q.align==='c'?[k,rest/2,rest/2]:[k,0,rest]; };
  const [nx,l,r]=f(q.dw,q.nx),[ny,fr,bk]=f(q.dd,q.ny); return{nx,ny,l,r,f:fr,b:bk,W:nx*q.g+l+r,D:ny*q.g+fr+bk,xs:gfSplit(nx,q.g,l,r),ys:gfSplit(ny,q.g,fr,bk),fl:q.plate&&q.base==='magnet'?q.mh+1:0}; };
const gfHit=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.d&&b.y<a.y+a.d;
const gfFree=(q,L,r,skip=-1)=>r.x>=0&&r.y>=0&&r.x+r.w<=L.nx&&r.y+r.d<=L.ny&&!q.bins.some((b,i)=>i!==skip&&b.x+b.w<=L.nx&&b.y+b.d<=L.ny&&gfHit(b,r));
// какие органайзеры реально стоят на сетке; остальные остаются в проекте, но не печатаются
const gfPlaced=(q,L)=>{ const ok=[]; q.bins.forEach((b,i)=>{ if(b.x+b.w<=L.nx&&b.y+b.d<=L.ny&&!ok.some(o=>gfHit(o.b,b))) ok.push({b,i}); }); return ok; };
const gfFind=(q,L,w,d)=>{ for(let y=L.ny-d;y>=0;y--) for(let x=0;x<=L.nx-w;x++) if(gfFree(q,L,{x,y,w,d})) return{x,y}; return null; };
const gfGrid=(q,b)=>G.caseGrid({hb:b.h*q.u-3.35,div:'fixed',L:b.w*q.g-q.gap,D:b.d*q.g-q.gap,r:4-q.gap/2,t:0},{z:b,x:0,y:0,w:b.w*q.g-q.gap,d:b.d*q.g-q.gap});

/* ---------- геометрия ---------- */
// усечённая призма между двумя прямоугольниками со скруглением; i — отступ внутрь от w×h
const inR=(w,h,r,i)=>rr(w-2*i,h-2*i,Math.max(.35,r-i)), E3=.002;
const loft=(w,h,r,i0,z0,i1,z1)=>ext(inR(w,h,r,i0),E3,z0).add(ext(inR(w,h,r,i1),E3,z1-E3)).hull();
const tile=(m,nx,ny,g)=>{ const a=[]; for(let i=0;i<nx;i++)for(let j=0;j<ny;j++) a.push(m.translate([(i+.5)*g,(j+.5)*g,0])); return G.M.union(a); };
const mags=(q,z0,z1)=>{ const o=q.g/2-8,c=circ(q.md/2+.12); return[[-o,-o],[o,-o],[-o,o],[o,o]].map(([x,y])=>ext(c.translate([x,y]),z1-z0,z0)); };
B.gplate=(S,d,p)=>{ const q=S.gf,g=q.g,F=d.L.fl,H=F+GK.ph,x0=-p.l,y0=-p.f,x1=p.nx*g+p.r,y1=p.ny*g+p.b; let O=rr(x1-x0,y1-y0,4).translate([(x0+x1)/2,(y0+y1)/2]); [[x0,y0,1,1],[x1,y0,-1,1],[x1,y1,-1,-1],[x0,y1,1,-1]].forEach(([x,y,a,b],i)=>{ if(!p.c[i]) O=O.add(box2(Math.min(x,x+5*a),Math.min(y,y+5*b),Math.max(x,x+5*a),Math.max(y,y+5*b))); });
  let c=loft(g,g,4,2.85,F,2.15,F+.7).add(ext(inR(g,g,4,2.15),1.82,F+.69)).add(loft(g,g,4,2.15,F+2.5,.06,H)).add(ext(inR(g,g,4,.06),1,H-.01));
  if(!F) c=c.add(ext(inR(g,g,4,2.85),1.01,-1)); else { const a=g/2-8-q.md/2-1.8,e=g/2-4.6; c=c.add(G.M.union(mags(q,F-q.mh-.2,F+.1))); if(a>2) c=c.add(ext(box2(-a,-e,a,e).add(box2(-e,-a,e,a)).offset(-1,'Round',2,24).offset(1,'Round',2,24),F+1.1,-1)); }
  const cut=[tile(c,p.nx,p.ny,g)], w=2.4, seg=(n,a,b)=>[...(a>7?[[-a+w,-w]]:[]),...Array.from({length:n},(_,i)=>[i*g+(i?w/2:w),(i+1)*g-(i<n-1?w/2:w)]),...(b>7?[[n*g+w,n*g+b-w]]:[])], hol=(X0,X1,Y0,Y1)=>cut.push(ext(oct(X0,Y0,X1,Y1,1.5),H+2,-1)); // поля облегчены окнами
  for(const [a,b] of seg(p.ny,p.f,p.b)){ if(p.l>7) hol(-p.l+w,-w,a,b); if(p.r>7) hol(p.nx*g+w,p.nx*g+p.r-w,a,b); } for(const [a,b] of Array.from({length:p.nx},(_,i)=>[i*g+(i?w/2:w),(i+1)*g-(i<p.nx-1?w/2:w)])){ if(p.f>7) hol(a,b,-p.f+w,-w); if(p.b>7) hol(a,b,p.ny*g+w,p.ny*g+p.b-w); }
  return{bodies:[{slot:q.slot.grid,man:ext(O,H).subtract(G.M.union(cut))}],A:tr(0,0,0)}; };
const gfBody=(q,b)=>{ const g=q.g,o=q.gap/2,W=b.w*g-q.gap,D=b.d*g-q.gap,R=4-o,s=g-q.gap; let f=loft(s,s,R,2.95,0,2.15,.8).add(ext(inR(s,s,R,2.15),1.82,.79)).add(loft(s,s,R,2.15,2.6,0,GK.fh)); if(q.mag) f=f.subtract(G.M.union(mags(q,-1,q.mh+.3))); return{W,D,R,foot:tile(f,b.w,b.d,g).translate([-b.w*g/2,-b.d*g/2,0])}; };
// отсеки: [x0,x1] и [y0,y1] от центра
const gfCells=(q,b)=>{ const t=q.wall,W=b.w*q.g-q.gap,D=b.d*q.g-q.gap,cw=(W-2*t-(b.cols-1)*t)/b.cols,cd=(D-2*t-(b.rows-1)*t)/b.rows; return{cw,cd,xs:Array.from({length:b.cols},(_,i)=>-W/2+t+i*(cw+t)),ys:Array.from({length:b.rows},(_,j)=>-D/2+t+j*(cd+t))}; };
const gfTab=(q,b,cd)=>b.tab?Math.min(12,cd*.45,(b.h*q.u-GK.fh-GK.fl-2)*.7):0, gfScoop=(q,b,cd)=>b.scoop?Math.min(16,cd*.4,(b.h*q.u-GK.fh-GK.fl)*.7):0;
B.gbin=(S,d,{b})=>{ const q=S.gf,t=q.wall,{W,D,R,foot}=gfBody(q,b),T=b.h*q.u,z0=GK.fh+GK.fl,C=gfCells(q,b),lp=q.lip; let s=foot.add(ext(rr(W,D,R),T-GK.fh+.01+(lp?GK.lip:0),GK.fh-.01)); const I=i=>inR(W,D,R,i);
  let cav; if(lp){ const zb=Math.max(z0+.05,T-1.2),za=Math.max(z0+.02,zb-(2.6-t)); cav=ext(I(t),za-z0+.01,z0).add(loft(W,D,R,t,za,2.6,zb)).add(ext(I(2.6),T-zb+.02,zb-.01)).add(loft(W,D,R,2.6,T,1.9,T+.7)).add(ext(I(1.9),1.82,T+.69)).add(loft(W,D,R,1.9,T+2.5,0,T+4.4)); } else cav=ext(I(t),T-z0+1,z0);
  const add=[],top=lp?T-.4:T, zd=T-(lp?.6:0); for(let i=1;i<b.cols;i++) add.push(cube(C.xs[i]-t,-D/2+t/2,z0-.5,C.xs[i],D/2-t/2,zd)); for(let j=1;j<b.rows;j++) add.push(cube(-W/2+t/2,C.ys[j]-t,z0-.5,W/2-t/2,C.ys[j],zd));
  const td=gfTab(q,b,C.cd),sc=gfScoop(q,b,C.cd),eng=[]; for(const y of C.ys){ const ye=y+C.cd; if(td>3) add.push(exX(poly([[ye+.3,top],[ye-td,top],[ye-td,top-1],[ye+.3,top-1.3-td]]),W-t,-W/2+t/2)); if(sc>2) add.push(exX(box2(y-.3,z0-.5,y+sc,z0+sc).subtract(circ(sc,y+sc,z0+sc)),W-t,-W/2+t/2)); }
  if(td>5&&b.label.trim()){ const vis=td-(lp?1.6:.6),H=Math.min(7,vis-1.6),P=textPolys(b.label.trim(),'rubikb',H); if(P.length&&H>2.5){ let m=0; P.forEach(p=>p.forEach(v=>m=Math.max(m,Math.abs(v[0])))); const k=Math.min(1,(W/2-(lp?3.6:2.4))/m),y=D/2-t-td+vis/2; eng.push(ext(G.C.ofPolygons(P.map(p=>p.map(v=>[v[0]*k,v[1]*k])),'NonZero').translate([0,y]),2,top-.6)); } }
  if(add.length) cav=cav.subtract(G.M.union(add)); s=s.subtract(cav); if(eng.length) s=s.subtract(eng[0]); return{bodies:[{slot:q.slot.bin,man:s}],A:tr(0,0,0)}; };
B.ghold=(S,d,{b})=>{ const q=S.gf,{W,D,R,foot}=gfBody(q,b),T=b.h*q.u,g=gfGrid(q,b); let s=foot.add(ext(rr(W,D,R),T-GK.fh+.01,GK.fh-.01)); if(g.pts.length) s=s.subtract(ext(uni2(g.pts.map(([x,y])=>(g.it.k==='slot'?box2(-g.shape[0]/2,-g.shape[1]/2,g.shape[0]/2,g.shape[1]/2):poly(ngon(g.it.k==='hex'?6:40,g.shape[0]/2))).translate([x-W/2,y-D/2]))),g.dep+1,T-g.dep)); return{bodies:[{slot:q.slot.holder,man:s}],A:tr(0,0,0)}; };
B.gmat=(S,d,{w,h})=>({bodies:[{slot:S.gf.slot.mat,man:ext(rr(w,h,2.6),.8)}],A:tr(0,0,0)});
// цветное дно каждого отсека: проходит между выступами бортика
const gfMats=(q,b)=>{ if(!q.mat||b.type==='holder') return[]; const C=gfCells(q,b),W=b.w*q.g-q.gap,D=b.d*q.g-q.gap,m=(q.lip?2.6:q.wall)+.25,sc=gfScoop(q,b,C.cd),r=[]; for(const x of C.xs)for(const y of C.ys){ const a=Math.max(x+.25,-W/2+m),e=Math.min(x+C.cw-.25,W/2-m),f=Math.max(y+(sc>2?sc:0)+.25,-D/2+m),k=Math.min(y+C.cd-.25,D/2-m); if(e-a>8&&k-f>8) r.push({x:(a+e)/2,y:(f+k)/2,w:+(e-a).toFixed(2),h:+(k-f).toFixed(2)}); } return r; };
Object.assign(NAMES,{gplate:'Сетка',gbin:'Органайзер',ghold:'Гнёзда',gmat:'Цветное дно'}); G.HIDDEN.push('gplate','gbin','ghold');

G.buildGrid=S=>{ const q=S.gf,L=gfLayout(q),P=gfPlaced(q,L),F=L.fl; const hs=P.map(({b})=>b.h*q.u+(q.lip&&b.type==='bin'?GK.lip:0)); const d={L,W:L.W,D:L.D,H:Math.max(q.plate?F+GK.ph:0,...hs.map(h=>h+F)),mz:[0],hz:[],hx:[],full:[L.W,L.D],placed:P,cells:P.reduce((a,{b})=>a+b.w*b.d,0)}; const {U,I,put}=putter(S,d,{}); const std=[q.g,q.u,q.gap,q.wall,q.md,q.mh,q.base,q.mag,q.lip];
  if(q.plate) L.xs.forEach((a,i)=>L.ys.forEach((b,j)=>{ const p={nx:a.n,ny:b.n,l:a.a,r:a.b,f:b.a,b:b.b,c:[!i&&!j,i===L.xs.length-1&&!j,i===L.xs.length-1&&j===L.ys.length-1,!i&&j===L.ys.length-1]}; put('gplate',p,[std,q.slot.grid],tr(L.l+a.at*q.g,L.f+b.at*q.g,0),0,[(i-(L.xs.length-1)/2)*.08,(j-(L.ys.length-1)/2)*.08,0],'grid'); }));
  P.forEach(({b,i})=>{ const cx=L.l+(b.x+b.w/2)*q.g,cy=L.f+(b.y+b.d/2)*q.g,{x,y,...geo}=b; if(b.type!=='holder'){ delete geo.item;delete geo.dia;delete geo.sw;delete geo.dep; } else { delete geo.cols;delete geo.rows;delete geo.label;delete geo.tab;delete geo.scoop; } put(b.type==='holder'?'ghold':'gbin',{b:geo},[std,q.slot],tr(cx,cy,F),0,[0,0,.75],'bin'); I[I.length-1].bi=i; for(const m of gfMats(q,b)){ put('gmat',{w:m.w,h:m.h},[q.slot.mat],tr(cx+m.x,cy+m.y,F+GK.fh+GK.fl+.02),0,[0,0,1.35+b.h*q.u/90],'mat'); I[I.length-1].bi=i; } });
  if(!I.length) put('gbin',{b:gb(0,0,1,1,3)},[std,q.slot],tr(q.g/2,q.g/2,0),0,[0,0,0],'bin');
  return{parts:[...U.values()],inst:I,d,S,gf:true,dir:{asm:[-.42,-1,1.15],explode:[-.7,-1.2,.7]}}; };
G.gridTest=S=>({...S,gf:fixGrid({...S.gf,fit:'count',nx:1,ny:1,plate:true,mat:false,bins:[gb(0,0,1,1,Math.max(2,Math.ceil(14/S.gf.u)))]})});
G.gridWarn=(S,m)=>{ const q=S.gf,L=m.d.L,w=[],off=q.bins.length-m.d.placed.length; if(off) w.push(`Не помещаются на сетку: ${off}. Они не печатаются. Увеличьте сетку, передвиньте их или уберите.`); if(q.g!==GS.g||q.u!==GS.u) w.push('Шаг отличается от стандарта: готовые органайзеры Gridfinity из интернета к этой сетке не подойдут.'); if(q.fit==='drawer'&&m.d.H>q.dh-1) w.push(`Ящик не закроется: нужно ${nf(Math.ceil(m.d.H+1))} мм высоты, а внутри ${nf(q.dh)}. Уменьшите высоту органайзеров.`); for(const {b} of m.d.placed) if(b.type==='holder'&&!gfGrid(q,b).count) w.push(`${G.ITEMS[b.item].n}: не помещается ни одного гнезда. Сделайте органайзер больше.`); if(q.gap<.35) w.push('Зазор маленький, соседние органайзеры могут тереться друг о друга.'); return[...new Set(w)]; };
