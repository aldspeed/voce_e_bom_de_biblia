import { TokenShape } from '../types/game';

interface TokenIconProps {
  shape: TokenShape;
  isBot?: boolean;
  className?: string;
}

export function TokenIcon({ shape, isBot = false, className = 'w-4 h-4' }: TokenIconProps) {
  if (isBot) {
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <line x1="16" y1="3" x2="16" y2="8" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="16" cy="3" r="2.2" fill="#FACC15" stroke="#1E293B" strokeWidth="1.6" />
        <rect x="6" y="8" width="20" height="17" rx="5" fill="#E2E8F0" stroke="#1E293B" strokeWidth="2.2" />
        <circle cx="12" cy="15" r="2.2" fill="#2563EB" />
        <circle cx="20" cy="15" r="2.2" fill="#2563EB" />
        <path d="M11 20.5 Q16 23.5 21 20.5" fill="none" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  switch (shape) {
    case 'crown':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path
            d="M4 22 L6 10 L12 15 L16 7 L20 15 L26 10 L28 22 Z"
            fill="#FDE047"
            stroke="#1E293B"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <rect x="5" y="21.5" width="22" height="4.5" rx="2" fill="#F59E0B" stroke="#1E293B" strokeWidth="2" />
          <circle cx="16" cy="16" r="1.8" fill="#EF4444" />
          <circle cx="10.5" cy="18" r="1.4" fill="#3B82F6" />
          <circle cx="21.5" cy="18" r="1.4" fill="#10B981" />
        </svg>
      );
    case 'anchor':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="11" fill="#FEF3C7" stroke="#1E293B" strokeWidth="2.2" />
          <path d="M7 11 Q16 5 25 11 L23 14 L9 14 Z" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.8" />
          <circle cx="12" cy="17.5" r="1.7" fill="#1E293B" />
          <circle cx="20" cy="17.5" r="1.7" fill="#1E293B" />
          <circle cx="9.5" cy="20" r="1.8" fill="#FB7185" opacity="0.7" />
          <circle cx="22.5" cy="20" r="1.8" fill="#FB7185" opacity="0.7" />
          <path d="M12.5 21 Q16 24.5 19.5 21" fill="none" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'dove':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path
            d="M7 19 C7 12 13 8 18 10 C21 7 25 9 25 13 C25 15 27 16 28 16 C26 18 24 19 22 19 C21 24 14 26 9 23 C6 24 5 22 7 19 Z"
            fill="#FFFFFF"
            stroke="#1E293B"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M12 16 Q15 11 19 15" fill="#E0F2FE" stroke="#1E293B" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="22" cy="13" r="1.4" fill="#1E293B" />
          <path d="M25 15 L29 16 L25 17.5 Z" fill="#F59E0B" stroke="#1E293B" strokeWidth="1.2" />
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path
            d="M16 4 L19.6 11.4 L27.8 12.6 L21.9 18.3 L23.3 26.5 L16 22.6 L8.7 26.5 L10.1 18.3 L4.2 12.6 L12.4 11.4 Z"
            fill="#FDE047"
            stroke="#1E293B"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <circle cx="13.2" cy="15.5" r="1.4" fill="#1E293B" />
          <circle cx="18.8" cy="15.5" r="1.4" fill="#1E293B" />
          <path d="M13.5 19 Q16 21.5 18.5 19" fill="none" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'compass':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="11" fill="#F8FAFC" stroke="#1E293B" strokeWidth="2.2" />
          <polygon points="16,8 19,16 16,14.5 13,16" fill="#EF4444" stroke="#1E293B" strokeWidth="1.3" strokeLinejoin="round" />
          <polygon points="16,24 19,16 16,17.5 13,16" fill="#3B82F6" stroke="#1E293B" strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="16" cy="16" r="2" fill="#FACC15" stroke="#1E293B" strokeWidth="1.2" />
        </svg>
      );
    case 'scroll':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="7" y="7" width="18" height="18" rx="4" fill="#FEF3C7" stroke="#1E293B" strokeWidth="2.1" />
          <circle cx="13" cy="14.5" r="1.5" fill="#1E293B" />
          <circle cx="19" cy="14.5" r="1.5" fill="#1E293B" />
          <path d="M13 19 Q16 21.5 19 19" fill="none" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="10.5" cy="17.5" r="1.4" fill="#FB7185" opacity="0.7" />
          <circle cx="21.5" cy="17.5" r="1.4" fill="#FB7185" opacity="0.7" />
        </svg>
      );
  }
}
