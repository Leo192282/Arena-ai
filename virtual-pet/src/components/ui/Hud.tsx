import { useState } from 'react';
import { CircleHelp, Droplets, Footprints, Heart, House, Moon, Settings2, Sparkles, TreePine, Utensils, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { ROOM_META } from '../../data/config';
import { useGameStore } from '../../store/useGameStore';
import type { RoomId } from '../../types';

type Need = {room:RoomId;label:string;value:number;icon:LucideIcon};
function NeedButton({need,active,onClick}:{need:Need;active:boolean;onClick:()=>void}){
 const Icon=need.icon,value=Math.round(need.value),tone=value>50?'good':value>=20?'attention':'low';
 return <button className={`need ${active?'active':''}`} onClick={onClick} aria-label={`${need.label} ${value}%`} aria-current={active?'page':undefined}>
  <span className={`need-ring ${tone}`} style={{'--amount':`${value}%`} as React.CSSProperties}><span className="need-inner"><Icon size={21} strokeWidth={2.2}/></span></span>
  <span className="need-label">{need.label}</span><b>{value}%</b>
 </button>;
}
function SettingsPanel({close}:{close:()=>void}){
 const name=useGameStore(s=>s.petName),setName=useGameStore(s=>s.setPetName),reset=useGameStore(s=>s.reset);
 const [draft,setDraft]=useState(name),[confirm,setConfirm]=useState(false);
 return <div className="modal-backdrop" onClick={close}><section className="settings-panel" role="dialog" aria-modal="true" aria-labelledby="settings-title" onClick={e=>e.stopPropagation()}>
  <div className="modal-head"><div><small>RUANG PRIBADIMU</small><h2 id="settings-title">Pengaturan</h2></div><button className="icon-btn" onClick={close} aria-label="Tutup pengaturan"><X size={19}/></button></div>
  <label htmlFor="pet-name">Nama teman kecilmu</label><div className="name-row"><input id="pet-name" value={draft} maxLength={18} onChange={e=>setDraft(e.target.value)}/><button className="save-name" onClick={()=>setName(draft)} disabled={!draft.trim()}>Simpan</button></div>
  <p>Progres tersimpan di perangkat ini. Nilai kebutuhan juga berubah saat kamu kembali.</p>
  {!confirm?<button className="reset-btn" onClick={()=>setConfirm(true)}>Mulai ulang permainan</button>:<div className="confirm"><p>Hapus seluruh progres di perangkat ini?</p><div><button onClick={()=>setConfirm(false)}>Batal</button><button className="danger-btn" onClick={()=>{reset();close();}}>Ya, hapus</button></div></div>}
  <small className="phase-note">Fase 1 · fitur perawatan dan suara menyusul.</small>
 </section></div>;
}
export function Hud(){
 const [settings,setSettings]=useState(false),[help,setHelp]=useState(false);
 const {stats,currentRoom,setRoom,petName,level,xp,xpToNextLevel,coins,travelTokens}=useGameStore();
 const needs:Need[]=[{room:'living_room',label:'Senang',value:stats.fun,icon:Heart},{room:'kitchen',label:'Makan',value:stats.hunger,icon:Utensils},{room:'bathroom',label:'Bersih',value:(stats.cleanliness+stats.toilet)/2,icon:Droplets},{room:'bedroom',label:'Energi',value:stats.energy,icon:Moon}];
 return <>
  <header className="topbar"><div className="profile"><div className="avatar"><Footprints size={19}/></div><div className="profile-text"><span>TEMAN KECILMU</span><b>{petName} <i>Lv. {level}</i></b><div className="xp"><span style={{width:`${Math.max(0,Math.min(100,xp/xpToNextLevel*100))}%`}}/></div></div></div>
   <div className="top-actions"><div className="currency" aria-label={`${coins} koin`}><span>●</span> {coins}</div><div className="currency tokens" aria-label={`${travelTokens} tiket`}><span>✦</span> {travelTokens}</div><button className="icon-btn" onClick={()=>setSettings(true)} aria-label="Pengaturan"><Settings2 size={19}/></button></div>
  </header>
  <div className="room-info"><div><div className="eyebrow"><span className="eyebrow-dot"/> RUMAH {petName.toUpperCase()}</div><h1>{ROOM_META[currentRoom].label}</h1><p>{ROOM_META[currentRoom].subtitle.replace('Piko',petName)}</p></div><button className="help-btn" onClick={()=>setHelp(!help)} aria-label="Tentang fase ini" aria-expanded={help}><CircleHelp size={19}/></button></div>
  {help&&<div className="help-pop" role="status">Ini fondasi game: jelajahi lima ruangan dan pantau kebutuhan Piko. Makan, bermain, suara, dan interaksi hadir di fase berikutnya.</div>}
  <div className="scene-tag"><Sparkles size={13}/> TEMAN BARU, CERITA BARU</div>
  <button className={`yard-button ${currentRoom==='backyard'?'selected':''}`} onClick={()=>setRoom(currentRoom==='backyard'?'living_room':'backyard')} aria-label={currentRoom==='backyard'?'Kembali ke ruang santai':'Pergi ke halaman'}>{currentRoom==='backyard'?<House size={20}/>:<TreePine size={20}/>}<span>{currentRoom==='backyard'?'Rumah':'Halaman'}</span></button>
  <div className="bottom-sheet"><div className="sheet-header"><div><small>KEBUTUHAN {petName.toUpperCase()}</small><strong>Rawat teman kecilmu</strong></div><span className="sheet-hint">PILIH RUANGAN <span>↗</span></span></div><nav className="need-list" aria-label="Pindah ruangan">{needs.map(n=><NeedButton key={n.room} need={n} active={currentRoom===n.room} onClick={()=>setRoom(n.room)}/>)}</nav><div className="sheet-footer"><span><span className="live-dot"/> TERSIMPAN DI PERANGKAT</span><span>FASE 01 / 06</span></div></div>
  {settings&&<SettingsPanel close={()=>setSettings(false)}/>}
 </>;
}
