import React from 'react';
import { Composition } from 'remotion';
import { Film, FILM_SECONDS } from './Film';
import { FPS } from './kit';
export const Root: React.FC = () => (
  <Composition id="ProductFilm" component={Film} durationInFrames={Math.round(FILM_SECONDS * FPS)} fps={FPS} width={1080} height={1920} defaultProps={{ bgm: true, measure: false }} />
);
