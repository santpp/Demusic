"""Ground round Cercedilla fitted again to the IGN 2 m model. The first tiles had it eased 0.62:1 from the bed, which filled the street below the line on
the left, closed the underbridge and cut the hollows before both tunnels too wide. Heights of the 8 m net are chosen so that the drawn triangles
follow the model, stay under every ballast bed, and stay under the banks and walls that src/stations/cercanias/cercedilla.ts draws itself (its
heights are written to cedground.ts). Usage: ground_ced.py <folder of lib.py with the terrain> (runs once, on the tiles as b7.py left them)."""
import json,base64,numpy as np,os,sys
from scipy.sparse import coo_matrix,diags
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree
R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..'))+'/';D=R+'public/data/';IGN=os.path.abspath(sys.argv[1]);os.chdir(IGN);sys.path.insert(0,IGN);import lib
j=json.load(open(D+'C8BF.json'));P=np.array(j['xyz']).reshape(-1,3)/100;s0=j['stations'][-1]['s'];A0,A1=-470,390
def base(a): s=s0+np.asarray(a,float);i=(s//10).astype(int);u=(s/10-i)[...,None];p=P[i]*(1-u)+P[i+1]*u;t=P[np.minimum(i+2,len(P)-1),:2]-P[i-1,:2];t=t/np.hypot(t[...,0],t[...,1])[...,None];return p,np.stack([t[...,1],-t[...,0]],-1)
def pt(a,d): p,r=base(a);return p[...,:2]+r*np.asarray(d,float)[...,None],p[...,2]
ca=np.arange(A0,A1,.5);cp,cr=base(ca);CT=cKDTree(cp[:,:2])
def ad(q): _,i=CT.query(q);return ca[i],((q-cp[i,:2])*cr[i]).sum(-1),cp[i,2]
mdt=lambda q:lib.mdt(q[...,0].ravel(),q[...,1].ravel()).reshape(q.shape[:-1])
packs={};
def tile(a,b):
    f=f'{a>>2}_{b>>2}.json'
    if f not in packs: packs[f]=json.load(open(D+'packs/'+f))
    return packs[f].get(f'{a}_{b}')
# ---- the streets first: the lower one runs along the foot of the wall, clear of the houses, the road goes on under the line
c0=base(0.)[0][:2];keys=[(a,b) for a in range(int((c0[0]-480)//512),int((c0[0]+480)//512)+1) for b in range(int((c0[1]-480)//512),int((c0[1]+480)//512)+1) if tile(a,b)]
near=lambda q,a,d,e=3.:abs(q[0]-a)<e and abs(q[1]-d)<e
def world(a,d,ox,oy): q=pt(np.array([a]),np.array([d]))[0][0];return [int(round((q[0]-ox)*10)),int(round((q[1]-oy)*10))]
for a,b in keys:
    t=tile(a,b);ox,oy=a*512,b*512;rr=t['r'];up=dn=None
    for k,r in enumerate(rr):
        q=np.array(r[1:],float).reshape(-1,2)/10+[ox,oy];s,d,_=ad(q)
        if r[0]==5 and near((s[0],d[0]),-122,-75) and near((s[-1],d[-1]),156,-29):
            for i in range(len(s)):
                if -12<s[i]<112: r[1+i*2:3+i*2]=world(s[i],np.interp(s[i],[-12,15,43,60,112],[-21.3,-20.1,-19.5,-19.9,-20.6]),ox,oy)
            t['q'][k*4:k*4+4]=[19,0,0,0]
        if r[0]==11 and near((s[0],d[0]),19,-19): rr[k]=None # steps through the wall
        if r[0]==4 and near((s[-1],d[-1]),163,-14): up=k
        if r[0]==4 and near((s[0],d[0]),162,10): dn=k
    if up is not None and dn is not None: rr[up]=rr[up]+world(162.6,-2,ox,oy)+rr[dn][1:];rr[dn]=None;t['q'][up*4:up*4+4]=[32,0,8,0];print('road goes under the line in',a,b)
    if None in rr: q=t['q'];t['q']=[v for k in range(len(rr)) if rr[k] is not None for v in q[k*4:k*4+4]];t['r']=[r for r in rr if r is not None]
# ---- what the station draws itself: everything between the beds and these lines
FOOT=[(-216,-26),(-206,-28),(-190,-28),(-90,-28.5),(-70,-31),(-55,-30),(-42,-26),(-30,-22),(-16,-19),(-14,-17.4),(118,-17.4),(122,-20),(134,-22),(150,-22)] # foot of the bank and of the wall, left
foot=lambda a:np.interp(a,*np.array(FOOT,float).T)
def own(a,d): return ((a>-216)&(a<150)&(d<-9)&(d>foot(a)))|((a>=134)&(a<=190)&(np.abs(d)<22))|(((a>-306)&(a<=-216)|(a>=222)&(a<264))&(np.abs(d)<22))
wall=lambda a,d:(a>-15)&(a<119)&(d<-9)
way=lambda a,d:(np.abs(a-162.3)<5.3)&(np.abs(d)<24) # floor of the underbridge
aa,dd=np.meshgrid(np.arange(-460,384,2.),np.arange(-70,71,2.));aa,dd=aa.ravel(),dd.ravel();Q,Z=pt(aa,dd);T=mdt(Q);w=np.ones(len(T));cap=np.zeros(len(T),bool);o=own(aa,dd)
T=np.where(wall(aa,dd)&o,np.maximum(T,Z-1.6),T);T=np.where(o&(((dd<-6)&(aa>-216)&(aa<222))|(np.abs(dd)<=6)),np.minimum(T,Z-1),T);cap|=o;w[o]=.03;T[o]-=.25
u=way(aa,dd);T[u]=Z[u]-9.45;w[u]=20;cap[u]=False
st=(aa>-12)&(aa<150)&(dd<-17.5)&(dd>-26);w[st]=4 # the street
S=[(Q,T,w,cap)]
BED=[]
# rail beds: never above the foot of the ballast, nor inside the line's own tunnels
def bed(p,skip):
    n=len(p);f=np.arange(0,n-1.001,.12);i=f.astype(int);v=(f-i)[:,None];q=p[i]*(1-v)+p[i+1]*v;t=p[i+1,:2]-p[i,:2];t/=np.maximum(np.hypot(*t.T),1e-6)[:,None];r=np.c_[t[:,1],-t[:,0]];m=~skip(i);q,r=q[m],r[m];s,_,zo=ad(q[:,:2]);o=~(tn[((s+s0)//10).astype(int)]&(np.abs(q[:,2]-zo)<3));q,r,s=q[o],r[o],s[o];BED.append(q[np.abs(s)<300]);k=(s>A0+5)&(s<A1-6)&(np.hypot(*(q[:,:2]-c0).T)<460)&(np.abs(s-162.3)>13);q,r=q[k],r[k]
    for e in(0,-1.6,1.6,-2.8,2.8): S.append((q[:,:2]+r*e,q[:,2]-1.0,np.full(len(q),3.),np.ones(len(q),bool)))
fl=lambda s:[b for a,b in j['flags'] if a<=max(0,s)][-1]
tn=np.array([bool(fl(i*10)&1) for i in range(len(P))]);bed(P,lambda i:tn[i]|tn[np.minimum(i+1,len(P)-1)])
for t in j['tracks']:
    if t['s'][1]>s0-500 and not t['t']: bed(np.array(t['p'],float).reshape(-1,3)/100,lambda i:np.zeros(len(i),bool))
Q=np.vstack([s[0] for s in S]);T,w,cap=(np.concatenate([s[k] for s in S]) for k in(1,2,3));ok=~np.isnan(T);Q,T,w,cap=Q[ok],T[ok],w[ok],cap[ok]
# ---- heights of the net, on the triangles as they are drawn
H={}
for a,b in keys:
    h=np.frombuffer(base64.b64decode(tile(a,b)['h']),'<u2').reshape(65,65)/20+500
    for y in range(65):
        for x in range(65): H[a*64+x,b*64+y]=h[y,x]
i=np.floor(Q/8).astype(int);f=Q/8-i;x,y=f.T;loc=((i[:,0]%64+i[:,1]%64)%2)==1;C=np.zeros((len(Q),4)) # weights of 00,10,01,11
m=loc&(x>y);C[m]=np.c_[1-x,x-y,0*x,y][m];m=loc&~(x>y);C[m]=np.c_[1-y,0*x,y-x,x][m];m=~loc&(x+y<1);C[m]=np.c_[1-x-y,x,y,0*x][m];m=~loc&~(x+y<1);C[m]=np.c_[0*x,1-y,1-x,x+y-1][m]
vid={};rows,cols,vals=[],[],[]
for n in range(len(Q)):
    for k,(p,q) in enumerate(((0,0),(1,0),(0,1),(1,1))):
        if C[n,k]>1e-9: rows.append(n);cols.append(vid.setdefault((i[n,0]+p,i[n,1]+q),len(vid)));vals.append(C[n,k])
V=np.array(list(vid));h0=np.array([H[tuple(v)] for v in V]);M=coo_matrix((vals,(rows,cols)),shape=(len(Q),len(V))).tocsr();s,d,_=ad(V*8.);rim=np.maximum(0,np.abs(d)-56)/8+np.maximum(0,A0+18-s)/8+np.maximum(0,s-A1+18)/8;reg=.06+40*np.minimum(1,rim)
h=h0.copy()
g=np.array([(x,y) for x in range(-8,9,4) for y in range(-8,9,4)]);m=mdt((V[:,None]*8.+g[None]).reshape(-1,2)).reshape(len(V),-1);lo=np.minimum(m.min(1)-3,h0-6);hi=m.max(1)+.8 # no wild points where little holds a corner
for it in range(40):
    bt=np.clip(h,lo,hi);bw=np.where(np.abs(bt-h)>.01,40.,0)if it else 0*h
    r=M@h-T;on=np.where(cap,np.where(r>0,np.where(w<.1,30,60),w*(w<.1)),w);h2=spsolve((M.T@diags(on)@M+diags(reg+bw)).tocsc(),M.T@(on*T)+reg*h0+bw*bt)
    if np.abs(h2-h).max()<.01: break
    h=h2
h=np.clip(h,lo-1,hi+.3)
r=M@h-T;k=cap&(w>1)&(r>.25);s_,d_,z_=ad(Q[k]);print('high',sorted({(int(a//10*10),int(d//2*2),round(float(v),1)) for a,d,v in zip(s_,d_,r[k])}));print('rounds',it,'over beds',round(float(r[cap&(w>1)].max()),2),'elsewhere rms',round(float(np.sqrt((r[~cap]**2).mean())),2),'moved',int((np.abs(h-h0)>.05).sum()),'max',round(float(np.abs(h-h0).max()),1))
new={tuple(v):q for v,q in zip(V,h)}
for a,b in keys:
    t=tile(a,b);ox,oy=a*512,b*512;t['h']=base64.b64encode(np.array([[round((new.get((a*64+x,b*64+y),H[a*64+x,b*64+y])-500)*20) for x in range(65)] for y in range(65)],'<u2').tobytes()).decode()
    if t.get('f'): q=np.array(t['f'],float).reshape(-1,4);s,d,_=ad(q[:,1:3]/10+[ox,oy]);k=(s>-15)&(s<119)&(np.abs(d+17.5)<2);t['f']=np.array(t['f']).reshape(-1,4)[~k].ravel().tolist()
    q=np.array(t['t'],float).reshape(-1,2)
    if len(q): s,d,_=ad(q/10+[ox,oy]);bad=((s>-15)&(s<119)&(d<-6)&(d>-27.5))|((np.abs(s-162.3)<8)&(np.abs(d)<36))|((s>-30)&(s<60)&(d>-14)&(d<-4));print(a,b,'trees off',int(bad.sum()));t['t']=np.array(t['t']).reshape(-1,2)[~bad].ravel().tolist()
for f,p in packs.items(): open(D+'packs/'+f,'w').write(json.dumps(p,separators=(',',':'),ensure_ascii=False))
# ---- fine heights for the station's own banks: twentieths of a metre over the rails + 400, two letters each in base 36
B=np.vstack(BED);BT=cKDTree(B[:,:2])
def drawn(q): # height of the tiles as they are drawn now
    i=np.floor(q/8).astype(int);x,y=(q/8-i).T;g=lambda p,r:np.array([new.get((a+p,b+r),H.get((a+p,b+r),0)) for a,b in i]);A,B_,C_,E=g(0,0),g(1,0),g(0,1),g(1,1);odd=((i[:,0]%64+i[:,1]%64)%2)==1
    return np.where(odd,np.where(x>y,A+(B_-A)*x+(E-B_)*y,A+(C_-A)*y+(E-C_)*x),np.where(x+y<1,A+(B_-A)*x+(C_-A)*y,E+(C_-E)*(1-x)+(B_-E)*(1-y)))
def grid(a0,a1,sa,d0,d1,sd,tiles=False):
    a=np.arange(a0,a1+.1,sa);d=np.arange(d0,d1+.1,sd);X,Y=np.meshgrid(a,d,indexing='ij');q,z=pt(X,Y);h=np.nan_to_num(mdt(q)-z);e,k=BT.query(q);h=drawn(q.reshape(-1,2)).reshape(z.shape)-z if tiles else np.where((e<3.6)&~((np.abs(X-162.3)<9)&(np.abs(Y)>9)),np.minimum(h,B[k,2]-z-1),h);v=np.round(h*20+400).clip(0,1295).astype(int);dg='0123456789abcdefghijklmnopqrstuvwxyz';return f"{{ a: [{a0}, {sa}, {len(a)}], d: [{d0}, {sd}, {len(d)}], h: '{''.join(dg[k//36]+dg[k%36] for k in v.ravel())}' }}"
open(R+'src/stations/cercanias/cedground.ts','w').write('// Written by tools/map/c8b/ground_ced.py: official ground (IGN 2 m) round Cercedilla, metres ahead of the centre and right of the line; twentieths of a metre over the rails + 400, two digits in base 36.\nexport const CED = {\n  /** Bank and wall above the street, left. */ left: '+grid(-216,232,4,-32,-6,2)+',\n  /** Round the underbridge, right. */ right: '+grid(128,232,4,6,28,2)+',\n  /** Cutting before the tunnel from Los Molinos. */ south: '+grid(-306,-214,4,-26,26,2)+',\n  /** Cutting before the tunnel at the far end. */ north: '+grid(220,264,4,-26,26,2)+',\n  /** The street below the wall as the landscape draws it. */ street: '+grid(-60,152,2,-30,-15,1.5,True)+',\n};\n')
