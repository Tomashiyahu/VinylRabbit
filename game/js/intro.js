// The opening, as one function of time: where the record is, what the rabbit does, where the camera stands.
// A record hangs in a dark wooden room. Light fills its grooves; an ordinary white rabbit comes out of the dark, looks up; the record lies down;
// the rabbit leaps, lands, and is light. Then the record grows until it is the ground of the world.
import*as THREE from'three';
import{RR,RUNR}from'./room.js';
import{clamp,lerp,smooth}from'./song.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),D=Math.PI/180;
const io=x=>x*x*(3-2*x),out=(x,n=3)=>1-(1-x)**n,span=(a,b,t)=>clamp((t-a)/(b-a),0,1),gs=(x,w)=>Math.exp(-(x/w)*(x/w));
// moments, in seconds from the tap. From the landing on, the run itself is already under way: the room and the record are only what is left of the scene around it
export const AT={fill:0,enter:1.40,stop:3.30,close:4.25,hop:4.55,rise:5.02,wide:6.25,tilt:6.40,crouch:7.30,leap:7.92,land:9.02,grow:9.24};
export const START=-3.25,AGAIN=-1.9,DAWN=3.9;    // song time at the landing; at the start of a run without the scene; how long the scene lingers in the world
const SMALL=.7;   // the record on the title, beside its size in the run
const HOME=V(0,5.75,0),FLAT=1.25,STOP=V(.25,0,6.7),PAD=V(.25,FLAT,.9);
const way=new THREE.CatmullRomCurve3([V(7.0,0,-24),V(6.6,0,-12),V(5.6,0,-2),V(4.2,0,4.2),V(2.4,0,6.5),STOP],false,'centripetal');way.arcLengthDivisions=400;const LEN=way.getLength();
// ---- poses (degrees; see Rabbit.pose)
const REST={x:0,y:-.012,pit:-11,sp:-2,ch:0,nk:10,hd:4,yaw:0,roll:0,hang:0,earL:0,earR:0,earBack:0,jaw:0,tail:0};
const P={brace:{x:.030,y:-.034,pit:-4,sp:0,nk:4,hd:0,earBack:.55},
  stand:{},
  hear:{y:-.008,nk:18,hd:8,yaw:24,earL:-.20,earR:-.14},
  see:{y:-.006,pit:-8,nk:22,hd:18,yaw:72,roll:-4,earL:-.18,earR:-.10},
  gather:{x:.012,y:-.040,pit:-9,nk:14,hd:14,yaw:28,earBack:.35},
  up:{x:.012,y:-.026,pit:58,sp:10,ch:4,nk:-16,hd:-24,hang:1,earL:-.10,earR:-.04},
  gaze:{x:.014,y:-.022,pit:62,sp:11,ch:5,nk:-10,hd:-10,hang:1,earL:.06,earR:.12},
  down:{nk:16,hd:14,earL:-.05,earR:-.02},
  crouch:{x:.030,y:-.056,pit:-8,sp:-3,nk:20,hd:14,earBack:.75,earL:.1,earR:.1},
  low:{x:.036,y:-.064,pit:-10,sp:-4,nk:24,hd:16,earBack:1}};
const mix=(a,b,u)=>{const o={};for(const k in REST)o[k]=lerp(a[k]??REST[k],b[k]??REST[k],u);return o};
P.skid={x:.052,y:-.036,pit:9,sp:4,ch:4,nk:-6,hd:-8,earBack:.0,earL:.55,earR:.48,tail:18};
P.shake={y:-.006,nk:8,hd:-6,roll:15,yaw:-8,earL:.35,earR:-.25};P.shake2={y:-.006,nk:8,hd:-6,roll:-13,yaw:7,earL:-.25,earR:.35};
P.freeze={x:-.004,y:.004,pit:-5,nk:26,hd:-2,yaw:30,earL:-.34,earR:-.30};
P.reach={x:.020,y:-.010,pit:66,sp:14,ch:8,nk:-14,hd:-20,hang:1,earL:.16,earR:.24,wave:[-.006,.010,0]};
P.awe={x:.010,y:-.026,pit:60,sp:9,ch:3,nk:-4,hd:-16,yaw:-7,roll:9,hang:1,earL:.02,earR:.30,wave:[0,.004,0]};
P.dare={x:.004,y:-.010,pit:-4,nk:20,hd:10,earL:-.22,earR:-.22};
P.coil={x:.050,y:-.074,pit:-15,sp:-6,ch:-2,nk:26,hd:20,earBack:.4,earL:.30,earR:.30,tail:-14};
// when the body decides on the next shape; how it gets there is left to its weight
const BEATS=[[3.02,'skid'],[3.36,'brace'],[3.50,'shake'],[3.61,'shake2'],[3.72,'stand'],[3.86,'freeze'],[4.18,'see'],[4.42,'gather'],[4.62,'stand'],[4.88,'crouch'],[5.02,'reach'],[5.42,'gaze'],[5.86,'awe'],[6.70,'gaze'],[7.02,'dare'],[7.28,'crouch'],[7.62,'coil']];
// each part has its own weight: the hips are heavy and lead, the head follows them, the ears come last and overshoot. [stiffness, damping, delay]
const PART={x:[17,.80,0],y:[17,.72,0],pit:[14,.74,0],sp:[14,.70,.02],ch:[13,.68,.04],hang:[13,.85,.04],nk:[15,.62,.05],hd:[17,.58,.07],yaw:[13,.66,.02],roll:[15,.55,.06],earL:[13,.26,.10],earR:[11.5,.24,.13],earBack:[14,.8,.02],tail:[15,.35,.08],jaw:[20,1,0]};
const FPS=120,TAB={};{const from=2.9,n=Math.ceil((AT.land+.4-from)*FPS);for(const k in PART){const[w,z,d]=PART[k],T=TAB[k]=new Float32Array(n);let v=0,x=P.brace[k]??REST[k]??0,j=0;for(let i=0;i<n;i++){const t=from+i/FPS-d;while(j<BEATS.length-1&&BEATS[j+1][0]<=t)j++;const g=t<BEATS[0][0]?P.brace[k]??REST[k]??0:P[BEATS[j][1]][k]??REST[k]??0;for(let q=0;q<4;q++){const h=1/FPS/4;v+=((g-x)*w*w-2*z*w*v)*h;x+=v*h}T[i]=x}}TAB.from=from;TAB.n=n}
export function poseAt(t){const p={...REST},f=clamp((t-TAB.from)*FPS,0,TAB.n-1.001),i=Math.floor(f);for(const k in PART)p[k]=lerp(TAB[k][i],TAB[k][i+1],f-i);p.hang=clamp(p.hang,0,1);p.earBack=clamp(p.earBack,0,1);
  let j=0;while(j<BEATS.length-1&&BEATS[j+1][0]<=t)j++;p.wave=P[BEATS[j][1]].wave;
  // it breathes, faster after the run; its nose never rests; an ear turns to a sound
  const br=1+1.6*gs(t-3.7,.6);p.y+=.0018*Math.sin(t*8.4)*br;p.ch+=1.2*Math.sin(t*8.4+.6)*br;p.jaw=2.4*Math.max(0,Math.sin(t*23))*(.4+.6*Math.sin(t*3.1)**2);p.earR+=.22*gs(t-5.95,.07);p.earL-=.16*gs(t-6.12,.06);p.hd+=1.2*Math.sin(t*1.9);p.yaw+=1.5*Math.sin(t*1.3+1);
  // the paws knead, the hips wriggle, wound up before the leap
  const wg=smooth(7.52,7.62,t)*smooth(7.92,7.82,t);p.z=.0060*wg*Math.sin(t*44);p.roll+=2.5*wg*Math.sin(t*44+1);return p}
const blink=(t,L)=>{let b=0;for(const[a,d]of L){const u=(t-a)/d;if(u>-1&&u<1)b=Math.max(b,(1-u*u)**1.5*1.25)}return Math.min(1,b)};
const BLINKS=[[3.55,.11],[3.99,.07],[4.60,.09],[5.60,.10],[6.55,.14],[7.12,.08]];
// ---- the camera: a few fixed places, each drifting a little. q: how much of a standing phone the picture is
const shot=(p,l,f)=>({p,l,f});
export function titleShot(t,q,done=0){const d=lerp(18.6,27.5,q),y=lerp(3.7,4.3,q);const s=shot(V(Math.sin(t*.13)*.55-.6*(1-q),y+Math.sin(t*.17)*.12,d),V(0,lerp(5.0,3.7,q),0),lerp(34,42,q));
  if(done){const side=lerp(-4.9,0,q);s.p.x+=side*.55+1.2*(1-q);s.p.y=lerp(2.6,3.4,q);s.l.x+=side;s.l.y=lerp(4.25,2.7,q);s.p.z=lerp(17.4,27.5,q)}return s}
const follow={p:V(0,0,0),l:V(0,0,0),f:0};
// time runs thick at the top of the leap
const slow=u=>u+.62*Math.sin(2*Math.PI*u)/(2*Math.PI);
export function script(t,tt,q,f0=0,b0=0){ // t: time in the scene; tt: a clock for small movement
  const A=AT,S={rec:{c:HOME.clone(),k:1,tilt:0,spin:.9,fill:0,glow:.30,sway:[Math.sin(tt*.55)*.014,Math.sin(tt*.41)*.03,Math.sin(tt*.35)*.01]},lamp:1,wood:1,ring:9,bars:0,shade:1,light:0,cool:0,rab:null,fl:0},R=S.rec;
  R.c.y+=Math.sin(tt*.9)*.10;
  const fill=io(span(0,1.75,t));R.fill=lerp(Math.max(.02,f0),1,fill);R.glow=.30+.70*fill+.10*smooth(5.6,6.6,t);R.spin=lerp(.55+7*b0,8.5,io(span(0,1.6,t)));S.lamp=lerp(1-.35*f0,.50,smooth(.3,2.0,t));S.cool=.10+.95*fill;
  // on the title it hangs small in the dark; it swells to its full size as the light fills it
  const k0=lerp(SMALL,1,io(span(.1,1.9,t)));
  // it lies down on the air before the rabbit
  const ti=io(span(A.tilt,A.tilt+1.35,t));R.tilt=ti;R.c.lerp(V(PAD.x-RUNR,FLAT,PAD.z),io(span(A.tilt+.10,A.tilt+1.40,t)));for(let i=0;i<3;i++)R.sway[i]*=1-ti;
  const on=t>=A.land,g=span(A.grow+.22,A.grow+3.2,t);if(on){const d=t-A.land;R.c.y-=.16*Math.exp(-d*7)*Math.sin(d*17);}
  R.k=k0*Math.exp(Math.log(230)*Math.pow(g,1.18));const px=PAD.x-RUNR*R.k;if(g>0)R.c.set(px,R.c.y,PAD.z);
  {const d=t-A.land;S.wood=smooth(1.1,.2,d);S.gone=on?-2.5+17*Math.pow(d,1.45)+4*d:-99;S.veil=on?smooth(1.0,.12,d):1;S.lamp*=S.wood}R.spin=on?lerp(8.5,2.2,smooth(A.land,A.land+.5,t)):lerp(R.spin,2.6,ti);R.glow*=1+.45*Math.exp(-Math.max(0,t-A.land)*3)*(on?1:0);
  // ---- the rabbit
  const B={P:V(0,0,0),yaw:0,ph:0,rate:0,speed:0,air:false,airT:0,vh:0,landT:9,landK:0,poseW:0,pose:null,lope:1};
  const u=out(span(A.enter,A.stop,t),1.9),dist=u*LEN;way.getPointAt(clamp(u,0,1),B.P);const tg=way.getTangentAt(clamp(u,0,1),V(0,0,0));let h=Math.atan2(tg.x,-tg.z);const v=LEN*1.9*(1-span(A.enter,A.stop,t))**.9/(A.stop-A.enter);
  B.ph=dist/3.9;B.speed=t<A.stop?v:0;B.rate=v/3.9;B.poseW=smooth(2.98,3.22,t);B.pose=poseAt(t);
  // a small hop to face the light
  {const w=span(A.hop,A.hop+.28,t);if(h<0)h+=0;const h1=0;let dh=h1-h;dh=Math.atan2(Math.sin(dh),Math.cos(dh));h+=dh*io(w);B.P.y+=.42*Math.sin(Math.PI*w);B.hop=w;const sk=span(2.95,A.stop,t);B.skid=sk<1?sk:0}
  {const w=span(2.98,3.22,t);B.P.y+=.34*w*(1-w)*4*.5}B.blink=blink(t,BLINKS);
  if(t>=A.leap&&t<A.land){const w=slow(span(A.leap,A.land,t)),L=(A.land-A.leap)*.72,H=2.35;B.P.lerpVectors(STOP,PAD,w);B.P.y=FLAT*w+4*H*w*(1-w);B.vh=(FLAT+4*H*(1-2*w))/L*1.25;B.air=true;B.airT=t-A.leap;B.speed=16;B.poseW=smooth(A.leap+.10,A.leap,t);h=0}
  if(on){const d=t-A.land;B.P.copy(PAD);B.P.y=R.c.y;h=0;B.landT=d;B.landK=1;B.speed=lerp(12,24,smooth(0,1.4,d));B.lope=smooth(1.3,.3,d);B.ph=.92+d*lerp(1.7,2.3,smooth(0,1.2,d));B.rate=2.2;B.poseW=0}
  B.yaw=h;S.light=on?smooth(0,.55,t-A.land):0;S.ring=on?t-A.land:9;S.ringP=PAD;S.fl=on?smooth(.05,.45,t-A.land):0;S.shade=1;S.dim=smooth(-19,-4,B.P.z);S.rab=t>=A.enter&&!on?B:null;
  // ---- the camera
  let c;const po=q,hand=(x,k)=>{x.p.x+=k*(Math.sin(tt*1.7)*.6+Math.sin(tt*2.9+1)*.4);x.p.y+=k*(Math.sin(tt*2.1+2)*.6+Math.sin(tt*3.7)*.3);x.l.x+=k*.5*Math.sin(tt*1.3+3);x.l.y+=k*.5*Math.sin(tt*1.9);return x};
  if(t<A.enter){c=titleShot(tt,q);const w=span(0,A.enter+.3,t);c.p.lerp(V(c.p.x*.3,4.6,lerp(13.5,21,q)),w*w*.9);c.l.lerp(V(0,5.3,0),w*w)}
  else if(t<A.close){ // low on the boards: it comes out of the dark, slides toward the lens, and the lens gives way and settles
    const w=span(A.enter,A.close,t),r=out(span(A.enter,A.stop+.1,t),2.2),k=io(span(A.stop-.1,A.close+.2,t));
    c=shot(V(lerp(lerp(-4.6,-2.9,r),-2.5,k)*(1-.55*po),lerp(lerp(.42,.62,r),.86,k)+po*.5,lerp(lerp(9.2,12.2,r),11.4,k)+po*3.4),V(lerp(lerp(lerp(2.5,4.6,po),lerp(.75,2.1,po),r),lerp(.3,.35,po),k),lerp(lerp(2.4,2.0,r),2.25,k)+po*.35,lerp(-5,2.6,r)),lerp(lerp(42,46,r),41,k)+16*po);c.up=V(Math.sin(.045*(1-r)),1,0);hand(c,.018+.05*(1-r));
    c.shake=.07*Math.exp(-Math.max(0,t-3.02)*7)*(t>3.02?1:0)*Math.sin((t-3.02)*50)}
  else if(t<A.wide){ // its face, and the light on it. The lens circles in as it rises
    const w=span(A.close,A.wide,t),e=io(w),y=lerp(1.10,1.78,io(span(A.rise-.12,A.rise+.30,t)))-.16*io(span(5.35,6.0,t));
    c=shot(V(lerp(-2.55,-1.05,e),lerp(.62,1.22,io(span(4.8,6.0,t))),lerp(3.35,2.35,e)-po*1.0),V(STOP.x+lerp(.46,.30,e)*(1-po),y,STOP.z-.35),lerp(37,31,e)+14*po);hand(c,.012)}
  else{ // from behind, and it never lets go again
    const w=span(A.wide,A.leap,t),e=io(w);c=shot(V(lerp(2.0,1.0,e)*(1-.5*po),lerp(.55,2.35,e),lerp(13.9,12.0,e)+po*3.2),V(lerp(.1,.18,e),lerp(3.9,1.55,io(span(A.tilt+.1,A.crouch+.2,t))),0),lerp(46,56,e)+14*po);hand(c,.014);
    if(t>A.leap-.1){const m=io(span(A.leap-.1,A.land+.15,t)),u=span(A.leap,A.land,t),sw=Math.sin(Math.PI*u);const pp=V(lerp(1.0,.55,m)+1.5*sw*(1-po*.6),B.P.y*.55+lerp(1.15,2.5,m)-.75*sw,B.P.z+lerp(5.2,5.6,m)-.7*sw+po*2.2);const ll=V(.15,B.P.y*lerp(.9,.55,m)+lerp(1.2,.8,m),B.P.z-lerp(3,7,m));const k=io(span(A.leap-.1,A.leap+.35,t));c.p.lerp(pp,k);c.l.lerp(ll,k);c.f=lerp(c.f,lerp(54,62,u)+12*po,k);c.up=V(-.07*sw*(1-po),1,0)}
    if(on){const d=t-A.land;c.shake=.07*Math.exp(-d*6)*Math.sin(d*46);const h=io(span(.10,1.5,d));c.p.y+=3.4*h;c.p.z+=2.6*h;c.l.y-=.2*h}}
  S.cam=c;S.bars=(1-q)*.085*smooth(0,.7,t)*smooth(A.land+1.5,A.land+.3,t);return S}
// before the first tap, and after the last note
export function still(tt,o){const S=script(-9,tt,0),R=S.rec;S.rab=null;R.fill=o.fill||0;R.glow=.34+.10*Math.sin(tt*1.1)+.6*(o.fill||0);R.spin=.55+7*(o.busy||0);S.lamp=1-.35*(o.fill||0);if(o.done)R.k=1;S.cool=.12+.9*(o.fill||0);
  if(o.done){const B=S.rab={P:V(lerp(-3.4,2.5,o.q),0,lerp(4.6,5.2,o.q)),yaw:lerp(.62,-.42,o.q),ph:0,rate:0,speed:0,air:false,airT:0,vh:0,landT:9,landK:0,lope:1,poseW:1};const w=.5+.5*Math.sin(tt*.33);B.pose=mix(P.gaze,P.up,w*.6);B.pose.yaw=(o.q?6:10)+5*Math.sin(tt*.21);B.pose.y+=.0016*Math.sin(tt*5);B.pose.ch+=.8*Math.sin(tt*5+.5);B.pose.jaw=2.2*Math.max(0,Math.sin(tt*21))*Math.max(0,Math.sin(tt*.9));B.pose.earR+=.16*gs(tt%5.3-2.1,.07);B.pose.earL-=.13*gs(tt%7.9-5.2,.07);S.dim=1;S.light=o.lit||0;B.blink=blink(tt%4.3,[[1.2,.09],[3.1,.08],[3.32,.08]])}
  S.cam=titleShot(tt,o.q,o.done);return S}
