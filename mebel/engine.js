// Расчётное ядро: шкаф -> детали, расстановка по стенам, раскрой. Все размеры в мм.
const APPL={oven:1,micro:1,niche:1};
const DOORS={doorL:1,doorR:1,door2:1,lift:1,open:1,fridge:1};
const ROWN={doorL:'Дверь, петли слева',doorR:'Дверь, петли справа',door2:'Двойная дверь',lift:'Подъёмный фронт',drawer:'Ящик выдвижной',cargo:'Карго / бутылочница',fixed:'Глухая панель',open:'Открытая секция',oven:'Духовка (ниша)',micro:'Микроволновка (ниша)',niche:'Пустая ниша',fridge:'Встроенный холодильник'};
const r1=v=>Math.round(v*10)/10;
const nn=(a,b)=>(a===null||a===undefined||a===''||Number.isNaN(a))?b:a;

function defaults(){return{
 name:'Моя кухня',shape:'one',corner:'L',LA:3000,LB:2200,LC:2200,
 roomH:2600,legs:100,lowH:720,wt:38,splash:600,upH:900,topP:80,ceil:0,auto:'ceil',
 lowD:600,upD:320,lowMinus:50,upMinus:0,fInc:true,bInc:false,
 t:18,ft:20,bt:3,dt:16,shelfBack:20,shelfGap:1,
 gapS:4,gapT:2,gapB:2,gapM:3,cornerP:40,
 plOn:true,plMinus:true,plM:7,plSet:50,plMat:'f',topPSet:0,
 topMode:'planks',plankW:100,wtOn:true,wtD:600,
 fill:{lowL:true,lowR:true,upL:true,upR:true},fillT:18,fillH:'front',fillD:'120',fillDv:120,fillMat:'c',
 sys:'legra',sysH:'auto',hinge:'b110',lift:'hktop',handle:'bar',
 mat:{c:'0110 SM',f:'U702 ST9',u:'W1000 ST9',b:'HDF-0101',d:'0110 SM',w:'H1180 ST37'},
 grainF:'v',rot:true,kerf:4,trim:10,minRest:100,
 ledUnder:true,ledUnderP:20,custom:[],sysOv:{},
 hgrUp:'c806',hgrLow:'c807',cam:{},camCut:true,tip:'',tipM:'bore',tipY:100,
 handleU:'',dropU:0,hsLow:'side',hsUp:'side',hsTall:'side',hdOv:{},slOv:{},legF:90,legB:60,legS:50,dr:typeof DR0==='undefined'?null:JSON.parse(JSON.stringify(DR0))}}
// Ножки Häfele AXILO 78: монтажная высота, регулировка от/до, артикул
const AXILO=[[60,53,80,'637.76.351'],[80,70,100,'637.76.352'],[100,90,120,'637.76.353'],[125,115,145,'637.76.354'],[150,140,170,'637.76.355'],[200,190,220,'637.76.357']];
const axilo=h=>AXILO.filter(a=>h>=a[1]&&h<=a[2]).sort((a,b)=>Math.abs(a[0]-h)-Math.abs(b[0]-h))[0];

let _id=1;const uid=()=>'m'+(Date.now()%1e8).toString(36)+(_id++);
const col=(rows,w=null)=>({w,rows});
const row=(t,o={})=>Object.assign({t,h:null,sh:DOORS[t]&&t!=='fridge'?1:0},o);
// Каталог заготовок
const CAT=[
 {g:'Нижние',id:'l1',n:'Нижний, одна дверь',m:{lvl:'low',W:450,cols:[col([row('doorL')])]}},
 {g:'Нижние',id:'l2',n:'Нижний, двойная дверь',m:{lvl:'low',W:800,cols:[col([row('door2')])]}},
 {g:'Нижние',id:'ld3',n:'Нижний, 3 ящика',m:{lvl:'low',W:600,cols:[col([row('drawer',{h:283}),row('drawer',{h:283}),row('drawer')])]}},
 {g:'Нижние',id:'ld2',n:'Нижний, 2 больших ящика',m:{lvl:'low',W:800,cols:[col([row('drawer'),row('drawer')])]}},
 {g:'Нижние',id:'ldd',n:'Ящик сверху и дверь',m:{lvl:'low',W:600,cols:[col([row('doorL'),row('drawer',{h:140})])]}},
 {g:'Нижние',id:'lmix',n:'Две секции: дверь и ящики',m:{lvl:'low',W:900,cols:[col([row('doorL')]),col([row('drawer'),row('drawer'),row('drawer',{h:140})])]}},
 {g:'Нижние',id:'sink',n:'Под мойку',m:{lvl:'low',W:600,sink:true,sk:{id:'own'},back:false,topMode:'planks',cols:[col([row('door2',{sh:0})])]}},
 {g:'Нижние',id:'ovl',n:'Под духовку',m:{lvl:'low',W:600,topMode:'planks',back:false,oven:true,cols:[col([row('fixed'),row('oven',{h:595})])]}},
 {g:'Нижние',id:'dw60',n:'Посудомойка 60',m:{lvl:'low',W:600,dw:60,cols:[col([row('fixed')])]}},
 {g:'Нижние',id:'dw45',n:'Посудомойка 45',m:{lvl:'low',W:450,dw:45,cols:[col([row('fixed')])]}},
 {g:'Нижние',id:'cargo',n:'Бутылочница',m:{lvl:'low',W:200,cols:[col([row('cargo')])]}},
 {g:'Нижние',id:'lopen',n:'Открытый с полками',m:{lvl:'low',W:300,cols:[col([row('open',{sh:2})])]}},
 {g:'Угловые',id:'cl',n:'Нижний угловой Г-образный',m:{lvl:'low',W:900,WB:900,corner:'L',topMode:'full',cols:[col([row('doorR')])]}},
 {g:'Угловые',id:'clf',n:'Нижний угловой, двойной складной фронт',m:{lvl:'low',W:900,WB:900,corner:'L',cf:'fold1',topMode:'full',cols:[col([row('doorR')])]}},
 {g:'Угловые',id:'cb',n:'Нижний угловой прямой (слепой)',m:{lvl:'low',W:1100,corner:'blind',cols:[col([row('doorR')])]}},
 {g:'Угловые',id:'cul',n:'Верхний угловой Г-образный',m:{lvl:'up',W:600,WB:600,corner:'L',cols:[col([row('doorR',{sh:2})])]}},
 {g:'Угловые',id:'culf',n:'Верхний угловой, двойной складной фронт',m:{lvl:'up',W:650,WB:650,corner:'L',cf:'fold1',cols:[col([row('doorR',{sh:2})])]}},
 {g:'Угловые',id:'cud',n:'Верхний угловой скошенный',m:{lvl:'up',W:600,WB:600,corner:'diag',cols:[col([row('doorR',{sh:2})])]}},
 {g:'Угловые',id:'cub',n:'Верхний угловой прямой (слепой)',m:{lvl:'up',W:700,corner:'blind',cols:[col([row('doorR',{sh:2})])]}},
 {g:'Скруглённые',id:'rlo',n:'Нижний торец, открытые полки',m:{lvl:'low',W:300,topMode:'full',rd:{type:'end',R:250,door:'open'},cols:[col([row('open',{sh:2})])]}},
 {g:'Скруглённые',id:'rlb',n:'Нижний торец, гнутая дверь',m:{lvl:'low',W:400,topMode:'full',rd:{type:'end',R:300,door:'bent'},cols:[col([row('doorL')])]}},
 {g:'Скруглённые',id:'rlw',n:'Нижний, выпуклые двери',m:{lvl:'low',W:800,topMode:'full',rd:{type:'bow',s:70,door:'bent'},cols:[col([row('doorL')])]}},
 {g:'Скруглённые',id:'rlv',n:'Нижний, вогнутые двери',m:{lvl:'low',W:800,topMode:'full',rd:{type:'cave',s:60,door:'bent'},cols:[col([row('doorL')])]}},
 {g:'Скруглённые',id:'rlc',n:'Нижний угловой, вогнутая дверь',m:{lvl:'low',W:900,WB:900,corner:'diag',cc:true,topMode:'full',cols:[col([row('doorR')])]}},
 {g:'Скруглённые',id:'rld',n:'Нижний угловой скошенный',m:{lvl:'low',W:900,WB:900,corner:'diag',topMode:'full',cols:[col([row('doorR')])]}},
 {g:'Скруглённые',id:'ruo',n:'Верхний торец, открытые полки',m:{lvl:'up',W:300,rd:{type:'end',R:250,door:'open'},cols:[col([row('open',{sh:2})])]}},
 {g:'Скруглённые',id:'rub',n:'Верхний торец, гнутая дверь',m:{lvl:'up',W:380,rd:{type:'end',R:300,door:'bent'},cols:[col([row('doorL',{sh:2})])]}},
 {g:'Скруглённые',id:'rug',n:'Верхний торец, гнутое стекло',m:{lvl:'up',W:380,rd:{type:'end',R:300,door:'bent'},cols:[col([row('doorL',{sh:2,glass:true,gf:'mdf'})])]}},
 {g:'Скруглённые',id:'ruw',n:'Верхний, выпуклые двери',m:{lvl:'up',W:800,rd:{type:'bow',s:60,door:'bent'},cols:[col([row('doorL',{sh:2})])]}},
 {g:'Скруглённые',id:'ruc',n:'Верхний угловой, вогнутая дверь',m:{lvl:'up',W:600,WB:600,corner:'diag',cc:true,cols:[col([row('doorR',{sh:2})])]}},
 {g:'Скруглённые',id:'rto',n:'Высокий торец с полками',m:{lvl:'tall',W:350,topMode:'full',rd:{type:'end',R:300,door:'open'},cols:[col([row('open',{sh:5})])]}},
 {g:'Скруглённые',id:'rtb',n:'Высокий торец, гнутая дверь',m:{lvl:'tall',W:450,topMode:'full',rd:{type:'end',R:350,door:'bent'},cols:[col([row('doorL',{sh:4})])]}},
 {g:'Барная стойка',id:'bar1',n:'Стойка на трубе, полукруг',m:{lvl:'low',W:600,bar:{len:1500,end:'semi',sup:'leg'},cols:[]}},
 {g:'Барная стойка',id:'bar2',n:'Стойка на панелях, углы скруглены',m:{lvl:'low',W:600,bar:{len:1500,end:'round',R:150,sup:'panel'},cols:[]}},
 {g:'Барная стойка',id:'bar3',n:'Высокая барная, 1100 мм',m:{lvl:'low',W:450,H:1100,bar:{len:1500,end:'semi',sup:'leg'},cols:[]}},
 {g:'Барная стойка',id:'bar4',n:'Островная, скруглена с двух сторон',m:{lvl:'low',W:800,bar:{len:1600,z0:1500,end:'semi',end2:1,sup:'panel'},cols:[]}},
 {g:'Верхние',id:'u1',n:'Верхний, одна дверь',m:{lvl:'up',W:450,cols:[col([row('doorL',{sh:2})])]}},
 {g:'Верхние',id:'u2',n:'Верхний, двойная дверь',m:{lvl:'up',W:800,cols:[col([row('door2',{sh:2})])]}},
 {g:'Верхние',id:'ugl',n:'Витрина, стекло в рамке',m:{lvl:'up',W:450,cols:[col([row('doorL',{sh:2,glass:true,gf:'mdf'})])]}},
 {g:'Верхние',id:'uga',n:'Витрина, алюминиевая рамка',m:{lvl:'up',W:800,cols:[col([row('door2',{sh:2,glass:true,gf:'alu',gc:'g'})])]}},
 {g:'Верхние',id:'ulift',n:'Верхний, подъёмный фронт',m:{lvl:'up',W:800,cols:[col([row('lift',{sh:1})])]}},
 {g:'Верхние',id:'uopen',n:'Верхний открытый с полками',m:{lvl:'up',W:300,cols:[col([row('open',{sh:2})])]}},
 {g:'Верхние',id:'uhood',n:'Над вытяжкой',m:{lvl:'up',W:600,H:400,hood:true,cols:[col([row('lift',{sh:0})])]}},
 {g:'Плита и вытяжка',id:'hbi',n:'Нижний под индукцию, 3 ящика',m:{lvl:'low',W:600,topMode:'back',hob:{id:'Bosch|PUE611BB5E'},cols:[col([row('drawer',{h:283}),row('drawer',{h:283}),row('drawer')])]}},
 {g:'Плита и вытяжка',id:'hbg',n:'Нижний под газовую, 2 двери',m:{lvl:'low',W:600,topMode:'back',hob:{id:'Bosch|PCP6A5B90'},cols:[col([row('door2')])]}},
 {g:'Плита и вытяжка',id:'hbv',n:'Нижний под индукцию с вытяжкой',m:{lvl:'low',W:800,topMode:'back',hob:{id:'Bosch|PVS811B16E'},cols:[col([row('drawer'),row('fixed',{h:283})])]}},
 {g:'Плита и вытяжка',id:'hbo',n:'Духовка и варочная сверху',m:{lvl:'low',W:600,topMode:'planks',back:false,oven:true,hob:{id:'Bosch|PUE611BB5E'},cols:[col([row('fixed'),row('oven',{h:595})])]}},
 {g:'Плита и вытяжка',id:'hdt',n:'Верхний с телескопической вытяжкой',m:{lvl:'up',W:600,hood:true,hd:{id:'Bosch|DFT63AC50'},cols:[col([row('door2',{sh:1,shY:[450]})])]}},
 {g:'Плита и вытяжка',id:'hdi',n:'Верхний со встроенной вытяжкой',m:{lvl:'up',W:600,hood:true,hd:{id:'Faber|Inka Smart HCS 52'},cols:[col([row('door2',{sh:1,shY:[450]})])]}},
 {g:'Плита и вытяжка',id:'hgd',n:'Вытяжка каминная',m:{lvl:'up',kind:'gap',W:600,hd:{id:'Bosch|DWB66DM50'}}},
 {g:'Плита и вытяжка',id:'hgs',n:'Вытяжка наклонная',m:{lvl:'up',kind:'gap',W:600,hd:{id:'Bosch|DWK67CM60'}}},
 {g:'Плита и вытяжка',id:'hgt',n:'Вытяжка труба у стены',m:{lvl:'up',kind:'gap',W:600,hd:{id:'Amica|OKC4441BO'}}},
 {g:'Плита и вытяжка',id:'hgi',n:'Вытяжка подвесная (островная)',m:{lvl:'up',kind:'gap',W:600,hd:{id:'Akpo|WK-10 Isla Balmera 800'}}},
 {g:'Пеналы',id:'t1',n:'Пенал с полками',m:{lvl:'tall',W:600,topMode:'full',cols:[col([row('doorL',{h:717,sh:1}),row('doorL',{sh:3})])]}},
 {g:'Пеналы',id:'tfi',n:'Пенал под встроенный холодильник',m:{lvl:'tall',W:600,topMode:'full',back:false,fr:{w:560,h:1780,d:550,split:717},link:true,cols:[col([row('fridge',{h:1780}),row('door2',{sh:0})])]}},
 {g:'Мойки и холодильники',id:'sk8',n:'Мойка: две чаши, шкаф 80',m:{lvl:'low',W:800,sink:true,back:false,topMode:'planks',sk:{id:'Blanco|LEXA 8'},cols:[col([row('door2',{sh:0})])]}},
 {g:'Мойки и холодильники',id:'skw',n:'Мойка: чаша и крыло, шкаф 60',m:{lvl:'low',W:600,sink:true,back:false,topMode:'planks',sk:{id:'Blanco|METRA XL 6 S'},cols:[col([row('door2',{sh:0})])]}},
 {g:'Мойки и холодильники',id:'sku',n:'Мойка подстольная, шкаф 60',m:{lvl:'low',W:600,sink:true,back:false,topMode:'planks',sk:{id:'Blanco|SUBLINE 500-U'},cols:[col([row('door2',{sh:0})])]}},
 {g:'Мойки и холодильники',id:'frf',n:'Холодильник без шкафа',m:{lvl:'low',kind:'gap',W:620,ref:{id:'Samsung|RB38C635ES9'}}},
 {g:'Мойки и холодильники',id:'frs',n:'Side-by-Side без шкафа',m:{lvl:'low',kind:'gap',W:940,ref:{id:'LG|GSXV91BSAE'}}},
 {g:'Мойки и холодильники',id:'tfs',n:'Side-by-Side в нише со шкафом сверху',m:{lvl:'tall',W:970,topMode:'full',back:false,free:true,fr:{w:913,h:1790,d:735,air:10,up:50},ref:{id:'LG|GSXV91BSAE'},link:true,cols:[col([row('niche'),row('door2',{sh:0})])]}},
 {g:'Мойки и холодильники',id:'tfm',n:'Многодверный в нише со шкафом сверху',m:{lvl:'tall',W:970,topMode:'full',back:false,free:true,fr:{w:912,h:1779,d:723,air:10,up:50},ref:{id:'Samsung|RF59A70T4S9'},link:true,cols:[col([row('niche'),row('door2',{sh:0})])]}},
 {g:'Мойки и холодильники',id:'tf7',n:'Встроенный широкий 70 см',m:{lvl:'tall',W:750,topMode:'full',back:false,fr:{w:710,h:1940,d:550,split:717},ref:{id:'Samsung|BRB38G705DWW'},link:true,cols:[col([row('fridge',{h:1940}),row('door2',{sh:0})])]}},
 {g:'Мойки и холодильники',id:'tfd',n:'Встроенный двойной: холодильник и морозильник',m:{lvl:'tall',W:1200,topMode:'full',back:false,fr:{w:560,h:1780,d:550,split:717},ref:{id:'Liebherr|IXRF 5100 (холодильник + морозильник)'},link:true,cols:[col([row('fridge',{h:1780}),row('doorL',{sh:0})]),col([row('fridge',{h:1780}),row('doorR',{sh:0})])]}},
 {g:'Мойки и холодильники',id:'ful',n:'Холодильник под столешницу',m:{lvl:'low',W:600,dw:60,fru:true,ref:{id:'Bosch|KUL15AFF0G'},cols:[col([row('fixed')])]}},
 {g:'Пеналы',id:'tff',n:'Под отдельный холодильник',m:{lvl:'tall',W:640,topMode:'full',back:false,free:true,ref:{id:'own'},fr:{w:595,h:1850,d:650,air:10,up:50},link:true,cols:[col([row('niche'),row('door2',{sh:0})])]}},
 {g:'Пеналы',id:'tov',n:'Пенал: духовка и микроволновка',m:{lvl:'tall',W:600,topMode:'full',back:true,ov:{on:true,w:560,h:595},mw:{on:true,w:560,h:380},link:true,cols:[col([row('drawer',{h:283}),row('drawer',{h:283}),row('oven',{h:595}),row('micro',{h:380}),row('doorL',{sh:1})])]}},
 {g:'Спальня и ванная',id:'wcl',n:'Угловой гардеробный Г-образный',m:{lvl:'tall',W:900,WB:900,H:2400,D:600,minus:0,corner:'L',asm:'up',topMode:'full',cols:[col([row('open',{sh:4})])]}},
 {g:'Спальня и ванная',id:'war',n:'Шкаф для одежды',m:{lvl:'tall',W:1000,topMode:'full',asm:'up',cols:[col([row('door2',{sh:1,shY:[1250],rod:true,inn:2,innH:200})])]}},
 {g:'Спальня и ванная',id:'war2',n:'Шкаф с полками',m:{lvl:'tall',W:500,topMode:'full',asm:'up',cols:[col([row('doorL',{sh:5})])]}},
 {g:'Спальня и ванная',id:'night',n:'Прикроватная тумба',m:{lvl:'low',W:450,H:450,D:420,minus:0,legs:40,topMode:'full',free2:true,plinth:false,cols:[col([row('drawer'),row('drawer')])]}},
 {g:'Спальня и ванная',id:'dres',n:'Комод, 4 ящика',m:{lvl:'low',W:900,H:850,D:450,minus:0,legs:40,topMode:'full',free2:true,plinth:false,cols:[col([row('drawer'),row('drawer'),row('drawer'),row('drawer')])]}},
 {g:'Спальня и ванная',id:'van',n:'Подвесная тумба в ванную',m:{lvl:'low',W:800,H:500,D:460,minus:0,legs:300,hang:true,topMode:'planks',free2:true,plinth:false,cols:[col([row('drawer'),row('drawer')])]}},
 {g:'Спальня и ванная',id:'rack',n:'Стеллаж открытый',m:{lvl:'tall',W:800,D:350,minus:0,topMode:'full',asm:'up',cols:[col([row('open',{sh:5})])]}},
 {g:'Другое',id:'plank',n:'Планка 18 мм (форматка)',m:{lvl:'low',kind:'plank',W:18}},
 {g:'Другое',id:'plankU',n:'Планка 18 мм вверху',m:{lvl:'up',kind:'plank',W:18}},
 {g:'Другое',id:'fil',n:'Доборная планка на фасад',m:{lvl:'low',kind:'filler',W:50}},
 {g:'Другое',id:'filU',n:'Доборная планка на фасад, вверху',m:{lvl:'up',kind:'filler',W:50}},
 {g:'Другое',id:'gap',n:'Пустое место внизу (плита, стиралка)',m:{lvl:'low',kind:'gap',W:600,wtOver:false}},
 {g:'Другое',id:'gapU',n:'Пустое место вверху (окно, вытяжка)',m:{lvl:'up',kind:'gap',W:600}}
];
const catM=id=>{const c=CAT.find(x=>x.id===id);const m=JSON.parse(JSON.stringify(c.m));return Object.assign({id:uid(),type:id,name:c.n,kind:'cab',edge:{},led:{},ledD:false},c.m.kind==='plank'?{pl2:1}:{},m)};

function heights(G){ // общий расчёт по высоте, одно поле подгоняется
  const keys=['legs','lowH','wt','splash','upH','topP','ceil'];const h={};
  keys.forEach(k=>h[k]=+G[k]||0);
  const sum=keys.reduce((s,k)=>s+(k===G.auto?0:h[k]),0);
  const rest=r1(G.roomH-sum);h.bal=0;
  if(keys.includes(G.auto)){h[G.auto]=Math.max(0,rest);h.bal=Math.min(0,rest)}else h.bal=rest;
  h.upY=h.legs+h.lowH+h.wt+h.splash;h.tallH=h.upY+h.upH-h.legs;h.keys=keys;return h}

function sysOf(G,id){const s=SYS0[id]||SYS0.legra,e=s.eb?Math.max(8,s.eb-(+G.t||16)):0;return Object.assign({},s,e?{bw:r1(2*e+s.ebB),rw:r1(2*e+s.ebR)}:{},G.sysOv&&G.sysOv[id]||{})}
function decor(G,code){return (G.custom||[]).find(d=>d.code===code)||DMAP[code]||DECORS[0]}

// ---------- планка (форматка): высота по соседу, свои размеры, отступы ----------
const PNB=new WeakMap(); // соседи планки слева и справа, ставит layout()
const has1=v=>v!==null&&v!==undefined&&v!=='';
function plNb(S){['A','B','C'].forEach(w=>{const I=S.items[w];if(!I)return;['low','up'].forEach(l=>{const a=I[l]||[];a.forEach((m,i)=>{if(m.kind!=='plank')return;
  const go=d=>{for(let j=i+d;j>=0&&j<a.length;j+=d)if(a[j].kind==='cab'||a[j].kind==='filler')return a[j].kind==='cab'?a[j]:null;
    if(l==='up'){const t=I.low||[],c=t.findIndex(x=>x.kind==='cab'&&x.lvl!=='tall');const q=t.filter((x,k)=>x.kind==='cab'&&x.lvl==='tall'&&(c<0||(d>0?k>c:k<c)));return d>0?q[0]||null:q[q.length-1]||null}
    return null};
  PNB.set(m,{L:go(-1),R:go(1)})})})})}
function plG(m,G){const h=heights(G),d=mdims({lvl:m.lvl,W:m.W,cols:[]},G),nb=PNB.get(m)||{},md=m.ph||G.fillH,warn=[];
  let n=null;if(md==='L'||md==='R'){n=nb[md]||null;if(!n)warn.push(`${md==='L'?'Слева':'Справа'} от планки нет шкафа, высота взята обычная`)}
  const q=n?mdims(n,G):d,fr=q.front;let a=q.y0-(n&&n.free?q.legs:0),b=q.y0+q.H;
  if(md==='front'){a+=d.gB;b-=d.gT}else if(md==='floor'&&m.lvl!=='up')a=0;
  if(n&&m.lvl==='up')a=Math.max(a,h.upY);
  const fl=has1(m.ofl),ce=has1(m.oce),H=has1(m.phv)&&+m.phv>0?+m.phv:null;
  if(fl)a=+m.ofl;if(ce)b=G.roomH-m.oce;if(H){if(fl&&ce)warn.push('Высота посчитана по отступам от пола и потолка, своя высота не учтена');else if(ce)a=b-H;else b=a+H}
  const dep=m.pd||G.fillD,D=has1(m.pdv)&&+m.pdv>0?+m.pdv:null,of=has1(m.ofr),ob=has1(m.obk),base=dep==='full'?fr-G_bt(q):dep==='own'?+G.fillDv:120;
  let z1=of?fr-m.ofr:fr,z0=ob?+m.obk:z1-(D||base);
  if(of&&!ob&&!D&&dep==='full')z0=G_bt(q);
  if(ob&&D){if(of)warn.push('Глубина посчитана по отступам от фасада и от стены, своя глубина не учтена');else z1=z0+D}
  if(z0<-.05)warn.push(`Планка заходит в стену на ${r1(-z0)} мм`);if(a<-.05)warn.push(`Планка ниже пола на ${r1(-a)} мм`);if(b>G.roomH+.05)warn.push(`Планка выше потолка на ${r1(b-G.roomH)} мм`);
  if(m.lvl==='up'&&a<h.upY-h.splash-.5)warn.push('Верхняя планка заходит на нижние шкафы: поставьте такую планку в нижний ряд');
  return{y0:r1(a),y1:r1(b),z0:r1(z0),z1:r1(z1),fr:r1(fr),warn}}
const G_bt=q=>q.bt;
const plHi=(m,G)=>m.kind==='plank'&&m.lvl!=='up'&&plG(m,G).y1>heights(G).upY+.5;
const isT=(m,G)=>m.lvl==='tall'||plHi(m,G);
// ручка шкафа: своя, для верхних отдельная, иначе общая; фасад верхнего ниже дна, чтобы открывать за край
const mHd=(m,G)=>m.hnd||(typeof m.hd==='string'?m.hd:'')||m.lvl==='up'&&G.handleU||G.handle;
const teleHd=m=>!!(m.hd&&typeof m.hd==='object'&&hoodOf(m.hd).t==='tele');
const dropOf=(m,G)=>m.lvl!=='up'||m.kind==='gap'||m.kind==='plank'?0:has1(m.drop)?Math.max(0,+m.drop):teleHd(m)?0:Math.max(0,+G.dropU||0);
// планка у высокого шкафа без нижних рядом: становится высокой, без столешницы. Сторона, где у мойки крыло: туда, где больше места
const WTDP=new WeakMap(),FTALL=new WeakMap(),SKSIDE=new WeakMap(),lowW=m=>m.lvl==='low'&&(m.kind==='cab'&&!m.bar&&!m.free2||m.kind==='gap'&&m.wtOver);
function nbPrep(S){for(const w of'ABC'){const I=S.items[w];if(!I)continue;const a=I.low||[],u=I.up||[];
  const side=(i,d)=>{for(let j=i+d;j>=0&&j<a.length;j+=d){if(a[j].kind==='filler')continue;return a[j]}return null},isT=m=>!!m&&(m.kind==='cab'&&m.lvl==='tall'&&!m.wr&&!m.rd);
  a.forEach((m,i)=>{if(m.kind==='filler'){const l=side(i,-1),r=side(i,1),t=[l,r].find(isT);if(t&&![l,r].some(q=>q&&(lowW(q)||q.kind==='cab'&&q.lvl==='low')))FTALL.set(m,{m:t});else if([l,r].some(q=>q&&q.kind==='gap'&&q.ref)&&[l,r].every(q=>!q||q.kind==='gap'&&q.ref))FTALL.set(m,{m:l&&l.ref?l:r,off:1});else FTALL.delete(m)}
    if(m.sk){const room=d=>{let s=0;for(let j=i+d;j>=0&&j<a.length&&(lowW(a[j])||a[j].kind==='filler'||a[j].kind==='plank');j+=d)s+=+a[j].W||0;return s};SKSIDE.set(m,room(-1)>room(1)?'L':'R')}})}}
function mdims(m,G){
  if(m.kind==='filler'&&FTALL.has(m)&&!FTALL.get(m).off){const q=FTALL.get(m),b=mdims({lvl:'low',kind:'filler',W:m.W,cols:[]},G),z=mdims(q.m,G),y0=q.m.free?0:z.y0;return Object.assign(b,{H:r1(z.y0+z.H-y0),y0,legs:q.m.free?0:z.legs,f0:z.f0,front:z.front,gB:q.m.free?0:z.gB,gT:z.gT,off:q.off})}
  if(m.kind==='plank'){const p=plG(m,G),b=mdims({lvl:m.lvl,W:m.W,cols:[]},G);return Object.assign(b,{H:r1(Math.max(1,p.y1-p.y0)),y0:p.y0,front:p.z1,f0:r1(p.z1-b.ft),pl:p})}
  if(m.bar){const h=heights(G),b=m.bar,H=nn(m.H,r1(h.legs+h.lowH+h.wt)),ln=Math.max(200,+b.len||1500),z0=+b.z0||0,t=nn((m.own||{}).t,G.t);return{sl:0,ends:[true,true],W:m.W,H,D:ln,minus:0,t,ft:G.ft,bt:0,dt:G.dt,dc:ln,legs:0,bk:false,f0:r1(z0+ln),front:r1(z0+ln),y0:0,z0,gS:0,gT:0,gB:0,gM:G.gapM}}
  const h=heights(G),o=m.own||{},low=m.lvl!=='up';
  const t=nn(o.t,G.t),ft=nn(o.ft,G.ft),bt=nn(o.bt,G.bt);
  let D=nn(m.D,low?G.lowD:G.upD);const minus=nn(m.minus,low?G.lowMinus:G.upMinus);
  let W=m.W;
  if(m.link&&m.fr){W=m.free?m.fr.w+2*(m.fr.air||0)+2*t:m.cols&&m.cols.length>1?m.cols.length*m.fr.w+(m.cols.length+1)*t:Math.max(m.fr.w+2*t,596);if(m.free===undefined&&W<600)W=600;
    if(!m.free)D=Math.max(D,m.fr.d+minus+(G.fInc?ft:0)+(G.bInc?bt:0))}
  if(m.link&&(m.ov||m.mw)){let w=0;if(m.ov&&m.ov.on)w=Math.max(w,m.ov.w);if(m.mw&&m.mw.on)w=Math.max(w,m.mw.w);if(w)W=Math.max(600,w+2*t)}
  const legs=nn(m.legs,h.legs);
  const H=nn(m.H,m.lvl==='up'?h.upH:m.lvl==='tall'?h.tallH+h.legs-legs:h.lowH);
  const bk=m.back!==false;
  let fIn=G.fInc,sl=0,ends=[true,true],fF=ft;
  if(m.wr){const x=WCTX.get(m)||{};D=nn(m.D,600);sl=x.sl?+x.sl.dep||100:0;ends=[x.first!==false,x.last!==false];if(x.sl||!(x.fr===undefined?wrFr(m):x.fr)){fIn=false;fF=0}}
  const dc=Math.round(D-nn(m.minus,m.wr?0:minus)-(fIn?ft:0)-(G.bInc&&bk?bt:0));
  const g=m.gap||{};
  return{sl,ends,W,H,D,minus,t,ft,bt,dt:G.dt,dc,legs,bk,f0:bt+dc,front:bt+dc+fF,
    y0:m.lvl==='up'?h.upY+h.upH-H:legs,gS:nn(g.S,G.gapS)/2,gT:nn(g.T,G.gapT),gB:dropOf(m,G)>0?-dropOf(m,G):nn(g.B,G.gapB),gM:nn(g.M,G.gapM)}}

function matOf(m,G,k){const o=m.own||{};
  if(k==='wt')return nn(o.w,G.mat.w);if(k==='c')return nn(o.c,G.mat.c);if(k==='b')return nn(o.b,G.mat.b);if(k==='d')return nn(o.d,G.mat.d);
  return nn(o.f,m.lvl==='up'?G.mat.u:G.mat.f)}

function rowsCalc(rows,H,d){
  const n=rows.length,ap=i=>APPL[rows[i].t];
  const gb=ap(0)?d.t:d.gB,gt=ap(n-1)?d.t:d.gT,gaps=[];
  for(let i=0;i<n-1;i++)gaps.push(ap(i)&&ap(i+1)?d.t:d.gM);
  const av=H-gb-gt-gaps.reduce((a,b)=>a+b,0);
  const fix=rows.reduce((s,r)=>s+(r.h===null?0:+r.h),0),au=rows.filter(r=>r.h===null).length;
  const out=[];let y=gb,rest=av-fix,k=0,err=0;
  if(au){if(rest<au*30)err=au*30-rest}else if(Math.abs(rest)>.5)err=-rest;
  const each=Math.floor(Math.max(30,rest/Math.max(1,au))*2)/2;
  rows.forEach((r,i)=>{let h=r.h;if(h===null){k++;h=k===au?Math.max(30,r1(rest-each*(au-1))):each}
    out.push({y,h:+h,r});y+=+h+(gaps[i]||0)});
  return{L:out,av,err,gb,gt}}

function hingeN(h,w,ft){const kg=h*w*ft*7.2e-7;const a=h<=900?2:h<=1600?3:h<=2000?4:5;const b=kg<=6?2:kg<=12?3:kg<=17?4:5;return{n:Math.max(a,b),kg:r1(kg)}}

// ---------- дуги, стекло, гнутые фасады
const arcP=(cx,cz,r,a0,a1,n=20)=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return[cx+r*Math.cos(a),cz+r*Math.sin(a)]});
const r2=v=>Math.round(v*100)/100,ptsR=P=>P.map(q=>[r2(q[0]),r2(q[1])]).filter((q,i,A)=>!i||Math.hypot(q[0]-A[i-1][0],q[1]-A[i-1][1])>.02);
const plen=P=>P.reduce((a,q,i)=>i?a+Math.hypot(q[0]-P[i-1][0],q[1]-P[i-1][1]):0,0);
const GLK={c:'прозрачное',m:'матовое',g:'графит',b:'бронза',r:'рифлёное'},GLF={mdf:'рамка как фасад',alu:'алюминиевая рамка',alub:'чёрная алюминиевая рамка',none:'цельное стекло без рамки'};
const setGl=(p,r)=>{if(!p||!r||!r.glass)return p;const f=r.gf||'mdf';p.gl={f,c:r.gc||'c',w:f==='none'?0:nn(r.gw,f==='mdf'?70:20)};if(f!=='mdf'){p.buy=1;p.glass=true}return p};
// покупные фасады и стекло: размеры после всех вычетов под ручки и петли
function glFin(m,G,c){const HW=(n,q,note='')=>{const e=c.hw.find(h=>h.n===n&&h.note===note);if(e)e.q=r1(e.q+q);else c.hw.push({n,q,note})},add=(p,s)=>{if(!(p.note||'').includes(s))p.note=p.note?p.note+', '+s:s};
  c.parts.forEach(p=>{const g=p.gl;if(p.or==='C'&&p.key!=='plc'&&p.key!=='tpc'){HW(`${g?`Фасад гнутый со стеклом (${GLF[g.f]}, ${GLK[g.c]})`:'Фасад гнутый'} ${p.rn}`,1,`${p.sy} × ${p.B} по дуге, ${p.T} мм`);add(p,'заказной, '+p.rn);return}
    if(p.or==='C'){HW(p.key==='plc'?'Цоколь гнутый':'Верхний цоколь гнутый',1,`${p.rn}, ${p.sy} × ${p.B} по дуге`);add(p,'гибкий или заказной, '+p.rn);return}if(!g)return;const B=p.or==='R'?p.sz:p.sx,L=p.sy;
    if(g.f==='mdf'){const w=r1(B-2*g.w),h=r1(L-2*g.w);if(w<40||h<40){c.warn.push(`${p.name}: рамка ${g.w} мм слишком широкая, стеклу не остаётся места`);return}add(p,`окно ${w}×${h}, рамка ${g.w} мм, четверть под стекло 8 мм`);HW(`Стекло ${GLK[g.c]} 4 мм`,1,`${r1(w+14)} × ${r1(h+14)}`)}
    else if(g.f==='none'){add(p,'стекло 6 мм закалённое, край полированный');HW(`Фасад: стекло ${GLK[g.c]} 6 мм закалённое`,1,`${B} × ${L}, петли для стекла`)}
    else{add(p,`${GLF[g.f]} ${g.w} мм, стекло ${GLK[g.c]}`);HW(`Фасад: ${GLF[g.f]}, стекло ${GLK[g.c]}`,1,`${B} × ${L}, петли под алюминиевую рамку`)}})}
// контур шкафа спереди с отступом внутрь на k: торец, выпуклый, вогнутый
function rdForm(m,d){const q=m.rd,W=d.W,F=d.front;if(q.type==='end'){const R=r1(Math.max(40,Math.min(+q.R||250,W-(q.door==='open'?0:d.ft+2),F)));return{R,F,ct(k){const r=R-k,c=[W-R,F-R];return r>1?[[0,F-k],...arcP(c[0],c[1],r,Math.PI/2,0,22)]:[[0,F-k],[W-k,F-k],[W-k,Math.min(F-R,F-k)]]}}}
  const s=Math.max(5,Math.min(+q.s||60,W*.45,q.type==='cave'?F*.5:1e9)),R=(W*W/4+s*s)/(2*s),bow=q.type==='bow',zc=bow?F+s-R:F-s+R,z=(k,x)=>{const r=bow?R-k:R+k,v=Math.sqrt(Math.max(0,r*r-(x-W/2)**2));return bow?zc+v:zc-v};
  return{R:r1(R),F,s,bow,z,ct:(k,a=0,b=W,n=30)=>Array.from({length:n+1},(_,i)=>{const x=a+(b-a)*i/n;return[x,z(k,x)]})}}
// стойка: контур столешницы и дуги
function barForm(m,d){const b=m.bar,W=d.W,z0=d.z0,z1=d.front,R=b.end==='semi'?W/2:b.end==='round'?Math.max(10,Math.min(+b.R||150,W/2,(z1-z0)/2)):0,two=b.end2?R:0;return{R,two,o:wtOutline(W,z1-z0,R,R,[],two)}}
// контур столешницы: r слева и справа спереди, дуги вдоль фронта, r2 сзади. Точки и отрезки/дуги для чертежа и DXF
function wtOutline(L,B,rl,rr,bows=[],rb=0){const sg=[],ln=(a,b,c,d)=>{if(Math.hypot(a-c,b-d)>.05)sg.push(['l',a,b,c,d])},ar=(cx,cz,r,a0,a1)=>sg.push(['a',cx,cz,r,a0,a1]),q=Math.PI/2;
  ln(0,rb,0,B-rl);if(rl>0)ar(rl,B-rl,rl,2*q,q);let x=rl;bows.forEach(b=>{ln(x,B,b.x0,B);const w=b.x1-b.x0,r=(w*w/4+b.s*b.s)/(2*b.s),cx=(b.x0+b.x1)/2,cz=b.bow?B+b.s-r:B-b.s+r;ar(cx,cz,r,Math.atan2(B-cz,b.x0-cx),Math.atan2(B-cz,b.x1-cx));x=b.x1});
  ln(x,B,L-rr,B);if(rr>0)ar(L-rr,B-rr,rr,q,0);ln(L,B-rr,L,rb);if(rb>0)ar(L-rb,rb,rb,0,-q);ln(L-rb,0,rb,0);if(rb>0)ar(rb,rb,rb,-q,-2*q);
  return{sg,poly:ptsR(sg.flatMap(s=>s[0]==='l'?[[s[1],s[2]],[s[3],s[4]]]:arcP(s[1],s[2],s[3],s[4],s[5],Math.max(10,Math.round(Math.abs(s[5]-s[4])*14))))).filter((p,i,A)=>i||Math.hypot(p[0]-A[A.length-1][0],p[1]-A[A.length-1][1])>.05)}}
// скруглённый шкаф
function calcRd(q){const{m,G,d,P,V,HW,common,mirror,shelfYs,hinge,parts,warn,vis,zones,out}=q,{W,H,t,ft,dc,f0}=d,rd=m.rd,E=rd.type==='end',A=rdForm(m,d),F=A.F,R=A.R,open=rd.door==='open',k=open?0:ft,r=m.cols[0].rows[0],up=(m.asm||(m.lvl==='up'?'up':'low'))==='up',fe=[1,1,1,1];
  const zP=E&&open?0:d.bt,zS=E&&open?t:d.bt,zs=E?F-R:0,side=E&&!open&&zs-zP>60,tail=E&&!side&&!open;
  const plate=(key,name,y,x0,xr,kk,z0,nt)=>{let C;if(E){C=A.ct(kk);const e=C[C.length-1];C=C.filter(c=>c[0]>x0+.5);C=[[x0,F-kk],...C];const X=open||tail?e[0]:xr;C=[...C,...(X!==e[0]?[[X,e[1]]]:[]),[X,z0],[x0,z0]]}else C=[...A.ct(kk,x0,xr),[xr,z0],[x0,z0]];C=ptsR(C);const xs=C.map(c=>c[0]),zz=C.map(c=>c[1]),X0=Math.min(...xs),X1=Math.max(...xs),Z0=Math.min(...zz),Z1=Math.max(...zz);return P(key,name,'c','H',X0,y,Z0,X1-X0,t,Z1-Z0,{poly:C,e:[1,0,0,0],note:nt})};
  const nt=E?`угол R${r1(R-k)}`:`перед по дуге R${r1(A.bow?R-k:R+k)}`,xR=E&&(open||tail)?W:W-t,fz=E?F-k:Math.min(A.z(k,0),A.z(k,t)),y0=up?0:t,hS=H-y0,eS=m.lvl==='up'?[1,0,0,1]:[1,0,0,0];
  if(!up)plate('bottom','Дно скруглённое',0,0,W,k,zP,nt);
  P('sideL','Боковина левая','c','V',0,y0,zP,t,hS,fz-zP,{e:eS});if(side)P('sideR','Боковина правая','c','V',W-t,y0,zP,t,hS,zs-2-zP,{e:eS});else if(!E)P('sideR','Боковина правая','c','V',W-t,y0,zP,t,hS,fz-zP,{e:eS});
  if(up)plate('bottom','Дно скруглённое',0,t,xR,k,zP,nt);plate('top','Верх скруглённый',H-t,t,xR,k,zP,nt);
  if(E&&open)P('back','Задняя стенка из плиты','c','B',t,t,0,W-t,H-2*t,t,{e:[0,0,1,0]});else if(d.bk)P('back','Задняя стенка','b','B',0,0,0,W,H,d.bt);
  const st=E?W-R-20:0,split=E&&!open&&st>=200;if(split)P('mid0','Перегородка','c','V',st-t/2,t,zP,t,H-2*t,f0-zP,{e:[1,0,0,0]});
  const n=+r.sh||0,ys=shelfYs(r,t,H-t,t,n),g=G.shelfGap/2,sb=open?0:G.shelfBack;zones['0_0']={a:t,b:H-t,ys,t,LW:W-2*t};
  ys.forEach((y,i)=>{if(split){P('sh0_0_'+i,'Полка '+(i+1),'c','H',t+g,y,zS,st-t/2-t-2*g,t,f0-zS-sb,{e:[1,0,0,0]});HW('Полкодержатель',4)}
    plate(split?'shr0_0_'+i:'sh0_0_'+i,`Полка скруглённая ${i+1}`,y,split?st+t/2+g:t+g,xR-(E&&(open||tail)?0:g),k+sb,zS,nt);HW('Полкодержатель',4)});
  const fy=d.gB,fh=H-d.gB-d.gT,rn=E?'R'+R:`${A.bow?'выпуклый':'вогнутый'} R${R}`;
  const shell=(key,name,mat,O,I,y,h,T,o)=>{O=ptsR(O);I=ptsR(I);while(O.length<I.length)O.push(O[O.length-1]);while(I.length<O.length)I.push(I[I.length-1]);const N=O.length,C=O.concat(I.slice().reverse()),xs=C.map(c=>c[0]),zz=C.map(c=>c[1]),X0=Math.min(...xs),X1=Math.max(...xs),Z0=Math.min(...zz),Z1=Math.max(...zz);const p=P(key,name,mat,'C',X0,y,Z0,X1-X0,h,Z1-Z0,{poly:C,e:o.e||[0,0,0,0],grp:o.grp,L:h,B:plen(O)});if(p){p.T=T;p.sh=N;p.buy=1;p.rn=o.rn||rn}return p};
  if(!open){
    if(split){const w=r1(st-d.gM/2-d.gS),p=setGl(P('front0_0','Дверь прямая','f','F',d.gS,fy,f0,w,fh,ft,{e:fe,grp:'d0_0'}),r);if(p)p.door={hx:0,rot:-1}}
    if(E){const xa=split?r1(st+d.gM/2):d.gS,ze=d.bt+2,cut=kk=>{const C=A.ct(kk),e=C[C.length-1];return[[xa,F-kk],...C.slice(1),...(tail&&e[1]>ze+1?[[e[0],ze]]:[])]};
      const p=setGl(shell('front0_1','Фасад гнутый','f',cut(0),cut(ft),fy,fh,ft,{grp:'d0_1'}),r);if(p){p.door={hx:0,rot:-1,pz:r1(F-p.z)};p.oe=1;if(p.B>650)warn.push(`Гнутый фасад ${p.B} мм по дуге: широкий, уточните у изготовителя`)}}
    else{const N=+rd.n||(W>500?2:1),w=(W-2*d.gS-(N-1)*d.gM)/N;for(let i=0;i<N;i++){const a=d.gS+i*(w+d.gM),b=a+w,right=N===2?i===1:r.t==='doorR',p=setGl(shell('front0_0'+(N>1?'ab'[i]:''),'Фасад гнутый'+(N>1?i?' правый':' левый':''),'f',A.ct(0,a,b,18),A.ct(ft,a,b,18),fy,fh,ft,{grp:'d0_'+i}),r);if(p){p.door={hx:right?p.sx:0,rot:right?1:-1,pz:r1(A.z(ft/2,right?b:a)-p.z)};p.oe=right?0:1}}}
    if(m.cols.length>1||m.cols[0].rows.length>1)warn.push('За гнутым фасадом программа считает одну дверь на всю высоту')}
  // цоколь по дуге
  const h=heights(G),ps=(key,name,mt,k2,T,y,hh)=>{if(hh<=10)return;let O=A.ct(k2),I=A.ct(k2+T);if(E){const f=C=>{const e=C[C.length-1];return e[1]>zP+1?[...C,[e[0],zP]]:C};O=f(O);I=f(I)}const p=shell(key,name,mt,O,I,y,hh,T,{rn:E?`R${r1(Math.max(0,R-k2))}`:`R${r1(A.bow?R-k2:R+k2)}`});if(p&&mt==='c')p.code=G.mat.c};
  if(m.lvl!=='up'&&!m.hang&&d.legs>0&&G.plOn&&m.plinth!==false){const c=G.plMat==='c';ps('plc','Цоколь гнутый',c?'c':'f',+G.plSet,c?G.t:G.ft,-d.legs,d.legs-(G.plMinus?+G.plM:0))}
  if(h.topP>10&&(m.lvl==='up'||m.lvl==='tall'&&nn(m.H,null)===null))ps('tpc','Цоколь верхний гнутый','f',+G.topPSet,G.ft,H,h.topP);
  common();if(E)vis.filter(v=>v.k==='leg'&&v.x+39>W-R&&v.z+39>F-R).forEach(v=>{const c=Math.max(0,Math.min(R-k-nn(m.ls,G.legS)-25,R-G.plSet-G.ft-48))*.707;v.x=r1(Math.min(v.x,Math.max(W-R+c-39,2)));v.z=r1(Math.min(v.z,F-R+c-39))});
  if(E&&open)HW('Конфирмат / стяжка',n*4);
  out.plan=ptsR(E?[[0,0],...A.ct(0),...(A.ct(0).slice(-1)[0][1]>1?[[W,0]]:[])]:[[0,0],...A.ct(0),[W,0]]);if(E&&rd.sd==='L'){mirror();out.plan=out.plan.map(p=>[r1(W-p[0]),p[1]])}}
// барная стойка: столешница и опоры
function calcBar(q){const{m,G,d,P,V,HW,warn,out}=q,b=m.bar,{W,H,t,z0}=d,T=heights(G).wt||38,B=barForm(m,d),z1=d.front,ln=z1-z0,p=P('btop','Столешница барной стойки','wt','H',0,H-T,z0,W,T,ln,{poly:B.o.poly.map(c=>[c[0],r1(c[1]+z0)]),note:'покупная столешница'});
  if(p){p.buy=1;p.wt=1;p.L=ln;p.B=W;p.sg=B.o.sg.map(s=>s)}const hh=H-T,sup=b.sup||'leg';out.plan=B.o.poly.map(c=>[c[0],c[1]+z0]);out.bar={R:B.R,len:ln};HW(`Столешница ${r1(ln)} × ${r1(W)} × ${T} мм`,1,B.R?`барная, ${b.end==='semi'?'полукруг':'углы'} R${r1(B.R)}`:'барная');
  if(sup==='leg'){const c=Math.max(B.R,120),L=[z1-c];if(ln>1700)L.push(z0+ln*.42);if(b.end2||z0>0)L.push(z0+Math.max(B.two,120));[...new Set(L.map(r1))].forEach(z=>{V(W/2-30,0,z-30,60,hh,60,'inox',{g:'cyl',nm:`Опора Ø60, высота ${r1(hh)} мм`});V(W/2-55,0,z-55,110,6,110,'inox',{g:'cyl'})});HW(`Опора барная Ø60, высота ${r1(hh)} мм`,new Set(L.map(r1)).size);if(!(z0>0))HW('Крепление столешницы к стене или соседнему шкафу',2)}
  else if(sup==='panel'){const w=Math.max(100,W-2*nn(b.in,60)),x=(W-w)/2,L=[z1-Math.max(B.R*.75,100)-t];if(b.end2||z0>0)L.push(z0+Math.max(B.two*.75,100));else L.push(z0+20);L.forEach((z,i)=>P('bp'+(i+1),'Опорная панель '+(i+1),'f','B',x,0,z,w,hh,t,{e:[0,0,1,1],L:hh,B:w}));P('bpl','Царга продольная','f','V',W/2-t/2,hh-150,Math.min(...L)+t,t,150,Math.abs(L[0]-L[1])-t,{e:[1,0,0,0]});HW('Уголок крепления столешницы',6)}
  else{const w=Math.max(100,+b.pt||W*.6);P('bp1','Опорная стенка продольная','f','V',W/2-t/2,0,z0+20,t,hh,ln-20-Math.max(B.R*.6,60)-(z0>0?B.two*.6:0),{e:[1,0,0,0]});HW('Уголок крепления столешницы',6)}
  if(!m.bar.end2&&!(z0>0)&&H>heights(G).upY&&0)warn.push('')}

function calc(m,G){
  if(m.kind==='gap')return{parts:[],hw:[],warn:[],vis:[],d:mdims(m,G)};
  const d=mdims(m,G),{W,H,t,ft,bt,dt,dc,f0}=d,parts=[],hw=[],warn=[],vis=[],zones={},run=[],zb=bt;
  const P=(key,name,mat,or,x,y,z,sx,sy,sz,o={})=>{
    if(sx<=0||sy<=0||sz<=0){warn.push(name+': размер не получается, проверьте ширину и глубину');return null}
    let L,B,T;if(or==='V'){L=sy;B=sz;T=sx}else if(or==='S'){L=sz;B=sy;T=sx}else if(or==='H'){L=sx;B=sz;T=sy}else if(or==='F'){L=sy;B=sx;T=sz}else if(or==='R'){L=sy;B=sz;T=sx}else{L=sx;B=sy;T=sz}
    const p={key,name,mat,code:mat==='x'?'':matOf(m,G,mat),x:r1(x),y:r1(y),z:r1(z),sx:r1(sx),sy:r1(sy),sz:r1(sz),L:r1(o.L||L),B:r1(o.B||B),T:r1(T),grp:o.grp||'body',e:o.e||[0,0,0,0],note:o.note||'',poly:o.poly,ry:o.ry,or};
    if(m.edge&&m.edge[key])p.e=m.edge[key];parts.push(p);return p};
  const V=(x,y,z,sx,sy,sz,k,o={})=>vis.push(Object.assign({x,y,z,sx,sy,sz,k},o));
  const HW=(n,q,note='')=>{const e=hw.find(h=>h.n===n&&h.note===note);if(e)e.q=r1(e.q+q);else hw.push({n,q,note})};
  const fe=[1,1,1,1],res={parts,hw,warn,vis,d,zones,run};
  if(m.bar){calcBar({m,G,d,P,V,HW,warn,out:res});return res}
  if(m.kind==='plank'){
    const p=d.pl;warn.push(...p.warn);P('plank','Планка (форматка)',(m.pm||G.fillMat)==='f'?'f':'c','V',0,0,p.z0,W,r1(p.y1-p.y0),r1(p.z1-p.z0),{e:[1,0,0,0]});
    return{parts,hw,warn,vis,d,zones,run}}
  if(m.kind==='filler'&&FTALL.has(m)&&FTALL.get(m).off){warn.push('Рядом только холодильник без шкафа, планку крепить не к чему. Программа её не делает, это место останется пустым.');return{parts,hw,warn,vis,d,zones,run}}
  if(m.kind==='filler'){P('filler','Планка доборная (фасадная)','f','F',0,d.gB,f0,W,H-d.gB-d.gT,ft,{e:fe,note:'крепить к соседнему шкафу'});return{parts,hw,warn,vis,d,zones,run}}
  if(m.dw){
    const rc=rowsCalc(m.cols[0].rows,H,d);
    rc.L.forEach((q,i)=>{const p=P('front0_'+i,i?'Фронт верхний':m.fru?'Фронт холодильника':'Фронт посудомойки','f','F',d.gS,q.y,f0,W-2*d.gS,q.h,ft,{e:fe,grp:'ddw'});if(p)p.door=m.fru?{hx:p.sx,rot:1,nh:1}:{down:1,y:d.gB,last:i===rc.L.length-1}});
    V(4,0,30,W-8,H-6,f0-40,'steel',{lab:m.fru?'Холодильник':'ПММ '+m.dw});V(12,-d.legs+5,30,W-24,d.legs-5,f0-140,'steel');HW(m.fru?'Встраиваемый холодильник под столешницу':'Встраиваемая посудомойка '+m.dw+' см',1);return{parts,hw,warn,vis,d,zones,run}}

  if(m.rd){calcRd({m,G,d,P,V,HW,common,mirror,shelfYs,parts,warn,vis,zones,out:res});return res}
  const L2=m.corner==='L'||m.corner==='diag',up=(m.asm||(m.lvl==='up'?'up':'low'))==='up';
  const topM0=up||m.corner==='diag'?'full':(m.topMode||G.topMode),topM=m.oven&&topM0==='back'?'top':topM0,pTop=topM==='planks'||topM==='top',pBack=(topM==='planks'||topM==='back')&&!m.oven;const iy1=H-t;
  const eS=m.lvl==='up'?[1,0,0,1]:[1,0,0,0];
  if(L2){
    const WB=m.WB||W,dg=m.corner==='diag',pk=nn(m.cp,G.cornerP);
    const cv=dg&&m.cc,ax=W-f0,az=WB-f0,cva=(c,x1,z1,n=22)=>{const a=ax+c,b=az+c,p0=Math.asin(Math.min(1,Math.max(0,(W-x1)/a))),p1=Math.acos(Math.min(1,Math.max(0,(WB-z1)/b)));return Array.from({length:n+1},(_,i)=>{const p=p0+(p1-p0)*i/n;return[r2(W-a*Math.sin(p)),r2(WB-b*Math.cos(p))]})};
    const poly=(x0,z0,x1,z1,cut)=>cv?[[x0,z0],[x1,z0],...cva(cut,x1,z1),[x0,z1]]:dg?[[x0,z0],[x1,z0],[x1,f0-cut],[f0-cut,z1],[x0,z1]]:[[x0,z0],[x1,z0],[x1,f0-cut],[f0-cut,f0-cut],[f0-cut,z1],[x0,z1]];
    const pol=(key,name,y,x1,z1,cut)=>P(key,name,'c','H',zb,y,zb,x1-zb,t,z1-zb,{poly:poly(zb,zb,x1,z1,cut),e:[1,0,0,0],note:cv?`перед по вогнутой дуге R${r1(ax+cut)}`:dg?`угол срезать: ${r1(x1-f0+cut)}×${r1(z1-f0+cut)}`:`вырез угла ${r1(x1-f0+cut)}×${r1(z1-f0+cut)}`});
    if(up){P('side1','Боковина (стена 1)','c','V',W-t,0,zb,t,H,dc,{e:eS});P('side2','Боковина (стена 2)','c','F',zb,0,WB-t,dc,H,t,{e:eS});
      pol('bottom','Дно Г-образное',0,W-t,WB-t,0);pol('top','Верх Г-образный',H-t,W-t,WB-t,0)}
    else{pol('bottom','Дно Г-образное',0,W,WB,0);P('side1','Боковина (стена 1)','c','V',W-t,t,zb,t,H-t,dc,{e:eS});P('side2','Боковина (стена 2)','c','F',zb,t,WB-t,dc,H-t,t,{e:eS});
      if(topM==='full')pol('top','Верх Г-образный',H-t,W-t,WB-t,0);
      if(pBack){const a=G.plankW;P('bp1','Планка задняя вертикальная 1','c','B',zb,H-a-(pTop?t:0),zb,W-t-zb,a,t);P('bp2','Планка задняя вертикальная 2','c','V',zb,H-a-(pTop?t:0),zb+t,t,a,WB-t-zb-t,{L:WB-2*t-zb,B:a})}
      if(pTop){const a=G.plankW;P('tp1','Планка верхняя задняя 1','c','H',zb,H-t,zb,W-t-zb,t,a);P('tp2','Планка верхняя задняя 2','c','V',zb,H-t,zb+a,a,t,WB-t-zb-a,{L:WB-t-zb-a,B:a});P('tp3','Планка верхняя передняя 1','c','H',f0-a,H-t,f0-a,W-t-f0+a,t,a,{e:[1,0,0,0]});P('tp4','Планка верхняя передняя 2','c','V',f0-a,H-t,f0,a,t,WB-t-f0,{L:WB-t-f0,B:a,e:[1,0,0,0]});parts.slice(-3).forEach(p=>{if(p.or==='V')p.T=t})}}
    if(d.bk){P('back1','Задняя стенка 1','b','B',0,0,0,W,H,bt);P('back2','Задняя стенка 2','b','V',0,0,bt,bt,H,WB-bt)}
    const r=m.cols[0].rows[0],n=+r.sh||0,ys=shelfYs(r,t,iy1,t,n);zones['0_0']={a:t,b:iy1,ys,t};
    ys.forEach((y,i)=>pol('shelf'+i,'Полка Г-образная '+(i+1),y,W-t-G.shelfGap,WB-t-G.shelfGap,G.shelfBack));
    if(n){HW('Полкодержатель',n*4);HW('Уголок для полки у стены',n*2)}
    const fy=d.gB,fh=H-d.gB-d.gT;
    if(r.t!=='open'){
     if(cv){const e=d.gS+2,O=cva(-ft,W-e,WB-e,24),I=cva(0,W-e,WB-e,24),C=O.concat(I.slice().reverse()),X0=Math.min(...C.map(c=>c[0])),Z0=Math.min(...C.map(c=>c[1])),X1=W-e,Z1=WB-e;
      const p=setGl(P('front0','Фасад гнутый вогнутый','f','C',X0,fy,Z0,X1-X0,fh,Z1-Z0,{poly:C,grp:'door',L:fh,B:plen(O)}),r);if(p){p.T=ft;p.sh=O.length;p.buy=1;p.rn='R'+r1(ax-ft);p.oe=1;p.door={hx:p.sx,rot:1,pz:r1(I[0][1]-p.z)};HW(HINGES[hingeKey(m,G)]+' + угловая площадка',hingeN(fh,p.B,ft).n)}}
     else if(dg){const dx=W-f0,dz=WB-f0,len=Math.hypot(dx,dz),sh=ft*.4142+d.gS,wd=Math.floor(len-2*sh),a=Math.atan2(dz,dx);
      const px=f0-0+ (sh)*Math.cos(a),pz=WB-(sh)*Math.sin(a);
      P('front0','Дверь угловая','f','F',px,fy,pz,wd,fh,ft,{e:fe,grp:'door',ry:a});setGl(parts[parts.length-1],r);const hn=hingeN(fh,wd,ft);parts[parts.length-1].door={hx:wd,rot:1};
      HW(HINGES[hingeKey(m,G)]+' + угловая площадка 45°',hn.n,'')}
     else if(m.cf==='fold1'||m.cf==='fold2'||!m.cf&&!(pk>0)){ // двойной складной фронт: одна дверь на петлях 170°, вторая висит на ней
      const two=m.cf==='fold2',s=f0+ft+d.gM,wa=(two?WB:W)-f0-d.gS,wb=(two?W:WB)-s-d.gS,nt={e:fe,grp:'door'};
      const a=two?P('front1','Фронт складной, часть на петлях','f','R',f0,fy,f0,ft,fh,wa,nt):P('front0','Фронт складной, часть на петлях','f','F',f0,fy,f0,wa,fh,ft,nt);
      const b=two?P('front0','Фронт складной, часть с ручкой','f','F',s,fy,f0,wb,fh,ft,nt):P('front1','Фронт складной, часть с ручкой','f','R',f0,fy,s,ft,fh,wb,nt);
      const na=hingeN(fh,wa+wb,ft).n,nb=hingeN(fh,wb,ft).n;
      if(a){a.door=two?{hz:wa,rot:-1,fa:1}:{hx:wa,rot:1,fa:1};a.fam='b170';a.hn=na}
      if(a&&b)b.door=Object.assign(two?{hx:0,rot:-1}:{hz:0,rot:1},{nh:1,fold:a.key,fn:nb,pv:[f0+ft,f0+ft],fr:two?-1:1});
      if(wa<170||wb<150)warn.push('Складной фронт слишком узкий: увеличьте левую или правую часть');
      if(ft<15||ft>23)warn.push(`Складная петля 60° рассчитана на фронт 15–23 мм, а у вас ${ft} мм`);
      HW(HINGES.b170,na);HW('Петля угловая складная Blum CLIP top 60° (79T8500)',nb,'между двумя фронтами');HW('Ответная планка под складную петлю',nb)}
     else{const s=f0+ft+(pk>0?pk+d.gM:d.gM);
      if(pk>0){P('cp1','Планка угловая 1','f','F',f0+ft,fy,f0,pk,fh,ft,{e:fe});P('cp2','Планка угловая 2','f','R',f0,fy,f0,ft,fh,pk+ft,{e:fe})}
      const w1=W-s-d.gS,w2=WB-s-d.gS;
      const a=setGl(P('front0','Дверь угловая 1','f','F',s,fy,f0,w1,fh,ft,{e:fe,grp:'door'}),r);if(a)a.door={hx:w1,rot:1};
      const b=setGl(P('front1','Дверь угловая 2','f','R',f0,fy,s,ft,fh,w2,{e:fe,grp:'door2'}),r);if(b)b.door={hz:w2,rot:-1};
      if(w1<150||w2<150)warn.push('Угловые двери слишком узкие: увеличьте левую или правую часть');
      const hn=hingeN(fh,w1,ft).n+hingeN(fh,w2,ft).n;
      HW(HINGES[hingeKey(m,G)],hn)}
     if((G.handle==='bar'||G.handle==='knob')&&!tipOf(m,G))HW('Ручка',dg||parts.some(p=>p.door&&p.door.fold)?1:2)}
    if(dg){const fr=ft,face=cv?cva(-fr,W,WB):[[W,f0+fr*0],[f0,WB]],off=(k)=>cv?cva(k-ft,W,WB):(()=>{const a=Math.atan2(WB-f0,W-f0),e=(ft-k)/Math.cos(a),e2=(ft-k)/Math.sin(a);return[[W,f0+e],[f0+e2,WB]]})();res.off=off;
      const F=f0+ft;res.plan=cv?[[0,0],[W,0],...cva(-ft,W,WB),[0,WB]]:null;if(!cv)delete res.plan;else if(m.side==='R')res.plan=res.plan.map(p=>[r1(W-p[0]),p[1]]);
      if(m.lvl==='low'&&!m.hang&&d.legs>0&&G.plOn&&m.plinth!==false){const c=G.plMat==='c',T=c?G.t:G.ft,ph=d.legs-(G.plMinus?+G.plM:0);
        if(cv){const O=off(+G.plSet),I=off(+G.plSet+T),C=O.concat(I.slice().reverse()),X0=Math.min(...C.map(q=>q[0])),Z0=Math.min(...C.map(q=>q[1])),p=P('plc','Цоколь гнутый',c?'c':'f','C',X0,-d.legs,Z0,W-X0,ph,WB-Z0,{poly:C,L:ph,B:plen(O)});if(p){p.T=T;p.sh=O.length;p.buy=1;p.rn='R'+r1(ax-ft+ +G.plSet)}}
        else{const q=off(+G.plSet+T),a=Math.atan2(q[1][1]-q[0][1],q[0][0]-q[1][0]),l=Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1]);P('pls','Цоколь угловой',c?'c':'f','F',q[1][0],-d.legs,q[1][1],l,ph,T,{ry:a,L:l,B:ph,e:[1,0,1,1]})}}}
    common();if(m.side==='R')mirror();return res}

  if(m.wr)return calcW({m,G,d,P,V,HW,drawer,common,parts,hw,warn,vis,zones,run,zb});
  // ---- обычный прямоугольный корпус (и прямой угловой) ----
  const blind=m.corner==='blind',pk=nn(m.cp,G.cornerP),fx0=blind?f0+ft+pk+d.gM:d.gS;
  const cols=m.cols,n=cols.length,inn=W-2*t-(n-1)*t;
  const fw=cols.reduce((s,c)=>s+(c.w?+c.w:0),0),na=cols.filter(c=>!c.w).length;let cx=t;const cb=[];
  cols.forEach((c,i)=>{const w=r1(c.w&&!(i===n-1&&na===0)?+c.w:na?(inn-fw)/na:inn-fw+(+c.w));cb.push([r1(cx),r1(cx+w)]);cx+=w+t});
  if(cb.some(c=>c[1]-c[0]<60))warn.push('Секция получается уже 60 мм');
  const free=m.free;
  if(free){ // боковины до пола, без дна
    P('sideL','Боковина левая','c','V',0,-d.legs,zb,t,H+d.legs,dc,{e:eS});P('sideR','Боковина правая','c','V',W-t,-d.legs,zb,t,H+d.legs,dc,{e:eS});
    P('top','Верх','c','H',t,H-t,zb,W-2*t,t,dc,{e:[1,0,0,0]})}
  else if(up){
    P('sideL','Боковина левая','c','V',0,0,zb,t,H,dc,{e:eS});P('sideR','Боковина правая','c','V',W-t,0,zb,t,H,dc,{e:eS});
    P('bottom','Дно','c','H',t,0,zb,W-2*t,t,dc,{e:[1,0,0,0]});P('top','Верх','c','H',t,H-t,zb,W-2*t,t,dc,{e:[1,0,0,0]});
    for(let i=0;i<n-1;i++)P('mid'+i,'Перегородка '+(i+1),'c','V',cb[i][1],t,zb,t,H-2*t,dc,{e:[1,0,0,0]})}
  else{
    P('bottom','Дно','c','H',0,0,zb,W,t,dc,{e:[1,0,1,1]});
    P('sideL','Боковина левая','c','V',0,t,zb,t,H-t,dc,{e:eS});P('sideR','Боковина правая','c','V',W-t,t,zb,t,H-t,dc,{e:eS});
    for(let i=0;i<n-1;i++)P('mid'+i,'Перегородка '+(i+1),'c','V',cb[i][1],t,zb,t,H-t,dc,{e:[1,0,0,0]});
    cb.forEach((c,i)=>{const w=c[1]-c[0],s=n>1?' '+(i+1):'',a=G.plankW;
      if(topM==='full')P('top'+i,'Верх'+s,'c','H',c[0],H-t,zb,w,t,dc,{e:[1,0,0,0]});
      else{const yb2=H-a-(pTop&&!m.sk?t:0);if(pTop&&m.sk){P('tpf'+i,'Планка верхняя передняя на ребро'+s,'c','B',c[0],H-a,f0-t,w,a,t,{e:[1,0,0,0]});if(!pBack)P('bpu'+i,'Планка задняя верхняя'+s,'c','B',c[0],yb2,zb,w,a,t)}else if(pTop){
        P('tpf'+i,'Планка верхняя передняя'+s,'c','H',c[0],H-t,f0-a,w,t,a,{e:[1,0,0,0]});
        P('tpb'+i,'Планка верхняя задняя'+s,'c','H',c[0],H-t,zb,w,t,a)}
        if(pBack){P('bpu'+i,'Планка задняя верхняя'+s,'c','B',c[0],yb2,zb,w,a,t);
        P('bpd'+i,'Планка задняя нижняя'+s,'c','B',c[0],t,zb,w,a,t)}}})}
  const planked=!up&&!free&&pBack;
  if(d.bk&&!free)P('back','Задняя стенка','b','B',0,0,0,W,H,bt);
  let fi=0;
  cols.forEach((c,ci)=>{
    const [x0,x1]=cb[ci],LW=r1(x1-x0),rc=rowsCalc(c.rows.map((r,i)=>r.t==='fridge'&&m.fr?{...r,h:r1(+m.fr.h+(i?t-d.gM:1.5*t-d.gM/2-d.gB))}:r.t==='niche'&&free&&m.fr&&!i?{...r,h:+m.fr.h+nn(m.fr.up,50)-d.legs-t}:r),H,d);
    const fxa=ci===0?fx0:r1(x0-t/2+d.gM/2),fxb=ci===n-1?W-d.gS:r1(x1+t/2-d.gM/2),FW=r1(fxb-fxa);
    if(rc.err)warn.push(rc.err>0?`Фронты по высоте не помещаются, лишних ${r1(rc.err)} мм`:`По высоте осталось незакрыто ${r1(-rc.err)} мм`);
    const nr=rc.L.length;let sy=t; // нижняя граница текущей зоны
    rc.L.forEach((q,ri)=>{
      const r=q.r,nx=rc.L[ri+1],k=`${ci}_${ri}`,yt=q.y+q.h;let zoneTop=nx?yt+(APPL[r.t]?0:d.gM/2):iy1;
      let zone0=ri===0?(APPL[r.t]?q.y:free?0:t):sy;
      // несущая полка между секциями
      if(nx){const a=APPL[r.t],b=APPL[nx.r.t];let ys=null;
        if(a&&b)ys=yt;else if(a)ys=yt;else if(b)ys=nx.y-t;
        else if((m.lvl==='tall')&&!(r.t==='drawer'&&nx.r.t==='drawer'))ys=yt+d.gM/2-t/2;
        else if(r.t==='fridge'||nx.r.t==='fridge')ys=yt+d.gM/2-t/2;
        if(ys!==null){P('fsh'+k,'Полка несущая','c','H',x0,ys,zb+(planked?0:0),LW,t,r.t==='fridge'||m.fr?dc-40>0?dc:dc:dc,{e:[1,0,0,0]});zoneTop=ys;sy=ys+t}else sy=yt+d.gM/2}
      const z0y=zone0;
      if(DOORS[r.t]&&r.t!=='fridge'){
        let ib=z0y;
        if(r.inn>0&&r.t!=='lift'){const ih=+r.innH||180;for(let i=0;i<r.inn;i++){drawer(`in${k}_${i}`,'внутр. '+(i+1),x0,x1,ib+4,ih-8,true,r,`in${k}_${i}`);ib+=ih}
          P('ish'+k,'Полка над внутренними ящиками','c','H',x0,ib,zb,LW,t,dc-G.shelfBack,{e:[1,0,0,0]});ib+=t}
        const N=+r.sh||0,ys=shelfYs(r,ib,zoneTop,t,N),vs=(r.v||[]).map(v=>({x:x0+nn(v.x,LW/2),a:v.a||0,b:v.b===undefined?99:v.b}));
        zones[`${ci}_${ri}`]={a:ib,b:zoneTop,ys,t,LW};
        const zs=zb+(planked&&false?t:0);
        ys.forEach((y,i)=>{const a=r.sa&&r.sa[i]>=0&&vs[r.sa[i]]?vs[r.sa[i]].x+t:x0,b=r.sb&&r.sb[i]>=0&&vs[r.sb[i]]?vs[r.sb[i]].x:x1,g=G.shelfGap/2;
          P(`sh${k}_${i}`,'Полка '+(i+1),'c','H',a+g,y,zs,b-a-2*g,t,dc-G.shelfBack,{e:[1,0,0,0]});HW('Полкодержатель',4)});
        vs.forEach((v,i)=>{const a=v.a>0&&ys[v.a-1]!==undefined?ys[v.a-1]+t:ib,b=v.b<=N&&ys[v.b-1]!==undefined&&v.b>0?ys[v.b-1]:zoneTop;
          P(`v${k}_${i}`,'Перемычка вертикальная '+(i+1),'c','V',v.x,a,zb+(planked?t:0),t,b-a,dc-G.shelfBack-(planked?t:0),{e:[1,0,0,0]})});
        if(r.rod){const yr=(ys.length?ys[ys.length-1]:zoneTop)-60;V(x0,yr,zb+dc/2-12,LW,25,25,'rod');HW('Штанга для одежды',1,`${Math.round(LW-4)} мм`);HW('Держатель штанги',2)}
      }
      if(r.t==='open')return;
      const FN=(key,name,x,w,y,h,grp,door)=>{const p=P(key,name,'f','F',x,y,f0,w,h,ft,{e:fe,grp});if(p){p.door=door;setGl(p,r)}return p};
      const hg=HINGES[hingeKey(m,G)],hnd=c=>{if(tipOf(m,G)&&DOORS[r.t]&&r.t!=='fridge')return;if(G.handle==='bar'||G.handle==='knob')HW('Ручка',c);else if(G.handle==='profile')HW('Профиль-ручка',r1(FW*c/1000),'м')};
      if(r.t==='doorL'||r.t==='doorR'){const R=blind?r.t==='doorR':r.t==='doorR';FN('front'+k,'Дверь',fxa,FW,q.y,q.h,'d'+k,R?{hx:FW,rot:1}:{hx:0,rot:-1});const h=hingeN(q.h,FW,ft);HW(hg,h.n);hnd(1);if(FW>650)warn.push(`Дверь шириной ${FW} мм: лучше сделать двойную`)}
      else if(r.t==='door2'){const w=Math.floor((FW-d.gM)/2*2)/2;FN('front'+k+'a','Дверь левая',fxa,w,q.y,q.h,'d'+k+'a',{hx:0,rot:-1});FN('front'+k+'b','Дверь правая',fxb-w,w,q.y,q.h,'d'+k+'b',{hx:w,rot:1});HW(hg,hingeN(q.h,w,ft).n*2);hnd(2)}
      else if(r.t==='lift'){FN('front'+k,'Фронт подъёмный',fxa,FW,q.y,q.h,'d'+k,{lift:q.h,lid:r.lift||G.lift});const kg=q.h*FW*ft*7.2e-7;HW(LIFTS[r.lift||G.lift],1,`фактор мощности ≈ ${Math.round(H*(kg+.3))}`);hnd(1)}
      else if(r.t==='fixed')FN('front'+k,'Панель глухая',fxa,FW,q.y,q.h,'body');
      else if(r.t==='fridge'){const f=m.fr||{split:717};
        const a=Math.min(Math.max(150,+f.split||717),q.h-200);
        const dh=()=>cols.length>1&&!ci?{hx:0,rot:-1,nh:1}:{hx:FW,rot:1,nh:1};if(f.one)FN('front'+k+'a','Фронт холодильника',fxa,FW,q.y,q.h,'d'+k+'a',dh());else{FN('front'+k+'a','Фронт холодильника нижний',fxa,FW,q.y,a,'d'+k+'a',dh());FN('front'+k+'b','Фронт холодильника верхний',fxa,FW,q.y+a+d.gM,r1(q.h-a-d.gM),'d'+k+'b',dh())}
        const fh=Math.min(f.h||1780,zoneTop-t);V(x0+(LW-(f.w||560))/2+8,t+2,zb+30,(f.w||560)-16,fh-6,Math.min((f.d||550),dc)-32,'white',{lab:'Холодильник'});
        if(!m.ref||!ci)HW('Встраиваемый холодильник',1,`ниша ${f.w}×${f.h}×${f.d}`);HW('Решётка вентиляции',2);hnd(f.one?1:2);
        if(zoneTop-t<f.h)warn.push(`Ниша под холодильник ${r1(zoneTop-t)} мм, а нужно ${f.h} мм`)}
      else if(r.t==='oven'){V(x0+2,q.y+2,zb+40,LW-4,q.h-4,dc-40,'steel');V(x0-14,q.y+2,f0,LW+28,q.h-4,ft,'glass',{lab:'Духовка',hnd:1});HW('Духовка встраиваемая',1,`ниша ${LW}×${r1(q.h)}`);if(q.h<585)warn.push(`Ниша духовки ${r1(q.h)} мм, обычно нужно 590–600 мм`)}
      else if(r.t==='micro'){V(x0+2,q.y+2,zb+40,LW-4,q.h-4,dc-40,'steel');V(x0-14,q.y+2,f0,LW+28,q.h-4,ft,'glass',{lab:'Микроволновка'});HW('Микроволновка встраиваемая',1,`ниша ${LW}×${r1(q.h)}`)}
      else if(r.t==='niche'){if(free&&m.fr&&ri===0){const f=m.fr;V(t+(W-2*t-f.w)/2,-d.legs+5,zb+20,f.w,f.h-5,f.d,'white',{lab:'Холодильник',split:1});HW('Отдельный холодильник',1,`${f.w}×${f.h}×${f.d}`)}}
      else if(r.t==='cargo'){FN('front'+k,'Фронт карго',fxa,FW,q.y,q.h,'w'+k,{pull:dc-60});HW('Карго-корзина (бутылочница)',1,`под корпус ${W} мм`);V(x0+20,t+40,zb+60,LW-40,60,dc-80,'wire',{grp:'w'+k});V(x0+20,t+340,zb+60,LW-40,60,dc-80,'wire',{grp:'w'+k});hnd(1)}
      else if(r.t==='drawer'){FN('front'+k,'Фронт ящика '+(ri+1),fxa,FW,q.y,q.h,'w'+k,{pull:1});hnd(1);const y0=q.y+Math.max(0,t-d.gB);drawer(k,''+(ri+1),x0,x1,y0,q.y+q.h-y0,false,r,'w'+k)}
    })});
  if(blind){const fy=d.gB,fh=H-d.gB-d.gT;
    if(pk>0){P('cp1','Планка угловая 1','f','F',f0+ft,fy,f0,pk,fh,ft,{e:fe});P('cp2','Планка угловая 2','f','R',f0,fy,f0,ft,fh,pk+ft,{e:fe})}
    if(cols.some(c=>c.rows.some(r=>r.t==='drawer')))warn.push('В прямом угловом шкафу ящик не выйдет во всю ширину: лучше дверь')
    if(W-fx0-d.gS<250)warn.push('Дверь углового шкафа уже 250 мм: увеличьте ширину шкафа')}
  common();if(blind&&m.side==='R')mirror();
  return res;

  function shelfYs(r,a,b,t,n){if(!n)return[];
    if(r.shY&&r.shY.length){let y=a;const o=[];for(let i=0;i<n;i++){const c=r.shY[i];if(c===null||c===undefined||c===''){const left=n-i;const free=(b-y-left*t)/(left+1);y=y+free}else y=y+(+c);o.push(r1(y));y+=t}
      if(y>b)warn.push('Полки не помещаются по высоте');return o}
    const g=(b-a-n*t)/(n+1);return Array.from({length:n},(_,i)=>r1(a+g*(i+1)+t*i))}
  function drawer(k,nm,x0,x1,yb,fh,inner,r,grp,o){
    const id=r.sys||m.sys||G.sys,S=sysOf(G,id),LW=r1(x1-x0),dep=o?o.dep:dc-3-(planked?t:0)-(inner?ft+15:0);
    let NL=r.nl?+r.nl:Math.max(0,...S.nl.filter(v=>v+(S.xd||0)<=dep));
    if(!NL){warn.push('Глубины корпуса не хватает для направляющих '+S.n);return}
    if(NL>dep)warn.push(`Направляющая ${NL} мм длиннее внутренней глубины ${dep} мм`);
    const fz=o?o.fz:inner?f0-ft-12:f0,z0=fz-NL,by=yb+(inner?14:22),nt=`${S.n}, NL ${NL}`;
    if(inner)P('if'+k,'Фронт ящика '+nm,'c','B',x0+4,yb+2,fz,LW-8,Math.min(fh,+r.innF||140),t,{e:fe,grp});
    const fhh=inner?Math.min(fh,+r.innF||140):fh;
    if(S.ty==='metal'){
      let hc=r.sh2||m.sysH||G.sysH,H0=S.h.find(h=>h[0]===hc);
      if(!H0){const ok=S.h.filter(h=>h[1]<=fhh-(inner?20:26)&&h[1]<=fhh*.82);H0=ok[ok.length-1]||S.h[0]}
      if(H0[1]>fhh-(inner?5:12))warn.push(`Ящик ${nm}: боковина ${H0[0]} (${H0[1]} мм) не помещается за фронтом ${r1(fhh)} мм`);
      const bw=LW-S.bw,bl=NL-S.bl,rw=LW-S.rw;
      P('db'+k,`Дно ящика ${nm}`,'d','H',x0+S.bw/2,by,z0+(NL-bl)/2,bw,dt,bl,{grp});
      P('dr'+k,`Задняя стенка ящика ${nm}`,'d','B',x0+S.rw/2,by+dt*0,z0,rw,H0[2],dt,{grp,e:[1,0,0,0]});
      [x0+9,x1-9-13].forEach(x=>vis.push({x,y:by-6,z:z0+4,sx:13,sy:H0[1],sz:NL-6,k:'metal',grp}));
      HW(`${S.n} ${H0[0]}, NL ${NL}`,1,'комплект ящика');run.push({k,id,x0,x1,y:yb,NL,z:fz,inner});
    }else{
      const OW=S.inn!==undefined?LW-S.inn+2*dt:LW-S.out,SL=NL-(S.sl||0),rec=S.rec||0;
      if(S.inn!==undefined&&dt>16)warn.push('Для '+S.n+' боковина ящика не толще 16 мм');
      const Hs=+r.boxH||Math.max(70,Math.min(300,Math.floor((fhh+(inner?0:t-d.gB)-(inner?25:55))/10)*10)),x=x0+(LW-OW)/2,hdf=(r.bot||G.botD)==='hdf'&&!rec;
      const y=by-6;
      P('dl'+k,`Боковина ящика ${nm} левая`,'d','S',x,y,z0+(fz-z0-SL),dt,Hs,SL,{grp,e:[1,0,0,0]});P('dq'+k,`Боковина ящика ${nm} правая`,'d','S',x+OW-dt,y,z0+(fz-z0-SL),dt,Hs,SL,{grp,e:[1,0,0,0]});
      const zz=fz-SL,iw=OW-2*dt;let fy=y,h2=Hs;
      if(hdf)P('db'+k,`Дно ящика ${nm} (накладное)`,'b','H',x,y-bt,zz,OW,bt,SL,{grp});
      else{P('db'+k,`Дно ящика ${nm}`,'d','H',x+dt,y+rec,zz,iw,dt,SL,{grp});fy=y+rec+dt;h2=Hs-rec-dt}
      P('df'+k,`Передняя стенка ящика ${nm}`,'d','B',x+dt,fy,fz-dt,iw,h2,dt,{grp,e:[1,0,0,0]});P('dr'+k,`Задняя стенка ящика ${nm}`,'d','B',x+dt,fy,zz,iw,h2,dt,{grp,e:[1,0,0,0]});
      HW(`${S.n}, NL ${NL}`,1,'пара направляющих');run.push({k,id,x0,x1,y:yb,NL,z:fz,inner,box:y,mid:y+Hs/2})}
    if(m.ledD){V(x0+15,by+60,fz-14,LW-30,6,8,'led',{grp});HW('LED-лента в ящиках',r1((LW-30)/1000),'м')}
    if(!inner&&hdId(m,G,{key:'front'+k})==='none')HW('Механизм открывания нажатием (TIP-ON / push)',1);
  }
  function common(){const L2c=m.corner==='L'||m.corner==='diag';
    if(m.lvl==='up')HW('Навес регулируемый',m.corner==='L'||m.corner==='diag'?3:n2(W));
    else if(m.hang)HW('Навес усиленный для нижних шкафов',2);
    else if(!m.free&&d.legs>0){const lf=nn(m.lf,G.legF),lb=nn(m.lb,G.legB),ls=nn(m.ls,G.legS),ax=axilo(d.legs),zf=zb+dc-lf,zr=zb+lb;let q=[];
      if(L2c){const WB=m.WB||W;q=[[zr,zr],[W-ls,zr],[W-ls,zf],[zr,WB-ls],[zf,WB-ls],[zf,zf]]}
      else{const n=W<=900?2:W<=1500?3:4;for(let i=0;i<n;i++){const x=ls+(W-2*ls)*i/(n-1);q.push([x,zr],[x,zf])}}
      if(W<2*ls+78&&!L2c)q=[[W/2,zr],[W/2,zf]];
      q.forEach(c=>V(c[0]-39,-d.legs,c[1]-39,78,d.legs,78,'leg',{nm:`Ножка ${ax?'AXILO 78, H '+ax[0]:''}: высота ${d.legs} мм, от переда ${Math.round(zb+dc-c[1])} мм`}));
      if(ax){HW(`Ножка Häfele AXILO 78, H ${ax[0]} (${ax[1]}–${ax[2]} мм)`,q.length,'арт. '+ax[3]);HW('Крепление ножки AXILO к дну',q.length)}
      else{HW(`Ножка ${d.legs} мм`,q.length);warn.push(`Под высоту ${d.legs} мм нет ножки AXILO: есть 53–170 и 190–220 мм`)}
      if(G.plOn&&m.plinth!==false){const need=G.plSet+(G.plMat==='c'?G.t:G.ft)-ft+39;HW('Клипса цоколя AXILO',Math.ceil(q.length/2));if(lf<need-1)warn.push(`Ножка упрётся в цоколь: поставьте её от переда на ${Math.ceil(need)} мм или больше`)}}
    const l=m.led||{},off=nn(l.off,100),hh=H-2*t-10;
    if(l.L||l.R){if(m.corner==='L'||m.corner==='diag'){if(l.R||l.L){V(W-t-7,t+5,f0-off,6,hh,10,'led');HW('LED-лента внутри шкафа',r1(hh/1000),'м')}}
      else{if(l.L){V(t+1,t+5,f0-off,6,hh,10,'led');HW('LED-лента внутри шкафа',r1(hh/1000),'м')}if(l.R){V(W-t-7,t+5,f0-off,6,hh,10,'led');HW('LED-лента внутри шкафа',r1(hh/1000),'м')}}
      HW('Датчик открывания двери',1)}
    HW('Конфирмат / стяжка',parts.filter(p=>p.grp==='body'&&p.mat==='c'&&!/^sh/.test(p.key)).length*4);
  }
  function n2(w){return w>1000?3:2}
  function mirror(){const MX=v=>r1(W-v);parts.forEach(p=>{if(p.poly){p.poly=p.poly.map(q=>[p.sh?r2(W-q[0]):MX(q[0]),q[1]]);if(!p.sh)p.poly.reverse()}
      if(p.ry){const c=Math.cos(p.ry),s=Math.sin(p.ry),ex=p.x+p.sx*c,ez=p.z-p.sx*s;p.x=MX(ex);p.z=r1(ez);p.ry=-p.ry;if(p.door)p.door={hx:0,rot:-1};return}
      p.x=MX(p.x+p.sx);
      if(p.door&&p.door.fa&&p.door.hx!==undefined){p.door={hx:0,rot:-1,fa:1};return}if(p.door&&p.door.fold){const q=p.door;p.door=Object.assign({},q,q.hx!==undefined?{hx:p.sx}:{},{pv:[MX(q.pv[0]),q.pv[1]],fr:-q.fr});return}
      if(p.door){if(p.door.hx!==undefined)p.door=Object.assign(p.door.hx?{hx:0,rot:-1}:{hx:p.sx,rot:1},p.door.pz!==undefined?{pz:p.door.pz}:{});else if(p.door.hz!==undefined)p.door=Object.assign({},p.door,{rot:-p.door.rot})}
      if(p.key==='sideL'){p.key='sideR0'}});
    vis.forEach(v=>v.x=MX(v.x+v.sx))}
}

// ---------- расстановка ----------
function wallsOf(S){const G=S.G,o=[{w:'A',L:G.LA}];if(G.shape==='U'||(G.shape==='L'&&G.corner==='L'))o.unshift({w:'B',L:G.LB});if(G.shape==='U'||(G.shape==='L'&&G.corner==='R'))o.push({w:'C',L:G.LC});return o}
function layout(S){
  plNb(S);const RUNS=wrCtx(S);const G=S.G,h=heights(G),W=wallsOf(S),has=w=>W.some(x=>x.w===w),cL=has('B'),cR=has('C');
  const res={},over=[],pl=[];const F=G.fillT;
  const first=W[0].w,last=W[W.length-1].w;
  const doWall=(wl,resv)=>{
    const {w,L}=wl,rev=w==='B',R={w,L};res[w]=R;
    const lo=(S.items[w]&&S.items[w].low)||[],up=(S.items[w]&&S.items[w].up)||[];
    const Fl=(lv,side)=>{const isEnd=side==='L'?w===first:w===last;return isEnd&&G.fill[lv+side]?F:0};
    ['low','up'].forEach(lv=>{
      const list=(lv==='low'?lo:up).slice();if(rev)list.reverse();
      const near=rev?'R':'L',far=rev?'L':'R';
      const hasN=(w==='A'&&cL)||w!=='A'?0:Fl(lv,near);
      let u=0;if(w==='A'){u=cL?0:hasN}else u=resv[lv];
      // прямой угол справа без левого: прижимаем к правому краю
      const anchorR=w==='A'&&cR&&!cL;
      let end=L-((w==='A'&&cR)?0:0);
      const fFar=(w==='A'&&(cR))?0:Fl(lv,far);
      const crR=w==='A'?list.find(m=>m.corner&&m.side==='R'):null;
      let seq=list.filter(m=>m!==crR);const out=[];
      const bl=lv==='up'?R.tall:[];
      const place=(m,cur,lim)=>{const wd=mdims(m,G).W;let c=cur;if(w!=='A'&&isT(m,G))c=Math.max(c,resv.up);
        for(let it=0;it<9;it++){const b=bl.find(b=>c<b[1]-.05&&c+wd>b[0]+.05);if(!b)break;c=b[1]}return{m,u:c,wd}};
      if(anchorR){seq=seq.slice().reverse();let c=0;if(crR){const wd=mdims(crR,G).W;out.push({m:crR,u:L-wd,wd});c=wd}
        const blr=bl.map(b=>[L-b[1],L-b[0]]).reverse();
        seq.forEach(m=>{const wd=mdims(m,G).W;for(let it=0;it<9;it++){const b=blr.find(b=>c<b[1]-.05&&c+wd>b[0]+.05);if(!b)break;c=b[1]}out.push({m,u:L-c-wd,wd});c+=wd});
        const nf=Fl(lv,'L');let used=c;if(nf&&seq.length+(crR?1:0)){R['fill'+lv+'L']=L-c-nf;used+=nf}R[lv+'Used']=used;R[lv+'End']=c;
        if(used>L+.05)over.push({w,lv,by:r1(used-L)});R[lv+'Free']=r1(L-used-(nf&&!(seq.length)?nf:0))}
      else{
        let c=u;if(hasN&&list.length)R['fill'+lv+(rev?'R':'L')]=rev?L-hasN:0;
        seq.forEach(m=>{const p=place(m,c);out.push(p);c=p.u+p.wd});
        let lim=L;if(crR){const wd=mdims(crR,G).W;out.push({m:crR,u:L-wd,wd});lim=L-wd}
        const ff=fFar;let used=c;if(ff&&(seq.length)&&!(lv==='up'&&bl.some(b=>c>=b[1]-.05&&Math.abs(c-b[1])<.05&&!out.length))){R['fill'+lv+(rev?'L':'R')]=rev?L-c-ff:c;used+=ff}
        R[lv+'Used']=used;if(used>lim+.05)over.push({w,lv,by:r1(used-lim)});
        R[lv+'Free']=r1(lim-used-(seq.length?0:ff))}
      if(lv==='up'){const c0=R.upEnd!==undefined?R.upEnd:Math.max(0,...seq.length?out.filter(o=>o.m!==crR).map(o=>o.u+o.wd):[u]);bl.forEach(b=>{const past=anchorR?L-b[0]>c0+.05:b[1]>c0+.05;if(past)R.upFree=r1(Math.max(0,R.upFree-(b[1]-b[0])))})}
      if(lv==='up')out.forEach(o=>{const b=bl.find(b=>o.u<b[1]-.05&&o.u+o.wd>b[0]+.05);if(b)over.push({w,lv,by:r1(Math.min(o.u+o.wd,b[1])-Math.max(o.u,b[0]))});else if(o.m.corner&&o.m.side==='L'&&w==='A'&&o.u>.5)over.push({w,lv,by:r1(o.u)})});
      out.forEach(o=>o.X=r1(rev?L-o.u-o.wd:o.u));out.sort((a,b)=>a.X-b.X);R[lv]=out;
      if(lv==='low'){R.tall=out.filter(o=>isT(o.m,G)).map(o=>[o.u-((R.filllowL!==undefined&&!rev&&Math.abs(o.u-hasN)<.1)?hasN:0),o.u+o.wd]).sort((a,b)=>a[0]-b[0]);
        // планка у стены рядом с пеналом закрывает и верх
        if(!rev&&!anchorR&&R.filllowR!==undefined){const z=out[out.length-1];if(z&&isT(z.m,G))R.tall[R.tall.length-1][1]+=F}
        if(rev&&R.filllowL!==undefined){const z=out[0];if(z&&isT(z.m,G))R.tall[R.tall.length-1][1]+=F}}
      if(lv==='up'){// если верх начинается/кончается пеналом, верхние планки не нужны
        const tl=res[w].low||[];if(tl[0]&&isT(tl[0].m,G)&&(!out[0]||out[0].X>tl[0].X))delete R.fillupL;const e=tl[tl.length-1];if(e&&isT(e.m,G)&&(!out.length||out[out.length-1].X<e.X))delete R.fillupR}
    })};
  doWall(W.find(x=>x.w==='A'),{low:0,up:0});
  const reserve=(side,lv)=>{const A=res.A,LA=G.LA;let v=0;
    const chk=arr=>arr.forEach(o=>{const m=o.m,d=mdims(m,G);if(m.kind==='gap'||m.bar&&+m.bar.z0>600)return;
      const other=mdims({lvl:lv==='up'?'up':'low',W:1,cols:[]},G).front;
      if(m.corner&&(m.corner!=='blind')&&m.side===side&&((m.lvl==='up')===(lv==='up')))v=Math.max(v,m.WB||m.W);
      else if(m.corner&&m.corner!=='blind'&&m.side===side&&isT(m,G))v=Math.max(v,m.WB||m.W);else{const hit=side==='L'?o.X<other+G.cornerP:o.X+o.wd>LA-other-G.cornerP;if(hit)v=Math.max(v,d.front+nn(m.cp,G.cornerP))}});
    chk(A[lv].filter(o=>lv==='low'||1));if(lv==='up')chk(A.low.filter(o=>isT(o.m,G)));return v};
  if(cL)doWall(W.find(x=>x.w==='B'),{low:reserve('L','low'),up:reserve('L','up')});
  if(cR)doWall(W.find(x=>x.w==='C'),{low:reserve('R','low'),up:reserve('R','up')});
  res.resv={L:{low:cL?reserve('L','low'):0,up:cL?reserve('L','up'):0},R:{low:cR?reserve('R','low'):0,up:cR?reserve('R','up'):0}};
  let no=0;const all=[];
  ['low','up'].forEach(lv=>W.forEach(x=>res[x.w][lv].forEach(o=>{o.w=x.w;o.lv=lv;if(o.m.kind!=='gap')o.no=++no;all.push(o)})));
  RUNS.forEach(r=>{const o=all.find(q=>q.m===r.ms[0]);r.no=o&&o.no});return{W,res,over,all,h,first,last,runs:RUNS.filter(r=>res[r.w])}}

function fitModule(S,m,want,min){ // уменьшает ширину, пока не поместится
  const ov=()=>layout(S).over.reduce((s,o)=>s+o.by,0);
  const base=(()=>{const w=m.W;m.W=min;const v=ov();m.W=w;return v})();
  m.W=want;if(ov()<=.1)return{ok:true,W:want};
  if(base>.1){return{ok:false,W:want}}
  let lo=min,hi=want;while(hi-lo>1){const k=Math.floor((lo+hi)/2);m.W=k;if(ov()<=.1)lo=k;else hi=k}
  m.W=lo;return{ok:true,cut:true,W:lo}}

// ---------- проект целиком: детали + общие элементы ----------
function project(S){
  nbPrep(S);
  for(const w of'ABC')for(const l of['low','up'])((S.items[w]||{})[l]||[]).forEach(m=>{if(typeof m.hd==='string'){m.hnd=m.hd;delete m.hd}});
  const G=S.G,L=layout(S),h=L.h,mods=[],gen=[],hw=[],warn=[];
  L.all.forEach(o=>{if(o.m.kind==='gap'){o.c=calc(o.m,G);mods.push(o);return}o.c=calc(o.m,G);o.c.warn.forEach(w=>warn.push(`№${o.no}: ${w}`));mods.push(o)});
  L.over.forEach(o=>warn.push(`Стена ${o.w}, ${o.lv==='low'?'низ':'верх'}: шкафы длиннее места на ${o.by} мм`));
  if(h.bal)warn.push(h.bal<0?`По высоте не хватает ${-h.bal} мм`:`По высоте не распределено ${h.bal} мм`);
  const dl=mdims({lvl:'low',cols:[]},G),du=mdims({lvl:'up',cols:[]},G);
  const GP=(key,name,mat,w,X,y,z,sx,sy,sz,or)=>{const code=mat==='c'?G.mat.c:mat==='w'?G.mat.w:mat==='u'?G.mat.u:G.mat.f;
    let A=or==='V'?[sy,sz,sx]:or==='B'?[sx,sy,sz]:[sx,sz,sy];const e=(S.edge&&S.edge[key])||(or==='V'?[1,0,0,0]:[1,0,1,1]);
    gen.push({key,name,mat,code,w,X:r1(X),x:0,y:r1(y),z:r1(z),sx:r1(sx),sy:r1(sy),sz:r1(sz),L:r1(A[0]),B:r1(A[1]),T:r1(A[2]),e,note:'',or})};
  const SH=2800-2*G.trim;const wl={A:'задняя',B:'левая',C:'правая'};
  // столешницы: свои размеры каждой, G.wtE[ключ]={d глубина, l и r свесы, rl и rr радиусы, c декор, off убрана}
  const wtE=k=>(G.wtE&&G.wtE[k])||{},wtDp=k=>{const v=+wtE(k).d;return v>0?Math.min(3000,Math.max(50,v)):+G.wtD},wtA={L:+G.wtD,R:+G.wtD},wtL=[],wtOff=[];let redo=false;
  const wtPut=(g,ms,LL)=>{const E=wtE(g.key),own=+E.d>0?g.sz:null;if(E.off){wtOff.push({key:g.key,name:g.name,w:g.w,off:1});return}
    ms.forEach(q=>{if((WTDP.get(q.m)||null)!==own){WTDP.set(q.m,own);if(q.m.sk||q.m.hob)redo=true}});g.fr=ms.length?r1(g.sz-Math.max(...ms.map(q=>q.c.d.front))):null;
    if(own&&g.fr<-.5)warn.push(`${g.name}: глубина ${g.sz} мм, шкафы с фасадом выступают вперёд на ${r1(-g.fr)} мм`);
    if((+E.l||+E.r)&&(g.X<-.5||g.X+g.sx>LL+.5))warn.push(`${g.name}: выходит за край стены на ${r1(Math.max(-g.X,g.X+g.sx-LL))} мм`);gen.push(g)};
  L.W.forEach(({w,L:LL})=>{const R=L.res[w];
    [['low',dl],['up',du]].forEach(([lv,d0])=>['L','R'].forEach(sd=>{const X=R['fill'+lv+sd];if(X===undefined)return;
      const list=R[lv],nb=sd==='L'?list[0]:list[list.length-1];if(!nb)return;
      const dd=nb.m.kind==='gap'||nb.m.kind==='plank'?d0:mdims(nb.m,G),depth=G.fillD==='full'?dd.dc+dd.ft:G.fillD==='own'?+G.fillDv:120;
      let y=dd.y0,hh=dd.H;if(G.fillH==='front'){y+=dd.gB;hh-=dd.gB+dd.gT}else if(G.fillH==='floor'&&lv==='low'){y=0;hh=dd.H+dd.legs}
      GP(`fill${w}${lv}${sd}`,`Планка у стены (${lv==='low'?'низ':'верх'}, ${sd==='L'?'слева':'справа'})`,G.fillMat==='f'?(lv==='up'?'u':'f'):'c',w,X,y,dd.front-depth,G.fillT,hh,depth,'V')}));
    // пробеги: цоколь, верхний цоколь, столешница
    const runs=(arr,ok,ky)=>{const o=[];arr.forEach(q=>{if(!ok(q))return;const a=q.X,b=q.X+q.wd,l=o[o.length-1];if(l&&Math.abs(l[1]-a)<1&&(!ky||ky(l[2][0])===ky(q))){l[1]=b;l[2].push(q)}else o.push([a,b,[q]])});return o};
    const adj=(rn,lv,off)=>{ // продлить/обрезать у угла
      const A0=L.res.A,dgc=w!=='A'&&lv==='low'&&A0.low.some(o=>o.m.corner==='diag'&&o.m.side===(w==='B'?'L':'R'));rn.forEach(r=>{if(dgc)return;
        if(w==='A'){const a=r[2][0].m,b=r[2][r[2].length-1].m;if(r[0]<off&&(L.res.B))r[0]=off;if(r[1]>LL-off&&L.res.C)r[1]=LL-off;
        }else{const v=L.res.resv[w==='B'?'L':'R'][lv];if(v){if(w==='B'&&Math.abs(r[1]-(LL-v))<1)r[1]=LL-off;if(w==='C'&&Math.abs(r[0]-v)<1)r[0]=off}}});
      if(w!=='A'&&!dgc){const sd=w==='B'?'L':'R',ca=A0[lv].find(o=>o.m.corner&&o.m.corner!=='blind'&&o.m.side===sd);
        if(ca&&!rn.some(r=>w==='B'?r[1]>LL-off-1:r[0]<off+1))rn.push(w==='B'?[LL-(ca.m.WB||ca.m.W),LL-off,[ca]]:[off,ca.m.WB||ca.m.W,[ca]])}
      return rn.filter(r=>r[1]-r[0]>5)};
    const cvO=(sd,lv)=>{const O=L.res[sd==='L'?'B':'C'];if(!O)return false;const q=sd==='L'?O[lv][O[lv].length-1]:O[lv][0];return !!(q&&(q.m.corner==='blind'||q.m.cv))};
    const ext=(rn,lv,off)=>{const ok=q=>q&&q.m.kind!=='gap';
      if(w==='A'){if(cvO('R',lv)&&rn.length){const g=R[lv][R[lv].length-1],l=rn[rn.length-1];if(g&&g.m.cv&&Math.abs(l[1]-g.X)<1)l[1]=LL-off}
        if(cvO('L',lv)&&rn.length){const g=R[lv][0];if(g&&g.m.cv&&Math.abs(rn[0][0]-g.X-g.wd)<1)rn[0][0]=off}}
      else if(rn.length&&cvO(w==='B'?'L':'R',lv)){if(w==='C'&&rn[0][0]<du.front+dl.front)rn[0][0]=off;if(w==='B'){const l=rn[rn.length-1];if(l[1]>LL-du.front-dl.front)l[1]=LL-off}}
      return rn.filter(r=>r[1]-r[0]>5)};
    const cut=(a,b,f)=>{let n=Math.ceil((b-a)/SH),s=(b-a)/n;for(let i=0;i<n;i++)f(a+s*i,s,n>1?` ${i+1}`:'')};
    if(G.plOn){const off=dl.front-G.plSet,ph=h.legs-(G.plMinus?+G.plM:0);
      if(ph>10)ext(adj(runs(R.low,q=>q.m.plinth!==false&&(q.m.kind==='cab'||q.m.kind==='filler'&&!(FTALL.has(q.m)&&FTALL.get(q.m).m.free))&&!q.m.free&&!q.m.hang&&!q.m.rd&&!q.m.bar&&q.m.corner!=='diag'||(q.m.kind==='plank'&&(p=>p.y0>=ph-1||p.z1<=off-G.ft||p.z0>=off)(q.c.d.pl)),q=>q.m.wr?q.c.d.front:0),'low',off),'low',off).filter(r=>!r[2]||r[2].some(q=>q.m.kind==='cab')).forEach((r,i)=>cut(r[0],r[1],(x,s,k)=>GP(`pl${w}${i}${k}`,`Цоколь нижний, стена ${w}${k}`,G.plMat==='c'?'c':'f',w,x,0,(r[2]&&r[2][0]&&r[2][0].m.wr?r[2][0].c.d.front-G.plSet:off)-G.ft,s,ph,G.plMat==='c'?G.t:G.ft,'B')))}
    if(h.topP>10){const tal=R.low.filter(q=>FTALL.has(q.m)&&!FTALL.get(q.m).off&&nn(FTALL.get(q.m).m.H,null)===null||q.m.lvl==='tall'&&!q.m.rd&&nn(q.m.H,null)===null||q.m.kind==='plank'&&Math.abs(q.c.d.pl.y1-h.upY-h.upH)<1),
        dep=du.front-G.topPSet,upy=h.upY+h.upH;
      ext(adj(runs(R.up,q=>q.m.kind!=='gap'&&!q.m.rd&&!(q.m.kind==='plank'&&q.c.d.pl.y1>upy+1)),'up',dep),'up',dep).forEach((r,i)=>cut(r[0],r[1],(x,s,k)=>GP(`tp${w}${i}${k}`,`Цоколь верхний, стена ${w}${k}`,'u',w,x,upy,dep-G.ft,s,h.topP,G.ft,'B')));
      const td=dl.front-G.topPSet;runs(tal,()=>1).forEach((r,i)=>cut(r[0],r[1],(x,s,k)=>GP(`tt${w}${i}${k}`,`Цоколь верхний над пеналом, стена ${w}${k}`,'f',w,x,upy,Math.max(...r[2].map(q=>mdims(q.m,G).front))-G.topPSet-G.ft,s,h.topP,G.ft,'B')))}
    if(G.wtOn&&h.wt>0){const rn=runs(R.low,q=>q.m.lvl==='low'&&!FTALL.has(q.m)&&!q.m.free2&&!q.m.bar&&(q.m.kind!=='gap'||q.m.wtOver)&&!(q.m.kind==='plank'&&q.c.d.pl.y1>h.legs+h.lowH+1)).filter(r=>r[2].some(q=>q.m.kind==='cab'||q.m.kind==='gap'));
      if(w==='A'&&rn.length){if(!wtE('wtA0').off)wtA.L=wtDp('wtA0');if(!wtE('wtA'+(rn.length-1)).off)wtA.R=wtDp('wtA'+(rn.length-1))}
      rn.forEach((r,i)=>{const key=`wt${w}${i}`,E=wtE(key),over=wtDp(key),oA=w==='B'?wtA.L:wtA.R;let a=r[0],b=r[1];if(R.filllowL!==undefined&&Math.abs(R.filllowL+G.fillT-a)<1)a=R.filllowL;if(R.filllowR!==undefined&&Math.abs(R.filllowR-b)<1)b+=G.fillT;
        if(w!=='A'){const v=L.res.resv[w==='B'?'L':'R'].low;if(v){if(w==='B'&&Math.abs(b-(LL-v))<1)b=LL-oA;if(w==='C'&&Math.abs(a-v)<1)a=oA}
          if(cvO(w==='B'?'L':'R','low')){if(w==='C'&&a<oA)a=oA;if(w==='B'&&b>LL-oA)b=LL-oA}}
        const jl=w==='C'&&Math.abs(a-oA)<1,jr=w==='B'&&Math.abs(b-LL+oA)<1,b0=[a,b];
        const M=r[2],e0=M[0],e1=M[M.length-1],wr=G.wtR&&G.wtR[w]||{},fr=q=>q.c.d.front;let rl=0,rr=0; // скругления за торцевыми шкафами
        if(e1.m.rd&&e1.m.rd.type==='end'&&e1.m.rd.sd!=='L'&&Math.abs(b-e1.X-e1.wd)<1){const oh=Math.max(0,over-fr(e1));b=r1(b+oh);rr=rdForm(e1.m,e1.c.d).R+oh}
        if(e0.m.rd&&e0.m.rd.type==='end'&&e0.m.rd.sd==='L'&&Math.abs(a-e0.X)<1){const oh=Math.max(0,over-fr(e0));a=r1(a-oh);rl=rdForm(e0.m,e0.c.d).R+oh}
        if(!jl&&+E.l){a=r1(Math.min(a-E.l,b-50))}if(!jr&&+E.r){b=r1(Math.max(b+ +E.r,a+50))}if(has1(wr.L)&&i===0)rl=+wr.L;if(has1(wr.R)&&i===rn.length-1)rr=+wr.R;if(has1(E.rl))rl=+E.rl;if(has1(E.rr))rr=+E.rr;rl=Math.max(0,Math.min(rl,over));rr=Math.max(0,Math.min(rr,over,b-a-rl));
        const bw=M.filter(q=>q.m.rd&&q.m.rd.type!=='end'&&q.X>=a+rl-.6&&q.X+q.wd<=b-rr+.6).map(q=>{const f=rdForm(q.m,q.c.d);return{x0:r1(q.X-a),x1:r1(q.X+q.wd-a),s:f.s,bow:f.bow}}),sm=Math.max(0,...bw.filter(q=>q.bow).map(q=>q.s));
        if(b-a>5){const g={key,name:`Столешница${rn.length>1?' '+(i+1):''}, стена ${w}`,wn:rn.length>1?i+1:0,jl,jr,l0:r1(b0[1]-b0[0]),mat:'wt',code:E.c||G.mat.w,w,X:r1(a),x:0,y:h.legs+h.lowH,z:0,sx:r1(b-a),sy:h.wt,sz:over,L:r1(b-a),B:r1(over+sm),T:h.wt,e:[0,0,0,0],note:'покупная столешница',or:'H'};
          if(rl||rr||bw.length){const o=wtOutline(g.sx,over,rl,rr,bw);g.poly=o.poly;g.sg=o.sg;g.rl=r1(rl);g.rr=r1(rr);g.sm=r1(sm);g.note+=[rl?`, слева R${g.rl}`:'',rr?`, справа R${g.rr}`:'',bw.length?', перед по дуге':''].join('')}wtPut(g,M.filter(q=>q.m.kind!=='gap'||q.m.hob||q.m.sk),LL)}});
      if(w==='A')R.low.filter(q=>q.m.corner==='diag'&&q.m.lvl==='low'&&q.c.off&&!q.m.free2).forEach(q=>wtL.push(()=>{ // вставка столешницы в скошенный или вогнутый угол
        const sB=q.m.side==='R'?'C':'B',Lb=gen.filter(g=>g.mat==='wt'&&g.w===sB&&!g.fil),oz=q.m.side==='R'?wtA.R:wtA.L,ox=Lb.length?Lb[sB==='C'?0:Lb.length-1].sz:+G.wtD,W=q.wd,WB=q.m.WB||q.m.W,fk=q.c.off(-(Math.min(ox,oz)-q.c.d.front)),z=[];if(q.m.cc)fk.forEach(p=>{if(p[0]>=ox-.5&&p[1]>=oz-.5)z.push(p)});else{const[A,B]=fk,k=(B[1]-A[1])/(B[0]-A[0]);z.push([A[0]+(oz-A[1])/k,oz],[ox,A[1]+k*(ox-A[0])])}
        if(z.length<2||z.some(p=>p[0]<ox-.5||p[1]<oz-.5))return;let P=[[ox,oz],...z];const x1=Math.max(...P.map(p=>p[0])),z1=Math.max(...P.map(p=>p[1]));P=ptsR(P.map(p=>[q.m.side==='R'?x1-p[0]:p[0]-ox,p[1]-oz]));const X=q.m.side==='R'?q.X+W-x1:q.X+ox;
        const key='wtc'+q.no;wtPut({key,jl:true,jr:true,name:'Столешница: вставка в угол',mat:'wt',fil:1,code:wtE(key).c||G.mat.w,w,X:r1(X),x:0,y:h.legs+h.lowH,z:r1(oz),sx:r1(x1-ox),sy:h.wt,sz:r1(z1-oz),L:r1(x1-ox),B:r1(z1-oz),T:h.wt,e:[0,0,0,0],note:q.m.cc?'вогнутая кромка, на стяжках':'скос, на стяжках',or:'H',poly:P,sg:P.map((p,i)=>['l',...p,...P[(i+1)%P.length]])},[],1e9)}));
      if(w!=='A'&&!rn.length){const sd=w==='B'?'L':'R',ca=L.res.A.low.find(o=>o.m.corner==='L'&&o.m.side===sd);if(ca){const key='wt'+w,E=wtE(key),over=wtDp(key),oA=w==='B'?wtA.L:wtA.R,l0=(ca.m.WB||ca.m.W)-oA,ov=+(w==='B'?E.l:E.r)||0,l=Math.max(50,l0+ov);if(l0>5)wtPut({key,jl:w==='C',jr:w==='B',l0:r1(l0),nor:1,name:`Столешница, стена ${w}`,mat:'wt',code:E.c||G.mat.w,w,X:r1(w==='B'?LL-oA-l:oA),x:0,y:h.legs+h.lowH,z:0,sx:r1(l),sy:h.wt,sz:over,L:r1(l),B:over,T:h.wt,e:[0,0,0,0],note:'покупная столешница',or:'H'},[],LL)}}}
    if(G.ledUnder){const rn=runs(R.up,q=>q.m.kind==='cab'&&!q.m.hood&&!(q.m.rd&&q.m.rd.type==='end'));rn.forEach(r=>{const l=r[1]-r[0];gen.push({key:'led'+w+r[0],vis:'led',w,X:r[0]+10,x:0,y:h.upY-7,z:du.dc*+0+ (du.f0-60),sx:l-20,sy:6,sz:12});hw.push({n:'LED-лента под верхними шкафами',q:r1(l/1000),note:'м'})})}
  });
  wtL.forEach(f=>f());
  {const pr={G,L,mods};slGen(S,pr,gen,hw,warn)}
  const hwSum=[];const addH=x=>{const e=hwSum.find(y=>y.n===x.n&&y.note===x.note);if(e)e.q=r1(e.q+x.q);else hwSum.push({...x})};
  mods.forEach(o=>o.c.hw.forEach(addH));hw.forEach(addH);
  // общий список деталей
  const list=[];
  mods.forEach(o=>o.c.parts.forEach((p,i)=>{p.no=`${o.no}.${i+1}`;p.pi=i+1;if(!p.buy)list.push({...p,mod:o.no,mid:o.m.id})}));
  gen.filter(p=>!p.vis).forEach((p,i)=>{p.no=`Общ.${i+1}`;if(p.mat!=='wt'&&!p.buy)list.push({...p,mod:0})});
  const wts=gen.filter(g=>g.mat==='wt');mods.forEach(o=>o.c.parts.filter(p=>p.wt).forEach(p=>wts.push(Object.assign(p,{w:o.w,cuts:[],bar:1,sx0:p.sz,sz0:p.sx}))));
  return{L,G,h,mods,gen,hw:hwSum,warn,list,wts,wtOff,redo}}

// ---------- раскрой (гильотинный) ----------
function nestGroup(items,SW,SH,G,canRot){
  const k=+G.kerf,tr=+G.trim,BW=SW-2*tr+k,BH=SH-2*tr+k;const bad=[];
  const its=items.filter(p=>{const a=p.L+k<=BW&&p.B+k<=BH,b=canRot&&p.B+k<=BW&&p.L+k<=BH;if(!a&&!b)bad.push(p);return a||b});
  const sorts=[(a,b)=>b.L*b.B-a.L*a.B,(a,b)=>b.B-a.B||b.L-a.L,(a,b)=>b.L-a.L||b.B-a.B,(a,b)=>Math.max(b.L,b.B)-Math.max(a.L,a.B)];
  let best=null;
  for(const so of sorts)for(const sc of[0,1])for(const sp of[0,1,2]){
    const list=its.slice().sort(so),sheets=[];
    for(const p of list){let b=null;
      sheets.forEach((s,si)=>s.free.forEach((f,fi)=>{for(const ro of canRot?[0,1]:[0]){const w=(ro?p.B:p.L)+k,h=(ro?p.L:p.B)+k;if(w<=f.w+.01&&h<=f.h+.01){const v=sc?f.w*f.h-w*h:Math.min(f.w-w,f.h-h);const q=si*1e9+v;if(!b||q<b.q)b={q,si,fi,ro,w,h}}}}));
      if(!b){sheets.push({free:[{x:0,y:0,w:BW,h:BH}],put:[]});const f=sheets[sheets.length-1].free[0];const ro=(p.L+k<=BW&&p.B+k<=BH)?0:1;b={si:sheets.length-1,fi:0,ro,w:(ro?p.B:p.L)+k,h:(ro?p.L:p.B)+k}}
      const s=sheets[b.si],f=s.free.splice(b.fi,1)[0];s.put.push({p,x:f.x+tr,y:f.y+tr,w:b.w-k,h:b.h-k,rot:b.ro});
      const rw=f.w-b.w,rh=f.h-b.h;const hor=sp===0?rw<rh:sp===1?rw>=rh:rw*b.h<rh*b.w;
      const A=hor?[{x:f.x+b.w,y:f.y,w:rw,h:b.h},{x:f.x,y:f.y+b.h,w:f.w,h:rh}]:[{x:f.x+b.w,y:f.y,w:rw,h:f.h},{x:f.x,y:f.y+b.h,w:b.w,h:rh}];
      A.forEach(r=>{if(r.w>k+5&&r.h>k+5)s.free.push(r)});
      for(let ch=1;ch;){ch=0;for(let i=0;i<s.free.length&&!ch;i++)for(let j=i+1;j<s.free.length;j++){const a=s.free[i],c=s.free[j];
        if(a.x===c.x&&a.w===c.w&&(Math.abs(a.y+a.h-c.y)<.01||Math.abs(c.y+c.h-a.y)<.01)){a.y=Math.min(a.y,c.y);a.h+=c.h}else if(a.y===c.y&&a.h===c.h&&(Math.abs(a.x+a.w-c.x)<.01||Math.abs(c.x+c.w-a.x)<.01)){a.x=Math.min(a.x,c.x);a.w+=c.w}else continue;s.free.splice(j,1);ch=1;break}}}
    const big=sheets.length?Math.max(0,...sheets[sheets.length-1].free.map(f=>f.w*f.h)):0;const score=sheets.length*1e9-big;
    if(!best||score<best.score)best={score,sheets}}
  const mr=+G.minRest;
  best.sheets.forEach(s=>{s.rest=s.free.map(f=>({x:f.x+tr,y:f.y+tr,w:Math.floor(f.w-k),h:Math.floor(f.h-k)})).filter(f=>f.w>=mr&&f.h>=mr).sort((a,b)=>b.w*b.h-a.w*a.h);s.use=s.put.reduce((a,p)=>a+p.w*p.h,0)/(SW*SH)});
  return{sheets:best.sheets,bad}}
function nesting(PR){
  const G=PR.G,g={};PR.list.forEach(p=>{const k=p.code+'|'+p.T;(g[k]=g[k]||[]).push(p)});
  return Object.entries(g).map(([k,items])=>{const [code,T]=k.split('|'),dc=decor(G,code);const gr=dc.k==='w'||(dc.k==='s'&&false);
    const its=items.map(p=>{const hor=G.grainF==='h'&&gr&&/^front|^cp/.test(p.key);return hor?{...p,L:p.B,B:p.L,swap:1}:p});
    const n=nestGroup(its,dc.L,dc.W,G,!gr&&G.rot);return{code,T:+T,dc,gr,items,...n,area:items.reduce((s,p)=>s+p.L*p.B/1e6,0)}}).sort((a,b)=>b.area-a.area)}
function edgeSum(PR){const o={};PR.list.forEach(p=>{const l=(p.e[0]+p.e[1])*p.L+(p.e[2]+p.e[3])*p.B;if(l){const k=p.code+'|'+p.T;o[k]=(o[k]||0)+l}});return Object.entries(o).map(([k,v])=>{const[c,T]=k.split('|');return{code:c,T:+T,dc:decor(PR.G,c),m:Math.ceil(v/100)/10}})}

function newState(kind){
  const S={v:1,id:uid(),G:defaults(),items:{A:{low:[],up:[]},B:{low:[],up:[]},C:{low:[],up:[]}},edge:{},sel:null};
  const a=(w,l,...ids)=>ids.forEach(i=>{const [id,W]=Array.isArray(i)?i:[i];const m=catM(id);if(W)m.W=W;S.items[w][l].push(m)});
  if(kind==='demo'){S.G.LA=3436;a('A','low','tfi','ld3','sink','dw60',['ld2',800],['cargo',200]);a('A','up',['u1',600],['u2',600],['uhood',600],['ulift',800],['uopen',200])}
  if(kind==='corner'){S.G.shape='L';S.G.LA=3000;S.G.LB=2400;S.G.name='Угловая кухня';const c=catM('cl');c.side='L';S.items.A.low.push(c);a('A','low','ovl',['ld2',800],['tov',600]);const u=catM('cul');u.side='L';S.items.A.up.push(u);a('A','up','uhood',['u2',800]);a('B','low','ld3','sink');a('B','up',['u1',500],['u2',800])}
  const mk=(id,o={},f)=>{const m=Object.assign(catM(id),o);if(f)f(m);return m},put=(w,l,...M)=>S.items[w][l].push(...M),dr=(...h)=>({cols:[col(h.map(v=>row('drawer',{h:v})))]}),gd=(sh,o)=>({cols:[col([row('doorL',Object.assign({sh},o))])]});
  // по трём рисункам: скруглённая угловая, кухня с барной стойкой, угловая с холодильником
  if(kind==='ex1'){Object.assign(S.G,{name:'Угловая со скруглёнными торцами',shape:'L',corner:'R',LA:2130,LC:2500,roomH:2600,upH:960,topP:0,splash:600,upD:315,ledUnder:true,handle:'knob',fill:{lowL:false,lowR:false,upL:false,upR:false}});Object.assign(S.G.mat,{f:'H1334 ST9',u:'H1334 ST9',w:'F120 ST76'});
    put('A','low',mk('rlo',{W:365,rd:{type:'end',R:300,door:'open',sd:'L'}}),mk('dw45'),mk('sink',{W:400,cols:[col([row('doorR',{sh:0})])]}),mk('cl',{W:915,WB:915,side:'R',cp:0}));put('C','low',mk('hbo',{W:600}),mk('l1',Object.assign({W:300,name:'Нижний, 4 ящика'},dr(null,null,null,null))));
    put('A','up',mk('rug',{W:380,rd:{type:'end',R:260,door:'bent',sd:'L'}}),mk('u2',{W:800,name:'Сушка'}),mk('cul',{W:630,WB:630,side:'R'}));put('C','up',mk('ugl',{W:300}),mk('uhood',{W:600,H:460}),mk('ugl',{W:300}),mk('ruo',{W:300,rd:{type:'end',R:250,door:'open'}}))}
  if(kind==='ex2'){Object.assign(S.G,{name:'Кухня с барной стойкой',shape:'L',corner:'R',LA:3500,LC:3100,upH:720,fill:{lowL:false,lowR:false,upL:false,upR:false}});
    put('A','low',mk('gap',{W:80}),mk('bar1',{W:700,bar:{len:1900,end:'semi',sup:'leg'}}),mk('ld3',{W:420}),mk('sink',{W:900}),mk('ld2',{W:450}),mk('cl',{W:950,WB:950,side:'R'}));put('C','low',mk('hbo',{W:600}),mk('l1',{W:600}),mk('tff'));
    put('A','up',mk('gapU',{W:780}),mk('u1',{W:450}),mk('ugl',{W:500}),mk('ugl',{W:500}),mk('u1',{W:570}),mk('cud',{W:700,WB:700,side:'R'}));put('C','up',mk('gapU',{W:250}),mk('gapU',{W:600,name:'Вытяжка',hd:{id:'own',t:'dom',w:598,d:500,h:650,h2:1200}}),mk('u1',{W:600}))}
  if(kind==='ex3'){Object.assign(S.G,{name:'Угловая 4350 × 2400',shape:'L',corner:'R',LA:4350,LC:2450,roomH:2380,legs:100,lowH:720,wt:38,splash:600,upH:920,topP:0,handleU:'none',dropU:20,fill:{lowL:false,lowR:false,upL:false,upR:false}});
    put('A','low',mk('frs',{W:950,name:'Холодильник Side-by-Side'}),mk('ld3',{W:600}),mk('sink',{W:800}),mk('dw60'),mk('l2',{W:480}),mk('rlc',{W:920,WB:920,side:'R'}));put('C','low',mk('hbo',{W:600}),mk('rlb',{W:600,rd:{type:'end',R:300,door:'bent'}}));
    put('A','up',mk('gapU',{W:1550}),mk('u2',{W:600,name:'Сушка'}),mk('uga',{W:750}),mk('ugl',{W:450}),mk('u1',{W:350}),mk('ruc',{W:650,WB:650,side:'R'}));put('C','up',mk('gapU',{W:270}),mk('gapU',{W:600,name:'Вытяжка',hd:{id:'own',t:'slant',w:598,d:390,h:650,h2:1000}}),mk('rug',{W:400}))}
  if(kind==='wr'){Object.assign(S.G,{name:'Шкаф',wtOn:false,topP:0,ledUnder:false,plSet:20})}
  if(kind==='war'){Object.assign(S.G,{name:'Шкаф в спальню',LA:2036,plSet:0,wtOn:false,topP:0,lowMinus:0,ledUnder:false});a('A','low','war','war2','war2')}
  return S}
if(typeof module!=='undefined')module.exports={plG,calc,layout,project,nesting,newState,catM,fitModule,mdims,heights,CAT,edgeSum};
