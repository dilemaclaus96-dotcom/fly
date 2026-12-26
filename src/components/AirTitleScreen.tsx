import React, { useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Globe,
  Lock,
  Music,
  Play,
  Plus,
  Rocket,
  Settings,
  Shield,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getMapCardArt, PLANE_CARD_ART } from '../game/airAssets';
import { MapDef, MapId, MAPS, PlaneDef, PlaneId, PLANES } from '../game/airCatalog';
import {
  ComputedCombatStats,
  getArmorUpgradeCostFlys,
  getCompletedMissionCount,
  getMaxMissileStockForPlane,
  isMapUnlocked,
  isPlaneUnlockedByMissions,
  MAX_ARMOR_LEVEL,
  MAX_MISSILE_STOCK,
  MISSILE_PACK_COST_FLYS,
  MISSILE_PACK_QTY,
  PilotSave,
} from '../game/airEconomy';
import {
  AppLang,
  getLocalizedMap,
  getLocalizedMission,
  getLocalizedPlane,
  getNumberLocale,
  getUiStrings,
} from '../game/airI18n';
import { playInterfaceSound } from '../game/airAudio';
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
  onSelectMap: (id: MapId) => void;
  onBuyMissiles: () => void;
  onUpgradeArmor: () => void;
  onOpenStore: () => void;
  onStartRace: () => void;
  onChangeLang: (lang: AppLang) => void;
  soundEnabled: boolean;
  musicEnabled: boolean;
  onToggleSound: (enabled: boolean) => void;
  onToggleMusic: (enabled: boolean) => void;
}

function getDifficultyColorClass(index: number): string {
  if (index <= 2) return 'text-emerald-300 border-emerald-400/40 bg-[#18161e]/90';
  if (index <= 4) return 'text-sky-300 border-sky-400/40 bg-[#18161e]/90';
  if (index <= 6) return 'text-[#f5c249] border-[#f5c249]/45 bg-[#18161e]/90';
  if (index <= 8) return 'text-[#ff7b47] border-[#f05a28]/50 bg-[#18161e]/90';
  return 'text-rose-300 border-rose-400/50 bg-[#18161e]/90';
}

interface PlaneCardRarityTheme {
  cardClass: string;
  topBarClass: string;
  nameClass: string;
  rocketClass: string;
}

function getPlaneCardRarityTheme(index: number, active: boolean): PlaneCardRarityTheme {
  const activeRing = active
    ? ' relative z-20 scale-[1.09] -translate-y-1.5 !border-2 !border-sky-300 shadow-[inset_0_0_10px_rgba(56,189,248,0.28),0_0_16px_rgba(56,189,248,0.22)]'
    : ' opacity-[0.88] hover:opacity-100 hover:-translate-y-0.5';

  if (index <= 2) {
    return {
      cardClass: active
        ? 'border-sky-300 bg-[#202c3b]' + activeRing
        : 'border-[#f5ede0]/16 bg-[#1f1d27] hover:border-[#f5ede0]/40' + activeRing,
      topBarClass: active ? 'bg-sky-300' : 'bg-transparent',
      nameClass: active ? 'text-white' : 'text-[#f6f3ee]',
      rocketClass: 'text-white/25',
    };
  }
  if (index === 3) {
    return {
      cardClass:
        'border-sky-400/45 bg-gradient-to-b from-[#1e2734] to-[#1a1922] hover:border-sky-300/80' +
        activeRing,
      topBarClass: active ? 'bg-sky-300' : 'bg-sky-400/85',
      nameClass: active ? 'text-white' : 'text-[#f6f3ee]',
      rocketClass: 'text-sky-400',
    };
  }
  if (index === 4) {
    return {
      cardClass:
        'border-cyan-400/55 bg-gradient-to-b from-[#1b2b36] to-[#1a1a23] hover:border-cyan-300/90' +
        activeRing,
      topBarClass: active ? 'bg-sky-300' : 'bg-cyan-400/90',
      nameClass: active ? 'text-white' : 'text-cyan-50',
      rocketClass: 'text-cyan-300',
    };
  }
  if (index === 5) {
    return {
      cardClass:
        'border-blue-400/60 bg-gradient-to-b from-[#202a42] to-[#1a1a24] hover:border-blue-300' +
        activeRing,
      topBarClass: active ? 'bg-sky-300' : 'bg-blue-400',
      nameClass: active ? 'text-white' : 'text-blue-50',
      rocketClass: 'text-sky-300',
    };
  }
  if (index === 6) {
    return {
      cardClass:
        'border-orange-500/70 bg-gradient-to-b from-[#2f201c] to-[#1c1a22] hover:border-orange-400' +
        activeRing,
      topBarClass: active ? 'bg-sky-300' : 'bg-gradient-to-r from-rose-500 via-orange-400 to-rose-500',
      nameClass: active ? 'text-white' : 'text-orange-50',
      rocketClass: 'text-orange-400',
    };
  }
  if (index === 7) {
    return {
      cardClass:
        'border-sky-300/60 bg-gradient-to-b from-[#252c39] to-[#1a1c24] hover:border-sky-200' +
        activeRing,
      topBarClass: active ? 'bg-sky-300' : 'bg-gradient-to-r from-slate-400 via-sky-300 to-slate-400',
      nameClass: active ? 'text-white' : 'text-sky-50',
      rocketClass: 'text-sky-300',
    };
  }
  if (index === 8) {
    return {
      cardClass:
        'border-[#eab308]/85 bg-gradient-to-b from-[#221f1c] to-[#18181e] hover:border-[#facc15]' +
        activeRing,
      topBarClass: active
        ? 'bg-sky-300'
        : 'bg-gradient-to-r from-[#ca8a04] via-[#facc15] to-[#ca8a04]',
      nameClass: active ? 'text-white' : 'text-[#fde68a]',
      rocketClass: 'text-[#facc15]',
    };
  }
  if (index === 9) {
    return {
      cardClass:
        'border-[#facc15] bg-gradient-to-b from-[#262118] to-[#19181d] hover:border-[#fef08a]' +
        activeRing,
      topBarClass: active
        ? 'bg-sky-300'
        : 'bg-gradient-to-r from-[#f59e0b] via-[#fde047] to-[#f59e0b]',
      nameClass: active ? 'text-white' : 'text-[#fef08a]',
      rocketClass: 'text-[#fde047]',
    };
  }
  return {
    cardClass:
      'border-2 border-[#fef08a] bg-gradient-to-b from-[#2d2414] to-[#1a1714] hover:border-[#ffffff]' +
      activeRing,
    topBarClass: active
      ? 'bg-sky-300'
      : 'bg-gradient-to-r from-[#f59e0b] via-[#fef9c3] to-[#f59e0b]',
    nameClass: active ? 'text-white' : 'text-[#fefce8]',
    rocketClass: 'text-[#fef9c3]',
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
  onSelectMap,
  onBuyMissiles,
  onUpgradeArmor,
  onOpenStore,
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
  const [activeChapter, setActiveChapter] = useState<1 | 2 | 3>(selectedMap.chapter);

  const step = activeStep ?? internalStep;
  const setStep = (next: MenuStep) => {
    setInternalStep(next);
    onStepChange?.(next);
  };

  const ui = getUiStrings(lang);
  const numLocale = getNumberLocale(lang);
  const locSelectedPlane = getLocalizedPlane(selectedPlane, lang);
  const locSelectedMap = getLocalizedMap(selectedMap, lang);
  const completedMissionsCount = getCompletedMissionCount(save);
  const chapterMaps = MAPS.filter((m) => m.chapter === activeChapter);

  const isOwned = save.ownedPlanes.includes(selectedPlane.id);
  const armorLevel = save.armorLevels[selectedPlane.id] ?? 0;
  const armorCost = getArmorUpgradeCostFlys(selectedPlane.id, armorLevel);

  const stockCapForPlane = getMaxMissileStockForPlane(selectedPlane.id);
  const clampedStock =
    stockCapForPlane > 0 ? Math.min(stockCapForPlane, Math.max(0, save.missileStock)) : 0;
  const stockFull = stockCapForPlane > 0 && clampedStock >= stockCapForPlane;

  const stepsMeta: { id: MenuStep; num: string; label: string }[] = [
    { id: 'planes', num: '1', label: ui.stepPlanes },
    { id: 'maps', num: '2', label: ui.stepMaps },
    { id: 'tuning', num: '3', label: ui.stepTuning },
  ];

  const handleStepJump = (target: MenuStep) => {
    if (target !== 'planes' && !isOwned) return;
    setStep(target);
  };

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between"
      onClickCapture={(event) => {
        if (!soundEnabled) return;
        const target = event.target as Element | null;
        const button = target?.closest('button,[role="button"]');
        if (!button) return;
        const cue = button.getAttribute('data-ui-sound');
        playInterfaceSound(cue === 'navigate' || cue === 'select' || cue === 'confirm' ? cue : 'click');
      }}
    >
      {/* MINIMAL FLOATING TOP CHROME — Step Breadcrumb + Hangar Settings */}
      <div className="pointer-events-none relative z-30 flex items-start justify-between px-4 pt-3.5 sm:px-6 sm:pt-4">
        <nav
          aria-label={ui.stepsAria}
          className="hud-chamfer-sm pointer-events-auto flex items-center gap-1 border border-white/15 bg-[#0d111a]/92 p-1 shadow-xl"
        >
          {stepsMeta.map((item, idx) => {
            const active = step === item.id;
            const locked = item.id !== 'planes' && !isOwned;
            return (
              <React.Fragment key={item.id}>
                <button
                  type="button"
                  data-step={item.id}
                  disabled={locked}
                  onClick={() => handleStepJump(item.id)}
                  className={`hud-chamfer-sm flex cursor-pointer items-center gap-1.5 px-3 py-1 text-xs font-bold uppercase tracking-[0.06em] transition disabled:cursor-not-allowed disabled:opacity-35 ${
                    active
                      ? 'bg-[#222836] text-[#f6f3ee] shadow-[inset_0_-2px_0_#f05a28]'
                      : 'text-[#9aa3b2] hover:text-[#f6f3ee]'
                  }`}
                >
                  <span
                    className={`font-mono-num text-[11px] font-bold ${
                      active ? 'text-[#f05a28]' : 'text-[#6e7787]'
                    }`}
                  >
                    0{item.num}
                  </span>
                  <span>{item.label}</span>
                </button>
                {idx < stepsMeta.length - 1 && (
                  <ChevronRight className="h-3 w-3 text-white/20" aria-hidden="true" />
                )}
              </React.Fragment>
            );
          })}
        </nav>

        {/* Hangar-Only Settings Button & Popover */}
        <div className="pointer-events-auto relative">
          <button
            type="button"
            data-settings-btn="true"
            aria-label={ui.settings}
            onClick={() => setSettingsOpen((prev) => !prev)}
            className={`btn-chamfer flex h-9 cursor-pointer items-center gap-2 border px-3 text-xs font-bold uppercase tracking-[0.07em] shadow-xl transition ${
              settingsOpen
                ? 'border-[#f05a28] bg-[#222836] text-[#f6f3ee]'
                : 'border-white/15 bg-[#0d111a]/92 text-[#cbd5e1] hover:border-white/35 hover:text-white'
            }`}
          >
            {settingsOpen ? <X className="h-4 w-4" /> : <Settings className="h-4 w-4" />}
            <span className="hidden sm:inline">{ui.settings}</span>
          </button>

          {settingsOpen && (
            <div
              data-hangar-settings-panel="true"
              className="hud-chamfer absolute top-11 right-0 z-40 w-68 border border-white/18 bg-[#121621]/96 p-3.5 shadow-2xl"
            >
              <div className="mb-3 flex items-center justify-between border-b border-[#f5ede0]/10 pb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#a9a4b3]">
                <span>{ui.settings}</span>
                <span className="font-mono-num text-[10px] text-sky-400">HANGAR</span>
              </div>

              {/* Sound (SFX & Engine) Toggle */}
              <div className="hud-chamfer-sm mb-2 flex items-center justify-between border border-[#f5ede0]/12 bg-[#202330] px-3 py-2 text-xs font-semibold text-[#f6f3ee]">
                <span className="flex items-center gap-2">
                  {soundEnabled ? (
                    <Volume2 className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-rose-400" />
                  )}
                  <span>{ui.sound}</span>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    data-sound-on="true"
                    onClick={() => onToggleSound(true)}
                    className={`hud-chamfer-sm font-mono-num cursor-pointer px-2 py-0.5 text-[11px] font-bold transition ${
                      soundEnabled
                        ? 'bg-emerald-500 text-[#07150e]'
                        : 'bg-[#121621] text-[#9aa3b2] hover:text-white'
                    }`}
                  >
                    {ui.soundOn}
                  </button>
                  <button
                    type="button"
                    data-sound-off="true"
                    onClick={() => onToggleSound(false)}
                    className={`hud-chamfer-sm font-mono-num cursor-pointer px-2 py-0.5 text-[11px] font-bold transition ${
                      !soundEnabled
                        ? 'bg-rose-500 text-white'
                        : 'bg-[#121621] text-[#9aa3b2] hover:text-white'
                    }`}
                  >
                    {ui.soundOff}
                  </button>
                </div>
              </div>

              {/* Music Toggle */}
              <div className="hud-chamfer-sm mb-2 flex items-center justify-between border border-[#f5ede0]/12 bg-[#202330] px-3 py-2 text-xs font-semibold text-[#f6f3ee]">
                <span className="flex items-center gap-2">
                  <Music className={`h-4 w-4 ${musicEnabled ? 'text-[#f5c249]' : 'text-[#6e7787]'}`} />
                  <span>{ui.music}</span>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    data-music-on="true"
                    onClick={() => onToggleMusic(true)}
                    className={`hud-chamfer-sm font-mono-num cursor-pointer px-2 py-0.5 text-[11px] font-bold transition ${
                      musicEnabled
                        ? 'bg-emerald-500 text-[#07150e]'
                        : 'bg-[#121621] text-[#9aa3b2] hover:text-white'
                    }`}
                  >
                    {ui.soundOn}
                  </button>
                  <button
                    type="button"
                    data-music-off="true"
                    onClick={() => onToggleMusic(false)}
                    className={`hud-chamfer-sm font-mono-num cursor-pointer px-2 py-0.5 text-[11px] font-bold transition ${
                      !musicEnabled
                        ? 'bg-rose-500 text-white'
                        : 'bg-[#121621] text-[#9aa3b2] hover:text-white'
                    }`}
                  >
                    {ui.soundOff}
                  </button>
                </div>
              </div>

              {/* Language Switcher: RU / EN */}
              <div className="hud-chamfer-sm flex items-center justify-between border border-[#f5ede0]/12 bg-[#202330] px-3 py-2 text-xs font-semibold text-[#f6f3ee]">
                <span className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-sky-400" />
                  <span>{ui.language}</span>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    data-lang-ru="true"
                    onClick={() => onChangeLang('ru')}
                    className={`hud-chamfer-sm font-mono-num cursor-pointer px-2 py-0.5 text-[11px] font-bold transition ${
                      lang === 'ru'
                        ? 'bg-[#f05a28] text-white'
                        : 'bg-[#121621] text-[#9aa3b2] hover:text-white'
                    }`}
                  >
                    RU
                  </button>
                  <button
                    type="button"
                    data-lang-en="true"
                    onClick={() => onChangeLang('en')}
                    className={`hud-chamfer-sm font-mono-num cursor-pointer px-2 py-0.5 text-[11px] font-bold transition ${
                      lang === 'en'
                        ? 'bg-[#f05a28] text-white'
                        : 'bg-[#121621] text-[#9aa3b2] hover:text-white'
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
        <div className="hud-chamfer-sm pointer-events-none mx-auto mt-2 border border-[#f5c249]/60 bg-[#141720]/96 px-4 py-1.5 text-xs font-bold text-[#fde68a] shadow-xl">
          {toast}
        </div>
      )}

      {/* ===================================================================== */}
      {/* STEP 2 OVERLAY: 30 MISSION TRACKS (3 OPEN, SEQUENTIAL UNLOCKS)        */}
      {/* ===================================================================== */}
      {step === 'maps' ? (
        <div className="hud-grid-bg pointer-events-auto fixed inset-0 z-20 flex flex-col justify-between bg-[#0e1017]/92 px-4 pt-16 pb-4 sm:px-6">
          <div className="mx-auto flex w-full max-w-[1380px] flex-1 flex-col justify-center">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
              <div className="flex items-center gap-2.5">
                <span className="h-4 w-1 bg-[#f05a28]" />
                <h2 className="font-racing text-lg font-bold uppercase tracking-[0.09em] text-[#f6f3ee] sm:text-xl">
                  {ui.selectTrackTitle}
                </h2>
                <span className="hud-chamfer-sm font-mono-num border border-emerald-400/35 bg-emerald-950/60 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                  {ui.missionsProgress(completedMissionsCount, MAPS.length)}
                </span>
              </div>

              <div
                className="hud-chamfer-sm flex items-center gap-1.5 border border-sky-400/25 bg-[#0b1220]/95 p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.55)]"
                role="tablist"
                aria-label="Chapters"
              >
                {([1, 2, 3] as const).map((ch, idx) => {
                  const chMaps = MAPS.filter((m) => m.chapter === ch);
                  const chDone = chMaps.filter((m) => Boolean(save.completedMissions?.[m.id])).length;
                  const isActiveCh = activeChapter === ch;
                  const nextUnlocked =
                    idx < 2 &&
                    MAPS.some(
                      (m) => m.chapter === (ch + 1) && isMapUnlocked(save, m.id)
                    );
                  return (
                    <React.Fragment key={ch}>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={isActiveCh}
                        data-chapter-tab={ch}
                        data-ui-sound="navigate"
                        onClick={() => setActiveChapter(ch)}
                        className={`hud-chamfer-sm font-racing flex cursor-pointer items-center gap-2 border px-4 py-1.5 text-xs font-bold uppercase tracking-[0.08em] transition duration-150 ${
                          isActiveCh
                            ? 'scale-[1.03] border-[#fde047] bg-gradient-to-r from-[#f05a28] via-[#fb923c] to-[#f05a28] text-white shadow-[0_0_20px_rgba(240,90,40,0.65)]'
                            : 'border-sky-400/55 bg-gradient-to-b from-[#24385c] to-[#17233a] text-white shadow-[0_2px_12px_rgba(56,189,248,0.22),inset_0_1px_0_rgba(255,255,255,0.18)] hover:-translate-y-0.5 hover:border-sky-300 hover:from-[#2d4672] hover:to-[#1d2e4c] hover:shadow-[0_0_18px_rgba(56,189,248,0.42)] active:translate-y-0'
                        }`}
                      >
                        <span>{ui.chapterLabel(ch)}</span>
                        <span
                          className={`font-mono-num rounded-xs border px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                            isActiveCh
                              ? 'border-black/25 bg-black/30 text-[#fef08a]'
                              : chDone === chMaps.length
                              ? 'border-emerald-400/50 bg-emerald-500/25 text-emerald-200'
                              : 'border-sky-300/45 bg-sky-500/22 text-sky-100'
                          }`}
                        >
                          {chDone}/{chMaps.length}
                        </span>
                      </button>
                      {idx < 2 ? (
                        <span
                          aria-hidden="true"
                          data-chapter-arrow={`${ch}-${ch + 1}`}
                          className={`flex items-center px-0.5 transition ${
                            nextUnlocked
                              ? 'text-[#fbbf24] drop-shadow-[0_0_8px_rgba(251,191,36,0.75)]'
                              : 'text-sky-300/75'
                          }`}
                        >
                          <ChevronRight className="h-4 w-4 stroke-[2.75]" />
                        </span>
                      ) : null}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
              {chapterMaps.map((map) => {
                const active = map.id === selectedMap.id;
                const unlocked = isMapUnlocked(save, map.id);
                const missionDone = Boolean(save.completedMissions?.[map.id]);
                const artSrc = getMapCardArt(map);
                const locMap = getLocalizedMap(map, lang);
                const locMission = getLocalizedMission(map, lang);
                return (
                  <button
                    key={map.id}
                    type="button"
                    data-map-card={map.id}
                    data-ui-sound="select"
                    data-map-owned={unlocked ? 'true' : 'false'}
                    data-map-done={missionDone ? 'true' : 'false'}
                    onClick={() => onSelectMap(map.id)}
                    className={`hud-chamfer group relative flex cursor-pointer flex-col overflow-hidden border text-left transition ${
                      !unlocked
                        ? 'border-white/10 bg-[#12151e]/85 opacity-80 hover:border-amber-400/35'
                        : active
                        ? 'border-[#f05a28] bg-[#1e2330] shadow-[0_0_20px_rgba(240,90,40,0.32)]'
                        : missionDone
                        ? 'border-emerald-400/40 bg-[#141c20]/95 hover:border-emerald-300/70'
                        : 'border-white/14 bg-[#151822]/95 hover:border-sky-400/50'
                    }`}
                  >
                    <div
                      className={`absolute inset-x-0 top-0 z-10 h-[2px] ${
                        !unlocked
                          ? 'bg-white/10'
                          : active
                          ? 'bg-[#f05a28]'
                          : missionDone
                          ? 'bg-emerald-400'
                          : 'bg-sky-400/35'
                      }`}
                    />
                    <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#15131a]">
                      <img
                        src={artSrc}
                        alt={locMap.name}
                        className={`h-full w-full object-cover transition duration-300 ${
                          unlocked
                            ? 'group-hover:scale-105 contrast-[1.05] saturate-[1.08]'
                            : 'grayscale-[0.55] brightness-[0.62]'
                        }`}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#1c1a23] via-transparent to-black/25" />

                      <span
                        className={`font-mono-num absolute top-1.5 left-1.5 rounded-xs border px-1.5 py-0.5 text-[10px] font-bold ${getDifficultyColorClass(
                          map.difficultyTier
                        )}`}
                      >
                        {ui.levelShort}{map.index} · {locMap.difficultyLabel}
                      </span>

                      <span
                        className={`font-mono-num absolute top-1.5 right-1.5 inline-flex items-center gap-1 rounded-xs px-1.5 py-0.5 text-[10px] font-bold ${
                          !unlocked
                            ? 'bg-black/80 text-amber-300'
                            : missionDone
                            ? 'bg-emerald-950/90 text-emerald-300'
                            : 'bg-[#18161e]/90 text-sky-300'
                        }`}
                      >
                        {!unlocked ? (
                          <Lock className="h-3 w-3" />
                        ) : missionDone ? (
                          <>
                            <Check className="h-3 w-3" />
                            <span>{ui.missionDone}</span>
                          </>
                        ) : (
                          ui.freeBadge
                        )}
                      </span>

                      {!unlocked && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                          <span className="hud-chamfer-sm border border-amber-400/50 bg-[#121015]/92 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-200">
                            {ui.missionLockedTrack(map.index - 1)}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-0.5 px-2.5 py-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-racing truncate text-xs font-bold uppercase text-[#f6f3ee]">
                          {locMap.name}
                        </span>
                        <span className="font-mono-num shrink-0 text-[10px] font-semibold text-[#fde047]">
                          {ui.missionRewardShort(map.mission.bonusFlys)}
                        </span>
                      </div>
                      <div className="truncate text-[10px] font-semibold text-sky-200/90">
                        {locMission.desc}
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-[#a9a4b3]">
                        <span className="truncate">{locMap.regionTag}</span>
                        <span className="font-mono-num inline-flex shrink-0 items-center gap-0.5 font-semibold text-[#fde047]">
                          <span>
                            {ui.firstPlaceShort}
                            {map.podiumFlys[0]}
                          </span>
                          <FlysCoin size="xs" />
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2 Bottom Navigation Footer */}
          <div className="hud-chamfer mx-auto mt-3 flex w-full max-w-[1380px] items-center justify-between border border-white/14 bg-[#131722]/96 px-4 py-2.5">
            <button
              type="button"
              data-back-planes="true"
              onClick={() => setStep('planes')}
              className="btn-chamfer flex cursor-pointer items-center gap-1.5 border border-white/14 bg-[#202634] px-4 py-2 text-xs font-bold uppercase tracking-[0.06em] text-[#ddd6cc] transition hover:border-white/35 hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>{ui.backPlanes}</span>
            </button>

            <div className="hidden items-center gap-3 text-xs text-[#9aa3b2] sm:flex">
              <span className="font-racing font-bold uppercase text-[#f6f3ee]">
                {locSelectedMap.name}
              </span>
              <span className="text-white/20">·</span>
              <span className="font-mono-num inline-flex items-center gap-1.5 text-[#fde047]">
                <span>
                  {ui.firstPlaceReward}
                  {selectedMap.podiumFlys[0]}
                </span>
                <FlysCoin size="xs" />
              </span>
              <span className="text-white/20">·</span>
              <button
                type="button"
                data-open-store="true"
                title={ui.addFlysTooltip}
                aria-label={ui.addFlysTooltip}
                onClick={onOpenStore}
                className="flys-add-btn hud-chamfer-sm font-mono-num inline-flex cursor-pointer items-center gap-1.5 border border-[#f5c249]/70 bg-[#272116] px-2.5 py-1 text-[11px] font-bold text-[#fde047] transition hover:border-[#fde047] hover:bg-[#332a18]"
              >
                <FlysCoin size="xs" />
                <span>{save.flys.toLocaleString(numLocale)}</span>
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#f5c249] text-[#1a1204] shadow-[0_0_8px_rgba(245,194,73,0.75)]">
                  <Plus className="h-3 w-3 stroke-[3]" />
                </span>
              </button>
            </div>

            <button
              type="button"
              data-next-tuning="true"
              onClick={() => {
                if (!isOwned) onSelectPlane(save.selectedPlaneId);
                setStep('tuning');
              }}
              className="btn-chamfer font-racing flex cursor-pointer items-center gap-1.5 bg-[#f05a28] px-5 py-2 text-xs font-bold uppercase tracking-[0.08em] text-white shadow-[0_0_20px_rgba(240,90,40,0.35)] transition hover:bg-[#ff703d]"
            >
              <span>{ui.nextTuning}</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* OPEN SKY VIEWPORT — 100% UNOBSTRUCTED 3D AIRCRAFT SHOWCASE */}
          <div className="flex-1" />

          {/* ================================================================= */}
          {/* STEP 1 BOTTOM DOCK: AIRCRAFT SELECTION                            */}
          {/* ================================================================= */}
          {step === 'planes' && (
            <section className="hud-grid-bg pointer-events-auto relative z-20 border-t border-white/15 bg-[#10141e]/96">
              <div className="pointer-events-none absolute top-0 left-0 h-[2px] w-36 bg-gradient-to-r from-[#f05a28] to-transparent" />
              <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-2 px-4 py-2.5 sm:px-6">
                {/* Row 1: Selected Plane Specs + Tactical Stat Bars + Balance + Next/Buy Action */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3 sm:gap-5">
                    <div className="flex items-baseline gap-2.5">
                      <span className="h-4 w-1 self-center bg-[#f05a28]" />
                      <h2 className="font-racing text-xl font-bold uppercase leading-none text-[#f6f3ee] sm:text-2xl">
                        {locSelectedPlane.name}
                      </h2>
                      <span className="hud-chamfer-sm font-mono-num border border-white/14 bg-[#1c2230] px-2 py-0.5 text-[11px] font-bold uppercase text-sky-300">
                        {locSelectedPlane.modelCode}
                      </span>
                    </div>

                    <div className="font-mono-num flex items-center gap-4 border-l border-white/12 pl-4 text-xs">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[10px] uppercase tracking-[0.06em] text-[#9aa3b2]">
                          {ui.speedLabel}{' '}
                          <strong className="text-[#f6f3ee]">{stats.boostSpeedKmh}</strong>
                        </span>
                        <div className="h-1 w-20 bg-white/10">
                          <div
                            className="h-full bg-[#f05a28]"
                            style={{
                              width: `${Math.min(100, Math.round((stats.boostSpeedKmh / 1450) * 100))}%`,
                            }}
                          />
                        </div>
                      </div>

                      <div className="hidden flex-col gap-0.5 sm:flex">
                        <span className="text-[10px] uppercase tracking-[0.06em] text-[#9aa3b2]">
                          {ui.armorLabel}{' '}
                          <strong className="text-sky-400">{stats.maxArmor}</strong>
                        </span>
                        <div className="h-1 w-16 bg-white/10">
                          <div
                            className="h-full bg-sky-400"
                            style={{
                              width: `${Math.min(100, Math.round((stats.maxArmor / 210) * 100))}%`,
                            }}
                          />
                        </div>
                      </div>

                      <div className="hidden flex-col gap-0.5 md:flex">
                        <span className="text-[10px] uppercase tracking-[0.06em] text-[#9aa3b2]">
                          {ui.handlingLabel}{' '}
                          <strong className="text-emerald-400">{selectedPlane.handling}</strong>
                        </span>
                        <div className="h-1 w-16 bg-white/10">
                          <div
                            className="h-full bg-emerald-400"
                            style={{ width: `${Math.min(100, selectedPlane.handling)}%` }}
                          />
                        </div>
                      </div>

                      <span className="flex items-center gap-1 text-[#9aa3b2]">
                        <Rocket
                          className={`h-3.5 w-3.5 ${
                            selectedPlane.salvoSize === 2
                              ? 'text-[#fbbf24]'
                              : selectedPlane.salvoSize === 1
                              ? 'text-sky-400'
                              : 'text-white/25'
                          }`}
                        />
                        <strong
                          className={
                            selectedPlane.salvoSize === 2
                              ? 'text-[#fbbf24]'
                              : selectedPlane.salvoSize === 1
                              ? 'text-sky-400'
                              : 'text-white/40'
                          }
                        >
                          {selectedPlane.hasMissiles
                            ? `${stats.missileCarryCap} ${ui.pcsUnit} (×${selectedPlane.salvoSize})`
                            : ui.noMissiles}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      data-open-store="true"
                      title={ui.addFlysTooltip}
                      aria-label={ui.addFlysTooltip}
                      onClick={onOpenStore}
                      className="flys-add-btn hud-chamfer-sm font-mono-num flex cursor-pointer items-center gap-1.5 border border-[#f5c249]/70 bg-[#272116] px-3 py-1.5 text-xs font-bold text-[#fde047] transition hover:border-[#fde047] hover:bg-[#332a18]"
                    >
                      <FlysCoin size="xs" />
                      <span>{save.flys.toLocaleString(numLocale)}</span>
                      <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#f5c249] text-[#1a1204] shadow-[0_0_8px_rgba(245,194,73,0.75)]">
                        <Plus className="h-3 w-3 stroke-[3]" />
                      </span>
                    </button>

                    {isOwned ? (
                      <button
                        type="button"
                        data-next-maps="true"
                        onClick={() => setStep('maps')}
                        className="btn-chamfer font-racing flex cursor-pointer items-center gap-1.5 bg-[#f05a28] px-5 py-2 text-xs font-bold uppercase tracking-[0.08em] text-white shadow-[0_0_20px_rgba(240,90,40,0.35)] transition hover:bg-[#ff703d]"
                      >
                        <span>{ui.nextMaps}</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-buy-plane="true"
                        onClick={() => {
                          onBuyPlane(selectedPlane.id);
                          onSelectPlane(save.selectedPlaneId);
                          setStep('maps');
                        }}
                        className="btn-chamfer font-racing flex cursor-pointer items-center gap-1.5 border border-sky-400/70 bg-sky-500/20 px-4 py-2 text-xs font-bold uppercase tracking-[0.06em] text-sky-100 shadow-[0_0_16px_rgba(56,189,248,0.28)] transition hover:bg-sky-500/30"
                      >
                        <Lock className="h-3.5 w-3.5 text-amber-300" />
                        <span>
                          {ui.missionLockedPlaneBtn(
                            completedMissionsCount,
                            selectedPlane.unlockMissionsRequired ?? 0
                          )}
                        </span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Row 2: All 10 Aircraft Visible Simultaneously on Screen */}
                <div className="grid grid-cols-2 gap-1.5 py-1.5 sm:grid-cols-5 lg:grid-cols-10">
                  {PLANES.map((plane) => {
                    const owned = isPlaneUnlockedByMissions(save, plane.id);
                    const active = plane.id === selectedPlane.id;
                    const art = PLANE_CARD_ART[plane.id];
                    const rarity = getPlaneCardRarityTheme(plane.index, active);
                    const locPlane = getLocalizedPlane(plane, lang);
                    const reqMissions = plane.unlockMissionsRequired ?? 0;

                    const glowWrapClass = [
                      active ? 'plane-active-blue' : '',
                      plane.index === 10
                        ? 'plane-glow-falcon'
                        : plane.index === 9
                        ? 'plane-glow-striker'
                        : plane.index === 8
                        ? 'plane-glow-mirage'
                        : '',
                    ]
                      .filter(Boolean)
                      .join(' ');
                    return (
                      <div key={plane.id} className={`min-w-0 flex ${glowWrapClass}`}>
                        <button
                          type="button"
                          data-plane-card={plane.id}
                          data-ui-sound="select"
                          data-plane-tier={plane.index}
                          data-plane-owned={owned ? 'true' : 'false'}
                          data-plane-active={active ? 'true' : 'false'}
                          aria-pressed={active}
                          onClick={() => onSelectPlane(plane.id)}
                          className={`hud-chamfer group relative flex w-full min-w-0 cursor-pointer flex-col overflow-hidden border text-left transition duration-200 ${rarity.cardClass}`}
                          data-gold-glow={
                            plane.index === 8
                              ? '1'
                              : plane.index === 9
                              ? '2'
                              : plane.index === 10
                              ? '3'
                              : '0'
                          }
                        >
                          <div className={`absolute inset-x-0 top-0 z-10 ${active ? 'h-[3px]' : 'h-[2px]'} ${rarity.topBarClass}`} />

                          <div className="relative h-[54px] w-full overflow-hidden bg-[#eef2f6] xl:h-[62px]">
                            <img
                              src={art.src}
                              alt={locPlane.name}
                              className={`h-full w-full object-cover object-center transition duration-300 group-hover:scale-105 ${
                                owned || plane.index >= 8
                                  ? ''
                                  : 'grayscale-[0.35] brightness-95'
                              }`}
                            />
                          <span
                            className={`font-mono-num absolute top-1 right-1 inline-flex items-center gap-0.5 rounded-xs px-1 py-0.5 text-[9px] font-bold ${
                              owned
                                ? 'bg-[#18161e]/88 text-emerald-400'
                                : 'bg-[#14161e]/92 text-amber-300'
                            }`}
                          >
                            {owned ? (
                              <Check className="inline h-2.5 w-2.5" />
                            ) : (
                              <>
                                <Lock className="h-2.5 w-2.5" />
                                <span>{reqMissions}</span>
                              </>
                            )}
                          </span>
                        </div>

                        <div className="px-1.5 py-1.5">
                          <div className="flex items-baseline justify-between gap-1">
                            <span
                              className={`font-racing truncate text-[11px] font-bold uppercase ${rarity.nameClass}`}
                            >
                              {locPlane.name}
                            </span>
                            <span className="font-mono-num hidden shrink-0 text-[9px] text-[#a9a4b3] 2xl:inline">
                              {locPlane.modelCode}
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-center justify-between text-[9px] xl:text-[10px]">
                            <span className="font-mono-num truncate font-semibold text-[#ddd6cc]">
                              {plane.boostSpeedKmh} {ui.speedUnit}
                            </span>
                            {plane.hasMissiles ? (
                              <span
                                data-rocket-badge="active"
                                className={`font-mono-num inline-flex shrink-0 items-center gap-0.5 font-bold ${rarity.rocketClass}`}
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
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* ================================================================= */}
          {/* STEP 3 BOTTOM DOCK: PRE-FLIGHT TUNING (ARMOR + MISSILE RESERVE)   */}
          {/* ================================================================= */}
          {step === 'tuning' && (
            <section className="hud-grid-bg pointer-events-auto relative z-20 border-t border-white/15 bg-[#10141e]/96">
              <div className="pointer-events-none absolute top-0 left-0 h-[2px] w-36 bg-gradient-to-r from-[#f05a28] to-transparent" />
              <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-3 px-4 py-3.5 sm:px-6">
                {/* Summary Row + Balance + Back + Dominant Launch CTA */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      data-back-maps="true"
                      onClick={() => setStep('maps')}
                      className="btn-chamfer flex cursor-pointer items-center gap-1 border border-white/14 bg-[#1c2230] px-3 py-1.5 text-xs font-bold uppercase text-[#ddd6cc] transition hover:border-white/35 hover:text-white"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>{ui.backMaps}</span>
                    </button>

                    <div className="flex items-baseline gap-2">
                      <span className="font-racing text-lg font-bold uppercase text-[#f6f3ee]">
                        {locSelectedPlane.name}
                      </span>
                      <span className="text-white/25">·</span>
                      <span className="text-xs font-semibold text-sky-300">
                        {locSelectedMap.name} ({ui.levelShort} {selectedMap.index})
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      data-open-store="true"
                      title={ui.addFlysTooltip}
                      aria-label={ui.addFlysTooltip}
                      onClick={onOpenStore}
                      className="flys-add-btn hud-chamfer-sm font-mono-num flex cursor-pointer items-center gap-1.5 border border-[#f5c249]/70 bg-[#272116] px-3 py-1.5 text-xs font-bold text-[#fde047] transition hover:border-[#fde047] hover:bg-[#332a18]"
                    >
                      <FlysCoin size="xs" />
                      <span>{save.flys.toLocaleString(numLocale)}</span>
                      <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#f5c249] text-[#1a1204] shadow-[0_0_8px_rgba(245,194,73,0.75)]">
                        <Plus className="h-3 w-3 stroke-[3]" />
                      </span>
                    </button>

                    <button
                      type="button"
                      data-start="true"
                      onClick={onStartRace}
                      className="btn-chamfer font-racing flex cursor-pointer items-center gap-2 bg-[#f05a28] px-7 py-2 text-sm font-bold uppercase tracking-[0.12em] text-white shadow-[0_6px_24px_rgba(240,90,40,0.45)] transition hover:bg-[#ff703d] active:scale-[0.98]"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>{ui.flyBtn}</span>
                    </button>
                  </div>
                </div>

                {/* 2-Card Pre-Flight Tuning Grid: Armor + Missile Reserve */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* 1. ARMOR PLATING UPGRADE */}
                  <div className="hud-chamfer flex flex-col justify-between gap-2.5 border border-[#f5c249]/25 bg-gradient-to-b from-[#1a202d] to-[#131722] p-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="hud-chamfer-sm flex h-9 w-9 shrink-0 items-center justify-center border border-sky-400/40 bg-sky-400/14 text-sky-300">
                          <Shield className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="flex items-baseline gap-2">
                            <span className="font-racing text-xs font-bold uppercase tracking-[0.05em] text-[#f6f3ee]">
                              {ui.hullArmorTitle}
                            </span>
                            <span className="font-mono-num text-xs font-bold text-sky-400">
                              {ui.armorUnits(stats.maxArmor)}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#9aa3b2]">{ui.armorDesc}</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        data-upgrade-armor="true"
                        disabled={armorLevel >= MAX_ARMOR_LEVEL}
                        onClick={onUpgradeArmor}
                        className="btn-chamfer font-mono-num inline-flex shrink-0 cursor-pointer items-center gap-1.5 border border-[#fde047] bg-gradient-to-r from-[#f59e0b] via-[#fbbf24] to-[#fde047] px-3.5 py-1.5 text-xs font-extrabold text-[#1c1304] shadow-[0_0_20px_rgba(251,191,36,0.48)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:border-white/15 disabled:bg-none disabled:bg-white/5 disabled:text-white/40 disabled:shadow-none"
                      >
                        {armorLevel >= MAX_ARMOR_LEVEL ? (
                          <span>{ui.maxBadge}</span>
                        ) : (
                          <>
                            <span>+18 · {armorCost}</span>
                            <FlysCoin size="xs" />
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="grid flex-1 grid-cols-5 gap-1">
                        {Array.from({ length: MAX_ARMOR_LEVEL }).map((_, idx) => (
                          <div
                            key={idx}
                            className={`h-2 transition-colors ${
                              idx < armorLevel
                                ? 'bg-[#f5c249] shadow-[0_0_10px_rgba(245,194,73,0.65)]'
                                : 'bg-white/10'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="font-mono-num text-[10px] font-bold text-[#9aa3b2]">
                        {armorLevel}/{MAX_ARMOR_LEVEL}
                      </span>
                    </div>
                  </div>

                  {/* 2. MISSILE RESERVE STOCK */}
                  {stats.hasMissiles ? (
                    <div className="hud-chamfer flex flex-col justify-between gap-2.5 border border-[#f5c249]/35 bg-gradient-to-b from-[#231d16] to-[#131722] p-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div className="hud-chamfer-sm flex h-9 w-9 shrink-0 items-center justify-center border border-[#f5c249]/45 bg-[#f5c249]/15 text-[#fbbf24]">
                            <Rocket className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="flex items-baseline gap-2">
                              <span className="font-racing text-xs font-bold uppercase tracking-[0.05em] text-[#f6f3ee]">
                                {ui.missileReserveTitle}
                              </span>
                              <span
                                data-missile-stock-counter="true"
                                className="font-mono-num text-xs font-bold text-[#fbbf24]"
                              >
                                {clampedStock}/{stockCapForPlane}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#9aa3b2]">
                              {ui.missileReserveSubtitle(
                                stats.missileCarryCap,
                                stats.salvoSize,
                                stockCapForPlane < MAX_MISSILE_STOCK
                              )}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          data-buy-missiles="true"
                          disabled={stockFull}
                          onClick={onBuyMissiles}
                          className="btn-chamfer font-mono-num inline-flex shrink-0 cursor-pointer items-center gap-1.5 border border-[#fde047] bg-gradient-to-r from-[#f59e0b] via-[#fbbf24] to-[#fde047] px-3.5 py-1.5 text-xs font-extrabold text-[#1c1304] shadow-[0_0_20px_rgba(251,191,36,0.48)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:border-emerald-400/35 disabled:bg-none disabled:bg-emerald-500/12 disabled:text-emerald-300 disabled:shadow-none"
                        >
                          {stockFull ? (
                            <span>{ui.fullBadge}</span>
                          ) : (
                            <>
                              <span>
                                +{MISSILE_PACK_QTY} · {MISSILE_PACK_COST_FLYS}
                              </span>
                              <FlysCoin size="xs" />
                            </>
                          )}
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <div
                          className={`grid flex-1 gap-1 ${
                            stockCapForPlane <= 2 ? 'grid-cols-2' : 'grid-cols-10'
                          }`}
                        >
                          {Array.from({ length: stockCapForPlane }).map((_, idx) => (
                            <div
                              key={idx}
                              className={`h-2 rounded-[2px] transition-colors ${
                                idx < clampedStock
                                  ? 'bg-[#fbbf24] shadow-[0_0_8px_rgba(251,191,36,0.65)]'
                                  : 'bg-white/10'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="font-mono-num text-[10px] font-bold text-[#a9a4b3]">
                          {ui.maxLabel} {stockCapForPlane}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3 rounded-xs border border-[#f5ede0]/12 bg-[#221f29] px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xs border border-white/10 bg-white/5 text-white/25">
                          <Rocket className="h-5 w-5" />
                          <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                            <span className="h-[1.5px] w-6 -rotate-45 rounded-full bg-white/35" />
                          </span>
                        </div>
                        <div>
                          <div className="font-racing text-xs font-bold uppercase text-white/70">
                            {ui.missilesLockedTitle}
                          </div>
                          <p className="text-[11px] text-[#a9a4b3]">{ui.missilesLockedDesc}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
