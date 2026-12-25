// The living flame: a small fluid simulation in a window around the rabbit. The body is its wick.
import*as THREE from'three';
import{HRT,pass}from'./post.js';
import{N3}from'./rabbit.js';
import{clamp}from'./song.js';
const A=1.6,UNITS=5.0,NS=10;
export class Flame{
  constructor(renderer,quad){this.r=renderer;this.q=quad;const v2=(x=0,y=0)=>({value:new THREE.Vector2(x,y)});
    const u=this.u={V:{value:null},P:{value:null},D:{value:null},M:{value:null},X:{value:null},S:{value:null},bl:v2(),tx:v2(),dx:v2(),dt:{value:1/60},t:{value:0},gust:v2(),wind:v2(),ctr:v2(.5,.5),toward:{value:0},shift:v2(),flow:v2(),ground:{value:-1},tng:v2(0,1),ax:v2(0,1),q:{value:.5},power:{value:1},
      sp:{value:[...Array(NS)].map(()=>new THREE.Vector4(-9,-9,0,0))},sr:{value:new Array(NS).fill(.03)},burst:{value:[0,1,2].map(()=>new THREE.Vector4(-9,-9,0,.04))}};
    const H=/*glsl*/`uniform sampler2D V,P,D,M,X,S;uniform vec2 tx,dx,gust,wind,ctr,shift,flow,tng,ax;uniform float dt,t,toward,ground,q,power;const float A=${A.toFixed(2)};
      float inWin(vec2 c){return smoothstep(0.,.004,c.x)*smoothstep(1.,.996,c.x)*smoothstep(0.,.004,c.y)*smoothstep(1.,.996,c.y);}
      float edgeLife(vec2 p,float k){return exp(-dt*k*smoothstep(.60,.96,length((p-.5)*2.)));}
      float bodyLife(vec2 p){vec2 rel=(p-ctr)*vec2(A,1.);float al=dot(rel,ax),pr=length(rel-ax*al);float r0=.21,L=.44,s=clamp(al/L,0.,1.);float w=max(mix(r0*pow(1.-s,.75),sqrt(max(r0*r0-al*al,0.)),smoothstep(0.,-.02,al)),.012);float j=n3(vec3(p*vec2(A,1.)*7.,t*1.3))*.22;return exp(-dt*11.*smoothstep(.85,1.45,pr/w+j+smoothstep(L*.9,L*1.1,al)*2.));}
      `;const mk=(n,fs)=>this[n]=pass(N3+H+fs,u);
    mk('mF',/*glsl*/`uniform vec4 sp[${NS}];uniform float sr[${NS}];uniform vec4 burst[3];float O(vec2 a){return n3(vec3(a,t*.8))*.42+n3(vec3(a*2.7,t*1.8+7.))*.09;}
      void main(){vec2 p=vUv,v=texture2D(V,p).xy;vec2 a=p*vec2(A,1.)*4.2+flow;float e=.012;vec2 f=vec2(O(a+vec2(0,e))-O(a-vec2(0,e)),-(O(a+vec2(e,0))-O(a-vec2(e,0))))/(2.*e)*135.*q;vec2 d=texture2D(D,p).rg;f.y+=(d.r*50.+d.g*700.)*q;
        vec2 nv=v+f*dt;vec2 rel=(p-ctr)*vec2(A,1.);float al=dot(rel,ax);vec2 pr=rel-ax*al;nv-=pr*smoothstep(.03,.3,al)*dt*2600.*q;nv-=ax*smoothstep(.25,.45,al)*dt*160.*q;
        float far=smoothstep(.16,.5,length(rel));nv+=(wind+gust-nv)*vec2(1.,.4)*far*dt*4.5+gust*dt*2.2;
        for(int i=0;i<${NS};i++){vec2 g=(p-sp[i].xy)*vec2(A,1.);nv=mix(nv,sp[i].zw,exp(-dot(g,g)/(sr[i]*sr[i]))*.55);}
        for(int i=0;i<3;i++){vec2 g=(p-burst[i].xy)*vec2(A,1.);nv+=normalize(g+vec2(0,1e-4))*burst[i].z*exp(-dot(g,g)/(burst[i].w*burst[i].w));}
        gl_FragColor=vec4(nv,0.,1.);}`);
    mk('mC',`void main(){vec2 p=vUv;float a=texture2D(V,p+vec2(tx.x,0.)).y-texture2D(V,p-vec2(tx.x,0.)).y-texture2D(V,p+vec2(0.,tx.y)).x+texture2D(V,p-vec2(0.,tx.y)).x;gl_FragColor=vec4(a*.5,0.,0.,1.);}`);
    mk('mV',`void main(){vec2 p=vUv;float L=abs(texture2D(X,p-vec2(tx.x,0.)).x),R=abs(texture2D(X,p+vec2(tx.x,0.)).x),B=abs(texture2D(X,p-vec2(0.,tx.y)).x),T=abs(texture2D(X,p+vec2(0.,tx.y)).x),c=texture2D(X,p).x;vec2 f=vec2(T-B,R-L)*.5;f=f/(length(f)+1e-4)*c*vec2(1.,-1.)*2.;gl_FragColor=vec4(texture2D(V,p).xy+f*dt,0.,1.);}`);
    mk('mD',`void main(){vec2 p=vUv;gl_FragColor=vec4((texture2D(V,p+vec2(tx.x,0.)).x-texture2D(V,p-vec2(tx.x,0.)).x+texture2D(V,p+vec2(0.,tx.y)).y-texture2D(V,p-vec2(0.,tx.y)).y)*.5,0.,0.,1.);}`);
    mk('mW',`void main(){gl_FragColor=vec4(texture2D(P,vUv).x*.8,0.,0.,1.);}`);
    mk('mJ',`void main(){vec2 p=vUv;gl_FragColor=vec4((texture2D(P,p-vec2(tx.x,0.)).x+texture2D(P,p+vec2(tx.x,0.)).x+texture2D(P,p-vec2(0.,tx.y)).x+texture2D(P,p+vec2(0.,tx.y)).x-texture2D(X,p).x)*.25,0.,0.,1.);}`);
    mk('mG',`void main(){vec2 p=vUv;gl_FragColor=vec4(texture2D(V,p).xy-vec2(texture2D(P,p+vec2(tx.x,0.)).x-texture2D(P,p-vec2(tx.x,0.)).x,texture2D(P,p+vec2(0.,tx.y)).x-texture2D(P,p-vec2(0.,tx.y)).x)*.5,0.,1.);}`);
    mk('mAV',`void main(){vec2 p=vUv,c=p-texture2D(V,p).xy*dt*tx+shift;gl_FragColor=vec4(texture2D(V,c).xy*inWin(c)*exp(-dt*.2)*edgeLife(p,3.),0.,1.);}`);
    mk('mB',`uniform vec2 bl;void main(){vec4 c=texture2D(X,vUv)*.22;for(int i=1;i<5;i++){float f=float(i),w=exp(-f*f*.14)*.16;c+=(texture2D(X,vUv+bl*f*1.35)+texture2D(X,vUv-bl*f*1.35))*w;}gl_FragColor=c;}`);
    mk('mT',`void main(){gl_FragColor=max(mix(texture2D(S,vUv),texture2D(X,vUv),.45),texture2D(X,vUv)*.8);}`);
    mk('mAD',/*glsl*/`uniform vec4 sp[${NS}];void main(){vec2 p=vUv,v=texture2D(V,p).xy;vec2 c=p-v*dt*tx+shift-(p-ctr)*toward*dt;vec2 qi=p*vec2(A,1.);
        float a1=n3(vec3(qi*12.-tng*t*5.5,t*.9))*.5+.5,a2=n3(vec3(qi*28.-tng*t*9.,t*1.7))*.5+.5;float tn=a1*a1+a2*a2*.4;vec2 pw=p-vec2(tng.x/A,tng.y)*tn*.015;
        float ew=inWin(c)*edgeLife(p,42.)*bodyLife(p);vec4 a=texture2D(D,c)*ew;vec2 o=dx*.75,sg=p-c;vec4 m=vec4(0.);float dk=max(ew*exp(-dt*(toward*.5+2.3)),.02);for(int k=0;k<9;k++){float q1=float(k)/8.;vec2 z=pw-sg*q1;m=max(m,(1.-exp(-texture2D(S,z)*4.6)+.10*texture2D(M,z))*pow(dk,q1));}m*=power;   // light keeps pouring, and fading, between two pictures: no ribs
        float kq=1./(toward*.28+1.),fl=smoothstep(ground-.05,ground+.015,p.y),burn=dt*(n3(vec3(qi*7.,t*.8))*.5+1.)*.16;
        float r=max(max(a.x*exp(-dt*(toward*.5+2.1))-burn,0.)*fl,m.x*(1.-tn*.1)*kq*kq*1.9),h=max(max(a.y*exp(-dt*(toward*.6+2.0))-burn*.8,0.)*fl,m.y*min(m.x,1.)*kq*1.25);
        vec2 cr=c-wind*dt*tx*.42;float rb=max(texture2D(D,cr).z*inWin(cr)*edgeLife(p,42.)*bodyLife(p)*exp(-dt*1.7)-burn*.5,0.)*fl;vec2 seg=(wind*.42+v)*dt*tx*vec2(A,1.);
        for(int k=0;k<3;k++){int i=k==0?4:k==1?5:6;vec2 pa=(p-sp[i].xy)*vec2(A,1.);float hq=clamp(dot(pa,seg)/(dot(seg,seg)+1e-7),0.,1.);vec2 g=pa-seg*hq;rb=max(rb,exp(-dot(g,g)/(.004*.004))*.16*power);}
        gl_FragColor=vec4(r,h,rb,1.);}`);
    // the picture: white near the body, blue farther out; soft veils, no hard edge anywhere
    this.view=new THREE.ShaderMaterial({uniforms:{...u,wc:v2(.5,.5),wh:v2(.5,.5),gain:{value:1}},transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
      vertexShader:`uniform vec2 wc,wh;varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4((wc+position.xy*wh)*2.-1.,0.,1.);}`,
      fragmentShader:`varying vec2 vUv;uniform float gain;\n`+N3+H+/*glsl*/`void main(){vec2 p=vUv;vec4 c=texture2D(D,p);float ed=(1.-smoothstep(.62,.95,length((p-.5)*2.)))*inWin(p);
        // two softer copies of the flame around each point: what stands out from them is a tongue, what sinks below them is a gap
        vec2 o=dx*4.,o2=dx*11.;float s1=0.,s2=0.;for(int i=0;i<6;i++){float a=float(i)*1.0472;vec2 e=vec2(cos(a),sin(a));s1+=texture2D(D,p+e*o).x;s2+=texture2D(D,p+e.yx*o2).x;}s1/=6.;s2/=6.;
        float d=mix(c.x,s1,.35),t=1.-exp(-(d*.62+c.y*1.25)*1.55);float tongue=smoothstep(-.12,.13,s1-s2);
        float I=pow(t,1.25)*mix(.52,1.22,tongue);                                                                  // never a flat patch: it is always brighter along the tongues
        float near=1.-smoothstep(.05,.27,length((p-ctr)*vec2(A,1.)));float hot=smoothstep(.50,1.05,I)*near;
        vec3 col=mix(vec3(.006,.035,.46),vec3(.028,.20,1.),smoothstep(.06,.62,I))*I*1.45+vec3(.09,.40,.92)*smoothstep(.42,1.05,I)*I*.72+vec3(.62,.82,1.)*hot*.85+vec3(.30,.62,1.)*pow(c.z,1.4)*.22;
        vec4 mk=texture2D(M,p);float body=smoothstep(.02,.35,mk.a);{float l=dot(col,vec3(.24,.42,.34));col=mix(vec3(.42,1.16,1.26),vec3(1.12,1.24,1.22),smoothstep(.10,.62,l))*l*1.5;}col*=(1.-body*.86)*ed*gain;
        gl_FragColor=vec4(col*1.25,clamp(I*.55,0.,.46)*ed*(1.-body*.9)*min(gain,1.));}`});
    this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.view);this.mesh.frustumCulled=false;this.mesh.renderOrder=20;this.cam=new THREE.PerspectiveCamera();this.init=false;this.last={x:0,y:0};this.size(160,512)}
  size(sh,dh){for(const k of['v0','v1','x0','x1','p0','p1','d0','d1','m0','s0','s1','b0','b1'])this[k]?.dispose();const sw=Math.round(sh*A),dw=Math.round(dh*A);this.sh=sh;this.sw=sw;for(const k of['v0','v1','x0','x1','p0','p1'])this[k]=HRT(sw,sh);for(const k of['d0','d1'])this[k]=HRT(dw,dh);this.m0=HRT(dw,dh,{depth:true});for(const k of['s0','s1','b0','b1'])this[k]=HRT(dw>>2,dh>>2);this.u.tx.value.set(1/sw,1/sh);this.u.dx.value.set(1/dw,1/dh);this.u.q.value=sh/320;this.dirty=true}
  reset(){this.dirty=true;this.init=false}
  // back: unit vector the run's wind blows toward; up: the rabbit's up
  update(dt,t,cam,rab,o){const u=this.u,r=this.r,V3=THREE.Vector3;dt=clamp(dt,1/240,1/30);u.dt.value=dt;u.t.value=t%600;
    if(this.dirty){r.setClearColor(0,0);for(const k of['v0','v1','p0','p1','d0','d1','s0','s1']){r.setRenderTarget(this[k]);r.clear()}this.dirty=false}
    const scr=(p)=>{const q=p.clone().project(cam);return[q.x*.5+.5,q.y*.5+.5]};const c0=(o.liq?rab.pos.clone().lerp(o.ctr,o.liq*.8):rab.pos.clone()).addScaledVector(o.back,.5).addScaledVector(o.up,.45);const fw=cam.getWorldDirection(new V3());const dep=Math.max(1.2,c0.clone().sub(cam.position).dot(fw)),hy=UNITS*.5/(2*Math.tan(cam.fov*Math.PI/360)*dep),hx=hy*A/cam.aspect,wc=scr(c0);const W=this.view.uniforms;const ox=W.wc.value.x,oy=W.wc.value.y;W.wc.value.set(wc[0],wc[1]);W.wh.value.set(hx,hy);
    if(this.init){const dx=(wc[0]-ox)/(2*hx),dy=(wc[1]-oy)/(2*hy);u.shift.value.set(clamp(dx*.12,-.0035,.0035),clamp(dy*.12,-.0035,.0035));this.ix=(this.ix||0)+(clamp(dx/dt,-1.4,1.4)-(this.ix||0))*.25;this.iy=(this.iy||0)+(clamp(dy/dt,-1.4,1.4)-(this.iy||0))*.25}else u.shift.value.set(0,0);this.init=true;
    const uv=p=>{const s=scr(p);return[(s[0]-wc[0])/(2*hx)+.5,(s[1]-wc[1])/(2*hy)+.5]};
    this.cam.copy(cam);{const fw=1000*cam.aspect;this.cam.setViewOffset(fw,1000,(wc[0]-hx)*fw,(1-wc[1]-hy)*1000,2*hx*fw,2*hy*1000)}
    const P=new V3();rab.pelvis.getWorldPosition(P);if(o.liq)P.lerp(o.ctr,o.liq);const ct=uv(P);u.ctr.value.set(...ct);const b=uv(P.clone().addScaledVector(o.back,1.85));const bx=b[0]-ct[0],by=b[1]-ct[1];const spd=clamp(o.speed/46,0,1.2),wk=Math.min(.32,spd*spd*.34);
    const tc=cam.position.clone().sub(P).normalize().dot(o.back);const kw=wk*15*(1-.25*tc*tc);{let wx=bx*this.sw*kw-(o.lat||0)*this.sw*.055,wy=by*this.sh*kw;const wm=Math.hypot(wx,wy),wl=this.sh*.34;if(wm>wl){wx*=wl/wm;wy*=wl/wm}u.wind.value.set(wx,wy)}u.toward.value=Math.max(0,tc)*wk*2.6;u.flow.value.x-=bx*A*7.2*.05*o.speed*dt;u.flow.value.y-=by*7.2*.05*o.speed*dt;
    const q=u.q.value;u.gust.value.set(-(this.ix||0)*85*q+(120*Math.sin(t*.62)+75*Math.sin(t*1.71+1.3)+40*Math.sin(t*3.3+2))*q,-(this.iy||0)*70*q+(80+70*Math.sin(t*.47+.4)+45*Math.sin(t*2.05))*q);
    const ix=bx*A-(o.lat||0)*.02,iy=by,l=Math.hypot(ix,iy)||1,k=1-.15*tc*tc;u.tng.value.set(ix/l*k*.85,iy/l*k*.85+.55);const wn=Math.min(1,wk/.32);let ax=ix/l*wn*1.1+.18*Math.sin(t*.7),ay=iy/l*wn*1.1+.8;const m=Math.hypot(ax,ay)||1,kk=Math.min(1,dt*5);u.ax.value.x+=(ax/m-u.ax.value.x)*kk;u.ax.value.y+=(ay/m-u.ax.value.y)*kk;
    const gp=uv(rab.pos.clone().addScaledVector(o.up,-(o.clear||0)-1.0));u.ground.value=gp[1]-Math.max(0,tc-.35)*4-.05;
    rab.spots.forEach((s,i)=>{s.b.getWorldPosition(P);const c=uv(P);let vx=s.prev?(c[0]-s.prev[0])/dt*this.sw:0,vy=s.prev?(c[1]-s.prev[1])/dt*this.sh:0;const mm=Math.hypot(vx,vy),lim=900*q;if(mm>lim){vx*=lim/mm;vy*=lim/mm}s.prev=c;u.sp.value[i].set(c[0],c[1],vx*.9,vy*.9);u.sr.value[i]=s.r*.55});
    rab.pelvis.getWorldPosition(P);const pc=uv(P);u.burst.value[0].set(pc[0],pc[1]-.05,(o.burst||0)*300*q*dt*60*.3,.09);u.power.value=o.power??1;
    r.setClearColor(0,0);r.setRenderTarget(this.m0);r.clear();r.render(rab.maskScene,this.cam);
    const R=(m,rt)=>this.q.run(r,m,rt),S=(k,v)=>{u[k].value=v&&v.texture};S('M',this.m0);{const w=this.b0.width,h=this.b0.height;S('X',this.m0);u.bl.value.set(1/w,0);R(this.mB,this.b0);S('X',this.b0);u.bl.value.set(0,1/h);R(this.mB,this.b1);S('X',this.b1);S('S',this.s0);R(this.mT,this.s1);[this.s0,this.s1]=[this.s1,this.s0];S('S',this.s0)}S('D',this.d0);S('V',this.v0);R(this.mF,this.v1);S('V',this.v1);R(this.mC,this.x0);S('X',this.x0);R(this.mV,this.v0);S('V',this.v0);R(this.mD,this.x1);S('P',this.p0);R(this.mW,this.p1);S('X',this.x1);
    let a=this.p1,z=this.p0;const n=this.iters||12;for(let i=0;i<n;i++){S('P',a);R(this.mJ,z);[a,z]=[z,a]}S('P',a);if(a!==this.p0){[this.p0,this.p1]=[this.p1,this.p0]}
    R(this.mG,this.v1);S('V',this.v1);R(this.mAV,this.v0);S('V',this.v0);R(this.mAD,this.d1);[this.d0,this.d1]=[this.d1,this.d0];S('D',this.d0);S('M',this.m0)}
}
