import {
  AnimalSpecies,
  CharacterAppearance,
  PetSpecies,
  VehicleKind,
} from '../types';
import {
  makeCanvas,
  SKETCH_INK,
  strokeSketch,
  traceWobblyEllipse,
  traceWobblyPoly,
  traceWobblyRect,
} from './inkPrimitives';

export function drawCharacterSprite(
  appearance: CharacterAppearance,
  opts: {
    walkPhase?: number;
    facing?: 'down' | 'up' | 'left' | 'right';
    holdingTorch?: boolean;
    isKid?: boolean;
    swing?: number;
  },
): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(68, 84);
  const bob = Math.abs(Math.sin(opts.walkPhase ?? 0)) * 3;
  const legSwing = Math.sin(opts.walkPhase ?? 0) * 5;
  const facing = opts.facing ?? 'down';
  const scale = opts.isKid ? 0.82 : 1.0;
  const swingOff = (opts.swing ?? 0) * 10;

  // Foot anchor is at (34, 74)
  ctx.fillStyle = 'rgba(45,33,27,0.22)';
  traceWobblyEllipse(ctx, 34, 74, 15 * scale, 5.2 * scale, 0.06, 9, 12);
  ctx.fill();

  ctx.save();
  ctx.translate(34, 74);
  ctx.scale(scale, scale);
  ctx.translate(-34, -74 - bob);

  // Legs & boots
  ctx.fillStyle = appearance.trouserColor;
  traceWobblyRect(ctx, 25, 58 + legSwing * 0.4, 7.5, 12, 0.6, 1);
  ctx.fill();
  strokeSketch(ctx, SKETCH_INK, 1.8, false);
  traceWobblyRect(ctx, 35.5, 58 - legSwing * 0.4, 7.5, 12, 0.6, 2);
  ctx.fill();
  strokeSketch(ctx, SKETCH_INK, 1.8, false);
  ctx.fillStyle = appearance.shoeColor;
  traceWobblyEllipse(ctx, 28.5, 70 + legSwing * 0.4, 5.5, 3.3, 0.06, 3, 10);
  ctx.fill();
  strokeSketch(ctx, SKETCH_INK, 1.6, false);
  traceWobblyEllipse(ctx, 39.5, 70 - legSwing * 0.4, 5.5, 3.3, 0.06, 4, 10);
  ctx.fill();
  strokeSketch(ctx, SKETCH_INK, 1.6, false);

  // Outfit / Dress / Overalls / Jacket
  if (appearance.outfitStyle === 'dress') {
    ctx.fillStyle = appearance.trouserColor;
    traceWobblyPoly(
      ctx,
      [
        [23, 43],
        [45, 43],
        [50, 62],
        [18, 62],
      ],
      1.1,
      14,
    );
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.9, false);
  } else {
    ctx.fillStyle = appearance.shirtColor;
    ctx.beginPath();
    ctx.roundRect(21, 42, 26, 19, 8);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.9, false);
    if (appearance.outfitStyle === 'overalls') {
      ctx.fillStyle = appearance.trouserColor;
      ctx.beginPath();
      ctx.roundRect(23, 49, 22, 12, 4);
      ctx.fill();
      ctx.fillRect(25, 43, 4.5, 8);
      ctx.fillRect(38.5, 43, 4.5, 8);
      strokeSketch(ctx, SKETCH_INK, 1.5, false);
    } else if (appearance.outfitStyle === 'jacket') {
      ctx.fillStyle = appearance.trouserColor;
      ctx.fillRect(21, 42, 9, 18);
      ctx.fillRect(38, 42, 9, 18);
      strokeSketch(ctx, SKETCH_INK, 1.4, false);
    }
  }

  // Arms (animated walk + tool swing)
  const armSwing = -legSwing * 0.45;
  ctx.fillStyle = appearance.shirtColor;
  ctx.beginPath();
  ctx.ellipse(18, 50 + armSwing, 4.5, 7.5, 0.25, 0, Math.PI * 2);
  ctx.ellipse(50, 50 - armSwing - swingOff, 4.5, 7.5, -0.25 - (opts.swing ?? 0) * 0.6, 0, Math.PI * 2);
  ctx.fill();
  strokeSketch(ctx, SKETCH_INK, 1.7, false);

  // Held glowing Fire Torch!
  if (opts.holdingTorch) {
    ctx.fillStyle = '#8b5e3c';
    ctx.fillRect(50, 34, 4.2, 20);
    strokeSketch(ctx, SKETCH_INK, 1.3, false);
    ctx.fillStyle = '#ff984d';
    ctx.beginPath();
    ctx.moveTo(52, 22);
    ctx.quadraticCurveTo(58, 30, 55, 36);
    ctx.lineTo(49, 36);
    ctx.quadraticCurveTo(46, 30, 52, 22);
    ctx.fill();
    ctx.fillStyle = '#ffe585';
    ctx.beginPath();
    ctx.arc(52, 31, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Back hair or full rear hair crown when facing up!
  ctx.fillStyle = appearance.hairColor;
  if (facing === 'up') {
    traceWobblyEllipse(ctx, 34, 29, 18.2, 16.5, 0.05, 19, 16);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 2.0, false);
  } else {
    if (appearance.hairStyle === 'wavy' || appearance.hairStyle === 'braid' || appearance.hairStyle === 'bob') {
      traceWobblyEllipse(ctx, 18, 32, 5.5, 11, 0.12, 22, 10);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.7, false);
      traceWobblyEllipse(ctx, 50, 32, 5.5, 11, 0.12, 23, 10);
      ctx.fill();
      strokeSketch(ctx, SKETCH_INK, 1.7, false);
    }

    // Head
    ctx.fillStyle = appearance.skinTone;
    traceWobblyEllipse(ctx, 34, 27, 17, 15.5, 0.04, 15, 16);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 2.1, true);

    // Hair crown
    ctx.fillStyle = appearance.hairColor;
    ctx.beginPath();
    ctx.arc(34, 22.5, 17.2, Math.PI * 0.98, Math.PI * 2.02, false);
    ctx.quadraticCurveTo(40, 17, 34, 20.5);
    ctx.quadraticCurveTo(27, 17, 17, 22.5);
    ctx.closePath();
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 2.0, false);
  }

  if (facing !== 'up') {
    const eo = facing === 'left' ? -3.5 : facing === 'right' ? 3.5 : 0;
    ctx.fillStyle = '#fffcf5';
    ctx.beginPath();
    ctx.ellipse(27.5 + eo, 28.5, 4.3, 4.8, 0, 0, Math.PI * 2);
    ctx.ellipse(40.5 + eo, 28.5, 4.3, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = appearance.eyeColor;
    ctx.beginPath();
    ctx.ellipse(27.5 + eo, 28.8, 3.2, 3.6, 0, 0, Math.PI * 2);
    ctx.ellipse(40.5 + eo, 28.8, 3.2, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = SKETCH_INK;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(27.5 + eo, 28.5, 4.3, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(40.5 + eo, 28.5, 4.3, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(26.4 + eo, 27.4, 1.3, 0, Math.PI * 2);
    ctx.arc(39.4 + eo, 27.4, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(232, 132, 136, 0.45)';
    ctx.beginPath();
    ctx.ellipse(22.5 + eo, 33.2, 3.6, 2.0, 0, 0, Math.PI * 2);
    ctx.ellipse(45.5 + eo, 33.2, 3.6, 2.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = SKETCH_INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(34 + eo, 33.4, 2.6, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }

  if (appearance.accessory === 'scarf') {
    ctx.fillStyle = '#e58f80';
    ctx.beginPath();
    ctx.roundRect(23, 41, 22, 6.5, 3);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.5, false);
  } else if (appearance.accessory === 'glasses' && facing !== 'up') {
    ctx.strokeStyle = '#6b4e34';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(27.5, 28.5, 5.8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(40.5, 28.5, 5.8, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (appearance.hat === 'straw') {
    ctx.fillStyle = '#efd28d';
    traceWobblyEllipse(ctx, 34, 16, 23, 6.2, 0.05, 61, 14);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.9, false);
    ctx.beginPath();
    ctx.arc(34, 15, 12, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.9, false);
    ctx.fillStyle = '#e58f80';
    ctx.fillRect(23, 12, 22, 3.5);
  } else if (appearance.hat === 'beret') {
    ctx.fillStyle = '#d4828b';
    traceWobblyEllipse(ctx, 33, 12, 16, 7, 0.08, 62, 12);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.8, false);
  } else if (appearance.hat === 'beanie') {
    ctx.fillStyle = '#67bfa4';
    ctx.beginPath();
    ctx.arc(34, 17, 15.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.8, false);
    ctx.fillStyle = '#fff9ec';
    ctx.beginPath();
    ctx.arc(34, 4, 4.5, 0, Math.PI * 2);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.4, false);
  } else if (appearance.hat === 'daisy') {
    ctx.fillStyle = '#fff9eb';
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      ctx.beginPath();
      ctx.arc(45 + Math.cos(a) * 3.8, 15 + Math.sin(a) * 3.8, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f2be49';
    ctx.beginPath();
    ctx.arc(45, 15, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (appearance.hat === 'bandana') {
    ctx.fillStyle = '#6db8a8';
    ctx.beginPath();
    ctx.roundRect(18, 13, 32, 6.5, 3);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.7, false);
  }

  ctx.restore();
  return c;
}

export function drawPetSprite(species: PetSpecies, coat: string, accent: string): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(44, 42);
  ctx.fillStyle = 'rgba(45,33,27,0.2)';
  traceWobblyEllipse(ctx, 22, 36, 11.5, 4, 0.08, 9, 10);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  if (species === 'cat') {
    ctx.moveTo(11, 24);
    ctx.quadraticCurveTo(4, 13, 12, 9);
  } else {
    ctx.moveTo(11, 24);
    ctx.quadraticCurveTo(7, 16, 13, 15);
  }
  ctx.stroke();

  ctx.fillStyle = coat;
  traceWobblyEllipse(ctx, 21, 26, 10.5, 8, 0.1, 14, 12);
  ctx.fill();
  strokeSketch(ctx, SKETCH_INK, 1.8, false);
  traceWobblyEllipse(ctx, 28, 16, 9, 8.2, 0.06, 15, 12);
  ctx.fill();
  strokeSketch(ctx, SKETCH_INK, 1.8, false);

  ctx.fillStyle = accent;
  if (species === 'cat') {
    ctx.beginPath();
    ctx.moveTo(21, 11);
    ctx.lineTo(23, 3.5);
    ctx.lineTo(26.5, 9.5);
    ctx.moveTo(29.5, 9.5);
    ctx.lineTo(33.5, 3.5);
    ctx.lineTo(34.5, 11);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.6, false);
  } else {
    traceWobblyEllipse(ctx, 20.5, 16, 3.2, 6.2, 0.1, 16, 8);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.5, false);
    traceWobblyEllipse(ctx, 35.5, 16, 3.2, 6.2, 0.1, 17, 8);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.5, false);
  }
  ctx.fillStyle = '#e58178';
  ctx.fillRect(22, 21, 11, 3.2);
  ctx.fillStyle = SKETCH_INK;
  ctx.beginPath();
  ctx.arc(25.5, 16, 1.7, 0, Math.PI * 2);
  ctx.arc(31, 16, 1.7, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

export function drawFarmAnimalSprite(species: AnimalSpecies, color: string): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(52, 48);
  ctx.fillStyle = 'rgba(45,33,27,0.2)';
  traceWobblyEllipse(ctx, 26, 41, 14, 5, 0.08, species.length, 10);
  ctx.fill();

  if (species === 'chicken' || species === 'duck') {
    ctx.fillStyle = color;
    traceWobblyEllipse(ctx, 25, 28, 12.5, 10.5, 0.1, 11, 12);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.9, false);
    traceWobblyEllipse(ctx, 32, 18, 7.5, 7, 0.08, 12, 12);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.8, false);
    ctx.fillStyle = species === 'duck' ? '#e8a246' : '#e08d42';
    ctx.beginPath();
    ctx.moveTo(38, 17);
    ctx.lineTo(44, 19);
    ctx.lineTo(38, 21);
    ctx.closePath();
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.4, false);
    ctx.fillStyle = SKETCH_INK;
    ctx.beginPath();
    ctx.arc(34, 17, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = color;
    traceWobblyEllipse(ctx, 24, 26, 15.5, 11.5, 0.1, 31, 14);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.9, false);
    if (species === 'cow') {
      ctx.fillStyle = '#755848';
      traceWobblyEllipse(ctx, 17, 23, 5.5, 4.2, 0.14, 32, 8);
      ctx.fill();
    }
    ctx.fillStyle = species === 'sheep' ? '#e8dfd1' : color;
    traceWobblyEllipse(ctx, 36, 20, 9, 8.5, 0.08, 33, 12);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.9, false);
    ctx.fillStyle = species === 'pig' ? '#df9f9e' : '#7a5c46';
    [15, 21, 27, 33].forEach((lx) => ctx.fillRect(lx, 34, 4, 7));
    ctx.fillStyle = SKETCH_INK;
    ctx.beginPath();
    ctx.arc(37, 18, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

export function drawSmallWildlifeSprite(
  kind: 'frog' | 'rabbit' | 'squirrel' | 'fox' | 'bird',
): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(36, 34);
  ctx.fillStyle = 'rgba(45,33,27,0.18)';
  ctx.beginPath();
  ctx.ellipse(18, 28, 9, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  if (kind === 'frog') {
    ctx.fillStyle = '#75b564';
    traceWobblyEllipse(ctx, 18, 22, 8.5, 6.2, 0.1, 3, 10);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.5, false);
    ctx.fillStyle = '#a3d98e';
    ctx.beginPath();
    ctx.arc(15, 16, 3, 0, Math.PI * 2);
    ctx.arc(21, 16, 3, 0, Math.PI * 2);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.2, false);
    ctx.fillStyle = SKETCH_INK;
    ctx.beginPath();
    ctx.arc(15, 16, 1.3, 0, Math.PI * 2);
    ctx.arc(21, 16, 1.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'rabbit') {
    ctx.fillStyle = '#f5ede2';
    traceWobblyEllipse(ctx, 17, 22, 8, 6.5, 0.08, 4, 10);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.5, false);
    ctx.beginPath();
    ctx.ellipse(18, 9, 2.2, 6, -0.2, 0, Math.PI * 2);
    ctx.ellipse(22, 9, 2.2, 6, 0.2, 0, Math.PI * 2);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.4, false);
  } else if (kind === 'squirrel') {
    ctx.fillStyle = '#b86c42';
    ctx.beginPath();
    ctx.ellipse(10, 18, 5, 8, -0.4, 0, Math.PI * 2);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.4, false);
    traceWobblyEllipse(ctx, 19, 22, 7, 5.5, 0.08, 5, 10);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.5, false);
  } else if (kind === 'fox') {
    ctx.fillStyle = '#db7b4c';
    ctx.beginPath();
    ctx.ellipse(8, 22, 6, 3.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.4, false);
    traceWobblyEllipse(ctx, 19, 22, 9.5, 6.5, 0.08, 6, 10);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.6, false);
    ctx.fillStyle = '#fff6e4';
    ctx.beginPath();
    ctx.arc(5, 22, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Perched robin bird
    ctx.fillStyle = '#e58d7e';
    traceWobblyEllipse(ctx, 18, 20, 7, 5.5, 0.08, 7, 10);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.4, false);
    ctx.fillStyle = '#f5ecd8';
    ctx.beginPath();
    ctx.arc(23, 16, 4, 0, Math.PI * 2);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.3, false);
  }
  return c;
}

/**
 * 1950s-1980s Retro Vehicles: Classic Sedan, Vintage Pickup Truck, 1970s Motorcycle & Bicycle.
 */
export function drawRetroVehicleSprite(
  kind: VehicleKind,
  color: string,
  accent: string,
  headlightsOn: boolean,
): HTMLCanvasElement {
  const isFourWheel = kind === 'sedan_50s' || kind === 'pickup_60s';
  const [c, ctx] = makeCanvas(isFourWheel ? 116 : 64, isFourWheel ? 68 : 54);

  if (kind === 'bicycle') {
    ctx.fillStyle = 'rgba(45,33,27,0.18)';
    ctx.beginPath();
    ctx.ellipse(32, 46, 22, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = SKETCH_INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(17, 36, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(47, 36, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(17, 36);
    ctx.lineTo(31, 36);
    ctx.lineTo(40, 24);
    ctx.lineTo(24, 24);
    ctx.closePath();
    ctx.moveTo(47, 36);
    ctx.lineTo(40, 19);
    ctx.stroke();
    ctx.fillStyle = accent;
    traceWobblyRect(ctx, 41, 20, 10, 8, 0.5, 11);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.3, false);
    return c;
  }

  if (kind === 'moto_70s') {
    ctx.fillStyle = 'rgba(45,33,27,0.2)';
    ctx.beginPath();
    ctx.ellipse(32, 46, 24, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#383432';
    ctx.beginPath();
    ctx.arc(16, 36, 9.5, 0, Math.PI * 2);
    ctx.arc(48, 36, 9.5, 0, Math.PI * 2);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.8, false);
    ctx.fillStyle = color;
    traceWobblyPoly(ctx, [[16, 30], [28, 22], [44, 22], [50, 32], [18, 35]], 0.9, 13);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.8, false);
    ctx.fillStyle = headlightsOn ? '#fff2a6' : '#e6e0d4';
    ctx.beginPath();
    ctx.arc(51, 25, 4.2, 0, Math.PI * 2);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.3, false);
    return c;
  }

  // 1957 Sedan or 1968 Pickup Truck
  ctx.fillStyle = 'rgba(45,33,27,0.22)';
  traceWobblyEllipse(ctx, 58, 56, 48, 9, 0.05, 8, 14);
  ctx.fill();

  // Body
  ctx.fillStyle = color;
  if (kind === 'sedan_50s') {
    ctx.beginPath();
    ctx.roundRect(10, 26, 96, 24, [14, 18, 8, 8]);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 2.2, true);
    // Curved 1950s cabin top
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(26, 10, 56, 20, [14, 16, 2, 2]);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 2.0, false);
  } else {
    // 1968 Farm Pickup
    ctx.beginPath();
    ctx.roundRect(10, 26, 96, 24, [6, 14, 8, 8]);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 2.2, true);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(54, 11, 32, 18, [8, 12, 2, 2]);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 2.0, false);
    // Wooden pickup bed crate
    ctx.fillStyle = '#c49566';
    traceWobblyRect(ctx, 16, 18, 32, 11, 0.8, 17);
    ctx.fill();
    strokeSketch(ctx, SKETCH_INK, 1.5, false);
  }

  // Windows
  ctx.fillStyle = '#c9e4ee';
  ctx.beginPath();
  ctx.roundRect(kind === 'sedan_50s' ? 32 : 59, 14, kind === 'sedan_50s' ? 42 : 22, 12, 4);
  ctx.fill();
  strokeSketch(ctx, SKETCH_INK, 1.5, false);

  // Chrome bumper & round vintage headlight
  ctx.fillStyle = '#e8e4dc';
  ctx.fillRect(102, 40, 8, 6);
  strokeSketch(ctx, SKETCH_INK, 1.4, false);
  ctx.fillStyle = headlightsOn ? '#fff29c' : '#f7edd2';
  ctx.beginPath();
  ctx.arc(104, 33, 4.5, 0, Math.PI * 2);
  ctx.fill();
  strokeSketch(ctx, SKETCH_INK, 1.4, false);

  // Whitewall vintage tires!
  [28, 88].forEach((wx) => {
    ctx.fillStyle = '#332c28';
    ctx.beginPath();
    ctx.arc(wx, 51, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8f2e4';
    ctx.beginPath();
    ctx.arc(wx, 51, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9c2b8';
    ctx.beginPath();
    ctx.arc(wx, 51, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });

  return c;
}
