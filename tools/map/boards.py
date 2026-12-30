"""Departures for every station on C-7, C-8a and C-10 from Renfe's timetable (one weekday), with platforms and
abbreviated names as Adif's public station monitors gave them. Usage: boards.py <gtfs dir> <monitor dumps dir> <service prefix> <out>"""
import csv,json,glob,sys,collections,os
G,LV,SV,OUT=sys.argv[1:5]
def R(f):
    r=csv.reader(open(f'{G}/{f}',encoding='utf-8-sig'));h=[x.strip() for x in next(r)]
    return (dict(zip(h,x)) for x in r)
rt={r['route_id'].strip():r['route_short_name'].strip() for r in R('routes.txt') if r['route_id'].startswith('10T')}
tr={r['trip_id'].strip():rt[r['route_id'].strip()] for r in R('trips.txt') if r['route_id'].strip() in rt and r['service_id'].strip()==SV}
T=collections.defaultdict(list)
def sec(t): h,m,s=map(int,t.strip().split(':')); return h*60+m
for r in R('stop_times.txt'):
    t=r['trip_id'].strip()
    if t in tr: T[t].append((int(r['stop_sequence']),r['stop_id'].strip(),sec(r['departure_time'])))
stn={r['stop_id'].strip():r['stop_name'].strip() for r in R('stops.txt')}
names={};plat={}
for f in glob.glob(LV+'/*.json'):
    d=json.load(open(f));c=os.path.basename(f)[:-5];P=collections.defaultdict(collections.Counter)
    for k,v in d['stations'].items():
        u=[]
        for n in v['name']:
            if n not in u and len(n)>5 or not u: u.append(n)
        if len(u)>len(names.get(k,[])): names[k]=u
    for t in d['trains']:
        j=t['journey_stops_destination']
        if t['platform'] and j and t['traffic_type']=='C': P[t['commercial_id'][0]['product'][:3]+j[0]['code']][t['platform']]+=1; P[j[0]['code']][t['platform']]+=1
    plat[c]={k:v.most_common(1)[0][0] for k,v in P.items()}
used=set(c for v in T.values() for _,c,_ in v)
for c in used: names.setdefault(c,[stn[c]])
names={c:names[c] for c in used}
ours={}
for f in ('C7F','C10F','C8F','C8SF','C8BF'):
    for s in json.load(open(os.path.join(os.path.dirname(OUT),f+'.json')))['stations']:
        n=s['name'];key=lambda x:''.join(ch for ch in x.lower().replace('p.v.','').replace('madrid','') if ch.isalnum())
        m=[c for c in used if key(stn[c])==key(n)]
        assert len(m)==1,(n,m); ours[n]=m[0]
pats={};trips=[]
for t,v in T.items():
    v.sort();t0=v[0][2];k=(tr[t],tuple(c for _,c,_ in v),tuple(m-t0 for *_,m in v));trips.append([t0,pats.setdefault(k,len(pats)),''.join(ch for ch in t[len(SV):].split('C')[0] if ch.isdigit())])
trips.sort()
# platform for each line and next stop
nx=collections.defaultdict(dict)
code=lambda l:'C'+(l[1:].upper() if not l[1:].isdigit() else l[1:].zfill(2)) 
for (l,cs,_) in pats:
    for a,b in zip(cs,cs[1:]):
        if a in ours.values():
            p=plat.get(a,{}).get(code(l)+b) or (plat.get(a,{}).get(b) if a not in('18000','17000','18002') else None)
            if p: nx[a][l+b]=p
# stations whose monitors gave nothing: the same rule as every other two-track station on C-10
for c in ('10100','10101','10103','10104','18005','18001'):
    for (l,cs,_) in pats:
        for a,b in zip(cs,cs[1:]):
            if a==c: nx[a].setdefault(l+b,'1' if '18003' in cs and cs.index('17000')>cs.index('18003') else '2') if '17000' in cs and '18003' in cs else None
nx['18000'].setdefault('C1018001','1')
# C-8a: on the shared track as C-10; beyond Villalba no monitor was read, so the same rule as on C-10, and track 2 back from El Escorial as mapped
for c in ('10100','10101','10103','10104'):
    for k in list(nx[c]):
        if k.startswith('C10'): nx[c].setdefault('C8a'+k[3:],nx[c][k])
nx['10201'].update({'C8a10202':'2','C8a10200':'1'});nx['10202'].update({'C8a10203':'2','C8a10201':'1'});nx['10203'].update({'C8a10202':'2','C1010202':'2'})
# to Santa Maria: arrivals from Madrid on track 1 (Adif's boards at Zarzalejo and Robledo), back on 2
nx['10203'].update({'C8a10204':'1'});nx['10204'].update({'C8a10205':'1','C8a10203':'2'});nx['10205'].update({'C8a10206':'1','C8a10204':'2'});nx['10206'].update({'C8a10205':'2'})
# C-8b: track 1 at the stations of the single line, 4 at Cercedilla (Adif's boards); Los Molinos as the others
for c in ('10100','10101','10103','10104'):
    for k in list(nx[c]):
        if k.startswith('C8a'): nx[c].setdefault('C8b'+k[3:],nx[c][k])
for (l,cs,_) in pats:
    for a,b in zip(cs,cs[1:]):
        if l=='C8b' and a.startswith('120'): nx[a][l+b]='4' if a=='12006' else '1'
routes={}
for f in ('C7F','C7R','C10F','C10R','C8F','C8R','C8SF','C8SR','C8BF','C8BR'): routes[f]=[ours[s['name']] for s in json.load(open(os.path.join(os.path.dirname(OUT),f+'.json')))['stations']]
json.dump({'names':names,'routes':routes,'plat':nx,'pats':[[l,list(c),list(o)] for l,c,o in pats],'trips':trips},open(OUT,'w'),ensure_ascii=False,separators=(',',':'))
print(len(trips),len(pats),os.path.getsize(OUT),{n:nx.get(c) and sorted(set(nx[c].values())) for n,c in ours.items()})
