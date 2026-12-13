import {
  ComputedStats,
  EquipSlot,
  FamiliarDef,
  GameState,
  GearClassVariant,
  GearItem,
  GearSubstat,
  GearSubstatId,
  GearUpgradeCost,
  HeroClassId,
  OutfitAppearance,
  QuestDef,
  Rarity,
  SkillDef,
  SkillElement,
  StageDef,
} from '../types/game';

export const RANK_TIERS = [
  { name: 'Novice', cap: 20, bonusMult: 1.0, badgeColor: '#64748B' },
  { name: 'Adept', cap: 40, bonusMult: 1.15, badgeColor: '#3B82F6' },
  { name: 'Vanguard', cap: 60, bonusMult: 1.32, badgeColor: '#8B5CF6' },
  { name: 'Expert I', cap: 80, bonusMult: 1.55, badgeColor: '#7C3AED' },
  { name: 'Master', cap: 100, bonusMult: 1.85, badgeColor: '#D97706' },
  { name: 'Celestial', cap: 120, bonusMult: 2.25, badgeColor: '#E11D48' },
];

export const HERO_CLASSES: Record<
  HeroClassId,
  {
    id: HeroClassId;
    name: string;
    weaponType: 'Sword' | 'Staff';
    accentColor: string;
    traitPcts: { atk: number; def: number; hp: number; spd: number };
    statWeights: { atk: number; def: number; hp: number; spd: number; crit: number };
  }
> = {
  swordsman: {
    id: 'swordsman',
    name: 'Swordsman',
    weaponType: 'Sword',
    accentColor: '#EF4444',
    traitPcts: { atk: 11, def: 12, hp: 12, spd: 5 },
    statWeights: { atk: 1.11, def: 1.22, hp: 1.2, spd: 0.96, crit: 12 },
  },
  mage: {
    id: 'mage',
    name: 'Mage',
    weaponType: 'Staff',
    accentColor: '#38BDF8',
    traitPcts: { atk: 14, def: 5, hp: 5, spd: 6 },
    statWeights: { atk: 1.2, def: 0.92, hp: 0.96, spd: 1.08, crit: 14 },
  },
};

export const RARITY_ORDER: Rarity[] = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
  'mythic',
  'ancient',
  'divine',
  'unknown',
];

export const PROLOGUE_LOOT_TABLE: Rarity[] = ['common', 'uncommon', 'rare'];

export const LEGENDARY_PLUS_RARITIES: Rarity[] = [
  'legendary',
  'mythic',
  'ancient',
  'divine',
  'unknown',
];

export const RARITY_CONFIG: Record<
  Rarity,
  {
    label: string;
    ring: string;
    bg: string;
    text: string;
    hex: string;
    mult: number;
    sellGold: number;
    salvageOre: number;
    salvageRefinedOre: number;
    salvageShards: number;
  }
> = {
  common: {
    label: 'Common',
    ring: 'border-slate-400',
    bg: 'bg-slate-800/80',
    text: 'text-slate-300',
    hex: '#9CA3AF',
    mult: 1.0,
    sellGold: 8,
    salvageOre: 1,
    salvageRefinedOre: 0,
    salvageShards: 1,
  },
  uncommon: {
    label: 'Uncommon',
    ring: 'border-emerald-500',
    bg: 'bg-emerald-950/70',
    text: 'text-emerald-400',
    hex: '#22C55E',
    mult: 1.22,
    sellGold: 18,
    salvageOre: 2,
    salvageRefinedOre: 0,
    salvageShards: 2,
  },
  rare: {
    label: 'Rare',
    ring: 'border-blue-500',
    bg: 'bg-blue-950/70',
    text: 'text-blue-400',
    hex: '#3B82F6',
    mult: 1.48,
    sellGold: 40,
    salvageOre: 3,
    salvageRefinedOre: 0,
    salvageShards: 4,
  },
  epic: {
    label: 'Epic',
    ring: 'border-purple-500',
    bg: 'bg-purple-950/70',
    text: 'text-purple-400',
    hex: '#A855F7',
    mult: 1.8,
    sellGold: 90,
    salvageOre: 5,
    salvageRefinedOre: 1,
    salvageShards: 7,
  },
  legendary: {
    label: 'Legendary',
    ring: 'border-orange-500',
    bg: 'bg-orange-950/70',
    text: 'text-orange-400',
    hex: '#F97316',
    mult: 2.2,
    sellGold: 200,
    salvageOre: 8,
    salvageRefinedOre: 2,
    salvageShards: 12,
  },
  mythic: {
    label: 'Mythic',
    ring: 'border-yellow-400',
    bg: 'bg-yellow-950/70',
    text: 'text-yellow-300',
    hex: '#EAB308',
    mult: 2.68,
    sellGold: 420,
    salvageOre: 12,
    salvageRefinedOre: 3,
    salvageShards: 20,
  },
  ancient: {
    label: 'Ancient',
    ring: 'border-red-500',
    bg: 'bg-red-950/70',
    text: 'text-red-400',
    hex: '#EF4444',
    mult: 3.25,
    sellGold: 850,
    salvageOre: 18,
    salvageRefinedOre: 4,
    salvageShards: 32,
  },
  divine: {
    label: 'Divine',
    ring: 'border-white shadow-[0_0_12px_rgba(255,255,255,0.45)]',
    bg: 'bg-slate-100/15',
    text: 'text-white',
    hex: '#F8FAFC',
    mult: 3.95,
    sellGold: 1750,
    salvageOre: 26,
    salvageRefinedOre: 6,
    salvageShards: 48,
  },
  unknown: {
    label: '???',
    ring: 'rarity-rainbow-ring',
    bg: 'bg-slate-900',
    text: 'rarity-rainbow-text font-black',
    hex: '#F472B6',
    mult: 4.9,
    sellGold: 3500,
    salvageOre: 40,
    salvageRefinedOre: 9,
    salvageShards: 75,
  },
};

export const SKILLS: SkillDef[] = [
  // --- SWORDSMAN: LIGHT (PROLOGUE ENABLED) ---
  {
    id: 'sw_earth_cleave',
    name: 'Bastion Cleave',
    classType: 'swordsman',
    origin: 'Light',
    element: 'Earth',
    cooldownTurns: 2,
    flatAtk: 150,
    atkPercent: 25,
    hits: 1,
    color: '#D97706',
    unlockCostShards: 5,
  },
  {
    id: 'sw_fire_edge',
    name: 'Cinder Edge',
    classType: 'swordsman',
    origin: 'Light',
    element: 'Fire',
    cooldownTurns: 1,
    flatAtk: 35,
    atkPercent: 75,
    hits: 2,
    color: '#F97316',
    unlockCostShards: 0,
  },
  {
    id: 'sw_water_surge',
    name: 'Tidecutter',
    classType: 'swordsman',
    origin: 'Light',
    element: 'Water',
    cooldownTurns: 2,
    flatAtk: 45,
    atkPercent: 60,
    healPercent: 10,
    hits: 1,
    color: '#0EA5E9',
    unlockCostShards: 5,
  },
  {
    id: 'sw_air_flurry',
    name: 'Gale Flurry',
    classType: 'swordsman',
    origin: 'Light',
    element: 'Air',
    cooldownTurns: 2,
    flatAtk: 60,
    atkPercent: 95,
    hits: 4,
    color: '#10B981',
    unlockCostShards: 5,
  },
  // --- SWORDSMAN: PURE LIGHT ULTIMATE ---
  {
    id: 'sw_light_ult',
    name: 'Dawnbreaker',
    classType: 'swordsman',
    origin: 'Light',
    element: 'Light',
    isUltimate: true,
    cooldownTurns: 3,
    flatAtk: 80,
    atkPercent: 140,
    hits: 3,
    color: '#FACC15',
    unlockCostShards: 0,
  },

  // --- SWORDSMAN: DARK (PROLOGUE LOCKED) ---
  {
    id: 'sw_blight_rend',
    name: 'Venom Rend',
    classType: 'swordsman',
    origin: 'Dark',
    element: 'Blight',
    cooldownTurns: 2,
    flatAtk: 70,
    atkPercent: 80,
    hits: 2,
    color: '#84CC16',
    unlockCostShards: 12,
  },
  {
    id: 'sw_shadow_strike',
    name: 'Phantom Cut',
    classType: 'swordsman',
    origin: 'Dark',
    element: 'Shadow',
    cooldownTurns: 1,
    flatAtk: 55,
    atkPercent: 85,
    hits: 2,
    color: '#6366F1',
    unlockCostShards: 12,
  },
  {
    id: 'sw_ash_exec',
    name: 'Cinderbrand',
    classType: 'swordsman',
    origin: 'Dark',
    element: 'Ash',
    cooldownTurns: 3,
    flatAtk: 185,
    atkPercent: 45,
    hits: 1,
    color: '#DC2626',
    unlockCostShards: 12,
  },
  {
    id: 'sw_void_sever',
    name: 'Rift Sever',
    classType: 'swordsman',
    origin: 'Dark',
    element: 'Void',
    cooldownTurns: 3,
    flatAtk: 130,
    atkPercent: 105,
    hits: 3,
    color: '#A855F7',
    unlockCostShards: 12,
  },

  // --- MAGE: LIGHT (PROLOGUE ENABLED) ---
  {
    id: 'mg_earth_spire',
    name: 'Monolith Spire',
    classType: 'mage',
    origin: 'Light',
    element: 'Earth',
    cooldownTurns: 2,
    flatAtk: 150,
    atkPercent: 20,
    hits: 2,
    color: '#D97706',
    unlockCostShards: 5,
  },
  {
    id: 'mg_fire_orb',
    name: 'Solar Pyre',
    classType: 'mage',
    origin: 'Light',
    element: 'Fire',
    cooldownTurns: 1,
    flatAtk: 35,
    atkPercent: 75,
    hits: 1,
    color: '#F97316',
    unlockCostShards: 0,
  },
  {
    id: 'mg_water_lance',
    name: 'Glacial Lance',
    classType: 'mage',
    origin: 'Light',
    element: 'Water',
    cooldownTurns: 2,
    flatAtk: 40,
    atkPercent: 60,
    healPercent: 12,
    hits: 2,
    color: '#0EA5E9',
    unlockCostShards: 5,
  },
  {
    id: 'mg_air_vortex',
    name: 'Tempest Vortex',
    classType: 'mage',
    origin: 'Light',
    element: 'Air',
    cooldownTurns: 2,
    flatAtk: 65,
    atkPercent: 95,
    hits: 3,
    color: '#10B981',
    unlockCostShards: 5,
  },
  // --- MAGE: PURE LIGHT ULTIMATE ---
  {
    id: 'mg_light_ult',
    name: 'Astral Nova',
    classType: 'mage',
    origin: 'Light',
    element: 'Light',
    isUltimate: true,
    cooldownTurns: 3,
    flatAtk: 75,
    atkPercent: 140,
    healPercent: 8,
    hits: 4,
    color: '#FACC15',
    unlockCostShards: 0,
  },

  // --- MAGE: DARK (PROLOGUE LOCKED) ---
  {
    id: 'mg_blight_bloom',
    name: 'Miasma Bloom',
    classType: 'mage',
    origin: 'Dark',
    element: 'Blight',
    cooldownTurns: 2,
    flatAtk: 75,
    atkPercent: 80,
    hits: 3,
    color: '#84CC16',
    unlockCostShards: 12,
  },
  {
    id: 'mg_shadow_grasp',
    name: 'Eclipse Grasp',
    classType: 'mage',
    origin: 'Dark',
    element: 'Shadow',
    cooldownTurns: 1,
    flatAtk: 65,
    atkPercent: 85,
    hits: 2,
    color: '#6366F1',
    unlockCostShards: 12,
  },
  {
    id: 'mg_ash_rain',
    name: 'Ashen Rain',
    classType: 'mage',
    origin: 'Dark',
    element: 'Ash',
    cooldownTurns: 3,
    flatAtk: 165,
    atkPercent: 65,
    hits: 4,
    color: '#DC2626',
    unlockCostShards: 12,
  },
  {
    id: 'mg_void_collapse',
    name: 'Singularity',
    classType: 'mage',
    origin: 'Dark',
    element: 'Void',
    cooldownTurns: 3,
    flatAtk: 140,
    atkPercent: 110,
    hits: 3,
    color: '#A855F7',
    unlockCostShards: 12,
  },
];

export function getSkillScaling(
  skill: Pick<SkillDef, 'flatAtk' | 'atkPercent'>,
  level = 1
): { flatAtk: number; atkPercent: number } {
  const lv = Math.max(1, level);
  return {
    flatAtk: Math.round(skill.flatAtk * (1 + (lv - 1) * 0.14)),
    atkPercent: Math.round(skill.atkPercent * (1 + (lv - 1) * 0.08)),
  };
}

export function getSkillUpgradeEssenceCost(currentLevel: number): number {
  return 10 + (currentLevel - 1) * 8;
}

export function getSkillUpgradeGoldCost(currentLevel: number): number {
  return 35 + (currentLevel - 1) * 30;
}

export function getDefaultSkillsForClass(heroClass: HeroClassId): {
  equippedSkills: string[];
  equippedUltimate: string;
} {
  if (heroClass === 'swordsman') {
    return {
      equippedSkills: ['sw_fire_edge'],
      equippedUltimate: 'sw_light_ult',
    };
  }
  return {
    equippedSkills: ['mg_fire_orb'],
    equippedUltimate: 'mg_light_ult',
  };
}

export function getElementMultiplier(
  skillElement: SkillElement,
  targetElement?: SkillElement
): number {
  if (!targetElement) return 1;
  if (skillElement === 'Light') {
    return targetElement === 'Blight' ||
      targetElement === 'Shadow' ||
      targetElement === 'Ash' ||
      targetElement === 'Void'
      ? 1.25
      : 1.1;
  }
  if (skillElement === 'Earth' && targetElement === 'Water') return 1.25;
  if (skillElement === 'Water' && targetElement === 'Fire') return 1.25;
  if (skillElement === 'Fire' && targetElement === 'Air') return 1.25;
  if (skillElement === 'Air' && targetElement === 'Earth') return 1.25;
  if (skillElement === 'Fire' && targetElement === 'Water') return 0.9;
  return 1;
}

export const FAMILIARS: FamiliarDef[] = [
  {
    id: 'lumihorn',
    name: 'Lumihorn',
    title: 'Twilight Spirit',
    element: 'Astral',
    atkBonusPct: 12,
    defBonusPct: 6,
    hpBonusPct: 8,
    spdBonusPct: 14,
    critBonusPct: 4,
    bubbleText: 'Ready!',
    primaryColor: '#A78BFA',
    accentColor: '#DDD6FE',
  },
  {
    id: 'emberkit',
    name: 'Emberkit',
    title: 'Sunflare Lynx',
    element: 'Ember',
    atkBonusPct: 18,
    defBonusPct: 4,
    hpBonusPct: 6,
    spdBonusPct: 8,
    critBonusPct: 8,
    bubbleText: 'Fierce!',
    primaryColor: '#F97316',
    accentColor: '#FED7AA',
  },
  {
    id: 'mossbear',
    name: 'Bramblecub',
    title: 'Meadow Guardian',
    element: 'Verdant',
    atkBonusPct: 6,
    defBonusPct: 20,
    hpBonusPct: 22,
    spdBonusPct: 4,
    critBonusPct: 2,
    bubbleText: 'Guard!',
    primaryColor: '#22C55E',
    accentColor: '#BBF7D0',
  },
  {
    id: 'zephyrowl',
    name: 'Aeroowl',
    title: 'Skycrest Sage',
    element: 'Gale',
    atkBonusPct: 10,
    defBonusPct: 10,
    hpBonusPct: 10,
    spdBonusPct: 22,
    critBonusPct: 6,
    bubbleText: 'Swift!',
    primaryColor: '#38BDF8',
    accentColor: '#BAE6FD',
  },
];

export const OUTFITS: OutfitAppearance[] = [
  {
    id: 'blossom_noble',
    name: 'Venetian Noble',
    hairColor: '#F3F4F6',
    cloakColor: '#B91C1C',
    tunicColor: '#1E293B',
    accessory: 'blossom',
    earStyle: 'fox',
  },
  {
    id: 'azure_scholar',
    name: 'Azure Scholar',
    hairColor: '#E0F2FE',
    cloakColor: '#2563EB',
    tunicColor: '#1E293B',
    accessory: 'ribbon',
    earStyle: 'human',
  },
  {
    id: 'suncrest_royal',
    name: 'Doge Royal',
    hairColor: '#FEF3C7',
    cloakColor: '#D97706',
    tunicColor: '#312E81',
    accessory: 'crown',
    earStyle: 'fox',
  },
  {
    id: 'verdant_ranger',
    name: 'Sea Strider',
    hairColor: '#D1FAE5',
    cloakColor: '#15803D',
    tunicColor: '#292524',
    accessory: 'feather',
    earStyle: 'human',
  },
];

export const STAGES: StageDef[] = [
  {
    id: 1,
    code: '1-1',
    name: 'Valenport Quay',
    biome: 'meadow',
    element: 'Water',
    recommendedCp: 480,
    enemyName: 'Lagoon Slime',
    bossName: 'Harbor Shellback',
    enemyHp: 135,
    enemyAtk: 22,
    goldReward: 16,
    expReward: 28,
    shardReward: 3,
  },
  {
    id: 2,
    code: '1-2',
    name: 'Aqueduct Steps',
    biome: 'meadow',
    element: 'Earth',
    recommendedCp: 850,
    enemyName: 'Corsair Scout',
    bossName: 'Siegebreaker Vorn',
    enemyHp: 310,
    enemyAtk: 38,
    goldReward: 28,
    expReward: 46,
    shardReward: 4,
  },
  {
    id: 3,
    code: '1-3',
    name: 'Mistwatch Cape',
    biome: 'woods',
    element: 'Air',
    recommendedCp: 1400,
    enemyName: 'Gloom Stalker',
    bossName: 'Mistwatch Captain',
    enemyHp: 640,
    enemyAtk: 62,
    goldReward: 46,
    expReward: 75,
    shardReward: 6,
  },
  {
    id: 4,
    code: '2-1',
    name: 'Reef Lagoon',
    biome: 'ruins',
    element: 'Water',
    recommendedCp: 2250,
    enemyName: 'Abyssal Diver',
    bossName: 'Vaelor, Reef Occupier',
    enemyHp: 1250,
    enemyAtk: 96,
    goldReward: 75,
    expReward: 120,
    shardReward: 8,
  },
  {
    id: 5,
    code: '2-2',
    name: 'Solstice Arsenal',
    biome: 'shrine',
    element: 'Fire',
    recommendedCp: 3400,
    enemyName: 'Pyre Corsair',
    bossName: 'Pyra, Harbor Warlord',
    enemyHp: 2300,
    enemyAtk: 145,
    goldReward: 120,
    expReward: 190,
    shardReward: 11,
  },
  {
    id: 6,
    code: '3-1',
    name: 'Frostcrown Spire',
    biome: 'spire',
    element: 'Water',
    recommendedCp: 5000,
    enemyName: 'Glacial Yeti',
    bossName: 'Valkor, Frostcrown',
    enemyHp: 4100,
    enemyAtk: 215,
    goldReward: 190,
    expReward: 300,
    shardReward: 15,
  },
];

export const QUESTS: QuestDef[] = [
  {
    id: 'q_slime_10',
    title: 'Clear 10 Enemies',
    target: 10,
    metric: 'kills',
    rewardGold: 45,
    rewardShards: 4,
    rewardEssence: 6,
    rewardOre: 2,
    rewardSeals: 1,
    rewardExp: 55,
  },
  {
    id: 'q_enhance_5',
    title: 'Upgrade Slots ×5',
    target: 5,
    metric: 'enhances',
    rewardGold: 70,
    rewardShards: 5,
    rewardEssence: 8,
    rewardOre: 2,
    rewardSeals: 1,
    rewardExp: 85,
  },
  {
    id: 'q_stage_2',
    title: 'Clear Stage 1-2',
    target: 3,
    metric: 'stage',
    rewardGold: 110,
    rewardShards: 7,
    rewardEssence: 10,
    rewardOre: 3,
    rewardSeals: 1,
    rewardExp: 130,
  },
  {
    id: 'q_prayer_3',
    title: 'Pray at Altar ×3',
    target: 3,
    metric: 'prayers',
    rewardGold: 60,
    rewardShards: 5,
    rewardEssence: 8,
    rewardOre: 2,
    rewardSeals: 1,
    rewardExp: 75,
  },
  {
    id: 'q_boss_5',
    title: 'Defeat 5 Bosses',
    target: 5,
    metric: 'bosses',
    rewardGold: 175,
    rewardShards: 10,
    rewardEssence: 14,
    rewardOre: 4,
    rewardSeals: 1,
    rewardExp: 200,
  },
];

export interface GearCatalogEntry {
  id: string;
  name: string;
  slot: EquipSlot;
  tier: number; // 0 = Prologue T0, 1 = Chapter 1 T1
  rarity: Rarity;
  classVariant: GearClassVariant;
  styleVariant: number;
  baseAtk: number;
  baseDef: number;
  baseHp: number;
  baseSpd: number;
  lore: string;
  dropSource: string;
}

export const GEAR_CATALOG: GearCatalogEntry[] = [
  // ==================== T0 · PROLOGUE (PELAGOS) ====================
  // WEAPONS (T0)
  {
    id: 't0_wpn_traveler',
    name: 'Traveler Armament',
    slot: 'weapon',
    tier: 0,
    rarity: 'common',
    classVariant: 'neutral',
    styleVariant: 2,
    baseAtk: 24,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 10,
    lore: 'A balanced iron-forged halberd-blade issued to crossroads scouts patrolling Valenport walls.',
    dropSource: 'Prologue · Stages 1-1 to 3-1 & Smithy',
  },
  {
    id: 't0_wpn_halberd',
    name: 'Quayside Halberd',
    slot: 'weapon',
    tier: 0,
    rarity: 'uncommon',
    classVariant: 'neutral',
    styleVariant: 3,
    baseAtk: 31,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 12,
    lore: 'Bronze-collared dockside polearm tempered to break corsair boarding pikes.',
    dropSource: 'Prologue · Stage Clears, Outposts & Smithy',
  },
  {
    id: 't0_wpn_broadsword',
    name: 'Venetian Broadsword',
    slot: 'weapon',
    tier: 0,
    rarity: 'rare',
    classVariant: 'swordsman',
    styleVariant: 1,
    baseAtk: 40,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 14,
    lore: 'Forged in Valenport shipyards, its crimson fuller slices cleanly through salt-soaked corsair mail.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },
  {
    id: 't0_wpn_sunruby',
    name: 'Sun-Ruby Staff',
    slot: 'weapon',
    tier: 0,
    rarity: 'rare',
    classVariant: 'mage',
    styleVariant: 0,
    baseAtk: 44,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 16,
    lore: 'A gilded ashwood stave crowned with a cut sun-ruby that focuses radiant Light spells.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },

  // OFFHANDS (T0)
  {
    id: 't0_off_buckler',
    name: 'Harbor Buckler',
    slot: 'offhand',
    tier: 0,
    rarity: 'common',
    classVariant: 'neutral',
    styleVariant: 2,
    baseAtk: 10,
    baseDef: 14,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Riveted oak and harbor-iron targe carried by Pelagos dockwardens against coastal raids.',
    dropSource: 'Prologue · Stages 1-1 to 3-1 & Smithy',
  },
  {
    id: 't0_off_targe',
    name: 'Tidewatch Targe',
    slot: 'offhand',
    tier: 0,
    rarity: 'uncommon',
    classVariant: 'neutral',
    styleVariant: 3,
    baseAtk: 13,
    baseDef: 18,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Banded steel-rimmed shield painted in turquoise sea-beacon stripes.',
    dropSource: 'Prologue · Stage Clears, Outposts & Smithy',
  },
  {
    id: 't0_off_aegis',
    name: 'Aegis Kite Shield',
    slot: 'offhand',
    tier: 0,
    rarity: 'rare',
    classVariant: 'swordsman',
    styleVariant: 1,
    baseAtk: 16,
    baseDef: 24,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Towering kite shield emblazoned with the Vanguard crest, built to weather siegebreaker blows.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },
  {
    id: 't0_off_grimoire',
    name: 'Sapphire Grimoire',
    slot: 'offhand',
    tier: 0,
    rarity: 'rare',
    classVariant: 'mage',
    styleVariant: 0,
    baseAtk: 20,
    baseDef: 20,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Azure-bound spellcodex inscribed with First Tide runes that orbit its wielder in battle.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },

  // HELMS (T0)
  {
    id: 't0_hlm_hood',
    name: 'Sailor Hood',
    slot: 'helm',
    tier: 0,
    rarity: 'common',
    classVariant: 'neutral',
    styleVariant: 2,
    baseAtk: 0,
    baseDef: 12,
    baseHp: 85,
    baseSpd: 0,
    lore: 'Sturdy storm-cloth hood and leather cowl favored along Mistwatch cliffs and Valenport quays.',
    dropSource: 'Prologue · Stages 1-1 to 3-1 & Smithy',
  },
  {
    id: 't0_hlm_sallet',
    name: 'Aqueduct Sallet',
    slot: 'helm',
    tier: 0,
    rarity: 'uncommon',
    classVariant: 'neutral',
    styleVariant: 3,
    baseAtk: 0,
    baseDef: 16,
    baseHp: 110,
    baseSpd: 0,
    lore: 'Open-faced bridge guard sallet brushed with salt-resistant brass.',
    dropSource: 'Prologue · Stage Clears, Outposts & Smithy',
  },
  {
    id: 't0_hlm_visor',
    name: 'Vanguard Visor',
    slot: 'helm',
    tier: 0,
    rarity: 'rare',
    classVariant: 'swordsman',
    styleVariant: 1,
    baseAtk: 0,
    baseDef: 21,
    baseHp: 145,
    baseSpd: 0,
    lore: 'Plumed steel bascinet with an angular brow guard forged for front-line vanguard captains.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },
  {
    id: 't0_hlm_circlet',
    name: 'Skywing Circlet',
    slot: 'helm',
    tier: 0,
    rarity: 'rare',
    classVariant: 'mage',
    styleVariant: 0,
    baseAtk: 0,
    baseDef: 18,
    baseHp: 128,
    baseSpd: 0,
    lore: 'Winged silver circlet set with a sky-gem that sharpens arcane clarity during long sieges.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },

  // ARMOR (T0)
  {
    id: 't0_arm_doublet',
    name: 'Linen Doublet',
    slot: 'armor',
    tier: 0,
    rarity: 'common',
    classVariant: 'neutral',
    styleVariant: 2,
    baseAtk: 0,
    baseDef: 22,
    baseHp: 140,
    baseSpd: 0,
    lore: 'Layered quilted linen reinforced with brass buckles for agile travel between settlements.',
    dropSource: 'Prologue · Stages 1-1 to 3-1 & Smithy',
  },
  {
    id: 't0_arm_jerkin',
    name: 'Vanguard Jerkin',
    slot: 'armor',
    tier: 0,
    rarity: 'uncommon',
    classVariant: 'neutral',
    styleVariant: 3,
    baseAtk: 0,
    baseDef: 28,
    baseHp: 180,
    baseSpd: 0,
    lore: 'Studded sea-leather vest lined with chain links to blunt stray blades.',
    dropSource: 'Prologue · Stage Clears, Outposts & Smithy',
  },
  {
    id: 't0_arm_brigandine',
    name: 'Noble Brigandine',
    slot: 'armor',
    tier: 0,
    rarity: 'rare',
    classVariant: 'swordsman',
    styleVariant: 1,
    baseAtk: 0,
    baseDef: 38,
    baseHp: 238,
    baseSpd: 0,
    lore: 'Articulated silver brigandine worn over a crimson surcoat by defenders of the Golden Horn.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },
  {
    id: 't0_arm_robe',
    name: 'Cloudweaver Robe',
    slot: 'armor',
    tier: 0,
    rarity: 'rare',
    classVariant: 'mage',
    styleVariant: 0,
    baseAtk: 0,
    baseDef: 32,
    baseHp: 208,
    baseSpd: 0,
    lore: 'Silk-woven mantle threaded with astral filaments that deflect incoming elemental strikes.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },

  // BOOTS (T0)
  {
    id: 't0_bts_dock',
    name: 'Dock Boots',
    slot: 'boots',
    tier: 0,
    rarity: 'common',
    classVariant: 'neutral',
    styleVariant: 2,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 65,
    baseSpd: 22,
    lore: 'Tar-sealed leather boots made to keep footing steady on slick harbor flagstones.',
    dropSource: 'Prologue · Stages 1-1 to 3-1 & Smithy',
  },
  {
    id: 't0_bts_cobble',
    name: 'Cobble Striders',
    slot: 'boots',
    tier: 0,
    rarity: 'uncommon',
    classVariant: 'neutral',
    styleVariant: 3,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 84,
    baseSpd: 28,
    lore: 'Supple calfskin courier boots reinforced at heel and toe for swift marches.',
    dropSource: 'Prologue · Stage Clears, Outposts & Smithy',
  },
  {
    id: 't0_bts_greaves',
    name: 'Meadow Greaves',
    slot: 'boots',
    tier: 0,
    rarity: 'rare',
    classVariant: 'swordsman',
    styleVariant: 1,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 110,
    baseSpd: 33,
    lore: 'Iron-shod greaves padded for rapid charges across broken bridges and stone courtyards.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },
  {
    id: 't0_bts_cobalt',
    name: 'Cobalt Striders',
    slot: 'boots',
    tier: 0,
    rarity: 'rare',
    classVariant: 'mage',
    styleVariant: 0,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 96,
    baseSpd: 37,
    lore: 'Feather-trimmed cobalt boots enchanted with a gentle gale step for swift spellcasting.',
    dropSource: 'Prologue · Boss Trials & Rare Chests',
  },

  // ==================== T1 · CHAPTER 1 ====================
  // WEAPONS (T1)
  {
    id: 't1_wpn_cutlass',
    name: 'Tempest Cutlass',
    slot: 'weapon',
    tier: 1,
    rarity: 'rare',
    classVariant: 'neutral',
    styleVariant: 4,
    baseAtk: 56,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 18,
    lore: 'Curved sea-steel saber forged for Chapter 1 maritime expeditions beyond Pelagos.',
    dropSource: 'Chapter 1 · Open Sea Expeditions',
  },
  {
    id: 't1_wpn_claymore',
    name: 'Solstice Claymore',
    slot: 'weapon',
    tier: 1,
    rarity: 'epic',
    classVariant: 'swordsman',
    styleVariant: 5,
    baseAtk: 74,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 20,
    lore: 'Two-handed solar blade whose tempered fuller hums with ember heat on every cleave.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
  {
    id: 't1_wpn_astralrod',
    name: 'Astral Spire Scepter',
    slot: 'weapon',
    tier: 1,
    rarity: 'epic',
    classVariant: 'mage',
    styleVariant: 6,
    baseAtk: 82,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 24,
    lore: 'Crystalline frost-and-starlight rod channeling high-tier elemental invocations.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
  {
    id: 't1_wpn_dawnblade',
    name: 'Sovereign Dawnblade',
    slot: 'weapon',
    tier: 1,
    rarity: 'legendary',
    classVariant: 'swordsman',
    styleVariant: 7,
    baseAtk: 98,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 24,
    lore: 'Ancient sunlit greatsword carrying dormant Vanguard blessings and a bonus substat seal.',
    dropSource: 'Chapter 1 · Harbinger Vault',
  },
  {
    id: 't1_wpn_celestia',
    name: 'Celestial Starwand',
    slot: 'weapon',
    tier: 1,
    rarity: 'legendary',
    classVariant: 'mage',
    styleVariant: 8,
    baseAtk: 108,
    baseDef: 0,
    baseHp: 0,
    baseSpd: 28,
    lore: 'Astral-forged conduit crowned with a twin-halo star core, awakening bonus substats.',
    dropSource: 'Chapter 1 · Harbinger Vault',
  },

  // OFFHANDS (T1)
  {
    id: 't1_off_coral',
    name: 'Coral Bulwark',
    slot: 'offhand',
    tier: 1,
    rarity: 'rare',
    classVariant: 'neutral',
    styleVariant: 4,
    baseAtk: 22,
    baseDef: 30,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Calcified deep-reef shield stronger than iron yet light enough for agile parries.',
    dropSource: 'Chapter 1 · Open Sea Expeditions',
  },
  {
    id: 't1_off_lionwall',
    name: 'Lioncrest Tower Shield',
    slot: 'offhand',
    tier: 1,
    rarity: 'epic',
    classVariant: 'swordsman',
    styleVariant: 5,
    baseAtk: 28,
    baseDef: 42,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Gilded fortress shield cast for vanguard champions holding Chapter 1 breaches.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
  {
    id: 't1_off_starcodex',
    name: "Siren's Star-Codex",
    slot: 'offhand',
    tier: 1,
    rarity: 'epic',
    classVariant: 'mage',
    styleVariant: 6,
    baseAtk: 36,
    baseDef: 34,
    baseHp: 0,
    baseSpd: 0,
    lore: 'Floating obsidian-and-sapphire tome bound with tide-silver clasps.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },

  // HELMS (T1)
  {
    id: 't1_hlm_galecrest',
    name: 'Gale-Crest Helm',
    slot: 'helm',
    tier: 1,
    rarity: 'rare',
    classVariant: 'neutral',
    styleVariant: 4,
    baseAtk: 0,
    baseDef: 26,
    baseHp: 175,
    baseSpd: 0,
    lore: 'Aerodynamic steel helm worn by Chapter 1 sky-scouts crossing storm ridges.',
    dropSource: 'Chapter 1 · Open Sea Expeditions',
  },
  {
    id: 't1_hlm_crimson',
    name: 'Crimson Plate Helm',
    slot: 'helm',
    tier: 1,
    rarity: 'epic',
    classVariant: 'swordsman',
    styleVariant: 5,
    baseAtk: 0,
    baseDef: 36,
    baseHp: 235,
    baseSpd: 0,
    lore: 'Horned scarlet-lacquered greathelm forged for frontline vanguard knights.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
  {
    id: 't1_hlm_diadem',
    name: 'Starlight Diadem',
    slot: 'helm',
    tier: 1,
    rarity: 'epic',
    classVariant: 'mage',
    styleVariant: 6,
    baseAtk: 0,
    baseDef: 30,
    baseHp: 205,
    baseSpd: 0,
    lore: 'Filigree platinum crown set with twin astral prisms to amplify mana flow.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },

  // ARMOR (T1)
  {
    id: 't1_arm_reefscale',
    name: 'Reefscale Hauberk',
    slot: 'armor',
    tier: 1,
    rarity: 'rare',
    classVariant: 'neutral',
    styleVariant: 4,
    baseAtk: 0,
    baseDef: 46,
    baseHp: 285,
    baseSpd: 0,
    lore: 'Overlapping sea-drake scale coat shrugging off arrows and cold salt.',
    dropSource: 'Chapter 1 · Open Sea Expeditions',
  },
  {
    id: 't1_arm_solstice',
    name: 'Solstice Plate Mail',
    slot: 'armor',
    tier: 1,
    rarity: 'epic',
    classVariant: 'swordsman',
    styleVariant: 5,
    baseAtk: 0,
    baseDef: 64,
    baseHp: 385,
    baseSpd: 0,
    lore: 'Sun-etched chestplate with reinforced pauldrons built for fortress assaults.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
  {
    id: 't1_arm_astral',
    name: 'Astral Vestments',
    slot: 'armor',
    tier: 1,
    rarity: 'epic',
    classVariant: 'mage',
    styleVariant: 6,
    baseAtk: 0,
    baseDef: 52,
    baseHp: 330,
    baseSpd: 0,
    lore: 'Layered midnight-silk vestments woven with shimmering constellation wards.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },

  // BOOTS (T1)
  {
    id: 't1_bts_windrunner',
    name: 'Windrunner Boots',
    slot: 'boots',
    tier: 1,
    rarity: 'rare',
    classVariant: 'neutral',
    styleVariant: 4,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 135,
    baseSpd: 42,
    lore: 'Wing-stitched frontier boots crafted for swift flank maneuvers.',
    dropSource: 'Chapter 1 · Open Sea Expeditions',
  },
  {
    id: 't1_bts_sabatons',
    name: 'Titan Sabatons',
    slot: 'boots',
    tier: 1,
    rarity: 'epic',
    classVariant: 'swordsman',
    styleVariant: 5,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 180,
    baseSpd: 48,
    lore: 'Articulated war-greaves with golden knee-cops that anchor devastating charges.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
  {
    id: 't1_bts_starstep',
    name: 'Starstep Slippers',
    slot: 'boots',
    tier: 1,
    rarity: 'epic',
    classVariant: 'mage',
    styleVariant: 6,
    baseAtk: 0,
    baseDef: 0,
    baseHp: 155,
    baseSpd: 56,
    lore: 'Weightless indigo boots inlaid with silver stardust that glide across any terrain.',
    dropSource: 'Chapter 1 · Elite Trials & Citadel Bosses',
  },
];

const SUBSTAT_POOL: { id: GearSubstatId; label: string; min: number; max: number }[] = [
  { id: 'critRate', label: 'Crit Rate', min: 3, max: 6 },
  { id: 'critDmg', label: 'Crit DMG', min: 8, max: 18 },
  { id: 'lightGain', label: 'Light Gain', min: 6, max: 14 },
];

function rollSubstats(rarity: Rarity): GearSubstat[] | undefined {
  if (!LEGENDARY_PLUS_RARITIES.includes(rarity)) return undefined;
  const count =
    rarity === 'legendary'
      ? 1
      : rarity === 'mythic' || rarity === 'ancient'
      ? 2
      : 3;
  const rarScale =
    rarity === 'unknown'
      ? 1.8
      : rarity === 'divine'
      ? 1.5
      : rarity === 'ancient'
      ? 1.3
      : rarity === 'mythic'
      ? 1.15
      : 1;
  const shuffled = [...SUBSTAT_POOL].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).map((entry) => {
    const val = Math.round(
      (entry.min + Math.random() * (entry.max - entry.min)) * rarScale
    );
    return { id: entry.id, label: entry.label, value: val };
  });
}

export function createGearFromEntry(entry: GearCatalogEntry): GearItem {
  return {
    uid: `${entry.id}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    templateId: entry.id,
    name: entry.name,
    slot: entry.slot,
    tier: entry.tier,
    rarity: entry.rarity,
    classVariant: entry.classVariant,
    baseAtk: entry.baseAtk,
    baseDef: entry.baseDef,
    baseHp: entry.baseHp,
    baseSpd: entry.baseSpd,
    substats: rollSubstats(entry.rarity),
    styleVariant: entry.styleVariant,
  };
}

export function createGearItem(
  slot: EquipSlot,
  rarity: Rarity,
  _enhanceLevel = 1,
  classVariant: GearClassVariant = 'neutral',
  tier = 0
): GearItem {
  const match =
    GEAR_CATALOG.find(
      (e) =>
        e.tier === tier &&
        e.slot === slot &&
        e.rarity === rarity &&
        e.classVariant === classVariant
    ) ??
    GEAR_CATALOG.find(
      (e) => e.tier === tier && e.slot === slot && e.rarity === rarity
    ) ??
    GEAR_CATALOG.find((e) => e.slot === slot)!;

  return createGearFromEntry(match);
}

/**
 * Each catalog item has its own fixed Tier (T0 Prologue, T1 Chapter 1...) and Rarity.
 * Rolls a rarity from the given loot table and selects a matching unique item.
 */
export function rollLootFromTable(
  lootTable: Rarity[],
  slot: EquipSlot,
  _enhanceLevel = 1,
  preferredClass?: HeroClassId,
  tier = 0
): GearItem {
  const idxRoll = Math.random();
  let rarity = lootTable[0];
  if (lootTable.length === 3) {
    rarity = idxRoll > 0.8 ? lootTable[2] : idxRoll > 0.44 ? lootTable[1] : lootTable[0];
  } else if (lootTable.length >= 4) {
    const t = Math.floor(Math.pow(idxRoll, 1.45) * lootTable.length);
    rarity = lootTable[Math.min(lootTable.length - 1, t)];
  } else if (lootTable.length === 2) {
    rarity = idxRoll > 0.68 ? lootTable[1] : lootTable[0];
  }

  const candidates = GEAR_CATALOG.filter(
    (e) => e.tier === tier && e.slot === slot && e.rarity === rarity
  );
  if (candidates.length === 0) {
    return createGearItem(slot, rarity, 1, preferredClass ?? 'neutral', tier);
  }
  if (candidates.length === 1) {
    return createGearFromEntry(candidates[0]);
  }
  if (preferredClass && Math.random() < 0.65) {
    const classMatch = candidates.find((c) => c.classVariant === preferredClass);
    if (classMatch) return createGearFromEntry(classMatch);
  }
  return createGearFromEntry(candidates[Math.floor(Math.random() * candidates.length)]);
}

export function canEquipGear(item: GearItem, heroClass: HeroClassId): boolean {
  return item.classVariant === 'neutral' || item.classVariant === heroClass;
}

export function getGearStats(item: GearItem, slotLevel = 1) {
  const scale = 1 + Math.max(0, slotLevel - 1) * 0.09;
  return {
    atk: item.baseAtk > 0 ? Math.round(item.baseAtk * scale) : 0,
    def: item.baseDef > 0 ? Math.round(item.baseDef * scale) : 0,
    hp: item.baseHp > 0 ? Math.round(item.baseHp * scale) : 0,
    spd: item.baseSpd > 0 ? Math.round(item.baseSpd * scale) : 0,
  };
}

export function getGearPower(item: GearItem, activeClass: HeroClassId): number {
  if (!canEquipGear(item, activeClass)) return -1;
  const s = getGearStats(item, 1);
  const subBonus = (item.substats?.length ?? 0) * 18;
  const raw = s.atk * 3.1 + s.def * 2.4 + s.hp * 0.48 + s.spd * 1.8 + subBonus;
  return item.classVariant === activeClass ? raw * 1.12 : raw;
}

export function autoEquipBestGear(state: GameState): {
  nextState: GameState;
  changedCount: number;
} {
  const slots: EquipSlot[] = ['weapon', 'offhand', 'helm', 'armor', 'boots'];
  const nextEquipped = { ...state.equipped };
  let pool = [...state.inventory];
  let changedCount = 0;

  slots.forEach((slot) => {
    const current = nextEquipped[slot];
    const candidates = pool.filter(
      (g) => g.slot === slot && canEquipGear(g, state.heroClass)
    );
    if (candidates.length === 0) return;

    let best: GearItem | null = current && canEquipGear(current, state.heroClass) ? current : null;
    let bestScore = best ? getGearPower(best, state.heroClass) : 0;

    candidates.forEach((cand) => {
      const score = getGearPower(cand, state.heroClass);
      if (score > bestScore + 0.5) {
        best = cand;
        bestScore = score;
      }
    });

    if (best && (!current || best.uid !== current.uid)) {
      changedCount += 1;
      pool = pool.filter((g) => g.uid !== best!.uid);
      if (current) {
        pool.unshift(current);
      }
      nextEquipped[slot] = best;
    }
  });

  if (changedCount === 0) {
    return { nextState: state, changedCount: 0 };
  }

  return {
    changedCount,
    nextState: {
      ...state,
      equipped: nextEquipped,
      inventory: pool.slice(0, 40),
    },
  };
}

/**
 * Slot upgrades apply to the Gear Slot itself (persisting across all gear swaps)
 * and consume scarce Ore (plus Refined Ore every 5th slot level).
 */
export function getSlotUpgradeCost(slotLevel: number): GearUpgradeCost {
  const nextLv = slotLevel + 1;
  const isMilestone5 = nextLv % 5 === 0;

  const gold = 30 + slotLevel * 25;
  const ore = Math.max(2, 1 + slotLevel * 2);
  const refinedOre = isMilestone5 ? Math.max(1, Math.floor(nextLv / 5)) : 0;

  return {
    gold,
    ore,
    refinedOre,
    astralOre: 0,
    isMilestone5,
  };
}

export function canAffordGearUpgrade(
  cost: GearUpgradeCost,
  materials: GameState['materials'],
  gold = Infinity
): boolean {
  return (
    gold >= cost.gold &&
    materials.ore >= cost.ore &&
    materials.refinedOre >= cost.refinedOre &&
    materials.astralOre >= cost.astralOre
  );
}

export function getExpForNextLevel(level: number): number {
  return Math.round(120 * Math.pow(1.24, level - 1));
}

export function computeHeroStats(state: GameState): ComputedStats {
  const cls = HERO_CLASSES[state.heroClass] ?? HERO_CLASSES.mage;
  const rank = RANK_TIERS[Math.min(state.rankIndex, RANK_TIERS.length - 1)];

  const activeFam =
    state.familiarUnlocked && state.activeFamiliarId
      ? FAMILIARS.find((f) => f.id === state.activeFamiliarId) ?? null
      : null;
  const famLv = activeFam ? state.ownedFamiliars[activeFam.id] ?? 1 : 0;
  const famScale = activeFam ? 1 + (famLv - 1) * 0.12 : 0;

  let rawAtk = 20 + (state.level - 1) * 4;
  let rawDef = 10 + (state.level - 1) * 2;
  let rawHp = 150 + (state.level - 1) * 22;
  let rawSpd = 45 + (state.level - 1) * 2;
  let subCritRate = 0;
  let subCritDmg = 0;
  let subLightGain = 0;

  (Object.keys(state.equipped) as EquipSlot[]).forEach((slot) => {
    const item = state.equipped[slot];
    if (!item) return;
    const slotLv = state.slotLevels?.[slot] ?? 1;
    const g = getGearStats(item, slotLv);
    const matchBonus = item.classVariant === state.heroClass ? 1.08 : 1;
    rawAtk += g.atk * matchBonus;
    rawDef += g.def * matchBonus;
    rawHp += g.hp * matchBonus;
    rawSpd += g.spd * matchBonus;
    item.substats?.forEach((sub) => {
      if (sub.id === 'critRate') subCritRate += sub.value;
      else if (sub.id === 'critDmg') subCritDmg += sub.value;
      else if (sub.id === 'lightGain') subLightGain += sub.value;
    });
  });

  const famAtkMult = activeFam ? 1 + (activeFam.atkBonusPct * famScale) / 100 : 1;
  const famDefMult = activeFam ? 1 + (activeFam.defBonusPct * famScale) / 100 : 1;
  const famHpMult = activeFam ? 1 + (activeFam.hpBonusPct * famScale) / 100 : 1;
  const famSpdMult = activeFam ? 1 + (activeFam.spdBonusPct * famScale) / 100 : 1;
  const famCrit = activeFam ? activeFam.critBonusPct * famScale * 0.5 : 0;

  const atk = Math.round(rawAtk * cls.statWeights.atk * rank.bonusMult * famAtkMult);
  const def = Math.round(rawDef * cls.statWeights.def * rank.bonusMult * famDefMult);
  const maxHp = Math.round(rawHp * cls.statWeights.hp * rank.bonusMult * famHpMult);
  const spd = Math.round(rawSpd * cls.statWeights.spd * rank.bonusMult * famSpdMult);
  const critRate = Math.min(65, Math.round(cls.statWeights.crit + subCritRate + famCrit));
  const critDmg = 150 + state.rankIndex * 12 + subCritDmg;

  const combatPower = Math.round(atk * 3.1 + def * 2.4 + maxHp * 0.48 + spd * 1.8);

  return {
    atk,
    def,
    maxHp,
    spd,
    critRate,
    critDmg,
    lightGainBonus: subLightGain,
    combatPower,
  };
}

export function createInitialState(): GameState {
  const initialClass: HeroClassId = 'mage';
  const defaults = getDefaultSkillsForClass(initialClass);

  return {
    heroName: 'Aiden',
    heroClass: initialClass,
    level: 1,
    exp: 0,
    rankIndex: 0,
    gold: 40,
    starShards: 10,
    prayerSeals: 1,
    skillEssence: 4,
    prayersToday: 0,
    prayerPity: 0,
    prayerFocusClass: initialClass,
    energy: 300,
    classBadges: {
      swordsman: 0,
      mage: 0,
    },
    materials: {
      ore: 1,
      refinedOre: 0,
      astralOre: 0,
    },
    slotLevels: {
      weapon: 1,
      offhand: 1,
      helm: 1,
      armor: 1,
      boots: 1,
    },
    equipped: {
      weapon: null,
      offhand: null,
      helm: null,
      armor: null,
      boots: null,
    },
    inventory: [],
    equippedSkills: defaults.equippedSkills,
    equippedUltimate: defaults.equippedUltimate,
    skillLevels: {
      mg_fire_orb: 1,
      mg_light_ult: 1,
      sw_fire_edge: 1,
      sw_light_ult: 1,
    },
    skillShards: {},
    unlockedSkills: [
      'mg_fire_orb',
      'mg_light_ult',
      'sw_fire_edge',
      'sw_light_ult',
    ],
    familiarUnlocked: false,
    activeFamiliarId: null,
    ownedFamiliars: {},
    outfitId: 'blossom_noble',
    currentStage: 1,
    highestStage: 1,
    currentContinentId: 'water',
    reclaimedContinents: [],
    activatedShrines: [],
    salvagedNodes: {},
    completedContracts: [],
    clearedOutposts: [],
    liberatedNodes: [],
    discoveredLore: [],
    localeExplored: {},
    smugglerUnlocked: false,
    combatMode: 'turn_based',
    autoBattle: false,
    soundEnabled: true,
    lastIdleCollectAt: Date.now(),
    claimedQuests: [],
    statsTracker: {
      kills: 0,
      enhances: 0,
      prayers: 0,
      bosses: 0,
    },
    codexGear: [],
    codexEnemies: [],
  };
}
