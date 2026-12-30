import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { Gender } from '../game/types';
import { triggerHaptic } from '../game/haptics';
import { playSound } from '../game/sound';
import { DISTRICTS, Lang, SEASON_THEMES, UI_COPY } from '../data/districtsData';
import { DistrictLandmark3DView } from '../game3d/DistrictLandmark3DView';
import { HUD } from '../components/ui/HUD';
import { RewardModal } from '../components/ui/RewardModal';
import {
  ChessFinal,
  ChessPiece,
  INITIAL_CHESS_FINAL,
} from '../components/minigames/ChessFinal';
import { PotteryGame } from '../components/minigames/PotteryGame';
import { SilkLoomGame } from '../components/minigames/SilkLoomGame';
import { TandoorGame } from '../components/minigames/TandoorGame';

export interface FerganaQuickStageControls {
  adminComplete: () => void;
}

interface FerganaQuickStageViewProps {
  stageIdx: number; // 6..19
  stageNames: string[];
  displayName: string;
  gender: Gender;
  avatarUrl: string | null;
  coins: number;
  muted: boolean;
  lang: Lang;
  completedStages: number[];
  controlsRef: React.MutableRefObject<FerganaQuickStageControls | null>;
  onToggleMute: () => void;
  onToggleLang: () => void;
  onOpenPassport: () => void;
  onOpenMap: () => void;
  onOpenAdmin: () => void;
  onExitToMenu?: () => void;
  onCoinsDelta: (delta: number) => void;
  onStageComplete: (stageIdx: number) => void;
  onSelectStage: (stageIdx: number) => void;
  onToast: (msg: string) => void;
}

const EXPLORE_STOP_IDS = ['choyxona', 'novvoyxona', 'landmark'] as const;
type ExploreStopId = (typeof EXPLORE_STOP_IDS)[number];

export const FerganaQuickStageView: React.FC<FerganaQuickStageViewProps> = ({
  stageIdx,
  stageNames,
  displayName,
  gender,
  avatarUrl,
  coins,
  muted,
  lang,
  completedStages,
  controlsRef,
  onToggleMute,
  onToggleLang,
  onOpenPassport,
  onOpenMap,
  onOpenAdmin,
  onExitToMenu,
  onCoinsDelta,
  onStageComplete,
  onSelectStage,
  onToast,
}) => {
  const isChessFinal = stageIdx === 19;
  const district = DISTRICTS[Math.max(0, Math.min(DISTRICTS.length - 1, stageIdx))];
  const copy = UI_COPY[lang];
  const seasonTheme = SEASON_THEMES[district.season];

  const [won, setWon] = useState(false);
  const [showHospitality, setShowHospitality] = useState(false);
  const [showMiniGame, setShowMiniGame] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [visitedStops, setVisitedStops] = useState<ExploreStopId[]>([]);
  const [routeProgress, setRouteProgress] = useState(0);
  const [collectedItems, setCollectedItems] = useState<number[]>([]);
  const [pieces, setPieces] = useState<ChessPiece[]>(INITIAL_CHESS_FINAL);
  const [selectedId, setSelectedId] = useState<string | null>('wq');
  const [chessStatus, setChessStatus] = useState(
    lang === 'uz'
      ? 'Oqlar yuradi: 1 yurishda Shoh va Mot qiling (Maslahat: Fil d3 + Farzin f5)!'
      : 'White to move: Checkmate in 1 (Hint: Bishop d3 protects Queen f5 -> h7)!'
  );

  useEffect(() => {
    setWon(false);
    setShowHospitality(false);
    setShowMiniGame(false);
    setElapsedSec(0);
    setVisitedStops([]);
    setRouteProgress(0);
    setCollectedItems([]);
    setPieces(INITIAL_CHESS_FINAL);
    setSelectedId('wq');
    setChessStatus(
      lang === 'uz'
        ? 'Oqlar yuradi: 1 yurishda Shoh va Mot qiling (Maslahat: Fil d3 + Farzin f5)!'
        : 'White to move: Checkmate in 1 (Hint: Bishop d3 protects Queen f5 -> h7)!'
    );
  }, [stageIdx, lang]);

  useEffect(() => {
    if (won) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [won, stageIdx]);

  const finishCurrentStage = (bonus: number, toastMsg: string) => {
    if (won) return;
    setWon(true);
    setShowHospitality(true);
    onCoinsDelta(bonus);
    onStageComplete(stageIdx);
    triggerHaptic('win');
    playSound('win', muted);
    onToast(toastMsg);
  };

  useEffect(() => {
    controlsRef.current = {
      adminComplete: () => {
        setVisitedStops([...EXPLORE_STOP_IDS]);
        setCollectedItems([0, 1, 2, 3, 4]);
        setRouteProgress(100);
        if (isChessFinal) {
          setPieces((prev) =>
            prev.map((p) => (p.id === 'wq' ? { ...p, r: 1, c: 7 } : p))
          );
          setChessStatus(
            lang === 'uz'
              ? 'SHOH VA MOT! Qh7# — UZLAND Farg‘ona Chempioni!'
              : 'CHECKMATE! Qh7# — UZLAND Fergana Champion!'
          );
        }
        finishCurrentStage(
          district.rewardCoins,
          lang === 'uz'
            ? `⚡ Admin: ${stageIdx + 1}-bosqich yakunlandi (+${district.rewardCoins} 🪙)!`
            : `⚡ Admin: Stage ${stageIdx + 1} completed (+${district.rewardCoins} 🪙)!`
        );
      },
    };
    return () => {
      controlsRef.current = null;
    };
  });

  const handleAdvanceRoute = () => {
    if (won) return;
    setRouteProgress((p) => Math.min(100, p + 12));
    onCoinsDelta(10);
    playSound('step', muted);
    triggerHaptic('coin');
  };

  const handleVisitStop = (stop: ExploreStopId) => {
    if (visitedStops.includes(stop)) return;
    const next = [...visitedStops, stop];
    setVisitedStops(next);
    setRouteProgress((p) =>
      Math.min(100, Math.max(p, Math.round((next.length / 3) * 100)))
    );
    onCoinsDelta(25);
    playSound('coin', muted);
    triggerHaptic('coin');
    const labels: Record<ExploreStopId, string> = {
      choyxona:
        lang === 'uz'
          ? '🍵 Choyxona: Issiq ko‘k choy va suhbat (+25 🪙)'
          : '🍵 Choyxona: Hot green tea & welcome (+25 🪙)',
      novvoyxona:
        lang === 'uz'
          ? '🥖 Novvoyxona: Yangi tandir patir hidlari (+25 🪙)'
          : '🥖 Novvoyxona: Fresh tandoor bread stall (+25 🪙)',
      landmark:
        lang === 'uz'
          ? `🏛️ ${district.landmarkUz} (+25 🪙)`
          : `🏛️ ${district.landmarkEn} (+25 🪙)`,
    };
    onToast(labels[stop]);
  };

  const handleCollectItem = (idx: number) => {
    if (collectedItems.includes(idx)) return;
    setCollectedItems((prev) => [...prev, idx]);
    onCoinsDelta(15);
    playSound('coin', muted);
    triggerHaptic('coin');
  };

  const handleAnswer = (idx: number) => {
    if (won) return;
    if (idx === district.correctIdx) {
      finishCurrentStage(
        district.rewardCoins,
        lang === 'uz'
          ? `🍵 ${district.nameUz}: Ko‘k choy va ${district.dishUz} (+${district.rewardCoins} 🪙)!`
          : `🍵 ${district.nameEn}: Green Tea & ${district.dishEn} (+${district.rewardCoins} 🪙)!`
      );
    } else {
      playSound('lose', muted);
      triggerHaptic('hit');
      onToast(copy.answerWrong);
    }
  };

  const districtName = lang === 'uz' ? district.nameUz : district.nameEn;
  const landmarkName = lang === 'uz' ? district.landmarkUz : district.landmarkEn;
  const dishName = lang === 'uz' ? district.dishUz : district.dishEn;
  const descText = lang === 'uz' ? district.descriptionUz : district.descriptionEn;
  const questionText = lang === 'uz' ? district.questionUz : district.questionEn;
  const options = lang === 'uz' ? district.optionsUz : district.optionsEn;
  const factText = lang === 'uz' ? district.factUz : district.factEn;
  const isStageDone = won || completedStages.includes(stageIdx);
  const explorationReady = visitedStops.length >= 2 || routeProgress >= 50 || isStageDone;

  const hasInteractiveMiniGame =
    district.miniGame === 'pottery' ||
    district.miniGame === 'silk' ||
    district.miniGame === 'tandoor';

  const miniGameBtnLabel =
    district.miniGame === 'pottery'
      ? lang === 'uz'
        ? '🏺 Kulolchilik ustaxonasi'
        : '🏺 Rishtan Pottery Wheel'
      : district.miniGame === 'silk'
      ? lang === 'uz'
        ? '🧵 Atlas to‘qish dastgohi'
        : '🧵 Margilan Silk Loom'
      : lang === 'uz'
      ? '🔥 Tandir non/kabob o‘yini'
      : '🔥 Tandoor Baking Game';

  return (
    <div className="w-full max-w-6xl flex flex-col gap-3">
      <HUD
        displayName={displayName}
        gender={gender}
        avatarUrl={avatarUrl}
        stageNumber={stageIdx + 1}
        districtName={districtName}
        season={district.season}
        elapsedSec={elapsedSec}
        coins={coins}
        muted={muted}
        lang={lang}
        onToggleMute={onToggleMute}
        onToggleLang={onToggleLang}
        onOpenPassport={onOpenPassport}
        onOpenMap={onOpenMap}
        onOpenAdmin={onOpenAdmin}
      />

      <div className="bg-gradient-to-b from-slate-900 to-stone-950 border-2 border-amber-500/45 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-4">
        {/* Interactive 3D Landmark Showcase with Seasonal Sky, Weather, Choyxona, Villagers & Cars */}
        <div className="relative">
          <DistrictLandmark3DView
            stageIdx={stageIdx}
            heightClass={isChessFinal ? 'h-48 sm:h-56' : 'h-56 sm:h-72'}
          />
          <div
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.88)' }}
            className="pointer-events-none absolute top-3 left-3 px-3 py-1.5 rounded-xl border border-sky-400/40 text-xs font-bold text-white flex items-center gap-1.5"
          >
            <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>{landmarkName}</span>
            <span className="text-sky-300">
              · {seasonTheme.emoji}{' '}
              {lang === 'uz' ? seasonTheme.labelUz : seasonTheme.labelEn}
            </span>
          </div>
          <div
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.84)' }}
            className="pointer-events-none absolute bottom-3 right-3 px-2.5 py-1 rounded-lg border border-white/15 text-[11px] font-semibold text-sky-200"
          >
            {copy.dragHint}
          </div>
        </div>

        {/* Active District Exploration Bar */}
        <div className="rounded-2xl border border-teal-500/35 bg-slate-950/65 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-extrabold text-teal-300">
              {lang === 'uz'
                ? `🧭 ${districtName} bo‘ylab sayohat · Bekatlar: ${visitedStops.length}/3 · Masalliqlar: ${collectedItems.length}/5`
                : `🧭 Exploring ${districtName} · Stops: ${visitedStops.length}/3 · Collectibles: ${collectedItems.length}/5`}
            </span>
            <div className="flex items-center gap-1.5">
              {hasInteractiveMiniGame && (
                <button
                  type="button"
                  onClick={() => setShowMiniGame(true)}
                  className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] cursor-pointer transition whitespace-nowrap shrink-0 flex items-center gap-1"
                >
                  {district.miniGame === 'tandoor' && <Flame className="w-3.5 h-3.5" />}
                  {miniGameBtnLabel}
                </button>
              )}
              <button
                type="button"
                onClick={handleAdvanceRoute}
                disabled={routeProgress >= 100}
                className="px-3 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:bg-emerald-500/20 disabled:text-emerald-300 text-slate-950 font-black text-[11px] cursor-pointer transition whitespace-nowrap shrink-0"
              >
                {routeProgress >= 100
                  ? lang === 'uz'
                    ? '✓ Yo‘l yakunlandi'
                    : '✓ Route explored'
                  : lang === 'uz'
                  ? '🚲 Oldinga yurish (+10 🪙)'
                  : '🚲 Explore ahead (+10 🪙)'}
              </button>
            </div>
          </div>

          <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              style={{ width: `${routeProgress}%` }}
              className="h-full bg-gradient-to-r from-teal-400 via-sky-400 to-amber-400 transition-all duration-300"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              [
                { id: 'choyxona', icon: '🍵', uz: 'Choyxona bekati', en: 'Choyxona Tea Stop' },
                { id: 'novvoyxona', icon: '🥖', uz: 'Novvoyxona rastasi', en: 'Novvoyxona Stall' },
                { id: 'landmark', icon: '🏛️', uz: 'Asosiy obida', en: 'Main Landmark' },
              ] as const
            ).map((st) => {
              const done = visitedStops.includes(st.id);
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleVisitStop(st.id)}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition ${
                    done
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
                  }`}
                >
                  <span className="truncate">
                    {st.icon} {lang === 'uz' ? st.uz : st.en}
                  </span>
                  {done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                  ) : (
                    <span className="text-[10px] text-amber-300 shrink-0">+25</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {isChessFinal ? (
          <ChessFinal
            lang={lang}
            muted={muted}
            won={won}
            landmarkName={landmarkName}
            descText={descText}
            pieces={pieces}
            selectedId={selectedId}
            chessStatus={chessStatus}
            onSelectPiece={setSelectedId}
            onSetPieces={setPieces}
            onSetStatus={setChessStatus}
            onWin={() =>
              finishCurrentStage(
                district.rewardCoins,
                lang === 'uz'
                  ? `👑 FARG‘ONACHA DEVZIRA OSH SIZNIKI! (+${district.rewardCoins} 🪙)`
                  : `👑 GRAND PRIZE: FERGANA PLOV UNLOCKED! (+${district.rewardCoins} 🪙)`
              )
            }
            onReplay={() => {
              setWon(false);
              setPieces(INITIAL_CHESS_FINAL);
              setSelectedId('wq');
            }}
            onShowGrandPrize={() => setShowHospitality(true)}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 items-start">
            <div className="lg:col-span-2 space-y-3 bg-slate-950/60 border border-slate-800 rounded-2xl p-4">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">
                  {copy.stageLabel} {district.number} / 20
                </div>
                <h2 className="text-2xl font-black text-amber-300 mt-0.5">
                  {districtName}
                </h2>
                <p className="text-xs sm:text-sm text-stone-200 mt-1.5 leading-relaxed">
                  {descText}
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  {lang === 'uz'
                    ? `Yo‘ldagi 5 ta «${dishName}» tangasini yig‘ing`
                    : `Collect 5 ${dishName} trail tokens`}
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {[0, 1, 2, 3, 4].map((idx) => {
                    const got = collectedItems.includes(idx);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleCollectItem(idx)}
                        className={`h-12 rounded-xl border flex flex-col items-center justify-center text-lg cursor-pointer transition ${
                          got
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                            : 'bg-slate-900 hover:bg-amber-400/25 border-amber-400/40'
                        }`}
                      >
                        <span>{got ? '✓' : district.dishEmoji}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="text-xs text-slate-300 leading-relaxed bg-slate-900/70 rounded-xl p-3 border border-slate-800">
                <span className="font-bold text-sky-300">{copy.factLabel}: </span>
                {factText}
              </div>
            </div>

            <div className="lg:col-span-3 space-y-4">
              {!won ? (
                <div className="bg-black/35 border border-amber-400/35 rounded-2xl p-5 space-y-3.5 text-left">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black text-amber-300">
                    <span>
                      📜 {copy.quizLabel} (
                      {isStageDone ? copy.unlockedText : `+${district.rewardCoins} 🪙`})
                    </span>
                    {!explorationReady && (
                      <span className="text-[11px] font-semibold text-sky-300">
                        {lang === 'uz'
                          ? 'Tavsiya: kamida 2 ta bekatni ko‘ring!'
                          : 'Tip: Visit at least 2 cultural stops first!'}
                      </span>
                    )}
                  </div>
                  <p className="text-sm sm:text-base font-bold text-white">
                    {questionText}
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {options.map((opt, idx) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleAnswer(idx)}
                        className="w-full text-left px-4 py-3 rounded-xl bg-slate-800 hover:bg-amber-400 hover:text-slate-950 border border-white/10 text-xs md:text-sm font-bold transition-colors cursor-pointer"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bg-emerald-500/15 border-2 border-emerald-400 rounded-2xl p-5 space-y-3 text-center">
                  <Sparkles className="w-8 h-8 text-amber-300 mx-auto" />
                  <div className="text-xl font-black text-amber-300">
                    {districtName} · {copy.unlockedText}!
                  </div>
                  <p className="text-xs text-emerald-100 tabular-nums">
                    🍵 {copy.teaLabel} + {district.dishEmoji} {dishName} · +
                    {district.rewardCoins} 🪙
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowHospitality(true)}
                      className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-teal-400/40 text-teal-200 text-xs font-bold cursor-pointer"
                    >
                      🍵 {copy.hospitalityTitle}
                    </button>
                    {stageIdx < 19 && (
                      <button
                        type="button"
                        onClick={() => onSelectStage(stageIdx + 1)}
                        className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>
                          {copy.nextStageBtn}:{' '}
                          {DISTRICTS[stageIdx + 1]
                            ? lang === 'uz'
                              ? DISTRICTS[stageIdx + 1].nameUz
                              : DISTRICTS[stageIdx + 1].nameEn
                            : stageNames[stageIdx + 1]}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-1.5">
                {[6, 10, 11, 12, 16, 17, 19].map((idx) => {
                  const d = DISTRICTS[idx];
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onSelectStage(idx)}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        stageIdx === idx
                          ? 'bg-amber-400 text-slate-950 border-amber-200'
                          : 'bg-slate-800 hover:bg-slate-700 text-amber-200 border-white/10'
                      }`}
                    >
                      {d.number}. {lang === 'uz' ? d.nameUz : d.nameEn}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* District-specific modular mini-games */}
      {showMiniGame && district.miniGame === 'pottery' && (
        <PotteryGame
          lang={lang}
          muted={muted}
          onClose={() => setShowMiniGame(false)}
          onComplete={(bonus) => {
            setShowMiniGame(false);
            onCoinsDelta(bonus);
            onToast(
              lang === 'uz'
                ? `🏺 Rishton ko‘zasi tayyorlandi! (+${bonus} 🪙)`
                : `🏺 Rishtan ceramic vase glazed! (+${bonus} 🪙)`
            );
          }}
        />
      )}

      {showMiniGame && district.miniGame === 'silk' && (
        <SilkLoomGame
          lang={lang}
          muted={muted}
          onClose={() => setShowMiniGame(false)}
          onComplete={(bonus) => {
            setShowMiniGame(false);
            onCoinsDelta(bonus);
            onToast(
              lang === 'uz'
                ? `🧵 Marg‘ilon atlas to‘qildi! (+${bonus} 🪙)`
                : `🧵 Margilan Atlas silk woven! (+${bonus} 🪙)`
            );
          }}
        />
      )}

      {showMiniGame && district.miniGame === 'tandoor' && (
        <TandoorGame
          lang={lang}
          muted={muted}
          dishTitleUz={district.dishUz}
          dishTitleEn={district.dishEn}
          onClose={() => setShowMiniGame(false)}
          onComplete={(bonus) => {
            setShowMiniGame(false);
            onCoinsDelta(bonus);
            onToast(
              lang === 'uz'
                ? `🔥 ${district.dishUz} tayyor! (+${bonus} 🪙)`
                : `🔥 ${district.dishEn} baked! (+${bonus} 🪙)`
            );
          }}
        />
      )}

      {showHospitality && (
        <RewardModal
          stageIdx={stageIdx}
          lang={lang}
          muted={muted}
          totalCompleted={new Set([...completedStages, stageIdx]).size}
          onOpenPassport={onOpenPassport}
          onClose={() => setShowHospitality(false)}
          onContinue={() => {
            setShowHospitality(false);
            if (isChessFinal) {
              if (onExitToMenu) onExitToMenu();
              else onOpenMap();
            } else {
              onSelectStage(stageIdx + 1);
            }
          }}
        />
      )}
    </div>
  );
};
