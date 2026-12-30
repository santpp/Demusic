"""Writes C8BF.json and C8BR.json: neighbour tracks and bridges from the finished routes where the line shares them, from the map elsewhere."""
import sys;src=open('export.py').read()
exec(src[:src.index("R=pickle.load")].replace("OUT='/home/user/Demusic/public/data'; os.makedirs(OUT+'/tiles',exist_ok=True)","OUT='/home/user/Demusic/public/data'"))
exec(src[src.index("STEP=10"):src.index("routes={};anchors")])
RT=pickle.load(open('exp8.pkl','rb'));_,E,A,_,_Q=pickle.load(open('b1b.pkl','rb'));J={k:json.load(open(f'{OUT}/{k}.json')) for k in('C8F','C8R','C10F','C10R')}
KP=[(cKDTree(X[:,:2]),X[:,2]) for X in [np.c_[RT[k]['P'],RT[k]['z']] for k in RT]+[np.array(J[k]['xyz']).reshape(-1,3)/100 for k in J]]
AP=np.vstack([v['P'] for v in RT.values()]);AZ=np.concatenate([v['z'] for v in RT.values()]);AT=cKDTree(AP)
nb=[]
for e in E:
    if e['len']<8: continue
    c=smooth(e['co'],12,14);m,_=AT.query(c)
    if m.min()>75: continue
    j=cKDTree(e['co']).query(c)[1];tn=np.array(e['tun'])[j];d,q=AT.query(c,k=3);wq=1/(d+1);z=(AZ[q]*wq).sum(1)/wq.sum(1);best=np.full(len(c),1.5)
    for t,zz in KP: d,q=t.query(c,k=2);u=d.min(1)<6;dz=(zz[q]/(d+.01)).sum(1)/(1/(d+.01)).sum(1);lat=d.min(1);h=u&(lat<5.1)&(lat<best+3.6);f=np.where(h)[0];ok=[i for i in f if abs(z[i]-dz[i])>.0];z[ok]=dz[ok];best[ok]=np.minimum(best[ok],lat[ok])
    nb.append((c,z,tn))
WID=dict(motorway=15,trunk=12,primary=11,secondary=9,tertiary=8,residential=6.5,unclassified=6,living_street=5.5,pedestrian=5,service=4,track=3,footway=2,cycleway=2.4,path=1.6,steps=2);roads=[]
bb=box(*AP.min(0)-200,*AP.max(0)+200)
for fn in('rd/segment.parquet',):
    t=pq.read_table(fn,columns=['geometry','class','road_flags']);g=shapely.from_wkb(np.array(t['geometry'].to_pylist(),dtype=object));cl=t['class'].to_pylist();fl=t['road_flags'].to_pylist()
    g=shapely.transform(g,lambda c:np.c_[(c[:,0]-LON0)*KX,(c[:,1]-LAT0)*KY])
    for a,c,f in zip(g,cl,fl):
        if c in WID and a.intersects(bb): roads.append((a,c,[(x['values'],x.get('between') or [0,1]) for x in f or [] if 'is_bridge' in x['values'] or 'is_tunnel' in x['values']]))
    del t,g
# the metre-gauge line at Cercedilla (closed for works, so not in the map): read from the aerial photo along the track, [metres from the stop, metres to the right]
os.sys.path.insert(0,os.path.abspath('ign'));os.chdir('ign');import lib;os.chdir('..')
C9=[[(-499,64),(-497.5,45),(-491,27),(-480,14.5),(-463,8.2),(-441,6),(-410,7.6),(-380,9.6),(-330,10),(-271,10.2),(-240,11.4),(-215,12.6),(-200,12.9),(-180,11.6),(-150,9.3),(-120,7.7),(-90,7.1),(-47,7.05)],[(-215,12.6),(-190,13.9),(-160,14.1),(-130,13.2),(-100,12.85),(-47,12.8)],[(-240,11.4),(-215,14.6),(-190,17),(-165,18.5),(-130,20.6),(-108,22.6)],[(-205,15.6),(-180,19.6),(-150,23.2),(-108,28.4)]]
_v=RT['C8BF'];_l=LineString(_v['P']);_s0=_l.project(Point(_Q[-1]));C9T=[]
for q in C9:
    q=np.array(q,float);u=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];w9=np.arange(0,u[-1]+.01,4.);from scipy.interpolate import PchipInterpolator as Pc
    a_=Pc(u,q[:,0])(w9);d_=Pc(u,q[:,1])(w9);pp=[]
    for x,y in zip(a_,d_): c0=np.array(_l.interpolate(_s0+x).coords[0]);t0=np.array(_l.interpolate(_s0+x+12).coords[0])-np.array(_l.interpolate(_s0+x-12).coords[0]);t0/=np.hypot(*t0);pp.append(c0+y*np.array([t0[1],-t0[0]]))
    pp=np.array(pp);os.chdir('ign');h9=lib.mdt(pp[:,0],pp[:,1])+.2;os.chdir('..');hr=np.interp((_s0+a_)/STEP,np.arange(len(_v['z'])),_v['z']);k9=np.clip((a_+330)/60,0,1);z9=gf(h9,6,mode='nearest')*(1-k9)+hr*k9
    if q[0,0]<-400: z9=gf(np.interp(w9,[0,72,96,144,192,240,288,336,999],[1171.6,1172,1171.4,1168.5,1165.4,1162.3,1159.2,1156.7,1156.6]),5,mode='nearest');z9=z9*(1-np.clip((a_+200)/40,0,1))+hr*np.clip((a_+200)/40,0,1)
    elif len(z9)>12:
        for _ in range(3): z9=gf(z9,5,mode='nearest')*(1-k9)+hr*k9
    C9T.append((pp,z9,q));print('C-9',len(pp),z9[::12].round(1))
pickle.dump(C9T,open('c9.pkl','wb'))
rtree=STRtree([r[0] for r in roads])
for k,v in RT.items():
    P,z,T=v['P'],v['z'],v['T'];ls=LineString(P);tree=cKDTree(P);n=len(P);new=np.array([t is None for t in T]);runs=[];i=0
    while i<n:
        a=i
        while i<n and (T[i][0] if T[i] else None)==(T[a][0] if T[a] else None): i+=1
        runs.append((T[a][0] if T[a] else None,a,i))
    trk=[];ob=[]
    inside=lambda s,a,b:(s>=a*STEP-(0 if a else 1e9))&(s<b*STEP if b<n else s<1e9)
    for q,a,b in runs:
        if q: # finished: as they are, cut where the line leaves
            off=(T[a][1],T[b-1][1])
            for t in J[q]['tracks']:
                if t['s'][1]<off[0]-40 or t['s'][0]>off[1]+40: continue
                p=np.array(t['p']).reshape(-1,3);s=np.array([ls.project(Point(x[0]/100,x[1]/100)) for x in p]);dl=shapely.distance(shapely.points(p[:,:2]/100),ls);ok=inside(s,a,b)&(dl<75)
                if not ok.any(): continue
                w_=np.where(ok)[0];i0,i1=max(0,w_[0]-1),min(len(p),w_[-1]+2)
                if i1-i0<2: continue
                trk.append(dict(s=[int(tree.query(p[i0:i1,:2]/100)[1].min()*STEP),int(tree.query(p[i0:i1,:2]/100)[1].max()*STEP)],t=t['t'],p=[int(x) for x in p[i0:i1].ravel()]))
            for o in J[q]['over']:
                if off[0]<=o[0]<off[1]: i=np.searchsorted([T[x][1] for x in range(a,b)],o[0]);ob.append([round(float(np.interp(o[0],[T[x][1] for x in range(a,b)],np.arange(a,b)*STEP)),1),o[1],o[2]])
        else:
            for c,zz,tn in nb:
                s=np.array([ls.project(Point(x)) for x in c]) if tree.query(c)[0].min()<90 else None
                if s is None: continue
                dl=shapely.distance(shapely.points(c),ls);ok=(dl<75)&(dl>.7)&inside(s,a,b);i=0;N=len(c)
                while i<N:
                    if not ok[i]: i+=1;continue
                    x=i
                    while i<N and ok[i]: i+=1
                    x=max(0,x-1);y=min(N,i+1)
                    if y-x<2: continue
                    trk.append(dict(s=[int(tree.query(c[x:y])[1].min()*STEP),int(tree.query(c[x:y])[1].max()*STEP)],t=int(tn[x:y].mean()>.5),p=[int(u) for u in np.round(np.c_[c[x:y],zz[x:y]]*100).ravel()]))
            seen=[]
            part=LineString(P[max(0,a-1):b+1])
            for i in rtree.query(part,predicate='intersects'):
                g,c,fl=roads[i];X=g.intersection(ls)
                for p in(X.geoms if hasattr(X,'geoms') else [X]):
                    if p.geom_type!='Point': continue
                    t=g.project(p)/g.length;s=ls.project(p);ii=min(n-2,int(s/STEP))
                    if not inside(s,a,b) or v['tn'][ii] or any(abs(s-y)<.5 for y in seen): continue
                    fs=[f for f,w2 in fl if (w2[0] or 0)-.02<=t<=(1 if w2[1] is None else w2[1])+.02]
                    if any('is_bridge' in f for f in fs):
                        aa=np.array(g.interpolate(max(0,g.project(p)-5)).coords[0]);bb2=np.array(g.interpolate(g.project(p)+5).coords[0]);dv=bb2-aa;tv=P[ii+1]-P[ii];ob.append([round(s,1),round(float(np.degrees(np.arctan2(tv[0]*dv[1]-tv[1]*dv[0],tv@dv)))),WID[c]]);seen.append(s)
    for pp,zz,_ in C9T: m9=tree.query(pp);trk.append(dict(s=[int(m9[1].min()*STEP),int(m9[1].max()*STEP)],t=0,g=1,p=[int(u) for u in np.round(np.c_[pp,zz]*100).ravel()]))
    ob.sort();st=v['st']
    o=dict(id=k,line='C-8b',from_=st[0]['name'],to=st[-1]['name'],step=STEP,xyz=[int(x) for x in np.round(np.c_[P,z]*100).ravel()],ground=[int(x) for x in np.round(v['G'][::5]*10)],flags=v['flr'],speeds=v['sp'],stations=st,tracks=trk,over=ob)
    json.dump(o,open(f'{OUT}/{k}.json','w'),separators=(',',':'),ensure_ascii=False);print(k,runs,'tracks',len(trk),'over',len(ob),[x for x in ob if new[int(x[0]/10)]],os.path.getsize(f'{OUT}/{k}.json')//1000,'KB')
