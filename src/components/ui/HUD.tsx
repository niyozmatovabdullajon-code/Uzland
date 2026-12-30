import React from 'react';
import {
  BookOpen,
  Clock,
  Globe,
  MapPin,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Gender } from '../../game/types';
import { Lang, SEASON_THEMES, Season, UI_COPY } from '../../data/districtsData';

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface HUDProps {
  displayName: string;
  gender: Gender;
  avatarUrl: string | null;
  stageNumber: number; // 1..20
  districtName: string;
  season?: Season;
  elapsedSec?: number;
  coins: number;
  muted: boolean;
  lang: Lang;
  onToggleMute: () => void;
  onToggleLang: () => void;
  onOpenPassport: () => void;
  onOpenMap: () => void;
  onOpenAdmin: () => void;
}

export const HUD: React.FC<HUDProps> = ({
  displayName,
  gender,
  avatarUrl,
  stageNumber,
  districtName,
  season,
  elapsedSec,
  coins,
  muted,
  lang,
  onToggleMute,
  onToggleLang,
  onOpenPassport,
  onOpenMap,
  onOpenAdmin,
}) => {
  const copy = UI_COPY[lang];
  const seasonTheme = season ? SEASON_THEMES[season] : null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 bg-slate-900 border border-amber-500/45 px-4 py-2.5 rounded-2xl shadow-lg">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-amber-500/20 border-2 border-amber-400 overflow-hidden flex items-center justify-center shrink-0">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt="avatar"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-xl">{gender === 'boy' ? '👦' : '👧'}</span>
          )}
        </div>
        <div className="text-sm md:text-base font-extrabold text-amber-200 whitespace-nowrap truncate">
          {copy.brand} · {displayName} · {stageNumber}/20 {districtName}
        </div>
        {seasonTheme && (
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 border border-white/15 text-xs font-bold text-sky-100 whitespace-nowrap shrink-0">
            <span>{seasonTheme.emoji}</span>
            <span>{lang === 'uz' ? seasonTheme.labelUz : seasonTheme.labelEn}</span>
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {typeof elapsedSec === 'number' && (
          <span className="inline-flex items-center gap-1 text-sm font-extrabold text-sky-200 tabular-nums whitespace-nowrap shrink-0">
            <Clock className="w-4 h-4" /> {formatTimer(elapsedSec)}
          </span>
        )}
        <span className="text-sm md:text-base font-extrabold text-amber-300 tabular-nums whitespace-nowrap shrink-0">
          🪙 {coins}
        </span>
        <button
          type="button"
          onClick={onOpenPassport}
          className="px-3 py-2 rounded-xl bg-teal-500/25 hover:bg-teal-500/35 border border-teal-400/60 text-teal-100 text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BookOpen className="w-4 h-4" /> {copy.passportBtn}
        </button>
        <button
          type="button"
          onClick={onToggleLang}
          className="px-3 py-2 rounded-xl bg-sky-500/25 hover:bg-sky-500/35 border border-sky-400/60 text-sky-100 text-xs sm:text-sm font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Globe className="w-4 h-4" /> {copy.langToggle}
        </button>
        <button
          type="button"
          onClick={onOpenAdmin}
          className="px-3 py-2 rounded-xl bg-amber-500/25 hover:bg-amber-500/35 border border-amber-400/60 text-amber-100 text-xs sm:text-sm font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
        >
          ⚙️ {copy.adminBtn}
        </button>
        <button
          type="button"
          onClick={onOpenMap}
          className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <MapPin className="w-4 h-4 text-amber-400" /> {copy.mapBtn}
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label="Audio"
          className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 shrink-0 cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};
