from routes import *
import json,sys
G=json.load(open('/tmp/claude-0/s/344816210661/scratchpad/fotos/c8ext/datos/gtfs_paradas.json'));D='/home/user/Demusic/public/data/'
J={k:json.load(open(D+k+'.json')) for k in('C8F','C8R')}
def pos(k,s):
    X=J[k]['xyz'];i=int(s/10);t=s/10-i;return ((X[i*3]*(1-t)+X[i*3+3]*t)/100,(X[i*3+1]*(1-t)+X[i*3+4]*t)/100)
NM=[('Los Negrales','12001'),('Alpedrete','12002'),('Collado Mediano','12004'),('Los Molinos-Guadarrama','12005'),('Cercedilla','12006')]
V={k:next(s['s'] for s in J[k]['stations'] if 'Villalba' in s['name']) for k in J}
P0=[tuple(xy([(float(G[c]['stop_lon']),float(G[c]['stop_lat']))])[0]) for _,c in NM]
if __name__=='__main__':
    E,A=build('rail');pen=prefs(E);PL=loadplats();print(len(E),'edges',len(PL),'platforms');out={}
    for x in I:
        if x['class'] in('railway_station','railway_halt'): print(x['class'],(x['names'] or {}).get('primary'),[round(v) for v in xy([w.loads(x['geometry']).centroid.coords[0]])[0]])
    F=[(pos('C8F',V['C8F']-900),2.5),(pos('C8F',V['C8F']),90)]+[(p,90) for p in P0]
    R=[(p,90) for p in P0[::-1]]+[(pos('C8R',V['C8R']),90),(pos('C8R',V['C8R']+900),2.5)]
    for d,q in(('F',F),('R',R)):
        o=path(E,A,pen,q,None,None)
        if o: o=extend(E,A,o);print(d,'km',round(sum(E[i]['len'] for i,_ in o)/1000,2));out[d]=o
    pickle.dump((out,E,A,pen),open('b1.pkl','wb'))
    for d,o in out.items():
        c=np.vstack([E[i]['co'][::k] for i,k in o]);L=LineString(c)
        for n,p in [('Villalba',pos('C8'+d,V['C8'+d]))]+[(a[0],b) for a,b in zip(NM,P0)]:
            s0=L.project(Point(p));f=lambda s:(np.array(L.interpolate(s).coords[0]),(lambda v:v/np.hypot(*v))(np.array(L.interpolate(s+3).coords[0])-np.array(L.interpolate(s-3).coords[0])))
            def off(x): s=L.project(Point(x));a,t=f(s);v=np.array(x)-a;return s-s0,v@np.array([t[1],-t[0]])
            print(d,n,round(s0),[round(float(v),1) for v in off(p)])
            for g in PL:
                if g.distance(Point(p))>250: continue
                q=np.array([off(x) for x in np.array(shapely.segmentize(g.exterior if g.geom_type=='Polygon' else g.convex_hull.exterior,8).coords)]);m=(q[:,0]>q[:,0].min()+15)&(q[:,0]<q[:,0].max()-15)
                if m.sum()>1 and abs(q[m,1]).min()<60: print('   plat',[round(v) for v in(q[:,0].min(),q[:,0].max())],[round(float(v),1) for v in np.percentile(q[m,1],[10,90])])
            for ds in(-250,-100,0,100,200):
                a,t=f(s0+ds);r=np.array([t[1],-t[0]]);X=LineString([a-r*45,a+r*45]);z=[]
                for e in E:
                    l=LineString(e['co'])
                    if l.intersects(X): I_=l.intersection(X);I_=I_.geoms if hasattr(I_,'geoms') else [I_];z+=[round(float((np.array(u.coords[0])-a)@r),1) for u in I_]
                print('   trk',ds,sorted(set(z)))
