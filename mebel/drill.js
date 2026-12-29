// Присадка: отверстия считаются по готовым деталям шкафа.
// hole: o=[x,y,z] от угла детали (мм), ax ось сверления 0/1/2, s сторона (+1/-1), d диаметр, dep глубина, thr насквозь, k назначение, chk сверить с картой
const DR0={on:true,joint:'conf',off:50,hEnd:100,plate:37,pinY:2.5,pinN:0,pinF:37,hfix:'d8',cc:160,ccD:320,hX:35,hY:50,hTop:45,handles:true,legs:true,runners:true,lifts:true,fr:false,sys:{},lf:{}};
const NLG=['до 270','300–380','400–420','450–520','от 550'],nlg=n=>n<290?0:n<390?1:n<440?2:n<540?3:4;
const XS0=[[37,197],[37,229],[37,261],[37,261],[37,261,389]],XA=[[37,133],[37,165],[37,229],[37,261],[37,261]];
// h: ряд отверстий от дна проёма; xs: отверстия от переднего края боковины; fx/fy: фронт; g: контур [ниже ряда, выше ряда]; src: откуда размеры; ok: взято из каталога производителя
const BL='каталог Blum',RUN0={
 legra:{h:38,fx:14,fy:13,xs:[[37,197],[37,261],[37,261],[37,261],[37,261,357]],g:[36,10],ok:true,src:BL},
 antaro:{h:33,fx:15.5,fy:14.5,xs:XA,g:[31,10],ok:true,src:BL},
 merivo:{h:54,fx:20.5,fy:-20.5,xs:[[37,197],[37,197],[37,261],[37,261],[37,261]],g:[52,8],ok:true,src:BL},
 tandem:{h:37,xs:[[37,197],[37,261],[37,229],[37,261],[37,261]],g:[35,9],ok:true,src:BL},
 movento:{h:38,xs:[[37,197],[37,261],[37,293],[37,293],[37,293]],g:[36,9],ok:true,src:BL},
 avan:{h:37,fx:15,fy:14,xs:[[37,197],[37,261],[37,261],[37,293],[37,293]],src:'каталог Hettich, высота ряда не указана'},
 atira:{h:39,fx:14,fy:12,xs:[[37,197],[37,197],[37,261],[37,293],[37,293]],src:'каталог Hettich, фронт сверить'},
 arci:{h:54.5,fx:14,fy:0,src:'каталог Hettich, отверстия по длине сверить'},
 axis:{h:44,fx:15.5,fy:3.5,xs:XA,g:[42,8],src:'карта GTV и расчёт мастерской'},
 gtvmb:{h:33,fx:15.5,fy:14.5,xs:XA,g:[31,20],src:'карта GTV: есть и второй ряд на 11 мм выше'},
 mslide:{h:37,xs:[[37,165],[37,165],[37,261],[37,261],[37,261]],src:'карта GTV, высоту сверить'},
 sevslim:{h:33,fx:15.5,fy:14.5,xs:[[37],[37,261],[37,261],[37,261],[37,293]],src:'карта Sevroll, высоту сверить'},
 sevdx:{h:37,src:'карту не нашёл'},
 rejsul:{h:49,fx:15.5,fy:-1.5,xs:XA,g:[47,8],src:'карта Rejs: верхний ряд 49, нижний 33; отверстия по длине сверить'},
 rejscf:{h:33,fx:15.5,fy:14.5,xs:[[37,197],[37,261],[37,261],[37,261],[37,261]],src:'каталог Rejs, высоту сверить'},
 ball:{h:0,g:[22.5,22.5]},roll:{h:10,g:[10,14]},own:{h:37,fx:15,fy:14}};
const runOf=(G,id)=>{const o=Object.assign({h:37,xs:XS0,ok:false,g:[34,9],src:''},RUN0[id]||{},G.dr.sys&&G.dr.sys[id]||{});if(o.xs.length===4)o.xs=[o.xs[0],o.xs[1],o.xs[2],o.xs[2],o.xs[3]];return o};
// Подъёмники. ys: ряды отверстий вниз от низа крышки (out: от верха шкафа), xs: от переднего края боковины, scr: наметки шурупов [x,y],
// fz: первое отверстие фронта вниз от той же линии, fn: сколько отверстий через 32, fx: от боковины внутрь, box: контур [x0,y0,x1,y1], lh/ld: мин. высота/глубина внутри, hn: нужны петли сверху
const LFT0={
 hktop:{ys:[36],xs:[37,69,133,165],dep:11.5,fz:62,fn:4,fx:12.5,box:[1.5,3,188.5,97],lh:173,ld:261,ok:true,src:BL,t:'системные винты'},
 hks:{out:1,ys:[74],xs:[37,101],dep:5,scr:[[53,37],[125,37],[35.5,106]],fz:78,fn:2,fx:12.5,box:[4,22,163,163],lh:150,ld:240,ok:true,src:BL,t:'штифты Ø5, шурупы 4×35'},
 hkxs:{ys:[137,169],xs:[37],dep:11.5,fz:125.5,fn:2,fx:15.5,box:[27,122,47,184],lh:200,ld:125,hn:1,ok:true,src:BL,t:'опора корпуса'},
 hf:{ys:[116,180],xs:[101,229],dep:11.5,fn:0,box:[4,89,240,194],lh:443,ld:264,hn:1,ok:true,src:BL,t:'системные винты'},
 hs:{ys:[63,127],xs:[101,229],dep:11.5,fz:195,fn:4,fx:12.5,box:[4,9.5,240,141],lh:307,ld:264,ok:true,src:BL,t:'системные винты'},
 hl:{ys:[63,127],xs:[101,229],dep:11.5,fz:113,fn:4,fx:12.5,box:[4,4,240,141],lh:255,ld:264,ok:true,src:BL,t:'системные винты'},
 gtvp:{out:1,ys:[74],xs:[37,101],dep:5,scr:[[53,37],[125,37],[35.5,106]],fz:78,fn:2,fx:12.5,box:[4,22,163,163],lh:150,ld:240,src:'размеры как у Blum HK-S, карту GTV сверить',t:'штифты Ø5, шурупы'},
 gas:{ys:[],xs:[],dep:12,fz:0,fn:0,fx:15,hn:1,src:'точки зависят от силы и угла: впишите из карты',t:'опора'}};
const lftOf=(G,id)=>Object.assign({},LFT0[id]||LFT0.gas,G.dr.lf&&G.dr.lf[id]||{});
const HPAT=h=>h[0]==='s'?[52,5.5]:h[0]==='b'?[45,9.5]:[48,6];
const JN={conf:'Конфирмат',confd:'Конфирмат + шкант',mini:'Эксцентрик (минификс) + шкант',dowel:'Шкант'};
const _A=['x','y','z'],_S=['sx','sy','sz'];
const thickAx=p=>{const s=[p.sx,p.sy,p.sz];let b=0;for(let i=1;i<3;i++)if(Math.abs(s[i]-p.T)<Math.abs(s[b]-p.T)-.05||(s[i]<s[b]&&Math.abs(s[i]-p.T)<.06))b=i;return b};
function inPoly(pts,x,z,m){const t=(x,z)=>{let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};return t(x-m,z-m)&&t(x+m,z-m)&&t(x-m,z+m)&&t(x+m,z+m)}
function handlePos(p,up,y0,G){const t=p.hty||'none',d=p.door,D=G.dr;if(p.tip||(t!=='bar'&&t!=='knob')||!d||d.fa||d.down&&!d.last)return null;const kn=t==='knob';
  if(d.pull||d.lift||d.down){const cc=kn?0:[320,256,224,192,160,128,96,64,32].find(v=>v<=D.ccD&&v<=p.sx-60)||32,y=d.lift?D.hTop:p.sy-(p.sy<160?Math.min(D.hTop,p.sy/2):D.hTop),x=p.sx/2;return kn?[[x,y]]:[[x-cc/2,y],[x+cc/2,y]]}
  const W=d.hz!==undefined?p.sz:p.sx;let x=(d.hz||d.hx)?D.hX:W-D.hX,PS=p.sy;const yy=y0+p.y;if(p.fp){const dx=d.hx?5:-5,nd=(kn?0:Math.min(D.cc,p.sy-80))+2*D.hY;while(slH(p,x)<nd&&(dx>0?x<W-70:x>70))x+=dx;PS=slH(p,x)}const cc=kn?0:Math.max(20,Math.min(D.cc,PS-80));
  if(p.fp&&PS<cc+D.hY+20)return[[x,PS/2]];const y=up||yy>1500?D.hY:yy+PS<1100?PS-D.hY-cc:Math.min(Math.max(D.hY,1050-yy),PS-D.hY-cc);return kn?[[x,y]]:[[x,y],[x,y+cc]]}

function drill(m,G,c){
  const D=G.dr,P=c.parts,f0=c.d.f0,up=m.lvl==='up';P.forEach(p=>{p.holes=[];p.gh=[];if(/^side/.test(p.key)){const t=thickAx(p),q=[c.d.W/2,c.d.H/2,m.corner==='L'||m.corner==='diag'?100:c.d.dc/2][t];p.inn=p[_A[t]]>q?-1:1}});if(!D.on)return;
  const lo=(p,i)=>p[_A[i]],sz=(p,i)=>p[_S[i]],hi=(p,i)=>lo(p,i)+sz(p,i);
  const add=(p,ax,s,w,d,dep,k,o={})=>{const q=[0,1,2].map(i=>r1(w[i]-lo(p,i)));p.holes.push(Object.assign({o:q,ax,s,d,dep:o.thr?p.T:Math.min(dep,ax===thickAx(p)?p.T-2.5:9999),k},o))};
  const W3=(a,va,b,vb,cx,vc)=>{const w=[0,0,0];w[a]=va;w[b]=vb;w[cx]=vc;return w};
  // --- стяжки: торец одной детали упирается в пласть другой
  const joint=(A,B,typ)=>{const a=thickAx(A),b=thickAx(B);if(a===b)return;
    for(const e of[-1,1]){const end=e<0?lo(B,a):hi(B,a),face=e<0?hi(A,a):lo(A,a);if(Math.abs(end-face)>.35)continue;
      const cx=3-a-b,c0=Math.max(lo(A,cx),lo(B,cx)),c1=Math.min(hi(A,cx),hi(B,cx)),b0=Math.max(lo(A,b),lo(B,b)),b1=Math.min(hi(A,b),hi(B,b));if(c1-c0<30||b1-b0<sz(B,b)-1)continue;
      const mid=lo(B,b)+sz(B,b)/2,L=c1-c0,sh=/^mid/.test(A.key)&&e<0?25:0,sf=e<0?1:-1; // sf: сторона A, к которой прижат торец
      let main,dw=[];const of=Math.min(+D.off,L*.3);
      if(L<70)main=[L/2];else if(L<150){main=[L*.28,L*.72];if(typ==='confd'||typ==='mini'){dw=[L*.72];main=[L*.28]}}
      else{const n=Math.max(2,Math.ceil((L-2*of-60)/520)+1);main=Array.from({length:n},(_,i)=>of+(L-2*of)*i/(n-1)+(sh&&L>260?(i<n-1?sh:-sh):0));if(typ!=='conf'&&typ!=='dowel')dw=[main[0]+32,main[n-1]-32]}
      if(typ==='dowel'){dw=main;main=[]}
      const ok=v=>!A.poly||a!==1||inPoly(A.poly,cx===0?v:mid,cx===2?v:mid,4);
      main.map(v=>c0+v).filter(ok).forEach(v=>{const w=W3(a,face,b,mid,cx,v);
        if(typ==='mini'){add(A,a,sf,w,5,11,'болт эксцентрика');add(B,a,e,W3(a,end,b,mid,cx,v),8,34,'болт эксцентрика, торец');
          const ctr=[c.d.W/2,c.d.H/2,c.d.dc/2][b],fs=b===1?(/^top/.test(B.key)?1:-1):b===2?-1:(ctr>mid?1:-1);add(B,b,fs,W3(a,end-e*34,b,fs>0?hi(B,b):lo(B,b),cx,v),15,12.5,'эксцентрик')}
        else{add(A,a,sf,w,7,A.T,'конфирмат',{thr:1});add(B,a,e,W3(a,end,b,mid,cx,v),5,40,'конфирмат, торец')}});
      dw.map(v=>c0+v).filter(ok).forEach(v=>{add(A,a,sf,W3(a,face,b,mid,cx,v),8,12,'шкант');add(B,a,e,W3(a,end,b,mid,cx,v),8,22,'шкант, торец')})}};
  const body=P.filter(p=>p.grp==='body'&&p.mat==='c'&&!p.slt&&!/^(plank|cp)/.test(p.key)),pl=k=>/^(tp|bp)/.test(k);
  body.forEach(A=>body.forEach(B=>{if(A===B||/^sh/.test(A.key)||/^sh/.test(B.key)||pl(A.key)||pl(B.key)&&thickAx(A)===1)return;joint(A,B,D.joint)}));
  const g={};P.filter(p=>p.mat==='d').forEach(p=>(g[p.grp]=g[p.grp]||[]).push(p));Object.values(g).forEach(L=>L.forEach(A=>L.forEach(B=>{if(A!==B)joint(A,B,'conf')})));
  const panels=P.filter(p=>p.grp==='body'&&p.mat==='c'&&!p.slt&&thickAx(p)!==1&&!pl(p.key));
  // --- полкодержатели
  P.filter(p=>/^sh/.test(p.key)).forEach(s=>[0,2].forEach(i=>[-1,1].forEach(e=>{const end=e<0?lo(s,i):hi(s,i),j=2-i;
    const q=panels.find(p=>thickAx(p)===i&&Math.abs((e<0?hi(p,i):lo(p,i))-end)<2.2&&lo(p,1)<s.y&&hi(p,1)>s.y+s.sy&&Math.min(hi(p,j),hi(s,j))-Math.max(lo(p,j),lo(s,j))>80);if(!q)return;
    const F=hi(q,j)-D.pinF,Rr=Math.max(lo(q,j),lo(s,j))+D.pinF;[F,Rr].forEach(v=>{for(let n=-D.pinN;n<=D.pinN;n++){const y=s.y-D.pinY+n*32;if(y<lo(q,1)+15||y>hi(q,1)-15)continue;add(q,i,-e,W3(i,end,1,y,j,v),5,13,n?'запас для полки':'полкодержатель')}})})));
  // --- направляющие ящиков
  if(D.runners)(c.run||[]).forEach(r=>{const R=runOf(G,r.id),xs=R.xs[nlg(r.NL)]||XS0[2];r.row=r1(r.id==='ball'?r.mid+ +R.h:r.id==='roll'?r.box+ +R.h:r.y+ +R.h);
    [[r.x0,1],[r.x1,-1]].forEach(([x,s])=>{const q=panels.find(p=>thickAx(p)===0&&Math.abs((s>0?hi(p,0):lo(p,0))-x)<.6);if(!q)return;xs.filter(v=>v<r.NL-5).forEach(v=>add(q,0,s,[x,r.row,r.z-v],5,12,'направляющая',{chk:!R.ok}));const y0=r.row-R.g[0],y1=r.row+R.g[1];q.gh.push({t:'run',s,id:r.id,NL:r.NL,row:r1(r.row-q.y),xs:xs.filter(v=>v<r.NL-5).map(v=>r1(hi(q,2)-r.z+v)),chk:!R.ok,src:R.src,pts:[[y0,r.z-4],[y0,r.z-r.NL],[y1,r.z-r.NL],[y1,r.z-4]].map(v=>[x-q.x,v[0]-q.y,v[1]-q.z])})});
    if(D.fr&&R.fx&&!r.inner){const f=P.find(p=>p.key==='front'+r.k);if(f)[r.x0+R.fx,r.x1-R.fx].forEach(x=>[0,32].forEach(dy=>add(f,2,-1,[x,r.row+R.fy+dy,f.z],10,12,'крепление фронта ящика',{chk:!R.ok})))}});
  // --- петли
  
  P.filter(p=>p.door&&!p.door.nh&&(p.door.hx!==undefined||p.door.hz!==undefined)&&!p.glass&&!p.buy).forEach(p=>{
    const d=p.door,i=d.hz!==undefined?2:0,j=2-i,W=sz(p,i),far=i===2?d.hz>0:d.hx>0,hk=p.fam||hingeKey(m,G),pat=HPAT(hk),hchk=!(hk==='b110'||hk==='b107'||hk==='b170'),n=p.hn||hingeN(p.sy,W,p.T).n,back=i===0?-1:(m.side==='R'?1:-1);
    const edge=far?hi(p,i):lo(p,i);let q=null;
    if(p.ry===undefined)q=panels.filter(b=>thickAx(b)===i&&lo(b,1)<=p.y+60&&hi(b,1)>=p.y+slHY(p)-60).map(b=>({b,fa:far?edge-lo(b,i):hi(b,i)-edge})).filter(z=>z.fa>(p.inset?-4:1)&&z.fa<=z.b.T+3).sort((a,b)=>b.fa-a.fa)[0];
    let TB=5,cr=false;if(q){cr=q.fa<10&&!p.inset;TB=p.inset?4.5:r1(q.fa-(cr?1.5:11));if(TB<3||TB>7){c.warn.push(`${p.name}: накладка ${r1(q.fa)} мм, нужна другая площадка петли`);TB=Math.max(3,Math.min(7,TB))}}
    const obs=P.filter(b=>b.grp==='body'&&b.mat==='c'&&thickAx(b)===1&&/^(sh|fsh|ish)/.test(b.key)).map(b=>[b.y-6,b.y+b.sy]).concat((c.run||[]).map(r=>[r.row-3,r.row+3]));
    const hy=slHY(p),e0=Math.min(+D.hEnd,hy*.22);for(let k=0;k<n;k++){let y=p.y+e0+(hy-2*e0)*k/(n-1);const dir=k<n/2?1:-1;for(let t=0;t<8;t++){const o=obs.find(o=>y+22>o[0]&&y-22<o[1]);if(!o)break;y=dir>0?o[1]+23:o[0]-23}
      y=r1(y);const cu=far?edge-TB-17.5:edge+TB+17.5,sg=far?-1:1,bf=back<0?lo(p,j):hi(p,j);
      add(p,j,back,W3(i,cu,1,y,j,bf),35,13,'чашка петли',{chk:hchk});[-1,1].forEach(v=>add(p,j,back,W3(i,cu+sg*pat[1],1,y+v*pat[0]/2,j,bf),D.hfix==='d8'?8:3,D.hfix==='d8'?13:3,'крепление петли',{chk:hchk}));
      if(q){const s=far?-1:1,x=s>0?hi(q.b,i):lo(q.b,i),fz=back<0?hi(q.b,j):lo(q.b,j);[-16,16].forEach(v=>add(q.b,i,s,W3(i,x,1,y+v,j,fz+back*(D.plate+(p.inset?p.T:0))),5,13,'площадка петли',{chk:hchk}))}}});
  // --- складной угловой фронт: чашка петли 60° на части с петлями (центр 12,5 мм от края), планка на второй части в 37 мм от лица первой
  P.filter(p=>p.door&&p.door.fold&&!p.glass).forEach(b=>{const a=P.find(q=>q.key===b.door.fold);if(!a)return;const ia=a.door.hz!==undefined?2:0,ib=2-ia,bk=i=>i===0?-1:(m.side==='R'?1:-1);
    const far=ia===2?a.door.hz>0:a.door.hx>0,ed=far?lo(a,ia):hi(a,ia),sg=far?1:-1,ba=bk(ia),fa=ba<0?lo(a,ib):hi(a,ib),fr=ba<0?hi(a,ib):lo(a,ib),dir=-ba,bb=bk(ib),fb=bb<0?lo(b,ia):hi(b,ia),n=b.door.fn,e0=Math.min(+D.hEnd,b.sy*.22);
    for(let k=0;k<n;k++){const y=r1(b.y+e0+(b.sy-2*e0)*k/(n-1)),w=(i,vi,vj,j,yy)=>{const z=[0,yy,0];z[i]=vi;z[j]=vj;return z};
      add(a,ib,ba,w(ia,ed+sg*12.5,fa,ib,y),35,11,'чашка складной петли');[-1,1].forEach(v=>add(a,ib,ba,w(ia,ed+sg*22,fa,ib,y+v*22.5),3,3,'крепление петли'));
      [-16,16].forEach(v=>add(b,ia,bb,w(ib,fr+dir*37,fb,ia,y+v),5,13,'площадка складной петли'))}});
  // --- подъёмники
  if(D.lifts)P.filter(p=>p.door&&p.door.lift&&p.ry===undefined).forEach(p=>{const id=p.door.lid||G.lift,K=lftOf(G,id),ft=p.y+p.sy,nm=(LIFTS[id]||'Подъёмник').replace(/ \(.*/,''),chk=!K.ok,zf=p.inset?p.T:0;
    const top=P.filter(b=>b.grp==='body'&&b.mat==='c'&&thickAx(b)===1&&b.y<ft+8&&b.y>ft-70&&hi(b,0)>p.x+p.sx*.4&&b.x<p.x+p.sx*.6&&hi(b,2)>p.z-60).sort((a,b)=>b.y-a.y)[0];if(!top)return;
    const un=top.y,ref=K.out?hi(top,1):un,inH=r1(un-p.y-(c.d.t||16)+3);let fz=K.fz;
    if(id==='hl'&&!(G.dr.lf&&G.dr.lf.hl&&G.dr.lf.hl.fz)){const a=[[399,256,'22L3900'],[345,203,'22L3800'],[295,153,'22L3500'],[255,113,'22L3200']].find(v=>inH>=v[0]);if(a){fz=a[1];p.note=(p.note?p.note+', ':'')+'рычаг '+a[2]}}
    let ys=K.ys;let bx=K.box;if(id==='hf'&&p.sy<517&&!(G.dr.lf&&G.dr.lf.hf&&G.dr.lf.hf.ys)){ys=[93.5,157.5];bx=[4,66.5,240,171.5]}
    if(id==='hf'){const w=`${p.name}: HF top складывает два фронта, а здесь один. Боковины размечены, крепление на фронтах по карте Blum`;if(!c.warn.includes(w))c.warn.push(w)}
    if(K.lh&&inH<K.lh-2)c.warn.push(`${p.name}: ${nm} нужна высота внутри от ${K.lh} мм, здесь ${inH}`);
    [[p.x,1],[p.x+p.sx,-1]].forEach(([e,s])=>{const q=panels.filter(b=>thickAx(b)===0&&hi(b,1)>un-150&&lo(b,1)<un-60).map(b=>({b,fa:s>0?hi(b,0)-e:e-lo(b,0)})).filter(z=>z.fa>(p.inset?-6:0)&&z.fa<=z.b.T+3.5).sort((a,b)=>b.fa-a.fa)[0];if(!q)return;const b=q.b,x=s>0?hi(b,0):lo(b,0),F=hi(b,2)-zf;
      const bk=P.filter(v=>/^back/.test(v.key)).reduce((a,v)=>Math.max(a,hi(v,2)),lo(b,2)),dp=r1(F-bk);if(s>0&&K.ld&&dp<K.ld)c.warn.push(`${p.name}: ${nm} нужна глубина внутри от ${K.ld} мм, здесь ${dp}`);
      ys.forEach(y=>K.xs.forEach(v=>add(b,0,s,[x,ref-y,F-v],5,K.dep,'подъёмник',{chk})));(K.scr||[]).forEach(v=>add(b,0,s,[x,ref-v[1],F-v[0]],3,3,'подъёмник, наметка шурупа',{chk}));
      const g={t:'lift',s,id,nm,top:r1(hi(b,1)-ref),rows:ys.map(y=>r1(hi(b,1)-ref+y)).concat((K.scr||[]).map(v=>r1(hi(b,1)-ref+v[1]))),xs:K.xs.map(v=>r1(v+zf)).concat((K.scr||[]).map(v=>r1(v[0]+zf))),ld:K.ld,chk,src:K.src,txt:K.t,un:r1(hi(b,1)-un),ys:ys.map(y=>r1(hi(b,1)-ref+y)),x1:K.xs.map(v=>r1(v+zf)),scr:(K.scr||[]).map(v=>[r1(v[0]+zf),r1(hi(b,1)-ref+v[1])])};
      if(bx){const Y=v=>ref-v-b.y,Z=v=>F-v-b.z,sl=id==='hs'||id==='hl'||id==='hf';g.pts=(sl&&id!=='hf'?[[bx[0],bx[1]],[70,bx[1]],[150,bx[1]+38],[bx[2],bx[1]+38],[bx[2],bx[3]],[bx[0],bx[3]]]:[[bx[0],bx[1]],[bx[2],bx[1]],[bx[2],bx[3]],[bx[0],bx[3]]]).map(v=>[x-b.x,Y(v[1]),Z(v[0])]);
        P.filter(v=>/^(sh|fsh)/.test(v.key)&&v.y+v.sy>ref-bx[3]+1&&v.y<ref-bx[1]&&hi(v,2)>F-bx[2]&&Math.min(hi(v,0),x+(s>0?30:0))-Math.max(v.x,x-(s>0?0:30))>1).forEach(v=>{const w=`${v.name} задевает ${nm}: опустите полку ниже ${r1(ref-bx[3]-b.y)} мм от низа боковины или сделайте её мельче`;if(!c.warn.includes(w))c.warn.push(w)})}
      b.gh.push(g);
      if(K.fn&&fz&&!p.glass){const X=x+s*K.fx;for(let n=0;n<K.fn;n++)add(p,2,-1,[X,ref-fz-32*n,p.z],3,3,'подъёмник, крепление фронта',{chk});const y0=ref-fz+10,y1=ref-fz-32*(K.fn-1)-10;p.gh.push({t:'fr',s:-1,nm,pts:[[X-10,y0],[X+10,y0],[X+10,y1],[X-10,y1]].map(v=>[v[0]-p.x,v[1]-p.y,0])})}});
    if(K.hn&&!p.glass){const n=p.sx>900?3:2,e=Math.min(+D.hEnd,p.sx*.22),hk=hingeKey(m,G),pat=HPAT(hk),TB=Math.max(3,Math.min(7,r1(ft-un-11))),cy=ft-TB-17.5;
      for(let k=0;k<n;k++){const X=r1(p.x+e+(p.sx-2*e)*k/(n-1));add(p,2,-1,[X,cy,p.z],35,13,'чашка петли',{chk:true});[-1,1].forEach(v=>add(p,2,-1,[X+v*pat[0]/2,cy-pat[1],p.z],D.hfix==='d8'?8:3,D.hfix==='d8'?13:3,'крепление петли',{chk:true}));[-16,16].forEach(v=>add(top,1,-1,[X+v,un,hi(top,2)-D.plate-zf],5,13,'площадка петли',{chk:true}))}
      const hn=HINGES[hk],o=c.hw.find(h=>h.n===hn&&!h.note);if(o)o.q+=n;else c.hw.push({n:hn,q:n,note:''})}});
  // --- ручки, ножки
  if(D.handles)P.forEach(p=>{if(p.buy)return;const h=handlePos(p,up,c.d.y0,G);if(!h)return;const i=p.door.hz!==undefined?2:0,j=2-i;h.forEach(v=>add(p,j,1,W3(i,lo(p,i)+v[0],1,p.y+v[1],j,hi(p,j)),5,p.T,'ручка',{thr:1}))});
  const bt=P.find(p=>p.key==='bottom');if(D.legs&&bt)c.vis.filter(v=>v.k==='leg').forEach(v=>add(bt,1,-1,[v.x+39,bt.y,v.z+39],3,3,'центр ножки'));
  if(c.hang)mountDrill(m,G,c,add);
  // --- сдвоенные отверстия и пересечения
  P.forEach(p=>{const t=thickAx(p),H=p.holes;for(let i=0;i<H.length;i++)for(let j=H.length-1;j>i;j--){const a=H[i],b=H[j];if(a.ax!==t||b.ax!==t)continue;const ds=Math.hypot(...[0,1,2].filter(q=>q!==t).map(q=>a.o[q]-b.o[q]));
      if(ds<.7&&a.d===b.d&&(a.s===b.s||a.thr||b.thr||a.dep+b.dep>p.T-2)){if(a.s!==b.s&&!a.thr){a.thr=1;a.dep=p.T}if(a.k!==b.k&&!a.k.includes(b.k))a.k+=' / '+b.k;a.chk=a.chk||b.chk;H.splice(j,1);continue}
      if((a.s===b.s||a.thr||b.thr||a.dep+b.dep>p.T-1)&&ds<(a.d+b.d)/2+1.5&&!(/петли/.test(a.k)&&/петли/.test(b.k))&&!/центр/.test(a.k+b.k)){const w=`${p.name}: отверстия «${a.k}» и «${b.k}» слишком близко, сдвиньте полку или ящик`;if(!c.warn.includes(w))c.warn.push(w)}}})}
const _calc0=calc;calc=function(m,G){const c=_calc0(m,G);if(m.kind==='cab')post(m,G,c);if(m.kind==='cab'&&!m.dw)mount(m,G,c);if(m.kind!=='gap'&&G.dr)drill(m,G,c);if(m.kind==='cab')glFin(m,G,c);return c};

// ---- вид детали для присадки: какая пласть, где верх и перед
function drillView(p,fs){const T=thickAx(p),R=[0,1,2].filter(i=>i!==T),sz=[p.sx,p.sy,p.sz];let L=R[0],B=R[1];if(L===1)[L,B]=[B,L];else if(B!==1&&Math.abs(sz[L]-p.L)>.2)[L,B]=[B,L];const up=B===1;
  const H=p.holes||[],bl=s=>H.filter(h=>h.ax===T&&!h.thr&&h.s===s&&h.k!=='центр ножки').length;const s=fs||(bl(1)===bl(-1)&&p.inn?p.inn:bl(1)>=bl(-1)?1:-1);
  const v=(i,k)=>{const a=[0,0,0];a[i]=k;return a},rt=v(L,1),u=v(B,up?1:-1),n=[rt[1]*u[2]-rt[2]*u[1],rt[2]*u[0]-rt[0]*u[2],rt[0]*u[1]-rt[1]*u[0]];
  const flipL=n[T]!==s;const l=o=>r1(flipL?sz[L]-o[L]:o[L]),b=o=>r1(up?sz[B]-o[B]:o[B]);
  const NM=[['лево','право'],['низ','верх'],['зад','перед']],SD={0:['левая','правая'],1:['нижняя','верхняя'],2:['задняя','передняя']};
  return{T,L,B,s,l,b,w:sz[L],h:sz[B],left:NM[L][flipL?1:0],right:NM[L][flipL?0:1],top:up?NM[B][1]:NM[B][0],bot:up?NM[B][0]:NM[B][1],face:p.inn?(s===p.inn?'внутренняя':'наружная'):SD[T][s>0?1:0],back:p.inn?(s===p.inn?'наружная':'внутренняя'):SD[T][s>0?0:1],poly:p.fz?(T===0?p.fz.map(q=>{const o=[0,q[1],q[0]];return[l(o),b(o)]}):undefined):p.fp?(T===2?p.fp.map(q=>{const o=[q[0],q[1],0];return[l(o),b(o)]}):undefined):p.poly&&p.poly.map(q=>{const o=[q[0]-p.x,0,q[1]-p.z];return[l(o),b(o)]})}}
const holeTxt=h=>`Ø${h.d}${h.thr?' насквозь':'×'+r1(h.dep)}`;
function drillLegend(p){const V=drillView(p),g={},kr=p.holes.filter(h=>h.k==='крепление петли'),cu=p.holes.find(h=>/^чашка/.test(h.k));p.holes.forEach(h=>{const sd=h.ax!==V.T?'торец':h.thr||h.s===V.s?'':'с обратной стороны';const k=`${holeTxt(h)} ${h.k}${sd&&sd!=='торец'?' ('+sd+')':''}${h.chk?' *':''}`;g[k]=(g[k]||0)+1});return Object.entries(g).map(([k,n])=>`${n} × ${k}`).concat(cu&&kr.length?(()=>{const c=p.holes.filter(h=>/^чашка/.test(h.k)).map(c=>{const a=kr.filter(h=>Math.hypot(...h.o.map((v,i)=>v-c.o[i]))<40);if(a.length<2)return'';const D=(i)=>Math.abs(a[0].o[i]-a[1].o[i]),ax=[0,1,2].sort((x,y)=>D(y)-D(x))[0],of=[0,1,2].filter(i=>i!==ax&&i!==c.ax)[0];return`крепление петли: два отверстия через ${r1(D(ax))} мм, на ${r1(Math.abs(a[0].o[of]-c.o[of]))} мм дальше от края, чем центр чашки`});return[...new Set(c.filter(Boolean))]})():[]).concat(p.cuts?[`${p.cuts.length} × вырез ${p.cuts[0].w}×${p.cuts[0].h} под навес *`]:[])}
const KC={'навес':'#0f7f86','TIP-ON':'#b0457a','ответная':'#b0457a','конфирмат':'#1f5fa8','шкант':'#1f5fa8','болт':'#1f5fa8','эксцентрик':'#1f5fa8','полкодержатель':'#2d7d46','запас':'#2d7d46','направляющая':'#8a4bb0','подъёмник':'#b3540a','чашка':'#c7381f','крепление':'#c7381f','площадка':'#c7381f','ручка':'#a06a00','центр':'#555555'};
const kcol=k=>KC[Object.keys(KC).find(x=>k.startsWith(x))]||'#222';
// группы размеров: каждая группа отверстий получает свою размерную линию
const GRP=[['j',/^(конфирмат|шкант|болт|эксцентрик)/],['r',/^направ/],['l',/^подъём/],['h',/^чашка/],['p',/^площадка/],['s',/^(полкодерж|запас)/],['n',/^ручка/],['c',/^(навес|TIP|ответн|центр)/],['f',/^крепление фронта/]];
const grpOf=h=>{const g=GRP.find(g=>g[1].test(h.k));return g?g[0]:h.k.startsWith('крепление петли')?'':'c'};
function arw(D,x,y,dx,dy,k,c){D.p([[x,y],[x-dx*k-dy*k*.28,y-dy*k-dx*k*.28],[x-dx*k+dy*k*.28,y-dy*k+dx*k*.28]],{s0:c,f:c,lw:.2})}
// цепочка размеров со стрелками. ver: вертикальная, side: куда вынос (-1 влево/вверх, +1 вправо/вниз). Возвращает занятую ширину
function chain(D,P,q,side,ver,fs,c,b){const k=fs*.55,w=s=>s.length*fs*.56,at=(u,v)=>ver?[v,u]:[u,v],ln=(a,b,o)=>D.l(a[0],a[1],b[0],b[1],o);let wide=0,last=-1e9;
  ln(at(P[0],q),at(P[P.length-1],q),{lw:.6,s0:c});
  for(let i=1;i<P.length;i++){const u=P[i-1],v=P[i],d=r1(v-u);if(d<.3)continue;const t=String(d),m=(u+v)/2;
    if(v-u>k*2.3){const[a,e]=[at(u,q),at(v,q)];ver?(arw(D,a[0],a[1],0,-1,k,c),arw(D,e[0],e[1],0,1,k,c)):(arw(D,a[0],a[1],-1,0,k,c),arw(D,e[0],e[1],1,0,k,c))}else[u,v].forEach(z=>{const a=at(z,q);D.c(a[0],a[1],fs*.13,{s0:c,f:c,lw:.3})});
    if(v-u>w(t)+k*1.2){if(ver)D.t(q-fs*.25,m,t,{fs,a:'m',rot:-90,c,b});else D.t(m,q-fs*.25,t,{fs,a:'m',c,b})}
    else{const z=Math.max(m,last+fs*1.08);last=z;const e=q+side*fs*.9;ln(at(m,q),at(z,e),{lw:.35,s0:c});if(ver)D.t(e+side*fs*.15,z+fs*.35,t,{fs:fs*.92,a:side>0?'s':'e',c,b});else D.t(z+fs*.33,e+side*(fs*.2+w(t)/2),t,{fs:fs*.92,a:'m',rot:-90,c,b});wide=Math.max(wide,w(t)+fs*.9)}}
  return wide}
function drawDrill(p,o={}){const V=drillView(p,o.s),D=Dr(),W=V.w,H=V.h,fs=Math.max(9,Math.min(Math.max(W,H)/29,Math.max(W/8,H/46))),HL=p.holes.filter(h=>!o.only||o.only.test(h.k)&&(h.ax!==V.T||h.thr||h.s===V.s));
  if(V.poly)D.p(V.poly,{f:'#fdfcf8',s0:'#222',lw:1.6});else D.r(0,0,W,H,{f:'#fdfcf8',s0:'#222',lw:1.6});
  const boxes=[],G=(p.gh||[]).filter(g=>g.pts&&(g.t==='fr'||g.s===V.s)),RN=G.filter(g=>g.t==='run').sort((a,b)=>a.row-b.row);
  G.forEach(g=>D.p(g.pts.map(q=>[V.l(q),V.b(q)]),{s0:GH,lw:1.1,f:'#ece9e2'}));
  const X={},Y={};const put=(S,g,v,far)=>{(S[g]=S[g]||{});const k=r1(v);if(S[g][k]===undefined||far<S[g][k])S[g][k]=far};
  if(!o.only)(p.cuts||[]).forEach(u=>{const f=(s,y)=>{const z=[0,0,0];z[u.ax]=s;z[1]=y;return z},A=f(u.a,u.y),E=f(u.a+u.w,u.y+u.h),xa=V.l(A),xb=V.l(E),ya=V.b(A),yb=V.b(E);D.r(Math.min(xa,xb),Math.min(ya,yb),Math.abs(xb-xa),Math.abs(yb-ya),{s0:'#0f7f86',lw:1.2,f:'#d5e8e9'});[xa,xb].forEach(x=>x>.5&&x<W-.5&&put(X,'c',x,H-Math.max(ya,yb)));[ya,yb].forEach(y=>y>.5&&y<H-.5&&put(Y,'c',y,Math.min(xa,xb)))});
  const col={};HL.forEach(h=>{const g=grpOf(h);if(g&&!col[g])col[g]=kcol(h.k)});if(!col.c)col.c='#0f7f86';
  const left=g=>g!=='j',mark=[];
  HL.forEach(h=>{const x=V.l(h.o),y=V.b(h.o),g=grpOf(h);if(!g)return;const eg=h.ax!==V.T;if(!eg||h.ax!==V.B)put(Y,g,y,left(g)?x:W-x);if(!eg||h.ax!==V.L)put(X,g,x,left(g)?H-y:y)});
  // выносные линии от центров отверстий
  const ord=S=>GRP.map(g=>g[0]).filter(g=>S[g]&&Object.keys(S[g]).length).sort((a,b)=>Object.keys(S[a]).length-Object.keys(S[b]).length),ks=o=>Object.keys(o).map(Number).sort((a,b)=>a-b);
  let ql=-fs*1.6,qr=W+fs*1.6,qb=H+fs*1.6,qt=-fs*1.9;
  ord(Y).forEach(g=>{const P=ks(Y[g]),L=left(g),c=col[g],ch=[0,...P,H];const small=ch.some((v,i)=>i&&v-ch[i-1]<=String(r1(v-ch[i-1])).length*fs*.56+fs*.66);if(L){P.forEach(y=>D.l(Y[g][y],y,ql-fs*.3,y,{lw:.45,s0:c}));const w=chain(D,ch,ql,-1,true,fs,c,g==='r'||g==='l');ql-=Math.max(fs*1.5,w+fs*.7)}else{P.forEach(y=>D.l(W-Y[g][y],y,qr+fs*.3,y,{lw:.45,s0:c}));const w=chain(D,ch,qr,1,true,fs,c);qr+=Math.max(fs*1.5,w+fs*.7)}});
  ord(X).forEach(g=>{const P=ks(X[g]),L=left(g),c=col[g],ch=[0,...P,W];if(L){P.forEach(x=>D.l(x,H-X[g][x],x,qb+fs*.3,{lw:.45,s0:c}));const w=chain(D,ch,qb,1,false,fs,c,g==='r'||g==='l');qb+=Math.max(fs*1.5,w+fs*.7)}else{P.forEach(x=>D.l(x,X[g][x],x,qt-fs*.3,{lw:.45,s0:c}));const w=chain(D,ch,qt,-1,false,fs,c);qt-=Math.max(fs*1.5,w+fs*.7)}});
  // габарит
  [[0,1],[H,1]].forEach(([y])=>D.l(0,y,ql-fs*.3,y,{lw:.4,s0:'#777'}));chain(D,[0,H],ql,-1,true,fs*1.05,'#222',1);[0,W].forEach(x=>D.l(x,H,x,qb+fs*.3,{lw:.4,s0:'#777'}));chain(D,[0,W],qb,1,false,fs*1.05,'#222',1);
  HL.forEach(h=>{const x=V.l(h.o),y=V.b(h.o),c=kcol(h.k);
    if(h.ax===V.T){const bk=!h.thr&&h.s!==V.s,r=Math.max(h.d/2,fs*.17),e=Math.max(r*1.35,fs*.38);D.c(x,y,r,{s0:c,f:h.thr?'#ffffff':bk?'none':c,op:h.thr||bk?0:.25,lw:h.thr?1.6:1.1,dash:bk});D.l(x-e,y,x+e,y,{lw:.6,s0:c});D.l(x,y-e,x,y+e,{lw:.6,s0:c});boxes.push([x-e,y-e,x+e,y+e]);mark.push({h,x,y,r,c,bk})}
    else{const hr=h.ax===V.L,a=h.d/2,q=Math.min(h.dep,hr?W/2:H/2);if(hr){const e=x<W/2?0:W,z=x<W/2?q:W-q;D.r(Math.min(e,z),y-a,q,h.d,{s0:c,lw:.8,dash:1})}else{const e=y<H/2?0:H,z=y<H/2?q:H-q;D.r(x-a,Math.min(e,z),h.d,q,{s0:c,lw:.8,dash:1})}}});
  // подписи: направляющие, механизмы, диаметры
  const fit=(x,y,w,h)=>x>fs*.2&&y>fs*.2&&x+w<W-fs*.2&&y+h<H-fs*.2&&!boxes.some(b=>x<b[2]&&x+w>b[0]&&y<b[3]&&y+h>b[1]),tw=(t,f)=>t.length*f*.55;
  RN.forEach((g,i)=>{const f=fs*.82,xs=g.pts.map(q=>V.l(q)),yy=H-g.row;for(const t of[`${ordn(i)}: ${r1(g.row)} от низа, L ${g.NL}`,`${ordn(i)}: ${r1(g.row)}`]){const w=tw(t,f),x0=Math.min(...xs),x1=Math.max(...xs);const c=[.5,.62,.4,.7,.3].map(k=>x0+(x1-x0)*k-w/2),ys=g.pts.map(q=>V.b(q)),yv=[Math.min(...ys)-f*1.2,Math.max(...ys)+f*.1,yy+f*.45,yy-f*1.55];let ok=0;for(const y of yv){for(const x of c)if(fit(x,y,w,f*1.05)){D.t(x,y+f*.85,t,{fs:f,a:'s',c:'#6f6b63'});boxes.push([x,y,x+w,y+f*1.1]);ok=1;break}if(ok)break}if(ok)break}});
  G.filter(g=>g.t==='lift').forEach(g=>{const f=fs*.82,xs=g.pts.map(q=>V.l(q)),ym=Math.max(...g.pts.map(q=>V.b(q))),w=tw(g.nm,f),x=Math.max(fs*.4,Math.min(W-w-fs*.4,(Math.min(...xs)+Math.max(...xs)-w)/2));D.t(x,ym+f*1.1,g.nm,{fs:f,a:'s',c:'#6f6b63'});boxes.push([x,ym,x+w,ym+f*1.2])});
  const seen={};mark.forEach(m=>{const t=`Ø${m.h.d}${m.h.thr?' насквозь':', глуб. '+r1(m.h.dep)}${m.bk?' сзади':''}`,key=t+m.c;if(seen[key])return;const f=fs*.86,w=tw(t,f);
    for(const[dx,dy]of[[1.4,-1.8],[1.4,1.2],[-1.4,-1.8],[-1.4,1.2],[2.4,-3.4],[2.4,2.8],[-2.4,-3.4],[-2.4,2.8],[3.6,-5],[3.6,4.4],[-3.6,-5],[-3.6,4.4]]){const x=dx>0?m.x+m.r+dx*fs:m.x-m.r+dx*fs-w,y=m.y+dy*fs+(dy>0?m.r:-m.r);if(!fit(x,y,w,f*1.1))continue;const ex=dx>0?x:x+w,ey=y+f*1.15,L=Math.hypot(ex-m.x,ey-m.y),ux=(m.x-ex)/L,uy=(m.y-ey)/L;D.l(m.x,m.y,ex,ey,{lw:.5,s0:m.c});D.l(x,ey,x+w,ey,{lw:.5,s0:m.c});arw(D,m.x-ux*m.r,m.y-uy*m.r,ux,uy,fs*.4,m.c);D.t(x,y+f*.9,t,{fs:f,a:'s',c:m.c});boxes.push([x,y,x+w,ey+fs*.1]);seen[key]=1;break}});
  const nm=(t,q,r)=>{const f=fs*.85,w=tw(t,f);for(const k of[.5,.4,.62,.3,.72,.2,.84]){const[x,y,a,h]=r?[q,H*k-w/2,f,w]:[W*k-w/2,q,w,f];if(k!==.84&&!fit(x,y,a,h))continue;r?D.t(x+f*.85,y+w/2,t,{fs:f,a:'m',rot:-90,c:'#8a867d'}):D.t(x,y+f*.85,t,{fs:f,a:'s',c:'#8a867d'});return}};nm(V.top,fs*.35);nm(V.bot,H-fs*1.2);nm(V.left,fs*.35,1);nm(V.right,W-fs*1.2,1);return D}
const drawMt=(p,s)=>drawDrill(p,{s,only:/^(направ|подъём)/});
// ---- разметка направляющих и подъёмников: боковина стоит, низ внизу
const GH='#a9a59b',ordn=i=>`${i+1}-я`;
const mtFaces=p=>[1,-1].filter(s=>(p.gh||[]).some(g=>g.t!=='fr'&&g.s===s));
const mtRuns=(p,s)=>p.gh.filter(g=>g.t==='run'&&g.s===s).sort((a,b)=>a.row-b.row),mtLifts=(p,s)=>p.gh.filter(g=>g.t==='lift'&&g.s===s);
const mtSide=(p,s)=>/^side/.test(p.key)?'изнутри шкафа':s>0?'сторона справа':'сторона слева';
function mtText(p,s){const R=mtRuns(p,s),o=[],H=p.sy,seen={};R.forEach((g,i)=>{const n=sysNm(g.id);o.push(`${ordn(i)} снизу: ${n}, длина ${g.NL}. Центр отверстий ${r1(g.row)} мм от низа плиты${i?`, ${r1(g.row-R[i-1].row)} мм от ${i}-й`:''}; от переднего края ${g.xs.join(' и ')} мм${g.chk?' *':''}`);seen[g.id]=g});
  if(R.length)o.push('Отверстия Ø5×12 под системный винт (евровинт) 6×14,5; под шуруп 4×16 достаточно наметки');Object.values(seen).filter(g=>g.src).forEach(g=>o.push(`${sysNm(g.id)}: ${g.src}`));
  mtLifts(p,s).forEach(g=>{if(!g.ys.length){o.push(`${g.nm}: ${g.src}`);return}o.push(`${g.nm}: ${g.ys.map(y=>`${y} мм от верха плиты (${r1(H-y)} от низа)`).join(' и ')}; от переднего края ${g.x1.join(', ')} мм; ${g.txt}${g.chk?' *':''}`);if(g.scr.length)o.push('Шурупы (от переда / от верха): '+g.scr.map(v=>v.join(' / ')).join('; '));o.push(`${g.nm}: ${g.src}${g.ld?`. Нужна глубина внутри от ${g.ld} мм`:''}`)});return o}
const sysNm=id=>((SYS0[id]||{}).n||id).replace(/ \(.*/,'');
const drilled=PR=>PR.mods.filter(o=>o.no).flatMap(o=>o.c.parts.filter(p=>p.holes&&!p.buy&&(p.holes.length||p.cuts||p.fp&&!p.slt&&thickAx(p)===2||p.fz&&!p.slt||p.poly&&o.m.kind==='cab')).map(p=>({o,p})));
function drillPDF(PR){const doc=new jspdf.jsPDF({orientation:'landscape',unit:'mm',format:'a4',compress:true});[['R','normal'],['B','bold']].forEach(([f,s])=>{doc.addFileToVFS(f+'.ttf',window['FONT_'+f]);doc.addFont(f+'.ttf','R',s)});
  let pg=0,occ=[1,1,1,1],cur=null;const G=PR.G;const page=o=>{if(pg)doc.addPage();pg++;occ=[0,0,0,0];cur=o.no;doc.setFont('R','bold');doc.setFontSize(14);doc.setTextColor('#222222');doc.text(`Присадка: №${o.no} ${o.m.name}`,12,13);doc.setFont('R','normal');doc.setFontSize(8);doc.text(`${G.name}. Размеры в мм, выносные линии от центров отверстий. Пунктир: торец или обратная сторона. Звёздочка *: сверить с картой производителя`,12,18);doc.text(String(pg),285,205,{align:'right'})};
  const box=(o,p,sub,L,ml,dr)=>{const V=drillView(p),tall=V.h>450&&V.h>V.w*1.12,find=()=>tall?[0,1].find(c=>!occ[c]&&!occ[c+2]):[0,1,2,3].find(c=>!occ[c]);if(cur!==o.no||find()===undefined)page(o);const c=find();occ[c]=1;if(tall)occ[c+2]=1;const x=12+(c%2)*139,y=22+Math.floor(c/2)*91,h=tall?179:88;doc.setDrawColor('#d8d3c9');doc.setLineWidth(.15);doc.setLineDashPattern([],0);doc.rect(x,y,135,h);
    doc.setFont('R','bold');doc.setFontSize(9);doc.text(`${p.no} ${p.nm||p.name}`,x+2,y+4.5);doc.setFont('R','normal');doc.setFontSize(7.5);doc.text(sub,x+2,y+8.3);
    const t=L.flatMap(v=>doc.splitTextToSize(v,131)).slice(0,tall?14:ml);doc.text(t,x+2,y+12);const hh=12+t.length*3.1;pdfDraw(doc,dr,x+2,y+hh,131,h-hh-2)};
  drilled(PR).forEach(({o,p})=>{box(o,p,`${p.L}×${p.B}×${p.T}. Вид на сторону: ${drillView(p).face}`,[drillLegend(p).join(';  ')],5,drawDrill(p));
    mtFaces(p).forEach(s=>box(o,p,`Разметка направляющих и подъёмников, ${mtSide(p,s)}`,mtText(p,s),9,drawMt(p,s)))});return doc}
function drillCSV(PR){const q=v=>{v=String(v);return /[;"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v},R=[['№','Шкаф','Деталь','Длина','Ширина','Толщина','Вид на сторону','X от левого','Y от верхнего','Диаметр','Глубина','Где','Назначение','Сверить','От низа плиты','От переднего края']];
  drilled(PR).forEach(({o,p})=>{const V=drillView(p);(p.cuts||[]).forEach(u=>R.push([p.no,o.no,pNm(p),V.w,V.h,p.T,V.face,'','','','насквозь','верхний угол',`вырез под навес ${u.w}×${u.h}`,'да']));p.holes.forEach(h=>{const x=V.l(h.o),y=V.b(h.o),end=h.ax===V.T?(h.thr?'насквозь':h.s===V.s?V.face:V.back):'торец '+(h.ax===V.L?(x<V.w/2?V.left:V.right):(y<V.h/2?V.top:V.bot));R.push([p.no,o.no,pNm(p),V.w,V.h,p.T,V.face,x,y,h.d,r1(h.dep),end,h.k,h.chk?'да':'',V.T===0&&p.grp==='body'&&h.ax===0?r1(h.o[1]):'',V.T===0&&p.grp==='body'&&h.ax===0?r1(p.sz-h.o[2]):''])})});return'\ufeff'+R.map(r=>r.map(q).join(';')).join('\r\n')}
function drillDXF(PR){let o='0\nSECTION\n2\nENTITIES\n',X=0,Y=0,rh=0;const ln=(l,a,b,c,d)=>o+=`0\nLINE\n8\n${l}\n10\n${r1(a)}\n20\n${r1(b)}\n11\n${r1(c)}\n21\n${r1(d)}\n`,ci=(l,x,y,r)=>o+=`0\nCIRCLE\n8\n${l}\n10\n${r1(x)}\n20\n${r1(y)}\n40\n${r}\n`,tx=(x,y,h,s)=>o+=`0\nTEXT\n8\nTEXT\n10\n${r1(x)}\n20\n${r1(y)}\n40\n${h}\n1\n${s}\n`;const nm=v=>String(r1(v)).replace('.','_');
  drilled(PR).forEach(({p})=>{const V=drillView(p);if(X+V.w>12000){X=0;Y+=rh+250;rh=0}const pt=V.poly||[[0,0],[V.w,0],[V.w,V.h],[0,V.h]];pt.forEach((a,i)=>{const b=pt[(i+1)%pt.length];ln('CUT',X+a[0],Y+V.h-a[1],X+b[0],Y+V.h-b[1])});tx(X,Y+V.h+25,24,`${p.no} ${r1(V.w)}x${r1(V.h)}x${p.T}`);
    (p.cuts||[]).forEach(u=>{const o=(s,y)=>{const z=[0,0,0];z[u.ax]=s;z[1]=y;return z},A=o(u.a,u.y),E=o(u.a+u.w,u.y+u.h),x0=X+V.l(A),x1=X+V.l(E),y0=Y+V.h-V.b(A),y1=Y+V.h-V.b(E);ln('CHECK_CUTOUT',x0,y0,x1,y0);ln('CHECK_CUTOUT',x1,y0,x1,y1);ln('CHECK_CUTOUT',x1,y1,x0,y1);ln('CHECK_CUTOUT',x0,y1,x0,y0)});
    p.holes.forEach(h=>{const x=X+V.l(h.o),y=Y+V.h-V.b(h.o),ck=h.chk?'CHECK_':'';if(h.ax===V.T)ci(ck+(h.thr?'THRU':h.s===V.s?'FACE':'BACK')+`_D${nm(h.d)}`+(h.thr?'':`_H${nm(h.dep)}`),x,y,h.d/2);else{const hr=h.ax===V.L,l=`END_D${nm(h.d)}_H${nm(h.dep)}`;if(hr){const z=x-X<V.w/2?1:-1;ln(l,x,y,x+z*h.dep,y)}else{const z=y-Y<V.h/2?1:-1;ln(l,x,y,x,y+z*h.dep)}}});X+=V.w+200;rh=Math.max(rh,V.h)});return o+'0\nENDSEC\n0\nEOF\n'}
