import React, { useMemo } from 'react';
import { Check, Cpu, Lock, ShieldCheck, X } from 'lucide-react';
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
      <div className="relative flex max-h-[92vh] w-full max-w-[1160px] flex-col overflow-hidden rounded-2xl border border-white/14 bg-[#0b0f1b] shadow-[0_36px_110px_rgba(0,0,0,0.92)]">
        <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-white/35 to-transparent" />

        {/* Clean Dark Header Matching Hangar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0e1322]/96 px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/16 bg-white/[0.07] text-sky-300">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-racing text-lg font-extrabold uppercase tracking-[0.08em] text-white">
                {en ? 'COMBAT MODULES' : 'БОЕВЫЕ МОДУЛИ'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {en
                  ? 'Find module crates in flight along the arrow or unlock with Flys · 1 active module'
                  : 'Находи модули в полёте по стрелке или открывай за Flys · активен 1 модуль'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="font-mono-num flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-3 py-1.5 text-xs font-bold text-slate-200">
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
              className="flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-white/14 bg-white/[0.06] px-3 text-xs font-bold uppercase tracking-[0.06em] text-slate-200 transition hover:border-white/30 hover:bg-white/[0.12] hover:text-white"
            >
              <X className="h-4 w-4" />
              <span className="hidden sm:inline">{en ? 'Close' : 'Закрыть'}</span>
            </button>
          </div>
        </div>

        {/* Minimal Active Module Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#090d17] px-5 py-2.5 sm:px-6">
          <div className="flex items-center gap-2 text-xs">
            <ShieldCheck className="h-4 w-4 shrink-0 text-sky-400" />
            <span className="font-semibold text-slate-400">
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
              className="cursor-pointer rounded-lg border border-white/14 bg-white/[0.05] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-slate-300 transition hover:border-white/30 hover:text-white"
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
                  className={`group flex flex-col overflow-hidden rounded-2xl border bg-[#111624] transition duration-200 hover:-translate-y-0.5 ${
                    equipped
                      ? 'border-white/90 shadow-[0_0_24px_rgba(255,255,255,0.18)]'
                      : owned
                      ? 'border-white/16 hover:border-white/35'
                      : 'border-white/10 hover:border-white/25'
                  }`}
                >
                  {/* Large Clean 16:9 Artwork on Real Vega 3D Ship */}
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#060914]">
                    {card.imageSrc && (
                      <img
                        src={card.imageSrc}
                        alt={txt.title}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                      />
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111624] via-transparent to-black/20" />

                    {equipped && (
                      <span className="font-mono-num absolute top-2.5 left-2.5 rounded-md bg-white px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#0b0f1b] shadow">
                        {en ? 'ACTIVE' : 'АКТИВЕН'}
                      </span>
                    )}

                    {!owned && (
                      <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-md border border-white/15 bg-black/75 px-2 py-0.5 text-[10px] font-bold text-slate-200">
                        <Lock className="h-3 w-3 text-slate-300" />
                        <span>{en ? 'LOCKED' : 'ЗАКРЫТ'}</span>
                      </span>
                    )}

                    <span className="font-mono-num absolute top-2.5 right-2.5 rounded-md border border-white/15 bg-[#080d1a]/88 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                      {txt.subtitle}
                    </span>
                  </div>

                  {/* Minimal Text: Title + 1 Clear Line + 1 Action Button */}
                  <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                    <div>
                      <h3 className="font-racing text-base font-extrabold uppercase tracking-[0.04em] text-white">
                        {txt.title}
                      </h3>
                      <p className="mt-1 text-xs leading-snug text-slate-300">
                        {txt.protects ?? txt.desc}
                      </p>
                    </div>

                    {owned ? (
                      <button
                        type="button"
                        data-equip-module={card.id}
                        onClick={() => onToggleModule(card.id)}
                        className={`font-racing flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-extrabold uppercase tracking-[0.07em] transition ${
                          equipped
                            ? 'border-emerald-400/65 bg-emerald-500/18 text-emerald-200 hover:bg-emerald-500/28'
                            : 'border-[#3b82f6]/75 bg-[#122652] text-white hover:bg-[#1a3675]'
                        }`}
                      >
                        {equipped ? (
                          <>
                            <Check className="h-4 w-4" />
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
                        className={`font-mono-num flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold uppercase transition ${
                          canBuy
                            ? 'border-[#3b82f6]/75 bg-[#122652] text-white hover:bg-[#1a3675]'
                            : 'cursor-not-allowed border-white/10 bg-white/[0.04] text-slate-400'
                        }`}
                      >
                        <span>{en ? 'UNLOCK' : 'ОТКРЫТЬ'}</span>
                        <span>· {card.priceFlys}</span>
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
