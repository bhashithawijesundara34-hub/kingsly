import { Difficulty } from './types';

export const PITCH_WIDTH = 300;
export const PITCH_HEIGHT = 600;
export const BATSMAN_WIDTH = 40;
export const BATSMAN_HEIGHT = 80;
export const BALL_SIZE = 20;
export const STUMPS_WIDTH = 40;
export const STUMPS_HEIGHT = 60;
export const MAX_WICKETS = 3;
export const BALL_START_Y = 20;
export const BATSMAN_START_Y = PITCH_HEIGHT - BATSMAN_HEIGHT - 30;
export const STUMPS_Y = PITCH_HEIGHT - STUMPS_HEIGHT;
export const BAT_SWING_DURATION = 200; // ms
export const HIT_SPEED_MULTIPLIER = 1.8;
export const MESSAGE_DURATION = 1500; // ms
export const FIELDER_SIZE = 30;
export const NUM_FIELDERS = 5;

export const DIFFICULTY_SETTINGS = {
  [Difficulty.Easy]: {
    ballSpeed: 4,
    batsmanSpeed: 6,
    ballSpawnRate: 2000, // ms per ball
    label: 'Easy',
    color: 'bg-green-500 hover:bg-green-600',
  },
  [Difficulty.Medium]: {
    ballSpeed: 6,
    batsmanSpeed: 5,
    ballSpawnRate: 1500,
    label: 'Medium',
    color: 'bg-yellow-500 hover:bg-yellow-600',
  },
  [Difficulty.Hard]: {
    ballSpeed: 8,
    batsmanSpeed: 4,
    ballSpawnRate: 1000,
    label: 'Hard',
    color: 'bg-red-500 hover:bg-red-600',
  },
};
