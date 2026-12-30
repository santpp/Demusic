"""Runs overbridges.ts and roads.ts for C-8b only, in ./work, so that finished tiles stay as they are.
See README.md for the order."""
import json,os,pickle,shutil,subprocess
R='/home/user/Demusic/';G=os.getcwd()+'/';W=G+'work/';shutil.rmtree(W,ignore_errors=True)
for d in('','rt/'):
    os.makedirs(W+d+'public/data/packs');os.makedirs(W+d+'tools/map')
    for x in('src','node_modules','tsconfig.json','package.json'): os.symlink(R+x,W+d+x)
RT=pickle.load(open('exp8.pkl','rb'));J={}
import numpy as np
for k in('MSF','MSR'): J[k]=json.load(open(R+f'public/data/{k}.json'));J[k]['over']=[o for o in J[k]['over'] if RT[k]['T'][int(o[0]/10)] is None]
pt=lambda k,s:np.array(J[k]['xyz'][int(s/10)*3:int(s/10)*3+2])/100
J['MSR']['over']=[o for o in J['MSR']['over'] if min(np.hypot(*(pt('MSR',o[0])-pt('MSF',q[0]))) for q in J['MSF']['over'])>40] # each bridge once; not the flyover, which is a railway
for k in J:
    for d in('','rt/'): json.dump(J[k],open(W+d+f'public/data/{k}.json','w'))
P={f:json.load(open(R+'public/data/packs/'+f)) for f in os.listdir(R+'public/data/packs') if int(f.split('_')[0])<=-6}
for q in('linkpacks/','new/packs/'):
    for f in os.listdir(q): P.setdefault(f,{}).update(json.load(open(q+f)))
for f,p in P.items(): json.dump(p,open(W+'public/data/packs/'+f,'w'))
for f in os.listdir('new/packs'): shutil.copy('new/packs/'+f,W+'rt/public/data/packs/')
def put(f,d,*ch):
    s=open(R+'tools/map/'+f).read()
    for a,b in ch: assert s.count(a),a;s=s.replace(a,b)
    open(W+d+'tools/map/'+f,'w').write(s)
new="['MSF', 'MSR']"
put('bridge_roads.py','',("('C7F', 'C10F')","('MSF', 'MSR')"))
put('overbridges.ts','',("['C7F', 'C10F']",new),("w > 10 ? .06 : .075","w > 10 ? .06 : q.c === 10 ? .14 : .075"))
put('net.ts','rt/',("['C7F', 'C10F']",new))
s=open(R+'tools/map/roads.ts').read();a=s.index("{ /* the station itself, up to the wall");b=s.index("// ---- roads that the map lays over rails")
put('roads.ts','rt/',("['C7F', 'C10F', 'C7R', 'C10R']",new),("['C7F', 'C7R', 'C10F', 'C10R']",new),(s[a:b],''),("move = (v: number) => (mob[v] < 0 ?","EDGE = new Set<string>(JSON.parse(readFileSync(process.env.EDGE!, 'utf8'))), move = (v: number) => (EDGE.has(`${VX[v] / 8},${VY[v] / 8}`) ? 0 : mob[v] < 0 ?"))
json.dump(sorted({f'{a*64+i},{b*64+j}' for a,b in json.load(open('oldtiles.json')) if a<-60 and b>45 or a<-68 for i in range(65) for j in range(65) if i in(0,64) or j in(0,64)}),open('edge.json','w'))
sh=lambda c,d,**e:subprocess.run(c,cwd=d,check=True,env={**os.environ,**e})
sh(['python3',W+'tools/map/bridge_roads.py',W+'public/data',G+'streetsb.json'],G)
sh(['npx','vite-node','tools/map/overbridges.ts',G+'streetsb.json'],W);shutil.copy(W+'public/data/bridges.json',W+'rt/public/data/')
sh(['npx','vite-node','tools/map/roads.ts',G+'streetsb.json'],W+'rt',EDGE=G+'edge.json')
