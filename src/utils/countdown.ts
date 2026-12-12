import { useEffect, useState } from 'react';

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  formatted: string;
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function getEventCountdown(): CountdownParts {
  const now = Date.now();
  // Anchored rolling 7-day European Matchweek event cycle
  const remaining = WEEK_MS - (now % WEEK_MS);
  const totalSec = Math.max(0, Math.floor(remaining / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    days,
    hours,
    minutes,
    seconds,
    formatted: `${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`,
  };
}

export function useLegendsCountdown(): CountdownParts {
  const [countdown, setCountdown] = useState<CountdownParts>(() => getEventCountdown());

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(getEventCountdown());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return countdown;
}
