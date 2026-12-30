"""Heights south of Atocha, straight from the IGN 2 m terrain model: the high-speed yard stays up at its own level, the C-10 goes down under it
in both directions, and the C-7 follows its bed. Run in the folder with ./g (see get.py), after relief_e.py. Usage: atocha_south.py <data dir> <rail.pkl> [write]
rail.pkl: [(attributes, local points)] of the open map's railways (rail_flags give tunnels and bridges)."""
import sys,os,json,glob,base64,pickle,numpy as np
import scipy.sparse as sp,scipy.sparse.linalg as sl
from scipy.ndimage import gaussian_filter1d,median_filter
from scipy.spatial import cKDTree
D=os.path.abspath(sys.argv[1])+'/';W='write' in sys.argv;sys.path.insert(0,'.')
import lib;lib.D=D;mdt=lib.mdt;R=pickle.load(open(sys.argv[2],'rb'))
def dense(P,st=2.):
    L=np.r_[0,np.cumsum(np.hypot(*np.diff(P[:,:2],axis=0).T))];u=np.arange(0,L[-1]+st,st).clip(0,L[-1]);return np.c_[[np.interp(u,L,P[:,i]) for i in range(P.shape[1])]].T,u,L
TU=[];BR=[]
for r,P in R:
    if r['class']!='standard_gauge': continue
    Q,u,L=dense(P,1.);f=u/L[-1]
    for v in r['rail_flags'] or []:
        a,b=v['between'] or (0,1);m=(f>=a)&(f<=b)
        if {'is_tunnel','is_covered'}&set(v['values']): TU.append(Q[m])
        if 'is_bridge' in v['values']: BR.append(Q[m])
TD=np.vstack([(lambda t:t/(np.hypot(*t.T)[:,None]+1e-9))(np.gradient(q,axis=0)) if len(q)>1 else np.zeros((len(q),2)) for q in TU]);TT=cKDTree(np.vstack(TU));BT=cKDTree(np.vstack(BR));near=lambda T,P,d:T.query(P[:,:2],distance_upper_bound=d)[0]<d
def fit(t,w,lam):
    n=len(t)
    if n<4: return t
    D2=sp.diags([1.,-2.,1.],[0,1,2],shape=(n-2,n));return sl.spsolve((sp.diags(w+1e-6)+lam*D2.T@D2).tocsc(),w*t)
def bed(P,st,free,lam=None,pin=None):
    """Smooth rail height over points `st` metres apart: the terrain where it is the bed, nothing where `free`."""
    z=mdt(P[:,0],P[:,1])+.25;free=free|np.isnan(z);z=np.where(np.isnan(z),0,z);w=np.where(free,0,1.);lam=lam or (30/st)**4
    for _ in range(6):
        if pin is not None: w=np.where(pin[1]>0,pin[1],w);z=np.where(pin[1]>0,pin[0],z)
        s=fit(z,w,lam);e=z-s;w=np.where(free,0,1/(1+(e/.7)**2)) # bridges overhead and walls count little
    return s
new={}
# the four routes, from the platforms' ends to where nothing changes any more
WIN={'C10F':(43740,45130),'C10R':(8690,10120),'C7F':(31300,33060),'C7R':(46770,48400)}
FL={'C10F':{43880:43868,44480:44462},'C10R':{9030:9034,9130:9146,9370:9364,9480:9462}}
# under the yard and the C-7 the C-10 towards Atocha has to stay low; towards Méndez Álvaro both leave the ground for the level of the platforms
LOW={'C10F':([43940,44080,44200,44300],[600.1,599.8,600.1,600.8])};OFF={'C10R':(9790,10120),'C10F':(43740,43850)}
RD=[]
for k,(a,b) in WIN.items():
    j,P,f=lib.route(k);i0,i1=a//10,b//10;s=np.arange(len(P))*10;fl=[[FL.get(k,{}).get(int(q),q),v] for q,v in j['flags']];j['flags']=fl;f=np.zeros(len(P),int)
    for q,v in fl: f[int(np.ceil(q/10)):]=v
    m=slice(i0-12,i1+13);Q=P[m];g=f[m];pz=Q[:,2].copy();pw=np.zeros(len(Q));pw[:13]=pw[-13:]=60;fr=(g&1)>0;fr|=np.r_[fr[1:],False]|np.r_[False,fr[:-1]];fr|=(g&2)>0
    S=s[m]
    if k in OFF: fr|=(S>OFF[k][0])&(S<OFF[k][1])
    if k in LOW: q=(S>=LOW[k][0][0])&(S<=LOW[k][0][-1]);pz[q]=np.interp(S[q],*LOW[k]);pw[q]=.3
    n=bed(Q,10.,fr,(3.2)**4,(pz,pw));o=P[m][:,2].copy();P[m,2]=n;gr=np.diff(P[i0-20:i1+20,2])*100
    print(k,'change',(n-o).min().round(1),(n-o).max().round(1),'slope per mille',gr.min().round(1),gr.max().round(1),'bend',np.abs(np.diff(gr)).max().round(1))
    print('  ',' '.join(f"{(i0-12+c)*10}:{n[c]:.1f}/{mdt(Q[c,0],Q[c,1])[0]:.1f}{'T' if g[c]&1 else ''}" for c in range(0,len(n),4)))
    for c in range((a//50),(b//50)+1):
        if c<len(j['ground']): j['ground'][c]=round(float(np.nan_to_num(mdt(*P[c*5,:2])[0],nan=j['ground'][c]/10))*10)
    j['xyz']=np.round(P*100).astype(int).ravel().tolist();new[k]=j;RD.append((P[i0-12:i1+13],(f[m]&1)>0))
MT=cKDTree(np.vstack([p for p,_ in RD])[:,:2]);MZ=np.concatenate([p[:,2] for p,_ in RD]);MG=np.concatenate([g for _,g in RD])
box=lambda P:(P[:,0]>1090)&(P[:,0]<2300)&(P[:,1]<-3990)&(P[:,1]>-5000)
mz=lambda P,free:bed(P,2.,free)
def track(P,tun):
    """Heights for any other track: its own bed, or the player's where it runs right beside at the same level."""
    Q,u,L=dense(P);free=near(TT,Q,1.2)|near(BT,Q,1.2);z=bed(Q,2.,free,(12.)**4) if (~free).sum()>3 else None
    d,i=MT.query(Q[:,:2]);y=MZ[i]
    if z is None: z=y if tun and d.min()<40 else Q[:,2]
    k=np.clip((9-d)/5,0,1)*(np.abs(y-z)<1.6)*(~MG[i]);z=z*(1-k)+y*k;return np.interp(L,u,z)
PT=[]
for k in WIN:
    n=0
    for t in new[k]['tracks']:
        P=np.array(t['p'],float).reshape(-1,3)/100;m=box(P)
        if m.sum()<1 or len(P)<2: continue
        if t['t']:
            d,i=MT.query(P[:,:2]);q=m&(d<45)&MG[i] # beside the player in his tunnel
            if q.any(): P[q,2]=MZ[i][q];n+=1
        else:
            z=track(P,False);e=np.clip(np.minimum(P[:,0]-1090,np.minimum(2300-P[:,0],np.minimum(-3990-P[:,1],P[:,1]+5000)))/40,0,1);P[:,2]+=(z-P[:,2])*np.where(m,e,0);n+=1;PT.append(dense(P)[0])
        t['p']=np.round(P*100).astype(int).ravel().tolist()
    print(k,'tracks beside',n)
# the yard of the high-speed station and everything drawn as one fan
A=json.load(open(D+'atocha.json'));c=A['c'];TX,TY,CX,CY=-.63787,.77014,1033.1098,-3849.447;UP=4.4
ax=lambda X,Y:((X-CX)*TY-(Y-CY)*TX,(X-CX)*TX+(Y-CY)*TY)
up=lambda x:np.where(x<-47,UP,0.)
def yard(a):
    P=np.array(a,float).reshape(-1,3)/50+c;Q,u,L=dense(P);x,z=ax(Q[:,0],Q[:,1]);free=near(TT,Q,1.)|near(BT,Q,1.5);h=np.full(len(Q),615.4) # rails at the platforms
    old=Q[:,2]+up(x);out=z<-1700 # as it was far from here
    if (~free).sum()>3 and L[-1]>6: h=bed(Q,2.,free|(z>-215),(14.)**4,(np.where(x<-47,615.4,old),np.where(z>-215,40.,0)))
    else: h=mdt(Q[:,0],Q[:,1])+.25
    d,i=MT.query(Q[:,:2]);k=np.clip((9-d)/5,0,1)*(np.abs(MZ[i]-h)<1.6)*(~MG[i]);h=h*(1-k)+MZ[i]*k
    if (z>-150).any() and (x>-47).any(): t=np.clip((z+215)/60,0,1)*(x>-47);h=h*(1-t)+old*t
    return P,np.interp(L,u,h),free,L,u
def pack(P,h):
    x,_=ax(P[:,0],P[:,1]);q=np.c_[P[:,:2]-c[:2],h-up(x)-c[2]];return np.round(q*50).astype(int).ravel().tolist()
if A.get('ign'): sys.exit('atocha.json already done')
for t in A['tracks']:
    for k in('so','si','bo','bi'):
        if t.get(k): P,h,_,_,_=yard(t[k]);t[k]=pack(P,h)
out=[];cut=0;MO=[]
for a in A['lines']:
    P,h,free,L,u=yard(a);x,z=ax(P[:,0],P[:,1]);tn=near(TT,P,1.)&(z<-300)
    # tracks in the tunnels under the yard belong to the railway, not to the fan: cut there
    if not tn.any(): out.append(pack(P,h));continue
    cut+=1;Q,uu,LL=dense(np.c_[P[:,:2],h],1.);b=near(TT,Q,1.)&(ax(Q[:,0],Q[:,1])[1]<-300);tg=np.gradient(Q[:,:2],axis=0);tg/=np.hypot(*tg.T)[:,None]+1e-9;_,ti=TT.query(Q[:,:2]);b&=np.abs((tg*TD[ti]).sum(1))>.999;b[1:-1]|=b[:-2]&b[2:]
    s0=np.flatnonzero(np.diff(np.r_[0,b.astype(int),0]))
    for i,j in zip(s0[::2],s0[1::2]): # one that only crosses over a tunnel stays whole
        if j-i<22 and j-i<len(Q)-3: b[i:j]=False
        else: MO.extend([Q[i,:2],Q[j-1,:2]])
    e=np.flatnonzero(np.diff(np.r_[1,b.astype(int),1]))
    for i,j in zip(e[::2],e[1::2]):
        if j-i<4: continue
        s=np.unique(np.r_[LL[i],L[(L>LL[i])&(L<LL[j-1])],LL[j-1]]) if LL.size==len(Q) else None
        s=np.unique(np.r_[uu[i],L[(L>uu[i]+.5)&(L<uu[j-1]-.5)],uu[j-1]]);out.append(pack(np.c_[np.interp(s,L,P[:,0]),np.interp(s,L,P[:,1])],np.interp(s,uu,Q[:,2])))
print('yard lines',len(A['lines']),'cut',cut,'now',len(out));A['lines']=out;A['ign']=1;A['mouths']=np.round(np.array(MO)-c[:2],1).tolist()
# the ground: as measured, pressed under every open track
G=[]
for p,g in RD: Q,_,_=dense(np.c_[p,g]);G.append(Q[Q[:,3]<.01][:,:3])
for a in out:
    P=np.array(a,float).reshape(-1,3)/50+c;P[:,2]+=up(ax(P[:,0],P[:,1])[0]);G.append(dense(P)[0])
G=np.vstack(G+PT);G=G[box(G)];GT=cKDTree(G[:,:2]);files={}
TB=np.vstack([dense(np.c_[p,g])[0] for p,g in RD]);TB=TB[TB[:,3]>.99][:,:3];TBT=cKDTree(TB[:,:2])
for f in glob.glob(D+'packs/*.json'):
    J=None
    for k,t in json.load(open(f)).items():
        a,b=map(int,k.split('_'))
        if not(2<=a<=4 and -10<=b<=-8): continue
        J=J or json.load(open(f));h=(np.frombuffer(base64.b64decode(t['h']),'<u2').reshape(65,65)/20+500).copy();x,y=np.meshgrid(a*512+np.arange(65)*8.,b*512+np.arange(65)*8.);p=np.c_[x.ravel(),y.ravel()]
        m=np.nan_to_num(mdt(p[:,0],p[:,1]),nan=0);o=h.ravel();q,i=GT.query(p,k=40);lo=(G[i,2]-1.1+np.clip(q-8,0,None)*.75).min(1);n=np.minimum(m,lo);lvl=G[i[:,0],2];n=np.where((q[:,0]<5)&(n<lvl-1.6),lvl-1.6,n)
        # over the tunnels only the tracks on top count, and the roof stays covered
        tq,ti=TBT.query(p);tb=(tq<17)&(m>TB[ti,2]+4.5);gz=G[i,2];up_=np.where(gz>TB[ti,2][:,None]+4,gz-1.1+np.clip(q-8,0,None)*.75,1e9).min(1);n=np.where(tb,np.maximum(np.minimum(m,up_),TB[ti,2]+6.7),n)
        # only around the lines that changed, fading into what was there; the stations keep theirs
        d=np.minimum(MT.query(p)[0],q[:,0]);kf=np.clip((95-d)/35,0,1)*np.clip((p[:,0]-1105)/50,0,1)*np.clip((2280-p[:,0])/60,0,1)*np.clip((-4000-p[:,1])/50,0,1)*np.clip((p[:,1]+4930)/50,0,1)*(m>0);v=o*(1-kf)+n*kf
        if np.abs(v-o).max()>.05: print('tile',k,'moved',np.abs(v-o).max().round(1),'points',int((np.abs(v-o)>.3).sum()));J[k]['h']=base64.b64encode(np.round((v-500)*20).clip(0,65535).astype('<u2').tobytes()).decode();files[f]=J
if W:
    for k,j in new.items(): json.dump(j,open(D+k+'.json','w'),ensure_ascii=False,separators=(',',':'))
    json.dump(A,open(D+'atocha.json','w'),ensure_ascii=False,separators=(',',':'))
    for f,J in files.items(): json.dump(J,open(f,'w'),ensure_ascii=False,separators=(',',':'))
    print('written',len(files))
# the two carriageways of the road over the throat keep their clearance above the corrected tracks
if len(sys.argv) > 3 and sys.argv[3] == 'write':
    import math
    f = sys.argv[1] + '/bridges.json'; B = json.load(open(f))
    for i in (40, 41):
        p = B[i]['p']; n = len(p) // 5
        for k in range(n): p[k * 5 + 2] += round(125 * min(1, 3 * math.sin(math.pi * k / (n - 1))))
    json.dump(B, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
