// Before the run: a dim room, a floating record, an ordinary rabbit loping on it as on a treadmill.
import*as THREE from'three';
import{NOISE}from'./world.js';
import{N3}from'./rabbit.js';
export class Room{
  constructor(){const s=this.scene=new THREE.Scene();const u=this.u={uTime:{value:0},uSpin:{value:0},uGo:{value:0},uLamp:{value:new THREE.Vector3(2.5,13,3.5)},uBeat:{value:0}};
    const VS=`varying vec3 vW,vN;varying vec2 vUv;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
    // floor and far wall in one shader: old boards, one warm pool of light that dies into black
    const wood=/*glsl*/`float grain(vec2 p){float r=n2(p*vec2(.35,9.))*.6+n2(p*vec2(1.1,34.))*.3+n2(p*vec2(3.,90.))*.1;return r;}
      vec3 boards(vec2 p){float w=1.35;float id=floor(p.y/w),f=fract(p.y/w);float l=9.+3.*h11(id+3.),o=h11(id)*l;float jx=(p.x+o)/l,jd=floor(jx);float r=h11(id*7.+jd*3.1);float g=grain(vec2(p.x+r*40.,p.y+r*17.)*.8);vec3 c=mix(vec3(.085,.036,.014),vec3(.30,.145,.060),g*.75+r*.3);float gap=smoothstep(.0,.022,f)*smoothstep(1.,.978,f)*smoothstep(0.,.004,fract(jx));return c*(.25+.75*gap);}`;
    const fl=new THREE.Mesh(new THREE.PlaneGeometry(120,120),new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:NOISE+wood+/*glsl*/`uniform vec3 uLamp;uniform float uGo;varying vec3 vW,vN;void main(){vec3 c=boards(vW.xz);vec3 L=uLamp-vW;float d2=dot(L,L);vec3 l=normalize(L),V=normalize(cameraPosition-vW);float cone=smoothstep(.70,.985,l.y);vec3 k=vec3(1.,.66,.36)*cone*190./d2;
      float g=grain(vW.xz*.8);vec3 n=normalize(vec3((g-.5)*.10,1.,(g-.5)*.16));float sp=pow(max(dot(n,normalize(l+V)),0.),70.)*1.1;
      // the record's shadow on the boards
      vec2 q=(vW.xz-vec2(-.35,-.5))/vec2(6.1,5.7);float sh=smoothstep(.72,1.12,length(q));vec3 o=c*(k*1.9*mix(.10,1.,sh)+vec3(.010,.014,.03))+k*sp*.25*sh;gl_FragColor=vec4(o*(1.-uGo),1.);}`}));fl.rotation.x=-Math.PI/2;fl.position.y=-4.2;s.add(fl);
    const wall=new THREE.Mesh(new THREE.PlaneGeometry(160,60),new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:NOISE+wood+`uniform float uGo;varying vec3 vW,vN;void main(){vec3 c=boards(vW.yx*.7+20.);float d=length(vec2(vW.x*.045,(vW.y+3.)*.075));gl_FragColor=vec4(c*vec3(1.,.62,.36)*.55*exp(-d*d*2.2)*(1.-uGo),1.);}`}));wall.position.set(0,20,-30);s.add(wall);
    // the record
    const rec=this.rec=new THREE.Group();s.add(rec);const R=this.R=6.2;
    const top=new THREE.Mesh(new THREE.CircleGeometry(R,160),new THREE.ShaderMaterial({uniforms:u,vertexShader:VS.replace('varying vec2 vUv;','varying vec2 vUv;varying vec3 vL;').replace('vUv=uv;','vUv=uv;vL=position;'),fragmentShader:NOISE+/*glsl*/`uniform vec3 uLamp;uniform float uSpin,uTime,uGo,uBeat;varying vec3 vW,vN,vL;
      void main(){vec2 p=vL.xy/${R.toFixed(1)};float r=length(p),a=atan(p.y,p.x);vec3 N=normalize(vN),L=normalize(uLamp-vW),V=normalize(cameraPosition-vW),H=normalize(L+V);vec3 rad=normalize(vW-(vW-N*0.)*0.);
        // grooves: light stretches across them into two bright wedges
        vec3 c0=vec3(0.);vec2 td=vec2(-p.y,p.x)/max(r,1e-4);vec3 X=normalize(dFdx(vW)),Y;vec3 T=normalize(vT3(td));
        float th=dot(T,H),s1=pow(sqrt(max(0.,1.-th*th)),260.),s2=pow(sqrt(max(0.,1.-th*th)),40.);float w=.010*sin(a*2.+uSpin)+.006*sin(a*3.-uSpin*1.3);float rr=r+w*.4;float g=n2(vec2(rr*95.,3.)),fine=.5+.5*sin(rr*900.);float aa=clamp(1.-fwidth(rr)*300.,0.,1.);
        float band=1.;for(int i=0;i<5;i++){float q=.43+float(i)*.115;band*=1.-.75*smoothstep(.0045,.0015,abs(rr-q));}
        float nl=max(dot(N,L),0.);vec3 lamp=vec3(1.,.70,.42);vec3 c=vec3(.010,.009,.012)+lamp*nl*(s1*.95*(.55+.6*g)+s2*.13*(.6+.5*mix(.5,fine,aa)))*band+lamp*.012*g;
        c+=vec3(.10,.16,.34)*pow(1.-max(dot(N,V),0.),4.)*.7;
        float la=a+uSpin;vec2 lp=vec2(cos(la),sin(la))*r;float lab=smoothstep(.337,.333,r);float gr=n2(lp*60.)*.06;vec3 lc=mix(vec3(.80,.70,.56),vec3(.70,.58,.44),smoothstep(.1,.33,r))*(1.-gr);float ln=smoothstep(.0025,.0012,abs(r-.30))+smoothstep(.0025,.0012,abs(r-.12));lc=mix(lc,vec3(.16,.09,.05),min(ln,1.)*.7);
        // a tiny rabbit printed on the label
        vec2 q=(lp-vec2(0.,.205))*13.;float rb=min(length((q-vec2(.05,-.1))/vec2(.95,.55)),min(length((q-vec2(-.72,.32))/vec2(.40,.34)),min(length((mat2(.94,-.34,.34,.94)*(q-vec2(-.52,.98)))/vec2(.13,.55)),length((mat2(.80,-.6,.6,.80)*(q-vec2(-.25,.90)))/vec2(.13,.52)))));lc=mix(lc,vec3(.16,.09,.05),smoothstep(1.06,.98,rb)*.85);
        c=mix(c,lc*(lamp*nl*.85+.02),lab);c=mix(c,vec3(.55,.45,.36)*nl,smoothstep(.024,.021,r));c*=1.-smoothstep(.015,.012,r)*.95;
        c=mix(c,vec3(.55,.80,1.)*(1.2+3.*smoothstep(.2,1.,uGo))*(.35+.65*exp(-r*2.)),smoothstep(0.,1.,uGo*1.4-r*.4));
        gl_FragColor=vec4(c,1.);}`.replace('void main(){','uniform mat3 uM;vec3 vT3(vec2 t){return uM*vec3(t,0.);}\nvoid main(){').replace('vec3 X=normalize(dFdx(vW)),Y;','').replace('vec3 rad=normalize(vW-(vW-N*0.)*0.);','')}));
    top.material.uniforms={...u,uM:this.uM={value:new THREE.Matrix3()}};top.rotation.x=-Math.PI/2;rec.add(top);this.top=top;
    const rim=new THREE.Mesh(new THREE.CylinderGeometry(R,R*.997,.075,160,1,true),new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:`uniform vec3 uLamp;uniform float uGo;varying vec3 vW,vN;void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW),L=normalize(uLamp-vW);float s=pow(max(dot(N,normalize(V+L)),0.),18.);gl_FragColor=vec4(vec3(.014,.012,.014)+vec3(1.,.72,.45)*s*.9+vec3(.5,.8,1.)*uGo*2.,1.);}`}));rim.position.y=-.038;rec.add(rim);
    // dust in the lamplight
    const N=260,g=new THREE.BufferGeometry(),P=new Float32Array(N*3),A=new Float32Array(N);for(let i=0;i<N;i++){P.set([(Math.random()-.5)*20,Math.random()*12-4,(Math.random()-.5)*16],i*3);A[i]=Math.random()}g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('aR',new THREE.BufferAttribute(A,1));u.uPx={value:2};
    const d=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`attribute float aR;uniform float uTime,uPx;uniform vec3 uLamp;varying float vA;void main(){vec3 p=position;p.x+=sin(uTime*.15+aR*40.)*1.2;p.y+=sin(uTime*.11+aR*70.)*.9;p.z+=cos(uTime*.13+aR*20.)*1.;vec4 c=viewMatrix*vec4(p,1.);vec3 l=normalize(uLamp-p);vA=smoothstep(.80,.97,l.y)*(.3+.7*aR)*(.6+.4*sin(uTime*(.5+aR)+aR*90.));gl_Position=projectionMatrix*c;gl_PointSize=uPx*(1.2+aR*2.2)*14./-c.z;}`,fragmentShader:`varying float vA;uniform float uGo;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.78,.5)*pow(max(0.,1.-r),2.)*vA*.8*(1.-uGo),1.);}`}));d.frustumCulled=false;d.renderOrder=6;s.add(d);
    this.off=new THREE.Vector3()}
  // go: 0 in the room … 1 through the record
  update(t,dt,go,cam,asp){const u=this.u;u.uTime.value=t;u.uSpin.value-=dt*(3.49*.62+go*14);u.uGo.value=Math.min(1,Math.max(0,go*1.5-.35));const bob=Math.sin(t*.9)*.12;this.rec.position.set(0,bob,0);this.rec.rotation.set(.10+Math.sin(t*.55)*.012,0,-.055+Math.sin(t*.43)*.014);this.rec.updateMatrixWorld(true);this.uM.value.setFromMatrix4(this.top.matrixWorld);
    const e=go*go*(3-2*go),nar=asp<.8?1.75:asp<1.2?1.25:1;cam.fov=nar>1?46:36;const p0=new THREE.Vector3(1.2+Math.sin(t*.16)*.5,5.6*Math.pow(nar,.8),16.4*nar),p1=new THREE.Vector3(.0,1.2,1.0);cam.position.lerpVectors(p0,p1,e*e);cam.up.set(0,1,0);const look=new THREE.Vector3(asp<.8?0:.0,asp<.8?.4:.15,0).lerp(new THREE.Vector3(-.6,-.4,-2.),e);cam.lookAt(look);cam.near=.1;cam.far=300;cam.updateProjectionMatrix();cam.updateMatrixWorld();
    // where the rabbit runs: the front of the disc, against its turning
    const m=this.rec.matrixWorld,L=new THREE.Vector3(.35,0,3.75);const P=L.clone().applyMatrix4(m),ex=new THREE.Vector3().setFromMatrixColumn(m,0),ey=new THREE.Vector3().setFromMatrixColumn(m,1),ez=new THREE.Vector3().setFromMatrixColumn(m,2);const T=ex.clone().multiplyScalar(-1),R=ez.clone().multiplyScalar(-1);return{P,R:R.toArray(),U:ey.toArray(),T:T.toArray()}}
}
