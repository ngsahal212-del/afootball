import React from 'react';
import { PlayerCard } from '../types/game';

export interface PlayerNationality {
  country: string;
  code: string;
}

export const PLAYER_NATIONALITIES: Record<string, PlayerNationality> = {
  c_courtois: { country: 'Belgium', code: 'BE' },
  c_carvajal: { country: 'Spain', code: 'ES' },
  c_rudiger: { country: 'Germany', code: 'DE' },
  c_saliba: { country: 'France', code: 'FR' },
  c_balde: { country: 'Spain', code: 'ES' },
  c_rice: { country: 'England', code: 'ENG' },
  c_pedri: { country: 'Spain', code: 'ES' },
  c_valverde: { country: 'Uruguay', code: 'UY' },
  c_saka: { country: 'England', code: 'ENG' },
  c_havertz: { country: 'Germany', code: 'DE' },
  c_raphinha: { country: 'Brazil', code: 'BR' },

  c_raya: { country: 'Spain', code: 'ES' },
  c_mendy: { country: 'France', code: 'FR' },
  c_ake: { country: 'Netherlands', code: 'NL' },
  c_cubarsi: { country: 'Spain', code: 'ES' },
  c_tchouameni: { country: 'France', code: 'FR' },
  c_merino: { country: 'Spain', code: 'ES' },
  c_martinelli: { country: 'Brazil', code: 'BR' },
  c_ederson: { country: 'Brazil', code: 'BR' },
  c_kounde: { country: 'France', code: 'FR' },
  c_gvardiol: { country: 'Croatia', code: 'HR' },

  c_gabriel: { country: 'Brazil', code: 'BR' },
  c_odegaard: { country: 'Norway', code: 'NO' },
  c_foden: { country: 'England', code: 'ENG' },
  c_rodrygo: { country: 'Brazil', code: 'BR' },
  c_terstegen: { country: 'Germany', code: 'DE' },
  c_dias: { country: 'Portugal', code: 'PT' },
  c_debruyne: { country: 'Belgium', code: 'BE' },
  c_lewandowski: { country: 'Poland', code: 'PL' },
  c_yamal: { country: 'Spain', code: 'ES' },

  c_ronaldo_107: { country: 'Portugal', code: 'PT' },
  c_messi_106: { country: 'Argentina', code: 'AR' },
  c_neymar_106: { country: 'Brazil', code: 'BR' },
  c_mbappe_106: { country: 'France', code: 'FR' },
  c_pele_ic: { country: 'Brazil', code: 'BR' },
  c_cruyff_ic: { country: 'Netherlands', code: 'NL' },
  c_puskas_ic: { country: 'Hungary', code: 'HU' },
  c_batistuta_sp: { country: 'Argentina', code: 'AR' },
  c_owen_sp: { country: 'England', code: 'ENG' },
  c_bergkamp_sp: { country: 'Netherlands', code: 'NL' },
  c_kaka_leg: { country: 'Brazil', code: 'BR' },
  c_gerrard_leg: { country: 'England', code: 'ENG' },
  c_rodri: { country: 'Spain', code: 'ES' },
  c_haaland: { country: 'Norway', code: 'NO' },
  c_vinicius: { country: 'Brazil', code: 'BR' },
  c_bellingham: { country: 'England', code: 'ENG' },

  c_buffon: { country: 'Italy', code: 'IT' },
  c_casillas: { country: 'Spain', code: 'ES' },
  c_alisson: { country: 'Brazil', code: 'BR' },
  c_donnarumma: { country: 'Italy', code: 'IT' },
  c_oblak: { country: 'Slovenia', code: 'SI' },
  c_martinez: { country: 'Argentina', code: 'AR' },

  c_maldini: { country: 'Italy', code: 'IT' },
  c_beckenbauer: { country: 'Germany', code: 'DE' },
  c_ramos: { country: 'Spain', code: 'ES' },
  c_vandijk: { country: 'Netherlands', code: 'NL' },
  c_araujo: { country: 'Uruguay', code: 'UY' },
  c_militao: { country: 'Brazil', code: 'BR' },

  c_rcarlos: { country: 'Brazil', code: 'BR' },
  c_ashleycole: { country: 'England', code: 'ENG' },
  c_theo: { country: 'France', code: 'FR' },
  c_davies: { country: 'Canada', code: 'CA' },
  c_robertson: { country: 'Scotland', code: 'SCO' },
  c_nunomendes: { country: 'Portugal', code: 'PT' },

  c_cafu: { country: 'Brazil', code: 'BR' },
  c_lahm: { country: 'Germany', code: 'DE' },
  c_hakimi: { country: 'Morocco', code: 'MA' },
  c_trent: { country: 'England', code: 'ENG' },
  c_walker: { country: 'England', code: 'ENG' },
  c_frimpong: { country: 'Netherlands', code: 'NL' },

  c_vieira: { country: 'France', code: 'FR' },
  c_makelele: { country: 'France', code: 'FR' },
  c_busquets: { country: 'Spain', code: 'ES' },
  c_kante: { country: 'France', code: 'FR' },
  c_caicedo: { country: 'Ecuador', code: 'EC' },
  c_camavinga: { country: 'France', code: 'FR' },

  c_xavi: { country: 'Spain', code: 'ES' },
  c_iniesta: { country: 'Spain', code: 'ES' },
  c_modric: { country: 'Croatia', code: 'HR' },
  c_kroos: { country: 'Germany', code: 'DE' },
  c_dejong: { country: 'Netherlands', code: 'NL' },
  c_macallister: { country: 'Argentina', code: 'AR' },

  c_maradona: { country: 'Argentina', code: 'AR' },
  c_zidane: { country: 'France', code: 'FR' },
  c_ronaldinho: { country: 'Brazil', code: 'BR' },
  c_musiala: { country: 'Germany', code: 'DE' },
  c_wirtz: { country: 'Germany', code: 'DE' },

  c_henry: { country: 'France', code: 'FR' },
  c_ribery: { country: 'France', code: 'FR' },
  c_leao: { country: 'Portugal', code: 'PT' },
  c_kvara: { country: 'Georgia', code: 'GE' },
  c_doku: { country: 'Belgium', code: 'BE' },

  c_figo: { country: 'Portugal', code: 'PT' },
  c_robben: { country: 'Netherlands', code: 'NL' },
  c_salah: { country: 'Egypt', code: 'EG' },
  c_palmer: { country: 'England', code: 'ENG' },

  c_r9: { country: 'Brazil', code: 'BR' },
  c_vanbasten: { country: 'Netherlands', code: 'NL' },
  c_kane: { country: 'England', code: 'ENG' },
  c_lautaro: { country: 'Argentina', code: 'AR' },
};

const GENERATED_COUNTRY_POOL: PlayerNationality[] = [
  { country: 'Brazil', code: 'BR' },
  { country: 'Argentina', code: 'AR' },
  { country: 'Portugal', code: 'PT' },
  { country: 'France', code: 'FR' },
  { country: 'Spain', code: 'ES' },
  { country: 'Italy', code: 'IT' },
  { country: 'Germany', code: 'DE' },
  { country: 'Belgium', code: 'BE' },
  { country: 'Netherlands', code: 'NL' },
  { country: 'England', code: 'ENG' },
  { country: 'Scotland', code: 'SCO' },
  { country: 'Uruguay', code: 'UY' },
  { country: 'Croatia', code: 'HR' },
  { country: 'Norway', code: 'NO' },
  { country: 'Poland', code: 'PL' },
  { country: 'Hungary', code: 'HU' },
  { country: 'Slovenia', code: 'SI' },
  { country: 'Canada', code: 'CA' },
  { country: 'Morocco', code: 'MA' },
  { country: 'Ecuador', code: 'EC' },
  { country: 'Georgia', code: 'GE' },
  { country: 'Egypt', code: 'EG' },
];

export function getPlayerNationality(card: PlayerCard): PlayerNationality {
  if (PLAYER_NATIONALITIES[card.id]) {
    return PLAYER_NATIONALITIES[card.id];
  }
  let hash = 0;
  const seed = `${card.id}:${card.name}`;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return GENERATED_COUNTRY_POOL[hash % GENERATED_COUNTRY_POOL.length];
}

export const CountryFlagSvg: React.FC<{
  code: string;
  title?: string;
  className?: string;
}> = ({ code, title, className = 'h-3 w-4' }) => {
  return (
    <svg
      viewBox="0 0 24 16"
      className={`shrink-0 rounded-[2px] ring-1 ring-black/40 ${className}`}
      aria-label={title ?? code}
    >
      {code === 'BR' && (
        <>
          <rect width="24" height="16" fill="#009C3B" />
          <polygon points="12,2 22,8 12,14 2,8" fill="#FFDF00" />
          <circle cx="12" cy="8" r="3.4" fill="#002776" />
        </>
      )}
      {code === 'AR' && (
        <>
          <rect width="24" height="5.3" y="0" fill="#74ACDF" />
          <rect width="24" height="5.4" y="5.3" fill="#FFFFFF" />
          <rect width="24" height="5.3" y="10.7" fill="#74ACDF" />
          <circle cx="12" cy="8" r="1.9" fill="#F6B40E" />
        </>
      )}
      {code === 'PT' && (
        <>
          <rect width="9.5" height="16" x="0" fill="#006600" />
          <rect width="14.5" height="16" x="9.5" fill="#FF0000" />
          <circle cx="9.5" cy="8" r="2.6" fill="#FFDF00" />
        </>
      )}
      {code === 'FR' && (
        <>
          <rect width="8" height="16" x="0" fill="#0055A4" />
          <rect width="8" height="16" x="8" fill="#FFFFFF" />
          <rect width="8" height="16" x="16" fill="#EF4135" />
        </>
      )}
      {code === 'ES' && (
        <>
          <rect width="24" height="4" y="0" fill="#AA151B" />
          <rect width="24" height="8" y="4" fill="#F1BF00" />
          <rect width="24" height="4" y="12" fill="#AA151B" />
          <rect width="2.4" height="3.2" x="5.5" y="6.4" rx="0.6" fill="#AA151B" />
        </>
      )}
      {code === 'IT' && (
        <>
          <rect width="8" height="16" x="0" fill="#009246" />
          <rect width="8" height="16" x="8" fill="#FFFFFF" />
          <rect width="8" height="16" x="16" fill="#CE2B37" />
        </>
      )}
      {code === 'DE' && (
        <>
          <rect width="24" height="5.3" y="0" fill="#111111" />
          <rect width="24" height="5.4" y="5.3" fill="#DD0000" />
          <rect width="24" height="5.3" y="10.7" fill="#FFCE00" />
        </>
      )}
      {code === 'BE' && (
        <>
          <rect width="8" height="16" x="0" fill="#111111" />
          <rect width="8" height="16" x="8" fill="#FDDA24" />
          <rect width="8" height="16" x="16" fill="#EF3340" />
        </>
      )}
      {code === 'NL' && (
        <>
          <rect width="24" height="5.3" y="0" fill="#AE1C28" />
          <rect width="24" height="5.4" y="5.3" fill="#FFFFFF" />
          <rect width="24" height="5.3" y="10.7" fill="#21468B" />
        </>
      )}
      {code === 'ENG' && (
        <>
          <rect width="24" height="16" fill="#FFFFFF" />
          <rect width="4" height="16" x="10" fill="#CE1124" />
          <rect width="24" height="3.6" y="6.2" fill="#CE1124" />
        </>
      )}
      {code === 'SCO' && (
        <>
          <rect width="24" height="16" fill="#005EB8" />
          <line x1="0" y1="0" x2="24" y2="16" stroke="#FFFFFF" strokeWidth="3.2" />
          <line x1="24" y1="0" x2="0" y2="16" stroke="#FFFFFF" strokeWidth="3.2" />
        </>
      )}
      {code === 'UY' && (
        <>
          <rect width="24" height="16" fill="#FFFFFF" />
          <rect width="24" height="2.6" y="3.2" fill="#0038A8" />
          <rect width="24" height="2.6" y="8.4" fill="#0038A8" />
          <rect width="24" height="2.6" y="13.4" fill="#0038A8" />
          <rect width="9" height="8" fill="#FFFFFF" />
          <circle cx="4.5" cy="4" r="2.2" fill="#FCD116" />
        </>
      )}
      {code === 'HR' && (
        <>
          <rect width="24" height="5.3" y="0" fill="#FF0000" />
          <rect width="24" height="5.4" y="5.3" fill="#FFFFFF" />
          <rect width="24" height="5.3" y="10.7" fill="#171796" />
          <rect width="4" height="4.4" x="10" y="5.8" fill="#FF0000" />
        </>
      )}
      {code === 'NO' && (
        <>
          <rect width="24" height="16" fill="#BA0C2F" />
          <rect width="5" height="16" x="6.5" fill="#FFFFFF" />
          <rect width="24" height="5" y="5.5" fill="#FFFFFF" />
          <rect width="3" height="16" x="7.5" fill="#00205B" />
          <rect width="24" height="3" y="6.5" fill="#00205B" />
        </>
      )}
      {code === 'PL' && (
        <>
          <rect width="24" height="8" y="0" fill="#FFFFFF" />
          <rect width="24" height="8" y="8" fill="#DC143C" />
        </>
      )}
      {code === 'HU' && (
        <>
          <rect width="24" height="5.3" y="0" fill="#CD2A3E" />
          <rect width="24" height="5.4" y="5.3" fill="#FFFFFF" />
          <rect width="24" height="5.3" y="10.7" fill="#436F4D" />
        </>
      )}
      {code === 'SI' && (
        <>
          <rect width="24" height="5.3" y="0" fill="#FFFFFF" />
          <rect width="24" height="5.4" y="5.3" fill="#005DA4" />
          <rect width="24" height="5.3" y="10.7" fill="#ED1C24" />
        </>
      )}
      {code === 'CA' && (
        <>
          <rect width="6" height="16" x="0" fill="#FF0000" />
          <rect width="12" height="16" x="6" fill="#FFFFFF" />
          <rect width="6" height="16" x="18" fill="#FF0000" />
          <polygon points="12,3.5 13.8,7.5 16.5,7.5 14,10 14.5,12.5 12,11 9.5,12.5 10,10 7.5,7.5 10.2,7.5" fill="#FF0000" />
        </>
      )}
      {code === 'MA' && (
        <>
          <rect width="24" height="16" fill="#C1272D" />
          <polygon points="12,3.5 13.5,8.5 17,8.5 14,11 15,14 12,12 9,14 10,11 7,8.5 10.5,8.5" fill="none" stroke="#006233" strokeWidth="1.2" />
        </>
      )}
      {code === 'EC' && (
        <>
          <rect width="24" height="8" y="0" fill="#FFDD00" />
          <rect width="24" height="4" y="8" fill="#034EA2" />
          <rect width="24" height="4" y="12" fill="#ED1C24" />
        </>
      )}
      {code === 'GE' && (
        <>
          <rect width="24" height="16" fill="#FFFFFF" />
          <rect width="4" height="16" x="10" fill="#FF0000" />
          <rect width="24" height="3.6" y="6.2" fill="#FF0000" />
          <rect width="2" height="2" x="4" y="2.2" fill="#FF0000" />
          <rect width="2" height="2" x="18" y="2.2" fill="#FF0000" />
          <rect width="2" height="2" x="4" y="11.8" fill="#FF0000" />
          <rect width="2" height="2" x="18" y="11.8" fill="#FF0000" />
        </>
      )}
      {code === 'EG' && (
        <>
          <rect width="24" height="5.3" y="0" fill="#CE1126" />
          <rect width="24" height="5.4" y="5.3" fill="#FFFFFF" />
          <rect width="24" height="5.3" y="10.7" fill="#111111" />
          <circle cx="12" cy="8" r="1.4" fill="#C09300" />
        </>
      )}
      {code === 'INT' && (
        <>
          <rect width="24" height="16" fill="#0F172A" />
          <circle cx="12" cy="8" r="5" fill="#38BDF8" />
        </>
      )}
    </svg>
  );
};
