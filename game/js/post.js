// Light spills, the lens, and the final grade.
import*as THREE from'three';
const VS=`varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
export const HRT=(w,h,o={})=>{const r=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,depthBuffer:!!o.depth,samples:o.samples||0,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});r.texture.wrapS=r.texture.wrapT=THREE.ClampToEdgeWrapping;return r};
export class Quad{constructor(){this.s=new THREE.Scene();this.c=new THREE.Camera();this.m=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.m.frustumCulled=false;this.s.add(this.m)}
  run(r,mat,rt){this.m.material=mat;r.setRenderTarget(rt);r.render(this.s,this.c)}}
export const pass=(fs,u)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:'varying vec2 vUv;\n'+fs,depthTest:false,depthWrite:false,blending:THREE.NoBlending});
export class Post{
  constructor(renderer,samples=0){this.r=renderer;this.q=new Quad();this.main=HRT(4,4,{depth:true,samples});this.mips=[...Array(6)].map(()=>[HRT(2,2),HRT(2,2)]);
    const T={value:null},tx={value:new THREE.Vector2()};this.u={T,tx};
    this.down=pass(`uniform sampler2D T;uniform vec2 tx;uniform float thr;void main(){vec3 c=vec3(0.);vec2 o=tx*1.0;c+=texture2D(T,vUv+vec2(-o.x,-o.y)).rgb+texture2D(T,vUv+vec2(o.x,-o.y)).rgb+texture2D(T,vUv+vec2(-o.x,o.y)).rgb+texture2D(T,vUv+vec2(o.x,o.y)).rgb;c*=.25;c=min(c,vec3(14.));if(thr>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(thr*.55,thr*1.6,l);}gl_FragColor=vec4(c,1.);}`,{T,tx,thr:{value:0}});
    this.up=pass(`uniform sampler2D T,B;uniform vec2 tx;uniform float k;void main(){vec3 c=texture2D(T,vUv).rgb*4.;vec2 o=tx;for(int i=0;i<4;i++){vec2 d=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1);c+=texture2D(T,vUv+d*o).rgb*2.;vec2 e=i==0?vec2(1,1):i==1?vec2(-1,1):i==2?vec2(1,-1):vec2(-1,-1);c+=texture2D(T,vUv+e*o).rgb;}c/=16.;gl_FragColor=vec4(texture2D(B,vUv).rgb+c*k,1.);}`,{T,tx,B:{value:null},k:{value:1}});
    this.fin=pass(/*glsl*/`uniform sampler2D T,B;uniform float uT,uAsp,uBoost,uFlash,uFade,uSat,uWarm;uniform vec2 uC,uM,uSunP;uniform float uMR,uRay,uBars;uniform vec3 uFadeC;float hs(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec2 d=vUv-uC;float r=length(d*vec2(uAsp,1.));vec3 c;
        float jit=hs(gl_FragCoord.xy+uT);
        // speed: the world smears outward from where we are heading; the rabbit stays sharp
        float keep=smoothstep(uMR*.55,uMR*1.7,length((vUv-uM)*vec2(uAsp,1.)));float am=uBoost*smoothstep(.10,.85,r)*mix(.12,1.,keep);
        if(am>.02){c=vec3(0.);float w=0.;for(int i=0;i<8;i++){float f=(float(i)+jit)/8.;float k=1.-f*.105*am;float g=1.-f*.5;c+=min(texture2D(T,uC+d*k).rgb,vec3(6.))*g;w+=g;}c/=w;}else c=texture2D(T,vUv).rgb;
        // shafts of light from the record
        if(uRay>.01){vec2 e=(uSunP-vUv);float L=length(e*vec2(uAsp,1.));vec3 q=vec3(0.);for(int i=0;i<9;i++){float f=(float(i)+jit)/9.;q+=texture2D(B,vUv+e*f*.82).rgb*(1.-f*.35);}c+=q/9.*uRay*.055*exp(-L*1.5);}
        c+=texture2D(B,vUv).rgb*(.085+.05*uFlash);c+=vec3(.55,.8,1.)*uFlash*.10*smoothstep(1.1,.1,r);
        c=aces(c*.93);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,uSat);
        float v=length((vUv-.5)*vec2(mix(1.,uAsp,.35),1.));c*=1.-.62*smoothstep(.38,1.02,v);
        c=pow(c,vec3(1./2.2));c+=(fract(sin(dot(gl_FragCoord.xy+uT,vec2(12.9898,78.233)))*43758.5453)-.5)/160.;c*=smoothstep(uBars-.004,uBars+.004,min(vUv.y,1.-vUv.y));c=mix(c,uFadeC,uFade);gl_FragColor=vec4(c,1.);}`,
      {T:{value:null},B:{value:null},uT:{value:0},uAsp:{value:1},uBoost:{value:0},uFlash:{value:0},uFade:{value:0},uSat:{value:1.12},uWarm:{value:0},uC:{value:new THREE.Vector2(.5,.52)},uFadeC:{value:new THREE.Color(0,0,0)},uM:{value:new THREE.Vector2(.5,.35)},uSunP:{value:new THREE.Vector2(.5,.7)},uMR:{value:.16},uRay:{value:0},uBars:{value:-.1}})}
  size(w,h){this.w=w;this.h=h;this.main.setSize(w,h);let a=w,b=h;for(const m of this.mips){a=Math.max(2,a>>1);b=Math.max(2,b>>1);m[0].setSize(a,b);m[1].setSize(a,b)}this.fin.uniforms.uAsp.value=w/h}
  render(out=null){const{q,r}=this;let src=this.main;const n=Math.min(this.mips.length,Math.max(3,Math.floor(Math.log2(this.h))-3));
    for(let i=0;i<n;i++){this.u.T.value=src.texture;this.u.tx.value.set(1/src.width,1/src.height);this.down.uniforms.thr.value=i?0:.9;q.run(r,this.down,this.mips[i][0]);src=this.mips[i][0]}
    let up=this.mips[n-1][0];for(let i=n-2;i>=0;i--){this.u.T.value=up.texture;this.u.tx.value.set(1/up.width,1/up.height);this.up.uniforms.B.value=this.mips[i][0].texture;this.up.uniforms.k.value=1.0;q.run(r,this.up,this.mips[i][1]);up=this.mips[i][1]}
    this.fin.uniforms.T.value=this.main.texture;this.fin.uniforms.B.value=up.texture;q.run(r,this.fin,out)}
}
