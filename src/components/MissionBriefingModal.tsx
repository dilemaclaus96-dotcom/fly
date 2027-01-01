import React from 'react';
import { Flame, Star } from 'lucide-react';
import { getMapCardArt } from '../game/airAssets';
import { MapDef } from '../game/airCatalog';
import { AppLang, getLocalizedMap } from '../game/airI18n';
import { getLocalizedMissionContract, getMissionContractByMapId } from '../game/missionModes';

interface MissionBriefingModalProps {
  map: MapDef;
  lang: AppLang;
  seenCount?: number;
  onConfirmLaunch: () => void;
  onCancel: () => void;
}

export const MissionBriefingModal: React.FC<MissionBriefingModalProps> = ({
  map,
  lang,
  onConfirmLaunch,
  onCancel,
}) => {
  const isRu = lang === 'ru';
  const locMap = getLocalizedMap(map, lang);
  const contract = getMissionContractByMapId(map.id);
  const locContract = getLocalizedMissionContract(contract, lang);
  const artSrc = getMapCardArt(map);

  return (
    <div
      data-mission-briefing-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#03060f]/84 p-4 backdrop-blur-md"
    >
      <div className="relative w-full max-w-[520px] overflow-hidden rounded-xl border border-white/15 border-b-[4px] border-b-[#050812] bg-[#0b101d] shadow-[0_32px_90px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.18)]">
        {/* Top Sector Accent Line */}
        <div
          className="h-[2px] w-full"
          style={{
            background: `linear-gradient(90deg, transparent, ${contract.accentHex}, transparent)`,
          }}
        />

        {/* Atmospheric Planet Artwork Header — Centered Map Name, Zero Clutter */}
        <div className="relative flex h-36 w-full items-end justify-center overflow-hidden bg-[#060913]">
          <img
            src={artSrc}
            alt={locMap.name}
            className="absolute inset-0 h-full w-full object-cover brightness-[0.8] contrast-[1.08]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b101d] via-[#0b101d]/42 to-black/32" />

          {/* Corner HUD Brackets */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 left-3 h-3 w-3 border-t-2 border-l-2 opacity-65"
            style={{ borderColor: contract.accentHex }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 right-3 h-3 w-3 border-t-2 border-r-2 opacity-65"
            style={{ borderColor: contract.accentHex }}
          />

          <h2 className="font-racing relative z-10 px-6 pb-4 text-center text-3xl font-black uppercase tracking-[0.06em] text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.95)] sm:text-[34px]">
            {locMap.name}
          </h2>
        </div>

        {/* Clean Game-Native Body — Open Spacing & Hairline Dividers (No Nested Boxes) */}
        <div className="flex flex-col px-6 pt-3 pb-6">
          {/* Mission Objective */}
          <div className="text-center">
            <div
              className="font-racing text-[11px] font-extrabold uppercase tracking-[0.16em]"
              style={{ color: contract.accentHex }}
            >
              {isRu ? 'ЗАДАЧА МИССИИ' : 'MISSION OBJECTIVE'}
            </div>
            <p className="mx-auto mt-2 max-w-[470px] text-balance text-[15px] font-medium leading-relaxed text-slate-100">
              {locContract.brief}
            </p>
          </div>

          <div className="my-5 h-px w-full bg-gradient-to-r from-transparent via-white/14 to-transparent" />

          {/* 3-Star Podium / Goal Ladder */}
          <div className="flex flex-col gap-2.5">
            {locContract.stars.map((goalText, idx) => {
              const count = idx + 1;
              return (
                <div
                  key={count}
                  className="flex items-center justify-between gap-4 border-b border-white/[0.06] pb-2.5 last:border-b-0 last:pb-0"
                >
                  <span className="inline-flex shrink-0 items-center gap-1">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`h-4 w-4 ${
                          s <= count
                            ? 'fill-[#fde047] text-[#fde047] drop-shadow-[0_0_6px_rgba(253,224,71,0.5)]'
                            : 'text-white/14'
                        }`}
                      />
                    ))}
                  </span>
                  <span className="text-right text-[13px] font-semibold text-slate-100 sm:text-sm">
                    {goalText}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Launch Action Row (Back & Fly preserved) */}
          <div className="mt-6 grid grid-cols-[1fr_2fr] gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              className="font-racing flex cursor-pointer items-center justify-center rounded-xl border border-white/16 border-b-[3px] border-b-[#070a14] bg-gradient-to-b from-[#1e263c] to-[#121728] px-4 py-3 text-xs font-bold uppercase tracking-[0.07em] text-slate-200 transition hover:border-white/35 hover:text-white active:translate-y-[1px]"
            >
              {isRu ? 'НАЗАД' : 'BACK'}
            </button>

            <button
              type="button"
              data-briefing-launch="true"
              onClick={onConfirmLaunch}
              className="cta-fly-orange font-racing flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#ffab73]/80 px-5 py-3 text-xs font-extrabold uppercase tracking-[0.09em] text-white shadow-[0_8px_22px_rgba(249,115,22,0.42),inset_0_1px_0_rgba(255,235,210,0.55)] transition hover:brightness-110 active:translate-y-[1px]"
            >
              <Flame className="h-4 w-4 shrink-0" />
              <span>{isRu ? 'ПОНЯТНО · В ПОЛЁТ' : 'GOT IT · FLY'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
