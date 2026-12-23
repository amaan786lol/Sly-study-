import re,json,sys
def parse(path):
    """-> list of {id,spk,chapter, shots:[{at_word,dir}], words:[...], chunks:[{text,pause}]}"""
    out=[];ch="";n=0;x=0
    for ln in open(path,encoding="utf8"):
        ln=ln.strip()
        if not ln or ln[0]=="#": continue
        if ln.startswith("=="): ch=ln[2:].strip(); out.append(dict(id=f"ch{len(out)}",chapter=ch)); continue
        ins=ln[0]=="+"; ln=ln.lstrip("+")   # "+" = line inserted later: gets id L125a, L125b.. so other ids stay put
        x=x+1 if ins else 0; id=f"L{n-1:03d}{chr(96+x)}" if ins else f"L{n:03d}"
        spk,body=ln.split(":",1); words=[];shots=[];segs=[[]]
        for tok in re.findall(r"\[[^\]]*\]|[^\s\[]+",body):
            if tok=="[pause]": segs.append([]); continue
            if tok[0]=="[": shots.append(dict(at=len(words),dir=tok[1:-1])); continue
            words.append(tok); segs[-1].append(tok)
        chunks=[]
        for i,sg in enumerate(segs):
            cur=""
            for s in re.split(r"(?<=[.!?]) ", " ".join(sg)):
                if cur and len(cur)+len(s)>230: chunks.append(dict(text=cur,gap=.22)); cur=s
                else: cur=(cur+" "+s).strip()
            chunks.append(dict(text=cur,gap=.75 if i<len(segs)-1 else 0))
        out.append(dict(id=id,spk=spk,shots=shots,words=words,chunks=chunks)); n+=not ins
    return out
if __name__=="__main__": json.dump(parse(sys.argv[1]),open(sys.argv[2],"w"))
