from b1 import *
out,E,A,pen,Q=pickle.load(open('b1b.pkl','rb'));T=set();W=set(map(tuple,json.load(open(D+'world.json'))['tiles']));json.dump(sorted(W),open('oldtiles.json','w'))
c=np.vstack([E[i]['co'][::k] for i,k in out['F']]);L=LineString(c)
for s in np.arange(12600,L.length,30):
    p=np.array(L.interpolate(s).coords[0])
    for a in(-1000,-500,0,500,1000):
        for b in(-1000,-500,0,500,1000): T.add((int((p[0]+a)//512),int((p[1]+b)//512)))
N=T-W;P={(a>>2,b>>2) for a,b in N};old={(a>>2,b>>2) for a,b in W};print(len(T),'new',len(N),'packs',len(P),'brand new packs',len(P-old),sorted(P))
json.dump([list(map(int,p)) for p in sorted({(a>>2,b>>2) for a,b in T})],open('packs.json','w'))
