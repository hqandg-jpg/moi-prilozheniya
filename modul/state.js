// МодульКит — состояние проекта, готовые стили
'use strict';
const el=(type,x,y,o={})=>({type,x,y,s:30,len:30,t:1.2,a:0,mode:'ink',c:2,...o});
const tx=(txt,x,y,s,o={})=>el('text',x,y,{txt,s,font:'russo',c:3,...o});
const STYLES={
  unit:{n:'Юнит',colors:['#2b2f36','#c9ccd1','#f0501e','#17191d'],handle:'none',bezel:'pins',bezelC:2,ch:4,fch:4,decor:{
    front:[tx('{n}',-37,0,40,{font:'mono'}),el('line',-24,0,{len:19,t:.9,a:90,c:3}),el('stripes',-13,0,{s:34,n:3,t:1.7,gap:2.1,sl:55}),tx('{label}',20,13,18,{font:'mono'}),tx('UNIT',20,-17,16,{font:'mono'}),el('tri',43,0,{s:22})],
    side:[el('rect',-41,0,{s:62,len:3}),el('stripes',4,0,{s:52,n:7,t:3,gap:4.2,sl:45,mode:'cut'}),el('frame',4,0,{s:82,len:62,t:.9,c:3,mode:'eng'})],
    lid:[el('stripes',0,8,{s:24,n:9,t:3.2,gap:4.4,sl:0,mode:'cut'}),el('frame',0,0,{s:88,len:88,t:1,c:3,mode:'eng'}),tx('{label}',-20,-30,6.5,{font:'mono'}),el('stripes',9,-30,{s:7,n:3,t:2,gap:2.4,sl:50}),tx('UNIT',31,-30,5.5,{font:'mono'}),el('rect',-34,34,{s:1.8,len:12}),el('rect',34,34,{s:1.8,len:12})]}},
  comb:{n:'Соты',colors:['#20242a','#f3b61f','#20242a','#fff7e0'],handle:'loop',bezel:'dots',bezelC:0,ch:5,fch:6,decor:{
    front:[tx('{n}',-36,0,38,{font:'unb',c:0}),tx('{label}',34,0,17,{font:'unb',c:0})],
    side:[el('comb',0,0,{s:84,len:86,t:4,gap:3,mode:'cut'})],
    lid:[el('comb',0,8,{s:62,len:82,t:6,gap:4,mode:'cut'}),tx('{label}',0,-38,7,{font:'unb',c:0})]}},
  mini:{n:'Минимал',colors:['#f1efe9','#f1efe9','#3f6f5b','#2c2c2c'],handle:'notch',bezel:'none',bezelC:2,ch:2.5,fch:2,decor:{
    front:[tx('{label}',-31,-12,18,{font:'rubikb',c:3}),el('line',42,-14,{len:8,t:2,c:2})],
    side:[el('dots',0,0,{s:60,len:84,t:3,gap:4,mode:'cut'})],
    lid:[el('dots',0,0,{s:78,len:78,t:4,gap:6,mode:'cut'})]}},
  garage:{n:'Гараж',colors:['#1c1d1f','#d7261e','#ffffff','#1c1d1f'],handle:'wing',bezel:'hazard',bezelC:2,ch:4,fch:3,decor:{
    front:[tx('{label}',-33,8,22,{font:'oswald',c:2}),el('line',-33,-20,{len:24,t:1.4,c:2}),tx('{n}',38,0,46,{font:'oswald',c:2})],
    side:[el('chev',0,0,{s:58,n:9,t:3.6,gap:4.4,mode:'cut'})],
    lid:[el('stripes',0,38,{s:9,n:14,t:3.6,gap:3.6,sl:80,c:2}),tx('{label}',0,4,14,{font:'oswald',c:2}),el('stripes',0,-24,{s:18,n:10,t:3.2,gap:5,mode:'cut'})]}},
  neon:{n:'Неон',colors:['#251a3d','#3a2766','#19e3c2','#ff4fa3'],handle:'knob',bezel:'bars',bezelC:2,ch:6,fch:7,decor:{
    front:[tx('{n}',-36,0,38,{font:'unb',c:2}),el('jog',-21,-22,{len:17,s:12,t:1.1,c:3}),tx('{label}',34,6,16,{font:'unb',c:3}),el('line',33,-20,{len:27,t:1.1,c:2})],
    side:[el('jog',-24,14,{len:44,s:30,t:1.4,c:2}),el('jog',-20,-10,{len:44,s:30,t:1.4,c:3}),el('hex',24,0,{s:44,mode:'cut'}),el('ring',24,0,{s:66,t:1.6,c:2}),el('hex',41,0,{s:26,c:3})],
    lid:[el('jog',-10,30,{len:70,s:10,t:1.6,c:2}),el('jog',-10,22,{len:70,s:10,t:1.6,c:3}),el('ring',0,-6,{s:32,t:2.4,c:2}),el('stripes',0,-6,{s:18,n:4,t:3,gap:3.4,mode:'cut'}),tx('{label}',0,-36,7,{font:'unb',c:2})]}},
  retro:{n:'Ретро',colors:['#6b4a34','#efe0c2','#d9653b','#2f6d73'],handle:'knob',bezel:'none',bezelC:2,ch:3,fch:5,decor:{
    front:[el('line',0,30,{len:92,t:2,c:2}),el('line',0,21,{len:92,t:2,c:3}),tx('{label}',-33,-14,20,{font:'play',c:0}),tx('{n}',37,-13,30,{font:'play',c:2})],
    side:[el('line',0,26,{len:94,t:2,c:2}),el('line',0,14,{len:94,t:2,c:3}),el('stripes',0,-16,{s:34,n:14,t:2.6,gap:4,mode:'cut'})],
    lid:[el('line',0,36,{len:92,t:3,c:2}),el('line',0,32,{len:92,t:3,c:3}),el('circle',0,-4,{s:44,c:2}),tx('{label}',0,-4,6.5,{font:'play',c:1}),el('line',0,-40,{len:92,t:3,c:3})]}},
};
const clone=o=>JSON.parse(JSON.stringify(o));
const newState=()=>{ const s=STYLES.unit; return{v:1,kind:'rack',box:newCase('tool'),hk:newHook('fold'),gf:newGrid('desk'),tx:fixWord(),name:'Мой органайзер',style:'unit',brand:'MODUL',W:138,D:140,bz:9,ch:4,fch:4,cl:.15,light:true,backWin:true,lid:true,feet:false,ink:'parts',ci:.1,
  mods:[{h:40,label:'БИТЫ',zones:[{type:'holder',item:'bit',w:1,cols:1,rows:1},{type:'bins',w:1,cols:1,rows:2}]},{h:40,label:'БОЛТЫ',zones:[{type:'bins',w:1,cols:3,rows:2}]},{h:40,label:'ГАЙКИ',zones:[{type:'bins',w:1,cols:1,rows:2},{type:'empty',w:1.6,cols:1,rows:1}]},{h:40,label:'РАЗНОЕ',zones:[{type:'empty',w:1,cols:1,rows:1}]}],
  mount:{type:'skadis',pitch:40,sw:5,sh:15,th:5,many:false},
  handle:{type:'none',x:0,y:0,w:36,h:12},bezel:s.bezel,bezelC:s.bezelC,colors:[...s.colors],
  slot:{shell:0,tray:0,face:1,bezel:1,side:1,lid:1,key:2,hook:2,handle:2,bin:2},decor:{...clone(s.decor),case:clone(CASES.tool.decor),hook:[]},print:{q:'hq',mat:'matte',walls:2,infill:15,fast:true}}; };
// привести загруженный проект к допустимым значениям
const clamp=(v,a,b,d)=>{v=+v;return isFinite(v)?Math.max(a,Math.min(b,v)):d;};
function fix(S){ const D=newState(); S=S&&typeof S==='object'?S:{}; const R={...D,...S}; for(const k of ['mount','handle','slot','print']) R[k]={...D[k],...(S[k]||{})};
  R.decor={}; for(const k of ['front','side','lid','case','hook']) R.decor[k]=Array.isArray(S.decor?.[k])?S.decor[k].slice(0,60):D.decor[k];
  R.kind=['case','hook','grid','word'].includes(R.kind)?R.kind:'rack'; R.box=fixCase(S.box); R.hk=fixHook(S.hk); R.gf=fixGrid(S.gf); R.tx=fixWord(S.tx);
  R.W=clamp(R.W,80,244,150);R.D=clamp(R.D,80,244,140);R.bz=clamp(R.bz,5,20,9);R.ch=clamp(R.ch,1,8,4);R.fch=clamp(R.fch,0,12,4);R.cl=clamp(R.cl,.03,.4,.15);R.ci=clamp(R.ci,.02,.3,.1); if(!['parts','ams','eng'].includes(S.ink)) R.ink=S.ams===false?'eng':'parts'; delete R.ams;
  R.mods=(Array.isArray(R.mods)&&R.mods.length?R.mods:D.mods).slice(0,12).map(m=>({label:String(m.label??'').slice(0,24),...(m.t&&typeof m.t==='object'?{t:Object.fromEntries(Object.entries(m.t).filter(([k])=>/^t\d+$/.test(k)).slice(0,20).map(([k,v])=>[k,String(v??'').slice(0,24)]))}:{}),h:clamp(m.h,30,120,40),zones:(Array.isArray(m.zones)&&m.zones.length?m.zones:[{type:'empty'}]).slice(0,4).map(z=>({type:['empty','bins','holder'].includes(z.type)?z.type:'empty',w:clamp(z.w,.3,5,1),cols:clamp(z.cols,1,8,1)|0,rows:clamp(z.rows,1,8,1)|0,item:z.item||'bit',dia:z.dia}))}));
  R.ch=Math.min(R.ch,(Math.min(...R.mods.map(m=>m.h))-13)/2-2.5>1?R.ch:3); const minH=Math.min(...R.mods.map(m=>m.h)); R.ch=Math.max(1,Math.min(R.ch,(minH-5-14)/2));
  R.colors=[0,1,2,3].map(i=>/^#[0-9a-f]{6}$/i.test(R.colors?.[i])?R.colors[i]:D.colors[i]); if(!STYLES[R.style]) R.style='unit'; return R; }
