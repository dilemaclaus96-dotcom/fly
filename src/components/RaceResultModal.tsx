import React from 'react';
import {
  AlertTriangle,
  Flame,
  Home,
  Play,
  PlayCircle,
  Rocket,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { PLANE_CARD_ART } from '../game/airAssets';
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
  onFreeMissileReloadAd?: () => void;
  adMissilePending?: boolean;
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
  onFreeMissileReloadAd,
  adMissilePending = false,
  onTestDrivePlane,
  onOpenStore,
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
  const isTestDriveRun = Boolean(
    finishInput?.isTestDrive ||
      (wasTestDrivePlaneId && !save?.ownedPlanes.includes(wasTestDrivePlaneId))
  );
  const isVictory =
    isTestDriveRun
      ? survived && reachedFinish
      : gameMode === 'risk_run'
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
              {isTestDriveRun
                ? isRu
                  ? 'ТЕСТ-ДРАЙВ ЗАВЕРШЁН!'
                  : 'TEST DRIVE COMPLETE!'
                : gameMode === 'risk_run'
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

            {gameMode !== 'free_flight' && !isTestDriveRun && (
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

            {isTestDriveRun && (
              <p className="mt-2 text-xs font-semibold text-amber-300">
                {isRu
                  ? 'Пробный вылет — звёзды и прохождение миссии не засчитываются'
                  : 'Trial flight — mission clear & stars are not awarded'}
              </p>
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
  // DEFEAT MODAL — Wide AAA Action-Focused Screen (Zero Gray Dead Buttons!)
  // =========================================================================
  const showEmergencyRevive = Boolean(payout?.canEmergencyRevive && onEmergencyReviveAd);
  const showRescueRisk = Boolean(payout?.canRescueRiskHaul && !riskRescued && onRescueRiskHaulAd);
  const progressPct = Math.max(0, Math.min(100, finishInput?.progressPct ?? 0));

  const currentPlaneId = finishInput?.planeId ?? save?.selectedPlaneId ?? 'strizh_1';
  const currentPlane = getPlaneById(currentPlaneId);
  const currentPlaneTitle = getLocalizedPlane(currentPlane, lang).name;
  const currentPlaneArt = PLANE_CARD_ART[currentPlaneId];
  const curArmorLv = save?.armorLevels?.[currentPlaneId] ?? 0;
  const needsArmor = curArmorLv < MAX_ARMOR_LEVEL;
  const mCap = getMaxMissileStockForPlane(currentPlaneId);
  const needsMissiles = mCap > 0 && (save?.missileStock ?? 0) < mCap;
  const tuningHintTag =
    needsArmor && needsMissiles
      ? isRu
        ? '+броня и ракеты'
        : '+armor & missiles'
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
  const nextShipArt = nextShip ? PLANE_CARD_ART[nextShip.id] : null;
  const nextShipName = nextShip ? getLocalizedPlane(nextShip, lang).name : '';

  return (
    <div
      data-result-outcome="defeat"
      className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[#050812]/88 p-3 backdrop-blur-md sm:p-5"
    >
      <div className="w-full max-w-[680px] overflow-hidden rounded-2xl border border-rose-500/30 bg-[#0d111d]/98 shadow-[0_36px_110px_rgba(0,0,0,0.94)]">
        <div className="h-[3px] w-full bg-gradient-to-r from-rose-600 via-orange-400 to-rose-600" />

        {/* 1. HERO DAMAGED SHIP HEADER (Shows the EXACT ship you flew, ZERO useless map subtitle!) */}
        <div className="flex flex-col gap-4 border-b border-white/10 bg-gradient-to-b from-[#1a111a]/90 via-[#121420]/95 to-[#0d111d] p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="relative h-24 w-full shrink-0 overflow-hidden rounded-xl border border-rose-400/45 bg-[#090c14] shadow-[0_8px_24px_rgba(244,63,94,0.22)] sm:h-24 sm:w-40">
            {currentPlaneArt?.src && (
              <img
                src={currentPlaneArt.src}
                alt={currentPlaneTitle}
                className="h-full w-full object-cover brightness-[0.88] contrast-[1.08]"
              />
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-rose-950/75 via-transparent to-black/30" />
            <span className="font-racing absolute bottom-1.5 left-2 right-2 truncate text-[11px] font-extrabold uppercase tracking-[0.06em] text-white drop-shadow">
              {currentPlaneTitle}
            </span>
            <span className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-md border border-rose-300/60 bg-rose-600/90 text-white shadow">
              <AlertTriangle className="h-3.5 w-3.5" />
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-racing text-2xl font-extrabold uppercase tracking-tight text-white sm:text-3xl">
                {gameMode === 'risk_run'
                  ? isRu
                    ? 'КУШ ПОТЕРЯН'
                    : 'HAUL LOST'
                  : !survived
                  ? isRu
                    ? 'КОРАБЛЬ ПОДБИТ'
                    : 'SHIP DESTROYED'
                  : isRu
                  ? 'НЕ УСПЕЛ ДО ФИНИША'
                  : 'MISSION FAILED'}
              </h2>
              <span className="font-mono-num rounded-lg border border-sky-300/40 bg-sky-500/15 px-2.5 py-1 text-xs font-extrabold text-sky-200">
                {isRu ? `Пройдено ${progressPct}%` : `${progressPct}% done`}
              </span>
            </div>

            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full border border-white/10 bg-white/8">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 via-cyan-400 to-lime-300 shadow-[0_0_12px_rgba(56,189,248,0.6)]"
                style={{ width: `${Math.max(5, progressPct)}%` }}
              />
            </div>

            <p className="mt-2.5 text-xs font-medium text-zinc-300">
              {isRu
                ? `«${currentPlaneTitle}» не дотянул до финиша — вернись в полёт прямо с этого места или усиль корабль.`
                : `${currentPlaneTitle} went down — jump right back in from here or power up your ship.`}
            </p>
          </div>
        </div>

        {/* 2. HIGH-CONVERSION VOLUMETRIC ACTION STACK */}
        <div className="flex flex-col gap-3 p-5 sm:p-6">
          {/* A. CONTINUE PLAYING RIGHT FROM THIS SPOT (Crystal-Clear Hero CTA!) */}
          {showEmergencyRevive && (
            <button
              type="button"
              data-emergency-revive-ad="true"
              disabled={adRewardPending}
              onClick={onEmergencyReviveAd}
              className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-lime-300/90 bg-gradient-to-b from-[#4ade80] via-[#16a34a] to-[#15803d] px-4 py-3.5 text-left shadow-[0_8px_26px_rgba(34,197,94,0.42),inset_0_1px_0_rgba(255,255,255,0.65)] transition hover:brightness-108 active:scale-[0.99] disabled:opacity-55"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/45 bg-[#042410]/30 text-white shadow-inner">
                  <Shield className="h-6 w-6" />
                </div>
                <div>
                  <div className="font-racing text-sm font-extrabold uppercase tracking-[0.05em] text-[#032210] sm:text-base">
                    {adRewardPending
                      ? ui.loadingAdBtn
                      : isRu
                      ? 'ПРОДОЛЖИТЬ ПОЛЁТ С ЭТОГО МЕСТА'
                      : 'CONTINUE FLIGHT FROM HERE'}
                  </div>
                  <div className="text-xs font-bold text-[#053318]/90">
                    {isRu
                      ? `Мгновенный старт с ${progressPct}% трассы + полный энергощит`
                      : `Resume right at ${progressPct}% with full energy shield`}
                  </div>
                </div>
              </div>

              <span className="font-racing inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/55 bg-[#042410]/85 px-3 py-2 text-xs font-extrabold uppercase text-lime-300 shadow">
                <PlayCircle className="h-4 w-4" />
                <span>{isRu ? '1 ВИДЕО' : '1 AD'}</span>
              </span>
            </button>
          )}

          {showRescueRisk && (
            <button
              type="button"
              data-rescue-risk-ad="true"
              disabled={adRewardPending}
              onClick={onRescueRiskHaulAd}
              className="font-racing flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-amber-200/85 bg-gradient-to-b from-amber-400 via-orange-500 to-orange-700 px-4 py-3.5 text-white shadow-[0_8px_24px_rgba(249,115,22,0.42),inset_0_1px_0_rgba(255,255,255,0.55)] transition hover:brightness-110 disabled:opacity-55"
            >
              <span className="text-sm font-extrabold uppercase tracking-[0.05em]">
                {adRewardPending
                  ? ui.loadingAdBtn
                  : isRu
                  ? `СПАСТИ ВЕСЬ КУШ (+${payout?.riskRunLostFlys ?? 0} FLYS)`
                  : `RESCUE FULL HAUL (+${payout?.riskRunLostFlys ?? 0} FLYS)`}
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/40 bg-black/35 px-3 py-1.5 text-xs font-extrabold">
                <PlayCircle className="h-4 w-4" />
                <span>{isRu ? '1 ВИДЕО' : '1 AD'}</span>
              </span>
            </button>
          )}

          {/* B. UPGRADE YOUR SHIP CARD (Direct Tuning + Instant 1-Ad Power Boost!) */}
          {(tuningHintTag || onOpenStore) && (
            <div className="flex flex-col gap-3 rounded-2xl border border-sky-400/35 bg-gradient-to-r from-[#111c32] via-[#121829] to-[#111827] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="font-racing text-xs font-extrabold uppercase tracking-[0.06em] text-sky-300">
                  {isRu ? 'УСИЛЬ КОРАБЛЬ ДЛЯ ПРОРЫВА' : 'UPGRADE TO BREAK THROUGH'}
                </div>
                <p className="mt-0.5 text-xs text-zinc-200">
                  {tuningHintTag
                    ? isRu
                      ? `Прокачай ${tuningHintTag} в Тюнинге или возьми бонус за 1 видео!`
                      : `Upgrade ${tuningHintTag} in Tuning or claim an instant 1-ad boost!`
                    : isRu
                    ? 'Поставь боевой модуль или докупи Flys для усиления.'
                    : 'Equip a combat module or grab bonus Flys to power up.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {needsMissiles && onFreeMissileReloadAd ? (
                  <button
                    type="button"
                    data-defeat-free-missiles-ad="true"
                    disabled={adMissilePending || adActionBusy}
                    onClick={onFreeMissileReloadAd}
                    className="font-racing inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-200/85 bg-gradient-to-b from-amber-400 via-orange-500 to-rose-600 px-3.5 py-2 text-xs font-extrabold uppercase text-white shadow-[0_4px_16px_rgba(249,115,22,0.4),inset_0_1px_0_rgba(255,255,255,0.52)] transition hover:brightness-110 disabled:opacity-55"
                  >
                    <Rocket className="h-3.5 w-3.5" />
                    <span>
                      {adMissilePending
                        ? '...'
                        : isRu
                        ? 'РАКЕТЫ · 1 ВИДЕО'
                        : 'MISSILES · 1 AD'}
                    </span>
                  </button>
                ) : (
                  onOpenStore && (
                    <button
                      type="button"
                      data-defeat-bonus-flys-ad="true"
                      disabled={adActionBusy}
                      onClick={onOpenStore}
                      className="font-racing inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-200/85 bg-gradient-to-b from-amber-400 via-amber-500 to-orange-600 px-3.5 py-2 text-xs font-extrabold uppercase text-[#1c1002] shadow-[0_4px_16px_rgba(245,158,11,0.38),inset_0_1px_0_rgba(255,255,255,0.65)] transition hover:brightness-110 disabled:opacity-55"
                    >
                      <FlysCoin size="xs" />
                      <span>{isRu ? '+FLYS · 1 ВИДЕО' : '+FLYS · 1 AD'}</span>
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          {/* C. VISUAL TEST DRIVE SHOWCASE CARD (Shows Next Locked Ship + Honest Non-Skipping Notice!) */}
          {canOfferTestDrive && nextShip && nextShipProg && (
            <div className="flex flex-col gap-3 rounded-2xl border border-amber-300/50 bg-gradient-to-r from-[#23190c] via-[#1c1510] to-[#14141e] p-3.5 shadow-[0_6px_22px_rgba(245,158,11,0.16),inset_0_1px_0_rgba(253,224,71,0.22)] sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3 min-w-0">
                {nextShipArt?.src && (
                  <img
                    src={nextShipArt.src}
                    alt={nextShipName}
                    className="h-16 w-28 shrink-0 rounded-xl border border-amber-300/55 object-cover shadow-[0_4px_16px_rgba(0,0,0,0.6)]"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-racing truncate text-sm font-extrabold uppercase text-[#fde047]">
                      {nextShipName}
                    </span>
                    <span className="font-mono-num rounded-md border border-amber-300/40 bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                      {nextShip.baseMissileCapacity} {ui.pcsUnit} · ×{nextShip.salvoSize}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] font-medium text-amber-100/85">
                    {isRu
                      ? 'Попробуй мощный корабль в пробном вылете!'
                      : 'Try this high-tier starfighter on a trial flight!'}
                  </p>
                  <p className="mt-0.5 text-[10px] font-semibold text-zinc-400">
                    {isRu
                      ? 'Пробный вылет · миссию и звёзды не засчитывает'
                      : 'Trial only · does not skip mission or earn stars'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                data-test-drive-btn="true"
                disabled={adRewardPending || adActionBusy}
                onClick={() => onTestDrivePlane?.(nextShip.id)}
                className="font-racing inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#fef08a]/90 bg-gradient-to-b from-[#fde047] via-[#f59e0b] to-[#c2410c] px-4 py-2.5 text-xs font-extrabold uppercase tracking-[0.05em] text-[#1c1002] shadow-[0_6px_20px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.75)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-55"
              >
                <Sparkles className="h-4 w-4" />
                <span>{isRu ? 'ТЕСТ-ДРАЙВ · 1 ВИДЕО' : 'TEST DRIVE · 1 AD'}</span>
              </button>
            </div>
          )}

          {/* D. BOTTOM ACTION ROW — 3 VOLUMETRIC 3D BUTTONS (ZERO FLAT DEAD GRAY!) */}
          <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-3">
            <button
              type="button"
              data-start="true"
              disabled={adActionBusy}
              onClick={onRetry}
              className="cta-fly-orange font-racing flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#ffab73]/80 px-4 py-3 text-xs font-extrabold uppercase tracking-[0.08em] text-white shadow-[0_6px_20px_rgba(249,115,22,0.42),inset_0_1px_0_rgba(255,230,200,0.55)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-55"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{isRu ? 'ЗАНОВО' : 'RETRY'}</span>
            </button>

            {onOpenHangarStep && (
              <button
                type="button"
                data-crash-cta="primary"
                disabled={adActionBusy}
                onClick={() => onOpenHangarStep('tuning')}
                className="font-racing flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-sky-300/80 bg-gradient-to-b from-sky-400 via-sky-500 to-sky-700 px-4 py-3 text-xs font-extrabold uppercase tracking-[0.07em] text-white shadow-[0_6px_18px_rgba(56,189,248,0.42),inset_0_1px_0_rgba(255,255,255,0.52)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-55"
              >
                <Wrench className="h-4 w-4" />
                <span>{isRu ? 'В ТЮНИНГ' : 'TUNING'}</span>
              </button>
            )}

            <button
              type="button"
              disabled={adActionBusy}
              onClick={onReturnHangar}
              className="font-racing flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-indigo-300/45 bg-gradient-to-b from-[#334168] via-[#212b48] to-[#13192d] px-4 py-3 text-xs font-extrabold uppercase tracking-[0.07em] text-white shadow-[0_6px_16px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.28)] transition hover:border-indigo-200/70 hover:brightness-115 active:scale-[0.98] disabled:opacity-55"
            >
              <Home className="h-4 w-4 text-sky-300" />
              <span>{ui.hangarBtn}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
