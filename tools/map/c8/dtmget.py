# Official Spanish terrain model (IGN MDT05 / MDT25, CC BY 4.0) in modest boxes, one request at a time.
import sys,os,math,time,pickle,numpy as np,requests
U='https://servicios.idee.es/wcs-inspire/mdt'
def get(fn,cov,la0,la1,lo0,lo1):
    if os.path.exists(fn): return
    for k in range(4):
        r=requests.get(U,params=[('service','WCS'),('version','2.0.1'),('request','GetCoverage'),('coverageId',cov),('subset',f'Lat({la0:.6f},{la1:.6f})'),('subset',f'Long({lo0:.6f},{lo1:.6f})'),('format','image/tiff')],headers={'User-Agent':'terrain-fetch/1.0'},timeout=90)
        if r.ok and r.content[:4] in(b'II*\0',b'MM\0*'): open(fn,'wb').write(r.content);time.sleep(.3);return
        print(fn,r.status_code,r.content[:200],flush=True);time.sleep(5*(k+1))
    sys.exit('stopped')
if sys.argv[1]=='near':
    out,E,A,pen=pickle.load(open('r8.pkl','rb'));KX=math.cos(math.radians(40.44))*6378137*math.pi/180;KY=6378137*math.pi/180
    P=np.vstack([E[i]['co'] for o in out.values() for i,_ in o]);lo=P[:,0]/KX-3.70;la=P[:,1]/KY+40.44;B=set()
    for x,y in zip(lo,la):
        west=x<-3.985
        m=2300 if west else 700
        for dx in(-m,0,m):
            for dy in(-m,0,m): B.add((math.floor((x+dx/KX)/.04),math.floor((y+dy/KY)/.03)))
    for a in range(math.floor(-4.18/.04),math.floor(-4.12/.04)+1):   # up to the monastery and Abantos' foot
        for b in range(math.floor(40.565/.03),math.floor(40.605/.03)+1): B.add((a,b))
    print(len(B),flush=True)
    for a,b in sorted(B): get(f'dtm/b/{a}_{b}.tif','Elevacion4258_5',b*.03,b*.03+.03,a*.04,a*.04+.04)
else:
    for i in range(6):
        for j in range(5): get(f'dtm/far_{i}_{j}.tif','Elevacion4258_25',40.42+j*.1,40.52+j*.1,-4.50+i*.1,-4.40+i*.1)
print('done')
