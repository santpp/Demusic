"""Model boxes for sierra9.py: 25 m from -3.90 to -3.20 beside those of dtmget.py, and the 200 m model all round. (c) IGN, CC BY 4.0 scne.es"""
import os
s=open('dtmget.py').read();exec(s[:s.index("if sys.argv[1]=='near'")]);os.makedirs('mdt200',exist_ok=True)
for i in range(3):
    for j in range(2): get(f'mdt200/w_{i}_{j}.tif','Elevacion4258_200',40.30+j*.55,40.85+j*.55,-4.70+i*.6,-4.10+i*.6)
for i in range(7):
    for j in range(5): get(f'dtm/far_{6+i}_{j}.tif','Elevacion4258_25',40.42+j*.1,40.52+j*.1,-3.90+i*.1,-3.80+i*.1)
