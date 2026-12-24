# turns the raw bakes and the old rabbit.json into the small files the game loads
import json,base64,numpy as np,cv2,struct
A='../assets/'
a=np.fromfile('/tmp/w/atlas.raw',np.uint8).reshape(2048,2048,4)
al=a[...,3]
rgb=a[...,:3].copy()
# bleed colour outside the cloud edge so the jpeg and the texture filter never pull black in
m=(al>24).astype(np.float32);acc=np.zeros(rgb.shape,np.float32);w=np.zeros(m.shape,np.float32)
for r in(3,9,31,95):
    k=(r*2+1,r*2+1);b=cv2.blur(rgb.astype(np.float32)*m[...,None],k);c=cv2.blur(m,k);t=(w==0)&(c>1e-4);acc[t]=(b[t]/c[t][:,None]);w[t]=1
rgb=np.where(m[...,None]>0,rgb,np.where(w[...,None]>0,acc,128)).astype(np.uint8)
cv2.imwrite(A+'clouds_rgb.jpg',rgb[...,::-1],[cv2.IMWRITE_JPEG_QUALITY,86,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
cv2.imwrite(A+'clouds_a.jpg',al,[cv2.IMWRITE_JPEG_QUALITY,88])
g=np.fromfile('/tmp/w/ground.raw',np.uint8).reshape(1024,1024,4)
print('ground mean normal',g[...,:2].mean((0,1)),'h',g[...,2].min(),g[...,2].max(),g[...,2].mean(),'ao',g[...,3].mean())
cv2.imwrite(A+'ground_nh.jpg',g[...,[2,1,0]],[cv2.IMWRITE_JPEG_QUALITY,90,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
cv2.imwrite(A+'ground_ao.jpg',g[...,3],[cv2.IMWRITE_JPEG_QUALITY,85])
r=json.load(open('../../lab/play/rabbit.json'));G=r['gltf'];B=base64.b64decode(r['bin'])
im=G['images'][0];bv=G['bufferViews'][im['bufferView']];o=bv.get('byteOffset',0);tex=cv2.imdecode(np.frombuffer(B[o:o+bv['byteLength']],np.uint8),1)
cv2.imwrite(A+'fur.jpg',cv2.resize(tex,(1024,1024),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_JPEG_QUALITY,88])
drop=im['bufferView'];G.pop('images');G.pop('textures',None);G.pop('samplers',None)
for mt in G.get('materials',[]):
    mt.pop('normalTexture',None);mt.pop('emissiveTexture',None);mt.pop('occlusionTexture',None);mt.get('pbrMetallicRoughness',{}).pop('baseColorTexture',None);mt.get('pbrMetallicRoughness',{}).pop('metallicRoughnessTexture',None);mt.pop('extensions',None)
out=bytearray();nv=[];mp={}
for i,v in enumerate(G['bufferViews']):
    if i==drop: continue
    while len(out)%4: out.append(0)
    s=v.get('byteOffset',0);mp[i]=len(nv);v=dict(v);v['byteOffset']=len(out);out+=B[s:s+v['byteLength']];nv.append(v)
G['bufferViews']=nv
for ac in G['accessors']:
    if 'bufferView' in ac: ac['bufferView']=mp[ac['bufferView']]
G['buffers']=[{'byteLength':len(out)}]
json.dump({'gltf':G,'bin':base64.b64encode(bytes(out)).decode()},open(A+'rabbit.json','w'),separators=(',',':'))
print([x['name'] for x in G['animations']],len(out),[ (a['componentType'],a['type'],a['count']) for a in G['accessors'][:8]])
