import React, { useEffect, useState } from 'react';
import { Send, ShoppingBag, Sparkles, X } from 'lucide-react';
import { generateNpcDialogue, type DialogueTurn } from '../engine/localStoryWeaver';
import type { NpcDef, PlayerState, QuestDef } from '../types/game';

interface DialogueModalProps {
  npc: NpcDef;
  player: PlayerState;
  onAcceptQuest: (quest: QuestDef) => void;
  onTurnInQuest: (questId: string) => void;
  onOpenShop: (shopId: string) => void;
  onRecordNpcTalk: (npcId: string, thread: string, loreSummary?: string) => void;
  onClose: () => void;
}

export const DialogueModal: React.FC<DialogueModalProps> = ({
  npc,
  player,
  onAcceptQuest,
  onTurnInQuest,
  onOpenShop,
  onRecordNpcTalk,
  onClose,
}) => {
  const [turn, setTurn] = useState<DialogueTurn | null>(null);
  const [loading, setLoading] = useState(true);
  const [input, setInput] = useState('');

  const loadTurn = async (message?: string) => {
    setLoading(true);
    const res = await generateNpcDialogue(player, npc, message);
    setTurn(res);
    setLoading(false);
    if (!message) {
      onRecordNpcTalk(npc.id, res.narrativeThread, res.loreUnlocked);
    }
  };

  useEffect(() => {
    void loadTurn();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [npc.id]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const msg = input.trim();
    setInput('');
    void loadTurn(msg);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-xl rounded-xl bg-[#0b111a] border border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h2 className="font-display text-lg font-bold text-amber-400">{npc.name}</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {npc.role} · {npc.faction}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            aria-label="Close Dialogue"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {loading ? (
            <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-4 text-sm text-slate-300">
              {npc.name} considers your words...
            </div>
          ) : turn ? (
            <>
              <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-4">
                <p className="text-sm text-slate-100 leading-relaxed">{turn.npcReply}</p>
                <div className="mt-2.5 flex items-center gap-2 text-[11px] text-slate-400">
                  <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                  <span>{turn.engineLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>Thread: {turn.narrativeThread}</span>
                </div>
              </div>

              {turn.readyQuestsToTurnIn.length > 0 && (
                <div className="space-y-2">
                  {turn.readyQuestsToTurnIn.map((q) => (
                    <div
                      key={q.id}
                      className="rounded-xl border border-emerald-700/50 bg-emerald-950/30 p-3.5 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-xs font-semibold text-emerald-300">
                          Ready: {q.title}
                        </div>
                        <div className="text-xs text-slate-300 mt-0.5 font-mono-num">
                          Reward: +{q.rewardXp} XP · +{q.rewardGold}g
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onTurnInQuest(q.id);
                          onClose();
                        }}
                        className="min-h-[38px] px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Complete Quest
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {turn.offeredQuest && (
                <div className="rounded-xl border border-amber-700/50 bg-amber-950/25 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-amber-300">
                      {turn.offeredQuest.title}
                    </span>
                    <span className="text-xs font-mono-num text-amber-200">
                      +{turn.offeredQuest.rewardXp} XP · +{turn.offeredQuest.rewardGold}g
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{turn.offeredQuest.dialoguePrompt}</p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-slate-400">
                      Objective: {turn.offeredQuest.objective.targetLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onAcceptQuest(turn.offeredQuest!);
                        onClose();
                      }}
                      className="min-h-[38px] px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Accept Quest
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : null}

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask ${npc.name} about the frontier, bosses, or craft...`}
              className="flex-1 min-h-[42px] rounded-lg bg-slate-950 border border-slate-700 px-3.5 py-2 text-xs text-white focus:outline-none focus:border-sky-400"
            />
            <button
              type="submit"
              disabled={loading}
              className="min-h-[42px] px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Speak
            </button>
          </form>

          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            {npc.hasShop && npc.shopId ? (
              <button
                type="button"
                onClick={() => onOpenShop(npc.shopId!)}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold flex items-center gap-2 cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                Browse Guild Shop
              </button>
            ) : (
              <span className="text-xs text-slate-500">Chronicle Liaison</span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
            >
              Farewell
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
