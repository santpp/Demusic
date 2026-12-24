import math,io,os,requests,numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
def t(lon,lat,z): n=2**z; return (lon+180)/360*n,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n
def grab(z,b,fn):
    x0,y0=t(b[0],b[3],z);x1,y1=t(b[2],b[1],z);X=range(int(x0),int(x1)+1);Y=range(int(y0),int(y1)+1)
    A=np.zeros((len(Y)*256,len(X)*256),np.float32)
    def g(q):
        x,y=q
        for k in range(4):
            try:
                r=requests.get(f'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png',timeout=20);r.raise_for_status();break
            except Exception as e: err=e
        else: raise err
        a=np.asarray(Image.open(io.BytesIO(r.content)).convert('RGB')).astype(np.float32)
        A[(y-Y[0])*256:(y-Y[0]+1)*256,(x-X[0])*256:(x-X[0]+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
    with ThreadPoolExecutor(16) as p: list(p.map(g,[(x,y) for x in X for y in Y]))
    np.savez(fn,A=A,x0=X[0],y0=Y[0],z=z); print(fn,A.shape,A.min(),A.max())
grab(13,(-4.06,40.33,-3.32,40.69),'dem13'); grab(10,(-4.6,40.0,-3.0,41.2),'dem10')
