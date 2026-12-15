import type { BoardSpace, CategoryId, CategoryMeta, DifficultyId, DifficultyMeta, TokenShape } from '../types/game.ts';

export const CATEGORIES: Record<CategoryId, CategoryMeta> = {
  antigo: {
    id: 'antigo',
    name: 'Personagens do Antigo Testamento',
    shortName: 'Antigo Testamento',
    description: 'Patriarcas, juízes, reis, profetas e mulheres de fé antes de Cristo.',
    colorHex: '#FACC15',
    colorSoftHex: '#FEF9C3',
    colorDarkHex: '#854D0E',
    textColorHex: '#17212B',
    beadLetter: 'AT',
  },
  novo: {
    id: 'novo',
    name: 'Personagens do Novo Testamento',
    shortName: 'Novo Testamento',
    description: 'Apóstolos, discípulos, evangelistas e personagens dos Evangelhos e Atos.',
    colorHex: '#2563EB',
    colorSoftHex: '#DBEAFE',
    colorDarkHex: '#1E40AF',
    textColorHex: '#FFFFFF',
    beadLetter: 'NT',
  },
  doutrinas: {
    id: 'doutrinas',
    name: 'Doutrinas',
    shortName: 'Doutrinas',
    description: 'Ensinamentos fundamentais sobre salvação, graça, fé, Espírito Santo e Escrituras.',
    colorHex: '#DB2777',
    colorSoftHex: '#FCE7F3',
    colorDarkHex: '#9D174D',
    textColorHex: '#FFFFFF',
    beadLetter: 'D',
  },
  complete: {
    id: 'complete',
    name: 'Complete',
    shortName: 'Complete',
    description: 'Complete versículos, promessas e declarações marcantes da Bíblia.',
    colorHex: '#059669',
    colorSoftHex: '#D1FAE5',
    colorDarkHex: '#065F46',
    textColorHex: '#FFFFFF',
    beadLetter: 'C',
  },
  numeros: {
    id: 'numeros',
    name: 'Números',
    shortName: 'Números',
    description: 'Referências bíblicas (parciais ou completas), quantidades, dias e medidas.',
    colorHex: '#DC2626',
    colorSoftHex: '#FEE2E2',
    colorDarkHex: '#991B1B',
    textColorHex: '#FFFFFF',
    beadLetter: 'N',
  },
  lugares: {
    id: 'lugares',
    name: 'Lugares',
    shortName: 'Lugares',
    description: 'Nomes de ruas, montes, cidades, rios, mares e regiões bíblicas.',
    colorHex: '#7C3AED',
    colorSoftHex: '#EDE9FE',
    colorDarkHex: '#5B21B6',
    textColorHex: '#FFFFFF',
    beadLetter: 'L',
  },
  desafio: {
    id: 'desafio',
    name: 'Desafio Extra',
    shortName: 'Desafio Extra',
    description: 'Casinhas em menor número com perguntas um pouco mais desafiadoras.',
    colorHex: '#A16207',
    colorSoftHex: '#FEF3C7',
    colorDarkHex: '#713F12',
    textColorHex: '#FFFFFF',
    beadLetter: 'EX',
  },
};

export const CATEGORY_LIST: CategoryMeta[] = [
  CATEGORIES.antigo,
  CATEGORIES.novo,
  CATEGORIES.doutrinas,
  CATEGORIES.complete,
  CATEGORIES.numeros,
  CATEGORIES.lugares,
  CATEGORIES.desafio,
];

export const STANDARD_CATEGORIES: CategoryId[] = [
  'antigo',
  'novo',
  'doutrinas',
  'complete',
  'numeros',
  'lugares',
];

export const DIFFICULTIES: Record<DifficultyId, DifficultyMeta> = {
  criancas: {
    id: 'criancas',
    name: 'Crianças',
    description: 'Histórias clássicas, personagens conhecidos e perguntas acessíveis.',
  },
  discipulos: {
    id: 'discipulos',
    name: 'Discípulos',
    description: 'Conhecimento intermediário, referências parciais e doutrinas centrais.',
  },
  mestres: {
    id: 'mestres',
    name: 'Mestres',
    description: 'Referências completas, detalhes históricos, ruas específicas e teologia aprofundada.',
  },
};

export const DIFFICULTY_LIST: DifficultyMeta[] = [
  DIFFICULTIES.criancas,
  DIFFICULTIES.discipulos,
  DIFFICULTIES.mestres,
];

export const PLAYER_PRESETS: Array<{
  defaultName: string;
  botDefaultName: string;
  colorHex: string;
  tokenShape: TokenShape;
}> = [
  { defaultName: 'Jogador 1', botDefaultName: 'IA Lucas', colorHex: '#1D4ED8', tokenShape: 'crown' },
  { defaultName: 'Jogador 2', botDefaultName: 'IA Timóteo', colorHex: '#B45309', tokenShape: 'anchor' },
  { defaultName: 'Jogador 3', botDefaultName: 'IA Priscila', colorHex: '#047857', tokenShape: 'dove' },
  { defaultName: 'Jogador 4', botDefaultName: 'IA Barnabé', colorHex: '#BE123C', tokenShape: 'star' },
  { defaultName: 'Jogador 5', botDefaultName: 'IA Rute', colorHex: '#7C3AED', tokenShape: 'scroll' },
  { defaultName: 'Jogador 6', botDefaultName: 'IA Estevão', colorHex: '#0F766E', tokenShape: 'compass' },
];

export const PAWN_COLOR_OPTIONS: Array<{ name: string; hex: string }> = [
  { name: 'Azul', hex: '#1D4ED8' },
  { name: 'Âmbar', hex: '#B45309' },
  { name: 'Verde', hex: '#047857' },
  { name: 'Vermelho', hex: '#BE123C' },
  { name: 'Roxo', hex: '#7C3AED' },
  { name: 'Turquesa', hex: '#0F766E' },
  { name: 'Rosa', hex: '#DB2777' },
  { name: 'Grafite', hex: '#334155' },
];

export const TOTAL_BEADS = 72;
export const FINISH_INDEX = 73;

// Posições exatas das 3 casas pretas (perde 1 rodada)
const BLACK_SPACES = new Set<number>([17, 39, 59]);

// Posições exatas das 8 casas brancas (carta surpresa)
const WHITE_SPACES = new Set<number>([6, 13, 23, 33, 45, 52, 63, 69]);

// Posições exatas das 4 casas da categoria Desafio Extra (menor quantidade)
const DESAFIO_SPACES = new Set<number>([10, 28, 49, 67]);

/**
 * Gera um tabuleiro de 72 casinhas coloridas ao longo da estrada (sem casas sobre as 3 pontes):
 * - 57 casinhas distribuídas entre as 6 categorias principais
 * - 4 casinhas da categoria Desafio Extra (perguntas um pouco mais difíceis)
 * - 3 casas pretas (perde 1 rodada)
 * - 8 casas brancas (carta surpresa)
 */
export function buildBoardSpaces(): BoardSpace[] {
  const spaces: BoardSpace[] = [{ index: 0, kind: 'start' }];

  const cycleOrders: CategoryId[][] = [
    ['antigo', 'novo', 'complete', 'lugares', 'numeros', 'doutrinas'],
    ['lugares', 'antigo', 'numeros', 'novo', 'doutrinas', 'complete'],
    ['complete', 'doutrinas', 'antigo', 'lugares', 'novo', 'numeros'],
    ['novo', 'numeros', 'lugares', 'complete', 'antigo', 'doutrinas'],
    ['doutrinas', 'complete', 'novo', 'antigo', 'numeros', 'lugares'],
    ['numeros', 'lugares', 'doutrinas', 'antigo', 'complete', 'novo'],
  ];

  let standardCounter = 0;

  for (let i = 1; i <= TOTAL_BEADS; i++) {
    if (BLACK_SPACES.has(i)) {
      spaces.push({ index: i, kind: 'black' });
    } else if (WHITE_SPACES.has(i)) {
      spaces.push({ index: i, kind: 'white' });
    } else if (DESAFIO_SPACES.has(i)) {
      spaces.push({ index: i, kind: 'bead', category: 'desafio' });
    } else {
      const block = Math.floor(standardCounter / 6);
      const posInBlock = standardCounter % 6;
      const order = cycleOrders[block % cycleOrders.length];
      spaces.push({
        index: i,
        kind: 'bead',
        category: order[posInBlock],
      });
      standardCounter++;
    }
  }

  spaces.push({ index: FINISH_INDEX, kind: 'finish' });
  return spaces;
}
