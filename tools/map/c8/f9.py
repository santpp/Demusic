import sys
src=open('fetch.py').read().split("get('transportation'")[0].replace("(-4.03,40.36,-3.34,40.67)","(-4.21,40.54,-3.98,40.67)");exec(src)
j=sys.argv[1]
if j=='r': get('transportation','segment',['geometry','class','names','road_flags','level_rules'],pc.field('subtype')=='road');os.rename('segment.parquet','rd/segment.parquet')
if j=='b':
    get('buildings','building',['geometry','height','num_floors','class','subtype','roof_shape','facade_color','level','is_underground'])
    get('buildings','building_part',['geometry','height','min_height','num_floors','roof_shape','roof_height','roof_color','facade_color','level','is_underground'])
if j=='l':
    for t in('land_use','water','land'): get('base',t,['geometry','subtype','class'])
    get('base','land_cover',['geometry','subtype'])
if j=='p':
    get('places','place',['geometry','names','basic_category','confidence','operating_status'],pc.field('confidence')>.6)
    d=ds.dataset('overturemaps-us-west-2/release/2026-12-16.0/theme=base/type=infrastructure/',filesystem=s3,format='parquet')
    f=(pc.field('bbox','xmin')<B[2])&(pc.field('bbox','xmax')>B[0])&(pc.field('bbox','ymin')<B[3])&(pc.field('bbox','ymax')>B[1])&(~pc.field('subtype').isin(['transit','bridge','rail','platform']))
    pq.write_table(d.to_table(columns=['geometry','subtype','class','height'],filter=f),'furn.parquet')
