from routes import *
import json,sys
ALL=[('Madrid-Chamartín-Clara Campoamor',0),('Ramón y Cajal',0),('Mirasierra - Paco de Lucía',0),('Pitis',0),('Pinar de Las Rozas',0),('Las Matas',0),('Torrelodones',0),('Galapagar - La Navata',0),('Villalba de Guadarrama',0),('San Yago',(-4.0310749,40.6178953)),('Las Zorreras-Navalquejigo',(-4.0463626,40.6093116)),('El Escorial',(-4.1324053,40.5853675))]
import collections
0 and print(collections.Counter((s['class'],(s['names'] or {}).get('primary')) for s in S).most_common(40))
for x in I:
    n=(x['names'] or {}).get('primary') or ''
    if x['class'] in('railway_station','railway_halt') and any(k in n for k in('Yago','Zorr','Escorial','Villalba','Pinar','Matas')): print(n,x['class'],w.loads(x['geometry']).centroid.coords[0], [round(v) for v in xy([w.loads(x['geometry']).centroid.coords[0]])[0]])
D='/home/user/Demusic/public/data/'
J={k:json.load(open(D+k+'.json')) for k in('C7F','C7R','C10F','C10R')}
def pos(k,n):
    j=J[k];s=next(q['s'] for q in j['stations'] if q['name']==n);i=int(s/10);t=s/10-i;X=j['xyz'];return ((X[i*3]*(1-t)+X[i*3+3]*t)/100,(X[i*3+1]*(1-t)+X[i*3+4]*t)/100)
ps={}
for d in 'FR':
    ps[d]=[]
    for i,(n,c) in enumerate(ALL):
        a=('C7'+d) if i<4 else 'C10'+('R' if d=='F' else 'F')
        ps[d].append(pos(a,n) if i<9 else tuple(xy([c])[0]))
_e=xy([(-4.1324053,40.58537)])[0]
ps['F'][-1]=(_e[0]+16.3,_e[1]-15.0);ps['R'][-1]=(_e[0]+21.9,_e[1]-17.1) # track 1 by the main building outbound, track 2 inbound (mapped stop positions)
if __name__=='__main__':
    E,A=build('rail');pen=prefs(E);PL=loadplats();ex=statpen(E,[tuple(p) for p in ps['F']],PL);out={}
    for d in 'FR':
        q=[(p,(60 if i<8 else 90 if i==8 else 140 if i<11 else 2.2)) for i,p in enumerate(ps[d])]; q=q if d=='F' else q[::-1]
        o=path(E,A,pen,q,None,ex)
        if o: o=extend(E,A,o);print(d,'km',round(sum(E[i]['len'] for i,_ in o)/1000,2),len(o));out[d]=o
    pickle.dump((out,E,A,pen),open('r8.pkl','wb'))
    for d,o in out.items():
        c=np.vstack([E[i]['co'][::k] for i,k in o]);L=LineString(c)
        for k in J:
            X=np.array(J[k]['xyz']).reshape(-1,3)/100;P=LineString(X[:,:2]);ss=np.arange(0,L.length,25);dd=np.array([P.distance(L.interpolate(s)) for s in ss]);m=dd<1.2;r=[]
            for s,b in zip(ss,m):
                if b: 
                    if r and s-r[-1][1]<=50: r[-1][1]=s
                    else: r.append([s,s])
            print(d,k,[(round(a),round(b)) for a,b in r if b-a>100])
        print([(n[:9],round(L.project(Point(p))),round(L.distance(Point(p)),1)) for (n,_),p in zip(ALL,ps[d])])
