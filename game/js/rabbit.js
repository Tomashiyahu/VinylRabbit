// The rabbit: a body of light on the original rig, with ears that swing on real springs.
import*as THREE from'three';
import{GLTFLoader}from'../lib/GLTFLoader.js';
import{U,NOISE,loadImage,tex}from'./world.js';
import{clamp,lerp,smooth}from'./song.js';
export const SCALE=7.4,FOOT=.149;
// where in the stride the paws are down and how high the body swells between
const FLIGHTS=[[.11,.5,.26],[.69,.9,.08]];
const hopAt=ph=>{let y=0;for(const[a,b,h]of FLIGHTS)if(ph>a&&ph<b){const s=Math.sin(Math.PI*(ph-a)/(b-a));y+=h*s*s}return y};
export const N3=/*glsl*/`
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx)*2.-1.;}
float n3(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return clamp(1.35*mix(mix(mix(dot(h33(i),f),dot(h33(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(h33(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(h33(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),mix(mix(dot(h33(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(h33(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(h33(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(h33(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z),-1.,1.);}
`;
const VS=/*glsl*/`#include <skinning_pars_vertex>
uniform vec3 uPath[14];uniform vec3 uUp,uB0,uB1;uniform float uLiq,uTime,uGirth;varying vec3 vN,vP,vG;varying vec2 vUv;varying float vM,vA;
#ifdef SHELL
uniform float uFurL,uShells;uniform vec3 uComb;varying float vS;
#endif
vec3 pt(int i){return uPath[clamp(i,0,13)];}
vec3 along(float u){float f=clamp(u,0.,.9999)*13.;int i=int(f);float t=f-float(i);vec3 a=pt(i-1),b=pt(i),c=pt(i+1),d=pt(i+2);return .5*((2.*b)+(c-a)*t+(2.*a-5.*b+4.*c-d)*t*t+(3.*b-a-3.*c+d)*t*t*t);}
void main(){vUv=uv;vG=position;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
vec3 transformed=position;
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.);vec3 n=normalize(mat3(modelMatrix)*objectNormal);
// liquid: every point of the body finds its place on a stream that runs along the path just travelled
float a=clamp((position.x-uB0.x)/(uB1.x-uB0.x),0.,1.);vA=a;float m=smoothstep(0.,1.,clamp(uLiq*1.7-.7*a,0.,1.));vM=m;
if(m>0.){vec2 q=vec2(position.z,position.y-mix(uB0.y,uB1.y,.42));float r0=length(q);q=normalize(q+vec2(1e-5,1e-5));
 float u=a*a*.35+a*.65;vec3 c=along(u),T=normalize(along(u-.05)-along(u+.05)+1e-5),B=normalize(cross(T,uUp)),N=cross(B,T);
 float pf=sqrt(clamp(u/.13,0.,1.))*pow(1.-u,.72);float wv=1.+.10*sin(u*11.-uTime*22.)*(1.-u)+.06*sin(u*23.+q.x*2.-uTime*30.)+.05*sin(atan(q.y,q.x)*3.+uTime*9.+u*9.);
 float R=uGirth*(pf*wv+.035)*(.82+.18*clamp(r0/.06,0.,1.6));vec3 o=B*q.x+N*q.y;w.xyz=mix(w.xyz,c+o*R,m);n=normalize(mix(n,o+T*.35*(1.-u*2.),m));}
#ifdef SHELL
vS=(float(gl_InstanceID)+1.)/uShells;{vec3 g=uComb-n*dot(uComb,n);w.xyz+=(n+g*vS*.75)*uFurL*vS*FURK(position);}
#endif
vP=w.xyz;vN=n;gl_Position=projectionMatrix*viewMatrix*w;}`;
// where the coat is long (cheeks, chest, rump) and where it is velvet (ears, nose, paws)
const FURK=`float FURK(vec3 p){float ear=smoothstep(.045,.075,p.y),paw=smoothstep(-.105,-.135,p.y),nose=smoothstep(-.095,-.128,p.x)*smoothstep(-.02,.005,p.y)*(1.-ear);float chest=smoothstep(.05,.0,length((p-vec3(-.055,-.025,0.))*vec3(1.,1.,.8))),tail=smoothstep(.055,.02,length(p-vec3(.108,-.03,0.)));return mix(1.,.30,ear)*mix(1.,.55,paw)*mix(1.,.18,nose)*(1.+.55*chest+.9*tail);}`;
// the light takes the body from the paws up
const LIT=`float litAt(){return smoothstep(0.,.42,uLight*1.75-.16-clamp((vG.y-uB0.y)/(uB1.y-uB0.y),0.,1.)*1.05+.16*n3(vG*9.+uTime*.4));}`;
const ROOMC=/*glsl*/`uniform vec3 uLamp,uCool;uniform float uLampI,uCoolI;
vec3 coat(vec3 t){float l=dot(t,vec3(.3,.59,.11)),pk=smoothstep(.07,.20,t.r-t.g);vec3 w=vec3(1.,.985,.955)*mix(l,smoothstep(.05,.56,l)*.94,.90);return pow(mix(w,t,pk),vec3(1.6));}   // white, but for the pink of the ears and the dark of the eyes
vec3 roomLit(vec3 tx,vec3 n,vec3 V,float ao){float d=clamp(dot(n,normalize(uLamp))*.62+.38,0.,1.),k=clamp(dot(n,normalize(uCool))*.60+.40,0.,1.),rim=1.-abs(dot(n,V));
  vec3 f=tx*ao*(vec3(1.,.84,.67)*d*d*1.36*uLampI+vec3(.060,.055,.070)*(1.15-.5*d)+vec3(.30,.60,1.15)*k*k*uCoolI);
  return f+(vec3(1.,.80,.58)*smoothstep(-.2,.7,dot(n,normalize(uLamp)))*uLampI*.20+vec3(.32,.62,1.1)*smoothstep(-.35,.6,dot(n,normalize(uCool)))*uCoolI*.42)*pow(rim,3.);}`;
const _q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_q3=new THREE.Quaternion(),_v=new THREE.Vector3(),_a=new THREE.Quaternion(),_b=new THREE.Quaternion();
export class Rabbit{
  async load(base){
    const r=await(await fetch(base+'rabbit.json')).json();
    const pad=(u,v)=>{const n=(4-u.length%4)%4;if(!n)return u;const o=new Uint8Array(u.length+n).fill(v);o.set(u);return o};
    const js=pad(new TextEncoder().encode(JSON.stringify(r.gltf)),0x20),s=atob(r.bin);let bin=new Uint8Array(s.length);for(let i=0;i<s.length;i++)bin[i]=s.charCodeAt(i);bin=pad(bin,0);
    const buf=new ArrayBuffer(28+js.length+bin.length),dv=new DataView(buf),u8=new Uint8Array(buf);dv.setUint32(0,0x46546C67,true);dv.setUint32(4,2,true);dv.setUint32(8,buf.byteLength,true);dv.setUint32(12,js.length,true);dv.setUint32(16,0x4E4F534A,true);u8.set(js,20);const o=20+js.length;dv.setUint32(o,bin.length,true);dv.setUint32(o+4,0x004E4942,true);u8.set(bin,o+8);
    const gltf=await new Promise((res,rej)=>new GLTFLoader().parse(buf,'',res,rej));this.gltf=gltf;
    const fur=tex(await loadImage(base+'fur.jpg'),{an:4});
    this.root=new THREE.Group();this.root.matrixAutoUpdate=false;this.root.add(gltf.scene);let mesh;gltf.scene.traverse(q=>{if(q.isSkinnedMesh)mesh=q});this.mesh=mesh;mesh.frustumCulled=false;mesh.geometry.computeBoundingBox();const bb=mesh.geometry.boundingBox;
    this.u={uPath:{value:[...Array(14)].map(()=>new THREE.Vector3())},uUp:{value:new THREE.Vector3(0,1,0)},uLiq:{value:0},uGirth:{value:.8},tFur:{value:fur},uTime:U.uTime,uLight:{value:1},uGain:{value:1},uB0:{value:bb.min.clone()},uB1:{value:bb.max.clone()},uFlow:U.uFlow,uBeat:U.uBeat,uSun:U.uSun,uNight:U.uNight,uLamp:{value:new THREE.Vector3(.35,.9,.3).normalize()},uLampI:{value:1},uCool:{value:new THREE.Vector3(0,.5,-1)},uCoolI:{value:0},uFurL:{value:.066},uShells:{value:12},uComb:{value:new THREE.Vector3(0,-.5,1)},uBase:{value:new THREE.Vector4(0,1,0,0)}};
    const SK={skinning:true};
    mesh.material=new THREE.ShaderMaterial({uniforms:this.u,vertexShader:VS,fragmentShader:N3+ROOMC+/*glsl*/`uniform sampler2D tFur;uniform float uTime,uLight,uGain,uFlow,uBeat,uNight;uniform vec3 uSun,uUp,uB0,uB1;varying vec3 vN,vP,vG;varying vec2 vUv;varying float vM,vA;
`+LIT+/*glsl*/`
      void main(){vec3 n=normalize(vN),V=normalize(cameraPosition-vP);float fc=abs(dot(n,V)),core=pow(fc,1.6),rim=1.-fc;vec3 tx=pow(texture2D(tFur,vUv).rgb,vec3(1.6));float L=dot(texture2D(tFur,vUv).rgb,vec3(.3,.59,.11));
        // a body of light: silver where the record touches it, clear azure in its own shade, the strokes of the real fur and the dark of the eyes still there.
        // Only the side that faces the light has a bright edge: an even outline all around is what makes a thing look like glass
        float fur=smoothstep(.42,.95,L),ink=smoothstep(.34,.13,L)*(1.-vM);
        float up=dot(n,uUp)*.5+.5,sl=clamp(dot(n,normalize(uSun+uUp*.55))*.62+.38,0.,1.),form=up*.58+sl*.42;
        vec3 q=vG*vec3(8.,10.,10.)+vec3(uTime*2.2,-uTime*.6,0.);float w0=n3(q),vein=pow(1.-abs(w0),8.);
        vec3 c=mix(vec3(.010,.050,.36),vec3(.060,.255,.86),smoothstep(.12,.62,form));c=mix(c,vec3(.66,.84,1.),smoothstep(.52,1.02,form+.12*fur)*(.30+.70*fur));c*=.48+.58*fur;{vec3 dy=mix(vec3(.105,.205,.50),vec3(.46,.66,.98),smoothstep(.10,.60,form));dy=mix(dy,vec3(1.,1.,1.02),smoothstep(.42,.95,form+.12*fur)*(.45+.55*fur));dy*=.62+.44*fur;c=mix(dy,c,uNight);}
        c+=vec3(.12,.42,1.)*pow(fc,2.2)*(.10+.12*uBeat+.08*w0)+vec3(.40,.76,1.)*vein*(.10+.14*uFlow)*(.4+.6*fc);
        c+=vec3(.92,.98,1.)*pow(rim,3.2)*smoothstep(.40,.95,sl)*1.25+vec3(.07,.34,1.)*pow(rim,1.8)*.34;
        c=c*(1.-ink*.90)+vec3(.012,.035,.12)*ink;float al=1.;
        // poured into the air it is a stream of pure light: burning at the heart, thinning to blue, and gone at the edges
        if(vM>.01){vec3 k=vec3(vA*7.+uTime*5.,vN.x*1.3,vN.y*1.3+vN.z);float w1=n3(k),w2=n3(k*2.3+7.),hd=clamp(1.-vA,0.,1.);float silk=pow(1.-abs(w1),5.)*.7+pow(1.-abs(w2),7.)*.5;
          vec3 lq=mix(vec3(.02,.13,.80),vec3(.10,.42,1.),fc)*(.45+.65*fc)+vec3(.55,.83,1.)*silk*fc*(.30+.35*hd)+vec3(1.)*pow(fc,2.6)*(.12+1.05*hd*hd)+vec3(.30,.66,1.)*pow(hd,9.)*.9;float la=smoothstep(.03,.50,fc)*(1.-.72*min(vA*vA,1.));float km=smoothstep(.05,.8,vM);c=mix(c,lq*la,km);al=mix(1.,la*.26,km);}
        c*=mix(uGain*(.96+.16*uFlow),.92+.22*(uGain-1.),vM);
        // the ordinary rabbit in the lamplit room
        if(uLight<.999){float li=litAt(),e=li*(1.-li)*4.;vec3 t0=texture2D(tFur,vUv).rgb;float ey=smoothstep(.36,.20,dot(t0,vec3(.3,.59,.11)));vec3 f=roomLit(mix(coat(t0),t0*t0,ey),n,V,.80);{vec3 hh=normalize(normalize(uCool)+V);f+=ey*(vec3(.55,.80,1.)*pow(max(dot(n,hh),0.),60.)*uCoolI*2.2+vec3(1.,.8,.6)*pow(max(dot(n,normalize(normalize(uLamp)+V)),0.),90.)*uLampI*1.4);}c=mix(f,c,li)+vec3(.45,.78,1.)*e*1.3;}
        gl_FragColor=vec4(c,al);}`,transparent:true,depthWrite:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});mesh.renderOrder=9.5;
    {const sg=new THREE.InstancedBufferGeometry();for(const k in mesh.geometry.attributes)sg.setAttribute(k,mesh.geometry.attributes[k]);sg.setIndex(mesh.geometry.index);sg.instanceCount=12;
      const fm=new THREE.ShaderMaterial({uniforms:this.u,defines:{SHELL:1},vertexShader:VS.replace('vec3 pt(int i)',FURK+'\nvec3 pt(int i)'),fragmentShader:N3+ROOMC+/*glsl*/`uniform sampler2D tFur;uniform float uTime,uLight;uniform vec3 uB0,uB1;varying vec3 vN,vP,vG;varying vec2 vUv;varying float vM,vA,vS;`+LIT+/*glsl*/`
        void main(){float li=litAt();if(li>.96)discard;vec3 n=normalize(vN),V=normalize(cameraPosition-vP);
          // hairs: one to a cell of space, thinner toward the tip, a few longer than the rest
          float ln=n3(vG*62.)*.5+.5;vec3 q=vG*330.+n3(vG*46.)*1.4;vec3 id=floor(q),f=fract(q)-.5;vec3 r=h33(id+3.7)*.5+.5;vec3 o=(r-.5)*.5;float d=length(f-o),hgt=.45+.55*r.x;float t=vS/(hgt*(.72+.5*ln));if(t>1.)discard;
          float w=mix(.60,.10,t),aa=fwidth(q.x)+fwidth(q.y)+fwidth(q.z);float hair=smoothstep(w+aa*.35,w-aa*.35-.06,d);float soft=smoothstep(.5,2.2,aa);hair=mix(hair,(1.-t)*.55,soft);
          vec3 t0=texture2D(tFur,vUv).rgb;float eye=smoothstep(.40,.27,dot(t0,vec3(.3,.59,.11)));if(eye>.5)discard;vec3 tx=coat(t0);vec3 nn=normalize(n+(r-.5)*.55);vec3 c=roomLit(tx,nn,V,.52+.62*vS)+vec3(.45,.78,1.)*li*2.6;float a=hair*(1.-smoothstep(.75,.96,li))*smoothstep(0.,.10,1.-vS+.10);
          gl_FragColor=vec4(c*a,a);}`,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});
      const fx=new THREE.SkinnedMesh(sg,fm);fx.bind(mesh.skeleton,mesh.bindMatrix);fx.frustumCulled=false;fx.matrixAutoUpdate=false;fx.renderOrder=9.6;fx.visible=false;this.fur=fx;this.root.add(fx)}
    // what the body pours into the flame: R = light, G = heat, B = outline
    const mm=new THREE.ShaderMaterial({uniforms:this.u,vertexShader:VS,fragmentShader:N3+/*glsl*/`uniform float uTime;uniform vec3 uB0,uB1;uniform vec4 uBase;varying vec3 vN,vP,vG;varying vec2 vUv;varying float vM,vA;
      void main(){vec3 n=normalize(vN),V=normalize(cameraPosition-vP);float along=clamp((vG.x-uB0.x)/(uB1.x-uB0.x),0.,1.),top=clamp((vG.y-uB0.y)/(uB1.y-uB0.y),0.,1.);float front=1.-smoothstep(.2,.6,along),ears=smoothstep(.66,.86,top)*(1.-smoothstep(.3,.55,along));
        float rim=smoothstep(.45,.95,1.-abs(dot(n,V)));float flick=n3(vG*vec3(4.5,5.5,5.5)+vec3(-uTime*2.4,uTime*.5,uTime*.3))*.5+.5;float ink=(.12+ears*.25)*(1.-front*.65)*(flick*.8+.5);
        float pulse=smoothstep(.35,.75,n3(vG*vec3(4.5,5.2,5.2)+vec3(-uTime*3.2,uTime*1.4,0.))*.5+.5);float fil=pow(1.-abs(n3(vG*vec3(13.,17.,17.)+vec3(-uTime*4.5,uTime*2.2,uTime*.7))),4.);float rear=smoothstep(.4,.8,along);
        float hg=dot(vP,uBase.xyz)-uBase.w;float emit=max(smoothstep(.7,1.7,hg)*(smoothstep(-.35,.35,dot(n,uBase.xyz))*.75+.25)*(1.-front*.45),rear*.95);float heat=(.5+rear*.45+ears*.15)*(pulse*.9+.25);
        gl_FragColor=vec4(ink*(fil*.2+1.1)*(emit*.85+.15)+rim*.5*(emit*.6+.4),heat*(fil*.2+1.2)*emit+rim*.4*(emit*.7+.3),rim*(ears*.6+.7),1.);gl_FragColor=mix(gl_FragColor,vec4(.42*(1.-vA*.6)+rim*.3,.55*(1.-vA*.7),rim*.5,1.),vM*.85);}`});
    const sm=new THREE.SkinnedMesh(mesh.geometry,mm);sm.bind(mesh.skeleton,mesh.bindMatrix);sm.frustumCulled=false;sm.matrixAutoUpdate=false;this.sm=sm;this.maskScene=new THREE.Scene();this.maskScene.add(sm);
    this.R0={};gltf.scene.traverse(o=>{this.R0[o.name]={q:o.quaternion.clone(),p:o.position.clone()}});
    const mx=this.mixer=new THREE.AnimationMixer(gltf.scene);this.act={};this.dur={};for(const a of gltf.animations){const k=mx.clipAction(a);k.play();k.setEffectiveWeight(0);this.act[a.name]=k;this.dur[a.name]=a.duration}
    const bone=n=>gltf.scene.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(n));this.bone=bone;this.head=bone('head');this.chest=bone('chest');this.pelvis=bone('pelvis');this.spots=[['toe.L',.03],['toe.R',.03],['hand.L',.028],['hand.R',.028],['ear.04.L',.02],['ear.04.R',.02],['tail.02',.03],['head',.04],['pelvis',.05],['chest',.05]].map(([n,r])=>({b:bone(n),r,prev:null}));
    const clip=gltf.animations.find(a=>a.name==='Run');
    // how the head shakes over one stride (drives the ears)
    const NA=64,PA=[],act=this.act.Run;act.setEffectiveWeight(1);for(let i=0;i<NA;i++){act.time=i/NA*clip.duration;mx.update(0);gltf.scene.updateMatrixWorld(true);PA.push(this.head.getWorldPosition(new THREE.Vector3()).toArray())}const hA=clip.duration/NA;this.headAcc=PA.map((p,i)=>{const a=PA[(i+NA-1)%NA],b=PA[(i+1)%NA];return[0,1,2].map(k=>(b[k]-2*p[k]+a[k])/(hA*hA))});
    this.ears=['R','L'].map((sd,si)=>[1,2,3,4].map(i=>{const b=bone(`ear.0${i}.${sd}`),tr=clip.tracks.find(k=>k.name===b.name+'.quaternion');let q=[0,0,0,0];if(tr){const n=tr.values.length/4,ref=Array.from(tr.values.subarray(0,4));for(let k=0;k<n;k++){let a=Array.from(tr.values.subarray(k*4,k*4+4));if(a[0]*ref[0]+a[1]*ref[1]+a[2]*ref[2]+a[3]*ref[3]<0)a=a.map(v=>-v);q=q.map((v,j)=>v+a[j])}}else q=b.quaternion.toArray();
      return{bone:b,rest:new THREE.Quaternion().fromArray(q).normalize(),r1:new THREE.Quaternion().fromArray(q).normalize(),r0:this.R0[b.name].q.clone(),w:2*Math.PI*[5.2,4.4,3.7,3.1][i-1]*(si?.9:1),z:[.28,.22,.18,.15][i-1]*(si?.92:1),p:0,pv:0,l:0,lv:0,gain:(1+.45*(i-1))*(si?1.08:1)}}));
    this.gacc=[0,20,0];this.w={};this.pitch=0;this.roll=0;this.yaw=0;this.M=new THREE.Matrix4();this.pos=new THREE.Vector3();this.ph=0;this.poseInit();return this}
  shells(n){this.fur.geometry.instanceCount=n;this.u.uShells.value=n}
  poseInit(){const g=this.gltf.scene,B={};this.root.matrix.identity();this.root.matrixWorldNeedsUpdate=true;
    for(const n of['root','body','pelvis','spine','chest','neck','head','jaw','tail.01','tail.02'])B[n]=this.bone(n);for(const c of['L','R'])for(const n of['shoulder','upperarm','forearm','hand','thigh','shin','foot','toe'])B[n+'.'+c]=this.bone(n+'.'+c);
    this.B=B;this.rest={};for(const n in B){const b=B[n],r=this.R0[b.name];this.rest[n]={b,q:r.q,p:r.p}}
    for(const n in B){B[n].quaternion.copy(this.rest[n].q);B[n].position.copy(this.rest[n].p)}this.root.updateMatrixWorld(true);for(const n in B){const r=this.rest[n];r.wq=B[n].getWorldQuaternion(new THREE.Quaternion());r.wp=B[n].getWorldPosition(new THREE.Vector3())}}
  // angles in degrees, up and right positive; paws and feet as offsets from where they stand (metres of the model)
  pose(p,w){if(w<=0)return;const Q=THREE.Quaternion,V=THREE.Vector3,B=this.B,E=this.rest,D=Math.PI/180,Z=new V(0,0,1),Y=new V(0,1,0),X=new V(1,0,0);const from={};for(const n in B)from[n]=[B[n].quaternion.clone(),B[n].position.clone()];
    this.root.matrix.identity();this.root.matrixWorldNeedsUpdate=true;for(const n in B){B[n].quaternion.copy(E[n].q);B[n].position.copy(E[n].p)}this.root.updateMatrixWorld(true);
    const rot=(up,ri=0,ro=0)=>new Q().setFromAxisAngle(Y,-ri*D).multiply(new Q().setFromAxisAngle(Z,-up*D)).multiply(new Q().setFromAxisAngle(X,ro*D));
    const put=(n,d)=>{const b=B[n],want=d.clone().multiply(E[n].wq);b.parent.getWorldQuaternion(_b);b.quaternion.copy(_b.invert().multiply(want));b.updateMatrixWorld(true)};
    const yw=p.yaw||0,ro=p.roll||0;let d=rot(p.pit||0,yw*(p.hipYaw??0));{const b=B.pelvis,t=E.pelvis.wp.clone();t.x+=p.x||0;t.y+=p.y||0;t.z+=p.z||0;b.position.copy(b.parent.worldToLocal(t))}put('pelvis',d);const c0=d.clone();
    d=d.multiply(rot(p.sp||0,yw*.10));put('spine',d);d=d.clone().multiply(rot(p.ch||0,yw*.14));put('chest',d);const dc=d.clone(),cp=B.chest.getWorldPosition(new V());
    d=d.clone().multiply(rot(p.nk||0,yw*.32,ro*.4));put('neck',d);d=d.clone().multiply(rot(p.hd||0,yw*.44,ro*.6));put('head',d);d=d.clone().multiply(rot(-(p.jaw||0)));put('jaw',d);put('tail.01',c0.clone().multiply(rot(p.tail||0)));
    const limb=(a,b,c,t,cq,pole)=>{const A=B[a].getWorldPosition(new V()),M=B[b].getWorldPosition(new V()),C=B[c].getWorldPosition(new V());const l1=M.distanceTo(A),l2=C.distanceTo(M);const ac=t.clone().sub(A);let L=ac.length();const mx=(l1+l2)*.999;if(L>mx){ac.multiplyScalar(mx/L);L=mx}t=A.clone().add(ac);L=Math.max(L,Math.abs(l1-l2)*1.02);const u=ac.clone().normalize(),h=pole.clone().addScaledVector(u,-pole.dot(u)).normalize();const x=(l1*l1-l2*l2+L*L)/(2*L),y=Math.sqrt(Math.max(0,l1*l1-x*x));const K=A.clone().addScaledVector(u,x).addScaledVector(h,y);
      const turn=(n,f,g)=>{const q=new Q().setFromUnitVectors(f.normalize(),g.normalize()),b=B[n];b.getWorldQuaternion(_q);q.multiply(_q);b.parent.getWorldQuaternion(_b);b.quaternion.copy(_b.invert().multiply(q));b.updateMatrixWorld(true)};
      turn(a,M.clone().sub(A),K.clone().sub(A));turn(b,B[c].getWorldPosition(new V()).sub(K),t.clone().sub(K));put(c,cq)};
    for(const[c,sg]of[['L',1],['R',-1]]){const f=p['foot'+c]||[0,0,0],fp=p['fp'+c]||0;const dq=rot(fp);const t=E['foot.'+c].wp.clone().add(new V(...f));if(fp){const o=E['foot.'+c].wp.clone().sub(E['toe.'+c].wp);t.add(o.clone().applyQuaternion(dq).sub(o))}
      limb('thigh.'+c,'shin.'+c,'foot.'+c,t,dq,new V(-1,.15,0));
      const h=p['paw'+c]||[-.004,-.030,0],hg=p.hang||0;const pl=E['hand.'+c].wp.clone().add(new V(...h));if(hg>0){const q=E['hand.'+c].wp.clone().sub(E.chest.wp).add(new V(-.020,.034,-.008*sg)).applyQuaternion(dc).add(cp).add(new V(...(p.wave||[0,0,0])).multiplyScalar(sg));pl.lerp(q,hg)}
      limb('upperarm.'+c,'forearm.'+c,'hand.'+c,pl,new Q().slerp(dc.clone().multiply(rot(-62)),hg),new V(1,-.25,0).applyQuaternion(dc))}
    if(w<1)for(const n in B){B[n].quaternion.copy(from[n][0].slerp(B[n].quaternion.clone(),w));B[n].position.copy(from[n][1].lerp(B[n].position.clone(),w))}}
  weight(n,v,dt,k=12){const c=this.w[n]??0;this.w[n]=c+(v-c)*(1-Math.exp(-dt*k))}
  // st: {R,U,T (rail frame), x,h, ph, rate, speed, vh, air, airT, airLeft, landT, landK, lat, spin, morph}
  update(dt,st){
    const w=this.w,fast=clamp((st.speed-26)/16,0,1),air=st.air?1:0,landing=Math.max(0,1-st.landT/.16)*(st.landK||0);
    const turn=clamp(st.lat/9,-1,1)*(1-air*.6);
    this.weight('Jump',st.air&&st.airT<.2?1:0,dt,24);this.weight('Glide',st.air&&st.airT>=.2?1:0,dt,11);this.weight('Land',landing>.05?1:0,dt,26);
    const run=clamp(1-(w.Jump+w.Glide+w.Land),0,1),tl=Math.max(0,-turn),tr=Math.max(0,turn);this.tw=(this.tw||0)+(turn-(this.tw||0))*(1-Math.exp(-dt*16));const L=Math.max(0,-this.tw),R=Math.max(0,this.tw),st0=1-L-R;
    const lope=st.lope||0;w.Lope=run*st0*lope;w.Sprint=run*st0*(1-lope)*fast;w.Run=run*st0*(1-lope)*(1-fast);w.TurnL=run*L;w.TurnR=run*R;
    const ph=((st.ph%1)+1)%1;this.ph=ph;for(const n of['Run','Lope','Sprint','TurnL','TurnR'])this.act[n].time=ph*this.dur[n]*.9999;
    this.act.Jump.time=clamp(st.airT/.42,0,.999)*this.dur.Jump;this.act.Glide.time=((st.t*.9)%1)*this.dur.Glide*.9999;this.act.Land.time=clamp(st.landT/.26,0,.999)*this.dur.Land;
    let sum=0;for(const n in this.act)sum+=w[n]||0;for(const n in this.act)this.act[n].setEffectiveWeight((w[n]||0)/(sum||1));this.mixer.update(0);const pw=st.poseW||0;if(pw>0)this.pose(st.pose,pw);for(const ch of this.ears)for(const e of ch){e.rest.copy(e.r1);if(pw>0){_q.copy(e.r0);const i=ch.indexOf(e),sd=ch===this.ears[0]?1:-1,k=st.pose['ear'+(sd>0?'R':'L')]||0;_q2.setFromAxisAngle(_v.set(0,0,1),0);e.rest.slerp(_q,pw*(1-(st.pose.earBack||0)));e.bias=pw*k*(1-.12*i)}else e.bias=0}
    // body attitude: nose follows the flight, body leans into the slide
    const vp=st.air?Math.atan2(st.vh,Math.max(14,st.speed))*.85:Math.atan2(st.slope||0,1);this.pitch+=(vp-this.pitch)*(1-Math.exp(-dt*(st.air?7:16)));
    this.roll+=(clamp(-st.lat*.045,-.75,.75)-this.roll)*(1-Math.exp(-dt*18));this.yaw+=(clamp(-st.lat*.03,-.6,.6)-this.yaw)*(1-Math.exp(-dt*16));
    const hop=hopAt(ph)*1.15*run*(1-(st.lope||0)*.6)*(1-pw);this.hop=hop;const {R:Rx,U:Uy,T}=st;
    const S=SCALE,sq=1-.10*landing;
    _q.setFromRotationMatrix(this.M.makeBasis(new THREE.Vector3(...Rx),new THREE.Vector3(...Uy),new THREE.Vector3(-T[0],-T[1],-T[2])));
    _q2.setFromEuler(new THREE.Euler(this.pitch,this.yaw,this.roll+(st.spin||0)+(st.bank||0),'YXZ'));_q.multiply(_q2);_q3.setFromAxisAngle(_v.set(0,1,0),-Math.PI/2);_q.multiply(_q3);
    const hh=st.h+hop+FOOT*S;this.pos.set(Rx[0]*st.x+Uy[0]*hh,Rx[1]*st.x+Uy[1]*hh,Rx[2]*st.x+Uy[2]*hh);if(st.off)this.pos.add(st.off);if(st.lunge)this.pos.addScaledVector(_v.set(T[0],T[1],T[2]),st.lunge);
    this.root.matrix.compose(this.pos,_q,_v.set(S*(1+.05*landing),S*sq,S*(1+.05*landing)));this.root.matrixWorldNeedsUpdate=true;this.root.updateMatrixWorld(true);
    this.earPhysics(dt,st);this.root.updateMatrixWorld(true);this.sm.matrix.copy(this.mesh.matrixWorld);this.fur.visible=this.u.uLight.value<.98;if(this.fur.visible)this.fur.matrixWorld.copy(this.mesh.matrixWorld);this.sm.matrixWorldNeedsUpdate=true;
    this.u.uLiq.value=st.liq||0;this.u.uUp.value.set(...Uy);const g=Uy[0]*(Rx[0]*st.x+Uy[0]*(st.h+hop))+Uy[1]*(Rx[1]*st.x+Uy[1]*(st.h+hop))+Uy[2]*(Rx[2]*st.x+Uy[2]*(st.h+hop));this.u.uBase.value.set(Uy[0],Uy[1],Uy[2],g+(st.off?st.off.y:0))}
  earPhysics(dt,st){if(dt<=0)return;const A=[(st.lat-(this.pl??st.lat))/dt,(st.vh-(this.pv??st.vh))/dt,((this.ps??st.speed)-st.speed)/dt].map(v=>clamp(v,-120,120));this.pl=st.lat;this.pv=st.vh;this.ps=st.speed;   // right, up, back
    A[1]+=20;const k=1-Math.exp(-dt/.05);this.gacc=this.gacc.map((v,i)=>v+(A[i]-v)*k);const G=this.gacc;   // model axes: +x is back, y up, z is right… the body faces −x
    const gm=[G[2],G[1]-20,G[0]],N=this.headAcc.length,rate=st.rate*this.dur.Run,Sc=4*rate*rate*(st.air?0:1),n=6,h2=dt/n,lim=(x,m)=>m*Math.tanh(x/m),spd=st.speed*.62;
    this.ears.forEach((ch,si)=>ch.forEach((e,i)=>{for(let s=0;s<n;s++){const u=st.ph-(st.air?0:dt*(n-s)/n*st.rate),ph=(((u%1)+1)%1)*N,j=Math.floor(ph),fr=ph-j,P=this.headAcc[j%N],Q=this.headAcc[(j+1)%N];const am=[0,1,2].map(c=>gm[c]+(P[c]+(Q[c]-P[c])*fr)*Sc*.55);
        const fp=lim(.6*am[0]-.35*am[1],120),fl=-lim(am[2],90),tt=st.t-dt*(n-s)/n,wind=spd*spd*.1*(Math.sin(tt*(23+7*i)+si*2.1+i)+.6*Math.sin(tt*(37+5*i)+si*.7)),par=i?ch[i-1]:null;
        const ap=e.gain*(fp+wind)*3-e.w*e.w*e.p-2*e.z*e.w*e.pv+(par?.5*(par.pv-e.pv)*e.w:0),al=e.gain*(fl*6+wind*1.2)-e.w*e.w*e.l-2*e.z*e.w*e.lv+(par?.5*(par.lv-e.lv)*e.w:0);e.pv+=ap*h2;e.p+=e.pv*h2;e.lv+=al*h2;e.l+=e.lv*h2}e.p=e.p>0?lim(e.p,.3):lim(e.p,.6);e.l=lim(e.l,.45)}));
    this.root.getWorldQuaternion(_b).invert();for(const ch of this.ears)for(const e of ch){e.bone.parent.getWorldQuaternion(_q);_q.premultiply(_b).multiply(e.rest).invert();_a.setFromAxisAngle(_v.set(0,0,1).applyQuaternion(_q).normalize(),e.p+(e.bias||0));_q2.setFromAxisAngle(_v.set(1,0,0).applyQuaternion(_q).normalize(),e.l);e.bone.quaternion.copy(e.rest).multiply(_a).multiply(_q2);e.bone.updateMatrixWorld(true)}}
}
