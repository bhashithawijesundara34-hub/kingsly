export enum GameState {
  Idle,
  Playing,
  GameOver,
}

export enum Difficulty {
  Easy,
  Medium,
  Hard,
}

export interface Position {
  x: number;
  y: number;
}

export interface Ball {
  id: number;
  pos: Position;
  velocity: Position;
}

export interface Fielder {
  id: number;
  pos: Position;
}
