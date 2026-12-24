import*as THREE from'three';
import{analyze,envelopes,makeChart,since,clamp,lerp,smooth}from'./song.js';
import{planMoves,Course,Body}from'./course.js';
import{World,U,SPEC,loadImage,tex,landTex,Mood,moodOf,tintOf}from'./world.js';
import{Post}from'./post.js';
import{Rabbit}from'./rabbit.js';
import{Flame}from'./flame.js';
import{Fx}from'./fx.js';
import{Room}from'./room.js';
import{script,still,AT,START}from'./intro.js';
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
function quality(ms){if(MANUAL)return;perf.n++;perf.s+=Math.min(ms,100);if(perf.n<50)return;const a=perf.s/perf.n;perf.n=perf.s=0;const now=Math.min(q,qMax);if(a>20.5){perf.good=0;if(++perf.bad>=1&&now>.42){q=now*.86;world.thin(.82);if(q<.62&&flame.sh>112){flame.size(112,352);flame.iters=8}size()}}else if(a<11&&now<qMax){if(++perf.good>6){q=Math.min(qMax,now*1.1);perf.good=0;size()}}else perf.good=0}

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
  {const m=s.title.match(/^(.+?)\s+[-–—]\s+(.+)$/);room.label(m?m[2]:s.title,s.by!=='Your song'?s.by:m?m[1]:'')}$('#track').textContent=s.title;$('#by').textContent=s.by;best()}
function best(){const b=store.get('best',{})[song.id];$('#best').textContent=b?`Best run: ${b}% of the light`:''}

// ---------- state
let last=performance.now(),spin=null,mode='load',T=0,run=null,auto=null,tr=0,shot=0,hist=[],camS={x:0,h:0,dip:0,dv:0,fov:0,fl:0,look:0,roll:0},sunA=null,rip=0,lastBeat=-1,secKind='',secN=0,ph=0,lastBar=-1;
const st={R:[1,0,0],U:[0,1,0],T:[0,0,-1],x:0,h:0,ph:0,rate:2,speed:0,vh:0,air:false,airT:0,landT:9,landK:0,lat:0,morph:0,t:0,lope:0};
const ui=m=>{mode=m;if(m==='run'||m==='cut')document.activeElement?.blur?.();document.body.dataset.mode=m};

const por=()=>clamp((1.15-W/H)/.6,0,1);   // how much of a standing phone this picture is
function begin(){const q=por();chart=makeChart(song,course.mv,{X:lerp(6.8,4.1,q),Y:lerp(9.0,10.6,q)});fx.setPipes(chart.tubes,course,nominal,song);fresh()}
let chart=null;
function fresh(){run=new Run(course,chart);run.wAll=Math.max(1,[...run.F.flatMap(f=>f.N),...run.B,...run.P.flatMap(p=>p.B)].reduce((a,n)=>a+n.w,0));T=START;run.t=T;run.body.h=course.ground(course.s(T),0);auto=Q.has('auto')?new Auto(run,{v:+(Q.get('v')||48),late:+(Q.get('late')||0),wob:+(Q.get('wob')||0)}):null;hist=[];fx.sparks=[];fx.bursts=[];fx.dusts=[];camS={dip:0,dv:0,fl:0};U.uRecF.value=U.uRecH.value=0;U.uBloom.value.set(0,9,0,0);sunA=null;lastBeat=-1;lastBar=-1;secKind='';secN=0;drag=null;held.clear();learn={drag:0,draw:0};flame.reset();for(const r of U.uRip.value)r.z=9;mood.go('void',1);st.landT=9;st.poseW=0;ph=0}
async function play(){if(mode==='busy')return;const from=mode;sound.ensure();sound.ctx.resume?.();if(!song.parts){ui('busy');cut.load=.3;try{await readySong(song)}catch(e){console.error(e);ui(from);note('The song did not load. Check the connection and press Play again.',4000);return}}
  sound.load(song.parts||{bed:null},song.trim||0);begin();if(from==='title'){probe();tr=0;steps=[];cut.f0=cut.fill||0;cut.b0=cut.busy||0;cut.fill=cut.busy=0;sound.crackle(.5);ui('cut')}else start()}
function start(){ui('run');rabbit.root.visible=true;post.fin.uniforms.uBars.value=-.1;ph=st.ph;sound.crackle(0);sound.start(START);T=START;run.t=T;run.body.h=course.ground(course.s(T),0)}
function skip(){if(mode==='cut'&&tr<AT.end-.6){flame.reset();sound.play('dash',.2,.8);start()}}
function pause(){if(mode!=='run')return;ui('pause');sound.pause();letGo()}
function resume(){if(mode!=='pause')return;ui('run');sound.resume()}
function home(){sound.stop();sound.ctx?.resume();sound.wind(0,0);ui('title');cut.t0=shot;cut.fill=cut.busy=0;flame.reset();best()}
function finish(){ui('done');resT=run.share;cut.t0=shot;cut.fill=cut.busy=0;sound.crackle(.35);const a=Math.round(run.share*100),B=store.get('best',{}),old=B[song.id]||0;if(a>old&&!auto){B[song.id]=a;store.set('best',B)}
  $('#acc').textContent=a+'%';const on=Math.round(run.on/Math.max(1,run.got)*100);$('#d-line').textContent=(a>=100?'You drank all of the light.':a>=85?`You and ${song.title} were one thing.`:a>=60?'You caught most of the light.':a>=30?'The light is still up there.':'Reach up into the light and draw through it.')+(run.full>2?` ${run.full} of ${run.figs} constellations in full${on>=25?`, ${on}% right on the beat`:''}.`:'');sound.stop();sound.wind(0,0)}

// ---------- hands
// One rule everywhere: the rabbit goes where you point. A finger drags it from wherever it lands, the mouse leads it, keys and sticks push it eight ways.
const KEYS={ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0],ArrowUp:[0,1],KeyW:[0,1],Space:[0,1],ArrowDown:[0,-1],KeyS:[0,-1]},held=new Set();let drag=null,ptr=null,learn={drag:0,draw:0};
const keysNow=()=>{let x=0,y=0;for(const k of held){x+=KEYS[k][0];y+=KEYS[k][1]}return[clamp(x,-1,1),clamp(y,-1,1)]};
const lean=()=>{if(run)[run.kx,run.ky]=keysNow()};
function letGo(){held.clear();drag=null;if(run){run.kx=run.ky=0;run.release()}}
addEventListener('keydown',e=>{if((e.code==='Escape'||e.code==='KeyP')&&mode!=='cut'){if(mode==='run')pause();else if(mode==='pause')resume();return}const d=KEYS[e.code];if(mode==='run'&&d){e.preventDefault();if(e.repeat||auto)return;ptr=null;run.abs=false;held.add(e.code);lean();const[x,y]=keysNow();if(x||y)run.tap(x,y,T)}else if(mode==='cut'&&['Escape','Enter','Space'].includes(e.code)){e.preventDefault();if(tr>.4)skip()}else if(mode==='title'&&e.code==='Enter'&&document.activeElement===document.body)play()});
addEventListener('keyup',e=>{if(held.delete(e.code))lean()});
// how many metres one pixel is, at the distance of the rabbit
const mpp=()=>2*Math.tan(cam.fov*Math.PI/360)*(camS.dist||9)/H;
canvas.addEventListener('pointerdown',e=>{if(mode!=='run'||auto)return;e.preventDefault();try{canvas.setPointerCapture(e.pointerId)}catch(_){}if(e.pointerType==='mouse'){ptr={x:e.clientX,y:e.clientY,down:true};return}if(drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,t0:e.timeStamp,far:0};run.down(T)});
canvas.addEventListener('pointermove',e=>{if(mode!=='run'||auto)return;if(e.pointerType==='mouse'){if(ptr||Math.abs(e.movementX)+Math.abs(e.movementY)>2)ptr={x:e.clientX,y:e.clientY,down:e.buttons>0};return}
  const d=drag;if(!d||d.id!==e.pointerId)return;const L=e.getCoalescedEvents?.()||[],k=mpp()*lerp(1.45,1.75,por());for(const q of L.length?L:[e]){const dx=q.clientX-d.x,dy=q.clientY-d.y;d.x=q.clientX;d.y=q.clientY;d.far+=Math.hypot(dx,dy);run.move(dx*k,-dy*k,T)}learn.drag+=0});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerType==='mouse'){if(ptr)ptr.down=false;return}const d=drag;if(!d||d.id!==e.pointerId)return;drag=null;if(!run)return;
  // a plain tap on a light also counts: the rabbit goes there
  if(d.far<9&&e.timeStamp-d.t0<260&&n==='pointerup'&&run.cur){let b=null,bd=Math.max(70,H*.10);for(const o of run.cur.N)if(run.live(o,T)&&o.p){tmp.copy(o.p).project(cam);const q=Math.hypot((tmp.x*.5+.5)*W-e.clientX,(.5-tmp.y*.5)*H-e.clientY);if(q<bd){bd=q;b=o}}if(b){run.letgo=false;run.queue(b,T);return}}run.release()});
// where the mouse points, on the plane the rabbit moves in
function mouse(t){if(!ptr||auto)return;const f=course.frame(course.s(t),F0);tmp.set(ptr.x/W*2-1,1-ptr.y/H*2,.5).unproject(cam).sub(cam.position);const dn=tmp.x*f.T[0]+tmp.y*f.T[1]+tmp.z*f.T[2],cn=cam.position.x*f.T[0]+cam.position.y*f.T[1]+cam.position.z*f.T[2];if(dn<1e-3)return;tmp.multiplyScalar(-cn/dn).add(cam.position);run.to(tmp.x*f.R[0]+tmp.y*f.R[1]+tmp.z*f.R[2],tmp.x*f.U[0]+tmp.y*f.U[1]+tmp.z*f.U[2]-run.base,ptr.down,t)}
canvas.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('touchmove',e=>{if(mode==='run')e.preventDefault()},{passive:false});
const pad={};function pads(){const g=navigator.getGamepads?.()[0];if(!g)return;const b=i=>g.buttons[i]?.pressed?1:0,S=b(9),A=b(0);let x=b(15)-b(14),y=b(12)-b(13)+(b(0)?1:0);if(Math.hypot(g.axes[0]||0,g.axes[1]||0)>.28){x=clamp((g.axes[0]||0)*1.15,-1,1);y=clamp(-(g.axes[1]||0)*1.15,-1,1)}
  if(run&&mode==='run'&&!auto){const l=Math.hypot(x,y);if(l>.05||pad.l>.05){run.kx=x;run.ky=clamp(y,-1,1);ptr=null;run.abs=false}const an=Math.atan2(y,x);if(l>.7&&(!(pad.l>.7)||Math.abs(Math.atan2(Math.sin(an-pad.an),Math.cos(an-pad.an)))>.6)){run.tap(x,y,T);pad.an=an}pad.l=l}
  if((A&&!pad.a||S&&!pad.s)&&mode==='cut'&&tr>.4)skip();if(A&&!pad.a&&mode==='title')play();if(S&&!pad.s){if(mode==='run')pause();else if(mode==='pause')resume();else if(mode==='title')play()}pad.s=S;pad.a=A}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});addEventListener('blur',()=>{if(run)letGo()});
$('#play').onclick=play;$('#pauseb').onclick=pause;$('#resume').onclick=resume;$('#again2').onclick=()=>{sound.stop();sound.ctx?.resume();play()};$('#home').onclick=$('#home2').onclick=home;
async function take(file){if(!file||mode==='busy')return;const was=mode==='done'?'title':mode==='title'?'title':null;if(!was)return;ui('busy');cut.load=0;note('Listening to your song');try{const ab=await file.arrayBuffer();const s=await ownSong(ab,file.name,p=>{cut.load=p;note(`Listening to your song, ${Math.round(p*100)}%`)});if(s.dur<25)throw new Error('short');setSong(s);songs.own=s;$('#back').hidden=false;note('');ui('title');if(sound.ctx.state==='running')play()}catch(e){console.error(e);ui('title');note(e.message==='short'?'That recording is too short to build a run. Pick a song of at least half a minute.':'That file could not be read. Try an MP3 or WAV file.',6000)}}
// a touch on the record itself also puts a song on it
const pick=()=>{sound.ensure();sound.ctx.resume?.();$('#file').click()},onRec=e=>{const d=tmp.copy(room.rec.position).setFromMatrixPosition(room.rec.matrixWorld).distanceTo(cam.position),r=4.2/(d*Math.tan(cam.fov*Math.PI/360))*H/2;tmp.setFromMatrixPosition(room.rec.matrixWorld).project(cam);return Math.hypot((tmp.x*.5+.5)*W-e.clientX,(.5-tmp.y*.5)*H-e.clientY)<r};
canvas.addEventListener('click',e=>{if(mode==='title'&&onRec(e))pick()});canvas.addEventListener('pointermove',e=>{canvas.style.cursor=mode==='title'&&e.pointerType==='mouse'&&onRec(e)?'pointer':''});
$('#skip').onclick=skip;$('#own').onclick=pick;$('#file').onchange=e=>{take(e.target.files[0]);e.target.value=''};$('#back').onclick=()=>{setSong(songs.first);$('#back').hidden=true};
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();take(e.dataTransfer.files[0])});
let noteTimer;function note(s,ms){clearTimeout(noteTimer);$('#note').textContent=s;$('#note').classList.toggle('on',!!s);if(ms)noteTimer=setTimeout(()=>note(''),ms)}
// two things to learn, one at a time, and only until each has been done once
let hinted='';function hint(k){if(k===hinted)return;hinted=k;const e=$('#hint');if(k)e.textContent=k==='move'?(touch?'Drag to move':'Move with the mouse or the arrow keys'):(touch?'Draw through the lights':'Sweep through the lights');e.classList.toggle('on',!!k)}

// ---------- picture
// a critically damped spring: starts and stops softly, never overshoots
const glide=(n,to,w,dt)=>{const v=n+'V',x=camS[n]??to,e=x-to,a=(camS[v]||0)+w*e,k=Math.exp(-w*dt);camS[n]=to+(e+a*dt)*k;camS[v]=((camS[v]||0)-w*a*dt)*k;return camS[n]};
const FB=[0,0,0,0],F0={},F1={},F2={},FA={},tmp=new V3(),tmp2=new V3(),tmp3=new V3();
const place=(f,x,h,o)=>{const K=U.uK.value,c=U.uCr.value;return o.set(K*(f.p[0]-c.x)+f.R[0]*x+f.U[0]*h,K*(f.p[1]-c.y)+f.R[1]*x+f.U[1]*h,K*(f.p[2]-c.z)+f.R[2]*x+f.U[2]*h)};
const dirv=(f,r,u,t,o)=>o.set(f.R[0]*r+f.U[0]*u+f.T[0]*t,f.R[1]*r+f.U[1]*u+f.T[1]*t,f.R[2]*r+f.U[2]*u+f.T[2]*t);
const leadAt=t=>{const L=song.leadEnv;if(!L)return .4;const x=clamp(t*30,0,L.length-1.01),i=Math.floor(x);return(L[i]+(L[i+1]-L[i])*(x-i))/99};
const envAt=(k,t)=>{const e=song?.env;if(!e){const b=(t-song.t0)/song.beat,s=course.secT(t).kind,on=t>0&&!['intro','break','outro'].includes(s);return k==='bass'?(on?Math.exp(-((b%1)+1)%1*4):.15):(on?.7:.3)}const a=e[k];return a[clamp(Math.round((t+(song.envTrim||0))*60),0,a.length-1)]||0};
// The first seconds: the ground is still the record. From the paws outward the grooves swell into hills and the grass comes up,
// and the record itself rises ahead, the sun of the first bar
let riseK=1;function dawn(t){const a=t-START-.12,F=U.uForm.value,B=song.t0;riseK=clamp((t-(START+.9))/(B+.35-(START+.9)),0,1);riseK=1-(1-riseK)**2.4;U.uRise.value=t<B+1?1:0;if(a>3.4){F.set(1e6,1,0,1);return}const f=Math.max(0,a),d=f*9+f**3*36;F.set(-9+d*1.3,8+d*.42,1,2.6*64)}
function ripple(s,x,w){const r=U.uRip.value[rip++%4];r.set(s,x,0,w)}
const rnd=(a,b)=>a+Math.random()*(b-a);

// follows a moving thing without lagging behind it: the spring also learns how fast the thing itself moves
const track=(n,to,w,dt,sm=30)=>{const p=camS[n+'P']??to,vt=(to-p)/dt;camS[n+'P']=to;const vT=camS[n+'T']=(camS[n+'T']??0)+(clamp(vt,-90,90)-(camS[n+'T']??0))*(1-Math.exp(-dt*sm));let e=(camS[n]??to)-to,ev=(camS[n+'V']??0)-vT;const k=Math.exp(-w*dt),q=ev+w*e;e=(e+q*dt)*k;ev=(ev-w*q*dt)*k;camS[n+'V']=ev+vT;return camS[n]=to+e};
// how far back the page must lie so that every orb of a figure fits on this screen, with the ground still under it
function stageNeed(F,q0){if(!F)return lerp(8,11,q0);const hf=Math.tan((74+q0*9)*Math.PI/360),cx=F.cx*lerp(.6,.85,q0);let mx=0;for(const n of F.N)mx=Math.max(mx,Math.abs(n.x-cx));return clamp(Math.max((mx+1.5)/(hf*W/H),((F.hi+F.lo)/2-.2)/hf,((F.hi-F.lo)/2+2.2)/hf),7.0,14)}
function frameRun(dt){
  T=sound.tick(dt);const t=T;mouse(t);run.ev.length=0;const sub=dt>1/50?2:1;for(let i=0;i<sub;i++){if(auto)auto.step(t-dt+dt*(i+1)/sub,dt/sub);run.update(t-dt+dt*(i+1)/sub,dt/sub)}
  const s=course.s(t),f=course.frame(s,F0),b=run.body,B=song.beat,v=course.v(t),K=run.K,hR=run.H,liq=run.liq,fin=course.kicks[course.kicks.length-1],end=smooth(fin.t+.2,song.dur-.1,t),base=run.base,inP=run.mode==='tube',q0=por();U.uK.value=K;U.uSr.value=s;U.uCr.value.set(...f.p);U.uWorld.value.set(...f.p);U.uTime.value=t+10;
  const bass=envAt('bass',t),bp=(t-song.t0)/B,beatN=Math.floor(bp),bf=bp-beatN,live=t>song.t0-.05&&bp<song.bars*4,E=song.events,sec=course.secT(t),kind=sec.kind.replace(/\d/,''),tS=song.t0+sec.from*4*B,tE=song.t0+sec.to*4*B;
  // each instrument has its own hold on the world
  let kE=0,sE=0,hE=0;{const k=since(E.kick,t);for(let i=0;i<3;i++){const q=E.kick[k-i];U.uKicks.value[i].set(q?t-q[0]:9,q?q[1]*(.45+.75*run.flowS)*soft:0)}if(k>=0)kE=E.kick[k][1]*Math.exp(-(t-E.kick[k][0])*8);const n=since(E.snare,t);if(n>=0){sE=E.snare[n][1]*Math.exp(-(t-E.snare[n][0])*8.5);U.uSnareN.value=n%997}const h=since(E.hat,t);if(h>=0)hE=E.hat[h][1]*Math.exp(-(t-E.hat[h][0])*17)}
  const level={intro:.55,verse:.8,build:.9,drop:1.15,break:.55,outro:.6}[kind]||.8;U.uLevel.value+=(level*(.5+.6*run.flowS)-U.uLevel.value)*Math.min(1,dt*3);U.uSnare.value=sE*(.30+.70*run.flowS)*level*soft;U.uHat.value+=(hE*(.4+.7*run.flowS)-U.uHat.value)*Math.min(1,dt*45);
  U.uBass.value+=(bass-U.uBass.value)*Math.min(1,dt*(bass>U.uBass.value?40:9));U.uBeat.value=Math.max(kE,live?Math.exp(-bf*4.5)*.35:0);U.uFlow.value=run.flowS;U.uSpeed.value=clamp((v*K-34)/86,0,1.15);U.uSpin.value-=dt*3.49;
  // a build holds its breath; the drop lets the light out over everything
  const sg=glide('sg',run.stage*(1-end),run.stage?4.6:3.4,dt);
  const bd=kind==='build'?clamp((t-tS)/(tE-tS),0,1):0,hush=kind==='build'?smooth(tE-.42*B-.12,tE-.06,t):0;U.uBuild.value=bd;U.uDim.value=Math.min(1.5,smooth(0,1,run.dim)*.35+bd*bd*.40+hush*1.15+sg*.44);
  const bar=Math.floor(bp/4);if(live&&bar!==lastBar){if(lastBar>=0){const nd=bar===sec.from&&(kind==='drop'||kind==='break'),ph4=(bar-sec.from)%4===0;if(nd||ph4)U.uDropW.value.set(4,(nd?(kind==='drop'?2.4:1.0):.32+.30*run.flowS)*soft)}lastBar=bar}U.uDropW.value.x+=dt*(260+U.uDropW.value.x*1.1);U.uDropW.value.y*=Math.exp(-dt*1.25);
  if(!sound.spectrum(SPEC)){for(let i=0;i<64;i++){const u=i/63,lo=Math.exp(-u*7)*(kE*230+bass*90),md=Math.exp(-(((u-.42)/.2)**2))*(leadAt(t)*170)*(.6+.4*Math.sin(i*1.7+t*6)),hi=smooth(.55,1,u)*(hE*120+sE*150)*(.5+.5*Math.sin(i*2.9+t*13));SPEC[i]=Math.min(255,Math.max(SPEC[i]*.86,lo+md+hi))}}U.tSpec.value.needsUpdate=true;
  {const c=song.chords,i=c?since(c,t):-1;if(i>=0)mood.harmony(tintOf(c[i][1]),1-Math.exp(-dt*3.2))}
  if(sec!==secKind){secKind=sec;if(kind==='drop'){secN++;if(t>1){camS.fl=1;post.fin.uniforms.uFlash.value=1.1}}}mood.go(moodOf(kind,course.lands[song.sections.indexOf(sec)]),t<.6?1-Math.exp(-dt*3.4*smooth(START+.5,-.2,t)):1-Math.exp(-dt*(kind==='drop'?2.6:.65)));
  dawn(t);
  // the record hangs somewhere ahead and drifts as the land turns; at the very end we fly into it
  {const a=course.frame(Math.min(s+700,course.N-3),FA);let hx=a.p[0]-f.p[0],hz=a.p[2]-f.p[2];if(s>course.N-420){hx=f.T[0];hz=f.T[2]}const az=Math.atan2(hx,-hz);if(sunA===null)sunA=az;let d=az-sunA;d=Math.atan2(Math.sin(d),Math.cos(d));sunA+=d*(1-Math.exp(-dt*.8));const el=.17+.05*run.flowS-.50*(1-riseK);U.uSun.value.set(Math.sin(sunA)*Math.cos(el),Math.sin(el),-Math.cos(sunA)*Math.cos(el));if(end>0){cam.getWorldDirection(tmp);U.uSun.value.lerp(tmp.addScaledVector(cam.up,.16),smooth(0,.75,end)).normalize();U.uDisc.value=lerp(U.uDisc.value,1.9,end**3.2)}}
  const center=dirv(f,run.x,hR+1.2,0,tmp2);{const bi=course.get4(course.bio,s,FB);U.uLeaf.value.setRGB(lerp(lerp(.10,.86,bi[0]),.84,bi[1]),lerp(lerp(.24,.50,bi[0]),.26,bi[1]),lerp(lerp(.04,.62,bi[0]),.03,bi[1]));U.uLeaf2.value.setRGB(lerp(lerp(.45,.98,bi[0]),.95,bi[1]),lerp(lerp(.55,.80,bi[0]),.62,bi[1]),lerp(lerp(.16,.86,bi[0]),.10,bi[1]))}
  // the record in the sky fills with what you drank; a finished figure sends flowers running ahead
  U.uRecF.value+=(run.w1/run.wAll-U.uRecF.value)*Math.min(1,dt*4);U.uRecH.value*=Math.exp(-dt*5);{const w=U.uBloom.value;w.y+=dt;if(w.y>1.6)w.z*=Math.exp(-dt*1.1)}
  const strew=(n,q,up)=>{if(U.uForm.value.x<12)return;for(let i=0;i<n;i++){const a=rnd(0,6.28),r=rnd(.4,1)*q;fx.leaf(dirv(f,run.x+Math.cos(a)*.7,hR+rnd(.2,.8),rnd(-1,1),tmp),dirv(f,Math.cos(a)*r,rnd(.4,1)*up,Math.sin(a)*r*.6,tmp3),rnd(.7,1.3),rnd(.06,.12))}};
  for(const e of run.ev){
    if(e.type==='lift'){camS.push=.7;sound.play('pull',.22,rnd(1.0,1.15),0)}
    else if(e.type==='catch'){const p=e.on?1:.75,n=e.n,at=dirv(f,n.x,base+n.y,0,tmp3).clone();fx.burst(at,(e.full?1.5:1)*(e.on?1.15:.8));if(run.y-run.fy<5)ripple(s,run.x,.4+.5*p);camS.kick=Math.max(camS.kick||0,e.full?1:.55);learn.draw++;U.uRecH.value=Math.max(U.uRecH.value,e.full?1:.45);if(e.full)U.uBloom.value.set(s+4,0,1,0);if(touch)navigator.vibrate?.(e.full?22:9);sound.play('drop',(e.on?.30:.13),1+Math.min(12,n.j*1.6)*.03);
      // the player is part of the band: a stroke is an arpeggio, each orb the next note of the chord
      {const c=song.chords,i=c?since(c,t+.03):-1,N=i>=0&&c[i][2],j=n.f.got-1,pan=clamp(n.x/9,-.6,.6);if(N)sound.note(N[j%N.length]+12*(1+Math.min(2,Math.floor(j/N.length))),.36*p,pan);else sound.note(n.pitch>76?n.pitch:n.pitch+12,.24*p,pan)}
      const lx=clamp(run.lat,-40,40)*.35;for(let i=0;i<9;i++){const a=rnd(0,6.28),q=rnd(4,15);fx.spark(at,dirv(f,Math.cos(a)*q+lx,Math.sin(a)*q,rnd(-3,3),tmp),rnd(.25,.55),rnd(.10,.24))}}
    else if(e.type==='bead'){fx.burst(center,e.tube?.55:.4);const c=song.chords,i=c?since(c,t+.03):-1,N=i>=0&&c[i][2];camS.bn=(camS.bn||0)+1;if(N)sound.note(N[camS.bn%N.length]+24,e.tube?.13:.07,0);if(!e.tube)learn.drag++;for(let i=0;i<3;i++)fx.spark(center,dirv(f,rnd(-7,7),rnd(1,8),rnd(-3,3),tmp),rnd(.2,.4),rnd(.07,.14))}
    else if(e.type==='burst'){spin={t:0,d:run.lat<0?-1:1,n:e.strong?1:.0001,L:Math.min(.8,e.T*.75)};if(e.strong){camS.push=1;sound.play('leap',.36+.05*e.n,rnd(.96,1.1));fx.burst(center,1.9);for(let i=0;i<14;i++){const a=rnd(0,6.28);fx.spark(center,dirv(f,Math.cos(a)*rnd(2,9),rnd(6,20)*(1-.3*Math.abs(Math.cos(a))),rnd(-3,3),tmp),rnd(.35,.7),rnd(.12,.28))}}}
    else if(e.type==='enter'){camS.push=1;sound.play('pull',.46,.72,0);sound.hang(e.p.t1-t,t);fx.burst(center,1.6)}
    else if(e.type==='exit'){for(const h of hist)h.a=0;camS.kick=1;sound.play('dash',.42,.8,0);post.fin.uniforms.uFlash.value=Math.max(post.fin.uniforms.uFlash.value,.55*soft)}
    else if(e.type==='launch'){strew(12,6,8);sound.play('leap',.26+.08*Math.min(2,e.A),rnd(.92,1.04));for(let i=0;i<5;i++)fx.dust(dirv(f,run.x+rnd(-1,1),hR+.4,rnd(-1,1),tmp),dirv(f,rnd(-5,5),rnd(1,5),0,tmp3),rnd(.6,1.1),.4)}
    else if(e.type==='land'){strew(10+Math.round(16*e.k),9,7);st.landT=0;st.landK=e.k;camS.dv-=e.k*3.6;camS.kick=Math.max(camS.kick||0,.4*e.k);ripple(s,run.x,.6+e.k*.8);if(touch&&e.high)navigator.vibrate?.(14);sound.play('land',.20+.26*Math.min(1.2,e.k));for(let i=0;i<7+9*e.k;i++){const a=rnd(0,6.28),q=rnd(4,14);fx.dust(dirv(f,run.x+Math.cos(a)*.8,hR+.3,rnd(-1,2),tmp),dirv(f,Math.cos(a)*q,rnd(1,5),Math.sin(a)*q*.5,tmp3),rnd(.7,1.4),rnd(.3,.6))}}}
  sound.mix(run.flowS,run.dim*.5,t);sound.wind(U.uSpeed.value,run.aloft?1:0);
  // stride: long bounds, a little faster than two a second, tied to the beat
  let rate=2.4;{let q=9;for(const m of[1,4/3,3/2,5/3,2,2/3,1/2,3]){const d=Math.abs(Math.log(m/B/2.42));if(d<q){q=d;rate=m/B}}}st.rate=rate;const p0=ph,aloft=run.aloft;if(!aloft){const want=bp*rate*B-.02;let d=want-ph;d-=Math.round(d);ph+=dt*rate+d*Math.min(1,dt*3)}
  if(!aloft&&liq<.3)for(const q of[.95,.55])if(Math.floor(ph-q)>Math.floor(p0-q)){strew(3,3.5,5)}
  Object.assign(st,{R:f.R,U:f.U,T:f.T,x:run.x,h:hR,ph,speed:v*K*.55,vh:run.vh*.6,air:aloft,lat:run.lat,liq,t:t+10,lope:0,off:null,airT:run.airT,lunge:0,spin:spin&&spin.n>.5?-spin.d*6.28318*(1-(1-clamp(spin.t/spin.L,0,1))**2.2):0});if(spin&&(spin.t+=dt)>spin.L)spin=null;{const e=.6,bk=aloft?0:Math.atan(clamp((course.ground(s,run.x+e)-course.ground(s,run.x-e))/(2*e),-1.4,1.4));camS.bank=(camS.bank||0)+(bk-(camS.bank||0))*(1-Math.exp(-dt*13));st.bank=camS.bank}st.landT+=dt;
  {const g0=course.ground(s-1.4,run.x),g1=course.ground(s+1.4,run.x);st.slope=(g1-g0)/(2.8*K)}
  // where the heart of the rabbit has just been. In the open the stroke hangs around us and drifts slowly back; in a pipe it lies along the pipe
  {const dr=inP?v*K:run.mode==='draw'?1.5:14,l=hist[0];camS.Z=(camS.Z||0)+dr*dt;const L=(l?.L||0)+(l?Math.hypot(run.x-l.x,run.cc-l.c):0)+dr*dt*.4;hist.unshift({t,x:run.x,c:run.cc,H:hR+1.2,Z:camS.Z,L,tb:inP?1:0,a:clamp(liq*1.15-.05,0,1)*(inP?.45:1)});while(hist.length>3&&t-hist[hist.length-1].t>.75)hist.pop()}
  const hp=(e,o)=>{const z=(camS.Z-e.Z);return place(course.frame(Math.max(0,s-z/K),FA),e.x,e.tb?e.H:base+e.c,o)};
  // the liquid body lies along that path, never longer than a few metres
  {const pth=rabbit.u.uPath.value,LB=inP?7.5:clamp(3.4+run.sp*.075,3.4,8.2),pts=[place(course.frame(s+1.3/K,FA),run.x+clamp(run.lat*.02,-.9,.9),hR+1.2+clamp((run.vh)*.012,-.8,.8),new V3())];let acc=0;const cum=[0];for(let i=0;i<hist.length&&acc<LB;i+=1){const p=hp(hist[i],new V3()),d=p.distanceTo(pts[pts.length-1]);if(d<.12)continue;acc+=d;pts.push(p);cum.push(acc)}
    if(acc<LB){const p=pts[pts.length-1].clone();dirv(f,0,0,-(LB-acc),tmp);pts.push(p.add(tmp));cum.push(LB)}let j=0;for(let i=0;i<14;i++){const w=i/13*LB;while(j<cum.length-2&&cum[j+1]<w)j++;const u=clamp((w-cum[j])/((cum[j+1]-cum[j])||1),0,1);pth[i].lerpVectors(pts[j],pts[j+1],u)}
    for(let k=0;k<3;k++){tmp3.copy(pth[0]);for(let i=1;i<13;i++){tmp.copy(pth[i]);pth[i].multiplyScalar(2).add(tmp3).add(pth[i+1]).multiplyScalar(.25);tmp3.copy(tmp)}}rabbit.u.uGirth.value=.62+.24*Math.exp(-run.hitT*9)}
  rabbit.u.uLight.value=1;rabbit.u.uGain.value=.92+.30*(1-U.uNight.value)+.35*Math.exp(-run.hitT*7)+.20*kE;rabbit.update(dt,st);U.uRab.value.copy(rabbit.pos).addScaledVector(tmp.set(...f.U),.5);U.uRabI.value=.75+.55*run.flowS+.45*liq+1.0*Math.exp(-run.hitT*6);

  // ---- camera. Running: low and close. Under a constellation: it steps back and holds still, so there is a steady page to draw on.
  // After the stroke: up with the rabbit, then over it, looking down at the world it falls into. In a pipe: right behind it, inside.
  const cl=calm?.35:1,fg=run.cur||run.last,A=b.air?Math.max(.3,b.tL-b.t0):1,uF=b.air?clamp((t-b.t0)/A,0,1):0,ab=glide('ab',b.air?1:0,9,dt),big=glide('big',b.air?smooth(.75,2.3,A)*(1-end)*(1-sg):0,7,dt),rise=glide('rise',b.air?1-smooth(.22,.60,uF):0,9,dt),fall=glide('fall',b.air?smooth(.42,.92,uF):0,7,dt);
  camS.dv+=(-camS.dip*170-camS.dv*19)*dt;camS.dip+=camS.dv*dt;camS.kick=(camS.kick||0)*Math.exp(-dt*7);camS.push=(camS.push||0)*Math.exp(-dt*6);camS.fl*=Math.exp(-dt*2);
  const kk=glide('kk',camS.kick,20,dt),pu=glide('pu',camS.push,15,dt),sp=U.uSpeed.value,tb=glide('tb',inP?1:0,inP?7:3.2,dt),high=run.mode==='fall'?smooth(1.5,6,run.y-run.fy):0,fa=glide('fa',high,run.mode==='fall'?6:2.9,dt)*(1-tb),y=track('ys',run.y,13,dt);
  const ys=Math.max(y,0),cm=fg?(fg.lo+fg.hi)/2:5.5,sm=glide('cm',cm,3.5,dt),sx=glide('cx',fg?fg.cx:0,3.5,dt);
  {const n1=course.frame(Math.min(s+170,course.N-3),FA),b1=f.R[0]*n1.T[0]+f.R[1]*n1.T[1]+f.R[2]*n1.T[2];if(Math.abs(b1)>.10)camS.bend=-Math.sign(b1);glide('or',(camS.bend||1)*(2.0-q0*1.2)*cl*(1-end)*(1-sg)*(1-tb),2.4,dt)}
  const land=(q,x)=>course.ground(q,x)+course.gapAt(q);
  const bRun=5.7+.4*run.flowS+q0*2.8+big*1.6-end*.6,bStage=glide('need',stageNeed(fg,q0),4,dt)+(camS.fit||0),bFall=lerp(7.2,9.6,q0)+2.0*fa;
  const back=glide('back',lerp(lerp(lerp(bRun,bStage,sg),bFall,fa),lerp(6.4,7.6,q0),tb),6,dt)+(pu*1.0-kk*.5)*cl;
  track('x',lerp(lerp(run.x*lerp(.72,.93,q0),sx*lerp(.6,.85,q0)+run.x*lerp(.14,.05,q0),sg),run.x*.92,Math.max(fa,tb)),lerp(lerp(8,13,q0),5.5,sg),dt);glide('lx',run.x,13,dt);
  // heights: each kind of shot has its own, all of them glued to the arc of the leap so nothing in the picture swims
  const rush=b.air?smooth(18,50,-b.vh):0,bs=track('b',base,26+24*rush,dt,30+60*rush),gB=course.ground(s-2.5,camS.x*.8)+course.gapAt(s-2.5),gr=lerp(lerp(gB,bs,.6),bs,ab);
  const hRun=gr+1.45+q0*1.1+(-.8*rise+2.0*fall)*big+ys*.72,hStage=bs+sm*.92+.6,hFall=bs+ys+lerp(2.8,3.8,q0)+1.0*fa;
  let ht=lerp(lerp(hRun,hStage,sg),hFall,fa);if(tb>.001){const p=run.tube||run.P.filter(p=>p.t0<t).pop();if(p){const tq=clamp(t-back/(K*v),p.t0-.2,p.t1+.05),o=p.off(tq);ht=lerp(ht,nominal(tq)+o[1]+.75,tb);camS.tx=o[0]}}
  let need=-99;for(let i=0;i<4;i++)need=Math.max(need,land(s-back/K+v*.08*i,camS.x)+1.0);track('h',Math.max(ht,need*(1-tb)-99*tb),26+24*rush,dt,30+60*rush);
  const g=course.frame(s-back/K,F1);let ch=camS.h+camS.dip*.6*cl;{const m=(land(s-back/K,camS.x)+land(s-back/K-3,camS.x)+land(s-back/K+3,camS.x))/3+.30,d=ch-m;ch=m+.5*(d+Math.sqrt(d*d+1.4))} /* never touches the ground, never bumps off it */
  const cx=lerp(camS.x,camS.tx??camS.x,tb*.75)+camS.or;place(g,cx,ch,cam.position);
  // where it looks: a direction for each shot, blended
  const L=30+34*sp,sa=s+L/K,ga=(land(sa,0)+land(sa+9,0)+land(sa-9,0))/3;const ly=lerp(lerp(ga,camS.h-1.6,.35)+1.5,lerp(ga+1.5,hR+(7*rise-7.5*fall)*big,ab),(.45+.35*big)*ab)+end*9;track('ly',ly,7,dt);
  place(course.frame(sa,F2),camS.x*.42+camS.lx*.10+camS.or*.10,camS.ly,tmp);const dir=new V3().subVectors(tmp,cam.position).normalize();
  if(sg>.001){dirv(f,camS.x*.7,bs+sm*.92-lerp(4.4,1.6,q0),26,tmp3);dir.lerp(tmp3.sub(cam.position).normalize(),sg)}
  if(fa>.001){dirv(f,run.x*.9,bs+ys*.45-1.0,7,tmp3);dir.lerp(tmp3.sub(cam.position).normalize(),fa)}
  if(tb>.001){const p=run.tube||run.P.filter(p=>p.t0<t).pop();if(p){const tq=t+22/(K*v),o=p.off(tq);place(course.frame(course.s(tq),FA),o[0],nominal(tq)+o[1],tmp3);dir.lerp(tmp3.sub(cam.position).normalize(),tb)}}
  cam.up.set(lerp(g.U[0],f.U[0],.5),lerp(g.U[1],f.U[1],.5),lerp(g.U[2],f.U[2],.5)).normalize();glide('roll',(-clamp(run.lat,-32,32)*lerp(.0026,.0010,sg)-(camS.bank||0)*.24)*cl,7,dt);cam.up.addScaledVector(tmp2.set(...f.R),camS.roll);
  cam.lookAt(tmp.copy(cam.position).add(dir.normalize().multiplyScalar(20)));
  // whatever happens, the rabbit stays in the picture
  {const hf=Math.tan(cam.fov*Math.PI/360);cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();const q=dirv(f,run.x,hR+1.3,0,tmp2).applyMatrix4(cam.matrixWorldInverse);const an=Math.atan2(q.y,Math.max(.5,-q.z)),lo=-Math.atan(hf*lerp(.44-q0*.08,.80,sg)),hi=Math.atan(hf*lerp(.34,.66,sg));const e=an<lo?an-lo:an>hi?an-hi:0;glide('pit',e,14,dt);cam.rotateX(camS.pit);{const lx=Math.atan(hf*W/H*lerp(.55,.42,q0)),ax=Math.atan2(q.x,Math.max(.5,-q.z)),ey=ax>lx?lx-ax:ax<-lx?-lx-ax:0;glide('yw',ey,12,dt);cam.rotateOnWorldAxis(tmp3.copy(cam.up).normalize(),camS.yw)}camS.dist=Math.max(3,-q.z)}
  const fv=lerp(76+q0*10+(10*sp*(.45+.55*run.flowS)-7*bd*bd-5*hush)*cl,74+q0*9,Math.max(sg,fa*.6))+(8*tb+5*pu+3*kk+7*camS.fl+1.5*glide('kf',kE,24,dt))*cl;glide('fov',fv,8,dt);cam.fov=camS.fov;cam.near=.25;cam.far=6000;cam.updateProjectionMatrix();cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();

  // ---- light
  const flowV=dirv(f,0,0,-v*K,new V3()).clone();for(const r of U.uRip.value)r.z+=dt;fx.begin();lights(t,s,f,v,base,dt);fx.showPipes(t,run.tube,dt);
  if(inP&&Math.random()<dt*40)fx.spark(dirv(f,run.x+rnd(-1.6,1.6),hR+1.2+rnd(-1.6,1.6),rnd(4,16),tmp),dirv(f,rnd(-2,2),rnd(-2,2),-30,tmp3),rnd(.25,.45),rnd(.08,.16));
  {const LF=.64,raw=[];for(const e of hist){const g=(t-e.t)/LF;if(g>=1)break;raw.push({p:hp(e,new V3()),a:e.a,l:e.L,g})}const pts=[];const cr=(a,b,c,d,u)=>.5*((2*b)+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u*u*u);for(let i=0;i<raw.length-1&&pts.length<70;i++){const a=raw[Math.max(0,i-1)],b=raw[i],c=raw[i+1],d=raw[Math.min(raw.length-1,i+2)],n=b.p.distanceTo(c.p)>.5?2:1;for(let k=0;k<n;k++){const u=k/n;pts.push({p:new V3(cr(a.p.x,b.p.x,c.p.x,d.p.x,u),cr(a.p.y,b.p.y,c.p.y,d.p.y,u),cr(a.p.z,b.p.z,c.p.z,d.p.z,u)),a:lerp(b.a,c.a,u),l:lerp(b.l,c.l,u),g:lerp(b.g,c.g,u)})}}
    const l0=pts[0]?.l||0,hs=glide('hs',run.mode==='draw'||inP?1:0,run.mode==='draw'||inP?30:9,dt);for(const q of pts){const d=l0-q.l;q.w=(.22+.42*smooth(0,6,d))*(1-.5*q.g);q.a*=smooth(.4,3.6,d)*hs}fx.setTrail(pts,cam)}
  if(liq>.03){const h0=rabbit.u.uPath.value[0],e=liq*(1-.5*tb);tmp.copy(h0).lerp(rabbit.u.uPath.value[1],.55);tmp.addScaledVector(tmp2.subVectors(cam.position,tmp).normalize(),.9);fx.dot(tmp,1.75+.5*Math.exp(-run.hitT*8),e,7,0,0)}rabbit.mesh.material.depthWrite=liq<.12;   // the burning head of the stream
  fx.end(dt,cam,flowV);
  world.update(s);
  flame.update(dt,t+10,cam,rabbit,{back:dirv(f,0,0,-1,new V3()),up:new V3(...f.U),ctr:rabbit.u.uPath.value[4],liq,speed:v*K*.5,lat:clamp(run.lat/46,-1,1),power:(.84+.34*run.flowS+.26*kE)*(1-.25*run.dim),burst:Math.exp(-run.hitT*14)+.5*sE,clear:run.y-run.fy+(b.air?4:0)});flame.view.uniforms.gain.value=(.74+.24*run.flowS)*(1-.72*liq)*(1-.5*tb);
  const fu=post.fin.uniforms;fu.uBoost.value=(sp*.45*(.55+.55*run.flowS)*(1-.72*sg)*(1-.35*fa)*(1-.55*tb)+.45*pu)*cl;fu.uFlash.value=Math.max(fu.uFlash.value*Math.exp(-dt*3.2),kk*.05);fu.uSat.value=1.06-.3*Math.min(1,run.dim+hush);
  const wh=t>song.dur-.75?smooth(song.dur-.75,song.dur,t):0;fu.uFadeC.value.setRGB(.80,.90,1.);fu.uFade.value=wh;
  {const a1=course.frame(s+60/K,FA);place(a1,0,b.air?hR*.6:course.ground(s+60/K,0)+course.gapAt(s+60/K)+2,tmp).project(cam);fu.uC.value.x+=(clamp(tmp.x*.5+.5,.3,.7)-fu.uC.value.x)*Math.min(1,dt*6);fu.uC.value.y+=(clamp(tmp.y*.5+.5,.35,.72)-fu.uC.value.y)*Math.min(1,dt*6);const p=tmp.copy(rabbit.pos).addScaledVector(cam.up,.5);const dz=Math.max(2,-tmp2.copy(p).applyMatrix4(cam.matrixWorldInverse).z);p.project(cam);fu.uM.value.set(p.x*.5+.5,p.y*.5+.5);fu.uMR.value=2.3/(2*dz*Math.tan(cam.fov*Math.PI/360));
   const q=tmp.copy(cam.position).addScaledVector(U.uSun.value,1000);tmp2.copy(q).applyMatrix4(cam.matrixWorldInverse);q.project(cam);const vis=tmp2.z<0?smooth(1.7,.8,Math.max(Math.abs(q.x),Math.abs(q.y))):0;fu.uSunP.value.set(clamp(q.x*.5+.5,-.3,1.3),clamp(q.y*.5+.5,-.3,1.3));fu.uRay.value+=(vis*(.75+.35*U.uBeat.value+.4*run.flowS)*(1-.5*sg)-fu.uRay.value)*Math.min(1,dt*5)}
  hint(auto?'':t>-.4&&t<9&&learn.drag<3&&!run.stage?'move':t>1&&t<40&&learn.draw<4&&run.stage?'draw':'');if(t>=song.dur+.05)finish()}

// The orbs leave the record as stars, then fly down a lane of real space toward the plane the rabbit moves in, always at the same speed.
// Where each will meet it, a ring already waits; the orb fills the ring exactly at its moment. Growing, light on the grass, passing trees: all of it tells when.
const CLOSE=30,LANE=2.25,AHEAD=3.15;
function lights(t,s,f,v,base,dt){const P=new V3(),D=new V3(),Q=new V3(),lit=U.uOrb.value;for(const o of lit)o.w=0;let li=0,over=0;const hf=Math.tan(cam.fov*Math.PI/360),K=run.K;
  const lane=(n,w,x,o)=>{const sO=s+CLOSE*w/K,tO=course.t(sO);const h=lerp(base,nominal(tO),.6*smooth(0,.25,w))+n.y+.13*Math.sin(t*2.3+n.i*1.7);return place(course.frame(sO,FA),x,Math.max(h,course.ground(sO,clamp(x,-14,14))+1.5),o)};
  for(let i=Math.max(0,run.fi-1);i<run.F.length;i++){const F=run.F[i];if(F.t-t>AHEAD)break;let first=true;for(const n of F.N){const w=n.t-t;if(w>AHEAD)break;if(n.st===1)continue;const sd=n.i*.377%1;
      const x=n.x+.09*Math.sin(t*1.7+n.i*2.1),h=Math.max(base+n.y+.13*Math.sin(t*2.3+n.i*1.7),course.ground(s,clamp(n.x,-14,14))+1.4);dirv(f,x,h,0,P);
      if(n.st===-1){const u=(t-n.cT)/.55;if(u<1){P.addScaledVector(dirv(f,0,0,-1,D),v*u*u*.35);fx.dot(P,3.5,(1-u)*(1-u)*.6,0,0,sd)}continue}
      (n.p||(n.p=new V3())).copy(P);
      if(w<.5&&w>-9){Q.copy(P).applyMatrix4(cam.matrixWorldInverse);const z=Math.max(1,-Q.z);over=Math.max(over,Math.abs(Q.x)/(z*hf*cam.aspect)-.84,Math.abs(Q.y)/(z*hf)-.84)}
      if(w>0){lane(n,Math.min(w,LANE),x,Q);let star=smooth(LANE-.25,LANE+.15,w);
        if(w>LANE){const u=(w-LANE)/(AHEAD-LANE);D.subVectors(Q,cam.position);const d1=D.length();D.normalize().lerp(U.uSun.value,smooth(0,1,u)).normalize();Q.copy(cam.position).addScaledVector(D,d1*(1+7*u*u))}
        if(n.st===2){const u=clamp((t-n.qT)/.08,0,1);Q.lerp(P,u*u*(3-2*u))}
        const d=Q.distanceTo(cam.position),a=smooth(AHEAD,AHEAD-.25,w);if(star>0)fx.dot(Q,Math.max(2.4,d*.036),a*star,5,1,sd);if(star<1){fx.dot(Q,3.5,1-star,0,.25*smooth(.6,0,w),sd);if(d>26)fx.dot(Q,d*.030,(1-star)*.55*smooth(26,60,d),5,.6,sd)}
        if(w<LANE&&w>.12&&Math.random()<dt*9)fx.spark(tmp.copy(Q).add(tmp2.set(rnd(-.7,.7),rnd(-.7,.7),rnd(-.7,.7))),dirv(f,rnd(-1,1),rnd(-1,1),16,D),rnd(.3,.5),rnd(.08,.16));
        const near=smooth(1.25,.15,w);if(near>0&&n.st===0){fx.dot(P,1.09,(first?.35+.65*near:.12+.60*near)*smooth(1.25,1.0,w),6,first?1:0);first=false}
        if(li<4&&w<2.0){lit[li].set(Q.x,Q.y,Q.z,.40+.20*smooth(1.,0,w));li++}continue}
      const near=Math.exp(w*6),left=F.end-t,in1=n.st===2?smooth(.4,3.2,Math.hypot(n.x-run.x,n.y-run.cc)):1;fx.dot(P,3.5*(1+.14*near)*(.8+.2*smooth(0,.4,left))*lerp(.45,1,in1),n.st===2?.35+.65*in1:smooth(-.05,.25,left),0,near,sd);if(w>-.35)fx.dot(P,1.09+1.5*(1-Math.exp(w*8)),Math.exp(w*9),6,1);
      if(li<4){lit[li].set(P.x,P.y,P.z,.60);li++}}}
  camS.fit=clamp((camS.fit||0)+(over>0?over*26:-1.2)*dt,0,7);
  // small lights on the ground
  for(let i=Math.max(0,run.bi-1);i<run.B.length;i++){const n=run.B[i],w=n.t-t;if(w>2.2)break;if(w<-.06||n.st===1)continue;const sn=course.s(n.t);place(course.frame(sn,FA),n.x,course.ground(sn,n.x)+course.gapAt(sn)*0+1.0+.12*Math.sin(t*3+n.t*9),P);fx.dot(P,1.7,smooth(2.2,1.6,w),5,.35,n.t%1)}
  // and inside the pipes
  for(const p of run.P){if(p.t0-t>2)break;for(const n of p.B){const w=n.t-t;if(w>2||w<-.05||n.st===1)continue;const o=p.off(n.t),sn=course.s(n.t);place(course.frame(sn,FA),o[0]+n.ox,nominal(n.t)+o[1]+n.oy,P);fx.dot(P,1.6,smooth(2,1.3,w),5,.5,n.t%1)}}}
// the height of the run at each moment (the same for everyone: every leap is written into the land)
function nominal(t){if(!course.nom){const n=Math.ceil((song.dur+5)*60),a=new Float32Array(n),b=new Body(course);for(let k=0;k<n*2;k++){b.step(-1+k/120,1/120,0);if(k%2===0)a[k/2]=b.h}course.nom=a}const x=clamp((t+1)*60,0,course.nom.length-1.01),i=Math.floor(x);return lerp(course.nom[i],course.nom[i+1],x-i)}

// ---- the room, before and after: everything in it follows from one state (intro.js)
let cut={n:0},resT=0;
const coat={n:0,s:0};
function frameRoom(dt){shot+=dt;if(!MANUAL&&rabbit.fur.visible&&rabbit.root.visible){coat.s+=dt;if(++coat.n>=24){const c=rabbit.fur.geometry.instanceCount;if(coat.s/coat.n>.021&&c>4)rabbit.shells(c>8?8:c>5?5:4);coat.n=coat.s=0}}else coat.n=coat.s=0;T+=dt;const q0=por();let S;
  if(mode==='cut'){const t0=tr;tr+=dt;S=script(tr,shot,q0,cut.end,cut.f0,cut.b0);cues(t0,tr);if(tr>=AT.end){start();return false}}
  else{const want=mode==='busy'?.10+.45*(cut.load||0):mode==='done'?resT:0;cut.fill=(cut.fill||0)+(want-(cut.fill||0))*(1-Math.exp(-dt*(mode==='done'?1.6:3)));cut.busy=(cut.busy||0)+((mode==='busy'?1:0)-(cut.busy||0))*(1-Math.exp(-dt*2));S=still(shot,{fill:cut.fill,busy:cut.busy,done:mode==='done',q:q0,lit:0})}
  const b=S.rab,c=S.cam,fu=post.fin.uniforms;U.uTime.value=shot;U.uFlow.value=.45;U.uNight.value=1;U.uBeat.value=0;
  cam.fov=c.f;cam.near=.1;cam.far=600;cam.position.copy(c.p);if(c.shake)cam.position.y+=c.shake*(calm?.3:1);cam.up.copy(c.up||tmp.set(0,1,0));cam.lookAt(c.l);cam.updateProjectionMatrix();cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  rabbit.root.visible=!!b;const fl=S.fl>0;
  if(b){const sn=Math.sin(b.yaw),cs=Math.cos(b.yaw);const TT=[sn,0,-cs],RT=[cs,0,sn];Object.assign(st,{R:RT,U:[0,1,0],T:TT,x:0,h:0,off:b.P,ph:b.ph,rate:b.rate||1,speed:b.speed,vh:b.vh,air:b.air,airT:b.airT,landT:b.landT,landK:b.landK,lat:0,liq:0,t:shot,lope:b.lope,slope:0,spin:0,bank:0,lunge:0,pose:b.pose,poseW:b.poseW});
    const ru=rabbit.u;ru.uLight.value=S.light;ru.uGain.value=1+.8*Math.exp(-S.ring*3);ru.uLamp.value.copy(room.u.uLamp.value).sub(b.P).normalize();ru.uLampI.value=(.25+.85*S.lamp)*(S.dim??1)*S.wood;ru.uCool.value.copy(S.rec.c).sub(b.P).addScaledVector(cam.up,-.6).normalize();ru.uCoolI.value=S.cool*(S.dim??1)*1.15/(1+Math.max(0,b.P.distanceTo(S.rec.c)-9)*.12);ru.uComb.value.set(-TT[0]*.9,-.55,-TT[2]*.9);
    rabbit.update(dt,st);U.uRab.value.copy(rabbit.pos)}
  room.update(dt,shot,S,renderer,rabbit);
  if(fl)flame.update(dt,shot,cam,rabbit,{back:new V3(0,0,1),up:new V3(0,1,0),ctr:rabbit.pos,liq:0,speed:st.speed*.9,lat:0,power:(.9+1.2*Math.exp(-S.ring*3))*S.fl,burst:Math.exp(-S.ring*9)*1.4,clear:0});flame.view.uniforms.gain.value=.8*S.fl;
  fu.uBoost.value=(S.rec.k>1?smooth(1,30,S.rec.k)*.9:0)*(calm?.3:1);fu.uFlash.value=Math.exp(-S.ring*5)*.5*soft;fu.uSat.value=1.04;fu.uRay.value=0;fu.uMR.value=.12;fu.uM.value.set(.5,.35);fu.uC.value.set(.5,.5);fu.uBars.value=S.bars>.001?S.bars:-.1;
  if(mode==='done'){fu.uFadeC.value.setRGB(.80,.90,1.);fu.uFade.value=smooth(1.1,.05,shot-(cut.t0||0))}else{fu.uFadeC.value.setRGB(0,0,0);fu.uFade.value=mode==='title'||mode==='busy'?smooth(1.4,.1,shot-(cut.t0||0)):0}
  return fl}
// the sounds of the scene, each at its moment
const CUES=[[0,()=>{sound.play('swell',.55)}],[AT.enter+.12,()=>paws(9)],[AT.stop-.16,()=>sound.play('land',.10,1.9)],[4.0,()=>chime(0,.16)],[4.95,()=>sound.play('land',.09,2.1)],[5.5,()=>chime(1,.18)],[6.0,()=>chime(2,.20)],[AT.tilt,()=>sound.play('leap',.34,.42)],[AT.leap,()=>{sound.play('leap',.34,.95);sound.play('land',.12,1.6)}],[AT.land,()=>{sound.play('land',.55,.85);sound.play('drop',.30,.8);chime(0,.34);chime(2,.26);chime(3,.22);touch&&navigator.vibrate?.(20)}],[AT.grow+.1,()=>sound.play('rise',.60)]];
const chime=(i,g)=>{const c=song.chords,N=c?.[0]?.[2];if(N)sound.note(N[i%N.length]+12*(1+Math.floor(i/N.length)),g,(i-1)*.2);else sound.play('pearl',g*2,1)};
let steps=[];const paws=n=>{steps=[];for(let i=0;i<n;i++){const u=(i+.5)/n;steps.push([AT.enter+(AT.stop-AT.enter)*(1-Math.pow(1-u,.62)),.035+.10*u])}};
function cues(a,b){for(const[t,f]of CUES)if(t>=a&&t<b)f();for(const p of steps)if(p[0]>=a&&p[0]<b)sound.play('land',p[1],rnd(1.7,2.2),.3*(1-p[1]*7))}
// where the camera of the run will stand at its first moment, seen from the rabbit
function probe(){sound.t=START;frameRun(1/60);const f=course.frame(course.s(START),F0),d=tmp.copy(cam.position).sub(place(f,run.x,run.H,tmp2)),e=v=>new V3(v.x*f.R[0]+v.y*f.R[1]+v.z*f.R[2],v.x*f.U[0]+v.y*f.U[1]+v.z*f.U[2],-(v.x*f.T[0]+v.y*f.T[1]+v.z*f.T[2]));const p=e(d.clone()),dir=e(cam.getWorldDirection(new V3())),up=e(cam.up.clone().normalize());cut.end={r:p.x,u:p.y,b:p.z,dir,up,f:cam.fov};fresh()}

let ready=false;
function frame(dt){if(!ready)return;dt=clamp(dt,0,.1);let fl=true;if(['title','busy','load','cut','done'].includes(mode)){fl=frameRoom(dt);if(mode==='run')return}else if(mode==='run'){frameRun(dt);if(mode!=='run')return}else return;
  if(window.__skip)return;const r=renderer,inRoom=mode!=='run'&&mode!=='pause';r.setRenderTarget(post.main);r.setClearColor(0,1);r.clear();const sc=inRoom?room.scene:scene;if(rabbit.root.parent!==sc)sc.add(rabbit.root);r.render(sc,cam);flame.mesh.visible=fl;if(fl)r.render(over,cam);post.fin.uniforms.uT.value=(T*61)%97;post.render(null)}

// ---------- go
async function boot(){size();const F=document.fonts?.load?.('400 40px Josefin').catch(()=>{});let done=0;const step=p=>{done+=p;$('#bar').style.transform=`scaleX(${Math.min(1,done)})`};const I=async(n,o)=>{const t=tex(await loadImage(BASE+n),o);step(.07);return t};
  const[ld,gs,ta,tb_,nh,ao,cr,ca,s]=await Promise.all([loadImage(BASE+'land.png').then(i=>(step(.08),landTex(i))),I('grass.jpg',{wrap:1,an:touch?4:8}),I('trees_rgb.jpg'),I('trees_a.jpg'),I('ground_nh.jpg',{wrap:1,an:touch?4:8}),I('ground_ao.jpg',{wrap:1,an:4}),I('clouds_rgb.jpg'),I('clouds_a.jpg'),loadFirst().then(x=>(step(.1),x)),rabbit.load(BASE).then(()=>step(.42))]);U.tT.value=ld;U.tGrs.value=gs;U.tTree.value=ta;U.tTreeA.value=tb_;U.tG.value=nh;U.tAO.value=ao;U.tCloud.value=cr;U.tCloudA.value=ca;await F;setSong(s);
  room.scene.add(rabbit.root);flame.size(touch?128:176,touch?416:576);flame.iters=touch?10:14;ready=true;ui('title');$('#load').remove();window.__ready=true;
  // compile the world's shaders while the title is on screen, so the first second of the run is smooth
  if(touch)rabbit.shells(9);
  if(!MANUAL)setTimeout(()=>{try{if(renderer.compileAsync)renderer.compileAsync(room.scene,cam).then(()=>renderer.compileAsync(scene,cam)).then(()=>setTimeout(warm,60)).catch(()=>{})}catch(e){}},500)}
// everything the run needs goes to the graphics card once, unseen, so that the moment the record becomes the world does not stutter
function warm(){if(mode!=='title')return;const c=cam.clone();c.position.set(0,3,8);c.lookAt(0,0,-20);c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert();U.uK.value=1;const F=U.uForm.value,x=F.x,z=F.z;U.uSr.value=40;U.uCr.value.set(...course.frame(40,F0).p);world.update(40);for(const p of fx.pipes)p.m.visible=true;for(const v of[[60,1],[1e6,0]]){F.x=v[0];F.z=v[1];renderer.setRenderTarget(room.sh);renderer.render(scene,c)}F.x=x;F.z=z;for(const p of fx.pipes)p.m.visible=false;
  rabbit.root.visible=true;flame.update(1/60,0,c,rabbit,{back:new V3(0,0,1),up:new V3(0,1,0),ctr:rabbit.pos,liq:0,speed:10,lat:0,power:1,burst:0,clear:0});flame.reset();rabbit.root.visible=false}
boot().catch(e=>{console.error(e);const l=$('#load');if(l)l.innerHTML='<p>Something did not load. Refresh the page to try again.</p>'});
if(!MANUAL)renderer.setAnimationLoop(now=>{const ms=now-last;last=now;pads();if(mode==='run')quality(ms);try{frame(ms/1000)}catch(e){if(!frame.said){frame.said=1;console.error(e)}}});
window.__vr={frame,play,start,skip,get tr(){return tr},room,begin,get run(){return run},get T(){return T},get mode(){return mode},get course(){return course},get camS(){return camS},get song(){return song},sound,flame,cam,ui,take,ownSong,setSong,get ptr(){return ptr},set ptr(v){ptr=v},finish,store,U,world,post,rabbit,pause,resume,calm};
// a page inside Claude may refresh itself with a newer version: keep the run where it was
try{window.claude?.hot?.snapshot?.(()=>({}))}catch(e){}
