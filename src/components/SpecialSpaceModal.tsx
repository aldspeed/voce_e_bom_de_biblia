import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, PauseCircle, Sparkles } from 'lucide-react';
import { Player, SurpriseCard } from '../types/game';
import { TokenIcon } from './TokenIcon';

interface SpecialSpacePanelProps {
  kind: 'black' | 'white';
  player: Player;
  spaceIndex: number;
  surpriseCard: SurpriseCard | null;
  canInteract?: boolean;
  onConfirm: () => void;
}

export function SpecialSpaceModal({
  kind,
  player,
  spaceIndex,
  surpriseCard,
  canInteract = true,
  onConfirm,
}: SpecialSpacePanelProps) {
  const isBlack = kind === 'black';
  const isPositive = surpriseCard ? surpriseCard.delta > 0 : false;
  const interactive = canInteract && !player.isBot;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.94, y: 8 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-md max-h-[92vh] sm:max-h-[94%] overflow-y-auto bg-white border-2 border-[#1E293B] rounded-2xl shadow-2xl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="special-space-title"
    >
      <div
        className="h-2.5 w-full"
        style={{
          backgroundColor: isBlack
            ? '#1E293B'
            : isPositive
            ? '#10B981'
            : '#F59E0B',
        }}
      />

      <div className="p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-[#475569] pb-3 border-b border-[#E2E8F0]">
          <div className="flex items-center gap-2">
            <span
              className="w-3.5 h-3.5 rounded-full border border-[#334155]"
              style={{ backgroundColor: isBlack ? '#1E293B' : '#FFFFFF' }}
              aria-hidden="true"
            />
            <span className="font-semibold text-[#1E293B]">
              {isBlack ? 'Casa Preta · Pausa' : 'Casa Branca · Carta Surpresa'}
            </span>
            <span aria-hidden="true">·</span>
            <span>Casa {spaceIndex}</span>
          </div>

          <div className="flex items-center gap-1.5 font-medium text-[#1E293B] shrink-0">
            <span
              className="w-5 h-5 rounded-full inline-flex items-center justify-center border border-[#1E293B]"
              style={{ backgroundColor: player.colorHex }}
            >
              <TokenIcon shape={player.tokenShape} isBot={player.isBot} className="w-3.5 h-3.5" />
            </span>
            <span>{player.name}</span>
          </div>
        </div>

        {isBlack ? (
          <div className="mt-4 text-center space-y-2.5">
            <div className="w-12 h-12 rounded-full bg-[#1E293B] text-white mx-auto flex items-center justify-center">
              <PauseCircle className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 id="special-space-title" className="text-lg font-bold text-[#1E293B]">
              Ops! Descanso de 1 rodada
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed">
              {player.name} parou em uma casa preta e fica 1 rodada tomando fôlego antes da próxima jogada!
            </p>
          </div>
        ) : (
          surpriseCard && (
            <div className="mt-4 space-y-3">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isPositive
                      ? 'bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]'
                      : 'bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A]'
                  }`}
                >
                  <Sparkles className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-medium text-[#64748B]">
                    {isPositive ? 'Carta de Incentivo' : 'Carta Amiga'}
                  </p>
                  <h2 id="special-space-title" className="text-lg font-bold text-[#1E293B]">
                    {surpriseCard.title}
                  </h2>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FFFDF5] border border-[#E2DAC8]">
                <p className="text-sm text-[#1E293B] leading-relaxed">
                  {surpriseCard.message}
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
                {isPositive ? (
                  <>
                    <ArrowRight className="w-4 h-4 text-[#10B981]" aria-hidden="true" />
                    <span className="text-[#065F46]">
                      Avance {surpriseCard.delta} casinhas no tabuleiro
                    </span>
                  </>
                ) : (
                  <>
                    <ArrowLeft className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                    <span className="text-[#92400E]">
                      Volte {Math.abs(surpriseCard.delta)} casinhas no tabuleiro
                    </span>
                  </>
                )}
              </div>
            </div>
          )
        )}

        <div className="mt-4 pt-3 border-t border-[#E2E8F0]">
          {interactive ? (
            <button
              type="button"
              onClick={onConfirm}
              className="w-full px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
            >
              {isBlack ? 'Entendido' : 'Mover Personagem'}
            </button>
          ) : (
            <p className="text-xs font-medium text-[#64748B] text-center">
              Aguardando {player.name} confirmar...
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}
