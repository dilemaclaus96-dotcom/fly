import React, { useEffect, useRef, useState } from 'react';

interface FlightTelemetry {
  speedKmh: number;
  altitude: number;
  progress: number;
  fps: number;
  boost: boolean;
}

const INITIAL_TELEMETRY: FlightTelemetry = {
  speedKmh: 0,
  altitude: 0,
  progress: 0,
  fps: 0,
  boost: false,
};

export default function BabylonEnginePreview() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [telemetry, setTelemetry] = useState(INITIAL_TELEMETRY);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let runtime: { dispose: () => void } | null = null;

    void import('../game/babylon/babylonSpaceRuntime')
      .then(async ({ BabylonSpaceRuntime }) => {
        if (disposed) return;
        const instance = new BabylonSpaceRuntime(canvas, (next: FlightTelemetry) => {
          if (!disposed) setTelemetry(next);
        });
        runtime = instance;
        await instance.start();
        if (!disposed) setReady(true);
      })
      .catch((reason: unknown) => {
        if (disposed) return;
        setError(reason instanceof Error ? reason.message : 'Не удалось запустить Babylon.js');
      });

    return () => {
      disposed = true;
      runtime?.dispose();
    };
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#030712] text-white">
      <canvas
        ref={canvasRef}
        aria-label="Интерактивная демонстрация космической трассы Babylon.js"
        className="absolute inset-0 h-full w-full touch-none outline-none"
      />

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 p-4 sm:p-6">
        <section className="rounded-xl border border-cyan-300/20 bg-slate-950/75 px-4 py-3 shadow-2xl backdrop-blur-md">
          <div className="text-[10px] font-bold uppercase tracking-[0.24em] text-cyan-300">
            Space flight lab · Babylon.js + Rapier
          </div>
          <div className="mt-1 text-lg font-semibold tracking-wide">ORBITAL TEST COURSE</div>
          <div className="mt-1 text-xs text-slate-400">
            {ready ? 'Физика активна · реальная 3D-геометрия' : error ? 'Ошибка запуска движка' : 'Загрузка 3D-движка и физики…'}
          </div>
        </section>

        <section className="grid min-w-[164px] grid-cols-2 gap-2 rounded-xl border border-white/10 bg-slate-950/75 p-3 shadow-2xl backdrop-blur-md">
          <div>
            <div className="text-[9px] uppercase tracking-[0.18em] text-slate-400">Скорость</div>
            <div className="font-mono text-xl font-bold tabular-nums">{Math.round(telemetry.speedKmh)} <span className="text-xs text-cyan-300">км/ч</span></div>
          </div>
          <div>
            <div className="text-[9px] uppercase tracking-[0.18em] text-slate-400">Высота</div>
            <div className="font-mono text-xl font-bold tabular-nums">{Math.round(telemetry.altitude)} <span className="text-xs text-cyan-300">м</span></div>
          </div>
          <div>
            <div className="text-[9px] uppercase tracking-[0.18em] text-slate-400">Маршрут</div>
            <div className="font-mono text-lg font-bold tabular-nums">{Math.round(telemetry.progress)}%</div>
          </div>
          <div>
            <div className="text-[9px] uppercase tracking-[0.18em] text-slate-400">FPS</div>
            <div className="font-mono text-lg font-bold tabular-nums">{telemetry.fps}</div>
          </div>
        </section>
      </div>

      <div className="pointer-events-none absolute bottom-4 left-4 max-w-[min(94vw,560px)] rounded-xl border border-white/10 bg-slate-950/75 px-4 py-3 text-xs leading-5 text-slate-300 shadow-2xl backdrop-blur-md sm:bottom-6 sm:left-6">
        <div className="mb-1 font-semibold uppercase tracking-[0.16em] text-cyan-300">Управление полётом</div>
        <div><b className="text-white">W / S</b> — тангаж · <b className="text-white">A / D</b> — крен и поворот · <b className="text-white">Q / E</b> — рыскание</div>
        <div><b className="text-white">Пробел</b> — форсаж · <b className="text-white">Shift</b> — торможение · мышь с зажатой кнопкой — управление</div>
        <div className="mt-1 text-[10px] text-slate-500">Это отдельный технический прототип нового движка; обычная версия игры не затронута.</div>
      </div>

      <a
        href={window.location.pathname}
        className="absolute bottom-4 right-4 rounded-lg border border-white/15 bg-slate-950/80 px-3 py-2 text-xs font-semibold text-slate-200 shadow-xl backdrop-blur-md transition hover:border-cyan-300/50 hover:text-cyan-200 sm:bottom-6 sm:right-6"
      >
        Вернуться в обычную игру
      </a>

      {error && (
        <div role="alert" className="absolute left-1/2 top-1/2 w-[min(92vw,520px)] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-rose-400/30 bg-slate-950/95 p-5 shadow-2xl">
          <div className="font-semibold text-rose-300">Не удалось запустить новый 3D-движок</div>
          <p className="mt-2 break-words text-sm text-slate-300">{error}</p>
          <p className="mt-2 text-xs text-slate-500">Обычная версия остаётся доступна по кнопке ниже.</p>
          <a href={window.location.pathname} className="mt-4 inline-flex rounded-lg bg-cyan-500 px-4 py-2 text-sm font-bold text-slate-950">Открыть игру</a>
        </div>
      )}
    </main>
  );
}
