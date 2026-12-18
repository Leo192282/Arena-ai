import {spring} from 'remotion';
import type {ShotContext,Shot} from '../types';
import {anchor,base,mix} from './common';
import {easeInOut} from '../three/animUtils';
export function Scene1({frame,fps,p}:ShotContext):Shot{const pos=anchor(14),o=base(pos),stretch=spring({frame,fps,config:{damping:12,stiffness:80}});o.pose={position:pos,face:'happy',head:[0,Math.sin(frame*.035)*.26,0],leftArm:-.7*(1-stretch),rightArm:-.7*(1-stretch),leftArmZ:.35,rightArmZ:-.35,leftElbow:.7,rightElbow:.7,scaleAmount:.06*Math.sin(frame*.055),wind:.35};o.camera=mix([7,pos[1]+7,pos[2]+13],[4.3,pos[1]+4,pos[2]+9],easeInOut(p));o.target=[0,pos[1]+2,pos[2]-1.7];return o}
