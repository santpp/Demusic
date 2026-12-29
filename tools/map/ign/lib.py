import numpy as np,json,os,math
from scipy.ndimage import map_coordinates
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../public/data/');_c={}
def box(x,y):
    if (x,y) not in _c: f=f'g/t_{x}_{y}.npy';_c[x,y]=np.load(f)[::-1] if os.path.exists(f) else None
    return _c[x,y]
def mdt(x,y):
    """Terrain at local metres; arrays are south up, 2 m cells, one cell of margin."""
    x=np.atleast_1d(np.asarray(x,float));y=np.atleast_1d(np.asarray(y,float));o=np.full(x.shape,np.nan);a=np.floor(x/2048).astype(int);b=np.floor(y/2048).astype(int)
    for k in set(zip(a.ravel(),b.ravel())):
        A=box(*k)
        if A is None: continue
        m=(a==k[0])&(b==k[1]);o[m]=map_coordinates(A,[(y[m]-k[1]*2048+2)/2-.5,(x[m]-k[0]*2048+2)/2-.5],order=1,mode='nearest')
    # the building pit of the fifth tower (Caleido), filled since the survey
    m=(x>835)&(x<1062)&(y>4025)&(y<4365);o[m]=np.maximum(o[m],np.interp(x[m],[835,900,980,1005],[727.5,729.3,731.6,731.9]));return o
def route(k): j=json.load(open(D+k+'.json'));P=np.array(j['xyz'],float).reshape(-1,3)/100;f=np.zeros(len(P),int);[f.__setitem__(slice(int(np.ceil(s/10)),None),b) for s,b in j['flags']];return j,P,f
