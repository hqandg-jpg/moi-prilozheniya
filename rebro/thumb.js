// РеброКит — картинка узора: рёбра в косой проекции, как на настоящем панно
'use strict';
const THUMB=(cv,f,o={})=>{
  const c=cv.getContext('2d'),W=cv.width,H=cv.height,as=(o.as||1),N=o.n||30,K=o.k||64,pad=W*.03,dx=W*.17,w=W-2*pad-dx,h=H-2*pad;c.clearRect(0,0,W,H);
  const u=Math.min(as,1),Z=[];let a=1/0,b=-1/0;
  for(let i=0;i<N;i++){const z=new Float32Array(K+1);for(let k=0;k<=K;k++){const v=f(((i+.5)/N*2-1)*as/u,(1-k/K*2)/u);z[k]=v;if(v<a)a=v;if(v>b)b=v}Z.push(z)}
  const s=b-a||1,p=w/N,t=p*.56;
  const A=o.face||[126,84,48],B=o.edge||[236,205,158];
  for(let i=N-1;i>=0;i--){const x=pad+i*p,z=Z[i],X=k=>x+dx*(.12+.88*(z[k]-a)/s),Y=k=>pad+k/K*h;
    // щека ребра
    c.beginPath();c.moveTo(x,pad);for(let k=0;k<=K;k++)c.lineTo(X(k),Y(k));c.lineTo(x,pad+h);c.closePath();c.fillStyle=`rgb(${A})`;c.fill();
    // кромка, свет сверху
    for(let k=0;k<K;k++){const sl=(z[k+1]-z[k])/s*K/h*dx,q=Math.max(.42,Math.min(1.12,.82+.5*sl/Math.hypot(1,sl)+.12*((z[k]-a)/s-.5)));c.fillStyle=`rgb(${B.map(v=>Math.min(255,v*q)|0)})`;c.beginPath();c.moveTo(X(k),Y(k));c.lineTo(X(k)+t,Y(k));c.lineTo(X(k+1)+t,Y(k+1)+.6);c.lineTo(X(k+1),Y(k+1)+.6);c.fill()}
  }
};
