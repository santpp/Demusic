"""Group terrain tiles 4 x 4 so the browser makes fewer requests. Usage: pack.py <tiles dir> <packs dir>"""
import collections, json, os, sys
src, dst = sys.argv[1:3]
os.makedirs(dst, exist_ok=True)
packs = collections.defaultdict(dict)
for f in sorted(os.listdir(src)):
    x, y = map(int, f[:-5].split('_'))
    packs[x // 4, y // 4][f[:-5]] = json.load(open(os.path.join(src, f)))
for (x, y), d in packs.items():
    json.dump(d, open(os.path.join(dst, f'{x}_{y}.json'), 'w'), separators=(',', ':'))
print(len(packs), 'packs')
