// Навесы Camar и толкатели Blum TIP-ON: где стоят, что сверлить, что купить.
// ok:0 — положение отверстий сверить с картой. top: от низа крышки до ряда, back: от заднего края боковины, dx/dy шаг отверстий
const CAM0={c806:{n:'Camar 806',sz:'малый',cap:100,top:18,back:14,dx:32,dy:0,d:3,dep:10,w:50,h:38,th:20,cw:24,ch:45},
 c807:{n:'Camar 807',sz:'большой',cap:240,top:25,back:15,dx:32,dy:64,d:10,dep:10.5,w:60,h:80,th:10,cw:15,ch:90}};
const camOf=(G,k)=>Object.assign({},CAM0[k],G.cam&&G.cam[k]||{});
const HGR=[['c806','Camar 806, малый: до 100 кг на пару'],['c807','Camar 807, большой: до 240 кг на пару'],['std','Другой навес, без присадки']];
const TIPN=[['off','Нет'],['auto','TIP-ON, длину подобрать по высоте двери'],['short','TIP-ON короткий 956.1004, Ø10×50'],['long','TIP-ON длинный 956A1004, Ø10×76']];
const hangOf=(m,G)=>m.kind!=='cab'||m.dw?null:m.lvl==='up'?(m.hgr||G.hgrUp):m.hang?(m.hgr||G.hgrLow):null;
const tipOf=(m,G)=>{const v=m.tip||G.tip;return v&&v!=='off'?v:(m.hd||G.handle)==='none'&&!m.tip&&v!=='off'?'auto':null};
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
