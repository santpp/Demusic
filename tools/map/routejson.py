import re
exec(open('export.py').read().split("routes={};anchors")[0])
NAMES={'C7':['C-7'],'C10':['C-10'],'L2':['Línea 2']}
RT=pickle.load(open('exp.pkl','rb'))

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
