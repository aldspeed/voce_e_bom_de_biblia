export type CategoryId =
  | 'antigo'
  | 'novo'
  | 'doutrinas'
  | 'complete'
  | 'numeros'
  | 'lugares'
  | 'desafio';

export type DifficultyId = 'criancas' | 'discipulos' | 'mestres';

export type GameMode = 'solo' | 'multi';

export type GameState = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';

export type TurnPhase =
  | 'READY_TO_ROLL'
  | 'ROLLING'
  | 'MOVING'
  | 'ANSWERING'
  | 'FEEDBACK'
  | 'RETURNING'
  | 'SPECIAL_EVENT'
  | 'SURPRISE_MOVING'
  | 'SKIP_NOTICE';

export type TokenShape = 'crown' | 'anchor' | 'dove' | 'star' | 'compass' | 'scroll';

export interface CategoryMeta {
  id: CategoryId;
  name: string;
  shortName: string;
  description: string;
  colorHex: string;
  colorSoftHex: string;
  colorDarkHex: string;
  textColorHex: string;
  beadLetter: string;
}

export interface DifficultyMeta {
  id: DifficultyId;
  name: string;
  description: string;
}

export interface Question {
  id: string;
  category: CategoryId;
  difficulty: DifficultyId;
  subType?: 'referencia' | 'quantidade';
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface SurpriseCard {
  id: string;
  type: 'incentivo' | 'repreensao';
  title: string;
  message: string;
  delta: number; // positivo = avança casas, negativo = volta casas
}

export interface Player {
  id: string;
  name: string;
  isBot: boolean;
  difficulty: DifficultyId;
  colorHex: string;
  tokenShape: TokenShape;
  position: number; // 0 = Início, 1..52 = Bolinhas, 53 = Chegada
  correctAnswers: number;
  totalAnswers: number;
  streak: number;
  bestStreak: number;
  turnsTaken: number;
  skipNextTurn: boolean;
}

export interface BoardSpace {
  index: number; // 0 = start, 1..52 = beads/specials, 53 = finish
  kind: 'start' | 'bead' | 'black' | 'white' | 'finish';
  category?: CategoryId;
}

export interface MatchRecord {
  id: string;
  dateIso: string;
  mode: GameMode;
  winnerName: string;
  winnerDifficulty: DifficultyId;
  turns: number;
  accuracyPercent: number;
  playerCount: number;
}
