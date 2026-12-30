"""Cuttings and banks as steep as they really are. The bed was dug and banked with one gentle slope; from 9.5 m off a track on, the ground now follows the official 2 m model within a steep one.
usage: b8.py <out folder> <first metre> <route> [route ...]"""
import json,os,sys,base64,numpy as np
from scipy.spatial import cKDTree
HERE=os.path.dirname(os.path.abspath(__file__));IG=os.environ.get('IGN',HERE+'/ign');sys.path.insert(0,IG);import lib
D='/home/user/Demusic/public/data/';OUT=os.path.abspath(sys.argv[1]);S0=float(sys.argv[2]);os.makedirs(OUT,exist_ok=True);os.chdir(IG)
P=[];K=[];SK=[]
for k in sys.argv[3:]:
    j=json.load(open(f'{D}{k}.json'));L=(len(j['xyz'])/3-1)*10;fl=lambda s:[b for a,b in j['flags'] if a<=max(0,s)][-1];rev=k.endswith('R');use=lambda s:(s<L-S0 if rev else s>S0)
    for p,tn,s0,s1 in [(j['xyz'],None,0,L)]+[(t['p'],t['t'],*t['s']) for t in j['tracks']]:
        p=np.array(p,float).reshape(-1,3)/100;n=len(p)
        for i in range(n-1):
            s=s0+(s1-s0)*i/max(1,n-1)
            if not use(s): continue
            f=fl(s)
            if (tn if tn is not None else f&1) or f&2: SK.append(p[i][:2]);
            if (tn if tn is not None else f&1): continue
            m=max(1,int(np.hypot(*(p[i+1]-p[i])[:2])/3));u=(np.arange(m)/m)[:,None];P.append(p[i]*(1-u)+p[i+1]*u)
    # nothing near roads over the line or the mouths of tunnels
    X=np.array(j['xyz'],float).reshape(-1,3)/100;SK+=[X[min(len(X)-1,int(x[0]/10))][:2] for x in j['over'] if use(x[0])]
P=np.vstack(P);T=cKDTree(P[:,:2]);SK=cKDTree(np.array(SK)) if SK else None;tot=0
for f in sorted(os.listdir(D+'packs')):
    x,y=map(int,f[:-5].split('_'))
    if T.query([x*2048+1024,y*2048+1024])[0]>1600: continue
    pk=json.load(open(D+'packs/'+f));ch=0
    for k,t in pk.items():
        a,b=map(int,k.split('_'));gx,gy=np.meshgrid(a*512+np.arange(65)*8,b*512+np.arange(65)*8);X=np.c_[gx.ravel(),gy.ravel()];d,i=T.query(X,k=24)
        near=(d[:,0]>8.5)&(d[:,0]<48)
        if not near.any(): continue
        if SK is not None: near&=SK.query(X)[0]>26
        H=np.frombuffer(base64.b64decode(t['h']),'<u2').astype(float)/20+500;h=H.copy();N=X[near]
        if not len(N): continue
        r=np.mean([lib.mdt(N[:,0]+u,N[:,1]+v) for u in(-2,0,2) for v in(-2,0,2)],0);Z=P[i[near],2];e=d[near]
        up=np.maximum(e-6.5,0)*.62+np.maximum(e-9.5,0)*1.5;dn=np.maximum(e-6.5,0)*.62+np.maximum(e-9.5,0)*1.1
        w=np.clip(r,(Z-1.1-dn).max(1),(Z-.95+up).min(1));ok=~np.isnan(r)&(np.abs(w-H[near])>.35);g=h[near];g[ok]=w[ok];h[near]=g;m=np.abs(h-H)>0
        if m.any(): t['h']=base64.b64encode(np.round((h-500)*20).clip(0,65535).astype('<u2').tobytes()).decode();ch+=1;tot+=int(m.sum())
    if ch: json.dump(pk,open(f'{OUT}/{f}','w'),separators=(',',':'),ensure_ascii=False);print(f,ch)
print('points moved',tot)
