// Orbs of light, the rings that receive them, ribbons to ride, the trail, and sparks.
import*as THREE from'three';
import{U,RAIL}from'./world.js';
import{N3}from'./rabbit.js';
const MAX=220,SEG=80,MS=64,TR=56;
export class Fx{
  constructor(scene){this.g=new THREE.Group();scene.add(this.g);
    { // everything round: one quad each, drawn in a single call
      const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);this.aP=new THREE.InstancedBufferAttribute(new Float32Array(MAX*4),4);this.aQ=new THREE.InstancedBufferAttribute(new Float32Array(MAX*4),4);this.aP.setUsage(THREE.DynamicDrawUsage);this.aQ.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aP',this.aP);g.setAttribute('aQ',this.aQ);g.instanceCount=0;
      const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
        vertexShader:`attribute vec4 aP,aQ;varying vec2 vQ;varying vec4 vI;varying float vD;void main(){vec4 c=viewMatrix*vec4(aP.xyz,1.);vD=-c.z;float a=aQ.y>2.5&&aQ.y<3.5?aQ.w:0.;vec2 p=position.xy;if(aQ.y>2.5&&aQ.y<3.5){p*=vec2(.22,1.);p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;}c.xy+=p*aP.w;if(aQ.y>3.5)c.xyz*=.6;vQ=position.xy;vI=aQ;gl_Position=projectionMatrix*c;}`,
        fragmentShader:N3+/*glsl*/`varying vec2 vQ;varying vec4 vI;varying float vD;uniform float uTime,uBeat;uniform vec3 uSky,uSunC;
        void main(){float r=length(vQ);if(r>1.)discard;float a=vI.x,k=vI.y;vec3 c=vec3(0.);float al=0.;
          if(k<.5){ // an orb: a drop of the same living light the rabbit is made of
            float d=r*3.1;if(d<1.){vec3 n=vec3(vQ*3.1,sqrt(max(0.,1.-d*d)));vec3 q=n*1.5+vec3(vI.w*7.,-uTime*.9,uTime*.4);float w=n3(q+n3(q*1.7)*.8);float v=pow(1.-abs(w),7.);float f=n.z;
              c=mix(vec3(.05,.24,.85),vec3(.42,.80,1.),smoothstep(.0,.75,f))*(.55+.5*smoothstep(-.4,.6,w));c+=vec3(1.)*pow(f,3.)*(.75+.5*vI.z)+vec3(.8,.95,1.)*v*.55;c+=vec3(.6,.88,1.)*pow(1.-f,3.)*1.3+vec3(1.)*smoothstep(.35,.95,dot(n,normalize(vec3(-.35,.75,.55))))*.45;float e=smoothstep(1.,.93,d);al=e;c*=e*(.80+.55*vI.z+.10*uBeat);}
            float h=exp(-max(d-1.,0.)*2.3)*smoothstep(3.1,2.,d);c+=vec3(.10,.38,1.)*h*(.42+.5*vI.z)*(1.-al)+vec3(.4,.72,1.)*exp(-max(d-1.,0.)*7.)*.40*(1.-al);}
          else if(k<1.5){ // cloud kicked up by paws and landings
            float w=n3(vec3(vQ*1.9+vI.w*9.,uTime*.5+vI.w*5.));al=smoothstep(1.,.15,r+w*.42)*.22;c=(uSky*1.5+uSunC*(.16+.25*(vQ.y*.5+.5)))*al;}
          else if(k<3.5){c=vec3(.75,.92,1.)*pow(max(0.,1.-abs(vQ.x)),2.)*smoothstep(1.,.1,abs(vQ.y))*2.2;}                               // a spark
          else if(k<4.5){float R=vI.z;c=(vec3(.45,.78,1.)*exp(-r*r*(5.+22.*R))+vec3(1.)*exp(-r*r*(26.+60.*R)))*(1.-R)*(1.-R)*.55;}  // a catch
          float fz=smoothstep(.6,2.4,vD);gl_FragColor=vec4(c*a*fz,al*a*fz);}`});
      this.dots=new THREE.Mesh(g,m);this.dots.frustumCulled=false;this.dots.renderOrder=12;this.g.add(this.dots);this.n=0}
    { // ribbons: long notes and the thin threads that tie a phrase together, laid out along the rail
      const g=new THREE.InstancedBufferGeometry(),P=[],I=[];for(let i=0;i<=SEG;i++){P.push(-1,i/SEG,0,1,i/SEG,0);if(i<SEG){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}}g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setIndex(I);this.sA=new THREE.InstancedBufferAttribute(new Float32Array(MS*4),4);this.sB=new THREE.InstancedBufferAttribute(new Float32Array(MS*4),4);this.sC=new THREE.InstancedBufferAttribute(new Float32Array(MS*4),4);for(const[k,a]of[['aA',this.sA],['aB',this.sB],['aC',this.sC]]){a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a)}g.instanceCount=0;
      const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
        vertexShader:RAIL+/*glsl*/`attribute vec4 aA,aB,aC;varying vec2 vQ;varying vec4 vI;varying float vD;
        vec3 at(float u){float s=mix(aA.x,aA.z,u),x=mix(aA.y,aA.w,u);float h=mix(aB.z,aB.w,u);if(aC.w>.5){x+=aB.x*sin(6.28318*aB.y*u)*(aB.y>.75?.8:1.);float p=pipe(fx(tShape,s),fx(tKick,s),x)+1.05;h=max(h,p);h+=.12*sin(s*.5-uTime*7.);}else if(abs(aA.z-aA.x)>.01)h-=.5*sin(3.14159*u);return place(s,x,h);}
        void main(){float u=position.y;vec3 a=at(u),b=at(min(u+.02,1.02));vec4 c=viewMatrix*vec4(a,1.),d=viewMatrix*vec4(b,1.);vec2 t=d.xy/max(.3,-d.z)-c.xy/max(.3,-c.z);vec2 n=normalize(vec2(-t.y,t.x)+1e-6);c.xy+=n*position.x*aC.x*(abs(aA.z-aA.x)<.01?1.-u:aC.w>.5?sqrt(smoothstep(0.,.10,u-aC.z+.02))*sqrt(smoothstep(1.,.90,u)):1.);vQ=vec2(position.x,u);vI=aC;vD=-c.z;gl_Position=c.z>-.25?vec4(2.):projectionMatrix*c;}`,
        fragmentShader:N3+/*glsl*/`varying vec2 vQ;varying vec4 vI;varying float vD;uniform float uTime,uBeat;void main(){float x=abs(vQ.x),u=vQ.y;vec3 c;float al=0.;
          if(vI.w>.5){if(u<vI.z)discard;float f=sqrt(max(0.,1.-x*x*1.6));float w=n3(vec3(vQ.x*1.4,u*20.-uTime*2.4,uTime*.5));float v=pow(1.-abs(w),7.);float w2=n3(vec3(vQ.x*3.,u*46.-uTime*5.,uTime));c=mix(vec3(.02,.13,.62),vec3(.16,.50,1.),f)*(f*.55+.05)*(.75+.5*w)+vec3(.85,.95,1.)*exp(-pow((x-.10*w2)*7.,2.))*.75+vec3(.6,.86,1.)*v*f*.45+vec3(.45,.78,1.)*exp(-pow((x-.66)*13.,2.))*.35;c+=vec3(.08,.30,1.)*exp(-x*2.)*.18*smoothstep(1.,.75,x);al=smoothstep(.80,.6,x)*.45;c*=1.+.25*uBeat;}
          else{float g=exp(-x*x*7.);c=vec3(.35,.68,1.)*g*.8;float p=fract(u*2.+uTime*3.2);c+=vec3(.8,.95,1.)*g*exp(-pow((p-.5)*6.,2.))*(.6+1.6*vI.z);c*=1.+vI.z*1.4;}
          float a=vI.y*smoothstep(1.5,4.,vD);gl_FragColor=vec4(c*a,al*a);}`});
      this.strips=new THREE.Mesh(g,m);this.strips.frustumCulled=false;this.strips.renderOrder=11;this.g.add(this.strips);this.ns=0}
    { // the line the rabbit has drawn through the air
      const g=new THREE.BufferGeometry();this.tp=new THREE.BufferAttribute(new Float32Array(TR*2*3),3);this.tq=new THREE.BufferAttribute(new Float32Array(TR*2*3),3);this.tp.setUsage(THREE.DynamicDrawUsage);this.tq.setUsage(THREE.DynamicDrawUsage);g.setAttribute('position',this.tp);g.setAttribute('aT',this.tq);const I=[];for(let i=0;i<TR-1;i++){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}g.setIndex(I);
      const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:`attribute vec3 aT;varying vec3 vT;void main(){vT=aT;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
        fragmentShader:N3+`varying vec3 vT;uniform float uTime;void main(){float x=abs(vT.x),g=exp(-x*x*6.)*smoothstep(1.,.7,x);float w=.65+.35*n3(vec3(vT.x*2.,vT.y*9.+uTime*2.,uTime));vec3 c=mix(vec3(.03,.16,.8),vec3(.35,.72,1.),vT.z*g)*g*w+vec3(.8,.95,1.)*exp(-x*x*60.)*vT.z*.7;gl_FragColor=vec4(c*vT.z*vT.z,1.);}`});
      this.trail=new THREE.Mesh(g,m);this.trail.frustumCulled=false;this.trail.renderOrder=10;this.g.add(this.trail);this.hist=[]}
    { // the river: the melody as light flowing toward you along the way
      const n=this.RN=132,g=new THREE.BufferGeometry();this.rp=new THREE.BufferAttribute(new Float32Array(n*2*3),3);this.rq=new THREE.BufferAttribute(new Float32Array(n*2*4),4);this.rp.setUsage(THREE.DynamicDrawUsage);this.rq.setUsage(THREE.DynamicDrawUsage);g.setAttribute('position',this.rp);g.setAttribute('aR',this.rq);const I=[];for(let i=0;i<n-1;i++){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}g.setIndex(I);
      const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,vertexShader:`attribute vec4 aR;varying vec4 vR;varying float vD;void main(){vR=aR;vec4 c=viewMatrix*vec4(position,1.);vD=-c.z;c.xyz*=.985;gl_Position=projectionMatrix*c;}`,
        fragmentShader:N3+/*glsl*/`varying vec4 vR;varying float vD;uniform float uTime,uFlow,uSurf,uBeat;void main(){float x=abs(vR.x),e=vR.z,s=vR.y;float w=n3(vec3(vR.x*1.3,s*.16+uTime*2.2,uTime*.5)),w2=n3(vec3(vR.x*2.6,s*.42+uTime*5.,uTime*.8+4.));
          float ed=smoothstep(1.,.35,x+w*.28);float ca=pow(1.-abs(w),5.)*.7+pow(1.-abs(w2),8.)*.6;float th=exp(-pow((vR.x+w*.35)*3.4,2.));
          vec3 c=vec3(.02,.17,.85)*ed*(.30+.55*e)+vec3(.16,.52,1.)*ed*ca*(.35+.9*e)+vec3(.80,.94,1.)*th*(.12+.95*e*e)*(.75+.5*uSurf);c*=1.+.25*uBeat;
          float a=vR.w*smoothstep(1.2,4.5,vD);gl_FragColor=vec4(c*a,ed*a*.30);}`});
      this.riverMesh=new THREE.Mesh(g,m);this.riverMesh.frustumCulled=false;this.riverMesh.renderOrder=7;this.g.add(this.riverMesh)}
    this.sparks=[];this.bursts=[];this.dusts=[]}
  // pts: [{l, r, s, e, a}] near to far
  setRiver(pts){const P=this.rp.array,Q=this.rq.array,n=this.RN;this.riverMesh.visible=pts.length>2;if(pts.length<3)return;for(let i=0;i<n;i++){const q=pts[Math.min(i,pts.length-1)],k=i*6,j=i*8;P[k]=q.l.x;P[k+1]=q.l.y;P[k+2]=q.l.z;P[k+3]=q.r.x;P[k+4]=q.r.y;P[k+5]=q.r.z;Q[j]=-1;Q[j+4]=1;Q[j+1]=Q[j+5]=q.s;Q[j+2]=Q[j+6]=q.e;Q[j+3]=Q[j+7]=i>=pts.length?0:q.a}this.rp.needsUpdate=this.rq.needsUpdate=true}
  begin(){this.n=0;this.ns=0}
  dot(p,size,alpha,kind,z=0,w=0){if(this.n>=MAX||alpha<=.003)return;const i=this.n++*4;this.aP.array.set([p.x,p.y,p.z,size],i);this.aQ.array.set([alpha,kind,z,w],i)}
  strip(s0,x0,s1,x1,amp,wave,h0,h1,width,alpha,from,hold){if(this.ns>=MS)return;const i=this.ns++*4;this.sA.array.set([s0,x0,s1,x1],i);this.sB.array.set([amp,wave,h0,h1],i);this.sC.array.set([width,alpha,from,hold?1:0],i)}
  burst(p,follow=1){this.bursts.push({p:p.clone(),t:0,follow})}
  dust(p,v,size=1.2,life=.5){if(this.dusts.length<46)this.dusts.push({p:p.clone(),v:v.clone(),t:0,life,size,w:Math.random()})}
  spark(p,v,life=.5,size=.5){if(this.sparks.length<90)this.sparks.push({p:p.clone(),v:v.clone(),t:0,life,size})}
  end(dt,cam,flowVec){ // flowVec: how the world moves past, so loose light is left behind
    const V=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3();
    this.sparks=this.sparks.filter(s=>(s.t+=dt)<s.life);for(const s of this.sparks){s.v.multiplyScalar(Math.exp(-dt*2.6));s.p.addScaledVector(s.v,dt).addScaledVector(flowVec,dt*Math.min(1,s.t*2.2));a.copy(s.p).applyMatrix4(cam.matrixWorldInverse);b.copy(s.p).addScaledVector(s.v,.02).addScaledVector(flowVec,.02*Math.min(1,s.t*2.2)).applyMatrix4(cam.matrixWorldInverse);const an=Math.atan2(-(b.x-a.x),b.y-a.y);const k=1-s.t/s.life;this.dot(s.p,s.size*(.5+k),k*k,3,0,an)}
    this.dusts=this.dusts.filter(s=>(s.t+=dt)<s.life);for(const s of this.dusts){s.v.multiplyScalar(Math.exp(-dt*2));s.p.addScaledVector(s.v,dt).addScaledVector(flowVec,dt*.30);const k=s.t/s.life;this.dot(s.p,s.size*(.55+1.5*k),(1-k)*(1-k)*.9,1,0,s.w)}
    this.bursts=this.bursts.filter(s=>(s.t+=dt)<.26);for(const s of this.bursts){const k=s.t/.26;s.p.addScaledVector(flowVec,dt*.12);this.dot(s.p,2.4+2.6*k,1,4,k)}
    this.aP.needsUpdate=this.aQ.needsUpdate=true;this.dots.geometry.instanceCount=this.n;this.sA.needsUpdate=this.sB.needsUpdate=this.sC.needsUpdate=true;this.strips.geometry.instanceCount=this.ns;this.strips.visible=this.ns>0}
  // pts: [{p:Vector3, a:alpha, w:width}] newest first
  setTrail(pts,cam){const n=Math.min(TR,pts.length);this.trail.visible=n>2;if(n<3)return;const P=this.tp.array,Q=this.tq.array,d=new THREE.Vector3(),v=new THREE.Vector3();for(let i=0;i<TR;i++){const q=pts[Math.min(i,n-1)],r=pts[Math.min(i+1,n-1)],o=pts[Math.max(0,Math.min(i,n-1)-1)];d.copy(r.p).sub(o.p);v.copy(q.p).sub(cam.position);d.cross(v).normalize();const w=q.w;for(const s of[0,1]){const k=(i*2+s)*3,e=s?1:-1;P[k]=q.p.x+d.x*w*e;P[k+1]=q.p.y+d.y*w*e;P[k+2]=q.p.z+d.z*w*e;Q[k]=e;Q[k+1]=i/TR;Q[k+2]=i>=n-1?0:q.a}}this.tp.needsUpdate=this.tq.needsUpdate=true}
}
