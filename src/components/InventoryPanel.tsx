import React, { useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Flame,
  Gem,
  Gift,
  GraduationCap,
  History,
  Package,
  Ticket,
  Zap,
} from 'lucide-react';
import { useInventoryItem } from '../services/authClient';
import { InventoryState, RewardHistoryEntry } from '../types/game';

interface InventoryPanelProps {
  inventory: InventoryState;
  rewardHistory: RewardHistoryEntry[];
  onInventoryUpdated: (nextInventory: InventoryState, xpBonus?: number) => void;
  onGoToDaily: () => void;
}

export const InventoryPanel: React.FC<InventoryPanelProps> = ({
  inventory,
  rewardHistory,
  onInventoryUpdated,
  onGoToDaily,
}) => {
  const [busyCategory, setBusyCategory] = useState<'TRAINING_CARD' | 'BOOSTER' | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const boosterActive =
    typeof inventory.activeBoosterUntil === 'number' &&
    inventory.activeBoosterUntil > Date.now();

  const handleUseItem = async (category: 'TRAINING_CARD' | 'BOOSTER') => {
    setBusyCategory(category);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await useInventoryItem(category);
      setStatusMessage(res.message);
      onInventoryUpdated(res.inventory, category === 'TRAINING_CARD' ? 150 : 0);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to use item right now.');
    } finally {
      setBusyCategory(null);
    }
  };

  const categories = [
    {
      id: 'coins',
      name: 'Coins',
      quantity: inventory.coins,
      description: 'Primary currency for Player Packs, Spin Draws & Daily rewards (5 Coins per Coin circle).',
      accent: 'border-amber-400/40 bg-amber-500/10 text-amber-300',
      Icon: Coins,
      usable: false as const,
    },
    {
      id: 'diamonds',
      name: 'Diamonds',
      quantity: inventory.diamonds,
      description: 'Premium gems for Legends Special Pack & Exclusive Store exchanges.',
      accent: 'border-cyan-400/40 bg-cyan-500/10 text-cyan-300',
      Icon: Gem,
      usable: false as const,
    },
    {
      id: 'gp',
      name: 'GP (Game Points)',
      quantity: inventory.gp,
      description: 'Club operations balance for Manager signings, squad upgrades & contracts.',
      accent: 'border-sky-400/40 bg-sky-500/10 text-sky-300',
      Icon: Gift,
      usable: false as const,
    },
    {
      id: 'tokens',
      name: 'Tokens',
      quantity: inventory.tokens,
      description: 'Special event tokens earned across the 30-Circle Daily Track.',
      accent: 'border-pink-400/40 bg-pink-500/10 text-pink-300',
      Icon: Ticket,
      usable: false as const,
    },
    {
      id: 'training_cards',
      name: 'Training Cards',
      quantity: inventory.trainingCards,
      description: 'Apply to grant an immediate +150 Manager & Squad XP progression boost.',
      accent: 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300',
      Icon: GraduationCap,
      usable: 'TRAINING_CARD' as const,
    },
    {
      id: 'boosters',
      name: 'Boosters',
      quantity: inventory.boosters,
      description: 'Activates a 2-hour +3 Tactical Form Surge across your starting XI.',
      accent: 'border-violet-400/40 bg-violet-500/10 text-violet-300',
      Icon: Flame,
      usable: 'BOOSTER' as const,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wider text-cyan-300 uppercase">
            Persistent Club Storage
          </p>
          <h1 className="mt-1 font-display text-4xl font-extrabold text-white">USER INVENTORY</h1>
          <p className="mt-1 text-sm text-slate-300">
            All Coins, Diamonds, GP, Tokens, Training Cards, and Boosters earned from Daily Rewards
            and Admin grants appear here automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToDaily}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-4 py-2 text-xs font-black text-slate-950 uppercase hover:brightness-110"
        >
          <Package className="h-4 w-4" />
          <span>Open 30-Circle Rewards</span>
        </button>
      </div>

      {boosterActive && (
        <div className="flex items-center gap-2.5 rounded-xl border border-violet-400/50 bg-violet-500/15 px-4 py-3 text-xs font-bold text-violet-200">
          <Zap className="h-4 w-4 text-violet-300 shrink-0" />
          <span>
            Match Booster Active! +3 Tactical Form Surge active until{' '}
            {new Date(inventory.activeBoosterUntil!).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
            .
          </span>
        </div>
      )}

      {statusMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="rounded-xl border border-rose-400/45 bg-rose-500/15 px-4 py-2.5 text-xs font-bold text-rose-200">
          {errorMessage}
        </div>
      )}

      {/* 6 INVENTORY CATEGORY CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => {
          const Icon = cat.Icon;
          return (
            <div
              key={cat.id}
              className="flex flex-col justify-between rounded-2xl border border-white/12 bg-[#091324]/94 p-5 shadow-xl"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl border ${cat.accent}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                      Owned Qty
                    </p>
                    <p className="font-mono-tabular text-2xl font-black text-white">
                      {cat.quantity.toLocaleString()}
                    </p>
                  </div>
                </div>

                <div>
                  <h2 className="font-display text-2xl font-extrabold text-white">{cat.name}</h2>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">{cat.description}</p>
                </div>
              </div>

              {cat.usable && (
                <button
                  type="button"
                  disabled={cat.quantity < 1 || busyCategory !== null}
                  onClick={() => void handleUseItem(cat.usable)}
                  className="mt-4 min-h-[40px] w-full rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-4 py-2 text-xs font-black text-slate-950 uppercase hover:brightness-110 disabled:bg-slate-800 disabled:text-slate-500"
                >
                  {busyCategory === cat.usable
                    ? 'Activating...'
                    : cat.usable === 'TRAINING_CARD'
                      ? 'Apply Training Card (+150 XP)'
                      : 'Activate Match Booster (2h)'}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* REWARD CLAIM HISTORY */}
      <div className="rounded-2xl border border-white/12 bg-[#091324]/94 p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-cyan-300" />
            <h2 className="font-display text-2xl font-bold text-white">Reward Claim History</h2>
          </div>
          <span className="font-mono-tabular text-xs text-slate-400">
            {rewardHistory.length} Recorded Claims
          </span>
        </div>

        {rewardHistory.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            No daily circle rewards claimed yet. Complete today&apos;s Penalty Challenge to claim
            Circle #1!
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-h-64 overflow-y-auto pr-1">
            {rewardHistory.map((h) => (
              <div
                key={h.txId}
                className="flex items-center justify-between rounded-xl border border-white/8 bg-[#0E1B31] px-3.5 py-2.5 text-xs"
              >
                <div>
                  <p className="font-bold text-white">
                    Circle #{h.circle} · {h.title}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {h.dateKey} UTC · {new Date(h.claimedAt).toLocaleTimeString()}
                  </p>
                </div>
                <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 font-mono-tabular text-[11px] font-extrabold text-emerald-300">
                  +{h.amount.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
