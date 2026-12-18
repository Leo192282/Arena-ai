import {Composition} from 'remotion';
import {FaceIdVideo} from './FaceIdVideo';
import timing from './data/timeline.json';
import type {Timeline} from './types';
const timeline=timing as Timeline;
export function RemotionRoot(){return <Composition id="FaceIdGagal" component={FaceIdVideo} width={1080} height={1920} fps={30} durationInFrames={timeline.totalFrames} defaultProps={{timeline}} calculateMetadata={({props})=>({durationInFrames:props.timeline.totalFrames,fps:props.timeline.fps,width:props.timeline.width,height:props.timeline.height})}/>}
