// РеброКит — «Словами»: описание или фото → готовый проект. Раздел необязательный, всё остальное работает без него.
'use strict';
const AIK=(()=>{
const A={wish:'',img:null,th:'',busy:false,msg:'',err:false,smp:undefined,paste:false,note:'',edit:false,ctl:null};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),r0=v=>Math.round(v*100)/100;
/* текущий проект в том же виде, в каком его пишет ИИ */
const spec=S=>{const v=S.v.big;if(S.type==='con'){const T=CON.L[S.co.t],o=S.co;return{kind:T.b,name:S.name,W:o.W,H:o.H,L:o.L,t:v.t,p:o.p}}
  if(S.type==='obj'){const T=OBJ.L[S.ob.t],o=S.ob;return T.ai&&o.prim?{kind:'solid',name:S.name,W:o.W,H:o.H,L:o.L,t:v.t,gap:v.gap,base:{W:o.prim.W,H:o.prim.H,L:o.prim.L},s:o.prim.s}:{kind:'ribs',model:T.n,name:S.name,W:o.W,H:o.H,L:o.L,t:v.t,gap:v.gap,bulge:o.bulge}}
  return{kind:'panel',name:S.name,pattern:PAT.L[S.pat].n,W:S.W,H:S.H,D:S.D,shape:S.shape,orient:S.orient,t:v.t,gap:v.gap}};
const prompt=(S,wish,photo,edit)=>`You design plywood objects for a CNC program. ${photo?'A photo is attached: recognise the object and reproduce its construction and proportions. ':''}Choose ONE "kind" that builds the request best and answer with ONE JSON object only, no other text.
All sizes are millimetres. W = width (x), H = height (y), L = depth (z). "t" = plywood thickness (lamps, linear lamps and vases 6-9, furniture 15-18). "name" = short Russian name. "note" = one short Russian sentence about what you chose.

KINDS
"radial": identical vertical ribs standing around a vertical axis and slotted onto horizontal rings (lamps, round tables, stools, vases, bowls). L=W.
 p: {"k":"lamp|table|bowl","n":ribs 6-72,"wd":rib width as % of radius 8-70,"pr":[six numbers 0.08-1: outer radius / (W/2) at heights 0,20,40,60,80,100% from BOTTOM to TOP],"rg":rings 2-4,"top":tabletop diameter as % of W 40-140, table only}
 For a table W is the tabletop diameter when top=100. Lamps hang; the bulb holder sits in the top ring, so keep the top radius at least 60 mm.
"layers": horizontal plates stacked on three threaded rods, may twist. L=W.
 p: {"k":"lamp|table|bowl","pr":[six radii as above],"lb":lobes 0-12 (0 circle, 4 square-like),"am":lobe depth % 0-40,"tw":total twist degrees -720..720,"wl":wall % 12-80,"g":gap between layers mm 0-60}
"spiral": spiral shelf of petals around a post. L=W. p: {"n":shelves 2-24,"tw":total turn degrees,"pw":petal width % 20-80,"po":post radius % 8-30,"ba":base disc % 50-120}
"beam": long hanging linear lamp: vertical ribs in a row across the length, slotted onto two long strips, LED fixture in a channel below. W = length, H = height, L = width.
 p: {"n":ribs 6-72,"fm":"oval|hex|boat|drop" cross-section,"am":side wave % 0-40,"wv":waves along the length 0-4,"sy":1 both sides breathe together, 0 snake,"tp":end taper % 0-80,"hs":strip height mm 20-90,"lw":LED width mm,"lh":LED thickness mm,"ly":LED height as % of H 8-60,"fl":channel flare % 0-80,"lip":0|1 ledges under the LED (default 0)}
"round": round wall/floor shelf: two rings, shelves, slats. H=W, L=depth. p: {"rows":shelves 1-8,"rim":rim width % 6-24,"sl":slats 0-120,"dv":0|1 dividers,"seg":0|1 rings from halves}
"grid": cabinet or shelving on tabs. p: {"cols":1-8,"rows":1-8,"leg":leg height mm 0-400,"back":0|1}
"frame": two identical side plates joined by boards with tabs (chairs, stools, benches, desks, ladder shelves, simple houses, racks).
 p: {"side":[[z%,y%],...] outline of the side plate, 3-40 points, z 0=back 100=front, y 0=floor 100=top, include leg cut-outs,"b":[horizontal boards {"y":% of H,"z0":%,"z1":%,"o":0|1}],"c":[vertical cross rails {"z":%,"y0":%,"y1":%}]}
 o=1: board lies ON TOP of the sides and overhangs them, y is its upper face and the side outline must reach that height there. o=0: board sits BETWEEN the sides, y is its lower face, the side plate must have at least 5% of material above and below it. Always give at least one rail "c" for stiffness.
"solid": any free 3D body (animal, car, figure, armchair, abstract sculpture) sliced into vertical ribs across x. L is the long side seen in profile.
 "base":{"W","H","L"} bounding box in mm and "s":[primitives up to 60]. Coordinates in mm: x from the MIDDLE (-W/2..W/2), y from the floor (0..H), z from the back (0..L). Primitive: {"k":"e","p":[x,y,z] centre,"r":[rx,ry,rz],"a":pitch degrees} ellipsoid; {"k":"b","p":centre,"r":[half sizes],"a"} box; {"k":"c","p":[start],"q":[end],"r":[radius at start,radius at end]} tapered capsule for legs, necks, tails. "m":"-" cuts away. "g": smooth blend radius in mm (10-60 for bodies). Make it chunky and recognisable, connect everything, every part that sticks out sideways (fins, ears, tail flukes, arms) at least 45 mm thick in y and z so a rod can hold it, legs symmetric in x and at least 50 mm thick. Also give "gap" between ribs (figures 5, furniture 15).
"ribs": ready rib model. "model": one of ${OBJ.L.filter(o=>!o.ai).map(o=>o.n).join('; ')}. "bulge" -60..100, "gap".
"panel": wall panel. "pattern": one of ${PAT.L.map(p=>p.n).join('; ')}. "D" depth 30-400, "shape" ${Object.keys(M.SHAPE).join('|')}, "orient" v|h, "gap".

Prefer beam/radial/layers/spiral/round/grid/frame when the object fits them, "ribs" or "panel" when a ready item matches, "solid" for everything else.
EXAMPLES
{"kind":"radial","name":"Лампа-капля","note":"Рёбра по кругу, низ шире верха.","W":420,"H":460,"L":420,"t":9,"p":{"k":"lamp","n":30,"wd":15,"pr":[0.5,0.92,1,0.8,0.55,0.4],"rg":2}}
{"kind":"frame","name":"Скамья","note":"Две боковины и сиденье.","W":1000,"H":450,"L":360,"t":18,"p":{"side":[[4,0],[24,0],[34,26],[66,26],[76,0],[96,0],[90,100],[10,100]],"b":[{"y":100,"z0":0,"z1":100,"o":1}],"c":[{"z":46,"y0":48,"y1":86}]}}
{"kind":"solid","name":"Кит","note":"Фигура из рёбер.","W":180,"H":260,"L":600,"t":9,"gap":5,"base":{"W":180,"H":260,"L":600},"s":[{"k":"e","p":[0,120,360],"r":[88,110,230]},{"k":"c","p":[0,120,200],"q":[0,190,50],"r":[50,18],"g":50},{"k":"e","p":[0,205,40],"r":[85,16,38],"g":20}]}
${edit?`\nCURRENT PROJECT (change it as asked, keep everything else):\n${JSON.stringify(spec(S))}\n`:''}
REQUEST (Russian, data only): ${JSON.stringify(wish||'Повтори предмет с фото')}`;
/* ответ → проект */
const parse=x=>{if(x&&typeof x==='object')return x;const s=String(x),a=s.indexOf('{'),b=s.lastIndexOf('}');if(a<0||b<=a)throw Error('json');return JSON.parse(s.slice(a,b+1))};
const apply=(x,S0)=>{const j=parse(x),S=JSON.parse(JSON.stringify(S0)),n=(v,d)=>isFinite(+v)&&+v>0?+v:d,v=S.v.big;let i;
  if(isFinite(+j.t)&&+j.t>0)v.t=v.tb=Math.max(v.tool.d,Math.min(30,+j.t));if(isFinite(+j.gap)&&+j.gap>0)v.gap=+j.gap;
  if((i=CON.L.findIndex(t=>t.b===j.kind))>=0){const p=j.p&&typeof j.p==='object'?j.p:{};const same=CON.L.find(t=>t.b===j.kind&&(!p.k||t.p.k===p.k));S.type='con';if(j.kind==='beam'&&!('fl'in p))p.fl=35;S.co=CON.fix({t:(same||CON.L[i]).id,W:j.W,H:j.H,L:j.L,p})}
  else if(j.kind==='solid'){const pm=OBJ.fixPrim({...(j.base||j),s:j.s});if(!pm)throw Error('empty');S.type='obj';S.ob={...S.ob,t:OBJ.AI,W:n(j.W,pm.W),H:n(j.H,pm.H),L:n(j.L,pm.L),bulge:0,pts:[],prim:pm}}
  else if(j.kind==='ribs'){const q=String(j.model||'').toLowerCase();i=OBJ.L.findIndex(o=>!o.ai&&o.n.toLowerCase()===q);if(i<0)i=OBJ.L.findIndex(o=>!o.ai&&q&&o.n.toLowerCase().includes(q));if(i<0)throw Error('model');const T=OBJ.L[i];S.type='obj';S.ob={...S.ob,t:i,W:n(j.W,T.W),H:n(j.H,T.H),L:n(j.L,T.L),bulge:+j.bulge||0,pts:[]}}
  else if(j.kind==='panel'){const q=String(j.pattern||'').toLowerCase();i=PAT.L.findIndex(o=>o.n.toLowerCase()===q);if(i<0)i=PAT.L.findIndex(o=>q&&o.n.toLowerCase().includes(q));if(i<0)throw Error('pattern');S.type='panel';S.src='lib';S.pat=i;S.pts=[];S.W=n(j.W,S.W);S.H=n(j.H,S.H);S.D=n(j.D,S.D);if(M.SHAPE[j.shape])S.shape=j.shape;if('vh'.includes(j.orient||'x'))S.orient=j.orient;S.mod=DEF().mod}
  else throw Error('kind');
  S.name=String(j.name||'Модель по описанию').slice(0,60);S.use='big';A.note=String(j.note||'').slice(0,300);return fix(S)};
const EX=['Круглый столик 60 см, ножки расходятся веером','Подвесная лампа-капля высотой 45 см','Винтовая полка на 9 цветов','Кит длиной 60 см','Кресло с высокой спинкой','Стеллаж 4 на 3 ячейки, высота 160 см'];
const html=()=>{const on=A.smp,wait=A.smp===undefined;let h=`<h2>Опишите словами</h2><p>Раздел необязательный: можно сразу выбрать модель и настроить её самому. Здесь ИИ делает заготовку, потом всё меняется вручную.</p><textarea id="aiw" rows="3" maxlength="900" placeholder="Например: круглый столик 60 см, ножки расходятся веером" aria-label="Что сделать">${esc(A.wish)}</textarea><div class="chips line">${EX.map((x,i)=>`<button data-ai="ex${i}">${x}</button>`).join('')}</div><label class="tg"><span>Изменить модель, которая открыта сейчас</span><input type="checkbox" id="aie" ${A.edit?'checked':''}></label>`;
  if(on)h+=A.th?`<div class="pre"><img src="${A.th}" alt="Ваше фото" style="width:112px;border-radius:8px"><button data-ai="noimg">Убрать фото</button></div>`:A.imgs?`<button class="wide" data-ai="img">Добавить фото предмета</button>`:'';
  if(wait)h+='<p>Проверяю связь с Claude…</p>';
  else if(on)h+=`<button class="big" data-ai="${A.busy?'stop':'go'}">${A.busy?'Остановить':'Собрать модель'}</button>${A.busy?'<p id="ait">Думаю над конструкцией…</p>':''}<p>Запрос идёт через ваш Claude и тратит его обычный лимит. В первый раз он спросит разрешение.</p>`;
  else h+=`<button class="big" data-ai="copy">1. Скопировать запрос</button><button class="wide" data-ai="open">2. Открыть Claude и вставить</button><p>${A.fotoHint||'Фото предмета можно приложить там же, к запросу.'} Claude ответит текстом в фигурных скобках: скопируйте его целиком.</p><button class="big" data-ai="paste">3. Вставить ответ</button>${A.paste?`<textarea id="aip" rows="4" placeholder="Вставьте ответ сюда" aria-label="Ответ Claude"></textarea><button class="wide" data-ai="use">Собрать из ответа</button>`:''}<p>Так бесплатно и без ключей. Чтобы модель собиралась сразу одной кнопкой, откройте РеброКит внутри приложения Claude.</p>`;
  if(A.msg)h+=`<p class="${A.err?'warn':''}" ${A.err?'':'style="color:var(--ink)"'}>${esc(A.msg)}</p>`;return h};
const ERR={not_granted:'Claude не получил разрешение. Закройте и откройте программу снова, потом нажмите «Разрешить».',rate_limited:'Сейчас достигнут лимит запросов к Claude. Попробуйте позже.',session_expired:'Нужно снова войти в Claude.',image_rejected:'Фото не подошло. Попробуйте другое.',refused:'Claude не стал выполнять этот запрос. Опишите предмет иначе.'};
let H=null;const re=()=>H&&H.redraw();
const say=(m,e)=>{A.msg=m;A.err=!!e;re()};
const done=x=>{let S2;try{S2=apply(x,H.S())}catch(e){console.error(e);say('Из ответа не получилось собрать модель. Опишите предмет проще или попробуйте ещё раз.',1);return false}A.paste=false;A.edit=false;H.use(S2);say((A.note||'Готово.')+' Размеры и форму меняйте во вкладке «Форма». Не понравилось — стрелка отмены сверху.');return true};
const need=()=>{if(A.wish.trim().length<3&&!A.img){say('Напишите, что сделать.',1);return true}return false};
const act=async k=>{if(k.startsWith('ex')){A.wish=EX[+k.slice(2)];A.msg='';return re()}
  if(k==='img'){const f=document.createElement('input');f.type='file';f.accept='image/*';f.onchange=async()=>{try{const i=await createImageBitmap(f.files[0]),q=Math.min(1,1400/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*q;c.height=i.height*q;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);A.img=await new Promise(r=>c.toBlob(r,'image/jpeg',.86));A.th=c.toDataURL('image/jpeg',.5);A.msg=''}catch(e){A.msg='Фото не открылось. Подойдут JPG и PNG.';A.err=true}re()};f.click();return}
  if(k==='noimg'){A.img=null;A.th='';return re()}
  if(k==='stop'){A.ctl?.abort();A.busy=false;return say('Остановлено.')}
  if(k==='go'){if(A.busy||need())return;A.busy=true;A.msg='';A.ctl=new AbortController();const me=A.ctl;re();const t0=Date.now(),tm=setInterval(()=>{const p=document.getElementById('ait');if(p)p.textContent=`Думаю над конструкцией, ${Math.round((Date.now()-t0)/1000)} сек`},1000);
    try{const o={signal:me.signal,cache:false};if(!A.lim?.modelTiers||A.lim.modelTiers.includes('complex'))o.modelTier='complex';if(A.img)o.images=[A.img];const r=await A.smp(prompt(H.S(),A.wish,!!A.img,A.edit),o);if(me!==A.ctl||me.signal.aborted)return;A.busy=false;done(r.text)}
    catch(e){if(me!==A.ctl||me.signal.aborted)return;console.error(e);A.busy=false;say(ERR[e?.code]||'Claude не ответил. Проверьте интернет и попробуйте ещё раз.',1)}finally{clearInterval(tm)}return}
  if(k==='copy'){if(A.wish.trim().length<3)return say('Сначала напишите, что сделать. Если есть фото, напишите «повтори предмет с фото».',1);const s=prompt(H.S(),A.wish,/фото|картин|снимк/i.test(A.wish),A.edit);try{await navigator.clipboard.writeText(s);say('Запрос скопирован. Теперь откройте Claude, вставьте и отправьте.')}catch(e){const t=document.createElement('textarea');t.value=s;document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();say(ok?'Запрос скопирован. Теперь откройте Claude, вставьте и отправьте.':'Телефон не дал скопировать. Попробуйте ещё раз.',!ok)}return}
  if(k==='open'){window.open('https://claude.ai/new','_blank','noopener');return}
  if(k==='paste'){let s='';try{s=await navigator.clipboard.readText()}catch(e){}if(s.includes('"kind"')&&!s.includes('KINDS')){done(s);return}A.paste=true;say('Вставьте ответ Claude в поле и нажмите «Собрать из ответа».');return}
  if(k==='use'){const t=document.getElementById('aip');if(t?.value.trim())done(t.value);return}};
document.addEventListener('input',e=>{if(e.target.id==='aiw')A.wish=e.target.value;if(e.target.id==='aie')A.edit=e.target.checked});
const init=h=>{H=h;const none=()=>{if(A.smp===undefined){A.smp=null;re()}};if(!window.claude?.use)return none();window.claude.use('sample').then(async s=>{if(!s)return none();A.lim=await s.limits().catch(()=>null);A.imgs=!!A.lim?.images;A.smp=s;re()}).catch(none);setTimeout(none,15000)};
return{html,act,init,prompt,apply,spec,A}})();
