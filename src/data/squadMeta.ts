import { CARD_MAP, FORMATIONS } from './cards';
import { TEAM_MAP } from './teams';
import {
  FormationId,
  KitPreset,
  ManagerDef,
  PlayerCard,
  TeamConfig,
  TeamId,
  TeamPlaystyleId,
} from '../types/game';

export const PLAYSTYLES: {
  id: TeamPlaystyleId;
  label: string;
  subtitle: string;
}[] = [
  {
    id: 'possession',
    label: 'Possession Game',
    subtitle: 'Short passing triangles & patient build-up through midfield.',
  },
  {
    id: 'quick_counter',
    label: 'Quick Counter',
    subtitle: 'High defensive press with explosive vertical forward runs.',
  },
  {
    id: 'long_ball_counter',
    label: 'Long Ball Counter',
    subtitle: 'Compact defensive block & fast breaks behind opposing lines.',
  },
  {
    id: 'out_wide',
    label: 'Out Wide',
    subtitle: 'Wing overloads, overlapping fullbacks & dangerous crosses.',
  },
  {
    id: 'long_ball',
    label: 'Long Ball',
    subtitle: 'Direct forward passes targeting physical strikers.',
  },
];

export const PLAYSTYLE_MAP: Record<TeamPlaystyleId, { id: TeamPlaystyleId; label: string; subtitle: string }> =
  PLAYSTYLES.reduce(
    (acc, p) => {
      acc[p.id] = p;
      return acc;
    },
    {} as Record<TeamPlaystyleId, { id: TeamPlaystyleId; label: string; subtitle: string }>
  );

export const MANAGERS: ManagerDef[] = [
  {
    id: 'mgr_roman',
    name: 'L. Roman',
    nationality: 'Spain',
    clubTitle: 'Tactical Master',
    preferredPlaystyle: 'possession',
    proficiency: 88,
    ovrBoost: 3,
    suitColor: '#1E293B',
    tieColor: '#0EA5E9',
    hairColor: '#CBD5E1',
    skinTone: '#E8B898',
  },
  {
    id: 'mgr_tuchel',
    name: 'T. Zeitzler',
    nationality: 'Germany',
    clubTitle: 'Munich Tactician',
    preferredPlaystyle: 'possession',
    proficiency: 86,
    ovrBoost: 2,
    suitColor: '#111827',
    tieColor: '#DC2626',
    hairColor: '#94A3B8',
    skinTone: '#F0C7AA',
  },
  {
    id: 'mgr_valente',
    name: 'C. Valente',
    nationality: 'Italy',
    clubTitle: 'European Winner',
    preferredPlaystyle: 'quick_counter',
    proficiency: 87,
    ovrBoost: 3,
    suitColor: '#0F172A',
    tieColor: '#F59E0B',
    hairColor: '#E2E8F0',
    skinTone: '#E5B494',
  },
  {
    id: 'mgr_becker',
    name: 'J. Becker',
    nationality: 'Germany',
    clubTitle: 'Heavy Metal Press',
    preferredPlaystyle: 'quick_counter',
    proficiency: 87,
    ovrBoost: 2,
    suitColor: '#1F2937',
    tieColor: '#10B981',
    hairColor: '#785A3A',
    skinTone: '#EDC2A4',
  },
  {
    id: 'mgr_serrano',
    name: 'D. Serrano',
    nationality: 'Argentina',
    clubTitle: 'Iron Block',
    preferredPlaystyle: 'long_ball_counter',
    proficiency: 86,
    ovrBoost: 2,
    suitColor: '#090D16',
    tieColor: '#090D16',
    hairColor: '#1F2937',
    skinTone: '#DCA886',
  },
  {
    id: 'mgr_navarro',
    name: 'M. Navarro',
    nationality: 'Spain',
    clubTitle: 'Wing Specialist',
    preferredPlaystyle: 'out_wide',
    proficiency: 85,
    ovrBoost: 2,
    suitColor: '#1E3A8A',
    tieColor: '#E11D48',
    hairColor: '#1E1B18',
    skinTone: '#E6B595',
  },
];

export const MANAGER_MAP: Record<string, ManagerDef> = MANAGERS.reduce(
  (acc, m) => {
    acc[m.id] = m;
    return acc;
  },
  {} as Record<string, ManagerDef>
);

export const CUSTOM_KIT_PRESETS: KitPreset[] = [
  {
    id: 'kit_azure',
    name: 'Royal Azure',
    primaryColor: '#0284C7',
    secondaryColor: '#FFFFFF',
    accentColor: '#38BDF8',
    shortsColor: '#0369A1',
    socksColor: '#0284C7',
    kitPattern: 'solid-trim',
  },
  {
    id: 'kit_sky',
    name: 'Electric Sky',
    primaryColor: '#38BDF8',
    secondaryColor: '#0F172A',
    accentColor: '#E0F2FE',
    shortsColor: '#0284C7',
    socksColor: '#38BDF8',
    kitPattern: 'solid-trim',
  },
  {
    id: 'kit_midnight',
    name: 'Midnight Gold',
    primaryColor: '#0F172A',
    secondaryColor: '#FACC15',
    accentColor: '#F59E0B',
    shortsColor: '#020617',
    socksColor: '#0F172A',
    kitPattern: 'sash',
  },
  {
    id: 'kit_crimson',
    name: 'Crimson Glory',
    primaryColor: '#DC2626',
    secondaryColor: '#FFFFFF',
    accentColor: '#FCA5A5',
    shortsColor: '#FFFFFF',
    socksColor: '#DC2626',
    kitPattern: 'sleeves',
  },
  {
    id: 'kit_blaugrana',
    name: 'Classic Stripes',
    primaryColor: '#004D98',
    secondaryColor: '#A50044',
    accentColor: '#EDBB00',
    shortsColor: '#003A75',
    socksColor: '#004D98',
    kitPattern: 'vertical-stripes',
  },
  {
    id: 'kit_emerald',
    name: 'Emerald Legacy',
    primaryColor: '#059669',
    secondaryColor: '#ECFDF5',
    accentColor: '#34D399',
    shortsColor: '#064E3B',
    socksColor: '#059669',
    kitPattern: 'solid-trim',
  },
];

export function resolveTeamKit(team: TeamConfig, kitId: string, isAway = false): KitPreset {
  if (kitId === 'club_home') {
    return {
      id: 'club_home',
      name: `${team.shortName} Home`,
      primaryColor: team.primaryColor,
      secondaryColor: team.secondaryColor,
      accentColor: team.accentColor,
      shortsColor: team.shortsColor,
      socksColor: team.socksColor,
      kitPattern: team.kitPattern,
    };
  }
  if (kitId === 'club_away') {
    return {
      id: 'club_away',
      name: `${team.shortName} Away`,
      primaryColor: isAway ? team.secondaryColor : '#38BDF8',
      secondaryColor: team.primaryColor,
      accentColor: team.accentColor,
      shortsColor: team.primaryColor,
      socksColor: team.secondaryColor,
      kitPattern: 'solid-trim',
    };
  }
  const found = CUSTOM_KIT_PRESETS.find((k) => k.id === kitId);
  if (found) return found;
  return CUSTOM_KIT_PRESETS[isAway ? 1 : 0];
}

export function getAllKitOptions(teamId: TeamId): { home: KitPreset[]; away: KitPreset[] } {
  const team = TEAM_MAP[teamId];
  return {
    home: [resolveTeamKit(team, 'club_home', false), ...CUSTOM_KIT_PRESETS],
    away: [resolveTeamKit(team, 'club_away', true), ...CUSTOM_KIT_PRESETS],
  };
}

export function getPositionFit(
  card: PlayerCard,
  slotLabel: string,
  slotGroup: 'GK' | 'DEF' | 'MID' | 'FWD'
): { status: 'natural' | 'compatible' | 'out'; ovrDelta: number; label: string } {
  const dp = (card.displayPosition ?? card.role).toUpperCase();
  const s = slotLabel.toUpperCase();

  if (dp === s) {
    return { status: 'natural', ovrDelta: 2, label: 'Full Affinity' };
  }
  if (
    (s === 'SS' && (dp === 'CF' || dp === 'ST' || dp === 'AMF')) ||
    (s === 'CF' && (dp === 'ST' || dp === 'SS')) ||
    (s === 'LWF' && (dp === 'LW' || dp === 'LM' || dp === 'LMF')) ||
    (s === 'RWF' && (dp === 'RW' || dp === 'RM' || dp === 'RMF')) ||
    (s === 'LMF' && (dp === 'LW' || dp === 'LWF' || dp === 'LB')) ||
    (s === 'RMF' && (dp === 'RW' || dp === 'RWF' || dp === 'RB')) ||
    (s === 'DMF' && (dp === 'CM' || dp === 'CMF')) ||
    (s === 'CMF' && (dp === 'DMF' || dp === 'AMF' || dp === 'CM')) ||
    (s === 'AMF' && (dp === 'CM' || dp === 'CMF' || dp === 'SS' || dp === 'CF')) ||
    (s === 'CB' && (dp === 'LCB' || dp === 'RCB' || dp === 'CB'))
  ) {
    return { status: 'natural', ovrDelta: 1, label: 'Natural Fit' };
  }
  if (card.positionGroup === slotGroup) {
    return { status: 'compatible', ovrDelta: 0, label: 'Compatible' };
  }
  if (slotGroup !== 'GK' && card.positionGroup !== 'GK') {
    if (
      (card.positionGroup === 'MID' && (slotGroup === 'FWD' || slotGroup === 'DEF')) ||
      (card.positionGroup === 'FWD' && slotGroup === 'MID')
    ) {
      return { status: 'compatible', ovrDelta: -1, label: 'Secondary' };
    }
  }
  return { status: 'out', ovrDelta: -6, label: 'Out of Position' };
}

export function computeCollectiveStrength(
  lineupIds: string[],
  formation: FormationId,
  managerId: string,
  playstyle: TeamPlaystyleId
): number {
  const slots = FORMATIONS[formation]?.slots ?? FORMATIONS['4-1-3-2'].slots;
  const manager = MANAGER_MAP[managerId] ?? MANAGERS[0];

  let baseSum = 0;
  let fitBonus = 0;
  for (let i = 0; i < 11; i++) {
    const card = CARD_MAP[lineupIds[i]];
    const slot = slots[i];
    if (!card || !slot) {
      baseSum += 80;
      continue;
    }
    const fit = getPositionFit(card, slot.displayLabel, slot.group);
    baseSum += card.ovr;
    fitBonus += fit.ovrDelta * 4;
  }

  const playstyleMatchBonus =
    manager.preferredPlaystyle === playstyle
      ? Math.round(manager.proficiency * 1.15 + manager.ovrBoost * 18)
      : Math.round(manager.proficiency * 0.45);

  return Math.max(1800, Math.round(baseSum * 2.48 + fitBonus + playstyleMatchBonus));
}

export function computeTeamChemistry(
  lineupIds: string[],
  formation: FormationId,
  managerId: string,
  playstyle: TeamPlaystyleId
): number {
  const slots = FORMATIONS[formation]?.slots ?? FORMATIONS['4-1-3-2'].slots;
  const manager = MANAGER_MAP[managerId] ?? MANAGERS[0];

  let posPoints = 0;
  const clubCounts = new Map<string, number>();
  for (let i = 0; i < 11; i++) {
    const card = CARD_MAP[lineupIds[i]];
    const slot = slots[i];
    if (!card || !slot) continue;
    const fit = getPositionFit(card, slot.displayLabel, slot.group);
    posPoints += fit.status === 'natural' ? 5.8 : fit.status === 'compatible' ? 4.0 : 1.0;
    clubCounts.set(card.clubId, (clubCounts.get(card.clubId) ?? 0) + 1);
  }

  let clubLinkBonus = 0;
  clubCounts.forEach((cnt) => {
    if (cnt >= 2) clubLinkBonus += Math.min(8, (cnt - 1) * 2.5);
  });

  const managerSynergy =
    manager.preferredPlaystyle === playstyle
      ? 24
      : Math.round(manager.proficiency * 0.14);

  return Math.min(100, Math.max(40, Math.round(posPoints + Math.min(14, clubLinkBonus) + managerSynergy)));
}
