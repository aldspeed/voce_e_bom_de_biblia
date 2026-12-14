import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Pause, RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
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
import { DiceControl } from './components/DiceControl';
import { QuestionModal } from './components/QuestionModal';
import { RaceBoard } from './components/RaceBoard';
import { ReactionOverlay } from './components/ReactionOverlay';
import { RulesModal } from './components/RulesModal';
import { PlayerDraft, SetupPanel } from './components/SetupScreen';
import { SpecialSpaceModal } from './components/SpecialSpaceModal';
import { TokenIcon } from './components/TokenIcon';
import { VictoryScreen } from './components/VictoryScreen';
import {
  DifficultyId,
  GameMode,
  GameState,
  MatchRecord,
  Player,
  Question,
  SurpriseCard,
  TurnPhase,
} from './types/game';
import { soundFX } from './utils/sound';
import { loadMatchHistory, saveMatchRecord } from './utils/storage';

const INITIAL_DRAFTS: PlayerDraft[] = PLAYER_PRESETS.map((p, idx) => ({
  name: idx === 1 ? p.botDefaultName : p.defaultName,
  difficulty: 'discipulos',
  isBot: idx === 1,
}));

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

  // Setup configuration
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [mode, setMode] = useState<GameMode>('multi');
  const [playerCount, setPlayerCount] = useState<number>(2);
  const [globalDifficulty, setGlobalDifficulty] = useState<DifficultyId>('discipulos');
  const [individualDifficulty, setIndividualDifficulty] = useState<boolean>(false);
  const [playerDrafts, setPlayerDrafts] = useState<PlayerDraft[]>(INITIAL_DRAFTS);

  // UI controls & visual feedback
  const [showRules, setShowRules] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [history, setHistory] = useState<MatchRecord[]>(() => loadMatchHistory());
  const [reaction, setReaction] = useState<ReactionState | null>(null);
  const [isShaking, setIsShaking] = useState<boolean>(false);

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
      return [
        {
          id: 'p-0',
          name: playerDrafts[0].name.trim() || preset.defaultName,
          isBot: false,
          difficulty: globalDifficulty,
          colorHex: preset.colorHex,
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
      const isBot = idx > 0 && draft.isBot;
      const fallbackName = isBot ? preset.botDefaultName : preset.defaultName;

      return {
        id: `p-${idx}`,
        name: draft.name.trim() || fallbackName,
        isBot,
        difficulty: resolveDiff(draft.difficulty),
        colorHex: preset.colorHex,
        tokenShape: isBot ? 'compass' : preset.tokenShape,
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
    setStatusMessage(`Vez de ${initialPlayers[0].name}. Clique no dado 3D ou no pino para jogar.`);
    setGameState('PLAYING');
  }, [clearScheduledTimers, createPlayersFromConfig]);

  const returnToMenu = useCallback(() => {
    clearScheduledTimers();
    setActiveQuestion(null);
    setSelectedOption(null);
    setSpecialModal(null);
    setReaction(null);
    setIsShaking(false);
    setDiceLanded(false);
    setPathTrail([]);
    setGameState('TITLE_MENU');
  }, [clearScheduledTimers]);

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

  // Automação completa da vez dos jogadores gerenciados por IA
  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const currentPlayer = players[activePlayerIndex];
    if (!currentPlayer || !currentPlayer.isBot) return;

    if (turnPhase === 'READY_TO_ROLL') {
      const id = scheduleTimer(() => {
        handleRollDice();
      }, 750);
      return () => window.clearTimeout(id);
    }

    if (turnPhase === 'ANSWERING' && activeQuestion && selectedOption === null) {
      const id = scheduleTimer(() => {
        const botAccuracy =
          currentPlayer.difficulty === 'criancas'
            ? 0.55
            : currentPlayer.difficulty === 'discipulos'
            ? 0.72
            : 0.86;
        const willHit = Math.random() < botAccuracy;
        let chosen: number = activeQuestion.correctIndex;
        if (!willHit) {
          const wrongs = [0, 1, 2, 3].filter((i) => i !== activeQuestion.correctIndex);
          chosen = wrongs[Math.floor(Math.random() * wrongs.length)];
        }
        handleSelectOption(chosen);
      }, 1150);
      return () => window.clearTimeout(id);
    }

    if (turnPhase === 'FEEDBACK') {
      const id = scheduleTimer(() => {
        handleContinueAfterAnswer();
      }, 1550);
      return () => window.clearTimeout(id);
    }

    if (turnPhase === 'SPECIAL_EVENT' && specialModal) {
      const id = scheduleTimer(() => {
        handleConfirmSpecialSpace();
      }, 1650);
      return () => window.clearTimeout(id);
    }
  }, [
    activePlayerIndex,
    activeQuestion,
    gameState,
    handleConfirmSpecialSpace,
    handleContinueAfterAnswer,
    handleRollDice,
    handleSelectOption,
    players,
    scheduleTimer,
    selectedOption,
    specialModal,
    turnPhase,
  ]);

  const previewPlayers = useMemo(() => createPlayersFromConfig(), [createPlayersFromConfig]);
  const displayedPlayers = gameState === 'PLAYING' ? players : previewPlayers;
  const currentPlayer = players[activePlayerIndex];
  const showingQuestionPanel =
    gameState === 'PLAYING' &&
    Boolean(activeQuestion) &&
    Boolean(currentPlayer) &&
    (turnPhase === 'ANSWERING' || turnPhase === 'FEEDBACK');
  const showingSpecialPanel =
    gameState === 'PLAYING' &&
    Boolean(specialModal) &&
    Boolean(currentPlayer) &&
    turnPhase === 'SPECIAL_EVENT';

  return (
    <div
      className={`min-h-screen flex flex-col bg-[#F3F0E4] text-[#1E293B] ${
        isShaking ? 'animate-screen-shake' : ''
      }`}
    >
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-[#FFFDF8]/95 backdrop-blur-sm border-b border-[#E2DAC8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={returnToMenu}
            className="text-xl font-display font-bold tracking-tight text-[#1E293B] whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity"
          >
            Jornada Bíblica
          </button>

          <nav className="flex items-center gap-5 sm:gap-7 text-sm font-medium text-[#475569]">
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
            {gameState === 'TITLE_MENU' ? (
              <button
                type="button"
                onClick={startNewGame}
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors shadow-xs whitespace-nowrap shrink-0"
              >
                Iniciar Corrida
              </button>
            ) : (
              <button
                type="button"
                onClick={returnToMenu}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-[#1E293B] bg-white border border-[#CBD5E1] hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Nova Partida</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {(gameState === 'TITLE_MENU' || gameState === 'PLAYING') && (
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-5">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left/Center Dominant Anchor: Fixed Symmetric Illustrated Board + Legend */}
              <div className="lg:col-span-8 space-y-4">
                {gameState === 'TITLE_MENU' && (
                  <div className="space-y-1 pb-1">
                    <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B] tracking-tight">
                      Do Início ao Céu pelas Escrituras
                    </h1>
                    <p className="text-sm text-[#475569]">
                      Tabuleiro ilustrado com {TOTAL_BEADS} bolinhas coloridas ao longo do caminho. Escolha sua turma ao lado e role o dado!
                    </p>
                  </div>
                )}

                <RaceBoard
                  spaces={boardSpaces}
                  players={displayedPlayers}
                  activePlayerIndex={gameState === 'PLAYING' ? activePlayerIndex : 0}
                  highlightedSpace={
                    gameState === 'PLAYING' &&
                    (turnPhase === 'ANSWERING' ||
                      turnPhase === 'FEEDBACK' ||
                      turnPhase === 'SPECIAL_EVENT')
                      ? targetPosition
                      : null
                  }
                  pathTrail={gameState === 'PLAYING' ? pathTrail : []}
                  trailDirection={trailDirection}
                  canRoll={gameState === 'PLAYING' && turnPhase === 'READY_TO_ROLL'}
                  isPlaying={gameState === 'PLAYING'}
                  diceValue={diceValue}
                  diceRolling={gameState === 'PLAYING' && turnPhase === 'ROLLING'}
                  diceLanded={gameState === 'PLAYING' && diceLanded}
                  rollId={rollId}
                  onRollFromBoard={handleRollDice}
                />

                {/* Compact Legend Bar (7 Categories + Black & White Spaces) */}
                <div className="bg-white border-2 border-[#D9E2EC] rounded-2xl px-4 py-3">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                    {CATEGORY_LIST.map((cat) => (
                      <div key={cat.id} className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-[9.5px] font-bold border border-black/10"
                          style={{ backgroundColor: cat.colorHex, color: cat.textColorHex }}
                        >
                          {cat.beadLetter}
                        </span>
                        <span
                          className="text-xs font-medium text-[#334155] truncate"
                          title={cat.name}
                        >
                          {cat.shortName}
                        </span>
                      </div>
                    ))}
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-6 h-6 rounded-full shrink-0 flex items-center justify-center bg-[#1E293B] text-white">
                        <Pause className="w-3 h-3" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-medium text-[#334155] truncate">
                        Perde 1 rodada
                      </span>
                    </div>
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-6 h-6 rounded-full shrink-0 flex items-center justify-center bg-white text-[#2563EB] border border-[#1E293B]">
                        <Sparkles className="w-3 h-3" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-medium text-[#334155] truncate">
                        Carta Surpresa
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Setup Panel (Initial) or Live Controls / Docked Question Card (Playing) */}
              <div className="lg:col-span-4 space-y-4">
                {gameState === 'TITLE_MENU' && (
                  <SetupPanel
                    mode={mode}
                    onModeChange={setMode}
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
                  />
                )}

                {gameState === 'PLAYING' && currentPlayer && (
                  <>
                    {showingQuestionPanel && activeQuestion ? (
                      <QuestionModal
                        question={activeQuestion}
                        player={currentPlayer}
                        targetSpace={targetPosition}
                        isFinalQuestion={targetPosition === FINISH_INDEX}
                        selectedIndex={selectedOption}
                        onSelectOption={handleSelectOption}
                        onContinue={handleContinueAfterAnswer}
                      />
                    ) : showingSpecialPanel && specialModal ? (
                      <SpecialSpaceModal
                        kind={specialModal.kind}
                        player={currentPlayer}
                        spaceIndex={specialModal.spaceIndex}
                        surpriseCard={specialModal.card}
                        onConfirm={handleConfirmSpecialSpace}
                      />
                    ) : (
                      <DiceControl
                        value={diceValue}
                        rolling={turnPhase === 'ROLLING'}
                        canRoll={turnPhase === 'READY_TO_ROLL'}
                        playerName={currentPlayer.name}
                        isBotTurn={currentPlayer.isBot}
                        onRoll={handleRollDice}
                      />
                    )}

                    <div className="bg-white border-2 border-[#D9E2EC] rounded-2xl px-4 py-3.5">
                      <p className="text-xs font-medium text-[#64748B]">Andamento da jogada</p>
                      <p className="text-sm text-[#1E293B] mt-1 leading-relaxed">
                        {statusMessage}
                      </p>
                    </div>

                    {/* Player Standings */}
                    <div className="bg-white border-2 border-[#D9E2EC] rounded-2xl p-4">
                      <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
                        <h2 className="text-sm font-semibold text-[#1E293B]">
                          Corredores no Tabuleiro
                        </h2>
                        <span className="text-xs font-mono text-[#64748B] tabular-nums">
                          Meta: {TOTAL_BEADS} casas · Céu
                        </span>
                      </div>

                      <div className="mt-3 space-y-2.5">
                        {players.map((p, idx) => {
                          const isTurn = idx === activePlayerIndex;
                          const progressPct = Math.min(
                            100,
                            Math.round((p.position / TOTAL_BEADS) * 100)
                          );
                          return (
                            <div
                              key={p.id}
                              className={`p-3 rounded-xl border-2 transition-colors ${
                                isTurn
                                  ? 'bg-[#EFF6FF] border-[#2563EB]'
                                  : 'bg-[#F8FAFC] border-[#E2E8F0]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span
                                    className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center border-2 border-[#1E293B]"
                                    style={{ backgroundColor: p.colorHex }}
                                  >
                                    <TokenIcon
                                      shape={p.tokenShape}
                                      isBot={p.isBot}
                                      className="w-5 h-5"
                                    />
                                  </span>
                                  <div className="min-w-0">
                                    <p className="text-sm font-semibold text-[#1E293B] truncate">
                                      {p.name}
                                    </p>
                                    <p className="text-[11px] text-[#64748B]">
                                      {p.isBot ? 'IA · ' : ''}
                                      {DIFFICULTIES[p.difficulty].name}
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

                              <div className="mt-2.5 h-1.5 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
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
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {gameState === 'GAME_OVER' && winner && (
          <VictoryScreen
            winner={winner}
            players={players}
            onPlayAgainSameSetup={startNewGame}
            onBackToSetup={returnToMenu}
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
    </div>
  );
}
