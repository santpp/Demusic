import pyarrow.parquet as pq, shapely.wkb as w, shapely, numpy as np, heapq, pickle, math, unicodedata
from shapely.geometry import LineString, Point
from shapely.strtree import STRtree
LON0,LAT0=-3.70,40.44
KX=math.cos(math.radians(LAT0))*6378137*math.pi/180; KY=6378137*math.pi/180
def xy(c): c=np.asarray(c)[:,:2]; return np.c_[(c[:,0]-LON0)*KX,(c[:,1]-LAT0)*KY]
S=pq.read_table('rail.parquet').to_pylist(); I=pq.read_table('infrastructure.parquet').to_pylist()
C7=['Alcalá de Henares','La Garena','Soto del Henares','Torrejón de Ardoz','San Fernando de Henares','Coslada','Vicálvaro','Santa Eugenia','Vallecas','El Pozo','Asamblea de Madrid-Entrevías','Atocha-Cercanías','Recoletos','Nuevos Ministerios','Madrid-Chamartín-Clara Campoamor','Ramón y Cajal','Mirasierra - Paco de Lucía','Pitis','Las Rozas','Majadahonda','El Barrial-Centro Comercial Pozuelo','Pozuelo','Aravaca','Madrid-Príncipe Pío']
C10=['Villalba de Guadarrama','Galapagar - La Navata','Torrelodones','Las Matas','Pinar de Las Rozas','Las Rozas','Majadahonda','El Barrial-Centro Comercial Pozuelo','Pozuelo','Aravaca','Madrid-Príncipe Pío','Pirámides','Delicias','Méndez Álvaro','Atocha-Cercanías','Recoletos','Nuevos Ministerios','Madrid-Chamartín-Clara Campoamor']
L2=['Las Rosas','Avenida de Guadalajara','Alsacia','La Almudena','La Elipa','Ventas','Manuel Becerra','Goya','Príncipe de Vergara','Retiro','Banco de España','Sevilla','Sol','Ópera','Santo Domingo','Noviciado','San Bernardo','Quevedo','Canal','Cuatro Caminos']
def flagsat(rules,t,val=False):
    out=[]
    for r in rules or []:
        b=r.get('between') or [0,1]; b=[b[0] or 0, 1 if b[1] is None else b[1]]
        if b[0]-1e-9<=t<=b[1]+1e-9: out+= [r['value']] if val else list(r['values'])
    return out
def build(kind):
    P={};A={};E=[]
    for s in S:
        n=(s['names'] or {}).get('primary') or ''
        if kind=='metro':
            if s['class']!='subway' : continue
        elif s['class'] not in('standard_gauge','broad_gauge') or 'alta velocidad' in n.lower() or 'AVE'==n: continue
        g=w.loads(s['geometry']); l=LineString(xy(g.coords)); 
        # overture 'at' is a length fraction
        cs=sorted(s['connectors'],key=lambda c:c['at'])
        for a,b in zip(cs,cs[1:]):
            if b['at']-a['at']<1e-9: continue
            sub=shapely.ops.substring(l,a['at'],b['at'],normalized=True) if True else 0
            co=np.array(sub.coords); 
            if len(co)<2: continue
            m=(a['at']+b['at'])/2
            pts=shapely.segmentize(sub,25); co=np.array(pts.coords)
            d=np.r_[0,np.cumsum(np.hypot(*np.diff(co,axis=0).T))]; ts=a['at']+(b['at']-a['at'])*d/d[-1]
            tun=[('is_tunnel' in flagsat(s['rail_flags'],t)) for t in ts]; br=[('is_bridge' in flagsat(s['rail_flags'],t)) for t in ts]
            lev=[(flagsat(s['level_rules'],t,True) or [0])[0] for t in ts]
            i=len(E);E.append(dict(a=a['connector_id'],b=b['connector_id'],co=co,len=d[-1],tun=tun,br=br,lev=lev,name=n))
            A.setdefault(a['connector_id'],[]).append((i,1));A.setdefault(b['connector_id'],[]).append((i,-1))
    return E,A
import shapely.ops
def prefs(E):
    ls=[LineString(e['co']) for e in E];T=STRtree(ls);pen=np.zeros((len(E),2))
    for i,e in enumerate(E):
        m=ls[i].interpolate(.5,normalized=True);d1=ls[i].interpolate(.48,normalized=True);d2=ls[i].interpolate(.52,normalized=True)
        t=np.array([d2.x-d1.x,d2.y-d1.y]);t/=np.hypot(*t)+1e-9;r=np.array([t[1],-t[0]]);
        for k,sg in((0,1),(1,-1)):
            for off in (3.5,4.2,5):
                p=Point(m.x+r[0]*off*sg,m.y+r[1]*off*sg)
                if any(j!=i and ls[j].distance(p)<.6 for j in T.query(p.buffer(1))): pen[i,k]=1;break
    return pen
def endt(e,d,start):
    c=e['co'] if d==1 else e['co'][::-1]
    v=c[1]-c[0] if start else c[-1]-c[-2]; return v/(np.hypot(*v)+1e-9)
def loadplats():
    out=[]
    for x in I:
        if x['class']!='platform': continue
        g=w.loads(x['geometry'])
        if g.geom_type=='Point': continue
        t=dict(x['source_tags'] or [])
        if t.get('bus')=='yes' or t.get('highway')=='bus_stop': continue
        g=shapely.transform(g,lambda c:xy(c)); out.append(g.buffer(1.8,cap_style='flat') if 'Line' in g.geom_type else g)
    return out
def statpen(E,ps,PL):
    ex=np.zeros(len(E));T=STRtree(PL)
    for p in ps:
        P=Point(p);near=[PL[i] for i in T.query(P.buffer(260)) if PL[i].distance(P)<200 and max(PL[i].length/2,0)>45]
        if not near: continue
        U=shapely.union_all(near)
        for i,e in enumerate(E):
            l=LineString(e['co'])
            if l.distance(P)>200: continue
            sg=shapely.segmentize(l,10);c=np.array(sg.coords)
            pts=shapely.points(c);d=shapely.distance(pts,U);dp=shapely.distance(pts,P)
            ex[i]+=60*((d>2.7)&(dp<90)).sum()
    return ex
def extend(E,A,o,need=380):
    def grow(o):
        L=0;i,d=o[-1];seen={i}
        while L<need:
            nd=E[i]['b'] if d==1 else E[i]['a'];t=endt(E[i],d,False)
            c=[(endt(E[j],e,True)@t,j,e) for j,e in A[nd] if j not in seen]
            if not c or max(c)[0]<.9: break
            _,i,d=max(c);seen.add(i);o.append((i,d));L+=E[i]['len']
        return o
    o=grow(list(o));o=[(i,-d) for i,d in o[::-1]];o=grow(o);return [(i,-d) for i,d in o[::-1]]
def path(E,A,pen,pts,line=None,ex=None):
    ls=[LineString(e['co']) for e in E]
    # state=(edge,dir); layered over stations
    def cands(p,r):
        return {i:ls[i].project(Point(p))/ls[i].length for i in range(len(E)) if ls[i].distance(Point(p))<r and ls[i].length>1}
    cost={};prev={};h=[]
    def w_(i,d): 
        c=E[i]['len']*(1+.25*pen[i,0 if d==1 else 1])+(ex[i] if ex is not None else 0)
        return c*(1 if (not line or line==E[i]['name']) else 1.6)
    layer=[cands(p,r) for p,r in pts]
    for k,l in enumerate(layer):
        if not l: print('NO CAND',k)
    st=0
    for i in layer[0]:
        for d in(1,-1): s=(0,i,d);cost[s]=0;heapq.heappush(h,(0,s))
    n=len(layer);done=set();end=None;best=0
    while h:
        c,s=heapq.heappop(h)
        if s in done: continue
        done.add(s);k,i,d=s;best=max(best,k)
        if k==n-1: end=s;break
        # visiting station k+1 on this edge
        if i in layer[k+1] and s!=(k,i,d) or (i in layer[k+1] and (k>0 or True)):
            off=ls[i].distance(Point(pts[k+1][0])); ns=(k+1,i,d)
            if c+off<cost.get(ns,1e18): cost[ns]=c+off;prev[ns]=s;heapq.heappush(h,(c+off,ns))
        nd=E[i]['b'] if d==1 else E[i]['a'];t=endt(E[i],d,False)
        for j,e in A[nd]:
            if j==i: continue
            if endt(E[j],e,True)@t<.85: continue
            ns=(k,j,e);nc=c+w_(j,e)
            if nc<cost.get(ns,1e18): cost[ns]=nc;prev[ns]=s;heapq.heappush(h,(nc,ns))
    if not end: print('FAILED after layer',best);return None
    seq=[end]
    while seq[-1] in prev: seq.append(prev[seq[-1]])
    seq=seq[::-1];o=[]
    for k,i,d in seq:
        if not o or o[-1]!=(i,d): o.append((i,d))
    return o
def norm(x): return unicodedata.normalize('NFD',x).encode('ascii','ignore').decode().lower()
def stpos(n,cls):
    r=[x for x in I if x['class'] in cls and (x['names'] or {}).get('primary')==n]
    out=[]
    for x in r: c=w.loads(x['geometry']).centroid; out.append(tuple(xy([(c.x,c.y)])[0]))
    if 'Chamart' in n: out=[(out[0][0]+62,out[0][1]+255)]
    if not out: print('missing',n)
    return out
if __name__=='__main__':
    res={};PL=loadplats()
    for kind,lines in(('rail',{'C7':C7,'C10':C10}),('metro',{'L2':L2})):
        E,A=build(kind);pen=prefs(E);print(kind,len(E),pen.sum(0))
        for ln,sts in lines.items():
            ps=[]
            for n in sts:
                c=stpos(n,('subway_station',) if kind=='metro' else('railway_station','railway_halt'))
                if len(c)>1 : print(n,len(c),[tuple(round(q) for q in z) for z in c])
                p=np.mean(c,0) if kind!='metro' or len(c)==1 else c
                if kind=='metro' and len(c)>1:
                    l2=[LineString(e['co']) for e in E if e['name']=='Línea 2']
                    p=min(c,key=lambda z:min(l.distance(Point(z)) for l in l2))
                ps.append(tuple(p))
            ex=statpen(E,ps,PL)
            for rv in(0,1):
                q=[(p,140 if kind=='rail' else 110) for p in ps]; q=q[::-1] if rv else q
                o=path(E,A,pen,q,'Línea 2' if kind=='metro' else None,ex)
                if o: o=extend(E,A,o)
                if o: print(ln,rv,'km',round(sum(E[i]['len'] for i,_ in o)/1000,2),'edges',len(o)); res[ln+('R' if rv else 'F')]=(o,q,sts[::-1] if rv else sts)
        res[kind]=(E,A)
    pickle.dump(res,open('routes.pkl','wb'))
