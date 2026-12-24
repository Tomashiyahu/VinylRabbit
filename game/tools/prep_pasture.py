# turns the raw pasture bakes into the files the game loads
import numpy as np,cv2,sys
D=sys.argv[1];A='../assets/'
t=np.fromfile(D+'/t.raw',np.uint8).reshape(512,512,3);cv2.imwrite(A+'land.png',t[...,::-1],[cv2.IMWRITE_PNG_COMPRESSION,9])
g=np.fromfile(D+'/g.raw',np.uint8).reshape(1024,1024,3);cv2.imwrite(A+'grass.jpg',cv2.resize(g,(768,768),interpolation=cv2.INTER_AREA)[...,::-1],[cv2.IMWRITE_JPEG_QUALITY,80,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
r=np.fromfile(D+'/r.raw',np.uint8).reshape(1536,1536,6);rgb=r[...,:3];al=r[...,3]
m=(al>40).astype(np.float32);acc=np.zeros(rgb.shape,np.float32);w=np.zeros(m.shape,np.float32)
for q in(2,7,25,81):
    k=(q*2+1,q*2+1);b=cv2.blur(rgb.astype(np.float32)*m[...,None],k);c=cv2.blur(m,k);z=(w==0)&(c>1e-4);acc[z]=(b[z]/c[z][:,None]);w[z]=1
rgb=np.where(m[...,None]>0,rgb,np.where(w[...,None]>0,acc,110)).astype(np.uint8)
S=1280
f=lambda a:cv2.resize(a,(S,S),interpolation=cv2.INTER_AREA)
cv2.imwrite(A+'trees_rgb.jpg',f(rgb)[...,::-1],[cv2.IMWRITE_JPEG_QUALITY,82,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
x=np.dstack([al,r[...,4],r[...,5]]);cv2.imwrite(A+'trees_a.jpg',f(x)[...,::-1],[cv2.IMWRITE_JPEG_QUALITY,84,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
