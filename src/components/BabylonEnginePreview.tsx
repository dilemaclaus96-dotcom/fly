import React, { useEffect, useRef, useState } from 'react';
import { MAPS, PLANES, MapId, PlaneId } from '../game/airCatalog';
import { AIRCRAFT_ROLE_PROFILES, MAP_WORLD_PROFILES } from '../game/babylon/babylonContentProfile';

interface FlightTelemetry {
  speedKmh: number;
  altitude: number;
  progress: number;
  fps: number;
  boost: boolean;
  mapName?: string;
  planeName?: string;
}

const INITIAL_TELEMETRY: FlightTelemetry = {
  speedKmh: 0, altitude: 0, progress: 0, fps: 0, boost: false,
};

function readMapId(): MapId {
  const value = new URLSearchParams(window.location.search).get('map');
  return MAPS.some((map) => map.id === value) ? value as MapId : MAPS[0].id;
}
function readPlaneId(): PlaneId {
  const value = new URLSearchParams(window.location.search).get('plane');
  return PLANES.some((plane) => plane.id === value) ? value as PlaneId : PLANES[0].id;
}

export default function BabylonEnginePreview() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mapId, setMapId] = useState<MapId>(readMapId);
  const [planeId, setPlaneId] = useState<PlaneId>(readPlaneId);
  const [telemetry, setTelemetry] = useState(INITIAL_TELEMETRY);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let runtime: { dispose: () => void } | null = null;
    setReady(false);
    setError(null);

    void import('../game/babylon/babylonSpaceRuntime')
      .then(async ({ BabylonSpaceRuntime }) => {
        if (disposed) return;
        const instance = new BabylonSpaceRuntime(
          canvas,
          (next: FlightTelemetry) => { if (!disposed) setTelemetry(next); },
          mapId,
          planeId
        );
        runtime = instance;
        await instance.start();
        if (!disposed) setReady(true);
      })
      .catch((reason: unknown) => {
        console.error('BabylonEnginePreview start error:', reason);
        if (disposed) return;
        const msg = reason instanceof Error ? reason.message : typeof reason === 'string' && reason ? reason : 'Не удалось запустить Babylon.js';
        setError(msg);
      });

    return () => {
      disposed = true;
      runtime?.dispose();
    };
  }, [mapId, planeId]);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('renderer', 'babylon');
    url.searchParams.set('map', mapId);
    url.searchParams.set('plane', planeId);
    window.history.replaceState({}, '', url);
  }, [mapId, planeId]);

  const selectedMap = MAPS.find((map) => map.id === mapId) ?? MAPS[0];
  const selectedPlane = PLANES.find((plane) => plane.id === planeId) ?? PLANES[0];
  const mapProfile = MAP_WORLD_PROFILES[selectedMap.id];
  const aircraftProfile = AIRCRAFT_ROLE_PROFILES[selectedPlane.id];

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#030712] text-white">
      <canvas
        ref={canvasRef}
        aria-label="Реальная космическая трасса и самолёт в движке Babylon.js"
        className="absolute inset-0 h-full w-full touch-none outline-none"
      />

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 sm:p-5">
        <section className="max-w-[60vw] rounded-xl border border-cyan-300/20 bg-slate-950/78 px-3 py-3 shadow-2xl backdrop-blur-md sm:px-4">
          <div className="text-[9px] font-bold uppercase tracking-[0.2em] text-cyan-300 sm:text-[10px]">
            Space flight lab · Babylon.js + Rapier WASM
          </div>
          <div className="mt-1 text-sm font-semibold tracking-wide sm:text-lg">РЕАЛЬНАЯ КАРТА ИЗ КАТАЛОГА</div>
          <div className="mt-1 line-clamp-2 text-[10px] text-slate-400 sm:text-xs">
            {selectedMap.name} · {selectedMap.regionTag}
          </div>
          <div className="mt-1 text-[10px] font-semibold text-cyan-100">{mapProfile.worldType}</div>
          <div className="mt-1 line-clamp-2 text-[10px] leading-4 text-slate-300 sm:text-xs">{selectedMap.description}</div>
          <div className="mt-1 text-[9px] text-slate-500">{mapProfile.signature}</div>
          <div className="mt-1 text-[10px] text-slate-500">{ready ? 'Физика активна · маршрут использует геометрию этой карты' : error ? 'Ошибка запуска движка' : 'Загрузка сцены и физики…'}</div>
        </section>

        <section className="grid min-w-[128px] grid-cols-2 gap-2 rounded-xl border border-white/10 bg-slate-950/78 p-2.5 shadow-2xl backdrop-blur-md sm:min-w-[180px] sm:p-3">
          <div>
            <div className="text-[9px] uppercase tracking-[0.16em] text-slate-400">Скорость</div>
            <div className="font-mono text-lg font-bold tabular-nums sm:text-xl">{Math.round(telemetry.speedKmh)} <span className="text-[10px] text-cyan-300">км/ч</span></div>
          </div>
          <div>
            <div className="text-[9px] uppercase tracking-[0.16em] text-slate-400">Высота</div>
            <div className="font-mono text-lg font-bold tabular-nums sm:text-xl">{Math.round(telemetry.altitude)} <span className="text-[10px] text-cyan-300">м</span></div>
          </div>
          <div>
            <div className="text-[9px] uppercase tracking-[0.16em] text-slate-400">Маршрут</div>
            <div className="font-mono text-base font-bold tabular-nums sm:text-lg">{Math.round(telemetry.progress)}%</div>
          </div>
          <div>
            <div className="text-[9px] uppercase tracking-[0.16em] text-slate-400">FPS</div>
            <div className="font-mono text-base font-bold tabular-nums sm:text-lg">{telemetry.fps}</div>
          </div>
        </section>
      </div>

      <div className="absolute inset-x-3 top-[116px] flex flex-wrap gap-2 sm:top-[104px] sm:left-5 sm:right-auto">
        <label className="flex flex-col gap-1 rounded-lg border border-white/10 bg-slate-950/85 px-2.5 py-2 text-[9px] uppercase tracking-[0.12em] text-slate-400 shadow-lg backdrop-blur-md sm:text-[10px]">
          Карта · 30 маршрутов
          <select
            value={mapId}
            onChange={(event) => setMapId(event.target.value as MapId)}
            className="max-w-[min(44vw,280px)] bg-transparent text-xs font-semibold normal-case tracking-normal text-white outline-none"
          >
            {MAPS.map((map) => <option key={map.id} value={map.id} className="bg-slate-950">{String(map.index).padStart(2, '0')} · {map.name}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 rounded-lg border border-white/10 bg-slate-950/85 px-2.5 py-2 text-[9px] uppercase tracking-[0.12em] text-slate-400 shadow-lg backdrop-blur-md sm:text-[10px]">
          Самолёт · 10 моделей
          <select
            value={planeId}
            onChange={(event) => setPlaneId(event.target.value as PlaneId)}
            className="max-w-[min(44vw,260px)] bg-transparent text-xs font-semibold normal-case tracking-normal text-white outline-none"
          >
            {PLANES.map((plane) => <option key={plane.id} value={plane.id} className="bg-slate-950">{String(plane.index).padStart(2, '0')} · {plane.name} · {plane.modelCode}</option>)}
          </select>
        </label>
        <div className="flex max-w-[190px] flex-col justify-center rounded-lg border border-white/10 bg-slate-950/85 px-3 py-2 text-[10px] shadow-lg backdrop-blur-md">
          <span className="font-semibold text-cyan-200">{selectedPlane.name}</span>
          <span className="text-[9px] uppercase tracking-[0.12em] text-cyan-100/80">{aircraftProfile.progression}</span>
          <span className="text-slate-400">{aircraftProfile.classLabel}</span>
          <span className="text-slate-500">Крейсерская: {selectedPlane.baseSpeedKmh} · Форсаж: {selectedPlane.boostSpeedKmh} км/ч</span>
          <span className="text-[9px] leading-4 text-slate-500">{aircraftProfile.designNote}</span>
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 max-w-[min(96vw,640px)] rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2.5 text-[10px] leading-5 text-slate-300 shadow-2xl backdrop-blur-md sm:bottom-5 sm:left-5 sm:px-4 sm:py-3 sm:text-xs">
        <div className="mb-1 font-semibold uppercase tracking-[0.15em] text-cyan-300">Управление полётом</div>
        <div><b className="text-white">W / S</b> — тангаж · <b className="text-white">A / D</b> — крен и поворот · <b className="text-white">Q / E</b> — рыскание</div>
        <div><b className="text-white">Пробел</b> — форсаж · <b className="text-white">Shift</b> — торможение · мышь с зажатой кнопкой — управление</div>
        <div className="mt-1 text-[9px] text-slate-500">Звук двигателя включается после первого нажатия. Тестовый 3D-режим; основная игра пока работает отдельно на прежнем движке.</div>
      </div>

      <a
        href={window.location.pathname}
        className="absolute bottom-3 right-3 rounded-lg border border-white/15 bg-slate-950/85 px-3 py-2 text-[10px] font-semibold text-slate-200 shadow-xl backdrop-blur-md transition hover:border-cyan-300/50 hover:text-cyan-200 sm:bottom-5 sm:right-5 sm:text-xs"
      >
        Вернуться в обычную игру
      </a>

      {error && (
        <div role="alert" className="absolute left-1/2 top-1/2 w-[min(92vw,520px)] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-rose-400/30 bg-slate-950/95 p-5 shadow-2xl">
          <div className="font-semibold text-rose-300">Не удалось запустить новый 3D-движок</div>
          <p className="mt-2 break-words text-sm text-slate-300">{error}</p>
          <a href={window.location.pathname} className="mt-4 inline-flex rounded-lg bg-cyan-500 px-4 py-2 text-sm font-bold text-slate-950">Открыть обычную игру</a>
        </div>
      )}
    </main>
  );
}
