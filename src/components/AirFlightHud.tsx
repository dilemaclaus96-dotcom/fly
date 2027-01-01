import React, { useEffect, useRef, useState } from 'react';
import {
  Heart,
  Shield,
} from 'lucide-react';
import { MapDef, PlaneDef } from '../game/airCatalog';
import { AppLang, getNumberLocale, getUiStrings } from '../game/airI18n';
import { AirHudSnapshot } from '../game/airRaceEngine';
import { clearBannerAd, requestResponsiveBannerAd } from '../game/crazyGamesSdk';
import { FlysCoin } from './FlysCoin';

interface AirFlightHudProps {
  hud: AirHudSnapshot;
  plane: PlaneDef;
  map: MapDef;
  lang: AppLang;
  totalFlys?: number;
  onPause: () => void;
  onTouchSteer: (x: number, y: number) => void;
  onTriggerBoost: () => void;
  onFireMissile: () => void;
  onGrabCargo?: () => void;
  onRiskDecision?: (choice: 'cashout' | 'continue') => void;
  onTriggerShield?: () => void;
  onTriggerDecoy?: () => void;
}

interface TouchSensorState {
  active: boolean;
  touchId: number | null;
  originX: number;
  originY: number;
  dx: number;
  dy: number;
}

const SENSOR_MAX_RADIUS = 58;
const SPEEDO_SEGMENT_COUNT = 24;
const SPEEDO_START_DEG = 140;
const SPEEDO_SWEEP_DEG = 260;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArcSegment(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number
): string {
  const p1 = polarToCartesian(cx, cy, outerR, startDeg);
  const p2 = polarToCartesian(cx, cy, outerR, endDeg);
  const p3 = polarToCartesian(cx, cy, innerR, endDeg);
  const p4 = polarToCartesian(cx, cy, innerR, startDeg);
  return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${outerR} ${outerR} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)} A ${innerR} ${innerR} 0 0 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)} Z`;
}

function describeOpenArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const p1 = polarToCartesian(cx, cy, r, startDeg);
  const p2 = polarToCartesian(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
}

function getSpeedoSegmentColor(index: number, total: number): string {
  const frac = index / Math.max(1, total - 1);
  if (frac < 0.56) return '#22e6ff';
  if (frac < 0.68) return '#7ef29d';
  if (frac < 0.78) return '#facc15';
  if (frac < 0.88) return '#fb923c';
  return '#ef4444';
}

const PLACEMENT_PALETTE = {
  color: 'rgba(102, 174, 204, 0.84)', // Calm telemetry teal (4th-place tone across all ranks)
  line: 'rgba(56, 189, 248, 0.34)',
  glow: 'rgba(14, 165, 233, 0.18)',
} as const;

function getPlacementPalette(_placement: number): { color: string; line: string; glow: string } {
  return PLACEMENT_PALETTE;
}

export const AirFlightHud: React.FC<AirFlightHudProps> = ({
  hud,
  plane,
  lang,
  onPause,
  onTouchSteer,
  onTriggerBoost,
  onFireMissile,
  onGrabCargo,
}) => {
  const isFreeFlight = hud.gameMode === 'free_flight';
  const ui = getUiStrings(lang);
  const [sensor, setSensor] = useState<TouchSensorState>({
    active: false,
    touchId: null,
    originX: 0,
    originY: 0,
    dx: 0,
    dy: 0,
  });

  const sensorRef = useRef<TouchSensorState>(sensor);
  sensorRef.current = sensor;

  const steerCbRef = useRef(onTouchSteer);
  steerCbRef.current = onTouchSteer;

  // Mount a top-center responsive CrazyGames banner ad exclusively during Coin Farm flight
  const showCoinFarmBanner = isFreeFlight && hud.mode !== 'hangar';
  useEffect(() => {
    if (!showCoinFarmBanner) return;
    const bannerId = 'coin-farm-banner-ad';
    const raf = window.requestAnimationFrame(() => {
      void requestResponsiveBannerAd(bannerId);
    });
    return () => {
      window.cancelAnimationFrame(raf);
      clearBannerAd(bannerId);
    };
  }, [showCoinFarmBanner]);

  useEffect(() => {
    if (hud.mode !== 'playing') {
      if (sensorRef.current.active) {
        setSensor({ active: false, touchId: null, originX: 0, originY: 0, dx: 0, dy: 0 });
        steerCbRef.current(0, 0);
      }
      return;
    }

    const onTouchStart = (e: TouchEvent) => {
      if (sensorRef.current.active) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        const el = document.elementFromPoint(t.clientX, t.clientY);
        if (el && el.closest('button')) continue;
        const next: TouchSensorState = {
          active: true,
          touchId: t.identifier,
          originX: t.clientX,
          originY: t.clientY,
          dx: 0,
          dy: 0,
        };
        sensorRef.current = next;
        setSensor(next);
        steerCbRef.current(0, 0);
        break;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      const cur = sensorRef.current;
      if (!cur.active || cur.touchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier !== cur.touchId) continue;
        e.preventDefault();
        const rawDx = t.clientX - cur.originX;
        const rawDy = t.clientY - cur.originY;
        const dist = Math.hypot(rawDx, rawDy);
        const scale = dist > SENSOR_MAX_RADIUS ? SENSOR_MAX_RADIUS / dist : 1;
        const clampedDx = rawDx * scale;
        const clampedDy = rawDy * scale;

        const next: TouchSensorState = {
          ...cur,
          dx: clampedDx,
          dy: clampedDy,
        };
        sensorRef.current = next;
        setSensor(next);

        const normX = Math.max(-1, Math.min(1, clampedDx / SENSOR_MAX_RADIUS));
        const normY = Math.max(-1, Math.min(1, -clampedDy / SENSOR_MAX_RADIUS));
        steerCbRef.current(normX, normY);
        break;
      }
    };

    const endTouch = (e: TouchEvent) => {
      const cur = sensorRef.current;
      if (!cur.active || cur.touchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === cur.touchId) {
          const reset: TouchSensorState = {
            active: false,
            touchId: null,
            originX: 0,
            originY: 0,
            dx: 0,
            dy: 0,
          };
          sensorRef.current = reset;
          setSensor(reset);
          steerCbRef.current(0, 0);
          break;
        }
      }
    };

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', endTouch, { passive: true });
    window.addEventListener('touchcancel', endTouch, { passive: true });

    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', endTouch);
      window.removeEventListener('touchcancel', endTouch);
    };
  }, [hud.mode]);

  const blurClick = (fn: () => void) => (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.currentTarget.blur();
    fn();
  };

  const armorPct = Math.min(100, Math.max(0, (hud.armor / Math.max(1, hud.maxArmor)) * 100));
  const hpPct = Math.min(100, Math.max(0, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const missilesReady = hud.missiles > 0;
  const boostReady = hud.nitroPct >= 25 && !hud.boosting;

  // Dynamic color-gradient shift:
  // Armor: cyan/sky (100%) -> amber (50%) -> intense deep orange (0%)
  const getArmorGradient = (pct: number) => {
    if (pct >= 62) return 'linear-gradient(90deg, #0ea5e9 0%, #38bdf8 60%, #7dd3fc 100%)';
    if (pct >= 32) return 'linear-gradient(90deg, #f59e0b 0%, #fbbf24 55%, #38bdf8 100%)';
    return 'linear-gradient(90deg, #c2410c 0%, #ea580c 55%, #fb923c 100%)';
  };
  const armorTextClass =
    armorPct <= 0 ? 'text-white/35' : armorPct < 32 ? 'text-orange-400' : armorPct < 62 ? 'text-amber-300' : 'text-sky-400';

  // HP: emerald (100%) -> amber-orange (50%) -> intense deep red (0%)
  const getHpGradient = (pct: number) => {
    if (pct >= 65) return 'linear-gradient(90deg, #059669 0%, #10b981 55%, #34d399 100%)';
    if (pct >= 35) return 'linear-gradient(90deg, #ea580c 0%, #f59e0b 55%, #fbbf24 100%)';
    return 'linear-gradient(90deg, #991b1b 0%, #dc2626 55%, #f43f5e 100%)';
  };
  const hpTextClass =
    hpPct < 35 ? 'text-rose-400' : hpPct < 65 ? 'text-amber-300' : 'text-emerald-400';

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* Map 5: Blinding Eastern Sunset Solar Glare ("Ослепление") */}
      {hud.sunGlare > 0.04 && (
        <div
          data-sun-glare="true"
          className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-150"
          style={{
            opacity: hud.sunGlare * 0.72,
            background:
              'radial-gradient(circle at 50% 34%, rgba(255,248,220,0.95) 0%, rgba(251,146,60,0.55) 38%, rgba(190,18,60,0.18) 76%, transparent 100%)',
          }}
        />
      )}

      {/* Map 8: Underwater Hydro-Tunnel Immersion Border */}
      {hud.underwaterMode && (
        <div
          data-underwater-hud="true"
          className="pointer-events-none fixed inset-0 z-10 border-4 border-cyan-400/35 bg-cyan-950/18"
        />
      )}

      {/* Subtle Impact Vignette Flash */}
      {hud.hitFlash !== 'none' && (
        <div
          className={`pointer-events-none fixed inset-0 z-10 border-4 ${
            hud.hitFlash === 'armor'
              ? 'border-sky-400/75 bg-sky-400/10'
              : 'border-rose-500/80 bg-rose-500/16'
          }`}
        />
      )}

      {/* LIVE MISSION-TARGET HUD MARKERS (Red glowing brackets + distance over target ship / edge arrow if off-screen) */}
      {!isFreeFlight &&
        (hud.mode === 'playing' || hud.mode === 'countdown') &&
        (hud.missionTargetMarkers?.length ?? 0) > 0 && (
          <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden select-none">
            {hud.missionTargetMarkers.map((m) => (
              <div
                key={m.id}
                data-mission-target-marker={m.id}
                data-target-onscreen={m.onScreen ? 'true' : 'false'}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${m.xPct}%`, top: `${m.yPct}%` }}
              >
                {m.onScreen ? (
                  <div className="flex flex-col items-center">
                    <div
                      className={`font-racing font-mono-num mb-1 flex items-center gap-1 whitespace-nowrap rounded-sm border px-1.5 py-0.5 text-[10px] font-black uppercase tracking-[0.06em] shadow-[0_0_12px_rgba(244,63,94,0.65)] ${
                        m.locked
                          ? 'border-amber-300 bg-rose-600/95 text-white'
                          : 'border-rose-400/90 bg-[#1a050a]/88 text-rose-100'
                      }`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-400 shadow-[0_0_6px_#fb7185]" />
                      <span>{m.name}</span>
                      <span className="text-rose-300/95">
                        · {m.distM}
                        {ui.mUnit}
                      </span>
                    </div>
                    <svg
                      width="46"
                      height="46"
                      viewBox="0 0 46 46"
                      className="drop-shadow-[0_0_10px_rgba(255,32,64,0.95)]"
                      aria-hidden="true"
                    >
                      {/* Red tactical target diamond + corner brackets */}
                      <path
                        d="M12 6 H6 V12 M34 6 H40 V12 M40 34 V40 H34 M12 40 H6 V34"
                        fill="none"
                        stroke={m.locked ? '#fde047' : '#ff2e4c'}
                        strokeWidth="2.3"
                        strokeLinecap="round"
                      />
                      <polygon
                        points="23,11 35,23 23,35 11,23"
                        fill="rgba(255,32,64,0.12)"
                        stroke="#ff2e4c"
                        strokeWidth="1.6"
                      />
                      <path
                        d="M23 37 L19 42 H27 Z"
                        fill="#ff2e4c"
                      />
                    </svg>
                    {m.isBoss && (
                      <div className="mt-0.5 h-1 w-14 overflow-hidden rounded-full bg-black/75 ring-1 ring-rose-400/60">
                        <div
                          className="h-full bg-gradient-to-r from-rose-600 to-orange-400"
                          style={{ width: `${m.hpPct}%` }}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-0.5">
                    <svg
                      width="28"
                      height="28"
                      viewBox="0 0 28 28"
                      style={{ transform: `rotate(${m.edgeAngleDeg}deg)` }}
                      className="drop-shadow-[0_0_10px_rgba(255,32,64,0.95)]"
                      aria-hidden="true"
                    >
                      <path
                        d="M24 14 L6 5 L10.5 14 L6 23 Z"
                        fill="#ff2e4c"
                        stroke="#ffe4e6"
                        strokeWidth="1.4"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span className="font-mono-num whitespace-nowrap rounded-sm border border-rose-400/85 bg-[#1a050a]/90 px-1.5 py-0.5 text-[9px] font-black text-rose-100">
                      {m.distM}
                      {ui.mUnit}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

      {/* TOP ROW — Compact HP/Armor/Missile Vitals + Frameless Live Rank & Kills */}
      <div className="relative z-20 flex items-start justify-between gap-3">
        {/* Coin Farm shows crisp timer + Flys haul; Missions shows HP, Armor & blinking Missile indicator */}
        {isFreeFlight ? (
          (() => {
            const rem = Math.max(0, Math.ceil(hud.coinFarmRemainingSec));
            const mins = Math.floor(rem / 60);
            const secs = rem % 60;
            const clockStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
            const numLoc = getNumberLocale(lang);
            const farmPct =
              hud.coinFarmMaxFlys > 0
                ? Math.min(100, Math.round((hud.coinFarmEarnedFlys / hud.coinFarmMaxFlys) * 100))
                : 0;
            const lowTime = rem > 0 && rem <= 10;
            return (
              <div
                data-hud-coin-farm-badge="true"
                className="relative overflow-hidden rounded-sm border border-amber-400/45 bg-[#051024]/78 px-3.5 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.48)] backdrop-blur-md"
              >
                <div className="flex items-center gap-2.5">
                  <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.85)]" />
                  <span className="font-racing text-[11px] font-extrabold uppercase tracking-[0.12em] text-amber-200">
                    {lang === 'en' ? 'COIN FARM' : 'ФАРМ МОНЕТ'}
                  </span>
                  <span className="h-3 w-px bg-white/15" />
                  <span
                    data-coin-farm-timer="true"
                    className={`font-mono-num text-xs font-extrabold ${
                      lowTime ? 'animate-pulse text-amber-300' : 'text-white/95'
                    }`}
                  >
                    {clockStr}
                  </span>
                  <span className="h-3 w-px bg-white/15" />
                  <span
                    data-coin-farm-earned="true"
                    className="font-mono-num inline-flex items-center gap-1 text-xs font-extrabold text-[#fde047]"
                  >
                    <FlysCoin size="xs" />
                    <span>
                      {hud.coinFarmEarnedFlys.toLocaleString(numLoc)} /{' '}
                      {hud.coinFarmMaxFlys.toLocaleString(numLoc)}
                    </span>
                  </span>
                </div>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-white/10">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-[#fde047] transition-all duration-150"
                    style={{ width: `${farmPct}%` }}
                  />
                </div>
              </div>
            );
          })()
        ) : (
        <div className="flex flex-col items-start gap-2">
          {/* HP & Armor Vitals Box (clean — ONLY HP and Armor bars inside) */}
          <div
            data-hud-vitals="true"
            className={`pointer-events-auto relative flex w-[184px] flex-col gap-1.5 rounded-sm border bg-[#051024]/72 px-2.5 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.42)] backdrop-blur-md transition-colors sm:w-[216px] sm:px-3 ${
              hud.hitFlash === 'armor'
                ? 'border-sky-400/90 shadow-[0_0_16px_rgba(56,189,248,0.45)]'
                : hud.hitFlash === 'hull'
                ? 'border-rose-500/90 shadow-[0_0_16px_rgba(244,63,94,0.45)]'
                : 'border-cyan-400/26'
            }`}
          >
            <div className="pointer-events-none absolute top-0 left-3 h-[1px] w-10 bg-cyan-300/65" />

            {/* Top Bar: HP */}
            <div className="flex items-center gap-2">
              <span className={`flex shrink-0 items-center ${hpTextClass}`}>
                <Heart className={`h-3 w-3 shrink-0 ${hpPct < 30 ? 'animate-pulse' : ''}`} />
              </span>
              <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                <div
                  data-hp-bar="true"
                  className={`h-full rounded-full transition-all duration-150 ${hpPct < 30 ? 'animate-pulse' : ''}`}
                  style={{
                    width: `${hpPct}%`,
                    background: getHpGradient(hpPct),
                    boxShadow:
                      hpPct < 35
                        ? '0 0 8px rgba(239,68,68,0.75)'
                        : '0 0 6px rgba(16,185,129,0.4)',
                  }}
                />
              </div>
              <span
                className={`font-mono-num w-7 text-right text-[10px] font-bold leading-none ${
                  hpPct < 35 ? 'text-rose-400' : 'text-slate-100/95'
                }`}
              >
                {hud.hp}
              </span>
            </div>

            {/* Bottom Bar: Armor */}
            <div className="flex items-center gap-2">
              <span className={`flex shrink-0 items-center ${armorTextClass}`}>
                <Shield className={`h-3 w-3 shrink-0 ${armorPct > 0 && armorPct < 28 ? 'animate-pulse' : ''}`} />
              </span>
              <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                <div
                  data-armor-bar="true"
                  className={`h-full rounded-full transition-all duration-150 ${armorPct > 0 && armorPct < 25 ? 'animate-pulse' : ''}`}
                  style={{
                    width: `${armorPct}%`,
                    background: getArmorGradient(armorPct),
                    boxShadow:
                      armorPct > 0 && armorPct < 32
                        ? '0 0 8px rgba(234,88,12,0.7)'
                        : armorPct > 0
                        ? '0 0 6px rgba(56,189,248,0.35)'
                        : undefined,
                  }}
                />
              </div>
              <span
                className={`font-mono-num w-7 text-right text-[10px] font-bold leading-none ${
                  armorPct > 0 && armorPct < 32
                    ? 'text-orange-400'
                    : armorPct <= 0
                    ? 'text-white/30'
                    : 'text-slate-100/95'
                }`}
              >
                {hud.armor}
              </span>
            </div>
          </div>
        </div>
        )}

        {/* Top-Center Slot: CrazyGames Banner Ad exclusively in Coin Farm (Missions top-center is completely clean!) */}
        {showCoinFarmBanner && (
          <div className="pointer-events-auto fixed top-2.5 left-1/2 z-20 flex max-w-[calc(100vw-460px)] -translate-x-1/2 items-center justify-center sm:top-3">
            <div
              id="coin-farm-banner-ad"
              data-coin-farm-banner="true"
              className="flex min-h-[50px] min-w-[320px] items-center justify-center overflow-hidden rounded-sm sm:w-[468px] lg:max-w-[728px]"
            />
          </div>
        )}

        {/* Top-Right Corner: Clean Hangar Exit in Coin Farm */}
        <div
          data-hud-top-right="true"
          className="pointer-events-auto flex shrink-0 items-center"
        >
          {isFreeFlight && (
            <button
              type="button"
              tabIndex={-1}
              data-free-flight-exit="true"
              onClick={blurClick(onPause)}
              className="font-racing flex h-[36px] cursor-pointer items-center gap-2 rounded-sm border border-cyan-400/35 bg-[#051024]/76 px-3.5 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-100 shadow-[0_8px_24px_rgba(0,0,0,0.42)] backdrop-blur-md transition hover:border-cyan-300/70 hover:text-white active:scale-95"
            >
              <span>{lang === 'en' ? 'HANGAR · ESC' : 'В АНГАР · ESC'}</span>
            </button>
          )}
        </div>
      </div>

      {/* CENTER: Tactical Avionics Pitch Ladder & Boresight Reticle OR Countdown */}
      <div className="relative z-10 flex flex-1 items-center justify-center">
        {hud.mode === 'countdown' && hud.countdownVal > 0 ? (
          <div className="flex flex-col items-center">
            <div className="font-racing text-7xl font-bold text-[#f05a28] drop-shadow-[0_6px_28px_rgba(0,0,0,0.95)]">
              {hud.countdownVal}
            </div>
          </div>
        ) : (
          hud.mode === 'playing' &&
          !hud.slowMoActive && (
            <div className="relative flex flex-col items-center justify-center">
              <svg
                width="176"
                height="136"
                viewBox="0 0 176 136"
                className="overflow-visible"
                aria-hidden="true"
              >
                {/* Upper & lower pitch ladder ticks */}
                <path
                  d="M52 24 H70 V29 M124 24 H106 V29 M52 112 H70 V107 M124 112 H106 V107"
                  fill="none"
                  stroke={hud.lockedTargetName && missilesReady ? 'rgba(244,63,94,0.65)' : 'rgba(125,211,252,0.34)'}
                  strokeWidth="1.4"
                />
                {/* Horizon reference wings */}
                <path
                  d="M20 68 H52 M124 68 H156 M79 68 H84 L88 73 L92 68 H97"
                  fill="none"
                  stroke={hud.lockedTargetName && missilesReady ? 'rgba(251,113,133,0.85)' : 'rgba(226,232,240,0.42)'}
                  strokeWidth="1.5"
                />
                {/* Targeting Diamond Brackets */}
                {hud.lockedTargetName && missilesReady ? (
                  <g>
                    <polygon
                      points="88,41 115,68 88,95 61,68"
                      fill={hud.lockedTargetKind === 'turret' ? 'rgba(245,158,11,0.12)' : 'rgba(244,63,94,0.08)'}
                      stroke={hud.lockedTargetKind === 'turret' ? '#f59e0b' : '#f43f5e'}
                      strokeWidth="1.9"
                    />
                    <path
                      d="M72 48 L66 48 L66 54 M104 48 L110 48 L110 54 M72 88 L66 88 L66 82 M104 88 L110 88 L110 82"
                      fill="none"
                      stroke={hud.lockedTargetKind === 'turret' ? '#fef08a' : '#fde047'}
                      strokeWidth="1.6"
                    />
                  </g>
                ) : (
                  <circle
                    cx="88"
                    cy="68"
                    r="18"
                    fill="none"
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth="1.2"
                    strokeDasharray="6 6"
                  />
                )}
                <circle
                  cx="88"
                  cy="68"
                  r="2.4"
                  fill={
                    hud.lockedTargetName && missilesReady
                      ? hud.lockedTargetKind === 'turret'
                        ? '#fbbf24'
                        : '#f43f5e'
                      : '#38bdf8'
                  }
                />
              </svg>
            </div>
          )
        )}
      </div>

      {/* Floating Touch-Sensor Virtual Joystick Indicator */}
      {sensor.active && (
        <div
          className="pointer-events-none fixed z-30 -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${sensor.originX}px`, top: `${sensor.originY}px` }}
        >
          <div className="relative flex h-28 w-28 items-center justify-center rounded-full border-2 border-sky-400/50 bg-[#0b0e14]/45">
            <div
              className="h-11 w-11 rounded-full border-2 border-[#f05a28] bg-[#f05a28]/35"
              style={{ transform: `translate(${sensor.dx}px, ${sensor.dy}px)` }}
            />
          </div>
        </div>
      )}

      {/* Floating desktop mouse cursor ring intentionally removed for clean unobstructed flight */}

      {/* GAME-DEV CARGO INTERCEPT PROMPT ([SHIFT] ПЕРЕХВАТИТЬ ГРУЗ) — Missions only */}
      {!isFreeFlight && hud.mode === 'playing' && !hud.slowMoActive && hud.cargoGrabPrompt === 'rival' && (
        <div
          data-hud-cargo-grab-prompt="true"
          className="pointer-events-auto fixed bottom-16 left-1/2 z-30 -translate-x-1/2 select-none sm:bottom-20"
        >
          <button
            type="button"
            tabIndex={-1}
            onClick={blurClick(() => onGrabCargo?.())}
            aria-label={
              lang === 'en'
                ? 'Press Shift to intercept cargo'
                : 'Нажмите Shift для перехвата груза'
            }
            className="group relative flex items-center gap-3 rounded-sm border border-rose-400/75 bg-[#1b0812]/88 px-4 py-2 text-left shadow-[0_0_26px_rgba(244,63,94,0.42)] backdrop-blur-md transition-transform active:scale-95"
          >
            <div className="pointer-events-none absolute top-0 left-1/2 h-[2px] w-20 -translate-x-1/2 bg-rose-300/90" />
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0 animate-bounce">
              <path
                d="M12 19L4.8 10.6L7.6 9.1L10.3 11.4V4H13.7V11.4L16.4 9.1L19.2 10.6L12 19Z"
                fill="#fb7185"
                stroke="#ffe4e6"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            </svg>
            <span className="font-mono-num rounded-[3px] border border-rose-300/85 bg-rose-500/32 px-2.5 py-0.5 text-[11px] font-black tracking-[0.14em] text-rose-50 shadow-[0_0_12px_rgba(244,63,94,0.48)]">
              SHIFT
            </span>
            <span className="font-racing text-[13px] font-bold tracking-[0.06em] text-white sm:text-[14px]">
              {lang === 'en' ? 'INTERCEPT CARGO' : 'ПЕРЕХВАТИТЬ ГРУЗ'}
            </span>
          </button>
        </div>
      )}

      {/* BOTTOM-LEFT CORNER: Glowing Segmented Circular Arc Speedometer (Reference Style) */}
      <div
        data-hud-speedometer="true"
        className="pointer-events-none fixed bottom-3 left-3 z-30 select-none sm:bottom-5 sm:left-5"
      >
        {(() => {
          const maxDialSpeed = Math.max(plane.boostSpeedKmh, 520);
          const speedFrac = Math.min(1, Math.max(0, hud.speedKmh / maxDialSpeed));
          const litSegments = Math.max(1, Math.round(speedFrac * SPEEDO_SEGMENT_COUNT));
          const stepDeg = SPEEDO_SWEEP_DEG / SPEEDO_SEGMENT_COUNT;
          const gapDeg = 2.1;

          return (
            <div className="relative flex h-[132px] w-[132px] items-center justify-center sm:h-[154px] sm:w-[154px]">
              <svg
                viewBox="0 0 160 160"
                className="h-full w-full drop-shadow-[0_0_18px_rgba(34,211,238,0.38)]"
                aria-hidden="true"
              >
                <defs>
                  <radialGradient id="speedoDialBg" cx="50%" cy="48%" r="52%">
                    <stop offset="0%" stopColor="#0b2042" stopOpacity="0.9" />
                    <stop offset="72%" stopColor="#051024" stopOpacity="0.86" />
                    <stop offset="100%" stopColor="#040a18" stopOpacity="0.18" />
                  </radialGradient>
                  <filter id="speedoArcGlow" x="-25%" y="-25%" width="150%" height="150%">
                    <feGaussianBlur stdDeviation="2.1" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {/* Translucent dark sapphire circular backdrop */}
                <circle cx="80" cy="80" r="73" fill="url(#speedoDialBg)" />

                {/* Sweeping open-bottom outer neon bezel arc (matches reference open dial base) */}
                <path
                  d={describeOpenArc(80, 80, 73, 130, 410)}
                  fill="none"
                  stroke={hud.boosting ? 'rgba(251,146,60,0.9)' : 'rgba(56,232,255,0.78)'}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  filter="url(#speedoArcGlow)"
                />

                {/* Subtle inner tactical open arc line */}
                <path
                  d={describeOpenArc(80, 80, 48, 140, 400)}
                  fill="none"
                  stroke="rgba(56,226,255,0.28)"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />

                {/* 24 Segmented Speed Arc Bars: Cyan -> Lime -> Gold -> Orange -> Red */}
                {Array.from({ length: SPEEDO_SEGMENT_COUNT }, (_, idx) => {
                  const sDeg = SPEEDO_START_DEG + idx * stepDeg;
                  const eDeg = sDeg + stepDeg - gapDeg;
                  const isLit = idx < litSegments;
                  const fill = isLit ? getSpeedoSegmentColor(idx, SPEEDO_SEGMENT_COUNT) : 'rgba(71, 140, 195, 0.2)';
                  return (
                    <path
                      key={idx}
                      d={describeArcSegment(80, 80, 52, 68, sDeg, eDeg)}
                      fill={fill}
                      filter={isLit ? 'url(#speedoArcGlow)' : undefined}
                      opacity={isLit ? 1 : 0.72}
                    />
                  );
                })}
              </svg>

              {/* Center Speed Readout */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pt-2.5">
                <span
                  className={`font-racing font-mono-num text-[32px] font-black italic leading-none tracking-[-0.02em] sm:text-[38px] ${
                    hud.boosting
                      ? 'text-[#ffba6b] drop-shadow-[0_0_14px_rgba(251,146,60,0.9)]'
                      : 'text-white drop-shadow-[0_0_12px_rgba(56,226,255,0.7)]'
                  }`}
                >
                  {hud.speedKmh}
                </span>
                <span className="mt-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-cyan-200/90 sm:text-[11px]">
                  {ui.speedUnit}
                </span>
              </div>
            </div>
          );
        })()}
      </div>

      {/* TOP-CENTER: Understated Frameless Live Race Placement (Missions only) */}
      {!isFreeFlight && hud.mode !== 'hangar' && (() => {
        const pal = getPlacementPalette(hud.placement);
        const rankSuffix =
          hud.placement === 1
            ? 'ST'
            : hud.placement === 2
            ? 'ND'
            : hud.placement === 3
            ? 'RD'
            : 'TH';
        return (
          <div
            data-hud-live-placement="true"
            data-placement-rank={hud.placement}
            className="pointer-events-none fixed top-3 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center select-none sm:top-4"
          >
            <div
              className="flex items-baseline gap-1.5 whitespace-nowrap transition-colors duration-500"
              style={{
                color: pal.color,
                textShadow: `0 1px 10px rgba(4, 10, 24, 0.92), 0 0 12px ${pal.glow}`,
              }}
            >
              <span className="font-racing font-mono-num text-[21px] font-extrabold leading-none tracking-[0.02em] sm:text-[24px]">
                {lang === 'en' ? `${hud.placement}${rankSuffix}` : hud.placement}
              </span>
              <span className="font-racing text-[11px] font-bold uppercase leading-none tracking-[0.16em] opacity-85 sm:text-[12px]">
                {lang === 'en' ? 'PLACE' : 'МЕСТО'}
              </span>
            </div>
            <span
              aria-hidden="true"
              className="mt-1 h-[1.5px] w-14 rounded-full transition-colors duration-500 sm:w-16"
              style={{
                background: `linear-gradient(90deg, transparent 0%, ${pal.line} 50%, transparent 100%)`,
              }}
            />

            {/* Clean Top-HUD Boss Bars (Map 3 Spectre 5-hit bar & Map 10 Twin Helios Armor+Hull bars) */}
            {(hud.mode === 'playing' || hud.mode === 'countdown') &&
              (hud.bossHudList?.length ?? 0) > 0 && (
                <div
                  data-hud-boss-bar="true"
                  className="mt-2 flex flex-wrap items-center justify-center gap-2"
                >
                  {hud.bossHudList.map((b) => {
                    const hullFillPct = b.hasArmorHalf
                      ? Math.max(0, Math.min(100, (b.hpPct / 50) * 100))
                      : b.hpPct;
                    const armorFillPct = b.hasArmorHalf
                      ? Math.max(0, Math.min(100, ((b.hpPct - 50) / 50) * 100))
                      : 0;
                    const cardWidth =
                      hud.bossHudList.length > 1
                        ? 'w-[172px] sm:w-[206px]'
                        : 'w-[212px] sm:w-[248px]';
                    return (
                      <div
                        key={b.id}
                        data-hud-boss-entry={b.id}
                        className={`flex ${cardWidth} flex-col gap-1 rounded-sm border px-2.5 py-1.5 shadow-[0_6px_20px_rgba(0,0,0,0.52)] backdrop-blur-md transition-opacity ${
                          b.alive
                            ? 'border-rose-500/45 bg-[#12060d]/80'
                            : 'border-emerald-400/35 bg-[#061812]/72 opacity-70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] leading-none">
                          <span
                            className={`font-racing flex items-center gap-1.5 font-extrabold uppercase tracking-[0.11em] ${
                              b.alive ? 'text-rose-200' : 'text-emerald-300'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                b.alive
                                  ? b.hasArmorHalf && !b.armorBroken
                                    ? 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.95)]'
                                    : 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.95)]'
                                  : 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]'
                              }`}
                            />
                            <span>{b.name}</span>
                          </span>
                          <span
                            className={`font-mono-num font-bold ${
                              b.alive ? 'text-rose-100/90' : 'text-emerald-200'
                            }`}
                          >
                            {b.alive
                              ? `${b.hp} / ${b.maxHp}`
                              : lang === 'en'
                              ? 'DOWN'
                              : 'СБИТ'}
                          </span>
                        </div>

                        {b.hasArmorHalf ? (
                          /* Twin-stage bar: left half crimson Hull (2 hits) + right half cyan Armor (2 hits) */
                          <div className="relative flex h-2 w-full overflow-hidden rounded-full bg-white/10">
                            <div className="relative h-full w-1/2 overflow-hidden border-r border-[#12060d]">
                              <div
                                data-hud-boss-hp-fill="true"
                                className="h-full transition-all duration-150"
                                style={{
                                  width: `${hullFillPct}%`,
                                  background:
                                    'linear-gradient(90deg, #b91c1c 0%, #ef4444 65%, #fb7185 100%)',
                                  boxShadow: '0 0 8px rgba(244,63,94,0.6)',
                                }}
                              />
                            </div>
                            <div className="relative h-full w-1/2 overflow-hidden">
                              <div
                                data-hud-boss-armor-fill="true"
                                className="h-full transition-all duration-150"
                                style={{
                                  width: `${armorFillPct}%`,
                                  background:
                                    'linear-gradient(90deg, #0284c7 0%, #38bdf8 65%, #7dd3fc 100%)',
                                  boxShadow: '0 0 8px rgba(56,189,248,0.65)',
                                }}
                              />
                            </div>
                            <div className="pointer-events-none absolute inset-0 grid grid-cols-4">
                              <span className="border-r border-[#12060d]/85" />
                              <span className="border-r border-[#12060d]/95" />
                              <span className="border-r border-[#12060d]/85" />
                              <span />
                            </div>
                          </div>
                        ) : (
                          <div className="relative h-2 w-full overflow-hidden rounded-full bg-white/10">
                            <div
                              data-hud-boss-hp-fill="true"
                              className="h-full rounded-full transition-all duration-150"
                              style={{
                                width: `${Math.max(0, Math.min(100, b.hpPct))}%`,
                                background:
                                  'linear-gradient(90deg, #b91c1c 0%, #ef4444 55%, #fb923c 100%)',
                                boxShadow: '0 0 10px rgba(244,63,94,0.65)',
                              }}
                            />
                            {b.segments === 5 && (
                              <div className="pointer-events-none absolute inset-0 grid grid-cols-5">
                                <span className="border-r border-[#12060d]/85" />
                                <span className="border-r border-[#12060d]/85" />
                                <span className="border-r border-[#12060d]/85" />
                                <span className="border-r border-[#12060d]/85" />
                                <span />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

            {/* Compact Live Mission Progress Pill (Map 6 Triple Cargo, Map 7 Perma-Boost, Map 8 Flys Belt) */}
            {(hud.mode === 'playing' || hud.mode === 'countdown') && hud.missionProgressPill && (
              <div
                data-hud-mission-pill="true"
                className={`font-racing font-mono-num mt-2 whitespace-nowrap rounded-sm border px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.1em] backdrop-blur-md sm:text-[11px] ${
                  hud.missionContractId === 'core_evac'
                    ? 'border-fuchsia-400/55 bg-[#1b0829]/80 text-fuchsia-100 shadow-[0_0_14px_rgba(192,132,252,0.34)]'
                    : hud.missionContractId === 'elimination'
                    ? 'border-amber-400/55 bg-[#1c1305]/82 text-amber-100 shadow-[0_0_14px_rgba(251,191,36,0.3)]'
                    : 'border-sky-400/45 bg-[#06152b]/78 text-sky-100 shadow-[0_4px_16px_rgba(0,0,0,0.45)]'
                }`}
              >
                {hud.missionProgressPill}
              </div>
            )}
          </div>
        );
      })()}

      {/* BOTTOM-RIGHT CORNER: Circular Missile Button right beside Precision Radial BOOST Dial */}
      <div className="pointer-events-auto fixed right-3 bottom-3 z-30 flex items-end gap-2.5 select-none sm:right-5 sm:bottom-5 sm:gap-3">
        {!isFreeFlight &&
          (() => {
            const totalSlots = Math.max(1, hud.maxMissiles);
            const segCount = totalSlots <= 1 ? 6 : Math.min(totalSlots, 10);
            const litSegs = missilesReady
              ? totalSlots <= 1
                ? segCount
                : Math.min(segCount, Math.max(1, Math.round((hud.missiles / totalSlots) * segCount)))
              : 0;
            const mStartDeg = 144;
            const mSweepDeg = 252;
            const mStepDeg = mSweepDeg / segCount;
            const mGapDeg = totalSlots <= 1 ? 6 : Math.min(8, 22 / segCount);

            return (
              <button
                type="button"
                tabIndex={-1}
                data-fire-missile="true"
                data-hud-missile-indicator="true"
                data-missile-state={missilesReady ? 'ready' : 'empty'}
                aria-label={ui.fireMissileAria}
                onClick={blurClick(onFireMissile)}
                className="group pointer-events-auto relative mb-1 flex h-[76px] w-[76px] shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform active:scale-95 sm:mb-2 sm:h-[88px] sm:w-[88px]"
              >
                {/* Expanding peripheral beacon ring (Green = Shoot now / Amber-Orange = Grab pickup crate) */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-[3px] rounded-full border-2 ${
                    missilesReady
                      ? 'missile-ping-green border-emerald-400/90 shadow-[0_0_16px_rgba(52,211,153,0.75)]'
                      : 'missile-ping-red border-orange-400/95 shadow-[0_0_18px_rgba(251,146,60,0.85)]'
                  }`}
                />

                <svg
                  viewBox="0 0 100 100"
                  className={`relative h-full w-full ${
                    missilesReady ? 'missile-ready-blink' : 'missile-empty-sos'
                  }`}
                  aria-hidden="true"
                >
                  <defs>
                    <radialGradient id="missileGaugeBg" cx="50%" cy="46%" r="54%">
                      {missilesReady ? (
                        <>
                          <stop offset="0%" stopColor="#083827" stopOpacity="0.94" />
                          <stop offset="72%" stopColor="#041914" stopOpacity="0.92" />
                          <stop offset="100%" stopColor="#020c09" stopOpacity="0.28" />
                        </>
                      ) : (
                        <>
                          <stop offset="0%" stopColor="#422006" stopOpacity="0.95" />
                          <stop offset="72%" stopColor="#1c0d04" stopOpacity="0.94" />
                          <stop offset="100%" stopColor="#0b0502" stopOpacity="0.3" />
                        </>
                      )}
                    </radialGradient>
                    <linearGradient id="missileReadyBody" x1="0%" y1="100%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#10b981" />
                      <stop offset="55%" stopColor="#4ade80" />
                      <stop offset="100%" stopColor="#ecfdf5" />
                    </linearGradient>
                    <linearGradient id="missilePickupBody" x1="0%" y1="100%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#f97316" />
                      <stop offset="55%" stopColor="#fbbf24" />
                      <stop offset="100%" stopColor="#fff7ed" />
                    </linearGradient>
                    <filter id="missileGaugeGlow" x="-30%" y="-30%" width="160%" height="160%">
                      <feGaussianBlur stdDeviation="1.9" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>

                  {/* Deep radial cockpit dial backdrop */}
                  <circle cx="50" cy="50" r="45.5" fill="url(#missileGaugeBg)" />

                  {/* Open-bottom outer neon bezel ring (matches Speedometer & Boost dials) */}
                  <path
                    d={describeOpenArc(50, 50, 45.5, 132, 408)}
                    fill="none"
                    stroke={missilesReady ? 'rgba(74,222,128,0.92)' : 'rgba(251,146,60,0.95)'}
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    filter="url(#missileGaugeGlow)"
                  />

                  {/* Segmented ordnance arc bars */}
                  {Array.from({ length: segCount }, (_, idx) => {
                    const sDeg = mStartDeg + idx * mStepDeg;
                    const eDeg = sDeg + mStepDeg - mGapDeg;
                    const isLit = idx < litSegs;
                    return (
                      <path
                        key={idx}
                        d={describeArcSegment(50, 50, 35.5, 41.8, sDeg, eDeg)}
                        fill={
                          isLit
                            ? '#34d399'
                            : missilesReady
                            ? 'rgba(52, 211, 153, 0.2)'
                            : 'rgba(249, 115, 22, 0.22)'
                        }
                        stroke={
                          !missilesReady
                            ? 'rgba(251, 191, 36, 0.52)'
                            : isLit
                            ? 'rgba(220, 252, 231, 0.45)'
                            : 'none'
                        }
                        strokeWidth={!missilesReady ? 0.6 : 0.4}
                        filter={isLit ? 'url(#missileGaugeGlow)' : undefined}
                      />
                    );
                  })}

                  {/* Inner reticle: crisp tactical brackets when ready / orange pickup crate when empty */}
                  {missilesReady ? (
                    <path
                      d="M 31 32 L 31 27 L 36 27 M 64 27 L 69 27 L 69 32 M 69 59 L 69 64 L 64 64 M 36 64 L 31 64 L 31 59"
                      fill="none"
                      stroke="rgba(167,243,208,0.88)"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ) : (
                    <g>
                      {/* Downward glowing chevron mirroring the floating arrow above the track pickup */}
                      <path
                        d="M 45.2 21.8 L 50 25.4 L 54.8 21.8"
                        fill="none"
                        stroke="#fbbf24"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        filter="url(#missileGaugeGlow)"
                      />
                      {/* Outer orange square frame matching worldBuilder.ts pickup crate */}
                      <rect
                        x="33"
                        y="29"
                        width="34"
                        height="34"
                        rx="1.2"
                        fill="rgba(249, 115, 22, 0.14)"
                        stroke="#fb923c"
                        strokeWidth="2.3"
                        filter="url(#missileGaugeGlow)"
                      />
                      {/* Secondary thin inner cyan square hairline */}
                      <rect
                        x="37.4"
                        y="33.4"
                        width="25.2"
                        height="25.2"
                        fill="none"
                        stroke="#38bdf8"
                        strokeOpacity="0.82"
                        strokeWidth="1"
                      />
                      {/* 4 crisp warm-white armored corner blocks */}
                      <rect x="30.6" y="26.6" width="4.8" height="4.8" rx="0.6" fill="#fff7ed" />
                      <rect x="64.6" y="26.6" width="4.8" height="4.8" rx="0.6" fill="#fff7ed" />
                      <rect x="30.6" y="60.6" width="4.8" height="4.8" rx="0.6" fill="#fff7ed" />
                      <rect x="64.6" y="60.6" width="4.8" height="4.8" rx="0.6" fill="#fff7ed" />
                    </g>
                  )}

                  {/* Precision Vector Missile Silhouette (original green when ready / orange crate rocket when empty) */}
                  <g
                    transform={
                      missilesReady
                        ? 'translate(50 45.5) rotate(-45) scale(1.22) translate(-16 -16)'
                        : 'translate(50 46) rotate(-45) scale(0.9) translate(-16 -16)'
                    }
                  >
                    {/* Exhaust flame glow only when ready */}
                    {missilesReady && (
                      <path
                        d="M 1 16 L 8.5 13 L 7 16 L 8.5 19 Z"
                        fill="#fde047"
                        filter="url(#missileGaugeGlow)"
                      />
                    )}
                    {/* Upper/lower stabilizer fins */}
                    <path
                      d="M 9.5 12.5 L 5.5 8.5 L 12.5 11.2 Z M 9.5 19.5 L 5.5 23.5 L 12.5 20.8 Z"
                      fill={missilesReady ? '#34d399' : '#f97316'}
                      fillOpacity="0.96"
                    />
                    {/* Sleek warhead fuselage */}
                    <path
                      d="M 8 13.2 H 21.5 C 25.4 13.2 28.8 14.7 30.8 16 C 28.8 17.3 25.4 18.8 21.5 18.8 H 8 L 6.6 16 Z"
                      fill={missilesReady ? 'url(#missileReadyBody)' : 'url(#missilePickupBody)'}
                      stroke={missilesReady ? '#ecfdf5' : '#fff7ed'}
                      strokeOpacity="0.96"
                      strokeWidth="0.95"
                      strokeLinejoin="round"
                    />
                    {/* Nose cone divider tick */}
                    <line
                      x1="21.5"
                      y1="13.4"
                      x2="21.5"
                      y2="18.6"
                      stroke={missilesReady ? '#065f46' : '#9a3412'}
                      strokeWidth="1.1"
                    />
                  </g>
                </svg>

                {/* Crisp Bottom Open-Arc Ammo Count (0 in glowing orange / N in glowing emerald — zero words!) */}
                <span
                  data-hud-missile-count="true"
                  className={`font-racing font-mono-num pointer-events-none absolute bottom-[5px] text-[15px] font-black leading-none sm:bottom-[6px] sm:text-[17px] ${
                    missilesReady
                      ? 'text-emerald-200 drop-shadow-[0_0_8px_rgba(52,211,153,0.95)]'
                      : 'text-amber-300 drop-shadow-[0_0_9px_rgba(249,115,22,1)]'
                  }`}
                >
                  {hud.missiles}
                </span>
              </button>
            );
          })()}
        {(() => {
          const boostSegCount = 20;
          const startDeg = 140;
          const sweepDeg = 260;
          const stepDeg = sweepDeg / boostSegCount;
          const gapDeg = 2.6;
          const fillPct = Math.min(100, Math.max(0, hud.nitroPct));
          const litSegs = Math.round((fillPct / 100) * boostSegCount);
          const isActiveBoost = hud.boosting;

          const getBoostSegColor = (idx: number): string => {
            if (isActiveBoost) return idx > boostSegCount * 0.6 ? '#fb923c' : '#ff4d4f';
            const frac = idx / Math.max(1, boostSegCount - 1);
            if (frac < 0.5) return '#22e6ff';
            if (frac < 0.78) return '#f59e0b';
            return '#ff5550';
          };

          return (
            <button
              type="button"
              tabIndex={-1}
              data-boost="true"
              data-boost-rmb-mouse="true"
              aria-label={ui.boostAria}
              onClick={blurClick(onTriggerBoost)}
              className={`group relative flex h-[116px] w-[116px] cursor-pointer items-center justify-center rounded-full transition-transform active:scale-95 sm:h-[132px] sm:w-[132px] ${
                isActiveBoost ? 'scale-[1.03]' : boostReady ? 'hover:scale-[1.02]' : 'opacity-68'
              }`}
            >
              <svg
                viewBox="0 0 160 160"
                className={`h-full w-full transition ${
                  isActiveBoost
                    ? 'drop-shadow-[0_0_20px_rgba(255,94,58,0.58)]'
                    : boostReady
                    ? 'drop-shadow-[0_0_16px_rgba(34,211,238,0.34)]'
                    : ''
                }`}
                aria-hidden="true"
              >
                <defs>
                  <radialGradient id="boostPrecisionBg" cx="50%" cy="48%" r="52%">
                    <stop offset="0%" stopColor={isActiveBoost ? '#241221' : '#0b2042'} stopOpacity="0.9" />
                    <stop offset="72%" stopColor={isActiveBoost ? '#140b18' : '#051024'} stopOpacity="0.86" />
                    <stop offset="100%" stopColor="#040a18" stopOpacity="0.18" />
                  </radialGradient>
                  <linearGradient id="precisionRmbGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={isActiveBoost ? '#ffd08a' : '#ff8a80'} />
                    <stop offset="55%" stopColor={isActiveBoost ? '#ff5733' : '#ff3b47'} />
                    <stop offset="100%" stopColor="#e11d48" />
                  </linearGradient>
                  <filter id="boostDialGlow" x="-25%" y="-25%" width="150%" height="150%">
                    <feGaussianBlur stdDeviation="2.0" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {/* Translucent dark sapphire circular backdrop (matches speedometer exactly) */}
                <circle cx="80" cy="80" r="73" fill="url(#boostPrecisionBg)" />

                {/* Open-bottom hairline neon bezel arc */}
                <path
                  d={describeOpenArc(80, 80, 73, 130, 410)}
                  fill="none"
                  stroke={isActiveBoost ? 'rgba(255,112,67,0.88)' : boostReady ? 'rgba(56,232,255,0.68)' : 'rgba(148,163,184,0.28)'}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  filter="url(#boostDialGlow)"
                />

                {/* Subtle inner reference ring */}
                <path
                  d={describeOpenArc(80, 80, 49, 140, 400)}
                  fill="none"
                  stroke={isActiveBoost ? 'rgba(255,138,101,0.34)' : 'rgba(56,226,255,0.24)'}
                  strokeWidth="1.1"
                  strokeLinecap="round"
                />

                {/* 20 Ultra-Clean Segmented Boost Energy Arc Ticks */}
                {Array.from({ length: boostSegCount }, (_, idx) => {
                  const sDeg = startDeg + idx * stepDeg;
                  const eDeg = sDeg + stepDeg - gapDeg;
                  const isLit = idx < litSegs;
                  return (
                    <path
                      key={idx}
                      d={describeArcSegment(80, 80, 54, 67, sDeg, eDeg)}
                      fill={isLit ? getBoostSegColor(idx) : 'rgba(71, 140, 195, 0.18)'}
                      filter={isLit ? 'url(#boostDialGlow)' : undefined}
                      opacity={isLit ? 0.96 : 0.65}
                    />
                  );
                })}

                {/* Ultra-clean minimalist precision vector mouse (ONLY right-click quadrant glows crimson-amber!) */}
                <g transform="translate(61, 46)">
                  {/* Outer thin glass mouse capsule */}
                  <rect
                    x="1"
                    y="1"
                    width="36"
                    height="50"
                    rx="17"
                    fill="rgba(7, 16, 34, 0.88)"
                    stroke={isActiveBoost ? 'rgba(255,190,140,0.85)' : boostReady ? 'rgba(186,230,253,0.72)' : 'rgba(148,163,184,0.38)'}
                    strokeWidth="1.7"
                  />

                  {/* Subtle muted left button */}
                  <path
                    d="M 19 2.2 H 18 C 9.2 2.2 2.2 9.2 2.2 18 V 23.5 H 19 Z"
                    fill="rgba(148, 163, 184, 0.08)"
                  />

                  {/* Glowing RIGHT-CLICK BOOST QUADRANT (minimal, razor sharp, zero cartoon flame!) */}
                  <path
                    d="M 19 2.2 H 20 C 28.8 2.2 35.8 9.2 35.8 18 V 23.5 H 19 Z"
                    fill={boostReady || isActiveBoost ? 'url(#precisionRmbGrad)' : 'rgba(100,116,139,0.28)'}
                    filter={boostReady || isActiveBoost ? 'url(#boostDialGlow)' : undefined}
                  />

                  {/* Crisp specular hairline reflection inside lit RMB quadrant */}
                  {(boostReady || isActiveBoost) && (
                    <path
                      d="M 22.5 5.4 C 28.5 6.0 32.6 10.6 33.1 16.5"
                      fill="none"
                      stroke="rgba(255,255,255,0.72)"
                      strokeWidth="1.35"
                      strokeLinecap="round"
                    />
                  )}

                  {/* Hairline button divider seams */}
                  <line
                    x1="2.2"
                    y1="23.5"
                    x2="35.8"
                    y2="23.5"
                    stroke={isActiveBoost ? 'rgba(255,200,150,0.75)' : 'rgba(186,230,253,0.45)'}
                    strokeWidth="1.2"
                  />
                  <line
                    x1="19"
                    y1="2.2"
                    x2="19"
                    y2="23.5"
                    stroke={isActiveBoost ? 'rgba(255,200,150,0.75)' : 'rgba(186,230,253,0.45)'}
                    strokeWidth="1.2"
                  />

                  {/* Minimalist scroll wheel capsule */}
                  <rect
                    x="17"
                    y="8.5"
                    width="4"
                    height="9.5"
                    rx="2"
                    fill="#051024"
                    stroke={boostReady || isActiveBoost ? 'rgba(255,255,255,0.82)' : 'rgba(148,163,184,0.45)'}
                    strokeWidth="1.2"
                  />
                </g>
              </svg>

              {/* Crisp minimalist BOOST + % readout neatly inside open bottom arc */}
              <div className="pointer-events-none absolute bottom-[12px] flex flex-col items-center leading-none sm:bottom-[14px]">
                <span
                  className={`font-racing text-[9.5px] font-black italic uppercase tracking-[0.18em] sm:text-[10.5px] ${
                    isActiveBoost
                      ? 'text-orange-300 drop-shadow-[0_0_8px_rgba(251,146,60,0.8)]'
                      : boostReady
                      ? 'text-cyan-200/95'
                      : 'text-slate-500'
                  }`}
                >
                  BOOST
                </span>
                <span
                  className={`font-mono-num mt-0.5 text-[9px] font-bold ${
                    isActiveBoost ? 'text-amber-200' : boostReady ? 'text-white/80' : 'text-slate-500'
                  }`}
                >
                  {hud.nitroPct}%
                </span>
              </div>
            </button>
          );
        })()}
      </div>
    </div>
  );
};
