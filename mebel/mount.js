// Навесы Camar и толкатели Blum TIP-ON: где стоят, что сверлить, что купить.
// ok:0 — положение отверстий сверить с картой. top: от низа крышки до ряда, back: от заднего края боковины, dx/dy шаг отверстий
const CAM0={c806:{n:'Camar 806',sz:'малый',cap:100,top:18,back:14,dx:32,dy:0,d:3,dep:10,w:50,h:38,th:20,cw:24,ch:45},
 c807:{n:'Camar 807',sz:'большой',cap:240,top:25,back:15,dx:32,dy:64,d:10,dep:10.5,w:60,h:80,th:10,cw:15,ch:90}};
const camOf=(G,k)=>Object.assign({},CAM0[k],G.cam&&G.cam[k]||{});
const HGR=[['c806','Camar 806, малый: до 100 кг на пару'],['c807','Camar 807, большой: до 240 кг на пару'],['std','Другой навес, без присадки']];
const TIPN=[['off','Нет'],['auto','TIP-ON, длину подобрать по высоте двери'],['short','TIP-ON короткий 956.1004, Ø10×50'],['long','TIP-ON длинный 956A1004, Ø10×76']];
const hangOf=(m,G)=>m.kind!=='cab'||m.dw?null:m.lvl==='up'?(m.hgr||G.hgrUp):m.hang?(m.hgr||G.hgrLow):null;
const tipOf=(m,G)=>{const v=m.tip||G.tip;return v&&v!=='off'?v:mHd(m,G)==='none'&&!m.tip&&v!=='off'&&!(dropOf(m,G)>0)?'auto':null};
const hingeKey=(m,G)=>tipOf(m,G)?'bt110':(m.hinge||G.hinge);
HINGES.bt110='Blum CLIP top 110° без пружины (для TIP-ON)';
function mount(m,G,c){
  const d=c.d,P=c.parts,up=m.lvl==='up',HW=(n,q,note='')=>{const e=c.hw.find(h=>h.n===n&&h.note===note);if(e)e.q=r1(e.q+q);else c.hw.push({n,q,note})};
  c.hang=[];c.tips=[];const lo=(p,i)=>p[_A[i]],hi=(p,i)=>p[_A[i]]+p[_S[i]];
  const k=hangOf(m,G);if(k&&k!=='std'){const K=camOf(G,k);c.hw=c.hw.filter(h=>!/^Навес /.test(h.n));
    const top=P.filter(p=>/^bpu|^bp[12]$/.test(p.key)).reduce((a,p)=>Math.min(a,p.y),d.H-d.t);
    P.filter(p=>/^side/.test(p.key)).forEach(p=>{const i=thickAx(p),j=2-i,rs=j===0&&m.side==='R'?-1:1,ctr=[d.W/2,0,m.corner==='L'||m.corner==='diag'?100:d.dc/2][i],s=lo(p,i)>ctr?-1:1,face=s>0?hi(p,i):lo(p,i),rear=rs>0?lo(p,j):hi(p,j);
      const h={p,i,j,s,face,rear,rs,y:top-K.top,K,k};c.hang.push(h);const b=[0,0,0],z=[0,0,0];b[i]=s>0?face:face-K.th;z[i]=K.th;b[j]=rs>0?rear:rear-K.w;z[j]=K.w;b[1]=top-K.h-1;z[1]=K.h;
      c.vis.push({x:b[0],y:b[1],z:b[2],sx:z[0],sy:z[1],sz:z[2],k:'hang',cam:k==='c806'?'806':'807',nm:`Навес ${K.n} (${K.sz}), до ${K.cap} кг на пару`})});
    const w=d.W/1000;HW(`Навес ${K.n} (${K.sz}), левый + правый`,1,'комплект');if(k==='c806')HW('Шина монтажная для Camar 806',r1(w),'м');else HW('Планка настенная с блокировкой для Camar 807',2);HW(`Заглушка для ${K.n}`,2);
    if(d.bk&&G.camCut){P.filter(p=>/^back/.test(p.key)).forEach(p=>{const i=thickAx(p)===2?0:2,q=c.hang.filter(h=>h.i===i&&(P.filter(b=>/^back/.test(b.key)).length===1||(i===0)===(p.key==='back1')));if(!q.length)return;
      p.cuts=q.map(h=>{const a=h.s>0?lo(p,i):h.face-K.cw,b=h.s>0?h.face+K.cw:hi(p,i);const y1=top<d.H-d.t-1?top:hi(p,1),y0=top-K.ch;return{ax:i,a:r1(a-lo(p,i)),w:r1(b-a),y:r1(y0-p.y),h:r1(y1-y0)}});
      p.note=(p.note?p.note+', ':'')+`вырез под навес ${p.cuts[0].w}×${p.cuts[0].h}, ${p.cuts.length} шт.`})}}
  c.kg=r1(P.reduce((s,p)=>s+p.L*p.B*p.T*(p.mat==='b'?8.5e-7:7e-7),0));
  if(c.hang.length&&c.kg>c.hang[0].K.cap*.5)c.warn.push(`Шкаф весит около ${c.kg} кг без посуды: для ${c.hang[0].K.n} это много, возьмите навес сильнее`);
  // --- TIP-ON
  const tp=tipOf(m,G);if(!tp)return;const V=P.filter(p=>p.grp==='body'&&p.mat==='c');
  P.filter(p=>p.door&&!p.door.nh&&!p.door.fa&&!p.door.pull&&!p.door.down&&(p.door.hx!==undefined||p.door.hz!==undefined||p.door.lift)).forEach(p=>{
    const D=p.door,i=D.hz!==undefined?2:0,yy=d.y0+p.y,low=up||yy>1500,long=tp==='long'||tp==='auto'&&p.sy>1300;p.tip=long?'long':'short';
    if(p.or==='C'){HW('Blum TIP-ON 956.1004 короткий, с магнитом',1,'к гнутому фасаду, место по образцу');return}
    HW(long?'Blum TIP-ON 956A1004 длинный, с магнитом':'Blum TIP-ON 956.1004 короткий, с магнитом',1,long?'отверстие Ø10×76':'отверстие Ø10×50');
    if(tp==='short'&&p.sy>1300)c.warn.push(`${p.name} выше 1300 мм: короткий TIP-ON не подойдёт, нужен длинный`);
    if(D.lift)HW('Подъёмник заказывать в версии для TIP-ON',1);
    let host=null,x=0,y=0;const ed=d.f0;
    if(p.ry===undefined&&i===0){const far=D.hx>0,open=far?p.x:p.x+p.sx;
      if(!D.lift){host=V.find(b=>thickAx(b)===0&&!/^(tp|bp|v)/.test(b.key)&&lo(b,1)<=p.y+60&&hi(b,1)>=p.y+p.sy-60&&(far?hi(b,0)-open:open-lo(b,0))>4&&(far?lo(b,0)<open+2:hi(b,0)>open-2));
        if(host){x=lo(host,0)+host.sx/2;y=low?p.y+G.tipY:yy+p.sy<1100?p.y+p.sy-G.tipY:Math.min(Math.max(p.y+G.tipY,1050-d.y0),p.y+p.sy-G.tipY)}}
      if(!host){const e=low?p.y:p.y+p.sy,L=V.filter(b=>thickAx(b)===1&&!/^(sh|tpb|tp[12]$)/.test(b.key)&&Math.abs(hi(b,2)-ed)<1).map(b=>({b,q:Math.abs(b.y+b.sy/2-e)})).filter(o=>o.b.y+o.b.sy/2>p.y+3&&o.b.y+o.b.sy/2<p.y+p.sy-3).sort((a,b)=>a.q-b.q);
        const x0=D.lift?p.x+p.sx/2:open+(far?25:-25),h=L.find(o=>o.b.x<x0-15&&o.b.x+o.b.sx>x0+15);if(h){host=h.b;x=x0;y=host.y+host.sy/2}}}
    const ad=G.tipM==='adapter'||!host;if(ad)HW(`Адаптер накладной для TIP-ON (${long?'длинный':'короткий'})`,1);
    if(p.sy>1600&&host&&thickAx(host)===1)c.warn.push(`${p.name}: TIP-ON стоит у края высокой двери, проверьте на пробной двери, хватает ли толчка`);
    if(host){const v={x:x-4,y:y-4,z:ed-2,sx:8,sy:8,sz:Math.min(20,d.ft),k:'tip',nm:`TIP-ON ${long?'длинный':'короткий'}`};c.vis.push(v);c.tips.push({p,host,x,y,long,v,ad})}});
}
function mountDrill(m,G,c,add){
  c.hang.forEach(h=>{const K=h.K;for(const dx of K.dx?[0,K.dx]:[0])for(const dy of K.dy?[0,K.dy]:[0]){const w=[0,0,0];w[h.i]=h.face;w[1]=h.y-dy;w[h.j]=h.rear+h.rs*(K.back+dx);add(h.p,h.i,h.s,w,K.d,K.dep,'навес '+K.n,{chk:!K.ok})}});
  c.tips.forEach(t=>{const dep=t.long?76:50,p=t.p,H=t.host;if(!t.ad){if(thickAx(H)===0){const bad=y=>H.holes.some(h=>h.ax===0&&Math.abs(h.o[1]+H.y-y)<7+h.d/2&&H.z+h.o[2]>c.d.f0-dep-5);const s=y=>y>p.y+p.sy/2?-1:1;const sg=s(t.y);for(let n=0;n<12&&bad(t.y);n++)t.y+=sg*12;t.v.y=t.y-4}
      add(H,2,1,[t.x,t.y,c.d.f0],10,dep,'TIP-ON, торец')}
    add(p,2,-1,[Math.max(p.x+12,Math.min(p.x+p.sx-12,t.x)),t.y,p.z],3,2,'ответная пластина TIP-ON')});
}

// ---------- варочные поверхности и вытяжки ----------
const HOB0={id:'own',b:'',m:'Своя модель',t:'ind',w:590,d:520,h:50,cw:560,cd:490,n:4,s:'g',src:0},HOOD0={id:'own',b:'',m:'Своя модель',t:'dom',w:600,h:650,h2:1000,d:500,c:'x',src:0};
const apMerge=(L,O,q)=>{const b=q.id==='own'?O:L.find(x=>x.id===q.id)||O,o=Object.assign({},b);for(const k in q)if(k!=='id'&&q[k]!==null&&q[k]!==undefined&&q[k]!=='')o[k]=typeof b[k]==='number'?+q[k]:q[k];return o};
const hobOf=q=>{const o=apMerge(HOBS,HOB0,q);if(has1(q.cw))o.cw2=0;if(has1(q.cd))o.cd2=0;if(q.id==='own'&&q.t==='gas'&&!q.n)o.n=o.w>700?5:4;return o},hoodOf=q=>{const o=apMerge(HOODS,HOOD0,q);if(q.id==='own'&&!q.h2&&!'dom slant'.includes(o.t))o.h2=0;return o};
const apName=o=>(o.b?o.b+' ':'')+o.m;
const rng2=(a,b)=>b&&b>a?`${a}–${b}`:''+a;
const cutTx=o=>o.cw?`${rng2(o.cw,o.cw2)}×${rng2(o.cd,o.cd2)}`:'по карте прибора';
const hobHost=m=>m.lvl==='low'&&(m.kind==='gap'||m.kind==='cab'&&!m.corner&&!m.rd&&!m.bar&&!m.wr&&!m.free2&&!m.hang),hoodHost=m=>m.lvl==='up'&&(m.kind==='gap'||m.kind==='cab'&&!m.corner&&!m.rd&&!m.wr);
const HOB_CTR={1:[[0,0,95]],2:[[0,-.25,80],[0,.25,100]],3:[[-.2,-.25,75],[-.2,.25,95],[.22,0,75]],4:[[-.25,-.24,90],[-.25,.24,100],[.25,-.24,72],[.25,.24,105]],5:[[-.32,-.24,85],[-.32,.24,95],[.32,-.24,72],[.32,.24,90],[0,0,130]]};
function hobZones(o){if(o.row)return[-.375,-.125,.125,.375].map((x,i)=>[x*o.w,0,i%2?78:95]);const k=o.t==='vent'?.33:0;return(HOB_CTR[o.n]||HOB_CTR[4]).map(z=>[(k?Math.sign(z[0])*k:z[0])*o.w,z[1]*o.d*(o.t==='gas'?.86:1)-(o.t==='gas'?o.d*.06:0),Math.min(z[2],o.w*.42)*(o.t==='gas'?.62:1)])}
// местоположение варочной в шкафу: ось, вырез, прибор
function hobPos(m,G,W){const q=m.hob,o=hobOf(q),D=WTDP.get(m)||+G.wtD,cd=o.cd||Math.max(100,o.d-30),rear=o.t==='gas'?60:0;let fr=has1(q.fr)?+q.fr:Math.min(60,(D-cd)/2);if(!has1(q.fr)&&D-fr-cd<rear)fr=D-cd-rear;fr=r1(fr);
  const z1=r1(D-fr),z0=r1(z1-cd),cx=r1(W/2+(+q.x||0));return{o,cx,fr,z0,z1,cd,cw:o.cw,gz:r1((z0+z1)/2-o.d/2),r:has1(q.r)?+q.r:5}}
function applHob(m,G,c,h){const d=c.d,W=d.W,p=hobPos(m,G,W),o=p.o,yT=r1(h.legs+h.lowH+h.wt-d.y0),H=o.h||55,V=(x,y,z,sx,sy,sz,k,q)=>c.vis.push(Object.assign({x,y,z,sx,sy,sz,k,ap:'hob'},q)),x0=p.cx-o.w/2;
  c.hob=p;p.yT=yT;const w=s=>c.warn.push('Варочная: '+s);
  V(x0,yT,p.gz,o.w,6,o.d,o.s==='x'?'inox':'hobg');if(p.cw)V(p.cx-p.cw/2+8,yT-H+6,p.z0+8,p.cw-16,H-6,p.cd-16,'steel');
  const Z=hobZones(o);
  Z.forEach(z=>{const X=p.cx+z[0],zc=p.gz+o.d/2+z[1],R=z[2];
    if(o.t!=='gas'){V(X-R,yT+6,zc-R,2*R,1,2*R,'zone',{g:'ring'});return}
    V(X-R,yT+6,zc-R,2*R,9,2*R,'steel',{g:'cyl'});V(X-R*.72,yT+15,zc-R*.72,R*1.44,9,R*1.44,'iron',{g:'cyl'});
    const a=Math.max(95,R*1.45),y=yT+32;[0,1].forEach(i=>{V(i?X-6:X-a,y,i?zc-a:zc-6,i?12:2*a,10,i?2*a:12,'iron')});V(X-a,yT+6,zc-6,12,28,12,'iron');V(X+a-12,yT+6,zc-6,12,28,12,'iron')});
  if(o.t==='gas')for(let i=0;i<Z.length;i++)V(p.cx+(i-(Z.length-1)/2)*Math.min(62,o.w/7)-19,yT+6,p.gz+o.d-52,38,20,38,'iron',{g:'cyl'});
  else{V(p.cx-Math.min(130,o.w*.28),yT+6,p.gz+o.d-34,Math.min(260,o.w*.56),1,9,'zone');if(o.t==='vent')V(p.cx-o.w*.075,yT+6,p.gz+45,o.w*.15,3,o.d-130,'steel')}
  c.hw.push({n:`Варочная поверхность: ${HOBT[o.t].toLowerCase()}, ${apName(o)}`,q:1,note:`вырез ${cutTx(o)}`});
  if(!G.wtOn||!(h.wt>0))w('столешница выключена, вырез показать негде');
  if(!p.cw){w('размера выреза в списке нет. Впишите его из карты прибора');return}
  const dep=r1(H-h.wt);
  if(o.mt&&h.wt<o.mt)w(`по карте столешница нужна не тоньше ${o.mt} мм, а у вас ${h.wt}`);
  if(p.fr<30||p.z0<20)w(`вырез слишком близко к краю: спереди ${p.fr} мм, сзади ${p.z0} мм`);
  if(o.t==='gas'&&p.z0<50)w(`от выреза до стены ${p.z0} мм, для газовой лучше от 60 мм`);
  if(m.kind!=='cab')return;
  const a=p.cx-p.cw/2,b=p.cx+p.cw/2,yb=yT-H,hit=q=>q.x<b&&q.x+q.sx>a&&q.z<p.z1&&q.z+q.sz>p.z0&&q.y+q.sy>yb+.5;
  if(m.dw){w('стоит над посудомойкой. Можно не с каждой моделью, проверьте в карте прибора');return}
  if(dep>0){
    if(a<d.t-.5||b>W-d.t+.5)w(`вырез ${p.cw} мм шире места между боковинами (${r1(W-2*d.t)} мм). Боковины придётся подрезать сверху на ${Math.ceil(dep)} мм или взять шкаф шире`);
    if(c.parts.some(q=>/^mid/.test(q.key)&&hit(q)))w('под вырез попадает перегородка шкафа');
    if(c.parts.some(q=>/^(tp|top)/.test(q.key)&&hit(q)))w(m.oven?`верхние планки мешают прибору, их нужно подрезать под вырез`:'верхние планки корпуса мешают прибору. В разделе «Корпус» поставьте верх «только сзади»');
    if(c.parts.concat(c.vis.filter(v=>v.grp&&v.k==='metal')).some(q=>/^w|^in/.test(q.grp||'')&&!/^front/.test(q.key||'')&&hit(q)))w(`верхний ящик упирается в прибор (он ниже столешницы на ${Math.ceil(dep)} мм). Возьмите низкую боковину ящика или глухую панель сверху`)}}
function applHood(m,G,c,h){const d=c.d,W=d.W,q=m.hd,o=hoodOf(q),V=(x,y,z,sx,sy,sz,k,e)=>c.vis.push(Object.assign({x,y,z,sx,sy,sz,k,ap:'hd'},e)),C={x:'inox',b:'blk',w:'white2'}[o.c]||'inox',w=s=>c.warn.push('Вытяжка: '+s),cx=r1(W/2+(+q.x||0));
  const wtY=h.legs+h.lowH+h.wt,P={o,cx};c.hood=P;const cab=m.kind==='cab';
  if(cab){const lip=o.t==='tele'?(o.nh?o.h-o.nh:35):6,bw=o.nw||Math.min(o.w,W-2*d.t),bh=o.nh||o.h-(o.t==='tele'?35:0),z1=d.f0-4,z0=Math.max(d.bt,z1-(o.nd||o.d));
    V(cx-bw/2,0,z0,bw,bh,z1-z0,'steel');V(cx-o.w/2,-lip,o.t==='tele'?z0:z0-4,o.w,lip,(o.t==='tele'?d.front:z1+4)-z0,C);if(o.t==='tele')V(cx-o.w/2,-lip,d.front-1,o.w,lip,4,C==='inox'?'steel':C);
    P.y=r1(d.y0-lip);P.z0=z0;P.z1=d.front;
    const bot=c.parts.find(p=>p.key==='bottom');if(bot)bot.note=o.kw?`вырез ${o.kw}×${o.kd} под вытяжку`:'вырез под вытяжку, размер по её карте';
    if((o.nw||o.w)>W-2*d.t+.5&&(o.nw||o.t!=='tele'))w(`${o.nw||o.w} мм не входит между боковинами (${r1(W-2*d.t)} мм), нужен шкаф шире`);
    else if(o.w>W+.5)w(`шире шкафа: ${o.w} мм, а шкаф ${r1(W)} мм`);
    if(bh>d.H-d.t)w(`выше места в шкафу: нужно ${bh} мм`);
    if((o.nd||o.d)>d.dc+.5)w(`глубина прибора ${o.nd||o.d} мм, а корпуса ${d.dc} мм`);
    const sh=c.parts.filter(p=>/^(sh|fsh|bottom_)/.test(p.key)&&p.y<bh&&p.y>d.t).length;if(sh)w(`полка шкафа попадает на прибор, поднимите её выше ${Math.ceil(bh)} мм или уберите`)}
  else{const ds=has1(q.y)?+q.y:Math.max(650,o.mG||0),yb=wtY+ds,y=r1(yb-d.y0),top=r1(G.roomH-yb),isl=o.t==='isl'||o.t==='islt',cz=isl?Math.max(o.d/2,G.wtD/2):o.d/2,X=cx-o.w/2;let H=o.h||top;if(o.h2)H=Math.max(o.h,Math.min(o.h2,top));P.y=r1(yb);P.H=r1(H);P.ds=ds;P.z0=cz-o.d/2;P.z1=cz+o.d/2;
    if(H>top+.5)w(`не помещается по высоте: нужно ${r1(H)} мм, а до потолка ${top} мм`);else if(o.h2&&o.h2<top-1)w(`до потолка не достаёт ${r1(top-o.h2)} мм, нужен удлинитель кожуха`);
    const chim=(yy,cw,cd,z)=>{if(H-yy>5)V(cx-cw/2,y+yy,z,cw,H-yy,cd,C)};
    if(o.t==='tube'||o.t==='isl'){if(!isl&&o.d>o.w+5)V(cx-o.w*.3,y+H*.35,0,o.w*.6,H*.4,o.d-o.w*.6,C);V(X,y,cz+(isl?0:o.d/2-o.w/2)-o.w/2,o.w,H,o.w,C,{g:'cyl'});V(X+12,y-3,cz+(isl?0:o.d/2-o.w/2)-o.w/2+12,o.w-24,3,o.w-24,'steel',{g:'cyl'})}
    else if(o.t==='slant'){const hs=Math.min(H,o.h2?420:Math.max(260,H*.55)),k=Math.min(o.d*.62,hs*.75);V(X,y,0,o.w,hs,o.d,C,{g:'side',pts:[[0,0],[k*.55,0],[o.d,hs-28],[o.d-22,hs],[0,hs]]});chim(hs,Math.min(320,o.w*.55),Math.min(260,o.d*.6),0)}
    else{const f=o.h2||!o.h?60:Math.min(60,H);V(X,y,P.z0,o.w,f,o.d,C);V(X+o.w*.1,y-3,P.z0+o.d*.15,o.w*.8,3,o.d*.6,'steel');if(!o.h2&&o.h&&o.h<=250){V(cx-o.w*.35,y+f,P.z0,o.w*.7,H-f,o.d*.6,C)}else chim(f,Math.min(o.t==='islt'?340:300,o.w*.5),Math.min(270,o.d*.55),isl?cz-Math.min(270,o.d*.55)/2:0)}
    if(isl&&H<top-5)[[-.3,-.3],[.3,-.3],[-.3,.3],[.3,.3]].forEach(s=>V(cx+s[0]*o.w-2,y+H,cz+s[1]*Math.min(o.d,o.w)-2,4,top-H,4,'rod'));
    if(o.w>W+.5)w(`шире свободного места: ${o.w} мм, а место ${r1(W)} мм`)}
  c.hw.push({n:`Вытяжка: ${HOODT[o.t].toLowerCase()}, ${apName(o)}`,q:1,note:o.du?`труба Ø${o.du}`:''})}
// ---------- мойка ----------
const SK0={id:'own',b:'',m:'Условная мойка',t:'one',w:560,d:500,cw:540,cd:480,mc:600,c:'x',h:190,src:0,dr:0,ce:0,bw:0,bd:0,nb:0};
const skHost=m=>m.lvl==='low'&&m.kind==='cab'&&(!m.corner||m.corner==='blind')&&!m.rd&&!m.bar&&!m.wr&&!m.free2&&!m.hang&&!m.dw&&!m.oven;
function skOf(q,m){const o=apMerge(SINKS,SK0,q);if(q.id==='own'&&m){const v=m.corner==='blind'?Math.max(300,m.W-600):m.W;o.gen=!has1(q.w);if(!has1(q.w)){const t=o.t,two=t==='two',wg=t==='wing'||t==='half';o.w=t==='und'?Math.min(530,v-60):wg?(v<560?780:980):two?Math.max(560,Math.min(860,v-20)):v>=800&&t==='one'?760:Math.min(560,Math.max(300,v-40));if(t==='und'){o.d=has1(q.d)?+q.d:460;o.h=200}o.dr=wg?1:0}if(o.t==='und'){if(!has1(q.cw))o.cw=o.w-30;if(!has1(q.cd))o.cd=o.d-60}else{if(!has1(q.cw))o.cw=o.w-20;if(!has1(q.cd))o.cd=o.d-20}if(q.t==='wing'||q.t==='half'&&o.w>700)o.dr=1;o.mc=0;o.ce=0}
  if(has1(q.cw)||has1(q.cd))o.ce=0;return o}
const skNb=o=>o.nb||(o.t==='two'?2:o.t==='half'?1.5:1);
// чаши внутри мойки, крыло справа (L — слева)
function skBowls(o,side){const u=o.t==='und',s=u?15:35,f=u?15:35,bd=o.bd||Math.min(430,o.d-(u?60:100)),z=u?(o.d-bd)/2:o.d-f-bd,nb=skNb(o),inn=o.w-2*s,mc=o.mc||600;let B;const main=o.bw||(mc<=400?300:mc<=450?345:mc<=500?400:480);
  if(nb===1)B=[[s,o.dr?Math.min(main,inn-120):o.bw?Math.min(o.bw,inn+30):inn]];else if(nb===1.5){const sm=o.dr?160:Math.round((inn-25)*.31),mn=o.dr?Math.min(340,inn-sm-150):inn-25-sm;B=[[s,mn],[s+mn+25,sm]]}else{const w=o.dr?Math.min(345,(inn-150)/2):(inn-25)/2;B=[[s,w],[s+w+25,w]]}
  if(nb===1&&!o.dr&&o.bw)B[0][0]=(o.w-B[0][1])/2;return B.map(([x,w])=>({x:r1(side==='L'?o.w-x-w:x),z:r1(z),w:r1(w),d:r1(bd)})).sort((a,b)=>a.x-b.x)}
function applSink(m,G,c,h){const d=c.d,W=d.W,q=m.sk,o=skOf(q,m),D=WTDP.get(m)||+G.wtD,u=o.t==='und',side=q.side||SKSIDE.get(m)||'R',B=skBowls(o,side),yT=r1(h.legs+h.lowH+h.wt-d.y0),a0=Math.min(...B.map(b=>b.x)),a1=Math.max(...B.map(b=>b.x+b.w)),mid=m.corner==='blind'?(m.side==='R'?(W-Math.max(d.f0,D))/2:(W+Math.max(d.f0,D))/2):W/2,w=s=>c.warn.push('Мойка: '+s);
  const x0=r1(mid-(a0+a1)/2+(+q.x||0)),fr=r1(has1(q.fr)?+q.fr:u?Math.max(50,Math.min(75,D-o.cd-80)):Math.max(35,(D-o.cd)/2)),z1=r1(D-fr),z0=r1(z1-o.cd),gz=r1((z0+z1)/2-o.d/2),cx=r1(x0+o.w/2),V=(x,y,z,sx,sy,sz,k,e)=>{if(sx>1&&sz>1)c.vis.push(Object.assign({x:r1(x),y:r1(y),z:r1(z),sx:r1(sx),sy:r1(sy),sz:r1(sz),k,ap:'sk'},e))};
  const K={x:'inox',b:'skb',g:'skg',w:'white2',e:'ske'}[o.c]||'inox',dep=o.h||190,top=u?yT-h.wt:yT+5,p=c.sink={k:'sk',o,cx,fr,z0,z1,cd:o.cd,cw:o.cw,gz,side,B,x0,r:has1(q.r)?+q.r:u?10:15,tap:null};
  if(!u){const bz=B[0].z,be=bz+B[0].d;V(x0,yT,gz,o.w,5,bz,K);V(x0,yT,gz+be,o.w,5,o.d-be,K);let x=0;B.concat([{x:o.w,w:0}]).forEach(b=>{const cw=b.x-x;V(x0+x,yT,gz+bz,cw,5,B[0].d,K);if(cw>150)for(let i=1;i<7;i++)V(x0+x+30,yT+5,gz+bz+B[0].d*i/7-4,cw-60,2,8,o.c==='x'?'steel':K);x=b.x+b.w})}
  B.forEach((b,i)=>{const h0=b.w<200?Math.min(dep,140):dep,X=x0+b.x,Z=gz+b.z,y=top-h0,t=6;V(X-t,y,Z-t,b.w+2*t,t,b.d+2*t,K);V(X-t,y,Z-t,t,h0-(u?0:1),b.d+2*t,K);V(X+b.w,y,Z-t,t,h0-(u?0:1),b.d+2*t,K);V(X,y,Z-t,b.w,h0-(u?0:1),t,K);V(X,y,Z+b.d,b.w,h0-(u?0:1),t,K);V(X+b.w/2-45,y+t,Z+b.d/2-45,90,3,90,'steel',{g:'cyl'})});
  if(q.tap!==false){const mb=B.slice().sort((a,b)=>b.w-a.w)[0],tx=r1(x0+mb.x+mb.w/2),tz=r1(Math.max(32,u?z0-45:gz+B[0].z/2)),ty=u?yT:yT+5,k=o.c==='x'?'inox':o.c==='w'?'inox':'blk';p.tap={x:tx,z:tz};V(tx-24,ty,tz-24,48,8,48,k,{g:'cyl'});V(tx-12,ty,tz-12,24,300,24,k,{g:'cyl'});V(tx-9,ty+285,tz-9,18,18,210,k);V(tx-9,ty+225,tz+183,18,62,18,k);V(tx+12,ty+60,tz-6,55,10,12,k);if(u&&z0<75)w(`за подстольной мойкой до стены ${z0} мм, на кран нужно около 80`)}
  c.hw.push({n:`Мойка: ${SKT[o.t].toLowerCase()}, ${apName(o)}`,q:1,note:`${o.w}×${o.d}, вырез ${cutTx(o)}`});if(q.tap!==false)c.hw.push({n:'Смеситель кухонный, отверстие Ø35',q:1,note:''});
  if(!G.wtOn||!(h.wt>0))w('столешница выключена, вырез показать негде');
  if(o.mc&&W<o.mc-1&&m.corner!=='blind')w(`${o.me?'обычно':'по карте'} нужен шкаф от ${o.mc} мм, а у вас ${r1(W)}`);
  else if(x0+a0<d.t-1||x0+a1>W-d.t+1)w(`чаша ${r1(a1-a0)} мм не проходит между боковинами (${r1(W-2*d.t)} мм). Нужен шкаф шире, чаша меньше или подрезать боковины`);
  if(fr<30||z0<15)w(`вырез слишком близко к краю: спереди ${fr} мм, сзади ${z0} мм`);
  const yb=top-dep,hit=q=>q.x<x0+a1&&q.x+q.sx>x0+a0&&q.z<gz+B[0].z+B[0].d&&q.z+q.sz>gz+B[0].z&&q.y+q.sy>yb+.5;
  if(c.parts.some(q=>/^top/.test(q.key)&&hit(q)))w('верх шкафа сплошной и мешает чаше. В разделе «Корпус» поставьте верх из планок');
  if(c.parts.some(q=>/^mid/.test(q.key)&&hit(q)))w('под чашу попадает перегородка шкафа');
  if(c.parts.some(q=>/^w|^in/.test(q.grp||'')&&!/^front/.test(q.key||'')&&hit(q)))w('верхний ящик упирается в чашу: нужен ящик с вырезом под сифон или глухая панель')}
// ---------- холодильник ----------
const FR0={id:'own',b:'',m:'Условный холодильник',t:'two',w:595,h:1850,d:650,c:'x',src:0,ds:0,q4:0};
const frOf=q=>apMerge(FRIDGES,FR0,q),FRIN={bi:1,bi1:1,bw:1,bp:1},frKind=m=>m.fru?'u':m.kind==='gap'?'g':m.free?'f':m.fr?'i':null;
function frVis(V,x,y,z,o,w,h,d){const K={x:'inox',b:'blk',w:'white',e:'ske'}[o.c]||'inox',df=Math.min(60,d*.12),zd=z+d-df,G=4,dr=(a,b,e,f)=>V(x+a*w+(a?G/2:0),y+b*h+(b?G/2:0),zd+3,(e-a)*w-(a?G/2:0)-(e<1?G/2:0),(f-b)*h-(b?G/2:0)-(f<1?G/2:0),df-3,K),bar=(cx,cy,l,hz)=>hz?V(x+cx*w-l/2,y+cy*h-7,z+d,l,14,16,'steel'):V(x+cx*w-7,y+cy*h-l/2,z+d,14,l,16,'steel');
  V(x,y,z,w,h,d-df,o.c==='x'?'steel':K);const T=o.t;
  if(T==='sbs'){dr(0,0,.43,1);dr(.43,0,1,1);bar(.405,.55,h*.42);bar(.455,.55,h*.42);if(o.ds)V(x+w*.12,y+h*.55,z+d,w*.19,h*.17,3,'hobg')}
  else if(T==='fr'){if(o.q4){dr(0,0,.5,.42);dr(.5,0,1,.42);bar(.475,.24,h*.2);bar(.525,.24,h*.2)}else{dr(0,0,1,.2);dr(0,.2,1,.4);bar(.5,.175,w*.6,1);bar(.5,.375,w*.6,1)}const b=o.q4?.42:.4;dr(0,b,.5,1);dr(.5,b,1,1);bar(.475,.66,h*.28);bar(.525,.66,h*.28)}
  else if(T==='pair'){dr(0,0,.5,1);dr(.5,0,1,1);bar(.47,.52,h*.4);bar(.53,.52,h*.4)}
  else if(T==='one'){dr(0,0,1,1);bar(.06,.5,h*.3)}
  else{dr(0,0,1,.36);dr(0,.36,1,1);bar(.06,.26,h*.14);bar(.06,.48,h*.18)}}
function applFr(m,G,c,h){const k=frKind(m),d=c.d,W=d.W;if(!k)return;const rf=m.ref||{id:'own',t:m.fr.w>=1100?'pair':m.fr.w>=800?'sbs':'two',c:'w'},o=frOf(rf),V=(x,y,z,sx,sy,sz,kk,e)=>c.vis.push(Object.assign({x:r1(x),y:r1(y),z:r1(z),sx:r1(sx),sy:r1(sy),sz:r1(sz),k:kk,ap:'fr'},e)),w=s=>c.warn.push('Холодильник: '+s),nm=`Холодильник: ${FRT[o.t].toLowerCase()}, ${apName(o)}`;c.fridge={o,k};
  if(k==='u'||k==='i'){c.hw=c.hw.filter(q=>!/^Встраиваемый холодильник/.test(q.n));c.hw.push({n:nm,q:1,note:`ниша ${k==='i'?`${m.fr.w}×${m.fr.h}×${m.fr.d}`:`${o.w}×${o.h}×${o.d}`}${o.t==='bp'?', две рядом':''}`});if(k==='u'&&Math.abs(W-o.w)>4)w(`нужно место ${o.w} мм, а у вас ${r1(W)}`);if(k==='u'&&h.legs+h.lowH<o.h-1)w(`по высоте нужно ${o.h} мм от пола до столешницы, а у вас ${r1(h.legs+h.lowH)}`);return}
  if(k==='f'){const f=m.fr;c.vis=c.vis.filter(v=>v.lab!=='Холодильник');frVis(V,d.t+(W-2*d.t-f.w)/2,-d.legs+8,(d.bt||0)+20,o,+f.w,f.h-8,+f.d);c.hw=c.hw.filter(q=>q.n!=='Отдельный холодильник');c.hw.push({n:nm,q:1,note:`${f.w}×${f.h}×${f.d}`});if(f.w>W-2*d.t+.5)w(`шире ниши: ${f.w} мм, а между боковинами ${r1(W-2*d.t)}`);return}
  const z=30;frVis(V,(W-o.w)/2+(+m.ref.x||0),8-d.y0,z,o,o.w,o.h-8,o.d);c.fridge.y1=o.h;c.fridge.z1=z+o.d;c.hw.push({n:nm,q:1,note:`${o.w}×${o.h}×${o.d}`});if(o.w>W+.5)w(`шире места: ${o.w} мм, а место ${r1(W)} мм`);else if(W-o.w<8)w(`место впритык, оставьте по 5–10 мм с каждого бока`)}
{const _c=calc;calc=function(m,G){const c=_c(m,G);if(m.sk&&skHost(m))applSink(m,G,c,heights(G));if(m.ref||m.free&&m.fr)applFr(m,G,c,heights(G));if(m.hob&&hobHost(m))applHob(m,G,c,heights(G));if(m.hd&&hoodHost(m))applHood(m,G,c,heights(G));return c}}
// столешница: вырезы по месту, расстояние до вытяжки
{const _p=project;project=function(S){let PR=_p(S);if(PR.redo)PR=_p(S);const G=S.G,h=PR.h,add=(o,s)=>PR.warn.push((o.no?`№${o.no}: `:'')+s);
  PR.mods.filter(o=>o.m.kind==='gap').forEach(o=>o.c.warn.forEach(s=>add(o,s)));
  PR.gen.forEach(p=>{if(p.mat==='wt')p.cuts=[]});
  PR.mods.filter(o=>o.c.hob||o.c.sink).forEach(o=>[o.c.hob,o.c.sink].filter(Boolean).forEach(p=>{const sk=p.k==='sk',NM=sk?'Мойка: ':'Варочная: ',X=r1(o.X+p.cx);p.X=X;if(!p.cw||!G.wtOn||!(h.wt>0))return;
    const wt=PR.gen.find(g=>g.mat==='wt'&&!g.fil&&g.w===o.w&&g.X<X&&g.X+g.sx>X);if(!wt){const s=NM+'над этим местом нет столешницы'+(o.m.kind==='gap'?'. Поставьте галочку «Столешница проходит сверху»':'');o.c.warn.push(s);add(o,s);return}
    const x=r1(X-p.cw/2-wt.X),e=r1(wt.sx-x-p.cw);p.wt=wt;p.cut={x,z:p.z0,w:p.cw,d:p.cd,r:p.r,rd:!has1((sk?o.m.sk:o.m.hob).r),o:p.o,p,no:o.no,left:x,right:e,front:p.fr,back:p.z0,cl:r1(X-wt.X),tap:sk&&p.tap&&p.o.t==='und'?{x:r1(o.X+p.tap.x-wt.X),z:p.tap.z}:null};wt.cuts.push(p.cut);
    {const v=r1(Math.min(p.cut.cl,wt.sx-p.cut.cl)-p.o.w/2);if(v<-.5){const s=NM+`${sk?'мойка':'прибор'} выходит за край столешницы на ${-v} мм`;o.c.warn.push(s);add(o,s)}}
    if(Math.min(x,e)<(sk?15:50)){const v=Math.min(x,e),s=v<0?NM+`вырез не помещается на столешнице, не хватает ${-v} мм`:NM+`от выреза до торца столешницы ${v} мм, лучше не меньше ${sk?15:50}`;o.c.warn.push(s);add(o,s)}}));
  PR.gen.forEach(p=>{if(p.cuts){p.cuts.sort((a,b)=>a.x-b.x);p.cuts.forEach((c,i)=>{const q=p.cuts[i-1];c.ok=c.x>1&&c.x+c.w<p.sx-1&&c.z>1&&c.z+c.d<p.sz-1&&!(q&&q.x+q.w>c.x-1);if(q&&q.x+q.w>c.x-30)PR.warn.push('Столешница: два выреза (мойка, варочная) слишком близко или накладываются. Поменяйте шкафы местами или сторону крыла')});if(p.cuts.length)p.note='вырез '+p.cuts.map(c=>`${c.w}×${c.d}`).join(', ')}});
  PR.mods.filter(o=>o.c.hood).forEach(o=>{const q=o.c.hood,X=o.X+q.cx,u=q.o,hb=PR.mods.filter(z=>z.c.hob&&z.w===o.w&&Math.abs(z.c.hob.X-X)<(z.c.hob.o.w+u.w)/2).sort((a,b)=>Math.abs(a.c.hob.X-X)-Math.abs(b.c.hob.X-X))[0];
    q.gap=r1(q.y-h.legs-h.lowH-h.wt);if(!hb)return;const gas=hb.c.hob.o.t==='gas',mn=gas?u.mG||650:u.mE||500,W=s=>{o.c.warn.push('Вытяжка: '+s);add(o,'Вытяжка: '+s)};q.hob=hb;q.mn=mn;
    if(q.gap<mn-.5)W(`до ${gas?'газовой':'варочной'} ${q.gap} мм, а нужно не меньше ${mn} мм${(gas?u.mG:u.mE)?' по карте вытяжки':' (обычная норма, точную смотрите в карте вытяжки)'}`);
    const sh=r1(X-hb.c.hob.X);if(Math.abs(sh)>15)W(`стоит ${sh>0?'правее':'левее'} оси варочной на ${Math.abs(sh)} мм`)});
  // холодильник без шкафа: не упирается ли в верхние
  PR.mods.filter(o=>o.c.fridge&&o.c.fridge.k==='g').forEach(o=>{const f=o.c.fridge,X=o.X+(o.wd-f.o.w)/2;if(f.o.h+50>G.roomH)add(o,`Холодильник ${f.o.h} мм не помещается под потолок ${G.roomH}`);const u=PR.mods.find(q=>q.w===o.w&&q.lv==='up'&&q.m.kind!=='gap'&&q.X<X+f.o.w-2&&q.X+q.wd>X+2&&q.c.d.y0<f.o.h+20);if(u)add(u,`верхний шкаф мешает холодильнику высотой ${f.o.h} мм`)});
  return PR}}
// чертёж столешницы сверху: стена вверху, передний край внизу
const cutG=(D,c,X,Z,fs,lab)=>{const o=c.o,x=X+c.x,z=Z+c.z;if(c.p.k==='sk'){D.r(x,z,c.w,c.d,{f:'#fff',s0:'#d8432b',lw:1.8});const x0=X+c.cl-o.w/2,z0=Z+c.p.gz;D.r(x0,z0,o.w,o.d,{dash:1,lw:.8,s0:'#3d6f8e'});c.p.B.forEach(b=>{D.r(x0+b.x,z0+b.z,b.w,b.d,{lw:.6,s0:'#8a9095'});D.c(x0+b.x+b.w/2,z0+b.z+b.d/2,40,{lw:.4,s0:'#b9bcbe'})});if(c.tap)D.c(X+c.tap.x,Z+c.tap.z,17.5,{lw:1.4,s0:'#d8432b'});return}D.r(x,z,c.w,c.d,{f:'#fff',s0:'#d8432b',lw:1.8});D.r(X+c.cl-o.w/2,Z+c.p.gz,o.w,o.d,{dash:1,lw:.8,s0:'#3d6f8e'});hobZones(o).forEach(q=>D.c(X+c.cl+q[0],Z+c.p.gz+o.d/2+q[1],q[2],{lw:.4,s0:'#b9bcbe'}))};
const wtPoly=p=>p.poly?p.poly.map(q=>p.bar?[q[0],r1(q[1]-p.z)]:q):[[0,0],[p.sx,0],[p.sx,p.sz],[0,p.sz]],wtSg=p=>p.sg||(q=>q.map((a,i)=>['l',...a,...q[(i+1)%q.length]]))(wtPoly(p));
function drawWt(p){if(p.bar||p.fil||p.poly&&!p.cuts.length)return drawWtR(p);const D=Dr(),L=p.sx,B=p.sz,fs=Math.max(24,L/52);D.p(wtPoly(p),{f:'#efe3cd',s0:'#222',lw:1.5});wtRad(D,p,fs);D.l(-20,0,L+20,0,{lw:3});let xs=[0];p.cuts.forEach((c,i)=>{cutG(D,c,0,0,fs);D.t(c.cl,c.z+c.d/2,`вырез ${i+1}`,{fs,a:'m',b:1,c:'#b93219'});D.t(c.cl,c.z+c.d/2+fs*1.25,`${c.w}×${c.d}`,{fs,a:'m',b:1,c:'#b93219'});xs.push(c.x,r1(c.x+c.w))});xs.push(L);xs=[...new Set(xs.filter(v=>v>=0&&v<=L))].sort((a,b)=>a-b);
  if(p.cuts.length)for(let i=0;i<xs.length-1;i++)if(xs[i+1]-xs[i]>.5)dimH(D,xs[i],xs[i+1],B+fs*2,r1(xs[i+1]-xs[i]),fs*.9);dimH(D,0,L,B+fs*(p.cuts.length?4:2),r1(L),fs*.9);dimV(D,-fs*1.3,0,B,r1(B),fs*.9);D.t(L/2,-fs*.5,'стена',{fs:fs*.8,a:'m'});return D}
// радиусы и дуги на чертеже столешницы
function wtRad(D,p,fs,fl){wtSg(p).filter(s=>s[0]==='a').forEach(([,cx,cz,r,a0,a1])=>{const a=(a0+a1)/2,x=cx+r*Math.cos(a),z=cz+r*Math.sin(a),big=r>1200,l=Math.min(r,fs*4),k=big?-1:1,x2=x-Math.cos(a)*l*k,z2=z-Math.sin(a)*l*k,f=v=>fl?-v:v;if(!big)D.c(cx,cz,fs*.18,{f:'#1f5fa8',s0:'#1f5fa8'});D.l(x,f(z),x2,f(z2),{lw:.8,s0:'#1f5fa8'});D.t(x2,f(z2)+(big?fs*1.1:-fs*.25),`R${r1(r)}`,{fs:fs*.95,a:'m',b:1,c:'#1f5fa8'})})}
function drawWtR(p){const D=Dr(),q=wtPoly(p),tall=p.bar&&p.sz>p.sx*1.3,P=tall?q.map(a=>[a[1],a[0]]):q,xs=P.map(a=>a[0]),zs=P.map(a=>a[1]),L=Math.max(...xs),B=Math.max(...zs),fs=Math.max(20,Math.max(L,B)/45);D.p(P,{f:'#efe3cd',s0:'#222',lw:1.5});
  const T=tall?{...p,sg:wtSg(p).map(s=>s[0]==='l'?['l',s[2],s[1],s[4],s[3]]:['a',s[2],s[1],s[3],Math.PI/2-s[4],Math.PI/2-s[5]])}:p;wtRad(D,T,fs);if(!p.fil&&!p.bar)D.l(-20,0,L+20,0,{lw:3});
  if(p.fil){let y=B+fs*2.2;dimH(D,0,L,y,r1(L),fs);dimV(D,-fs*1.5,0,B,r1(B),fs);const d=q.slice(1);if(d.length===2)D.t((d[0][0]+d[1][0])/2+fs*2,(d[0][1]+d[1][1])/2+fs,r1(Math.hypot(d[0][0]-d[1][0],d[0][1]-d[1][1])),{fs,b:1,c:'#1f5fa8'});else{const m=d[Math.floor(d.length/2)];D.t(m[0]+fs*.6,m[1]+fs*1.2,'вогнутая дуга',{fs:fs*.9,c:'#1f5fa8'})}return D}
  const X=[...new Set([0,...wtSg(T).flatMap(s=>s[0]==='l'?[r1(s[1]),r1(s[3])]:[]),r1(L)])].sort((a,b)=>a-b).filter((v,i,A)=>!i||v-A[i-1]>1);if(X.length>2)for(let i=0;i<X.length-1;i++)dimH(D,X[i],X[i+1],B+fs*2,r1(X[i+1]-X[i]),fs*.9);dimH(D,0,L,B+fs*(X.length>2?4:2),r1(L),fs*.9);dimV(D,-fs*1.3,0,p.sm?p.sz:B,r1(p.sm?p.sz:B),fs*.9);if(p.sm)dimV(D,L+fs*2.4,0,B,r1(B),fs*.9);if(!p.bar)D.t(L/2,-fs*.5,'стена',{fs:fs*.8,a:'m'});return D}
const wtName=p=>p.bar?'Барная стойка':p.fil?'Вставка в угол':`Стена ${p.w}${p.wn?', столешница '+p.wn:''}`,wtTxt=p=>[p.rl?`Слева угол радиусом ${p.rl} мм`:'',p.rr?`Справа угол радиусом ${p.rr} мм`:'',p.sm?`Дуга спереди выступает на ${p.sm} мм`:'',p.fil?'Стык с двумя столешницами на стяжках':''].filter(Boolean);
function drawCut(p,i){const c=p.cuts[i],D=Dr(),mg=170,o=c.o,g0=c.cl-Math.max(o.w,c.w)/2,g1=c.cl+Math.max(o.w,c.w)/2,a=Math.max(0,g0-mg),b=Math.min(p.sx,g1+mg),B=p.sz,W=b-a,fs=W/30;
  if(p.poly)D.p(wtPoly(p).map(v=>[Math.max(a,Math.min(b,v[0])),v[1]]),{f:'#efe3cd',s0:'#222',lw:1});else D.r(a,0,W,B,{f:'#efe3cd',s0:'#efe3cd'});D.l(a,B,b,B,{lw:1.5});D.l(a-10,0,b+10,0,{lw:3});[[a,a<.5],[b,b>p.sx-.5]].forEach(([x,e])=>D.l(x,0,x,B,e?{lw:1.5}:{lw:.7,dash:1}));cutG(D,c,0,0,fs);
  const x=c.x,x2=r1(c.x+c.w),z=c.z,z2=r1(c.z+c.d);D.l(c.cl,z-18,c.cl,z2+18,{lw:.5,dash:1,s0:'#b93219'});
  D.t(c.cl,-fs*.6,'стена',{fs:fs*.85,a:'m'});dimH(D,x,x2,z+fs*2.1,`ширина ${rng2(c.w,o.cw2)}`,fs);dimV(D,x+fs*2.1,z,z2,`глубина ${rng2(c.d,o.cd2)}`,fs);
  D.t(x2-fs*.5,z2-fs*.6,`углы R${c.r}`,{fs:fs*.8,a:'e',c:'#b93219'});
  const y=B+fs*2.1;dimH(D,a,x,y,a<.5?c.left:`${c.left} до края`,fs*.95);dimH(D,x,c.cl,y,r1(c.cl-x),fs*.95);dimH(D,c.cl,x2,y,r1(x2-c.cl),fs*.95);dimH(D,x2,b,y,b>p.sx-.5?c.right:`${c.right} до края`,fs*.95);
  const vx=b+fs*2.2;if(z>1)dimV(D,vx,0,z,z,fs*.95);dimV(D,vx,z,z2,c.d,fs*.95);dimV(D,vx,z2,B,c.front,fs*.95);dimV(D,b+fs*4.6,0,B,B,fs*.95);
  D.t(a,B+fs*4.4,c.p.k==='sk'?'красным: вырез, синим пунктиром: край мойки':'красным: вырез, синим пунктиром: край прибора',{fs:fs*.8});return D}
const cutText=(c,p)=>[`Вырез ${rng2(c.w,c.o.cw2)}×${rng2(c.d,c.o.cd2)} мм${c.o.cw2||c.o.cd2?` (на чертеже ${c.w}×${c.d})`:''}, углы радиусом ${c.r} мм${c.rd?' (обычно так, сверьте с картой прибора)':''}, диагональ ${r1(Math.hypot(c.w,c.d))} мм`,`От левого края столешницы до выреза ${c.left} мм, до оси ${c.cl} мм, справа остаётся ${c.right} мм`,`От переднего края ${c.front} мм, от стены ${c.back} мм`,...(c.p.k==='sk'?[`Мойка ${c.o.w}×${c.o.d} мм, глубина чаши ${c.o.h} мм, чаши ${c.p.B.map(b=>r1(b.w)+'×'+r1(b.d)).join(' и ')} мм примерно`,...(c.tap?[`Отверстие под кран Ø35: ${c.tap.x} мм от левого края, ${c.tap.z} мм от стены`]:[]),...(c.o.ce?['Размер выреза примерный: на 20 мм меньше мойки. Перед пилением сверьте с картой или шаблоном мойки']:[]),...(c.o.gen?['Мойка условная, пока модель не выбрана']:[])]:[`Прибор ${c.o.w}×${c.o.d} мм${c.o.h?`, высота ${c.o.h} мм`:''}: накрывает вырез по ${r1((c.o.w-c.w)/2)} мм слева и справа, по ${r1((c.o.d-c.d)/2)} мм спереди и сзади`]),c.o.gen?'Размеры стандартные':c.o.src?`Источник: ${APSRC[c.o.src]}`:'Размеры вписаны вами'];
function wtDXF(PR){let o='0\nSECTION\n2\nENTITIES\n',oy=0;const ln=(l,a,b,c,d)=>o+=`0\nLINE\n8\n${l}\n10\n${r1(a)}\n20\n${r1(b)}\n11\n${r1(c)}\n21\n${r1(d)}\n`,arc=(l,x,y,r,a,b)=>o+=`0\nARC\n8\n${l}\n10\n${r1(x)}\n20\n${r1(y)}\n40\n${r}\n50\n${a}\n51\n${b}\n`;
  const rc=(l,x,y,w,h,r)=>{r=Math.min(r||0,w/2,h/2);ln(l,x+r,y,x+w-r,y);ln(l,x+w,y+r,x+w,y+h-r);ln(l,x+w-r,y+h,x+r,y+h);ln(l,x,y+h-r,x,y+r);if(r){arc(l,x+r,y+r,r,180,270);arc(l,x+w-r,y+r,r,270,360);arc(l,x+w-r,y+h-r,r,0,90);arc(l,x+r,y+h-r,r,90,180)}};
  PR.wts.forEach(p=>{const D8=180/Math.PI;oy+=p.sm||0;if(p.poly)wtSg(p).forEach(s=>{if(s[0]==='l')ln('WORKTOP',s[1],oy+p.sz-s[2],s[3],oy+p.sz-s[4]);else{let a=-s[4]*D8,b=-s[5]*D8;if(a>b)[a,b]=[b,a];const n=v=>r2(((v%360)+360)%360);arc('WORKTOP',s[1],oy+p.sz-s[2],r1(s[3]),n(a),n(b))}});else rc('WORKTOP',0,oy,p.sx,p.sz);(p.cuts||[]).forEach(c=>{rc('CUTOUT',c.x,oy+c.front,c.w,c.d,c.r);if(c.tap)arc('TAP',c.tap.x,oy+p.sz-c.tap.z,17.5,0,360)});o+=`0\nTEXT\n8\nTEXT\n10\n0\n20\n${r1(oy+p.sz+20)}\n40\n30\n1\nWORKTOP ${p.bar?'BAR':p.fil?'CORNER':p.w} ${p.sx}x${p.sz}x${p.sy}\n`;oy+=p.sz+300});return o+'0\nENDSEC\n0\nEOF\n'}
