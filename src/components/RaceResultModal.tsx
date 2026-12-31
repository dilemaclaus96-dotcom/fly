import React, { useState } from 'react';
import {
  Flame,
  Home,
  Layers,
  Plane,
  Play,
  PlayCircle,
  Rocket,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getMapById, getPlaneById, MapDef } from '../game/airCatalog';
import { CrashRecommendation, PilotSave, RaceFinishInput, RacePayout } from '../game/airEconomy';
import {
  AppLang,
  getLocalizedMap,
  getLocalizedPlane,
  getNumberLocale,
  getUiStrings,
} from '../game/airI18n';
import {
  CARD_RARITY_META,
  CardDropItem,
  getCollectibleCardById,
  getLocalizedCardText,
  getNextBlueprintTargetShip,
  getShipBlueprintProgress,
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
  onOpenStore?: () => void;
  onOpenCardAlbum?: () => void;
  onOpenHangarStep?: (step: 'planes' | 'tuning') => void;
  onResume: () => void;
  onRetry: () => void;
  onReturnHangar: () => void;
}

const HoloDropCard: React.FC<{
  drop: CardDropItem;
  lang: AppLang;
  index: number;
}> = ({ drop, lang, index }) => {
  const [revealed, setRevealed] = useState(index === 0);
  const card = getCollectibleCardById(drop.cardId);
  if (!card) return null;
  const meta = CARD_RARITY_META[card.rarity];
  const txt = getLocalizedCardText(card, lang);
  const en = lang === 'en';

  if (!revealed) {
    return (
      <button
        type="button"
        onClick={() => setRevealed(true)}
        className="group relative flex h-[190px] w-[166px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border bg-gradient-to-b from-[#0f1d3d] to-[#081022] p-3 text-center transition duration-200 hover:-translate-y-1 hover:scale-[1.03]"
        style={{
          borderColor: meta.borderHex,
          boxShadow: `0 0 22px ${meta.glowHex}`,
        }}
      >
        <Sparkles className="h-7 w-7 animate-pulse" style={{ color: meta.textHex }} />
        <span className="font-racing text-xs font-extrabold uppercase tracking-[0.08em] text-white">
          {en ? 'TAP TO REVEAL' : 'ОТКРЫТЬ ДЕТАЛЬ'}
        </span>
        <span
          className="font-mono-num rounded-md px-2 py-0.5 text-[9px] font-black uppercase"
          style={{ backgroundColor: meta.badgeBgCss, color: meta.textHex }}
        >
          {txt.rarityLabel}
        </span>
      </button>
    );
  }

  return (
    <div
      data-revealed-card={card.id}
      className="relative flex h-[190px] w-[166px] flex-col overflow-hidden rounded-2xl border bg-[#0b1224] transition duration-300"
      style={{
        borderColor: meta.borderHex,
        boxShadow: `0 0 24px ${meta.glowHex}`,
      }}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#060c1a]">
        {card.imageSrc ? (
          <img src={card.imageSrc} alt={txt.title} className="h-full w-full object-cover" />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center"
            style={{
              background: `radial-gradient(circle at 50% 45%, ${card.accentHex}44, #070b15 76%)`,
            }}
          >
            <Layers className="h-8 w-8" style={{ color: card.accentHex }} />
          </div>
        )}
        <span
          className="font-mono-num absolute top-1.5 left-1.5 rounded-md px-1.5 py-0.5 text-[8px] font-black uppercase"
          style={{ backgroundColor: 'rgba(6,10,20,0.86)', color: meta.textHex }}
        >
          {txt.rarityLabel}
        </span>
        <span
          className={`font-mono-num absolute top-1.5 right-1.5 rounded-md px-1.5 py-0.5 text-[8px] font-black uppercase ${
            drop.isNew ? 'bg-emerald-500/90 text-[#051a12]' : 'bg-indigo-500/90 text-white'
          }`}
        >
          {drop.isNew ? (en ? 'NEW' : 'НОВАЯ') : `+${drop.shardsGained}`}
        </span>
      </div>
      <div className="flex flex-1 flex-col justify-between p-2.5 text-left">
        <div>
          <div className="font-racing line-clamp-2 text-[11px] font-extrabold uppercase leading-tight text-white">
            {txt.title}
          </div>
          <div className="mt-0.5 truncate text-[9px] font-semibold text-sky-300/90">
            {txt.subtitle}
          </div>
        </div>
        <div className="text-[9px] font-bold uppercase text-slate-400">
          {card.kind === 'blueprint'
            ? en
              ? 'SHIP PART'
              : 'ДЕТАЛЬ КОРАБЛЯ'
            : en
            ? 'COMBAT MODULE'
            : 'БОЕВОЙ МОДУЛЬ'}
        </div>
      </div>
    </div>
  );
};

export const RaceResultModal: React.FC<RaceResultModalProps> = ({
  kind,
  lang,
  map,
  planeName,
  flysBalance,
  save,
  finishInput,
  payout,
  recommendation,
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
  onOpenStore,
  onOpenCardAlbum,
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

  const unlockedMapName = payout?.newlyUnlockedMapId
    ? getLocalizedMap(getMapById(payout.newlyUnlockedMapId), lang).name
    : null;
  const unlockedPlaneNames = (payout?.newlyUnlockedPlaneIds ?? []).map(
    (pid) => getLocalizedPlane(getPlaneById(pid), lang).name
  );

  const nextTargetShipId = save
    ? getNextBlueprintTargetShip(save.collectedCards ?? [], save.ownedPlanes ?? [])
    : null;
  const nextTargetShip = nextTargetShipId ? getPlaneById(nextTargetShipId) : null;
  const nextTargetProg =
    save && nextTargetShipId
      ? getShipBlueprintProgress(save.collectedCards, nextTargetShipId)
      : null;

  // =========================================================================
  // PAUSE MODAL — Sleek Rounded Obsidian-Glass
  // =========================================================================
  if (kind === 'paused') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060912]/84 p-4 backdrop-blur-md">
        <div className="relative z-10 w-full max-w-sm overflow-hidden rounded-2xl border border-white/14 bg-[#0d1322]/96 shadow-[0_32px_90px_rgba(0,0,0,0.88)]">
          <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#3b82f6] to-transparent opacity-80" />

          <div className="flex items-center justify-between border-b border-white/10 bg-[#090e1a]/90 px-5 py-3 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-400">
            <span>{locMap.name}</span>
            <span className="text-sky-300">{ui.pauseHeader}</span>
          </div>

          <div className="p-6 text-center">
            <h2 className="font-racing text-3xl font-extrabold uppercase tracking-tight text-white">
              {ui.pauseTitle}
            </h2>
            <p className="mt-1 text-xs font-medium text-sky-300">{planeName}</p>

            {onToggleSound && (
              <div className="mt-4">
                <button
                  type="button"
                  data-pause-sound="true"
                  onClick={() => onToggleSound(!soundEnabled)}
                  className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold uppercase tracking-[0.06em] transition ${
                    soundEnabled
                      ? 'border-emerald-400/40 bg-emerald-500/14 text-emerald-200 hover:bg-emerald-500/22'
                      : 'border-rose-400/40 bg-rose-500/14 text-rose-200 hover:bg-rose-500/22'
                  }`}
                >
                  {soundEnabled ? (
                    <Volume2 className="h-4 w-4" />
                  ) : (
                    <VolumeX className="h-4 w-4" />
                  )}
                  <span>
                    {ui.sound}: {soundEnabled ? ui.soundOn : ui.soundOff}
                  </span>
                </button>
              </div>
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
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#090e1a] py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-slate-300 transition hover:border-white/25 hover:text-white"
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
  const allDrops: CardDropItem[] = [
    ...(payout?.cardDrops ?? []),
    ...(extraBonusCard ? [extraBonusCard] : []),
  ];

  // =========================================================================
  // VICTORY / CASH-OUT / FREE FLIGHT COMPLETE — Modern Obsidian-Glass
  // =========================================================================
  if (isVictory) {
    return (
      <div
        data-result-outcome="victory"
        className="fixed inset-0 z-40 flex flex-col items-center justify-between overflow-y-auto bg-gradient-to-b from-[#040916]/76 via-[#081329]/66 to-[#040814]/90 px-4 py-5 backdrop-blur-[3px] sm:py-7"
      >
        {/* Header + 3-Star Rating */}
        <div className="flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#3b82f6]/45 bg-[#0c1a38]/90 px-4 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-sky-200">
            <Sparkles className="h-3.5 w-3.5 text-[#fde047]" />
            <span>
              {locMap.name} ·{' '}
              {gameMode === 'risk_run'
                ? isRu
                  ? `КУШ-ЗАБЕГ · ВОЛНА ${payout?.riskRunWave ?? 1}`
                  : `RISK RUN · WAVE ${payout?.riskRunWave ?? 1}`
                : gameMode === 'free_flight'
                ? isRu
                  ? 'СВОБОДНЫЙ ПОЛЁТ'
                  : 'FREE FLIGHT'
                : locContract.title}
            </span>
          </div>

          <h2 className="font-racing mt-2.5 bg-gradient-to-r from-[#fef08a] via-[#7dd3fc] to-[#ffffff] bg-clip-text text-3xl font-extrabold uppercase leading-none tracking-tight text-transparent sm:text-5xl">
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
            <div className="mt-3 flex items-center gap-2">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`h-8 w-8 transition ${
                    s <= stars
                      ? 'fill-[#fde047] text-[#fde047] drop-shadow-[0_0_12px_rgba(253,224,71,0.7)]'
                      : 'text-white/18'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Collected Ship Parts & Modules Reveal */}
        {allDrops.length > 0 && (
          <div className="my-3 flex flex-col items-center gap-2.5">
            <div className="font-racing text-xs font-extrabold uppercase tracking-[0.12em] text-sky-200">
              {isRu
                ? `ПОЛУЧЕНЫ ДЕТАЛИ И МОДУЛИ (${allDrops.length})`
                : `SHIP PARTS & MODULES EARNED (${allDrops.length})`}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {allDrops.map((drop, idx) => (
                <HoloDropCard key={`${drop.cardId}-${idx}`} drop={drop} lang={lang} index={idx} />
              ))}
            </div>
          </div>
        )}

        {/* Bottom Reward & Actions Dock — Rounded Obsidian-Glass */}
        <div className="w-full max-w-[700px]">
          <div className="overflow-hidden rounded-2xl border border-white/14 bg-[#0c1324]/95 shadow-[0_24px_70px_rgba(0,0,0,0.86)]">
            <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#3b82f6] to-transparent opacity-80" />
            <div className="p-4 sm:p-5">
              {(unlockedMapName || unlockedPlaneNames.length > 0) && (
                <div className="mb-3 flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold">
                  {unlockedMapName && (
                    <span className="rounded-xl border border-sky-400/50 bg-sky-500/18 px-3 py-1 text-sky-100">
                      {ui.unlockedTrackBanner(unlockedMapName)}
                    </span>
                  )}
                  {unlockedPlaneNames.map((pn) => (
                    <span
                      key={pn}
                      className="rounded-xl border border-[#f5c249]/60 bg-[#f5c249]/18 px-3 py-1 text-[#fde047]"
                    >
                      {ui.unlockedPlaneBanner(pn)}
                    </span>
                  ))}
                </div>
              )}

              {/* Clear Next Ship Assembly Progress Bar */}
              {nextTargetShip && nextTargetProg && (
                <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#3b82f6]/35 bg-[#0d1c3d]/75 px-3.5 py-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-sky-100">
                    <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                    <span>
                      {isRu
                        ? `Сборка «${getLocalizedPlane(nextTargetShip, lang).name}»`
                        : `Assembling ${getLocalizedPlane(nextTargetShip, lang).name}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <div className="h-2 w-28 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#2563eb] to-[#38bdf8]"
                        style={{
                          width: `${Math.round((nextTargetProg.owned / Math.max(1, nextTargetProg.required)) * 100)}%`,
                        }}
                      />
                    </div>
                    <span className="font-mono-num text-xs font-extrabold text-sky-200">
                      {nextTargetProg.owned}/{nextTargetProg.required}
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1.05fr_1.35fr] sm:items-center">
                <div className="rounded-xl border border-[#c9ad6a]/45 bg-[#1b1710]/90 px-4 py-3">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.1em] text-[#e6c97f]">
                    <span>{rewardDoubled ? ui.rewardDoubledLabel : ui.rewardLabel}</span>
                    <span className="text-sky-200/80">
                      {finishInput ? `${finishInput.finishTimeSec.toFixed(1)}s` : ''}
                    </span>
                  </div>
                  <div className="font-mono-num mt-1.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-2xl font-extrabold leading-none text-[#fde047] sm:text-3xl">
                      <span>+{displayFlys.toLocaleString(numLocale)}</span>
                      <FlysCoin size="sm" />
                    </div>
                    {(payout?.moduleBonusFlys ?? 0) > 0 && (
                      <span className="text-[10px] font-bold uppercase text-emerald-300">
                        +{payout?.moduleBonusFlys} {isRu ? 'модуль' : 'module'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Rewarded Ad Hook #1: ×2 Flys + 1 Bonus Part */}
                <div className="flex flex-col gap-2">
                  {totalFlys > 0 && onDoubleRewardAd && (
                    <button
                      type="button"
                      data-double-reward-ad="true"
                      disabled={rewardDoubled || adRewardPending}
                      onClick={onDoubleRewardAd}
                      className="font-racing flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#fde047]/85 bg-gradient-to-r from-[#d97706] via-[#f59e0b] to-[#fbbf24] px-4 py-2.5 text-xs font-extrabold uppercase tracking-[0.06em] text-[#1a1204] shadow-[0_6px_20px_rgba(245,158,11,0.34)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:border-emerald-400/40 disabled:bg-none disabled:bg-emerald-500/15 disabled:text-emerald-300 disabled:shadow-none"
                    >
                      <PlayCircle className="h-4 w-4" />
                      <span>
                        {rewardDoubled
                          ? isRu
                            ? 'УДВОЕНО + 1 ДЕТАЛЬ ПОЛУЧЕНА'
                            : 'DOUBLED + 1 PART CLAIMED'
                          : adRewardPending
                          ? ui.loadingAdBtn
                          : isRu
                          ? `×2 FLYS (+${totalFlys}) + 1 ДЕТАЛЬ · 1 ВИДЕО`
                          : `×2 FLYS (+${totalFlys}) + 1 PART · 1 AD`}
                      </span>
                    </button>
                  )}

                  <div className="grid grid-cols-[1.2fr_1fr_auto] gap-2">
                    <button
                      type="button"
                      data-start="true"
                      disabled={adActionBusy}
                      onClick={onRetry}
                      className="cta-fly-orange font-racing flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#ffab73]/70 px-4 py-2.5 text-xs font-extrabold uppercase tracking-[0.08em] text-white transition disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      <Flame className="h-4 w-4" />
                      <span>{ui.rematchBtn}</span>
                    </button>

                    <button
                      type="button"
                      disabled={adActionBusy}
                      onClick={onReturnHangar}
                      className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/14 bg-white/[0.06] px-3 py-2.5 text-xs font-bold uppercase tracking-[0.06em] text-white transition hover:border-white/30 hover:bg-white/[0.11] disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      <Home className="h-3.5 w-3.5 text-sky-400" />
                      <span>{ui.hangarBtn}</span>
                    </button>

                    {onOpenCardAlbum && (
                      <button
                        type="button"
                        onClick={onOpenCardAlbum}
                        title={isRu ? 'Детали и модули' : 'Parts & Modules'}
                        className="flex cursor-pointer items-center justify-center rounded-xl border border-[#3b82f6]/55 bg-[#122652] px-3.5 py-2.5 text-xs font-bold text-sky-200 transition hover:bg-[#193570]"
                      >
                        <Layers className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="font-mono-num flex items-center justify-between border-t border-white/10 bg-[#070d1a]/90 px-5 py-2.5 text-[11px] uppercase tracking-[0.1em] text-slate-400">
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

  // =========================================================================
  // DEFEAT / CRASH MODAL — Clean Modern Rounded Obsidian-Glass Card
  // =========================================================================
  const showEmergencyRevive = Boolean(payout?.canEmergencyRevive && onEmergencyReviveAd);
  const showRescueRisk = Boolean(payout?.canRescueRiskHaul && !riskRescued && onRescueRiskHaulAd);
  const progressPct = Math.max(0, Math.min(100, finishInput?.progressPct ?? 0));

  return (
    <div
      data-result-outcome="defeat"
      className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[#050812]/84 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-[560px] overflow-hidden rounded-2xl border border-white/14 bg-[#0c1222]/96 shadow-[0_32px_95px_rgba(0,0,0,0.9)]">
        <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#3b82f6] to-transparent opacity-80" />

        {/* Header & Flight Progress */}
        <div className="border-b border-white/10 bg-[#090f1d]/90 px-5 py-5 text-center sm:px-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/14 bg-white/[0.05] px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-300">
            <span>{locMap.name}</span>
            <span className="text-slate-500">·</span>
            <span className="text-sky-300">
              {!survived
                ? isRu
                  ? `Пройдено ${progressPct}%`
                  : `Reached ${progressPct}%`
                : isRu
                ? 'Миссия не завершена'
                : 'Mission Incomplete'}
            </span>
          </div>

          <h2 className="font-racing mt-3 text-3xl font-extrabold uppercase tracking-tight text-white sm:text-4xl">
            {gameMode === 'risk_run'
              ? isRu
                ? 'РИСК НЕ ОПРАВДАЛСЯ'
                : 'RISK RUN LOST'
              : isRu
              ? 'ПОЧТИ ПРОРВАЛСЯ!'
              : 'SO CLOSE!'}
          </h2>

          {/* Clean Portal Progress Meter */}
          <div className="mx-auto mt-3 max-w-xs">
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2563eb] via-[#38bdf8] to-[#7dd3fc]"
                style={{ width: `${Math.max(4, progressPct)}%` }}
              />
            </div>
            <div className="font-mono-num mt-1 flex justify-between text-[10px] font-semibold text-slate-400">
              <span>{isRu ? 'Старт' : 'Start'}</span>
              <span>{progressPct}%</span>
              <span>{isRu ? 'Портал' : 'Portal'}</span>
            </div>
          </div>

          <p className="mx-auto mt-2.5 max-w-md text-xs leading-relaxed text-slate-300">
            {gameMode === 'risk_run'
              ? isRu
                ? `Потеряно 50% незафиксированного куша (${payout?.riskRunLostFlys ?? 0} Flys). Можешь спасти весь куш за 1 видео.`
                : `Lost 50% of unbanked haul (${payout?.riskRunLostFlys ?? 0} Flys). Watch 1 ad to save it all.`
              : isRu
              ? 'Усиль броню и пополни ракеты — они заметно повышают шанс пройти эту трассу.'
              : 'Upgrade armor and reload missiles to dramatically raise your win rate.'}
          </p>
        </div>

        {/* Actions Body */}
        <div className="flex flex-col gap-3 p-5 sm:px-6">
          {/* Rewarded Ad Hook #3: Sleek Rounded Emergency Shield Continue */}
          {showEmergencyRevive && (
            <button
              type="button"
              data-emergency-revive-ad="true"
              disabled={adRewardPending}
              onClick={onEmergencyReviveAd}
              className="font-racing flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-sky-400/75 bg-gradient-to-r from-[#133b7c] via-[#1d5bb8] to-[#0284c7] px-5 py-3.5 text-xs font-extrabold uppercase tracking-[0.07em] text-white shadow-[0_8px_28px_rgba(2,132,199,0.38),inset_0_1px_0_rgba(255,255,255,0.28)] transition hover:brightness-110 disabled:opacity-55"
            >
              <Shield className="h-4 w-4 text-sky-200" />
              <span>
                {adRewardPending
                  ? ui.loadingAdBtn
                  : isRu
                  ? 'АВАРИЙНЫЙ ЩИТ — ПРОДОЛЖИТЬ ПОЛЁТ (1 ВИДЕО)'
                  : 'EMERGENCY SHIELD — CONTINUE FLIGHT (1 AD)'}
              </span>
            </button>
          )}

          {/* Risk Run Rescue Button */}
          {showRescueRisk && (
            <button
              type="button"
              data-rescue-risk-ad="true"
              disabled={adRewardPending}
              onClick={onRescueRiskHaulAd}
              className="font-racing flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-amber-300/80 bg-gradient-to-r from-[#d97706] via-[#ea580c] to-[#f97316] px-5 py-3.5 text-xs font-extrabold uppercase tracking-[0.07em] text-white shadow-[0_8px_26px_rgba(234,88,12,0.35)] transition hover:brightness-110 disabled:opacity-55"
            >
              <PlayCircle className="h-4 w-4" />
              <span>
                {adRewardPending
                  ? ui.loadingAdBtn
                  : isRu
                  ? `СПАСТИ КУШ: +${payout?.riskRunLostFlys ?? 0} FLYS И ДЕТАЛИ (1 ВИДЕО)`
                  : `RESCUE HAUL: +${payout?.riskRunLostFlys ?? 0} FLYS & PARTS (1 AD)`}
              </span>
            </button>
          )}

          {/* Smart Upgrade Recommendation Card */}
          {recommendation && onOpenHangarStep && (
            <div className="rounded-xl border border-[#3b82f6]/35 bg-[#0f1a33]/88 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-sky-200">
                  {recommendation.targetHangarStep === 'planes' ? (
                    <Plane className="h-4 w-4 text-sky-300" />
                  ) : recommendation.suggestArmor ? (
                    <Shield className="h-4 w-4 text-sky-300" />
                  ) : (
                    <Rocket className="h-4 w-4 text-rose-400" />
                  )}
                  <span>{recommendation.title}</span>
                </div>
                <span className="font-mono-num rounded-lg border border-emerald-400/45 bg-emerald-500/18 px-2 py-0.5 text-[10px] font-black text-emerald-300">
                  +{recommendation.estimatedWinBoostPct}% {isRu ? 'ШАНС' : 'WIN'}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                {recommendation.message}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  data-crash-cta="primary"
                  onClick={() => onOpenHangarStep(recommendation.targetHangarStep)}
                  className="font-racing cursor-pointer rounded-xl border border-[#3b82f6]/65 bg-[#142a5c] px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.06em] text-sky-100 transition hover:bg-[#1c3c82]"
                >
                  {recommendation.ctaLabel}
                </button>
                {onOpenStore && (
                  <button
                    type="button"
                    onClick={onOpenStore}
                    className="font-racing inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/16 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.06em] text-amber-200 transition hover:bg-amber-500/26"
                  >
                    <PlayCircle className="h-3.5 w-3.5" />
                    <span>{isRu ? '+450 FLYS · 1 ВИДЕО' : '+450 FLYS · 1 AD'}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Primary Retry + Secondary Hangar */}
          <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-[1.35fr_1fr]">
            <button
              type="button"
              data-start="true"
              disabled={adActionBusy}
              onClick={onRetry}
              className="cta-fly-orange font-racing flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#ffab73]/70 px-5 py-3 text-xs font-extrabold uppercase tracking-[0.1em] text-white transition disabled:cursor-not-allowed disabled:opacity-55"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{isRu ? 'ПОПРОБОВАТЬ СНОВА' : 'TRY AGAIN'}</span>
            </button>

            <button
              type="button"
              disabled={adActionBusy}
              onClick={onReturnHangar}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/14 bg-white/[0.06] px-4 py-3 text-xs font-bold uppercase tracking-[0.07em] text-slate-200 transition hover:border-white/30 hover:bg-white/[0.11] hover:text-white disabled:cursor-not-allowed disabled:opacity-55"
            >
              <Home className="h-3.5 w-3.5 text-sky-400" />
              <span>{ui.hangarBtn}</span>
            </button>
          </div>
        </div>

        {/* Footer Balance Bar */}
        <div className="font-mono-num flex items-center justify-between border-t border-white/10 bg-[#070b15]/95 px-5 py-2.5 text-[11px] uppercase tracking-[0.1em] text-slate-400">
          <span className="flex items-center gap-2">
            <span>{ui.balanceLabel}</span>
            {totalFlys > 0 && (
              <span className="text-[#fde047]">
                (+{displayFlys.toLocaleString(numLocale)})
              </span>
            )}
          </span>
          <span className="inline-flex items-center gap-1.5 font-bold text-[#fde047]">
            <FlysCoin size="xs" />
            <span>{flysBalance.toLocaleString(numLocale)} Flys</span>
          </span>
        </div>
      </div>
    </div>
  );
};
