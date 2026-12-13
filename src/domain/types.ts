export type GameState = 'LOBBY' | 'PLAYING' | 'ROUND_OVER' | 'GAME_OVER';
export type GameMode = 'CLASSIC' | 'MATH' | 'COLOR';
export type SettingsMode = 'CLASSIC' | 'MATH' | 'COLOR' | 'MIX';
export type BotDifficulty = 'EASY' | 'MEDIUM' | 'HARD';

export type PowerUpType =
  | 'BLUR'
  | 'FREEZE'
  | 'SHUFFLE'
  | 'HINT'
  | 'SHIELD'
  | 'MIRROR'
  | 'EARTHQUAKE'
  | 'GHOST'
  | 'FAKE_TARGET';

export const SELF_POWERUPS: ReadonlySet<PowerUpType> = new Set<PowerUpType>([
  'SHUFFLE',
  'HINT',
  'SHIELD',
]);

export interface ActiveEffect {
  effect: PowerUpType;
  expiresAt: number;
}

export interface Player {
  id: string;
  username: string;
  color: string;
  score: number;
  streak: number;
  ready: boolean;
  roundSuccess: boolean;
  connected?: boolean;
  activeEffects: ActiveEffect[];
  inventory: PowerUpType[];
  mistakes?: number;
  eliminated?: boolean;
  isBot?: boolean;
  botDifficulty?: BotDifficulty;
}

export interface Match {
  pin: string;
  players: Record<string, Player>;
  state: GameState;
  gridCols: number;
  gridRows: number;
  targetNumber: number | null;
  targetCoord: string | null;
  targetColor: string | null;
  equation: string | null;
  mentalTip?: string | null;
  round: number;
  totalRounds: number;
  timer: number;
  maxTimer: number;
  mode: GameMode;
  settingsMode?: SettingsMode;
  paused?: boolean;
  pauseReason?: string | null;
  blinkingMode?: boolean;
  eliminationMode?: boolean;
  practiceMode?: boolean;
}

export interface TimerTickEvent {
  pin: string;
  timer: number;
  state: GameState;
  paused: boolean;
}

export interface HintRevealedEvent {
  hint: string;
}

export interface PlayerSessionEvent {
  pin: string;
  username: string;
  playerToken: string;
}

export interface CorrectAnswerEvent {
  playerId: string;
  username: string;
  points: number;
  coord: string;
  firstBlood?: boolean;
  streak?: number;
}

export interface WrongAnswerEvent {
  playerId: string;
  username: string;
  penalty: number;
  overheated?: boolean;
}

export interface PowerUpEffectEvent {
  type: PowerUpType;
  targetId: string;
  senderName: string;
}
