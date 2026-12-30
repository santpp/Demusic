"""Map tiles for the C-8b that no tile covers yet. Same rules as tiles2.py; heights from the IGN 2 m model, eased into the finished tiles at their edge."""
import re
src=open('export.py').read()
exec(src[:src.index("R=pickle.load")].replace("OUT='/home/user/Demusic/public/data'; os.makedirs(OUT+'/tiles',exist_ok=True)","REPO='/home/user/Demusic/public/data'"))
exec(src[src.index("STEP=10"):src.index("routes={};anchors")])
sys.path.insert(0,os.path.abspath('ign'));os.chdir('ign');import lib;os.chdir('..')
RT=pickle.load(open('exp8.pkl','rb'));_,rail,_,_,_Q=pickle.load(open('b1b.pkl','rb'))
for v in RT.values(): v['kind']='rail'
for k in('C8F','C8R','C8SF','C8SR','C8BF','C8BR','C10F','C10R'): # finished routes only to give their tracks the right height
    j=json.load(open(f'{REPO}/{k}.json'));X=np.array(j['xyz']).reshape(-1,3)/100;f=np.zeros(len(X),int)
    for s,b in j['flags']: f[int(np.ceil(s/STEP)):]=b
    RT[k]=dict(P=X[:,:2],z=X[:,2],tn=(f&1)>0,br=(f&2)>0,kind='rail')
OUT=os.path.abspath('new');import shutil;shutil.rmtree(OUT,ignore_errors=True);os.makedirs(OUT+'/tiles')
# the finished ground, for its edge
_old={};EV={}
for f in os.listdir(REPO+'/packs'):
    if '--all' in sys.argv: break
    for k,t in json.load(open(f'{REPO}/packs/{f}')).items():
        a,b=map(int,k.split('_'))
        if a<-14: _old[k]=np.frombuffer(base64.b64decode(t['h']),'<u2').reshape(65,65)/20+500
OLDK=set(map(tuple,json.load(open('oldtiles.json'))))
for k,h in _old.items():
    a,b=map(int,k.split('_'))
    if (a,b) not in OLDK: continue
    for i in range(65):
        for j in(0,64):
            for u,v_ in((i,j),(j,i)): EV[a*64+u,b*64+v_]=h[v_,u]
_ms={}
def IGN(x,y): # mean over 6 m, so that single walls and ditches do not make steps in the 8 m net
    os.chdir('ign');v=[lib.mdt(np.asarray(x)+a,np.asarray(y)+b) for a in(-2.,2.) for b in(-2.,2.)];os.chdir('..');import warnings;warnings.simplefilter('ignore');return np.nanmean(v,0)
ek=np.array([k for k in EV]);ev=np.array([EV[tuple(k)] for k in ek]);nk=[]
eo=ev-IGN(ek[:,0]*8.,ek[:,1]*8.);ok=~np.isnan(eo);ek,eo=ek[ok]*8.,eo[ok];ET=cKDTree(ek)
def D(x,y):
    h=IGN(x,y);d,j=ET.query(np.c_[x,y],k=6);w_=1/(d+.5)**2;o=(eo[j]*w_).sum(1)/w_.sum(1);return h+o*np.exp(-(d[:,0]/160)**1.3)
t2=open('tiles2.py').read()
a=t2.index("T0=time.time()");b=t2.index("nbm=[]");c=t2.index("log('nb'")
s=t2[a:c]+'\n'
s=s.replace("rail=R['rail'][0];metro=R['metro'][0]\n","").replace("nbm=[]\nfor e in metro:","nbm=[]\nfor e in []:")
s=re.sub(r"SAll=\[\]\nfor s in S:\n.*\n","",s)
s+=t2[c:]
s=s.replace("for p in sP[::3]:","NEWP=np.vstack([v['P'][[i for i,t in enumerate(v['T']) if t is None and not v['tn'][i]]] for k,v in RT.items() if k[:2]=='MS'])\nMON=np.array([-37937.,16586.]);TOWN=[np.array(q) for q in _Q['F']]+[np.array(_Q['F'][-1])+np.array(q) for q in((450,300),(300,700),(-300,300),(0,1000))]+[np.array(_Q['F'][2])+np.array((-300,300))]\nfor p in list(NEWP[::3])+TOWN:")
s=s.replace("log('tiles',len(keys))","keys-=OLDK;log('tiles',len(keys))")
s=s.replace("_g=pickle.load(open('ave_ground.pkl','rb'));CT=np.vstack([CT,_g[0]]);CZ=np.r_[CZ,_g[1]];CB=np.r_[CB,np.zeros(len(_g[1]))]\n","")
s=s.replace("exec(open('city.py').read())","""exec(open('city.py').read().replace("BD=RS.query(BC)[0]","BD=np.minimum(RS.query(BC)[0],np.min([np.hypot(*(BC-q).T) for q in TOWN],0)+460)").replace("exec(open('brands.py').read())","exec(open('brands.py').read().replace(\\"V=np.array([RT['C7F']['P'][0]])\\",''))"))""")
s=s.replace("if A0<14 or dd>1000","if A0<14 or dd>1000 or (A0>9000 and np.hypot(*(c-MON))<160) or (np.hypot(*(c-MON))<115)")
s=s.replace("H=np.round((h-500)*20).clip(0,65535).astype('<u2')","h=np.array([EV.get((tx*64+i%65,ty*64+i//65),q) for i,q in enumerate(h)]);H=np.round((h-500)*20).clip(0,65535).astype('<u2')")
a_='    nb.append((c,z,tn,br,m))';assert s.count(a_)==1;s=s.replace(a_,"    if ave_z.ave(e): z,k_=ave_z.height(c,IGN);br=br|k_;tn=tn&False\n"+a_).replace('nb=[]\n','nb=[];import ave_z\n',1)
s=s.replace("rs=pq.read_table('rd/segment.parquet').to_pylist()","rs=pq.read_table('rd/segment.parquet',columns=['geometry','class','road_flags']).to_pylist()")
open('b4_run.py','w').write(s);exec(s)
