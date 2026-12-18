import type {ShotContext,Shot} from '../types';
import {anchor,base,cue,fade,mix} from './common';
export function Scene7({frame,scene}:ShotContext):Shot{const pos=anchor(1),o=base(pos),wide=fade(frame,0,38),royal=fade(frame,cue(scene,'raja',.74)-25,60);o.pose={position:pos,head:[0,.3,0],face:'confused',leftElbow:.4,rightElbow:.4,wind:.2};o.reveal=true;o.showThrone=true;o.tv='show';o.camera=mix(mix([4,pos[1]+4,pos[2]+9],[22,18,27],wide),[12,8,9],royal);o.target=mix(mix([0,pos[1]+1,pos[2]],[2,5,-3],wide),[9,4.3,-2.6],royal);o.fov=42;o.comic=wide>.4&&royal<.3?'PLOT TWIST!':undefined;return o}
