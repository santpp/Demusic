from b1 import *
out,E,A,pen,Q=pickle.load(open('b1b.pkl','rb'));T=set();W=set(map(tuple,json.load(open(D+'world.json'))['tiles']));json.dump(sorted(W),open('oldtiles.json','w'))
c=np.vstack([E[i]['co'][::k] for i,k in out['F']]);t=np.concatenate([np.array(E[i]['tun'])[::k] for i,k in out['F']]);L=LineString(c);u=np.array([L.project(Point(p)) for p in c]);o=np.argsort(u);q=np.array(Q['F'])
s0=L.project(Point(pos('C8BF',V['C8BF'])))
for s in np.arange(s0,L.length,30):
    p=np.array(L.interpolate(s).coords[0]);deep=all(np.interp(s+e,u[o],t[o].astype(float))>.5 for e in(-700,-350,0,350,700))
    if deep: continue
    w=1000 if np.hypot(*(q-p).T).min()<900 else 600
    for a in(-w,-w/2,0,w/2,w):
        for b in(-w,-w/2,0,w/2,w): T.add((int((p[0]+a)//512),int((p[1]+b)//512)))
N=T-W;P={(a>>2,b>>2) for a,b in N};old={(a>>2,b>>2) for a,b in W};print(len(T),'new',len(N),'packs',len(P),'brand new packs',len(P-old),sorted(P))
json.dump([list(map(int,p)) for p in sorted({(a>>2,b>>2) for a,b in T})],open('packs.json','w'));json.dump(sorted(f'{a}_{b}' for a,b in N),open('newkeys.json','w'))
