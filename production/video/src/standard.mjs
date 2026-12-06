// StackUnfold's blueprint treatment and scene palette.
import profile from '../release-profile.json' with {type:'json'};
export const theme = Object.freeze({
  width: profile.width, height: profile.height, fps: profile.fps,
  ink: '#263354', orange: '#bd4827', cream: '#fff2d9', line: '#705961',
  shadow: '4px 8px 14px #4c302b40',
  surfaceText: '#fff1e3', route: '#b48771',
  brand: 'StackUnfold',
  voice: profile.voice.name, speed: profile.voice.speed,
});
export const moods = Object.freeze({
  desk: ['#efe0c2','#ed7132'],
  map: ['#eadbbe','#e6672d'],
  macro: ['#f3dfc4','#e96e35'],
  travel: ['#edd8b7','#e36830'],
  receiver: ['#f1dfbe','#e97536'],
});
export const clamp = t => Math.max(0, Math.min(1, t));
export function ease(t, a = 0, b = 1) {
  const q = clamp((t - a) / (b - a));
  return q * q * (3 - 2 * q);
}
export const mix = (a, b, t) => a + (b - a) * t;

export const sceneTypes = Object.freeze(['map','hero','state','path','stack','compare','recap','osi']);
