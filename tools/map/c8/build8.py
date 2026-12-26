"""C-8a, Chamartín - El Escorial. Uses the finished track of C-7 and C-10 wherever the line runs on it and lays new track in between and beyond, on the official 5 m terrain model."""
import sys;src=open('export.py').read()
exec(src[:src.index("R=pickle.load")].replace("OUT='/home/user/Demusic/public/data'; os.makedirs(OUT+'/tiles',exist_ok=True)","OUT='/home/user/Demusic/public/data'"))
exec(src[src.index("STEP=10"):src.index("routes={};anchors")]); exec(src[src.index("plats=[(w.loads"):src.index("for k in('C10F','C10R'")])
import dtm; from r8 import ALL,J,ps
DN=dtm.near(1.0); SRC={} # little smoothing across the line, or banks sink and cuttings fill
for k,j in J.items():
    X=np.array(j['xyz']).reshape(-1,3)/100; SRC[k]=dict(P=X[:,:2],z=X[:,2],ls=LineString(X[:,:2]),j=j,t=cKDTree(X[:,:2]))
def cub(P,s):
    u=np.clip(np.asarray(s,float)/STEP,0,len(P)-1.0001);i=u.astype(int);t=(u-i)[:,None];g=lambda k:P[np.clip(k,0,len(P)-1)];p0=np.where((i>0)[:,None],g(i-1),2*g(i)-g(i+1));p1,p2=g(i),g(i+1);p3=np.where((i+2<len(P))[:,None],g(i+2),2*p2-p1)
    return p1+.5*t*(p2-p0+t*(2*p0-5*p1+4*p2-p3+t*(3*(p1-p2)+p3-p0)))
out,E,A,pen=pickle.load(open('r8.pkl','rb'));RT={}
OVER=[]
def solve(P,tn,br,anch,lvl,fix):
    N=len(P);g=DN(P[:,0],P[:,1]);old=np.full(N,np.nan)
    bad=np.isnan(g)
    if bad.any(): g[bad]=np.interp(np.where(bad)[0],np.where(~bad)[0],g[~bad])
    dist=np.arange(N);idx=np.where(~tn)[0];dd=np.min(np.abs(dist[:,None]-idx[None,::3]),axis=1);t=gf(g,2.5)-np.where(tn,np.clip(6+dd*.35,8,17),0);wt=np.where(br,.02,np.where(tn,.15,1.)).astype(float)
    for ap,az,r,w_ in anch: dd,jj=cKDTree(ap).query(P);m=dd<r;t[m]=az[jj[m]];wt[m]=w_
    for (x,y),h_ in OVER: # a flyover needs its headroom
        i=int(np.hypot(P[:,0]-x,P[:,1]-y).argmin())
        if np.hypot(*(P[i]-[x,y]))<3 and br[max(0,i-2):i+3].any(): t[max(0,i-3):i+4]=h_;wt[max(0,i-3):i+4]=60
    m=~np.isnan(fix);t[m]=fix[m];wt[m]=1e5;lev=np.zeros(N-1)
    for s in lvl: i=int(s/STEP);lev[max(0,i-12):i+12]=2e4
    lev[m[1:]|m[:-1]]=0;D2=diags([1,-2,1],[0,1,2],shape=(N-2,N));D1=diags([-1,1],[0,1],shape=(N-1,N));l2=np.full(N-2,2.5e5);l2[m[1:-1]]=0
    z=spsolve((diags(wt)+D2.T@diags(l2)@D2+D1.T@diags(lev)@D1).tocsc(),wt*t);z[m]=fix[m];return z,g
for d in 'FR':
    k='C8'+d;a7,a10=('C7F','C10R') if d=='F' else('C7R','C10F');o=out[d]
    c=np.vstack([E[i]['co'][::q] for i,q in o]);tn=np.concatenate([np.array(E[i]['tun'])[::q] for i,q in o]);br=np.concatenate([np.array(E[i]['br'])[::q] for i,q in o])
    raw=smooth(c,1,14,ext=500);L=LineString(raw);S7,S10=SRC[a7],SRC[a10]
    # stretches laid on finished track: [source, first and last metre on it]
    def shared(S):
        s=np.arange(0,len(raw),5);h=S['ls'];dd=shapely.distance(shapely.points(raw[s]),h);ok=dd<.8;best=(0,0);i=0
        while i<len(s):
            if ok[i]:
                q=i
                while q+1<len(s) and (ok[q+1] or ok[min(len(s)-1,q+12)]): q+=1
                if q-i>best[1]-best[0]: best=(i,q)
                i=q
            i+=1
        p0,p1=[S['ls'].project(Point(raw[s[x]])) for x in best];return p0,p1,s[best[0]],s[best[1]]
    s7,s10=shared(S7),shared(S10);print(k,'on',a7,[round(v) for v in s7],a10,[round(v) for v in s10])
    j7,j10=S7['j'],S10['j'];ch=next(x['s'] for x in j7['stations'] if 'Chamart' in x['name'])
    M=60 # metres kept back from the points
    if d=='F':
        a=round((ch-420)/STEP)*STEP;use=[(a7,a,s7[1]-M,None,s7[3]-M),(a10,s10[0]+M,s10[1]-M,s10[2]+M,s10[3]-M)]
        esc=L.project(Point(ps['F'][-1]));end=esc+420
        seq=[('S',*use[0][:3]),('N',use[0][4],use[1][3]),('S',*use[1][:3]),('N',use[1][4],end)]
    else:
        b=round((ch+420)/STEP)*STEP;use=[(a10,s10[0]+M,s10[1]-M,s10[2]+M,s10[3]-M),(a7,s7[0]+M,b,s7[2]+M,None)];esc=L.project(Point(ps['R'][11]));beg=esc-420
        seq=[('N',beg,use[0][3]),('S',*use[0][:3]),('N',use[0][4],use[1][3]),('S',*use[1][:3])]
    # one line at 1 m, eased over 60 m where the pieces meet, then every 10 m
    pts=[];tag=[]
    for q in seq:
        if q[0]=='S': s=np.arange(q[2],q[3],1.);pts.append(cub(SRC[q[1]]['P'],s));tag+=[(q[1],v) for v in s]
        else: s=np.arange(q[1],q[2],1.);pts.append(np.c_[np.interp(s,np.arange(len(raw)),raw[:,0]),np.interp(s,np.arange(len(raw)),raw[:,1])]);tag+=[None]*len(s)
    gaps_=[round(float(np.hypot(*(pts[i+1][0]-pts[i][-1]))),2) for i in range(3)]
    for i,q in enumerate(seq): # the new piece bends to meet the finished one
        if q[0]!='N': continue
        n=len(pts[i]);w=np.clip(1-np.arange(n)/60,0,1);w=w*w*(3-2*w)
        for other,side in((i-1,0),(i+1,1)):
            if 0<=other<len(pts):
                S=SRC[seq[other][1]]['P'];s0=seq[other][3] if side==0 else seq[other][2];x=cub(S,s0+(np.arange(60) if side==0 else np.arange(-60,0)));r=np.arange(60) if side==0 else np.arange(n-60,n);ww=(w[:60] if side==0 else w[:60][::-1])[:,None];pts[i][r]=ww*x+(1-ww)*pts[i][r]
    F=np.vstack(pts);sf=cum(F);n=int(sf[-1]//STEP)+1;u=np.arange(n)*STEP;P=np.c_[np.interp(u,sf,F[:,0]),np.interp(u,sf,F[:,1])]
    it=np.searchsorted(sf,u).clip(0,len(tag)-1);T=[tag[i] for i in it];fix=np.full(n,np.nan)
    for i,t_ in enumerate(T):
        if t_: S=SRC[t_[0]];s=S['ls'].project(Point(P[i]));T[i]=(t_[0],s);fix[i]=np.interp(s/STEP,np.arange(len(S['z'])),S['z'])
    j=cKDTree(c).query(P)[1];tn_,br_=tn[j],br[j]
    ls=LineString(P);sp=[]
    order=list(range(12)) if d=='F' else list(range(11,-1,-1))
    anch=[(SRC[q]['P'],SRC[q]['z'],32,3) for q in(('C10F','C10R','C7F','C7R'))]+([(RT['C8F']['P'],RT['C8F']['z'],22,50)] if d=='R' else [])
    OVER=[];nn_=np.isnan(fix)
    for q in SRC:
        X=ls.intersection(SRC[q]['ls'])
        for p in(X.geoms if hasattr(X,'geoms') else [X]):
            if p.geom_type!='Point': continue
            s1=ls.project(p);s2=SRC[q]['ls'].project(p);i=int(s1/STEP);u1=np.array(ls.interpolate(s1+8).coords[0])-np.array(ls.interpolate(s1-8).coords[0]);u2=np.array(SRC[q]['ls'].interpolate(s2+8).coords[0])-np.array(SRC[q]['ls'].interpolate(s2-8).coords[0])
            if nn_[i] and br_[max(0,i-3):i+4].any() and abs(u1[0]*u2[1]-u1[1]*u2[0])>40: OVER.append(((p.x,p.y),float(np.interp(s2/STEP,np.arange(len(SRC[q]['z'])),SRC[q]['z']))+6.0))
    print('  over',[(round(ls.project(Point(a))),round(b,1)) for a,b in OVER]);z,g=solve(P,tn_,br_,anch,[ls.project(Point(ps[d][i])) for i in order if i in(4,8,9,10,11)],fix)
    gr=np.diff(z)/STEP;dg=np.gradient(P[:,0]),np.gradient(P[:,1]);th=np.unwrap(np.arctan2(dg[1],dg[0]));kap=np.abs(np.gradient(gf(th,2)))/STEP
    new=np.isnan(fix);print('  joins',gaps_,'km',n/100,'z',z.min().round(),z.max().round(),'grade permille new',np.round(np.percentile(gr[new[1:]]*1000,[0,5,50,95,100]),1),'rail-ground new',np.round(np.percentile((z-g)[new&~tn_&~br_],[0,5,50,95,100]),1),'min radius',round(1/kap[new].max()))
    # speeds: as the other lines, from the curves, and never over the 120 km/h that OpenStreetMap gives from Las Rozas to Zarzalejo; finished stretches keep theirs
    v=np.minimum(4.5*np.sqrt(1/np.maximum(kap,1e-5)),140)
    for i in range(n):
        if ((ps[d][11][0]-P[i,0])**2+(ps[d][11][1]-P[i,1])**2)**.5<500: v[i]=min(v[i],60)
    v=mf(v,9);v=np.maximum(np.floor(v/10)*10,30);lk=lambda a,s:next(x for x in a[::-1] if x[0]<=s or x is a[0])[1]
    fl=(tn_*1+br_*2).astype(int);G=g.copy()
    for i,t_ in enumerate(T):
        if t_: q=SRC[t_[0]]['j'];v[i]=lk(q['speeds'],t_[1]);fl[i]=lk(q['flags'],t_[1]);G[i]=np.interp(t_[1]/50,np.arange(len(q['ground'])),q['ground'])/10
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
    st=[]
    for i in order:
        nm=ALL[i][0];r_=ls.project(Point(ps[d][i]));ii=min(n-1,int(r_/STEP));t_=T[ii]
        if t_: # finished station
            q=next(x for x in SRC[t_[0]]['j']['stations'] if x['name']==nm);p0=cub(SRC[t_[0]]['P'],[q['s']])[0];off=ls.project(Point(p0))-q['s'];e=dict(name=nm,s=round(q['s']+off,1),ug=q['ug'],plats=[[round(x[0]+off,1),round(x[1]+off,1),x[2],x[3]] for x in q['plats']])
            if 'halt' in q: e['halt']=[round(x+off,1) for x in q['halt']]
            st.append(e);continue
        fr=lambda s:(np.array(ls.interpolate(s).coords[0]),(lambda a,b:(b-a)/np.hypot(*(b-a)))(np.array(ls.interpolate(max(0,s-3)).coords[0]),np.array(ls.interpolate(s+3).coords[0])));pls=[]
        for GG,l in plats:
            if GG.distance(Point(ps[d][i]))>220 or GG.distance(ls)>40: continue
            for gg in(GG.geoms if GG.geom_type=='MultiPolygon' else [GG]):
                bb=np.array(shapely.segmentize(gg.exterior,8).coords);ss=np.array([ls.project(Point(x)) for x in bb])
                if ss.max()-ss.min()<45: continue
                of=np.array([(lambda q:(x-q[0])@np.array([q[1][1],-q[1][0]]))(fr(s_)) for x,s_ in zip(bb,ss)]);m=(ss>ss.min()+15)&(ss<ss.max()-15);aa,b2=np.percentile(of[m],10),np.percentile(of[m],90)
                if abs((aa+b2)/2)>42 or abs((ss.min()+ss.max())/2-r_)>230: continue
                pls.append([round(float(ss.min()),1),round(float(ss.max()),1),round(float(aa),2),round(float(b2),2)])
        adj=[x for x in pls if min(abs(x[2]),abs(x[3]))<2.9];b=max(adj,key=lambda x:x[1]-x[0]);st.append(dict(name=nm,s=round((b[0]+b[1])/2,1),ug=False,plats=pls))
    RT[k]=dict(P=P,z=z,tn=tn_,br=br_,ls=ls,st=st,T=T,fl=fl,G=G,sp=rle(np.minimum(v,120),350),flr=rle(fl,0),src=(a7,a10))
    for x in st: ii=int(x['s']/10);print('   ',x['name'][:18],x['s'],'z',round(z[ii],1),'ign',DN(*P[ii])[0].round(1),T[ii] and T[ii][0],x.get('halt'),[(round(a_-x['s']),round(b_-x['s']),c_,d_) for a_,b_,c_,d_ in x['plats']])
    print('   flags',rle(np.where(new,fl,-1),0));print('   speeds',RT[k]['sp'])
pickle.dump({k:{a:b for a,b in v.items() if a!='ls'} for k,v in RT.items()},open('exp8.pkl','wb'))
