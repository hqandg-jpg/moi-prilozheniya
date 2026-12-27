// Из чего стены: слои снаружи внутрь, толщина, утепление, расход
// l: теплопроводность; q(A,t): расход в материалах ведомости, t в метрах
const LM={
 fac:{n:'Фасад, как выбран у дома',l:0,t:20,c:'#b9733a',out:1},
 vent:{n:'Вентзазор с обрешёткой',l:0,t:25,c:'#eef3f4',gap:1,out:1,q:(A,t)=>({timber:A*.0035})},
 memb:{n:'Ветрозащитная мембрана',l:0,t:0,c:'#2c7fb8',q:A=>({memb:A*1.15})},
 vap:{n:'Пароизоляция',l:0,t:0,c:'#c2255c',q:A=>({vap:A*1.15})},
 osb:{n:'Плита OSB-3',l:.13,t:12,c:'#d8b06a',q:(A,t)=>({osb:A*1.1*t/.012})},
 fw:{n:'Деревянный каркас с ватой',l:.047,t:145,c:'#f0d98a',ins:1,wood:1,q:(A,t)=>({timber:A*t*.135,wool:A*t*.92})},
 sw:{n:'Стальной каркас с ватой',l:.075,t:100,c:'#e3d9a0',ins:1,wood:1,q:(A,t)=>({steel:A*28,wool:A*t*1.05})},
 wool:{n:'Минвата сплошным слоем',l:.036,t:100,c:'#f2e09a',ins:1,q:(A,t)=>({wool:A*t*1.05})},
 eps:{n:'Пенопласт фасадный EPS',l:.036,t:150,c:'#f4f4f0',ins:1,q:(A,t)=>({eps:A*t*1.05})},
 xps:{n:'Пеноплекс XPS',l:.034,t:100,c:'#f3b8a4',ins:1,q:(A,t)=>({xps:A*t*1.05})},
 pir:{n:'Плиты PIR',l:.023,t:100,c:'#efe3b0',ins:1,q:(A,t)=>({w_pir:A*t*1.05})},
 sip:{n:'СИП-панель',l:.045,t:174,c:'#ecd9a8',main:1,q:(A,t)=>({sip:A*1.08*t/.174,timber:A*.011,foam:A/9})},
 gas:{n:'Газобетон',l:.11,t:240,c:'#dfe1dd',main:1,q:(A,t)=>({gas:A*t*1.05,glue:A*t*.8})},
 cer:{n:'Керамоблок',l:.2,t:250,c:'#c8714e',main:1,q:(A,t)=>({cer:A*10.7*1.05*t/.25,mort:A*.9*t/.25})},
 sil:{n:'Силикатный блок',l:.8,t:180,c:'#d9d9d4',main:1,q:(A,t)=>({w_sil:A*t*1.05,mort:A*.5})},
 brk:{n:'Кирпич полнотелый',l:.77,t:120,c:'#a4553d',main:1,q:(A,t)=>({w_brk:A*t*1.05,mort:A*7*t})},
 conc:{n:'Железобетон',l:2,t:150,c:'#a9aaa6',main:1,q:(A,t)=>({conc:A*t*1.03,rebar:A*t*80})},
 wood:{n:'Брус деревянный',l:.13,t:200,c:'#c99c68',main:1,q:(A,t)=>({timber:A*t*1.08})},
 gyp:{n:'Гипсокартон',l:.23,t:12.5,c:'#e9e9e6',q:(A,t)=>({gyp:A*1.05*Math.max(1,t/.0125*.75+.25)})},
 gvl:{n:'Гипсоволокно ГВЛ',l:.3,t:12.5,c:'#dcdcd4',q:(A,t)=>({w_gvl:A*1.05*t/.0125})},
 csp:{n:'Цементная плита',l:.26,t:12,c:'#b8bab5',q:(A,t)=>({w_csp:A*1.05*t/.012})},
 ply:{n:'Фанера',l:.15,t:12,c:'#dcb880',q:(A,t)=>({w_ply:A*1.08*t/.012})},
 vag:{n:'Вагонка',l:.13,t:14,c:'#d9a566',q:(A,t)=>({w_vag:A*1.1})},
 imi:{n:'Имитация бруса внутри',l:.13,t:20,c:'#cf9a5c',q:(A,t)=>({w_imi:A*1.1})},
 plin:{n:'Штукатурка внутренняя',l:.7,t:10,c:'#efece4',q:(A,t)=>({plin:A*t/.01})},
 svc:{n:'Обрешётка под кабели',l:.15,t:40,c:'#f6f0df',q:A=>({timber:A*.0045})}};
Object.assign(PRICE,{w_pir:['Плиты PIR','м³',950],w_sil:['Силикатные блоки','м³',430],w_brk:['Кирпич полнотелый','м³',620],w_gvl:['Гипсоволокно с профилем','м²',42],w_csp:['Цементная плита','м²',45],w_ply:['Фанера 12 мм','м²',48],w_vag:['Вагонка','м²',75],w_imi:['Имитация бруса внутри','м²',85]});
const L_=(...a)=>a.map(([m,t])=>({m,t:t??LM[m].t}));
const WPRE={frame:{ext:L_(['fac'],['vent'],['memb'],['osb'],['fw',145],['vap'],['gyp']),int:L_(['gyp'],['fw',95],['gyp'])},sip:{ext:L_(['fac'],['vent'],['memb'],['sip'],['gyp']),int:L_(['gyp'],['fw',95],['gyp'])},gas:{ext:L_(['fac',10],['eps',120],['gas',240],['plin']),int:L_(['plin'],['gas',120],['plin'])},brick:{ext:L_(['fac',10],['eps',150],['cer',250],['plin']),int:L_(['plin'],['cer',115],['plin'])},steel:{ext:L_(['fac',5],['sw',100],['vap'],['gyp']),int:L_(['gyp'],['sw',50],['gyp'])}};
const WVAR=[['Каркас 145 мм','frame',null],['Каркас тёплый: 195 мм и ещё 50 внутри','frame',L_(['fac'],['vent'],['memb'],['osb'],['fw',195],['vap'],['wool',50],['gyp'])],['Каркас с пенопластом снаружи','frame',L_(['fac',10],['eps',100],['osb'],['fw',145],['vap'],['gyp'])],['Каркас, внутри вагонка','frame',L_(['fac'],['vent'],['memb'],['osb'],['fw',195],['vap'],['svc'],['vag'])],['СИП-панель 174','sip',null],['Газобетон 240 и пенопласт','gas',null],['Газобетон 360 без утеплителя','gas',L_(['fac',15],['gas',360],['plin'])],['Керамоблок и пенопласт','brick',null],['Силикат и минвата 200','brick',L_(['fac'],['wool',200],['sil',180],['plin'])],['Брус 200 мм','frame',L_(['fac'],['vent'],['memb'],['wool',100],['wood',200])]];
const wlOf=(b,k)=>b.wl?.[k]||WPRE[b.sys]?.[k]||WPRE.frame[k];
const wlSum=L=>R2(L.reduce((s,q)=>s+(+q.t||0),0));
// слои снаружи от вентзазора тепло не держат
function wlU(L,int){const i=L.findIndex(q=>q.m==='vent');let R=int?.26:i>=0?.26:.17;L.forEach((q,j)=>{if(j>i&&LM[q.m].l)R+=q.t/1000/LM[q.m].l});return 1/R}
function wlQ(add,sec,b,k,A,fac){for(const q of wlOf(b,k)){if(q.m==='fac'){if(fac)add(sec,'f_'+fac,A*1.08);continue}const r=LM[q.m].q?.(A,q.t/1000)||{};for(const p in r)add(sec,p,r[p])}}
function wlTune(b,k,te){// толщину меняет самый толстый несущий или утепляющий слой
 const L=b.wl?.[k];if(!L)return te;const m=L.filter(q=>LM[q.m].ins||LM[q.m].main).sort((a,c)=>c.t-a.t)[0];if(m)m.t=Math.max(20,R2(m.t+te*1000-wlSum(L)));return Math.round(wlSum(L))/1000}
let WQ={k:'ext',adv:0};
function openWalls(){const b=curB();if(!b){hint('Сначала добавьте дом');return}delete $('#dlg').dataset.w;drawWalls();if(!$('#dlg').open)$('#dlg').showModal()}
function wlSvg(L,int){const T=Math.max(60,wlSum(L)),W=640,k=(W-60)/T;let x=30,s='';L.forEach((q,i)=>{const M=LM[q.m],w=Math.max(3,q.t*k),h=150;let c=M.c;if(q.m==='fac')c=curB().facC;s+=`<rect x="${x.toFixed(1)}" y="26" width="${w.toFixed(1)}" height="${h}" fill="${c}" stroke="#2229" stroke-width="1"/>`;if(M.ins)for(let y=34;y<170;y+=18)s+=`<path d="M${(x+2).toFixed(1)} ${y}q${(w/4).toFixed(1)} -9 ${(w/2-2).toFixed(1)} 0t${(w/2-2).toFixed(1)} 0" fill="none" stroke="#0003"/>`;if(M.wood&&w>18)s+=`<rect x="${x.toFixed(1)}" y="78" width="${w.toFixed(1)}" height="16" fill="${q.m==='sw'?'#8e979b':'#c08a4e'}" stroke="#2227"/>`;s+=`<text x="${(x+w/2).toFixed(1)}" y="${i%2?193:19}" text-anchor="middle" font-size="15" fill="currentColor">${i+1}</text>`;x+=w});return`<svg viewBox="0 0 ${W} 214" style="width:100%;display:block" role="img" aria-label="Разрез стены"><text x="30" y="212" font-size="15" fill="currentColor">${int?'':'улица'}</text><text x="${W-30}" y="212" font-size="15" text-anchor="end" fill="currentColor">${int?'':'дом'}</text>${s}</svg>`}
function drawWalls(){const b=curB(),D=$('#dlg'),y=D.scrollTop,k=WQ.k,L=wlOf(b,k==='roof'?'ext':k),int=k==='int',S1=wlSum(L),U=wlU(L,int),cur=Math.round((int?b.ti:b.te)*1000);const opts=m=>Object.entries(LM).filter(([q])=>!(int&&(q==='fac'||q==='vent'))).map(([q,M])=>`<option value="${q}" ${q===m?'selected':''}>${M.n}</option>`).join('');
 D.innerHTML=`<div class="dh"><h2>Из чего стены</h2><button data-a="close" aria-label="Закрыть">${ic('x')}</button></div><div class="names">${[['ext','Наружные'],['int','Перегородки'],['roof','Крыша и пол']].map(([q,n])=>`<button data-wl="tab:${q}" ${k===q?'aria-pressed="true"':''}>${n}</button>`).join('')}</div>`+(k==='roof'?`<p class="note">Толщина утеплителя идёт в расчёт материалов и тепла.</p>${[['rI','Минвата в крыше, мм',250],['fI',b.found.t==='slab'||b.found.t==='strip'?'Утеплитель под полом XPS, мм':'Минвата в полу, мм',b.found.t==='pile'?200:b.found.t==='strip'?120:150]].map(([q,n,d])=>`<div class="fl"><label for="wl-${q}">${n}</label><input id="wl-${q}" data-wli="${q}" inputmode="decimal" value="${b[q]??d}"></div><p class="note">U около ${fmt(1/((q==='rI'?.14:.21)+(b[q]??d)/1000/(q==='rI'?.042:b.found.t==='pile'?.047:.034)),2)} Вт/м²К, норма не больше ${q==='rI'?'0,15':b.found.t==='pile'?'0,15':'0,30'}</p>`).join('')}`:
 `${wlSvg(L,int)}<div class="wls"><b>${fmt(S1,1)} мм</b><span>толщина</span>${int?'':`<b class="${U<=.2049?'ok':'bad'}">U ${fmt(U,2)}</b><span>${U<=.2049?'тепло, норма 0,20':'холоднее нормы 0,20'}</span>`}</div>
 ${b.wl?.[k]?'':`<button class="act main" data-wl="use:1">${ic('ok')}<span>Поставить в дом, сейчас там ${cur} мм</span></button>`}
 <h3>Слои ${int?'':'с улицы внутрь'}</h3>${L.map((q,i)=>`<div class="wlr"><i style="background:${q.m==='fac'?b.facC:LM[q.m].c}">${i+1}</i><select data-wlm="${i}" aria-label="Материал слоя ${i+1}">${opts(q.m)}</select><input data-wlt="${i}" inputmode="decimal" value="${String(q.t).replace('.',',')}" aria-label="Толщина, мм" ${['memb','vap'].includes(q.m)?'disabled':''}><button data-wl="up:${i}" aria-label="Наружу" ${i?'':'disabled'}>↑</button><button data-wl="dn:${i}" aria-label="Внутрь" ${i<L.length-1?'':'disabled'}>↓</button><button data-wl="del:${i}" aria-label="Убрать слой" ${L.length>1?'':'disabled'}>${ic('x')}</button></div>`).join('')}
 <button class="act" data-wl="add:1">${ic('plus')}<span>Добавить слой ${int?'':'изнутри'}</span></button>
 ${int?'':`<div class="fl"><label for="wlf">Наружная обшивка</label><select id="wlf" data-wlf="1">${optsOf(FACADES).map(([q,n])=>`<option value="${q}" ${q===b.fac?'selected':''}>${n}</option>`).join('')}</select></div><h3>Готовые варианты</h3><div class="cards wide">${WVAR.map(([n,s,l],i)=>{const q=l||WPRE[s].ext;return`<button data-wl="var:${i}"><span>${n}</span><small>${fmt(wlSum(q),0)} мм, U ${fmt(wlU(q),2)}</small></button>`}).join('')}</div>`}
 <p class="note">Краску, плитку и обои для каждой комнаты выбирайте в «Дизайн», «Комната». U посчитан приблизительно, для разрешения на строительство его считает проектировщик.</p>`);D.scrollTop=y}
function wlEdit(b){b.wl=b.wl||{};if(WQ.k!=='roof'&&!b.wl[WQ.k])b.wl[WQ.k]=clone(wlOf(b,WQ.k));return b.wl[WQ.k]}
function wlDone(b){if(b.wl?.ext)b.te=clamp(Math.round(wlSum(b.wl.ext))/1000,.04,.9);if(b.wl?.int)b.ti=clamp(Math.round(wlSum(b.wl.int))/1000,.04,.6);dirty();commit();drawWalls()}
document.addEventListener('click',e=>{const t=e.target.closest('[data-wl]');if(!t)return;const[k,v]=t.dataset.wl.split(':'),b=curB();if(k==='tab'){WQ.k=v;drawWalls();return}if(k==='var'){const[,s,l]=WVAR[+v];b.sys=s;b.wl={ext:clone(l||WPRE[s].ext),int:clone(WPRE[s].int)};wlDone(b);return}const L=wlEdit(b),i=+v;if(k==='up')[L[i-1],L[i]]=[L[i],L[i-1]];else if(k==='dn')[L[i+1],L[i]]=[L[i],L[i+1]];else if(k==='del')L.splice(i,1);else if(k==='add')L.push({m:'gyp',t:12.5});wlDone(b)});
document.addEventListener('change',e=>{const t=e.target,D=t.dataset,b=D&&(D.wlm||D.wlt||D.wlf||D.wli)&&curB();if(!b)return;if(D.wlf){b.fac=t.value;b.facC=FACADES[t.value].c;wlDone(b);return}const n=N_(t.value);if(D.wli){if(n!=null)b[D.wli]=clamp(n,0,600);wlDone(b);return}const L=wlEdit(b);if(D.wlm){const q=L[+D.wlm];q.m=t.value;q.t=LM[t.value].t}else if(n!=null)L[+D.wlt].t=clamp(n,1,600);wlDone(b)});
