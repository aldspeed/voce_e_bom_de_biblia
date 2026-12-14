import { Play, Trophy, User, Users } from 'lucide-react';
import {
  DIFFICULTIES,
  DIFFICULTY_LIST,
  PLAYER_PRESETS,
} from '../data/categories';
import { DifficultyId, GameMode, MatchRecord } from '../types/game';
import { TokenIcon } from './TokenIcon';

export interface PlayerDraft {
  name: string;
  difficulty: DifficultyId;
  isBot: boolean;
}

interface SetupPanelProps {
  mode: GameMode;
  onModeChange: (mode: GameMode) => void;
  playerCount: number;
  onPlayerCountChange: (count: number) => void;
  globalDifficulty: DifficultyId;
  onGlobalDifficultyChange: (diff: DifficultyId) => void;
  individualDifficulty: boolean;
  onToggleIndividualDifficulty: (enabled: boolean) => void;
  playerDrafts: PlayerDraft[];
  onUpdatePlayerDraft: (index: number, patch: Partial<PlayerDraft>) => void;
  history: MatchRecord[];
  onStartGame: () => void;
}

export function SetupPanel({
  mode,
  onModeChange,
  playerCount,
  onPlayerCountChange,
  globalDifficulty,
  onGlobalDifficultyChange,
  individualDifficulty,
  onToggleIndividualDifficulty,
  playerDrafts,
  onUpdatePlayerDraft,
  history,
  onStartGame,
}: SetupPanelProps) {
  const visibleCount = mode === 'multi' ? playerCount : 1;

  return (
    <div className="space-y-4">
      <div className="bg-white border-2 border-[#D9E2EC] rounded-2xl p-5 shadow-sm space-y-5">
        <div>
          <h2 className="text-xl font-bold text-[#1E293B]">Configurar Partida</h2>
          <p className="text-xs text-[#64748B] mt-1">
            Escolha os nomes, níveis e adversários (Pessoa ou IA) para começar a diversão.
          </p>
        </div>

        {/* Mode Selector */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#334155]">
            Modo de jogo
          </label>
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#EFF4FA] rounded-xl">
            <button
              type="button"
              onClick={() => onModeChange('solo')}
              className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mode === 'solo'
                  ? 'bg-white text-[#1E293B] shadow-sm'
                  : 'text-[#475569] hover:text-[#1E293B]'
              }`}
            >
              <User className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sozinho</span>
            </button>
            <button
              type="button"
              onClick={() => onModeChange('multi')}
              className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mode === 'multi'
                  ? 'bg-white text-[#1E293B] shadow-sm'
                  : 'text-[#475569] hover:text-[#1E293B]'
              }`}
            >
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Corrida (2 a 6)</span>
            </button>
          </div>
        </div>

        {/* Player Count for Multi */}
        {mode === 'multi' && (
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#334155]">
              Quantidade de jogadores (2 a 6)
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {[2, 3, 4, 5, 6].map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => onPlayerCountChange(count)}
                  aria-label={`${count} jogadores`}
                  className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-colors tabular-nums whitespace-nowrap shrink-0 ${
                    playerCount === count
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : 'bg-[#F8FAFC] text-[#334155] border-[#D9E2EC] hover:border-[#94A3B8]'
                  }`}
                >
                  {count} Jog.
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Global Difficulty Selector */}
        {(!individualDifficulty || mode === 'solo') && (
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#334155]">
              Nível de dificuldade (perguntas e IA)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {DIFFICULTY_LIST.map((diff) => (
                <button
                  key={diff.id}
                  type="button"
                  onClick={() => onGlobalDifficultyChange(diff.id)}
                  className={`py-2 px-2.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                    globalDifficulty === diff.id
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : 'bg-[#F8FAFC] text-[#334155] border-[#D9E2EC] hover:border-[#94A3B8]'
                  }`}
                >
                  {diff.name}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-[#64748B] leading-relaxed">
              {DIFFICULTIES[globalDifficulty].description}
            </p>
          </div>
        )}

        {/* Individual Difficulty Toggle */}
        {mode === 'multi' && (
          <label className="flex items-center justify-between gap-3 py-2 border-y border-[#E2E8F0] cursor-pointer">
            <div>
              <span className="text-xs font-semibold text-[#1E293B] block">
                Nível individual por jogador
              </span>
              <span className="text-[11px] text-[#64748B]">
                Misture Crianças, Discípulos e Mestres
              </span>
            </div>
            <input
              type="checkbox"
              checked={individualDifficulty}
              onChange={(e) => onToggleIndividualDifficulty(e.target.checked)}
              className="w-4 h-4 accent-[#2563EB] rounded"
            />
          </label>
        )}

        {/* Player Slots */}
        <div className="space-y-2.5">
          <label className="block text-xs font-semibold text-[#334155]">
            {mode === 'solo' ? 'Seu nome e personagem' : 'Nomes e tipo de participante'}
          </label>
          {Array.from({ length: visibleCount }).map((_, idx) => {
            const preset = PLAYER_PRESETS[idx];
            const draft = playerDrafts[idx];
            const canToggleBot = mode === 'multi' && idx > 0;

            return (
              <div
                key={idx}
                className="p-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center border-2 border-[#1E293B] shadow-xs"
                    style={{ backgroundColor: preset.colorHex }}
                  >
                    <TokenIcon
                      shape={preset.tokenShape}
                      isBot={draft.isBot && canToggleBot}
                      className="w-5 h-5"
                    />
                  </span>

                  <input
                    type="text"
                    maxLength={20}
                    value={draft.name}
                    onChange={(e) => onUpdatePlayerDraft(idx, { name: e.target.value })}
                    placeholder={draft.isBot ? preset.botDefaultName : preset.defaultName}
                    aria-label={`Nome do participante ${idx + 1}`}
                    className="flex-1 min-w-0 px-2.5 py-1.5 text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#1E293B] focus:outline-none focus:border-[#2563EB]"
                  />

                  {canToggleBot && (
                    <div className="flex items-center p-0.5 bg-[#E2E8F0] rounded-lg shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const wasBotDefault = draft.name === preset.botDefaultName;
                          onUpdatePlayerDraft(idx, {
                            isBot: false,
                            name: wasBotDefault ? preset.defaultName : draft.name,
                          });
                        }}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                          !draft.isBot
                            ? 'bg-white text-[#1E293B] shadow-xs'
                            : 'text-[#475569] hover:text-[#1E293B]'
                        }`}
                      >
                        Pessoa
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const wasHumanDefault = draft.name === preset.defaultName;
                          onUpdatePlayerDraft(idx, {
                            isBot: true,
                            name: wasHumanDefault ? preset.botDefaultName : draft.name,
                          });
                        }}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                          draft.isBot
                            ? 'bg-[#2563EB] text-white shadow-xs'
                            : 'text-[#475569] hover:text-[#1E293B]'
                        }`}
                      >
                        IA
                      </button>
                    </div>
                  )}
                </div>

                {individualDifficulty && mode === 'multi' && (
                  <div className="flex items-center justify-between gap-2 pl-10">
                    <span className="text-[11px] text-[#64748B]">
                      {draft.isBot ? 'Nível da IA:' : 'Nível:'}
                    </span>
                    <select
                      value={draft.difficulty}
                      onChange={(e) =>
                        onUpdatePlayerDraft(idx, {
                          difficulty: e.target.value as DifficultyId,
                        })
                      }
                      aria-label={`Nível do participante ${idx + 1}`}
                      className="px-2 py-1 text-xs font-medium bg-white border border-[#CBD5E1] rounded-lg text-[#1E293B]"
                    >
                      {DIFFICULTY_LIST.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onStartGame}
          className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors shadow-sm whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
        >
          <Play className="w-4 h-4 fill-current" aria-hidden="true" />
          <span>Iniciar Corrida</span>
        </button>
      </div>

      {/* Recent Local History */}
      {history.length > 0 && (
        <div className="bg-white border-2 border-[#D9E2EC] rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
            <h3 className="text-sm font-semibold text-[#1E293B]">Últimos Vencedores</h3>
            <Trophy className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
          </div>
          <div className="mt-2 divide-y divide-[#EFECE4]">
            {history.slice(0, 3).map((rec) => (
              <div
                key={rec.id}
                className="py-2 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-semibold text-[#17212B] truncate block">
                    {rec.winnerName}
                  </span>
                  <span className="text-[#64748B]">
                    {DIFFICULTIES[rec.winnerDifficulty].name} ·{' '}
                    {rec.mode === 'solo' ? 'Solo' : `${rec.playerCount} jogadores`}
                  </span>
                </div>
                <div className="font-mono text-[#475569] tabular-nums shrink-0">
                  {rec.accuracyPercent}% acertos
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
