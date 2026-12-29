"""Puts the rest (Madrid, the south and the C-7 to Alcala) on the IGN 2 m terrain model, as c8/relief.py did for the sierra. Needs the boxes of get.py in ./g.
Usage: relief_e.py <data dir> <this dir> [check]; then bld.py <data dir> write and sink.py <data dir>. The rail heights written in src/world and principepio.ts were changed by hand to match."""
import time;T0=time.time()
import json,base64,os,sys,glob,math,numpy as np
from scipy.ndimage import gaussian_filter,map_coordinates
from scipy.spatial import cKDTree
import scipy.sparse as sp,scipy.sparse.linalg as sl
D=os.path.abspath(sys.argv[1])+'/';os.chdir(sys.argv[2]);sys.path.insert(0,'.');from lib import mdt
W=json.load(open(D+'world.json'));CHECK='check' in sys.argv
assert CHECK or W.get('relief')==1,'needs relief.py first, once'
IDS=('C7F','C7R','C10F','C10R','C8F','C8R');J={k:json.load(open(D+k+'.json')) for k in IDS};IGN=lambda x,y:mdt(x,y)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
RT={}
for k,j in J.items():
    P=np.array(j['xyz'],float).reshape(-1,3)/100;f=np.zeros(len(P),int)
    for s,b in j['flags']: f[int(np.ceil(s/10)):]=b
    RT[k]=(P,f)
P7=RT['C7F'][0];P10=RT['C10F'][0]
at=lambda k,n:[int(s['s']/10) for s in J[k]['stations'] if n in s['name']][0]
MIR=P7[at('C7F','Mirasierra'),0]
# the tunnel up to Chamartin, whose heights the terrain does not show; everything relief.py has done; El Barrial, Pozuelo and Aravaca are right within .4 m
_n,_c=at('C7F','Nuevos'),at('C7F','Chamart');fix=[P7[_n-20:_n+20,:2],P7[_c-34:_c+25,:2]];FT=cKDTree(np.vstack(fix))
def old(p): return (p[:,0]<MIR+5)&(p[:,1]>1500)|(p[:,0]<-6700)
def pinned(p): return (FT.query(p[:,:2])[0]<30)|old(p)
# places the terrain cannot show, or that are built after photographs: height of the rails along the line
PO=np.array([-1688.3926,-1975.5824]);PU=np.array([.6862248,-.7273896])
UPR=([-1000,-800,-600,140],[590.6,590.4,590.32,590.32]);LOW=([-1000,-600,-520,-440,-360,-280,-200,-140,140],[590.6,590.3,590.05,589.3,588.4,587.5,586.75,586.4,586.4])
def force(k):
    P,f=RT[k];o={}
    a=(P[:,:2]-PO)@PU;d=np.abs((P[:,:2]-PO)@np.array([-PU[1],PU[0]]));T=LOW if k in('C10F','C7R') else UPR
    for i in np.where((a>-1000)&(a<(150 if k in('C10F','C7R') else 600))&(d<75))[0]: o[i]=np.interp(a[i],*T)-P[i,2]
    J_=J[k];S_={t['name']:int(t['s']/10) for t in J_['stations']}
    def site(n,F_,w):
        for q,c in S_.items():
            if n in q:
                for i in range(c-w,c+w+1): o[i]=F_
    def deep(n,w):
        for q,c in S_.items():
            if n in q: g=float(np.interp(c/5,range(len(J_['ground'])),J_['ground']))/10;o.update({i:float(IGN(P[c,0],P[c,1])[0])-g for i in range(c-w,c+w+1)});print(k,q,'ground',g,'to',IGN(P[c,0],P[c,1]))
    site('Atocha',-4.5,24);site('Asamblea',-1.5,16);site('ndez',-1.9,12);site('Pir\u00e1mides',0,12)
    return o
# where one line passes under another the model gives the upper one, or the lower one below a bridge; 7 m between the rails
from shapely.geometry import LineString
TG={k:[] for k in IDS};CROSS=[]
for A in IDS:
    for B in IDS:
        fa,fb=RT[A][1],RT[B][1];la=LineString(RT[A][0][:,:2]);lb=LineString(RT[B][0][:,:2])
        if A==B: continue
        I=la.intersection(lb)
        for g in(I.geoms if hasattr(I,'geoms') else [I]):
            if g.geom_type!='Point' or pinned(np.array([[g.x,g.y]]))[0]: continue
            i,q=la.project(g)/10,lb.project(g)/10;m=float(IGN(g.x,g.y)[0]);u=la.interpolate(i*10+5);v=lb.interpolate(q*10+5);da=np.array([u.x-g.x,u.y-g.y]);db=np.array([v.x-g.x,v.y-g.y])
            if np.isnan(m) or abs(da[0]*db[1]-da[1]*db[0])<4: continue
            if fa[int(i)]&1 and not fb[int(q)]&1: TG[A].append((i,m-7.));CROSS.append((A,i,B,q))
            if fa[int(i)]&2 and not fb[int(q)]&1: TG[A].append((i,m+6.8));CROSS.append((B,q,A,i))
def solve(k,mix=None,rho=0.):
    """Shift along one route: near the model, few bends, stations moved as one piece; `mix` pulls it to what the tracks beside it do."""
    P,f=RT[k];n=len(P);e=IGN(P[:,0],P[:,1])+.3-P[:,2];fx=pinned(P);FO=force_[k];w=np.where(f==0,1.,.03);w[f&1>0]=0;w[f&4>0]=0;w[np.isnan(e)]=0;e=np.where(np.isnan(e),0,e)
    # a cutting's rim or a bridge deck is not the bed: far-off samples count little
    m=np.array([np.median(e[max(0,i-20):i+21][w[max(0,i-20):i+21]>.5]) if (w[max(0,i-20):i+21]>.5).any() else 0 for i in range(n)]);w=w/(1+(np.abs(e-m)/1.5)**2)
    for i,h in TG[k]:
        for c in range(int(i)-2,int(i)+4): w[c]=6;e[c]=h-P[c,2]
    if fx.any(): w=w*np.clip(np.min(np.abs(np.arange(n)[:,None]-np.where(fx)[0][None,::5]),1)/45,.01,1)**2 # a gentle way out of the places that stay
    for i,v in FO.items(): w[i]=60;e[i]=v
    w=np.where(fx,1e6,w);e=np.where(fx,0,e);st=np.zeros(n-1)
    for s in J[k]['stations']:
        a=s['s']/10;lo=min(p[0] for p in s['plats'])/10-4 if s['plats'] else a-14;hi=max(p[1] for p in s['plats'])/10+4 if s['plats'] else a+14;st[max(0,int(min(lo,a-14))):int(max(hi,a+14))]=1
    D1=sp.diags([-1.,1.],[0,1],shape=(n-1,n));D2=sp.diags([1.,-2.,1.],[0,1,2],shape=(n-2,n));z=P[:,2];lam=1.2e5;mu=3e4;g0=.004
    if mix is not None: rh=np.array([0. if i in FO else rho for i in range(n)]);w=w+rh;e=(e*(w-rh)+rh*mix)/w
    F2=sl.spsolve((sp.diags(w)+lam*D2.T@D2+mu*D1.T@sp.diags(st)@D1).tocsc(),w*e-lam*D2.T@(D2@z));pw=np.zeros(n-1);G=D1@z
    for it in range(8): # slopes over 20 per thousand are pressed down until they are gone, or as long as the ground asks for them
        g=(G+D1@F2)/10;over=(np.abs(g)>.0205)&~fx[1:]&~fx[:-1];pw[over]=np.minimum(pw[over]*2+6,400);A2=sp.diags(w)+lam*D2.T@D2+mu*D1.T@sp.diags(st)@D1+D1.T@sp.diags(pw)@D1
        b2=w*e-lam*D2.T@(D2@z)+D1.T@(pw*(np.sign(g)*.195-G));F2=sl.spsolve(A2.tocsc(),b2)
    F2=np.where(fx,0,F2);return F2,e,w,fx
force_={k:force(k) for k in IDS};RF={k:solve(k) for k in IDS}
TAN=np.vstack([(lambda t:t/np.hypot(*t.T)[:,None])(np.gradient(RT[k][0][:,:2],axis=0)) for k in IDS]);QN=np.concatenate([RT[k][0][:,2]+RF[k][0] for k in IDS])
Q=np.vstack([RT[k][0][:,:2] for k in IDS]);V=np.concatenate([RF[k][0] for k in IDS]);QT=cKDTree(Q);QZ=np.concatenate([RT[k][0][:,2] for k in IDS])
def frail(p,z=None,tan=None,zn=None,soft=14.):
    """Shift of the tracks nearest to p; where lines meet at different levels, those that fit in old height, direction and new height."""
    if len(p)>40000: # in pieces, and only the nearest line where the tracks are far away
        o=[frail(p[c:c+40000],None if z is None else z[c:c+40000],None if tan is None else tan[c:c+40000],None if zn is None else zn[c:c+40000],soft) for c in range(0,len(p),40000)];return np.concatenate([a for a,_ in o]),np.concatenate([b for _,b in o])
    if len(p)>5000:
        d,i=QT.query(p,workers=-1);m=d<160;r=V[i].copy()
        if m.any(): r[m]=frail_(p[m],None if z is None else z[m],None if tan is None else tan[m],None if zn is None else zn[m],soft)[0]
        return r,d
    return frail_(p,z,tan,zn,soft)
def frail_(p,z,tan,zn,soft):
    d,i=QT.query(p,k=60,workers=-1);u=1/(d*d+soft**2)**2
    if z is not None: u=u*(np.exp(-((QZ[i]-z[:,None])/1.8)**2)+1e-7)
    if tan is not None: u=u*(np.exp(-(1-np.minimum(1,np.abs((TAN[i]*tan[:,None,:]).sum(2))))/.0025)+1e-9)
    if zn is not None: u=u*(np.exp(-((QN[i]-zn[:,None])/1.5)**2)+1e-9)
    return (V[i]*u).sum(1)/u.sum(1),d[:,0]
def tang(p): t=np.gradient(p,axis=0) if len(p)>1 else np.ones((1,2));return t/np.maximum(np.hypot(*t.T)[:,None],1e-6)
for rho in(.3,.6,1,2,4,8,16,30): # lines side by side must move alike
    M_={k:frail(RT[k][0][:,:2],RT[k][0][:,2],tang(RT[k][0][:,:2]),RT[k][0][:,2]+RF[k][0])[0] for k in IDS};RF={k:solve(k,M_[k],rho) for k in IDS};V=np.concatenate([RF[k][0] for k in IDS]);QN=QZ+V
print('lines done',round(time.time()-T0),flush=True)
ST=np.array([[*RT[k][0][int(s['s']/10)]] for k in IDS for s in J[k]['stations']]);TT=cKDTree(ST[:,:2]);SV=frail(ST[:,:2],ST[:,2])[0]
# the ground away from the line: model minus old ground, smoothed
SG=float(os.environ.get('SG',2));FAR=float(os.environ.get('FAR',140));C=16.;X0,Y0,NX,NY=-11300,-9300,2620,1130;E=np.full((NY,NX),np.nan,np.float32);TL={}
for f in glob.glob(D+'packs/*.json'):
    for k,t in json.load(open(f)).items():
        a,b=map(int,k.split('_'));x0,y0=(a*512-X0)/16,(b*512-Y0)/16
        if a*512<X0+16 or b*512<Y0+16 or a*512+528>X0+NX*16 or b*512+528>Y0+NY*16: continue
        h=np.frombuffer(base64.b64decode(t['h']),'<u2').reshape(65,65)/20+500;X0r=0;TL[a,b]=h
OX=math.ceil(X0/512)*512;OY=math.ceil(Y0/512)*512;NX=(NX*16-(OX-X0))//512*32+1;NY=(NY*16-(OY-Y0))//512*32+1;E=np.full((NY,NX),np.nan);HO=np.full((NY,NX),np.nan)
for (a,b),h in TL.items():
    i,j=(a*512-OX)//16,(b*512-OY)//16
    if i<0 or j<0 or i+33>NX or j+33>NY: continue
    x,y=np.meshgrid(a*512+np.arange(33)*16.,b*512+np.arange(33)*16.);E[j:j+33,i:i+33]=IGN(x.ravel(),y.ravel()).reshape(33,33)-h[::2,::2];HO[j:j+33,i:i+33]=h[::2,::2]
print('tiles read',round(time.time()-T0),flush=True)
gx,gy=np.meshgrid(OX+np.arange(NX)*16.,OY+np.arange(NY)*16.);GP=np.c_[gx.ravel(),gy.ravel()];_z=QZ[QT.query(GP)[1]].reshape(NY,NX);_z=np.where(np.isnan(HO),_z,HO+.9);fr,dr=frail(GP,_z.ravel());fr=fr.reshape(NY,NX);dr=dr.reshape(NY,NX)
old_=old(GP).reshape(NY,NX);ok=~np.isnan(E)&(dr>28)&~old_;n1=gaussian_filter(ok*1.,SG);S=gaussian_filter(np.where(ok,E,0),SG)/np.maximum(n1,1e-6);n2=gaussian_filter(ok*1.,20);S2=gaussian_filter(np.where(ok,E,0),20)/np.maximum(n2,1e-9);S=np.where(n1>.15,S,np.where(n2>1e-4,S2,0))
fd=FT.query(GP)[0].reshape(NY,NX);S=np.where(old_,0,S)
sd,si=TT.query(GP);sd=sd.reshape(NY,NX);sv=SV[si].reshape(NY,NX);w=1-ss(45,FAR,dr);F=fr*w+S*(1-w);q=1-ss(170,480,sd);F=np.where(dr<45,F,F*(1-q)+sv*q)
F=np.where(old_,0,F)
def field(p,z=None):
    """Shift at points, metres."""
    p=np.atleast_2d(np.asarray(p,float));o=map_coordinates(F,[(p[:,1]-OY)/16,(p[:,0]-OX)/16],order=1,mode='constant',cval=0.)
    fr_,d=frail(p[:,:2],None if z is None else np.asarray(z,float));u=1-ss(20,50,d);o=o*(1-u)+fr_*u;inr=~old(p);return np.where(inr,o,0)
def side(p):
    d,l=frail(p[:,:2],p[:,2],tang(p[:,:2]),soft=3.);o=field(p[:,:2],p[:,2]);u=1-ss(20,60,l);return np.where(~old(p),d*u+o*(1-u),0)
def sides(j):
    """New heights of the side tracks of a route. Yard tracks that would be more than .8 m off the model, or get a step, are laid on it; where they meet a main line they take its height."""
    P=[np.array(t['p'],float).reshape(-1,3)/100 for t in j['tracks']];Z=[p[:,2]+side(p) if len(p) else p[:,2] for p in P];G=[IGN(p[:,0],p[:,1]) if len(p) else p[:,2] for p in P];n=len(P);can=np.zeros(n,bool);bad=can.copy()
    for i,(p,z,g) in enumerate(zip(P,Z,G)):
        if len(p)<2 or j['tracks'][i]['t'] or np.isnan(g).any() or np.abs(z-p[:,2]).max()<.05 or old(p).any() or TT.query(p[:,:2])[0].min()<260 or QT.query(p[:,:2])[0].max()<9: continue
        far=QT.query(p[:,:2])[0]>=9
        L=np.maximum(np.hypot(*np.diff(p[:,:2],axis=0).T),2);can[i]=True;s=np.abs(np.diff(z))/L;bad[i]=np.median(np.abs(z-g)[far])>.8 or (s.max()>.03 and s.max()>(np.abs(np.diff(p[:,2]))/L).max()+.004)
    EN=[(p[0],p[-1]) if len(p)>1 else None for p in P]
    for _ in range(4):
        e=[q[:2] for i in np.where(bad)[0] for q in EN[i]]
        if not e: break
        T=cKDTree(np.array(e));m=np.array([can[i] and min(T.query(q[:2])[0] for q in EN[i])<1.5 for i in range(n)]);bad=bad|m
    def node(q):
        d,i=QT.query(q[:2],k=6);i=i[d<2.2]
        if len(i): g=float(IGN(q[0],q[1])[0]);v=QN[i];return float(v[np.abs(v-g).argmin()])
        return float(IGN(q[0],q[1])[0])
    for i in np.where(bad)[0]:
        p=P[i];L=np.maximum(np.hypot(*np.diff(p[:,:2],axis=0).T),.5);c=np.r_[0,np.cumsum(L)];n0,n1=node(p[0]),node(p[-1])
        if len(p)<4: Z[i]=n0+(n1-n0)*c/c[-1];continue
        nr=QT.query(p[:,:2])[0]<9;w=np.where(nr,6.,.6);w[0]=w[-1]=500;h=np.where(nr,Z[i],G[i]);h[0]=n0;h[-1]=n1;D2=sp.diags([1.,-2.,1.],[0,1,2],shape=(len(p)-2,len(p)));z=sl.spsolve((sp.diags(w)+40*D2.T@D2).tocsc(),w*h)
        a=np.abs(c[:,None]-c[None]);k=max(.03,abs(n1-n0)/c[-1]+.001);Z[i]=((z[None]+k*a).min(1)+(z[None]-k*a).max(1))/2
    return P,Z,int(bad.sum())
def report(tag):
    a=[];r=[]
    print(tag,round(time.time()-T0))
    for k in IDS:
        P,f=RT[k];z=P[:,2]+(RF[k][0] if tag=='after' else 0);e=z-IGN(P[:,0],P[:,1]);ok=~np.isnan(e)&(f==0)&~pinned(P);g=np.convolve(np.abs(np.diff(z))*100,np.ones(10)/10,'same');m=~pinned(P)[:-1]
        km=[(q,round(float(np.median(e[q*100:q*100+100][ok[q*100:q*100+100]])),1)) for q in range(len(P)//100+1) if ok[q*100:q*100+100].sum()>20];km.sort(key=lambda t:-abs(t[1]))
        i=np.where((g>21)&m)[0];print(f'  {k} rails rms {np.sqrt((e[ok]**2).mean()):.2f} worst km {km[:4]} max gradient {g[m].max():.0f} at {int(np.where(m,g,0).argmax())*10}, over 21: {len(i)*10} m')
    for A,i,B,q in CROSS: z=[np.interp(x,range(len(RT[r][0])),RT[r][0][:,2]+(RF[r][0] if tag=='after' else 0)) for r,x in((A,i),(B,q))];print(f'  {A} {i*10:.0f} under {B}: {z[1]-z[0]:.1f} m',end=';')
    print()
    m=~np.isnan(E)&~old_;e=E-(F if tag=='after' else 0);v=-e[m];j=np.abs(v).argsort()[::-1];print('  ground',m.sum(),'points rms',round(float(np.sqrt((v**2).mean())),2),'90 %',round(float(np.percentile(np.abs(v),90)),1),'99 %',round(float(np.percentile(np.abs(v),99)),1),'worst',[(round(float(v[i]),1),int(gx[m][i]),int(gy[m][i])) for i in j[:1]])
    for k in('C7F','C10F'):
        for t in J[k]['stations']:
            i=int(t['s']/10);p=RT[k][0][i];v=RF[k][0][i]
            if tag=='after' and abs(v)>.02: print(f"   {k} {t['name'][:18]}: {p[2]:.1f} -> {p[2]+v:.1f}, terrain {IGN(p[0],p[1])[0]:.1f}",end=';')
    print()
if __name__=='__main__':
    report('before');report('after')
    if CHECK: sys.exit()
    SIDE=[]
    sh=lambda x,y,z=None:field(np.c_[x,y],z)
    for k,j in J.items():
        a=np.array(j['xyz'],float).reshape(-1,3);a0=a.copy();a[:,2]+=RF[k][0]*100;j['xyz']=np.round(a).astype(int).ravel().tolist();g=np.arange(len(j['ground']))*50/10;i=np.minimum(g.astype(int),len(a)-1);j['ground']=np.round(np.array(j['ground'])+sh(a[i,0]/100,a[i,1]/100,np.array(j['ground'])/10+.9)*10).astype(int).tolist()
        P_,Z_,nb=sides(j);print(k,'side tracks laid on the model',nb)
        for t,p,z in zip(j['tracks'],P_,Z_):
            if not t['t'] and len(p)>1: SIDE.append((p[:,:2],p[:,2],z))
            t['p']=np.round(np.c_[p[:,:2],z]*100).astype(int).ravel().tolist()
        json.dump(j,open(D+k+'.json','w'),ensure_ascii=False,separators=(',',':'))
    rp=[];ro=[];rn=[];rb=[]
    for k in IDS:
        P,f=RT[k];z=P[:,2]+RF[k][0]
        for u in(0,1/3,2/3):
            o=(f[:-1]&1==0)&(f[1:]&1==0);rp.append((P[:-1]*(1-u)+P[1:]*u)[o,:2]);ro.append((P[:-1,2]*(1-u)+P[1:,2]*u)[o]);rn.append((z[:-1]*(1-u)+z[1:]*u)[o]);rb.append((f[:-1]&2>0)[o])
    for q,a,b in SIDE:
        if np.abs(b-a).max()<.05: continue
        for u in(0,.5): rp.append(q[:-1]*(1-u)+q[1:]*u);ro.append(a[:-1]*(1-u)+a[1:]*u);rn.append(b[:-1]*(1-u)+b[1:]*u);rb.append(np.zeros(len(q)-1,bool))
    RQ=cKDTree(np.vstack(rp));RO=np.concatenate(ro);RN=np.concatenate(rn);RB=np.concatenate(rb)
    for f in('bridges.json','spans.json'):
        B=json.load(open(D+f))
        for b in B:
            p=np.array(b['p'],float).reshape(-1,5);d=sh(p[:,0]/100,p[:,1]/100)*100
            if np.abs(d).max()<1: continue
            # a deck goes up at least as far as the rails below it, eased along the bridge
            e,i=RQ.query(p[:,:2]/100,k=30);up=np.where((e<b['w']/2+5)&(RO[i]<p[:,2:3]/100-3),(RN-RO)[i],-1e9).max(1)*100;L=np.r_[0,np.cumsum(np.hypot(*np.diff(p[:,:2],axis=0).T))]
            env=(up[None]-.035*np.abs(L[:,None]-L[None])).max(1);dg=d.copy();d=np.maximum(d,env)
            p[:,2]+=d;p[:,3]+=dg;b['p']=np.round(p).astype(int).ravel().tolist()
            if b.get('t'):
                u=1 if max(abs(v) for v in b['t'][::5])>3e4 else 0;q=np.array(b['t'],float).reshape(-1,5);e=np.where(q[:,4]>0,d[-1],d[0])/100;q[:,2]+=e;q[:,3]+=e;b['t']=[int(v) if float(v).is_integer() else round(float(v),2) for v in q.ravel()]
        json.dump(B,open(D+f,'w'),ensure_ascii=False,separators=(',',':'))
    n=0
    for f in glob.glob(D+'packs/*.json'):
        pk=json.load(open(f));ch=0
        for k,t in pk.items():
            a,b=map(int,k.split('_'))
            if a*512<MIR-600 and b>=2 or a*512<-7200: continue
            x,y=np.meshgrid(a*512+np.arange(65)*8.,b*512+np.arange(65)*8.);H0=np.frombuffer(base64.b64decode(t['h']),'<u2')/20+500;q_=np.c_[x.ravel(),y.ravel()];d=sh(x.ravel(),y.ravel(),H0+.9);far_=ss(40,110,QT.query(q_)[0])*~old(q_);m_=IGN(q_[:,0],q_[:,1]);m_=np.where(np.isnan(m_),H0+d,m_)
            h=(H0+d)*(1-far_)+m_*far_;e,i=RQ.query(np.c_[x.ravel(),y.ravel()],k=10);dn=np.maximum(e-6.5,0)*.62;lo=np.where(RB[i],-1e9,RN[i]-1.1-dn).max(1);l0=np.where(RB[i],-1e9,RO[i]-1.1-dn).max(1);h=np.where((e[:,0]<75)&(lo>h),np.maximum(h,lo-np.maximum(0,l0-H0)),h);cap=(RN[i]-.95-RB[i]*5+np.maximum(e-6.5,0)*.62);c0=(RO[i]-.95-RB[i]*5+np.maximum(e-6.5,0)*.62).min(1);h=np.where((cap.min(1)<h)&(e[:,0]<75),np.minimum(h,np.maximum(cap.min(1),h-np.maximum(0,(h-cap.min(1))-np.maximum(0,H0-c0)))),h);h=(h-500)*20;t['h']=base64.b64encode(np.round(h).clip(0,65535).astype('<u2').tobytes()).decode();ch+=1
        n+=ch
        if ch: json.dump(pk,open(f,'w'),ensure_ascii=False,separators=(',',':'))
    w_=W['far'];H=np.frombuffer(base64.b64decode(w_['h']),'<u2').reshape(w_['ny'],w_['nx']).astype(float);print('far heights',H.min(),H.max(),'(not moved)')
    for b in W['sky']: d=float(sh([(b[2]+b[6])/2],[(b[3]+b[7])/2])[0]);b[1]=round(b[1]+d,1) if abs(d)>.05 else b[1]
    W['relief']=2;json.dump(W,open(D+'world.json','w'),ensure_ascii=False,separators=(',',':'));print(n,'tiles moved');import pickle;pickle.dump(dict(F=F,OX=OX,OY=OY,Q=Q,V=V,QZ=QZ,RF={k:v[0] for k,v in RF.items()}),open(os.environ.get('SHIFT','shift.pkl'),'wb'))
    from post_e import shift;shift(field,frail)
