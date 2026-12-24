// Finds the voice of a song: the one line you would sing along to. Out come its syllables (when, how high, how long), and the voice itself
// lifted out of the recording, so that the song can lose it when you do.
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
// complex FFT in place, power of two
export class FFT{constructor(n){this.n=n;this.c=new Float32Array(n/2);this.s=new Float32Array(n/2);for(let i=0;i<n/2;i++){this.c[i]=Math.cos(2*Math.PI*i/n);this.s[i]=-Math.sin(2*Math.PI*i/n)}this.r=new Uint32Array(n);const b=Math.log2(n);for(let i=0;i<n;i++){let x=i,y=0;for(let j=0;j<b;j++){y=y<<1|x&1;x>>=1}this.r[i]=y}}
  run(a,b){const n=this.n,R=this.r,C=this.c,S=this.s;for(let i=0;i<n;i++){const j=R[i];if(j>i){let t=a[i];a[i]=a[j];a[j]=t;t=b[i];b[i]=b[j];b[j]=t}}
    for(let i=0;i<n;i+=2){const x=a[i+1],y=b[i+1];a[i+1]=a[i]-x;b[i+1]=b[i]-y;a[i]+=x;b[i]+=y}
    for(let h=2;h<n;h*=2){const st=n/(2*h);for(let i=0;i<n;i+=2*h)for(let j=0,k=0;j<h;j++,k+=st){const p=i+j,q=p+h,c=C[k],s=S[k],x=a[q]*c-b[q]*s,y=a[q]*s+b[q]*c;a[q]=a[p]-x;b[q]=b[p]-y;a[p]+=x;b[p]+=y}}}
  back(a,b){this.run(b,a);const k=1/this.n;for(let i=0;i<this.n;i++){a[i]*=k;b[i]*=k}}}
const N=4096,HOP=1024,NB=250,F0=98,CENT=20,binOf=f=>1200*Math.log2(f/F0)/CENT,freqOf=b=>F0*2**(b*CENT/1200);
export const midiOf=f=>69+12*Math.log2(f/440);
// L, R: the two channels. If split is asked for, L and R are left holding everything but the voice, and lead holds the voice
export async function findVoice(L,R,sr,o={}){
  const tick=o.tick||(()=>{}),pause=()=>new Promise(r=>setTimeout(r)),fft=new FFT(N),T=Math.floor((L.length-N)/HOP)+1,df=sr/N;R=R||L;
  const win=new Float32Array(N);for(let i=0;i<N;i++)win[i]=Math.sin(Math.PI*(i+.5)/N);
  const a=new Float32Array(N),b=new Float32Array(N),M=new Float32Array(N/2),A=new Float32Array(N/2),sal=new Float32Array(T*NB),tot=new Float32Array(T),k1=Math.ceil(5200/df);
  // ---- what could be sung at each moment: peaks that stand in the middle of the stereo picture, folded onto their fundamentals
  const pf=new Float32Array(400),pm=new Float32Array(400),W=[1,.86,.72,.60,.50,.42,.35,.29],LH=W.map((_,i)=>binOf(F0*1)/1+1200*Math.log2(i+1)/CENT);
  const slow=new Float32Array(N/2);
  for(let t=0;t<T;t++){const i0=t*HOP;for(let i=0;i<N;i++){const w=win[i]*win[i];a[i]=L[i0+i]*w;b[i]=R[i0+i]*w}fft.run(a,b);let e=0;
    for(let k=1;k<=k1;k++){const m=N-k,lr=(a[k]+a[m])*.5,li=(b[k]-b[m])*.5,rr=(b[k]+b[m])*.5,ri=(a[m]-a[k])*.5,pl=lr*lr+li*li,pr=rr*rr+ri*ri,c=clamp(2*(lr*rr+li*ri)/(pl+pr+1e-12),0,1);const q=Math.sqrt((pl+pr)*.5)*c*c;A[k]=q;e+=q*q}
    // a sound that was not there a moment ago and will not stay (a drum) counts for little
    for(let k=1;k<=k1;k++){M[k]=Math.min(A[k],slow[k]*1.9+1e-7);slow[k]+=(A[k]-slow[k])*(A[k]>slow[k]?.42:.6)}
    tot[t]=Math.sqrt(e);let n=0;for(let k=Math.floor(120/df);k<k1-1;k++){const m=M[k];if(m>M[k-1]&&m>=M[k+1]&&n<400){const l=(M[k-1]+M[k]+M[k+1])*.8,far=(M[k-3]+M[k+3]+M[k-4]+M[k+4])*.25;if(m<far*1.8)continue;const p=.5*(M[k-1]-M[k+1])/(M[k-1]-2*m+M[k+1]+1e-12);pf[n]=(k+clamp(p,-.5,.5))*df;pm[n++]=m}}
    let mx=1e-9;for(let i=0;i<n;i++)if(pm[i]>mx)mx=pm[i];const o0=t*NB;
    for(let i=0;i<n;i++){if(pm[i]<mx*.018)continue;const g=Math.pow(pm[i],.62)*(pf[i]<220?.55:1),bb=binOf(pf[i]);for(let h=0;h<8;h++){const c=bb-LH[h];if(c<-2)break;if(c>NB+1)continue;const c0=Math.max(0,Math.ceil(c-2.4)),c1=Math.min(NB-1,Math.floor(c+2.4));for(let q=c0;q<=c1;q++){const d=(q-c)/2.5,w=1-d*d;sal[o0+q]+=g*W[h]*w*w}}}
    if(t%180===0){tick(.45*t/T);await pause()}}
  // ---- the line itself: the smoothest strong path through all of that
  const prior=new Float32Array(NB);for(let q=0;q<NB;q++){const m=midiOf(freqOf(q));prior[q]=Math.exp(-.5*((m-66)/11)**2)*.9+.1}
  const sm=new Float32Array(T);{for(let t=0;t<T;t++){let m=0;for(let q=0;q<NB;q++){const v=(sal[t*NB+q]*=prior[q]);if(v>m)m=v}sm[t]=m}}
  const ref=[...sm].filter((_,i)=>i%3===0).sort((p,q)=>p-q),hi=ref[Math.floor(ref.length*.93)]||1;
  let D=new Float32Array(NB),E=new Float32Array(NB);const back=new Uint8Array(T*NB),jump=new Int16Array(T);
  for(let t=0;t<T;t++){let bj=0,bv=-1e9;for(let q=0;q<NB;q++)if(D[q]>bv){bv=D[q];bj=q}jump[t]=bj;const jv=bv-.85;
    for(let q=0;q<NB;q++){let v=jv,w=255;for(let d=-7;d<=7;d++){const p=q+d;if(p<0||p>=NB)continue;const c=D[p]-Math.abs(d)*.035;if(c>v){v=c;w=d+7}}E[q]=v+sal[t*NB+q]/hi;back[t*NB+q]=w}
    let m=-1e9;for(let q=0;q<NB;q++)if(E[q]>m)m=E[q];for(let q=0;q<NB;q++)E[q]-=m;[D,E]=[E,D];if(t%3000===0)await pause()}
  const line=new Float32Array(T),str=new Float32Array(T);{let q=0,v=-1e9;for(let i=0;i<NB;i++)if(D[i]>v){v=D[i];q=i}for(let t=T-1;t>=0;t--){line[t]=q;str[t]=sal[t*NB+q]/hi;const w=back[t*NB+q];q=w===255?jump[t]:clamp(q+w-7,0,NB-1)}}
  tick(.55);await pause();
  // sung or not: strong enough against the song as a whole and against its own neighbourhood
  const on=new Uint8Array(T);{const loc=new Float32Array(T);let v=0;for(let t=0;t<T;t++){v=Math.max(str[t],v*.994);loc[t]=v}v=0;for(let t=T-1;t>=0;t--){v=Math.max(str[t],v*.994);loc[t]=Math.min(loc[t],v)}let s=0;for(let t=0;t<T;t++){const h=Math.max(.17,.36*loc[t]);s=s?str[t]>h*.72:str[t]>h;on[t]=s?1:0}
    for(let t=1;t<T-1;t++)if(!on[t]&&on[t-1]&&(on[t+1]||on[t+2]))on[t]=1;for(let t=0;t<T;){if(!on[t]){t++;continue}let e=t;while(e<T&&on[e])e++;if(e-t<4)for(let i=t;i<e;i++)on[i]=0;t=e}}
  // ---- take the voice out of the song: a comb on its harmonics
  const lv=new Float32Array(T),br=new Float32Array(T);let lead=null;const split=!!o.split;if(split)lead=new Float32Array(L.length);
  {const mk=new Float32Array(N/2+1),H2=split?2048:HOP*1;for(let t=0;t<T;t++){const act=on[t]||on[t-1]||on[t+1];if(!act)continue;const syn=split&&t%2===0;const i0=t*HOP;for(let i=0;i<N;i++){a[i]=L[i0+i]*win[i];b[i]=R[i0+i]*win[i]}fft.run(a,b);mk.fill(0);const f=freqOf(line[t]);
      for(let h=1;h<=26;h++){const c=f*h/df;if(c>N/2-8||f*h>9000)break;const w=Math.max(2.1,c*.018);for(let k=Math.max(1,Math.ceil(c-w*1.5));k<=c+w*1.5&&k<N/2;k++){const d=Math.abs(k-c)/w;const v=d<1?1:Math.max(0,1-(d-1)*2);if(v>mk[k])mk[k]=v}}
      let e=0,eh=0;for(let k=1;k<N/2;k++){const m=N-k;if(!mk[k]){a[k]=b[k]=a[m]=b[m]=0;continue}const lr=(a[k]+a[m])*.5,li=(b[k]-b[m])*.5,rr=(b[k]+b[m])*.5,ri=(a[m]-a[k])*.5,pl=lr*lr+li*li,pr=rr*rr+ri*ri,c=clamp(2*(lr*rr+li*ri)/(pl+pr+1e-12),0,1),g=mk[k]*c*(k*df<170?.35:1),x=(lr+rr)*.5*g,y=(li+ri)*.5*g,p=x*x+y*y;e+=p;if(k*df>1800)eh+=p;a[k]=x;b[k]=y;a[m]=x;b[m]=-y}
      a[0]=b[0]=a[N/2]=b[N/2]=0;lv[t]=Math.sqrt(e);br[t]=Math.sqrt(eh);if(syn){fft.back(a,b);const g=on[t]?1:.6;for(let i=0;i<N;i++)lead[i0+i]+=a[i]*win[i]*g}if(t%150===0){tick(.55+.35*t/T);await pause()}}}
  // ---- syllables: where the voice begins, strikes again, or steps to another note
  const dt=HOP/sr,off=N/2/sr,mid=t=>midiOf(freqOf(line[t])),sm3=new Float32Array(T);for(let t=0;t<T;t++){let s=0,c=0;for(let j=-1;j<=1;j++)if(on[t+j]){s+=mid(t+j);c++}sm3[t]=c?s/c:mid(t)}
  const lg=new Float32Array(T);{const v=[...lv].filter(x=>x>0).sort((p,q)=>p-q),h=v[Math.floor(v.length*.9)]||1;for(let t=0;t<T;t++)lg[t]=Math.log10(.02+lv[t]/h)+.5*Math.log10(.02+br[t]/h*3)}
  const notes=[];for(let t=0;t<T;){if(!on[t]){t++;continue}let e=t;while(e<T&&on[e])e++;const cut=[t];let lastP=null;
    for(let i=t+3;i<e-3;i++){const l=cut[cut.length-1];if(i-l<5)continue;const rise=lg[i+1]-Math.min(lg[i-1],lg[i-2],lg[i-3]),r0=lg[i]-Math.min(lg[i-2],lg[i-3]),r2=lg[i+2]-Math.min(lg[i],lg[i-1]);const p0=(sm3[i-3]+sm3[i-4])/2,p1=(sm3[i+2]+sm3[i+3])/2,step=Math.abs(p1-p0),flat=Math.abs(sm3[i+3]-sm3[i+1])<.5;if(rise>.30&&rise>=r0&&rise>=r2||step>.85&&flat&&i-l>=6)cut.push(i)}
    cut.push(e);for(let i=0;i<cut.length-1;i++){const x=cut[i],y=cut[i+1];if(y-x<4)continue;const P=[];let g=0;for(let q=x+1;q<y;q++){P.push(sm3[q]);g=Math.max(g,lv[q])}const s=[...P].sort((p,q)=>p-q);notes.push({t:x*dt+off-.035,d:(y-x)*dt,p:s[s.length>>1],g,c:P,x,y})}t=e}
  {const v=notes.map(n=>n.g).sort((p,q)=>p-q),h=v[Math.floor(v.length*.9)]||1;for(const n of notes)n.g=Math.min(1.2,n.g/h)}
  if(split){const l=lead;for(let i=0;i<L.length;i++){L[i]-=l[i];if(R!==L)R[i]-=l[i]}}
  tick(.95);return{notes,lead,dt,off,line,on,str,lv,T}}
