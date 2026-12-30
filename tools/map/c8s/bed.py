"""Ground that stands over the ballast of the C-8a and C-8b tracks from Villalba on is dug away, only there. `python3 bed.py [write]`, after tracks.py."""
import json,os,sys,base64
import numpy as np
from scipy.spatial import cKDTree
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../public/data/');TS,NV=512,65
P=[]
for k,s0,s1 in(('C8SF',51300,1e9),('C8SR',-1e9,21950),('C8BF',38700,1e9),('C8BR',-1e9,20300),('MSF',58960,1e9),('MSR',-1e9,43000)):
    j=json.load(open(f'{D}{k}.json'));X=np.array(j['xyz'],float).reshape(-1,3)/100;fl=np.array(j['flags']);end=(len(X)-1)*10;T=cKDTree(X[:,:2])
    for p,tn,g in [(X,0,0)]+[(np.array(t['p'],float).reshape(-1,3)/100,t['t'],t.get('g',0)) for t in j['tracks']]:
        if tn: continue
        for a,b in zip(p[:-1],p[1:]):
            u=np.arange(0,1,2/max(2,np.hypot(*(b-a)[:2])))[:,None];q=a*(1-u)+b*u;t=(b-a)[:2]/(np.hypot(*(b-a)[:2]) or 1);d,i=T.query(q[:,:2]);s=i*10.;f=fl[np.searchsorted(fl[:,0],s,'right')-1,1]
            m=(s>=s0)&(s<=s1)&((f&3)==0) # neither tunnel nor bridge
            z=np.where((abs(q[:,2]-X[i,2])<3)&(s>0)&(s<end)&(not g),X[i,2],q[:,2])
            if m.any(): P.append(np.c_[q[m,:2],z[m],np.full(m.sum(),t[0]),np.full(m.sum(),t[1])])
P=np.vstack(P);packs={};where={}
for f in os.listdir(D+'packs'):
    x,y=map(int,f[:-5].split('_'));w=(P[:,0]//2048==x)&(P[:,1]//2048==y)
    if any(((P[:,0]//2048==x+a)&(P[:,1]//2048==y+b)).any() for a in(-1,0,1) for b in(-1,0,1)): packs[f]=json.load(open(D+'packs/'+f)); where.update({k:f for k in packs[f]})
H={k:np.frombuffer(base64.b64decode(packs[f][k]['h']),'<u2').reshape(NV,NV)/20+500 for k,f in where.items()}
def ground(x,y):
    a,b=int(x//TS),int(y//TS);h=H.get(f'{a}_{b}')
    if h is None: return -9e9
    u,v=(x-a*TS)/8,(y-b*TS)/8;i,j=int(u),int(v);u-=i;v-=j;return (h[j,i]*(1-u)+h[j,i+1]*u)*(1-v)+(h[j+1,i]*(1-u)+h[j+1,i+1]*u)*v
over=np.array([max(ground(x+ty*d,y-tx*d) for d in(-1.7,0,1.7))-z for x,y,z,tx,ty in P]);bad=over>-.3
print(int(bad.sum()),'of',len(P),'places covered; highest',over.max().round(2))
B=P[bad];cells={}
for p,o in zip(B,over[bad]): cells.setdefault((int(p[0]//60),int(p[1]//60)),[]).append(o)
for c,o in sorted(cells.items()): print(c[0]*60,c[1]*60,len(o),round(max(o),2))
B=B[[len([1 for q in range(-1,2) for r in range(-1,2) for _ in cells.get((int(p[0]//60)+q,int(p[1]//60)+r),[])])>=15 for p in B]] # not the few metres at tunnel mouths and bridge ends
if 'write' in sys.argv and len(B):
    T,A=cKDTree(B[:,:2]),cKDTree(P[:,:2]);done=set()
    for k,h in H.items():
        a,b=map(int,k.split('_'));gx,gy=np.meshgrid(a*TS+np.arange(NV)*8.,b*TS+np.arange(NV)*8.);g=np.c_[gx.ravel(),gy.ravel()];near=T.query(g)[0]<14
        if not near.any(): continue
        d,i=A.query(g,k=12);top=(P[i,2]-.8+np.maximum(d-7.5,0)*.62).min(1).reshape(NV,NV);n=np.where(near.reshape(NV,NV),np.minimum(h,top),h)
        if (h-n>.04).any(): packs[where[k]][k]['h']=base64.b64encode(np.round((n-500)*20).clip(0,65535).astype('<u2').tobytes()).decode();done.add(where[k]);print(k,int((h-n>.04).sum()),'points, most',(h-n).max().round(2))
    for f in done: json.dump(packs[f],open(D+'packs/'+f,'w'),separators=(',',':'),ensure_ascii=False)
