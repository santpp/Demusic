from b1 import *
_,E,A,pen=pickle.load(open('b1.pkl','rb'))
c=np.vstack([E[i]['co'][::k] for i,k in _['F']]);L=LineString(c)
Q0=[tuple(L.interpolate(L.project(Point(p))).coords[0]) for p in P0]
F=[(pos('C8BF',V['C8BF']-900),2.5),(pos('C8BF',V['C8BF']),3)]+[(p,1.2) for p in Q0]
R=[(p,1.2) for p in Q0[::-1]]+[(pos('C8BR',V['C8BR']),3),(pos('C8BR',V['C8BR']+900),2.5)]
f=extend(E,A,path(E,A,pen,F));r=extend(E,A,path(E,A,pen,R));out={'F':f,'R':r}
pickle.dump((out,E,A,pen,{'F':Q0,'R':Q0}),open('b1b.pkl','wb'))
for d,o in out.items():
    c=np.vstack([E[i]['co'][::k] for i,k in o]);ln=LineString(c);X=np.array(J['C8B'+d]['xyz']).reshape(-1,3)/100;P=LineString(X[:,:2]);s=np.arange(0,ln.length,10);m=np.array([P.distance(ln.interpolate(x)) for x in s])<.8
    print(d,round(ln.length),'shared',s[m].min(),s[m].max(),[(int(a)) for a in s[:-1][np.diff(m.astype(int))!=0]],[round(ln.project(Point(x))) for x in Q0],'cerc',round(ln.project(Point(pos('C8B'+d,V['C8B'+d])))))
    z=0
    for i,k in o:
        e=E[i]
        for nm in('tun','br'):
            if any(e[nm]): u=np.r_[0,np.cumsum(np.hypot(*np.diff(e['co'][::k],axis=0).T))];w_=np.where(np.array(e[nm])[::k])[0];g=np.split(w_,np.where(np.diff(w_)>1)[0]+1);print('  ',nm,[(round(z+u[a[0]]),round(z+u[a[-1]])) for a in g])
        z+=e['len']
