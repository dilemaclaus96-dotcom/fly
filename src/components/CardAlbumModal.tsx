import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Cpu,
  Gift,
  Layers,
  Lock,
  PlayCircle,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { PLANES, PlaneId } from '../game/airCatalog';
import {
  getAdCapsuleRemainingMs,
  PilotSave,
} from '../game/airEconomy';
import { AppLang, getLocalizedPlane } from '../game/airI18n';
import {
  BLUEPRINT_CARDS,
  CARD_RARITY_META,
  CardDropItem,
  COLLECTIBLE_CARDS,
  getCollectibleCardById,
  getLocalizedCardText,
  getShipBlueprintCards,
  getShipBlueprintProgress,
  MAX_EQUIPPED_MODULES,
  MODULE_CARDS,
} from '../game/cardSystem';

interface CardAlbumModalProps {
  save: PilotSave;
  lang: AppLang;
  initialTab?: 'blueprints' | 'modules';
  adPending?: boolean;
  lastCapsuleDrops?: CardDropItem[] | null;
  onClose: () => void;
  onToggleModule: (cardId: string) => void;
  onCraftCard: (cardId: string) => void;
  onOpenAdCapsule: () => void;
  onOpenAlienAtlas?: () => void;
}

function formatCooldown(ms: number, lang: AppLang): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  const pad = String(sec).padStart(2, '0');
  return lang === 'en' ? `${min}m ${pad}s` : `${min}м ${pad}с`;
}

export const CardAlbumModal: React.FC<CardAlbumModalProps> = ({
  save,
  lang,
  initialTab = 'blueprints',
  adPending = false,
  lastCapsuleDrops = null,
  onClose,
  onToggleModule,
  onCraftCard,
  onOpenAdCapsule,
  onOpenAlienAtlas,
}) => {
  const en = lang === 'en';
  const [tab, setTab] = useState<'blueprints' | 'modules'>(initialTab);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const ownedSet = useMemo(() => new Set(save.collectedCards ?? []), [save.collectedCards]);
  const equippedSet = useMemo(() => new Set(save.equippedModules ?? []), [save.equippedModules]);
  const blueprintShips = useMemo(() => PLANES.filter((p) => !p.isFree), []);
  const capsuleCooldownMs = getAdCapsuleRemainingMs(save, nowMs);
  const capsuleReady = capsuleCooldownMs <= 0;

  return (
    <div
      data-card-album-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060912]/92 p-3 backdrop-blur-sm sm:p-5"
    >
      <div className="hud-grid-bg relative flex h-full max-h-[92vh] w-full max-w-[1360px] flex-col overflow-hidden rounded-2xl border border-cyan-400/25 bg-[#0c101b] shadow-[0_36px_110px_rgba(0,0,0,0.92)]">
        <div className="h-[3px] w-full bg-gradient-to-r from-[#38bdf8] via-[#a855f7] to-[#ff245c]" />

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#111625]/96 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/55 bg-gradient-to-br from-[#0284c7] via-[#6366f1] to-[#a855f7] text-white shadow-[0_0_20px_rgba(56,189,248,0.35)]">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-racing text-lg font-extrabold uppercase tracking-[0.1em] text-white sm:text-xl">
                {en ? 'HOLO-CARDS & BLUEPRINTS' : 'ГОЛО-КАРТЫ И ЧЕРТЕЖИ'}
              </h2>
              <p className="text-[11px] text-zinc-400">
                {en
                  ? 'Collect 38 Ship Blueprints to unlock spacecraft #4–#10 & 12 Tactical Modules for combat perks'
                  : 'Собери 38 чертежей для открытия кораблей #4–#10 и 12 боевых модулей с перками'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="font-mono-num flex items-center gap-1.5 rounded-xl border border-cyan-400/45 bg-cyan-500/15 px-3 py-1.5 text-xs font-bold text-cyan-200">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              <span>
                {ownedSet.size} / {COLLECTIBLE_CARDS.length}
              </span>
            </div>

            <div
              data-synthesis-shards="true"
              className="font-mono-num flex items-center gap-1.5 rounded-xl border border-fuchsia-400/45 bg-fuchsia-500/15 px-3 py-1.5 text-xs font-bold text-fuchsia-200"
            >
              <Wrench className="h-3.5 w-3.5 text-fuchsia-300" />
              <span>
                {save.synthesisShards} {en ? 'Shards' : 'Осколков'}
              </span>
            </div>

            {/* Rewarded Ad Hook #5: Cooldown-gated Blueprint Capsule (2 Cards) */}
            <button
              type="button"
              data-ad-capsule-btn="true"
              disabled={!capsuleReady || adPending}
              onClick={onOpenAdCapsule}
              className={`font-racing inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 text-[11px] font-extrabold uppercase tracking-[0.07em] transition ${
                capsuleReady
                  ? 'border-amber-300/80 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white shadow-[0_0_18px_rgba(249,115,22,0.4)] hover:brightness-110'
                  : 'cursor-not-allowed border-white/12 bg-white/[0.04] text-zinc-400'
              }`}
            >
              {capsuleReady ? <PlayCircle className="h-4 w-4" /> : <Gift className="h-3.5 w-3.5" />}
              <span>
                {adPending
                  ? en
                    ? 'LOADING...'
                    : 'ЗАГРУЗКА...'
                  : capsuleReady
                  ? en
                    ? 'CAPSULE (2 CARDS · 1 AD)'
                    : 'КАПСУЛА (2 КАРТЫ · 1 ВИДЕО)'
                  : `${en ? 'CAPSULE IN' : 'КАПСУЛА ЧЕРЕЗ'} ${formatCooldown(capsuleCooldownMs, lang)}`}
              </span>
            </button>

            <button
              type="button"
              data-card-album-close="true"
              onClick={onClose}
              className="flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 text-xs font-bold uppercase tracking-[0.08em] text-zinc-200 transition hover:border-white/35 hover:bg-white/[0.12] hover:text-white"
            >
              <X className="h-4 w-4" />
              <span className="hidden sm:inline">{en ? 'Close' : 'Закрыть'}</span>
            </button>
          </div>
        </div>

        {/* Last Opened Capsule Reveal Banner */}
        {lastCapsuleDrops && lastCapsuleDrops.length > 0 && (
          <div className="border-b border-amber-400/35 bg-gradient-to-r from-amber-500/15 via-fuchsia-500/15 to-cyan-500/15 px-4 py-2.5 sm:px-6">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <span className="font-racing text-xs font-extrabold uppercase tracking-[0.12em] text-amber-200">
                {en ? 'CAPSULE OPENED:' : 'КАПСУЛА ОТКРЫТА:'}
              </span>
              {lastCapsuleDrops.map((d, i) => {
                const c = getCollectibleCardById(d.cardId);
                if (!c) return null;
                const txt = getLocalizedCardText(c, lang);
                const meta = CARD_RARITY_META[c.rarity];
                return (
                  <span
                    key={`${d.cardId}-${i}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold text-white"
                    style={{
                      borderColor: meta.borderHex,
                      backgroundColor: 'rgba(12, 16, 28, 0.9)',
                      boxShadow: `0 0 14px ${meta.glowHex}`,
                    }}
                  >
                    <span style={{ color: meta.textHex }}>[{txt.rarityLabel}]</span>
                    <span>{txt.title}</span>
                    {d.isNew ? (
                      <span className="rounded bg-emerald-500/25 px-1.5 py-0.5 text-[10px] text-emerald-300">
                        {en ? 'NEW' : 'НОВАЯ'}
                      </span>
                    ) : (
                      <span className="rounded bg-fuchsia-500/25 px-1.5 py-0.5 text-[10px] text-fuchsia-200">
                        +{d.shardsGained} {en ? 'Shards' : 'Оск.'}
                      </span>
                    )}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* Sub-Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0e1320] px-4 py-2.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-album-tab="blueprints"
              onClick={() => setTab('blueprints')}
              className={`font-racing cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.07em] transition ${
                tab === 'blueprints'
                  ? 'border-cyan-400/70 bg-cyan-500/22 text-white shadow-[0_0_16px_rgba(56,189,248,0.28)]'
                  : 'border-white/12 bg-white/[0.04] text-zinc-400 hover:text-white'
              }`}
            >
              {en ? `Ship Blueprints (${BLUEPRINT_CARDS.length})` : `Чертежи кораблей (${BLUEPRINT_CARDS.length})`}
            </button>

            <button
              type="button"
              data-album-tab="modules"
              onClick={() => setTab('modules')}
              className={`font-racing cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.07em] transition ${
                tab === 'modules'
                  ? 'border-fuchsia-400/75 bg-fuchsia-500/22 text-white shadow-[0_0_16px_rgba(168,85,247,0.3)]'
                  : 'border-white/12 bg-white/[0.04] text-zinc-400 hover:text-white'
              }`}
            >
              {en
                ? `Tactical Modules (${MODULE_CARDS.length}) · ${equippedSet.size}/${MAX_EQUIPPED_MODULES}`
                : `Боевые модули (${MODULE_CARDS.length}) · ${equippedSet.size}/${MAX_EQUIPPED_MODULES}`}
            </button>

            {onOpenAlienAtlas && (
              <button
                type="button"
                onClick={onOpenAlienAtlas}
                className="font-racing cursor-pointer rounded-xl border border-white/14 bg-white/[0.04] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.06em] text-zinc-300 transition hover:border-sky-400/45 hover:text-white"
              >
                {en ? 'Creature Atlas' : 'Атлас существ'}
              </button>
            )}
          </div>

          <span className="text-[11px] text-zinc-400">
            {en
              ? 'Duplicate cards convert into Synthesis Shards to craft any missing card.'
              : 'Повторы превращаются в Осколки синтеза — можно скрафтить любую нужную карту.'}
          </span>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          {tab === 'blueprints' ? (
            <div className="flex flex-col gap-5">
              {blueprintShips.map((ship) => {
                const locShip = getLocalizedPlane(ship, lang);
                const cards = getShipBlueprintCards(ship.id as PlaneId);
                const prog = getShipBlueprintProgress(save.collectedCards, ship.id as PlaneId);
                const unlocked = save.ownedPlanes.includes(ship.id) || prog.complete;
                const pct = Math.round((prog.owned / Math.max(1, prog.required)) * 100);
                const rarityMeta = CARD_RARITY_META[cards[0]?.rarity ?? 'rare'];

                return (
                  <div
                    key={ship.id}
                    className="rounded-2xl border border-white/12 bg-[#121726]/92 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span
                          className="font-mono-num rounded-lg border px-2 py-0.5 text-[10px] font-black uppercase"
                          style={{
                            borderColor: rarityMeta.borderHex,
                            color: rarityMeta.textHex,
                            backgroundColor: rarityMeta.badgeBgCss,
                          }}
                        >
                          #{ship.index} · {en ? rarityMeta.labelEn : rarityMeta.labelRu}
                        </span>
                        <h3 className="font-racing text-base font-extrabold uppercase text-white sm:text-lg">
                          {locShip.name}
                        </h3>
                        <span className="text-xs text-zinc-400">{locShip.tierLabel}</span>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-28 overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: unlocked ? '#10b981' : rarityMeta.borderHex,
                              }}
                            />
                          </div>
                          <span className="font-mono-num text-xs font-bold text-zinc-200">
                            {prog.owned}/{prog.required}
                          </span>
                        </div>
                        {unlocked ? (
                          <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/55 bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-emerald-200">
                            <Check className="h-3 w-3" />
                            <span>{en ? 'UNLOCKED' : 'ОТКРЫТ'}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] font-bold uppercase text-zinc-300">
                            <Lock className="h-3 w-3" />
                            <span>{en ? 'COLLECT BLUEPRINTS' : 'СОБЕРИ ЧЕРТЕЖИ'}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                      {cards.map((card) => {
                        const owned = ownedSet.has(card.id);
                        const meta = CARD_RARITY_META[card.rarity];
                        const txt = getLocalizedCardText(card, lang);
                        const canCraft = !owned && save.synthesisShards >= card.craftCost;

                        return (
                          <div
                            key={card.id}
                            data-blueprint-card={card.id}
                            data-card-owned={owned ? 'true' : 'false'}
                            className="group relative flex flex-col overflow-hidden rounded-xl border bg-[#0b101d] transition duration-200 hover:-translate-y-0.5"
                            style={{
                              borderColor: owned ? meta.borderHex : 'rgba(255,255,255,0.12)',
                              boxShadow: owned ? `0 0 20px ${meta.glowHex}` : undefined,
                            }}
                          >
                            <div
                              className="h-[2.5px] w-full"
                              style={{ backgroundColor: owned ? meta.borderHex : 'rgba(255,255,255,0.12)' }}
                            />
                            <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#070b15]">
                              {card.imageSrc && (
                                <img
                                  src={card.imageSrc}
                                  alt={txt.title}
                                  className={`h-full w-full object-cover transition duration-300 ${
                                    owned
                                      ? 'group-hover:scale-105'
                                      : 'brightness-[0.28] contrast-125 grayscale'
                                  }`}
                                />
                              )}
                              {owned && (
                                <div
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-0 opacity-35"
                                  style={{
                                    backgroundImage:
                                      'linear-gradient(125deg, transparent 20%, rgba(255,255,255,0.28) 48%, transparent 72%)',
                                  }}
                                />
                              )}
                              <span
                                className="font-mono-num absolute top-1.5 left-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-black uppercase"
                                style={{ color: owned ? meta.textHex : '#94a3b8' }}
                              >
                                {card.partCode}
                              </span>
                              {!owned && (
                                <div className="absolute inset-0 flex items-center justify-center bg-black/35">
                                  <Lock className="h-4 w-4 text-zinc-400" />
                                </div>
                              )}
                            </div>

                            <div className="flex flex-1 flex-col justify-between gap-2 p-2.5">
                              <div>
                                <div className="font-racing truncate text-[11px] font-bold uppercase text-white">
                                  {txt.title}
                                </div>
                                <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-zinc-400">
                                  {txt.desc}
                                </p>
                              </div>

                              {owned ? (
                                <span className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 py-1 text-[10px] font-bold uppercase text-emerald-300">
                                  <Check className="h-3 w-3" />
                                  <span>{en ? 'COLLECTED' : 'В АНГАРЕ'}</span>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  data-craft-card={card.id}
                                  disabled={!canCraft}
                                  onClick={() => onCraftCard(card.id)}
                                  className={`font-mono-num flex w-full cursor-pointer items-center justify-center gap-1 rounded-lg border py-1 text-[10px] font-bold uppercase transition ${
                                    canCraft
                                      ? 'border-fuchsia-400/70 bg-fuchsia-500/22 text-fuchsia-100 hover:bg-fuchsia-500/35'
                                      : 'cursor-not-allowed border-white/10 bg-white/[0.04] text-zinc-500'
                                  }`}
                                >
                                  <Wrench className="h-2.5 w-2.5" />
                                  <span>
                                    {en ? `CRAFT · ${card.craftCost}` : `СИНТЕЗ · ${card.craftCost}`}
                                  </span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {/* Active 2-Slot Tactical Loadout Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-fuchsia-400/35 bg-gradient-to-r from-[#17122b] via-[#121629] to-[#111b2a] p-4">
                <div>
                  <div className="font-racing text-sm font-extrabold uppercase text-white">
                    {en
                      ? `ACTIVE SHIP MODULE SLOTS (${save.equippedModules.length}/${MAX_EQUIPPED_MODULES})`
                      : `АКТИВНЫЕ СЛОТЫ МОДУЛЕЙ (${save.equippedModules.length}/${MAX_EQUIPPED_MODULES})`}
                  </div>
                  <p className="text-xs text-zinc-400">
                    {en
                      ? 'Equip up to 2 tactical modules — active on every spacecraft in Missions, Free Flight, and Risk Run!'
                      : 'Установи до 2 тактических модулей — работают на любом корабле в Миссиях, Свободном полёте и Куш-забеге!'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[0, 1].map((slotIdx) => {
                    const modId = save.equippedModules[slotIdx];
                    const modCard = modId ? getCollectibleCardById(modId) : undefined;
                    const txt = modCard ? getLocalizedCardText(modCard, lang) : null;
                    return (
                      <div
                        key={slotIdx}
                        className={`flex min-w-[170px] items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold ${
                          modCard
                            ? 'border-cyan-400/60 bg-cyan-500/18 text-white'
                            : 'border-dashed border-white/20 bg-white/[0.03] text-zinc-500'
                        }`}
                      >
                        <Cpu className="h-4 w-4 shrink-0 text-cyan-300" />
                        <span className="truncate">
                          {txt ? txt.title : en ? `Slot ${slotIdx + 1} Empty` : `Слот ${slotIdx + 1} пуст`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* All 12 Tactical Module Cards */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {MODULE_CARDS.map((card) => {
                  const owned = ownedSet.has(card.id);
                  const equipped = equippedSet.has(card.id);
                  const meta = CARD_RARITY_META[card.rarity];
                  const txt = getLocalizedCardText(card, lang);
                  const canCraft = !owned && save.synthesisShards >= card.craftCost;

                  return (
                    <div
                      key={card.id}
                      data-module-card={card.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border bg-[#111625] p-4 transition duration-200 hover:-translate-y-0.5"
                      style={{
                        borderColor: equipped
                          ? '#38e8ff'
                          : owned
                          ? meta.borderHex
                          : 'rgba(255,255,255,0.12)',
                        boxShadow: equipped
                          ? '0 0 24px rgba(56, 232, 255, 0.36)'
                          : owned
                          ? `0 0 18px ${meta.glowHex}`
                          : undefined,
                      }}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="font-mono-num rounded-md border px-2 py-0.5 text-[9px] font-black uppercase"
                            style={{
                              borderColor: meta.borderHex,
                              color: meta.textHex,
                              backgroundColor: meta.badgeBgCss,
                            }}
                          >
                            {txt.rarityLabel}
                          </span>
                          <span className="font-mono-num text-[10px] font-bold text-cyan-300">
                            {txt.subtitle}
                          </span>
                        </div>

                        <div className="mt-2.5 flex items-center gap-2.5">
                          <div
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15"
                            style={{ backgroundColor: `${card.accentHex}24`, color: card.accentHex }}
                          >
                            <Cpu className="h-5 w-5" />
                          </div>
                          <h4 className="font-racing text-sm font-extrabold uppercase text-white">
                            {txt.title}
                          </h4>
                        </div>

                        <p className="mt-2 text-xs leading-relaxed text-zinc-400">{txt.desc}</p>
                      </div>

                      {owned ? (
                        <button
                          type="button"
                          data-equip-module={card.id}
                          onClick={() => onToggleModule(card.id)}
                          className={`font-racing flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-extrabold uppercase tracking-[0.07em] transition ${
                            equipped
                              ? 'border-emerald-400/70 bg-emerald-500/22 text-emerald-200 hover:bg-emerald-500/32'
                              : 'border-cyan-400/65 bg-cyan-500/20 text-white hover:bg-cyan-500/32'
                          }`}
                        >
                          {equipped ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              <span>{en ? 'EQUIPPED (CLICK TO REMOVE)' : 'АКТИВЕН (СНЯТЬ)'}</span>
                            </>
                          ) : (
                            <span>{en ? 'EQUIP MODULE' : 'УСТАНОВИТЬ'}</span>
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          data-craft-card={card.id}
                          disabled={!canCraft}
                          onClick={() => onCraftCard(card.id)}
                          className={`font-mono-num flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold uppercase transition ${
                            canCraft
                              ? 'border-fuchsia-400/70 bg-fuchsia-500/22 text-fuchsia-100 hover:bg-fuchsia-500/35'
                              : 'cursor-not-allowed border-white/10 bg-white/[0.04] text-zinc-500'
                          }`}
                        >
                          <Wrench className="h-3.5 w-3.5" />
                          <span>
                            {en
                              ? `SYNTHESIZE · ${card.craftCost} SHARDS`
                              : `СИНТЕЗ · ${card.craftCost} ОСК.`}
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
