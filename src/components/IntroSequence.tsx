import React, { useState } from 'react';
import { audioEngine } from '../game/systems/audioEngine';
import { GameEmblemSvg } from './Icons';

interface IntroSequenceProps {
  farmerName: string;
  gender: 'male' | 'female';
  petName: string;
  onComplete: () => void;
}

const SLIDES = (farmerName: string, petName: string) => [
  {
    kicker: 'A Letter Arrives by Morning Post',
    text: `Dearest ${farmerName},\n\nIf you are holding this envelope, the honeysuckle by the porch gate is finally blooming again. I have left the old stone cottage and meadows of Whispering Farm in your care.`,
  },
  {
    kicker: 'Across the Willowbend Bridge',
    text: 'The fields have grown sleepy beneath clover and wildflowers, and the wooden barn remembers warmer mornings. Yet the village beyond the bridge has never stopped listening for a light in the kitchen window.',
  },
  {
    kicker: 'A Gentle New Beginning',
    text: `With ${petName} trotting beside you, plant your first seeds, care for the hens, greet Elder Rowan and Mabel in Meadowbrook Square, and restore Whispering Meadows at your very own pace.`,
  },
];

export function IntroSequence({ farmerName, petName, onComplete }: IntroSequenceProps) {
  const [step, setStep] = useState(0);
  const slides = SLIDES(farmerName || 'Traveler', petName || 'your companion');
  const current = slides[step];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#332722]/70 p-4 sm:p-8">
      <div className="storybook-panel relative w-full max-w-2xl overflow-hidden rounded-[28px] animate-gentle-in">
        <div className="cg-header-coral flex items-center justify-between px-6 py-3.5">
          <span className="text-xs font-bold uppercase tracking-wider text-[#fffdf7]">
            {current.kicker}
          </span>
          <span className="font-mono-num text-xs font-bold text-[#fffdf7]/90">
            {step + 1} / {slides.length}
          </span>
        </div>

        <div className="p-6 sm:p-9">
          <div className="flex items-start gap-5">
            <GameEmblemSvg className="hidden sm:block h-24 w-24 shrink-0" />
            <div className="flex-1">
              <p className="whitespace-pre-line font-display text-lg sm:text-xl leading-relaxed text-[#342720]">
                {current.text}
              </p>
              <p className="mt-5 text-right font-display italic text-sm text-[#635147]">
                — With warmth, Great-Aunt Clara
              </p>
            </div>
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-[#8a755e]/20 pt-4">
            <div className="flex items-center gap-2">
              {slides.map((_, i) => (
                <span
                  key={i}
                  className={`h-2.5 rounded-full transition-all ${
                    i === step ? 'w-7 bg-[#5cb398]' : 'w-2.5 bg-[#8a755e]/30'
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playSfx('close');
                  onComplete();
                }}
                className="storybook-btn cursor-pointer rounded-2xl px-4 py-2 text-sm font-bold"
              >
                Skip
              </button>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playSfx('ui');
                  if (step < slides.length - 1) setStep(step + 1);
                  else onComplete();
                }}
                className="storybook-btn-primary cursor-pointer rounded-2xl px-6 py-2 text-sm font-bold"
              >
                {step < slides.length - 1 ? 'Next Page' : 'Step Into the Meadow'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
