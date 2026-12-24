// The opening, as one function of time: where the record is, what the rabbit does, where the camera stands.
// A record hangs in a dark wooden room. Light fills its grooves; an ordinary white rabbit comes out of the dark, looks up; the record lies down;
// the rabbit leaps, lands, and is light. Then the record grows until it is the ground of the world.
import*as THREE from'three';
import{RR,RUNR}from'./room.js';
import{clamp,lerp,smooth}from'./song.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),D=Math.PI/180;
const io=x=>x*x*(3-2*x),out=(x,n=3)=>1-(1-x)**n,span=(a,b,t)=>clamp((t-a)/(b-a),0,1),gs=(x,w)=>Math.exp(-(x/w)*(x/w));
// moments, in seconds from the tap
export const AT={fill:0,enter:1.55,stop:3.45,close:4.35,wide:6.35,tilt:6.55,crouch:7.55,leap:8.05,land:8.83,grow:9.25,end:10.75};
export const START=-2.7;    // song time at which the world takes over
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
const KEYS=[[3.10,'brace'],[3.42,'brace'],[3.66,'stand'],[3.80,'hear'],[3.98,'hear'],[4.22,'see'],[4.55,'see'],[4.72,'gather'],[4.90,'stand'],[5.10,'stand'],[5.46,'up'],[5.70,'up'],[6.05,'gaze'],[7.05,'gaze'],[7.36,'down'],[7.55,'down'],[7.80,'crouch'],[7.92,'low'],[8.05,'low']];
export function poseAt(t){let i=0;while(i<KEYS.length-1&&KEYS[i+1][0]<=t)i++;const a=KEYS[i],b=KEYS[Math.min(i+1,KEYS.length-1)];const p=mix(P[a[1]],P[b[1]],b===a?0:io(span(a[0],b[0],t)));
  // it breathes, its nose never rests, an ear turns to a sound
  p.y+=.0016*Math.sin(t*7.4);p.ch+=.9*Math.sin(t*7.4+.6);p.jaw=2.2*Math.max(0,Math.sin(t*23))*(.4+.6*Math.sin(t*3.1)**2);p.earR+=.16*gs(t-5.86,.07);p.earL-=.12*gs(t-4.44,.06);
  const wg=smooth(7.62,7.72,t)*smooth(8.05,7.95,t);p.z=.0045*wg*Math.sin(t*52);return p}
// ---- the camera: a few fixed places, each drifting a little. q: how much of a standing phone the picture is
const shot=(p,l,f)=>({p,l,f});
export function titleShot(t,q,done=0){const d=lerp(18.6,27.5,q),y=lerp(3.7,4.3,q);const s=shot(V(Math.sin(t*.13)*.55-.6*(1-q),y+Math.sin(t*.17)*.12,d),V(0,lerp(5.0,3.7,q),0),lerp(34,42,q));
  if(done){const side=lerp(-4.9,0,q);s.p.x+=side*.55+1.2*(1-q);s.p.y=lerp(2.6,3.4,q);s.l.x+=side;s.l.y=lerp(4.25,2.7,q);s.p.z=lerp(17.4,27.5,q)}return s}
const follow={p:V(0,0,0),l:V(0,0,0),f:0};
export function script(t,tt,q,end,f0=0,b0=0){ // t: time in the scene; tt: a clock for small movement; end: where the run's own camera will be {r,u,b,dir,up,f}
  const A=AT,S={rec:{c:HOME.clone(),k:1,tilt:0,spin:.9,fill:0,glow:.30,sway:[Math.sin(tt*.55)*.014,Math.sin(tt*.41)*.03,Math.sin(tt*.35)*.01]},lamp:1,wood:1,ring:9,bars:0,shade:1,light:0,cool:0,rab:null,fl:0},R=S.rec;
  R.c.y+=Math.sin(tt*.9)*.10;
  const fill=io(span(0,1.75,t));R.fill=lerp(Math.max(.02,f0),1,fill);R.glow=.30+.70*fill+.10*smooth(5.6,6.6,t);R.spin=lerp(.55+7*b0,8.5,io(span(0,1.6,t)));S.lamp=lerp(1-.35*f0,.50,smooth(.3,2.0,t));S.cool=.10+.95*fill;
  // on the title it hangs small in the dark; it swells to its full size as the light fills it
  const k0=lerp(SMALL,1,io(span(.1,1.9,t)));
  // it lies down on the air before the rabbit
  const ti=io(span(A.tilt,A.tilt+1.35,t));R.tilt=ti;R.c.lerp(V(PAD.x-RUNR,FLAT,PAD.z),io(span(A.tilt+.10,A.tilt+1.40,t)));for(let i=0;i<3;i++)R.sway[i]*=1-ti;
  const on=t>=A.land,g=span(A.grow,A.end,t);if(on){const d=t-A.land;R.c.y-=.16*Math.exp(-d*7)*Math.sin(d*17);}
  R.k=k0*Math.exp(Math.log(64)*Math.pow(g,1.35));const px=PAD.x-RUNR*R.k;if(g>0)R.c.set(px,R.c.y,PAD.z);
  S.wood=smooth(A.grow+.75,A.grow+.05,t);S.lamp*=S.wood*lerp(1,.35,smooth(A.land-.2,A.land+.4,t));R.spin=on?lerp(8.5,2.2,smooth(A.land,A.land+.5,t)):lerp(R.spin,2.6,ti);R.glow*=1+.45*Math.exp(-Math.max(0,t-A.land)*3)*(on?1:0);
  // ---- the rabbit
  const B={P:V(0,0,0),yaw:0,ph:0,rate:0,speed:0,air:false,airT:0,vh:0,landT:9,landK:0,poseW:0,pose:null,lope:1};
  const u=out(span(A.enter,A.stop,t),1.9),dist=u*LEN;way.getPointAt(clamp(u,0,1),B.P);const tg=way.getTangentAt(clamp(u,0,1),V(0,0,0));let h=Math.atan2(tg.x,-tg.z);const v=LEN*1.9*(1-span(A.enter,A.stop,t))**.9/(A.stop-A.enter);
  B.ph=dist/3.9;B.speed=t<A.stop?v:0;B.rate=v/3.9;B.poseW=smooth(3.10,3.36,t);B.pose=poseAt(t);
  // a small hop to face the light
  {const w=span(4.70,4.98,t);if(h<0)h+=0;const h1=0;let dh=h1-h;dh=Math.atan2(Math.sin(dh),Math.cos(dh));h+=dh*io(w);B.P.y+=.42*Math.sin(Math.PI*w);B.hop=w}
  if(t>=A.leap&&t<A.land){const w=span(A.leap,A.land,t),L=A.land-A.leap,H=2.0;B.P.lerpVectors(STOP,PAD,w);B.P.y=FLAT*w+4*H*w*(1-w);B.vh=(FLAT+4*H*(1-2*w))/L*1.25;B.air=true;B.airT=t-A.leap;B.speed=16;B.poseW=smooth(A.leap+.07,A.leap,t);h=0}
  if(on){const d=t-A.land;B.P.copy(PAD);B.P.y=R.c.y;h=0;B.landT=d;B.landK=1;B.speed=lerp(12,24,smooth(0,1.4,d));B.lope=smooth(1.3,.3,d);B.ph=.92+d*lerp(1.7,2.3,smooth(0,1.2,d));B.rate=2.2;B.poseW=0}
  B.yaw=h;S.light=on?smooth(0,.55,t-A.land):0;S.ring=on?t-A.land:9;S.ringP=PAD;S.fl=on?smooth(.05,.45,t-A.land):0;S.shade=S.wood;S.dim=smooth(-19,-4,B.P.z);S.rab=t>=A.enter?B:null;
  // ---- the camera
  let c;const po=q;if(t<A.enter){c=titleShot(tt,q);const w=span(0,A.enter+.3,t);c.p.lerp(V(c.p.x*.3,4.6,lerp(13.5,21,q)),w*w*.9);c.l.lerp(V(0,5.3,0),w*w)}
  else if(t<A.close){const w=span(A.enter,A.close,t);c=shot(V(lerp(-5.1,-4.3,w)*(1-.55*po),lerp(.75,1.05,w)+po*.5,lerp(11.4,11.0,w)+po*3.4),V(lerp(lerp(1.3,2.7,po),lerp(.7,.45,po),io(w)),lerp(3.0,2.65,io(w))+po*.35,lerp(-2.,2.2,io(w))),lerp(44,60,po))}
  else if(t<A.wide){const w=span(A.close,A.wide,t);const y=lerp(1.16,1.62,smooth(5.0,5.55,t));c=shot(V(lerp(-2.35,-1.85,w),lerp(.80,1.30,smooth(4.9,5.7,t)),lerp(2.75,2.35,w)-po*1.0),V(STOP.x+.42*(1-po),y-.02,STOP.z-.35),lerp(30,44,po))}
  else{ // from behind, and it never lets go again
    const w=span(A.wide,A.leap,t);c=shot(V(lerp(1.55,1.15,w)*(1-.5*po),lerp(.95,1.75,io(w)),lerp(13.7,12.7,w)+po*3.2),V(lerp(.1,.15,w),lerp(3.75,1.45,io(span(A.tilt,A.crouch+.3,t))),0),lerp(48,62,po));
    if(t>A.leap-.1){const m=io(span(A.leap-.1,A.land+.25,t));const pp=V(lerp(.9,.55,m),B.P.y*.62+lerp(1.5,2.5,m),B.P.z+lerp(5.9,5.4,m)+po*2.2);const ll=V(.15,B.P.y*.55+lerp(1.6,.8,m),B.P.z-lerp(4,7,m));c.p.lerp(pp,m);c.l.lerp(ll,m);c.f=lerp(c.f,lerp(58,70,po),m)}
    if(end&&t>A.land+.1){const m=io(span(A.land+.1,A.end-.12,t));const p1=B.P.clone().add(V(end.r,end.u,end.b));c.l.sub(c.p).normalize().lerp(end.dir,m).normalize();c.p.lerp(p1,m);c.l.multiplyScalar(20).add(c.p);c.f=lerp(c.f,end.f,m);c.up=V(0,1,0).lerp(end.up,m).normalize()}
    if(on){const d=t-A.land;c.shake=.05*Math.exp(-d*7)*Math.sin(d*55)}}
  S.cam=c;S.bars=(1-q)*.085*smooth(0,.7,t)*smooth(A.end,A.end-.7,t);return S}
// before the first tap, and after the last note
export function still(tt,o){const S=script(-9,tt,0,null),R=S.rec;S.rab=null;R.fill=o.fill||0;R.glow=.34+.10*Math.sin(tt*1.1)+.6*(o.fill||0);R.spin=.55+7*(o.busy||0);S.lamp=1-.35*(o.fill||0);if(o.done)R.k=1;S.cool=.12+.9*(o.fill||0);
  if(o.done){const B=S.rab={P:V(lerp(-3.4,2.5,o.q),0,lerp(4.6,5.2,o.q)),yaw:lerp(.62,-.42,o.q),ph:0,rate:0,speed:0,air:false,airT:0,vh:0,landT:9,landK:0,lope:1,poseW:1};const w=.5+.5*Math.sin(tt*.33);B.pose=mix(P.gaze,P.up,w*.6);B.pose.yaw=(o.q?6:10)+5*Math.sin(tt*.21);B.pose.y+=.0016*Math.sin(tt*5);B.pose.ch+=.8*Math.sin(tt*5+.5);B.pose.jaw=2.2*Math.max(0,Math.sin(tt*21))*Math.max(0,Math.sin(tt*.9));B.pose.earR+=.16*gs(tt%5.3-2.1,.07);B.pose.earL-=.13*gs(tt%7.9-5.2,.07);S.dim=1;S.light=o.lit||0}
  S.cam=titleShot(tt,o.q,o.done);return S}
