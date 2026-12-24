import*as THREE from'three';
import{analyze,envelopes,makeChart,holdX,STEP,clamp,lerp,smooth}from'./song.js';
import{planMoves,Course}from'./course.js';
import{World,U,loadImage,tex,Mood,moodOf}from'./world.js';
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
let W=1,H=1,q=1,qMax=1;const calm={on:store.get('calm',matchMedia('(prefers-reduced-motion:reduce)').matches)};
function size(){W=innerWidth;H=innerHeight;const px=W*H*Math.min(devicePixelRatio||1,2)**2;qMax=Math.min(1,Math.sqrt((touch?1.5e6:2.6e6)/px));const d=Math.min(devicePixelRatio||1,2)*Math.min(q,qMax);const w=Math.max(64,Math.round(W*d)),h=Math.max(64,Math.round(H*d));renderer.setSize(w,h,false);post.size(w,h);room.u.uPx.value=d*1.6;cam.aspect=W/H;cam.updateProjectionMatrix();flame.reset()}
addEventListener('resize',size);
const perf={n:0,s:0,bad:0,good:0};
function quality(ms){if(MANUAL)return;perf.n++;perf.s+=Math.min(ms,100);if(perf.n<50)return;const a=perf.s/perf.n;perf.n=perf.s=0;const now=Math.min(q,qMax);if(a>20.5){perf.good=0;if(++perf.bad>=1&&now>.42){q=now*.86;if(q<.62&&flame.sh>112){flame.size(112,352);flame.iters=8}size()}}else if(a<11&&now<qMax){if(++perf.good>6){q=Math.min(qMax,now*1.1);perf.good=0;size()}}else perf.good=0}

// ---------- the songs
let song=null,course=null,env=null,diff=store.get('diff','normal');
const songs={};
async function decode(ab){sound.ensure();return await sound.ctx.decodeAudioData(ab)}
async function loadFirst(stat){const m=await(await fetch(BASE+'first-light.json')).json();
  const s={id:'first-light',title:m.title,by:'Original track',beat:60/m.bpm,bpm:m.bpm,t0:m.t0,bars:m.bars,dur:m.dur,sections:m.sections.map(x=>({kind:x.name,from:x.from,to:x.to})),onsets:m.melody.map(([t,d,p])=>({t,dur:d,pitch:p,str:1})),head:m.head??0};
  s.files=Promise.all(['first-light-backing.mp3','first-light-lead.mp3'].map(async f=>(await fetch(BASE+f)).arrayBuffer()));songs.first=s;return s}
async function readySong(s){ // decoding needs the audio engine, which browsers wake only after a tap
  if(s.back||MANUAL&&!s.files)return;if(s.files){if(MANUAL){s.env=null;return}const[a,b]=await s.files;const[x,y]=await Promise.all([decode(a),decode(b)]);s.back=x;s.lead=y;s.trim=firstSound(x)-s.head;if(Math.abs(s.trim)>.12)s.trim=0;s.files=null;s.env=envelopes(mono(x),x.sampleRate);s.envTrim=s.trim}}
async function ownSong(ab,name,progress){const b=await decode(ab);const x=mono(b);const a=await analyze(x,b.sampleRate,progress);return{...a,id:'own:'+name,title:name.replace(/\.[^.]+$/,'').replace(/^[0-9a-f]{8}-/,'').replace(/[_]+/g,' ').slice(0,60),by:'Your song',back:b,lead:null,trim:0,env:envelopes(x,b.sampleRate)}}
function setSong(s){song=s;const mv=planMoves(s,calm.on);course=new Course(s,mv);course.mv=mv;course.calm=calm.on;course.diff=diff;world.setCourse(course);U.uSr.value=0;
  $('#track').textContent=s.title;$('#by').textContent=s.by;best()}
function best(){const b=store.get('best',{})[song.id+'|'+diff];$('#best').textContent=b?`Best: ${b.score.toLocaleString('en-US')}, ${b.acc}%`:''}

// ---------- state
let last=performance.now(),mode='load',T=0,run=null,auto=null,tr=0,shot=0,trail=[],camS={x:0,h:0,dip:0,dv:0,fov:0,fl:0,look:0,roll:0},sunA=null,rip=0,lastBeat=-1,secKind='',secN=0,hints={},wordT=0,ph=0;
const st={R:[1,0,0],U:[0,1,0],T:[0,0,-1],x:0,h:0,ph:0,rate:2,speed:0,vh:0,air:false,airT:0,landT:9,landK:0,lat:0,morph:0,t:0,lope:0};
const ui=m=>{mode=m;if(m==='run'||m==='fall')document.activeElement?.blur?.();document.body.dataset.mode=m};

function begin(){if(course.calm!==calm.on||course.diff!==diff)setSong(song);const step=STEP*lerp(1,.64,clamp((1.15-W/H)/.6,0,1)),notes=makeChart(song,course.mv,diff,step);run=new Run(course,notes);run.step=step;auto=Q.has('auto')?new Auto(run,+(Q.get('sd')||0),+(Q.get('skip')||0)):null;trail=[];fx.sparks=[];fx.bursts=[];camS={x:0,h:0,dip:0,dv:0,fov:0,fl:0,roll:0};sunA=null;lastBeat=-1;secKind='';secN=0;flame.reset();for(const r of U.uRip.value)r.z=9;mood.go('night',1);st.landT=9;nominal(0);hud(true)}
async function play(){if(mode==='busy')return;const from=mode;sound.ensure();sound.ctx.resume?.();if(!song.back){ui('busy');note('Loading the song');try{await readySong(song)}catch(e){console.error(e);ui(from);note('The song did not load. Check the connection and press Play again.',4000);return}note('')}
  sound.load(song.back,song.lead,song.trim||0);begin();if(from==='title'||from==='load'){tr=0;ui('fall')}else start()}
function start(){ui('run');sound.start(-2.6);T=-2.6;run.t=T;run.body.h=course.ground(course.s(T),0);camS.h=run.body.h;hints={}}
function pause(){if(mode!=='run')return;ui('pause');sound.pause();for(const d of[-1,0,1])run.release(d,T)}
function resume(){if(mode!=='pause')return;ui('run');sound.resume()}
function home(){sound.stop();sound.ctx?.resume();ui('title');tr=0;flame.reset();best()}
function finish(){ui('done');const a=Math.round(run.accuracy*100),k=song.id+'|'+diff,B=store.get('best',{}),old=B[k],score=Math.round(run.score);const rec=!old||score>old.score;if(rec&&!auto){B[k]={score,acc:a};store.set('best',B)}
  $('#acc').textContent=a+'%';$('#d-title').textContent=song.title;$('#d-line').textContent=run.cnt.miss+run.cnt.early===0?'Every note was yours.':a>=88?'You and the song were one thing.':a>=70?'You found the groove.':a>=45?'The groove is in there. Go again.':'The record is still spinning. Go again.';
  $('#d-score').textContent=score.toLocaleString('en-US');$('#d-best').textContent=rec&&old?'New best':'';for(const g of['perfect','great','good','early','miss'])$('#n-'+g).textContent=run.cnt[g];$('#n-streak').textContent=run.best;$('#ring').style.strokeDashoffset=(1-run.accuracy)*100;sound.stop()}

// ---------- hands
const keyOf=e=>({ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1,ArrowUp:0,KeyW:0,Space:0}[e.code]);
// a press is judged at the moment it happened, not at the next picture
const nowT=e=>MANUAL?T:T+clamp(((e?.timeStamp||performance.now())-last)/1000,-.12,.08);
function press(d,e){if(mode==='run'&&!auto)run.press(d,nowT(e))}
function release(d,e){if(run&&!auto)run.release(d,nowT(e))}
addEventListener('keydown',e=>{if(e.code==='Escape'||e.code==='KeyP'){if(mode==='run')pause();else if(mode==='pause')resume();return}const d=keyOf(e);if(mode==='run'&&d!==undefined){e.preventDefault();if(!e.repeat)press(d,e)}else if((mode==='title')&&(e.code==='Enter')&&document.activeElement===document.body)play()});
addEventListener('keyup',e=>{const d=keyOf(e);if(d!==undefined)release(d,e)});
const ptr=new Map();canvas.addEventListener('pointerdown',e=>{if(mode!=='run')return;e.preventDefault();const u=e.clientX/W,d=u<.37?-1:u>.63?1:0;ptr.set(e.pointerId,d);press(d,e);tapGlow(d)});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(ptr.has(e.pointerId)){release(ptr.get(e.pointerId),e);ptr.delete(e.pointerId)}});
canvas.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('touchmove',e=>{if(mode==='run')e.preventDefault()},{passive:false});
const pad={};function pads(){const g=navigator.getGamepads?.()[0];if(!g)return;const L=g.buttons[14]?.pressed||g.axes[0]<-.5||g.buttons[2]?.pressed||g.buttons[4]?.pressed,R=g.buttons[15]?.pressed||g.axes[0]>.5||g.buttons[1]?.pressed||g.buttons[5]?.pressed,J=g.buttons[12]?.pressed||g.buttons[0]?.pressed||g.axes[1]<-.6,S=g.buttons[9]?.pressed;for(const[k,v,d]of[['l',L,-1],['r',R,1],['u',J,0]]){if(v&&!pad[k]){if(mode==='title'&&k==='u')play();press(d)}if(!v&&pad[k])release(d);pad[k]=v}if(S&&!pad.s){if(mode==='run')pause();else if(mode==='pause')resume();else if(mode==='title')play()}pad.s=S}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});addEventListener('blur',()=>{if(run)for(const d of[-1,0,1])run.release(d,T)});
$('#play').onclick=play;$('#pauseb').onclick=pause;$('#resume').onclick=resume;$('#again').onclick=$('#again2').onclick=()=>{sound.stop();sound.ctx?.resume();play()};$('#home').onclick=$('#home2').onclick=home;
$('#calm').onclick=()=>{calm.on=!calm.on;store.set('calm',calm.on);calmText()};const calmText=()=>{$('#calm').textContent='Calm camera: '+(calm.on?'on':'off');$('#calm').setAttribute('aria-pressed',calm.on)};calmText();
document.querySelectorAll('#diff button').forEach(b=>{b.onclick=()=>{diff=b.dataset.d;store.set('diff',diff);marks();best()}});const marks=()=>document.querySelectorAll('#diff button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.d===diff));marks();
async function take(file){if(!file||mode==='busy')return;const was=mode==='done'?'title':mode==='title'?'title':null;if(!was)return;ui('busy');note('Listening to your song');try{const ab=await file.arrayBuffer();const s=await ownSong(ab,file.name,p=>note(`Listening to your song, ${Math.round(p*100)}%`));if(s.dur<25)throw new Error('short');setSong(s);songs.own=s;$('#back').hidden=false;note('');ui('title')}catch(e){console.error(e);ui('title');note(e.message==='short'?'That recording is too short to build a run. Pick a song of at least half a minute.':'That file could not be read. Try an MP3 or WAV file.',6000)}}
$('#own').onclick=()=>$('#file').click();$('#file').onchange=e=>{take(e.target.files[0]);e.target.value=''};$('#back').onclick=()=>{setSong(songs.first);$('#back').hidden=true};
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();take(e.dataTransfer.files[0])});
let noteTimer;function note(s,ms){clearTimeout(noteTimer);$('#note').textContent=s;$('#note').classList.toggle('on',!!s);if(ms)noteTimer=setTimeout(()=>note(''),ms)}
function hud(force){if(!run)return;const s=Math.round(run.score);if(force||hud.s!==s){hud.s=s;$('#score').textContent=s.toLocaleString('en-US')}const c=run.combo;if(force||hud.c!==c){hud.c=c;const e=$('#combo');e.textContent=c>=5?c:'';e.classList.remove('pop');void e.offsetWidth;if(c>=5)e.classList.add('pop')}if(force||hud.m!==run.mult){hud.m=run.mult;$('#mult').textContent=run.mult>1?'×'+run.mult:''}
  $('#prog').style.strokeDashoffset=100-100*clamp(T/song.dur,0,1);$('#flow').style.strokeDashoffset=100-100*run.flowS}
function word(g){const e=$('#word');e.textContent={perfect:'Perfect',great:'Great',good:'Good',early:'Early',miss:'Missed'}[g]||g;e.className=g;void e.offsetWidth;e.classList.add('on')}
function hint(k,s){if(hints[k])return;hints[k]=true;const e=$('#hint');e.textContent=s;e.classList.add('on');clearTimeout(hint.t);hint.t=setTimeout(()=>e.classList.remove('on'),3400)}
function tapGlow(d){const e=$('#tap');e.style.left=d<0?'0':d>0?'63%':'37%';e.style.width=d?'37%':'26%';e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}

// ---------- picture
// a critically damped spring: starts and stops softly, never overshoots
const glide=(n,to,w,dt)=>{const v=n+'V',x=camS[n]||0,e=x-to,a=(camS[v]||0)+w*e,k=Math.exp(-w*dt);camS[n]=to+(e+a*dt)*k;camS[v]=((camS[v]||0)-w*a*dt)*k};
const F0={},F1={},F2={},FA={},tmp=new V3(),tmp2=new V3();
const place=(f,x,h,o)=>{const K=U.uK.value,c=U.uCr.value;return o.set(K*(f.p[0]-c.x)+f.R[0]*x+f.U[0]*h,K*(f.p[1]-c.y)+f.R[1]*x+f.U[1]*h,K*(f.p[2]-c.z)+f.R[2]*x+f.U[2]*h)};
const envAt=(k,t)=>{const e=song?.env;if(!e){const b=(t-song.t0)/song.beat,s=course.secT(t).kind,on=t>0&&!['intro','break','outro'].includes(s);return k==='bass'?(on?Math.exp(-((b%1)+1)%1*4):.15):(on?.7:.3)}const a=e[k];return a[clamp(Math.round((t+(song.envTrim||0))*60),0,a.length-1)]||0};
function ripple(s,x,w){const r=U.uRip.value[rip++%4];r.set(s,x,0,w)}

function frameRun(dt){
  T=sound.tick(dt);const t=T;if(auto)auto.step(t);run.ev.length=0;const sub=dt>1/50?2:1;for(let i=0;i<sub;i++)run.update(t-dt+dt*(i+1)/sub,dt/sub);
  const s=course.s(t),f=course.frame(s,F0),b=run.body,B=song.beat,v=course.v(t);U.uK.value=run.K;U.uSr.value=s;U.uCr.value.set(...f.p);U.uWorld.value.set(...f.p);U.uTime.value=t+10;
  const bass=envAt('bass',t),all=envAt('all',t),bp=(t-song.t0)/B,beatN=Math.floor(bp),bf=bp-beatN;U.uBass.value+=(bass-U.uBass.value)*Math.min(1,dt*(bass>U.uBass.value?40:9));U.uAll.value=all;U.uBeat.value=t>song.t0-.05&&bp<song.bars*4?Math.exp(-bf*5):0;U.uFlow.value=run.flowS;U.uSpeed.value=clamp((v*run.K-20)/38,0,1.15);U.uDim.value=smooth(0,1,run.dim)*.8;U.uSpin.value-=dt*3.49;
  const sec=course.secT(t);if(sec!==secKind){secKind=sec;if(sec.kind.startsWith('drop')){secN++;if(t>1){camS.fl=1;post.fin.uniforms.uFlash.value=1}}}mood.go(moodOf(sec.kind,secN),1-Math.exp(-dt*(sec.kind.startsWith('drop')?2.6:.55)));
  // sun: always somewhere ahead, drifting as the road turns
  {const a=course.frame(Math.min(s+520,course.N-3),FA);let hx=a.p[0]-f.p[0],hz=a.p[2]-f.p[2];if(s>course.N-300){hx=f.T[0];hz=f.T[2]}const az=Math.atan2(hx,-hz);if(sunA===null)sunA=az;let d=az-sunA;d=Math.atan2(Math.sin(d),Math.cos(d));sunA+=d*(1-Math.exp(-dt*.7));const el=.17+.05*run.flowS+.16*smooth(.93,1,t/song.dur);U.uSun.value.set(Math.sin(sunA)*Math.cos(el),Math.sin(el),-Math.cos(sunA)*Math.cos(el))}
  // events → light and sound
  const center=tmp2.set(f.R[0]*run.x+f.U[0]*(b.h+1.3),f.R[1]*run.x+f.U[1]*(b.h+1.3),f.R[2]*run.x+f.U[2]*(b.h+1.3));
  for(const e of run.ev){if(e.type==='dash'){camS.dash=1;sound.play('dash',.34,.92+Math.random()*.16,e.dir*.4)}
    else if(e.type==='hit'){word(e.g);const p=e.g==='perfect'?1:e.g==='great'?.75:.5;fx.burst(center);ripple(s,run.x,.55+.6*p);camS.kick=Math.max(camS.kick||0,p);sound.play('pearl',.16*p,1,e.n.d*.3);const n=Math.round(5+7*p);for(let i=0;i<n;i++){const a=Math.random()*6.28,q=4+Math.random()*9;tmp.set(f.R[0]*Math.cos(a)*q+f.U[0]*Math.sin(a)*q,f.R[1]*Math.cos(a)*q+f.U[1]*Math.sin(a)*q,f.R[2]*Math.cos(a)*q+f.U[2]*Math.sin(a)*q);fx.spark(center,tmp,.35+Math.random()*.4,.28+Math.random()*.3)}}
    else if(e.type==='launch'||e.type==='leap'){sound.play('leap',.3,.95+Math.random()*.1);st.airT=0}
    else if(e.type==='land'){st.landT=0;st.landK=e.k;camS.dv-=e.k*2.1;ripple(s,run.x,.5+e.k*.6);sound.play('land',.16+.2*Math.min(1,e.k));if(e.k>.7)for(let i=0;i<8;i++){const a=Math.random()*6.28,q=5+Math.random()*7;tmp.set(f.R[0]*Math.cos(a)*q+f.U[0]*(1+Math.random()*4),f.R[1]*Math.cos(a)*q+f.U[1]*(1+Math.random()*4),f.R[2]*Math.cos(a)*q+f.U[2]*(1+Math.random()*4));fx.spark(center,tmp,.4,.3)}}
    else if(e.type==='miss'&&t>0)word('miss')}
  sound.colour(song.lead?(run.dim>.5?.14:1):1,run.dim<.55);
  // stride: one bound to a beat (or two when the song is slow), paws down on it
  const per=1/B,rate=per>3.0?per/2:per<1.55?per*2:per;st.rate=rate;if(!b.air){const want=bp*(rate*B)-.02;let d=want-ph;d-=Math.round(d);ph+=dt*rate+d*Math.min(1,dt*4)}
  Object.assign(st,{R:f.R,U:f.U,T:f.T,x:run.x,h:b.h,ph,speed:v*run.K,vh:b.vh,air:b.air,lat:run.lat,morph:run.morph,t:t+10,lope:0,off:null});st.airT=b.air?b.airT:0;st.landT+=dt;
  {const g0=course.ground(s-1.2,run.x),g1=course.ground(s+1.2,run.x);st.slope=(g1-g0)/(2.4*run.K)}
  st.spin=run.hitT<.45&&run.dT<.6?-run.dir*2*Math.PI*(1-(1-clamp(run.dT/.42,0,1))**2.2):0;if(st.spin&&Math.abs(st.spin)>6.27)st.spin=0;
  rabbit.u.uLight.value=1;rabbit.u.uGain.value=1.05+.5*Math.exp(-run.hitT*7);rabbit.update(dt,st);U.uRab.value.copy(rabbit.pos).addScaledVector(tmp.set(...f.U),.3);U.uRabI.value=.8+.7*run.flowS+1.6*Math.exp(-run.hitT*6);
  // camera: rides the same rail a little behind; its height and side follow softly, never its shake
  const k=(a)=>1-Math.exp(-dt*a),cl=calm.on?.35:1,por=clamp((1.15-W/H)/.6,0,1);glide('x',run.x*lerp(.74,.95,por),11,dt);glide('lx',run.x,16,dt);glide('kk',camS.kick||0,20,dt);const gr=course.ground(s,run.x),clr=b.h-gr;const base=course.ground(s-3,camS.x*.8);const hT=lerp(base,gr,.5)+clr*.90;glide('h',hT,b.air?16:11.5,dt);camS.air=(camS.air||0)+(smooth(1.5,11,clr)-(camS.air||0))*k(5);camS.dv+=(-camS.dip*150-camS.dv*17)*dt;camS.dip+=camS.dv*dt;camS.kick=(camS.kick||0)*Math.exp(-dt*7);camS.dash=(camS.dash||0)*Math.exp(-dt*8);camS.fl*=Math.exp(-dt*2.2);
  const back=(7.6+1.0*run.flowS+por*4.2-camS.kk*.8*cl)/run.K,up=3.35+por*2.0+clr*.05;const g=course.frame(s-back,F1);let ch=camS.h+up+camS.dip*.5*cl;ch=Math.max(ch,course.ground(s-back,camS.x)+2.2);place(g,camS.x,ch,cam.position);
  const a=course.frame(s+15/run.K,F2);place(a,camS.x*lerp(.72,.86,por)+camS.lx*.10,camS.h+1.5-por*.6-camS.air*3.2,tmp);
  cam.up.set(lerp(g.U[0],f.U[0],.6),lerp(g.U[1],f.U[1],.6),lerp(g.U[2],f.U[2],.6)).normalize();{const U3=cam.up;const ro=-run.lat*.0011*cl;glide('roll',ro,11,dt);U3.addScaledVector(tmp2.set(...f.R),camS.roll)}
  cam.lookAt(tmp);
  // keep the rabbit in the lower middle of the picture through dives, loops and big air
  {const hf=Math.tan(cam.fov*Math.PI/360);cam.updateMatrixWorld();const q=tmp2.set(f.R[0]*run.x+f.U[0]*(b.h+1.4),f.R[1]*run.x+f.U[1]*(b.h+1.4),f.R[2]*run.x+f.U[2]*(b.h+1.4)).applyMatrix4(cam.matrixWorldInverse.copy(cam.matrixWorld).invert());const an=Math.atan2(q.y,-q.z),lo=-Math.atan(hf*(.46-por*.12)),hi=Math.atan(hf*.10);const e=an<lo?an-lo:an>hi?an-hi:0;glide('pit',e,8,dt);cam.rotateX(camS.pit)}
  const fv=60+por*12+(13*U.uSpeed.value*(.4+.6*run.flowS)+5*camS.kk+5*camS.fl)*cl;if(!camS.fov)camS.fov=fv;glide('fov',fv,12,dt);cam.fov=camS.fov;cam.near=.3;cam.far=6000;cam.updateProjectionMatrix();cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  // orbs, rings, ribbons
  const flowV=new V3(-f.T[0],-f.T[1],-f.T[2]).multiplyScalar(v*run.K);for(const r of U.uRip.value)r.z+=dt;fx.begin();orbs(t,s,f,v);
  {const m=run.morph;trail.unshift({s,x:run.x,h:b.h+1.15,a:clamp(.05+.75*Math.exp(-run.dT*4.5)+.5*m+(b.air?.32:0),0,.85),w:.16+.26*m+.14*Math.exp(-run.dT*6)});if(trail.length>54)trail.pop();let n=trail.length;const pts=[];for(let i=0;i<n;i++){const q=trail[i];if(s-q.s>30)break;const fr=course.frame(q.s,FA);pts.push({p:place(fr,q.x,q.h,new V3()),a:q.a*(1-i/54)*(i<2?.4:1)*smooth(back*run.K-1.5,back*run.K*.35,(s-q.s)*run.K),w:q.w*(1-.6*i/54)})}fx.setTrail(pts,cam)}
  fx.end(dt,cam,flowV);
  U.uSr.value=s;world.update(s);
  flame.update(dt,t+10,cam,rabbit,{back:tmp.set(-f.T[0],-f.T[1],-f.T[2]).clone(),up:new V3(...f.U),speed:v*run.K,lat:clamp(run.lat/46,-1,1),power:(.86+.36*run.flowS)*(1-.25*run.dim),burst:Math.exp(-run.hitT*14),clear:clr});flame.view.uniforms.gain.value=.95+.35*run.flowS;
  const fu=post.fin.uniforms;fu.uBoost.value=(U.uSpeed.value*(.15+.55*run.flowS)+.35*camS.dash*.5)*cl;fu.uFlash.value=Math.max(fu.uFlash.value*Math.exp(-dt*3.2),camS.kick*.10);fu.uSat.value=1.14-.45*U.uDim.value;fu.uFadeC.value.setRGB(.62,.80,1.);fu.uFade.value=t<-1.2?smooth(-1.2,-2.6,t):t>song.dur-.4?smooth(song.dur-.4,song.dur+1.0,t):0;{const p=tmp.copy(rabbit.pos).project(cam);fu.uC.value.set(lerp(.5,p.x*.5+.5,.6),lerp(.5,p.y*.5+.5,.6))}
  // hints, the first time each thing appears
  const nx=run.N[run.cur];if(nx&&t>-1){const w=nx.t-t;if(w<2.0&&nx.d)hint('d',touch?'Tap left or right as an orb reaches the ring':'← → as an orb reaches the ring');if(w<1.6&&!nx.d)hint('u',touch?'Tap the middle to leap':'↑ to leap');if(w<1.6&&nx.hold)hint('h','Hold to ride the ribbon')}
  hud();if(t>song.dur+1.0)finish()}

function orbs(t,s,f,v){const N=run.N,see=Math.min(3.0,1.9+30/v*.8),rx=run.x,b=run.body;let next=null,nl=null,nr=null,nu=null;
  const pos=(n,o)=>{const dt=n.t-t,sn=course.s(n.t);const sw=q=>{const f=smooth(.40,1.9,q);return f*Math.sqrt(f)};const far=sw(dt);let x=n.x+run.offS+n.d*far*28,gh=course.ground(sn,clamp(x,-14,14));if(n.h0===undefined)n.h0=nominal(n.t);let h=Math.max(gh+1.25,n.h0+1.25);h=lerp(h,Math.max(h,b.h+1.25),1-smooth(.0,.35,dt));h+=n.d?far*9:1.9+far*9;h+=.12*Math.sin(t*3+n.i);
    // its comet tail: where it was a moment ago
    if(far>.004&&n.st<1&&dt<see-.15){const g=sw(dt+.16)-far;fx.strip(sn,x,sn,x+n.d*g*28,0,0,h,h+g*9,.30,Math.min(1,g*7)*smooth(see,see-.6,dt)*.8,0,false)}
    n.px=x;n.ph=h;n.ps=sn;return place(course.frame(sn,FA),x,h,o)};
  const p=new V3();for(let i=Math.max(0,run.cur-4);i<N.length;i++){const n=N[i],dt=n.t-t;if(dt>see)break;
    const fade=smooth(see,see-.5,dt);const big=n.hold?.92:.80;
    if(n.st===1&&n!==run.hold){const u=Math.max(0,(t-n.cT)/.13);if(u<1&&n.ax!==undefined){const e=1-(1-u)**2;p.set(0,0,0);const x=lerp(n.ax,rx,e),h=lerp(n.ah,b.h+1.25,e),fr=course.frame(s+n.as*(1-e),FA);place(fr,x,h,p);fx.dot(p,big*3.1*(1-.45*u),1-u*.5,0,1.4*(1-u),i)}continue}
    if(n.st===1)continue;
    pos(n,p);if(n.st===-1){const u=(t-n.t)/.5;if(u<1)fx.dot(p,big*3.1*(1+.3*u),(1-u)*.5,0,0,i);continue}
    n.ax=n.px;n.ah=n.ph;n.as=n.ps-s;const near=1-smooth(0,.45,Math.abs(dt));fx.dot(p,big*3.1*(1+.10*near+.75*smooth(.5,2.2,dt)),fade,0,near*.55,i);
    if(n.st===0&&dt>-.16){if(!next)next=n;if(n.d<0&&!nl)nl=n;if(n.d>0&&!nr)nr=n;if(!n.d&&!nu)nu=n}
    const pr=N[i-1];if(n.link&&pr&&pr.st===0&&pr.px!==undefined&&pr.t>t-.05)fx.strip(pr.hold?course.s(pr.t+pr.hold):pr.ps,pr.px,n.ps,n.px,0,0,pr.ph,n.ph,.085,fade*.5*(1-smooth(.5,1.2,dt)),0,false)}
  for(let i=Math.max(0,run.cur-3);i<N.length;i++){const n=N[i];if(!n.hold)continue;if(n.t-t>see)break;if(n.st===-1&&t>n.t+.5||n.t+n.hold<t-.05||n.end)continue;const live=n===run.hold,u=live?clamp((t-n.t)/n.hold,0,1):n.st===1?1:0;if(n.st===1&&!live&&t>n.t+.05)continue;const s0=course.s(n.t),s1=course.s(n.t+n.hold);const h0=nominal(n.t)+1.05,h1=nominal(n.t+n.hold)+1.05;fx.strip(s0,n.x+run.offS+(live?0:n.d*smooth(.42,1.7,n.t-t)*3),s1,n.x+run.offS+(live?0:n.d*smooth(.42,1.7,n.t-t)*3),n.amp,n.wave,h0,h1,live?.62:.46,(n.st===-1?.25:1)*smooth(see,see-.5,n.t-t),u,true)}
  // rings beside the rabbit: where the next orb of each side will be when it is time
  const ring=(n,d)=>{const near=n?1-smooth(.0,.9,n.t-t):0,on=run.keys[d]?.6:0,w=n?1-smooth(1.1,1.8,n.t-t):0;const a=Math.max(.16*(t>0?1:0),.85*w);let x=run.lane+run.off+d*run.step,h;if(run.hold)x=rx+d*run.step;if(n)x=lerp(x,n.x+run.offS,smooth(1.2,.4,n.t-t));if(Math.abs(x)>13.5)return;const gh=course.ground(s,x);h=Math.max(gh,b.h)+1.25+(d?0:3.15);if(!d)x=rx;place(f,x,h,p);if(d||n)fx.dot(p,1.42,a*(d?1:w)*.8,1,Math.max(on,near*near*.6));if(n&&n===next&&n.t-t<.95&&n.t>t-.05){const c=clamp((n.t-t)/.95,0,1);fx.dot(p,1.08+1.9*c,smooth(1,.72,c)*.8,2)}if(!d&&n)fx.dot(p,1.0,w*.9,5,near)};
  if(t<song.dur-1){ring(nl,-1);ring(nr,1);ring(nu,0)}}
// where a perfect run would be at each moment (for the height of the orbs)
function nominal(t){if(!course.nom){const n=Math.ceil((song.dur+4)*60),a=new Float32Array(n),r=new Run(course,course.nomNotes||makeChart(song,course.mv,diff));let i=0;const D=1/120;for(let k=0;k<n*2;k++){const q=-1+k*D;while(i<r.N.length&&q>=r.N[i].t){const m=r.N[i++];r.press(m.d,q);if(!m.hold)r.release(m.d,q)}r.ev.length=0;r.update(q,D);if(k%2===0)a[k/2]=r.body.h}course.nom=a}const x=clamp((t+1)*60,0,course.nom.length-1.01),i=Math.floor(x);return lerp(course.nom[i],course.nom[i+1],x-i)}

function frameRoom(dt){T+=dt;shot+=dt;const go=mode==='fall'?clamp(tr/1.55,0,1):0;if(mode==='fall')tr+=dt;const L=room.update(shot,dt,go,cam,W/H);cam.matrixWorldInverse.copy(cam.matrixWorld).invert();ph+=dt*lerp(1.75,2.6,go);const li=mode==='fall'?smooth(0,.75,tr):0;
  Object.assign(st,{R:L.R,U:L.U,T:L.T,x:0,h:0,off:L.P,ph,rate:1.75,speed:lerp(13,34,go),vh:0,air:false,airT:0,lat:0,morph:0,t:shot,lope:1-go,slope:0,spin:0});st.landT+=dt;rabbit.u.uLight.value=li;rabbit.u.uGain.value=1;rabbit.u.uLamp.value.copy(room.u.uLamp.value).sub(L.P).normalize();U.uTime.value=shot;U.uFlow.value=.3;rabbit.update(dt,st);
    const fu=post.fin.uniforms;fu.uBoost.value=go*1.2;fu.uFlash.value=go*go;fu.uSat.value=1.06;fu.uFadeC.value.setRGB(.62,.80,1.);fu.uFade.value=mode==='fall'?smooth(1.05,1.55,tr):Math.max(0,1-shot/1.2)*0;fu.uC.value.set(.5,.45);if(mode==='fall'&&tr>=1.55)start();return false}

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
if(!MANUAL)renderer.setAnimationLoop(now=>{const ms=now-last;last=now;pads();if(mode==='run')quality(ms);try{frame(ms/1000)}catch(e){if(!frame.said){frame.said=1;console.error(e)}}});
window.__vr={frame,play,start,begin,get run(){return run},get T(){return T},set T(v){T=v;sound.t=v},get mode(){return mode},get course(){return course},get song(){return song},sound,flame,cam,ui,take,ownSong,setSong,press,release,finish,store,U,world,post,rabbit,pause,resume,calm};
// a page inside Claude may refresh itself with a newer version: keep the run where it was
try{window.claude?.hot?.snapshot?.(()=>({}))}catch(e){}
