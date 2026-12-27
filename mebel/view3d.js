// 3D-сцена на three.js r147
const V3=(()=>{
  let R,scene,cam,ctl,root,cv,sun,need=true,PR=null,groups={},open={},exT={},ex={},opts={style:'color',tap:'open',nums:false,show:false,ledW:true,ledIn:true,eve:true,spin:false,iso:false,hide:true,holes:false,plinth:true,part:null,sel:null,walls:true},exAll=false,holeMat=null,exA=0,genM=[],vals={},onPick=()=>{},onFrame=()=>{},ready=false,texC={},matC={},infoCb=()=>{};
  const S=.001;
  function rnd(seed){let s=seed;return()=>(s=(s*16807)%2147483647)/2147483647}
  function hash(s){let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))%2147483000;return h+1}
  function mix(hex,k){const n=parseInt(hex.slice(1),16);const f=v=>Math.max(0,Math.min(255,Math.round(v+k*255)));return`rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`}
  function decorCanvas(d,sz=512){const c=document.createElement('canvas');c.width=c.height=sz;const g=c.getContext('2d'),r=rnd(hash(d.code));g.fillStyle=d.hex;g.fillRect(0,0,sz,sz);
    const wrap=(f)=>[-sz,0,sz].forEach(o=>{g.save();g.translate(o,0);f();g.restore()});
    if(d.k==='w'){const con=/галифакс|крафт|сакраменто|артвуд|винтаж|аланд|термо|марин/i.test(d.name)?1.5:1;
      for(let i=0;i<9;i++){const x=r()*sz,w=20+r()*70,k=(r()-.5)*.09*con;wrap(()=>{const gr=g.createLinearGradient(x-w,0,x+w,0);const col=mix(d.hex,k).replace('rgb','rgba');gr.addColorStop(0,col.replace(')',',0)'));gr.addColorStop(.5,col.replace(')',',.8)'));gr.addColorStop(1,col.replace(')',',0)'));g.fillStyle=gr;g.fillRect(x-w,0,2*w,sz)})}
      const cath=r()*sz;for(let i=0;i<120;i++){const x=r()*sz,a=2+r()*5,ph=r()*6.28,k=-.03-r()*.11*con;g.strokeStyle=mix(d.hex,k).replace('rgb','rgba').replace(')',`,${.12+r()*.3})`);g.lineWidth=.5+r()*1.4;wrap(()=>{g.beginPath();for(let y=0;y<=sz;y+=16){const xx=x+Math.sin(y/sz*6.283+ph)*a;y?g.lineTo(xx,y):g.moveTo(xx,y)}g.stroke()})}
      for(let i=0;i<7;i++){const h=60+i*34,w=7+i*7;g.strokeStyle=mix(d.hex,-.09*con).replace('rgb','rgba').replace(')',',.3)');g.lineWidth=1.2;wrap(()=>{g.beginPath();g.ellipse(cath,sz*.5,w,h,0,0,6.283);g.stroke()})}
      for(let i=0;i<500;i++){g.fillStyle=mix(d.hex,-.12).replace('rgb','rgba').replace(')',`,${.1+r()*.25})`);g.fillRect(r()*sz,r()*sz,1,4+r()*16)}}
    else if(d.k==='s'){for(let i=0;i<260;i++){const x=r()*sz,y=r()*sz,q=15+r()*70,k=(r()-.5)*.1;[[0,0],[sz,0],[-sz,0],[0,sz],[0,-sz]].forEach(o=>{const gr=g.createRadialGradient(x+o[0],y+o[1],0,x+o[0],y+o[1],q);const col=mix(d.hex,k).replace('rgb','rgba');gr.addColorStop(0,col.replace(')',',.35)'));gr.addColorStop(1,col.replace(')',',0)'));g.fillStyle=gr;g.fillRect(x+o[0]-q,y+o[1]-q,2*q,2*q)})}
      if(/мрамор|пьетра/i.test(d.name))for(let i=0;i<9;i++){let x=r()*sz,y=r()*sz;g.strokeStyle=mix(d.hex,parseInt(d.hex.slice(1,3),16)>120?-.2:.35).replace('rgb','rgba').replace(')',',.35)');g.lineWidth=.6+r()*1.4;g.beginPath();g.moveTo(x,y);for(let j=0;j<14;j++){x+=10+r()*22;y+=(r()-.4)*34;g.lineTo(x,y)}g.stroke()}
      if(/текстиль|лён|холст/i.test(d.name)){for(let i=0;i<sz;i+=3){g.fillStyle=mix(d.hex,(r()-.5)*.12).replace('rgb','rgba').replace(')',',.5)');g.fillRect(i,0,1.4,sz);g.fillRect(0,i,sz,1.4)}}}
    else if(d.k==='m')for(let i=0;i<900;i++){g.fillStyle=mix(d.hex,(r()-.5)*.14).replace('rgb','rgba').replace(')',',.4)');g.fillRect(0,r()*sz,sz,1)}
    return c}
  const swatchC={};
  function swatch(d){if(d.img)return d.img;if(d.k==='u')return null;if(!swatchC[d.code])swatchC[d.code]=decorCanvas(d,96).toDataURL('image/jpeg',.7);return swatchC[d.code]}
  function decTex(d){if(texC[d.code])return texC[d.code];let t;if(d.img){t=new THREE.Texture();const im=new Image();im.onload=()=>{t.image=im;t.needsUpdate=true;need=true};im.src=d.img}else t=new THREE.CanvasTexture(decorCanvas(d));
    t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return texC[d.code]=t}
  const hatch=()=>new THREE.ShaderMaterial({uniforms:{a:{value:0}},vertexShader:'varying vec3 n;void main(){n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 n;void main(){float s=dot(normalize(n),normalize(vec3(.35,.75,.65)));vec2 p=gl_FragCoord.xy;float w=sin(p.x*.05+p.y*.031)*1.3;float c=.975;float h=fract((p.x+p.y+w)/9.);if(s<.62&&h<.13)c-=.2;if(s<.42){float h2=fract((p.x-p.y+w)/9.);if(h2<.15)c-=.24;}if(s<.1){float h3=fract((p.x+p.y+4.5+w)/9.);if(h3<.2)c-=.2;}gl_FragColor=vec4(vec3(c,c*.992,c*.97),1.);}',polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
  function mat(k,code,ghost){const st=opts.style,key=[k,code,st,ghost].join('|');if(matC[key])return matC[key];let m;
    if(st==='pencil'&&!ghost)m=hatch();
    else if(k==='dec'){const d=decor(PR.G,code);const o={roughness:/глянец/i.test(d.name)?.15:d.k==='m'?.4:.72,metalness:d.k==='m'?.5:0};if(d.k==='u'&&!d.img)o.color=new THREE.Color(d.hex).convertSRGBToLinear();else o.map=decTex(d);m=new THREE.MeshStandardMaterial(o)}
    else{const c={metal:[0xb9bfc4,.35,.7],steel:[0x8f959a,.4,.6],glass:[0x17191c,.12,.1],white:[0xf1f3f4,.35,.05],leg:[0x2b2b2d,.6,.1],wire:[0xb9bfc4,.35,.7],rod:[0xb9bfc4,.3,.8],handle:[0x3a3c3f,.35,.6],hang:[0x9fb0b4,.35,.6],tip:[0xe9e9e6,.5,0]}[k]||[0xcccccc,.6,0];
      m=k==='led'?new THREE.MeshBasicMaterial({color:0xffe9b8}):new THREE.MeshStandardMaterial({color:new THREE.Color(c[0]).convertSRGBToLinear(),roughness:c[1],metalness:c[2]})}
    if((st==='xray'||ghost)&&k!=='led'){m.transparent=true;m.opacity=ghost?.07:k==='dec'?.26:.5;m.depthWrite=false;m.side=THREE.DoubleSide}
    return matC[key]=m}
  function uvs(g,Lax){const p=g.attributes.position,n=g.attributes.normal,u=new Float32Array(p.count*2),oth={x:['y','z'],y:['x','z'],z:['x','y']}[Lax];const G=(a,i,ax)=>ax==='x'?a.getX(i):ax==='y'?a.getY(i):a.getZ(i);
    for(let i=0;i<p.count;i++){const nl=Math.abs(G(n,i,Lax))>.7;let a,b;if(nl){a=G(p,i,oth[0]);b=G(p,i,oth[1])}else{b=G(p,i,Lax);a=Math.abs(G(n,i,oth[0]))>.7?G(p,i,oth[1]):G(p,i,oth[0])}u[i*2]=a/.75;u[i*2+1]=b/1.5}g.setAttribute('uv',new THREE.BufferAttribute(u,2))}
  const edgeMat={c:null,p:null,x:null};
  function edges(geo,kind){if(kind==='p'){const e=new THREE.EdgesGeometry(geo,25).attributes.position,o=[],r=rnd(77);const j=()=>(r()-.5)*.005;
      for(let i=0;i<e.count;i+=2){const a=new THREE.Vector3().fromBufferAttribute(e,i),b=new THREE.Vector3().fromBufferAttribute(e,i+1),d=b.clone().sub(a),l=d.length();if(l<.012)continue;d.normalize();const ov=Math.min(.012,l*.06);
        for(let k=0;k<2;k++){const A=a.clone().addScaledVector(d,-ov*r()),B=b.clone().addScaledVector(d,ov*r()),M=A.clone().lerp(B,.35+r()*.3);[A,M,M.clone(),B].forEach((v,q)=>{if(q===1||q===2)return;v.x+=j();v.y+=j();v.z+=j()});const mm=M.clone();mm.x+=j()*.6;mm.y+=j()*.6;mm.z+=j()*.6;[A,mm,mm,B].forEach(v=>o.push(v.x,v.y,v.z))}}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(o,3));edgeMat.p=edgeMat.p||new THREE.LineBasicMaterial({color:0x3a3a3c,transparent:true,opacity:.72});return new THREE.LineSegments(g,edgeMat.p)}
    const m=kind==='x'?(edgeMat.x=edgeMat.x||new THREE.LineBasicMaterial({color:0x23333c,transparent:true,opacity:.6})):(edgeMat.c=edgeMat.c||new THREE.LineBasicMaterial({color:0x000000,transparent:true,opacity:.22}));
    return new THREE.LineSegments(new THREE.EdgesGeometry(geo,25),m)}
  function mesh(p,material,ghost){let geo;
    if(p.k==='leg'){const h=p.sy*S,q=[[0,0],[.039,0],[.039,.009],[.03,.014],[.02,.02],[.019,h-.022],[.024,h-.02],[.032,h-.01],[.032,h],[0,h]];geo=new THREE.LatheGeometry(q.map(a=>new THREE.Vector2(a[0],a[1])),20);geo.translate(p.sx*S/2,0,p.sz*S/2)}else
    if(p.poly){const sh=new THREE.Shape(p.poly.map(q=>new THREE.Vector2(q[0]*S,-q[1]*S)));geo=new THREE.ExtrudeGeometry(sh,{depth:p.sy*S,bevelEnabled:false});geo.rotateX(-Math.PI/2)}
    else{geo=new THREE.BoxGeometry(p.sx*S,p.sy*S,p.sz*S);geo.translate(p.sx*S/2,p.sy*S/2,p.sz*S/2)}
    const L={V:'y',S:'z',H:'x',F:'y',R:'y',B:'x'}[p.or]||'x';if(PR.G.grainF==='h'&&isFront(p)&&p.or==='F')uvs(geo,'x');else uvs(geo,L);
    const m=new THREE.Mesh(geo,material);m.castShadow=!ghost&&opts.style==='color'&&p.k!=='led';m.receiveShadow=opts.style==='color';
    if(!ghost&&p.k!=='led')m.add(edges(geo,opts.style==='pencil'?'p':opts.style==='xray'?'x':'c'));return m}
  function sprite(txt,bg='#d8432b',big){const c=document.createElement('canvas'),g=c.getContext('2d');const f='600 44px "Golos Text",Arial,sans-serif';g.font=f;const w=Math.ceil(g.measureText(txt).width)+36;c.width=Math.max(64,w);c.height=64;g.font=f;g.fillStyle=bg;g.beginPath();const r=30,W=c.width,H=64;g.moveTo(r,2);g.arcTo(W-2,2,W-2,H,r);g.arcTo(W-2,H-2,0,H-2,r);g.arcTo(2,H-2,2,0,r);g.arcTo(2,2,W,2,r);g.fill();g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,W/2,34);
    const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,transparent:true}));const k=big||.1;s.scale.set(k*W/64,k,1);s.renderOrder=9;return s}
  function handleFor(p,o){const G=PR.G,t=G.handle;if(p.tip||t==='none'||!p.door||p.or==='B'&&!p.door.pull)return[];const out=[],d=p.door;
    if(t==='profile'){if(p.or==='R')return[];if(d.pull||d.lift||d.down){if(!d.down||d.last)out.push({x:0,y:d.lift?0:p.sy-14,z:p.sz,sx:p.sx,sy:14,sz:12,k:'handle'})}else out.push({x:d.hx?0:p.sx-14,y:0,z:p.sz,sx:14,sy:p.sy,sz:12,k:'handle'});return out}
    const h=handlePos(p,o.lv==='up',o.c.d.y0,G);if(!h)return[];const w=t==='knob'?26:12,a=h[0],b=h[h.length-1],e=t==='knob'?13:12;
    const x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),y0=Math.min(a[1],b[1]),y1=Math.max(a[1],b[1]),hz=x1-x0>1;const X=hz?x0-e:x0-w/2,Y=hz?y0-w/2:y0-e,SX=hz?x1-x0+2*e:w,SY=hz?w:y1-y0+2*e;
    if(p.or==='R'){const mir=o.m.side==='R';return[{x:mir?-32:p.sx+22,y:Y,z:X,sx:10,sy:SY,sz:SX,k:'handle'}]}
    return[{x:X,y:Y,z:p.sz+22,sx:SX,sy:SY,sz:10,k:'handle'}]}
  // отверстия присадки как тёмные кружки на поверхности
  function holesMesh(p){const o=[],b=p.poly?[p.x,0,p.z]:[0,0,0],N=14,sz=[p.sx,p.sy,p.sz];const disc=(h,s,d)=>{const u=[0,1,2].filter(i=>i!==h.ax),c=h.o.map((v,i)=>v+b[i]);c[h.ax]=(s>0?sz[h.ax]:0)+(p.poly&&h.ax!==1?b[h.ax]:0)+s*.5;const q=k=>{const a=k/N*6.2832,z=c.slice();z[u[0]]+=Math.cos(a)*d/2;z[u[1]]+=Math.sin(a)*d/2;return z.map(v=>v*S)};for(let k=0;k<N;k++)o.push(...c.map(v=>v*S),...q(k),...q(k+1))};
    p.holes.forEach(h=>{disc(h,h.s,Math.max(h.d,5));if(h.thr)disc(h,-h.s,Math.max(h.d,5))});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(o,3));holeMat=holeMat||new THREE.MeshBasicMaterial({color:0x1b1b1d,side:THREE.DoubleSide});const m=new THREE.Mesh(g,holeMat);m.raycast=()=>{};return m}
  function build(pr){PR=pr;if(!ready)return;
    const old=root;root=new THREE.Group();groups={};const iso=opts.iso&&opts.sel,hid=iso&&opts.hide;genM=[];
    PR.mods.forEach(o=>{if(o.m.kind==='gap'||hid&&o.m.id!==opts.sel)return;const g=new THREE.Group();place(g,o.w,o.X,o.c.d.y0,o.wd);root.add(g);
      const ghost=iso&&o.m.id!==opts.sel;const M={g,o,leaves:[],acts:{}};groups[o.m.id]=M;const d=o.c.d,ctr=[(o.wd)/2,d.H/2,d.front/2];
      const ledM=(M,g)=>{M.led=M.led||{};return M.led[g]=M.led[g]||new THREE.MeshBasicMaterial({color:off0.clone()})};
      const act=(grp,p)=>{if(M.acts[grp])return M.acts[grp];const a={grp,g:new THREE.Group(),v:vals[o.m.id+'/'+grp]||0,key:o.m.id+'/'+grp};a.p=p;g.add(a.g);return M.acts[grp]=a};
      const addLeaf=(p,material,parent,off)=>{const m=mesh(p,material,ghost);m.position.set(((p.poly?0:p.x)-off[0])*S,(p.y-off[1])*S,((p.poly?0:p.z)-off[2])*S);if(p.ry){m.rotation.y=p.ry}
        m.userData={mid:o.m.id,part:p.key?p:p.nm?{name:p.nm,vis:1}:null,grp:p.grp&&p.grp!=='body'?p.grp:null};const c=[p.x+p.sx/2,p.y+p.sy/2,p.z+p.sz/2];const k=p.key||'';const fr=/^front|^cp|^if/.test(k)||p.k==='glass';
        const e=[(c[0]-ctr[0])*.75,(c[1]-ctr[1])*.55,(c[2]-ctr[2])*.6+(fr?430:0)+(/^back/.test(k)?-60:0)+(/^w|^in/.test(p.grp||'')&&!fr?120:0)];if(/^dw$/.test(p.grp||''))e[2]=300;
        if(opts.holes&&!ghost&&p.holes&&p.holes.length)m.add(holesMesh(p));if(p.k==='leg')e[1]-=130;if(opts.part&&p.key===opts.part&&o.m.id===opts.sel){const hl=new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry,25),new THREE.LineBasicMaterial({color:0xe23a1c,depthTest:false,transparent:true}));hl.renderOrder=8;m.add(hl)}
        if(p.or==='R')e[0]+=(o.m.side==='R'?-1:1)*430;M.leaves.push({m,b:m.position.clone(),e:new THREE.Vector3(...e).multiplyScalar(S),p});parent.add(m);return m};
      const all=o.c.parts.map(p=>({p,mt:mat('dec',p.code,ghost)})).concat(o.c.vis.map(v=>({p:v,mt:opts.show&&v.k==='led'?ledM(M,v.grp||'body'):mat(v.k,'',ghost)})));
      all.forEach(({p,mt})=>{const grp=p.grp;
        if(p.door&&!p.door.pull){const a=act(grp,p),dr=p.door;let px=p.x,py=p.y,pz=p.z;
          if(p.ry!==undefined){a.g.position.set((p.x+dr.hx*Math.cos(p.ry))*S,p.y*S,(p.z-dr.hx*Math.sin(p.ry))*S);a.base=p.ry;a.g.rotation.y=p.ry;const q={...p,x:-dr.hx,y:0,z:0,ry:0};const m=addLeaf(q,mt,a.g,[0,0,0]);m.userData.part=p;handleFor(p,o).forEach(h=>{const mm=mesh(h,mat('handle','',ghost),ghost);mm.position.set((h.x-dr.hx)*S,h.y*S,h.z*S);m.parent.add(mm);mm.userData=m.userData;M.leaves.push({m:mm,b:mm.position.clone(),e:M.leaves[M.leaves.length-1].e,p:h})});return}
          if(dr.down)py=dr.y;else if(dr.lift){py=p.y+p.sy}else if(dr.hz!==undefined){pz=p.z+dr.hz;if(o.m.side==='R')px=p.x+p.sx}else px=p.x+dr.hx;
          a.g.position.set(px*S,py*S,pz*S);a.off=[px,py,pz];const m=addLeaf(p,mt,a.g,a.off);hands(p,m,a.g,a.off);return}
        if(grp&&/^w|^in/.test(grp)){const a=act(grp,p);a.slide=(d.dc-60)*.92;const m=addLeaf(p,mt,a.g,[0,0,0]);if(p.door||/^if/.test(p.key||''))hands({...p,door:{pull:1}},m,a.g,[0,0,0]);return}
        addLeaf(p,mt,g,[0,0,0])});
      function hands(p,m,parent,off){handleFor(p,o).forEach(h=>{const mm=mesh(h,mat('handle','',ghost),ghost);mm.position.set((p.x+h.x-off[0])*S,(p.y+h.y-off[1])*S,(p.z+h.z-off[2])*S);mm.userData=m.userData;parent.add(mm);M.leaves.push({m:mm,b:mm.position.clone(),e:M.leaves[M.leaves.length-1].e,p:h})})}
      if(opts.nums&&!ghost){const s=sprite('№'+o.no,'#2a2b2d',.11);s.position.set(o.wd/2*S,d.H/2*S,(d.front+60)*S);if(o.m.corner&&o.m.corner!=='blind')s.position.set((o.m.side==='R'?o.wd-d.front-90:d.front+90)*S,d.H/2*S,(d.front+90)*S);g.add(s)}
    });
    const gg=iso;PR.gen.forEach(p=>{if(hid||(!opts.plinth&&/^pl/.test(p.key)))return;const g=new THREE.Group();place(g,p.w,p.X,p.y,p.sx);const m=mesh({...p,k:p.vis},p.vis?(opts.show?(workMat=workMat||new THREE.MeshBasicMaterial({color:off0.clone()})):mat('led','',gg)):mat('dec',p.code,gg),gg);m.position.set(0,0,p.z*S);m.userData={gen:p.vis?null:p};g.add(m);root.add(g);genM.push({g,p})});
    PR.mods.filter(o=>o.m.kind==='gap'&&!iso).forEach(o=>{const g=new THREE.Group();place(g,o.w,o.X,o.lv==='up'?o.c.d.y0:0,o.wd);const ge=new THREE.BoxGeometry(o.wd*S,(o.c.d.H+(o.lv==='up'?0:PR.h.legs))*S,o.c.d.front*S);ge.translate(o.wd/2*S,(o.c.d.H+(o.lv==='up'?0:PR.h.legs))/2*S,o.c.d.front/2*S);const m=new THREE.Mesh(ge,new THREE.MeshBasicMaterial({color:0x888888,transparent:true,opacity:.1,depthWrite:false}));m.add(new THREE.LineSegments(new THREE.EdgesGeometry(ge),new THREE.LineBasicMaterial({color:0x888888})));m.userData={mid:o.m.id};g.add(m);groups[o.m.id]={g,o,leaves:[],acts:{}};root.add(g)});
    if(opts.sel&&groups[opts.sel]&&!iso){const M=groups[opts.sel],d=M.o.c.d,b=new THREE.BoxGeometry((M.o.wd+8)*S,(d.H+8)*S,(d.front+8)*S);const l=new THREE.LineSegments(new THREE.EdgesGeometry(b),new THREE.LineBasicMaterial({color:0xd8432b}));l.position.set(M.o.wd/2*S,d.H/2*S,d.front/2*S);l.name='sel';M.g.add(l)}
    room();spread();scene.add(root);if(old){scene.remove(old);old.traverse(x=>{if(x.geometry)x.geometry.dispose()})}apply(1);showBuild();need=true}
  function place(g,w,X,y,wd){const R=PR.L.res;if(w==='A')g.position.set(X*S,y*S,0);else if(w==='B'){g.rotation.y=Math.PI/2;g.position.set(0,y*S,(R.B.L-X)*S)}else{g.rotation.y=-Math.PI/2;g.position.set(PR.G.LA*S,y*S,X*S)}}
  // куда уезжают шкафы при разборе: каждый на своё место, без наложений
  function spread(){const R=PR.L.res,IN=1/S,ext={};
    for(const id in groups){const M=groups[id];M.b0=M.g.position.clone();M.t0=M.b0.clone();if(!M.leaves.length)continue;const b=[1e9,-1e9,1e9,-1e9,1e9,-1e9];
      M.leaves.forEach(l=>{const p=l.p;if(p.k==='handle')return;const e=[l.e.x*IN,l.e.y*IN,l.e.z*IN],w=p.ry?p.sx*Math.abs(Math.cos(p.ry)):p.sx,x=p.ry!==undefined&&l.m.userData.part?l.m.userData.part.x:p.x,z=p.ry!==undefined&&l.m.userData.part?l.m.userData.part.z:p.z,y=p.ry!==undefined&&l.m.userData.part?l.m.userData.part.y:p.y;
        [[0,x+e[0]],[0,x+w+e[0]],[2,y+e[1]],[2,y+p.sy+e[1]],[4,z+e[2]-(p.ry?w:0)],[4,z+Math.max(p.sz,p.ry?w:0)+e[2]]].forEach(([i,v])=>{b[i]=Math.min(b[i],v);b[i+1]=Math.max(b[i+1],v)})});ext[id]=b;
      M.t0.y=M.b0.y+Math.max(0,15-(M.o.c.d.y0+b[2]))*S}
    genM.forEach(q=>{q.b0=q.g.position.clone();q.t0=q.b0.clone()});
    if(!exAll)return;const P=140,g=new THREE.Group(),pos=(w,X,y,n)=>{place(g,w,X,y);g.updateMatrix();return new THREE.Vector3(0,0,n*S).applyMatrix4(g.matrix)};
    const lst=(w,l)=>R[w][l].filter(o=>ext[o.m.id]);let zA=600;['low','up'].forEach(l=>lst('A',l).forEach(o=>zA=Math.max(zA,ext[o.m.id][5])));
    let zb=0,zc=0;['low','up'].forEach(l=>{if(R.B)lst('B',l).forEach(o=>zb=Math.max(zb,ext[o.m.id][5]));if(R.C)lst('C',l).forEach(o=>zc=Math.max(zc,ext[o.m.id][5]))});
    const side=Math.max(0,(zb+zc+300-PR.G.LA)/2);
    PR.L.W.forEach(({w})=>{const W=R[w],rev=w==='B',st=w==='A'?0:zA+200,nrm=w==='A'?0:-side,X={},tall=[];let top=PR.h.legs+PR.h.lowH,lz=0;
      const run=(L,avoid)=>{let c=0;const s=rev?L.slice().reverse():L;s.forEach(o=>{const b=ext[o.m.id],k=b[1]-b[0];for(let i=0;i<9;i++){const q=avoid.find(q=>c<q[1]&&c+k>q[0]);if(!q)break;c=q[1]}X[o.m.id]=[c,k];if(o.m.lvl==='tall')tall.push([c-P,c+k+P]);c+=k+P});return c};
      const low=lst(w,'low'),up=lst(w,'up');const n1=run(low,[]),n2=run(up,tall);const cen=w==='A'?(W.L-(Math.max(n1,n2)-P))/2:0;
      const xOf=o=>{const b=ext[o.m.id],q=X[o.m.id];return rev?W.L-st-q[0]-q[1]-b[0]:w==='A'?cen+q[0]-b[0]:st+q[0]-b[0]};
      low.forEach(o=>{const b=ext[o.m.id],y=o.c.d.y0+Math.max(0,15-(o.c.d.y0+b[2]));if(o.m.lvl!=='tall')top=Math.max(top,y+b[3]);lz=Math.max(lz,b[5]);groups[o.m.id].t0.copy(pos(w,xOf(o),y,nrm))});
      const wtY=top+80,upY=wtY+(genM.some(q=>q.p.w===w&&q.p.mat==='wt')?PR.h.wt+100:20);let ut=upY;
      up.forEach(o=>{const b=ext[o.m.id];groups[o.m.id].t0.copy(pos(w,xOf(o),upY-b[2],nrm));ut=Math.max(ut,upY-b[2]+b[3])});
      tall.length&&low.forEach(o=>{if(o.m.lvl==='tall')ut=Math.max(ut,groups[o.m.id].t0.y*IN+ext[o.m.id][3])});
      const rng=L=>{if(!L.length)return[0,W.L];let a=1e9,z=-1e9;L.forEach(o=>{const x=xOf(o),b=ext[o.m.id];a=Math.min(a,x+b[0]);z=Math.max(z,x+b[1])});return[a,z]};const rl=rng(low),ru=rng(up);
      let kp=0,kt=0;genM.filter(q=>q.p.w===w).forEach(q=>{const p=q.p,mid=(rl[0]+rl[1])/2-W.L/2;if(p.vis){q.g.visible=false;return}
        if(p.mat==='wt')q.t0.copy(pos(w,p.X+mid,wtY,nrm));else if(/^pl/.test(p.key))q.t0.copy(pos(w,p.X+mid+(kp++)*60,5,nrm+lz+160-p.z));else if(/^t[pt]/.test(p.key))q.t0.copy(pos(w,p.X+mid+(kt++)*60,ut+90,nrm));
        else if(/^fill/.test(p.key)){const u=/up[LR]$/.test(p.key),k=u?ru:rl,L=/L$/.test(p.key);q.t0.copy(pos(w,L?k[0]-160:k[1]+140,u?upY:15,nrm))}})})}
  // ---- режим просмотра: свет ----
  let hemi,fill,LC=[],LW=[],LV={},workMat=null,glowT=null,glows=[],wl=0,ev=0,spT=0;
  const warm=new THREE.Color(1,.86,.62),off0=new THREE.Color(.32,.31,.28);
  function glowTex(){if(glowT)return glowT;const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d'),im=g.createImageData(128,128);for(let y=0;y<128;y++)for(let x=0;x<128;x++){const u=Math.min(1,Math.min(x,127-x)/16),w=Math.pow(1-y/127,1.7)*(u*u*(3-2*u)),i=(y*128+x)*4;im.data[i]=255*w;im.data[i+1]=214*w;im.data[i+2]=150*w;im.data[i+3]=255}g.putImageData(im,0,0);return glowT=new THREE.CanvasTexture(c)}
  function glow(par,w,hh,x,y,z,flat,key,k){const m=new THREE.Mesh(new THREE.PlaneGeometry(w*S,hh*S),new THREE.MeshBasicMaterial({map:glowTex(),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0}));m.position.set(x*S,y*S,z*S);if(flat)m.rotation.x=-Math.PI/2;m.name='room';m.visible=false;par.add(m);glows.push({m,key,k})}
  function lightsInit(){if(LC.length)return;const mk=()=>{const l=new THREE.PointLight(0xffdca6,0,1,1.6);l.visible=false;scene.add(l);return l};for(let i=0;i<5;i++)LC.push(mk());for(let i=0;i<4;i++)LW.push(mk())}
  function showBuild(){glows=[];if(!opts.show)return;lightsInit();const h=PR.h;root.updateMatrixWorld(true);
    for(const id in groups){const M=groups[id],d=M.o.c.d;if(!M.led)continue;if(M.led.body){const w=M.o.wd-2*d.t,c=M.o.m.corner;if(!c||c==='blind')glow(M.g,w,d.H-2*d.t,M.o.wd/2,d.H/2,d.bt+3,0,id+'/body',.5)}}
    const L=genM.filter(q=>q.p.vis);let tot=0;L.forEach(q=>{tot+=q.p.sx;const sp=h.splash||600;glow(q.g,q.p.sx+120,sp,q.p.sx/2,6-sp/2,4,0,'W',.5);if(PR.G.wtOn&&h.wt)glow(q.g,q.p.sx+120,PR.G.wtD-10,q.p.sx/2,8-sp,PR.G.wtD/2,1,'W',.5)});
    LW.forEach((l,i)=>{l.on=false;if(!L.length)return;let u=tot*(i+.5)/LW.length;for(const q of L){if(u<=q.p.sx){l.position.copy(q.g.localToWorld(new THREE.Vector3(u*S,-.07,q.p.z*S)));l.on=true;break}u-=q.p.sx}})}
  function showStep(){let mv=false;const go=(c,t,k)=>{if(Math.abs(t-c)>.003){mv=true;return c+(t-c)*k}return t};
    const E=opts.show&&opts.eve?1:0;ev=go(ev,E,.07);wl=go(wl,opts.show&&opts.ledW?1:0,.05);
    hemi.intensity=.5-.37*ev;sun.intensity=.62-.55*ev;fill.intensity=.16-.13*ev;
    if(opts.show){scene.background.setRGB(.914-.80*ev,.922-.80*ev,.918-.775*ev);if(workMat)workMat.color.lerpColors(off0,warm,wl)}
    LC.concat(LW).forEach(l=>l.visible=opts.show);if(!opts.show)return mv;
    const act=[];for(const id in groups){const M=groups[id];if(!M.led)continue;const ds=Object.values(M.acts),doors=ds.filter(a=>!a.slide),dv=doors.length?Math.max(...doors.map(a=>a.v)):ds.length?Math.max(...ds.map(a=>a.v)):M.o.m.cols&&M.o.m.cols.some(c=>c.rows.some(r=>r.t==='open'))?1:0;
      for(const g in M.led){const key=id+'/'+g,a=g==='body'?null:M.acts[g],o=a?a.v:dv,t=opts.ledIn&&o>.12?1:0;const l=LV[key]=go(LV[key]||0,t,.05);M.led[g].color.lerpColors(off0,warm,l);if(l>.01)act.push({key,l,M,a})}}
    LC.forEach(l=>{if(l.key&&!act.some(q=>q.key===l.key))l.key=null});act.forEach(q=>{let l=LC.find(l=>l.key===q.key)||LC.find(l=>!l.key);if(!l)return;l.key=q.key;const d=q.M.o.c.d,p=new THREE.Vector3(q.M.o.wd/2*S,d.H*.55*S,(d.f0-90)*S);if(q.a&&q.a.p){p.y=(q.a.p.y+q.a.p.sy*.8)*S;p.z=(d.f0-170)*S+q.a.g.position.z}else if(q.M.o.m.corner==='L')p.set((q.M.o.m.side==='R'?q.M.o.wd-250:250)*S,d.H*.55*S,.25);q.M.g.localToWorld(p);l.position.copy(p);l.distance=q.a?.75:Math.max(.9,Math.min(1.7,d.H*.0009));l.intensity=q.l*(q.a?.55:.8)*(.55+.45*ev)});
    LC.forEach(l=>{if(!l.key)l.intensity=0});LW.forEach(l=>{l.distance=1.25;l.intensity=l.on?wl*.75*(.5+.5*ev):0});
    glows.forEach(g=>{const l=g.key==='W'?wl:LV[g.key]||0;g.m.visible=l>.01;g.m.material.opacity=l*g.k*(.35+.65*ev)});
    if(opts.spin){spT+=.006;const an=Math.cos(spT)*.0042,q=cam.position.clone().sub(ctl.target).applyAxisAngle(new THREE.Vector3(0,1,0),an);cam.position.copy(ctl.target).add(q);mv=true}
    return mv}
  function room(){if(exAll)return;const G=PR.G,p=opts.style==='pencil',H=G.roomH*S,LA=G.LA*S,W=PR.L.res,LB=W.B?G.LB*S:0,LC=W.C?G.LC*S:0,dep=Math.max(LB,LC,1.5);
    const wm=new THREE.MeshStandardMaterial({color:new THREE.Color(0xdfe1df).convertSRGBToLinear(),roughness:1}),fm=new THREE.MeshStandardMaterial({color:new THREE.Color(0xb9b2a6).convertSRGBToLinear(),roughness:.9});
    const pl=(w,h,m,x,y,z,ry,rx)=>{const k=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);k.position.set(x,y,z);k.rotation.set(rx||0,ry||0,0);k.receiveShadow=!p;k.name='room';root.add(k)};
    const fl=dep+1.2;
    if(p){const lm=new THREE.LineBasicMaterial({color:0x777777});const ln=(a)=>root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(a.map(q=>new THREE.Vector3(...q))),lm));ln([[0,0,0],[LA,0,0],[LA,H,0],[0,H,0],[0,0,0]]);if(LB)ln([[0,0,0],[0,0,LB],[0,H,LB],[0,H,0]]);if(LC)ln([[LA,0,0],[LA,0,LC],[LA,H,LC],[LA,H,0]]);return}
    if(opts.walls){pl(LA,H,wm,LA/2,H/2,-.002);if(LB)pl(LB,H,wm,-.002,H/2,LB/2,Math.PI/2);if(LC)pl(LC,H,wm,LA+.002,H/2,LC/2,-Math.PI/2)}
    pl(LA+(LB?0:.6)+(LC?0:.6),fl,fm,LA/2+(LB?.3:0)-(LC?.3:0)*1,0,fl/2,0,-Math.PI/2)}
  function apply(){let mv=false;{const T=exAll?1:0;if(Math.abs(T-exA)>.004){exA+=(T-exA)*.16;mv=true}else exA=T;genM.forEach(q=>q.t0&&q.g.position.lerpVectors(q.b0,q.t0,exA))}for(const id in groups){const M=groups[id];const T=exT[id]?1:0;let e=ex[id]||0;if(Math.abs(T-e)>.004){e+=(T-e)*.16;mv=true}else e=T;ex[id]=e;
      if(M.t0)M.g.position.lerpVectors(M.b0,M.t0,e);M.leaves.forEach(l=>{l.m.position.copy(l.b).addScaledVector(l.e,e)});
      for(const k in M.acts){const a=M.acts[k],t=open[a.key]?1:0;if(Math.abs(t-a.v)>.004&&!a.jump){a.v+=(t-a.v)*.16;mv=true}else a.v=t;const v=a.v;vals[a.key]=v;
        const dr=a.p&&a.p.door;if(a.slide)a.g.position.z=v*a.slide*S;else if(dr){if(dr.down)a.g.rotation.x=v*1.45;else if(dr.lift)a.g.rotation.x=-v*1.55;else a.g.rotation.y=(a.base||0)+dr.rot*v*1.75}}}
    if(showStep())mv=true;return mv}
  function snap(){exA=exAll?1:0;for(const id in groups){ex[id]=exT[id]?1:0;for(const k in groups[id].acts){const a=groups[id].acts[k];a.v=open[a.key]?1:0}}apply()}
  let lb=[];function labels(){lb.forEach(s=>s.parent&&s.parent.remove(s));lb=[];for(const id in groups)if(exT[id]&&groups[id]&&!(opts.iso&&opts.sel&&opts.sel!==id)){const M=groups[id];M.leaves.forEach(l=>{if(!l.p.key||!l.m.userData.part||l.m.userData.part.vis)return;const q=l.m.userData.part,s=sprite(q.no,'#2a2b2d',.055);const p=l.p;s.position.set(p.sx/2*S,p.sy/2*S,(p.sz+4)*S);if(p.poly)s.position.set(p.x*S+.25,.03,p.z*S+.25);l.m.add(s);lb.push(s)})}need=true}
  function loop(){requestAnimationFrame(loop);const mv=ready&&PR&&apply();if(ctl.update()||need||mv){need=false;if(document.hidden)return;R.render(scene,cam);onFrame()}}
  function resize(){const b=cv.parentElement.getBoundingClientRect();if(b.width<10||b.height<10)return;R.setSize(b.width,b.height,false);cam.aspect=b.width/b.height;cam.updateProjectionMatrix();need=true}
  function bbox(){const G=PR.G,W=PR.L.res;const z=Math.max(W.B?G.LB:0,W.C?G.LC:0,650);return{c:new THREE.Vector3(G.LA/2*S,(PR.h.tallH+PR.h.legs)*.48*S,z*.32*S),x:G.LA*S,y:G.roomH*S,z:z*S}}
  function camTo(c,v,asp){const b=bbox(),f=Math.tan(c.fov*Math.PI/360);const Rr=v==='top'?Math.max((b.z+.5)*.6/f,b.x*.58/(f*asp))+1:Math.max(b.y*.56/f,(b.x*.56)/(f*asp));const d={iso:[-.5,.36,1],iso2:[.55,.42,1],front:[0,.02,1.02],top:[0,1.4,.001],left:[-1,.12,.25],right:[1,.12,.25],opt:[.12,.22,1]}[v]||[0,.2,1];const n=new THREE.Vector3(...d).normalize();const L=PR.G.shape;if(L==='L'){if(PR.G.corner==='L'&&v==='iso')n.x=Math.abs(n.x);if(PR.G.corner==='R'&&v==='iso2')n.x=-Math.abs(n.x)}if(L==='U'&&(v==='iso'||v==='iso2'))n.x*=.5;
    const ex=b.z*(v==='top'?0:.55);c.position.copy(b.c).addScaledVector(n.normalize(),Rr*(v==='front'?1:1.12)+ex);c.lookAt(b.c);c.updateProjectionMatrix();return b.c}
  function setStyle(){const st=opts.style;scene.background=new THREE.Color(st==='pencil'?0xfaf8f2:st==='xray'?0xe6ecef:0xe9ebea)}
  let down=null;function ray(x,y){const b=cv.getBoundingClientRect(),r=new THREE.Raycaster();r.setFromCamera(new THREE.Vector2((x-b.left)/b.width*2-1,-(y-b.top)/b.height*2+1),cam);return r.intersectObjects(root.children,true).filter(h=>h.object.isMesh&&h.object.name!=='room')}
  function tap(x,y){if(opts.show){const h=ray(x,y).find(h=>h.object.userData.mid),u=h&&h.object.userData;if(u&&u.grp){const k=u.mid+'/'+u.grp;open[k]=!open[k];need=true;onFrame(1)}return}const iso=opts.iso&&opts.sel;const h=ray(x,y).find(h=>(h.object.userData.mid||h.object.userData.gen)&&!(iso&&h.object.userData.mid!==opts.sel));if(!h){if(opts.tap==='explode'){this_.explode(null,false);opts.iso=false;onPick(null,null,true);return}onPick(null);return}const u=h.object.userData;if(!u.mid){onPick(null,u.gen);return}
    if(opts.tap==='explode'){if(exT[u.mid]&&ex[u.mid]>.5&&u.part){onPick(u.mid,u.part);return}if(exAll){onPick(u.mid,u.part);return}this_.explode([u.mid],true);opts.iso=true;onPick(u.mid);labels();this_.focus(u.mid);return}
    if(u.grp&&u.grp!=='dw'){const k=u.mid+'/'+u.grp;open[k]=!open[k];need=true}onPick(u.mid,u.part)}
  const this_={init(canvas,cb){cv=canvas;onPick=cb.pick;onFrame=cb.frame||onFrame;R=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:false});R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.outputEncoding=THREE.sRGBEncoding;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
      scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(38,1,.05,60);ctl=new THREE.OrbitControls(cam,canvas);ctl.enableDamping=true;ctl.dampingFactor=.12;ctl.minDistance=.4;ctl.maxDistance=16;ctl.addEventListener('change',()=>need=true);
      hemi=new THREE.HemisphereLight(0xffffff,0xb9b2a8,.5);scene.add(hemi);sun=new THREE.DirectionalLight(0xfff6ea,.62);sun.position.set(-1.5,4.5,5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-4,near:.1,far:16});sun.shadow.bias=-.0006;sun.shadow.normalBias=.01;sun.shadow.radius=4;scene.add(sun,sun.target);fill=new THREE.DirectionalLight(0xffffff,.16);fill.position.set(5,3,4);scene.add(fill);
      ready=true;setStyle();canvas.addEventListener('pointerdown',e=>{down=down?null:{x:e.clientX,y:e.clientY,t:Date.now(),id:e.pointerId}});canvas.addEventListener('pointerup',e=>{const d=down;down=null;if(d&&d.id===e.pointerId&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<9&&Date.now()-d.t<600)tap(e.clientX,e.clientY)});canvas.addEventListener('pointercancel',()=>down=null);
      new ResizeObserver(resize).observe(canvas.parentElement);resize();loop()},
    build,opts,set(o){Object.assign(opts,o);if('style' in o)setStyle();if(PR){build(PR);labels()}},
    view(v){if(!PR)return;const t=camTo(cam,v,cam.aspect);ctl.target.copy(t);ctl.update();sun.target.position.set(PR.G.LA/2*S,.8,0);sun.position.x=PR.G.LA/2*S-1.6;need=true},
    focus(id){const M=groups[id];if(!M)return;const d=M.o.c.d,w=M.o.wd,c=new THREE.Vector3(w/2*S,d.H/2*S,d.front*.6*S);M.g.updateMatrixWorld();const up=exT[id]&&M.t0?M.t0.y-M.b0.y:0;c.y+=up;const c2=c.clone();M.g.localToWorld(c);const dir=new THREE.Vector3(w/2*S-.55,d.H/2*S+.42+up,1.2+d.front*.6*S);M.g.localToWorld(dir).sub(c).normalize();const k=(Math.max(d.H,w*1.1)*S*1.0+.55)/Math.tan(cam.fov*Math.PI/360)*.62*Math.max(1,.9/cam.aspect);cam.position.copy(c).addScaledVector(dir,(k+.3)*(cam.aspect<1.4?1.3:1));ctl.target.copy(c);ctl.update();need=true},
    openAll(v){for(const id in groups)for(const k in groups[id].acts)open[groups[id].acts[k].key]=v;need=true},openMod(id,v){const M=groups[id];if(!M)return;const ks=Object.values(M.acts);const t=v===undefined?!ks.some(a=>open[a.key]):v;ks.forEach(a=>open[a.key]=t);need=true},anyOpen:()=>Object.values(open).some(Boolean),
    explode(ids,v){const was=exAll;if(v)for(const k in open)if(!ids||ids.includes(k.split('/')[0]))open[k]=false;if(!ids)exAll=!!v;else if(!v)exAll=false;(ids||PR.mods.map(o=>o.m.id)).forEach(id=>exT[id]=v);if(was!==exAll)build(PR);labels()},
    boxes(){const o=[];for(const id in groups){const M=groups[id];if(!M.leaves.length)continue;const b=new THREE.Box3();M.g.updateMatrixWorld(true);M.leaves.forEach(l=>{l.m.geometry.computeBoundingBox();b.union(l.m.geometry.boundingBox.clone().applyMatrix4(l.m.matrixWorld))});o.push({n:M.o.no,b})}return o},
    fitAll(){const sv={...ex},a=exA;snap();root.updateMatrixWorld(true);const b=new THREE.Box3();this_.boxes().forEach(q=>b.union(q.b));genM.forEach(q=>q.g.visible&&b.expandByObject(q.g.children[0]));Object.assign(ex,sv);exA=a;apply();const c=b.getCenter(new THREE.Vector3()),z=b.getSize(new THREE.Vector3()),f=Math.tan(cam.fov*Math.PI/360),n=new THREE.Vector3(-.28,.3,1).normalize();const D0=Math.max(z.y*.6/f,(z.x+z.z*.35)*.56/(f*cam.aspect))+z.z*.5;ctl.maxDistance=Math.max(16,D0*1.6);cam.position.copy(c).addScaledVector(n,D0);ctl.target.copy(c);ctl.update();need=true},isAll:()=>exAll,isEx:id=>!!exT[id],anyEx:()=>Object.values(exT).some(Boolean),
    proj(id,side){const M=groups[id];if(!M)return null;const d=M.o.c.d,v=new THREE.Vector3((side<0?0:M.o.wd)*S,d.H*.5*S,d.front*S);M.g.localToWorld(v);v.project(cam);if(v.z>1)return null;const b=cv.getBoundingClientRect();return[(v.x+1)/2*b.width,(1-v.y)/2*b.height]},
    projW(w,X,y,z){const g=new THREE.Group();place(g,w,X,y);g.updateMatrixWorld();const v=new THREE.Vector3(0,0,z*S).applyMatrix4(g.matrixWorld).project(cam);if(v.z>1)return null;const b=cv.getBoundingClientRect();return[(v.x+1)/2*b.width,(1-v.y)/2*b.height]},
    shot(v,w,h,style){const o={...opts},pr=R.getPixelRatio(),sO={...open},sE={...exT},sA=exAll,sX={...ex};exAll=false;for(const k in open)open[k]=false;for(const k in exT)exT[k]=false;if(v==='iso2o'){v='iso2';for(const id in groups)for(const k in groups[id].acts)open[groups[id].acts[k].key]=true}
      Object.assign(opts,{style:style||'color',sel:null,iso:false,part:null,plinth:true,holes:false,nums:v==='front'});setStyle();build(PR);snap();const c=new THREE.PerspectiveCamera(34,w/h,.05,60);camTo(c,v,w/h);const sz=new THREE.Vector2();R.getSize(sz);R.setPixelRatio(1);R.setSize(w,h,false);const bg=scene.background;if(style!=='pencil')scene.background=new THREE.Color(0xffffff);R.render(scene,c);const u=cv.toDataURL('image/jpeg',.88);scene.background=bg;R.setPixelRatio(pr);R.setSize(sz.x,sz.y,false);Object.assign(opts,o);open=sO;exT=sE;exAll=sA;setStyle();build(PR);snap();labels();return u},
    swatch,clearTex(code){delete texC[code];for(const k in matC)if(k.includes('|'+code+'|'))delete matC[k]},poke(){need=true},snap,render(){if(PR){apply();R.render(scene,cam)}}};
  return this_})();
