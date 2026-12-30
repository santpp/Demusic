s=open('dtmget.py').read();import sys;exec(s[:s.index("if sys.argv[1]=='near'")])
for i,(lo,la) in enumerate([(-5.30,40.30),(-5.30,40.85),(-5.30,41.40),(-4.70,41.40),(-4.10,41.40)]): get(f'mdt200/w_s{i}.tif','Elevacion4258_200',la,la+.55,lo,lo+.6)
