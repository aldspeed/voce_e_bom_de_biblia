import { useCallback, useEffect, useRef, useState } from 'react';
import { DifficultyId, OnlineRoomState } from '../types/game';

export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'reconnecting';

function getOrCreateClientId(): string {
  try {
    const existing = window.sessionStorage.getItem('jb_client_id');
    if (existing) return existing;
    const created =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `jb-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    window.sessionStorage.setItem('jb_client_id', created);
    return created;
  } catch {
    return `jb-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }
}

export function useOnlineRoom() {
  const [clientId] = useState<string>(() => getOrCreateClientId());
  const [room, setRoom] = useState<OnlineRoomState | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const pendingMsgsRef = useRef<Record<string, unknown>[]>([]);
  const roomRef = useRef<OnlineRoomState | null>(null);
  const playerNameRef = useRef<string>('Jogador');
  const reconnectTimerRef = useRef<number | null>(null);
  const intentionalLeaveRef = useRef<boolean>(false);

  roomRef.current = room;

  const clearReconnectTimer = () => {
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  };

  const connectSocket = useCallback(() => {
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    intentionalLeaveRef.current = false;
    setStatus(roomRef.current ? 'reconnecting' : 'connecting');

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      setStatus('connected');
      setError(null);

      // Re-sincroniza automaticamente se o jogador já estava em uma sala
      if (roomRef.current && pendingMsgsRef.current.length === 0) {
        ws.send(
          JSON.stringify({
            type: 'room:join',
            clientId,
            roomCode: roomRef.current.code,
            playerName: playerNameRef.current,
          })
        );
      }

      while (pendingMsgsRef.current.length > 0 && ws.readyState === WebSocket.OPEN) {
        const next = pendingMsgsRef.current.shift();
        if (next) ws.send(JSON.stringify(next));
      }
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(String(event.data)) as {
          type: string;
          state?: OnlineRoomState;
          message?: string;
        };

        if (data.type === 'room:state' && data.state) {
          setRoom(data.state);
          setError(null);
        } else if (data.type === 'room:left') {
          setRoom(null);
        } else if (data.type === 'room:error' && data.message) {
          setError(data.message);
        }
      } catch {
        // Ignore malformed server payload
      }
    };

    ws.onerror = () => {
      setError('Não foi possível conectar ao servidor da partida em rede.');
    };

    ws.onclose = () => {
      if (wsRef.current === ws) {
        wsRef.current = null;
      }
      if (!intentionalLeaveRef.current && roomRef.current) {
        setStatus('reconnecting');
        clearReconnectTimer();
        reconnectTimerRef.current = window.setTimeout(() => {
          connectSocket();
        }, 1600);
      } else {
        setStatus('idle');
      }
    };
  }, [clientId]);

  useEffect(() => {
    return () => {
      intentionalLeaveRef.current = true;
      clearReconnectTimer();
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, []);

  const sendMessage = useCallback(
    (payload: Record<string, unknown>) => {
      const fullPayload = {
        ...payload,
        clientId,
        roomCode: (payload.roomCode as string | undefined) ?? roomRef.current?.code,
      };
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(fullPayload));
      } else {
        pendingMsgsRef.current.push(fullPayload);
        connectSocket();
      }
    },
    [clientId, connectSocket]
  );

  const createRoom = useCallback(
    (playerName: string, difficulty: DifficultyId, colorHex?: string) => {
      setError(null);
      playerNameRef.current = playerName.trim() || 'Jogador 1';
      sendMessage({
        type: 'room:create',
        playerName: playerNameRef.current,
        difficulty,
        colorHex,
      });
    },
    [sendMessage]
  );

  const joinRoom = useCallback(
    (roomCode: string, playerName: string, colorHex?: string) => {
      const cleanCode = roomCode.trim().toUpperCase();
      if (cleanCode.length < 4) {
        setError('Informe o código de 5 letras/números da sala.');
        return;
      }
      setError(null);
      playerNameRef.current = playerName.trim() || 'Jogador';
      sendMessage({
        type: 'room:join',
        roomCode: cleanCode,
        playerName: playerNameRef.current,
        colorHex,
      });
    },
    [sendMessage]
  );

  const leaveRoom = useCallback(() => {
    intentionalLeaveRef.current = true;
    clearReconnectTimer();
    const code = roomRef.current?.code;
    if (code && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({ type: 'room:leave', clientId, roomCode: code })
      );
    }
    setRoom(null);
    setError(null);
    setStatus('idle');
  }, [clientId]);

  const setDifficulty = useCallback(
    (difficulty: DifficultyId) => sendMessage({ type: 'room:set_difficulty', difficulty }),
    [sendMessage]
  );

  const setColor = useCallback(
    (colorHex: string) => sendMessage({ type: 'room:set_color', colorHex }),
    [sendMessage]
  );

  const removePlayer = useCallback(
    (playerId: string) => sendMessage({ type: 'room:remove_player', playerId }),
    [sendMessage]
  );

  const startMatch = useCallback(() => sendMessage({ type: 'room:start' }), [sendMessage]);
  const rollDice = useCallback(() => sendMessage({ type: 'game:roll' }), [sendMessage]);
  const selectOption = useCallback(
    (optionIndex: number) => sendMessage({ type: 'game:answer', optionIndex }),
    [sendMessage]
  );
  const continueAfterAnswer = useCallback(
    () => sendMessage({ type: 'game:continue' }),
    [sendMessage]
  );
  const confirmSpecial = useCallback(
    () => sendMessage({ type: 'game:confirm_special' }),
    [sendMessage]
  );
  const skipDisconnectedTurn = useCallback(
    () => sendMessage({ type: 'game:skip_disconnected' }),
    [sendMessage]
  );
  const rematch = useCallback(() => sendMessage({ type: 'game:rematch' }), [sendMessage]);
  const backToLobby = useCallback(() => sendMessage({ type: 'game:back_to_lobby' }), [sendMessage]);

  return {
    clientId,
    room,
    status,
    error,
    clearError: () => setError(null),
    createRoom,
    joinRoom,
    leaveRoom,
    setDifficulty,
    setColor,
    removePlayer,
    startMatch,
    rollDice,
    selectOption,
    continueAfterAnswer,
    confirmSpecial,
    skipDisconnectedTurn,
    rematch,
    backToLobby,
  };
}
