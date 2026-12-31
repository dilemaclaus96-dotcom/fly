import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Cpu,
  Gift,
  Layers,
  Lock,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { getPlaneById, PLANES, PlaneId } from '../game/airCatalog';
import { getAdCapsuleRemainingMs, PilotSave } from '../game/airEconomy';
import { AppLang, getLocalizedPlane } from '../game/airI18n';
import {
  BLUEPRINT_CARDS,
  CARD_RARITY_META,
  CardDropItem,
  COLLECTIBLE_CARDS,
  getCollectibleCardById,
  getLocalizedCardText,
  getNextBlueprintTargetShip,
  getShipBlueprintCards,
  getShipBlueprintProgress,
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
}) => {
  const en = lang === 'en';
  const [tab, setTab] = useState<'blueprints' | 'modules'>(initialTab);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const ownedSet = useMemo(() => new Set(save.collectedCards ?? []), [save.collectedCards]);
  const activeModuleId = save.equippedModules?.[0] ?? null;
  const activeModuleCard = activeModuleId ? getCollectibleCardById(activeModuleId) : undefined;
  const activeModuleTxt = activeModuleCard ? getLocalizedCardText(activeModuleCard, lang) : null;

  const blueprintShips = useMemo(() => PLANES.filter((p) => !p.isFree), []);
  const nextTargetShipId = useMemo(
    () => getNextBlueprintTargetShip(save.collectedCards ?? [], save.ownedPlanes ?? []),
    [save.collectedCards, save.ownedPlanes]
  );
  const nextTargetShip = nextTargetShipId ? getPlaneById(nextTargetShipId) : null;
  const nextTargetProg = nextTargetShipId
    ? getShipBlueprintProgress(save.collectedCards, nextTargetShipId)
    : null;

  const capsuleCooldownMs = getAdCapsuleRemainingMs(save, nowMs);
  const capsuleReady = capsuleCooldownMs <= 0;

  return (
    <div
      data-card-album-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050811]/92 p-3 backdrop-blur-md sm:p-5"
    >
      <div className="relative flex h-full max-h-[92vh] w-full max-w-[1360px] flex-col overflow-hidden rounded-2xl border border-white/14 bg-[#0b101d] shadow-[0_36px_110px_rgba(0,0,0,0.92)]">
        <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#3b82f6] to-transparent opacity-80" />

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0e1526]/95 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#3b82f6]/55 bg-gradient-to-br from-[#1d4ed8] via-[#1e40af] to-[#0f2454] text-white shadow-[0_0_20px_rgba(37,99,235,0.35)]">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-racing text-lg font-extrabold uppercase tracking-[0.08em] text-white sm:text-xl">
                {en ? 'SHIP PARTS & MODULES' : 'ДЕТАЛИ КОРАБЛЕЙ И МОДУЛИ'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {en
                  ? 'Assemble 7 elite spacecraft from unique 3D parts and equip 1 tactical combat module'
                  : 'Собирай уникальные детали для открытия кораблей #4–#10 и выбирай 1 боевой модуль'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="font-mono-num flex items-center gap-1.5 rounded-xl border border-[#3b82f6]/40 bg-[#0f2247]/80 px-3 py-1.5 text-xs font-bold text-sky-200">
              <Sparkles className="h-3.5 w-3.5 text-sky-400" />
              <span>
                {ownedSet.size} / {COLLECTIBLE_CARDS.length}
              </span>
            </div>

            <div
              data-synthesis-shards="true"
              className="font-mono-num flex items-center gap-1.5 rounded-xl border border-indigo-400/35 bg-indigo-950/70 px-3 py-1.5 text-xs font-bold text-indigo-200"
            >
              <Wrench className="h-3.5 w-3.5 text-indigo-300" />
              <span>
                {save.synthesisShards} {en ? 'Shards' : 'Оск.'}
              </span>
            </div>

            {/* Rewarded Ad Hook #5: Cooldown-gated Parts Capsule (2 Cards) */}
            <button
              type="button"
              data-ad-capsule-btn="true"
              disabled={!capsuleReady || adPending}
              onClick={onOpenAdCapsule}
              className={`font-racing inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 text-[11px] font-extrabold uppercase tracking-[0.06em] transition ${
                capsuleReady
                  ? 'border-amber-300/75 bg-gradient-to-r from-[#d97706] via-[#ea580c] to-[#f97316] text-white shadow-[0_0_18px_rgba(234,88,12,0.38)] hover:brightness-110'
                  : 'cursor-not-allowed border-white/12 bg-white/[0.04] text-slate-400'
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
                    ? 'PARTS CAPSULE (2 · 1 AD)'
                    : 'КАПСУЛА (2 ДЕТАЛИ · 1 ВИДЕО)'
                  : `${en ? 'READY IN' : 'ЧЕРЕЗ'} ${formatCooldown(capsuleCooldownMs, lang)}`}
              </span>
            </button>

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

        {/* Last Opened Capsule Reveal Banner */}
        {lastCapsuleDrops && lastCapsuleDrops.length > 0 && (
          <div className="border-b border-sky-400/30 bg-gradient-to-r from-[#0e2046] via-[#132145] to-[#0e2046] px-4 py-2.5 sm:px-6">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <span className="font-racing text-xs font-extrabold uppercase tracking-[0.1em] text-sky-200">
                {en ? 'CAPSULE OPENED:' : 'ПОЛУЧЕНО ИЗ КАПСУЛЫ:'}
              </span>
              {lastCapsuleDrops.map((d, i) => {
                const c = getCollectibleCardById(d.cardId);
                if (!c) return null;
                const txt = getLocalizedCardText(c, lang);
                const meta = CARD_RARITY_META[c.rarity];
                return (
                  <span
                    key={`${d.cardId}-${i}`}
                    className="inline-flex items-center gap-2 rounded-xl border bg-[#091122] px-2.5 py-1 text-xs font-bold text-white"
                    style={{ borderColor: meta.borderHex }}
                  >
                    {c.imageSrc && (
                      <img
                        src={c.imageSrc}
                        alt={txt.title}
                        className="h-6 w-9 rounded object-cover"
                      />
                    )}
                    <span>{txt.title}</span>
                    {d.isNew ? (
                      <span className="rounded-md bg-emerald-500/25 px-1.5 py-0.5 text-[10px] text-emerald-300">
                        {en ? 'NEW' : 'НОВАЯ'}
                      </span>
                    ) : (
                      <span className="rounded-md bg-indigo-500/25 px-1.5 py-0.5 text-[10px] text-indigo-200">
                        +{d.shardsGained} {en ? 'Shards' : 'Оск.'}
                      </span>
                    )}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* Sub-Tabs — Clean 2-tab switch ONLY (NO Creature Atlas!) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0c1220] px-4 py-2.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-album-tab="blueprints"
              onClick={() => setTab('blueprints')}
              className={`font-racing cursor-pointer rounded-xl border px-4 py-1.5 text-xs font-bold uppercase tracking-[0.06em] transition ${
                tab === 'blueprints'
                  ? 'border-[#3b82f6]/85 bg-[#122652] text-white shadow-[0_0_16px_rgba(37,99,235,0.3)]'
                  : 'border-white/12 bg-white/[0.04] text-slate-400 hover:border-white/25 hover:text-white'
              }`}
            >
              {en
                ? `Ship Parts (${BLUEPRINT_CARDS.length})`
                : `Чертежи кораблей (${BLUEPRINT_CARDS.length})`}
            </button>

            <button
              type="button"
              data-album-tab="modules"
              onClick={() => setTab('modules')}
              className={`font-racing cursor-pointer rounded-xl border px-4 py-1.5 text-xs font-bold uppercase tracking-[0.06em] transition ${
                tab === 'modules'
                  ? 'border-[#3b82f6]/85 bg-[#122652] text-white shadow-[0_0_16px_rgba(37,99,235,0.3)]'
                  : 'border-white/12 bg-white/[0.04] text-slate-400 hover:border-white/25 hover:text-white'
              }`}
            >
              {en
                ? `Combat Modules (${MODULE_CARDS.length}) · ${activeModuleCard ? '1/1' : '0/1'}`
                : `Боевые модули (${MODULE_CARDS.length}) · ${activeModuleCard ? '1/1' : '0/1'}`}
            </button>
          </div>

          <span className="text-[11px] text-slate-400">
            {en
              ? 'Duplicates turn into Shards so you can craft any missing ship part or module.'
              : 'Повторы дают Осколки — за них можно собрать любую недостающую деталь.'}
          </span>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          {tab === 'blueprints' ? (
            <div className="flex flex-col gap-5">
              {/* Clear Player Goal Banner */}
              {nextTargetShip && nextTargetProg && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#3b82f6]/45 bg-gradient-to-r from-[#0d1c3d] via-[#102044] to-[#0b1630] px-4 py-3.5 shadow-[0_8px_28px_rgba(0,0,0,0.45)]">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-400/45 bg-sky-500/15 text-sky-300">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="font-racing text-sm font-extrabold uppercase tracking-[0.05em] text-white">
                        {en
                          ? `Next Ship to Assemble: #${nextTargetShip.index} ${getLocalizedPlane(nextTargetShip, lang).name}`
                          : `Следующий корабль: #${nextTargetShip.index} ${getLocalizedPlane(nextTargetShip, lang).name}`}
                      </div>
                      <p className="text-xs text-slate-300">
                        {en
                          ? `Collect glowing ship parts in flight or complete missions — ${nextTargetProg.required - nextTargetProg.owned} part(s) left to unlock!`
                          : `Собирай светящиеся детали в полёте и проходи миссии — до открытия осталось ${nextTargetProg.required - nextTargetProg.owned} дет.!`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="h-2.5 w-32 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#2563eb] via-[#38bdf8] to-[#7dd3fc] transition-all"
                        style={{
                          width: `${Math.round((nextTargetProg.owned / Math.max(1, nextTargetProg.required)) * 100)}%`,
                        }}
                      />
                    </div>
                    <span className="font-mono-num rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-xs font-extrabold text-sky-200">
                      {nextTargetProg.owned} / {nextTargetProg.required}
                    </span>
                  </div>
                </div>
              )}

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
                    className="rounded-2xl border border-white/10 bg-[#101626]/92 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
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
                        <span className="text-xs text-slate-400">{locShip.tierLabel}</span>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-28 overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: unlocked ? '#10b981' : '#38bdf8',
                              }}
                            />
                          </div>
                          <span className="font-mono-num text-xs font-bold text-slate-200">
                            {prog.owned}/{prog.required}
                          </span>
                        </div>
                        {unlocked ? (
                          <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/50 bg-emerald-500/18 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-emerald-200">
                            <Check className="h-3 w-3" />
                            <span>{en ? 'ASSEMBLED' : 'СОБРАН'}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/5 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-300">
                            <Lock className="h-3 w-3" />
                            <span>{en ? 'COLLECT PARTS' : 'СОБЕРИ ДЕТАЛИ'}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5">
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
                            className="group relative flex flex-col overflow-hidden rounded-xl border bg-[#090f1d] transition duration-200 hover:-translate-y-0.5"
                            style={{
                              borderColor: owned ? meta.borderHex : 'rgba(255,255,255,0.12)',
                              boxShadow: owned ? `0 0 18px ${meta.glowHex}` : undefined,
                            }}
                          >
                            <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#060c1a]">
                              {card.imageSrc && (
                                <img
                                  src={card.imageSrc}
                                  alt={txt.title}
                                  className={`h-full w-full object-cover transition duration-300 ${
                                    owned
                                      ? 'group-hover:scale-105'
                                      : 'brightness-[0.42] contrast-110 saturate-50'
                                  }`}
                                />
                              )}
                              <span
                                className="font-mono-num absolute top-1.5 left-1.5 rounded-md border border-white/10 bg-[#060c1a]/85 px-1.5 py-0.5 text-[9px] font-black uppercase"
                                style={{ color: owned ? meta.textHex : '#94a3b8' }}
                              >
                                {card.partIndex}/{cards.length} · {card.partCode}
                              </span>
                              {!owned && (
                                <div className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-lg border border-white/15 bg-black/70">
                                  <Lock className="h-3.5 w-3.5 text-slate-300" />
                                </div>
                              )}
                            </div>

                            <div className="flex flex-1 flex-col justify-between gap-2 p-2.5">
                              <div>
                                <div className="font-racing truncate text-xs font-bold uppercase text-white">
                                  {txt.title}
                                </div>
                                <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-slate-400">
                                  {txt.desc}
                                </p>
                              </div>

                              {owned ? (
                                <span className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 py-1 text-[10px] font-bold uppercase text-emerald-300">
                                  <Check className="h-3 w-3" />
                                  <span>{en ? 'COLLECTED' : 'СОБРАНА'}</span>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  data-craft-card={card.id}
                                  disabled={!canCraft}
                                  onClick={() => onCraftCard(card.id)}
                                  className={`font-mono-num flex w-full cursor-pointer items-center justify-center gap-1 rounded-lg border py-1.5 text-[10px] font-bold uppercase transition ${
                                    canCraft
                                      ? 'border-[#3b82f6]/80 bg-[#142a5c] text-sky-100 hover:bg-[#1b397a]'
                                      : 'cursor-not-allowed border-white/10 bg-white/[0.04] text-slate-500'
                                  }`}
                                >
                                  <Wrench className="h-3 w-3" />
                                  <span>
                                    {en ? `CRAFT · ${card.craftCost}` : `СОБРАТЬ · ${card.craftCost}`}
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
              {/* SINGLE ACTIVE MODULE BAR (No Slot 2!) */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#3b82f6]/45 bg-gradient-to-r from-[#0d1c3d] via-[#102044] to-[#0b1630] p-4 shadow-[0_8px_28px_rgba(0,0,0,0.45)]">
                <div className="flex items-center gap-3.5">
                  {activeModuleCard?.imageSrc ? (
                    <img
                      src={activeModuleCard.imageSrc}
                      alt={activeModuleTxt?.title ?? ''}
                      className="h-14 w-24 shrink-0 rounded-xl border border-sky-400/50 object-cover shadow-[0_0_16px_rgba(56,189,248,0.28)]"
                    />
                  ) : (
                    <div className="flex h-14 w-24 shrink-0 items-center justify-center rounded-xl border border-dashed border-white/20 bg-white/[0.03] text-slate-500">
                      <Cpu className="h-6 w-6" />
                    </div>
                  )}

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num rounded-md border border-sky-400/45 bg-sky-500/18 px-2 py-0.5 text-[10px] font-extrabold uppercase text-sky-200">
                        {en ? 'ACTIVE MODULE (1 SLOT)' : 'АКТИВНЫЙ МОДУЛЬ'}
                      </span>
                      {activeModuleTxt && (
                        <span className="font-racing text-sm font-extrabold uppercase text-white">
                          {activeModuleTxt.title}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-300">
                      {activeModuleTxt
                        ? activeModuleTxt.protects ?? activeModuleTxt.desc
                        : en
                        ? 'Choose 1 combat module below — it protects or boosts every spacecraft in all game modes.'
                        : 'Выбери 1 боевой модуль ниже — он работает на любом корабле во всех режимах игры.'}
                    </p>
                  </div>
                </div>

                {activeModuleCard && (
                  <button
                    type="button"
                    onClick={() => onToggleModule(activeModuleCard.id)}
                    className="font-racing cursor-pointer rounded-xl border border-white/18 bg-white/[0.07] px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.06em] text-slate-200 transition hover:border-white/35 hover:bg-white/[0.14] hover:text-white"
                  >
                    {en ? 'REMOVE' : 'СНЯТЬ'}
                  </button>
                )}
              </div>

              {/* All 12 Tactical Module Cards with Blender 3D Helios Showcase Visuals */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {MODULE_CARDS.map((card) => {
                  const owned = ownedSet.has(card.id);
                  const equipped = activeModuleId === card.id;
                  const meta = CARD_RARITY_META[card.rarity];
                  const txt = getLocalizedCardText(card, lang);
                  const canCraft = !owned && save.synthesisShards >= card.craftCost;

                  return (
                    <div
                      key={card.id}
                      data-module-card={card.id}
                      className="group flex flex-col overflow-hidden rounded-2xl border bg-[#0e1526] transition duration-200 hover:-translate-y-0.5"
                      style={{
                        borderColor: equipped
                          ? '#38bdf8'
                          : owned
                          ? meta.borderHex
                          : 'rgba(255,255,255,0.12)',
                        boxShadow: equipped
                          ? '0 0 24px rgba(56, 189, 248, 0.36)'
                          : owned
                          ? `0 0 16px ${meta.glowHex}`
                          : undefined,
                      }}
                    >
                      {/* Big 3D Helios Module Showcase Image */}
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#060c1a]">
                        {card.imageSrc && (
                          <img
                            src={card.imageSrc}
                            alt={txt.title}
                            className={`h-full w-full object-cover transition duration-300 ${
                              owned
                                ? 'group-hover:scale-105'
                                : 'brightness-[0.45] contrast-110 saturate-60'
                            }`}
                          />
                        )}
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0e1526] via-transparent to-black/25" />

                        <span
                          className="font-mono-num absolute top-2 left-2 rounded-md border px-2 py-0.5 text-[9px] font-black uppercase"
                          style={{
                            borderColor: meta.borderHex,
                            color: meta.textHex,
                            backgroundColor: 'rgba(6, 12, 26, 0.88)',
                          }}
                        >
                          {txt.rarityLabel}
                        </span>

                        <span className="font-mono-num absolute top-2 right-2 rounded-md border border-sky-400/35 bg-[#060c1a]/88 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                          {txt.subtitle}
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
                        <div>
                          <h4 className="font-racing text-sm font-extrabold uppercase text-white">
                            {txt.title}
                          </h4>

                          {txt.protects && (
                            <div className="mt-1.5 flex items-center gap-1.5 rounded-lg border border-sky-400/30 bg-[#0b1c3d]/85 px-2.5 py-1.5 text-[11px] font-semibold text-sky-200">
                              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                              <span className="leading-snug">{txt.protects}</span>
                            </div>
                          )}

                          <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
                            {txt.desc}
                          </p>
                        </div>

                        {owned ? (
                          <button
                            type="button"
                            data-equip-module={card.id}
                            onClick={() => onToggleModule(card.id)}
                            className={`font-racing flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-extrabold uppercase tracking-[0.06em] transition ${
                              equipped
                                ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                                : 'border-[#3b82f6]/75 bg-[#142a5c] text-white hover:bg-[#1c3c82]'
                            }`}
                          >
                            {equipped ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                <span>{en ? 'ACTIVE (REMOVE)' : 'АКТИВЕН (СНЯТЬ)'}</span>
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
                                ? 'border-[#3b82f6]/75 bg-[#142a5c] text-sky-100 hover:bg-[#1c3c82]'
                                : 'cursor-not-allowed border-white/10 bg-white/[0.04] text-slate-500'
                            }`}
                          >
                            <Wrench className="h-3.5 w-3.5" />
                            <span>
                              {en
                                ? `CRAFT · ${card.craftCost} SHARDS`
                                : `СОБРАТЬ · ${card.craftCost} ОСК.`}
                            </span>
                          </button>
                        )}
                      </div>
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
