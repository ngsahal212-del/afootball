import { SquadPlayer, TeamConfig, TeamId } from '../types/game';

function build433Squad(
  names: [string, string, string, string, string, string, string, string, string, string, string]
): SquadPlayer[] {
  return [
    { number: '1', name: names[0], role: 'GK', fx: 0, fz: 0.03, skinToneIndex: 1, hairColor: 0x2b1d14 },
    { number: '2', name: names[1], role: 'RB', fx: 0.72, fz: 0.25, skinToneIndex: 2, hairColor: 0x111111 },
    { number: '4', name: names[2], role: 'RCB', fx: 0.28, fz: 0.21, skinToneIndex: 0, hairColor: 0x1c1714 },
    { number: '5', name: names[3], role: 'LCB', fx: -0.28, fz: 0.21, skinToneIndex: 3, hairColor: 0x3b2819 },
    { number: '3', name: names[4], role: 'LB', fx: -0.72, fz: 0.25, skinToneIndex: 1, hairColor: 0x141210 },
    { number: '8', name: names[5], role: 'RCM', fx: 0.44, fz: 0.48, skinToneIndex: 0, hairColor: 0x4a3520 },
    { number: '6', name: names[6], role: 'CM', fx: 0, fz: 0.42, skinToneIndex: 2, hairColor: 0x12100e },
    { number: '10', name: names[7], role: 'LCM', fx: -0.44, fz: 0.48, skinToneIndex: 1, hairColor: 0x1a1512 },
    { number: '11', name: names[8], role: 'RW', fx: 0.65, fz: 0.78, skinToneIndex: 0, hairColor: 0x1e1815 },
    { number: '9', name: names[9], role: 'ST', fx: 0, fz: 0.88, skinToneIndex: 2, hairColor: 0x0f0e0d },
    { number: '7', name: names[10], role: 'LW', fx: -0.65, fz: 0.78, skinToneIndex: 2, hairColor: 0x141110 },
  ];
}

export const TEAMS: TeamConfig[] = [
  {
    id: 'real-madrid',
    name: 'Real Madrid',
    shortName: 'RMA',
    league: 'La Liga',
    stadiumName: 'Santiago Arena',
    primaryColor: '#F8FAFC',
    secondaryColor: '#D4AF37',
    accentColor: '#1E293B',
    shortsColor: '#F1F5F9',
    socksColor: '#F8FAFC',
    gkColor: '#F97316',
    kitPattern: 'solid-trim',
    ratings: {
      attack: 92,
      midfield: 90,
      defense: 88,
      pace: 91,
      shooting: 93,
    },
    tagline: 'Royal white precision and ruthless counter-attacking pace.',
    squad: build433Squad([
      'Courtois',
      'Carvajal',
      'Militao',
      'Rudiger',
      'Mendy',
      'Valverde',
      'Tchouameni',
      'Bellingham',
      'Rodrygo',
      'Mbappe',
      'Vinicius Jr',
    ]),
  },
  {
    id: 'barcelona',
    name: 'Barcelona',
    shortName: 'BAR',
    league: 'La Liga',
    stadiumName: 'Nou Camp Arena',
    primaryColor: '#004D98',
    secondaryColor: '#A50044',
    accentColor: '#EDBB00',
    shortsColor: '#003A75',
    socksColor: '#004D98',
    gkColor: '#22C55E',
    kitPattern: 'vertical-stripes',
    ratings: {
      attack: 91,
      midfield: 92,
      defense: 86,
      pace: 89,
      shooting: 90,
    },
    tagline: 'Blaugrana flair built on crisp passing and curved strikes.',
    squad: build433Squad([
      'Ter Stegen',
      'Kounde',
      'Cubarsi',
      'Araujo',
      'Balde',
      'Pedri',
      'De Jong',
      'Gavi',
      'Yamal',
      'Lewandowski',
      'Raphinha',
    ]),
  },
  {
    id: 'man-city',
    name: 'Manchester City',
    shortName: 'MCI',
    league: 'Premier League',
    stadiumName: 'Etihad Bowl',
    primaryColor: '#6CABDD',
    secondaryColor: '#FFFFFF',
    accentColor: '#1C2C5B',
    shortsColor: '#FFFFFF',
    socksColor: '#6CABDD',
    gkColor: '#EAB308',
    kitPattern: 'solid-trim',
    ratings: {
      attack: 93,
      midfield: 93,
      defense: 89,
      pace: 90,
      shooting: 92,
    },
    tagline: 'Sky-blue tactical control with relentless high press.',
    squad: build433Squad([
      'Ederson',
      'Walker',
      'Dias',
      'Gvardiol',
      'Ake',
      'De Bruyne',
      'Rodri',
      'Foden',
      'Bernardo',
      'Haaland',
      'Doku',
    ]),
  },
  {
    id: 'arsenal',
    name: 'Arsenal',
    shortName: 'ARS',
    league: 'Premier League',
    stadiumName: 'Highbury Dome',
    primaryColor: '#EF0107',
    secondaryColor: '#FFFFFF',
    accentColor: '#9C824A',
    shortsColor: '#FFFFFF',
    socksColor: '#EF0107',
    gkColor: '#06B6D4',
    kitPattern: 'sleeves',
    ratings: {
      attack: 90,
      midfield: 90,
      defense: 91,
      pace: 92,
      shooting: 89,
    },
    tagline: 'North London tempo, razor-sharp wing runs, and clinical finishing.',
    squad: build433Squad([
      'Raya',
      'White',
      'Saliba',
      'Gabriel',
      'Timber',
      'Odegaard',
      'Rice',
      'Merino',
      'Saka',
      'Havertz',
      'Martinelli',
    ]),
  },
];

export const TEAM_MAP: Record<TeamId, TeamConfig> = TEAMS.reduce(
  (acc, team) => {
    acc[team.id] = team;
    return acc;
  },
  {} as Record<TeamId, TeamConfig>
);

export function getDefaultOpponent(playerTeamId: TeamId): TeamConfig {
  const rivals: Record<TeamId, TeamId> = {
    'real-madrid': 'barcelona',
    barcelona: 'real-madrid',
    'man-city': 'arsenal',
    arsenal: 'man-city',
  };
  return TEAM_MAP[rivals[playerTeamId]];
}
