import React from 'react';
import { TeamId } from '../types/game';

interface ClubCrestProps {
  teamId: TeamId;
  size?: number;
  className?: string;
}

export const ClubCrest: React.FC<ClubCrestProps> = ({ teamId, size = 36, className = '' }) => {
  if (teamId === 'real-madrid') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
        <path d="M16 10L20 5L24 9L28 5L32 10H16Z" fill="#D4AF37" />
        <circle cx="24" cy="27" r="14" fill="#F8FAFC" stroke="#D4AF37" strokeWidth="2.5" />
        <path d="M13 33L35 19" stroke="#1E3A8A" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="24" cy="27" r="10.5" stroke="#D4AF37" strokeWidth="1.2" opacity="0.6" />
        <text
          x="24"
          y="30"
          textAnchor="middle"
          fill="#0F172A"
          fontSize="10"
          fontWeight="800"
          fontFamily="Barlow Condensed, sans-serif"
        >
          RM
        </text>
      </svg>
    );
  }

  if (teamId === 'barcelona') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
        <path
          d="M10 10H38V24C38 33.5 31 40 24 43C17 40 10 33.5 10 24V10Z"
          fill="#004D98"
          stroke="#EDBB00"
          strokeWidth="2.4"
        />
        <path d="M12 12H24V23H12V12Z" fill="#F8FAFC" />
        <path d="M17 12V23M12 17.5H24" stroke="#DC2626" strokeWidth="2.5" />
        <path d="M24 12H36V23H24V12Z" fill="#EDBB00" />
        <path d="M27 12V23M31 12V23M35 12V23" stroke="#DC2626" strokeWidth="2" />
        <path d="M12 24H36V28C35 34.5 29.5 39 24 41C18.5 39 13 34.5 12 28V24Z" fill="#004D98" />
        <path d="M18 24V38M24 24V40M30 24V38" stroke="#A50044" strokeWidth="3.2" />
        <circle cx="24" cy="31" r="3.6" fill="#EDBB00" />
      </svg>
    );
  }

  if (teamId === 'man-city') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
        <circle cx="24" cy="24" r="18" fill="#6CABDD" stroke="#FFFFFF" strokeWidth="2.5" />
        <circle cx="24" cy="24" r="13.5" fill="#1C2C5B" stroke="#D4AF37" strokeWidth="1.2" />
        <path d="M16 17H32V25C32 30.5 28 34 24 35.5C20 34 16 30.5 16 25V17Z" fill="#6CABDD" />
        <path d="M18 22H30L28 26H20L18 22Z" fill="#D4AF37" />
        <path d="M17 28.5Q20.5 27 24 28.5T31 28.5" stroke="#FFFFFF" strokeWidth="1.8" fill="none" />
      </svg>
    );
  }

  // Arsenal
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path
        d="M11 9H37V23C37 33 30.5 39.5 24 42.5C17.5 39.5 11 33 11 23V9Z"
        fill="#EF0107"
        stroke="#FFFFFF"
        strokeWidth="2.4"
      />
      <path
        d="M14 12H34V22.5C34 30.5 29 36 24 38.5C19 36 14 30.5 14 22.5V12Z"
        stroke="#9C824A"
        strokeWidth="1.4"
      />
      <rect x="17" y="23" width="14" height="4" rx="1.5" fill="#9C824A" />
      <circle cx="21" cy="28.5" r="3" fill="#0F172A" stroke="#9C824A" strokeWidth="1.3" />
      <path d="M27 27H32" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
};
