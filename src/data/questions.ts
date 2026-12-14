import type { CategoryId, DifficultyId, Question } from '../types/game.ts';
import { QUESTIONS_PART_1 } from './questionsPart1.ts';
import { QUESTIONS_PART_2 } from './questionsPart2.ts';
import { QUESTIONS_PART_3 } from './questionsPart3.ts';

export const ALL_QUESTIONS: Question[] = [
  ...QUESTIONS_PART_1,
  ...QUESTIONS_PART_2,
  ...QUESTIONS_PART_3,
];

/**
 * Seleciona uma pergunta aleatória para a categoria e nível desejados,
 * evitando repetir IDs já usados na partida até que o conjunto se esgote.
 */
export function drawQuestion(
  category: CategoryId,
  difficulty: DifficultyId,
  usedQuestionIds: Set<string>
): Question {
  const pool = ALL_QUESTIONS.filter(
    (q) => q.category === category && q.difficulty === difficulty
  );

  const unused = pool.filter((q) => !usedQuestionIds.has(q.id));
  const candidates = unused.length > 0 ? unused : pool;
  const randomIdx = Math.floor(Math.random() * candidates.length);
  return candidates[randomIdx];
}
