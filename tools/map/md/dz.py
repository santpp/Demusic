import json,os,base64,glob,numpy as np,sys
os.chdir('ign');sys.path.insert(0,'.');import lib
D='/home/user/Demusic/public/data/packs/';new=set(json.load(open('../newkeys.json'))) if 0 else None;R=[]
for f in glob.glob('../new/packs/*'):
    P=json.load(open(D+os.path.basename(f)))
    for k in json.load(open(f)):
        t=P[k];a,b=map(int,k.split('_'));h=np.frombuffer(base64.b64decode(t['h']),'<u2')/20+500;gx,gy=np.meshgrid(a*512+np.arange(65)*8,b*512+np.arange(65)*8);d=h-lib.mdt(gx.ravel(),gy.ravel());m=abs(d)>9
        if m.any(): i=abs(d).argmax();R.append((int(m.sum()),k,d[i].round(1),(int(gx.ravel()[i]),int(gy.ravel()[i])),[ (r[0],) for r in t['r'] if min(np.hypot(np.array(r[1::2])/10+a*512-gx.ravel()[i],np.array(r[2::2])/10+b*512-gy.ravel()[i]))<60][:4]))
for r in sorted(R)[::-1][:25]: print(r)
