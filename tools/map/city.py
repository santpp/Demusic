# Real floor counts from the mapped building parts, neighbours' heights where nothing is recorded, shops, street furniture and walls.
import re
BC=shapely.get_coordinates(shapely.centroid(bg));BD=RS.query(BC)[0]
def hof(h,n): return h if h else n*3.1+.8 if n else 0
BH=np.array([hof(h,n) for h,n in zip(bd['height'],bd['num_floors'])])
pg,pd_=load('building_part.parquet',0,0);PH=np.array([hof(h,n) for h,n in zip(pd_['height'],pd_['num_floors'])]);PT=STRtree(pg);PC=shapely.get_coordinates(shapely.centroid(pg));PA=shapely.area(pg);BA=shapely.area(bg)
kn=np.r_[BH[(BH>0)&(BA>90)],PH[(PH>5)&(PA>60)]];kc=np.vstack([BC[(BH>0)&(BA>90)],PC[(PH>5)&(PA>60)]]);KT=cKDTree(kc)
log('known heights',len(kn))
def guess(i):
    kl=bd['class'][i] or '';a=BA[i]
    if a<40: return 3
    if kl in('industrial','warehouse','hangar','retail','supermarket'): return 8
    if kl in('house','detached','semidetached_house','terrace','bungalow'): return 6.8
    d,j=KT.query(BC[i],k=7,distance_upper_bound=160);j=j[np.isfinite(d)]
    if len(j)<3: return 7 if a<220 else 13
    m=float(np.median(kn[j]))
    return min(m,7) if a<90 else m
def pieces(i):
    G=[g for g in (bg[i].geoms if bg[i].geom_type=='MultiPolygon' else [bg[i]]) if g.geom_type=='Polygon']
    q=[j for j in PT.query(bg[i]) if PH[j]>0 and PA[j]>10 and not pd_['is_underground'][j] and bg[i].contains(shapely.Point(PC[j]))]
    if q and sum(PA[j] for j in q)>.55*BA[i]:
        o=[]
        for j in q:
            for g in(pg[j].geoms if pg[j].geom_type=='MultiPolygon' else [pg[j]]):
                if g.geom_type=='Polygon': o.append((g,PH[j]))
        return o
    h=BH[i] or guess(i);return [(g,h) for g in G]
# parking areas that are out in the open
ig,idd=load('infrastructure.parquet',0,0)
for g,c,t in zip(ig,idd['class'],idd['source_tags']):
    t=dict(t or [])
    if c=='parking' and g.geom_type in('Polygon','MultiPolygon') and t.get('parking') not in('underground','multi-storey','street_side','rooftop') and t.get('layer') in(None,'0'): ar.append((g,12))
BUS=np.array([[g.x,g.y] for g,c in zip(ig,idd['class']) if c=='bus_stop' and g.geom_type=='Point'])
fg,fd=load('furn.parquet',0,0);FT={'street_lamp':0,'bench':1,'traffic_signals':2,'waste_basket':3,'recycling':4,'fountain':5,'waste_disposal':4,'drinking_water':3,'charging_station':3,'post_box':3}
FP=[(g.x,g.y,FT[c]) for g,c in zip(fg,fd['class']) if c in FT and g.geom_type=='Point']+[(x,y,6) for x,y in BUS];FP=np.array(FP);dq=RS.query(FP[:,:2])[0];FP=FP[(dq<600)&(dq>6)]
CR=np.array([(g.x,g.y) for g,c in zip(fg,fd['class']) if c=='crossing' and g.geom_type=='Point']);CR=CR[RS.query(CR)[0]<700]
WL=[(g,{'wall':0,'retaining_wall':0,'fence':1,'guard_rail':1,'hedge':2}[c]) for g,c in zip(fg,fd['class']) if c in('wall','retaining_wall','fence','hedge','guard_rail') and 'Line' in g.geom_type and g.length>6]
WLT=STRtree([x[0] for x in WL]);RDT=STRtree([r[0] for r in roads if r[1] not in('footway','steps','path','track','cycleway')]);RDL=[r for r in roads if r[1] not in('footway','steps','path','track','cycleway')]
log('furniture',len(FP),len(CR),len(WL))
# shops: snapped to the nearest wall that faces a street
sg,sd=load('place.parquet',0,0);SC={'restaurant':0,'bar':0,'casual_eatery':0,'cafe':1,'coffee_shop':1,'food_and_beverage_store':2,'pharmacy_and_drug_store':3,'fashion_and_apparel_store':4,'personal_or_beauty_service':5,'bank_or_credit_union':6,'financial_service':6,'electronics_store':7,'hardware_home_and_garden_store':8,'shopping':4,'hotel':9,'gym':7,'dental_clinic':6,'real_estate_service':6,'travel_service':7,'physical_medicine_and_rehabilitation':5,'animal_or_pet_service':8,'specialty_school':7,'wellness_service':5,'printing_service':8,'shipping_or_delivery_service':6,'automotive_service':8,'optical':6,'fast_food_restaurant':0,'market':2,'convenience_store':2,'discount_store':2,'department_store':4,'sporting_goods_store':8,'flowers_and_gifts_store':4,'bakery':1,'dessert_shop':1,'bookstore':7,'eyewear_store':6,'jewelry_store':4,'furniture_store':8,'toy_store':7,'butcher_shop':2,'mobile_phone_store':7,'gift_shop':4,'hair_salon':5,'beauty_salon':5,'laundry_service':8,'supermarket':2,'grocery_store':2}
exec(open('brands.py').read())
shops=[];Sx=shapely.get_coordinates(sg);dq=RS.query(Sx)[0];slots={};seen=set()
for k in np.argsort(-np.array(sd['confidence'])):
    c=sd['basic_category'][k];n=(sd['names'][k] or {}).get('primary')
    if k in BRI or c not in SC or not n or dq[k]>600 or dq[k]<9 or sd['operating_status'][k] not in(None,'open'): continue
    n=re.sub(r'\s+',' ',re.split(r'\s[-–]\s|[|(,/·]',n)[0]).strip()
    if not 2<len(n)<=26 or (n.lower(),round(Sx[k][0]/60),round(Sx[k][1]/60)) in seen: continue
    p=shapely.Point(Sx[k]);b=bt.query_nearest(p,max_distance=14)
    if not len(b): continue
    r=min((x for x in [bg[b[0]]]),key=lambda x:x.distance(p));r=max(r.geoms,key=lambda x:x.area) if r.geom_type=='MultiPolygon' else r
    if BD[b[0]]>1000 or BA[b[0]]<60 or BA[b[0]]>6000: continue
    r=shapely.geometry.polygon.orient(r.simplify(.6));e=r.exterior.coords;best=None
    for i in range(len(e)-1):
        u,v=np.array(e[i][:2]),np.array(e[i+1][:2]);L=np.hypot(*(v-u))
        if L<4.5: continue
        t=(v-u)/L;nn=np.array([t[1],-t[0]]);m=np.clip((Sx[k]-u)@t,2.2,L-2.2);q=u+t*m
        rd=RDT.query_nearest(shapely.Point(q+nn*4),max_distance=26,return_distance=True)
        if not len(rd[0]): continue
        w=q+nn*9;clear=not any(bg[z].contains(shapely.Point(q+nn*2.5)) for z in bt.query(shapely.Point(q+nn*2.5)))
        if not clear: continue
        sc=np.hypot(*(q-Sx[k]))+rd[1][0]*1.1
        if best is None or sc<best[0]: best=(sc,b[0],i,L,m,u,t,nn)
    if best is None: continue
    _,bi,i,L,m,u,t,nn=best;used=slots.setdefault((bi,i),[]);W=min(7.,L-.6)
    cand=[m]+[m+s*d for d in np.arange(1,L,1) for s in(1,-1)];pos=next((x for x in cand if x-W/2>=.2 and x+W/2<=L-.2 and all(abs(x-y)>=(W+w2)/2 for y,w2 in used)),None)
    if pos is None: continue
    used.append((pos,W));seen.add((n.lower(),round(Sx[k][0]/60),round(Sx[k][1]/60)));q=u+t*pos;shops.append((q[0],q[1],math.degrees(math.atan2(nn[1],nn[0])),W,SC[c],n))
SP=np.array([s[:2] for s in shops]);log('shops',len(shops))
# street trees where the map has none: along ordinary town streets with buildings beside them
rr_=np.random.default_rng(7);OT=cKDTree(TP);add=[];
for r,c,fl in RDL:
    if c not in('primary','secondary','tertiary','residential') or fl or r.length<40: continue
    m=np.array(r.interpolate(.5,normalized=True).coords[0])
    if RS.query(m)[0]>800 or rr_.random()<.35: continue
    if len(bt.query(shapely.Point(m).buffer(28)))<2: continue
    w=WID[c]/2+2.1
    for s in np.arange(9,r.length-9,9+rr_.random()*3):
        a=np.array(r.interpolate(s).coords[0]);z=np.array(r.interpolate(s+1).coords[0]);t=(z-a)/max(.01,np.hypot(*(z-a)))
        for sd_ in(1,-1):
            q=a+np.array([t[1],-t[0]])*w*sd_
            if OT.query(q)[0]>13 and RS.query(q)[0]>9: add.append(q)
add=np.array(add);k=bt.query(shapely.points(add),predicate='intersects')[0];ok=np.ones(len(add),bool);ok[k]=False
kk=RDT.query(shapely.points(add),predicate='dwithin',distance=2.6)[0];ok[kk]=False;add=add[ok];TP=np.vstack([TP,add]);TP=TP[np.argsort(TP[:,0])];log('street trees',len(add),'mapped',len(TP)-len(add))
def inb(A,ox,oy): return (A[:,0]>=ox)&(A[:,0]<ox+TS)&(A[:,1]>=oy)&(A[:,1]<oy+TS)
def extras(ox,oy,bx):
    o={};m=FP[inb(FP,ox,oy)]
    if len(m):
        z=[]
        for x,y,t in m:
            i=RDT.query_nearest(shapely.Point(x,y),max_distance=40);a=0
            if len(i): r=RDL[i[0]][0];s=r.project(shapely.Point(x,y));q=r.interpolate(s);a=round(math.degrees(math.atan2(q.y-y,q.x-x)))
            z+=[int(t),round((x-ox)*10),round((y-oy)*10),a]
        o['f']=z
    m=CR[inb(CR,ox,oy)];z=[]
    for x,y in m:
        i=RDT.query_nearest(shapely.Point(x,y),max_distance=4)
        if len(i): r=RDL[i[0]];s=r[0].project(shapely.Point(x,y));u=r[0].interpolate(max(0,s-1));v=r[0].interpolate(s+1);z+=[round((x-ox)*10),round((y-oy)*10),round(math.degrees(math.atan2(v.y-u.y,v.x-u.x))),round(WID[r[1]]*10)]
    if z: o['x']=z
    if len(SP):
        z=[[round((s[0]-ox)*10),round((s[1]-oy)*10),round(s[2]),round(s[3]*10),s[4],s[5]] for s,k in zip(shops,inb(SP,ox,oy)) if k]
        if z: o['s']=z
    z=[b[1:] for b in BR if ox<=b[0][0]<ox+TS and oy<=b[0][1]<oy+TS]
    if z: o['g']=[[round((b[0]-ox)*10),round((b[1]-oy)*10)]+list(b[2:]) for b in z]
    z=[]
    for i in WLT.query(bx,predicate='intersects'):
        g,t=WL[i]
        dd=RS.query(shapely.get_coordinates(g)[:,:2])[0]
        if dd.min()>260 or dd.min()<3.2: continue
        x=g.intersection(bx)
        for l in(x.geoms if hasattr(x,'geoms') else [x]):
            if l.geom_type=='LineString' and l.length>3: z.append([t]+pint(l.simplify(.4).coords,ox,oy))
    if z: o['w']=z
    return o
