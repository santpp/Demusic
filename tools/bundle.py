"""Small sound files of a build in bundles of up to 4 MB, byte for byte: far fewer files to fetch. Run after flac.py. usage: bundle.py <dist>"""
import json,os,sys
R=os.path.abspath(sys.argv[1])+'/private/'
for d in sorted(os.listdir(R)):
    p=f'{R}{d}/';j=p+'index.json'
    if not d.endswith('-sound') or not os.path.exists(j): continue
    x=json.load(open(j));V=[v for v in x['files'].values() if 'b' not in v];size={v['u']:os.path.getsize(p+v['u']) for v in V};small=sorted(u for u in size if size[u]<8e5);at={};bins=[bytearray()]
    for u in small:
        if len(bins[-1])+size[u]>4e6: bins.append(bytearray())
        b=bins[-1];data=open(p+u,'rb').read();at[u]=[len(bins)-1,len(b),len(data)];b+=data
    if not small: continue
    # Never overwrite the original bundles when adding processed inverter tracks.
    base=0
    while any(os.path.exists(f'{p}s{base+i}.bin') for i in range(len(bins))): base+=1
    for i,b in enumerate(bins): open(f'{p}s{base+i}.bin','wb').write(b)
    for u in at: at[u][0]=f's{base+at[u][0]}.bin'
    for u,(n,o,l) in at.items(): assert open(p+n,'rb').read()[o:o+l]==open(p+u,'rb').read()
    for v in V:
        if v['u'] in at: v['b']=at[v['u']]
    json.dump(x,open(j,'w'),ensure_ascii=False,separators=(',',':'))
    for u in small: os.remove(p+u)
    print(d,len(small),'files in',len(bins))
