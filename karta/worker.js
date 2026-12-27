/* Фоновый расчёт, чтобы экран не замирал */
if(typeof importScripts==='function'&&!self.ENG)importScripts('vendor/clipper.js','core.js','engine.js');
let world=null,R=null;
onmessage=async e=>{const m=e.data;try{
  if(m.t==='world'){world=m.world;return}
  if(m.t==='adm'){world.adm=Object.assign(world.adm||{},m.adm);return}
  if(m.t==='build'){R=self.ENG.build(world,m.o,(s,p)=>postMessage({t:'say',n:m.n,s,p}));postMessage({t:'built',n:m.n,R});return}
  if(m.t==='cam'){if(R&&!R.err)self.ENG.labels(R,m.lab,null);const cam=m.cam,out=[];if(R&&!R.err)R.sheets.forEach((s,i)=>{delete s.ops;const nn='stol-'+String(s.n).padStart(2,'0'),a={n:s.n,f:[],time:0},O=s.ops=self.ENG.ops(R,s,cam);
      const g=(k,sf)=>{const x=self.ENG.gcode(R,s,cam,k);a.f.push({name:nn+sf+'.nc',k,t:x.t,time:x.time,len:x.len});a.time+=x.time};
      if(O.back.length)g('back','_0_iznanka');if(O.eng.length)g('eng','_1_gravirovka');g('cut','_2_vyrezka');delete s.ops;out.push(a);postMessage({t:'say',n:m.n,s:'Готовлю G-code',p:(i+1)/R.sheets.length})});
    postMessage({t:'cam',n:m.n,lv:m.lv,out})}
 }catch(x){postMessage({t:'err',n:m.n,s:String(x&&x.message||x)})}};
