// Bakes the pasture: eroded mountain land (tileable), a mat of grass seen from above (tileable), and four trees.
// gcc -O3 -march=native -ffast-math bake_pasture.c -o bake_pasture -lm ; ./bake_pasture terrain|grass|trees out.raw
#include<stdio.h>
#include<stdlib.h>
#include<string.h>
#include<math.h>
#include<stdint.h>
static uint32_t S=1234567;static inline uint32_t ri(){S^=S<<13;S^=S>>17;S^=S<<5;return S;}static inline float rf(){return(ri()>>8)*(1.f/16777216.f);}static inline float rr(float a,float b){return a+(b-a)*rf();}static float rg(){float u=rf()+1e-7f,v=rf();return sqrtf(-2*logf(u))*cosf(6.2831853f*v);}
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;}static inline float lp(float a,float b,float t){return a+(b-a)*t;}static inline float ss(float a,float b,float x){float t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);}
// periodic gradient noise
static float gh(int x,int y,int s,float fx,float fy){uint32_t h=(uint32_t)x*374761393u+(uint32_t)y*668265263u+(uint32_t)s*2147483647u;h=(h^(h>>13))*1274126177u;h^=h>>16;float a=(h&0xffff)*(6.2831853f/65536);return cosf(a)*fx+sinf(a)*fy;}
static float pn(float x,float y,int p,int s){int ix=(int)floorf(x),iy=(int)floorf(y);float fx=x-ix,fy=y-iy;float u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10);
#define W_(a) ((((a)%p)+p)%p)
  float a=gh(W_(ix),W_(iy),s,fx,fy),b=gh(W_(ix+1),W_(iy),s,fx-1,fy),c=gh(W_(ix),W_(iy+1),s,fx,fy-1),d=gh(W_(ix+1),W_(iy+1),s,fx-1,fy-1);return 1.5f*lp(lp(a,b,u),lp(c,d,u),v);}

static void terrain(const char*out){enum{N=512};static float h[N*N],b1[N*N],b2[N*N];
  for(int y=0;y<N;y++)for(int x=0;x<N;x++){float u=x/(float)N,v=y/(float)N;float wx=pn(u*3,v*3,3,11)*.10f+pn(u*7,v*7,7,12)*.03f,wy=pn(u*3,v*3,3,13)*.10f+pn(u*7,v*7,7,14)*.03f;u+=wx;v+=wy;// ridges and spurs: every finer layer is held back where the land is already steep
    float a=1,sum=0,dx=0,dy=0;int f=2;for(int o=0;o<8;o++){float e=.004f,X=u*f+o*.37f,Y=v*f+o*.61f,n=pn(X,Y,f,20+o),nx=(pn(X+e,Y,f,20+o)-n)/e,ny=(pn(X,Y+e,f,20+o)-n)/e;if(o<3){float s0=n<0?-1:1;n=.42f-fabsf(n)*1.25f;nx*=-s0*1.25f;ny*=-s0*1.25f;}dx+=nx*a*.72f;dy+=ny*a*.72f;sum+=a*n/(1+dx*dx+dy*dy);a*=.52f;f*=2;}h[y*N+x]=(sum+.6f)*78;}
  // water finds its way down and carves the gullies (droplets on a torus)
  enum{R=3};float bw[(2*R+1)*(2*R+1)];float bs=0;for(int j=-R;j<=R;j++)for(int i=-R;i<=R;i++){float d=sqrtf(i*i+j*j),w=d<R?R-d:0;bw[(j+R)*(2*R+1)+i+R]=w;bs+=w;}for(int i=0;i<(2*R+1)*(2*R+1);i++)bw[i]/=bs;
#define H(x,y) h[(((y)&(N-1))*N)+((x)&(N-1))]
  for(int it=0;it<130000;it++){float px=rf()*N,py=rf()*N,dx=0,dy=0,sp=1,wa=1,sed=0;for(int l=0;l<90;l++){int ix=(int)floorf(px),iy=(int)floorf(py);float u=px-ix,v=py-iy;float a=H(ix,iy),b=H(ix+1,iy),c=H(ix,iy+1),d=H(ix+1,iy+1);float gx=(b-a)*(1-v)+(d-c)*v,gy=(c-a)*(1-u)+(d-b)*u,hh=a*(1-u)*(1-v)+b*u*(1-v)+c*(1-u)*v+d*u*v;
      dx=dx*.05f-gx*.95f;dy=dy*.05f-gy*.95f;float L=sqrtf(dx*dx+dy*dy);if(L<1e-5f)break;dx/=L;dy/=L;px+=dx;py+=dy;int jx=(int)floorf(px),jy=(int)floorf(py);float s=px-jx,t=py-jy;float nh=H(jx,jy)*(1-s)*(1-t)+H(jx+1,jy)*s*(1-t)+H(jx,jy+1)*(1-s)*t+H(jx+1,jy+1)*s*t,dh=nh-hh;
      float cap=fmaxf(-dh,.004f)*sp*wa*5.5f;if(sed>cap||dh>0){float q=dh>0?fminf(dh,sed):(sed-cap)*.05f;sed-=q;H(ix,iy)+=q*(1-u)*(1-v);H(ix+1,iy)+=q*u*(1-v);H(ix,iy+1)+=q*(1-u)*v;H(ix+1,iy+1)+=q*u*v;}
      else{float q=fminf((cap-sed)*.16f,-dh);for(int j=-R;j<=R;j++)for(int i=-R;i<=R;i++){float w=bw[(j+R)*(2*R+1)+i+R];if(w>0)H(ix+i,iy+j)-=q*w;}sed+=q;}
      sp=sqrtf(fmaxf(0,sp*sp-dh*3.5f));wa*=.982f;}}
  // grass softens everything a little
  for(int p=0;p<3;p++){memcpy(b1,h,sizeof h);for(int y=0;y<N;y++)for(int x=0;x<N;x++){
#define B(q,x,y) q[(((y)&(N-1))*N)+((x)&(N-1))]
      h[y*N+x]=(B(b1,x,y)*4+2*(B(b1,x+1,y)+B(b1,x-1,y)+B(b1,x,y+1)+B(b1,x,y-1))+B(b1,x+1,y+1)+B(b1,x-1,y+1)+B(b1,x+1,y-1)+B(b1,x-1,y-1))/16;}}
  // cavities: how far a point lies below its surroundings
  memcpy(b1,h,sizeof h);for(int p=0;p<40;p++){for(int y=0;y<N;y++)for(int x=0;x<N;x++)b2[y*N+x]=(B(b1,x,y)*2+B(b1,x+1,y)+B(b1,x-1,y)+B(b1,x,y+1)+B(b1,x,y-1))/6;memcpy(b1,b2,sizeof b1);}
  float lo=1e9,hi=-1e9;for(int i=0;i<N*N;i++){lo=fminf(lo,h[i]);hi=fmaxf(hi,h[i]);}fprintf(stderr,"terrain %f..%f\n",lo,hi);static uint8_t o[N*N*3];for(int i=0;i<N*N;i++){int v=(int)((h[i]-lo)/(hi-lo)*65535);o[i*3]=v>>8;o[i*3+1]=v&255;o[i*3+2]=(uint8_t)cl(128+(h[i]-b1[i])*14,0,255);}FILE*f=fopen(out,"wb");fwrite(o,1,sizeof o,f);fclose(f);}

static void grass(const char*out){enum{N=1024};static float z[N*N];static uint8_t o[N*N*3];for(int i=0;i<N*N;i++){z[i]=0;o[i*3]=16;o[i*3+1]=128;o[i*3+2]=0;}
  for(int k=0;k<150000;k++){float x=rf()*N,y=rf()*N;float fl=pn(x/N*4,y/N*4,4,3)*2.2f+pn(x/N*9,y/N*9,9,4)*1.2f;float a=1.2f+fl+rg()*.55f,L=rr(34,96)*(.75f+.5f*(pn(x/N*6,y/N*6,6,5)+.5f)),cv=rg()*.012f,tip=rr(.35f,1)*(.7f+.5f*(pn(x/N*5,y/N*5,5,6)+.5f)),w0=rr(1.5f,3.1f),br=rr(.72f,1.12f);int hue=(int)cl(128+rg()*46+pn(x/N*7,y/N*7,7,8)*70,0,255);
    for(float t=0;t<L;t+=.55f){float u=t/L;x+=cosf(a)*.55f;y+=sinf(a)*.55f;a+=cv*.55f;float w=w0*(1-u*u)*(.55f+.45f*fminf(1,u*4)),zz=tip*(1-(1-u)*(1-u)),nx=-sinf(a),ny=cosf(a);for(float s=-w;s<=w;s+=.5f){int ix=(int)floorf(x+nx*s)&(N-1),iy=(int)floorf(y+ny*s)&(N-1);int i=iy*N+ix;if(zz>z[i]){z[i]=zz;float sh=.10f+.90f*zz;sh*=br*(1-.22f*(s/w*.5f+.5f))*(1+.10f*(fabsf(s)<.6f));o[i*3]=(uint8_t)cl(sh*235,0,255);o[i*3+1]=hue;o[i*3+2]=(uint8_t)(zz*255);}}}}
  FILE*f=fopen(out,"wb");fwrite(o,1,sizeof o,f);fclose(f);}

// ---- trees
typedef struct{float x,y,z;}V;static V v3(float x,float y,float z){V a={x,y,z};return a;}static V ad(V a,V b){return v3(a.x+b.x,a.y+b.y,a.z+b.z);}static V mu(V a,float k){return v3(a.x*k,a.y*k,a.z*k);}static float dt(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static V nm(V a){float l=sqrtf(dt(a,a))+1e-9f;return mu(a,1/l);}static V rs(){V a;do a=v3(rf()*2-1,rf()*2-1,rf()*2-1);while(dt(a,a)>1);return nm(a);}
typedef struct{V p,n;float r;int c;}Leaf;typedef struct{V a,b;float ra,rb;}Seg;static Leaf*LF;static int nL;static Seg*SG;static int nS;
static void puff(V c,float r,int n,int id){for(int i=0;i<n;i++){V d=rs();float q=powf(rf(),.42f);V o=v3(d.x*r*q,d.y*r*q*.72f,d.z*r*q);LF[nL].p=ad(c,o);LF[nL].n=nm(ad(mu(rs(),.8f),d));LF[nL].r=rr(.0135f,.0225f);LF[nL].c=id;nL++;}}
static int spread;static float upT,outT,puffR;static int puffN;
static void grow(V p,V d,float len,float r,int depth,int maxd){int st=(int)(len/.07f)+1;float dl=len/st;for(int i=0;i<st;i++){V q=ad(p,mu(d,dl));float r1=r*(1-.45f*(i+1)/st);SG[nS++]=(Seg){p,q,r*(1-.45f*i/st),r1};p=q;V out=nm(v3(p.x,0,p.z));d=nm(ad(ad(d,mu(rs(),.16f+.05f*depth)),ad(mu(v3(0,1,0),upT*.05f),mu(out,outT*.05f*(depth>0)))));
      if(depth>=maxd-1&&i>0&&rf()<.55f)puff(ad(p,mu(rs(),.10f)),puffR*rr(.5f,1.0f),(int)(puffN*rr(.4f,.9f)),ri()&255);}
  if(depth>=maxd){puff(p,puffR*rr(.8f,1.25f),puffN,ri()&255);return;}
  int k=depth==0?spread:2+(rf()<.45f);float off=rf()*6.28f;for(int i=0;i<k;i++){float a=off+6.2831853f*i/k+rg()*.25f,t=depth==0?rr(.62f,.98f):rr(.45f,.85f);V u=nm(fabsf(d.y)<.9f?v3(d.z,0,-d.x):v3(1,0,0)),w=v3(d.y*u.z-d.z*u.y,d.z*u.x-d.x*u.z,d.x*u.y-d.y*u.x);V e=nm(ad(mu(d,cosf(t)),ad(mu(u,cosf(a)*sinf(t)),mu(w,sinf(a)*sinf(t)))));grow(p,e,len*rr(.60f,.82f)*(depth==0?.92f:1),r*(depth==0?.52f:.60f)*rr(.8f,1.1f),depth+1,maxd);}}
enum{G=112};static float den[G][G][G];static float BX=2.9f;
static inline float at(V p){int x=(int)((p.x/BX*.5f+.5f)*G),y=(int)(p.y/(2*BX)*G),z=(int)((p.z/BX*.5f+.5f)*G);return(x<0||y<0||z<0||x>=G||y>=G||z>=G)?0:den[z][y][x];}
static float thru(V p,V l,float step,int n,float k){k*=.9f;float s=0;p=ad(p,mu(l,step*.8f));for(int i=0;i<n;i++){s+=at(p);p=ad(p,mu(l,step));}return expf(-s*step*k);}
static void trees(const char*out){enum{T=768,Q=4,M=T*Q};LF=malloc(sizeof(Leaf)*6000000);SG=malloc(sizeof(Seg)*400000);uint8_t*AT=calloc(T*2*T*2,6);float*zb=malloc(sizeof(float)*M*M);float*cb=malloc(sizeof(float)*M*M*4);
  for(int k=0;k<4;k++){S=9001+k*7717;nL=nS=0;float tr,tl;int md;V d0=v3(0,1,0);
    if(k==0){spread=6;upT=.55f;outT=1.15f;puffR=.25f;puffN=330;tr=.095f;tl=.80f;md=4;}
    else if(k==1){spread=5;upT=.50f;outT=1.25f;puffR=.24f;puffN=320;tr=.092f;tl=.78f;md=4;d0=nm(v3(.30f,1,.05f));}
    else if(k==2){spread=6;upT=1.5f;outT=.55f;puffR=.27f;puffN=340;tr=.10f;tl=.74f;md=4;}
    else{spread=5;upT=2.1f;outT=.30f;puffR=.23f;puffN=300;tr=.075f;tl=.86f;md=4;}
    grow(v3(0,0,0),d0,tl,tr,0,md);
    float y1=0,x0=9,x1=-9;for(int i=0;i<nL;i++){y1=fmaxf(y1,LF[i].p.y);x0=fminf(x0,LF[i].p.x);x1=fmaxf(x1,LF[i].p.x);}float cx=k==1?(x0+x1)/2:0,ex=fmaxf(x1-cx,cx-x0),sc=fminf((T*.96f)/y1,(T*.485f)/ex);fprintf(stderr,"tree %d leaves %d segs %d h %.2f halfw %.2f px/m %.0f trunk at %.3f\n",k,nL,nS,y1,ex,sc,.5f-cx*sc/T);
    memset(den,0,sizeof den);for(int i=0;i<nL;i++){V p=LF[i].p;int x=(int)((p.x/BX*.5f+.5f)*G),y=(int)(p.y/(2*BX)*G),z=(int)((p.z/BX*.5f+.5f)*G);if(x>=0&&y>=0&&z>=0&&x<G&&y<G&&z<G)den[z][y][x]+=LF[i].r*LF[i].r*2.0f/powf(2*BX/G,3);}
    for(int i=0;i<M*M;i++)zb[i]=-1e9;memset(cb,0,sizeof(float)*M*M*4);uint8_t*mk=calloc(M*M,2);
    V Lt=nm(v3(-.42f,.80f,.45f)),Lb=nm(v3(.12f,.34f,-1));V dirs[14];for(int i=0;i<14;i++)dirs[i]=nm(ad(rs(),v3(0,.35f,.15f)));
#define PX(X) ((int)((((X)-cx)*sc+T*.5f)*Q))
#define PY(Y) ((int)(M-1-(Y)*sc*Q))
    for(int i=0;i<nS;i++){Seg s=SG[i];float L=sqrtf(dt(ad(s.b,mu(s.a,-1)),ad(s.b,mu(s.a,-1))));int n=(int)(L*sc*Q/2)+1;for(int j=0;j<n;j++){float t=j/(float)n,r=lp(s.ra,s.rb,t);V c=ad(mu(s.a,1-t),mu(s.b,t));float occ=thru(c,Lt,.12f,18,.55f),bk=thru(c,Lb,.12f,18,.55f);int R=(int)(r*sc*Q)+1,X=PX(c.x),Y=PY(c.y);for(int yy=-R;yy<=R;yy++)for(int xx=-R;xx<=R;xx++){float dx=xx/(float)R,dy=-yy/(float)R,q=dx*dx+dy*dy;if(q>1)continue;int px=X+xx,py=Y+yy;if(px<0||py<0||px>=M||py>=M)continue;float nz=sqrtf(1-q),z=c.z+nz*r;int I=py*M+px;if(z>zb[I]){zb[I]=z;V nn=v3(dx,dy,nz);float bark=.80f+.35f*pn(px*.045f,py*.012f,64,77);cb[I*4]=cl(dt(nn,Lt),0,1)*occ*bark;cb[I*4+1]=powf(1-nz,2)*bk;cb[I*4+2]=(.35f+.4f*nz)*bark;cb[I*4+3]=1;mk[I*2]=255;mk[I*2+1]=128;}}}}
    for(int i=0;i<nL;i++){Leaf*f=&LF[i];float tt=thru(f->p,Lt,.10f,22,.62f),tb=thru(f->p,Lb,.10f,26,.62f),ao=0;for(int j=0;j<14;j++)ao+=thru(f->p,dirs[j],.13f,9,.55f);ao/=14;float br=rr(.80f,1.12f);float R=f->r*sc*Q;int X=PX(f->p.x),Y=PY(f->p.y),IR=(int)R+1;V n=f->n;if(n.z<0)n=mu(n,-1);float nz=fmaxf(n.z,.30f);float ph=rf()*6.28f;float dl=fabsf(dt(n,Lt))*.55f+.45f;V ax=nm(v3(n.y,-n.x,1e-4f));
      for(int yy=-IR;yy<=IR;yy++)for(int xx=-IR;xx<=IR;xx++){float a=(xx*ax.x+(-yy)*ax.y)/R,b=(-xx*ax.y+(-yy)*ax.x)/(R*nz);float q=a*a+b*b;if(q>1)continue;float an=atan2f(b,a)*2.5f+ph;float ed=.62f+.38f*fabsf(cosf(an));if(q>ed*ed)continue;int px=X+xx,py=Y+yy;if(px<0||py<0||px>=M||py>=M)continue;float z=f->p.z+(1-q)*.01f;int I=py*M+px;if(z>zb[I]){zb[I]=z;float in=.82f+.18f*sqrtf(q);cb[I*4]=tt*dl*br*in;cb[I*4+1]=tb*br;cb[I*4+2]=ao*br*in;cb[I*4+3]=1;mk[I*2]=0;mk[I*2+1]=f->c;}}}
    int ox=(k&1)*T,oy=(k>>1)*T;for(int y=0;y<T;y++)for(int x=0;x<T;x++){float s[6]={0};int n=0;for(int j=0;j<Q;j++)for(int i=0;i<Q;i++){int I=(y*Q+j)*M+x*Q+i;if(cb[I*4+3]>0){for(int c=0;c<3;c++)s[c]+=cb[I*4+c];s[4]+=mk[I*2];s[5]+=mk[I*2+1];n++;}}uint8_t*o=AT+((oy+y)*T*2+ox+x)*6;if(n){o[0]=(uint8_t)cl(s[0]/n*255,0,255);o[1]=(uint8_t)cl(s[1]/n*255,0,255);o[2]=(uint8_t)cl(s[2]/n*255,0,255);o[4]=(uint8_t)(s[4]/n);o[5]=(uint8_t)(s[5]/n);}o[3]=(uint8_t)(n*255/(Q*Q));}free(mk);}
  FILE*f=fopen(out,"wb");fwrite(AT,1,T*2*T*2*6,f);fclose(f);}
int main(int c,char**v){if(c<3)return 1;if(v[1][0]=='t'&&v[1][1]=='e')terrain(v[2]);else if(v[1][0]=='g')grass(v[2]);else trees(v[2]);return 0;}
