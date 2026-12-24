import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Flame,
  Heart,
  Pause,
  Rocket,
  Shield,
  Skull,
  Target,
} from 'lucide-react';
import { MapDef, PlaneDef } from '../game/airCatalog';
import { AppLang, getLocalizedMission, getLocalizedPlane, getUiStrings } from '../game/airI18n';
import { AirHudSnapshot } from '../game/airRaceEngine';
import { FlysCoin } from './FlysCoin';

interface AirFlightHudProps {
  hud: AirHudSnapshot;
  plane: PlaneDef;
  map: MapDef;
  lang: AppLang;
  onPause: () => void;
  onTouchSteer: (x: number, y: number) => void;
  onTriggerBoost: () => void;
  onFireMissile: () => void;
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

export const AirFlightHud: React.FC<AirFlightHudProps> = ({
  hud,
  plane,
  map,
  lang,
  onPause,
  onTouchSteer,
  onTriggerBoost,
  onFireMissile,
}) => {
  const ui = getUiStrings(lang);
  const locPlane = getLocalizedPlane(plane, lang);
  const locMission = getLocalizedMission(map, lang);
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

      {/* TOP ROW — Compact HP & Armor Top-Left, Ultra-Slim Progress Center, Minimal Camera Top-Right */}
      <div className="relative z-20 flex items-start justify-between gap-2">
        {/* Top-Left Corner: Chamfered Vitals Panel */}
        <div
          data-hud-vitals="true"
          className={`hud-chamfer relative flex w-[212px] flex-col gap-1.5 border bg-[#0d111a]/92 px-3 py-2.5 shadow-xl transition-colors sm:w-[236px] ${
            hud.hitFlash === 'armor'
              ? 'border-sky-400 shadow-[0_0_16px_rgba(56,189,248,0.45)]'
              : hud.hitFlash === 'hull'
              ? 'border-rose-500 shadow-[0_0_16px_rgba(244,63,94,0.45)]'
              : 'border-white/14'
          }`}
        >
          <div className="pointer-events-none absolute top-0 right-3 h-[2px] w-10 bg-sky-400/75" />
          {/* Compact Rank · Kills · Collected Flys */}
          <div className="flex items-center justify-between text-xs leading-none">
            <div className="flex items-baseline gap-1">
              <span
                className={`font-racing font-mono-num text-xl font-bold ${
                  hud.placement === 1
                    ? 'text-[#f05a28]'
                    : hud.placement <= 3
                    ? 'text-[#f5c249]'
                    : 'text-[#f6f3ee]'
                }`}
              >
                {hud.placement}
              </span>
              <span className="font-mono-num text-[10px] font-semibold text-[#9aa3b2]">
                /{hud.totalRacers}
              </span>
            </div>

            <div className="font-mono-num flex items-center gap-2.5 text-[11px]">
              <span className="flex items-center gap-0.5 font-bold text-rose-400">
                <Skull className="h-3 w-3" />
                {hud.kills}
              </span>
              <span
                data-coins-earned="true"
                className="inline-flex items-center gap-1 font-bold text-[#f5c249]"
              >
                <span>+{hud.coinFlys}</span>
                <FlysCoin size="xs" />
              </span>
            </div>
          </div>

          {/* Жизнь (HP) — shifts smoothly green -> amber -> intense red */}
          <div>
            <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-[0.09em]">
              <span className={`flex items-center gap-1 transition-colors ${hpTextClass}`}>
                <Heart className={`h-2.5 w-2.5 ${hpPct < 30 ? 'animate-pulse' : ''}`} />
                {ui.hpLabel}
              </span>
              <span className={`font-mono-num ${hpPct < 35 ? 'text-rose-400 font-extrabold' : 'text-[#edf2f7]'}`}>
                {hud.hp}
              </span>
            </div>
            <div className="mt-0.5 h-2 w-full overflow-hidden bg-white/10">
              <div
                data-hp-bar="true"
                className={`h-full transition-all duration-150 ${hpPct < 30 ? 'animate-pulse' : ''}`}
                style={{
                  width: `${hpPct}%`,
                  background: getHpGradient(hpPct),
                  boxShadow: hpPct < 35 ? '0 0 10px rgba(239,68,68,0.65)' : undefined,
                }}
              />
            </div>
          </div>

          {/* Броня (Armor) — absorbs 100% first, shifts smoothly sky -> amber -> intense orange */}
          <div>
            <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-[0.09em]">
              <span className={`flex items-center gap-1 transition-colors ${armorTextClass}`}>
                <Shield className={`h-2.5 w-2.5 ${armorPct > 0 && armorPct < 28 ? 'animate-pulse' : ''}`} />
                {ui.armorHudLabel}
              </span>
              <span className={`font-mono-num ${armorPct > 0 && armorPct < 32 ? 'text-orange-400 font-extrabold' : armorPct <= 0 ? 'text-white/35' : 'text-[#edf2f7]'}`}>
                {hud.armor}
              </span>
            </div>
            <div className="mt-0.5 h-2 w-full overflow-hidden bg-white/10">
              <div
                data-armor-bar="true"
                className={`h-full transition-all duration-150 ${armorPct > 0 && armorPct < 25 ? 'animate-pulse' : ''}`}
                style={{
                  width: `${armorPct}%`,
                  background: getArmorGradient(armorPct),
                  boxShadow: armorPct > 0 && armorPct < 32 ? '0 0 10px rgba(234,88,12,0.72)' : undefined,
                }}
              />
            </div>
          </div>
        </div>

        {/* Top-Center: Tactical Track Progress Strip + Ephemeral Callouts */}
        <div className="hidden flex-1 flex-col items-center px-2 pt-1 md:flex">
          <div className="hud-chamfer-sm flex items-center gap-2.5 border border-white/14 bg-[#0d111a]/88 px-3.5 py-1 text-[10px] font-bold">
            <span className="font-mono-num text-[9px] tracking-[0.14em] text-sky-400/90">
              {ui.distLabel}
            </span>
            <div className="h-1.5 w-36 overflow-hidden bg-white/12 lg:w-52">
              <div
                className="h-full bg-gradient-to-r from-sky-400 via-[#f5c249] to-[#f05a28] transition-all duration-150"
                style={{ width: `${hud.progressPct}%` }}
              />
            </div>
            <span className="font-mono-num text-[#edf2f7]">{hud.progressPct}%</span>
            <span className="font-mono-num text-[9px] text-[#94a3b8]">
              {hud.distToFinishKm.toFixed(1)} {ui.kmUnit}
            </span>
          </div>

          {/* Live Mission Objective Counter */}
          <div
            data-hud-mission="true"
            className={`hud-chamfer-sm mt-1.5 flex items-center gap-2 border px-3 py-0.5 text-[10px] font-bold tracking-[0.06em] transition-colors ${
              hud.missionCompleted
                ? 'border-emerald-400/70 bg-emerald-950/80 text-emerald-300'
                : 'border-[#f5c249]/35 bg-[#0d111a]/82 text-[#fde68a]'
            }`}
          >
            {hud.missionCompleted ? (
              <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-400" />
            ) : (
              <Target className="h-3 w-3 shrink-0 text-[#f5c249]" />
            )}
            <span className="max-w-[210px] truncate">{locMission.desc}</span>
            <span className="font-mono-num text-[10px] font-extrabold">
              {hud.missionCompleted && map.mission.type !== 'clean_finish'
                ? ui.missionDone
                : map.mission.type === 'survive_armor'
                ? `${hud.missionCurrent}/${hud.missionTarget}%`
                : map.mission.type === 'boost_time'
                ? `${hud.missionCurrent}/${hud.missionTarget}${lang === 'en' ? 's' : 'с'}`
                : `${hud.missionCurrent}/${hud.missionTarget}`}
            </span>
          </div>

          {hud.slowMoActive && (
            <div className="hud-chamfer-sm font-racing mt-2 border border-[#f05a28] bg-[#160b09]/95 px-4 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#ff7648]">
              {ui.directHit}
            </div>
          )}

          {hud.incomingAlert && !hud.slowMoActive && (
            <div className="hud-chamfer-sm font-racing mt-2 border border-rose-500 bg-[#2a0912]/94 px-4 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-rose-200 shadow-[0_0_20px_rgba(244,63,94,0.45)]">
              {ui.incomingMissileHud}
            </div>
          )}

          {hud.eventBanner && !hud.slowMoActive && !hud.incomingAlert && (
            <div
              className={`hud-chamfer-sm mt-2 border px-4 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${
                hud.eventTone === 'gold'
                  ? 'border-[#f5c249]/65 bg-[#12100a]/94 text-[#fde047]'
                  : hud.eventTone === 'rose'
                  ? 'border-rose-400/65 bg-[#170b10]/94 text-rose-300'
                  : 'border-sky-400/65 bg-[#0a121b]/94 text-sky-300'
              }`}
            >
              {hud.eventBanner}
            </div>
          )}

          {hud.takedownBadgeActive && hud.takedownSeq > 0 && (
            <div
              key={hud.takedownSeq}
              data-takedown-badge="true"
              className="hud-chamfer-sm mt-2 flex items-center gap-1.5 border border-[#f5c249]/85 bg-[#16100a]/95 px-3.5 py-1 text-[#fde047] shadow-[0_0_22px_rgba(245,194,73,0.45)]"
            >
              <Skull className="h-4 w-4 text-rose-400" />
              <span className="font-racing font-mono-num text-base font-extrabold tracking-[0.04em]">
                -1
              </span>
            </div>
          )}

          {hud.mode === 'playing' && !hud.slowMoActive && hud.upcomingHint && (
            <div
              data-hud-hint={hud.upcomingHint.kind}
              className={`hud-chamfer-sm mt-2 flex items-center gap-2.5 border px-3 py-1 backdrop-blur-sm transition-all ${
                hud.upcomingHint.tone === 'red'
                  ? 'border-rose-500/75 bg-[#2a0710]/68 text-rose-200 shadow-[0_0_24px_rgba(244,63,94,0.4)]'
                  : hud.upcomingHint.tone === 'gold'
                  ? 'border-amber-400/75 bg-[#1a1306]/64 text-amber-200 shadow-[0_0_20px_rgba(251,191,36,0.3)]'
                  : 'border-sky-400/75 bg-[#071526]/64 text-sky-200 shadow-[0_0_20px_rgba(56,189,248,0.3)]'
              }`}
            >
              <div
                className={`flex h-6 w-6 items-center justify-center border ${
                  hud.upcomingHint.tone === 'red'
                    ? 'border-rose-400/80 bg-rose-500/25 text-rose-200'
                    : hud.upcomingHint.tone === 'gold'
                    ? 'border-amber-400/80 bg-amber-400/20 text-amber-200'
                    : 'border-sky-400/80 bg-sky-400/20 text-sky-200'
                }`}
              >
                {hud.upcomingHint.dir === 'up' ? (
                  <ArrowUp className="h-3.5 w-3.5 animate-bounce" />
                ) : hud.upcomingHint.dir === 'down' ? (
                  <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
                ) : hud.upcomingHint.dir === 'left' ? (
                  <ArrowLeft className="h-3.5 w-3.5 animate-pulse" />
                ) : (
                  <ArrowRight className="h-3.5 w-3.5 animate-pulse" />
                )}
              </div>
              {(hud.upcomingHint.kind.startsWith('rocket') ||
                hud.upcomingHint.kind === 'tunnel_rocket') && (
                <div
                  className={`flex h-6 w-6 items-center justify-center border ${
                    hud.upcomingHint.tone === 'red'
                      ? 'border-rose-400/80 bg-rose-600/35 text-rose-100'
                      : 'border-amber-400/80 bg-amber-500/25 text-amber-100'
                  }`}
                >
                  <Rocket className="h-3.5 w-3.5" />
                </div>
              )}
              <span className="font-racing text-[11px] font-bold uppercase tracking-[0.11em]">
                {hud.upcomingHint.label}
              </span>
            </div>
          )}
        </div>

        {/* Top-Right: Subtle spacer keeps progress bar centered */}
        <div className="pointer-events-none flex w-[84px] items-center justify-end" aria-hidden="true" />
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

      {/* Floating Desktop Mouse Flight Cursor Ring */}
      {hud.mode === 'playing' && hud.mouseSteerActive && !sensor.active && !hud.slowMoActive && (
        <div
          className="pointer-events-none fixed z-10 -translate-x-1/2 -translate-y-1/2"
          style={{
            left: `${50 + hud.mouseCursorX * 44}%`,
            top: `${50 - hud.mouseCursorY * 44}%`,
          }}
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#f05a28]/80">
            <div className="h-1.5 w-1.5 rounded-full bg-[#f05a28]" />
          </div>
        </div>
      )}

      {/* BOTTOM-RIGHT VERTICAL STACK: MISSILES -> AFTERBURNER -> PAUSE */}
      <div className="pointer-events-auto fixed right-3 bottom-3 z-30 flex flex-col items-center gap-2.5 sm:right-5 sm:bottom-4">
        {/* Missile Launch Button */}
        <button
          type="button"
          tabIndex={-1}
          data-fire-missile="true"
          aria-label={ui.fireMissileAria}
          onClick={blurClick(onFireMissile)}
          className={`relative flex h-15 w-15 cursor-pointer select-none flex-col items-center justify-center rounded-full border-2 shadow-xl transition active:scale-95 sm:h-[68px] sm:w-[68px] ${
            missilesReady && hud.lockedTargetName
              ? 'border-[#f05a28] bg-rose-600 text-white shadow-[0_0_24px_rgba(225,29,72,0.55)]'
              : missilesReady
              ? 'border-rose-500/85 bg-[#181219]/92 text-rose-400 hover:bg-[#231620]'
              : 'border-white/14 bg-[#101520]/85 text-white/30'
          }`}
        >
          {hud.salvoSize >= 2 && (
            <span
              className={`font-mono-num absolute -top-1 -right-1 rounded-xs px-1 py-0.5 text-[9px] font-bold leading-none ${
                missilesReady ? 'bg-[#f05a28] text-white' : 'bg-[#0b0e14] text-white/40'
              }`}
            >
              ×2
            </span>
          )}
          <Rocket className="h-5 w-5 sm:h-6 sm:w-6" />
          <span
            className={`font-mono-num mt-0.5 text-[11px] font-bold leading-none ${
              missilesReady ? 'text-white' : 'text-white/35'
            }`}
          >
            {hud.missiles}
          </span>
        </button>

        {/* Afterburner Boost Button */}
        <button
          type="button"
          tabIndex={-1}
          data-boost="true"
          aria-label={ui.boostAria}
          onClick={blurClick(onTriggerBoost)}
          className={`flex h-13 w-13 cursor-pointer select-none flex-col items-center justify-center rounded-full border-2 shadow-xl transition active:scale-95 sm:h-[56px] sm:w-[56px] ${
            hud.boosting
              ? 'border-[#f05a28] bg-[#f05a28] text-white shadow-[0_0_20px_rgba(232,80,30,0.55)]'
              : boostReady
              ? 'border-sky-400/85 bg-[#0d111a]/92 text-sky-400 hover:bg-[#131d2c]'
              : 'border-white/12 bg-[#101520]/80 text-white/30'
          }`}
        >
          <Flame className="h-4 w-4 sm:h-5 sm:w-5" />
          <span className="font-mono-num mt-0.5 text-[9px] font-bold leading-none">
            {hud.nitroPct}%
          </span>
        </button>

        {/* Pause Button */}
        <button
          type="button"
          tabIndex={-1}
          data-pause-btn="true"
          aria-label={ui.pauseAria}
          onClick={blurClick(onPause)}
          className="mt-0.5 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/16 bg-[#0d111a]/90 text-[#cbd5e1] shadow-lg transition hover:border-white/35 hover:text-white active:scale-95"
        >
          <Pause className="h-4 w-4" />
        </button>
      </div>

      {/* BOTTOM-CENTER: Chamfered Avionics Speedometer + Afterburner Bar */}
      <div className="relative z-20 flex items-end justify-center">
        <div className="hud-chamfer relative flex items-center gap-3.5 border border-white/14 bg-[#0d111a]/92 px-4 py-2 shadow-xl">
          <div className="pointer-events-none absolute top-0 left-3 h-[2px] w-8 bg-[#f05a28]/85" />
          <div className="flex items-baseline gap-1.5">
            <span
              className={`font-racing font-mono-num text-2xl font-bold leading-none ${
                hud.boosting ? 'text-[#f05a28]' : 'text-[#edf2f7]'
              }`}
            >
              {hud.speedKmh}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-[0.06em] text-[#8c9ab0]">
              {ui.speedUnit}
            </span>
          </div>

          <div className="h-6 w-px bg-white/14" aria-hidden="true" />

          <div className="w-28 sm:w-32">
            <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-[0.08em]">
              <span className="truncate text-[#94a3b8]">{locPlane.name}</span>
              <span className="font-mono-num text-[#cbd5e1]">{hud.nitroPct}%</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden bg-white/10">
              <div
                className={`h-full transition-all duration-100 ${
                  hud.boosting ? 'bg-[#f05a28]' : 'bg-sky-400'
                }`}
                style={{ width: `${hud.nitroPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
