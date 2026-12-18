import type {Pose} from './three/Explorer3D';
import type {Vec} from './three/Primitives';
export type Word={text:string;start:number;end:number};
export type SceneTiming={id:number;text:string;audio:string|null;duration:number;audioFrames:number;pauseAfter:number;actualPauseAfter:number;startFrame:number;durationFrames:number;words:Word[];timingSource:string};
export type Timeline={title:string;fps:number;width:number;height:number;totalFrames:number;totalSeconds:number;scenes:SceneTiming[]};
export type ShotContext={frame:number;fps:number;scene:SceneTiming;p:number};
export type Shot={pose:Pose;camera:Vec;target:Vec;fov:number;treadOffset:number;reveal:boolean;showThrone:boolean;tv:'show'|'low'|'run';press:boolean;butter:boolean;snowOnNose:boolean;burst:number;comic?:string;speedLines?:boolean};
