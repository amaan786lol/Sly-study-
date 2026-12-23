"""usage: align.py script wavdir out.json from to -> word times per chunk; lists chunks whose speech doesn't match the text"""
import sys,os,json,re,difflib,numpy as np,librosa
from faster_whisper import WhisperModel
from script_parse import parse
sc,wd,out,a,b=sys.argv[1:6]; A=json.load(open(out)) if os.path.exists(out) else {}
m=WhisperModel("base.en",device="cpu",compute_type="int8",cpu_threads=2)
nw=lambda s:re.sub(r"[^a-z0-9]","",s.lower().replace("mr.","mister"))
for l in parse(sc):
    if 'spk' not in l or not a<=l['id']<=b: continue
    for i,c in enumerate(l['chunks']):
        k=f"{l['id']}_{i}"; f=f"{wd}/{k}.wav"
        if not os.path.exists(f): print("MISSING",k); continue
        mt=os.path.getmtime(f)
        if k in A and A[k]['mt']==mt: continue
        x,_=librosa.load(f,sr=16000); idx=librosa.effects.split(x,top_db=38,frame_length=512,hop_length=128)
        s0,s1=(idx[0][0]/16000,idx[-1][1]/16000) if len(idx) else (0,len(x)/16000)
        got=[w for s in m.transcribe(x,word_timestamps=True,beam_size=2,condition_on_previous_text=False)[0] for w in s.words]
        W=c['text'].split(); g=[nw(w.word) for w in got]; t=[nw(w) for w in W]; st=[None]*len(W); en=[None]*len(W)
        sm=difflib.SequenceMatcher(None,t,g,autojunk=False)
        for p,q,n in sm.get_matching_blocks():
            for j in range(n): st[p+j]=got[q+j].start; en[p+j]=got[q+j].end
        # fill unmatched words by character share between neighbours
        j=0
        while j<len(W):
            if st[j] is None:
                e=j
                while e<len(W) and st[e] is None: e+=1
                lo=en[j-1] if j else s0; hi=st[e] if e<len(W) else s1; hi=max(hi,lo+.05); L=[len(w)+1 for w in W[j:e]]; acc=lo
                for z,n in zip(range(j,e),L): st[z]=acc; acc+=(hi-lo)*n/sum(L); en[z]=acc
                j=e
            else: j+=1
        r=difflib.SequenceMatcher(None,"".join(t),"".join(g)).ratio()
        A[k]=dict(mt=mt,s0=s0,s1=s1,w=[[max(s0,x),max(s0,y)] for x,y in zip(st,en)],r=r,heard=" ".join(w.word.strip() for w in got))
        rate=len(c['text'])/(s1-s0)
        if r<.88 or rate<8 or rate>24: print(f"CHECK {k} r={r:.2f} rate={rate:.0f} dur={s1-s0:.1f} | {c['text'][:90]} | {A[k]['heard'][:90]}")
json.dump(A,open(out,"w")); print("aligned",len(A))
