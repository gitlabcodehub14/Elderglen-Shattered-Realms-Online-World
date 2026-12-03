import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import type {
  AvatarConfig,
  BodyArchetype,
  HairStyleKind,
  WeaponStyleKind,
} from '../types/game';

interface AvatarStudioProps {
  initialAvatar: AvatarConfig;
  onPreviewChange: (avatar: AvatarConfig) => void;
  onConfirm: (avatar: AvatarConfig) => void;
  onCancel: () => void;
}

const BODY_TYPES: Array<{ id: BodyArchetype; label: string }> = [
  { id: 'vanguard', label: 'Vanguard' },
  { id: 'mystic', label: 'Mystic' },
  { id: 'strider', label: 'Strider' },
  { id: 'artisan', label: 'Artisan' },
];

const HAIR_STYLES: Array<{ id: HairStyleKind; label: string }> = [
  { id: 'crest', label: 'Crest' },
  { id: 'flowing', label: 'Flowing' },
  { id: 'braided', label: 'Braided' },
  { id: 'hooded', label: 'Hooded' },
];

const WEAPON_STYLES: Array<{ id: WeaponStyleKind; label: string }> = [
  { id: 'greatsword', label: 'Greatsword' },
  { id: 'aetherstaff', label: 'Aetherstaff' },
  { id: 'twinblades', label: 'Twinblades' },
  { id: 'warhammer', label: 'Warhammer' },
];

const SKIN_TONES = ['#f3d2bd', '#e2b494', '#c68b67', '#8d5534', '#5c3a24'];
const ARMOR_COLORS = ['#2563eb', '#059669', '#b91c1c', '#7c3aed', '#334155', '#d97706'];
const TRIM_COLORS = ['#f59e0b', '#38bdf8', '#e2e8f0', '#34d399', '#f472b6'];
const AURA_COLORS = ['#38bdf8', '#f59e0b', '#34d399', '#c084fc', '#fb7185'];

export const AvatarStudio: React.FC<AvatarStudioProps> = ({
  initialAvatar,
  onPreviewChange,
  onConfirm,
  onCancel,
}) => {
  const [draft, setDraft] = useState<AvatarConfig>(initialAvatar);

  const update = (patch: Partial<AvatarConfig>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    onPreviewChange(next);
  };

  return (
    <div className="fixed inset-y-0 left-0 z-30 w-full max-w-md bg-[#0b111a]/95 border-r border-slate-800 p-6 flex flex-col justify-between overflow-y-auto">
      <div className="space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-amber-400">Adventurer Studio</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Customize your 3D character for local &amp; Online World play
            </p>
          </div>
          <button
            onClick={onCancel}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            aria-label="Cancel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3">
          <label className="block">
            <span className="text-xs font-medium text-slate-300">Character Name</span>
            <input
              type="text"
              maxLength={22}
              value={draft.name}
              onChange={(e) => update({ name: e.target.value })}
              className="mt-1 w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-300">Frontier Title</span>
            <input
              type="text"
              maxLength={28}
              value={draft.title}
              onChange={(e) => update({ title: e.target.value })}
              className="mt-1 w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
            />
          </label>
        </div>

        <div>
          <span className="text-xs font-medium text-slate-300 block mb-2">Archetype Build</span>
          <div className="grid grid-cols-4 gap-1.5">
            {BODY_TYPES.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => update({ bodyType: b.id })}
                className={`py-2 px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  draft.bodyType === b.id
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="text-xs font-medium text-slate-300 block mb-2">Hair &amp; Headgear</span>
          <div className="grid grid-cols-4 gap-1.5">
            {HAIR_STYLES.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => update({ hairStyle: h.id })}
                className={`py-2 px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  draft.hairStyle === h.id
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
                }`}
              >
                {h.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="text-xs font-medium text-slate-300 block mb-2">Signature Weapon</span>
          <div className="grid grid-cols-2 gap-1.5">
            {WEAPON_STYLES.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => update({ weaponStyle: w.id })}
                className={`py-2 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  draft.weaponStyle === w.id
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
                }`}
              >
                {w.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <span className="text-xs font-medium text-slate-300 block mb-2">Skin Tone</span>
            <div className="flex gap-2">
              {SKIN_TONES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => update({ skinTone: c })}
                  style={{ backgroundColor: c }}
                  className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                    draft.skinTone === c ? 'border-white scale-110' : 'border-slate-700'
                  }`}
                  aria-label={`Skin tone ${c}`}
                />
              ))}
            </div>
          </div>

          <div>
            <span className="text-xs font-medium text-slate-300 block mb-2">Aether Aura</span>
            <div className="flex gap-2">
              {AURA_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => update({ auraColor: c })}
                  style={{ backgroundColor: c }}
                  className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                    draft.auraColor === c ? 'border-white scale-110' : 'border-slate-700'
                  }`}
                  aria-label={`Aura color ${c}`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <span className="text-xs font-medium text-slate-300 block mb-2">Armor Primary</span>
            <div className="flex flex-wrap gap-2">
              {ARMOR_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => update({ armorPrimary: c, cloakColor: c })}
                  style={{ backgroundColor: c }}
                  className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                    draft.armorPrimary === c ? 'border-white scale-110' : 'border-slate-700'
                  }`}
                  aria-label={`Armor primary ${c}`}
                />
              ))}
            </div>
          </div>

          <div>
            <span className="text-xs font-medium text-slate-300 block mb-2">Trim Accent</span>
            <div className="flex flex-wrap gap-2">
              {TRIM_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => update({ armorSecondary: c })}
                  style={{ backgroundColor: c }}
                  className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                    draft.armorSecondary === c ? 'border-white scale-110' : 'border-slate-700'
                  }`}
                  aria-label={`Trim accent ${c}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="pt-5 mt-5 border-t border-slate-800 flex items-center gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 min-h-[44px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => onConfirm({ ...draft, name: draft.name.trim() || 'Traveler' })}
          className="flex-1 min-h-[44px] rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Check className="w-4 h-4" />
          Enter Elderglen: Shattered Realms —— Online World
        </button>
      </div>
    </div>
  );
};
