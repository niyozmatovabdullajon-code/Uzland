import React, { useState } from 'react';
import { CheckCircle2, Sparkles, X } from 'lucide-react';
import { Lang } from '../../data/districtsData';
import { playSound } from '../../game/sound';
import { triggerHaptic } from '../../game/haptics';

interface PotteryGameProps {
  lang?: Lang;
  muted?: boolean;
  onComplete: (bonusCoins: number) => void;
  onClose?: () => void;
}

const GLAZES = [
  { id: 'turquoise', labelUz: 'Moviy', labelEn: 'Turquoise', hex: '#06b6d4' },
  { id: 'cobalt', labelUz: 'Ko‘k', labelEn: 'Cobalt', hex: '#1d4ed8' },
  { id: 'gold', labelUz: 'Oltin', labelEn: 'Gold', hex: '#f59e0b' },
  { id: 'ivory', labelUz: 'Oq sopol', labelEn: 'Ivory', hex: '#f8fafc' },
] as const;

export const PotteryGame: React.FC<PotteryGameProps> = ({
  lang = 'uz',
  muted = false,
  onComplete,
  onClose,
}) => {
  const [bodyWidth, setBodyWidth] = useState(64);
  const [neckWidth, setNeckWidth] = useState(32);
  const [glaze, setGlaze] = useState<string>('#06b6d4');
  const [stripeGlaze, setStripeGlaze] = useState<string>('#f59e0b');
  const [glazed, setGlazed] = useState(false);

  const finishPottery = () => {
    setGlazed(true);
    playSound('win', muted);
    triggerHaptic('win');
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.86)' }}
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-md rounded-3xl border-2 border-sky-400/70 bg-gradient-to-b from-[#082f49] via-[#0f172a] to-[#0b1120] p-6 text-white shadow-2xl space-y-4">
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
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-sky-300">
            <Sparkles className="w-4 h-4" />
            <span>{lang === 'uz' ? 'Rishton Kulolchilik Ustaxonasi' : 'Rishtan Blue Pottery Wheel'}</span>
          </div>
          <h3 className="text-xl font-black text-white">
            {lang === 'uz' ? 'Moviy Ko‘za Yasang' : 'Shape & Glaze a Ceramic Vase'}
          </h3>
        </div>

        {/* Live SVG Vase Preview on Wheel */}
        <div className="flex flex-col items-center justify-center rounded-2xl bg-slate-950/70 border border-sky-400/25 py-4">
          <svg viewBox="0 0 180 170" className="w-44 h-40">
            <ellipse cx="90" cy="152" rx="64" ry="12" fill="#475569" />
            <path
              d={`
                M ${90 - neckWidth * 0.65} 24
                Q ${90 - neckWidth * 0.35} 52 ${90 - bodyWidth} 96
                Q ${90 - bodyWidth * 0.85} 142 90 144
                Q ${90 + bodyWidth * 0.85} 142 ${90 + bodyWidth} 96
                Q ${90 + neckWidth * 0.35} 52 ${90 + neckWidth * 0.65} 24
                Z
              `}
              fill={glaze}
              stroke="#e0f2fe"
              strokeWidth="2.5"
            />
            {/* Decorative Rishtan Ishkor stripe */}
            <path
              d={`M ${90 - bodyWidth * 0.88} 96 Q 90 112 ${90 + bodyWidth * 0.88} 96`}
              fill="none"
              stroke={stripeGlaze}
              strokeWidth="7"
              strokeLinecap="round"
            />
            <circle cx={90 - bodyWidth * 0.4} cy="96" r="5" fill="#f8fafc" />
            <circle cx="90" cy="100" r="6" fill="#f8fafc" />
            <circle cx={90 + bodyWidth * 0.4} cy="96" r="5" fill="#f8fafc" />
            <ellipse cx="90" cy="24" rx={neckWidth * 0.65} ry="7" fill="#0f172a" stroke="#e0f2fe" strokeWidth="2" />
          </svg>
        </div>

        {/* Shaping Sliders */}
        <div className="space-y-2.5 text-xs">
          <label className="block space-y-1">
            <div className="flex justify-between font-bold text-sky-200">
              <span>{lang === 'uz' ? 'Ko‘za kengligi' : 'Vase Belly Width'}</span>
              <span className="tabular-nums">{bodyWidth}</span>
            </div>
            <input
              type="range"
              min={38}
              max={76}
              value={bodyWidth}
              onChange={(e) => setBodyWidth(Number(e.target.value))}
              className="w-full accent-sky-400"
            />
          </label>
          <label className="block space-y-1">
            <div className="flex justify-between font-bold text-sky-200">
              <span>{lang === 'uz' ? 'Bo‘yin kengligi' : 'Vase Neck Width'}</span>
              <span className="tabular-nums">{neckWidth}</span>
            </div>
            <input
              type="range"
              min={18}
              max={54}
              value={neckWidth}
              onChange={(e) => setNeckWidth(Number(e.target.value))}
              className="w-full accent-amber-400"
            />
          </label>
        </div>

        {/* Glaze Color Pickers */}
        <div className="space-y-2">
          <div className="text-[11px] font-bold text-slate-300">
            {lang === 'uz' ? 'Asosiy ishkor rangi:' : 'Base Glaze:'}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {GLAZES.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  setGlaze(g.hex);
                  playSound('step', muted);
                }}
                className={`py-1.5 rounded-xl text-[11px] font-extrabold border cursor-pointer ${
                  glaze === g.hex ? 'border-white ring-2 ring-sky-300' : 'border-white/15'
                }`}
                style={{ backgroundColor: g.hex, color: g.id === 'ivory' || g.id === 'gold' ? '#0f172a' : '#fff' }}
              >
                {lang === 'uz' ? g.labelUz : g.labelEn}
              </button>
            ))}
          </div>
          <div className="text-[11px] font-bold text-slate-300 pt-1">
            {lang === 'uz' ? 'Naqsh chizig‘i:' : 'Ornament Band:'}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {GLAZES.map((g) => (
              <button
                key={`s-${g.id}`}
                type="button"
                onClick={() => {
                  setStripeGlaze(g.hex);
                  playSound('step', muted);
                }}
                className={`h-6 rounded-lg border cursor-pointer ${
                  stripeGlaze === g.hex ? 'border-white ring-2 ring-amber-300' : 'border-white/15'
                }`}
                style={{ backgroundColor: g.hex }}
              />
            ))}
          </div>
        </div>

        {!glazed ? (
          <button
            type="button"
            onClick={finishPottery}
            className="w-full py-3 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-black text-sm cursor-pointer shadow-lg"
          >
            {lang === 'uz' ? '🏺 Sirlash va pishirish' : '🏺 Fire & Glaze Vase'}
          </button>
        ) : (
          <div className="space-y-2.5 text-center">
            <div className="inline-flex items-center gap-1.5 text-emerald-300 font-extrabold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              <span>
                {lang === 'uz'
                  ? 'Ajoyib Rishton ko‘zasi! (+150 🪙)'
                  : 'Masterpiece Rishtan Vase! (+150 🪙)'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onComplete(150)}
              className="w-full py-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-sm cursor-pointer"
            >
              {lang === 'uz' ? 'Mukofotni olish →' : 'Claim Reward →'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
