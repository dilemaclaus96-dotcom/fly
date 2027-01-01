import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Cpu,
  Globe,
  Lock,
  Plus,
  Rocket,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getMapCardArt, PLANE_CARD_ART } from '../game/airAssets';
import { MapDef, MapId, MAPS, PlaneDef, PlaneId, PLANES } from '../game/airCatalog';
import {
  ComputedCombatStats,
  formatCoinFarmCooldown,
  getArmorUpgradeCostFlys,
  getCoinFarmCooldownRemainingMs,
  getMaxMissileStockForPlane,
  getRequiredStarsForMapLeague,
  getTotalMissionStars,
  isMapUnlocked,
  isPlaneUnlockedByMissions,
  MAX_ARMOR_LEVEL,
  MISSILE_PACK_COST_FLYS,
  MISSILE_PACK_QTY,
  PilotSave,
} from '../game/airEconomy';
import {
  AppLang,
  getLocalizedMap,
  getLocalizedPlane,
  getNumberLocale,
  getUiStrings,
} from '../game/airI18n';
import { playInterfaceSound } from '../game/airAudio';
import {
  getCollectibleCardById,
  getLocalizedCardText,
  getRequiredStarsForPlane,
  isTestDriveEligible,
  MAX_TOTAL_STARS,
} from '../game/cardSystem';
import {
  formatCoinFarmDuration,
  GAME_MODE_META,
  GameMode,
  getCoinFarmConfigByMapId,
  getLocalizedMissionContract,
  getMissionContractByMapId,
} from '../game/missionModes';
import { FlysCoin } from './FlysCoin';

export type MenuStep = 'planes' | 'maps' | 'tuning';

interface AirTitleScreenProps {
  save: PilotSave;
  lang: AppLang;
  selectedPlane: PlaneDef;
  selectedMap: MapDef;
  stats: ComputedCombatStats;
  toast: string | null;
  activeStep?: MenuStep;
  onStepChange?: (step: MenuStep) => void;
  onSelectPlane: (id: PlaneId) => void;
  onBuyPlane: (id: PlaneId) => void;
  onTestDrivePlane?: (id: PlaneId) => void;
  adTestDrivePending?: boolean;
  onSelectMap: (id: MapId) => void;
  onSelectMode: (mode: GameMode) => void;
  onBuyMissiles: () => void;
  onFreeMissileReloadAd?: () => void;
  adMissilePending?: boolean;
  onUpgradeArmor: () => void;
  onOpenStore: () => void;
  onOpenAtlas?: (initialTab?: 'blueprints' | 'modules') => void;
  onStartRace: () => void;
  onChangeLang: (lang: AppLang) => void;
  soundEnabled: boolean;
  musicEnabled: boolean;
  onToggleSound: (enabled: boolean) => void;
  onToggleMusic: (enabled: boolean) => void;
}

/** Custom fanned collectible cards emblem for the Cards deck button (replaces star icon). */
const CardsDeckIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    {/* Back tilted card */}
    <rect
      x="3.6"
      y="4.4"
      width="10.4"
      height="14.4"
      rx="2"
      transform="rotate(-11 8.8 11.6)"
      fill="rgba(12, 16, 15, 0.92)"
      stroke="currentColor"
      strokeWidth="1.5"
    />
    {/* Front hero card */}
    <rect
      x="9.2"
      y="4.2"
      width="11.2"
      height="15.2"
      rx="2.1"
      transform="rotate(5 14.8 11.8)"
      fill="rgba(12, 16, 15, 0.95)"
      stroke="currentColor"
      strokeWidth="1.6"
    />
    {/* Inner holographic card frame accent */}
    <path
      d="M14.9 8.2L17.1 11.4L14.9 14.6L12.7 11.4L14.9 8.2Z"
      fill="currentColor"
      fillOpacity="0.95"
    />
  </svg>
);

/** Custom aerospace launch emblem for the primary FLY CTA button. */
const LaunchJetIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M21.4 12L4.2 4.3L7.5 12L4.2 19.7L21.4 12Z"
      fill="currentColor"
    />
    <path
      d="M7.5 12H15.2"
      stroke="#e0480d"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
  </svg>
);

/** Bespoke futuristic layered spacecraft armor shield emblem. */
const ArmorShieldIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="armorOuterGrad" x1="12" y1="2" x2="12" y2="22" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#bae6fd" />
        <stop offset="55%" stopColor="#38bdf8" />
        <stop offset="100%" stopColor="#0369a1" />
      </linearGradient>
      <linearGradient id="armorCoreGrad" x1="12" y1="5" x2="12" y2="19" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#0284c7" stopOpacity="0.82" />
      </linearGradient>
    </defs>
    {/* Beveled outer hex-shield armor plate */}
    <path
      d="M12 2.2L20 5.4V11.8C20 16.4 16.7 20.1 12 21.8C7.3 20.1 4 16.4 4 11.8V5.4L12 2.2Z"
      fill="#0b1f33"
      stroke="url(#armorOuterGrad)"
      strokeWidth="1.65"
      strokeLinejoin="round"
    />
    {/* Layered inner composite rib */}
    <path
      d="M12 4.8L17.4 7.0V11.7C17.4 14.9 15.1 17.6 12 18.9C8.9 17.6 6.6 14.9 6.6 11.7V7.0L12 4.8Z"
      fill="url(#armorCoreGrad)"
      fillOpacity="0.28"
      stroke="#7dd3fc"
      strokeOpacity="0.55"
      strokeWidth="1"
      strokeLinejoin="round"
    />
    {/* Reinforced kinetic chevron + spine */}
    <path
      d="M8.6 9.9L12 11.9L15.4 9.9"
      stroke="#e0f2fe"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M12 7.1V16.8"
      stroke="#bae6fd"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    {/* Top specular ridge */}
    <path
      d="M9.4 4.9L12 3.8L14.6 4.9"
      stroke="#f0f9ff"
      strokeOpacity="0.85"
      strokeWidth="1.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Sleek angled spacecraft/starship emblem placed after the ship name. */
const AircraftHeaderIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 2.4C15.1 5.4 16.5 9.2 16.5 13.5L19.8 16.6C20.2 17 20.1 17.7 19.6 18L16.3 19.1L15.4 20.4H8.6L7.7 19.1L4.4 18C3.9 17.7 3.8 17 4.2 16.6L7.5 13.5C7.5 9.2 8.9 5.4 12 2.4Z"
      fill="currentColor"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinejoin="round"
      transform="rotate(36 12 12)"
    />
    <circle cx="12" cy="9.8" r="1.85" fill="currentColor" transform="rotate(36 12 12)" />
    <path
      d="M10.2 20.8L12 22.8L13.8 20.8"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      transform="rotate(36 12 12)"
    />
  </svg>
);

/** Minimal ringed planet emblem placed after the planet/track name. */
const PlanetHeaderIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="5.5" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.75" />
    <ellipse
      cx="12"
      cy="12"
      rx="10.2"
      ry="3.6"
      transform="rotate(-24 12 12)"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
    />
  </svg>
);

/** Volumetric 3D glossy aerospace Hex-Core emblem for Combat Modules (replaces flat CPU icon). */
const CombatModuleIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="modHexOuterTitle" x1="4" y1="2" x2="24" y2="26" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#7dd3fc" />
        <stop offset="50%" stopColor="#0284c7" />
        <stop offset="100%" stopColor="#0c4a6e" />
      </linearGradient>
      <radialGradient id="modCoreGlowTitle" cx="50%" cy="42%" r="55%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="45%" stopColor="#38e8ff" />
        <stop offset="100%" stopColor="#0369a1" />
      </radialGradient>
    </defs>
    <path
      d="M14 2L24.4 8V20L14 26L3.6 20V8L14 2Z"
      fill="url(#modHexOuterTitle)"
      stroke="#bae6fd"
      strokeWidth="1.2"
    />
    <path
      d="M14 5.2L21.6 9.6V18.4L14 22.8L6.4 18.4V9.6L14 5.2Z"
      fill="#081426"
      stroke="#38bdf8"
      strokeOpacity="0.65"
      strokeWidth="0.9"
    />
    <path
      d="M14 8.2L18.8 11V17L14 19.8L9.2 17V11L14 8.2Z"
      fill="url(#modCoreGlowTitle)"
    />
    <path d="M14 2.8L23.5 8.2L14 11.4L4.5 8.2L14 2.8Z" fill="#ffffff" fillOpacity="0.22" />
  </svg>
);

/** Subdued game-dev currency capsule: soft rounded container with fully rounded inset + button so it never overpowers the primary orange CTA. */
const CurrencyBalanceButton: React.FC<{
  amountText: string;
  tooltip: string;
  onClick: () => void;
  compact?: boolean;
}> = ({ amountText, tooltip, onClick, compact = false }) => (
  <button
    type="button"
    data-open-store="true"
    title={tooltip}
    aria-label={tooltip}
    onClick={onClick}
    className={`flys-currency-pill group inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#c9ad6a]/60 p-1 transition duration-150 hover:border-[#e6c97f]/95 active:scale-[0.98] ${
      compact ? 'h-8' : 'h-9'
    }`}
  >
    <span className="font-mono-num flex items-center gap-1.5 pl-2 pr-0.5 text-xs font-bold tracking-[0.02em] text-[#e7dcc0]">
      <FlysCoin size={compact ? 'xs' : 'sm'} />
      <span>{amountText}</span>
    </span>
    <span
      className={`flex items-center justify-center rounded-lg border border-white bg-white text-[#c7932b] shadow-[0_1px_4px_rgba(0,0,0,0.3)] transition group-hover:bg-zinc-100 group-hover:text-[#b47e16] ${
        compact ? 'h-6 w-6' : 'h-7 w-7'
      }`}
    >
      <Plus className="h-3.5 w-3.5 stroke-[2.9]" />
    </span>
  </button>
);

interface PlaneCardSoftTheme {
  cardClass: string;
  nameClass: string;
  rocketClass: string;
}

function getPlaneCardSoftTheme(index: number, active: boolean): PlaneCardSoftTheme {
  if (active) {
    return {
      cardClass:
        'relative z-20 scale-[1.06] -translate-y-2 border-[1.5px] border-white/92 bg-gradient-to-b from-[#252936]/96 via-[#1a1d27]/95 to-[#12131a]/96 shadow-[0_0_24px_rgba(255,255,255,0.22),0_12px_26px_rgba(0,0,0,0.64),inset_0_1px_0_rgba(255,255,255,0.38)]',
      nameClass: 'text-white',
      rocketClass: 'text-red-400',
    };
  }

  const baseIdle =
    'opacity-[0.84] hover:opacity-100 hover:-translate-y-1 hover:border-white/40 hover:bg-[#1e212b]/92';

  if (index <= 5) {
    return {
      cardClass: `border border-white/10 bg-[#14161f]/86 ${baseIdle}`,
      nameClass: 'text-zinc-100',
      rocketClass: 'text-red-400/90',
    };
  }
  if (index === 6) {
    return {
      cardClass: `border border-white/14 bg-[#161822]/88 ${baseIdle}`,
      nameClass: 'text-zinc-100',
      rocketClass: 'text-red-400',
    };
  }
  return {
    cardClass: `border border-white/12 bg-[#151720]/88 ${baseIdle}`,
    nameClass: 'text-zinc-100',
    rocketClass: 'text-red-400/95',
  };
}

export const AirTitleScreen: React.FC<AirTitleScreenProps> = ({
  save,
  lang,
  selectedPlane,
  selectedMap,
  stats,
  toast,
  onSelectPlane,
  onBuyPlane,
  onTestDrivePlane,
  adTestDrivePending = false,
  onSelectMap,
  onSelectMode,
  onBuyMissiles,
  onFreeMissileReloadAd,
  adMissilePending = false,
  onUpgradeArmor,
  onOpenStore,
  onOpenAtlas,
  onStartRace,
  activeStep,
  onStepChange,
  onChangeLang,
  soundEnabled,
  musicEnabled,
  onToggleSound,
  onToggleMusic,
}) => {
  const [internalStep, setInternalStep] = useState<MenuStep>('planes');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const step = activeStep ?? internalStep;
  const setStep = (next: MenuStep) => {
    setInternalStep(next);
    onStepChange?.(next);
  };

  const ui = getUiStrings(lang);
  const numLocale = getNumberLocale(lang);
  const locSelectedPlane = getLocalizedPlane(selectedPlane, lang);
  const locSelectedMap = getLocalizedMap(selectedMap, lang);
  const totalStars = getTotalMissionStars(save);
  const activeModuleId = save.equippedModules?.[0] ?? null;
  const activeModuleCard = activeModuleId ? getCollectibleCardById(activeModuleId) : undefined;
  const activeModuleTxt = activeModuleCard ? getLocalizedCardText(activeModuleCard, lang) : null;
  const chapterMaps = MAPS;
  const selectedBadgeText = lang === 'en' ? 'ACTIVE' : 'ВЫБРАН';

  const isOwned = save.ownedPlanes.includes(selectedPlane.id);
  const armorLevel = save.armorLevels[selectedPlane.id] ?? 0;
  const armorCost = getArmorUpgradeCostFlys(selectedPlane.id, armorLevel);

  const stockCapForPlane = getMaxMissileStockForPlane(selectedPlane.id);
  const clampedStock =
    stockCapForPlane > 0 ? Math.min(stockCapForPlane, Math.max(0, save.missileStock)) : 0;
  const stockFull = stockCapForPlane > 0 && clampedStock >= stockCapForPlane;
  const missileBuyAddQty = Math.min(MISSILE_PACK_QTY, Math.max(0, stockCapForPlane - clampedStock));

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between"
      onClickCapture={(event) => {
        if (!soundEnabled) return;
        const target = event.target as Element | null;
        const button = target?.closest('button,[role="button"]');
        if (!button) return;
        const cue = button.getAttribute('data-ui-sound');
        if (cue === 'none') return;
        playInterfaceSound(
          cue === 'navigate' ||
            cue === 'select' ||
            cue === 'selectPlane' ||
            cue === 'selectMap' ||
            cue === 'confirm'
            ? cue
            : 'click'
        );
      }}
    >
      {/* TOP BAR: Clean Top-Right Settings only (Stars moved down next to Handling!) */}
      <div className="pointer-events-none relative z-30 flex items-center justify-end gap-4 px-4 pt-3.5 sm:px-6 sm:pt-4">
        {/* Neutral Obsidian Settings Button & Popover */}
        <div className="pointer-events-auto relative">
          <button
            type="button"
            data-settings-btn="true"
            aria-label={ui.settings}
            onClick={() => setSettingsOpen((prev) => !prev)}
            className={`cockpit-bar font-racing relative flex h-10 cursor-pointer items-center gap-2 rounded-xl border px-4 text-xs font-bold uppercase tracking-[0.07em] transition duration-150 ${
              settingsOpen
                ? 'border-orange-400/50 bg-orange-500/[0.14] text-white shadow-[0_4px_18px_rgba(0,0,0,0.48)]'
                : 'border-white/14 text-zinc-200 hover:border-white/30 hover:text-white'
            }`}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 right-3 h-[1px] w-10 bg-gradient-to-r from-transparent via-white/35 to-transparent"
            />
            {settingsOpen ? (
              <X className="h-4 w-4 text-orange-400" />
            ) : (
              <Settings className="h-4 w-4 text-zinc-300" />
            )}
            <span className="hidden sm:inline">{ui.settings}</span>
          </button>

          {settingsOpen && (
            <div
              data-hangar-settings-panel="true"
              className="cockpit-shell absolute top-12 right-0 z-40 w-72 rounded-2xl border border-white/16 p-3.5 shadow-[0_18px_46px_rgba(0,0,0,0.75)]"
            >
              <div className="pointer-events-none absolute top-0 right-6 left-6 h-[1px] bg-gradient-to-r from-transparent via-white/35 to-transparent" />

              <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2">
                <span className="font-racing text-xs font-bold uppercase tracking-[0.1em] text-white">
                  {ui.settings}
                </span>
                <span className="text-[10px] font-semibold tracking-[0.05em] text-zinc-400">
                  {lang === 'en' ? 'Audio & Language' : 'Звук и язык'}
                </span>
              </div>

              {/* Sound (SFX & Engine) Toggle */}
              <div className="mb-2 flex items-center justify-between rounded-xl border border-white/10 bg-[#14161f]/92 px-3 py-2 text-xs font-semibold text-zinc-100">
                <span className="flex items-center gap-2">
                  {soundEnabled ? (
                    <Volume2 className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-rose-400" />
                  )}
                  <span className="font-racing tracking-[0.03em]">{ui.sound}</span>
                </span>
                <div className="flex items-center gap-1 rounded-lg bg-[#0b0d13] p-0.5">
                  <button
                    type="button"
                    data-sound-on="true"
                    onClick={() => onToggleSound(true)}
                    className={`font-mono-num cursor-pointer rounded-md px-2.5 py-0.5 text-[11px] font-bold transition ${
                      soundEnabled
                        ? 'bg-emerald-500 text-[#05180f] shadow-[0_0_10px_rgba(16,185,129,0.4)]'
                        : 'text-zinc-500 hover:text-white'
                    }`}
                  >
                    {ui.soundOn}
                  </button>
                  <button
                    type="button"
                    data-sound-off="true"
                    onClick={() => onToggleSound(false)}
                    className={`font-mono-num cursor-pointer rounded-md px-2.5 py-0.5 text-[11px] font-bold transition ${
                      !soundEnabled
                        ? 'bg-rose-500 text-white shadow-[0_0_10px_rgba(244,63,94,0.35)]'
                        : 'text-zinc-500 hover:text-white'
                    }`}
                  >
                    {ui.soundOff}
                  </button>
                </div>
              </div>

              {/* Language Switcher: RU / EN */}
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#14161f]/92 px-3 py-2 text-xs font-semibold text-zinc-100">
                <span className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-zinc-300" />
                  <span className="font-racing tracking-[0.03em]">{ui.language}</span>
                </span>
                <div className="flex items-center gap-1 rounded-lg bg-[#0b0d13] p-0.5">
                  <button
                    type="button"
                    data-lang-ru="true"
                    onClick={() => onChangeLang('ru')}
                    className={`font-mono-num cursor-pointer rounded-md px-2.5 py-0.5 text-[11px] font-bold transition ${
                      lang === 'ru'
                        ? 'bg-orange-500 text-white shadow-[0_0_10px_rgba(249,115,22,0.45)]'
                        : 'text-zinc-500 hover:text-white'
                    }`}
                  >
                    RU
                  </button>
                  <button
                    type="button"
                    data-lang-en="true"
                    onClick={() => onChangeLang('en')}
                    className={`font-mono-num cursor-pointer rounded-md px-2.5 py-0.5 text-[11px] font-bold transition ${
                      lang === 'en'
                        ? 'bg-orange-500 text-white shadow-[0_0_10px_rgba(249,115,22,0.45)]'
                        : 'text-zinc-500 hover:text-white'
                    }`}
                  >
                    EN
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Transient Feedback Toast */}
      {toast && (
        <div className="cockpit-bar pointer-events-none mx-auto mt-2 rounded-xl border border-[#f5c249]/55 px-4 py-1.5 text-xs font-bold text-[#fde68a] shadow-xl">
          {toast}
        </div>
      )}

      {/* ===================================================================== */}
      {/* STEP 2 OVERLAY: 10 ORBITAL MISSION TRACKS                             */}
      {/* ===================================================================== */}
      {step === 'maps' ? (
        <div className="hud-grid-bg pointer-events-auto fixed inset-0 z-20 flex flex-col justify-center bg-gradient-to-b from-[#070911]/92 via-[#090d18]/88 to-[#06080f]/94 px-4 pt-16 pb-5 sm:px-6">
          <div className="mx-auto flex w-full max-w-[1380px] flex-col">
            {/* INTEGRATED COCKPIT COMMAND HEADER: Title + 3D Segmented Mode Switch + Launch CTA */}
            <div className="relative mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/14 border-b-[3px] border-b-[#05070c] bg-gradient-to-b from-[#171d2c]/95 via-[#101420]/95 to-[#0b0e17]/95 px-3.5 py-2.5 shadow-[0_10px_28px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.2)]">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-8 top-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-300/45 to-transparent"
              />
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  data-back-planes="true"
                  onClick={() => setStep('planes')}
                  className="font-racing flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-white/14 bg-white/[0.06] px-2.5 text-[11px] font-bold uppercase tracking-[0.06em] text-zinc-200 transition hover:border-white/30 hover:bg-white/[0.12] hover:text-white"
                >
                  <ChevronLeft className="h-3.5 w-3.5 text-zinc-300" />
                  <span>{ui.stepPlanes}</span>
                </button>
                <span className="h-5 w-1 rounded-full bg-gradient-to-b from-[#38bdf8] to-[#f05a28] shadow-[0_0_10px_rgba(56,189,248,0.55)]" />
                <h2 className="font-racing text-base font-extrabold uppercase tracking-[0.09em] text-white sm:text-lg">
                  {ui.selectTrackTitle}
                </h2>
              </div>

              {/* Compact Tactile 3D Segmented Mode Toggle */}
              <div className="flex items-center gap-1 rounded-lg border border-white/12 bg-[#070a12]/90 p-1 shadow-[inset_0_2px_6px_rgba(0,0,0,0.75)]">
                {(['missions', 'free_flight'] as GameMode[]).map((modeId) => {
                  const meta = GAME_MODE_META[modeId];
                  const activeMode = (save.selectedMode ?? 'missions') === modeId;
                  const en = lang === 'en';
                  const activeClass =
                    modeId === 'free_flight'
                      ? 'border border-amber-400/85 bg-gradient-to-b from-[#342713] via-[#22190c] to-[#161008] text-amber-100 shadow-[0_0_16px_rgba(245,158,11,0.34),inset_0_1px_0_rgba(255,255,255,0.28),inset_0_-2px_0_rgba(0,0,0,0.5)]'
                      : 'border border-blue-500/85 bg-gradient-to-b from-[#252e45] via-[#181f30] to-[#111624] text-white shadow-[0_0_14px_rgba(37,99,235,0.36),inset_0_1px_0_rgba(255,255,255,0.28),inset_0_-2px_0_rgba(0,0,0,0.5)]';
                  return (
                    <button
                      key={modeId}
                      type="button"
                      data-game-mode={modeId}
                      data-game-mode-active={activeMode ? 'true' : 'false'}
                      onClick={() => onSelectMode(modeId)}
                      className={`font-racing flex h-8 cursor-pointer items-center gap-2 rounded-md px-3.5 text-[11px] font-extrabold uppercase tracking-[0.07em] sm:text-xs ${
                        activeMode
                          ? activeClass
                          : 'border border-transparent text-zinc-400 hover:bg-white/6 hover:text-zinc-100'
                      }`}
                    >
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{
                          backgroundColor: activeMode ? meta.accentHex : 'rgba(148,163,184,0.45)',
                          boxShadow: activeMode ? `0 0 8px ${meta.accentHex}` : 'none',
                        }}
                      />
                      <span>{en ? meta.titleEn : meta.titleRu}</span>
                    </button>
                  );
                })}
              </div>

              {(save.selectedMode ?? 'missions') === 'free_flight' ? (() => {
                const farmRemMs = getCoinFarmCooldownRemainingMs(save);
                const farmLocked = farmRemMs > 0;
                return (
                  <button
                    type="button"
                    data-start-race="true"
                    data-free-flight-launch="true"
                    data-coin-farm-cooldown={farmLocked ? 'true' : 'false'}
                    disabled={farmLocked}
                    onClick={() => {
                      if (farmLocked) return;
                      if (!isOwned) onSelectPlane(save.selectedPlaneId);
                      onStartRace();
                    }}
                    className={`font-racing relative flex h-9 items-center gap-1.5 overflow-hidden rounded-lg px-5 text-xs font-extrabold uppercase tracking-[0.08em] transition ${
                      farmLocked
                        ? 'cursor-not-allowed border border-slate-500/45 bg-slate-800/85 text-slate-300'
                        : 'cta-fly-orange cursor-pointer border border-[#ffab73]/80 border-b-[3px] border-b-[#9a2e08] text-white shadow-[0_6px_18px_rgba(240,90,40,0.42)] active:translate-y-[1px]'
                    }`}
                  >
                    {farmLocked ? (
                      <>
                        <Clock className="h-3.5 w-3.5 shrink-0 text-amber-300/80" />
                        <span>
                          {lang === 'en'
                            ? `IN ${formatCoinFarmCooldown(farmRemMs, lang)}`
                            : `ЧЕРЕЗ ${formatCoinFarmCooldown(farmRemMs, lang)}`}
                        </span>
                      </>
                    ) : (
                      <>
                        <span>{lang === 'en' ? 'FLY' : 'В ПОЛЁТ'}</span>
                        <ChevronRight className="h-4 w-4 stroke-[2.6]" />
                      </>
                    )}
                  </button>
                );
              })() : (
                <button
                  type="button"
                  data-next-tuning="true"
                  onClick={() => {
                    if (!isOwned) onSelectPlane(save.selectedPlaneId);
                    setStep('tuning');
                  }}
                  className="cta-fly-orange font-racing relative flex h-9 cursor-pointer items-center gap-1.5 overflow-hidden rounded-lg border border-[#ffab73]/80 border-b-[3px] border-b-[#9a2e08] px-4 text-xs font-extrabold uppercase tracking-[0.08em] text-white shadow-[0_6px_18px_rgba(240,90,40,0.38)] transition active:translate-y-[1px]"
                >
                  <span>{ui.nextTuning}</span>
                  <ChevronRight className="h-4 w-4 stroke-[2.6]" />
                </button>
              )}
            </div>

            {/* Subtle single-line cockpit briefing for active mode */}
            <div className="mb-3 flex items-center justify-between px-1 text-[11px] font-medium text-slate-300/85">
              <span>
                {(save.selectedMode ?? 'missions') === 'free_flight' ? (() => {
                  const farmRemMs = getCoinFarmCooldownRemainingMs(save);
                  if (farmRemMs > 0) {
                    return lang === 'en'
                      ? `Daily Coin Farm used · all 10 maps reset in ${formatCoinFarmCooldown(farmRemMs, lang)}.`
                      : `Дневной фарм использован · все 10 карт откроются через ${formatCoinFarmCooldown(farmRemMs, lang)}.`;
                  }
                  return lang === 'en'
                    ? 'Once per 24h on any single map — harvest golden Flys among meteorites (+2 Flys per coin).'
                    : '1 раз в сутки на любой одной карте — собирай Flys среди метеоритов (+2 Flys за монету).';
                })()
                  : lang === 'en'
                  ? 'Select a sector contract to earn stars and Flys for your hangar.'
                  : 'Выбери контракт сектора — зарабатывай звёзды и Flys для ангара.'}
              </span>
              <span className="font-mono-num hidden text-[10px] font-bold uppercase tracking-[0.1em] text-cyan-300/75 sm:inline">
                {selectedMap.index}/10 · {getLocalizedMap(selectedMap, lang).name}
              </span>
            </div>

            {/* FULL-BLEED ARMORED 3D MISSION CARDS (Zero website footers, zero white bottom bar!) */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {chapterMaps.map((map) => {
                const active = map.id === selectedMap.id;
                const unlocked = isMapUnlocked(save, map.id);
                const missionDone = Boolean(save.completedMissions?.[map.id]);
                const mapStarCount = save.mapStars?.[map.id] ?? 0;
                const artSrc = getMapCardArt(map);
                const locMap = getLocalizedMap(map, lang);
                const contract = getMissionContractByMapId(map.id);
                const locContract = getLocalizedMissionContract(contract, lang);
                const isFreeMode = (save.selectedMode ?? 'missions') === 'free_flight';
                const farmCfg = getCoinFarmConfigByMapId(map.id);
                const farmLockedToday = isFreeMode && getCoinFarmCooldownRemainingMs(save) > 0;
                const farmedThisMapToday = farmLockedToday && save.lastCoinFarmMapId === map.id;

                return (
                  <div key={map.id} className="relative">
                    <button
                      type="button"
                      data-map-card={map.id}
                      data-ui-sound="none"
                      data-map-owned={unlocked ? 'true' : 'false'}
                      data-map-done={missionDone ? 'true' : 'false'}
                      onClick={() => onSelectMap(map.id)}
                      className={`group relative flex aspect-[16/10] w-full cursor-pointer overflow-hidden rounded-xl text-left transition duration-200 active:translate-y-[1px] ${
                        !unlocked
                          ? 'border border-white/14 border-b-[4px] border-b-[#05060b] bg-[#0b0d14] opacity-76 shadow-[0_10px_22px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.12)] hover:-translate-y-0.5 hover:border-white/30 hover:opacity-95'
                          : active
                          ? 'z-20 scale-[1.035] -translate-y-1 border-[1.5px] border-amber-300/90 border-b-[4px] border-b-amber-500/80 bg-[#0b0f19] shadow-[0_0_24px_rgba(251,191,36,0.28),0_16px_30px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(255,255,255,0.45)]'
                          : missionDone
                          ? 'border border-emerald-400/42 border-b-[4px] border-b-[#051a12] bg-[#0b1216] opacity-94 shadow-[0_10px_22px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(167,243,208,0.22)] hover:-translate-y-1 hover:border-emerald-300/75 hover:opacity-100'
                          : 'border border-white/20 border-b-[4px] border-b-[#06080f] bg-[#0d1019] opacity-92 shadow-[0_10px_22px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.2)] hover:-translate-y-1 hover:border-cyan-300/60 hover:opacity-100 hover:shadow-[0_14px_28px_rgba(0,0,0,0.8),0_0_16px_rgba(56,189,248,0.18)]'
                      }`}
                    >
                      {/* Full-bleed artwork */}
                      <img
                        src={artSrc}
                        alt={locMap.name}
                        className={`h-full w-full object-cover transition duration-300 ${
                          unlocked
                            ? 'group-hover:scale-105 contrast-[1.06] saturate-[1.1]'
                            : 'grayscale-[0.42] brightness-[0.68]'
                        }`}
                      />

                      {/* Specular bevel rim & cinematic dark HUD vignette */}
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060911]/94 via-[#080c16]/18 to-black/38" />
                      <div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/35 to-transparent" />

                      {/* Crisp tactical corner brackets on active card (replaces plain white bottom strip!) */}
                      {active && unlocked && (
                        <>
                          <span className="pointer-events-none absolute top-0.5 left-0.5 h-2.5 w-2.5 border-t-2 border-l-2 border-amber-300" />
                          <span className="pointer-events-none absolute top-0.5 right-0.5 h-2.5 w-2.5 border-t-2 border-r-2 border-amber-300" />
                          <span className="pointer-events-none absolute bottom-0.5 left-0.5 h-2.5 w-2.5 border-b-2 border-l-2 border-amber-300" />
                          <span className="pointer-events-none absolute bottom-0.5 right-0.5 h-2.5 w-2.5 border-b-2 border-r-2 border-amber-300" />
                        </>
                      )}

                      {/* Top row floating chips */}
                      <span
                        className="font-mono-num absolute top-2.5 left-2.5 rounded-sm border border-white/15 bg-black/72 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-[0.06em] backdrop-blur-sm"
                        style={{ color: isFreeMode ? '#fbbf24' : contract.accentHex }}
                      >
                        {isFreeMode
                          ? formatCoinFarmDuration(farmCfg.durationMin, lang)
                          : locContract.badge}
                      </span>

                      {mapStarCount > 0 ? (
                        <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-0.5 rounded-sm border border-amber-400/50 bg-[#0b0e16]/88 px-1.5 py-0.5 backdrop-blur-sm">
                          {[1, 2, 3].map((s) => (
                            <Star
                              key={s}
                              className={`h-2.5 w-2.5 ${
                                s <= mapStarCount
                                  ? 'fill-[#fde047] text-[#fde047]'
                                  : 'text-white/20'
                              }`}
                            />
                          ))}
                        </span>
                      ) : (
                        <span
                          className={`font-mono-num absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.05em] backdrop-blur-sm ${
                            !unlocked
                              ? 'border border-amber-400/35 bg-black/75 text-amber-300'
                              : active
                              ? 'bg-amber-300 text-[#0b0e16] shadow-[0_0_12px_rgba(251,191,36,0.55)]'
                              : 'border border-white/14 bg-[#0b0e16]/82 text-zinc-200'
                          }`}
                        >
                          {!unlocked ? (
                            <Lock className="h-2.5 w-2.5" />
                          ) : active ? (
                            selectedBadgeText
                          ) : (
                            ui.freeBadge
                          )}
                        </span>
                      )}

                      {/* Locked center requirement badge (League stars OR 24h Coin Farm cooldown) */}
                      {!unlocked ? (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/22">
                          <span className="font-mono-num inline-flex items-center gap-1 rounded-md border border-[#fde047]/60 bg-[#0b0e16]/94 px-2.5 py-1 text-[11px] font-extrabold text-[#fde047] shadow-[0_0_14px_rgba(253,224,71,0.22)]">
                            <Star className="h-3 w-3 fill-[#fde047] text-[#fde047]" />
                            <span>{getRequiredStarsForMapLeague(map.index)}</span>
                          </span>
                        </div>
                      ) : farmLockedToday ? (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/48">
                          <span className="font-mono-num inline-flex items-center gap-1 rounded-md border border-slate-400/50 bg-[#0b0e16]/92 px-2 py-0.5 text-[10px] font-bold text-slate-200">
                            <Lock className="h-3 w-3 text-amber-300/80" />
                            <span>
                              {farmedThisMapToday
                                ? lang === 'en'
                                  ? 'DONE TODAY'
                                  : 'СЕГОДНЯ'
                                : '24H'}
                            </span>
                          </span>
                        </div>
                      ) : null}

                      {/* Sleek translucent lower HUD plate OVER the artwork */}
                      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-0.5 border-t border-white/10 bg-[#070a12]/78 px-2.5 py-1.5 backdrop-blur-[3px]">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-racing truncate text-[12px] font-extrabold uppercase tracking-[0.03em] text-white drop-shadow">
                            <span className="mr-1 text-amber-300/90">{map.index}.</span>
                            {locMap.name}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[9.5px]">
                          {isFreeMode ? (
                            <span className="font-mono-num inline-flex items-center gap-1 font-extrabold text-amber-300">
                              <FlysCoin size="xs" />
                              <span>
                                {lang === 'en'
                                  ? `up to ${farmCfg.maxFlys.toLocaleString(numLocale)}`
                                  : `до ${farmCfg.maxFlys.toLocaleString(numLocale)}`}
                              </span>
                            </span>
                          ) : (
                            <span className="truncate font-medium text-cyan-200/82">
                              {locContract.title}
                            </span>
                          )}
                          {!isFreeMode && (
                            <span className="font-mono-num shrink-0 font-semibold text-slate-400">
                              {lang === 'en'
                                ? map.durationLabel.replace('сек', 's')
                                : map.durationLabel}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* OPEN SKY VIEWPORT — 100% UNOBSTRUCTED 3D SPACECRAFT SHOWCASE */}
          <div className="flex-1" />

          {/* ================================================================= */}
          {/* STEP 1 FLOATING OBSIDIAN-GLASS DOCK: STARFIGHTER HANGAR           */}
          {/* ================================================================= */}
          {step === 'planes' && (
            <section className="cockpit-shell pointer-events-auto relative z-20 mx-3 mb-3 rounded-2xl border border-white/14 sm:mx-5 sm:mb-4">
              <div className="pointer-events-none absolute top-0 left-8 h-[1px] w-28 bg-gradient-to-r from-transparent via-white/32 to-transparent" />
              <div className="mx-auto flex w-full max-w-[1420px] flex-col gap-2 px-4 py-3 sm:px-5">
                {/* Row 1: Clean Starfighter Name + Rounded Stat Bars + Currency + Primary CTA */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-4 sm:gap-5">
                    <div className="flex flex-col">
                      <h2 className="font-racing text-xl font-bold uppercase leading-none text-white sm:text-2xl">
                        {locSelectedPlane.name}
                      </h2>
                      <span className="mt-1 text-[11px] font-medium text-zinc-400">
                        {locSelectedPlane.tierLabel}
                      </span>
                    </div>

                    <div className="font-mono-num flex items-center gap-4 border-l border-white/12 pl-4 text-xs">
                      {/* Speed bar */}
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.05em] text-zinc-400">
                          {ui.speedLabel}{' '}
                          <strong className="text-white">{stats.boostSpeedKmh}</strong>
                        </span>
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.min(100, Math.round((stats.boostSpeedKmh / 1450) * 100))}%`,
                              background: 'linear-gradient(90deg, #ea580c 0%, #f97316 55%, #fbbf24 100%)',
                              boxShadow: '0 0 8px rgba(249, 115, 22, 0.45)',
                            }}
                          />
                        </div>
                      </div>

                      {/* Armor bar */}
                      <div className="hidden flex-col gap-1 sm:flex">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.05em] text-zinc-400">
                          {ui.armorLabel}{' '}
                          <strong className="text-sky-300">{stats.maxArmor}</strong>
                        </span>
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.min(100, Math.round((stats.maxArmor / 210) * 100))}%`,
                              background: 'linear-gradient(90deg, #0ea5e9 0%, #38bdf8 60%, #7dd3fc 100%)',
                              boxShadow: '0 0 8px rgba(56, 189, 248, 0.4)',
                            }}
                          />
                        </div>
                      </div>

                      {/* Handling bar */}
                      <div className="hidden flex-col gap-1 md:flex">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.05em] text-zinc-400">
                          {ui.handlingLabel}{' '}
                          <strong className="text-emerald-300">{selectedPlane.handling}</strong>
                        </span>
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.min(100, selectedPlane.handling)}%`,
                              background: 'linear-gradient(90deg, #059669 0%, #10b981 55%, #34d399 100%)',
                              boxShadow: '0 0 8px rgba(16, 185, 129, 0.4)',
                            }}
                          />
                        </div>
                      </div>

                      {/* Frameless Star Counter right beside Handling */}
                      <span
                        data-hangar-stars="true"
                        className="font-mono-num inline-flex items-center gap-1.5 border-l border-white/12 pl-4 text-sm font-extrabold text-[#fde047] select-none"
                      >
                        <Star className="h-4 w-4 fill-[#fde047] text-[#fde047] drop-shadow-[0_0_8px_rgba(253,224,71,0.5)]" />
                        <span>
                          {totalStars}/{MAX_TOTAL_STARS}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <CurrencyBalanceButton
                      amountText={save.flys.toLocaleString(numLocale)}
                      tooltip={ui.addFlysTooltip}
                      onClick={onOpenStore}
                    />

                    {isOwned ? (
                      <button
                        type="button"
                        data-next-maps="true"
                        onClick={() => setStep('maps')}
                        className="cta-fly-orange font-racing relative flex h-9 cursor-pointer items-center gap-2 overflow-hidden rounded-xl border border-[#ffab73]/75 px-5 text-xs font-extrabold uppercase tracking-[0.08em] text-white transition"
                      >
                        <span>{ui.nextMaps}</span>
                        <ChevronRight className="h-4 w-4 stroke-[2.6]" />
                      </button>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2.5">
                        <div
                          data-plane-locked-status="true"
                          className="locked-star-pulse font-racing relative flex h-10 items-center gap-2 rounded-xl border-[1.5px] px-4 text-xs font-extrabold uppercase tracking-[0.05em] text-amber-100"
                        >
                          <Lock className="h-3.5 w-3.5 shrink-0 text-amber-300/90" />
                          <span>
                            {lang === 'en' ? 'LOCKED · NEED' : 'ЗАКРЫТ · НУЖНО'}
                          </span>
                          <span className="font-mono-num inline-flex items-center gap-1 text-sm font-black text-[#fde047]">
                            <span>{getRequiredStarsForPlane(selectedPlane.id)}</span>
                            <Star className="locked-star-icon h-4 w-4 fill-[#fde047] text-[#fef08a]" />
                          </span>
                        </div>

                        {isTestDriveEligible(totalStars, save.ownedPlanes, selectedPlane.id) &&
                          onTestDrivePlane && (
                            <button
                              type="button"
                              data-test-drive-btn="true"
                              disabled={adTestDrivePending}
                              onClick={() => onTestDrivePlane(selectedPlane.id)}
                              className="font-racing relative flex h-10 cursor-pointer items-center gap-2 overflow-hidden rounded-xl border border-[#67f3d5]/90 bg-gradient-to-b from-[#34f5c5] via-[#06b6d4] to-[#0e7490] px-5 text-xs font-extrabold uppercase tracking-[0.07em] text-[#031922] shadow-[0_6px_0_#084c61,0_10px_28px_rgba(6,182,212,0.52),inset_0_2px_0_rgba(255,255,255,0.82)] transition duration-150 hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_2px_0_#084c61,0_4px_14px_rgba(6,182,212,0.45)] disabled:opacity-55"
                            >
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-x-1 top-0.5 h-[42%] rounded-t-lg bg-gradient-to-b from-white/45 to-transparent"
                              />
                              <Sparkles className="relative z-10 h-4 w-4 stroke-[2.5] text-[#02212c]" />
                              <span className="relative z-10">
                                {adTestDrivePending
                                  ? '...'
                                  : lang === 'en'
                                  ? 'TEST DRIVE · 1 AD'
                                  : 'ТЕСТ-ДРАЙВ · 1 ВИДЕО'}
                              </span>
                            </button>
                          )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Row 2: All 10 Starfighters in Neutral Obsidian Rounded Cards */}
                <div className="grid grid-cols-2 gap-2 pt-2.5 pb-1 sm:grid-cols-5 lg:grid-cols-10">
                  {PLANES.map((plane) => {
                    const owned = isPlaneUnlockedByMissions(save, plane.id);
                    const active = plane.id === selectedPlane.id;
                    const art = PLANE_CARD_ART[plane.id];
                    const theme = getPlaneCardSoftTheme(plane.index, active);
                    const locPlane = getLocalizedPlane(plane, lang);
                    const reqMissions = plane.unlockMissionsRequired ?? 0;

                    const glowWrapClass = active ? 'plane-active-white' : '';
                    return (
                      <div key={plane.id} className={`min-w-0 flex ${glowWrapClass}`}>
                        <button
                          type="button"
                          data-plane-card={plane.id}
                          data-ui-sound="selectPlane"
                          data-plane-tier={plane.index}
                          data-plane-owned={owned ? 'true' : 'false'}
                          data-plane-active={active ? 'true' : 'false'}
                          aria-pressed={active}
                          onClick={() => onSelectPlane(plane.id)}
                          className={`group relative flex w-full min-w-0 cursor-pointer flex-col overflow-hidden rounded-xl text-left transition duration-200 ${theme.cardClass}`}
                          data-gold-glow="0"
                        >
                          <div className="relative h-[54px] w-full overflow-hidden bg-[#0e1017] xl:h-[62px]">
                            <img
                              src={art.src}
                              alt={locPlane.name}
                              className={`h-full w-full object-cover object-center transition duration-300 group-hover:scale-105 ${
                                active
                                  ? 'brightness-110 saturate-115'
                                  : owned || plane.index >= 8
                                  ? 'brightness-95'
                                  : 'grayscale-[0.38] brightness-75'
                              }`}
                            />
                            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14161f]/75 via-transparent to-transparent" />
                            {!owned && (
                              <span className="font-mono-num absolute top-1.5 right-1.5 inline-flex items-center gap-0.5 rounded-md border border-[#fde047]/35 bg-[#12141c]/90 px-1.5 py-0.5 text-[9px] font-extrabold text-[#fde047]">
                                <Star className="h-2.5 w-2.5 fill-[#fde047] text-[#fde047]" />
                                <span>{getRequiredStarsForPlane(plane.id)}</span>
                              </span>
                            )}
                          </div>

                          <div className="px-2 py-1.5">
                            <div className="flex items-baseline justify-between gap-1">
                              <span
                                className={`font-racing truncate text-[11px] font-bold uppercase ${theme.nameClass}`}
                              >
                                {locPlane.name}
                              </span>
                            </div>
                            <div className="mt-0.5 flex items-center justify-between text-[9px] xl:text-[10px]">
                              <span
                                className={`font-mono-num truncate font-semibold ${
                                  active ? 'text-white' : 'text-zinc-400'
                                }`}
                              >
                                {plane.boostSpeedKmh} {ui.speedUnit}
                              </span>
                              {plane.hasMissiles ? (
                                <span
                                  data-rocket-badge="active"
                                  className={`font-mono-num inline-flex shrink-0 items-center gap-0.5 font-bold ${theme.rocketClass}`}
                                  title={
                                    plane.salvoSize === 2
                                      ? ui.salvoTwinTitle(plane.baseMissileCapacity)
                                      : ui.salvoSingleTitle(plane.baseMissileCapacity)
                                  }
                                >
                                  <Rocket className="h-2.5 w-2.5 xl:h-3 xl:w-3" />
                                  <span>{plane.baseMissileCapacity}</span>
                                </span>
                              ) : (
                                <span
                                  data-rocket-badge="locked"
                                  className="relative inline-flex shrink-0 items-center text-white/24"
                                  title={ui.noMissilesTitle}
                                >
                                  <Rocket className="h-3 w-3 xl:h-3.5 xl:w-3.5" />
                                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                                    <span className="h-[1.5px] w-3.5 -rotate-45 rounded-full bg-white/35" />
                                  </span>
                                </span>
                              )}
                            </div>
                          </div>

                          {active && (
                            <div className="mx-2.5 mb-1.5 h-[3px] rounded-full bg-gradient-to-r from-white/75 via-white to-white/75 shadow-[0_0_10px_rgba(255,255,255,0.65)]" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* ================================================================= */}
          {/* STEP 3 FLOATING OBSIDIAN-GLASS DOCK: PRE-FLIGHT TUNING            */}
          {/* ================================================================= */}
          {step === 'tuning' && (
            <section className="cockpit-shell pointer-events-auto relative z-20 mx-3 mb-3 rounded-2xl border border-white/14 sm:mx-5 sm:mb-4">
              <div className="pointer-events-none absolute top-0 left-8 h-[1px] w-28 bg-gradient-to-r from-transparent via-white/32 to-transparent" />
              <div className="mx-auto flex w-full max-w-[1420px] flex-col gap-3 px-4 py-3.5 sm:px-5">
                {/* Summary Row + Currency + Back + Sculpted AAA Launch CTA */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      data-back-maps="true"
                      onClick={() => setStep('maps')}
                      className="font-racing flex cursor-pointer items-center gap-1 rounded-xl border border-white/14 bg-white/[0.06] px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.06em] text-zinc-200 transition hover:border-white/30 hover:bg-white/[0.12] hover:text-white"
                    >
                      <ChevronLeft className="h-3.5 w-3.5 text-zinc-300" />
                      <span>{ui.backMaps}</span>
                    </button>

                    <div className="flex items-center gap-3">
                      <span className="font-racing inline-flex items-center gap-1.5 text-lg font-bold uppercase text-white">
                        <span>{locSelectedPlane.name}</span>
                        <AircraftHeaderIcon className="h-[17px] w-[17px] shrink-0 text-sky-300" />
                      </span>
                      <span aria-hidden="true" className="h-4 w-px bg-white/18" />
                      <span className="font-racing inline-flex items-center gap-1.5 text-lg font-bold uppercase text-white">
                        <span>{locSelectedMap.name}</span>
                        <PlanetHeaderIcon className="h-[18px] w-[18px] shrink-0 text-orange-300" />
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:pr-[15px]">
                    <CurrencyBalanceButton
                      amountText={save.flys.toLocaleString(numLocale)}
                      tooltip={ui.addFlysTooltip}
                      onClick={onOpenStore}
                    />

                    <button
                      type="button"
                      data-start="true"
                      onClick={onStartRace}
                      className="cta-fly-orange font-racing relative flex h-10 cursor-pointer items-center gap-2.5 overflow-hidden rounded-xl border border-[#ffab73]/75 px-7 text-sm font-extrabold uppercase tracking-[0.12em] text-white transition"
                    >
                      <LaunchJetIcon className="h-4 w-4 text-white" />
                      <span>{ui.flyBtn}</span>
                    </button>
                  </div>
                </div>

                {/* 3-Card Pre-Flight Tuning Grid: Armor + Missile Reserve (with Free Ad Reload) + Tactical Modules */}
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                  {/* 1. ARMOR PLATING UPGRADE */}
                  <div className="relative flex flex-col justify-between gap-2.5 rounded-xl border border-white/12 bg-[#14161f]/90 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sky-400/35 bg-sky-400/12">
                          <ArmorShieldIcon className="h-[22px] w-[22px]" />
                        </div>
                        <div>
                          <div className="flex items-baseline gap-2">
                            <span className="font-racing text-xs font-bold uppercase tracking-[0.05em] text-white">
                              {ui.hullArmorTitle}
                            </span>
                            <span className="font-mono-num text-xs font-bold text-sky-300">
                              {ui.armorUnits(stats.maxArmor)}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-400">{ui.armorDesc}</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        data-upgrade-armor="true"
                        disabled={armorLevel >= MAX_ARMOR_LEVEL}
                        onClick={onUpgradeArmor}
                        className="font-mono-num inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-sky-300/75 bg-gradient-to-b from-sky-400 via-sky-500 to-sky-700 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-[0_4px_14px_rgba(56,189,248,0.38),inset_0_1px_0_rgba(255,255,255,0.48)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:border-lime-300/90 disabled:from-[#65f97c] disabled:via-[#22c55e] disabled:to-[#15803d] disabled:text-[#032210] disabled:shadow-[0_4px_16px_rgba(74,222,128,0.46),inset_0_1px_0_rgba(255,255,255,0.7)]"
                      >
                        {armorLevel >= MAX_ARMOR_LEVEL ? (
                          <span>{ui.maxBadge}</span>
                        ) : (
                          <>
                            <span>+20 · {armorCost}</span>
                            <FlysCoin size="xs" />
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="grid flex-1 grid-cols-5 gap-1.5">
                        {Array.from({ length: MAX_ARMOR_LEVEL }).map((_, idx) => (
                          <div
                            key={idx}
                            className={`h-2 rounded-full transition-colors ${
                              idx < armorLevel
                                ? 'bg-gradient-to-r from-sky-400 to-cyan-300 shadow-[0_0_8px_rgba(56,189,248,0.5)]'
                                : 'bg-white/10'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="font-mono-num text-[10px] font-bold text-zinc-400">
                        {armorLevel}/{MAX_ARMOR_LEVEL}
                      </span>
                    </div>
                  </div>

                  {/* 2. MISSILE RESERVE STOCK */}
                  {stats.hasMissiles ? (
                    <div className="relative flex flex-col justify-between gap-2.5 rounded-xl border border-white/12 bg-[#14161f]/90 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-white/[0.05] text-red-500">
                            <Rocket className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="flex items-baseline gap-2">
                              <span className="font-racing text-xs font-bold uppercase tracking-[0.05em] text-white">
                                {ui.missileReserveTitle}
                              </span>
                              <span
                                data-missile-stock-counter="true"
                                className="font-mono-num text-xs font-bold text-red-400"
                              >
                                {clampedStock}/{stockCapForPlane}
                              </span>
                            </div>
                            <p className="text-[11px] text-zinc-400">
                              {ui.missileReserveSubtitle(
                                stockCapForPlane,
                                stats.salvoSize,
                                false
                              )}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          data-buy-missiles="true"
                          disabled={stockFull}
                          onClick={onBuyMissiles}
                          className="font-mono-num inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-sky-300/75 bg-gradient-to-b from-sky-400 via-sky-500 to-sky-700 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-[0_4px_14px_rgba(56,189,248,0.38),inset_0_1px_0_rgba(255,255,255,0.48)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:border-lime-300/90 disabled:from-[#65f97c] disabled:via-[#22c55e] disabled:to-[#15803d] disabled:text-[#032210] disabled:shadow-[0_4px_18px_rgba(74,222,128,0.5),inset_0_1px_0_rgba(255,255,255,0.72)]"
                        >
                          {stockFull ? (
                            <span>{ui.fullBadge}</span>
                          ) : (
                            <>
                              <span>
                                +{missileBuyAddQty} · {MISSILE_PACK_COST_FLYS}
                              </span>
                              <FlysCoin size="xs" />
                            </>
                          )}
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <div
                          data-missile-stock-bar="true"
                          className="flex flex-1 items-center gap-1.5"
                        >
                          {Array.from({ length: Math.max(1, stockCapForPlane) }).map((_, idx) => (
                            <div
                              key={idx}
                              data-missile-stock-seg={idx < clampedStock ? 'filled' : 'empty'}
                              className={`h-2 flex-1 rounded-full transition-colors ${
                                idx < clampedStock
                                  ? 'bg-gradient-to-r from-red-500 to-rose-400 shadow-[0_0_8px_rgba(239,68,68,0.5)]'
                                  : 'bg-white/10'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="font-mono-num text-[10px] font-bold text-zinc-400">
                          {ui.maxLabel} {stockCapForPlane}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-white/12 bg-[#14161f]/90 px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/25">
                          <Rocket className="h-5 w-5" />
                          <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                            <span className="h-[1.5px] w-6 -rotate-45 rounded-full bg-white/35" />
                          </span>
                        </div>
                        <div>
                          <div className="font-racing text-xs font-bold uppercase text-white/75">
                            {ui.missilesLockedTitle}
                          </div>
                          <p className="text-[11px] text-zinc-400">{ui.missilesLockedDesc}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 3. SINGLE ACTIVE TACTICAL MODULE CARD (No Slot 2!) */}
                  <div className="relative flex flex-col justify-between gap-2.5 rounded-xl border border-white/12 bg-[#14161f]/90 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        {activeModuleCard?.imageSrc ? (
                          <img
                            src={activeModuleCard.imageSrc}
                            alt={activeModuleTxt?.title ?? ''}
                            className="h-10 w-16 shrink-0 rounded-lg border border-white/20 object-cover shadow-[0_4px_14px_rgba(0,0,0,0.48)]"
                          />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-300/45 bg-gradient-to-b from-sky-500/25 via-sky-700/25 to-[#0b1324] shadow-[0_4px_12px_rgba(56,189,248,0.22),inset_0_1px_0_rgba(255,255,255,0.28)]">
                            <CombatModuleIcon className="h-6 w-6" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-baseline gap-2">
                            <span className="font-racing truncate text-xs font-bold uppercase tracking-[0.05em] text-white">
                              {activeModuleTxt
                                ? activeModuleTxt.title
                                : lang === 'en'
                                ? 'Combat Module'
                                : 'Боевой модуль'}
                            </span>
                            {activeModuleTxt && (
                              <span className="font-mono-num shrink-0 text-[10px] font-bold text-sky-300">
                                {activeModuleTxt.subtitle}
                              </span>
                            )}
                          </div>
                          <p className="truncate text-[11px] text-zinc-400">
                            {(() => {
                              const m = GAME_MODE_META[save.selectedMode ?? 'missions'];
                              return `${lang === 'en' ? 'Mode' : 'Режим'}: ${lang === 'en' ? m.titleEn : m.titleRu}`;
                            })()}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        data-open-modules="true"
                        onClick={() => onOpenAtlas?.('modules')}
                        className="font-racing inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-sky-300/75 bg-gradient-to-b from-sky-400 via-sky-500 to-sky-700 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-[0.04em] text-white shadow-[0_4px_14px_rgba(56,189,248,0.38),inset_0_1px_0_rgba(255,255,255,0.48)] transition hover:brightness-110 active:scale-[0.98]"
                      >
                        <span>
                          {activeModuleTxt
                            ? lang === 'en'
                              ? 'CHANGE'
                              : 'СМЕНИТЬ'
                            : lang === 'en'
                            ? 'SELECT'
                            : 'ВЫБРАТЬ'}
                        </span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenAtlas?.('modules')}
                      className={`flex w-full cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-semibold transition ${
                        activeModuleTxt
                          ? 'border-white/14 bg-white/[0.05] text-zinc-100 hover:border-sky-300/55 hover:bg-white/[0.08]'
                          : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:border-sky-300/40 hover:text-zinc-200'
                      }`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                      <span className="truncate">
                        {activeModuleTxt
                          ? activeModuleTxt.protects ?? activeModuleTxt.desc
                          : lang === 'en'
                          ? 'Buy & equip 1 combat module for shield or firepower'
                          : 'Купи и поставь 1 боевой модуль для щита или усиления'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
