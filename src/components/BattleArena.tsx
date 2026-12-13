import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Wind,
} from 'lucide-react';
import {
  CombatMode,
  ComputedStats,
  GameState,
  GearItem,
  SkillDef,
  StageDef,
} from '../types/game';
import {
  FAMILIARS,
  HERO_CLASSES,
  PROLOGUE_LOOT_TABLE,
  SKILLS,
  STAGES,
  getDefaultSkillsForClass,
  getElementMultiplier,
  getSkillScaling,
  rollLootFromTable,
} from '../data/gameData';
import { formatCompact } from '../utils/format';
import { sound } from '../utils/sound';
import { FamiliarSprite, HeroSprite, MonsterSprite } from './GameArt';
import { SkillEmblem } from './SkillEmblem';
import { ActiveSkillVfx, SkillBattleVfx } from './SkillBattleVfx';

interface FloatingText {
  id: number;
  text: string;
  isCrit?: boolean;
  isHeal?: boolean;
  isWeak?: boolean;
  xOffset: number;
  yOffset: number;
  side: 'hero' | 'enemy';
}

interface DangerTelegraph {
  x: number;
  y: number;
  radius: number;
  progress: number;
}

interface BattleArenaProps {
  state: GameState;
  stats: ComputedStats;
  trialStage: StageDef | null;
  onExitTrial: () => void;
  onToggleAuto: () => void;
  onSetCombatMode: (mode: CombatMode) => void;
  onSelectStage: (stageId: number) => void;
  onVictoryRewards: (rewards: {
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
  }) => void;
  onKillCount: () => void;
}

export const BattleArena: React.FC<BattleArenaProps> = ({
  state,
  stats,
  trialStage,
  onExitTrial,
  onToggleAuto,
  onSetCombatMode,
  onSelectStage,
  onVictoryRewards,
  onKillCount,
}) => {
  const activeStage: StageDef =
    trialStage ?? STAGES.find((s) => s.id === state.currentStage) ?? STAGES[0];

  const [wave, setWave] = useState<number>(trialStage ? 3 : 1);
  const [heroHp, setHeroHp] = useState<number>(stats.maxHp);
  const [enemyHp, setEnemyHp] = useState<number>(activeStage.enemyHp);
  const [enemyMaxHp, setEnemyMaxHp] = useState<number>(activeStage.enemyHp);
  const [cooldowns, setCooldowns] = useState<Record<string, number>>({});
  const [lightCharge, setLightCharge] = useState<number>(0);
  const [guarding, setGuarding] = useState<boolean>(false);
  const [turnPhase, setTurnPhase] = useState<'hero' | 'enemy'>('hero');
  const [enemyIntent, setEnemyIntent] = useState<'strike' | 'heavy'>('strike');
  const [heroAction, setHeroAction] = useState<'idle' | 'attack' | 'hit'>('idle');
  const [enemyHit, setEnemyHit] = useState<boolean>(false);
  const [slashColor, setSlashColor] = useState<string | null>(null);
  const [heroGlowColor, setHeroGlowColor] = useState<string | null>(null);
  const [isUltimateCast, setIsUltimateCast] = useState<boolean>(false);
  const [activeVfx, setActiveVfx] = useState<ActiveSkillVfx | null>(null);
  const [arenaShake, setArenaShake] = useState<'none' | 'hit' | 'ult'>('none');
  const [skillCallout, setSkillCallout] = useState<{ id: number; skill: SkillDef } | null>(null);
  const [ultCutIn, setUltCutIn] = useState<{ id: number; skill: SkillDef } | null>(null);
  const [popups, setPopups] = useState<FloatingText[]>([]);
  const [battleLog, setBattleLog] = useState<string>('Ready');
  const [defeated, setDefeated] = useState<boolean>(false);

  const [heroPos, setHeroPos] = useState<{ x: number; y: number }>({ x: 24, y: 58 });
  const [enemyPos, setEnemyPos] = useState<{ x: number; y: number }>({ x: 76, y: 54 });
  const [dashCd, setDashCd] = useState<number>(0);
  const [invulnUntil, setInvulnUntil] = useState<number>(0);
  const [telegraph, setTelegraph] = useState<DangerTelegraph | null>(null);

  const popupCounter = useRef(1);
  const vfxCounter = useRef(1);
  const statsRef = useRef(stats);
  statsRef.current = stats;
  const heroPosRef = useRef(heroPos);
  heroPosRef.current = heroPos;
  const enemyPosRef = useRef(enemyPos);
  enemyPosRef.current = enemyPos;
  const enemyHpRef = useRef(enemyHp);
  enemyHpRef.current = enemyHp;
  const invulnRef = useRef(invulnUntil);
  invulnRef.current = invulnUntil;
  const keysPressedRef = useRef<Set<string>>(new Set());
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const victoryLockRef = useRef(false);

  const isBossWave = wave === 3 || Boolean(trialStage);

  const activeLoadout = useMemo(() => {
    const fallback = getDefaultSkillsForClass(state.heroClass);
    const elemSkills = state.equippedSkills
      .map((id) =>
        SKILLS.find((s) => s.id === id && s.classType === state.heroClass && !s.isUltimate)
      )
      .filter((s): s is SkillDef => Boolean(s))
      .slice(0, 3);
    const resolvedElems =
      elemSkills.length > 0
        ? elemSkills
        : fallback.equippedSkills
            .map((id) => SKILLS.find((s) => s.id === id))
            .filter((s): s is SkillDef => Boolean(s));
    const ult =
      SKILLS.find((s) => s.id === state.equippedUltimate && s.classType === state.heroClass) ??
      SKILLS.find((s) => s.id === fallback.equippedUltimate)!;
    return { elemSkills: resolvedElems, ult };
  }, [state.equippedSkills, state.equippedUltimate, state.heroClass]);

  const spawnEnemyForWave = useCallback(
    (stageObj: StageDef, targetWave: number, isTrialMode: boolean) => {
      const bossMult =
        targetWave === 3 ? (isTrialMode ? 3.0 : 2.6) : targetWave === 2 ? 1.35 : 1.0;
      const hp = Math.round(stageObj.enemyHp * bossMult);
      victoryLockRef.current = false;
      setEnemyMaxHp(hp);
      setEnemyHp(hp);
      setEnemyPos({ x: 76, y: 54 });
      setTelegraph(null);
      setTurnPhase('hero');
      setEnemyIntent(targetWave === 3 ? 'heavy' : 'strike');
    },
    []
  );

  useEffect(() => {
    const startWave = trialStage ? 3 : 1;
    setWave(startWave);
    setHeroHp(statsRef.current.maxHp);
    setHeroPos({ x: 24, y: 58 });
    setDefeated(false);
    setCooldowns({});
    setLightCharge(0);
    setGuarding(false);
    spawnEnemyForWave(activeStage, startWave, Boolean(trialStage));
    setBattleLog(
      trialStage ? `${trialStage.bossName}` : `${activeStage.code} · ${activeStage.name}`
    );
  }, [activeStage, trialStage, spawnEnemyForWave]);

  useEffect(() => {
    setCooldowns({});
  }, [state.combatMode]);

  useEffect(() => {
    setHeroHp((prev) => Math.min(prev, stats.maxHp));
  }, [stats.maxHp]);

  const addPopup = useCallback(
    (
      text: string,
      side: 'hero' | 'enemy',
      isCrit = false,
      isHeal = false,
      isWeak = false,
      xOffset?: number,
      yOffset?: number
    ) => {
      const id = popupCounter.current++;
      const resolvedX = xOffset ?? Math.round((Math.random() - 0.5) * 20);
      const resolvedY = yOffset ?? Math.round((Math.random() - 0.5) * 8);
      setPopups((prev) => [
        ...prev.slice(-9),
        { id, text, side, isCrit, isHeal, isWeak, xOffset: resolvedX, yOffset: resolvedY },
      ]);
      window.setTimeout(() => {
        setPopups((prev) => prev.filter((p) => p.id !== id));
      }, 860);
    },
    []
  );

  const rollLootDrop = useCallback(
    (isBoss: boolean): GearItem | undefined => {
      const chance = trialStage ? 0.55 : isBoss ? 0.35 : 0.08;
      if (Math.random() > chance) return undefined;
      const slots = ['weapon', 'offhand', 'helm', 'armor', 'boots'] as const;
      const slot = slots[Math.floor(Math.random() * slots.length)];
      return rollLootFromTable(PROLOGUE_LOOT_TABLE, slot, 1, state.heroClass, 0);
    },
    [state.heroClass, trialStage]
  );

  const handleEnemyDefeated = useCallback(() => {
    if (victoryLockRef.current) return;
    victoryLockRef.current = true;

    onKillCount();
    const isBoss = wave === 3 || Boolean(trialStage);
    const gold = Math.round(
      activeStage.goldReward * (isBoss ? (trialStage ? 1.8 : 1.5) : 0.55)
    );
    const exp = Math.round(
      activeStage.expReward * (isBoss ? (trialStage ? 1.9 : 1.5) : 0.75)
    );
    const shards = isBoss
      ? Math.max(1, Math.round(activeStage.shardReward * (trialStage ? 1.2 : 0.65)))
      : Math.random() < 0.35
      ? 1
      : 0;
    const essence = isBoss
      ? 2 + Math.ceil(activeStage.id * 0.7)
      : Math.random() < 0.6
      ? 1
      : 0;
    const ore = isBoss ? 1 : Math.random() < 0.25 ? 1 : 0;
    const refinedOre = isBoss && activeStage.id >= 3 && Math.random() < 0.4 ? 1 : 0;
    const seals = isBoss ? 1 : 0;
    const droppedGear = rollLootDrop(isBoss);

    onVictoryRewards({
      gold,
      exp,
      shards,
      essence,
      ore,
      refinedOre,
      seals,
      isBoss,
      stageClearedId: !trialStage && isBoss ? activeStage.id : undefined,
      droppedGear,
      isTrial: Boolean(trialStage),
      defeatedEnemyName: isBoss
        ? trialStage?.bossName ?? activeStage.bossName
        : activeStage.enemyName,
    });

    const lootSummary = [
      `+${formatCompact(gold)}G`,
      ore > 0 ? `+${ore} Ore` : null,
      refinedOre > 0 ? `+${refinedOre} Ref` : null,
      `+${essence} Ess`,
      seals > 0 ? '+1 Seal' : null,
    ]
      .filter(Boolean)
      .join(' · ');

    setBattleLog(
      droppedGear
        ? `Drop: [T${droppedGear.tier}] ${droppedGear.name}${ore > 0 ? ` (+${ore} Ore)` : ''}`
        : lootSummary
    );

    if (trialStage) {
      sound.playUpgrade();
      onExitTrial();
      return;
    }

    const nextWave = wave >= 3 ? 1 : wave + 1;
    setWave(nextWave);
    if (wave >= 3) {
      setHeroHp((hp) =>
        Math.min(statsRef.current.maxHp, hp + Math.round(statsRef.current.maxHp * 0.4))
      );
    }
    spawnEnemyForWave(activeStage, nextWave, false);
  }, [
    activeStage,
    onExitTrial,
    onKillCount,
    onVictoryRewards,
    rollLootDrop,
    spawnEnemyForWave,
    trialStage,
    wave,
  ]);

  const dealDamageToEnemy = useCallback(
    (
      multiplier: number,
      flatBonus = 0,
      color?: string,
      hits = 1,
      element?: SkillDef['element'],
      isSkill = false,
      isUltimate = false
    ) => {
      if (defeated || victoryLockRef.current) return;
      const s = statsRef.current;
      const isCrit = Math.random() * 100 < s.critRate;
      const critMult = isCrit ? s.critDmg / 100 : 1;
      const elMult = element ? getElementMultiplier(element, activeStage.element) : 1;
      const isWeak = elMult > 1.05;
      const variance = 0.94 + Math.random() * 0.12;
      const baseDmg = flatBonus + s.atk * multiplier;
      const totalDmg = Math.max(6, Math.round(baseDmg * critMult * elMult * variance));
      const vfxColor = color ?? HERO_CLASSES[state.heroClass].accentColor;
      const hitCount = Math.max(1, hits);

      setHeroAction('attack');
      setEnemyHit(true);
      setSlashColor(vfxColor);

      if (isSkill || isUltimate) {
        const vfxId = vfxCounter.current++;
        setHeroGlowColor(vfxColor);
        setIsUltimateCast(isUltimate);
        setActiveVfx({
          id: vfxId,
          color: vfxColor,
          element: element ?? 'Light',
          classType: state.heroClass,
          hits: hitCount,
          isUltimate,
          isCrit,
        });
        setArenaShake(isUltimate ? 'ult' : 'hit');

        window.setTimeout(() => {
          setHeroGlowColor(null);
          setIsUltimateCast(false);
        }, isUltimate ? 720 : 460);
        window.setTimeout(() => {
          setActiveVfx((cur) => (cur?.id === vfxId ? null : cur));
        }, isUltimate ? 660 : 480);
        window.setTimeout(() => {
          setArenaShake('none');
        }, isUltimate ? 420 : 250);
      } else if (isCrit) {
        setArenaShake('hit');
        window.setTimeout(() => setArenaShake('none'), 220);
      }

      window.setTimeout(() => {
        setHeroAction('idle');
        setEnemyHit(false);
        setSlashColor(null);
      }, isUltimate ? 440 : 240);

      // Split totalDmg cleanly into individual staggered pixel hit numbers
      const perHit = Math.floor(totalDmg / hitCount);
      const remainder = totalDmg - perHit * hitCount;
      const xStaggers = [-18, 18, -4, 14, -14];

      for (let i = 0; i < hitCount; i++) {
        const partDmg = Math.max(1, perHit + (i === hitCount - 1 ? remainder : 0));
        const isFinalHit = i === hitCount - 1;
        const delayMs = i * 115;

        const spawnHit = () => {
          sound.playHit(isCrit && isFinalHit);
          if (i > 0) {
            setEnemyHit(true);
            window.setTimeout(() => setEnemyHit(false), 120);
          }
          const prefix = isCrit && isFinalHit ? 'CRIT ' : isWeak && isFinalHit ? 'WEAK ' : '';
          const suffix = isCrit && isFinalHit ? '!' : isWeak && isFinalHit ? '!' : '';
          addPopup(
            `${prefix}${formatCompact(partDmg)}${suffix}`,
            'enemy',
            isCrit && isFinalHit,
            false,
            isWeak && isFinalHit,
            xStaggers[i % xStaggers.length],
            -i * 7
          );
        };

        if (delayMs === 0) {
          spawnHit();
        } else {
          window.setTimeout(spawnHit, delayMs);
        }
      }

      setEnemyHp((prev) => {
        const next = prev - totalDmg;
        if (next <= 0) {
          window.setTimeout(() => handleEnemyDefeated(), Math.min(260, 80 + (hitCount - 1) * 70));
          return 0;
        }
        return next;
      });
    },
    [activeStage.element, addPopup, defeated, handleEnemyDefeated, state.heroClass]
  );

  const applyEnemyStrikeToHero = useCallback(
    (heavy = false, guardActive = false) => {
      if (defeated || victoryLockRef.current) return;
      const bossMult = isBossWave ? 1.45 : wave === 2 ? 1.12 : 1;
      const heavyMult = heavy ? 1.35 : 1;
      const guardMult = guardActive ? 0.45 : 1;
      const rawEnemyAtk = activeStage.enemyAtk * bossMult * heavyMult;
      const mitigation = 85 / (85 + statsRef.current.def * 0.65);
      const dmg = Math.max(
        3,
        Math.round(rawEnemyAtk * mitigation * guardMult * (0.92 + Math.random() * 0.16))
      );

      setHeroHp((prev) => {
        const next = prev - dmg;
        if (next <= 0) {
          setDefeated(true);
          setBattleLog('Fallen · Revive to retry');
          return 0;
        }
        return next;
      });
      setHeroAction('hit');
      window.setTimeout(() => setHeroAction('idle'), 180);
      addPopup(guardActive ? `-${formatCompact(dmg)} GUARD` : `-${formatCompact(dmg)}`, 'hero');
    },
    [activeStage.enemyAtk, addPopup, defeated, isBossWave, wave]
  );

  const advanceTurnAfterHeroAction = useCallback(
    (guardUsed = false, justCastSkillId?: string) => {
      if (state.combatMode !== 'turn_based') return;
      setTurnPhase('enemy');
      setCooldowns((prev) => {
        const next: Record<string, number> = {};
        Object.keys(prev).forEach((k) => {
          if (k === justCastSkillId) {
            next[k] = prev[k];
          } else if (prev[k] > 1) {
            next[k] = prev[k] - 1;
          }
        });
        return next;
      });

      window.setTimeout(() => {
        if (enemyHpRef.current <= 0 || victoryLockRef.current) {
          setTurnPhase('hero');
          setGuarding(false);
          return;
        }
        applyEnemyStrikeToHero(enemyIntent === 'heavy', guardUsed);
        setGuarding(false);
        setEnemyIntent(Math.random() < 0.34 ? 'heavy' : 'strike');
        setTurnPhase('hero');
      }, 420);
    },
    [applyEnemyStrikeToHero, enemyIntent, state.combatMode]
  );

  const chargeGain = useCallback((base: number) => {
    return Math.round(base * (1 + (statsRef.current.lightGainBonus ?? 0) / 100));
  }, []);

  const handleBasicStrike = useCallback(() => {
    if (defeated || (state.combatMode === 'turn_based' && turnPhase !== 'hero')) return;
    dealDamageToEnemy(0.65, 0, HERO_CLASSES[state.heroClass].accentColor, 1);
    const gain = chargeGain(12);
    setLightCharge((c) => Math.min(100, c + gain));
    setBattleLog(`Strike (+${gain}% Light)`);
    advanceTurnAfterHeroAction(false);
  }, [advanceTurnAfterHeroAction, chargeGain, dealDamageToEnemy, defeated, state.combatMode, state.heroClass, turnPhase]);

  const handleGuard = useCallback(() => {
    if (defeated || state.combatMode !== 'turn_based' || turnPhase !== 'hero') return;
    sound.playClick();
    setGuarding(true);
    const gain = chargeGain(20);
    setLightCharge((c) => Math.min(100, c + gain));
    addPopup(`GUARD +${gain}% ✦`, 'hero', false, true);
    setBattleLog(`Guard (-55% DMG · +${gain}% Light)`);
    advanceTurnAfterHeroAction(true);
  }, [addPopup, advanceTurnAfterHeroAction, chargeGain, defeated, state.combatMode, turnPhase]);

  const castSkill = useCallback(
    (skill: SkillDef) => {
      if (defeated || victoryLockRef.current) return;
      if (state.combatMode === 'turn_based' && turnPhase !== 'hero') return;

      if (skill.isUltimate) {
        if (lightCharge < 100) return;
      } else if ((cooldowns[skill.id] ?? 0) > 0) {
        return;
      }

      const lv = state.skillLevels[skill.id] ?? 1;
      const scaled = getSkillScaling(skill, lv);
      sound.playSkill(skill.isUltimate ? 'light' : skill.classType);

      // Battle Pop-Up Banner or SAO-style Ultimate Cut-In
      const calloutId = vfxCounter.current++;
      if (skill.isUltimate) {
        setUltCutIn({ id: calloutId, skill });
        window.setTimeout(() => {
          setUltCutIn((cur) => (cur?.id === calloutId ? null : cur));
        }, 880);
      } else {
        setSkillCallout({ id: calloutId, skill });
        window.setTimeout(() => {
          setSkillCallout((cur) => (cur?.id === calloutId ? null : cur));
        }, 780);
      }

      if (skill.healPercent) {
        const healAmt = Math.round((statsRef.current.maxHp * skill.healPercent) / 100);
        setHeroHp((hp) => Math.min(statsRef.current.maxHp, hp + healAmt));
        addPopup(`+${formatCompact(healAmt)}`, 'hero', false, true);
      }

      dealDamageToEnemy(
        scaled.atkPercent / 100,
        scaled.flatAtk,
        skill.color,
        skill.hits,
        skill.element,
        true,
        skill.isUltimate
      );

      if (skill.isUltimate) {
        setLightCharge(0);
      } else {
        const cdVal =
          state.combatMode === 'turn_based'
            ? skill.cooldownTurns
            : skill.cooldownTurns * 3;
        setCooldowns((prev) => ({ ...prev, [skill.id]: cdVal }));
        setLightCharge((c) => Math.min(100, c + chargeGain(15)));
      }

      setBattleLog(skill.name);
      advanceTurnAfterHeroAction(false, skill.isUltimate ? undefined : skill.id);
    },
    [
      addPopup,
      advanceTurnAfterHeroAction,
      chargeGain,
      cooldowns,
      dealDamageToEnemy,
      defeated,
      lightCharge,
      state.combatMode,
      state.skillLevels,
      turnPhase,
    ]
  );

  const triggerDash = useCallback(() => {
    if (defeated || state.combatMode !== 'action' || dashCd > 0) return;
    sound.playClick();
    setDashCd(1.8);
    setInvulnUntil(Date.now() + 450);
    const cur = heroPosRef.current;
    const tx = telegraph ? telegraph.x : enemyPosRef.current.x;
    const ty = telegraph ? telegraph.y : enemyPosRef.current.y;
    const dx = cur.x - tx;
    const dy = cur.y - ty;
    const len = Math.max(0.01, Math.hypot(dx, dy));
    setHeroPos({
      x: Math.max(10, Math.min(90, cur.x + (dx / len) * 20)),
      y: Math.max(22, Math.min(82, cur.y + (dy / len) * 20)),
    });
    addPopup('DASH', 'hero', false, true);
  }, [addPopup, dashCd, defeated, state.combatMode, telegraph]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      keysPressedRef.current.add(e.key.toLowerCase());
      if (e.key === ' ' && state.combatMode === 'action') {
        e.preventDefault();
        triggerDash();
        return;
      }
      if (e.key === '1' || e.key === '2' || e.key === '3') {
        const sk = activeLoadout.elemSkills[Number(e.key) - 1];
        if (sk) castSkill(sk);
      } else if (e.key === '4') {
        castSkill(activeLoadout.ult);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [activeLoadout, castSkill, state.combatMode, triggerDash]);

  useEffect(() => {
    if (state.combatMode !== 'turn_based' || !state.autoBattle || defeated || turnPhase !== 'hero') {
      return;
    }
    const timer = window.setTimeout(() => {
      if (lightCharge >= 100) {
        castSkill(activeLoadout.ult);
        return;
      }
      const ready = activeLoadout.elemSkills.find((s) => (cooldowns[s.id] ?? 0) <= 0);
      if (ready) {
        castSkill(ready);
      } else {
        handleBasicStrike();
      }
    }, 640);
    return () => window.clearTimeout(timer);
  }, [
    activeLoadout,
    castSkill,
    cooldowns,
    defeated,
    handleBasicStrike,
    lightCharge,
    state.autoBattle,
    state.combatMode,
    turnPhase,
  ]);

  useEffect(() => {
    if (state.combatMode !== 'action' || defeated) return;

    let atkTimer = 0;
    let enemyActionTimer = 0;
    let meleeTimer = 0;
    let activeTele: DangerTelegraph | null = null;
    let lastTime = performance.now();

    const interval = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.12, (now - lastTime) / 1000);
      lastTime = now;

      setDashCd((d) => (d > 0 ? Math.max(0, Number((d - dt).toFixed(2))) : 0));
      setCooldowns((prev) => {
        const next: Record<string, number> = {};
        let changed = false;
        Object.keys(prev).forEach((k) => {
          if (prev[k] > 0) {
            next[k] = Math.max(0, Number((prev[k] - dt).toFixed(2)));
            changed = true;
          }
        });
        return changed ? next : prev;
      });

      let vx = 0;
      let vy = 0;
      const keys = keysPressedRef.current;
      if (keys.has('w') || keys.has('arrowup')) vy -= 1;
      if (keys.has('s') || keys.has('arrowdown')) vy += 1;
      if (keys.has('a') || keys.has('arrowleft')) vx -= 1;
      if (keys.has('d') || keys.has('arrowright')) vx += 1;

      if (vx !== 0 || vy !== 0) {
        const len = Math.hypot(vx, vy);
        setHeroPos((p) => ({
          x: Math.max(10, Math.min(90, p.x + (vx / len) * 34 * dt)),
          y: Math.max(22, Math.min(82, p.y + (vy / len) * 34 * dt)),
        }));
      } else if (state.autoBattle && activeTele) {
        const hp = heroPosRef.current;
        const distToTele = Math.hypot(hp.x - activeTele.x, hp.y - activeTele.y);
        if (distToTele < activeTele.radius + 3) {
          const dx = hp.x - activeTele.x;
          const dy = hp.y - activeTele.y;
          const len = Math.max(0.01, Math.hypot(dx, dy));
          setHeroPos((p) => ({
            x: Math.max(10, Math.min(90, p.x + (dx / len) * 14 * dt)),
            y: Math.max(22, Math.min(82, p.y + (dy / len) * 14 * dt)),
          }));
        }
      }

      const hpNow = heroPosRef.current;
      const epNow = enemyPosRef.current;
      const distHE = Math.hypot(hpNow.x - epNow.x, hpNow.y - epNow.y);
      const enemyChaseSpeed = isBossWave ? 17 : 12;
      if (distHE > 20) {
        setEnemyPos((ep) => ({
          x: Math.max(14, Math.min(88, ep.x + ((hpNow.x - ep.x) / distHE) * enemyChaseSpeed * dt)),
          y: Math.max(24, Math.min(80, ep.y + ((hpNow.y - ep.y) / distHE) * enemyChaseSpeed * dt)),
        }));
      }
      if (distHE <= 25 && enemyHpRef.current > 0 && !victoryLockRef.current) {
        meleeTimer += dt;
        if (meleeTimer >= 2.3) {
          meleeTimer = 0;
          if (Date.now() >= invulnRef.current) {
            applyEnemyStrikeToHero(false, false);
          }
        }
      }

      const atkInterval = Math.max(0.55, 1.35 - statsRef.current.spd * 0.0022);
      atkTimer += dt;
      if (atkTimer >= atkInterval && enemyHpRef.current > 0 && !victoryLockRef.current) {
        atkTimer = 0;
        if (state.autoBattle) {
          if (lightCharge >= 100) {
            castSkill(activeLoadout.ult);
          } else {
            const ready = activeLoadout.elemSkills.find((s) => (cooldowns[s.id] ?? 0) <= 0);
            if (ready) castSkill(ready);
            else {
              dealDamageToEnemy(0.6, 0, HERO_CLASSES[state.heroClass].accentColor, 1);
              setLightCharge((c) => Math.min(100, c + chargeGain(10)));
            }
          }
        } else {
          dealDamageToEnemy(0.6, 0, HERO_CLASSES[state.heroClass].accentColor, 1);
          setLightCharge((c) => Math.min(100, c + chargeGain(10)));
        }
      }

      if (!activeTele) {
        enemyActionTimer += dt;
        if (enemyActionTimer >= 1.9) {
          enemyActionTimer = 0;
          activeTele = {
            x: hpNow.x,
            y: hpNow.y,
            radius: isBossWave ? 17 : 13,
            progress: 0,
          };
          setTelegraph({ ...activeTele });
        }
      } else {
        activeTele = { ...activeTele, progress: activeTele.progress + dt / 1.1 };
        if (activeTele.progress >= 1) {
          const d = Math.hypot(heroPosRef.current.x - activeTele.x, heroPosRef.current.y - activeTele.y);
          const isDodged = Date.now() < invulnRef.current || d > activeTele.radius;
          if (isDodged) {
            addPopup('DODGE!', 'hero', false, true);
          } else {
            applyEnemyStrikeToHero(isBossWave, false);
          }
          activeTele = null;
          setTelegraph(null);
        } else {
          setTelegraph({ ...activeTele });
        }
      }
    }, 60);

    return () => window.clearInterval(interval);
  }, [
    activeLoadout,
    addPopup,
    applyEnemyStrikeToHero,
    castSkill,
    chargeGain,
    cooldowns,
    dealDamageToEnemy,
    defeated,
    isBossWave,
    lightCharge,
    state.autoBattle,
    state.combatMode,
    state.heroClass,
  ]);

  const handleArenaFloorClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (state.combatMode !== 'action' || defeated || !arenaRef.current) return;
    const rect = arenaRef.current.getBoundingClientRect();
    const xPct = Math.max(10, Math.min(90, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(22, Math.min(82, ((e.clientY - rect.top) / rect.height) * 100));
    setHeroPos({ x: xPct, y: yPct });
  };

  const handleRevive = () => {
    setHeroHp(stats.maxHp);
    setDefeated(false);
    setGuarding(false);
    setWave(trialStage ? 3 : 1);
    spawnEnemyForWave(activeStage, trialStage ? 3 : 1, Boolean(trialStage));
    setBattleLog('Restored');
  };

  const skyGradient =
    activeStage.biome === 'meadow'
      ? 'from-[#18223C] via-[#223548] to-[#28483D]'
      : activeStage.biome === 'woods'
      ? 'from-[#142529] via-[#1C3836] to-[#23432C]'
      : activeStage.biome === 'ruins'
      ? 'from-[#172136] via-[#243452] to-[#2A3347]'
      : activeStage.biome === 'shrine'
      ? 'from-[#221A36] via-[#31244B] to-[#29273F]'
      : 'from-[#2C161D] via-[#412127] to-[#2F2124]';

  const heroHpPct = Math.max(0, Math.min(100, (heroHp / stats.maxHp) * 100));
  const enemyHpPct = Math.max(0, Math.min(100, (enemyHp / enemyMaxHp) * 100));
  const activeFamiliar =
    state.familiarUnlocked && state.activeFamiliarId
      ? FAMILIARS.find((f) => f.id === state.activeFamiliarId) ?? null
      : null;
  const isTurnReady = state.combatMode === 'turn_based' && turnPhase === 'hero' && !defeated;

  return (
    <div className="flex flex-col bg-[#1B202C] rounded-2xl border-2 border-[#0B0E14] pixel-panel overflow-hidden">
      {/* Header Bar with Combat Mode Switch (Turn-Based | Action) */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#10141C] border-b border-slate-800 text-white flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          {trialStage ? (
            <button
              type="button"
              onClick={onExitTrial}
              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold whitespace-nowrap"
            >
              Exit
            </button>
          ) : (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={state.currentStage <= 1}
                onClick={() => onSelectStage(state.currentStage - 1)}
                className="w-7 h-7 rounded-lg bg-[#1D2330] border border-slate-700 hover:border-slate-500 disabled:opacity-35 flex items-center justify-center"
                aria-label="Previous stage"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={state.currentStage >= state.highestStage}
                onClick={() => onSelectStage(state.currentStage + 1)}
                className="w-7 h-7 rounded-lg bg-[#1D2330] border border-slate-700 hover:border-slate-500 disabled:opacity-35 flex items-center justify-center"
                aria-label="Next stage"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold truncate font-pixel text-white">
              {trialStage ? trialStage.bossName : `${activeStage.code} · ${activeStage.name}`}
            </div>
            <div className="text-[10px] text-slate-400 font-mono-num">
              {trialStage ? 'Encounter' : `Wave ${wave}/3`}
              {activeStage.element ? ` · ${activeStage.element}` : ''}
            </div>
          </div>
        </div>

        {/* Mode Toggle + Auto */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center p-0.5 rounded-lg bg-[#1B202C] border border-slate-700">
            <button
              type="button"
              onClick={() => onSetCombatMode('turn_based')}
              className={`px-2 py-1 rounded-md text-[10px] font-extrabold whitespace-nowrap transition-colors ${
                state.combatMode === 'turn_based'
                  ? 'bg-sky-500 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Turn-Based
            </button>
            <button
              type="button"
              onClick={() => onSetCombatMode('action')}
              className={`px-2 py-1 rounded-md text-[10px] font-extrabold whitespace-nowrap transition-colors ${
                state.combatMode === 'action'
                  ? 'bg-amber-400 text-[#0B0E14]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Action
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleAuto}
            className={`pixel-btn flex items-center gap-1 px-2.5 py-1.5 rounded-lg border-2 border-[#0B0E14] text-[11px] font-extrabold whitespace-nowrap ${
              state.autoBattle
                ? 'bg-[#B9D86A] text-[#0B0E14]'
                : 'bg-[#252B3B] text-white hover:bg-[#2F374B]'
            }`}
          >
            {state.autoBattle ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>AUTO</span>
          </button>
        </div>
      </div>

      {/* Combat Canvas */}
      <div
        ref={arenaRef}
        onClick={handleArenaFloorClick}
        className={`relative h-[285px] sm:h-[310px] bg-gradient-to-b ${skyGradient} p-4 flex flex-col justify-between overflow-hidden ${
          state.combatMode === 'action' ? 'cursor-crosshair' : ''
        } ${
          arenaShake === 'ult'
            ? 'animate-arena-mega-shake'
            : arenaShake === 'hit'
            ? 'animate-arena-shake'
            : ''
        }`}
      >
        <div className="absolute inset-x-0 bottom-0 h-20 bg-black/25 border-t border-white/10 pointer-events-none" />

        {/* Spotlight Dim during Ultimate Cut-In */}
        {ultCutIn && (
          <div className="absolute inset-0 bg-[#050811]/60 pointer-events-none z-25 transition-opacity" />
        )}

        <div className="relative z-20 flex items-center justify-between gap-2 pointer-events-none">
          <div className="text-[11px] font-mono-num font-bold text-slate-200">
            {state.combatMode === 'turn_based'
              ? turnPhase === 'hero'
                ? 'Your Turn'
                : 'Enemy Turn'
              : 'Move: WASD or Tap · Space: Dash'}
          </div>
          {isBossWave && (
            <div className="px-2.5 py-0.5 rounded bg-rose-600 border border-[#0B0E14] text-white text-[10px] font-extrabold font-pixel">
              BOSS · {activeStage.bossName}
            </div>
          )}
          {state.combatMode === 'turn_based' && (
            <div className="text-[10px] font-bold font-mono-num text-amber-300">
              Intent: {enemyIntent === 'heavy' ? 'Heavy Strike' : 'Strike'}
            </div>
          )}
        </div>

        {/* Standard Skill Callout Pop-up */}
        {skillCallout && !ultCutIn && (
          <div
            key={skillCallout.id}
            className="absolute top-10 left-1/2 -translate-x-1/2 z-30 pointer-events-none"
          >
            <div
              className="animate-skill-callout px-3 py-1.5 rounded-xl bg-[#0B0E14]/90 border-2 flex items-center gap-2 shadow-xl whitespace-nowrap"
              style={{
                borderColor: skillCallout.skill.color,
                boxShadow: `0 0 16px ${skillCallout.skill.color}88`,
              }}
            >
              <SkillEmblem skill={skillCallout.skill} size={22} />
              <span
                className="pixel-dmg-text text-xs sm:text-sm font-extrabold uppercase tracking-wide"
                style={{ color: skillCallout.skill.color }}
              >
                {skillCallout.skill.name}
              </span>
            </div>
          </div>
        )}

        {/* SAO-Style Ultimate Cut-In Banner */}
        {ultCutIn && (
          <div
            key={ultCutIn.id}
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 z-35 pointer-events-none px-2"
          >
            <div
              className="animate-ult-cutin relative overflow-hidden rounded-xl border-y-4 border-x-2 py-2 px-4 flex items-center justify-between gap-3 bg-[#080C17]/95"
              style={{
                borderColor: ultCutIn.skill.color,
                boxShadow: `0 0 28px ${ultCutIn.skill.color}`,
              }}
            >
              {/* Animated Speed-Lines */}
              <div
                className="absolute inset-0 opacity-25 animate-speed-lines"
                style={{
                  backgroundImage: `repeating-linear-gradient(90deg, transparent 0px, transparent 18px, ${ultCutIn.skill.color} 18px, ${ultCutIn.skill.color} 22px)`,
                }}
              />
              <div className="relative z-10 flex items-center gap-3 min-w-0">
                <div className="shrink-0 -my-3">
                  <HeroSprite
                    heroClass={state.heroClass}
                    outfitId={state.outfitId}
                    equipped={state.equipped}
                    action="attack"
                    skillGlowColor={ultCutIn.skill.color}
                    isUltimateCast
                    size={68}
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-[9px] sm:text-[10px] font-pixel font-extrabold text-amber-200 tracking-widest uppercase">
                    ✦ Light Ultimate ✦
                  </div>
                  <div className="pixel-dmg-text text-base sm:text-xl font-extrabold text-white truncate">
                    {ultCutIn.skill.name.toUpperCase()}
                  </div>
                </div>
              </div>
              <div className="relative z-10 shrink-0">
                <SkillEmblem skill={ultCutIn.skill} size={42} />
              </div>
            </div>
          </div>
        )}

        {/* OA Skill VFX Overlay (works across both Action & Turn-Based) */}
        {activeVfx && (
          <SkillBattleVfx
            vfx={activeVfx}
            heroAnchor={state.combatMode === 'action' ? heroPos : { x: 24, y: 55 }}
            enemyAnchor={state.combatMode === 'action' ? enemyPos : { x: 76, y: 52 }}
          />
        )}

        {/* Fighters Stage */}
        {state.combatMode === 'action' ? (
          <div className="relative flex-1 w-full">
            {telegraph && (
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-rose-500 bg-rose-500/20 pointer-events-none flex items-center justify-center"
                style={{
                  left: `${telegraph.x}%`,
                  top: `${telegraph.y}%`,
                  width: `${telegraph.radius * 2}%`,
                  aspectRatio: '1 / 1',
                }}
              >
                <div
                  className="rounded-full bg-rose-500/35"
                  style={{
                    width: `${Math.min(100, telegraph.progress * 100)}%`,
                    height: `${Math.min(100, telegraph.progress * 100)}%`,
                  }}
                />
              </div>
            )}

            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-75 pointer-events-none flex flex-col items-center"
              style={{ left: `${heroPos.x}%`, top: `${heroPos.y}%` }}
            >
              {popups
                .filter((p) => p.side === 'hero')
                .map((p) => (
                  <div
                    key={p.id}
                    className="pointer-events-none"
                    style={{ transform: `translate(${p.xOffset}px, ${p.yOffset}px)` }}
                  >
                    <span
                      className={`animate-damage-pop pixel-dmg-text block font-extrabold text-xs sm:text-sm whitespace-nowrap ${
                        p.isHeal ? 'text-emerald-300' : 'text-rose-400'
                      }`}
                    >
                      {p.text}
                    </span>
                  </div>
                ))}
              <HeroSprite
                heroClass={state.heroClass}
                outfitId={state.outfitId}
                equipped={state.equipped}
                action={heroAction}
                skillGlowColor={heroGlowColor}
                isUltimateCast={isUltimateCast}
                size={88}
              />
            </div>

            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-100 pointer-events-none flex flex-col items-center"
              style={{ left: `${enemyPos.x}%`, top: `${enemyPos.y}%` }}
            >
              {popups
                .filter((p) => p.side === 'enemy')
                .map((p) => (
                  <div
                    key={p.id}
                    className="pointer-events-none"
                    style={{ transform: `translate(${p.xOffset}px, ${p.yOffset}px)` }}
                  >
                    <span
                      className={`animate-damage-pop pixel-dmg-text block font-extrabold whitespace-nowrap ${
                        p.isCrit
                          ? 'text-amber-300 text-base sm:text-lg'
                          : p.isWeak
                          ? 'text-cyan-300 text-sm sm:text-base'
                          : 'text-white text-xs sm:text-sm'
                      }`}
                    >
                      {p.text}
                    </span>
                  </div>
                ))}
              <MonsterSprite
                biome={activeStage.biome}
                isBoss={isBossWave}
                isHit={enemyHit}
                hitColor={slashColor}
                size={isBossWave ? 102 : 84}
              />
            </div>

            <div className="absolute bottom-0 inset-x-0 flex justify-between items-end px-2 z-20 pointer-events-none">
              <div className="w-32">
                <div className="flex justify-between text-[10px] font-bold text-white font-mono-num">
                  <span>{state.heroName}</span>
                  <span>{formatCompact(heroHp)}</span>
                </div>
                <div className="h-2 rounded-xs bg-[#0B0E14] border border-slate-700 overflow-hidden">
                  <div className="h-full bg-emerald-400 transition-all" style={{ width: `${heroHpPct}%` }} />
                </div>
              </div>
              <div className="w-36">
                <div className="flex justify-between text-[10px] font-bold text-white font-mono-num">
                  <span className="truncate max-w-[85px]">
                    {isBossWave ? activeStage.bossName : activeStage.enemyName}
                  </span>
                  <span>{formatCompact(enemyHp)}</span>
                </div>
                <div className="h-2 rounded-xs bg-[#0B0E14] border border-slate-700 overflow-hidden">
                  <div className="h-full bg-rose-500 transition-all" style={{ width: `${enemyHpPct}%` }} />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative z-10 flex items-end justify-between px-2 sm:px-6 my-auto">
            <div className="relative flex flex-col items-center">
              <div className="absolute -top-8 left-1/2 -translate-x-1/2 pointer-events-none z-30 flex flex-col items-center">
                {popups
                  .filter((p) => p.side === 'hero')
                  .map((p) => (
                    <div
                      key={p.id}
                      style={{ transform: `translate(${p.xOffset}px, ${p.yOffset}px)` }}
                    >
                      <span
                        className={`animate-damage-pop pixel-dmg-text block font-extrabold text-sm whitespace-nowrap ${
                          p.isHeal ? 'text-emerald-300' : 'text-rose-400'
                        }`}
                      >
                        {p.text}
                      </span>
                    </div>
                  ))}
              </div>

              <div className="flex items-end">
                {activeFamiliar && (
                  <div className="-mr-5 mb-1">
                    <FamiliarSprite familiarId={activeFamiliar.id} size={50} />
                  </div>
                )}
                <HeroSprite
                  heroClass={state.heroClass}
                  outfitId={state.outfitId}
                  equipped={state.equipped}
                  action={heroAction}
                  skillGlowColor={heroGlowColor}
                  isUltimateCast={isUltimateCast}
                  size={122}
                />
              </div>

              <div className="w-32 mt-1">
                <div className="flex justify-between text-[10px] font-bold text-slate-100 font-mono-num">
                  <span>{state.heroName}{guarding ? ' 🛡' : ''}</span>
                  <span>{formatCompact(heroHp)}</span>
                </div>
                <div className="h-2.5 rounded-xs bg-[#0B0E14] border border-slate-700 p-[1px] overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-200"
                    style={{ width: `${heroHpPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="relative flex flex-col items-center">
              <div className="absolute -top-10 left-1/2 -translate-x-1/2 pointer-events-none z-30 flex flex-col items-center">
                {popups
                  .filter((p) => p.side === 'enemy')
                  .map((p) => (
                    <div
                      key={p.id}
                      style={{ transform: `translate(${p.xOffset}px, ${p.yOffset}px)` }}
                    >
                      <span
                        className={`animate-damage-pop pixel-dmg-text block font-extrabold whitespace-nowrap ${
                          p.isCrit
                            ? 'text-amber-300 text-lg sm:text-xl'
                            : p.isWeak
                            ? 'text-cyan-300 text-base'
                            : 'text-white text-sm sm:text-base'
                        }`}
                      >
                        {p.text}
                      </span>
                    </div>
                  ))}
              </div>

              {slashColor && !activeVfx && (
                <svg
                  width="92"
                  height="92"
                  viewBox="0 0 16 16"
                  shapeRendering="crispEdges"
                  className="pixelated absolute inset-0 m-auto pointer-events-none z-20 animate-slash"
                  style={{ filter: `drop-shadow(0 0 8px ${slashColor})` }}
                >
                  <rect x="11" y="2" width="3" height="3" fill={slashColor} />
                  <rect x="8" y="5" width="4" height="3" fill="#FFFFFF" />
                  <rect x="5" y="8" width="4" height="3" fill={slashColor} />
                  <rect x="2" y="11" width="4" height="3" fill={slashColor} />
                </svg>
              )}

              <MonsterSprite
                biome={activeStage.biome}
                isBoss={isBossWave}
                isHit={enemyHit}
                hitColor={slashColor}
                size={isBossWave ? 132 : 108}
              />

              <div className="w-36 mt-1">
                <div className="flex justify-between text-[10px] font-bold text-slate-100 font-mono-num">
                  <span className="truncate max-w-[85px]">
                    {isBossWave ? activeStage.bossName : activeStage.enemyName}
                  </span>
                  <span>{formatCompact(enemyHp)}</span>
                </div>
                <div className="h-2.5 rounded-xs bg-[#0B0E14] border border-slate-700 p-[1px] overflow-hidden">
                  <div
                    className="h-full bg-rose-500 transition-all duration-200"
                    style={{ width: `${enemyHpPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {defeated && (
          <div className="absolute inset-0 z-30 bg-[#0B0E14]/85 flex flex-col items-center justify-center p-4 text-white text-center">
            <div className="text-base font-extrabold font-pixel text-rose-400">Defeated</div>
            <button
              type="button"
              onClick={handleRevive}
              className="pixel-btn mt-3 flex items-center gap-2 px-4 py-2 rounded-xl bg-[#B9D86A] border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Revive</span>
            </button>
          </div>
        )}
      </div>

      {/* Mode Controls Strip + Light Meter */}
      <div className="px-3.5 py-2 bg-[#141822] border-t border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="text-xs font-medium text-slate-300 truncate">{battleLog}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] font-bold font-mono-num text-yellow-300">
            Light {lightCharge}%
          </span>
          {state.combatMode === 'turn_based' ? (
            <>
              <button
                type="button"
                disabled={!isTurnReady}
                onClick={handleBasicStrike}
                className="px-2.5 py-1 rounded-lg bg-[#252B3B] border border-slate-600 hover:border-amber-300 text-xs font-extrabold text-white flex items-center gap-1 disabled:opacity-40"
              >
                <Swords className="w-3.5 h-3.5 text-amber-300" />
                <span>Strike</span>
              </button>
              <button
                type="button"
                disabled={!isTurnReady}
                onClick={handleGuard}
                className="px-2.5 py-1 rounded-lg bg-[#252B3B] border border-slate-600 hover:border-sky-300 text-xs font-extrabold text-white flex items-center gap-1 disabled:opacity-40"
              >
                <Shield className="w-3.5 h-3.5 text-sky-300" />
                <span>Guard</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={dashCd > 0 || defeated}
              onClick={triggerDash}
              className="px-2.5 py-1 rounded-lg bg-sky-500 text-white text-xs font-extrabold flex items-center gap-1 disabled:opacity-40"
            >
              <Wind className="w-3.5 h-3.5" />
              <span>{dashCd > 0 ? `${dashCd.toFixed(1)}s` : 'Dash'}</span>
            </button>
          )}
        </div>
      </div>

      {/* 3 Elemental Skills + 1 Pure Light Class Ultimate */}
      <div className="p-3 bg-[#1B202C] border-t border-slate-800 grid grid-cols-4 gap-2">
        {[0, 1, 2].map((index) => {
          const skill = activeLoadout.elemSkills[index];
          if (!skill) {
            return (
              <div
                key={`empty_${index}`}
                className="relative flex flex-col items-center justify-center p-2 rounded-xl border-2 border-dashed border-slate-700 bg-[#131722]/70 opacity-75"
              >
                <span className="absolute top-1 left-1.5 text-[10px] font-bold text-slate-500 font-mono-num">
                  {index + 1}
                </span>
                <Lock className="w-4 h-4 text-slate-500 mb-1" />
                <span className="text-[10px] font-bold text-slate-500 text-center">Pray</span>
              </div>
            );
          }

          const cd = cooldowns[skill.id] ?? 0;
          const lv = state.skillLevels[skill.id] ?? 1;
          const scaled = getSkillScaling(skill, lv);
          const cdLabel =
            state.combatMode === 'turn_based'
              ? `${skill.cooldownTurns}T`
              : `${skill.cooldownTurns * 3}s`;
          const ready = cd <= 0 && !defeated && (state.combatMode === 'action' || turnPhase === 'hero');

          return (
            <button
              key={skill.id}
              type="button"
              onClick={() => castSkill(skill)}
              disabled={!ready}
              title={`${skill.name} · ${scaled.flatAtk} + ${scaled.atkPercent}% ATK · ${cdLabel} CD`}
              className={`pixel-btn relative flex flex-col items-center justify-center p-2 rounded-xl border-2 transition-all ${
                ready
                  ? 'bg-[#252B3B] border-[#0B0E14] hover:border-slate-500'
                  : 'bg-[#141822] border-[#0B0E14] opacity-65 cursor-not-allowed'
              }`}
            >
              <span className="absolute top-1 left-1.5 text-[10px] font-bold text-slate-400 font-mono-num">
                {index + 1}
              </span>
              <span className="absolute top-1 right-1.5 text-[9px] font-bold text-slate-400 font-mono-num">
                {cdLabel}
              </span>
              <SkillEmblem
                skill={skill}
                size={42}
                level={lv}
              />
              <span className="mt-1 text-[10px] font-bold text-slate-100 leading-tight text-center line-clamp-1">
                {skill.name}
              </span>
              {cd > 0 && (
                <div className="absolute inset-0 rounded-xl bg-[#0B0E14]/80 flex items-center justify-center text-amber-300 font-mono-num font-extrabold text-sm">
                  {state.combatMode === 'turn_based' ? `${Math.ceil(cd)}T` : `${Math.ceil(cd)}s`}
                </div>
              )}
            </button>
          );
        })}

        {/* Pure Light Class Ultimate (Slot 4) */}
        {(() => {
          const ult = activeLoadout.ult;
          const ultReady =
            lightCharge >= 100 &&
            !defeated &&
            (state.combatMode === 'action' || turnPhase === 'hero');
          return (
            <button
              key={ult.id}
              type="button"
              onClick={() => castSkill(ult)}
              disabled={!ultReady}
              className={`pixel-btn relative flex flex-col items-center justify-center p-2 rounded-xl border-2 transition-all ${
                ultReady
                  ? 'bg-[#2D2514] border-yellow-400 hover:brightness-110'
                  : 'bg-[#141822] border-[#0B0E14] opacity-75 cursor-not-allowed'
              }`}
            >
              <span className="absolute top-1 left-1.5 text-[10px] font-bold text-yellow-300 font-mono-num">
                4
              </span>
              <SkillEmblem
                skill={ult}
                size={42}
                level={state.skillLevels[ult.id] ?? 1}
              />
              <span className="mt-1 text-[10px] font-bold text-yellow-200 leading-tight text-center line-clamp-1">
                {ult.name}
              </span>
              {lightCharge < 100 && (
                <div className="absolute inset-0 rounded-xl bg-[#0B0E14]/75 flex items-center justify-center text-yellow-300 font-mono-num font-extrabold text-xs">
                  {lightCharge}%
                </div>
              )}
            </button>
          );
        })()}
      </div>
    </div>
  );
};
