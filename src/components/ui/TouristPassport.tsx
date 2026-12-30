import React, { useState } from 'react';
import { Award, CheckCircle2, Coffee, Lock, MapPin, X } from 'lucide-react';
import { DISTRICTS, Lang, SEASON_THEMES, UI_COPY } from '../../data/districtsData';

interface TouristPassportProps {
  lang: Lang;
  completedStages: number[]; // indices 0..19
  onClose: () => void;
  onJumpToStage: (stageIdx: number) => void;
}

export const TouristPassport: React.FC<TouristPassportProps> = ({
  lang,
  completedStages,
  onClose,
  onJumpToStage,
}) => {
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const copy = UI_COPY[lang];
  const completedSet = new Set(completedStages);
  const completedCount = completedSet.size;
  const teaCount = completedStages.filter((i) => i < 19).length;
  const hasPlov = completedSet.has(19);

  const visible = DISTRICTS.filter((d) => {
    const done = completedSet.has(d.index);
    if (filter === 'unlocked') return done;
    if (filter === 'locked') return !done;
    return true;
  });

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-5"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.85)' }}
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl border border-sky-400/40 bg-[#0b1623] text-white shadow-2xl overflow-hidden">
        <div
          className="h-2 w-full shrink-0"
          style={{
            background:
              'repeating-linear-gradient(90deg, #0284c7 0 22px, #0d9488 22px 44px, #f59e0b 44px 66px)',
          }}
        />

        <div className="flex items-start justify-between gap-4 px-5 sm:px-7 pt-5 pb-4 border-b border-slate-700 shrink-0">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-amber-300">
              {copy.brand} · {lang === 'uz' ? 'Farg‘ona Vodiy' : 'Fergana Valley'}
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white mt-0.5">
              {copy.passportTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-200 mt-1">
              {copy.passportSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 cursor-pointer shrink-0 transition"
            aria-label={copy.closeBtn}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 sm:px-7 py-4 border-b border-slate-800/80 space-y-3 shrink-0 bg-slate-900/50">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
            <div className="rounded-xl border border-slate-600/80 bg-slate-900/90 px-3.5 py-2.5">
              <div className="text-xl font-extrabold text-sky-300">
                {completedCount}/20
              </div>
              <div className="text-xs text-slate-200">{copy.districtsProgress}</div>
            </div>
            <div className="rounded-xl border border-teal-400/45 bg-teal-950/40 px-3.5 py-2.5">
              <div className="text-xl font-extrabold text-teal-300">
                {teaCount}/19
              </div>
              <div className="text-xs text-slate-200">{copy.teasProgress}</div>
            </div>
            <div className="rounded-xl border border-amber-400/45 bg-amber-950/35 px-3.5 py-2.5">
              <div className="text-xl font-extrabold text-amber-300">
                {completedCount}/20
              </div>
              <div className="text-xs text-slate-200">{copy.dishesProgress}</div>
            </div>
            <div
              className={`rounded-xl border px-3.5 py-2.5 ${
                hasPlov
                  ? 'border-amber-400/70 bg-amber-500/25'
                  : 'border-slate-600/80 bg-slate-900/90'
              }`}
            >
              <div className="flex items-center gap-1.5 text-base font-extrabold text-amber-200">
                <Award className="w-4 h-4 shrink-0" />
                <span>{hasPlov ? copy.wonText : copy.notYetText}</span>
              </div>
              <div className="text-xs text-slate-200">{copy.plovStatus}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(['all', 'unlocked', 'locked'] as const).map((f) => {
              const label =
                f === 'all'
                  ? copy.filterAll
                  : f === 'unlocked'
                  ? copy.filterUnlocked
                  : copy.filterLocked;
              const active = filter === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer border transition ${
                    active
                      ? 'bg-sky-500 text-slate-950 border-sky-400'
                      : 'bg-slate-800/90 text-slate-100 border-slate-600 hover:bg-slate-700'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-7">
          {visible.length === 0 ? (
            <div className="text-center py-12 text-slate-300 text-base">
              {lang === 'uz'
                ? 'Bu bo‘limda hozircha tuman yo‘q.'
                : 'No districts match this filter yet.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {visible.map((d) => {
                const done = completedSet.has(d.index);
                const isFinal = d.index === 19;
                const st = SEASON_THEMES[d.season];
                return (
                  <div
                    key={d.index}
                    className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition ${
                      done
                        ? isFinal
                          ? 'border-amber-400/70 bg-amber-950/40'
                          : 'border-emerald-400/55 bg-emerald-950/30'
                        : 'border-slate-700 bg-slate-900/80'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-slate-300 tabular-nums">
                            {d.number}. {isFinal ? 'FINAL' : copy.stageLabel} · {st.emoji}{' '}
                            {lang === 'uz' ? st.labelUz : st.labelEn}
                          </div>
                          <div className="text-lg font-extrabold text-white leading-tight mt-0.5">
                            {lang === 'uz' ? d.nameUz : d.nameEn}
                          </div>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 border ${
                            done
                              ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50'
                              : 'bg-slate-800 text-slate-300 border-slate-600'
                          }`}
                        >
                          {done ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Lock className="w-3.5 h-3.5" />
                          )}
                          <span>{done ? copy.unlockedText : copy.lockedText}</span>
                        </span>
                      </div>

                      <div className="flex items-start gap-2 text-xs sm:text-sm text-slate-200">
                        <MapPin className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                        <span className="leading-snug">
                          {lang === 'uz' ? d.landmarkUz : d.landmarkEn}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-950/65 border border-slate-700 px-3 py-2.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-2xl shrink-0">{d.dishEmoji}</span>
                          <span className="text-xs sm:text-sm font-bold text-amber-200 truncate">
                            {lang === 'uz' ? d.dishUz : d.dishEn}
                          </span>
                        </div>
                        {!isFinal && (
                          <Coffee
                            className={`w-4 h-4 shrink-0 ${
                              done ? 'text-teal-300' : 'text-slate-500'
                            }`}
                            aria-label={copy.teaLabel}
                          />
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onJumpToStage(d.index);
                        onClose();
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-sky-500 hover:text-slate-950 border border-slate-600 hover:border-sky-400 text-xs sm:text-sm font-extrabold text-slate-100 cursor-pointer transition"
                    >
                      {copy.visitBtn} · {d.number}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
