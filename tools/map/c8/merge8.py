"""Adds the C-8a tiles, bridges and far mesh to public/data. Finished tiles keep their text; only the link tiles are replaced."""
import json,os,shutil,glob
R='/home/user/Demusic/public/data/';G=os.getcwd()+'/';W=G+'work/'
dump=lambda o,f:open(f,'w').write(json.dumps(o,separators=(',',':'),ensure_ascii=False))
B=G+'before/'
if not os.path.exists(B): os.makedirs(B);[shutil.copy(R+f,B) for f in('bridges.json','spans.json','world.json')];shutil.copytree(R+'packs',B+'packs')
link={};[link.update(json.load(open(f))) for f in glob.glob(G+'linkpacks/*')];rep=set(json.load(open(G+'linktiles.json')))
new={};[new.update(json.load(open(f))) for f in glob.glob(W+'rt/public/data/packs/*')]
from shapely.geometry import Polygon
t=new['-72_31'];n=len(t['b']);t['b']=[x for x in t['b'] if not(x[1]==1 and Polygon([(a/10-36864+36586.3,b/10+15872-16226.25) for a,b in zip(x[2::2],x[3::2])]).centroid.distance(Polygon([(-1,-1),(1,-1),(1,1),(-1,1)]))<4)];print('passage under El Escorial left out',n-len(t['b']))
old=set(map(tuple,json.load(open(G+'oldtiles.json'))));touched={}
for k,t in {**{k:link[k] for k in rep},**new}.items():
    a,b=map(int,k.split('_'));touched.setdefault(f'{a>>2}_{b>>2}.json',{})[k]=t
for f,ts in touched.items():
    P=json.load(open(B+'packs/'+f)) if os.path.exists(B+'packs/'+f) else {}
    if P:
        now=json.load(open(R+'packs/'+f))
        for k in P:
            if k in now and now[k]!=P[k] and k not in rep and k not in new: P[k]=now[k];print('kept a newer',k)
    P.update(ts);dump(P,R+'packs/'+f)
w=json.load(open(B+'world.json'));w['tiles']+=[list(map(int,k.split('_'))) for k in sorted(new)];dump(w,R+'world.json')
for n,s in(('bridges.json',W+'public/data/bridges.json'),('spans.json',W+'rt/public/data/spans.json')): a=json.load(open(B+n));b=json.load(open(s));dump(a+b,R+n);print(n,len(a),'+',len(b))
[shutil.copy(G+f,R+f) for f in('sierra.json','sierra_low.json')];print(len(touched),'packs',len(new),'tiles')
