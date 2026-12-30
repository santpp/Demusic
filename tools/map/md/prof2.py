import pickle,sys,json,numpy as np
sys.path.insert(0,'./');sys.path.insert(0,'/tmp/claude-0/s/344816210661/scratchpad/md/ign');import os
D0=pickle.load(open('prof.pkl','rb'));os.chdir('ign');import lib
from shapely.geometry import LineString
from scipy.ndimage import gaussian_filter1d as gf
W=set(map(tuple,json.load(open('/home/user/Demusic/public/data/world.json'))['tiles']));OP={(a>>2,b>>2) for a,b in W}
for n,o in D0.items():
    c=o['c'];d=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))];S=np.arange(0,d[-1],10);x=np.interp(S,d,c[:,0]);y=np.interp(S,d,c[:,1]);z=lib.mdt(x,y);t=np.interp(S,d,o['t'].astype(float))>.5;b=np.interp(S,d,o['b'].astype(float))>.5
    from scipy.ndimage import binary_dilation as bd
    bad=bd(t,iterations=4)|bd(b,iterations=2)|np.isnan(z);zz=z.copy();zz[bad]=np.interp(S[bad],S[~bad],z[~bad]);zz=gf(zz,25)
    g=np.gradient(zz,10)*1000;g=gf(g,20);k=np.abs(np.gradient(np.unwrap(np.arctan2(np.gradient(gf(y,3)),np.gradient(gf(x,3))))))/10;R=1/np.maximum(np.percentile(k,99),1e-6)
    print('==',n,'alt min/max %.0f %.0f'%(zz.min(),zz.max()),'cima en km %.1f'%(S[zz.argmax()]/1000),'rampa máx ‰ %.0f'%np.abs(g).max(),'media abs %.1f'%np.abs(g).mean(),'subida total %.0f'%np.clip(np.diff(zz),0,None).sum(),'radio p99 %.0f'%R)
    for m,s in o['st']: print('  %-28s km %5.1f  %4.0f m'%(m,s/1000,np.interp(s,S,zz)))
    e=np.flatnonzero(np.diff(np.r_[0,t.astype(int),0]));print('  túneles',[(round(a/100,2),int((c_-a)*10)) for a,c_ in zip(e[::2],e[1::2])]);e=np.flatnonzero(np.diff(np.r_[0,b.astype(int),0]));print('  puentes',[(round(a/100,2),int((c_-a)*10)) for a,c_ in zip(e[::2],e[1::2])])
    cov=t.copy();dz=z-zz;print('  terraplén/trinchera >8 m: %.1f km'%((np.abs(dz)>8).sum()/100))
    for w in(500,1000):
        T={(int((X+a)//512),int((Y+b_)//512)) for X,Y in zip(x[::5],y[::5]) for a in range(-w,w+1,250) for b_ in range(-w,w+1,250)}-W;print('  pasillo ±%d m: casillas %d paquetes nuevos %d'%(w,len(T),len({(a>>2,b_>>2) for a,b_ in T}-OP)))
