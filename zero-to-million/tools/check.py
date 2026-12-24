"""Transcribe lines and list ones that don't match the script. usage: check.py PART"""
import json,sys,re,os,difflib
from faster_whisper import WhisperModel
m=WhisperModel('base.en',device='cpu',compute_type='int8',cpu_threads=2)
n=lambda s:re.sub(r"[^a-z' ]",' ',re.sub(r'\[.*?\]','',s.lower())).split()
done=json.load(open('out/checked.json')) if os.path.exists('out/checked.json') else {}
for l in json.load(open('out/lines.json')):
    f=f"out/voice/{l['id']}.wav"
    if l['part']!=int(sys.argv[1]) or l['id'] in done or not os.path.exists(f): continue
    h=' '.join(s.text for s in m.transcribe(f,beam_size=1)[0]);r=difflib.SequenceMatcher(None,n(l['text']),n(h)).ratio();done[l['id']]=r;json.dump(done,open('out/checked.json','w'))
    if r<.82: print(round(r,2),l['id'],l['who'],'|',l['text'],'|',h,flush=True)
json.dump(done,open('out/checked.json','w'));print('checked',len(done))
