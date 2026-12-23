import json,numpy as np,soundfile as sf
S=json.load(open('script.json'));FPS=24;t=0;out=[]
for id,items in json.load(open('shots.json')):
    s={'id':id,'start':t,'lines':{},'marks':{}}
    for it in items:
        if isinstance(it,(int,float)): t+=it
        elif it[0]=='#': s['marks'][it[1:]]=round(t-s['start'],4)
        else:
            a,sr=sf.read(f'voices/{it[1:]}.wav');d=len(a)/sr;n=sr//FPS
            env=[float(np.sqrt((a[i:i+n]**2).mean())) for i in range(0,len(a),n)];m=max(env)
            who,text=S['lines'][it[1:]]
            s['lines'][it[1:]]={'t':round(t-s['start'],4),'d':round(d,4),'who':who,'text':text,'env':[round(min(1,e/m*1.3),2) for e in env]}
            t+=d
    t=round(t*FPS)/FPS; s['end']=t; out.append(s)
json.dump({'fps':FPS,'total':t,'shots':out},open('timeline.json','w'))
print('total',round(t,1),'s');print(' '.join(f"{s['id']}:{s['start']:.1f}" for s in out))
