export type Word={text:string;start:number;end:number};
export type Scene={id:number;text:string;audio:string|null;duration:number;audioFrames:number;startFrame:number;durationFrames:number;pauseAfter:number;words:Word[];timingSource:string};
export type Timeline={title:string;fps:number;totalFrames:number;totalSeconds:number;scenes:Scene[]};
