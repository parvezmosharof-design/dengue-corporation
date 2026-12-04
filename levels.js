/**
 * Centralized configuration for all 5 photorealistic-stylized Dhaka scenes,
 * upgrade shop tiers, unlockable mosquito skins, and Endless Survival settings.
 */
export const LEVEL_CONFIGS = [
  {
    id: 1,
    theme: 'rooftop_dusk',
    label: '01 — Dhaka Sunset Rooftop & Lush Trees (Easy)',
    shortName: 'Dhaka Sunset Rooftop',
    difficulty: 'Easy',
    timer: 210, // 3:30
    bitesToFill: 2,
    requiredBreedingSpots: 1,
    totalPots: 3,
    rain: false,
    godRays: true,
    bounds: { minX: -21.0, maxX: 21.0, minZ: -17.0, maxZ: 17.0, ceilingY: 11.5, isIndoor: false },
    sky: {
      horizon: 0xe67a3e,
      mid: 0x85455d,
      zenith: 0x191836,
      groundHaze: 0x563234,
      fogColor: 0x87514e,
      fogDensity: 0.0078,
      sunColor: 0xffb366,
      sunIntensity: 2.3,
      sunDir: [-0.62, 0.24, -0.74],
      hemiSky: 0x8aa4cc,
      hemiGround: 0x4d3522,
      hemiIntensity: 0.88,
      fillColor: 0x6f84ba,
      fillIntensity: 0.42,
      exposure: 1.05,
      windowIntensity: 1.4,
      showSun: true
    },
    wind: { gustStrength: 0, gustInterval: 99, gustDuration: 0, ambientBreeze: 0.38 },
    coils: { count: 1, radiusBottom: 1.05, radiusTop: 1.85, height: 3.1, dps: 7 },
    humans: [
      {
        role: 'uncle',
        name: 'Uncle',
        startX: 4,
        startZ: -3,
        shirtHex: '#415d4d',
        walkSpeed: 1.15,
        investigateSpeed: 1.6,
        alertRadius: 3.4,
        awarenessConeCos: 0.35,
        swatRange: 2.25,
        windupDuration: 1.8,
        racketHitRadius: 0.82,
        bodyHitRadius: 1.15,
        checkCooldown: 30,
        distractChance: 0.58,
        hasFlashlight: false,
        hasHandFan: false,
        sleeping: false
      }
    ]
  },
  {
    id: 2,
    theme: 'fuchka_street',
    label: '02 — Footpath Fuchka Cart & Green CNG (Normal)',
    shortName: 'Fuchka Cart & Green CNG',
    difficulty: 'Normal',
    timer: 195, // 3:15
    bitesToFill: 2,
    requiredBreedingSpots: 2,
    totalPots: 4,
    rain: false,
    godRays: true,
    bounds: { minX: -21.0, maxX: 21.0, minZ: -17.0, maxZ: 17.0, ceilingY: 11.5, isIndoor: false },
    sky: {
      horizon: 0xdd6d39,
      mid: 0x743c57,
      zenith: 0x171734,
      groundHaze: 0x4f2e32,
      fogColor: 0x7c4c4b,
      fogDensity: 0.0082,
      sunColor: 0xffb366,
      sunIntensity: 2.3,
      sunDir: [-0.62, 0.22, -0.75],
      hemiSky: 0x8aa4cc,
      hemiGround: 0x4d3522,
      hemiIntensity: 0.86,
      fillColor: 0x677db5,
      fillIntensity: 0.42,
      exposure: 1.05,
      windowIntensity: 1.65,
      showSun: true
    },
    wind: { gustStrength: 0, gustInterval: 99, gustDuration: 0, ambientBreeze: 0.45 },
    coils: { count: 2, radiusBottom: 1.35, radiusTop: 2.4, height: 3.8, dps: 12 },
    humans: [
      {
        role: 'uncle',
        name: 'Uncle',
        startX: 3.5,
        startZ: -1.5,
        shirtHex: '#435869',
        walkSpeed: 1.55,
        investigateSpeed: 2.2,
        alertRadius: 4.5,
        awarenessConeCos: 0.15,
        swatRange: 2.6,
        windupDuration: 1.25,
        racketHitRadius: 0.96,
        bodyHitRadius: 1.32,
        checkCooldown: 24,
        distractChance: 0.3,
        hasFlashlight: false,
        hasHandFan: false,
        sleeping: false
      }
    ]
  },
  {
    id: 3,
    theme: 'loadshedding_park',
    label: '03 — Load-Shedding Park Walkway & Generator (Medium)',
    shortName: 'Park Walkway & Generator',
    difficulty: 'Medium',
    timer: 180, // 3:00
    bitesToFill: 3,
    requiredBreedingSpots: 3,
    totalPots: 5,
    rain: false,
    godRays: true,
    bounds: { minX: -21.0, maxX: 21.0, minZ: -17.0, maxZ: 17.0, ceilingY: 11.5, isIndoor: false },
    sky: {
      horizon: 0xd96e32,
      mid: 0x6b3a44,
      zenith: 0x16192c,
      groundHaze: 0x442d22,
      fogColor: 0x704835,
      fogDensity: 0.0092,
      sunColor: 0xffb366,
      sunIntensity: 2.1,
      sunDir: [-0.66, 0.19, -0.72],
      hemiSky: 0x8aa4cc,
      hemiGround: 0x4d3522,
      hemiIntensity: 0.8,
      fillColor: 0x5c72a6,
      fillIntensity: 0.36,
      exposure: 1.04,
      windowIntensity: 2.4,
      showSun: true
    },
    wind: { gustStrength: 0, gustInterval: 99, gustDuration: 0, ambientBreeze: 0.55 },
    coils: { count: 2, radiusBottom: 1.3, radiusTop: 2.35, height: 3.6, dps: 13 },
    humans: [
      {
        role: 'uncle',
        name: 'Uncle',
        startX: 4.5,
        startZ: -2.0,
        shirtHex: '#374854',
        walkSpeed: 1.65,
        investigateSpeed: 2.35,
        alertRadius: 4.8,
        awarenessConeCos: 0.08,
        swatRange: 2.75,
        windupDuration: 1.1,
        racketHitRadius: 1.0,
        bodyHitRadius: 1.35,
        checkCooldown: 22,
        distractChance: 0.16,
        hasFlashlight: true,
        hasHandFan: false,
        sleeping: false
      }
    ]
  },
  {
    id: 4,
    theme: 'biriyani_goli',
    label: '04 — Old Dhaka Haji Nanna Biriyani Goli (Hard)',
    shortName: 'Haji Nanna Biriyani Goli',
    difficulty: 'Hard',
    timer: 165, // 2:45
    bitesToFill: 3,
    requiredBreedingSpots: 3,
    totalPots: 5,
    rain: false,
    godRays: true,
    bounds: { minX: -21.0, maxX: 21.0, minZ: -17.0, maxZ: 17.0, ceilingY: 11.5, isIndoor: false },
    sky: {
      horizon: 0xb85235,
      mid: 0x562b46,
      zenith: 0x111226,
      groundHaze: 0x3b2226,
      fogColor: 0x5e3838,
      fogDensity: 0.0088,
      sunColor: 0xffb366,
      sunIntensity: 1.95,
      sunDir: [-0.6, 0.2, -0.77],
      hemiSky: 0x8aa4cc,
      hemiGround: 0x4d3522,
      hemiIntensity: 0.82,
      fillColor: 0x5f74ad,
      fillIntensity: 0.4,
      exposure: 1.04,
      windowIntensity: 2.5,
      showSun: true
    },
    wind: { gustStrength: 0, gustInterval: 99, gustDuration: 0, ambientBreeze: 0.4 },
    coils: { count: 2, radiusBottom: 1.4, radiusTop: 2.5, height: 3.9, dps: 14 },
    humans: [
      {
        role: 'uncle',
        name: 'Uncle',
        startX: 4.5,
        startZ: -2.0,
        shirtHex: '#2f4b6e',
        walkSpeed: 1.85,
        investigateSpeed: 2.55,
        alertRadius: 5.2,
        awarenessConeCos: 0.05,
        swatRange: 2.85,
        windupDuration: 1.0,
        racketHitRadius: 1.08,
        bodyHitRadius: 1.42,
        checkCooldown: 19,
        distractChance: 0.14,
        hasFlashlight: false,
        hasHandFan: false,
        sleeping: false
      },
      {
        role: 'aunty',
        name: 'Aunty',
        startX: -5.5,
        startZ: 3.5,
        shirtHex: '#8b2c4e',
        sareeTrimHex: '#d6a354',
        walkSpeed: 1.55,
        investigateSpeed: 2.15,
        alertRadius: 4.2,
        awarenessConeCos: 0.2,
        swatRange: 2.2,
        windupDuration: 1.0,
        racketHitRadius: 0.9,
        bodyHitRadius: 1.2,
        checkCooldown: 12,
        distractChance: 0.12,
        hasFlashlight: false,
        hasHandFan: false,
        sleeping: false
      }
    ]
  },
  {
    id: 5,
    theme: 'farmgate_metro',
    label: '05 — Farmgate Metro Rail & Rainy Overbridge (Boss · Expert)',
    shortName: 'Farmgate Metro Boss',
    difficulty: 'Expert',
    timer: 150, // 2:30
    bitesToFill: 3,
    requiredBreedingSpots: 4,
    totalPots: 6,
    rain: true,
    godRays: true,
    bounds: { minX: -21.0, maxX: 21.0, minZ: -17.0, maxZ: 17.0, ceilingY: 11.5, isIndoor: false },
    sky: {
      horizon: 0xb55331,
      mid: 0x4f2c3f,
      zenith: 0x111221,
      groundHaze: 0x332024,
      fogColor: 0x523134,
      fogDensity: 0.0098,
      sunColor: 0xffb366,
      sunIntensity: 1.9,
      sunDir: [-0.55, 0.18, -0.81],
      hemiSky: 0x8aa4cc,
      hemiGround: 0x4d3522,
      hemiIntensity: 0.85,
      fillColor: 0x5a6ea3,
      fillIntensity: 0.44,
      exposure: 1.05,
      windowIntensity: 2.4,
      showSun: true
    },
    wind: { gustStrength: 4.5, gustInterval: 7.2, gustDuration: 3.1, ambientBreeze: 1.25 },
    coils: { count: 4, radiusBottom: 1.65, radiusTop: 3.05, height: 4.5, dps: 17 },
    humans: [
      {
        role: 'uncle',
        name: 'Uncle',
        startX: 4,
        startZ: -3,
        shirtHex: '#2e4037',
        walkSpeed: 2.25,
        investigateSpeed: 3.15,
        alertRadius: 7.2,
        awarenessConeCos: -0.25,
        swatRange: 3.35,
        windupDuration: 0.9,
        racketHitRadius: 1.32,
        bodyHitRadius: 1.75,
        checkCooldown: 16,
        distractChance: 0.04,
        hasFlashlight: false,
        hasHandFan: false,
        sleeping: false
      }
    ]
  }
];

export const UPGRADE_CATALOG = [
  {
    id: 'stealth',
    name: 'Stealth Wings',
    desc: 'Shrinks human hearing radius (-10%/tier) & softens buzz.',
    maxLevel: 3,
    costs: [45, 95, 165]
  },
  {
    id: 'mask',
    name: 'Coil Filter Mask',
    desc: 'Reduces mosquito coil smoke DPS (-18%/tier).',
    maxLevel: 3,
    costs: [40, 85, 150]
  },
  {
    id: 'proboscis',
    name: 'Super Proboscis',
    desc: 'Cuts one-tap bite duration from 0.80s down to 0.40s.',
    maxLevel: 3,
    costs: [60, 120, 210]
  },
  {
    id: 'stamina',
    name: 'Turbo Stamina',
    desc: 'Reduces flight/dash energy drain (-12%/tier) & boosts recharge.',
    maxLevel: 3,
    costs: [50, 105, 180]
  }
];

export const SKIN_CATALOG = [
  { id: 'classic', name: 'Classic Dhaka Aedes', cost: 0, desc: 'Iconic black & white striped urban terror.' },
  { id: 'golden', name: 'Golden Dengue Boss', cost: 150, desc: 'Metallic gold chitin with warm sunset shimmer.' },
  { id: 'cyber', name: 'Neon Cyber-Mosquito', cost: 300, desc: 'Glowing cyan & magenta veins that bloom at night.' },
  { id: 'shadow', name: 'Shadow Ninja', cost: 450, desc: 'Matte obsidian stealth carapace with crimson eyes.' }
];

export function getLevelConfig(levelId) {
  const idx = Math.max(0, Math.min(LEVEL_CONFIGS.length - 1, Number(levelId) - 1));
  return LEVEL_CONFIGS[idx];
}
