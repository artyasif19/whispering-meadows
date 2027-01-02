import React, { useState } from 'react';
import { getDefaultAppearance } from '../game/systems/gameRules';
import { CharacterAppearance, PetSpecies, Season } from '../game/types';
import { CharacterPreviewSvg } from './Icons';

interface CharacterCreatorProps {
  mode: 'story' | 'free_exploration';
  onBack: () => void;
  onConfirm: (
    appearance: CharacterAppearance,
    pet: { species: PetSpecies; name: string; coatColor: string; accentColor: string },
    startingSeason: Season,
  ) => void;
}

const SKIN_TONES = ['#f9e0cc', '#f4d3ba', '#e8be9e', '#d6a47c', '#b6805b', '#8e5e40'];
const HAIR_COLORS = ['#3b2a20', '#6f4830', '#9b6442', '#c88c4b', '#526845', '#6b537d'];
const EYE_COLORS = ['#4a3525', '#6b8048', '#527d96', '#7d5636', '#694e78'];
const SHIRT_COLORS = ['#f7efe0', '#a9c496', '#95b9d1', '#e8b3be', '#f0d486', '#c99b7c'];
const TROUSER_COLORS = ['#7a5940', '#8ba884', '#6d8ca6', '#b87686', '#5e6b54', '#8f694e'];

const PET_PRESETS: { species: PetSpecies; label: string; coatColor: string; accentColor: string }[] = [
  { species: 'dog', label: 'Honey Retriever', coatColor: '#d9ab70', accentColor: '#996a3a' },
  { species: 'dog', label: 'Biscuit Spaniel', coatColor: '#f2e3cc', accentColor: '#a67b54' },
  { species: 'dog', label: 'Cloud Shepherd', coatColor: '#b5aa9d', accentColor: '#594e45' },
  { species: 'cat', label: 'Ginger Tabby', coatColor: '#e09d63', accentColor: '#9c5a2c' },
  { species: 'cat', label: 'Miso Calico', coatColor: '#f5ede0', accentColor: '#8c6648' },
  { species: 'cat', label: 'Misty Blue', coatColor: '#9eb0bd', accentColor: '#5f7382' },
];

export function CharacterCreator({ mode, onBack, onConfirm }: CharacterCreatorProps) {
  const [appearance, setAppearance] = useState<CharacterAppearance>(() => ({
    ...getDefaultAppearance('female'),
    name: '',
  }));
  const [nameError, setNameError] = useState<string | null>(null);
  const [petIdx, setPetIdx] = useState(0);
  const [petName, setPetName] = useState('Barnaby');
  const [startingSeason, setStartingSeason] = useState<Season>('Summer');

  const selectGender = (gender: 'male' | 'female') => {
    const preset = getDefaultAppearance(gender);
    setAppearance({ ...preset, name: appearance.name });
  };

  const chosenPet = PET_PRESETS[petIdx];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-[#ece4d2] p-4 sm:p-6">
      <div className="storybook-panel w-full max-w-5xl overflow-hidden rounded-[28px] animate-gentle-in">
        <div className="cg-header-tan flex flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#fffdf7]">
              Create Your Farmer
            </h2>
            <p className="text-xs font-semibold text-[#fff9ec]/90">
              {mode === 'free_exploration' ? 'Free Exploration Mode' : 'Whispering Meadows Story'} · Customize your look and adopt a companion
            </p>
          </div>
          <button type="button" onClick={onBack} className="storybook-btn cursor-pointer rounded-2xl px-4 py-2 text-sm font-bold">
            Back
          </button>
        </div>

        <div className="p-5 sm:p-7">
        <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
          {/* Live Character Card */}
          <div className="flex flex-col items-center gap-4 rounded-3xl bg-[#f7efd9] border-2 border-[#e0d2b6] p-5">
            <div className="flex gap-2 w-full">
              <button
                type="button"
                onClick={() => selectGender('female')}
                className={`flex-1 cursor-pointer rounded-2xl py-2 text-sm font-bold transition-colors ${
                  appearance.gender === 'female'
                    ? 'cg-dock-mint'
                    : 'bg-[#fffaf0] border-2 border-[#d9cab0] text-[#4a392f]'
                }`}
              >
                Female
              </button>
              <button
                type="button"
                onClick={() => selectGender('male')}
                className={`flex-1 cursor-pointer rounded-2xl py-2 text-sm font-bold transition-colors ${
                  appearance.gender === 'male'
                    ? 'cg-dock-mint'
                    : 'bg-[#fffaf0] border-2 border-[#d9cab0] text-[#4a392f]'
                }`}
              >
                Male
              </button>
            </div>

            <div className="transition-transform duration-500 animate-bounce" style={{ animationDuration: '2.8s' }}>
              <CharacterPreviewSvg appearance={appearance} className="w-44 h-56" />
            </div>

            <div className="w-full rounded-2xl bg-[#fffaf0] border-2 border-[#e2d4ba] p-3">
              <label htmlFor="farmer-name" className="block text-[10px] font-bold uppercase tracking-wider text-[#635147]">
                Farmer Name
              </label>
              <input
                id="farmer-name"
                type="text"
                maxLength={16}
                placeholder="Type your farmer name..."
                value={appearance.name}
                onChange={(e) => {
                  setNameError(null);
                  setAppearance({ ...appearance, name: e.target.value });
                }}
                className="mt-1 w-full rounded-xl border-2 border-[#d8c8ad] bg-[#fffdf7] px-3 py-1.5 text-sm font-bold text-[#342720] focus:outline-none focus:border-[#5cb398]"
              />
              {nameError && (
                <p className="mt-1 text-[11px] font-bold text-[#b84438]">{nameError}</p>
              )}
            </div>

            {/* Season Start Selector (Summer or Snowy Winter in Story Mode!) */}
            <div className="w-full rounded-2xl bg-[#fffaf0] border-2 border-[#e2d4ba] p-3">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#635147] mb-1.5">
                Starting Season
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setStartingSeason('Summer')}
                  className={`cursor-pointer rounded-xl py-1.5 text-xs font-bold border ${
                    startingSeason === 'Summer'
                      ? 'bg-[#f5d27b] border-[#b07e28] text-[#342720]'
                      : 'bg-[#fffaf0] border-[#d8c8ad] text-[#635147]'
                  }`}
                >
                  Summer Sun
                </button>
                <button
                  type="button"
                  onClick={() => setStartingSeason('Winter')}
                  className={`cursor-pointer rounded-xl py-1.5 text-xs font-bold border ${
                    startingSeason === 'Winter'
                      ? 'bg-[#d4e8f4] border-[#5988a8] text-[#283c4d]'
                      : 'bg-[#fffaf0] border-[#d8c8ad] text-[#635147]'
                  }`}
                >
                  Snowy Winter
                </button>
              </div>
            </div>
          </div>

          {/* Customization Controls */}
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Hair Style */}
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wide text-[#6b4b34] mb-2">
                Hairstyle
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(['tousled', 'wavy', 'bob', 'braid', 'ponytail', 'short'] as const).map((hs) => (
                  <button
                    key={hs}
                    type="button"
                    onClick={() => setAppearance({ ...appearance, hairStyle: hs })}
                    className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold capitalize border ${
                      appearance.hairStyle === hs
                        ? 'bg-[#7ea06c] border-[#435e36] text-[#fffaf0]'
                        : 'bg-[#fffaf0] border-[#6b4b34]/30 text-[#4a3525]'
                    }`}
                  >
                    {hs}
                  </button>
                ))}
              </div>
            </div>

            {/* Outfit Style */}
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wide text-[#6b4b34] mb-2">
                Outfit
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(['overalls', 'tunic', 'dress', 'sweater', 'jacket'] as const).map((os) => (
                  <button
                    key={os}
                    type="button"
                    onClick={() => setAppearance({ ...appearance, outfitStyle: os })}
                    className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold capitalize border ${
                      appearance.outfitStyle === os
                        ? 'bg-[#7ea06c] border-[#435e36] text-[#fffaf0]'
                        : 'bg-[#fffaf0] border-[#6b4b34]/30 text-[#4a3525]'
                    }`}
                  >
                    {os}
                  </button>
                ))}
              </div>
            </div>

            {/* Skin Tone */}
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wide text-[#6b4b34] mb-2">
                Skin Tone
              </span>
              <div className="flex flex-wrap gap-2">
                {SKIN_TONES.map((col) => (
                  <button
                    key={col}
                    type="button"
                    aria-label={`Skin tone ${col}`}
                    onClick={() => setAppearance({ ...appearance, skinTone: col })}
                    style={{ backgroundColor: col }}
                    className={`h-7 w-7 cursor-pointer rounded-full border-2 ${
                      appearance.skinTone === col ? 'border-[#3d2b1f] scale-110' : 'border-[#6b4b34]/40'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Hair Color */}
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wide text-[#6b4b34] mb-2">
                Hair Color
              </span>
              <div className="flex flex-wrap gap-2">
                {HAIR_COLORS.map((col) => (
                  <button
                    key={col}
                    type="button"
                    aria-label={`Hair color ${col}`}
                    onClick={() => setAppearance({ ...appearance, hairColor: col })}
                    style={{ backgroundColor: col }}
                    className={`h-7 w-7 cursor-pointer rounded-full border-2 ${
                      appearance.hairColor === col ? 'border-[#3d2b1f] scale-110' : 'border-[#6b4b34]/40'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Shirt Color */}
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wide text-[#6b4b34] mb-2">
                Shirt Color
              </span>
              <div className="flex flex-wrap gap-2">
                {SHIRT_COLORS.map((col) => (
                  <button
                    key={col}
                    type="button"
                    aria-label={`Shirt color ${col}`}
                    onClick={() => setAppearance({ ...appearance, shirtColor: col })}
                    style={{ backgroundColor: col }}
                    className={`h-7 w-7 cursor-pointer rounded-full border-2 ${
                      appearance.shirtColor === col ? 'border-[#3d2b1f] scale-110' : 'border-[#6b4b34]/40'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Trousers / Dress Color */}
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wide text-[#6b4b34] mb-2">
                Overalls / Dress Color
              </span>
              <div className="flex flex-wrap gap-2">
                {TROUSER_COLORS.map((col) => (
                  <button
                    key={col}
                    type="button"
                    aria-label={`Trouser color ${col}`}
                    onClick={() => setAppearance({ ...appearance, trouserColor: col })}
                    style={{ backgroundColor: col }}
                    className={`h-7 w-7 cursor-pointer rounded-full border-2 ${
                      appearance.trouserColor === col ? 'border-[#3d2b1f] scale-110' : 'border-[#6b4b34]/40'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Hat & Eyes */}
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wide text-[#6b4b34] mb-2">
                Hat
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(['straw', 'daisy', 'beret', 'bandana', 'beanie', 'none'] as const).map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setAppearance({ ...appearance, hat: h })}
                    className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold capitalize border ${
                      appearance.hat === h
                        ? 'bg-[#7ea06c] border-[#435e36] text-[#fffaf0]'
                        : 'bg-[#fffaf0] border-[#6b4b34]/30 text-[#4a3525]'
                    }`}
                  >
                    {h}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold uppercase tracking-wide text-[#6b4b34] mb-2">
                Eye Color & Accessory
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {EYE_COLORS.map((col) => (
                  <button
                    key={col}
                    type="button"
                    aria-label={`Eye color ${col}`}
                    onClick={() => setAppearance({ ...appearance, eyeColor: col })}
                    style={{ backgroundColor: col }}
                    className={`h-6 w-6 cursor-pointer rounded-full border-2 ${
                      appearance.eyeColor === col ? 'border-[#3d2b1f] scale-110' : 'border-[#6b4b34]/40'
                    }`}
                  />
                ))}
                <select
                  aria-label="Accessory"
                  value={appearance.accessory}
                  onChange={(e) =>
                    setAppearance({
                      ...appearance,
                      accessory: e.target.value as CharacterAppearance['accessory'],
                    })
                  }
                  className="ml-auto rounded-lg border border-[#6b4b34]/40 bg-[#fffdf7] px-2 py-1 text-xs font-semibold"
                >
                  <option value="none">No accessory</option>
                  <option value="scarf">Cozy Scarf</option>
                  <option value="glasses">Brass Glasses</option>
                  <option value="satchel">Field Satchel</option>
                </select>
              </div>
            </div>

            {/* Pet Companion Adoption */}
            <div className="sm:col-span-2 rounded-2xl bg-[#fbf2df] border border-[#6b4b34]/25 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-[#6b4b34]">
                  Adopt Your Companion Pet
                </span>
                <input
                  type="text"
                  maxLength={14}
                  value={petName}
                  onChange={(e) => setPetName(e.target.value)}
                  placeholder="Pet name"
                  aria-label="Pet name"
                  className="rounded-lg border border-[#6b4b34]/40 bg-[#fffdf7] px-2.5 py-1 text-xs font-semibold text-[#3d2b1f]"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PET_PRESETS.map((p, idx) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setPetIdx(idx);
                      if (petName === 'Barnaby' && p.species === 'cat') setPetName('Miso');
                      if (petName === 'Miso' && p.species === 'dog') setPetName('Barnaby');
                    }}
                    className={`flex items-center gap-2.5 cursor-pointer rounded-xl px-3 py-2 text-left border-2 transition-colors ${
                      petIdx === idx
                        ? 'bg-[#e8f0df] border-[#5c8148]'
                        : 'bg-[#fffaf0] border-[#6b4b34]/20 hover:border-[#6b4b34]/50'
                    }`}
                  >
                    <span
                      style={{ backgroundColor: p.coatColor, borderColor: p.accentColor }}
                      className="h-6 w-6 rounded-full border-2 shrink-0"
                    />
                    <span className="text-xs font-semibold text-[#3d2b1f] leading-tight">
                      {p.label}
                      <span className="block text-[10px] font-medium capitalize text-[#6b4b34]">
                        {p.species}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#8a755e]/20 pt-4">
          <button
            type="button"
            onClick={() => {
              const cleanName = appearance.name.trim();
              if (!cleanName) {
                setNameError('Please type your own farmer name first.');
                document.getElementById('farmer-name')?.focus();
                return;
              }
              onConfirm(
                { ...appearance, name: cleanName },
                {
                  species: chosenPet.species,
                  name: petName.trim() || (chosenPet.species === 'cat' ? 'Miso' : 'Barnaby'),
                  coatColor: chosenPet.coatColor,
                  accentColor: chosenPet.accentColor,
                },
                startingSeason,
              );
            }}
            className="storybook-btn-primary cursor-pointer rounded-2xl px-8 py-3 text-base font-bold"
          >
            Begin Your New Life
          </button>
        </div>
        </div>
      </div>
    </div>
  );
}
