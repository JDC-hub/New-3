import React from 'react';
import { ShieldAlert, Swords } from 'lucide-react';
import { ComputedStats, StageDef } from '../types/game';
import { STAGES } from '../data/gameData';
import { formatCompact } from '../utils/format';
import { MonsterSprite } from './GameArt';
import { ResourceSprite } from './ResourceArt';

interface TrialsViewProps {
  stats: ComputedStats;
  highestStage: number;
  onChallengeBoss: (stage: StageDef) => void;
}

export const TrialsView: React.FC<TrialsViewProps> = ({ stats, highestStage, onChallengeBoss }) => {
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-2xl bg-[#10141C] border-2 border-[#0B0E14] pixel-panel text-white p-4 flex items-center justify-between">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold font-pixel text-amber-300">
            Boss Trials
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Gear Drops (Common–Rare) · +1 Prayer Seal per clear
          </p>
        </div>
        <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {STAGES.map((stage) => {
          const unlocked = stage.id <= highestStage + 1;
          const cpReady = stats.combatPower >= stage.recommendedCp * 0.8;

          return (
            <div
              key={stage.id}
              className="rounded-2xl bg-[#1B202C] border-2 border-[#0B0E14] pixel-panel p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-xl bg-[#121620] border border-slate-700 flex items-center justify-center shrink-0">
                  <MonsterSprite biome={stage.biome} isBoss size={50} />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-slate-400">Trial {stage.code}</div>
                  <div className="text-xs sm:text-sm font-extrabold font-pixel text-white truncate">
                    {stage.bossName}
                  </div>
                  <div className="text-[11px] font-mono-num mt-0.5 text-slate-400">
                    CP{' '}
                    <span className={cpReady ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                      {formatCompact(stage.recommendedCp)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2.5 border-t border-slate-800 text-[11px] font-mono-num text-slate-300">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                    <ResourceSprite kind="gold" size={14} />
                    <span>{formatCompact(Math.round(stage.goldReward * 1.8))}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-orange-300 font-bold">
                    <ResourceSprite kind="starShards" size={14} />
                    <span>{Math.max(1, Math.round(stage.shardReward * 1.2))}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-sky-300 font-bold">
                    <ResourceSprite kind="prayerSeals" size={14} />
                    <span>1</span>
                  </span>
                </div>
                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onChallengeBoss(stage)}
                  className="pixel-btn flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#B9D86A] border-2 border-[#0B0E14] text-[#0B0E14] text-xs font-extrabold disabled:opacity-35"
                >
                  <Swords className="w-3.5 h-3.5" />
                  <span>{unlocked ? 'Challenge' : 'Locked'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
