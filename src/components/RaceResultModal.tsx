import React from 'react';
import {
  Flag,
  Flame,
  Home,
  Play,
  PlayCircle,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { PLANE_CARD_ART } from '../game/airAssets';
import { getMapById, getPlaneById, MapDef, PlaneId } from '../game/airCatalog';
import {
  CrashRecommendation,
  getTotalMissionStars,
  MAX_ARMOR_LEVEL,
  PilotSave,
  RaceFinishInput,
  RacePayout,
} from '../game/airEconomy';
import { getCoinFarmConfigByMapId } from '../game/missionModes';
import { resolveResultModalKind } from '../game/podiumCeremony';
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
} from '../game/cardSystem';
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
  onDoubleRewardAd,
  onEmergencyReviveAd,
  onRescueRiskHaulAd,
  onTestDrivePlane,
  onOpenStore,
  onResume,
  onRetry,
  onReturnHangar,
}) => {
  const ui = getUiStrings(lang);
  const numLocale = getNumberLocale(lang);
  const isRu = lang === 'ru';
  void planeName;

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
  // PAUSE MODAL — Clean, Focused Volumetric Card (Title + 3 Actions Only)
  // =========================================================================
  if (kind === 'paused') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060912]/84 p-4 backdrop-blur-md">
        <div className="w-full max-w-xs overflow-hidden rounded-2xl border border-white/18 border-b-[4px] border-b-[#070a14] bg-gradient-to-b from-[#161d32]/98 via-[#0f1424]/98 to-[#0a0e1a]/98 shadow-[0_32px_90px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.22)]">
          <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-white/40 to-transparent" />

          <div className="p-6 text-center">
            <h2 className="font-racing text-3xl font-extrabold uppercase tracking-[0.06em] text-white">
              {ui.pauseTitle}
            </h2>

            <div className="mt-5 flex flex-col gap-3">
              <button
                type="button"
                data-pause-resume="true"
                onClick={onResume}
                className="cta-fly-orange font-racing flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#ffab73]/80 py-3 text-xs font-extrabold uppercase tracking-[0.1em] text-white transition"
              >
                <Play className="h-4 w-4" />
                <span>{ui.resumeBtn}</span>
              </button>

              <button
                type="button"
                data-pause-restart="true"
                onClick={onRetry}
                className="font-racing flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-sky-200/85 border-b-[3px] border-b-[#0369a1] bg-gradient-to-b from-[#38bdf8] via-[#0ea5e9] to-[#0284c7] py-3 text-xs font-extrabold uppercase tracking-[0.09em] text-white shadow-[0_6px_20px_rgba(56,189,248,0.4),inset_0_1px_0_rgba(224,242,254,0.68)] transition hover:border-white/80 hover:brightness-110 active:translate-y-[1px]"
              >
                <RotateCcw className="h-3.5 w-3.5 text-sky-50" />
                <span>{ui.restartBtn}</span>
              </button>

              <button
                type="button"
                data-pause-hangar="true"
                onClick={onReturnHangar}
                className="font-racing flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-indigo-200/35 border-b-[3px] border-b-[#090c18] bg-gradient-to-b from-[#2b3154] via-[#1f2440] to-[#14182b] py-3 text-xs font-extrabold uppercase tracking-[0.09em] text-slate-50 shadow-[0_6px_16px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(224,231,255,0.28)] transition hover:border-amber-300/60 hover:brightness-115 active:translate-y-[1px]"
              >
                <Home className="h-3.5 w-3.5 text-amber-300" />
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
    resolveResultModalKind({
      survived,
      reachedFinish,
      gameMode: isTestDriveRun ? 'test_drive' : gameMode,
      riskRunCashedOut: Boolean(payout?.riskRunCashedOut),
    }) === 'finish';

  const totalFlys = payout?.totalFlys ?? 0;
  const displayFlys = rewardDoubled ? totalFlys * 2 : totalFlys;
  const newModuleDrops = [
    ...(payout?.cardDrops ?? []),
    ...(extraBonusCard ? [extraBonusCard] : []),
  ].filter((d) => d.isNew);

  const nextShipArt = nextShip ? PLANE_CARD_ART[nextShip.id] : null;
  const nextShipName = nextShip ? getLocalizedPlane(nextShip, lang).name : '';

  const formatPlaceLabel = (rank: number): string => {
    if (isRu) return `${rank} МЕСТО`;
    if (rank === 1) return '1ST PLACE';
    if (rank === 2) return '2ND PLACE';
    if (rank === 3) return '3RD PLACE';
    return `${rank}TH PLACE`;
  };

  // =========================================================================
  // VICTORY / PODIUM MODAL — Honest Place, Clear Flys Value, Visual Next Ship
  // =========================================================================
  if (isVictory) {
    const placement = Math.max(1, finishInput?.placement ?? 1);
    const isFirstPlace = placement === 1;
    const isZeroStarFinish =
      !isTestDriveRun &&
      gameMode !== 'free_flight' &&
      gameMode !== 'risk_run' &&
      stars === 0 &&
      !Boolean(payout?.missionCompleted);
    const isPodiumNonFirst = !isFirstPlace && gameMode !== 'free_flight' && !isTestDriveRun;
    const starPct =
      nextShipProg && nextShipProg.requiredStars > 0
        ? Math.min(100, Math.round((totalStars / nextShipProg.requiredStars) * 100))
        : 100;

    const topBarGradient = isZeroStarFinish
      ? 'from-slate-400 via-sky-300 to-slate-400'
      : isFirstPlace
      ? 'from-amber-400 via-[#fde047] to-emerald-400'
      : placement === 2
      ? 'from-sky-400 via-slate-200 to-sky-400'
      : 'from-amber-500 via-orange-400 to-amber-500';

    const heroHeadline = isTestDriveRun
      ? isRu
        ? 'ТЕСТ-ДРАЙВ ЗАВЕРШЁН'
        : 'TEST DRIVE COMPLETE'
      : gameMode === 'free_flight'
      ? isRu
        ? 'ФАРМ ЗАВЕРШЁН'
        : 'COIN FARM COMPLETE'
      : isFirstPlace && !isZeroStarFinish
      ? isRu
        ? 'ПОБЕДА!'
        : 'VICTORY!'
      : formatPlaceLabel(placement);

    const farmCfg = getCoinFarmConfigByMapId(map.id);
    const heroSubtitle = isTestDriveRun
      ? isRu
        ? 'Пробный вылет — звёзды и прохождение миссии не засчитываются'
        : 'Trial flight — mission clear & stars are not awarded'
      : gameMode === 'free_flight'
      ? isRu
        ? `${getLocalizedMap(map, lang).name} · ${farmCfg.durationMin} мин`
        : `${getLocalizedMap(map, lang).name} · ${farmCfg.durationMin} min`
      : isZeroStarFinish
      ? isRu
        ? 'Финиш достигнут — войди в топ-3 или выполни задачу, чтобы получить звёзды.'
        : 'Finish reached — place top 3 or complete the objective to earn stars.'
      : isFirstPlace
      ? isRu
        ? 'Лучший результат на трассе!'
        : 'Top finish on the circuit!'
      : isPodiumNonFirst
      ? placement === 2
        ? isRu
          ? 'До 1-го места совсем немного — усиль корабль или возьми реванш!'
          : 'So close to 1st — upgrade your ship or take a rematch!'
        : isRu
        ? 'Финиш на подиуме! Прокачай корабль, чтобы взять 1-е место.'
        : 'Podium finish! Upgrade your ship to claim 1st place.'
      : null;

    return (
      <div
        data-result-outcome="victory"
        className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[#040814]/45 p-4 backdrop-blur-[3px]"
      >
        <div className="w-full max-w-[560px] overflow-hidden rounded-2xl border border-white/18 bg-[#0b101d]/96 shadow-[0_28px_90px_rgba(0,0,0,0.88)]">
          <div className={`h-[3px] w-full bg-gradient-to-r ${topBarGradient}`} />

          {/* Center Hero: Clean Placement Headline + Frameless Top-Right +Flys Reward */}
          <div className="relative border-b border-white/10 bg-gradient-to-b from-[#121a30]/90 to-[#0b101d]/95 px-6 py-5 text-center">
            {displayFlys > 0 && (
              <div
                data-result-top-flys="true"
                className="font-mono-num absolute top-4 right-5 flex items-center gap-1.5 text-lg font-black text-[#fde047] sm:text-xl"
                style={{ textShadow: '0 2px 10px rgba(0,0,0,0.85)' }}
              >
                <span>+{displayFlys.toLocaleString(numLocale)}</span>
                <FlysCoin size="sm" />
              </div>
            )}
            <h2 className="font-racing text-3xl font-extrabold uppercase tracking-tight text-white sm:text-4xl">
              {heroHeadline}
            </h2>

            {gameMode !== 'free_flight' && !isTestDriveRun && (
              <div className="mt-2.5 flex items-center justify-center gap-2.5">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`h-8 w-8 transition ${
                      s <= stars
                        ? 'fill-[#fde047] text-[#fde047] drop-shadow-[0_0_14px_rgba(253,224,71,0.72)]'
                        : 'text-white/16'
                    }`}
                  />
                ))}
              </div>
            )}

            {heroSubtitle && (
              <p
                className={`mt-2 text-xs font-semibold ${
                  isTestDriveRun ? 'text-amber-300' : 'text-slate-200'
                }`}
              >
                {heroSubtitle}
              </p>
            )}

            {/* Newly unlocked Ships / Maps callouts */}
            {(unlockedMapName || unlockedPlaneNames.length > 0) && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
                {unlockedPlaneNames.map((pn) => (
                  <span
                    key={pn}
                    className="rounded-xl border border-[#fde047]/70 bg-[#fde047]/18 px-3 py-1 text-[#fde047]"
                  >
                    {ui.unlockedPlaneBanner(pn)}
                  </span>
                ))}
                {unlockedMapName && (
                  <span className="rounded-xl border border-sky-400/55 bg-sky-500/18 px-3 py-1 text-sky-100">
                    {ui.unlockedTrackBanner(unlockedMapName)}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3.5 p-5 sm:px-6">
            {/* Test Drive follow-up hook */}
            {wasTestDrivePlaneId && !save?.ownedPlanes.includes(wasTestDrivePlaneId) && (
              <div className="rounded-xl border border-cyan-400/45 bg-[#0c2233]/90 px-4 py-2.5 text-center text-xs font-semibold text-cyan-100">
                {(() => {
                  const tdPlane = getPlaneById(wasTestDrivePlaneId);
                  const tdProg = getShipStarProgress(totalStars, wasTestDrivePlaneId);
                  return isRu
                    ? `Понравился «${getLocalizedPlane(tdPlane, lang).name}»? Собери ещё ${tdProg.remainingStars} ★ в миссиях — и он твой навсегда!`
                    : `Loved ${getLocalizedPlane(tdPlane, lang).name}? Earn ${tdProg.remainingStars} more ★ in missions to own it forever!`;
                })()}
              </div>
            )}

            {/* Unlocked Combat Module Card if earned */}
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

            {gameMode === 'free_flight' && (
              <p className="text-center text-xs font-semibold text-amber-200/85">
                {isRu
                  ? 'Следующий фарм монет доступен через 24 ч (1 раз в сутки на любой карте).'
                  : 'Next Coin Farm is available in 24h (once per day on any map).'}
              </p>
            )}

            {/* Visual Star Road Goal Card — Shows ACTUAL Next Ship Artwork! (Missions only) */}
            {gameMode !== 'free_flight' && nextShip && nextShipProg && (
              <div className="flex items-center gap-3.5 rounded-xl border border-white/14 bg-[#11182b]/95 p-3">
                {nextShipArt?.src && (
                  <img
                    src={nextShipArt.src}
                    alt={nextShipName}
                    className="h-16 w-28 shrink-0 rounded-lg border border-amber-300/45 bg-[#080c16] object-cover shadow-[0_4px_14px_rgba(0,0,0,0.6)]"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.09em] text-amber-300">
                      {isRu ? 'СЛЕДУЮЩИЙ КОРАБЛЬ' : 'NEXT STARFIGHTER'}
                    </span>
                    <span className="font-mono-num text-xs font-extrabold text-[#fde047]">
                      {totalStars}/{nextShipProg.requiredStars} ★
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-baseline justify-between gap-2">
                    <span className="font-racing truncate text-base font-extrabold uppercase text-white">
                      {nextShipName}
                    </span>
                    <span className="shrink-0 text-xs font-bold text-slate-200">
                      {isRu
                        ? `ещё ${nextShipProg.remainingStars} ★`
                        : `${nextShipProg.remainingStars} ★ left`}
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/12">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 via-[#fde047] to-emerald-400 transition-all"
                      style={{ width: `${Math.max(5, starPct)}%` }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Voluntary ×2 Flys Rewarded Ad CTA — Missions only (inappropriate for Coin Farm!) */}
            {gameMode !== 'free_flight' && totalFlys > 0 && onDoubleRewardAd && (
              <button
                type="button"
                data-double-reward-ad="true"
                disabled={rewardDoubled || adRewardPending}
                onClick={onDoubleRewardAd}
                className="font-racing flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-sky-300/75 bg-gradient-to-b from-sky-400 via-sky-500 to-sky-700 px-4 py-3 text-xs font-extrabold uppercase tracking-[0.07em] text-white shadow-[0_6px_18px_rgba(56,189,248,0.38),0_2px_6px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.48),inset_0_-2px_0_rgba(7,89,133,0.65)] transition hover:brightness-110 active:translate-y-[1px] active:scale-[0.99] disabled:cursor-not-allowed disabled:border-emerald-400/45 disabled:bg-none disabled:bg-emerald-500/18 disabled:text-emerald-300 disabled:shadow-none"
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
                    ? `ЗАБРАТЬ ×2 FLYS (+${totalFlys.toLocaleString(numLocale)}) · 1 ВИДЕО`
                    : `CLAIM ×2 FLYS (+${totalFlys.toLocaleString(numLocale)}) · 1 AD`}
                </span>
              </button>
            )}

            {/* Action Row: Single Hangar CTA after Coin Farm (1x/24h!), 2-Button Rematch + Hangar in Missions */}
            {gameMode === 'free_flight' ? (
              <div className="pt-0.5">
                <button
                  type="button"
                  disabled={adActionBusy}
                  onClick={onReturnHangar}
                  className="cta-fly-orange font-racing flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#ffab73]/75 px-4 py-3 text-xs font-extrabold uppercase tracking-[0.07em] text-white transition disabled:opacity-55"
                >
                  <Home className="h-4 w-4 shrink-0" />
                  <span>{ui.hangarBtn}</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                <button
                  type="button"
                  data-start="true"
                  disabled={adActionBusy}
                  onClick={onRetry}
                  className="cta-fly-orange font-racing flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#ffab73]/75 px-4 py-3 text-xs font-extrabold uppercase tracking-[0.07em] text-white transition disabled:opacity-55"
                >
                  <Flame className="h-4 w-4 shrink-0" />
                  <span className="whitespace-nowrap">
                    {isPodiumNonFirst
                      ? isRu
                        ? 'РЕВАНШ'
                        : 'REMATCH'
                      : ui.rematchBtn}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={adActionBusy}
                  onClick={onReturnHangar}
                  className="font-racing flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/18 bg-[#182034] px-4 py-3 text-xs font-bold uppercase tracking-[0.07em] text-white transition hover:border-white/35 hover:bg-[#222c46] disabled:opacity-55"
                >
                  <Home className="h-4 w-4 shrink-0 text-sky-400" />
                  <span>{ui.hangarBtn}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // DEFEAT MODAL — Clean Contrast, White-Contour Resume CTA, Zero Green/Tuning Clutter
  // =========================================================================
  const currentPlaneId = finishInput?.planeId ?? save?.selectedPlaneId ?? 'strizh_1';
  const currentArmorLevel = save?.armorLevels?.[currentPlaneId] ?? 0;
  const showEmergencyRevive = Boolean(
    payout?.canEmergencyRevive && onEmergencyReviveAd && currentArmorLevel < MAX_ARMOR_LEVEL
  );
  const showRescueRisk = Boolean(payout?.canRescueRiskHaul && !riskRescued && onRescueRiskHaulAd);
  const progressPct = Math.max(0, Math.min(99, Math.round(finishInput?.progressPct ?? 0)));

  const currentPlane = getPlaneById(currentPlaneId);
  const currentPlaneTitle = getLocalizedPlane(currentPlane, lang).name;
  const currentPlaneArt = PLANE_CARD_ART[currentPlaneId];

  const canOfferTestDrive =
    Boolean(nextShip && onTestDrivePlane && map.index >= 2 && !wasTestDrivePlaneId);

  return (
    <div
      data-result-outcome="defeat"
      className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[#050812]/88 p-3 backdrop-blur-md sm:p-5"
    >
      <div className="w-full max-w-[660px] overflow-hidden rounded-2xl border border-rose-500/30 bg-[#0d111d]/98 shadow-[0_36px_110px_rgba(0,0,0,0.94)]">
        <div className="h-[3px] w-full bg-gradient-to-r from-rose-600 via-orange-400 to-rose-600" />

        {/* 1. HERO DAMAGED SHIP HEADER */}
        <div className="flex flex-col gap-4 border-b border-white/10 bg-gradient-to-b from-[#1a111a]/90 via-[#121420]/95 to-[#0d111d] p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="relative h-24 w-full shrink-0 overflow-hidden rounded-xl border border-white/20 bg-[#090c14] shadow-[0_8px_24px_rgba(0,0,0,0.55)] sm:h-24 sm:w-40">
            {currentPlaneArt?.src && (
              <img
                src={currentPlaneArt.src}
                alt={currentPlaneTitle}
                className="h-full w-full object-cover brightness-[0.94] contrast-[1.06]"
              />
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/15" />
            <span className="font-racing absolute bottom-1.5 left-2.5 right-2.5 truncate text-xs font-extrabold uppercase tracking-[0.06em] text-white drop-shadow">
              {currentPlaneTitle}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-racing text-2xl font-extrabold uppercase tracking-tight text-white sm:text-3xl">
                {!survived
                  ? isRu
                    ? 'КОРАБЛЬ ПОДБИТ'
                    : 'SHIP DESTROYED'
                  : isRu
                  ? 'МИССИЯ НЕ ВЫПОЛНЕНА'
                  : 'MISSION FAILED'}
              </h2>
            </div>

            {/* Distance-to-Finish Track Bar (Matching Warm Golden START & FINISH 100%!) */}
            <div className="mt-3">
              <div className="relative h-3 w-full overflow-hidden rounded-full border border-white/15 bg-[#080c17]">
                <div
                  className="pointer-events-none absolute inset-0 opacity-35"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(135deg, rgba(148,163,184,0.22) 0px, rgba(148,163,184,0.22) 6px, transparent 6px, transparent 12px)',
                  }}
                />
                <div
                  className="relative h-full rounded-l-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 shadow-[0_0_14px_rgba(249,115,22,0.55)]"
                  style={{ width: `${Math.max(4, progressPct)}%` }}
                >
                  <span className="absolute top-1/2 right-0 h-3 w-1.5 -translate-y-1/2 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.95)]" />
                </div>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.08em]">
                <span className="text-amber-300">{isRu ? 'СТАРТ' : 'START'}</span>
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <Flag className="h-3 w-3" />
                  <span>{isRu ? 'ФИНИШ 100%' : 'FINISH 100%'}</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 2. CLEAN VOLUMETRIC ACTION STACK (White-Contour Resume + Clear Flys Bonus + 2-Button Row) */}
        <div className="flex flex-col gap-3 p-5 sm:p-6">
          {/* A. CONTINUE FLIGHT FROM THIS SPOT — 300 Flys instant resume (Blue 3D Gradient style matching Ad Store) */}
          {showEmergencyRevive && (() => {
            const reviveCost = 300;
            const canAffordRevive = flysBalance >= reviveCost;
            return (
              <div
                className={`rounded-2xl p-[1.5px] transition duration-200 ${
                  canAffordRevive
                    ? 'bg-gradient-to-br from-[#008ab3]/90 via-[#0072d6]/85 to-[#0062ff]/95 shadow-[0_10px_28px_rgba(0,0,0,0.48),0_0_20px_rgba(0,114,255,0.22)] hover:-translate-y-0.5 hover:from-[#1fb2db] hover:via-[#1a88ff] hover:to-[#297bff]'
                    : 'bg-white/15 opacity-72'
                }`}
              >
                <button
                  type="button"
                  data-emergency-revive-flys="true"
                  disabled={adActionBusy || !canAffordRevive}
                  onClick={onEmergencyReviveAd}
                  className={`group flex w-full items-center justify-between gap-3.5 rounded-[14.5px] bg-gradient-to-b from-[#1a1d28] to-[#11141c] px-4 py-3.5 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition ${
                    canAffordRevive ? 'cursor-pointer' : 'cursor-not-allowed'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-300/45 bg-gradient-to-b from-sky-400/22 via-sky-600/20 to-[#091224] text-sky-300 shadow-[0_4px_14px_rgba(56,189,248,0.22),inset_0_1px_0_rgba(255,255,255,0.3)]">
                      <ShieldCheck className="h-5 w-5 text-sky-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-racing text-sm font-extrabold uppercase tracking-[0.04em] text-white sm:text-base">
                        {isRu ? 'ПРИОБРЕСТИ БРОНЮ' : 'BUY ARMOR'}
                      </div>
                      <div className="mt-0.5 text-xs font-semibold text-sky-200/90">
                        {canAffordRevive
                          ? isRu
                            ? 'Повышает защиту и шансы пройти уровень'
                            : 'Boosts protection and your odds of clearing the level'
                          : isRu
                          ? `Не хватает Flys (${flysBalance}/${reviveCost}) — забери бонус ниже`
                          : `Need ${reviveCost} Flys (have ${flysBalance}) — claim bonus below`}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`font-mono-num inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-extrabold uppercase transition ${
                      canAffordRevive
                        ? 'border-sky-300/80 bg-gradient-to-b from-sky-400 via-sky-500 to-sky-700 text-white shadow-[0_6px_18px_rgba(56,189,248,0.38),0_2px_6px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.48),inset_0_-2px_0_rgba(7,89,133,0.65)] group-hover:brightness-110'
                        : 'border-white/20 bg-slate-800/80 text-slate-300'
                    }`}
                  >
                    <span>{reviveCost}</span>
                    <FlysCoin size="xs" />
                  </span>
                </button>
              </div>
            );
          })()}

          {showRescueRisk && (
            <button
              type="button"
              data-rescue-risk-ad="true"
              disabled={adRewardPending}
              onClick={onRescueRiskHaulAd}
              className="font-racing flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-sky-300/75 bg-gradient-to-b from-sky-400 via-sky-500 to-sky-700 px-4 py-3.5 text-white shadow-[0_6px_18px_rgba(56,189,248,0.38),inset_0_1px_0_rgba(255,255,255,0.48)] transition hover:brightness-110 disabled:opacity-55"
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

          {/* B. VISUAL TEST DRIVE SHOWCASE CARD (Cohesive aerospace sapphire/blue styling — no harsh yellow!) */}
          {canOfferTestDrive && nextShip && nextShipProg && (
            <div className="flex flex-col gap-3 rounded-2xl border border-sky-400/40 bg-gradient-to-r from-[#0d1b32] via-[#0f1729] to-[#0c1220] p-3.5 shadow-[0_6px_22px_rgba(37,99,235,0.18),inset_0_1px_0_rgba(125,211,252,0.18)] sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                {nextShipArt?.src && (
                  <img
                    src={nextShipArt.src}
                    alt={nextShipName}
                    className="h-16 w-28 shrink-0 rounded-xl border border-sky-400/45 object-cover shadow-[0_4px_16px_rgba(0,0,0,0.6)]"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-racing truncate text-sm font-extrabold uppercase text-sky-200">
                      {nextShipName}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-200/90">
                    {isRu
                      ? 'Попробуй мощный корабль в пробном вылете!'
                      : 'Try this high-tier starfighter on a trial flight!'}
                  </p>
                  <p className="mt-0.5 text-[10px] font-semibold text-slate-400">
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
                className="font-racing inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-sky-300/75 bg-gradient-to-b from-sky-400 via-blue-500 to-blue-700 px-4 py-2.5 text-xs font-extrabold uppercase tracking-[0.05em] text-white shadow-[0_6px_20px_rgba(37,99,235,0.42),inset_0_1px_0_rgba(255,255,255,0.52)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-55"
              >
                <Sparkles className="h-4 w-4" />
                <span>{isRu ? 'ТЕСТ-ДРАЙВ · 1 ВИДЕО' : 'TEST DRIVE · 1 AD'}</span>
              </button>
            </div>
          )}

          {/* D. BOTTOM ACTION ROW — Clean 2-Button Volumetric Row (RETRY + HANGAR, NO Tuning button!) */}
          <div className="grid grid-cols-2 gap-3 pt-1">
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

            <button
              type="button"
              disabled={adActionBusy}
              onClick={onReturnHangar}
              className="font-racing flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-indigo-300/45 border-b-[3px] border-b-[#0a0e1a] bg-gradient-to-b from-[#334168] via-[#212b48] to-[#13192d] px-4 py-3 text-xs font-extrabold uppercase tracking-[0.07em] text-white shadow-[0_6px_16px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.28)] transition hover:border-indigo-200/70 hover:brightness-115 active:translate-y-[1px] disabled:opacity-55"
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
