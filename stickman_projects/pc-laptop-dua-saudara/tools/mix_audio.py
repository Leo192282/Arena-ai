#!/usr/bin/env python3
"""Bed musik/sfx orisinal prosedural, sangat rendah di bawah narasi."""
from __future__ import annotations

import json
import math
import wave
from pathlib import Path

import numpy as np

PROJECT=Path(__file__).resolve().parents[1]
SOURCE=PROJECT/'audio'/'narration.wav'
OUT=PROJECT/'audio'/'final_mix.wav'


def read(path):
    with wave.open(str(path),'rb') as w:
        sr=w.getframerate(); n=w.getnchannels(); sw=w.getsampwidth(); frames=w.getnframes(); raw=w.readframes(frames)
    if sw!=2 or n!=1: raise RuntimeError('Narasi harus mono PCM16')
    return sr,np.frombuffer(raw,dtype='<i2').astype(np.float64)/32768


def main():
    sr,voice=read(SOURCE); n=len(voice); t=np.arange(n,dtype=np.float64)/sr; bed=np.zeros(n,dtype=np.float64)
    chords=[(130.81,164.81,196.00),(110.00,130.81,164.81),(87.31,110.00,130.81),(98.00,123.47,146.83)]
    chord_len=8.0
    for start in np.arange(0,n/sr,chord_len):
        chord=chords[int(round(start/chord_len))%len(chords)]; i=int(start*sr); j=min(n,int((start+chord_len+1.2)*sr)); local=t[i:j]-start
        env=np.minimum(1,local/1.1)*np.minimum(1,(chord_len+1.2-local)/1.2); env=np.maximum(0,env)
        pad=np.zeros_like(local)
        for k,f in enumerate(chord):
            vibrato=.0025*np.sin(2*np.pi*.17*local+k)
            pad+=(np.sin(2*np.pi*f*local+vibrato)+.12*np.sin(2*np.pi*2*f*local+.3*k))/3
        bed[i:j]+=pad*env
    # Ducking halus berdasarkan energi narasi; tidak mengubah timing/isi suara.
    hop=int(sr*.1); energy=np.array([np.sqrt(np.mean(voice[i:i+hop]**2)) for i in range(0,n,hop)])
    envelope=np.interp(np.arange(n)/sr,np.arange(len(energy))*.1,energy)
    envelope=np.clip(envelope/.12,0,1); bed*=.012*(1-.32*envelope)
    fade=np.minimum(1,t/1.5)*np.minimum(1,(n/sr-t)/2.5); bed*=np.maximum(0,fade)
    # Chime orisinal singkat: portal, Intel, IBM, SSD, penutup.
    events=[13.5,40.9,59.8,123.45,177.2]
    for k,start in enumerate(events):
        i=int(start*sr); dur=.42; j=min(n,i+int(dur*sr)); x=np.arange(j-i)/sr
        env=np.exp(-x*10)*(1-np.exp(-x*65)); base=[659.25,783.99,880.0,987.77,659.25][k]
        bed[i:j]+=.018*env*(np.sin(2*np.pi*base*x)+.35*np.sin(2*np.pi*base*1.5*x))
    mix=voice+bed; peak=float(np.max(np.abs(mix))); gain=min(1,.97/peak) if peak else 1; mix*=gain
    data=(np.clip(mix,-1,1)*32767).astype('<i2')
    OUT.parent.mkdir(parents=True,exist_ok=True)
    with wave.open(str(OUT),'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(data.tobytes())
    manifest={'source':'audio/narration.wav','output':'audio/final_mix.wav','duration':n/sr,'sampleRate':sr,'channels':1,'sampleWidth':2,'voicePeak':float(np.max(np.abs(voice))),'musicRms':float(np.sqrt(np.mean(bed**2))),'mixPeak':float(np.max(np.abs(mix))),'gain':gain,'originalProceduralMusic':True,'copyrightedAssets':False,'events':events}
    (PROJECT/'mix_manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(manifest,ensure_ascii=False,indent=2))

if __name__=='__main__': main()
