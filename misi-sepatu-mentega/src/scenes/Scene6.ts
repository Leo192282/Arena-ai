import type {ShotContext,Shot} from '../types';
import {anchor,base,cue,fade,mix} from './common';
import {easeOutBounce} from '../three/animUtils';
export function Scene6({frame,scene}:ShotContext):Shot{const pos=anchor(1),o=base(pos),turn=fade(frame,cue(scene,'samping',.43),25);o.pose={position:pos,rotation:[-.32,0,0],leftThigh:-1,rightThigh:-1,leftKnee:.3,rightKnee:.3,head:[0,turn*.6,Math.sin(frame*.13)*.12*(1-turn)],face:turn>.5?'panic':'dizzy',dizzy:turn<.5,alert:turn>.5,lookX:turn,wind:.1};o.reveal=true;o.burst=frame<20?(1-frame/20)*.7:0;o.camera=mix([3.5,pos[1]+4,pos[2]+8],[6,pos[1]+4,pos[2]+7],turn);o.target=mix([0,pos[1]+1.4,pos[2]],[1.5,pos[1]+1,pos[2]-1],turn);return o}
