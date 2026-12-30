import re;src=open('/tmp/claude-0/s/344816210661/scratchpad/md/g.py').read().split("P=collections.Counter()")[0].split("for i,s in st.items()")[0]+"tr={t['trip_id']:t for t in R('trips.txt')};T=collections.defaultdict(list)\nfor x in R('stop_times.txt'): T[x['trip_id']].append((int(x['stop_sequence']),x['stop_id'],x['arrival_time'],x['departure_time']))\n"
exec(src)
cal={c['service_id']:c for c in R('calendar.txt')};D7=['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];S=collections.defaultdict(dict)
for t,v in T.items():
    v.sort();s=[x[1] for x in v]
    for n,a,b in(('Segovia','12006','12100'),('Ávila','10206','10400'),('Ávila sin parar en Sta. María','10203','10400')):
        if a in s and b in s:
            if n.startswith('Ávila sin') and '10206' in s: continue
            u=s.index(a)<s.index(b);c=cal.get(tr[t]['service_id'],{});key=(n,'ida' if u else 'vuelta',st[s[0]]['stop_name'],v[0][3][:5].strip(':'),st[s[-1]]['stop_name'],v[-1][2][:5].strip(':'));S[key].setdefault('d',set()).update(d[:2] for d in D7 if c.get(d)=='1');S[key]['n']=len(s)
for k,v in sorted(S.items()): print(k,v['n'],'paradas',sorted(v['d'],key=lambda x:[d[:2] for d in D7].index(x)))
