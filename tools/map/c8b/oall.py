import json,oget,os,sys
from concurrent.futures import ThreadPoolExecutor
def one(q):
    f=f'jpg/{q[0]}_{q[1]}.jpg'
    if os.path.exists(f): return
    for t in range(4):
        try: n=oget.get((q[0]*2048,q[1]*2048,q[0]*2048+2048,q[1]*2048+2048,4096,4096),f);print(q,n,flush=True);return
        except Exception as e: print(q,type(e).__name__,str(e)[:100],flush=True)
with ThreadPoolExecutor(3) as p: list(p.map(one,json.load(open('packs.json'))))
print('done')
