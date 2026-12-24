import json,math,heapq,numpy as np,shapely,shapely.ops,pyarrow.parquet as pq,collections
from shapely.geometry import LineString,Point
from scipy.spatial import cKDTree
LON0,LAT0=-3.70,40.44;KX=math.cos(math.radians(LAT0))*6378137*math.pi/180;KY=6378137*math.pi/180
D='/home/user/Demusic/public/data/'
def route(k):
    d=json.load(open(D+k+'.json'));return np.array(d['xyz']).reshape(-1,3)/100
R7,R10=route('C7F'),route('C10F');C=np.array([1033.1098,-3849.447]);T=np.array([-.63786959,.77014439]);T/=np.hypot(*T);N=np.array([T[1],-T[0]])
loc=lambda q:np.c_[(np.atleast_2d(q)-C)@N,(np.atleast_2d(q)-C)@T]
nodes={};adj=collections.defaultdict(list);names=[]
for s in pq.read_table('rail.parquet').to_pylist():
    if s['class'] in('subway','light_rail','tram'): continue
    c=shapely.get_coordinates(shapely.from_wkb(s['geometry']))[:,:2];c=np.c_[(c[:,0]-LON0)*KX,(c[:,1]-LAT0)*KY]
    if np.hypot(*(c-C).T).min()>16000: continue
    tun=[r for r in s['rail_flags'] or [] if 'is_tunnel' in r['values']];n=(s['names'] or {}).get('primary') or '';dis=any('is_disused' in r['values'] or 'is_abandoned' in r['values'] for r in s['rail_flags'] or [])
    if dis: continue
    l=LineString(c);cs=sorted(s['connectors'],key=lambda x:x['at'])
    if not cs or cs[0]['at']>1e-6: cs=[dict(at=0.,connector_id=s['id']+'a')]+cs
    if cs[-1]['at']<1-1e-6: cs=cs+[dict(at=1.,connector_id=s['id']+'b')]
    for a,b in zip(cs,cs[1:]):
        if b['at']-a['at']<1e-9: continue
        g=np.array(shapely.ops.substring(l,a['at'],b['at'],normalized=True).coords);m=(a['at']+b['at'])/2
        t=any((r.get('between') or [0,1])[0]<=m<=((r.get('between') or [0,1])[1] or 1) for r in tun)
        L=np.hypot(*np.diff(g,axis=0).T).sum();e=len(names);names.append((n,t,g,L))
        nodes[a['connector_id']]=g[0];nodes[b['connector_id']]=g[-1];adj[a['connector_id']].append((b['connector_id'],e,1));adj[b['connector_id']].append((a['connector_id'],e,-1))
hd=lambda g,at0:(lambda v:v/np.hypot(*v))((g[1]-g[0]) if at0 else (g[-1]-g[-2]))
P={k:loc(v)[0] for k,v in nodes.items()}
st=[k for k in nodes if len(adj[k])==1 and -200<P[k][0]<-60 and 120<P[k][1]<240 and P[k][0]>-192]
print('stubs',sorted([(round(P[k][0],1),round(P[k][1],1),names[adj[k][0][1]][0]) for k in st]))
def dij(k):
    dist={};pq_=[(0,0,k,None,None,())];cnt=0;prev={}
    while pq_:
        d,_,u,h,pe,_=heapq.heappop(pq_);key=(u,pe)
        if key in dist: continue
        dist[key]=d
        for v,e,s in adj[u]:
            n,t,g,L=names[e];g=g if s>0 else g[::-1];h0=hd(g,True);h1=hd(g,False)
            if (t and loc(g[len(g)//2])[0][1]<-420) or (h is not None and h@h0<.82): continue
            w=L*(1 if 'lta velocidad' in n.lower() or 'AVE' in n else 1.25);nk=(v,e)
            if nk not in dist and d+w<14000:
                if nk not in prev or prev[nk][0]>d+w: prev[nk]=(d+w,key,e,s); cnt+=1;heapq.heappush(pq_,(d+w,cnt,v,h1,e,()))
    return dist,prev
far=collections.Counter();ALL={}
for k in st:
    dist,prev=dij(k);ALL[k]=(dist,prev)
    for (u,e) in dist:
        if P[u][1]<-2500 and 'lta velocidad' in names[e][0].lower(): far[(names[e][0],round(P[u][0],-1),round(P[u][1],-1))]+=1
for k,v in sorted(far.items(),key=lambda x:-x[0][2])[:30]: print(v,k)
import pickle;pickle.dump((st,nodes,P,names,ALL),open('ave.pkl','wb'))
