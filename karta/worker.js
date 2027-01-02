/* Фоновый расчёт, чтобы экран не замирал */
if(typeof importScripts==='function'&&!self.ENG)importScripts('vendor/clipper.js','core.js','engine.js');
let world=null,R=null;
onmessage=async e=>{const m=e.data;try{
  if(m.t==='world'){world=m.world;return}
  if(m.t==='adm'){world.adm=Object.assign(world.adm||{},m.adm);return}
  if(m.t==='build'){R=self.ENG.build(world,m.o,(s,p)=>postMessage({t:'say',n:m.n,s,p}));postMessage({t:'built',n:m.n,R});return}
  if(m.t==='cam'){if(R&&!R.err)self.ENG.labels(R,m.lab,null);const cam=m.cam,out=[];if(R&&!R.err)R.sheets.forEach((s,i)=>{out.push(self.ENG.files(R,s,cam));postMessage({t:'say',n:m.n,s:'Готовлю G-code',p:(i+1)/R.sheets.length})});
    postMessage({t:'cam',n:m.n,lv:m.lv,out})}
 }catch(x){postMessage({t:'err',n:m.n,s:String(x&&x.message||x)})}};
