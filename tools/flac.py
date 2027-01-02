"""Recorded sounds of a build as FLAC: smaller files, exactly the same samples (checked). usage: flac.py <dist>"""
import json,os,subprocess,sys,hashlib
from concurrent.futures import ThreadPoolExecutor
R=os.path.abspath(sys.argv[1])+'/private/'
pcm=lambda f:subprocess.run(['ffmpeg','-v','error','-i',f,'-f','s32le','-'],capture_output=True,check=True).stdout
def one(f):
    o=f[:-4]+'.flac';subprocess.run(['ffmpeg','-v','error','-y','-i',f,'-map','0:a','-compression_level','12',o],check=True)
    if hashlib.md5(pcm(f)).digest()!=hashlib.md5(pcm(o)).digest() or os.path.getsize(o)>=os.path.getsize(f): os.remove(o);return 0
    n=os.path.getsize(f)-os.path.getsize(o);os.remove(f);return n
for d in sorted(os.listdir(R)):
    p=f'{R}{d}/';j=p+'index.json'
    if not d.endswith('-sound') or not os.path.exists(j): continue
    x=json.load(open(j));F={v['u'] for v in x['files'].values() if 'b' not in v and v['u'].lower().endswith('.wav')}
    with ThreadPoolExecutor(4) as e: G=dict(zip(sorted(F),e.map(lambda u:one(p+u),sorted(F))))
    for v in x['files'].values():
        if G.get(v['u']): v['u']=v['u'][:-4]+'.flac'
    json.dump(x,open(j,'w'),ensure_ascii=False,separators=(',',':'));print(d,len(F),'files,',sum(1 for g in G.values() if not g),'left as they were, saved MB',round(sum(G.values())/1048576,1))
