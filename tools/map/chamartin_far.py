"""Chamartín: tracks of the northern yard and the lines that leave it, beyond what the routes carry, from the open map. Adds `far` (E, N, rail height in dm) to chamartin.json."""
import json,math,sys,numpy as np,pyarrow.parquet as pq,shapely
from scipy.spatial import cKDTree
from scipy.ndimage import map_coordinates,gaussian_filter
G,B=sys.argv[1],sys.argv[2]
KX=math.cos(math.radians(40.44))*6378137*math.pi/180;KY=6378137*math.pi/180
D=json.load(open(f'{B}/chamartin.json'));R=np.array(D['ref']).reshape(-1,3)/100;C=R[int((-800-D['a0'])/10)]
z=np.load(f'{G}/dem13.npz');A=gaussian_filter(z['A'],1.2);N=2**13
def dem(x,y):
  lon=x/KX-3.70;lat=np.radians(y/KY+40.44);tx=(lon+180)/360*N;ty=(1-np.arcsinh(np.tan(lat))/math.pi)/2*N
  return map_coordinates(A,[(ty-z['y0'])*256-.5,(tx-z['x0'])*256-.5],order=1,mode='nearest')
L=[]
for t in pq.read_table(f'{G}/rail.parquet',columns=['geometry','class','rail_flags']).to_pylist():
  if t['class']!='standard_gauge':continue
  g=shapely.from_wkb(t['geometry']);c=np.asarray(g.coords)[:,:2];c=np.c_[(c[:,0]+3.70)*KX,(c[:,1]-40.44)*KY]
  if np.hypot(*(c-C[:2]).T).min()>1500 and len(c)>3 and shapely.LineString(c).distance(shapely.Point(C[:2]))>1500:continue
  ls=shapely.LineString(c);n=max(1,round(ls.length/15));u=np.linspace(0,1,n+1);p=np.array([ls.interpolate(k,normalized=True).coords[0] for k in u]);tun=np.zeros(n+1,bool)
  for f in t['rail_flags'] or []:
    if 'is_tunnel' in f['values']:
      a,b=f.get('between') or (0,1)
      b=1 if b is None else b;a=a or 0
      if (b-a)*ls.length<60: # a passage over the yard, unless the line dives under the others here
        g0,g1=(np.array(ls.interpolate(v,normalized=True).coords[0]) for v in(a,b));k=min(len(R)-2,int(np.hypot(*(R[:,:2]-g0).T).argmin()));e=R[k+1,:2]-R[k,:2]
        if abs((g1-g0)@e)>.8*np.hypot(*(g1-g0))*np.hypot(*e):continue
      tun|=(u>=(a or 0)-1e-6)&(u<=(1 if b is None else b)+1e-6)
  # the yard, and the sidings west of the platforms
  near=np.hypot(*(p-C[:2]).T)<1350;k=np.hypot(p[:,None,0]-R[None,:,0],p[:,None,1]-R[None,:,1]).argmin(1);q=np.minimum(k+1,len(R)-1);e=R[q,:2]-R[np.maximum(q-1,0),:2];e/=np.hypot(*e.T)[:,None];side=((p-R[k,:2])*np.c_[e[:,1],-e[:,0]]).sum(1);a=D['a0']+k*10;near&=(a<-325)|((a<330)&(side>57)&(side<92));ok=near&~tun;i=0
  while i<=n:
    if not ok[i]:i+=1;continue
    j=i
    while j<n and ok[j+1]:j+=1
    if j-i>=1:L.append(p[i:j+1])
    i=j+1
P=np.vstack(L);own=[]
for r in('C7F','C7R'):
  d=json.load(open(f'{B}/{r}.json'));S=[s['s'] for s in d['stations'] if 'Cham' in s['name']][0]
  for t in d['tracks']:
    if t['t']==0 and t['s'][0]<S+2500 and t['s'][1]>S-2500:own+=np.array(t['p']).reshape(-1,3).tolist()
own=np.array(own)/100;T=cKDTree(own[:,:2]);dd,k=T.query(P);fix=dd<6;H=np.where(fix,own[k,2],dem(P[:,0],P[:,1]))
# neighbours along the tracks and beside them pull the heights together; the ones known stay
o=0;I=[];J=[];W=[]
for p in L:
  m=len(p);I+=range(o,o+m-1);J+=range(o+1,o+m);W+=[1]*(m-1);o+=m
Q=cKDTree(P).query_pairs(11);I+=[a for a,b in Q];J+=[b for a,b in Q];W+=[.5]*len(Q)
import scipy.sparse as sp;from scipy.sparse.linalg import spsolve
n=len(P);M=sp.coo_matrix((W,(I,J)),(n,n));M=(M+M.T).tocsr();Lp=sp.diags(np.asarray(M.sum(1)).ravel())-M;w=np.where(fix,.25,.002)
Z=spsolve((Lp+sp.diags(w)).tocsc(),w*H)
o=0;out=[]
for p in L:
  m=len(p);q=np.c_[p,Z[o:o+m]];o+=m;out.append([int(v) for v in np.round(q*10).ravel()])
D['far']=out;json.dump(D,open(f'{B}/chamartin.json','w'),separators=(',',':'))
s=[abs(a[k+5]-a[k+2])/max(50,math.hypot(a[k+3]-a[k],a[k+4]-a[k+1])) for a in out for k in range(0,len(a)-5,3)]
print(len(out),n,'fixed',fix.sum(),'slope max',max(s),'99%',np.percentile(s,99),'Z',Z.min(),Z.max(),'fix diff',np.percentile(np.abs(Z-H)[fix],[50,95,100]),'dem diff',np.abs(Z-H)[~fix].mean(),'x',P.min(0),P.max(0))
