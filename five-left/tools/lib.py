import gzip,struct,json,numpy as np
import os
A=os.environ['ARA_ASSETS']+'/'  # the assets folder of the npm package ara3d-data 1.4.0 (MakeHuman data, CC0)
def pack(f):
    b=gzip.open(A+f).read();n=struct.unpack('<I',b[4:8])[0];h=json.loads(b[8:8+n]);o=8+n
    T={'Uint32Array':'<u4','Float32Array':'<f4','Uint8Array':'u1','Uint16Array':'<u2','Int16Array':'<i2','Int32Array':'<i4','Int8Array':'i1'}
    best=None
    for base in(o,(o+3)//4*4):
        try:return h['meta'],{a['name']:np.frombuffer(b,T[a['type']],a['length'],base+a['offset']) for a in h['arrays']}
        except ValueError as e:best=e
    raise best
