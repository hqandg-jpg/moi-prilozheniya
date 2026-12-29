// Секционные шкафы (гардеробы, прихожие), купе, петли по наложению, ручки с вычетом из фронта.
// Шкаф: m.wr, m.cols=[] , m.sec=[{w,fd,d,mir,it:[ячейки снизу вверх]}]
// Ячейка: {t,n,h,ns:нет полки сверху,f:'d'|'o'|'x',brk:дверь начинается заново,seat,sec:[...] для split}
const CT={e:'Пусто',s:'Полки',r:'Штанга',R:'Штанга выдвижная торцевая',p:'Пантограф',d:'Ящики',b:'Корзины-сетки',t:'Брючница',o:'Полки для обуви выдвижные',O:'Обувница, наклонные трубки',h:'Крючки',i:'Гладильная доска',m:'Зеркало',f:'Обувница откидная',x:'Разделить стойкой'};
const CTN={s:1,d:1,b:1,o:1,O:1,h:1,f:1};
const wrSec=m=>m.sec||[];
// --- разбор короткой записи заготовок
function wrCol(str){const tk=str.match(/\[|\]|\||[a-zA-Z]\d*(?::\d+)?[~=*!_]*|:\d+[~=*!_]*/g)||[];let i=0;
  const fl=(c,s)=>{if(s.includes('~'))c.ns=1;if(s.includes('='))c.f='o';if(s.includes('*'))c.f='x';if(s.includes('!'))c.brk=1;if(s.includes('_'))c.seat=1;return c};
  const st=()=>{const a=[];while(i<tk.length&&tk[i]!==']'&&tk[i]!=='|'){const k=tk[i];if(k==='['){i++;const S=[];for(;;){S.push({w:null,it:st()});if(tk[i++]!=='|')break}const c={t:'x',h:null,sec:S};if(tk[i]&&tk[i][0]===':'){c.h=parseInt(tk[i].slice(1));fl(c,tk[i]);i++}a.push(c)}
      else{const q=/^([a-zA-Z])(\d*)(?::(\d+))?(.*)$/.exec(k);const c={t:q[1],h:q[3]?+q[3]:null};if(CTN[c.t])c.n=+q[2]||1;a.push(fl(c,q[4]));i++}}
    return a};return st()}
const wrM=(name,W,cols,o={})=>Object.assign({id:uid(),type:'wr',name,kind:'cab',wr:1,lvl:'tall',asm:'up',topMode:'full',edge:{},led:{},ledD:false,cols:[],W,H:2400,D:600,minus:0,sec:cols.map(c=>{const q=/^(\d+)>(.*)$/.exec(c);return{w:q?+q[1]:null,it:wrCol(q?q[2]:c)}})},o);
// путь: "0" стойка, "0.2" ячейка, "0.2.1" стойка внутри ячейки
function wrStack(m,p){const a=String(p).split('.').map(Number);let c=wrSec(m)[a[0]];for(let i=1;i<a.length&&c;i+=2){const q=c.it[a[i]];c=q&&q.sec&&q.sec[a[i+1]]}return c||null}
function wrCell(m,p){if(p===null||p===undefined)return null;const a=String(p).split('.');if(a.length%2)return null;const j=a.pop(),s=wrStack(m,a.join('.'));return s?s.it[+j]||null:null}
function dist(a,av,mn=40){const f=a.map(v=>v===null||v===undefined||v===''?null:+v),nu=f.filter(v=>v===null).length,s=f.reduce((x,v)=>x+(v||0),0),room=av-nu*mn;let k=1;
  if(nu?s>room:Math.abs(s-av)>.05)k=Math.max(0,nu?room:av)/(s||1);let o=f.map(v=>v===null?null:v*k);const rest=av-o.reduce((x,v)=>x+(v||0),0);o=o.map(v=>r1(v===null?rest/nu:v));
  const e=av-o.reduce((x,v)=>x+v,0);let b=0;o.forEach((v,i)=>{if(v>o[b])b=i});o[b]=r1(o[b]+e);o.cut=nu&&k<.985;return o}
const cellF=(m,c,q)=>q.t==='f'?'x':q.f==='x'&&q.t!=='d'?'d':q.f||c.fd||m.fd||'o';
const wrFr=m=>wrSec(m).some(c=>c.it.some(q=>cellF(m,c,q)!=='o'));

// ---------- раздвижные системы. H и D: высота и ширина проёма; h=H-dH, d=(D-dD+Z*перекрытий)/N, полотно (d-dp)x(h-hp)
const SLS0={
 gem18:{n:'Sevroll GEMINI 18, Slim Line',th:18,dH:42,dD:3,Z:25,dp:6,hp:2,rl:16,pr:8,ok:1},
 max18:{n:'Sevroll MAXIM 18',th:18,dH:38,dD:0,Z:37,dp:24,hp:68,rl:40,pr:36,mir:1,ok:1},
 max18b:{n:'Sevroll MAXIM 18, широкий профиль',th:18,dH:38,dD:0,Z:27,dp:41,hp:68,rl:57.4,pr:27,mir:1,ok:1},
 micra:{n:'Sevroll MICRA, без профиля',th:18,dH:13,dD:0,Z:30,dp:2,hp:2,rl:0,pr:0,ok:1},
 ram10:{n:'Рамная под плиту 10 мм (Komandor, Laguna и похожие)',th:10,dH:40,dD:0,Z:27,dp:41,hp:64,rl:57,pr:27,mir:1},
 own:{n:'Своя система (свои вычеты)',th:18,dH:40,dD:0,Z:30,dp:24,hp:60,rl:40,pr:30,mir:1}};
const slsOf=(G,id)=>Object.assign({},SLS0[id]||SLS0.max18,G.slOv&&G.slOv[id]||{});
const SL0=()=>({on:true,sys:'max18',n:0,dep:100,fill:[]});
const slN=(sl,D)=>sl.n>1?sl.n:Math.max(2,Math.min(5,Math.ceil(D/1000)));
function slCalc(G,sl,D,H){const S=slsOf(G,sl.sys),N=slN(sl,D),ov=N===4?2:N-1,d=r1((D-S.dD+S.Z*ov)/N),h=r1(H-S.dH);
  const tr=N===4?[0,1,1,0]:Array.from({length:N},(_,i)=>N===3?(i===1?0:1):i%2),x=[];for(let i=0;i<N;i++)x.push(N===4?(i===0?0:i===1?d-S.Z:i===2?D-2*d+S.Z:D-d):N===1?0:(D-d)*i/(N-1));
  return{S,N,d,h,pw:r1(d-S.dp),ph:r1(h-S.hp),tr,x}}
// контекст секций, стоящих подряд в одном шкафу
const WCTX=new WeakMap();
function wrCtx(S){S.grp=S.grp||{};const runs=[];['A','B','C'].forEach(w=>{const a=S.items[w]&&S.items[w].low||[];let r=null;a.forEach(m=>{if(!m.wr||m.kind!=='cab'){r=null;return}if(r&&r.gid===m.gid&&m.gid)r.ms.push(m);else{r={gid:m.gid,w,ms:[m]};runs.push(r)}})});
  runs.forEach(r=>{const g=S.grp[r.gid]||{},sl=g.sl&&g.sl.on?g.sl:null,fr=!sl&&r.ms.some(wrFr);r.sl=sl;r.ms.forEach((m,i)=>WCTX.set(m,{first:!i,last:i===r.ms.length-1,sl,fr}))});return runs}

// ---------- расчёт
function calcW(A){const{m,G,d,P,V,HW,drawer,common,parts,hw,warn,vis,zones,run,zb}=A,{W,H,t,ft,bt,dc,f0}=d,sl=d.sl,di=dc-sl,cells=[],bnd=[],fe=[1,1,1,1],e1=[1,0,0,0],sec=wrSec(m),n=sec.length;
  const iL=sl&&!d.ends[0],iR=sl&&!d.ends[1],xl=iL?0:t,xr=iR?W:W-t;
  P('sideL','Боковина левая','c','V',0,iL?t:0,zb,t,iL?H-2*t:H,iL?di:dc,{e:[1,0,0,iL?0:1]});P('sideR','Боковина правая','c','V',W-t,iR?t:0,zb,t,iR?H-2*t:H,iR?di:dc,{e:[1,0,0,iR?0:1]});
  P('bottom','Дно','c','H',xl,0,zb,xr-xl,t,dc,{e:e1});P('top','Верх','c','H',xl,H-t,zb,xr-xl,t,dc,{e:e1});
  const lim=2800-2*G.trim;if(xr-xl>lim)warn.push(`Дно и верх ${r1(xr-xl)} мм длиннее листа: разделите шкаф на секции`);if(H>lim)warn.push(`Боковина ${H} мм длиннее листа ${lim} мм`);
  const cw=dist(sec.map(c=>c.w),W-2*t-(n-1)*t,60),K=p=>'w'+p.replace(/\./g,'_');let x=t;const cx=cw.map(w=>{const q=[r1(x),r1(x+w)];x+=w+t;return q});
  for(let i=0;i<n-1;i++){P('mid'+i,'Перегородка '+(i+1),'c','V',cx[i][1],t,zb,t,H-2*t,di,{e:e1});bnd.push({k:'v',sp:null,i,x:cx[i][1],y0:t,y1:H-t,t})}
  if(cw.some(w=>w<150))warn.push('Есть секция уже 150 мм');
  const cov={};// чем закрыта ячейка верхнего уровня
  const pull=(q,x0,x1,y0,h,k,o)=>{V(x0+14,y0,zb+30,x1-x0-28,h,di-70-(o||0),'mesh',{grp:'in'+k})};
  const fill=(q,x0,x1,y0,y1,p,cv)=>{const LW=r1(x1-x0),hh=y1-y0,k=K(p),nn1=Math.max(1,+q.n||1),bk=cv==='d'?+G.shelfBack:0,mx=(x0+x1)/2;
    if(q.t==='s'){const g=(hh-nn1*t)/(nn1+1),Y=wrShY(q,hh,t);if(g<60)warn.push('Полки стоят слишком часто');for(let j=0;j<nn1;j++){bnd.push({k:'s',p,j,n:nn1,x0,x1,y:y0+Y[j],y0,hh,Y,t});P(`sh${k}_${j}`,'Полка','c','H',x0+G.shelfGap/2,r1(y0+Y[j]),zb,LW-G.shelfGap,t,di-bk-2,{e:e1});HW('Полкодержатель',4)}if(LW>900)warn.push(`Полка ${LW} мм без опоры прогнётся: добавьте стойку или уменьшите секцию`)}
    else if(q.t==='r'){V(x0,y1-65,zb+di/2-12,LW,25,25,'rod',{nm:`Штанга ${Math.round(LW-4)} мм`});HW('Штанга для одежды (труба)',1,`${Math.round(LW-4)} мм`);HW('Держатель штанги',2);if(LW>1000)HW('Опора штанги средняя',1);
      if(di<480)warn.push(`Внутри ${r1(di)} мм глубины: плечики поперёк не встанут, нужна торцевая выдвижная штанга`);if(hh<750)warn.push('Под штангой меньше 750 мм: рубашки не поместятся');V(x0,y0,zb+di/2-190,LW,hh-75,380,'cloth',{sd:p,lng:hh>1250?1:0})}
    else if(q.t==='R'){V(mx-14,y1-70,zb+20,28,25,di-60,'rod',{nm:'Штанга торцевая выдвижная'});HW('Штанга выдвижная торцевая',1,`длина до ${Math.floor((di-20)/50)*50} мм`);V(mx-200,y0,zb+30,400,hh-80,di-80,'cloth',{sd:p,ez:1,lng:hh>1250?1:0})}
    else if(q.t==='p'){const R=[[450,600],[545,700],[645,910],[875,1200]].find(r=>LW>=r[0]&&LW<=r[1]);HW('Пантограф для одежды',1,R?`GTV, ширина ${R[0]}–${R[1]} мм`:`под ширину ${LW} мм`);if(!R)warn.push(`Пантографа под ширину ${LW} мм в каталоге GTV нет: бывают от 450 до 1200 мм`);V(x0+30,y1-90,zb+di/2-12,LW-60,25,25,'rod');V(x0+6,y1-420,zb+di/2-20,26,350,40,'steel');V(x1-32,y1-420,zb+di/2-20,26,350,40,'steel');V(mx-7,Math.max(y0+20,y1-900),zb+di/2+20,14,Math.min(780,hh-130),14,'metal');V(x0+40,y0,zb+di/2-190,LW-80,hh-105,380,'cloth',{sd:p,lng:0})}
    else if(q.t==='d'){if(cv==='x')return;const g=4,fh=r1((hh-g*(nn1+1))/nn1),fz=zb+di-bk-t;for(let j=0;j<nn1;j++)drawer(`${k}_${j}`,String(j+1),x0,x1,y0+g+j*(fh+g)-2,fh,true,{sys:q.sys,nl:q.nl,sh2:q.sh2,innF:fh},'in'+k+'_'+j,{fz,dep:fz-zb-3})}
    else if(q.t==='b'){const g=hh/nn1;for(let j=0;j<nn1;j++)pull(q,x0,x1,y0+g*j+14,Math.min(g-50,180),k+'_'+j,bk);HW('Корзина-сетка выдвижная на раме',nn1,`внутренняя ширина ${LW} мм`);if(g<150)warn.push('Корзинам мало места по высоте: нужно от 150 мм на каждую')}
    else if(q.t==='t'){for(let j=0;j<8;j++)V(x0+40+(LW-80)*j/7-5,y1-70,zb+40,10,10,di-90-bk,'rod',{grp:'in'+k});V(x0+14,y1-64,zb+30,LW-28,14,14,'metal',{grp:'in'+k});V(x0+14,y1-64,zb+di-60-bk,LW-28,14,14,'metal',{grp:'in'+k});HW('Брючница выдвижная',1,`внутренняя ширина ${LW} мм`);if(hh<600)warn.push('Для брючницы нужно от 600 мм по высоте')}
    else if(q.t==='o'){const g=hh/nn1;for(let j=0;j<nn1;j++){const y=y0+g*j+8,gr='in'+k+'_'+j;V(x0+12,y,zb+30,LW-24,16,di-50-bk,'mdf',{grp:gr});V(x0+4,y-4,zb+di-bk-18,LW-8,Math.min(70,g*.45),16,'mdf',{grp:gr,nm:'Полка для обуви выдвижная'})}HW('Полка для обуви выдвижная с направляющими',nn1,`внутренняя ширина ${LW} мм`)}
    else if(q.t==='O'){const g=hh/nn1;for(let j=0;j<nn1;j++){V(x0,y0+g*j+45,zb+di-90-bk,LW,16,16,'rod');V(x0,y0+g*j+Math.min(130,g*.6),zb+di-270-bk,LW,16,16,'rod')}HW('Обувница: пара трубок с держателями',nn1,`${Math.round(LW-4)} мм`)}
    else if(q.t==='h'){const y=Math.max(y0+60,y1-150);P('hk'+k,'Планка под крючки','c','B',x0,y,zb,LW,100,t,{e:[1,1,0,0],note:'крепить к стенкам'});for(let j=0;j<nn1;j++){const a=x0+LW*(j+.5)/nn1;V(a-8,y+20,zb+t,16,60,8,'handle');V(a-6,y+22,zb+t+8,12,12,46,'handle');V(a-6,y+60,zb+t+8,12,12,28,'handle')}HW('Крючок для одежды',nn1)}
    else if(q.t==='i'){V(mx-150,y0+30,zb+di*.35,300,Math.min(1250,hh-60),40,'soft',{nm:'Гладильная доска'});HW('Гладильная доска встроенная, откидная',1);if(LW<330||hh<1250)warn.push('Гладильной доске нужно место примерно 330×1300 мм')}
    else if(q.t==='m'){V(x0+20,y0+20,zb+2,LW-40,hh-40,4,'mirror',{nm:'Зеркало'});HW('Зеркало 4 мм',1,`${Math.round(LW-40)}×${Math.round(hh-40)} мм`)}
    if(q.seat){V(x0+3,y0,zb+10,LW-6,50,di-14-bk,'soft',{nm:'Мягкое сиденье'});HW('Сиденье мягкое',1,`${Math.round(LW-6)}×${Math.round(di-14)} мм`)}};
  const stack=(it,x0,x1,ya,yb,sp,cv,sep)=>{const N=it.length,sh=[];for(let i=0;i<N-1;i++)sh.push(!(it[i].ns&&!(sep&&sep(i))));const hs=dist(it.map(q=>q.h),yb-ya-sh.filter(Boolean).length*t),out=[];if(hs.cut)warn.push('Высоты ячеек не помещались и уменьшены');let y=ya;
    it.forEach((q,i)=>{const y0=r1(y),y1=r1(y+hs[i]),p=sp+'.'+i,c=cv(i);out.push({y0,y1});cells.push({p,x0,x1,y0,y1,t:q.t,q,c});if(hs[i]<25)warn.push('Есть ячейка ниже 25 мм');
      if(q.t==='x'){const S2=q.sec||[],ww=dist(S2.map(s=>s.w),x1-x0-(S2.length-1)*t,60);let a=x0;S2.forEach((s,j)=>{const b=r1(a+ww[j]);stack(s.it,r1(a),b,y0,y1,p+'.'+j,()=>c);if(j<S2.length-1){P(`mid${K(p)}_${j}`,'Стойка внутренняя','c','V',b,y0,zb,t,r1(y1-y0),di-(c==='d'?+G.shelfBack:0),{e:e1});bnd.push({k:'v',sp:p,i:j,x:b,y0,y1,t})}a=b+t})}
      else fill(q,x0,x1,y0,y1,p,c);
      if(i<N-1){if(sh[i]){const nx=it[i+1],gs=sep&&sep(i),fx=gs||q.fx||[q.t,nx.t].some(z=>'xdfp'.includes(z))||x1-x0>800,bk=gs?0:c==='d'?+G.shelfBack:2;
          P((fx?'fsh':'sh')+K(sp)+'_'+i,fx?'Полка несущая':'Полка','c','H',fx?x0:x0+G.shelfGap/2,y1,zb,fx?x1-x0:x1-x0-G.shelfGap,t,di-bk,{e:e1});if(!fx)HW('Полкодержатель',4)}
        bnd.push({k:'h',sp,i,x0,x1,y:y1,t:sh[i]?t:0})}
      y=y1+(sh[i]?t:0)});return out};
  const inn=q=>q.t==='x'?q.sec.some(s=>s.it.some(inn)):'dbto'.includes(q.t);
  sec.forEach((c,ci)=>{const [x0,x1]=cx[ci],it=c.it,F=it.map(q=>sl?'s':cellF(m,c,q)),brk=i=>F[i]!==F[i+1]||F[i]==='x'||F[i]==='d'&&it[i+1].brk;
    const ys=stack(it,x0,x1,t,H-t,String(ci),i=>F[i],sl?null:brk);if(sl)return;
    const fa=ci===0?d.gS:r1(x0-t/2+d.gM/2),fb=ci===n-1?W-d.gS:r1(x1+t/2-d.gM/2),FW=r1(fb-fa);
    const FN=(key,name,x,w,y,h,grp,door,o={})=>{const p=P('front'+key,name,'f','F',x,y,f0,w,h,ft,{e:fe,grp});if(p)Object.assign(p,{door},o);return p};
    for(let i=0;i<it.length;){let j=i;while(j<it.length-1&&!brk(j))j++;const f=F[i];if(f!=='o'){
        const y0=i===0?d.gB:F[i-1]==='o'?ys[i-1].y1+2:ys[i-1].y1+t/2+d.gM/2,y1=j===it.length-1?H-d.gT:F[j+1]==='o'?ys[j].y1+t-2:ys[j].y1+t/2-d.gM/2,h=r1(y1-y0),k=`${K(String(ci))}_${i}`;
        if(f==='x'){const q=it[i],N=Math.max(1,+q.n||1),fh=r1((h-(N-1)*d.gM)/N);for(let z=0;z<N;z++){const yy=r1(y0+z*(fh+d.gM)),kk=`${K(ci+'.'+i)}_${z}`;
            if(q.t==='f'){FN(kk,'Фронт обувницы '+(z+1),fa,FW,yy,fh,'df'+kk,{down:1,y:yy,last:1});HW('Механизм откидной обувницы',1,`под высоту фронта ${Math.round(fh)} мм`);if(fh<300)warn.push('Фронт обувницы ниже 300 мм: обувь не войдёт')}
            else{FN(kk,'Фронт ящика '+(z+1),fa,FW,yy,fh,'w'+kk,{pull:1});const a=Math.max(yy,ys[i].y0);drawer(kk,String(z+1),x0,x1,a,Math.min(yy+fh,ys[i].y1)-a,false,q,'w'+kk,{fz:f0,dep:dc-3})}}}
        else{const nz=it.slice(i,j+1).some(inn),two=c.d==='2'||(c.d||'a')==='a'&&FW>600,R=c.d==='R'||(c.d||'a')==='a'&&n>1&&ci===n-1,o={needZ:nz,glass:!!c.glass};
          const mir=(x,w,g)=>{if(c.mir&&h>900){V(x+40,y0+h*.12,f0+ft,w-80,h*.76,4,'mirror',{grp:g,nm:'Зеркало на двери'});HW('Зеркало 4 мм на дверь',1,`${Math.round(w-80)}×${Math.round(h*.76)} мм`)}};
          if(two){const w=Math.floor((FW-d.gM)/2*2)/2;FN(k+'a','Дверь левая',fa,w,y0,h,'d'+k+'a',{hx:0,rot:-1},o);FN(k+'b','Дверь правая',r1(fb-w),w,y0,h,'d'+k+'b',{hx:w,rot:1},o);mir(fa,w,'d'+k+'a');mir(fb-w,w,'d'+k+'b')}
          else{FN(k,'Дверь',fa,FW,y0,h,'d'+k,R?{hx:FW,rot:1}:{hx:0,rot:-1},o);mir(fa,FW,'d'+k);if(FW>650)warn.push(`Дверь ${FW} мм широкая: лучше двойная`)}}}
      i=j+1}});
  if(d.bk){const ok=(a,b)=>Math.max(a,b)<=lim&&Math.min(a,b)<=2070-2*G.trim;if(ok(W,H))P('back','Задняя стенка','b','B',0,0,0,W,H,bt);
    else{const cut=[0];const js=cx.slice(0,-1).map(q=>q[1]+t/2).concat(W);let a=0;for(let i=0;i<js.length;i++)if(js[i]-a>2050&&i>0&&js[i-1]>a){a=js[i-1];cut.push(a);i--}cut.push(W);for(let i=0;i<cut.length-1;i++){P('back'+(i?i+1:''),'Задняя стенка '+(i+1),'b','B',cut[i],0,0,r1(cut[i+1]-cut[i]),H,bt,{note:'стык на перегородке'});if(!ok(cut[i+1]-cut[i],H))warn.push('Задняя стенка больше листа: добавьте перегородку')}}}
  if(d.y0+H>G.roomH+.5)warn.push(`Шкаф с ножками ${r1(d.y0+H)} мм выше потолка ${G.roomH} мм`);
  common();return{parts,hw,warn,vis,d,zones,run,cells,bnd,wr:1}}

// ---------- ручки. ty: bar скоба, knob кнопка, edge торцевая накладная, profile на всю длину. ded: сколько отнять от фронта
const HANDLES={
 bar:{br:'Общие',n:'Скоба',ty:'bar'},knob:{br:'Общие',n:'Кнопка',ty:'knob'},profile:{br:'Общие',n:'Профиль на всю длину фронта',ty:'profile',ded:0},edge:{br:'Общие',n:'Торцевая накладная, своя',ty:'edge',len:200,ded:2},none:{br:'Общие',n:'Без ручек, нажатием',ty:'none'},
 hexa190:{br:'GTV',n:'HEXA 160 / 190 мм, торцевая',ty:'edge',len:190,ded:2,sz:'40×17 мм'},hexa225:{br:'GTV',n:'HEXA 192 / 225 мм, торцевая',ty:'edge',len:225,ded:2,sz:'40×17 мм'},hexa290:{br:'GTV',n:'HEXA 256 / 290 мм, торцевая',ty:'edge',len:290,ded:2,sz:'40×17 мм'},hexa360:{br:'GTV',n:'HEXA 320 / 360 мм, торцевая',ty:'edge',len:360,ded:2,sz:'40×17 мм'},hexa596:{br:'GTV',n:'HEXA 2×256 / 596 мм, торцевая',ty:'edge',len:596,ded:2,sz:'40×17 мм'},hexa796:{br:'GTV',n:'HEXA 2×352 / 796 мм, торцевая',ty:'edge',len:796,ded:2,sz:'40×17 мм'},
 trex250:{br:'GTV',n:'TREX 224 / 250 мм, торцевая',ty:'edge',len:250,ded:2,sz:'39×20 мм'},octavio:{br:'GTV',n:'Octavio, скоба 160 или 192',ty:'bar'},step:{br:'GTV',n:'Step, скоба 160',ty:'bar'},
 edgest100:{br:'Furnipart',n:'Edge Straight 100 мм, торцевая',ty:'edge',len:100,ded:2,sz:'41×18 мм',mt:19},edgest200:{br:'Furnipart',n:'Edge Straight 200 мм, торцевая',ty:'edge',len:200,ded:2,sz:'41×18 мм',mt:19},edgest350:{br:'Furnipart',n:'Edge Straight 350 мм, торцевая',ty:'edge',len:350,ded:2,sz:'41×18 мм',mt:19},edgest600:{br:'Furnipart',n:'Edge Straight 600 мм, торцевая',ty:'edge',len:600,ded:2,sz:'41×18 мм',mt:19},edgest1200:{br:'Furnipart',n:'Edge Straight 1200 мм, торцевая',ty:'edge',len:1200,ded:2,sz:'41×18 мм',mt:19},
 ua59:{br:'Gamet',n:'UA59, скоба 160',ty:'bar'},uu55:{br:'Gamet',n:'UU55, скоба 160',ty:'bar'},ua136:{br:'Gamet',n:'UA136, скоба 160',ty:'bar'},re29:{br:'Gamet',n:'RE29, рейлинг 128 или 192',ty:'bar'},wu01:{br:'Gamet',n:'WU01, кнопка',ty:'knob'},gp10:{br:'Gamet',n:'GP10, кнопка',ty:'knob'},gu18:{br:'Gamet',n:'GU18, кнопка 30 мм',ty:'knob'},
 songo:{br:'Nomet',n:'Songo, скоба 160 или 320',ty:'bar'},amaro:{br:'Nomet',n:'Amaro, скоба',ty:'bar'},schw160:{br:'Schwinn',n:'Чёрная матовая, скоба 160',ty:'bar'},schwk:{br:'Schwinn',n:'Кнопка',ty:'knob'}};
const hdInfo=(G,id)=>{const h=HANDLES[id]||HANDLES.bar,o=G.hdOv&&G.hdOv[id]||{};return Object.assign({id,ded:0},h,o)};
const hdName=h=>h.br==='Общие'?({bar:'Ручка-скоба',knob:'Ручка-кнопка',edge:'Ручка торцевая накладная',profile:'Профиль-ручка'}[h.id]||h.n):`Ручка ${h.br} ${h.n}`;
const hdId=(m,G,p)=>(p&&m.fo&&m.fo[p.key]&&m.fo[p.key].hd)||mHd(m,G);
const ARM={full:'накладная',half:'полунакладная',inset:'вкладная'};
const HART={b110:{full:'71B3550',half:'71B3650',inset:'71B3750'},b155:{full:'71B7550',half:'71B7650',inset:'полунакладная + площадка 9 мм'}};
Object.assign(HINGES,{b125:'Blum CLIP top BLUMOTION 125° (толстые фасады до 30 мм)',bthin:'Blum CLIP top BLUMOTION для тонких дверей от 8 мм',bcrist:'Blum CLIP top BLUMOTION CRISTALLO (стекло и зеркало)',balu:'Blum CLIP top 95° для алюминиевой рамки',s95:'Hettich Sensys 95° (толстые двери)',s165:'Hettich Sensys 165° без выступа',b155:'Blum CLIP top BLUMOTION 155° без выступа'});
delete HART.b155.full;delete HART.b155.half;
const zeroH=k=>k&&k[0]==='s'?'s165':'b155';
const famOf=(m,G,p)=>{const o=m.fo&&m.fo[p.key]||{};if(o.h)return o.h;if(tipOf(m,G)&&!p.needZ)return'bt110';const b=m.hinge||G.hinge;return p.needZ&&!/^(b155|b170|s165)$/.test(b)?zeroH(b):b};
// ---------- доводка фронтов: наложение петли, вкладные двери, вычет под ручку, подсчёт петель и ручек
function post(m,G,c){{const dp=dropOf(m,G),bad=(m.cols||[]).some(q=>q.rows.filter(r=>/^(door|lift)/.test(r.t)).length>1);if(dp&&mHd(m,G)==='none'&&!tipOf(m,G)&&bad)c.warn.push('За нижний край берётся только нижний фронт: верхнему нужна ручка или TIP-ON');if(dp&&teleHd(m))c.warn.push(`Фасад опущен на ${dp} мм, а под шкафом выдвижная вытяжка: проверьте по её карте, не мешает ли он выдвигать козырёк`)}const d=c.d,P=c.parts,L2=m.corner==='L'||m.corner==='diag',HW=(n,q,note='')=>{const e=c.hw.find(h=>h.n===n&&h.note===note);if(e)e.q=r1(e.q+q);else c.hw.push({n,q,note})};
  const FR=P.filter(p=>p.door&&/^front/.test(p.key)),body=P.filter(p=>p.grp==='body'&&p.mat==='c'&&!/^(plank|cp|hk)/.test(p.key)),vert=body.filter(p=>p.or==='V'&&p.sx<60&&!/^(tp|bp)/.test(p.key)),hor=body.filter(p=>p.or==='H'&&/^(top|bottom|fsh)/.test(p.key));
  const re=p=>{if(p.sln)slCut(p);p.x=r1(p.x);p.y=r1(p.y);p.z=r1(p.z);p.sx=r1(p.sx);p.sy=r1(p.sy);p.sz=r1(p.sz);p.L=p.sy;p.B=p.or==='R'?p.sz:p.sx};
  const add=(p,s)=>{p.note=p.note?p.note+', '+s:s};
  if(!L2)FR.filter(p=>p.or==='F'&&p.door.hx!==undefined&&!p.door.nh).forEach(p=>{const o=m.fo&&m.fo[p.key]||{},D=p.door,far=D.hx>0,edge=far?p.x+p.sx:p.x,mid=p.x+p.sx/2;
    const q=vert.filter(b=>b.y<=p.y+60&&b.y+b.sy>=p.y+slHY(p)-60).map(b=>({b,fa:far?edge-b.x:b.x+b.sx-edge})).filter(z=>z.fa>-4&&z.fa<=z.b.sx+3).sort((a,b)=>b.fa-a.fa)[0];
    let want=o.arm||(m.arm==='inset'?'inset':'');if(want==='inset'&&p.fp){want='';c.warn.push(`${p.name}: под скосом дверь только накладная`)}
    if(want==='inset'){const l=Math.max(...vert.filter(b=>b.x+b.sx/2<mid&&b.y<p.y+p.sy/2&&b.y+b.sy>p.y+p.sy/2).map(b=>b.x+b.sx)),r=Math.min(...vert.filter(b=>b.x+b.sx/2>mid&&b.y<p.y+p.sy/2&&b.y+b.sy>p.y+p.sy/2).map(b=>b.x)),yc=p.y+p.sy/2,ov=b=>b.x<mid&&b.x+b.sx>mid;
      const lo=Math.max(...hor.filter(b=>ov(b)&&b.y+b.sy<=p.y+45&&b.y<yc).map(b=>b.y+b.sy)),up=Math.min(...hor.filter(b=>ov(b)&&b.y>=p.y+p.sy-45&&b.y>yc).map(b=>b.y));
      if([l,r,lo,up].every(isFinite)){const pair=/[ab]$/.test(p.key)&&P.some(z=>z.key===p.key.slice(0,-1)+(p.key.endsWith('a')?'b':'a')),half=(r-l-4-d.gM)/2;p.x=pair&&p.key.endsWith('b')?r-2-half:l+2;p.sx=pair?half:r-l-4;p.y=lo+2;p.sy=up-lo-4;p.z=d.f0-p.sz;D.hx=far?p.sx:0;re(p);if(far)D.hx=p.sx;p.arm='inset';p.inset=1;add(p,'вкладная');
        P.forEach(b=>{if(/^(sh|v|mid)/.test(b.key)&&b.key!=='mid0'&&!/^mid\d/.test(b.key)&&b.y>=lo-1&&b.y+b.sy<=up+1&&b.x>=l-1&&b.x+b.sx<=r+1){const z=p.z-4;if(b.z+b.sz>z){b.sz=r1(z-b.z);if(b.or==='H')b.B=b.sz;else b.B=b.sz}}});
        c.vis.forEach(v=>{if(v.k==='mirror'&&v.grp===p.grp){v.z=p.z+p.sz;v.x=p.x+40;v.sx=Math.max(20,p.sx-80)}})}
      else c.warn.push(`${p.name}: вкладную дверь здесь посчитать не получилось`)}
    else if(q){const nat=q.fa<=.5?'inset':q.fa<10?'half':'full';if(want&&want!==nat){const T=q.b.sx,fa=want==='half'?T/2-d.gM/2:T-d.gS,dl=q.fa-fa;if(far){p.sx-=dl}else{p.x+=dl;p.sx-=dl}re(p);if(far)D.hx=p.sx;p.arm=want;add(p,`петля ${ARM[want]} вручную`);if(want==='full'&&/^mid/.test(q.b.key))c.warn.push(`${p.name}: накладная петля на общей перегородке закроет её целиком, соседняя дверь не поместится`)}else p.arm=nat}
    else p.arm='full'});
  // ручки
  const lowSide=m.lvl==='up'?G.hsUp:m.lvl==='tall'?G.hsTall:G.hsLow;
  FR.forEach(p=>{const id=hdId(m,G,p),h=hdInfo(G,id),D=p.door,o=m.fo&&m.fo[p.key]||{};p.hd=id;p.hty=h.ty;if(D.fa){p.hty='none';return}const door=D.hx!==undefined||D.hz!==undefined;if(tipOf(m,G)&&(door||D.lift)&&!D.nh&&!o.hd){p.hty='none';return}if(p.or==='C'){p.he='';p.hl=0;return}if(h.ty==='none'||h.ty==='bar'||h.ty==='knob'||D.down&&!D.last)return;
    const s=p.fp&&!D.pull?'side':(D.fold&&o.hs==='side'?'':o.hs)||(D.pull||D.down?'top':D.lift?'bot':D.fold?(m.lvl==='up'?'bot':'top'):lowSide)||'side',e=s==='top'?'T':s==='bot'?'B':D.hz!==undefined?'Z':D.hx>0?'L':'R';p.he=e;p.hl=h.ty==='profile'?0:+h.len||0;const k=+h.ded||0;
    if(h.mt&&p.T>h.mt)c.warn.push(`Ручка ${h.br} ${h.n} рассчитана на фронт 16–${h.mt} мм, а у вас ${p.T} мм`);
    const len=e==='T'||e==='B'?(p.or==='R'?p.sz:p.sx):slEd(p);if(p.hl>len&&!o.hd){const fm=(p.hd||'').replace(/\d+$/,''),alt=Object.entries(HANDLES).filter(([k,q])=>k.replace(/\d+$/,'')===fm&&q.len<=len).sort((a,b)=>b[1].len-a[1].len)[0];if(alt){p.hd=alt[0];p.hl=+alt[1].len}}if(p.hl>len){c.warn.push(`${p.name}: ручка ${p.hl} мм длиннее стороны фронта ${r1(len)} мм`);p.hl=0}
    if(!k)return;p.hk=k;
    if(e==='T')p.sy-=k;else if(e==='B'){p.y+=k;p.sy-=k;if(D.lift)D.lift=p.sy}else if(e==='R')p.sx-=k;else if(e==='Z'){p.z+=k;p.sz-=k;D.hz=p.sz}else if(p.ry!==undefined){p.x+=k*Math.cos(p.ry);p.z-=k*Math.sin(p.ry);p.sx-=k;D.hx=p.sx}else{p.x+=k;p.sx-=k;D.hx=r1(p.sx)}
    re(p);if(D.hx>0)D.hx=p.sx;add(p,`под ручку −${k} мм ${({T:'сверху',B:'снизу',L:'слева',R:'справа',Z:'сбоку'})[e]}`)});
  // пересчёт фурнитуры
  c.hw=c.hw.filter(h=>h.n!=='Ручка'&&h.n!=='Профиль-ручка');
  if(!L2){const nm=Object.values(HINGES);c.hw=c.hw.filter(h=>!nm.includes(h.n))}
  FR.forEach(p=>{const D=p.door,o=m.fo&&m.fo[p.key]||{};if(!L2&&D.hx!==undefined&&!D.nh){p.fam=famOf(m,G,p);const n=+o.hn||hingeN(p.sy,p.sx,p.T).n;p.hn=n;const a=HART[p.fam]&&HART[p.fam][p.arm];HW(`${HINGES[p.fam]}, ${ARM[p.arm||'full']}`,n,a?'арт. '+a:'')}
    if(p.hty==='none'||!p.hty||D.down&&!D.last)return;const h=hdInfo(G,p.hd);if(p.hty==='profile'){const l=p.he==='T'||p.he==='B'?(p.or==='R'?p.sz:p.sx):slEd(p);HW(hdName(h),r1(l/1000),'м')}else HW(hdName(h),1)});
  if(m.wr&&FR.some(p=>p.needZ)&&FR.some(p=>p.needZ&&p.fam&&!/^(b155|b170|s165)$/.test(p.fam)))c.warn.push('За распашной дверью выдвижные ящики: нужна петля без выступа 155° или 165°, иначе ящик заденет дверь')}

// ---------- купе как общие детали проекта
function slGen(S,PR,GEN,hw,warn){const G=PR.G,HW=(n,q,note='')=>hw.push({n,q,note});
  PR.L.runs.filter(r=>r.sl).forEach(r=>{const os=r.ms.map(m=>PR.mods.find(o=>o.m===m)).sort((a,b)=>a.X-b.X),d0=os[0].c.d,X=os[0].X,Wd=os.reduce((s,o)=>s+o.wd,0),H=Math.min(...os.map(o=>o.c.d.H)),t=d0.t,D=Wd-2*t,Ho=H-2*t,q=slCalc(G,r.sl,D,Ho),Y=q.S,y0=d0.y0+t,zf=d0.bt+d0.dc,nm=`Купе ${r.no||''}`.trim();
    if(os.some(o=>Math.abs(o.c.d.H-d0.H)>.5||Math.abs(o.c.d.dc-d0.dc)>.5))warn.push('Купе: у секций разная высота или глубина, двери так не поедут. Сделайте секции одинаковыми');
    if(os.some((o,i)=>i&&Math.abs(o.X-os[i-1].X-os[i-1].wd)>.6))warn.push('Купе: между секциями есть щель');
    if(q.d>1200)warn.push(`Дверь купе ${q.d} мм шире 1200: добавьте створку`);if(q.d<400)warn.push(`Дверь купе ${q.d} мм уже 400: уберите створку`);
    if(Y.th!==G.ft&&Y.th===10)warn.push('Купе: полотно из плиты 10 мм. В раскрое оно идёт отдельным листом 10 мм');
    for(let i=0;i<q.N;i++){const mir=(r.sl.fill||[])[i]==='m',zc=zf-25-(q.tr[i]?42:0),pr=Y.pr,ox=(q.d-q.pw)/2,oy=(q.h-q.ph)/2,sub=[];if(pr){[0,q.d-pr].forEach(x=>sub.push({x:x-ox,y:-oy,z:-6,sx:pr,sy:q.h,sz:Y.th+12,k:'metal'}));if(q.S.rl)[0,1].forEach(z=>sub.push({x:pr-ox,y:z?q.h-oy-Math.min(30,oy+4):-oy,z:-4,sx:q.d-2*pr,sy:Math.min(30,oy+4),sz:Y.th+8,k:'metal'}))}
      const g={key:`sld${r.gid}_${i}`,name:`Полотно купе ${i+1}`,mat:'f',code:os[0].m.own&&os[0].m.own.f||G.mat.f,w:r.w,X:r1(X+t+q.x[i]+ox),x:0,y:r1(y0+6+oy),z:r1(zc-Y.th/2),sx:q.pw,sy:q.ph,sz:Y.th,L:q.ph,B:q.pw,T:Y.th,e:Y.pr?[0,0,0,0]:[1,1,1,1],note:Y.pr?`в профиль, створка ${q.d}×${q.h}`:`створка ${q.d}×${q.h}`,or:'F',sub,gid:r.gid,mir,dx:0};
      const mv=q.d-Y.Z;g.dx=q.N===4?(i===0?mv:i===1?-mv:i===2?mv:-mv):i===0?mv:-mv;
      if(mir){g.buy=1;g.note=`зеркало 4 мм, створка ${q.d}×${q.h}`;HW('Зеркало 4 мм для купе',1,`${r1(q.pw-4)}×${q.ph} мм`)}
      if(S.edge&&S.edge[g.key])g.e=S.edge[g.key];GEN.push(g)}
    [[y0+Ho-38,38],[y0,6]].forEach(([y,h],i)=>GEN.push({key:`slt${r.gid}_${i}`,vis:'metal',tr:1,w:r.w,X:r1(X+t),x:0,y:r1(y),z:zf-92,sx:D,sy:h,sz:88}));
    HW(`Купе ${Y.n}: верхний трек`,r1(D/1000),'м');HW(`Купе ${Y.n}: нижний трек`,r1(D/1000),'м');HW(`Купе ${Y.n}: комплект роликов на створку`,q.N,`створка ${q.d}×${q.h} мм`);if(Y.pr)HW(`Купе ${Y.n}: профиль-ручка`,q.N*2,`${q.h} мм`);if(Y.rl)HW(`Купе ${Y.n}: планки верх и низ`,q.N*2,`${r1(q.d-Y.rl)} мм`);HW('Купе: щётка (шлегель)',r1(q.N*2*q.h/1000),'м');
    if(!Y.ok&&!(G.slOv&&G.slOv[r.sl.sys]))warn.push(`Купе «${Y.n}»: вычеты примерные, сверьте с картой своей системы`)})}

// ---------- объединить и разделить
function wrSplit(m,c){const S2=wrSec(m),t=c.d.t,n=S2.length;if(n<2)return null;const e=[0].concat(c.bnd.filter(b=>b.k==='v'&&b.sp===null).sort((a,b)=>a.x-b.x).map(b=>r1(b.x+t/2)),m.W);
  return S2.map((s,i)=>{const q=JSON.parse(JSON.stringify(Object.assign({},m,{sec:[Object.assign({},s,{w:null})]})));q.id=uid();q.W=r1(e[i+1]-e[i]);q.name=`Секция ${i+1}`;q.edge={};delete q.fo;return q})}
function wrMerge(ms,cs,G){const m=JSON.parse(JSON.stringify(ms[0])),W=r1(ms.reduce((s,q)=>s+q.W,0)),lim=2800-2*G.trim,t=cs[0].d.t;if(W-2*t>lim)return{err:`Целиком не выйдет: дно было бы ${r1(W-2*t)} мм, а из листа выходит до ${lim} мм`};
  m.id=uid();m.W=W;m.name=ms.length>1?'Шкаф целый':m.name;m.edge={};delete m.fo;m.sec=[];ms.forEach((q,i)=>{const cx=cs[i].cells;wrSec(q).forEach((s,j)=>{const z=cx.find(e=>e.p===j+'.0'),n=JSON.parse(JSON.stringify(s));n.w=r1(z.x1-z.x0);if(!n.fd&&q.fd)n.fd=q.fd;m.sec.push(n)})});
  let b=0;m.sec.forEach((s,i)=>{if(s.w>m.sec[b].w)b=i});m.sec[b].w=null;return{m}}
// сдвиг границы между ячейками или секциями
// низ каждой полки от низа ячейки; q.fy = доли высоты, если полки двигали вручную
function wrShY(q,hh,t){const n=Math.max(1,+q.n||1),g=(hh-n*t)/(n+1);if(q.fy&&q.fy.length===n){const Y=q.fy.map(f=>f*hh);if(Y.every((y,j)=>y>=(j?Y[j-1]+t+20:20))&&Y[n-1]<=hh-t-20)return Y}return Array.from({length:n},(_,j)=>g*(j+1)+t*j)}
function wrMove(m,c,b,pos){if(b.k==='s'){const q=wrCell(m,b.p),Y=b.Y.slice(),lo=b.j?Y[b.j-1]+b.t+40:40,hi=(b.j<b.n-1?Y[b.j+1]:b.hh)-b.t-40;if(hi<lo)return;Y[b.j]=Math.max(lo,Math.min(hi,pos-b.y0));q.fy=Y.map(y=>y/b.hh);return}const col=b.k==='v',arr=col?(b.sp===null?wrSec(m):wrCell(m,b.sp).sec):wrStack(m,b.sp).it,pre=col?(b.sp===null?'':b.sp+'.'):b.sp+'.';
  const cur=arr.map((_,j)=>{const z=c.cells.find(e=>e.p===(col?pre+j+'.0':pre+j));return col?z.x1-z.x0:z.y1-z.y0}),mn=col?100:60;let dl=pos-(col?b.x:b.y);dl=Math.max(mn-cur[b.i],Math.min(cur[b.i+1]-mn,dl));if(cur[b.i]+cur[b.i+1]<2*mn)return;
  if(!col){const h0=cur[b.i],h1=cur[b.i+1],A=arr[b.i],B=arr[b.i+1];if(A.fy)A.fy=A.fy.map(f=>f*h0/(h0+dl));if(B.fy)B.fy=B.fy.map(f=>(f*h1-dl)/(h1-dl))}
  cur[b.i]=r1(cur[b.i]+dl);cur[b.i+1]=r1(cur[b.i+1]-dl);const key=col?'w':'h';arr.forEach((q,j)=>q[key]=r1(cur[j]));let f=-1;arr.forEach((q,j)=>{if(j!==b.i&&j!==b.i+1&&(f<0||cur[j]>cur[f]))f=j});arr[f<0?b.i+1:f][key]=null}
