import { motion, AnimatePresence } from 'motion/react';

export interface Dice3DFaceRotation {
  rx: number;
  ry: number;
}

// Rotações exatas para trazer cada face (1..6) para a frente (+Z) com leve inclinação 3D
const FACE_ROTATIONS: Record<number, Dice3DFaceRotation> = {
  1: { rx: 0, ry: 0 },       // Front
  2: { rx: -90, ry: 0 },     // Top
  3: { rx: 0, ry: -90 },     // Right
  4: { rx: 0, ry: 90 },      // Left
  5: { rx: 90, ry: 0 },      // Bottom
  6: { rx: 0, ry: 180 },     // Back
};

const PIP_LAYOUTS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [27, 27],
    [73, 73],
  ],
  3: [
    [27, 27],
    [50, 50],
    [73, 73],
  ],
  4: [
    [27, 27],
    [73, 27],
    [27, 73],
    [73, 73],
  ],
  5: [
    [27, 27],
    [73, 27],
    [50, 50],
    [27, 73],
    [73, 73],
  ],
  6: [
    [27, 24],
    [73, 24],
    [27, 50],
    [73, 50],
    [27, 76],
    [73, 76],
  ],
};

function DiceFace({
  faceValue,
  size,
  transform,
  shade,
}: {
  faceValue: number;
  size: number;
  transform: string;
  shade: string;
}) {
  const pips = PIP_LAYOUTS[faceValue] ?? PIP_LAYOUTS[1];
  const radius = Math.max(8, Math.round(size * 0.16));

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        width: size,
        height: size,
        transform,
        backfaceVisibility: 'hidden',
        borderRadius: radius,
        background: shade,
        border: '2px solid #334155',
        boxShadow: 'inset 0 2px 5px rgba(255,255,255,0.85), inset 0 -3px 6px rgba(148,163,184,0.35)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full">
        {pips.map(([cx, cy], idx) => (
          <g key={idx}>
            <circle
              cx={cx}
              cy={cy + 2}
              r={9.5}
              fill="rgba(255,255,255,0.65)"
            />
            <circle
              cx={cx}
              cy={cy}
              r={9}
              fill={faceValue === 1 ? '#DC2626' : '#1E293B'}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}

interface Dice3DCubeProps {
  value: number;
  size?: number;
  rotateX?: number;
  rotateY?: number;
  rotateZ?: number;
}

export function Dice3DCube({
  value,
  size = 56,
  rotateX,
  rotateY,
  rotateZ = 0,
}: Dice3DCubeProps) {
  const target = FACE_ROTATIONS[value] ?? FACE_ROTATIONS[1];
  const rx = rotateX ?? target.rx - 16;
  const ry = rotateY ?? target.ry + 18;
  const half = size / 2;

  return (
    <div
      style={{
        width: size,
        height: size,
        perspective: size * 10,
      }}
    >
      <div
        style={{
          width: size,
          height: size,
          position: 'relative',
          transformStyle: 'preserve-3d',
          transform: `rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rotateZ}deg)`,
          transition: 'transform 280ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <DiceFace
          faceValue={1}
          size={size}
          transform={`translateZ(${half}px)`}
          shade="linear-gradient(145deg, #FFFDF7 0%, #F5EFE0 100%)"
        />
        <DiceFace
          faceValue={6}
          size={size}
          transform={`rotateY(180deg) translateZ(${half}px)`}
          shade="linear-gradient(145deg, #FBF7EC 0%, #EDE4CE 100%)"
        />
        <DiceFace
          faceValue={3}
          size={size}
          transform={`rotateY(90deg) translateZ(${half}px)`}
          shade="linear-gradient(145deg, #F8F2E4 0%, #E7DEC8 100%)"
        />
        <DiceFace
          faceValue={4}
          size={size}
          transform={`rotateY(-90deg) translateZ(${half}px)`}
          shade="linear-gradient(145deg, #F8F2E4 0%, #E7DEC8 100%)"
        />
        <DiceFace
          faceValue={2}
          size={size}
          transform={`rotateX(90deg) translateZ(${half}px)`}
          shade="linear-gradient(145deg, #FFFFFF 0%, #F4EEDF 100%)"
        />
        <DiceFace
          faceValue={5}
          size={size}
          transform={`rotateX(-90deg) translateZ(${half}px)`}
          shade="linear-gradient(145deg, #EFE7D3 0%, #DFD3BA 100%)"
        />
      </div>
    </div>
  );
}

interface BoardDiceOverlayProps {
  value: number;
  rolling: boolean;
  showLanded: boolean;
  rollId: number;
  canRoll: boolean;
  isBotTurn: boolean;
  isRemoteTurn?: boolean;
  playerName: string;
  onRoll: () => void;
}

export function BoardDiceOverlay({
  value,
  rolling,
  showLanded,
  rollId,
  canRoll,
  isBotTurn,
  isRemoteTurn = false,
  playerName,
  onRoll,
}: BoardDiceOverlayProps) {
  const isThrowingStage = rolling || showLanded;
  const target = FACE_ROTATIONS[value] ?? FACE_ROTATIONS[1];
  const cubeSize = 86;
  const half = cubeSize / 2;

  // Cada lançamento recebe rotação multi-eixo e posição final orgânica no centro do tabuleiro
  const extraSpinX = 720 + (rollId % 2) * 360;
  const extraSpinY = 720 + ((rollId + 1) % 2) * 360;
  const landOffsetX = ((rollId * 31) % 46) - 23;
  const landOffsetY = ((rollId * 43) % 26) - 13;

  const finalRx = extraSpinX + target.rx - 15;
  const finalRy = extraSpinY + target.ry + 16;

  return (
    <>
      {/* Bandeja discreta no canto superior esquerdo (área de céu/nuvens) para clicar e jogar */}
      {!isThrowingStage && (
        <div className="absolute top-2 left-2 sm:top-3 sm:left-3 z-20 origin-top-left scale-[0.78] sm:scale-95 md:scale-100">
          <button
            type="button"
            onClick={onRoll}
            disabled={!canRoll || isBotTurn || isRemoteTurn}
            title={
              canRoll && !isBotTurn && !isRemoteTurn
                ? `Lançar dado 3D sobre o tabuleiro (${playerName})`
                : `Dado mostrando ${value}`
            }
            className={`group flex items-center gap-2.5 rounded-2xl px-3 py-2 bg-[#FFFDF7]/92 border-2 border-[#334155] shadow-md transition-transform duration-150 ${
              canRoll && !isBotTurn && !isRemoteTurn
                ? 'cursor-pointer hover:scale-105 active:scale-95 ring-2 ring-[#2563EB]/30'
                : 'cursor-default opacity-90'
            }`}
          >
            <Dice3DCube value={value} size={42} />
            <div className="text-left pr-0.5">
              <p className="text-[11px] font-bold text-[#1E293B] leading-tight whitespace-nowrap">
                {canRoll && !isBotTurn && !isRemoteTurn ? 'Lançar Dado' : `Dado: ${value}`}
              </p>
              <p className="text-[10px] font-medium text-[#475569] leading-tight whitespace-nowrap">
                {canRoll && !isBotTurn && !isRemoteTurn ? 'Jogar no tabuleiro' : playerName}
              </p>
            </div>
          </button>
        </div>
      )}

      {/* Lançamento 3D animado diretamente sobre o centro do tabuleiro */}
      <AnimatePresence>
        {isThrowingStage && (
          <motion.div
            key={`throw-${rollId}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.72, transition: { duration: 0.22 } }}
            className="absolute inset-0 z-30 pointer-events-none flex items-center justify-center scale-75 sm:scale-95 md:scale-100"
          >
            <div className="relative flex flex-col items-center justify-center">
              {/* Sombra realista projetada no gramado do tabuleiro acompanhando a altura dos quiques */}
              <motion.div
                initial={{ x: -165, y: 38, scale: 0.35, opacity: 0.15 }}
                animate={{
                  x: [-165, -45, landOffsetX - 6, landOffsetX, landOffsetX, landOffsetX, landOffsetX],
                  y: [38, 44, 46, 46, 46, 46, 46],
                  scale: [0.35, 0.6, 1.05, 0.72, 1.02, 0.9, 1],
                  opacity: [0.15, 0.25, 0.48, 0.3, 0.46, 0.38, 0.48],
                }}
                transition={{
                  duration: 0.84,
                  times: [0, 0.24, 0.48, 0.64, 0.78, 0.9, 1],
                  ease: 'easeOut',
                }}
                className="w-24 h-7 rounded-full bg-[#0F172A] blur-[4px]"
              />

              {/* Voo parabólico com 2 quiques no tabuleiro */}
              <motion.div
                initial={{ x: -200, y: -150, scale: 0.6 }}
                animate={{
                  x: [-200, -65, landOffsetX - 8, landOffsetX, landOffsetX, landOffsetX, landOffsetX],
                  y: [-150, -92, 6, -34, 2, -11, 0],
                  scale: [0.6, 1.16, 0.96, 1.07, 0.99, 1.02, 1],
                }}
                transition={{
                  duration: 0.84,
                  times: [0, 0.24, 0.48, 0.64, 0.78, 0.9, 1],
                  ease: 'easeOut',
                }}
                style={{
                  position: 'relative',
                  marginTop: -96,
                  perspective: 950,
                }}
              >
                <motion.div
                  initial={{ rotateX: 0, rotateY: 0, rotateZ: -25 }}
                  animate={{
                    rotateX: finalRx,
                    rotateY: finalRy,
                    rotateZ: 0,
                  }}
                  transition={{
                    duration: 0.82,
                    ease: [0.16, 0.84, 0.28, 1],
                  }}
                  style={{
                    width: cubeSize,
                    height: cubeSize,
                    position: 'relative',
                    transformStyle: 'preserve-3d',
                  }}
                >
                  <DiceFace
                    faceValue={1}
                    size={cubeSize}
                    transform={`translateZ(${half}px)`}
                    shade="linear-gradient(145deg, #FFFDF7 0%, #F5EFE0 100%)"
                  />
                  <DiceFace
                    faceValue={6}
                    size={cubeSize}
                    transform={`rotateY(180deg) translateZ(${half}px)`}
                    shade="linear-gradient(145deg, #FBF7EC 0%, #EDE4CE 100%)"
                  />
                  <DiceFace
                    faceValue={3}
                    size={cubeSize}
                    transform={`rotateY(90deg) translateZ(${half}px)`}
                    shade="linear-gradient(145deg, #F8F2E4 0%, #E7DEC8 100%)"
                  />
                  <DiceFace
                    faceValue={4}
                    size={cubeSize}
                    transform={`rotateY(-90deg) translateZ(${half}px)`}
                    shade="linear-gradient(145deg, #F8F2E4 0%, #E7DEC8 100%)"
                  />
                  <DiceFace
                    faceValue={2}
                    size={cubeSize}
                    transform={`rotateX(90deg) translateZ(${half}px)`}
                    shade="linear-gradient(145deg, #FFFFFF 0%, #F4EEDF 100%)"
                  />
                  <DiceFace
                    faceValue={5}
                    size={cubeSize}
                    transform={`rotateX(-90deg) translateZ(${half}px)`}
                    shade="linear-gradient(145deg, #EFE7D3 0%, #DFD3BA 100%)"
                  />
                </motion.div>
              </motion.div>

              {/* Resultado destacado assim que o dado assenta sobre o tabuleiro */}
              {!rolling && showLanded && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.18 }}
                  style={{ transform: `translateX(${landOffsetX}px)` }}
                  className="mt-7 px-3.5 py-1.5 rounded-xl bg-[#1E293B] text-white border-2 border-[#FFFDF7] shadow-lg text-sm font-display font-bold tracking-wide tabular-nums"
                >
                  Tirou {value}!
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
