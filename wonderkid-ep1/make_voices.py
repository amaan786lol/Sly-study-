"""voices/<shot>_<n>.wav for every line in shots.js (cast.json: voice, speed, pitch). Skips lines already made.
make_voices.py <folder with kokoro-v1.0.onnx + voices-v1.0.bin> [part parts]
To use another voice engine (e.g. Chatterbox), replace the wavs under the same names and rebuild: scenes re-time themselves."""
import json,sys,os,subprocess,hashlib,numpy as np,soundfile as sf,onnxruntime as ort
from kokoro_onnx import Kokoro
p,n=(int(sys.argv[2]),int(sys.argv[3])) if len(sys.argv)>3 else (0,1)
o=ort.SessionOptions();o.intra_op_num_threads=max(1,os.cpu_count()//n)
k=Kokoro.from_session(ort.InferenceSession(sys.argv[1]+'/kokoro-v1.0.onnx',o,providers=['CPUExecutionProvider']),sys.argv[1]+'/voices-v1.0.bin')
SAY=lambda x:x.replace('...',',').replace('Zidane','Zee-dahn')  # spelling the voice engine reads correctly
# names the engine gets wrong: its phonemes -> the right ones (only lines that contain them take this route)
PH={'Zimbabwe':('zɪmbˈɑːbwi','zɪmbˈɑːbweɪ'),'Harare':('ɹˈɑːɹi','ɹˈɑːɹeɪ'),'sadza':('dzə','dzə'),'Bulawayo':('bjˈʊlɐwˌeɪoʊ','bˌʊləwˈaɪoʊ'),'Mutare':('mjˈuːɾɛɹ','muːtˈɑːɹeɪ'),'Gweru':('ɡwˈɛɹuː','ɡwˈeɪɹuː'),'Tariro':('tɑːɹɹˈiəɹoʊ','tɑːɹˈiːɹoʊ'),'Dube':('djˈuːb','dˈuːbeɪ'),'Allah':('ˈælə','ɐlˈɑː')}
def speak(text,**o):
    x=SAY(text);w=[p for p in PH if p in x]
    if not w:return k.create(x,**o)
    x=k.tokenizer.phonemize(x,o['lang'])
    for p in w:x=x.replace(*PH[p])
    x=x.replace('sˈædzə','sˈɑːdzə').replace('sˈadzə','sˈɑːdzə');print(text,'->',x);return k.create(x,is_phonemes=True,**o)
C=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'cast.json')));i=0
for s in json.loads(subprocess.check_output(['node','shots.js'])):
    L=[x for x in s['items'] if isinstance(x,dict)]
    for j,l in enumerate(L):
        i+=1
        if i%n!=p: continue
        (who,text),=l.items();v,sp,pt=C[who];f=f"voices/{s['id']}_{j}";h=hashlib.md5(repr((v,sp,pt,text)).encode()).hexdigest()
        if os.path.exists(f+'.wav') and os.path.exists(f+'.md5') and open(f+'.md5').read()==h: continue
        a,sr=speak(text,voice=v,speed=sp/pt,lang='en-gb' if v[0]=='b' else 'en-us')
        if pt!=1:a=np.interp(np.arange(int(len(a)/pt))*pt,np.arange(len(a)),a)
        q=np.where(np.abs(a)>.01)[0];a=a[max(0,q[0]-600):q[-1]+1800];sf.write(f+'.wav',a/np.abs(a).max()*.85,sr);open(f+'.md5','w').write(h)
