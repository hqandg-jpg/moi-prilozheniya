// МодульКит — файлы: проект Bambu Studio (3MF), STL, PDF
'use strict';
const X={};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
X.fileName=s=>(s||'Органайзер').replace(/[^\p{L}\p{N} ._-]+/gu,' ').trim().slice(0,60)||'Органайзер';
const MATNAME={matte:'PLA Matte',basic:'PLA Basic',petg:'PETG HF',gpla:'PLA (другой марки)',gpetg:'PETG (другой марки)'}; X.MATNAME=MATNAME;
const QNAME={fine:'0,12 мм — максимум качества',hq:'0,16 мм — высокое качество',opt:'0,16 мм — быстрее',std:'0,20 мм — стандарт',str:'0,20 мм — прочный'}; X.QNAME=QNAME;

// настройки: официальный профиль A1 + наши отличия
X.overrides=S=>({wall_loops:String(S.print.walls),sparse_infill_density:S.print.infill+'%',sparse_infill_pattern:'gyroid',wall_generator:'arachne',seam_position:'aligned',brim_type:'auto_brim',enable_support:'0',enable_prime_tower:S.ink==='ams'?'1':'0',...(S.print.q==='hq'||S.print.q==='fine'?{}:{outer_wall_speed:['120']})});
X.projectConfig=(S,plates)=>{
  const P=BAMBU.process[S.print.q],F=BAMBU.filament[S.print.mat],Mc=BAMBU.machine,n=4, ov=X.overrides(S);
  const c={...Mc.cfg,...P.cfg}; for(const k in F.cfg){ const v=F.cfg[k]; c[k]=Array.isArray(v)&&v.length===1?Array(n).fill(v[0]):Array.isArray(v)?[].concat(...Array(n).fill(v)):v; }
  Object.assign(c,ov); const diff=Object.keys(ov).filter(k=>JSON.stringify(P.cfg[k])!==JSON.stringify(ov[k]));
  Object.assign(c,{name:'project_settings',from:'project',version:'02.02.00.85',printer_model:'Bambu Lab A1',printer_variant:'0.4',printer_settings_id:Mc.name,print_settings_id:P.name,filament_settings_id:Array(n).fill(F.name),filament_ids:Array(n).fill(F.id),
    filament_colour:S.colors.map(x=>x.toUpperCase()),filament_colour_type:Array(n).fill('1'),filament_self_index:['1','2','3','4'],filament_map:Array(n).fill('1'),curr_bed_type:'Textured PEI Plate',
    print_compatible_printers:[Mc.name],inherits_group:Array(n+2).fill(''),different_settings_to_system:[diff.join(';'),...Array(n+1).fill('')],
    flush_volumes_vector:Array(n*2).fill('140'),flush_volumes_matrix:X.flush(S.colors),flush_multiplier:['1'],
    wipe_tower_x:plates.map(()=>'206'),wipe_tower_y:plates.map(()=>'206')});
  return c;
};
// объём прочистки: тёмный → светлый требует больше
X.flush=cols=>{ const L=cols.map(c=>{const v=parseInt(c.slice(1),16);return(.3*(v>>16)+.59*(v>>8&255)+.11*(v&255))/255;}); const r=[]; L.forEach((a,i)=>L.forEach((b,j)=>r.push(String(i===j?0:Math.round(180+Math.max(0,b-a)*380+Math.max(0,a-b)*40))))); return r; };

const f5=v=>{const s=v.toFixed(4);return s.indexOf('.')<0?s:s.replace(/\.?0+$/,'')||'0';};
X.threeMF=(S,plates,title)=>{
  const U=LIB.strToU8, files={}; const uniq=[...new Set(plates.flatMap(p=>p.items.map(i=>i.u)))]; let id=1; const ids=new Map(); const res=[]; const cfg=[];
  for(const u of uniq){ const parts=[]; for(const b of u.bodies){ const vid=id++; const v=[],t=[]; for(let i=0;i<b.v.length;i+=3) v.push(`<vertex x="${f5(b.v[i])}" y="${f5(b.v[i+1])}" z="${f5(b.v[i+2])}"/>`); for(let i=0;i<b.t.length;i+=3) t.push(`<triangle v1="${b.t[i]}" v2="${b.t[i+1]}" v3="${b.t[i+2]}"/>`);
      res.push(`<object id="${vid}" type="model"><mesh><vertices>${v.join('')}</vertices><triangles>${t.join('')}</triangles></mesh></object>`); parts.push({vid,slot:b.slot}); }
    const oid=id++; ids.set(u,{oid,n:0}); res.push(`<object id="${oid}" type="model"><components>${parts.map(p=>`<component objectid="${p.vid}" transform="1 0 0 0 1 0 0 0 1 0 0 0"/>`).join('')}</components></object>`);
    const nm=X.partName(u); cfg.push(`  <object id="${oid}">\n    <metadata key="name" value="${esc(nm)}"/>\n    <metadata key="extruder" value="${parts[0].slot+1}"/>\n${G.fast(S,u)?'    <metadata key="layer_height" value="0.2"/>\n    <metadata key="outer_wall_speed" value="150"/>\n':''}${u.bodies[0].st?`    <metadata key="wall_loops" value="${Math.max(S.print.walls,G.STRONG.walls)}"/>\n    <metadata key="sparse_infill_density" value="${Math.max(S.print.infill,G.STRONG.infill)}%"/>\n`:''}${u.kind==='ins'?'    <metadata key="brim_type" value="no_brim"/>\n':''}`+parts.map((p,i)=>`    <part id="${p.vid}" subtype="normal_part">\n      <metadata key="name" value="${esc(i?nm+' — цвет '+(p.slot+1):nm)}"/>\n      <metadata key="matrix" value="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1"/>\n      <metadata key="extruder" value="${p.slot+1}"/>\n    </part>\n`).join('')+`  </object>\n`); }
  const cols=(()=>{const v=Math.sqrt(plates.length),r=Math.round(v);return v>r?r+1:r;})(), stride=256*1.2; const items=[],pc=[]; let ident=100;
  plates.forEach((p,k)=>{ const ox=(k%cols)*stride,oy=-Math.floor(k/cols)*stride; let s=`  <plate>\n    <metadata key="plater_id" value="${k+1}"/>\n    <metadata key="plater_name" value="${esc(X.plateName(p,S))}"/>\n    <metadata key="locked" value="false"/>\n    <metadata key="bed_type" value="textured_plate"/>\n`.replace(/ {4}<metadata key="bed_type"[^\n]*\n/,'');
    for(const it of p.items){ const o=ids.get(it.u),m=it.M; items.push(`<item objectid="${o.oid}" transform="${[m[0],m[1],m[2],m[4],m[5],m[6],m[8],m[9],m[10],m[12]+ox,m[13]+oy,m[14]].map(v=>+(+v).toFixed(5)).join(' ')}" printable="1"/>`); s+=`    <model_instance>\n      <metadata key="object_id" value="${o.oid}"/>\n      <metadata key="instance_id" value="${o.n++}"/>\n      <metadata key="identify_id" value="${ident++}"/>\n    </model_instance>\n`; }
    pc.push(s+'  </plate>\n'); });
  files['[Content_Types].xml']=U('<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/><Default Extension="png" ContentType="image/png"/></Types>');
  files['_rels/.rels']=U('<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel-1" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>');
  files['3D/3dmodel.model']=U(`<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="ru" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">\n<metadata name="Application">BambuStudio-02.02.00.85</metadata>\n<metadata name="Title">${esc(title)}</metadata>\n<resources>\n${res.join('\n')}\n</resources>\n<build>\n${items.join('\n')}\n</build>\n</model>\n`);
  files['Metadata/model_settings.config']=U(`<?xml version="1.0" encoding="UTF-8"?>\n<config>\n${cfg.join('')}${pc.join('')}</config>\n`);
  files['Metadata/project_settings.config']=U(JSON.stringify(X.projectConfig(S,plates),null,1));
  return LIB.zipSync(files,{level:6});
};
const PAR={face:'фасад',side:'бок',lid:'крышка',clid:'крышка',hplate:'планка',bezel:'рамка',test:'пробник'};
X.partName=u=>{ const p=u.p,k=u.kind; if(k==='ins'){ const c={}; p.name.forEach(n=>c[n]=(c[n]||0)+1); return `Вставка: ${Object.keys(c).slice(0,4).join(', ')} (${PAR[p.par]||'пробник'})`; } if(k==='face') return p.n||p.label?`Фасад ${p.n?String(p.n).padStart(2,'0'):''} ${p.label||''}`.trim():'Фасад'; if(k==='side') return p.left?'Панель левая':'Панель правая'; if(k==='shell') return p.top?'Корпус верхний':'Корпус'; if(k==='chold'){ const q=u.p.name; return 'Ложемент: '+q; } if(k==='holder') return 'Ложемент: '+(G.ITEMS[p.item]?.n||''); return {testA:'Пробник: паз',testB:'Пробник: язычок',testC:'Пробник: шпонка',testD:'Пробник: табличка'}[k]||G.NAMES[k]; };
X.plateName=(p,S)=>{ const c={}; p.items.forEach(i=>{const n={shell:'корпуса',tray:'ящики',bezel:'рамки',side:'панели',lid:'крышка',face:'фасады',bin:'лотки',holder:'ложементы',key:'шпонки',hook:'крючки',handle:'ручки',foot:'ножки',ins:'вставки',cbase:'корпус',clid:'крышка',latch:'защёлки',pin:'штифты',ctray:'вкладыш',chold:'ложементы',hframe:'корпус',hfold:'крючок',haxis:'ось',hplate:'планка',harm:'крючки',hone:'крючок'}[i.u.kind]||'пробник'; c[n]=1;}); const s=Object.keys(c).slice(0,3).join(', '); return s[0].toUpperCase()+s.slice(1)+(p.slots?.length===1?`, цвет ${p.slots[0]+1}`:''); };

// STL: одна деталь = один файл, все цвета вместе
X.stl=u=>{ const n=u.bodies.reduce((a,b)=>a+b.t.length/3,0),buf=new ArrayBuffer(84+n*50),d=new DataView(buf); d.setUint32(80,n,true); let o=84; for(const b of u.bodies) for(let i=0;i<b.t.length;i+=3){ const p=[0,1,2].map(k=>{const q=b.t[i+k]*3;return[b.v[q],b.v[q+1],b.v[q+2]];}); const a=p[1].map((v,k)=>v-p[0][k]),c=p[2].map((v,k)=>v-p[0][k]); let nn=[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]]; const l=Math.hypot(...nn)||1; nn.forEach((v,k)=>d.setFloat32(o+k*4,v/l,true)); p.forEach((q,j)=>q.forEach((v,k)=>d.setFloat32(o+12+j*12+k*4,v-u.min[k],true))); o+=50; } return new Uint8Array(buf); };
X.stlZip=(model)=>{ const f={},used={}; for(const u of model.parts){ let n=X.fileName(X.partName(u)); if(used[n]) n+=' '+(++used[n]); else used[n]=1; f[`${n} x${u.qty}.stl`]=[X.stl(u),{level:6}]; } return LIB.zipSync(f); };
X.testPlates=(S)=>{ if(S.kind==='hook'){ const q=G.hookTest(S); return G.pack(G.build(q),q); } if(S.kind==='case'){ const q=G.caseTest(S); return G.pack(G.build(q),q); } const d=G.dims(S); const T={parts:['testA','testB','testC','testD'].map(k=>({...G.part(k,S,d,{},[S.cl,S.ci,S.slot,S.print.q]),p:{},qty:1})),d}; T.parts[3].ins.forEach((n,i)=>T.parts.push({...n,key:'ti'+i,kind:'ins',A:G.tr(0,0,0),p:{name:n.name,par:'test'},qty:1})); T.parts.forEach(u=>u.bodies=u.bodies.map(b=>({...b,slot:S.slot.key}))); return G.pack(T,S); };
