"""After relief_east.py: heights of the places that have files of their own (Atocha high-speed side, Chamartin throat) follow the same shift."""
import sys,json,numpy as np
D=sys.argv[1].rstrip('/')+'/'
import os
D=os.path.abspath(D)+'/'
def shift(field,frail):
    a=json.load(open(D+'atocha.json'));cx,cy,cz=a['c'];d0=float(frail(np.array([[1033.1,-3849.4]]),np.array([615.3]))[0][0]);d0=round(d0,2);print('atocha',d0)
    for l in a['lines']:
        q=np.array(l,float).reshape(-1,3);X=q[:,:2]/100+[cx,cy];q[:,2]+=(field(X)-d0)*100;l[:]=np.round(q).astype(int).ravel().tolist()
    a['c'][2]=round(cz+d0,2);json.dump(a,open(D+'atocha.json','w'),ensure_ascii=False,separators=(',',':'))
    c=json.load(open(D+'chamartin.json'));m=0
    for l in c.get('far',[]):
        q=np.array(l,float).reshape(-1,3);e=field(q[:,:2]/10,q[:,2]/10);m=max(m,abs(e).max());q[:,2]+=e*10;l[:]=np.round(q).astype(int).ravel().tolist()
    r=np.array(c['ref'],float).reshape(-1,3);e=field(r[:,:2]/100,r[:,2]/100);print('chamartin far',m,'ref',abs(e).max(),len(r));r[:,2]+=e*100;c['ref']=np.round(r).astype(int).ravel().tolist()
    json.dump(c,open(D+'chamartin.json','w'),ensure_ascii=False,separators=(',',':'))
    from lib import mdt
    for n,x,y,z in(('EPO',3703.386,-7101.299,622.84),('POZ',-8465.66,830.63,649.47),('ARV',-7277.45,952.35,642.09),('DEL',702.447,-4465.843,598.59),('VAL',6327.87,-6458.12,634.24)): print(n,z,round(z+float(frail(np.array([[x,y]]),np.array([z]))[0][0]),2))
    for x,y,z in((1037,3976,733.1),(1020,4084,730.4),(923,4192,728.2)): print('tower',x,y,z,[round(float(mdt(x+u,y+v)[0]),1) for u,v in((0,0),(-45,0),(45,0),(0,-45),(0,45))])
