import { useState } from 'react';
import { RotateCcw, Settings2, Trophy } from 'lucide-react';
import { DIFFICULTIES, TOTAL_BEADS } from '../data/categories';
import { Player } from '../types/game';
import { TokenIcon } from './TokenIcon';

const HEAVEN_EMBLEM_SRC = '/src/assets/images/cartoon_heaven_emblem_1797181259361.jpg';

interface VictoryScreenProps {
  winner: Player;
  players: Player[];
  onPlayAgainSameSetup: () => void;
  onBackToSetup: () => void;
  canManageRematch?: boolean;
  secondaryLabel?: string;
  waitingNote?: string;
}

export function VictoryScreen({
  winner,
  players,
  onPlayAgainSameSetup,
  onBackToSetup,
  canManageRematch = true,
  secondaryLabel = 'Alterar Jogadores ou Nível',
  waitingNote,
}: VictoryScreenProps) {
  const [emblemLoaded, setEmblemLoaded] = useState(true);

  const sorted = [...players].sort((a, b) => {
    if (b.position !== a.position) return b.position - a.position;
    return b.correctAnswers - a.correctAnswers;
  });

  const winnerAccuracy =
    winner.totalAnswers > 0
      ? Math.round((winner.correctAnswers / winner.totalAnswers) * 100)
      : 0;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <div className="bg-white border-2 border-[#D9E2EC] rounded-3xl p-6 sm:p-10 shadow-sm text-center">
        <div className="w-28 h-28 rounded-full mx-auto overflow-hidden border-4 border-[#FDE047] shadow-md bg-[#F59E0B] flex items-center justify-center">
          {emblemLoaded ? (
            <img
              src={HEAVEN_EMBLEM_SRC}
              alt="Ilustração cartoon do Céu, ponto final da corrida"
              referrerPolicy="no-referrer"
              onError={() => setEmblemLoaded(false)}
              className="w-full h-full object-cover"
            />
          ) : (
            <Trophy className="w-10 h-10 text-white" aria-hidden="true" />
          )}
        </div>

        <p className="mt-5 text-xs font-medium text-[#64748B]">
          Alcançou o Céu! · Nível {DIFFICULTIES[winner.difficulty].name}
        </p>
        <h1 className="mt-2 text-3xl sm:text-4xl font-bold text-[#1E293B]">
          {winner.name} venceu a corrida!
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#475569]">
          Completou as {TOTAL_BEADS} bolinhas até o Céu em{' '}
          <span className="font-semibold text-[#1E293B] tabular-nums">{winner.turnsTaken}</span>{' '}
          rodadas com{' '}
          <span className="font-semibold text-[#1E293B] tabular-nums">{winnerAccuracy}%</span> de
          aproveitamento.
        </p>

        {/* Standings Table */}
        <div className="mt-8 text-left border border-[#D9E2EC] rounded-2xl overflow-hidden">
          <div className="bg-[#F8FAFC] px-4 py-2.5 border-b border-[#D9E2EC] text-xs font-semibold text-[#475569] grid grid-cols-12 gap-2">
            <span className="col-span-5">Participante</span>
            <span className="col-span-3 text-right">Posição</span>
            <span className="col-span-2 text-right">Acertos</span>
            <span className="col-span-2 text-right">Sequência</span>
          </div>
          <div className="divide-y divide-[#E2E8F0]">
            {sorted.map((p, idx) => {
              const acc =
                p.totalAnswers > 0 ? Math.round((p.correctAnswers / p.totalAnswers) * 100) : 0;
              return (
                <div
                  key={p.id}
                  className="px-4 py-3 grid grid-cols-12 gap-2 items-center text-sm"
                >
                  <div className="col-span-5 flex items-center gap-2.5 min-w-0">
                    <span className="text-xs font-mono text-[#64748B] w-4 tabular-nums">
                      {idx + 1}.
                    </span>
                    <span
                      className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center border border-[#1E293B]"
                      style={{ backgroundColor: p.colorHex }}
                    >
                      <TokenIcon shape={p.tokenShape} isBot={p.isBot} className="w-4 h-4" />
                    </span>
                    <span className="font-semibold text-[#1E293B] truncate">{p.name}</span>
                  </div>
                  <div className="col-span-3 text-right font-mono text-xs text-[#475569] tabular-nums">
                    {p.position > TOTAL_BEADS ? 'Céu' : `Casa ${p.position}/${TOTAL_BEADS}`}
                  </div>
                  <div className="col-span-2 text-right font-mono text-xs text-[#1E293B] tabular-nums">
                    {p.correctAnswers}/{p.totalAnswers} ({acc}%)
                  </div>
                  <div className="col-span-2 text-right font-mono text-xs text-[#475569] tabular-nums">
                    {p.bestStreak}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Actions */}
        {waitingNote && !canManageRematch && (
          <p className="mt-6 text-xs font-medium text-[#64748B]">{waitingNote}</p>
        )}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          {canManageRematch && (
            <button
              type="button"
              onClick={onPlayAgainSameSetup}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Jogar Novamente</span>
            </button>
          )}
          <button
            type="button"
            onClick={onBackToSetup}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-[#1E293B] bg-[#F8FAFC] border border-[#CBD5E1] hover:bg-[#EFF6FF] transition-colors whitespace-nowrap shrink-0"
          >
            <Settings2 className="w-4 h-4" aria-hidden="true" />
            <span>{secondaryLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
