import pickle,json,base64,os,sys,time
from routes import *
import numpy as np, shapely, pyarrow.parquet as pq
from shapely.geometry import box,Polygon,MultiPoint
from scipy.ndimage import gaussian_filter1d as gf, minimum_filter1d as mf, map_coordinates, gaussian_filter
from scipy.sparse import diags, eye
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree
OUT='/home/user/Demusic/public/data'; os.makedirs(OUT+'/tiles',exist_ok=True)
R=pickle.load(open('routes.pkl','rb'))
# The open terrain model includes roofs and trees, so it reads high in town. Corrections (m) at stations whose altitude is published by the railway.
BIAS={'Alcalá de Henares':-3.9,'La Garena':-.5,'Torrejón de Ardoz':-.3,'Coslada':-2,'Santa Eugenia':.1,'Vallecas':-2.6,'El Pozo':-3.5,'Atocha-Cercanías':0,'Méndez Álvaro':-1.7,'Pitis':-3,'Las Rozas':-4,'Pozuelo':-2.9,'Villalba de Guadarrama':-1.8,'Torrelodones':-.1,'Las Matas':-5.7}
SXY={k:np.array(v) for k,v in json.load(open('stations_xy.json')).items()};_bp=np.array([SXY[k] for k in BIAS]);_bv=np.array(list(BIAS.values()))
def bias(x,y):
    n=np.zeros(x.shape);w0=np.full(x.shape,1e-3)
    for (a,b),v in zip(_bp,_bv): w=np.exp(-np.hypot(x-a,y-b)/900);n+=w*v;w0+=w
    return n/w0
def dem(fn,sm):
    d=np.load(fn);A=gaussian_filter(d['A'],sm);x0,y0,z=int(d['x0']),int(d['y0']),int(d['z']);n=2**z
    def f(x,y):
        lon=np.asarray(x)/KX+LON0;lat=np.asarray(y)/KY+LAT0
        px=((lon+180)/360*n-x0)*256-.5;py=((1-np.arcsinh(np.tan(np.radians(lat)))/np.pi)/2*n-y0)*256-.5
        h=map_coordinates(A,[py,px],order=1,mode='nearest');return h+bias(np.asarray(x),np.asarray(y))
    return f
D=dem('dem13.npz',1.2);D10=dem('dem10.npz',.7)
STEP=10
def cum(c): return np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]
def smooth(c,step,sig,ext=0):
    keep=np.r_[True,np.hypot(*np.diff(c,axis=0).T)>.01];c=c[keep]
    if ext:
        a=c[0]-c[1];a/=np.hypot(*a);b=c[-1]-c[-2];b/=np.hypot(*b);c=np.r_[[c[0]+a*ext],c,[c[-1]+b*ext]]
    s=cum(c);n=max(2,int(round(s[-1]/2))+1);t=np.linspace(0,s[-1],n)
    q=np.c_[np.interp(t,s,c[:,0]),np.interp(t,s,c[:,1])];k=sig/(s[-1]/(n-1))
    if n>8:
        p=int(4*k)+2;pad=lambda v:np.r_[2*v[0]-v[1:p+1][::-1],v,2*v[-1]-v[-p-1:-1][::-1]] if n>p+1 else None
        if n>p+1: q=np.c_[gf(pad(q[:,0]),k)[p:-p],gf(pad(q[:,1]),k)[p:-p]]
    s2=cum(q);m=max(2,int(np.ceil(s2[-1]/step))+1) if not ext else int(s2[-1]//step)+1
    u=np.linspace(0,s2[-1],m) if not ext else np.arange(m)*step
    return np.c_[np.interp(u,s2,q[:,0]),np.interp(u,s2,q[:,1])]
routes={};anchors={'rail':[], 'metro':[]}
NAMES={'C7':('C-7','Alcalá de Henares','Príncipe Pío'),'C10':('C-10','Villalba','Chamartín'),'L2':('Línea 2','Las Rosas','Cuatro Caminos')}
plats=[(w.loads(x['geometry']),x['level']) for x in I if x['class']=='platform' and not any(k in dict(x['source_tags'] or {}) and dict(x['source_tags'])[k]=='yes' for k in('bus','tram'))]
plats=[(shapely.transform(g if g.geom_type!='LineString' else g,lambda c:xy(c)),l) for g,l in plats if g.geom_type!='Point']
plats=[(g.buffer(1.8,cap_style='flat') if g.geom_type=='LineString' else g,l) for g,l in plats]
for k in('C10F','C10R','C7F','C7R','L2F','L2R'):
    kind='metro' if k[0]=='L' else 'rail';E,A=R[kind];o,q,n=R[k]
    c=[];tn=[];br=[]
    for i,d in o: e=E[i];c+=list(e['co'][::d]);tn+=e['tun'][::d];br+=e['br'][::d]
    c=np.array(c);P=smooth(c,STEP,14 if kind=='rail' else 9,ext=260)
    T=cKDTree(c);j=T.query(P)[1];tn=np.array(tn)[j];br=np.array(br)[j]
    if kind=='metro': tn[:]=True;br[:]=False
    g=D(P[:,0],P[:,1]);gs=gf(g,12)
    depth=np.zeros(len(P))
    if kind=='metro': depth[:]=15
    else:
        dist=np.arange(len(P),dtype=float)
        idx=np.where(~tn)[0];dd=np.min(np.abs(dist[:,None]-idx[None,::3]),axis=1) if len(idx) else dist
        depth=np.where(tn,np.clip(6+dd*.35,8,17),0)
    t=gs-depth;wt=np.where(br,.02,np.where(tn,.15,1.))
    for ap,az in anchors[kind]:
        dd,jj=cKDTree(ap).query(P);m=dd<22;t[m]=az[jj[m]];wt[m]=8
    N=len(P);D2=diags([1,-2,1],[0,1,2],shape=(N-2,N));lam=4000 if kind=='rail' else 400
    lev=np.zeros(N-1) # platforms are close to level
    if kind=='rail':
        for nm,(a,b) in SXY.items():
            dd=np.hypot(P[:,0]-a,P[:,1]-b);i=int(dd.argmin())
            if dd[i]<60: lev[max(0,i-12):i+12]=2500
            if nm=='Asamblea de Madrid-Entrevías' and dd[i]<60: t[i-8:i+9]=617;wt[i-8:i+9]=2
    else:
        for (p,_) in q: i=int(np.hypot(P[:,0]-p[0],P[:,1]-p[1]).argmin());lev[max(0,i-6):i+6]=600
    D1=diags([-1,1],[0,1],shape=(N-1,N))
    z=spsolve((diags(wt)+lam*D2.T@D2+D1.T@diags(lev)@D1).tocsc(),wt*t)
    G=(.024 if kind=='rail' else .045)*STEP;win=[]
    if kind=='rail':
        for nm,(a,b) in SXY.items():
            dd=np.hypot(P[:,0]-a,P[:,1]-b);i=int(dd.argmin())
            if dd[i]<60: win.append((max(0,i-13),min(N,i+14)))
    else: win=[(max(0,i-6),min(N,i+7)) for i in (int(np.hypot(P[:,0]-p[0],P[:,1]-p[1]).argmin()) for (p,_) in q)]
    for it in range(60): # keep every platform near level and every ramp within the limit at the same time
        z=gf(z,2.2,mode='nearest')
        for a,b in win: z[a:b]=z[a:b]*.25+.75*z[a:b].mean()
        up=z.copy();lo=z.copy()
        for i in range(1,N): up[i]=min(up[i],up[i-1]+G);lo[i]=max(lo[i],lo[i-1]-G)
        for i in range(N-2,-1,-1): up[i]=min(up[i],up[i+1]+G);lo[i]=max(lo[i],lo[i+1]-G)
        z=(up+lo)/2
    z=gf(z,2.5,mode='nearest')
    gr=np.diff(z)/STEP
    anchors[kind].append((P,z))
    # speed
    dx=np.gradient(gf(P[:,0],3));dy=np.gradient(gf(P[:,1],3));dd_=np.gradient(dx)*dy-np.gradient(dy)*dx
    kap=np.abs(dd_)/(dx*dx+dy*dy)**1.5/STEP*STEP;kap=np.abs(dd_)/(dx*dx+dy*dy)**1.5
    Rr=1/np.maximum(kap,1e-5);v=np.minimum(4.5*np.sqrt(Rr),140 if kind=='rail' else 70)
    ls=LineString(P);st=[]
    for nm,(p,_) in zip(n,q):
        s=ls.project(Point(p));fr=lambda s:(np.array(ls.interpolate(s).coords[0]),(lambda a,b:(b-a)/np.hypot(*(b-a)))(np.array(ls.interpolate(max(0,s-3)).coords[0]),np.array(ls.interpolate(s+3).coords[0])))
        pls=[]
        for G,l in plats:
            if G.distance(Point(p))>220 or G.distance(ls)>40: continue
            for gg in (G.geoms if G.geom_type=='MultiPolygon' else [G]):
                b=np.array(shapely.segmentize(gg.exterior,8).coords)
                ss=np.array([ls.project(Point(x)) for x in b]);
                if ss.max()-ss.min()<45: continue
                off=[]
                for x,s_ in zip(b,ss):
                    c0,t0=fr(s_);v0=x-c0;off.append(v0@np.array([t0[1],-t0[0]]))
                off=np.array(off);
                bins=[]
                mid=(ss>ss.min()+15)&(ss<ss.max()-15)
                if mid.sum()<2: mid[:]=True
                a,bb=np.percentile(off[mid],10),np.percentile(off[mid],90)
                if abs((a+bb)/2)>32 or abs((ss.min()+ss.max())/2-s)>230 or (a<0.6 and bb>-.6 and min(abs(a),abs(bb))>.0 and a*bb<0): continue
                pls.append([round(ss.min(),1),round(ss.max(),1),round(float(a),2),round(float(bb),2)])
        adj=[x for x in pls if min(abs(x[2]),abs(x[3]))<2.9]
        near=sorted([x for x in pls if x[0]-15<s<x[1]+15],key=lambda x:min(abs(x[2]),abs(x[3])))
        if not adj and near and min(abs(near[0][2]),abs(near[0][3]))<9:
            x=near[0]
            if abs(x[2])<abs(x[3]): x[2]=1.7
            else: x[3]=-1.7
            adj=[x]
        if not adj:
            half={'metro':30}.get(kind,105); x=[round(s-half,1),round(s+half,1),1.7,5.7 if kind=='rail' else 5.2]
            pls=[y for y in pls if y[2]>7 or y[3]<0]+[x]; adj=[x]
            if kind=='metro': pls.append([x[0],x[1],-8.3,-4.8])
            print('   synthetic',nm)
        if adj:
            b=max(adj,key=lambda x:x[1]-x[0]); s=(b[0]+b[1])/2
        else: print('   no adjacent platform',nm)
        st.append(dict(name=nm,s=round(s,1),ug=bool(tn[min(len(tn)-1,int(s/STEP))]),plats=pls))
    a=max(0,int((st[0]['s']-420)/STEP));b=min(len(P),int((st[-1]['s']+420)/STEP))
    P,z,tn,br,g,v=P[a:b],z[a:b],tn[a:b],br[a:b],g[a:b],v[a:b];anchors[kind][-1]=(P,z)
    for x in st:
        x['s']=round(x['s']-a*STEP,1)
        for y in x['plats']: y[0]=round(y[0]-a*STEP,1);y[1]=round(y[1]-a*STEP,1)
    ls=LineString(P)
    if kind=='rail':
        sd={x['name']:x['s'] for x in st};xs=np.arange(len(P))*STEP
        def cap(a,b,vv):
            if a in sd and b in sd: lo,hi=sorted((sd[a],sd[b]));m=(xs>lo-300)&(xs<hi+300);v[m]=np.minimum(v[m],vv)
        cap('Atocha-Cercanías','Madrid-Chamartín-Clara Campoamor',90);cap('Madrid-Príncipe Pío','Atocha-Cercanías',80)
        for nm in('Atocha-Cercanías','Madrid-Chamartín-Clara Campoamor','Madrid-Príncipe Pío'):
            if nm in sd: m=abs(xs-sd[nm])<350;v[m]=np.minimum(v[m],60)
    v=mf(v,9);v=np.maximum(np.floor(v/10)*10,30)
    seg=[];
    for i in range(len(v)):
        if not seg or seg[-1][1]!=v[i]: seg.append([i*STEP,int(v[i])])
    ch=True
    while ch:
        ch=False
        for i in range(1,len(seg)-1):
            L=seg[i+1][0]-seg[i][0]
            if L<350:
                a,b,c_=seg[i-1][1],seg[i][1],seg[i+1][1]
                if b>a or b>c_: # raise shorter than min: use lower neighbour that preserves safety
                    if b>a and (b<=c_ or a>=c_ or b>c_):
                        if b>c_ and a<c_ : seg[i][1]=a
                        else: seg[i][1]=min(b,a)
                    else: seg[i][1]=min(b,c_)
                    if seg[i][1]==a: seg.pop(i)
                    elif i+1<len(seg) and seg[i][1]==seg[i+1][1]: seg.pop(i+1)
                    ch=True;break
    routes[k]=dict(P=P,z=z,tn=tn,br=br,ls=ls,st=st,seg=seg,kind=kind,g=g,n=n)
    print(k,round(len(P)*STEP/1000,1),'z',round(z.min()),round(z.max()),'grade‰',round(abs(gr).max()*1000,1),'cut/fill',np.round(np.percentile((z-g)[~tn],[1,50,99]),1) if (~tn).any() else '','segs',len(seg),[x[1] for x in seg][:30],flush=True)
    for x in st: print('   ',x['name'][:18],x['s'],x['ug'],[(round(a),round(b),c_,d_) for a,b,c_,d_ in x['plats']])
pickle.dump({k:{a:b for a,b in v.items() if a!='ls'} for k,v in routes.items()},open('exp.pkl','wb'))
