import pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.compute as pc, pyarrow.parquet as pq, os,time,sys
s3=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ.get('HTTPS_PROXY') or None)
B=(-4.03,40.36,-3.34,40.67)
def get(theme,typ,cols,extra=None):
    t=time.time()
    d=ds.dataset(f'overturemaps-us-west-2/release/2026-12-16.0/theme={theme}/type={typ}/',filesystem=s3,format='parquet')
    if cols is None: print(d.schema); return
    b=ds.field('bbox')
    f=(pc.field('bbox','xmin')<B[2])&(pc.field('bbox','xmax')>B[0])&(pc.field('bbox','ymin')<B[3])&(pc.field('bbox','ymax')>B[1])
    if extra is not None: f=f&extra
    tb=d.to_table(columns=cols,filter=f); pq.write_table(tb,f'{typ}.parquet'); print(typ,tb.num_rows,round(time.time()-t),'s',flush=True)
W=sys.argv[1]
if W=='b': get('buildings','building',['geometry','height','num_floors','class','subtype','roof_shape','facade_color','level','is_underground'])
if W=='r': get('transportation','segment2' if 0 else 'segment',['geometry','class','names','road_flags','level_rules'],pc.field('subtype')=='road')
if W=='l':
  get('base','land_use',['geometry','subtype','class'])
  get('base','water',['geometry','subtype','class'])
  get('base','land',['geometry','subtype','class'])
  get('base','land_cover',['geometry','subtype'])
