import React, { useEffect, useState } from 'react';
import { UPLOADED_LOGO_PATH, loadProcessedTriangleLogo } from '../utils/logoTexture';

interface AfootballLogoMarkProps {
  size?: number;
  className?: string;
}

export const AfootballLogoMark: React.FC<AfootballLogoMarkProps> = ({
  size = 34,
  className = '',
}) => {
  const [src, setSrc] = useState<string>('');

  useEffect(() => {
    let active = true;
    loadProcessedTriangleLogo()
      .then(({ dataUrl }) => {
        if (active) setSrc(dataUrl);
      })
      .catch(() => {
        if (active) setSrc(UPLOADED_LOGO_PATH);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!src) {
    return (
      <span
        style={{ width: size, height: size }}
        className={`inline-block shrink-0 ${className}`}
        aria-hidden="true"
      />
    );
  }

  return (
    <img
      src={src}
      alt="AFOOTBALL Logo"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`inline-block object-contain shrink-0 select-none drop-shadow-[0_0_10px_rgba(255,255,255,0.45)] ${className}`}
    />
  );
};
