import math,sys,urllib.request,os
K=111319.49;C=math.cos(math.radians(40.44))
def url(x0,y0,x1,y1,w,h):
    lo=lambda x:x/(K*C)-3.70; la=lambda y:y/K+40.44
    return f"https://www.ign.es/wms-inspire/pnoa-ma?service=WMS&version=1.3.0&request=GetMap&layers=OI.OrthoimageCoverage&styles=&crs=EPSG:4326&bbox={la(y0):.8f},{lo(x0):.8f},{la(y1):.8f},{lo(x1):.8f}&width={w}&height={h}&format=image/jpeg"
def get(a,out):
    r=urllib.request.Request(url(*a),headers={'User-Agent':'Mozilla/5.0 (map tool)'})
    d=urllib.request.urlopen(r,timeout=55).read(); assert d[:2]==b'\xff\xd8',d[:300]; open(out,'wb').write(d); return len(d)
