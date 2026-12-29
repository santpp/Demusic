"""Terrain (MDT, 2 m) and building heights (MDSn-E, 2.5 m) of the IGN, CC BY 4.0 scne.es, one box of 2048 m for each pack of the game. Usage: get.py <pack list json> <out dir>"""
import json,math,os,sys,time,requests,numpy as np
from concurrent.futures import ThreadPoolExecutor
LON0,LAT0=-3.70,40.44;KX=math.cos(math.radians(LAT0))*6378137*math.pi/180;KY=6378137*math.pi/180
JOB={'t':('https://servicios.idee.es/wcs-inspire/mdt','Elevacion4258_2','Lat','Long',1026),'b':('https://wcs-mds.idee.es/mds','mdsn_e025',None,None,820)}
def parse(b):
    s=b[b.index(b'ncols'):];s=s.split(b'\n--wcs')[0];L=s.split(b'\n');h={};i=0
    while L[i][:1].isalpha(): k,v=L[i].split();h[k.decode().lower()]=float(v);i+=1
    a=np.array(b' '.join(L[i:]).split(),np.float32).reshape(int(h['nrows']),int(h['ncols']));a[a==h.get('nodata_value',-9999)]=np.nan;return a,h
def one(q):
    k,x,y=q;fn=f'{OUT}/{k}_{x}_{y}.npy'
    if os.path.exists(fn): return
    u,c,la,lo,n=JOB[k]
    if k=='t':
        m=2.;b=(LAT0+(y*2048-m)/KY,LAT0+(y*2048+2048+m)/KY,LON0+(x*2048-m)/KX,LON0+(x*2048+2048+m)/KX);sub=[('subset',f'Lat({b[0]:.8f},{b[1]:.8f})'),('subset',f'Long({b[2]:.8f},{b[3]:.8f})'),('scalesize',f'Long({n}),Lat({n})')]
    else:
        from pyproj import Transformer
        T=Transformer.from_crs(4258,25830,always_xy=True);P=[T.transform(LON0+X/KX,LAT0+Y/KY) for X in(x*2048,x*2048+2048) for Y in(y*2048,y*2048+2048)];e0=math.floor(min(p[0] for p in P)/2.5)*2.5;e1=math.ceil(max(p[0] for p in P)/2.5)*2.5;n0=math.floor(min(p[1] for p in P)/2.5)*2.5;n1=math.ceil(max(p[1] for p in P)/2.5)*2.5
        sub=[('subset',f'x({e0},{e1})'),('subset',f'y({n0},{n1})'),('scalesize',f'x({round((e1-e0)/2.5)}),y({round((n1-n0)/2.5)})')]
    for t in range(5):
        try:
            r=requests.get(u,params=[('service','WCS'),('version','2.0.1'),('request','GetCoverage'),('coverageId',c),('format','ArcGrid')]+sub,headers={'User-Agent':'terrain-fetch/1.0'},timeout=120)
            if r.ok and b'ncols' in r.content: a,h=parse(r.content);np.save(fn,a);json.dump(h,open(fn[:-3]+'json','w'));print(k,x,y,a.shape,np.nanmin(a),np.nanmax(a),flush=True);return
            print(k,x,y,r.status_code,r.content[:300],flush=True)
        except Exception as e: print(k,x,y,type(e).__name__,flush=True)
        time.sleep(4*(t+1))
if __name__=='__main__':
    OUT=sys.argv[2];L=json.load(open(sys.argv[1]));Q=[(k,x,y) for x,y in L for k in 'tb'][:int(sys.argv[3]) if len(sys.argv)>3 else None]
    with ThreadPoolExecutor(3) as p: list(p.map(one,Q))
    print('done')
