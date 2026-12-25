# Forced alignment: espeak-ng (id) synthesises the same words with known word times; DTW on MFCC maps them to the REAL voice.
import ctypes as C, numpy as np, soundfile as sf, json, sys, re
import espeakng_loader as el
from scipy.fftpack import dct
from scipy.signal import resample_poly
lib=C.CDLL(el.get_library_path())
class EV(C.Structure):
    class U(C.Union): _fields_=[('number',C.c_int),('name',C.c_char_p),('string',C.c_char*8)]
    _fields_=[('type',C.c_int),('uid',C.c_uint),('text_position',C.c_int),('length',C.c_int),('audio_position',C.c_int),('sample',C.c_int),('user_data',C.c_void_p),('id',U)]
sr=lib.espeak_Initialize(2,0,el.get_data_path().encode(),0)
CB=C.CFUNCTYPE(C.c_int,C.POINTER(C.c_short),C.c_int,C.POINTER(EV))
buf=[];evs=[]
@CB
def cb(w,n,e):
    if w and n>0: buf.append(np.ctypeslib.as_array(w,(n,)).copy())
    i=0
    while e[i].type!=0:
        if e[i].type==1: evs.append((e[i].text_position,e[i].length,e[i].audio_position))
        i+=1
    return 0
lib.espeak_SetSynthCallback(cb); print('voice',lib.espeak_SetVoiceByName(b'id'),sr)
lib.espeak_SetParameter(1,140,0)
PH={'1973.': 'seribu sembilan ratus tujuh puluh tiga.', '1973,': 'seribu sembilan ratus tujuh puluh tiga,', '1983': 'seribu sembilan ratus delapan puluh tiga', '1992.': 'seribu sembilan ratus sembilan puluh dua.', '1994,': 'seribu sembilan ratus sembilan puluh empat,', '2007,': 'dua ribu tujuh,', 'HP': 'hape', 'HP.': 'hape.', '8000X': 'delapan ribu eks', '3.995': 'tiga ribu sembilan ratus sembilan puluh lima', '30': 'tiga puluh', '1011': 'sepuluh sebelas', '899': 'delapan ratus sembilan puluh sembilan', '9': 'sembilan', '29': 'dua puluh sembilan', '1,4': 'satu koma empat', 'SMS.': 'es em es.', 'GSM': 'ji es em', 'GSM,': 'ji es em,', 'IBM': 'ai bi em', '4G': 'for ji', '5G,': 'faif ji,', 'iPhone': 'aifon', 'Bell': 'bel', 'Labs,': 'lebs,', 'Joel': 'joel', 'Engel': 'enggel', 'Steve': 'stif', 'Jobs': 'jobs', 'Apple': 'epel', 'HTC': 'eic ti si', 'Dream': 'drim', 'stylus,': 'stailus,', 'multi-touch,': 'multi tac,', 'nge-charge-nya': 'nge cas nya', 'smartphone': 'smart fon', 'App': 'ep', 'Store': 'stor', 'DynaTAC': 'dainatek', 'York': 'york', 'New': 'nyu', 'Cooper': 'kuper', 'Martin': 'martin', 'Manhattan': 'menheten', 'Motorola': 'motorola', "'Merry": 'meri', "Christmas'.": 'krismas.', 'Simon': 'saimon', 'email,': 'imel,', 'fax.': 'feks.', 'Android': 'endroid', 'lithium,': 'litium,', 'Francisco.': 'fransisko.', 'massal': 'masal'}
# each original word may become several espeak words; synthesise word-groups and keep mapping
def synth(words):
    txt='';starts=[]
    for w in words:
        starts.append(len(txt)); txt+=PH.get(w,w).replace('-',' ')+' '
    buf.clear();evs.clear()
    b=txt.encode()
    lib.espeak_Synth(b,len(b)+1,0,1,0,1,None,None); lib.espeak_Synchronize()
    a=np.concatenate(buf).astype(float)/32768
    t=[]
    for k,s in enumerate(starts):
        e=starts[k+1] if k+1<len(starts) else len(txt)
        c=[p for (pos,l,p) in evs if s<=pos-1<e]
        t.append(min(c)/1000 if c else None)
    return a,t
def mf(x,sr_):
    x=resample_poly(x,16000,sr_); H=160;W=400;N=512
    x=np.append(x[0],x[1:]-.97*x[:-1]); n=1+(len(x)-W)//H
    F=np.stack([x[i*H:i*H+W] for i in range(n)])*np.hamming(W); P=np.abs(np.fft.rfft(F,N))**2
    mel=lambda f:2595*np.log10(1+f/700); im=lambda m:700*(10**(m/2595)-1)
    pts=np.floor((N+1)*im(np.linspace(mel(80),mel(7600),42))/16000).astype(int); fb=np.zeros((40,N//2+1))
    for m in range(40):
        a,b,c=pts[m:m+3]; fb[m,a:b]=(np.arange(a,b)-a)/max(1,b-a); fb[m,b:c]=(c-np.arange(b,c))/max(1,c-b)
    L=np.log(P@fb.T+1e-8); e=L.mean(1); M=dct(L,type=2,axis=1,norm='ortho')[:,1:14]
    M=(M-M.mean(0))/(M.std(0)+1e-6); e=np.clip((e-np.percentile(e,95))/4,-3,0.5)[:,None]*1.6
    d=np.gradient(M,axis=0)
    return np.hstack([M,e,d])
def dtw(A,B):
    D=np.sqrt(((A[:,None,:]-B[None])**2).sum(2)); n,m=D.shape; Q=np.full((n+1,m+1),1e18);Q[0,0]=0
    bt=np.zeros((n+1,m+1),np.int8)
    for i in range(1,n+1):
        for j in range(1,m+1):
            c=(Q[i-1,j-1]+D[i-1,j-1],Q[i-1,j]+D[i-1,j-1]*1.1,Q[i,j-1]+D[i-1,j-1]*1.1); k=int(np.argmin(c)); Q[i,j]=c[k]; bt[i,j]=k
    i,j=n,m;P=[]
    while i>0 and j>0:
        P.append((i-1,j-1)); k=bt[i,j]
        if k==0:i-=1;j-=1
        elif k==1:i-=1
        else:j-=1
    return P[::-1],D
import os; R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')+'/'
N=json.load(open(R+'naskah/narasi.json')); out=[]
for s in N:
    k=s['adegan']; W=s['narasi'].split(); a,t=synth(W); x,xr=sf.read(R+f'audio/mentah/s{k}.wav')
    A=mf(a,sr);B=mf(x,xr); P,D=dtw(A,B); P=np.array(P)
    # onset snap: energy-based
    h=int(xr*.01); n=len(x)//h; db=20*np.log10(np.sqrt((x[:n*h].reshape(n,h)**2).mean(1))+1e-9)
    ok=[i for i,v in enumerate(t) if v is not None]; kosong=[W[i] for i,v in enumerate(t) if v is None]; t=list(np.interp(range(len(t)),ok,[t[i] for i in ok])); print('interpolasi:',kosong) if kosong else None
    ts=[]
    for ti in t:
        fr=min(len(A)-1,int(ti*100)); j=P[P[:,0]==fr,1]; ts.append(float(np.median(j))/100 if len(j) else None)
    for q,w in enumerate(ts): # snap to end of a nearby silence
        c=int(w*100); 
        for d in range(0,26):
            hit=None
            for z in (c-d,c+d):
                if 3<z<n-3 and db[z-3:z].max()<-42 and db[z:z+3].min()>-45: hit=z;break
            if hit: ts[q]=hit/100;break
    for q in range(1,len(ts)): ts[q]=max(ts[q],ts[q-1]+.05)
    cost=D[P[:,0],P[:,1]].mean()
    end=(np.where(db>-45)[0][-1]+1)/100
    ws=[{'w':w,'t0':round(ts[i],2),'t1':round((ts[i+1] if i+1<len(ts) else end),2)} for i,w in enumerate(W)]
    out.append({'adegan':k,'dur':round(len(x)/xr,3),'kata':ws}); print(k,'cost %.2f'%cost,' '.join(f"{w['w']}@{w['t0']}" for w in ws))
json.dump(out,open(R+'audio/kata_per_adegan.json','w'),ensure_ascii=False,indent=0)
