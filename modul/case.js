// МодульКит — кейсы с крышкой: размеры, геометрия, готовые наборы.
// Корпус печатается дном вниз, крышка — верхом вниз. Петли и защёлки собираются на штифтах или винтах M3.
'use strict';
const CK={fl:3,rh:3.5,r:4.2,e:4.6,a:6.5,span:25,fb:2,ft:3,wd:1.6}; // буртик, проушины, вылет оси, ось защёлки, длина штифта, дно, верх крышки, перегородка
const cell=(w=1,o={})=>({w,type:'empty',item:'bit',...o});
const colm=(w,...rows)=>({w,rows:rows.length?rows:[cell()]});
const hold=(item,w=1,o={})=>cell(w,{type:'holder',item,...o});
const CASES={
  tool:{n:'Инструмент',colors:['#c9281c','#2b2f36','#f3c969','#e9e7e1'],box:{L:220,D:105,hb:42,hl:14,r:10,rib:2.5,nl:2,nh:2,cols:[colm(1,cell(1),hold('bit',.8)),colm(1.5,cell(1),cell(.8))]},decor:[el('icon',-31,0,{ic:'driver',s:33,c:2}),tx('ИНСТРУМЕНТ',15,0,16,{font:'oswald',c:2})]},
  power:{n:'Батарейки',colors:['#6d6a65','#ffd21a','#ffd21a','#3d3b38'],box:{L:200,D:90,hb:40,hl:28,r:9,rib:2,nl:2,nh:2,cols:[colm(1.35,hold('aa',1)),colm(1,hold('aaa',1)),colm(.9,cell())]},decor:[el('icon',-30,0,{ic:'battery',s:42,c:2}),tx('ЭНЕРГИЯ',17,0,22,{font:'oswald',c:2})]},
  photo:{n:'Фото и SD',colors:['#d9dcdf','#3b4048','#e2592a','#3b4048'],box:{L:210,D:140,hb:70,hl:14,r:12,rib:2.5,nl:2,nh:2,cols:[colm(1.2,cell(1),cell(1)),colm(1,cell(1.2),hold('sd',.7))]},decor:[el('icon',0,12,{ic:'camera',s:42,c:2}),tx('ФОТО',0,-28,11,{font:'unb',c:3})]},
  craft:{n:'Творчество',colors:['#4b36a8','#f4f1ff','#ffb648','#ff6f91'],box:{L:200,D:120,hb:40,hl:14,r:16,rib:0,nl:2,nh:2,cols:[colm(1.2,cell(.8),cell(1.2)),colm(1,cell(.8),cell(1.2))]},decor:[el('icon',-31,0,{ic:'pencil',s:36,c:2}),tx('КРАСКИ',15,0,15,{font:'play',c:1})]},
  first:{n:'Аптечка',colors:['#f3f3f0','#d92b2b','#d92b2b','#565b63'],box:{L:170,D:110,hb:50,hl:14,r:14,rib:0,nl:2,nh:2,cols:[colm(1,cell(1),cell(1)),colm(1.3,cell(1))]},decor:[el('icon',-32,0,{ic:'cross',s:36,c:2}),tx('АПТЕЧКА',14,0,14,{font:'rubikb',c:2})]},
  plain:{n:'Пустой',colors:['#2f6fd0','#f58a3c','#f4f4f2','#17191d'],box:{L:120,D:80,hb:40,hl:14,r:12,rib:2,nl:1,nh:2,cols:[colm(1,cell())]},decor:[tx('МОЙ БОКС',0,0,16,{font:'russo',c:2})]},
};
const newCase=(k='tool')=>({preset:k,t:2.4,seal:true,pin:'print',div:'fixed',slot:{cbase:0,clid:0,latch:1,pin:1,tray:3,bin:3},colors:[...CASES[k].colors],...clone(CASES[k].box)});
const straight=(b,R)=>b.L+2*b.t-2*R, maxN=(b,R)=>Math.max(1,Math.min(6,Math.floor((straight(b,R)-CK.span-2)/(CK.span*2+4))+1));
function fixCase(b){ const D=newCase(CASES[b?.preset]?b.preset:'tool'); b=b&&typeof b==='object'?b:{}; const R={...D,...b}; R.t=clamp(R.t,1.6,4,2.4); const side=2*R.t+2*CK.fl;
  R.L=clamp(R.L,50,Math.floor(246-side),200); R.D=clamp(R.D,30,Math.floor(246-side-2*(CK.e+CK.r)),100); R.hb=clamp(R.hb,16,200,40); R.hl=clamp(R.hl,10,100,14); R.rib=clamp(R.rib,0,3,2);
  R.r=clamp(R.r,2,30,10); R.r=Math.max(1,Math.min(R.r,(Math.min(R.L,R.D)+2*R.t)/2-2,(R.L+2*R.t-CK.span-4)/2)); const mx=maxN(R,R.r); R.nl=clamp(R.nl,1,mx,1)|0; R.nh=clamp(R.nh,1,mx,1)|0;
  if(!['print','m3'].includes(R.pin)) R.pin='print'; if(!['fixed','tray'].includes(R.div)) R.div='fixed'; R.seal=!!R.seal; R.slot={...D.slot,...(b.slot||{})}; for(const k in R.slot) R.slot[k]=clamp(R.slot[k],0,3,0)|0;
  R.colors=[0,1,2,3].map(i=>/^#[0-9a-f]{6}$/i.test(R.colors?.[i])?R.colors[i]:D.colors[i]);
  R.cols=(Array.isArray(R.cols)&&R.cols.length?R.cols:[colm(1)]).slice(0,8).map(c=>({w:clamp(c?.w,.02,400,1),rows:(Array.isArray(c?.rows)&&c.rows.length?c.rows:[cell()]).slice(0,8).map(z=>({w:clamp(z?.w,.02,400,1),type:z?.type==='holder'?'holder':'empty',item:G.ITEMS[z?.item]?z.item:'bit',...(z?.dia?{dia:clamp(z.dia,1,60,6)}:{}),...(z?.sw?{sw:clamp(z.sw,2,120,30)}:{}),...(z?.dep?{dep:clamp(z.dep,3,100,16)}:{})}))}));
  return R; }
// «эффективное» состояние: общий код рисунка, файлов и вида работает с кейсом так же, как со стойкой
G.caseState=S=>{ const b=S.box; return{...S,colors:b.colors,slot:{...S.slot,...b.slot,face:b.slot.clid,lid:b.slot.clid,key:b.slot.latch},mods:[{h:b.hb,label:'',zones:[]}],mount:{type:'none'},feet:false}; };
G.caseDims=S=>{ const b=S.box,Hb=CK.fb+b.hb,Hl=CK.ft+b.hl,W=b.L+2*b.t+2*CK.fl,D=b.D+2*b.t+2*CK.fl; const pos=n=>{ const s=(straight(b,b.r)-CK.span-4)/2; return n<2?[0]:Array.from({length:n},(_,i)=>-s+2*s*i/(n-1)); }; return{W,D,H:Hb+Hl,Hb,Hl,mz:[0],hz:[],hx:[],xl:pos(b.nl),xh:pos(b.nh),pd:b.pin==='m3'?3:4,full:[W,D+2*(CK.e+CK.r)]}; };
const lidIn=b=>Math.max(Math.min(2,b.t),b.t+.6);
G.caseSurf=S=>{ const b=S.box,i=lidIn(b); return[b.L+2*b.t-2*i,b.D+2*b.t-2*i]; };

/* ---------- отсеки ---------- */
G.caseCells=b=>{ const o=b.div==='tray'?1.6:0, IW=b.L-2*o, ID=b.D-2*o, out=[], bars=[]; const nc=b.cols.length,AW=IW-CK.wd*(nc-1),sw=b.cols.reduce((a,c)=>a+c.w,0); let x=o;
  b.cols.forEach((c,i)=>{ const w=AW*c.w/sw,nr=c.rows.length,AD=ID-CK.wd*(nr-1),sd=c.rows.reduce((a,z)=>a+z.w,0); let y=o; c.rows.forEach((z,j)=>{ const d=AD*z.w/sd; out.push({i,j,x,y,w,d,z}); y+=d; if(j<nr-1){ bars.push({k:'r',i,j,x,y,w,d:CK.wd}); y+=CK.wd; } }); x+=w; if(i<nc-1){ bars.push({k:'c',i,x,y:o,w:CK.wd,d:ID}); x+=CK.wd; } });
  return{cells:out,bars,IW,ID,AW,o}; };
const LEN={bit:25,aa:50.5,aaa:44.5,b18650:65.5,cr2032:20,sd:32,msd:15,noz:13};
// точка внутри скруглённой полости с запасом m
const inRR=(b,x,y,m)=>{ const o=b.div==='tray'?1.6:0,r=Math.max(.6,b.r-b.t-o),X=Math.abs(x-b.L/2),Y=Math.abs(y-b.D/2),w=b.L/2-o,h=b.D/2-o; if(X>w-m||Y>h-m) return false; const a=X-(w-r),c=Y-(h-r); return a<=0||c<=0||Math.hypot(a,c)<=r-m; };
G.caseGrid=(b,q)=>{ const z=q.z,it=G.ITEMS[z.item]||G.ITEMS.bit,Hv=b.hb-1-(b.div==='tray'?1.2:0); const dep=Math.max(3,Math.min(it.own&&z.dep||it.dep,Hv-1.6)); let shape,cw,cd;
  if(it.k==='slot'){ const w=it.own&&z.sw||it.w,t=it.own&&z.dia?z.dia:it.t; shape=[w,t]; cw=w+3; cd=Math.max(t+3.2,z.item==='sd'?7:0); } else { const dd=it.own&&z.dia?z.dia+.4:it.d; shape=[dd,dd]; cw=cd=dd+2+(it.k==='hex'?1:0); }
  const nx=Math.max(0,Math.floor((q.w-1.5)/cw)),ny=Math.max(0,Math.floor((q.d-1.5)/cd)),sx=Math.min((q.w-1.5)/Math.max(1,nx),cw*1.35),sy=Math.min((q.d-1.5)/Math.max(1,ny),cd*1.35),pts=[];
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){ const x=q.x+q.w/2+(i-(nx-1)/2)*sx,y=q.y+q.d/2+(j-(ny-1)/2)*sy; const ok=it.k==='slot'?[[-1,-1],[1,-1],[1,1],[-1,1]].every(([u,v])=>inRR(b,x+u*shape[0]/2,y+v*shape[1]/2,1.2)):inRR(b,x,y,shape[0]/2+1.2); if(ok) pts.push([x,y]); }
  return{it,dep,shape,pts,count:pts.length,own:!!it.own}; };

/* ---------- детали ---------- */
const rr=(w,h,r)=>{ r=Math.max(0,Math.min(r,w/2-.05,h/2-.05)); const q=box2(-w/2+r,-h/2+r,w/2-r,h/2-r); return r<.2?box2(-w/2,-h/2,w/2,h/2):q.offset(r,'Round',2,72); };
const circ=(r,x=0,y=0)=>G.C.circle(r,40).translate([x,y]);
const holes=(S,d)=>({tight:d.pd/2+(d.pd===3?-.2:.02+S.cl*.5),mid:d.pd/2+.05+S.cl,loose:d.pd/2+.1+S.cl});
// половина кейса; lid — крышка (печатается верхом вниз, поэтому её перед смотрит в +Y)
function half(S,d,lid){ const b=S.box,{t,rib}=b,{fl,rh,r,e,a}=CK,H=lid?d.Hl:d.Hb,f=lid?CK.ft:CK.fb,fy=lid?1:-1,c=Math.min(2,t);
  const O=rr(b.L+2*t,b.D+2*t,b.r),I=rr(b.L,b.D,Math.max(.6,b.r-t)),F=rr(d.W,d.D,b.r+fl), low=O.offset(-c,'Miter');
  const add=[ext(low,.01).add(ext(O,H-c,c)).hull(), ext(O,.01,H-rh-fl).add(ext(F,rh,H-rh)).hull()];
  if(rib>.2){ const fat=ext(low,.01).add(ext(O.offset(rib,'Round',2,72),H-c-rib-.5,c+rib)).hull(), s=[],X=b.L/2+t,Y=b.D/2+t,k=b.r+5; for(const u of [-1,1])for(const v of [-1,1]) s.push(box2(Math.min(u*(X-k),u*(X+9)),Math.min(v*(Y-k),v*(Y+9)),Math.max(u*(X-k),u*(X+9)),Math.max(v*(Y-k),v*(Y+9))));
    const row=L=>{ const q=2*(L-k),n=Math.floor(q/30); return n<1?[]:Array.from({length:n},(_,i)=>-q/2+q*(i+1)/(n+1)); }; for(const x of row(X)) s.push(box2(x-2.5,-Y-9,x+2.5,Y+9)); for(const y of row(Y)) s.push(box2(-X-9,y-2.5,X+9,y+2.5)); add.push(fat.intersect(ext(uni2(s),H))); }
  const h=holes(S,d),cut=[]; const eye=(az,top)=>G.C.hull([circ(r,e,az),box2(-fl-.6,az-(e+fl+r*1.4142),-fl,top)]);
  const at=(cs,s,x,w)=>exX((s<0?cs.scale([-1,1]):cs).translate([s*d.D/2,H]),w,x);
  const hp=eye(0,0).subtract(box2(-60,0,60,60).subtract(circ(e-.25,e,0))), lp=eye(-a,-a+r);
  for(const x of d.xh){ if(lid){ add.push(at(hp,-fy,x-4.1,8.2)); cut.push(at(circ(h.loose,e,0),-fy,x-5,10)); } else { add.push(at(hp,-fy,x-12.5,8),at(hp,-fy,x+4.5,8)); cut.push(at(circ(h.mid,e,0),-fy,x-13,9),at(circ(h.tight,e,0),-fy,x+4,9)); } }
  for(const x of d.xl){ add.push(at(lp,fy,x-12.5,5),at(lp,fy,x+7.5,5)); cut.push(at(circ(h.mid,e,-a),fy,x-13,6),at(circ(h.tight,e,-a),fy,x+7,6)); }
  const m=(t+fl)/2, ring=(w,z,k)=>ext(I.offset(m+w,'Round',2,72).subtract(I.offset(m-w,'Round',2,72)),k,z);
  let s=G.M.union(add).trimByPlane([0,0,1],0); cut.push(ext(I,H,f)); if(b.seal&&!lid) cut.push(ring(1.05,H-1.9,3)); s=s.subtract(G.M.union(cut)); if(b.seal&&lid) s=s.add(ring(.75,H-.3,1.8));
  return s; }
const barsOf=(b,z0,z1)=>G.caseCells(b).bars.map(q=>cube(q.x-(q.k==='r'?.5:0)-b.L/2,q.y-(q.k==='c'?.5:0)-b.D/2,z0,q.x+q.w+(q.k==='r'?.5:0)-b.L/2,q.y+q.d+(q.k==='c'?.5:0)-b.D/2,z1));
B.cbase=(S,d)=>{ let s=half(S,d,false); const b=S.box; if(b.div==='fixed'){ const q=barsOf(b,CK.fb-.3,d.Hb-.6); if(q.length) s=G.M.union([s,...q]); } return{bodies:[{slot:b.slot.cbase,man:s}],A:tr(d.W/2,d.D/2,0)}; };
B.clid=(S,d)=>{ const b=S.box,[w,h]=G.caseSurf(S),i=lidIn(b); const {bodies,ins}=decorate(half(S,d,true),CK.ft,rr(w,h,Math.max(.5,b.r-i)),S.decor.case.map(q=>({...q,fix:q.fix||'back'})),w,h,{label:S.name,n:'1'},S,b.slot.clid,{cutIn:3}); return{bodies,ins,A:[1,0,0,0, 0,-1,0,0, 0,0,-1,0, d.W/2,d.D/2,d.H,1]}; };
B.latch=(S,d)=>{ const {r,a,e}=CK,h=holes(S,d),rk=d.pd/2+.02+S.cl*.7,g=2*a-(h.loose+rk-d.pd)-.03,mh=d.pd/2-.12,ar=rk+1.75,L=Math.min(12,d.Hb-a-1);
  // o — наружу, начало в центре верхнего штифта; крючок внизу открыт к корпусу
  const hook=circ(ar).add(poly([[.6,-1],[r,-1],[r,g/2],[.6,g/2]])).add(poly([[1.2,-ar+.5],[r,-1],[r+1.4,-3.4],[r+4.8,-L+1.4],[r+4.8,-L],[r+2.3,-L]])).subtract(circ(rk)).subtract(box2(-9,-mh,0,mh)).subtract(poly([[-9,-9],[-2.7,-9],[-2.7,-mh-1],[-1.7,-mh],[-1.7,mh],[-2.7,mh+1],[-2.7,9],[-9,9]])).translate([0,-g]);
  const p=circ(r).add(poly([[.6,-g/2-.1],[r,-g/2-.1],[r,0],[.6,0]])).add(hook).subtract(circ(h.loose));
  return{bodies:[{slot:S.box.slot.latch,man:ext(p,14.2)}],A:[0,-1,0,0, 0,0,1,0, -1,0,0,0, 7.1,-e,d.Hb+a,1]}; };
B.pin=(S,d)=>{ const R=d.pd/2,cutZ=R*.85,flat=box2(-9,-cutZ,9,9); const body=circ(R).intersect(flat),head=circ(3.6).intersect(flat),n=CK.span; const tip=exX(body,n-1.2).add(exX(circ(R-.5).intersect(flat),1.2,n-1.2)); const rg=u=>exX(poly((u>0?q=>q.reverse():q=>q)([[u*(R-.4),-.4],[u*(R-.4),.9],[u*(R+.02),.5],[u*(R+.1),.1],[u*(R+.02),-.3]])),3.2,n-5.4);
  return{bodies:[{slot:S.box.slot.pin,man:G.M.union([tip,exX(head,1.8,-1.8),rg(1),rg(-1)])}],A:null}; };
B.ctray=(S,d)=>{ const b=S.box,O=rr(b.L-.8,b.D-.8,Math.max(.4,b.r-b.t-.4)),h=b.hb-.8; const s=ext(O.offset(-.6,'Miter'),.01).add(ext(O,h-.6,.6)).hull().subtract(ext(O.offset(-1.2,'Round',2,72),h,1.2)); const q=barsOf(b,1,h-.2); return{bodies:[{slot:b.slot.tray,man:q.length?G.M.union([s,...q]).intersect(ext(O,h)):s}],A:tr(d.W/2,d.D/2,CK.fb+.05)}; };
B.chold=(S,d,{i,j})=>{ const b=S.box,q=G.caseCells(b).cells.find(c=>c.i===i&&c.j===j),g=G.caseGrid(b,q),o=b.div==='tray'?1.6:0; const X=-b.L/2,Y=-b.D/2; const out=oct(q.x+X+.25,q.y+Y+.25,q.x+q.w+X-.25,q.y+q.d+Y-.25,.8).intersect(rr(b.L-2*o-.5,b.D-2*o-.5,Math.max(.4,b.r-b.t-o-.25))); let s=ext(out,g.dep+1.6);
  const c=g.pts.map(([x,y])=>(g.it.k==='slot'?box2(-g.shape[0]/2,-g.shape[1]/2,g.shape[0]/2,g.shape[1]/2):poly(ngon(g.it.k==='hex'?6:36,g.shape[0]/2))).translate([x+X,y+Y])); if(c.length) s=s.subtract(ext(uni2(c),g.dep+2,1.6));
  return{bodies:[{slot:b.slot.bin,man:s}],A:tr(d.W/2,d.D/2,CK.fb+.1+(o?1.25:0))}; };

G.buildCase=S=>{ const d=G.caseDims(S),b=S.box,{U,I,put}=putter(S,d,{clid:[[0,0,1.0],[0,0,1.75]]}); const hb=[b.L,b.D,b.hb,b.hl,b.t,b.r,b.rib,b.nl,b.nh,b.pin,b.seal,S.cl]; const M0=tr(0,0,0);
  put('cbase',{},[hb,b.slot.cbase,b.div,b.div==='fixed'&&b.cols.map(c=>[c.w,c.rows.map(z=>z.w)])],M0,0,[0,0,0],'base'); put('clid',{},[hb,b.slot.clid,S.decor.case,S.ink,S.ci,S.print.q,JSON.stringify(S.decor.case).includes('{label}')&&S.name],M0,0,[0,0,1.35],'lid');
  for(const x of d.xl) put('latch',{},[b.pin,S.cl,b.slot.latch,d.Hb],tr(d.W/2+x,0,0),0,[0,-.55,1.0],'latch');
  if(b.pin==='print'){ const P=(x,y,z,ex,g)=>put('pin',{},[b.pin,b.slot.pin],tr(d.W/2+x-12.5,y,z),0,ex,g); for(const x of d.xh) P(x,d.D+CK.e,d.Hb,[0,.35,.65],'hpin'); for(const x of d.xl){ P(x,-CK.e,d.Hb+CK.a,[0,-.8,1.0],'lpin'); P(x,-CK.e,d.Hb-CK.a,[0,-.45,.1],'bpin'); } }
  if(b.div==='tray') put('ctray',{},[hb,b.slot.tray,b.cols.map(c=>[c.w,c.rows.map(z=>z.w)])],M0,0,[0,0,.45],'in');
  for(const q of G.caseCells(b).cells) if(q.z.type==='holder'&&G.caseGrid(b,q).count) put('chold',{i:q.i,j:q.j,name:G.ITEMS[q.z.item].n},[hb,b.slot.bin,b.div,b.cols],M0,0,[0,0,.8],'in');
  return{parts:[...U.values()].sort((x,y)=>(x.kind==='ins')-(y.kind==='ins')),inst:I,d,S,case:true}; };
// пробник: маленький рабочий кейс, в котором есть все посадки
G.caseTest=S=>{ const b={...S.box,L:36,D:22,hb:17,hl:10,r:4,rib:0,nl:1,nh:1,div:'fixed',cols:[colm(1)]}; return{...S,box:b,decor:{...S.decor,case:[tx('А4',0,0,46,{font:'russo',c:b.slot.latch})]}}; };
G.caseWarn=(S,m)=>{ const b=S.box,w=[]; for(const q of G.caseCells(b).cells) if(q.z.type==='holder'){ const g=G.caseGrid(b,q),L=LEN[q.z.item]; if(!g.count) w.push(`${g.it.n}: в отсек не помещается ни одного гнезда. Сделайте отсек больше.`); else if(L){ const need=Math.ceil(L+1.8+(b.div==='tray'?1.25:0)); if(need>b.hb+b.hl) w.push(`${g.it.n}: крышка не закроется. Внутри нужно ${need} мм высоты, сейчас ${b.hb+b.hl}.`); } } return[...new Set(w)]; };

/* ---------- значки для крышки ---------- */
const area2=p=>p.reduce((a,q,i)=>{const n=p[(i+1)%p.length];return a+q[0]*n[1]-n[0]*q[1];},0), CCW=p=>area2(p)<0?[...p].reverse():p, HOLE=p=>CCW(p).reverse(), RC=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]], CI=(r,x=0,y=0,n=36)=>ngon(n,r).map(q=>[q[0]+x,q[1]+y]);
const BOLT=[[.09,.5],[-.31,-.08],[-.03,-.08],[-.1,-.5],[.31,.12],[.03,.12]];
const ICONS={driver:['Отвёртка',()=>[CCW([[-.8,-.13],[-.72,-.2],[-.2,-.2],[-.12,-.11],[-.04,-.11],[-.04,.11],[-.12,.11],[-.2,.2],[-.72,.2],[-.8,.13]].map(q=>[q[0],q[1]*1.25])),RC(-.05,-.06,.56,.06),CCW([[.55,-.06],[.66,-.13],[.8,-.13],[.8,.13],[.66,.13],[.55,.06]])]],
  battery:['Батарейка',()=>[RC(-.78,-.42,.66,.42),RC(.65,-.17,.82,.17),HOLE(RC(-.66,-.3,.54,.3)),CCW(BOLT.map(([x,y])=>[x*.62-.06,y*.5]))]],
  bolt:['Молния',()=>[CCW(BOLT)]],
  nut:['Гайка',()=>[ngon(6,.5),HOLE(CI(.25))]],
  gear:['Шестерня',()=>[CCW(Array.from({length:8},(_,i)=>[[-.21,.38],[-.13,.5],[.13,.5],[.21,.38]].map(([u,q])=>{const t=i*Math.PI/4+u*.9;return[q*Math.cos(t),q*Math.sin(t)];})).flat()),HOLE(CI(.17))]],
  camera:['Камера',()=>[CCW([[-.7,-.42],[.7,-.42],[.7,.3],[.34,.3],[.22,.48],[-.22,.48],[-.34,.3],[-.7,.3]]),HOLE(CI(.28,0,-.06)),CI(.15,0,-.06)]],
  cross:['Крест',()=>[CCW([[-.17,-.5],[.17,-.5],[.17,-.17],[.5,-.17],[.5,.17],[.17,.17],[.17,.5],[-.17,.5],[-.17,.17],[-.5,.17],[-.5,-.17],[-.17,-.17]])]],
  heart:['Сердце',()=>[CCW(Array.from({length:44},(_,i)=>{const t=i/44*2*Math.PI;return[.031*16*Math.sin(t)**3,.031*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))+.07];}))]],
  star:['Звезда',()=>[CCW(Array.from({length:10},(_,i)=>{const t=Math.PI/2+i*Math.PI/5,q=i&1?.22:.52;return[q*Math.cos(t),q*Math.sin(t)];}))]],
  pencil:['Карандаш',()=>[RC(-.42,-.16,.4,.16),CCW([[.45,-.16],[.8,0],[.45,.16]]),RC(-.72,-.16,-.48,.16)].map(p=>rot(p,-35))],
  drop:['Капля',()=>[CCW([[0,.52],...Array.from({length:25},(_,i)=>{const t=(60+i*10)*Math.PI/180;return[.32*Math.sin(t),.32*Math.cos(t)-.18];})])]]};
G.icon=(k,s)=>(ICONS[k]||ICONS.star)[1]().map(p=>p.map(([x,y])=>[x*s,y*s]));
