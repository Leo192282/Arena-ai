import type { PetStats, RoomId } from '../types';
export const NEED_DECAY: Readonly<PetStats> = { fun: .04, hunger: .03, toilet: .035, cleanliness: .025, energy: .03 };
export const SLEEP_ENERGY_GAIN = .4;
export const MAX_OFFLINE_SECONDS = 24 * 60 * 60;
export const ROOM_META: Record<RoomId, { label:string; subtitle:string; color:string; background:string }> = {
 living_room:{label:'Ruang Santai',subtitle:'Waktunya bersama Piko',color:'#f4ad72',background:'#f6ddc2'},
 kitchen:{label:'Dapur',subtitle:'Ada yang lapar?',color:'#f5ba65',background:'#fbe9cb'},
 bathroom:{label:'Kamar Mandi',subtitle:'Segar dan bersih',color:'#8accc9',background:'#d9efea'},
 bedroom:{label:'Kamar Tidur',subtitle:'Istirahat yang nyaman',color:'#a6a4d4',background:'#e5e1f1'},
 backyard:{label:'Halaman',subtitle:'Petualangan menunggu',color:'#92c892',background:'#dcefd9'},
};
// A developer may point this to a licensed .glb/.gltf in public/models.
// null uses the fully working procedural model; no network request is made.
export const PET_MODEL_URL: string | null = null;
