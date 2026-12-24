// Everything that is pure light: orbs, the stroke the rabbit leaves in the air, the long pipes, sparks and kicked-up cloud.
import*as THREE from'three';
import{U,RAIL,NOISE}from'./world.js';
import{N3}from'./rabbit.js';
const MAX=260,TR=72,NS=20;
export class Fx{
  constructor(scene){this.g=new THREE.Group();scene.add(this.g);
    { // everything round: one quad each, drawn in a single call
      const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);this.aP=new THREE.InstancedBufferAttribute(new Float32Array(MAX*4),4);this.aQ=new THREE.InstancedBufferAttribute(new Float32Array(MAX*4),4);this.aP.setUsage(THREE.DynamicDrawUsage);this.aQ.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aP',this.aP);g.setAttribute('aQ',this.aQ);g.instanceCount=0;
      const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
        vertexShader:`attribute vec4 aP,aQ;varying vec2 vQ;varying vec4 vI;varying float vD;void main(){vec4 c=viewMatrix*vec4(aP.xyz,1.);vD=-c.z;vec2 p=position.xy;if(aQ.y>7.5&&aQ.y<8.5){float a=aQ.w;p*=vec2(1.,.35+.5*abs(sin(a*1.7)));p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;}if(aQ.y>2.5&&aQ.y<3.5){float a=aQ.w;p*=vec2(.22,1.);p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;}c.xy+=p*aP.w;if(aQ.y>3.5&&aQ.y<4.5)c.xyz*=.6;if(aQ.y>4.5&&aQ.y<5.5)c.xyz*=.4;if(aQ.y>8.5||aQ.y>5.5&&aQ.y<6.5)c.xyz*=.45;vQ=position.xy;vI=aQ;gl_Position=projectionMatrix*c;}`,
        fragmentShader:N3+/*glsl*/`varying vec2 vQ;varying vec4 vI;varying float vD;uniform float uTime,uBeat;uniform vec3 uSky,uSunC,uLeaf,uLeaf2;
        void main(){float r=length(vQ);if(r>1.)discard;float a=vI.x,k=vI.y;vec3 c=vec3(0.);float al=0.;float rim=1.-r;
          if(k<.5){ // an orb: a drop of clear deep light with a small burning heart. z = how close to its moment, w = its own seed
            float d=r*3.6,e=fwidth(d)*1.2+.015;
            if(d<1.+e){float f=sqrt(max(0.,1.-d*d));vec3 n=vec3(vQ*3.6,f);vec3 q=n*1.25+vec3(vI.w*7.3,-uTime*.55,uTime*.35);float w=n3(q+.7*n3(q*1.6+3.));float v=pow(1.-abs(w),6.);float fr=pow(1.-f,2.6);
              vec3 b=mix(vec3(.006,.035,.26),vec3(.025,.17,.72),smoothstep(-.5,.7,w)*.7+.3*f);
              b+=vec3(.20,.56,1.)*v*f*.40+vec3(.22,.60,1.)*fr*(.80+.4*vI.z)+vec3(.85,.96,1.)*pow(fr,3.5)*.95;
              b+=vec3(.75,.90,1.)*smoothstep(.72,1.,dot(n,normalize(vec3(-.42,.70,.58))))*.55;                          // sky in the glass
              al=smoothstep(1.+e,1.-e,d);c=b*al;al*=.88;}
            float h=d*d;c+=vec3(1.,1.,1.)*exp(-h*17.)*(1.7+.7*vI.z+.35*uBeat)+vec3(.24,.60,1.)*exp(-h*4.6)*(.52+.30*vI.z);   // the heart
            float o=max(d-1.,0.);c+=(vec3(.05,.28,1.)*.36/(1.+o*o*2.8+o*1.6)+vec3(.24,.60,1.)*.16*exp(-o*5.))*smoothstep(0.,.75,rim)*rim*(1.-al)*(.75+.45*vI.z);}
          else if(k<1.5){ // cloud kicked up by paws and landings
            float w=n3(vec3(vQ*1.9+vI.w*9.,uTime*.5+vI.w*5.));al=smoothstep(1.,.15,r+w*.42)*.22;c=(uSky*1.5+uSunC*(.16+.25*(vQ.y*.5+.5)))*al;}
          else if(k<3.5){c=vec3(.75,.92,1.)*pow(max(0.,1.-abs(vQ.x)),2.)*smoothstep(1.,.1,abs(vQ.y))*2.2;}                               // a spark
          else if(k<4.5){float R=vI.z,q=(r-R*.86)/(.030+.05*R);c=(vec3(.55,.84,1.)*exp(-q*q)*.9+vec3(.30,.62,1.)*exp(-r*r*(6.+16.*R))*.8+vec3(1.)*exp(-r*r*(40.+60.*R)))*(1.-R)*(1.-R)*rim;}  // a catch: a thin wave and a flash
          else if(k<5.5){float tw=1.+.25*sin(uTime*9.+vI.w*40.);vec2 q=abs(vQ);float ray=exp(-q.x*22.)*exp(-q.y*3.6)+exp(-q.y*22.)*exp(-q.x*3.6);c=(vec3(1.)*exp(-r*r*190.)*2.2+vec3(.35,.68,1.)*exp(-r*r*34.)*.75+vec3(.12,.40,1.)*.30*rim*rim*rim/(1.+r*r*18.)+vec3(.62,.86,1.)*ray*vI.z*.9)*rim*tw;}   // a small light, or an orb that is still a star
          else if(k>8.5){vec2 q=vec2(abs(vQ.x),vQ.y*vI.z);float g=0.;for(int i=0;i<2;i++){float y=q.y-.42+float(i)*.62+q.x*.80;g+=(smoothstep(.17,.11,abs(y))*smoothstep(.80,.74,q.x)+exp(-y*y*26.)*.35*smoothstep(1.,.5,q.x))*(i==0?1.:.55);}vec3 tn=vI.z>0.?vec3(.62,.88,1.):vec3(1.,.80,.42);c=(tn*(.75+.9*vI.w)+vec3(1.)*vI.w*.5)*g;al=g*.35;}   // leap, slam: which way to flick
          else if(k>7.5){al=smoothstep(1.,.8,r+.25*smoothstep(.3,0.,abs(vQ.x))*smoothstep(.4,1.,vQ.y));c=mix(uLeaf,uLeaf2,vI.z)*(uSky*2.6+uSunC*.75)*al;}   // a petal, a leaf, a blade of grass
          else if(k>6.5){float h=r*r;c=(vec3(1.)*exp(-h*26.)*1.25+vec3(.45,.78,1.)*exp(-h*9.)*.60+vec3(.06,.32,1.)*exp(-h*3.2)*.34)*smoothstep(0.,.5,rim);al=exp(-h*20.)*.5;}
          else{float q=(r-.93)/(.020+min(vI.z,1.)*.02);c=(vI.z>1.2?vec3(1.,.80,.42)*1.25:vec3(.58,.84,1.))*exp(-q*q)*smoothstep(1.,.985,r);}                                     // the ring that closes on an orb as its moment comes
          float fz=k>8.5?1.:k>7.5?smoothstep(2.6,6.,vD):smoothstep(.6,2.6,vD);gl_FragColor=vec4(c*a*fz,al*a*fz);}`});
      this.dots=new THREE.Mesh(g,m);this.dots.frustumCulled=false;this.dots.renderOrder=12;this.g.add(this.dots);this.n=0}
    { // the stroke: a brush of light that hangs where the rabbit poured itself through the air, and dissolves
      const g=new THREE.BufferGeometry();this.tp=new THREE.BufferAttribute(new Float32Array(TR*2*3),3);this.tq=new THREE.BufferAttribute(new Float32Array(TR*2*4),4);this.tp.setUsage(THREE.DynamicDrawUsage);this.tq.setUsage(THREE.DynamicDrawUsage);g.setAttribute('position',this.tp);g.setAttribute('aT',this.tq);const I=[];for(let i=0;i<TR-1;i++){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}g.setIndex(I);
      const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,vertexShader:`attribute vec4 aT;varying vec4 vT;varying float vD;void main(){vT=aT;vec4 c=viewMatrix*vec4(position,1.);vD=-c.z;gl_Position=projectionMatrix*c;}`,
        // x: across, y: metres along, z: strength, w: age 0..1
        fragmentShader:N3+/*glsl*/`varying vec4 vT;varying float vD;uniform float uTime;void main(){float x=vT.x,ax=abs(x),g=vT.w;
          float w1=n3(vec3(x*1.5,vT.y*.42-uTime*1.1,uTime*.7)),w2=n3(vec3(x*3.4+w1,vT.y*1.15-uTime*2.4,uTime*1.1+5.));
          float fr=.35+1.2*g;float body=smoothstep(1.,.0,ax+(w1*.42+w2*.20)*fr);float y=vT.y;
          float s1=exp(-pow((x-.34*sin(y*.55-uTime*2.0)*(.25+g)-w1*.25)*6.5,2.)),s2=exp(-pow((x+.42*sin(y*.38+1.7-uTime*1.4)*(.25+g)-w2*.22)*8.,2.)),s3=exp(-pow((x-.60*sin(y*.27+4.-uTime*.9)*(.25+g)+w1*.3)*10.,2.));
          float dis=smoothstep(g*1.3-.3,g*1.3+.15,.5+.5*w2+.2*(1.-ax));                                   // it breaks into wisps as it ages
          vec3 c=mix(vec3(.012,.08,.62),vec3(.05,.30,1.),body)*body*body*.62+vec3(.55,.83,1.)*(s1*.80+s2*.50+s3*.32)*body*(1.-.55*g)+vec3(1.)*s1*s1*(1.-g)*(1.-g)*.55;
          float a=vT.z*dis*(1.-g)*smoothstep(1.2,4.5,vD);gl_FragColor=vec4(c*a,body*a*.22);}`});
      this.trail=new THREE.Mesh(g,m);this.trail.frustumCulled=false;this.trail.renderOrder=10;this.g.add(this.trail)}
    this.pipes=[];
    // clear walls that catch the light only where they turn away, silk of light flowing back along them, a hoop on every beat
    this.pm=()=>new THREE.ShaderMaterial({uniforms:{...U,uS0:{value:0},uS1:{value:1},uIn:{value:0},uOp:{value:0},uRad:{value:1.15}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
      vertexShader:RAIL+/*glsl*/`attribute vec4 aC;varying vec4 vC;varying vec3 vP,vN;varying float vD;uniform float uS0,uS1,uRad;void main(){float s=position.x,an=position.y;float m=exp(-(s-uS0)/2.4)*.45-exp(-(uS1-s)/3.)*.8;float R=uRad*(1.+m)*(1.+.05*sin(an*3.+s*.34-uTime*5.));vec2 o=vec2(cos(an),sin(an));vec4 q=normalize(fx(tQuat,s));vP=place(s,aC.x+o.x*R,aC.y+o.y*R);vN=qr(q,vec3(o,0.));vC=vec4(an,s,aC.z,aC.w);vec4 c=viewMatrix*vec4(vP,1.);vD=-c.z;gl_Position=projectionMatrix*c;}`,
      fragmentShader:N3+/*glsl*/`varying vec4 vC;varying vec3 vP,vN;varying float vD;uniform float uTime,uBeat,uS0,uS1,uSr,uIn,uOp,uNight;uniform vec3 uRab,uSunC;void main(){vec3 V=normalize(cameraPosition-vP);float nv=abs(dot(normalize(vN),V)),fr=pow(1.-nv,2.2);vec2 o=vec2(cos(vC.x),sin(vC.x));float s=vC.y;
        float w=n3(vec3(o*1.7,s*.045+uTime*.9)),w2=n3(vec3(o*3.6+w,s*.11+uTime*2.2));float silk=pow(1.-abs(w),7.)+.6*pow(1.-abs(w2),10.);
        float bt=abs(fract(vC.z+.5)-.5);float b4=abs(fract(vC.z*4.+.5)-.5)*.25;float hoop=max(exp(-pow(bt*vC.w/.34,2.)),exp(-pow(b4*vC.w/.16,2.))*.30),glow=exp(-bt*vC.w/2.2);
        float far=exp(-vD*.017);
        vec3 c=vec3(.012,.085,.52)*(.10+.42*fr)+vec3(.12,.44,1.)*silk*(.07+.36*fr)*(.18+.82*far)+vec3(.45,.78,1.)*pow(fr,4.)*.30*(.12+.88*far)+(vec3(.80,.94,1.)*hoop*(.65+.5*uBeat)+vec3(.05,.28,1.)*glow*.30)*(.55+.45*fr)*(.25+.75*far);
        vec3 L=uRab-vP;c+=vec3(.12,.46,1.)*(.30+1.3*silk)*uIn*.75/(1.+dot(L,L)*.10);
        float e=smoothstep(0.,1.5,s-uS0)*smoothstep(0.,1.5,uS1-s)*smoothstep(uSr-1.5,uSr+1.2,s);c+=vec3(.62,.86,1.)*(exp(-abs(s-uS0-1.5)*1.4)+exp(-abs(uS1-1.5-s)*1.4))*mix(.75,.42,uIn);
        float nr=smoothstep(1.2,8.,vD),fa=exp(-max(vD-60.,0.)*.0045);float a=e*mix(.30,1.,nr)*fa*uOp;float dy=1.-uNight;   /* by day light has to be deeper than the sky to be seen: the walls take on a clear blue */
        float ob=(.17+.66*fr+.30*silk*(.3+.7*far))*mix(1.,.62,uIn);c=mix(c,c*.62+vec3(.010,.105,.46)*ob,dy);gl_FragColor=vec4(c*a*mix(1.,.72,uIn),a*mix((.04+.30*fr)*mix(1.,.55,uIn),min(ob*.95,.85),dy));}`});
    { // waves that ask for a leap, the place where a slam belongs, and cracks where the record shows through the grass
      const NX=72,NV=8,g=new THREE.InstancedBufferGeometry(),P=[],I=[];for(let j=0;j<=NV;j++)for(let i=0;i<=NX;i++)P.push(i/NX*2-1,j/NV,0);for(let j=0;j<NV;j++)for(let i=0;i<NX;i++){const a=j*(NX+1)+i,b=a+NX+1;I.push(a,a+1,b,b,a+1,b+1)}g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setIndex(I);g.instanceCount=0;this.gu={uG:{value:Array.from({length:8},()=>new THREE.Vector4())},uH:{value:Array.from({length:8},()=>new THREE.Vector4())}};
      const m=new THREE.ShaderMaterial({uniforms:{...U,...this.gu},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
        vertexShader:NOISE+RAIL+/*glsl*/`uniform vec4 uG[8],uH[8];varying vec4 vA,vB;varying vec2 vX;varying float vD;void main(){vec4 a=uG[gl_InstanceID],b=uH[gl_InstanceID];vA=a;vB=b;float x=position.x*11.,v=position.y,s=a.x,h=0.;
          if(a.y<1.5){float H=(a.y<.5?2.5:2.1)*(1.+.16*sin(x*.9+uTime*4.)+.08*sin(x*2.1-uTime*6.))*smoothstep(1.,.72,abs(position.x));s-=v*v*1.1*(a.y<.5?1.:-1.)/uK;h=v*H*b.x;vX=vec2(x,v);}else{float L=3.4;x=b.z<20.?b.y+position.x*(b.z*.5+1.4):x*1.35;float o=(v-.5)*2.;s+=o*L/uK;vX=vec2(x,o*L);h=.10;}
          vec4 sh=fx(tShape,s),k=fx(tKick,s),bi=fx(tBio,s);h+=land(sh,k,bi,s,x);vec3 p=place(s,x,h);vec4 c=viewMatrix*vec4(p,1.);vD=-c.z;if(a.y>1.5)c.xyz*=.992;gl_Position=projectionMatrix*c;}`,
        fragmentShader:NOISE+/*glsl*/`varying vec4 vA,vB;varying vec2 vX;varying float vD;uniform float uTime,uBeat,uNight;void main(){vec3 c=vec3(0.);float al=0.,x=vX.x,near=vB.x;
          if(vA.y<1.5){float up=vA.y<.5?1.:-1.;vec3 tn=up>0.?vec3(.34,.68,1.):vec3(1.,.66,.24),hot=up>0.?vec3(.85,.96,1.):vec3(1.,.92,.70);float v=clamp(vX.y,0.,1.),ed=smoothstep(11.,8.,abs(x));
            float cx=abs(fract(x/2.75+.5)-.5)*2.;float ch=fract(v*1.35+cx*.42*up-uTime*1.5*up);ch=smoothstep(.34,.10,abs(ch-.5));
            float fl=.75+.25*n2(vec2(x*1.3,uTime*3.+v*2.));float veil=pow(1.-v,1.5);vec3 dp=up>0.?vec3(.010,.10,.55):vec3(.50,.17,.01);float cr=exp(-(1.-v)*9.);c=mix(dp,tn,.25+.5*v)*(.30+.55*veil)*fl+mix(tn,hot,.5)*ch*(1.-v*.6)*.95+hot*(exp(-v*16.)*1.1+cr*.85);al=(.42+.40*veil+ch*.25)*mix(1.,.62,uNight)*smoothstep(1.,.93,v);al=min(al,.88);c*=smoothstep(1.,.95,v);c*=ed*(.8+.6*near);al*=ed;}
          else{float y=vX.y,j=(n2(vec2(x*.85,vA.x))-.5)*1.5+(n2(vec2(x*3.1,vA.x+9.))-.5)*.75,w=.75+.45*n2(vec2(x*1.7,vA.x+4.));w*=vB.z<20.?smoothstep(vB.z*.5+.5,vB.z*.5-.5,abs(x-vB.y)):smoothstep(14.5,11.,abs(x));float d=abs(y-j)-w;float in1=smoothstep(.05,-.05,d);float fk=.75+.25*step(.35,n2(vec2(x*2.+floor(uTime*18.)*3.7,1.)));
            float gr=pow(.5+.5*sin((y+x*.12)*26.),6.);c=vec3(.003,.003,.006)*in1+vec3(.16,.30,.70)*gr*in1*.20+(vec3(1.,.96,.98)*exp(-abs(d)*9.)*2.1+vec3(.72,.40,1.)*exp(-max(d,0.)*1.9)*.85*step(0.,d))*fk*smoothstep(0.,.2,w);al=max(in1,exp(-max(d,0.)*5.)*.30)*smoothstep(0.,.2,w);}
          float a=vA.w*smoothstep(1.,3.5,vD);gl_FragColor=vec4(c*a,al*a);}`});
      this.gates=new THREE.Mesh(g,m);this.gates.frustumCulled=false;this.gates.renderOrder=7;this.g.add(this.gates)}
    this.sparks=[];this.bursts=[];this.dusts=[];this.leaves=[]}
  // the pipes of a course: each a real tube along the rail, its rows spaced in song time
  setPipes(P,course,base,song){for(const p of this.pipes){this.g.remove(p.m);p.m.geometry.dispose();p.m.material.dispose()}this.pipes=P.map(p=>{const n=Math.ceil((p.t1-p.t0)*46),W=NS+1,A=new Float32Array((n+1)*W*3),C=new Float32Array((n+1)*W*4),I=[];let k=0;for(let i=0;i<=n;i++){const t=lerp(p.t0,p.t1,i/n),s=course.s(t),o=p.off(t),h=base(t)+o[1],b=(t-song.t0)/song.beat;const mb=course.v(t)*song.beat;for(let j=0;j<W;j++,k++){A.set([s,j/NS*Math.PI*2,0],k*3);C.set([o[0],h,b,mb],k*4)}}
      for(let i=0;i<n;i++)for(let j=0;j<NS;j++){const a=i*W+j,b=a+W;I.push(a,b,a+1,b,b+1,a+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(A,3));g.setAttribute('aC',new THREE.BufferAttribute(C,4));g.setIndex(I);const mt=this.pm();mt.uniforms.uS0.value=course.s(p.t0);mt.uniforms.uS1.value=course.s(p.t1);const m=new THREE.Mesh(g,mt);m.frustumCulled=false;m.renderOrder=9;m.visible=false;this.g.add(m);return{p,m,u:mt.uniforms}})}
  showPipes(t,inside,dt){for(const q of this.pipes){const w=q.p.t0-t,on=w<3.4&&t<q.p.t1+.3;q.m.visible=on;if(!on)continue;const i=inside===q.p.n&&inside.on?1:0,lost=w<-.1&&!i;q.u.uIn.value+=(i-q.u.uIn.value)*Math.min(1,dt*10);const to=smooth(3.4,2.7,w)*smooth(.3,.05,t-q.p.t1)*(lost?.35:1);q.u.uOp.value+=(to-q.u.uOp.value)*Math.min(1,dt*12)}}
  showGates(ch,t,course){let k=0;const put=(s,ty,a,x=0,w=99,o=1)=>{if(k<8){this.gu.uG.value[k].set(s,ty,0,a);this.gu.uH.value[k].set(o,x,w,0);k++}};for(const q of ch.cues){const w=q.t-t;if(w>3.2)break;if(w<-.35)continue;put(course.s(q.t)+(q.k==='up'?-.5:1.5),q.k==='up'?0:1,smooth(3.2,2.5,w)*(q.st===1?smooth(-.3,0,w):q.st===-1?.25:1),0,99,.55+.45*smooth(1.6,0,w))}
    for(const x of ch.cuts){const w=x.t-t;if(w>3.2)break;if(w<-.35)continue;put(course.s(x.t),2,smooth(3.2,2.6,w),x.x,x.w)}this.gates.geometry.instanceCount=k;this.gates.visible=k>0}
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
  // pts: [{p:Vector3, a:strength, w:half width, l:metres along, g:age 0..1}] newest first
  setTrail(pts,cam){const n=Math.min(TR,pts.length);this.trail.visible=n>3;if(n<4)return;const P=this.tp.array,Q=this.tq.array,d=new THREE.Vector3(),v=new THREE.Vector3(),old=new THREE.Vector3();for(let i=0;i<TR;i++){const q=pts[Math.min(i,n-1)],r=pts[Math.min(i+1,n-1)],o=pts[Math.max(0,Math.min(i,n-1)-1)];d.copy(r.p).sub(o.p);v.copy(q.p).sub(cam.position);d.cross(v);if(d.lengthSq()<1e-8)d.copy(old);else d.normalize();if(i&&d.dot(old)<0&&d.dot(old)>-.5)d.negate();old.copy(d);const w=q.w;for(const s of[0,1]){const k=(i*2+s)*3,j=(i*2+s)*4,e=s?1:-1;P[k]=q.p.x+d.x*w*e;P[k+1]=q.p.y+d.y*w*e;P[k+2]=q.p.z+d.z*w*e;Q[j]=e;Q[j+1]=q.l;Q[j+2]=i>=n-1?0:q.a;Q[j+3]=q.g}}this.tp.needsUpdate=this.tq.needsUpdate=true}
}
const lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
