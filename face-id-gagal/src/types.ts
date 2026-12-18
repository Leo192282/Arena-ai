export interface Word {text:string;start:number;end:number}
export interface SceneTiming {id:number;text:string;audio:string;duration:number;audioFrames:number;pauseAfter:number;actualPauseAfter:number;durationFrames:number;startFrame:number;timingSource:'WordBoundary'|'estimated';words:Word[]}
export interface Timeline {title:string;fps:number;width:number;height:number;totalFrames:number;totalSeconds:number;voice:string;voiceRate:string;voicePitch:string;scenes:SceneTiming[]}
