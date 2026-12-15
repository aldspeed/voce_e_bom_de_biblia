import { ReactNode, useState } from 'react';
import { Flag, Pause, Play, Sparkles } from 'lucide-react';
import { CATEGORIES, FINISH_INDEX, TOTAL_BEADS } from '../data/categories';
import { BoardSpace, Player } from '../types/game';
import { BoardDiceOverlay } from './Dice3D';
import { TokenIcon } from './TokenIcon';

const WOOD_BACKDROP_SRC = '/src/assets/images/tabletop_wood_backdrop_1797177745775.jpg';
const LANDSCAPE_BACKDROP_SRC = '/src/assets/images/cartoon_board_landscape_1797181258634.jpg';
const START_EMBLEM_SRC = '/src/assets/images/cartoon_start_emblem_1797181258754.jpg';
const HEAVEN_EMBLEM_SRC = '/src/assets/images/cartoon_heaven_emblem_1797181259361.jpg';
const BOARD_LOGO_SRC = '/assets/logo-atos.png';

interface RaceBoardProps {
  spaces: BoardSpace[];
  players: Player[];
  activePlayerIndex: number;
  highlightedSpace: number | null;
  pathTrail: number[];
  trailDirection: 'forward' | 'backward';
  canRoll: boolean;
  isPlaying: boolean;
  isRemoteTurn?: boolean;
  diceValue: number;
  diceRolling: boolean;
  diceLanded: boolean;
  rollId: number;
  fullScreenMode?: boolean;
  boardOverlay?: ReactNode;
  onRollFromBoard: () => void;
}

interface Coord {
  x: number;
  y: number;
}

interface GomoTileGeometry {
  center: Coord;
  pathD: string;
  innerPathD: string;
}

// Dimensões exatas (1200x896) da imagem de fundo para alinhamento 1:1
const VIEW_W = 1200;
const VIEW_H = 896;

const START_COORD: Coord = { x: 222, y: 696 }; // 0: Início (Praça da Vila)
const FINISH_COORD: Coord = { x: 1072, y: 136 }; // 73: Céu (Portão do Castelo)

/**
 * Os 4 trechos contínuos de estrada (1..72), deixando as 3 pontes de madeira
 * totalmente livres sem casinhas por cima e cobrindo 100% da trilha bege original.
 */
const ROAD_RUNS: Coord[][] = [
  // Trecho 1 (1..10): saída da vila até a cabeceira da ponte inferior
  [
    { x: 266, y: 726 }, // 1
    { x: 306, y: 742 }, // 2
    { x: 344, y: 746 }, // 3
    { x: 382, y: 740 }, // 4
    { x: 418, y: 721 }, // 5
    { x: 455, y: 699 }, // 6
    { x: 495, y: 686 }, // 7
    { x: 536, y: 691 }, // 8
    { x: 576, y: 693 }, // 9
    { x: 612, y: 684 }, // 10
  ],
  // Trecho 2 (11..31): após a ponte inferior até a cabeceira da ponte do meio
  [
    { x: 708, y: 709 }, // 11
    { x: 748, y: 736 }, // 12
    { x: 790, y: 754 }, // 13
    { x: 832, y: 762 }, // 14
    { x: 876, y: 763 }, // 15
    { x: 920, y: 757 }, // 16
    { x: 962, y: 743 }, // 17
    { x: 1000, y: 720 }, // 18
    { x: 1035, y: 688 }, // 19
    { x: 1061, y: 648 }, // 20
    { x: 1070, y: 604 }, // 21
    { x: 1053, y: 562 }, // 22
    { x: 1018, y: 534 }, // 23
    { x: 976, y: 516 }, // 24
    { x: 930, y: 519 }, // 25
    { x: 884, y: 525 }, // 26
    { x: 840, y: 530 }, // 27
    { x: 794, y: 529 }, // 28
    { x: 746, y: 522 }, // 29
    { x: 698, y: 503 }, // 30
    { x: 642, y: 496 }, // 31
  ],
  // Trecho 3 (32..56): após a ponte do meio até a cabeceira da ponte superior
  [
    { x: 558, y: 545 }, // 32
    { x: 534, y: 560 }, // 33
    { x: 498, y: 569 }, // 34
    { x: 458, y: 576 }, // 35
    { x: 414, y: 574 }, // 36
    { x: 368, y: 570 }, // 37
    { x: 322, y: 566 }, // 38
    { x: 276, y: 559 }, // 39
    { x: 232, y: 546 }, // 40
    { x: 190, y: 524 }, // 41
    { x: 162, y: 488 }, // 42
    { x: 160, y: 444 }, // 43
    { x: 180, y: 404 }, // 44
    { x: 204, y: 368 }, // 45
    { x: 212, y: 330 }, // 46
    { x: 196, y: 294 }, // 47
    { x: 184, y: 252 }, // 48
    { x: 198, y: 212 }, // 49
    { x: 234, y: 186 }, // 50
    { x: 272, y: 174 }, // 51
    { x: 312, y: 174 }, // 52
    { x: 352, y: 184 }, // 53
    { x: 392, y: 200 }, // 54
    { x: 426, y: 214 }, // 55
    { x: 454, y: 224 }, // 56
  ],
  // Trecho 4 (57..72): após a ponte superior até o alto da escadaria do castelo
  [
    { x: 532, y: 276 }, // 57
    { x: 574, y: 298 }, // 58
    { x: 616, y: 308 }, // 59
    { x: 658, y: 313 }, // 60
    { x: 702, y: 313 }, // 61
    { x: 746, y: 305 }, // 62
    { x: 788, y: 296 }, // 63
    { x: 832, y: 298 }, // 64
    { x: 874, y: 318 }, // 65
    { x: 918, y: 326 }, // 66
    { x: 960, y: 324 }, // 67
    { x: 996, y: 302 }, // 68
    { x: 1018, y: 270 }, // 69
    { x: 1014, y: 236 }, // 70
    { x: 1024, y: 204 }, // 71
    { x: 1042, y: 178 }, // 72
  ],
];

function unitVec(dx: number, dy: number): Coord {
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len };
}

function avgTangent(a: Coord, b: Coord, c: Coord): Coord {
  const t1 = unitVec(b.x - a.x, b.y - a.y);
  const t2 = unitVec(c.x - b.x, c.y - b.y);
  return unitVec(t1.x + t2.x, t1.y + t2.y);
}

function moveToward(from: Coord, to: Coord, distPx: number): Coord {
  const u = unitVec(to.x - from.x, to.y - from.y);
  return { x: from.x + u.x * distPx, y: from.y + u.y * distPx };
}

function buildRoundedQuadPath(pts: [Coord, Coord, Coord, Coord], radius = 5): string {
  const segments: string[] = [];
  for (let i = 0; i < 4; i++) {
    const prev = pts[(i + 3) % 4];
    const curr = pts[i];
    const next = pts[(i + 1) % 4];
    const d1 = Math.min(radius, Math.hypot(prev.x - curr.x, prev.y - curr.y) * 0.36);
    const d2 = Math.min(radius, Math.hypot(next.x - curr.x, next.y - curr.y) * 0.36);
    const startPt = moveToward(curr, prev, d1);
    const endPt = moveToward(curr, next, d2);
    if (i === 0) {
      segments.push(`M ${startPt.x.toFixed(1)} ${startPt.y.toFixed(1)}`);
    } else {
      segments.push(`L ${startPt.x.toFixed(1)} ${startPt.y.toFixed(1)}`);
    }
    segments.push(`Q ${curr.x.toFixed(1)} ${curr.y.toFixed(1)} ${endPt.x.toFixed(1)} ${endPt.y.toFixed(1)}`);
  }
  segments.push('Z');
  return segments.join(' ');
}

function insetQuad(pts: [Coord, Coord, Coord, Coord], insetPx: number): [Coord, Coord, Coord, Coord] {
  const cx = (pts[0].x + pts[1].x + pts[2].x + pts[3].x) / 4;
  const cy = (pts[0].y + pts[1].y + pts[2].y + pts[3].y) / 4;
  return pts.map((p) => moveToward(p, { x: cx, y: cy }, insetPx)) as [Coord, Coord, Coord, Coord];
}

function runToPathD(pts: Coord[]): string {
  return pts
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
}

function adjustHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, v));
  const r = clamp(((num >> 16) & 255) + amount);
  const g = clamp(((num >> 8) & 255) + amount);
  const b = clamp((num & 255) + amount);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

// Leito escuro contínuo sob os gomos para esconder 100% da trilha bege do mapa de fundo
const ROAD_BED_PATHS: Array<{ d: string; width: number }> = [
  { d: runToPathD(ROAD_RUNS[0]), width: 51 },
  { d: runToPathD(ROAD_RUNS[1]), width: 51 },
  { d: runToPathD(ROAD_RUNS[2]), width: 51 },
  { d: runToPathD(ROAD_RUNS[3].slice(0, 12)), width: 51 },
  { d: runToPathD(ROAD_RUNS[3].slice(11)), width: 39 },
];

const GOMO_TILES: GomoTileGeometry[] = (() => {
  const tiles: GomoTileGeometry[] = new Array(FINISH_INDEX + 1);
  tiles[0] = { center: START_COORD, pathD: '', innerPathD: '' };
  tiles[FINISH_INDEX] = { center: FINISH_COORD, pathD: '', innerPathD: '' };

  let spaceIndex = 1;
  for (let r = 0; r < ROAD_RUNS.length; r++) {
    const run = ROAD_RUNS[r];
    for (let j = 0; j < run.length; j++) {
      const C = run[j];
      const hw = r === 3 && j >= run.length - 4 ? 18 : 23.5;

      let Bprev: Coord;
      let Nprev: Coord;
      if (j === 0) {
        const t = unitVec(run[1].x - C.x, run[1].y - C.y);
        const backStep = r === 0 ? 22 : r === 1 ? 15 : r === 2 ? 22 : 22;
        Bprev = { x: C.x - backStep * t.x, y: C.y - backStep * t.y };
        Nprev = { x: -t.y, y: t.x };
      } else {
        const P = run[j - 1];
        const t1 = unitVec(C.x - P.x, C.y - P.y);
        Bprev = { x: (P.x + C.x) / 2 + 1.3 * t1.x, y: (P.y + C.y) / 2 + 1.3 * t1.y };
        const tA = j >= 2 ? avgTangent(run[j - 2], P, C) : t1;
        const tB = j + 1 < run.length ? avgTangent(P, C, run[j + 1]) : t1;
        const t = unitVec(tA.x + tB.x, tA.y + tB.y);
        Nprev = { x: -t.y, y: t.x };
      }

      let Bnext: Coord;
      let Nnext: Coord;
      if (j === run.length - 1) {
        const P = run[j - 1];
        const t = unitVec(C.x - P.x, C.y - P.y);
        const fwdStep = r === 0 ? 15 : r === 1 ? 28 : r === 2 ? 18 : 17;
        Bnext = { x: C.x + fwdStep * t.x, y: C.y + fwdStep * t.y };
        Nnext = { x: -t.y, y: t.x };
      } else {
        const N = run[j + 1];
        const t2 = unitVec(N.x - C.x, N.y - C.y);
        Bnext = { x: (C.x + N.x) / 2 - 1.3 * t2.x, y: (C.y + N.y) / 2 - 1.3 * t2.y };
        const tA = j >= 1 ? avgTangent(run[j - 1], C, N) : t2;
        const tB = j + 2 < run.length ? avgTangent(C, N, run[j + 2]) : t2;
        const t = unitVec(tA.x + tB.x, tA.y + tB.y);
        Nnext = { x: -t.y, y: t.x };
      }

      const quad: [Coord, Coord, Coord, Coord] = [
        { x: Bprev.x + hw * Nprev.x, y: Bprev.y + hw * Nprev.y },
        { x: Bnext.x + hw * Nnext.x, y: Bnext.y + hw * Nnext.y },
        { x: Bnext.x - hw * Nnext.x, y: Bnext.y - hw * Nnext.y },
        { x: Bprev.x - hw * Nprev.x, y: Bprev.y - hw * Nprev.y },
      ];

      const center: Coord = {
        x: (quad[0].x + quad[1].x + quad[2].x + quad[3].x) / 4,
        y: (quad[0].y + quad[1].y + quad[2].y + quad[3].y) / 4,
      };

      tiles[spaceIndex] = {
        center,
        pathD: buildRoundedQuadPath(quad, 5),
        innerPathD: buildRoundedQuadPath(insetQuad(quad, 3.2), 3),
      };
      spaceIndex++;
    }
  }

  return tiles;
})();

function getSpaceCenter(index: number): Coord {
  return (GOMO_TILES[index] ?? GOMO_TILES[0]).center;
}

function describeSpace(space: BoardSpace): { title: string; detail: string; accent: string } {
  if (space.kind === 'start') {
    return {
      title: 'Início da Aventura',
      detail: 'Vila de partida no início do caminho. Todos os corredores saem daqui!',
      accent: '#2563EB',
    };
  }
  if (space.kind === 'finish') {
    return {
      title: 'Céu · Castelo da Chegada',
      detail: 'Suba a escadaria colorida e acerte a pergunta final aqui para vencer!',
      accent: '#D97706',
    };
  }
  if (space.kind === 'black') {
    return {
      title: `Casa ${space.index} · Casa Preta`,
      detail: 'Pausa na jornada: quem cair aqui fica 1 rodada descansando.',
      accent: '#1E293B',
    };
  }
  if (space.kind === 'white') {
    return {
      title: `Casa ${space.index} · Casa Branca (Carta Surpresa)`,
      detail: 'Puxe uma carta divertida com incentivo para avançar ou um toque amigo para voltar.',
      accent: '#475569',
    };
  }
  const cat = CATEGORIES[space.category!];
  return {
    title: `Casa ${space.index} · ${cat.name}`,
    detail: cat.description,
    accent: cat.colorHex,
  };
}

function getMultiPawnOffsets(count: number): Array<{ dx: number; dy: number }> {
  if (count <= 1) return [{ dx: 0, dy: 4 }];
  if (count === 2) {
    return [
      { dx: -14, dy: -2 },
      { dx: 14, dy: 7 },
    ];
  }
  if (count === 3) {
    return [
      { dx: -15, dy: -4 },
      { dx: 15, dy: -2 },
      { dx: 0, dy: 10 },
    ];
  }
  if (count === 4) {
    return [
      { dx: -15, dy: -6 },
      { dx: 15, dy: -4 },
      { dx: -13, dy: 10 },
      { dx: 15, dy: 12 },
    ];
  }
  if (count === 5) {
    return [
      { dx: -15, dy: -8 },
      { dx: 15, dy: -8 },
      { dx: -20, dy: 9 },
      { dx: 0, dy: 11 },
      { dx: 20, dy: 9 },
    ];
  }
  return [
    { dx: -20, dy: -9 },
    { dx: 0, dy: -11 },
    { dx: 20, dy: -9 },
    { dx: -20, dy: 10 },
    { dx: 0, dy: 12 },
    { dx: 20, dy: 10 },
  ];
}

export function RaceBoard({
  spaces,
  players,
  activePlayerIndex,
  highlightedSpace,
  pathTrail,
  trailDirection,
  canRoll,
  isPlaying,
  isRemoteTurn = false,
  diceValue,
  diceRolling,
  diceLanded,
  rollId,
  fullScreenMode = false,
  boardOverlay,
  onRollFromBoard,
}: RaceBoardProps) {
  const [inspectedIndex, setInspectedIndex] = useState<number | null>(null);
  const [woodLoaded, setWoodLoaded] = useState(true);
  const [landscapeLoaded, setLandscapeLoaded] = useState(true);
  const [logoLoaded, setLogoLoaded] = useState(true);

  const trailSet = new Set(pathTrail);

  const playersBySpace = new Map<number, Array<{ player: Player; isActive: boolean }>>();
  players.forEach((player, idx) => {
    const list = playersBySpace.get(player.position) ?? [];
    list.push({ player, isActive: idx === activePlayerIndex });
    playersBySpace.set(player.position, list);
  });

  // Ordenação em profundidade (painter's algorithm) para que pinos 3D mais à frente sobreponham os de trás naturalmente
  const sortedPawns = Array.from(playersBySpace.entries())
    .flatMap(([spaceIdx, occupants]) => {
      const base = getSpaceCenter(spaceIdx);
      const offsets = getMultiPawnOffsets(occupants.length);
      const scale = occupants.length === 1 ? 1 : occupants.length >= 5 ? 0.74 : 0.84;
      return occupants.map(({ player, isActive }, slotIdx) => {
        const offset = offsets[slotIdx % offsets.length];
        return {
          player,
          isActive,
          px: base.x + offset.dx,
          py: base.y + offset.dy,
          scale,
        };
      });
    })
    .sort((a, b) => a.py - b.py);

  const activePlayer = players[activePlayerIndex];
  const inspectedSpace =
    inspectedIndex !== null ? spaces[inspectedIndex] : activePlayer ? spaces[activePlayer.position] : null;
  const inspectedInfo = inspectedSpace ? describeSpace(inspectedSpace) : null;

  return (
    <div
      className={
        fullScreenMode
          ? 'relative w-full h-full flex items-center justify-center p-1 sm:p-2 overflow-hidden bg-[#C7A77B]'
          : 'relative rounded-2xl sm:rounded-3xl p-1.5 sm:p-2.5 shadow-md overflow-hidden bg-[#C7A77B] border-2 border-[#AD8B5C]'
      }
    >
      {woodLoaded && (
        <img
          src={WOOD_BACKDROP_SRC}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setWoodLoaded(false)}
          className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none"
        />
      )}

      <div
        style={fullScreenMode ? { containerType: 'size' } : undefined}
        className={
          fullScreenMode
            ? 'relative z-10 w-full h-full flex items-center justify-center'
            : 'relative z-10 rounded-xl sm:rounded-2xl bg-[#FAF9F2] border-2 border-[#E2DAC8] shadow-inner overflow-hidden p-1.5 sm:p-2.5'
        }
      >
        {!fullScreenMode && (
          <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-[#D8D1C0]/85">
            <p className="text-[11px] sm:text-xs font-medium text-[#334155]">
              Caminho com {TOTAL_BEADS} casinhas coloridas · Clique no dado 3D ou no pino para jogar
            </p>
            {canRoll && activePlayer && !activePlayer.isBot && (
              <button
                type="button"
                onClick={onRollFromBoard}
                className="text-[11px] sm:text-xs font-semibold text-[#1D4ED8] underline underline-offset-4 hover:opacity-75 transition-opacity whitespace-nowrap shrink-0"
              >
                Lançar dado para {activePlayer.name}
              </button>
            )}
          </div>
        )}

        <div
          className={
            fullScreenMode
              ? 'relative aspect-[1200/896] w-[min(100cqw,calc(100cqh*1200/896))] rounded-xl sm:rounded-2xl bg-[#FAF9F2] border-2 border-[#E2DAC8] shadow-xl overflow-hidden'
              : 'relative mx-auto aspect-[1200/896] w-[min(100%,calc((100dvh-185px)*1200/896))] landscape:w-[min(100%,calc((100dvh-152px)*1200/896))] max-md:landscape:w-[min(100%,calc((100dvh-108px)*1200/896))]'
          }
        >
          {isPlaying && activePlayer && (
            <BoardDiceOverlay
              value={diceValue}
              rolling={diceRolling}
              showLanded={diceLanded}
              rollId={rollId}
              canRoll={canRoll}
              isBotTurn={activePlayer.isBot}
              isRemoteTurn={isRemoteTurn}
              playerName={activePlayer.name}
              onRoll={onRollFromBoard}
            />
          )}

          {fullScreenMode && inspectedIndex !== null && inspectedInfo && (
            <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:right-auto sm:max-w-md z-20 rounded-xl bg-[#FFFDF7]/95 border border-[#CBD5E1] px-3 py-2 shadow-lg flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-3 h-3 rounded-full shrink-0 border border-black/20"
                  style={{ backgroundColor: inspectedInfo.accent }}
                />
                <span className="font-semibold text-[#1E293B] shrink-0">{inspectedInfo.title}</span>
                <span className="text-[#475569] truncate">{inspectedInfo.detail}</span>
              </div>
              <button
                type="button"
                onClick={() => setInspectedIndex(null)}
                className="text-[11px] font-semibold text-[#2563EB] hover:underline whitespace-nowrap shrink-0"
              >
                Fechar
              </button>
            </div>
          )}

          {boardOverlay && (
            <div className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-5 bg-[#0F172A]/55 backdrop-blur-[2px]">
              {boardOverlay}
            </div>
          )}

          <svg
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            className="w-full h-full block rounded-xl overflow-hidden select-none"
            role="img"
            aria-label={`Tabuleiro cartoon ilustrado com ${TOTAL_BEADS} casinhas coloridas, pinos 3D e dado lançado sobre o mapa`}
          >
              <defs>
                <filter id="bead-shadow" x="-30%" y="-30%" width="160%" height="160%">
                  <feDropShadow dx="0" dy="1.5" stdDeviation="1.6" floodColor="#1E293B" floodOpacity="0.28" />
                </filter>
                <filter id="pawn3d-shadow" x="-40%" y="-40%" width="180%" height="180%">
                  <feDropShadow dx="2" dy="4" stdDeviation="2.6" floodColor="#0F172A" floodOpacity="0.34" />
                </filter>
                <filter id="logo-glow" x="-15%" y="-15%" width="130%" height="130%">
                  <feDropShadow dx="0" dy="0" stdDeviation="2.4" floodColor="#FFFFFF" floodOpacity="0.92" />
                </filter>
                <radialGradient id="heaven-halo" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FDE047" stopOpacity="0.88" />
                  <stop offset="60%" stopColor="#F59E0B" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
                </radialGradient>
                <clipPath id="start-emblem-clip">
                  <circle cx={0} cy={0} r={24} />
                </clipPath>
                <clipPath id="heaven-emblem-clip">
                  <circle cx={0} cy={0} r={33} />
                </clipPath>

                {/* Gradientes 3D dinâmicos para cada pino de jogador */}
                {players.map((p) => {
                  const highlight = adjustHex(p.colorHex, 78);
                  const midHighlight = adjustHex(p.colorHex, 32);
                  const deepShadow = adjustHex(p.colorHex, -58);
                  return (
                    <g key={`grad-${p.id}`}>
                      <linearGradient id={`pawn-body-${p.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor={adjustHex(p.colorHex, -22)} />
                        <stop offset="28%" stopColor={highlight} />
                        <stop offset="58%" stopColor={p.colorHex} />
                        <stop offset="100%" stopColor={deepShadow} />
                      </linearGradient>
                      <radialGradient id={`pawn-head-${p.id}`} cx="32%" cy="26%" r="72%">
                        <stop offset="0%" stopColor={adjustHex(p.colorHex, 105)} />
                        <stop offset="35%" stopColor={midHighlight} />
                        <stop offset="72%" stopColor={p.colorHex} />
                        <stop offset="100%" stopColor={deepShadow} />
                      </radialGradient>
                    </g>
                  );
                })}
              </defs>

              {/* Fundo ilustrado 1:1 com o espaço de coordenadas SVG */}
              <rect x={0} y={0} width={VIEW_W} height={VIEW_H} fill="#DCEFCB" />
              {landscapeLoaded && (
                <image
                  href={LANDSCAPE_BACKDROP_SRC}
                  x={0}
                  y={0}
                  width={VIEW_W}
                  height={VIEW_H}
                  preserveAspectRatio="none"
                  onError={() => setLandscapeLoaded(false)}
                />
              )}

              {/* Logo Rede Apostólica Atos sem fundo na parte superior central (céu) do tabuleiro */}
              {logoLoaded && (
                <image
                  href={BOARD_LOGO_SRC}
                  x={562}
                  y={37}
                  width={76}
                  height={75}
                  preserveAspectRatio="xMidYMid meet"
                  filter="url(#logo-glow)"
                  pointerEvents="none"
                  onError={() => setLogoLoaded(false)}
                />
              )}

              {/* Base contínua escura cobrindo 100% da trilha bege do fundo (pontes livres) */}
              <g aria-hidden="true">
                {ROAD_BED_PATHS.map((seg, idx) => (
                  <path
                    key={idx}
                    d={seg.d}
                    fill="none"
                    stroke="#3A2C22"
                    strokeWidth={seg.width}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ))}
              </g>

              {/* 72 Casinhas Coloridas cobrindo o caminho do mapa */}
              {spaces.map((space) => {
                const tile = GOMO_TILES[space.index] ?? GOMO_TILES[0];
                const { x, y } = tile.center;
                const isHighlighted = highlightedSpace === space.index;
                const isInspected = inspectedIndex === space.index;
                const isInTrail = trailSet.has(space.index);
                const trailRingColor = trailDirection === 'backward' ? '#EF4444' : '#10B981';

                if (space.kind === 'start') {
                  return (
                    <g
                      key={space.index}
                      transform={`translate(${x}, ${y})`}
                      onClick={() => setInspectedIndex(space.index)}
                      className="cursor-pointer"
                    >
                      <circle
                        r={27}
                        fill="#2563EB"
                        stroke={isInspected ? '#FACC15' : '#1E293B'}
                        strokeWidth={3}
                        filter="url(#bead-shadow)"
                      />
                      <Play x={-7} y={-8} width={14} height={14} color="#FFFFFF" fill="#FFFFFF" />
                      <image
                        href={START_EMBLEM_SRC}
                        x={-24}
                        y={-24}
                        width={48}
                        height={48}
                        clipPath="url(#start-emblem-clip)"
                        preserveAspectRatio="xMidYMid slice"
                      />
                      <rect
                        x={-25}
                        y={19}
                        width={50}
                        height={14.5}
                        rx={6}
                        fill="#2563EB"
                        stroke="#1E293B"
                        strokeWidth={1.5}
                      />
                      <text
                        y={29}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="8.5"
                        fontWeight="700"
                        letterSpacing="0.06em"
                      >
                        INÍCIO
                      </text>
                    </g>
                  );
                }

                if (space.kind === 'finish') {
                  return (
                    <g
                      key={space.index}
                      transform={`translate(${x}, ${y})`}
                      onClick={() => setInspectedIndex(space.index)}
                      className="cursor-pointer"
                    >
                      <circle r={54} fill="url(#heaven-halo)" />
                      {(isHighlighted || isInTrail) && (
                        <circle
                          r={41}
                          fill="none"
                          stroke={isInTrail ? trailRingColor : '#D97706'}
                          strokeWidth={3.5}
                          strokeOpacity={0.95}
                        />
                      )}
                      <circle
                        r={36}
                        fill="#F59E0B"
                        stroke={isInspected ? '#2563EB' : '#1E293B'}
                        strokeWidth={3}
                        filter="url(#bead-shadow)"
                      />
                      <Flag x={-9} y={-11} width={18} height={18} color="#FFFFFF" />
                      <image
                        href={HEAVEN_EMBLEM_SRC}
                        x={-33}
                        y={-33}
                        width={66}
                        height={66}
                        clipPath="url(#heaven-emblem-clip)"
                        preserveAspectRatio="xMidYMid slice"
                      />
                      <rect
                        x={-25}
                        y={25}
                        width={50}
                        height={16}
                        rx={6}
                        fill="#F59E0B"
                        stroke="#1E293B"
                        strokeWidth={1.5}
                      />
                      <text
                        y={36}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="9.5"
                        fontWeight="700"
                        letterSpacing="0.08em"
                      >
                        CÉU
                      </text>
                    </g>
                  );
                }

                if (space.kind === 'black') {
                  return (
                    <g
                      key={space.index}
                      onClick={() => setInspectedIndex(space.index)}
                      className="cursor-pointer"
                    >
                      {(isHighlighted || isInTrail || isInspected) && (
                        <path
                          d={tile.pathD}
                          fill="none"
                          stroke={isInTrail ? trailRingColor : '#FACC15'}
                          strokeWidth={6.5}
                          strokeLinejoin="round"
                        />
                      )}
                      <path
                        d={tile.pathD}
                        fill="#1E293B"
                        stroke="#111827"
                        strokeWidth={2.2}
                        strokeLinejoin="round"
                      />
                      <path
                        d={tile.innerPathD}
                        fill="none"
                        stroke="#FFFFFF"
                        strokeOpacity={0.22}
                        strokeWidth={1.2}
                        strokeLinejoin="round"
                      />
                      <g transform={`translate(${x}, ${y})`} pointerEvents="none">
                        <text
                          y={-2.5}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="10.5"
                          fontWeight="800"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          {space.index}
                        </text>
                        <Pause x={-4.5} y={1.5} width={9} height={9} color="#F8FAFC" />
                      </g>
                    </g>
                  );
                }

                if (space.kind === 'white') {
                  return (
                    <g
                      key={space.index}
                      onClick={() => setInspectedIndex(space.index)}
                      className="cursor-pointer"
                    >
                      {(isHighlighted || isInTrail || isInspected) && (
                        <path
                          d={tile.pathD}
                          fill="none"
                          stroke={isInTrail ? trailRingColor : '#2563EB'}
                          strokeWidth={6.5}
                          strokeLinejoin="round"
                        />
                      )}
                      <path
                        d={tile.pathD}
                        fill="#FFFFFF"
                        stroke="#2C221E"
                        strokeWidth={2.2}
                        strokeLinejoin="round"
                      />
                      <path
                        d={tile.innerPathD}
                        fill="none"
                        stroke="#CBD5E1"
                        strokeOpacity={0.85}
                        strokeWidth={1.2}
                        strokeLinejoin="round"
                      />
                      <g transform={`translate(${x}, ${y})`} pointerEvents="none">
                        <text
                          y={-2.5}
                          textAnchor="middle"
                          fill="#1E293B"
                          fontSize="10.5"
                          fontWeight="800"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          {space.index}
                        </text>
                        <Sparkles x={-5} y={1} width={10} height={10} color="#2563EB" />
                      </g>
                    </g>
                  );
                }

                const cat = CATEGORIES[space.category!];
                const isExtra = space.category === 'desafio';
                const isYellow = cat.colorHex === '#FACC15';

                return (
                  <g
                    key={space.index}
                    onClick={() => setInspectedIndex(space.index)}
                    className="cursor-pointer"
                  >
                    {(isHighlighted || isInTrail || isInspected) && (
                      <path
                        d={tile.pathD}
                        fill="none"
                        stroke={isInTrail ? trailRingColor : '#FEF08A'}
                        strokeWidth={6.5}
                        strokeLinejoin="round"
                      />
                    )}
                    <path
                      d={tile.pathD}
                      fill={cat.colorHex}
                      stroke="#2C221E"
                      strokeWidth={2.2}
                      strokeLinejoin="round"
                    />
                    <path
                      d={tile.innerPathD}
                      fill="none"
                      stroke={isExtra ? '#FDE68A' : isYellow ? '#FEF9C3' : '#FFFFFF'}
                      strokeOpacity={isExtra ? 0.85 : isYellow ? 0.65 : 0.38}
                      strokeWidth={1.3}
                      strokeLinejoin="round"
                    />
                    <g transform={`translate(${x}, ${y})`} pointerEvents="none">
                      <text
                        y={-2}
                        textAnchor="middle"
                        fill={cat.textColorHex}
                        fontSize="10.5"
                        fontWeight="800"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {space.index}
                      </text>
                      <text
                        y={8.5}
                        textAnchor="middle"
                        fill={cat.textColorHex}
                        fillOpacity={0.92}
                        fontSize="7.5"
                        fontWeight="800"
                        style={{ fontFamily: 'var(--font-sans)' }}
                      >
                        {cat.beadLetter}
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* Pinos 3D Grandes e Esculpidos dos Jogadores (ordenados em profundidade Y) */}
              {sortedPawns.map(({ player, isActive, px, py, scale }) => {
                const clickableActive = isActive && canRoll && !player.isBot;
                const pedestalTopFill = adjustHex(player.colorHex, 42);

                return (
                  <g
                    key={player.id}
                    transform={`translate(${px}, ${py}) scale(${scale})`}
                    onClick={() => {
                      if (clickableActive) onRollFromBoard();
                    }}
                    style={{ transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                    className={clickableActive ? 'cursor-pointer' : undefined}
                  >
                    {/* Anel indicador no chão quando for a vez do jogador */}
                    {isActive && (
                      <ellipse
                        cx={0}
                        cy={2}
                        rx={24}
                        ry={11}
                        fill="rgba(37, 99, 235, 0.14)"
                        stroke="#2563EB"
                        strokeWidth={3}
                        strokeDasharray="5 3.5"
                      />
                    )}

                    {/* Sombra de contato 3D apoiada na casinha */}
                    <ellipse cx={2} cy={4} rx={19} ry={8} fill="#0F172A" fillOpacity={0.38} />

                    <g filter="url(#pawn3d-shadow)">
                      {/* Base cilíndrica 3D */}
                      <path
                        d="M -16.5 -1 L -16.5 -7 A 16.5 7 0 0 0 16.5 -7 L 16.5 -1 A 16.5 7 0 0 1 -16.5 -1 Z"
                        fill={`url(#pawn-body-${player.id})`}
                        stroke="#1E293B"
                        strokeWidth={2.1}
                        strokeLinejoin="round"
                      />
                      <ellipse
                        cx={0}
                        cy={-7}
                        rx={16.5}
                        ry={6.8}
                        fill={pedestalTopFill}
                        stroke="#1E293B"
                        strokeWidth={1.9}
                      />

                      {/* Corpo cônico torneado 3D */}
                      <path
                        d="M -12.5 -8 Q -10.5 -19 -7.5 -29 L 7.5 -29 Q 10.5 -19 12.5 -8 A 12.5 4.8 0 0 1 -12.5 -8 Z"
                        fill={`url(#pawn-body-${player.id})`}
                        stroke="#1E293B"
                        strokeWidth={2.2}
                        strokeLinejoin="round"
                      />
                      {/* Brilho especular lateral do corpo */}
                      <path
                        d="M -7 -10 Q -5.8 -19 -4 -26"
                        fill="none"
                        stroke="#FFFFFF"
                        strokeOpacity={0.48}
                        strokeWidth={2.2}
                        strokeLinecap="round"
                      />

                      {/* Colarinho 3D */}
                      <ellipse
                        cx={0}
                        cy={-29.5}
                        rx={10}
                        ry={4.2}
                        fill="#FFFDF7"
                        stroke="#1E293B"
                        strokeWidth={1.9}
                      />

                      {/* Cabeça / Medalhão esférico 3D */}
                      <circle
                        cx={0}
                        cy={-43}
                        r={17}
                        fill={`url(#pawn-head-${player.id})`}
                        stroke="#1E293B"
                        strokeWidth={2.4}
                      />
                      {/* Reflexo esférico cartoon */}
                      <path
                        d="M -10.5 -50.5 A 12 12 0 0 1 1 -55.5"
                        fill="none"
                        stroke="#FFFFFF"
                        strokeOpacity={0.7}
                        strokeWidth={2.5}
                        strokeLinecap="round"
                      />

                      {/* Emblema do personagem dentro da esfera 3D */}
                      <foreignObject x={-11.5} y={-54.5} width={23} height={23}>
                        <div className="w-full h-full flex items-center justify-center">
                          <TokenIcon
                            shape={player.tokenShape}
                            isBot={player.isBot}
                            className="w-[21px] h-[21px] drop-shadow-xs"
                          />
                        </div>
                      </foreignObject>
                    </g>
                  </g>
                );
              })}
          </svg>
        </div>

        {!fullScreenMode && inspectedInfo && (
          <div className="mt-2 pt-2 border-t border-[#D8D1C0]/85 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/20"
                style={{ backgroundColor: inspectedInfo.accent }}
              />
              <span className="font-semibold text-[#1E293B]">{inspectedInfo.title}</span>
              <span className="text-[#475569] truncate">{inspectedInfo.detail}</span>
            </div>
            {inspectedIndex !== null && (
              <button
                type="button"
                onClick={() => setInspectedIndex(null)}
                className="text-[11px] font-medium text-[#2563EB] hover:underline whitespace-nowrap shrink-0"
              >
                Acompanhar vez atual
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
