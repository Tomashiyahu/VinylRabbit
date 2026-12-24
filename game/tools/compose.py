# "First Light" (fast version, liquid drum and bass) — an original track written for the game. Harmony and melody move at 86, the drums run at 172.
# Two stems: the world (backing) and the melody the player plays (lead).
import numpy as np, json, subprocess, sys
from scipy.signal import butter, sosfilt, fftconvolve
SR=44100; BPM=86.0; B=60/BPM; BAR=4*B; NB=63; TAIL=4.0; LEADIN=0.9
N=int((NB*BAR+TAIL+LEADIN)*SR); rng=np.random.default_rng(5)
mtof=lambda m:440*2**((m-69)/12)
T=lambda bar,beat=0:LEADIN+(bar*4+beat)*B
def buf(): return np.zeros((2,N),np.float32)
def put(dst,x,t,g=1,pan=0):
    i=int(round(t*SR)); x=np.atleast_2d(x); n=min(x.shape[1],N-i)
    if n<=0 or i<0: return
    l=np.cos((pan+1)*np.pi/4)*1.414*g; r=np.sin((pan+1)*np.pi/4)*1.414*g
    if x.shape[0]==1: dst[0,i:i+n]+=x[0,:n]*l; dst[1,i:i+n]+=x[0,:n]*r
    else: dst[0,i:i+n]+=x[0,:n]*l; dst[1,i:i+n]+=x[1,:n]*r
def filt(x,kind,f,o=2): return sosfilt(butter(o,f,kind,fs=SR,output='sos'),x,axis=-1).astype(np.float32)
def adsr(n,a,d,s,r,hold):
    t=np.arange(n)/SR; e=np.minimum(1,t/max(a,1e-4)); e*=np.where(t<a,1,s+(1-s)*np.exp(-(t-a)/max(d,1e-4)))
    return (e*np.where(t<hold,1,np.exp(-(t-hold)/max(r,1e-4)))).astype(np.float32)
def saw(f,n,ph=0):  # band-limited saw with polyBLEP; f scalar or array
    dt=np.broadcast_to(np.asarray(f,dtype=np.float64)/SR,(n,)); p=(np.cumsum(dt)+ph)%1.0; y=2*p-1
    a=p<dt; t=p[a]/dt[a]; y[a]-=t+t-t*t-1
    b=p>1-dt; t=(p[b]-1)/dt[b]; y[b]-=t*t+t+t+1
    return y.astype(np.float32)
def supersaw(m,dur,rel=0.12,spread=0.16,v=7):
    n=int((dur+rel*4)*SR); o=np.zeros((2,n),np.float32)
    for k in range(v):
        d=(k-(v-1)/2)/((v-1)/2)*spread; y=saw(mtof(m+d),n,rng.random()); p=(k-(v-1)/2)/((v-1)/2)*0.85
        o[0]+=y*np.cos((p+1)*np.pi/4); o[1]+=y*np.sin((p+1)*np.pi/4)
    return o/np.sqrt(v)*0.6
def morph(x,env,lo,hi):  # brightness follows env: crossfade of four fixed low-passes
    fs=np.geomspace(lo,hi,4); ys=[filt(x,'low',f,2) for f in fs]; e=np.clip(env,0,1)*3; i=np.clip(e.astype(int),0,2); fr=(e-i).astype(np.float32)
    o=np.zeros_like(x)
    for k in range(3):
        m=i==k; o[...,m]=ys[k][...,m]*(1-fr[m])+ys[k+1][...,m]*fr[m]
    return o
def bell(m,dur=1.2,I=2.2,r=2.0):
    n=int(dur*SR); t=np.arange(n)/SR; f=mtof(m); return (np.sin(2*np.pi*f*t+I*np.exp(-t*7)*np.sin(2*np.pi*f*r*t))*np.exp(-t*4.2/dur)*np.minimum(1,t/0.003)*0.5).astype(np.float32)
def keys(m,dur=2.0):
    n=int(dur*SR); t=np.arange(n)/SR; f=mtof(m); y=0
    for h,a in enumerate([1,.55,.32,.16,.10,.06],1): y=y+a*np.sin(2*np.pi*f*h*(1+0.00035*h*h)*t)*np.exp(-t*(1.5+0.9*h)/dur*1.6)
    return (y*np.minimum(1,t/0.004)*0.4).astype(np.float32)
def vox(m,dur,prev=None,bright=1.0):  # airy sung lead: glide in, vibrato, vowel formants
    n=int((dur+0.35)*SR); t=np.arange(n)/SR; st=(prev if prev is not None else m-2)
    g=np.exp(-t/0.032); pitch=m+(st-m)*np.clip(g,0,1)*0.8+0.16*np.sin(2*np.pi*5.4*t)*np.clip((t-0.18)/0.25,0,1); f=mtof(pitch)
    src=saw(f,n)*0.55+saw(f*1.004,n,.3)*0.35+0.10*rng.standard_normal(n).astype(np.float32)
    w=np.clip(t/max(dur,0.12),0,1); a=np.zeros(n,np.float32)
    for (f1,f2,g1) in [(620,480,1.0),(1250,980,0.85),(2700,2500,0.5),(3900,3700,0.22)]:
        A=filt(src,'band',[f1*0.86,f1*1.16],1); Bb=filt(src,'band',[f2*0.86,f2*1.16],1); a+=g1*(A*(1-w)+Bb*w).astype(np.float32)
    body=np.sin(2*np.pi*np.cumsum(f)/SR).astype(np.float32)
    y=(a*1.5*bright+body*0.55)*adsr(n,0.014,0.3,0.72,0.07,dur); return y.astype(np.float32)
def kick():
    n=int(.42*SR);t=np.arange(n)/SR; f=47+130*np.exp(-t*34)+260*np.exp(-t*170); y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*8.5); y+=0.25*rng.standard_normal(n)*np.exp(-t*420); return np.tanh(y*1.7).astype(np.float32)*0.9
def clap():
    n=int(.34*SR);t=np.arange(n)/SR; e=sum(np.where(t>=d,np.exp(-(t-d)*(150 if d<.022 else 17)),0) for d in (0,.010,.021)); return filt(rng.standard_normal((2,n)).astype(np.float32)*e.astype(np.float32),'band',[950,5200],1)*0.62
def snare(br=1.):
    n=int(.22*SR);t=np.arange(n)/SR; y=rng.standard_normal(n)*np.exp(-t*24)*0.7+np.sin(2*np.pi*(185+70*np.exp(-t*60))*t)*np.exp(-t*20)*0.6; return filt(y.astype(np.float32),'high',220,1)*br*0.6
def hat(d=0.045,g=1):
    n=int(d*6*SR);t=np.arange(n)/SR; return filt(rng.standard_normal(n).astype(np.float32),'high',7800,2)*np.exp(-t/d).astype(np.float32)*0.36*g
def kick2():
    n=int(.26*SR);t=np.arange(n)/SR; f=52+150*np.exp(-t*46)+240*np.exp(-t*220); y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*15); y+=0.3*rng.standard_normal(n)*np.exp(-t*520); return np.tanh(y*1.9).astype(np.float32)*.9
def snare2(g=1.):
    n=int(.26*SR);t=np.arange(n)/SR; y=(np.sin(2*np.pi*(196*t+.9*(1-np.exp(-t*70))))*np.exp(-t*26)*.75+np.sin(2*np.pi*331*t)*np.exp(-t*34)*.3).astype(np.float32); z=rng.standard_normal((2,n)).astype(np.float32); z=filt(z,'high',1500,1)*(np.exp(-t*21)*.62).astype(np.float32); return np.tanh((np.stack([y,y])+z)*1.5*g).astype(np.float32)*.62
def shaker(d=.03): 
    n=int(d*5*SR);t=np.arange(n)/SR; return (filt(rng.standard_normal(n).astype(np.float32),'band',[5200,12500],1)*np.minimum(1,t/.006)*np.exp(-t/d)).astype(np.float32)*.5
def crash(d=2.6):
    n=int(d*1.6*SR);t=np.arange(n)/SR; return filt(rng.standard_normal((2,n)).astype(np.float32),'high',3600,1)*(np.exp(-t/d*3.2)).astype(np.float32)*0.30
def riser(d):
    n=int(d*SR);t=np.arange(n)/n; x=rng.standard_normal((2,n)).astype(np.float32); y=morph(x,t**1.4,500,9000); y=filt(y,'high',400,1)*(t**2.0).astype(np.float32)*0.30
    f=mtof(50+24*t**1.6); y+=(saw(f,n)*0.05*(t**2.2)).astype(np.float32); return y
def boom():
    n=int(2.4*SR);t=np.arange(n)/SR; return (np.sin(2*np.pi*np.cumsum(34+46*np.exp(-t*5))/SR)*np.exp(-t*1.9)*0.9).astype(np.float32)

# ---- harmony: G  A  Bm  F#m  (then G A Bm D) in D major
CH=[[55,62,66,69,74],[57,61,64,69,76],[59,62,66,69,74],[54,61,64,69,73],[55,62,66,69,74],[57,61,64,69,76],[59,62,66,69,78],[50,62,66,69,74]]
ROOT=[43,45,47,42,43,45,47,38]
SEC=[('intro',0,4),('verse',4,12),('build',12,16),('drop',16,32),('break',32,40),('build',40,44),('drop2',44,60),('outro',60,63)]
sec=lambda b:[s for s in SEC if s[1]<=b<s[2]][0]
# ---- melody (beat, length in beats, midi) for 4-bar cells
F5,E5,D5,C5,B4,A4,A5,G5,B5=78,76,74,73,71,69,81,79,83
HOOK=[[(0,.75,F5),(.75,.75,E5),(1.5,.5,D5),(2,.5,A4),(2.5,.5,B4),(3,1,D5)],
      [(0,.75,E5),(.75,.75,D5),(1.5,.5,C5),(2,.5,A4),(2.5,.5,C5),(3,1,E5)],
      [(0,.75,F5),(.75,.75,E5),(1.5,.5,D5),(2,.5,B4),(2.5,.5,D5),(3,1,F5)],
      [(0,1.0,A5),(1.0,.5,F5),(1.5,.5,E5),(2,1,F5),(3,.5,D5),(3.5,.5,E5)]]
HOOKB=[[(0,.5,F5),(.5,.25,F5),(.75,.75,A5),(1.5,.5,F5),(2,.5,E5),(2.5,.5,D5),(3,.5,B4),(3.5,.5,D5)],
       [(0,.5,E5),(.5,.25,E5),(.75,.75,A5),(1.5,.5,E5),(2,.5,D5),(2.5,.5,C5),(3,.5,A4),(3.5,.5,C5)],
       [(0,.5,F5),(.5,.25,F5),(.75,.75,B5),(1.5,.5,A5),(2,.5,F5),(2.5,.5,E5),(3,.5,D5),(3.5,.5,E5)],
       [(0,.75,F5),(.75,.75,E5),(1.5,.5,D5),(2,2,A5)]]
VERSE=[[(0,1.5,B4),(1.5,.5,D5),(2,1,D5),(3,1,A4)],[(0,1,C5),(1,1,B4),(2,2,A4)],[(0,1.5,D5),(1.5,.5,E5),(2,1,F5),(3,1,E5)],[(0,1,E5),(1,1,C5),(2,2,D5)]]
BREAK=[[(0,2,F5),(2,1,E5),(3,1,D5)],[(0,3,E5),(3,1,A4)],[(0,2,D5),(2,1,F5),(3,1,A5)],[(0,3,F5),(3,1,E5)]]
INTRO=[[(0,1,D5),(2,1,A4)],[(0,1,C5),(2,1,A4)],[(0,1,D5),(1,1,F5),(2,1,E5)],[(0,2,C5),(2,1,A4),(3,1,B4)]]
mel=[]   # (time, dur s, midi, section)
for b in range(NB):
    s,b0,b1=sec(b);k=b-b0
    if s=='intro': c=INTRO[k%4] if k>=1 else []
    elif s=='verse': c=VERSE[k%4]
    elif s=='build':
        if k<2: c=[(i,1,[D5,E5][k%2] if i%2==0 else A4) for i in range(4)]
        elif k==2: c=[(i*.5,.5,[F5,E5,D5,E5][i%4]+(0 if i<4 else 3)) for i in range(8)]
        else: c=[(i*.5,.5,[A5,F5][i%2]) for i in range(4)]+[(2,2.0,B5)]
    elif s in('drop','drop2'):
        base=HOOKB if (k%8>=4 or (s=='drop2' and k>=8)) else HOOK; c=base[k%4]
    elif s=='break': c=BREAK[k%4]
    else: c=[(0,3,D5)] if k==0 else [(0,3,A4)] if k==2 else []
    for (bt,ln,m) in c: mel.append((T(b,bt),ln*B,m,s))
lead=buf();lead2=buf();prev=None
EV={'kick':[],'snare':[],'hat':[]}
def ev(n,t,g): EV[n].append((round(float(t),4),round(float(g),2)))
for i,(t,d,m,s) in enumerate(mel):
    nx=mel[i+1][0] if i+1<len(mel) else t+9; dd=min(d*0.94,nx-t-0.01)
    if s in('intro',): put(lead,bell(m,1.8,1.6),t,0.62,-0.1);put(lead2,bell(m+12,1.0,1.0),t,0.22,0.3)
    elif s=='break': put(lead,keys(m,2.4),t,0.62);put(lead,vox(m,dd,None,0.6),t,0.34)
    elif s=='outro': put(lead,vox(m,dd,None,0.6),t,0.4);put(lead,bell(m,2.4),t,0.4)
    else:
        put(lead,vox(m,dd,prev if (prev and t-mel[i-1][0]<0.6) else None),t,0.62)
        put(lead2,bell(m+12,0.7,2.6),t,0.26,0.25)
        if s!='verse': put(lead,vox(m-12,dd,None,0.7),t,0.20,-0.2)
        if s in('drop','drop2'): put(lead2,vox(m+7 if m<79 else m-5,dd,None,.8),t,0.17 if s=='drop' else .21,0.35)
    prev=m
# ---- backing
shine=buf();pads=buf();chords=buf();arp=buf();sub=buf();drums=buf();fx=buf();side=np.ones(N,np.float32)
K,CL,SN,HA,HO=kick2(),clap(),snare2(),hat(.028),hat(.10);SH=shaker();GH=snare2(.6)
def groove(b,lv,fill=False):  # two bars of drum and bass inside one slow bar; lv 0..1
    for h in(0,1):
        q=lambda x:T(b,h*2+x*.5)
        for x in([0,2.5] if h==0 else [0,1.75,2.5]):
            put(drums,K,q(x),.95*lv);ev('kick',q(x),lv);duck(q(x),.55*lv,.075)
        for x in(1,3): put(drums,SN,q(x),.98*lv);ev('snare',q(x),lv);duck(q(x),.30*lv,.06)
        for x,g in((1.75,.16),(2.25,.12),(3.75,.20)): put(drums,GH,q(x),g*lv,.1)
        for i in range(16): put(drums,HA,q(i*.25+(.028 if i%2 else 0)),(.62 if i%4==2 else .30 if i%2==0 else .19)*lv,(-.25 if i%2 else .2))
        for i in range(4): ev('hat',q(i+.5),lv)
        for i in range(8): put(drums,SH,q(i*.5+.25),.30*lv,.35)
        put(drums,HO,q(.5),.40*lv,-.1);put(drums,HO,q(2.5),.34*lv,-.1)
    if fill:
        for i,x in enumerate((2.5,2.75,3,3.25,3.5,3.625,3.75,3.875)): put(drums,SN,T(b,2+x*.5),(.30+.07*i)*lv,-.25+.07*i)
def reese(m,d,bright):
    n=int((d+.05)*SR);t=np.arange(n)/SR;f=mtof(m);y=saw(f*1.007,n,.1)+saw(f*.993,n,.6)+.6*saw(f*2.004,n,.3);y=morph(y,(.5+.5*np.sin(2*np.pi*t/(4*B)+m))*bright,170,1300);return np.tanh(y*.8)*adsr(n,.006,.8,.85,.03,d)

def duck(t,depth,rel):
    i=int(t*SR);n=int(rel*3.2*SR);e=1-depth*np.exp(-np.arange(n)/SR/rel);j=min(N,i+n);side[i:j]=np.minimum(side[i:j],e[:j-i])
STAB={0:[(0,.7),(.75,.7),(1.5,.45),(2.5,.45),(3,.9)],1:[(0,.7),(.75,.7),(1.5,.45),(2,.4),(2.75,.7),(3.5,.45)]}
for b in range(NB):
    s,b0,b1=sec(b);k=b-b0;c=CH[b%8];r=ROOT[b%8];t0=T(b)
    # pad: always there, breathing
    op={'intro':.30+.09*k,'verse':.35,'build':.4+.12*k,'drop':.45,'drop2':.55,'break':.42,'outro':.3}[s]
    for j,m in enumerate(c[1:]):
        x=supersaw(m,BAR,0.35,0.11,5); n=x.shape[1]; e=adsr(n,0.25,2,0.85,0.35,BAR); x=filt(x,'low',500+3400*op,2)*e; put(pads,x,t0,0.115*(1 if s not in('drop','drop2') else .7),0)
    if s in('drop','drop2'):
        for bt,ln in STAB[k%2]:
            d=ln*B
            for m in c[1:]+([c[4]+12] if s=='drop2' else [c[2]+12]):
                x=supersaw(m,d,0.07,0.17,7); n=x.shape[1]; tt=np.arange(n)/SR; x=morph(x,0.35+0.65*np.exp(-tt/0.28),900,11000)*adsr(n,.006,.5,.75,.07,d); put(chords,x,T(b,bt),0.195)
        for bt,ln,dm in ((0,.72,0),(.75,.45,0),(1.25,.70,0),(2,.45,0),(2.5,.45,12 if k%2 else 7),(3,.95,0)):
            d=ln*B*.94;n=int((d+.04)*SR);put(sub,(np.sin(2*np.pi*mtof(r)*np.arange(n)/SR)*adsr(n,.004,.9,.9,.02,d)*.66).astype(np.float32),T(b,bt),.95)
            put(sub,reese(r+dm,d,.75 if s=='drop' else 1.),T(b,bt),.20)
        groove(b,1.0,k%4==3)
        if s=='drop2':
            for i in range(8): put(shine,hat(.22),T(b,i*.5),.26,.3)
        if k%8==0: put(fx,crash(),t0,.9)
        for i in range(16):
            m=[c[1],c[2],c[3],c[4]][(i*3)%4]+12; put(arp,bell(m,.35,1.4),T(b,i*.25),.12 if s=='drop' else .17,.5*np.sin(i*1.3))
    if s=='verse':
        groove(b,.42 if k<4 else .60,k==7)
        n=int(BAR*SR);put(sub,(np.sin(2*np.pi*mtof(r)*np.arange(n)/SR)*adsr(n,.02,2,.9,.05,BAR*.95)*.5).astype(np.float32),t0,.46)
    if s in('intro','verse','break','build','outro'):
        den={'intro':8,'verse':8,'break':8,'build':16,'outro':4}[s]
        for i in range(den):
            m=(c[1:]+[c[2]+12,c[3]+12])[[0,2,1,3,4,2,5,3][i%8]]+(12 if s=='intro' else 0); g=.15 if s!='build' else .06+.013*k
            put(arp,bell(m,.6,1.3),T(b,i*4/den),g,.45*np.sin(i*2.1+b))
    if s=='build':
        dv=[8,8,16,32][k]
        for i in range(dv):
            if k==3 and i>=16: continue
            put(drums,SN,T(b,i*4/dv),.12+.07*k+.16*(i/dv),0);ev('snare',T(b,i*4/dv),.25+.12*k+.2*i/dv)
        if k<3:
            for i in range(8): put(drums,K,T(b,i*.5),.60);ev('kick',T(b,i*.5),.6);duck(T(b,i*.5),.45,.07)
        for i in range(4 if k<3 else 2):
            for m in c[1:]:
                x=supersaw(m,.40*B,.05,.15,5);n=x.shape[1];put(chords,filt(x,'low',900+1900*k,2)*adsr(n,.005,.3,.6,.05,.4*B),T(b,i+.5),.085+.036*k)
        if k==0: put(fx,riser(BAR*3.5),t0,1.0)
        if k==3: put(fx,crash(1.4)[:,::-1][:, -int(2*B*SR):],T(b,2),.5)
    if s=='drop' and k==0 or s=='drop2' and k==0: put(fx,boom(),t0,.9);put(fx,crash(3.4),t0,1.0)
    if s in('break','outro') and k==0: put(fx,boom(),t0,.7);put(fx,crash(3.2),t0,.7)
    if s=='intro' and k>=1 or s=='break' and k>=4:
        for i in range(16): put(drums,HA,T(b,i*.25),(.26 if i%4==2 else .13)*(1 if s=='intro' else 1.1),.25*(-1)**i)
        for x in(0,1.25,2,3.25): put(drums,filt(K,'low',700,1),T(b,x),.34);ev('kick',T(b,x),.45)
    if s=='break':
        n=int(BAR*SR);put(sub,(np.sin(2*np.pi*mtof(r)*np.arange(n)/SR)*adsr(n,.05,3,.9,.2,BAR*.9)*.4).astype(np.float32),t0,.8)
def reverb(x,d,g,lo=350,hi=8000,pre=.018):
    n=int(d*1.3*SR);t=np.arange(n)/SR;ir=rng.standard_normal((2,n)).astype(np.float32)*np.exp(-t/d*6.9).astype(np.float32);ir=filt(filt(ir,'high',lo,1),'low',hi,1);ir/=np.sqrt((ir**2).sum(1,keepdims=True))
    y=np.stack([fftconvolve(x[c],ir[c])[:N] for c in(0,1)]).astype(np.float32);p=int(pre*SR);y=np.roll(y,p,1);y[:,:p]=0;return y*g
def pingpong(x,dt,fb,g,n=5):
    o=np.zeros_like(x);y=filt(filt(x,'high',500,1),'low',5200,1)
    for i in range(1,n+1):
        p=int(dt*i*SR);z=y if i%2 else y[::-1];o[:,p:]+=z[:,:N-p]*fb**(i-1)
    return o*g
def sat(x,d): return np.tanh(x*d)/np.tanh(d)
S1=side[None];Sh=1-(1-side[None])*.55
lead*=1.18;lead2*=1.18
def voice(x): y=filt(x,'high',180,1);y=y+filt(y,'high',3000,1)*.45;y=y+pingpong(y,.75*B,.42,.24)+reverb(y,2.4,.34);return y*Sh*.95
# four layers. The game opens and closes them with the way you play.
bed=filt(pads,'high',150,1)*S1+reverb(pads,3.2,.35)*Sh
chords=chords+filt(chords,'high',3500,1)*.5
bed+=filt(chords,'high',140,1)*S1+reverb(chords,1.8,.22)*S1
bed+=filt(sub,'low',900,1)*.80*(1-(1-side[None])*.92)
bed+=fx+reverb(fx,3,.25)
drm=(drums+filt(drums,'high',2500,1)*.35)*1.22+reverb(filt(drums,'high',700,1),1.1,.12)
shn=arp*Sh+pingpong(arp,.75*B,.5,.45)+reverb(arp,2.6,.55)+voice(lead2)+shine*1.2*Sh
ld=voice(lead)
one=lambda x:np.stack([x.mean(0)]*2)
drm=one(drm);ld=one(ld);shn=one(shn)*1.12
mix=bed+drm+ld+shn;pk=np.percentile(np.abs(mix),99.95);g=1/pk*1.02
bed=bed*g;drm=drm*g;ld=ld*g;shn=shn*g
# shared limiter gain so that the two stems still sum to a clean master
m=np.abs(bed+drm+ld+shn).max(0);w=int(.004*SR);from scipy.ndimage import maximum_filter1d,uniform_filter1d
gr=np.minimum(1,.93/np.maximum(maximum_filter1d(m,2*w),1e-6));gr=uniform_filter1d(gr,2*w).astype(np.float32)
fo=np.ones(N,np.float32);e=int(2.2*SR);fo[-e:]=np.linspace(1,0,e)**1.5
bed=bed*gr*fo;drm=drm*gr*fo;ld=ld*gr*fo;shn=shn*gr*fo;bk=bed+drm+shn;tot=bk+ld
print('peak',np.abs(tot).max(),'rms dB',20*np.log10(np.sqrt((tot**2).mean())),'len',N/SR)
def enc(nm,x,args):
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac',str(x.shape[0]),'-i','-','-c:a','libmp3lame',*args,'-write_xing','1',f'../assets/first-light-{nm}.mp3'],stdin=subprocess.PIPE);p.communicate(np.clip(x,-1,1).T.astype('<f4').tobytes())
enc('bed',bed,['-b:a','128k'])
enc('drums-lead',np.stack([drm[0],ld[0]]),['-b:a','144k' if False else '160k','-joint_stereo','0'])   # drums on the left track, the melody on the right
enc('shine',shn[:1],['-b:a','64k'])
_d=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i','../assets/first-light-bed.mp3','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout,np.float32)[::2]
HEAD=round(float(np.argmax(np.abs(_d)>.0025)/SR),5);print('head',HEAD)
# the loudness of the melody and of the whole song, thirty times a second
def envl(x,hz=30):
    h=SR/hz;n=int(x.shape[1]/h);y=np.array([np.sqrt((x[0,int(i*h):int((i+1)*h)]**2).mean()) for i in range(n)]);return [int(v) for v in np.clip(y/np.percentile(y,99)*99,0,99)]
for k in EV: EV[k].sort()
meta={'title':'First Light','bpm':BPM,'t0':LEADIN,'bars':NB,'dur':N/SR,'head':HEAD,'sections':[{'name':s,'from':a,'to':b} for s,a,b in SEC],'events':EV,'leadEnv':envl(ld),'chords':[[round(T(b),4),ROOT[b%8]%12,CH[b%8][1:]] for b in range(NB)],'melody':[[round(t,4),round(d,4),m] for t,d,m,s in mel]}
json.dump(meta,open('../assets/first-light.json','w'),separators=(',',':'));tot.T.astype('<f4').tofile('/tmp/w/song.f32')
rms=[20*np.log10(np.sqrt((tot[:,int(T(b)*SR):int(T(b+4)*SR)]**2).mean())+1e-9) for b in range(0,NB,4)];print([round(float(x),1) for x in rms])

from numpy.fft import rfft,rfftfreq
def bands(x):
    X=np.abs(rfft(x*np.hanning(len(x))))**2;fr=rfftfreq(len(x),1/SR);e=[30,60,120,250,500,1000,2000,4000,8000,16000];v=[10*np.log10(X[(fr>=a)&(fr<b)].sum()+1e-9) for a,b in zip(e[:-1],e[1:])];return [round(q-max(v),1) for q in v]
for nm,b in(('intro',0),('verse',6),('build',12),('drop',20),('break',34),('drop2',50)): 
    a,c=int(T(b)*SR),int(T(b+4)*SR);print(nm,'mix',bands(tot[0,a:c]),'lead/back dB',round(10*np.log10((ld[:,a:c]**2).mean()/(bk[:,a:c]**2).mean()),1))

# how clearly the drums speak in the drop: energy right after each backbeat against the moment before it
x=filt(tot.mean(0),'high',1500,2);r=[]
for b in range(20,28):
    for q in(.5,1.5,2.5,3.5):
        i=int(T(b,q)*SR);r.append(10*np.log10((x[i:i+1800]**2).mean()/(x[i-2600:i-800]**2).mean()))
print('snare over bed dB',round(float(np.median(r)),1))

rm=lambda x:round(float(10*np.log10((x**2).mean()+1e-12)),1);a,c=int(T(20)*SR),int(T(28)*SR);print('drop layers dB: bed',rm(bed[:,a:c]),'drums',rm(drm[:,a:c]),'lead',rm(ld[:,a:c]),'shine',rm(shn[:,a:c]))
print({k:len(v) for k,v in EV.items()})
