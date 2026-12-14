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
    <div className="bg-white border-2 border-[#D9E2EC] rounded-2xl p-5 shadow-sm flex items-center justify-between gap-4">
      <div className="flex items-center gap-4 min-w-0">
        <div
          className={`w-16 h-16 shrink-0 flex items-center justify-center transition-transform duration-150 ${
            rolling ? 'scale-105' : 'scale-100'
          }`}
          aria-live="polite"
          aria-label={`Dado 3D mostrando ${value}`}
        >
          <Dice3DCube value={value} size={50} />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#64748B]">Vez atual</p>
          <p className="text-base font-display font-bold text-[#1E293B] truncate">{playerName}</p>
          <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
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
        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-45 disabled:cursor-not-allowed transition-colors shadow-sm whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
      >
        <Dices className="w-4 h-4" aria-hidden="true" />
        <span>Lançar Dado</span>
      </button>
    </div>
  );
}
