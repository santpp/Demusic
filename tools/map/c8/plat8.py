from r8 import *
out,E,A,pen=pickle.load(open('r8.pkl','rb'));PL=loadplats()
for d,o in out.items():
    c=np.vstack([E[i]['co'][::k] for i,k in o]);L=LineString(c)
    for (n,_),p in list(zip(ALL,ps[d]))[4:]:
        s0=L.project(Point(p));print(d,n,round(s0),'offset of pos',end=' ')
        f=lambda s:(np.array(L.interpolate(s).coords[0]),(lambda v:v/np.hypot(*v))(np.array(L.interpolate(s+3).coords[0])-np.array(L.interpolate(s-3).coords[0])))
        def off(x): s=L.project(Point(x));a,t=f(s);v=np.array(x)-a;return s-s0,v@np.array([t[1],-t[0]])
        print([round(v,1) for v in off(p)])
        for g in PL:
            if g.distance(Point(p))>250: continue
            q=np.array([off(x) for x in np.array(shapely.segmentize(g.exterior if g.geom_type=='Polygon' else g.convex_hull.exterior,8).coords)]);m=(q[:,0]>q[:,0].min()+15)&(q[:,0]<q[:,0].max()-15)
            if m.sum()>1 and abs(q[m,1]).min()<60: print('   plat',[round(v) for v in(q[:,0].min(),q[:,0].max())],[round(float(v),1) for v in np.percentile(q[m,1],[10,90])])
        for ds in(-250,-100,0,100,200):
            a,t=f(s0+ds);r=np.array([t[1],-t[0]]);X=LineString([a-r*45,a+r*45]);z=[]
            for e in E:
                l=LineString(e['co'])
                if l.intersects(X):
                    I_=l.intersection(X);I_=I_.geoms if hasattr(I_,'geoms') else [I_]
                    z+=[round(float((np.array(u.coords[0])-a)@r),1) for u in I_]
            print('   trk',ds,sorted(set(z)))
