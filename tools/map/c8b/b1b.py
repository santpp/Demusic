from b1 import *
out,E,A,pen=pickle.load(open('b1.pkl','rb'))
c=np.vstack([E[i]['co'][::k] for i,k in out['F']]);L=LineString(c)
def off(p,d,ds=0):
    s=L.project(Point(p))+ds;a=np.array(L.interpolate(s).coords[0]);v=np.array(L.interpolate(s+3).coords[0])-np.array(L.interpolate(s-3).coords[0]);v/=np.hypot(*v);return tuple(a+d*np.array([v[1],-v[0]]))
Q=[off(P0[0],0),off(P0[1],0),off(P0[2],0),off(P0[3],-10.2),off(P0[4],0)]
F=[(pos('C8F',V['C8F']-900),2.5),(pos('C8F',V['C8F']),2.5)]+[(p,1.2) for p in Q]
o=path(E,A,pen*0,F);f=extend(E,A,o);S1={i for i,_ in f}
yv=pos('C8F',V['C8F'])[1]
ex=np.array([0 if i in S1 or E[i]['co'][:,1].min()<yv+250 else 5*E[i]['len'] for i in range(len(E))])
R=[(p,1.2) for p in Q[::-1]]+[(pos('C8R',V['C8R']),2.5),(pos('C8R',V['C8R']+900),2.5)]
r=extend(E,A,path(E,A,pen*0,R,None,ex));out={'F':f,'R':r}
pickle.dump((out,E,A,pen,Q),open('b1b.pkl','wb'))
import shapely
for d,o in out.items():
    c=np.vstack([E[i]['co'][::k] for i,k in o]);ln=LineString(c);X=np.array(J['C8'+d]['xyz']).reshape(-1,3)/100;P=LineString(X[:,:2]);s=np.arange(0,ln.length,10);m=np.array([P.distance(ln.interpolate(x)) for x in s])<.8
    print(d,round(ln.length),'shared',s[m].min(),s[m].max(),[(int(a)) for a in s[:-1][np.diff(m.astype(int))!=0]],[round(ln.project(Point(q))) for q in Q],[round(ln.distance(Point(q)),1) for q in Q],'villalba',round(ln.project(Point(pos('C8'+d,V['C8'+d])))))
    q=0
    for i,k in o:
        e=E[i]
        for nm in('tun','br'):
            if any(e[nm]): print('  ',nm,round(q),round(q+e['len']),e['name'],sum(e[nm]),len(e[nm]))
        q+=e['len']
