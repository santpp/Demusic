import re
exec(open('export.py').read().split("routes={};anchors")[0])
NAMES={'C7':['C-7'],'C10':['C-10'],'L2':['Línea 2']}
RT=pickle.load(open('exp.pkl','rb'))
for f in os.listdir(OUT+'/tiles'): os.remove(OUT+'/tiles/'+f)
T0=time.time();log=lambda *a:print(round(time.time()-T0),*a,flush=True)
def b64(a): return base64.b64encode(a.tobytes()).decode()
rail=R['rail'][0];metro=R['metro'][0]
main={k:cKDTree(v['P']) for k,v in RT.items()}
RP=np.vstack([v['P'] for k,v in RT.items() if v['kind']=='rail']);RZ=np.concatenate([v['z'] for k,v in RT.items() if v['kind']=='rail']);RN=np.concatenate([v['tn'] for k,v in RT.items() if v['kind']=='rail'])
RT_=cKDTree(RP);RS=cKDTree(RP[~RN]);RSz=RZ[~RN];RU=cKDTree(RP[RN]);RUz=RZ[RN]
# neighbour tracks
nb=[]
SAll=[]
for s in S:
    if s['class'] in('standard_gauge','broad_gauge'): SAll.append(s)
for e in rail+[]:
    if e['len']<8: continue
    c=smooth(e['co'],12,14);m=RT_.query(c)[0]
    if m.min()>75: continue
    src=cKDTree(e['co']);j=src.query(c)[1];tn=np.array(e['tun'])[j];br=np.array(e['br'])[j]
    z=np.empty(len(c))
    for tt,(tr,zz) in {False:(RS,RSz),True:(RU,RUz)}.items():
        k=tn==tt
        if k.any(): d,q=tr.query(c[k],k=3);wq=1/(d+1);z[k]=(zz[q]*wq).sum(1)/wq.sum(1);m[k]=d[:,0]
    nb.append((c,z,tn,br,m))
nbm=[]
for e in metro:
    if e['len']<8: continue
    c=smooth(e['co'],10,9);d,_=main['L2F'].query(c);
    if d.min()<14 and 'Línea 2' in (e['name'] or '') or d.min()<9: 
        z=RT['L2F']['z'][main['L2F'].query(c)[1]];nbm.append((c,z,np.ones(len(c),bool),np.zeros(len(c),bool),d))
log('nb',len(nb),len(nbm))
# over bridges
rs=pq.read_table('rd/segment.parquet').to_pylist()
WID=dict(motorway=15,trunk=12,primary=11,secondary=9,tertiary=8,residential=6.5,unclassified=6,living_street=5.5,pedestrian=5,service=4,track=3,footway=2,cycleway=2.4,path=1.6,steps=2)
CLS=list(WID)
roads=[]
for s in rs:
    if s['class'] not in WID: continue
    g=LineString(xy(w.loads(s['geometry']).coords))
    roads.append((g,s['class'],[(f['values'],f.get('between') or [0,1]) for f in s['road_flags'] or [] if 'is_bridge' in f['values'] or 'is_tunnel' in f['values']]))
log('roads',len(roads));rtree=STRtree([r[0] for r in roads])
for k,v in RT.items():
    P,z=v['P'],v['z'];ls=LineString(P);tree=main[k]
    trk=[]
    for c,zz,tn,br,m in (nb if v['kind']=='rail' else nbm):
        d,j=tree.query(c);
        # precise lateral distance
        dl=shapely.distance(shapely.points(c),ls)
        ok=(dl<65)&(dl>.7)
        i=0;n=len(c)
        while i<n:
            if not ok[i]: i+=1;continue
            a=i
            while i<n and ok[i]: i+=1
            a=max(0,a-1);b=min(n,i+1)
            if b-a<2: continue
            q=np.c_[c[a:b],zz[a:b]]
            trk.append(dict(s=[int(j[a:b].min()*STEP),int(j[a:b].max()*STEP)],t=int(tn[a:b].mean()>.5),p=[int(x) for x in np.round(q*100).ravel()]))
    ob=[]
    if v['kind']=='rail':
        for i in rtree.query(ls,predicate='intersects'):
            g,c,fl=roads[i];X=g.intersection(ls)
            for p in (X.geoms if hasattr(X,'geoms') else [X]):
                if p.geom_type!='Point': continue
                t=g.project(p)/g.length;s=ls.project(p);ii=min(len(P)-2,int(s/STEP))
                fs=[f for f,b in fl if (b[0] or 0)-.02<=t<=(1 if b[1] is None else b[1])+.02]
                if v['tn'][ii]: continue
                if any('is_bridge' in f for f in fs):
                    a=np.array(g.interpolate(max(0,g.project(p)-5)).coords[0]);b=np.array(g.interpolate(g.project(p)+5).coords[0]);dv=b-a;tv=P[ii+1]-P[ii]
                    an=np.degrees(np.arctan2(tv[0]*dv[1]-tv[1]*dv[0],tv@dv));ob.append([round(s,1),round(float(an)),WID[c]])
        ob.sort()
    fl=(v['tn']*1+v['br']*2).astype(int)
    rle=[];
    for i,f in enumerate(fl):
        if not rle or rle[-1][1]!=f: rle.append([i*STEP,int(f)])
    o=dict(id=k,line=NAMES[k[:-1]][0],from_=v['n'][0],to=v['n'][-1],step=STEP,xyz=[int(x) for x in np.round(np.c_[P,z]*100).ravel()],ground=[int(x) for x in np.round(v['g'][::5]*10)],flags=rle,speeds=v['seg'],stations=v['st'],tracks=trk,over=ob)
    json.dump(o,open(f'{OUT}/{k}.json','w'),separators=(',',':'),ensure_ascii=False)
    log(k,'tracks',len(trk),'over',len(ob),os.path.getsize(f'{OUT}/{k}.json')//1000,'KB')
# tiles
TS=512;NV=65
sP=RP[~RN];keys=set()
for p in sP[::3]:
    for dx in(-430,0,430):
        for dy in(-430,0,430): keys.add((int((p[0]+dx)//TS),int((p[1]+dy)//TS)))
log('tiles',len(keys))
CT=np.vstack([c[~tn] for c,z,tn,br,m in nb if (~tn).any()]+[sP]);CZ=np.concatenate([z[~tn] for c,z,tn,br,m in nb if (~tn).any()]+[RSz]);CB=np.concatenate([br[~tn] for c,z,tn,br,m in nb if (~tn).any()]+[np.concatenate([v['br'] for v in RT.values() if v['kind']=='rail'])[~RN]])
ctree=cKDTree(CT)
def load(fn,cols,geomt):
    t=pq.read_table(fn);g=shapely.from_wkb(np.array(t['geometry'].to_pylist(),dtype=object));g=shapely.transform(g,lambda c:np.c_[(c[:,0]-LON0)*KX,(c[:,1]-LAT0)*KY]);d=t.to_pydict();return g,d
bg,bd=load('building.parquet',0,0);bt=STRtree(bg);log('b')
LU={'forest':0,'wood':0,'grass':1,'park':2,'garden':2,'residential':3,'industrial':4,'commercial':4,'retail':4,'railway':5,'farmland':6,'meadow':1,'orchard':7,'pitch':8,'cemetery':1,'scrub':9,'shrub':9,'shrubbery':9,'grassland':1,'heath':9,'water':10,'recreation_ground':2,'golf_course':1,'quarry':11,'construction':11,'brownfield':11,'parking':12,'playground':2,'village_green':1,'vineyard':7,'crop':6,'barren':11,'greenfield':1,'river':10,'reservoir':10,'lake':10,'pond':10,'basin':10,'stream':10,'canal':10,'bare_rock':13,'rock':13,'sand':11,'swimming_pool':14}
ar=[];
for fn in('land_cover','land','land_use','water'):
    g,d=load(fn+'.parquet',0,0);c=d.get('class',d['subtype'])
    for i in range(len(g)):
        code=LU.get(c[i],LU.get(d['subtype'][i]))
        if code is None: continue
        if g[i].geom_type in('Polygon','MultiPolygon'): ar.append((g[i],code))
        elif fn=='water' and 'Line' in g[i].geom_type and c[i] in('river','canal','stream'): ar.append((g[i].buffer(4 if c[i]!='stream' else 1),10))
    if fn=='land': TP=np.array([[p.x,p.y] for p,cl in zip(g,c) if cl=='tree' and p.geom_type=='Point']);TR=[x for x,cl in zip(g,c) if cl=='tree_row' and 'Line' in x.geom_type]
log('areas',len(ar),'trees',len(TP),len(TR))
at=STRtree([a[0] for a in ar]);tt=cKDTree(TP)
extra=[]
for l in TR:
    if l.geom_type=='LineString': extra+= [l.interpolate(q).coords[0] for q in np.arange(3,l.length,8)]
TP=np.vstack([TP,np.array(extra)[:,:2]]);TP=TP[np.argsort(TP[:,0])]
near=STRtree(shapely.points(TP)) 
RL=shapely.union_all([LineString(P) for P in np.split(sP,np.where(np.hypot(*np.diff(sP,axis=0).T)>30)[0]+1) if len(P)>1])
RLS=shapely.simplify(RL,1);shapely.prepare(RLS)
tot=0;nbld=0;index=[]
def pint(c,ox,oy,q=10): 
    c=np.round((np.asarray(c)[:,:2]-[ox,oy])*q).astype(int);k=np.r_[True,(np.diff(c,axis=0)!=0).any(1)];return c[k].ravel().tolist()
for tx,ty in sorted(keys):
    ox,oy=tx*TS,ty*TS;bx=box(ox,oy,ox+TS,oy+TS);gx,gy=np.meshgrid(ox+np.arange(NV)*8,oy+np.arange(NV)*8)
    X=np.c_[gx.ravel(),gy.ravel()];h=D(X[:,0],X[:,1])
    d,j=ctree.query(X,k=6)
    lo=np.full(len(X),-1e9);hi=np.full(len(X),1e9)
    d1=np.maximum(d-7,0);zt=CZ[j];b=CB[j]
    cap=(zt-1.0-b*5.0)+d1*.6;hi=cap.min(1)
    low=np.where(b,-1e9,zt-1.0-d1*.6);lo=np.where((d[:,:1]<90).repeat(6,1),low,-1e9).max(1)
    hi=np.where(d[:,0]<90,hi,1e9);h=np.clip(h,np.minimum(lo,hi),hi)
    H=np.round((h-500)*20).clip(0,65535).astype('<u2')
    B=[]
    for i in bt.query(bx,predicate='intersects'):
        c=bg[i].centroid
        if not(ox<=c.x<ox+TS and oy<=c.y<oy+TS) or bd['is_underground'][i]: continue
        dd=bg[i].distance(RLS)
        hh=bd['height'][i] or (bd['num_floors'][i] or 0)*3.1
        if dd<2.6 or bg[i].area<14: continue
        if dd>330 and not(hh and hh>25): continue
        kl=bd['class'][i] or '';ind=kl in('industrial','warehouse','hangar','retail','supermarket')
        if not hh: hh=8 if ind else (3 if bg[i].area<40 else 7 if bg[i].area<220 else 14)
        for g in(bg[i].geoms if bg[i].geom_type=='MultiPolygon' else [bg[i]]):
            g=g.simplify(.6)
            if g.is_empty or g.geom_type!='Polygon': continue
            r=shapely.geometry.polygon.orient(g).exterior.coords[:-1]
            B.append([round(hh*10),1 if ind else 2 if kl in('house','detached','semidetached_house','terrace','bungalow') else 0]+pint(r,ox,oy))
    nbld+=len(B)
    rr=[]
    for i in rtree.query(bx,predicate='intersects'):
        g,c,fl=roads[i]
        if c in('footway','steps','path') and g.distance(RLS)>200: continue
        parts=[g]
        for f,bb in fl:
            z0,z1=(bb[0] or 0),(1 if bb[1] is None else bb[1]);cut=shapely.ops.substring(g,z0,z1,normalized=True)
            if cut.length>0: parts=[x for p in parts for x in (lambda y:list(y.geoms) if hasattr(y,'geoms') else [y])(p.difference(cut.buffer(.05)))]
        for p in parts:
            x=p.intersection(bx.buffer(8))
            for l in(x.geoms if hasattr(x,'geoms') else [x]):
                if l.geom_type=='LineString' and l.length>1: rr.append([CLS.index(c)]+pint(l.simplify(.5).coords,ox,oy))
    A=[]
    for i in at.query(bx,predicate='intersects'):
        x=ar[i][0].intersection(bx.buffer(2))
        for g in(x.geoms if hasattr(x,'geoms') else [x]):
            if g.geom_type=='Polygon' and g.area>20:
                g=g.simplify(1)
                if g.geom_type=='Polygon' and not g.is_empty: A.append((g.area,[ar[i][1]]+pint(g.exterior.coords,ox,oy)))
    A=[a for _,a in sorted(A,key=lambda a:-a[0])]
    ti=near.query(bx);tp=TP[ti]
    if len(tp): dq=RS.query(tp)[0];tp=tp[(dq>5.5)&(dq<420)]
    o=dict(h=b64(H),b=B,r=rr,a=A,t=pint(tp,ox,oy) if len(tp) else [])
    fn=f'{OUT}/tiles/{tx}_{ty}.json';json.dump(o,open(fn,'w'),separators=(',',':'));tot+=os.path.getsize(fn);index.append([tx,ty])
log('tiles MB',tot/1e6,'buildings',nbld)
# far terrain and skyline
nx,ny,st_=160,140,400;x0,y0=-42000,-22000
gx,gy=np.meshgrid(x0+np.arange(nx)*st_,y0+np.arange(ny)*st_);F=D10(gx.ravel(),gy.ravel())
sk=[]
for i in range(len(bg)):
    hh=bd['height'][i] or (bd['num_floors'][i] or 0)*3.1
    if hh and hh>62 and bg[i].geom_type=='Polygon' and bg[i].distance(RLS)<3500: 
        c=bg[i].centroid;sk.append([round(hh),round(float(D([c.x],[c.y])[0]),1)]+pint(bg[i].simplify(1.5).exterior.coords[:-1],0,0,1))
json.dump(dict(tiles=index,ts=TS,far=dict(x0=x0,y0=y0,nx=nx,ny=ny,step=st_,h=b64(np.round(F).astype('<u2'))),sky=sk),open(OUT+'/world.json','w'),separators=(',',':'))
log('sky',len(sk),os.path.getsize(OUT+'/world.json')//1000)
