import { useEffect, useState } from 'react';

export interface ViewportModeState {
  width: number;
  height: number;
  orientation: 'landscape' | 'portrait';
  isMobileLandscape: boolean;
  isUltraCompactLandscape: boolean;
  isMobilePortrait: boolean;
}

function readViewportState(): ViewportModeState {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      height: 720,
      orientation: 'landscape',
      isMobileLandscape: false,
      isUltraCompactLandscape: false,
      isMobilePortrait: false,
    };
  }

  const vv = window.visualViewport;
  const width = Math.round(vv?.width ?? window.innerWidth);
  const height = Math.round(vv?.height ?? window.innerHeight);
  const orientation = width > height ? 'landscape' : 'portrait';
  const isMobileLandscape = orientation === 'landscape' && height <= 560;
  const isUltraCompactLandscape = orientation === 'landscape' && height <= 430;
  const isMobilePortrait = orientation === 'portrait' && width < 768;

  return {
    width,
    height,
    orientation,
    isMobileLandscape,
    isUltraCompactLandscape,
    isMobilePortrait,
  };
}

export function useViewportMode(): ViewportModeState {
  const [viewport, setViewport] = useState<ViewportModeState>(() => readViewportState());

  useEffect(() => {
    const update = () => {
      const next = readViewportState();
      setViewport((prev) =>
        prev.width === next.width &&
        prev.height === next.height &&
        prev.orientation === next.orientation &&
        prev.isMobileLandscape === next.isMobileLandscape &&
        prev.isUltraCompactLandscape === next.isUltraCompactLandscape &&
        prev.isMobilePortrait === next.isMobilePortrait
          ? prev
          : next
      );
    };

    const handleOrientation = () => {
      update();
      window.setTimeout(update, 120);
      window.setTimeout(update, 300);
    };

    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', handleOrientation);
    window.visualViewport?.addEventListener('resize', update);

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', handleOrientation);
      window.visualViewport?.removeEventListener('resize', update);
    };
  }, []);

  return viewport;
}
