"""Points and sidings of the new stretches (C-8a beyond El Escorial, C-8b beyond Villalba), measured on the PNOA photographs.

The map lacks some crossovers, has others 10 m off or with impossible curves, and lets sidings end in mid-air. Here the side tracks are laid
anew: metres along the route from the station's stop, and to the right of the player's track on the way out (C8SF, C8BF). A point starts where
the curve leaves its track, 2.5 m before the blade. Both directions get the same tracks. The running lines (`xyz` of either direction) stay.
Run it once on the files as b1..b7 leave them. `python3 tracks.py [public/data]`, then bed.py."""
import json,sys,os
import numpy as np
from scipy.interpolate import PchipInterpolator
DIR=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../public/data')
load=lambda k:json.load(open(f'{DIR}/{k}.json'))
# Beyond the end of the route at Santa María: the two running lines every 20 m from the map, height on the 2 m terrain model
GO=np.array([(-48713.9,14309.9,1070.3),(-48733,14304,1070.6),(-48752.1,14298,1070.9),(-48809.4,14280.2,1071.7),(-48866.7,14262.3,1072.6),(-48923.9,14244.5,1073.5),(-48981.2,14226.6,1074.4),(-49038.5,14208.7,1075.3),(-49057.7,14203.3,1075.6),(-49077.2,14198.6,1075.9),(-49096.7,14194.1,1076.2),(-49116.4,14191.1,1076.6),(-49136.2,14188,1076.9),(-49156.1,14186.5,1077.2),(-49176.1,14185.4,1077.5),(-49196.1,14185.6,1077.8),(-49216.1,14186.1,1078.2),(-49236.1,14187,1078.5)])
def beyond(j,apart):
    """The player's track carried on, `apart` metres to the right of the line on its left."""
    e=np.array(j['xyz'][-3:],float)/100;b=np.array(j['xyz'][-6:-3],float)/100;L=np.r_[0,np.cumsum(np.hypot(*np.diff(GO[:,:2],axis=0).T))];g=np.arange(0,L[-1],5);G=np.c_[[PchipInterpolator(L,GO[:,i])(g) for i in range(3)]].T;t=np.gradient(G[:,:2],axis=0);t/=np.hypot(*t.T)[:,None];G[:,:2]+=np.c_[t[:,1],-t[:,0]]*apart
    P=np.vstack([b,e,G[(G[:,:2]-e[:2])@(e[:2]-b[:2])>250]]);l=np.r_[0,np.cumsum(np.hypot(*np.diff(P[:,:2],axis=0).T))];l-=l[1];x=np.arange(10,l[-1],10.);return np.c_[[PchipInterpolator(l,P[:,i])(x) for i in range(3)]].T
class Axis:
    """Metres along and to the right of a route."""
    def __init__(s,j,beyond=None): s.X=np.array(j['xyz'],float).reshape(-1,3)/100;s.end=(len(s.X)-1)*10.;s.X=s.X if beyond is None else np.vstack([s.X,beyond]);s.n=len(s.X);s.top=(s.n-1)*10.
    def sd(s,p):
        p=np.atleast_2d(np.asarray(p,float))[:,:2];S=np.zeros(len(p));O=S.copy();A=s.X[:-1,:2];U=np.diff(s.X[:,:2],axis=0);L=(U**2).sum(1)
        for q,x in enumerate(p):
            w=x-A;t=(w*U).sum(1)/L;c=np.clip(t,0,1);e=((w-U*c[:,None])**2).sum(1);i=int(e.argmin());k=t[i] if i in(0,s.n-2) else c[i];v=x-A[i]-U[i]*k;S[q]=(i+k)*10;O[q]=(U[i,1]*v[0]-U[i,0]*v[1])/np.sqrt(L[i])
        return S,O
    def xyz(s,S,O):
        S=np.asarray(S,float);g=np.arange(s.n)*10.;S=np.clip(S,0,s.top);p=np.array([s.at(x) for x in S]);a=np.array([s.at(min(x+1,s.top)) for x in S]);b=np.array([s.at(max(x-1,0)) for x in S]);t=a-b;t/=np.hypot(*t.T)[:,None]
        return np.c_[p+np.c_[t[:,1],-t[:,0]]*np.asarray(O,float)[:,None],np.interp(S,g,s.X[:,2])]
    def at(s,x):
        u=min(max(x/10,0),s.n-1.0001);i=int(u);t=u-i;P=s.X[:,:2];b,c=P[i],P[i+1];a=P[i-1] if i else 2*b-c;d=P[i+2] if i+2<s.n else 2*c-b
        return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
def turn(L,e,t):
    """Shares of the way across, of 0..1 along it: curve, straight at slope t, counter-curve."""
    R=(t*L-abs(e))/t**2
    if R<170 or 2*R*t>L: t=2*abs(e)/L;R=L/2/t # no straight between
    def f(x): x=np.asarray(x,float);a=R*t;return np.where(x<a,x*x/2/R,np.where(x<L-a,t*x-t*t*R/2,abs(e)-(L-x)**2/2/R))/abs(e)
    return f,R,t
class Lay:
    def __init__(s,out,back): s.F,s.B=load(out),load(back);s.names=(out,back);s.A,s.C=Axis(s.F,beyond(s.F,4.8) if out=='C8SF' else None),Axis(s.B);s.new=[];s.gone=[];s.log=[];s.ends=[];s.walks=[];s.twice=None
    def st(s,n): s.o=next(x['s'] for x in s.F['stations'] if x['name'].startswith(n));s.name=n
    def curve(s,*q): """Track through points (along, right)."""; q=np.array(q,float);f=PchipInterpolator(q[:,0],q[:,1]);return lambda x:f(np.clip(x,q[0,0],q[-1,0]))
    def own(s,x): return np.asarray(x,float)*0
    def other(s,a,b):
        """The other running line between two places."""
        S=np.arange(a,b+.1,5);p=s.A.xyz(S+s.o,S*0);t,_=s.C.sd(p);q=s.C.xyz(np.linspace(t.min()-30,t.max()+30,int((np.ptp(t)+60)/4)),np.zeros(int((np.ptp(t)+60)/4)));u,v=s.A.sd(q);i=np.argsort(u);u=u[i]-s.o;v=v[i];return lambda x:np.interp(x,u,v)
    def main(s,*q):
        """A track that is there already: the one that passes a place, or the pieces that pass several."""
        U=[];V=[]
        for sample in q:
            best=None
            for t in s.F['tracks']:
                p=np.array(t['p'],float).reshape(-1,3)/100
                if t.get('laid') or t['s'][0]>s.o+sample[0]+40 or t['s'][1]<s.o+sample[0]-40: continue
                u,v=s.A.sd(p);u=u-s.o;i=np.argsort(u);u=u[i];v=v[i]
                if u[0]<=sample[0]<=u[-1]:
                    e=abs(np.interp(sample[0],u,v)-sample[1])
                    if best is None or e<best[0]: best=(e,u,v)
            assert best and best[0]<1.2,(s.name,sample,best and best[0]);U.append(best[1]);V.append(best[2])
        u,i=np.unique(np.concatenate(U).round(2),return_index=True);v=np.concatenate(V)[i];f=lambda x:np.interp(x,u,v);f.u=u;return f
    def lay(s,S,O,stop=0,only=None): s.new.append((s.A.xyz(np.asarray(S)+s.o,O),stop,only))
    def cross(s,a,b,sa,sb,t=.11,ends=None,stop=0):
        """From track a at sa over to track b at sb; `ends`: goes on along b to there, with a buffer."""
        lo,hi=min(sa,sb),max(sa,sb);L=hi-lo;x=np.linspace(0,L,max(6,int(round(L/5)))+1);S=sa+np.sign(sb-sa)*x;e=float(b(sb)-a(sb));f,R,t=turn(L,e,t);O=a(S)+(b(S)-a(S))*f(x);s.log.append(f'{s.name[:9]} {sa:.0f}>{sb:.0f} apart {abs(e):.1f} R {R:.0f} 1:{1/t:.0f}')
        if ends is not None: g=np.arange(sb,ends,np.sign(ends-sb)*8.)[1:];g=np.r_[g,ends];S=np.r_[S,g];O=np.r_[O,b(g)]
        s.lay(S,O,stop)
    def drop(s,*q): """Takes out the mapped tracks that pass these places."""; s.gone+=[(s.o+a,d,None) for a,d in q]
    def keep(s,q,a,b): """Leaves of a mapped track only what lies between a and b."""; s.gone.append((s.o+q[0],q[1],(s.o+a,s.o+b)))
    def buffer(s,*q): """Mapped tracks that end at a buffer here."""; s.ends+=[(s.o+a,d) for a,d in q]
    def walk(s,at,a,b,pale=0): """Foot crossing at rail level from a to b across the tracks."""; s.walks.append((s.o+at,a,b,pale))
    def write(s):
        for j,A,k in((s.F,s.A,s.names[0]),(s.B,s.C,s.names[1])):
            out=[t for t in j['tracks'] if not t.get('laid')];n0=len(out)
            for t in out: # a corner in the metre gauge west of Cercedilla
                if t.get('g') and not t.get('even') and s.A.sd([[t['p'][0]/100,t['p'][1]/100]])[0][0]<s.o-400:
                    q=np.array(t['p'],float).reshape(-1,3)
                    for _ in range(6): q[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4
                    t['p']=[int(x) for x in np.round(q).ravel()];t['even']=1
                    # its yard tracks leave it on the slope, not at the foot
                    rail=lambda u:np.interp(u,np.arange(s.A.n)*10.,s.A.X[:,2]);u=s.A.sd(q/100)[0];i=np.argsort(u);up=(q[:,2]/100-rail(u))[i];u=u[i]
                    for w in out:
                        if w.get('g') and w is not t and not w.get('even'): r=np.array(w['p'],float).reshape(-1,3);v=s.A.sd(r/100)[0];r[:,2]=np.maximum(r[:,2],100*(rail(v)+np.interp(v,u,up)));w['p']=[int(x) for x in np.round(r).ravel()];w['even']=1
            for a,d,part in s.gone:
                best=None
                for i,t in enumerate(out):
                    p=np.array(t['p'],float).reshape(-1,3)/100
                    if np.hypot(*(p[:,:2]-s.A.xyz([a],[d])[0,:2]).T).min()>60: continue
                    u,v=s.A.sd(p);o=np.argsort(u)
                    if u.min()<=a<=u.max():
                        e=abs(np.interp(a,u[o],v[o])-d)
                        if best is None or e<best[0]: best=(e,i,p,u)
                if best is None or best[0]>1: print('  not there',k,round(a),d,best and round(best[0],1));continue
                _,i,p,u=best
                if part is None: out.pop(i);continue
                m=(u>=part[0])&(u<=part[1]);p=p[m];w,_=A.sd(p);out[i]=dict(out[i],s=[int(w.min()//10*10),int(w.max()//10*10)],p=[int(x) for x in np.round(p*100).ravel()])
            for p,stop,only in s.new:
                if only and only!=k: continue
                u,v=A.sd(p);far=(u<-.5)|(u>A.end+.5)
                if far.any() and not far.all() and (abs(v[~far])<.4).all(): # the player's track, carried on
                    e=A.X[[0]] if u.min()<0 else A.X[[int(A.end/10)]];p=p[far];l=np.hypot(*(p-e)[:,:2].T);i=int(l.argmin());t=(A.X[0]-A.X[1] if u.min()<0 else e[0]-A.X[int(A.end/10)-1])[:2];t=t/np.hypot(*t);r=np.array([-t[1],t[0]]);p=p.copy();p[:,:2]-=r*(((p[i]-e[0])[:2]@r)*np.exp(-(l/60)**2))[:,None];p=np.vstack([p,e] if np.hypot(*(p[-1]-e[0])[:2])<np.hypot(*(p[0]-e[0])[:2]) else [e,p]);u=A.sd(p)[0]
                q=dict(s=[int(max(0,u.min())//10*10),int(min(A.end,u.max())//10*10)],t=0,laid=1,p=[int(x) for x in np.round(p*100).ravel()])
                if stop: q['stop']=stop
                out.append(q)
            for a,d in s.ends:
                x=s.A.xyz([a],[d])[0,:2];l,i,m=min((np.hypot(*(np.array(t['p'][o:o+2] if o else t['p'][:2])/100-x)),i,2 if not o else 1) for i,t in enumerate(out) if not t.get('laid') for o in(0,len(t['p'])-3))
                if l<4: out[i]['stop']=m
                else: print('  no end there',k,round(a),d,round(l,1))
            if s.twice: # scraps drawn twice where the finished stretch and the new one were put together
                P=[np.array(t['p'],float).reshape(-1,3)[:,:2]/100 for t in out]
                def on(i,x): return any(((d:=P[k][1:]-P[k][:-1])*0==0).all() and np.hypot(*(P[k][:-1]+d*np.clip(((x-P[k][:-1])*d).sum(1)/(d**2).sum(1),0,1)[:,None]-x).T).min()<.15 for k in range(len(P)) if k!=i and k not in dead)
                dead=set();S=[A.sd(p)[0].mean() for p in P]
                for i,p in enumerate(P):
                    if len(p)>3 or not s.twice[0]<S[i]<s.twice[1] or out[i].get('laid'): continue
                    h=[on(i,x) for x in np.vstack([p,(p[1:]+p[:-1])/2])]
                    if all(h): dead.add(i)
                    elif len(p)==3 and h[2] and h[4]: out[i]=dict(out[i],p=out[i]['p'][:6]);P[i]=p[:2]
                out=[t for i,t in enumerate(out) if i not in dead]
            j['walks']=[]
            for x,l,r,pale in s.walks: u,v=A.sd(s.A.xyz([x,x],[l,r]));j['walks'].append([round(float(u.mean()),1),round(float(v.min()),2),round(float(v.max()),2),1.9,pale])
            j['tracks']=out;json.dump(j,open(f'{DIR}/{k}.json','w'),separators=(',',':'),ensure_ascii=False);print(k,'tracks',n0,'>',len(out))
        print('\n'.join(s.log))
if __name__=='__main__':
    # `stop`: 1 the track ends at a buffer at its last point, 2 at its first
    a=Lay('C8SF','C8SR');own=a.own
    a.st('El Escorial');B=a.main((420,-4),(300,-4));a.drop((350,-2.5));a.cross(own,B,392.5,306.5)
    a.st('Zarzalejo');B=a.other(-500,460);a.drop((-430,-2),(340,-2));a.cross(own,B,-469.5,-396.5);a.cross(own,B,378.5,305.5)
    a.buffer((-101,11.3))
    a.st('Robledo');B=a.main((-150,-4.4),(200,-4.4),(620,-4.1),(800,-4.3));a.drop((-170,2),(0,5.6),(0,10.4),(500,4.2),(620,-2))
    a.cross(own,B,-217.5,-290.5);d=a.curve((-90,5.75),(-60,6),(-40,6.25),(40,6.2),(100,6.2),(140,6),(180,5.5),(220,5),(260,4.85),(340,4.7),(577,4.65));e=a.curve((-90,10.2),(-40,10.5),(20,10.4),(60,10.1),(120,9.9),(160,9.4),(200,9.1),(240,8.6),(300,8.4),(440,8.6))
    f,g=turn(117.5,5.75,.065)[0],turn(67.5,4.5,.11)[0];D=lambda s:np.where(np.asarray(s)<-88,d(-88)*f(np.clip(np.asarray(s,float)+205.5,0,117.5)),d(s));S=np.r_[np.linspace(-205.5,-88,25),np.arange(-80,573,8),577];a.lay(S,D(S),1)
    h=turn(68.5,3.8,.11)[0];S=np.r_[np.linspace(-151.5,-84,15),np.arange(-76,355,8),np.linspace(361,429.5,15)];a.lay(S,D(S)+(e(S)-D(S))*np.where(S<0,g(np.clip(S+151.5,0,67.5)),h(np.clip(429.5-S,0,68.5))))
    a.cross(D,own,466.5,543.5);a.cross(own,B,580.5,653.5)
    a.walk(-42,-5.8,.75)
    a.st('Santa');O=a.other(-420,417);a.cross(own,O,-296.5,-369.5);a.drop((55,5.1),(200,5.1))
    M,N=a.main((300,-4.7)),a.main((300,-8.5));a.drop((490,-5),(450,-2.4),(416,.45));a.keep((300,-4.7),-267,416);a.keep((300,-8.5),86,416);a.drop((450,-8.7),(500,-5));end=a.A.end-a.o
    on=np.array([(p[0],p[1]) for p in GO]);u,v=a.A.sd(on);G=a.curve(*zip(M.u[M.u<416][-3:],M(M.u[M.u<416][-3:])),*zip(u-a.o,v));H=a.curve(*zip(N.u[N.u<416][-3:],N(N.u[N.u<416][-3:])),(480,-8.75),(560,-8.85),(940,-8.85));S=np.arange(420,930,10.)
    for q,F in((M,G),(N,H)): x=np.r_[q.u[q.u<416][-1],S];a.lay(x,F(x))
    on=lambda s:np.where(np.asarray(s)<end,0,G(s)*turn(66,4.8,.11)[0](np.clip(np.asarray(s,float)-end,0,66)));S=np.linspace(end,end+66,14);a.lay(S,on(S));a.cross(G,H,494,561.5)
    d=a.curve((27,5),(60,4.7),(90,4.5),(120,4.15),(160,3.8),(200,3.65),(300,3.8),(450,3.75));a.cross(on,d,440.5,372,ends=27,stop=1)
    a.walk(22,-1.6,1.6);a.walk(87,-10.7,-3.6)
    a.write()
    b=Lay('C8BF','C8BR');own=b.own
    b.st('Villalba');b.twice=(b.o+90,b.o+140)
    b.st('Alpedrete');W,V=b.main((-300,-4)),b.main((100,-4));p,q=W.u[W.u>-436][0],V.u[V.u<284][-1];b.cross(own,W,-513.5,p);b.cross(own,V,356.5,q);b.keep((-300,-4),p-.1,-38);b.keep((100,-4),-40,q+.1);b.drop((-520,4.8))
    T=b.curve((-573,5.2),(-540,4.7),(-510,4.4),(-430,4.2));b.cross(own,T,-438,-510,ends=-573,stop=1)
    b.st('Villalba');W=b.main((450,-3.1));p=W.u[-1];S=np.r_[p,p+8,p+18,p+28,p+38];b.lay(S,b.other(300,560)(S),only='C8BF')
    b.st('Alpedrete');b.walk(-39,-5.2,1.6,1);b.st('Los Molinos');b.walk(119,-1.45,4.9)
    b.st('Los Molinos');b.buffer((-441,8.3),(29,14));b.st('Collado');b.buffer((-273,8.8))
    b.st('Cercedilla');b.buffer((-3,7),(-4,12.8),(-65,22.5),(-66,28.2));S=np.linspace(-215.5,-148,15);x=S+215.5;b.lay(S,np.where(x<38,x*x/660,.115*x-2.18),1);O=b.main((0,-12.6));p=O.u[O.u<44][-1];b.keep((0,-12.6),-400,p+.1);c=b.curve((p-20,O(p-20)),(p-10,O(p-10)),(p,O(p)),(60,-12),(80,-11.4),(100,-10.7),(120,-9.7),(140,-8.7),(160,-7.6),(180,-6.4),(200,-5.27),(222,-4.06))
    S=np.r_[p,np.arange(p+6,222,6.),np.linspace(222,304,18)];b.lay(S,np.where(S<222,c(S),-np.where(S<287.5,.055*(304-S)-.455,(304-S)**2/600)))
    b.write()
