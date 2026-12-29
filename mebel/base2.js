// Названия деталей, кромка по сторонам, замер комнаты, смета, шаги сборки, сборка словами, ссылка на 3D
// ---------- названия: «Шкаф 1, левая стенка» ----------
const NMR=[[/^Боковина левая/,'левая стенка'],[/^Боковина правая/,'правая стенка'],[/^Боковина \(стена (\d)\)/,'боковая стенка $1']];
const nmBase=n=>{let s=n;for(const[r,t]of NMR)if(r.test(s)){s=s.replace(r,t);break}return s[0].toLowerCase()+s.slice(1)};
const nmCut=n=>nmBase(n).replace(/\s+\d+$/,'');
const modWord=o=>o.m.kind==='plank'||o.m.kind==='filler'?'Планка':o.m.bar?'Барная стойка':'Шкаф';
const modNm=o=>`${modWord(o)} ${o.no}`;
function nameParts(PR){
  PR.mods.forEach(o=>{const P=o.c.parts,c={},i={};P.forEach(p=>{const b=nmCut(p.name);c[b]=(c[b]||0)+1});P.forEach(p=>{const b=nmCut(p.name);i[b]=(i[b]||0)+1;p.nm=c[b]>1?`${b} ${i[b]}`:b;p.full=o.no?(o.m.kind==='cab'?`${modNm(o)}, ${p.nm}`:modNm(o)):p.nm})});
  PR.gen.forEach(p=>{if(p.name){p.nm=nmBase(p.name);p.full=p.name}});
  const by={};PR.mods.forEach(o=>o.c.parts.forEach(p=>by[p.no]=p));PR.list.forEach(q=>{const p=q.mod?by[q.no]:PR.gen.find(g=>g.no===q.no);if(p){q.nm=p.nm;q.full=p.full}})}
const pNm=p=>p.full||p.name;

// ---------- кромка: какая сторона детали где находится ----------
// оси детали: a вдоль длины L, b вдоль ширины B, t толщина. e=[L1,L2,B1,B2]
const EAX={V:[1,2,0],R:[1,2,0],S:[2,1,0],H:[0,2,1],F:[1,0,2],B:[0,1,2]};
const ENM={V:['спереди','сзади','снизу','сверху'],R:['спереди','сзади','снизу','сверху'],S:['сверху','снизу','сзади','спереди'],H:['спереди','сзади','слева','справа'],F:['справа','слева','снизу','сверху'],B:['сверху','снизу','слева','справа']};
const edNm=(p,i)=>(ENM[p.or]||ENM.F)[i];
const edOk=p=>!!(p&&p.key&&EAX[p.or]&&p.mat!=='wt'&&!p.vis&&!p.tr);
// отрезки контура для каждой стороны, в координатах детали [a,b]
function edgeSegs(p){const A=EAX[p.or];if(!A)return null;const sz=[p.sx,p.sy,p.sz],[ia,ib]=A,La=sz[ia],Lb=sz[ib];let P=null;
  if(p.poly&&p.or==='H')P=p.poly.map(q=>[q[0]-p.x,q[1]-p.z]);else if(p.fp&&(p.or==='F'||p.or==='B'))P=p.fp.map(q=>p.or==='F'?[q[1],q[0]]:[q[0],q[1]]);else if(p.fz&&p.or==='V')P=p.fz.map(q=>[q[1],q[0]]);
  if(!P)P=[[0,0],[La,0],[La,Lb],[0,Lb]];let s=0;P.forEach((q,i)=>{const r=P[(i+1)%P.length];s+=q[0]*r[1]-r[0]*q[1]});if(s<0)P=P.slice().reverse();
  const o=[[],[],[],[]];P.forEach((q,i)=>{const r=P[(i+1)%P.length],dx=r[0]-q[0],dy=r[1]-q[1],l=Math.hypot(dx,dy);if(l<.5)return;const n=[dy/l,-dx/l];const k=Math.abs(n[1])>=Math.abs(n[0])*.99?(n[1]>0?0:1):(n[0]<0?2:3);o[k].push({a:q,b:r,n})});
  return{ax:A,seg:o,T:sz[A[2]]}}
const partCls=p=>p.key.replace(/\d+/g,'#')+'|'+nmCut(p.name).replace(/ (левая|правая|левый|правый)$/,'');
// перенести кромку: src шкаф, one деталь или null, ids номера шкафов. Возвращает сколько деталей изменено
function edgeMatch(src,q,one){const P=src.c.parts.filter(edOk),r=[];q.c.parts.filter(edOk).forEach(p=>{const c=partCls(p);if(one){if(partCls(one)===c&&p!==one)r.push([p,one]);return}if(q===src)return;const f=P.find(x=>x.key===p.key&&partCls(x)===c)||P.find(x=>partCls(x)===c);if(f)r.push([p,f])});return r}

// ---------- замер комнаты ----------
const MSK={win:{n:'Окно',W:1200,H:1400,y:900},door:{n:'Дверь',W:900,H:2050,y:0},sock:{n:'Розетка',W:80,H:80,y:300,c:1},sw:{n:'Выключатель',W:80,H:80,y:1100,c:1},water:{n:'Вода и слив',W:200,H:120,y:450,d:80,c:1},gas:{n:'Газ',W:80,H:80,y:700,d:60,c:1},pipe:{n:'Труба, стояк',W:110,H:0,y:0,d:110},rad:{n:'Радиатор',W:800,H:500,y:150,d:110},vent:{n:'Вентиляция',W:150,H:150,y:2250,c:1},box:{n:'Короб, выступ',W:300,H:0,y:0,d:200}};
const msRect=(q,G)=>{const k=MSK[q.k]||MSK.sock,W=+q.W||k.W,H=+q.H||k.H||G.roomH,x=+q.x||0,y=+q.y||0;return k.c?{x0:x-W/2,x1:x+W/2,y0:y-H/2,y1:y+H/2,W,H,c:1}:{x0:x,x1:x+W,y0:y,y1:Math.min(G.roomH,y+H),W,H:Math.min(H,G.roomH-y)}};
const msNames=G=>{const c={},i={};(G.meas||[]).forEach(q=>c[q.k]=(c[q.k]||0)+1);return(G.meas||[]).map(q=>{i[q.k]=(i[q.k]||0)+1;return MSK[q.k].n+(c[q.k]>1?' '+i[q.k]:'')})};
function measCheck(PR){const G=PR.G,M=G.meas||[],nm=msNames(G);PR.cutN=[];if(!M.length)return;const h=PR.h;
  M.forEach((q,qi)=>{const wl=PR.L.res[q.w];if(!wl)return;const R=msRect(q,G),d=q.d===undefined||q.d===null?MSK[q.k].d||0:+q.d,who=`${nm[qi]}, стена ${q.w}`;
    if(R.x0<-1||R.x1>wl.L+1){PR.warn.push(`${who}: выходит за край стены, проверьте замер`)}
    const cabs=[];PR.mods.forEach(o=>{const c=o.c.d,up=o.lv==='up'||o.m.lvl==='up',y0=c.y0,y1=c.y0+c.H;let x0,x1;if(o.w===q.w){x0=o.X;x1=o.X+o.wd}else if(o.w==='A'&&o.m.corner&&o.m.corner!=='blind'&&q.w===(o.m.side==='L'?'B':'C')){const v=o.m.WB||o.m.W;x0=q.w==='B'?wl.L-v:0;x1=q.w==='B'?wl.L:v}else return;if(o.m.kind==='gap'&&!o.m.ref||o.m.bar)return;const gap=o.m.kind==='gap';cabs.push({o,x0,x1,y0:up?y0:q.k==='door'||d?0:gap?0:y0,y1:gap?(o.c.d.y0+(o.c.vis.length?Math.max(...o.c.vis.map(v=>v.y+v.sy)):c.H)):y1,up,gap,by:y0})});
    const hit=cabs.filter(c=>Math.min(c.x1,R.x1)-Math.max(c.x0,R.x0)>2&&Math.min(c.y1,R.y1)-Math.max(c.y0,R.y0)>2);
    const wt=PR.gen.filter(g=>g.mat==='wt'&&g.w===q.w&&!g.fil&&Math.min(g.X+g.sx,R.x1)-Math.max(g.X,R.x0)>2&&Math.min(g.y+g.sy,R.y1)-Math.max(g.y,R.y0)>2);
    const N=c=>c.gap?c.o.m.name:`${modWord(c.o).toLowerCase()} ${c.o.no}`;
    const spot=c=>({o:c.o,x:r1(R.x0-c.x0),y:r1(R.y0-c.by),W:r1(R.W),H:r1(R.H)});
    hit.forEach(c=>{const n=N(c),s=spot(c),cut=c.o.c.d.bk&&!c.gap&&s.y>=0&&s.y+s.H<=c.o.c.d.H&&s.x>=0&&s.x+s.W<=c.x1-c.x0;const say=t=>PR.warn.push(`${who}: ${t}`);
      if(cut&&['sock','sw','water','gas','vent'].includes(q.k))PR.cutN.push({...s,t:nm[qi],w:q.w});
      if(q.k==='sock')say(`закрывает ${n}. ${cut?'Сделайте вырез в задней стенке, размеры ниже в замере':'Перенесите розетку или сдвиньте шкаф'}`);
      else if(q.k==='sw')say(`закрывает ${n}, выключатель не достать`);
      else if(q.k==='water'){if(!c.o.m.sink)say(`попадает за ${n}, а мойки там нет`)}
      else if(q.k==='gas')say(`закрывает ${n}. К крану нужен доступ, спросите газовую службу`);
      else if(q.k==='win')say(c.up||c.o.m.lvl==='tall'||c.gap?`закрывает ${n}`:`${n} выше подоконника на ${r1(c.y1-R.y0)} мм`);
      else if(q.k==='door')say(`${n} заходит на дверной проём на ${r1(Math.min(c.x1,R.x1)-Math.max(c.x0,R.x0))} мм`);
      else if(q.k==='rad')say(`закрывает ${n}, тепло не пойдёт в комнату`);
      else if(q.k==='vent')say(`закрывает ${n}. Нужен вырез или короб`);
      else say(`мешает: ${n} не встанет к стене, выступ ${d} мм`)});
    wt.forEach(g=>{if(!hit.length||q.k==='win'||q.k==='sock')PR.warn.push(`${who}: ${q.k==='win'?`столешница выше подоконника на ${r1(g.y+g.sy-R.y0)} мм`:d?`столешнице нужен вырез ${r1(R.W)}×${d} мм у стены`:'попадает на столешницу'}`)})})}
function drawMeas(D,PR,w,fs){const G=PR.G,nm=msNames(G),Y=y=>G.roomH-y;(G.meas||[]).forEach((q,i)=>{if(q.w!==w)return;const r=msRect(q,G),c='#1f5fa8';D.r(r.x0,Y(r.y1),r.W,r.y1-r.y0,{lw:1.4,s0:c,dash:q.k!=='win'&&q.k!=='door',f:'none'});if(q.k==='win'){D.l(r.x0+r.W/2,Y(r.y1),r.x0+r.W/2,Y(r.y0),{lw:.8,s0:c})}if(q.k==='sock'||q.k==='sw')D.c(r.x0+r.W/2,Y((r.y0+r.y1)/2),r.W*.32,{lw:1,s0:c});const small=r.W<fs*4;D.t(r.x0+r.W/2,small?Y(r.y1)-fs*.25:Y(r.y1)+fs*.9,nm[i],{fs:fs*.62,a:'m',c})})}
const _elevMs=drawElev;drawElev=function(PR,w){const D=_elevMs(PR,w);drawMeas(D,PR,w,Math.max(42,PR.L.res[w].L/62));return D};

const _projNm=project;project=function(S){const PR=_projNm(S);nameParts(PR);PR.warn=PR.warn.map(w=>w.replace(/Боковина левая/g,'Левая стенка').replace(/Боковина правая/g,'Правая стенка'));measCheck(PR);return PR};

// ---------- смета ----------
const EST0=()=>({cur:'zł',lang:'ru',mode:'sheet',waste:15,brd:{},brdD:{},edg:{},edgD:'',hw:{},wt:'',cut:'',edgW:'',drill:'',cab:'',asm:'',inst:'',deliv:'',extra:'',extraN:'',mark:30,vat:0,skipAp:true,co:'',phone:'',mail:'',client:'',addr:'',valid:14,days:'',note:'',items:false});
const isAp=n=>/^(Встраиваем|Холодильник|Мойка|Смеситель|Варочн|Вытяжк|Духов|Микроволн|СВЧ|Посудомо|Side|Многодверн|Двойной хол|Морозил)/i.test(n);
const estN=v=>{v=parseFloat(String(v===undefined||v===null?'':v).replace(/\s/g,'').replace(',','.'));return isFinite(v)?v:0};
const brdType=n=>n.dc.hdf||n.T<=6?'hdf':'t'+n.T;
const hwKey=h=>h.n.replace(/ \d+ мм$/,'')+(h.note&&h.note!=='м'&&!/^(\d|ширина|внутр|створ|длина|фактор|под высоту|под корпус)/.test(h.note)&&!/комплект/.test(h.note)?' | '+h.note:'');
function estimate(PR,NS,E){const L=[],miss=[],add=(g,n,q,u,p,o={})=>{const has=!(p===''||p===undefined||p===null);if(!has&&!o.opt)miss.push(n);L.push({g,n,q:Math.round(q*100)/100,u,p:estN(p),s:Math.round(q*estN(p)*100)/100,has,...o})};
  NS.forEach(n=>{const k=n.code+'|'+n.T,nm=`${n.dc.brand} ${n.code} ${n.dc.name}, ${n.T} мм`,m2=n.area*(1+estN(E.waste)/100),p=E.brd[k]!==undefined&&E.brd[k]!==''?E.brd[k]:E.brdD[brdType(n)];E.mode==='m2'?add('mat',nm,m2,'м²',p,{k}):add('mat',nm,n.sheets.length,'лист',p,{k})});
  edgeSum(PR).forEach(e=>{const k=e.code+'|'+e.T;add('mat',`Кромка ${e.dc.brand} ${e.code}, под ${e.T} мм`,e.m*1.05,'м',E.edg[k]!==undefined&&E.edg[k]!==''?E.edg[k]:E.edgD,{k})});
  const wm=PR.gen.filter(g=>g.mat==='wt').reduce((s,g)=>s+g.L,0)/1000+PR.wts.filter(p=>p.bar).reduce((s,p)=>s+Math.max(p.sx,p.sz),0)/1000;if(wm)add('mat','Столешница',wm,'м',E.wt);
  const g={};PR.hw.forEach(h=>{const k=hwKey(h);if(E.skipAp&&isAp(h.n))return;g[k]=g[k]||{q:0,m:h.note==='м'};g[k].q+=h.q});Object.entries(g).forEach(([k,v])=>add('hw',k.replace(' | ',', '),v.q,v.m?'м':'шт',E.hw[k],{k}));
  const cab=PR.mods.filter(o=>o.no&&o.m.kind==='cab').length,m2=NS.reduce((s,n)=>s+n.area,0),em=edgeSum(PR).reduce((s,e)=>s+e.m,0);let ho=0;PR.mods.forEach(o=>o.c.parts.forEach(p=>{if(!p.buy)ho+=(p.holes||[]).length}));
  const W=(n,q,u,p)=>add('work',n,q,u,p,{opt:1});W('Распил плит',m2,'м²',E.cut);W('Кромление',em,'м',E.edgW);W('Присадка, отверстия',ho,'шт',E.drill);W('Сборка, за шкаф',cab,'шкаф',E.cab);W('Монтаж у клиента',1,'раз',E.inst);W('Доставка',1,'раз',E.deliv);W(E.extraN||'Прочее',1,'раз',E.extra);
  const sum=k=>Math.round(L.filter(x=>x.g===k).reduce((s,x)=>s+x.s,0)*100)/100,mat=sum('mat'),hw=sum('hw'),work=sum('work'),cost=mat+hw+work,net=cost*(1+estN(E.mark)/100),vat=net*estN(E.vat)/100;
  return{L,miss,mat,hw,work,cost,net,vat,total:net+vat,gain:net-cost}}
const money=(v,c)=>{const s=(Math.round(v*100)/100).toFixed(2).split('.');return s[0].replace(/\B(?=(\d{3})+$)/g,'\u00a0')+(s[1]==='00'?'':','+s[1])+'\u00a0'+c};

// ---------- сборка по шагам ----------
const ACL=[['bottom',/^(bottom|side)/],['mid',/^(mid|fsh|bpl|bp\d)/],['top',/^(top|tpf|tpb|bpu|bpd|hk)/],['back',/^back/],['shelf',/^(sh|shelf|shr)/],['drawer',/^(db|dr|dl|dq|df|if|ish)/],['front',/^(front|cp|glass)/],['rest',/./]];
const asmCls=p=>(/^ww?\d|^in|^w\d/.test(p.grp||'')&&/^front/.test(p.key)?'dfront':(ACL.find(a=>a[1].test(p.key))||['rest'])[0]);
const JTX={conf:'конфирматами 7×50: сначала наживите все, потом затяните',confd:'шкантами и конфирматами: шканты на клей, потом конфирматы',mini:'шкантами и эксцентриками: вставьте болты и шканты, соедините, поверните эксцентрики',dowel:'шкантами на клей, стяните струбцинами'};
function asmSteps(o,G){const P=o.c.parts,by={},d=o.c.d,W=o.wd,st=[],up=o.m.lvl==='up',J=JTX[G.dr&&G.dr.joint]||JTX.conf,H=o.c.hw,hn=r=>H.filter(h=>r.test(h.n)),qt=L=>L.map(h=>`${h.n}: ${h.q}${h.note==='м'?' м':' шт'}`);
  P.forEach(p=>{const c=asmCls(p);(by[c]=by[c]||[]).push(p)});const cy=d.H/2,cx=W/2,cz=d.front/2,K=Math.max(130,Math.min(340,Math.max(W,d.H)*.26));
  const off=p=>{const x=p.x+p.sx/2,y=p.y+p.sy/2,k=p.key;if(/^side/.test(k))return x<cx?[-K,0,0]:[K,0,0];if(/^(mid)/.test(k))return[0,K*.9,0];if(k==='bottom')return[0,-K*.8,0];if(/^(top|tp|bpu)/.test(k))return[0,K*.8,/^tpf/.test(k)?K*.25:0];if(/^bpd/.test(k))return[0,K*.35,0];if(/^back/.test(k))return[0,0,-K*1.6];if(/^hk/.test(k))return[0,0,K];if(/^(fsh|sh|shelf|shr|ish|bpl|bp)/.test(k))return[0,0,K*1.5];if(/^(db|dr|dl|dq|df|if)/.test(k)||/^front/.test(k)||/^cp/.test(k))return[0,0,K*(/^front|^cp/.test(k)?1.9:1.4)];return[0,-K*.6,K*.6]};
  const add=(t,L,tx)=>{if(!L||!L.length)return;st.push({t,parts:L,tx:tx.filter(Boolean),off})};
  const legs=o.c.vis.filter(v=>v.k==='leg').length,run=P.filter(p=>/^(side|mid)/.test(p.key)&&(p.gh||[]).some(g=>g.t==='run')),hin=hn(/CLIP|петл|Sensys|hinge/i),pre=[];
  if(run.length)pre.push(`Прикрутите направляющие ящиков: ${run.map(p=>p.nm).join(', ')}. Места видно в «Присадке»`);if(hin.length)pre.push('Прикрутите к боковинам ответные планки петель');if(P.some(p=>(p.gh||[]).some(g=>g.t==='lift')))pre.push('Прикрутите к боковинам подъёмники');if(o.c.hang&&o.c.hang.length)pre.push('Прикрутите навесы к боковинам');if(legs)pre.push(`Прикрутите крепления ножек к дну: ${legs} шт`);
  st.push({t:'Подготовка: разложите и проверьте детали',parts:[],all:1,tx:[`Деталей ${P.length}. Номера и названия совпадают с бирками`,...pre,'Сторона с кромкой смотрит наружу'],off});
  const body=by.bottom||[],bn=body.find(p=>p.key==='bottom');
  add(bn?'Дно и боковые стенки':'Боковые стенки',body,[bn?(up||o.m.asm==='up'||o.m.wr?`Дно встаёт между стенками. Соедините ${J}`:`Стенки стоят на дне. Соедините снизу через дно ${J}`):`Поставьте стенки. Детали соединяйте ${J}`,'Лицевая кромка всех деталей с одной стороны']);
  add('Перегородки и несущие полки',by.mid,['Поставьте по отверстиям и закрепите так же, как корпус']);
  add('Верх',by.top,[`Соедините ${J}`,o.m.hob?'Под варочную панель проверьте, что планки не мешают':'']);
  add('Задняя стенка',by.back,['Измерьте две диагонали корпуса: они должны быть одинаковые','Прикрутите или прибейте заднюю стенку, шаг 150 мм']);
  if(legs||o.c.hang&&o.c.hang.length)st.push({t:legs?'Ножки':'Готовим к навеске',parts:[],vis:legs?'leg':'hang',tx:legs?[`Вставьте ${legs} ножек и поставьте шкаф`,`Высота ножек ${r1(d.legs||PR0L(G))} мм, выровняйте по уровню`]:['Прикрутите шину к стене по уровню','Повесьте шкаф на навесы и подтяните их винтами'],off});
  add('Полки',by.shelf,['Вставьте полкодержатели и положите полки']);
  add('Ящики',by.drawer,['Соберите короба: дно, задняя стенка, боковины системы',...qt(hn(/LEGRABOX|TANDEM|MERIVO|AvanTech|InnoTech|ArciTech|Modern|ящик/i)).slice(0,3),'Вставьте ящики в направляющие до щелчка']);
  add('Фасады ящиков',by.dfront,['Прикрутите к ящикам, выровняйте зазоры']);
  add('Фасады и двери',by.front,[hin.length?`Петли: ${hin.reduce((s,h)=>s+h.q,0)} шт. Навесьте двери и отрегулируйте зазоры`:'Закрепите фасады и отрегулируйте зазоры',hn(/^Ручка/).length?`Ручки: ${hn(/^Ручка/).reduce((s,h)=>s+h.q,0)} шт`:'']);
  add('Остальное',by.rest,['Поставьте по месту']);
  if(P.length<2)return[{t:'Поставьте на место',parts:P,tx:[`Размер ${P[0]?`${P[0].L}×${P[0].B}×${P[0].T}`:''} мм`],off}];return st}
const PR0L=G=>G.legs;
function siteSteps(PR){const M=PR.mods.filter(o=>o.no&&o.m.kind==='cab'),low=M.filter(o=>o.m.lvl!=='up'),up=M.filter(o=>o.m.lvl==='up'),N=L=>L.map(o=>o.no).join(', '),h=PR.h,s=[];const cr=low.filter(o=>o.m.corner);
  if(low.length)s.push(`Поставьте нижние шкафы и пеналы: ${N(low)}.${cr.length?` Начните с углового: ${N(cr)}.`:''} Выровняйте ножками по уровню.`,'Стяните соседние шкафы между собой межсекционными стяжками.');
  if(up.length)s.push(`Отметьте на стене низ верхних шкафов: ${r1(h.upY)} мм от пола. Закрепите шину и повесьте шкафы: ${N(up)}.`);
  const f=PR.gen.filter(g=>/^fill/.test(g.key));if(f.length)s.push(`Поставьте планки у стен: ${f.map(g=>g.no).join(', ')}.`);
  const w=PR.gen.filter(g=>g.mat==='wt');if(w.length)s.push(`Положите столешницу${PR.gen.some(g=>g.cuts&&g.cuts.length)?', вырезы на отдельной странице проекта':''}. Прикрутите снизу через планки.`);
  if(PR.cutN&&PR.cutN.length)s.push('До установки сделайте вырезы под розетки и трубы: '+PR.cutN.map(c=>`${c.t} в шкафу ${c.o.no}`).join(', ')+'.');
  const p=PR.gen.filter(g=>/^(pl|tp|tt)/.test(g.key));if(p.length)s.push(`Поставьте цоколь: ${p.map(g=>g.no).join(', ')}.`);const sl=PR.gen.filter(g=>g.gid&&/^sld/.test(g.key));if(sl.length)s.push('Закрепите верхний и нижний трек, навесьте полотна купе и отрегулируйте ролики.');
  s.push('Проверьте зазоры дверей и ящиков, снимите бирки.');return s}

// ---------- сборка словами ----------
const NUMW={ноль:0,один:1,одна:1,одну:1,одно:1,одной:1,два:2,две:2,двумя:2,двух:2,три:3,трех:3,тремя:3,четыре:4,четырех:4,четырьмя:4,пять:5,пятью:5,пяти:5,шесть:6,шестью:6,семь:7,восемь:8,девять:9,десять:10,пара:2,пару:2};
function wdNorm(t){let s=' '+String(t).toLowerCase().replace(/ё/g,'е').replace(/[×х\*](?=\s*\d)/g,' на ').replace(/(\d)\s*x\s*(\d)/g,'$1 на $2').replace(/(\d)[,](\d)/g,'$1.$2')+' ';
  s=s.replace(/(^|[^а-я])([а-я]+)(?=[^а-я])/g,(m,a,w)=>w in NUMW?a+NUMW[w]:m);
  s=s.replace(/(\d+)\s*(?:м|метр[а-я]*)\s+(\d{2})(?=\s|,)(?!\s*(?:мм|см))/g,(m,a,b)=>` ${+a*1000+ +b*10} мм `);
  s=s.replace(/ на (\d) (\d{2})(?=[\s,.])/g,(m,a,b)=>` на ${+a*1000+ +b*10}# `);
  return s.replace(/(\d+(?:\.\d+)?)\s*(миллиметр[а-я]*|мм|сантиметр[а-я]*|см|метр[а-я]*|м)(?=[^а-я])/g,(m,n,u)=>` ${Math.round(n*(u[0]==='с'?10:u==='мм'||/^милли/.test(u)?1:1000))}#`).replace(/\s+/g,' ')}
const wdMM=(v,k)=>{if(/#/.test(v))return parseFloat(v);const n=parseFloat(v);return n<10?n*1000:n<=(k==='D'?90:300)?n*10:n};
const COLW=[[/черн/,/черн|антрацит/i],[/бел/,/бел/i],[/сер(ый|ая|ое|ые|ого|ым|ых)/,/сер/i],[/антрацит|графит/,/антрацит|графит/i],[/беж|кашемир/,/кашемир|беж/i],[/орех/,/орех/i],[/дуб/,/дуб/i],[/ясен/,/ясен/i],[/зелен/,/зел/i],[/син(ий|яя|ие|ее)/,/син/i]];
const wdColor=t=>{const c=COLW.find(c=>c[0].test(t));if(!c)return null;return DECORS.find(d=>!d.hdf&&c[1].test(d.name))||null};
const WMK=/(^|[\s,.;:])(?:в\s+|на\s+)?(слева|лев(?:ой|ая|ую|ый)(?:\s+(?:секци[а-я]*|част[а-я]*|сторон[а-я]*))?|справа|прав(?:ой|ая|ую|ый)(?:\s+(?:секци[а-я]*|част[а-я]*|сторон[а-я]*))?|посередине|посредине|по\s+центру|в\s+центре|в\s+середине|середин[а-я]*|центр[а-я]*|перв[а-я]+\s+секци[а-я]*|втор[а-я]+\s+секци[а-я]*|трет[а-я]+\s+секци[а-я]*|четверт[а-я]+\s+секци[а-я]*|пят[а-я]+\s+секци[а-я]*|[1-6](?:-?[а-я]{1,2})?\s+секция)(?=[\s,.;:\-–—])/g;
const wdPos=w=>/лев/.test(w)?0:/прав/.test(w)?99:/перв|^1/.test(w)?1:/втор|^2/.test(w)?2:/трет|^3/.test(w)?3:/четв|^4/.test(w)?4:/пят|^5/.test(w)?5:/^6/.test(w)?6:50;
function wdItems(t){const o={d:0,rod:0,s:0,sAny:0,b:0,shoe:0,p:0,tr:0,hook:0,mir:0,iron:0,ant:0,w:null},n=(re,d)=>{const m=re.exec(t);return m?(m[1]?+m[1]:d):0};
  o.d=n(/(?:^|\D)(\d{1,2})?\s*(?:[а-я]+(?:ых|их|ые|ие)\s+)?ящик/,0)||(/ящик(и|ами|ов)/.test(t)?3:/ящик/.test(t)?1:0);o.rod=n(/(?:^|\D)(\d{1,2})?\s*штанг/,1)||(/для (платьев|пальто|одежды)|вешал(к|а)/.test(t)?1:0);const ps=/(?:^|\D)(\d{1,2})?\s*пол(?:ок|ки|ка|ку|очк[а-я]*|ками)/.exec(t);if(ps){o.s=ps[1]?+ps[1]:/полк(а|у)/.test(ps[0])?1:0;o.sAny=1}
  o.b=n(/(?:^|\D)(\d{1,2})?\s*корзин/,3);if(/пантограф/.test(t)){o.p=1;o.rod=0}if(/брючниц/.test(t))o.tr=1;if(/обув/.test(t))o.shoe=1;if(/крюч/.test(t))o.hook=1;if(/зеркал/.test(t))o.mir=1;if(/гладильн/.test(t))o.iron=1;if(/антресол/.test(t))o.ant=1;
  const w=/(?:шириной|ширина|секци[а-я]*)?\s*(\d{3,4}#?|\d+(?:\.\d+)?#)/.exec(t);if(w)o.w=wdMM(w[1]);o.any=o.d||o.rod||o.sAny||o.b||o.shoe||o.p||o.tr||o.hook||o.mir||o.iron||/пуст/.test(t)||o.ant;return o}
function wdCol(o,H,book,out){if(H<1300&&o.d&&!o.rod&&!o.sAny&&!o.b)return`d${o.d}*`;const x=out?'*':'';const a=[],T=H>=1900,m=[];if(o.shoe)a.push('o2:380');if(o.d)a.push(`d${Math.min(8,o.d)}:${Math.min(1100,Math.round(H*.55),o.d*200)}${x}`);if(o.b)a.push(`b${o.b}:${Math.min(1000,o.b*220)}`);if(o.tr)a.push('t:750');
  if(o.hook)a.push('h5');if(o.iron)a.push('i');const full=o.sAny&&!o.rod&&!o.p;if(o.sAny&&!full)a.push(o.s>1?`s${o.s-1}:${Math.min(900,o.s*280)}`:'e:320');if(full)a.push('s'+Math.max(1,(o.s||Math.max(2,Math.round(H/380)))-(T&&!book?1:0)));
  if(o.rod>1)a.push('r~','r');else if(o.rod)a.push('r');if(o.p)a.push('p');if(o.ant)a.push('s1:450!');else if(T&&!book&&(o.rod||o.sAny||!o.any))a.push('e:350');
  const flex=a.some(k=>!/:/.test(k)&&k!=='');if(!flex)a.splice(a.length&&/^e:350/.test(a[a.length-1])?a.length-1:a.length,0,'e');return a.join(' ')}
function wordParse(text){const s=wdNorm(text),R={kind:/кухн|мойк|посудомо|варочн|столешн|духовк/.test(s)?'kitchen':'ward',ok:false,say:[],q:[]};
  let r=s,W=null,H=null,D=null;const pick=(re,k)=>{const m=re.exec(r);if(!m)return null;r=r.replace(m[0],' ');return wdMM(m[1],k)},NN='(\\d+(?:\\.\\d+)?#?)';
  const col1=WMK.exec(r);WMK.lastIndex=0;const cutAt=col1?col1.index:r.length;let head=r.slice(0,cutAt),tail=r.slice(cutAt);r=head;
  const m3=new RegExp(`${NN}\\s+на\\s+${NN}(?:\\s+(?:на|и глубин[а-я]*)\\s+${NN})?`).exec(r);if(m3){W=wdMM(m3[1]);H=wdMM(m3[2]);if(m3[3])D=wdMM(m3[3],'D');r=r.replace(m3[0],' ')}
  if(R.kind==='kitchen'&&m3&&H<1500){D=null}
  W=pick(new RegExp(`(?:ширин[а-я]*|длин[а-я]*)\\s*[:\\-]?\\s*${NN}`))||W||null;H=pick(new RegExp(`(?:высот[а-я]*)\\s*[:\\-]?\\s*${NN}`))||H;D=pick(new RegExp(`(?:глубин[а-я]*)\\s*[:\\-]?\\s*${NN}`,''),'D')||D;
  if(!W){W=pick(new RegExp(`${NN}\\s+(?:в ширину|шириной|в длину)`));}if(!H)H=pick(new RegExp(`${NN}\\s+(?:в высоту|высотой)`));if(!D)D=pick(new RegExp(`${NN}\\s+(?:в глубину|глубиной)`),'D');
  if(!W&&R.kind==='kitchen'){const m=/кухн[а-я]*[^,:;]*?\s(\d{4}#?|\d+(?:\.\d+)?#)/.exec(s);if(m)W=wdMM(m[1])}
  if(!W&&R.kind==='ward'){const m=/(\d{3,4}#?|\d+(?:\.\d+)?#)/.exec(r);if(m){W=wdMM(m[1]);r=r.replace(m[0],' ')}}
  R.f=(/фасад[а-я]*\s+([а-я]+(?:\s+[а-я]+)?)/.exec(s)||/([а-я]+)\s+фасад/.exec(s)||[])[1];R.c=(/корпус[а-я]*\s+([а-я]+(?:\s+[а-я]+)?)/.exec(s)||/([а-я]+)\s+корпус/.exec(s)||[])[1];const all=wdColor(s);R.cf=R.f&&wdColor(R.f)||(!R.f?all:null);R.cc=R.c&&wdColor(R.c)||(!R.c&&!R.f?all:null);
  if(R.kind==='kitchen')return wordKitchen(s,R,W,H);
  const book=/стеллаж/.test(s),low=/тумб|комод/.test(s);R.nm=/комод/.test(s)?'Комод':/тумб/.test(s)?'Тумба':book?'Стеллаж':/гардеробн/.test(s)?'Гардеробная':/прихож/.test(s)?'Прихожая':'Шкаф';
  R.W=Math.max(250,W||(low?900:1800));R.H=Math.max(300,H||(low?800:2400));R.D=Math.max(200,D||(low?450:book?320:600));if(!W)R.q.push(`ширина не названа, взял ${R.W}`);if(!H)R.q.push(`высота не названа, взял ${R.H}`);if(!D)R.q.push(`глубина ${R.D}`);
  R.dr=/купе|раздвиж/.test(s)?'s':/без двер|открыт/.test(s)||book||low?'o':/распашн|двер/.test(s)?'h':/гардеробн/.test(s)?'o':'h';if(R.dr==='s')R.D=Math.max(500,R.D);
  let C=[];if(col1){const M=[...tail.matchAll(WMK)];M.forEach((m,i)=>C.push({at:wdPos(m[2]),i,...wdItems(' '+tail.slice(m.index+m[0].length,i+1<M.length?M[i+1].index:tail.length)+' ')}));C.sort((a,b)=>a.at-b.at||a.i-b.i);const same=[];C.forEach(c=>{const l=same[same.length-1];if(l&&l.at===c.at){for(const k in c)if(typeof c[k]==='number'&&!['at','i','w'].includes(k))l[k]=Math.max(l[k]||0,c[k]);if(c.w)l.w=c.w;l.any=l.any||c.any}else same.push(c)});C=same}
  else{const g=wdItems(r.replace(/(\d+)\s*(?:секци|двер|отделени)[а-я]*/g,' ')),nS=/(\d+)\s*(?:секци|отделени)/.exec(s),nD=/(\d+)\s*(?:-?х?\s*)?двер/.exec(s),mx=R.dr==='s'?1000:900;let n=nS?+nS[1]:nD&&R.dr==='h'?Math.max(1,Math.ceil(+nD[1]/2)):Math.max(1,Math.ceil(R.W/mx));n=Math.min(8,n);g.w=null;
    const parts=[];if(n>1){if(g.rod||g.p)parts.push({...g,d:0,sAny:0,s:0,b:0,shoe:0,tr:0});if(g.d||g.b)parts.push({...g,rod:0,p:0,sAny:1,s:0,shoe:0});if(g.sAny)parts.push({...g,rod:0,p:0,d:0,b:0,shoe:0,tr:0});if(!parts.length)parts.push(g);for(let i=0;i<n;i++)C.push({...parts[i%parts.length]})}else C.push(g)}
  const nS=/(\d+)\s*секци/.exec(head);if(col1&&nS&&+nS[1]>C.length)while(C.length<Math.min(8,+nS[1]))C.splice(C.length-1,0,{...wdItems(' пусто ')});
  if(C.length===1&&R.W>1100&&col1)C.push({...wdItems(' пусто ')});R.cols=C;
  const fx=C.reduce((a,c)=>a+(c.w||0),0),fr=C.filter(c=>!c.w).length;if(fx>=R.W&&fr||fx>R.W+1||!fr&&Math.abs(fx-R.W)>1)C.forEach(c=>c.w=null);const rest=(R.W-C.reduce((a,c)=>a+(c.w||0),0))/Math.max(1,C.filter(c=>!c.w).length);C.forEach(c=>c.W=Math.round(c.w||rest));C[C.length-1].W=Math.round(R.W-C.slice(0,-1).reduce((a,c)=>a+c.W,0));
  const say=c=>[c.d?`ящики ${c.d}`:'',c.b?`корзины ${c.b}`:'',c.shoe?'обувь':'',c.tr?'брючница':'',c.rod?(c.rod>1?'две штанги':'штанга'):'',c.p?'пантограф':'',c.sAny?(c.s?`полки ${c.s}`:'полки'):'',c.hook?'крючки':'',c.iron?'гладильная доска':'',c.mir?'зеркало на двери':'',c.ant?'антресоль':''].filter(Boolean).join(', ')||'пусто';
  R.say=[`${R.nm} ${R.W}×${R.H}×${R.D} мм, ${{h:'двери распашные',s:'двери купе',o:'без дверей'}[R.dr]}`,...C.map((c,i)=>`Секция ${i+1}, ${c.W} мм: ${say(c)}`)];if(R.cf||R.cc)R.say.push(`Цвет: ${[R.cc&&'корпус '+R.cc.name,R.cf&&'фасады '+R.cf.name].filter(Boolean).join(', ')}`);
  R.ok=C.some(c=>c.any)||!!W;R.mods=()=>C.map((c,i)=>{const m=wrM(C.length>1?`${R.nm}, секция ${i+1}`:R.nm,c.W,[wdCol(c,R.H,book,R.dr==='o')],{H:R.H,D:R.D,fd:R.dr==='h'?'d':'o'});if(c.mir&&R.dr==='h')m.sec.forEach(s=>s.mir=true);return m});return R}
function wordKitchen(s,R,W,H){const L=[],U=[];const clean=s.replace(/\s\d+(?:\.\d+)?#?\s+на\s+\d+(?:\.\d+)?#?/,m=>' ');let lv='low',wall='A';const wl={A:{low:L,up:U},B:{low:[],up:[]},C:{low:[],up:[]}};
  clean.split(/[,;.:\n]|\sи\s|\sпотом\s|\sдальше\s|\sзатем\s/).forEach(t=>{t=' '+t.trim()+' ';if(/верхн|сверху|наверху/.test(t))lv='up';if(/нижн|снизу|внизу/.test(t))lv='low';if(/углов|г-образн|п-образн/.test(t)&&!/шкаф/.test(t))R.corner=/справа|прав/.test(t)?'R':'L';if(/(слева|левая|левой)\s*(стен|сторон)/.test(t)){wall='B';R.corner='L'}if(/(справа|правая|правой)\s*(стен|сторон)/.test(t)){wall='C';R.corner='R'}if(/основн|прям(ая|ой) стен/.test(t))wall='A';
    const nW=(t.match(/(\d{3,4}#?|\d+(?:\.\d+)?#|\b(?:15|20|30|40|45|50|60|70|80|90|100|120)\b)/)||[])[1],w=nW?wdMM(nW):null,n=/(\d)\s*(?:[а-я]+\s+)?ящик/.exec(t),cnt=/(?:^|\s)(\d)\s+(?:верхн[а-я]*\s+|нижн[а-я]*\s+)?шкаф/.exec(t),A=wl[wall][lv],put=(x,k=1)=>{for(let i=0;i<k;i++)A.push(JSON.parse(JSON.stringify(x)))};
    if(/(^|[^о])мойк|раковин/.test(t))wl[wall].low.push({t:'sink',w:w||600,f:[['door2',null]],...(/2\s*чаш|двойн/.test(t)?{sk:'two'}:/крыл/.test(t)?{sk:'wing'}:/подстольн/.test(t)?{sk:'und'}:{}),...(/черн/.test(t)?{skc:'b'}:{})});
    else if(/посудомо/.test(t))wl[wall].low.push({t:'dw',w:/45/.test(t)?450:600,f:[['fixed',null]]});else if(/духов|плит|варочн/.test(t)){wl[wall].low.push({t:/пенал|колонн/.test(t)?'toven':'oven',w:w||600,f:/пенал|колонн/.test(t)?[]:[['oven',595]]});R.hob=/газ/.test(t)?'gas':'ind'}
    else if(/вытяжк/.test(t))wl[wall].up.push({t:'hood',w:w||600,f:[['door2',null]]});else if(/холодильник/.test(t))wl[wall].low.push(/встро|скрыт|внутрен/.test(t)?{t:'tfridge',w:600,...(/двойн/.test(t)?{fr:'pair',w:1200}:{}),f:[]}:{t:'tfree',w:w||(/side|сайд/.test(t)?960:650),...(/side|сайд/.test(t)?{fr:'sbs'}:{}),...(/без шкаф|отдельн/.test(t)?{nobox:true}:{}),f:[]});
    else if(/бутылочн|карго/.test(t))wl[wall].low.push({t:'cargo',w:w||200,f:[['cargo',null]]});else if(/пенал/.test(t))wl[wall].low.push({t:'tall',w:w||600,f:[['door',null]]});
    else if(/ящик/.test(t)&&!/шкаф\s*$/.test(t))wl[wall].low.push({t:'cab',w:w||600,f:Array.from({length:Math.min(5,n?+n[1]:3)},()=>['drawer',null])});
    else if(/шкаф|двер|стол\b|тумб|полк/.test(t)&&!/кухн/.test(t)){const x={t:/открыт/.test(t)?'open':'cab',w:w||null,f:[[/подъемн/.test(t)?'lift':w&&w<=500?'door':'door2',null]]};put(x,cnt?+cnt[1]:/шкафы/.test(t)&&!w?0:1);if(/шкафы/.test(t)&&!w&&!cnt)A.fill1=1}});
  const nd=L.reduce((a,x)=>a+(x.w||600),0)+(R.corner?900:0),LA=W||Math.max(2400,nd);if(W&&nd>W+1)R.q.push(`шкафов на ${nd} мм, стена ${W}: часть шкафов программа сузит`);if(!W)R.q.push(`длина стены не названа, взял ${LA}`);
  const fit=(A,T,dw)=>{const free=A.filter(x=>!x.w),k=A.reduce((a,x)=>a+(x.w||0),0);free.forEach(x=>x.w=Math.max(200,Math.min(900,Math.floor((T-k)/free.length))));let left=T-A.reduce((a,x)=>a+x.w,0);while(left>=250&&A.length<14){const w=left>1000?Math.min(800,left):left>900?450:left;A.push({t:'cab',w:Math.floor(w),f:[[w>500?'door2':'door',null]]});left-=Math.floor(w)}};
  const T1=x=>x.t==='tfridge'||x.t==='tfree'||x.t==='toven'||x.t==='tall';if(!L.length&&!R.corner){R.ok=false;return R}
  // вытяжка встаёт над плитой
  const hoodTo=(low,A,T)=>{const i=A.findIndex(x=>x.t==='hood'),k=low.findIndex(x=>x.t==='oven');if(i<0||k<0||A.some(x=>x.t!=='hood'&&x.w&&x.t!=='cornerL'))return;const h=A[i];h.w=low[k].w;let x=low.slice(0,k).filter(q=>!T1(q)).reduce((a,q)=>a+q.w,0);A.length=0;const cut=(L)=>{let l=L;while(l>=150){const w=l>900?Math.min(800,l-(l-800<250&&l>800?250:0)):l;A.push({t:'cab',w:Math.floor(w),f:[[w>500?'door2':'door',null]]});l-=Math.floor(w)}};cut(x);A.push(h);cut(T-x-h.w)};
  if(R.corner){const o=R.corner==='L'?'B':'C',c={t:'cornerL',w:900,wb:900,f:[['door',null]]};R.LB=Math.max(1800,900+wl[o].low.reduce((a,x)=>a+(x.w||600),0));const cu={t:'cornerL',w:630,wb:630,f:[['door',null]]};fit(L,LA-900);fit(wl[o].low,R.LB-900);if(R.corner==='L'){L.unshift(c);wl.B.low.push({t:'void',w:900})}else{L.push(c);wl.C.low.unshift({t:'void',w:900})}
    if(U.length||U.fill1||wl[o].up.length){const tl=L.filter(T1).reduce((a,x)=>a+x.w,0);hoodTo(L,U,LA-630-tl);fit(U,LA-630-tl);if(R.corner==='L'){U.unshift(cu);wl.B.up.push({t:'void',w:630})}else{U.push(cu);wl.C.up.unshift({t:'void',w:630})}}}
  else{fit(L,LA);const uT=LA-L.filter(T1).reduce((a,x)=>a+x.w,0);if(U.length||U.fill1){hoodTo(L,U,uT);fit(U,uT)}}
  R.im={name:'Кухня',shape:R.corner?'L':'one',corner:R.corner||'L',len:{A:LA,[R.corner==='R'?'C':'B']:R.LB},h:{room:H&&H>1800?H:2600},walls:wl,hob:R.hob,doubts:[]};const nm=x=>({cab:x.f&&x.f[0]&&x.f[0][0]==='drawer'?`${x.f.length} ящика`:'шкаф',sink:'мойка',dw:'посудомойка',oven:'плита и духовка',cargo:'бутылочница',tfridge:'встроенный холодильник',tfree:'холодильник',toven:'пенал с духовкой',tall:'пенал',cornerL:'угловой',hood:'вытяжка',open:'открытый'}[x.t]||x.t)+' '+x.w;
  R.say=[`Кухня${R.corner?', угол '+(R.corner==='L'?'слева':'справа'):''}, стена ${LA} мм`];for(const w of'ABC')for(const l of['low','up']){const A=wl[w][l].filter(x=>x.t!=='void');if(A.length)R.say.push(`${w==='A'?'':'Стена '+w+', '}${l==='low'?'Низ':'Верх'}: ${A.map(nm).join(', ')}`)}
  R.W=LA;R.ok=true;return R}

// ---------- ссылка на 3D ----------
const SITE3D='https://hqandg-jpg.github.io/moi-prilozheniya/mebel/';
const b64u=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},ub64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const pipe=async(b,s)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());
function linkData(S){const D=defaults(),s=JSON.parse(JSON.stringify(S)),G={};for(const k in s.G)if(JSON.stringify(s.G[k])!==JSON.stringify(D[k]))G[k]=s.G[k];if(G.custom){const used=JSON.stringify([s.G.mat,s.items]);G.custom=G.custom.filter(c=>used.includes(JSON.stringify(c.code))).map(c=>{const q={...c};delete q.img;return q});if(!G.custom.length)delete G.custom}
  delete G.meas;const T=(k,v)=>v===null&&!['h','w'].includes(k)?undefined:v&&typeof v==='object'&&!Array.isArray(v)&&!Object.keys(v).length?undefined:v===false&&k==='ledD'?undefined:v;return JSON.stringify({G,items:s.items,grp:s.grp,ps:1},T)}
async function linkMake(S){const j=linkData(S),b=new TextEncoder().encode(j);if(typeof CompressionStream!=='undefined'){try{return SITE3D+'#v='+b64u(await pipe(b,new CompressionStream('deflate-raw')))}catch(e){}}return SITE3D+'#p='+b64u(b)}
async function linkRead(h){const m=/^#([vp])=([\w-]+)/.exec(h);if(!m)return null;let b=ub64(m[2]);if(m[1]==='v')b=await pipe(b,new DecompressionStream('deflate-raw'));const q=JSON.parse(new TextDecoder().decode(b));const S=newState('one'),I=q.items||{};S.G=Object.assign(S.G,q.G);['A','B','C'].forEach(w=>{S.items[w]={low:I[w]&&I[w].low||[],up:I[w]&&I[w].up||[]};for(const l of['low','up'])S.items[w][l].forEach(m=>{m.edge=m.edge||{};m.led=m.led||{};m.cols=m.cols||[]})});S.grp=q.grp||{};return S}
