export type CategoryId =
  | 'antigo'
  | 'novo'
  | 'doutrinas'
  | 'complete'
  | 'numeros'
  | 'lugares'
  | 'desafio';

export type DifficultyId = 'criancas' | 'discipulos' | 'mestres';

export type GameMode = 'solo' | 'multi' | 'online';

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
  position: number;
  correctAnswers: number;
  totalAnswers: number;
  streak: number;
  bestStreak: number;
  turnsTaken: number;
  skipNextTurn: boolean;
}

export interface BoardSpace {
  index: number;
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

export interface OnlineRoomPlayer extends Player {
  clientId: string;
  connected: boolean;
}

export interface OnlineReactionEvent {
  key: number;
  type: 'correct' | 'wrong';
  label: string;
}

export interface OnlineSpecialModalState {
  kind: 'black' | 'white';
  spaceIndex: number;
  card: SurpriseCard | null;
}

export interface OnlineRoomState {
  code: string;
  hostClientId: string;
  difficulty: DifficultyId;
  gameState: 'LOBBY' | 'PLAYING' | 'GAME_OVER';
  players: OnlineRoomPlayer[];
  activePlayerIndex: number;
  turnPhase: TurnPhase;
  diceValue: number;
  diceLanded: boolean;
  rollId: number;
  previousPosition: number;
  targetPosition: number;
  pathTrail: number[];
  trailDirection: 'forward' | 'backward';
  activeQuestion: Question | null;
  selectedOption: number | null;
  specialModal: OnlineSpecialModalState | null;
  statusMessage: string;
  winnerId: string | null;
  reaction: OnlineReactionEvent | null;
}
