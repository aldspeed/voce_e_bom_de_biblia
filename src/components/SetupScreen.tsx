import { useState } from 'react';
import {
  Check,
  Copy,
  LogOut,
  Play,
  Trash2,
  Trophy,
  User,
  Users,
  Wifi,
} from 'lucide-react';
import {
  DIFFICULTIES,
  DIFFICULTY_LIST,
  PAWN_COLOR_OPTIONS,
  PLAYER_PRESETS,
} from '../data/categories';
import { ConnectionStatus } from '../hooks/useOnlineRoom';
import { DifficultyId, GameMode, MatchRecord, OnlineRoomState } from '../types/game';
import { TokenIcon } from './TokenIcon';

export interface PlayerDraft {
  name: string;
  difficulty: DifficultyId;
  colorHex: string;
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
  // Multiplayer em Rede
  onlineName: string;
  onOnlineNameChange: (name: string) => void;
  onlineColor: string;
  onOnlineColorChange: (colorHex: string) => void;
  joinCode: string;
  onJoinCodeChange: (code: string) => void;
  onlineRoom: OnlineRoomState | null;
  onlineClientId: string;
  onlineStatus: ConnectionStatus;
  onlineError: string | null;
  onCreateOnlineRoom: () => void;
  onJoinOnlineRoom: () => void;
  onLeaveOnlineRoom: () => void;
  onOnlineSetDifficulty: (diff: DifficultyId) => void;
  onOnlineSetColor: (colorHex: string) => void;
  onOnlineRemovePlayer: (playerId: string) => void;
  onOnlineStartMatch: () => void;
}

function PawnColorPicker({
  selectedHex,
  onSelect,
  playerLabel,
}: {
  selectedHex: string;
  onSelect: (hex: string) => void;
  playerLabel: string;
}) {
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {PAWN_COLOR_OPTIONS.map((color) => {
        const isActive = selectedHex.toUpperCase() === color.hex.toUpperCase();
        return (
          <button
            key={color.hex}
            type="button"
            onClick={() => onSelect(color.hex)}
            title={color.name}
            aria-label={`Cor ${color.name} para ${playerLabel}`}
            aria-pressed={isActive}
            className={`w-5 h-5 rounded-full border transition-transform shrink-0 flex items-center justify-center ${
              isActive
                ? 'border-[#0F172A] ring-2 ring-[#2563EB] ring-offset-1 scale-110'
                : 'border-black/25 hover:scale-105'
            }`}
            style={{ backgroundColor: color.hex }}
          >
            {isActive && <Check className="w-3 h-3 text-white drop-shadow-xs" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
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
  onlineName,
  onOnlineNameChange,
  onlineColor,
  onOnlineColorChange,
  joinCode,
  onJoinCodeChange,
  onlineRoom,
  onlineClientId,
  onlineStatus,
  onlineError,
  onCreateOnlineRoom,
  onJoinOnlineRoom,
  onLeaveOnlineRoom,
  onOnlineSetDifficulty,
  onOnlineSetColor,
  onOnlineRemovePlayer,
  onOnlineStartMatch,
}: SetupPanelProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const visibleCount = mode === 'multi' ? playerCount : 1;
  const isHost = Boolean(onlineRoom && onlineRoom.hostClientId === onlineClientId);

  const copyRoomCode = async () => {
    if (!onlineRoom) return;
    try {
      await navigator.clipboard.writeText(onlineRoom.code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const copyInviteLink = async () => {
    if (!onlineRoom) return;
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('sala', onlineRoom.code);
      await navigator.clipboard.writeText(url.toString());
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border-2 border-[#D9E2EC] rounded-2xl p-5 shadow-sm space-y-5">
        <div>
          <h2 className="text-xl font-bold text-[#1E293B]">Configurar Partida</h2>
          <p className="text-xs text-[#64748B] mt-1">
            Jogue sozinho, no mesmo aparelho ou conecte amigos pela rede (até 6 jogadores).
          </p>
        </div>

        {/* Mode Selector: 3 opções na tela inicial */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#334155]">
            Modo de jogo
          </label>
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#EFF4FA] rounded-xl">
            <button
              type="button"
              onClick={() => onModeChange('solo')}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mode === 'solo'
                  ? 'bg-white text-[#1E293B] shadow-sm'
                  : 'text-[#475569] hover:text-[#1E293B]'
              }`}
            >
              <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Sozinho</span>
            </button>
            <button
              type="button"
              onClick={() => onModeChange('multi')}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mode === 'multi'
                  ? 'bg-white text-[#1E293B] shadow-sm'
                  : 'text-[#475569] hover:text-[#1E293B]'
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>No Aparelho</span>
            </button>
            <button
              type="button"
              onClick={() => onModeChange('online')}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mode === 'online'
                  ? 'bg-[#2563EB] text-white shadow-sm'
                  : 'text-[#475569] hover:text-[#1E293B]'
              }`}
            >
              <Wifi className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Em Rede</span>
            </button>
          </div>
        </div>

        {/* MODO EM REDE (MULTIPLAYER ONLINE) */}
        {mode === 'online' ? (
          <div className="space-y-4">
            {onlineError && (
              <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#991B1B]">
                {onlineError}
              </div>
            )}

            {!onlineRoom ? (
              <>
                <div className="space-y-2">
                  <label htmlFor="online-player-name" className="block text-xs font-semibold text-[#334155]">
                    Seu nome e cor do pino
                  </label>
                  <div className="flex items-center gap-2">
                    <span
                      className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center border-2 border-[#1E293B]"
                      style={{ backgroundColor: onlineColor }}
                    >
                      <TokenIcon shape="crown" className="w-5 h-5" />
                    </span>
                    <input
                      id="online-player-name"
                      type="text"
                      maxLength={20}
                      value={onlineName}
                      onChange={(e) => onOnlineNameChange(e.target.value)}
                      placeholder="Seu nome"
                      className="flex-1 min-w-0 px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-xl text-[#1E293B] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div className="pl-10">
                    <PawnColorPicker
                      selectedHex={onlineColor}
                      onSelect={onOnlineColorChange}
                      playerLabel="seu pino"
                    />
                  </div>
                </div>

                {/* Criar nova sala em rede */}
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-[#1E293B]">Criar nova sala em rede</p>
                    <p className="text-[11px] text-[#64748B] mt-0.5">
                      Gere um código para até 6 pessoas entrarem de outros celulares ou computadores.
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {DIFFICULTY_LIST.map((diff) => (
                      <button
                        key={diff.id}
                        type="button"
                        onClick={() => onGlobalDifficultyChange(diff.id)}
                        className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                          globalDifficulty === diff.id
                            ? 'bg-[#2563EB] text-white border-[#2563EB]'
                            : 'bg-white text-[#334155] border-[#D9E2EC] hover:border-[#94A3B8]'
                        }`}
                      >
                        {diff.name}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={onCreateOnlineRoom}
                    disabled={onlineStatus === 'connecting'}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Wifi className="w-4 h-4" aria-hidden="true" />
                    <span>{onlineStatus === 'connecting' ? 'Conectando...' : 'Criar Sala em Rede'}</span>
                  </button>
                </div>

                {/* Entrar em sala existente */}
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2.5">
                  <label htmlFor="online-room-code" className="block text-xs font-semibold text-[#1E293B]">
                    Ou entrar com código da sala
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="online-room-code"
                      type="text"
                      maxLength={6}
                      value={joinCode}
                      onChange={(e) => onJoinCodeChange(e.target.value.toUpperCase())}
                      placeholder="EX: JB74K"
                      className="flex-1 min-w-0 px-3 py-2 text-sm font-mono uppercase tracking-wider bg-white border border-[#CBD5E1] rounded-xl text-[#1E293B] focus:outline-none focus:border-[#2563EB]"
                    />
                    <button
                      type="button"
                      onClick={onJoinOnlineRoom}
                      disabled={onlineStatus === 'connecting' || joinCode.trim().length < 4}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#1E293B] hover:bg-[#0F172A] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0"
                    >
                      Entrar na Sala
                    </button>
                  </div>
                </div>
              </>
            ) : (
              /* Lobby da Sala Conectada */
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-medium text-[#1D4ED8]">Código da Sala</p>
                      <p className="text-2xl font-mono font-bold tracking-widest text-[#1E293B]">
                        {onlineRoom.code}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={copyRoomCode}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white border border-[#CBD5E1] text-[#1E293B] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
                      >
                        {copiedCode ? (
                          <Check className="w-3.5 h-3.5 text-[#059669]" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{copiedCode ? 'Copiado' : 'Código'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={copyInviteLink}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#2563EB] text-white hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
                      >
                        {copiedLink ? (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{copiedLink ? 'Link copiado' : 'Convite'}</span>
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] text-[#475569]">
                    Compartilhe o código ou o link com outros jogadores pelo App ({onlineRoom.players.length}/6 conectados).
                  </p>
                </div>

                {/* Dificuldade da sala (anfitrião) */}
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#334155]">
                    Nível da sala: {DIFFICULTIES[onlineRoom.difficulty].name}
                  </p>
                  {isHost && (
                    <div className="grid grid-cols-3 gap-1.5">
                      {DIFFICULTY_LIST.map((diff) => (
                        <button
                          key={diff.id}
                          type="button"
                          onClick={() => onOnlineSetDifficulty(diff.id)}
                          className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                            onlineRoom.difficulty === diff.id
                              ? 'bg-[#2563EB] text-white border-[#2563EB]'
                              : 'bg-[#F8FAFC] text-[#334155] border-[#D9E2EC]'
                          }`}
                        >
                          {diff.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Lista de participantes conectados */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#334155]">
                      Participantes ({onlineRoom.players.length}/6)
                    </span>
                  </div>

                  <div className="space-y-2">
                    {onlineRoom.players.map((p) => {
                      const isSelf = p.clientId === onlineClientId;
                      const isPlayerHost = p.clientId === onlineRoom.hostClientId;
                      return (
                        <div
                          key={p.id}
                          className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center border-2 border-[#1E293B]"
                                style={{ backgroundColor: p.colorHex }}
                              >
                                <TokenIcon shape={p.tokenShape} className="w-5 h-5" />
                              </span>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-[#1E293B] truncate">
                                  {p.name}
                                </p>
                                <p className="text-[11px] text-[#64748B]">
                                  {p.connected ? 'Conectado' : 'Reconectando...'}
                                  {isSelf ? ' · Você' : ''}
                                  {isPlayerHost ? ' · Anfitrião' : ''}
                                </p>
                              </div>
                            </div>

                            {isHost && !isPlayerHost && (
                              <button
                                type="button"
                                onClick={() => onOnlineRemovePlayer(p.id)}
                                aria-label={`Remover ${p.name}`}
                                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEE2E2] transition-colors shrink-0"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            )}
                          </div>

                          {isSelf && (
                            <div className="pl-10 flex items-center justify-between gap-2 flex-wrap">
                              <span className="text-[11px] text-[#64748B]">Cor do pino:</span>
                              <PawnColorPicker
                                selectedHex={p.colorHex}
                                onSelect={(hex) => {
                                  onOnlineColorChange(hex);
                                  onOnlineSetColor(hex);
                                }}
                                playerLabel={p.name}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  {isHost ? (
                    <button
                      type="button"
                      onClick={onOnlineStartMatch}
                      disabled={onlineRoom.players.length < 2}
                      className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-45 disabled:cursor-not-allowed transition-colors shadow-sm whitespace-nowrap shrink-0"
                    >
                      <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>
                        {onlineRoom.players.length < 2
                          ? 'Aguardando 2º jogador'
                          : 'Iniciar Corrida em Rede'}
                      </span>
                    </button>
                  ) : (
                    <p className="text-center text-xs font-medium text-[#475569] py-2 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0]">
                      Aguardando o anfitrião iniciar a corrida...
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={onLeaveOnlineRoom}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl text-xs font-semibold text-[#475569] hover:text-[#1E293B] hover:bg-[#F1F5F9] transition-colors whitespace-nowrap shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sair da Sala</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* MODOS LOCAIS (SOZINHO / NO MESMO APARELHO) */
          <>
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
                  Nível de dificuldade das perguntas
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
                {mode === 'solo' ? 'Seu nome e cor do pino' : 'Nomes e cores dos pinos'}
              </label>
              {Array.from({ length: visibleCount }).map((_, idx) => {
                const preset = PLAYER_PRESETS[idx];
                const draft = playerDrafts[idx];

                return (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center border-2 border-[#1E293B] shadow-xs"
                        style={{ backgroundColor: draft.colorHex }}
                      >
                        <TokenIcon shape={preset.tokenShape} className="w-5 h-5" />
                      </span>

                      <input
                        type="text"
                        maxLength={20}
                        value={draft.name}
                        onChange={(e) => onUpdatePlayerDraft(idx, { name: e.target.value })}
                        placeholder={preset.defaultName}
                        aria-label={`Nome do participante ${idx + 1}`}
                        className="flex-1 min-w-0 px-2.5 py-1.5 text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#1E293B] focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>

                    <div className="pl-10 flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[11px] text-[#64748B]">Cor do pino:</span>
                      <PawnColorPicker
                        selectedHex={draft.colorHex}
                        onSelect={(hex) => onUpdatePlayerDraft(idx, { colorHex: hex })}
                        playerLabel={draft.name.trim() || preset.defaultName}
                      />
                    </div>

                    {individualDifficulty && mode === 'multi' && (
                      <div className="flex items-center justify-between gap-2 pl-10">
                        <span className="text-[11px] text-[#64748B]">Nível:</span>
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
          </>
        )}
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
                    {rec.mode === 'solo'
                      ? 'Solo'
                      : rec.mode === 'online'
                      ? `Em Rede (${rec.playerCount})`
                      : `${rec.playerCount} jogadores`}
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
