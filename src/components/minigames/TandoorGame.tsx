import React, { useEffect, useState } from 'react';
import { Flame, CheckCircle2, RotateCcw, X } from 'lucide-react';
import { Lang } from '../../data/districtsData';
import { playSound } from '../../game/sound';
import { triggerHaptic } from '../../game/haptics';

interface TandoorGameProps {
  lang?: Lang;
  muted?: boolean;
  dishTitleUz?: string;
  dishTitleEn?: string;
  onComplete: (bonusCoins: number) => void;
  onClose?: () => void;
}

export const TandoorGame: React.FC<TandoorGameProps> = ({
  lang = 'uz',
  muted = false,
  dishTitleUz = 'Issiq Tandir Somsa va Patir',
  dishTitleEn = 'Crispy Tandoor Somsa & Patir',
  onComplete,
  onClose,
}) => {
  const [stage, setStage] = useState<'prep' | 'bake' | 'done'>('prep');
  const [bakedCount, setBakedCount] = useState(0);
  const [cursor, setCursor] = useState(12);
  const [dir, setDir] = useState(1);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (stage !== 'bake') return;
    const id = window.setInterval(() => {
      setCursor((prev) => {
        const next = prev + dir * 2.8;
        if (next >= 96) {
          setDir(-1);
          return 96;
        }
        if (next <= 4) {
          setDir(1);
          return 4;
        }
        return next;
      });
    }, 32);
    return () => window.clearInterval(id);
  }, [stage, dir]);

  const pullBread = () => {
    const perfect = cursor >= 40 && cursor <= 64;
    const good = cursor >= 28 && cursor <= 76;
    if (perfect || good) {
      const next = bakedCount + 1;
      setBakedCount(next);
      playSound('coin', muted);
      triggerHaptic('coin');
      setFeedback(
        perfect
          ? lang === 'uz'
            ? '🔥 A’lo! Oltinrang qarsildoq!'
            : '🔥 Perfect! Golden & crispy!'
          : lang === 'uz'
          ? '✓ Yaxshi pishdi!'
          : '✓ Nicely baked!'
      );
      if (next >= 3) {
        setStage('done');
        playSound('win', muted);
        triggerHaptic('win');
      }
    } else {
      playSound('lose', muted);
      triggerHaptic('hit');
      setFeedback(
        lang === 'uz'
          ? 'Yashil-oltin zonada to‘xtating!'
          : 'Stop inside the golden zone!'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.85)' }}
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-md rounded-3xl border-2 border-amber-400/70 bg-gradient-to-b from-[#2b1709] via-[#1c1917] to-[#0f172a] p-6 text-white shadow-2xl space-y-5">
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
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
            <Flame className="w-4 h-4 text-orange-400" />
            <span>{lang === 'uz' ? 'Tandir Ustaxonasi' : 'Clay Tandoor Bakery'}</span>
          </div>
          <h3 className="text-xl font-black text-white">
            {lang === 'uz' ? dishTitleUz : dishTitleEn}
          </h3>
          <p className="text-xs text-amber-100/80">
            {lang === 'uz'
              ? '3 ta issiq non/somsani oltin zonasida tandirdan uzing!'
              : 'Pull 3 loaves/somsas out of the tandoor right inside the golden zone!'}
          </p>
        </div>

        {/* Glowing clay tandoor visual */}
        <div className="relative mx-auto w-44 h-40 rounded-t-full bg-gradient-to-b from-amber-700 to-orange-950 border-4 border-amber-500/60 flex items-center justify-center shadow-inner overflow-hidden">
          <div className="w-24 h-24 rounded-full bg-gradient-to-t from-orange-500 via-amber-400 to-yellow-200 opacity-90 flex items-center justify-center text-4xl shadow-[0_0_30px_rgba(251,146,60,0.8)]">
            {stage === 'done' ? '🫓' : bakedCount >= 1 ? '🥟' : '🔥'}
          </div>
          <div className="absolute bottom-2 px-3 py-0.5 rounded-full bg-slate-950/80 text-xs font-extrabold text-amber-300 tabular-nums">
            {bakedCount} / 3
          </div>
        </div>

        {stage === 'prep' && (
          <button
            type="button"
            onClick={() => {
              setStage('bake');
              playSound('step', muted);
            }}
            className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm cursor-pointer shadow-lg"
          >
            {lang === 'uz' ? 'Tandirga yopish →' : 'Start Baking →'}
          </button>
        )}

        {stage === 'bake' && (
          <div className="space-y-3">
            <div className="relative h-7 rounded-full bg-slate-800 border border-white/15 overflow-hidden">
              <div
                className="absolute top-0 bottom-0 bg-emerald-500/45 border-x border-emerald-300"
                style={{ left: '28%', width: '48%' }}
              />
              <div
                className="absolute top-0 bottom-0 bg-amber-400/75"
                style={{ left: '40%', width: '24%' }}
              />
              <div
                className="absolute top-0 bottom-0 w-2.5 -ml-1 rounded-full bg-white shadow-lg"
                style={{ left: `${cursor}%` }}
              />
            </div>

            {feedback && (
              <div className="text-center text-xs font-bold text-amber-200">
                {feedback}
              </div>
            )}

            <button
              type="button"
              onClick={pullBread}
              className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-400 text-slate-950 font-black text-sm cursor-pointer shadow-lg"
            >
              {lang === 'uz' ? '🔥 Tandirdan uzish!' : '🔥 Pull Out Now!'}
            </button>
          </div>
        )}

        {stage === 'done' && (
          <div className="space-y-3 text-center">
            <div className="inline-flex items-center gap-1.5 text-emerald-300 font-extrabold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              <span>
                {lang === 'uz'
                  ? 'Issiq tandir taomi tayyor! (+120 🪙)'
                  : 'Fresh tandoor batch ready! (+120 🪙)'}
              </span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setBakedCount(0);
                  setFeedback('');
                  setStage('bake');
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {lang === 'uz' ? 'Yana' : 'Again'}
              </button>
              <button
                type="button"
                onClick={() => onComplete(120)}
                className="flex-1 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-sm cursor-pointer"
              >
                {lang === 'uz' ? 'Sovg‘ani olish →' : 'Claim Reward →'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
