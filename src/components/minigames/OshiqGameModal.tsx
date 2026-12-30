import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Award, CheckCircle2, RotateCcw, Users, X } from 'lucide-react';
import { Lang } from '../../data/districtsData';
import { playSound } from '../../game/sound';
import { triggerHaptic } from '../../game/haptics';

interface OshiqPiece {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  out: boolean;
  color: string;
}

interface OshiqGameModalProps {
  displayName: string;
  initialMode: 'solo' | 'two_player';
  lang: Lang;
  muted: boolean;
  onComplete: () => void;
  onClose: () => void;
}

const CX = 200;
const CY = 165;
const CIRCLE_R = 92;
const SHOOTER_X = 200;
const SHOOTER_Y = 300;
const PIECE_R = 13;
const SHOOTER_R = 16;

function makePieces(): OshiqPiece[] {
  const palette = ['#fef3c7', '#fde68a', '#fed7aa', '#fef9c3', '#e7e5e4', '#fcd34d'];
  return Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2 + 0.35;
    const dist = i % 2 === 0 ? 34 : 52;
    return {
      id: i,
      x: CX + Math.cos(a) * dist,
      y: CY + Math.sin(a) * dist,
      vx: 0,
      vy: 0,
      rot: i * 0.7,
      out: false,
      color: palette[i % palette.length],
    };
  });
}

export const OshiqGameModal: React.FC<OshiqGameModalProps> = ({
  displayName,
  initialMode,
  lang,
  muted,
  onComplete,
  onClose,
}) => {
  const [mode, setMode] = useState<'solo' | 'two_player'>(initialMode);
  const [turn, setTurn] = useState<'p1' | 'p2'>('p1');
  const [angle, setAngle] = useState(0); // -50..50 degrees
  const [power, setPower] = useState(76); // 35..100
  const [scores, setScores] = useState({ p1: 0, p2: 0 });
  const [pieces, setPieces] = useState<OshiqPiece[]>(() => makePieces());
  const [soqqa, setSoqqa] = useState({ x: SHOOTER_X, y: SHOOTER_Y, vx: 0, vy: 0, active: false });
  const [animating, setAnimating] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [finished, setFinished] = useState(false);
  const [winner, setWinner] = useState<'p1' | 'p2' | 'draw'>('p1');

  const rafRef = useRef(0);
  const rewardFiredRef = useRef(false);
  const aiTimerRef = useRef<number | null>(null);
  const turnRef = useRef<'p1' | 'p2'>('p1');
  const piecesRef = useRef<OshiqPiece[]>(pieces);
  const scoresRef = useRef(scores);
  const finishedRef = useRef(false);
  const animatingRef = useRef(false);

  turnRef.current = turn;
  piecesRef.current = pieces;
  scoresRef.current = scores;
  finishedRef.current = finished;
  animatingRef.current = animating;

  const p2Name = mode === 'solo' ? 'Elyor' : lang === 'uz' ? "Do'st (Elyor)" : 'Player 2 (Elyor)';

  const resetMatch = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    const fresh = makePieces();
    piecesRef.current = fresh;
    scoresRef.current = { p1: 0, p2: 0 };
    turnRef.current = 'p1';
    setPieces(fresh);
    setScores({ p1: 0, p2: 0 });
    setTurn('p1');
    setAngle(0);
    setPower(76);
    setSoqqa({ x: SHOOTER_X, y: SHOOTER_Y, vx: 0, vy: 0, active: false });
    setAnimating(false);
    setFinished(false);
    setStatusMsg('');
  }, []);

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    };
  }, []);

  const finishMatch = useCallback(
    (finalScores: { p1: number; p2: number }) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setFinished(true);
      setAnimating(false);
      const w =
        finalScores.p1 > finalScores.p2
          ? 'p1'
          : finalScores.p2 > finalScores.p1
          ? 'p2'
          : 'draw';
      setWinner(w);
      playSound('win', muted);
      triggerHaptic('win');
      if (!rewardFiredRef.current) {
        rewardFiredRef.current = true;
        onComplete();
      }
    },
    [muted, onComplete]
  );

  const launchThrow = useCallback(
    (throwAngle: number, throwPower: number, shooterTurn: 'p1' | 'p2') => {
      if (animatingRef.current || finishedRef.current) return;
      setAnimating(true);
      animatingRef.current = true;
      playSound('dash', muted);

      const rad = (throwAngle * Math.PI) / 180;
      const spd = 6.4 + (throwPower / 100) * 6.8;
      let sx = SHOOTER_X;
      let sy = SHOOTER_Y;
      let svx = Math.sin(rad) * spd;
      let svy = -Math.cos(rad) * spd;

      const simPieces = piecesRef.current.map((p) => ({ ...p }));
      let knockedThisTurn = 0;
      let ticks = 0;

      const step = () => {
        ticks += 1;
        sx += svx;
        sy += svy;
        svx *= 0.986;
        svy *= 0.986;

        // Bounce softly off outer arena walls
        if (sx < 18 || sx > 382) {
          svx *= -0.5;
          sx = Math.max(18, Math.min(382, sx));
        }

        // Collisions: soqqa vs oshiq pieces
        for (const p of simPieces) {
          if (p.out) continue;
          const dx = p.x - sx;
          const dy = p.y - sy;
          const dist = Math.hypot(dx, dy);
          const minDist = PIECE_R + SHOOTER_R;
          if (dist > 0.01 && dist < minDist) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minDist - dist;
            p.x += nx * overlap * 0.65;
            p.y += ny * overlap * 0.65;
            sx -= nx * overlap * 0.35;
            sy -= ny * overlap * 0.35;
            const relVx = svx - p.vx;
            const relVy = svy - p.vy;
            const impact = relVx * nx + relVy * ny;
            if (impact > 0) {
              p.vx += nx * impact * 1.15;
              p.vy += ny * impact * 1.15;
              svx -= nx * impact * 0.45;
              svy -= ny * impact * 0.45;
              playSound('coin', muted);
            }
          }
        }

        // Move & piece-vs-piece collisions + circle knock-out check
        for (let i = 0; i < simPieces.length; i++) {
          const p = simPieces[i];
          if (p.out) continue;
          p.x += p.vx;
          p.y += p.vy;
          p.rot += Math.hypot(p.vx, p.vy) * 0.04;
          p.vx *= 0.962;
          p.vy *= 0.962;

          for (let j = i + 1; j < simPieces.length; j++) {
            const q = simPieces[j];
            if (q.out) continue;
            const dx = q.x - p.x;
            const dy = q.y - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 0.01 && dist < PIECE_R * 2) {
              const nx = dx / dist;
              const ny = dy / dist;
              const push = (PIECE_R * 2 - dist) * 0.5;
              p.x -= nx * push;
              p.y -= ny * push;
              q.x += nx * push;
              q.y += ny * push;
              const rvx = p.vx - q.vx;
              const rvy = p.vy - q.vy;
              const imp = rvx * nx + rvy * ny;
              if (imp > 0) {
                p.vx -= nx * imp * 0.65;
                p.vy -= ny * imp * 0.65;
                q.vx += nx * imp * 0.65;
                q.vy += ny * imp * 0.65;
              }
            }
          }

          if (Math.hypot(p.x - CX, p.y - CY) > CIRCLE_R + PIECE_R * 0.35) {
            p.out = true;
            knockedThisTurn += 1;
            triggerHaptic('coin');
          }
        }

        setSoqqa({ x: sx, y: sy, vx: svx, vy: svy, active: true });
        setPieces(simPieces.map((p) => ({ ...p })));

        const movingPieces = simPieces.some(
          (p) => !p.out && Math.hypot(p.vx, p.vy) > 0.16
        );
        const soqqaMoving = Math.hypot(svx, svy) > 0.2 && sy > -20 && sy < 350;

        if ((soqqaMoving || movingPieces) && ticks < 180) {
          rafRef.current = requestAnimationFrame(step);
          return;
        }

        // End of throw
        piecesRef.current = simPieces;
        setPieces(simPieces);
        setSoqqa({ x: SHOOTER_X, y: SHOOTER_Y, vx: 0, vy: 0, active: false });
        setAnimating(false);
        animatingRef.current = false;

        const nextScores = {
          p1: scoresRef.current.p1 + (shooterTurn === 'p1' ? knockedThisTurn : 0),
          p2: scoresRef.current.p2 + (shooterTurn === 'p2' ? knockedThisTurn : 0),
        };
        scoresRef.current = nextScores;
        setScores(nextScores);

        const remaining = simPieces.filter((p) => !p.out).length;
        if (nextScores.p1 >= 3 || nextScores.p2 >= 3 || remaining === 0) {
          finishMatch(nextScores);
          return;
        }

        if (knockedThisTurn > 0) {
          setStatusMsg(
            lang === 'uz'
              ? `${shooterTurn === 'p1' ? displayName : p2Name} +${knockedThisTurn} oshiq urib chiqardi!`
              : `${shooterTurn === 'p1' ? displayName : p2Name} knocked out +${knockedThisTurn}!`
          );
        } else {
          setStatusMsg(
            lang === 'uz' ? 'Navbat almashdi! Aniqroq mo‘ljalga oling.' : 'Turn switched! Aim closely.'
          );
        }

        const nextTurn: 'p1' | 'p2' = shooterTurn === 'p1' ? 'p2' : 'p1';
        turnRef.current = nextTurn;
        setTurn(nextTurn);
      };

      rafRef.current = requestAnimationFrame(step);
    },
    [displayName, finishMatch, lang, muted, p2Name]
  );

  // Solo AI turn when it is Elyor's turn
  useEffect(() => {
    if (mode !== 'solo' || turn !== 'p2' || animating || finished) return;
    aiTimerRef.current = window.setTimeout(() => {
      const alive = piecesRef.current.filter((p) => !p.out);
      if (alive.length === 0) return;
      const target = alive[Math.floor(Math.random() * alive.length)];
      const rawDeg = (Math.atan2(target.x - SHOOTER_X, SHOOTER_Y - target.y) * 180) / Math.PI;
      const jitter = (Math.random() - 0.5) * 12;
      const aiAngle = Math.max(-45, Math.min(45, Math.round(rawDeg + jitter)));
      const aiPower = 66 + Math.round(Math.random() * 24);
      setAngle(aiAngle);
      setPower(aiPower);
      launchThrow(aiAngle, aiPower, 'p2');
    }, 850);
    return () => {
      if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    };
  }, [mode, turn, animating, finished, launchThrow]);

  // Keyboard aim & Space throw
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (finishedRef.current || animatingRef.current) return;
      if (mode === 'solo' && turnRef.current === 'p2') return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        setAngle((a) => Math.max(-50, a - 4));
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        setAngle((a) => Math.min(50, a + 4));
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        setPower((p) => Math.min(100, p + 5));
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        setPower((p) => Math.max(35, p - 5));
      } else if (e.key === ' ') {
        e.preventDefault();
        launchThrow(angle, power, turnRef.current);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [angle, power, mode, launchThrow]);

  const rad = (angle * Math.PI) / 180;
  const guideLen = 65 + (power / 100) * 145;
  const gx = SHOOTER_X + Math.sin(rad) * guideLen;
  const gy = SHOOTER_Y - Math.cos(rad) * guideLen;
  const canPlayerAct = !animating && !finished && !(mode === 'solo' && turn === 'p2');

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-4"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.88)' }}
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-2xl max-h-[94vh] overflow-y-auto rounded-3xl border-2 border-amber-400 bg-gradient-to-b from-[#2b180a] via-[#1c1917] to-[#0f172a] text-white shadow-2xl">
        <div
          className="h-2 w-full"
          style={{
            background:
              'repeating-linear-gradient(90deg, #f59e0b 0 20px, #0d9488 20px 40px, #fef08a 40px 60px)',
          }}
        />
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 right-3.5 p-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          aria-label={lang === 'uz' ? 'Yopish' : 'Close'}
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-5 sm:p-6 space-y-4">
          <div className="text-center space-y-1">
            <div className="text-xs sm:text-sm font-black uppercase tracking-widest text-amber-300">
              Buyrak Choyxonasi · Milliy O&apos;yin
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white">
              Oshiq O&apos;yini (Alchi)
            </h2>
          </div>

          {/* Mode Toggle + Scoreboard */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="inline-flex rounded-xl bg-slate-900 border border-slate-700 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setMode('solo');
                  resetMatch();
                }}
                className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                  mode === 'solo' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                }`}
              >
                vs Elyor (AI)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('two_player');
                  resetMatch();
                }}
                className={`px-3 py-1.5 rounded-lg cursor-pointer inline-flex items-center gap-1 ${
                  mode === 'two_player' ? 'bg-sky-400 text-slate-950' : 'text-slate-300'
                }`}
              >
                <Users className="w-3.5 h-3.5" /> 2-kishilik
              </button>
            </div>

            <div className="flex items-center gap-3 text-sm sm:text-base font-black tabular-nums">
              <span
                className={`px-3 py-1 rounded-xl border ${
                  turn === 'p1' && !finished
                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                    : 'bg-slate-900 border-slate-700 text-slate-300'
                }`}
              >
                {displayName}: {scores.p1}/3
              </span>
              <span
                className={`px-3 py-1 rounded-xl border ${
                  turn === 'p2' && !finished
                    ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                    : 'bg-slate-900 border-slate-700 text-slate-300'
                }`}
              >
                {p2Name}: {scores.p2}/3
              </span>
            </div>
          </div>

          {!finished ? (
            <>
              {/* Courtyard Chalk Circle Arena */}
              <div className="rounded-2xl border-2 border-amber-700/80 overflow-hidden bg-[#784c2b] shadow-inner">
                <svg viewBox="0 0 400 335" className="w-full h-[270px] sm:h-[310px] block">
                  {/* Subtle courtyard ground pattern */}
                  <rect width="400" height="335" fill="#8b5a34" />
                  <circle cx={CX} cy={CY} r={CIRCLE_R} fill="#a06a40" stroke="#f8fafc" strokeWidth="4" strokeDasharray="10 6" />
                  <text x={CX} y="30" textAnchor="middle" fill="#fef3c7" fontSize="13" fontWeight="bold">
                    {lang === 'uz'
                      ? '3 ta oshiqni doiradan urib chiqaring!'
                      : 'Knock 3 oshiq pieces out of the chalk circle!'}
                  </text>

                  {/* Aiming line */}
                  {canPlayerAct && (
                    <line
                      x1={SHOOTER_X}
                      y1={SHOOTER_Y}
                      x2={gx}
                      y2={gy}
                      stroke={turn === 'p1' ? '#6ee7b7' : '#fde047'}
                      strokeWidth="3"
                      strokeDasharray="7 6"
                      opacity="0.9"
                    />
                  )}

                  {/* 6 Oshiq Pieces inside circle */}
                  {pieces.map(
                    (p) =>
                      !p.out && (
                        <g
                          key={p.id}
                          transform={`translate(${p.x}, ${p.y}) rotate(${(p.rot * 180) / Math.PI})`}
                        >
                          <rect
                            x={-11}
                            y={-9}
                            width={22}
                            height={18}
                            rx={6}
                            fill={p.color}
                            stroke="#78350f"
                            strokeWidth="2.5"
                          />
                          <circle cx={-3} cy={0} r={2.2} fill="#92400e" />
                          <circle cx={4} cy={-2} r={1.8} fill="#b45309" />
                        </g>
                      )
                  )}

                  {/* Shooting Soqqa */}
                  <g transform={`translate(${soqqa.x}, ${soqqa.y})`}>
                    <circle
                      r={SHOOTER_R}
                      fill={turn === 'p1' ? '#10b981' : '#f59e0b'}
                      stroke="#fef08a"
                      strokeWidth="3"
                    />
                    <text
                      textAnchor="middle"
                      y="5"
                      fontSize="10"
                      fontWeight="900"
                      fill="#0f172a"
                    >
                      SOQ
                    </text>
                  </g>
                </svg>
              </div>

              <div className="min-h-[22px] text-center text-sm font-bold text-amber-200">
                {statusMsg ||
                  (turn === 'p2' && mode === 'solo'
                    ? 'Elyor mo‘ljalga olmoqda...'
                    : `${turn === 'p1' ? displayName : p2Name} navbati — burchak va kuchni tanlab oting!`)}
              </div>

              {/* Angle / Power Sliders + Big Throw Button */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-900/85 border border-slate-700 rounded-2xl p-3.5">
                <label className="space-y-1 text-xs sm:text-sm font-bold text-sky-200">
                  <div className="flex justify-between">
                    <span>{lang === 'uz' ? 'Burchak (← / →)' : 'Angle (← / →)'}</span>
                    <span className="text-white tabular-nums">{angle}°</span>
                  </div>
                  <input
                    type="range"
                    min={-50}
                    max={50}
                    value={angle}
                    disabled={!canPlayerAct}
                    onChange={(e) => setAngle(Number(e.target.value))}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </label>

                <label className="space-y-1 text-xs sm:text-sm font-bold text-amber-200">
                  <div className="flex justify-between">
                    <span>{lang === 'uz' ? 'Kuch (↑ / ↓)' : 'Power (↑ / ↓)'}</span>
                    <span className="text-white tabular-nums">{power}%</span>
                  </div>
                  <input
                    type="range"
                    min={35}
                    max={100}
                    value={power}
                    disabled={!canPlayerAct}
                    onChange={(e) => setPower(Number(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </label>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={!canPlayerAct}
                  onClick={() => launchThrow(angle, power, turn)}
                  className="flex-1 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-black text-base sm:text-lg cursor-pointer shadow-lg transition"
                >
                  🎯 {lang === 'uz' ? 'SOQQANI OTISH (Space)' : 'THROW SOQQA (Space)'}
                </button>
                <button
                  type="button"
                  onClick={resetMatch}
                  className="px-4 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-bold cursor-pointer"
                  aria-label="Restart"
                >
                  <RotateCcw className="w-5 h-5" />
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-5 text-center py-2">
              <CheckCircle2 className="w-16 h-16 text-emerald-400 mx-auto" />
              <div className="space-y-1">
                <h3 className="text-2xl sm:text-3xl font-black text-amber-300">
                  {winner === 'p1'
                    ? `🏆 ${displayName} g‘olib bo‘ldi!`
                    : winner === 'p2'
                    ? `🤝 Elyor bilan ajoyib do‘stona o‘yin!`
                    : `🤝 Durang! Ajoyib bellashuv!`}
                </h3>
                <p className="text-sm sm:text-base text-emerald-200 font-bold">
                  9-bosqich (Buvayda) ochildi!
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-sm font-extrabold">
                <div className="rounded-xl bg-amber-500/20 border border-amber-400/60 p-3 text-amber-200">
                  <div className="text-2xl">🪙</div>
                  <div>+300</div>
                </div>
                <div className="rounded-xl bg-orange-500/20 border border-orange-400/60 p-3 text-orange-200">
                  <div className="text-2xl">🍲</div>
                  <div>Uchko&apos;prik Mastavasi</div>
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
                  ? 'Mukofot va Buvaydaga o‘tish →'
                  : 'Claim Reward & Unlock Buvayda →'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
