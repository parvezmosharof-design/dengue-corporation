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
        outfit: 'panjabi',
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
    theme: 'mess_room',
    label: '02 — Dhaka Bachelor Mess Room (Normal)',
    shortName: 'Dhaka Bachelor Mess',
    difficulty: 'Normal',
    timer: 195, // 3:15
    bitesToFill: 2,
    requiredBreedingSpots: 2,
    totalPots: 4,
    rain: false,
    godRays: false,
    bounds: { minX: -10.4, maxX: 10.4, minZ: -9.4, maxZ: 9.4, ceilingY: 7.35, isIndoor: true },
    sky: {
      daytime: false,
      horizon: 0xe68449,
      mid: 0x764865,
      zenith: 0x1a1c3a,
      groundHaze: 0x5c3934,
      fogColor: 0x453b37,
      fogDensity: 0.0022,
      sunColor: 0xffc684,
      sunIntensity: 1.35,
      sunDir: [-0.62, 0.34, -0.71],
      hemiSky: 0xdce7f5,
      hemiGround: 0x6f5e4e,
      hemiIntensity: 1.15,
      fillColor: 0x9ab0db,
      fillIntensity: 0.56,
      exposure: 1.02,
      windowIntensity: 1.6,
      showSun: true
    },
    wind: { gustStrength: 0, gustInterval: 99, gustDuration: 0, ambientBreeze: 0.25 },
    coils: { count: 1, radiusBottom: 1.0, radiusTop: 1.75, height: 2.9, dps: 10 },
    humans: [
      {
        role: 'uncle',
        name: 'Uncle',
        startX: 2.0,
        startZ: -1.5,
        outfit: 'tshirt',
        shirtHex: '#435869',
        walkSpeed: 1.5,
        investigateSpeed: 2.1,
        alertRadius: 4.5,
        awarenessConeCos: 0.15,
        swatRange: 2.55,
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
    theme: 'tong_adda',
    label: '03 — Dhaka Tong Tea Stall Adda (Medium)',
    shortName: 'Dhaka Tong Tea Stall',
    difficulty: 'Medium',
    timer: 180, // 3:00
    bitesToFill: 3,
    requiredBreedingSpots: 3,
    totalPots: 5,
    targetBloodGroup: 'O+',
    rain: false,
    godRays: false,
    bounds: { minX: -26.5, maxX: 26.5, minZ: -21.5, maxZ: 21.5, ceilingY: 16.7, isIndoor: false },
    sky: {
      daytime: false,
      horizon: 0xd98a58,
      mid: 0x525d88,
      zenith: 0x1a264d,
      groundHaze: 0x3b3848,
      fogColor: 0x3a3b52,
      fogDensity: 0.0023,
      sunColor: 0xffb36b,
      sunIntensity: 1.95,
      sunDir: [-0.62, 0.36, -0.69],
      hemiSky: 0x9db4e6,
      hemiGround: 0x735d47,
      hemiIntensity: 1.08,
      fillColor: 0xffa445,
      fillIntensity: 0.65,
      exposure: 1.02,
      windowIntensity: 0.9,
      showSun: false
    },
    wind: { gustStrength: 0, gustInterval: 20, gustDuration: 5, ambientBreeze: 0.45 },
    coils: { count: 2, radiusBottom: 1.3, radiusTop: 2.35, height: 3.6, dps: 13 },
    humans: [
      {
        role: 'uncle',
        name: 'Uncle',
        startX: 3.8,
        startZ: -0.4,
        outfit: 'office',
        bloodGroup: 'O+',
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
    theme: 'hospital_ward',
    label: '04 — Dhaka Hospital Dengue Ward (Hard)',
    shortName: 'Dhaka Dengue Ward',
    difficulty: 'Hard',
    timer: 165, // 2:45
    bitesToFill: 3,
    requiredBreedingSpots: 3,
    totalPots: 5,
    targetBloodGroup: 'B+',
    rain: false,
    godRays: false,
    bounds: { minX: -12.1, maxX: 12.1, minZ: -10.1, maxZ: 10.1, ceilingY: 7.6, isIndoor: true },
    sky: {
      daytime: false,
      horizon: 0xe89b5a,
      mid: 0x89566e,
      zenith: 0x1e2444,
      groundHaze: 0x6b4b3d,
      fogColor: 0xbac4bd,
      fogDensity: 0.0018,
      sunColor: 0xffc878,
      sunIntensity: 1.55,
      sunDir: [-0.78, 0.35, -0.52],
      hemiSky: 0xdfe9f5,
      hemiGround: 0x736c62,
      hemiIntensity: 1.18,
      fillColor: 0xa2b6d9,
      fillIntensity: 0.56,
      exposure: 1.02,
      windowIntensity: 1.8,
      showSun: true
    },
    wind: { gustStrength: 0, gustInterval: 99, gustDuration: 0, ambientBreeze: 0.25 },
    coils: { count: 2, radiusBottom: 1.4, radiusTop: 2.5, height: 3.9, dps: 14 },
    humans: [
      {
        role: 'uncle',
        name: 'Uncle',
        startX: 2.8,
        startZ: -2.0,
        outfit: 'panjabi',
        bloodGroup: 'B+',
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
        startX: -3.2,
        startZ: 3.2,
        outfit: 'saree',
        bloodGroup: 'AB+',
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
    bounds: { minX: -30.5, maxX: 30.5, minZ: -24.65, maxZ: 24.65, ceilingY: 16.7, isIndoor: false },
    sky: {
      horizon: 0xc16e4b,
      mid: 0x70505a,
      zenith: 0x252b3b,
      groundHaze: 0x51403d,
      fogColor: 0x71504b,
      fogDensity: 0.0048,
      sunColor: 0xffb366,
      sunIntensity: 2.2,
      sunDir: [-0.55, 0.18, -0.81],
      hemiSky: 0xa8bdd8,
      hemiGround: 0x644d3c,
      hemiIntensity: 1.25,
      fillColor: 0x8292bb,
      fillIntensity: 0.78,
      exposure: 1.08,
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
        outfit: 'office',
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
