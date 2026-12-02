{
const $=id=>document.getElementById(id);
const stack=$("stack"),cards=[...stack.querySelectorAll(".card")],dots=$("dots"),N=cards.length;
dots.innerHTML=cards.map(()=>"<i></i>").join("");
const still=matchMedia("(prefers-reduced-motion:reduce)").matches;

/* each card face: the Claude Code Wrapped aurora. One WebGL context renders it; each card copies the frame into its own canvas */
const PAL={blue:["#d5e4ff","#8fb2ff","#1f2f8f"],green:["#d3f0dc","#7fd3a0","#14532d"],rose:["#f8d7e6","#f29ac0","#5b0f3c"],ember:["#ffe9a8","#ffc24a","#e2562b"],violet:["#e6dcff","#b79cff","#3d1f7a"]};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const info=cards.map(c=>({x:c.querySelector("canvas").getContext("2d"),m:+c.dataset.m,p:PAL[c.dataset.p],mx:9,my:9,tx:9,ty:9,burst:-9999,dirty:true}));
const gc=document.createElement("canvas"),gl=gc.getContext("webgl",{antialias:false,alpha:false,preserveDrawingBuffer:true});
let U=null;
if(gl){
  const vs="attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const fs=`precision highp float;
uniform vec2 R;uniform float T,BU,MA;uniform vec2 M;uniform vec3 A1,A2,A3;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
float field(float m,vec2 p){
  vec2 c=m<.5?vec2(0.,.95):vec2(-.85,.35);
  float w=fbm(p*1.4+T*.04)*1.8;
  float arcs=.5+.5*sin(length(p-c)*5.4-T*.35+w);
  float clear=smoothstep(.1,.5,length(p*vec2(1.3,.82)));
  return pow(arcs,.8)*clear*1.2;
}
float G;
vec3 ramp(float f,vec3 a,vec3 b,vec3 c){
  vec3 o=vec3(.984,.953,.933);float v=f+G*.2;
  o=mix(o,a,smoothstep(.12,.45,v));
  o=mix(o,b,smoothstep(.45,.85,v));
  o=mix(o,c,.55*smoothstep(.88,1.2,v));
  return o;}
void main(){
  G=h(floor(gl_FragCoord.xy/max(1.,R.y/700.))+fract(T*7.))-.5;
  vec2 p=gl_FragCoord.xy/R-.5;p.x*=R.x/R.y;
  vec2 dm=p-M;float dd=dot(dm,dm);
  p-=dm*.2*exp(-dd*9.);
  float bd=length(p);float rg=exp(-pow((bd-BU*1.1)*6.,2.))*(1.-BU)*.5;
  vec3 col=ramp(field(MA,p)+.3*exp(-dd*14.)+rg,A1,A2,A3);
  gl_FragColor=vec4(col+G*.018,1.);
}`;
  const mk=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o};
  const pr=gl.createProgram();gl.attachShader(pr,mk(gl.VERTEX_SHADER,vs));gl.attachShader(pr,mk(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);
  if(gl.getProgramParameter(pr,gl.LINK_STATUS)){
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const loc=gl.getAttribLocation(pr,"a");gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
    U={};["R","T","BU","MA","M","A1","A2","A3"].forEach(k=>U[k]=gl.getUniformLocation(pr,k));
  }
}
const fit=()=>{const s=Math.min(devicePixelRatio||1,1.5),w=Math.max(2,stack.clientWidth*s|0),h=Math.max(2,stack.clientHeight*s|0);
  gc.width=w;gc.height=h;if(gl)gl.viewport(0,0,w,h);info.forEach(o=>{o.x.canvas.width=w;o.x.canvas.height=h;o.dirty=true})};
new ResizeObserver(fit).observe(stack);fit();
const paint=(o,now)=>{
  if(!U){o.x.fillStyle=o.p[1];o.x.fillRect(0,0,gc.width,gc.height);return}
  o.mx+=(o.tx-o.mx)*.08;o.my+=(o.ty-o.my)*.08;
  gl.uniform2f(U.R,gc.width,gc.height);gl.uniform1f(U.T,still?12:now/1000+o.m*40);
  gl.uniform1f(U.BU,Math.min(1,(now-o.burst)/1200));gl.uniform1f(U.MA,o.m);gl.uniform2f(U.M,o.mx,o.my);
  o.p.forEach((c,i)=>gl.uniform3fv(U["A"+(i+1)],rgb(c)));
  gl.drawArrays(gl.TRIANGLES,0,3);o.x.drawImage(gc,0,0);
};
let order=cards.map((_,i)=>i);
const loop=now=>{requestAnimationFrame(loop);
  info.forEach((o,i)=>{const p=order.indexOf(i);if(p===0||(o.dirty&&p<=3)){paint(o,now);o.dirty=false}})};
requestAnimationFrame(loop);

/* the stack */
const layout=()=>{
  order.forEach((i,p)=>{const c=cards[i];c.style.setProperty("--p",Math.min(p,3));c.style.zIndex=N-p;c.classList.toggle("top",p===0);c.classList.toggle("gone",p>3);
    c.tabIndex=p===0?0:-1;c.setAttribute("aria-hidden",p!==0);if(p<=3)info[i].dirty=true});
  [...dots.children].forEach((d,k)=>d.classList.toggle("on",k===order[0]));
  info[order[0]].burst=performance.now();
};
const clear=c=>["--dx","--dy","--rot","--tx","--ty"].forEach(k=>c.style.removeProperty(k));
let busy=false;
const send=(vx=1,vy=-.25)=>{
  if(busy)return;busy=true;
  const c=cards[order[0]],m=Math.hypot(vx,vy)||1,d=stack.clientWidth*1.3;
  c.style.setProperty("--dx",(vx/m*d)+"px");c.style.setProperty("--dy",(vy/m*d)+"px");c.style.setProperty("--rot",(vx>0?14:-14)+"deg");
  setTimeout(()=>{order=[...order.slice(1),order[0]];clear(c);layout();busy=false},still?0:260);
};
const back=()=>{
  if(busy)return;busy=true;
  order=[order[N-1],...order.slice(0,N-1)];const c=cards[order[0]];
  c.style.transition="none";c.style.setProperty("--dx",(-stack.clientWidth*1.3)+"px");c.style.setProperty("--rot","-14deg");layout();c.offsetWidth;
  c.style.transition="";clear(c);setTimeout(()=>busy=false,still?0:260);
};
let drag=null;
stack.addEventListener("pointerdown",e=>{const c=e.target.closest(".card.top");if(!c||busy||e.target.closest("a"))return;
  drag={c,x:e.clientX,y:e.clientY,dx:0,dy:0};c.setPointerCapture(e.pointerId);c.classList.add("drag")});
stack.addEventListener("pointermove",e=>{
  const c=cards[order[0]],r=c.getBoundingClientRect(),px=(e.clientX-r.left)/r.width,py=(e.clientY-r.top)/r.height,o=info[order[0]];
  o.tx=(px-.5)*r.width/r.height;o.ty=.5-py;
  if(drag){drag.dx=e.clientX-drag.x;drag.dy=e.clientY-drag.y;c.style.setProperty("--dx",drag.dx+"px");c.style.setProperty("--dy",drag.dy+"px");c.style.setProperty("--rot",drag.dx*.06+"deg")}
  else if(e.pointerType==="mouse"&&!still){c.style.setProperty("--tx",((px-.5)*8).toFixed(2)+"deg");c.style.setProperty("--ty",((.5-py)*8).toFixed(2)+"deg")}
});
const end=()=>{if(!drag)return;const{c,dx,dy}=drag,dist=Math.hypot(dx,dy);drag=null;c.classList.remove("drag");
  if(dist<6||dist>90)send(dist<6?1:dx,dist<6?-.25:dy);else clear(c)};
stack.addEventListener("pointerup",end);stack.addEventListener("pointercancel",end);
stack.addEventListener("pointerleave",()=>{if(drag)return;const c=cards[order[0]],o=info[order[0]];c.style.removeProperty("--tx");c.style.removeProperty("--ty");o.tx=o.ty=9});
addEventListener("keydown",e=>{if(e.key==="ArrowRight"||((e.key===" "||e.key==="Enter")&&e.target.classList?.contains("card")))send();else if(e.key==="ArrowLeft")back();else return;e.preventDefault()});
layout();
}
