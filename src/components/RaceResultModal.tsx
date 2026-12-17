import React from 'react';
import { Flame, Home, Plane, Play, PlayCircle, Rocket, RotateCcw, Shield } from 'lucide-react';
import { MapDef } from '../game/airCatalog';
import { CrashRecommendation, RaceFinishInput, RacePayout } from '../game/airEconomy';
import {
  AppLang,
  getLocalizedMap,
  getNumberLocale,
  getUiStrings,
} from '../game/airI18n';
import { FlysCoin } from './FlysCoin';

interface RaceResultModalProps {
  kind: 'paused' | 'result';
  lang: AppLang;
  map: MapDef;
  planeName: string;
  flysBalance: number;
  finishInput?: RaceFinishInput;
  payout?: RacePayout;
  recommendation?: CrashRecommendation;
  adRewardPending?: boolean;
  rewardDoubled?: boolean;
  onDoubleRewardAd?: () => void;
  onOpenHangarStep?: (step: 'planes' | 'tuning') => void;
  onResume: () => void;
  onRetry: () => void;
  onReturnHangar: () => void;
}

export const RaceResultModal: React.FC<RaceResultModalProps> = ({
  kind,
  lang,
  map,
  planeName,
  flysBalance,
  finishInput,
  payout,
  recommendation,
  adRewardPending = false,
  rewardDoubled = false,
  onDoubleRewardAd,
  onOpenHangarStep,
  onResume,
  onRetry,
  onReturnHangar,
}) => {
  const ui = getUiStrings(lang);
  const locMap = getLocalizedMap(map, lang);
  const numLocale = getNumberLocale(lang);

  if (kind === 'paused') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0b0d14]/88 p-4">
        <div className="hud-chamfer hud-grid-bg relative z-10 w-full max-w-sm border border-white/16 bg-[#121621] shadow-[0_32px_90px_rgba(0,0,0,0.85)]">
          <div className="flex items-center justify-between border-b border-white/12 bg-[#0b0e16]/85 px-5 py-3 text-[11px] font-bold uppercase tracking-[0.12em] text-[#9aa3b2]">
            <span>{locMap.name}</span>
            <span className="text-[#f5c249]">{ui.pauseHeader}</span>
          </div>

          <div className="p-6 text-center">
            <h2 className="font-racing text-3xl font-bold uppercase tracking-tight text-[#f6f3ee]">
              {ui.pauseTitle}
            </h2>
            <p className="mt-1 text-xs font-medium text-sky-300">{planeName}</p>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                data-pause-resume="true"
                onClick={onResume}
                className="btn-chamfer font-racing flex cursor-pointer items-center justify-center gap-2 bg-[#f05a28] py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-white transition hover:bg-[#ff703d]"
              >
                <Play className="h-4 w-4" />
                <span>{ui.resumeBtn}</span>
              </button>

              <button
                type="button"
                data-pause-restart="true"
                onClick={onRetry}
                className="btn-chamfer flex cursor-pointer items-center justify-center gap-2 border border-white/14 bg-[#1c2230] py-2.5 text-xs font-bold uppercase tracking-[0.08em] text-[#f6f3ee] hover:border-white/30"
              >
                <RotateCcw className="h-3.5 w-3.5 text-sky-400" />
                <span>{ui.restartBtn}</span>
              </button>

              <button
                type="button"
                data-pause-hangar="true"
                onClick={onReturnHangar}
                className="btn-chamfer flex cursor-pointer items-center justify-center gap-2 border border-white/12 bg-[#0d111a] py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#9aa3b2] hover:border-white/30 hover:text-white"
              >
                <Home className="h-3.5 w-3.5" />
                <span>{ui.hangarBtn}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const survived = finishInput?.survived ?? false;
  const placement = finishInput?.placement ?? 6;

  const totalFlys = payout?.totalFlys ?? 0;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0b0d14]/88 p-4">
      <div className="hud-chamfer hud-grid-bg relative z-10 w-full max-w-[600px] border border-white/16 bg-[#121621] shadow-[0_36px_100px_rgba(0,0,0,0.88)]">
        <div className="h-[3px] w-full bg-gradient-to-r from-[#f05a28] via-[#f5c249] to-sky-400" />
        <div className="p-6 sm:p-8">
          <h2 className="font-racing text-center text-3xl font-bold uppercase leading-none tracking-tight text-[#f6f3ee] sm:text-5xl">
            {!survived ? (
              <>
                {ui.crashedLeft} <span className="text-rose-500">{ui.crashedRight}</span>
              </>
            ) : (
              <span
                className={
                  placement === 1
                    ? 'text-[#f05a28]'
                    : placement <= 3
                    ? 'text-[#f5c249]'
                    : 'text-[#f6f3ee]'
                }
              >
                {ui.formatPlacement(placement)}
              </span>
            )}
          </h2>

          <div className="font-mono-num mt-6 grid grid-cols-3 gap-3">
            <div className="hud-chamfer-sm border border-[#f5c249]/50 bg-[#272116] px-4 py-4">
              <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#f5c249]">
                {rewardDoubled ? ui.rewardDoubledLabel : ui.rewardLabel}
              </div>
              <div className="mt-1.5 flex items-center gap-1.5 text-2xl font-bold leading-none text-[#fde047] sm:text-3xl">
                <span>+{rewardDoubled ? totalFlys * 2 : totalFlys}</span>
                <FlysCoin size="md" />
              </div>
            </div>

            <div className="hud-chamfer-sm border border-white/14 bg-[#1c2230] px-4 py-4">
              <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9aa3b2]">
                {ui.timeLabel}
              </div>
              <div className="mt-1.5 text-2xl font-bold leading-none text-[#f6f3ee] sm:text-3xl">
                {finishInput ? `${finishInput.finishTimeSec.toFixed(1)}${ui.secUnit}` : '—'}
              </div>
            </div>

            <div className="hud-chamfer-sm border border-white/14 bg-[#1c2230] px-4 py-4">
              <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9aa3b2]">
                {ui.killsLabel}
              </div>
              <div className="mt-1.5 text-2xl font-bold leading-none text-rose-400 sm:text-3xl">
                {finishInput?.kills ?? 0}
              </div>
            </div>
          </div>

          {!survived && recommendation && (
            <div
              data-crash-advice={recommendation.kind}
              className="hud-chamfer-sm mt-4 border border-rose-500/45 bg-gradient-to-br from-[#28151d]/95 via-[#1a1622]/95 to-[#151a27]/95 p-4"
            >
              <div className="flex items-start gap-3">
                <div className="hud-chamfer-sm mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center border border-rose-400/40 bg-rose-500/15 text-rose-300">
                  {recommendation.suggestNewPlane && recommendation.targetHangarStep === 'planes' ? (
                    <Plane className="h-4 w-4" />
                  ) : recommendation.suggestArmor ? (
                    <Shield className="h-4 w-4" />
                  ) : (
                    <Rocket className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-racing text-xs font-bold uppercase tracking-[0.08em] text-rose-300 sm:text-sm">
                    {recommendation.title}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#dbe1eb]">
                    {recommendation.message}
                  </p>
                  {onOpenHangarStep && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        data-crash-cta="primary"
                        onClick={() => onOpenHangarStep(recommendation.targetHangarStep)}
                        className="btn-chamfer font-racing flex cursor-pointer items-center gap-1.5 border border-[#f5c249]/70 bg-[#f5c249]/15 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.08em] text-[#fde047] transition hover:bg-[#f5c249]/25"
                      >
                        {recommendation.targetHangarStep === 'planes' ? (
                          <Plane className="h-3.5 w-3.5" />
                        ) : (
                          <Shield className="h-3.5 w-3.5" />
                        )}
                        <span>{recommendation.ctaLabel}</span>
                      </button>

                      {recommendation.secondaryArmorLabel && (
                        <button
                          type="button"
                          data-crash-cta="secondary"
                          onClick={() =>
                            onOpenHangarStep(
                              recommendation.targetHangarStep === 'planes' ? 'tuning' : 'planes'
                            )
                          }
                          className="btn-chamfer flex cursor-pointer items-center gap-1.5 border border-sky-400/45 bg-sky-500/12 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.08em] text-sky-200 transition hover:bg-sky-500/22"
                        >
                          {recommendation.targetHangarStep === 'planes' ? (
                            <Shield className="h-3.5 w-3.5" />
                          ) : (
                            <Plane className="h-3.5 w-3.5" />
                          )}
                          <span>{recommendation.secondaryArmorLabel}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {totalFlys > 0 && onDoubleRewardAd && (
            <button
              type="button"
              data-double-reward-ad="true"
              disabled={rewardDoubled || adRewardPending}
              onClick={onDoubleRewardAd}
              className="btn-chamfer font-racing mt-3 flex w-full cursor-pointer items-center justify-center gap-2 border border-[#fde047] bg-gradient-to-r from-[#f59e0b] via-[#fbbf24] to-[#fde047] px-5 py-2.5 text-xs font-extrabold uppercase tracking-[0.08em] text-[#1c1304] shadow-[0_0_20px_rgba(251,191,36,0.35)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:border-emerald-400/40 disabled:bg-none disabled:bg-emerald-500/15 disabled:text-emerald-300 disabled:shadow-none"
            >
              <PlayCircle className="h-4 w-4" />
              <span>
                {rewardDoubled
                  ? ui.doubledBtn(totalFlys)
                  : adRewardPending
                  ? ui.loadingAdBtn
                  : ui.doubleAdBtn(totalFlys)}
              </span>
            </button>
          )}

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-[1.35fr_1fr]">
            <button
              type="button"
              data-start="true"
              onClick={onRetry}
              className="btn-chamfer font-racing flex cursor-pointer items-center justify-center gap-2 bg-[#f05a28] px-5 py-3 text-xs font-bold uppercase tracking-[0.12em] text-white transition hover:bg-[#ff703d]"
            >
              <Flame className="h-4 w-4" />
              <span>{ui.rematchBtn}</span>
            </button>

            <button
              type="button"
              onClick={onReturnHangar}
              className="btn-chamfer flex cursor-pointer items-center justify-center gap-2 border border-white/15 bg-[#1c2230] px-4 py-3 text-xs font-bold uppercase tracking-[0.08em] text-[#f6f3ee] hover:border-white/35"
            >
              <Home className="h-3.5 w-3.5 text-sky-400" />
              <span>{ui.hangarBtn}</span>
            </button>
          </div>
        </div>

        <div className="font-mono-num flex items-center justify-between border-t border-white/12 bg-[#0b0e16]/85 px-6 py-3 text-[11px] uppercase tracking-[0.12em] text-[#9aa3b2] sm:px-8">
          <span>{ui.balanceLabel}</span>
          <span className="inline-flex items-center gap-1.5 font-bold text-[#fde047]">
            <FlysCoin size="xs" />
            <span>{flysBalance.toLocaleString(numLocale)} Flys</span>
          </span>
        </div>
      </div>
    </div>
  );
};
