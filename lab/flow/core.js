// The finger is a magnet. Rivers of light carry the rabbit; the finger only moves it with them, tears it across to the next one, or lets go.
export const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const hyp=Math.hypot;export const LEAD=.85,SEA=1.2;
// ---- the land: one long ridge over a sea of clouds, ranges on both sides. The same words stand in the shader
export const cx=z=>13*Math.sin(z*.0036)+6*Math.sin(z*.009+1);
const L={n:0,h:null};export const setLand=(h,n)=>{L.h=h;L.n=n};
export function land(u,v){if(!L.h)return .4;const n=L.n,w=n-1;u=(u-Math.floor(u))*n-.5;v=(v-Math.floor(v))*n-.5;const i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,a=(x,y)=>L.h[(y&w)*n+(x&w)];return lerp(lerp(a(i,j),a(i+1,j),f),lerp(a(i,j+1),a(i+1,j+1),f),g)}
export const PROF={n:1400,st:4,s0:-240,a:null}; // the height of the crest along the way
export const crest=z=>{const p=PROF;if(!p.a)return 24;const f=clamp((-z-p.s0)/p.st,0,p.n-1.001),i=Math.floor(f);return lerp(p.a[i],p.a[i+1],f-i)};
export function height(x,z){const d=Math.abs(x-cx(z)),c=crest(z)-.95*(Math.sqrt(d*d+90)-9.5)+1.3*Math.sin(z*.05+x*.06)+(land(x/210,z/210)-.4)*13*smooth(6,34,d);const m=smooth(44,190,d)*(1+.55*smooth(260,800,d)),s=-40+m*(34+118*land(x/560,z/560)*(.55+.9*land(x/1500+.3,z/1500))+34*land(x/250+.4,z/250));return Math.max(c,s)}
export const ground=(x,z)=>Math.max(height(x,z),SEA);
const rnd=s=>()=>(s=(s*16807)%2147483647)/2147483647;
// phrases, in bars: where the rivers change
const PH=[{b:[4.75,6,7,8,8.5,9.5,10,11],land:12},{b:[12.25,13,13.5,14,14.5,15,16],land:0},{b:[20,20.5,21,21.5,22,23,23.5,24,24.5,25,26,26.5,27,28],land:0}],FREE=[[16,20],[28,31.4]];
const YB=[[4,32],[4.75,34],[8,46],[11,42],[12.25,36],[14,50],[16,86],[18,96],[20,78],[24,58],[28,76],[30,100],[33,130]],CR=[[2,25],[5,25],[5.7,-6],[7.2,14],[8,-8],[10.6,-6],[11.4,27],[12.7,27],[13.4,-12],[18,-12],[20.4,20],[21.4,-10],[23,24],[24,-10],[25.6,22],[26.5,-12],[40,-12]];
const key=(K,b)=>{let i=0;while(i<K.length-2&&K[i+1][0]<b)i++;return lerp(K[i][1],K[i+1][1],smooth(K[i][0],K[i+1][0],b))};
export function makeSong(m){const B=60/m.bpm,bar=4*B,t0=m.t0,T=b=>t0+b*bar,S={B,bar,t0,T,start:T(4),drop:T(16),end:T(32.6),fin:T(31.4)};
  const pace=t=>lerp(38,43,smooth(T(4),T(12),t))+5*smooth(T(12),T(16),t)+10*smooth(T(15.95),T(16.3),t),dt=1/60,n=Math.ceil((T(40)-S.start)/dt),W=new Float64Array(n+1);for(let i=0;i<n;i++)W[i+1]=W[i]+pace(S.start+i*dt)*dt;S.V=pace;S.at=t=>{const f=clamp((t-S.start)/dt,-1e5,n-1.001);if(f<0)return f*dt*38;const i=Math.floor(f);return lerp(W[i],W[i+1],f-i)};
  {const p=PROF,a=p.a=new Float32Array(p.n);let j=4;for(let i=0;i<p.n;i++){const s=p.s0+i*p.st;while(j<40&&S.at(T(j))<s)j+=.05;a[i]=key(CR,s<0?3:j)}}
  const mel=m.melody.map(x=>({t:x[0],d:x[1],p:x[2]})),pit=t=>{let p=75;for(const q of mel){if(q.t>t+.01)break;p=q.p}return p};S.Y=t=>key(YB,(t-t0)/bar);
  const r=rnd(77),D=[35,150,-25,90,205,0,180,125,55,-35],R=S.R=[];let k=0,sg=1;
  PH.forEach((ph,pi)=>{let x=pi===1?5:-5,y=S.Y(T(ph.b[0]));for(let i=0;i<ph.b.length-1;i++){const a=T(ph.b[i]),z=T(ph.b[i+1]),beats=Math.round((z-a)/B),fast=pi===2;let dir=null;
      if(i){const P=R[R.length-1];for(let q=0;q<D.length;q++){const an=D[(k+q)%D.length]*Math.PI/180,dx=Math.cos(an),dy=Math.sin(an),nx=P.x1+dx*11.5,ny=P.y1+dy*11.5;if(Math.abs(nx)<13&&Math.abs(ny-S.Y(a))<11){dir=[dx,dy];k+=q+3;x=nx;y=ny;break}}if(!dir){dir=[P.x1>0?-1:1,0];x=P.x1+dir[0]*11.5;y=P.y1}P.nd=dir}
      const x1=clamp(x+(r()-.5)*9*Math.min(1,beats/4),-12,12),yt=S.Y(z),y1=i===ph.b.length-2?yt:lerp(y,yt,.65)+(r()-.5)*4;const per=fast||beats<=2?2:4,A=fast?3.1:per===2?3.4:4.8;sg=-sg;
      const ks=[];for(let b=0;b<=beats;b++)ks.push((pit(a+b*B)-75)*.42*(b&&b<beats?1:0));
      R.push({i:R.length,ph:pi,t0:a,t1:z,x0:x,y0:y,x1,y1,per:per*B,A:A*sg,ks,dir,nd:null,first:!i,last:i===ph.b.length-2,land:ph.land?T(ph.land):0,st:0,q:0,notes:[]});}});
  for(const q of R){let l=-9;for(const n of mel)if(n.t>q.t0+.05&&n.t<q.t1-.05&&n.t-l>.45*B){q.notes.push({t:n.t,st:0,p:n.p});l=n.t}}
  S.pos=(q,t,o=[])=>{const u=clamp((t-q.t0)/(q.t1-q.t0),0,1),b=u*(q.ks.length-1),i=Math.min(q.ks.length-2,Math.floor(b)),f=b-i;let x=lerp(q.x0,q.x1,u)+q.A*Math.sin((clamp(t,q.t0,q.t1)-q.t0)/q.per*6.28318),y=lerp(q.y0,q.y1,u)+lerp(q.ks[i],q.ks[i+1],f*f*(3-2*f));
    if(t<q.t0){const e=q.t0-t;if(q.dir){x+=q.dir[0]*e*13;y+=q.dir[1]*e*9}else y-=e*e*9}else if(t>q.t1){const e=t-q.t1;if(q.nd){x-=q.nd[0]*e*16;y-=q.nd[1]*e*16-e*e*6}else if(q.last&&!q.land)y+=e*14;else y-=e*8}o[0]=x+cx(-S.at(t));o[1]=y;return o};
  S.F=FREE.map(([a,z],fi)=>{const Ls=[];let l=-9;for(const n of mel){const b=(n.t-t0)/bar;if(b<a+.3||b>z-.15||n.t-l<.95*B)continue;l=n.t;const u=(b-a),k2=Ls.length;Ls.push({t:n.t,x:15*Math.sin(u*Math.PI*(fi?1:.75)+(fi?1:0))*(.75+.25*Math.sin(k2)),y:S.Y(n.t)+(n.p-76)*1.5+7*Math.cos(u*Math.PI*.5),st:0,p:n.p})}return{t0:T(a),t1:T(z),L:Ls}});
  S.lpos=(q,o=[])=>{o[0]=q.x+cx(-S.at(q.t));o[1]=q.y;return o};return S}

export class Flow{
  constructor(S){this.S=S;this.reset()}
  reset(){const S=this.S;for(const r of S.R){r.st=0;r.q=0;for(const n of r.notes)n.st=0}for(const f of S.F)for(const l of f.L){l.st=0;l.k=0}this.t=S.start;this.st='run';const z=-S.at(this.t);this.x=cx(z);this.y=height(this.x,z);this.vx=0;this.vy=0;this.r=null;this.o=[0,0];this.w=[0,0];this.held=false;this.armed=false;this.P=0;this.chain=0;this.best=0;this.m=0;this.ev=[];this.off=0;this.errs=[];this.stats={p:0,g:0,o:0,lost:0,light:0,lights:0};this.top=0;this.landT=9;this.air=0;this.line=[];this.tip=null;this.ten=0;this.mute=0;this.hopK=0;this.fin=false;this.maxP=0;this.sumP=0;this.nP=0}
  get light(){return this.fin||this.st==='flow'||this.st==='hop'||this.st==='free'}
  z(t=this.t){return-this.S.at(t)}
  free(t=this.t){return this.S.F.find(f=>t>=f.t0-.12&&t<f.t1)||null}
  alive(t){let b=null;for(const r of this.S.R)if(t>=r.t0-.28&&t<r.t1-.2)b=r;return b}
  next(){const r=this.r;return r&&!r.last?this.S.R[r.i+1]:null}
  soon(t){return this.S.R.find(r=>r.first&&r.t0>t-.05&&r.t0-t<1.3)||null}
  press(t){this.held=true;this.armed=true;this.w=[0,0];this.tp=t;if(this.fin)return;if(this.st==='run'||this.st==='air')this.seek(t)||this.ev.push({type:'magnet'})}
  seek(t){const f=this.free(t);if(f){this.enter(f);return true}const r=this.alive(t);if(!r)return false;this.hop(r,t,r.first&&t<r.t0+this.S.B?.8:.35,'catch');return true}
  hop(r,t,q,how){const S=this.S,p=S.pos(r,t+.2),d=hyp(p[0]-this.x,p[1]-this.y);this.from=[this.x,this.y];this.r=r;r.st=1;r.q=q;this.st='hop';this.ht=0;this.hd=clamp(d/75,.24,.75);this.o=[0,0];this.w=[0,0];this.mute=.16;this.armed=false;this.air=0;this.hopK=1;this.ev.push({type:'hop',r,q,how,p:[this.x,this.y],d})}
  // the finger moved, in metres of the picture
  drag(dx,dy){if(!this.held)return;if(this.mute>0){dx*=.25;dy*=.25}this.w[0]+=dx;this.w[1]+=dy;if(this.st==='flow'){const o=this.o,l=hyp(o[0],o[1]),k=1-.72*smooth(2,6,l);const out=(o[0]*dx+o[1]*dy)>0;o[0]+=dx*(out?k:1);o[1]+=dy*(out?k:1)}else if(this.st==='leap'||this.st==='air'){this.vx+=dx*1.1}}
  release(t){if(!this.held)return;this.held=false;const S=this.S;if(this.st==='flow'||this.st==='hop'){const r=this.r;if(r.last&&r.land&&t>r.t1-.75){const e=t-this.off-r.t1,a=Math.abs(e);this.learn(t-r.t1);const q=a<.09?1:a<.18?.85:a<.32?.65:.45;this.leap(t,q,e)}else this.fall(t,'let')}else if(this.st==='free'){this.tip=null}}
  learn(e){if(Math.abs(e)<.2){this.errs.push(e);if(this.errs.length>9)this.errs.shift();if(this.errs.length>2){const m=[...this.errs].sort((a,b)=>a-b)[this.errs.length>>1];this.off=clamp(m*.8,-.09,.13)}}}
  leap(t,q,e){const r=this.r,S=this.S,T=Math.max(.7,r.land-t),z=-S.at(t+T),x1=cx(z);this.lp={t0:t,T,x0:this.x,y0:this.y,x1,y1:height(x1,z),A:lerp(2,30,q*(.35+.65*this.P)),q};this.st='leap';this.air=0;this.vx=0;this.sx=0;this.r=null;if(q>.5){this.chain++;this.best=Math.max(this.best,this.chain);this.P=clamp(this.P+.12*q,0,1);this.stats[q===1?'p':'g']++}this.ev.push({type:'leap',q,e:e||0,A:this.lp.A,p:[this.x,this.y]})}
  fall(t,why){this.st='air';this.air=0;this.vy=clamp(this.vyr||0,-4,10)+3;this.vx=clamp(this.vxr||0,-12,12);if(why==='lost'){this.stats.lost++;this.chain=0;this.P*=.55}else this.P*=.8;this.r=null;this.armed=false;this.ev.push({type:why,p:[this.x,this.y]})}
  // open sky: the finger draws the river, the rabbit runs along it a moment later
  enter(f){this.fr=f;this.st='free';this.line=[{t:this.t,x:this.x,y:this.y}];this.lv=[this.vxr||0,this.vyr||this.vy||0];this.seg=this.t;this.tip=null;this.r=null;this.air=0;this.ev.push({type:'free'})}
  // where the finger points, at the depth the rabbit reaches in LEAD seconds
  aim(x,y){if(this.st!=='free'||!this.held)return;const z=this.z(this.t+LEAD);x=clamp(x,cx(z)-30,cx(z)+30);y=clamp(y,Math.max(12,ground(x,z)+5),165);this.want=[x,y];if(!this.tip){this.tip=[x,y];const l=this.line,a=l[l.length-1],t1=this.t+LEAD,n=Math.max(2,Math.round((t1-a.t)*60)),v=l.length>2?[(a.x-l[l.length-2].x)/(a.t-l[l.length-2].t||1),(a.y-l[l.length-2].y)/(a.t-l[l.length-2].t||1)]:this.lv,T=t1-a.t;for(let i=1;i<=n;i++){const u=i/n,u2=u*u,u3=u2*u,h=(p,q,m)=>(2*u3-3*u2+1)*p+(u3-2*u2+u)*clamp(m,-30,30)*T+(-2*u3+3*u2)*q;l.push({t:a.t+T*u,x:h(a.x,x,v[0]),y:h(a.y,y,v[1])})}}}
  lineAt(t){const l=this.line;if(!l.length)return null;let i=l.length-1;while(i>0&&l[i].t>t)i--;const a=l[i],b=l[Math.min(l.length-1,i+1)],f=clamp((t-a.t)/((b.t-a.t)||1),0,1);return[lerp(a.x,b.x,f),lerp(a.y,b.y,f)]}
  update(t,dt){const S=this.S;this.t=t;const z=-S.at(t);this.landT+=dt;this.air+=dt;this.mute-=dt;if(t>=S.fin&&!this.fin){ // the record itself is the last magnet
      this.fin=true;const T=S.end+1.6-t,x1=cx(-S.at(t+T));this.lp={t0:t,T,x0:this.x,y0:this.y,x1,y1:Math.max(this.y,60)+46,A:3,q:1};this.st='leap';this.sx=0;this.vx=0;this.air=0;this.r=null;this.tip=null;this.ev.push({type:'leap',q:1,p:[this.x,this.y]})}
    const x0=this.x,y0=this.y,wl=Math.exp(-dt*9);
    if((this.st==='run'||this.st==='air')&&this.held){if(this.armed)this.seek(t);else{const r=this.alive(t);if(this.free(t))this.seek(t);else if(r){const p=S.pos(r,t+.15),dx=p[0]-this.x,dy=p[1]-this.y,l=hyp(dx,dy)||1;if((this.w[0]*dx+this.w[1]*dy)/l>1.7)this.hop(r,t,.35,'catch')}}}
    if(this.st==='hop'){this.ht+=dt;const u=clamp(this.ht/this.hd,0,1),f=1-Math.exp(-6.2*u)*Math.cos(4.4*u)*(1-u*u*u),p=S.pos(this.r,t);this.x=lerp(this.from[0],p[0],f);this.y=lerp(this.from[1],p[1],f);if(u>=1){this.st='flow';this.o=[0,0];this.ev.push({type:'snap',r:this.r,q:this.r.q})}}
    else if(this.st==='flow'){const r=this.r,p=S.pos(r,t),q=S.pos(r,t-dt),o=this.o,cv=S.pos(r,t+.01),cw=S.pos(r,t-.01);const sl=.95;o[0]-=(p[0]-q[0])*sl;o[1]-=(p[1]-q[1])*sl;const k=Math.exp(-dt*3.3);o[0]*=k;o[1]*=k;const l=hyp(o[0],o[1]);if(l>6.2){o[0]*=6.2/l;o[1]*=6.2/l}this.x=p[0]+o[0];this.y=p[1]+o[1];
      const mv=hyp(cv[0]-cw[0],cv[1]-cw[1])/.02,g=1-smooth(.7,3.1,l),cap=Math.min(1,.34+.11*this.chain);this.P+=(Math.min(cap,g*1.15)-this.P)*(1-Math.exp(-dt*(.25+.09*mv)));
      const n=this.next();this.ten=0;if(n&&t>r.t1-.5){const a=S.pos(n,t+.12),dx=a[0]-this.x,dy=a[1]-this.y,d=hyp(dx,dy)||1,wq=(this.w[0]*dx+this.w[1]*dy)/d,wl2=hyp(...this.w)||1,oq=(o[0]*dx+o[1]*dy)/d;this.ten=clamp(Math.max(wq/1.9,oq/3.9),0,1)*smooth(r.t1-.5,r.t1-.3,t);if(this.held&&(wq>1.9&&wq/wl2>.5||oq>3.9)){const raw=t-r.t1,e=raw-this.off,A=Math.abs(e);this.learn(raw);const Qq=A<.085?1:A<.16?.8:A<.3?.55:.35;this.stats[Qq===1?'p':Qq>.7?'g':'o']++;r.st=2;if(Qq>.5){this.chain++;this.best=Math.max(this.best,this.chain);this.P=clamp(this.P+.10*Qq,0,1)}else this.chain=Math.max(0,this.chain-1);this.hop(n,t,Qq,'tear');this.ev[this.ev.length-1].e=e}}
      if(this.st==='flow'){for(const n of r.notes)if(!n.st&&t>=n.t){n.st=l<2.7?1:-1;if(n.st>0)this.ev.push({type:'note',p:[this.x,this.y]})}
        if(t>r.t1+(r.last?.10:.24)){if(r.last&&r.land)this.leap(t,.3,.3);else if(r.last){const f=this.free(t);if(f)this.enter(f);else this.fall(t,'let')}else this.fall(t,'lost')}}}
    else if(this.st==='free'){const l=this.line,f=this.fr;if(this.tip&&this.held){const k=1-Math.exp(-dt*20);this.tip[0]+=(this.want[0]-this.tip[0])*k;this.tip[1]+=(this.want[1]-this.tip[1])*k;const tt=t+LEAD;if(tt>l[l.length-1].t+.001)l.push({t:tt,x:this.tip[0],y:this.tip[1]});
        for(const q of f.L)if(!q.st){const a=S.lpos(q),d=hyp(a[0]-this.tip[0],a[1]-this.tip[1]);q.near=1-smooth(5,18,d);if(tt>q.t-.24&&d<11){q.st=1;q.k=0;this.stats.lights++}else if(tt>=q.t){this.stats.lights++;q.st=-1}}}
      else for(const q of f.L)if(!q.st&&t+LEAD>q.t+.02){q.st=-1;this.stats.lights++}
      for(const q of f.L)if(q.st===1&&t>=q.t){q.st=2;this.stats.light++;this.P=clamp(this.P+.09,0,1);this.ev.push({type:'light',p:[this.x,this.y]})}
      while(l.length>3&&l[1].t<t-.6)l.shift();const p=this.lineAt(t);if(p){this.x=p[0];this.y=p[1]}this.P+=((this.held?.55:.3)-this.P)*(1-Math.exp(-dt*.12));if(t>l[l.length-1].t+.02&&!(this.held&&l.length<3))this.fall(t,'let');if(t>=f.t1){const r=this.held&&this.alive(t);if(r)this.hop(r,t,.8,'catch');else if(t>f.t1+.3||!this.held)this.fall(t,'let')}}
    else if(this.st==='leap'){const p=this.lp,u=clamp((t-p.t0)/p.T,0,1);this.sx+=this.vx*dt;this.vx*=Math.exp(-dt*2.5);this.x=lerp(p.x0,p.x1,smooth(0,1,u))+clamp(this.sx,-9,9)*Math.sin(u*Math.PI);this.y=lerp(p.y0,p.y1,u)+4*p.A*u*(1-u);if(u>=1){this.y=ground(this.x,z);this.vyr=-4*p.A/p.T;this.land()}}
    else{if(this.st==='run'){const w=cx(z);this.x+=(w-this.x)*(1-Math.exp(-dt*2));const g=ground(this.x,z);if(g<this.y-1.0&&this.landT>.1){this.st='air';this.air=0;this.vy=2;this.vx=0}else this.y=g;this.P*=Math.exp(-dt*.25)}
      if(this.st==='air'){this.vy-=17*dt;this.vy=Math.max(this.vy,-26);this.x+=this.vx*dt;this.vx*=Math.exp(-dt*1.2);this.x+=(clamp(this.x,cx(z)-26,cx(z)+26)-this.x)*.1;this.y+=this.vy*dt;const g=ground(this.x,z);if(this.y<=g){this.y=g;const v=-this.vy;this.vyr=this.vy;if(g<=SEA+.01&&v>7){this.vy=Math.min(15,v*.72);this.ev.push({type:'cloud',p:[this.x,this.y],k:clamp(v/24,.2,1)})}else this.land()}this.P*=Math.exp(-dt*.12)}}
    this.w[0]*=wl;this.w[1]*=wl;if(dt>0){this.vxr=(this.x-x0)/dt;if(this.st!=='run')this.vyr=(this.y-y0)/dt}if(this.st!=='flow')this.ten*=Math.exp(-dt*8);this.top=Math.max(this.top,this.y);this.maxP=Math.max(this.maxP,this.P);this.sumP+=this.P*dt;this.nP+=dt;this.m+=((this.light?1:0)-this.m)*(1-Math.exp(-dt*(this.light?18:6)))}
  land(){const k=clamp(-(this.vyr||0)/40,.15,1);this.st='run';this.landT=0;this.vy=0;this.ev.push({type:'land',k,p:[this.x,this.y]})}
}
// ---- hands for trying it without a person
export class Hand{constructor(f,o={}){this.f=f;this.o={jit:.03,bias:0,follow:.9,slip:0,lag:.06,draw:1,lift:1,...o};this.k=-1;this.tr=null}
  step(t,dt){const f=this.f,o=this.o,S=f.S;if(o.idle)return;if(o.mash){const k=Math.floor(t/.11);if(k!==this.k){this.k=k;f.held?f.release(t):f.press(t)}f.drag(Math.sin(t*40)*.5,Math.cos(t*31)*.5);return}
    if(o.wild){if(!f.held)f.press(t);const a=Math.floor(t/.35)*2.4;f.drag(Math.cos(a)*26*dt,Math.sin(a)*26*dt);if(f.st==='free')f.aim(cx(f.z(t+LEAD))+20*Math.cos(t*5),70+20*Math.sin(t*5));return}
    if(!f.held){if((f.st==='run'||f.st==='air')&&(f.alive(t)||f.free(t)||f.soon(t)&&f.soon(t).t0-t<.3))if(t>(this.wait||0))f.press(t);return}
    if((f.st==='run'||f.st==='air')&&!o.hold&&(f.alive(t)||f.free(t))&&t-(f.tp||0)>.6){f.release(t);this.wait=t+.15;return}if(o.hold){if(f.st==='free'&&!f.tip)f.aim(f.x,f.y);return}
    if(f.st==='free'){const fr=f.fr,q=fr.L.find(q=>q.t>t+LEAD);if(o.circ){f.aim(cx(f.z(t+LEAD))+17*Math.cos(t*5.2),S.Y(t)+15*Math.sin(t*5.2));return}if(q){const p=S.lpos(q),h=this.h||(this.h=[f.x,f.y]);const k=1-Math.exp(-dt*(o.draw?7:2.5));h[0]+=(p[0]-h[0])*k;h[1]+=(p[1]-h[1])*k;f.aim(h[0],h[1])}return}this.h=null;
    if(f.st==='flow'||f.st==='hop'){const r=f.r;if(this.r!==r){this.r=r;this.tr=r.t1+o.bias+(Math.random()+Math.random()-1)*2*o.jit;this.sl=Math.random()<o.slip}const a=S.pos(r,t-o.lag),b=S.pos(r,t-o.lag-dt);if(f.st==='flow')f.drag((a[0]-b[0])*o.follow,(a[1]-b[1])*o.follow);const n=f.next();if(n&&!this.sl&&t>this.tr-.05&&f.st==='flow'){const p=S.pos(n,t),dx=p[0]-f.x,dy=p[1]-f.y,l=hyp(dx,dy);f.drag(dx/l*52*dt,dy/l*52*dt)}if(r.last&&r.land&&o.lift&&t>=this.tr){f.release(t);this.wait=r.land+.2}}}}
