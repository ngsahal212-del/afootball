import {
  AchievementDef,
  CardRarity,
  FormationId,
  MissionDef,
  PackTierId,
  PlayerCard,
  PlayerRole,
  TeamId,
} from '../types/game';

export const MATCH_MODE_REF_IMAGE =
  '/assets/aistudio/rhCDGqE25wh8wIDCu6ld2ZcG-D8bJMqAefuVUFveN3wsoyb2IG25QuIH6j6GkGlbDQQmbFGxNCiQm2KbEHp4PdpuOixTLvzPoNu7pW4T_H8vrzGbWu4JiaTvrihyhGgAw6dIc7p3zd_DUHczQCsFVgJjIYRguV--0N5c7rpUkXxjgQ0ikyGHtBOAkVsswoAN_353ee183.jpg';

export const WORLD_CLASSICS_IMAGE =
  '/assets/aistudio/aPDtLR4WlupQl4Y9wDvFkDYUuKIHkcH23g2LhZdV6xs0Gac1DdRfUJH4pVN5b--ZlTrXjp00XMRuT7RRqW7eUFa6a_0y-dOKgttH2yK1WomoyvCufguznFdKACAdkkPcYfdo-DFbzbjbSlVZxh1GmFtRQZMoOS1xctTlcoroSDTf-T7knv9wc8-sp7MjuujQ_0c4a92e9.jpg';

export const WORLDWIDE_SPECIAL_IMAGE =
  '/assets/aistudio/ZtlVe6PSfNwPUZy02opXRKuzfc3npgSjeKaP2aV80gwyZ84vKygKsgGskKB2wLKtJbsvaVUh-SatK3xbtDcHqzg_m-iuc_SziL1_AQUGGPGpHB1e_vcCaWmr70rV6SZ3babTZbeZTkWpz0LFlzdy2tIoztboXnGn_WCQhfsOPuzx6m8nNh1bGZlruhUh6km1_f39367f1.jpg';

export const LEGENDS_UCL_IMAGE =
  '/assets/aistudio/ChatGPT_Image_Dec_10__2026__10_11_28_AM_eced25c7.png';

export const RONALDO_PHOTO_IMAGE = '/assets/aistudio/image_4cd9d9a5.png';
export const MESSI_PHOTO_IMAGE = '/assets/aistudio/image_4f984367.png';

export const RONALDO_107_CARD_IMAGE = '/assets/aistudio/image_85a7ce67.png';
export const MESSI_106_CARD_IMAGE = '/assets/aistudio/image_622ed353.png';
export const NEYMAR_106_CARD_IMAGE = '/assets/aistudio/image_74135d91.png';
export const MBAPPE_106_CARD_IMAGE = '/assets/aistudio/image_a54450fc.png';
export const PELE_102_CARD_IMAGE = '/assets/aistudio/Screenshot_2026-12-10_133856_06a482cf.png';
export const CRUYFF_101_CARD_IMAGE = '/assets/aistudio/Screenshot_2026-12-10_133902_a6bc62ae.png';
export const PUSKAS_100_CARD_IMAGE = '/assets/aistudio/Screenshot_2026-12-10_133908_c530113d.png';
export const BATISTUTA_99_CARD_IMAGE = '/assets/aistudio/Screenshot_2026-12-10_135001_a670bc4e.png';
export const OWEN_98_CARD_IMAGE = '/assets/aistudio/Screenshot_2026-12-10_135005_4e9597c1.png';
export const BERGKAMP_96_CARD_IMAGE = '/assets/aistudio/Screenshot_2026-12-10_135010_9c27ab83.png';

export interface FormationSlotDef {
  role: PlayerRole;
  displayLabel: string;
  group: 'GK' | 'DEF' | 'MID' | 'FWD';
  fx: number;
  fz: number;
}

export const FORMATIONS: Record<
  FormationId,
  { label: string; description: string; slots: FormationSlotDef[] }
> = {
  '4-1-3-2': {
    label: '4-1-3-2',
    description: 'NX Classic Diamond · 1 DMF anchor, 3 AMF playmakers & twin CF strikers.',
    slots: [
      { role: 'GK', displayLabel: 'GK', group: 'GK', fx: 0, fz: 0.05 },
      { role: 'RB', displayLabel: 'RB', group: 'DEF', fx: 0.72, fz: 0.25 },
      { role: 'RCB', displayLabel: 'CB', group: 'DEF', fx: 0.26, fz: 0.19 },
      { role: 'LCB', displayLabel: 'CB', group: 'DEF', fx: -0.26, fz: 0.19 },
      { role: 'LB', displayLabel: 'LB', group: 'DEF', fx: -0.72, fz: 0.25 },
      { role: 'CM', displayLabel: 'DMF', group: 'MID', fx: 0, fz: 0.40 },
      { role: 'RCM', displayLabel: 'AMF', group: 'MID', fx: 0.48, fz: 0.54 },
      { role: 'LCM', displayLabel: 'AMF', group: 'MID', fx: 0, fz: 0.67 },
      { role: 'LM', displayLabel: 'AMF', group: 'MID', fx: -0.48, fz: 0.54 },
      { role: 'ST', displayLabel: 'CF', group: 'FWD', fx: 0.24, fz: 0.86 },
      { role: 'RW', displayLabel: 'CF', group: 'FWD', fx: -0.24, fz: 0.86 },
    ],
  },
  '4-2-1-3': {
    label: '4-2-1-3',
    description: 'Dream Team Meta · 2 DMF anchor, 1 AMF creator & LWF–SS–RWF front three.',
    slots: [
      { role: 'GK', displayLabel: 'GK', group: 'GK', fx: 0, fz: 0.06 },
      { role: 'RB', displayLabel: 'RB', group: 'DEF', fx: 0.72, fz: 0.25 },
      { role: 'RCB', displayLabel: 'CB', group: 'DEF', fx: 0.26, fz: 0.19 },
      { role: 'LCB', displayLabel: 'CB', group: 'DEF', fx: -0.26, fz: 0.19 },
      { role: 'LB', displayLabel: 'LB', group: 'DEF', fx: -0.72, fz: 0.25 },
      { role: 'RCM', displayLabel: 'DMF', group: 'MID', fx: 0.26, fz: 0.44 },
      { role: 'CM', displayLabel: 'DMF', group: 'MID', fx: -0.26, fz: 0.44 },
      { role: 'LCM', displayLabel: 'AMF', group: 'MID', fx: 0, fz: 0.63 },
      { role: 'RW', displayLabel: 'RWF', group: 'FWD', fx: 0.62, fz: 0.80 },
      { role: 'ST', displayLabel: 'SS', group: 'FWD', fx: 0, fz: 0.87 },
      { role: 'LW', displayLabel: 'LWF', group: 'FWD', fx: -0.62, fz: 0.80 },
    ],
  },
  '4-3-3': {
    label: '4-3-3 Attack',
    description: 'High wingers with three balanced central midfielders.',
    slots: [
      { role: 'GK', displayLabel: 'GK', group: 'GK', fx: 0, fz: 0.06 },
      { role: 'RB', displayLabel: 'RB', group: 'DEF', fx: 0.72, fz: 0.25 },
      { role: 'RCB', displayLabel: 'CB', group: 'DEF', fx: 0.28, fz: 0.20 },
      { role: 'LCB', displayLabel: 'CB', group: 'DEF', fx: -0.28, fz: 0.20 },
      { role: 'LB', displayLabel: 'LB', group: 'DEF', fx: -0.72, fz: 0.25 },
      { role: 'RCM', displayLabel: 'CMF', group: 'MID', fx: 0.46, fz: 0.49 },
      { role: 'CM', displayLabel: 'DMF', group: 'MID', fx: 0, fz: 0.40 },
      { role: 'LCM', displayLabel: 'CMF', group: 'MID', fx: -0.46, fz: 0.49 },
      { role: 'RW', displayLabel: 'RWF', group: 'FWD', fx: 0.65, fz: 0.80 },
      { role: 'ST', displayLabel: 'CF', group: 'FWD', fx: 0, fz: 0.88 },
      { role: 'LW', displayLabel: 'LWF', group: 'FWD', fx: -0.65, fz: 0.80 },
    ],
  },
  '4-4-2': {
    label: '4-4-2 Classic',
    description: 'Twin strikers supported by two flat midfield banks of four.',
    slots: [
      { role: 'GK', displayLabel: 'GK', group: 'GK', fx: 0, fz: 0.06 },
      { role: 'RB', displayLabel: 'RB', group: 'DEF', fx: 0.72, fz: 0.24 },
      { role: 'RCB', displayLabel: 'CB', group: 'DEF', fx: 0.26, fz: 0.19 },
      { role: 'LCB', displayLabel: 'CB', group: 'DEF', fx: -0.26, fz: 0.19 },
      { role: 'LB', displayLabel: 'LB', group: 'DEF', fx: -0.72, fz: 0.24 },
      { role: 'RM', displayLabel: 'RMF', group: 'MID', fx: 0.68, fz: 0.54 },
      { role: 'RCM', displayLabel: 'CMF', group: 'MID', fx: 0.22, fz: 0.48 },
      { role: 'LCM', displayLabel: 'CMF', group: 'MID', fx: -0.22, fz: 0.48 },
      { role: 'LM', displayLabel: 'LMF', group: 'MID', fx: -0.68, fz: 0.54 },
      { role: 'ST', displayLabel: 'CF', group: 'FWD', fx: 0.26, fz: 0.84 },
      { role: 'RW', displayLabel: 'CF', group: 'FWD', fx: -0.26, fz: 0.84 },
    ],
  },
  '3-4-3': {
    label: '3-4-3 Press',
    description: 'Aggressive three-back line with high-pressing wide midfielders.',
    slots: [
      { role: 'GK', displayLabel: 'GK', group: 'GK', fx: 0, fz: 0.06 },
      { role: 'RB', displayLabel: 'CB', group: 'DEF', fx: 0.56, fz: 0.22 },
      { role: 'RCB', displayLabel: 'CB', group: 'DEF', fx: 0, fz: 0.18 },
      { role: 'LCB', displayLabel: 'CB', group: 'DEF', fx: -0.56, fz: 0.22 },
      { role: 'RM', displayLabel: 'RMF', group: 'MID', fx: 0.72, fz: 0.50 },
      { role: 'RCM', displayLabel: 'DMF', group: 'MID', fx: 0.24, fz: 0.45 },
      { role: 'LCM', displayLabel: 'DMF', group: 'MID', fx: -0.24, fz: 0.45 },
      { role: 'LM', displayLabel: 'LMF', group: 'MID', fx: -0.72, fz: 0.50 },
      { role: 'RW', displayLabel: 'RWF', group: 'FWD', fx: 0.62, fz: 0.81 },
      { role: 'ST', displayLabel: 'CF', group: 'FWD', fx: 0, fz: 0.89 },
      { role: 'LW', displayLabel: 'LWF', group: 'FWD', fx: -0.62, fz: 0.81 },
    ],
  },
  '4-2-3-1': {
    label: '4-2-3-1 Control',
    description: 'Double pivot behind a dynamic three-AMF attacking trio.',
    slots: [
      { role: 'GK', displayLabel: 'GK', group: 'GK', fx: 0, fz: 0.06 },
      { role: 'RB', displayLabel: 'RB', group: 'DEF', fx: 0.72, fz: 0.24 },
      { role: 'RCB', displayLabel: 'CB', group: 'DEF', fx: 0.26, fz: 0.19 },
      { role: 'LCB', displayLabel: 'CB', group: 'DEF', fx: 0.26 * -1, fz: 0.19 },
      { role: 'LB', displayLabel: 'LB', group: 'DEF', fx: -0.72, fz: 0.24 },
      { role: 'RCM', displayLabel: 'DMF', group: 'MID', fx: 0.26, fz: 0.43 },
      { role: 'CM', displayLabel: 'DMF', group: 'MID', fx: -0.26, fz: 0.43 },
      { role: 'LCM', displayLabel: 'AMF', group: 'MID', fx: 0, fz: 0.63 },
      { role: 'RW', displayLabel: 'RMF', group: 'FWD', fx: 0.64, fz: 0.67 },
      { role: 'ST', displayLabel: 'CF', group: 'FWD', fx: 0, fz: 0.88 },
      { role: 'LW', displayLabel: 'LMF', group: 'FWD', fx: -0.64, fz: 0.67 },
    ],
  },
  '3-5-2': {
    label: '3-5-2 Wingback',
    description: 'Three center-backs, dominant five-man midfield, and classic twin strikers.',
    slots: [
      { role: 'GK', displayLabel: 'GK', group: 'GK', fx: 0, fz: 0.06 },
      { role: 'RB', displayLabel: 'CB', group: 'DEF', fx: 0.54, fz: 0.22 },
      { role: 'RCB', displayLabel: 'CB', group: 'DEF', fx: 0, fz: 0.18 },
      { role: 'LCB', displayLabel: 'CB', group: 'DEF', fx: -0.54, fz: 0.22 },
      { role: 'RM', displayLabel: 'RMF', group: 'MID', fx: 0.74, fz: 0.50 },
      { role: 'RCM', displayLabel: 'DMF', group: 'MID', fx: 0.26, fz: 0.42 },
      { role: 'CM', displayLabel: 'DMF', group: 'MID', fx: -0.26, fz: 0.42 },
      { role: 'LCM', displayLabel: 'AMF', group: 'MID', fx: 0, fz: 0.63 },
      { role: 'LM', displayLabel: 'LMF', group: 'MID', fx: -0.74, fz: 0.50 },
      { role: 'ST', displayLabel: 'CF', group: 'FWD', fx: 0.27, fz: 0.85 },
      { role: 'LW', displayLabel: 'CF', group: 'FWD', fx: -0.27, fz: 0.85 },
    ],
  },
};

export const CORE_PLAYER_CARDS: PlayerCard[] = [
  // 1–11: Starter Core Squad (11 unique players)
  { id: 'c_courtois', name: 'Thibaut Courtois', number: '1', clubId: 'real-madrid', clubName: 'Real Madrid', role: 'GK', displayPosition: 'GK', positionGroup: 'GK', ovr: 89, rarity: 'rare', pace: 56, shooting: 45, passing: 79, dribbling: 54, defending: 89, skinToneIndex: 0, hairColor: 0x2b1d14 },
  { id: 'c_carvajal', name: 'Dani Carvajal', number: '2', clubId: 'real-madrid', clubName: 'Real Madrid', role: 'RB', displayPosition: 'RB', positionGroup: 'DEF', ovr: 85, rarity: 'rare', pace: 83, shooting: 64, passing: 81, dribbling: 80, defending: 84, skinToneIndex: 0, hairColor: 0x241a14 },
  { id: 'c_rudiger', name: 'Antonio Rüdiger', number: '22', clubId: 'real-madrid', clubName: 'Real Madrid', role: 'LCB', displayPosition: 'CB', positionGroup: 'DEF', ovr: 88, rarity: 'epic', pace: 82, shooting: 58, passing: 74, dribbling: 70, defending: 89, skinToneIndex: 2, hairColor: 0x111111 },
  { id: 'c_saliba', name: 'William Saliba', number: '2', clubId: 'arsenal', clubName: 'Arsenal', role: 'RCB', displayPosition: 'CB', positionGroup: 'DEF', ovr: 87, rarity: 'epic', pace: 83, shooting: 48, passing: 76, dribbling: 74, defending: 88, skinToneIndex: 2, hairColor: 0x111111 },
  { id: 'c_balde', name: 'Alejandro Balde', number: '3', clubId: 'barcelona', clubName: 'Barcelona', role: 'LB', displayPosition: 'LB', positionGroup: 'DEF', ovr: 82, rarity: 'common', pace: 91, shooting: 58, passing: 76, dribbling: 82, defending: 77, skinToneIndex: 2, hairColor: 0x111111 },
  { id: 'c_rice', name: 'Declan Rice', number: '41', clubId: 'arsenal', clubName: 'Arsenal', role: 'CM', displayPosition: 'DMF', positionGroup: 'MID', ovr: 87, rarity: 'epic', pace: 78, shooting: 74, passing: 84, dribbling: 81, defending: 86, skinToneIndex: 0, hairColor: 0x3b2819 },
  { id: 'c_pedri', name: 'Pedri', number: '8', clubId: 'barcelona', clubName: 'Barcelona', role: 'LCM', displayPosition: 'CM', positionGroup: 'MID', ovr: 87, rarity: 'epic', pace: 80, shooting: 72, passing: 88, dribbling: 90, defending: 72, skinToneIndex: 0, hairColor: 0x1a1512 },
  { id: 'c_valverde', name: 'Federico Valverde', number: '8', clubId: 'real-madrid', clubName: 'Real Madrid', role: 'RCM', displayPosition: 'CM', positionGroup: 'MID', ovr: 88, rarity: 'epic', pace: 88, shooting: 84, passing: 86, dribbling: 84, defending: 82, skinToneIndex: 0, hairColor: 0x2b1e16 },
  { id: 'c_saka', name: 'Bukayo Saka', number: '7', clubId: 'arsenal', clubName: 'Arsenal', role: 'RW', displayPosition: 'RW', positionGroup: 'FWD', ovr: 88, rarity: 'epic', pace: 87, shooting: 84, passing: 85, dribbling: 89, defending: 62, skinToneIndex: 2, hairColor: 0x12100e },
  { id: 'c_havertz', name: 'Kai Havertz', number: '29', clubId: 'arsenal', clubName: 'Arsenal', role: 'ST', displayPosition: 'ST', positionGroup: 'FWD', ovr: 83, rarity: 'common', pace: 81, shooting: 81, passing: 79, dribbling: 83, defending: 56, skinToneIndex: 0, hairColor: 0x3b2819 },
  { id: 'c_raphinha', name: 'Raphinha', number: '11', clubId: 'barcelona', clubName: 'Barcelona', role: 'LW', displayPosition: 'LW', positionGroup: 'FWD', ovr: 86, rarity: 'rare', pace: 90, shooting: 83, passing: 82, dribbling: 87, defending: 54, skinToneIndex: 1, hairColor: 0x1a1512 },

  // 12–21: Common & Rare Squad Pool (10 unique players)
  { id: 'c_raya', name: 'David Raya', number: '22', clubId: 'arsenal', clubName: 'Arsenal', role: 'GK', displayPosition: 'GK', positionGroup: 'GK', ovr: 83, rarity: 'common', pace: 52, shooting: 40, passing: 82, dribbling: 52, defending: 83, skinToneIndex: 0, hairColor: 0x261d17 },
  { id: 'c_mendy', name: 'Ferland Mendy', number: '23', clubId: 'real-madrid', clubName: 'Real Madrid', role: 'LB', displayPosition: 'LB', positionGroup: 'DEF', ovr: 82, rarity: 'common', pace: 89, shooting: 60, passing: 76, dribbling: 79, defending: 80, skinToneIndex: 2, hairColor: 0x111111 },
  { id: 'c_ake', name: 'Nathan Aké', number: '6', clubId: 'man-city', clubName: 'Manchester City', role: 'LCB', displayPosition: 'CB', positionGroup: 'DEF', ovr: 83, rarity: 'common', pace: 78, shooting: 54, passing: 78, dribbling: 74, defending: 84, skinToneIndex: 2, hairColor: 0x181310 },
  { id: 'c_cubarsi', name: 'Pau Cubarsí', number: '2', clubId: 'barcelona', clubName: 'Barcelona', role: 'RCB', displayPosition: 'CB', positionGroup: 'DEF', ovr: 81, rarity: 'common', pace: 75, shooting: 45, passing: 81, dribbling: 76, defending: 82, skinToneIndex: 0, hairColor: 0x2b1d14 },
  { id: 'c_tchouameni', name: 'Aurélien Tchouaméni', number: '14', clubId: 'real-madrid', clubName: 'Real Madrid', role: 'CM', displayPosition: 'DMF', positionGroup: 'MID', ovr: 84, rarity: 'common', pace: 76, shooting: 71, passing: 81, dribbling: 78, defending: 84, skinToneIndex: 2, hairColor: 0x111111 },
  { id: 'c_merino', name: 'Mikel Merino', number: '23', clubId: 'arsenal', clubName: 'Arsenal', role: 'LCM', displayPosition: 'CM', positionGroup: 'MID', ovr: 83, rarity: 'common', pace: 72, shooting: 76, passing: 82, dribbling: 80, defending: 80, skinToneIndex: 0, hairColor: 0x241a14 },
  { id: 'c_martinelli', name: 'Gabriel Martinelli', number: '11', clubId: 'arsenal', clubName: 'Arsenal', role: 'LW', displayPosition: 'LW', positionGroup: 'FWD', ovr: 84, rarity: 'common', pace: 91, shooting: 80, passing: 77, dribbling: 86, defending: 49, skinToneIndex: 1, hairColor: 0x1a1512 },
  { id: 'c_ederson', name: 'Ederson', number: '31', clubId: 'man-city', clubName: 'Manchester City', role: 'GK', displayPosition: 'GK', positionGroup: 'GK', ovr: 88, rarity: 'rare', pace: 60, shooting: 48, passing: 91, dribbling: 62, defending: 86, skinToneIndex: 1, hairColor: 0x1c1714 },
  { id: 'c_kounde', name: 'Jules Koundé', number: '23', clubId: 'barcelona', clubName: 'Barcelona', role: 'RB', displayPosition: 'RB', positionGroup: 'DEF', ovr: 86, rarity: 'rare', pace: 84, shooting: 52, passing: 79, dribbling: 80, defending: 86, skinToneIndex: 2, hairColor: 0x111111 },
  { id: 'c_gvardiol', name: 'Joško Gvardiol', number: '24', clubId: 'man-city', clubName: 'Manchester City', role: 'LB', displayPosition: 'LB', positionGroup: 'DEF', ovr: 85, rarity: 'rare', pace: 82, shooting: 66, passing: 80, dribbling: 79, defending: 85, skinToneIndex: 0, hairColor: 0x2b1d14 },

  // 22–30: Rare & Epic Star Pool (9 unique players)
  { id: 'c_gabriel', name: 'Gabriel Magalhães', number: '6', clubId: 'arsenal', clubName: 'Arsenal', role: 'LCB', displayPosition: 'CB', positionGroup: 'DEF', ovr: 86, rarity: 'rare', pace: 76, shooting: 55, passing: 74, dribbling: 68, defending: 87, skinToneIndex: 1, hairColor: 0x141110 },
  { id: 'c_odegaard', name: 'Martin Ødegaard', number: '8', clubId: 'arsenal', clubName: 'Arsenal', role: 'RCM', displayPosition: 'AMF', positionGroup: 'MID', ovr: 89, rarity: 'rare', pace: 78, shooting: 82, passing: 90, dribbling: 89, defending: 66, skinToneIndex: 3, hairColor: 0x7c5c32 },
  { id: 'c_foden', name: 'Phil Foden', number: '47', clubId: 'man-city', clubName: 'Manchester City', role: 'LW', displayPosition: 'LW', positionGroup: 'FWD', ovr: 88, rarity: 'rare', pace: 86, shooting: 85, passing: 86, dribbling: 90, defending: 56, skinToneIndex: 0, hairColor: 0x2b1d14 },
  { id: 'c_rodrygo', name: 'Rodrygo', number: '11', clubId: 'real-madrid', clubName: 'Real Madrid', role: 'RW', displayPosition: 'RW', positionGroup: 'FWD', ovr: 86, rarity: 'rare', pace: 89, shooting: 82, passing: 80, dribbling: 88, defending: 45, skinToneIndex: 1, hairColor: 0x12100e },
  { id: 'c_terstegen', name: 'Marc-André ter Stegen', number: '1', clubId: 'barcelona', clubName: 'Barcelona', role: 'GK', displayPosition: 'GK', positionGroup: 'GK', ovr: 89, rarity: 'epic', specialSkill: 'GK Directing Defense', pace: 54, shooting: 45, passing: 88, dribbling: 58, defending: 89, skinToneIndex: 3, hairColor: 0x5c4128 },
  { id: 'c_dias', name: 'Rúben Dias', number: '3', clubId: 'man-city', clubName: 'Manchester City', role: 'RCB', displayPosition: 'CB', positionGroup: 'DEF', ovr: 89, rarity: 'epic', specialSkill: 'Fortress Tackle', pace: 73, shooting: 46, passing: 78, dribbling: 72, defending: 90, skinToneIndex: 0, hairColor: 0x241a14 },
  { id: 'c_debruyne', name: 'Kevin De Bruyne', number: '17', clubId: 'man-city', clubName: 'Manchester City', role: 'CM', displayPosition: 'AMF', positionGroup: 'MID', ovr: 90, rarity: 'epic', specialSkill: 'Visionary Pass', pace: 74, shooting: 88, passing: 94, dribbling: 86, defending: 65, skinToneIndex: 3, hairColor: 0x9b7040 },
  { id: 'c_lewandowski', name: 'Robert Lewandowski', number: '9', clubId: 'barcelona', clubName: 'Barcelona', role: 'ST', displayPosition: 'ST', positionGroup: 'FWD', ovr: 89, rarity: 'epic', specialSkill: 'Phenomenal Finishing', pace: 77, shooting: 90, passing: 80, dribbling: 85, defending: 44, skinToneIndex: 0, hairColor: 0x241a14 },
  { id: 'c_yamal', name: 'Lamine Yamal', number: '19', clubId: 'barcelona', clubName: 'Barcelona', role: 'RW', displayPosition: 'RW', positionGroup: 'FWD', ovr: 88, rarity: 'epic', specialSkill: 'Blitz Curler', pace: 90, shooting: 81, passing: 86, dribbling: 92, defending: 40, skinToneIndex: 1, hairColor: 0x141210 },

  // 31–46: Featured Icons, Legends & Special Event Core (16 unique players — includes Full Card icons)
  {
    id: 'c_ronaldo_107',
    name: 'Cristiano Ronaldo',
    number: '7',
    clubId: 'real-madrid',
    clubName: 'Portugal Legend',
    role: 'ST',
    displayPosition: 'CF',
    positionGroup: 'FWD',
    ovr: 107,
    rarity: 'legendary',
    specialSkill: 'Phenomenal Finishing',
    portraitCrop: { src: RONALDO_107_CARD_IMAGE, posX: 62, posY: 11, scale: 1.32 },
    fullCardCrop: { src: RONALDO_107_CARD_IMAGE, posX: 50, posY: 50, scale: 1.07 },
    pace: 96,
    shooting: 99,
    passing: 89,
    dribbling: 95,
    defending: 45,
    skinToneIndex: 1,
    hairColor: 0x1a1512,
  },
  {
    id: 'c_messi_106',
    name: 'Lionel Messi',
    number: '10',
    clubId: 'barcelona',
    clubName: 'Argentina Legend',
    role: 'RW',
    displayPosition: 'SS',
    positionGroup: 'FWD',
    ovr: 106,
    rarity: 'legendary',
    specialSkill: 'Blitz Curler',
    portraitCrop: { src: MESSI_106_CARD_IMAGE, posX: 50, posY: 36, scale: 1.82 },
    fullCardCrop: { src: MESSI_106_CARD_IMAGE, posX: 50, posY: 58, scale: 1.62 },
    pace: 94,
    shooting: 98,
    passing: 99,
    dribbling: 99,
    defending: 42,
    skinToneIndex: 0,
    hairColor: 0x241a14,
  },
  {
    id: 'c_neymar_106',
    name: 'Neymar Jr',
    number: '10',
    clubId: 'barcelona',
    clubName: 'Brazil Legend',
    role: 'LW',
    displayPosition: 'LWF',
    positionGroup: 'FWD',
    ovr: 106,
    rarity: 'legendary',
    specialSkill: 'Momentum Dribbling',
    portraitCrop: { src: NEYMAR_106_CARD_IMAGE, posX: 51, posY: 23, scale: 1.16 },
    fullCardCrop: { src: NEYMAR_106_CARD_IMAGE, posX: 50, posY: 50, scale: 1.15 },
    pace: 97,
    shooting: 93,
    passing: 94,
    dribbling: 99,
    defending: 39,
    skinToneIndex: 1,
    hairColor: 0x141210,
  },
  {
    id: 'c_mbappe_106',
    name: 'Kylian Mbappé',
    number: '10',
    clubId: 'real-madrid',
    clubName: 'France Legend',
    role: 'ST',
    displayPosition: 'CF',
    positionGroup: 'FWD',
    ovr: 106,
    rarity: 'legendary',
    specialSkill: 'Attacking Surge',
    portraitCrop: { src: MBAPPE_106_CARD_IMAGE, posX: 51, posY: 43, scale: 1.78 },
    fullCardCrop: { src: MBAPPE_106_CARD_IMAGE, posX: 50.5, posY: 54.5, scale: 1.56 },
    pace: 99,
    shooting: 97,
    passing: 89,
    dribbling: 97,
    defending: 40,
    skinToneIndex: 2,
    hairColor: 0x111111,
  },
  {
    id: 'c_pele_ic',
    name: 'Pelé',
    number: '10',
    clubId: 'real-madrid',
    clubName: 'World Classics',
    role: 'ST',
    displayPosition: 'CF',
    positionGroup: 'FWD',
    ovr: 102,
    rarity: 'iconic',
    specialSkill: 'Phenomenal Finishing',
    portraitCrop: { src: PELE_102_CARD_IMAGE, posX: 52, posY: 34, scale: 1.55 },
    fullCardCrop: { src: PELE_102_CARD_IMAGE, posX: 50, posY: 50, scale: 1.1 },
    pace: 96,
    shooting: 99,
    passing: 94,
    dribbling: 98,
    defending: 48,
    skinToneIndex: 2,
    hairColor: 0x111111,
  },
  {
    id: 'c_cruyff_ic',
    name: 'Johan Cruyff',
    number: '14',
    clubId: 'barcelona',
    clubName: 'World Classics',
    role: 'RCM',
    displayPosition: 'AMF',
    positionGroup: 'MID',
    ovr: 101,
    rarity: 'iconic',
    specialSkill: 'Momentum Dribbling',
    portraitCrop: { src: CRUYFF_101_CARD_IMAGE, posX: 50, posY: 32, scale: 1.4 },
    fullCardCrop: { src: CRUYFF_101_CARD_IMAGE, posX: 50, posY: 50, scale: 1.06 },
    pace: 94,
    shooting: 94,
    passing: 96,
    dribbling: 99,
    defending: 54,
    skinToneIndex: 0,
    hairColor: 0x2b1d14,
  },
  {
    id: 'c_puskas_ic',
    name: 'Ferenc Puskás',
    number: '10',
    clubId: 'real-madrid',
    clubName: 'World Classics',
    role: 'ST',
    displayPosition: 'CF',
    positionGroup: 'FWD',
    ovr: 100,
    rarity: 'iconic',
    specialSkill: 'Phenomenal Pass',
    portraitCrop: { src: PUSKAS_100_CARD_IMAGE, posX: 51, posY: 35, scale: 1.55 },
    fullCardCrop: { src: PUSKAS_100_CARD_IMAGE, posX: 50, posY: 50, scale: 1.09 },
    pace: 91,
    shooting: 98,
    passing: 95,
    dribbling: 94,
    defending: 45,
    skinToneIndex: 0,
    hairColor: 0x241a14,
  },
  {
    id: 'c_batistuta_sp',
    name: 'Gabriel Batistuta',
    number: '9',
    clubId: 'arsenal',
    clubName: 'Worldwide Special',
    role: 'ST',
    displayPosition: 'CF',
    positionGroup: 'FWD',
    ovr: 99,
    rarity: 'special',
    specialSkill: 'Phenomenal Finishing',
    portraitCrop: { src: BATISTUTA_99_CARD_IMAGE, posX: 52, posY: 32, scale: 1.5 },
    fullCardCrop: { src: BATISTUTA_99_CARD_IMAGE, posX: 50, posY: 50, scale: 1.07 },
    pace: 91,
    shooting: 98,
    passing: 85,
    dribbling: 89,
    defending: 46,
    skinToneIndex: 0,
    hairColor: 0x1a1512,
  },
  {
    id: 'c_owen_sp',
    name: 'Michael Owen',
    number: '10',
    clubId: 'man-city',
    clubName: 'Worldwide Special',
    role: 'ST',
    displayPosition: 'CF',
    positionGroup: 'FWD',
    ovr: 98,
    rarity: 'special',
    specialSkill: 'Acceleration Burst',
    portraitCrop: { src: OWEN_98_CARD_IMAGE, posX: 52, posY: 30, scale: 1.5 },
    fullCardCrop: { src: OWEN_98_CARD_IMAGE, posX: 50, posY: 50, scale: 1.07 },
    pace: 98,
    shooting: 95,
    passing: 84,
    dribbling: 93,
    defending: 38,
    skinToneIndex: 0,
    hairColor: 0x2b1d14,
  },
  {
    id: 'c_bergkamp_sp',
    name: 'Dennis Bergkamp',
    number: '10',
    clubId: 'arsenal',
    clubName: 'Worldwide Special',
    role: 'RCM',
    displayPosition: 'AMF',
    positionGroup: 'MID',
    ovr: 96,
    rarity: 'special',
    specialSkill: 'Game-changing Pass',
    portraitCrop: { src: BERGKAMP_96_CARD_IMAGE, posX: 52, posY: 30, scale: 1.5 },
    fullCardCrop: { src: BERGKAMP_96_CARD_IMAGE, posX: 50, posY: 50, scale: 1.07 },
    pace: 88,
    shooting: 93,
    passing: 96,
    dribbling: 95,
    defending: 50,
    skinToneIndex: 3,
    hairColor: 0x9b7040,
  },
  {
    id: 'c_kaka_leg',
    name: 'Kaká',
    number: '22',
    clubId: 'real-madrid',
    clubName: 'Real Madrid',
    role: 'RCM',
    displayPosition: 'AMF',
    positionGroup: 'MID',
    ovr: 95,
    rarity: 'special',
    specialSkill: 'Momentum Dribbling',
    portraitCrop: { src: LEGENDS_UCL_IMAGE, posX: 16, posY: 28, scale: 2.3 },
    pace: 93,
    shooting: 90,
    passing: 93,
    dribbling: 95,
    defending: 56,
    skinToneIndex: 0,
    hairColor: 0x241a14,
  },
  {
    id: 'c_gerrard_leg',
    name: 'Steven Gerrard',
    number: '8',
    clubId: 'arsenal',
    clubName: 'European Legends',
    role: 'CM',
    displayPosition: 'CM',
    positionGroup: 'MID',
    ovr: 95,
    rarity: 'special',
    specialSkill: 'Phenomenal Pass',
    portraitCrop: { src: LEGENDS_UCL_IMAGE, posX: 85.5, posY: 30, scale: 2.3 },
    pace: 84,
    shooting: 93,
    passing: 94,
    dribbling: 88,
    defending: 86,
    skinToneIndex: 0,
    hairColor: 0x2b1d14,
  },
  { id: 'c_rodri', name: 'Rodri', number: '16', clubId: 'man-city', clubName: 'Manchester City', role: 'CM', displayPosition: 'DMF', positionGroup: 'MID', ovr: 92, rarity: 'legendary', specialSkill: 'Visionary Pass', pace: 73, shooting: 83, passing: 91, dribbling: 85, defending: 88, skinToneIndex: 0, hairColor: 0x241a14 },
  { id: 'c_haaland', name: 'Erling Haaland', number: '9', clubId: 'man-city', clubName: 'Manchester City', role: 'ST', displayPosition: 'ST', positionGroup: 'FWD', ovr: 92, rarity: 'legendary', specialSkill: 'Phenomenal Finishing', pace: 89, shooting: 94, passing: 70, dribbling: 82, defending: 46, skinToneIndex: 3, hairColor: 0xb5894d },
  { id: 'c_vinicius', name: 'Vinícius Jr', number: '7', clubId: 'real-madrid', clubName: 'Real Madrid', role: 'LW', displayPosition: 'LW', positionGroup: 'FWD', ovr: 92, rarity: 'legendary', specialSkill: 'Acceleration Burst', pace: 95, shooting: 86, passing: 83, dribbling: 94, defending: 34, skinToneIndex: 2, hairColor: 0x111111 },
  { id: 'c_bellingham', name: 'Jude Bellingham', number: '5', clubId: 'real-madrid', clubName: 'Real Madrid', role: 'LCM', displayPosition: 'AMF', positionGroup: 'MID', ovr: 91, rarity: 'legendary', specialSkill: 'Momentum Dribbling', pace: 83, shooting: 88, passing: 86, dribbling: 90, defending: 79, skinToneIndex: 1, hairColor: 0x141210 },

  // 47–52: Goalkeepers Expansion (6 unique players)
  { id: 'c_buffon', name: 'Gianluigi Buffon', number: '1', clubId: 'real-madrid', clubName: 'World Classics', role: 'GK', displayPosition: 'GK', positionGroup: 'GK', ovr: 96, rarity: 'iconic', specialSkill: 'GK Directing Defense', pace: 58, shooting: 40, passing: 84, dribbling: 56, defending: 96, skinToneIndex: 0, hairColor: 0x241a14 },
  { id: 'c_casillas', name: 'Iker Casillas', number: '1', clubId: 'real-madrid', clubName: 'Real Madrid', role: 'GK', displayPosition: 'GK', positionGroup: 'GK', ovr: 95, rarity: 'iconic', specialSkill: 'Reflex Shot Stopper', pace: 61, shooting: 42, passing: 86, dribbling: 58, defending: 95, skinToneIndex: 0, hairColor: 0x1a1512 },
  { id: 'c_alisson', name: 'Alisson Becker', number: '1', clubId: 'man-city', clubName: 'European Stars', role: 'GK', displayPosition: 'GK', positionGroup: 'GK', ovr: 90, rarity: 'legendary', specialSkill: '1v1 Sweeper', pace: 58, shooting: 44, passing: 89, dribbling: 59, defending: 90, skinToneIndex: 0, hairColor: 0x2b1d14 },
  { id: 'c_donnarumma', name: 'Gianluigi Donnarumma', number: '99', clubId: 'barcelona', clubName: 'European Stars', role: 'GK', displayPosition: 'GK', positionGroup: 'GK', ovr: 89, rarity: 'epic', specialSkill: 'Penalty Specialist', pace: 54, shooting: 41, passing: 82, dribbling: 54, defending: 89, skinToneIndex: 0, hairColor: 0x1c1714 },
  { id: 'c_oblak', name: 'Jan Oblak', number: '13', clubId: 'real-madrid', clubName: 'La Liga', role: 'GK', displayPosition: 'GK', positionGroup: 'GK', ovr: 88, rarity: 'rare', pace: 53, shooting: 40, passing: 81, dribbling: 52, defending: 89, skinToneIndex: 0, hairColor: 0x241a14 },
  { id: 'c_martinez', name: 'Emiliano Martínez', number: '23', clubId: 'arsenal', clubName: 'Premier League', role: 'GK', displayPosition: 'GK', positionGroup: 'GK', ovr: 87, rarity: 'rare', pace: 55, shooting: 42, passing: 84, dribbling: 55, defending: 88, skinToneIndex: 0, hairColor: 0x241a14 },

  // 53–58: Center-Backs Expansion (6 unique players)
  { id: 'c_maldini', name: 'Paolo Maldini', number: '3', clubId: 'real-madrid', clubName: 'World Classics', role: 'LCB', displayPosition: 'CB', positionGroup: 'DEF', ovr: 98, rarity: 'iconic', specialSkill: 'Fortress Tackle', pace: 87, shooting: 64, passing: 86, dribbling: 82, defending: 98, skinToneIndex: 0, hairColor: 0x1a1512 },
  { id: 'c_beckenbauer', name: 'Franz Beckenbauer', number: '5', clubId: 'man-city', clubName: 'World Classics', role: 'RCB', displayPosition: 'CB', positionGroup: 'DEF', ovr: 97, rarity: 'iconic', specialSkill: 'Build Up Master', pace: 85, shooting: 76, passing: 93, dribbling: 86, defending: 96, skinToneIndex: 0, hairColor: 0x2b1d14 },
  { id: 'c_ramos', name: 'Sergio Ramos', number: '4', clubId: 'real-madrid', clubName: 'Real Madrid', role: 'RCB', displayPosition: 'CB', positionGroup: 'DEF', ovr: 94, rarity: 'special', specialSkill: 'Aerial Fortress', pace: 83, shooting: 76, passing: 82, dribbling: 78, defending: 95, skinToneIndex: 0, hairColor: 0x241a14 },
  { id: 'c_vandijk', name: 'Virgil van Dijk', number: '4', clubId: 'arsenal', clubName: 'Premier League', role: 'LCB', displayPosition: 'CB', positionGroup: 'DEF', ovr: 91, rarity: 'legendary', specialSkill: 'Fortress Tackle', pace: 81, shooting: 62, passing: 82, dribbling: 76, defending: 93, skinToneIndex: 2, hairColor: 0x141210 },
  { id: 'c_araujo', name: 'Ronald Araújo', number: '4', clubId: 'barcelona', clubName: 'Barcelona', role: 'RCB', displayPosition: 'CB', positionGroup: 'DEF', ovr: 87, rarity: 'epic', pace: 86, shooting: 54, passing: 74, dribbling: 71, defending: 88, skinToneIndex: 1, hairColor: 0x141210 },
  { id: 'c_militao', name: 'Éder Militão', number: '3', clubId: 'real-madrid', clubName: 'Real Madrid', role: 'LCB', displayPosition: 'CB', positionGroup: 'DEF', ovr: 86, rarity: 'rare', pace: 86, shooting: 52, passing: 76, dribbling: 73, defending: 87, skinToneIndex: 2, hairColor: 0x111111 },

  // 59–64: Left-Backs Expansion (6 unique players)
  { id: 'c_rcarlos', name: 'Roberto Carlos', number: '3', clubId: 'real-madrid', clubName: 'Real Madrid', role: 'LB', displayPosition: 'LB', positionGroup: 'DEF', ovr: 96, rarity: 'iconic', specialSkill: 'Knuckle Free Kick', pace: 97, shooting: 92, passing: 88, dribbling: 89, defending: 87, skinToneIndex: 1, hairColor: 0x111111 },
  { id: 'c_ashleycole', name: 'Ashley Cole', number: '3', clubId: 'arsenal', clubName: 'Arsenal', role: 'LB', displayPosition: 'LB', positionGroup: 'DEF', ovr: 93, rarity: 'special', specialSkill: 'Lockdown Wingback', pace: 91, shooting: 68, passing: 84, dribbling: 85, defending: 92, skinToneIndex: 2, hairColor: 0x111111 },
  { id: 'c_theo', name: 'Theo Hernández', number: '19', clubId: 'real-madrid', clubName: 'European Stars', role: 'LB', displayPosition: 'LB', positionGroup: 'DEF', ovr: 89, rarity: 'epic', specialSkill: 'Overlapping Run', pace: 95, shooting: 76, passing: 82, dribbling: 86, defending: 83, skinToneIndex: 0, hairColor: 0x3b2819 },
  { id: 'c_davies', name: 'Alphonso Davies', number: '19', clubId: 'man-city', clubName: 'European Stars', role: 'LB', displayPosition: 'LB', positionGroup: 'DEF', ovr: 88, rarity: 'epic', specialSkill: 'Blazing Sprint', pace: 97, shooting: 71, passing: 81, dribbling: 88, defending: 81, skinToneIndex: 2, hairColor: 0x111111 },
  { id: 'c_robertson', name: 'Andrew Robertson', number: '26', clubId: 'arsenal', clubName: 'Premier League', role: 'LB', displayPosition: 'LB', positionGroup: 'DEF', ovr: 87, rarity: 'rare', pace: 85, shooting: 64, passing: 86, dribbling: 82, defending: 84, skinToneIndex: 0, hairColor: 0x3b2819 },
  { id: 'c_nunomendes', name: 'Nuno Mendes', number: '25', clubId: 'man-city', clubName: 'European Stars', role: 'LB', displayPosition: 'LB', positionGroup: 'DEF', ovr: 85, rarity: 'common', pace: 94, shooting: 65, passing: 79, dribbling: 84, defending: 80, skinToneIndex: 2, hairColor: 0x111111 },

  // 65–70: Right-Backs Expansion (6 unique players)
  { id: 'c_cafu', name: 'Cafu', number: '2', clubId: 'real-madrid', clubName: 'World Classics', role: 'RB', displayPosition: 'RB', positionGroup: 'DEF', ovr: 96, rarity: 'iconic', specialSkill: 'Edged Crossing', pace: 94, shooting: 74, passing: 90, dribbling: 89, defending: 90, skinToneIndex: 1, hairColor: 0x141210 },
  { id: 'c_lahm', name: 'Philipp Lahm', number: '21', clubId: 'man-city', clubName: 'World Classics', role: 'RB', displayPosition: 'RB', positionGroup: 'DEF', ovr: 95, rarity: 'iconic', specialSkill: 'Interceptor Pro', pace: 87, shooting: 69, passing: 91, dribbling: 88, defending: 94, skinToneIndex: 0, hairColor: 0x2b1d14 },
  { id: 'c_hakimi', name: 'Achraf Hakimi', number: '2', clubId: 'real-madrid', clubName: 'European Stars', role: 'RB', displayPosition: 'RB', positionGroup: 'DEF', ovr: 90, rarity: 'legendary', specialSkill: 'Overlapping Run', pace: 96, shooting: 78, passing: 84, dribbling: 86, defending: 82, skinToneIndex: 1, hairColor: 0x141210 },
  { id: 'c_trent', name: 'Trent Alexander-Arnold', number: '66', clubId: 'real-madrid', clubName: 'Premier League', role: 'RB', displayPosition: 'RB', positionGroup: 'DEF', ovr: 89, rarity: 'epic', specialSkill: 'Pinpoint Crossing', pace: 79, shooting: 76, passing: 95, dribbling: 84, defending: 80, skinToneIndex: 1, hairColor: 0x141210 },
  { id: 'c_walker', name: 'Kyle Walker', number: '2', clubId: 'man-city', clubName: 'Manchester City', role: 'RB', displayPosition: 'RB', positionGroup: 'DEF', ovr: 87, rarity: 'rare', pace: 93, shooting: 65, passing: 80, dribbling: 79, defending: 86, skinToneIndex: 2, hairColor: 0x111111 },
  { id: 'c_frimpong', name: 'Jeremie Frimpong', number: '30', clubId: 'man-city', clubName: 'European Stars', role: 'RB', displayPosition: 'RB', positionGroup: 'DEF', ovr: 85, rarity: 'rare', pace: 96, shooting: 72, passing: 79, dribbling: 87, defending: 77, skinToneIndex: 2, hairColor: 0x111111 },

  // 71–76: Defensive Midfielders Expansion (6 unique players)
  { id: 'c_vieira', name: 'Patrick Vieira', number: '4', clubId: 'arsenal', clubName: 'Arsenal', role: 'CM', displayPosition: 'DMF', positionGroup: 'MID', ovr: 97, rarity: 'iconic', specialSkill: 'Box-to-Box Engine', pace: 86, shooting: 84, passing: 89, dribbling: 88, defending: 95, skinToneIndex: 2, hairColor: 0x111111 },
  { id: 'c_makelele', name: 'Claude Makélélé', number: '24', clubId: 'real-madrid', clubName: 'Real Madrid', role: 'CM', displayPosition: 'DMF', positionGroup: 'MID', ovr: 94, rarity: 'special', specialSkill: 'Anchor Shield', pace: 83, shooting: 64, passing: 86, dribbling: 84, defending: 95, skinToneIndex: 2, hairColor: 0x111111 },
  { id: 'c_busquets', name: 'Sergio Busquets', number: '5', clubId: 'barcelona', clubName: 'Barcelona', role: 'CM', displayPosition: 'DMF', positionGroup: 'MID', ovr: 93, rarity: 'special', specialSkill: 'Game-changing Pass', pace: 68, shooting: 70, passing: 94, dribbling: 88, defending: 90, skinToneIndex: 0, hairColor: 0x241a14 },
  { id: 'c_kante', name: "N'Golo Kanté", number: '7', clubId: 'arsenal', clubName: 'European Stars', role: 'CM', displayPosition: 'DMF', positionGroup: 'MID', ovr: 89, rarity: 'epic', specialSkill: 'Tireless Presser', pace: 84, shooting: 71, passing: 84, dribbling: 85, defending: 91, skinToneIndex: 2, hairColor: 0x111111 },
  { id: 'c_caicedo', name: 'Moisés Caicedo', number: '25', clubId: 'arsenal', clubName: 'Premier League', role: 'CM', displayPosition: 'DMF', positionGroup: 'MID', ovr: 86, rarity: 'rare', pace: 80, shooting: 70, passing: 83, dribbling: 82, defending: 86, skinToneIndex: 2, hairColor: 0x111111 },
  { id: 'c_camavinga', name: 'Eduardo Camavinga', number: '6', clubId: 'real-madrid', clubName: 'Real Madrid', role: 'CM', displayPosition: 'DMF', positionGroup: 'MID', ovr: 85, rarity: 'common', pace: 83, shooting: 70, passing: 84, dribbling: 86, defending: 82, skinToneIndex: 2, hairColor: 0x111111 },

  // 77–82: Central Midfielders Expansion (6 unique players)
  { id: 'c_xavi', name: 'Xavi Hernández', number: '6', clubId: 'barcelona', clubName: 'Barcelona', role: 'RCM', displayPosition: 'CM', positionGroup: 'MID', ovr: 97, rarity: 'iconic', specialSkill: 'Visionary Pass', pace: 79, shooting: 82, passing: 99, dribbling: 94, defending: 77, skinToneIndex: 0, hairColor: 0x1a1512 },
  { id: 'c_iniesta', name: 'Andrés Iniesta', number: '8', clubId: 'barcelona', clubName: 'Barcelona', role: 'LCM', displayPosition: 'CM', positionGroup: 'MID', ovr: 97, rarity: 'iconic', specialSkill: 'Momentum Dribbling', pace: 82, shooting: 84, passing: 97, dribbling: 98, defending: 70, skinToneIndex: 0, hairColor: 0x241a14 },
  { id: 'c_modric', name: 'Luka Modrić', number: '10', clubId: 'real-madrid', clubName: 'Real Madrid', role: 'RCM', displayPosition: 'CM', positionGroup: 'MID', ovr: 94, rarity: 'special', specialSkill: 'Outside Curler', pace: 78, shooting: 83, passing: 96, dribbling: 94, defending: 76, skinToneIndex: 3, hairColor: 0x7c5c32 },
  { id: 'c_kroos', name: 'Toni Kroos', number: '8', clubId: 'real-madrid', clubName: 'Real Madrid', role: 'LCM', displayPosition: 'CM', positionGroup: 'MID', ovr: 93, rarity: 'legendary', specialSkill: 'Pinpoint Passing', pace: 70, shooting: 86, passing: 97, dribbling: 88, defending: 77, skinToneIndex: 3, hairColor: 0x8b6b3e },
  { id: 'c_dejong', name: 'Frenkie de Jong', number: '21', clubId: 'barcelona', clubName: 'Barcelona', role: 'CM', displayPosition: 'CM', positionGroup: 'MID', ovr: 87, rarity: 'epic', pace: 83, shooting: 71, passing: 88, dribbling: 90, defending: 78, skinToneIndex: 3, hairColor: 0xa6834b },
  { id: 'c_macallister', name: 'Alexis Mac Allister', number: '10', clubId: 'man-city', clubName: 'Premier League', role: 'LCM', displayPosition: 'CM', positionGroup: 'MID', ovr: 86, rarity: 'rare', pace: 76, shooting: 83, passing: 88, dribbling: 86, defending: 77, skinToneIndex: 0, hairColor: 0x3b2819 },

  // 83–87: Attacking Midfielders Expansion (5 unique players)
  { id: 'c_maradona', name: 'Diego Maradona', number: '10', clubId: 'barcelona', clubName: 'World Classics', role: 'RCM', displayPosition: 'AMF', positionGroup: 'MID', ovr: 101, rarity: 'iconic', specialSkill: 'Blitz Curler', pace: 92, shooting: 96, passing: 96, dribbling: 99, defending: 45, skinToneIndex: 1, hairColor: 0x141210 },
  { id: 'c_zidane', name: 'Zinedine Zidane', number: '5', clubId: 'real-madrid', clubName: 'Real Madrid', role: 'RCM', displayPosition: 'AMF', positionGroup: 'MID', ovr: 99, rarity: 'iconic', specialSkill: 'First-Time Magic', pace: 84, shooting: 92, passing: 97, dribbling: 97, defending: 68, skinToneIndex: 0, hairColor: 0x1a1512 },
  { id: 'c_ronaldinho', name: 'Ronaldinho', number: '10', clubId: 'barcelona', clubName: 'Barcelona', role: 'LCM', displayPosition: 'AMF', positionGroup: 'MID', ovr: 98, rarity: 'iconic', specialSkill: 'Elastico Trickster', pace: 93, shooting: 92, passing: 95, dribbling: 99, defending: 42, skinToneIndex: 1, hairColor: 0x141210 },
  { id: 'c_musiala', name: 'Jamal Musiala', number: '42', clubId: 'man-city', clubName: 'European Stars', role: 'RCM', displayPosition: 'AMF', positionGroup: 'MID', ovr: 89, rarity: 'epic', specialSkill: 'Momentum Dribbling', pace: 87, shooting: 83, passing: 85, dribbling: 95, defending: 58, skinToneIndex: 1, hairColor: 0x141210 },
  { id: 'c_wirtz', name: 'Florian Wirtz', number: '10', clubId: 'arsenal', clubName: 'European Stars', role: 'LCM', displayPosition: 'AMF', positionGroup: 'MID', ovr: 89, rarity: 'epic', specialSkill: 'Visionary Pass', pace: 84, shooting: 83, passing: 90, dribbling: 92, defending: 55, skinToneIndex: 0, hairColor: 0x3b2819 },

  // 88–92: Left Wingers Expansion (5 unique players)
  { id: 'c_henry', name: 'Thierry Henry', number: '14', clubId: 'arsenal', clubName: 'Arsenal', role: 'LW', displayPosition: 'LW', positionGroup: 'FWD', ovr: 98, rarity: 'iconic', specialSkill: 'Finesse Blitz', pace: 97, shooting: 96, passing: 88, dribbling: 95, defending: 44, skinToneIndex: 2, hairColor: 0x111111 },
  { id: 'c_ribery', name: 'Franck Ribéry', number: '7', clubId: 'real-madrid', clubName: 'European Legends', role: 'LW', displayPosition: 'LW', positionGroup: 'FWD', ovr: 94, rarity: 'special', specialSkill: 'Momentum Dribbling', pace: 94, shooting: 87, passing: 90, dribbling: 96, defending: 42, skinToneIndex: 0, hairColor: 0x241a14 },
  { id: 'c_leao', name: 'Rafael Leão', number: '10', clubId: 'man-city', clubName: 'European Stars', role: 'LW', displayPosition: 'LW', positionGroup: 'FWD', ovr: 88, rarity: 'epic', specialSkill: 'Acceleration Burst', pace: 94, shooting: 84, passing: 81, dribbling: 90, defending: 36, skinToneIndex: 2, hairColor: 0x111111 },
  { id: 'c_kvara', name: 'Khvicha Kvaratskhelia', number: '77', clubId: 'barcelona', clubName: 'European Stars', role: 'LW', displayPosition: 'LW', positionGroup: 'FWD', ovr: 88, rarity: 'epic', specialSkill: 'Blitz Curler', pace: 89, shooting: 84, passing: 84, dribbling: 92, defending: 43, skinToneIndex: 0, hairColor: 0x1a1512 },
  { id: 'c_doku', name: 'Jérémy Doku', number: '11', clubId: 'man-city', clubName: 'Manchester City', role: 'LW', displayPosition: 'LW', positionGroup: 'FWD', ovr: 85, rarity: 'rare', pace: 96, shooting: 76, passing: 79, dribbling: 93, defending: 35, skinToneIndex: 2, hairColor: 0x111111 },

  // 93–96: Right Wingers Expansion (4 unique players)
  { id: 'c_figo', name: 'Luís Figo', number: '10', clubId: 'real-madrid', clubName: 'Real Madrid', role: 'RW', displayPosition: 'RW', positionGroup: 'FWD', ovr: 95, rarity: 'iconic', specialSkill: 'Edged Crossing', pace: 90, shooting: 88, passing: 93, dribbling: 94, defending: 45, skinToneIndex: 0, hairColor: 0x241a14 },
  { id: 'c_robben', name: 'Arjen Robben', number: '10', clubId: 'real-madrid', clubName: 'World Classics', role: 'RW', displayPosition: 'RW', positionGroup: 'FWD', ovr: 95, rarity: 'iconic', specialSkill: 'Blitz Curler', pace: 95, shooting: 92, passing: 87, dribbling: 94, defending: 38, skinToneIndex: 0, hairColor: 0x3b2819 },
  { id: 'c_salah', name: 'Mohamed Salah', number: '11', clubId: 'arsenal', clubName: 'Premier League', role: 'RW', displayPosition: 'RW', positionGroup: 'FWD', ovr: 92, rarity: 'legendary', specialSkill: 'Phenomenal Finishing', pace: 92, shooting: 92, passing: 86, dribbling: 91, defending: 46, skinToneIndex: 1, hairColor: 0x141210 },
  { id: 'c_palmer', name: 'Cole Palmer', number: '20', clubId: 'man-city', clubName: 'Premier League', role: 'RW', displayPosition: 'RW', positionGroup: 'FWD', ovr: 88, rarity: 'epic', specialSkill: 'Cold Finish', pace: 84, shooting: 88, passing: 88, dribbling: 89, defending: 49, skinToneIndex: 0, hairColor: 0x3b2819 },

  // 97–100: Center-Forwards & Strikers Expansion (4 unique players)
  { id: 'c_r9', name: 'Ronaldo Nazário', number: '9', clubId: 'real-madrid', clubName: 'World Classics', role: 'ST', displayPosition: 'CF', positionGroup: 'FWD', ovr: 100, rarity: 'iconic', specialSkill: 'Phenomenal Finishing', pace: 97, shooting: 98, passing: 86, dribbling: 97, defending: 40, skinToneIndex: 1, hairColor: 0x141210 },
  { id: 'c_vanbasten', name: 'Marco van Basten', number: '9', clubId: 'barcelona', clubName: 'World Classics', role: 'ST', displayPosition: 'ST', positionGroup: 'FWD', ovr: 97, rarity: 'iconic', specialSkill: 'Acrobatic Volley', pace: 89, shooting: 98, passing: 85, dribbling: 91, defending: 44, skinToneIndex: 0, hairColor: 0x2b1d14 },
  { id: 'c_kane', name: 'Harry Kane', number: '9', clubId: 'arsenal', clubName: 'European Stars', role: 'ST', displayPosition: 'ST', positionGroup: 'FWD', ovr: 91, rarity: 'legendary', specialSkill: 'Phenomenal Finishing', pace: 74, shooting: 95, passing: 88, dribbling: 84, defending: 49, skinToneIndex: 0, hairColor: 0x5c4128 },
  { id: 'c_lautaro', name: 'Lautaro Martínez', number: '10', clubId: 'barcelona', clubName: 'European Stars', role: 'ST', displayPosition: 'ST', positionGroup: 'FWD', ovr: 89, rarity: 'epic', specialSkill: 'Fox in the Box', pace: 86, shooting: 90, passing: 79, dribbling: 88, defending: 51, skinToneIndex: 0, hairColor: 0x1a1512 },
];

const RARITY_TO_HOME_PACK: Record<CardRarity, PackTierId> = {
  common: 'standard',
  rare: 'rare',
  epic: 'epic',
  legendary: 'legendary',
  iconic: 'iconic',
  special: 'special',
};

const GEN_FIRST_NAMES = [
  'Lucas', 'Mateo', 'Enzo', 'Hugo', 'Luka', 'Marco', 'Tariq', 'Nico', 'Gavi', 'Rafa',
  'Noah', 'Sander', 'Mikkel', 'Dario', 'Koji', 'Emre', 'Victor', 'Diego', 'Ivan', 'Yanis',
  'Tomas', 'Bruno', 'Stefan', 'Bastian', 'Sami', 'Moussa', 'Kilian', 'Jules', 'Carlos', 'Pedro',
  'Felix', 'Jonas', 'David', 'Pablo', 'Samir', 'Karim', 'Rayan', 'Alex', 'Oscar', 'Matteo',
  'Andrei', 'Nikola', 'Diogo', 'Goncalo', 'Elias', 'Robin', 'Timo', 'Julian', 'Henrik', 'Filip',
];

const GEN_LAST_NAMES = [
  'Silva', 'Moreau', 'Costa', 'Kovacic', 'Rossi', 'Muller', 'Ndiaye', 'Vargas', 'Almeida', 'Lindqvist',
  'Mendes', 'Gomez', 'Novak', 'Ricci', 'Bauer', 'Diallo', 'Pereira', 'Sorensen', 'Fernandez', 'Romano',
  'Ramos', 'Tavares', 'Weber', 'Traore', 'Navas', 'Castillo', 'Barbosa', 'Petrovic', 'Conti', 'Hoffmann',
  'Herrera', 'Machado', 'Bianchi', 'Fischer', 'Konate', 'Ortega', 'Cardoso', 'Horvat', 'Galli', 'Sato',
  'Morales', 'Pinheiro', 'Marino', 'Schmidt', 'Sissoko', 'Ruiz', 'Baptista', 'Babic', 'Lombardi', 'Dembele',
  'Vidal', 'Camara', 'Leclerc', 'Keller', 'Toure', 'Cabral', 'Brito', 'Kralj', 'Esposito', 'Ito',
];

const GEN_CLUB_POOL: { id: TeamId; name: string }[] = [
  { id: 'real-madrid', name: 'Madrid Royals' },
  { id: 'barcelona', name: 'Catalunya FC' },
  { id: 'man-city', name: 'Manchester Sky' },
  { id: 'arsenal', name: 'North London' },
];

const GEN_POSITIONS: {
  role: PlayerRole;
  displayPosition: string;
  positionGroup: 'GK' | 'DEF' | 'MID' | 'FWD';
}[] = [
  { role: 'GK', displayPosition: 'GK', positionGroup: 'GK' },
  { role: 'LCB', displayPosition: 'CB', positionGroup: 'DEF' },
  { role: 'RCB', displayPosition: 'CB', positionGroup: 'DEF' },
  { role: 'LB', displayPosition: 'LB', positionGroup: 'DEF' },
  { role: 'RB', displayPosition: 'RB', positionGroup: 'DEF' },
  { role: 'CM', displayPosition: 'DMF', positionGroup: 'MID' },
  { role: 'LCM', displayPosition: 'CM', positionGroup: 'MID' },
  { role: 'RCM', displayPosition: 'AMF', positionGroup: 'MID' },
  { role: 'LW', displayPosition: 'LW', positionGroup: 'FWD' },
  { role: 'RW', displayPosition: 'RW', positionGroup: 'FWD' },
  { role: 'ST', displayPosition: 'CF', positionGroup: 'FWD' },
  { role: 'ST', displayPosition: 'ST', positionGroup: 'FWD' },
];

const GEN_SKILLS: Record<'GK' | 'DEF' | 'MID' | 'FWD', string[]> = {
  GK: ['Reflex Shot Stopper', '1v1 Sweeper', 'Penalty Specialist', 'Low Punt'],
  DEF: ['Fortress Tackle', 'Aerial Fortress', 'Interceptor Pro', 'Sliding Tackle'],
  MID: ['Visionary Pass', 'Through Passing', 'One-Touch Pass', 'Box-to-Box Engine'],
  FWD: ['First-Time Shot', 'Acceleration Burst', 'Long-Range Curler', 'Clinical Finisher'],
};

const PACK_ORDER: PackTierId[] = ['standard', 'rare', 'epic', 'legendary', 'iconic', 'special'];

function buildExclusivePackRosters(): Record<PackTierId, PlayerCard[]> {
  const rosters: Record<PackTierId, PlayerCard[]> = {
    standard: [],
    rare: [],
    epic: [],
    legendary: [],
    iconic: [],
    special: [],
  };
  const usedNames = new Set<string>();

  // 1. Place every handcrafted core card into its exact signature pack (0 overlap)
  for (const core of CORE_PLAYER_CARDS) {
    const homePack = RARITY_TO_HOME_PACK[core.rarity];
    rosters[homePack].push({ ...core, packId: homePack });
    usedNames.add(core.name.toLowerCase());
  }

  // 2. Deterministically populate each pack up to exactly 100 unique exclusive players
  let nameCursor = 0;
  for (let pIdx = 0; pIdx < PACK_ORDER.length; pIdx++) {
    const packId = PACK_ORDER[pIdx];
    const current = rosters[packId];
    let slotSeq = 0;

    while (current.length < 100) {
      let fullName = '';
      for (let attempt = 0; attempt < 3000; attempt++) {
        const idx = nameCursor + attempt;
        const fn = GEN_FIRST_NAMES[(idx * 7 + pIdx * 13) % GEN_FIRST_NAMES.length];
        const ln = GEN_LAST_NAMES[(Math.floor(idx / GEN_FIRST_NAMES.length) * 11 + idx * 3 + pIdx * 17) % GEN_LAST_NAMES.length];
        const candidate = `${fn} ${ln}`;
        if (!usedNames.has(candidate.toLowerCase())) {
          fullName = candidate;
          nameCursor = idx + 1;
          break;
        }
      }
      if (!fullName) {
        fullName = `Scout Player ${packId.toUpperCase()} ${slotSeq + 1}`;
      }
      usedNames.add(fullName.toLowerCase());

      const pos = GEN_POSITIONS[(slotSeq + pIdx * 3) % GEN_POSITIONS.length];
      const club = GEN_CLUB_POOL[(slotSeq + pIdx) % GEN_CLUB_POOL.length];

      // Assign pack-appropriate rarity & OVR spread so every pack feels distinct & realistic
      let rarity: CardRarity;
      let ovr: number;
      if (packId === 'standard') {
        rarity = slotSeq % 12 === 0 ? 'rare' : 'common';
        ovr = rarity === 'rare' ? 84 + (slotSeq % 3) : 76 + (slotSeq % 8);
      } else if (packId === 'rare') {
        rarity = slotSeq % 9 === 0 ? 'epic' : slotSeq % 3 === 0 ? 'common' : 'rare';
        ovr = rarity === 'epic' ? 87 + (slotSeq % 2) : rarity === 'rare' ? 83 + (slotSeq % 4) : 79 + (slotSeq % 4);
      } else if (packId === 'epic') {
        rarity = slotSeq % 10 === 0 ? 'legendary' : slotSeq % 2 === 0 ? 'epic' : 'rare';
        ovr = rarity === 'legendary' ? 91 + (slotSeq % 2) : rarity === 'epic' ? 86 + (slotSeq % 4) : 83 + (slotSeq % 3);
      } else if (packId === 'legendary') {
        rarity = slotSeq < 6 ? 'legendary' : slotSeq < 48 ? 'epic' : 'rare';
        ovr = rarity === 'legendary' ? 91 + (slotSeq % 3) : rarity === 'epic' ? 87 + (slotSeq % 4) : 84 + (slotSeq % 3);
      } else if (packId === 'iconic') {
        rarity = slotSeq < 5 ? 'iconic' : slotSeq < 46 ? 'epic' : 'rare';
        ovr = rarity === 'iconic' ? 93 + (slotSeq % 3) : rarity === 'epic' ? 88 + (slotSeq % 4) : 85 + (slotSeq % 3);
      } else {
        // special event pack
        rarity = slotSeq < 6 ? 'special' : slotSeq < 50 ? 'epic' : 'rare';
        ovr = rarity === 'special' ? 92 + (slotSeq % 3) : rarity === 'epic' ? 87 + (slotSeq % 4) : 84 + (slotSeq % 3);
      }

      const isGk = pos.positionGroup === 'GK';
      const isDef = pos.positionGroup === 'DEF';
      const isFwd = pos.positionGroup === 'FWD';
      const num = String(((slotSeq * 3 + pIdx * 7) % 98) + 1);
      const skillBank = GEN_SKILLS[pos.positionGroup];

      current.push({
        id: `pk_${packId}_${slotSeq + 1}`,
        name: fullName,
        number: num,
        clubId: club.id,
        clubName: club.name,
        role: pos.role,
        displayPosition: pos.displayPosition,
        positionGroup: pos.positionGroup,
        ovr,
        rarity,
        packId,
        specialSkill: ovr >= 86 ? skillBank[(slotSeq + pIdx) % skillBank.length] : undefined,
        pace: isGk ? 48 + (slotSeq % 14) : Math.min(97, Math.max(66, ovr - 4 + ((slotSeq * 5) % 12))),
        shooting: isGk ? 38 + (slotSeq % 10) : isFwd ? Math.min(96, ovr + 1) : isDef ? 52 + (slotSeq % 18) : ovr - 6,
        passing: isGk ? 72 + (slotSeq % 12) : Math.min(95, Math.max(68, ovr - 3 + (slotSeq % 7))),
        dribbling: isGk ? 50 + (slotSeq % 12) : Math.min(96, Math.max(65, ovr - 2 + (slotSeq % 8))),
        defending: isGk ? ovr : isDef ? Math.min(96, ovr + 1) : isFwd ? 38 + (slotSeq % 16) : 64 + (slotSeq % 18),
        skinToneIndex: (slotSeq + pIdx) % 4,
        hairColor: [0x141210, 0x241a14, 0x3b2819, 0x7c5c32, 0x111111][(slotSeq + pIdx) % 5],
      });

      slotSeq++;
    }

    rosters[packId].sort((a, b) => b.ovr - a.ovr);
  }

  return rosters;
}

export const PACK_EXCLUSIVE_ROSTERS: Record<PackTierId, PlayerCard[]> = buildExclusivePackRosters();

export function getPackRoster(packId: PackTierId): PlayerCard[] {
  return PACK_EXCLUSIVE_ROSTERS[packId] ?? PACK_EXCLUSIVE_ROSTERS.standard;
}

export const PLAYER_CARDS: PlayerCard[] = [
  ...PACK_EXCLUSIVE_ROSTERS.legendary,
  ...PACK_EXCLUSIVE_ROSTERS.iconic,
  ...PACK_EXCLUSIVE_ROSTERS.special,
  ...PACK_EXCLUSIVE_ROSTERS.epic,
  ...PACK_EXCLUSIVE_ROSTERS.rare,
  ...PACK_EXCLUSIVE_ROSTERS.standard,
];

export type PositionFilterCode =
  | 'ALL'
  | 'GK'
  | 'CB'
  | 'LB'
  | 'RB'
  | 'CM'
  | 'AMF'
  | 'DMF'
  | 'LW'
  | 'RW'
  | 'CF'
  | 'ST';

export const POSITION_FILTER_OPTIONS: PositionFilterCode[] = [
  'ALL',
  'GK',
  'CB',
  'LB',
  'RB',
  'CM',
  'AMF',
  'DMF',
  'LW',
  'RW',
  'CF',
  'ST',
];

export function getCanonicalPosition(card: PlayerCard): Exclude<PositionFilterCode, 'ALL'> {
  const dp = card.displayPosition;
  if (card.role === 'GK' || dp === 'GK') return 'GK';
  if (dp === 'CB' || card.role === 'LCB' || card.role === 'RCB') return 'CB';
  if (dp === 'LB' || card.role === 'LB') return 'LB';
  if (dp === 'RB' || card.role === 'RB') return 'RB';
  if (dp === 'DMF') return 'DMF';
  if (dp === 'AMF' || dp === 'SS') return 'AMF';
  if (dp === 'CM' || dp === 'CMF' || card.role === 'CM' || card.role === 'LCM' || card.role === 'RCM' || card.role === 'LM' || card.role === 'RM') {
    return 'CM';
  }
  if (dp === 'LW' || dp === 'LWF' || card.role === 'LW') return 'LW';
  if (dp === 'RW' || dp === 'RWF' || card.role === 'RW') return 'RW';
  if (dp === 'CF') return 'CF';
  return 'ST';
}

const BASE_CARD_MAP: Record<string, PlayerCard> = PLAYER_CARDS.reduce(
  (acc, card) => {
    acc[card.id] = card;
    return acc;
  },
  {} as Record<string, PlayerCard>
);

// Backward-compatible lookup aliases for older saved profiles without adding duplicates to rosters
export const CARD_MAP: Record<string, PlayerCard> = {
  ...BASE_CARD_MAP,
  c_ronaldo_leg: BASE_CARD_MAP.c_ronaldo_107,
  c_messi_leg: BASE_CARD_MAP.c_messi_106,
  c_mbappe_se: BASE_CARD_MAP.c_mbappe_106,
  c_yamal_se: BASE_CARD_MAP.c_yamal,
  c_saka_se: BASE_CARD_MAP.c_saka,
  c_haaland_se: BASE_CARD_MAP.c_haaland,
};

export const STARTER_COLLECTION_IDS: string[] = [
  'c_courtois',
  'c_carvajal',
  'c_rudiger',
  'c_saliba',
  'c_balde',
  'c_rice',
  'c_pedri',
  'c_valverde',
  'c_saka',
  'c_havertz',
  'c_raphinha',
];

export interface PackDefinition {
  id: PackTierId;
  name: string;
  cost: number;
  cost10x: number;
  description: string;
  cardCount: number;
  odds: Record<CardRarity, number>;
  accentHex: string;
}

export const PACK_TIERS: PackDefinition[] = [
  {
    id: 'standard',
    name: 'Standard Pack',
    cost: 300,
    cost10x: 2700,
    description: '100 Exclusive Standard Roster · 76–87 OVR squad prospects.',
    cardCount: 1,
    odds: { common: 0.72, rare: 0.24, epic: 0.04, legendary: 0, iconic: 0, special: 0 },
    accentHex: '#94A3B8',
  },
  {
    id: 'rare',
    name: 'Rare Pack',
    cost: 800,
    cost10x: 7200,
    description: '100 Exclusive Rare Roster · Strong 82–89 OVR midfield & defense.',
    cardCount: 1,
    odds: { common: 0.20, rare: 0.66, epic: 0.14, legendary: 0, iconic: 0, special: 0 },
    accentHex: '#10B981',
  },
  {
    id: 'epic',
    name: 'Epic Pack',
    cost: 1800,
    cost10x: 16200,
    description: '100 Exclusive Epic Roster · Top 86–92 OVR European starters.',
    cardCount: 1,
    odds: { common: 0, rare: 0.42, epic: 0.50, legendary: 0.08, iconic: 0, special: 0 },
    accentHex: '#A855F7',
  },
  {
    id: 'legendary',
    name: 'Legendary Pack',
    cost: 100,
    cost10x: 900,
    description: '100 Exclusive Box · Rare 3% shot at 106–107 Ronaldo, Messi, Neymar & Mbappé.',
    cardCount: 1,
    odds: { common: 0, rare: 0.46, epic: 0.42, legendary: 0.12, iconic: 0, special: 0 },
    accentHex: '#F59E0B',
  },
  {
    id: 'iconic',
    name: 'Iconic Pack',
    cost: 4500,
    cost10x: 40500,
    description: '100 Exclusive Classics · Rare 3% shot at Pelé 102, Cruyff 101, Puskás 100 & Icons.',
    cardCount: 1,
    odds: { common: 0, rare: 0.44, epic: 0.44, legendary: 0, iconic: 0.12, special: 0 },
    accentHex: '#22C55E',
  },
  {
    id: 'special',
    name: 'Special Event Pack',
    cost: 5500,
    cost10x: 49500,
    description: '100 Exclusive Worldwide Stars · Rare 3.5% shot at 96–99 OVR Special Legends.',
    cardCount: 1,
    odds: { common: 0, rare: 0.42, epic: 0.44, legendary: 0, iconic: 0, special: 0.14 },
    accentHex: '#EAB308',
  },
];

export const LEGENDARY_SHOWCASE_IDS = [
  'c_ronaldo_107',
  'c_messi_106',
  'c_neymar_106',
  'c_mbappe_106',
];

export const WORLD_CLASSICS_SHOWCASE_IDS = ['c_pele_ic', 'c_cruyff_ic', 'c_puskas_ic'];

export const WORLDWIDE_SPECIAL_SHOWCASE_IDS = [
  'c_batistuta_sp',
  'c_owen_sp',
  'c_bergkamp_sp',
];

export const LEGENDS_FEATURED_IDS = [
  'c_ronaldo_107',
  'c_messi_106',
  'c_neymar_106',
  'c_mbappe_106',
  'c_pele_ic',
  'c_cruyff_ic',
  'c_puskas_ic',
  'c_maradona',
  'c_r9',
  'c_batistuta_sp',
  'c_zidane',
  'c_owen_sp',
  'c_ronaldinho',
  'c_maldini',
  'c_henry',
  'c_bergkamp_sp',
  'c_kaka_leg',
  'c_gerrard_leg',
];

export function rollCardFromPack(
  packId: PackTierId,
  forceFeatured = false,
  excludeIds?: Set<string>
): PlayerCard {
  const roster = getPackRoster(packId);
  const onlyUnpicked = (list: PlayerCard[]) =>
    excludeIds && excludeIds.size > 0 ? list.filter((c) => !excludeIds.has(c.id)) : list;

  const pack = PACK_TIERS.find((p) => p.id === packId) ?? PACK_TIERS[0];
  const showcaseIds =
    packId === 'legendary'
      ? LEGENDARY_SHOWCASE_IDS
      : packId === 'iconic'
        ? WORLD_CLASSICS_SHOWCASE_IDS
        : packId === 'special'
          ? WORLDWIDE_SPECIAL_SHOWCASE_IDS
          : [];

  // Realistic low top-star hit rate (~3% on single spin; slight boost only on 10x slot-1 guarantee)
  const showcaseSet = new Set(showcaseIds);
  const showcaseRate = forceFeatured ? 0.14 : 0.03;
  if (showcaseIds.length > 0 && Math.random() < showcaseRate) {
    const featured = onlyUnpicked(roster.filter((c) => showcaseSet.has(c.id)));
    if (featured.length > 0) {
      return featured[Math.floor(Math.random() * featured.length)];
    }
  }

  const roll = Math.random();
  let accum = 0;
  let chosenRarity: CardRarity = 'rare';
  const entries = Object.entries(pack.odds) as [CardRarity, number][];
  for (const [rarity, prob] of entries) {
    accum += prob;
    if (roll <= accum && prob > 0) {
      chosenRarity = rarity;
      break;
    }
  }

  // When rolling inside top rarity tier without hitting the 3% showcase jackpot, prefer non-showcase top tier cards first
  const rarityPool = onlyUnpicked(
    roster.filter((c) => c.rarity === chosenRarity && !showcaseSet.has(c.id))
  );
  if (rarityPool.length > 0) {
    return rarityPool[Math.floor(Math.random() * rarityPool.length)];
  }

  if (forceFeatured) {
    const epicOrBetter = onlyUnpicked(
      roster.filter((c) => c.rarity === 'epic' || c.rarity === 'legendary' || c.rarity === 'iconic' || c.rarity === 'special')
    );
    if (epicOrBetter.length > 0) {
      return epicOrBetter[Math.floor(Math.random() * epicOrBetter.length)];
    }
  }

  const anyRarityMatch = onlyUnpicked(roster.filter((c) => c.rarity === chosenRarity));
  if (anyRarityMatch.length > 0) {
    return anyRarityMatch[Math.floor(Math.random() * anyRarityMatch.length)];
  }

  const anyUnpicked = onlyUnpicked(roster);
  const fallbackPool = anyUnpicked.length > 0 ? anyUnpicked : roster;
  return fallbackPool[Math.floor(Math.random() * fallbackPool.length)];
}

export function rollTenCardsFromPack(packId: PackTierId): PlayerCard[] {
  const pickedIds = new Set<string>();
  const cards: PlayerCard[] = [];
  const first = rollCardFromPack(packId, true, pickedIds);
  pickedIds.add(first.id);
  cards.push(first);
  for (let i = 1; i < 10; i++) {
    const next = rollCardFromPack(packId, false, pickedIds);
    pickedIds.add(next.id);
    cards.push(next);
  }
  return cards;
}

export function getShowcaseCardsForPack(packId: PackTierId): PlayerCard[] {
  const roster = getPackRoster(packId);
  if (packId === 'legendary') {
    return LEGENDARY_SHOWCASE_IDS.map((id) => CARD_MAP[id]).filter(Boolean);
  }
  if (packId === 'iconic') {
    return WORLD_CLASSICS_SHOWCASE_IDS.map((id) => CARD_MAP[id]).filter(Boolean);
  }
  if (packId === 'special') {
    return WORLDWIDE_SPECIAL_SHOWCASE_IDS.map((id) => CARD_MAP[id]).filter(Boolean);
  }
  return [...roster].sort((a, b) => b.ovr - a.ovr).slice(0, 3);
}

// Always returns the best 3 featured players for any pack (all guaranteed exclusive to getPackRoster(packId))
export function getFeaturedThreeForPack(packId: PackTierId): PlayerCard[] {
  return getShowcaseCardsForPack(packId)
    .slice(0, 3)
    .sort((a, b) => b.ovr - a.ovr);
}

export function getPackBestPlayer(packId: PackTierId): PlayerCard {
  const roster = getPackRoster(packId);
  return [...roster].sort((a, b) => b.ovr - a.ovr)[0] ?? PLAYER_CARDS[0];
}

export function getCardSkillDisplay(card: PlayerCard): string {
  if (card.specialSkill) return card.specialSkill;
  if (card.positionGroup === 'GK') return 'Reflex Shot Stopper';
  if (card.pace >= 90) return 'Acceleration Burst';
  if (card.shooting >= 84) return 'Clinical Finisher';
  if (card.passing >= 85) return 'Pinpoint Passing';
  if (card.dribbling >= 86) return 'Close Ball Control';
  if (card.defending >= 83) return 'Sliding Interception';
  return 'All-Round Dynamo';
}

export const LEGENDS_PACK_COST_COINS = 100;
export const LEGENDS_PACK_COST_10X_COINS = 900;
export const LEGENDS_PACK_COST_GEMS = 100;
export const LEGENDS_PACK_COST_10X_GEMS = 800;

export function rollLegendsSpecialPack(
  guaranteedElite = false,
  excludeIds?: Set<string>
): PlayerCard {
  return rollCardFromPack('legendary', guaranteedElite, excludeIds);
}

export function rollLegendsTenPack(): PlayerCard[] {
  return rollTenCardsFromPack('legendary');
}

export const DAILY_MISSIONS: MissionDef[] = [
  {
    id: 'daily_kickoff',
    title: 'Matchday Kickoff',
    description: 'Complete at least 1 match in VS AI or Online PVP.',
    target: 1,
    rewardCoins: 400,
    rewardGems: 40,
    rewardXp: 150,
  },
  {
    id: 'daily_scorer',
    title: 'Sharp Finisher',
    description: 'Score 2 or more career goals across matches.',
    target: 2,
    rewardCoins: 600,
    rewardGems: 60,
    rewardXp: 220,
  },
  {
    id: 'daily_penalty_run',
    title: 'Spot-Kick Nerve',
    description: 'Complete today’s Daily Penalty Shootout challenge.',
    target: 1,
    rewardCoins: 450,
    rewardGems: 50,
    rewardXp: 180,
  },
  {
    id: 'daily_scout',
    title: 'Transfer Scout',
    description: 'Claim your Daily Free Spin or open 1 player pack.',
    target: 1,
    rewardCoins: 350,
    rewardGems: 45,
    rewardXp: 140,
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_kickoff',
    title: 'First Kickoff',
    description: 'Complete your first full match in VS AI or PVP.',
    rewardCoins: 300,
    rewardXp: 150,
  },
  {
    id: 'first_win',
    title: 'Matchday Winner',
    description: 'Win an 11v11 football match.',
    rewardCoins: 500,
    rewardXp: 250,
  },
  {
    id: 'hat_trick',
    title: 'Clinical Finisher',
    description: 'Score 3 or more goals in a single match.',
    rewardCoins: 800,
    rewardXp: 350,
  },
  {
    id: 'pack_collector',
    title: 'Scout Network',
    description: 'Open 3 player packs in Spin & Packs.',
    rewardCoins: 450,
    rewardXp: 200,
  },
  {
    id: 'penalty_ace',
    title: 'Spot-Kick Specialist',
    description: 'Score 4 or more penalties in the Daily Penalty Challenge.',
    rewardCoins: 600,
    rewardXp: 300,
  },
  {
    id: 'pvp_challenger',
    title: 'Online Challenger',
    description: 'Play an online multiplayer PVP match.',
    rewardCoins: 750,
    rewardXp: 400,
  },
];

export function computeTeamRatingsFromCards(lineupIds: string[], fallbackClubId: TeamId) {
  const cards = lineupIds.map((id) => CARD_MAP[id]).filter(Boolean);
  if (cards.length < 11) {
    return { ovr: 86, attack: 87, midfield: 86, defense: 85, pace: 86, shooting: 86, clubId: fallbackClubId };
  }
  const fwds = cards.filter((c) => c.positionGroup === 'FWD');
  const mids = cards.filter((c) => c.positionGroup === 'MID');
  const defs = cards.filter((c) => c.positionGroup === 'DEF' || c.positionGroup === 'GK');

  const avg = (list: PlayerCard[], key: keyof PlayerCard) =>
    list.length
      ? Math.round(list.reduce((s, c) => s + Number(c[key]), 0) / list.length)
      : 85;

  const ovr = avg(cards, 'ovr');
  const attack = avg(fwds.length ? fwds : cards, 'ovr');
  const midfield = avg(mids.length ? mids : cards, 'ovr');
  const defense = avg(defs.length ? defs : cards, 'ovr');
  const pace = avg(cards, 'pace');
  const shooting = avg(fwds.length ? fwds : cards, 'shooting');
  return { ovr, attack, midfield, defense, pace, shooting, clubId: fallbackClubId };
}
