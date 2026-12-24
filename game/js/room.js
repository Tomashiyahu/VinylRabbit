// The room: dark wood, one lamp, and a record that floats. Its grooves fill with light; in the end it is the ground of the world.
import*as THREE from'three';
import{NOISE,GROOVE}from'./world.js';
import{N3}from'./rabbit.js';
import{HRT}from'./post.js';
export const RR=4.2,RUNR=2.6;   // the record, and how far from its hole the rabbit runs
const VS=`varying vec3 vW,vN,vL;void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
export class Room{
  constructor(){const s=this.scene=new THREE.Scene();const u=this.u={uTime:{value:0},uSpin:{value:0},uFill:{value:0},uGlow:{value:.2},uLampI:{value:1},uWood:{value:1},uK:{value:1},uLamp:{value:new THREE.Vector3(3.2,15,9)},uInv:{value:new THREE.Matrix4()},uC:{value:new THREE.Vector3()},uNor:{value:new THREE.Vector3(0,0,1)},uPx:{value:2},tLab:{value:null},tSh:{value:null},uShM:{value:new THREE.Matrix4()},uRb:{value:new THREE.Vector4(0,-99,0,0)},uRing:{value:new THREE.Vector4(0,0,9,0)},uCn:{value:.45}};
    this.sh=HRT(256,256);u.tSh.value=this.sh.texture;this.shCam=new THREE.OrthographicCamera(-3,3,3,-3,.1,60);
    // boards, and what falls on them: the lamp, the record's own light, its mirror image, its shadow and the rabbit's
    const wood=/*glsl*/`float grain(vec2 p){return n2(p*vec2(.35,9.))*.6+n2(p*vec2(1.1,34.))*.3+n2(p*vec2(3.,90.))*.1;}
      vec4 boards(vec2 p){float w=1.1;float id=floor(p.y/w),f=fract(p.y/w);float l=7.+4.*h11(id+3.),o=h11(id)*l;float jx=(p.x+o)/l,jd=floor(jx);float r=h11(id*7.+jd*3.1);float g=grain(vec2(p.x+r*40.,p.y+r*17.)*.8);vec3 c=mix(vec3(.060,.026,.011),vec3(.25,.118,.050),g*.75+r*.32);float gap=smoothstep(.0,.024,f)*smoothstep(1.,.976,f)*smoothstep(0.,.004,fract(jx));return vec4(c*(.22+.78*gap),g*gap);}
      uniform mat4 uInv,uShM;uniform vec3 uLamp,uC,uNor;uniform vec4 uRb;uniform float uFill,uGlow,uLampI,uWood,uCn,uTime;uniform sampler2D tSh;
      const vec3 LGT=vec3(.34,.64,1.12);
      vec3 discAt(vec3 o,vec3 d){vec3 a=(uInv*vec4(o,1.)).xyz,b=(uInv*vec4(d,0.)).xyz;float t=-a.z/b.z;if(t<0.||abs(b.z)<1e-5)return vec3(0.,0.,-1.);return vec3((a+b*t).xy,t);}
      vec3 glowOf(vec2 p){float r=length(p);float e=1.-uFill*.655;float lit=smoothstep(e-.05,e+.05,r)*smoothstep(1.03,.98,r)*step(.34,r);return LGT*(lit*.95*(.75+.25*sin(r*60.))+exp(-abs(r-1.)*13.)*(.35+.9*uFill))*uGlow+vec3(.55,.43,.30)*smoothstep(.36,.33,r)*.35*uLampI;}
      float rabSh(vec3 w){if(uRb.w<.01)return 0.;vec4 q=uShM*vec4(w,1.);vec2 c=q.xy*.5+.5;if(c.x<0.||c.y<0.||c.x>1.||c.y>1.)return 0.;float h=clamp((uRb.y-w.y)*.012,0.,.05)+.006,a=0.;for(int i=0;i<9;i++){float f=float(i)*2.4;a+=texture2D(tSh,c+vec2(cos(f),sin(f))*h*sqrt(float(i)/8.)).a;}return min(a/9.,1.)*uRb.w;}
      vec3 cool(vec3 w,vec3 n){vec3 L=uC-w;float d2=dot(L,L);vec3 l=L/sqrt(d2);float face=abs(dot(l,uNor))*.75+.25;return LGT*uGlow*(.10+uFill)*face*(clamp(dot(n,l),0.,1.)*.85+.15)*62./(10.+d2);}`;
    const fl=new THREE.Mesh(new THREE.PlaneGeometry(90,90),new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:NOISE+wood+/*glsl*/`varying vec3 vW,vN;void main(){vec4 b=boards(vW.zx);vec3 L=uLamp-vW;float d2=dot(L,L);vec3 l=normalize(L),V=normalize(cameraPosition-vW);
        float cone=smoothstep(.52,.97,l.y);vec3 k=vec3(1.,.66,.37)*cone*250./d2*uLampI;vec3 q=discAt(vW,l);float sh=q.z>0.?smoothstep(.90,1.10,length(q.xy)):1.;float rs=rabSh(vW);
        float g=b.w;vec3 n=normalize(vec3((g-.4)*.05,1.,(g-.4)*.03));float fr=pow(1.-clamp(V.y,0.,1.),4.);float sp=pow(max(dot(n,normalize(l+V)),0.),90.);
        vec3 c=b.rgb*(k*2.1*mix(.12,1.,sh)*(1.-.86*rs)+vec3(.030,.024,.030)+cool(vW,vec3(0.,1.,0.))*1.9*(1.-.45*rs))+k*sp*.20*sh;
        // varnish: the record hangs upside down in the floor
        vec3 rd=reflect(-V,n),m=vec3(0.);for(int i=0;i<4;i++){float f=(float(i)+h21(gl_FragCoord.xy+uTime))/4.-.5;vec3 h=discAt(vW,normalize(rd+vec3(f*.05,f*.16,0.)));if(h.z>0.)m+=glowOf(h.xy);}c+=m*.25*(.17+.75*fr)*(.35+.9*g)*(1.-.5*rs);
        float dk=smoothstep(-17.,2.,vW.z)*smoothstep(46.,16.,length(vW.xz));gl_FragColor=vec4(c*dk*uWood,1.);}`}));fl.rotation.x=-Math.PI/2;s.add(fl);this.floor=fl;
    // side walls only; behind the record there is just the dark
    const wall=f=>new THREE.ShaderMaterial({uniforms:u,side:THREE.DoubleSide,vertexShader:VS,fragmentShader:NOISE+wood+/*glsl*/`varying vec3 vW,vN;void main(){vec4 b=boards(vW.${f?'yx':'yz'}*vec2(.8,.9)+9.);vec3 n=${f?'vec3(0.,0.,-1.)':'vec3(-sign(vW.x),0.,0.)'};vec3 L=uLamp-vW;float d2=dot(L,L);float nl=max(dot(n,normalize(L)),0.);float rail=smoothstep(.10,.04,abs(vW.y-3.6)),base=smoothstep(.95,.85,vW.y);vec3 c=b.rgb*(1.+rail*.5+base*.3)*mix(1.,.55,smoothstep(.13,.04,abs(vW.y-3.42)));
        c=c*(vec3(1.,.62,.34)*(nl*150./d2+.075)*exp(-max(vW.y-2.,0.)*.15)*1.7*uLampI+cool(vW,n)*2.1);gl_FragColor=vec4(c*smoothstep(-19.,3.,vW.z)*uWood,1.);}`});
    const wm=wall(0);for(const x of[-10.5,10.5]){const w=new THREE.Mesh(new THREE.PlaneGeometry(80,26),wm);w.position.set(x,13,0);w.rotation.y=-Math.sign(x)*Math.PI/2;s.add(w)}
    {const w=new THREE.Mesh(new THREE.PlaneGeometry(21,26),wall(1));w.position.set(0,13,33);s.add(w)}
    // the record itself
    const rec=this.rec=new THREE.Group();rec.matrixAutoUpdate=false;s.add(rec);
    const top=new THREE.Mesh(new THREE.CircleGeometry(RR,200),new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:NOISE+N3+GROOVE+/*glsl*/`uniform vec3 uLamp,uNor;uniform float uSpin,uTime,uFill,uGlow,uLampI,uK,uWood,uCn;uniform sampler2D tLab,tSh;uniform mat4 uShM;uniform vec4 uRb,uRing;uniform mat3 uM;varying vec3 vW,vN,vL;
      float rabSh(vec3 w){if(uRb.w<.01)return 0.;vec4 q=uShM*vec4(w,1.);vec2 c=q.xy*.5+.5;if(c.x<0.||c.y<0.||c.x>1.||c.y>1.)return 0.;float h=clamp((uRb.y-w.y)*.012,0.,.05)+.006,a=0.;for(int i=0;i<7;i++){float f=float(i)*2.4;a+=texture2D(tSh,c+vec2(cos(f),sin(f))*h*sqrt(float(i)/6.)).a;}return min(a/7.,1.)*uRb.w;}
      void main(){vec2 p=vL.xy/${RR.toFixed(1)};float r=length(p),a=atan(p.y,p.x),big=smoothstep(1.4,5.,uK);vec3 N=normalize(uNor),L=normalize(uLamp-vW),V=normalize(cameraPosition-vW),H=normalize(L+V);vec2 dir=p/max(r,1e-4);vec3 T=normalize(uM*vec3(-dir.y,dir.x,0.));
        // black vinyl: the lamp stretches across the grooves into two bright wedges
        float th=dot(T,H),sn=sqrt(max(0.,1.-th*th)),s1=pow(sn,420.),s2=pow(sn,70.);float w=.010*sin(a*2.+uSpin)+.006*sin(a*3.-uSpin*1.3);float rr=r+w*.4;float g=n2(vec2(rr*95.,3.)),fine=.5+.5*sin(rr*900.);float aa=clamp(1.-fwidth(rr)*300.,0.,1.);
        float band=1.;for(int i=0;i<5;i++){float q=.43+float(i)*.115;band*=1.-.75*smoothstep(.0045,.0015,abs(rr-q));}
        float nl=max(dot(N,L),0.);vec3 lamp=vec3(1.,.72,.45)*uLampI;vec3 c=vec3(.012,.011,.014)*(.4+.6*uWood)+lamp*nl*(s1*.62*(.45+.7*g)+s2*.055*(.6+.5*mix(.5,fine,aa)))*band*uWood+lamp*.014*g*uWood;c+=vec3(.07,.11,.24)*pow(1.-max(dot(N,V),0.),4.)*.6*uWood;c*=1.-.8*rabSh(vW);
        // the label
        float la=a+uSpin;vec2 lp=vec2(cos(la),sin(la))*r;float lab=smoothstep(.337,.333,r)*(1.-big);vec3 lt=texture2D(tLab,lp/.68+.5).rgb;lt*=lt;c=mix(c,lt*(lamp*(nl*.80+.10)+vec3(.05,.055,.075)+vec3(.30,.55,1.)*uGlow*uFill*.22)*(1.-.75*rabSh(vW)),lab);c=mix(c,vec3(.5,.42,.34)*nl*uLampI,smoothstep(.0245,.0215,r)*(1.-big));c*=1.-smoothstep(.0155,.0125,r)*.95;
        // light pours into the grooves from the rim inward: thin bright threads that run with the turning, and a slow liquid over them
        float e=1.-uFill*.655,fr=n3(vec3(dir*2.2,uTime*.5))*.035*smoothstep(0.,.1,uFill)*(1.-uFill);float lit=smoothstep(e-.012,e+.045,r+fr)*smoothstep(.337,.36,r)*step(.004,uFill);
        vec2 sd=vec2(cos(a+uSpin*.5),sin(a+uSpin*.5));float n1=n3(vec3(sd*2.6,r*46.)),n0=n3(vec3(sd*1.5,r*9.-uTime*.5)),silk=pow(1.-abs(n3(vec3(sd*1.7+n0*.35,r*6.+uTime*.35))),6.);
        float th1=pow(.5+.5*sin(rr*330.),3.)*mix(1.,.0,clamp(fwidth(rr)*90.,0.,1.))+.36*clamp(fwidth(rr)*90.,0.,1.);
        vec3 gl=vec3(.006,.034,.20)*(.55+.6*n0)+vec3(.10,.36,1.)*th1*(.22+1.05*max(n1+.25,0.))+vec3(.55,.83,1.)*(silk*(.05+.55*th1)+th1*th1*pow(max(n1+.1,0.),2.)*1.1);
        float edge=exp(-abs(r+fr-e)*46.)*step(.337,r)*smoothstep(0.,.03,uFill)*(1.-smoothstep(.93,1.,uFill));gl=gl*lit*band+vec3(.75,.92,1.)*edge*1.2;gl+=vec3(.45,.75,1.)*smoothstep(.985,1.,r)*(.35+.9*uFill);
        float near=length(vW.xz-uRb.xz);
        if(big>0.){float q=length(vL.xy)*uK-${RUNR.toFixed(1)}*uK;vec3 gg=grooves(q,near,-a*length(vL.xy)*uK,uTime,uK);gl=mix(gl,gg,big);}
        c+=gl*uGlow;
        // the landing: a wave of light runs out through the grooves
        {float q=length(vW-uRing.xyz*vec3(1.))-uRing.w*0.;float tt=uCn;if(tt<1.6){float R=tt*17.,ww=.35+tt*2.2,z=(q-R)/ww;c+=(vec3(.60,.86,1.)*(.35+.9*th1)*exp(-z*z)+vec3(.10,.36,1.)*exp(-max(q-R,0.)*1.5-max(R-q,0.)*.35))*exp(-tt*2.6)*.80;}}
        gl_FragColor=vec4(c,1.);}`}));top.material.uniforms={...u,uM:this.uM={value:new THREE.Matrix3()}};rec.add(top);this.top=top;
    const rim=new THREE.Mesh(new THREE.CylinderGeometry(RR,RR*.997,.05,200,1,true),new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:`uniform vec3 uLamp;uniform float uGlow,uFill,uLampI;varying vec3 vW,vN;void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW),L=normalize(uLamp-vW);float s=pow(max(dot(N,normalize(V+L)),0.),18.);gl_FragColor=vec4(vec3(.014,.012,.014)+vec3(1.,.72,.45)*s*.9*uLampI+vec3(.40,.70,1.)*uGlow*(.25+1.2*uFill),1.);}`}));rim.rotation.x=Math.PI/2;rim.position.z=-.026;rec.add(rim);this.rim=rim;
    // the liquid light around it
    const halo=new THREE.Mesh(new THREE.PlaneGeometry(RR*4.4,RR*4.4),new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:VS,fragmentShader:N3+/*glsl*/`uniform float uTime,uGlow,uFill,uSpin,uK;varying vec3 vL;void main(){vec2 p=vL.xy/${RR.toFixed(1)};float r=length(p),x=r-1.;if(x<-.01)discard;float ed=smoothstep(2.15,1.25,r);float a=atan(p.y,p.x)+uSpin*.35-x*1.7;vec2 d=vec2(cos(a),sin(a));
        float w0=n3(vec3(d*1.4,x*1.8-uTime*.22)),w=n3(vec3(d*2.3+w0*.5,x*3.6-uTime*.34)),w2=n3(vec3(d*5.+w*.6,x*7.-uTime*.6));float reach=.09+.36*uFill;float veil=exp(-x/reach*(1.25-.75*w0));
        float s1=pow(1.-abs(w),5.),s2=pow(1.-abs(w2),7.);float th=smoothstep(-.35,.55,w0+.4*w);vec3 c=(vec3(.012,.055,.34)*(.5+.7*th)+vec3(.07,.28,.95)*s1*.42*th+vec3(.55,.82,1.)*s1*s2*.50*th)*veil+vec3(.50,.80,1.)*exp(-x*60.)*.8;gl_FragColor=vec4(c*ed*uGlow*(.30+.95*uFill),1.);}`}));halo.position.z=-.03;halo.renderOrder=4;rec.add(halo);this.halo=halo;
    // dust in the lamplight
    const N=240,g=new THREE.BufferGeometry(),P=new Float32Array(N*3),A=new Float32Array(N);for(let i=0;i<N;i++){P.set([(Math.random()-.5)*20,Math.random()*11,(Math.random()-.5)*20+4],i*3);A[i]=Math.random()}g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('aR',new THREE.BufferAttribute(A,1));
    const d=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`attribute float aR;uniform float uTime,uPx,uLampI,uGlow,uFill;uniform vec3 uLamp,uC;varying vec3 vC;void main(){vec3 p=position;p.x+=sin(uTime*.15+aR*40.)*1.2;p.y+=sin(uTime*.11+aR*70.)*.9;p.z+=cos(uTime*.13+aR*20.)*1.;vec3 q=p-uC;float pull=uFill*uFill*1.3/(1.+dot(q,q)*.06);p-=q*.12*pull*(1.+sin(uTime*.8+aR*50.));vec4 c=viewMatrix*vec4(p,1.);vec3 l=normalize(uLamp-p);float tw=(.3+.7*aR)*(.6+.4*sin(uTime*(.5+aR)+aR*90.));vC=vec3(1.,.78,.5)*smoothstep(.72,.95,l.y)*tw*.75*uLampI+vec3(.4,.7,1.)*tw*uGlow*uFill*14./(10.+dot(q,q));gl_Position=projectionMatrix*c;gl_PointSize=c.z>-.5?0.:uPx*(1.2+aR*2.2)*15./-c.z;}`,fragmentShader:`varying vec3 vC;uniform float uWood;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*pow(max(0.,1.-r),2.)*uWood,1.);}`}));d.frustumCulled=false;d.renderOrder=6;s.add(d);
    this.label('','');this._m=new THREE.Matrix4();this._q=new THREE.Quaternion();this._s=new THREE.Vector3()}
  // the label is printed with the song that lies on the record
  label(title,by){const n=1024,c=this.cv||(this.cv=document.createElement('canvas'));c.width=c.height=n;const x=c.getContext('2d'),h=n/2;const gr=x.createRadialGradient(h,h,0,h,h,h);gr.addColorStop(0,'#f3e6cf');gr.addColorStop(.75,'#ead8bb');gr.addColorStop(1,'#d8c19c');x.fillStyle=gr;x.fillRect(0,0,n,n);
    x.globalAlpha=.05;for(let i=0;i<2600;i++){x.fillStyle=i%2?'#4a2c14':'#fff';x.fillRect(Math.random()*n,Math.random()*n,1+Math.random()*7,1)}x.globalAlpha=1;x.strokeStyle=x.fillStyle='#3a2413';x.lineWidth=2.4;for(const r of[.462,.448]){x.beginPath();x.arc(h,h,n*r,0,7);x.stroke()}x.beginPath();x.arc(h,h,n*.088,0,7);x.lineWidth=1.6;x.stroke();
    // a running hare, in one flat shape
    x.save();x.translate(h,n*.262);x.scale(1.42,1.42);x.beginPath();x.ellipse(8,8,62,30,-.10,0,7);x.fill();x.beginPath();x.ellipse(-62,-14,27,20,-.25,0,7);x.fill();for(const[a,l]of[[.30,58],[.52,52]]){x.save();x.translate(-52,-28);x.rotate(a);x.beginPath();x.ellipse(l*.72,-4,l,10,0,0,7);x.fill();x.restore()}x.beginPath();x.arc(73,-4,12,0,7);x.fill();
    x.lineCap='round';x.lineWidth=11;const leg=(...p)=>{x.beginPath();x.moveTo(p[0],p[1]);x.quadraticCurveTo(...p.slice(2));x.stroke()};leg(-36,24,-62,40,-92,38);leg(-30,28,-50,52,-78,58);x.lineWidth=14;leg(46,22,78,30,104,52);leg(38,26,66,46,88,66);x.restore();
    const line=(s,y,px,sp,w)=>{x.textAlign='center';x.textBaseline='middle';let f=px;do{x.font=`400 ${f}px Josefin,"Avenir Next",Futura,sans-serif`;try{x.letterSpacing=sp+'px'}catch(e){}f-=2}while(x.measureText(s).width>w&&f>20);x.fillText(s,h+sp/2,y)};
    line('VINYL RABBIT',n*.128,34,12,n*.5);if(title){line(title,n*.665,72,0,n*.68);line(by,n*.742,34,1,n*.5)}line('33⅓',n*.842,32,2,n*.3);line('A',h-n*.27,46,0,99);x.textAlign='center';x.save();x.translate(n*.76,h);x.font='400 26px Josefin,sans-serif';x.fillText('STEREO',0,2);x.restore();x.save();x.translate(n*.24,h);x.fillText('SIDE A',0,2);x.restore();
    if(!this.u.tLab.value){const t=new THREE.CanvasTexture(c);t.anisotropy=8;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;this.u.tLab.value=t}this.u.tLab.value.needsUpdate=true}
  // S: the state of the scene at this moment (see intro.js)
  update(dt,t,S,r,rabbit){const u=this.u,v=S.rec;u.uTime.value=t;u.uSpin.value-=dt*v.spin;u.uFill.value=v.fill;u.uGlow.value=v.glow;u.uLampI.value=S.lamp;u.uWood.value=S.wood;u.uK.value=v.k;u.uCn.value=S.ring;if(S.ringP)u.uRing.value.set(S.ringP.x,S.ringP.y,S.ringP.z,0);
    this._q.setFromEuler(new THREE.Euler(-Math.PI/2*v.tilt+(v.sway?.[0]||0),v.sway?.[1]||0,v.sway?.[2]||0,'YXZ'));this.rec.matrix.compose(v.c,this._q,this._s.set(v.k,v.k,v.k));this.rec.matrixWorldNeedsUpdate=true;this.rec.updateMatrixWorld(true);this.rim.visible=v.k<1.5;this.halo.visible=v.k<4;
    this.uM.value.setFromMatrix4(this.top.matrixWorld);u.uC.value.copy(v.c);u.uNor.value.set(0,0,1).applyQuaternion(this._q);this._m.copy(this.rec.matrixWorld).scale(this._s.set(RR,RR,RR)).invert();u.uInv.value.copy(this._m);
    // the rabbit's shadow, seen from the lamp
    const P=S.rab?.P;if(P&&S.lamp>.02&&rabbit){const c=this.shCam;c.position.copy(u.uLamp.value).sub(P).normalize().multiplyScalar(20).add(P);c.position.y+=.8;c.up.set(0,0,-1);c.lookAt(P.x,P.y+.8,P.z);c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert();c.updateProjectionMatrix();u.uShM.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);r.setRenderTarget(this.sh);r.setClearColor(0,0);r.clear();const sm=rabbit.sm,m=sm.material;r.render(rabbit.maskScene,c);u.uRb.value.set(P.x,P.y+.4,P.z,S.shade??1)}else u.uRb.value.set(P?P.x:0,-99,P?P.z:0,0)}
}
