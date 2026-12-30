import csv,collections
D='/tmp/claude-0/s/344816210661/scratchpad/md/gtfs/x/'
R=lambda f:[{k.strip():(v or '').strip() for k,v in r.items() if k} for r in csv.DictReader(open(D+f,encoding='utf-8-sig'))]
st={s['stop_id']:s for s in R('stops.txt')};import re
N=re.compile('vila$|SEGOVIA|ALAMEDA|ZARZALEJO|ROBLEDO|CERCEDILLA|PIMPOLLAR|NAVAS|NAVALPERAL|HERRAD|GUIMORC|TABLADA|GUDILLOS|SAN RAFAEL|ESPINAR|OTERO|ORTIGOSA|RIOFR|VILLALBA|ESCORIAL|.VILA|CHAMART|PR.NCIPE',re.I)
for i,s in st.items():
    if N.search(s['stop_name']): print(i,s['stop_name'],s['stop_lat'],s['stop_lon'])
tr={t['trip_id']:t for t in R('trips.txt')};ro={r['route_id']:r for r in R('routes.txt')};T=collections.defaultdict(list)
for x in R('stop_times.txt'): T[x['trip_id']].append((int(x['stop_sequence']),x['stop_id'],x['arrival_time'],x['departure_time']))
P=collections.Counter();ex={}
for t,v in T.items():
    v.sort();n=[st[x[1]]['stop_name'] for x in v]
    if any(re.search('ALAMEDA|ROBLEDO DE|ZARZALEJO|CERCEDILLA|NAVAS DEL|NAVALPERAL|SAN RAFAEL|EL ESPINAR|ESCORIAL|SEGOVIA$',y,re.I) for y in n):
        r=ro[tr[t]['route_id']];k=(r['route_short_name'],)+tuple(n);P[k]+=1;ex[k]=[(a,b[2][:5]) for a,b in zip(n,v)]
for k,c in P.most_common(25): print(c,k[0],ex[k])
