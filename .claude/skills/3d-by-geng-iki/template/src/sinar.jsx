// Cahaya matahari: berkas sinar + pijar (lapisan 2D) dan bayangan di wajah.
import React from 'react';
import {AbsoluteFill} from 'remotion';
// panggil setelah karakter dibuat: kepala dan wajah ikut menerima bayangan (rambut, hidung, hijab)
export const bayanganWajah=(c)=>c.kepala.traverse(m=>{if(m.isMesh)m.receiveShadow=true;});
const BERKAS=[[-4,140,.48],[5,66,.38],[13,200,.42],[23,84,.3],[33,160,.32],[44,96,.22]]; // sudut, lebar, kekuatan
export const Sinar=()=><AbsoluteFill style={{overflow:'hidden',pointerEvents:'none'}}>
 <AbsoluteFill style={{mixBlendMode:'screen'}}>{BERKAS.map(([a,w,k])=><div key={a} style={{position:'absolute',left:-40-w/2,top:-160,width:w,height:2300,transformOrigin:'50% 0',transform:`rotate(${a-42}deg)`,filter:'blur(22px)',
  background:`linear-gradient(180deg,rgba(255,226,160,${k}) 0%,rgba(255,220,150,${k*.55}) 45%,rgba(255,214,140,0) 85%)`}}/>)}</AbsoluteFill>
 <AbsoluteFill style={{mixBlendMode:'screen',background:'radial-gradient(circle at 0% 0%,rgba(255,240,200,.85),rgba(255,205,120,.32) 22%,transparent 46%)'}}/></AbsoluteFill>;
