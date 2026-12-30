// МодульКит — крючки: складной в корпусе, крючки на планке, зажим, на дверь, S-образный.
// Все несущие детали печатаются боком: слои идут вдоль крючка, поэтому он не ломается по слоям.
'use strict';
const HT={fold:'Складной',j:'Простой',coat:'Двойной',peg:'Штырь',clip:'Зажим',door:'На дверь',s:'S-образный'};
const HC={tw:3.2,te:2.4,gz:.4,rel:1.8,fin:7,s:1.8,lip:1.2,skin:1.2}; // стенки рамки, упругая стенка, зазор под крючком, прорезь; замок «ласточкин хвост»
const HKS={
  fold:{n:'Складной',colors:['#2b2f36','#f0501e','#c9ccd1','#17191d'],hk:{type:'fold',L:48,H:40,T:9,lip:17,g:16,fill:'rhomb',r:9}},
  fold3:{n:'Складная планка',colors:['#f1efe9','#2b2f36','#c9ccd1','#17191d'],hk:{type:'fold',n:3,L:44,H:36,T:9,lip:15,g:15,fill:'rhomb',r:9}},
  big:{n:'Складной большой',colors:['#3c4033','#e9a21b','#c9c3a6','#23261d'],hk:{type:'fold',L:80,H:62,T:14,lip:28,g:30,fill:'solid',r:10}},
  coat:{n:'Вешалка',colors:['#6b4a34','#efe0c2','#d9653b','#2f6d73'],hk:{type:'coat',n:4,pitch:55,L:50,PH:84,lip:18,w:12,th:9}},
  keys:{n:'Ключница',colors:['#14213d','#fca311','#e9ecef','#fca311'],hk:{type:'j',n:5,pitch:32,L:20,PH:64,mb:26,lip:9,w:8,th:5},decor:[tx('КЛЮЧИ',0,-30,20,{font:'oswald',c:2})]},
  head:{n:'Наушники',colors:['#251a3d','#19e3c2','#ff4fa3','#19e3c2'],hk:{type:'j',L:58,PH:64,lip:16,w:32,th:9}},
  cable:{n:'Шланг и кабель',colors:['#1c1d1f','#d7261e','#ffffff','#1c1d1f'],hk:{type:'j',L:85,PH:90,lip:36,w:24,th:12}},
  fork:{n:'Вилка для инструмента',colors:['#20242a','#f3b61f','#fff7e0','#20242a'],hk:{type:'peg',n:2,pitch:52,L:90,PH:70,tilt:12,w:14,th:12}},
  mop:{n:'Швабры и лопаты',colors:['#f1efe9','#3f6f5b','#2c2c2c','#3f6f5b'],hk:{type:'clip',n:3,pitch:70,dia:25,PH:42,w:14,th:3.2}},
  skadis:{n:'На SKÅDIS',colors:['#ffffff','#0058a3','#ffda1a','#111111'],hk:{type:'j',n:2,pitch:40,L:40,PH:42,lip:13,w:10,th:7,mount:'skadis'}},
  door:{n:'На дверь',colors:['#2b2f36','#c9ccd1','#f0501e','#17191d'],hk:{type:'door',L:42,Dt:40.5,F:110,back:35,lip:14,w:22,th:4}},
  s:{n:'S-крючок',colors:['#0b6bcb','#f4f4f2','#1d1f22','#1d1f22'],hk:{type:'s',d1:22,d2:32,w:12,th:7}},
};
const HBASE={type:'fold',n:1,pitch:50,L:48,H:40,T:9,lip:17,g:16,fill:'rhomb',r:8,PH:60,mb:8,side:18,t:5.5,w:12,th:8,tilt:12,dia:25,Dt:40.5,F:110,back:35,d1:22,d2:32,mount:'screw',axis:'print',sd:4,md:10,mh:2};
const newHook=(k='fold')=>({preset:k,...HBASE,slot:{frame:0,plate:0,arm:1,axis:1,hook:0},colors:[...HKS[k].colors],...clone(HKS[k].hk)});
const HPLATE=['j','coat','peg','clip'], isPlate=h=>HPLATE.includes(h.type), hasMount=h=>h.type==='fold'||isPlate(h);
const hTilt=h=>Math.tan(h.tilt*Math.PI/180);
// половина ширины, которую крючок занимает на планке
const hHalf=h=>h.type==='clip'?Math.max(h.w/2,h.dia/2+h.th+1):h.w/2;
const hMinPitch=h=>Math.ceil(2*hHalf(h)+(h.mount==='screw'?h.sd*2+4:h.mount==='magnet'?h.md+4:8));
function fixHook(q){ const D=newHook(HKS[q?.preset]?q.preset:'fold'); q=q&&typeof q==='object'?q:{}; const R={...D,...q}, c=(k,a,b)=>R[k]=clamp(R[k],a,b,D[k]);
  if(!HT[R.type]) R.type='fold'; if(!['screw','tape','magnet','skadis'].includes(R.mount)) R.mount='screw'; if(!['print','rod'].includes(R.axis)) R.axis='print'; if(!['rhomb','comb','solid'].includes(R.fill)) R.fill='rhomb';
  c('sd',3,6); c('md',6,12); c('mh',1,5); c('r',1,30); c('n',1,12); R.n|=0; c('tilt',0,45); c('dia',8,60); c('Dt',3,80); c('back',10,120); c('F',40,215); c('d1',8,90); c('d2',8,90); c('PH',30,160); c('mb',8,120); R.mb=Math.min(R.mb,R.PH-22);
  if(R.type==='fold'){ c('L',30,150); c('H',28,150); c('T',8,20); R.T=Math.min(R.T,Math.floor(R.L/3.2)); R.T=Math.max(8,R.T); c('g',6,120); R.g=Math.min(R.g,Math.round(R.L-R.T/2-hLt(R)-9)); c('lip',8,140); R.lip=Math.min(R.lip,R.H-1); R.r=Math.min(R.r,10); }
  else { c('w',R.type==='clip'?10:8,45); c('th',R.type==='clip'?2:3,20); c('L',12,180); c('lip',3,120); c('t',5,12); if(R.mount==='magnet') R.t=Math.max(R.t,R.mh+1.2);
    if(R.type==='s') R.th=Math.min(R.th,16); if(R.type==='j') R.L=Math.max(R.L,Math.ceil(R.th*1.5+8)); if(R.type==='door') R.L=Math.max(R.L,Math.ceil(2*R.th+8)); if(isPlate(R)){ if(R.type!=='clip') R.th=Math.min(R.th,(R.PH-R.mb)*.4);
      c('side',R.mount==='magnet'?R.md+5:R.mount==='screw'?R.sd*2+5:8,60); if(R.mount==='skadis'&&R.n===1) R.side=Math.max(R.side,Math.ceil(28-hHalf(R))); c('pitch',hMinPitch(R),200); R.side=Math.min(R.side,Math.max(8,(246-2*hHalf(R))/2)); R.r=Math.min(R.r,R.PH/2-1); } }
  R.slot={...D.slot,...(q.slot||{})}; for(const k in R.slot) R.slot[k]=clamp(R.slot[k],0,3,0)|0; R.colors=[0,1,2,3].map(i=>/^#[0-9a-f]{6}$/i.test(R.colors?.[i])?R.colors[i]:D.colors[i]); return R; }
const hLt=h=>Math.max(5,Math.min(12,h.L*.13)), hBt=h=>Math.max(6,h.H*.2);
const hPlateW=h=>(h.n-1)*h.pitch+2*hHalf(h)+2*h.side;
// складной: размеры одной ячейки вдоль планки
const foldCell=(h,cl)=>{ const e=h.T/2+.1+cl, li=.8+h.L+e; return{e,li,step:li+HC.te+HC.fin+HC.tw}; };
G.foldLen=(h,cl=.15)=>{ const c=foldCell(h,cl); return HC.tw+(h.n-1)*c.step+c.li+HC.te+HC.rel+HC.tw; };
const foldBase=h=>h.mount==='skadis'?4:h.mount==='magnet'?h.mh+1.2:3.4;

// где поставить крючки SKÅDIS: шаг сетки, мимо занятых мест
const skSlots=(W,p,busy,m)=>{ let best=null; for(let o=0;o<p;o+=.5){ const xs=[]; for(let x=o;x<W;x+=p) if(x>=m&&x<=W-m&&!busy.some(([a,b])=>x>a&&x<b)) xs.push(x); if(!xs.length) continue; const sp=xs[xs.length-1]-xs[0],sc=Math.min(xs.length,2)*1000+sp*2+xs.length-Math.abs((xs[0]+xs[xs.length-1])/2-W/2); if(!best||sc>best.sc) best={sc,xs}; } return best?best.xs:[]; };
// не помещается на стол A1 — делим на несколько корпусов или планок, которые ставятся рядом
const hSegs=h=>{ if(!hasMount(h)) return[1]; let m=h.n; while(m>1&&(h.type==='fold'?G.foldLen({...h,n:m},.4):hPlateW({...h,n:m}))>246) m--; const k=Math.ceil(h.n/m); return Array.from({length:k},(_,i)=>Math.floor(h.n/k)+(i<h.n%k?1:0)); };
const segState=(S,i)=>{ const g=hSegs(S.hk); return{...S,hk:{...S.hk,n:hasMount(S.hk)?g[i]:S.hk.n},decor:i?{...S.decor,hook:[]}:S.decor}; };
G.hookDims=S=>{ const N=hSegs(S.hk).length,D=Array.from({length:N},(_,i)=>segDims(segState(S,i))),p=S.mount.pitch,r={...D[0],xs:[],hx:[],scr:[],ox:[],D2:D,segs:N,minHx:Math.min(...D.map(d=>d.hx.length))}; let x=0;
  D.forEach((d,i)=>{ if(i){ x+=.5; if(d.hx.length&&D[0].hx.length) x+=((D[0].hx[0]-d.hx[0]-x)%p+p)%p; } r.ox.push(x); r.xs.push(...d.xs.map(v=>v+x)); r.hx.push(...d.hx.map(v=>v+x)); r.scr.push(...d.scr.map(q=>[q[0]+x,q[1]])); x+=d.W; }); r.W=x; r.full=[x,r.D]; return r; };
const segDims=S=>{ const h=S.hk,cl=S.cl,M=S.mount,nh=M.sh-9,d={mz:[0],hz:[],hx:[],xs:[],scr:[]};
  if(h.type==='fold'){ const c=foldCell(h,cl); d.b=foldBase(h); d.Hi=h.H+.8; d.H=d.Hi+2*HC.tw; d.W=+G.foldLen(h,cl).toFixed(3); d.zh=d.b+HC.gz+h.T/2; d.De=d.b+HC.gz+h.T+.6; d.c=c; d.D=d.b+HC.gz+h.T/2+h.L; d.reach=d.D;
    for(let i=0;i<h.n;i++){ const x0=HC.tw+i*c.step, xh=x0+.8+h.L; d.xs.push(xh); const a=x0+Math.max(7,h.md/2+1), b=xh-h.T/2-Math.max(6.5,h.md/2+1), y=d.Hi/2-Math.max(6.5,h.sd+2); d.scr.push(...(h.n===1?[[a,-y],[a,y],[b,-y],[b,y]]:[[a,-y],[b,y]])); }
    if(h.mount==='skadis'){ const busy=[]; d.xs.forEach(xh=>busy.push([xh+c.e-5,xh+c.e+HC.te+HC.fin+HC.tw+3.2])); d.hx=skSlots(d.W,M.pitch,busy,HC.tw+3.2); d.hz=[d.H/2+d.Hi/2-nh+3]; } }
  else if(isPlate(h)){ d.W=hPlateW(h); d.H=h.PH; const z=hHalf(h); d.xs=Array.from({length:h.n},(_,i)=>h.side+z+i*h.pitch); d.reach=h.t+(h.type==='clip'?hClipOut(h):h.L); d.D=d.reach; const y=h.PH/2-Math.max(7,h.sd+3,h.md/2+2),e=Math.min(h.side/2,Math.max(9,h.sd+4)); 
    d.xs.forEach((x,i)=>{ if(i) d.scr.push([(d.xs[i-1]+x)/2,y]); }); d.scr.push([e,y],[d.W-e,y],[e,-y],[d.W-e,-y]);
    if(h.mount==='skadis'){ d.hx=skSlots(d.W,M.pitch,d.xs.map(x=>[x-h.w/2-5.4,x+h.w/2+5.4]),5.4); d.hz=[h.PH-nh+1.5-3]; } }
  else { const b=onePiece(h).b; d.W=h.w; d.D=b.max[0]-b.min[0]; d.H=b.max[1]-b.min[1]; d.b0=b.min; d.u1=b.max[0]; d.reach=h.type==='door'?h.L:d.D; }
  if(h.mount!=='skadis') { d.hx=[]; d.hz=[]; } d.full=[d.W,d.D]; return d; };
G.hookState=S=>{ const h=S.hk; return{...S,colors:h.colors,slot:{...S.slot,...h.slot,hplate:h.slot.plate},mods:[{h:40,label:'',zones:[]}],mount:{...S.mount,type:hasMount(h)&&h.mount==='skadis'?'skadis':'none'},feet:false}; };
G.hookSurf=S=>{ const h=S.hk; return isPlate(h)?[hPlateW({...h,n:hSegs(h)[0]}),h.PH]:[100,50]; };
// занятые места на планке (x вправо, y вверх от центра)
G.hookZones=(S,d)=>{ const h=S.hk,r=[],X=d.W/2; for(const x of d.xs) r.push(['r',x-X-h.w/2,h.mb-h.PH/2,x-X+h.w/2,h.PH/2]); if(h.mount==='screw') for(const [x,y] of d.scr) r.push(['c',x-X,y,h.sd+.2]); if(h.mount==='skadis'&&d.hz.length) for(const x of d.hx) r.push(['r',x-X-S.mount.sw/2-.2,d.hz[0]-18.9-h.PH/2,x-X+S.mount.sw/2+.2,d.hz[0]-7.5+S.mount.sh-9+4.4-h.PH/2]); return r; };

/* ---------- профили ---------- */
const stroke=p=>G.C.union(p.slice(1).map((b,i)=>{ const a=p[i]; return G.C.hull([circ(a[2],a[0],a[1]),circ(b[2],b[0],b[1])]); }));
const arcP=(cx,cy,R,a0,a1,r,n=18)=>Array.from({length:n+1},(_,i)=>{ const t=(a0+(a1-a0)*i/n)*Math.PI/180; return[cx+R*Math.cos(t),cy+R*Math.sin(t),r]; });
const soft=(cs,a=1.5,b=2.5)=>cs.offset(-a,'Round',2,48).offset(a,'Round',2,48).offset(b,'Round',2,48).offset(-b,'Round',2,48);
const jLine=(L,lip,r,yb)=>{ const R=Math.max(1,Math.min(L*.45,lip,L-r-1)), uc=L-r-R; return[[0,yb,r],[uc,yb,r],...arcP(uc,yb+R,R,-90,0,r),[uc+R,yb+Math.max(R,lip),r]]; };
// крючок на планке: u — от планки, v — от низа планки
const armProfile=h=>{ const r=h.th/2,mb=h.mb,ht=h.PH-mb,gu=(yb,L)=>poly([[0,Math.max(mb,yb-r-L*.55)],[L*.72,yb-r+.4],[L*.72,yb],[0,yb]]); let c;
  if(h.type==='j'){ const yb=mb+Math.min(ht*.42,h.L*.4)+r; c=stroke(jLine(h.L,h.lip,r,yb)).add(gu(yb,h.L-Math.min(h.L*.45,h.lip)*.6)); }
  if(h.type==='peg'){ const k=hTilt(h),L=h.L-r*1.3,yb=mb+Math.min(ht*.45,h.L*.35)+r; c=stroke([[0,yb,r],[L,yb+L*k,r]]).add(stroke([[L,yb+L*k,r],[L-r*.3,yb+L*k+r*.55,r]])).add(poly([[0,mb],[h.L*.62,yb-r+h.L*.62*k+.4],[h.L*.62,yb+h.L*.62*k],[0,yb]])); }
  if(h.type==='coat'){ const L2=Math.max(h.th*1.5+7,h.L*.55),yb=mb+r+1,a=mb+ht*.66,rise=h.lip+h.PH*.12,E=[h.L-r*1.3,a+rise],b=[]; for(let i=0;i<=16;i++){ const t=i/16,q=1-t; b.push([2*q*t*h.L*.72+t*t*E[0],q*q*a+2*q*t*(a-3)+t*t*E[1],r*(1+.3*t)]); } const lr=Math.max(3,r*.8); c=stroke(b).add(stroke(jLine(L2,Math.min(h.lip*.7,Math.max(4,a-r-mb-3*lr-8)),lr,mb+lr+1))).add(poly([[0,a-r-h.L*.3],[h.L*.5,a-r+1],[h.L*.5,a],[0,a]])); }
  c=c.add(box2(0,mb,3,h.PH-.3)); c=c.offset(2.5,'Round',2,48).offset(-2.5,'Round',2,48); return c.intersect(box2(0,mb,400,900)); };
const hClipOut=h=>{ const Ri=h.dia/2+.1,Ro=Ri+h.th; return 4+Ro*2+1.5; };
const clipProfile=h=>{ const Ri=h.dia/2+.1,Ro=Ri+h.th,uc=4+Ro,a=52*Math.PI/180; let c=circ(Ro,0,uc).add(box2(-h.w/2,0,h.w/2,uc-Ri*.6)).subtract(circ(Ri,0,uc)); c=c.subtract(poly([[0,uc],[Math.sin(a)*Ro*3,uc+Math.cos(a)*Ro*3],[-Math.sin(a)*Ro*3,uc+Math.cos(a)*Ro*3]])); const Rm=(Ri+Ro)/2; for(const s of [-1,1]){ const x=s*Math.sin(a)*Rm,y=uc+Math.cos(a)*Rm; c=c.add(G.C.hull([circ(h.th/2,x,y),circ(h.th/2,x+s*Math.min(3,h.dia*.12),y+Math.min(5,h.dia*.2))])); } return c; };
const onePiece=h=>{ const r=h.th/2; let c;
  if(h.type==='door'){ const t=h.th,R=(h.L-t)/2,lip=Math.max(0,h.lip-R); c=box2(0,R+r,t,h.F+t).add(box2(-h.Dt-t,h.F,t,h.F+t)).add(box2(-h.Dt-t,h.F-h.back,-h.Dt,h.F+t)).add(stroke([...arcP(r+R,R+r,R,180,360,r,28),[r+2*R,R+r+lip,r]])); c=c.offset(1.6,'Round',2,48).offset(-1.6,'Round',2,48).add(box2(-h.Dt-t,h.F+t-.5,0,h.F+t)).subtract(box2(-h.Dt,-5,0,h.F)); }
  else { const A=h.d1/2+r,B2=h.d2/2+r; c=stroke([...arcP(0,0,B2,-205,90,r,44),...arcP(0,A+B2,A,270,25,r,40).slice(1)]); }
  return{c,b:c.bounds()}; };
// замок: сечение ножки крючка, a — поперёк (0 — середина), q — вглубь планки
const footCS=(w,q1,cl,grow)=>{ const n=w/2-HC.s+(grow?cl:0),m=w/2+(grow?cl:0),l=HC.lip+(grow?0:.1),q0=grow?-1:0; return poly([[-n,q0],[n,q0],[n,l],[m,l+HC.s],[m,q1],[-m,q1],[-m,l+HC.s],[-n,l]]); };
const hSkin=h=>h.w<=20?HC.skin:0;

/* ---------- детали ---------- */
const cone=(x,y,sd,z0,up)=>{ const a=circ(sd+.2,x,y),b=circ(sd/2+.25,x,y),k=sd/2; return ext(b,40,z0-20).add(up?ext(b,.01,z0-k).add(ext(a,.01,z0)).hull().add(ext(a,8,z0)):ext(a,.01,z0).add(ext(b,.01,z0+k)).hull().add(ext(a,2,z0-2))); };
const axR=h=>h.axis==='rod'?1.5:2;
B.hframe=(S,d)=>{ const h=S.hk,c=d.c,hY=d.H/2,{tw,te,rel}=HC,De=d.De; const O=rr(d.W,d.H,h.r).translate([d.W/2,0]); let s=ext(O,De-1.4).add(ext(O.offset(-1.4,'Miter'),.01,De-.01)).hull();
  const cut=[],rc=Math.max(1,Math.min(3,h.r-tw)),yf=d.Hi*.38,ra=axR(h)+.02+S.cl*.5; d.xs.forEach((xh,i)=>{ const x0=xh-h.L-.8,x1=xh+c.e,hi=d.Hi/2;
    cut.push(ext(rr(x1-x0,d.Hi,rc).translate([(x0+x1)/2,0]).add(box2((x0+x1)/2,-hi,x1,hi)),De,d.b));
    cut.push(cube(x1-1.2,-yf,-1,x1,yf,d.b+1),cube(x1-1.2,-.6,-1,x1+te+.5,.6,De+1),...(i<h.n-1?[cube(x1+te,-yf,d.b,x1+te+HC.fin,yf,De+1)]:[]),cube(x1+te,-yf,-1,x1+te+rel,yf,De+1));
    cut.push(exY(circ(ra,xh,d.zh),hY+2+hi-.5,-hi+.0-(tw-1.2)),exY(circ(1,xh,d.zh),20,-hY-10));
    const fw=Math.min(9,d.Hi*.28); cut.push(ext(i?box2(x0-tw-.5,-fw,x0+2,fw):oct(x0-tw-9,-fw,x0+2,fw,2),De,d.b+.01)); // вырез под палец
  });
  if(h.mount==='screw') for(const [x,y] of d.scr) cut.push(cone(x,y,h.sd,d.b,true)); if(h.mount==='magnet') for(const [x,y] of d.scr) cut.push(ext(circ(h.md/2+.12,x,y),h.mh+1.1,-1));
  if(h.mount==='skadis'&&d.hz.length){ const M=S.mount,x2=(M.sw-.4)/2+.15,nh=M.sh-9,z=d.hz[0]-hY; for(const x of d.hx) cut.push(cube(x-x2,z-14.7,-1,x+x2,z-7.5+nh+.2,d.b+1),cube(x-x2,z-18.7,1.8,x+x2,z-7.5+nh+4.2,d.b+1)); }
  s=s.subtract(G.M.union(cut)); return{bodies:[{slot:h.slot.frame,man:s}],A:[1,0,0,0, 0,0,1,0, 0,-1,0,0, 0,d.D,hY,1]}; };
// откидной крючок: ось в (0,0), лежит влево; печатается лицевой стороной вниз
B.hfold=(S,d)=>{ const h=S.hk,{L,H,T,g}=h,lt=hLt(h),bt=hBt(h),y0=-H/2,ut=L-lt-g,tp=Math.min(ut-3,T/2+4+L*.08),lp=Math.max(bt+3,h.lip); 
  let p=poly([[0,y0],[L,y0],[L,y0+lp],[L-lt-1.6,y0+lp],[L-lt-1.6,y0+lp-2.2],[L-lt,y0+lp-5],[L-lt,y0+bt],[ut,y0+bt],[Math.max(tp,1),H/2],[0,H/2]].map(([u,v])=>[u,v]));
  p=soft(p,2.2,Math.min(3,g/2-.6)).add(box2(-T/2,y0,Math.min(6,ut-1),H/2)); 
  if(h.fill!=='solid'){ const z=p.intersect(box2(T/2+2.5,-999,999,999)).offset(-2.8,'Miter'),q=[],a=h.fill==='comb'?3.4:3.3; const dx=h.fill==='comb'?a*1.732+2:2*(a+1.25),dy=h.fill==='comb'?dx*.866:a*1.3+1.6; for(let j=-Math.ceil(H/dy);j<=H/dy;j++)for(let i=-1;i<=L/dx+1;i++){ const x=i*dx+(j&1?dx/2:0),y=j*dy; q.push(h.fill==='comb'?poly(ngon(6,a,Math.PI/6)).translate([x,y]):poly([[x-a,y],[x,y-a*1.3],[x+a,y],[x,y+a*1.3]])); }
    const w=uni2(q).intersect(z).offset(-.5,'Round',2,16).offset(.5,'Round',2,16).decompose().filter(x=>x.area()>3); if(w.length) p=p.subtract(uni2(w)); }
  // сечение у оси: круглый низ, лицевой угол чуть выступает и щёлкает об упругую стенку
  const Rc=d.c.e+.32, sec=R=>box2(-L-2,0,0,T).add(circ(T/2,0,T/2)).add(box2(0,T/2,T/2,T).intersect(circ(R,0,T/2))).subtract(poly([[-L-3,-1],[-L+3.2,-1],[-L+3.2,0],[-L-1,4.2],[-L-3,4.2]]));
  let s=ext(p.scale([-1,1]),T).intersect(exY(sec(d.c.e-.06),H+4,-H/2-2).add(exY(sec(Rc),H*.4,-H*.2))).subtract(exY(circ(axR(h)+.1+S.cl,0,T/2),H+4,-H/2-2)); s=s.transform([1,0,0,0, 0,-1,0,0, 0,0,-1,0, 0,0,T,1]);
  return{bodies:[{slot:h.slot.arm,man:s,st:1}],A:G.mul([1,0,0,0, 0,0,1,0, 0,-1,0,0, 0,d.D-d.b-HC.gz,d.H/2,1],[1,0,0,0, 0,-1,0,0, 0,0,-1,0, 0,0,T,1])}; };
const axLen=d=>+(d.H-1.2-.6).toFixed(1);
B.haxis=(S,d)=>{ const n=axLen(d),f=box2(-9,-1.7,9,9); return{bodies:[{slot:S.hk.slot.axis,man:exX(circ(2).intersect(f),n-1.2).add(exX(circ(1.5).intersect(f),1.2,n-1.2)),st:1}],A:[0,0,-1,0, 1,0,0,0, 0,-1,0,0, 0,d.D-d.zh,d.H-.6,1]}; };
B.hplate=(S,d)=>{ const h=S.hk,W=d.W,PH=h.PH,t=h.t,X=W/2,O=rr(W,PH,h.r); let s=bevel(O,t,1); const cut=[],sk=hSkin(h);
  for(const x of d.xs) cut.push(exY(footCS(h.w,t-sk+(sk?0:1),S.cl,true).translate([x-X,0]),PH-h.mb+1,-PH/2-1));
  if(h.mount==='screw') for(const [x,y] of d.scr) cut.push(cone(x-X,-y,h.sd,0,false)); if(h.mount==='magnet') for(const [x,y] of d.scr) cut.push(ext(circ(h.md/2+.12,x-X,-y),h.mh+1.1,t-h.mh-.1));
  if(h.mount==='skadis'&&d.hz.length){ const M=S.mount,x2=(M.sw-.4)/2+.15,nh=M.sh-9,z=d.hz[0]-PH/2; for(const x of d.hx) cut.push(cube(x-X-x2,-(z-7.5+nh+.2),-1,x-X+x2,-(z-14.7),t+1),cube(x-X-x2,-(z-7.5+nh+4.2),-1,x-X+x2,-(z-18.7),t-1.8)); }
  s=s.subtract(G.M.union(cut)); const zn=G.hookZones(S,d).map(q=>q[0]==='c'?circ(q[3]+1,q[1],-q[2]):box2(q[1]-1.4,-q[4]-(q[4]>PH/2-.1?9:1.4),q[3]+1.4,-q[2]+1.4)); const L=S.decor.hook||[];
  const {bodies,ins}=L.length?decorate(s,t,O.subtract(uni2(zn)),L,W,PH,{label:S.name,n:String(h.n)},S,h.slot.plate,{cutIn:3}):{bodies:[{slot:h.slot.plate,man:s}],ins:[]};
  return{bodies,ins,A:[1,0,0,0, 0,0,-1,0, 0,1,0,0, X,d.D-t,PH/2,1]}; };
B.harm=(S,d)=>{ const h=S.hk,w=h.w,q1=h.t-hSkin(h)-.25,len=h.PH-h.mb-.3;
  if(h.type==='clip'){ const f=footCS(w,q1,0,false).scale([1,-1]); return{bodies:[{slot:h.slot.arm,man:ext(clipProfile(h).add(f).scale([1,-1]),len),st:1}],A:[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,d.D-h.t,h.mb,1]}; }
  const foot=exY(footCS(w,q1,0,false).transform([0,1,0, -1,0,0, 0,w/2,1]),len,h.mb); const s=ext(armProfile(h),w).add(foot.add(cube(-.02,h.mb,HC.s,.5,h.mb+len,w-HC.s)));
  return{bodies:[{slot:h.slot.arm,man:s,st:1}],A:[0,-1,0,0, 0,0,1,0, -1,0,0,0, w/2,d.D-h.t,0,1]}; };
B.hone=(S,d)=>{ const h=S.hk; return{bodies:[{slot:h.slot.arm,man:ext(onePiece(h).c,h.w),st:1}],A:[0,-1,0,0, 0,0,1,0, -1,0,0,0, h.w,d.u1,-d.b0[1],1]}; };
Object.assign(NAMES,{hframe:'Корпус крючка',hfold:'Откидной крючок',haxis:'Ось',hplate:'Планка',harm:'Крючок',hone:'Крючок'});

G.buildHook=S=>{ const h=S.hk,d=G.hookDims(S),{U,I,put,use}=putter(S,d,{hplate:[[0,.35,0],[0,-.3,0]]}); const piv=(x)=>I[I.length-1].piv=[x,d.D-d.zh];
  const all=d; all.D2.forEach((d,si)=>{ const S1=segState(S,si),ox=all.ox[si],{colors,preset,...geo}=S1.hk,D=[geo,S.cl,S.mount]; use(S1,d);
  if(h.type==='fold'){ put('hframe',{},D,tr(ox,0,0),0,[0,0,0],'base'); d.xs.map(x=>x+ox).forEach(x=>{ put('hfold',{},D,tr(x,0,0),0,[0,-.9,0],'arm'); piv(x); if(h.axis==='print') put('haxis',{},D,tr(x,0,0),0,[0,0,.7],'axis'); }); }
  else if(isPlate(h)){ put('hplate',{},[D,S1.decor.hook,S.ink,S.ci,S.print.q,JSON.stringify(S1.decor.hook).includes('{label}')&&S.name],tr(ox,0,0),0,[0,0,0],'base'); for(const x of d.xs) put('harm',{},D,tr(x+ox,0,0),0,[0,-.35,.9],'arm'); }
  else put('hone',{},D,tr(0,0,0),0,[0,0,0],'arm');
  if(d.hz.length) for(const x of d.hx) put('hook',{},[S.mount,h.slot],tr(x+ox,0,d.hz[0]),0,[0,.6,0],'sk'); });
  return{parts:[...U.values()].sort((x,y)=>(x.kind==='ins')-(y.kind==='ins')),inst:I,d,S,hook:true}; };
// пробник: один маленький крючок с теми же зазорами
G.hookTest=S=>{ const h=S.hk; return{...S,mount:{...S.mount,type:'none'},decor:{...S.decor,hook:[]},hk:fixHook({...h,n:1,mount:'tape',...(h.type==='fold'?{L:30,H:28,T:Math.min(h.T,9),lip:12,g:9,r:6}:h.type==='clip'?{PH:30,mb:8,side:8}:{type:'j',L:Math.min(h.L,25),PH:30,mb:8,lip:6,th:5,side:8})})}; };
// ориентир нагрузки на один крючок, кг: изгиб с запасом и предел крепления. Это расчёт, а не испытание
G.hookLoad=S=>{ const h=S.hk,sg=7; const bend=(b,t,arm)=>sg*b*t*t/6/Math.max(4,arm)/9.81; let k;
  if(h.type==='fold'){ const f=h.fill==='solid'?1:.5; k=Math.min(bend(h.T,hBt(h),h.g*.5)*f*1.6,2.2*h.H/h.L*4); } else if(h.type==='clip') k=1.5; else if(h.type==='s') k=bend(h.w,h.th,Math.max(h.d1,h.d2)/2+h.th/2); else if(h.type==='door') k=bend(h.w,h.th,h.L/2); else k=bend(h.w,h.th,h.type==='coat'?h.L*.5:h.L*.45);
  const cap=!hasMount(h)?10:h.mount==='screw'?10:{skadis:4,tape:1.5,magnet:1.5}[h.mount]/hSegs(h)[0]; k=Math.min(k,cap); return k<1?Math.max(.1,Math.floor(k*10)/10):Math.floor(k*2)/2; };
G.hookWarn=(S,m)=>{ const h=S.hk,d=m.d,w=[]; if(hasMount(h)&&h.mount==='skadis'){ if(!d.hx.length) w.push('Крючки SKÅDIS не помещаются. Сделайте планку шире или выше.'); else if(d.minHx<2) w.push('Помещается только один крючок SKÅDIS, планка может качаться. Чтобы встали два, нужна ширина от 56 мм.'); } if(h.type==='door'&&h.th>4) w.push(`Сверху двери нужен зазор больше ${nf(h.th,1)} мм, иначе дверь не закроется.`); if(['basic','matte','gpla'].includes(S.print.mat)) w.push('PLA под постоянной нагрузкой со временем прогибается. Для тяжёлых вещей, машины и кухни выберите PETG.'); return w; };
