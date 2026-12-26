"""Side tracks whose mapped heights jump between two levels: take out single spikes, then keep every slope under 5 %. Usage: despike.py C8F C8R"""
import json, math, statistics, sys
for r in sys.argv[1:]:
    f = f'public/data/{r}.json'; d = json.load(open(f)); n = 0
    for t in d['tracks']:
        p = t['p']; m = len(p) // 3; z = p[2::3]; h = [math.hypot(p[i*3+3]-p[i*3], p[i*3+4]-p[i*3+1]) for i in range(m-1)]
        if not any(abs(z[i+1]-z[i]) > max(60, .07*h[i]) for i in range(m-1)): continue
        n += 1; c = [0]
        for x in h: c.append(c[-1]+x)
        q = [statistics.median(z[max(0, i-4):i+5]) for i in range(m)]
        o = [(min(q[j]+.05*abs(c[i]-c[j]) for j in range(m)) + max(q[j]-.05*abs(c[i]-c[j]) for j in range(m)))/2 for i in range(m)]
        for i in range(m): p[i*3+2] = round(o[i])
    json.dump(d, open(f, 'w'), ensure_ascii=False, separators=(',', ':')); print(r, n, 'tracks')
