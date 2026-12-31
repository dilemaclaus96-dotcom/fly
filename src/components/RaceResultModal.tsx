import React from 'react';
import {
  Flame,
  Home,
  Play,
  PlayCircle,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { getMapById, getPlaneById, MapDef, PlaneId } from '../game/airCatalog';
import {
  CrashRecommendation,
  getMaxMissileStockForPlane,
  getTotalMissionStars,
  MAX_ARMOR_LEVEL,
  PilotSave,
  RaceFinishInput,
  RacePayout,
} from '../game/airEconomy';
import {
  AppLang,
  getLocalizedMap,
  getLocalizedPlane,
  getNumberLocale,
  getUiStrings,
} from '../game/airI18n';
import {
  CardDropItem,
  getCollectibleCardById,
  getLocalizedCardText,
  getNextStarTargetShip,
  getShipStarProgress,
  MAX_TOTAL_STARS,
} from '../game/cardSystem';
import { getLocalizedMissionContract, getMissionContractByMapId } from '../game/missionModes';
import { FlysCoin } from './FlysCoin';

interface RaceResultModalProps {
  kind: 'paused' | 'result';
  lang: AppLang;
  map: MapDef;
  planeName: string;
  flysBalance: number;
  save?: PilotSave;
  wasTestDrivePlaneId?: PlaneId | null;
  finishInput?: RaceFinishInput;
  payout?: RacePayout;
  recommendation?: CrashRecommendation;
  adRewardPending?: boolean;
  adActionBusy?: boolean;
  rewardDoubled?: boolean;
  extraBonusCard?: CardDropItem | null;
  riskRescued?: boolean;
  soundEnabled?: boolean;
  musicEnabled?: boolean;
  onToggleSound?: (enabled: boolean) => void;
  onToggleMusic?: (enabled: boolean) => void;
  onDoubleRewardAd?: () => void;
  onEmergencyReviveAd?: () => void;
  onRescueRiskHaulAd?: () => void;
  onTestDrivePlane?: (planeId: PlaneId) => void;
  onOpenStore?: () => void;
  onOpenCardAlbum?: () => void;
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
  save,
  wasTestDrivePlaneId = null,
  finishInput,
  payout,
  adRewardPending = false,
  adActionBusy = false,
  rewardDoubled = false,
  extraBonusCard = null,
  riskRescued = false,
  soundEnabled = true,
  onToggleSound,
  onDoubleRewardAd,
  onEmergencyReviveAd,
  onRescueRiskHaulAd,
  onTestDrivePlane,
  onOpenHangarStep,
  onResume,
  onRetry,
  onReturnHangar,
}) => {
  const ui = getUiStrings(lang);
  const locMap = getLocalizedMap(map, lang);
  const numLocale = getNumberLocale(lang);
  const isRu = lang === 'ru';
  const contract = getMissionContractByMapId(map.id);
  const locContract = getLocalizedMissionContract(contract, lang);

  const totalStars = save ? getTotalMissionStars(save) : 0;
  const nextShipId = save
    ? getNextStarTargetShip(totalStars, save.ownedPlanes ?? [])
    : null;
  const nextShip = nextShipId ? getPlaneById(nextShipId) : null;
  const nextShipProg = nextShipId ? getShipStarProgress(totalStars, nextShipId) : null;

  const unlockedMapName = payout?.newlyUnlockedMapId
    ? getLocalizedMap(getMapById(payout.newlyUnlockedMapId), lang).name
    : null;
  const unlockedPlaneNames = (payout?.newlyUnlockedPlaneIds ?? []).map(
    (pid) => getLocalizedPlane(getPlaneById(pid), lang).name
  );

  // =========================================================================
  // PAUSE MODAL
  // =========================================================================
  if (kind === 'paused') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060912]/84 p-4 backdrop-blur-md">
        <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-white/14 bg-[#0d1220]/96 shadow-[0_32px_90px_rgba(0,0,0,0.88)]">
          <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-white/30 to-transparent" />
          <div className="flex items-center justify-between border-b border-white/10 bg-[#090d18]/90 px-5 py-3 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-400">
            <span>{locMap.name}</span>
            <span className="text-sky-300">{ui.pauseHeader}</span>
          </div>

          <div className="p-6 text-center">
            <h2 className="font-racing text-3xl font-extrabold uppercase tracking-tight text-white">
              {ui.pauseTitle}
            </h2>
            <p className="mt-1 text-xs font-medium text-sky-300">{planeName}</p>

            {onToggleSound && (
              <button
                type="button"
                data-pause-sound="true"
                onClick={() => onToggleSound(!soundEnabled)}
                className={`mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold uppercase tracking-[0.06em] transition ${
                  soundEnabled
                    ? 'border-emerald-400/40 bg-emerald-500/14 text-emerald-200 hover:bg-emerald-500/22'
                    : 'border-rose-400/40 bg-rose-500/14 text-rose-200 hover:bg-rose-500/22'
                }`}
              >
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                <span>
                  {ui.sound}: {soundEnabled ? ui.soundOn : ui.soundOff}
                </span>
              </button>
            )}

            <div className="mt-4 flex flex-col gap-2.5">
              <button
                type="button"
                data-pause-resume="true"
                onClick={onResume}
                className="cta-fly-orange font-racing flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#ffab73]/70 py-2.5 text-xs font-extrabold uppercase tracking-[0.1em] text-white transition"
              >
                <Play className="h-4 w-4" />
                <span>{ui.resumeBtn}</span>
              </button>

              <button
                type="button"
                data-pause-restart="true"
                onClick={onRetry}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/14 bg-white/[0.06] py-2.5 text-xs font-bold uppercase tracking-[0.08em] text-white transition hover:border-white/30 hover:bg-white/[0.11]"
              >
                <RotateCcw className="h-3.5 w-3.5 text-sky-400" />
                <span>{ui.restartBtn}</span>
              </button>

              <button
                type="button"
                data-pause-hangar="true"
                onClick={onReturnHangar}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#090d18] py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-slate-300 transition hover:border-white/25 hover:text-white"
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
  const gameMode = payout?.gameMode ?? finishInput?.gameMode ?? 'missions';
  const stars = payout?.stars ?? 0;
  const isVictory =
    gameMode === 'risk_run'
      ? Boolean(payout?.riskRunCashedOut)
      : gameMode === 'free_flight'
      ? survived && reachedFinish
      : survived && reachedFinish && (stars >= 1 || Boolean(payout?.missionCompleted));

  const totalFlys = payout?.totalFlys ?? 0;
  const displayFlys = rewardDoubled ? totalFlys * 2 : totalFlys;
  const newModuleDrops = [
    ...(payout?.cardDrops ?? []),
    ...(extraBonusCard ? [extraBonusCard] : []),
  ].filter((d) => d.isNew);

  // =========================================================================
  // VICTORY MODAL — Crisp Stars, Next-Ship Star Goal & Module Unlock
  // =========================================================================
  if (isVictory) {
    return (
      <div
        data-result-outcome="victory"
        className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[#050812]/80 p-4 backdrop-blur-md"
      >
        <div className="w-full max-w-[560px] overflow-hidden rounded-2xl border border-white/14 bg-[#0c1220]/96 shadow-[0_32px_95px_rgba(0,0,0,0.9)]">
          <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#38bdf8] to-transparent opacity-80" />

          <div className="border-b border-white/10 bg-[#090e1a]/90 px-6 py-5 text-center">
            <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-sky-300">
              {locMap.name} ·{' '}
              {gameMode === 'risk_run'
                ? isRu
                  ? `Куш-забег · Волна ${payout?.riskRunWave ?? 1}`
                  : `Risk Run · Wave ${payout?.riskRunWave ?? 1}`
                : gameMode === 'free_flight'
                ? isRu
                  ? 'Свободный полёт'
                  : 'Free Flight'
                : locContract.title}
            </div>

            <h2 className="font-racing mt-2 text-3xl font-extrabold uppercase tracking-tight text-white sm:text-4xl">
              {gameMode === 'risk_run'
                ? isRu
                  ? 'КУШ ЗАБРАН!'
                  : 'JACKPOT BANKED!'
                : gameMode === 'free_flight'
                ? isRu
                  ? 'ПОЛЁТ ЗАВЕРШЁН!'
                  : 'FLIGHT COMPLETE!'
                : isRu
                ? 'МИССИЯ ВЫПОЛНЕНА!'
                : 'MISSION COMPLETE!'}
            </h2>

            {gameMode !== 'free_flight' && (
              <div className="mt-3 flex items-center justify-center gap-2">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`h-8 w-8 ${
                      s <= stars
                        ? 'fill-[#fde047] text-[#fde047] drop-shadow-[0_0_12px_rgba(253,224,71,0.65)]'
                        : 'text-white/15'
                    }`}
                  />
                ))}
              </div>
            )}

            {/* Newly unlocked Ships / Maps banners */}
            {(unlockedMapName || unlockedPlaneNames.length > 0) && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
                {unlockedPlaneNames.map((pn) => (
                  <span
                    key={pn}
                    className="rounded-xl border border-[#fde047]/65 bg-[#fde047]/16 px-3 py-1 text-[#fde047]"
                  >
                    {ui.unlockedPlaneBanner(pn)}
                  </span>
                ))}
                {unlockedMapName && (
                  <span className="rounded-xl border border-sky-400/50 bg-sky-500/16 px-3 py-1 text-sky-100">
                    {ui.unlockedTrackBanner(unlockedMapName)}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3.5 p-5 sm:px-6">
            {/* Test Drive follow-up hook */}
            {wasTestDrivePlaneId && !save?.ownedPlanes.includes(wasTestDrivePlaneId) && (
              <div className="rounded-xl border border-sky-400/40 bg-[#0e1f42]/80 px-4 py-2.5 text-center text-xs font-semibold text-sky-100">
                {(() => {
                  const tdPlane = getPlaneById(wasTestDrivePlaneId);
                  const tdProg = getShipStarProgress(totalStars, wasTestDrivePlaneId);
                  return isRu
                    ? `Понравился «${getLocalizedPlane(tdPlane, lang).name}»? Осталось всего ${tdProg.remainingStars} ★ — и он твой навсегда!`
                    : `Loved ${getLocalizedPlane(tdPlane, lang).name}? Only ${tdProg.remainingStars} ★ left to keep it forever!`;
                })()}
              </div>
            )}

            {/* Unlocked Combat Module Card if picked up in flight */}
            {newModuleDrops.length > 0 && (
              <div className="flex flex-col gap-2">
                {newModuleDrops.map((d, i) => {
                  const card = getCollectibleCardById(d.cardId);
                  if (!card) return null;
                  const txt = getLocalizedCardText(card, lang);
                  return (
                    <div
                      key={`${d.cardId}-${i}`}
                      data-revealed-card={card.id}
                      className="flex items-center gap-3 overflow-hidden rounded-xl border border-sky-400/45 bg-[#0f182c] p-2.5"
                    >
                      {card.imageSrc && (
                        <img
                          src={card.imageSrc}
                          alt={txt.title}
                          className="h-14 w-24 shrink-0 rounded-lg object-cover"
                        />
                      )}
                      <div className="min-w-0 flex-1 text-left">
                        <div className="text-[10px] font-bold uppercase text-emerald-300">
                          {isRu ? 'НОВЫЙ БОЕВОЙ МОДУЛЬ!' : 'NEW COMBAT MODULE!'}
                        </div>
                        <div className="font-racing truncate text-sm font-extrabold uppercase text-white">
                          {txt.title}
                        </div>
                        <div className="truncate text-[11px] text-slate-300">
                          {txt.protects ?? txt.subtitle}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Star Road Progress toward Next Locked Ship */}
            {nextShip && nextShipProg && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#121829] px-4 py-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                  <Star className="h-4 w-4 fill-[#fde047] text-[#fde047]" />
                  <span>
                    {isRu
                      ? `До «${getLocalizedPlane(nextShip, lang).name}»: ещё ${nextShipProg.remainingStars} ★`
                      : `Next: ${getLocalizedPlane(nextShip, lang).name} (${nextShipProg.remainingStars} ★ left)`}
                  </span>
                </div>
                <span className="font-mono-num text-xs font-extrabold text-[#fde047]">
                  {totalStars}/{nextShipProg.requiredStars} ★
                </span>
              </div>
            )}

            {/* Reward Flys Row */}
            <div className="flex items-center justify-between rounded-xl border border-[#c9ad6a]/40 bg-[#1a160f]/90 px-4 py-3">
              <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#e6c97f]">
                {rewardDoubled ? ui.rewardDoubledLabel : ui.rewardLabel}
              </span>
              <div className="font-mono-num flex items-center gap-1.5 text-2xl font-extrabold text-[#fde047]">
                <span>+{displayFlys.toLocaleString(numLocale)}</span>
                <FlysCoin size="sm" />
              </div>
            </div>

            {/* Optional ×2 Flys Rewarded Ad */}
            {totalFlys > 0 && onDoubleRewardAd && (
              <button
                type="button"
                data-double-reward-ad="true"
                disabled={rewardDoubled || adRewardPending}
                onClick={onDoubleRewardAd}
                className="font-racing flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#fde047]/80 bg-gradient-to-r from-[#d97706] via-[#f59e0b] to-[#fbbf24] px-4 py-2.5 text-xs font-extrabold uppercase tracking-[0.06em] text-[#1a1204] shadow-[0_6px_20px_rgba(245,158,11,0.3)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:border-emerald-400/40 disabled:bg-none disabled:bg-emerald-500/15 disabled:text-emerald-300 disabled:shadow-none"
              >
                <PlayCircle className="h-4 w-4" />
                <span>
                  {rewardDoubled
                    ? isRu
                      ? 'НАГРАДА УДВОЕНА'
                      : 'REWARD DOUBLED'
                    : adRewardPending
                    ? ui.loadingAdBtn
                    : isRu
                    ? `×2 FLYS (+${totalFlys}) · 1 ВИДЕО`
                    : `×2 FLYS (+${totalFlys}) · 1 AD`}
                </span>
              </button>
            )}

            {/* Primary Actions */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                data-start="true"
                disabled={adActionBusy}
                onClick={onRetry}
                className="cta-fly-orange font-racing flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#ffab73]/70 px-4 py-3 text-xs font-extrabold uppercase tracking-[0.08em] text-white transition disabled:opacity-55"
              >
                <Flame className="h-4 w-4" />
                <span>{ui.rematchBtn}</span>
              </button>

              <button
                type="button"
                disabled={adActionBusy}
                onClick={onReturnHangar}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/14 bg-white/[0.06] px-4 py-3 text-xs font-bold uppercase tracking-[0.07em] text-white transition hover:border-white/30 hover:bg-white/[0.11] disabled:opacity-55"
              >
                <Home className="h-4 w-4 text-sky-400" />
                <span>{ui.hangarBtn}</span>
              </button>
            </div>
          </div>

          <div className="font-mono-num flex items-center justify-between border-t border-white/10 bg-[#070b14]/95 px-5 py-2.5 text-[11px] uppercase tracking-[0.08em] text-slate-400">
            <span>
              ★ {totalStars}/{MAX_TOTAL_STARS}
            </span>
            <span className="inline-flex items-center gap-1.5 font-bold text-[#fde047]">
              <FlysCoin size="xs" />
              <span>{flysBalance.toLocaleString(numLocale)} Flys</span>
            </span>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // DEFEAT MODAL — Ultra-Clean, Readable in 1 Second (Zero Clutter!)
  // =========================================================================
  const showEmergencyRevive = Boolean(payout?.canEmergencyRevive && onEmergencyReviveAd);
  const showRescueRisk = Boolean(payout?.canRescueRiskHaul && !riskRescued && onRescueRiskHaulAd);
  const progressPct = Math.max(0, Math.min(100, finishInput?.progressPct ?? 0));

  const currentPlaneId = finishInput?.planeId ?? save?.selectedPlaneId ?? 'strizh_1';
  const curArmorLv = save?.armorLevels?.[currentPlaneId] ?? 0;
  const needsArmor = curArmorLv < MAX_ARMOR_LEVEL;
  const mCap = getMaxMissileStockForPlane(currentPlaneId);
  const needsMissiles = mCap > 0 && (save?.missileStock ?? 0) < mCap;
  const tuningHintTag =
    needsArmor && needsMissiles
      ? isRu
        ? '+броня / ракеты'
        : '+armor / missiles'
      : needsArmor
      ? isRu
        ? '+броня'
        : '+armor'
      : needsMissiles
      ? isRu
        ? '+ракеты'
        : '+missiles'
      : null;

  const canOfferTestDrive =
    Boolean(nextShip && onTestDrivePlane && map.index >= 2 && !wasTestDrivePlaneId);

  return (
    <div
      data-result-outcome="defeat"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#050812]/84 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-[440px] overflow-hidden rounded-2xl border border-white/14 bg-[#0c111f]/96 shadow-[0_32px_95px_rgba(0,0,0,0.9)]">
        <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-white/30 to-transparent" />

        {/* Clean Title + Single Progress Bar */}
        <div className="px-6 pt-6 pb-4 text-center">
          <h2 className="font-racing text-3xl font-extrabold uppercase tracking-tight text-white">
            {gameMode === 'risk_run'
              ? isRu
                ? 'КУШ ПОТЕРЯН'
                : 'HAUL LOST'
              : !survived
              ? isRu
                ? 'КОРАБЛЬ ПОДБИТ'
                : 'SHIP DESTROYED'
              : isRu
              ? 'НЕ УСПЕЛ'
              : 'MISSION FAILED'}
          </h2>

          <div className="mt-3">
            <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-300">
              <span>{locMap.name}</span>
              <span className="font-mono-num text-sky-300">
                {isRu ? `Пройдено ${progressPct}%` : `${progressPct}% reached`}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2563eb] to-[#38bdf8]"
                style={{ width: `${Math.max(4, progressPct)}%` }}
              />
            </div>
          </div>

          {/* One ultra-short helpful line if undergeared — ZERO paragraphs! */}
          {tuningHintTag && (
            <p className="mt-2.5 text-xs text-slate-400">
              {isRu
                ? `Усиль корабль в Тюнинге (${tuningHintTag}), чтобы прорваться.`
                : `Upgrade in Tuning (${tuningHintTag}) to clear this track.`}
            </p>
          )}
        </div>

        {/* Clean Action Stack */}
        <div className="flex flex-col gap-2.5 px-6 pb-6">
          {/* 1 Primary Rescue/Continue CTA (when eligible) */}
          {showEmergencyRevive && (
            <button
              type="button"
              data-emergency-revive-ad="true"
              disabled={adRewardPending}
              onClick={onEmergencyReviveAd}
              className="font-racing flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-sky-400/75 bg-gradient-to-r from-[#133b7c] via-[#1d5bb8] to-[#0284c7] px-4 py-3 text-xs font-extrabold uppercase tracking-[0.07em] text-white shadow-[0_6px_22px_rgba(2,132,199,0.34)] transition hover:brightness-110 disabled:opacity-55"
            >
              <Shield className="h-4 w-4 text-sky-200" />
              <span>
                {adRewardPending
                  ? ui.loadingAdBtn
                  : isRu
                  ? 'ПРОДОЛЖИТЬ СО ЩИТОМ · 1 ВИДЕО'
                  : 'CONTINUE WITH SHIELD · 1 AD'}
              </span>
            </button>
          )}

          {showRescueRisk && (
            <button
              type="button"
              data-rescue-risk-ad="true"
              disabled={adRewardPending}
              onClick={onRescueRiskHaulAd}
              className="font-racing flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-300/80 bg-gradient-to-r from-[#d97706] to-[#ea580c] px-4 py-3 text-xs font-extrabold uppercase tracking-[0.07em] text-white transition hover:brightness-110 disabled:opacity-55"
            >
              <PlayCircle className="h-4 w-4" />
              <span>
                {adRewardPending
                  ? ui.loadingAdBtn
                  : isRu
                  ? `СПАСТИ КУШ (+${payout?.riskRunLostFlys ?? 0} FLYS) · 1 ВИДЕО`
                  : `RESCUE HAUL (+${payout?.riskRunLostFlys ?? 0} FLYS) · 1 AD`}
              </span>
            </button>
          )}

          {/* Optional Test Drive Hook on Next Locked Ship */}
          {canOfferTestDrive && nextShip && nextShipProg && (
            <button
              type="button"
              data-test-drive-btn="true"
              disabled={adRewardPending || adActionBusy}
              onClick={() => onTestDrivePlane?.(nextShip.id)}
              className="font-racing flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#fde047]/60 bg-[#231d10]/90 px-4 py-2.5 text-xs font-extrabold uppercase tracking-[0.06em] text-[#fde047] transition hover:border-[#fde047] hover:bg-[#2d2413] disabled:opacity-55"
            >
              <Sparkles className="h-4 w-4" />
              <span>
                {isRu
                  ? `ТЕСТ-ДРАЙВ «${getLocalizedPlane(nextShip, lang).name}» · 1 ВИДЕО`
                  : `TEST DRIVE ${getLocalizedPlane(nextShip, lang).name} · 1 AD`}
              </span>
            </button>
          )}

          {/* Core Row: Retry + Tuning */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              data-start="true"
              disabled={adActionBusy}
              onClick={onRetry}
              className="cta-fly-orange font-racing flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#ffab73]/70 px-4 py-3 text-xs font-extrabold uppercase tracking-[0.08em] text-white transition disabled:opacity-55"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{isRu ? 'ЗАНОВО' : 'RETRY'}</span>
            </button>

            {onOpenHangarStep ? (
              <button
                type="button"
                data-crash-cta="primary"
                disabled={adActionBusy}
                onClick={() => onOpenHangarStep('tuning')}
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-white/16 bg-white/[0.07] px-3 py-2 text-white transition hover:border-white/35 hover:bg-white/[0.12] disabled:opacity-55"
              >
                <span className="font-racing flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.06em]">
                  <Wrench className="h-3.5 w-3.5 text-sky-400" />
                  <span>{isRu ? 'В ТЮНИНГ' : 'TUNING'}</span>
                </span>
                {tuningHintTag && (
                  <span className="text-[10px] font-semibold text-sky-300">{tuningHintTag}</span>
                )}
              </button>
            ) : (
              <button
                type="button"
                disabled={adActionBusy}
                onClick={onReturnHangar}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/14 bg-white/[0.06] px-4 py-3 text-xs font-bold uppercase text-white"
              >
                <Home className="h-4 w-4 text-sky-400" />
                <span>{ui.hangarBtn}</span>
              </button>
            )}
          </div>

          {/* Subtle Return to Hangar Link */}
          {onOpenHangarStep && (
            <button
              type="button"
              disabled={adActionBusy}
              onClick={onReturnHangar}
              className="mt-0.5 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold uppercase tracking-[0.08em] text-slate-400 transition hover:bg-white/[0.04] hover:text-white disabled:opacity-55"
            >
              <Home className="h-3.5 w-3.5" />
              <span>{ui.hangarBtn}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
