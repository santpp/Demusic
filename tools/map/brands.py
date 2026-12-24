# Well-known chains get their own colours: a long sign on the wall that faces the street, and a roadside totem or a filling-station canopy.
BN=['MERCADONA','LIDL','BURGER KING',"McDonald's",'Carrefour','ALDI','Dia','ahorramas','Alcampo','El Corte Inglés','REPSOL','moeve','bp','telepizza',"Domino's",'KFC','VIPS','LEROY MERLIN','DECATHLON','IKEA','MediaMarkt','Supercor','Starbucks','Five Guys','GALP','Shell','Popeyes','Taco Bell',"Foster's Hollywood",'100 Montaditos']
BRX=['mercadona','lidl','burger king',"mcdonald",'carrefour',r'\baldi\b',r'^(supermercados?\s+|maxi\s+|tienda\s+)?dia\b(?!.*(centro|d[ií]a\s+de))','ahorram','alcampo','corte ingl','repsol','moeve|cepsa',r'(^|\s)bp\b','telepizza','domino','\\bkfc\\b','^vips','leroy merlin','decathlon','ikea','media ?markt','supercor|hipercor','starbucks','five guys','galp','^shell','popeyes','taco bell','foster','100 montaditos']
Sb=shapely.get_coordinates(sg);dqb=RS.query(Sb)[0];BR=[];LONE=set();BRI=set();cat0=sd['basic_category'];BAD=('ev_charging_station','travel_service','printing_service','financial_service','warehouse','corporate_or_business_office','storage_facility','b2b_service','personal_or_beauty_service','parking','atm')
def facing(b,p,lim=30):
    r=bg[b];r=max(r.geoms,key=lambda x:x.area) if r.geom_type=='MultiPolygon' else r
    r=shapely.geometry.polygon.orient(r.simplify(.8));e=r.exterior.coords;best=None
    for i in range(len(e)-1):
        u,v=np.array(e[i][:2]),np.array(e[i+1][:2]);L=np.hypot(*(v-u))
        if L<5: continue
        t=(v-u)/L;nn=np.array([t[1],-t[0]]);m=np.clip((p-u)@t,min(4,L/2),L-min(4,L/2));q=u+t*m;f=q+nn*3
        if any(bg[z].contains(shapely.Point(f)) for z in bt.query(shapely.Point(f))): continue
        rd=RDT.query_nearest(shapely.Point(q+nn*4),max_distance=lim,return_distance=True);dr=rd[1][0] if len(rd[0]) else lim+15
        sc=np.hypot(*(q-p))*.8+dr-min(L,26)*.5
        if best is None or sc<best[0]:
            W=min(L-.6,24.);c=np.clip(m,W/2+.2,L-W/2-.2) if L>W+.5 else L/2;best=(sc,u+t*c,nn,W)
    return best
for k in np.argsort(-np.array(sd['confidence'])):
    n=((sd['names'][k] or {}).get('primary') or '');c=cat0[k]
    bi=next((i for i,x in enumerate(BRX) if re.search(x,n.lower())),None)
    if bi is None: continue
    BRI.add(k);p=Sb[k]
    if dqb[k]>1000 or dqb[k]<8 or c in BAD or sd['confidence'][k]<.7 or sd['operating_status'][k] not in(None,'open') or any(b[5]==bi and np.hypot(*(np.array(b[0])-p))<110 for b in BR): continue
    gas=bi in(10,11,12,24,25)
    if gas:
        if c not in('gas_station','automotive_service',None): continue
        i=RDT.query_nearest(shapely.Point(p),max_distance=60)
        if not len(i): continue
        r=RDL[i[0]][0];q=np.array(r.interpolate(r.project(shapely.Point(p))).coords[0]);v=p-q;l=np.hypot(*v) or 1;nn=-v/l
        for off in(0,8,16,-6):
            z=p-nn*off
            if len(bt.query(shapely.Point(z).buffer(6),predicate='intersects'))==0 and len(RDT.query(shapely.Point(z).buffer(5),predicate='intersects'))==0 and RS.query(z)[0]>16: BR.append((list(z),z[0],z[1],round(math.degrees(math.atan2(nn[1],nn[0]))),160,bi,2,0));break
        continue
    b=[z for z in bt.query(shapely.Point(p).buffer(60),predicate='intersects') if BA[z]>=130 and BD[z]<1000 and (bd['class'][z] or '') not in('roof','train_station','transportation','parking','carport')]
    if not len(b): continue
    b=min(b,key=lambda z:bg[z].distance(shapely.Point(p)));f=facing(b,p)
    if f is None: continue
    H=pieces(b);h=max(x[1] for x in H);alone=h<11.5 and 150<BA[b]<12000
    LONE.update([b] if alone and BA[b]>350 else [])
    BR.append(([f[1][0],f[1][1]],f[1][0],f[1][1],round(math.degrees(math.atan2(f[2][1],f[2][0]))),round(f[3]*10),bi,1 if alone else 0,round(h*10)))
import collections as _c
log('brands',len(BR),_c.Counter(BN[b[5]] for b in BR).most_common(40));V=np.array([RT['C7F']['P'][0]])
json.dump(BN,open('brands.json','w'))
