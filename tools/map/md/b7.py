"""Adds the C-8a tiles and bridges to public/data; of the finished tiles only those the new track crosses are replaced. Runs once (keeps what was there in ./before)."""
import json,os,shutil,glob
R='/home/user/Demusic/public/data/';G=os.getcwd()+'/';W=G+'work/'
dump=lambda o,f:open(f,'w').write(json.dumps(o,separators=(',',':'),ensure_ascii=False))
B=G+'before/'
if not os.path.exists(B): os.makedirs(B);[shutil.copy(R+f,B) for f in('bridges.json','spans.json','world.json')];shutil.copytree(R+'packs',B+'packs')
link={};[link.update(json.load(open(f))) for f in glob.glob(G+'linkpacks/*')];rep=set(json.load(open(G+'linktiles.json')))
new={};[new.update(json.load(open(f))) for f in glob.glob(W+'rt/public/data/packs/*')];touched={}
for k,t in {**{k:link[k] for k in rep},**new}.items(): a,b=map(int,k.split('_'));touched.setdefault(f'{a>>2}_{b>>2}.json',{})[k]=t
for f,ts in touched.items(): P=json.load(open(B+'packs/'+f)) if os.path.exists(B+'packs/'+f) else {};P.update(ts);dump(P,R+'packs/'+f)
w=json.load(open(B+'world.json'));w['tiles']+=[q for q in(list(map(int,k.split('_'))) for k in sorted(new)) if q not in w['tiles']];dump(w,R+'world.json')
for n,s in(('bridges.json',W+'public/data/bridges.json'),('spans.json',W+'rt/public/data/spans.json')): a=json.load(open(B+n));b=json.load(open(s));dump(a+b,R+n);print(n,len(a),'+',len(b))
json.dump(sorted(touched),open('touched.json','w'));print(len(touched),'packs',len(new),'tiles',sorted(touched))
