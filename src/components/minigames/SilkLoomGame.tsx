import React, { useState } from 'react';
import { CheckCircle2, Sparkles, X } from 'lucide-react';
import { Lang } from '../../data/districtsData';
import { playSound } from '../../game/sound';
import { triggerHaptic } from '../../game/haptics';

interface SilkLoomGameProps {
  lang?: Lang;
  muted?: boolean;
  onComplete: (bonusCoins: number) => void;
  onClose?: () => void;
}

const SILK_THREADS = [
  { id: 'crimson', hex: '#e11d48', uz: 'Qizil', en: 'Crimson' },
  { id: 'cyan', hex: '#0284c7', uz: 'Moviy', en: 'Sky' },
  { id: 'amber', hex: '#f59e0b', uz: 'Oltin', en: 'Gold' },
  { id: 'emerald', hex: '#10b981', uz: 'Yashil', en: 'Emerald' },
  { id: 'violet', hex: '#9333ea', uz: 'Binafsha', en: 'Violet' },
] as const;

export const SilkLoomGame: React.FC<SilkLoomGameProps> = ({
  lang = 'uz',
  muted = false,
  onComplete,
  onClose,
}) => {
  const [rows, setRows] = useState<string[]>([]);
  const targetRows = 6;
  const done = rows.length >= targetRows;

  const weaveRow = (hex: string) => {
    if (done) return;
    setRows((prev) => [...prev, hex]);
    playSound('coin', muted);
    triggerHaptic('coin');
    if (rows.length + 1 >= targetRows) {
      playSound('win', muted);
      triggerHaptic('win');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.86)' }}
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-md rounded-3xl border-2 border-pink-400/70 bg-gradient-to-b from-[#3b0724] via-[#1f1225] to-[#0f172a] p-6 text-white shadow-2xl space-y-4">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="text-center space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-pink-300">
            <Sparkles className="w-4 h-4" />
            <span>{lang === 'uz' ? 'Yodgorlik Ipak Dastgohi' : 'Yodgorlik Silk Loom'}</span>
          </div>
          <h3 className="text-xl font-black text-white">
            {lang === 'uz' ? 'Marg‘ilon Atlas To‘qing' : 'Weave Margilan Atlas Silk'}
          </h3>
          <p className="text-xs text-pink-100/80">
            {lang === 'uz'
              ? `Rangli ipak iplarini tanlab ${targetRows} qator atlas naqshini to‘qing!`
              : `Pick vibrant silk threads to weave ${targetRows} rows of Atlas ikat!`}
          </p>
        </div>

        {/* Wooden loom weaving frame */}
        <div className="rounded-2xl border-4 border-amber-800 bg-slate-950/80 p-3 space-y-1.5">
          {Array.from({ length: targetRows }).map((_, idx) => {
            const hex = rows[idx];
            return (
              <div
                key={idx}
                className="h-7 rounded-md border border-white/10 transition-all overflow-hidden"
                style={{
                  background: hex
                    ? `repeating-linear-gradient(90deg, ${hex} 0 18px, #fef3c7 18px 26px, ${hex} 26px 44px)`
                    : 'repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0 4px, transparent 4px 12px)',
                }}
              />
            );
          })}
        </div>

        <div className="text-center text-xs font-extrabold text-pink-200 tabular-nums">
          {rows.length} / {targetRows}
        </div>

        {!done ? (
          <div className="grid grid-cols-5 gap-2">
            {SILK_THREADS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => weaveRow(t.hex)}
                className="py-3 rounded-xl border border-white/30 text-[10px] font-black text-white shadow cursor-pointer hover:scale-105 transition"
                style={{ backgroundColor: t.hex }}
              >
                {lang === 'uz' ? t.uz : t.en}
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-3 text-center">
            <div className="inline-flex items-center gap-1.5 text-emerald-300 font-extrabold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              <span>
                {lang === 'uz'
                  ? 'Rang-barang atlas tayyor! (+160 🪙)'
                  : 'Vibrant Atlas silk woven! (+160 🪙)'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onComplete(160)}
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm cursor-pointer"
            >
              {lang === 'uz' ? 'Mukofotni olish →' : 'Claim Reward →'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
