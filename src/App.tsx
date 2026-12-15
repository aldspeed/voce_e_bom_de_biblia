import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  BookOpen,
  Pause,
  RotateCcw,
  RotateCw,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  CATEGORY_LIST,
  DIFFICULTIES,
  FINISH_INDEX,
  PLAYER_PRESETS,
  STANDARD_CATEGORIES,
  TOTAL_BEADS,
  buildBoardSpaces,
} from './data/categories';
import { drawQuestion } from './data/questions';
import { drawSurpriseCard } from './data/surpriseCards';
import { QuestionModal } from './components/QuestionModal';
import { RaceBoard } from './components/RaceBoard';
import { ReactionOverlay } from './components/ReactionOverlay';
import { RulesModal } from './components/RulesModal';
import { PlayerDraft, SetupPanel } from './components/SetupScreen';
import { SpecialSpaceModal } from './components/SpecialSpaceModal';
import { TokenIcon } from './components/TokenIcon';
import { VictoryScreen } from './components/VictoryScreen';
import { useOnlineRoom } from './hooks/useOnlineRoom';
import {
  DifficultyId,
  GameMode,
  GameState,
  MatchRecord,
  OnlineRoomPlayer,
  Player,
  Question,
  SurpriseCard,
  TurnPhase,
} from './types/game';
import { enterLandscapeFullscreen, isNativeFullscreen } from './utils/fullscreen';
import { soundFX } from './utils/sound';
import { loadMatchHistory, saveMatchRecord } from './utils/storage';

const INITIAL_DRAFTS: PlayerDraft[] = PLAYER_PRESETS.map((p) => ({
  name: p.defaultName,
  difficulty: 'discipulos',
  colorHex: p.colorHex,
}));

function getInitialSalaCode(): string {
  try {
    const code = new URLSearchParams(window.location.search).get('sala');
    return code ? code.trim().toUpperCase().slice(0, 6) : '';
  } catch {
    return '';
  }
}

interface SpecialModalState {
  kind: 'black' | 'white';
  spaceIndex: number;
  card: SurpriseCard | null;
}

interface ReactionState {
  key: number;
  type: 'correct' | 'wrong';
  label: string;
}

export default function App() {
  const boardSpaces = useMemo(() => buildBoardSpaces(), []);

  const [initialSala] = useState<string>(() => getInitialSalaCode());
  const online = useOnlineRoom();

  // Setup configuration
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [mode, setMode] = useState<GameMode>(() => (initialSala ? 'online' : 'multi'));
  const [playerCount, setPlayerCount] = useState<number>(2);
  const [globalDifficulty, setGlobalDifficulty] = useState<DifficultyId>('discipulos');
  const [individualDifficulty, setIndividualDifficulty] = useState<boolean>(false);
  const [playerDrafts, setPlayerDrafts] = useState<PlayerDraft[]>(INITIAL_DRAFTS);
  const [onlineName, setOnlineName] = useState<string>('Jogador 1');
  const [onlineColor, setOnlineColor] = useState<string>(PLAYER_PRESETS[0].colorHex);
  const [joinCode, setJoinCode] = useState<string>(initialSala);

  // UI controls & visual feedback
  const [showRules, setShowRules] = useState<boolean>(false);
  const [showMatchHud, setShowMatchHud] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [history, setHistory] = useState<MatchRecord[]>(() => loadMatchHistory());
  const [reaction, setReaction] = useState<ReactionState | null>(null);
  const [isShaking, setIsShaking] = useState<boolean>(false);
  const [isPortraitBlocked, setIsPortraitBlocked] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false
  );

  // Active match state
  const [players, setPlayers] = useState<Player[]>([]);
  const [activePlayerIndex, setActivePlayerIndex] = useState<number>(0);
  const [turnPhase, setTurnPhase] = useState<TurnPhase>('READY_TO_ROLL');
  const [diceValue, setDiceValue] = useState<number>(1);
  const [diceLanded, setDiceLanded] = useState<boolean>(false);
  const [rollId, setRollId] = useState<number>(0);
  const [previousPosition, setPreviousPosition] = useState<number>(0);
  const [targetPosition, setTargetPosition] = useState<number>(0);
  const [pathTrail, setPathTrail] = useState<number[]>([]);
  const [trailDirection, setTrailDirection] = useState<'forward' | 'backward'>('forward');
  const [activeQuestion, setActiveQuestion] = useState<Question | null>(null);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [specialModal, setSpecialModal] = useState<SpecialModalState | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Role o dado para iniciar a corrida.'
  );
  const [winner, setWinner] = useState<Player | null>(null);

  const usedQuestionIdsRef = useRef<Set<string>>(new Set());
  const usedSurpriseIdsRef = useRef<Set<string>>(new Set());
  const timersRef = useRef<number[]>([]);
  const prevOnlineRollIdRef = useRef<number>(0);
  const prevOnlinePosRef = useRef<number | null>(null);
  const prevOnlineReactionKeyRef = useRef<number | null>(null);
  const recordedOnlineWinnerRef = useRef<string | null>(null);

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    return () => clearScheduledTimers();
  }, [clearScheduledTimers]);

  useEffect(() => {
    void enterLandscapeFullscreen();

    const syncOrientation = () => {
      setIsPortraitBlocked(window.innerHeight > window.innerWidth);
    };
    syncOrientation();

    const ensureFullscreenOnGesture = () => {
      if (!isNativeFullscreen()) {
        void enterLandscapeFullscreen();
      }
    };

    window.addEventListener('resize', syncOrientation);
    window.addEventListener('orientationchange', syncOrientation);
    window.addEventListener('click', ensureFullscreenOnGesture, { once: true, capture: true });
    window.addEventListener('keydown', ensureFullscreenOnGesture, { once: true, capture: true });
    return () => {
      window.removeEventListener('resize', syncOrientation);
      window.removeEventListener('orientationchange', syncOrientation);
      window.removeEventListener('click', ensureFullscreenOnGesture, { capture: true });
      window.removeEventListener('keydown', ensureFullscreenOnGesture, { capture: true });
    };
  }, []);

  const toggleSound = () => {
    const next = !soundEnabled;
    soundFX.enabled = next;
    setSoundEnabled(next);
  };

  const triggerReaction = useCallback(
    (type: 'correct' | 'wrong', label: string) => {
      setReaction({ key: Date.now(), type, label });
      if (type === 'wrong') {
        setIsShaking(true);
        scheduleTimer(() => setIsShaking(false), 500);
      }
      scheduleTimer(() => {
        setReaction((curr) => (curr && Date.now() - curr.key >= 1050 ? null : curr));
      }, 1150);
    },
    [scheduleTimer]
  );

  const handleModeChange = (nextMode: GameMode) => {
    setMode(nextMode);
    online.clearError();
  };

  const handleUpdateDraft = (index: number, patch: Partial<PlayerDraft>) => {
    setPlayerDrafts((prev) =>
      prev.map((d, i) => (i === index ? { ...d, ...patch } : d))
    );
  };

  const createPlayersFromConfig = useCallback((): Player[] => {
    const resolveDiff = (draftDiff: DifficultyId): DifficultyId => {
      if (mode === 'solo' || !individualDifficulty) return globalDifficulty;
      return draftDiff;
    };

    if (mode === 'solo') {
      const preset = PLAYER_PRESETS[0];
      const draft = playerDrafts[0];
      return [
        {
          id: 'p-0',
          name: draft.name.trim() || preset.defaultName,
          isBot: false,
          difficulty: globalDifficulty,
          colorHex: draft.colorHex || preset.colorHex,
          tokenShape: preset.tokenShape,
          position: 0,
          correctAnswers: 0,
          totalAnswers: 0,
          streak: 0,
          bestStreak: 0,
          turnsTaken: 0,
          skipNextTurn: false,
        },
      ];
    }

    return Array.from({ length: playerCount }).map((_, idx) => {
      const preset = PLAYER_PRESETS[idx];
      const draft = playerDrafts[idx];

      return {
        id: `p-${idx}`,
        name: draft.name.trim() || preset.defaultName,
        isBot: false,
        difficulty: resolveDiff(draft.difficulty),
        colorHex: draft.colorHex || preset.colorHex,
        tokenShape: preset.tokenShape,
        position: 0,
        correctAnswers: 0,
        totalAnswers: 0,
        streak: 0,
        bestStreak: 0,
        turnsTaken: 0,
        skipNextTurn: false,
      };
    });
  }, [globalDifficulty, individualDifficulty, mode, playerCount, playerDrafts]);

  const startNewGame = useCallback(() => {
    void enterLandscapeFullscreen();
    clearScheduledTimers();
    usedQuestionIdsRef.current.clear();
    usedSurpriseIdsRef.current.clear();
    const initialPlayers = createPlayersFromConfig();
    setPlayers(initialPlayers);
    setActivePlayerIndex(0);
    setTurnPhase('READY_TO_ROLL');
    setDiceValue(1);
    setDiceLanded(false);
    setRollId(0);
    setPreviousPosition(0);
    setTargetPosition(0);
    setPathTrail([]);
    setTrailDirection('forward');
    setActiveQuestion(null);
    setSelectedOption(null);
    setSpecialModal(null);
    setReaction(null);
    setIsShaking(false);
    setWinner(null);
    setShowMatchHud(false);
    setStatusMessage(`Vez de ${initialPlayers[0].name}. Clique no dado 3D ou no pino para jogar.`);
    setGameState('PLAYING');
  }, [clearScheduledTimers, createPlayersFromConfig]);

  const handleStartOnlineMatch = useCallback(() => {
    void enterLandscapeFullscreen();
    setShowMatchHud(false);
    online.startMatch();
  }, [online]);

  const returnToMenu = useCallback(() => {
    clearScheduledTimers();
    setShowMatchHud(false);
    setActiveQuestion(null);
    setSelectedOption(null);
    setSpecialModal(null);
    setReaction(null);
    setIsShaking(false);
    setDiceLanded(false);
    setPathTrail([]);
    setGameState('TITLE_MENU');
  }, [clearScheduledTimers]);

  // Sincronização de efeitos sonoros, passos e reações na partida em rede
  useEffect(() => {
    const r = online.room;
    if (!r || mode !== 'online') {
      prevOnlineRollIdRef.current = 0;
      prevOnlinePosRef.current = null;
      prevOnlineReactionKeyRef.current = null;
      recordedOnlineWinnerRef.current = null;
      return;
    }

    if (r.gameState !== 'GAME_OVER') {
      recordedOnlineWinnerRef.current = null;
    }

    if (r.rollId !== prevOnlineRollIdRef.current) {
      prevOnlineRollIdRef.current = r.rollId;
      if (r.rollId > 0) {
        [160, 410, 660].forEach((ms) => {
          scheduleTimer(() => {
            soundFX.playDiceTick();
          }, ms);
        });
      }
    }

    const activeOnlinePlayer = r.players[r.activePlayerIndex];
    const currentPos = activeOnlinePlayer ? activeOnlinePlayer.position : null;
    if (
      (r.turnPhase === 'MOVING' ||
        r.turnPhase === 'RETURNING' ||
        r.turnPhase === 'SURPRISE_MOVING') &&
      currentPos !== null &&
      prevOnlinePosRef.current !== null &&
      currentPos !== prevOnlinePosRef.current
    ) {
      const stepIdx = Math.abs(currentPos - r.previousPosition);
      soundFX.playHop(stepIdx);
    }
    prevOnlinePosRef.current = currentPos;

    if (r.reaction && r.reaction.key !== prevOnlineReactionKeyRef.current) {
      prevOnlineReactionKeyRef.current = r.reaction.key;
      if (r.reaction.type === 'correct') {
        soundFX.playCorrect();
      } else {
        soundFX.playWrong();
      }
      triggerReaction(r.reaction.type, r.reaction.label);
    }

    if (r.gameState === 'GAME_OVER' && r.winnerId) {
      const winPlayer = r.players.find((p) => p.id === r.winnerId);
      const matchKey = `${r.code}:${r.winnerId}:${winPlayer?.turnsTaken ?? 0}`;
      if (winPlayer && recordedOnlineWinnerRef.current !== matchKey) {
        recordedOnlineWinnerRef.current = matchKey;
        soundFX.playVictory();
        const accuracy =
          winPlayer.totalAnswers > 0
            ? Math.round((winPlayer.correctAnswers / winPlayer.totalAnswers) * 100)
            : 0;
        const updatedHistory = saveMatchRecord({
          id: `${Date.now()}`,
          dateIso: new Date().toISOString(),
          mode: 'online',
          winnerName: winPlayer.name,
          winnerDifficulty: winPlayer.difficulty,
          turns: winPlayer.turnsTaken,
          accuracyPercent: accuracy,
          playerCount: r.players.length,
        });
        setHistory(updatedHistory);
      }
    }
  }, [mode, online.room, scheduleTimer, triggerReaction]);

  const advanceTurnWithSkipCheck = useCallback(
    (updatedPlayers: Player[], fromIndex: number, prefixMessage: string) => {
      const nextIndex = (fromIndex + 1) % updatedPlayers.length;
      const nextPlayer = updatedPlayers[nextIndex];

      if (nextPlayer.skipNextTurn && updatedPlayers.length > 1) {
        setActivePlayerIndex(nextIndex);
        setTurnPhase('SKIP_NOTICE');
        setStatusMessage(
          `${prefixMessage} ${nextPlayer.name} perde esta rodada por ter caído na Casa Preta.`
        );

        scheduleTimer(() => {
          const clearedPlayers = updatedPlayers.map((p, i) =>
            i === nextIndex ? { ...p, skipNextTurn: false } : p
          );
          setPlayers(clearedPlayers);
          advanceTurnWithSkipCheck(
            clearedPlayers,
            nextIndex,
            `${nextPlayer.name} cumpriu a rodada de espera.`
          );
        }, 1450);
        return;
      }

      setActivePlayerIndex(nextIndex);
      setTurnPhase('READY_TO_ROLL');
      setStatusMessage(`${prefixMessage} Vez de ${nextPlayer.name}.`);
    },
    [scheduleTimer]
  );

  const resolveLandingSpace = useCallback(
    (spaceIndex: number, player: Player) => {
      const space = boardSpaces[spaceIndex];

      if (space && space.kind === 'black') {
        soundFX.playWrong();
        triggerReaction('wrong', 'Casa Preta! Perde 1 rodada');
        setSpecialModal({ kind: 'black', spaceIndex, card: null });
        setTurnPhase('SPECIAL_EVENT');
        return;
      }

      if (space && space.kind === 'white') {
        const card = drawSurpriseCard(usedSurpriseIdsRef.current);
        usedSurpriseIdsRef.current.add(card.id);
        if (card.delta > 0) {
          soundFX.playCorrect();
          triggerReaction('correct', `Carta Surpresa! +${card.delta} casas`);
        } else {
          soundFX.playWrong();
          triggerReaction('wrong', `Carta Surpresa! ${card.delta} casas`);
        }
        setSpecialModal({ kind: 'white', spaceIndex, card });
        setTurnPhase('SPECIAL_EVENT');
        return;
      }

      const category =
        space && space.kind === 'bead' && space.category
          ? space.category
          : STANDARD_CATEGORIES[Math.floor(Math.random() * STANDARD_CATEGORIES.length)];

      const drawn = drawQuestion(category, player.difficulty, usedQuestionIdsRef.current);
      usedQuestionIdsRef.current.add(drawn.id);
      setActiveQuestion(drawn);
      setSelectedOption(null);
      setTurnPhase('ANSWERING');
    },
    [boardSpaces, triggerReaction]
  );

  const handleRollDice = useCallback(() => {
    if (turnPhase !== 'READY_TO_ROLL') return;
    const currentPlayer = players[activePlayerIndex];
    if (!currentPlayer) return;

    const finalRoll = Math.floor(Math.random() * 6) + 1;
    const prevPos = currentPlayer.position;
    const nextTarget = Math.min(FINISH_INDEX, prevPos + finalRoll);

    setRollId((id) => id + 1);
    setDiceValue(finalRoll);
    setDiceLanded(false);
    setTurnPhase('ROLLING');
    setPreviousPosition(prevPos);
    setTargetPosition(nextTarget);
    setTrailDirection('forward');
    setStatusMessage(`${currentPlayer.name} lançou o dado 3D sobre o tabuleiro...`);

    const stepsList: number[] = [];
    for (let pos = prevPos + 1; pos <= nextTarget; pos++) {
      stepsList.push(pos);
    }

    // Efeitos sonoros sincronizados com o voo e os dois quiques do dado 3D no tabuleiro
    [160, 410, 660].forEach((ms) => {
      scheduleTimer(() => {
        soundFX.playDiceTick();
      }, ms);
    });

    // Dado 3D assenta no tabuleiro revelando o resultado
    scheduleTimer(() => {
      setDiceLanded(true);
      setPathTrail(stepsList);
      setTurnPhase('MOVING');
      setStatusMessage(
        `${currentPlayer.name} tirou ${finalRoll} no dado e está andando até ${
          nextTarget === FINISH_INDEX ? 'o Céu' : `a casa ${nextTarget}`
        }.`
      );

      scheduleTimer(() => {
        setDiceLanded(false);
      }, 480);

      const totalSteps = stepsList.length;
      stepsList.forEach((stepPos, idx) => {
        scheduleTimer(() => {
          soundFX.playHop(idx);
          setPlayers((prev) =>
            prev.map((p, pIdx) =>
              pIdx === activePlayerIndex ? { ...p, position: stepPos } : p
            )
          );

          if (idx === totalSteps - 1) {
            scheduleTimer(() => {
              resolveLandingSpace(nextTarget, currentPlayer);
            }, 340);
          }
        }, 280 + (idx + 1) * 210);
      });
    }, 840);
  }, [activePlayerIndex, players, resolveLandingSpace, scheduleTimer, turnPhase]);

  const handleSelectOption = useCallback(
    (optionIndex: number) => {
      if (turnPhase !== 'ANSWERING' || !activeQuestion || selectedOption !== null) return;
      setSelectedOption(optionIndex);
      setTurnPhase('FEEDBACK');

      if (optionIndex === activeQuestion.correctIndex) {
        soundFX.playCorrect();
        triggerReaction('correct', 'Acertou!');
      } else {
        soundFX.playWrong();
        triggerReaction('wrong', 'Errou! Voltando...');
      }
    },
    [activeQuestion, selectedOption, triggerReaction, turnPhase]
  );

  const handleContinueAfterAnswer = useCallback(() => {
    if (turnPhase !== 'FEEDBACK' || !activeQuestion || selectedOption === null) return;

    const currentPlayer = players[activePlayerIndex];
    const isCorrect = selectedOption === activeQuestion.correctIndex;

    if (isCorrect) {
      const updatedPlayers = players.map((p, idx) => {
        if (idx !== activePlayerIndex) return p;
        const newStreak = p.streak + 1;
        return {
          ...p,
          position: targetPosition,
          turnsTaken: p.turnsTaken + 1,
          totalAnswers: p.totalAnswers + 1,
          correctAnswers: p.correctAnswers + 1,
          streak: newStreak,
          bestStreak: Math.max(p.bestStreak, newStreak),
        };
      });

      setPlayers(updatedPlayers);
      setActiveQuestion(null);
      setSelectedOption(null);
      setPathTrail([]);

      if (targetPosition === FINISH_INDEX) {
        const winningPlayer = updatedPlayers[activePlayerIndex];
        const accuracy =
          winningPlayer.totalAnswers > 0
            ? Math.round((winningPlayer.correctAnswers / winningPlayer.totalAnswers) * 100)
            : 0;
        const updatedHistory = saveMatchRecord({
          id: `${Date.now()}`,
          dateIso: new Date().toISOString(),
          mode,
          winnerName: winningPlayer.name,
          winnerDifficulty: winningPlayer.difficulty,
          turns: winningPlayer.turnsTaken,
          accuracyPercent: accuracy,
          playerCount: updatedPlayers.length,
        });
        setHistory(updatedHistory);
        setWinner(winningPlayer);
        setGameState('GAME_OVER');
        soundFX.playVictory();
        return;
      }

      advanceTurnWithSkipCheck(
        updatedPlayers,
        activePlayerIndex,
        `${currentPlayer.name} acertou e permaneceu na casa ${targetPosition}.`
      );
      return;
    }

    // Errou: anima o pino voltando casa por casa até previousPosition!
    setActiveQuestion(null);
    setSelectedOption(null);
    setTurnPhase('RETURNING');
    setTrailDirection('backward');

    const returnHops: number[] = [];
    for (let pos = targetPosition - 1; pos >= previousPosition; pos--) {
      returnHops.push(pos);
    }

    setPathTrail(returnHops);
    setStatusMessage(
      `${currentPlayer.name} errou e está voltando para a casa ${previousPosition}...`
    );

    if (returnHops.length === 0) {
      const updatedPlayers = players.map((p, idx) =>
        idx === activePlayerIndex
          ? {
              ...p,
              position: previousPosition,
              turnsTaken: p.turnsTaken + 1,
              totalAnswers: p.totalAnswers + 1,
              streak: 0,
            }
          : p
      );
      setPlayers(updatedPlayers);
      setPathTrail([]);
      advanceTurnWithSkipCheck(
        updatedPlayers,
        activePlayerIndex,
        `${currentPlayer.name} voltou para o Início.`
      );
      return;
    }

    returnHops.forEach((hopPos, idx) => {
      scheduleTimer(() => {
        soundFX.playHop(Math.max(0, returnHops.length - 1 - idx));
        setPlayers((prev) =>
          prev.map((p, pIdx) =>
            pIdx === activePlayerIndex ? { ...p, position: hopPos } : p
          )
        );

        if (idx === returnHops.length - 1) {
          scheduleTimer(() => {
            const finalPlayers = players.map((p, pIdx) =>
              pIdx === activePlayerIndex
                ? {
                    ...p,
                    position: previousPosition,
                    turnsTaken: p.turnsTaken + 1,
                    totalAnswers: p.totalAnswers + 1,
                    streak: 0,
                  }
                : p
            );
            setPlayers(finalPlayers);
            setPathTrail([]);
            setTrailDirection('forward');
            advanceTurnWithSkipCheck(
              finalPlayers,
              activePlayerIndex,
              `${currentPlayer.name} errou e voltou para a casa ${previousPosition}.`
            );
          }, 260);
        }
      }, (idx + 1) * 180);
    });
  }, [
    activePlayerIndex,
    activeQuestion,
    advanceTurnWithSkipCheck,
    mode,
    players,
    previousPosition,
    scheduleTimer,
    selectedOption,
    targetPosition,
    turnPhase,
  ]);

  const handleConfirmSpecialSpace = useCallback(() => {
    if (turnPhase !== 'SPECIAL_EVENT' || !specialModal) return;
    const currentPlayer = players[activePlayerIndex];
    if (!currentPlayer) return;

    if (specialModal.kind === 'black') {
      const isSolo = players.length === 1;
      const updatedPlayers = players.map((p, idx) =>
        idx === activePlayerIndex
          ? {
              ...p,
              turnsTaken: p.turnsTaken + (isSolo ? 2 : 1),
              skipNextTurn: !isSolo,
            }
          : p
      );

      setPlayers(updatedPlayers);
      setSpecialModal(null);
      setPathTrail([]);

      if (isSolo) {
        setTurnPhase('READY_TO_ROLL');
        setStatusMessage(
          `${currentPlayer.name} caiu na Casa Preta (+1 rodada de penalidade). Role o dado novamente.`
        );
      } else {
        advanceTurnWithSkipCheck(
          updatedPlayers,
          activePlayerIndex,
          `${currentPlayer.name} parou na Casa Preta e perderá 1 rodada.`
        );
      }
      return;
    }

    const card = specialModal.card!;
    const startPos = specialModal.spaceIndex;
    const endPos = Math.max(0, Math.min(TOTAL_BEADS, startPos + card.delta));
    setSpecialModal(null);

    if (endPos === startPos) {
      const updatedPlayers = players.map((p, idx) =>
        idx === activePlayerIndex ? { ...p, turnsTaken: p.turnsTaken + 1 } : p
      );
      setPlayers(updatedPlayers);
      setPathTrail([]);
      advanceTurnWithSkipCheck(
        updatedPlayers,
        activePlayerIndex,
        `${currentPlayer.name} tirou a carta "${card.title}" e permaneceu na casa ${endPos}.`
      );
      return;
    }

    const direction = endPos > startPos ? 1 : -1;
    const hops: number[] = [];
    for (
      let pos = startPos + direction;
      direction > 0 ? pos <= endPos : pos >= endPos;
      pos += direction
    ) {
      hops.push(pos);
    }

    setTurnPhase('SURPRISE_MOVING');
    setTrailDirection(direction > 0 ? 'forward' : 'backward');
    setPathTrail(hops);
    setStatusMessage(
      `${currentPlayer.name} tirou "${card.title}" e está ${
        direction > 0 ? 'avançando' : 'voltando'
      } ${hops.length} casinhas...`
    );

    hops.forEach((hopPos, idx) => {
      scheduleTimer(() => {
        soundFX.playHop(idx);
        setPlayers((prev) =>
          prev.map((p, pIdx) =>
            pIdx === activePlayerIndex ? { ...p, position: hopPos } : p
          )
        );

        if (idx === hops.length - 1) {
          scheduleTimer(() => {
            const finalPlayers = players.map((p, pIdx) =>
              pIdx === activePlayerIndex
                ? { ...p, position: endPos, turnsTaken: p.turnsTaken + 1 }
                : p
            );
            setPlayers(finalPlayers);
            setPathTrail([]);
            setTrailDirection('forward');
            advanceTurnWithSkipCheck(
              finalPlayers,
              activePlayerIndex,
              `${currentPlayer.name} tirou "${card.title}" e foi para a casa ${endPos}.`
            );
          }, 260);
        }
      }, (idx + 1) * 190);
    });
  }, [activePlayerIndex, advanceTurnWithSkipCheck, players, scheduleTimer, specialModal, turnPhase]);

  const isOnlineMatch = mode === 'online' && Boolean(online.room);
  const onlineRoom = online.room;
  const isOnlineHost = Boolean(onlineRoom && onlineRoom.hostClientId === online.clientId);

  const effectiveGameState: GameState = isOnlineMatch
    ? onlineRoom!.gameState === 'LOBBY'
      ? 'TITLE_MENU'
      : onlineRoom!.gameState
    : gameState;

  const previewPlayers = useMemo(() => createPlayersFromConfig(), [createPlayersFromConfig]);
  const effectivePlayers: Player[] = isOnlineMatch ? onlineRoom!.players : players;
  const displayedPlayers: Player[] =
    effectiveGameState === 'PLAYING'
      ? effectivePlayers
      : isOnlineMatch
      ? onlineRoom!.players
      : previewPlayers;

  const effectiveActiveIndex = isOnlineMatch ? onlineRoom!.activePlayerIndex : activePlayerIndex;
  const effectiveTurnPhase: TurnPhase = isOnlineMatch ? onlineRoom!.turnPhase : turnPhase;
  const effectiveDiceValue = isOnlineMatch ? onlineRoom!.diceValue : diceValue;
  const effectiveDiceLanded = isOnlineMatch ? onlineRoom!.diceLanded : diceLanded;
  const effectiveRollId = isOnlineMatch ? onlineRoom!.rollId : rollId;
  const effectiveTargetPosition = isOnlineMatch ? onlineRoom!.targetPosition : targetPosition;
  const effectivePathTrail = isOnlineMatch ? onlineRoom!.pathTrail : pathTrail;
  const effectiveTrailDirection = isOnlineMatch ? onlineRoom!.trailDirection : trailDirection;
  const effectiveActiveQuestion = isOnlineMatch ? onlineRoom!.activeQuestion : activeQuestion;
  const effectiveSelectedOption = isOnlineMatch ? onlineRoom!.selectedOption : selectedOption;
  const effectiveSpecialModal = isOnlineMatch ? onlineRoom!.specialModal : specialModal;
  const effectiveStatusMessage = isOnlineMatch ? onlineRoom!.statusMessage : statusMessage;
  const effectiveWinner: Player | null = isOnlineMatch
    ? onlineRoom!.players.find((p) => p.id === onlineRoom!.winnerId) ?? null
    : winner;

  const effectiveCurrentPlayer = effectivePlayers[effectiveActiveIndex];

  const isMyTurn = Boolean(
    effectiveCurrentPlayer &&
      !effectiveCurrentPlayer.isBot &&
      (!isOnlineMatch ||
        ('clientId' in effectiveCurrentPlayer &&
          (effectiveCurrentPlayer as OnlineRoomPlayer).clientId === online.clientId))
  );

  const isRemoteTurn = Boolean(
    isOnlineMatch &&
      effectiveCurrentPlayer &&
      !effectiveCurrentPlayer.isBot &&
      'clientId' in effectiveCurrentPlayer &&
      (effectiveCurrentPlayer as OnlineRoomPlayer).clientId !== online.clientId
  );

  const isActiveOnlineDisconnected = Boolean(
    isOnlineMatch &&
      effectiveCurrentPlayer &&
      !effectiveCurrentPlayer.isBot &&
      'connected' in effectiveCurrentPlayer &&
      !(effectiveCurrentPlayer as OnlineRoomPlayer).connected
  );

  const dispatchRoll = useCallback(() => {
    if (effectiveTurnPhase !== 'READY_TO_ROLL' || !isMyTurn) return;
    if (isOnlineMatch) {
      online.rollDice();
    } else {
      handleRollDice();
    }
  }, [effectiveTurnPhase, handleRollDice, isMyTurn, isOnlineMatch, online]);

  const dispatchSelectOption = useCallback(
    (idx: number) => {
      if (!isMyTurn) return;
      if (isOnlineMatch) {
        online.selectOption(idx);
      } else {
        handleSelectOption(idx);
      }
    },
    [handleSelectOption, isMyTurn, isOnlineMatch, online]
  );

  const dispatchContinue = useCallback(() => {
    if (!isMyTurn) return;
    if (isOnlineMatch) {
      online.continueAfterAnswer();
    } else {
      handleContinueAfterAnswer();
    }
  }, [handleContinueAfterAnswer, isMyTurn, isOnlineMatch, online]);

  const dispatchConfirmSpecial = useCallback(() => {
    if (!isMyTurn) return;
    if (isOnlineMatch) {
      online.confirmSpecial();
    } else {
      handleConfirmSpecialSpace();
    }
  }, [handleConfirmSpecialSpace, isMyTurn, isOnlineMatch, online]);

  const showingQuestionPanel =
    effectiveGameState === 'PLAYING' &&
    Boolean(effectiveActiveQuestion) &&
    Boolean(effectiveCurrentPlayer) &&
    (effectiveTurnPhase === 'ANSWERING' || effectiveTurnPhase === 'FEEDBACK');

  const showingSpecialPanel =
    effectiveGameState === 'PLAYING' &&
    Boolean(effectiveSpecialModal) &&
    Boolean(effectiveCurrentPlayer) &&
    effectiveTurnPhase === 'SPECIAL_EVENT';

  const boardOverlayNode =
    showingQuestionPanel && effectiveActiveQuestion && effectiveCurrentPlayer ? (
      <AnimatePresence mode="wait">
        <QuestionModal
          key={effectiveActiveQuestion.id}
          question={effectiveActiveQuestion}
          player={effectiveCurrentPlayer}
          targetSpace={effectiveTargetPosition}
          isFinalQuestion={effectiveTargetPosition === FINISH_INDEX}
          selectedIndex={effectiveSelectedOption}
          canInteract={isMyTurn}
          onSelectOption={dispatchSelectOption}
          onContinue={dispatchContinue}
        />
      </AnimatePresence>
    ) : showingSpecialPanel && effectiveSpecialModal && effectiveCurrentPlayer ? (
      <AnimatePresence mode="wait">
        <SpecialSpaceModal
          key={`${effectiveSpecialModal.kind}-${effectiveSpecialModal.spaceIndex}`}
          kind={effectiveSpecialModal.kind}
          player={effectiveCurrentPlayer}
          spaceIndex={effectiveSpecialModal.spaceIndex}
          surpriseCard={effectiveSpecialModal.card}
          canInteract={isMyTurn}
          onConfirm={dispatchConfirmSpecial}
        />
      </AnimatePresence>
    ) : undefined;

  return (
    <div
      className={`min-h-dvh w-full flex flex-col bg-[#F3F0E4] text-[#1E293B] ${
        isShaking ? 'animate-screen-shake' : ''
      }`}
    >
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-[#FFFDF8]/95 backdrop-blur-sm border-b border-[#E2DAC8]">
        <div className="w-full max-w-[1920px] mx-auto px-3 sm:px-5 h-11 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => {
              if (isOnlineMatch) {
                if (isOnlineHost && effectiveGameState !== 'TITLE_MENU') {
                  online.backToLobby();
                } else {
                  online.leaveRoom();
                }
              } else {
                returnToMenu();
              }
            }}
            className="text-base sm:text-lg font-display font-bold tracking-tight text-[#1E293B] whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity"
          >
            Jornada Bíblica
          </button>

          <nav className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm font-medium text-[#475569] min-w-0">
            {effectiveGameState === 'PLAYING' && effectiveCurrentPlayer && (
              <button
                type="button"
                onClick={() => setShowMatchHud(true)}
                className="inline-flex items-center gap-1.5 text-[#1D4ED8] hover:text-[#1E40AF] font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate max-w-[170px] sm:max-w-[260px]">
                  Jogadores ({effectivePlayers.length}) · Vez: {effectiveCurrentPlayer.name}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowRules(true)}
              className="inline-flex items-center gap-1.5 hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              <span>Regras</span>
            </button>
            <button
              type="button"
              onClick={toggleSound}
              className="inline-flex items-center gap-1.5 hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{soundEnabled ? 'Som ativo' : 'Sem som'}</span>
            </button>
          </nav>

          <div className="shrink-0">
            {effectiveGameState === 'TITLE_MENU' ? (
              mode === 'online' ? (
                onlineRoom ? (
                  isOnlineHost ? (
                    <button
                      type="button"
                      onClick={handleStartOnlineMatch}
                      disabled={onlineRoom.players.length < 2}
                      className="px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-45 transition-colors shadow-xs whitespace-nowrap shrink-0"
                    >
                      Iniciar Corrida
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={online.leaveRoom}
                      className="px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold text-[#1E293B] bg-white border border-[#CBD5E1] hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
                    >
                      Sair da Sala
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      joinCode.trim().length >= 4
                        ? online.joinRoom(joinCode, onlineName, onlineColor)
                        : online.createRoom(onlineName, globalDifficulty, onlineColor)
                    }
                    className="px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors shadow-xs whitespace-nowrap shrink-0"
                  >
                    {joinCode.trim().length >= 4 ? 'Entrar na Sala' : 'Criar Sala'}
                  </button>
                )
              ) : (
                <button
                  type="button"
                  onClick={startNewGame}
                  className="px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors shadow-xs whitespace-nowrap shrink-0"
                >
                  Iniciar Corrida
                </button>
              )
            ) : isOnlineMatch ? (
              <button
                type="button"
                onClick={isOnlineHost ? online.backToLobby : online.leaveRoom}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold text-[#1E293B] bg-white border border-[#CBD5E1] hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isOnlineHost ? 'Voltar à Sala' : 'Sair da Sala'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={returnToMenu}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold text-[#1E293B] bg-white border border-[#CBD5E1] hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Nova Partida</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        {effectiveGameState === 'TITLE_MENU' && (
          <div className="w-full max-w-[1920px] mx-auto px-2.5 sm:px-5 py-2 sm:py-3 flex-1 flex flex-col">
            <div className="grid grid-cols-12 gap-3 sm:gap-4 items-start flex-1">
              {/* Left/Center Dominant Anchor: Illustrated Board Preview + Legend */}
              <div className="col-span-8 xl:col-span-9 space-y-2 sm:space-y-3">
                <div className="hidden lg:flex flex-wrap items-baseline justify-between gap-2 px-1">
                  <h1 className="text-lg sm:text-2xl font-bold text-[#1E293B] tracking-tight">
                    Do Início ao Céu pelas Escrituras
                  </h1>
                  <p className="text-xs sm:text-sm text-[#475569]">
                    {TOTAL_BEADS} casinhas coloridas · Sozinho, no aparelho ou em rede
                  </p>
                </div>

                <RaceBoard
                  spaces={boardSpaces}
                  players={displayedPlayers}
                  activePlayerIndex={0}
                  highlightedSpace={null}
                  pathTrail={[]}
                  trailDirection={trailDirection}
                  canRoll={false}
                  isPlaying={false}
                  isRemoteTurn={false}
                  diceValue={effectiveDiceValue}
                  diceRolling={false}
                  diceLanded={false}
                  rollId={effectiveRollId}
                  onRollFromBoard={dispatchRoll}
                />

                {/* Compact Legend Bar (7 Categories + Black & White Spaces) */}
                <div className="bg-white border-2 border-[#D9E2EC] rounded-2xl px-3 py-2">
                  <div className="grid grid-cols-5 xl:grid-cols-9 gap-2">
                    {CATEGORY_LIST.map((cat) => (
                      <div key={cat.id} className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center text-[9px] font-bold border border-black/10"
                          style={{ backgroundColor: cat.colorHex, color: cat.textColorHex }}
                        >
                          {cat.beadLetter}
                        </span>
                        <span
                          className="text-[11px] font-medium text-[#334155] truncate"
                          title={cat.name}
                        >
                          {cat.shortName}
                        </span>
                      </div>
                    ))}
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center bg-[#1E293B] text-white">
                        <Pause className="w-2.5 h-2.5" aria-hidden="true" />
                      </span>
                      <span className="text-[11px] font-medium text-[#334155] truncate">
                        Perde 1 rodada
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center bg-white text-[#2563EB] border border-[#1E293B]">
                        <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                      </span>
                      <span className="text-[11px] font-medium text-[#334155] truncate">
                        Carta Surpresa
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Setup Panel */}
              <div className="col-span-4 xl:col-span-3 space-y-3 max-h-[calc(100dvh-58px)] overflow-y-auto pr-0.5">
                <SetupPanel
                  mode={mode}
                  onModeChange={handleModeChange}
                  playerCount={playerCount}
                  onPlayerCountChange={setPlayerCount}
                  globalDifficulty={globalDifficulty}
                  onGlobalDifficultyChange={setGlobalDifficulty}
                  individualDifficulty={individualDifficulty}
                  onToggleIndividualDifficulty={setIndividualDifficulty}
                  playerDrafts={playerDrafts}
                  onUpdatePlayerDraft={handleUpdateDraft}
                  history={history}
                  onStartGame={startNewGame}
                  onlineName={onlineName}
                  onOnlineNameChange={setOnlineName}
                  onlineColor={onlineColor}
                  onOnlineColorChange={setOnlineColor}
                  joinCode={joinCode}
                  onJoinCodeChange={(code) => {
                    setJoinCode(code);
                    online.clearError();
                  }}
                  onlineRoom={onlineRoom}
                  onlineClientId={online.clientId}
                  onlineStatus={online.status}
                  onlineError={online.error}
                  onCreateOnlineRoom={() =>
                    online.createRoom(onlineName, globalDifficulty, onlineColor)
                  }
                  onJoinOnlineRoom={() =>
                    online.joinRoom(joinCode, onlineName, onlineColor)
                  }
                  onLeaveOnlineRoom={online.leaveRoom}
                  onOnlineSetDifficulty={online.setDifficulty}
                  onOnlineSetColor={online.setColor}
                  onOnlineRemovePlayer={online.removePlayer}
                  onOnlineStartMatch={handleStartOnlineMatch}
                />
              </div>
            </div>
          </div>
        )}

        {effectiveGameState === 'PLAYING' && (
          <div className="w-full h-[calc(100dvh-44px)] flex-1 flex flex-col">
            <RaceBoard
              spaces={boardSpaces}
              players={displayedPlayers}
              activePlayerIndex={effectiveActiveIndex}
              highlightedSpace={
                effectiveTurnPhase === 'ANSWERING' ||
                effectiveTurnPhase === 'FEEDBACK' ||
                effectiveTurnPhase === 'SPECIAL_EVENT'
                  ? effectiveTargetPosition
                  : null
              }
              pathTrail={effectivePathTrail}
              trailDirection={effectiveTrailDirection}
              canRoll={effectiveTurnPhase === 'READY_TO_ROLL' && isMyTurn}
              isPlaying={true}
              isRemoteTurn={isRemoteTurn}
              diceValue={effectiveDiceValue}
              diceRolling={effectiveTurnPhase === 'ROLLING'}
              diceLanded={effectiveDiceLanded}
              rollId={effectiveRollId}
              fullScreenMode={true}
              boardOverlay={boardOverlayNode}
              onRollFromBoard={dispatchRoll}
            />
          </div>
        )}

        {effectiveGameState === 'GAME_OVER' && effectiveWinner && (
          <VictoryScreen
            winner={effectiveWinner}
            players={effectivePlayers}
            onPlayAgainSameSetup={isOnlineMatch ? online.rematch : startNewGame}
            onBackToSetup={
              isOnlineMatch
                ? isOnlineHost
                  ? online.backToLobby
                  : online.leaveRoom
                : returnToMenu
            }
            canManageRematch={!isOnlineMatch || isOnlineHost}
            secondaryLabel={
              isOnlineMatch
                ? isOnlineHost
                  ? 'Voltar à Sala em Rede'
                  : 'Sair da Sala'
                : 'Alterar Jogadores ou Nível'
            }
            waitingNote={
              isOnlineMatch && !isOnlineHost
                ? 'Aguardando o anfitrião iniciar uma nova corrida...'
                : undefined
            }
          />
        )}
      </main>

      {reaction && (
        <ReactionOverlay
          key={reaction.key}
          type={reaction.type}
          label={reaction.label}
        />
      )}

      {showRules && <RulesModal onClose={() => setShowRules(false)} />}

      {effectiveGameState === 'PLAYING' && showMatchHud && effectiveCurrentPlayer && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-[#0F172A]/45 backdrop-blur-[1px]"
          onClick={() => setShowMatchHud(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Corredores, andamento e legenda"
        >
          <div
            className="w-full max-w-sm h-full bg-[#FFFDF8] border-l-2 border-[#D9E2EC] shadow-2xl p-4 overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-[#E2E8F0]">
              <h2 className="text-base font-bold text-[#1E293B]">Andamento e Corredores</h2>
              <button
                type="button"
                onClick={() => setShowMatchHud(false)}
                aria-label="Fechar painel"
                className="p-1.5 rounded-lg text-[#475569] hover:text-[#1E293B] hover:bg-[#F1F5F9]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="bg-white border border-[#D9E2EC] rounded-xl px-3.5 py-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-[#64748B]">Andamento da jogada</p>
                {isOnlineMatch && onlineRoom && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-[#1D4ED8]">
                    <Wifi className="w-3 h-3" aria-hidden="true" />
                    Sala {onlineRoom.code}
                  </span>
                )}
              </div>
              <p className="text-sm text-[#1E293B] leading-relaxed">{effectiveStatusMessage}</p>
              {isOnlineHost && isActiveOnlineDisconnected && (
                <button
                  type="button"
                  onClick={online.skipDisconnectedTurn}
                  className="text-xs font-semibold text-[#DC2626] hover:underline"
                >
                  Pular vez de {effectiveCurrentPlayer.name} (desconectado)
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#334155]">Corredores no Tabuleiro</h3>
                <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
                  Meta: {TOTAL_BEADS} casas · Céu
                </span>
              </div>

              {effectivePlayers.map((p, idx) => {
                const isTurn = idx === effectiveActiveIndex;
                const netPlayer = isOnlineMatch ? (p as OnlineRoomPlayer) : null;
                const isSelf = Boolean(netPlayer && netPlayer.clientId === online.clientId);
                const progressPct = Math.min(100, Math.round((p.position / TOTAL_BEADS) * 100));
                return (
                  <div
                    key={p.id}
                    className={`p-3 rounded-xl border-2 transition-colors ${
                      isTurn ? 'bg-[#EFF6FF] border-[#2563EB]' : 'bg-white border-[#E2E8F0]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center border-2 border-[#1E293B]"
                          style={{ backgroundColor: p.colorHex }}
                        >
                          <TokenIcon shape={p.tokenShape} isBot={p.isBot} className="w-5 h-5" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#1E293B] truncate">
                            {p.name}
                            {isSelf ? ' (Você)' : ''}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            {p.isBot ? 'IA · ' : ''}
                            {DIFFICULTIES[p.difficulty].name}
                            {netPlayer && !p.isBot && !netPlayer.connected
                              ? ' · Desconectado'
                              : ''}
                            {p.skipNextTurn ? ' · Perde próxima rodada' : ''}
                            {isTurn && !p.skipNextTurn ? ' · Jogando agora' : ''}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-xs font-mono font-semibold text-[#1E293B] tabular-nums">
                          {p.position === 0
                            ? 'Início'
                            : p.position === FINISH_INDEX
                            ? 'Céu'
                            : `Casa ${p.position}/${TOTAL_BEADS}`}
                        </p>
                        <p className="text-[11px] font-mono text-[#64748B] tabular-nums">
                          {p.correctAnswers}/{p.totalAnswers} acertos
                        </p>
                      </div>
                    </div>

                    <div className="mt-2 h-1.5 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-transform duration-300 origin-left"
                        style={{
                          width: '100%',
                          backgroundColor: p.colorHex,
                          transform: `scaleX(${progressPct / 100})`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-[#E2E8F0] space-y-2">
              <h3 className="text-xs font-semibold text-[#334155]">Legenda das casinhas</h3>
              <div className="grid grid-cols-2 gap-2">
                {CATEGORY_LIST.map((cat) => (
                  <div key={cat.id} className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center text-[9px] font-bold border border-black/10"
                      style={{ backgroundColor: cat.colorHex, color: cat.textColorHex }}
                    >
                      {cat.beadLetter}
                    </span>
                    <span className="text-[11px] font-medium text-[#334155] truncate">
                      {cat.shortName}
                    </span>
                  </div>
                ))}
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center bg-[#1E293B] text-white">
                    <Pause className="w-2.5 h-2.5" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-medium text-[#334155] truncate">
                    Perde 1 rodada
                  </span>
                </div>
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center bg-white text-[#2563EB] border border-[#1E293B]">
                    <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-medium text-[#334155] truncate">
                    Carta Surpresa
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {isPortraitBlocked && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A] text-white flex items-center justify-center p-6 text-center"
          role="dialog"
          aria-modal="true"
          aria-label="Modo horizontal obrigatório"
        >
          <div className="max-w-sm space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-[#1E293B] border border-[#334155] mx-auto flex items-center justify-center">
              <RotateCw className="w-8 h-8 text-[#60A5FA]" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold">Modo Horizontal Obrigatório</h2>
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              Este jogo funciona somente com a tela deitada (horizontal). Gire o aparelho para continuar.
            </p>
            <button
              type="button"
              onClick={() => void enterLandscapeFullscreen()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors"
            >
              <RotateCw className="w-4 h-4" aria-hidden="true" />
              <span>Ativar Tela Horizontal</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
