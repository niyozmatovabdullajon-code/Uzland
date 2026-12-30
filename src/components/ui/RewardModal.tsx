import React, { useEffect } from 'react';
import {
  Award,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  MapPin,
  Sparkles,
  X,
} from 'lucide-react';
import { DISTRICTS, Lang, UI_COPY } from '../../data/districtsData';
import { playSound } from '../../game/sound';

interface RewardModalProps {
  stageIdx: number; // 0..19
  lang: Lang;
  muted?: boolean;
  totalCompleted: number;
  onContinue: () => void;
  onOpenPassport: () => void;
  onClose?: () => void;
}

function GreenTeaCupSvg() {
  return (
    <svg viewBox="0 0 120 110" className="w-24 h-24 shrink-0" aria-hidden="true">
      <path d="M44 30 C39 20, 49 14, 44 6" fill="none" stroke="#99f6e4" strokeWidth="3.5" strokeLinecap="round" opacity="0.9" />
      <path d="M60 28 C55 18, 65 11, 60 3" fill="none" stroke="#fef3c7" strokeWidth="3.5" strokeLinecap="round" opacity="0.95" />
      <path d="M76 30 C71 20, 81 14, 76 6" fill="none" stroke="#99f6e4" strokeWidth="3.5" strokeLinecap="round" opacity="0.9" />
      <ellipse cx="60" cy="88" rx="44" ry="12" fill="#e2e8f0" stroke="#1d4ed8" strokeWidth="2.5" />
      <ellipse cx="60" cy="86" rx="34" ry="7" fill="#f8fafc" stroke="#3b82f6" strokeWidth="1.5" />
      <path d="M28 46 Q28 84 60 85 Q92 84 92 46 Z" fill="#f8fafc" stroke="#1e40af" strokeWidth="3" />
      <path d="M32 58 Q46 66 60 58 T88 58" fill="none" stroke="#1d4ed8" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="44" cy="68" r="3" fill="#2563eb" />
      <circle cx="60" cy="70" r="3.5" fill="#1e40af" />
      <circle cx="76" cy="68" r="3" fill="#2563eb" />
      <ellipse cx="60" cy="46" rx="32" ry="9" fill="#fef3c7" stroke="#d97706" strokeWidth="2.5" />
      <ellipse cx="60" cy="47" rx="28" ry="6.5" fill="#84cc16" />
      <ellipse cx="52" cy="46" rx="10" ry="2.2" fill="#d9f99d" opacity="0.8" />
    </svg>
  );
}

function FerganaPlovLaganSvg() {
  return (
    <svg viewBox="0 0 220 155" className="w-56 h-40 mx-auto shrink-0" aria-hidden="true">
      <path d="M78 38 C70 24, 86 16, 78 4" fill="none" stroke="#fde68a" strokeWidth="4" strokeLinecap="round" opacity="0.85" />
      <path d="M110 30 C102 16, 118 10, 110 2" fill="none" stroke="#fef3c7" strokeWidth="4.5" strokeLinecap="round" opacity="0.95" />
      <path d="M142 38 C134 24, 150 16, 142 4" fill="none" stroke="#fde68a" strokeWidth="4" strokeLinecap="round" opacity="0.85" />
      <ellipse cx="110" cy="126" rx="94" ry="22" fill="#0f172a" opacity="0.35" />
      <ellipse cx="110" cy="112" rx="94" ry="26" fill="#1e3a8a" stroke="#f59e0b" strokeWidth="4" />
      <ellipse cx="110" cy="109" rx="84" ry="21" fill="#f8fafc" stroke="#0284c7" strokeWidth="2.5" />
      <g fill="#1d4ed8">
        <circle cx="34" cy="110" r="3.5" />
        <circle cx="186" cy="110" r="3.5" />
        <circle cx="54" cy="123" r="3" />
        <circle cx="166" cy="123" r="3" />
        <circle cx="80" cy="128" r="3" />
        <circle cx="140" cy="128" r="3" />
        <circle cx="110" cy="130" r="3.5" />
      </g>
      <path
        d="M38 106 Q46 58 110 52 Q174 58 182 106 Q146 118 110 118 Q74 118 38 106 Z"
        fill="#d97706"
        stroke="#92400e"
        strokeWidth="2.5"
      />
      <path
        d="M48 102 Q58 64 110 58 Q162 64 172 102 Q140 112 110 112 Q80 112 48 102 Z"
        fill="#f59e0b"
      />
      <g stroke="#ea580c" strokeWidth="3.5" strokeLinecap="round">
        <line x1="68" y1="90" x2="84" y2="82" />
        <line x1="92" y1="74" x2="112" y2="70" />
        <line x1="122" y1="76" x2="144" y2="84" />
        <line x1="100" y1="95" x2="122" y2="92" />
        <line x1="138" y1="98" x2="156" y2="92" />
      </g>
      <g fill="#fef3c7" stroke="#b45309" strokeWidth="1">
        <circle cx="78" cy="100" r="4" />
        <circle cx="114" cy="84" r="4" />
        <circle cx="148" cy="90" r="4" />
        <circle cx="96" cy="86" r="3.5" />
        <circle cx="128" cy="102" r="4" />
      </g>
      <g fill="#5c2410" stroke="#3b1508" strokeWidth="1.5">
        <ellipse cx="86" cy="70" rx="11" ry="7" transform="rotate(-12 86 70)" />
        <ellipse cx="132" cy="68" rx="12" ry="7.5" transform="rotate(14 132 68)" />
        <ellipse cx="110" cy="88" rx="13" ry="7" />
        <ellipse cx="66" cy="94" rx="10" ry="6" transform="rotate(-18 66 94)" />
        <ellipse cx="154" cy="94" rx="10" ry="6" transform="rotate(15 154 94)" />
      </g>
      <ellipse cx="110" cy="54" rx="13" ry="10" fill="#fef3c7" stroke="#b45309" strokeWidth="2" />
      <path d="M104 54 Q110 46 116 54" fill="none" stroke="#d97706" strokeWidth="1.5" />
      <path d="M110 44 L110 38" stroke="#92400e" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="72" cy="78" rx="6" ry="4.5" fill="#fffbeb" stroke="#78350f" strokeWidth="1.2" />
      <ellipse cx="148" cy="78" rx="6" ry="4.5" fill="#fffbeb" stroke="#78350f" strokeWidth="1.2" />
      <path d="M88 96 Q104 106 124 98" fill="none" stroke="#dc2626" strokeWidth="4" strokeLinecap="round" />
      <g fill="#16a34a">
        <circle cx="96" cy="64" r="2.2" />
        <circle cx="124" cy="62" r="2.2" />
        <circle cx="118" cy="78" r="2" />
        <circle cx="80" cy="88" r="2" />
        <circle cx="140" cy="84" r="2" />
      </g>
    </svg>
  );
}

export const RewardModal: React.FC<RewardModalProps> = ({
  stageIdx,
  lang,
  muted = false,
  totalCompleted,
  onContinue,
  onOpenPassport,
  onClose,
}) => {
  const district = DISTRICTS[Math.max(0, Math.min(DISTRICTS.length - 1, stageIdx))];
  const copy = UI_COPY[lang];
  const isGrandPrize = stageIdx === 19;

  useEffect(() => {
    playSound('win', muted);
    if (isGrandPrize) {
      const t1 = window.setTimeout(() => playSound('duo', muted), 350);
      const t2 = window.setTimeout(() => playSound('coin', muted), 680);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }
    const t = window.setTimeout(() => playSound('coin', muted), 260);
    return () => window.clearTimeout(t);
  }, [isGrandPrize, muted, stageIdx]);

  const districtName = lang === 'uz' ? district.nameUz : district.nameEn;
  const landmarkName = lang === 'uz' ? district.landmarkUz : district.landmarkEn;
  const dishName = lang === 'uz' ? district.dishUz : district.dishEn;
  const teaName = lang === 'uz' ? district.teaRewardUz : district.teaRewardEn;
  const factText = lang === 'uz' ? district.factUz : district.factEn;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.82)' }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`relative w-full max-w-xl rounded-3xl border shadow-2xl overflow-hidden text-white ${
          isGrandPrize
            ? 'border-amber-400/70 bg-gradient-to-b from-[#2b1808] via-[#1c1917] to-[#0f172a]'
            : 'border-emerald-400/50 bg-gradient-to-b from-[#0b2a34] via-[#0f1f2c] to-[#0f172a]'
        }`}
      >
        <div
          className="h-2 w-full"
          style={{
            background: isGrandPrize
              ? 'repeating-linear-gradient(90deg, #f59e0b 0 22px, #1d4ed8 22px 44px, #fde68a 44px 66px)'
              : 'repeating-linear-gradient(90deg, #0d9488 0 20px, #1d4ed8 20px 40px, #f59e0b 40px 60px)',
          }}
        />

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
            aria-label={copy.closeBtn}
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="p-6 sm:p-8 space-y-5">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold uppercase tracking-widest text-amber-300">
              {isGrandPrize ? (
                <Award className="w-4 h-4" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>
                {copy.brand} · {copy.stageLabel} {district.number} / 20 · {districtName}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-white">
              {isGrandPrize ? copy.grandPrizeTitle : copy.hospitalityTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-200 max-w-md mx-auto">
              {isGrandPrize ? copy.grandPrizeDesc : copy.hospitalitySubtitle}
            </p>
          </div>

          {isGrandPrize ? (
            <div className="rounded-2xl border border-amber-400/50 bg-amber-950/40 p-5 text-center space-y-3">
              <FerganaPlovLaganSvg />
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/25 border border-amber-400/70 text-amber-100 text-sm sm:text-base font-bold">
                <Award className="w-4 h-4 text-amber-300" />
                <span>{copy.grandPrizeBadge}</span>
              </div>
              <div className="grid grid-cols-3 gap-2.5 pt-1 tabular-nums">
                <div className="rounded-xl bg-slate-900/80 border border-slate-700/80 py-2.5 px-2">
                  <div className="text-xl font-extrabold text-amber-300">
                    {totalCompleted}/20
                  </div>
                  <div className="text-xs text-slate-200">{copy.districtsProgress}</div>
                </div>
                <div className="rounded-xl bg-slate-900/80 border border-slate-700/80 py-2.5 px-2">
                  <div className="text-xl font-extrabold text-emerald-300">
                    {Math.min(19, totalCompleted)}/19
                  </div>
                  <div className="text-xs text-slate-200">{copy.teasProgress}</div>
                </div>
                <div className="rounded-xl bg-slate-900/80 border border-slate-700/80 py-2.5 px-2">
                  <div className="text-xl font-extrabold text-sky-300">
                    +{district.rewardCoins}
                  </div>
                  <div className="text-xs text-slate-200">{copy.coinsLabel}</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex items-center gap-3.5 rounded-2xl border border-teal-400/45 bg-teal-950/40 p-4">
                <GreenTeaCupSvg />
                <div className="min-w-0">
                  <div className="text-xs font-bold uppercase tracking-wider text-teal-200">
                    {copy.teaLabel}
                  </div>
                  <div className="text-lg font-extrabold text-white leading-snug">
                    {teaName}
                  </div>
                  <div className="text-sm text-teal-100 mt-0.5 tabular-nums">
                    +{district.rewardCoins} {copy.coinsLabel}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3.5 rounded-2xl border border-amber-400/45 bg-amber-950/35 p-4">
                <div className="w-16 h-16 shrink-0 rounded-2xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-4xl">
                  {district.dishEmoji}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-200">
                    {copy.dishLabel}
                  </div>
                  <div className="text-lg font-extrabold text-white leading-snug">
                    {dishName}
                  </div>
                  <div className="flex items-center gap-1 text-sm text-emerald-200 mt-0.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{copy.unlockedText}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-slate-600/80 bg-slate-900/85 p-4 sm:p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-bold text-sky-200">
              <MapPin className="w-4 h-4 shrink-0 text-sky-300" />
              <span>
                {copy.landmarkLabel}: <strong className="text-white">{landmarkName}</strong>
              </span>
            </div>
            <p className="text-sm sm:text-base leading-relaxed text-slate-100">
              <span className="font-bold text-amber-300">{copy.factLabel}: </span>
              {factText}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={onOpenPassport}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-500 text-slate-100 text-sm sm:text-base font-bold whitespace-nowrap shrink-0 cursor-pointer transition"
            >
              <BookOpen className="w-4 h-4 text-teal-300" />
              <span>{copy.passportBtn}</span>
            </button>

            <button
              type="button"
              onClick={onContinue}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-sm sm:text-base font-black whitespace-nowrap shrink-0 cursor-pointer shadow-lg transition"
            >
              <span>{isGrandPrize ? copy.backMenuBtn : copy.nextStageBtn}</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
