// The cloud world: ground, puffs, towers, sky with the record for a sun. All of it is placed in rail coordinates on the GPU.
import*as THREE from'three';
import{TW}from'./course.js';
import{clamp,lerp,rng,smooth}from'./song.js';

export const U={uTime:{value:0},uK:{value:1},uSr:{value:0},uN:{value:2},tPos:{value:null},tQuat:{value:null},tShape:{value:null},tKick:{value:null},uCr:{value:new THREE.Vector3()},
  tG:{value:null},tAO:{value:null},tCloud:{value:null},tCloudA:{value:null},
  uSun:{value:new THREE.Vector3(0,.2,-1).normalize()},uZen:{value:new THREE.Color()},uMid:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uSunC:{value:new THREE.Color()},uShade:{value:new THREE.Color()},uSky:{value:new THREE.Color()},
  uBass:{value:0},uAll:{value:0},uBeat:{value:0},uFlow:{value:0},uRab:{value:new THREE.Vector3()},uRabI:{value:1},uRip:{value:[0,1,2,3].map(()=>new THREE.Vector4(0,0,-9,0))},uWorld:{value:new THREE.Vector3()},uStars:{value:1},uSpin:{value:0},uDisc:{value:.17},uSpeed:{value:0},uDim:{value:0},uForm:{value:new THREE.Vector4(1e6,1,0,160)},uRecF:{value:0},uRecH:{value:0},uBloom:{value:new THREE.Vector4(0,9,0,0)},uRise:{value:0},uLand:{value:new THREE.Vector2(1e6,1)},uOrb:{value:[0,1,2,3].map(()=>new THREE.Vector4(0,0,0,0))},uKicks:{value:[0,1,2].map(()=>new THREE.Vector2(9,0))},uSnare:{value:0},uSnareN:{value:0},uHat:{value:0},uLevel:{value:0},uBuild:{value:0},uDropW:{value:new THREE.Vector2(0,0)},tSpec:{value:null},uSurf:{value:0},tBio:{value:null},tBi2:{value:null},uAur:{value:0},tT:{value:null},tGrs:{value:null},tTree:{value:null},tTreeA:{value:null},tDeco:{value:null},uNight:{value:0},tRel:{value:null},uRel:{value:new THREE.Vector2(1,1)},uFront:{value:-99},uSpot:{value:new THREE.Vector4(0,0,0,0)},uPulse:{value:0},uCut:{value:0},uLeaf:{value:new THREE.Color(.6,.7,.4)},uLeaf2:{value:new THREE.Color(.9,.9,.8)}};
export const SPEC=new Uint8Array(64);{const t=new THREE.DataTexture(SPEC,64,1,THREE.RedFormat,THREE.UnsignedByteType);t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=THREE.ClampToEdgeWrapping;t.needsUpdate=true;U.tSpec.value=t}

export const FIELD=/*glsl*/`
vec2 landUV(float s,float x){return vec2(s,x+(x>0.?0.:310.))/620.;}
float gust(float s,float x,float t){return clamp(.5+.36*sin(s*.052-t*1.9+x*.034+1.6*sin(x*.047+t*.6))+.24*sin(s*.131-t*3.1+x*.09),0.,1.);}
`;
// The record is the land. From the paws a ring of grass runs over it, and then its rim itself runs out to the horizon and the hills come up behind it.
// uForm: x = how far the ring has come, y = how soft its edge is, z = whether it is still going on, w = where the hole of the record is (metres to the left); uLand: x = how far the land reaches from there, y = how much the record has grown
// everything that is light is of one matter: white, like milk with a lamp in it, and aqua where it is thin
export const PEARL=`vec3 pearl(vec3 c){float l=dot(c,vec3(.24,.42,.34));return l*mix(vec3(.50,1.16,1.24),vec3(1.10,1.22,1.21),smoothstep(.12,.95,l));}\n`;
export const GROW=`uniform vec4 uForm;uniform vec2 uLand;float growAt(float du,float x,float s){if(uForm.z<.5)return 1.;float j=(sin(s*.21+x*.13)*.5+sin(s*.083-x*.31+2.)*.5)*uForm.y*.35;return smoothstep(0.,1.,min(uForm.x-length(vec2(du,x)),uLand.x-length(vec2(du,x+uForm.w))+j)/uForm.y);}`;
export const RAIL=FIELD+GROW+/*glsl*/`
uniform highp sampler2D tPos,tQuat,tShape,tKick,tBio,tBi2;uniform sampler2D tG,tT;uniform float uK,uSr,uN,uTime,uBass,uBeat;uniform vec3 uCr;uniform vec2 uKicks[3];uniform highp sampler2D tRel;uniform vec2 uRel;uniform vec4 uSpot;uniform float uFront,uCut;
vec2 rel(float s,float x){float i=clamp(s*.5,0.,uRel.y),b=min(floor(i/2047.),uRel.x-1.);return textureLod(tRel,vec2((i-b*2047.+.5)/2048.,(b*128.+clamp(x*.5+64.,0.,127.)+.5)/(uRel.x*128.)),0.).rg;}
float grown(float s,float x){return growAt((s-uSr)*uK,x,s);}
vec4 fx(highp sampler2D t,float s){s=clamp(s,0.,uN-1.01);float i=floor(s),f=s-i;int a=int(i),b=a+1;return mix(texelFetch(t,ivec2(a&${TW-1},a>>10),0),texelFetch(t,ivec2(b&${TW-1},b>>10),0),f);}
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
float pipe(vec4 sh,vec4 k,float x){float a=abs(x),u=min(a/sh.y,1.5);float t=clamp((x+12.)/8.,0.,2.999),i=floor(t),f=t-i;f=f*f*(3.-2.*f);float k0=i<.5?k.x:i<1.5?k.y:k.z,k1=i<.5?k.y:i<1.5?k.z:k.w;return mix(k0,k1,f)*(1.-smoothstep(14.,22.,a));}
float hillAmp(vec4 sh,float x){float a=abs(x);return (.030+smoothstep(56.,86.,a)*.16*smoothstep(26.,125.,a));}
float hills(vec4 sh,vec4 bi,float s,float x){float a=abs(x),w=smoothstep(54.,86.,a);float drop=smoothstep(92.,214.,a);float r=-drop*sqrt(drop)*190.;if(w<=0.)return r;vec2 p=landUV(s,x);
  float h1=textureLod(tT,p,1.4).r-.37,h2=textureLod(tT,p.yx*2.3+.41,2.).r-.37;return r+w*((h1+h2*.28)*mix(26.,118.,smoothstep(26.,125.,a))+(x>0.?bi.w:bi.z)*smoothstep(12.,100.,a)*56.);}
float swell(float s,float a,float W){float w=smoothstep(56.,74.,a);if(w<=0.)return 0.;float d=abs(s-uSr)+a*.35,r=0.;for(int i=0;i<3;i++){float q=(uKicks[i].x-d/230.)/.075;r+=uKicks[i].y*exp(-q*q);}return w*r*.42*exp(-d*.0042);}
// the burn is not quite of this world: its surface stands a little above the land and moves like something thick and liquid. Where the rabbit is, it swells, and behind it a wake opens
float waves(float s,float x){float t=uTime;vec2 p=vec2(s*uK,x);float w=.30*sin(p.x*.21-t*3.1+1.8*sin(p.y*.13+t*.7))+.26*sin(p.y*.33+t*2.3+1.5*sin(p.x*.09-t*.9))+.16*sin(p.x*.47+p.y*.41-t*4.3);
  float ds=(s-uSpot.y)*uK,dx=x-uSpot.x;w+=uSpot.z*((.9+1.1*uSpot.w)*exp(-(dx*dx)/16.-(ds*ds)/(ds>0.?14.:60.))-.55*exp(-pow((abs(dx)-3.-max(-ds,0.)*.16)/2.2,2.))*0.+.7*(.4+uSpot.w)*exp(-pow((abs(dx)-2.5+min(ds,0.)*.22)/2.4,2.))*smoothstep(3.,-4.,ds)*exp(min(ds,0.)*.035));return w;}
float liquid(float s,float x){float g=rel(s,x).g-uCut;if(g<=-1.)return 0.;return smoothstep(-1.,4.5,g)*smoothstep(0.,40.,uFront-s)*(1.15+waves(s,x));}
float land(vec4 sh,vec4 k,vec4 bi,float s,float x){return rel(s,x).r+pipe(sh,k,x)+hills(sh,bi,s,x)+swell(s,abs(x),sh.y);}
float chasm(float s,float x){float a=abs(x);float w=smoothstep(11.,40.,a);return fx(tPos,s+w*((textureLod(tG,vec2(x/118.,.37+s*.000425),5.).b-.5)*62.+(textureLod(tG,vec2(x/61.,.81),4.5).b-.5)*9.)).w;}
vec3 place(float s,float x,float h){vec4 p=fx(tPos,s),q=normalize(fx(tQuat,s));return uK*(p.xyz-uCr)+qr(q,vec3(x,h,0.));}
`;
// what the burn looks like: a pool that opens into another place, made of light. Milk-white at its rim and on its waves, and under the surface a depth, with its own stars, that moves as you move
export const POOL=/*glsl*/`uniform float uFront,uPulse,uCut,uK,uTime,uBeat;uniform vec4 uSpot;
vec4 poolAt(vec2 sx,float g,vec3 V,vec3 T,vec3 R,vec3 N,float dist){vec2 p=vec2(sx.x*uK*.8,sx.y);float ft=uFront-sx.x,arr=smoothstep(0.,26.,ft+10.*n2(p*.12));
  float rag=n2(sx*.12)*.45+n2(sx*.35+7.)*.35+n2(sx*1.1+3.)*.2,d=g-uCut+(rag-.5)*4.5,m=smoothstep(0.,.9,d);if(m*arr<.003)return vec4(0.);
  float near=smoothstep(170.,20.,dist),rim=exp(-pow(max(d,0.)/1.7,2.)),edge=exp(-max(d,0.)/6.);vec2 v=vec2(dot(V,T),dot(V,R))/max(dot(V,N),.22);
  // the surface: broad slow currents of light that run along with the way, and fine silk drawn out of them
  vec2 fl=vec2(p.x*.045-uTime*.55,p.y*.13);float w1=n2(fl+vec2(0.,uTime*.10)),w2=n2(fl*vec2(1.7,1.9)+vec2(uTime*.22,w1*2.6)),w3=n2(vec2(p.x*.10-uTime*1.1,p.y*.42)+w2*2.4);float th=smoothstep(.60,.98,w2*.65+w1*.45),th2=pow(1.-abs(w3*2.-1.),14.)*(.25+.75*near)*smoothstep(.25,.7,w1);
  // the depth: another sky
  vec2 q1=p-v*3.2,q2=p-v*9.,q3=p-v*22.;float n_=n2(q2*.085+3.),neb=n2(q3*.045+n_*1.8),neb2=n2(q3*.11-n_*1.2+9.);float st=0.;{vec2 a=q1*.50,i=floor(a),f=fract(a)-.5;float r=h21(i);st+=step(.80,r)*smoothstep(.17,.0,length(f-(vec2(h21(i+3.),h21(i+9.))-.5)*.6))*(.5+.5*sin(uTime*3.+r*40.));a=q2*.33;i=floor(a);f=fract(a)-.5;r=h21(i+17.);st+=1.2*step(.72,r)*smoothstep(.13,.0,length(f-(vec2(h21(i+3.),h21(i+9.))-.5)*.6));a=q3*.21;i=floor(a);f=fract(a)-.5;r=h21(i+31.);st+=.8*step(.6,r)*smoothstep(.10,.0,length(f-(vec2(h21(i+3.),h21(i+9.))-.5)*.6));}
  vec3 deep=mix(vec3(.012,.030,.115),vec3(.105,.030,.330),smoothstep(.30,.72,neb));deep=mix(deep,vec3(.02,.36,.50),smoothstep(.50,.90,neb2)*.85);deep=mix(deep,vec3(.75,.30,.66),smoothstep(.62,.95,n_*neb*1.9)*.55);deep+=vec3(.9,1.,1.08)*st*near*1.7;
  float fr=pow(1.-clamp(dot(N,V),0.,1.),2.6);
  // the rabbit in it: a body of white light that takes the whole breadth of the burn when it slides
  float ds=(sx.x-uSpot.y)*uK,dx=sx.y-uSpot.x,al=exp(-pow(ds/(ds>0.?2.2:3.4+1.6*uSpot.w),2.)),core=exp(-(dx*dx)/(7.+9.*uSpot.w)-(ds*ds)/(ds>0.?8.:16.)),wide=al*exp(-(dx*dx)/(60.+800.*uSpot.w))*(.30+.9*w3),wake=ds<0.?exp(ds*.16)*exp(-pow((abs(dx)-1.5+ds*.30)/(.8-ds*.05),2.)):0.;float body=uSpot.z*(core*1.25+wide*(.16+.34*uSpot.w)+wake*(.16+.26*uSpot.w)*smoothstep(3.,14.,dist));
  float lum=.42+.85*th+.75*th2+1.35*rim+.25*edge+.30*fr+.22*uBeat+.75*uPulse*w1+1.5*exp(-pow((ft-8.)/9.,2.))+body;
  vec3 milk=mix(vec3(.55,1.00,1.10),vec3(1.10,1.10,1.07),clamp(th*.5+rim*.9+body*1.4+th2,0.,1.));float nr=mix(.42,1.,smoothstep(4.,19.,dist));lum*=nr;float cover=(.35+.65*nr)*clamp(.03+.52*th+.55*th2+.95*rim+.22*fr+.22*edge+.12*uBeat+body*1.1,0.,1.);
  vec3 c=mix(deep*(1.15+.5*uBeat),milk*lum,cover);c*=1.-.45*uSpot.z*al*smoothstep(1.,.0,abs(sqrt(dx*dx+ds*ds)-6.5-2.*uSpot.w)/2.6);return vec4(c,m*arr);}
`;
export const LIGHT=/*glsl*/`
uniform vec3 uSun,uZen,uMid,uHor,uSunC,uShade,uSky,uRab;uniform float uRabI,uAll,uDim,uSnare,uSnareN;uniform vec2 uDropW;
vec3 dropGlow(float d){float q=(d-uDropW.x)/(16.+uDropW.x*.16);return (uSunC*.8+vec3(.10,.28,.5))*exp(-q*q)*uDropW.y*smoothstep(8.,90.,uDropW.x);}
float zap(float id){return step(.60,fract(id*7.31+uSnareN*.618))*uSnare;}
vec3 haze(vec3 rd){float u=rd.y;float s=max(dot(rd,uSun),0.);vec3 c=mix(uHor,uMid,smoothstep(-.02,.22,u));c=mix(c,uZen,smoothstep(.12,.75,u));c=mix(c,uMid*.62,smoothstep(0.,-.4,u));return c+uSunC*(pow(s,6.)*.055+pow(s,28.)*.13);}
vec3 aerial(vec3 c,vec3 p,float k){float d=length(p);vec3 rd=p/d;float f=1.-exp(-d*k);return mix(c,haze(vec3(rd.x,max(rd.y,-.06),rd.z)),f*f);}
`;
// grass by country: green, a cooler green under blossom, and the gold of autumn. v = shade 0..1, hue = cooler to warmer
export const TURF=/*glsl*/`
vec4 B2=vec4(0.);   // snow, lavender, the glowing night, sand
vec3 pal(vec3 a,vec3 b,vec3 c,float v){return v<.5?mix(a,b,v*2.):mix(b,c,v*2.-1.);}
vec3 turf(vec4 bi,float v,float hue){vec3 m=pal(vec3(.012,.032,.010),vec3(.062,.135,.028),vec3(.270,.360,.080),v),k=pal(vec3(.012,.034,.018),vec3(.066,.135,.050),vec3(.260,.350,.130),v),g=pal(vec3(.048,.030,.011),vec3(.240,.150,.045),vec3(.700,.490,.180),v);vec3 c=mix(mix(m,k,bi.x),g,bi.y);
  if(B2.x+B2.y+B2.z+B2.w>.004){c=mix(c,pal(vec3(.045,.085,.165),vec3(.235,.335,.520),vec3(.66,.74,.90),v),B2.x);c=mix(c,pal(vec3(.022,.030,.030),vec3(.165,.120,.270),vec3(.60,.44,.84),v),B2.y);c=mix(c,pal(vec3(.004,.016,.026),vec3(.014,.085,.100),vec3(.07,.40,.44),v),B2.z);c=mix(c,pal(vec3(.17,.080,.038),vec3(.50,.285,.140),vec3(.95,.66,.38),v),B2.w);}
  return c*mix(vec3(1.),mix(vec3(.80,1.,1.18),vec3(1.28,1.00,.68),hue),1.-.85*B2.x-.45*B2.y-.4*B2.w);}
`;
const NOISE=/*glsl*/`
float h11(float p){return fract(sin(p*127.1)*43758.5453);}float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`;
export{NOISE};
// what a groove looks like when you stand in it. q: metres across the grooves, d: how far from the rabbit, al: metres along them, k: how much the record has grown.
// As it grows, finer lines keep appearing between the old ones, so there is always one more groove to run in
export const GROOVE=/*glsl*/`float ribs(float q,float s){float x=q/s,w=fwidth(x);float t=abs(fract(x)-.5)*2.;return mix(smoothstep(.90-w*1.6,1.,t),.09,clamp(w*1.3-.15,0.,1.));}
vec3 grooves(float q,float d,float al,float t,float k){float s0=.030*k,n=max(0.,floor(log2(s0/.7)*.5+1.)),sA=s0*pow(4.,-n),f=smoothstep(.0,1.,fract(log2(max(s0,.0438)/.7)*.5+1.));float sB=sA*.25;
  float ia=floor(q/sA+.5),a=ribs(q,sA),b=ribs(q,sB)*f;float fl=.16+1.1*smoothstep(.40,.95,n2(vec2(al*.055+t*2.6+h11(ia)*40.,ia*3.7)));float fl2=.12+1.*smoothstep(.50,.95,n2(vec2(al*.09+t*3.8,floor(q/sB+.5)*5.1)));
  float fade=exp(-d*.020)+.35*exp(-d*.006);vec3 c=vec3(.10,.36,1.)*(a*fl+b*fl2*.55)+vec3(.62,.86,1.)*a*a*fl*fl*.55;c+=vec3(.003,.012,.050);return c*fade;}`;
const SEA=/*glsl*/`uniform vec3 uWorld;
vec3 sea(vec3 rd,vec3 c){if(rd.y>=-.004)return c;float d=330./-rd.y;vec2 p=uWorld.xz+rd.xz*d;float f=exp(-d*.00021);vec4 t=texture2D(tG,p/2300.),t2=texture2D(tG,p.yx/780.+.3);vec3 n=normalize(vec3((t.x-.5)*2.2+(t2.x-.5)*1.3,1.,(t.y-.5)*2.2+(t2.y-.5)*1.3));
  float l=clamp(dot(n,normalize(uSun+vec3(0,.30,0)))*.9+.08,0.,1.);float hh=t.z*.65+t2.z*.35;vec3 s=mix(uShade*1.6+uSky*.55,uSky*1.75,smoothstep(.2,.8,hh))+uSunC*(l*l*.52*smoothstep(.20,.75,hh)+.05);return mix(c,s,f*smoothstep(-.004,-.05,rd.y));}
`;

const dataTex=(a,rows)=>{const t=new THREE.DataTexture(a,TW,rows,THREE.RGBAFormat,THREE.FloatType);t.needsUpdate=true;return t};
export async function loadImage(url){ // through a blob, so the picture is always readable by the graphics card whatever the host
  const b=await(await fetch(url)).blob(),u=URL.createObjectURL(b);return await new Promise((res,rej)=>{const i=new Image();i.onload=()=>{res(i);setTimeout(()=>URL.revokeObjectURL(u),4000)};i.onerror=rej;i.src=u})}
export function tex(img,o={}){const t=new THREE.Texture(img);t.wrapS=t.wrapT=o.wrap?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=o.an||1;t.flipY=!!o.flip;t.needsUpdate=true;return t}

export function landTex(img){const n=img.width,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0);const p=x.getImageData(0,0,n,n).data,h=new Float32Array(n*n),o=new Uint16Array(n*n*4),H=THREE.DataUtils.toHalfFloat;for(let i=0;i<n*n;i++)h[i]=(p[i*4]*256+p[i*4+1])/65535;const w=n-1;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=(j*n+i)*4;o[k]=H(h[j*n+i]);o[k+1]=H((h[j*n+((i+1)&w)]-h[j*n+((i-1)&w)])*n/2);o[k+2]=H((h[((j+1)&w)*n+i]-h[((j-1)&w)*n+i])*n/2);o[k+3]=H(p[k+2]/255)}
  const t=new THREE.DataTexture(o,n,n,THREE.RGBAFormat,THREE.HalfFloatType);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}

export class World{
  constructor(scene){this.scene=scene;this.g=new THREE.Group();scene.add(this.g);this.sky();this.peakMesh();this.ground();this.puffMesh();this.farMesh();this.treeMesh();const lo=matchMedia('(pointer:coarse)').matches;this.near=this.blades(lo?5600:9000,46,17,.60,.022,31);this.mid=this.blades(lo?2600:6400,126,40,1.05,.050,37);this.petal=this.petals(lo?320:620);this.streaks();this.birds()}
  setCourse(c){this.c=c;{const{A,N}=c.rel,b=Math.ceil((N-1)/2047),D=new Uint16Array(2048*b*128*2),Hf=THREE.DataUtils.toHalfFloat;for(let q=0;q<b;q++)for(let i=0;i<2048;i++){const r=Math.min(N-1,q*2047+i);for(let j=0;j<128;j++){const o=((q*128+j)*2048+i)*2,k=(r*128+j)*2;D[o]=Hf(A[k]);D[o+1]=Hf(A[k+1])}}U.tRel.value?.dispose();const t=new THREE.DataTexture(D,2048,b*128,THREE.RGFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;U.tRel.value=t;U.uRel.value.set(b,N-1.01)}
    for(const k of['tPos','tQuat','tShape','tKick','tBio','tBi2'])U[k].value?.dispose();U.tBi2.value=dataTex(c.bi2,c.rows);U.tBio.value=dataTex(c.bio,c.rows);U.tPos.value=dataTex(c.pos,c.rows);U.tQuat.value=dataTex(c.quat,c.rows);U.tShape.value=dataTex(c.shape,c.rows);U.tKick.value=dataTex(c.kick,c.rows);U.uN.value=c.N;this.scatter(c)}

  sky(){const m=new THREE.ShaderMaterial({uniforms:U,depthWrite:false,depthTest:false,vertexShader:`varying vec3 vD;void main(){vec4 p=vec4(position.xy,1.,1.);vec4 v=inverse(projectionMatrix)*p;vD=(inverse(viewMatrix)*vec4(v.xyz/v.w,0.)).xyz;gl_Position=p;}`,
    fragmentShader:'uniform sampler2D tG;\n'+NOISE+LIGHT+SEA+/*glsl*/`varying vec3 vD;uniform sampler2D tAO;uniform float uTime,uBass,uBeat,uStars,uSpin,uDisc,uFlow,uHat,uBuild;uniform sampler2D tSpec;uniform float uRise,uRecF,uRecH,uAur;
    void main(){vec3 rd=normalize(vD);vec3 c=haze(rd);
      // stars, thinning toward the glow
      if(uStars>.01&&rd.y>0.){vec3 a=abs(rd);vec2 q=a.y>a.x&&a.y>a.z?rd.xz/a.y:a.x>a.z?rd.zy/a.x+7.:rd.xy/a.z+13.;float st=0.;for(int i=0;i<2;i++){float k=i==0?46.:91.;vec2 g=q*k,id=floor(g),f=fract(g)-.5;float r=h21(id+float(i)*17.);vec2 o=vec2(h21(id+3.),h21(id+9.))-.5;float d=length(f-o*.7);float tw=.65+.35*sin(uTime*(1.+3.*r)+r*40.);st+=smoothstep(.055+.05*r*r,0.,d)*step(.80,r)*tw*(i==0?1.:.45);}
        c+=vec3(.75,.88,1.)*st*uStars*smoothstep(.03,.4,rd.y)*(1.1+1.7*uHat);}
      if(uAur>.01&&rd.y>.015){vec2 q=rd.xz/(rd.y+.32);vec3 au=vec3(0.);for(int i=0;i<3;i++){float k=float(i);vec2 z=q*(1.+k*.42)+vec2(uTime*.021*(1.+k),k*3.7);float w=n2(z*1.1+k*5.)*2.4,f=n2(vec2(z.x*1.4+w,z.y*.7-uTime*.05));float b=exp(-pow((f-.5)*(15.-3.*k),2.)),st=.55+.45*n2(vec2((z.x+w)*17.,uTime*.7+k));au+=mix(vec3(.05,.95,.72),vec3(.42,.28,1.),clamp(k*.42+rd.y*.9,0.,1.))*b*st*(1.-.24*k);}c+=au*uAur*smoothstep(.015,.17,rd.y)*smoothstep(1.,.35,rd.y)*.55;}
      // the sea of cloud below
      c=sea(rd,c);
      // the record: an eclipse with grooves
      vec3 r=normalize(cross(uSun,vec3(0,1,0))),u=cross(r,uSun);float cz=dot(rd,uSun);
      float ab0=mix(1.,smoothstep(-.012,.004,rd.y),uRise);
      if(cz>.2&&ab0>.001){vec3 c0=c;vec2 q=vec2(dot(rd,r),dot(rd,u))/cz/uDisc;q.y*=1.06;float R=length(q),an=atan(q.y,q.x);
        float ab=abs(atan(q.x,-q.y))/3.14159;float sp=texture2D(tSpec,vec2(.02+ab*.94,.5)).r;float fine=.72+.28*sin(an*96.+sin(an*7.)*2.)*smoothstep(1.7,1.,R);
        float rr=max(R-1.,0.);float cor=exp(-rr*3.2)*.70+exp(-rr*11.)*1.2;float ray=exp(-rr*mix(9.,1.55,sp))*sp*fine*1.9;float rays=.85+.15*n2(vec2(an*5.,uTime*.25));
        c+=uSunC*(cor*rays*(.50+.30*uBeat+.35*uFlow)+ray*(.55+.6*uFlow))*step(1.,R)*smoothstep(3.6,1.,R);
        float in1=smoothstep(1.006,.994,R);
        if(in1>0.){float wob=.012*sin(an*2.+uSpin)+.008*sin(an*3.-uSpin*1.);float gr=R+wob*.3;float g=.5+.5*sin(gr*260.);float g2=n2(vec2(gr*46.,1.));
          // light lies on the grooves in two wedges, as on a real record; dust and warps turn with it
          float wd=pow(abs(cos(an-.9)),26.)+.55*pow(abs(cos(an+.62)),44.);float turn=.75+.25*sin(an*3.+uSpin)*sin(an+uSpin);
          float loud=texture2D(tSpec,vec2(clamp((gr-.36)/.62,0.,1.),.5)).r;
          vec3 d=mix(vec3(.008,.018,.05),uMid*.22,.35+.3*g2)+uSunC*wd*(.10+.17*g*g2)*turn*(1.+uBass*1.3)+uMid*g*.035+uSunC*vec3(.30,.55,1.)*loud*loud*(.05+.10*g)*(.4+uFlow);
          // every light you drink is poured back into it: the grooves fill from the rim inward, as they did in the room
          {float e=1.-uRecF*.655,lit=smoothstep(e-.012,e+.03,R)*smoothstep(.34,.36,R)*step(.002,uRecF);float n1=n2(vec2(gr*31.,an*1.6+uSpin*.4))*.6+n2(vec2(gr*90.,3.))*.5;float th=pow(.5+.5*sin(gr*190.),3.);d+=vec3(1.15,1.12,1.05)*(.045+.36*th*(.25+1.1*n1*n1)+.5*th*n1*n1*.55)*lit*(.42+.30*uBeat+.5*uRecH);d+=vec3(.70,.90,1.)*exp(-abs(R-e)*mix(70.,34.,uRecH))*(.55+1.6*uRecH)*step(.004,uRecF)*(1.-smoothstep(.97,1.,uRecF));}
          float lab=smoothstep(.345,.335,R);vec3 L=mix(uSunC,vec3(1.),.35)*(.62+.35*uBass)*(1.-.35*smoothstep(.0,.33,R));L*=1.-.35*smoothstep(.004,.0,abs(R-.27))-.6*smoothstep(.016,.0,abs(q.y*cos(uSpin)-q.x*sin(uSpin)+.17))*step(R,.26)*step(abs(q.x*cos(uSpin)+q.y*sin(uSpin)),.12);
          d=mix(d,L,lab);d=mix(d,vec3(.0),smoothstep(.034,.028,R));d+=uSunC*smoothstep(.955,1.,R)*(1.1+uBeat);
          c=mix(c,d,in1);}c=mix(c0,c,ab0);}
      gl_FragColor=vec4(c*(1.-uDim*.45),1.);}`});
    const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);q.frustumCulled=false;q.renderOrder=-10;this.g.add(q);this.skyMesh=q}

  // the pasture. Mountains of grass, seen against the light: every tip that catches the sun glows
  ground(){const xs=[];{let x=0,d=.9;while(x<214){xs.push(x);x+=d;if(x>12&&x<56)d=Math.min(1.5,d*1.06);else if(x>=56)d=Math.min(14,d*1.16)}xs.push(214)}const cols=[...xs.slice(1).reverse().map(v=>-v),...xs];
    const ss=[];{let s=-30;while(s<54){ss.push(s);s+=1}while(s<150){ss.push(s);s+=2}while(s<330){ss.push(s);s+=4}while(s<900){ss.push(s);s+=8}}
    const nC=cols.length,nR=ss.length,P=new Float32Array(nC*nR*3),I=new Uint32Array((nC-1)*(nR-1)*6);let k=0;for(let j=0;j<nR;j++)for(let i=0;i<nC;i++){P[k++]=ss[j];P[k++]=cols[i];P[k++]=0}
    k=0;for(let j=0;j<nR-1;j++)for(let i=0;i<nC-1;i++){const a=j*nC+i,b=a+1,c=a+nC,d=c+1;I[k++]=a;I[k++]=b;I[k++]=c;I[k++]=b;I[k++]=d;I[k++]=c}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setIndex(new THREE.BufferAttribute(I,1));this.uBase={value:0};
    const m=new THREE.ShaderMaterial({uniforms:{...U,uBase:this.uBase},side:THREE.DoubleSide,vertexShader:RAIL+/*glsl*/`uniform float uBase;varying vec3 vP,vN,vT,vR;varying vec4 vC,vB,vB2;varying float vH,vG,vW,vO;
      void main(){float s=clamp(uBase+position.x,0.,uN-3.),xc=position.y;vec4 sh=fx(tShape,s),k=fx(tKick,s),bi=fx(tBio,s),q=normalize(fx(tQuat,s));float a=abs(xc);float x=a<11.?xc:sign(xc)*(11.+(a-11.)*mix(.05,1.,smoothstep(0.,.45,sh.z)));
        float g0=chasm(s,x);float gw=grown(s,x);vO=gw;float gu=gw*gw*(3.-2.*gw);vG=g0*gw;float lq=liquid(s,x);float h=land(sh,k,bi,s,x)+lq-g0;float e=1.4;float sink=smoothstep(560.,900.,s-uSr);h-=sink*sink*70.;vec4 sh2=fx(tShape,s+e),k2=fx(tKick,s+e);float hs=(land(sh2,k2,bi,s+e,x)+liquid(s+e,x)-chasm(s+e,x)-h-sink*sink*70.)/(e*uK),hx=(land(sh,k,bi,s,x+e*.7)+liquid(s,x+e*.7)-land(sh,k,bi,s,x-e*.7)-liquid(s,x-e*.7))/(1.4*e);
        vec3 T=qr(q,vec3(0,0,-1)),R=qr(q,vec3(1,0,0)),Up=qr(q,vec3(0,1,0));hs*=gu;hx*=gu;h*=gu;vN=normalize(Up-T*hs-R*hx);vT=normalize(T+Up*hs);vR=normalize(R+Up*hx);
        vP=uK*(fx(tPos,s).xyz-uCr)+R*x+Up*h;vC=vec4(s,x,sh.y,sh.z);vB=bi;vB2=fx(tBi2,s);vH=h;vW=hillAmp(sh,x);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      fragmentShader:PEARL+NOISE+GROOVE+LIGHT+TURF+FIELD+GROW+POOL+/*glsl*/`uniform sampler2D tG,tT,tGrs;uniform highp sampler2D tDeco,tRel;uniform vec2 uRel;uniform float uBass,uSr,uFlow,uNight;vec2 rel(float s,float x){float i=clamp(s*.5,0.,uRel.y),b=min(floor(i/2047.),uRel.x-1.);return textureLod(tRel,vec2((i-b*2047.+.5)/2048.,(b*128.+clamp(x*.5+64.,0.,127.)+.5)/(uRel.x*128.)),0.).rg;}uniform vec4 uRip[4],uOrb[4];uniform vec2 uKicks[3];uniform float uLevel;varying vec3 vP,vN,vT,vR;varying vec4 vC,vB,vB2;varying float vH,vG,vW,vO;
      vec2 deco(float s,float x){vec2 p=vec2(s*.5,x*.5+32.);if(p.y<1.||p.y>62.)return vec2(0.);vec2 i=floor(p-.5),f=p-.5-i;ivec2 q=ivec2(i);vec2 r=vec2(0.);for(int k=0;k<4;k++){ivec2 o=ivec2(k&1,k>>1);ivec2 c=q+o;r+=texelFetch(tDeco,ivec2(c.y+64*(c.x&15),c.x>>4),0).rg*(o.x==1?f.x:1.-f.x)*(o.y==1?f.y:1.-f.y);}return r;}
      void main(){float al=(1.-smoothstep(48.,102.,vG))*smoothstep(-128.,-62.,vH+vG*.6);if(al<.004)discard;B2=vB2;float s=vC.x,x=vC.y,a=abs(x),soft=clamp(B2.x+B2.w,0.,1.);vec3 V=cameraPosition-vP;float d=length(V);V/=d;
        // still a record here
        float gr=1.;vec3 vin=vec3(0.);if(uForm.z>.5){float nz=(n2(vec2(s,x)*.9)-.5)*.16+(n2(vec2(s,x)*3.1)-.5)*.10;float vG0=growAt((s-uSr)*uK,x,s);gr=smoothstep(.10,.45,vG0+nz);float u=(s-uSr)*uK,q=sqrt((x+uForm.w)*(x+uForm.w)+u*u)-uForm.w,dr=length(vec2(u,x));vin=vec3(.0045,.0045,.006)+pearl(grooves(q,dr,s*uK,uTime,uLand.y))*1.4;float eg=exp(-pow((vG0+nz-.12)/.13,2.));vin+=(vec3(.30,.29,.27)+vec3(1.,.97,.9)*pow(eg,5.)*1.1)*eg*exp(-dr*.004);float lt=smoothstep(14.,4.,uLand.y);vin*=lt;al*=mix(smoothstep(.0,.8,gr),1.,lt);if(gr<.004)discard;}
        vec2 u=vec2(s+vG*.8,x+sign(x)*max(vH-1.5,0.)*.7*smoothstep(9.,20.,a));vec2 ub=vec2(u.x*.8-u.y*.6,u.x*.6+u.y*.8);
        vec3 t1=texture2D(tGrs,u/3.9).rgb,t2=texture2D(tGrs,ub/14.7+.21).rgb,t3=texture2D(tGrs,u/61.+.63).rgb;float f1=smoothstep(34.,6.,d),f2=smoothstep(210.,30.,d);
        vec2 tp=landUV(vC.x,x);vec4 tr=texture2D(tT,tp);vec2 dn=(tr.gb-textureLod(tT,tp,3.2).gb)*vW*1.25+((texture2D(tT,tp*3.1+.17).gb)*.30+vec2(0.))*vW*smoothstep(10.,40.,abs(x));                   // the small spurs and gullies the mesh is too coarse for
        vec3 G=normalize(vN);if(!gl_FrontFacing)G=-G;vec3 N=normalize(G-vT*dn.x-vR*dn.y);
        float lane=.25*(1.-smoothstep(8.,24.,a));
        vec4 tl=texture2D(tT,tp*3.1+.17);float big=smoothstep(10.,34.,a);float v=.38+(t1.r-.72)*.95*f1+(t2.r-.72)*.95*f2+(t3.r-.72)*.80+((tr.a-.5)*2.1+(tl.a-.5)*1.3)*big+(texture2D(tG,u/173.).b-.5)*.40;float bush=smoothstep(.70,.79,t3.g+(t2.b-.65)*.25+(tr.a-.5)*-.9)*big;v=clamp(v-bush*.24*(1.-soft),0.,1.);{float rp=sin(u.x*2.1+u.y*.7+4.*n2(u*.09)+2.*n2(u*.31))*.5+.5;float sm=.60+(t3.r-.72)*.55+(tr.a-.5)*1.0*big+(t2.r-.72)*.22+B2.w*(rp-.5)*.20*f1*(1.-.5*big);v=mix(v,clamp(sm,0.,1.),soft*.86);}float hue=clamp(t2.g*.6+t3.g*.7-.15,0.,1.);
        // gusts comb the pasture; every kick of the drum is one of them
        float gu=gust(vC.x,x,uTime);{float dd=abs(vC.x-uSr)+a*.35;for(int i=0;i<3;i++){float q=(uKicks[i].x-dd/230.)/.060;gu+=uKicks[i].y*exp(-q*q)*exp(-dd*.0040)*smoothstep(4.,40.,dd)*1.5;}}v=clamp(v+(gu-.45)*.15*(1.-.8*soft)*(.4+.6*t2.b),0.,1.);
        vec3 col=turf(vB,v,hue);
        // rock shows only where nothing can hold on to it
        float up=dot(N,normalize(cross(vR,vT)));float stp=1.-abs(dot(N,vec3(0.,1.,0.)));float cl=smoothstep(1.5,9.,vG+(t2.r-.7)*9.);float rk=max(smoothstep(.62,.80,stp+(t2.r-.72)*.55)*.8,cl*.86);
        float st=texture2D(tG,vec2((u.x+x)*.021,vH*.011)).b,st2=texture2D(tG,vec2((u.x-x)*.055,vH*.034),1.5).b;vec3 rock=mix(vec3(.050,.046,.043),vec3(.27,.245,.21),clamp(st*.8+st2*.5-.2,0.,1.));rock*=.75+.5*t2.r;rock*=mix(vec3(1.),vec3(1.75,1.0,.70),B2.w);rk*=1.-.45*B2.x;rock=mix(rock,col*.70,smoothstep(.40,.95,st2*.7+t2.b*.45+t3.r*.25-vG*.004));col=mix(col,rock,rk);
        // fallen petals and leaves gather under the trees
        vec2 dc=deco(vC.x,x);float gn=mix(t2.r*.75+t3.r*.25,t1.r,f1);float pt=smoothstep(1.02-dc.y*.62,1.10-dc.y*.62,gn+t2.g*.16)*(1.-rk)*smoothstep(0.,.06,dc.y);vec3 lf=mix(vec3(.62,.30,.40),vec3(.72,.26,.035),vB.y);col=mix(col,lf*(.45+.75*mix(t2.g,t1.g,f1)),pt*.80*clamp(vB.x+vB.y,0.,1.));
        // light: low and ahead. The far sides of the hills are in full sun, the near sides are lit through the grass
        vec3 Ls=normalize(uSun+vec3(0.,.34,0.));float nl=dot(N,Ls),wrap=clamp((nl+.25)/1.25,0.,1.);float fs=pow(max(dot(-V,uSun),0.),2.5);float occ=clamp(.62+(tr.a-.5)*2.2*smoothstep(10.,30.,a),.25,1.15)*(1.-.62*dc.x);
        float fr=1.-clamp(dot(N,V),0.,1.);
        vec3 amb=mix(uShade,uSky,clamp(N.y*.5+.5,0.,1.))*2.6;
        vec3 c=col*(amb*occ+uSunC*(wrap*wrap*1.05*(1.-.55*dc.x)+(1.-rk)*fs*(.18+.75*v*v)*(1.-.5*dc.x)));
        c+=turf(vB,1.,hue)*uSunC*pow(fr,3.)*(.05+.40*fs)*(1.-rk)*v*occ;                                       // the bright fringe along every crest
        c*=mix(1.,.86,lane);
        // the bass breathes from the hollows, softly
        c+=col*uSunC*uBass*uBass*.22*uLevel*(1.-lane*.6)*exp(-d*.006);
        // in the night the pasture itself is alight: threads of it wake with the bass and run out with every beat
        if(B2.z>.01){float th=pow(1.-abs(n2(u*.22+vec2(uTime*.10,0.))*2.-1.),9.)+.7*pow(1.-abs(n2(u*.55-vec2(0.,uTime*.16))*2.-1.),12.)*f2;c+=vec3(.03,.62,.66)*B2.z*(1.-rk)*(th*(.20+1.5*uBass)+pow(v,4.)*.20)*exp(-d*.0045);}
        if(B2.x>.01){float gl=step(.9965,h21(floor(u*9.)))*smoothstep(.2,1.,sin(dot(floor(u*9.),vec2(1.7,2.9))+dot(V,vec3(31.,17.,23.))));c+=uSunC*gl*B2.x*f1*1.6;}
        // the rabbit's own light, and rings that run out from every catch and landing
        vec3 L=uRab-vP;float ld=dot(L,L);float rl=uRabI*.60/(1.+ld*.075);c+=(col*.9+vec3(.010,.035,.075))*vec3(.72,1.10,1.10)*rl*(.35+.65*clamp(dot(N,normalize(L)),0.,1.))*1.6;
        for(int i=0;i<4;i++){vec4 o=uOrb[i];vec3 q=o.xyz-vP;float e=dot(q,q);c+=(col+.03)*vec3(.78,1.18,1.20)*o.w*1.8/(1.+e*.13);}
        {float dd=abs(vC.x-uSr)+a*.35,r=0.;for(int i=0;i<3;i++){float q=(uKicks[i].x-dd/230.)/.055;r+=uKicks[i].y*exp(-q*q);}c+=(col*uSunC*1.0)*r*exp(-dd*.0035)*smoothstep(8.,70.,dd)*(.25+v)*mix(1.,.35,lane)*.9;}
        c+=dropGlow(length(vP-cameraPosition))*(.10+.55*v)*(1.-lane*.5);
        for(int i=0;i<4;i++){vec4 r=uRip[i];if(r.z<1.6&&r.z>=0.){float q=length(vec2((vC.x-r.x)*uK,x-r.y)),w=.8+r.z*3.2,rr=r.z*30.*(1.-r.z*.22);float g=exp(-pow((q-rr)/w,2.))*exp(-r.z*2.6)*r.w;c+=(col*2.2+vec3(.05,.12,.2))*g*(.25+.9*v)*.9;}}
        // the burn, and the light it throws on the grass around it
        vec4 pl=vec4(0.);{float g=rel(vC.x,x).g;if(g>-18.&&vC.x<uFront+4.){float ar=smoothstep(0.,40.,uFront-vC.x);c+=(col*1.5+vec3(.006,.016,.018))*vec3(.62,1.08,1.12)*exp(min(g-uCut,0.)*.26)*ar*(1.1+.8*uBeat+1.2*uPulse);if(g>-4.)pl=poolAt(vC.xy,g,V,vT,vR,G,d);}}
        c=mix(c,pl.rgb,pl.a);
        c=aerial(c,vP-cameraPosition,.00135*(1.-.55*pl.a));{vec3 rd=normalize(vP-cameraPosition);c=mix(c,haze(vec3(rd.x,max(rd.y,-.03),rd.z)),smoothstep(470.,850.,vC.x-uSr));}
        c*=1.-uDim*.45;c+=(col*1.1+.012)*vec3(.5,.8,1.2)*(1.-smoothstep(.60,1.,vO))*step(.5,uForm.z)*exp(-d*.010);c=mix(vin,c,gr);gl_FragColor=vec4(c*al,al);}`,transparent:true,depthWrite:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});
    const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=0;this.g.add(mesh);this.groundMesh=mesh}

  // real blades around the run: four to a tuft, some with a flower. Two bands, the near one finer
  blades(n,L,xr,hgt,wid,seed){const P=[],I=[];for(let b=0;b<4;b++){const o=P.length/3;for(const[x,y]of[[-1,0],[1,0],[-1,.5],[1,.5],[0,1]])P.push(x,y,b);I.push(o,o+1,o+2,o+1,o+3,o+2,o+2,o+3,o+4)}{const o=P.length/3;for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]])P.push(x,y,4);I.push(o,o+1,o+2,o,o+2,o+3)}
    const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setIndex(I);const a=new Float32Array(n*4),r=rng(seed);for(let i=0;i<n;i++)a.set([r()*L,r()*2-1,r(),r()],i*4);g.setAttribute('aI',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=n;
    const m=new THREE.ShaderMaterial({uniforms:{...U,uL:{value:L},uXr:{value:xr},uH:{value:hgt},uWd:{value:wid}},side:THREE.DoubleSide,vertexShader:NOISE+RAIL+/*glsl*/`attribute vec4 aI;uniform vec4 uBloom;uniform float uL,uXr,uH,uWd,uNight,uFlow;uniform vec3 uRab,uSun;varying float vLt;varying vec4 vC4;varying vec3 vP;varying vec2 vQ;varying float vFl;uniform sampler2D tGrs;`+TURF+/*glsl*/`
      void main(){float s=uSr-11.+mod(aI.x-uSr,uL),cy=floor((s-aI.x)/uL+.5);vec4 r=fract(aI.wzwz*vec4(1.,7.13,31.7,113.5)+cy*vec4(.37,.61,.83,.19));float xx=fract((aI.y*.5+.5)+cy*.381)*2.-1.;float x=uSpot.x-uXr+mod(xx*uXr-uSpot.x+uXr,2.*uXr);
        vec4 sh=fx(tShape,s);float a=abs(x);gl_Position=vec4(2.,2.,2.,1.);if(rel(s,x).g-uCut>-1.2&&s<uFront-6.)return;float ch=chasm(s,x);float far=(s-uSr)*uK;if(ch>.5||s<2.||s>uN-6.||(sh.z<.6&&a>11.))return;
        B2=fx(tBi2,s);if(r.w<B2.w*.82||r.x<B2.x*.45)return;vec4 k=fx(tKick,s),bi=fx(tBio,s),q=normalize(fx(tQuat,s));vec3 T=qr(q,vec3(0,0,-1)),R=qr(q,vec3(1,0,0)),Up=qr(q,vec3(0,1,0));float g=land(sh,k,bi,s,x);float gw=grown(s,x);if(gw<.42)return;g*=gw*gw*(3.-2.*gw);float up1=smoothstep(.42,.92,gw);up1+=.35*sin(up1*3.14159);
        float bw=(s-uBloom.x)*uK-uBloom.y*150.,bz=smoothstep(8.,-30.,bw)*smoothstep(-4.,6.,(s-uBloom.x)*uK)*uBloom.z;vLt=bz*(.10+.9*exp(-bw*bw*.0016));   // the wave of flowers that a finished figure sends ahead
        float id=position.z,pn=mix(.25,1.75,smoothstep(.36,.74,n2(vec2(s,x)*.12))),ex=r.y-(1.-pn*(.030+.022*bi.x+.022*uFlow+.085*bz+.16*B2.y+.05*B2.z-.05*(B2.x+B2.w))),fl=step(0.,ex);float lane=1.-smoothstep(sh.y*.42,sh.y*.95,a);float h=uH*(.55+.75*fract(r.x*5.3+id*.27))*smoothstep(uXr,uXr*.72,abs(x-uSpot.x))*(1.+.35*bi.y+.25*B2.y-.42*B2.x-.30*B2.w)*smoothstep(uL-11.,uL*.66,s-uSr)*up1;
        float an=r.z*6.28+id*1.9;vec2 off=vec2(cos(an*1.7+r.w*9.),sin(an*1.7+r.w*9.))*(.10+.30*fract(r.w*3.+id*.37))*(uH/.6);vec3 root=place(s+off.y/uK,x+off.x,g-.03);
        float gu=gust(s,x,uTime);for(int i=0;i<3;i++){float dd=abs(s-uSr)+a*.35,z=(uKicks[i].x-dd/230.)/.07;gu+=uKicks[i].y*exp(-z*z)*.9;}
        vec2 lean=vec2(cos(an),sin(an))*.42+vec2(.55*gu,-.75*gu)+vec2(sin(uTime*5.+an*3.+s),cos(uTime*4.+an+s))*.06;vec3 away=root-uRab;float rd=length(away);float pu=smoothstep(4.2,.6,rd);lean+=vec2(dot(away,R),dot(away,T)-1.5)/(rd+.2)*pu*1.8;float bl=dot(lean,lean);
        vec3 view=normalize(root-cameraPosition);vec3 side=normalize(cross(view,Up)+R*.0001);float dc=length(root-cameraPosition);h*=smoothstep(1.2,3.6,dc);float w=uWd*(1.+dc*.026)*(.75+.5*r.x);
        float t=position.y;vec3 p;if(id<3.5){p=root+Up*h*t*(1.-.28*min(bl,1.6)*t)+(R*lean.x+T*lean.y)*h*t*t*.85+side*position.x*w*(1.-t*.55)*(1.-fl*step(id,.5)*.55);vFl=0.;vQ=vec2(position.x,t);}
        else{if(fl<.5)return;float an0=r.z*6.28;vec2 l0=vec2(cos(an0),sin(an0))*.42+vec2(.55*gu,-.75*gu);float h0=uH*(.55+.75*fract(r.x*5.3))*mix(1.,.55,lane)*1.12*smoothstep(uL-11.,uL*.66,s-uSr)*smoothstep(1.2,3.6,dc)*up1;float sz=smoothstep(.75,1.,gw)*smoothstep(0.,.022,ex)*(1.+.7*vLt)*(.040+.026*r.w)*(uH/.6)*(1.+dc*.016);p=place(s,x,g)+Up*h0+(R*l0.x+T*l0.y)*h0*.8+(side*position.x+normalize(cross(side,view))*position.y)*sz;vFl=1.;vQ=position.xy;}
        vec2 uu=vec2(s,x),ub=vec2(uu.x*.8-uu.y*.6,uu.x*.6+uu.y*.8);float v0=.40+(textureLod(tGrs,ub/14.7+.21,3.).r-.72)*.85+(textureLod(tGrs,uu/61.+.63,2.).r-.72)*.62;float hue=clamp(r.z*.55+.25,0.,1.);
        vP=p;float dcy=0.;vec3 cb=turf(bi,clamp(v0-.10,0.,1.),hue),ct=turf(bi,clamp(v0+.42+.12*r.x,0.,1.),hue);ct+=vec3(.02,.55,.60)*B2.z*(.25+1.2*uBass)*step(.45,r.y);vC4=vec4(vFl>.5?(bi.x>.5?mix(vec3(.85,.45,.60),vec3(.95,.85,.90),step(.5,r.x)):bi.y>.5?mix(vec3(.90,.30,.04),vec3(.95,.70,.12),step(.5,r.x)):B2.y>.5?mix(vec3(.50,.26,.88),vec3(.80,.60,1.),r.x):B2.z>.5?vec3(.35,1.5,1.55)*(.7+1.3*uBass):r.x<.5?vec3(.92,.92,.86):r.x<.8?vec3(.95,.74,.10):vec3(.45,.42,.85)):mix(cb,ct,t*t),mix(.62,1.08,t));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader:LIGHT+/*glsl*/`varying vec4 vC4;varying vec3 vP;varying vec2 vQ;varying float vFl,vLt;uniform vec4 uOrb[4];void main(){vec3 V=normalize(cameraPosition-vP);float fs=pow(max(dot(-V,uSun),0.),2.5);if(vFl>.5&&length(vQ)*(1.+.22*cos(atan(vQ.y,vQ.x)*5.))>1.)discard;float t=vC4.a;
        vec3 c=vC4.rgb*(mix(uShade,uSky,.75)*2.6*t+uSunC*(.42*t+fs*t*(.92+.33*vFl)));if(vFl>.5)c+=vC4.rgb*uSky*.6+vec3(.8,.5,.05)*smoothstep(.35,.2,length(vQ))*.5+vec3(.30,.62,1.)*vLt*1.5;
        vec3 L=uRab-vP;c+=(vC4.rgb*.9+.012)*vec3(.72,1.10,1.10)*uRabI*1.0*t/(1.+dot(L,L)*.075);for(int i=0;i<4;i++){vec4 o=uOrb[i];vec3 q=o.xyz-vP;c+=(vC4.rgb+.02)*vec3(.78,1.18,1.20)*o.w*1.8*t/(1.+dot(q,q)*.13);}
        c=aerial(c,vP-cameraPosition,.00135);gl_FragColor=vec4(c*(1.-uDim*.45),1.);}`});
    const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=1;this.g.add(mesh);return mesh}

  // peaks that stand in the sea of cloud: one patch of grid, bent into a different mountain each time
  peakMesh(){const n=46,P=[],I=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)P.push(i/n*2-1,j/n*2-1,0);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;I.push(a,c,b,b,c,d)}
    this.peaks=this.itemMesh(0,-6,/*glsl*/`varying vec3 vP,vN;varying vec4 vI,vB,vB2;varying vec2 vL;
      float ph(vec2 p,vec4 b,float R){float r=length(p*vec2(1.,1.+.35*b.w));float e=max(0.,1.-r);vec2 q=p*R/620.*1.15+b.yz;float t=textureLod(tT,q,1.2).r,t2=textureLod(tT,q*2.7+.3,1.2).r;float c=e*e*(1.6-.6*e);return c*(.62+.80*t)+e*(1.-e)*(t-.36)*1.25+e*smoothstep(0.,.3,e)*(t2-.37)*.22;}
      uniform sampler2D tSpec;void main(){int i=uEnd-gl_InstanceID;vec4 a=it(tIA,i),b=it(tIB,i);float R=a.w,H=b.x;{float eq=textureLod(tSpec,vec2(.02+.30*b.w,.5),0.).r;H*=1.+.03*eq*eq*uLevel;}vec2 p=position.xy;float e=.035;float h=ph(p,b,R),hx=ph(p+vec2(e,0.),b,R),hz=ph(p+vec2(0.,e),b,R);vec3 c=uK*(a.xyz-uCr);{float gw=smoothstep(0.,1.,(uForm.x*1.5-length(c.xz)*.55)/(uForm.y*2.2));c.y-=(1.-gw)*H*1.25;}vP=c+vec3(p.x*R,h*H-H*.06,p.y*R)*uK;vN=normalize(vec3(-(hx-h)*H/(e*R),1.,-(hz-h)*H/(e*R)));vI=vec4(h,H,R,b.w);vL=p*R/620.*1.15+b.yz;float sr=clamp(uSr+dot(a.xyz-uCr,a.xyz-uCr)*0.,0.,uN-2.);vB=fx(tBio,clamp(sr+length(a.xyz-uCr)*.6,0.,uN-2.));vB2=fx(tBi2,clamp(sr+length(a.xyz-uCr)*.6,0.,uN-2.));gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,TURF+'uniform sampler2D tG;\n'+SEA+/*glsl*/`
      varying vec3 vP,vN;varying vec4 vI,vB,vB2;varying vec2 vL;uniform sampler2D tT,tGrs;uniform float uTime;
      void main(){B2=vB2;vec3 V=normalize(cameraPosition-vP);vec4 t=texture2D(tT,vL),t2=texture2D(tT,vL*2.7+.3);vec2 dn=(t.gb-textureLod(tT,vL,2.6).gb)*.50+(t2.gb-textureLod(tT,vL*2.7+.3,2.6).gb)*.30;float kk=vI.y/vI.z*.9;vec3 N=normalize(vN+vec3(-dn.x*kk,0.,-dn.y*kk));
        float g=texture2D(tGrs,vL*9.).r,g2=texture2D(tGrs,vL*31.).r;float v=clamp(.40+(t.a-.5)*1.9+(t2.a-.5)*1.2+(g-.72)*.7+(g2-.72)*.4,0.,1.);vec3 col=turf(vB,v,texture2D(tGrs,vL*4.).g);
        float stp=1.-N.y;float rk=smoothstep(.56,.74,stp+(g-.72)*.5)*.8;vec3 rock=mix(vec3(.06,.055,.05),vec3(.27,.245,.215),clamp(texture2D(tG,vec2(vL.x*7.,vP.y*.012)).b*1.2-.1,0.,1.));col=mix(col,rock,rk*.8);
        vec3 Ls=normalize(uSun+vec3(0.,.34,0.));float w=clamp((dot(N,Ls)+.25)/1.25,0.,1.),fs=pow(max(dot(-V,uSun),0.),2.5);float occ=clamp(.65+(t.a-.5)*2.,.3,1.15);
        vec3 c=col*(mix(uShade,uSky,N.y*.5+.5)*2.6*occ+uSunC*(w*w*1.05+fs*.45*v))+turf(vB,1.,.5)*uSunC*pow(1.-clamp(dot(N,V),0.,1.),3.)*(.05+.30*fs)*v;
        c+=dropGlow(length(vP-cameraPosition))*(.1+.5*v);
        float d=length(vP-cameraPosition);vec3 rd=(vP-cameraPosition)/d,hz=haze(vec3(rd.x,max(rd.y,-.02),rd.z));c=mix(c,hz,1.-exp(-d*.00052));
        float cloudy=texture2D(tG,vP.xz/900.+vec2(uTime*.002,0.)).b;float low=smoothstep(.30+.24*cloudy,.05+.17*cloudy,vI.x);c=mix(c,sea(rd,haze(rd)),low);if(vI.x<.035)discard;gl_FragColor=vec4(c*(1.-uDim*.45),1.);}`);
    const m=this.peaks,g=m.geometry;g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setIndex(I);m.material.transparent=false;m.material.depthWrite=true;m.material.blending=THREE.NoBlending;m.material.side=THREE.FrontSide}

  treeMesh(){this.trees=this.itemMesh(0,6,/*glsl*/`varying vec2 vT0,vQ;varying vec4 vI;varying vec3 vP,vF,vK;varying float vCe,vE;uniform vec3 uSun;
    void main(){int i=uEnd-gl_InstanceID;vec4 a=it(tIA,i),b=it(tIB,i);float s=a.x,x=a.y;vec4 q=normalize(fx(tQuat,s)),sh=fx(tShape,s),k=fx(tKick,s),bi=fx(tBio,s);float g=(land(sh,k,bi,s,x)-chasm(s,x))*smoothstep(.0,1.,grown(s,x));if(a.z>8.)g=0.;vec3 Up=normalize(mix(qr(q,vec3(0,1,0)),vec3(0.,1.,0.),.55)),c=place(s,x,g+a.z);
      vec3 f=normalize(c-cameraPosition),r=normalize(cross(f,Up));float t=position.y*.5+.5,sz=a.w;{float gw=grown(s,x);float up1=smoothstep(.55,1.,gw);sz*=up1*(1.+.18*sin(up1*3.14159));}float gu=gust(s,x,uTime),dd=abs(s-uSr)+abs(x)*.35;for(int j=0;j<3;j++)vK[j]=uKicks[j].x-dd/240.;
      float va=b.x,cx=va>.5&&va<1.5?.356:.5;float fl=b.y>.5?1.:-1.;t*=1.16;vec3 p=c+r*(position.x*.58+(.5-cx)*fl)*sz+Up*(t*sz-.05*sz)+r*(gu*.055+.012*sin(uTime*2.+s))*t*t*sz;
      vT0=vec2(position.x*fl*.58+.5,t);vCe=va;vQ=vec2(position.x,min(t,1.));vP=p;float d=length(c-cameraPosition);vI=vec4(d,fract(a.x*.137+b.y),smoothstep(8.,17.,d)*smoothstep(520.,430.,s-uSr),b.z);
      vec3 grn=mix(vec3(.050,.135,.020),vec3(.13,.235,.035),b.z),pnk=mix(vec3(.88,.35,.49),vec3(.97,.60,.70),b.z),gld=b.z<.4?mix(vec3(.62,.10,.02),vec3(.80,.24,.03),b.z*2.5):mix(vec3(.85,.38,.04),vec3(.95,.62,.10),b.z*1.6-.6);
      float w=b.w;vE=w>4.5&&w<5.5?1.:0.;vF=w<.5?grn:w<1.5?pnk:w<2.5?gld:w<3.5?mix(vec3(.62,.72,.84),vec3(.90,.95,1.0),b.z):w<4.5?mix(vec3(.34,.20,.62),vec3(.62,.44,.88),b.z):w<5.5?mix(vec3(.02,.20,.24),vec3(.05,.34,.36),b.z):mix(vec3(.13,.13,.035),vec3(.24,.19,.06),b.z);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,/*glsl*/`
    uniform sampler2D tTree,tTreeA;varying vec2 vT0,vQ;varying vec4 vI;varying vec3 vP,vF,vK;varying float vCe,vE;uniform vec4 uOrb[4];uniform vec2 uKicks[3];uniform float uBass,uLevel,uTime;
    void main(){vec2 q0=vT0;float cm=smoothstep(.30,.58,q0.y+abs(q0.x-.5)*.35),id=vI.y*61.;float na=n2(q0*3.3+id),nb=n2(q0*7.7+id+vec2(uTime*.35,-uTime*.22)),nc=n2(q0.yx*6.1+id+uTime*.3);float sw=.05*uBass;for(int j=0;j<3;j++){float u=(vK[j]-na*.24)/.85;if(u>0.&&u<1.)sw+=uKicks[j].y*pow(u,.45)*(1.-u)*(1.-u)*1.7*.085;}sw=min(sw*uLevel*(.35+1.2*na),.115)*cm;
      vec2 cc=vec2(.5,.60);q0=cc+(q0-cc)*vec2(1.-sw*1.25,1.-sw*.62)+(vec2(nb,nc)-.5)*(.010+.10*sw)*cm;if(q0.x<.004||q0.x>.996||q0.y<.004||q0.y>.996)discard;float eg=min(min(q0.x,1.-q0.x),1.-q0.y);float ce=floor(vCe+.5);vec2 vU=(vec2(mod(ce,2.),floor(ce*.5))+vec2(q0.x,1.-q0.y))*.5;vec3 m=texture2D(tTreeA,vU).rgb;float al=smoothstep(.22,.62,m.r)*vI.z*mix(1.,smoothstep(.0,.05,eg-.03*nb),cm);if(al<.01)discard;vec3 t=texture2D(tTree,vU).rgb;t*=t*.55+.45;vec3 rd=normalize(vP-cameraPosition);float fs=pow(max(dot(rd,uSun),0.),2.);float tr=step(.5,m.g);
      vec3 al0=mix(vF*(.82+.36*m.b),vec3(.085,.062,.050),m.g);
      vec3 c=al0*(mix(uShade,uSky,.35+.65*vQ.y)*3.0*(.25+.95*t.b)+uSunC*(t.r*.62+t.g*(.25+1.25*fs)*(1.-m.g)));
      c+=vE*(1.-m.g)*(vec3(.05,.80,.86)*(.16+1.1*uBass+2.6*sw)*t.b*t.b+vec3(.5,1.1,1.1)*pow(nb,6.)*(.4+uBass));
      c+=al0*uSunC*zap(vI.y)*(.4+t.b)*.8*(1.-m.g);                                                                     // the snare shakes light out of the crowns
      vec3 L=uRab-vP;c+=(al0+.01)*vec3(.72,1.10,1.10)*uRabI*1.1/(1.+dot(L,L)*.045)*(.3+t.b);for(int i=0;i<4;i++){vec4 o=uOrb[i];vec3 q=o.xyz-vP;c+=(al0+.01)*vec3(.78,1.18,1.20)*o.w*1.4/(1.+dot(q,q)*.10);}
      c+=dropGlow(length(vP-cameraPosition))*(.15+.5*t.b)*al0*2.;c=aerial(c,vP-cameraPosition,.00135)*(1.-uDim*.45);gl_FragColor=vec4(c*al,al);}`)}

  // what drifts in the air: blossom, leaves, seeds; after dark, fireflies
  petals(N){const L=96,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);const a=new Float32Array(N*4),r=rng(5);for(let i=0;i<N;i++)a.set([r()*L,(r()*2-1),r(),r()],i*4);g.setAttribute('aI',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=N;
    const m=new THREE.ShaderMaterial({uniforms:{...U},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,vertexShader:RAIL+/*glsl*/`attribute vec4 aI;uniform float uNight,uSpeed;uniform vec3 uRab;varying vec2 vQ;varying vec4 vC4;varying float vE,vLn;varying vec3 vP;
      void main(){float L=${L}.;float s=uSr-6.+mod(aI.x-uSr-uTime*1.5,L);float w=aI.w*6.283;float x=sign(aI.y)*pow(abs(aI.y),1.2)*30.+sin(uTime*.9+w*3.)*1.6;vec4 bi=fx(tBio,s),sh=fx(tShape,s),b2=fx(tBi2,s);float am=max(max(max(bi.x,bi.y),max(b2.x,b2.y*.7)),max(.16,uNight*.75));if(uForm.z>.5&&grown(s,x)<.9){gl_Position=vec4(2.,2.,2.,1.);return;}gl_Position=vec4(2.,2.,2.,1.);if(fract(aI.w*7.7+aI.z*3.3)>am)return;
        float h=mod(aI.z*17.-uTime*(1.1+.8*aI.w)*(1.-uNight),17.);if(uNight>.5)h=.5+aI.z*aI.z*7.+sin(uTime*.7+w)*.6;h+=pipe(sh,vec4(0.),min(abs(x),14.));vec3 p=place(s,x,h);vec3 aw=p-uRab;float rd=length(aw);p+=aw/(rd+.3)*smoothstep(5.,.5,rd)*2.2;
        float t1=uTime*(2.2+2.*aI.w)+w,t2=uTime*(1.7+1.4*aI.z)+w*2.;vec3 e1=vec3(cos(t1),sin(t1)*.4,sin(t1)*.9),e2=vec3(-sin(t2)*.5,cos(t2),.5*sin(t1+t2));float sz=mix(.085,.115,bi.y)*(.7+.6*aI.z);vec3 q=p;vec4 c=viewMatrix*vec4(p,1.);float d=-c.z;
        if(uNight>.5){float tw=.5+.5*sin(uTime*(1.+2.*aI.w)+w*5.);c.xy+=position.xy*(.16+.004*d);vC4=vec4(mix(vec3(.95,1.,.35),vec3(.35,1.2,1.25),step(.4,aI.z))*tw*tw*1.8,0.);vE=1.;}else{q=p+(e1*position.x+e2*position.y*.72)*sz*(1.+d*.012);c=viewMatrix*vec4(q,1.);vec3 pk=mix(vec3(.93,.58,.69),vec3(.98,.80,.86),aI.z),lv=aI.z<.45?vec3(.86,.24,.03):vec3(.94,.60,.08),wh=vec3(.9,.92,.85);if(b2.x>.4)sz*=.62;vC4=vec4(bi.y>.5?lv:bi.x>.25?pk:b2.y>.4?mix(vec3(.58,.36,.90),vec3(.82,.66,1.),aI.z):b2.w>.4?vec3(.95,.70,.42):wh,1.);vE=0.;}
        vP=q;vLn=abs(normalize(cross(e1,e2)).z);vQ=position.xy;vC4*=smoothstep(L-8.,L-30.,s-uSr)*smoothstep(1.2,4.,d);gl_Position=d<.4?vec4(2.):projectionMatrix*c;}`,
      fragmentShader:LIGHT+/*glsl*/`varying vec2 vQ;varying vec4 vC4;varying float vE,vLn;varying vec3 vP;void main(){float r=length(vQ);if(r>1.)discard;if(vE>.5){gl_FragColor=vec4(vC4.rgb*(exp(-r*r*18.)*2.+.25*exp(-r*r*4.)*(1.-r)),0.);return;}float n=1.-smoothstep(.75,1.,r+.25*smoothstep(.25,0.,abs(vQ.x))*smoothstep(.5,1.,vQ.y));vec3 rd=normalize(vP-cameraPosition);float fs=pow(max(dot(rd,uSun),0.),2.);vec3 c=vC4.rgb*(uSky*2.4+uSunC*(.35+.8*fs+.3*vLn));gl_FragColor=vec4(c*n*(1.-uDim*.3),n*vC4.a);}`});
    const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=8;this.g.add(mesh);return mesh}

  // items live in small textures; each frame draws only the slice around the rabbit, far to near
  itemMesh(max,order,vs,fs){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);g.instanceCount=0;
    const u={tIA:{value:null},tIB:{value:null},uEnd:{value:0}};const m=new THREE.ShaderMaterial({uniforms:{...U,...u},transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,side:THREE.DoubleSide,
      vertexShader:RAIL+`uniform highp sampler2D tIA,tIB;uniform int uEnd;uniform float uLevel;vec4 it(highp sampler2D t,int i){return texelFetch(t,ivec2(i&255,i>>8),0);}
      vec2 atlasUV(float k,vec2 q,float fl){q.x*=fl;vec2 u=q*.5+.5;u.y=1.-u.y;u=clamp(u,.004,.996);if(k<1.5)return vec2((k+u.x)*.5,u.y*.5);if(k<3.5)return vec2((k-2.+u.x)*.5,.5+u.y*.25);return vec2((k-4.+u.x)*.25,.75+u.y*.25);}`+vs,fragmentShader:NOISE+LIGHT+fs});
    const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=order;this.g.add(mesh);mesh.u=u;return mesh}
  static pack(mesh,A){A.sort((p,q)=>p.s-q.s);const rows=Math.max(1,Math.ceil(A.length/256)),a=new Float32Array(256*rows*4),b=new Float32Array(256*rows*4);A.forEach((o,i)=>{a.set(o.a,i*4);b.set(o.b,i*4)});
    const mk=d=>{const t=new THREE.DataTexture(d,256,rows,THREE.RGBAFormat,THREE.FloatType);t.needsUpdate=true;return t};mesh.u.tIA.value?.dispose();mesh.u.tIB.value?.dispose();mesh.u.tIA.value=mk(a);mesh.u.tIB.value=mk(b);mesh.S=Float32Array.from(A,o=>o.s)}
  static slice(mesh,s0,s1){const S=mesh.S;const f=v=>{let a=0,b=S.length;while(a<b){const m=(a+b)>>1;if(S[m]<v)a=m+1;else b=m}return a};const i0=f(s0),i1=f(s1);mesh.u.uEnd.value=i1-1;mesh.geometry.instanceCount=i1-i0;mesh.visible=i1>i0}

  puffMesh(){this.puffs=this.itemMesh(0,5,/*glsl*/`varying vec2 vU;varying vec4 vI;varying vec3 vP;varying float vHt,vId,vHp;
    void main(){int i=uEnd-gl_InstanceID;vec4 a=it(tIA,i),b=it(tIB,i);float s=a.x,x=a.y,z=a.w*smoothstep(.5,1.,grown(a.x,a.y));vec4 q=normalize(fx(tQuat,s)),sh=fx(tShape,s),k=fx(tKick,s),bi=fx(tBio,s);float ch=chasm(s,x),g=land(sh,k,bi,s,x)-ch;float dr=b.z*sin(uTime*.25+b.y*20.)*.6;
      float hop=0.,sq=0.,dk=abs(s-uSr)+abs(x)*.35;for(int j=0;j<3;j++){float u=(uKicks[j].x-dk/290.)/.42;if(u>0.&&u<1.)hop=max(hop,sin(3.14159*pow(u,.8))*uKicks[j].y);float e=(u-1.12)/.16;sq=max(sq,exp(-e*e)*uKicks[j].y);}{float sd=smoothstep(8.,12.,abs(x));hop*=uLevel*sd;sq*=uLevel*sd;}vId=fract(a.x*.1373+b.y);
      vec3 c=uK*(fx(tPos,s).xyz-uCr)+qr(q,vec3(x+dr,g+a.z,0.));vec3 vc=(viewMatrix*vec4(c,1.)).xyz;vec3 Up=(viewMatrix*vec4(qr(q,vec3(0,1,0)),0.)).xyz,Rt=(viewMatrix*vec4(qr(q,vec3(1,0,0)),0.)).xyz;
      vec2 uy=normalize(Up.xy+vec2(0.,1e-4));float rot=b.w;mat2 M=mat2(uy.y,-uy.x,uy.x,uy.y);vec2 gs=vec2(1.+hop*.045,1.+hop*.06);vHp=hop;float gd=smoothstep(z*.75,z*.40,a.z);vec2 o=M*((position.xy*gs+vec2(0.,(gs.y-1.)*.62*gd))*z);vc.xy+=o;
      vHt=a.z+dot(vec3(o,0.),Up)-(land(sh,k,bi,s,x+dot(vec3(o,0.),Rt)*.7)-ch-g);vU=atlasUV(b.x,position.xy,b.y>.5?1.:-1.);vP=(inverse(viewMatrix)*vec4(vc,1.)).xyz;vI=vec4(z,s,length(vc),b.z);gl_Position=projectionMatrix*vec4(vc,1.);}`,/*glsl*/`
    uniform sampler2D tCloud,tCloudA;varying vec2 vU;varying vec4 vI;varying vec3 vP;varying float vHt,vId,vHp;uniform float uBass,uTime;
    void main(){float al=texture2D(tCloudA,vU).r;{float nz=n2(vU*22.+vId*40.+uTime*.12);al=clamp(pow(al,1.-.62*clamp(vHp,0.,1.)*nz)*(1.+.25*vHp*nz),0.,1.);}al*=smoothstep(-.12*vI.x,.42*vI.x,vHt)*smoothstep(6.,17.,vI.z)*smoothstep(430.,330.,vI.z);if(al<.004)discard;vec3 t=texture2D(tCloud,vU).rgb;t=pow(t,vec3(1.25));
      vec3 rd=normalize(vP-cameraPosition);float fs=pow(max(dot(rd,uSun),0.),3.);
      vec3 c=mix(uShade*.9,uSky*1.05,t.b)*(.45+.75*t.b)+uSunC*t.r*.13+uSunC*t.g*(.20+.95*fs);
      c+=uSunC*pow(1.-al,2.)*al*(.25+1.6*fs);                                     // thin edges take the light
      vec3 L=uRab-vP;c+=vec3(.75,.73,.68)*uRabI/(1.+dot(L,L)*.03)*(.35+.5*t.r)*.8;c+=mix(vec3(.25,.55,1.),uSunC,.35)*zap(vId)*t.b*al*.85+dropGlow(length(vP-cameraPosition))*(.3+.7*t.r);
      c=aerial(c,vP-cameraPosition,.0021)*(1.-uDim*.45);gl_FragColor=vec4(c*al,al);}`)}

  farMesh(){this.far=this.itemMesh(0,-5,/*glsl*/`uniform sampler2D tSpec;varying vec2 vU,vQ;varying float vD,vY,vId;varying vec3 vP;
    void main(){int i=uEnd-gl_InstanceID;vec4 a=it(tIA,i),b=it(tIB,i);vec3 c=uK*(a.xyz-uCr);vec3 f=c-cameraPosition;vec3 r=normalize(cross(vec3(f.x,0.,f.z),vec3(0,1,0)));vec2 sz=vec2(a.w,a.w*(b.x>1.5?.5:1.))*uK;{float eq=textureLod(tSpec,vec2(.03+.72*fract(a.x*.0713+a.z*.0371+b.y),.5),0.).r;sz.y*=1.+(b.x>1.5?.10:.06)*eq*eq*uLevel;}

      vec3 p=c+r*position.x*sz.x+vec3(0,1,0)*(position.y*.5+.5)*2.*sz.y;vU=atlasUV(b.x,position.xy,b.y>.5?1.:-1.);vP=p;vD=length(f);vY=position.y*.5+.5;vQ=position.xy;vId=fract(a.x*.0713+a.z*.0371+b.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,/*glsl*/`
    uniform sampler2D tCloud,tCloudA;varying vec2 vU,vQ;varying float vD,vY,vId;varying vec3 vP;uniform float uBass,uBuild;
    void main(){float al=texture2D(tCloudA,vU).r*smoothstep(0.,.16,vY);al*=smoothstep(3000.,2400.,vD)*smoothstep(90.,190.,vD);if(al<.004)discard;vec3 t=pow(texture2D(tCloud,vU).rgb,vec3(1.3));vec3 rd=normalize(vP-cameraPosition);float mu=max(dot(rd,uSun),0.);float fs=pow(mu,4.);
      vec3 c=mix(uShade*.8,uSky*.95,t.b)*(.4+.75*t.b)+uSunC*t.r*.26+uSunC*t.g*(.16+.95*fs);c+=uSunC*pow(1.-al,1.5)*al*(.3+1.9*fs);
      c=mix(c,uSky*.75,(1.-vY)*(1.-vY)*.5);
      // lightning without thunder: the snare flashes deep inside some of the towers
      {vec2 o=vec2(fract(vId*13.7)-.5,fract(vId*5.3)*.7-.55);float g=exp(-dot(vQ-o,vQ-o)*3.2);c+=mix(vec3(.22,.52,1.),uSunC,.45)*zap(vId)*g*(.35+1.1*t.b)*1.9;}
      c+=dropGlow(length(vP-cameraPosition))*(.25+t.r+t.g);
      float d=length(vP-cameraPosition);vec3 hz=haze(vec3(rd.x,max(rd.y,-.02),rd.z));c=mix(c,hz,1.-exp(-d*.00062));gl_FragColor=vec4(c*al*(1.-uDim*.45),al);}`);this.far.material.depthTest=true}

  scatter(c){const r=rng(21),P=[],F=[],E=[],M=[],a=[0,0,0,0],bi=[0,0,0,0];
    const b2=[0,0,0,0],kind=(s,b,k)=>{c.get4(c.bi2,s,b2);const q=k();let z=0;for(const[w,n]of[[b[0],1],[b[1],2],[b2[0],3],[b2[1],4],[b2[2],5],[b2[3],6]]){z+=w;if(q<z)return n}return 0};
    const inGap=(s,m=0)=>{for(const q of[s-m,s,s+m])if(c.pos[clamp(Math.floor(q),0,c.N-1)*4+3]>1)return true;return false},pf=()=>4+Math.floor(r()*4);
    // ---- trees. Blossom stands close to the way, sometimes on both sides like a street; in the meadow a few old ones keep watch
    const tree=(s,x,sz)=>{const b=c.get4(c.bio,s,bi),W=c.get4(c.shape,s,a)[1];if(a[2]<.75||c.standAt(s)>.12||inGap(s,12)||Math.abs(x)<W*.98+sz*.10&&!(Math.abs(x)>15&&c.burn(s,x)<-7&&c.burn(s+14,x)<-7&&c.burn(s-14,x)<-7)||s<14||s>c.N-60)return;const w=kind(s,b,r);if(w===6&&r()<.72)return;E.push({s,a:[s,x,-.12*sz,sz],b:[Math.floor(r()*4),r(),r(),w],x,sz,w})};
    const street=[];for(const m of c.plan.keys)if(m.type==='wall'&&m.v[1]>1.5)street.push([c.s(m.t),c.s(m.t+3.6*c.song.beat)]);
    // the measure of the song stands beside the way: a small cloud on either side for every beat, a pair of trees where a bar begins
    {const B=c.song.beat;for(let q=0;c.song.t0+q*B<c.end0-.2;q+=.5){const t=c.song.t0+q*B,s=c.s(t),one=q%4===0,f=c.flightAt(t);c.get4(c.shape,s,a);const W=a[1],up=c.standAt(s)>.12;for(const sd of[-1,1]){const z=(one?7.6:q%1?3.6:5.4)+r()*1.6;if(f&&q%1)continue;
        if(f&&inGap(s))P.push({s,a:[s,sd*(12+r()*4),c.base(t)+c.gapAt(s)-1.5-r()*3,z*.72],b:[pf(),r(),.25,0]});
        else if(!inGap(s)&&!up){if(q%2<1)P.push({s,a:[s,sd*(a[2]<.75?11.5+z*.3:W*.90+.6+z*.42+r()*1.2),z*.52,z],b:[pf(),r(),.1,0]});if(q%4===0&&a[2]>.75){const y=7+r()*8;P.push({s:s+3,a:[s+3,sd*(W*1.05+13+r()*30),y*.50,y],b:[pf(),r(),.2,0]})}}
        if(one&&!inGap(s,14)&&!up)tree(s+1.5,sd*(W*1.03+z*.6+3.4),10+r()*4)}}}
    for(let s=20;s<c.N-60;s+=4.2){const b=c.get4(c.bio,s,bi),dens=(c.get4(c.bi2,s,b2),.10+.55*b[0]+.46*b[1]+.30*b2[0]+.40*b2[1]+.44*b2[2]),W=c.get4(c.shape,s,a)[1];const st=street.some(q=>s>q[0]&&s<q[1]);
      if(st&&b[0]+b[1]+b2[1]+b2[2]>.4){for(const sd of[-1,1])if(r()<.80)tree(s+r()*3,sd*(W*(1.02+r()*.22)),11+r()*5)}
      if(r()<dens)tree(s+r()*4,(r()<.5?-1:1)*(W*1.06+Math.pow(r(),1.6)*30),8+r()*7);if(r()<dens*.9)tree(s+r()*4,(r()<.5?-1:1)*(W*1.4+18+r()*70),9+r()*8);
      if(r()<.30)tree(s+r()*4,(r()<.5?-1:1)*(16+r()*28),7+r()*6);
      if(r()<.05){const sd=r()<.5?-1:1,x0=W*1.5+r()*50,n=3+Math.floor(r()*5);for(let i=0;i<n;i++)tree(s+(r()*2-1)*13,sd*(x0+(r()*2-1)*10),7+r()*8)}}
    {const rn=rng(91);for(const R of c.roads)for(let q=R.s0+14+rn()*20;q<R.s1-14;q+=16+rn()*34){const b=c.get4(c.bio,q,bi),sd=rn()<.5?-1:1,w=kind(q,b,rn)||(rn()<.12?1:0),sz=6+rn()*5,x=R.x+sd*(R.w*.86);E.push({s:q,a:[q,x,R.h(q)-.05*sz,sz],b:[Math.floor(rn()*4),rn(),rn(),w],x,sz,w})}
      for(const A of c.ascents){const s0=c.s(A.t0)-40,s1=c.s(A.te)+60;for(let q=s0;q<s1;q+=12){const sd=rn()<.5?-1:1,z=7+rn()*17,y=10+rn()*(A.Y[A.top]+16);P.push({s:q,a:[q,sd*(34+z+rn()*rn()*95),y,z],b:[pf(),rn(),1.4,0]})}}}
    // ---- shade and fallen blossom under them, painted into a map of the land (2 m a point)
    {const rows=Math.ceil(c.N/2/16)+2,D=this.D=new Uint8Array(1024*rows*2);for(const t of E){if(t.a[2]>8)continue;const R=t.sz*.46,q=(cs,cx,rs,rx,ch,v)=>{for(let i=Math.floor((cs-rs)/2);i<=(cs+rs)/2;i++){if(i<0||i>=c.N/2)continue;for(let j=Math.floor((cx-rx)/2+32);j<=(cx+rx)/2+32;j++){if(j<0||j>63)continue;const u=(i*2+1-cs)/rs,w=(j*2-63-cx)/rx,d=u*u+w*w;if(d<1){const o=((i>>4)*1024+64*(i&15)+j)*2+ch;D[o]=Math.min(255,D[o]+v*(1-d)*255)}}}};q(t.s-R*1.3,t.x,R*1.9,R*1.05,0,.85);if(t.w===1||t.w===2)q(t.s-1,t.x,t.sz*1.0,t.sz*.95,1,.95)}
      U.tDeco.value?.dispose();const tx=new THREE.DataTexture(D,1024,rows,THREE.RGFormat,THREE.UnsignedByteType);tx.unpackAlignment=1;tx.needsUpdate=true;U.tDeco.value=tx}
    // ---- small clouds: islands in the chasms, and a few that rest against the slopes
    for(let s=20;s<c.N-20;s+=2.6){const sh=c.get4(c.shape,s,a),z=sh[2],W=sh[1];const side=r()<.5?-1:1,u=r();
      if(inGap(s)){if(u<.34){const q=7+r()*11;P.push({s,a:[s,(r()*2-1)*70,115-18-r()*48,q],b:[pf(),r(),1.2,0]})}continue}
      if(z<.55){if(u<.22)P.push({s,a:[s,side*(17+r()*26),-14+r()*10,6+r()*9],b:[pf(),r(),1,0]});continue}
      if(u<.055){const q=6+r()*9;P.push({s,a:[s,side*(34+r()*70),4+r()*16,q],b:[pf(),r(),1.6,0]})}}
    for(const[g0,g1]of c.gaps)for(const e of[g0+3,Math.min(c.N-9,g1)-3])for(let i=0;i<9;i++){const q=4+r()*7,s1=clamp(e+(r()*2-1)*7,1,c.N-4);P.push({s:s1,a:[s1,(r()<.5?-1:1)*(14+r()*46),c.gapAt(s1)-q*(.8+r()*2.4),q],b:[pf(),r(),.3,0]})}
    // ---- peaks and banks of cloud, kept clear of every other part of the run
    const pts=[];for(let i=0;i<c.N;i+=24)pts.push([c.pos[i*4],c.pos[i*4+1],c.pos[i*4+2]]);
    const clear=(x,y,z,R,top)=>pts.every(p=>{const d=Math.hypot(p[0]-x,p[2]-z);return d>R||p[1]>y+top*1.05});
    const f={};const at=(s,lat,dy)=>{c.frame(Math.min(s,c.N-3),f);const l=Math.hypot(f.R[0],f.R[2])||1;return[f.p[0]+f.R[0]/l*lat,f.p[1]+dy,f.p[2]+f.R[2]/l*lat]};
    const put=(s,lat,dy,sz,kind)=>{const[x,y,z]=at(s,lat,dy);const w=sz*(kind<2?.86:.92),h=sz*(kind<2?1.8:.85);if(clear(x,y,z,w+70,h))F.push({s,a:[x,y,z,sz],b:[kind,r(),0,0]})};
    const mount=(s,x,y,z,R,H)=>{if(pts.every(p=>{const d=Math.hypot(p[0]-x,p[2]-z);return d>R*.82+80||p[1]>y+H*1.25*Math.max(0,1-d/R)+30}))M.push({s,a:[x,y,z,R],b:[H,r(),r(),r()]})};
    for(let s=0;s<c.len+300;s+=118){const sd=r()<.5?-1:1;if(r()<.75){const R=240+r()*360;const p=at(s,sd*(R*.75+190+r()*520),-150-r()*60);mount(s,...p,R,R*(.50+r()*.42))}if(r()<.45){const R=130+r()*150,p=at(s,-sd*(R*.85+170+r()*240),-130-r()*50);mount(s,...p,R,R*(.62+r()*.45))}
      put(s,sd*(170+r()*420),-100-r()*70,60+r()*90,2+Math.floor(r()*2));if(r()<.5)put(s,-sd*(150+r()*260),-80-r()*40,40+r()*50,2+Math.floor(r()*2));if(r()<.40)put(s,sd*(420+r()*900),-160-r()*90,150+r()*230,Math.floor(r()*2))}
    // beyond the finish the world goes on
    c.frame(c.N-3,f);for(let i=0;i<34;i++){const d=200+r()*2300,l=(r()*2-1)*1500;const x=f.p[0]+f.T[0]*d+f.R[0]*l,z=f.p[2]+f.T[2]*d+f.R[2]*l,k=r()<.5?Math.floor(r()*2):2+Math.floor(r()*2),sz=k<2?140+r()*260:80+r()*120;if(clear(x,f.p[1]-140,z,sz+70,sz*1.8))F.push({s:c.len+d,a:[x,f.p[1]-130-r()*90,z,sz],b:[k,r(),0,0]});if(i%3===0&&Math.abs(l)>450){const R=260+r()*380;mount(c.len+d,x+f.R[0]*(l<0?-260:260),f.p[1]-190,z+f.R[2]*(l<0?-260:260),R,R*(.6+r()*.5))}}
    World.pack(this.puffs,P);World.pack(this.far,F);World.pack(this.trees,E);World.pack(this.peaks,M)}

  // white birds that sit in the grass and burst into the air as you come near
  birds(){const PER=22,G=250,g=new THREE.InstancedBufferGeometry(),P=[],I=[];const st=[-1,-.5,-.12,.12,.5,1];st.forEach(u=>P.push(u,0,0,u,1,0));for(let i=0;i<5;i++){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setIndex(I);g.instanceCount=PER*2;
    const m=new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,vertexShader:NOISE+RAIL+/*glsl*/`varying vec3 vP,vN;varying float vU;void main(){int i=gl_InstanceID;float gi=floor((uSr+40.)/${G}.)+float(i/${PER}),id=float(i%${PER});vec4 r=fract(sin(vec4(1.7,3.1,5.9,8.3)*(gi*13.7+id*3.37+1.))*vec4(4375.5,2241.7,9137.3,6113.9));float gr=h11(gi*3.3);
        float s0=gi*${G}.+60.+gr*110.+(r.x-.5)*26.,sd=fract(gr*7.)<.5?-1.:1.;gl_Position=vec4(2.,2.,2.,1.);if(gi<0.||s0>uN-90.)return;vec4 sh=fx(tShape,s0);float x0=sd*(sh.y*.85+3.+r.y*15.);if(chasm(s0,x0)>.5||grown(s0,x0)<.95)return;
        float go=(uSr-(s0-46.-r.z*20.))*uK/46.,a=max(go,0.);if(a>5.)return;float up=1.-exp(-a*2.2);float v=27.+7.*r.w;float ds=(a-(1.-exp(-a*3.))/3.)*v,x=x0-sd*(a*a*(1.6+2.2*r.z))+sin(a*2.+r.x*6.)*1.1*up,s=s0+ds/uK;if(s>uN-6.)return;
        vec4 k=fx(tKick,s0),bi=fx(tBio,s0),q=normalize(fx(tQuat,s));float g0=land(sh,k,bi,s0,x0);float h=g0+.25+up*(3.+4.5*r.y)+a*(1.2+1.6*r.w)-.4*a*a*r.x;vec3 c=place(s,x,h);
        vec3 T=qr(q,vec3(0,0,-1)),R=qr(q,vec3(1,0,0)),Up=qr(q,vec3(0,1,0));float bank=-sd*min(a*.35,.7)+.3*sin(a*2.+r.x*6.);vec3 Rb=normalize(R*cos(bank)-Up*sin(bank)),Ub=normalize(Up*cos(bank)+R*sin(bank)),Tb=normalize(T+Up*(.8*exp(-a*1.5)*step(.001,a))-R*sd*min(a*.10,.35));
        float u=position.x,au=abs(u),f=a>0.?1.:0.;float ph=a*(30.-7.*min(a,2.))+r.x*6.,gl=smoothstep(1.6,2.6,a)*(.5+.5*sin(a*1.7+r.y*9.));float A=mix(1.05,.18,gl);float w1=mix(1.35,A*sin(ph)+.12,f),w2=mix(1.35,A*1.15*sin(ph-.9)+.05,f);float in1=min(au,.5),o1=max(au-.5,0.);vec2 wy=vec2(cos(w1),sin(w1))*in1+vec2(cos(w2),sin(w2))*o1;
        float body=smoothstep(.2,.0,au);float ch=mix(.44,.05,pow(au,1.3))+body*.55;float sw=au*au*.42;float z=position.y>.5?-(ch*.5+sw)-body*.18:ch*.5-sw;vec3 p=c+(Rb*sign(u)*wy.x+Ub*wy.y+Tb*z)*1.2;if(length(c-cameraPosition)<5.)return;vN=normalize(Ub+Rb*sign(u)*-.6*sin(w1));vU=au;vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader:LIGHT+/*glsl*/`varying vec3 vP,vN;varying float vU;void main(){vec3 rd=normalize(vP-cameraPosition);float fs=pow(max(dot(rd,uSun),0.),2.);vec3 al=mix(vec3(.92,.94,.97),vec3(.34,.37,.44),smoothstep(.80,.98,vU));vec3 c=al*(uSky*2.6*(.75+.25*vN.y)+uSunC*(.34+.55*max(dot(normalize(vN),uSun),0.)+.5*fs));gl_FragColor=vec4(aerial(c,vP-cameraPosition,.00135)*(1.-uDim*.4),1.);}`});
    const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=2;this.g.add(mesh);this.birdMesh=mesh}

  // light dust that hangs in the air and turns into streaks with speed
  streaks(){const N=240,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,0,0,1,0,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);const a=new Float32Array(N*4),r=rng(3);for(let i=0;i<N;i++){const an=r()*Math.PI,R=5+r()*r()*34;a.set([r()*150,Math.cos(an)*R,1+Math.sin(an)*R*.75,r()],i*4)}g.setAttribute('aI',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=N;
    const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,vertexShader:RAIL+`attribute vec4 aI;uniform float uSpeed;varying vec2 vQ;varying float vA;
      void main(){float s=uSr-12.+mod(aI.x-uSr*(.96+.0*aI.w),150.);float x=aI.y+sin(uTime*.5+aI.w*30.)*.7,h=aI.z+sin(uTime*.7+aI.w*50.)*.5;float len=.05+uSpeed*uSpeed*1.7;vec4 sh=fx(tShape,s);h+=pipe(sh,vec4(0.),min(abs(x),14.));
        vec3 A=place(s,x,h),B=place(s+len,x,h);vec4 a=viewMatrix*vec4(A,1.),b=viewMatrix*vec4(B,1.);vec4 c=mix(a,b,position.y);vec2 d=b.xy/-b.z-a.xy/-a.z;vec2 n=normalize(vec2(-d.y,d.x)+1e-5);float w=.034+.016*aI.w;c.xy+=n*position.x*w;c.xy+=normalize(d+1e-5)*(position.y-.5)*w*2.;
        vQ=vec2(position.x,position.y*2.-1.);vA=smoothstep(140.,70.,-c.z)*smoothstep(3.,16.,-c.z)*(.35+.65*aI.w)*(.5+.5*uSpeed);gl_Position=c.z>-.4?vec4(2.):projectionMatrix*c;}`,
      fragmentShader:`varying vec2 vQ;varying float vA;void main(){float r=max(0.,1.-vQ.x*vQ.x)*smoothstep(1.,.2,abs(vQ.y));gl_FragColor=vec4(vec3(.62,.84,1.)*r*r*vA*.5,1.);}`});
    const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=8;this.g.add(mesh);this.streakMesh=mesh}

  // on a slow machine the grass thins out before the picture gets coarse
  thin(k){for(const m of[this.near,this.mid,this.petal])m.geometry.instanceCount=Math.max(700,Math.round(m.geometry.instanceCount*k))}
  update(s){this.uBase.value=Math.floor(s/6)*6;World.slice(this.puffs,s-9,s+420);World.slice(this.far,s-160,s+2900);World.slice(this.trees,s-12,s+520);World.slice(this.peaks,s-260,s+2300)}
}

// ---- the light of each part of the song
const C=(...v)=>v;
export const MOODS={
  void:{zen:C(.0005,.0012,.004),mid:C(.0008,.002,.007),hor:C(.0012,.0035,.012),sun:C(.0,.0,.0),shade:C(.001,.002,.005),sky:C(.002,.004,.010),stars:.0,disc:.215,night:1},
  dawn:{zen:C(.020,.066,.23),mid:C(.095,.205,.44),hor:C(.56,.50,.50),sun:C(1.55,1.15,.78),shade:C(.030,.050,.085),sky:C(.110,.165,.270),stars:.25,disc:0.215,night:0},
  morning:{zen:C(.016,.085,.34),mid:C(.060,.225,.60),hor:C(.40,.58,.78),sun:C(1.72,1.48,1.08),shade:C(.028,.056,.095),sky:C(.125,.210,.350),stars:0,disc:0.235,night:0},
  rise:{zen:C(.026,.085,.28),mid:C(.11,.24,.50),hor:C(.62,.56,.58),sun:C(1.65,1.28,.90),shade:C(.034,.056,.095),sky:C(.135,.200,.330),stars:.05,disc:0.252,night:0},
  bloom:{zen:C(.020,.085,.35),mid:C(.080,.235,.62),hor:C(.52,.54,.72),sun:C(1.80,1.42,1.14),shade:C(.036,.052,.095),sky:C(.150,.205,.345),stars:0,disc:0.280,night:0},
  dusk:{zen:C(.006,.020,.060),mid:C(.016,.070,.150),hor:C(.10,.26,.36),sun:C(.56,.78,.92),shade:C(.010,.024,.052),sky:C(.036,.076,.150),stars:1.3,disc:0.266,night:1},
  lav:{zen:C(.034,.060,.25),mid:C(.18,.18,.48),hor:C(.88,.56,.62),sun:C(1.85,1.15,.90),shade:C(.040,.042,.098),sky:C(.165,.155,.330),stars:.08,disc:.270,night:0},
  snow:{zen:C(.010,.044,.190),mid:C(.055,.150,.400),hor:C(.62,.47,.62),sun:C(1.45,1.00,.88),shade:C(.026,.050,.110),sky:C(.092,.150,.300),stars:.35,disc:.290,night:0},
  dune:{zen:C(.018,.10,.29),mid:C(.13,.26,.46),hor:C(.96,.66,.44),sun:C(1.92,1.25,.72),shade:C(.056,.042,.058),sky:C(.175,.155,.190),stars:0,disc:.285,night:0},
  glow:{zen:C(.003,.010,.040),mid:C(.010,.045,.110),hor:C(.05,.20,.30),sun:C(.40,.80,.95),shade:C(.008,.020,.046),sky:C(.026,.066,.135),stars:1.5,disc:.266,night:1},
  gold:{zen:C(.040,.075,.20),mid:C(.20,.20,.33),hor:C(.95,.56,.30),sun:C(1.90,1.15,.60),shade:C(.046,.046,.075),sky:C(.170,.160,.230),stars:.1,disc:0.315,night:0}};
// pitch class → air: around the circle of fifths from sea-green through blue to a warmer blue
export const tintOf=pc=>{const a=((pc*7)%12)/12*6.28318,w=Math.cos(a-1.9),g=Math.sin(a-1.9);return[1+.20*w,1+.05*w+.11*g,1-.09*w+.07*g]};
export const moodOf=(kind,land)=>MOODS[land]&&land!=='bloom'?land:land==='bloom'?(kind==='outro'?'rise':'bloom'):({intro:'dawn',verse:'morning',build:'rise'}[kind]||'morning');
export class Mood{constructor(){this.tint=[1,1,1];this.v=JSON.parse(JSON.stringify(MOODS.dawn))}
  go(name,k){const m=MOODS[name],v=this.v;for(const q of['zen','mid','hor','sun','shade','sky'])for(let i=0;i<3;i++)v[q][i]=lerp(v[q][i],m[q][i],k);v.stars=lerp(v.stars,m.stars,k);v.disc=lerp(v.disc,m.disc,k);v.night=lerp(v.night,m.night,k);this.apply()}
  harmony(t,k){for(let i=0;i<3;i++)this.tint[i]+=(t[i]-this.tint[i])*k}
  apply(){const v=this.v,q=this.tint,m=c=>[c[0]*q[0],c[1]*q[1],c[2]*q[2]];U.uZen.value.setRGB(...m(v.zen));U.uMid.value.setRGB(...m(v.mid));U.uHor.value.setRGB(...m(v.hor));U.uSunC.value.setRGB(...v.sun);U.uShade.value.setRGB(...m(v.shade));U.uSky.value.setRGB(...m(v.sky));U.uStars.value=v.stars;U.uDisc.value=v.disc;U.uNight.value=v.night}}
export const LEAF={meadow:[[.10,.24,.04],[.45,.55,.16]],bloom:[[.86,.50,.62],[.98,.80,.86]],gold:[[.84,.26,.03],[.95,.62,.10]],lav:[[.44,.28,.78],[.80,.64,1.]],snow:[[.80,.88,.96],[1.,1.,1.]],dune:[[.78,.48,.24],[.95,.72,.44]],glow:[[.04,.50,.55],[.40,1.,1.]]};
