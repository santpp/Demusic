"""How far the corners of the mountain nets and of the coarse land go down under the detailed tiles, after the tiles' heights changed. sink.py <data dir>"""
import json,sys,glob,base64,numpy as np
from concurrent.futures import ProcessPoolExecutor
from scipy.spatial import cKDTree
D=sys.argv[1].rstrip('/')+'/'
U=lambda s,t:np.frombuffer(base64.b64decode(s),t);b64=lambda a,t:base64.b64encode(np.asarray(a).astype(t).tobytes()).decode()
def tiles():
    Hs={}
    for f in glob.glob(D+'packs/*.json'):
        for k,t in json.load(open(f)).items(): Hs[tuple(map(int,k.split('_')))]=(U(t['h'],'<u2').reshape(65,65)[::2,::2]/20+500).astype(np.float32)
    P=np.vstack([np.array(json.load(open(D+k+'.json'))['xyz'],float).reshape(-1,3)[::2]/100 for k in('C7F','C7R','C10F','C10R','C8F','C8R','C8BF','C8BR','C8SF','C8SR', 'MSF', 'MSR','MSF','MSR')]);PT=cKDTree(P[:,:2])
    for (i,j),h in Hs.items():
        gx,gy=np.meshgrid(np.arange(33)*16.+i*512,np.arange(33)*16.+j*512);d,q=PT.query(np.c_[gx.ravel(),gy.ravel()],distance_upper_bound=45);ok=d<45;z=np.full(d.shape,9e9);z[ok]=P[q[ok],2]-3
        c=h[::2,::2];w=np.zeros((33,33));w[::2,::2]=c;w[1::2,::2]=(c[1:]+c[:-1])/2;w[:,1::2]=(w[:,:-2:2]+w[:,2::2])/2;Hs[i,j]=np.minimum(np.minimum(h,w-.5),z.reshape(33,33))
    return Hs
def net(n):
    Hs=tiles();o=json.load(open(D+n));v=U(o['v'],'<u2').reshape(-1,3).astype(float);inv=U(o['t'],'<u2').reshape(-1,3);old=U(o['d'],'u1')/4;Q=np.c_[o['x0']+v[:,0]*o['step'],o['y0']+v[:,1]*o['step']];z=v[:,2]/10;snk=np.zeros(len(v));deep=0
    for t in inv:
        p=Q[t];lo=p.min(0);hi=p.max(0)
        if hi[0]-lo[0]>1700 or (p[0]==p[1]).all() or (p[1]==p[2]).all() or (p[0]==p[2]).all(): continue
        D_=(p[1,1]-p[2,1])*(p[0,0]-p[2,0])+(p[2,0]-p[1,0])*(p[0,1]-p[2,1])
        if not D_: continue
        m=0;hit=False
        for i in range(int(lo[0]//512),int((hi[0]-1)//512)+1):
            for j in range(int(lo[1]//512),int((hi[1]-1)//512)+1):
                if (i,j) not in Hs: continue
                hit=True;x=np.arange(33)*16.+i*512;y=np.arange(33)*16.+j*512;xi=(x>=lo[0]-1)&(x<=hi[0]+1);yi=(y>=lo[1]-1)&(y<=hi[1]+1)
                if not xi.any() or not yi.any(): continue
                gx,gy=np.meshgrid(x[xi],y[yi]);a1=((p[1,1]-p[2,1])*(gx-p[2,0])+(p[2,0]-p[1,0])*(gy-p[2,1]))/D_;b1=((p[2,1]-p[0,1])*(gx-p[2,0])+(p[0,0]-p[2,0])*(gy-p[2,1]))/D_;c1=1-a1-b1;ins=(a1>-.02)&(b1>-.02)&(c1>-.02)
                if ins.any(): m=max(m,float((a1*z[t[0]]+b1*z[t[1]]+c1*z[t[2]]-Hs[i,j][np.ix_(yi,xi)])[ins].max()))
        if hit: deep=max(deep,m);snk[t]=np.maximum(snk[t],m+1.5)
    over=np.maximum(snk-63,0);v[:,2]-=np.ceil(over*10) # steeper than the sink can say: the corner itself comes down
    snk=np.minimum(snk,63);o['v']=b64(v,'<u2');o['d']=b64(np.ceil(snk*4),'u1');json.dump(o,open(D+n,'w'),separators=(',',':'));return n,'raised',int((snk>old+.3).sum()),'most',round(float((snk-old).max()),1),'deepest',round(deep,1)
def far():
    Hs=tiles();W=json.load(open(D+'world.json'));w=W['far'];H=U(w['h'],'<u2').reshape(w['ny'],w['nx']).astype(float).copy();n=0;s=w['step']
    G={}
    for (a,b),h in Hs.items(): G[a,b]=h.min()
    for j in range(w['ny']):
        for i in range(w['nx']):
            x,y=w['x0']+i*s,w['y0']+j*s;v=[]
            for a in range(int((x-s)//512),int((x+s-1)//512)+1):
                for b in range(int((y-s)//512),int((y+s-1)//512)+1):
                    if (a,b) in Hs:
                        gx=np.arange(33)*16.+a*512;gy=np.arange(33)*16.+b*512;xi=abs(gx-x)<s;yi=abs(gy-y)<s
                        if xi.any() and yi.any(): v.append(Hs[a,b][np.ix_(yi,xi)].min())
            if v:
                own=(int(x//512),int(y//512)) in Hs;t=min(v)+(23 if own else 6)
                if H[j,i]>t: n+=1;H[j,i]=t
    w['h']=b64(np.floor(H),'<u2');json.dump(W,open(D+'world.json','w'),ensure_ascii=False,separators=(',',':'));return 'coarse land: corners lowered',n
def job(n): return far() if n=='far' else net(n)
if __name__=='__main__':
    with ProcessPoolExecutor(4) as p:
        for r in p.map(job,['sierra_e.json','sierra.json','sierra_e_low.json','sierra_n.json','sierra_low.json','far']): print(*r,flush=True)
