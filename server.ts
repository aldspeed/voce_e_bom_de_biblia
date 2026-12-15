import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import {
  FINISH_INDEX,
  PAWN_COLOR_OPTIONS,
  PLAYER_PRESETS,
  STANDARD_CATEGORIES,
  TOTAL_BEADS,
  buildBoardSpaces,
} from './src/data/categories.ts';
import { drawQuestion } from './src/data/questions.ts';
import { drawSurpriseCard } from './src/data/surpriseCards.ts';
import type {
  BoardSpace,
  DifficultyId,
  OnlineReactionEvent,
  OnlineRoomPlayer,
  OnlineRoomState,
  OnlineSpecialModalState,
  Question,
  TurnPhase,
} from './src/types/game.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MAX_PLAYERS = 6;
const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const BOARD_SPACES: BoardSpace[] = buildBoardSpaces();

interface ServerRoom {
  code: string;
  hostClientId: string;
  difficulty: DifficultyId;
  gameState: 'LOBBY' | 'PLAYING' | 'GAME_OVER';
  players: OnlineRoomPlayer[];
  activePlayerIndex: number;
  turnPhase: TurnPhase;
  diceValue: number;
  diceLanded: boolean;
  rollId: number;
  previousPosition: number;
  targetPosition: number;
  pathTrail: number[];
  trailDirection: 'forward' | 'backward';
  activeQuestion: Question | null;
  selectedOption: number | null;
  specialModal: OnlineSpecialModalState | null;
  statusMessage: string;
  winnerId: string | null;
  reaction: OnlineReactionEvent | null;
  usedQuestionIds: Set<string>;
  usedSurpriseIds: Set<string>;
  sockets: Map<string, WebSocket>;
  timers: Set<NodeJS.Timeout>;
  botTimer: NodeJS.Timeout | null;
  lastActivityAt: number;
}

const rooms = new Map<string, ServerRoom>();

function generateRoomCode(): string {
  let code = '';
  for (let attempt = 0; attempt < 20; attempt++) {
    code = Array.from({ length: 5 }, () =>
      ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)]
    ).join('');
    if (!rooms.has(code)) return code;
  }
  return `${Date.now().toString(36).slice(-5).toUpperCase()}`;
}

function sanitizeName(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim().slice(0, 20);
  return trimmed || fallback;
}

const ALLOWED_COLOR_MAP = new Map<string, string>(
  PAWN_COLOR_OPTIONS.map((c) => [c.hex.toUpperCase(), c.hex])
);

function sanitizeColorHex(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const normalized = raw.trim().toUpperCase();
  return ALLOWED_COLOR_MAP.get(normalized) ?? fallback;
}

function clearRoomTimers(room: ServerRoom): void {
  for (const t of room.timers) {
    clearTimeout(t);
  }
  room.timers.clear();
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
}

function scheduleRoomTimer(room: ServerRoom, fn: () => void, ms: number): NodeJS.Timeout {
  const handle = setTimeout(() => {
    room.timers.delete(handle);
    fn();
  }, ms);
  room.timers.add(handle);
  return handle;
}

function serializeRoom(room: ServerRoom): OnlineRoomState {
  return {
    code: room.code,
    hostClientId: room.hostClientId,
    difficulty: room.difficulty,
    gameState: room.gameState,
    players: room.players.map((p) => ({ ...p })),
    activePlayerIndex: room.activePlayerIndex,
    turnPhase: room.turnPhase,
    diceValue: room.diceValue,
    diceLanded: room.diceLanded,
    rollId: room.rollId,
    previousPosition: room.previousPosition,
    targetPosition: room.targetPosition,
    pathTrail: [...room.pathTrail],
    trailDirection: room.trailDirection,
    activeQuestion: room.activeQuestion,
    selectedOption: room.selectedOption,
    specialModal: room.specialModal,
    statusMessage: room.statusMessage,
    winnerId: room.winnerId,
    reaction: room.reaction,
  };
}

function sendJson(ws: WebSocket | undefined, payload: unknown): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(payload));
  } catch {
    // Ignore transient closed socket write errors
  }
}

function broadcastRoom(room: ServerRoom): void {
  room.lastActivityAt = Date.now();
  const payload = JSON.stringify({ type: 'room:state', state: serializeRoom(room) });
  for (const ws of room.sockets.values()) {
    if (ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(payload);
      } catch {
        // Ignore send errors
      }
    }
  }
  scheduleBotActionIfNeeded(room);
}

function triggerReaction(room: ServerRoom, type: 'correct' | 'wrong', label: string): void {
  const key = Date.now();
  room.reaction = { key, type, label };
  scheduleRoomTimer(
    room,
    () => {
      if (room.reaction && room.reaction.key === key) {
        room.reaction = null;
        broadcastRoom(room);
      }
    },
    1150
  );
}

function advanceTurnWithSkipCheck(room: ServerRoom, fromIndex: number, prefixMessage: string): void {
  if (room.players.length === 0) return;
  const nextIndex = (fromIndex + 1) % room.players.length;
  const nextPlayer = room.players[nextIndex];

  if (nextPlayer.skipNextTurn && room.players.length > 1) {
    room.activePlayerIndex = nextIndex;
    room.turnPhase = 'SKIP_NOTICE';
    room.statusMessage = `${prefixMessage} ${nextPlayer.name} perde esta rodada por ter caído na Casa Preta.`;
    broadcastRoom(room);

    scheduleRoomTimer(
      room,
      () => {
        nextPlayer.skipNextTurn = false;
        advanceTurnWithSkipCheck(
          room,
          nextIndex,
          `${nextPlayer.name} cumpriu a rodada de espera.`
        );
      },
      1450
    );
    return;
  }

  room.activePlayerIndex = nextIndex;
  room.turnPhase = 'READY_TO_ROLL';
  room.statusMessage = `${prefixMessage} Vez de ${nextPlayer.name}.`;
  broadcastRoom(room);
}

function resolveLandingSpace(room: ServerRoom, spaceIndex: number, player: OnlineRoomPlayer): void {
  const space = BOARD_SPACES[spaceIndex];

  if (space && space.kind === 'black') {
    triggerReaction(room, 'wrong', 'Casa Preta! Perde 1 rodada');
    room.specialModal = { kind: 'black', spaceIndex, card: null };
    room.turnPhase = 'SPECIAL_EVENT';
    room.statusMessage = `${player.name} parou na Casa Preta (${spaceIndex}).`;
    broadcastRoom(room);
    return;
  }

  if (space && space.kind === 'white') {
    const card = drawSurpriseCard(room.usedSurpriseIds);
    room.usedSurpriseIds.add(card.id);
    if (card.delta > 0) {
      triggerReaction(room, 'correct', `Carta Surpresa! +${card.delta} casas`);
    } else {
      triggerReaction(room, 'wrong', `Carta Surpresa! ${card.delta} casas`);
    }
    room.specialModal = { kind: 'white', spaceIndex, card };
    room.turnPhase = 'SPECIAL_EVENT';
    room.statusMessage = `${player.name} tirou a Carta Surpresa "${card.title}".`;
    broadcastRoom(room);
    return;
  }

  const category =
    space && space.kind === 'bead' && space.category
      ? space.category
      : STANDARD_CATEGORIES[Math.floor(Math.random() * STANDARD_CATEGORIES.length)];

  const drawn = drawQuestion(category, player.difficulty, room.usedQuestionIds);
  room.usedQuestionIds.add(drawn.id);
  room.activeQuestion = drawn;
  room.selectedOption = null;
  room.turnPhase = 'ANSWERING';
  room.statusMessage = `${player.name} está respondendo a uma pergunta sobre ${
    spaceIndex === FINISH_INDEX ? 'o Céu' : `a casa ${spaceIndex}`
  }.`;
  broadcastRoom(room);
}

function performRollDice(room: ServerRoom): void {
  if (room.gameState !== 'PLAYING' || room.turnPhase !== 'READY_TO_ROLL') return;
  const currentPlayer = room.players[room.activePlayerIndex];
  if (!currentPlayer) return;

  const finalRoll = Math.floor(Math.random() * 6) + 1;
  const prevPos = currentPlayer.position;
  const nextTarget = Math.min(FINISH_INDEX, prevPos + finalRoll);

  room.rollId += 1;
  room.diceValue = finalRoll;
  room.diceLanded = false;
  room.turnPhase = 'ROLLING';
  room.previousPosition = prevPos;
  room.targetPosition = nextTarget;
  room.trailDirection = 'forward';
  room.statusMessage = `${currentPlayer.name} lançou o dado 3D sobre o tabuleiro...`;
  broadcastRoom(room);

  const stepsList: number[] = [];
  for (let pos = prevPos + 1; pos <= nextTarget; pos++) {
    stepsList.push(pos);
  }

  scheduleRoomTimer(
    room,
    () => {
      room.diceLanded = true;
      room.pathTrail = stepsList;
      room.turnPhase = 'MOVING';
      room.statusMessage = `${currentPlayer.name} tirou ${finalRoll} no dado e está andando até ${
        nextTarget === FINISH_INDEX ? 'o Céu' : `a casa ${nextTarget}`
      }.`;
      broadcastRoom(room);

      scheduleRoomTimer(
        room,
        () => {
          room.diceLanded = false;
          broadcastRoom(room);
        },
        480
      );

      stepsList.forEach((stepPos, idx) => {
        scheduleRoomTimer(
          room,
          () => {
            currentPlayer.position = stepPos;
            broadcastRoom(room);

            if (idx === stepsList.length - 1) {
              scheduleRoomTimer(
                room,
                () => {
                  resolveLandingSpace(room, nextTarget, currentPlayer);
                },
                340
              );
            }
          },
          280 + (idx + 1) * 210
        );
      });
    },
    840
  );
}

function performSelectOption(room: ServerRoom, optionIndex: number): void {
  if (
    room.gameState !== 'PLAYING' ||
    room.turnPhase !== 'ANSWERING' ||
    !room.activeQuestion ||
    room.selectedOption !== null
  ) {
    return;
  }
  if (optionIndex < 0 || optionIndex > 3) return;

  room.selectedOption = optionIndex;
  room.turnPhase = 'FEEDBACK';

  if (optionIndex === room.activeQuestion.correctIndex) {
    triggerReaction(room, 'correct', 'Acertou!');
  } else {
    triggerReaction(room, 'wrong', 'Errou! Voltando...');
  }
  broadcastRoom(room);
}

function performContinueAfterAnswer(room: ServerRoom): void {
  if (
    room.gameState !== 'PLAYING' ||
    room.turnPhase !== 'FEEDBACK' ||
    !room.activeQuestion ||
    room.selectedOption === null
  ) {
    return;
  }

  const currentPlayer = room.players[room.activePlayerIndex];
  if (!currentPlayer) return;

  const isCorrect = room.selectedOption === room.activeQuestion.correctIndex;

  if (isCorrect) {
    const newStreak = currentPlayer.streak + 1;
    currentPlayer.position = room.targetPosition;
    currentPlayer.turnsTaken += 1;
    currentPlayer.totalAnswers += 1;
    currentPlayer.correctAnswers += 1;
    currentPlayer.streak = newStreak;
    currentPlayer.bestStreak = Math.max(currentPlayer.bestStreak, newStreak);

    room.activeQuestion = null;
    room.selectedOption = null;
    room.pathTrail = [];

    if (room.targetPosition === FINISH_INDEX) {
      room.gameState = 'GAME_OVER';
      room.winnerId = currentPlayer.id;
      room.statusMessage = `${currentPlayer.name} chegou ao Céu e venceu a corrida!`;
      broadcastRoom(room);
      return;
    }

    advanceTurnWithSkipCheck(
      room,
      room.activePlayerIndex,
      `${currentPlayer.name} acertou e permaneceu na casa ${room.targetPosition}.`
    );
    return;
  }

  // Errou: retorna casa a casa até previousPosition
  room.activeQuestion = null;
  room.selectedOption = null;
  room.turnPhase = 'RETURNING';
  room.trailDirection = 'backward';

  const returnHops: number[] = [];
  for (let pos = room.targetPosition - 1; pos >= room.previousPosition; pos--) {
    returnHops.push(pos);
  }

  room.pathTrail = returnHops;
  room.statusMessage = `${currentPlayer.name} errou e está voltando para a casa ${room.previousPosition}...`;
  broadcastRoom(room);

  if (returnHops.length === 0) {
    currentPlayer.position = room.previousPosition;
    currentPlayer.turnsTaken += 1;
    currentPlayer.totalAnswers += 1;
    currentPlayer.streak = 0;
    room.pathTrail = [];
    advanceTurnWithSkipCheck(
      room,
      room.activePlayerIndex,
      `${currentPlayer.name} voltou para o Início.`
    );
    return;
  }

  returnHops.forEach((hopPos, idx) => {
    scheduleRoomTimer(
      room,
      () => {
        currentPlayer.position = hopPos;
        broadcastRoom(room);

        if (idx === returnHops.length - 1) {
          scheduleRoomTimer(
            room,
            () => {
              currentPlayer.position = room.previousPosition;
              currentPlayer.turnsTaken += 1;
              currentPlayer.totalAnswers += 1;
              currentPlayer.streak = 0;
              room.pathTrail = [];
              room.trailDirection = 'forward';
              advanceTurnWithSkipCheck(
                room,
                room.activePlayerIndex,
                `${currentPlayer.name} errou e voltou para a casa ${room.previousPosition}.`
              );
            },
            260
          );
        }
      },
      (idx + 1) * 180
    );
  });
}

function performConfirmSpecialSpace(room: ServerRoom): void {
  if (room.gameState !== 'PLAYING' || room.turnPhase !== 'SPECIAL_EVENT' || !room.specialModal) {
    return;
  }
  const currentPlayer = room.players[room.activePlayerIndex];
  if (!currentPlayer) return;

  if (room.specialModal.kind === 'black') {
    currentPlayer.turnsTaken += 1;
    currentPlayer.skipNextTurn = room.players.length > 1;
    room.specialModal = null;
    room.pathTrail = [];
    advanceTurnWithSkipCheck(
      room,
      room.activePlayerIndex,
      `${currentPlayer.name} parou na Casa Preta e perderá 1 rodada.`
    );
    return;
  }

  const card = room.specialModal.card!;
  const startPos = room.specialModal.spaceIndex;
  const endPos = Math.max(0, Math.min(TOTAL_BEADS, startPos + card.delta));
  room.specialModal = null;

  if (endPos === startPos) {
    currentPlayer.turnsTaken += 1;
    room.pathTrail = [];
    advanceTurnWithSkipCheck(
      room,
      room.activePlayerIndex,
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

  room.turnPhase = 'SURPRISE_MOVING';
  room.trailDirection = direction > 0 ? 'forward' : 'backward';
  room.pathTrail = hops;
  room.statusMessage = `${currentPlayer.name} tirou "${card.title}" e está ${
    direction > 0 ? 'avançando' : 'voltando'
  } ${hops.length} casinhas...`;
  broadcastRoom(room);

  hops.forEach((hopPos, idx) => {
    scheduleRoomTimer(
      room,
      () => {
        currentPlayer.position = hopPos;
        broadcastRoom(room);

        if (idx === hops.length - 1) {
          scheduleRoomTimer(
            room,
            () => {
              currentPlayer.position = endPos;
              currentPlayer.turnsTaken += 1;
              room.pathTrail = [];
              room.trailDirection = 'forward';
              advanceTurnWithSkipCheck(
                room,
                room.activePlayerIndex,
                `${currentPlayer.name} tirou "${card.title}" e foi para a casa ${endPos}.`
              );
            },
            260
          );
        }
      },
      (idx + 1) * 190
    );
  });
}

function scheduleBotActionIfNeeded(room: ServerRoom): void {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  if (room.gameState !== 'PLAYING') return;
  const currentPlayer = room.players[room.activePlayerIndex];
  if (!currentPlayer || !currentPlayer.isBot) return;

  if (room.turnPhase === 'READY_TO_ROLL') {
    room.botTimer = setTimeout(() => {
      room.botTimer = null;
      performRollDice(room);
    }, 750);
  } else if (room.turnPhase === 'ANSWERING' && room.activeQuestion && room.selectedOption === null) {
    const q = room.activeQuestion;
    room.botTimer = setTimeout(() => {
      room.botTimer = null;
      const botAccuracy =
        currentPlayer.difficulty === 'criancas'
          ? 0.55
          : currentPlayer.difficulty === 'discipulos'
          ? 0.72
          : 0.86;
      const willHit = Math.random() < botAccuracy;
      let chosen: number = q.correctIndex;
      if (!willHit) {
        const wrongs = [0, 1, 2, 3].filter((i) => i !== q.correctIndex);
        chosen = wrongs[Math.floor(Math.random() * wrongs.length)];
      }
      performSelectOption(room, chosen);
    }, 1150);
  } else if (room.turnPhase === 'FEEDBACK') {
    room.botTimer = setTimeout(() => {
      room.botTimer = null;
      performContinueAfterAnswer(room);
    }, 1550);
  } else if (room.turnPhase === 'SPECIAL_EVENT' && room.specialModal) {
    room.botTimer = setTimeout(() => {
      room.botTimer = null;
      performConfirmSpecialSpace(room);
    }, 1650);
  }
}

function resetPlayersForNewMatch(room: ServerRoom): void {
  clearRoomTimers(room);
  room.usedQuestionIds.clear();
  room.usedSurpriseIds.clear();
  room.players.forEach((p, idx) => {
    const preset = PLAYER_PRESETS[idx % PLAYER_PRESETS.length];
    p.colorHex = sanitizeColorHex(p.colorHex, preset.colorHex);
    p.tokenShape = preset.tokenShape;
    p.difficulty = room.difficulty;
    p.position = 0;
    p.correctAnswers = 0;
    p.totalAnswers = 0;
    p.streak = 0;
    p.bestStreak = 0;
    p.turnsTaken = 0;
    p.skipNextTurn = false;
  });
  room.activePlayerIndex = 0;
  room.turnPhase = 'READY_TO_ROLL';
  room.diceValue = 1;
  room.diceLanded = false;
  room.rollId = 0;
  room.previousPosition = 0;
  room.targetPosition = 0;
  room.pathTrail = [];
  room.trailDirection = 'forward';
  room.activeQuestion = null;
  room.selectedOption = null;
  room.specialModal = null;
  room.winnerId = null;
  room.reaction = null;
  room.gameState = 'PLAYING';
  room.statusMessage = `Vez de ${room.players[0]?.name ?? 'Jogador 1'}. Clique no dado 3D ou no pino para jogar.`;
}

function reassignPlayerPresets(room: ServerRoom): void {
  room.players.forEach((p, idx) => {
    const preset = PLAYER_PRESETS[idx % PLAYER_PRESETS.length];
    p.id = `net-${idx}`;
    p.colorHex = sanitizeColorHex(p.colorHex, preset.colorHex);
    p.tokenShape = preset.tokenShape;
  });
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  interface TrackedSocket extends WebSocket {
    isAlive?: boolean;
    clientId?: string;
    roomCode?: string;
  }

  const heartbeat = setInterval(() => {
    wss.clients.forEach((client) => {
      const sock = client as TrackedSocket;
      if (sock.isAlive === false) {
        sock.terminate();
        return;
      }
      sock.isAlive = false;
      sock.ping();
    });
  }, 25000);

  // Limpa salas vazias/inativas após 45 minutos
  const roomGc = setInterval(() => {
    const cutoff = Date.now() - 45 * 60 * 1000;
    for (const [code, room] of rooms.entries()) {
      const hasOpenSocket = Array.from(room.sockets.values()).some(
        (ws) => ws.readyState === WebSocket.OPEN
      );
      if (!hasOpenSocket && room.lastActivityAt < cutoff) {
        clearRoomTimers(room);
        rooms.delete(code);
      }
    }
  }, 5 * 60 * 1000);

  wss.on('close', () => {
    clearInterval(heartbeat);
    clearInterval(roomGc);
  });

  wss.on('connection', (rawSocket: WebSocket) => {
    const ws = rawSocket as TrackedSocket;
    ws.isAlive = true;
    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', (rawData) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(rawData.toString()) as Record<string, unknown>;
      } catch {
        sendJson(ws, { type: 'room:error', message: 'Mensagem inválida.' });
        return;
      }

      const type = String(msg.type || '');
      const clientId = typeof msg.clientId === 'string' ? msg.clientId.trim() : '';
      const roomCode = typeof msg.roomCode === 'string' ? msg.roomCode.trim().toUpperCase() : '';

      if (!clientId) {
        sendJson(ws, { type: 'room:error', message: 'Identificador de conexão ausente.' });
        return;
      }

      ws.clientId = clientId;

      if (type === 'room:create') {
        const diffRaw = msg.difficulty;
        const difficulty: DifficultyId =
          diffRaw === 'criancas' || diffRaw === 'discipulos' || diffRaw === 'mestres'
            ? diffRaw
            : 'discipulos';
        const code = generateRoomCode();
        const preset = PLAYER_PRESETS[0];
        const hostName = sanitizeName(msg.playerName, preset.defaultName);
        const hostColor = sanitizeColorHex(msg.colorHex, preset.colorHex);

        const room: ServerRoom = {
          code,
          hostClientId: clientId,
          difficulty,
          gameState: 'LOBBY',
          players: [
            {
              id: 'net-0',
              clientId,
              name: hostName,
              isBot: false,
              connected: true,
              difficulty,
              colorHex: hostColor,
              tokenShape: preset.tokenShape,
              position: 0,
              correctAnswers: 0,
              totalAnswers: 0,
              streak: 0,
              bestStreak: 0,
              turnsTaken: 0,
              skipNextTurn: false,
            },
          ],
          activePlayerIndex: 0,
          turnPhase: 'READY_TO_ROLL',
          diceValue: 1,
          diceLanded: false,
          rollId: 0,
          previousPosition: 0,
          targetPosition: 0,
          pathTrail: [],
          trailDirection: 'forward',
          activeQuestion: null,
          selectedOption: null,
          specialModal: null,
          statusMessage: `Sala ${code} criada. Aguardando participantes.`,
          winnerId: null,
          reaction: null,
          usedQuestionIds: new Set(),
          usedSurpriseIds: new Set(),
          sockets: new Map([[clientId, ws]]),
          timers: new Set(),
          botTimer: null,
          lastActivityAt: Date.now(),
        };

        rooms.set(code, room);
        ws.roomCode = code;
        broadcastRoom(room);
        return;
      }

      if (type === 'room:join') {
        const room = rooms.get(roomCode);
        if (!room) {
          sendJson(ws, {
            type: 'room:error',
            message: `Sala "${roomCode}" não encontrada. Confira o código.`,
          });
          return;
        }

        const existing = room.players.find((p) => p.clientId === clientId && !p.isBot);
        if (existing) {
          existing.connected = true;
          if (typeof msg.playerName === 'string' && msg.playerName.trim() && room.gameState === 'LOBBY') {
            existing.name = sanitizeName(msg.playerName, existing.name);
          }
          if (typeof msg.colorHex === 'string' && room.gameState === 'LOBBY') {
            existing.colorHex = sanitizeColorHex(msg.colorHex, existing.colorHex);
          }
          room.sockets.set(clientId, ws);
          ws.roomCode = room.code;
          broadcastRoom(room);
          return;
        }

        if (room.gameState !== 'LOBBY') {
          sendJson(ws, {
            type: 'room:error',
            message: 'Esta corrida já está em andamento. Peça ao anfitrião para voltar à sala.',
          });
          return;
        }

        if (room.players.length >= MAX_PLAYERS) {
          sendJson(ws, {
            type: 'room:error',
            message: 'Esta sala já atingiu o limite de 6 participantes.',
          });
          return;
        }

        const seatIdx = room.players.length;
        const preset = PLAYER_PRESETS[seatIdx % PLAYER_PRESETS.length];
        const joinedName = sanitizeName(msg.playerName, preset.defaultName);
        const usedColors = new Set(room.players.map((p) => p.colorHex.toUpperCase()));
        const fallbackColor =
          PAWN_COLOR_OPTIONS.find((c) => !usedColors.has(c.hex.toUpperCase()))?.hex ??
          preset.colorHex;
        const joinedColor = sanitizeColorHex(msg.colorHex, fallbackColor);

        room.players.push({
          id: `net-${seatIdx}`,
          clientId,
          name: joinedName,
          isBot: false,
          connected: true,
          difficulty: room.difficulty,
          colorHex: joinedColor,
          tokenShape: preset.tokenShape,
          position: 0,
          correctAnswers: 0,
          totalAnswers: 0,
          streak: 0,
          bestStreak: 0,
          turnsTaken: 0,
          skipNextTurn: false,
        });
        room.sockets.set(clientId, ws);
        ws.roomCode = room.code;
        room.statusMessage = `${joinedName} entrou na sala ${room.code}.`;
        broadcastRoom(room);
        return;
      }

      const room = rooms.get(roomCode);
      if (!room) {
        sendJson(ws, { type: 'room:error', message: 'Sala não encontrada ou encerrada.' });
        return;
      }

      // Garante vínculo atualizado do socket
      room.sockets.set(clientId, ws);
      ws.roomCode = room.code;

      if (type === 'room:leave') {
        room.sockets.delete(clientId);
        ws.roomCode = undefined;

        if (room.gameState === 'LOBBY') {
          room.players = room.players.filter((p) => p.clientId !== clientId);
          const nextHuman = room.players.find((p) => !p.isBot);
          if (!nextHuman) {
            clearRoomTimers(room);
            rooms.delete(room.code);
            sendJson(ws, { type: 'room:left' });
            return;
          }
          if (room.hostClientId === clientId) {
            room.hostClientId = nextHuman.clientId;
          }
          reassignPlayerPresets(room);
          broadcastRoom(room);
        } else {
          const leaving = room.players.find((p) => p.clientId === clientId);
          if (leaving) leaving.connected = false;
          if (room.hostClientId === clientId) {
            const nextConnectedHuman = room.players.find((p) => !p.isBot && p.connected);
            if (nextConnectedHuman) room.hostClientId = nextConnectedHuman.clientId;
          }
          broadcastRoom(room);
        }
        sendJson(ws, { type: 'room:left' });
        return;
      }

      if (type === 'room:set_difficulty') {
        if (room.hostClientId !== clientId || room.gameState !== 'LOBBY') return;
        const diffRaw = msg.difficulty;
        if (diffRaw === 'criancas' || diffRaw === 'discipulos' || diffRaw === 'mestres') {
          room.difficulty = diffRaw;
          room.players.forEach((p) => {
            p.difficulty = diffRaw;
          });
          broadcastRoom(room);
        }
        return;
      }

      if (type === 'room:set_color') {
        if (room.gameState !== 'LOBBY') return;
        const player = room.players.find((p) => p.clientId === clientId && !p.isBot);
        if (!player) return;
        player.colorHex = sanitizeColorHex(msg.colorHex, player.colorHex);
        broadcastRoom(room);
        return;
      }

      if (type === 'room:add_bot') {
        if (room.hostClientId !== clientId || room.gameState !== 'LOBBY') return;
        if (room.players.length >= MAX_PLAYERS) return;
        const seatIdx = room.players.length;
        const preset = PLAYER_PRESETS[seatIdx % PLAYER_PRESETS.length];
        room.players.push({
          id: `net-${seatIdx}`,
          clientId: `bot-${Date.now()}-${seatIdx}`,
          name: preset.botDefaultName,
          isBot: true,
          connected: true,
          difficulty: room.difficulty,
          colorHex: preset.colorHex,
          tokenShape: preset.tokenShape,
          position: 0,
          correctAnswers: 0,
          totalAnswers: 0,
          streak: 0,
          bestStreak: 0,
          turnsTaken: 0,
          skipNextTurn: false,
        });
        broadcastRoom(room);
        return;
      }

      if (type === 'room:remove_player') {
        if (room.hostClientId !== clientId || room.gameState !== 'LOBBY') return;
        const targetId = typeof msg.playerId === 'string' ? msg.playerId : '';
        const target = room.players.find((p) => p.id === targetId);
        if (!target || target.clientId === room.hostClientId) return;
        room.players = room.players.filter((p) => p.id !== targetId);
        const removedWs = room.sockets.get(target.clientId);
        if (removedWs) {
          room.sockets.delete(target.clientId);
          sendJson(removedWs, { type: 'room:left' });
          sendJson(removedWs, {
            type: 'room:error',
            message: 'Você foi removido da sala pelo anfitrião.',
          });
        }
        reassignPlayerPresets(room);
        broadcastRoom(room);
        return;
      }

      if (type === 'room:start') {
        if (room.hostClientId !== clientId || room.gameState !== 'LOBBY') return;
        if (room.players.length < 2) {
          sendJson(ws, {
            type: 'room:error',
            message: 'São necessários pelo menos 2 participantes para iniciar em rede.',
          });
          return;
        }
        resetPlayersForNewMatch(room);
        broadcastRoom(room);
        return;
      }

      if (type === 'game:rematch') {
        if (room.hostClientId !== clientId) return;
        resetPlayersForNewMatch(room);
        broadcastRoom(room);
        return;
      }

      if (type === 'game:back_to_lobby') {
        if (room.hostClientId !== clientId) return;
        clearRoomTimers(room);
        room.gameState = 'LOBBY';
        room.activeQuestion = null;
        room.selectedOption = null;
        room.specialModal = null;
        room.pathTrail = [];
        room.winnerId = null;
        room.reaction = null;
        room.players.forEach((p) => {
          p.position = 0;
          p.correctAnswers = 0;
          p.totalAnswers = 0;
          p.streak = 0;
          p.bestStreak = 0;
          p.turnsTaken = 0;
          p.skipNextTurn = false;
        });
        room.statusMessage = `Sala ${room.code} pronta para nova corrida.`;
        broadcastRoom(room);
        return;
      }

      if (type === 'game:skip_disconnected') {
        if (room.hostClientId !== clientId || room.gameState !== 'PLAYING') return;
        const active = room.players[room.activePlayerIndex];
        if (!active || active.connected || active.isBot) return;
        clearRoomTimers(room);
        room.activeQuestion = null;
        room.selectedOption = null;
        room.specialModal = null;
        room.pathTrail = [];
        room.diceLanded = false;
        advanceTurnWithSkipCheck(
          room,
          room.activePlayerIndex,
          `Vez de ${active.name} pulada (desconectado).`
        );
        return;
      }

      // Ações de turno: apenas o jogador da vez pode executar
      const activePlayer = room.players[room.activePlayerIndex];
      if (!activePlayer || activePlayer.isBot || activePlayer.clientId !== clientId) {
        return;
      }

      if (type === 'game:roll') {
        performRollDice(room);
      } else if (type === 'game:answer') {
        const optionIndex = typeof msg.optionIndex === 'number' ? msg.optionIndex : -1;
        performSelectOption(room, optionIndex);
      } else if (type === 'game:continue') {
        performContinueAfterAnswer(room);
      } else if (type === 'game:confirm_special') {
        performConfirmSpecialSpace(room);
      }
    });

    ws.on('close', () => {
      if (!ws.roomCode || !ws.clientId) return;
      const room = rooms.get(ws.roomCode);
      if (!room) return;
      if (room.sockets.get(ws.clientId) === ws) {
        room.sockets.delete(ws.clientId);
      }
      const player = room.players.find((p) => p.clientId === ws.clientId);
      if (player && !player.isBot) {
        player.connected = false;
        if (room.hostClientId === ws.clientId) {
          const nextConnected = room.players.find((p) => !p.isBot && p.connected);
          if (nextConnected) {
            room.hostClientId = nextConnected.clientId;
          }
        }
        broadcastRoom(room);
      }
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    const hasDist = fs.existsSync(path.resolve(__dirname, 'dist/index.html'));
    console.log(
      `Jornada Bíblica server listening on http://0.0.0.0:${PORT} (${
        process.env.NODE_ENV === 'production' ? (hasDist ? 'prod' : 'prod-nodist') : 'dev'
      })`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
