export type RoomId = 'living_room' | 'kitchen' | 'bathroom' | 'bedroom' | 'backyard';
export type PetMood = 'happy' | 'neutral' | 'sad' | 'sleepy' | 'hungry' | 'dirty' | 'sick' | 'excited' | 'dizzy';
export type IllnessType = null | 'fever' | 'cold' | 'stomachache' | 'bruise' | 'germs' | 'hiccups';
export interface PetStats { fun: number; hunger: number; toilet: number; cleanliness: number; energy: number }
export interface RoomDecor { wallpaper: string; floor: string; mainItem: string }
export interface GameData {
 petName: string; level: number; xp: number; xpToNextLevel: number; coins: number; travelTokens: number;
 stats: PetStats; currentRoom: RoomId; isSleeping: boolean; isLightOn: boolean; isOnToilet: boolean;
 illness: IllnessType; dirtSpots: number; activeToyId: string | null;
 foodInventory: Record<string,number>; ownedOutfits: string[];
 equippedOutfit: { fur: string; eyes: string; body: string|null; hat: string|null; glasses: string|null };
 ownedFurniture: string[]; roomDecor: Record<RoomId,RoomDecor>; unlockedMiniPets: string[];
 activeMiniPetIndex: number; unlockedStickers: string[];
 settings: { sfx: boolean; bgm: boolean; micEnabled: boolean }; lastSavedTimestamp: number;
}
export interface GameActions { setRoom: (room:RoomId)=>void; advance: (now?:number)=>void; setPetName:(name:string)=>void; reset:()=>void }
export type GameState = GameData & GameActions;
