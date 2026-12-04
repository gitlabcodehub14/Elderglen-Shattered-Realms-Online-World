import React from 'react';
import { Coins, Gift, Sparkles, Check, FlaskConical } from 'lucide-react';
import type { DailyRewardGrant } from '../engine/dailyReward';

interface DailyRewardModalProps {
  reward: DailyRewardGrant;
  onClose: () => void;
}

export const DailyRewardModal: React.FC<DailyRewardModalProps> = ({ reward, onClose }) => {
  const isGold = reward.rewardKind === 'gold';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 pointer-events-auto animate-fade-in">
      <div className="w-full max-w-md rounded-2xl bg-[#0e1624] border border-amber-500/45 shadow-2xl p-6 sm:p-7">
        <div className="flex items-center gap-3.5 mb-5">
          <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
            <Gift className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider font-semibold text-amber-400 font-mono">
              Daily Concord Gift · Day {reward.streak}
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white font-display">
              Daily Login Reward Claimed
            </h2>
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/85 border border-slate-800 p-5 flex items-center gap-4">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border ${
              isGold
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
            }`}
          >
            {isGold ? <Coins className="w-6 h-6" /> : <FlaskConical className="w-6 h-6" />}
          </div>
          <div className="min-w-0">
            <div className="text-base sm:text-lg font-bold text-white">
              {reward.headline}
            </div>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5 leading-relaxed">
              {isGold
                ? 'Added directly to your adventurer treasury for returning today.'
                : 'Packed into your satchel for your adventures across the realm.'}
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            <span>Recorded for {reward.dateKey}</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Check className="w-4 h-4" />
            <span>Continue Adventure</span>
          </button>
        </div>
      </div>
    </div>
  );
};
