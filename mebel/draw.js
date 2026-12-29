// 2D-чертежи: примитивы -> SVG или PDF
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function Dr(){const a=[];return{a,
  r:(x,y,w,h,o={})=>a.push({k:'r',x,y,w,h,...o}),l:(x1,y1,x2,y2,o={})=>a.push({k:'l',x1,y1,x2,y2,...o}),
  t:(x,y,s,o={})=>a.push({k:'t',x,y,s:String(s),...o}),p:(pts,o={})=>a.push({k:'p',pts,...o}),c:(x,y,r,o={})=>a.push({k:'c',x,y,r,...o})}}
// размерная линия: горизонтальная/вертикальная (y вниз)
function dimH(D,x1,x2,y,s,fs){D.l(x1,y,x2,y,{lw:.6});const k=fs*.35;[x1,x2].forEach(x=>{D.l(x-k,y+k,x+k,y-k,{lw:.9});D.l(x,y-k*1.6,x,y+k*1.6,{lw:.4})});const w=String(s).length*fs*.56;D.t((x1+x2)/2,w>x2-x1?y-fs*.35:y-fs*.35,s,{fs:w>(x2-x1)*1.05?fs*Math.max(.6,(x2-x1)/w):fs,a:'m'})}
function dimV(D,x,y1,y2,s,fs){D.l(x,y1,x,y2,{lw:.6});const k=fs*.35;[y1,y2].forEach(y=>{D.l(x-k,y+k,x+k,y-k,{lw:.9});D.l(x-k*1.6,y,x+k*1.6,y,{lw:.4})});const w=String(s).length*fs*.56,h=Math.abs(y2-y1);D.t(x-fs*.35,(y1+y2)/2,s,{fs:w>h*1.05?fs*Math.max(.6,h/w):fs,a:'m',rot:-90})}
function bounds(a){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const b=(x,y)=>{x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)};
  a.forEach(p=>{if(p.k==='r'){b(p.x,p.y);b(p.x+p.w,p.y+p.h)}else if(p.k==='l'){b(p.x1,p.y1);b(p.x2,p.y2)}else if(p.k==='p')p.pts.forEach(q=>b(q[0],q[1]));else if(p.k==='c'){b(p.x-p.r,p.y-p.r);b(p.x+p.r,p.y+p.r)}else{const w=p.s.length*p.fs*.56,o=p.a==='m'?w/2:p.a==='e'?w:0;if(p.rot){b(p.x-p.fs,p.y-w/2);b(p.x,p.y+w/2)}else{b(p.x-o,p.y-p.fs);b(p.x-o+w,p.y+p.fs*.3)}}});return{x0,y0,x1,y1,w:x1-x0,h:y1-y0}}
function toSVG(D,o={}){const b=bounds(D.a),pad=o.pad===undefined?Math.max(b.w,b.h)*.015:o.pad,u=Math.max(b.w,b.h)/900;
  const st=p=>`stroke="${p.s0||'currentColor'}" stroke-width="${((p.lw===undefined?1:p.lw)*u*1.6).toFixed(2)}"${p.dash?` stroke-dasharray="${6*u} ${5*u}"`:''} fill="${p.f||'none'}"${p.op?` fill-opacity="${p.op}"`:''}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(b.x0-pad).toFixed(1)} ${(b.y0-pad).toFixed(1)} ${(b.w+2*pad).toFixed(1)} ${(b.h+2*pad).toFixed(1)}" class="${o.cls||'dw'}" role="img" aria-label="${esc(o.label||'Чертёж')}">`+D.a.map(p=>
   p.k==='r'?`<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" ${st(p)}/>`:p.k==='l'?`<line x1="${p.x1}" y1="${p.y1}" x2="${p.x2}" y2="${p.y2}" ${st(p)}/>`:p.k==='p'?`<polygon points="${p.pts.map(q=>q.join()).join(' ')}" ${st(p)}/>`:p.k==='c'?`<circle cx="${p.x}" cy="${p.y}" r="${p.r}" ${st(p)}/>`:
   `<text x="${p.x}" y="${p.y}" font-size="${p.fs}" text-anchor="${p.a==='m'?'middle':p.a==='e'?'end':'start'}" fill="${p.c||'currentColor'}"${p.b?' font-weight="700"':''}${p.rot?` transform="rotate(${p.rot} ${p.x} ${p.y})"`:''}>${esc(p.s)}</text>`).join('')+'</svg>'}

const isFront=p=>/^front/.test(p.key);
// вид стены спереди
function drawElev(PR,w){
  const D=Dr(),R=PR.L.res[w],G=PR.G,H=G.roomH,Y=y=>H-y,fs=Math.max(42,R.L/62),h=PR.h;
  D.r(0,0,R.L,H,{lw:1.2});D.l(-60,H,R.L+60,H,{lw:2.4});
  PR.gen.filter(g=>g.w===w&&!g.vis&&!g.gid&&!/^fill/.test(g.key)).forEach(g=>D.r(g.X,Y(g.y+g.sy),g.sx,g.sy,{lw:.8,f:g.mat==='wt'?'#d9c4a1':'#eceae6',s0:'#333'}));
  PR.gen.filter(g=>/^fill/.test(g.key)&&g.w===w).forEach(g=>D.r(g.X,Y(g.y+g.sy),g.sx,g.sy,{lw:.8,f:'#cfcac1',s0:'#333'}));
  const apEl=o=>{const L=o.c.vis.filter(v=>v.ap&&!(v.ap==='sk'&&o.c.d.y0+v.y<h.legs+h.lowH+h.wt-1)&&v.k!=='zone'&&!(v.ap==='hob'&&v.k==='steel'&&!v.g)&&!(o.m.kind==='cab'&&v.ap==='hd'&&v.k==='steel'&&v.y>=0));const F={hobg:'#2a2c30',skb:'#2f3134',skg:'#85888b',ske:'#e2d6bf',white:'#f6f6f4',inox:'#d5d9dc',steel:'#b4babe',iron:'#3a3c3f',blk:'#4a4c50',white2:'#f6f6f4',rod:'#888'};L.forEach(v=>D.r(o.X+v.x,Y(o.c.d.y0+v.y+v.sy),v.sx,v.sy,{f:F[v.k]||'#ccc',s0:'#222',lw:.7}));return L.length};
  const draw=o=>{if(FTALL.has(o.m)&&FTALL.get(o.m).off)return;const d=o.c.d,x=o.X,y0=d.y0,m=o.m;if(m.kind==='gap'){if(!m.ref)D.r(x,Y(y0+(m.lvl==='up'?d.H:h.lowH)),o.wd,m.lvl==='up'?d.H:h.lowH+h.legs,{dash:1,lw:.6});if(!apEl(o))D.t(x+o.wd/2,Y(y0+d.H/2),'пусто',{fs:fs*.7,a:'m'});return}
    if(m.kind==='plank'||m.kind==='filler'){const p=o.c.parts[0];if(!p)return;D.r(x,Y(y0+p.y+p.sy),p.sx,p.sy,{f:'#cfcac1',s0:'#333',lw:.8});return}
    if(o.c.sln)slBox(D,o,v=>x+v,v=>Y(y0+v),{f:'#ffffff',s0:'#222',lw:1.1});else D.r(x,Y(y0+d.H),o.wd,d.H+(m.free?d.legs:0),{f:'#ffffff',s0:'#222',lw:1.1});
    if(m.wr&&o.c.cells){drawWr(D,o,v=>x+v,v=>Y(y0+v),{fs:fs*.7,dims:1});wrFronts(D,o,v=>x+v,v=>Y(y0+v),{thin:1});const cy=Y(y0+slLo(o)/2),cr=fs*.8;D.c(x+o.wd/2,cy,cr,{f:'#d8432b',s0:'#d8432b'});D.t(x+o.wd/2,cy+fs*.3,o.no,{fs:fs*.85,a:'m',b:1,c:'#fff'});return}
    o.c.vis.filter(v=>v.k==='glass'||v.k==='white').forEach(v=>D.r(x+v.x,Y(y0+v.y+v.sy),v.sx,v.sy,{f:v.k==='glass'?'#dfe3e6':'#f4f4f2',s0:'#777',lw:.6}));
    o.c.parts.filter(p=>p.grp!=='body'&&(p.or==='F'||p.or==='C')&&isFront(p)||/^front|^cp1/.test(p.key)&&p.or==='F'||p.wt||/^plc|^pls|^tpc|^bp/.test(p.key)&&m.bar||p.key==='plc'||p.key==='pls'||p.key==='tpc').forEach(p=>{const sx=p.ry?p.sx*Math.cos(p.ry):p.sx;const a=x+p.x,b=a+sx,t=Y(y0+p.y+p.sy),e=Y(y0+p.y);D.r(a,t,sx,p.sy,{f:p.wt?'#d9c4a1':p.gl&&!p.gl.w?'#e2eef1':'#fbfaf7',s0:'#222',lw:.9});if(p.gl&&p.gl.w)D.r(a+p.gl.w*sx/p.sx,t+p.gl.w,sx*(1-2*p.gl.w/p.sx),p.sy-2*p.gl.w,{f:'#e2eef1',s0:'#777',lw:.6});
      if(p.door&&p.door.hx!==undefined){const hx=p.door.hx?b:a,ox=p.door.hx?a:b;D.l(ox,t,hx,(t+e)/2,{lw:.4,s0:'#888'});D.l(ox,e,hx,(t+e)/2,{lw:.4,s0:'#888'})}
      else if(p.door&&p.door.lift){D.l(a,e,(a+b)/2,t,{lw:.4,s0:'#888'});D.l(b,e,(a+b)/2,t,{lw:.4,s0:'#888'})}
      else if(p.door&&p.door.pull)D.l((a+b)/2-60,t+30,(a+b)/2+60,t+30,{lw:1.6,s0:'#555'})});
    if(m.cols&&m.cols.some(c=>c.rows.some(r=>r.t==='open')))o.c.parts.filter(p=>/^(sh|bottom|top)/.test(p.key)).forEach(p=>D.r(x+p.x,Y(y0+p.y+p.sy),p.sx,p.sy,{lw:.5,s0:'#555'}));
    const cy=Y(y0+d.H/2),cr=fs*.95;D.c(x+o.wd/2,cy,cr,{f:'#d8432b',s0:'#d8432b'});D.t(x+o.wd/2,cy+fs*.36,o.no,{fs,a:'m',b:1,c:'#fff'})};
  R.low.forEach(draw);R.up.forEach(draw);R.low.concat(R.up).forEach(o=>{if(o.m.kind==='cab')apEl(o)});
  R.up.forEach(o=>{const q=o.c.hood;if(!q)return;const x=o.X+q.cx;dimV(D,x+fs*.2,Y(q.y),Y(q.y-q.gap),q.gap,fs*.75);D.t(x+fs*.7,Y(q.y-q.gap/2)+fs*.3,'до вытяжки',{fs:fs*.6})});
  PR.gen.filter(g=>g.w===w&&g.gid&&!g.vis).forEach((g,i)=>{D.r(g.X,Y(g.y+g.sy),g.sx,g.sy,{dash:1,lw:1,s0:'#b0601f'});D.t(g.X+g.sx/2,Y(g.y)-fs*.3,`купе ${i+1}: ${g.sx}×${g.sy}`,{fs:fs*.6,a:'m',c:'#b0601f'})});
  // линия навесов
  {const G2={};R.up.concat(R.low).forEach(o=>{if(!o.c.hang||!o.c.hang.length)return;const h=o.c.hang[0],yy=r1(o.c.d.y0+h.y);D.l(o.X,Y(yy),o.X+o.wd,Y(yy),{lw:.7,s0:'#0f7f86',dash:1});const k=h.K.n+'|'+yy;(G2[k]=G2[k]||[]).push(o)});Object.entries(G2).forEach(([k,L])=>{const[n,y]=k.split('|');D.t(L[0].X+fs*.3,Y(+y)+fs*.75,`${n}: ось ${y} от пола`,{fs:fs*.62,c:'#0f7f86'})})}
  // рукав углового шкафа с соседней стены
  if(w!=='A'){const sd=w==='B'?'L':'R';PR.L.res.A.low.concat(PR.L.res.A.up).filter(o=>o.m.corner&&o.m.side===sd).forEach(o=>{const d=o.c.d,ln=o.m.corner==='blind'?d.front:(o.m.WB||o.m.W),x=w==='B'?R.L-ln:0;D.r(x,Y(d.y0+d.H),ln,d.H,{f:'#fff',s0:'#222',lw:1.1});D.t(x+ln/2,Y(d.y0+d.H/2)+fs*.3,`угол, №${o.no}`,{fs:fs*.75,a:'m'})})}
  const chain=(arr,y)=>{let c=0;arr.forEach(o=>{if(o.X-c>.5)dimH(D,c,o.X,y,r1(o.X-c),fs*.8);dimH(D,o.X,o.X+o.wd,y,r1(o.wd),fs*.8);c=o.X+o.wd});if(R.L-c>.5&&arr.length)dimH(D,c,R.L,y,r1(R.L-c),fs*.8)};
  chain(R.low,H+fs*2.4);dimH(D,0,R.L,H+fs*4.8,r1(R.L),fs);if(R.up.length)chain(R.up,-fs*1.6);
  let y=0;const lab=[['legs',h.legs],['lowH',h.lowH],['wt',h.wt],['splash',h.splash],['upH',h.upH],['topP',h.topP],['ceil',h.ceil]];
  lab.forEach(([k,v])=>{if(v>0){dimV(D,-fs*1.6,Y(y+v),Y(y),r1(v),fs*.8);y+=v}});dimV(D,-fs*4,0,H,H,fs);
  D.t(R.L/2,-fs*4,`Стена ${w} (${{A:'основная',B:'левая',C:'правая'}[w]})`,{fs:fs*1.2,a:'m',b:1});
  return D}
// перенос локальных координат шкафа в план
function toWorld(PR,w,X,x,z){return w==='A'?[X+x,z]:w==='B'?[z,PR.L.res.B.L-X-x]:[PR.G.LA-z,X+x]}
function drawPlan(PR){
  const D=Dr(),G=PR.G,W=PR.L.res,LB=W.B?G.LB:0,LC=W.C?G.LC:0,dep=Math.max(LB,LC,G.lowD+500),fs=Math.max(42,G.LA/50);
  D.l(0,0,G.LA,0,{lw:3});if(W.B)D.l(0,0,0,LB,{lw:3});if(W.C)D.l(G.LA,0,G.LA,LC,{lw:3});
  PR.L.all.slice().sort((a,b)=>(a.lv==='up')-(b.lv==='up')).forEach(o=>{if(o.m.kind==='gap'||FTALL.has(o.m)&&FTALL.get(o.m).off)return;const d=o.c.d,up=o.lv==='up';
    let pts=o.c.plan?o.c.plan:o.m.corner&&o.m.corner!=='blind'?(()=>{const a=o.wd,b=o.m.WB||o.m.W,f=d.front;const p=o.m.corner==='diag'?[[0,0],[a,0],[a,f],[f,b],[0,b]]:[[0,0],[a,0],[a,f],[f,f],[f,b],[0,b]];return o.m.side==='R'?p.map(q=>[a-q[0],q[1]]):p})():[[0,0],[o.wd,0],[o.wd,d.front],[0,d.front]];
    pts=pts.map(q=>toWorld(PR,o.w,o.X,q[0],q[1]));D.p(pts,{f:up?'none':'#f4f1ea',s0:up?'#d8432b':'#222',lw:up?.8:1.1,dash:up});
    const c=toWorld(PR,o.w,o.X,o.wd/2,up?d.front*.35:d.front*.72);if(o.m.corner&&o.m.corner!=='blind'){const q=toWorld(PR,o.w,o.X,o.m.side==='R'?o.wd-d.front*.5:d.front*.5,up?d.front*.4:d.front*.8);c[0]=q[0];c[1]=q[1]}
    D.t(c[0],c[1]+fs*.3,o.no,{fs:up?fs*.75:fs,a:'m',b:1,c:up?'#d8432b':'#222'})});
  PR.mods.forEach(o=>{const q=o.c.hob,u=o.m.kind==='gap'&&o.c.hood,R=(x0,z0,w,d,e)=>D.p([[x0,z0],[x0+w,z0],[x0+w,z0+d],[x0,z0+d]].map(v=>toWorld(PR,o.w,o.X,v[0],v[1])),e);if(q){R(q.cx-q.o.w/2,q.gz,q.o.w,q.o.d,{f:q.o.s==='x'?'#e3e6e8':'#5a5d62',s0:'#222',lw:.9});if(q.cw)R(q.cx-q.cw/2,q.z0,q.cw,q.cd,{lw:.8,dash:1,s0:'#d8432b'});hobZones(q.o).forEach(z=>{const c=toWorld(PR,o.w,o.X,q.cx+z[0],q.gz+q.o.d/2+z[1]);D.c(c[0],c[1],z[2],{lw:.7,s0:q.o.s==='x'?'#444':'#d5d9dc'})});if(o.no){const c=toWorld(PR,o.w,o.X,q.cx,q.gz+q.o.d/2);D.c(c[0],c[1],fs*.72,{f:'#fff',s0:'#222',lw:.8});D.t(c[0],c[1]+fs*.33,o.no,{fs:fs*.9,a:'m',b:1})}}if(u)R(u.cx-u.o.w/2,u.z0,u.o.w,u.o.d,{lw:.9,dash:1,s0:'#3d6f8e'})});
  PR.mods.forEach(o=>{const R=(x0,z0,w,d,e)=>D.p([[x0,z0],[x0+w,z0],[x0+w,z0+d],[x0,z0+d]].map(v=>toWorld(PR,o.w,o.X,v[0],v[1])),e),q=o.c.sink,f=o.c.fridge;
    if(q){const x=/[xwe]/.test(q.o.c),L=x?'#444':'#d5d9dc';if(q.o.t!=='und')R(q.x0,q.gz,q.o.w,q.o.d,{f:x?'#e3e6e8':'#5a5d62',s0:'#222',lw:.9});R(q.cx-q.cw/2,q.z0,q.cw,q.cd,{lw:.8,dash:1,s0:'#d8432b'});q.B.forEach(b=>R(q.x0+b.x,q.gz+b.z,b.w,b.d,{f:x?'#f7f8f9':'#3f4246',s0:L,lw:.8}));if(q.tap){const c=toWorld(PR,o.w,o.X,q.tap.x,q.tap.z);D.c(c[0],c[1],18,{f:'#fff',s0:'#222',lw:.8})}if(o.no){const b=q.B.slice().sort((a,b)=>b.w-a.w)[0],c=toWorld(PR,o.w,o.X,q.x0+b.x+b.w/2,q.gz+b.z+b.d/2);D.c(c[0],c[1],fs*.72,{f:'#fff',s0:'#222',lw:.8});D.t(c[0],c[1]+fs*.33,o.no,{fs:fs*.9,a:'m',b:1})}}
    if(f&&f.k!=='u'){const v=o.c.vis.filter(v=>v.ap==='fr');if(v.length){const a=Math.min(...v.map(v=>v.x)),b=Math.max(...v.map(v=>v.x+v.sx)),z0=Math.min(...v.map(v=>v.z)),z1=Math.max(...v.map(v=>v.z+v.sz));R(a,z0,b-a,z1-z0,{f:'#e3e6e8',s0:'#222',lw:.9});const c=toWorld(PR,o.w,o.X,(a+b)/2,(z0+z1)/2);D.t(c[0],c[1]+fs*.33,o.no||'хол.',{fs:fs*.8,a:'m',b:1})}}});
  dimH(D,0,G.LA,-fs*1.6,G.LA,fs);if(W.B)dimV(D,-fs*1.4,0,LB,LB,fs);if(W.C)dimV(D,G.LA+fs*2.4,0,LC,LC,fs);
  return D}
// содержимое секционного шкафа: корпус, значки, цифры
function drawWr(D,o,X,Y,q={}){const c=o.c,C='#8a8f93',T='#b9bcbe',fs=q.fs||30;
  c.parts.filter(p=>p.grp==='body'&&p.mat==='c'&&!/^hk/.test(p.key)&&!(p.fz&&p.key==='slTop')).forEach(p=>slPt(D,p,X,Y,{lw:.7,f:'#e9dfcf',s0:'#444'}));
  c.cells.map(z=>{if(!z.cut||z.bad)return z;if(z.off)return{...z,y1:z.y0};const P=[[z.x0,z.y0],[z.x1,z.y0],[z.x1,z.yr],[z.x0,z.yl]];if(q.sel===z.p)D.p(P.map(a=>[X(a[0]),Y(a[1])]),{f:'#fbd9d0',s0:'#d8432b',lw:2});const hs=z.yl>z.yr,mx=Math.max(z.yl,z.yr)-z.y0,w=z.x1-z.x0;if(q.dims&&z.t!=='x'&&mx>fs*1.6)dimV(D,X(hs?z.x0:z.x1)+(hs?1:-1)*Math.min(w*.12,fs*.5),Y(z.y0+mx),Y(z.y0),r1(mx),Math.min(fs*.7,mx/3.2));return{...z,y1:Math.max(z.y0,z.yi),t:z.t==='s'?'e':z.t,nd:1}}).forEach(z=>{const w=z.x1-z.x0,h=z.y1-z.y0,x=X(z.x0),y=Y(z.y1),n=Math.max(1,+z.q.n||1),t=z.t,S={lw:z.bad?1.4:.8,s0:z.bad?'#d8281a':C};if(w<20||h<20)return;
    if(q.sel===z.p&&!z.cut)D.r(x,y,w,h,{f:'#fbd9d0',s0:'#d8432b',lw:2});
    const hg=(cx,cy,k)=>{D.l(cx-k,cy+k*.55,cx,cy,S);D.l(cx,cy,cx+k,cy+k*.55,S);D.l(cx-k,cy+k*.55,cx+k,cy+k*.55,S);D.l(cx,cy,cx,cy-k*.35,S)};
    if('rRp'.includes(t)){const yr=y+55;if(t==='R')D.c(x+w/2,yr,14,{s0:'#555',lw:1.4});else D.l(x+6,yr,x+w-6,yr,{lw:2.2,s0:'#555'});const k=Math.min(75,w/7),m=t==='R'?1:Math.max(2,Math.min(4,Math.floor(w/190)));for(let i=0;i<m;i++){const cx=x+w*(i+.5)/m;hg(cx,yr+k*.35,k);const H=Math.min(h-110-k*.6,h>1250?1050:640);if(H>60)D.p([[cx-k,yr+k*.9],[cx+k,yr+k*.9],[cx+k*.85,yr+k*.9+H],[cx-k*.85,yr+k*.9+H]],{lw:.5,s0:T})}if(t==='p'){D.l(x+w/2,yr,x+w/2,yr+Math.min(700,h*.6),{lw:1.2,s0:'#555'})}}
    else if(t==='s'){const Q=wrShY(z.q,h,18);for(let i=0;i<=n;i++){const b0=i?Q[i-1]+18:0,b=y+h-b0,k=Math.min(((i<n?Q[i]:h)-b0)*.6,130);for(let j=0;j<3;j++)D.r(x+w*.15,b-k*(j+1)/3,w*.7,k/3*.8,{lw:.45,s0:T})}}
    else if(t==='d'){if(z.c==='x')return;const g=h/n;for(let i=0;i<n;i++){D.r(x+4,y+g*i+3,w-8,g-6,z.bad?{f:'#f9c9c3',s0:'#d8281a',lw:1.6}:{f:'#f8f4ec',s0:'#444',lw:.9});D.l(x+w/2-w*.1,y+g*i+g*.28,x+w/2+w*.1,y+g*i+g*.28,{lw:1.6,s0:'#555'})}}
    else if(t==='b'||t==='o'||t==='O'){const g=h/n;for(let i=0;i<n;i++){const a=y+g*i;if(t==='b'){const k=Math.min(g-50,180);D.r(x+14,a+g-14-k,w-28,k,S);for(let j=1;j<6;j++)D.l(x+14+(w-28)*j/6,a+g-14-k,x+14+(w-28)*j/6,a+g-14,{lw:.4,s0:C});D.l(x+14,a+g-14-k/2,x+w-14,a+g-14-k/2,{lw:.4,s0:C})}else if(t==='o'){D.r(x+4,a+g-12-Math.min(70,g*.45),w-8,Math.min(70,g*.45),{f:'#f8f4ec',s0:'#444',lw:.8})}else{D.l(x+4,a+g-50,x+w-4,a+g-50,{lw:1.3,s0:'#555'});D.l(x+4,a+g-90,x+w-4,a+g-90,{lw:.7,s0:'#555'})}}}
    else if(t==='t'){D.r(x+14,y+50,w-28,16,S);for(let j=0;j<6;j++)D.r(x+30+(w-60)*j/6,y+66,(w-60)/6*.7,Math.min(560,h-90),{lw:.5,s0:T})}
    else if(t==='h'){const yy=y+Math.max(50,Math.min(150,h-60))-0;D.r(x,yy-100,w,100,{f:'#efe7d8',s0:'#444',lw:.7});for(let j=0;j<n;j++){const cx=x+w*(j+.5)/n;D.l(cx,yy-70,cx,yy-20,{lw:2,s0:'#444'});D.c(cx,yy-18,9,{s0:'#444',lw:1.2})}}
    else if(t==='i')D.p([[x+w/2-120,y+h-60],[x+w/2+120,y+h-60],[x+w/2+120,y+260],[x+w/2,y+80],[x+w/2-120,y+260]],S);
    else if(t==='m'){D.r(x+20,y+20,w-40,h-40,{f:'#e3edf0',s0:'#7c8f96',lw:.9});D.l(x+w*.3,y+h*.45,x+w*.6,y+h*.25,{lw:.6,s0:'#9fb3ba'})}
    else if(t==='f')for(let i=1;i<n;i++)D.l(x,y+h*i/n,x+w,y+h*i/n,{lw:.6,s0:T});
    if(z.q.seat)D.r(x+3,y+h-50,w-6,50,{f:'#cfc6ba',s0:'#6b6258',lw:.8});
    if(q.dims&&t!=='x'&&!z.nd&&h>fs*1.6)dimV(D,x+Math.min(w*.93,w-fs*.4),y,y+h,r1(h),Math.min(fs*.7,h/3.2))});
  if(q.cw){const top=c.cells.filter(z=>/^\d+\.0$/.test(z.p));top.forEach(z=>D.t(X((z.x0+z.x1)/2),Y(30),r1(z.x1-z.x0),{fs:Math.min(fs*.75,(z.x1-z.x0)/4),a:'m',b:1}))}}
function wrFronts(D,o,X,Y,q={}){o.c.parts.filter(p=>/^front/.test(p.key)).forEach(p=>{const a=X(p.x),t=Y(p.y+p.sy),w=p.sx,h=p.sy;if(p.bad)D.r(a,t,w,h,{lw:1.8,s0:'#d8281a',f:'#f9c9c3'});if(p.fp){slPt(D,p,X,Y,{lw:q.thin?.7:1,f:q.solid?'#f6f2ea':'none',s0:q.thin?'#b0601f':'#222',dash:q.thin?1:0});if(p.door){const k=p.door.hx?1:0,hx=a+(k?w:0),ox=a+(k?0:w),st={lw:.4,s0:q.thin?'#b0601f':'#999',dash:1},y1=slH(p,k?0:w),ym=Y(p.y+slHY(p)/2);D.l(ox,Y(p.y+y1),hx,ym,st);D.l(ox,Y(p.y),hx,ym,st)}if(q.sz&&h>60)D.t(a+w/2,Y(p.y+slH(p,w/2)*.45),`${r1(w)}×${r1(h)}`,{fs:Math.min(q.sz,w/6),a:'m'});return}D.r(a,t,w,h,{lw:q.thin?.7:1,f:q.solid?'#f6f2ea':'none',s0:q.thin?'#b0601f':'#222',dash:q.thin?1:0});if(p.door&&p.door.hx!==undefined){const hx=p.door.hx?a+w:a,ox=p.door.hx?a:a+w;D.l(ox,t,hx,t+h/2,{lw:.4,s0:q.thin?'#b0601f':'#999',dash:1});D.l(ox,t+h,hx,t+h/2,{lw:.4,s0:q.thin?'#b0601f':'#999',dash:1})}else if(p.door)D.l(a+w/2-w*.12,t+Math.min(30,h*.2),a+w/2+w*.12,t+Math.min(30,h*.2),{lw:1.8,s0:'#555'});if(q.sz&&h>60)D.t(a+w/2,t+h/2,`${r1(w)}×${r1(h)}`,{fs:Math.min(q.sz,w/6),a:'m'})})}
// заготовка целиком: ряд секций для значка и предпросмотра
function drawRow(list,q={}){const D=Dr();let x=0;const H=Math.max(...list.map(o=>o.c.d.H));list.forEach(o=>{const X=v=>x0+v,x0=x,Y=y=>H-y;drawWr(D,o,X,Y,{fs:q.fs});if(q.fr)wrFronts(D,o,X,Y,{thin:1});if(o.c.sln)slBox(D,o,X,Y,{lw:1.2,s0:'#222'});x+=o.c.d.W});if(!list.some(o=>o.c.sln))D.r(0,0,x,H,{lw:1.4,s0:'#222'});
  if(q.sl>1)for(let i=0;i<q.sl;i++)D.r(x*i/q.sl+8,8,x/q.sl-16,H-16,{dash:1,lw:.9,s0:'#b0601f'});if(q.dim){dimH(D,0,x,H+q.fs*2,r1(x),q.fs);dimV(D,-q.fs,0,H,H,q.fs)}return D}
// карточка шкафа: фасад + корпус
function drawMod(o,mini){
  const D=Dr(),d=o.c.d,H=d.H,W=o.wd||d.W,fs=Math.max(20,Math.max(W,H)/(mini?24:15));const Y=y=>H-y;
  if(o.m.wr&&o.c.cells){const lg0=o.c.vis.some(v=>v.k==='leg')?d.legs:0,A=x=>x,ox=W+fs*5,any=o.c.parts.some(p=>/^front/.test(p.key));drawWr(D,o,A,Y,mini?{fs}:{fs,dims:1,cw:1});slBox(D,o,A,Y,{lw:1.3,s0:'#222'});if(mini){wrFronts(D,o,A,Y,{thin:1});return D}
    dimH(D,0,W,H+lg0+fs*2,r1(W),fs*.9);dimV(D,-fs*1.2,H-slHi(o),H,slHi(o),fs*.9);if(lg0)dimV(D,-fs*1.2,H,H+lg0,lg0,fs*.7);if(any){drawWr(D,o,x=>ox+x,Y,{fs});wrFronts(D,o,x=>ox+x,Y,{solid:1,sz:fs*.7});slBox(D,o,x=>ox+x,Y,{lw:1.3,s0:'#222'})}return D}
  const one=(ox,mode)=>{const X=x=>ox+x;
    if(!mini||mode===2)D.r(X(0),0,W,H,{lw:1.2,f:'#fff',s0:'#222'});
    if(mode===1){o.c.parts.filter(p=>p.or!=='B'&&p.grp==='body'&&!/^front|^cp/.test(p.key)||/^bp/.test(p.key)).forEach(p=>D.r(X(p.x),Y(p.y+p.sy),p.sx,p.sy,{lw:.8,f:/^bp/.test(p.key)?'none':'#e9dfcf',s0:'#333',dash:/^bp/.test(p.key)}));
      o.c.vis.filter(v=>v.k==='metal').forEach(v=>D.r(X(v.x),Y(v.y+v.sy),v.sx,v.sy,{lw:.6,f:'#c9ced2',s0:'#666'}));
      o.c.parts.filter(p=>/^w|^in/.test(p.grp)&&p.mat==='d').forEach(p=>D.r(X(p.x),Y(p.y+p.sy),p.sx,p.sy,{lw:.5,s0:'#888'}));
      if(!mini){o.c.vis.filter(v=>v.k==='hang').forEach(v=>{D.r(X(v.x),Y(v.y+v.sy),v.sx,v.sy,{lw:.9,f:'#cfe6e7',s0:'#0f7f86'});const L=v.x<W/2;D.t(X(L?v.x+v.sx+4:v.x-4),Y(v.y+v.sy/2)+fs*.25,v.cam,{fs:fs*.6,a:L?'s':'e',c:'#0f7f86'})});o.c.vis.filter(v=>v.k==='tip').forEach(v=>{D.c(X(v.x+4),Y(v.y+4),fs*.28,{lw:.9,f:'#f1d3e2',s0:'#b0457a'});const L=v.x+4<W/2;if(Math.abs(v.x+4-W/2)<60){if(L)D.t(X(W*.28),Y(v.y+4)+(v.y<d.H/2?-fs*.7:fs*1.2),'TIP-ON',{fs:fs*.52,a:'m',c:'#b0457a'})}else D.t(X(v.x+4+(L?fs*.4:-fs*.4)),Y(v.y+4)+fs*.22,'TIP-ON',{fs:fs*.52,a:L?'s':'e',c:'#b0457a'})})}
      const sh=o.c.parts.filter(p=>/^(sh|fsh|ish)/.test(p.key)).sort((a,b)=>a.y-b.y);let y=d.t;if(!mini&&sh.length&&o.m.cols&&o.m.cols.length===1){sh.concat([{y:H-d.t,sy:0}]).forEach(p=>{if(p.y-y>25){dimV(D,X(W*.55),Y(p.y),Y(y),r1(p.y-y),fs*.7)}y=p.y+p.sy})}}
    else{o.c.vis.filter(v=>v.k==='glass'||v.k==='white').forEach(v=>D.r(X(v.x),Y(v.y+v.sy),v.sx,v.sy,{f:v.k==='glass'?'#dfe3e6':'#eef2f4',s0:'#777',lw:.8}));
      const op=o.m.cols&&o.m.cols.some(c=>c.rows.some(r=>r.t==='open'||r.t==='niche'));if(op)o.c.parts.filter(p=>p.grp==='body'&&p.or!=='B'&&!isFront(p)).forEach(p=>D.r(X(p.x),Y(p.y+p.sy),p.sx,p.sy,{lw:.7,f:'#e9dfcf',s0:'#444'}));
      if(o.m.bar){o.c.parts.forEach(p=>D.r(X(p.x),Y(p.y+p.sy),p.sx,p.sy,{lw:1,f:p.wt?'#d9c4a1':'#f6f2ea',s0:'#222'}));o.c.vis.forEach(v=>D.r(X(v.x),Y(v.y+v.sy),v.sx,v.sy,{lw:.7,f:'#d5d9dc',s0:'#333'}))}
      o.c.parts.filter(p=>(/^front|^cp|^plank/.test(p.key))).forEach(p=>{const sx=p.ry?p.sx*Math.cos(p.ry):p.sx;const a=X(p.x),t=Y(p.y+p.sy);D.r(a,t,sx,p.sy,{lw:1,f:p.gl&&!p.gl.w?'#e2eef1':p.or==='R'?'#e4e0d8':'#f6f2ea',s0:'#222'});if(p.gl&&p.gl.w&&p.or!=='R')D.r(a+p.gl.w*sx/p.sx,t+p.gl.w,sx*(1-2*p.gl.w/p.sx),p.sy-2*p.gl.w,{f:'#e2eef1',s0:'#777',lw:.6});
        if(p.door&&p.door.hx!==undefined){const hx=p.door.hx?a+sx:a,ox2=p.door.hx?a:a+sx;D.l(ox2,t,hx,t+p.sy/2,{lw:.4,s0:'#999'});D.l(ox2,t+p.sy,hx,t+p.sy/2,{lw:.4,s0:'#999'})}
        if(p.door&&p.door.lift){D.l(a,t+p.sy,a+sx/2,t,{lw:.4,s0:'#999'});D.l(a+sx,t+p.sy,a+sx/2,t,{lw:.4,s0:'#999'})}
        if(p.door&&p.door.pull)D.l(a+sx/2-sx*.12,t+Math.min(30,p.sy*.2),a+sx/2+sx*.12,t+Math.min(30,p.sy*.2),{lw:2,s0:'#555'});
        if(!mini&&p.or==='F'&&p.sy>fs)D.t(a+sx/2,t+p.sy/2+fs*.3,`${r1(p.sx)}×${r1(p.sy)}`,{fs:Math.min(fs*.7,sx/6),a:'m'})})}};
  const legs=o.c.vis.filter(v=>v.k==='leg'),lg=legs.length?d.legs:0;
  if(mini||o.m.kind==='cab'){if(o.c.hob){const q=o.c.hob,k=mini?fs*.7:14;D.r(q.cx-q.o.w/2,-k*1.6,q.o.w,k,{f:q.o.s==='x'?'#d5d9dc':'#2a2c30',s0:'#222',lw:.8});if(q.o.t==='gas')[-.25,.25].forEach(z=>D.r(q.cx+z*q.o.w-60,-k*2.4,120,k*.8,{f:'#3a3c3f',s0:'#222',lw:.6}))}if(o.c.hood){const q=o.c.hood,k=mini?fs*1.3:20;D.r(q.cx-q.o.w/2,H,q.o.w,k,{f:q.o.c==='b'?'#4a4c50':'#d5d9dc',s0:'#222',lw:.8})}}
  one(0,2);if(!mini){dimH(D,0,W,H+lg+fs*2,r1(W),fs*.9);dimV(D,-fs*1.2,0,H,r1(H),fs*.9);
    if(o.m.kind==='cab'&&!o.m.dw){const ox=W+fs*4;one(ox,1);[...new Set(legs.map(v=>v.x))].forEach(x=>{D.r(ox+x+22,H,34,lg-10,{f:'#4a4b4d',s0:'#222',lw:.6});D.r(ox+x,H+lg-10,78,10,{f:'#4a4b4d',s0:'#222',lw:.6})});if(lg)dimV(D,ox-fs*.5,H,H+lg,lg,fs*.7);const cs=o.c.parts.filter(p=>/^(side|mid)/.test(p.key)&&p.or==='V').sort((a,b)=>a.x-b.x);if(cs.length>1)for(let i=0;i<cs.length-1;i++){const a=cs[i].x+cs[i].sx,b=cs[i+1].x;if(b>a)dimH(D,ox+a,ox+b,H+lg+fs*2,r1(b-a),fs*.8)}}
    }
  return D}
// дно снизу: разметка ножек
function drawLegs(o){const L=o.c.vis.filter(v=>v.k==='leg');if(!L.length)return null;const D=Dr(),d=o.c.d,b=o.c.parts.find(p=>p.key==='bottom'),x0=b.x,z0=b.z,W=b.sx,Z=b.sz,fs=Math.max(18,Math.max(W,Z)/19);
  D.p(b.poly||[[x0,z0],[x0+W,z0],[x0+W,z0+Z],[x0,z0+Z]],{f:'#f6f2ea',s0:'#222',lw:1.1});const C=L.map(v=>[r1(v.x+39),r1(v.z+39)]);
  C.forEach(c=>{D.c(c[0],c[1],39,{s0:'#222',lw:.9,f:'#dcd8cf'});D.l(c[0]-55,c[1],c[0]+55,c[1],{lw:.4});D.l(c[0],c[1]-55,c[0],c[1]+55,{lw:.4})});
  const uq=a=>[...new Set(a)].sort((p,q)=>p-q);const xs=[x0,...uq(C.map(c=>c[0])),x0+W],zs=[z0,...uq(C.map(c=>c[1])),z0+Z];
  for(let i=0;i<xs.length-1;i++)dimH(D,xs[i],xs[i+1],z0+Z+fs*2,r1(xs[i+1]-xs[i]),fs*.85);for(let i=0;i<zs.length-1;i++)dimV(D,x0-fs*1.1,zs[i],zs[i+1],r1(zs[i+1]-zs[i]),fs*.85);
  if(!b.poly)D.t(x0+W/2,z0+Z-fs*.5,'перед',{fs:fs*.8,a:'m'});D.t(x0+W/2,z0-fs*.5,'стена',{fs:fs*.8,a:'m'});return D}
function drawSheet(n,s,i){const D=Dr(),L=n.dc.L,W=n.dc.W;D.r(0,0,L,W,{f:'#fff',s0:'#222',lw:1.6});
  s.rest.forEach(f=>{D.r(f.x,f.y,f.w,f.h,{f:'#e9ece4',s0:'#8a9680',lw:.7,dash:1});const q=Math.min(44,f.w/9,f.h*.6);if(q>11)D.t(f.x+f.w/2,f.y+f.h/2+q*.35,`остаток ${f.w}×${f.h}`,{fs:q,a:'m',c:'#54604a'})});
  s.put.forEach(p=>{D.r(p.x,p.y,p.w,p.h,{f:'#f3ddc0',s0:'#222',lw:.9});const C=slSheet(p);if(C)D.p(C,{s0:'#222',lw:1.1,f:'none',dash:1});
    // кромка: L вдоль x если не повёрнута
    const q=p.p,sw=!!q.swap,e=q.e,ho=p.rot?!0:!1,lx=(sw?!ho:ho);const i=6;const top=lx?e[2]:e[0],bot=lx?e[3]:e[1],lef=lx?e[0]:e[2],rig=lx?e[1]:e[3];
    const E=(a,b,c,d)=>D.l(a,b,c,d,{lw:3,s0:'#d8432b'});if(top)E(p.x+i,p.y+i,p.x+p.w-i,p.y+i);if(bot)E(p.x+i,p.y+p.h-i,p.x+p.w-i,p.y+p.h-i);if(lef)E(p.x+i,p.y+i,p.x+i,p.y+p.h-i);if(rig)E(p.x+p.w-i,p.y+i,p.x+p.w-i,p.y+p.h-i);
    const t1=q.no,t2=`${r1(p.w)}×${r1(p.h)}`,v=p.h>p.w*1.3,ln=v?p.h:p.w,th=v?p.w:p.h,f=Math.min(46,ln/(t2.length*.62),th*.36);if(f>9){const cx=p.x+p.w/2,cy=p.y+p.h/2;if(v){D.t(cx-f*.15,cy,t1,{fs:f,a:'m',b:1,rot:-90});D.t(cx+f*1.05,cy,t2,{fs:f*.92,a:'m',rot:-90})}else{D.t(cx,cy-f*.12,t1,{fs:f,a:'m',b:1});D.t(cx,cy+f*.95,t2,{fs:f*.92,a:'m'})}const t3=q.nm||'',f3=Math.min(f*.62,ln*.9/(t3.length*.56));if(t3&&f3>9&&th>f*3.4){if(v)D.t(cx+f*1.95,cy,t3,{fs:f3,a:'m',rot:-90,c:'#6a5a44'});else D.t(cx,cy+f*1.8,t3,{fs:f3,a:'m',c:'#6a5a44'})}}else D.t(p.x+p.w/2+(v?8:0),p.y+p.h/2+(v?0:8),`${t1}: ${t2}`,{fs:Math.max(12,Math.min(28,th*.6)),a:'m',rot:v?-90:0})});
  dimH(D,0,L,-30,L,50);dimV(D,-30,0,W,W,50);return D}
// карточка детали с кромкой
function partSVG(p,id){const k=Math.max(p.L,p.B),w=p.L/k*100,h=Math.max(14,p.B/k*100),e=p.e;const E=(i,x1,y1,x2,y2)=>`<line class="ed${e[i]?' on':''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><line class="hit" data-edge="${esc(id)}|${i}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  return `<svg viewBox="-12 -12 124 ${h+24}" class="pt" role="group" aria-label="Кромка: нажмите сторону">${p.fz&&p.or==='V'?`<rect x="0" y="0" width="${w}" height="${h}" style="opacity:.35"/><polygon points="${p.fz.map(q=>[r1(q[1]/p.sy*w),r1(q[0]/p.sz*h)].join()).join(' ')}" fill="#f4f1ea" stroke="#444" stroke-width="1"/>`:p.fp&&(p.or==='F'||p.or==='B')?`<rect x="0" y="0" width="${w}" height="${h}" style="opacity:.35"/><polygon points="${p.fp.map(q=>p.or==='F'?[r1(q[1]/p.sy*w),r1(q[0]/p.sx*h)]:[r1(q[0]/p.sx*w),r1(h-q[1]/p.sy*h)]).map(q=>q.join()).join(' ')}" fill="#f4f1ea" stroke="#444" stroke-width="1"/>`:p.poly&&p.or==='H'&&p.sx>0&&p.sz>0?`<rect x="0" y="0" width="${w}" height="${h}" style="opacity:.35"/><polygon points="${p.poly.map(q=>[r1((q[0]-p.x)/p.sx*w),r1((q[1]-p.z)/p.sz*h)].join()).join(' ')}" fill="#f4f1ea" stroke="#444" stroke-width="1"/>`:`<rect x="0" y="0" width="${w}" height="${h}"/>`}${/[BS]/.test(p.or)?E(0,0,0,w,0)+E(1,0,h,w,h):E(0,0,h,w,h)+E(1,0,0,w,0)}${E(2,0,0,0,h)}${E(3,w,0,w,h)}<text x="${w/2}" y="${h/2+4}">${r1(p.L)}×${r1(p.B)}</text></svg>`}

// ---------- PDF ----------
function pdfDraw(doc,D,x,y,w,h){const b=bounds(D.a),k=Math.min(w/b.w,h/b.h),ox=x+(w-b.w*k)/2-b.x0*k,oy=y+(h-b.h*k)/2-b.y0*k,X=v=>ox+v*k,Y=v=>oy+v*k;
  const st=p=>{doc.setDrawColor(p.s0||'#222222');doc.setLineWidth(Math.max(.05,(p.lw===undefined?1:p.lw)*.17));doc.setLineDashPattern(p.dash?[1.2,1]:[],0);const f=p.f&&p.f!=='none';if(f)doc.setFillColor(p.f);return f?'FD':'S'};
  D.a.forEach(p=>{if(p.k==='r'){const s=st(p);doc.rect(X(p.x),Y(p.y),p.w*k,p.h*k,s)}else if(p.k==='l'){st(p);doc.line(X(p.x1),Y(p.y1),X(p.x2),Y(p.y2))}else if(p.k==='c'){const s=st(p);doc.circle(X(p.x),Y(p.y),p.r*k,s)}
    else if(p.k==='p'){const s=st(p),q=p.pts;doc.lines(q.slice(1).map((a,i)=>[(a[0]-q[i][0])*k,(a[1]-q[i][1])*k]),X(q[0][0]),Y(q[0][1]),[1,1],s,true)}
    else{const pt=p.fs*k/.3528;if(pt<2.2)return;doc.setFont('R',p.b?'bold':'normal');doc.setFontSize(pt);doc.setTextColor(p.c||'#222222');const tw=doc.getTextWidth(p.s),o=p.a==='m'?tw/2:p.a==='e'?tw:0;if(p.rot)doc.text(p.s,X(p.x),Y(p.y)+o,{angle:90});else doc.text(p.s,X(p.x)-o,Y(p.y))}});
  doc.setLineDashPattern([],0);doc.setTextColor('#222222')}
function pdfTable(doc,cols,rows,x,y,opt={}){ // cols:[title,width,align]
  const fs=opt.fs||8,lh=fs*.3528*1.55,bot=opt.bot||198;const head=()=>{doc.setFillColor('#ece7de');doc.rect(x,y,cols.reduce((s,c)=>s+c[1],0),lh+.6,'F');doc.setFont('R','bold');doc.setFontSize(fs);let cx=x;cols.forEach(c=>{doc.text(c[0],c[2]?cx+c[1]-1:cx+1,y+lh*.74,{align:c[2]?'right':'left'});cx+=c[1]});y+=lh+.6;doc.setFont('R','normal')};
  head();rows.forEach(r=>{doc.setFont('R',r.bold?'bold':'normal');doc.setFontSize(fs);const cells=(r.c||r).map((v,i)=>doc.splitTextToSize(String(v),cols[i][1]-2));const n=Math.max(...cells.map(c=>c.length));if(y+lh*n>bot){y=opt.next();head();doc.setFont('R',r.bold?'bold':'normal')}
    let cx=x;cells.forEach((c,i)=>{c.forEach((s,j)=>doc.text(s,cols[i][2]?cx+cols[i][1]-1:cx+1,y+lh*(j+.74),{align:cols[i][2]?'right':'left'}));cx+=cols[i][1]});y+=lh*n;doc.setDrawColor('#d8d3c9');doc.setLineWidth(.1);doc.line(x,y,cx,y)});return y}
const edTxt=p=>{const a=p.e.map((v,i)=>v?edNm(p,i):'').filter(Boolean);return a.length===4?'кругом':a.join(', ')||'нет'};
function makePDF(PR,NS,shots,S){
  const doc=new jspdf.jsPDF({orientation:'landscape',unit:'mm',format:'a4',compress:true});
  [['R','normal'],['B','bold']].forEach(([f,s])=>{doc.addFileToVFS(f+'.ttf',window['FONT_'+f]);doc.addFont(f+'.ttf','R',s)});doc.setFont('R','normal');
  let pg=1;const G=PR.G,T=(s,sub)=>{doc.setFont('R','bold');doc.setFontSize(15);doc.setTextColor('#222222');doc.text(s,12,14);if(sub){doc.setFont('R','normal');doc.setFontSize(9);doc.text(sub,12,19.5)}};
  const foot=()=>{doc.setFont('R','normal');doc.setFontSize(7.5);doc.setTextColor('#666666');doc.text(`${G.name}  ·  размеры в мм`,12,205);doc.text(String(pg),285,205,{align:'right'});doc.setTextColor('#222222')};
  const np=()=>{foot();doc.addPage();pg++};
  const date=new Date().toLocaleDateString('ru-RU');
  const nb=NS.reduce((s,n)=>s+n.sheets.length,0);
  T(G.name,`Проект от ${date}. Шкафов: ${PR.mods.filter(o=>o.no&&o.m.kind==='cab').length}, деталей: ${PR.list.length}, листов: ${nb}`);
  doc.addImage(shots[0],'JPEG',12,24,176,117);doc.addImage(shots[1],'JPEG',192,24,93,57);doc.addImage(shots[2],'JPEG',192,84,93,57);
  const dn=c=>{const d=decor(G,c);return `${d.brand} ${d.code}, ${d.name}`};
  pdfTable(doc,[['Материал',40],['Декор',100],['Толщина',22,1]],[['Корпус',dn(G.mat.c),G.t],['Фасады нижние и пеналы',dn(G.mat.f),G.ft],['Фасады верхние',dn(G.mat.u),G.ft],['Задняя стенка',dn(G.mat.b),G.bt],['Ящики (дно, стенки)',dn(G.mat.d),G.dt]],12,147,{fs:8,next:()=>147});
  pdfTable(doc,[['Общие размеры',60],['мм',20,1]],[['Высота помещения',G.roomH],['Нижние шкафы + ножки',`${PR.h.lowH} + ${PR.h.legs}`],['Расстояние до верхних',PR.h.splash],['Верхние шкафы',PR.h.upH],['Верхний цоколь / до потолка',`${PR.h.topP} / ${PR.h.ceil}`]],192,147,{fs:8,next:()=>147});
  if(shots[3]){np();T('Рисунок');doc.addImage(shots[3],'JPEG',12,22,273,176)}
  if(shots[4]){np();T('Размеры','Ширины вдоль низа и верха, высоты сбоку, общие размеры в овалах');doc.addImage(shots[4],'JPEG',12,22,273,176);np();T('Размеры, вид сверху');doc.addImage(shots[5],'JPEG',12,22,273,176)}
  PR.L.W.forEach(x=>{np();T(`Чертёж, стена ${x.w}`,'Номера в кружках совпадают с номерами шкафов в списке деталей');pdfDraw(doc,drawElev(PR,x.w),12,24,273,172)});
  np();T('План сверху','Сплошная линия: нижние шкафы и пеналы. Красный пунктир: верхние шкафы');pdfDraw(doc,drawPlan(PR),12,24,273,172);
  PR.mods.filter(o=>o.no).forEach(o=>{np();const d=o.c.d;T(`№${o.no}  ${o.m.name}`,`Ширина ${r1(o.wd)}${o.m.corner&&o.m.corner!=='blind'?' / '+(o.m.WB||o.m.W):''}, высота ${slHt(o)}, глубина ${r1(d.dc+(d.front>d.f0?d.ft:0))} (корпус ${d.dc}${d.front>d.f0?` + фронт ${d.ft}`:''}), задняя стенка ${d.bk?d.bt:'нет'}${o.c.hang&&o.c.hang.length?`. Навес ${o.c.hang[0].K.n}`:''}${o.c.tips&&o.c.tips.length?'. Двери на TIP-ON':''}`);
    pdfDraw(doc,drawMod(o),12,26,105,112);
    let y=146;const hw=o.c.hw.map(h=>[h.n+(h.note?`, ${h.note==='м'?'метров':h.note}`:''),h.q]);if(hw.length)pdfTable(doc,[['Фурнитура и техника',88],['Кол-во',17,1]],hw,12,y,{fs:7.5,next:()=>{np();return 24}});
    const ye=pdfTable(doc,[['№',14],['Деталь',62],['Длина L',17,1],['Ширина B',17,1],['Толщ.',11,1],['Кромка',21],['Примечание',22]],o.c.parts.map(p=>[p.no,p.nm,p.L,p.B,p.T,edTxt(p),p.note]),121,26,{fs:7.5,next:()=>{np();T(`№${o.no}, продолжение`);return 24}});
    const lg=drawLegs(o);if(lg){let y=ye+9;if(y>150){np();T(`№${o.no}, ножки`);y=30}doc.setFont('R','bold');doc.setFontSize(9);doc.text('Разметка ножек, вид на дно сверху',121,y);pdfDraw(doc,lg,121,y+3,164,Math.min(80,196-y-3))}
    if(PR.asmI&&PR.asmI[o.no]){np();T(`№${o.no}  ${o.m.name}: детали с номерами`,'Сборочный чертёж. Номера и названия совпадают со списком, раскроем и бирками');doc.addImage(PR.asmI[o.no],'JPEG',12,24,273,178,undefined,'FAST')}});
  PR.wts.filter(p=>p.poly&&!p.cuts.length).forEach(p=>{np();T(`Столешница: ${wtName(p).toLowerCase()}`,`${p.bar||p.fil?'Вид сверху':'Вид сверху. Стена вверху'}. Габарит ${r1(p.sx)}×${r1(p.bar?p.sz:p.B)}×${r1(p.sy)} мм. ${wtTxt(p).join('. ')}`);pdfDraw(doc,drawWt(p),12,26,273,168)});
  PR.gen.filter(g=>g.cuts&&g.cuts.length).forEach(p=>{np();T(`Столешница, стена ${p.w}: вырезы под варочную`,`Вид сверху. Стена вверху, передний край внизу. Столешница ${p.sx}×${p.sz}×${p.sy} мм`);pdfDraw(doc,drawWt(p),12,24,273,p.cuts.length?72:170);p.cuts.forEach((c,i)=>{if(i){np();T(`Столешница, стена ${p.w}: вырез ${i+1}`)}const y=i?24:100;pdfDraw(doc,drawCut(p,i),12,y,150,196-y);doc.setFont('R','bold');doc.setFontSize(10);doc.text(`Вырез ${i+1}: ${apName(c.o)}`,170,y+8);doc.setFont('R','normal');doc.setFontSize(9);let yy=y+15;cutText(c,p).forEach(s=>{const L=doc.splitTextToSize(s,113);doc.text(L,170,yy);yy+=L.length*4.6+2})})});
  const gp=PR.gen.filter(g=>!g.vis);if(gp.length){np();T('Общие элементы','Цоколи, планки у стен, столешницы');pdfTable(doc,[['№',18],['Деталь',110],['Длина L',26,1],['Ширина B',26,1],['Толщ.',18,1],['Кромка',30],['Примечание',45]],gp.map(p=>[p.no,p.name,p.L,p.B,p.T,edTxt(p),p.note]),12,26,{next:()=>{np();return 24}})}
  NS.forEach(n=>n.sheets.forEach((s,i)=>{np();T(`Раскрой: ${n.dc.brand} ${n.code}, ${n.T} мм. Лист ${i+1} из ${n.sheets.length}`,`${n.dc.name}. Лист ${n.dc.L}×${n.dc.W}, использовано ${Math.round(s.use*100)}%, пропил ${G.kerf} мм, обрезка края ${G.trim} мм. Красная линия: кромка`);pdfDraw(doc,drawSheet(n,s,i),12,24,273,174)}));
  np();T('Плиты и остатки');let y=pdfTable(doc,[['Плита',120],['Толщ.',16,1],['Деталей',20,1],['Листов',18,1],['Детали м²',24,1],['Остатки, мм',75]],NS.map(n=>[`${n.dc.brand} ${n.code} ${n.dc.name}`,n.T,n.items.length,n.sheets.length,r1(n.area),n.sheets.map((s,i)=>s.rest.length?`лист ${i+1}: `+s.rest.slice(0,5).map(f=>`${f.w}×${f.h}`).join(', '):'').filter(Boolean).join('; ')||'нет']),12,22,{next:()=>{np();return 24}});
  y=pdfTable(doc,[['Кромка',160],['Метров',25,1]],edgeSum(PR).map(e=>[`${e.dc.brand} ${e.code} ${e.dc.name}, под плиту ${e.T} мм`,e.m]),12,y+6,{next:()=>{np();return 24}});
  np();T('Фурнитура и техника, всё вместе');pdfTable(doc,[['Наименование',170],['Уточнение',70],['Кол-во',22,1]],PR.hw.map(h=>[h.n,h.note==='м'?'метров':h.note,h.q]),12,22,{next:()=>{np();return 24}});
  np();T('Список всех деталей');pdfTable(doc,[['№',18],['Шкаф',16],['Деталь',88],['Длина L',22,1],['Ширина B',22,1],['Толщ.',14,1],['Плита',52],['Кромка',40]],PR.list.map(p=>[p.no,p.mod||'общие',pNm(p)+(p.note?` (${p.note})`:''),p.L,p.B,p.T,p.code,edTxt(p)]),12,22,{fs:7.5,next:()=>{np();return 14}});
  foot();return doc}
function makeCSV(PR){const q=v=>{v=String(v);return /[;"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};return '\ufeff'+[['№','Шкаф','Деталь','Длина L','Ширина B','Толщина','Плита','Кромка L1','Кромка L2','Кромка B1','Кромка B2','Примечание']].concat(PR.list.map(p=>[p.no,p.mod||'общие',pNm(p),p.L,p.B,p.T,p.code,...p.e,p.note])).map(r=>r.map(q).join(';')).join('\r\n')}
function makeDXF(NS){let o='0\nSECTION\n2\nENTITIES\n',oy=0;const ln=(l,a,b,c,d)=>o+=`0\nLINE\n8\n${l}\n10\n${r1(a)}\n20\n${r1(b)}\n11\n${r1(c)}\n21\n${r1(d)}\n`,rc=(l,x,y,w,h)=>{ln(l,x,y,x+w,y);ln(l,x+w,y,x+w,y+h);ln(l,x+w,y+h,x,y+h);ln(l,x,y+h,x,y)},tx=(x,y,h,s)=>o+=`0\nTEXT\n8\nTEXT\n10\n${r1(x)}\n20\n${r1(y)}\n40\n${h}\n1\n${s}\n`;
  NS.forEach(n=>{let ox=0;n.sheets.forEach((s,i)=>{rc('SHEET',ox,oy,n.dc.L,n.dc.W);tx(ox,oy+n.dc.W+30,60,`${n.code} T${n.T} #${i+1}`);s.put.forEach(p=>{const y=oy+n.dc.W-p.y-p.h;rc('CUT',ox+p.x,y,p.w,p.h);const C=slSheet(p);if(C)C.forEach((a,i)=>{const b=C[(i+1)%C.length];if(Math.abs(a[0]-b[0])>.5&&Math.abs(a[1]-b[1])>.5)ln('CUT_ANGLE',ox+a[0],oy+n.dc.W-a[1],ox+b[0],oy+n.dc.W-b[1])});tx(ox+p.x+15,y+15,24,`${p.p.no.replace('Общ','G')} ${r1(p.w)}x${r1(p.h)}`)});ox+=n.dc.L+300});oy+=n.dc.W+400});return o+'0\nENDSEC\n0\nEOF\n'}
