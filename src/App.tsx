import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CharacterDrawer,
  CombatMode,
  ContinentDef,
  EquipSlot,
  GameState,
  GearItem,
  HeroClassId,
  MaterialBag,
  NavTab,
  Rarity,
  SettlementDef,
  StageDef,
} from './types/game';
import {
  FAMILIARS,
  GEAR_CATALOG,
  PROLOGUE_LOOT_TABLE,
  QUESTS,
  RARITY_CONFIG,
  RARITY_ORDER,
  RANK_TIERS,
  SKILLS,
  STAGES,
  autoEquipBestGear,
  canAffordGearUpgrade,
  canEquipGear,
  computeHeroStats,
  createInitialState,
  getDefaultSkillsForClass,
  getExpForNextLevel,
  getSlotUpgradeCost,
  getSkillUpgradeEssenceCost,
  getSkillUpgradeGoldCost,
  rollLootFromTable,
} from './data/gameData';
import {
  CONTINENTS,
  HIDDEN_CHAOS_CONTINENT,
  PelagosContractDef,
} from './data/worldMapData';
import { sound } from './utils/sound';
import { CharacterStage } from './components/CharacterStage';
import { BottomDock } from './components/BottomDock';
import { BattleArena } from './components/BattleArena';
import { PrayerRewardItem, SanctuaryView } from './components/SanctuaryView';
import { SettlementView } from './components/SettlementView';
import { QuestsView } from './components/QuestsView';
import { TrialsView } from './components/TrialsView';
import { CodexView } from './components/CodexView';
import { resolveEnemyCodexIds, resolveGearCodexTokens } from './data/codexData';
import { WorldMap3D } from './components/WorldMap3D';
import { LocaleMapView } from './components/LocaleMapView';
import { ResourceHeaderBar } from './components/ResourceHeaderBar';
import {
  ClassModal,
  EquipmentModal,
  FamiliarModal,
  OutfitModal,
  ProfileModal,
  SkillModal,
  StatsModal,
} from './components/Modals';

const SAVE_KEY = 'sword_x_staff_save_v3';

function migrateRarity(raw?: string): Rarity {
  if (raw && RARITY_ORDER.includes(raw as Rarity)) {
    return raw as Rarity;
  }
  return 'common';
}

function migrateGear(item: GearItem | null | undefined): GearItem | null {
  if (!item) return null;
  const catalogMatch = GEAR_CATALOG.find(
    (e) => e.id === item.templateId || e.name === item.name
  );
  const { enhanceLevel: _legacyEnh, ...rest } = item;
  return {
    ...rest,
    tier: typeof item.tier === 'number' ? item.tier : catalogMatch?.tier ?? 0,
    rarity: catalogMatch?.rarity ?? migrateRarity(item.rarity),
    classVariant: catalogMatch?.classVariant ?? item.classVariant ?? 'neutral',
  };
}

function loadSavedState(): GameState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<GameState>;
    const base = createInitialState();
    const rawClass = parsed.heroClass as string | undefined;

    let heroClass: HeroClassId = base.heroClass;
    if (rawClass === 'swordsman' || rawClass === 'bladewarden') {
      heroClass = 'swordsman';
    } else if (
      rawClass === 'mage' ||
      rawClass === 'sorcerer' ||
      rawClass === 'spellblade'
    ) {
      heroClass = 'mage';
    }

    const classDefaults = getDefaultSkillsForClass(heroClass);
    const mergedUnlocked = Array.from(
      new Set([...(base.unlockedSkills ?? []), ...(parsed.unlockedSkills ?? [])])
    ).filter((id) => SKILLS.some((s) => s.id === id && s.origin === 'Light'));

    const validEquippedSkills = (parsed.equippedSkills ?? []).filter((id) =>
      SKILLS.some(
        (s) =>
          s.id === id &&
          s.classType === heroClass &&
          s.origin === 'Light' &&
          !s.isUltimate &&
          mergedUnlocked.includes(id)
      )
    );

    const equippedRaw = { ...base.equipped, ...(parsed.equipped ?? {}) };
    const equipped: Record<EquipSlot, GearItem | null> = {
      weapon: migrateGear(equippedRaw.weapon),
      offhand: migrateGear(equippedRaw.offhand),
      helm: migrateGear(equippedRaw.helm),
      armor: migrateGear(equippedRaw.armor),
      boots: migrateGear(equippedRaw.boots),
    };

    const inventory = Array.isArray(parsed.inventory)
      ? parsed.inventory.map(migrateGear).filter((g): g is GearItem => Boolean(g))
      : base.inventory;

    const slotLevels: Record<EquipSlot, number> = {
      weapon: Math.max(
        1,
        parsed.slotLevels?.weapon ?? equippedRaw.weapon?.enhanceLevel ?? base.slotLevels.weapon
      ),
      offhand: Math.max(
        1,
        parsed.slotLevels?.offhand ?? equippedRaw.offhand?.enhanceLevel ?? base.slotLevels.offhand
      ),
      helm: Math.max(
        1,
        parsed.slotLevels?.helm ?? equippedRaw.helm?.enhanceLevel ?? base.slotLevels.helm
      ),
      armor: Math.max(
        1,
        parsed.slotLevels?.armor ?? equippedRaw.armor?.enhanceLevel ?? base.slotLevels.armor
      ),
      boots: Math.max(
        1,
        parsed.slotLevels?.boots ?? equippedRaw.boots?.enhanceLevel ?? base.slotLevels.boots
      ),
    };

    return {
      ...base,
      ...parsed,
      heroClass,
      energy:
        typeof parsed.energy === 'number'
          ? Math.max(0, Math.min(300, parsed.energy))
          : base.energy,
      prayerSeals: typeof parsed.prayerSeals === 'number' ? parsed.prayerSeals : base.prayerSeals,
      skillEssence:
        typeof parsed.skillEssence === 'number' ? parsed.skillEssence : base.skillEssence,
      prayersToday: typeof parsed.prayersToday === 'number' ? parsed.prayersToday : base.prayersToday,
      prayerPity: typeof parsed.prayerPity === 'number' ? parsed.prayerPity : base.prayerPity,
      prayerFocusClass:
        parsed.prayerFocusClass === 'swordsman' || parsed.prayerFocusClass === 'mage'
          ? parsed.prayerFocusClass
          : heroClass,
      classBadges: { ...base.classBadges, ...(parsed.classBadges ?? {}) },
      materials: {
        ore: parsed.materials?.ore ?? base.materials.ore,
        refinedOre: parsed.materials?.refinedOre ?? base.materials.refinedOre,
        astralOre: parsed.materials?.astralOre ?? base.materials.astralOre,
      },
      slotLevels,
      equipped,
      inventory,
      unlockedSkills: mergedUnlocked,
      equippedSkills:
        validEquippedSkills.length > 0 ? validEquippedSkills.slice(0, 3) : classDefaults.equippedSkills,
      equippedUltimate: classDefaults.equippedUltimate,
      skillShards: { ...base.skillShards, ...(parsed.skillShards ?? {}) },
      skillLevels: { ...base.skillLevels, ...(parsed.skillLevels ?? {}) },
      familiarUnlocked: Boolean(parsed.familiarUnlocked ?? base.familiarUnlocked),
      activeFamiliarId: parsed.activeFamiliarId ?? base.activeFamiliarId,
      ownedFamiliars: { ...base.ownedFamiliars, ...(parsed.ownedFamiliars ?? {}) },
      combatMode: parsed.combatMode === 'action' ? 'action' : 'turn_based',
      statsTracker: {
        kills: parsed.statsTracker?.kills ?? base.statsTracker.kills,
        enhances: parsed.statsTracker?.enhances ?? base.statsTracker.enhances,
        prayers: parsed.statsTracker?.prayers ?? base.statsTracker.prayers,
        bosses: parsed.statsTracker?.bosses ?? base.statsTracker.bosses,
      },
      reclaimedContinents: (parsed.reclaimedContinents ?? base.reclaimedContinents).filter(
        (id) => id !== 'nexus'
      ),
      activatedShrines: Array.isArray(parsed.activatedShrines)
        ? parsed.activatedShrines
        : base.activatedShrines,
      salvagedNodes:
        parsed.salvagedNodes && typeof parsed.salvagedNodes === 'object'
          ? parsed.salvagedNodes
          : base.salvagedNodes,
      completedContracts: Array.isArray(parsed.completedContracts)
        ? parsed.completedContracts
        : base.completedContracts,
      clearedOutposts: Array.isArray(parsed.clearedOutposts)
        ? parsed.clearedOutposts
        : base.clearedOutposts,
      liberatedNodes: Array.isArray(parsed.liberatedNodes)
        ? parsed.liberatedNodes
        : base.liberatedNodes,
      discoveredLore: Array.isArray(parsed.discoveredLore)
        ? parsed.discoveredLore
        : base.discoveredLore,
      localeExplored:
        parsed.localeExplored && typeof parsed.localeExplored === 'object'
          ? parsed.localeExplored
          : base.localeExplored,
      smugglerUnlocked: Boolean(parsed.smugglerUnlocked ?? base.smugglerUnlocked),
      currentContinentId:
        parsed.currentContinentId && CONTINENTS.some((c) => c.id === parsed.currentContinentId)
          ? parsed.currentContinentId
          : base.currentContinentId,
      codexGear: Array.isArray(parsed.codexGear) ? parsed.codexGear : base.codexGear,
      codexEnemies: Array.isArray(parsed.codexEnemies) ? parsed.codexEnemies : base.codexEnemies,
    };
  } catch {
    return createInitialState();
  }
}

interface ActiveEncounter extends StageDef {
  continentId?: string;
  encounterLabel?: string;
  contractId?: string;
  outpostId?: string;
  liberateNodeId?: string;
}

export default function App() {
  const [state, setState] = useState<GameState>(loadSavedState);
  const [activeTab, setActiveTab] = useState<NavTab>('settlement');
  const [activeLocale, setActiveLocale] = useState<SettlementDef | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<EquipSlot | null>(null);
  const [drawer, setDrawer] = useState<CharacterDrawer>('none');
  const [showProfile, setShowProfile] = useState(false);
  const [trialStage, setTrialStage] = useState<ActiveEncounter | null>(null);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    sound.enabled = state.soundEnabled;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2500);
  }, []);

  const stats = useMemo(() => computeHeroStats(state), [state]);

  const applyExpAndRewards = useCallback(
    (prev: GameState, addGold: number, addExp: number, addShards: number): GameState => {
      const rank = RANK_TIERS[Math.min(prev.rankIndex, RANK_TIERS.length - 1)];
      const shrineMult = 1 + (prev.activatedShrines?.length ?? 0) * 0.05;
      const scaledGold = Math.round(addGold * shrineMult);
      const scaledExp = Math.round(addExp * shrineMult);

      let lv = prev.level;
      let exp = prev.exp + scaledExp;

      while (lv < rank.cap) {
        const needed = getExpForNextLevel(lv);
        if (exp >= needed) {
          exp -= needed;
          lv += 1;
        } else {
          break;
        }
      }

      if (lv >= rank.cap) {
        exp = Math.min(exp, getExpForNextLevel(lv));
      }

      return {
        ...prev,
        gold: prev.gold + scaledGold,
        starShards: prev.starShards + addShards,
        level: lv,
        exp,
      };
    },
    []
  );

  const handleVictoryRewards = useCallback(
    (rewards: {
      gold: number;
      exp: number;
      shards: number;
      essence?: number;
      ore?: number;
      refinedOre?: number;
      seals?: number;
      isBoss: boolean;
      stageClearedId?: number;
      droppedGear?: GearItem;
      isTrial?: boolean;
      defeatedEnemyName?: string;
    }) => {
      const defeatedContinentId = trialStage?.continentId;
      const completedContractId = trialStage?.contractId;
      const clearedOutpostId = trialStage?.outpostId;
      const liberatedNodeId = trialStage?.liberateNodeId;
      const encounterLabel = trialStage?.encounterLabel;

      setState((prev) => {
        const updated = applyExpAndRewards(prev, rewards.gold, rewards.exp, rewards.shards);
        const nextHighest =
          rewards.stageClearedId && rewards.stageClearedId >= prev.highestStage
            ? Math.min(STAGES.length, rewards.stageClearedId + 1)
            : prev.highestStage;
        const nextInventory = rewards.droppedGear
          ? [rewards.droppedGear, ...prev.inventory].slice(0, 40)
          : prev.inventory;
        const nextReclaimed =
          defeatedContinentId && !prev.reclaimedContinents.includes(defeatedContinentId)
            ? [...prev.reclaimedContinents, defeatedContinentId]
            : prev.reclaimedContinents;
        const nextContracts =
          completedContractId && !prev.completedContracts.includes(completedContractId)
            ? [...prev.completedContracts, completedContractId]
            : prev.completedContracts;
        const nextOutposts =
          clearedOutpostId && !prev.clearedOutposts.includes(clearedOutpostId)
            ? [...prev.clearedOutposts, clearedOutpostId]
            : prev.clearedOutposts;

        const newlyFreed: string[] = [];
        if (liberatedNodeId) newlyFreed.push(liberatedNodeId);
        if (clearedOutpostId) newlyFreed.push(clearedOutpostId);
        if (completedContractId === 'contract_frostcrown') newlyFreed.push('frostcrown_spire');
        const nextLiberated = Array.from(new Set([...prev.liberatedNodes, ...newlyFreed]));

        const badgeGain = rewards.isBoss ? 2 : 0;
        const newGearTokens = rewards.droppedGear
          ? resolveGearCodexTokens(rewards.droppedGear)
          : [];
        const newEnemyIds = rewards.defeatedEnemyName
          ? resolveEnemyCodexIds(rewards.defeatedEnemyName)
          : [];
        const nextCodexGear =
          newGearTokens.length > 0
            ? Array.from(new Set([...(prev.codexGear ?? []), ...newGearTokens]))
            : prev.codexGear ?? [];
        const nextCodexEnemies =
          newEnemyIds.length > 0
            ? Array.from(new Set([...(prev.codexEnemies ?? []), ...newEnemyIds]))
            : prev.codexEnemies ?? [];

        return {
          ...updated,
          prayerSeals: updated.prayerSeals + (rewards.seals ?? 0),
          skillEssence: updated.skillEssence + (rewards.essence ?? 0),
          materials: {
            ...updated.materials,
            ore: updated.materials.ore + (rewards.ore ?? 0),
            refinedOre: updated.materials.refinedOre + (rewards.refinedOre ?? 0),
          },
          highestStage: nextHighest,
          inventory: nextInventory,
          reclaimedContinents: nextReclaimed,
          completedContracts: nextContracts,
          clearedOutposts: nextOutposts,
          liberatedNodes: nextLiberated,
          codexGear: nextCodexGear,
          codexEnemies: nextCodexEnemies,
          classBadges: {
            ...updated.classBadges,
            [updated.heroClass]: (updated.classBadges[updated.heroClass] ?? 0) + badgeGain,
          },
          statsTracker: {
            ...updated.statsTracker,
            bosses: updated.statsTracker.bosses + (rewards.isBoss ? 1 : 0),
          },
        };
      });

      if (defeatedContinentId) {
        const allList = [...CONTINENTS, HIDDEN_CHAOS_CONTINENT];
        const c = allList.find((item) => item.id === defeatedContinentId);
        if (c) showToast(`Reclaimed ${c.name}!`);
      } else if (encounterLabel) {
        showToast(encounterLabel);
      }
    },
    [
      applyExpAndRewards,
      showToast,
      trialStage?.continentId,
      trialStage?.contractId,
      trialStage?.outpostId,
      trialStage?.liberateNodeId,
      trialStage?.encounterLabel,
    ]
  );

  const handleKillCount = useCallback(() => {
    setState((prev) => ({
      ...prev,
      statsTracker: { ...prev.statsTracker, kills: prev.statsTracker.kills + 1 },
    }));
  }, []);

  const handleEnhanceSlot = (slot: EquipSlot) => {
    const slotLv = state.slotLevels?.[slot] ?? 1;
    const cost = getSlotUpgradeCost(slotLv);
    if (!canAffordGearUpgrade(cost, state.materials, state.gold)) {
      if (cost.astralOre > state.materials.astralOre) {
        showToast('Need Astral Ore');
      } else if (cost.refinedOre > state.materials.refinedOre) {
        showToast(`Need ${cost.refinedOre} Refined Ore for +${slotLv + 1}`);
      } else if (cost.ore > state.materials.ore) {
        showToast(`Need ${cost.ore} Ore`);
      } else {
        showToast(`Need ${cost.gold}G`);
      }
      return;
    }

    sound.playUpgrade();
    setState((prev) => {
      const curLv = prev.slotLevels?.[slot] ?? 1;
      return {
        ...prev,
        gold: prev.gold - cost.gold,
        materials: {
          ...prev.materials,
          ore: prev.materials.ore - cost.ore,
          refinedOre: prev.materials.refinedOre - cost.refinedOre,
          astralOre: prev.materials.astralOre - cost.astralOre,
        },
        slotLevels: {
          ...prev.slotLevels,
          [slot]: curLv + 1,
        },
        statsTracker: { ...prev.statsTracker, enhances: prev.statsTracker.enhances + 1 },
      };
    });
    const slotLabel = slot.charAt(0).toUpperCase() + slot.slice(1);
    showToast(`${slotLabel} +${slotLv + 1}`);
  };

  const handleUnequipSlot = (slot: EquipSlot) => {
    const current = state.equipped[slot];
    if (!current) return;
    sound.playClick();
    setState((prev) => {
      const eq = prev.equipped[slot];
      if (!eq) return prev;
      return {
        ...prev,
        equipped: { ...prev.equipped, [slot]: null },
        inventory: [eq, ...prev.inventory].slice(0, 40),
      };
    });
    showToast(`Unequipped ${current.name}`);
  };

  const handleEquipItem = (item: GearItem) => {
    if (!canEquipGear(item, state.heroClass)) {
      showToast(
        item.classVariant === 'swordsman'
          ? 'Locked: Swordsman gear only'
          : 'Locked: Mage gear only'
      );
      return;
    }
    sound.playClick();
    setState((prev) => {
      const oldItem = prev.equipped[item.slot];
      const nextInventory = prev.inventory.filter((g) => g.uid !== item.uid);
      if (oldItem) {
        nextInventory.unshift(oldItem);
      }
      return {
        ...prev,
        equipped: { ...prev.equipped, [item.slot]: item },
        inventory: nextInventory.slice(0, 40),
      };
    });
    showToast(`Equipped ${item.name}`);
  };

  const handleAutoEquip = () => {
    const { nextState, changedCount } = autoEquipBestGear(state);
    if (changedCount === 0) {
      sound.playClick();
      showToast('Best compatible gear equipped');
      return;
    }
    sound.playUpgrade();
    setState(nextState);
    showToast(`Auto-equipped ${changedCount} upgrade${changedCount > 1 ? 's' : ''}!`);
  };

  const handleSellItem = (uid: string) => {
    sound.playClick();
    setState((prev) => {
      const target = prev.inventory.find((g) => g.uid === uid);
      if (!target) return prev;
      const rar = RARITY_CONFIG[target.rarity];
      return {
        ...prev,
        gold: prev.gold + rar.sellGold,
        inventory: prev.inventory.filter((g) => g.uid !== uid),
      };
    });
  };

  const handleSellAllLower = () => {
    let count = 0;
    let totalGold = 0;
    setState((prev) => {
      const kept: GearItem[] = [];
      prev.inventory.forEach((item) => {
        const eq = prev.equipped[item.slot];
        const isOffClass = !canEquipGear(item, prev.heroClass);
        const isLower =
          eq !== null && RARITY_ORDER.indexOf(item.rarity) < RARITY_ORDER.indexOf(eq.rarity);
        if (isOffClass || isLower || (eq !== null && item.rarity === 'common')) {
          count += 1;
          totalGold += RARITY_CONFIG[item.rarity].sellGold;
        } else {
          kept.push(item);
        }
      });
      if (count === 0) return prev;
      sound.playUpgrade();
      return {
        ...prev,
        gold: prev.gold + totalGold,
        inventory: kept,
      };
    });
    return { count, gold: totalGold };
  };

  const handleSalvageItem = (uid: string) => {
    sound.playClick();
    setState((prev) => {
      const target = prev.inventory.find((g) => g.uid === uid);
      if (!target) return prev;
      const rar = RARITY_CONFIG[target.rarity];
      return {
        ...prev,
        starShards: prev.starShards + rar.salvageShards,
        materials: {
          ...prev.materials,
          ore: prev.materials.ore + rar.salvageOre,
          refinedOre: prev.materials.refinedOre + rar.salvageRefinedOre,
        },
        inventory: prev.inventory.filter((g) => g.uid !== uid),
      };
    });
  };

  const handleSalvageAllLower = () => {
    let count = 0;
    let totalOre = 0;
    let totalRefinedOre = 0;
    let totalShards = 0;
    setState((prev) => {
      const kept: GearItem[] = [];
      prev.inventory.forEach((item) => {
        const eq = prev.equipped[item.slot];
        const isOffClass = !canEquipGear(item, prev.heroClass);
        const isLower =
          eq !== null && RARITY_ORDER.indexOf(item.rarity) < RARITY_ORDER.indexOf(eq.rarity);
        if (isOffClass || isLower || (eq !== null && item.rarity === 'common')) {
          count += 1;
          const rar = RARITY_CONFIG[item.rarity];
          totalOre += rar.salvageOre;
          totalRefinedOre += rar.salvageRefinedOre;
          totalShards += rar.salvageShards;
        } else {
          kept.push(item);
        }
      });
      if (count === 0) return prev;
      sound.playUpgrade();
      return {
        ...prev,
        starShards: prev.starShards + totalShards,
        materials: {
          ...prev.materials,
          ore: prev.materials.ore + totalOre,
          refinedOre: prev.materials.refinedOre + totalRefinedOre,
        },
        inventory: kept,
      };
    });
    return { count, ore: totalOre, refinedOre: totalRefinedOre, shards: totalShards };
  };

  const handleSmeltRefinedOre = () => {
    if (state.materials.ore < 8 || state.gold < 90) {
      showToast('Need 8 Ore & 90G');
      return;
    }
    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      gold: prev.gold - 90,
      materials: {
        ...prev.materials,
        ore: prev.materials.ore - 8,
        refinedOre: prev.materials.refinedOre + 1,
      },
    }));
    showToast('Smelted +1 Refined Ore');
  };

  const handleBuyOre = () => {
    if (state.gold < 120) {
      showToast('Need 120G');
      return;
    }
    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      gold: prev.gold - 120,
      materials: {
        ...prev.materials,
        ore: prev.materials.ore + 2,
      },
    }));
    showToast('Bought +2 Ore');
  };

  const handleSwitchClass = (cls: HeroClassId) => {
    sound.playUpgrade();
    setState((prev) => {
      const defaults = getDefaultSkillsForClass(cls);
      const ownedForClass = prev.unlockedSkills.filter((id) =>
        SKILLS.some(
          (s) => s.id === id && s.classType === cls && s.origin === 'Light' && !s.isUltimate
        )
      );
      const nextEquippedSkills =
        ownedForClass.length > 0 ? ownedForClass.slice(0, 3) : defaults.equippedSkills;

      const nextEquipped = { ...prev.equipped };
      const returned: GearItem[] = [];
      (Object.keys(nextEquipped) as EquipSlot[]).forEach((slot) => {
        const g = nextEquipped[slot];
        if (g && !canEquipGear(g, cls)) {
          returned.push(g);
          nextEquipped[slot] = null;
        }
      });

      return {
        ...prev,
        heroClass: cls,
        equipped: nextEquipped,
        inventory: [...returned, ...prev.inventory].slice(0, 40),
        equippedSkills: nextEquippedSkills,
        equippedUltimate: defaults.equippedUltimate,
      };
    });
    setDrawer('none');
    showToast(`Class: ${cls === 'swordsman' ? 'Swordsman' : 'Mage'}`);
  };

  // Skill upgrades consume Skill Essence + Gold
  const handleUpgradeSkill = (skillId: string) => {
    const sk = SKILLS.find((s) => s.id === skillId);
    if (!sk || sk.origin === 'Dark') return;
    if (!state.unlockedSkills.includes(skillId)) return;
    const lv = state.skillLevels[skillId] ?? 1;
    const essenceCost = getSkillUpgradeEssenceCost(lv);
    const goldCost = getSkillUpgradeGoldCost(lv);
    if (state.skillEssence < essenceCost || state.gold < goldCost) {
      showToast(
        state.skillEssence < essenceCost
          ? `Need ${essenceCost} Essence`
          : `Need ${goldCost}G`
      );
      return;
    }
    sound.playUpgrade();

    setState((prev) => ({
      ...prev,
      gold: prev.gold - goldCost,
      skillEssence: prev.skillEssence - essenceCost,
      skillLevels: {
        ...prev.skillLevels,
        [skillId]: lv + 1,
      },
    }));
    showToast(`${sk.name} → Lv.${lv + 1}`);
  };

  // Unlocking new Light skills uses Skill Shards gathered from Sanctuary Prayers
  const handleUnlockSkillWithShards = (skillId: string) => {
    const sk = SKILLS.find((s) => s.id === skillId);
    if (!sk || sk.origin === 'Dark') return;
    if (state.unlockedSkills.includes(skillId)) return;
    const curShards = state.skillShards[skillId] ?? 0;
    const unlockCost = sk.unlockCostShards || 5;
    if (curShards < unlockCost) return;
    sound.playUpgrade();

    setState((prev) => {
      let nextEquipped = prev.equippedSkills;
      if (
        !sk.isUltimate &&
        sk.classType === prev.heroClass &&
        nextEquipped.length < 3 &&
        !nextEquipped.includes(skillId)
      ) {
        nextEquipped = [...nextEquipped, skillId];
      }
      return {
        ...prev,
        skillShards: { ...prev.skillShards, [skillId]: curShards - unlockCost },
        unlockedSkills: [...prev.unlockedSkills, skillId],
        equippedSkills: nextEquipped,
        skillLevels: {
          ...prev.skillLevels,
          [skillId]: 1,
        },
      };
    });
    showToast(`Unlocked ${sk.name}!`);
  };

  const handleToggleEquipSkill = (skillId: string) => {
    const sk = SKILLS.find((s) => s.id === skillId);
    if (!sk || sk.origin === 'Dark' || sk.isUltimate || sk.classType !== state.heroClass) return;
    sound.playClick();
    setState((prev) => {
      const exists = prev.equippedSkills.includes(skillId);
      if (exists) {
        if (prev.equippedSkills.length <= 1) return prev;
        return { ...prev, equippedSkills: prev.equippedSkills.filter((id) => id !== skillId) };
      }
      const next = [...prev.equippedSkills, skillId].slice(-3);
      return { ...prev, equippedSkills: next };
    });
  };

  const handleSelectFamiliar = (id: string) => {
    if (!state.familiarUnlocked) return;
    sound.playClick();
    setState((prev) => ({ ...prev, activeFamiliarId: id }));
  };

  const handleTrainFamiliar = (id: string) => {
    if (!state.familiarUnlocked) return;
    const lv = state.ownedFamiliars[id] ?? 1;
    const cost = 220 * lv;
    if (state.gold < cost) return;
    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      gold: prev.gold - cost,
      ownedFamiliars: { ...prev.ownedFamiliars, [id]: lv + 1 },
    }));
  };

  const handlePromoteRank = () => {
    const rank = RANK_TIERS[Math.min(state.rankIndex, RANK_TIERS.length - 1)];
    if (state.level < rank.cap || state.rankIndex >= RANK_TIERS.length - 1) return;
    sound.playUpgrade();
    setState((prev) => ({ ...prev, rankIndex: prev.rankIndex + 1 }));
    showToast(`Promoted to ${RANK_TIERS[state.rankIndex + 1].name}!`);
  };

  const handleCollectIdle = (
    gold: number,
    exp: number,
    extras?: { ore?: number; essence?: number; shards?: number }
  ) => {
    const ore = extras?.ore ?? 0;
    const essence = extras?.essence ?? 0;
    const shards = extras?.shards ?? 0;
    sound.playUpgrade();
    setState((prev) => ({
      ...applyExpAndRewards(prev, gold, exp, shards),
      skillEssence: prev.skillEssence + essence,
      materials: {
        ...prev.materials,
        ore: prev.materials.ore + ore,
      },
      lastIdleCollectAt: Date.now(),
    }));
    const parts = [`${gold}G`, `${exp} EXP`];
    if (ore > 0) parts.push(`+${ore} Ore`);
    if (essence > 0) parts.push(`+${essence} Ess`);
    if (shards > 0) parts.push(`+${shards}✦`);
    showToast(`Collected: ${parts.join(' · ')}`);
  };

  const handleRestCampfire = () => {
    sound.playUpgrade();
    setState((prev) => ({ ...prev, energy: 300 }));
    showToast('Rested at Campfire (300 Energy)');
  };

  const handleSetPrayerFocus = (cls: HeroClassId) => {
    sound.playClick();
    setState((prev) => ({ ...prev, prayerFocusClass: cls }));
  };

  const handleExchangeSeal = () => {
    if (state.starShards < 100) return;
    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      starShards: prev.starShards - 100,
      prayerSeals: prev.prayerSeals + 1,
    }));
    showToast('Converted 100✦ → 1 Prayer Seal');
  };

  const handlePray = (count: 1 | 10): PrayerRewardItem[] | null => {
    if (state.prayerSeals < count) return null;
    sound.playUpgrade();

    const focusClass = state.prayerFocusClass ?? state.heroClass;
    const pool = SKILLS.filter((s) => s.classType === focusClass && s.origin === 'Light');
    const results: PrayerRewardItem[] = [];

    let nextPity = state.prayerPity;
    const nextShards = { ...state.skillShards };
    let nextUnlocked = [...state.unlockedSkills];
    let nextEquippedSkills = [...state.equippedSkills];
    const nextLevels = { ...state.skillLevels };
    let totalEssence = 0;

    for (let i = 0; i < count; i++) {
      nextPity += 1;
      const isPityTrigger = nextPity >= 50;
      if (isPityTrigger) nextPity = 0;

      const lockedPool = pool.filter((s) => !nextUnlocked.includes(s.id));
      const picked =
        (isPityTrigger || Math.random() < 0.45) && lockedPool.length > 0
          ? lockedPool[Math.floor(Math.random() * lockedPool.length)]
          : pool[Math.floor(Math.random() * pool.length)];

      const alreadyUnlocked = nextUnlocked.includes(picked.id);
      let shardsGained = 0;
      let essenceGained = 6;
      let unlockedNow = false;

      if (alreadyUnlocked) {
        // Duplicate unlocked skill pulls convert straight into bonus Skill Essence
        essenceGained = isPityTrigger ? 24 : Math.random() < 0.3 ? 14 : 10;
      } else {
        shardsGained = isPityTrigger ? 5 : Math.random() < 0.25 ? 3 : 1;
        nextShards[picked.id] = (nextShards[picked.id] ?? 0) + shardsGained;
        const costUnlock = picked.unlockCostShards || 5;
        if (isPityTrigger || nextShards[picked.id] >= costUnlock) {
          if (!isPityTrigger) {
            nextShards[picked.id] -= costUnlock;
          }
          nextUnlocked.push(picked.id);
          nextLevels[picked.id] = nextLevels[picked.id] ?? 1;
          unlockedNow = true;
          if (
            !picked.isUltimate &&
            picked.classType === state.heroClass &&
            nextEquippedSkills.length < 3 &&
            !nextEquippedSkills.includes(picked.id)
          ) {
            nextEquippedSkills.push(picked.id);
          }
        }
      }

      totalEssence += essenceGained;

      results.push({
        skillId: picked.id,
        name: picked.name,
        element: picked.element,
        shardsGained,
        essenceGained,
        unlockedNow,
        isFeatured: isPityTrigger || unlockedNow,
      });
    }

    setState((prev) => ({
      ...prev,
      prayerSeals: prev.prayerSeals - count,
      skillEssence: prev.skillEssence + totalEssence,
      prayersToday: prev.prayersToday + count,
      prayerPity: nextPity,
      skillShards: nextShards,
      unlockedSkills: nextUnlocked,
      equippedSkills: nextEquippedSkills,
      skillLevels: nextLevels,
      statsTracker: { ...prev.statsTracker, prayers: prev.statsTracker.prayers + count },
    }));

    return results;
  };

  const handleClaimQuest = (questId: string) => {
    const q = QUESTS.find((item) => item.id === questId);
    if (!q || state.claimedQuests.includes(questId)) return;
    sound.playUpgrade();
    setState((prev) => ({
      ...applyExpAndRewards(prev, q.rewardGold, q.rewardExp, q.rewardShards),
      prayerSeals: prev.prayerSeals + (q.rewardSeals ?? 0),
      skillEssence: prev.skillEssence + (q.rewardEssence ?? 0),
      materials: {
        ...prev.materials,
        ore: prev.materials.ore + (q.rewardOre ?? 0),
      },
      claimedQuests: [...prev.claimedQuests, questId],
    }));
    showToast(`Claimed ${q.title}`);
  };

  const handleChallengeBoss = (stage: StageDef) => {
    sound.playSkill(state.heroClass);
    setActiveLocale(null);
    setTrialStage(stage);
    setActiveTab('portal');
  };

  const handleTravelToContinent = (continentId: string) => {
    setState((prev) => ({ ...prev, currentContinentId: continentId }));
  };

  const handleUseContinentFunction = (continent: ContinentDef) => {
    const fn = continent.specialFunction;
    if (!fn || state.currentContinentId !== continent.id) return;
    if (state.gold < fn.goldCost) {
      showToast(`Need ${fn.goldCost}G`);
      return;
    }

    if (fn.id === 'sunforge_temper') {
      const allSlots: EquipSlot[] = ['weapon', 'offhand', 'helm', 'armor', 'boots'];
      const pickedSlot = allSlots[Math.floor(Math.random() * allSlots.length)];
      const nextLv = (state.slotLevels?.[pickedSlot] ?? 1) + 1;
      sound.playUpgrade();
      setState((prev) => ({
        ...prev,
        gold: prev.gold - fn.goldCost,
        slotLevels: {
          ...prev.slotLevels,
          [pickedSlot]: (prev.slotLevels?.[pickedSlot] ?? 1) + 1,
        },
        statsTracker: { ...prev.statsTracker, enhances: prev.statsTracker.enhances + 1 },
      }));
      const slotLabel = pickedSlot.charAt(0).toUpperCase() + pickedSlot.slice(1);
      showToast(`Tempered ${slotLabel} → +${nextLv}`);
    } else if (fn.id === 'tidal_charter') {
      sound.playUpgrade();
      setState((prev) => ({
        ...applyExpAndRewards(prev, 0, 60, 5),
        prayerSeals: prev.prayerSeals + 1,
        skillEssence: prev.skillEssence + 5,
        gold: prev.gold - fn.goldCost,
      }));
      showToast('Charter: +1 Seal · +5 Essence · +5✦');
    }
  };

  const handleBattleContinent = (continent: ContinentDef) => {
    sound.playSkill(state.heroClass);
    setMapExpanded(false);
    setActiveLocale(null);
    setState((prev) => ({ ...prev, currentContinentId: continent.id }));
    const cp = continent.recommendedCp;
    setTrialStage({
      id: 99,
      code: continent.name.slice(0, 4).toUpperCase(),
      name: continent.name,
      biome: continent.biome,
      element: 'Water',
      recommendedCp: cp,
      enemyName: `${continent.regionTitle} Stalker`,
      bossName: `${continent.harbingerName}, ${continent.harbingerTitle.replace('Harbinger · ', '')}`,
      enemyHp: Math.max(220, Math.round(cp * 0.65)),
      enemyAtk: Math.max(24, Math.round(cp * 0.045)),
      goldReward: Math.max(35, Math.round(cp * 0.04)),
      expReward: Math.max(45, Math.round(cp * 0.05)),
      shardReward: 8,
      continentId: continent.id,
    });
    setActiveTab('portal');
  };

  const handleEnterDungeon = (settlement: SettlementDef) => {
    sound.playSkill(state.heroClass);
    setMapExpanded(false);
    setActiveLocale(null);
    setState((prev) => ({ ...prev, currentContinentId: 'water' }));
    const cp = settlement.recommendedCp ?? 5000;
    setTrialStage({
      id: 6,
      code: 'FROS',
      name: settlement.name,
      biome: 'shrine',
      element: 'Water',
      recommendedCp: cp,
      enemyName: 'Glacial Yeti',
      bossName: settlement.bossName ?? 'Valkor, Frostcrown Warden',
      enemyHp: Math.max(260, Math.round(cp * 0.65)),
      enemyAtk: Math.max(26, Math.round(cp * 0.045)),
      goldReward: Math.max(45, Math.round(cp * 0.04)),
      expReward: Math.max(55, Math.round(cp * 0.05)),
      shardReward: 9,
      contractId: 'contract_frostcrown',
      liberateNodeId: settlement.id,
      encounterLabel: `${settlement.name} Liberated!`,
    });
    setActiveTab('portal');
  };

  const handleStartEscort = (settlement: SettlementDef) => {
    sound.playSkill(state.heroClass);
    setMapExpanded(false);
    setActiveLocale(null);
    setState((prev) => ({ ...prev, currentContinentId: 'water' }));
    const cp = settlement.recommendedCp ?? 1150;
    setTrialStage({
      id: 4,
      code: 'ESCT',
      name: `${settlement.name} Route`,
      biome: 'ruins',
      element: 'Water',
      recommendedCp: cp,
      enemyName: 'Corsair Sea-Raider',
      bossName: `${settlement.name} Ambush Captain`,
      enemyHp: Math.max(180, Math.round(cp * 0.62)),
      enemyAtk: Math.max(22, Math.round(cp * 0.042)),
      goldReward: Math.max(25, Math.round(cp * 0.038)),
      expReward: Math.max(30, Math.round(cp * 0.046)),
      shardReward: 4,
      encounterLabel: `${settlement.name} Secured!`,
    });
    setActiveTab('portal');
  };

  const handleUseHubMarket = (settlement: SettlementDef) => {
    if (state.currentContinentId !== 'water') {
      showToast('Travel to Pelagos first');
      return;
    }

    if (settlement.id === 'valenport') {
      if (state.gold < 150) {
        showToast('Need 150G');
        return;
      }
      sound.playUpgrade();
      setState((prev) => ({
        ...applyExpAndRewards(prev, 0, 60, 5),
        prayerSeals: prev.prayerSeals + 1,
        skillEssence: prev.skillEssence + 5,
        gold: prev.gold - 150,
      }));
      showToast('Charter: +1 Seal · +5 Essence · +5✦');
    } else if (settlement.id === 'reef_trade_city') {
      if (!state.familiarUnlocked || !state.activeFamiliarId) {
        showToast('Familiars unlock in Chapter 1');
        return;
      }
      if (state.gold < 220) {
        showToast('Need 220G');
        return;
      }
      const activePet = FAMILIARS.find((f) => f.id === state.activeFamiliarId);
      const curLv = state.ownedFamiliars[state.activeFamiliarId] ?? 1;
      sound.playUpgrade();
      setState((prev) => ({
        ...prev,
        gold: prev.gold - 220,
        ownedFamiliars: {
          ...prev.ownedFamiliars,
          [prev.activeFamiliarId!]: curLv + 1,
        },
      }));
      showToast(`${activePet?.name ?? 'Familiar'} Lv.${curLv + 1}!`);
    } else if (settlement.id === 'solstice_harbor') {
      if (state.gold < 150) {
        showToast('Need 150G');
        return;
      }
      const slots: EquipSlot[] = ['weapon', 'offhand', 'helm', 'armor', 'boots'];
      const slot = slots[Math.floor(Math.random() * slots.length)];
      const forged = rollLootFromTable(
        PROLOGUE_LOOT_TABLE,
        slot,
        1,
        state.heroClass,
        0
      );
      sound.playUpgrade();
      setState((prev) => ({
        ...prev,
        gold: prev.gold - 150,
        inventory: [forged, ...prev.inventory].slice(0, 40),
        codexGear: Array.from(new Set([...(prev.codexGear ?? []), ...resolveGearCodexTokens(forged)])),
      }));
      showToast(`Smithy Crafted: [T${forged.tier}] ${forged.name}`);
    }
  };

  const handleActivateShrine = (settlement: SettlementDef) => {
    if (state.activatedShrines.includes(settlement.id)) return;
    sound.playUpgrade();
    setState((prev) => ({
      ...applyExpAndRewards(prev, 0, 50, 5),
      prayerSeals: prev.prayerSeals + 1,
      skillEssence: prev.skillEssence + 5,
      activatedShrines: [...prev.activatedShrines, settlement.id],
    }));
    showToast(`${settlement.name} Awakened (+5% Gold/EXP · +1 Seal)`);
  };

  const handleSalvageWreck = (settlement: SettlementDef) => {
    const now = Date.now();
    const last = state.salvagedNodes[settlement.id] ?? 0;
    const remMs = 150_000 - (now - last);
    if (remMs > 0) {
      showToast(`Recovers in ${Math.ceil(remMs / 1000)}s`);
      return;
    }
    const foundGold = 18 + Math.floor(Math.random() * 14);
    const foundShards = 1 + (Math.random() < 0.5 ? 1 : 0);
    const foundOre = Math.random() < 0.35 ? 1 : 0;
    sound.playUpgrade();
    setState((prev) => ({
      ...applyExpAndRewards(prev, foundGold, 20, foundShards),
      materials: { ...prev.materials, ore: prev.materials.ore + foundOre },
      salvagedNodes: { ...prev.salvagedNodes, [settlement.id]: now },
    }));
    showToast(
      `Salvaged +${foundGold}G${foundOre > 0 ? ` · +${foundOre} Ore` : ''} · +${foundShards}✦`
    );
  };

  const handleInteractSmuggler = (action: 'unlock' | 'raid' | 'buy') => {
    if (action === 'unlock') {
      if (state.gold < 100) {
        showToast('Need 100G');
        return;
      }
      sound.playUpgrade();
      setState((prev) => ({
        ...prev,
        gold: prev.gold - 100,
        smugglerUnlocked: true,
      }));
      showToast("Smuggler's Cove unlocked!");
    } else if (action === 'buy') {
      if (!state.smugglerUnlocked) return;
      if (state.gold < 140) {
        showToast('Need 140G');
        return;
      }
      const slots: EquipSlot[] = ['weapon', 'offhand', 'helm', 'armor', 'boots'];
      const slot = slots[Math.floor(Math.random() * slots.length)];
      const relic = rollLootFromTable(
        PROLOGUE_LOOT_TABLE,
        slot,
        1,
        state.heroClass,
        0
      );
      sound.playUpgrade();
      setState((prev) => ({
        ...prev,
        gold: prev.gold - 140,
        inventory: [relic, ...prev.inventory].slice(0, 40),
        codexGear: Array.from(new Set([...(prev.codexGear ?? []), ...resolveGearCodexTokens(relic)])),
      }));
      showToast(`Bought: [T${relic.tier}] ${relic.name}`);
    } else {
      sound.playSkill(state.heroClass);
      setMapExpanded(false);
      setActiveLocale(null);
      setState((prev) => ({ ...prev, currentContinentId: 'water' }));
      setTrialStage({
        id: 5,
        code: 'COVE',
        name: "Smuggler's Cove",
        biome: 'ruins',
        element: 'Water',
        recommendedCp: 2550,
        enemyName: 'Corsair Cutthroat',
        bossName: 'Captain Marlowe, Black-Sail',
        enemyHp: 1150,
        enemyAtk: 98,
        goldReward: 85,
        expReward: 95,
        shardReward: 7,
        encounterLabel: "Smuggler's Cove Plundered!",
      });
      setActiveTab('portal');
    }
  };

  const handleRunContract = (contract: PelagosContractDef) => {
    if (state.completedContracts.includes(contract.id)) return;

    if (contract.kind === 'supply') {
      const cost = contract.goldCost ?? 100;
      if (state.gold < cost) {
        showToast(`Need ${cost}G`);
        return;
      }
      sound.playUpgrade();
      setState((prev) => ({
        ...applyExpAndRewards(prev, contract.rewardGold, contract.rewardExp, contract.rewardShards),
        materials: { ...prev.materials, ore: prev.materials.ore + 1 },
        gold: prev.gold - cost,
        completedContracts: [...prev.completedContracts, contract.id],
      }));
      showToast(`Completed: ${contract.hubName}`);
      return;
    }

    sound.playSkill(state.heroClass);
    setMapExpanded(false);
    setActiveLocale(null);
    setState((prev) => ({ ...prev, currentContinentId: 'water' }));
    setTrialStage({
      id: contract.kind === 'dungeon' ? 6 : 4,
      code: contract.kind === 'dungeon' ? 'FROS' : 'CNTR',
      name: contract.hubName,
      biome: contract.kind === 'dungeon' ? 'shrine' : 'ruins',
      element: 'Water',
      recommendedCp: contract.recommendedCp,
      enemyName: contract.enemyName ?? 'Pelagos Raider',
      bossName: contract.bossName ?? contract.hubName,
      enemyHp: Math.max(200, Math.round(contract.recommendedCp * 0.65)),
      enemyAtk: Math.max(24, Math.round(contract.recommendedCp * 0.045)),
      goldReward: Math.max(30, Math.round(contract.rewardGold / 2)),
      expReward: Math.max(40, Math.round(contract.rewardExp / 2)),
      shardReward: Math.max(3, Math.round(contract.rewardShards / 2)),
      contractId: contract.id,
      outpostId: contract.id === 'contract_ashenfang' ? 'outpost_ashen_fang' : undefined,
      liberateNodeId:
        contract.id === 'contract_frostcrown'
          ? 'frostcrown_spire'
          : contract.id === 'contract_ashenfang'
          ? 'outpost_ashen_fang'
          : undefined,
      encounterLabel: `Contract Complete: ${contract.hubName}`,
    });
    setActiveTab('portal');
  };

  const handleRaidOutpost = (settlement: SettlementDef) => {
    sound.playSkill(state.heroClass);
    setMapExpanded(false);
    setActiveLocale(null);
    setState((prev) => ({ ...prev, currentContinentId: 'water' }));
    const cp = settlement.recommendedCp ?? 1600;
    setTrialStage({
      id: cp >= 3200 ? 6 : cp >= 1800 ? 5 : 4,
      code: 'CAMP',
      name: settlement.name,
      biome: cp >= 2800 ? 'shrine' : 'ruins',
      element: 'Shadow',
      recommendedCp: cp,
      enemyName: 'Eclipse Shadow-Raider',
      bossName: settlement.bossName ?? settlement.name,
      enemyHp: Math.max(220, Math.round(cp * 0.65)),
      enemyAtk: Math.max(24, Math.round(cp * 0.045)),
      goldReward: Math.max(35, Math.round(cp * 0.04)),
      expReward: Math.max(45, Math.round(cp * 0.05)),
      shardReward: cp >= 2800 ? 7 : 5,
      outpostId: settlement.id,
      liberateNodeId: settlement.id,
      contractId: settlement.id === 'outpost_ashen_fang' ? 'contract_ashenfang' : undefined,
      encounterLabel: `${settlement.name} Purged!`,
    });
    setActiveTab('portal');
  };

  const handleLiberateNode = (settlement: SettlementDef) => {
    sound.playSkill(state.heroClass);
    setMapExpanded(false);
    setActiveLocale(null);
    setState((prev) => ({ ...prev, currentContinentId: 'water' }));
    const cp = settlement.recommendedCp ?? (settlement.tier === 'city' ? 2250 : 1150);
    setTrialStage({
      id: cp >= 3200 ? 6 : cp >= 1800 ? 5 : 4,
      code: settlement.tier === 'city' ? 'CITY' : 'TOWN',
      name: settlement.name,
      biome: cp >= 2800 ? 'shrine' : 'ruins',
      element: 'Water',
      recommendedCp: cp,
      enemyName: settlement.tier === 'city' ? 'Abyssal Vanguard' : 'Darkness Occupier',
      bossName: settlement.bossName ?? `${settlement.name} Warlord`,
      enemyHp: Math.max(220, Math.round(cp * 0.65)),
      enemyAtk: Math.max(24, Math.round(cp * 0.045)),
      goldReward: Math.max(32, Math.round(cp * 0.04)),
      expReward: Math.max(42, Math.round(cp * 0.05)),
      shardReward: settlement.tier === 'city' ? 8 : 5,
      liberateNodeId: settlement.id,
      encounterLabel: `${settlement.name} Liberated!`,
    });
    setActiveTab('portal');
  };

  const handleReadLore = (settlement: SettlementDef) => {
    if (state.discoveredLore.includes(settlement.id)) return;
    sound.playUpgrade();
    setState((prev) => ({
      ...applyExpAndRewards(prev, 0, 50, 5),
      prayerSeals: prev.prayerSeals + 1,
      skillEssence: prev.skillEssence + 5,
      discoveredLore: [...prev.discoveredLore, settlement.id],
    }));
    showToast('Chronicle Discovered (+5 Ess · +1 Seal)');
  };

  const handleDefendPrologue = () => {
    sound.playSkill(state.heroClass);
    setMapExpanded(false);
    setActiveLocale(null);
    setState((prev) => ({ ...prev, currentContinentId: 'water' }));
    const cp = 650;
    setTrialStage({
      id: 3,
      code: 'PRLG',
      name: 'Valenport Siege',
      biome: 'ruins',
      element: 'Earth',
      recommendedCp: cp,
      enemyName: 'Darkness Siegebreaker',
      bossName: 'Siegebreaker Vorn',
      enemyHp: Math.round(cp * 0.65),
      enemyAtk: Math.round(cp * 0.045),
      goldReward: 40,
      expReward: 50,
      shardReward: 5,
      liberateNodeId: 'valenport_prologue',
      encounterLabel: 'Valenport Defended!',
    });
    setActiveTab('portal');
  };

  const handleExploreTiles = useCallback((localeId: string, tileKeys: string[]) => {
    setState((prev) => {
      const existing = prev.localeExplored[localeId] ?? [];
      const merged = Array.from(new Set([...existing, ...tileKeys]));
      if (merged.length === existing.length) return prev;
      return {
        ...prev,
        localeExplored: {
          ...prev.localeExplored,
          [localeId]: merged,
        },
      };
    });
  }, []);

  const handleGatherMaterial = useCallback(
    (material: keyof MaterialBag, amount: number, energyCost: number): boolean => {
      if (state.energy < energyCost) return false;
      setState((prev) => {
        if (prev.energy < energyCost) return prev;
        return {
          ...prev,
          energy: Math.max(0, prev.energy - energyCost),
          materials: {
            ...prev.materials,
            [material]: (prev.materials[material] ?? 0) + amount,
          },
        };
      });
      return true;
    },
    [state.energy]
  );

  const handleRestoreEnergy = useCallback((amount: number) => {
    setState((prev) => ({
      ...prev,
      energy: Math.min(300, prev.energy + amount),
    }));
  }, []);

  const handlePuzzleReward = useCallback(
    (_localeId: string, gold: number, shards: number) => {
      setState((prev) => ({
        ...applyExpAndRewards(prev, gold, 30, shards),
        skillEssence: prev.skillEssence + 4,
      }));
    },
    [applyExpAndRewards]
  );

  const handleCraftOreGear = () => {
    if (state.materials.ore < 6 || state.gold < 120) {
      showToast('Need 6 Ore & 120G');
      return;
    }
    const slots: EquipSlot[] = ['weapon', 'offhand', 'helm', 'armor', 'boots'];
    const slot = slots[Math.floor(Math.random() * slots.length)];
    const crafted = rollLootFromTable(
      PROLOGUE_LOOT_TABLE,
      slot,
      1,
      state.heroClass,
      0
    );
    sound.playUpgrade();
    setState((prev) => ({
      ...prev,
      gold: prev.gold - 120,
      materials: {
        ...prev.materials,
        ore: prev.materials.ore - 6,
      },
      inventory: [crafted, ...prev.inventory].slice(0, 40),
      codexGear: Array.from(new Set([...(prev.codexGear ?? []), ...resolveGearCodexTokens(crafted)])),
    }));
    showToast(`Forged: [T${crafted.tier}] ${crafted.name}`);
  };

  const handleOreEnhanceBest = () => {
    const slots = (['weapon', 'offhand', 'helm', 'armor', 'boots'] as EquipSlot[])
      .map((slot) => ({ slot, level: state.slotLevels?.[slot] ?? 1 }))
      .sort((a, b) => a.level - b.level);

    const affordable = slots.find((entry) =>
      canAffordGearUpgrade(getSlotUpgradeCost(entry.level), state.materials, state.gold)
    );
    if (!affordable) {
      const sample = slots[0];
      const sampleCost = getSlotUpgradeCost(sample.level);
      if (sampleCost.astralOre > state.materials.astralOre) {
        showToast('Need Astral Ore');
      } else if (sampleCost.refinedOre > state.materials.refinedOre) {
        showToast(`Need ${sampleCost.refinedOre} Refined Ore for +${sample.level + 1}`);
      } else if (sampleCost.ore > state.materials.ore) {
        showToast(`Need ${sampleCost.ore} Ore`);
      } else {
        showToast(`Need ${sampleCost.gold}G`);
      }
      return;
    }

    handleEnhanceSlot(affordable.slot);
  };

  const handleStartLocaleEncounter = (settlement: SettlementDef, isBoss: boolean) => {
    sound.playSkill(state.heroClass);
    setActiveLocale(null);
    const cp = settlement.recommendedCp ?? 850;
    if (isBoss) {
      if (settlement.tier === 'dungeon') {
        handleEnterDungeon(settlement);
      } else if (settlement.tier === 'outpost') {
        handleRaidOutpost(settlement);
      } else {
        handleLiberateNode(settlement);
      }
      return;
    }
    const patrolCp = Math.round(cp * 0.72);
    setTrialStage({
      id: 2,
      code: 'ZONE',
      name: settlement.name,
      biome: 'ruins',
      element: 'Water',
      recommendedCp: patrolCp,
      enemyName: 'Corsair Patrol',
      bossName: `${settlement.name} Scout`,
      enemyHp: Math.max(135, Math.round(patrolCp * 0.55)),
      enemyAtk: Math.max(18, Math.round(patrolCp * 0.04)),
      goldReward: Math.max(18, Math.round(patrolCp * 0.032)),
      expReward: Math.max(25, Math.round(patrolCp * 0.04)),
      shardReward: 2,
      encounterLabel: `Cleared ${settlement.name} Patrol`,
    });
    setActiveTab('portal');
  };

  const handleSetCombatMode = (mode: CombatMode) => {
    sound.playClick();
    setState((prev) => ({ ...prev, combatMode: mode }));
  };

  const canUpgradeAnySkill = SKILLS.some((s) => {
    if (s.origin === 'Dark' || s.classType !== state.heroClass) return false;
    const unlocked = state.unlockedSkills.includes(s.id);
    if (unlocked) {
      const lv = state.skillLevels[s.id] ?? 1;
      return (
        state.skillEssence >= getSkillUpgradeEssenceCost(lv) &&
        state.gold >= getSkillUpgradeGoldCost(lv)
      );
    }
    const shardCost = s.unlockCostShards || 5;
    return (state.skillShards[s.id] ?? 0) >= shardCost;
  });

  const canUpgradeFamiliar =
    state.familiarUnlocked &&
    Object.entries(state.ownedFamiliars).some(([, lv]) => state.gold >= 220 * lv);

  const hasQuestAlert = QUESTS.some((q) => {
    if (state.claimedQuests.includes(q.id)) return false;
    const metricVal =
      q.metric === 'kills'
        ? state.statsTracker.kills
        : q.metric === 'enhances'
        ? state.statsTracker.enhances
        : q.metric === 'prayers'
        ? state.statsTracker.prayers
        : q.metric === 'bosses'
        ? state.statsTracker.bosses
        : state.highestStage;
    return metricVal >= q.target;
  });

  const hasSanctuaryAlert =
    state.prayerSeals > 0 || Date.now() - state.lastIdleCollectAt > 30 * 1000;
  const isMapViewVisible = (activeTab === 'map' || activeTab === 'character') && !activeLocale;
  const isWorldMapPaused =
    !isMapViewVisible || Boolean(trialStage) || drawer !== 'none' || Boolean(selectedSlot);

  const isLocaleLiberated = (s: SettlementDef) =>
    !s.occupiedByDarkness ||
    state.reclaimedContinents.includes('water') ||
    state.liberatedNodes.includes(s.id) ||
    state.clearedOutposts.includes(s.id);

  const prologueCleared =
    state.reclaimedContinents.includes('water') ||
    state.liberatedNodes.includes('valenport_prologue');

  return (
    <div className="min-h-screen bg-[#131720] bg-halftone-dark text-[#EEF2F7] pb-24 lg:pb-8">
      <header className="hidden lg:flex max-w-7xl mx-auto px-6 pt-5 pb-3 items-center justify-between gap-8">
        <span className="text-lg font-extrabold tracking-tight font-pixel text-white whitespace-nowrap shrink-0">
          Sword X Staff
        </span>

        <nav className="flex items-center gap-6 text-xs font-bold font-pixel text-slate-400">
          <button
            type="button"
            onClick={() => setActiveTab('map')}
            className={`whitespace-nowrap shrink-0 ${
              activeTab === 'map' || activeTab === 'character' ? 'text-sky-300' : 'hover:text-[#B9D86A]'
            }`}
          >
            World Map
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('portal')}
            className={`whitespace-nowrap shrink-0 ${
              activeTab === 'portal' ? 'text-[#B9D86A]' : 'hover:text-[#B9D86A]'
            }`}
          >
            Adventure
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settlement')}
            className={`whitespace-nowrap shrink-0 ${
              activeTab === 'settlement' || activeTab === 'sanctuary'
                ? 'text-pink-300'
                : 'hover:text-[#B9D86A]'
            }`}
          >
            Settlement
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tome')}
            className={`whitespace-nowrap shrink-0 ${
              activeTab === 'tome' ? 'text-[#B9D86A]' : 'hover:text-[#B9D86A]'
            }`}
          >
            Quests
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('arena')}
            className={`whitespace-nowrap shrink-0 ${
              activeTab === 'arena' ? 'text-amber-300' : 'hover:text-[#B9D86A]'
            }`}
          >
            Trials
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('codex')}
            className={`whitespace-nowrap shrink-0 ${
              activeTab === 'codex' ? 'text-[#B9D86A]' : 'hover:text-[#B9D86A]'
            }`}
          >
            Codex
          </button>
        </nav>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setActiveTab('portal');
          }}
          className="px-4 py-1.5 rounded-lg bg-[#B9D86A] text-[#0B0E14] text-xs font-extrabold font-pixel whitespace-nowrap shrink-0"
        >
          Battle
        </button>
      </header>

      <ResourceHeaderBar state={state} />

      <main className="max-w-xl mx-auto lg:max-w-7xl lg:px-6 lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start lg:pt-3">
        <div className="lg:col-span-5">
          <div className={activeTab === 'character' ? 'block' : 'hidden lg:block'}>
            <CharacterStage
              state={state}
              stats={stats}
              onSelectSlot={(slot) => {
                sound.playClick();
                setSelectedSlot(slot);
              }}
              onOpenSkill={() => {
                sound.playClick();
                setDrawer('skill');
              }}
              onOpenClass={() => {
                sound.playClick();
                setDrawer('class');
              }}
              onOpenFamiliar={() => {
                sound.playClick();
                setDrawer('familiar');
              }}
              onOpenOutfit={() => {
                sound.playClick();
                setDrawer('outfit');
              }}
              onOpenStatsDetail={() => {
                sound.playClick();
                setDrawer('stats');
              }}
              onOpenProfile={() => {
                sound.playClick();
                setShowProfile(true);
              }}
              onPromoteRank={handlePromoteRank}
              onAutoEquip={handleAutoEquip}
              onToggleSound={() => setState((p) => ({ ...p, soundEnabled: !p.soundEnabled }))}
              canUpgradeAnySkill={canUpgradeAnySkill}
              canUpgradeFamiliar={canUpgradeFamiliar}
            />
          </div>

          <BottomDock
            activeTab={activeTab}
            onSelectTab={(tab) => {
              sound.playClick();
              setActiveTab(tab);
            }}
            heroClass={state.heroClass}
            outfitId={state.outfitId}
            equipped={state.equipped}
            hasSanctuaryAlert={hasSanctuaryAlert}
            hasQuestAlert={hasQuestAlert}
          />
        </div>

        <div
          className={`lg:col-span-7 px-3 pt-3 lg:px-0 lg:pt-0 ${
            activeTab === 'character' ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className={isMapViewVisible ? 'block' : 'hidden'}>
            <WorldMap3D
              currentContinentId={state.currentContinentId}
              reclaimedContinents={state.reclaimedContinents}
              activatedShrines={state.activatedShrines}
              salvagedNodes={state.salvagedNodes}
              completedContracts={state.completedContracts}
              clearedOutposts={state.clearedOutposts}
              liberatedNodes={state.liberatedNodes}
              discoveredLore={state.discoveredLore}
              smugglerUnlocked={state.smugglerUnlocked}
              heroClass={state.heroClass}
              outfitId={state.outfitId}
              equipped={state.equipped}
              combatPower={stats.combatPower}
              gold={state.gold}
              isExpanded={mapExpanded}
              isPaused={isWorldMapPaused}
              onToggleExpand={() => setMapExpanded((v) => !v)}
              onEnterLocale={(settlement) => {
                sound.playClick();
                setMapExpanded(false);
                setActiveLocale(settlement);
              }}
              onTravelToContinent={handleTravelToContinent}
              onBattleContinent={handleBattleContinent}
              onUseContinentFunction={handleUseContinentFunction}
              onEnterDungeon={handleEnterDungeon}
              onStartEscort={handleStartEscort}
              onUseHubMarket={handleUseHubMarket}
              onActivateShrine={handleActivateShrine}
              onSalvageWreck={handleSalvageWreck}
              onInteractSmuggler={handleInteractSmuggler}
              onRunContract={handleRunContract}
              onRaidOutpost={handleRaidOutpost}
              onLiberateNode={handleLiberateNode}
              onReadLore={handleReadLore}
              onDefendPrologue={handleDefendPrologue}
            />
          </div>

          {(activeTab === 'map' || activeTab === 'character') && activeLocale && (
            <LocaleMapView
              settlement={activeLocale}
              state={state}
              isLiberated={isLocaleLiberated(activeLocale)}
              prologueCleared={prologueCleared}
              onExit={() => setActiveLocale(null)}
              onExploreTiles={handleExploreTiles}
              onGatherMaterial={handleGatherMaterial}
              onRestoreEnergy={handleRestoreEnergy}
              onPuzzleReward={handlePuzzleReward}
              onCraftOreGear={handleCraftOreGear}
              onOreEnhanceBest={handleOreEnhanceBest}
              onAutoEquip={handleAutoEquip}
              onOpenSkills={() => setDrawer('skill')}
              onOpenClass={() => setDrawer('class')}
              onUseHubMarket={handleUseHubMarket}
              onDefendPrologue={handleDefendPrologue}
              onStartEncounter={handleStartLocaleEncounter}
            />
          )}

          {activeTab === 'tome' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('tome')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#B9D86A] text-[#0B0E14] text-xs font-extrabold font-pixel"
                >
                  Quests
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('arena')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#1B202C] border border-slate-700 text-slate-300 hover:text-white text-xs font-extrabold font-pixel"
                >
                  Trials
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('codex')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#1B202C] border border-slate-700 text-slate-300 hover:text-white text-xs font-extrabold font-pixel"
                >
                  Codex
                </button>
              </div>
              <QuestsView state={state} onClaimQuest={handleClaimQuest} />
            </div>
          )}

          {activeTab === 'settlement' && (
            <SettlementView
              state={state}
              stats={stats}
              onCollectIdle={handleCollectIdle}
              onRestCampfire={handleRestCampfire}
              onPray={handlePray}
              onSetPrayerFocus={handleSetPrayerFocus}
              onExchangeSeal={handleExchangeSeal}
              onUnlockSkillWithShards={handleUnlockSkillWithShards}
              onUpgradeSkill={handleUpgradeSkill}
              onSmeltRefinedOre={handleSmeltRefinedOre}
              onBuyOre={handleBuyOre}
              onEquipItem={handleEquipItem}
              onSellItem={handleSellItem}
              onSalvageItem={handleSalvageItem}
              onAutoEquip={handleAutoEquip}
              onSellAllLower={handleSellAllLower}
              onSalvageAllLower={handleSalvageAllLower}
              onNavigate={(tab) => {
                sound.playClick();
                setActiveTab(tab);
              }}
            />
          )}

          {activeTab === 'sanctuary' && (
            <SanctuaryView
              state={state}
              onBackToSettlement={() => setActiveTab('settlement')}
              onCollectIdle={handleCollectIdle}
              onRestCampfire={handleRestCampfire}
              onPray={handlePray}
              onSetPrayerFocus={handleSetPrayerFocus}
              onExchangeSeal={handleExchangeSeal}
              onUnlockSkillWithShards={handleUnlockSkillWithShards}
              onUpgradeSkill={handleUpgradeSkill}
              onSmeltRefinedOre={handleSmeltRefinedOre}
              onBuyOre={handleBuyOre}
              onEquipItem={handleEquipItem}
              onSellItem={handleSellItem}
              onSalvageItem={handleSalvageItem}
              onAutoEquip={handleAutoEquip}
              onSellAllLower={handleSellAllLower}
              onSalvageAllLower={handleSalvageAllLower}
            />
          )}

          {activeTab === 'arena' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('tome')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#1B202C] border border-slate-700 text-slate-300 hover:text-white text-xs font-extrabold font-pixel"
                >
                  Quests
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('arena')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#B9D86A] text-[#0B0E14] text-xs font-extrabold font-pixel"
                >
                  Trials
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('codex')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#1B202C] border border-slate-700 text-slate-300 hover:text-white text-xs font-extrabold font-pixel"
                >
                  Codex
                </button>
              </div>
              <TrialsView
                stats={stats}
                highestStage={state.highestStage}
                onChallengeBoss={handleChallengeBoss}
              />
            </div>
          )}

          {activeTab === 'codex' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('tome')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#1B202C] border border-slate-700 text-slate-300 hover:text-white text-xs font-extrabold font-pixel"
                >
                  Quests
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('arena')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#1B202C] border border-slate-700 text-slate-300 hover:text-white text-xs font-extrabold font-pixel"
                >
                  Trials
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('codex')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#B9D86A] text-[#0B0E14] text-xs font-extrabold font-pixel"
                >
                  Codex
                </button>
              </div>
              <CodexView state={state} />
            </div>
          )}

          {activeTab === 'portal' && (
            <BattleArena
              state={state}
              stats={stats}
              trialStage={trialStage}
              onExitTrial={() => setTrialStage(null)}
              onToggleAuto={() => setState((p) => ({ ...p, autoBattle: !p.autoBattle }))}
              onSetCombatMode={handleSetCombatMode}
              onSelectStage={(stageId) => {
                setTrialStage(null);
                setState((p) => ({
                  ...p,
                  currentStage: Math.max(1, Math.min(STAGES.length, stageId)),
                }));
              }}
              onVictoryRewards={handleVictoryRewards}
              onKillCount={handleKillCount}
            />
          )}
        </div>
      </main>

      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#10141C] text-[#B9D86A] text-xs font-bold font-pixel shadow-xl border-2 border-[#B9D86A] pointer-events-none">
          {toast}
        </div>
      )}

      {selectedSlot && (
        <EquipmentModal
          slot={selectedSlot}
          state={state}
          onClose={() => setSelectedSlot(null)}
          onEnhance={handleEnhanceSlot}
          onUnequip={handleUnequipSlot}
          onEquip={handleEquipItem}
          onAutoEquip={handleAutoEquip}
          onSell={handleSellItem}
          onSalvage={handleSalvageItem}
          onOpenCodex={() => {
            sound.playClick();
            setSelectedSlot(null);
            setActiveTab('codex');
          }}
        />
      )}

      {drawer === 'class' && (
        <ClassModal state={state} onClose={() => setDrawer('none')} onSwitchClass={handleSwitchClass} />
      )}

      {drawer === 'skill' && (
        <SkillModal
          state={state}
          onClose={() => setDrawer('none')}
          onUpgradeSkill={handleUpgradeSkill}
          onUnlockSkillWithShards={handleUnlockSkillWithShards}
          onToggleEquipSkill={handleToggleEquipSkill}
        />
      )}

      {drawer === 'familiar' && (
        <FamiliarModal
          state={state}
          onClose={() => setDrawer('none')}
          onSelectFamiliar={handleSelectFamiliar}
          onTrainFamiliar={handleTrainFamiliar}
        />
      )}

      {drawer === 'outfit' && (
        <OutfitModal
          state={state}
          onClose={() => setDrawer('none')}
          onSelectOutfit={(id) => {
            sound.playClick();
            setState((p) => ({ ...p, outfitId: id }));
          }}
        />
      )}

      {drawer === 'stats' && (
        <StatsModal stats={stats} state={state} onClose={() => setDrawer('none')} />
      )}

      {showProfile && (
        <ProfileModal
          state={state}
          onClose={() => setShowProfile(false)}
          onRename={(name) => setState((p) => ({ ...p, heroName: name }))}
          onResetSave={() => {
            const fresh = createInitialState();
            setState(fresh);
            setTrialStage(null);
            setActiveLocale(null);
            showToast('Started fresh at Lv.1');
          }}
        />
      )}
    </div>
  );
}
