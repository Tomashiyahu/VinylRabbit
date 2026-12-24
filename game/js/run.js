// One run. Two directions, nothing else: left and right. Near an orb on that side, the slide becomes a pull —
// the rabbit turns to liquid light and arrives exactly on the beat. Every lip throws it into the air by itself.
import{STEP,REACH,LATE,clamp,lerp,smooth}from'./song.js';
import{Body}from'./course.js';
export class Run{
  constructor(course,notes,o={}){this.c=course;this.N=notes;this.step=o.step||STEP;for(const n of notes){n.st=0;n.x=null;n.xs=null;n.cT=0}this.body=new Body(course);this.cur=0;this.x=0;this.vx=0;this.lift=0;this.vl=0;this.lat=0;
    this.keys={};this.want=null;this.dash=null;this.ride=null;this.flow=.3;this.flowS=.3;this.K=.96;this.chain=0;this.best=0;this.got=0;this.seen=0;this.surges=0;this.liq=0;this.liqT=0;this.hitT=9;this.dashT=9;this.dir=0;this.err=[];this.adj=0;this.ev=[];this.dim=0;this.t=-3}
  emit(type,o={}){this.ev.push({type,...o})}
  // how far to the side one may go here: ridges are narrow
  room(t){const c=this.c,z=c.get4(c.shape,c.s(t),this._s||(this._s=[0,0,0,0]));return Math.min(z[1]-1.8,lerp(9.5,14,z[2]))}
  // orbs settle into the world a second before they arrive; until then they are still swinging in from the side
  place(t,dt){const N=this.N;let ref=this.dash?this.dash.n?this.dash.n.x:this.dash.x1:this.x;const lvl=this.flow>.80?3:this.flow>.48?2:1;for(let i=this.cur;i<N.length;i++){const n=N[i],w=n.t-t;if(w>2.6)break;if(n.st===0&&n.x===null&&n.vis===undefined){n.vis=n.tier<=lvl;}if(!n.vis){if(n.st===0)n.st=9;continue}if(n.st===-1||n.st===1){if(n.st===1)ref=n.x;continue}if(n.st===9)continue;
      if(!n.fix){const lim=Math.min(this.room(n.t)-1,10.5);let q=ref+n.d*this.step;if(Math.abs(q)>lim){const o=ref-n.d*this.step;if(Math.abs(o)<=lim){q=o;n.sd=-n.d}else q=clamp(q,-lim,lim)}else n.sd=n.d;n.x=q;if(w<.95){n.fix=true;this.seen++}}
      n.xs=n.xs===null?n.x:n.xs+(n.x-n.xs)*(1-Math.exp(-dt*10));ref=n.x}}
  find(dir,tj,far=REACH){let b=null;for(let i=this.cur;i<this.N.length;i++){const n=this.N[i];if(n.t>tj+far)break;if(n.st!==0||n.x===null||n.t<tj-LATE)continue;const dx=n.x-this.x;if(dir===0||Math.abs(dx)<1.3||Math.sign(dx)===dir){if(!b)b=n}}return b}
  press(dir,t){this.keys[dir]=true;const tj=t-this.adj;if(this.dash&&this.dash.n&&this.dash.t1-t>.03){this.want={dir,t,q:true};return}if(this.dash&&this.dash.n)this.arrive(t);
    const n=this.find(dir,tj);if(n)return this.pull(n,t,n.t-tj);
    if(this.find(dir,tj,.62))this.want={dir,t};
    this.ride=null;if(dir){const lim=this.room(t),x1=clamp(this.x+dir*this.step*.56,-lim,lim);this.dash={n:null,x0:this.x,l0:this.lift,x1,l1:0,t0:t,t1:t+.13,p:1};this.dir=dir;this.dashT=0;this.vx=dir*13;this.liqT=Math.max(this.liqT,.10);this.emit('slide',{dir})}}
  release(dir){this.keys[dir]=false}
  // the magnet: pressed early, it gathers speed; pressed on the beat, it snaps
  pull(n,t,lead){n.st=2;n.press=lead;const T=Math.max(.085,lead);this.dash={n,x0:this.x,l0:this.lift,x1:n.x,l1:n.lh??0,t0:t,t1:t+T,p:lead>.085?1+1.5*smooth(.085,.34,lead):.42};this.dir=Math.sign(n.x-this.x)||n.sd||n.d;this.dashT=0;this.want=null;this.ride=null;this.emit('pull',{n,T});this.dim=0}
  arrive(t){const d=this.dash,n=d.n;this.dash=null;this.x=d.x1;this.lift=d.l1;this.vl=0;this.vx=0;if(n)this.catch(n,t,n.press)}
  catch(n,t,lead){n.st=1;n.cT=t;const surge=lead!==undefined&&Math.abs(lead)<=.085;n.g=surge;this.got++;if(surge)this.surges++;this.chain++;this.best=Math.max(this.best,this.chain);this.flow=clamp(this.flow+(surge?.062:lead===undefined?.018:.036),0,1);this.hitT=0;this.liqT=Math.max(this.liqT,.10);
    if(lead!==undefined&&Math.abs(lead)<.17){this.err.push(-lead);if(this.err.length>14)this.err.shift();if(this.err.length>=8){const m=[...this.err].sort((p,q)=>p-q)[this.err.length>>1];this.adj=clamp(this.adj+m*.04,-.05,.12)}}
    let nx=null;for(let i=n.i+1;i<this.N.length;i++){const q=this.N[i];if(q.vis!==false&&q.st===0){nx=q;break}}
    // a long note carries the rabbit along a curve of light; a chain keeps it liquid
    const gap=nx?nx.t-t:9;if(n.dur>1.05&&gap>.95){const T=Math.min(n.dur*.92,gap-.45,2.6);this.ride={x:this.x,l:this.lift,t0:t,t1:t+T,a:(this.x>0?-1:1)*Math.min(4.2,this.step),w:T>1.5?1:.5}}else if(this.chain>1&&gap<.60)this.liqT=Math.max(this.liqT,gap);
    this.emit('catch',{n,surge})}
  update(t,dt){const N=this.N,tj=t-this.adj;this.t=t;this.place(t,dt);
    // the magnet also answers a held key, and a press that came a touch too soon
    if(!this.dash||!this.dash.n){let dir=null;if(this.want){if(t-this.want.t<.34)dir=this.want.dir;else this.want=null}if(dir===null&&!this.dash&&this.keys[-1]!==this.keys[1])dir=this.keys[-1]?-1:this.keys[1]?1:null;if(dir!==null){const n=this.find(dir,tj,.24);if(n)this.pull(n,t,n.t-tj)}}
    if(this.dash){const d=this.dash,u=clamp((t-d.t0)/(d.t1-d.t0),0,1),e=Math.pow(u,d.p),x0=this.x;this.x=lerp(d.x0,d.x1,e);this.lift=lerp(d.l0,d.l1,e);if(u>=1){if(d.n)this.arrive(t);else this.dash=null}}
    else if(this.ride){const r=this.ride,u=(t-r.t0)/(r.t1-r.t0);if(u>=1){this.ride=null}else{this.x=r.x+r.a*Math.sin(Math.PI*2*r.w*u)*(r.w===1?.8:1);this.lift=lerp(r.l,.6,smooth(0,.4,u))+.35*Math.sin(u*9);this.liqT=Math.max(this.liqT,.06);this.flow=clamp(this.flow+dt*.03,0,1)}}
    else{const L=this.keys[-1]?1:0,R=this.keys[1]?1:0,to=(R-L)*17;this.vx+=clamp(to-this.vx,-dt*(to?120:70),dt*(to?120:70));this.x+=this.vx*dt;if(t<0||this.body.kick&&this.body.kick.final)this.x*=Math.exp(-dt*2);
      const w=this.body.air?4.2:9,e=this.lift,k=Math.exp(-w*dt),q=this.vl+w*e;this.lift=(e+q*dt)*k;this.vl=(this.vl-w*q*dt)*k}
    const lim=this.room(t);if(Math.abs(this.x)>lim){this.x=clamp(this.x,-lim,lim);this.vx*=Math.exp(-dt*20)}
    // orbs that went by: brushing one is enough to drink it
    while(this.cur<N.length){const n=N[this.cur];if(n.st===0&&n.vis){if(tj>=n.t&&Math.abs(n.x-this.x)<1.7&&!this.dash)this.catch(n,t);else if(tj>n.t+LATE){n.st=-1;n.cT=t;this.chain=0;this.flow=clamp(this.flow-.045,0,1);this.dim=1;this.emit('gone',{n})}else break}else if(n.st===0||n.st===2)break;this.cur++}
    const px=this.px??this.x;this.px=this.x;const lv=dt>0?(this.x-px)/dt:0;this.lat+=(clamp(lv,-60,60)-this.lat)*(1-Math.exp(-dt*26));this.dashT+=dt;this.hitT+=dt;
    this.body.step(t,dt,this.x);if(this.body.ev)this.emit(this.body.ev,{k:this.body.impact});
    this.liqT=Math.max(0,this.liqT-dt);const on=this.dash&&this.dash.n||this.liqT>0?1:0;this.liq+=(on-this.liq)*(1-Math.exp(-dt*(on?30:8.5)));this.dim*=Math.exp(-dt*(this.chain>0?8:1.1));
    this.flow=clamp(this.flow-dt*.007,0,1);this.flowS+=(this.flow-this.flowS)*(1-Math.exp(-dt*1.7));const Kt=.94+.34*this.flowS;this.K+=(Kt-this.K)*(1-Math.exp(-dt*1.3))}
  get share(){return this.seen?Math.min(1,this.got/this.seen):0}
}
// a player that never tires: for tests
export class Auto{constructor(run,sd=0,skip=0){this.r=run;this.sd=sd;this.skip=skip;this.q=null;this.n=null;this.rel=null}
  step(t){const r=this.r;if(this.rel&&t>=this.rel.t){r.release(this.rel.d,t);this.rel=null}
    if(!this.n||this.n.st!==0){this.n=null;for(let i=r.cur;i<r.N.length&&r.N[i].t<t+1;i++){const n=r.N[i];if(n.st===0&&n.vis&&n.fix&&!n.no){if(Math.random()<this.skip){n.no=1;continue}this.n=n;this.q=n.t-.03+(Math.random()+Math.random()+Math.random()-1.5)*this.sd;break}}}
    if(this.n&&t>=this.q){const d=Math.sign(this.n.x-r.x)||1;r.press(d,t);this.rel={d,t:t+.07};this.n.no=1;this.n=null}}}
