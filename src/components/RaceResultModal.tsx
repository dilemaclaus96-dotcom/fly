import React from 'react';
import {
  CheckCircle2,
  Flame,
  Home,
  Lock,
  Music,
  Plane,
  Play,
  PlayCircle,
  Rocket,
  RotateCcw,
  Shield,
  Sparkles,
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
import { FlysCoin } from './FlysCoin';
import { getAlienById, getAlienPortraitDataUri, getLocalizedAlien, RARITY_META } from '../game/alienAtlas';
import { getCargoMissionByMapId, getCargoTypeDef } from '../game/cargoCatalog';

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
  const numLocale = getNumberLocale(lang);
  const isRu = lang === 'ru';

  const mission = getCargoMissionByMapId(map.id);
  const cargoDef = getCargoTypeDef(mission.cargoType);
  const levelCreature = getAlienById(mission.creatureId);
  const locCreature = levelCreature ? getLocalizedAlien(levelCreature, lang) : null;
  const rarityMeta = levelCreature ? RARITY_META[levelCreature.rarity] : null;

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
  // Portal Victory: strictly crossing the Swirling Cosmic Warp Portal FIRST (no 1st/2nd/3rd podium!)
  const isPortalVictory = survived && reachedFinish && placement === 1;
  const totalFlys = payout?.totalFlys ?? 0;
  const displayFlys = rewardDoubled ? totalFlys * 2 : totalFlys;
  const cargoName = isRu ? cargoDef.nameRu : cargoDef.nameEn;

  if (isPortalVictory) {
    return (
      <div
        data-result-outcome="victory"
        data-giant-creature-card={levelCreature?.id ?? ''}
        className="fixed inset-0 z-40 flex flex-col items-center justify-between overflow-y-auto bg-gradient-to-b from-[#040a1a]/62 via-[#07152e]/48 to-[#030712]/82 px-4 py-5 backdrop-blur-[1.5px] sm:py-7"
      >
        {/* Celebratory Portal Victory Header */}
        <div className="flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 border border-cyan-300/45 bg-[#081a35]/80 px-4 py-1 text-[10px] font-extrabold uppercase tracking-[0.24em] text-cyan-200 shadow-[0_0_24px_rgba(56,189,248,0.35)]">
            <Sparkles className="h-3.5 w-3.5 text-[#fde047]" />
            <span>{locMap.name} · {planeName}</span>
          </div>
          <h2 className="font-racing mt-2.5 bg-gradient-to-r from-[#fef08a] via-[#38bdf8] to-[#c084fc] bg-clip-text text-3xl font-extrabold uppercase leading-none tracking-tight text-transparent drop-shadow-[0_4px_26px_rgba(56,189,248,0.45)] sm:text-5xl">
            {isRu ? 'ПОРТАЛ ПРОЙДЕН · ПОБЕДА!' : 'PORTAL BREACHED · VICTORY!'}
          </h2>
          <p className="mt-1.5 text-xs font-medium tracking-wide text-sky-100/90 sm:text-sm">
            {isRu
              ? 'Ты первым прошёл через космический портал и открыл карту существа!'
              : 'You breached the cosmic warp portal first and claimed this creature card!'}
          </p>
        </div>

        {/* GIANT GLOWING FULL-COLOR CREATURE CARD FLOATING IN DEEP SAPPHIRE SPACE */}
        {levelCreature && locCreature && rarityMeta && (
          <div className="my-3 flex flex-col items-center">
            <div
              className="relative w-[300px] overflow-hidden rounded-2xl border-2 bg-[#071224]/92 p-3.5 shadow-[0_0_65px_rgba(56,189,248,0.45),0_24px_60px_rgba(0,0,0,0.85)] transition-transform duration-300 hover:scale-[1.02] sm:w-[372px]"
              style={{
                borderColor: rarityMeta.borderCss,
                boxShadow: `0 0 64px ${rarityMeta.borderCss}66, 0 28px 75px rgba(0,0,0,0.88)`,
              }}
            >
              {/* Top Card Header */}
              <div className="mb-2 flex items-center justify-between gap-2 px-1">
                <span
                  className="rounded-sm border px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em]"
                  style={{
                    borderColor: rarityMeta.borderCss,
                    color: rarityMeta.textCss,
                    backgroundColor: 'rgba(10, 22, 42, 0.85)',
                  }}
                >
                  {isRu ? rarityMeta.labelRu : rarityMeta.labelEn}
                </span>
                <span className="inline-flex items-center gap-1 rounded-sm border border-emerald-400/55 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-emerald-200">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>{isRu ? 'ОТКРЫТО' : 'UNLOCKED'}</span>
                </span>
              </div>

              {/* Giant Full-Color Creature Portrait */}
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-white/20 bg-[#050b18]">
                <img
                  src={getAlienPortraitDataUri(levelCreature)}
                  alt={locCreature.name}
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060f1f]/90 via-transparent to-cyan-300/10" />
                {locCreature.habitat && locCreature.habitat.trim().length > 0 && (
                  <div className="absolute right-2.5 bottom-2.5 rounded-sm border border-white/25 bg-[#071022]/82 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-cyan-200">
                    {locCreature.habitat}
                  </div>
                )}
              </div>

              {/* Creature Name & Lore */}
              <div className="mt-3 px-1 text-center">
                <h3 className="font-racing text-xl font-extrabold uppercase tracking-tight text-white sm:text-2xl">
                  {locCreature.name}
                </h3>
                <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-sky-100/80">
                  {locCreature.lore}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Reward & Action Dock */}
        <div className="w-full max-w-[680px]">
          <div className="hud-chamfer border border-cyan-300/28 bg-[#0b1324]/88 shadow-[0_24px_70px_rgba(0,0,0,0.82)]">
            <div className="h-[3px] w-full bg-gradient-to-r from-[#38bdf8] via-[#fde047] to-[#a855f7]" />
            <div className="p-4">
              {/* Unlocks Strip if any */}
              {(unlockedMapName || unlockedPlaneNames.length > 0) && (
                <div className="mb-3 flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold">
                  {unlockedMapName && (
                    <span className="rounded-xs border border-sky-400/45 bg-sky-500/20 px-2.5 py-0.5 text-sky-100">
                      {ui.unlockedTrackBanner(unlockedMapName)}
                    </span>
                  )}
                  {unlockedPlaneNames.map((pn) => (
                    <span
                      key={pn}
                      className="rounded-xs border border-[#f5c249]/55 bg-[#f5c249]/20 px-2.5 py-0.5 text-[#fde047]"
                    >
                      {ui.unlockedPlaneBanner(pn)}
                    </span>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1.05fr_1.25fr] sm:items-center">
                {/* Value-Scaled Coins Reward Box */}
                <div className="hud-chamfer-sm border border-[#f5c249]/55 bg-[#241d11]/90 px-4 py-3">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.12em] text-[#f5c249]">
                    <span>{rewardDoubled ? ui.rewardDoubledLabel : ui.rewardLabel}</span>
                    <span className="text-sky-200/85">{cargoName}</span>
                  </div>
                  <div className="font-mono-num mt-1.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-2xl font-extrabold leading-none text-[#fde047] sm:text-3xl">
                      <span>+{displayFlys.toLocaleString(numLocale)}</span>
                      <FlysCoin size="sm" />
                    </div>
                    {payout && (payout.cargoCreditsBonus ?? 0) > 0 && (
                      <span className="text-[10px] font-bold uppercase text-emerald-300">
                        +{payout.cargoCreditsBonus} {isRu ? 'груз' : 'cargo'}
                      </span>
                    )}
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

                  <div className="grid grid-cols-[1.25fr_1fr] gap-2">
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
                      className="btn-chamfer flex cursor-pointer items-center justify-center gap-2 border border-white/18 bg-[#182235] px-3 py-2.5 text-xs font-bold uppercase tracking-[0.08em] text-[#f6f3ee] hover:border-white/40 disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      <Home className="h-3.5 w-3.5 text-sky-400" />
                      <span>{ui.hangarBtn}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="font-mono-num flex items-center justify-between border-t border-white/10 bg-[#070d1a]/90 px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-[#9aa3b2]">
              <span>{ui.balanceLabel}</span>
              <span className="inline-flex items-center gap-1.5 font-bold text-[#fde047]">
                <FlysCoin size="xs" />
                <span>{flysBalance.toLocaleString(numLocale)} {ui.creditsShort}</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // ATMOSPHERIC COSMIC DEFEAT SCREEN (Not 1st through portal OR destroyed):
  // Deep sapphire cosmos behind a GIANT GREYED-OUT (monochrome) Creature Card,
  // NO aircraft visible, sad minor-key space audio, encouraging retry message!
  // =========================================================================
  return (
    <div
      data-result-outcome="defeat"
      data-giant-creature-card={levelCreature?.id ?? ''}
      className="fixed inset-0 z-40 flex flex-col items-center justify-between overflow-y-auto bg-gradient-to-b from-[#030712]/74 via-[#060c1c]/62 to-[#02050e]/88 px-4 py-5 backdrop-blur-[2px] sm:py-7"
    >
      {/* Emotional Somber Header */}
      <div className="flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 border border-slate-400/25 bg-[#0b1222]/80 px-4 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-slate-300/85">
          <span>{locMap.name}</span>
          <span>·</span>
          <span>{!survived ? (isRu ? 'КОРАБЛЬ ПОТЕРЯН' : 'HULL DESTROYED') : (isRu ? 'СОПЕРНИК ПРОШЁЛ РАНЬШЕ' : 'PORTAL CLAIMED BY RIVAL')}</span>
        </div>
        <h2 className="font-racing mt-3 text-3xl font-extrabold uppercase leading-none tracking-tight text-slate-100 drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)] sm:text-5xl">
          {isRu ? 'Увы, не в этот раз' : 'Not this time'}
        </h2>
        <p className="mt-2 max-w-md text-xs font-medium leading-relaxed text-slate-300/90 sm:text-sm">
          {isRu
            ? 'Постарайся ещё раз — попробуй снова выиграть и открыть эту карту!'
            : 'Give it another shot — breach the portal first to unlock this card!'}
        </p>
      </div>

      {/* GIANT MONOCHROME / GREYED-OUT CREATURE CARD FLOATING IN DEEP SAPPHIRE SPACE */}
      {levelCreature && locCreature && rarityMeta && (
        <div className="my-3 flex flex-col items-center">
          <div
            data-creature-card-locked="true"
            className="relative w-[300px] overflow-hidden rounded-2xl border-2 border-slate-400/40 bg-[#0b101b]/90 p-3.5 shadow-[0_0_54px_rgba(148,163,184,0.18),0_28px_75px_rgba(0,0,0,0.92)] grayscale sm:w-[372px]"
          >
            {/* Top Card Header */}
            <div className="mb-2 flex items-center justify-between gap-2 px-1">
              <span className="rounded-sm border border-slate-400/40 bg-slate-800/75 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-slate-300">
                {isRu ? rarityMeta.labelRu : rarityMeta.labelEn}
              </span>
              <span className="inline-flex items-center gap-1 rounded-sm border border-slate-400/35 bg-slate-900/85 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-300">
                <Lock className="h-3 w-3" />
                <span>{isRu ? 'НЕ ОТКРЫТА' : 'LOCKED'}</span>
              </span>
            </div>

            {/* Giant Greyed-Out Creature Artwork */}
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-white/15 bg-[#070a12]">
              <img
                src={getAlienPortraitDataUri(levelCreature)}
                alt={locCreature.name}
                className="h-full w-full object-cover opacity-80 brightness-75 contrast-95"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070b14]/92 via-slate-900/25 to-slate-200/5" />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-300/35 bg-[#050811]/72 text-slate-200/85 shadow-[0_0_24px_rgba(0,0,0,0.7)]">
                  <Lock className="h-5 w-5" />
                </div>
              </div>
            </div>

            {/* Creature Name & Muted Hint */}
            <div className="mt-3 px-1 text-center">
              <h3 className="font-racing text-xl font-extrabold uppercase tracking-tight text-slate-200 sm:text-2xl">
                {locCreature.name}
              </h3>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                {isRu
                  ? 'Пройди космический портал первым, чтобы получить эту карту в коллекцию'
                  : 'Reach the cosmic portal first to add this card to your collection'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Clean Somber Action Dock */}
      <div className="w-full max-w-[560px]">
        <div className="hud-chamfer border border-slate-400/22 bg-[#0b101d]/90 shadow-[0_24px_70px_rgba(0,0,0,0.85)]">
          <div className="h-[2px] w-full bg-gradient-to-r from-slate-600 via-slate-300/70 to-slate-600" />
          <div className="p-4">
            {/* Subtle optional upgrade button if hull was destroyed */}
            {!survived && recommendation && onOpenHangarStep && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-sm border border-slate-500/30 bg-slate-900/60 px-3 py-2 text-xs text-slate-300">
                <span className="flex items-center gap-2 font-medium">
                  {recommendation.targetHangarStep === 'planes' ? (
                    <Plane className="h-3.5 w-3.5 text-sky-300" />
                  ) : recommendation.suggestArmor ? (
                    <Shield className="h-3.5 w-3.5 text-sky-300" />
                  ) : (
                    <Rocket className="h-3.5 w-3.5 text-sky-300" />
                  )}
                  <span className="truncate">{recommendation.title}</span>
                </span>
                <button
                  type="button"
                  data-crash-cta="primary"
                  onClick={() => onOpenHangarStep(recommendation.targetHangarStep)}
                  className="btn-chamfer font-racing cursor-pointer border border-sky-400/45 bg-sky-500/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-sky-200 transition hover:bg-sky-500/25"
                >
                  {recommendation.ctaLabel}
                </button>
              </div>
            )}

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
              <span>{flysBalance.toLocaleString(numLocale)} {ui.creditsShort}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
