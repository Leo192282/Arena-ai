import type {ShotContext,Shot} from '../types';
import {anchor,base,mix,lerp} from './common';
import {secondaryWave} from '../three/animUtils';
export function Scene4({frame,p}:ShotContext):Shot{const start=anchor(15),pos:[number,number,number]=[0,start[1]+1.1,start[2]-p*.9],o=base(pos),crawl=Math.sin(frame*.12);o.pose={position:pos,rotation:[-1.05,Math.PI,0],head:[.45,.1,0],face:'determined',leftArm:-1.0+crawl*.35+secondaryWave(frame,5,.04,.12),rightArm:-1-crawl*.35,leftElbow:.7,rightElbow:.7,leftThigh:crawl*.5,rightThigh:-crawl*.5,leftKnee:1.1,rightKnee:1.1,sweat:true,wind:.25};o.camera=mix([9,pos[1]+4,pos[2]-.8],[8.5,pos[1]+3.6,pos[2]-1.4],p);o.target=[0,pos[1]+.7,pos[2]-1];o.fov=46;return o}
