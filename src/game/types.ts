export type ScreenState =
  | 'intro'
  | 'register'
  | 'gate'
  | 'game'
  | 'treasure'
  | 'stage2'
  | 'stage3'
  | 'stage4'
  | 'stage6'
  | 'stage_fergana';

export type MissionPhase = 'find_oqsoqol' | 'whisper_cutscene' | 'riddle' | 'parol_chase';

export type Gender = 'boy' | 'girl';

export type Outfit = 'classic' | 'chopon';

export interface Canal {
  x: number;
  width: number;
  hasBridge?: boolean;
}

export interface Obstacle {
  x: number;
  width: number;
  height: number;
  kind: 'xum' | 'fence';
}

export interface HidingSpot {
  id: number;
  x: number;
  kind: 'tree' | 'haystack' | 'wall_corner';
  scale?: number;
  isAncient?: boolean;
}

export interface LandmarkProp {
  x: number;
  kind: 'pump' | 'tandoor';
}

export interface Collectible {
  id: number;
  x: number;
  y: number;
  kind: 'coin' | 'scroll';
  collected: boolean;
}

export type ChaserAIState = 'chase' | 'searching' | 'walking_away' | 'respotting';

export interface Chaser {
  id: number;
  x: number;
  speed: number;
  runPhase: number;
  facing: 1 | -1;
  aiState: ChaserAIState;
  stateTimer: number;
  lookDir: 1 | -1;
  shoutText: string;
  shirtColor: string;
  vestColor: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'dust' | 'spark' | 'water' | 'leaf' | 'gold' | 'smoke' | 'straw';
}
