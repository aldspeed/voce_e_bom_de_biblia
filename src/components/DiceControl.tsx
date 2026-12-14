import { Dices } from 'lucide-react';
import { Dice3DCube } from './Dice3D';

interface DiceControlProps {
  value: number;
  rolling: boolean;
  canRoll: boolean;
  playerName: string;
  isBotTurn: boolean;
  isRemoteTurn?: boolean;
  onRoll: () => void;
}

export function DiceControl({
  value,
  rolling,
  canRoll,
  playerName,
  isBotTurn,
  isRemoteTurn = false,
  onRoll,
}: DiceControlProps) {
  return (
    <div className="bg-white border-2 border-[#D9E2EC] rounded-2xl p-3.5 sm:p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div
          className={`w-12 h-12 shrink-0 flex items-center justify-center transition-transform duration-150 ${
            rolling ? 'scale-105' : 'scale-100'
          }`}
          aria-live="polite"
          aria-label={`Dado 3D mostrando ${value}`}
        >
          <Dice3DCube value={value} size={40} />
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-[#64748B]">Vez atual</p>
          <p className="text-sm sm:text-base font-display font-bold text-[#1E293B] truncate">
            {playerName}
          </p>
          <p className="text-[11px] text-[#64748B] mt-0.5 tabular-nums truncate">
            {rolling
              ? 'Dado lançado no tabuleiro...'
              : isBotTurn
              ? 'Computador preparando jogada'
              : isRemoteTurn
              ? 'Aguardando jogada na rede'
              : `Último resultado: ${value}`}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onRoll}
        disabled={!canRoll || isBotTurn || isRemoteTurn}
        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-45 disabled:cursor-not-allowed transition-colors shadow-sm whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
      >
        <Dices className="w-4 h-4" aria-hidden="true" />
        <span>Lançar Dado</span>
      </button>
    </div>
  );
}
