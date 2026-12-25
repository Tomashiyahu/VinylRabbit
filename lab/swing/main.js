import*as THREE from'three';
import{GLTFLoader}from'./lib/GLTFLoader.js';
import{clamp,lerp,smooth,makeSong,Swing,Hand,pipe,height,across,pathAt,uOf,V,U as UL}from'./core.js';
const Q=new URLSearchParams(location.search),MANUAL=Q.has('manual'),$=s=>document.querySelector(s),V3=THREE.Vector3,touch=matchMedia('(pointer:coarse)').matches;
const COL={'-1':new THREE.Color(0x1fa9c9),'1':new THREE.Color(0xf0785a)},CSS={'-1':'31,169,201','1':'240,120,90'},FOG=new THREE.Color(0xd3d8db);
const canvas=$('#c'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();scene.background=FOG;const cam=new THREE.PerspectiveCamera(66,1,.3,1400);let W=1,H=1,q0=0;const ov=$('#o'),g2=ov.getContext('2d');let DPR=1;
function size(){W=innerWidth;H=innerHeight;DPR=Math.min(devicePixelRatio||1,2);renderer.setPixelRatio(Math.min(DPR,touch?1.6:2));renderer.setSize(W,H,false);cam.aspect=W/H;q0=smooth(1.15,.6,W/H);ov.width=W*DPR;ov.height=H*DPR}addEventListener('resize',size);size();
// ---------- the ground: a net that is laid again round the rabbit in every picture. Its lines are the beats
const NX=57,NZ=150,DS=3,gp=new Float32Array(NX*NZ*3),gn=new Float32Array(NX*NZ*3),ga=new Float32Array(NX*NZ*3),geo=new THREE.BufferGeometry();
for(const[n,a]of[['position',gp],['normal',gn],['aG',ga]]){const b=new THREE.BufferAttribute(a,3);b.setUsage(THREE.DynamicDrawUsage);geo.setAttribute(n,b)}
{const I=[];for(let i=0;i<NZ-1;i++)for(let j=0;j<NX-1;j++){const a=i*NX+j,b=a+NX;I.push(a,a+1,b,b,a+1,b+1)}geo.setIndex(I)}
const gu={uFog:{value:FOG},uB:{value:0},uP:{value:new V3()},uL:{value:new THREE.Color()},uLk:{value:0},uK:{value:0}};
const ground=new THREE.Mesh(geo,new THREE.ShaderMaterial({uniforms:gu,side:THREE.DoubleSide,vertexShader:`attribute vec3 aG;varying vec3 vG,vN,vP;void main(){vG=aG;vN=normal;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 vG,vN,vP;uniform vec3 uFog,uP,uL;uniform float uB,uLk,uK;
float line(float x,float w){float d=abs(fract(x+.5)-.5),f=fwidth(x);return smoothstep(w+f,w,d)*clamp(w*2.6/f,0.,1.);}
void main(){vec3 n=normalize(vN);float d=length(vP-cameraPosition),l=dot(n,normalize(vec3(-.45,.82,.36)));vec3 c=mix(vec3(.40,.44,.47),vec3(.93,.94,.94),smoothstep(-.35,1.,l));
 float in_=smoothstep(1.02,.98,vG.z);c*=mix(.90,1.,in_);float beat=line(vG.x,.022),bar=line(vG.x*.25,.012),q=line(vG.x*4.,.03),al=line(vG.y/3.92,.014);float now=exp(-abs(vG.x-uB)*.8);
 c=mix(c,vec3(.36,.40,.43),in_*(beat*.55+bar*.55)*(.75+.6*now));c=mix(c,vec3(.50,.54,.57),in_*(q*.22+al*.26));
 float r=length((vP-uP)*vec3(1.,1.2,.62));c*=1.-.52*smoothstep(1.9,.25,r)*uK;c=mix(c,uL,.50*uLk*exp(-r*r*.012));
 float f=1.-exp(-pow(d/250.,1.7));gl_FragColor=vec4(mix(c,uFog,clamp(f,0.,1.)),1.);
 #include <colorspace_fragment>
}`}));ground.frustumCulled=false;geo.boundingSphere=new THREE.Sphere(new V3(),1e4);scene.add(ground);
scene.add(new THREE.HemisphereLight(0xffffff,0x8d979d,2.1));{const s=new THREE.DirectionalLight(0xffffff,1.7);s.position.set(-5,9,4);scene.add(s)}scene.fog=new THREE.Fog(FOG,70,420);
const dyn=(n,k)=>{const a=new THREE.BufferAttribute(new Float32Array(n*k),k);a.setUsage(THREE.DynamicDrawUsage);return a};
function strip(n,add){const g=new THREE.BufferGeometry(),p=dyn(n*2,3),c=dyn(n*2,4),e=dyn(n*2,1),I=[];for(let i=0;i<n-1;i++){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}g.setIndex(I);g.setAttribute('position',p);g.setAttribute('aC',c);g.setAttribute('aE',e);for(let i=0;i<n;i++){e.array[i*2]=-1;e.array[i*2+1]=1}
  g.boundingSphere=new THREE.Sphere(new V3(),1e4);const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uS:{value:add?1:0}},vertexShader:`attribute vec4 aC;attribute float aE;varying vec4 vC;varying float vE;void main(){vC=aC;vE=aE;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec4 vC;varying float vE;uniform float uS;void main(){float e=abs(vE),a=mix(smoothstep(1.,.78,e),pow(1.-e,1.3),uS);vec3 c=mix(vC.rgb,vec3(1.),uS*smoothstep(.55,.0,e)*.85);gl_FragColor=vec4(c,vC.a*a);
  #include <colorspace_fragment>
}`}));m.frustumCulled=false;scene.add(m);return{m,p,c,n}}
const guide=strip(150,false),trail=strip(90,true);guide.m.renderOrder=2;trail.m.renderOrder=5;
// ---------- lights, posts on the beat, and things to be small beside
const NL=26,orb=new THREE.InstancedMesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshBasicMaterial({fog:false}),NL),halo=new THREE.InstancedMesh(new THREE.RingGeometry(.86,1,48),new THREE.MeshBasicMaterial({transparent:true,opacity:.75,side:THREE.DoubleSide,fog:false,depthWrite:false}),NL);
const NP=56,post=new THREE.InstancedMesh(new THREE.BoxGeometry(.5,1,.5).translate(0,.5,0),new THREE.MeshLambertMaterial({color:0xffffff}),NP);const NM=90,mass=new THREE.InstancedMesh(new THREE.CylinderGeometry(.42,1,1,7).translate(0,.5,0),new THREE.MeshLambertMaterial({color:0xb4bcc1,flatShading:true}),NM);
for(const m of[orb,halo,post,mass]){m.frustumCulled=false;scene.add(m)}orb.renderOrder=3;halo.renderOrder=4;for(let i=0;i<NL;i++){orb.setColorAt(i,FOG);halo.setColorAt(i,FOG)}
const gate=new THREE.Mesh(new THREE.TorusGeometry(1,.022,8,72),new THREE.MeshBasicMaterial({color:0x23292e,transparent:true,fog:false}));scene.add(gate);
const NS=220,sp=dyn(NS,3),sc=dyn(NS,4),sg=new THREE.BufferGeometry();sg.setAttribute('position',sp);sg.setAttribute('aC',sc);sg.boundingSphere=new THREE.Sphere(new V3(),1e4);const sparks=new THREE.Points(sg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uH:{value:800}},vertexShader:`attribute vec4 aC;varying vec4 vC;uniform float uH;void main(){vC=aC;vec4 p=viewMatrix*vec4(position,1.);gl_PointSize=aC.a>0.?uH*.30/-p.z:0.;gl_Position=projectionMatrix*p;}`,fragmentShader:`varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC.rgb,vC.a*smoothstep(1.,.5,d));
#include <colorspace_fragment>
}`}));sparks.frustumCulled=false;sparks.renderOrder=6;scene.add(sparks);const SP=[...Array(NS)].map(()=>({p:new V3(),v:new V3(),a:0,l:1,c:COL[1]}));let si=0;
const spark=(p,v,l,c)=>{const s=SP[si++%NS];s.p.copy(p);s.v.copy(v);s.a=1;s.l=l;s.c=c};
// ---------- the rabbit, in plain white
const rab={};async function loadRabbit(){const r=await(await fetch('./assets/rabbit.json')).json(),pad=(u,v)=>{const n=(4-u.length%4)%4,o=new Uint8Array(u.length+n).fill(v);o.set(u);return o},js=pad(new TextEncoder().encode(JSON.stringify(r.gltf)),32),s=atob(r.bin);let bin=new Uint8Array(s.length);for(let i=0;i<s.length;i++)bin[i]=s.charCodeAt(i);bin=pad(bin,0);
  const buf=new ArrayBuffer(28+js.length+bin.length),dv=new DataView(buf),u8=new Uint8Array(buf);dv.setUint32(0,0x46546C67,true);dv.setUint32(4,2,true);dv.setUint32(8,buf.byteLength,true);dv.setUint32(12,js.length,true);dv.setUint32(16,0x4E4F534A,true);u8.set(js,20);const o=20+js.length;dv.setUint32(o,bin.length,true);dv.setUint32(o+4,0x004E4942,true);u8.set(bin,o+8);
  const g=await new Promise((a,b)=>new GLTFLoader().parse(buf,'',a,b));g.scene.traverse(m=>{if(m.isSkinnedMesh){m.frustumCulled=false;m.renderOrder=7;m.material=rab.mat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.75,emissive:0x000000,fog:false})}});rab.root=new THREE.Group();rab.root.matrixAutoUpdate=false;rab.root.add(g.scene);scene.add(rab.root);rab.mx=new THREE.AnimationMixer(g.scene);rab.act={};rab.w={};for(const a of g.animations){const k=rab.mx.clipAction(a);k.play();k.setEffectiveWeight(0);rab.act[a.name]={k,d:a.duration};rab.w[a.name]=0}}
// ---------- the song
const buffers={};let ctx=null,src=[],tStart=0,S,sw,hand=null,mode='title',T=0,K=1,sm=null;
const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext,dec=(c,ab)=>new Promise((a,b)=>{const p=c.decodeAudioData(ab,a,b);p?.catch?.(b)});
let meta,trim=0;async function loadSong(){meta=await(await fetch('./assets/first-light.json')).json();S=makeSong(meta);sw=new Swing(S);if(MANUAL)return;await Promise.all(['bed','drums-lead','shine'].map(async n=>{const ab=await(await fetch('./assets/first-light-'+n+'.mp3')).arrayBuffer();try{buffers[n]=await dec(new OAC(2,1,44100),ab.slice(0))}catch(e){buffers[n]=ab}}))}
// some browsers leave a little silence at the head of the file
const firstSound=b=>{const d=b.getChannelData(0);let i=0;while(i<d.length&&Math.abs(d[i])<.004)i++;return i/b.sampleRate};
async function audio(from){if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'})}await ctx.resume();for(const n in buffers)if(buffers[n]instanceof ArrayBuffer)buffers[n]=await dec(ctx,buffers[n].slice(0));trim=firstSound(buffers.bed)-(meta.head??0);if(Math.abs(trim)>.12)trim=0;
  for(const s of src)try{s.stop()}catch(e){}src=[];const at=ctx.currentTime+.12;for(const[n,g]of[['bed',1],['drums-lead',1],['shine',.55]]){const s=ctx.createBufferSource(),v=ctx.createGain();s.buffer=buffers[n];v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(g*.85,at+.35);s.connect(v).connect(ctx.destination);s.start(at,from+trim);src.push(s);s.v=v}tStart=at-from}
const lat=()=>clamp(ctx.outputLatency||ctx.baseLatency||0,0,.25);
function songNow(){const a=ctx.currentTime-tStart-lat(),p=performance.now()/1000;if(!sm||Math.abs(sm.t+(p-sm.p)-a)>.06)sm={t:a,p};else{sm={t:sm.t+(p-sm.p),p};sm.t+=(a-sm.t)*.06}return sm.t}
// ---------- two sides, and that is all. The moment that counts is when the finger came down, not when the picture was drawn
const down=new Map();const when=e=>MANUAL||!sm?T:sm.t+clamp(e.timeStamp/1000-sm.p,-.1,.1);
const press=(id,d,e)=>{if(mode!=='run')return;down.set(id,d);if(ctx?.state==='suspended')return;sw.press(d,when(e));padL[d]=1},let_=id=>{const d=down.get(id);if(d===undefined)return;down.delete(id);if(![...down.values()].includes(d))sw.release(d)};
canvas.addEventListener('pointerdown',e=>{e.preventDefault();try{canvas.setPointerCapture(e.pointerId)}catch(_){}press(e.pointerId,e.clientX<W/2?-1:1,e)});
// a finger may also slide over to the other side without being lifted: that leans, but it is no push
canvas.addEventListener('pointermove',e=>{const d=down.get(e.pointerId);if(!d||mode!=='run')return;const n=e.clientX<W/2-W*.06?-1:e.clientX>W/2+W*.06?1:d;if(n!==d){let_(e.pointerId);down.set(e.pointerId,n);sw.held[n<0?'L':'R']=true;sw.held.last=n}});
for(const n of['pointerup','pointercancel'])canvas.addEventListener(n,e=>let_(e.pointerId));canvas.addEventListener('contextmenu',e=>e.preventDefault());
const KEY={ArrowLeft:-1,KeyA:-1,KeyF:-1,ArrowRight:1,KeyD:1,KeyJ:1};addEventListener('keydown',e=>{if(e.code in KEY){e.preventDefault();if(!e.repeat)press(e.code,KEY[e.code],e)}else if(e.code==='Escape')mode==='run'?stop():mode==='stop'&&go();else if((e.code==='Space'||e.code==='Enter')&&mode==='run')e.preventDefault()});addEventListener('keyup',e=>let_(e.code));
addEventListener('blur',()=>{for(const k of[...down.keys()])let_(k)});document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='run')stop()});
// ---------- state of the page
const card=n=>{for(const c of document.querySelectorAll('.card'))c.classList.toggle('on',c.id===n);document.body.classList.toggle('run',!n)};
let wake=null;async function begin(){mode='busy';try{if(!MANUAL)await audio(S.start)}catch(e){mode='title';$('#play').textContent='השמע לא נטען. לנסות שוב';return}sw.reset();hist.length=0;cs={};sm=null;T=S.start;K=1;mode='run';card(null);big('');try{wake=await navigator.wakeLock?.request('screen')}catch(e){}}
function stop(){if(mode!=='run')return;mode='stop';ctx?.suspend();for(const k of[...down.keys()])let_(k);card('stop')}async function go(){await ctx?.resume();sm=null;mode='run';card(null)}
function finish(){mode='end';big('');bigT=0;for(const s of src){s.v.gain.setTargetAtTime(0,ctx.currentTime,.5);s.stop(ctx.currentTime+2.5)}wake?.release?.();const N=S.N,q=[1,.8,.5].map(k=>N.filter(n=>n.st===1&&n.q===k).length),miss=N.filter(n=>n.st!==1).length,f=[...sw.fl].sort((a,b)=>b.d-a.d)[0],h=sw.hits.reduce((a,b)=>a+b,0)/(sw.hits.length||1);
  $('#eh').textContent=f?`התעופה הארוכה: ${Math.round(f.d)} מטר`:'נגמר השיר';$('#ep').textContent=`פגעת ב־${N.length-miss} מתוך ${N.length} צלילים. הרצף הארוך: ${sw.best}.`;
  $('#et').innerHTML=[['בדיוק',q[0]],['כמעט',q[1]],['רחוק',q[2]],['פוספסו',miss]].map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');card('end')}
$('#how').textContent=touch?'שני אגודלים: צד שמאל של המסך וצד ימין.':'שני מקשים: חץ שמאלה וחץ ימינה.';$('#play').onclick=begin;$('#again').onclick=begin;$('#resume').onclick=go;$('#pause').onclick=stop;
let bigT=0;const big=(a,b='')=>{const e=$('#big');if(!a){e.classList.remove('on');return}e.innerHTML='';e.append(a);if(b){const s=document.createElement('small');s.textContent=b;e.append(s)}e.classList.add('on');bigT=1.5};
const words=[...Array(4)].map(()=>{const e=document.createElement('div');e.className='word';document.body.append(e);return{e,a:9}});let wi=0;const word=(t,c)=>{const w=words[wi++%4];w.e.textContent=t;w.e.style.color=c;w.a=0;w.x=null};
// ---------- one picture
const padL={'-1':0,'1':0},hist=[];let cs={};const gl=(k,v,w,dt)=>cs[k]=cs[k]===undefined?v:cs[k]+(v-cs[k])*(1-Math.exp(-dt*w));
const m4=new THREE.Matrix4(),qt=new THREE.Quaternion(),a1=new V3(),a2=new V3(),a3=new V3(),P=new V3(),oo={};
const zOf=t=>-(t-T)*V*K;const at=(t,u,lift,o)=>{across(u,pipe(S,t),oo);return o.set(oo.x+oo.nx*lift,height(S,t)+oo.y+oo.ny*lift,zOf(t))};
const hash=i=>{const s=Math.sin(i*127.1+11.7)*43758.5;return s-Math.floor(s)};
function layGround(){const vk=V*K,dt=DS/vk*1,st=DS/V,i0=Math.floor((T-26/vk)/st);for(let i=0;i<NZ;i++){const t=(i0+i)*st,k=pipe(S,t),h=height(S,t),z=zOf(t),b=(t-S.t0)/S.B;for(let j=0;j<NX;j++){const p=j/(NX-1)*2-1,a=Math.abs(p),n=(i*NX+j)*3;const lim=UL,ins=a<=.72,u=Math.sign(p)*(ins?a/.72*lim:lim);across(u,k,oo);let x=oo.x,y=oo.y;if(!ins){const e=(a-.72)/.28,s=Math.sign(p);x+=s*(1.4*Math.min(1,e*8)+e*e*90);y+=.5*Math.sin(Math.min(1,e*8)*Math.PI/2)-e*e*70}gp[n]=x;gp[n+1]=h+y;gp[n+2]=z;ga[n]=b;ga[n+1]=u;ga[n+2]=ins?a/.72:1+(a-.72)*4}}
  for(let i=0;i<NZ;i++)for(let j=0;j<NX;j++){const n=(i*NX+j)*3,l=(i*NX+Math.max(0,j-1))*3,r=(i*NX+Math.min(NX-1,j+1))*3,f=(Math.min(NZ-1,i+1)*NX+j)*3,b=(Math.max(0,i-1)*NX+j)*3;const ax=gp[r]-gp[l],ay=gp[r+1]-gp[l+1],az=0,bx=gp[f]-gp[b],by=gp[f+1]-gp[b+1],bz=gp[f+2]-gp[b+2];let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;const L=Math.hypot(x,y,z)||1;gn[n]=x/L;gn[n+1]=y/L;gn[n+2]=z/L}
  for(const n of['position','normal','aG'])geo.attributes[n].needsUpdate=true}
function frame(dt){
  // ---- time
  if(mode==='run'){if(!MANUAL){const n=songNow();dt=clamp(n-T,0,.1);T=n}else T+=dt;hand?.step(T);sw.update(T,dt);if(T>S.end+.35)finish()}
  else if(mode==='title'){T+=dt*.55;const p=S.P[0],a=p.A,b=p.L-.4;if(T<a||T>b)T=a;sw.t=T;sw.u=pathAt(S,T)||0;const k=pipe(S,T);across(sw.u,k,sw.o);sw.x=sw.o.x;sw.nx=sw.o.nx;sw.ny=sw.o.ny;sw.y=height(S,T)+sw.o.y;sw.v=((pathAt(S,T+.02)||0)-sw.u)/.02;sw.air=false;sw.k=k;sw.landT=9}
  else if(mode==='end'){dt=Math.min(dt,.05);T+=dt*.25}
  if(mode==='stop'||mode==='busy')dt=0;const s=sw,calm=mode!=='run';
  // how fast the world goes by is what has been gathered
  K=gl('K',s.air?lerp(1.05,1.42,s.P0||0):lerp(.86,1.22,s.P),s.air?5:2,dt);const vk=V*K;
  for(const e of s.ev){if(e.type==='hit'){const n=e.n,c=COL[n.dir];P.set(s.x+s.nx*1.2,s.y+s.ny*1.2,0);const m=n.q===1?26:n.q===.8?15:7;for(let i=0;i<m;i++){const a=Math.random()*6.28,r=6+Math.random()*16*n.q;spark(P,a1.set(Math.cos(a)*r*.7-n.dir*s.ny*10,Math.sin(a)*r*.7+n.dir*s.nx*10+4,Math.random()*22),.3+.35*Math.random(),c)}cs.hit=n.q;cs.kick=(cs.kick||0)+.55*n.q;cs.push=(cs.push||0)+n.dir*.9*n.q;gu.uL.value.copy(c);cs.lk=n.q;const u=-n.e;word(n.q===1?'בדיוק':n.e<0?'מוקדם':'מאוחר',n.q===1?'#23292e':'#6b757c');if(touch)navigator.vibrate?.(n.q===1?16:8)}
    else if(e.type==='miss')cs.dim=1;else if(e.type==='fly'){cs.kick=(cs.kick||0)+.6+1.7*e.P;big('')}
    else if(e.type==='land'){cs.dip=(cs.dip||0)+1.5*e.k;const f=s.fl[s.fl.length-1];if(f)big(Math.round(f.d)+' מטר באוויר',f.P>.93?'משפט מושלם':'');P.set(s.x,s.y,0);for(let i=0;i<18*e.k;i++){const a=Math.random()*6.28;spark(P,a1.set(Math.cos(a)*14,5+Math.random()*7,Math.sin(a)*9),.45,FOG)}}}s.ev.length=0;
  layGround();gu.uB.value=(T-S.t0)/S.B;
  // ---- the rabbit
  across(s.air?clamp(s.gx||0,-UL,UL):s.u,s.k,oo);const gy=height(S,T)+(s.air?oo.y:0),hAir=s.air?s.y-gy:0;gu.uP.value.set(s.air?s.x:s.x,s.air?gy:s.y,0);gu.uK.value=1/(1+hAir*.05);gu.uLk.value=cs.lk=(cs.lk||0)*Math.exp(-dt*5);
  const N=a1.set(s.nx,s.ny,0).normalize().clone(),side=a2.set(N.y,-N.x,0).clone(),slope=s.air?s.vy:(height(S,T+.02)-height(S,T-.02))/.04,F=new V3(0,s.air?slope*.8:slope,-vk).addScaledVector(side,(s.air?s.vx:s.v)*.9).normalize();const Rr=new V3().crossVectors(F,N).normalize(),Up=new V3().crossVectors(Rr,F);
  // it leans into the swing
  const bank=gl('bank',clamp((s.air?s.vx*.03:s.lean*.42+s.v*.006),-.8,.8),10,dt);Up.applyAxisAngle(F,bank);Rr.crossVectors(F,Up);
  if(rab.root){const w=rab.w,liq=s.liq,air=s.air,land=!air&&s.landT<.24&&s.landK>.3;const want={Jump:air&&s.airT<.3?1:0,Glide:air&&s.airT>=.3?1:0,Land:land?1:0},r=1-want.Jump-want.Glide-want.Land,tn=clamp(s.v/26,-1,1);want.TurnL=r*Math.max(0,-tn);want.TurnR=r*Math.max(0,tn);want.Sprint=r*(1-Math.abs(tn));let sum=0;for(const n in w){w[n]+=((want[n]||0)-w[n])*(1-Math.exp(-dt*16));sum+=w[n]}rab.ph=(rab.ph||0)+dt*(2.7+.9*K);for(const n in w){const a=rab.act[n];a.k.setEffectiveWeight(w[n]/(sum||1));a.k.time=(n==='Jump'?clamp(s.airT/.4,0,.99):n==='Land'?clamp(s.landT/.26,0,.99):n==='Glide'?T*.9%1:rab.ph%1)*a.d*.999}rab.mx.update(0);
    // poured out: longer the way it goes, thinner across
    const st=1+1.05*liq*(air?.3:1),sq=1/Math.sqrt(st),Z=7.4;m4.makeBasis(a1.copy(F).negate(),a2.copy(Up),a3.copy(Rr).negate());m4.scale(a1.set(Z*st,Z*sq,Z*sq));P.set(s.x,s.y,0).addScaledVector(Up,1.10*sq);m4.setPosition(P);rab.root.matrix.copy(m4);rab.root.matrixWorldNeedsUpdate=true;const c=COL[s.adir||1];rab.mat.emissive.copy(c).multiplyScalar(liq*.75)}
  // ---- what it leaves behind
  if(dt>0)hist.unshift({t:T,x:s.x+N.x*1.05,y:s.y+N.y*1.05,nx:N.x,ny:N.y,a:clamp(s.air?.25+.6*(s.P0||0)*Math.exp(-s.airT*.5):s.liq*1.2-.08,0,1),c:COL[s.adir||1]});while(hist.length>90||hist.length&&T-hist[hist.length-1].t>1.1)hist.pop();
  {const n=hist.length;for(let i=0;i<trail.n;i++){const h=hist[Math.min(i,n-1)];if(!h)break;const w=(.95*Math.pow(1-i/Math.max(2,n),.6)),z=-(h.t-T)*vk;for(let e=0;e<2;e++){const j=(i*2+e),q=e?1:-1;trail.p.array.set([h.x+h.ny*w*q,h.y-h.nx*w*q,z],j*3);trail.c.array.set([h.c.r,h.c.g,h.c.b,i<n?h.a*(1-i/n)*.95:0],j*4)}}trail.p.needsUpdate=trail.c.needsUpdate=true;trail.m.visible=n>2}
  // ---- the line to swing along, in the colour of the side to lean to
  {const ah=3.0,n=guide.n;let ni=0;for(let i=0;i<n;i++){const t=T+.05+ah*i/(n-1),u=pathAt(S,t);while(ni<S.N.length-1&&S.N[ni+1].t<=t)ni++;const c=COL[S.N[ni].dir];let a=u===null?0:.85*smooth(ah,ah-.8,t-T)*smooth(.05,.22,t-T);const ph=S.P.find(p=>t>=p.A&&t<=p.L);if(!ph)a=0;for(let e=0;e<2;e++){at(t,(u||0)+(e?.36:-.36),.14,a1);guide.p.array.set([a1.x,a1.y,a1.z],(i*2+e)*3);guide.c.array.set([c.r,c.g,c.b,a],(i*2+e)*4)}}guide.p.needsUpdate=guide.c.needsUpdate=true}
  {let j=0;for(let i=Math.max(0,s.ni-3);i<S.N.length&&j<NL;i++){const n=S.N[i],w=n.t-T;if(w>3.2)break;if(w<-.6||n.jump)continue;const c=COL[n.dir];let r=.88,al=smooth(3.2,2.6,w);at(n.t,n.u,1.35,a1);if(n.st===1){n.mu=Math.min(1,(n.mu||0)+dt*7);a1.lerp(a2.set(s.x+N.x*1.2,s.y+N.y*1.2,0),Math.min(1,n.mu*1.4));r*=(1-n.mu)*1.25;if(n.mu>=1)continue}else if(n.st===-1)r*=.55;const beat=1+.10*Math.exp(-(((T-S.t0)/S.B%1+1)%1)*5);r*=al*beat;m4.compose(a1,qt.identity(),a2.set(r,r,r));orb.setMatrixAt(j,m4);orb.setColorAt(j,n.st===-1?new THREE.Color(0x8f999f):c);const g=n.st===0?1.45+3.2*clamp(w/1.0,0,1):0;m4.compose(a1,cam.quaternion,a2.setScalar(w<1.0?g*al:0));halo.setMatrixAt(j,m4);halo.setColorAt(j,c);j++}
    m4.makeScale(0,0,0);for(let i=j;i<NL;i++){orb.setMatrixAt(i,m4);halo.setMatrixAt(i,m4)}orb.instanceMatrix.needsUpdate=halo.instanceMatrix.needsUpdate=true;orb.instanceColor.needsUpdate=halo.instanceColor.needsUpdate=true}
  {const p=S.P.find(p=>p.L>T-.05);gate.visible=!!p&&p.L-T<3.4;if(gate.visible){at(p.L,0,0,a1);const n=p.ns[p.ns.length-1];gate.position.set(a1.x,a1.y+13,a1.z);gate.scale.setScalar(17.5);gate.material.color.copy(COL[n.dir]);gate.material.opacity=smooth(3.4,2.4,p.L-T)*.95}}
  // posts on the rim, one for every beat
  {const b0=Math.floor((T-.6-S.t0)/S.B);for(let i=0;i<NP/2;i++){const b=b0+i,t=S.t0+b*S.B,k=pipe(S,t),z=zOf(t),pu=b%4===0?1.7:1,on=Math.exp(-Math.abs(T-t)*7)*(T>=t?1:0);for(const e of[-1,1]){across(e*(UL),k,oo);const h=(b%4===0?5:2.4)*(1+.6*on);m4.makeScale(pu,h,pu);m4.setPosition(oo.x+e*1.6,height(S,t)+oo.y,z);post.setMatrixAt(i*2+(e>0?1:0),m4)}}post.instanceMatrix.needsUpdate=true}
  {const st=.42,i0=Math.floor((T-1)/st);for(let i=0;i<NM/2;i++){const n=i0+i,t=n*st;for(const e of[0,1]){const h1=hash(n*2+e),h2=hash(n*3+e*7+.5),r=9+h2*h2*34,h=40+h1*h1*150,x=(e?1:-1)*(62+h2*150+r);m4.makeScale(r,h,r);m4.setPosition(x,height(S,t)-46,zOf(t));mass.setMatrixAt(i*2+e,m4)}}mass.instanceMatrix.needsUpdate=true}
  for(let i=0;i<NS;i++){const k=SP[i];if(k.a>0){k.a-=dt/k.l;k.v.y-=20*dt;k.p.addScaledVector(k.v,dt);k.p.z+=vk*dt*.55}sp.array.set([k.p.x,k.p.y,k.p.z],i*3);sc.array.set([k.c.r,k.c.g,k.c.b,Math.max(0,k.a)],i*4)}sp.needsUpdate=sc.needsUpdate=true;sparks.material.uniforms.uH.value=H*renderer.getPixelRatio();
  // ---- the camera: a friend on a rope. It swings after the rabbit, not with it
  cs.kick=(cs.kick||0)*Math.exp(-dt*4.2);cs.dip=(cs.dip||0)*Math.exp(-dt*6);cs.push=(cs.push||0)*Math.exp(-dt*5);
  const A=s.air?1:0,fx=gl('cx',s.x*lerp(.66,.86,q0),s.air?4:5.5,dt),ry=height(S,T-.22),fy=gl('cy',(s.y-ry)*lerp(.62,.86,A),s.air?4.5:6,dt)+ry,an=gl('an',s.nx*.62,5,dt),far=gl('far',lerp(11.5,13.5,q0)+A*5*(s.P0||0)+(1-s.k)*1.5,2.5,dt)+cs.kick*1.7,up=gl('up',lerp(4.6,6.2,q0)+A*2.2,3,dt)-cs.dip;
  const U3=new V3(Math.sin(an),Math.cos(an),0);cam.position.set(fx+U3.x*up*.8,fy+U3.y*up+.4,far);{const tc=T-far/vk,k=pipe(S,tc);let g=-1e9;for(const w of[tc,tc+2.5/vk,tc-2.5/vk]){across(uOf(cam.position.x,k),k,oo);g=Math.max(g,height(S,w)+oo.y)}const lift=Math.max(0,g+2.2-cam.position.y);cam.position.y+=Math.max(lift,gl('lift',lift,6,dt))}const ta=T+24/vk,gy2=height(S,ta);a1.set(gl('lx',s.x*.62+(s.air?s.vx*.5:s.v*.10),5,dt),gl('ly',lerp(gy2+2.2+(s.y-height(S,T))*.42,s.y-9,A*.72)-ry,5,dt)+ry,-24);
  cam.up.copy(U3).lerp(a2.set(0,1,0),.42).normalize();cam.lookAt(a1);cam.rotateZ(-gl('roll',(s.air?s.vx:s.v)*.0026,6,dt)-cs.push*.012);cam.fov=lerp(64,80,q0)+gl('fv',(K-1)*24,3,dt)+cs.kick*3.2;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  // the rabbit never leaves the picture
  {cam.matrixWorldInverse.copy(cam.matrixWorld).invert();a2.set(s.x,s.y+1,0).applyMatrix4(cam.matrixWorldInverse);const hf=Math.tan(cam.fov*Math.PI/360),D=Math.max(2,-a2.z),ax=Math.atan2(a2.x,D),ay=Math.atan2(a2.y,D),lx=Math.atan(hf*W/H*.62),ly=Math.atan(hf*.60);const ex=ax>lx?lx-ax:ax<-lx?-lx-ax:0,ey=ay>ly?ay-ly:ay<-ly?ay+ly:0;cam.rotateY(gl('ex',ex,9,dt));cam.rotateX(gl('ey',ey,9,dt));cam.updateMatrixWorld()}
  scene.background=FOG;renderer.render(scene,cam);
  // ---- what the thumbs see: a circle on each side, and rings that close on it
  g2.setTransform(DPR,0,0,DPR,0,0);g2.clearRect(0,0,W,H);if(mode==='run'){const r=touch?38:28,y=H-r-(touch?46:34),X={'-1':touch?r+34:W/2-90,'1':touch?W-r-34:W/2+90};for(const d of[-1,1]){const x=X[d],on=s.held[d<0?'L':'R'];padL[d]*=Math.exp(-dt*8);g2.fillStyle=`rgba(${CSS[d]},${on?.85:.22})`;g2.beginPath();g2.arc(x,y,r*(1+.10*padL[d]),0,7);g2.fill();g2.strokeStyle=on?'#fff':`rgba(${CSS[d]},1)`;g2.lineWidth=3;g2.lineCap=g2.lineJoin='round';g2.beginPath();g2.moveTo(x-d*5,y-9);g2.lineTo(x+d*6,y);g2.lineTo(x-d*5,y+9);g2.stroke()}
    for(let i=s.ni;i<S.N.length;i++){const n=S.N[i],w=n.t-T;if(w>1.1)break;if(n.st||w<-.1)continue;const x=X[n.dir],a=smooth(1.1,.7,w);g2.strokeStyle=`rgba(${CSS[n.dir]},${a})`;g2.lineWidth=n.jump?6:3.5;g2.beginPath();g2.arc(x,y,r+Math.max(0,w)*(touch?74:66),0,7);g2.stroke()}}
  for(const w of words){w.a+=dt;if(w.a<.55){if(!w.x){a2.set(s.x+N.x*3.4,s.y+N.y*3.4+1,0).project(cam);w.x=[(a2.x*.5+.5)*W,(.5-a2.y*.5)*H]}w.e.style.opacity=smooth(.55,.25,w.a);w.e.style.transform=`translate(${clamp(w.x[0]-30,10,W-90).toFixed(0)}px,${(w.x[1]-34-w.a*46).toFixed(0)}px)`}else w.e.style.opacity=0}
  if(bigT>0&&(bigT-=dt)<=0)big('');$('#pw span').style.transform=`scaleX(${gl('pb',s.air?s.P0:s.P,9,dt).toFixed(3)})`}
window.__sw={frame,get sw(){return sw},get S(){return S},get T(){return T},set T(v){T=v},begin,hand:o=>hand=new Hand(sw,o),Hand,cam,get mode(){return mode},renderer,get cs(){return cs}};
Promise.all([loadSong(),loadRabbit()]).then(()=>{T=S.P[0].A;$('#play').disabled=false;$('#play').textContent='להתחיל';window.__ready=true;if(MANUAL){frame(1/60);return}let l=performance.now();const loop=n=>{requestAnimationFrame(loop);const dt=clamp((n-l)/1000,0,.1);l=n;frame(dt)};requestAnimationFrame(loop)}).catch(e=>{console.error(e);$('#play').textContent='הטעינה נכשלה. לרענן את העמוד'});
