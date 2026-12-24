import*as THREE from'three';
import{analyze,envelopes,makeChart,since,STEP,clamp,lerp,smooth}from'./song.js';
import{planMoves,Course,Body}from'./course.js';
import{World,U,SPEC,loadImage,tex,Mood,moodOf,tintOf}from'./world.js';
import{Post}from'./post.js';
import{Rabbit}from'./rabbit.js';
import{Flame}from'./flame.js';
import{Fx}from'./fx.js';
import{Room}from'./room.js';
import{Sound,firstSound,mono}from'./audio.js';
import{Run,Auto}from'./run.js';

const $=s=>document.querySelector(s),Q=new URLSearchParams(location.search),MANUAL=Q.has('manual'),BASE='assets/',V3=THREE.Vector3;
const store={get(k,d){try{return JSON.parse(localStorage.getItem('vr.'+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem('vr.'+k,JSON.stringify(v))}catch(e){}}};
const canvas=$('#c'),touch=matchMedia('(pointer:coarse)').matches;
let renderer;try{renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:MANUAL})}catch(e){$('#load').innerHTML='<p>This browser can’t draw the game. Try the latest Chrome, Edge or Safari.</p>';throw e}
renderer.autoClear=false;renderer.outputColorSpace=THREE.LinearSRGBColorSpace;renderer.setPixelRatio(1);
renderer.debug.onShaderError=(gl,p,v,f)=>{const m=[gl.getProgramInfoLog(p),gl.getShaderInfoLog(v),gl.getShaderInfoLog(f)].join('\n');console.error('shader',m)};
const scene=new THREE.Scene(),over=new THREE.Scene(),cam=new THREE.PerspectiveCamera(66,1,.3,6000);
const world=new World(scene),post=new Post(renderer,MANUAL?4:touch?2:4),fx=new Fx(scene),room=new Room(),rabbit=new Rabbit(),flame=new Flame(renderer,post.q),mood=new Mood(),sound=new Sound();sound.fake=MANUAL;over.add(flame.mesh);

// ---------- size and quality
let W=1,H=1,q=1,qMax=1;const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,soft=calm?.25:1;
function size(){W=innerWidth;H=innerHeight;const px=W*H*Math.min(devicePixelRatio||1,2)**2;qMax=Math.min(1,Math.sqrt((touch?1.5e6:2.6e6)/px));const d=Math.min(devicePixelRatio||1,2)*Math.min(q,qMax);const w=Math.max(64,Math.round(W*d)),h=Math.max(64,Math.round(H*d));renderer.setSize(w,h,false);post.size(w,h);room.u.uPx.value=d*1.6;cam.aspect=W/H;cam.updateProjectionMatrix();flame.reset()}
addEventListener('resize',size);
const perf={n:0,s:0,bad:0,good:0};
function quality(ms){if(MANUAL)return;perf.n++;perf.s+=Math.min(ms,100);if(perf.n<50)return;const a=perf.s/perf.n;perf.n=perf.s=0;const now=Math.min(q,qMax);if(a>20.5){perf.good=0;if(++perf.bad>=1&&now>.42){q=now*.86;if(q<.62&&flame.sh>112){flame.size(112,352);flame.iters=8}size()}}else if(a<11&&now<qMax){if(++perf.good>6){q=Math.min(qMax,now*1.1);perf.good=0;size()}}else perf.good=0}

// ---------- the songs
let song=null,course=null,env=null;
const songs={};
async function decode(ab){sound.ensure();return await sound.ctx.decodeAudioData(ab)}
async function loadFirst(stat){const m=await(await fetch(BASE+'first-light.json')).json();
  const s={id:'first-light',title:m.title,by:'Original track',beat:60/m.bpm,bpm:m.bpm,t0:m.t0,bars:m.bars,dur:m.dur,sections:m.sections.map(x=>({kind:x.name,from:x.from,to:x.to})),onsets:m.melody.map(([t,d,p])=>({t,dur:d,pitch:p,str:1})),head:m.head??0,events:m.events,chords:m.chords,leadEnv:m.leadEnv};
  s.files=Promise.all(['bed','drums-lead','shine'].map(async f=>(await fetch(BASE+'first-light-'+f+'.mp3')).arrayBuffer()));songs.first=s;return s}
async function readySong(s){ // decoding needs the audio engine, which browsers wake only after a tap
  if(s.parts||MANUAL&&!s.files)return;if(s.files){if(MANUAL){s.env=null;return}const[x,y,z]=await Promise.all((await s.files).map(decode));s.parts={bed:x,dl:y,shine:z};s.trim=firstSound(x)-s.head;if(Math.abs(s.trim)>.12)s.trim=0;s.files=null;s.env=envelopes(mono(x),x.sampleRate);s.envTrim=s.trim}}
async function ownSong(ab,name,progress){const b=await decode(ab);const x=mono(b);const a=await analyze(x,b.sampleRate,progress);return{...a,id:'own:'+name,title:name.replace(/\.[^.]+$/,'').replace(/^[0-9a-f]{8}-/,'').replace(/[_]+/g,' ').slice(0,60),by:'Your song',parts:{bed:b},trim:0,env:envelopes(x,b.sampleRate)}}
function setSong(s){song=s;const mv=planMoves(s);course=new Course(s,mv);course.mv=mv;world.setCourse(course);U.uSr.value=0;
  $('#track').textContent=s.title;$('#by').textContent=s.by;best()}
function best(){const b=store.get('best',{})[song.id];$('#best').textContent=b?`Best run: ${b}% of the light`:''}

// ---------- state
let last=performance.now(),spin=null,mode='load',T=0,run=null,auto=null,tr=0,shot=0,hist=[],camS={x:0,h:0,dip:0,dv:0,fov:0,fl:0,look:0,roll:0},sunA=null,rip=0,lastBeat=-1,secKind='',secN=0,ph=0,lastBar=-1;
const st={R:[1,0,0],U:[0,1,0],T:[0,0,-1],x:0,h:0,ph:0,rate:2,speed:0,vh:0,air:false,airT:0,landT:9,landK:0,lat:0,morph:0,t:0,lope:0};
const ui=m=>{mode=m;if(m==='run'||m==='fall')document.activeElement?.blur?.();document.body.dataset.mode=m};

function begin(){const step=STEP*lerp(1,.62,clamp((1.15-W/H)/.6,0,1));run=new Run(course,makeChart(song,course.mv),{step});auto=Q.has('auto')?new Auto(run,+(Q.get('sd')||0),+(Q.get('skip')||0)):null;hist=[];fx.sparks=[];fx.bursts=[];fx.dusts=[];camS={dip:0,dv:0,fl:0};sunA=null;lastBeat=-1;lastBar=-1;secKind='';secN=0;drag=null;flame.reset();for(const r of U.uRip.value)r.z=9;mood.go('night',1);st.landT=9;nominal(0);hud(true)}
async function play(){if(mode==='busy')return;const from=mode;sound.ensure();sound.ctx.resume?.();if(!song.parts){ui('busy');note('Loading the song');try{await readySong(song)}catch(e){console.error(e);ui(from);note('The song did not load. Check the connection and press Play again.',4000);return}note('')}
  sound.load(song.parts||{bed:null},song.trim||0);begin();if(from==='title'||from==='load'){tr=0;ui('fall')}else start()}
function start(){ui('run');sound.start(-2.6);T=-2.6;run.t=T;run.body.h=course.ground(course.s(T),0);}
function pause(){if(mode!=='run')return;ui('pause');sound.pause();for(const d of[-1,0,1])run.release(d,T)}
function resume(){if(mode!=='pause')return;ui('run');sound.resume()}
function home(){sound.stop();sound.ctx?.resume();ui('title');tr=0;flame.reset();best()}
function finish(){ui('done');const a=Math.round(run.share*100),B=store.get('best',{}),old=B[song.id]||0;if(a>old&&!auto){B[song.id]=a;store.set('best',B)}
  $('#acc').textContent=a+'%';const on=run.got?Math.round(run.surges/run.got*100):0;$('#d-line').textContent=(a>=100?'You drank all of the light.':a>=85?`You and ${song.title} were one thing.`:a>=60?'You caught most of the light.':a>=30?'The light is still up there.':'Lean into the light. It pulls you in.')+(run.surges>5&&on>=25?` ${on}% of it right on the beat.`:'');$('#ring').style.strokeDashoffset=(1-run.share)*100;sound.stop();sound.wind(0,0)}

// ---------- hands
const keyOf=e=>({ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1,ArrowUp:0,KeyW:0,Space:0}[e.code]);
// a press is judged at the moment it happened, not at the next picture
const nowT=e=>MANUAL?T:T+clamp(((e?.timeStamp||performance.now())-last)/1000,-.12,.08);
function press(d,e){if(mode==='run'&&!auto)run.press(d,nowT(e))}
function release(d,e){if(run&&!auto)run.release(d,nowT(e))}
addEventListener('keydown',e=>{if(e.code==='Escape'||e.code==='KeyP'){if(mode==='run')pause();else if(mode==='pause')resume();return}const d=keyOf(e);if(mode==='run'&&d!==undefined){e.preventDefault();if(!e.repeat)press(d,e)}else if((mode==='title')&&(e.code==='Enter')&&document.activeElement===document.body)play()});
addEventListener('keyup',e=>{const d=keyOf(e);if(d!==undefined)release(d,e)});
// A finger may land anywhere. Dragging carries the rabbit with it, a flick or a tap throws it to that side, holding still leans.
let drag=null;const span=()=>Math.min(1.25*W,760)/30;   // pixels for one metre
canvas.addEventListener('pointerdown',e=>{if(mode!=='run')return;e.preventDefault();try{canvas.setPointerCapture(e.pointerId)}catch(_){}
  if(drag)endDrag(e);const side=e.clientX<W/2?-1:1;drag={id:e.pointerId,x0:e.clientX,x:e.clientX,lx:e.clientX,lt:e.timeStamp,t0:e.timeStamp,base:run.x,side,moved:false,held:false,v:0,used:false};
  // if an orb is within reach on that side, the touch itself is the pull
  if(!auto&&run.find(side,nowT(e)-run.adj)){drag.used=true;run.press(side,nowT(e));run.release(side);tapGlow(side)}});
canvas.addEventListener('pointermove',e=>{const d=drag;if(!d||d.id!==e.pointerId||mode!=='run')return;const list=e.getCoalescedEvents?.()||[],q=list.length?list[list.length-1]:e;const dt=Math.max(1,q.timeStamp-d.lt),v=(q.clientX-d.lx)/dt;d.v+=(v-d.v)*Math.min(1,dt/28);d.lx=q.clientX;d.lt=q.timeStamp;d.x=q.clientX;
  if(!d.moved&&Math.abs(d.x-d.x0)>7){d.moved=true;d.base=run.x-(d.x-d.x0)/span();if(d.held){run.release(d.side);d.held=false}}
  if(d.moved&&!auto){run.aim=clamp(d.base+(d.x-d.x0)/span(),-15,15);if(Math.abs(run.aim)>14.9)d.base=run.aim-(d.x-d.x0)/span();
    const f=Math.sign(d.v),fast=Math.abs(d.v)*1000/span();if(fast>62&&(d.fd!==f||q.timeStamp-d.ft>260)){d.fd=f;d.ft=q.timeStamp;const t=nowT(e);if(run.find(f,t-run.adj,.55)){run.press(f,t);run.release(f)}}}});
function endDrag(e){const d=drag;if(!d)return;drag=null;if(auto)return;run.aim=null;if(d.held)run.release(d.side);else if(!d.moved&&!d.used&&e.type!=='pointercancel'){run.press(d.side,nowT(e));run.release(d.side);tapGlow(d.side)}}
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(drag&&drag.id===e.pointerId&&run)endDrag(e)});
function hands(){const d=drag;if(d&&!auto&&!d.moved&&!d.held&&performance.now()-d.t0>170){d.held=true;run.keys[d.side]=true}}
canvas.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('touchmove',e=>{if(mode==='run')e.preventDefault()},{passive:false});
const pad={};function pads(){const g=navigator.getGamepads?.()[0];if(!g)return;const L=g.buttons[14]?.pressed||g.axes[0]<-.5||g.buttons[2]?.pressed||g.buttons[4]?.pressed,R=g.buttons[15]?.pressed||g.axes[0]>.5||g.buttons[1]?.pressed||g.buttons[5]?.pressed,J=g.buttons[12]?.pressed||g.buttons[0]?.pressed||g.axes[1]<-.6,S=g.buttons[9]?.pressed;for(const[k,v,d]of[['l',L,-1],['r',R,1],['u',J,0]]){if(v&&!pad[k]){if(mode==='title'&&k==='u')play();press(d)}if(!v&&pad[k])release(d);pad[k]=v}if(S&&!pad.s){if(mode==='run')pause();else if(mode==='pause')resume();else if(mode==='title')play()}pad.s=S}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});addEventListener('blur',()=>{if(run)for(const d of[-1,0,1])run.release(d,T)});
$('#play').onclick=play;$('#pauseb').onclick=pause;$('#resume').onclick=resume;$('#again2').onclick=()=>{sound.stop();sound.ctx?.resume();play()};$('#home').onclick=$('#home2').onclick=home;
async function take(file){if(!file||mode==='busy')return;const was=mode==='done'?'title':mode==='title'?'title':null;if(!was)return;ui('busy');note('Listening to your song');try{const ab=await file.arrayBuffer();const s=await ownSong(ab,file.name,p=>note(`Listening to your song, ${Math.round(p*100)}%`));if(s.dur<25)throw new Error('short');setSong(s);songs.own=s;$('#back').hidden=false;note('');ui('title')}catch(e){console.error(e);ui('title');note(e.message==='short'?'That recording is too short to build a run. Pick a song of at least half a minute.':'That file could not be read. Try an MP3 or WAV file.',6000)}}
$('#own').onclick=()=>$('#file').click();$('#file').onchange=e=>{take(e.target.files[0]);e.target.value=''};$('#back').onclick=()=>{setSong(songs.first);$('#back').hidden=true};
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();take(e.dataTransfer.files[0])});
let noteTimer;function note(s,ms){clearTimeout(noteTimer);$('#note').textContent=s;$('#note').classList.toggle('on',!!s);if(ms)noteTimer=setTimeout(()=>note(''),ms)}
function hud(){}
if(touch)$('#hint span').textContent='Slide into the light';
function hint(on){$('#hint').classList.toggle('on',on)}
function tapGlow(d){const e=$('#tap');e.style.left=d<0?'0':'50%';e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}

// ---------- picture
// a critically damped spring: starts and stops softly, never overshoots
const glide=(n,to,w,dt)=>{const v=n+'V',x=camS[n]??to,e=x-to,a=(camS[v]||0)+w*e,k=Math.exp(-w*dt);camS[n]=to+(e+a*dt)*k;camS[v]=((camS[v]||0)-w*a*dt)*k;return camS[n]};
const F0={},F1={},F2={},FA={},tmp=new V3(),tmp2=new V3(),tmp3=new V3();
const place=(f,x,h,o)=>{const K=U.uK.value,c=U.uCr.value;return o.set(K*(f.p[0]-c.x)+f.R[0]*x+f.U[0]*h,K*(f.p[1]-c.y)+f.R[1]*x+f.U[1]*h,K*(f.p[2]-c.z)+f.R[2]*x+f.U[2]*h)};
const dirv=(f,r,u,t,o)=>o.set(f.R[0]*r+f.U[0]*u+f.T[0]*t,f.R[1]*r+f.U[1]*u+f.T[1]*t,f.R[2]*r+f.U[2]*u+f.T[2]*t);
const leadAt=t=>{const L=song.leadEnv;if(!L)return .4;const x=clamp(t*30,0,L.length-1.01),i=Math.floor(x);return(L[i]+(L[i+1]-L[i])*(x-i))/99};
const envAt=(k,t)=>{const e=song?.env;if(!e){const b=(t-song.t0)/song.beat,s=course.secT(t).kind,on=t>0&&!['intro','break','outro'].includes(s);return k==='bass'?(on?Math.exp(-((b%1)+1)%1*4):.15):(on?.7:.3)}const a=e[k];return a[clamp(Math.round((t+(song.envTrim||0))*60),0,a.length-1)]||0};
function ripple(s,x,w){const r=U.uRip.value[rip++%4];r.set(s,x,0,w)}
const rnd=(a,b)=>a+Math.random()*(b-a);

function frameRun(dt){
  T=sound.tick(dt);const t=T;if(auto)auto.step(t);run.ev.length=0;const sub=dt>1/50?2:1;for(let i=0;i<sub;i++)run.update(t-dt+dt*(i+1)/sub,dt/sub);
  const s=course.s(t),f=course.frame(s,F0),b=run.body,B=song.beat,v=course.v(t),K=run.K,hR=b.h+run.lift,liq=run.liq,fin=course.kicks[course.kicks.length-1],end=smooth(fin.t+.2,song.dur-.1,t);U.uK.value=K;U.uSr.value=s;U.uCr.value.set(...f.p);U.uWorld.value.set(...f.p);U.uTime.value=t+10;
  const bass=envAt('bass',t),bp=(t-song.t0)/B,beatN=Math.floor(bp),bf=bp-beatN,live=t>song.t0-.05&&bp<song.bars*4,E=song.events,sec=course.secT(t),kind=sec.kind.replace(/\d/,''),tS=song.t0+sec.from*4*B,tE=song.t0+sec.to*4*B;
  // each instrument has its own hold on the world
  let kE=0,sE=0,hE=0;{const k=since(E.kick,t);for(let i=0;i<3;i++){const q=E.kick[k-i];U.uKicks.value[i].set(q?t-q[0]:9,q?q[1]*(.45+.75*run.flowS)*soft:0)}if(k>=0)kE=E.kick[k][1]*Math.exp(-(t-E.kick[k][0])*8);const n=since(E.snare,t);if(n>=0){sE=E.snare[n][1]*Math.exp(-(t-E.snare[n][0])*8.5);U.uSnareN.value=n%997}const h=since(E.hat,t);if(h>=0)hE=E.hat[h][1]*Math.exp(-(t-E.hat[h][0])*17)}
  const level={intro:.55,verse:.8,build:.9,drop:1.15,break:.55,outro:.6}[kind]||.8;U.uLevel.value+=(level*(.5+.6*run.flowS)-U.uLevel.value)*Math.min(1,dt*3);U.uSnare.value=sE*(.30+.70*run.flowS)*level*soft;U.uHat.value+=(hE*(.4+.7*run.flowS)-U.uHat.value)*Math.min(1,dt*45);
  U.uBass.value+=(bass-U.uBass.value)*Math.min(1,dt*(bass>U.uBass.value?40:9));U.uBeat.value=Math.max(kE,live?Math.exp(-bf*4.5)*.35:0);U.uFlow.value=run.flowS;U.uSpeed.value=clamp((v*K-34)/86,0,1.15);U.uSpin.value-=dt*3.49;U.uSurf.value+=(run.surf-U.uSurf.value)*Math.min(1,dt*6);
  // a build holds its breath; the drop lets the light out over everything
  const bd=kind==='build'?clamp((t-tS)/(tE-tS),0,1):0,hush=kind==='build'?smooth(tE-.42*B-.12,tE-.06,t):0;U.uBuild.value=bd;U.uDim.value=Math.min(1.5,smooth(0,1,run.dim)*.5+bd*bd*.40+hush*1.15);
  const bar=Math.floor(bp/4);if(live&&bar!==lastBar){if(lastBar>=0){const nd=bar===sec.from&&(kind==='drop'||kind==='break'),ph4=(bar-sec.from)%4===0;if(nd||ph4)U.uDropW.value.set(4,(nd?(kind==='drop'?2.4:1.0):.32+.30*run.flowS)*soft)}lastBar=bar}U.uDropW.value.x+=dt*(260+U.uDropW.value.x*1.1);U.uDropW.value.y*=Math.exp(-dt*1.25);
  if(!sound.spectrum(SPEC)){for(let i=0;i<64;i++){const u=i/63,lo=Math.exp(-u*7)*(kE*230+bass*90),md=Math.exp(-(((u-.42)/.2)**2))*(leadAt(t)*170)*(.6+.4*Math.sin(i*1.7+t*6)),hi=smooth(.55,1,u)*(hE*120+sE*150)*(.5+.5*Math.sin(i*2.9+t*13));SPEC[i]=Math.min(255,Math.max(SPEC[i]*.86,lo+md+hi))}}U.tSpec.value.needsUpdate=true;
  {const c=song.chords,i=c?since(c,t):-1;if(i>=0)mood.harmony(tintOf(c[i][1]),1-Math.exp(-dt*3.2))}
  if(sec!==secKind){secKind=sec;if(kind==='drop'){secN++;if(t>1){camS.fl=1;post.fin.uniforms.uFlash.value=1.3}}}mood.go(moodOf(sec.kind,secN),1-Math.exp(-dt*(kind==='drop'?2.6:.55)));
  // the record hangs somewhere ahead and drifts as the land turns; at the very end we fly into it
  {const a=course.frame(Math.min(s+700,course.N-3),FA);let hx=a.p[0]-f.p[0],hz=a.p[2]-f.p[2];if(s>course.N-420){hx=f.T[0];hz=f.T[2]}const az=Math.atan2(hx,-hz);if(sunA===null)sunA=az;let d=az-sunA;d=Math.atan2(Math.sin(d),Math.cos(d));sunA+=d*(1-Math.exp(-dt*.8));const el=.15+.05*run.flowS;U.uSun.value.set(Math.sin(sunA)*Math.cos(el),Math.sin(el),-Math.cos(sunA)*Math.cos(el));if(end>0){cam.getWorldDirection(tmp);U.uSun.value.lerp(tmp.addScaledVector(cam.up,.16),smooth(0,.75,end)).normalize();U.uDisc.value=lerp(U.uDisc.value,1.9,end**3.2)}}
  const center=dirv(f,run.x,hR+1.3,0,tmp2);
  for(const e of run.ev){
    if(e.type==='slide'){camS.push=.6;sound.play('dash',.30,rnd(.92,1.08),e.dir*.4);if(e.air)spin={t:0,d:e.dir}}
    else if(e.type==='pull'){camS.push=1;sound.play('pull',.36,clamp(.30/Math.max(.12,e.T+.08),.8,1.5),(e.n.sd||0)*.45)}
    else if(e.type==='catch'){const p=e.surge?1:.6;fx.burst(center);ripple(s,run.x,.5+.6*p);camS.kick=Math.max(camS.kick||0,p);sound.play('drop',.26*p,1+Math.min(12,run.chain)*.028);
      // the player is part of the band: each catch rings the next note of the chord
      {const c=song.chords,i=c?since(c,t+.03):-1,N=i>=0&&c[i][2],j=run.chain-1;if(N)sound.note(N[j%N.length]+12+(Math.floor(j/N.length)%2?12:0),.34*p,(e.n.sd||0)*.4);else sound.note(e.n.pitch>76?e.n.pitch:e.n.pitch+12,.22*p,(e.n.sd||0)*.4)}
      if(drag)drag.base+=run.x-(run.aim??run.x),run.aim!==null&&(run.aim=run.x);for(let i=0;i<5+6*p;i++){const a=rnd(0,6.28),q=rnd(4,15);fx.spark(center,dirv(f,Math.cos(a)*q,Math.sin(a)*q,rnd(-4,10),tmp),rnd(.25,.5),rnd(.10,.26))}}
    else if(e.type==='launch'){st.airT=0;{const A=b.tL-t;if(A>1.7&&!b.kick?.k&&!b.kick?.final&&kind!=='break')sound.hang(A,t)}sound.play('leap',.30+.10*Math.min(2,(b.tL||t)-t),rnd(.92,1.04));for(let i=0;i<5;i++)fx.dust(dirv(f,run.x+rnd(-1,1),b.h+.4,rnd(-1,1),tmp),dirv(f,rnd(-5,5),rnd(1,5),0,tmp3),rnd(.6,1.1),.4)}
    else if(e.type==='land'){st.landT=0;st.landK=e.k;camS.dv-=e.k*3.4;camS.kick=Math.max(camS.kick||0,.35*e.k);ripple(s,run.x,.5+e.k*.7);sound.play('land',.18+.24*Math.min(1,e.k));for(let i=0;i<6+8*e.k;i++){const a=rnd(0,6.28),q=rnd(4,13);fx.dust(dirv(f,run.x+Math.cos(a)*.8,b.h+.3,rnd(-1,2),tmp),dirv(f,Math.cos(a)*q,rnd(1,4),Math.sin(a)*q*.5,tmp3),rnd(.7,1.3),rnd(.3,.55))}}}
  sound.mix(run.flowS,run.dim,t);sound.wind(U.uSpeed.value,b.air?1:0);
  // stride: long bounds, a little faster than two a second, tied to the beat
  let rate=2.4;{let q=9;for(const m of[1,4/3,3/2,5/3,2,2/3,1/2,3]){const d=Math.abs(Math.log(m/B/2.42));if(d<q){q=d;rate=m/B}}}st.rate=rate;const p0=ph;if(!b.air){const want=bp*rate*B-.02;let d=want-ph;d-=Math.round(d);ph+=dt*rate+d*Math.min(1,dt*3)}
  if(!b.air&&liq<.3&&run.lift<.3)for(const q of[.95,.55])if(Math.floor(ph-q)>Math.floor(p0-q)){for(let i=0;i<3;i++)fx.dust(dirv(f,run.x+rnd(-.5,.5),b.h+.15,rnd(-1.4,.2),tmp),dirv(f,rnd(-2.5,2.5),rnd(1,3.5),-4,tmp3),rnd(.35,.7),rnd(.22,.36))}
  const aloft=b.air||run.lift>.5;Object.assign(st,{R:f.R,U:f.U,T:f.T,x:run.x,h:hR,ph,speed:v*K*.55,vh:b.vh*.6,air:aloft,lat:run.lat,liq,t:t+10,lope:0,off:null,spin:spin?-spin.d*6.28318*(1-(1-clamp(spin.t/.52,0,1))**2.4):0});if(spin&&(spin.t+=dt)>.52)spin=null;{const e=.6,bk=b.air?0:Math.atan(clamp((course.ground(s,run.x+e)-course.ground(s,run.x-e))/(2*e),-1.4,1.4));camS.bank=(camS.bank||0)+(bk-(camS.bank||0))*(1-Math.exp(-dt*13));st.bank=camS.bank}st.airT=b.air?b.airT:aloft?.5:0;st.landT+=dt;
  {const g0=course.ground(s-1.4,run.x),g1=course.ground(s+1.4,run.x);st.slope=(g1-g0)/(2.8*K)}
  // the path just travelled, drawn close: the body pours along it, and the wake hangs on it
  const lunge=run.dash&&run.dash.n?Math.sin(Math.PI*clamp((t-run.dash.t0)/(run.dash.t1-run.dash.t0),0,1))*2.2:0;camS.lun=(camS.lun||0)+(lunge-(camS.lun||0))*(1-Math.exp(-dt*22));
  hist.unshift({t,x:run.x,h:hR+1.2,a:clamp(.05+.26*liq+(b.air?.16:0)+.25*Math.exp(-run.hitT*3),0,1)*(.55+.45*run.flowS)});while(hist.length>2&&t-hist[hist.length-1].t>.75)hist.pop();
  const at=lag=>{let i=0;while(i<hist.length-2&&t-hist[i+1].t<lag)i++;const a=hist[i],c=hist[Math.min(i+1,hist.length-1)],q=a.t===c.t?0:clamp((t-a.t-lag)/(c.t-a.t),0,1);return[lerp(a.x,c.x,q),lerp(a.h,c.h,q),lerp(a.a,c.a,q)]};
  {const pth=rabbit.u.uPath.value;for(let i=0;i<14;i++){const u=i/13,q=at(u*.24);place(course.frame(s+(camS.lun+1.5-u*6.2)/K,FA),q[0],q[1],pth[i])}for(let k=0;k<3;k++){tmp3.copy(pth[0]);for(let i=1;i<13;i++){tmp.copy(pth[i]);pth[i].multiplyScalar(2).add(tmp3).add(pth[i+1]).multiplyScalar(.25);tmp3.copy(tmp)}}rabbit.u.uGirth.value=.66+.22*Math.exp(-run.hitT*9)}
  rabbit.u.uLight.value=1;rabbit.u.uGain.value=1.16+.5*Math.exp(-run.hitT*7)+.26*kE;st.lunge=camS.lun;rabbit.update(dt,st);U.uRab.value.copy(rabbit.pos).addScaledVector(tmp.set(...f.U),.5);U.uRabI.value=.75+.55*run.flowS+.45*liq+1.0*Math.exp(-run.hitT*6);

  // ---- camera: low and close on the run; under the rabbit as it is thrown, above it as it falls
  const cl=calm?.35:1,por=clamp((1.15-W/H)/.6,0,1),A=b.air?Math.max(.3,b.tL-b.t0):1,uF=b.air?clamp((t-b.t0)/A,0,1):0,big=b.air?smooth(.75,2.3,A)*(1-end):0,rise=b.air?1-smooth(.22,.60,uF):0,fall=b.air?smooth(.42,.92,uF):0,hang=Math.sin(Math.PI*uF)*big;
  if(b.ev==='launch')camS.side=-Math.sign(run.x||(beatN%2?1:-1));
  camS.dv+=(-camS.dip*170-camS.dv*19)*dt;camS.dip+=camS.dv*dt;camS.kick=(camS.kick||0)*Math.exp(-dt*7);camS.push=(camS.push||0)*Math.exp(-dt*6);camS.fl*=Math.exp(-dt*2);
  const kk=glide('kk',camS.kick,20,dt),pu=glide('pu',camS.push,15,dt),sp=U.uSpeed.value;
  glide('x',run.x*lerp(.70,.93,por),b.air?7.5:9,dt);glide('lx',run.x,13,dt);{ // a little to one side, on the outside of the coming bend: we see the body run, not just its back
    const n1=course.frame(Math.min(s+170,course.N-3),FA),b1=f.R[0]*n1.T[0]+f.R[1]*n1.T[1]+f.R[2]*n1.T[2];if(Math.abs(b1)>.10)camS.bend=-Math.sign(b1);const sd=(camS.bend||1);glide('or',(sd*(2.3-por*1.3)+(camS.side||1)*hang*2.4)*cl*(1-end),2.4,dt)}
  const gB=course.ground(s-2.5,run.x*.8)+course.gapAt(s-2.5),gr=b.air?b.h:lerp(gB,b.h,.6);
  const back=glide('back',5.5+.4*run.flowS+por*2.6+hang*1.9+liq*.6-end*.6,5,dt)+(pu*1.5-kk*.6)*cl;
  const up=1.30+por*1.0+(-.8*rise+3.4*fall)*big+.35*liq;// the land under the camera, felt a moment before it arrives (chasms do not count)
  const land=(q,x)=>course.ground(q,x)+course.gapAt(q);let need=-99;for(let i=0;i<4;i++)need=Math.max(need,land(s-back/K+v*.08*i,camS.x)+1.0);glide('h',Math.max(gr+run.lift*.45+up,need),b.air?9:11,dt);
  const g=course.frame(s-back/K,F1);let ch=camS.h+camS.dip*.6*cl;{const m=(land(s-back/K,camS.x)+land(s-back/K-3,camS.x)+land(s-back/K+3,camS.x))/3+.30,d=ch-m;ch=m+.5*(d+Math.sqrt(d*d+1.4))} /* never touches the ground, never bumps off it */ place(g,camS.x+camS.or,ch,cam.position);
  const L=30+34*sp,sa=s+L/K,ga=(land(sa,0)+land(sa+9,0)+land(sa-9,0))/3,a=course.frame(sa,F2);const ly=lerp(lerp(ga,camS.h-1.6,.35)+1.5,hR+(7*rise-7.5*fall)*big,b.air?.45+.35*big:0)+end*9;glide('ly',ly,b.air?6.5:9,dt);place(a,camS.x*.42+camS.lx*.10+camS.or*.10,camS.ly,tmp);
  cam.up.set(lerp(g.U[0],f.U[0],.5),lerp(g.U[1],f.U[1],.5),lerp(g.U[2],f.U[2],.5)).normalize();glide('roll',(-clamp(run.lat,-32,32)*.0026-(camS.bank||0)*.24)*cl,8,dt);cam.up.addScaledVector(tmp2.set(...f.R),camS.roll);
  cam.lookAt(tmp);
  // whatever happens, the rabbit stays in the picture
  {const hf=Math.tan(cam.fov*Math.PI/360);cam.updateMatrixWorld();const q=dirv(f,run.x,hR+1.4,0,tmp2).applyMatrix4(cam.matrixWorldInverse.copy(cam.matrixWorld).invert());const an=Math.atan2(q.y,Math.max(.5,-q.z)),lo=-Math.atan(hf*(.44-por*.08)),hi=Math.atan(hf*.30);const e=an<lo?an-lo:an>hi?an-hi:0;glide('pit',e,10,dt);cam.rotateX(camS.pit)}
  const fv=76+por*10+(15*sp*(.45+.55*run.flowS)+6*pu+3*kk+7*camS.fl-9*hang-7*bd*bd-5*hush+1.5*glide('kf',kE,24,dt))*cl;glide('fov',fv,9,dt);cam.fov=camS.fov;cam.near=.25;cam.far=6000;cam.updateProjectionMatrix();cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();

  // ---- light
  const flowV=dirv(f,0,0,-v*K,new V3()).clone();for(const r of U.uRip.value)r.z+=dt;fx.begin();orbs(t,s,f,v,hR);river(t,s);if(run.surf>.5&&!b.air&&liq<.4&&Math.random()<dt*34)fx.spark(dirv(f,run.x+rnd(-.8,.8),b.h+.25,rnd(-1,1),tmp),dirv(f,rnd(-5,5),rnd(3,8),rnd(-6,2),tmp3),rnd(.25,.45),rnd(.08,.16));
  {const pts=[];for(let i=0;i<54;i++){const u=i/53,q=at(u*.62);if(t-hist[hist.length-1].t<u*.5)break;const w=(1-u);pts.push({p:place(course.frame(s+(camS.lun-.6-u*15)/K,FA),q[0],q[1],new V3()),a:q[2]*w*(i<2?.3:1)*smooth(1,.45,u*15/back),w:(.20+.34*liq)*(1-.55*u)})}fx.setTrail(pts,cam)}
  fx.end(dt,cam,flowV);
  world.update(s);
  flame.update(dt,t+10,cam,rabbit,{back:dirv(f,0,0,-1,new V3()),up:new V3(...f.U),ctr:rabbit.u.uPath.value[4],liq,speed:v*K*.5,lat:clamp(run.lat/46,-1,1),power:(.84+.34*run.flowS+.26*kE)*(1-.25*run.dim),burst:Math.exp(-run.hitT*14)+.5*sE,clear:hR-b.h+(b.air?4:0)});flame.view.uniforms.gain.value=(.74+.24*run.flowS)*(1-.66*liq);
  const fu=post.fin.uniforms;fu.uBoost.value=(sp*(.55+.55*run.flowS)+.55*pu)*cl*(1-hang*.45);fu.uFlash.value=Math.max(fu.uFlash.value*Math.exp(-dt*3.2),kk*.07);fu.uSat.value=1.14-.4*U.uDim.value;
  const wh=t<-1.5?smooth(-1.5,-2.6,t):t>song.dur-.75?smooth(song.dur-.75,song.dur,t):0;fu.uFadeC.value.setRGB(.80,.90,1.);fu.uFade.value=wh;
  {const a1=course.frame(s+60/K,FA);place(a1,0,b.air?hR*.6:course.ground(s+60/K,0)+course.gapAt(s+60/K)+2,tmp).project(cam);fu.uC.value.x+=(clamp(tmp.x*.5+.5,.3,.7)-fu.uC.value.x)*Math.min(1,dt*6);fu.uC.value.y+=(clamp(tmp.y*.5+.5,.35,.72)-fu.uC.value.y)*Math.min(1,dt*6);const p=tmp.copy(rabbit.pos).addScaledVector(cam.up,.5);const dz=Math.max(2,-tmp2.copy(p).applyMatrix4(cam.matrixWorldInverse).z);p.project(cam);fu.uM.value.set(p.x*.5+.5,p.y*.5+.5);fu.uMR.value=2.3/(2*dz*Math.tan(cam.fov*Math.PI/360));
   const q=tmp.copy(cam.position).addScaledVector(U.uSun.value,1000);tmp2.copy(q).applyMatrix4(cam.matrixWorldInverse);q.project(cam);const vis=tmp2.z<0?smooth(1.7,.8,Math.max(Math.abs(q.x),Math.abs(q.y))):0;fu.uSunP.value.set(clamp(q.x*.5+.5,-.3,1.3),clamp(q.y*.5+.5,-.3,1.3));fu.uRay.value+=(vis*(.75+.35*U.uBeat.value+.4*run.flowS)-fu.uRay.value)*Math.min(1,dt*5)}
  hint(t>-.6&&run.got<4&&t<15);if(t>=song.dur+.05)finish()}

function orbs(t,s,f,v,hR){const N=run.N,p=new V3(),q=new V3(),lights=U.uOrb.value;for(const o of lights)o.w=0;let li=0,teth=false;const swing=w=>{const u=smooth(.55,2.45,w);return u*Math.sqrt(u)};
  for(let i=Math.max(0,run.cur-6);i<N.length;i++){const n=N[i],w=n.t-t;if(w>2.55)break;if(!n.vis||n.xs===null)continue;
    if(n.st===1){const u=(t-n.cT)/.12;if(u<1){dirv(f,run.x,hR+1.25,.8,p);fx.dot(p,2.9*(1-.5*u),(1-u)*.5,0,.5*(1-u),i)}continue}
    const sn=course.s(n.t);if(n.h0===undefined){n.h0=nominal(n.t);n.lh=n.hy}const gh=course.ground(sn,clamp(n.xs,-14,14)),fr=course.frame(sn,FA),sw=swing(w),sd=n.sd||n.d;let x=n.xs+sd*sw*40,h=(n.air?n.h0:Math.max(gh,n.h0-.5))+1.25+n.hy+sw*15+.14*Math.sin(t*3.1+n.i*1.7);
    if(n.st===-1){const u=(t-n.cT)/.35;if(u<1){place(fr,x,h,p);fx.dot(p,2.9,(1-u)*.35,0,0,i)}continue}
    const near=1-smooth(0,.5,Math.abs(w)),fade=smooth(2.55,1.9,w);
    if(n.st===2){const d=run.dash,u=d&&d.n===n?clamp((t-d.t0)/(d.t1-d.t0),0,1):0;const e=u*u*.55;place(fr,x,h,p);dirv(f,run.x,hR+1.25,1,q);p.lerp(q,e);fx.dot(p,2.6*(1-.25*u),1-.25*u,0,.15+.25*u,i);fx.strip(s+.5,run.x,lerp(sn,s+.5,e),lerp(x,run.x,e),0,0,hR+1.2,lerp(h,hR+1.2,e),.26,1,1,false);teth=true}
    else{place(fr,x,h,p);fx.dot(p,3.0*(1+.9*smooth(.5,2.3,w)),fade,0,near*.25,i);
      if(sw>.004&&w<2.4){const g=swing(w+.17)-sw;fx.strip(sn,x,sn,x+sd*g*40,0,0,h,h+g*15,.34,Math.min(1,g*7)*fade*.8,0,false)}
}
    if(li<4){lights[li].set(p.x,p.y,p.z,fade*(.30+.22*near));li++}}}
// the river of the melody, from just ahead of the paws to the horizon: on the ground it lies in the clouds, over a chasm it hangs in the air
const RP=[...Array(132)].map(()=>({l:new V3(),r:new V3(),s:0,e:0,a:0}));
function river(t,s){const n=RP.length;let c=0;for(let i=0;i<n;i++){const u=i/(n-1),w=-.05+u*(.55+.45*u)*2.75,q=t+w;if(q<.2||q>song.dur-3.4){if(c)break;continue}const sq=course.s(q),x=run.river(q),e=leadAt(q),wd=(.42+1.35*e)*run.step/STEP,fr=course.frame(sq,FA),o=RP[c++];const nm=nominal(q),gl=course.ground(sq,x-wd),gr=course.ground(sq,x+wd),gm=course.ground(sq,x),up=smooth(.35,1.9,nm-course.ground(sq,0)),h=nm+.95;place(fr,x-wd,lerp(Math.max(gl,gm-1.2)+.17,h,up),o.l);place(fr,x+wd,lerp(Math.max(gr,gm-1.2)+.17,h,up),o.r);o.s=sq;o.e=e;o.a=smooth(-.05,.10,w)*smooth(2.75,1.7,w)*smooth(.2,1.4,q)*(.55+.45*run.flowS)}fx.setRiver(c>2?RP.slice(0,c):[])}
// the height of the run at each moment (the same for everyone: every leap is written into the land)
function nominal(t){if(!course.nom){const n=Math.ceil((song.dur+5)*60),a=new Float32Array(n),b=new Body(course);for(let k=0;k<n*2;k++){b.step(-1+k/120,1/120,0);if(k%2===0)a[k/2]=b.h}course.nom=a}const x=clamp((t+1)*60,0,course.nom.length-1.01),i=Math.floor(x);return lerp(course.nom[i],course.nom[i+1],x-i)}

function frameRoom(dt){T+=dt;shot+=dt;const go=mode==='fall'?clamp(tr/1.55,0,1):0;if(mode==='fall')tr+=dt;const L=room.update(shot,dt,go,cam,W/H);cam.matrixWorldInverse.copy(cam.matrixWorld).invert();ph+=dt*lerp(1.75,2.6,go);const li=mode==='fall'?smooth(0,.75,tr):0;
  Object.assign(st,{R:L.R,U:L.U,T:L.T,x:0,h:0,off:L.P,ph,rate:1.75,speed:lerp(13,34,go),vh:0,air:false,airT:0,lat:0,liq:0,t:shot,lope:1-go,slope:0,spin:0});st.landT+=dt;rabbit.u.uLight.value=li;rabbit.u.uGain.value=1;rabbit.u.uLamp.value.copy(room.u.uLamp.value).sub(L.P).normalize();U.uTime.value=shot;U.uFlow.value=.3;rabbit.update(dt,st);
    const fu=post.fin.uniforms;fu.uBoost.value=go*1.2;fu.uFlash.value=go*go;fu.uSat.value=1.06;fu.uRay.value=0;fu.uMR.value=.01;fu.uFadeC.value.setRGB(.80,.90,1.);fu.uFade.value=mode==='fall'?smooth(1.05,1.55,tr):Math.max(0,1-shot/1.2)*0;fu.uC.value.set(.5,.45);if(mode==='fall'&&tr>=1.55)start();return false}

let ready=false;
function frame(dt){if(!ready)return;dt=clamp(dt,0,.1);let fl=true;if(['title','busy','load','fall'].includes(mode)){fl=frameRoom(dt);if(mode==='run'){return}}else if(mode==='run'){frameRun(dt);if(mode!=='run')return}else return;
  if(window.__skip)return;const r=renderer,inRoom=mode!=='run';r.setRenderTarget(post.main);r.setClearColor(0,1);r.clear();const sc=inRoom?room.scene:scene;if(rabbit.root.parent!==sc)sc.add(rabbit.root);r.render(sc,cam);flame.mesh.visible=fl;if(fl)r.render(over,cam);post.fin.uniforms.uT.value=(T*61)%97;post.render(null)}

// ---------- go
async function boot(){size();let done=0;const step=p=>{done+=p;$('#bar').style.transform=`scaleX(${Math.min(1,done)})`};const I=async(n,o)=>{const t=tex(await loadImage(BASE+n),o);step(.12);return t};
  const[nh,ao,cr,ca,s]=await Promise.all([I('ground_nh.jpg',{wrap:1,an:touch?4:8}),I('ground_ao.jpg',{wrap:1,an:4}),I('clouds_rgb.jpg'),I('clouds_a.jpg'),loadFirst().then(x=>(step(.1),x)),rabbit.load(BASE).then(()=>step(.42))]);U.tG.value=nh;U.tAO.value=ao;U.tCloud.value=cr;U.tCloudA.value=ca;setSong(s);
  room.scene.add(rabbit.root);flame.size(touch?128:176,touch?416:576);flame.iters=touch?10:14;ready=true;ui('title');$('#load').remove();window.__ready=true;
  // compile the world's shaders while the title is on screen, so the first second of the run is smooth
  if(!MANUAL)setTimeout(()=>{try{if(mode==='title'&&renderer.compileAsync){U.uK.value=1;renderer.compileAsync(scene,cam).catch(()=>{})}}catch(e){}},600)}
boot().catch(e=>{console.error(e);const l=$('#load');if(l)l.innerHTML='<p>Something did not load. Refresh the page to try again.</p>'});
if(!MANUAL)renderer.setAnimationLoop(now=>{const ms=now-last;last=now;pads();if(mode==='run'){quality(ms);hands()}try{frame(ms/1000)}catch(e){if(!frame.said){frame.said=1;console.error(e)}}});
window.__vr={frame,play,start,begin,get run(){return run},get T(){return T},get mode(){return mode},get course(){return course},get camS(){return camS},get song(){return song},sound,flame,cam,ui,take,ownSong,setSong,press,release,finish,store,U,world,post,rabbit,pause,resume,calm};
// a page inside Claude may refresh itself with a newer version: keep the run where it was
try{window.claude?.hot?.snapshot?.(()=>({}))}catch(e){}
