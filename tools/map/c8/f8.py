import sys
src=open('fetch.py').read().split("get('transportation'")[0].replace("(-4.03,40.36,-3.34,40.67)","(-4.20,40.42,-3.60,40.70)");exec(src)
j=sys.argv[1]
if j=='rail':
    get('transportation','segment',['id','geometry','subtype','class','names','rail_flags','level_rules','connectors'],pc.field('subtype')=='rail'); os.rename('segment.parquet','rail.parquet')
    get('base','infrastructure',['id','geometry','subtype','class','names','level','source_tags'],pc.field('subtype').isin(['transit','bridge','rail','platform']))
