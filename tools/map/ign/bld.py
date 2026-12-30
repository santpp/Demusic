"""Heights of the mapped buildings from the IGN's surface model of buildings (MDSn-E, 2.5 m, CC BY 4.0). bld.py <data dir> [write] [pack.json ...]"""
import json,sys,glob,os,numpy as np
from concurrent.futures import ProcessPoolExecutor
from pyproj import Transformer
from PIL import Image,ImageDraw
from get import LON0,LAT0,KX,KY
D=sys.argv[1].rstrip('/')+'/';WR='write' in sys.argv;T=Transformer.from_crs(4258,25830,always_xy=True);_g={}
def grid(a,b):
    if (a,b) not in _g:
        f=f'g/b_{a}_{b}';_g[a,b]=(np.load(f+'.npy'),json.load(open(f+'.json'))) if os.path.exists(f+'.npy') else None
        if len(_g)>14: _g.pop(next(iter(_g)))
    return _g.get((a,b))
def samp(x,y):
    e,n=T.transform(LON0+x/KX,LAT0+y/KY);a=np.floor(x/2048).astype(int);b=np.floor(y/2048).astype(int);o=np.full(x.shape,np.nan)
    for k in set(zip(a.tolist(),b.tolist())):
        G=grid(*k)
        if G is None: continue
        A,h=G;m=(a==k[0])&(b==k[1]);i=np.clip(((e[m]-h['xllcorner'])/2.5).astype(int),0,A.shape[1]-1);j=np.clip((A.shape[0]-1-np.floor((n[m]-h['yllcorner'])/2.5)).astype(int),0,A.shape[0]-1);o[m]=A[j,i]
    return o
def one(f):
    pk=json.load(open(f));st=[]
    X=[];Y=[];N=[];R=[]
    for k_,t in pk.items():
        O=np.array([int(v) for v in k_.split('_')])*512
        for r in t['b']:
            p=np.array(r[2:],float).reshape(-1,2)/10+O;lo=p.min(0)-1;w,h=np.ceil((p.max(0)-lo+1)/1.).astype(int);s=max(1.,np.sqrt(w*h/1500));im=Image.new('1',(int(w/s)+2,int(h/s)+2));ImageDraw.Draw(im).polygon([tuple(q) for q in (p-lo)/s],fill=1);v,u=np.nonzero(np.array(im))
            X.append(u*s+lo[0]);Y.append(v*s+lo[1]);N.append(len(u));R.append(r)
    if not R: return []
    v=samp(np.concatenate(X),np.concatenate(Y));c=0
    for c_,(r,n) in enumerate(zip(R,N)):
        q=v[c:c+n];c+=n;q=q[~np.isnan(q)];old=r[0]/10
        if len(q)<8: st.append((old,np.nan,0,r[1],n,round(X[c_][0]),round(Y[c_][0])));continue
        g=q[q>2];cov=len(g)/len(q);new=float(np.percentile(g,62)) if len(g) else 0
        st.append((old,new,cov,r[1],n,round(X[c_][0]),round(Y[c_][0])))
        if WR and cov>.4 and new>2.4 and new-old<60 and not (old>35 and new<old*.6): # else built after the survey, or a slice of a leaning tower
            r[0]=int(round(min(new,260)*10))
    if WR: json.dump(pk,open(f,'w'),ensure_ascii=False,separators=(',',':'))
    return st
if __name__=='__main__':
    with ProcessPoolExecutor(4) as p: S=np.array(sum(p.map(one,([D+'packs/'+a for a in sys.argv if a.endswith('.json')] or sorted(glob.glob(D+'packs/*.json'))),chunksize=2),[]))
    np.save('bld.npy',S);ok=(S[:,2]>.4)&(S[:,1]>2.4);print(len(S),'buildings, measured',ok.mean().round(3))
    for k in np.unique(S[:,3]): m=ok&(S[:,3]==k);d=S[m,1]-S[m,0];print('kind',k,m.sum(),'old mean',S[m,0].mean().round(1),'new',S[m,1].mean().round(1),'|d| p50/p90',np.percentile(abs(d),[50,90]).round(1),'unmeasured',((S[:,3]==k)&~ok).sum())
    d=np.where(ok,S[:,1]-S[:,0],0)
    for i in np.r_[d.argsort()[:14],d.argsort()[::-1][:14]]: print(S[i].round(1).tolist())
