import {
  EquipSlot,
  GameState,
  GearClassVariant,
  GearItem,
  Rarity,
  SkillElement,
} from '../types/game';
import {
  GEAR_CATALOG,
  STAGES,
  createGearFromEntry,
} from './gameData';
import { CONTINENTS, HIDDEN_CHAOS_CONTINENT, PELAGOS_CONTRACTS } from './worldMapData';

export interface CodexGearEntry {
  id: string;
  slot: EquipSlot;
  tier: number;
  rarity: Rarity;
  classVariant: GearClassVariant;
  styleVariant: number;
  name: string;
  lore: string;
  dropSource: string;
  sampleItem: GearItem;
}

export const CODEX_GEAR: CodexGearEntry[] = GEAR_CATALOG.map((entry) => ({
  id: entry.id,
  slot: entry.slot,
  tier: entry.tier,
  rarity: entry.rarity,
  classVariant: entry.classVariant,
  styleVariant: entry.styleVariant,
  name: entry.name,
  lore: entry.lore,
  dropSource: entry.dropSource,
  sampleItem: createGearFromEntry(entry),
}));

export type CodexEnemyCategory = 'mob' | 'stage_boss' | 'world_boss' | 'harbinger';

export interface CodexEnemyEntry {
  id: string;
  name: string;
  category: CodexEnemyCategory;
  biome: 'meadow' | 'woods' | 'ruins' | 'shrine' | 'spire';
  element: SkillElement | 'Chaos';
  bossPortraitId?: string;
  location: string;
  recommendedCp: number;
  hp: number;
  atk: number;
  lore: string;
  drops: string;
  aliases: string[];
}

const stageEntries: CodexEnemyEntry[] = STAGES.flatMap((st) => {
  const mobEntry: CodexEnemyEntry = {
    id: `stage_mob_${st.id}`,
    name: st.enemyName,
    category: 'mob',
    biome: st.biome,
    element: st.element ?? 'Water',
    location: `Stage ${st.code} · ${st.name}`,
    recommendedCp: st.recommendedCp,
    hp: st.enemyHp,
    atk: st.enemyAtk,
    lore: `Roaming threat encountered across ${st.name} along the outer approaches of Pelagos.`,
    drops: `${st.goldReward}G · Scarce Ore · T0 Gear`,
    aliases: [st.enemyName.toLowerCase()],
  };

  const bossEntry: CodexEnemyEntry = {
    id: `stage_boss_${st.id}`,
    name: st.bossName,
    category: 'stage_boss',
    biome: st.biome,
    element: st.element ?? 'Water',
    bossPortraitId:
      st.id === 2
        ? 'valenport_prologue'
        : st.id === 4
        ? 'reef_trade_city'
        : st.id === 5
        ? 'solstice_harbor'
        : st.id === 6
        ? 'frostcrown_spire'
        : undefined,
    location: `Stage ${st.code} Boss · ${st.name}`,
    recommendedCp: st.recommendedCp,
    hp: Math.round(st.enemyHp * 2.6),
    atk: Math.round(st.enemyAtk * 1.45),
    lore: `Commanding champion of ${st.name}, guarding the passage forward until shattered by Vanguard forces.`,
    drops: `${Math.round(st.goldReward * 1.5)}G · Prayer Seal · Ore · T0 Rare Gear`,
    aliases: [st.bossName.toLowerCase()],
  };

  return [mobEntry, bossEntry];
});

const pelagosWorldBosses: CodexEnemyEntry[] = [
  {
    id: 'boss_seadrake',
    name: 'Razorfin Matriarch',
    category: 'world_boss',
    biome: 'ruins',
    element: 'Water',
    bossPortraitId: 'outpost_dreadreef',
    location: 'Pelagos Contract · Shellcove',
    recommendedCp: PELAGOS_CONTRACTS[0].recommendedCp,
    hp: Math.round(PELAGOS_CONTRACTS[0].recommendedCp * 0.65 * 3.0),
    atk: Math.round(PELAGOS_CONTRACTS[0].recommendedCp * 0.045),
    lore: 'Armored reef drake leading coastal raids against Shellcove pearl skiffs.',
    drops: 'Gold · Star Shards · Prayer Seal · T0 Gear',
    aliases: ['razorfin matriarch', 'reef sea-drake', 'razorfin raider'],
  },
  {
    id: 'boss_outpost_ashen_fang',
    name: 'Vexar, Ashen Fang Raider',
    category: 'world_boss',
    biome: 'ruins',
    element: 'Shadow',
    bossPortraitId: 'outpost_ashen_fang',
    location: 'Ashen Fang Camp · Pelagos',
    recommendedCp: 1150,
    hp: Math.round(1150 * 0.65 * 3.0),
    atk: Math.round(1150 * 0.045),
    lore: 'Obsidian-armored ambush captain commanding the Darkness palisade east of Valenport.',
    drops: 'Gold · Star Shards · Prayer Seal · Outpost Liberation',
    aliases: ['vexar, ashen fang raider', 'eclipse marauder'],
  },
  {
    id: 'boss_outpost_dreadreef',
    name: 'Mordak, Tide-Reaver',
    category: 'world_boss',
    biome: 'ruins',
    element: 'Shadow',
    bossPortraitId: 'outpost_dreadreef',
    location: 'Dreadreef Encampment · Pelagos',
    recommendedCp: 2150,
    hp: Math.round(2150 * 0.65 * 3.0),
    atk: Math.round(2150 * 0.045),
    lore: 'Corsair reaver holding the western sea-cliffs outside Reef Trade City.',
    drops: 'Gold · Star Shards · Prayer Seal · Outpost Liberation',
    aliases: ['mordak, tide-reaver'],
  },
  {
    id: 'boss_smugglers_cove',
    name: 'Captain Marlowe, Black-Sail',
    category: 'world_boss',
    biome: 'ruins',
    element: 'Water',
    bossPortraitId: 'smugglers_cove',
    location: "Smuggler's Cove · Offshore Pelagos",
    recommendedCp: 2550,
    hp: Math.round(1150 * 3.0),
    atk: 98,
    lore: 'Infamous black-market buccaneer stashing salvaged relics on a hidden southwestern isle.',
    drops: 'Gold · Star Shards · Prayer Seal · Black-Market T0 Gear',
    aliases: ['captain marlowe, black-sail', 'corsair cutthroat'],
  },
  {
    id: 'boss_outpost_rimeblight',
    name: 'Kaelis, Rimeblight Herald',
    category: 'world_boss',
    biome: 'shrine',
    element: 'Shadow',
    bossPortraitId: 'outpost_rimeblight',
    location: 'Rimeblight Outpost · Alpine Pass',
    recommendedCp: 3900,
    hp: Math.round(3900 * 0.65 * 3.0),
    atk: Math.round(3900 * 0.045),
    lore: 'Masked frost-cult herald guarding the eastern pass beneath Frostcrown Spire.',
    drops: 'Gold · Star Shards · Prayer Seal · Outpost Liberation',
    aliases: ['kaelis, rimeblight herald'],
  },
  {
    id: 'boss_outpost_gloomwake',
    name: 'Malrik, Gloomwake Warden',
    category: 'world_boss',
    biome: 'shrine',
    element: 'Shadow',
    bossPortraitId: 'outpost_gloomwake',
    location: 'Gloomwake Bastion · Eastern Hills',
    recommendedCp: 4300,
    hp: Math.round(4300 * 0.65 * 3.0),
    atk: Math.round(4300 * 0.045),
    lore: 'Abyssal watchtower commander intercepting trade convoys along the Solstice road.',
    drops: 'Gold · Star Shards · Prayer Seal · Outpost Liberation',
    aliases: ['malrik, gloomwake warden'],
  },
];

const harbingers: CodexEnemyEntry[] = [
  {
    id: 'harbinger_water',
    name: `${CONTINENTS[0].harbingerName}, The Drowned Siren`,
    category: 'harbinger',
    biome: CONTINENTS[0].biome,
    element: 'Water',
    bossPortraitId: 'water',
    location: 'Pelagos · Maritime Dominion',
    recommendedCp: CONTINENTS[0].recommendedCp,
    hp: Math.round(CONTINENTS[0].recommendedCp * 0.65 * 3.0),
    atk: Math.round(CONTINENTS[0].recommendedCp * 0.045),
    lore: 'The sovereign Tide Harbinger whose abyssal song binds the storms of Pelagos.',
    drops: 'Pelagos Reclamation · Prayer Seal · Star Shards · T0 Rare Gear',
    aliases: ['thalassa, the drowned siren', 'thalassa'],
  },
  {
    id: 'harbinger_chaos',
    name: HIDDEN_CHAOS_CONTINENT.harbingerName,
    category: 'harbinger',
    biome: HIDDEN_CHAOS_CONTINENT.biome,
    element: 'Chaos',
    bossPortraitId: 'chaos',
    location: HIDDEN_CHAOS_CONTINENT.name,
    recommendedCp: HIDDEN_CHAOS_CONTINENT.recommendedCp,
    hp: Math.round(HIDDEN_CHAOS_CONTINENT.recommendedCp * 0.65 * 3.0),
    atk: Math.round(HIDDEN_CHAOS_CONTINENT.recommendedCp * 0.045),
    lore: HIDDEN_CHAOS_CONTINENT.lore,
    drops: 'Eclipse Throne Triumph · Endgame Relics',
    aliases: ['the chaos gods', 'architects of the eclipse'],
  },
];

export const CODEX_ENEMIES: CodexEnemyEntry[] = [
  ...stageEntries,
  ...pelagosWorldBosses,
  ...harbingers,
];

export function resolveGearCodexTokens(item: GearItem): string[] {
  const byName = GEAR_CATALOG.find(
    (entry) => entry.id === item.templateId || entry.name === item.name
  );
  return byName ? [byName.id] : [item.templateId];
}

export function collectDiscoveredGearTokens(state: GameState): Set<string> {
  const set = new Set<string>(state.codexGear ?? []);
  (Object.values(state.equipped) as Array<GearItem | null>).forEach((item) => {
    if (item) {
      resolveGearCodexTokens(item).forEach((tok) => set.add(tok));
    }
  });
  state.inventory.forEach((item) => {
    resolveGearCodexTokens(item).forEach((tok) => set.add(tok));
  });
  return set;
}

export function resolveEnemyCodexIds(name: string): string[] {
  const norm = name.trim().toLowerCase();
  if (!norm) return [];
  return CODEX_ENEMIES.filter(
    (e) => e.name.toLowerCase() === norm || e.aliases.some((a) => norm.includes(a))
  ).map((e) => e.id);
}

export function collectDiscoveredEnemyIds(state: GameState): Set<string> {
  const set = new Set<string>(state.codexEnemies ?? []);

  STAGES.forEach((st) => {
    if (st.id <= state.currentStage || st.id < state.highestStage) {
      set.add(`stage_mob_${st.id}`);
    }
    if (st.id < state.highestStage) {
      set.add(`stage_boss_${st.id}`);
    }
  });

  if (state.liberatedNodes.includes('valenport_prologue')) set.add('stage_boss_2');
  if (state.liberatedNodes.includes('reef_trade_city')) set.add('stage_boss_4');
  if (state.liberatedNodes.includes('solstice_harbor')) set.add('stage_boss_5');
  if (
    state.liberatedNodes.includes('frostcrown_spire') ||
    state.completedContracts.includes('contract_frostcrown')
  ) {
    set.add('stage_boss_6');
  }
  if (state.completedContracts.includes('contract_seadrakes')) set.add('boss_seadrake');
  if (
    state.clearedOutposts.includes('outpost_ashen_fang') ||
    state.completedContracts.includes('contract_ashenfang')
  ) {
    set.add('boss_outpost_ashen_fang');
  }
  if (state.clearedOutposts.includes('outpost_dreadreef')) set.add('boss_outpost_dreadreef');
  if (state.clearedOutposts.includes('outpost_rimeblight')) set.add('boss_outpost_rimeblight');
  if (state.clearedOutposts.includes('outpost_gloomwake')) set.add('boss_outpost_gloomwake');
  if (state.reclaimedContinents.includes('water')) set.add('harbinger_water');
  if (state.reclaimedContinents.includes('chaos')) set.add('harbinger_chaos');

  return set;
}
