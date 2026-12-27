import*as THREE from'three';
import{analyze,envelopes,since,shapeOf,LEVELS,clamp,lerp,smooth}from'./song.js';
import{makeChart,SlabView,addPlatforms,LEAD}from'./slabs.js';
import{findVoice}from'./voice.js';
import{planMoves,Course}from'./course.js';
import{World,U,SPEC,loadImage,tex,landTex,Mood,moodOf,tintOf,LEAF}from'./world.js';
import{Post}from'./post.js';
import{Rabbit}from'./rabbit.js';
import{Flame}from'./flame.js';
import{Fx}from'./fx.js';
import{Room}from'./room.js';
import{script,still,AT,START,AGAIN,DAWN}from'./intro.js';
import{Sound,firstSound,mono}from'./audio.js';
import{Run,Auto,FEET}from'./run.js';
import{Roads}from'./roads.js';

const $=s=>document.querySelector(s),Q=new URLSearchParams(location.search),MANUAL=Q.has('manual'),BASE='assets/',V3=THREE.Vector3;
const store={get(k,d){try{return JSON.parse(localStorage.getItem('vr.'+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem('vr.'+k,JSON.stringify(v))}catch(e){}}};
const canvas=$('#c'),touch=matchMedia('(pointer:coarse)').matches;
let renderer;try{renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:MANUAL})}catch(e){$('#load').innerHTML='<p>This browser can’t draw the game. Try the latest Chrome, Edge or Safari.</p>';throw e}
renderer.autoClear=false;renderer.outputColorSpace=THREE.LinearSRGBColorSpace;renderer.setPixelRatio(1);
renderer.debug.onShaderError=(gl,p,v,f)=>{const m=[gl.getProgramInfoLog(p),gl.getShaderInfoLog(v),gl.getShaderInfoLog(f)].join('\n');console.error('shader',m)};
const scene=new THREE.Scene(),over=new THREE.Scene(),hero=new THREE.Scene(),cam=new THREE.PerspectiveCamera(66,1,.3,6000);
const world=new World(scene),post=new Post(renderer,MANUAL?4:touch?2:4),fx=new Fx(scene),roads=new Roads(scene),slabs=new SlabView(U),room=new Room(),rabbit=new Rabbit(),flame=new Flame(renderer,post.q),mood=new Mood(),sound=new Sound();sound.fake=MANUAL;over.add(flame.mesh);

// ---------- size and quality
let W=1,H=1,q=1,qMax=1;const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,soft=calm?.25:1;
function size(){W=innerWidth;H=innerHeight;const px=W*H*Math.min(devicePixelRatio||1,2)**2;qMax=Math.min(1,Math.sqrt((touch?1.5e6:2.6e6)/px));const d=Math.min(devicePixelRatio||1,2)*Math.min(q,qMax);const w=Math.max(64,Math.round(W*d)),h=Math.max(64,Math.round(H*d));renderer.setSize(w,h,false);post.size(w,h);room.u.uPx.value=d*1.6;cam.aspect=W/H;cam.updateProjectionMatrix();flame.reset()}
addEventListener('resize',()=>{size();if(mode==='title')prep(600)});
const perf={n:0,s:0,bad:0,good:0};
function quality(ms){if(MANUAL||dw||T<4)return;perf.n++;perf.s+=Math.min(ms,100);if(perf.n<50)return;const a=perf.s/perf.n;perf.n=perf.s=0;const now=Math.min(q,qMax);if(a>20.5){perf.good=0;if(++perf.bad>=1&&now>.42){q=now*.86;world.thin(.82);if(q<.62&&flame.sh>112){flame.size(112,352);flame.iters=8}size()}}else if(a<11&&now<qMax){if(++perf.good>6){q=Math.min(qMax,now*1.1);perf.good=0;size()}}else perf.good=0}

// ---------- the songs
let song=null,course=null,env=null;
const songs={};
async function decode(ab){sound.ensure();return await sound.ctx.decodeAudioData(ab)}
// the first song is unpacked while the title is on screen, without waking the audio engine
const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;async function decodeEarly(ab){return await new Promise((ok,no)=>{const p=new OAC(2,1,44100).decodeAudioData(ab,ok,no);p?.catch?.(no)})}
async function loadFirst(stat){const m=await(await fetch(BASE+'first-light.json')).json();
  const s={id:'first-light',title:m.title,by:'Original track',beat:60/m.bpm,bpm:m.bpm,t0:m.t0,bars:m.bars,dur:m.dur,sections:m.sections.map(x=>({kind:x.name,from:x.from,to:x.to})),onsets:m.melody.map(([t,d,p])=>({t,dur:d,pitch:p,str:1})),head:m.head??0,events:m.events,chords:m.chords,leadEnv:m.leadEnv,voice:m.melody.map(([t,d,p])=>({t,d,p,g:.8}))};
  s.files=Promise.all(['bed','drums-lead','shine'].map(async f=>(await fetch(BASE+'first-light-'+f+'.mp3')).arrayBuffer()));songs.first=s;return s}
async function readySong(s){ // decoding needs the audio engine, which browsers wake only after a tap
  if(s.parts||MANUAL&&!s.files)return;if(s.busy)return s.busy;if(s.files){if(MANUAL){s.env=null;return}return s.busy=(async()=>{const fs=await s.files;let P;try{P=await Promise.all(fs.map(f=>decodeEarly(f.slice(0))))}catch(e){P=await Promise.all(fs.map(f=>decode(f.slice(0))))}const[x,y,z]=P;s.parts={bed:x,dl:y,shine:z};s.trim=firstSound(x)-s.head;if(Math.abs(s.trim)>.12)s.trim=0;s.files=null;s.env=envelopes(mono(x),x.sampleRate);s.envTrim=s.trim})().finally(()=>{s.busy=null})}}
async function ownSong(ab,name,progress){const b=await decode(ab);const x=mono(b),env=envelopes(x,b.sampleRate);const a=await analyze(x,b.sampleRate,p=>progress(p*.35));
  // the voice comes out of the recording and gets a track of its own; together the two are exactly the song again
  const L=b.getChannelData(0),R=b.numberOfChannels>1?b.getChannelData(1):L,v=await findVoice(L,R,b.sampleRate,{split:true,tick:p=>progress(.35+.65*p)});const lead=sound.ctx.createBuffer(1,L.length,b.sampleRate);lead.copyToChannel(v.lead,0);
  return{...a,voice:v.notes.map(({t,d,p,g,c})=>({t,d,p,g,c})),id:'own:'+name,title:name.replace(/\.[^.]+$/,'').replace(/^[0-9a-f]{8}-/,'').replace(/[_]+/g,' ').slice(0,60),by:'Your song',parts:{bed:b,lead},trim:0,env}}
function setSong(s){song=s;course=new Course(s,planMoves(s));addPlatforms(s,course);world.setCourse(course);roads.build(course);U.uSr.value=0;
  {const m=s.title.match(/^(.+?)\s+[-–—]\s+(.+)$/);room.label(m?m[2]:s.title,s.by!=='Your song'?s.by:m?m[1]:'')}$('#track').textContent=s.title;$('#by').textContent=s.by;best();made='';prep()}
const bkey=()=>song.id+'@'+LEVELS[level].name;
function best(){const b=store.get('duo1',{})[bkey()];$('#best').textContent=b?`Best on ${LEVELS[level].name}: ${b}%`:''}

// ---------- state
let last=performance.now(),spin=null,mode='load',T=0,run=null,auto=null,tr=0,shot=0,hist=[],camS={x:0,h:0,dip:0,dv:0,fov:0,fl:0,look:0,roll:0},sunA=null,rip=0,lastBeat=-1,secKind='',secN=0,ph=0,lastBar=-1;
let level=clamp(+(Q.get('level')??store.get('level',1)),0,2),rw=null,beatT=9;
const st={R:[1,0,0],U:[0,1,0],T:[0,0,-1],x:0,h:0,ph:0,rate:2,speed:0,vh:0,air:false,airT:0,landT:9,landK:0,lat:0,morph:0,t:0,lope:0};
const ui=m=>{mode=m;if(m==='run'||m==='cut')document.activeElement?.blur?.();document.body.dataset.mode=m};

const por=()=>clamp((1.15-W/H)/.6,0,1);   // how much of a standing phone this picture is
let made='';const want=()=>song.id+'|'+level+'|'+(W/H).toFixed(2);
function begin(){if(made===want()){fresh();return}chart=makeChart(song,course,{aspect:W/H,level});made=want();fresh()}
// while nothing is asked of it the level is laid out, sent to the graphics card, and tried once: how fast it is drawn decides how fine the picture will be, before the run and not in the middle of it
let prepT=0;function prep(ms=350){clearTimeout(prepT);prepT=setTimeout(()=>{if(mode!=='title'||!ready||!song)return;try{begin();warm();if(!MANUAL&&!sound.ctx)readySong(songs.first).catch(()=>{});if(!MANUAL)bench()}catch(e){console.error(e)}},ms)}
function bench(){const g=renderer.getContext(),px=new Uint8Array(4),c=cam.clone(),go=()=>{renderer.setRenderTarget(post.main);renderer.render(scene,c);g.readPixels(0,0,1,1,g.RGBA,g.HALF_FLOAT,new Uint16Array(4));g.finish();g.getError()};c.position.set(0,6,10);c.lookAt(0,3,-30);c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert();U.uSr.value=course.s(8);U.uCr.value.set(...course.frame(U.uSr.value,F0).p);U.uK.value=1;world.update(U.uSr.value);roads.update(U.uSr.value);go();const t=performance.now();for(let i=0;i<3;i++)go();const ms=(performance.now()-t)/3;renderer.setRenderTarget(null);if(ms>9&&!bench.done){bench.done=true;q=clamp(Math.sqrt(9/ms),.5,1)*Math.min(1,qMax);if(ms>16)world.thin(.75);size()}}
let chart=null;
function fresh(){course.flights.forEach(f=>f.low=0);run=new Run(course,chart);run.wAll=chart.total;T=AGAIN;run.t=T;dw=null;auto=Q.has('auto')?new Auto(run,JSON.parse(Q.get('auto')||'{}')):null;hist=[];fx.sparks=[];fx.bursts=[];fx.dusts=[];camS={dip:0,dv:0,fl:0};U.uRecF.value=U.uRecH.value=0;U.uBloom.value.set(0,9,0,0);sunA=null;lastBeat=-1;lastBar=-1;secKind='';secN=0;drag=null;rw=null;held.clear();learn={tap:0,fly:0,dive:0,jump:0,steer:0};flame.reset();for(const r of U.uRip.value)r.z=9;mood.go(moodOf('intro',course.landAt(0)),1);st.landT=9;st.poseW=0;ph=0;showMult()}
async function play(){if(mode==='busy')return;const from=mode;askTilt();clearTimeout(prepT);sound.ensure();sound.ctx.resume?.();if(!song.parts){ui('busy');cut.load=.3;try{await readySong(song)}catch(e){console.error(e);ui(from);note('The song did not load. Check the connection and press Play again.',4000);return}}
  sound.load(song.parts||{bed:null},song.trim||0);begin();if(from==='title'){tr=0;steps=[];cut.f0=cut.fill||0;cut.b0=cut.busy||0;cut.fill=cut.busy=0;sound.crackle(.5);ui('cut')}else start()}
// from the scene, the run begins at the very moment of the landing; the scene is then drawn around it until nothing of it is left
function start(scene=false){const from=scene?START:AGAIN;ui('run');rabbit.root.visible=true;post.fin.uniforms.uBars.value=-.1;sound.crackle(0);dw=scene?{d:Math.max(0,tr-AT.land)}:null;T=from+(dw?dw.d:0);sound.start(T);run.t=T;t0fade=scene?-9:shot;if(scene){mood.go('void',1);ph=.92;st.landT=0;st.landK=1}else ph=st.ph;skipT=true}
let dw=null,t0fade=-9;
function skip(){if(mode==='cut'&&tr<AT.land-.2){sound.stop();flame.reset();tr=AT.land-.02}}
function pause(){if(mode!=='run')return;ui('pause');sound.pause();letGo()}
function resume(){if(mode!=='pause')return;ui('run');sound.resume()}
function home(){sound.stop();sound.ctx?.resume();ui('title');cut.t0=shot;cut.fill=cut.busy=0;flame.reset();best();prep(900)}
function finish(){ui('done');resT=run.share;cut.t0=shot;cut.fill=cut.busy=0;sound.crackle(.35);const a=Math.round(run.share*100),B=store.get('duo1',{}),old=B[bkey()]||0;if(a>old&&!auto){B[bkey()]=a;store.set('duo1',B)}
  const up=level<2&&a>=88&&!run.lost;$('#acc').textContent=a+'%';$('#d-line').textContent=(a>=99.5?`Every light of ${song.title}.`:a>=88?`You flew ${song.title} almost whole.`:a>=70?'Most of the song was yours.':a>=45?'You have half of it. The rest is still up there.':'Touch the lights as they reach the line: they are the light you fly on.')+(up?` Now try it at ${LEVELS[level+1].name}.`:'');
  $('#d-more').textContent=`${Math.round(run.points).toLocaleString('en')} points, ${run.got} of ${chart.notes.length} lights, ${run.cnt&&run.cnt.up||0} islands, ${run.gemN} diamonds`;sound.stop();sound.wind(0,0)}

// ---------- hands
// A finger swipes toward the next light, and stays down to hold on to a stream; between lights it simply leads the rabbit. The mouse points, its button takes the light on the beat.
// Arrows are swipes, two together a slanted one; Space takes the light on the beat
const LK={KeyA:0,KeyS:1,KeyD:2,KeyF:3,KeyH:0,KeyJ:1,KeyK:2,KeyL:3},KEYS={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]},held=new Map();let drag=null,ptr=null,mdown=false,space=false,learn={tap:0,fly:0,dive:0,jump:0,steer:0};
const lean=()=>{let x=0,y=0;for(const k of held.keys()){x+=KEYS[k][0];y+=KEYS[k][1]}if(run){run.kx=clamp(x,-1,1);run.ky=clamp(y,-1,1)}};
function letGo(){held.clear();drag=null;mdown=space=false;if(run){run.kx=run.ky=0;run.grip(false);for(let l=0;l<4;l++)run.untap(l)}taps.clear()}
addEventListener('keydown',e=>{if((e.code==='Escape'||e.code==='KeyP')&&mode!=='cut'){if(mode==='run')pause();else if(mode==='pause')resume();return}
  if(mode==='run'){if(LK[e.code]!==undefined){e.preventDefault();if(!e.repeat&&!auto){kb=true;run.tap(LK[e.code])}return}const d=KEYS[e.code];if(d||e.code==='Space'){e.preventDefault();if(e.repeat||auto)return;kb=true;if(d&&d[0])run.tx=null;if(e.code==='Space'||d&&d[1]>0)run.jump();else if(d&&d[1]<0)run.setDive(true);if(d){held.set(e.code,T);lean()}}}
  else if(mode==='cut'&&['Escape','Enter','Space'].includes(e.code)){e.preventDefault();if(tr>.4)skip()}else if(mode==='title'){if(e.code==='Enter'&&document.activeElement===document.body)play();else if(['Digit1','Digit2','Digit3'].includes(e.code))setLevel(+e.code.slice(5)-1)}});
addEventListener('keyup',e=>{if(run&&LK[e.code]!==undefined&&!auto)run.untap(LK[e.code]);if(run&&KEYS[e.code]&&KEYS[e.code][1]<0)run.setDive(false);if(held.delete(e.code))lean()});
// how many metres one pixel is, at the distance of the rabbit
const mpp=()=>2*Math.tan(cam.fov*Math.PI/360)*(camS.dist||9)/H;
// Two hands. The bottom of the picture is four strings for the hand that plays. All the rest is for the hand that moves: sideways it leads the rabbit as far as it has gone itself,
// a flick up is a jump, a flick down a dive; and a flick up that stays up is flight, higher the higher the hand is held
let kb=false;const FL=()=>Math.max(26,Math.min(W,H)*.05),GAIN=()=>18/clamp(W*.55,210,560),taps=new Map();
const strip=()=>{if(W<H){const h=Math.max(116,H*.21);return{x:0,y:H-h,w:W,h}}if(touch){const h=Math.max(108,H*.38);return{x:0,y:H-h,w:W*.46,h}}const w=Math.min(440,W*.5),h=Math.max(88,H*.16);return{x:(W-w)/2,y:H-h,w,h}};
const laneAt=(x,y)=>{const s=strip();return y<s.y||x<s.x||x>s.x+s.w?-1:clamp(Math.floor((x-s.x)/s.w*4),0,3)};
canvas.addEventListener('pointerdown',e=>{if(mode!=='run'||auto)return;e.preventDefault();const l=laneAt(e.clientX,e.clientY);if(l>=0){taps.set(e.pointerId,l);run.tap(l);learn.tap++;return}if(drag)return;try{canvas.setPointerCapture(e.pointerId)}catch(_){}kb=false;drag={id:e.pointerId,x0:e.clientX,rx:run.tx??run.x,by:e.clientY,S:[[performance.now(),e.clientX,e.clientY]],u:1,d:1};run.grip(true);run.aim(drag.rx)});
canvas.addEventListener('pointermove',e=>{if(mode!=='run'||auto||!drag||drag.id!==e.pointerId)return;const L=e.getCoalescedEvents?.()||[];for(const q of L.length?L:[e])stroke(q.clientX,q.clientY)});
function stroke(x,y){const d=drag,g=GAIN(),now=performance.now();run.aim(d.rx+(x-d.x0)*g);if(Math.abs(x-d.S[0][1])>8)learn.steer=1;
  // a flick: far enough up or down within a moment, and more up than sideways
  const S=d.S;S.push([now,x,y]);while(S.length>2&&now-S[0][0]>150)S.shift();const up=S[0][2]-y,sd=Math.abs(x-S[0][1]),th=FL();
  if(up>th&&up>sd*1.1){if(d.u){d.u=0;d.by=S[0][2];run.jump();S.length=0;S.push([now,x,y])}}else if(up<th*.3)d.u=1;
  if(-up>th&&-up>sd*1.3){if(d.d){d.d=0;d.by=y;run.setDive(true);S.length=0;S.push([now,x,y])}}else if(-up<th*.3)d.d=1;
  // how high the hand is held above where its flick began
  if(!run.arm)d.by=y;run.push((d.by-y)/th)}
// ---------- the phone itself is a second hand: tilted to a side it runs to that side, in the grass and in the air
const tilt={on:false,base:0,n:0,v:0};
function onTilt(e){if(e.gamma==null||e.beta==null)return;const D=Math.PI/180,b=e.beta*D,g=e.gamma*D,a=screen.orientation?.angle??window.orientation??0,x=a===90?Math.sin(b):a===270||a===-90?-Math.sin(b):a===180?-Math.cos(b)*Math.sin(g):Math.cos(b)*Math.sin(g),deg=Math.asin(clamp(x,-1,1))/D;tilt.on=true;
  // whatever way it is held when the run begins is straight ahead
  if(mode!=='run'){tilt.base+=(clamp(deg,-14,14)-tilt.base)*.08;tilt.v=0;return}const d=deg-tilt.base,m=Math.max(0,Math.abs(d)-2)/17;tilt.v+=(Math.sign(d)*Math.min(1,Math.pow(m,1.15))-tilt.v)*.45}
let tiltAsked=false;async function askTilt(){const D=window.DeviceOrientationEvent;if(!touch||!D||tiltAsked)return;tiltAsked=true;try{if(D.requestPermission&&await D.requestPermission()!=='granted')return;addEventListener('deviceorientation',onTilt)}catch(e){}}
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(taps.has(e.pointerId)){const l=taps.get(e.pointerId);taps.delete(e.pointerId);if(run&&!auto)run.untap(l)}if(drag&&drag.id===e.pointerId){drag=null;if(run&&!auto)run.grip(false)}});
function mouse(){run.tilt=0}
canvas.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('touchmove',e=>{if(mode==='run')e.preventDefault()},{passive:false});
const pad={};function pads(){const g=navigator.getGamepads?.()[0];if(!g)return;const b=i=>g.buttons[i]?.pressed?1:0,S=b(9),A=b(0)||b(7);let x=b(15)-b(14)||g.axes[0]||0,y=b(12)-b(13)||-(g.axes[1]||0);const m=Math.hypot(x,y);if(m<.25)x=y=0;
  if(run&&mode==='run'&&!auto){if(m>.25||pad.m>.25){run.kx=clamp(x*1.1,-1,1)}pad.m=m;pad.x=x;pad.y=y}
  else{if((A&&!pad.a||S&&!pad.s)&&mode==='cut'&&tr>.4)skip();else if(A&&!pad.a&&mode==='title')play()}if(S&&!pad.s){if(mode==='run')pause();else if(mode==='pause')resume();else if(mode==='title')play()}pad.s=S;pad.a=A}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});addEventListener('blur',()=>{if(run)letGo()});
$('#play').onclick=play;$('#pauseb').onclick=pause;$('#resume').onclick=resume;$('#again2').onclick=()=>{sound.stop();sound.ctx?.resume();play()};$('#home').onclick=$('#home2').onclick=home;
async function take(file){if(!file||mode==='busy')return;const was=mode==='done'?'title':mode==='title'?'title':null;if(!was)return;ui('busy');cut.load=0;cut.own=true;note('Listening to your song');try{const ab=await file.arrayBuffer();const s=await ownSong(ab,file.name,p=>{cut.load=p;note(`Listening to your song, ${Math.round(p*100)}%`)});if(s.dur<25)throw new Error('short');cut.own=false;setSong(s);songs.own=s;$('#back').hidden=false;note('');ui('title');if(sound.ctx.state==='running')play()}catch(e){console.error(e);ui('title');note(e.message==='short'?'That recording is too short to build a run. Pick a song of at least half a minute.':'That file could not be read. Try an MP3 or WAV file.',6000)}}
// a touch on the record itself also puts a song on it
const pick=()=>{sound.ensure();sound.ctx.resume?.();$('#file').click()},onRec=e=>{const d=tmp.copy(room.rec.position).setFromMatrixPosition(room.rec.matrixWorld).distanceTo(cam.position),r=4.2/(d*Math.tan(cam.fov*Math.PI/360))*H/2;tmp.setFromMatrixPosition(room.rec.matrixWorld).project(cam);return Math.hypot((tmp.x*.5+.5)*W-e.clientX,(.5-tmp.y*.5)*H-e.clientY)<r};
canvas.addEventListener('click',e=>{if(mode==='title'&&onRec(e))pick()});canvas.addEventListener('pointermove',e=>{canvas.style.cursor=mode==='title'&&e.pointerType==='mouse'&&onRec(e)?'pointer':''});
setLevel(level);$('#skip').onclick=skip;$('#own').onclick=pick;$('#file').onchange=e=>{take(e.target.files[0]);e.target.value=''};$('#back').onclick=()=>{setSong(songs.first);$('#back').hidden=true};
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();take(e.dataTransfer.files[0])});
let noteTimer;function note(s,ms){clearTimeout(noteTimer);$('#note').textContent=s;$('#note').classList.toggle('on',!!s);if(ms)noteTimer=setTimeout(()=>note(''),ms)}
// what to do is said once, just before it is needed, and not again after it has been done
let hinted='';const HINT={steer:()=>touch?'Slide up here to steer':'Drag, or use the arrows, to steer',tap:()=>touch?'Touch each light as it reaches the line':'A S D F: touch each light as it reaches the line',fly:()=>touch?'Flick up and keep your finger up: fly to the island':'Hold the up arrow: fly to the island',dive:()=>'Flick down to dive onto the slopes'};
function hint(k){if(k===hinted)return;hinted=k;const e=$('#hint');if(k)e.textContent=HINT[k]();e.classList.toggle('on',!!k)}
let multN=1;function showMult(){const m=run?.mult||1,e=$('#mult');if(m===multN)return;const up=m>multN;multN=m;e.textContent=m>1?'×'+m:'';if(up){e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')}}
function setLevel(n){level=clamp(n,0,2);store.set('level',level);for(const b of document.querySelectorAll('#speed button'))b.setAttribute('aria-pressed',+b.value===level);$('#level').textContent=['Calm: fewer lights, a wide moment','Quick: the tune, note for note','Extreme: every note, a narrow moment'][level];if(song){best();prep()}}
for(const b of document.querySelectorAll('#speed button'))b.onclick=()=>setLevel(+b.value);

// ---------- picture
// a critically damped spring: starts and stops softly, never overshoots
const glide=(n,to,w,dt)=>{const v=n+'V',x=camS[n]??to,e=x-to,a=(camS[v]||0)+w*e,k=Math.exp(-w*dt);camS[n]=to+(e+a*dt)*k;camS[v]=((camS[v]||0)-w*a*dt)*k;return camS[n]};
const leafC=new THREE.Color(),FB=[0,0,0,0],F0={},F1={},F2={},FA={},tmp=new V3(),tmp2=new V3(),tmp3=new V3();
const place=(f,x,h,o)=>{const K=U.uK.value,c=U.uCr.value;return o.set(K*(f.p[0]-c.x)+f.R[0]*x+f.U[0]*h,K*(f.p[1]-c.y)+f.R[1]*x+f.U[1]*h,K*(f.p[2]-c.z)+f.R[2]*x+f.U[2]*h)};
const dirv=(f,r,u,t,o)=>o.set(f.R[0]*r+f.U[0]*u+f.T[0]*t,f.R[1]*r+f.U[1]*u+f.T[1]*t,f.R[2]*r+f.U[2]*u+f.T[2]*t);
const leadAt=t=>{const L=song.leadEnv;if(!L)return .4;const x=clamp(t*30,0,L.length-1.01),i=Math.floor(x);return(L[i]+(L[i+1]-L[i])*(x-i))/99};
const envAt=(k,t)=>{const e=song?.env;if(!e){const b=(t-song.t0)/song.beat,s=course.secT(t).kind,on=t>0&&!['intro','break','outro'].includes(s);return k==='bass'?(on?Math.exp(-((b%1)+1)%1*4):.15):(on?.7:.3)}const a=e[k];return a[clamp(Math.round((t+(song.envTrim||0))*60),0,a.length-1)]||0};
// The first seconds: grass runs over the record from under the paws, and then the record itself runs out to the horizon, hills and all.
// Only when the song is well on its way does a record come up behind the clouds: the sun of this world
let riseK=1;const SUNUP=[2.6,9.4];function dawn(t){const F=U.uForm.value,L=U.uLand.value,u=clamp((t-song.t0-SUNUP[0])/(SUNUP[1]-SUNUP[0]),0,1);riseK=1-(1-u*u*(3-2*u))**1.5;U.uRise.value=t<song.t0+SUNUP[1]+1?1:0;if(!dw){F.set(1e6,1,0,1);L.set(1e6,1);return}
  const d=dw.d,k=dw.S?dw.S.rec.k:1,R=4.2*k;F.set((d-.10)*12*k,.5+.13*R,1,2.6*k);L.set(R*.955,k)}
function ripple(s,x,w){const r=U.uRip.value[rip++%4];r.set(s,x,0,w)}
const rnd=(a,b)=>a+Math.random()*(b-a);

// The way ahead is known, so the camera can be calm: it flies along the average of where the paws have just been and are about to be.
// That takes the bounce of the drums out of the picture without ever lagging behind a leap.
const calmBase=(t,r=.34)=>{let s=0;for(let i=-3;i<=3;i++)s+=course.base(t+i*r/3)*(4-Math.abs(i));return s/16};
function frameRun(dt){
  // ---- time. Normally the song's own clock; when the light has gone out, the record is braked and turned back to the start of the phrase
  if(rw){rw.a+=dt;const a=rw.a,B1=.75,B2=1.15;if(a<B1){T+=dt*(1-a/B1)*(1-a/B1)}else if(a<B1+B2){if(!rw.back){rw.back=true;rw.T=T;}const u=(a-B1)/B2;T=lerp(rw.T,rw.ck,u*u*(3-2*u))}else{run.reset(rw.ck);run.dead=false;rw.n=rw.ck===lastCk?lastN+1:0;lastCk=rw.ck;lastN=rw.n;run.life=Math.min(1,(level===2?.5:.6)+.14*rw.n);run.mult=1;run.streak=0;run.lost++;run.sing=1;for(const f of course.flights)if(f.t>=rw.ck)f.low=0;if(auto)auto.done=new Set();T=rw.ck;rw=null;rwT=0;showMult();sound.start(T);skipT=true}}
  const was=T;if(skipT)skipT=false;else if(!rw)T=sound.tick(dt);
  if(dw){const a=AT.land+dw.d;dw.d+=dt;cues(a,AT.land+dw.d);if(dw.d>DAWN)dw=null}const t=T;mouse(t);{const q=shapeOf(song).at(t+.3),se=course.secT(t),b=(t-song.t0)/song.beat,left=se.to*4-b,ks=se.kind.replace(/\d/,''),hold=(q.hush||ks==='build'&&left<2.6)&&t>song.t0?1:0,hit=ks==='drop'&&b-se.from*4<6?1:0;const th=Math.exp(-run.relT*1.5);run.kM=glide('kM',run.busy?.84:run.relT<1?1+.20*th:hold?.84:hit?1.12:1,run.busy?7:run.relT<.3?16:hold?2.6:2.2,dt);camS.hold=hold;glide('bars',hold&&!calm?1:0,hold?3.2:11,dt)}run.ev.length=0;if(rw)run.drift(t,dt);else{const span=clamp(t-was,0,.6),sub=clamp(Math.ceil(span*90-.2),1,40);for(let i=0;i<sub;i++){const q=t-span+span*(i+1)/sub;if(auto)auto.step(q,span/sub);run.update(q,Math.max(1e-4,span/sub))}}
  if(run.dead&&!rw){const ck=chart.checks.filter(c=>c<t-3.2).pop()??AGAIN;rw={a:0,ck};sound.brake(.75);post.fin.uniforms.uFlash.value=.25*soft}
  rwT+=dt;
  const te=t+run.lead,s=course.s(te),f=course.frame(s,F0),B=song.beat,v=course.v(te),K=run.K,hR=run.H,tc=t+(camS.ld=(camS.ld??0)+(run.lead*.84-(camS.ld??0))*(1-Math.exp(-dt*(run.lead<(camS.ld??0)?3.2:1.25)))),sc=course.s(tc),liq=run.liq,fin=course.flights[course.flights.length-1],end=smooth(fin.t+.2,song.dur-.1,t),q0=por(),base=run.base,air=run.f,wl=course.standAt(s);U.uK.value=K;U.uSr.value=Math.min(s,sc);U.uCr.value.set(...f.p);U.uWorld.value.set(...f.p);U.uTime.value=t+10;
  const bass=envAt('bass',t),bp=(t-song.t0)/B,beatN=Math.floor(bp),bf=bp-beatN,live=t>song.t0-.05&&bp<song.bars*4&&!rw,E=song.events,sec=course.secT(t),kind=sec.kind.replace(/\d/,''),tS=song.t0+sec.from*4*B,tE=song.t0+sec.to*4*B,bq=shapeOf(song).at(t);
  // each instrument has its own hold on the world
  let kE=0,sE=0,hE=0;{const k=since(E.kick,t);for(let i=0;i<3;i++){const q=E.kick[k-i];U.uKicks.value[i].set(q?t-q[0]:9,q?Math.min(1.15,q[1]*1.5)*(.62+.55*run.flowS)*soft:0)}if(k>=0)kE=E.kick[k][1]*Math.exp(-(t-E.kick[k][0])*8);const n=since(E.snare,t);if(n>=0){sE=E.snare[n][1]*Math.exp(-(t-E.snare[n][0])*8.5);U.uSnareN.value=n%997}const h=since(E.hat,t);if(h>=0)hE=E.hat[h][1]*Math.exp(-(t-E.hat[h][0])*17)}
  if(rw)kE=sE=hE=0;const level_=lerp(.5,1.2,bq.e);U.uLevel.value+=(level_*(.6+.5*run.flowS)-U.uLevel.value)*Math.min(1,dt*3);U.uSnare.value=sE*(.40+.60*run.flowS)*level_*soft;U.uHat.value+=(hE*(.4+.7*run.flowS)-U.uHat.value)*Math.min(1,dt*45);
  U.uBass.value+=(bass-U.uBass.value)*Math.min(1,dt*(bass>U.uBass.value?40:9));U.uBeat.value=Math.max(kE,live?Math.exp(-bf*4.5)*.35:0);U.uFlow.value=run.flowS;U.uSpeed.value=clamp((v*K-40)/125,0,1.15);U.uSpin.value-=rw&&rw.back?-dt*22:dt*3.49;
  // a build holds its breath; the strike lets the light out over everything
  const bd=kind==='build'?clamp((t-tS)/(tE-tS),0,1):0,hush=glide('hush',bq.hush||kind==='build'&&t>tE-.42*B?1:0,bq.hush?3:9,dt);U.uBuild.value=bd;U.uDim.value=Math.min(1.5,smooth(0,1,run.dim)*.30+bd*bd*.40+hush*.95+(run.life<.3&&level?(.3-run.life)*1.8:0)+(rw?.5:0));
  const bar=Math.floor(bp/4);if(live&&bar!==lastBar){if(lastBar>=0){const nd=bar===sec.from&&(kind==='drop'||kind==='break')||bq.hit,ph4=(bar-sec.from)%4===0;if(nd||ph4)U.uDropW.value.set(4,(nd?(kind==='drop'?2.4:1.2):.4+.35*run.flowS)*soft)}lastBar=bar}U.uDropW.value.x+=dt*(260+U.uDropW.value.x*1.1);U.uDropW.value.y*=Math.exp(-dt*1.25);
  if(!sound.spectrum(SPEC)){for(let i=0;i<64;i++){const u=i/63,lo=Math.exp(-u*7)*(kE*230+bass*90),md=Math.exp(-(((u-.42)/.2)**2))*(leadAt(t)*170)*(.6+.4*Math.sin(i*1.7+t*6)),hi=smooth(.55,1,u)*(hE*120+sE*150)*(.5+.5*Math.sin(i*2.9+t*13));SPEC[i]=Math.min(255,Math.max(SPEC[i]*.86,lo+md+hi))}}U.tSpec.value.needsUpdate=true;
  {const c=song.chords,i=c?since(c,t):-1;if(i>=0)mood.harmony(tintOf(c[i][1]),1-Math.exp(-dt*3.2))}
  if(sec!==secKind){secKind=sec;if(kind==='drop'&&!rw){secN++;if(t>1){camS.fl=1;post.fin.uniforms.uFlash.value=.8*soft}}}mood.go(moodOf(kind,course.landAt(bp/4+.12)),dw?1-Math.exp(-dt*4.6*smooth(.05,.9,dw.d)):1-Math.exp(-dt*(kind==='drop'?2.6:.65)));
  U.uAur.value+=(U.uNight.value*(kind==='intro'?.0:.45+1.25*leadAt(t)+.5*kE)*(dw?0:1)-U.uAur.value)*Math.min(1,dt*3.2);
  dawn(t);
  // the record hangs somewhere ahead and drifts as the land turns; at the very end we fly into it
  {const a=course.frame(Math.min(s+700,course.N-3),FA);let hx=a.p[0]-f.p[0],hz=a.p[2]-f.p[2];if(s>course.N-420){hx=f.T[0];hz=f.T[2]}const az=Math.atan2(hx,-hz);if(sunA===null)sunA=az;let d=az-sunA;d=Math.atan2(Math.sin(d),Math.cos(d));sunA+=d*(1-Math.exp(-dt*.8));const el=.17+.05*run.flowS-.50*(1-riseK);U.uSun.value.set(Math.sin(sunA)*Math.cos(el),Math.sin(el),-Math.cos(sunA)*Math.cos(el));if(end>0){cam.getWorldDirection(tmp);U.uSun.value.lerp(tmp.addScaledVector(cam.up,.16),smooth(0,.75,end)).normalize();U.uDisc.value=lerp(U.uDisc.value,1.9,end**3.2)}}
  const center=dirv(f,run.x,hR+1.2,0,tmp2).clone();{const q=LEAF[course.landAt(bp/4)]||LEAF.meadow,k=1-Math.exp(-dt*1.5);U.uLeaf.value.lerp(leafC.setRGB(...q[0]),k);U.uLeaf2.value.lerp(leafC.setRGB(...q[1]),k)}
  U.uRecF.value+=(run.w1/run.wAll-U.uRecF.value)*Math.min(1,dt*4);U.uRecH.value*=Math.exp(-dt*5);{const w=U.uBloom.value;w.y+=dt;if(w.y>1.6)w.z*=Math.exp(-dt*1.1)}
  const strew=(n,q,up)=>{if(U.uForm.value.x<12)return;for(let i=0;i<n;i++){const a=rnd(0,6.28),r=rnd(.4,1)*q;fx.leaf(dirv(f,run.x+Math.cos(a)*.7,hR+rnd(.2,.8),rnd(-1,1),tmp),dirv(f,Math.cos(a)*r,rnd(.4,1)*up,Math.sin(a)*r*.6,tmp3),rnd(.7,1.3),rnd(.06,.12))}};
  const ring=(n,q0_,q1,up)=>{for(let i=0;i<n;i++){const a=i/n*6.283+rnd(-.1,.1),q=rnd(q0_,q1);fx.dust(dirv(f,run.x+Math.cos(a)*.8,hR+.3,Math.sin(a)*.8,tmp),dirv(f,Math.cos(a)*q,rnd(.5,1)*up,Math.sin(a)*q,tmp3),rnd(.7,1.5),rnd(.35,.65))}};
  for(const e of run.ev){
    if(e.type==='catch'){beam(e.l,e.good?1:.6);const n=e.n,at=dirv(f,run.x,run.H+FEET,0,tmp3).clone();fx.burst(at,e.n.pf?2.1:1.6);if(run.liq>.5&&soft===1)post.fin.uniforms.uFlash.value=Math.max(post.fin.uniforms.uFlash.value,.16);ripple(s,run.x,.5+.4*Math.min(1,run.mult/3));camS.kick=Math.max(camS.kick||0,.35);U.uRecH.value=Math.max(U.uRecH.value,.45);if(touch)navigator.vibrate?.(8);
      // each light rings with its own syllable: you are heard singing it
      const lx=clamp(run.lat,-40,40)*.35;for(let i=0;i<8;i++){const a=rnd(0,6.28),q=rnd(4,14);fx.spark(at,dirv(f,Math.cos(a)*q+lx,Math.sin(a)*q,rnd(-3,3),tmp),rnd(.25,.5),rnd(.10,.22))}}
    else if(e.type==='miss'){}
    else if(e.type==='gem'){camS.kick=Math.max(camS.kick||0,.10);const at=dirv(f,run.x,run.H+.9,0,tmp3).clone();for(let i=0;i<3;i++)fx.spark(at,dirv(f,rnd(-5,5),rnd(3,9),rnd(-2,4),tmp),rnd(.25,.4),rnd(.08,.16))}
    else if(e.type==='light'){learn.fly++;fx.burst(center,1.8);camS.sur=2;camS.push=Math.max(camS.push||0,.5);camS.fl=Math.max(camS.fl,.2);if(touch)navigator.vibrate?.(10)}
    else if(e.type==='held'){beam(e.l,1)}
    else if(e.type==='exit'){if(e.why!=='end')camS.kick=.25}
    else if(e.type==='dash'){learn.dash=(learn.dash||0)+1;camS.sur=2.2;camS.push=Math.max(camS.push||0,.55);camS.fl=Math.max(camS.fl,.2);if(touch)navigator.vibrate?.(6)}
    else if(e.type==='arm'){camS.kick=Math.max(camS.kick||0,.2)}
    else if(e.type==='empty'){camS.shk=Math.max(camS.shk||0,.6)}
    // the light lets go: everything it held goes out behind the rabbit, and the world with it
    else if(e.type==='throw'){learn.launch++;const at=dirv(f,run.x,run.H+FEET,0,tmp3).clone(),l=Math.hypot(e.vx,e.vz)||1;for(let i=0;i<22;i++){const a=rnd(-.75,.75),q=rnd(6,24),c=Math.cos(a),z=Math.sin(a),dx=-(e.vx*c-e.vz*z)/l,dy=-(e.vx*z+e.vz*c)/l;fx.spark(at,dirv(f,dx*q,dy*q,rnd(-6,8),tmp),rnd(.3,.7),rnd(.10,.24))}fx.burst(at,1.9);ripple(s,run.x,.8);camS.sur=2.4;camS.push=Math.max(camS.push||0,.62+.35*(e.n.pw-1));camS.fl=Math.max(camS.fl,.35);camS.kick=.7;U.uDropW.value.set(4,Math.max(U.uDropW.value.y*.5,.8*soft));if(e.far&&!calm)spin={t:0,d:e.vx<0?-1:1,n:1,L:.72};if(touch)navigator.vibrate?.(14)}
    else if(e.type==='leap'){learn.jump++;camS.sur=1.2;camS.push=.3;camS.dv-=1.6;camS.kick=Math.max(camS.kick||0,.3);strew(14,9,10);ring(12,6,13,5);ripple(s,run.x,.7)}
    else if(e.type==='through'){learn.hold++;fx.burst(center,1.5);camS.sur=1.6;camS.push=.6;}
    else if(e.type==='up'){learn.up++;U.uDropW.value.set(4,1.6*soft);U.uBloom.value.set(s+4,0,1.1,0)}
    else if(e.type==='whole'){if(e.neat){fx.burst(center,2.4);camS.fl=Math.max(camS.fl,.35)}}
    else if(e.type==='mult'){showMult();U.uBloom.value.set(s+4,0,1,0);U.uDropW.value.set(4,(.5+.35*e.m)*soft);camS.fl=Math.max(camS.fl,.3);learn.m=1}
    else if(e.type==='break')showMult();
    else if(e.type==='fly'){const p=clamp((e.f.e-e.f.t)/2,.3,1);camS.push=Math.max(camS.push||0,.5*p);if(e.f.gap)spin={t:0,d:run.lat<0?-1:1,n:run.rush>.5&&e.f.air>=3?1:.0001,L:Math.min(.95,(e.f.e-e.f.t)*.55)};strew(8,6,8)}
    else if(e.type==='land'){const k=e.k;strew(6+Math.round(14*k),8,7);st.landT=0;st.landK=k;camS.dv-=k*2.6;camS.kick=Math.max(camS.kick||0,.3*k);ripple(s,run.x,.5+k*.8);if(!e.small)ring(6+Math.round(8*k),4,13,4)}
    else if(e.type==='dead'){showMult()}}
  sound.mix(run,t);hud(dt);lanes(t,dt);
  if(live&&kE>.5&&U.uKicks.value[0].x<dt*1.5&&!air)strew(4,5,5);
  // stride: long bounds, a little faster than two a second, tied to the beat
  let rate=2.4;{let q=9;for(const m of[1,4/3,3/2,5/3,2,7/3,5/2,8/3,3,7/2,4]){const d=Math.abs(Math.log(m/B/lerp(3.0,3.9,run.pace)));if(d<q){q=d;rate=m/B}}}st.rate=rate;const p0=ph,aloft=run.aloft;if(rw)ph+=dt*rate*(rw.back?-1.6:Math.max(0,1-rw.a/.75));else if(!aloft){const want=bp*rate*B-.02;let d=want-ph;d-=Math.round(d);ph+=dt*rate+d*Math.min(1,dt*3)}
  if(!aloft&&liq<.3&&!rw)for(const q of[.95,.55])if(Math.floor(ph-q)>Math.floor(p0-q))strew(3,3.5,5);
  Object.assign(st,{jumpT:run.jumpT,dive:run.diveS,R:f.R,U:f.U,T:f.T,x:run.x,h:hR,ph,speed:v*K*.55,vh:clamp(run.vh*.6,-26,26),air:aloft,lat:run.lat,liq:liq*.85,t:t+10,lope:0,off:null,airT:run.airT,lunge:(camS.surS=(camS.surS||0)+((camS.sur=(camS.sur||0)*Math.exp(-dt*3.2))*1.5-(camS.surS||0))*(1-Math.exp(-dt*16)))*(calm?.4:1),spin:spin&&spin.n>.5?-spin.d*6.28318*(1-(1-clamp(spin.t/spin.L,0,1))**2.2):0});if(spin&&(spin.t+=dt)>spin.L)spin=null;{const e=.6,bk=aloft?0:Math.atan(clamp((course.ground(s,run.x+e)-course.ground(s,run.x-e))/(2*e),-1.4,1.4));camS.bank=(camS.bank||0)+(bk-(camS.bank||0))*(1-Math.exp(-dt*13));st.bank=camS.bank}st.landT+=dt;if(dw&&dw.d<1.4){st.lope=smooth(1.3,.3,dw.d);st.landT=dw.d}
  {const g0=course.ground(s-1.4,run.x),g1=course.ground(s+1.4,run.x);st.slope=(g1-g0)/(2.8*K)}
  // where the heart of the rabbit has just been: the stroke hangs there and drifts slowly back
  {const dr=20,l=hist[0];camS.Z=(camS.Z||0)+dr*dt;const L=(l?.L||0)+(l?Math.hypot(run.x-l.x,run.H-l.H+1.2):0)+dr*dt*.4;hist.unshift({t,q:shot+=dt,x:run.x,H:hR+1.2,Z:camS.Z,L,a:clamp(Math.max(liq*1.15-.05,run.gnd?0:.62*Math.exp(-run.relT*.95)),0,1)});while(hist.length>3&&shot-hist[hist.length-1].q>1.05)hist.pop()}
  const hp=(e,o)=>{const z=(camS.Z-e.Z);return place(course.frame(Math.max(0,s-z/K),FA),e.x,e.H,o)};
  // the liquid body lies along that path, never longer than a few metres
  {const pth=rabbit.u.uPath.value,LB=clamp(3.4+run.sp*.13,3.4,15),pts=[place(course.frame(s+1.3/K,FA),run.x+clamp(run.lat*.02,-.9,.9),hR+1.2+clamp((run.vh)*.012,-.8,.8),new V3())];let acc=0;const cum=[0];for(let i=0;i<hist.length&&acc<LB;i+=1){const p=hp(hist[i],new V3()),d=p.distanceTo(pts[pts.length-1]);if(d<.12)continue;acc+=d;pts.push(p);cum.push(acc)}
    if(acc<LB){const p=pts[pts.length-1].clone();dirv(f,0,0,-(LB-acc),tmp);pts.push(p.add(tmp));cum.push(LB)}let j=0;for(let i=0;i<14;i++){const w=i/13*LB;while(j<cum.length-2&&cum[j+1]<w)j++;const u=clamp((w-cum[j])/((cum[j+1]-cum[j])||1),0,1);pth[i].lerpVectors(pts[j],pts[j+1],u)}
    for(let k=0;k<3;k++){tmp3.copy(pth[0]);for(let i=1;i<13;i++){tmp.copy(pth[i]);pth[i].multiplyScalar(2).add(tmp3).add(pth[i+1]).multiplyScalar(.25);tmp3.copy(tmp)}}rabbit.u.uGirth.value=.62+.24*Math.exp(-run.hitT*9)}
  // the rabbit's own light is its life
  const life=glide('life',rw?.05:run.life,5,dt);rabbit.u.uLight.value=dw?smooth(0,.55,dw.d):1;if(dw)sceneAt(f,base,dt);rabbit.u.uGain.value=(.45+.62*smooth(0,.55,life)+.30*(1-U.uNight.value))+.35*Math.exp(-run.hitT*7)+.20*kE+(dw?.45*Math.exp(-dw.d*3):0);rabbit.update(dt,st);U.uRab.value.copy(rabbit.pos).addScaledVector(tmp.set(...f.U),.5);U.uRabI.value=.35+.95*life+.45*liq+1.0*Math.exp(-run.hitT*6);

  // ---- camera: behind and above, looking at the place the paws will be in half a second
  const cl=calm?.35:1,sp=U.uSpeed.value;camS.dv+=(-camS.dip*170-camS.dv*19)*dt;camS.dip+=camS.dv*dt;camS.kick=(camS.kick||0)*Math.exp(-dt*7);camS.push=(camS.push||0)*Math.exp(-dt*5);camS.fl*=Math.exp(-dt*2);camS.shk=(camS.shk||0)*Math.exp(-dt*9);
  const kk=glide('kk',camS.kick,20,dt),pu=glide('pu',camS.push,13,dt),A=air?air.e-air.t:0,uF=air?clamp((t-air.t)/A,0,1):0,big=glide('big',air&&!air.final?smooth(1.2,3.4,A):0,4.5,dt),fall=glide('fall',air?smooth(.42,.95,uF):0,6,dt),w=glide('w',wl,7,dt);
  {const n1=course.frame(Math.min(s+170,course.N-3),FA),b1=f.R[0]*n1.T[0]+f.R[1]*n1.T[1]+f.R[2]*n1.T[2];if(Math.abs(b1)>.10)camS.bend=-Math.sign(b1);glide('or',(camS.bend||1)*(1.3-q0*1.0)*cl*(1-end)*(1-w),2.0,dt)}
  // it looks where the flight is going, and while lights hang ahead it stands back a little to see them all
  let fX=run.x,fY=run.y,fig=0,spread=0;fig=glide('fig',run.phrase,3,dt);
  // high up it is the lie of the land that counts, not every wave of the ground far below
  const lw=glide('lw',run.tier?1:smooth(9,20,run.y),2.6,dt),refAt=(q,r)=>{const b=calmBase(q,r);return lw<.002?b:lerp(b,course.line(course.s(q)),lw)},r0=lw<.002?base:lerp(base,course.line(s),lw);fY+=base-r0;
  const upC=glide('upC',lw>.02?fY:Math.max(0,fY),4.2+.20*Math.abs(fY-(camS.upC||0)),dt),hiC=smooth(5,15,upC),back=glide('back',lerp(7.0,9.6,q0)+2.2*run.pace+lerp(1.0,2.4,q0)*fig+glide('sprd',Math.min(9,spread)*lerp(.45,.62,q0),3.4,dt)+.8*big+2.2*hiC*(run.onRoad?.3:1)-1.0*sp-.8*w,5,dt)+(pu*1.1-kk*.35)*cl+glide('shB',kind==='break'?2.6:kind==='build'?-.9*bd:kind==='drop'?-.4:0,.9,dt),hC=lerp(4.7,6.0,q0)+1.5*fig+glide('shH',kind==='break'?1.7:kind==='build'?-1.5*bd:kind==='drop'?-.7:0,.9,dt)+1.3*big*fall-.9*big*(1-fall)*(air?1:0)-.6*w;
  glide('x',fX*lerp(lerp(lerp(.45,.84,q0),lerp(.62,.88,q0),hiC),1,smooth(lerp(9,3.5,q0),lerp(16,8,q0),Math.abs(fX)))*(1-.25*w),lerp(3.4,4.4,q0),dt);const sb=sc-back/K,g=course.frame(sb,F1),bs=refAt(tc,air&&A<1.7?.24:.34)+upC*lerp(lerp(.55,.62,q0),1,Math.max(hiC,lw));
  let ch=bs+glide('hC',hC,5,dt)+camS.dip*.5*cl+(run.aloft&&!air?0:0);{const m=Math.max(course.ground(sb,camS.x),course.ground(sb+4,camS.x),course.ground(sb-3,camS.x))+1.1,d=ch-m;ch=m+.5*(d+Math.sqrt(d*d+1.0));
    // no crest may come between the lens and the rabbit
    let nd=0;for(const u of[.35,.55,.72,.86]){const sq_=lerp(sb,s,u),g=course.ground(sq_,lerp(camS.x,run.x,u))+.7,H1=run.H+1.0;nd=Math.max(nd,(g-H1*u)/(1-u)-ch)}ch+=glide('los',Math.min(nd,10),8,dt)}
  {let ox=0,oy=0;const cx=camS.x+camS.or;for(const r of run.act||[]){const h=r.h(sb),e=cx-r.x;if(sb<r.s0-2||Math.abs(e)>r.w+2.5||ch>h+1.3||ch<h-r.w*1.5-2.5)continue;if(run.H>h-1.5)oy=Math.max(oy,h+1.5-ch);else ox=(e>=0?1:-1)*(r.w+2.8-Math.abs(e))}ch+=glide('oy',oy,oy>(camS.oy||0)?16:5,dt);camS.ox=glide('ox_',ox,9,dt)}
  place(g,camS.x+camS.or+camS.ox+(camS.shk?Math.sin(t*90)*camS.shk*.12*cl:0),ch,cam.position);
  const la=lerp(.62,.46,q0),sa=course.s(tc+la),ga=refAt(tc+la,.42)+upC*lerp(.42,1,Math.max(hiC,lw))+glide('lk',run.tier||run.y>6?clamp(run.vh*.10,-3,5):0,4.5,dt);glide('ly',lerp(1.2,.2,q0)+1.6*big*(1-fall)*(air?1:0)+end*10,5,dt);place(course.frame(sa,F2),camS.x*.80+camS.or*.2,ga+camS.ly,tmp);const dir=new V3().subVectors(tmp,cam.position).normalize();
  // on a wall the world keeps its horizon, and it is the ground that stands up
  cam.up.set(lerp(g.U[0],f.U[0],.5),lerp(g.U[1],f.U[1],.5),lerp(g.U[2],f.U[2],.5)).normalize();if(w>.002)cam.up.lerp(tmp3.set(0,1,0),.60*w).normalize();glide('roll',(-clamp(run.lat,-30,30)*.0022+(kind==='break'?.055:.022)*Math.sin((t-song.t0)/song.beat*Math.PI/8))*cl,7,dt);cam.up.addScaledVector(tmp2.set(...f.R),camS.roll);
  cam.lookAt(tmp.copy(cam.position).add(dir.multiplyScalar(20)));
  // whatever happens, the rabbit stays in the picture
  // the light that can be reached next is always in the picture, and so, before all else, is the rabbit
  slots();
  {const hf=Math.tan(cam.fov*Math.PI/360);cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();const q=dirv(f,run.x,hR+1.3,0,tmp2).applyMatrix4(cam.matrixWorldInverse);const an=Math.atan2(q.y,Math.max(.5,-q.z)),lo=-Math.atan(hf*lerp(.40,.20,q0)),hi=Math.atan(hf*.46);const e=an<lo?an-lo:an>hi?an-hi:0;glide('pit',e,12,dt);cam.rotateX(camS.pit);{const lx=Math.atan(hf*W/H*lerp(.62,.40,q0)),ax=Math.atan2(q.x,Math.max(.5,-q.z)),ey=ax>lx?lx-ax:ax<-lx?-lx-ax:0;glide('yw',ey,lerp(7,12,q0),dt);cam.rotateOnWorldAxis(tmp3.copy(cam.up).normalize(),camS.yw)}camS.dist=Math.max(3,-q.z)}
  const fv=59+11*run.pace+q0*15+(13*sp*(.5+.5*run.flowS)+5*w-6*bd*bd-6*hush+6*pu+2.5*kk+7*camS.fl+1.6*glide('kf',kE,24,dt)+8*run.rush+9*(camS.dsh=(camS.dsh||0)+((run.liq*.6+run.diveS*.3)-(camS.dsh||0))*(1-Math.exp(-dt*14))))*cl-(rw&&rw.back?8:0);glide('fov',fv,8,dt);cam.fov=camS.fov;cam.near=.25;cam.far=6000;cam.updateProjectionMatrix();cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();

  if(dw)handover(f,base);
  // ---- light
  const flowV=dirv(f,0,0,rw?0:-v*K,new V3()).clone();for(const r of U.uRip.value)r.z+=dt;fx.begin();lights(t,s,f,base,dt);gems(te);
  {const LF=.95,raw=[];for(const e of hist){const g=(shot-e.q)/LF;if(g>=1)break;raw.push({p:hp(e,new V3()),a:e.a,l:e.L,g})}const pts=[];const cr=(a,b,c,d,u)=>.5*((2*b)+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u*u*u);for(let i=0;i<raw.length-1&&pts.length<70;i++){const a=raw[Math.max(0,i-1)],b=raw[i],c=raw[i+1],d=raw[Math.min(raw.length-1,i+2)],n=b.p.distanceTo(c.p)>.5?2:1;for(let k=0;k<n;k++){const u=k/n;pts.push({p:new V3(cr(a.p.x,b.p.x,c.p.x,d.p.x,u),cr(a.p.y,b.p.y,c.p.y,d.p.y,u),cr(a.p.z,b.p.z,c.p.z,d.p.z,u)),a:lerp(b.a,c.a,u),l:lerp(b.l,c.l,u),g:lerp(b.g,c.g,u)})}}
    for(let q=0;q<3;q++){let o=pts[0]?.p.clone();for(let i=1;i<pts.length-1;i++){tmp.copy(pts[i].p);pts[i].p.multiplyScalar(2).add(o).add(pts[i+1].p).multiplyScalar(.25);o.copy(tmp)}}const l0=pts[0]?.l||0,hs=glide('hs',liq>.2?1:0,liq>.2?26:9,dt);for(const q of pts){const d=l0-q.l;q.w=(.34+.86*smooth(0,9,d))*(1-.55*q.g);q.a*=smooth(.4,3.6,d)*hs}fx.setTrail(pts,cam)}
  if(liq>.03){const h0=rabbit.u.uPath.value[0];tmp.copy(h0).lerp(rabbit.u.uPath.value[1],.55);tmp.addScaledVector(tmp2.subVectors(cam.position,tmp).normalize(),.9);fx.dot(tmp,1.75+.5*Math.exp(-run.hitT*8),liq*.8,7,0,0)}rabbit.mesh.material.depthWrite=liq<.14;   // the burning head of the stream
  fx.end(dt,cam,flowV);
  world.update(U.uSr.value);roads.update(s);
  flame.update(dt,t+10,cam,rabbit,{back:dirv(f,0,0,-1,new V3()),up:new V3(...f.U),ctr:rabbit.u.uPath.value[4],liq,speed:v*K*(.44+.16*run.rush)*(rw?.1:1),lat:clamp(run.lat/46,-1,1),power:(.34+.72*life+.16*(run.mult-1)/3+.26*kE),burst:Math.exp(-run.hitT*14)*.7+.4*sE,clear:run.above+(air?4:0)+(run.tier?6:0)});flame.view.uniforms.gain.value=(.34+.52*life+.14*run.flowS)*(1-.62*liq)*(dw?smooth(.03,.5,dw.d):1);
  const fu=post.fin.uniforms;fu.uBoost.value=(sp*.34*(.5+.5*run.flowS)+.42*(camS.dsh||0)+.45*pu+(rw&&rw.back?1.1:0))*cl;fu.uFlash.value=Math.max(fu.uFlash.value*Math.exp(-dt*3.2),kk*.03);fu.uSat.value=1.06-.35*Math.min(1,run.dim*.6+hush*.6+(rw?1.6:0))-(level&&run.life<.3?(.3-run.life)*1.2:0);
  const wh=t>song.dur-.75?smooth(song.dur-.75,song.dur,t):0;if(dw){const g=smooth(.5,2.2,dw.d);fu.uBoost.value*=g;fu.uFlash.value=Math.max(fu.uFlash.value,Math.exp(-dw.d*5)*.5*soft);const bb=dw.S.bars;fu.uBars.value=bb>.001?bb:-.1}else fu.uBars.value=camS.bars>.01?camS.bars*.075:-.1;fu.uFadeC.value.setRGB(.80,.90,1.);fu.uFade.value=Math.max(wh,smooth(.7,0,shot-t0fade));
  {place(course.frame(sa,FA),0,ga+2,tmp).project(cam);fu.uC.value.x+=(clamp(tmp.x*.5+.5,.3,.7)-fu.uC.value.x)*Math.min(1,dt*6);fu.uC.value.y+=(clamp(tmp.y*.5+.5,.35,.72)-fu.uC.value.y)*Math.min(1,dt*6);const p=tmp.copy(rabbit.pos).addScaledVector(cam.up,.5);const dz=Math.max(2,-tmp2.copy(p).applyMatrix4(cam.matrixWorldInverse).z);p.project(cam);fu.uM.value.set(p.x*.5+.5,p.y*.5+.5);fu.uMR.value=2.3/(2*dz*Math.tan(cam.fov*Math.PI/360));
   const q=tmp.copy(cam.position).addScaledVector(U.uSun.value,1000);tmp2.copy(q).applyMatrix4(cam.matrixWorldInverse);q.project(cam);const vis=tmp2.z<0?smooth(1.7,.8,Math.max(Math.abs(q.x),Math.abs(q.y))):0;fu.uSunP.value.set(clamp(q.x*.5+.5,-.3,1.3),clamp(q.y*.5+.5,-.3,1.3));fu.uRay.value+=(vis*(.70+.45*U.uBeat.value+.4*run.flowS)-fu.uRay.value)*Math.min(1,dt*5)}
  {const c=run.cue,k=c&&learn[c]<(c==='tap'?5:2)?c:t<song.t0+5&&!learn.steer?'steer':'';hint(auto||dw?'':k)}if(t>=song.dur+.05)finish()}
let skipT=false,rwT=9,lastCk=null,lastN=0;
// the voice, brought into the octave where a small bell can sing it
const voiceNote=p=>{while(p<69)p+=12;while(p>86)p-=12;return p};

// Every light already stands where it will be met, on the hills and along the arcs ahead: the tune can be read off the land long before it is sung.
const AHEAD=3.0,GATH=1.75;
// ---------- where things that are still to come are shown. Out there they lie as far away as their time says; close to their moment they gather before the rabbit and wait to be drawn through, only a little way ahead
const ahead=w=>{const v=course.v(T)*run.K;return w<0?v*w*.6:lerp(11*w,v*w,smooth(GATH-.05,GATH+1.1,w))};
const SL=[],SN=26,SD=.075;function slots(){const s0=course.s(T+run.lead),K=run.K,c=U.uCr.value;for(let i=0;i<=SN;i++){const q=SL[i]||(SL[i]={o:new V3(),R:new V3(),U:new V3(),f:{},b:0,l:0}),se=Math.min(s0+ahead(i*SD)/K,course.N-3),f=course.frame(se,q.f);q.o.set(K*(f.p[0]-c.x),K*(f.p[1]-c.y),K*(f.p[2]-c.z));q.R.set(...f.R);q.U.set(...f.U);q.b=i?course.base(course.t(se)):run.base;q.l=course.line(se)}}
// x, y as the rabbit knows them; L: measured from the lie of the land; w: seconds from now
function spotAt(x,y,L,w,o){const z=clamp(w/SD,0,SN-.001);if(w>SN*SD||w<-.02){const s0=course.s(T+run.lead)+ahead(w)/run.K,se=clamp(s0,2,course.N-3);return place(course.frame(se,FA),x,(L?course.line(se):course.base(course.t(se)))+y+FEET,o)}const i=Math.floor(z),k=z-i,a=SL[i],b=SL[i+1],h=(L?lerp(a.l,b.l,k):lerp(a.b,b.b,k))+y+FEET;return o.set(lerp(a.o.x,b.o.x,k)+lerp(a.R.x,b.R.x,k)*x+lerp(a.U.x,b.U.x,k)*h,lerp(a.o.y,b.o.y,k)+lerp(a.R.y,b.R.y,k)*x+lerp(a.U.y,b.U.y,k)*h,lerp(a.o.z,b.o.z,k)+lerp(a.R.z,b.R.z,k)*x+lerp(a.U.z,b.U.z,k)*h)}
const jewP=new V3();function gems(te){const G=run.gems,P=jewP;let i=run.gi;while(i>0&&G[i-1].t>te-.12)i--;for(;i<G.length;i++){const g=G[i],w=g.t-te;if(w>2.1)break;if(g.st)continue;
    const s=course.s(g.t),fr=course.frame(s,FA);place(fr,g.x,(g.r?g.r.h(s)+.1:g.h)+.85+.12*Math.sin(te*3+g.i),P);const d=P.distanceTo(cam.position);fx.dot(P,.72*(1+clamp((d-16)*.020,0,2.0)),smooth(2.1,1.6,w),9,0,g.i*.37%1)}}
// what has just been won stands beside the rabbit for a moment, as small as it can be read; the thin line under the score is the pace
const el={pts:$('#pts'),pace:$('#pace'),gain:$('#gain')};let shown=0,hudP=-1,gA=0;
function hud(dt){shown+=(run.points-shown)*(1-Math.exp(-dt*9));const n=Math.round(shown);if(n!==hud.n){hud.n=n;el.pts.textContent=n.toLocaleString('en')}const p=Math.round(run.pace*200)/200;if(p!==hudP){hudP=p;el.pace.style.transform=`scaleX(${p})`}
  const on=run.gainT<.55&&run.gain>=6?1:0;gA+=(on-gA)*(1-Math.exp(-dt*(on?14:5)));if(gA>.01){tmp.copy(rabbit.pos).addScaledVector(cam.up,2.3).project(cam);const x=clamp((tmp.x*.5+.5)*W+26,12,W-90),y=clamp((.5-tmp.y*.5)*H-14,64,H-60);const g='+'+Math.round(run.gain);if(on&&g!==hud.g)el.gain.textContent=hud.g=g;el.gain.style.transform=`translate(${x.toFixed(1)}px,${(y-(1-gA)*14).toFixed(1)}px)`}el.gain.style.opacity=gA.toFixed(2)}
// ---------- the four strings. Lights come down them out of the depth of the picture to the line at the bottom; a light that is taken goes up to the rabbit
const lc=document.createElement('canvas'),lx=lc.getContext('2d');lc.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';document.body.appendChild(lc);let lanesOn=false;const beams=[],flashL=[0,0,0,0];
function beam(l,k){beams.push({l,k,t:0});flashL[l]=1}
function lanes(t,dt){const dp=Math.min(devicePixelRatio||1,2),w=Math.round(W*dp),h=Math.round(H*dp);if(lc.width!==w||lc.height!==h){lc.width=w;lc.height=h}lx.setTransform(dp,0,0,dp,0,0);lx.clearRect(0,0,W,H);lanesOn=true;if(dw&&dw.d<1)return;
  const s=strip(),R=Math.min(s.w/4*.34,34),hy=s.y+s.h*.52,cx=l=>s.x+s.w*(l+.5)/4,vy=H*(W<H?.47:.40),vx=l=>W/2+(cx(l)-W/2)*.16,N=chart.notes,te=t;lx.globalCompositeOperation='lighter';
  const at=(l,tn)=>{const u=1-(tn-te)/LEAD,e=Math.pow(clamp(u,0,1.08),2.3);return[lerp(vx(l),cx(l),e),lerp(vy,hy,e),lerp(.16,1,Math.min(e,1))*R,smooth(0,.12,u)]};
  const orb=(x,y,r,a,hot)=>{const g=lx.createRadialGradient(x,y,0,x,y,r*1.9);g.addColorStop(0,`rgba(255,255,255,${a})`);g.addColorStop(.32,`rgba(${hot?'225,255,250':'170,245,250'},${a*.85})`);g.addColorStop(.55,`rgba(90,215,235,${a*.30})`);g.addColorStop(1,'rgba(60,180,220,0)');lx.fillStyle=g;lx.beginPath();lx.arc(x,y,r*1.9,0,7);lx.fill()};
  // the strings themselves, and the line: faint, so that the land shows through
  for(let l=0;l<4;l++){const g=lx.createLinearGradient(vx(l),vy,cx(l),hy);g.addColorStop(0,'rgba(190,250,255,0)');g.addColorStop(1,'rgba(190,250,255,.16)');lx.strokeStyle=g;lx.lineWidth=1.2;lx.beginPath();lx.moveTo(vx(l),vy);lx.lineTo(cx(l),hy);lx.stroke();
    const dn=run.down[l],f=flashL[l]=Math.max(0,flashL[l]-dt*4);lx.strokeStyle=`rgba(215,255,255,${.34+.4*dn+.4*f})`;lx.lineWidth=1.6+2*f;lx.beginPath();lx.arc(cx(l),hy,R*(1+.12*dn+.3*f),0,7);lx.stroke();if(dn||f>.05)orb(cx(l),hy,R*.7,.25*dn+.5*f,1);
    if(!touch){lx.fillStyle='rgba(225,255,255,.5)';lx.font='300 13px Josefin,sans-serif';lx.textAlign='center';lx.fillText('ASDF'[l],cx(l),hy+R+17)}}
  // the lights: far ones first
  let i=run.ni;while(i>0&&N[i-1].t+N[i-1].d>te-.3)i--;const L=[];for(;i<N.length&&N[i].t<te+LEAD;i++)L.push(N[i]);
  for(let j=L.length-1;j>=0;j--){const n=L[j],held=run.heldN[n.l]===n;if(n.st===1&&!n.d)continue;if(n.st===1&&(n.full||n.cut&&te>n.cut+.25))continue;const miss=n.st===-1?smooth(.35,0,te-n.t-chart.LV.win):1,cutA=n.cut?smooth(.25,0,te-n.cut):1,th=held?te:n.t,A=at(n.l,th);
    if(n.d){const B_=at(n.l,n.t+n.d),k=8;lx.lineCap='butt';for(let q=0;q<k;q++){const a0=at(n.l,lerp(th,n.t+n.d,q/k)),a1=at(n.l,lerp(th,n.t+n.d,(q+1)/k));lx.strokeStyle=`rgba(170,245,250,${.42*a0[3]*miss*cutA*(held?1.5:1)})`;lx.lineWidth=a0[2]*.9;lx.beginPath();lx.moveTo(a0[0],a0[1]);lx.lineTo(a1[0],a1[1]);lx.stroke()}orb(B_[0],B_[1],B_[2]*.5,.5*B_[3]*miss*cutA,0)}
    if(n.st!==1||held)orb(A[0],held?hy:A[1],A[2]*(held?1.15+.08*Math.sin(te*30):1),A[3]*miss*cutA*(held?1:.95),held)}
  // a light that was taken goes to the rabbit
  tmp.copy(rabbit.pos).addScaledVector(cam.up,1).project(cam);const rx=(tmp.x*.5+.5)*W,ry=(.5-tmp.y*.5)*H;for(let j=beams.length-1;j>=0;j--){const b=beams[j];b.t+=dt;const u=b.t/.26;if(u>=1){beams.splice(j,1);continue}const e=u*u*(3-2*u),x=lerp(cx(b.l),rx,e),y=lerp(hy,ry,e)-Math.sin(u*Math.PI)*H*.05;orb(x,y,R*(.55-.3*u),b.k*(1-u*.4),1);
    const g=lx.createLinearGradient(cx(b.l),hy,x,y);g.addColorStop(0,'rgba(200,255,255,0)');g.addColorStop(1,`rgba(210,255,255,${.5*b.k*(1-u)})`);lx.strokeStyle=g;lx.lineWidth=3;lx.beginPath();lx.moveTo(cx(b.l),hy);lx.lineTo(x,y);lx.stroke()}
  // how much light there is to fly on: a line above the strings, and it burns while flying
  {const bw=Math.min(s.w*.62,260),bx=s.x+(s.w-bw)/2,by=s.y+6,E=run.E;lx.globalCompositeOperation='source-over';lx.fillStyle='rgba(220,255,255,.16)';lx.fillRect(bx,by,bw,3);lx.globalCompositeOperation='lighter';lx.fillStyle=`rgba(${run.light?'255,255,255':'190,250,255'},${run.light?.95:.75})`;lx.fillRect(bx,by,bw*E,3);if(E>.02)orb(bx+bw*E,by+1.5,5+(run.light?4:0),.8,1)}
  lx.globalCompositeOperation='source-over'}

// ---------- the steps of light, and the glow they throw on the grass
const cR=new V3(),cU=new V3(),cF=new V3();
function lights(t,s,f,base,dt){const lit=U.uOrb.value;for(const o of lit)o.w=0;
  fx.setTubes([]);fx.setLine([],cam,0);fx.sign.visible=false}

// ---- the room, before and after: everything in it follows from one state (intro.js)
let cut={n:0},resT=0;
function frameRoom(dt){shot+=dt;T+=dt;const q0=por();let S;
  if(mode==='cut'){const t0=tr;tr+=dt;S=script(tr,shot,q0,cut.f0,cut.b0);cues(t0,Math.min(tr,AT.land));if(tr>=AT.land){start(true);return false}}
  else{const want=mode==='busy'?.10+.45*(cut.load||0):mode==='done'?resT:0;cut.fill=(cut.fill||0)+(want-(cut.fill||0))*(1-Math.exp(-dt*(mode==='done'?1.6:3)));cut.busy=(cut.busy||0)+((mode==='busy'?1:0)-(cut.busy||0))*(1-Math.exp(-dt*2));S=still(shot,{fill:cut.fill,busy:cut.busy,done:mode==='done',q:q0,lit:0})}
  const b=S.rab,c=S.cam,fu=post.fin.uniforms;U.uTime.value=shot;U.uFlow.value=.45;U.uNight.value=1;U.uBeat.value=0;
  cam.fov=c.f;cam.near=.1;cam.far=600;cam.position.copy(c.p);if(c.shake)cam.position.y+=c.shake*(calm?.3:1);cam.up.copy(c.up||tmp.set(0,1,0));cam.lookAt(c.l);cam.updateProjectionMatrix();cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  rabbit.root.visible=!!b;const fl=S.fl>0;
  if(b){const sn=Math.sin(b.yaw),cs=Math.cos(b.yaw);const TT=[sn,0,-cs],RT=[cs,0,sn];Object.assign(st,{R:RT,U:[0,1,0],T:TT,x:0,h:0,off:b.P,ph:b.ph,rate:b.rate||1,speed:b.speed,vh:b.vh,air:b.air,airT:b.airT,landT:b.landT,landK:b.landK,lat:0,liq:0,t:shot,lope:b.lope,slope:0,spin:0,bank:0,lunge:0,pose:b.pose,poseW:b.poseW});
    const ru=rabbit.u;ru.uLight.value=S.light;ru.uGain.value=1+.8*Math.exp(-S.ring*3);ru.uLamp.value.copy(room.u.uLamp.value).sub(b.P).normalize();ru.uLampI.value=(.25+.85*S.lamp)*(S.dim??1)*S.wood;ru.uCool.value.copy(S.rec.c).sub(b.P).addScaledVector(cam.up,-.6).normalize();ru.uCoolI.value=S.cool*(S.dim??1)*1.15/(1+Math.max(0,b.P.distanceTo(S.rec.c)-9)*.12);ru.uBlink.value=b.blink||0;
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
// ---- the scene inside the run. The room keeps its own axes; the rail under the rabbit says where they lie in the world
const RW=new THREE.Matrix4(),WR=new THREE.Matrix4(),RQ=new THREE.Quaternion(),PAD=new V3(.25,1.25,.9),ovCam=new THREE.PerspectiveCamera(),sq=new THREE.Quaternion();
function sceneAt(f,base,dt){const S=dw.S=script(AT.land+dw.d,shot,por(),cut.f0,cut.b0),o=place(f,0,base,new V3());RW.makeBasis(new V3(...f.R),new V3(...f.U),new V3(-f.T[0],-f.T[1],-f.T[2]));RQ.setFromRotationMatrix(RW);const c=new V3(PAD.x,S.rec.c.y,PAD.z).applyQuaternion(RQ);RW.setPosition(o.sub(c));WR.copy(RW).invert();
  const ru=rabbit.u,L=v=>v.applyQuaternion(RQ);L(ru.uLamp.value.copy(room.u.uLamp.value).sub(PAD).normalize());L(ru.uCool.value.set(0,1,-.2).normalize());ru.uLampI.value=.25+.85*S.lamp;ru.uCoolI.value=S.cool;ru.uBlink.value=0;
  const F=U.uForm.value;room.u.uForm.value.copy(F);room.u.uLand.value.copy(U.uLand.value);room.u.uPl.value.set(U.uSr.value,U.uK.value);room.update(dt,shot,S,renderer,null)}
// the camera of the scene lets go, and the camera of the run takes over, while both are moving
function handover(f,base){const c=dw.S.cam,m=(x=>x*x*x*(x*(x*6-15)+10))(clamp(dw.d/1.75,0,1));if(m<1){const p=c.p.clone(),up=c.up||new V3(0,1,0);if(c.shake)p.y+=c.shake*(calm?.3:1);ovCam.position.copy(p);ovCam.up.copy(up);ovCam.lookAt(c.l);sq.copy(RQ).multiply(ovCam.quaternion);p.applyMatrix4(RW);cam.position.lerpVectors(p,cam.position,m);cam.quaternion.slerpQuaternions(sq,cam.quaternion.clone(),m);cam.fov=lerp(c.f,cam.fov,m)}
  cam.near=.12;cam.updateProjectionMatrix();cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  ovCam.near=cam.near;ovCam.far=cam.far;ovCam.fov=cam.fov;ovCam.aspect=cam.aspect;ovCam.position.copy(cam.position).applyMatrix4(WR);ovCam.quaternion.copy(RQ).invert().multiply(cam.quaternion);ovCam.updateProjectionMatrix();ovCam.updateMatrixWorld()}

let ready=false;
function frame(dt){if(!ready)return;if(mode!=='run'&&mode!=='pause'&&lanesOn){lx.clearRect(0,0,lc.width,lc.height);lanesOn=false}dt=clamp(dt,0,.1);let fl=true;if(['title','busy','load','cut','done'].includes(mode)){fl=frameRoom(dt);if(mode==='run')return}else if(mode==='run'){frameRun(dt);if(mode!=='run')return}else return;
  if(window.__skip)return;const r=renderer,inRoom=mode!=='run'&&mode!=='pause';r.setRenderTarget(post.main);r.setClearColor(0,1);r.clear();const sc=inRoom?room.scene:scene,rs=dw&&!inRoom?hero:sc;if(inRoom)room.u.uForm.value.z=0;if(rabbit.root.parent!==rs)rs.add(rabbit.root);r.render(sc,cam);if(rs===hero){if(dw.d<2.35)r.render(room.scene,ovCam);r.render(hero,cam)}flame.mesh.visible=fl;if(fl)r.render(over,cam);post.fin.uniforms.uT.value=(T*61)%97;post.render(null)}

// ---------- go
async function boot(){size();const F=document.fonts?.load?.('400 40px Josefin').catch(()=>{});let done=0;const step=p=>{done+=p;$('#bar').style.transform=`scaleX(${Math.min(1,done)})`};const I=async(n,o)=>{const t=tex(await loadImage(BASE+n),o);step(.07);return t};
  const[ld,gs,ta,tb_,nh,ao,cr,ca,s]=await Promise.all([loadImage(BASE+'land.png').then(i=>(step(.08),landTex(i))),I('grass.jpg',{wrap:1,an:touch?4:8}),I('trees_rgb.jpg'),I('trees_a.jpg'),I('ground_nh.jpg',{wrap:1,an:touch?4:8}),I('ground_ao.jpg',{wrap:1,an:4}),I('clouds_rgb.jpg'),I('clouds_a.jpg'),loadFirst().then(x=>(step(.1),x)),rabbit.load(BASE).then(()=>step(.42))]);U.tT.value=ld;U.tGrs.value=gs;U.tTree.value=ta;U.tTreeA.value=tb_;U.tG.value=nh;U.tAO.value=ao;U.tCloud.value=cr;U.tCloudA.value=ca;await F;setSong(s);
  scene.add(slabs.mesh);room.scene.add(rabbit.root);flame.size(touch?128:176,touch?416:576);flame.iters=touch?10:14;ready=true;ui('title');$('#load').remove();window.__ready=true;
  // compile the world's shaders while the title is on screen, so the first second of the run is smooth
  if(!MANUAL)setTimeout(()=>{try{if(renderer.compileAsync)renderer.compileAsync(room.scene,cam).then(()=>renderer.compileAsync(scene,cam)).then(()=>prep(60)).catch(()=>{})}catch(e){}},300)}
// everything the run needs goes to the graphics card once, unseen, so that the moment the record becomes the world does not stutter
function warm(now){if(!now&&mode!=='title')return;const c=cam.clone();c.position.set(0,3,8);c.lookAt(0,0,-20);c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert();U.uK.value=1;const F=U.uForm.value,x=F.x,z=F.z;U.uSr.value=40;U.uCr.value.set(...course.frame(40,F0).p);world.update(40);for(const m of[fx.line,fx.sign,fx.tube,fx.trail])m.visible=true;for(const r of roads.L){r.m.visible=r.t.visible=true;r.t.geometry.setDrawRange(0,3)}for(const v of[[60,1],[1e6,0]]){F.x=v[0];F.z=v[1];renderer.setRenderTarget(room.sh);renderer.render(scene,c)}F.x=x;F.z=z;roads.update(-1e6);
  rabbit.root.visible=true;over.add(rabbit.root);flame.update(1/60,0,c,rabbit,{back:new V3(0,0,1),up:new V3(0,1,0),ctr:rabbit.pos,liq:0,speed:10,lat:0,power:1,burst:0,clear:0});flame.mesh.visible=true;renderer.setRenderTarget(room.sh);renderer.render(over,c);flame.reset();rabbit.root.visible=false;U.uSr.value=course.s(START);world.update(U.uSr.value)}
boot().catch(e=>{console.error(e);const l=$('#load');if(l)l.innerHTML='<p>Something did not load. Refresh the page to try again.</p>'});
if(!MANUAL)renderer.setAnimationLoop(now=>{const ms=now-last;last=now;pads();if(mode==='run')quality(ms);try{frame(ms/1000)}catch(e){if(!frame.said){frame.said=1;console.error(e)}}});
window.__vr={renderer,slabs,frame,play,start,skip,get tr(){return tr},room,begin,get run(){return run},get T(){return T},get mode(){return mode},get course(){return course},get camS(){return camS},get chart(){return chart},setLevel,get rw(){return rw},get song(){return song},sound,flame,cam,ui,take,ownSong,setSong,finish,store,U,world,post,rabbit,pause,resume,calm};
// a page inside Claude may refresh itself with a newer version: keep the run where it was
try{window.claude?.hot?.snapshot?.(()=>({}))}catch(e){}
