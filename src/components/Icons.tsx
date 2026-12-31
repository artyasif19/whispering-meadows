import React from 'react';
import { CharacterAppearance, ItemCategory, NpcDef, ToolId, Weather } from '../game/types';

/**
 * Handcrafted Cozy Grove-inspired Whispering Meadows logo crest with wobbly ink banner,
 * botanical leaves, wildflowers, warm lantern glow, and perched tiny robin.
 */
export function TitleLogoSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 560 205"
      className={className}
      role="img"
      aria-label="Whispering Meadows"
    >
      <defs>
        <filter id="wm-ink-shadow" x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow dx="0" dy="4" stdDeviation="3" floodColor="#2f241e" floodOpacity="0.24" />
        </filter>
      </defs>
      <g filter="url(#wm-ink-shadow)">
        {/* Soft parchment wreath ribbon backing */}
        <path
          d="M66 138 Q280 184 494 138 Q484 166 456 172 Q280 202 104 172 Q76 166 66 138 Z"
          fill="#fbf3e1"
          stroke="#3b2d26"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <text
          x="280"
          y="174"
          textAnchor="middle"
          fill="#5c493c"
          style={{
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            fontSize: '13.5px',
            fontWeight: 700,
            letterSpacing: '0.2em',
          }}
        >
          A COZY HAND-DRAWN ADVENTURE
        </text>

        {/* Botanical branch sprays flanking left & right */}
        <g stroke="#342720" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Left branch */}
          <path d="M98 118 C64 114 54 88 76 80 C94 74 106 102 98 118 Z" fill="#89b59e" />
          <path d="M84 128 C52 138 38 116 54 102 C68 90 88 112 84 128 Z" fill="#a8cca0" />
          <path d="M108 78 C90 54 104 34 120 46 C132 56 120 74 108 78 Z" fill="#e8b0bc" />
          {/* Right branch */}
          <path d="M462 118 C496 114 506 88 484 80 C466 74 454 102 462 118 Z" fill="#89b59e" />
          <path d="M476 128 C508 138 522 116 506 102 C492 90 472 112 476 128 Z" fill="#a8cca0" />
          <path d="M452 78 C470 54 456 34 440 46 C428 56 440 74 452 78 Z" fill="#e8b0bc" />

          {/* Tiny wildflowers along wreath */}
          <circle cx="116" cy="146" r="6.5" fill="#f5cc64" />
          <circle cx="102" cy="140" r="4.5" fill="#e89488" />
          <circle cx="444" cy="146" r="6.5" fill="#f5cc64" />
          <circle cx="458" cy="140" r="4.5" fill="#e89488" />
        </g>

        {/* Small hanging lantern & robin emblem at top crest */}
        <g transform="translate(280, 26)">
          <circle cx="0" cy="4" r="21" fill="#ffe89c" opacity="0.52" />
          <path d="M-8 -2 H8 L10 12 H-10 Z" fill="#ffdb7c" stroke="#342720" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M-12 -2 L0 -12 L12 -2 Z" fill="#5e5049" stroke="#342720" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M-6 12 H6" stroke="#342720" strokeWidth="2.4" strokeLinecap="round" />
          {/* Little perched bird on right side */}
          <g transform="translate(24, -4)">
            <ellipse cx="0" cy="2" rx="8" ry="6" fill="#e58d7e" stroke="#342720" strokeWidth="2" />
            <circle cx="6" cy="-2" r="4.5" fill="#f7ebd6" stroke="#342720" strokeWidth="1.9" />
            <path d="M10 -2 L14 -1 L10 1 Z" fill="#e8a642" stroke="#342720" strokeWidth="1.2" />
            <circle cx="7" cy="-3" r="1.1" fill="#342720" />
          </g>
        </g>

        {/* Main hand-inked serif wordmark */}
        <text
          x="280"
          y="92"
          textAnchor="middle"
          fill="#fffcf2"
          stroke="#342720"
          strokeWidth="10"
          strokeLinejoin="round"
          paintOrder="stroke fill"
          style={{
            fontFamily: '"Fraunces", Georgia, serif',
            fontSize: '58px',
            fontWeight: 700,
            letterSpacing: '0.01em',
          }}
        >
          Whispering
        </text>
        <text
          x="280"
          y="142"
          textAnchor="middle"
          fill="#f2bd5c"
          stroke="#342720"
          strokeWidth="9.5"
          strokeLinejoin="round"
          paintOrder="stroke fill"
          style={{
            fontFamily: '"Fraunces", Georgia, serif',
            fontSize: '52px',
            fontWeight: 700,
            letterSpacing: '0.03em',
          }}
        >
          Meadows
        </text>
      </g>
    </svg>
  );
}

/**
 * Hand-drawn Whispering Meadows Emblem icon (used in Credits & Title accents).
 */
export function GameEmblemSvg({ className = 'w-24 h-24' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label="Whispering Meadows Emblem">
      <circle cx="60" cy="60" r="54" fill="#fbf3df" stroke="#3b2d26" strokeWidth="4" />
      <circle cx="60" cy="60" r="46" fill="#dce7cc" stroke="#85a68e" strokeWidth="2" strokeDasharray="5 4" />
      {/* Distant hills */}
      <path d="M18 76 Q44 52 72 68 Q94 56 104 74 L104 94 A46 46 0 0 1 18 92 Z" fill="#a2bc86" stroke="#3b2d26" strokeWidth="2.4" />
      {/* Cozy crooked cottage */}
      <rect x="40" y="54" width="38" height="28" rx="3" fill="#fff7e6" stroke="#3b2d26" strokeWidth="2.5" />
      <path d="M33 57 L48 36 L74 39 L86 56 Z" fill="#e58d7e" stroke="#3b2d26" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="54" y="66" width="11" height="16" rx="5" fill="#9c6b48" stroke="#3b2d26" strokeWidth="2" />
      <rect x="44" y="60" width="7" height="7" fill="#ffe18c" stroke="#3b2d26" strokeWidth="1.8" />
      <rect x="67" y="60" width="7" height="7" fill="#ffe18c" stroke="#3b2d26" strokeWidth="1.8" />
      {/* Little sprout & sun */}
      <circle cx="88" cy="34" r="9" fill="#f5cc64" stroke="#3b2d26" strokeWidth="2" />
      <path d="M26 80 Q24 68 30 62 M26 70 Q18 68 20 62" stroke="#4f8054" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Hand-inked Cozy Grove-style tool icons.
 */
export function ToolSvg({ tool, className = 'w-6 h-6' }: { tool: ToolId; className?: string }) {
  switch (tool) {
    case 'hoe':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 19L15 6.5" stroke="#855a3c" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M5 19L15 6.5" stroke="#342720" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="0" opacity="0.35" />
          <path d="M11.5 5L19.5 8L17.5 11.5L13 9Z" fill="#a8b4ba" stroke="#342720" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'watering_can':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <rect x="5.5" y="10" width="10.5" height="8.5" rx="2.5" fill="#77c2b0" stroke="#342720" strokeWidth="1.8" />
          <path d="M16 12.5L21 9L20 12.5L16 15.5" fill="#77c2b0" stroke="#342720" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M7.5 10V6.8C7.5 5.2 14 5.2 14 6.8V10" stroke="#342720" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'seeds':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <rect x="5.5" y="4.5" width="13" height="15" rx="2.5" fill="#f7e4be" stroke="#342720" strokeWidth="1.8" />
          <path d="M12 15.5V9.5M12 12.5C9 12.5 9 9 11 9M12 11.5C15 11.5 15 8 13 8" stroke="#5e9650" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'axe':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5.5 19.5L16 6" stroke="#855a3c" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M12 4.5C17.5 3.5 19.5 8 18 12.5L13 9Z" fill="#bdc6cc" stroke="#342720" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'pickaxe':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M6.5 19.5L15 8" stroke="#855a3c" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M6.5 7Q14 3.5 20.5 11L17.2 12.2Q13 7.8 8 9Z" fill="#a8b2b8" stroke="#342720" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'fishing_rod':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M4.5 19.5Q12 7.5 19.5 4.8" stroke="#7d563c" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M19.5 4.8V16" stroke="#4f6d78" strokeWidth="1.3" />
          <circle cx="19.5" cy="17.5" r="2.2" fill="#e58178" stroke="#342720" strokeWidth="1.4" />
        </svg>
      );
    case 'scythe':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5.5 19.5L15 6" stroke="#855a3c" strokeWidth="3" strokeLinecap="round" />
          <path d="M15 6Q7 4.5 4.5 11Q11 9 16 10Z" fill="#c7d0d6" stroke="#342720" strokeWidth="1.7" strokeLinejoin="round" />
        </svg>
      );
    case 'torch':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M8.5 20L12.5 11" stroke="#7d563c" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M10.5 10.5H15L14 13H11Z" fill="#8b6245" stroke="#342720" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M13 3.5C16.2 6.5 16.5 10 12.8 11C9.5 10 9.8 6.8 13 3.5Z" fill="#ff9447" stroke="#342720" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="13" cy="8.2" r="1.7" fill="#ffe484" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M9 11V6.5a1.2 1.2 0 112.4 0V11M11.4 11V5.5a1.2 1.2 0 112.4 0V11M13.8 11V6.5a1.2 1.2 0 112.4 0V13c0 3.5-2.2 6-5.2 6S6 16.5 6 13v-2a1.2 1.2 0 012.4 0" fill="#f5d5ba" stroke="#342720" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

/**
 * Hand-inked item badge glyph for Backpack, Crafter & Shop slots.
 */
export function ItemGlyphSvg({
  category,
  color,
  className = 'w-8 h-8',
}: {
  category: ItemCategory;
  color: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      {category === 'seed' ? (
        <>
          <rect x="7" y="5" width="18" height="22" rx="4" fill="#f7e8c6" stroke="#342720" strokeWidth="2.1" />
          <circle cx="16" cy="15" r="5" fill={color} stroke="#342720" strokeWidth="1.6" />
          <path d="M16 10V7" stroke="#5c8e4d" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : category === 'fish' ? (
        <>
          <ellipse cx="18" cy="16" rx="9" ry="6" fill={color} stroke="#342720" strokeWidth="2" />
          <path d="M9 16L4 11V21L9 16Z" fill={color} stroke="#342720" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="22" cy="14.5" r="1.4" fill="#342720" />
        </>
      ) : category === 'resource' || category === 'ore' || category === 'refined' ? (
        <>
          <rect x="6" y="10" width="20" height="12" rx="4" fill={color} stroke="#342720" strokeWidth="2.1" />
          <path d="M10 15H22" stroke="#342720" strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />
        </>
      ) : category === 'furniture' ? (
        <>
          <rect x="6" y="9" width="20" height="15" rx="3" fill={color} stroke="#342720" strokeWidth="2.1" />
          <path d="M10 24v3M22 24v3" stroke="#342720" strokeWidth="2.2" strokeLinecap="round" />
        </>
      ) : category === 'food' ? (
        <>
          <path d="M6 19C6 12 26 12 26 19V22H6V19Z" fill={color} stroke="#342720" strokeWidth="2" strokeLinejoin="round" />
          <path d="M4 22H28" stroke="#342720" strokeWidth="2.2" strokeLinecap="round" />
        </>
      ) : category === 'animal_product' ? (
        <>
          <ellipse cx="16" cy="17" rx="8" ry="10" fill={color} stroke="#342720" strokeWidth="2" />
          <ellipse cx="13" cy="13" rx="2" ry="3" fill="#fff" opacity="0.55" />
        </>
      ) : (
        <>
          <circle cx="16" cy="18" r="8.5" fill={color} stroke="#342720" strokeWidth="2.1" />
          <path d="M16 9.5C15 6 19 5 21 6.5C20 9 17.5 10 16 9.5Z" fill="#7da868" stroke="#342720" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="13" cy="15" r="2.2" fill="#fff" opacity="0.48" />
        </>
      )}
    </svg>
  );
}

export function WeatherSvg({ weather, className = 'w-5 h-5' }: { weather: Weather; className?: string }) {
  if (weather === 'Sunny') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none">
        <circle cx="12" cy="12" r="5" fill="#f5c654" stroke="#342720" strokeWidth="1.7" />
        <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" stroke="#cc8a32" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (weather === 'Rain' || weather === 'Storm') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none">
        <path d="M7 14h10a3.5 3.5 0 000-7h-.5A5 5 0 007 8.5 3 3 0 007 14z" fill={weather === 'Storm' ? '#7b8a99' : '#c7dbe6'} stroke="#342720" strokeWidth="1.6" />
        <path d="M9 17l-1 3M13 17l-1 3M17 17l-1 3" stroke="#53a4a8" strokeWidth="1.9" strokeLinecap="round" />
      </svg>
    );
  }
  if (weather === 'Snowy' || weather === 'Blizzard') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none">
        <path d="M7 14h10a3.5 3.5 0 000-7h-.5A5 5 0 007 8.5 3 3 0 007 14z" fill="#e6eff6" stroke="#342720" strokeWidth="1.6" />
        <circle cx="9" cy="18.5" r="1.4" fill="#eef6fc" stroke="#4d738a" strokeWidth="1" />
        <circle cx="13" cy="17.5" r="1.4" fill="#eef6fc" stroke="#4d738a" strokeWidth="1" />
        <circle cx="16.5" cy="19" r="1.4" fill="#eef6fc" stroke="#4d738a" strokeWidth="1" />
      </svg>
    );
  }
  if (weather === 'Windy') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none">
        <path d="M4 9h11a2.2 2.2 0 100-4.4M3 13h16a2 2 0 110 4M6 17h7" stroke="#5e877b" strokeWidth="1.9" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <path d="M7 16h10a3.5 3.5 0 000-7h-.5A5 5 0 007 10.5 3 3 0 007 16z" fill="#ece8de" stroke="#342720" strokeWidth="1.6" />
    </svg>
  );
}

/**
 * Iconic Cozy Grove coral-ringed coin badge emblem.
 */
export function CoinSvg({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <circle cx="12" cy="12" r="9.5" fill="#e88a7c" stroke="#342720" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="6" fill="#fff5de" stroke="#b85b4d" strokeWidth="1.2" />
      <path d="M12 8.5v7M9.8 10.6h4.4" stroke="#b85b4d" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Expressive big-eyed Cozy Grove-inspired character preview SVG.
 */
export function CharacterPreviewSvg({
  appearance,
  className = 'w-44 h-56',
}: {
  appearance: CharacterAppearance;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 124 160" className={className} aria-label={`${appearance.name} preview`}>
      {/* Soft pastel watercolor halo */}
      <ellipse cx="62" cy="82" rx="48" ry="56" fill="#ebe0c8" opacity="0.72" />
      {/* Contact shadow */}
      <ellipse cx="62" cy="145" rx="28" ry="8" fill="#342720" opacity="0.2" />

      {/* Cute short legs & boots */}
      <rect x="46" y="112" width="13" height="26" rx="5" fill={appearance.trouserColor} stroke="#342720" strokeWidth="2.4" />
      <rect x="65" y="112" width="13" height="26" rx="5" fill={appearance.trouserColor} stroke="#342720" strokeWidth="2.4" />
      <ellipse cx="52" cy="140" rx="9" ry="5.5" fill={appearance.shoeColor} stroke="#342720" strokeWidth="2.4" />
      <ellipse cx="72" cy="140" rx="9" ry="5.5" fill={appearance.shoeColor} stroke="#342720" strokeWidth="2.4" />

      {/* Compact charming torso/outfit */}
      {appearance.outfitStyle === 'dress' ? (
        <path
          d="M42 80 L82 80 L94 128 L30 128 Z"
          fill={appearance.trouserColor}
          stroke="#342720"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
      ) : (
        <>
          <rect x="38" y="78" width="48" height="40" rx="13" fill={appearance.shirtColor} stroke="#342720" strokeWidth="2.6" />
          {appearance.outfitStyle === 'overalls' && (
            <>
              <rect x="42" y="95" width="40" height="23" rx="5" fill={appearance.trouserColor} stroke="#342720" strokeWidth="2.4" />
              <rect x="46" y="79" width="7.5" height="19" fill={appearance.trouserColor} stroke="#342720" strokeWidth="2" />
              <rect x="70.5" y="79" width="7.5" height="19" fill={appearance.trouserColor} stroke="#342720" strokeWidth="2" />
              <circle cx="49.7" cy="98" r="2.6" fill="#f5cc64" stroke="#342720" strokeWidth="1" />
              <circle cx="74.2" cy="98" r="2.6" fill="#f5cc64" stroke="#342720" strokeWidth="1" />
            </>
          )}
          {appearance.outfitStyle === 'jacket' && (
            <>
              <rect x="38" y="78" width="17" height="40" rx="6" fill={appearance.trouserColor} stroke="#342720" strokeWidth="2.2" />
              <rect x="69" y="78" width="17" height="40" rx="6" fill={appearance.trouserColor} stroke="#342720" strokeWidth="2.2" />
            </>
          )}
        </>
      )}

      {/* Arms */}
      <ellipse cx="33" cy="95" rx="8" ry="14" transform="rotate(16 33 95)" fill={appearance.shirtColor} stroke="#342720" strokeWidth="2.4" />
      <ellipse cx="91" cy="95" rx="8" ry="14" transform="rotate(-16 91 95)" fill={appearance.shirtColor} stroke="#342720" strokeWidth="2.4" />

      {/* Back Hair */}
      {(appearance.hairStyle === 'wavy' || appearance.hairStyle === 'braid' || appearance.hairStyle === 'ponytail') && (
        <ellipse cx="62" cy="56" rx="33" ry="29" fill={appearance.hairColor} stroke="#342720" strokeWidth="2.5" />
      )}
      {appearance.hairStyle === 'braid' && (
        <>
          <path d="M36 58 Q28 84 36 102" stroke={appearance.hairColor} strokeWidth="10" strokeLinecap="round" fill="none" />
          <path d="M88 58 Q96 84 88 102" stroke={appearance.hairColor} strokeWidth="10" strokeLinecap="round" fill="none" />
          {appearance.outfitStyle === 'jacket' && (
            <>
              <rect x="38" y="78" width="17" height="40" rx="6" fill={appearance.trouserColor} stroke="#342720" strokeWidth="2.2" />
              <rect x="69" y="78" width="17" height="40" rx="6" fill={appearance.trouserColor} stroke="#342720" strokeWidth="2.2" />
            </>
          )}
        </>
      )}

      {/* Big expressive Cozy Grove head */}
      <ellipse cx="62" cy="51" rx="28" ry="25.5" fill={appearance.skinTone} stroke="#342720" strokeWidth="2.6" />

      {/* Layered parted bangs */}
      <path
        d="M34 50 C34 22 90 22 90 50 C79 37 68 35 62 41 C54 35 43 37 34 50 Z"
        fill={appearance.hairColor}
        stroke="#342720"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {appearance.hairStyle === 'bob' && (
        <>
          <ellipse cx="35" cy="58" rx="6.5" ry="13.5" fill={appearance.hairColor} stroke="#342720" strokeWidth="2.2" />
          <ellipse cx="89" cy="58" rx="6.5" ry="13.5" fill={appearance.hairColor} stroke="#342720" strokeWidth="2.2" />
          {appearance.outfitStyle === 'jacket' && (
            <>
              <rect x="38" y="78" width="17" height="40" rx="6" fill={appearance.trouserColor} stroke="#342720" strokeWidth="2.2" />
              <rect x="69" y="78" width="17" height="40" rx="6" fill={appearance.trouserColor} stroke="#342720" strokeWidth="2.2" />
            </>
          )}
        </>
      )}

      {/* Large glossy eyes with curved upper lashes */}
      <ellipse cx="50.5" cy="54" rx="7" ry="7.8" fill="#fffcf5" />
      <ellipse cx="73.5" cy="54" rx="7" ry="7.8" fill="#fffcf5" />
      <ellipse cx="50.5" cy="54.6" rx="5.1" ry="5.8" fill={appearance.eyeColor} />
      <ellipse cx="73.5" cy="54.6" rx="5.1" ry="5.8" fill={appearance.eyeColor} />
      <path d="M43.5 52 Q50.5 45 57.5 52" stroke="#342720" strokeWidth="3.2" fill="none" strokeLinecap="round" />
      <path d="M66.5 52 Q73.5 45 80.5 52" stroke="#342720" strokeWidth="3.2" fill="none" strokeLinecap="round" />
      <circle cx="48.8" cy="52" r="2.1" fill="#ffffff" />
      <circle cx="71.8" cy="52" r="2.1" fill="#ffffff" />
      {/* Rosy blush & tiny sweet smile */}
      <ellipse cx="42" cy="62" rx="5.5" ry="3.2" fill="#e89496" opacity="0.48" />
      <ellipse cx="82" cy="62" rx="5.5" ry="3.2" fill="#e89496" opacity="0.48" />
      <path d="M58 63.5 Q62 67.5 66 63.5" stroke="#342720" strokeWidth="2.2" fill="none" strokeLinecap="round" />

      {/* Accessories */}
      {appearance.accessory === 'glasses' && (
        <g stroke="#6b4e34" strokeWidth="2.2" fill="none">
          <circle cx="50.5" cy="54" r="9.5" />
          <circle cx="73.5" cy="54" r="9.5" />
          <path d="M60 54h4" />
        </g>
      )}
      {appearance.accessory === 'scarf' && (
        <rect x="41" y="75" width="42" height="10" rx="5" fill="#e58d7e" stroke="#342720" strokeWidth="2.2" />
      )}
      {appearance.accessory === 'satchel' && (
        <path d="M40 80 L84 114" stroke="#7d563c" strokeWidth="5.5" strokeLinecap="round" />
      )}

      {/* Hats */}
      {appearance.hat === 'straw' && (
        <g>
          <ellipse cx="62" cy="30" rx="37" ry="9.5" fill="#f0d592" stroke="#342720" strokeWidth="2.5" />
          <path d="M41 29 C41 11 83 11 83 29 Z" fill="#f0d592" stroke="#342720" strokeWidth="2.5" />
          <rect x="42" y="23.5" width="40" height="5" fill="#e58d7e" />
        </g>
      )}
      {appearance.hat === 'beret' && (
        <ellipse cx="59" cy="24" rx="28" ry="11.5" transform="rotate(-8 59 24)" fill="#cf7f88" stroke="#342720" strokeWidth="2.5" />
      )}
      {appearance.hat === 'daisy' && (
        <g transform="translate(82, 31)">
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse
              key={deg}
              cx={Math.cos((deg * Math.PI) / 180) * 6.2}
              cy={Math.sin((deg * Math.PI) / 180) * 6.2}
              rx="3.9"
              ry="2.9"
              fill="#fff9eb"
              stroke="#342720"
              strokeWidth="1.2"
            />
          ))}
          <circle cx="0" cy="0" r="3.7" fill="#f2be49" stroke="#342720" strokeWidth="1.2" />
        </g>
      )}
      {appearance.hat === 'bandana' && (
        <rect x="35" y="26" width="54" height="10.5" rx="5" fill="#6cc4a9" stroke="#342720" strokeWidth="2.2" />
      )}
      {appearance.hat === 'beanie' && (
        <g>
          <path d="M35 34 C37 14 87 14 89 34 Z" fill="#e58d7e" stroke="#342720" strokeWidth="2.4" />
          <rect x="34" y="30" width="56" height="8.5" rx="4" fill="#fff4df" stroke="#342720" strokeWidth="2.1" />
          <circle cx="62" cy="14" r="5" fill="#fff4df" stroke="#342720" strokeWidth="1.8" />
        </g>
      )}
    </svg>
  );
}

/**
 * Cohesive big-eyed hand-inked villager NPC portrait frame.
 */
export function NpcPortrait({ npc, size = 84 }: { npc: NpcDef; size?: number }) {
  return (
    <svg
      viewBox="0 0 96 96"
      style={{ width: size, height: size }}
      className="rounded-2xl border-2 border-[#8a755e] shrink-0 shadow-sm bg-[#fbf3df]"
      aria-label={npc.name}
    >
      <circle cx="48" cy="50" r="38" fill={npc.accentColor} opacity="0.28" />
      <rect x="20" y="64" width="56" height="34" rx="18" fill={npc.outfitColor} stroke="#342720" strokeWidth="2.6" />
      <ellipse cx="48" cy="43" rx="23" ry="20.5" fill={npc.skinTone} stroke="#342720" strokeWidth="2.6" />
      <path d="M24 41 C25 16 71 16 72 41 C63 29 33 29 24 41 Z" fill={npc.hairColor} stroke="#342720" strokeWidth="2.4" strokeLinejoin="round" />
      {/* Expressive glossy eyes */}
      <ellipse cx="39" cy="45" rx="4.5" ry="5" fill="#fffcf5" />
      <ellipse cx="57" cy="45" rx="4.5" ry="5" fill="#fffcf5" />
      <circle cx="39" cy="45.5" r="3.1" fill="#4a382e" />
      <circle cx="57" cy="45.5" r="3.1" fill="#4a382e" />
      <circle cx="38" cy="44" r="1.2" fill="#ffffff" />
      <circle cx="56" cy="44" r="1.2" fill="#ffffff" />
      <ellipse cx="32" cy="51.5" rx="4.4" ry="2.4" fill="#e89496" opacity="0.5" />
      <ellipse cx="64" cy="51.5" rx="4.4" ry="2.4" fill="#e89496" opacity="0.5" />
      <path d="M44 53.5 Q48 57 52 53.5" stroke="#342720" strokeWidth="2.1" fill="none" strokeLinecap="round" />
    </svg>
  );
}
