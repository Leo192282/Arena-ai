import React from 'react';
import {Composition} from 'remotion';
import {Video} from './Video';
import statue from './data/statue.json';
import cheese from './data/cheese.json';
import type {Timeline} from './types';
export const Root:React.FC=()=> <>{([['StevePatung','statue',statue],['SteveCheese','cheese',cheese]] as const).map(([id,story,t])=><Composition key={id} id={id} component={Video} width={1080} height={1920} fps={30} durationInFrames={t.totalFrames} defaultProps={{story,timeline:t as Timeline}}/>)}</>;
