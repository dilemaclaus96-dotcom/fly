import React, { useMemo } from 'react';
import { Check, Lock, ShieldCheck, X } from 'lucide-react';
import { PilotSave } from '../game/airEconomy';
import { AppLang, getNumberLocale } from '../game/airI18n';
import {
  CardDropItem,
  getCollectibleCardById,
  getLocalizedCardText,
  MODULE_CARDS,
} from '../game/cardSystem';
import { FlysCoin } from './FlysCoin';

interface CardAlbumModalProps {
  save: PilotSave;
  lang: AppLang;
  initialTab?: 'blueprints' | 'modules';
  adPending?: boolean;
  lastCapsuleDrops?: CardDropItem[] | null;
  onClose: () => void;
  onToggleModule: (cardId: string) => void;
  onCraftCard: (cardId: string) => void;
  onOpenAdCapsule?: () => void;
}

/** Volumetric 3D glossy aerospace Hex-Reactor emblem for the Combat Modules modal header. */
const CombatModuleEmblem: React.FC<{ className?: string }> = ({ className = 'h-7 w-7' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="modHexOuter" x1="4" y1="2" x2="28" y2="30" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#bae6fd" />
        <stop offset="45%" stopColor="#0ea5e9" />
        <stop offset="100%" stopColor="#075985" />
      </linearGradient>
      <radialGradient id="modCoreGlow" cx="50%" cy="40%" r="55%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="45%" stopColor="#38e8ff" />
        <stop offset="100%" stopColor="#0284c7" />
      </radialGradient>
    </defs>
    <path
      d="M16 2L28.1 9V23L16 30L3.9 23V9L16 2Z"
      fill="url(#modHexOuter)"
      stroke="#e0f2fe"
      strokeWidth="1.25"
    />
    <path
      d="M16 5.6L25 10.8V21.2L16 26.4L7 21.2V10.8L16 5.6Z"
      fill="#071226"
      stroke="#38bdf8"
      strokeOpacity="0.7"
      strokeWidth="1"
    />
    <path
      d="M16 9.2L21.8 12.5V19.5L16 22.8L10.2 19.5V12.5L16 9.2Z"
      fill="url(#modCoreGlow)"
    />
    <path d="M16 2.8L27.2 9.2L16 13.2L4.8 9.2L16 2.8Z" fill="#ffffff" fillOpacity="0.25" />
  </svg>
);

export const CardAlbumModal: React.FC<CardAlbumModalProps> = ({
  save,
  lang,
  onClose,
  onToggleModule,
  onCraftCard,
}) => {
  const en = lang === 'en';
  const numLocale = getNumberLocale(lang);

  const ownedSet = useMemo(() => new Set(save.collectedCards ?? []), [save.collectedCards]);
  const ownedModulesCount = useMemo(
    () => MODULE_CARDS.filter((m) => ownedSet.has(m.id)).length,
    [ownedSet]
  );
  const activeModuleId = save.equippedModules?.[0] ?? null;
  const activeModuleCard = activeModuleId ? getCollectibleCardById(activeModuleId) : undefined;
  const activeModuleTxt = activeModuleCard ? getLocalizedCardText(activeModuleCard, lang) : null;

  return (
    <div
      data-card-album-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050811]/88 p-3 backdrop-blur-md sm:p-5"
    >
      <div className="relative flex max-h-[92vh] w-full max-w-[1160px] flex-col overflow-hidden rounded-2xl border border-white/14 bg-[#0e1018] shadow-[0_36px_110px_rgba(0,0,0,0.92)]">
        <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-white/35 to-transparent" />

        {/* Clean Dark Header Matching Hangar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#14161f]/96 px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-300/55 bg-gradient-to-b from-sky-400/28 via-sky-600/25 to-[#091224] shadow-[0_6px_18px_rgba(56,189,248,0.28),inset_0_1px_0_rgba(255,255,255,0.4)]">
              <CombatModuleEmblem className="h-7 w-7 drop-shadow-[0_2px_6px_rgba(56,189,248,0.5)]" />
            </div>
            <div>
              <h2 className="font-racing text-lg font-extrabold uppercase tracking-[0.08em] text-white">
                {en ? 'COMBAT MODULES' : 'БОЕВЫЕ МОДУЛИ'}
              </h2>
              <p className="text-[11px] text-zinc-400">
                {en
                  ? 'Unlock with Flys · 1 active combat module equipped per flight'
                  : 'Покупаются за Flys · Активен 1 боевой модуль на вылет'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="font-mono-num flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-1.5 text-xs font-bold text-zinc-200">
              <span>
                {ownedModulesCount} / {MODULE_CARDS.length}
              </span>
            </div>

            <div className="font-mono-num flex items-center gap-1.5 rounded-xl border border-[#c9ad6a]/45 bg-[#1a160f]/90 px-3 py-1.5 text-xs font-bold text-[#fde047]">
              <FlysCoin size="xs" />
              <span>{save.flys.toLocaleString(numLocale)}</span>
            </div>

            <button
              type="button"
              data-card-album-close="true"
              onClick={onClose}
              className="flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-white/14 bg-white/[0.06] px-3 text-xs font-bold uppercase tracking-[0.06em] text-zinc-200 transition hover:border-white/30 hover:bg-white/[0.12] hover:text-white"
            >
              <X className="h-4 w-4" />
              <span className="hidden sm:inline">{en ? 'Close' : 'Закрыть'}</span>
            </button>
          </div>
        </div>

        {/* Minimal Active Module Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0b0d14] px-5 py-2.5 sm:px-6">
          <div className="flex items-center gap-2 text-xs">
            <ShieldCheck className="h-4 w-4 shrink-0 text-sky-400" />
            <span className="font-semibold text-zinc-400">
              {en ? 'Active module:' : 'Активный модуль:'}
            </span>
            <span className="font-racing font-bold uppercase text-white">
              {activeModuleTxt ? activeModuleTxt.title : en ? 'None' : 'Не выбран'}
            </span>
            {activeModuleTxt && (
              <span className="hidden text-sky-300 sm:inline">
                — {activeModuleTxt.subtitle}
              </span>
            )}
          </div>
          {activeModuleCard && (
            <button
              type="button"
              onClick={() => onToggleModule(activeModuleCard.id)}
              className="cursor-pointer rounded-lg border border-white/14 bg-white/[0.05] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-zinc-300 transition hover:border-white/30 hover:text-white"
            >
              {en ? 'Unequip' : 'Снять'}
            </button>
          )}
        </div>

        {/* 6 Crisp, High-Clarity Combat Module Cards (2 × 3 Grid) */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {MODULE_CARDS.map((card) => {
              const owned = ownedSet.has(card.id);
              const equipped = activeModuleId === card.id;
              const txt = getLocalizedCardText(card, lang);
              const canBuy = !owned && save.flys >= card.priceFlys;

              return (
                <div
                  key={card.id}
                  data-module-card={card.id}
                  className={`group flex flex-col overflow-hidden rounded-2xl border bg-[#14161f] transition duration-200 hover:-translate-y-0.5 ${
                    equipped
                      ? 'border-lime-400/80 shadow-[0_0_24px_rgba(74,222,128,0.22)]'
                      : owned
                      ? 'border-white/18 hover:border-white/35'
                      : 'border-white/10 hover:border-white/25'
                  }`}
                >
                  {/* Large Clean 16:9 Artwork on Real Vega 3D Ship */}
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#080a10]">
                    {card.imageSrc && (
                      <img
                        src={card.imageSrc}
                        alt={txt.title}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                      />
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14161f] via-transparent to-black/20" />

                    {equipped && (
                      <span className="font-racing absolute top-2.5 left-2.5 rounded-lg border border-lime-200/90 bg-gradient-to-b from-[#65f97c] via-[#22c55e] to-[#15803d] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.05em] text-[#032210] shadow-[0_4px_14px_rgba(74,222,128,0.55),inset_0_1px_0_rgba(255,255,255,0.75)]">
                        {en ? 'ACTIVE' : 'АКТИВЕН'}
                      </span>
                    )}

                    {!owned && (
                      <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-lg border border-white/25 bg-gradient-to-b from-[#232838]/95 to-[#0e111a]/95 px-2.5 py-1 text-[11px] font-extrabold tracking-[0.04em] text-zinc-100 shadow-[0_4px_12px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.2)]">
                        <Lock className="h-3 w-3 text-amber-300" />
                        <span>{en ? 'LOCKED' : 'ЗАКРЫТ'}</span>
                      </span>
                    )}

                    <span className="font-racing absolute top-2.5 right-2.5 rounded-lg border border-sky-200/75 bg-gradient-to-b from-[#0ea5e9]/95 via-[#0369a1]/95 to-[#0c2d48]/95 px-3 py-1 text-[11px] font-extrabold tracking-[0.03em] text-white shadow-[0_4px_16px_rgba(0,0,0,0.72),0_0_14px_rgba(56,189,248,0.35),inset_0_1px_0_rgba(255,255,255,0.55)]">
                      {txt.subtitle}
                    </span>
                  </div>

                  {/* Minimal Text: Title + 1 Clear Line + 1 Volumetric 3D Action Button */}
                  <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                    <div>
                      <h3 className="font-racing text-base font-extrabold uppercase tracking-[0.04em] text-white">
                        {txt.title}
                      </h3>
                      <p className="mt-1 text-xs leading-snug text-zinc-300">
                        {txt.protects ?? txt.desc}
                      </p>
                    </div>

                    {owned ? (
                      <button
                        type="button"
                        data-equip-module={card.id}
                        onClick={() => onToggleModule(card.id)}
                        className={`font-racing flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-extrabold uppercase tracking-[0.07em] transition active:scale-[0.98] ${
                          equipped
                            ? 'border-lime-300/90 bg-gradient-to-b from-[#65f97c] via-[#22c55e] to-[#15803d] text-[#032210] shadow-[0_4px_18px_rgba(74,222,128,0.5),inset_0_1px_0_rgba(255,255,255,0.72)] hover:brightness-105'
                            : 'border-sky-300/75 bg-gradient-to-b from-sky-400 via-sky-500 to-sky-700 text-white shadow-[0_4px_16px_rgba(56,189,248,0.42),inset_0_1px_0_rgba(255,255,255,0.48)] hover:brightness-110'
                        }`}
                      >
                        {equipped ? (
                          <>
                            <Check className="h-4 w-4 stroke-[3]" />
                            <span>{en ? 'EQUIPPED' : 'УСТАНОВЛЕН'}</span>
                          </>
                        ) : (
                          <span>{en ? 'EQUIP' : 'УСТАНОВИТЬ'}</span>
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-craft-card={card.id}
                        disabled={!canBuy}
                        onClick={() => onCraftCard(card.id)}
                        className={`font-mono-num flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-extrabold uppercase transition ${
                          canBuy
                            ? 'border-sky-300/75 bg-gradient-to-b from-sky-400 via-sky-500 to-sky-700 text-white shadow-[0_4px_16px_rgba(56,189,248,0.42),inset_0_1px_0_rgba(255,255,255,0.48)] hover:brightness-110 active:scale-[0.98]'
                            : 'cursor-not-allowed border-white/14 bg-gradient-to-b from-[#232734] via-[#191c26] to-[#12141c] text-zinc-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                        }`}
                      >
                        <span>{en ? 'BUY' : 'КУПИТЬ'}</span>
                        <span>· {card.priceFlys.toLocaleString(numLocale)}</span>
                        <FlysCoin size="xs" />
                      </button>
                    )}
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
