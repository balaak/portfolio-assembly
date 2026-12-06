/* Shiny button (site runtime). Pixel-trail hover + success distortion wave + setState().
   Source of truth for experiments: experiments/shiny-button-fx.js + shiny-button-states.js.
   Auto-binds any .shiny-cta.fxc (and .btn-sec.fxc), including ones the router renders later. */
(()=>{
const REDUCE=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* pixel trail (cell 4, radius 46, decay .94) */
function initTrail(b){
  if(REDUCE||b._fx)return;b._fx=1;
  const S=4,R=46,D=.94;
  const cv=document.createElement('canvas');cv.className='fx-cv';cv.setAttribute('aria-hidden','true');b.appendChild(cv);
  const ctx=cv.getContext('2d');let W,H,C,Rw,heat,raf=0;const dpr=Math.min(devicePixelRatio||1,2);
  const size=()=>{W=b.clientWidth;H=b.clientHeight;cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0);C=Math.ceil(W/S);Rw=Math.ceil(H/S);heat=new Float32Array(C*Rw)};
  size();new ResizeObserver(size).observe(b);
  const frame=()=>{ctx.clearRect(0,0,W,H);let live=0;
    for(let i=0;i<heat.length;i++){const h=heat[i];if(h<.03){heat[i]=0;continue}live=1;
      const x=(i%C)*S,y=((i/C)|0)*S;
      ctx.fillStyle=`rgba(239,232,255,${Math.min(1,h*1.1)})`;ctx.fillRect(x+S/2-1,y+S/2-1,2,2);heat[i]=h*D}
    raf=live?requestAnimationFrame(frame):0};
  const move=e=>{if(b.disabled||(b.dataset.state&&b.dataset.state!=='idle'))return;
    const r=b.getBoundingClientRect(),px=e.clientX-r.left-1,py=e.clientY-r.top-1;
    const c0=Math.max(0,((px-R)/S)|0),c1=Math.min(C-1,((px+R)/S)|0),r0=Math.max(0,((py-R)/S)|0),r1=Math.min(Rw-1,((py+R)/S)|0);
    for(let cy=r0;cy<=r1;cy++)for(let cx=c0;cx<=c1;cx++){const d=Math.hypot(cx*S+S/2-px,cy*S+S/2-py);if(d<R){const v=1-d/R,i=cy*C+cx;if(v>heat[i])heat[i]=v}}
    if(!raf)raf=requestAnimationFrame(frame)};
  b.addEventListener('pointermove',move);b.addEventListener('pointerenter',move);
}
const bind=(root=document)=>root.querySelectorAll('.shiny-cta.fxc,.btn-sec.fxc').forEach(initTrail);

/* distortion wave (success) */
const WAVE_PALETTE=['#8455F6','#9E7BFF','#d6c6ff','#7be0a4','#3fc27a'];
const hexRGB=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const easeIO=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
let warpMap;
function ensureWarp(){if(warpMap)return;
  document.body.insertAdjacentHTML('beforeend',`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="st-warp" x="-10%" y="-40%" width="120%" height="180%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.045" numOctaves="1" seed="7" result="n"/><feDisplacementMap id="st-warp-map" in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`);
  warpMap=document.getElementById('st-warp-map')}
function makeWave(b){
  const cv=document.createElement('canvas');cv.className='wave-cv';cv.setAttribute('aria-hidden','true');b.appendChild(cv);
  const gl=cv.getContext('webgl2',{premultipliedAlpha:true,antialias:false});if(!gl)return null;
  const vs=`#version 300 es
  void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.0-1.0,0.0,1.0);}`;
  const fs=`#version 300 es
  precision highp float;
  uniform vec2 uSize;uniform float uDpr,uR,uBand,uTime,uSwell,uA;uniform vec3 uC[5];out vec4 o;
  float wob(float g,float t){return sin(g*5.0+t*6.0)*0.6+sin(g*3.0-t*4.3)*0.4;}
  vec3 pal(float x){float f=fract(x)*5.0;int i=int(floor(f));int j=i+1;if(j>=5)j=0;float k=fract(f);k=k*k*(3.0-2.0*k);return mix(uC[i],uC[j],k);}
  void main(){
    vec2 p=vec2(gl_FragCoord.x,uSize.y*uDpr-gl_FragCoord.y)/uDpr;
    vec2 d=(p-uSize*0.5)*vec2(0.55,1.0);
    float dist=length(d),g=atan(d.y,d.x);
    float env=clamp(uR/40.0,0.0,1.0);
    float front=max(uR+uSwell*env*wob(g,uTime),0.0);
    float x=front-dist;
    float glow=x>0.0?exp(-x/uBand):exp(x/(uBand*0.3));
    glow*=smoothstep(0.0,6.0,uR);
    vec3 col=pal(g/6.28318+uTime*0.08);
    vec3 core=mix(col,vec3(1.0),exp(-abs(x)/(uBand*0.15))*0.55);
    float a=clamp(glow*uA,0.0,1.0);
    o=vec4(core*a,a);
  }`;
  const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(x);return x};
  const prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,vs));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);gl.useProgram(prog);
  const U={};['uSize','uDpr','uR','uBand','uTime','uSwell','uA','uC'].forEach(n=>U[n]=gl.getUniformLocation(prog,n));
  gl.uniform3fv(U.uC,new Float32Array(WAVE_PALETTE.flatMap(hexRGB)));
  gl.bindVertexArray(gl.createVertexArray());gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  let raf=0;
  return{play(){
    const dpr=Math.min(devicePixelRatio||1,2),w=b.clientWidth,h=b.clientHeight;
    cv.width=w*dpr;cv.height=h*dpr;gl.viewport(0,0,cv.width,cv.height);
    gl.uniform2f(U.uSize,w,h);gl.uniform1f(U.uDpr,dpr);gl.uniform1f(U.uBand,9);gl.uniform1f(U.uSwell,5);
    const maxR=Math.hypot(w/2*.55,h/2)+30,DUR=1100,t0=performance.now();
    ensureWarp();b.classList.add('waving','warping');cancelAnimationFrame(raf);
    const frame=now=>{const t=Math.min(1,(now-t0)/DUR);
      gl.uniform1f(U.uR,easeIO(t)*maxR);gl.uniform1f(U.uTime,now/1000);gl.uniform1f(U.uA,t<.7?1:1-(t-.7)/.3);
      gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3);
      warpMap.setAttribute('scale',(11*Math.sin(Math.PI*t)).toFixed(2));
      if(t<1)raf=requestAnimationFrame(frame);
      else{gl.clear(gl.COLOR_BUFFER_BIT);b.classList.remove('waving','warping');warpMap.setAttribute('scale','0')}};
    raf=requestAnimationFrame(frame)}};
}
function setState(b,s){
  b.dataset.state=s;b.setAttribute('aria-busy',s==='loading');
  if(s==='success'&&!REDUCE){if(b._wave===undefined)b._wave=makeWave(b);b._wave&&b._wave.play()}
}
/* several shiny buttons visible → only the first (top-most, DOM order) animates; the rest get .still */
const seen=new Set();
const sync=()=>{
  const vis=[...seen].sort((x,y)=>x.compareDocumentPosition(y)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1);
  document.querySelectorAll('.shiny-cta.still').forEach(b=>{if(!seen.has(b))b.classList.remove('still')});
  vis.forEach((b,i)=>b.classList.toggle('still',i>0));
};
const io='IntersectionObserver'in window?new IntersectionObserver(es=>{
  es.forEach(e=>{e.isIntersecting?seen.add(e.target):seen.delete(e.target)});sync();
}):null;
const watch=(root=document)=>{if(io)root.querySelectorAll('.shiny-cta').forEach(b=>{if(!b._io){b._io=1;io.observe(b)}})};
window.ShinyButton={setState,bind};

bind();watch();
// router-rendered pages land in #app; coalesce bursts of DOM changes into one scan per frame
let scan=0;
new MutationObserver(()=>{if(scan)return;scan=requestAnimationFrame(()=>{scan=0;bind();watch()})})
  .observe(document.getElementById('app')||document.body,{childList:true,subtree:true});
})();
