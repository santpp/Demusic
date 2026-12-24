import sys
src=open('fetch.py').read().split("get('transportation'")[0];exec(src)
j=sys.argv[1]
if j=='part': get('buildings','building_part',['geometry','height','min_height','num_floors','roof_shape','roof_height','roof_color','facade_color','level','is_underground'])
if j=='place': get('places','place',['geometry','names','basic_category','confidence','operating_status'],pc.field('confidence')>.6)
if j=='furn':
    d=ds.dataset('overturemaps-us-west-2/release/2026-12-16.0/theme=base/type=infrastructure/',filesystem=s3,format='parquet')
    f=(pc.field('bbox','xmin')<B[2])&(pc.field('bbox','xmax')>B[0])&(pc.field('bbox','ymin')<B[3])&(pc.field('bbox','ymax')>B[1])&(~pc.field('subtype').isin(['transit','bridge','rail','platform']))
    tb=d.to_table(columns=['geometry','subtype','class','height'],filter=f);pq.write_table(tb,'furn.parquet');import collections;print(collections.Counter(tb['class'].to_pylist()).most_common(50))
