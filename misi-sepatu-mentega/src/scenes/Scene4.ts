import type {ShotContext,Shot} from '../types';
import {anchor,base,mix,lerp} from './common';
import {secondaryWave} from '../three/animUtils';
export function Scene4({frame,p}:ShotContext):Shot{const start=anchor(15),pos:[number,number,number]=[0,start[1]+.55,start[2]-p*.9],o=base(pos),crawl=Math.sin(frame*.12);o.pose={position:pos,rotation:[-1.05,Math.PI,0],head:[.45,.1,0],face:'determined',leftArm:-1.0+crawl*.35+secondaryWave(frame,5,.04,.12),rightArm:-1-crawl*.35,leftElbow:.7,rightElbow:.7,leftThigh:crawl*.5,rightThigh:-crawl*.5,leftKnee:1.1,rightKnee:1.1,sweat:true,wind:.25};o.camera=mix([6.8,pos[1]+3,pos[2]-5],[5.5,pos[1]+2.4,pos[2]-4],p);o.target=[0,pos[1]+1,pos[2]-1];return o}
