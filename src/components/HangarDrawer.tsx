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
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0b0d14]/88 p-3 sm:p-6">
      <div className="hud-chamfer hud-grid-bg relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden border border-white/15 bg-[#121621] shadow-[0_36px_100px_rgba(0,0,0,0.88)]">
        <div className="flex items-center justify-between gap-3 border-b border-white/12 bg-[#0b0e16]/85 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="h-8 w-1 bg-[#f5c249]" />
            <div>
              <div className="font-mono-num text-[10px] font-bold uppercase tracking-[0.18em] text-[#f5c249]">
                {ui.drawerEyebrow}
              </div>
              <h2 className="font-racing mt-0.5 text-2xl font-bold uppercase tracking-tight text-[#f6f3ee]">
                {ui.drawerTitleLeft} <span className="text-[#f5c249]">{ui.drawerTitleGold}</span>
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hud-chamfer-sm font-mono-num flex items-center gap-1.5 border border-[#f5c249]/50 bg-[#272116] px-3 py-1.5 text-xs font-bold text-[#fde047]">
              <FlysCoin size="sm" />
              <span>{save.flys.toLocaleString(numLocale)} Flys</span>
            </div>
            <button
              type="button"
              aria-label={ui.drawerCloseAria}
              disabled={anyAdBusy}
              onClick={onClose}
              className="btn-chamfer flex h-9 w-9 cursor-pointer items-center justify-center border border-white/15 bg-[#1c2230] text-[#a9a4b3] transition hover:border-white/35 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {feedbackToast && (
          <div className="border-b border-[#f5c249]/35 bg-[#f5c249]/14 px-6 py-2 text-center text-xs font-bold text-[#fde047]">
            {feedbackToast}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="hud-chamfer-sm mb-5 flex items-center gap-2.5 border border-sky-400/25 bg-[#172030] px-4 py-3 text-xs text-[#ddd6cc]">
            <Tv className="h-4 w-4 shrink-0 text-sky-400" />
            <span>{ui.drawerInfoBanner}</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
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
                  className={`hud-chamfer flex flex-col justify-between gap-3 border p-4 ${
                    pack.highlight === 'gold'
                      ? 'border-[#f5c249]/60 bg-gradient-to-b from-[#2b2214] to-[#171a24]'
                      : pack.highlight === 'crimson'
                      ? 'border-[#f43f5e]/50 bg-gradient-to-b from-[#2a171f] to-[#171a24]'
                      : pack.highlight === 'cyan'
                      ? 'border-[#38bdf8]/50 bg-gradient-to-b from-[#172430] to-[#171a24]'
                      : 'border-white/12 bg-[#1a1f2c]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      {locPack.badge ? (
                        <div className="font-mono-num text-[10px] font-bold uppercase tracking-[0.14em] text-[#fde047]">
                          {locPack.badge}
                        </div>
                      ) : (
                        <span />
                      )}
                      <div className="font-mono-num inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.08em] text-sky-300">
                        <Film className="h-3 w-3 text-sky-400" />
                        <span>{locPack.adLabel}</span>
                      </div>
                    </div>

                    <h3 className="font-racing mt-1 text-lg font-bold uppercase text-[#f6f3ee]">
                      {locPack.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#9aa3b2]">{locPack.subtitle}</p>

                    <div className="font-mono-num mt-2.5 flex flex-wrap items-center gap-3 text-xs font-bold">
                      <span className="inline-flex items-center gap-1.5 text-[#fde047]">
                        <FlysCoin size="xs" />
                        <span>+{pack.flysGrant.toLocaleString(numLocale)} Flys</span>
                      </span>
                      {pack.bonusMissiles ? (
                        <span className="flex items-center gap-1 text-[#f43f5e]">
                          <Rocket className="h-3.5 w-3.5" />
                          {ui.bonusMissilesText(pack.bonusMissiles)}
                        </span>
                      ) : null}
                    </div>

                    {required > 1 && (
                      <div className="mt-3">
                        <div className="mb-1 flex items-center justify-between font-mono-num text-[10px] font-bold uppercase tracking-[0.06em] text-[#9aa3b2]">
                          <span>{ui.adProgressLabel(watched, required)}</span>
                        </div>
                        <div className="flex gap-1.5">
                          {Array.from({ length: required }, (_, segIdx) => (
                            <span
                              key={segIdx}
                              className={`h-1.5 flex-1 transition-colors ${
                                segIdx < watched
                                  ? 'bg-[#f5c249]'
                                  : segIdx === watched
                                  ? 'bg-[#f05a28]/45'
                                  : 'bg-white/12'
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
                      className="btn-chamfer font-racing inline-flex w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap bg-[#f05a28] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.08em] text-white transition hover:bg-[#ff703d] disabled:cursor-not-allowed disabled:opacity-55"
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
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
