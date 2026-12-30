import React, { useMemo, useState } from 'react';
import {
  Check,
  Eye,
  Lock,
  Radio,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import {
  ALIEN_CREATURES,
  AlienCreatureDef,
  AlienRarity,
  ATLAS_MILESTONES,
  getAlienPortraitDataUri,
  getLocalizedAlien,
  RARITY_META,
} from '../game/alienAtlas';
import { PilotSave } from '../game/airEconomy';
import { AppLang, getNumberLocale, getUiStrings } from '../game/airI18n';
import { FlysCoin } from './FlysCoin';

interface GalacticAtlasModalProps {
  save: PilotSave;
  lang: AppLang;
  onClose: () => void;
  onDecryptAlien: (creatureId: string) => void;
  onEquipCosmetic: (milestoneId: string, kind: 'livery' | 'trail' | 'emblem') => void;
}

type RarityFilter = 'all' | AlienRarity;
type ChapterFilter = 'all' | 1 | 2 | 3;
type AtlasTab = 'creatures' | 'cosmetics';

function getRarityCardClass(rarity: AlienRarity, unlocked: boolean): string {
  if (!unlocked) {
    return 'border-white/12 bg-[#14161f]/94 hover:border-[#38a6ff]/50';
  }
  switch (rarity) {
    case 'legendary':
      return 'holo-card-legendary';
    case 'epic':
      return 'holo-card-epic';
    case 'rare':
      return 'holo-card-rare';
    default:
      return 'holo-card-common';
  }
}

export const GalacticAtlasModal: React.FC<GalacticAtlasModalProps> = ({
  save,
  lang,
  onClose,
  onDecryptAlien,
  onEquipCosmetic,
}) => {
  const ui = getUiStrings(lang);
  const numLocale = getNumberLocale(lang);
  const closeLabel = lang === 'en' ? 'Close' : 'Закрыть';
  const [tab, setTab] = useState<AtlasTab>('creatures');
  const [rarityFilter, setRarityFilter] = useState<RarityFilter>('all');
  const [chapterFilter, setChapterFilter] = useState<ChapterFilter>('all');
  const [inspected, setInspected] = useState<AlienCreatureDef | null>(null);

  const unlockedSet = useMemo(() => new Set(save.unlockedAliens ?? []), [save.unlockedAliens]);
  const scannedSet = useMemo(() => new Set(save.scannedAliens ?? []), [save.scannedAliens]);
  const unlockedCount = unlockedSet.size;

  const filteredCreatures = useMemo(() => {
    return ALIEN_CREATURES.filter((c) => {
      if (rarityFilter !== 'all' && c.rarity !== rarityFilter) return false;
      if (chapterFilter !== 'all' && c.chapter !== chapterFilter) return false;
      return true;
    });
  }, [rarityFilter, chapterFilter]);

  const rarityLabel = (rarity: AlienRarity) => {
    const meta = RARITY_META[rarity];
    return lang === 'ru' ? meta.labelRu : meta.labelEn;
  };

  return (
    <div
      data-atlas-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090a0f]/92 p-3 sm:p-5"
    >
      <div className="hud-grid-bg relative flex h-full max-h-[92vh] w-full max-w-[1340px] flex-col overflow-hidden rounded-2xl border border-white/14 bg-[#101219] shadow-[0_36px_110px_rgba(0,0,0,0.92)]">
        <div className="h-[2px] w-full bg-gradient-to-r from-[#007a9e] via-[#38a6ff] to-[#0062ff]" />

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#14161f]/94 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#38a6ff]/65 bg-gradient-to-br from-[#007a9e] via-[#0072d6] to-[#0062ff] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_14px_rgba(0,118,255,0.34)]">
              <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
                <rect
                  x="3.6"
                  y="4.4"
                  width="10.4"
                  height="14.4"
                  rx="2"
                  transform="rotate(-11 8.8 11.6)"
                  fill="rgba(12, 16, 15, 0.92)"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <rect
                  x="9.2"
                  y="4.2"
                  width="11.2"
                  height="15.2"
                  rx="2.1"
                  transform="rotate(5 14.8 11.8)"
                  fill="rgba(12, 16, 15, 0.95)"
                  stroke="currentColor"
                  strokeWidth="1.6"
                />
                <path
                  d="M14.9 8.2L17.1 11.4L14.9 14.6L12.7 11.4L14.9 8.2Z"
                  fill="currentColor"
                  fillOpacity="0.95"
                />
              </svg>
            </div>
            <div>
              <h2 className="font-racing text-lg font-bold uppercase tracking-[0.1em] text-[#f6f3ee] sm:text-xl">
                {ui.atlasTitle}
              </h2>
              <p className="text-[11px] text-zinc-400">{ui.atlasSubtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              data-atlas-progress="true"
              className="font-mono-num flex items-center gap-1.5 rounded-xl border border-[#38a6ff]/60 bg-gradient-to-br from-[#007a9e]/85 via-[#0072d6]/85 to-[#0062ff]/90 px-3 py-1.5 text-xs font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_12px_rgba(0,114,214,0.28)]"
            >
              <span>
                {unlockedCount} / {ALIEN_CREATURES.length}
              </span>
            </div>

            <div className="font-mono-num flex items-center gap-1.5 rounded-xl border border-white/14 bg-[#171922] px-3 py-1.5 text-xs font-bold text-[#e7dcc0]">
              <FlysCoin size="xs" />
              <span>
                {save.flys.toLocaleString(numLocale)} {ui.creditsShort}
              </span>
            </div>

            <button
              type="button"
              data-atlas-close="true"
              aria-label={closeLabel}
              onClick={onClose}
              className="flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3 text-xs font-bold uppercase tracking-[0.08em] text-zinc-200 transition hover:border-white/35 hover:bg-white/[0.12] hover:text-white"
            >
              <X className="h-4 w-4" />
              <span className="hidden sm:inline">{closeLabel}</span>
            </button>
          </div>
        </div>

        {/* Sub-navigation: Tabs + Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#11131a]/92 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-atlas-tab="creatures"
              onClick={() => setTab('creatures')}
              className={`font-racing cursor-pointer rounded-xl border px-3.5 py-1 text-xs font-bold uppercase tracking-[0.08em] transition ${
                tab === 'creatures'
                  ? 'border-[#38a6ff]/65 bg-gradient-to-br from-[#007a9e] via-[#0072d6] to-[#0062ff] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_12px_rgba(0,114,214,0.3)]'
                  : 'border-white/12 bg-white/[0.04] text-zinc-400 hover:text-white'
              }`}
            >
              {ui.atlasCollectionTab} (50)
            </button>
            <button
              type="button"
              data-atlas-tab="cosmetics"
              onClick={() => setTab('cosmetics')}
              className={`font-racing cursor-pointer rounded-xl border px-3.5 py-1 text-xs font-bold uppercase tracking-[0.08em] transition ${
                tab === 'cosmetics'
                  ? 'border-orange-400/55 bg-orange-500/80 text-white'
                  : 'border-white/12 bg-white/[0.04] text-zinc-400 hover:text-white'
              }`}
            >
              {ui.atlasMilestonesTab} ({ATLAS_MILESTONES.length})
            </button>
          </div>

          {tab === 'creatures' && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'common', 'rare', 'epic', 'legendary'] as RarityFilter[]).map((rf) => {
                const active = rarityFilter === rf;
                const label = rf === 'all' ? ui.atlasAllFilter : rarityLabel(rf);
                return (
                  <button
                    key={rf}
                    type="button"
                    data-atlas-rarity={rf}
                    onClick={() => setRarityFilter(rf)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.07em] transition ${
                      active
                        ? 'border-[#38a6ff]/65 bg-gradient-to-br from-[#007a9e] via-[#0072d6] to-[#0062ff] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                        : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}

            </div>
          )}
        </div>

        {/* Main Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          {tab === 'creatures' ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {filteredCreatures.map((creature) => {
                const unlocked = unlockedSet.has(creature.id);
                const scanned = scannedSet.has(creature.id);
                const loc = getLocalizedAlien(creature, lang);
                const meta = RARITY_META[creature.rarity];
                const canAfford = save.flys >= creature.decryptCredits;
                const portraitSrc = getAlienPortraitDataUri(creature);

                return (
                  <div
                    key={creature.id}
                    data-alien-card={creature.id}
                    data-alien-unlocked={unlocked ? 'true' : 'false'}
                    className={`group relative flex flex-col overflow-hidden rounded-2xl border shadow-[0_10px_26px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.1)] transition duration-200 hover:-translate-y-0.5 ${getRarityCardClass(
                      creature.rarity,
                      unlocked
                    )}`}
                  >
                    {/* Top rarity bar */}
                    <div
                      className="h-[2.5px] w-full"
                      style={{ backgroundColor: unlocked ? meta.borderCss : 'rgba(255,255,255,0.12)' }}
                    />

                    {/* Holographic Specimen Portrait */}
                    <button
                      type="button"
                      onClick={() => unlocked && setInspected(creature)}
                      className={`relative aspect-[4/3] w-full overflow-hidden bg-[#0c0e15] text-left ${
                        unlocked ? 'cursor-pointer' : 'cursor-default'
                      }`}
                    >
                      <img
                        src={portraitSrc}
                        alt={unlocked ? loc.name : `#${creature.number}`}
                        className={`h-full w-full object-cover transition duration-300 ${
                          unlocked
                            ? 'group-hover:scale-105'
                            : 'brightness-[0.22] contrast-125 grayscale'
                        }`}
                      />
                      {unlocked && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 opacity-35"
                          style={{
                            backgroundImage:
                              'repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 4px), linear-gradient(125deg, transparent 20%, rgba(255,255,255,0.22) 48%, transparent 72%)',
                          }}
                        />
                      )}
                      <span className="font-mono-num absolute top-2 left-2 rounded-md border border-white/10 bg-[#10121a]/82 px-1.5 py-0.5 text-[10px] font-bold text-zinc-200">
                        #{String(creature.number).padStart(2, '0')}
                      </span>
                      <span
                        className="absolute top-2 right-2 rounded-md border px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.06em]"
                        style={{
                          borderColor: `${meta.borderCss}70`,
                          backgroundColor: 'rgba(14,16,24,0.84)',
                          color: meta.textCss,
                        }}
                      >
                        {rarityLabel(creature.rarity)}
                      </span>

                      {scanned && (
                        <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md border border-[#38a6ff]/45 bg-[#0a233d]/88 px-1.5 py-0.5 text-[9px] font-bold uppercase text-sky-300">
                          <Radio className="h-2.5 w-2.5" />
                          <span>{ui.atlasScannedBadge}</span>
                        </span>
                      )}

                      {!unlocked && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/30">
                          <Lock className="h-5 w-5 text-zinc-400/80" />
                          <span className="px-2 text-center text-[9px] font-bold uppercase tracking-[0.08em] text-zinc-300">
                            {ui.atlasLockedLabel}
                          </span>
                        </div>
                      )}

                      {unlocked && (
                        <span className="absolute right-2 bottom-2 flex h-6 w-6 items-center justify-center rounded-lg border border-white/15 bg-[#10121a]/80 text-sky-300 opacity-0 transition group-hover:opacity-100">
                          <Eye className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </button>

                    {/* Metadata & Action */}
                    <div className="flex flex-1 flex-col justify-between gap-2 p-3">
                      <div>
                        <div className="font-racing truncate text-xs font-bold uppercase text-[#f6f3ee]">
                          {unlocked
                            ? loc.name
                            : `#${String(creature.number).padStart(2, '0')} · ${ui.atlasLockedLabel}`}
                        </div>
                        <div className="truncate text-[10px] font-medium text-sky-300/85">
                          {loc.habitat}
                        </div>
                        <p className="mt-1 line-clamp-2 text-[10px] leading-snug text-zinc-400">
                          {unlocked ? loc.lore : loc.unlockHint}
                        </p>
                      </div>

                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => setInspected(creature)}
                          className="mt-1 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/14 bg-white/[0.06] py-1.5 text-[10px] font-bold uppercase tracking-[0.06em] text-zinc-200 transition hover:border-[#38a6ff]/55 hover:bg-[#0072d6]/20 hover:text-white"
                        >
                          <Sparkles className="h-3 w-3 text-sky-300" />
                          <span className="truncate">{loc.trait}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          data-decrypt-alien={creature.id}
                          disabled={!canAfford}
                          onClick={() => onDecryptAlien(creature.id)}
                          className={`font-mono-num mt-1 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-1.5 text-[10px] font-bold uppercase tracking-[0.06em] transition ${
                            canAfford
                              ? 'border-[#c9ad6a]/45 bg-[#c9ad6a]/14 text-[#edd7a1] hover:border-[#dfc27b]/70 hover:bg-[#c9ad6a]/24 hover:text-[#faf0d2]'
                              : 'cursor-not-allowed border-white/10 bg-white/[0.04] text-zinc-500'
                          }`}
                        >
                          <Unlock className="h-3 w-3" />
                          <span>{ui.atlasDecryptBtn(creature.decryptCredits)}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mx-auto max-w-4xl">
              <div className="mb-4 rounded-xl border border-sky-400/28 bg-sky-400/[0.08] px-4 py-2.5 text-xs text-sky-200">
                {ui.atlasCosmeticNote}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {ATLAS_MILESTONES.map((ms) => {
                  const earned = ms.checkUnlocked(unlockedSet);
                  const equipped =
                    (ms.kind === 'livery' && save.equippedLivery === ms.id) ||
                    (ms.kind === 'trail' && save.equippedTrail === ms.id) ||
                    (ms.kind === 'emblem' && save.equippedEmblem === ms.id);
                  const title = lang === 'ru' ? ms.titleRu : ms.titleEn;
                  const desc = lang === 'ru' ? ms.descRu : ms.descEn;
                  const reqText = lang === 'ru' ? ms.requirementTextRu : ms.requirementTextEn;

                  return (
                    <div
                      key={ms.id}
                      data-atlas-milestone={ms.id}
                      className={`flex items-center justify-between gap-3 rounded-2xl border p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ${
                        equipped
                          ? 'border-[#38a6ff]/60 bg-[#0072d6]/16'
                          : earned
                          ? 'border-[#38a6ff]/40 bg-[#121926]'
                          : 'border-white/12 bg-[#14161f]/92'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/16"
                          style={{ backgroundColor: `${ms.accentCss}28` }}
                        >
                          <span
                            className="h-5 w-5 rounded-full shadow-lg"
                            style={{
                              backgroundColor: ms.accentCss,
                              boxShadow: `0 0 12px ${ms.accentCss}`,
                            }}
                          />
                        </div>
                        <div>
                          <div className="font-racing text-sm font-bold uppercase text-[#f6f3ee]">
                            {title}
                          </div>
                          <div className="text-[11px] text-zinc-400">{desc}</div>
                          <div className="font-mono-num mt-1 text-[10px] font-bold text-sky-300">
                            {reqText}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        data-equip-milestone={ms.id}
                        disabled={!earned || equipped}
                        onClick={() => onEquipCosmetic(ms.id, ms.kind)}
                        className={`font-racing shrink-0 cursor-pointer rounded-xl border px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.08em] transition ${
                          equipped
                            ? 'border-[#38a6ff]/45 bg-[#0072d6]/20 text-sky-300'
                            : earned
                            ? 'border-[#38a6ff]/65 bg-gradient-to-br from-[#007a9e] via-[#0072d6] to-[#0062ff] text-white hover:brightness-110'
                            : 'cursor-not-allowed border-white/10 bg-white/[0.04] text-zinc-500'
                        }`}
                      >
                        {equipped ? (
                          <span className="inline-flex items-center gap-1">
                            <Check className="h-3.5 w-3.5" />
                            {ui.atlasEquippedBtn}
                          </span>
                        ) : earned ? (
                          ui.atlasEquipBtn
                        ) : (
                          <Lock className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Zoomed Holographic Card Inspector Overlay */}
        {inspected && (
          <div
            data-atlas-inspector="true"
            className="fixed inset-0 z-60 flex items-center justify-center bg-black/80 p-4"
            onClick={() => setInspected(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`relative w-full max-w-md overflow-hidden rounded-2xl border p-5 shadow-2xl ${getRarityCardClass(
                inspected.rarity,
                true
              )}`}
            >
              <button
                type="button"
                aria-label={closeLabel}
                onClick={() => setInspected(null)}
                className="absolute top-3.5 right-3.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-white/16 bg-[#10121a]/80 text-zinc-200 transition hover:border-white/35 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em]">
                <span className="font-mono-num text-zinc-300">
                  #{String(inspected.number).padStart(2, '0')}
                </span>
                <span style={{ color: RARITY_META[inspected.rarity].textCss }}>
                  {rarityLabel(inspected.rarity)}
                </span>
              </div>

              <div className="overflow-hidden rounded-xl border border-white/14 bg-[#0b0d14]">
                <img
                  src={getAlienPortraitDataUri(inspected)}
                  alt={getLocalizedAlien(inspected, lang).name}
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>

              <h3 className="font-racing mt-4 text-2xl font-bold uppercase text-white">
                {getLocalizedAlien(inspected, lang).name}
              </h3>
              <div className="mt-1 text-xs font-semibold text-sky-300">
                {getLocalizedAlien(inspected, lang).habitat}
              </div>
              <p className="mt-3 text-sm leading-relaxed text-zinc-300">
                {getLocalizedAlien(inspected, lang).lore}
              </p>
              <div className="mt-4 rounded-xl border border-[#38a6ff]/45 bg-gradient-to-br from-[#007a9e]/25 via-[#0072d6]/22 to-[#0062ff]/25 px-3.5 py-2 text-xs font-bold text-white">
                {getLocalizedAlien(inspected, lang).trait}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
