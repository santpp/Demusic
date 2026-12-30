"""Chamartin - Cercedilla - Segovia. As far as Cercedilla every point of C8BF / C8R stays as it is; from there new track on the IGN 2 m terrain model. Writes MSF.json, MSR.json and exp8.pkl."""
import sys;sys.path.insert(0,'ign');src=open('export.py').read()
exec(src[:src.index("R=pickle.load")].replace("OUT='/home/user/Demusic/public/data'; os.makedirs(OUT+'/tiles',exist_ok=True)","OUT='/home/user/Demusic/public/data'"))
exec(src[src.index("STEP=10"):src.index("routes={};anchors")]); exec(src[src.index("plats=[(w.loads"):src.index("for k in('C10F','C10R'")])
from b1 import J,NM,V
os.chdir('ign');import lib;os.chdir('..')
def mdt(x,y): os.chdir('ign');r=lib.mdt(x,y);os.chdir('..');return r
out,E,A,pen,Q=pickle.load(open('b1b.pkl','rb'));RT={}
def solve(P,free,pin,lvl,cap=.0205):
    N=len(P);g=mdt(P[:,0],P[:,1]);bad=np.isnan(g);g[bad]=np.interp(np.where(bad)[0],np.where(~bad)[0],g[~bad]);t=g+.25;w=np.where(free|bad,0,1.);lev=np.zeros(N-1)
    for i,w_ in lvl: lev[max(0,i-13):i+13]=w_
    D2=diags([1,-2,1],[0,1,2],shape=(N-2,N));D1=diags([-1,1],[0,1],shape=(N-1,N));pz,pw=pin;pg=np.zeros(N-1);u=w.copy()
    for it in range(14):
        W=np.where(pw>0,pw,u)+1e-7;T=np.where(pw>0,pz,t);b=W*T;
        z=spsolve((diags(W)+3000*D2.T@D2+D1.T@diags(lev+pg)@D1).tocsc(),b+D1.T@(pg*np.sign(pgs)*cap*9.6) if it else b)
        gr=np.diff(z)/STEP;over=np.abs(gr)>cap;pg[over]=np.minimum(pg[over]*2+20,3000);pgs=np.where(np.abs(gr)>0,gr,1);e=t-z;u=w/(1+(e/.8)**2)
    return z,g
def rle(a,mn):
    o=[]
    for i,x in enumerate(a):
        if not o or o[-1][1]!=x: o.append([i*STEP,int(x)])
    k_=1
    while mn and k_<len(o)-1:
        if o[k_+1][0]-o[k_][0]<mn and o[k_][1]>min(o[k_-1][1],o[k_+1][1]): o[k_][1]=min(o[k_-1][1],o[k_+1][1]) if o[k_-1][1]<o[k_][1]>o[k_+1][1] else sorted((o[k_-1][1],o[k_][1],o[k_+1][1]))[0]
        if o[k_][1]==o[k_-1][1]: o.pop(k_);continue
        k_+=1
    return o
def cut(a,s0,s1,off): # a run-length list between two places, moved
    r=[[max(0,x[0]),x[1]] for i,x in enumerate(a) if x[0]<s1 and (i+1==len(a) or a[i+1][0]>s0)];return [[int(max(x,s0)-s0+off),v] for x,v in r]
QQ=Q
for d in 'FR':
    Q=QQ[d]
    j=J['C8B'+d];X=np.array(j['xyz'],float).reshape(-1,3)/100;o=out[d]
    c=np.vstack([E[i]['co'][::q] for i,q in o]);tn=np.concatenate([np.array(E[i]['tun'])[::q] for i,q in o]);br=np.concatenate([np.array(E[i]['br'])[::q] for i,q in o])
    raw=smooth(c,1,14,ext=300);L=LineString(raw);H=LineString(X[:,:2]);dd=shapely.distance(shapely.points(raw),H);vs=V['C8B'+d];on=np.where(dd<.8)[0]
    if d=='F': i0=on[-1]-60;s0=H.project(Point(raw[i0]));n0=int(s0/STEP)-7;a=L.project(Point(X[n0,:2]));b=L.project(Point(Q[-1]))+290;S=np.linspace(a,b,int(round((b-a)/STEP))+1);new=raw_=np.c_[np.interp(S,np.arange(len(raw)),raw[:,0]),np.interp(S,np.arange(len(raw)),raw[:,1])];q=slice(n0,n0+7);k=np.arange(7)
    else: i0=on[0]+60;s0=H.project(Point(raw[i0]));n0=int(s0/STEP)+8;b=L.project(Point(X[n0,:2]));a=L.project(Point(Q[-1]))-290;S=np.linspace(a,b,int(round((b-a)/STEP))+1);new=np.c_[np.interp(S,np.arange(len(raw)),raw[:,0]),np.interp(S,np.arange(len(raw)),raw[:,1])];q=slice(n0-6,n0+1);k=np.arange(len(new)-7,len(new))
    u=np.arange(7)/6;u=u*u*(3-2*u);u=(1-u if d=='F' else u)[:,None];gap=np.hypot(*(new[k]-X[q,:2]).T).max();new[k]=X[q,:2]*u+new[k]*(1-u)
    P=np.vstack([X[:n0,:2],new]) if d=='F' else np.vstack([new[:-1],X[n0:,:2]]);n=len(P);own=np.zeros(n,bool);own[(slice(n0+1,None) if d=='F' else slice(0,len(new)-1))]=True;shift=0 if d=='F' else (len(new)-1-n0)*STEP
    # the map draws the long tunnel as straight pieces: eased where nothing shows it
    jj=cKDTree(c).query(P)[1];t_=(tn[jj]&own).astype(float);t_=np.convolve(t_,np.ones(3)/3,'same')>.5;e_=np.zeros(n)
    for i in range(n): e_[i]=0 if not t_[i] else e_[i-1]+1
    f_=0
    for i in range(n-1,-1,-1): f_=0 if not t_[i] else f_+1;e_[i]=min(e_[i],f_)
    tl=np.zeros(n);w0=np.where(t_)[0]
    for r_ in np.split(w0,np.where(np.diff(w0)>1)[0]+1): tl[r_]=len(r_)
    wt=(np.clip((e_-3)/20,0,1)*(tl>100))[:,None];wt=wt*wt*(3-2*wt);P=P*(1-wt)+np.c_[gf(P[:,0],16),gf(P[:,1],16)]*wt;ls=LineString(P)
    tn_=tn[jj]&own;tn_&=np.convolve(tn_,np.ones(3),'same')>1;br_=br[jj]&own&~tn_;ls=LineString(P);z=np.full(n,np.nan);z[~own]=X[:n0+1,2] if d=='F' else X[n0:,2]
    w_=np.where(own)[0];lo,hi=max(0,w_[0]-14),min(n,w_[-1]+15);sl=slice(lo,hi);pz=np.where(own,0,z)[sl];pw=np.where(own,0,1e5)[sl]*1.
    if d=='R': dq,iq=cKDTree(RT['MSF']['P']).query(P[sl]);same=(dq<9)&own[sl];pz=np.where(same,RT['MSF']['z'][iq],pz);l_=LineString(RT['MSF']['P']);pz=np.array([np.interp(l_.project(Point(p))/STEP,np.arange(len(RT['MSF']['z'])),RT['MSF']['z']) if m else v for p,m,v in zip(P[sl],same,pz)]);pw=np.where(same,30.,pw)
    fr=(tn_|br_)[sl];fr=fr|np.r_[fr[1:],False]|np.r_[False,fr[:-1]]
    zz,g=solve(P[sl],fr,(pz,pw),[(int(ls.project(Point(p))/STEP)-lo,3e3 if q_==len(Q)-1 else 60) for q_,p in enumerate(Q)]);z[own]=zz[own[sl]];G=np.zeros(n);G[sl]=g
    og=np.interp(np.arange(len(X))*STEP/50,np.arange(len(j['ground'])),j['ground'])/10;G[~own]=og[:n0+1] if d=='F' else og[n0:]
    dg=np.gradient(P[:,0]),np.gradient(P[:,1]);th=np.unwrap(np.arctan2(dg[1],dg[0]));kap=np.abs(np.gradient(gf(th,2)))/STEP;v=np.minimum(4.3*np.sqrt(1/np.maximum(kap,1e-5)),100)
    ce=np.hypot(*(P-Q[-1]).T);v[ce<450]=np.minimum(v[ce<450],50);vb=np.hypot(*(P-X[int(vs/STEP),:2]).T);v[vb<700]=np.minimum(v[vb<700],60);v=mf(v,9);v=np.maximum(np.floor(v/10)*10,30)
    lk=lambda a,s:next(x for x in a[::-1] if x[0]<=s or x is a[0])[1];s_=lambda i:i*STEP-shift
    v=np.where(own,v,[0 if own[i] else lk(j['speeds'],s_(i)) for i in range(n)]);fl=np.where(own,tn_*1+br_*2,[0 if own[i] else lk(j['flags'],s_(i)) for i in range(n)]);sp=rle(v,700)
    f=rle(fl,0)
    if d=='F': of=[x for x in j['flags'] if x[0]<=n0*STEP];f=of+[x for x in f if x[0]>n0*STEP and x[1]!=of[-1][1]][:0]+[x for x in f if x[0]>n0*STEP]
    else: m0=(len(new)-1)*STEP;f=[x for x in f if x[0]<=m0]+[[x[0]+shift,x[1]] for x in j['flags'] if x[0]>n0*STEP]
    f=[x for i,x in enumerate(f) if i==0 or x[1]!=f[i-1][1]]
    st=[];old=[]
    for x in j['stations']:
        e=dict(x,s=round(x['s']+shift,1),plats=[[round(p[0]+shift,1),round(p[1]+shift,1),p[2],p[3]] for p in x['plats']])
        if 'halt' in x: e['halt']=[round(h+shift,1) for h in x['halt']]
        old.append(e)
    for (nm,_),p in zip(NM,Q):
        r_=ls.project(Point(p));frm=lambda s:(np.array(ls.interpolate(s).coords[0]),(lambda a,b:(b-a)/np.hypot(*(b-a)))(np.array(ls.interpolate(max(0,s-3)).coords[0]),np.array(ls.interpolate(s+3).coords[0])));pls=[]
        for GG,l in plats:
            if GG.distance(Point(p))>220 or GG.distance(ls)>40: continue
            for gg in(GG.geoms if GG.geom_type=='MultiPolygon' else [GG]):
                bb=np.array(shapely.segmentize(gg.exterior,8).coords);ss=np.array([ls.project(Point(x)) for x in bb])
                if ss.max()-ss.min()<30: continue
                of_=np.array([(lambda q:(x-q[0])@np.array([q[1][1],-q[1][0]]))(frm(s)) for x,s in zip(bb,ss)]);m=(ss>ss.min()+15)&(ss<ss.max()-15);aa,b2=np.percentile(of_[m],10),np.percentile(of_[m],90)
                
                pls.append([round(float(ss.min()),1),round(float(ss.max()),1),round(float(aa),2),round(float(b2),2)])
        # two platforms end to end are one
        pls.sort()
        i=0
        while i<len(pls):
            for k_ in range(i+1,len(pls)):
                p_,q_=pls[i],pls[k_]
                if -5<q_[0]-p_[1]<12 and min(p_[3],q_[3])-max(p_[2],q_[2])>1: pls[i]=[p_[0],q_[1],max(p_[2],q_[2]) if p_[2]>0 else min(p_[2],q_[2]),min(p_[3],q_[3]) if p_[2]<0 else max(p_[3],q_[3])];pls.pop(k_);break
            else: i+=1
        adj=[x for x in pls if min(abs(x[2]),abs(x[3]))<2.9];b_=max(adj,key=lambda x:x[1]-x[0]);st.append(dict(name=nm,s=round((b_[0]+b_[1])/2,1),ug=False,plats=pls))
    st=old+st if d=='F' else st[::-1]+old;assert all(a['s']<b['s'] for a,b in zip(st,st[1:]))
    T=[None if own[i] else ('C8B'+d,s_(i)) for i in range(n)];k='MS'+d;RT[k]=dict(P=P,z=z,tn=tn_|(fl%2>0),br=br_|((fl&2)>0),st=st,T=T,fl=fl,G=G,sp=sp,flr=f)
    gr=np.diff(z)*100;w2=own&~tn_&~br_;R_=1/np.maximum(kap[own],1e-6)
    print(k,'km',n/100,'joins at',n0*STEP,'gap',gap.round(2),'grade',np.percentile(gr[own[1:]],[0,5,50,95,100]).round(1),'rail-ground',np.percentile((z-G)[w2],[0,1,5,50,95,99,100]).round(2),'min R',R_.min().round(),'bend',np.abs(np.diff(gr))[own[2:]].max().round(1),'step',np.hypot(*np.diff(P,axis=0).T)[own[1:]].min().round(2),np.hypot(*np.diff(P,axis=0).T).max().round(2))
    for x in st:
        i=int(x['s']/STEP)
        if own[i]: print('   ',x['name'],x['s'],'z',z[i].round(1),'ground',G[i].round(1),'R',round(1/kap[i]),[(round(p[0]-x['s']),round(p[1]-x['s']),p[2],p[3]) for p in x['plats']])
    print('   flags',[x for x in f if own[min(n-1,x[0]//10)]],'\n   speeds',[x for x in sp if own[min(n-1,x[0]//10)]])
pickle.dump(RT,open('exp8.pkl','wb'))
