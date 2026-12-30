from b1 import *
import oget,io,os
from PIL import Image,ImageDraw
from concurrent.futures import ThreadPoolExecutor
from scipy.ndimage import map_coordinates
out,E,A,pen=pickle.load(open('b1.pkl','rb'))
c=np.vstack([E[i]['co'][::k] for i,k in out['F']]);L=LineString(c)
def tile(a):
    f=f'air/{a[0]}_{a[1]}.jpg'
    if not os.path.exists(f): oget.get((a[0]*256,a[1]*256,a[0]*256+256,a[1]*256+256,1280,1280),f)
    return a
def one(n,p,a0=-330,a1=330,h=62):
    s0=L.project(Point(p));S=np.arange(a0,a1,.25);D=np.arange(-h,h,.25)
    q=np.array([L.interpolate(s0+s).coords[0] for s in S]);from scipy.ndimage import gaussian_filter1d as g;t=np.gradient(g(q,40,axis=0,mode='nearest'),axis=0);t/=np.hypot(*t.T)[:,None];r=np.c_[t[:,1],-t[:,0]]
    X=q[None,:,0]+D[:,None]*r[None,:,0];Y=q[None,:,1]+D[:,None]*r[None,:,1];K=set(zip(np.floor(X/256).astype(int).ravel()[::50],np.floor(Y/256).astype(int).ravel()[::50]))
    with ThreadPoolExecutor(4) as e: list(e.map(tile,K))
    o=np.zeros(X.shape+(3,),np.uint8)
    for a,b in K:
        im=np.asarray(Image.open(f'air/{a}_{b}.jpg').convert('RGB'));m=(np.floor(X/256)==a)&(np.floor(Y/256)==b);u=((X[m]-a*256)*5).astype(int).clip(0,1279);v=(1279-(Y[m]-b*256)*5).astype(int).clip(0,1279);o[m]=im[v,u]
    im=Image.fromarray(o);d=ImageDraw.Draw(im)
    for k,s in enumerate(S):
        if s%50==0: d.line([(k,0),(k,8)],fill=(255,0,0));d.text((k+2,0),str(int(s)),fill=(255,255,0))
    for y in range(-60,61,10): v=(y+h)*4;d.line([(0,v),(6,v)],fill=(255,0,0));d.text((8,v-5),str(y),fill=(255,255,0))
    return im
if __name__=='__main__':
    im=[one(n,p) for (n,_),p in zip(NM,P0)]
    for i,x in enumerate(im): x.save(f'strip{i}.png');print(x.size)
    o=Image.new('RGB',(im[0].width,sum(x.height+6 for x in im[:3])));y=0
    for x in im[:3]: o.paste(x,(0,y));y+=x.height+6
    o.save('sA.png');o=Image.new('RGB',(im[0].width,sum(x.height+6 for x in im[3:])));y=0
    for x in im[3:]: o.paste(x,(0,y));y+=x.height+6
    o.save('sB.png')
