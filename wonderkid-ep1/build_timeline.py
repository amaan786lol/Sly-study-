import json,subprocess,numpy as np,soundfile as sf
FPS=24;t=0;out=[]
for s in json.loads(subprocess.check_output(['node','shots.js'])):
    s={**s,'start':t,'lines':[],'marks':{}};n=0
    for it in s.pop('items'):
        if isinstance(it,(int,float)): t+=it
        elif isinstance(it,str): s['marks'][it[1:]]=round(t-s['start'],4)
        else:
            (who,text),=it.items();a,sr=sf.read(f"voices/{s['id']}_{n}.wav");d=len(a)/sr;k=sr//FPS
            e=[float(np.sqrt((a[i:i+k]**2).mean())) for i in range(0,len(a),k)];m=max(e)
            s['lines'].append({'f':f"{s['id']}_{n}",'who':who,'text':text,'t':round(t-s['start'],4),'d':round(d,4),'env':[round(min(1,x/m*1.3),2) for x in e]});n+=1;t+=d
    t=round(t*FPS)/FPS;s['end']=t;out.append(s)
json.dump({'fps':FPS,'total':t,'shots':out},open('timeline.json','w'))
print(f"total {int(t//60)}:{t%60:04.1f}, {len(out)} shots")
