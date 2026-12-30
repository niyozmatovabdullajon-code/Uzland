import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Award, Crosshair, RotateCcw, Wind } from 'lucide-react';
import { Lang } from '../../data/districtsData';
import { playSound } from '../../game/sound';
import { triggerHaptic } from '../../game/haptics';

interface ArcheryGameProps {
  lang?: Lang;
  muted?: boolean;
  onPass: () => void;
}

interface TargetState {
  id: number;
  baseX: number;
  baseY: number;
  ampX: number;
  speed: number;
  phase: number;
  hit: boolean;
}

interface ArrowShot {
  id: number;
  x: number;
  y: number;
  hitTargetId: number | null;
}

const INITIAL_TARGETS: TargetState[] = [
  { id: 0, baseX: 18, baseY: 36, ampX: 4.2, speed: 1.15, phase: 0.0, hit: false },
  { id: 1, baseX: 35, baseY: 28, ampX: 3.6, speed: 1.4, phase: 1.2, hit: false },
  { id: 2, baseX: 50, baseY: 40, ampX: 4.5, speed: 1.25, phase: 2.4, hit: false },
  { id: 3, baseX: 66, baseY: 29, ampX: 3.8, speed: 1.5, phase: 3.6, hit: false },
  { id: 4, baseX: 82, baseY: 37, ampX: 4.1, speed: 1.2, phase: 4.8, hit: false },
];

export const ArcheryGame: React.FC<ArcheryGameProps> = ({
  lang = 'uz',
  muted = false,
  onPass,
}) => {
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const [targets, setTargets] = useState<TargetState[]>(() =>
    INITIAL_TARGETS.map((t) => ({ ...t }))
  );
  const [aim, setAim] = useState({ x: 50, y: 36 });
  const [drawing, setDrawing] = useState(false);
  const [wind, setWind] = useState(() =>
    Number(((Math.random() - 0.5) * 4.4).toFixed(1))
  );
  const [arrowsLeft, setArrowsLeft] = useState(5);
  const [hits, setHits] = useState(0);
  const [flyingArrow, setFlyingArrow] = useState<{
    x: number;
    y: number;
    startX: number;
    startY: number;
  } | null>(null);
  const [stuckArrows, setStuckArrows] = useState<ArrowShot[]>([]);
  const [statusMsg, setStatusMsg] = useState(
    lang === 'uz'
      ? 'Qo‘qon saroyi qo‘riqchisi sinovi: 5 ta nishondan kamida 3 tasiga tekkizing!'
      : 'Kokand Royal Guard Trial: Hit at least 3 out of 5 targets!'
  );
  const [trialState, setTrialState] = useState<'playing' | 'won' | 'retry'>(
    'playing'
  );
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const step = () => {
      setTick((performance.now() - t0) * 0.001);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  const resetTrial = useCallback(() => {
    setTargets(INITIAL_TARGETS.map((t) => ({ ...t, hit: false })));
    setArrowsLeft(5);
    setHits(0);
    setStuckArrows([]);
    setFlyingArrow(null);
    setTrialState('playing');
    setWind(Number(((Math.random() - 0.5) * 4.4).toFixed(1)));
    setStatusMsg(
      lang === 'uz'
        ? 'Yangi urinish! Shamolga e’tibor berib kamida 3 ta nishonga tekkizing.'
        : 'Try again! Account for the breeze and hit at least 3 targets.'
    );
  }, [lang]);

  const targetPos = (t: TargetState) => ({
    x: t.baseX + Math.sin(tick * t.speed + t.phase) * t.ampX,
    y: t.baseY + Math.cos(tick * (t.speed * 0.8) + t.phase) * 2.0,
  });

  const fireArrow = useCallback(
    (targetX: number, targetY: number) => {
      if (trialState !== 'playing' || arrowsLeft <= 0 || flyingArrow) return;
      const windOffset = wind * 1.45;
      const landX = Math.max(4, Math.min(96, targetX + windOffset));
      const landY = Math.max(8, Math.min(72, targetY - 1.2));

      setFlyingArrow({ startX: 50, startY: 88, x: landX, y: landY });
      playSound('step', muted);
      triggerHaptic('dash');

      window.setTimeout(() => {
        setFlyingArrow(null);
        let hitId: number | null = null;
        for (const t of targets) {
          if (t.hit) continue;
          const pos = targetPos(t);
          if (Math.hypot(landX - pos.x, landY - pos.y) <= 7.8) {
            hitId = t.id;
            break;
          }
        }

        const nextArrows = arrowsLeft - 1;
        setArrowsLeft(nextArrows);
        setStuckArrows((prev) => [
          ...prev,
          { id: Date.now() + Math.random(), x: landX, y: landY, hitTargetId: hitId },
        ]);

        let nextHits = hits;
        if (hitId !== null) {
          nextHits = hits + 1;
          setHits(nextHits);
          setTargets((prev) =>
            prev.map((t) => (t.id === hitId ? { ...t, hit: true } : t))
          );
          playSound('coin', muted);
          triggerHaptic('coin');
          setStatusMsg(
            lang === 'uz'
              ? `🎯 Ajoyib zarba! (${nextHits}/5 nishon urildi)`
              : `🎯 Direct hit! (${nextHits}/5 targets hit)`
          );
        } else {
          playSound('lose', muted);
          setStatusMsg(
            lang === 'uz'
              ? '💨 Biroz chetga ketdi! Shamol yo‘nalishini hisobga oling.'
              : '💨 Just wide! Compensate for the wind indicator.'
          );
        }

        setWind(Number(((Math.random() - 0.5) * 4.4).toFixed(1)));

        if (nextHits >= 3) {
          setTrialState('won');
          playSound('win', muted);
          triggerHaptic('win');
          setStatusMsg(
            lang === 'uz'
              ? '🏆 G‘ALABA! Saroy qo‘riqchisi sizga «Qo‘qon Patiri» va «Ko‘k choy» tortiq etdi!'
              : '🏆 VICTORY! The Royal Guard awards you Kokand Patir & Green Tea!'
          );
        } else if (nextArrows <= 0) {
          setTrialState('retry');
          setStatusMsg(
            lang === 'uz'
              ? `Kamida 3 ta nishon kerak edi (Sizda: ${nextHits}/5). Qayta urinib ko‘ring!`
              : `You needed 3 hits (scored ${nextHits}/5). Shoot again!`
          );
        }
      }, 240);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [trialState, arrowsLeft, flyingArrow, wind, targets, hits, muted, lang, tick]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (trialState !== 'playing') return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        setAim((p) => ({ ...p, x: Math.max(8, p.x - 4) }));
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        setAim((p) => ({ ...p, x: Math.min(92, p.x + 4) }));
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        setAim((p) => ({ ...p, y: Math.max(14, p.y - 4) }));
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        setAim((p) => ({ ...p, y: Math.min(62, p.y + 4) }));
      } else if (e.key === ' ') {
        e.preventDefault();
        fireArrow(aim.x, aim.y);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [aim, fireArrow, trialState]);

  const updateAimFromPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = arenaRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(10, Math.min(68, ((e.clientY - rect.top) / rect.height) * 100));
    setAim({ x, y });
  };

  const bowAngle = (aim.x - 50) * 0.65;

  return (
    <div
      className="absolute inset-0 z-25 flex flex-col justify-between p-3 sm:p-4 select-none"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.28)' }}
    >
      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/60 px-4 py-2 text-white shadow-xl"
        style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)' }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xl shrink-0">🏹</span>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-black text-amber-300 truncate">
              {lang === 'uz'
                ? 'Kamondan o‘q uzish · Xudoyorxon O‘rdasi sinovi'
                : 'Royal Archery Trial · Khudoyor Khan Palace'}
            </div>
            <div className="text-[11px] text-sky-200 truncate">{statusMsg}</div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 text-xs font-extrabold tabular-nums shrink-0">
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 border border-sky-400/40 text-sky-300">
            <Wind className="w-3.5 h-3.5" />
            <span>
              {wind === 0
                ? '0.0 m/s'
                : wind > 0
                ? `→ ${Math.abs(wind).toFixed(1)} m/s`
                : `← ${Math.abs(wind).toFixed(1)} m/s`}
            </span>
          </div>
          <div className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-300">
            {hits}/3 ({lang === 'uz' ? 'Nishon' : 'Hits'})
          </div>
          <div className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-300">
            ➶ {arrowsLeft}
          </div>
        </div>
      </div>

      <div
        ref={arenaRef}
        onPointerMove={updateAimFromPointer}
        onPointerDown={(e) => {
          updateAimFromPointer(e);
          setDrawing(true);
        }}
        onPointerUp={(e) => {
          setDrawing(false);
          if (trialState === 'playing') {
            const rect = arenaRef.current?.getBoundingClientRect();
            if (rect) {
              const x = Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100));
              const y = Math.max(10, Math.min(68, ((e.clientY - rect.top) / rect.height) * 100));
              fireArrow(x, y);
            }
          }
        }}
        className="relative flex-1 my-2 rounded-2xl border border-amber-400/35 overflow-hidden cursor-crosshair touch-none"
      >
        {targets.map((t) => {
          const pos = targetPos(t);
          return (
            <div
              key={t.id}
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className="pointer-events-none absolute flex flex-col items-center"
            >
              <div className="w-2 h-14 bg-amber-900/90 absolute top-8 rounded-b" />
              <div
                className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-full border-4 flex items-center justify-center shadow-xl transition-opacity ${
                  t.hit
                    ? 'border-emerald-300 bg-emerald-500/85 opacity-85 scale-95'
                    : 'border-amber-300 bg-white'
                }`}
              >
                {t.hit ? (
                  <span className="text-2xl font-black text-white">✓</span>
                ) : (
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-blue-700 flex items-center justify-center">
                    <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-rose-600 flex items-center justify-center">
                      <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-amber-300" />
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {stuckArrows.map((a) => (
          <div
            key={a.id}
            style={{
              left: `${a.x}%`,
              top: `${a.y}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className={`pointer-events-none absolute text-base font-black ${
              a.hitTargetId !== null ? 'text-emerald-300' : 'text-rose-300 opacity-75'
            }`}
          >
            {a.hitTargetId !== null ? '✦' : '•'}
          </div>
        ))}

        {flyingArrow && (
          <div
            style={{
              left: `${flyingArrow.x}%`,
              top: `${flyingArrow.y}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className="pointer-events-none absolute w-2 h-8 bg-amber-300 rounded-full shadow-lg"
          />
        )}

        {trialState === 'playing' && (
          <div
            style={{
              left: `${aim.x}%`,
              top: `${aim.y}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className="pointer-events-none absolute flex items-center justify-center"
          >
            <Crosshair
              className={`w-9 h-9 drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] transition-transform ${
                drawing ? 'scale-75 text-amber-300' : 'text-cyan-200'
              }`}
            />
          </div>
        )}

        <div
          className="pointer-events-none absolute bottom-[-16px] left-1/2"
          style={{
            transform: `translateX(-50%) rotate(${bowAngle}deg)`,
            transformOrigin: '50% 85%',
            transition: 'transform 60ms linear',
          }}
        >
          <svg viewBox="0 0 180 120" className="w-40 sm:w-48 h-28 sm:h-32">
            <path
              d={`M22 86 Q90 ${drawing ? 116 : 94} 158 86`}
              fill="none"
              stroke="#fef3c7"
              strokeWidth="2.5"
            />
            <path
              d="M22 86 Q34 28 90 22 Q146 28 158 86"
              fill="none"
              stroke="#92400e"
              strokeWidth="10"
              strokeLinecap="round"
            />
            <path
              d="M22 86 Q34 28 90 22 Q146 28 158 86"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="2.5"
              strokeDasharray="6 6"
            />
            <line
              x1="90"
              y1={drawing ? 112 : 90}
              x2="90"
              y2="6"
              stroke="#fde68a"
              strokeWidth="3.5"
            />
            <polygon points="90,0 84,12 96,12" fill="#e2e8f0" />
            <polygon points="90,104 83,114 90,111 97,114" fill="#ef4444" />
          </svg>
        </div>

        {(trialState === 'won' || trialState === 'retry') && (
          <div
            className="absolute inset-0 flex items-center justify-center p-4"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.78)' }}
          >
            <div className="max-w-sm w-full rounded-3xl border-2 border-amber-400 bg-slate-900 p-6 text-center space-y-4 shadow-2xl">
              {trialState === 'won' ? (
                <>
                  <Award className="w-11 h-11 text-amber-300 mx-auto" />
                  <h3 className="text-xl font-black text-amber-300">
                    {lang === 'uz' ? 'QOYIL! SINOVDAN O‘TDINGIZ!' : 'ROYAL TRIAL PASSED!'}
                  </h3>
                  <p className="text-sm text-slate-200">
                    {lang === 'uz'
                      ? `${hits}/5 ta nishon urildi! Mukofot: «Qo‘qon Patiri», «Ko‘k choy» va +300 tanga!`
                      : `You hit ${hits}/5 targets! Earned Kokand Patir, Green Tea & +300 coins!`}
                  </p>
                  <button
                    type="button"
                    onClick={onPass}
                    className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm cursor-pointer shadow-lg"
                  >
                    {lang === 'uz' ? 'Mukofotni olish →' : 'Claim Royal Reward →'}
                  </button>
                </>
              ) : (
                <>
                  <h3 className="text-xl font-black text-rose-300">
                    {lang === 'uz' ? 'Yana bir bor urining!' : 'Try Again!'}
                  </h3>
                  <p className="text-sm text-slate-200">
                    {lang === 'uz'
                      ? `Siz ${hits}/5 ta nishonga tekkizdingiz. Kamida 3 ta nishon kerak!`
                      : `You hit ${hits}/5 targets. Hit at least 3 targets to pass!`}
                  </p>
                  <button
                    type="button"
                    onClick={resetTrial}
                    className="w-full py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {lang === 'uz' ? 'Qayta otish (5 o‘q)' : 'Retry Trial (5 Arrows)'}
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <div
        className="text-center text-xs font-semibold text-amber-200 rounded-xl px-3 py-1.5 border border-white/10"
        style={{ backgroundColor: 'rgba(15, 23, 42, 0.88)' }}
      >
        {lang === 'uz'
          ? 'Nishonga olish uchun sichqonchani suring va bosing (yoki W/A/S/D + Space)'
          : 'Move mouse/touch to aim and click/release to shoot (or W/A/S/D + Space)'}
      </div>
    </div>
  );
};
