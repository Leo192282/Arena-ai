import React from 'react';
import {Composition} from 'remotion';
import timeline from './data/timeline.json';
import {ButterVideo} from './ButterVideo';
import type {Timeline} from './types';
export const Root:React.FC=()=> <Composition id="MisiSepatuMentega" component={ButterVideo} width={1080} height={1920} fps={30} durationInFrames={timeline.totalFrames} defaultProps={{timeline:timeline as Timeline}}/>;
