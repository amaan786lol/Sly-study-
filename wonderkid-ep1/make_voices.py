"""Makes voices/<id>.wav for every line in script.json. Usage: make_voices.py <folder with kokoro-v1.0.onnx + voices-v1.0.bin>
To use another voice engine, just replace the wavs (same names) and re-run build.sh; the scenes re-time themselves."""
import json,sys,os,numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
k=Kokoro(sys.argv[1]+'/kokoro-v1.0.onnx',sys.argv[1]+'/voices-v1.0.bin')
S=json.load(open('script.json'))
for id,(who,text) in S['lines'].items():
    c=S['cast'][who]
    a,sr=k.create(text,voice=c['voice'],speed=S['speed_overrides'].get(id,c['speed']),lang='en-gb' if c['voice'][0]=='b' else 'en-us')
    i=np.where(np.abs(a)>0.01)[0]; a=a[max(0,i[0]-600):i[-1]+1800]
    a=a/np.abs(a).max()*0.85
    sf.write(f'voices/{id}.wav',a,sr); print(id,round(len(a)/sr,2))
