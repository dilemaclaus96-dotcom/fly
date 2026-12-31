import React, { useEffect, useRef, useState } from 'react';
import {
  Heart,
  Shield,
} from 'lucide-react';
import { MapDef, PlaneDef } from '../game/airCatalog';
import { AppLang, getUiStrings } from '../game/airI18n';
import { AirHudSnapshot } from '../game/airRaceEngine';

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

export const AirFlightHud: React.FC<AirFlightHudProps> = ({
  hud,
  plane,
  lang,
  onTouchSteer,
  onTriggerBoost,
  onFireMissile,
  onGrabCargo,
  onRiskDecision,
}) => {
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

      {/* TOP ROW — Compact Sleek Sapphire-Glass HP/Armor Bars + Minimalist Missile Frame (No Pause Button!) */}
      <div className="relative z-20 flex items-start justify-between gap-3">
        {/* Compact Vitals Module matching Bottom-Left Speedometer's hairline cyan glass language */}
        <div
          data-hud-vitals="true"
          className={`relative flex w-[184px] flex-col gap-1.5 rounded-sm border bg-[#051024]/72 px-2.5 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.42)] backdrop-blur-md transition-colors sm:w-[216px] sm:px-3 ${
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

        {/* TOP-CENTER Single Crisp Directional Arrow for Ship Components, Energy Cores & Rockets */}
        {hud.mode === 'playing' &&
          !hud.slowMoActive &&
          hud.upcomingHint &&
          (hud.upcomingHint.kind === 'component_pickup' ||
            hud.upcomingHint.kind === 'core_pickup' ||
            hud.upcomingHint.kind === 'rocket_high' ||
            hud.upcomingHint.kind === 'rocket_low' ||
            hud.upcomingHint.kind === 'rocket_lava' ||
            hud.upcomingHint.kind === 'rocket_water' ||
            hud.upcomingHint.kind === 'tunnel_rocket') && (
            <div
              data-hud-rocket-top-indicator="true"
              className={`pointer-events-none absolute top-11 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-xl border bg-[#06132b]/88 px-3.5 py-1.5 shadow-[0_6px_22px_rgba(0,0,0,0.48)] backdrop-blur-md ${
                hud.upcomingHint.kind === 'component_pickup'
                  ? 'border-cyan-400/65'
                  : hud.upcomingHint.kind === 'core_pickup'
                  ? 'border-fuchsia-400/65'
                  : 'border-amber-400/55'
              }`}
            >
              {/* Single sleek directional arrow (replaces double chevron!) */}
              <span
                className="flex items-center"
                style={{
                  transform:
                    hud.upcomingHint.dir === 'right'
                      ? 'rotate(90deg)'
                      : hud.upcomingHint.dir === 'left'
                      ? 'rotate(-90deg)'
                      : hud.upcomingHint.dir === 'down'
                      ? 'rotate(180deg)'
                      : 'rotate(0deg)',
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M12 4L19 14H14.5V20H9.5V14H5L12 4Z"
                    fill={
                      hud.upcomingHint.kind === 'component_pickup'
                        ? '#38e8ff'
                        : hud.upcomingHint.kind === 'core_pickup'
                        ? '#e879f9'
                        : '#fbbf24'
                    }
                  />
                </svg>
              </span>
              <span
                className={`font-mono-num text-[11px] font-bold tracking-wider uppercase ${
                  hud.upcomingHint.kind === 'component_pickup'
                    ? 'text-cyan-100'
                    : hud.upcomingHint.kind === 'core_pickup'
                    ? 'text-fuchsia-100'
                    : 'text-amber-100'
                }`}
              >
                {hud.upcomingHint.kind === 'component_pickup'
                  ? lang === 'en'
                    ? 'COMBAT MODULE'
                    : 'БОЕВОЙ МОДУЛЬ'
                  : hud.upcomingHint.kind === 'core_pickup'
                  ? lang === 'en'
                    ? 'ENERGY CORE'
                    : 'ЭНЕРГОЯДРО'
                  : lang === 'en'
                  ? 'MISSILE'
                  : 'РАКЕТА'}
                {typeof hud.upcomingHint.distM === 'number' ? ` · ${hud.upcomingHint.distM}M` : ''}
              </span>
            </div>
          )}

        {/* Compact Sapphire-Glass Mission Objective / Boss HP / Holo-Card Tracker */}
        {hud.mode === 'playing' && !hud.slowMoActive && hud.missionObjectiveText && (
          <div
            data-hud-mission-pill="true"
            className="pointer-events-none mx-auto hidden flex-col items-center gap-1 rounded-sm border border-cyan-400/30 bg-[#051024]/76 px-3.5 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.45)] backdrop-blur-md sm:flex"
          >
            <div className="flex items-center gap-2.5 text-[10px] font-bold uppercase tracking-[0.12em]">
              <span className="text-cyan-300/90">{hud.missionBadge}</span>
              <span className="h-2.5 w-px bg-white/15" />
              <span className="font-mono-num text-white">{hud.missionObjectiveText}</span>
              {hud.cardsCollectedInFlight > 0 && (
                <>
                  <span className="h-2.5 w-px bg-white/15" />
                  <span className="font-mono-num text-amber-300">
                    +{hud.cardsCollectedInFlight} {lang === 'en' ? 'CARD' : 'КАРТА'}
                  </span>
                </>
              )}
              {hud.energyShieldActive && (
                <>
                  <span className="h-2.5 w-px bg-white/15" />
                  <span className="text-sky-300">
                    {lang === 'en' ? 'SHIELD' : 'ЩИТ'}
                  </span>
                </>
              )}
            </div>
            {hud.bossName && hud.bossHpPct > 0 && (
              <div className="flex w-52 items-center gap-2">
                <span className="font-racing text-[9px] font-extrabold uppercase tracking-wider text-rose-300">
                  {hud.bossName}
                </span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/12">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-rose-500 via-pink-500 to-amber-300 transition-all duration-150"
                    style={{ width: `${hud.bossHpPct}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Top-Right Corner: Sleek Precision Missile Counter (matches speedometer glass, NO Pause button!) */}
        <div
          data-hud-top-right="true"
          className="pointer-events-auto flex shrink-0 items-center"
        >
          <button
            type="button"
            tabIndex={-1}
            data-fire-missile="true"
            data-hud-missiles-top="true"
            aria-label={ui.fireMissileAria}
            onClick={blurClick(onFireMissile)}
            className={`group relative flex h-[36px] min-w-[104px] cursor-pointer select-none items-center justify-between gap-2.5 rounded-sm border bg-[#051024]/74 px-3 shadow-[0_8px_24px_rgba(0,0,0,0.42)] backdrop-blur-md transition active:scale-95 sm:h-[38px] sm:min-w-[114px] ${
              missilesReady && hud.lockedTargetName
                ? 'border-rose-400/80 shadow-[0_0_16px_rgba(244,63,94,0.42)]'
                : missilesReady
                ? 'border-cyan-400/34 shadow-[0_0_14px_rgba(34,211,238,0.2)]'
                : 'border-white/12 opacity-60'
            }`}
          >
            <div className="pointer-events-none absolute top-0 right-2.5 h-[1px] w-7 bg-cyan-300/60" />
            <span className="relative z-10 flex items-center gap-1">
              {/* Ultra-clean minimalist geometric vector missile silhouette */}
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <path
                  d="M19.8 4.2L15.4 5.1L8.1 12.4L11.6 15.9L18.9 8.6L19.8 4.2Z"
                  fill={missilesReady ? (hud.lockedTargetName ? '#fb7185' : '#22e6ff') : '#64748b'}
                  fillOpacity={missilesReady ? '0.92' : '0.45'}
                />
                <path
                  d="M8.1 12.4L4.4 12.8L6.8 15.2L8.8 17.2L11.2 19.6L11.6 15.9"
                  stroke={missilesReady ? (hud.lockedTargetName ? '#fda4af' : '#bae6fd') : '#64748b'}
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <line
                  x1="5.2"
                  y1="18.8"
                  x2="3.2"
                  y2="20.8"
                  stroke={missilesReady ? '#f8fafc' : '#475569'}
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
              {hud.salvoSize >= 2 && (
                <span className="font-mono-num text-[9px] font-extrabold text-cyan-300">×2</span>
              )}
            </span>
            <span
              className={`font-racing font-mono-num relative z-10 text-[16px] font-black italic leading-none tracking-[0.03em] sm:text-[18px] ${
                missilesReady
                  ? 'text-white drop-shadow-[0_0_8px_rgba(56,226,255,0.45)]'
                  : 'text-white/40'
              }`}
            >
              {hud.missiles}
              <span className="mx-1 text-[11px] font-semibold not-italic text-cyan-300/65">/</span>
              <span className="text-[13px] font-bold text-slate-300/85 sm:text-[14px]">{hud.maxMissiles}</span>
            </span>
          </button>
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
                      fill="rgba(244,63,94,0.08)"
                      stroke="#f43f5e"
                      strokeWidth="1.8"
                    />
                    <path
                      d="M72 48 L66 48 L66 54 M104 48 L110 48 L110 54 M72 88 L66 88 L66 82 M104 88 L110 88 L110 82"
                      fill="none"
                      stroke="#fde047"
                      strokeWidth="1.5"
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
                  fill={hud.lockedTargetName && missilesReady ? '#f43f5e' : '#38bdf8'}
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

      {/* RISK RUN («КУШ-ЗАБЕГ») TWIN PORTAL FORK CHOICE ([1] GREEN CASH OUT vs [2] RED ×2) */}
      {hud.mode === 'playing' && !hud.slowMoActive && hud.riskRunForkActive && (
        <div
          data-hud-risk-fork="true"
          className="pointer-events-auto fixed bottom-7 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 select-none"
        >
          <button
            type="button"
            tabIndex={-1}
            data-risk-cashout="true"
            onClick={blurClick(() => onRiskDecision?.('cashout'))}
            className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-emerald-400/85 bg-[#052019]/92 px-4 py-2.5 text-center shadow-[0_0_26px_rgba(16,185,129,0.45)] backdrop-blur-md transition hover:scale-105 active:scale-95"
          >
            <span className="font-mono-num text-[10px] font-black uppercase tracking-[0.16em] text-emerald-300">
              [1] {lang === 'en' ? 'LEFT PORTAL' : 'ЛЕВЫЙ ПОРТАЛ'}
            </span>
            <span className="font-racing text-sm font-extrabold uppercase text-white">
              {lang === 'en' ? 'CASH OUT SAFE' : 'ЗАБРАТЬ КУШ'}
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-risk-continue="true"
            onClick={blurClick(() => onRiskDecision?.('continue'))}
            className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-[#ff245c]/90 bg-[#240612]/92 px-4 py-2.5 text-center shadow-[0_0_28px_rgba(255,36,92,0.52)] backdrop-blur-md transition hover:scale-105 active:scale-95"
          >
            <span className="font-mono-num text-[10px] font-black uppercase tracking-[0.16em] text-rose-300">
              [2] {lang === 'en' ? 'RIGHT PORTAL' : 'ПРАВЫЙ ПОРТАЛ'}
            </span>
            <span className="font-racing text-sm font-extrabold uppercase text-white">
              {lang === 'en' ? `PUSH ×2 (WAVE ${hud.riskRunWave + 1})` : `ДАЛЬШЕ ×2 (ВОЛНА ${hud.riskRunWave + 1})`}
            </span>
          </button>
        </div>
      )}

      {/* GAME-DEV CARGO INTERCEPT PROMPT ([SHIFT] ПЕРЕХВАТИТЬ ГРУЗ) — Crimson-glass matching softened red arrow */}
      {hud.mode === 'playing' && !hud.slowMoActive && hud.cargoGrabPrompt === 'rival' && (
        <div
          data-hud-cargo-grab-prompt="true"
          className="pointer-events-auto fixed bottom-6 left-1/2 z-30 -translate-x-1/2 select-none sm:bottom-8"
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

      {/* BOTTOM-RIGHT CORNER: Ultra-Clean Precision Radial BOOST Dial (matches Speedometer's exact design grammar) */}
      <div className="pointer-events-auto fixed right-3 bottom-3 z-30 select-none sm:right-5 sm:bottom-5">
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
