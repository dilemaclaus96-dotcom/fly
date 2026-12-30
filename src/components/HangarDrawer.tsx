import React from 'react';
import { Film, PlayCircle, Rocket, Tv, X } from 'lucide-react';
import { FLYS_STORE_PACKS } from '../game/airCatalog';
import { PilotSave } from '../game/airEconomy';
import {
  AppLang,
  getLocalizedPack,
  getNumberLocale,
  getUiStrings,
} from '../game/airI18n';
import { FlysCoin } from './FlysCoin';

interface HangarDrawerProps {
  save: PilotSave;
  lang: AppLang;
  feedbackToast: string | null;
  adPendingId?: string | null;
  onClose: () => void;
  onBuyFlysPack: (packId: string) => void;
}

export const HangarDrawer: React.FC<HangarDrawerProps> = ({
  save,
  lang,
  feedbackToast,
  adPendingId = null,
  onClose,
  onBuyFlysPack,
}) => {
  const anyAdBusy = adPendingId !== null;
  const ui = getUiStrings(lang);
  const numLocale = getNumberLocale(lang);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#090a10]/82 p-3 sm:p-6">
      <div className="hud-grid-bg relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/14 bg-[#11131b]/96 shadow-[0_32px_90px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.09)]">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#0c0e15]/92 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="h-6 w-1 rounded-full bg-white/90 shadow-[0_0_10px_rgba(255,255,255,0.28)]" />
            <h2 className="font-racing text-2xl font-bold uppercase tracking-tight text-white">
              {ui.drawerTitleLeft} <span className="text-[#f5c249]">{ui.drawerTitleGold}</span>
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="flys-currency-pill font-mono-num flex h-9 items-center gap-1.5 rounded-xl border border-[#c9ad6a]/55 px-3 text-xs font-bold text-[#e7dcc0]">
              <FlysCoin size="sm" />
              <span>{save.flys.toLocaleString(numLocale)} Flys</span>
            </div>
            <button
              type="button"
              aria-label={ui.drawerCloseAria}
              disabled={anyAdBusy}
              onClick={onClose}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/14 bg-white/[0.06] text-zinc-300 transition hover:border-white/30 hover:bg-white/[0.12] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {feedbackToast && (
          <div className="border-b border-white/12 bg-white/[0.07] px-6 py-2 text-center text-xs font-bold text-white">
            {feedbackToast}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-3 text-xs text-zinc-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <Tv className="h-4 w-4 shrink-0 text-zinc-200" />
            <span>{ui.drawerInfoBanner}</span>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            {FLYS_STORE_PACKS.map((pack) => {
              const isLoadingThis = adPendingId === pack.id;
              const locPack = getLocalizedPack(pack, lang);
              const required = Math.max(1, pack.adsRequired);
              const watched = Math.max(0, Math.min(required - 1, Math.floor(save.adPackProgress?.[pack.id] ?? 0)));
              const nextStep = watched + 1;

              return (
                <div
                  key={pack.id}
                  data-ad-pack={pack.id}
                  className="rounded-2xl bg-gradient-to-br from-[#008ab3]/85 via-[#0072d6]/80 to-[#0062ff]/90 p-[1.5px] shadow-[0_10px_26px_rgba(0,0,0,0.34),0_0_16px_rgba(0,114,255,0.14)] transition duration-200 hover:-translate-y-0.5 hover:from-[#1fb2db] hover:via-[#1a88ff] hover:to-[#297bff]"
                >
                  <div className="flex h-full flex-col justify-between gap-3 rounded-[14.5px] bg-gradient-to-b from-[#1a1d28] to-[#11141c] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        {locPack.badge ? (
                          <div className="font-mono-num text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-300">
                            {locPack.badge}
                          </div>
                        ) : (
                          <span />
                        )}
                        <div className="font-mono-num inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.06] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-zinc-200">
                          <Film className="h-3 w-3 text-zinc-300" />
                          <span>{locPack.adLabel}</span>
                        </div>
                      </div>

                      <h3 className="font-racing mt-1.5 text-lg font-bold uppercase text-white">
                        {locPack.title}
                      </h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">{locPack.subtitle}</p>

                      <div className="font-mono-num mt-3 flex flex-wrap items-center gap-3 text-xs font-bold">
                        <span className="inline-flex items-center gap-1.5 text-[#fde047]">
                          <FlysCoin size="xs" />
                          <span>+{pack.flysGrant.toLocaleString(numLocale)} Flys</span>
                        </span>
                        {pack.bonusMissiles ? (
                          <span className="flex items-center gap-1 text-red-400">
                            <Rocket className="h-3.5 w-3.5" />
                            {ui.bonusMissilesText(pack.bonusMissiles)}
                          </span>
                        ) : null}
                      </div>

                      {required > 1 && (
                        <div className="mt-3">
                          <div className="mb-1.5 flex items-center justify-between font-mono-num text-[10px] font-bold uppercase tracking-[0.06em] text-zinc-400">
                            <span>{ui.adProgressLabel(watched, required)}</span>
                          </div>
                          <div className="flex gap-1.5">
                            {Array.from({ length: required }, (_, segIdx) => (
                              <span
                                key={segIdx}
                                className={`h-2 flex-1 rounded-full transition-colors ${
                                  segIdx < watched
                                    ? 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.45)]'
                                    : segIdx === watched
                                    ? 'bg-sky-400/28'
                                    : 'bg-white/10'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-1 flex items-center justify-end border-t border-white/10 pt-3">
                      <button
                        type="button"
                        data-watch-ad-pack={pack.id}
                        disabled={anyAdBusy}
                        onClick={() => onBuyFlysPack(pack.id)}
                        className="font-racing inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-sky-300/75 bg-gradient-to-b from-sky-400 via-sky-500 to-sky-700 px-4 text-[11px] font-extrabold uppercase tracking-[0.08em] text-white shadow-[0_6px_18px_rgba(56,189,248,0.34),0_2px_6px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.45),inset_0_-2px_0_rgba(7,89,133,0.65)] transition hover:brightness-110 active:translate-y-[1px] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55"
                      >
                        <PlayCircle className="h-3.5 w-3.5" />
                        <span>
                          {isLoadingThis
                            ? ui.adLoading
                            : required > 1
                            ? ui.watchAdStep(nextStep, required)
                            : ui.watchAd}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
