// Столешница: выбор в 3D и в списках, правка размеров каждой
let selW=null;
const wtOne=k=>PR.gen.find(g=>g.key===k&&g.mat==='wt'),wtGone=k=>(PR.wtOff||[]).find(g=>g.key===k);
const wtSz=p=>`${r1(p.sx)}×${r1(p.sz+(p.sm||0))}×${r1(p.sy)}`;
function wtPick(k){selW=k;S.sel=null;selK=null;selC=null;const p=wtOne(k);if(!['mods','parts'].includes(tab)||tab==='parts'&&!p)tab='mods';if(tab==='parts')openD['wt_'+k]=true;
  if(!p)$('info').textContent='';calcAll();panel(0);if(tab==='parts'){const e=document.querySelector(`[data-d="wt_${k}"]`);if(e)$('panel').scrollTop=e.offsetTop-$('panel').offsetTop-8}}
const wtRow=(p,n)=>`<tr data-wtk="${p.key}" style="cursor:pointer"><td style="width:40px"><b>Ст</b></td><td>${esc(n||p.name)}${p.off?' (убрана)':''}</td><td class="n">${p.off?'':wtSz(p)}</td></tr>`;
const wtAll=w=>[...PR.gen.filter(g=>g.mat==='wt'),...(PR.wtOff||[])].filter(g=>!w||g.w===w).sort((a,b)=>a.key<b.key?-1:1);
const wtRows=w=>S.G.wtOn?wtAll(w).map(p=>wtRow(p)).join(''):'';
const wtNum=(l,K,k,E)=>`<label class="f">${l}<input type="text" inputmode="text" autocomplete="off" data-wtn="${K}|${k}" value="${E[k]||''}" placeholder="0"></label>`;
function wtFields(p){const G=S.G,K=p.key,P='S.G.wtE.'+K+'.',E=(G.wtE||{})[K]||{},own=Object.keys(E).some(k=>has1(E[k])),i=+K.slice(3),last=!PR.gen.some(g=>g.key==='wt'+p.w+(i+1)),R=(G.wtR||{})[p.w]||{};
  if(p.fil)return`<p class="mut">Вставка в угол, её размер считается от соседних столешниц.</p>${decBtn('Декор','S.G.wtE.'+K+'.c',p.code)}<div class="g2" style="margin-top:9px">${wtSel()}</div>`;
  return`<div class="g2"><label class="f">Длина<input type="number" inputmode="decimal" step="any" data-wtl="${K}" value="${r1(p.sx)}"></label>${fN('Глубина',P+'d',{nul:1,ph:G.wtD})}${p.jl?'':wtNum('Удлинить слева (−20 укоротит)',K,'l',E)}${p.jr?'':wtNum('Удлинить справа (−20 укоротит)',K,'r',E)}${p.nor?'':fN('Радиус угла слева',P+'rl',{nul:1,ph:has1(R.L)&&i===0?R.L:p.rl||0})+fN('Радиус угла справа',P+'rr',{nul:1,ph:has1(R.R)&&last?R.R:p.rr||0})}${wtSel()}</div>
  ${p.jl||p.jr?`<p class="mut">${p.jl?'Слева':'Справа'} примыкает к столешнице стены A.</p>`:''}${p.fr!==null&&p.fr!==undefined?`<p class="mut" style="margin-top:8px">Свес над фасадами спереди: ${p.fr} мм. Толщина одна на всю кухню, от неё зависит высота.</p>`:'<p class="mut" style="margin-top:8px">Толщина одна на всю кухню, от неё зависит высота.</p>'}
  ${decBtn('Декор этой столешницы','S.G.wtE.'+K+'.c',p.code)}
  <div class="rw" style="margin-top:9px">${own?`<button class="btn s" data-wtx="rs|${K}">Вернуть как было по умолчанию</button>`:''}<button class="btn s" data-wtx="off|${K}">Убрать эту столешницу</button></div>`}
function wtCuts(p){const nm=c=>{const o=PR.mods.find(o=>o.c.hob===c.p||o.c.sink===c.p);return o?`<div class="rw"><button class="btn s" data-sel="${o.m.id}">Изменить: ${o.no?'шкаф №'+o.no:esc(o.m.name)}</button></div>`:''};
  return`${wtTxt(p).map(s=>`<p class="mut">${s}</p>`).join('')}${toSVG(drawWt(p),{label:'Столешница'})}${p.cuts.map((c,i)=>`<h3>Вырез ${i+1}: ${esc(apName(c.o))}</h3>${wtBox(p,i)}${nm(c)}`).join('')||(p.bar||p.fil?'':'<p class="mut">Вырезов нет. Варочную или мойку выберите в нижнем шкафу, вырез появится сам.</p>')}`}
const wtDx='<div class="rw"><button class="btn" id="wtdxf">Столешницы DXF для ЧПУ</button></div>';
const wtBack=(p,s)=>`<p class="mut">${esc(p.name)} убрана.</p><div class="rw"><button class="btn ${s||'p'}" data-wtx="on|${p.key}">Вернуть столешницу</button></div>`;
function wtUI(k){const p=wtOne(k),g=p||wtGone(k);if(!g)return'';const b='<div class="rw" style="margin-bottom:8px"><button class="btn s" data-desel="1">← Все шкафы</button></div>';
  return p?`${b}<h2>${esc(p.name)}</h2><p class="mut">${wtSz(p)} мм</p>${wtFields(p)}<h3>Чертёж</h3>${wtCuts(p)}${wtDx}`:`${b}<h2>Столешница</h2>${wtBack(g)}`}
// вкладка «Детали»: каждая столешница отдельной строкой
function wtParts(){const L=[...PR.wts.map(p=>det('wt_'+(p.bar?p.no:p.key),`${p.bar?`Барная столешница ${p.no}`:esc(p.name)}: ${wtSz(p)}`,(p.bar?(()=>{const o=PR.mods.find(o=>o.c.parts.includes(p));return o?`<div class="rw"><button class="btn s" data-sel="${o.m.id}">Изменить: №${o.no} ${esc(o.m.name)}</button></div>`:''})():wtFields(p))+wtCuts(p)+wtDx)),...(PR.wtOff||[]).map(p=>det('wt_'+p.key,esc(p.name)+' (убрана)',wtBack(p,'s')))];return L.join('')}
// вкладка «Настройки»
function wtSet(){const G=S.G,L=wtAll();return det('wts','Столешница',`${fC('Столешница есть','S.G.wtOn')}${G.wtOn?`<div class="g2">${wtSel()}${fN('Глубина для всех','S.G.wtD')}</div><div style="height:9px"></div>${decBtn('Декор для всех','S.G.mat.w',G.mat.w)}${L.length?`<h3>Изменить каждую отдельно</h3><table>${L.map(p=>wtRow(p)).join('')}</table>`:''}<p class="mut" style="margin-top:9px">Нажмите на строку или на саму столешницу в 3D: там длина, глубина, свесы, скругления и декор.</p>`:''}`)}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-wtk],[data-wtx]');if(!t)return;if(t.dataset.wtk){wtPick(t.dataset.wtk);return}
  const[c,k]=t.dataset.wtx.split('|'),G=S.G;G.wtE=G.wtE||{};if(c==='rs')delete G.wtE[k];else G.wtE[k]=Object.assign({},G.wtE[k],{off:c==='off'});if(c==='on')delete G.wtE[k].off;commit();toast(c==='rs'?'Вернул размеры по умолчанию':c==='off'?'Столешницу убрал':'Столешницу вернул')});
document.addEventListener('change',e=>{const q=e.target.dataset&&e.target.dataset.wtn;if(!q)return;const[k,s]=q.split('|'),G=S.G,v=r1(parseFloat(e.target.value.replace(',','.').replace(/[−–]/,'-'))||0),E=(G.wtE=G.wtE||{})[k]=Object.assign({},G.wtE[k]);if(v)E[s]=v;else delete E[s];commit()});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.wtl;if(!k)return;const v=+e.target.value,p=wtOne(k);if(!p||!(v>=50)){panel(1);return}
  const G=S.G,E=(G.wtE=G.wtE||{})[k]=Object.assign({},G.wtE[k]),s=p.jr?'l':'r';E[s]=r1((+E[s]||0)+v-p.sx);if(!E[s])delete E[s];commit()});
const wtInfo=()=>{const p=selW&&wtOne(selW);if(selW)$('info').textContent=p?`${p.name}: ${wtSz(p)} мм`:''};
