import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, Flame, RotateCcw, X } from 'lucide-react';
import { Lang } from '../../data/districtsData';
import { playSound } from '../../game/sound';
import { triggerHaptic } from '../../game/haptics';

type SamsaState = 'raw' | 'golden' | 'burnt';

interface RomankaTandoorModalProps {
  lang: Lang;
  muted: boolean;
  onWin: () => void;
  onClose: () => void;
}

const SLOT_COUNT = 8;
const TARGET_COUNT = 5;
const TOTAL_SECONDS = 15;

const SLOT_ANGLES_DEG = [0, 45, 90, 135, 180, 225, 270, 315];

function makeInitialSlots(): SamsaState[] {
  const arr: SamsaState[] = Array(SLOT_COUNT).fill('raw');
  const firstGold = Math.floor(Math.random() * SLOT_COUNT);
  const secondGold = (firstGold + 3) % SLOT_COUNT;
  arr[firstGold] = 'golden';
  arr[secondGold] = 'golden';
  return arr;
}

export const RomankaTandoorModal: React.FC<RomankaTandoorModalProps> = ({
  lang,
  muted,
  onWin,
  onClose,
}) => {
  const [phase, setPhase] = useState<'intro' | 'playing' | 'won' | 'lost'>('intro');
  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [picked, setPicked] = useState(0);
  const [slots, setSlots] = useState<SamsaState[]>(() => makeInitialSlots());
  const [feedback, setFeedback] = useState<string | null>(null);
  const winReportedRef = useRef(false);
  const feedbackTimerRef = useRef<number | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => setFeedback(null), 900);
  };

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const startGame = () => {
    setPhase('playing');
    setTimeLeft(TOTAL_SECONDS);
    setPicked(0);
    setSlots(makeInitialSlots());
    setFeedback(null);
    playSound('bell', muted);
  };

  // 15-second countdown
  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setPhase('lost');
          playSound('lose', muted);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, muted]);

  // Cycle samsas smoothly between raw -> golden -> burnt -> raw
  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      setSlots((prev) => {
        const next = [...prev];
        const i = Math.floor(Math.random() * SLOT_COUNT);
        if (next[i] === 'raw') next[i] = 'golden';
        else if (next[i] === 'golden') next[i] = 'burnt';
        else next[i] = 'raw';

        // Ensure at least 2 golden samsas stay available for responsive 15s play
        let goldenCount = next.filter((s) => s === 'golden').length;
        if (goldenCount < 2) {
          const rawIndices = next
            .map((s, idx) => (s === 'raw' ? idx : -1))
            .filter((idx) => idx !== -1);
          while (goldenCount < 2 && rawIndices.length > 0) {
            const pickIdx = rawIndices.splice(
              Math.floor(Math.random() * rawIndices.length),
              1
            )[0];
            next[pickIdx] = 'golden';
            goldenCount += 1;
          }
        }
        return next;
      });
    }, 950);
    return () => window.clearInterval(id);
  }, [phase]);

  const handlePick = (idx: number) => {
    if (phase !== 'playing') return;
    const state = slots[idx];

    if (state === 'golden') {
      playSound('coin', muted);
      triggerHaptic('coin');
      setSlots((prev) => {
        const next = [...prev];
        next[idx] = 'raw';
        return next;
      });
      const nextCount = picked + 1;
      setPicked(nextCount);
      showFeedback(
        lang === 'uz'
          ? `Issiq oltin somsa olindi! (${nextCount}/${TARGET_COUNT})`
          : `Golden samsa picked! (${nextCount}/${TARGET_COUNT})`
      );
      if (nextCount >= TARGET_COUNT) {
        setPhase('won');
        playSound('win', muted);
        triggerHaptic('win');
        if (!winReportedRef.current) {
          winReportedRef.current = true;
          onWin();
        }
      }
      return;
    }

    if (state === 'raw') {
      playSound('lose', muted);
      setTimeLeft((t) => Math.max(1, t - 1));
      showFeedback(lang === 'uz' ? 'Hali xom! Oltin rangligini kuting (-1s)' : 'Still raw! Wait for golden (-1s)');
      return;
    }

    // burnt
    playSound('lose', muted);
    setTimeLeft((t) => Math.max(1, t - 1));
    setSlots((prev) => {
      const next = [...prev];
      next[idx] = 'raw';
      return next;
    });
    showFeedback(lang === 'uz' ? 'Kuygan somsa! Oltinini tanlang (-1s)' : 'Burnt samsa! Pick the golden ones (-1s)');
  };

  return (
    <div
      className="fixed inset-0 z-[125] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.86)' }}
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-lg rounded-3xl border-2 border-amber-400/70 bg-gradient-to-b from-[#2b1409] via-[#1c1917] to-[#0f172a] text-white shadow-2xl overflow-hidden">
        <div
          className="h-2 w-full"
          style={{
            background: 'repeating-linear-gradient(90deg, #f59e0b 0 22px, #dc2626 22px 44px, #fde68a 44px 66px)',
          }}
        />

        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer"
          aria-label={lang === 'uz' ? 'Yopish' : 'Close'}
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-6 space-y-5">
          <div className="text-center space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold uppercase tracking-widest text-amber-300">
              <Flame className="w-4 h-4 text-orange-400" />
              <span>Romanka Somsaxonasi</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white leading-snug">
              Dang&apos;araga o&apos;tishdan oldin issiq somsalarni tandirdan kuydirmay uzib oling!
            </h2>
          </div>

          {phase === 'intro' && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2.5 text-center text-xs sm:text-sm font-bold">
                <div className="rounded-xl bg-stone-800/90 border border-stone-600 p-3">
                  <div className="text-2xl mb-1">⚪</div>
                  <div className="text-stone-300">{lang === 'uz' ? 'Xom' : 'Raw'}</div>
                </div>
                <div className="rounded-xl bg-amber-900/60 border-2 border-amber-400 p-3">
                  <div className="text-2xl mb-1">🥟</div>
                  <div className="text-amber-200">{lang === 'uz' ? 'Oltin (Uz!)' : 'Golden (Pick!)'}</div>
                </div>
                <div className="rounded-xl bg-zinc-900 border border-zinc-600 p-3">
                  <div className="text-2xl mb-1">⚫</div>
                  <div className="text-zinc-400">{lang === 'uz' ? 'Kuygan' : 'Burnt'}</div>
                </div>
              </div>
              <p className="text-sm text-amber-100 text-center">
                {lang === 'uz'
                  ? '15 soniya ichida 5 ta oltin rangli somsani uzib oling. Yutuq: +150 tanga, Issiq Somsa va Ko‘k choy!'
                  : 'Pick 5 golden samsas within 15 seconds. Reward: +150 coins, Issiq Somsa, and Green Tea!'}
              </p>
              <button
                type="button"
                onClick={startGame}
                className="w-full py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-base cursor-pointer shadow-lg transition"
              >
                {lang === 'uz' ? 'Boshlash (15 soniya) →' : 'Start (15 seconds) →'}
              </button>
            </div>
          )}

          {phase === 'playing' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-slate-900/90 border border-amber-500/40 text-sm sm:text-base font-extrabold tabular-nums">
                <span className={`inline-flex items-center gap-1.5 ${timeLeft <= 5 ? 'text-rose-400' : 'text-sky-300'}`}>
                  <Clock className="w-4 h-4" />
                  {timeLeft}s
                </span>
                <span className="text-amber-300">
                  🥟 {picked} / {TARGET_COUNT}
                </span>
              </div>

              {/* Circular Clay Tandoor Arena */}
              <div
                className="relative mx-auto w-[280px] h-[280px] sm:w-[310px] sm:h-[310px] rounded-full border-8 border-amber-700 shadow-inner flex items-center justify-center"
                style={{
                  background:
                    'radial-gradient(circle, #fb923c 0%, #c2410c 26%, #7c2d12 58%, #451a03 100%)',
                }}
              >
                {/* Glowing charcoal fire core */}
                <div
                  className="w-20 h-20 rounded-full flex flex-col items-center justify-center border-2 border-yellow-300/80 shadow-lg"
                  style={{
                    background: 'radial-gradient(circle, #fef08a 0%, #f97316 60%, #991b1b 100%)',
                  }}
                >
                  <Flame className="w-7 h-7 text-red-900" />
                </div>

                {SLOT_ANGLES_DEG.map((deg, idx) => {
                  const rad = (deg * Math.PI) / 180;
                  const radiusPct = 36;
                  const left = 50 + Math.cos(rad) * radiusPct;
                  const top = 50 + Math.sin(rad) * radiusPct;
                  const st = slots[idx];

                  const btnClass =
                    st === 'golden'
                      ? 'bg-amber-300 border-yellow-100 text-amber-950 scale-110 shadow-[0_0_22px_rgba(251,191,36,0.95)]'
                      : st === 'burnt'
                      ? 'bg-zinc-900 border-zinc-600 text-zinc-400 scale-95'
                      : 'bg-stone-200 border-stone-400 text-stone-700 scale-95';

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handlePick(idx)}
                      style={{ left: `${left}%`, top: `${top}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 font-black flex flex-col items-center justify-center transition-all duration-150 cursor-pointer ${btnClass}`}
                      aria-label={
                        st === 'golden'
                          ? 'Golden samsa'
                          : st === 'burnt'
                          ? 'Burnt samsa'
                          : 'Raw samsa'
                      }
                    >
                      <span className="text-xl leading-none">
                        {st === 'golden' ? '🥟' : st === 'burnt' ? '⚫' : '⚪'}
                      </span>
                      <span className="text-[10px] leading-tight mt-0.5 font-extrabold">
                        {st === 'golden'
                          ? lang === 'uz'
                            ? 'UZ!'
                            : 'GO!'
                          : st === 'burnt'
                          ? lang === 'uz'
                            ? 'Kuy!'
                            : 'No'
                          : lang === 'uz'
                          ? 'Xom'
                          : 'Raw'}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="min-h-[24px] text-center text-sm font-bold text-amber-200">
                {feedback ??
                  (lang === 'uz'
                    ? 'Faqat oltin rangda porlagan somsalarni bosing!'
                    : 'Click only the glowing golden samsas!')}
              </div>
            </div>
          )}

          {phase === 'won' && (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="w-14 h-14 text-emerald-400 mx-auto" />
              <div className="text-2xl font-black text-amber-300">
                {lang === 'uz' ? 'Barakalla! Somsalar uzib olindi!' : 'Well done! Samsas picked!'}
              </div>
              <div className="grid grid-cols-3 gap-2.5 text-sm font-extrabold">
                <div className="rounded-xl bg-amber-500/20 border border-amber-400/60 p-3 text-amber-200">
                  <div className="text-2xl">🪙</div>
                  <div>+150</div>
                </div>
                <div className="rounded-xl bg-orange-500/20 border border-orange-400/60 p-3 text-orange-200">
                  <div className="text-2xl">🥟</div>
                  <div>Issiq Somsa</div>
                </div>
                <div className="rounded-xl bg-teal-500/20 border border-teal-400/60 p-3 text-teal-200">
                  <div className="text-2xl">🍵</div>
                  <div>Ko&apos;k choy</div>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-base cursor-pointer shadow-lg transition"
              >
                {lang === 'uz' ? 'Yo‘lda davom etish →' : 'Continue to Dangara →'}
              </button>
            </div>
          )}

          {phase === 'lost' && (
            <div className="space-y-4 text-center">
              <div className="text-5xl">🔥</div>
              <div className="text-xl font-black text-rose-300">
                {lang === 'uz'
                  ? `Vaqt tugadi! (${picked}/${TARGET_COUNT} somsa olindi)`
                  : `Time's up! (${picked}/${TARGET_COUNT} picked)`}
              </div>
              <button
                type="button"
                onClick={startGame}
                className="w-full py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-base inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg transition"
              >
                <RotateCcw className="w-5 h-5" />
                {lang === 'uz' ? 'Qayta urinish' : 'Try Again'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
