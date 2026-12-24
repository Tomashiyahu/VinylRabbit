// One run: judging, sliding, momentum. Knows nothing about pictures.
import{STEP,HITW,EARLY,holdX,clamp,lerp,smooth}from'./song.js';
import{Body}from'./course.js';
export const DASH=.115;
export class Run{
  constructor(course,notes){this.c=course;this.N=notes;for(const n of notes){n.st=0;n.cT=0}this.body=new Body(course);this.cur=0;this.lane=0;this.off=0;this.offS=0;this.x=0;this.from=0;this.dT=9;this.dir=0;this.lat=0;
    this.flow=.35;this.flowS=.35;this.K=1;this.combo=0;this.best=0;this.score=0;this.cnt={perfect:0,great:0,good:0,early:0,miss:0};this.morph=0;this.hitT=9;this.hold=null;this.keys={};this.err=[];this.adj=0;this.ev=[];this.lastHit=-9;this.wide=12.2;this.dim=0;this.t=-3}
  get mult(){return Math.min(4,1+Math.floor(this.combo/10))}
  emit(type,o={}){this.ev.push({type,...o})}
  dash(dir){this.from=this.x;this.dT=0;this.dir=dir;this.emit('dash',{dir})}
  press(dir,t){this.keys[dir]=true;const tj=t-this.adj,N=this.N;let hit=null,near=null,early=null;for(let i=this.cur;i<N.length&&N[i].t<tj+EARLY;i++){const n=N[i];if(n.st)continue;const d=n.t-tj;if(Math.abs(d)<=HITW){if(n.d===dir&&!hit)hit=n;else if(!near)near=n}else if(d>0&&n.d===dir&&!early)early=n}
    if(hit)return this.take(hit,tj-hit.t,t);
    if(near){this.miss(near,true);this.free(dir,t);return}
    if(early&&early.t-tj<EARLY){early.st=2;early.cT=t;this.lane=early.x;if(dir)this.dash(dir);else this.free(0,t);return}
    this.free(dir,t)}
  free(dir,t){if(dir===0){if(!this.body.air){this.body.launch(t,this.x,9.5);this.emit('leap',{small:true})}return}const w=this.lane+this.off+dir*(this.N[0]?.step||STEP)*.9;this.off=clamp(w,-this.wide,this.wide)-this.lane;this.dash(dir)}
  take(n,e,t){const a=Math.abs(e),g=a<=.055?'perfect':a<=.1?'great':'good';n.st=1;n.cT=t;n.g=g;this.cnt[g]++;this.err.push(e);if(this.err.length>14)this.err.shift();if(this.err.length>=6){const m=[...this.err].sort((p,q)=>p-q)[this.err.length>>1];this.adj=clamp(this.adj+m*.06,-.09,.12)}
    this.combo++;this.best=Math.max(this.best,this.combo);this.score+=Math.round({perfect:100,great:70,good:40}[g]*this.mult);this.flow=clamp(this.flow+{perfect:.050,great:.034,good:.018}[g],0,1);this.lastHit=t;this.lane=n.x;
    if(n.d){this.dash(n.d);this.hitT=0}else{this.hitT=0;const b=this.body,B=this.c.song.beat;if(b.air&&b.airT<.4)b.boost(t,this.x,1.22);else{b.used=b.kickNear(t+.1,0)||b.used;b.launch(t,this.x,Math.max(9,(n.air||1)*B*13),(n.air||1)+(n.t-t)/B)}this.emit('leap',{})}
    if(n.hold){this.hold=n;n.done=0}this.emit('hit',{n,g})}
  release(dir,t){this.keys[dir]=false;const n=this.hold;if(n&&n.d===dir){const left=n.t+n.hold-(t-this.adj);if(left>.14){n.end=t;this.hold=null;this.lane=n.x;this.off=clamp(this.x-n.x,-this.wide,this.wide);this.emit('drop',{n})}}}
  miss(n,wrong){n.st=-1;this.cnt.miss++;if(this.combo>=10)this.emit('lost');this.combo=0;this.flow=clamp(this.flow-.085,0,1);const rx=this.lane+this.off;this.lane=n.x;this.off=clamp(rx,-this.wide,this.wide)-n.x;this.dim=1;this.emit('miss',{n})}
  update(t,dt){const N=this.N,tj=t-this.adj;this.t=t;
    while(this.cur<N.length){const n=N[this.cur];if(n.st===0&&tj>n.t+HITW)this.miss(n);else if(n.st===2){if(tj>=n.t-.02){n.st=1;n.cT=t;n.g='early';this.cnt.early++;this.score+=20;this.hitT=0;this.lastHit=t;this.flow=clamp(this.flow+.006,0,1);if(n.hold&&this.keys[n.d]){this.hold=n;n.done=0}this.emit('hit',{n,g:'early'})}else break}else if(n.st===0)break;this.cur++}
    // long notes: ride the ribbon
    let rx=this.lane+this.off;if(this.hold){const n=this.hold,u=(tj-n.t)/n.hold;if(u>=1){this.hold=null;this.lane=n.x;this.emit('rode',{n});this.flow=clamp(this.flow+.05,0,1);this.score+=60*this.mult}else{const d=dt*(120*this.mult);n.done=u;this.score+=d;this.flow=clamp(this.flow+dt*.035,0,1);rx=holdX(n,clamp(u,0,1))+this.off;this.lastHit=t}}
    else{ // the run slowly settles back onto the song's line; a held key carves
      const nx=N[this.cur],q=nx?nx.t-tj:9;const L=this.keys[-1]?1:0,R=this.keys[1]?1:0;if(this.dT>.2&&L!==R&&q>.5)this.off=clamp(this.lane+this.off+(R-L)*dt*8,-this.wide,this.wide)-this.lane;else this.off*=Math.exp(-dt*(q<.35?.4:1.1));rx=this.lane+this.off}
    this.dT+=dt;const u=clamp(this.dT/DASH,0,1),px=this.x;this.x=u<1?lerp(this.from,rx,1-(1-u)**2.6):rx;const lv=dt>0?(this.x-px)/dt:0;this.lat+=(clamp(lv,-46,46)-this.lat)*(1-Math.exp(-dt*30));this.offS+=(this.off-this.offS)*(1-Math.exp(-dt*9));
    this.body.step(t,dt,this.x);if(this.body.ev)this.emit(this.body.ev,{k:this.body.impact});
    this.hitT+=dt;const h=this.hitT;const pulse=h<.06?h/.06:1-smooth(.10,.32,h);this.morph=Math.max(this.hold?.9*smooth(0,.1,h):0,pulse)*1;this.dim*=Math.exp(-dt*(this.combo>0?7:.9));
    this.flow=clamp(this.flow-dt*.006,0,1);this.flowS+=(this.flow-this.flowS)*(1-Math.exp(-dt*1.6));const Kt=.9+.36*this.flowS;this.K+=(Kt-this.K)*(1-Math.exp(-dt*1.4))}
  get accuracy(){const c=this.cnt,n=c.perfect+c.great+c.good+c.early+c.miss;return n?(c.perfect+c.great*.8+c.good*.5+c.early*.25)/n:0}
}
// a player that never tires: for tests
export class Auto{constructor(run,sd=0,skip=0){this.r=run;this.sd=sd;this.skip=skip;this.i=0;this.rel=null;this.q=null}
  step(t){const r=this.r,N=r.N;if(this.rel&&t>=this.rel.t){r.release(this.rel.d,t);this.rel=null}
    while(this.i<N.length){const n=N[this.i];if(this.q===null){this.q=n.t+(Math.random()+Math.random()+Math.random()-1.5)*this.sd;if(Math.random()<this.skip){this.i++;this.q=null;continue}}if(t<this.q)break;if(this.rel){r.release(this.rel.d,t);this.rel=null}r.press(n.d,t);this.rel={d:n.d,t:n.hold?n.t+n.hold+.05:t+.07};this.i++;this.q=null}}}
