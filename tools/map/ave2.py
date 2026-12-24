import pickle as pk
exec(open('export.py').read().split("routes={};anchors")[0])
RT=pickle.load(open('exp.pkl','rb'));RP=np.vstack([v['P'][~v['tn']] for v in RT.values() if v['kind']=='rail']);RZ=np.concatenate([v['z'][~v['tn']] for v in RT.values() if v['kind']=='rail']);RS=cKDTree(RP)
C=np.array([1033.1098,-3849.447]);T=np.array([-.63786959,.77014439]);T/=np.hypot(*T);N=np.array([T[1],-T[0]]);Y0=615.49
loc=lambda q:np.c_[(np.atleast_2d(q)-C)@N,(np.atleast_2d(q)-C)@T]
stub,nodes,NP,names,ALL=pk.load(open('ave.pkl','rb'))
def height(c):
    d,j=RS.query(c,k=3);w=1/(d+1);z=(RZ[j]*w).sum(1)/w.sum(1);g=D(c[:,0],c[:,1]);k=np.clip((d[:,0]-130)/260,0,1);z=z*(1-k)+(g-.4)*k
    q=loc(c);flat=np.clip((q[:,1]+520)/200,0,1)*(np.abs(q[:,0]+80)<220);return z*(1-flat)+Y0*flat
def zsm(c): 
    z=height(c);return gf(z,min(12,len(z)/4),mode='nearest') if len(z)>8 else z
# lines to draw
L=[]
for n,t,g,ln in names:
    q=loc(g[len(g)//2])[0]
    if ln<5 or (t and (q[1]<-420 or abs(q[0]+128)>66)) : continue
    if RS.query(g[len(g)//2])[0]>750 or not -3000<q[1]<240: continue
    c=smooth(g,8,5) if ln>30 else g;L.append((n,c))
# paths: right-hand running on each high-speed line
PATH=[]
def lav(name,y):
    o=[]
    for i,(n,t,g,ln) in enumerate(names):
        if name in n.lower():
            q=loc(g);
            if q[:,1].min()<=y<=q[:,1].max(): o.append((q[np.argmin(abs(q[:,1]-y)),0],i))
    return sorted(o)
def path(k,target):
    dist,prev=ALL[k];b=[x for x in dist if x[1]==target]
    if not b: return None
    x=min(b,key=lambda z:dist[z]);seg=[]
    while x in prev: _,p,e,s=prev[x];g=names[e][2];seg.append(g if s>0 else g[::-1]);x=p
    c=np.vstack(seg[::-1]);return smooth(c,10,9)
num={'0':0}
order=sorted(stub,key=lambda k:-NP[k][0]);pk.dump((order,L),open('ave2.pkl','wb'))

SO,SI,BO,BI=34,21,323,329
def cut(c): 
    q=loc(c);k=np.where(q[:,1]<-3000)[0];return c[:k[0]] if len(k) else c
tr=[]
for i,k in enumerate(order):
    v=i+1;out={}
    for nm,e in(('so',SO),('si',SI),('bo',BO),('bi',BI)):
        c=path(k,e)
        if c is None: print('no path',v,nm);continue
        c=cut(c);out[nm]=(c,zsm(c))
    tr.append((v,out));print(v,{a:len(b[0]) for a,b in out.items()},'kink',{a:round(float(np.degrees(np.abs(np.diff(np.unwrap(np.arctan2(*np.diff(b[0],axis=0).T)))).max())),1) for a,b in out.items()})
def enc(c,z): q=np.c_[c-np.round(C),z-Y0];return [int(x) for x in np.round(q*50).ravel()]
ld=[];seen=set()
import collections
dest=collections.defaultdict(list)
for t,a,ty,n,city in json.load(open('../ld.json')): dest[(t,a,n)].append((ty,city))
CB=['Barcelona','Figueres','Zaragoza','Huesca','Calatayud','Guadalajara','Lleida','Pamplona','Logro','Girona','Tarragona','Reus','Bilbao','Irun','Vitoria','Marseille','Lyon','Teruel','Soria']
for (t,a,n),v in sorted(dest.items()):
    ty,city=max(v,key=lambda x:('Barcelona' in x[1],'Sevilla' in x[1],'laga' in x[1]));ld.append([t,a,['AVE','AVANT','Intercity','AVLO'].index(ty),n,city,1 if any(c in city for c in CB) else 0])
print(len(ld),ld[:4]);print(sorted(set((x[4],x[5]) for x in ld)))
o=dict(c=[float(np.round(C[0])),float(np.round(C[1])),Y0],lines=[enc(c,zsm(c)) for n,c in L],tracks=[dict(v=v,**{a:enc(*b) for a,b in out.items()}) for v,out in tr],ld=ld)
json.dump(o,open('/home/user/Demusic/public/data/atocha.json','w'),separators=(',',':'),ensure_ascii=False);print(os.path.getsize('/home/user/Demusic/public/data/atocha.json')/1e3,'KB lines',len(L))
E_=np.vstack([c for n,c in L]);Z_=np.concatenate([zsm(c) for n,c in L])
gx,gy=np.meshgrid(np.arange(-200,-60,6),np.arange(-320,232,6));F=C+gx.ravel()[:,None]*N+gy.ravel()[:,None]*T
pk.dump((np.vstack([E_,F]),np.r_[Z_,np.full(len(F),Y0)]),open('ave_ground.pkl','wb'))
