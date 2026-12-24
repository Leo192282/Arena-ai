"""Rakit suara 8 adegan jadi satu master + timeline.json (30 fps). Hanya menyisipkan hening; isi rekaman tidak diubah."""
import json, os, numpy as np, soundfile as sf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); FPS=30
LEAD=0.5; TAIL=3.6                              # hening pembuka / tahan kartu judul
GAP={1:1.10,2:0.90,3:0.90,4:0.90,5:0.90,6:0.90,7:1.25}   # jeda setelah adegan (1 = sesudah "cakram berlubang", 7 = sebelum "Jadi TV bukan karya satu orang")
SELIP={4:[(10.775,0.35)]}                        # (detik di dalam klip, tambahan hening): satu ketuk setelah "1927"
K=json.load(open(f'{R}/audio/kata_per_adegan.json')); N=json.load(open(f'{R}/naskah/narasi.json'))
sr=24000; out=[np.zeros(int(LEAD*sr))]; t=LEAD; sc=[]
for s in K:
    k=s['adegan']; x,r=sf.read(f'{R}/audio/s{k}.wav'); assert r==sr and x.ndim==1
    h=sr//100; n=len(x)//h; db=20*np.log10(np.sqrt((x[:n*h].reshape(n,h)**2).mean(1))+1e-9); v=np.where(db>-45)[0]
    a=max(0,v[0]*h-int(.03*sr)); b=min(len(x),(v[-1]+1)*h+int(.09*sr)); w=[dict(q) for q in s['kata']]
    for q in w: q['t0']=max(q['t0'],a/sr+.03); q['t1']=min(q['t1'],(v[-1]+1)/100)
    parts=[];p=a;shift=0
    for (c,add) in SELIP.get(k,[]):
        ci=int(c*sr); assert np.abs(x[ci-120:ci+120]).max()<.01,'titik selip tidak hening'
        parts+=[x[p:ci],np.zeros(int(add*sr))]; p=ci
        for q in w:
            if q['t0']>=c: q['t0']+=add
            if q['t1']>c: q['t1']+=add
    parts.append(x[p:b]); y=np.concatenate(parts); f=int(.008*sr); y[:f]*=np.linspace(0,1,f); y[-f:]*=np.linspace(1,0,f)
    o=t-a/sr; words=[{'w':q['w'],'t0':round(q['t0']+o,3),'t1':round(q['t1']+o,3)} for q in w]
    assert ' '.join(q['w'] for q in words)==' '.join(N[k-1]['narasi'].split())
    sc.append({'adegan':k,'judul':N[k-1]['judul'],'suara0':round(t,3),'suara1':round(t+len(y)/sr,3),'kata':words})
    out.append(y); t+=len(y)/sr
    if k in GAP: out.append(np.zeros(int(GAP[k]*sr))); t+=GAP[k]
out.append(np.zeros(int(TAIL*sr))); m=np.concatenate(out); total=len(m)/sr
for i,s in enumerate(sc):  # batas adegan di tengah jeda
    s['t0']=0 if i==0 else round((sc[i-1]['suara1']+s['suara0'])/2,3)
    s['t1']=round(total,3) if i==len(sc)-1 else round((s['suara1']+sc[i+1]['suara0'])/2,3)
F=int(np.ceil(total*FPS)); H=sr//FPS; e=np.array([np.sqrt((m[i*H:(i+1)*H]**2).mean()) if (i+1)*H<=len(m) else 0 for i in range(F)])
e=np.clip(e/np.percentile(e[e>.01],90),0,1); env=[round(float(q),2) for q in e]
sf.write(f'{R}/audio/voice_master.wav',m,sr,subtype='PCM_16')
json.dump({'fps':FPS,'total':round(total,3),'frames':F,'adegan':sc,'env':env},open(f'{R}/web/timeline.json','w'),ensure_ascii=False)
def ts(t): return f'{int(t//60):02d}:{t%60:06.3f}'
with open(f'{R}/naskah/transkrip.txt','w') as g:
    for s in sc:
        g.write(f"[{ts(s['suara0'])} - {ts(s['suara1'])}] {s['adegan']}. {s['judul']}\n"+' '.join(q['w'] for q in s['kata'])+'\n\n')
print(f'total {total:.2f}s frames {F}')
for s in sc: print(s['adegan'],s['judul'],s['t0'],s['t1'])
