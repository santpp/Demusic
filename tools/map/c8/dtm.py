import os,re,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,map_coordinates
import math
LON0,LAT0=-3.70,40.44;KX=math.cos(math.radians(LAT0))*6378137*math.pi/180;KY=6378137*math.pi/180
def mosaic(files,cell,box,near=None):
    lo0,lo1,la0,la1=box;nx=int(round((lo1-lo0)/cell));ny=int(round((la1-la0)/cell));M=np.full((ny,nx),np.nan,np.float32)
    for f in files:
        i=Image.open(f);t=i.tag_v2;a=np.asarray(i).astype(np.float32);sx,sy=t[33550][:2];x0,y0=t[33922][3:5];h,w=a.shape
        c0=int(math.ceil((x0-lo0)/cell-.5));c1=int(math.ceil((x0+w*sx-lo0)/cell-.5));r0=int(math.ceil((la1-y0)/cell-.5));r1=int(math.ceil((la1-y0+h*sy)/cell-.5))
        c0=max(c0,0);r0=max(r0,0);c1=min(c1,nx);r1=min(r1,ny)
        cc=np.clip(((lo0+(np.arange(c0,c1)+.5)*cell-x0)/sx).astype(int),0,w-1);rr=np.clip(((y0-(la1-(np.arange(r0,r1)+.5)*cell))/sy).astype(int),0,h-1)
        v=a[np.ix_(rr,cc)];v[v<100]=np.nan;M[r0:r1,c0:c1]=v
    return M
class G:
    def __init__(s,M,cell,box,sm):
        s.b=box;s.c=cell;ok=~np.isnan(M);w=gaussian_filter(ok.astype(np.float32),sm);s.A=gaussian_filter(np.where(ok,M,0),sm)/np.maximum(w,1e-3);s.A[w<.5]=np.nan
    def __call__(s,x,y):
        lon=np.atleast_1d(x)/KX+LON0;lat=np.atleast_1d(y)/KY+LAT0
        return map_coordinates(s.A,[(s.b[3]-lat)/s.c-.5,(lon-s.b[0])/s.c-.5],order=1,mode='constant',cval=np.nan)
def near(sm=1.2):
    if not os.path.exists('near.npz'):
        F=[f'dtm/b/{f}' for f in os.listdir('dtm/b')];np.savez('near.npz',M=mosaic(F,.000045,(-4.24,-3.60,40.41,40.68)))
    return G(np.load('near.npz')['M'],.000045,(-4.24,-3.60,40.41,40.68),sm)
def far(sm=.6):
    F=[f'dtm/{f}' for f in os.listdir('dtm') if f.startswith('far_')];b=(-4.50,-3.90,40.42,40.92);return G(mosaic(F,.000225,b),.000225,b,sm)
