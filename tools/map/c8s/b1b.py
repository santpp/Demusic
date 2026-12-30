from b1 import *
_,E,A,pen=pickle.load(open('b1.pkl','rb'))
c=np.vstack([E[i]['co'][::k] for i,k in _['F']]);L=LineString(c)
def fr(s): a=np.array(L.interpolate(s).coords[0]);v=np.array(L.interpolate(s+4).coords[0])-np.array(L.interpolate(s-4).coords[0]);v/=np.hypot(*v);return a,np.array([v[1],-v[0]])
def off(p,d,ds=0): a,r=fr(L.project(Point(p))+ds);return tuple(a+d*r)
QF=[off(P0[0],-6.7),off(P0[1],0),off(P0[2],0)];QR=[off(P0[0],-10.9),off(P0[1],-4.4),off(P0[2],-9.1)]
# siding at Santa Maria: the map has it 2.8 m from track 1; on the photograph it is 5.1 m away and begins by the goods shed
s0=L.project(Point(P0[2]))
for e in E:
    if LineString(e['co']).distance(Point(P0[2]))>200 or e['len']<200: continue
    q=np.array([(lambda s:(s-s0,(p-fr(s)[0])@fr(s)[1]))(L.project(Point(p))) for p in e['co']]);d=q[:,1]
    if not(.5<d.max()<4 and d.min()>-.5): continue
    k=np.arange(26 if q[:,0].min()<0 else 91,min(q[:,0].max(),424)+.1,8.);w=5.1*(1-(lambda u:u*u*(3-2*u))(np.clip((k-330)/94,0,1)));co=np.array([fr(s0+x)[0]+y*fr(s0+x)[1] for x,y in zip(k,w)])
    e.update(co=co,len=float(np.hypot(*np.diff(co,axis=0).T).sum()),tun=[False]*len(co),br=[False]*len(co),lev=[0]*len(co));print('siding moved',k[0],k[-1])
F=[(pos('C8F',V['C8F']-900),2.5),(pos('C8F',V['C8F']),3)]+[(p,1.2) for p in QF]
R=[(p,1.2) for p in QR[::-1]]+[(pos('C8R',V['C8R']),3),(pos('C8R',V['C8R']+900),2.5)]
f=extend(E,A,path(E,A,pen,F));r=extend(E,A,path(E,A,pen,R));out={'F':f,'R':r}
pickle.dump((out,E,A,pen,{'F':QF,'R':QR}),open('b1b.pkl','wb'))
for d,o in out.items():
    c=np.vstack([E[i]['co'][::k] for i,k in o]);ln=LineString(c);X=np.array(J['C8'+d]['xyz']).reshape(-1,3)/100;P=LineString(X[:,:2]);s=np.arange(0,ln.length,10);m=np.array([P.distance(ln.interpolate(x)) for x in s])<.8
    q={'F':QF,'R':QR}[d];print(d,round(ln.length),'shared',s[m].min(),s[m].max(),[(int(a)) for a in s[:-1][np.diff(m.astype(int))!=0]],[round(ln.project(Point(x))) for x in q],[round(ln.distance(Point(x)),2) for x in q])
    # small kinks where it changes track
    t=np.unwrap(np.arctan2(*np.diff(c,axis=0).T[::-1]));z=0
    for i,k in o:
        e=E[i]
        for nm in('tun','br'):
            if any(e[nm]): u=np.r_[0,np.cumsum(np.hypot(*np.diff(e['co'][::k],axis=0).T))];w_=np.where(np.array(e[nm])[::k])[0];g=np.split(w_,np.where(np.diff(w_)>1)[0]+1);print('  ',nm,[(round(z+u[a[0]]),round(z+u[a[-1]])) for a in g])
        z+=e['len']
