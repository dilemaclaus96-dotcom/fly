import React, { Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { SAVE_KEY } from './game/airEconomy';
import './index.css';

const BabylonEnginePreview = React.lazy(() => import('./components/BabylonEnginePreview'));

interface BoundaryState {
  hasError: boolean;
  message: string;
}

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  BoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): BoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Ошибка запуска 3D-сцены',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#15141a] p-6 text-center text-[#f6f3ee]">
          <div className="max-w-md rounded-sm border border-[#f5ede0]/16 bg-[#1d1b24] p-6 shadow-2xl">
            <h1 className="font-racing text-xl font-bold uppercase tracking-[0.06em] text-[#f05a28]">
              Сбой отображения
            </h1>
            <p className="mt-2 text-sm text-[#cbc5d4]">
              Не удалось отрисовать ангар. Перезагрузите страницу или сбросьте локальное сохранение.
            </p>
            {this.state.message && (
              <p className="mt-2 truncate rounded-xs bg-black/30 px-2.5 py-1.5 font-mono text-xs text-[#a9a4b3]">
                {this.state.message}
              </p>
            )}
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="font-racing cursor-pointer rounded-xs bg-[#f05a28] px-4 py-2 text-xs font-bold uppercase tracking-[0.08em] text-white transition hover:bg-[#ff703d]"
              >
                Перезагрузить
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    window.localStorage.removeItem(SAVE_KEY);
                  } catch {
                    // ignore
                  }
                  window.location.reload();
                }}
                className="cursor-pointer rounded-xs border border-[#f5ede0]/20 bg-[#26232e] px-4 py-2 text-xs font-semibold text-[#ddd6cc] transition hover:border-white/40 hover:text-white"
              >
                Сбросить сохранение
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const showBabylonPreview = new URLSearchParams(window.location.search).get('renderer') === 'babylon';

createRoot(document.getElementById('root')!).render(
  <RootErrorBoundary>
    {showBabylonPreview ? (
      <Suspense fallback={null}>
        <BabylonEnginePreview />
      </Suspense>
    ) : (
      <App />
    )}
  </RootErrorBoundary>
);
