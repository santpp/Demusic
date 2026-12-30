import sys,os,json
sys.path.insert(0,'../c8s/geo')
from routes import *
E,A=build('rail');pen=prefs(E);P=lambda lo,la:tuple(xy([(lo,la)])[0])
ST={'avila':[('Santa María',-4.2691,40.5690),('El Pimpollar',-4.28354,40.56759),('Las Navas del Marqués',-4.36226,40.5892),('Navalperal',-4.40838,40.59115),('Herradón-La Cañada',-4.49504,40.59928),('Guimorcondo',-4.61499,40.64906),('Ávila',-4.68331,40.65726)],
'segovia':[('Cercedilla',-4.0663,40.73761),('Tablada',-4.12531,40.70565),('Gudillos',-4.15768,40.71691),('San Rafael',-4.18143,40.71494),('El Espinar',-4.18948,40.74085),('Los Ángeles de San Rafael',-4.20693,40.77791),('Otero-Herreros',-4.2035,40.80097),('Ortigosa del Monte',-4.16809,40.83277),('Navas de Riofrío-La Losa',-4.1411,40.85667),('Segovia',-4.11365,40.93403)]}
out={};PK=set()
for n,q in ST.items():
    o=path(E,A,pen,[(P(a,b),200) for _,a,b in q]);c=np.vstack([E[i]['co'][::k] for i,k in o]);t=np.concatenate([np.array(E[i]['tun'])[::k] for i,k in o]);b=np.concatenate([np.array(E[i]['br'])[::k] for i,k in o]);keep=np.r_[True,np.hypot(*np.diff(c,axis=0).T)>.01];c=c[keep];L=LineString(c)
    out[n]=dict(c=c,t=t[keep],b=b[keep],st=[(m,float(L.project(Point(P(a,b_))))) for m,a,b_ in q]);PK|={(int(x//2048),int(y//2048)) for x,y in c};print(n,round(L.length),out[n]['st'])
pickle.dump(out,open('prof.pkl','wb'));json.dump(sorted(map(list,PK)),open('pk.json','w'));print(len(PK),'boxes')
