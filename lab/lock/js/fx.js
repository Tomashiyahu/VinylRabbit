// Everything that is pure light: orbs, the stroke the rabbit leaves in the air, the long pipes, sparks and kicked-up cloud.
import*as THREE from'three';
import{U,PEARL}from'./world.js';
const TUBE=3,TS=30,TN=12,LN=150;
import{N3}from'./rabbit.js';
const MAX=420,TR=72,NS=20;
export class Fx{
  constructor(scene){this.g=new THREE.Group();scene.add(this.g);
    { // everything round: one quad each, drawn in a single call
      const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);this.aP=new THREE.InstancedBufferAttribute(new Float32Array(MAX*4),4);this.aQ=new THREE.InstancedBufferAttribute(new Float32Array(MAX*4),4);this.aP.setUsage(THREE.DynamicDrawUsage);this.aQ.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aP',this.aP);g.setAttribute('aQ',this.aQ);g.instanceCount=0;
      const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
        vertexShader:`attribute vec4 aP,aQ;varying vec2 vQ;varying vec4 vI;varying float vD;void main(){vec4 c=viewMatrix*vec4(aP.xyz,1.);vD=-c.z;vec2 p=position.xy;if(aQ.y>7.5&&aQ.y<8.5){float a=aQ.w;p*=vec2(1.,.35+.5*abs(sin(a*1.7)));p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;}if(aQ.y>2.5&&aQ.y<3.5){float a=aQ.w;p*=vec2(.22,1.);p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;}c.xy+=p*aP.w;if(aQ.y>3.5&&aQ.y<4.5)c.xyz*=.6;if(aQ.y>4.5&&aQ.y<5.5)c.xyz*=.4;if(aQ.y>9.5||aQ.y>5.5&&aQ.y<6.5)c.xyz*=.45;vQ=position.xy;vI=aQ;gl_Position=projectionMatrix*c;}`,
        fragmentShader:PEARL+N3+/*glsl*/`varying vec2 vQ;varying vec4 vI;varying float vD;uniform float uTime,uBeat;uniform vec3 uSky,uSunC,uLeaf,uLeaf2;
        void main(){float r=length(vQ);if(r>1.)discard;float a=vI.x,k=vI.y;vec3 c=vec3(0.);float al=0.;float rim=1.-r;
          if(k<.5){ // an orb: a round, clear drop with a light at its heart and a clean bright skin. z = how close its moment is, w = its own seed
            float an=atan(vQ.y,vQ.x);vec2 dv=vQ/max(r,1e-4);float R0=.30*(1.+.035*uBeat+.06*vI.z),d=r/(R0*(1.+(.012+.030*vI.z)*n3(vec3(dv*1.4,uTime*2.2+vI.w*9.)))),e=fwidth(d)*1.2+.012;
            float hz=max(d-1.,0.);c=vec3(.42,1.02,1.10)*(exp(-hz*3.4)*(.34+.45*vI.z)+.10*exp(-hz*1.3))*smoothstep(0.,.55,rim);al=.10*exp(-hz*2.6)*smoothstep(0.,.5,rim);
            float in1=smoothstep(1.+e,1.-e,d);if(in1>0.){float q=min(d,1.),f=sqrt(1.-q*q);vec3 n=vec3(dv*q,f);float sw=n3(n*1.35+vec3(vI.w*7.,-uTime*.7,uTime*.5)),fr=pow(1.-f,2.4);
              vec3 b=mix(vec3(.05,.34,.42),vec3(.22,.74,.82),smoothstep(-.9,.9,n.y+.5*sw));b+=vec3(.55,1.05,1.08)*pow(1.-abs(sw),6.)*f*.22;                       // clear aqua, with a slow current in it
              b+=vec3(1.05,1.18,1.18)*(exp(-q*q*6.5)*(1.05+.7*vI.z)+exp(-q*q*2.0)*.22);                                                                // the heart
              b+=vec3(.95,1.16,1.18)*fr*1.25;b+=vec3(1.1)*smoothstep(.90,.985,dot(n,normalize(vec3(-.46,.66,.60))))*1.1;c=mix(c,b,in1);al=mix(al,1.,in1);}}
          else if(k<1.5){ // cloud kicked up by paws and landings
            float w=n3(vec3(vQ*1.9+vI.w*9.,uTime*.5+vI.w*5.));al=smoothstep(1.,.15,r+w*.42)*.22;c=(uSky*1.5+uSunC*(.16+.25*(vQ.y*.5+.5)))*al;}
          else if(k<3.5){c=vec3(.75,.92,1.)*pow(max(0.,1.-abs(vQ.x)),2.)*smoothstep(1.,.1,abs(vQ.y))*2.2;}                               // a spark
          else if(k<4.5){float R=vI.z,q=(r-R*.86)/(.030+.05*R);c=(vec3(.55,.84,1.)*exp(-q*q)*.9+vec3(.30,.62,1.)*exp(-r*r*(6.+16.*R))*.8+vec3(1.)*exp(-r*r*(40.+60.*R)))*(1.-R)*(1.-R)*rim;}  // a catch: a thin wave and a flash
          else if(k<5.5){float tw=1.+.25*sin(uTime*9.+vI.w*40.);vec2 q=abs(vQ);float ray=exp(-q.x*22.)*exp(-q.y*3.6)+exp(-q.y*22.)*exp(-q.x*3.6);c=(vec3(1.)*exp(-r*r*190.)*2.2+vec3(.35,.68,1.)*exp(-r*r*34.)*.75+vec3(.12,.40,1.)*.30*rim*rim*rim/(1.+r*r*18.)+vec3(.62,.86,1.)*ray*vI.z*.9)*rim*tw;}   // a small light, or an orb that is still a star
          else if(k>9.5){float an=atan(vQ.x,vQ.y)/6.28318;an=an<0.?an+1.:an;float q=(r-.90)/.026,o=smoothstep(vI.z+.004,vI.z-.004,an);c=vec3(.92,1.18,1.18)*exp(-q*q)*(.16+1.25*o);al=exp(-q*q)*.25*o;}   // how much of a stream has been held: a hair of light that closes round the rabbit
          else if(k>8.5){ // a diamond, turning
            float t=uTime*1.7+vI.w*6.28,y=vQ.y+.10,ax=abs(vQ.x);float top=.40,wd=y>top?mix(.72,.46,(y-top)/.28):.72*(y+.95)/(top+.95);float in1=step(y,.68)*step(-.95,y)*smoothstep(wd+.03,wd-.03,ax);
            float fx1=vQ.x/max(wd,.02),f=floor((fx1*.5+.5)*3.+sin(t)*.9),l=.5+.5*sin(t*1.3+f*2.1+(y>top?1.7:0.));float ed=smoothstep(.10,.0,abs(y-top))*.5+smoothstep(.75,1.,abs(fx1))*.45;
            c=mix(vec3(.16,.62,.70),vec3(1.0,1.22,1.20),pow(l,1.6))+vec3(.9,1.1,1.1)*ed;c*=in1;al=in1*.94;float sp=pow(max(0.,sin(t*1.9+vI.w*9.)),24.);c+=vec3(.9,1.12,1.12)*sp*(exp(-abs(vQ.x)*16.)*exp(-abs(vQ.y)*3.)+exp(-abs(vQ.y)*16.)*exp(-abs(vQ.x)*3.))*1.6*rim+vec3(.3,.8,.86)*.12*rim*rim;}
          else if(k>7.5){al=smoothstep(1.,.8,r+.25*smoothstep(.3,0.,abs(vQ.x))*smoothstep(.4,1.,vQ.y));c=mix(uLeaf,uLeaf2,vI.z)*(uSky*2.6+uSunC*.75)*al;}   // a petal, a leaf, a blade of grass
          else if(k>6.5){float h=r*r;c=(vec3(1.)*exp(-h*26.)*1.25+vec3(.45,.78,1.)*exp(-h*9.)*.60+vec3(.06,.32,1.)*exp(-h*3.2)*.34)*smoothstep(0.,.5,rim);al=exp(-h*20.)*.5;}
          else{float q=(r-.93)/(.020+min(vI.z,1.)*.02);c=(vI.z>1.2?vec3(1.,.80,.42)*1.25:vec3(.58,.84,1.))*exp(-q*q)*smoothstep(1.,.985,r);if(vI.z>1.2)al=exp(-q*q)*.6;}                                     // the ring that closes on an orb as its moment comes
          if(k>1.5&&k<7.5&&!(k>5.5&&k<6.5&&vI.z>1.2))c=pearl(c)*1.25;if(k<.5&&vI.w>1.5){float l=dot(c,vec3(.2,.5,.3));c=mix(l*vec3(1.45,1.02,.46),vec3(1.3,1.22,1.05)*l,smoothstep(.75,1.25,l));}float fz=k>8.5?1.:k>7.5?smoothstep(2.6,6.,vD):smoothstep(.6,2.6,vD);gl_FragColor=vec4(c*a*fz,al*a*fz);}`});
      this.dots=new THREE.Mesh(g,m);this.dots.frustumCulled=false;this.dots.renderOrder=12;this.g.add(this.dots);this.n=0}
    { // the stroke: a brush of light that hangs where the rabbit poured itself through the air, and dissolves
      const g=new THREE.BufferGeometry();this.tp=new THREE.BufferAttribute(new Float32Array(TR*2*3),3);this.tq=new THREE.BufferAttribute(new Float32Array(TR*2*4),4);this.tp.setUsage(THREE.DynamicDrawUsage);this.tq.setUsage(THREE.DynamicDrawUsage);g.setAttribute('position',this.tp);g.setAttribute('aT',this.tq);const I=[];for(let i=0;i<TR-1;i++){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}g.setIndex(I);
      const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,vertexShader:`attribute vec4 aT;varying vec4 vT;varying float vD;void main(){vT=aT;vec4 c=viewMatrix*vec4(position,1.);vD=-c.z;gl_Position=projectionMatrix*c;}`,
        // x: across, y: metres along, z: strength, w: age 0..1
        fragmentShader:PEARL+N3+/*glsl*/`varying vec4 vT;varying float vD;uniform float uTime;void main(){float x=vT.x,ax=abs(x),g=vT.w;
          float w1=n3(vec3(x*1.5,vT.y*.42-uTime*1.1,uTime*.7)),w2=n3(vec3(x*3.4+w1,vT.y*1.15-uTime*2.4,uTime*1.1+5.));
          float fr=.35+1.2*g;float body=smoothstep(1.,.0,ax+(w1*.42+w2*.20)*fr);float y=vT.y;
          float s1=exp(-pow((x-.34*sin(y*.55-uTime*2.0)*(.25+g)-w1*.25)*6.5,2.)),s2=exp(-pow((x+.42*sin(y*.38+1.7-uTime*1.4)*(.25+g)-w2*.22)*8.,2.)),s3=exp(-pow((x-.60*sin(y*.27+4.-uTime*.9)*(.25+g)+w1*.3)*10.,2.));
          float dis=smoothstep(g*1.3-.3,g*1.3+.15,.5+.5*w2+.2*(1.-ax));                                   // it breaks into wisps as it ages
          vec3 c=mix(vec3(.012,.08,.62),vec3(.05,.30,1.),body)*body*body*.62+vec3(.55,.83,1.)*(s1*.80+s2*.50+s3*.32)*body*(1.-.55*g)+vec3(1.)*s1*s1*(1.-g)*(1.-g)*.55;
          c=pearl(c)*2.1;float a=vT.z*dis*(1.-g)*smoothstep(1.2,4.5,vD);gl_FragColor=vec4(c*a,min(body*1.4,1.)*a*.62);}`});
      this.trail=new THREE.Mesh(g,m);this.trail.frustumCulled=false;this.trail.renderOrder=10;this.g.add(this.trail)}
    { // the line under the hand: as thin as a string, and it sounds like one: the voice makes it swing
      const g=new THREE.BufferGeometry();this.lp=new THREE.BufferAttribute(new Float32Array(LN*2*3),3);this.lq=new THREE.BufferAttribute(new Float32Array(LN*2*4),4);this.lp.setUsage(THREE.DynamicDrawUsage);this.lq.setUsage(THREE.DynamicDrawUsage);g.setAttribute('position',this.lp);g.setAttribute('aT',this.lq);const I=[];for(let i=0;i<LN-1;i++){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}g.setIndex(I);this.uV={value:0};
      const m=new THREE.ShaderMaterial({uniforms:{...U,uV:this.uV},transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,vertexShader:`attribute vec4 aT;varying vec4 vT;void main(){vT=aT;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
        // x across, y metres along, z strength, w 0 = still under the hand … 1 = a way that is certain
        fragmentShader:N3+/*glsl*/`varying vec4 vT;uniform float uTime,uV,uBeat;void main(){float x=vT.x,y=vT.y,k=vT.w;float w=n3(vec3(x*1.3,y*.5-uTime*2.6,uTime*.8)),sw=sin(y*1.5-uTime*21.)*(.05+.34*uV)+w*.10;float d=abs(x-sw),e=smoothstep(1.,.55,abs(x));
          float core=smoothstep(.115+.05*k,.02,d),halo=exp(-d*d*16.),fine=exp(-pow((x+sw*1.4+w*.25)*13.,2.))*.5;float run_=pow(.5+.5*sin(y*.8-uTime*9.),6.);
          vec3 c=vec3(1.02,1.20,1.20)*core*(.95+.7*run_*k+.35*uBeat)+vec3(.30,1.0,1.10)*halo*(.38+.42*k)+vec3(.6,1.1,1.12)*fine*k;float a=vT.z*e;gl_FragColor=vec4(c*a,(core*.85+halo*.22)*a);}`});
      this.line=new THREE.Mesh(g,m);this.line.frustumCulled=false;this.line.renderOrder=13;this.g.add(this.line);
      // a figure that was drawn in one stroke goes up into the sky as a sign
      const g2=new THREE.BufferGeometry();this.sp_=new THREE.BufferAttribute(new Float32Array(LN*2*3),3);this.sq=new THREE.BufferAttribute(new Float32Array(LN*2*4),4);g2.setAttribute('position',this.sp_);g2.setAttribute('aT',this.sq);g2.setIndex(I);this.sign=new THREE.Mesh(g2,m);this.sign.frustumCulled=false;this.sign.renderOrder=7;this.sign.visible=false;this.g.add(this.sign)}
    { // long notes: tubes of clear light, bent through the figure they belong to
      const W=TN+1,V=TUBE*TS*W,g=new THREE.BufferGeometry();const mk=(k)=>{const a=new THREE.BufferAttribute(new Float32Array(V*k),k);a.setUsage(THREE.DynamicDrawUsage);return a};g.setAttribute('position',this.bp=mk(3));g.setAttribute('aN',this.bn=mk(3));g.setAttribute('aC',this.bc=mk(4));const I=[];for(let q=0;q<TUBE;q++)for(let i=0;i<TS-1;i++)for(let j=0;j<TN;j++){const a=(q*TS+i)*W+j,b=a+W;I.push(a,b,a+1,b,b+1,a+1)}g.setIndex(I);
      const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,vertexShader:`attribute vec3 aN;attribute vec4 aC;varying vec4 vC;varying vec3 vP,vN;void main(){vP=position;vN=aN;vC=aC;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
        // aC: angle, beats, strength, how much it is held
        fragmentShader:N3+/*glsl*/`varying vec4 vC;varying vec3 vP,vN;uniform float uTime,uBeat;void main(){vec3 V=normalize(cameraPosition-vP);float nv=abs(dot(normalize(vN),V)),fr=pow(1.-nv,2.);vec2 o=vec2(cos(vC.x),sin(vC.x));float s=vC.y*7.;float w=n3(vec3(o*1.6,s*.30+uTime*1.1)),w2=n3(vec3(o*3.2+w,s*.7+uTime*2.6));float silk=pow(1.-abs(w),7.)+.6*pow(1.-abs(w2),10.);
          float b=abs(fract(vC.y+.5)-.5),q=abs(fract(vC.y*4.+.5)-.5)*.25,hoop=exp(-pow(b/.028,2.))+.08*exp(-pow(q/.012,2.));float h=vC.w;
          vec3 c=vec3(.10,.52,.60)*(.10+.42*fr)+vec3(.55,1.08,1.12)*silk*(.10+.40*fr)*(1.+1.6*h)+vec3(1.02,1.2,1.2)*(pow(fr,3.)*.9+hoop*(.55+.5*uBeat));float a=vC.z;gl_FragColor=vec4(c*a,clamp(.12+.55*fr+.25*silk+.4*hoop,0.,.9)*a);}`});
      this.tube=new THREE.Mesh(g,m);this.tube.frustumCulled=false;this.tube.renderOrder=9;this.g.add(this.tube)}
    this.sparks=[];this.bursts=[];this.dusts=[];this.leaves=[]}
  // P: up to three streams, each a list of rings {p:Vector3, r:radius, b:beats, a:strength, h:held}
  setTubes(P){const A=this.bp.array,N=this.bn.array,C=this.bc.array,W=TN+1,d=new THREE.Vector3(),u=new THREE.Vector3(),v=new THREE.Vector3(),e=new THREE.Vector3(0,1,0);this.tube.visible=P.length>0;this.tube.geometry.setDrawRange(0,Math.min(TUBE,P.length)*(TS-1)*TN*6);P.slice(0,TUBE).forEach((L,q)=>{for(let i=0;i<TS;i++){const o=L[i],a=L[Math.max(0,i-1)].p,b=L[Math.min(TS-1,i+1)].p;d.subVectors(b,a);if(d.lengthSq()<1e-6)d.set(0,0,-1);d.normalize();u.crossVectors(d,e);if(u.lengthSq()<.02)u.set(1,0,0);u.normalize();v.crossVectors(u,d);for(let j=0;j<W;j++){const an=j/TN*Math.PI*2,c=Math.cos(an),s=Math.sin(an),k=((q*TS+i)*W+j),x=u.x*c+v.x*s,y=u.y*c+v.y*s,z=u.z*c+v.z*s;A[k*3]=o.p.x+x*o.r;A[k*3+1]=o.p.y+y*o.r;A[k*3+2]=o.p.z+z*o.r;N[k*3]=x;N[k*3+1]=y;N[k*3+2]=z;C[k*4]=an;C[k*4+1]=o.b;C[k*4+2]=o.a;C[k*4+3]=o.h}}});this.bp.needsUpdate=this.bn.needsUpdate=this.bc.needsUpdate=true}
  begin(){this.n=0}
  dot(p,size,alpha,kind,z=0,w=0){if(this.n>=MAX||alpha<=.003)return;const i=this.n++*4;this.aP.array.set([p.x,p.y,p.z,size],i);this.aQ.array.set([alpha,kind,z,w],i)}
  burst(p,size=1){this.bursts.push({p:p.clone(),t:0,size})}
  dust(p,v,size=1.2,life=.5){if(this.dusts.length<46)this.dusts.push({p:p.clone(),v:v.clone(),t:0,life,size,w:Math.random()})}
  leaf(p,v,life=1.1,size=.13){if(this.leaves.length<90)this.leaves.push({p:p.clone(),v:v.clone(),t:0,life,size,a:Math.random()*6,w:(Math.random()-.5)*16,z:Math.random()})}
  spark(p,v,life=.5,size=.5){if(this.sparks.length<110)this.sparks.push({p:p.clone(),v:v.clone(),t:0,life,size})}
  end(dt,cam,flowVec){ // flowVec: how the world moves past, so loose light is left behind
    const a=new THREE.Vector3(),b=new THREE.Vector3();
    this.sparks=this.sparks.filter(s=>(s.t+=dt)<s.life);for(const s of this.sparks){s.v.multiplyScalar(Math.exp(-dt*2.6));s.p.addScaledVector(s.v,dt).addScaledVector(flowVec,dt*.25*Math.min(1,s.t*2.2));a.copy(s.p).applyMatrix4(cam.matrixWorldInverse);b.copy(s.p).addScaledVector(s.v,.02).addScaledVector(flowVec,.005*Math.min(1,s.t*2.2)).applyMatrix4(cam.matrixWorldInverse);const an=Math.atan2(-(b.x-a.x),b.y-a.y);const k=1-s.t/s.life;this.dot(s.p,s.size*(.5+k),k*k,3,0,an)}
    this.dusts=this.dusts.filter(s=>(s.t+=dt)<s.life);for(const s of this.dusts){s.v.multiplyScalar(Math.exp(-dt*2));s.p.addScaledVector(s.v,dt).addScaledVector(flowVec,dt*.30);const k=s.t/s.life;this.dot(s.p,s.size*(.55+1.5*k),(1-k)*(1-k)*.9,1,0,s.w)}
    this.leaves=this.leaves.filter(s=>(s.t+=dt)<s.life);for(const s of this.leaves){s.v.multiplyScalar(Math.exp(-dt*2.2));s.v.y-=dt*4;s.p.addScaledVector(s.v,dt).addScaledVector(flowVec,dt*.22);s.a+=s.w*dt;const k=s.t/s.life;this.dot(s.p,s.size,Math.min(1,(1-k)*2.5),8,s.z,s.a)}
    this.bursts=this.bursts.filter(s=>(s.t+=dt)<.42);for(const s of this.bursts){const k=1-(1-s.t/.42)**2;s.p.addScaledVector(flowVec,dt*.06);this.dot(s.p,s.size*(2.2+3.4*k),1,4,k)}
    this.aP.needsUpdate=this.aQ.needsUpdate=true;this.dots.geometry.instanceCount=this.n}
  // pts: [{p, a, k, w}] from the rabbit to the tip of the hand
  ribbon(mesh,PA,QA,pts,cam){const n=Math.min(LN,pts.length);mesh.visible=n>1;if(n<2)return;const P=PA.array,Q=QA.array,d=new THREE.Vector3(),v=new THREE.Vector3(),old=new THREE.Vector3();let l=0;for(let i=0;i<n;i++){const q=pts[i],r=pts[Math.min(i+1,n-1)],o=pts[Math.max(0,i-1)];if(i)l+=q.p.distanceTo(o.p);d.copy(r.p).sub(o.p);v.copy(q.p).sub(cam.position);const D=v.length();d.cross(v);if(d.lengthSq()<1e-8)d.copy(old);else d.normalize();if(i&&d.dot(old)<-.2)d.negate();old.copy(d);const w=q.w*D;for(const s of[0,1]){const k=(i*2+s)*3,j=(i*2+s)*4,e=s?1:-1;P[k]=q.p.x+d.x*w*e;P[k+1]=q.p.y+d.y*w*e;P[k+2]=q.p.z+d.z*w*e;Q[j]=e;Q[j+1]=l+(q.l||0);Q[j+2]=q.a;Q[j+3]=q.k}}PA.needsUpdate=QA.needsUpdate=true;mesh.geometry.setDrawRange(0,(n-1)*6)}
  setLine(pts,cam,v){this.uV.value=v;this.ribbon(this.line,this.lp,this.lq,pts,cam)}
  setSign(pts,cam){this.ribbon(this.sign,this.sp_,this.sq,pts,cam)}
  // pts: [{p:Vector3, a:strength, w:half width, l:metres along, g:age 0..1}] newest first
  setTrail(pts,cam){const n=Math.min(TR,pts.length);this.trail.visible=n>3;if(n<4)return;const P=this.tp.array,Q=this.tq.array,d=new THREE.Vector3(),v=new THREE.Vector3(),old=new THREE.Vector3();for(let i=0;i<TR;i++){const q=pts[Math.min(i,n-1)],r=pts[Math.min(i+1,n-1)],o=pts[Math.max(0,Math.min(i,n-1)-1)];d.copy(r.p).sub(o.p);v.copy(q.p).sub(cam.position);d.cross(v);if(d.lengthSq()<1e-8)d.copy(old);else d.normalize();if(i&&d.dot(old)<0&&d.dot(old)>-.5)d.negate();old.copy(d);const w=q.w;for(const s of[0,1]){const k=(i*2+s)*3,j=(i*2+s)*4,e=s?1:-1;P[k]=q.p.x+d.x*w*e;P[k+1]=q.p.y+d.y*w*e;P[k+2]=q.p.z+d.z*w*e;Q[j]=e;Q[j+1]=q.l;Q[j+2]=i>=n-1?0:q.a;Q[j+3]=q.g}}this.tp.needsUpdate=this.tq.needsUpdate=true}
}
const lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
