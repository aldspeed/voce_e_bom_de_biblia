import { useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import { CATEGORIES, DIFFICULTIES } from '../data/categories';
import { Player, Question } from '../types/game';
import { TokenIcon } from './TokenIcon';

interface QuestionPanelProps {
  question: Question;
  player: Player;
  targetSpace: number;
  isFinalQuestion: boolean;
  selectedIndex: number | null;
  canInteract?: boolean;
  onSelectOption: (index: number) => void;
  onContinue: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D'];

export function QuestionModal({
  question,
  player,
  targetSpace,
  isFinalQuestion,
  selectedIndex,
  canInteract = true,
  onSelectOption,
  onContinue,
}: QuestionPanelProps) {
  const category = CATEGORIES[question.category];
  const difficulty = DIFFICULTIES[question.difficulty];
  const answered = selectedIndex !== null;
  const isCorrect = selectedIndex === question.correctIndex;
  const interactive = canInteract && !player.isBot;

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (!interactive) return;
      if (!answered) {
        if (e.key >= '1' && e.key <= '4') {
          onSelectOption(Number(e.key) - 1);
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onContinue();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [answered, interactive, onContinue, onSelectOption]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 8 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-4xl max-h-[96dvh] overflow-y-auto bg-white border-2 border-[#1E293B] rounded-2xl shadow-2xl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="question-prompt-title"
    >
      <div className="h-2 w-full" style={{ backgroundColor: category.colorHex }} />

      <div className="p-3.5 sm:p-5">
        {/* Unboxed Metadata Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] pb-2.5 border-b border-[#E2E8F0]">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/15"
              style={{ backgroundColor: category.colorHex }}
              aria-hidden="true"
            />
            <span className="font-semibold text-[#1E293B] truncate">{category.shortName}</span>
            <span aria-hidden="true">·</span>
            <span>{difficulty.name}</span>
            {question.subType && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {question.subType === 'referencia' ? 'Referência' : 'Número'}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5 font-medium text-[#1E293B] tabular-nums shrink-0">
            <span
              className="w-5 h-5 rounded-full inline-flex items-center justify-center border border-[#1E293B]"
              style={{ backgroundColor: player.colorHex }}
            >
              <TokenIcon shape={player.tokenShape} isBot={player.isBot} className="w-3.5 h-3.5" />
            </span>
            <span className="truncate max-w-[140px]">{player.name}</span>
            <span aria-hidden="true">·</span>
            <span>{isFinalQuestion ? 'Céu (Final)' : `Casa ${targetSpace}`}</span>
          </div>
        </div>

        {/* Prompt */}
        <h2
          id="question-prompt-title"
          className="mt-2.5 sm:mt-3 text-base sm:text-xl font-semibold text-[#1E293B] leading-snug"
        >
          {question.prompt}
        </h2>

        {/* Answer Options: 2x2 grid in landscape/tablet/desktop so all 4 alternatives fit below the question */}
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 landscape:grid-cols-2 gap-2 sm:gap-2.5">
          {question.options.map((option, idx) => {
            const isSelected = selectedIndex === idx;
            const isAnswer = question.correctIndex === idx;

            let buttonClasses =
              'bg-[#F8FAFC] hover:bg-[#EFF6FF] border-[#D9E2EC] text-[#1E293B]';
            if (answered) {
              if (isAnswer) {
                buttonClasses =
                  'bg-[#ECFDF5] border-[#10B981] text-[#065F46] font-semibold';
              } else if (isSelected && !isAnswer) {
                buttonClasses =
                  'bg-[#FEF2F2] border-[#EF4444] text-[#991B1B]';
              } else {
                buttonClasses =
                  'bg-[#F8FAFC] border-[#E2E8F0] text-[#64748B] opacity-70';
              }
            } else if (!interactive) {
              buttonClasses = 'bg-[#F8FAFC] border-[#E2E8F0] text-[#334155] cursor-default';
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={answered || !interactive}
                onClick={() => onSelectOption(idx)}
                className={`w-full min-h-[44px] text-left px-3 py-2 rounded-xl border-2 transition-colors flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${buttonClasses}`}
              >
                <span className="w-6 h-6 rounded-lg bg-white border border-[#CBD5E1] text-xs font-mono font-semibold flex items-center justify-center shrink-0 text-[#1E293B]">
                  {LETTERS[idx]}
                </span>
                <span className="text-xs sm:text-sm leading-snug flex-1">{option}</span>
                {answered && isAnswer && (
                  <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" aria-hidden="true" />
                )}
                {answered && isSelected && !isAnswer && (
                  <XCircle className="w-4 h-4 text-[#DC2626] shrink-0" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        {!answered && !interactive && (
          <p className="mt-2.5 text-xs font-medium text-[#64748B] text-center">
            Aguardando {player.name} responder...
          </p>
        )}

        {/* Feedback */}
        {answered && (
          <div className="mt-3 pt-2.5 border-t border-[#E2E8F0] flex flex-col sm:flex-row landscape:flex-row sm:items-center landscape:items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
                {isCorrect ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" aria-hidden="true" />
                    <span className="text-[#065F46]">
                      {isFinalQuestion
                        ? 'Mandou bem! Chegou ao Céu!'
                        : `Acertou! Permanece na casa ${targetSpace}.`}
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-[#EF4444] shrink-0" aria-hidden="true" />
                    <span className="text-[#991B1B]">
                      Quase lá! O pino voltará pelo caminho.
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs sm:text-sm text-[#475569] leading-snug">
                {question.explanation}
              </p>
            </div>

            {interactive ? (
              <button
                type="button"
                onClick={onContinue}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
              >
                <span>{isCorrect ? 'Confirmar e Fechar' : 'Voltar Pino'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : (
              <p className="text-xs font-medium text-[#64748B] whitespace-nowrap shrink-0">
                Aguardando {player.name} confirmar...
              </p>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
