interface FullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

interface LockableOrientation {
  lock?: (orientation: 'landscape' | 'portrait' | 'any' | 'natural') => Promise<void>;
  unlock?: () => void;
}

export function isNativeFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDocument;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

export async function tryLockLandscapeOrientation(): Promise<boolean> {
  if (typeof screen === 'undefined' || !screen.orientation) return false;
  try {
    const orientation = screen.orientation as LockableOrientation;
    if (typeof orientation.lock === 'function') {
      await orientation.lock('landscape');
      return true;
    }
  } catch {
    // Alguns navegadores ou iframes restringem trava de orientação sem tela cheia nativa
  }
  return false;
}

export async function enterLandscapeFullscreen(): Promise<boolean> {
  let entered = false;
  if (typeof document !== 'undefined') {
    const root = document.documentElement as FullscreenElement;
    try {
      if (!isNativeFullscreen()) {
        if (typeof root.requestFullscreen === 'function') {
          await root.requestFullscreen({ navigationUI: 'hide' }).catch(() => root.requestFullscreen());
          entered = true;
        } else if (typeof root.webkitRequestFullscreen === 'function') {
          await root.webkitRequestFullscreen();
          entered = true;
        }
      } else {
        entered = true;
      }
    } catch {
      // Caso o ambiente bloqueie Fullscreen API nativa, mantemos o modo expandido na janela
    }
  }

  await tryLockLandscapeOrientation();
  return entered;
}

export async function exitLandscapeFullscreen(): Promise<void> {
  try {
    const orientation = screen.orientation as LockableOrientation | undefined;
    orientation?.unlock?.();
  } catch {
    // Ignore
  }

  if (typeof document === 'undefined') return;
  const doc = document as FullscreenDocument;
  try {
    if (doc.fullscreenElement && typeof doc.exitFullscreen === 'function') {
      await doc.exitFullscreen();
    } else if (doc.webkitFullscreenElement && typeof doc.webkitExitFullscreen === 'function') {
      await doc.webkitExitFullscreen();
    }
  } catch {
    // Ignore
  }
}
