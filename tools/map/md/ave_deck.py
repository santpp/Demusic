"""Deck of the high-speed line where it passes over the old line, under its ballast. Run once, after b7.py."""
import json,numpy as np,sys
D='/home/user/Demusic/public/data/';t=next(t for t in json.load(open(D+'MSF.json'))['tracks'] if t['s'][0]==99800 and any(abs(t['p'][i]+3578450)<4000 and abs(t['p'][i+1]-5318503)<4000 for i in range(0,len(t['p']),3)))
P=np.array(t['p'],float).reshape(-1,3)/100;X=np.array([-35784.5,53185.03])
L=np.r_[0,np.cumsum(np.hypot(*np.diff(P[:,:2],axis=0).T))];q=np.arange(0,L[-1],.5);F=np.c_[[np.interp(q,L,P[:,k]) for k in range(3)]].T;m=np.hypot(*(F[:,:2]-X).T).argmin()
print('nearest',np.hypot(*(F[m,:2]-X)),F[m],len(P))
up=1 if F[min(m+100,len(F)-1)][2]>F[m][2] else -1;o_=lambda k:-10<k*up<5 # the open bridge of the map: 80 m on the lower side, 35 m on the other
p=[]
for k in (range(-11,7) if up>0 else range(-6,12)):
    f=F[np.clip(m+k*8,0,len(F)-1)];p+=[round(f[0]*100),round(f[1]*100),round(f[2]*100-75),round(f[2]*100-(980 if abs(k)<2 else 650 if o_(k) else 300)),1 if o_(k) else 0]
b=json.load(open(D+'bridges.json'))
if not any(abs(o['p'][0]-p[0])<900 and abs(o['p'][1]-p[1])<900 for o in b): b.append({'w':9,'c':10,'f':0,'p':p,'d':[]});json.dump(b,open(D+'bridges.json','w'),separators=(',',':'))
