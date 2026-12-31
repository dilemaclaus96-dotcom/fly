import React, { useState } from 'react';
import {
  Flame,
  Home,
  Layers,
  Lock,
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
import { CrashRecommendation, RaceFinishInput, RacePayout } from '../game/airEconomy';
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
} from '../game/cardSystem';
import { getLocalizedMissionContract, getMissionContractByMapId } from '../game/missionModes';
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
        className="group relative flex h-[176px] w-[144px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 bg-gradient-to-b from-[#111933] to-[#080d1d] p-3 text-center transition duration-200 hover:-translate-y-1 hover:scale-[1.03]"
        style={{
          borderColor: meta.borderHex,
          boxShadow: `0 0 24px ${meta.glowHex}`,
        }}
      >
        <Sparkles className="h-7 w-7 animate-pulse" style={{ color: meta.textHex }} />
        <span className="font-racing text-xs font-extrabold uppercase tracking-[0.1em] text-white">
          {en ? 'TAP TO FLIP' : 'ОТКРЫТЬ КАРТУ'}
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
      className="relative flex h-[176px] w-[144px] flex-col overflow-hidden rounded-2xl border-2 bg-[#0b1122] transition duration-300"
      style={{
        borderColor: meta.borderHex,
        boxShadow: `0 0 28px ${meta.glowHex}`,
      }}
    >
      <div className="h-[3px] w-full" style={{ backgroundColor: meta.borderHex }} />
      <div className="relative h-[78px] w-full overflow-hidden bg-[#070b15]">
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
          className="font-mono-num absolute top-1 left-1 rounded px-1.5 py-0.5 text-[8px] font-black uppercase"
          style={{ backgroundColor: 'rgba(6,10,20,0.86)', color: meta.textHex }}
        >
          {txt.rarityLabel}
        </span>
        <span
          className={`font-mono-num absolute top-1 right-1 rounded px-1.5 py-0.5 text-[8px] font-black uppercase ${
            drop.isNew ? 'bg-emerald-500/90 text-[#051a12]' : 'bg-fuchsia-500/85 text-white'
          }`}
        >
          {drop.isNew ? (en ? 'NEW' : 'НОВАЯ') : `+${drop.shardsGained}`}
        </span>
      </div>
      <div className="flex flex-1 flex-col justify-between p-2 text-left">
        <div>
          <div className="font-racing line-clamp-2 text-[11px] font-extrabold uppercase leading-tight text-white">
            {txt.title}
          </div>
          <div className="mt-0.5 truncate text-[9px] font-semibold text-cyan-300/90">
            {txt.subtitle}
          </div>
        </div>
        <div className="text-[9px] font-bold uppercase text-zinc-400">
          {card.kind === 'blueprint'
            ? en
              ? 'SHIP BLUEPRINT'
              : 'ЧЕРТЁЖ КОРАБЛЯ'
            : en
            ? 'TACTICAL MODULE'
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

            {onToggleSound && (
              <div className="mt-4">
                <button
                  type="button"
                  data-pause-sound="true"
                  onClick={() => onToggleSound(!soundEnabled)}
                  className={`hud-chamfer-sm flex w-full cursor-pointer items-center justify-center gap-1.5 border py-2 text-[11px] font-bold uppercase tracking-[0.06em] transition ${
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
  // VICTORY / CASH-OUT / FREE FLIGHT COMPLETE SCREEN
  // =========================================================================
  if (isVictory) {
    return (
      <div
        data-result-outcome="victory"
        className="fixed inset-0 z-40 flex flex-col items-center justify-between overflow-y-auto bg-gradient-to-b from-[#040a1a]/70 via-[#07152e]/58 to-[#030712]/88 px-4 py-5 backdrop-blur-[2px] sm:py-7"
      >
        {/* Header + 3-Star Rating */}
        <div className="flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/45 bg-[#081a35]/85 px-4 py-1 text-[10px] font-extrabold uppercase tracking-[0.2em] text-cyan-200">
            <Sparkles className="h-3.5 w-3.5 text-[#fde047]" />
            <span>
              {locMap.name} · {gameMode === 'risk_run'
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

          <h2 className="font-racing mt-2.5 bg-gradient-to-r from-[#fef08a] via-[#38bdf8] to-[#c084fc] bg-clip-text text-3xl font-extrabold uppercase leading-none tracking-tight text-transparent sm:text-5xl">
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
                      ? 'fill-[#fde047] text-[#fde047] drop-shadow-[0_0_14px_rgba(253,224,71,0.75)]'
                      : 'text-white/20'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Holographic Collectible Card Flip Showcase */}
        {allDrops.length > 0 && (
          <div className="my-3 flex flex-col items-center gap-2.5">
            <div className="font-racing text-xs font-extrabold uppercase tracking-[0.14em] text-cyan-200">
              {isRu
                ? `ПОЛУЧЕНЫ ГОЛО-КАРТЫ (${allDrops.length}) — НАЖМИ, ЧТОБЫ ОТКРЫТЬ`
                : `HOLO-CARDS EARNED (${allDrops.length}) — TAP TO REVEAL`}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {allDrops.map((drop, idx) => (
                <HoloDropCard key={`${drop.cardId}-${idx}`} drop={drop} lang={lang} index={idx} />
              ))}
            </div>
          </div>
        )}

        {/* Bottom Reward & Actions Dock */}
        <div className="w-full max-w-[700px]">
          <div className="hud-chamfer border border-cyan-300/28 bg-[#0b1324]/92 shadow-[0_24px_70px_rgba(0,0,0,0.84)]">
            <div className="h-[3px] w-full bg-gradient-to-r from-[#38bdf8] via-[#fde047] to-[#a855f7]" />
            <div className="p-4">
              {(unlockedMapName || unlockedPlaneNames.length > 0) && (
                <div className="mb-3 flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold">
                  {unlockedMapName && (
                    <span className="rounded-md border border-sky-400/55 bg-sky-500/22 px-3 py-1 text-sky-100">
                      {ui.unlockedTrackBanner(unlockedMapName)}
                    </span>
                  )}
                  {unlockedPlaneNames.map((pn) => (
                    <span
                      key={pn}
                      className="rounded-md border border-[#f5c249]/65 bg-[#f5c249]/22 px-3 py-1 text-[#fde047]"
                    >
                      {ui.unlockedPlaneBanner(pn)}
                    </span>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1.05fr_1.3fr] sm:items-center">
                <div className="hud-chamfer-sm border border-[#f5c249]/55 bg-[#241d11]/90 px-4 py-3">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.12em] text-[#f5c249]">
                    <span>{rewardDoubled ? ui.rewardDoubledLabel : ui.rewardLabel}</span>
                    <span className="text-sky-200/85">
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

                {/* Rewarded Ad Hook #1: ×2 Flys + 1 Bonus Card */}
                <div className="flex flex-col gap-2">
                  {totalFlys > 0 && onDoubleRewardAd && (
                    <button
                      type="button"
                      data-double-reward-ad="true"
                      disabled={rewardDoubled || adRewardPending}
                      onClick={onDoubleRewardAd}
                      className="btn-chamfer font-racing flex w-full cursor-pointer items-center justify-center gap-2 border border-[#fde047] bg-gradient-to-r from-[#f59e0b] via-[#fbbf24] to-[#fde047] px-4 py-2 text-xs font-extrabold uppercase tracking-[0.07em] text-[#1c1304] shadow-[0_0_20px_rgba(251,191,36,0.38)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:border-emerald-400/40 disabled:bg-none disabled:bg-emerald-500/15 disabled:text-emerald-300 disabled:shadow-none"
                    >
                      <PlayCircle className="h-4 w-4" />
                      <span>
                        {rewardDoubled
                          ? isRu
                            ? `УДВОЕНО + 1 КАРТА ПОЛУЧЕНА`
                            : `DOUBLED + 1 CARD CLAIMED`
                          : adRewardPending
                          ? ui.loadingAdBtn
                          : isRu
                          ? `×2 FLYS (+${totalFlys}) + 1 КАРТА · 1 ВИДЕО`
                          : `×2 FLYS (+${totalFlys}) + 1 CARD · 1 AD`}
                      </span>
                    </button>
                  )}

                  <div className="grid grid-cols-[1.2fr_1fr_auto] gap-2">
                    <button
                      type="button"
                      data-start="true"
                      disabled={adActionBusy}
                      onClick={onRetry}
                      className="btn-chamfer font-racing flex cursor-pointer items-center justify-center gap-2 bg-[#f05a28] px-4 py-2.5 text-xs font-bold uppercase tracking-[0.1em] text-white transition hover:bg-[#ff703d] disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      <Flame className="h-4 w-4" />
                      <span>{ui.rematchBtn}</span>
                    </button>

                    <button
                      type="button"
                      disabled={adActionBusy}
                      onClick={onReturnHangar}
                      className="btn-chamfer flex cursor-pointer items-center justify-center gap-1.5 border border-white/18 bg-[#182235] px-3 py-2.5 text-xs font-bold uppercase tracking-[0.08em] text-[#f6f3ee] hover:border-white/40 disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      <Home className="h-3.5 w-3.5 text-sky-400" />
                      <span>{ui.hangarBtn}</span>
                    </button>

                    {onOpenCardAlbum && (
                      <button
                        type="button"
                        onClick={onOpenCardAlbum}
                        className="btn-chamfer flex cursor-pointer items-center justify-center gap-1.5 border border-cyan-400/45 bg-cyan-500/18 px-3 py-2.5 text-xs font-bold uppercase text-cyan-200 hover:bg-cyan-500/30"
                      >
                        <Layers className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="font-mono-num flex items-center justify-between border-t border-white/10 bg-[#070d1a]/90 px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-[#9aa3b2]">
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
  // DEFEAT / CRASH SCREEN — With Emergency Shield Revive (#3) & Smart Advice (#4)
  // =========================================================================
  const showEmergencyRevive = Boolean(payout?.canEmergencyRevive && onEmergencyReviveAd);
  const showRescueRisk = Boolean(payout?.canRescueRiskHaul && !riskRescued && onRescueRiskHaulAd);

  return (
    <div
      data-result-outcome="defeat"
      className="fixed inset-0 z-40 flex flex-col items-center justify-between overflow-y-auto bg-gradient-to-b from-[#060914]/82 via-[#090f20]/76 to-[#03060f]/92 px-4 py-6 backdrop-blur-[2px]"
    >
      <div className="flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-rose-400/35 bg-[#1b0c16]/85 px-4 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-rose-200">
          <span>{locMap.name}</span>
          <span>·</span>
          <span>
            {!survived
              ? isRu
                ? `КОРАБЛЬ ПОДБИТ (${finishInput?.progressPct ?? 0}%)`
                : `HULL DESTROYED (${finishInput?.progressPct ?? 0}%)`
              : isRu
              ? 'МИССИЯ НЕ ВЫПОЛНЕНА'
              : 'MISSION INCOMPLETE'}
          </span>
        </div>

        <h2 className="font-racing mt-3 text-3xl font-extrabold uppercase leading-none tracking-tight text-slate-100 sm:text-5xl">
          {gameMode === 'risk_run'
            ? isRu
              ? 'РИСК НЕ ОПРАВДАЛСЯ!'
              : 'RISK RUN LOST!'
            : isRu
            ? 'ПОЧТИ ПРОРВАЛСЯ!'
            : 'SO CLOSE!'}
        </h2>
        <p className="mt-2 max-w-md text-xs font-medium leading-relaxed text-slate-300/90 sm:text-sm">
          {gameMode === 'risk_run'
            ? isRu
              ? `Потеряно 50% незафиксированного куша (${payout?.riskRunLostFlys ?? 0} Flys). Можешь спасти весь куш за 1 видео!`
              : `Lost 50% of unbanked haul (${payout?.riskRunLostFlys ?? 0} Flys). Watch 1 ad to rescue your full haul!`
            : isRu
            ? 'Броня и полный запас ракет резко повышают шанс пройти эту карту!'
            : 'Reinforced armor and full missiles dramatically increase your win chance!'}
        </p>
      </div>

      {/* Rewarded Ad Hook #3: Emergency Shield Revive OR Risk Run Haul Rescue */}
      <div className="my-4 flex w-full max-w-[580px] flex-col gap-3">
        {showEmergencyRevive && (
          <button
            type="button"
            data-emergency-revive-ad="true"
            disabled={adRewardPending}
            onClick={onEmergencyReviveAd}
            className="btn-chamfer font-racing flex w-full cursor-pointer items-center justify-center gap-2.5 border-2 border-cyan-300 bg-gradient-to-r from-[#0284c7] via-[#06b6d4] to-[#0ea5e9] px-5 py-3.5 text-xs font-extrabold uppercase tracking-[0.1em] text-white shadow-[0_0_30px_rgba(56,189,248,0.48)] transition hover:brightness-110 disabled:opacity-55"
          >
            <Shield className="h-5 w-5" />
            <span>
              {adRewardPending
                ? ui.loadingAdBtn
                : isRu
                ? 'АВАРИЙНЫЙ ЩИТ — ПРОДОЛЖИТЬ ПОЛЁТ (1 ВИДЕО)'
                : 'EMERGENCY SHIELD — CONTINUE FLIGHT (1 AD)'}
            </span>
          </button>
        )}

        {showRescueRisk && (
          <button
            type="button"
            data-rescue-risk-ad="true"
            disabled={adRewardPending}
            onClick={onRescueRiskHaulAd}
            className="btn-chamfer font-racing flex w-full cursor-pointer items-center justify-center gap-2.5 border-2 border-amber-300 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 px-5 py-3.5 text-xs font-extrabold uppercase tracking-[0.09em] text-white shadow-[0_0_30px_rgba(249,115,22,0.45)] transition hover:brightness-110 disabled:opacity-55"
          >
            <PlayCircle className="h-5 w-5" />
            <span>
              {adRewardPending
                ? ui.loadingAdBtn
                : isRu
                ? `СПАСТИ КУШ: +${payout?.riskRunLostFlys ?? 0} FLYS И КАРТЫ (1 ВИДЕО)`
                : `RESCUE HAUL: +${payout?.riskRunLostFlys ?? 0} FLYS & CARDS (1 AD)`}
            </span>
          </button>
        )}

        {/* Rewarded Ad Hook #4: Smart Recommendation with explicit +win% boost */}
        {recommendation && onOpenHangarStep && (
          <div className="rounded-2xl border border-sky-400/35 bg-[#0e1729]/92 p-4 shadow-xl">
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
              <span className="font-mono-num rounded-md border border-emerald-400/50 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-black text-emerald-300">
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
                className="btn-chamfer font-racing cursor-pointer border border-sky-400/65 bg-sky-500/22 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.07em] text-sky-100 transition hover:bg-sky-500/35"
              >
                {recommendation.ctaLabel}
              </button>
              {onOpenStore && (
                <button
                  type="button"
                  onClick={onOpenStore}
                  className="btn-chamfer font-racing inline-flex cursor-pointer items-center gap-1.5 border border-amber-400/55 bg-amber-500/18 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.07em] text-amber-200 transition hover:bg-amber-500/30"
                >
                  <PlayCircle className="h-3.5 w-3.5" />
                  <span>{isRu ? '+450 FLYS ЗА 1 ВИДЕО' : '+450 FLYS FOR 1 AD'}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Retry / Hangar Dock */}
      <div className="w-full max-w-[580px]">
        <div className="hud-chamfer border border-slate-400/22 bg-[#0b101d]/92 shadow-[0_24px_70px_rgba(0,0,0,0.85)]">
          <div className="p-4">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1.35fr_1fr]">
              <button
                type="button"
                data-start="true"
                disabled={adActionBusy}
                onClick={onRetry}
                className="btn-chamfer font-racing flex cursor-pointer items-center justify-center gap-2 bg-[#f05a28] px-5 py-3 text-xs font-bold uppercase tracking-[0.12em] text-white shadow-[0_0_24px_rgba(240,90,40,0.35)] transition hover:bg-[#ff703d] disabled:cursor-not-allowed disabled:opacity-55"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isRu ? 'ПОПРОБОВАТЬ СНОВА' : 'TRY AGAIN'}</span>
              </button>

              <button
                type="button"
                disabled={adActionBusy}
                onClick={onReturnHangar}
                className="btn-chamfer flex cursor-pointer items-center justify-center gap-2 border border-white/16 bg-[#171e2d] px-4 py-3 text-xs font-bold uppercase tracking-[0.08em] text-slate-200 hover:border-white/35 hover:text-white disabled:cursor-not-allowed disabled:opacity-55"
              >
                <Home className="h-3.5 w-3.5 text-sky-400" />
                <span>{ui.hangarBtn}</span>
              </button>
            </div>
          </div>

          <div className="font-mono-num flex items-center justify-between border-t border-white/10 bg-[#070b14]/90 px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-slate-400">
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
    </div>
  );
};
