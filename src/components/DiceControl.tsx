import { Dices } from 'lucide-react';

interface DiceControlProps {
  value: number;
  rolling: boolean;
  canRoll: boolean;
  playerName: string;
  isBotTurn: boolean;
  onRoll: () => void;
}

const PIP_POSITIONS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 25],
    [72, 25],
    [28, 50],
    [72, 50],
    [28, 75],
    [72, 75],
  ],
};

export function DiceControl({
  value,
  rolling,
  canRoll,
  playerName,
  isBotTurn,
  onRoll,
}: DiceControlProps) {
  const pips = PIP_POSITIONS[value] ?? PIP_POSITIONS[1];

  return (
    <div className="bg-white border-2 border-[#D9E2EC] rounded-2xl p-5 shadow-sm flex items-center justify-between gap-4">
      <div className="flex items-center gap-4 min-w-0">
        <div
          className={`w-16 h-16 shrink-0 rounded-2xl bg-[#FFFDF5] border-2 border-[#1E293B] shadow-sm flex items-center justify-center transition-transform duration-150 ${
            rolling ? 'scale-105 rotate-6' : 'scale-100 rotate-0'
          }`}
          aria-live="polite"
          aria-label={`Dado mostrando ${value}`}
        >
          <svg viewBox="0 0 100 100" className="w-12 h-12">
            {pips.map(([cx, cy], idx) => (
              <circle key={idx} cx={cx} cy={cy} r={8.5} fill="#1E293B" />
            ))}
          </svg>
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#64748B]">Vez atual</p>
          <p className="text-base font-display font-bold text-[#1E293B] truncate">{playerName}</p>
          <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
            {rolling
              ? 'Rolando o dado...'
              : isBotTurn
              ? 'Computador preparando jogada'
              : `Último resultado: ${value}`}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onRoll}
        disabled={!canRoll || isBotTurn}
        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-45 disabled:cursor-not-allowed transition-colors shadow-sm whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
      >
        <Dices className="w-4 h-4" aria-hidden="true" />
        <span>Rolar Dado</span>
      </button>
    </div>
  );
}
