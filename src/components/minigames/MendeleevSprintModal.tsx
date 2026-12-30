import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Award, CheckCircle2, Flame, RotateCcw, Trophy, X } from 'lucide-react';
import { Lang } from '../../data/districtsData';
import { playSound } from '../../game/sound';
import { triggerHaptic } from '../../game/haptics';

interface MendeleevSprintModalProps {
  displayName: string;
  lang: Lang;
  muted: boolean;
  onWin: () => void;
  onClose: () => void;
}

const FINISH_M = 100;

interface RunnerState {
  id: string;
  name: string;
  emoji: string;
  color: string;
  dist: number;
  baseSpeed: number;
}

function makeCompetitors(): RunnerState[] {
  return [
    { id: 'aziz', name: 'Aziz', emoji: '🏃‍♂️', color: '#38bdf8', dist: 0, baseSpeed: 7.4 },
    { id: 'madina', name: 'Madina', emoji: '🏃‍♀️', color: '#fb7185', dist: 0, baseSpeed: 6.9 },
    { id: 'sardor', name: 'Sardor', emoji: '🏃', color: '#a78bfa', dist: 0, baseSpeed: 6.4 },
  ];
}

export const MendeleevSprintModal: React.FC<MendeleevSprintModalProps> = ({
  displayName,
  lang,
  muted,
  onWin,
  onClose,
}) => {
  const [phase, setPhase] = useState<'intro' | 'racing' | 'won' | 'lost'>('intro');
  const [playerDist, setPlayerDist] = useState(0);
  const [competitors, setCompetitors] = useState<RunnerState[]>(() => makeCompetitors());
  const [expectedSide, setExpectedSide] = useState<'left' | 'right'>('left');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [place, setPlace] = useState(1);
  const [rhythmTip, setRhythmTip] = useState<string | null>(null);

  const playerDistRef = useRef(0);
  const compsRef = useRef<RunnerState[]>(makeCompetitors());
  const expectedSideRef = useRef<'left' | 'right'>('left');
  const phaseRef = useRef<'intro' | 'racing' | 'won' | 'lost'>('intro');
  const startTimeRef = useRef(0);
  const winFiredRef = useRef(false);
  phaseRef.current = phase;

  const startRace = () => {
    playerDistRef.current = 0;
    const fresh = makeCompetitors();
    compsRef.current = fresh;
    expectedSideRef.current = 'left';
    startTimeRef.current = performance.now();
    setPlayerDist(0);
    setCompetitors(fresh);
    setExpectedSide('left');
    setElapsedSec(0);
    setRhythmTip(null);
    setPhase('racing');
    playSound('bell', muted);
  };

  const handleStep = useCallback(
    (side: 'left' | 'right') => {
      if (phaseRef.current !== 'racing') return;

      if (side === expectedSideRef.current) {
        const nextSide = side === 'left' ? 'right' : 'left';
        expectedSideRef.current = nextSide;
        setExpectedSide(nextSide);
        const gain = 3.25;
        playerDistRef.current = Math.min(FINISH_M, playerDistRef.current + gain);
        setPlayerDist(playerDistRef.current);
        setRhythmTip(null);
        playSound('step', muted);
        if (Math.random() < 0.25) triggerHaptic('coin');
      } else {
        // Same button tapped twice — tiny stumble
        const gain = 0.25;
        playerDistRef.current = Math.min(FINISH_M, playerDistRef.current + gain);
        setPlayerDist(playerDistRef.current);
        setRhythmTip(
          lang === 'uz'
            ? 'Chap va O‘ng tugmalarni navbatma-navbat bosing!'
            : 'Alternate Left and Right rapidly!'
        );
      }

      if (playerDistRef.current >= FINISH_M && phaseRef.current === 'racing') {
        const ahead = compsRef.current.filter((c) => c.dist >= FINISH_M).length;
        const finalPlace = ahead + 1;
        setPlace(finalPlace);
        setElapsedSec((performance.now() - startTimeRef.current) / 1000);
        if (finalPlace === 1) {
          setPhase('won');
          playSound('win', muted);
          triggerHaptic('win');
          if (!winFiredRef.current) {
            winFiredRef.current = true;
            onWin();
          }
        } else {
          setPhase('lost');
          playSound('lose', muted);
        }
      }
    },
    [lang, muted, onWin]
  );

  // Keyboard Left/Right (ArrowLeft/ArrowRight or A/D)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'racing') return;
      if (e.repeat) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        handleStep('left');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        handleStep('right');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleStep]);

  // Competitor AI loop during race
  useEffect(() => {
    if (phase !== 'racing') return;
    let prev = performance.now();
    const id = window.setInterval(() => {
      if (phaseRef.current !== 'racing') return;
      const now = performance.now();
      const dt = Math.min(0.12, (now - prev) * 0.001);
      prev = now;
      const elapsed = (now - startTimeRef.current) / 1000;
      setElapsedSec(elapsed);

      let anyCrossedFirst = false;
      const nextComps = compsRef.current.map((c, idx) => {
        if (c.dist >= FINISH_M) return c;
        const burst = Math.sin(elapsed * 2.2 + idx * 1.4) * 0.55;
        const nd = Math.min(FINISH_M, c.dist + (c.baseSpeed + burst) * dt);
        if (nd >= FINISH_M) anyCrossedFirst = true;
        return { ...c, dist: nd };
      });
      compsRef.current = nextComps;
      setCompetitors(nextComps);

      if (anyCrossedFirst && playerDistRef.current < FINISH_M) {
        const finishedCount = nextComps.filter((c) => c.dist >= FINISH_M).length;
        if (finishedCount >= 1 && playerDistRef.current < FINISH_M) {
          // Race finished once a student breaks the tape first!
          const myPlace = finishedCount + 1;
          setPlace(myPlace);
          setPhase('lost');
          playSound('lose', muted);
        }
      }
    }, 50);
    return () => window.clearInterval(id);
  }, [phase, muted]);

  return (
    <div
      className="fixed inset-0 z-[128] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.88)' }}
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-2xl rounded-3xl border-2 border-amber-400/75 bg-gradient-to-b from-[#0f2b46] via-[#0f172a] to-[#020617] text-white shadow-2xl overflow-hidden">
        <div
          className="h-2 w-full"
          style={{
            background:
              'repeating-linear-gradient(90deg, #b91c1c 0 22px, #f8fafc 22px 44px, #0284c7 44px 66px)',
          }}
        />

        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          aria-label={lang === 'uz' ? 'Yopish' : 'Close'}
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-5 sm:p-7 space-y-5">
          <div className="text-center space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold uppercase tracking-widest text-amber-300">
              <Trophy className="w-4 h-4" />
              <span>Mendeleyev Maktabi · Stadion</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white">
              {lang === 'uz'
                ? '100m Yugurish Musobaqasi!'
                : '100-Meter Sprint Race!'}
            </h2>
          </div>

          {phase === 'intro' && (
            <div className="space-y-4 text-center">
              <p className="text-base sm:text-lg text-sky-100 leading-relaxed bg-slate-900/75 border border-sky-400/35 rounded-2xl p-4">
                {lang === 'uz' ? (
                  <>
                    Mendeleyev maktabi stadionida 3 nafar o‘quvchi (<b>Aziz</b>, <b>Madina</b>,{' '}
                    <b>Sardor</b>) bilan <b>100 metrlik</b> poygada bellashing!
                    <br />
                    <span className="text-amber-300 font-bold">
                      Chap (← / A) va O‘ng (→ / D)
                    </span>{' '}
                    tugmalarni navbatma-navbat tez bosing!
                  </>
                ) : (
                  <>
                    Race 3 students (<b>Aziz</b>, <b>Madina</b>, <b>Sardor</b>) over{' '}
                    <b>100 meters</b> at Mendeleev School Stadium! Rapidly alternate{' '}
                    <span className="text-amber-300 font-bold">Left (← / A) & Right (→ / D)</span>{' '}
                    to sprint past them.
                  </>
                )}
              </p>

              <div className="grid grid-cols-3 gap-2.5 text-xs sm:text-sm font-extrabold">
                <div className="rounded-xl bg-amber-500/20 border border-amber-400/50 p-3 text-amber-200">
                  🪙 +250 {lang === 'uz' ? 'tanga' : 'Coins'}
                </div>
                <div className="rounded-xl bg-orange-500/20 border border-orange-400/50 p-3 text-orange-200">
                  🍖 Dang&apos;ara Tandir Kabobi
                </div>
                <div className="rounded-xl bg-teal-500/20 border border-teal-400/50 p-3 text-teal-200">
                  🍵 Ko&apos;k choy + 8-bosqich
                </div>
              </div>

              <button
                type="button"
                onClick={startRace}
                className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-lg cursor-pointer shadow-lg transition"
              >
                {lang === 'uz' ? 'Poygani boshlash →' : 'Start Sprint Race →'}
              </button>
            </div>
          )}

          {phase === 'racing' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between px-4 py-2 rounded-xl bg-slate-900 border border-amber-400/40 text-sm sm:text-base font-extrabold tabular-nums">
                <span className="text-sky-300">⏱️ {elapsedSec.toFixed(1)}s</span>
                <span className="text-amber-300">
                  {playerDist.toFixed(1)}m / {FINISH_M}m
                </span>
              </div>

              {/* 4-Lane Stadium Track */}
              <div className="rounded-2xl border-2 border-amber-600/70 bg-[#9a3412] p-3 space-y-2 relative overflow-hidden">
                {/* Checkered finish line */}
                <div
                  className="absolute top-0 bottom-0 right-6 w-2.5 opacity-90"
                  style={{
                    background:
                      'repeating-linear-gradient(180deg, #ffffff 0 10px, #0f172a 10px 20px)',
                  }}
                />

                {[
                  { id: 'hero', name: `${displayName} (Siz)`, emoji: '⚡', color: '#facc15', dist: playerDist },
                  ...competitors,
                ].map((r) => {
                  const pct = Math.min(100, (r.dist / FINISH_M) * 100);
                  return (
                    <div
                      key={r.id}
                      className="relative h-11 rounded-xl bg-orange-950/60 border-b border-white/40 flex items-center px-2"
                    >
                      <span className="relative z-10 text-xs font-extrabold text-white/95 drop-shadow mr-2 whitespace-nowrap w-24 truncate">
                        {r.name}
                      </span>
                      <div className="relative flex-1 h-full flex items-center">
                        <div
                          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 transition-all duration-75 flex items-center justify-center w-9 h-9 rounded-full border-2 border-white shadow-lg text-lg"
                          style={{
                            left: `${Math.max(4, Math.min(96, pct))}%`,
                            backgroundColor: r.color,
                          }}
                        >
                          {r.emoji}
                        </div>
                      </div>
                      <span className="relative z-10 text-[11px] font-bold text-amber-100 tabular-nums w-11 text-right">
                        {Math.round(r.dist)}m
                      </span>
                    </div>
                  );
                })}
              </div>

              {rhythmTip && (
                <div className="text-center text-xs sm:text-sm font-bold text-rose-300">
                  {rhythmTip}
                </div>
              )}

              {/* Big Alternating Left / Right Step Buttons */}
              <div className="grid grid-cols-2 gap-3 touch-none select-none">
                <button
                  type="button"
                  onPointerDown={() => handleStep('left')}
                  className={`py-4 rounded-2xl font-black text-lg sm:text-xl border-2 cursor-pointer transition ${
                    expectedSide === 'left'
                      ? 'bg-amber-400 text-slate-950 border-yellow-100 scale-[1.02] shadow-lg'
                      : 'bg-slate-800 text-slate-300 border-slate-600'
                  }`}
                >
                  ◀ {lang === 'uz' ? 'CHAP (← / A)' : 'LEFT (← / A)'}
                </button>
                <button
                  type="button"
                  onPointerDown={() => handleStep('right')}
                  className={`py-4 rounded-2xl font-black text-lg sm:text-xl border-2 cursor-pointer transition ${
                    expectedSide === 'right'
                      ? 'bg-amber-400 text-slate-950 border-yellow-100 scale-[1.02] shadow-lg'
                      : 'bg-slate-800 text-slate-300 border-slate-600'
                  }`}
                >
                  {lang === 'uz' ? 'O‘NG (→ / D)' : 'RIGHT (→ / D)'} ▶
                </button>
              </div>
            </div>
          )}

          {phase === 'won' && (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="w-14 h-14 text-emerald-400 mx-auto" />
              <div className="space-y-1">
                <div className="text-2xl sm:text-3xl font-black text-amber-300">
                  {lang === 'uz'
                    ? `🥇 1-o‘rin! G‘alaba! (${elapsedSec.toFixed(1)}s)`
                    : `🥇 1st Place! Victory! (${elapsedSec.toFixed(1)}s)`}
                </div>
                <p className="text-sm sm:text-base text-emerald-200 font-bold">
                  {lang === 'uz'
                    ? '8-bosqich (Uchko‘prik) ochildi!'
                    : 'Stage 8 (Uchkuprik) unlocked!'}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-sm font-extrabold">
                <div className="rounded-xl bg-amber-500/20 border border-amber-400/60 p-3 text-amber-200">
                  <div className="text-2xl">🪙</div>
                  <div>+250</div>
                </div>
                <div className="rounded-xl bg-orange-500/20 border border-orange-400/60 p-3 text-orange-200">
                  <div className="text-2xl">🍖</div>
                  <div>Dang&apos;ara Tandir Kabobi</div>
                </div>
                <div className="rounded-xl bg-teal-500/20 border border-teal-400/60 p-3 text-teal-200">
                  <div className="text-2xl">🍵</div>
                  <div>Ko&apos;k choy</div>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-base inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg transition"
              >
                <Award className="w-5 h-5" />
                {lang === 'uz'
                  ? 'Mukofot va Uchko‘prikka o‘tish →'
                  : 'Claim Reward & Enter Uchkuprik →'}
              </button>
            </div>
          )}

          {phase === 'lost' && (
            <div className="space-y-4 text-center">
              <Flame className="w-12 h-12 text-rose-400 mx-auto" />
              <div className="text-xl sm:text-2xl font-black text-rose-300">
                {lang === 'uz'
                  ? `${place}-o‘rin! (${Math.round(playerDist)}m) — Yana urining!`
                  : `${place}th place! (${Math.round(playerDist)}m) — Try again!`}
              </div>
              <button
                type="button"
                onClick={startRace}
                className="w-full py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-base inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg transition"
              >
                <RotateCcw className="w-5 h-5" />
                {lang === 'uz' ? 'Qayta yugurish' : 'Race Again'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
