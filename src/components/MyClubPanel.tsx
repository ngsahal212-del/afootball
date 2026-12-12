import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  Coins,
  Crown,
  Save,
  Search,
  Shirt,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  CARD_MAP,
  FORMATIONS,
  computeTeamRatingsFromCards,
  getCardSkillDisplay,
} from '../data/cards';
import {
  MANAGERS,
  MANAGER_MAP,
  PLAYSTYLES,
  PLAYSTYLE_MAP,
  computeCollectiveStrength,
  getAllKitOptions,
  getPositionFit,
  resolveTeamKit,
} from '../data/squadMeta';
import { TEAMS, TEAM_MAP } from '../data/teams';
import {
  FormationId,
  PlayerCard,
  TeamId,
  TeamPlaystyleId,
  UserProfile,
} from '../types/game';
import { useViewportMode } from '../utils/viewport';
import { ClubCrest } from './ClubCrest';
import { PlayerCardView } from './PlayerCardView';
import { KitShirtIcon, ManagerPortraitSvg, PlayerFaceThumbnail } from './SquadVisuals';

export interface SquadSavePayload {
  formation: FormationId;
  lineupCardIds: string[];
  managerId: string;
  playstyle: TeamPlaystyleId;
  captainIndex: number;
  favoriteTeamId: TeamId;
  homeKitId: string;
  awayKitId: string;
}

interface MyClubPanelProps {
  profile: UserProfile;
  onSaveSquad: (payload: SquadSavePayload) => void;
  onBack: () => void;
}

type ActiveModal =
  | null
  | { type: 'details'; slotIndex: number }
  | { type: 'replace'; slotIndex: number | null }
  | { type: 'formation' }
  | { type: 'manager' }
  | { type: 'kits'; tab: 'club' | 'homeKit' | 'awayKit' };

const RARITY_CARD_FRAME: Record<string, { foil: string; edge: string; ovr: string }> = {
  common: {
    foil: 'from-slate-400/25 via-slate-600/10 to-transparent',
    edge: 'border-slate-400/55',
    ovr: 'text-white',
  },
  rare: {
    foil: 'from-emerald-400/30 via-teal-500/10 to-transparent',
    edge: 'border-emerald-400/70',
    ovr: 'text-emerald-300',
  },
  epic: {
    foil: 'from-fuchsia-500/35 via-purple-600/15 to-transparent',
    edge: 'border-purple-400/75',
    ovr: 'text-purple-200',
  },
  legendary: {
    foil: 'from-amber-400/45 via-yellow-500/15 to-transparent',
    edge: 'border-amber-400/85',
    ovr: 'text-amber-300',
  },
  iconic: {
    foil: 'from-emerald-400/45 via-amber-400/20 to-transparent',
    edge: 'border-[#D4AF37]',
    ovr: 'text-[#FDE047]',
  },
  special: {
    foil: 'from-cyan-400/45 via-emerald-400/20 to-transparent',
    edge: 'border-cyan-300',
    ovr: 'text-amber-300',
  },
};

function getShortCardName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return fullName;
  const last = parts[parts.length - 1];
  if (last === 'Jr' && parts.length >= 2) return `${parts[parts.length - 2]} Jr`;
  return last;
}

export const MyClubPanel: React.FC<MyClubPanelProps> = ({
  profile,
  onSaveSquad,
  onBack,
}) => {
  const { isMobileLandscape, isMobilePortrait } = useViewportMode();

  // Draft state so users can drag, rearrange, experiment, and click Save Squad (also saved seamlessly)
  const [draftFormation, setDraftFormation] = useState<FormationId>(profile.formation);
  const [draftLineup, setDraftLineup] = useState<string[]>(profile.lineupCardIds);
  const [draftManagerId, setDraftManagerId] = useState<string>(profile.managerId);
  const [draftPlaystyle, setDraftPlaystyle] = useState<TeamPlaystyleId>(profile.playstyle);
  const [draftCaptainIdx, setDraftCaptainIdx] = useState<number>(profile.captainIndex ?? 9);
  const [draftTeamId, setDraftTeamId] = useState<TeamId>(profile.favoriteTeamId);
  const [draftHomeKitId, setDraftHomeKitId] = useState<string>(profile.homeKitId);
  const [draftAwayKitId, setDraftAwayKitId] = useState<string>(profile.awayKitId);

  const [selectedSlot, setSelectedSlot] = useState<number>(9);
  const [modal, setModal] = useState<ActiveModal>(null);
  const [reserveFilter, setReserveFilter] = useState<'ALL' | 'GK' | 'DEF' | 'MID' | 'FWD'>('ALL');
  const [reserveSearch, setReserveSearch] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  // Pointer + HTML5 Drag-and-Drop tracking for responsive mouse & touch swapping
  const pitchRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    slotIndex: number;
    startX: number;
    startY: number;
    dragging: boolean;
  } | null>(null);
  const [draggingFrom, setDraggingFrom] = useState<number | null>(null);
  const [hoverSlot, setHoverSlot] = useState<number | null>(null);
  const [dragPointer, setDragPointer] = useState<{ x: number; y: number } | null>(null);

  // Sync if external profile updates (e.g. from Pack Spin)
  useEffect(() => {
    setDraftFormation(profile.formation);
    setDraftLineup(profile.lineupCardIds);
    setDraftManagerId(profile.managerId);
    setDraftPlaystyle(profile.playstyle);
    setDraftCaptainIdx(profile.captainIndex ?? 9);
    setDraftTeamId(profile.favoriteTeamId);
    setDraftHomeKitId(profile.homeKitId);
    setDraftAwayKitId(profile.awayKitId);
  }, [
    profile.formation,
    profile.lineupCardIds,
    profile.managerId,
    profile.playstyle,
    profile.captainIndex,
    profile.favoriteTeamId,
    profile.homeKitId,
    profile.awayKitId,
  ]);

  const activeTeam = TEAM_MAP[draftTeamId] ?? TEAMS[0];
  const activeManager = MANAGER_MAP[draftManagerId] ?? MANAGERS[0];
  const activePlaystyle = PLAYSTYLE_MAP[draftPlaystyle] ?? PLAYSTYLES[0];
  const activeFormation = FORMATIONS[draftFormation] ?? FORMATIONS['4-2-1-3'];
  const slots = activeFormation.slots;
  const homeKit = resolveTeamKit(activeTeam, draftHomeKitId, false);
  const awayKit = resolveTeamKit(activeTeam, draftAwayKitId, true);

  const ownedCards = useMemo(() => {
    return profile.collectionIds
      .map((id) => CARD_MAP[id])
      .filter(Boolean)
      .sort((a, b) => b.ovr - a.ovr);
  }, [profile.collectionIds]);

  const collectiveStrength = useMemo(
    () =>
      computeCollectiveStrength(draftLineup, draftFormation, draftManagerId, draftPlaystyle),
    [draftLineup, draftFormation, draftManagerId, draftPlaystyle]
  );

  const ratings = useMemo(
    () => computeTeamRatingsFromCards(draftLineup, draftTeamId),
    [draftLineup, draftTeamId]
  );

  const hasUnsavedChanges = useMemo(() => {
    if (draftFormation !== profile.formation) return true;
    if (draftManagerId !== profile.managerId) return true;
    if (draftPlaystyle !== profile.playstyle) return true;
    if (draftCaptainIdx !== (profile.captainIndex ?? 9)) return true;
    if (draftTeamId !== profile.favoriteTeamId) return true;
    if (draftHomeKitId !== profile.homeKitId) return true;
    if (draftAwayKitId !== profile.awayKitId) return true;
    return draftLineup.some((id, idx) => id !== profile.lineupCardIds[idx]);
  }, [
    draftFormation,
    draftManagerId,
    draftPlaystyle,
    draftCaptainIdx,
    draftTeamId,
    draftHomeKitId,
    draftAwayKitId,
    draftLineup,
    profile,
  ]);

  const commitSave = (override?: Partial<SquadSavePayload>) => {
    onSaveSquad({
      formation: override?.formation ?? draftFormation,
      lineupCardIds: override?.lineupCardIds ?? draftLineup,
      managerId: override?.managerId ?? draftManagerId,
      playstyle: override?.playstyle ?? draftPlaystyle,
      captainIndex: override?.captainIndex ?? draftCaptainIdx,
      favoriteTeamId: override?.favoriteTeamId ?? draftTeamId,
      homeKitId: override?.homeKitId ?? draftHomeKitId,
      awayKitId: override?.awayKitId ?? draftAwayKitId,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleBackClick = () => {
    if (hasUnsavedChanges) {
      commitSave();
    }
    onBack();
  };

  const swapTwoSlots = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= 11 || toIdx >= 11) return;
    setDraftLineup((prev) => {
      const next = [...prev];
      const temp = next[fromIdx];
      next[fromIdx] = next[toIdx];
      next[toIdx] = temp;
      return next;
    });
    if (draftCaptainIdx === fromIdx) setDraftCaptainIdx(toIdx);
    else if (draftCaptainIdx === toIdx) setDraftCaptainIdx(fromIdx);
    setSelectedSlot(toIdx);
  };

  const assignCardToSlot = (slotIdx: number, cardId: string) => {
    setDraftLineup((prev) => {
      const next = [...prev];
      const existingIdx = next.indexOf(cardId);
      if (existingIdx >= 0 && existingIdx !== slotIdx) {
        const replaced = next[slotIdx];
        next[slotIdx] = cardId;
        next[existingIdx] = replaced;
      } else {
        next[slotIdx] = cardId;
      }
      return next;
    });
    setSelectedSlot(slotIdx);
  };

  const handleAutoPickBest = () => {
    const picked = new Set<string>();
    const nextLineup: string[] = [];
    for (const slot of slots) {
      const exact = ownedCards.find(
        (c) =>
          !picked.has(c.id) &&
          getPositionFit(c, slot.displayLabel, slot.group).status === 'natural'
      );
      if (exact) {
        picked.add(exact.id);
        nextLineup.push(exact.id);
        continue;
      }
      const groupMatch = ownedCards.find(
        (c) => !picked.has(c.id) && c.positionGroup === slot.group
      );
      if (groupMatch) {
        picked.add(groupMatch.id);
        nextLineup.push(groupMatch.id);
        continue;
      }
      const fallback = ownedCards.find((c) => !picked.has(c.id)) ?? ownedCards[0];
      picked.add(fallback.id);
      nextLineup.push(fallback.id);
    }
    setDraftLineup(nextLineup);
    commitSave({ lineupCardIds: nextLineup });
  };

  // Pointer-driven drag-and-drop so both desktop mouse and mobile touchscreens work smoothly
  useEffect(() => {
    const findSlotAtPoint = (clientX: number, clientY: number): number | null => {
      const el = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
      const slotEl = el?.closest('[data-pitch-slot]') as HTMLElement | null;
      if (slotEl) {
        const idx = Number(slotEl.dataset.pitchSlot);
        if (!Number.isNaN(idx)) return idx;
      }
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const st = dragStateRef.current;
      if (!st) return;
      const dist = Math.hypot(e.clientX - st.startX, e.clientY - st.startY);
      if (!st.dragging && dist > 7) {
        st.dragging = true;
        setDraggingFrom(st.slotIndex);
      }
      if (st.dragging) {
        setDragPointer({ x: e.clientX, y: e.clientY });
        setHoverSlot(findSlotAtPoint(e.clientX, e.clientY));
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const st = dragStateRef.current;
      if (!st) return;
      dragStateRef.current = null;
      const dropTarget = st.dragging ? findSlotAtPoint(e.clientX, e.clientY) : null;
      if (st.dragging) {
        if (dropTarget !== null && dropTarget !== st.slotIndex) {
          swapTwoSlots(st.slotIndex, dropTarget);
        }
      } else {
        setSelectedSlot(st.slotIndex);
        setModal({ type: 'details', slotIndex: st.slotIndex });
      }
      setDraggingFrom(null);
      setHoverSlot(null);
      setDragPointer(null);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  });

  const filteredReserves = useMemo(() => {
    const q = reserveSearch.trim().toLowerCase();
    return ownedCards.filter((card) => {
      if (reserveFilter !== 'ALL' && card.positionGroup !== reserveFilter) return false;
      if (
        q &&
        !card.name.toLowerCase().includes(q) &&
        !(card.displayPosition ?? card.role).toLowerCase().includes(q) &&
        !card.clubName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [ownedCards, reserveFilter, reserveSearch]);

  const activeDetailsCard =
    modal?.type === 'details' ? CARD_MAP[draftLineup[modal.slotIndex]] : null;
  const activeDetailsSlot =
    modal?.type === 'details' ? slots[modal.slotIndex] : null;
  const draggedCard = draggingFrom !== null ? CARD_MAP[draftLineup[draggingFrom]] : null;

  const isCompactSide = isMobileLandscape;
  const kitOptions = getAllKitOptions(draftTeamId);

  return (
    <div
      className={`relative flex w-full overflow-hidden rounded-2xl sm:rounded-3xl border border-blue-500/25 bg-[#02050D] text-slate-100 shadow-[0_28px_80px_rgba(0,0,0,0.8)] ${
        isMobileLandscape
          ? 'h-[calc(100dvh-82px)] min-h-[300px] flex-row'
          : isMobilePortrait
            ? 'flex-col min-h-[78dvh]'
            : 'h-[78dvh] min-h-[610px] max-h-[760px] flex-row'
      }`}
    >
      {/* Diagonal Royal Blue Studio Backdrop Sweeps (matching Dream Team screenshot) */}
      <div
        className="pointer-events-none absolute -left-24 top-10 h-60 w-[44%] -rotate-12 bg-gradient-to-r from-[#041454]/90 via-[#082494]/65 to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-24 bottom-4 h-72 w-[45%] -rotate-12 bg-gradient-to-l from-[#041454]/95 via-[#07268A]/70 to-transparent"
        aria-hidden="true"
      />

      {/* LEFT SIDEBAR: Coins, Manager, Club Logo, Home Kit, Away Kit, Back */}
      <aside
        className={`relative z-20 flex shrink-0 justify-between bg-[#02050D]/75 border-blue-900/35 ${
          isMobilePortrait
            ? 'flex-row items-center gap-2 border-b px-3 py-2 overflow-x-auto no-scrollbar'
            : isCompactSide
              ? 'w-[96px] flex-col items-center border-r px-2 py-2'
              : 'w-[126px] lg:w-[144px] flex-col items-center border-r px-3 py-3.5'
        }`}
      >
        {/* Top Coins & GP Balances */}
        <div
          className={`flex ${
            isMobilePortrait
              ? 'flex-row items-center gap-2.5 shrink-0'
              : 'w-full flex-col items-center gap-0.5'
          }`}
        >
          <div className="flex items-center gap-1.5 font-mono-tabular font-extrabold text-white">
            <span className="flex h-4 w-4 sm:h-5 sm:w-5 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow">
              <Coins className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
            </span>
            <span className={isCompactSide ? 'text-xs' : 'text-sm sm:text-base'}>
              {profile.coins.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center gap-1 font-mono-tabular font-bold text-sky-200">
            <span className="flex h-3.5 w-3.5 sm:h-4 sm:w-4 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-blue-700 text-[9px] font-black text-white">
              G
            </span>
            <span className={isCompactSide ? 'text-[10px]' : 'text-[11px] sm:text-xs'}>
              {profile.gp.toLocaleString()}
            </span>
          </div>
        </div>

        {/* 4 White Tactile Selector Tiles: Manager, Club Crest, Home Kit, Away Kit */}
        <div
          className={`flex items-center ${
            isMobilePortrait
              ? 'flex-row gap-2'
              : isCompactSide
                ? 'flex-col gap-1.5 my-auto'
                : 'flex-col gap-2.5 my-auto'
          }`}
        >
          {/* Manager Tile */}
          <button
            type="button"
            onClick={() => setModal({ type: 'manager' })}
            title={`Manager: ${activeManager.name}`}
            className={`group relative flex flex-col items-center justify-center overflow-hidden rounded-xl bg-white text-slate-900 shadow-lg ring-2 ring-transparent transition-all hover:scale-105 hover:ring-cyan-400 ${
              isMobilePortrait
                ? 'h-11 w-11'
                : isCompactSide
                  ? 'h-11 w-12'
                  : 'h-16 w-16 lg:h-[70px] lg:w-[70px]'
            }`}
          >
            <ManagerPortraitSvg
              manager={activeManager}
              size={isMobilePortrait || isCompactSide ? 44 : 64}
            />
            <span className="sr-only">Change Manager</span>
          </button>

          {/* Club Logo Tile */}
          <button
            type="button"
            onClick={() => setModal({ type: 'kits', tab: 'club' })}
            title={`Club: ${activeTeam.name}`}
            className={`group flex items-center justify-center rounded-xl bg-white shadow-lg ring-2 ring-transparent transition-all hover:scale-105 hover:ring-cyan-400 ${
              isMobilePortrait
                ? 'h-11 w-11'
                : isCompactSide
                  ? 'h-11 w-12'
                  : 'h-16 w-16 lg:h-[70px] lg:w-[70px]'
            }`}
          >
            <ClubCrest
              teamId={draftTeamId}
              size={isMobilePortrait || isCompactSide ? 32 : 48}
            />
            <span className="sr-only">Change Club Logo</span>
          </button>

          {/* Home Kit Tile */}
          <button
            type="button"
            onClick={() => setModal({ type: 'kits', tab: 'homeKit' })}
            title={`Home Kit: ${homeKit.name}`}
            className={`group relative flex items-center justify-center rounded-xl bg-white shadow-lg ring-2 ring-transparent transition-all hover:scale-105 hover:ring-cyan-400 ${
              isMobilePortrait
                ? 'h-11 w-11'
                : isCompactSide
                  ? 'h-11 w-12'
                  : 'h-16 w-16 lg:h-[70px] lg:w-[70px]'
            }`}
          >
            <KitShirtIcon
              primaryColor={homeKit.primaryColor}
              secondaryColor={homeKit.secondaryColor}
              kitPattern={homeKit.kitPattern}
              size={isMobilePortrait || isCompactSide ? 34 : 48}
            />
            <span className="sr-only">Change Home Kit</span>
          </button>

          {/* Away Kit Tile */}
          <button
            type="button"
            onClick={() => setModal({ type: 'kits', tab: 'awayKit' })}
            title={`Away Kit: ${awayKit.name}`}
            className={`group relative flex items-center justify-center rounded-xl bg-white shadow-lg ring-2 ring-transparent transition-all hover:scale-105 hover:ring-cyan-400 ${
              isMobilePortrait
                ? 'h-11 w-11'
                : isCompactSide
                  ? 'h-11 w-12'
                  : 'h-16 w-16 lg:h-[70px] lg:w-[70px]'
            }`}
          >
            <KitShirtIcon
              primaryColor={awayKit.primaryColor}
              secondaryColor={awayKit.secondaryColor}
              kitPattern={awayKit.kitPattern}
              size={isMobilePortrait || isCompactSide ? 34 : 48}
            />
            <span className="sr-only">Change Away Kit</span>
          </button>
        </div>

        {/* Back Button (Cyan -> Royal Blue gradient matching Dream Team screenshot) */}
        <button
          type="button"
          onClick={handleBackClick}
          className={`flex items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-[#22D3EE] via-[#0EA5E9] to-[#2563EB] font-extrabold text-white shadow-[0_6px_20px_rgba(14,165,233,0.45)] transition-transform hover:scale-[1.03] active:scale-95 whitespace-nowrap shrink-0 ${
            isMobilePortrait
              ? 'px-3 py-2 text-xs'
              : isCompactSide
                ? 'w-full py-1.5 text-xs'
                : 'w-full py-2.5 text-sm'
          }`}
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span>Back</span>
        </button>
      </aside>

      {/* CENTER: REALISTIC GREEN FOOTBALL PITCH WITH 11 INTERACTIVE PLAYER CARDS */}
      <main
        ref={pitchRef}
        className={`relative z-10 flex-1 overflow-hidden border-x border-white/15 bg-[#06240B] select-none ${
          isMobilePortrait ? 'min-h-[430px]' : 'h-full'
        }`}
      >
        {/* Alternating Mowed Green Grass Stripes */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, #06250A 0%, #06250A 10%, #093210 10%, #093210 20%)',
          }}
          aria-hidden="true"
        />
        {/* Subtle Floodlight Vignette */}
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(34,197,94,0.12)_0%,rgba(2,10,4,0.45)_100%)]"
          aria-hidden="true"
        />

        {/* Crisp White Pitch Regulation Chalk Markings */}
        <div
          className="pointer-events-none absolute inset-x-3 inset-y-2 border border-white/35"
          aria-hidden="true"
        />
        {/* Top Center Circle Arc */}
        <div
          className="pointer-events-none absolute left-1/2 top-2 h-16 w-32 -translate-x-1/2 rounded-b-full border border-t-0 border-white/30"
          aria-hidden="true"
        />
        {/* Penalty Arc + 18-Yard Box + 6-Yard Goal Box at Bottom */}
        <div
          className="pointer-events-none absolute bottom-[18%] left-1/2 h-8 w-24 -translate-x-1/2 rounded-t-full border border-b-0 border-white/30"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute bottom-2 left-1/2 h-[18%] w-[56%] -translate-x-1/2 border border-b-0 border-white/35"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute bottom-2 left-1/2 h-[7.5%] w-[26%] -translate-x-1/2 border border-b-0 border-white/35"
          aria-hidden="true"
        />

        {/* TOP BAR OVER PITCH: GP Balance (Left) + Save / Auto-Pick Actions (Right) */}
        <div className="relative z-20 flex items-center justify-between px-3 pt-2 sm:px-4 sm:pt-2.5">
          <div className="flex items-center gap-1.5 font-mono-tabular font-extrabold text-white drop-shadow">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-blue-700 text-[11px] font-black text-white ring-1 ring-white/40">
              G
            </span>
            <span className={isCompactSide ? 'text-xs' : 'text-sm sm:text-base'}>
              {profile.gp.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleAutoPickBest}
              className="flex items-center gap-1 rounded-lg border border-white/20 bg-[#07140C]/85 px-2.5 py-1 text-[11px] font-bold text-amber-300 hover:border-amber-300/70 transition-colors"
            >
              <Sparkles className="h-3 w-3" />
              <span className="hidden sm:inline">Best XI</span>
            </button>

            <button
              type="button"
              onClick={() => commitSave()}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-all ${
                savedNotice
                  ? 'bg-emerald-500 text-slate-950'
                  : hasUnsavedChanges
                    ? 'bg-cyan-400 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.6)] hover:bg-cyan-300'
                    : 'border border-white/20 bg-[#07140C]/85 text-slate-200 hover:border-white/40'
              }`}
            >
              {savedNotice ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Saved</span>
                </>
              ) : (
                <>
                  <Save className="h-3 w-3" />
                  <span>Save Squad</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 11 INTERACTIVE DRAGGABLE PLAYER CARDS ON THE PITCH */}
        {slots.map((slot, idx) => {
          const card = CARD_MAP[draftLineup[idx]] ?? ownedCards[idx % ownedCards.length];
          if (!card) return null;

          const leftPct = 50 + slot.fx * 43;
          const topPct = 92 - slot.fz * 87;
          const isSelected = selectedSlot === idx;
          const isCaptain = draftCaptainIdx === idx;
          const isHoveredTarget = hoverSlot === idx && draggingFrom !== null && draggingFrom !== idx;
          const isBeingDragged = draggingFrom === idx;
          const frame = RARITY_CARD_FRAME[card.rarity] ?? RARITY_CARD_FRAME.common;
          const fit = getPositionFit(card, slot.displayLabel, slot.group);
          const effectiveOvr = Math.max(60, card.ovr + (fit.status === 'out' ? -4 : 0));

          return (
            <div
              key={`pitch-slot-${idx}`}
              data-pitch-slot={idx}
              style={{ left: `${leftPct}%`, top: `${topPct}%` }}
              onPointerDown={(e) => {
                if (e.button !== 0 && e.pointerType === 'mouse') return;
                dragStateRef.current = {
                  slotIndex: idx,
                  startX: e.clientX,
                  startY: e.clientY,
                  dragging: false,
                };
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedSlot(idx);
                  setModal({ type: 'details', slotIndex: idx });
                }
              }}
              aria-label={`${slot.displayLabel} ${card.name}, ${effectiveOvr} overall`}
              className={`group touch-none-control absolute -translate-x-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing transition-transform duration-150 ${
                isSelected ? 'z-30 scale-[1.06]' : 'z-20 hover:z-30 hover:scale-[1.05]'
              } ${isBeingDragged ? 'opacity-35 scale-95' : 'opacity-100'} ${
                isHoveredTarget ? 'z-30 scale-110' : ''
              }`}
            >
              {/* Premium eFootball Dream Team Card Tile */}
              <div
                className={`relative overflow-hidden rounded-lg bg-gradient-to-b from-[#232934] via-[#131822] to-[#0A0E14] shadow-[0_8px_18px_rgba(0,0,0,0.75)] ${
                  isCompactSide
                    ? 'h-[62px] w-[54px]'
                    : isMobilePortrait
                      ? 'h-[66px] w-[56px]'
                      : 'h-[78px] w-[66px] sm:h-[88px] sm:w-[74px] lg:h-[96px] lg:w-[82px]'
                } ${
                  isHoveredTarget
                    ? 'border-[2.5px] border-cyan-300 shadow-[0_0_22px_rgba(34,211,238,0.95)]'
                    : isSelected
                      ? 'border-[2.5px] sm:border-[3px] border-[#EF4444] shadow-[0_0_22px_rgba(239,68,68,0.9)]'
                      : `border ${frame.edge}`
                }`}
              >
                {/* Diagonal Foil Accent Stripe */}
                <div
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${frame.foil}`}
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute -right-2 top-0 h-5 w-10 rotate-45 bg-gradient-to-r from-amber-400/50 via-red-500/45 to-emerald-400/40 opacity-80"
                  aria-hidden="true"
                />

                {/* Player Face Portrait (Right / Center Background) */}
                <div className="pointer-events-none absolute right-0 top-1 bottom-3 w-[74%] overflow-hidden">
                  <PlayerFaceThumbnail
                    card={card}
                    kitPrimary={homeKit.primaryColor}
                    kitSecondary={homeKit.secondaryColor}
                  />
                </div>

                {/* Top-Left: Slot Position + Overall Rating */}
                <div className="pointer-events-none relative z-10 flex flex-col items-start pl-1 pt-0.5 leading-none">
                  <span
                    className={`font-display font-extrabold tracking-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${
                      fit.status === 'out' ? 'text-amber-300' : 'text-white'
                    } ${isCompactSide ? 'text-[10px]' : 'text-[11px] sm:text-xs'}`}
                  >
                    {slot.displayLabel}
                  </span>
                  <span
                    className={`font-display font-extrabold drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] ${frame.ovr} ${
                      isCompactSide
                        ? 'text-base leading-[0.95]'
                        : 'text-lg sm:text-xl lg:text-2xl leading-[0.92]'
                    }`}
                  >
                    {effectiveOvr}
                  </span>
                </div>

                {/* Bottom-Left: Club Crest + Captain Badge */}
                <div className="pointer-events-none absolute bottom-3.5 left-1 z-10 flex items-center gap-0.5">
                  <ClubCrest
                    teamId={card.clubId}
                    size={isCompactSide ? 13 : 16}
                    className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
                  />
                  {isCaptain && (
                    <span className="flex h-3.5 w-3.5 items-center justify-center rounded-[2px] bg-white font-display text-[10px] font-black text-slate-950 shadow">
                      C
                    </span>
                  )}
                </div>

                {/* Bottom Player Name Bar */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black via-black/90 to-black/50 px-1 py-[1px] text-center">
                  <p
                    className={`font-semibold tracking-tight text-white truncate leading-tight ${
                      isCompactSide ? 'text-[8px]' : 'text-[9px] sm:text-[10px]'
                    }`}
                  >
                    {getShortCardName(card.name)}
                  </p>
                </div>
              </div>
            </div>
          );
        })}

        {/* Bottom-Right Circular Reserves / My Club Squad Pool Trigger (matches Dream Team circle icon) */}
        <button
          type="button"
          onClick={() => setModal({ type: 'replace', slotIndex: selectedSlot })}
          title="Open My Club Reserves & Replace Players"
          className={`absolute bottom-3 right-3 z-20 flex items-center justify-center rounded-full border-2 border-white/85 bg-[#05140A]/85 text-white shadow-xl transition-transform hover:scale-110 hover:border-cyan-300 ${
            isCompactSide ? 'h-9 w-9' : 'h-11 w-11 sm:h-12 sm:w-12'
          }`}
        >
          <Users className={isCompactSide ? 'h-4 w-4' : 'h-5 w-5'} />
        </button>
      </main>

      {/* RIGHT SIDEBAR: Collective Strength, Team Playstyle, Formation */}
      <aside
        className={`relative z-20 flex shrink-0 justify-between bg-[#02050D]/75 border-blue-900/35 ${
          isMobilePortrait
            ? 'flex-row items-center gap-3 border-t px-4 py-3'
            : isCompactSide
              ? 'w-[144px] flex-col items-center border-l px-2.5 py-3 text-center'
              : 'w-[190px] lg:w-[224px] flex-col items-center border-l px-4 py-5 text-center'
        }`}
      >
        {/* Collective Strength */}
        <div className={isMobilePortrait ? 'text-left' : 'w-full'}>
          <p
            className={`font-semibold text-slate-300 leading-tight ${
              isCompactSide ? 'text-xs' : 'text-sm sm:text-base'
            }`}
          >
            Collective
            {!isMobilePortrait && <br />} Strength
          </p>
          <p
            className={`mt-0.5 font-display font-extrabold tracking-wide text-[#FACC15] drop-shadow-[0_2px_10px_rgba(250,204,21,0.3)] tabular-nums ${
              isCompactSide
                ? 'text-3xl'
                : isMobilePortrait
                  ? 'text-3xl'
                  : 'text-4xl lg:text-5xl'
            }`}
          >
            {collectiveStrength}
          </p>
          {!isCompactSide && !isMobilePortrait && (
            <p className="mt-1 font-mono-tabular text-[11px] text-slate-400">
              ATT {ratings.attack} · MID {ratings.midfield} · DEF {ratings.defense}
            </p>
          )}
        </div>

        {/* Team Playstyle */}
        <button
          type="button"
          onClick={() => setModal({ type: 'manager' })}
          className={`group rounded-xl p-1.5 transition-colors hover:bg-blue-950/50 ${
            isMobilePortrait ? 'text-center' : 'w-full'
          }`}
        >
          <p
            className={`font-semibold text-slate-300 ${
              isCompactSide ? 'text-[11px]' : 'text-xs sm:text-sm'
            }`}
          >
            Team Playstyle
          </p>
          <p
            className={`mt-0.5 font-display font-extrabold tracking-wide text-white group-hover:text-cyan-300 transition-colors leading-tight ${
              isCompactSide ? 'text-base' : 'text-lg sm:text-2xl'
            }`}
          >
            {activePlaystyle.label}
          </p>
        </button>

        {/* Formation Block + Royal Blue Selector Tab */}
        <div className={isMobilePortrait ? 'shrink-0' : 'w-full'}>
          <button
            type="button"
            onClick={() => setModal({ type: 'formation' })}
            className={`w-full rounded-2xl bg-gradient-to-r from-[#0A258D] to-[#1139C9] px-3 py-2.5 text-center shadow-[0_8px_24px_rgba(17,57,201,0.45)] ring-1 ring-blue-400/35 transition-all hover:brightness-110 active:scale-95 ${
              isCompactSide ? 'py-2' : 'py-3'
            }`}
          >
            <span
              className={`block font-semibold text-blue-100/90 ${
                isCompactSide ? 'text-[10px]' : 'text-xs'
              }`}
            >
              Formation
            </span>
            <span
              className={`mt-0.5 block font-mono-tabular font-extrabold tracking-wide text-white ${
                isCompactSide ? 'text-base' : 'text-xl sm:text-2xl'
              }`}
            >
              {draftFormation}
            </span>
          </button>

          {!isMobilePortrait && (
            <p className="mt-2 text-[10px] font-medium text-slate-400">
              Drag cards to swap · {ownedCards.length} Signed Players
            </p>
          )}
        </div>
      </aside>

      {/* FLOATING DRAG GHOST */}
      {draggingFrom !== null && dragPointer && draggedCard && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 opacity-90 scale-110"
          style={{ left: dragPointer.x, top: dragPointer.y }}
        >
          <div className="rounded-lg border-2 border-cyan-300 bg-[#0D1420] px-2.5 py-1.5 text-center shadow-2xl">
            <p className="font-display text-lg font-extrabold text-amber-300 leading-none">
              {draggedCard.ovr}
            </p>
            <p className="text-[10px] font-bold text-white">{getShortCardName(draggedCard.name)}</p>
          </div>
        </div>
      )}

      {/* MODAL 1: PLAYER DETAILS */}
      {modal?.type === 'details' && activeDetailsCard && activeDetailsSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5">
          <div className="w-full max-w-2xl rounded-2xl border border-blue-400/30 bg-[#070D19] p-4 sm:p-6 shadow-2xl max-h-[92dvh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <p className="text-[11px] font-bold tracking-wider text-cyan-300 uppercase">
                  Player Details · Slot {activeDetailsSlot.displayLabel}
                </p>
                <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                  {activeDetailsCard.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-lg bg-slate-800 p-2 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-12 items-center">
              <div className="sm:col-span-5 flex justify-center">
                <PlayerCardView
                  card={activeDetailsCard}
                  size="sm"
                  selected
                  badgeText={
                    draftCaptainIdx === modal.slotIndex ? 'TEAM CAPTAIN' : activeDetailsSlot.displayLabel
                  }
                />
              </div>

              <div className="sm:col-span-7 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0D1628] px-3.5 py-2.5 text-xs">
                  <div>
                    <span className="text-slate-400">Natural Position:</span>{' '}
                    <strong className="text-white">
                      {activeDetailsCard.displayPosition ?? activeDetailsCard.role}
                    </strong>
                  </div>
                  {(() => {
                    const fit = getPositionFit(
                      activeDetailsCard,
                      activeDetailsSlot.displayLabel,
                      activeDetailsSlot.group
                    );
                    return (
                      <span
                        className={`font-bold ${
                          fit.status === 'natural'
                            ? 'text-emerald-400'
                            : fit.status === 'compatible'
                              ? 'text-cyan-300'
                              : 'text-amber-400'
                        }`}
                      >
                        {fit.label}
                      </span>
                    );
                  })()}
                </div>

                <div className="rounded-xl border border-white/10 bg-[#0D1628] px-3.5 py-2.5">
                  <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                    Special Skill
                  </p>
                  <p className="mt-0.5 font-display text-lg font-extrabold text-amber-300">
                    {getCardSkillDisplay(activeDetailsCard)}
                  </p>
                </div>

                <div className="grid grid-cols-5 gap-1.5 text-center font-mono-tabular">
                  {[
                    { k: 'PAC', v: activeDetailsCard.pace },
                    { k: 'SHO', v: activeDetailsCard.shooting },
                    { k: 'PAS', v: activeDetailsCard.passing },
                    { k: 'DRI', v: activeDetailsCard.dribbling },
                    { k: 'DEF', v: activeDetailsCard.defending },
                  ].map((s) => (
                    <div
                      key={s.k}
                      className="rounded-lg border border-white/10 bg-[#0D1628] py-2"
                    >
                      <span className="block text-[10px] text-slate-400">{s.k}</span>
                      <span className="text-base font-extrabold text-white">{s.v}</span>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setModal({ type: 'replace', slotIndex: modal.slotIndex })
                    }
                    className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 px-4 py-2 text-xs font-extrabold text-white hover:brightness-110"
                  >
                    <ArrowLeftRight className="h-4 w-4" />
                    <span>Replace from My Club</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDraftCaptainIdx(modal.slotIndex)}
                    className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-extrabold transition-colors ${
                      draftCaptainIdx === modal.slotIndex
                        ? 'border-amber-400 bg-amber-400/20 text-amber-300'
                        : 'border-white/15 bg-[#101C33] text-slate-200 hover:border-amber-300'
                    }`}
                  >
                    <Crown className="h-4 w-4" />
                    <span>
                      {draftCaptainIdx === modal.slotIndex ? 'Team Captain' : 'Set as Captain'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: REPLACE FROM MY CLUB (ALL ACTUAL SIGNED PLAYERS FROM PACK SPINS) */}
      {modal?.type === 'replace' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 sm:p-5">
          <div className="flex max-h-[88dvh] w-full max-w-5xl flex-col rounded-2xl border border-blue-400/30 bg-[#070D19] p-4 sm:p-5 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <p className="text-[11px] font-bold tracking-wider text-cyan-300 uppercase">
                  My Club Squad Pool · {ownedCards.length} Signed Players
                </p>
                <h3 className="font-display text-2xl font-extrabold text-white">
                  {modal.slotIndex !== null
                    ? `Select Player for ${slots[modal.slotIndex]?.displayLabel ?? 'Slot'}`
                    : 'My Club Reserves'}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-lg bg-slate-800 p-2 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-lg bg-[#0D1628] p-1">
                {(['ALL', 'GK', 'DEF', 'MID', 'FWD'] as const).map((grp) => (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => setReserveFilter(grp)}
                    className={`rounded-md px-3 py-1 text-xs font-bold transition-colors ${
                      reserveFilter === grp
                        ? 'bg-cyan-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {grp}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={reserveSearch}
                  onChange={(e) => setReserveSearch(e.target.value)}
                  placeholder="Search signed player..."
                  className="w-full rounded-lg border border-white/15 bg-[#0D1628] py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 pr-1">
              {filteredReserves.map((card: PlayerCard) => {
                const targetSlot = modal.slotIndex ?? selectedSlot;
                const inLineupIdx = draftLineup.indexOf(card.id);
                const isThisSlot = inLineupIdx === targetSlot;
                const badge = isThisSlot
                  ? 'SELECTED SLOT'
                  : inLineupIdx >= 0
                    ? `IN XI (${slots[inLineupIdx]?.displayLabel})`
                    : undefined;

                return (
                  <PlayerCardView
                    key={card.id}
                    card={card}
                    size="sm"
                    selected={isThisSlot}
                    badgeText={badge}
                    onClick={() => {
                      assignCardToSlot(targetSlot, card.id);
                      setModal(null);
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: FORMATION SELECTOR */}
      {modal?.type === 'formation' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 sm:p-5">
          <div className="w-full max-w-3xl rounded-2xl border border-blue-400/30 bg-[#070D19] p-4 sm:p-6 shadow-2xl max-h-[88dvh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <p className="text-[11px] font-bold tracking-wider text-sky-400 uppercase">
                  Tactical Shape
                </p>
                <h3 className="font-display text-2xl font-extrabold text-white">
                  Select Formation
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-lg bg-slate-800 p-2 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(Object.keys(FORMATIONS) as FormationId[]).map((fid) => {
                const form = FORMATIONS[fid];
                const active = draftFormation === fid;
                return (
                  <button
                    key={fid}
                    type="button"
                    onClick={() => {
                      setDraftFormation(fid);
                      setModal(null);
                    }}
                    className={`flex flex-col rounded-xl border p-3.5 text-left transition-all ${
                      active
                        ? 'border-cyan-400 bg-[#0C2144] ring-2 ring-cyan-400/50'
                        : 'border-white/10 bg-[#0B1322] hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-tabular text-xl font-extrabold text-white">
                        {fid}
                      </span>
                      {active && (
                        <span className="text-[10px] font-extrabold text-cyan-300 uppercase">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-300 leading-snug">
                      {form.description}
                    </p>

                    {/* Mini Pitch Formation Preview */}
                    <div className="relative mt-3 h-28 w-full rounded-lg border border-white/20 bg-[#072B0D]">
                      {form.slots.map((s, sIdx) => (
                        <span
                          key={sIdx}
                          style={{
                            left: `${50 + s.fx * 42}%`,
                            top: `${91 - s.fz * 84}%`,
                          }}
                          className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300 ring-1 ring-black"
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: MANAGER & TEAM PLAYSTYLE SELECTOR */}
      {modal?.type === 'manager' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 sm:p-5">
          <div className="w-full max-w-4xl rounded-2xl border border-blue-400/30 bg-[#070D19] p-4 sm:p-6 shadow-2xl max-h-[88dvh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <p className="text-[11px] font-bold tracking-wider text-sky-400 uppercase">
                  Technical Staff &amp; Tactics
                </p>
                <h3 className="font-display text-2xl font-extrabold text-white">
                  Manager &amp; Team Playstyle
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-lg bg-slate-800 p-2 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Playstyle Selector */}
            <div>
              <p className="text-xs font-bold tracking-wider text-slate-300 uppercase">
                1. Active Team Playstyle
              </p>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                {PLAYSTYLES.map((ps) => {
                  const selected = draftPlaystyle === ps.id;
                  const matchesMgr = activeManager.preferredPlaystyle === ps.id;
                  return (
                    <button
                      key={ps.id}
                      type="button"
                      onClick={() => setDraftPlaystyle(ps.id)}
                      className={`rounded-xl border p-2.5 text-left transition-colors ${
                        selected
                          ? 'border-cyan-400 bg-[#0D2347]'
                          : 'border-white/10 bg-[#0C1424] hover:border-white/25'
                      }`}
                    >
                      <p className="font-display text-base font-extrabold text-white leading-tight">
                        {ps.label}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-400 leading-snug">
                        {ps.subtitle}
                      </p>
                      {matchesMgr && (
                        <p className="mt-1 text-[10px] font-bold text-emerald-400">
                          +Manager Synergy
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Manager Selector */}
            <div>
              <p className="text-xs font-bold tracking-wider text-slate-300 uppercase">
                2. Choose Club Manager
              </p>
              <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {MANAGERS.map((mgr) => {
                  const selected = draftManagerId === mgr.id;
                  const psLabel = PLAYSTYLE_MAP[mgr.preferredPlaystyle]?.label ?? 'Balanced';
                  return (
                    <button
                      key={mgr.id}
                      type="button"
                      onClick={() => {
                        setDraftManagerId(mgr.id);
                        setDraftPlaystyle(mgr.preferredPlaystyle);
                      }}
                      className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                        selected
                          ? 'border-cyan-400 bg-[#0D2347]'
                          : 'border-white/10 bg-[#0C1424] hover:border-white/25'
                      }`}
                    >
                      <ManagerPortraitSvg manager={mgr} size={52} className="shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-display text-lg font-extrabold text-white truncate">
                            {mgr.name}
                          </p>
                          <span className="font-mono-tabular text-xs font-extrabold text-amber-300">
                            {mgr.proficiency}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">
                          {mgr.nationality} · {mgr.clubTitle}
                        </p>
                        <p className="mt-0.5 text-[11px] font-bold text-cyan-300">
                          Prefers: {psLabel}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="flex items-center gap-1.5 rounded-xl bg-cyan-400 px-5 py-2 text-xs font-extrabold text-slate-950 hover:bg-cyan-300"
              >
                <UserCheck className="h-4 w-4" />
                <span>Apply Manager &amp; Tactics</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: CLUB LOGO & HOME / AWAY KITS */}
      {modal?.type === 'kits' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 sm:p-5">
          <div className="w-full max-w-3xl rounded-2xl border border-blue-400/30 bg-[#070D19] p-4 sm:p-6 shadow-2xl max-h-[88dvh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <p className="text-[11px] font-bold tracking-wider text-sky-400 uppercase">
                  Club Identity &amp; Match Strip
                </p>
                <h3 className="font-display text-2xl font-extrabold text-white">
                  Club Crest &amp; Uniforms
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-lg bg-slate-800 p-2 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Section Tabs */}
            <div className="flex items-center gap-1 rounded-xl bg-[#0D1628] p-1">
              {(
                [
                  { id: 'club', label: 'Club Crest' },
                  { id: 'homeKit', label: 'Home Kit' },
                  { id: 'awayKit', label: 'Away Kit' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setModal({ type: 'kits', tab: tab.id })}
                  className={`flex-1 rounded-lg py-2 text-xs font-extrabold transition-colors ${
                    modal.tab === tab.id
                      ? 'bg-cyan-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {modal.tab === 'club' && (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {TEAMS.map((t) => {
                  const active = draftTeamId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDraftTeamId(t.id)}
                      className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                        active
                          ? 'border-cyan-400 bg-[#0D2347]'
                          : 'border-white/10 bg-[#0C1424] hover:border-white/25'
                      }`}
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white shrink-0">
                        <ClubCrest teamId={t.id} size={38} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-display text-xl font-extrabold text-white truncate">
                          {t.name}
                        </p>
                        <p className="text-xs text-slate-400">
                          {t.league} · {t.stadiumName}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {(modal.tab === 'homeKit' || modal.tab === 'awayKit') && (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                {(modal.tab === 'homeKit' ? kitOptions.home : kitOptions.away).map((kit) => {
                  const selectedId =
                    modal.tab === 'homeKit' ? draftHomeKitId : draftAwayKitId;
                  const active = selectedId === kit.id;
                  return (
                    <button
                      key={kit.id}
                      type="button"
                      onClick={() => {
                        if (modal.tab === 'homeKit') setDraftHomeKitId(kit.id);
                        else setDraftAwayKitId(kit.id);
                      }}
                      className={`flex flex-col items-center gap-2 rounded-xl border p-3 transition-all ${
                        active
                          ? 'border-cyan-400 bg-[#0D2347] ring-2 ring-cyan-400/50'
                          : 'border-white/10 bg-[#0C1424] hover:border-white/25'
                      }`}
                    >
                      <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-white">
                        <KitShirtIcon
                          primaryColor={kit.primaryColor}
                          secondaryColor={kit.secondaryColor}
                          kitPattern={kit.kitPattern}
                          size={50}
                        />
                      </div>
                      <div className="flex items-center gap-1 text-xs font-bold text-white">
                        <Shirt className="h-3 w-3 text-cyan-300" />
                        <span className="truncate">{kit.name}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-xl bg-cyan-400 px-5 py-2 text-xs font-extrabold text-slate-950 hover:bg-cyan-300"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
