import { Season, Weather } from '../types';

export interface SeasonPalette {
  paper: string;
  washWarm: string;
  washSage: string;
  washAccent: string;
  forestWash: string;
  mountainWash: string;
  pathFill: string;
  roadFill: string;
  roadEdge: string;
  cobbleA: string;
  cobbleB: string;
  tuftColor: string;
  flowerA: string;
  flowerB: string;
  flowerC: string;
  treeLeaf: string;
  treeHighlight: string;
  treeShadow: string;
  pineLeaf: string;
  pineHi: string;
  waterTop: string;
  waterDeep: string;
  shore: string;
  snowCap: string | null;
}

/**
 * Cozy Grove-authentic warm golden-ochre Summer and crisp snowy Winter watercolor palettes.
 */
export function getSeasonPalette(season: Season): SeasonPalette {
  if (season === 'Winter') {
    return {
      paper: '#eef1f4',
      washWarm: 'rgba(232, 238, 246, 0.85)',
      washSage: 'rgba(205, 222, 228, 0.65)',
      washAccent: 'rgba(248, 246, 242, 0.8)',
      forestWash: 'rgba(176, 198, 208, 0.68)',
      mountainWash: 'rgba(196, 205, 218, 0.72)',
      pathFill: '#dfd2c4',
      roadFill: '#cfc5bd',
      roadEdge: '#9e9289',
      cobbleA: '#e8e3df',
      cobbleB: '#d6cfd4',
      tuftColor: 'rgba(84, 92, 108, 0.45)',
      flowerA: '#e2eef8',
      flowerB: '#e8cfd8',
      flowerC: '#fffdf9',
      treeLeaf: '#9bb5be',
      treeHighlight: '#eef5f8',
      treeShadow: '#5e7684',
      pineLeaf: '#6c8a8c',
      pineHi: '#dce8ec',
      waterTop: '#7ca7bc',
      waterDeep: '#4a6f8a',
      shore: '#e2e6ea',
      snowCap: '#fbfdff',
    };
  }

  // Summer: Authentic Cozy Grove golden-ochre & sun-washed sage watercolor ground!
  return {
    paper: '#ebd6a6',
    washWarm: 'rgba(240, 204, 132, 0.78)',
    washSage: 'rgba(176, 198, 122, 0.62)',
    washAccent: 'rgba(248, 236, 196, 0.68)',
    forestWash: 'rgba(126, 158, 102, 0.74)',
    mountainWash: 'rgba(198, 186, 162, 0.62)',
    pathFill: '#e8cbb0',
    roadFill: '#d9c6ab',
    roadEdge: '#9e8569',
    cobbleA: '#f2e0ce',
    cobbleB: '#e0c6b0',
    tuftColor: 'rgba(64, 52, 36, 0.56)',
    flowerA: '#fff6de',
    flowerB: '#ea9aab',
    flowerC: '#f5cb52',
    treeLeaf: '#98b678',
    treeHighlight: '#d9e6b2',
    treeShadow: '#52683c',
    pineLeaf: '#6c8e66',
    pineHi: '#b4cc9c',
    waterTop: '#78b8bd',
    waterDeep: '#497c90',
    shore: '#e8d7b8',
    snowCap: null,
  };
}

export function getDayNightTint(hour: number, minute: number, weather: Weather): {
  color: number;
  alpha: number;
  glowStrength: number;
  starAlpha: number;
} {
  const h = hour + minute / 60;
  let color = 0xfff4d4;
  let alpha = 0.02;
  let glowStrength = 0.08;
  let starAlpha = 0;

  if (h >= 5 && h < 7.5) {
    // Dawn rose-gold wash
    const t = (h - 5) / 2.5;
    color = 0xf4b698;
    alpha = 0.22 * (1 - t * 0.7);
    glowStrength = 0.65 * (1 - t * 0.65);
  } else if (h >= 7.5 && h < 16.5) {
    // Bright daytime
    color = 0xffffff;
    alpha = 0;
    glowStrength = 0.05;
  } else if (h >= 16.5 && h < 19.2) {
    // Warm golden Sunset
    const t = (h - 16.5) / 2.7;
    color = 0xeb8e5a;
    alpha = t * 0.26;
    glowStrength = t * 0.78;
  } else if (h >= 19.2 && h < 21.0) {
    // Twilight transition
    const t = (h - 19.2) / 1.8;
    color = 0x3b4273;
    alpha = 0.22 + t * 0.2;
    glowStrength = 0.8 + t * 0.2;
    starAlpha = t * 0.65;
  } else {
    // Painterly Cozy Grove indigo night!
    color = 0x222952;
    alpha = 0.42;
    glowStrength = 1.0;
    starAlpha = 0.9;
  }

  if (weather === 'Cloudy' || weather === 'Snowy') {
    alpha = Math.max(alpha, 0.1);
  } else if (weather === 'Rain') {
    alpha = Math.max(alpha, 0.18);
    if (h >= 7.5 && h < 16.5) color = 0x62788f;
  } else if (weather === 'Storm' || weather === 'Blizzard') {
    alpha = Math.max(alpha, 0.28);
    if (h >= 7.5 && h < 16.5) color = weather === 'Blizzard' ? 0x9aaec4 : 0x3b4560;
    glowStrength = Math.max(glowStrength, 0.55);
  }

  return { color, alpha, glowStrength, starAlpha };
}
