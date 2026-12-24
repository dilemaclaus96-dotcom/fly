import React from 'react';
import { CheckCircle2, Flame, Home, Music, Plane, Play, PlayCircle, Rocket, RotateCcw, Shield, Target, Volume2, VolumeX } from 'lucide-react';
import { getMapById, getPlaneById, MapDef } from '../game/airCatalog';
import { CrashRecommendation, RaceFinishInput, RacePayout } from '../game/airEconomy';
import {
  AppLang,
  getLocalizedMap,
  getLocalizedMission,
  getLocalizedPlane,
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
  adActionBusy?: boolean;
  rewardDoubled?: boolean;
  soundEnabled?: boolean;
  musicEnabled?: boolean;
  onToggleSound?: (enabled: boolean) => void;
  onToggleMusic?: (enabled: boolean) => void;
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
  adActionBusy = false,
  rewardDoubled = false,
  soundEnabled = true,
  musicEnabled = true,
  onToggleSound,
  onToggleMusic,
  onDoubleRewardAd,
  onOpenHangarStep,
  onResume,
  onRetry,
  onReturnHangar,
}) => {
  const ui = getUiStrings(lang);
  const locMap = getLocalizedMap(map, lang);
  const locMission = getLocalizedMission(map, lang);
  const numLocale = getNumberLocale(lang);
  const unlockedMapName = payout?.newlyUnlockedMapId
    ? getLocalizedMap(getMapById(payout.newlyUnlockedMapId), lang).name
    : null;
  const unlockedPlaneNames = (payout?.newlyUnlockedPlaneIds ?? []).map(
    (pid) => getLocalizedPlane(getPlaneById(pid), lang).name
  );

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

            {onToggleSound && onToggleMusic && (
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-pause-sound="true"
                  onClick={() => onToggleSound(!soundEnabled)}
                  className={`hud-chamfer-sm flex cursor-pointer items-center justify-center gap-1.5 border py-2 text-[11px] font-bold uppercase tracking-[0.06em] transition ${
                    soundEnabled
                      ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                      : 'border-rose-400/45 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                  }`}
                >
                  {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                  <span>
                    {ui.sound}: {soundEnabled ? ui.soundOn : ui.soundOff}
                  </span>
                </button>
                <button
                  type="button"
                  data-pause-music="true"
                  onClick={() => onToggleMusic(!musicEnabled)}
                  className={`hud-chamfer-sm flex cursor-pointer items-center justify-center gap-1.5 border py-2 text-[11px] font-bold uppercase tracking-[0.06em] transition ${
                    musicEnabled
                      ? 'border-[#f5c249]/50 bg-[#f5c249]/15 text-[#fde68a] hover:bg-[#f5c249]/25'
                      : 'border-rose-400/45 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                  }`}
                >
                  <Music className="h-3.5 w-3.5" />
                  <span>
                    {ui.music}: {musicEnabled ? ui.soundOn : ui.soundOff}
                  </span>
                </button>
              </div>
            )}

            <div className="mt-4 flex flex-col gap-2.5">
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
  const reachedFinish = finishInput?.reachedFinish ?? false;
  const placement = finishInput?.placement ?? 6;
  const isPodiumFinish = survived && reachedFinish && placement >= 1 && placement <= 3;

  const totalFlys = payout?.totalFlys ?? 0;

  if (isPodiumFinish) {
    const rankAccent =
      placement === 1
        ? 'text-[#fde047] drop-shadow-[0_4px_24px_rgba(250,204,21,0.55)]'
        : placement === 2
        ? 'text-[#bae6fd] drop-shadow-[0_4px_24px_rgba(56,189,248,0.5)]'
        : 'text-[#fdba74] drop-shadow-[0_4px_24px_rgba(249,115,22,0.5)]';

    return (
      <div
        data-podium-ceremony="true"
        data-podium-rank={placement}
        className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between p-4 sm:p-6"
      >
        {/* Top Celebratory Header — leaves center 3D floating virtual podium & fireworks completely unobstructed! */}
        <div className="flex flex-col items-center pt-1 text-center">
          <div className="hud-chamfer-sm border border-white/18 bg-[#0c101b]/78 px-6 py-2 shadow-[0_14px_40px_rgba(0,0,0,0.55)]">
            <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#cbd5e1]">
              {locMap.name} · {planeName}
            </div>
            <h2
              className={`font-racing mt-0.5 text-3xl font-extrabold uppercase leading-none tracking-tight sm:text-5xl ${rankAccent}`}
            >
              {ui.formatPlacement(placement)}
            </h2>
          </div>
        </div>

        {/* Sleek Compact Bottom Result Dock */}
        <div className="pointer-events-auto mx-auto w-full max-w-[760px]">
          <div className="hud-chamfer hud-grid-bg border border-white/18 bg-[#101521]/92 shadow-[0_24px_70px_rgba(0,0,0,0.82)]">
            <div className="h-[3px] w-full bg-gradient-to-r from-[#f05a28] via-[#f5c249] to-sky-400" />
            <div className="p-3.5 sm:p-4">
              {payout && (
                <div
                  data-mission-result={payout.missionCompleted ? 'complete' : 'progress'}
                  className={`hud-chamfer-sm mb-2.5 flex flex-wrap items-center justify-between gap-2 border px-3 py-1.5 text-[11px] font-bold ${
                    payout.missionCompleted
                      ? 'border-emerald-400/55 bg-emerald-950/60 text-emerald-200'
                      : 'border-white/12 bg-white/5 text-[#cbd5e1]'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    {payout.missionCompleted ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Target className="h-3.5 w-3.5 text-[#f5c249]" />
                    )}
                    <span className="uppercase tracking-[0.06em]">
                      {payout.missionCompleted ? ui.missionCompletedBanner : ui.missionProgressBanner}:
                    </span>
                    <span className="font-normal">{locMission.desc}</span>
                  </span>
                  <div className="font-mono-num flex flex-wrap items-center gap-2">
                    {payout.missionNewlyCompleted && payout.missionBonusFlys > 0 && (
                      <span className="text-[#fde047]">+{payout.missionBonusFlys} F</span>
                    )}
                    {unlockedMapName && (
                      <span className="rounded-xs bg-sky-500/20 px-1.5 py-0.5 text-[10px] text-sky-200">
                        {ui.unlockedTrackBanner(unlockedMapName)}
                      </span>
                    )}
                    {unlockedPlaneNames.map((pn) => (
                      <span
                        key={pn}
                        className="rounded-xs bg-[#f5c249]/25 px-1.5 py-0.5 text-[10px] text-[#fde047]"
                      >
                        {ui.unlockedPlaneBanner(pn)}
                      </span>
                    ))}
                    {!payout.missionCompleted && (
                      <span>
                        {payout.missionCurrent}/{payout.missionTarget}
                        {map.mission.type === 'survive_armor' ? '%' : ''}
                      </span>
                    )}
                  </div>
                </div>
              )}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-[1.05fr_1.25fr] md:items-center">
                {/* Compact Telemetry Strip */}
                <div className="font-mono-num grid grid-cols-3 gap-2">
                  <div className="hud-chamfer-sm border border-[#f5c249]/55 bg-[#272116] px-3 py-2.5">
                    <div className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#f5c249]">
                      {rewardDoubled ? ui.rewardDoubledLabel : ui.rewardLabel}
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-xl font-bold leading-none text-[#fde047] sm:text-2xl">
                      <span>+{rewardDoubled ? totalFlys * 2 : totalFlys}</span>
                      <FlysCoin size="sm" />
                    </div>
                  </div>

                  <div className="hud-chamfer-sm border border-white/14 bg-[#1a202e] px-3 py-2.5">
                    <div className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#9aa3b2]">
                      {ui.timeLabel}
                    </div>
                    <div className="mt-1 text-xl font-bold leading-none text-[#f6f3ee] sm:text-2xl">
                      {finishInput ? `${finishInput.finishTimeSec.toFixed(1)}${ui.secUnit}` : '—'}
                    </div>
                  </div>

                  <div className="hud-chamfer-sm border border-white/14 bg-[#1a202e] px-3 py-2.5">
                    <div className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#9aa3b2]">
                      {ui.killsLabel}
                    </div>
                    <div className="mt-1 text-xl font-bold leading-none text-rose-400 sm:text-2xl">
                      {finishInput?.kills ?? 0}
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col gap-2">
                  {totalFlys > 0 && onDoubleRewardAd && (
                    <button
                      type="button"
                      data-double-reward-ad="true"
                      disabled={rewardDoubled || adRewardPending}
                      onClick={onDoubleRewardAd}
                      className="btn-chamfer font-racing flex w-full cursor-pointer items-center justify-center gap-2 border border-[#fde047] bg-gradient-to-r from-[#f59e0b] via-[#fbbf24] to-[#fde047] px-4 py-2 text-xs font-extrabold uppercase tracking-[0.08em] text-[#1c1304] shadow-[0_0_20px_rgba(251,191,36,0.35)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:border-emerald-400/40 disabled:bg-none disabled:bg-emerald-500/15 disabled:text-emerald-300 disabled:shadow-none"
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

                  <div className="grid grid-cols-[1.3fr_1fr] gap-2">
                    <button
                      type="button"
                      data-start="true"
                      disabled={adActionBusy}
                      onClick={onRetry}
                      className="btn-chamfer font-racing flex cursor-pointer items-center justify-center gap-2 bg-[#f05a28] px-4 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-white transition hover:bg-[#ff703d] disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      <Flame className="h-4 w-4" />
                      <span>{ui.rematchBtn}</span>
                    </button>

                    <button
                      type="button"
                      disabled={adActionBusy}
                      onClick={onReturnHangar}
                      className="btn-chamfer flex cursor-pointer items-center justify-center gap-2 border border-white/15 bg-[#1c2230] px-3 py-2.5 text-xs font-bold uppercase tracking-[0.08em] text-[#f6f3ee] hover:border-white/35 disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      <Home className="h-3.5 w-3.5 text-sky-400" />
                      <span>{ui.hangarBtn}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="font-mono-num flex items-center justify-between border-t border-white/12 bg-[#0b0e16]/90 px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-[#9aa3b2]">
              <span>{ui.balanceLabel}</span>
              <span className="inline-flex items-center gap-1.5 font-bold text-[#fde047]">
                <FlysCoin size="xs" />
                <span>{flysBalance.toLocaleString(numLocale)} Flys</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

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

          {payout && (
            <div
              data-mission-result={payout.missionCompleted ? 'complete' : 'progress'}
              className={`hud-chamfer-sm mt-4 flex flex-wrap items-center justify-between gap-2 border px-3.5 py-2 text-xs font-bold ${
                payout.missionCompleted
                  ? 'border-emerald-400/55 bg-emerald-950/60 text-emerald-200'
                  : 'border-white/14 bg-white/5 text-[#cbd5e1]'
              }`}
            >
              <span className="flex items-center gap-1.5">
                {payout.missionCompleted ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <Target className="h-4 w-4 shrink-0 text-[#f5c249]" />
                )}
                <span className="truncate">{locMission.desc}</span>
              </span>
              <span className="font-mono-num flex flex-wrap items-center gap-2">
                {payout.missionCompleted ? (
                  <span className="text-emerald-300">{ui.missionDone}</span>
                ) : (
                  <span>
                    {payout.missionCurrent}/{payout.missionTarget}
                    {map.mission.type === 'survive_armor' ? '%' : ''}
                  </span>
                )}
                {payout.missionNewlyCompleted && payout.missionBonusFlys > 0 && (
                  <span className="text-[#fde047]">+{payout.missionBonusFlys} F</span>
                )}
                {unlockedMapName && (
                  <span className="rounded-xs bg-sky-500/20 px-1.5 py-0.5 text-[10px] text-sky-200">
                    {ui.unlockedTrackBanner(unlockedMapName)}
                  </span>
                )}
                {unlockedPlaneNames.map((pn) => (
                  <span
                    key={pn}
                    className="rounded-xs bg-[#f5c249]/25 px-1.5 py-0.5 text-[10px] text-[#fde047]"
                  >
                    {ui.unlockedPlaneBanner(pn)}
                  </span>
                ))}
              </span>
            </div>
          )}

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
              disabled={adActionBusy}
              onClick={onRetry}
              className="btn-chamfer font-racing flex cursor-pointer items-center justify-center gap-2 bg-[#f05a28] px-5 py-3 text-xs font-bold uppercase tracking-[0.12em] text-white transition hover:bg-[#ff703d] disabled:cursor-not-allowed disabled:opacity-55"
            >
              <Flame className="h-4 w-4" />
              <span>{ui.rematchBtn}</span>
            </button>

            <button
              type="button"
              disabled={adActionBusy}
              onClick={onReturnHangar}
              className="btn-chamfer flex cursor-pointer items-center justify-center gap-2 border border-white/15 bg-[#1c2230] px-4 py-3 text-xs font-bold uppercase tracking-[0.08em] text-[#f6f3ee] hover:border-white/35 disabled:cursor-not-allowed disabled:opacity-55"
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
