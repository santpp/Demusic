"""The Guadarrama range as one mesh from the official 25 m model: true heights on a 100 m net, right triangles split until the error is small as seen from the line."""
import numpy as np,json,base64,dtm,pickle
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt,map_coordinates,maximum_filter
import sys
LOW=len(sys.argv)>1 # the light copy for the lowest quality: same skyline, coarser ground
N=512;ST=100;X0=-67700;Y0=-2000
f=dtm.far(.5);gx,gy=np.meshgrid(X0+np.arange(N+1)*ST,Y0+np.arange(N+1)*ST);h=f(gx.ravel(),gy.ravel()).reshape(N+1,N+1)
bad=np.isnan(h);print('without data',bad.mean())
if bad.any(): i=distance_transform_edt(bad,return_distances=False,return_indices=True);h=h[tuple(i)]
import os;R='/home/user/Demusic/public/data/';P=np.vstack([np.array(json.load(open(R+k+'.json'))['xyz']).reshape(-1,3)[::8,:2]/100 for k in('C8F','C7F')])
d=cKDTree(P).query(np.c_[gx.ravel(),gy.ravel()])[0].reshape(N+1,N+1)
# what may be left out: 5 m near the line, 30 m at 10 km (under 0.2 degrees), less on the high crests
tol=np.clip(d*.003,5,40);loc=h>np.maximum(np.roll(h,3,0),np.roll(h,-3,0))-0;tol=np.where(h>1250,tol*.6,tol)
# the skyline from every part of the line stays as measured, within .04 degrees
C8=np.array(json.load(open(R+'C8F.json'))['xyz']).reshape(-1,3)[1900::40]/100;C7=np.array(json.load(open(R+'C7F.json'))['xyz']).reshape(-1,3)[6000::60]/100;az=np.radians(np.arange(150,361,.2));r=np.arange(300,52000,60.);hz=np.full((N+1,N+1),1e9)
for x,y,zr in np.vstack([C8,C7]):
    X=x+np.cos(az)[:,None]*r;Y=y+np.sin(az)[:,None]*r;q=map_coordinates(h,[(Y-Y0)/ST,(X-X0)/ST],order=1,cval=-9e3);a=(q-zr-2.7-r**2/1.47e7)/r;i=a.argmax(1);ii=np.arange(len(az));ok=(a[ii,i]>-.02)&(q[ii,i]>0)
    for di in(0,1):
        for dj in(0,1): np.minimum.at(hz,(np.floor((Y[ii,i][ok]-Y0)/ST).astype(int).clip(0,N-1)+di,np.floor((X[ii,i][ok]-X0)/ST).astype(int).clip(0,N-1)+dj),r[i[ok]])
sky=hz<1e8;print('skyline points',sky.sum());tol=tol*(2.6 if LOW else 1.15);tol=np.where(sky,np.minimum(tol,np.clip(hz*.0007,2,14)),tol)
err=np.zeros((N+1,N+1))
W=json.load(open(R+'world.json'))['tiles'];TS_=set(map(tuple,W));inT=np.zeros((N+1,N+1),bool)
for a_,b_ in TS_: # under the detailed tiles no triangle is longer than 200 m
    i0,i1=int(np.ceil((a_*512-60-X0)/ST)),int((a_*512+572-X0)//ST);j0,j1=int(np.ceil((b_*512-60-Y0)/ST)),int((b_*512+572-Y0)//ST);inT[max(j0,0):max(j1+1,0),max(i0,0):max(i1+1,0)]=True
# hierarchy of right triangles, finest first
import sys;sys.setrecursionlimit(10000)
l_=0;lv=[];tri=[(0,0,N,N,N,0),(N,N,0,0,0,N)]
A=np.array(tri)
while True:
    lv.append(A);ax,ay,bx,by,cx,cy=A.T
    if (abs(ax-cx)+abs(ay-cy)).max()<=1 or l_>19: break
    l_+=1
    mx,my=(ax+bx)//2,(ay+by)//2;A=np.r_[np.c_[cx,cy,ax,ay,mx,my],np.c_[bx,by,cx,cy,mx,my]]
for l in range(len(lv)-2,-1,-1):
    ax,ay,bx,by,cx,cy=lv[l].T;mx,my=(ax+bx)//2,(ay+by)//2;e=np.abs((h[ay,ax]+h[by,bx])/2-h[my,mx])/tol[my,mx];leg=np.maximum(abs(ax-cx),abs(ay-cy));e=np.where((leg>(4 if LOW else 2))&inT[my,mx],9.,e)
    if l<len(lv)-2:
        for x,y in(((ax+cx)//2,(ay+cy)//2),((bx+cx)//2,(by+cy)//2)): e=np.maximum(e,err[y,x])
    np.maximum.at(err,(my,mx),e)
out=[];stack=[tuple(t) for t in tri]
while stack:
    ax,ay,bx,by,cx,cy=stack.pop();mx,my=(ax+bx)//2,(ay+by)//2
    if abs(ax-cx)+abs(ay-cy)>1 and err[my,mx]>1: stack+= [(cx,cy,ax,ay,mx,my),(bx,by,cx,cy,mx,my)]
    else: out.append((ay*(N+1)+ax,by*(N+1)+bx,cy*(N+1)+cx))
T=np.array(out);u,inv=np.unique(T,return_inverse=True);inv=inv.reshape(-1,3);v=np.c_[u%(N+1),u//(N+1)];z=h[v[:,1],v[:,0]]
a,b,c=(v[inv[:,k]] for k in range(3));s=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0]);inv[s<0]=inv[s<0][:,[0,2,1]]
print('vertices',len(u),'triangles',len(T),'max',z.max())
# how far each corner goes down while the tiles over it are shown, so that no part of the mesh comes through them
import glob
Hs={}
for f_ in glob.glob(R+'packs/*'):
    if int(os.path.basename(f_).split('_')[0])>-8: continue
    for k,t in json.load(open(f_)).items(): Hs[tuple(map(int,k.split('_')))]=(np.frombuffer(base64.b64decode(t['h']),'<u2').reshape(65,65)[::2,::2]/20+500).astype(np.float32)
Q=np.c_[X0+v[:,0]*ST,Y0+v[:,1]*ST].astype(float);snk=np.zeros(len(u))
for t in inv:
    p=Q[t];lo=p.min(0);hi=p.max(0)
    ts=[(i,j) for i in range(int(lo[0]//512),int((hi[0]-1)//512)+1) for j in range(int(lo[1]//512),int((hi[1]-1)//512)+1) if (i,j) in Hs] if hi[0]-lo[0]<=1700 else []
    if not ts: continue
    m=0;D=(p[1,1]-p[2,1])*(p[0,0]-p[2,0])+(p[2,0]-p[1,0])*(p[0,1]-p[2,1])
    for i,j in ts:
        x=np.arange(33)*16.+i*512;y=np.arange(33)*16.+j*512;xi=(x>=lo[0]-1)&(x<=hi[0]+1);yi=(y>=lo[1]-1)&(y<=hi[1]+1)
        if not xi.any() or not yi.any(): continue
        gx_,gy_=np.meshgrid(x[xi],y[yi]);a1=((p[1,1]-p[2,1])*(gx_-p[2,0])+(p[2,0]-p[1,0])*(gy_-p[2,1]))/D;b1=((p[2,1]-p[0,1])*(gx_-p[2,0])+(p[0,0]-p[2,0])*(gy_-p[2,1]))/D;c1=1-a1-b1;ins=(a1>-.02)&(b1>-.02)&(c1>-.02)
        if ins.any(): m=max(m,float((a1*z[t[0]]+b1*z[t[1]]+c1*z[t[2]]-Hs[i,j][np.ix_(yi,xi)])[ins].max()))
    snk[t]=np.maximum(snk[t],min(m+1.5,60))
print('sink',np.percentile(snk[snk>0],[10,50,90,99]).round(1))
b64=lambda a,t:base64.b64encode(np.asarray(a).astype(t).tobytes()).decode()
assert len(u)<65536
json.dump(dict(x0=X0,y0=Y0,step=ST,n=N,v=b64(np.c_[v,np.round(z*10)].ravel(),'<u2'),t=b64(inv.ravel(),'<u2'),d=b64(np.round(snk*4),'u1')),open('sierra_low.json' if LOW else 'sierra.json','w'));print(os.path.getsize('sierra_low.json' if LOW else 'sierra.json')//1000,'KB')
for n_,lo,la in(('monastery',-4.1478,40.589),('cross',-4.1553,40.6417)):
    x,y=(lo+3.7)*dtm.KX,(la-40.44)*dtm.KY;print(n_,round(x),round(y),h[int(round((y-Y0)/ST)),int(round((x-X0)/ST))])
