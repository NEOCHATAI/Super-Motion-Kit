import { spring } from 'remotion';

// A spring that starts at `start`; frames are counted at 30 fps (fractions are fine).
export const springAt = (frame: number, start: number, opts: { damping?: number; stiffness?: number; mass?: number } = {}) => {
  const { damping = 18, stiffness = 170, mass = 1 } = opts;
  return frame <= start ? 0 : spring({ frame: frame - start, fps: 30, config: { damping, stiffness, mass } });
};
