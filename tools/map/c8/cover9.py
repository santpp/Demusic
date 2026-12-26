"""Land cover for the eastern mountain mesh: Overture Maps land_cover (from ESA WorldCover 2020, CC BY 4.0), commonest class per 150 m square; continues the grid in sierra.ts to the east. Usage: cover9.py land_cover.parquet"""
import sys,json,base64,math,numpy as np,shapely,pyarrow.parquet as pq
from PIL import Image,ImageDraw
X0,Y0,S,NX,NY,F=-15600,-3000,150,336,380,5;K=math.cos(math.radians(40.44))*111319.49;C={'grass':0,'forest':1,'shrub':2,'barren':3,'crop':4,'urban':5}
im=Image.new('L',(NX*F,NY*F),0);T=[r for r in pq.read_table(sys.argv[1]).to_pylist() if r['cartography']['min_zoom']==8 and r['subtype'] in C];T.sort(key=lambda r:-r['cartography']['sort_key'])
for r in T:
    g=shapely.from_wkb(r['geometry'])
    for p in(g.geoms if g.geom_type=='MultiPolygon' else[g]):
        if p.geom_type!='Polygon': continue
        q=lambda c:[(((x+3.7)*K-X0)/S*F,((y-40.44)*111319.49-Y0)/S*F) for x,y in c]
        b=[(math.floor(min(v)),math.ceil(max(v))) for v in zip(*q(p.exterior.coords))];x0,x1=max(b[0][0],0),min(b[0][1]+1,NX*F);y0,y1=max(b[1][0],0),min(b[1][1]+1,NY*F)
        if x1<=x0 or y1<=y0: continue
        m=Image.new('1',(x1-x0,y1-y0));d=ImageDraw.Draw(m);o=lambda c:[(x-x0,y-y0) for x,y in q(c)];d.polygon(o(p.exterior.coords),fill=1)
        for h in p.interiors: d.polygon(o(h.coords),fill=0)
        im.paste(C[r['subtype']],(x0,y0),m)
a=np.asarray(im);c=np.stack([(a==v).reshape(NY,F,NX,F).mean((1,3)) for v in range(6)],-1).argmax(-1).astype(np.uint8);f=c.ravel();o=bytearray();i=0
print({k:round(float((c==v).mean()),3) for k,v in C.items()})
while i<len(f):
    j=i
    while j<len(f) and j-i<32 and f[j]==f[i]: j+=1
    o.append(int(f[i])<<5|(j-i-1));i=j
for n in('sierra_e.json','sierra_e_low.json'):
    d=json.load(open(n));d['cover']=dict(nx=NX,c=base64.b64encode(o).decode());json.dump(d,open(n,'w'),separators=(',',':'))
print('cover',len(o),'bytes');np.save('../../east2/lce.npy',c)
