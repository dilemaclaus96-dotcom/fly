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
            {FLYS_STORE_PACKS.map((pack, idx) => {
              const isFullRow =
                idx === FLYS_STORE_PACKS.length - 1 && FLYS_STORE_PACKS.length % 2 === 1;
              const isLoadingThis = adPendingId === pack.id;
              const locPack = getLocalizedPack(pack, lang);

              return (
                <div
                  key={pack.id}
                  data-ad-pack={pack.id}
                  className={`hud-chamfer flex justify-between gap-3 border p-3.5 ${
                    isFullRow ? 'flex-col sm:col-span-2 sm:flex-row sm:items-center' : 'flex-col'
                  } ${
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
                    {locPack.badge && (
                      <div className="font-mono-num text-[10px] font-bold uppercase tracking-[0.14em] text-[#fde047]">
                        {locPack.badge}
                      </div>
                    )}
                    <h3 className="font-racing mt-0.5 text-lg font-bold uppercase text-[#f6f3ee]">
                      {locPack.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#9aa3b2]">{locPack.subtitle}</p>

                    <div className="font-mono-num mt-2.5 flex flex-wrap items-center gap-3 text-xs font-bold">
                      <span className="inline-flex items-center gap-1.5 text-[#fde047]">
                        <FlysCoin size="xs" />
                        <span>+{pack.flysGrant.toLocaleString(numLocale)} Flys</span>
                      </span>
                      {pack.bonusMissiles && (
                        <span className="flex items-center gap-1 text-[#f43f5e]">
                          <Rocket className="h-3.5 w-3.5" />
                          {ui.bonusMissilesText(pack.bonusMissiles)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    className={`flex items-center justify-between gap-3 ${
                      isFullRow
                        ? 'border-t border-white/10 pt-3 sm:shrink-0 sm:border-t-0 sm:pt-0'
                        : 'mt-2 border-t border-white/10 pt-3'
                    }`}
                  >
                    <div className="font-mono-num inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-sky-300">
                      <Film className="h-3.5 w-3.5 text-sky-400" />
                      <span>{locPack.adLabel}</span>
                    </div>

                    <button
                      type="button"
                      data-watch-ad-pack={pack.id}
                      disabled={anyAdBusy}
                      onClick={() => onBuyFlysPack(pack.id)}
                      className="btn-chamfer font-racing inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap bg-[#f05a28] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.08em] text-white transition hover:bg-[#ff703d] disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      <PlayCircle className="h-3.5 w-3.5" />
                      <span>{isLoadingThis ? ui.adLoading : ui.watchAd}</span>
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
