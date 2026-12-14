import type { SurpriseCard } from '../types/game.ts';

export const SURPRISE_CARDS: SurpriseCard[] = [
  // 8 Cartas de Incentivo (avançam casas)
  {
    id: 'sur-1',
    type: 'incentivo',
    title: 'Vida de Oração',
    message: 'Você tem mantido uma vida constante de oração. Parabéns! Avance 3 casinhas.',
    delta: 3,
  },
  {
    id: 'sur-2',
    type: 'incentivo',
    title: 'Amor pela Palavra',
    message: 'Continue lendo e meditando na Bíblia todos os dias. Parabéns! Avance 4 casinhas.',
    delta: 4,
  },
  {
    id: 'sur-3',
    type: 'incentivo',
    title: 'Consagração e Jejum',
    message: 'Parabéns, seu jejum e busca diante de Deus estão em ordem! Continue assim e avance 3 casinhas.',
    delta: 3,
  },
  {
    id: 'sur-4',
    type: 'incentivo',
    title: 'Coração Generoso',
    message: 'Sua disposição em ajudar os irmãos com alegria honra ao Senhor. Avance 2 casinhas.',
    delta: 2,
  },
  {
    id: 'sur-5',
    type: 'incentivo',
    title: 'Espírito Perdoador',
    message: 'Você escolheu perdoar e preservar a paz em Cristo. Excelente atitude! Avance 4 casinhas.',
    delta: 4,
  },
  {
    id: 'sur-6',
    type: 'incentivo',
    title: 'Comunhão Fiel',
    message: 'Sua presença fiel na comunhão da igreja tem edificado outras vidas. Avance 2 casinhas.',
    delta: 2,
  },
  {
    id: 'sur-7',
    type: 'incentivo',
    title: 'Testemunho Vivo',
    message: 'Você compartilhou a esperança do Evangelho com amor e sabedoria. Avance 3 casinhas.',
    delta: 3,
  },
  {
    id: 'sur-8',
    type: 'incentivo',
    title: 'Prioridade no Reino',
    message: 'Você buscou primeiro o Reino de Deus nas suas escolhas da semana. Parabéns! Avance 5 casinhas.',
    delta: 5,
  },

  // 8 Cartas de Sutil Repreensão (voltam casas)
  {
    id: 'sur-9',
    type: 'repreensao',
    title: 'Hora do Devocional',
    message: 'Você precisa melhorar seu tempo de devocional diário. Separe um momento tranquilo com Deus e volte 3 casinhas.',
    delta: -3,
  },
  {
    id: 'sur-10',
    type: 'repreensao',
    title: 'Vigilância na Oração',
    message: 'Dedique-se mais à oração e não deixe a correria esfriar sua fé. Volte 4 casinhas.',
    delta: -4,
  },
  {
    id: 'sur-11',
    type: 'repreensao',
    title: 'Descanso em Deus',
    message: 'A ansiedade tem ocupado o lugar da confiança em Cristo. Entregue suas cargas ao Senhor e volte 2 casinhas.',
    delta: -2,
  },
  {
    id: 'sur-12',
    type: 'repreensao',
    title: 'Domínio das Palavras',
    message: 'Cuidado com palavras impacientes e murmurações ao longo do caminho. Exercite a mansidão e volte 3 casinhas.',
    delta: -3,
  },
  {
    id: 'sur-13',
    type: 'repreensao',
    title: 'Leitura Esquecida',
    message: 'Sua Bíblia ficou fechada nos últimos dias por falta de disciplina. Retome a leitura hoje e volte 2 casinhas.',
    delta: -2,
  },
  {
    id: 'sur-14',
    type: 'repreensao',
    title: 'Firmeza na Comunhão',
    message: 'Você tem se afastado da comunhão com os irmãos ultimamente. Reorganize suas prioridades e volte 4 casinhas.',
    delta: -4,
  },
  {
    id: 'sur-15',
    type: 'repreensao',
    title: 'Raiz de Mágoa',
    message: 'Não guarde ressentimentos no coração; libere perdão como Cristo nos perdoou e volte 3 casinhas.',
    delta: -3,
  },
  {
    id: 'sur-16',
    type: 'repreensao',
    title: 'Renovo Espiritual',
    message: 'O cansaço da rotina pediu atenção à sua vida espiritual. Busque renovo em jejum e oração e volte 2 casinhas.',
    delta: -2,
  },
];

export function drawSurpriseCard(usedIds: Set<string>): SurpriseCard {
  const unused = SURPRISE_CARDS.filter((c) => !usedIds.has(c.id));
  const pool = unused.length > 0 ? unused : SURPRISE_CARDS;
  return pool[Math.floor(Math.random() * pool.length)];
}
