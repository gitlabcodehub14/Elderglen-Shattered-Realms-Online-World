import React, { useState } from 'react';
import { Coins, X } from 'lucide-react';
import { ITEM_BY_ID } from '../data/worldData';
import { getSkillBonusSummary } from '../engine/localStoryWeaver';
import type { PlayerState, ShopDef } from '../types/game';

interface ShopModalProps {
  shop: ShopDef;
  player: PlayerState;
  onBuy: (itemId: string, price: number) => void;
  onSell: (itemId: string, price: number) => void;
  onClose: () => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  shop,
  player,
  onBuy,
  onSell,
  onClose,
}) => {
  const [mode, setMode] = useState<'buy' | 'sell'>('buy');
  const { shopDiscount } = getSkillBonusSummary(player);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-2xl max-h-[85vh] rounded-xl bg-[#0b111a] border border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2 className="font-display text-lg font-bold text-amber-400">{shop.name}</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {shop.keeperName} · {shop.specialty} · Barter Discount {Math.round(shopDiscount * 100)}%
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold font-mono-num text-amber-300 flex items-center gap-1.5">
              <Coins className="w-4 h-4" />
              {player.gold}g
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              aria-label="Close Shop"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 px-6 py-3 border-b border-slate-800 bg-slate-950/50">
          <button
            type="button"
            onClick={() => setMode('buy')}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              mode === 'buy' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Buy Wares
          </button>
          <button
            type="button"
            onClick={() => setMode('sell')}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              mode === 'sell' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Sell Pack Items
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {mode === 'buy' ? (
            <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900/50">
              {shop.stock.map((entry) => {
                const item = ITEM_BY_ID[entry.itemId];
                if (!item) return null;
                const price = Math.max(
                  1,
                  Math.round(item.value * entry.priceMultiplier * (1 - shopDiscount))
                );
                const levelOk = player.level >= entry.minPlayerLevel;
                const canAfford = player.gold >= price && levelOk;

                return (
                  <div
                    key={entry.itemId}
                    className="flex items-center justify-between gap-4 px-4 py-3"
                  >
                    <div>
                      <div className="text-sm font-medium text-white">{item.name}</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {item.rarity} · Min Lv {entry.minPlayerLevel} · {item.description}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuy(item.id, price)}
                      className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold font-mono-num cursor-pointer whitespace-nowrap ${
                        canAfford
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      Buy · {price}g
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900/50">
              {player.inventory.map((entry) => {
                const item = ITEM_BY_ID[entry.itemId];
                if (!item) return null;
                const isEquipped =
                  player.equipped.weaponId === item.id ||
                  player.equipped.armorId === item.id ||
                  player.equipped.gearId === item.id;
                const sellPrice = Math.max(1, Math.round(item.value * 0.55));
                return (
                  <div
                    key={entry.itemId}
                    className="flex items-center justify-between gap-4 px-4 py-3"
                  >
                    <div>
                      <div className="text-sm font-medium text-white">
                        {item.name} ×{entry.quantity}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">{item.description}</div>
                    </div>
                    <button
                      type="button"
                      disabled={isEquipped && entry.quantity <= 1}
                      onClick={() => onSell(item.id, sellPrice)}
                      className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold font-mono-num cursor-pointer whitespace-nowrap ${
                        isEquipped && entry.quantity <= 1
                          ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                      }`}
                    >
                      {isEquipped && entry.quantity <= 1 ? 'Equipped' : `Sell · +${sellPrice}g`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
