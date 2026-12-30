"""Adds the Regional trains Madrid - Segovia of one weekday to boards.json, after boards.py. Usage: boards_md.py <gtfs dir of long and medium distance> <yyyymmdd> <boards.json>"""
import csv,collections,datetime,json,sys
G,DAY,OUT=sys.argv[1:4];B=json.load(open(OUT));wd=datetime.datetime.strptime(DAY,'%Y%m%d').strftime('%A').lower()
R=lambda f:(dict((k.strip(),(v or '').strip()) for k,v in r.items() if k) for r in csv.DictReader(open(f'{G}/{f}',encoding='utf-8-sig')))
on={r['service_id'] for r in R('calendar.txt') if r['start_date']<=DAY<=r['end_date'] and r[wd]=='1'}
for r in R('calendar_dates.txt'):
    if r['date']==DAY: (on.add if r['exception_type']=='1' else on.discard)(r['service_id'])
kind={r['route_id']:r['route_short_name'] for r in R('routes.txt')};tr={r['trip_id']:r['trip_short_name'] for r in R('trips.txt') if r['service_id'] in on and kind[r['route_id']]=='Regional'}
T=collections.defaultdict(list)
for r in R('stop_times.txt'):
    if r['trip_id'] in tr: h,m=map(int,r['departure_time'].split(':')[:2]);T[r['trip_id']].append((int(r['stop_sequence']),r['stop_id'],h*60+m))
nm={r['stop_id']:r['stop_name'] for r in R('stops.txt')}
keep=[i for i,p in enumerate(B['pats']) if p[0]!='Regional'];at={o:n for n,o in enumerate(keep)};B['pats']=[B['pats'][i] for i in keep];B['trips']=[[a,at[p],n] for a,p,n in B['trips'] if p in at]
n=0
for t,v in T.items():
    v.sort();c=[x[1] for x in v]
    if '12100' not in c: continue
    n+=1;k=['Regional',c,[x[2]-v[0][2] for x in v]]
    if k not in B['pats']: B['pats'].append(k)
    B['trips'].append([v[0][2],B['pats'].index(k),tr[t]])
    for a,b in zip(c,c[1:]):
        B['names'].setdefault(a,[nm[a]]);B['names'].setdefault(b,[nm[b]]);q=B['plat'].setdefault(a,{})
        # as the C-8b on the shared stations; track 1 beyond Cercedilla, where nobody read a monitor
        p=next((q[l+b] for l in('C8b','C8a','C07','C7','C10') if l+b in q),None) or ('1' if a.startswith('12') else None)
        if p: q['Regional'+b]=p
B['trips'].sort();shared=B['routes']['C8BF'];new=['12007','12008','12009','12010','12011','12012','12013','12014','12100']
B['routes']['MSF']=shared+new;B['routes']['MSR']=new[::-1]+B['routes']['C8BR']
json.dump(B,open(OUT,'w'),ensure_ascii=False,separators=(',',':'));print(n,'trains',[ [hhmm//60,hhmm%60,num] for hhmm,p,num in B['trips'] if B['pats'][p][0]=='Regional'],{c:B['plat'].get(c) for c in('12006','17000','10200')})
