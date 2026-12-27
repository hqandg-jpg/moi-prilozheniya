// Присадка: отверстия считаются по готовым деталям шкафа.
// hole: o=[x,y,z] от угла детали (мм), ax ось сверления 0/1/2, s сторона (+1/-1), d диаметр, dep глубина, thr насквозь, k назначение, chk сверить с картой
const DR0={on:true,joint:'conf',off:50,hEnd:100,plate:37,pinY:2.5,pinN:0,pinF:37,hfix:'d8',cc:160,ccD:320,hX:35,hY:50,hTop:45,handles:true,legs:true,runners:true,fr:false,sys:{}};
const NLG=['до 270','300–350','400–500','от 550'];
const XS0=[[37,197],[37,229],[37,261],[37,261,389]];
const RUN0={legra:{h:38,fx:14,fy:13},antaro:{h:33,fx:15.5,fy:14.5},merivo:{h:33.5,fx:20.5,fy:14},avan:{h:37,fx:15,fy:14},gtvmb:{h:33,fx:15.5,fy:14.5},tandem:{h:37},movento:{h:37},ball:{h:0},roll:{h:10},own:{h:37,fx:15,fy:14}};
const runOf=(G,id)=>Object.assign({h:37,xs:XS0,ok:false},RUN0[id]||{},G.dr.sys&&G.dr.sys[id]||{});
const HPAT=h=>h[0]==='s'?[52,5.5]:h[0]==='b'?[45,9.5]:[48,6];
const JN={conf:'Конфирмат',confd:'Конфирмат + шкант',mini:'Эксцентрик (минификс) + шкант',dowel:'Шкант'};
const _A=['x','y','z'],_S=['sx','sy','sz'];
const thickAx=p=>{const s=[p.sx,p.sy,p.sz];let b=0;for(let i=1;i<3;i++)if(Math.abs(s[i]-p.T)<Math.abs(s[b]-p.T)-.05||(s[i]<s[b]&&Math.abs(s[i]-p.T)<.06))b=i;return b};
function inPoly(pts,x,z,m){const t=(x,z)=>{let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};return t(x-m,z-m)&&t(x+m,z-m)&&t(x-m,z+m)&&t(x+m,z+m)}
function handlePos(p,up,y0,G){const t=G.handle,d=p.door,D=G.dr;if(p.tip||(t!=='bar'&&t!=='knob')||!d||d.down&&!d.last)return null;const kn=t==='knob';
  if(d.pull||d.lift||d.down){const cc=kn?0:[320,256,224,192,160,128,96,64,32].find(v=>v<=D.ccD&&v<=p.sx-60)||32,y=d.lift?D.hTop:p.sy-(p.sy<160?Math.min(D.hTop,p.sy/2):D.hTop),x=p.sx/2;return kn?[[x,y]]:[[x-cc/2,y],[x+cc/2,y]]}
  const W=d.hz!==undefined?p.sz:p.sx,cc=kn?0:Math.min(D.cc,p.sy-80),x=(d.hz!==undefined||d.hx)?D.hX:W-D.hX,yy=y0+p.y;
  const y=up||yy>1500?D.hY:yy+p.sy<1100?p.sy-D.hY-cc:Math.min(Math.max(D.hY,1050-yy),p.sy-D.hY-cc);return kn?[[x,y]]:[[x,y],[x,y+cc]]}

function drill(m,G,c){
  const D=G.dr,P=c.parts,f0=c.d.f0,up=m.lvl==='up';P.forEach(p=>{p.holes=[];if(/^side/.test(p.key)){const t=thickAx(p),q=[c.d.W/2,c.d.H/2,m.corner==='L'||m.corner==='diag'?100:c.d.dc/2][t];p.inn=p[_A[t]]>q?-1:1}});if(!D.on)return;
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
  const body=P.filter(p=>p.grp==='body'&&p.mat==='c'&&!/^(plank|cp)/.test(p.key)),pl=k=>/^(tp|bp)/.test(k);
  body.forEach(A=>body.forEach(B=>{if(A===B||/^sh/.test(A.key)||/^sh/.test(B.key)||pl(A.key)||pl(B.key)&&thickAx(A)===1)return;joint(A,B,D.joint)}));
  const g={};P.filter(p=>p.mat==='d').forEach(p=>(g[p.grp]=g[p.grp]||[]).push(p));Object.values(g).forEach(L=>L.forEach(A=>L.forEach(B=>{if(A!==B)joint(A,B,'conf')})));
  const panels=P.filter(p=>p.grp==='body'&&p.mat==='c'&&thickAx(p)!==1&&!pl(p.key));
  // --- полкодержатели
  P.filter(p=>/^sh/.test(p.key)).forEach(s=>[0,2].forEach(i=>[-1,1].forEach(e=>{const end=e<0?lo(s,i):hi(s,i),j=2-i;
    const q=panels.find(p=>thickAx(p)===i&&Math.abs((e<0?hi(p,i):lo(p,i))-end)<2.2&&lo(p,1)<s.y&&hi(p,1)>s.y+s.sy&&Math.min(hi(p,j),hi(s,j))-Math.max(lo(p,j),lo(s,j))>80);if(!q)return;
    const F=hi(q,j)-D.pinF,Rr=Math.max(lo(q,j),lo(s,j))+D.pinF;[F,Rr].forEach(v=>{for(let n=-D.pinN;n<=D.pinN;n++){const y=s.y-D.pinY+n*32;if(y<lo(q,1)+15||y>hi(q,1)-15)continue;add(q,i,-e,W3(i,end,1,y,j,v),5,13,n?'запас для полки':'полкодержатель')}})})));
  // --- направляющие ящиков
  if(D.runners)(c.run||[]).forEach(r=>{const R=runOf(G,r.id),xs=R.xs[r.NL<300?0:r.NL<400?1:r.NL<550?2:3]||XS0[2];r.row=r1(r.id==='ball'?r.mid+ +R.h:r.id==='roll'?r.box+ +R.h:r.y+ +R.h);
    [[r.x0,1],[r.x1,-1]].forEach(([x,s])=>{const q=panels.find(p=>thickAx(p)===0&&Math.abs((s>0?hi(p,0):lo(p,0))-x)<.6);if(!q)return;xs.filter(v=>v<r.NL-5).forEach(v=>add(q,0,s,[x,r.row,r.z-v],5,12,'направляющая',{chk:!R.ok}))});
    if(D.fr&&R.fx&&!r.inner){const f=P.find(p=>p.key==='front'+r.k);if(f)[r.x0+R.fx,r.x1-R.fx].forEach(x=>[0,32].forEach(dy=>add(f,2,-1,[x,r.row+R.fy+dy,f.z],10,12,'крепление фронта ящика',{chk:!R.ok})))}});
  // --- петли
  const hk=hingeKey(m,G),pat=HPAT(hk),hchk=!(hk==='b110'||hk==='b107');
  P.filter(p=>p.door&&!p.door.nh&&(p.door.hx!==undefined||p.door.hz!==undefined)&&!p.glass).forEach(p=>{
    const d=p.door,i=d.hz!==undefined?2:0,j=2-i,W=sz(p,i),far=i===2?d.hz>0:d.hx>0,n=hingeN(p.sy,W,p.T).n,back=i===0?-1:(m.side==='R'?1:-1);
    const edge=far?hi(p,i):lo(p,i);let q=null;
    if(p.ry===undefined)q=panels.filter(b=>thickAx(b)===i&&lo(b,1)<=p.y+60&&hi(b,1)>=p.y+p.sy-60).map(b=>({b,fa:far?edge-lo(b,i):hi(b,i)-edge})).filter(z=>z.fa>1&&z.fa<=z.b.T+3).sort((a,b)=>b.fa-a.fa)[0];
    let TB=5,cr=false;if(q){cr=q.fa<9.5;TB=r1(q.fa-(cr?1.5:11));if(TB<3||TB>7){c.warn.push(`${p.name}: накладка ${r1(q.fa)} мм, нужна другая площадка петли`);TB=Math.max(3,Math.min(7,TB))}}
    if(cr){const nm=HINGES[hk],h=c.hw.find(h=>h.n===nm);if(h){h.q-=n;if(h.q<=0)c.hw.splice(c.hw.indexOf(h),1);const n2=nm+', полунакладная';const e=c.hw.find(h=>h.n===n2);if(e)e.q+=n;else c.hw.push({n:n2,q:n,note:''})}}
    const obs=P.filter(b=>b.grp==='body'&&b.mat==='c'&&thickAx(b)===1&&/^(sh|fsh|ish)/.test(b.key)).map(b=>[b.y-6,b.y+b.sy]).concat((c.run||[]).map(r=>[r.row-3,r.row+3]));
    const e0=Math.min(+D.hEnd,p.sy*.22);for(let k=0;k<n;k++){let y=p.y+e0+(p.sy-2*e0)*k/(n-1);const dir=k<n/2?1:-1;for(let t=0;t<8;t++){const o=obs.find(o=>y+22>o[0]&&y-22<o[1]);if(!o)break;y=dir>0?o[1]+23:o[0]-23}
      y=r1(y);const cu=far?edge-TB-17.5:edge+TB+17.5,sg=far?-1:1,bf=back<0?lo(p,j):hi(p,j);
      add(p,j,back,W3(i,cu,1,y,j,bf),35,13,'чашка петли',{chk:hchk});[-1,1].forEach(v=>add(p,j,back,W3(i,cu+sg*pat[1],1,y+v*pat[0]/2,j,bf),D.hfix==='d8'?8:3,D.hfix==='d8'?13:3,'крепление петли',{chk:hchk}));
      if(q){const s=far?-1:1,x=s>0?hi(q.b,i):lo(q.b,i),fz=back<0?hi(q.b,j):lo(q.b,j);[-16,16].forEach(v=>add(q.b,i,s,W3(i,x,1,y+v,j,fz+back*D.plate),5,13,'площадка петли',{chk:hchk}))}}});
  // --- ручки, ножки
  if(D.handles)P.forEach(p=>{const h=handlePos(p,up,c.d.y0,G);if(!h)return;const i=p.door.hz!==undefined?2:0,j=2-i;h.forEach(v=>add(p,j,1,W3(i,lo(p,i)+v[0],1,p.y+v[1],j,hi(p,j)),5,p.T,'ручка',{thr:1}))});
  const bt=P.find(p=>p.key==='bottom');if(D.legs&&bt)c.vis.filter(v=>v.k==='leg').forEach(v=>add(bt,1,-1,[v.x+39,bt.y,v.z+39],3,3,'центр ножки'));
  if(c.hang)mountDrill(m,G,c,add);
  // --- сдвоенные отверстия и пересечения
  P.forEach(p=>{const t=thickAx(p),H=p.holes;for(let i=0;i<H.length;i++)for(let j=H.length-1;j>i;j--){const a=H[i],b=H[j];if(a.ax!==t||b.ax!==t)continue;const ds=Math.hypot(...[0,1,2].filter(q=>q!==t).map(q=>a.o[q]-b.o[q]));
      if(ds<.7&&a.d===b.d&&(a.s===b.s||a.thr||b.thr||a.dep+b.dep>p.T-2)){if(a.s!==b.s&&!a.thr){a.thr=1;a.dep=p.T}if(a.k!==b.k&&!a.k.includes(b.k))a.k+=' / '+b.k;a.chk=a.chk||b.chk;H.splice(j,1);continue}
      if((a.s===b.s||a.thr||b.thr||a.dep+b.dep>p.T-1)&&ds<(a.d+b.d)/2+1.5&&!(/петли/.test(a.k)&&/петли/.test(b.k))&&!/центр/.test(a.k+b.k)){const w=`${p.name}: отверстия «${a.k}» и «${b.k}» слишком близко, сдвиньте полку или ящик`;if(!c.warn.includes(w))c.warn.push(w)}}})}
const _calc0=calc;calc=function(m,G){const c=_calc0(m,G);if(m.kind==='cab'&&!m.dw)mount(m,G,c);if(m.kind!=='gap'&&G.dr)drill(m,G,c);return c};

// ---- вид детали для присадки: какая пласть, где верх и перед
function drillView(p){const T=thickAx(p),R=[0,1,2].filter(i=>i!==T),sz=[p.sx,p.sy,p.sz];let L=R[0],B=R[1];if(Math.abs(sz[L]-p.L)>.2||(Math.abs(sz[B]-p.L)<.2&&B===1))[L,B]=[B,L];
  const H=p.holes||[],bl=s=>H.filter(h=>h.ax===T&&!h.thr&&h.s===s&&h.k!=='центр ножки').length;const s=bl(1)===bl(-1)&&p.inn?p.inn:bl(1)>=bl(-1)?1:-1;
  const v=(i,k)=>{const a=[0,0,0];a[i]=k;return a},rt=v(L,L===1?-1:1),u=v(B,-1),n=[rt[1]*u[2]-rt[2]*u[1],rt[2]*u[0]-rt[0]*u[2],rt[0]*u[1]-rt[1]*u[0]];
  let flipL=L===1;if(n[T]!==s)flipL=!flipL;const l=o=>r1(flipL?sz[L]-o[L]:o[L]),b=o=>r1(o[B]);
  const NM=[['лево','право'],['низ','верх'],['зад','перед']],SD={0:['левая','правая'],1:['нижняя','верхняя'],2:['задняя','передняя']};
  return{T,L,B,s,l,b,w:sz[L],h:sz[B],left:NM[L][flipL?1:0],right:NM[L][flipL?0:1],top:NM[B][0],bot:NM[B][1],face:p.inn?(s===p.inn?'внутренняя':'наружная'):SD[T][s>0?1:0],back:p.inn?(s===p.inn?'наружная':'внутренняя'):SD[T][s>0?0:1],poly:p.poly&&p.poly.map(q=>{const o=[q[0]-p.x,0,q[1]-p.z];return[l(o),b(o)]})}}
const holeTxt=h=>`Ø${h.d}${h.thr?' насквозь':'×'+r1(h.dep)}`;
function drillLegend(p){const V=drillView(p),g={};p.holes.forEach(h=>{const sd=h.ax!==V.T?'торец':h.thr||h.s===V.s?'':'с обратной стороны';const k=`${holeTxt(h)} ${h.k}${sd&&sd!=='торец'?' ('+sd+')':''}${h.chk?' *':''}`;g[k]=(g[k]||0)+1});return Object.entries(g).map(([k,n])=>`${n} × ${k}`).concat(p.cuts?[`${p.cuts.length} × вырез ${p.cuts[0].w}×${p.cuts[0].h} под навес *`]:[])}
const KC={'навес':'#0f7f86','TIP-ON':'#b0457a','ответная':'#b0457a','конфирмат':'#1f5fa8','шкант':'#1f5fa8','болт':'#1f5fa8','эксцентрик':'#1f5fa8','полкодержатель':'#2d7d46','запас':'#2d7d46','направляющая':'#8a4bb0','чашка':'#c7381f','крепление':'#c7381f','площадка':'#c7381f','ручка':'#a06a00','центр':'#555555'};
const kcol=k=>KC[Object.keys(KC).find(x=>k.startsWith(x))]||'#222';
function drawDrill(p){const V=drillView(p),D=Dr(),W=V.w,H=V.h,fs=Math.max(9,Math.max(W,H*1.3)/36);
  if(V.poly)D.p(V.poly,{f:'#faf7f0',s0:'#222',lw:1.2});else D.r(0,0,W,H,{f:'#faf7f0',s0:'#222',lw:1.2});
  const xs=new Set(),ys=new Set();
  (p.cuts||[]).forEach(u=>{const o=(s,y)=>{const z=[0,0,0];z[u.ax]=s;z[1]=y;return z},A=o(u.a,u.y),E=o(u.a+u.w,u.y+u.h),xa=V.l(A),xb=V.l(E),ya=V.b(A),yb=V.b(E);D.r(Math.min(xa,xb),Math.min(ya,yb),Math.abs(xb-xa),Math.abs(yb-ya),{s0:'#0f7f86',lw:1.2,f:'#d5e8e9'});[xa,xb].forEach(x=>x>.5&&x<W-.5&&xs.add(x));[ya,yb].forEach(y=>y>.5&&y<H-.5&&ys.add(y))});
  p.holes.forEach(h=>{const x=V.l(h.o),y=V.b(h.o),c=kcol(h.k);
    if(h.ax===V.T){const o=!h.thr&&h.s!==V.s;const r=Math.max(h.d/2,fs*.16);D.c(x,y,r,{s0:c,f:h.thr?'#ffffff':o?'none':c,op:h.thr||o?0:.28,lw:h.thr?1.6:1,dash:o});if(h.thr){D.l(x-r*1.5,y,x+r*1.5,y,{lw:.5,s0:c});D.l(x,y-r*1.5,x,y+r*1.5,{lw:.5,s0:c})}xs.add(x);ys.add(y)}
    else{const hr=h.ax===V.L,a=h.d/2,q=Math.min(h.dep,hr?W/2:H/2);if(hr){const e=x<W/2?0:W,z=x<W/2?q:W-q;D.r(Math.min(e,z),y-a,q,h.d,{s0:c,lw:.7,dash:1});ys.add(y)}else{const e=y<H/2?0:H,z=y<H/2?q:H-q;D.r(x-a,Math.min(e,z),h.d,q,{s0:c,lw:.7,dash:1});xs.add(x)}}});
  const spread=(S,g)=>{const a=[...S].sort((p,q)=>p-q);let l=-1e9;return a.map(v=>{const q=Math.max(v,l+g);l=q;return[v,q]})};
  spread(xs,fs*1.05).forEach(([v,q])=>{D.l(v,H,v,H+fs*.5,{lw:.35,s0:'#888'});D.l(v,H+fs*.5,q,H+fs*1.3,{lw:.35,s0:'#888'});const s=String(r1(v));D.t(q+fs*.33,H+fs*1.5+s.length*fs*.29,s,{fs:fs*.92,a:'m',rot:-90})});
  spread(ys,fs*1.05).forEach(([v,q])=>{D.l(-fs*.5,v,0,v,{lw:.35,s0:'#888'});D.l(-fs*1.3,q,-fs*.5,v,{lw:.35,s0:'#888'});D.t(-fs*1.5,q+fs*.33,String(r1(v)),{fs:fs*.92,a:'e'})});
  D.t(W/2,-fs*.5,V.top,{fs,a:'m',c:'#777777'});D.t(W/2,H-fs*.4,V.bot,{fs,a:'m',c:'#777777'});D.t(fs*1.1,H/2,V.left,{fs,a:'m',rot:-90,c:'#777777'});D.t(W-fs*.4,H/2,V.right,{fs,a:'m',rot:-90,c:'#777777'});return D}
const drilled=PR=>PR.mods.filter(o=>o.no).flatMap(o=>o.c.parts.filter(p=>p.holes&&(p.holes.length||p.cuts)).map(p=>({o,p})));
function drillPDF(PR){const doc=new jspdf.jsPDF({orientation:'landscape',unit:'mm',format:'a4',compress:true});[['R','normal'],['B','bold']].forEach(([f,s])=>{doc.addFileToVFS(f+'.ttf',window['FONT_'+f]);doc.addFont(f+'.ttf','R',s)});
  let pg=0,cell=9,cur=null;const G=PR.G;const page=o=>{if(pg)doc.addPage();pg++;cell=0;cur=o.no;doc.setFont('R','bold');doc.setFontSize(14);doc.setTextColor('#222222');doc.text(`Присадка: №${o.no} ${o.m.name}`,12,13);doc.setFont('R','normal');doc.setFontSize(8);doc.text(`${G.name}. Размеры от левого и верхнего края чертежа, мм. Пунктир: торец или обратная сторона. Звёздочка *: сверить с картой производителя`,12,18);doc.text(String(pg),285,205,{align:'right'})};
  drilled(PR).forEach(({o,p})=>{if(cur!==o.no||cell>3)page(o);const x=12+(cell%2)*139,y=22+Math.floor(cell/2)*91,V=drillView(p);cell++;doc.setDrawColor('#d8d3c9');doc.setLineWidth(.15);doc.setLineDashPattern([],0);doc.rect(x,y,135,88);
    doc.setFont('R','bold');doc.setFontSize(9);doc.text(`${p.no} ${p.name}`,x+2,y+4.5);doc.setFont('R','normal');doc.setFontSize(7.5);doc.text(`${p.L}×${p.B}×${p.T}. Вид на сторону: ${V.face}`,x+2,y+8.3);
    const t=doc.splitTextToSize(drillLegend(p).join(';  '),131).slice(0,5);doc.text(t,x+2,y+12);const hh=12+t.length*3.1;pdfDraw(doc,drawDrill(p),x+2,y+hh,131,86-hh)});return doc}
function drillCSV(PR){const q=v=>{v=String(v);return /[;"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v},R=[['№','Шкаф','Деталь','Длина','Ширина','Толщина','Вид на сторону','X от левого','Y от верхнего','Диаметр','Глубина','Где','Назначение','Сверить']];
  drilled(PR).forEach(({o,p})=>{const V=drillView(p);(p.cuts||[]).forEach(u=>R.push([p.no,o.no,p.name,V.w,V.h,p.T,V.face,'','','','насквозь','верхний угол',`вырез под навес ${u.w}×${u.h}`,'да']));p.holes.forEach(h=>{const x=V.l(h.o),y=V.b(h.o),end=h.ax===V.T?(h.thr?'насквозь':h.s===V.s?V.face:V.back):'торец '+(h.ax===V.L?(x<V.w/2?V.left:V.right):(y<V.h/2?V.top:V.bot));R.push([p.no,o.no,p.name,V.w,V.h,p.T,V.face,x,y,h.d,r1(h.dep),end,h.k,h.chk?'да':''])})});return'\ufeff'+R.map(r=>r.map(q).join(';')).join('\r\n')}
function drillDXF(PR){let o='0\nSECTION\n2\nENTITIES\n',X=0,Y=0,rh=0;const ln=(l,a,b,c,d)=>o+=`0\nLINE\n8\n${l}\n10\n${r1(a)}\n20\n${r1(b)}\n11\n${r1(c)}\n21\n${r1(d)}\n`,ci=(l,x,y,r)=>o+=`0\nCIRCLE\n8\n${l}\n10\n${r1(x)}\n20\n${r1(y)}\n40\n${r}\n`,tx=(x,y,h,s)=>o+=`0\nTEXT\n8\nTEXT\n10\n${r1(x)}\n20\n${r1(y)}\n40\n${h}\n1\n${s}\n`;const nm=v=>String(r1(v)).replace('.','_');
  drilled(PR).forEach(({p})=>{const V=drillView(p);if(X+V.w>12000){X=0;Y+=rh+250;rh=0}const pt=V.poly||[[0,0],[V.w,0],[V.w,V.h],[0,V.h]];pt.forEach((a,i)=>{const b=pt[(i+1)%pt.length];ln('CUT',X+a[0],Y+V.h-a[1],X+b[0],Y+V.h-b[1])});tx(X,Y+V.h+25,24,`${p.no} ${r1(V.w)}x${r1(V.h)}x${p.T}`);
    (p.cuts||[]).forEach(u=>{const o=(s,y)=>{const z=[0,0,0];z[u.ax]=s;z[1]=y;return z},A=o(u.a,u.y),E=o(u.a+u.w,u.y+u.h),x0=X+V.l(A),x1=X+V.l(E),y0=Y+V.h-V.b(A),y1=Y+V.h-V.b(E);ln('CHECK_CUTOUT',x0,y0,x1,y0);ln('CHECK_CUTOUT',x1,y0,x1,y1);ln('CHECK_CUTOUT',x1,y1,x0,y1);ln('CHECK_CUTOUT',x0,y1,x0,y0)});
    p.holes.forEach(h=>{const x=X+V.l(h.o),y=Y+V.h-V.b(h.o),ck=h.chk?'CHECK_':'';if(h.ax===V.T)ci(ck+(h.thr?'THRU':h.s===V.s?'FACE':'BACK')+`_D${nm(h.d)}`+(h.thr?'':`_H${nm(h.dep)}`),x,y,h.d/2);else{const hr=h.ax===V.L,l=`END_D${nm(h.d)}_H${nm(h.dep)}`;if(hr){const z=x-X<V.w/2?1:-1;ln(l,x,y,x+z*h.dep,y)}else{const z=y-Y<V.h/2?1:-1;ln(l,x,y,x,y+z*h.dep)}}});X+=V.w+200;rh=Math.max(rh,V.h)});return o+'0\nENDSEC\n0\nEOF\n'}
