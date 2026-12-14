import { useState } from 'react';
import { Flag, Pause, Play, Sparkles } from 'lucide-react';
import { CATEGORIES } from '../data/categories';
import { BoardSpace, Player } from '../types/game';
import { TokenIcon } from './TokenIcon';

const WOOD_BACKDROP_SRC = '/src/assets/images/tabletop_wood_backdrop_1797177745775.jpg';
const LANDSCAPE_BACKDROP_SRC = '/src/assets/images/cartoon_board_landscape_1797181258634.jpg';
const START_EMBLEM_SRC = '/src/assets/images/cartoon_start_emblem_1797181258754.jpg';
const HEAVEN_EMBLEM_SRC = '/src/assets/images/cartoon_heaven_emblem_1797181259361.jpg';
const NOAH_SCENE_SRC = '/src/assets/images/cartoon_noah_scene_1797181259437.jpg';
const SHEPHERD_SCENE_SRC = '/src/assets/images/cartoon_shepherd_scene_1797181259542.jpg';
const JONAH_SCENE_SRC = '/src/assets/images/cartoon_jonah_scene_1797181259373.jpg';

interface RaceBoardProps {
  spaces: BoardSpace[];
  players: Player[];
  activePlayerIndex: number;
  highlightedSpace: number | null;
  pathTrail: number[];
  trailDirection: 'forward' | 'backward';
  canRoll: boolean;
  onRollFromBoard: () => void;
}

interface Coord {
  x: number;
  y: number;
}

const VIEW_W = 1160;
const VIEW_H = 960;
const START_X = 86;
const STEP_X = 98.8;
const START_Y = 74;
const STEP_Y = 81.2;

function gridXY(col: number, row: number, dx = 0, dy = 0): Coord {
  return {
    x: START_X + col * STEP_X + dx,
    y: START_Y + row * STEP_Y + dy,
  };
}

function waveH(col: number, amp: number): number {
  return Math.cos(((col - 5) / 5) * Math.PI * 2) * amp;
}

function waveV(row: number, amp: number): number {
  return Math.sin((row / 10) * Math.PI * 2) * amp;
}

/**
 * Mapeia 0 (Início), 1..100 (espiral sinuosa simétrica) e 101 (Céu no centro).
 */
const SPIRAL_COORDS: Coord[] = (() => {
  const pts: Coord[] = [];

  // 0: Início centralizado na base
  pts.push(gridXY(5, 10, 0, 12));

  // Anel externo (1..39)
  for (let c = 6; c <= 10; c++) pts.push(gridXY(c, 10, 0, waveH(c, 10)));
  for (let r = 9; r >= 0; r--) pts.push(gridXY(10, r, waveV(r, 11), 0));
  for (let c = 9; c >= 0; c--) pts.push(gridXY(c, 0, 0, -waveH(c, 10)));
  for (let r = 1; r <= 10; r++) pts.push(gridXY(0, r, -waveV(r, 11), 0));
  for (let c = 1; c <= 4; c++) pts.push(gridXY(c, 10, 0, waveH(c, 10)));

  // Anel médio (40..71)
  for (let c = 4; c <= 9; c++) pts.push(gridXY(c, 9, 0, waveH(c, 8)));
  for (let r = 8; r >= 1; r--) pts.push(gridXY(9, r, waveV(r, 9), 0));
  for (let c = 8; c >= 1; c--) pts.push(gridXY(c, 1, 0, -waveH(c, 8)));
  for (let r = 2; r <= 9; r++) pts.push(gridXY(1, r, -waveV(r, 9), 0));
  for (let c = 2; c <= 3; c++) pts.push(gridXY(c, 9, 0, waveH(c, 8)));

  // Anel interno (72..95)
  for (let c = 3; c <= 8; c++) pts.push(gridXY(c, 8, 0, waveH(c, 7)));
  for (let r = 7; r >= 2; r--) pts.push(gridXY(8, r, waveV(r, 8), 0));
  for (let c = 7; c >= 2; c--) pts.push(gridXY(c, 2, 0, -waveH(c, 7)));
  for (let r = 3; r <= 8; r++) pts.push(gridXY(2, r, -waveV(r, 8), 0));

  // Aproximação central sinuosa (96..100) rumo ao Céu
  pts.push(gridXY(3, 7, -4, 6));
  pts.push(gridXY(4, 7, 0, -8));
  pts.push(gridXY(5, 7, 0, 4));
  pts.push({ x: 566, y: 572 });
  pts.push({ x: 594, y: 500 });

  // 101: Céu no santuário central superior
  pts.push({ x: 580, y: 374 });

  return pts;
})();

function getSpaceCoord(index: number): Coord {
  return SPIRAL_COORDS[index] ?? SPIRAL_COORDS[0];
}

function buildSinuousSplinePath(spaces: BoardSpace[]): string {
  const pts = spaces.map((s) => getSpaceCoord(s.index));
  if (pts.length < 2) return '';

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  const tension = 0.22;

  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = p1.y + (p2.y - p0.y) * tension;
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = p2.y - (p3.y - p1.y) * tension;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

function describeSpace(space: BoardSpace): { title: string; detail: string; accent: string } {
  if (space.kind === 'start') {
    return {
      title: 'Início da Aventura',
      detail: 'Portão de saída na base do tabuleiro. Todos os corredores partem daqui!',
      accent: '#2563EB',
    };
  }
  if (space.kind === 'finish') {
    return {
      title: 'Céu · Chegada Central',
      detail: 'Responda à pergunta final aqui para celebrar a vitória!',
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

const PAWN_OFFSETS: Array<{ dx: number; dy: number }> = [
  { dx: -12, dy: -12 },
  { dx: 12, dy: -12 },
  { dx: -12, dy: 12 },
  { dx: 12, dy: 12 },
];

const CARTOON_VIGNETTES = [
  { id: 'noah', cx: 392, cy: 332, src: NOAH_SCENE_SRC, clipId: 'clip-noah' },
  { id: 'shepherd', cx: 768, cy: 332, src: SHEPHERD_SCENE_SRC, clipId: 'clip-shepherd' },
  { id: 'jonah', cx: 392, cy: 492, src: JONAH_SCENE_SRC, clipId: 'clip-jonah' },
];

const SCENIC_CLOUDS: Array<{ x: number; y: number; s: number; smiling?: boolean }> = [
  { x: 472, y: 274, s: 0.92, smiling: true },
  { x: 688, y: 274, s: 0.92, smiling: true },
  { x: 580, y: 248, s: 1.06 },
  { x: 234, y: 112, s: 0.72 },
  { x: 926, y: 112, s: 0.72 },
  { x: 430, y: 114, s: 0.65 },
  { x: 730, y: 114, s: 0.65 },
];

const SCENIC_TREES: Array<{
  x: number;
  y: number;
  kind: 'olive' | 'cypress' | 'palm' | 'bush';
  s: number;
}> = [
  { x: 135, y: 115, kind: 'olive', s: 0.92 },
  { x: 1025, y: 115, kind: 'olive', s: 0.92 },
  { x: 135, y: 846, kind: 'palm', s: 0.92 },
  { x: 1025, y: 846, kind: 'palm', s: 0.92 },
  { x: 135, y: 360, kind: 'cypress', s: 0.82 },
  { x: 1025, y: 360, kind: 'cypress', s: 0.82 },
  { x: 135, y: 602, kind: 'bush', s: 0.88 },
  { x: 1025, y: 602, kind: 'bush', s: 0.88 },

  { x: 234, y: 194, kind: 'cypress', s: 0.84 },
  { x: 926, y: 194, kind: 'cypress', s: 0.84 },
  { x: 234, y: 766, kind: 'olive', s: 0.86 },
  { x: 926, y: 766, kind: 'olive', s: 0.86 },
  { x: 332, y: 196, kind: 'bush', s: 0.8 },
  { x: 828, y: 196, kind: 'bush', s: 0.8 },

  { x: 478, y: 492, kind: 'olive', s: 0.95 },
  { x: 682, y: 492, kind: 'olive', s: 0.95 },
  { x: 342, y: 586, kind: 'palm', s: 0.92 },
  { x: 818, y: 586, kind: 'palm', s: 0.92 },
  { x: 486, y: 572, kind: 'bush', s: 0.88 },
  { x: 674, y: 572, kind: 'bush', s: 0.88 },
  { x: 330, y: 410, kind: 'cypress', s: 0.78 },
  { x: 830, y: 410, kind: 'cypress', s: 0.78 },

  { x: 474, y: 890, kind: 'bush', s: 0.88 },
  { x: 686, y: 890, kind: 'bush', s: 0.88 },
];

function renderCloud(cx: number, cy: number, s: number, smiling: boolean, key: string) {
  return (
    <g key={key} transform={`translate(${cx}, ${cy}) scale(${s})`}>
      <ellipse cx={0} cy={7} rx={26} ry={8} fill="#94A3B8" opacity={0.28} />
      <path
        d="M-22 6 C-28 6 -31 1 -29 -4 C-27 -9 -21 -10 -17 -8 C-14 -16 -3 -18 4 -12 C10 -17 21 -14 23 -5 C29 -4 31 3 26 6 Z"
        fill="#FFFFFF"
        stroke="#334155"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {smiling && (
        <g>
          <circle cx={-6} cy={-4} r={1.3} fill="#334155" />
          <circle cx={4} cy={-4} r={1.3} fill="#334155" />
          <circle cx={-9} cy={-1.5} r={1.6} fill="#FB7185" opacity={0.55} />
          <circle cx={7} cy={-1.5} r={1.6} fill="#FB7185" opacity={0.55} />
          <path d="M-4 -1 Q-1 2 2 -1" fill="none" stroke="#334155" strokeWidth={1.3} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

function renderTree(
  x: number,
  y: number,
  kind: 'olive' | 'cypress' | 'palm' | 'bush',
  s: number,
  key: string
) {
  if (kind === 'olive') {
    return (
      <g key={key} transform={`translate(${x}, ${y}) scale(${s})`}>
        <ellipse cx={0} cy={14} rx={15} ry={4.5} fill="#4D7C0F" opacity={0.22} />
        <path d="M-2.5 13 L-1.5 0 L2 0 L2.5 13 Z" fill="#92400E" stroke="#1E293B" strokeWidth={1.2} />
        <circle cx={-8} cy={-3} r={9} fill="#65A30D" stroke="#1E293B" strokeWidth={1.3} />
        <circle cx={8} cy={-2} r={8.5} fill="#4D7C0F" stroke="#1E293B" strokeWidth={1.3} />
        <circle cx={0} cy={-9} r={10.5} fill="#84CC16" stroke="#1E293B" strokeWidth={1.3} />
        <circle cx={-3} cy={-11} r={2.2} fill="#BEF264" />
      </g>
    );
  }
  if (kind === 'cypress') {
    return (
      <g key={key} transform={`translate(${x}, ${y}) scale(${s})`}>
        <ellipse cx={0} cy={14} rx={10} ry={4} fill="#365314" opacity={0.22} />
        <rect x={-2} y={4} width={4} height={10} fill="#92400E" stroke="#1E293B" strokeWidth={1.1} />
        <path
          d="M0 -20 C6 -10 9 1 7 7 C3 9 -3 9 -7 7 C-9 1 -6 -10 0 -20 Z"
          fill="#22C55E"
          stroke="#1E293B"
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
        <path d="M-1 -15 C2 -8 3 0 2 5" stroke="#86EFAC" strokeWidth={1.8} fill="none" strokeLinecap="round" />
      </g>
    );
  }
  if (kind === 'palm') {
    return (
      <g key={key} transform={`translate(${x}, ${y}) scale(${s})`}>
        <ellipse cx={0} cy={14} rx={13} ry={4} fill="#4D7C0F" opacity={0.2} />
        <path d="M-2 14 Q1 2 -1 -8 L2 -8 Q4 2 2 14 Z" fill="#B45309" stroke="#1E293B" strokeWidth={1.2} />
        <path d="M0 -8 Q-12 -14 -18 -5 Q-9 -7 0 -6 Z" fill="#4ADE80" stroke="#1E293B" strokeWidth={1.2} strokeLinejoin="round" />
        <path d="M0 -8 Q12 -14 18 -5 Q9 -7 0 -6 Z" fill="#22C55E" stroke="#1E293B" strokeWidth={1.2} strokeLinejoin="round" />
        <path d="M0 -8 Q-10 -20 -4 -22 Q-1 -14 0 -8 Z" fill="#86EFAC" stroke="#1E293B" strokeWidth={1.2} strokeLinejoin="round" />
        <path d="M0 -8 Q10 -20 4 -22 Q1 -14 0 -8 Z" fill="#4ADE80" stroke="#1E293B" strokeWidth={1.2} strokeLinejoin="round" />
      </g>
    );
  }
  return (
    <g key={key} transform={`translate(${x}, ${y}) scale(${s})`}>
      <ellipse cx={0} cy={8} rx={13} ry={3.5} fill="#4D7C0F" opacity={0.2} />
      <circle cx={-6} cy={2} r={6.5} fill="#4ADE80" stroke="#1E293B" strokeWidth={1.2} />
      <circle cx={6} cy={3} r={6} fill="#22C55E" stroke="#1E293B" strokeWidth={1.2} />
      <circle cx={0} cy={-1} r={7} fill="#86EFAC" stroke="#1E293B" strokeWidth={1.2} />
      <circle cx={-3} cy={-2} r={2} fill="#FDE047" stroke="#1E293B" strokeWidth={0.7} />
      <circle cx={4} cy={1} r={2} fill="#FB7185" stroke="#1E293B" strokeWidth={0.7} />
    </g>
  );
}

export function RaceBoard({
  spaces,
  players,
  activePlayerIndex,
  highlightedSpace,
  pathTrail,
  trailDirection,
  canRoll,
  onRollFromBoard,
}: RaceBoardProps) {
  const [inspectedIndex, setInspectedIndex] = useState<number | null>(null);
  const [woodLoaded, setWoodLoaded] = useState(true);
  const [landscapeLoaded, setLandscapeLoaded] = useState(true);

  const trackPath = buildSinuousSplinePath(spaces);
  const trailSet = new Set(pathTrail);

  const playersBySpace = new Map<number, Array<{ player: Player; isActive: boolean }>>();
  players.forEach((player, idx) => {
    const list = playersBySpace.get(player.position) ?? [];
    list.push({ player, isActive: idx === activePlayerIndex });
    playersBySpace.set(player.position, list);
  });

  const activePlayer = players[activePlayerIndex];
  const inspectedSpace =
    inspectedIndex !== null ? spaces[inspectedIndex] : activePlayer ? spaces[activePlayer.position] : null;
  const inspectedInfo = inspectedSpace ? describeSpace(inspectedSpace) : null;

  return (
    <div className="relative rounded-3xl p-2.5 sm:p-3.5 shadow-md overflow-hidden bg-[#C7A77B] border-2 border-[#AD8B5C]">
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

      <div className="relative z-10 rounded-2xl bg-[#FAF9F2] border-2 border-[#E2DAC8] shadow-inner overflow-hidden p-2.5 sm:p-4">
        {landscapeLoaded && (
          <img
            src={LANDSCAPE_BACKDROP_SRC}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setLandscapeLoaded(false)}
            className="absolute inset-0 w-full h-full object-cover opacity-80 pointer-events-none"
          />
        )}
        <div aria-hidden="true" className="absolute inset-0 bg-[#FFFDF7]/25 pointer-events-none" />

        <div className="relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-1.5 border-b border-[#D8D1C0]/85">
            <p className="text-xs font-medium text-[#334155]">
              Tabuleiro animado de 100 casas · Clique em uma bolinha ou no seu personagem para rolar
            </p>
            {canRoll && activePlayer && !activePlayer.isBot && (
              <button
                type="button"
                onClick={onRollFromBoard}
                className="text-xs font-semibold text-[#1D4ED8] underline underline-offset-4 hover:opacity-75 transition-opacity whitespace-nowrap shrink-0"
              >
                Rolar dado para {activePlayer.name}
              </button>
            )}
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
              className="w-full h-auto min-w-[680px] select-none"
              role="img"
              aria-label="Tabuleiro cartoon ilustrado com 100 bolinhas entre paisagens do Início ao Céu"
            >
              <defs>
                <filter id="bead-shadow" x="-25%" y="-25%" width="150%" height="150%">
                  <feDropShadow dx="0" dy="2" stdDeviation="2.2" floodColor="#1E293B" floodOpacity="0.24" />
                </filter>
                <filter id="pawn-shadow" x="-35%" y="-35%" width="170%" height="170%">
                  <feDropShadow dx="0" dy="3" stdDeviation="2.8" floodColor="#0F172A" floodOpacity="0.4" />
                </filter>
                <radialGradient id="heaven-halo" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FDE047" stopOpacity="0.9" />
                  <stop offset="60%" stopColor="#F59E0B" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
                </radialGradient>
                <clipPath id="start-emblem-clip">
                  <circle cx={0} cy={0} r={27} />
                </clipPath>
                <clipPath id="heaven-emblem-clip">
                  <circle cx={0} cy={0} r={55} />
                </clipPath>
                {CARTOON_VIGNETTES.map((v) => (
                  <clipPath key={v.clipId} id={v.clipId}>
                    <circle cx={v.cx} cy={v.cy} r={42} />
                  </clipPath>
                ))}
                <clipPath id="clip-rainbow-dove">
                  <circle cx={768} cy={492} r={42} />
                </clipPath>
              </defs>

              {/* Colinas e riacho cartoon no jardim central */}
              <g opacity={0.85}>
                <path
                  d="M 315 585 Q 445 535 580 568 Q 715 600 845 552 L 845 612 L 315 612 Z"
                  fill="#BEF264"
                  stroke="#3F6212"
                  strokeWidth={1.2}
                />
                <path
                  d="M 315 602 Q 485 572 645 595 Q 760 612 845 585 L 845 618 L 315 618 Z"
                  fill="#86EFAC"
                  stroke="#166534"
                  strokeWidth={1.2}
                />
                <path
                  d="M 318 548 Q 430 520 510 555 Q 620 595 840 538"
                  fill="none"
                  stroke="#60A5FA"
                  strokeWidth={12}
                  strokeLinecap="round"
                  opacity={0.7}
                />
                <path
                  d="M 318 548 Q 430 520 510 555 Q 620 595 840 538"
                  fill="none"
                  stroke="#EFF6FF"
                  strokeWidth={2.5}
                  strokeDasharray="6 10"
                  strokeLinecap="round"
                  opacity={0.75}
                />
              </g>

              {/* Nuvens cartoon ao redor do Céu */}
              {SCENIC_CLOUDS.map((c, idx) =>
                renderCloud(c.x, c.y, c.s, Boolean(c.smiling), `cloud-${idx}`)
              )}

              {/* 3 Ilustrações Caricatas Geradas + 1 Medalhão Cartoon Arco-Íris & Pombinha */}
              {CARTOON_VIGNETTES.map((v) => (
                <g key={v.id} filter="url(#bead-shadow)">
                  <circle
                    cx={v.cx}
                    cy={v.cy}
                    r={45.5}
                    fill="#FFFDF5"
                    stroke="#1E293B"
                    strokeWidth={2.6}
                  />
                  <image
                    href={v.src}
                    x={v.cx - 42}
                    y={v.cy - 42}
                    width={84}
                    height={84}
                    clipPath={`url(#${v.clipId})`}
                    preserveAspectRatio="xMidYMid slice"
                  />
                </g>
              ))}

              {/* 4º Medalhão Cartoon: Arco-Íris da Promessa, Sol Sorridente e Pombinha */}
              <g filter="url(#bead-shadow)">
                <circle
                  cx={768}
                  cy={492}
                  r={45.5}
                  fill="#FFFDF5"
                  stroke="#1E293B"
                  strokeWidth={2.6}
                />
                <g clipPath="url(#clip-rainbow-dove)">
                  <rect x={724} y={448} width={88} height={88} fill="#BAE6FD" />
                  {/* Arco-íris cartoon */}
                  <path d="M 730 512 A 38 38 0 0 1 806 512" fill="none" stroke="#EF4444" strokeWidth={5.5} />
                  <path d="M 735 512 A 33 33 0 0 1 801 512" fill="none" stroke="#FACC15" strokeWidth={5.5} />
                  <path d="M 740 512 A 28 28 0 0 1 796 512" fill="none" stroke="#22C55E" strokeWidth={5.5} />
                  <path d="M 745 512 A 23 23 0 0 1 791 512" fill="none" stroke="#3B82F6" strokeWidth={5.5} />
                  {/* Sol sorridente */}
                  <circle cx={792} cy={468} r={10} fill="#FDE047" stroke="#1E293B" strokeWidth={1.6} />
                  <circle cx={789} cy={467} r={1.1} fill="#1E293B" />
                  <circle cx={795} cy={467} r={1.1} fill="#1E293B" />
                  <path d="M789 470 Q792 473 795 470" fill="none" stroke="#1E293B" strokeWidth={1.2} strokeLinecap="round" />
                  {/* Colina verde */}
                  <path d="M724 514 Q768 498 812 514 L812 536 L724 536 Z" fill="#86EFAC" stroke="#1E293B" strokeWidth={1.6} />
                  {/* Pombinha cartoon */}
                  <g transform="translate(766, 492)">
                    <path
                      d="M-12 4 C-12 -5 -4 -10 4 -7 C8 -11 14 -8 14 -3 C14 -1 17 0 18 1 C15 3 12 5 9 5 C7 11 -3 13 -10 9 C-14 10 -15 7 -12 4 Z"
                      fill="#FFFFFF"
                      stroke="#1E293B"
                      strokeWidth={2}
                      strokeLinejoin="round"
                    />
                    <circle cx={9} cy={-3} r={1.4} fill="#1E293B" />
                    <path d="M14 -1 L19 1 L14 2.5 Z" fill="#F59E0B" stroke="#1E293B" strokeWidth={1} />
                  </g>
                </g>
              </g>

              {/* Árvores e arbustos cartoon entre as curvas */}
              {SCENIC_TREES.map((t, idx) => renderTree(t.x, t.y, t.kind, t.s, `tree-${idx}`))}

              {/* Caminho sinuoso discreto */}
              <path
                d={trackPath}
                fill="none"
                stroke="#B8A98E"
                strokeOpacity={0.36}
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={trackPath}
                fill="none"
                stroke="#64748B"
                strokeOpacity={0.35}
                strokeWidth="1.6"
                strokeDasharray="3 7"
                strokeLinecap="round"
              />

              {/* Casas do Tabuleiro (Início, 100 Bolinhas, Céu) */}
              {spaces.map((space) => {
                const { x, y } = getSpaceCoord(space.index);
                const isHighlighted = highlightedSpace === space.index;
                const isInspected = inspectedIndex === space.index;
                const isInTrail = trailSet.has(space.index);
                const trailRingColor =
                  trailDirection === 'backward' ? '#EF4444' : '#10B981';

                if (space.kind === 'start') {
                  return (
                    <g
                      key={space.index}
                      transform={`translate(${x}, ${y})`}
                      onClick={() => setInspectedIndex(space.index)}
                      className="cursor-pointer"
                    >
                      <circle
                        r={30}
                        fill="#2563EB"
                        stroke={isInspected ? '#FACC15' : '#1E293B'}
                        strokeWidth={3.2}
                        filter="url(#bead-shadow)"
                      />
                      <Play x={-8} y={-10} width={16} height={16} color="#FFFFFF" fill="#FFFFFF" />
                      <image
                        href={START_EMBLEM_SRC}
                        x={-27}
                        y={-27}
                        width={54}
                        height={54}
                        clipPath="url(#start-emblem-clip)"
                        preserveAspectRatio="xMidYMid slice"
                      />
                      <rect
                        x={-28}
                        y={22}
                        width={56}
                        height={16}
                        rx={6}
                        fill="#2563EB"
                        stroke="#1E293B"
                        strokeWidth={1.5}
                      />
                      <text
                        y={33}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="9"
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
                      <circle r={92} fill="url(#heaven-halo)" />
                      {(isHighlighted || isInTrail) && (
                        <circle
                          r={66}
                          fill="none"
                          stroke={isInTrail ? trailRingColor : '#D97706'}
                          strokeWidth={4}
                          strokeOpacity={0.95}
                        />
                      )}
                      <circle
                        r={58.5}
                        fill="#F59E0B"
                        stroke={isInspected ? '#2563EB' : '#1E293B'}
                        strokeWidth={3.5}
                        filter="url(#bead-shadow)"
                      />
                      <Flag x={-12} y={-14} width={24} height={24} color="#FFFFFF" />
                      <image
                        href={HEAVEN_EMBLEM_SRC}
                        x={-55}
                        y={-55}
                        width={110}
                        height={110}
                        clipPath="url(#heaven-emblem-clip)"
                        preserveAspectRatio="xMidYMid slice"
                      />
                      <rect
                        x={-34}
                        y={44}
                        width={68}
                        height={21}
                        rx={7}
                        fill="#F59E0B"
                        stroke="#1E293B"
                        strokeWidth={1.8}
                      />
                      <text
                        y={58}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="12"
                        fontWeight="700"
                        letterSpacing="0.1em"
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
                      transform={`translate(${x}, ${y})`}
                      onClick={() => setInspectedIndex(space.index)}
                      className="cursor-pointer"
                    >
                      {(isHighlighted || isInTrail || isInspected) && (
                        <circle
                          r={26}
                          fill="none"
                          stroke={isInTrail ? trailRingColor : '#1E293B'}
                          strokeWidth={3}
                          strokeOpacity={0.9}
                        />
                      )}
                      <circle
                        r={20.5}
                        fill="#1E293B"
                        stroke="#FFFFFF"
                        strokeWidth={2.8}
                        filter="url(#bead-shadow)"
                      />
                      <Pause x={-7} y={-7} width={14} height={14} color="#FFFFFF" />
                      <text
                        y={31.5}
                        textAnchor="middle"
                        fill="#1E293B"
                        stroke="#FAF9F2"
                        strokeWidth={3.4}
                        paintOrder="stroke"
                        fontSize="10.5"
                        fontWeight="700"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {space.index}
                      </text>
                    </g>
                  );
                }

                if (space.kind === 'white') {
                  return (
                    <g
                      key={space.index}
                      transform={`translate(${x}, ${y})`}
                      onClick={() => setInspectedIndex(space.index)}
                      className="cursor-pointer"
                    >
                      {(isHighlighted || isInTrail || isInspected) && (
                        <circle
                          r={26}
                          fill="none"
                          stroke={isInTrail ? trailRingColor : '#2563EB'}
                          strokeWidth={3}
                          strokeOpacity={0.9}
                        />
                      )}
                      <circle
                        r={20.5}
                        fill="#FFFFFF"
                        stroke="#1E293B"
                        strokeWidth={2.6}
                        filter="url(#bead-shadow)"
                      />
                      <circle
                        r={15.5}
                        fill="none"
                        stroke="#94A3B8"
                        strokeWidth={1.1}
                        strokeDasharray="2.5 2.5"
                      />
                      <Sparkles x={-7} y={-7} width={14} height={14} color="#2563EB" />
                      <text
                        y={31.5}
                        textAnchor="middle"
                        fill="#334155"
                        stroke="#FAF9F2"
                        strokeWidth={3.4}
                        paintOrder="stroke"
                        fontSize="10.5"
                        fontWeight="700"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {space.index}
                      </text>
                    </g>
                  );
                }

                const cat = CATEGORIES[space.category!];
                const isExtra = space.category === 'desafio';
                return (
                  <g
                    key={space.index}
                    transform={`translate(${x}, ${y})`}
                    onClick={() => setInspectedIndex(space.index)}
                    className="cursor-pointer"
                  >
                    {(isHighlighted || isInTrail || isInspected) && (
                      <circle
                        r={26}
                        fill="none"
                        stroke={
                          isInTrail
                            ? trailRingColor
                            : cat.colorHex === '#FACC15'
                            ? '#854D0E'
                            : cat.colorHex
                        }
                        strokeWidth={3.2}
                        strokeOpacity={0.9}
                      />
                    )}
                    <circle
                      r={20.5}
                      fill={cat.colorHex}
                      stroke="#FFFFFF"
                      strokeWidth={2.8}
                      filter="url(#bead-shadow)"
                    />
                    <circle
                      r={16}
                      fill="none"
                      stroke={isExtra ? '#FDE68A' : cat.textColorHex}
                      strokeOpacity={isExtra ? 0.9 : 0.25}
                      strokeWidth={isExtra ? 1.5 : 1.1}
                    />
                    <text
                      y={4}
                      textAnchor="middle"
                      fill={cat.textColorHex}
                      fontSize="11"
                      fontWeight="700"
                      style={{ fontFamily: 'var(--font-sans)' }}
                    >
                      {cat.beadLetter}
                    </text>
                    <text
                      y={31.5}
                      textAnchor="middle"
                      fill="#1E293B"
                      stroke="#FAF9F2"
                      strokeWidth={3.4}
                      paintOrder="stroke"
                      fontSize="10.5"
                      fontWeight="700"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {space.index}
                    </text>
                  </g>
                );
              })}

              {/* Pinos Caricatos dos Jogadores */}
              {Array.from(playersBySpace.entries()).map(([spaceIdx, occupants]) => {
                const base = getSpaceCoord(spaceIdx);
                return occupants.map(({ player, isActive }, slotIdx) => {
                  const offset =
                    occupants.length === 1
                      ? { dx: 0, dy: -2 }
                      : PAWN_OFFSETS[slotIdx % PAWN_OFFSETS.length];
                  const px = base.x + offset.dx;
                  const py = base.y + offset.dy;
                  const scale = occupants.length === 1 ? 1 : 0.85;
                  const clickableActive = isActive && canRoll && !player.isBot;

                  return (
                    <g
                      key={player.id}
                      transform={`translate(${px}, ${py}) scale(${scale})`}
                      onClick={() => {
                        if (clickableActive) onRollFromBoard();
                      }}
                      style={{ transition: 'transform 170ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                      className={clickableActive ? 'cursor-pointer' : undefined}
                      filter="url(#pawn-shadow)"
                    >
                      {isActive && (
                        <circle
                          r={23}
                          fill="none"
                          stroke="#2563EB"
                          strokeWidth={2.8}
                          strokeDasharray="4 3"
                        />
                      )}
                      <circle
                        r={17.5}
                        fill={player.colorHex}
                        stroke="#1E293B"
                        strokeWidth={2.4}
                      />
                      <circle
                        r={14.5}
                        fill="none"
                        stroke="#FFFFFF"
                        strokeOpacity={0.75}
                        strokeWidth={1.6}
                      />
                      <foreignObject x={-11} y={-11} width={22} height={22}>
                        <div className="w-full h-full flex items-center justify-center">
                          <TokenIcon
                            shape={player.tokenShape}
                            isBot={player.isBot}
                            className="w-5 h-5"
                          />
                        </div>
                      </foreignObject>
                    </g>
                  );
                });
              })}
            </svg>
          </div>

          {inspectedInfo && (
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
    </div>
  );
}
