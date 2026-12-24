// Bakes relightable cumulus sprites and a tiling cloud-ground tile.
// sprites: R = key light, G = light from behind (silver lining), B = sky light, A = coverage
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <omp.h>
typedef float f;
static unsigned long long S=88172645463325252ull;
static f rnd(){S^=S<<13;S^=S>>7;S^=S<<17;return (f)((S>>11)*(1.0/9007199254740992.0));}
static f R(f a,f b){return a+(b-a)*rnd();}
static f clampf(f x,f a,f b){return x<a?a:x>b?b:x;}
static f ss(f a,f b,f x){x=clampf((x-a)/(b-a),0,1);return x*x*(3-2*x);}
#define NN 128
static f *noiseV;
static inline f vol(const f*v,int X,int Y,int Z,f x,f y,f z){ // clamped trilinear, voxel coords
  if(x<0||y<0||z<0||x>=X-1||y>=Y-1||z>=Z-1)return 0;
  int i=(int)x,j=(int)y,k=(int)z;f a=x-i,b=y-j,c=z-k;const f*p=v+((size_t)k*Y+j)*X+i;size_t q=(size_t)X*Y;
  f p0=(p[0]*(1-a)+p[1]*a)*(1-b)+(p[X]*(1-a)+p[X+1]*a)*b,p1=(p[q]*(1-a)+p[q+1]*a)*(1-b)+(p[q+X]*(1-a)+p[q+X+1]*a)*b;return p0*(1-c)+p1*c;}
static f noise(f x,f y,f z){x-=floorf(x);y-=floorf(y);z-=floorf(z);x*=NN;y*=NN;z*=NN;int i=(int)x,j=(int)y,k=(int)z;f a=x-i,b=y-j,c=z-k;
  int i1=(i+1)%NN,j1=(j+1)%NN,k1=(k+1)%NN;i%=NN;j%=NN;k%=NN;
  #define N(i,j,k) noiseV[((k)*NN+(j))*NN+(i)]
  return ((N(i,j,k)*(1-a)+N(i1,j,k)*a)*(1-b)+(N(i,j1,k)*(1-a)+N(i1,j1,k)*a)*b)*(1-c)+((N(i,j,k1)*(1-a)+N(i1,j,k1)*a)*(1-b)+(N(i,j1,k1)*(1-a)+N(i1,j1,k1)*a)*b)*c;}
static void makeNoise(){noiseV=malloc(sizeof(f)*NN*NN*NN);int F[3]={5,11,23};f W[3]={0.55,0.29,0.16};
  f*pt[3];for(int o=0;o<3;o++){int n=F[o]*F[o]*F[o]*3;pt[o]=malloc(sizeof(f)*n);for(int i=0;i<n;i++)pt[o][i]=rnd();}
  #pragma omp parallel for
  for(int k=0;k<NN;k++)for(int j=0;j<NN;j++)for(int i=0;i<NN;i++){f s=0;
    for(int o=0;o<3;o++){int n=F[o];f x=(i+.5f)/NN*n,y=(j+.5f)/NN*n,z=(k+.5f)/NN*n;int a=x,b=y,c=z;f m=9;
      for(int dz=-1;dz<=1;dz++)for(int dy=-1;dy<=1;dy++)for(int dx=-1;dx<=1;dx++){int A=(a+dx+n)%n,B=(b+dy+n)%n,C=(c+dz+n)%n;f*q=pt[o]+((C*n+B)*n+A)*3;
        f ex=a+dx+q[0]-x,ey=b+dy+q[1]-y,ez=c+dz+q[2]-z,d=ex*ex+ey*ey+ez*ez;if(d<m)m=d;}
      s+=W[o]*clampf(1-sqrtf(m),0,1);}
    noiseV[(k*NN+j)*NN+i]=s;}
}
typedef struct{f x,y,z,r;}Sp;static Sp sp[60000];static int ns;
static void add(f x,f y,f z,f r){if(ns<60000)sp[ns++]=(Sp){x,y,z,r};}
static void grow(f x,f y,f z,f r,int d,f up){add(x,y,z,r);if(!d)return;int n=d==2?13:9;
  for(int i=0;i<n;i++){f u=R(-1,1),t=R(0,6.2832f),q=sqrtf(1-u*u);f dx=q*cosf(t),dz=q*sinf(t),dy=u;dy=dy*0.8f+up;f l=sqrtf(dx*dx+dy*dy+dz*dz);f rr=r*R(0.32,0.56);
    grow(x+dx/l*r*0.82f,y+dy/l*r*0.82f,z+dz/l*r*0.82f,rr,d-1,up);}}
// one sprite: world box [-ax,ax]x[0,ay]x[-az,az] in units where the image height = ay
static void render(int W,int H,f ax,f ay,f az,f nscale,f erode,f soft,f dens,f baseFade,unsigned char*atl,int AW,int ox,int oy){
  int X=W*5/8,Y=H*5/8;f vx=2*ax/X;int Z=(int)(2*az/vx);size_t NV=(size_t)X*Y*Z;f*D=malloc(NV*sizeof(f));for(size_t i=0;i<NV;i++)D[i]=1e3;
  for(int s=0;s<ns;s++){Sp q=sp[s];f m=q.r*1.5f+0.03f;int i0=(q.x-m+ax)/vx,i1=(q.x+m+ax)/vx+1,j0=(q.y-m)/vx,j1=(q.y+m)/vx+1,k0=(q.z-m+az)/vx,k1=(q.z+m+az)/vx+1;
    if(i0<0)i0=0;if(j0<0)j0=0;if(k0<0)k0=0;if(i1>X)i1=X;if(j1>Y)j1=Y;if(k1>Z)k1=Z;
    #pragma omp parallel for if(k1-k0>16)
    for(int k=k0;k<k1;k++)for(int j=j0;j<j1;j++){f*d=D+((size_t)k*Y+j)*X;for(int i=i0;i<i1;i++){f a=(i+.5f)*vx-ax-q.x,b=(j+.5f)*vx-q.y,c=(k+.5f)*vx-az-q.z;f e=sqrtf(a*a+b*b+c*c)-q.r;
      // smooth union, small radius: keeps the creases between heads
      f k_=0.012f,h=k_-fabsf(d[i]-e);f mn=d[i]<e?d[i]:e;d[i]=h>0?mn-h*h*0.25f/k_:mn;}}}
  #pragma omp parallel for
  for(int k=0;k<Z;k++)for(int j=0;j<Y;j++)for(int i=0;i<X;i++){size_t id=((size_t)k*Y+j)*X+i;f d=D[id];if(d>0.12f){D[id]=0;continue;}f x=(i+.5f)*vx-ax,y=(j+.5f)*vx,z=(k+.5f)*vx-az;
    f n=noise(x*nscale+.3f,y*nscale+.1f,z*nscale+.7f)*0.72f+noise(x*nscale*2.7f,y*nscale*2.7f,z*nscale*2.7f)*0.28f;
    d+=erode*(0.62f-n);
    f v=clampf(-d/soft,0,1);v*=v*(3-2*v)*0.5f+0.5f;
    if(baseFade>0)v*=ss(0,baseFade,y+0.06f*(n-0.5f));
    f ex=fabsf(x)/ax;v*=1-ss(0.9f,0.99f,ex);v*=1-ss(0.965f,0.995f,y/ay);D[id]=v;}
  // light volumes at half resolution
  int x2=X/2,y2=Y/2,z2=Z/2;size_t N2=(size_t)x2*y2*z2;f*LA=calloc(N2,4),*LB=calloc(N2,4),*LC=calloc(N2,4);
  f dirs[3+6][3]={{-0.55,0.62,0.56},{0.10,0.34,-0.93},{0,0,0},{0,1,0},{0.6,0.7,0.35},{-0.6,0.7,0.35},{0.1,0.75,-0.6},{0.5,0.35,0.8},{-0.5,0.3,0.8}};
  #pragma omp parallel for schedule(dynamic,2)
  for(int k=0;k<z2;k++)for(int j=0;j<y2;j++)for(int i=0;i<x2;i++){size_t id=((size_t)k*y2+j)*x2+i;f cx=i*2+.5f,cy=j*2+.5f,cz=k*2+.5f;
    f o[9];for(int q=0;q<9;q++){if(q==2)continue;f*d=dirs[q];f l=sqrtf(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]);f t=0,step=2.2f,p=1.2f;int n=q<2?40:16;f g=q<2?1.075f:1.16f;
      for(int s=0;s<n;s++){f v=vol(D,X,Y,Z,cx+d[0]/l*p,cy+d[1]/l*p,cz+d[2]/l*p);t+=v*step;p+=step;step*=g;}o[q]=t*vx*dens;}
    #define MS(t) (0.62f*expf(-(t))+0.27f*expf(-(t)*0.28f)+0.11f*expf(-(t)*0.07f))
    LA[id]=MS(o[0]);LB[id]=MS(o[1]*0.9f);f a=0;for(int q=3;q<9;q++)a+=expf(-o[q]*0.42f);LC[id]=a/6;}
  #pragma omp parallel for schedule(dynamic,4)
  for(int py=0;py<H;py++)for(int px=0;px<W;px++){f ac[4]={0};
    for(int sy=0;sy<2;sy++)for(int sx=0;sx<2;sx++){f x=(px+.25f+.5f*sx)/W*X-.5f,y=(H-py-.25f-.5f*sy)/H*Y-.5f;f T=1,a=0,b=0,c=0;
      for(f z=Z-2;z>1;z-=0.75f){f v=vol(D,X,Y,Z,x,y,z);if(v<0.003f)continue;f tau=v*0.75f*vx*dens*1.6f,e=expf(-tau),w=T*(1-e);
        f pw=1-0.5f*expf(-v*2.2f*3);   // powder: creases stay a little darker
        a+=w*vol(LA,x2,y2,z2,x*.5f,y*.5f,z*.5f)*pw;b+=w*vol(LB,x2,y2,z2,x*.5f,y*.5f,z*.5f);c+=w*vol(LC,x2,y2,z2,x*.5f,y*.5f,z*.5f)*pw;T*=e;if(T<0.004f)break;}
      f A=1-T;ac[0]+=a;ac[1]+=b;ac[2]+=c;ac[3]+=A;}
    f A=ac[3]/4;unsigned char*o=atl+((size_t)(oy+py)*AW+ox+px)*4;f iA=ac[3]>1e-4f?1/ac[3]:0;
    o[0]=clampf(powf(ac[0]*iA,0.8f)*255,0,255);o[1]=clampf(powf(ac[1]*iA,0.8f)*255,0,255);o[2]=clampf(powf(ac[2]*iA,0.8f)*255,0,255);o[3]=clampf(A*255,0,255);}
  free(D);free(LA);free(LB);free(LC);
}
static void ground(const char*fn,int N){ // tiling carpet of rounded heads on heads
  f*h=calloc(N*N,4);
  int cnt[4]={30,190,900,2600};f rad[4]={0.14,0.062,0.027,0.0125};
  for(int l=0;l<4;l++){f*h0=malloc(N*N*4);memcpy(h0,h,N*N*4);
    for(int c=0;c<cnt[l];c++){f x=rnd(),y=rnd(),r=rad[l]*R(0.65,1.35);int ix=x*N,iy=y*N;f base=h0[iy*N+ix];
      if(l>0&&rnd()<0.0f)continue;f cz=l==0?R(-0.03,0.03):base-r*R(l==3?0.62:0.45,0.88);int m=r*N+2;
      for(int j=-m;j<=m;j++)for(int i=-m;i<=m;i++){f d2=(i*i+j*j)/(f)(N*N);if(d2>=r*r)continue;f v=cz+sqrtf(r*r-d2)*(l==0?0.9f:1.0f);int a=((iy+j)%N+N)%N,b=((ix+i)%N+N)%N;f*q=&h[a*N+b];
        f k=r*0.10f,hh=k-fabsf(*q-v),mx=*q>v?*q:v;*q=hh>0?mx+hh*hh*0.25f/k:mx;}}
    free(h0);}
  { // soften: warp the circles into irregular billows, melt the smallest creases, fill the deepest holes
    f*g=malloc(N*N*4);
    #pragma omp parallel for
    for(int j=0;j<N;j++)for(int i=0;i<N;i++){f x=(i+.5f)/N,y=(j+.5f)/N;f wx=(noise(x,y,0.13f)-0.5f)*0.050f+(noise(x*2,y*2,0.53f)-0.5f)*0.020f,wy=(noise(x,y,0.71f)-0.5f)*0.050f+(noise(x*2,y*2,0.33f)-0.5f)*0.020f;
      f u=(x+wx)*N,v=(y+wy)*N;int a=floorf(u),b=floorf(v);f p=u-a,q=v-b;int a0=((a%N)+N)%N,a1=(a0+1)%N,b0=((b%N)+N)%N,b1=(b0+1)%N;
      g[j*N+i]=(h[b0*N+a0]*(1-p)+h[b0*N+a1]*p)*(1-q)+(h[b1*N+a0]*(1-p)+h[b1*N+a1]*p)*q+(noise(x*2,y*2,0.2f)-0.5f)*0.012f+(noise(x*4,y*4,0.9f)-0.5f)*0.006f;}
    for(int it=0;it<3;it++){ // small blur
      #pragma omp parallel for
      for(int j=0;j<N;j++)for(int i=0;i<N;i++){int l=(i+N-1)%N,r=(i+1)%N,u=(j+N-1)%N,d=(j+1)%N;h[j*N+i]=(g[j*N+i]*4+(g[j*N+l]+g[j*N+r]+g[u*N+i]+g[d*N+i])*2+g[u*N+l]+g[u*N+r]+g[d*N+l]+g[d*N+r])/16;}
      memcpy(g,h,N*N*4);}
    f m=0;for(int i=0;i<N*N;i++)m+=h[i];m/=N*N;for(int i=0;i<N*N;i++){f e=h[i]-m;h[i]=m+(e<-0.02f?-0.02f+(e+0.02f)*0.45f:e);}
    free(g);}
  f lo=9,hi=-9;for(int i=0;i<N*N;i++){if(h[i]<lo)lo=h[i];if(h[i]>hi)hi=h[i];}
  // crease = how far a point sits below its neighbourhood (two radii)
  f*b1=malloc(N*N*4),*b2=malloc(N*N*4),*t=malloc(N*N*4);
  for(int pass=0;pass<2;pass++){f*b=pass?b2:b1;int rr=pass?N/28:N/110;memcpy(b,h,N*N*4);for(int it=0;it<2;it++){
    #pragma omp parallel for
    for(int j=0;j<N;j++){f s=0;for(int i=-rr;i<=rr;i++)s+=b[j*N+((i+N)%N)];for(int i=0;i<N;i++){t[j*N+i]=s/(2*rr+1);s+=b[j*N+((i+rr+1)%N)]-b[j*N+((i-rr+N)%N)];}}
    #pragma omp parallel for
    for(int i=0;i<N;i++){f s=0;for(int j=-rr;j<=rr;j++)s+=t[((j+N)%N)*N+i];for(int j=0;j<N;j++){b[j*N+i]=s/(2*rr+1);s+=t[((j+rr+1)%N)*N+i]-t[((j-rr+N)%N)*N+i];}}}}
  FILE*o=fopen(fn,"wb");
  for(int j=0;j<N;j++)for(int i=0;i<N;i++){f dx=(h[j*N+(i+1)%N]-h[j*N+(i+N-1)%N])*N*0.5f,dy=(h[((j+1)%N)*N+i]-h[((j+N-1)%N)*N+i])*N*0.5f;f l=1/sqrtf(1+dx*dx*0.35f+dy*dy*0.35f);
    f cr=0.5f+(h[j*N+i]-b1[j*N+i])*16+(h[j*N+i]-b2[j*N+i])*4.5f;
    unsigned char p[4]={(unsigned char)clampf((-dx*0.59f*l*0.5f+0.5f)*255,0,255),(unsigned char)clampf((-dy*0.59f*l*0.5f+0.5f)*255,0,255),(unsigned char)(clampf((h[j*N+i]-lo)/(hi-lo),0,1)*255),(unsigned char)(clampf(cr,0,1)*255)};fwrite(p,1,4,o);}
  fclose(o);printf("ground range %f\n",hi-lo);
}
int main(int c,char**v){makeNoise();fprintf(stderr,"noise\n");
  int AW=2048,AH=2048;unsigned char*atl=calloc(AW*AH,4);
  for(int i=0;i<2;i++){ // two massive cumulus, 1024x1024 (box 1 x 1)
    ns=0;S=5551234ull+i*991177ull*7;for(int q=0;q<9;q++)rnd();
    f px[4]={i?-0.10f:0.09f,i?0.20f:-0.20f,i?-0.29f:0.31f,i?0.33f:-0.34f},pt[4]={0.90f,0.66f,0.44f,0.33f},pw[4]={0.17f,0.15f,0.13f,0.11f};
    for(int m=0;m<4;m++){int n=m==0?13:m==1?10:7;for(int k=0;k<n;k++){f u=(k+.5f)/n,y=0.03f+pt[m]*0.86f*u,w=pw[m]*(1.15f-0.75f*u*u),r=(0.135f-0.055f*u)*R(0.8,1.2)*(m<2?1.f:0.82f);
      f x=px[m]*(1-0.25f*u*(m==0?0:1))+R(-1,1)*w*0.75f,z=R(-1,1)*w*0.6f-(m==0?0.03f:-0.03f);if(y+r*1.45f>0.965f)y=0.965f-r*1.45f;if(fabsf(x)+r*1.35f>0.47f)x=(x>0?1:-1)*(0.47f-r*1.35f);grow(x,y,z,r,2,0.36f);}}
    render(1024,1024,0.5,1.0,0.27,1.7,0.045,0.013,120,0.15,atl,AW,i*1024,0);fprintf(stderr,"massif %d (%d)\n",i,ns);}
  for(int i=0;i<2;i++){ // banks 1024x512 (box 2 x 1)
    ns=0;S=777ull+i*70001ull;for(int q=0;q<9;q++)rnd();
    for(int k=0;k<20;k++){f u=(k+.5f)/20*2-1;f env=1-0.75f*u*u;f r=0.15f*env*R(0.75,1.25)+0.03f;f x=u*0.80f,y=0.06f+R(0,1)*env*(i?0.34f:0.46f)*(0.6f+0.4f*sinf(k*1.3f+i*2)),z=R(-0.14,0.14);if(y+r*1.5f>0.95f)y=0.95f-r*1.5f;grow(x,y,z,r,2,0.36f);}
    render(1024,512,1.0,1.0,0.36,1.3,0.06,0.022,60,0.18,atl,AW,i*1024,1024);fprintf(stderr,"bank %d (%d)\n",i,ns);}
  for(int i=0;i<4;i++){ // puffs 512x512
    ns=0;S=4242ull+i*50021ull;for(int q=0;q<9;q++)rnd();
    int n=6+i;for(int k=0;k<n;k++){f a=R(0,6.28f),q=R(0,0.17f);grow(0.0f+cosf(a)*q*1.25f,0.47f+sinf(a)*q*0.75f,R(-0.12,0.12),R(0.085,0.15),2,0.15f);}
    render(512,512,0.5,1.0,0.4,1.25,i==3?0.11:0.075,i==3?0.07:0.034,i==3?26:46,0,atl,AW,i*512,1536);fprintf(stderr,"puff %d\n",i);}
  FILE*o=fopen("/tmp/w/atlas.raw","wb");fwrite(atl,4,AW*AH,o);fclose(o);
  S=99991ull;ground("/tmp/w/ground.raw",1024);
}
