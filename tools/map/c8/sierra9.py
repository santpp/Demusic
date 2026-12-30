"""The mountains round Madrid as three meshes from the official models. W (Guadarrama) and E (Madrid, La Pedriza, Cuerda Larga) stand on a 100 m net from the 25 m model,
N (Somosierra, Ayllon and what lies beyond) and S (Segovia and the plain of Castile) on a 200 m net from the 200 m model. Right triangles are split until the error is small as seen from the lines; every skyline stays as measured.
W and E share the same corners on their common edge. Usage: sierra9.py [low]   (dtmget.py and dtmeast.py first; cover9.py adds the land cover to the east file)"""
import numpy as np,json,base64,dtm,os,sys,glob
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt,map_coordinates,maximum_filter
LOW='low' in sys.argv
R=os.environ.get('DATA','/home/user/Demusic/public/data/');W2=os.environ.get('W2','./mdt200/') # 200 m boxes
b=(-4.50,-3.20,40.42,40.92);D=dtm.mosaic([f'dtm/{f}' for f in os.listdir('dtm') if f.startswith('far_')],.000225,b);f25=dtm.G(D,.000225,b,.5)
b2=(-5.30,-2.90,40.30,41.95);f200=dtm.G(dtm.mosaic([W2+f for f in os.listdir(W2) if f.startswith('w_')],.0018,b2),.0018,b2,.3)
def grid(x0,y0,st,n): return np.meshgrid(x0+np.arange(n+1)*st,y0+np.arange(n+1)*st)
N=512;B={'W':(-67700,-2000,100),'E':(-16500,-2000,100),'N':(-29300,-2000,200),'S':(-131700,49200,200)}
H={}
for k,(x0,y0,st) in B.items():
    gx,gy=grid(x0,y0,st,N);h=(f25 if st==100 else f200)(gx.ravel(),gy.ravel()).reshape(N+1,N+1);bad=np.isnan(h)
    if bad.any():
        g=f200(gx[bad],gy[bad]);h[bad]=g;bad=np.isnan(h)
        if bad.any(): h=h[tuple(distance_transform_edt(bad,return_distances=False,return_indices=True))]
    print(k,'filled',bad.mean().round(3),'max',h.max().round(0));H[k]=h
L={k:np.array(json.load(open(R+k+'.json'))['xyz']).reshape(-1,3)/100 for k in('C7F','C10F','C8F','C8BF','C8SF','MSF')};LT=cKDTree(np.vstack([p[::8,:2] for p in L.values()]))
# where the skyline lies, from every 500 m of the lines and all round
def look(X,Y):
    q=np.full(X.shape,-9e3)
    for k in 'SNWE':
        x0,y0,st=B[k];m=(X>=x0)&(X<=x0+N*st)&(Y>=y0)&(Y<=y0+N*st);q[m]=map_coordinates(H[k],[(Y[m]-y0)/st,(X[m]-x0)/st],order=1)
    return q
az=np.radians(np.arange(0,360,.15));r=np.r_[np.arange(300,50000,70.),np.arange(50000,96000,140.)];hz={k:np.full((N+1,N+1),1e9) for k in B};V=np.vstack([p[::50] for p in L.values()]);ii=np.arange(len(az))
for x,y,zr in V:
    X=x+np.sin(az)[:,None]*r;Y=y+np.cos(az)[:,None]*r;q=look(X,Y);a=(q-zr-2.7-r**2/1.47e7)/r;i=a.argmax(1);px=X[ii,i];py=Y[ii,i];ok0=(a[ii,i]>-.02)&(q[ii,i]>0)
    for k,(x0,y0,st) in B.items():
        ok=ok0&(px>=x0)&(px<x0+N*st)&(py>=y0)&(py<y0+N*st)
        if k=='N': ok&=~((px<34700)&(py<49200))
        for di in(0,1):
            for dj in(0,1): np.minimum.at(hz[k],(((py[ok]-y0)//st).astype(int)+di,((px[ok]-x0)//st).astype(int)+dj),r[i[ok]])
T_=[(-13214+0,16587),(0,0)];LM=np.array([[(lo+3.7)*dtm.KX,(la-40.44)*dtm.KY] for lo,la in((-4.1478,40.589),(-4.1553,40.6417))])
TL={}
for k,(x0,y0,st) in B.items():
    gx,gy=grid(x0,y0,st,N);h=H[k];sky=hz[k]<1e8;d=LT.query(np.c_[gx.ravel(),gy.ravel()])[0].reshape(N+1,N+1)
    # a crest keeps its full height although the top falls between the points of the net
    crest=sky&(hz[k]>8000)&(np.hypot(gx-LM[0,0],gy-LM[0,1])>1500)&(np.hypot(gx-LM[1,0],gy-LM[1,1])>1500)&(h>=maximum_filter(h,3)-.18*st)
    o=np.arange(-st/2,st/2+1,st/4);m=h[crest]
    if st==100:
        for a_ in o:
            for b_ in o: m=np.fmax(m,f25(gx[crest]+a_,gy[crest]+b_))
        print(k,'crest points',crest.sum(),'raised by',np.percentile(m-h[crest],[50,90,100]).round(1));h[crest]=m
    tol=np.clip(d*.003,5,40) if st==100 else np.clip(d*.002,30 if k=='N' else 5,120);tol=np.where(h>1250,tol*.6,tol)*(2.6 if LOW else 1.15);TL[k]=np.where(sky,np.minimum(tol,(np.clip(hz[k]*.0014,4,20) if LOW else np.clip(hz[k]*.0007,2,14)) if st==100 else np.clip(hz[k]*.0005,14 if k=='N' else 4,40)),tol);print(k,'skyline points',sky.sum())
e=np.maximum(H['W'][:,N],H['E'][:,0]);H['W'][:,N]=H['E'][:,0]=e;TL['W'][:,N]=TL['E'][:,0]=np.minimum(TL['W'][:,N],TL['E'][:,0])
WT=set(map(tuple,json.load(open(R+'world.json'))['tiles']))
A=np.array([(0,0,N,N,N,0),(N,N,0,0,0,N)]);lv=[A]
while (abs(A[:,0]-A[:,4])+abs(A[:,1]-A[:,5])).max()>1:
    ax,ay,bx,by,cx,cy=A.T;mx,my=(ax+bx)//2,(ay+by)//2;A=np.r_[np.c_[cx,cy,ax,ay,mx,my],np.c_[bx,by,cx,cy,mx,my]];lv.append(A);assert len(lv)<22
def errs(k,force):
    x0,y0,st=B[k];h=H[k];tol=TL[k];err=np.where(force,9.,0.);inT=np.zeros((N+1,N+1),bool)
    for a_,b_ in WT: # under the detailed tiles no side is longer than 200 m
        i0,i1=int(np.ceil((a_*512-60-x0)/st)),int((a_*512+572-x0)//st);j0,j1=int(np.ceil((b_*512-60-y0)/st)),int((b_*512+572-y0)//st);inT[max(j0,0):max(j1+1,0),max(i0,0):max(i1+1,0)]=True
    for l in range(len(lv)-2,-1,-1):
        ax,ay,bx,by,cx,cy=lv[l].T;mx,my=(ax+bx)//2,(ay+by)//2;e=np.abs((h[ay,ax]+h[by,bx])/2-h[my,mx])/tol[my,mx];leg=np.maximum(abs(ax-cx),abs(ay-cy));e=np.where((leg>(4 if LOW else 2))&inT[my,mx],9.,e)
        if k=='N': # nothing where W and E are: their edge must run between triangles
            X=lv[l][:,0::2];Y=lv[l][:,1::2];e=np.where((X.min(1)<320)&(Y.min(1)<256)&((X.max(1)>320)|(Y.max(1)>256)),9.,np.where((X.max(1)<=320)&(Y.max(1)<=256),0,e))
        if l<len(lv)-2:
            for x,y in(((ax+cx)//2,(ay+cy)//2),((bx+cx)//2,(by+cy)//2)): e=np.maximum(e,err[y,x])
        np.maximum.at(err,(my,mx),e)
    return err
def mesh(k,err):
    out=[];stack=[tuple(t) for t in lv[0]]
    while stack:
        ax,ay,bx,by,cx,cy=stack.pop();mx,my=(ax+bx)//2,(ay+by)//2
        if abs(ax-cx)+abs(ay-cy)>1 and err[my,mx]>1: stack+=[(cx,cy,ax,ay,mx,my),(bx,by,cx,cy,mx,my)]
        elif k!='N' or max(ax,bx,cx)>320 or max(ay,by,cy)>256: out.append((ay*(N+1)+ax,by*(N+1)+bx,cy*(N+1)+cx))
    T=np.array(out);u,inv=np.unique(T,return_inverse=True);inv=inv.reshape(-1,3);v=np.c_[u%(N+1),u//(N+1)];a,b,c=(v[inv[:,q]] for q in range(3));s=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0]);inv[s<0]=inv[s<0][:,[0,2,1]];return v,inv
F={k:np.zeros((N+1,N+1),bool) for k in B}
for go in range(12): # until both sides split the common edge alike
    EW,EE=errs('W',F['W']),errs('E',F['E']);(vw,tw),(ve,te)=mesh('W',EW),mesh('E',EE);a=set(vw[vw[:,0]==N,1]);c=set(ve[ve[:,0]==0,1])
    if a==c: break
    for j in a|c: F['W'][j,N]=F['E'][j,0]=True
print('common edge',len(a),a==c,'rounds',go+1);M={'W':(vw,tw),'E':(ve,te)}
if not LOW:
    for k in 'NS': M[k]=mesh(k,errs(k,F[k]))
# how far each corner goes down while the tiles over it are shown: under the ground of the tiles, near (8 m) and far (32 m, distance.bake.ts), and under the tracks where they lie lower
Hs={}
for f_ in glob.glob(R+'packs/*'):
    for k,t in json.load(open(f_)).items(): Hs[tuple(map(int,k.split('_')))]=(np.frombuffer(base64.b64decode(t['h']),'<u2').reshape(65,65)[::2,::2]/20+500).astype(np.float32)
P=np.vstack([p[::2] for p in L.values()]);PT=cKDTree(P[:,:2]);cut=0
for (i,j),h in Hs.items():
    gx,gy=np.meshgrid(np.arange(33)*16.+i*512,np.arange(33)*16.+j*512);d,q=PT.query(np.c_[gx.ravel(),gy.ravel()],distance_upper_bound=45);ok=d<45;z=np.full(d.shape,9e9);z[ok]=P[q[ok],2]-3;c=h[::2,::2];w=np.zeros((33,33));w[::2,::2]=c;w[1::2,::2]=(c[1:]+c[:-1])/2;w[:,1::2]=(w[:,:-2:2]+w[:,2::2])/2;n=np.minimum(np.minimum(h,w-.5),z.reshape(33,33));cut+=(n<h-3).sum();Hs[i,j]=n
b64=lambda a,t:base64.b64encode(np.asarray(a).astype(t).tobytes()).decode()
for k,(v,inv) in M.items():
    x0,y0,st=B[k];z=H[k][v[:,1],v[:,0]];Q=np.c_[x0+v[:,0]*st,y0+v[:,1]*st].astype(float);snk=np.zeros(len(v))
    for t in inv:
        p=Q[t];lo=p.min(0);hi=p.max(0)
        if hi[0]-lo[0]>1700: continue
        ts=[(i,j) for i in range(int(lo[0]//512),int((hi[0]-1)//512)+1) for j in range(int(lo[1]//512),int((hi[1]-1)//512)+1) if (i,j) in Hs]
        if not ts: continue
        m=0;D_=(p[1,1]-p[2,1])*(p[0,0]-p[2,0])+(p[2,0]-p[1,0])*(p[0,1]-p[2,1])
        for i,j in ts:
            x=np.arange(33)*16.+i*512;y=np.arange(33)*16.+j*512;xi=(x>=lo[0]-1)&(x<=hi[0]+1);yi=(y>=lo[1]-1)&(y<=hi[1]+1)
            if not xi.any() or not yi.any(): continue
            gx,gy=np.meshgrid(x[xi],y[yi]);a1=((p[1,1]-p[2,1])*(gx-p[2,0])+(p[2,0]-p[1,0])*(gy-p[2,1]))/D_;b1=((p[2,1]-p[0,1])*(gx-p[2,0])+(p[0,0]-p[2,0])*(gy-p[2,1]))/D_;c1=1-a1-b1;ins=(a1>-.02)&(b1>-.02)&(c1>-.02)
            if ins.any(): m=max(m,float((a1*z[t[0]]+b1*z[t[1]]+c1*z[t[2]]-Hs[i,j][np.ix_(yi,xi)])[ins].max()))
        if m>62: print('deeper than 62 m at',Q[t].mean(0).round(),round(m,1))
        snk[t]=np.maximum(snk[t],min(m+1.5,63))
    if k in 'NS': # a hem 150 m deep along W and E (and N) closes what is left between two different nets
        g=[];e=[(int(t[q]),int(t[(q+1)%3])) for t in inv for q in range(3)];on=(lambda i:(v[i][1]==256 and v[i][0]<=320,v[i][0]==320 and v[i][1]<=256)) if k=='N' else (lambda i:(v[i][1]==0 and v[i][0]>=320,v[i][0]==N and v[i][1]<=256))
        for p_,q_ in e:
            if any(np.logical_and(on(p_),on(q_))): i=len(v);v=np.r_[v,v[[p_,q_]]];z=np.r_[z,z[[p_,q_]]-150];snk=np.r_[snk,0,0];g+=[(p_,i,q_),(q_,i,i+1)]
        inv=np.r_[inv,np.array(g)];print('hem',len(g)//2)
    n=dict(W='sierra',E='sierra_e',N='sierra_n',S='sierra_s')[k]+('_low' if LOW else '')+'.json';assert len(v)<65536
    json.dump(dict(x0=x0,y0=y0,step=st,n=N,v=b64(np.c_[v,np.round(z*10)].ravel(),'<u2'),t=b64(inv.ravel(),'<u2'),d=b64(np.ceil(snk*4),'u1')),open(n,'w'));print(n,len(v),'corners',len(inv),'triangles, max',z.max().round(0),os.path.getsize(n)//1000,'KB','sink',np.percentile(snk[snk>0],[50,90,99,100]).round(1) if (snk>0).any() else '')
