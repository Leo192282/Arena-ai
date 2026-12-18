import type { GameData, RoomId } from '../types';
const rooms: RoomId[]=['living_room','kitchen','bathroom','bedroom','backyard'];
export function defaultGame(now=Date.now()):GameData {
 return {petName:'Piko',level:1,xp:0,xpToNextLevel:100,coins:250,travelTokens:2,
  stats:{fun:85,hunger:80,toilet:90,cleanliness:90,energy:85},currentRoom:'living_room',
  isSleeping:false,isLightOn:true,isOnToilet:false,illness:null,dirtSpots:0,activeToyId:null,
  foodInventory:{},ownedOutfits:[],equippedOutfit:{fur:'cream',eyes:'brown',body:null,hat:null,glasses:null},
  ownedFurniture:[],roomDecor:Object.fromEntries(rooms.map(r=>[r,{wallpaper:'default',floor:'default',mainItem:'default'}])) as GameData['roomDecor'],
  unlockedMiniPets:[],activeMiniPetIndex:0,unlockedStickers:[],settings:{sfx:true,bgm:true,micEnabled:false},lastSavedTimestamp:now};
}
