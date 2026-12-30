"""Finished tiles that the new C-8b track crosses: the bed is dug or banked there, streets without a bridge are taken off the rails, and houses and trees off the bed. Nothing else is touched."""
import json,os,base64,pickle,numpy as np,shapely,math
from scipy.spatial import cKDTree
from shapely.geometry import LineString,Polygon,box
D='/home/user/Demusic/public/data/';OUTP='linkpacks';os.makedirs(OUTP,exist_ok=True)
RT=pickle.load(open('exp8.pkl','rb'));P=[];Z=[];B=[];L=[]
for k in('MSF','MSR'):
    v=RT[k];new=np.array([t is None for t in v['T']])&~v['tn'];n=len(new)
    f=np.arange(0,n-1,.25);i=f.astype(int);u=(f-i)[:,None];q=v['P'][i]*(1-u)+v['P'][i+1]*u;m=new[i];P.append(q[m]);Z.append((v['z'][i]*(1-u[:,0])+v['z'][i+1]*u[:,0])[m]);B.append(v['br'][i][m])
    a=0
    for x in range(n+1):
        if x==n or not new[x]:
            if x-a>2: L.append(LineString(v['P'][a:x]))
            a=x+1
P=np.vstack(P);Z=np.concatenate(Z);B=np.concatenate(B);T=cKDTree(P);U=shapely.union_all(L);W=[15,12,11,9,8,6.5,6,5.5,5,4,3,2,2.4,1.6,2];OV=json.load(open(D+'MSF.json'))['over'],json.load(open(D+'MSR.json'))['over']
ovp=[]
for k,o in zip(('MSF','MSR'),OV):
    q=LineString(RT[k]['P']);ovp+=[(q.interpolate(x[0]).x,q.interpolate(x[0]).y) for x in o]
rep=[]
# never up over the rails of the finished lines
P2=[];Z2=[];B2=[]
for k in('C8F','C8R','C8SF','C8SR','C8BF','C8BR','C10F','C10R'):
    j=json.load(open(f'{D}{k}.json'))
    fl=lambda s:[b for a,b in j['flags'] if a<=max(0,s)][-1]
    for p,tn,s0,s1 in [(j['xyz'],None,0,len(j['xyz'])/3*10)]+[(t['p'],t['t'],*t['s']) for t in j['tracks']]:
        p=np.array(p,float).reshape(-1,3)/100;n=len(p);f=np.array([fl(s0+(s1-s0)*i/n) for i in range(n)])
        for i in range(n-1):
            if (tn if tn is not None else f[i]&1): continue
            m=max(1,int(np.hypot(*(p[i+1]-p[i])[:2])/3));u=(np.arange(m)/m)[:,None];q=p[i]*(1-u)+p[i+1]*u;P2.append(q[:,:2]);Z2.append(q[:,2]);B2.append(np.full(m,(f[i]&2)>0))
P2=np.vstack(P2);Z2=np.concatenate(Z2);B2=np.concatenate(B2);T2=cKDTree(P2)
for f in sorted(os.listdir(D+'packs')):
    pk=json.load(open(D+'packs/'+f));ch=0
    for k,t in pk.items():
        a,b=map(int,k.split('_'));ox,oy=a*512,b*512;bx=box(ox-80,oy-80,ox+592,oy+592)
        if not U.intersects(bx): continue
        H=np.frombuffer(base64.b64decode(t['h']),'<u2').astype(float)/20+500;gx,gy=np.meshgrid(ox+np.arange(65)*8,oy+np.arange(65)*8);X=np.c_[gx.ravel(),gy.ravel()];d,j=T.query(X,k=10)
        d1=np.maximum(d-6.5,0);hi=(Z[j]-.95-B[j]*5+d1*.62).min(1);lo=np.where(B[j],-1e9,Z[j]-1.1-d1*.62).max(1);near=d[:,0]<75;h=np.where(near,np.clip(H,np.minimum(lo,hi),hi),H);e,i2=T2.query(X,k=8);cap2=(Z2[i2]-.95-B2[i2]*5+np.maximum(e-6.5,0)*.62).min(1);h=np.where(h>H,np.maximum(H,np.minimum(h,cap2)),h);dz=h-H;h=np.where(np.abs(dz)>.25,h,H);m=np.abs(h-H)>0
        s=dict(tile=k,moved=int(m.sum()),max=round(float(np.abs(h-H).max()),1))
        # streets
        R=[];Q=[];q=t.get('q');cut=0
        for i,r in enumerate(t['r']):
            c=np.array(r[1:],float).reshape(-1,2)/10+[ox,oy];g=LineString(c);qq=q[i*4:i*4+4] if q else []
            if not g.intersects(U): R.append(r);Q+=qq;continue
            I=g.intersection(U);pts=[x for x in(I.geoms if hasattr(I,'geoms') else [I]) if x.geom_type=='Point'];bad=[x for x in pts if not B[T.query([x.x,x.y])[1]]]
            if not bad: R.append(r);Q+=qq;continue
            cut+=len(bad);z=shapely.union_all([x.buffer(6.5+W[r[0]]/2) for x in bad]);rest=g.difference(z)
            for x in(rest.geoms if hasattr(rest,'geoms') else [rest]):
                if x.length>4: R.append([r[0]]+[int(v) for v in np.round((np.array(x.coords)-[ox,oy])*10).ravel()]);Q+=qq
        if cut: t['r']=R; s['streets cut']=cut
        if cut and q: t['q']=Q
        nb=[x for x in t['b'] if Polygon(np.array(x[2:],float).reshape(-1,2)/10+[ox,oy]).distance(U)>2.6];s['houses']=len(t['b'])-len(nb)
        tr=np.array(t['t'],float).reshape(-1,2)/10+[ox,oy];nt=t['t']
        if len(tr): kp=T.query(tr)[0]>5.5;s['trees']=int((~kp).sum());nt=np.array(t['t']).reshape(-1,2)[kp].ravel().tolist()
        if m.any(): t['h']=base64.b64encode(np.round((h-500)*20).clip(0,65535).astype('<u2').tobytes()).decode()
        if m.any() or cut or s['houses'] or s.get('trees'): t['b']=nb;t['t']=nt;ch+=1;rep.append(s)
    if ch: json.dump(pk,open(f'{OUTP}/{f}','w'),separators=(',',':'),ensure_ascii=False)
for r in rep: print(r)
json.dump([r['tile'] for r in rep],open('linktiles.json','w'));print(len(rep),'tiles in',len(os.listdir(OUTP)),'packs')
