// One run. Two directions, nothing else: left and right. Near an orb on that side, the slide becomes a pull —
// the rabbit turns to liquid light and arrives exactly on the beat. Every lip throws it into the air by itself.
import{STEP,REACH,LATE,clamp,lerp,smooth}from'./song.js';
import{Body}from'./course.js';
export class Run{
  constructor(course,notes,o={}){this.c=course;this.N=notes;this.step=o.step||STEP;for(const n of notes){n.st=0;n.x=null;n.xs=null;n.cT=0}this.body=new Body(course);this.cur=0;this.nx=0;this.vis=[];this.aim=null;this.surf=0;this.x=0;this.vx=0;this.lift=0;this.vl=0;this.lat=0;
    this.keys={};this.want=null;this.dash=null;this.flow=.3;this.flowS=.3;this.K=.96;this.chain=0;this.best=0;this.got=0;this.seen=0;this.surges=0;this.liq=0;this.liqT=0;this.hitT=9;this.dashT=9;this.dir=0;this.err=[];this.adj=0;this.ev=[];this.dim=0;this.t=-3}
  emit(type,o={}){this.ev.push({type,...o})}
  // how far to the side one may go here: ridges are narrow
  room(t){const c=this.c,z=c.get4(c.shape,c.s(t),this._s||(this._s=[0,0,0,0]));return Math.min(z[1]*1.16,lerp(9.5,15,z[2]))}   // canyon walls can be ridden
  // the next few seconds are written into the world: which orbs appear (more when you fly high) and where they lie
  place(t){const N=this.N;const lvl=this.flow>.80?3:this.flow>.48?2:1;while(this.nx<N.length&&N[this.nx].t<t+3.4){const n=N[this.nx++];n.vis=n.tier<=lvl;if(!n.vis){n.st=9;continue}
      const L=this.vis,p=L[L.length-1],ref=p&&n.t-p.t<6?p.x:0,lim=Math.min(this.room(n.t)-1,11.5),w=this.step*n.wd;let q=ref+n.d*w;n.sd=n.d;if(Math.abs(q)>lim){const o=ref-n.d*w;if(Math.abs(o)<=lim){q=o;n.sd=-n.d}else q=clamp(q,-lim,lim)}n.x=n.xs=q;n.fix=true;L.push(n);if(L.length>40)L.shift()}}
  // the river: the melody laid along the way. It rests where the last orb was, wanders through long notes, and bends into the next one
  river(t){const L=this.vis;let p=null,q=null;for(let i=L.length-1;i>=0;i--){if(L[i].t<=t){p=L[i];q=L[i+1]||null;break}}if(!p)q=L[0]||null;let x=p?p.x:0;const a=p?p.t:-3,b=(q?q.t:a+6)-.36,g=b-a;
    if(g>.7&&t>a&&t<b){const k=Math.max(1,Math.round(g/1.15)),u=(t-a)/g,sd=x>1?-1:x<-1?1:(p&&p.i%2?1:-1);x+=sd*Math.min(4.6,g*1.9)*this.step/STEP*Math.sin(Math.PI*k*u)*(k%2||k===1?1:1)*Math.sin(Math.PI*Math.min(1,u*1.0))**.5}
    if(q)x=lerp(x,q.x,smooth(q.t-.36,q.t,t));return x}
  find(dir,tj,far=REACH){let b=null;for(let i=this.cur;i<this.N.length;i++){const n=this.N[i];if(n.t>tj+far)break;if(n.st!==0||n.x===null||n.t<tj-LATE)continue;const dx=n.x-this.x;if(dir===0||Math.abs(dx)<1.3||Math.sign(dx)===dir){if(!b)b=n}}return b}
  press(dir,t){this.keys[dir]=true;const tj=t-this.adj;if(this.dash&&this.dash.n&&this.dash.t1-t>.03){this.want={dir,t,q:true};return}if(this.dash&&this.dash.n)this.arrive(t);
    const n=this.find(dir,tj);if(n)return this.pull(n,t,n.t-tj);
    if(this.find(dir,tj,.62))this.want={dir,t};
    if(dir){const lim=this.room(t),x1=clamp(this.x+dir*this.step*.56,-lim,lim);this.dash={n:null,x0:this.x,l0:this.lift,x1,l1:0,t0:t,t1:t+.13,p:1};this.dir=dir;this.dashT=0;this.vx=dir*15;const air=this.body.air&&this.body.airT>.12&&this.body.tL-t>.45;if(!air)this.liqT=Math.max(this.liqT,.10);this.emit('slide',{dir,air})}}
  release(dir){this.keys[dir]=false}
  // the magnet: pressed early, it gathers speed; pressed on the beat, it snaps
  pull(n,t,lead){n.st=2;n.press=lead;const T=Math.max(.085,lead);this.dash={n,x0:this.x,l0:this.lift,x1:n.x,l1:n.lh??0,t0:t,t1:t+T,p:lead>.085?1+1.5*smooth(.085,.34,lead):.42};this.dir=Math.sign(n.x-this.x)||n.sd||n.d;this.dashT=0;this.want=null;this.emit('pull',{n,T});this.dim=0}
  arrive(t){const d=this.dash,n=d.n;this.dash=null;this.x=d.x1;this.lift=d.l1;this.vl=0;this.vx=n?this.dir*5:0;if(n)this.catch(n,t,n.press)}
  catch(n,t,lead){n.st=1;n.cT=t;const surge=lead!==undefined&&Math.abs(lead)<=.085;n.g=surge;this.got++;this.seen++;if(surge)this.surges++;this.chain++;this.best=Math.max(this.best,this.chain);this.flow=clamp(this.flow+(surge?.062:lead===undefined?.018:.036),0,1);this.hitT=0;this.liqT=Math.max(this.liqT,.10);
    if(lead!==undefined&&Math.abs(lead)<.17){this.err.push(-lead);if(this.err.length>14)this.err.shift();if(this.err.length>=8){const m=[...this.err].sort((p,q)=>p-q)[this.err.length>>1];this.adj=clamp(this.adj+m*.04,-.05,.12)}}
    let nx=null;for(let i=n.i+1;i<this.N.length;i++){const q=this.N[i];if(q.vis!==false&&q.st===0){nx=q;break}}
    const gap=nx?nx.t-t:9;if(this.chain>1&&gap<.60)this.liqT=Math.max(this.liqT,gap);
    this.emit('catch',{n,surge})}
  update(t,dt){const N=this.N,tj=t-this.adj;this.t=t;this.place(t);const X=this.X=this.river(t);
    // the magnet also answers a held key, and a press that came a touch too soon
    if(!this.dash||!this.dash.n){let dir=null;if(this.want){if(t-this.want.t<.34)dir=this.want.dir;else this.want=null}if(dir===null&&!this.dash&&this.keys[-1]!==this.keys[1])dir=this.keys[-1]?-1:this.keys[1]?1:null;if(dir===null&&!this.dash&&this.aim!==null&&Math.abs(this.aim-this.x)>.9)dir=Math.sign(this.aim-this.x);if(dir!==null){const n=this.find(dir,tj,.24);if(n)this.pull(n,t,n.t-tj)}}
    if(this.dash){const d=this.dash,u=clamp((t-d.t0)/(d.t1-d.t0),0,1),e=Math.pow(u,d.p),x0=this.x;this.x=lerp(d.x0,d.x1,e);this.lift=lerp(d.l0,d.l1,e);if(u>=1){if(d.n)this.arrive(t);else this.dash=null}}
    else{ // steering: quick to answer, slow to forget. Walls swing you back, and the river gently draws you along
      const key=(this.keys[1]?1:0)-(this.keys[-1]?1:0),air=this.body.air,s=this.c.s(t);let ax;
      if(this.aim!==null){const to=clamp((this.aim-this.x)*12,-46,46);ax=clamp((to-this.vx)*22,-520,520)}
      else if(key)ax=clamp((key*21-this.vx)*10,-190,190);
      else{const sl=air?0:clamp(this.c.ground(s,this.x+.5)-this.c.ground(s,this.x-.5),-1.3,1.3),dx=X-this.x,near=t>0?smooth(5.2,2.2,Math.abs(dx)):0;ax=-this.vx*(air?2.2:3.0)-sl*30*(1-near*.6)+near*(dx*26-this.vx*5.5)}
      this.vx+=ax*dt;this.x+=this.vx*dt;if(t<0||this.body.kick&&this.body.kick.final)this.x*=Math.exp(-dt*2);
      const w=this.body.air?4.2:9,e=this.lift,k=Math.exp(-w*dt),q=this.vl+w*e;this.lift=(e+q*dt)*k;this.vl=(this.vl-w*q*dt)*k}
    const lim=this.room(t);if(Math.abs(this.x)>lim){this.x=clamp(this.x,-lim,lim);this.vx*=Math.exp(-dt*20)}
    // orbs that went by: brushing one is enough to drink it
    while(this.cur<N.length){const n=N[this.cur];if(n.st===0&&n.vis){if(tj>=n.t&&Math.abs(n.x-this.x)<(this.aim!==null?2.6:1.9)&&!this.dash)this.catch(n,t);else if(tj>n.t+LATE){n.st=-1;n.cT=t;this.seen++;this.chain=0;this.flow=clamp(this.flow-.045,0,1);this.dim=1;this.emit('gone',{n})}else break}else if(n.st===0||n.st===2)break;this.cur++}
    const on1=t>0&&!this.dash&&Math.abs(X-this.x)<1.9?1:0;this.surf+=(on1-this.surf)*(1-Math.exp(-dt*7));this.flow=clamp(this.flow+dt*.016*this.surf,0,1);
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
