"""Height of the high-speed line, which has its own: the official ground smoothed, and a bridge where it passes over the old line."""
import numpy as np,os
from scipy.ndimage import gaussian_filter1d as _g,median_filter as _m
X0=np.array([-35784.5,53185.03])
def ave(e): return 'Burgos' in (e.get('name') or '')
def height(c,mdt):
    h=mdt(c[:,0],c[:,1]);bad=np.isnan(h);h[bad]=np.interp(np.where(bad)[0],np.where(~bad)[0],h[~bad]) if (~bad).any() else 1035
    k=np.hypot(*(c-X0).T)<9;i=np.arange(len(c))
    if k.any(): h[k]=np.interp(i[k],i[~k],h[~k])
    return _g(_m(h,15,mode='nearest'),10,mode='nearest')+.3,np.hypot(*(c-X0).T)<14
