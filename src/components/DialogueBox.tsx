import React, { useState } from 'react';
import { ITEM_BY_ID } from '../game/data/items';
import { NPC_BY_ID } from '../game/data/npcs';
import { audioEngine } from '../game/systems/audioEngine';
import { DialogueSession, InventorySlot } from '../game/types';
import { NpcPortrait } from './Icons';

interface DialogueBoxProps {
  session: DialogueSession;
  inventory: InventorySlot[];
  onChoose: (index: number) => void;
  onGift: (npcId: string, itemId: string) => void;
  onClose: () => void;
}

export function DialogueBox({ session, inventory, onChoose, onGift, onClose }: DialogueBoxProps) {
  const [showGifts, setShowGifts] = useState(false);
  const npc = NPC_BY_ID[session.npcId];
  const giftable = inventory.filter((s) => {
    const def = ITEM_BY_ID[s.itemId];
    return (
      def &&
      (def.category === 'crop' ||
        def.category === 'forage' ||
        def.category === 'animal_product' ||
        def.category === 'food' ||
        def.category === 'fish')
    );
  });

  const hearts = Math.min(5, Math.floor(session.friendship / 20));

  return (
    <div className="fixed inset-x-0 bottom-20 z-40 flex justify-center px-3 sm:px-6">
      <div className="storybook-panel w-full max-w-2xl overflow-hidden rounded-[26px] animate-gentle-in">
        <div className="cg-header-coral flex items-center justify-between px-5 py-2.5">
          <div className="flex items-baseline gap-2.5">
            <h3 className="font-display text-lg font-bold text-[#fffdf7]">{session.speakerName}</h3>
            <span className="text-[11px] font-semibold text-[#fff9ec]/90">{session.role}</span>
          </div>
          <div className="flex items-center gap-0.5 text-sm" aria-label={`Friendship ${hearts} of 5`}>
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className={i < hearts ? 'text-[#fff7d6]' : 'text-[#7c352c]/35'}>
                ♥
              </span>
            ))}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-start gap-4">
            {npc && <NpcPortrait npc={npc} size={78} />}
            <p className="flex-1 text-sm sm:text-base leading-relaxed text-[#342720] pt-1">
              “{session.text}”
            </p>
          </div>

          {showGifts ? (
            <div className="mt-4 border-t border-[#8a755e]/20 pt-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-[#635147]">Choose a gift from your backpack</span>
                <button
                  type="button"
                  onClick={() => setShowGifts(false)}
                  className="text-xs font-bold underline cursor-pointer text-[#342720]"
                >
                  Cancel
                </button>
              </div>
              {giftable.length === 0 ? (
                <p className="text-xs text-[#635147]">You have no crops, flowers, or treats to gift right now.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {giftable.slice(0, 8).map((slot) => (
                    <button
                      key={slot.itemId}
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('pet');
                        onGift(session.npcId, slot.itemId);
                        setShowGifts(false);
                      }}
                      className="storybook-btn cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold"
                    >
                      {ITEM_BY_ID[slot.itemId]?.name} ×{slot.quantity}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#8a755e]/20 pt-3">
              <div className="flex flex-wrap gap-2">
                {session.choices.map((c, idx) => (
                  <button
                    key={c.label}
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('ui');
                      onChoose(idx);
                    }}
                    className="storybook-btn cursor-pointer rounded-xl px-3.5 py-2 text-xs font-bold"
                  >
                    {c.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playSfx('ui');
                    setShowGifts(true);
                  }}
                  className="cg-btn-sage cursor-pointer rounded-xl px-3.5 py-2 text-xs font-bold"
                >
                  Give Gift
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playSfx('close');
                  onClose();
                }}
                className="storybook-btn-primary cursor-pointer rounded-xl px-5 py-2 text-xs font-bold ml-auto"
              >
                Close
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
