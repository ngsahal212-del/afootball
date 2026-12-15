import React from 'react';
import * as THREE from 'three';

interface NxLogoMarkProps {
  size?: number;
  variant?: 'dark' | 'light' | 'ringed';
  className?: string;
}

/**
 * Circular black-and-white NX SPORTS emblem matching the uploaded promotional artwork.
 */
export const NxLogoMark: React.FC<NxLogoMarkProps> = ({
  size = 34,
  variant = 'dark',
  className = '',
}) => {
  const isLight = variant === 'light';
  const fill = isLight ? '#F8FAFC' : '#050608';
  const textFill = isLight ? '#050608' : '#FFFFFF';
  const stroke =
    variant === 'ringed'
      ? 'rgba(255,255,255,0.85)'
      : isLight
        ? 'rgba(15,23,42,0.18)'
        : 'rgba(255,255,255,0.22)';

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`inline-block shrink-0 select-none ${className}`}
      aria-label="NX SPORTS Logo"
    >
      <defs>
        <radialGradient id="nxDiscGrad" cx="38%" cy="32%" r="72%">
          <stop offset="0%" stopColor={isLight ? '#FFFFFF' : '#181C24'} />
          <stop offset="55%" stopColor={fill} />
          <stop offset="100%" stopColor={isLight ? '#E2E8F0' : '#000000'} />
        </radialGradient>
      </defs>
      <circle
        cx="60"
        cy="60"
        r="57"
        fill="url(#nxDiscGrad)"
        stroke={stroke}
        strokeWidth="2.5"
      />
      {/* Subtle inner hairline ring */}
      <circle
        cx="60"
        cy="60"
        r="52"
        fill="none"
        stroke={isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.12)'}
        strokeWidth="1"
      />
      {/* Italic athletic NX monogram matching reference badge */}
      <g transform="translate(60 63) skewX(-13) translate(-60 -63)">
        <text
          x="60"
          y="74"
          textAnchor="middle"
          fill={textFill}
          fontFamily="'Barlow Condensed', 'Oswald', 'Arial Black', sans-serif"
          fontWeight="900"
          fontSize="50"
          letterSpacing="-2"
        >
          NX
        </text>
      </g>
    </svg>
  );
};

/**
 * High-resolution circular B&W NX emblem CanvasTexture for the 3D WebGL intro medallion.
 */
export function createNxMedallionTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(196, 170, 20, 256, 256, 256);
  grad.addColorStop(0, '#1B1F27');
  grad.addColorStop(0.55, '#07080B');
  grad.addColorStop(1, '#000000');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle brushed metal highlight ring near rim
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(256, 256, 238, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(256, 256, 218, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp white slanted NX monogram matching reference
  ctx.save();
  ctx.translate(256, 268);
  ctx.transform(1, 0, -0.23, 1, 0, 0);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 220px "Barlow Condensed", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255, 255, 255, 0.35)';
  ctx.shadowBlur = 18;
  ctx.fillText('NX', 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
