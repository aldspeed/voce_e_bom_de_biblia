interface ReactionOverlayProps {
  type: 'correct' | 'wrong';
  label: string;
}

export function ReactionOverlay({ type, label }: ReactionOverlayProps) {
  const isCorrect = type === 'correct';

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center p-4"
      aria-live="assertive"
    >
      <div
        className={`animate-reaction-pop flex flex-col items-center gap-2.5 px-8 py-6 rounded-3xl shadow-2xl border-4 ${
          isCorrect
            ? 'bg-[#10B981] border-[#FEF08A] text-white'
            : 'bg-[#EF4444] border-[#FDE68A] text-white'
        }`}
      >
        {isCorrect ? (
          /* Caricatura Cartoon: Solzinho sorridente fazendo Joinha Positivo + estrelinhas */
          <svg viewBox="0 0 120 110" className="w-28 h-24 drop-shadow-md" aria-hidden="true">
            {/* Estrelinhas de festa */}
            <path
              d="M18 24 L21 16 L24 24 L32 27 L24 30 L21 38 L18 30 L10 27 Z"
              fill="#FDE047"
              stroke="#1E293B"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d="M98 16 L100 10 L102 16 L108 18 L102 20 L100 26 L98 20 L92 18 Z"
              fill="#FDE047"
              stroke="#1E293B"
              strokeWidth="2"
              strokeLinejoin="round"
            />

            {/* Rosto caricato feliz */}
            <circle cx="46" cy="56" r="28" fill="#FDE047" stroke="#1E293B" strokeWidth="3.2" />
            <path d="M34 49 Q37 44 40 49" fill="none" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
            <path d="M51 49 Q54 44 57 49" fill="none" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
            <circle cx="32" cy="57" r="4" fill="#FB7185" opacity="0.7" />
            <circle cx="59" cy="57" r="4" fill="#FB7185" opacity="0.7" />
            <path d="M35 61 Q46 74 57 61 Z" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.6" strokeLinejoin="round" />

            {/* Mão cartoon fazendo joinha pra cima */}
            <g transform="translate(68, 22)">
              <path
                d="M14 26 L14 10 C14 4 23 4 23 11 L23 24 L33 24 C38 24 40 29 38 33 C41 36 39 41 36 43 C38 47 36 52 31 53 C32 57 29 61 24 61 L10 61 L10 26 Z"
                fill="#FFFFFF"
                stroke="#1E293B"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <rect x="2" y="27" width="10" height="34" rx="4" fill="#3B82F6" stroke="#1E293B" strokeWidth="3" />
              <line x1="25" y1="33" x2="36" y2="33" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="25" y1="43" x2="35" y2="43" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="25" y1="53" x2="31" y2="53" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
            </g>
          </svg>
        ) : (
          /* Caricatura Cartoon: Rostinho tonto cômico + Joinha ao Contrário */
          <svg viewBox="0 0 120 110" className="w-28 h-24 drop-shadow-md" aria-hidden="true">
            {/* Gotinha de suor caricata */}
            <path
              d="M18 28 C18 28 12 37 12 41 A6 6 0 0 0 24 41 C24 37 18 28 18 28 Z"
              fill="#BAE6FD"
              stroke="#1E293B"
              strokeWidth="2.2"
            />

            {/* Rosto caricato atrapalhado */}
            <circle cx="46" cy="54" r="28" fill="#FED7AA" stroke="#1E293B" strokeWidth="3.2" />
            {/* Olhos em X cômico */}
            <path d="M33 44 L40 51 M40 44 L33 51" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M51 44 L58 51 M58 44 L51 51" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
            {/* Boquinha ondulada */}
            <path
              d="M35 64 Q40 59 46 64 Q52 69 57 64"
              fill="none"
              stroke="#1E293B"
              strokeWidth="2.8"
              strokeLinecap="round"
            />

            {/* Mão cartoon fazendo joinha para baixo */}
            <g transform="translate(68, 26)">
              <path
                d="M14 38 L14 56 C14 62 23 62 23 55 L23 41 L33 41 C38 41 40 36 38 32 C41 29 39 24 36 22 C38 18 36 13 31 12 C32 8 29 4 24 4 L10 4 L10 38 Z"
                fill="#FFFFFF"
                stroke="#1E293B"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <rect x="2" y="4" width="10" height="34" rx="4" fill="#F59E0B" stroke="#1E293B" strokeWidth="3" />
              <line x1="25" y1="13" x2="31" y2="13" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="25" y1="22" x2="35" y2="22" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="25" y1="32" x2="36" y2="32" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
            </g>
          </svg>
        )}

        <p className="text-xl sm:text-2xl font-display font-bold tracking-tight text-center drop-shadow-xs">
          {label}
        </p>
      </div>
    </div>
  );
}
