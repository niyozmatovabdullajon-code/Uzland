import { loadPlayer, savePlayer, nextStage } from './game/playerSave';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Zap,
  Camera,
  Volume2,
  VolumeX,
  Sparkles,
  ArrowRight,
  ArrowUp,
  EyeOff,
  RotateCcw,
  MapPin,
  BookOpen,
  Globe,
} from 'lucide-react';
import { Gender, MissionPhase, Outfit, ScreenState } from './game/types';
import {
  DISTRICTS,
  Lang,
  UI_COPY,
  loadPassportProgress,
  savePassportProgress,
} from './data/districtsData';
import { RewardModal } from './components/ui/RewardModal';
import { TouristPassport } from './components/ui/TouristPassport';
import { AdminPanel } from './components/ui/AdminPanel';
import { DistrictMiniTaskBar } from './game/DistrictMiniTaskBar';
import { playSound } from './game/sound';
import Journey from './kokand/Journey';
import { RoyalArcheryModal } from './game/RoyalArcheryModal';

import type { DirectionKey, Nursux3DControls } from './game3d/Nursux3DView';
import type { Stage2Controls, Stage2Phase, Stage2Scoreboard, Stage2Stats, Stage2Target } from './game3d/OqmasjidStage2View';
import type { Stage3Controls, Stage3HudState, Stage3Phase, Stage3Target } from './game3d/YaypanStage3View';
import type { Stage4Controls, Stage4HudState, Stage4Phase, Stage4Target } from './game3d/FurqatStage4View';
import type { Stage6Controls, Stage6HudState, Stage6Phase, Stage6Target } from './game3d/QoqonStage6View';
import type { FerganaQuickStageControls } from './game/FerganaQuickStageView';

import { CHEST_POS, HidingSpot3D, OQSOQOL_POS, PLAYER_START } from './game3d/worldLayout';

const StartMenu3DView = React.lazy(() => import('./game3d/StartMenu3DView').then(m => ({ default: m.StartMenu3DView })));
const Nursux3DView = React.lazy(() => import('./game3d/Nursux3DView').then(m => ({ default: m.Nursux3DView })));
const OqmasjidStage2View = React.lazy(() => import('./game3d/OqmasjidStage2View').then(m => ({ default: m.OqmasjidStage2View })));
const YaypanStage3View = React.lazy(() => import('./game3d/YaypanStage3View').then(m => ({ default: m.YaypanStage3View })));
const FurqatStage4View = React.lazy(() => import('./game3d/FurqatStage4View').then(m => ({ default: m.FurqatStage4View })));
const QoqonStage6View = React.lazy(() => import('./game3d/QoqonStage6View').then(m => ({ default: m.QoqonStage6View })));
const FerganaQuickStageView = React.lazy(() => import('./game/FerganaQuickStageView').then(m => ({ default: m.FerganaQuickStageView })));
const NursuxHomeIntro3D = React.lazy(() => import('./game3d/NursuxHomeIntro3D').then(m => ({ default: m.NursuxHomeIntro3D })));
const DangaraStage7View = React.lazy(() => import('./game3d/DangaraStage7View').then(m => ({ default: m.DangaraStage7View })));
const UchkoprikStage8View = React.lazy(() => import('./game3d/UchkoprikStage8View').then(m => ({ default: m.UchkoprikStage8View })));
const BuyrakStage8Part2View = React.lazy(() => import('./game3d/BuyrakStage8Part2View').then(m => ({ default: m.BuyrakStage8Part2View })));

const FERGANA_STAGES = [
  '1. Nursux qishlog‘i',
  '2. Oqmasjid (Oqmachit)',
  '3. Yaypan (O‘zbekiston)',
  '4. Furqat tumani',
  '5. Beshariq',
  '6. Qo‘qon',
  '7. Dang‘ara',
  '8. Uchko‘prik',
  '9. Buvayda',
  '10. Bag‘dod',
  '11. Rishton',
  '12. So‘x',
  '13. Oltiariq',
  '14. Qo‘shtepa',
  '15. Yozyovon',
  '16. Toshloq',
  '17. Marg‘ilon',
  '18. Quva',
  '19. Quvasoy',
  '20. Farg‘ona shahri',
];

const INITIAL_DIST = Math.round(
  Math.hypot(OQSOQOL_POS.x - PLAYER_START.x, OQSOQOL_POS.z - PLAYER_START.z)
);
const ESCAPE_TOTAL_DIST = Math.round(
  Math.hypot(CHEST_POS.x - OQSOQOL_POS.x, CHEST_POS.z - OQSOQOL_POS.z)
);

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function App() {
  const [saved] = useState(loadPlayer);
  const [saveFailed, setSaveFailed] = useState(false);
  const [screen, setScreen] = useState<ScreenState>('register');
  const [playerName, setPlayerName] = useState(saved.playerName);
  const [gender, setGender] = useState<Gender>(saved.gender);
  const [coins, setCoins] = useState(saved.coins);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [outfit, setOutfit] = useState<Outfit>(saved.outfit);
  const [speedBoosted, setSpeedBoosted] = useState(saved.speedBoosted);
  const [muted, setMuted] = useState(saved.muted);

  const [missionPhase, setMissionPhase] = useState<MissionPhase>('find_oqsoqol');
  const [runKey, setRunKey] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isHidden, setIsHidden] = useState(false);
  const [nearHideSpot, setNearHideSpot] = useState<HidingSpot3D | null>(null);
  const [dashCooldown, setDashCooldown] = useState(0);
  const [distanceLeft, setDistanceLeft] = useState(INITIAL_DIST);
  const [escapeTime, setEscapeTime] = useState(0);
  const [passwordStolen, setPasswordStolen] = useState(false);
  const [whisperReady, setWhisperReady] = useState(false);
  const [showMapModal, setShowMapModal] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [showPassportModal, setShowPassportModal] = useState(false);
  const [hospitalityStageIdx, setHospitalityStageIdx] = useState<number | null>(null);
  const [lang, setLang] = useState<Lang>(() => loadPassportProgress().lang);
  const [adminKeysUnlocked, setAdminKeysUnlocked] = useState(false);
  const [ferganaStageIdx, setFerganaStageIdx] = useState(6);
  const [ferganaCompletedStages, setFerganaCompletedStages] = useState<number[]>(
    () => loadPassportProgress().completedStages
  );

  const [stage2Phase, setStage2Phase] = useState<Stage2Phase>('road');
  const [stage2Target, setStage2Target] = useState<Stage2Target>('road');
  const [stage2TimeLeft, setStage2TimeLeft] = useState(90);
  const [stage2RunKey, setStage2RunKey] = useState(0);
  const [stage2DashCooldown, setStage2DashCooldown] = useState(0);
  const [nearChoyxona, setNearChoyxona] = useState(false);
  const [stage2Stats, setStage2Stats] = useState<Stage2Stats>({
    stamina: 100,
    maxStamina: 100,
    level: 1,
    roadCoins: 0,
    teaBoostSec: 0,
  });
  const [stage2Scoreboard, setStage2Scoreboard] = useState<Stage2Scoreboard>({
    playerScore: 0,
    rivalScores: [0, 0, 0],
    counts: { coins: 0, candies: 0, walnuts: 0, banknotes: 0 },
  });

  const [stage3Phase, setStage3Phase] = useState<Stage3Phase>('village_road');
  const [stage3Target, setStage3Target] = useState<Stage3Target>('village_road');
  const [stage3RunKey, setStage3RunKey] = useState(0);
  const [stage3DashCooldown, setStage3DashCooldown] = useState(0);
  const [stage3Hud, setStage3Hud] = useState<Stage3HudState>({
    roadCoins: 0,
    highwayTimeLeft: 60,
    highwayScore: 0,
    highwayHits: 0,
    pillowTimeLeft: 90,
    playerBalance: 100,
    opponentBalance: 100,
    playerScore: 0,
    knockdowns: 0,
    opponentName: 'Botir',
    currentLandmark: 'Oqmasjid chiqishi',
    nearIceCream: false,
    iceCreamBoostSec: 0,
    counterReady: false,
    trafficLightColor: 'green',
    bikeDistanceLeft: 225,
  });

  const [stage4Phase, setStage4Phase] = useState<Stage4Phase>('tug_intro');
  const [stage4Target, setStage4Target] = useState<Stage4Target>('tug_intro');
  const [stage4RunKey, setStage4RunKey] = useState(0);
  const [stage4DashCooldown, setStage4DashCooldown] = useState(0);
  const [stage4Hud, setStage4Hud] = useState<Stage4HudState>({
    ropeProgress: 0,
    powerMeter: 50,
    tugScore: 0,
    escapeDistanceLeft: 312,
    dogChasing: false,
    dogDistance: 16,
    roadCoins: 0,
    hits: 0,
    health: 100,
    iceCreamBoostSec: 0,
    patirBoostSec: 0,
    currentLandmark: 'Furqat chiqishi',
    examStep: 0,
  });

  const [stage6Phase, setStage6Phase] = useState<Stage6Phase>('highway');
  const [stage6Target, setStage6Target] = useState<Stage6Target>('highway');
  const [stage6RunKey, setStage6RunKey] = useState(0);
  const [stage6DashCooldown, setStage6DashCooldown] = useState(0);
  const [stage6Hud, setStage6Hud] = useState<Stage6HudState>({
    distanceLeft: 414,
    roadCoins: 0,
    currentLandmark: 'Gorskiy yo‘li',
    cheeringKidsCount: 0,
    restedAtSchool: false,
  });
  const [dangaraRouteDone, setDangaraRouteDone] = useState(false);
  const [uchkoprikPart1Done, setUchkoprikPart1Done] = useState(false);
  const [uchkoprikPart2Done, setUchkoprikPart2Done] = useState(false);

  const nursuxControlsRef = useRef<Nursux3DControls | null>(null);
  const stage2ControlsRef = useRef<Stage2Controls | null>(null);
  const stage3ControlsRef = useRef<Stage3Controls | null>(null);
  const stage4ControlsRef = useRef<Stage4Controls | null>(null);
  const stage6ControlsRef = useRef<Stage6Controls | null>(null);
  const ferganaControlsRef = useRef<FerganaQuickStageControls | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onAdminShortcut = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === '0') {
        e.preventDefault();
        setShowAdminModal((v) => !v);
      } else if (e.key === 'Escape') {
        setShowAdminModal(false);
        setShowPassportModal(false);
        setShowMapModal(false);
      }
    };
    window.addEventListener('keydown', onAdminShortcut);
    return () => {
      window.removeEventListener('keydown', onAdminShortcut);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    savePassportProgress({ completedStages: ferganaCompletedStages, lang });
  }, [ferganaCompletedStages, lang]);

  const markStageCompleted = useCallback((idx: number, openCard = true) => {
    setFerganaCompletedStages((prev) => (prev.includes(idx) ? prev : [...prev, idx].sort((a, b) => a - b)));
    if (openCard) setHospitalityStageIdx(idx);
  }, []);

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === 'uz' ? 'en' : 'uz'));
  }, []);

  const copy = UI_COPY[lang];

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 3200);
  }, []);

  const resetRunState = useCallback(() => {
    setRunKey((k) => k + 1);
    setMissionPhase('find_oqsoqol');
    setIsHidden(false);
    setNearHideSpot(null);
    setDashCooldown(0);
    setWhisperReady(false);
    setDistanceLeft(INITIAL_DIST);
    setEscapeTime(0);
    setPasswordStolen(false);
  }, []);

  const handleIntroComplete = useCallback(() => {
    setScreen('register');
  }, []);

  const handleCoinsDelta = useCallback((delta: number) => {
    setCoins((c) => c + delta);
  }, []);

  const handlePasswordStolen = useCallback(() => {
    setPasswordStolen(true);
    setEscapeTime(0);
    setDistanceLeft(ESCAPE_TOTAL_DIST);
    setMissionPhase('riddle');
    showToast('Parolni tortib olishdi! Tezlanish (Shift) va Yashirinish (H) dan foydalaning!');
  }, [showToast]);

  const handleVictory = useCallback(() => {
    setScreen('treasure');
    markStageCompleted(0, true);
  }, [markStageCompleted]);

  useEffect(() => {
    if (screen === 'stage2' && stage2Phase === 'finished') {
      markStageCompleted(1, true);
    }
  }, [screen, stage2Phase, markStageCompleted]);

  useEffect(() => {
    if (screen === 'stage3' && stage3Phase === 'finished') {
      markStageCompleted(2, true);
    }
  }, [screen, stage3Phase, markStageCompleted]);

  useEffect(() => {
    if (screen === 'stage4' && stage4Phase === 'finished') {
      markStageCompleted(3, false);
      markStageCompleted(4, true);
    }
  }, [screen, stage4Phase, markStageCompleted]);

  useEffect(() => {
    if (screen === 'stage6' && stage6Phase === 'finished') {
      markStageCompleted(5, true);
    }
  }, [screen, stage6Phase, markStageCompleted]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarUrl(URL.createObjectURL(file));
      playSound('coin', muted);
      showToast('Ajoyib! Sizning rasmingiz 3D do‘ppili qahramonga o‘rnatildi!');
    }
  };

  const setDpadHold = (dir: DirectionKey, active: boolean) => {
    nursuxControlsRef.current?.setDirection(dir, active);
  };

  const startStage2 = useCallback((target: Stage2Target = 'road') => {
    setStage2Target(target);
    setStage2Phase(target === 'sochqi' ? 'sochqi' : 'road');
    setStage2TimeLeft(90);
    setStage2DashCooldown(0);
    setNearChoyxona(false);
    setStage2Stats({
      stamina: 100,
      maxStamina: 100,
      level: 1,
      roadCoins: 0,
      teaBoostSec: 0,
    });
    setStage2Scoreboard({
      playerScore: 0,
      rivalScores: [0, 0, 0],
      counts: { coins: 0, candies: 0, walnuts: 0, banknotes: 0 },
    });
    setStage2RunKey((k) => k + 1);
    setScreen('stage2');
  }, []);

  const setStage2DpadHold = (dir: DirectionKey, active: boolean) => {
    stage2ControlsRef.current?.setDirection(dir, active);
  };

  const startStage3 = useCallback((target: Stage3Target = 'village_road') => {
    setStage3Target(target);
    setStage3Phase(target);
    setStage3DashCooldown(0);
    setStage3Hud({
      roadCoins: 0,
      highwayTimeLeft: 60,
      highwayScore: 0,
      highwayHits: 0,
      pillowTimeLeft: 120,
      playerBalance: 100,
      opponentBalance: 100,
      playerScore: 0,
      knockdowns: 0,
      opponentName: 'Botir',
      currentLandmark:
        target === 'bicycle_furqat'
          ? 'Bog‘dan chiqish · Furqat yo‘li'
          : target === 'park_explore'
          ? 'Yaypan Markaziy Bog‘i'
          : 'Oqmasjid chiqishi',
      nearIceCream: false,
      iceCreamBoostSec: 0,
      counterReady: false,
      trafficLightColor: 'green',
      bikeDistanceLeft: 225,
    });
    setStage3RunKey((k) => k + 1);
    setScreen('stage3');
  }, []);

  const setStage3DpadHold = (dir: DirectionKey, active: boolean) => {
    stage3ControlsRef.current?.setDirection(dir, active);
  };

  const startStage4 = useCallback((target: Stage4Target = 'tug_intro') => {
    setStage4Target(target);
    setStage4Phase(target);
    setStage4DashCooldown(0);
    setStage4Hud({
      ropeProgress: 0,
      powerMeter: 50,
      tugScore: 0,
      escapeDistanceLeft: 608,
      dogChasing: false,
      dogDistance: 16,
      roadCoins: 0,
      hits: 0,
      health: 100,
      iceCreamBoostSec: 0,
      patirBoostSec: 0,
      currentLandmark:
        target === 'beshariq_escape'
          ? 'Tomosha mahallasi yo‘li'
          : target === 'beshariq_park'
          ? 'Beshariq Bog‘i'
          : 'Furqat chiqishi',
      examStep: 0,
    });
    setStage4RunKey((k) => k + 1);
    setScreen('stage4');
  }, []);

  const setStage4DpadHold = (dir: DirectionKey, active: boolean) => {
    stage4ControlsRef.current?.setDirection(dir, active);
  };

  const startStage6 = useCallback((target: Stage6Target = 'highway') => {
    setStage6Target(target);
    setStage6Phase(target === 'qoqon_city' ? 'qoqon_city' : 'highway');
    setStage6DashCooldown(0);
    setStage6Hud({
      distanceLeft: target === 'qoqon_city' ? 174 : target === 'bekobod_school' ? 236 : 414,
      roadCoins: 0,
      currentLandmark:
        target === 'qoqon_city'
          ? '6. Qo‘qon shahri'
          : target === 'bekobod_school'
          ? 'Bekobod · Ixtisoslashgan maktab'
          : 'Gorskiy yo‘li',
      cheeringKidsCount: target === 'qoqon_city' ? 4 : 0,
      restedAtSchool: target === 'qoqon_city',
    });
    setStage6RunKey((k) => k + 1);
    setScreen('stage6');
  }, []);

  const setStage6DpadHold = (dir: DirectionKey, active: boolean) => {
    stage6ControlsRef.current?.setDirection(dir, active);
  };

  const startFerganaStage = useCallback((idx: number) => {
    const clamped = Math.max(6, Math.min(19, idx));
    if (clamped === 6) setDangaraRouteDone(false);
    if (clamped === 7) {
      setUchkoprikPart1Done(false);
      setUchkoprikPart2Done(false);
    }
    setFerganaStageIdx(clamped);
    setScreen('stage_fergana');
  }, []);

  const resumeIndex = nextStage(ferganaCompletedStages, DISTRICTS.length);
  const destination = DISTRICTS[resumeIndex];
  const enterStage = (idx: number) => {
    if (idx === 0) {
      resetRunState();
      setScreen('gate');
    } else if (idx === 1) startStage2('road');
    else if (idx === 2) startStage3('village_road');
    else if (idx === 3) startStage4('tug_intro');
    else if (idx === 4) startStage4('beshariq_escape');
    else if (idx === 5) startStage6('highway');
    else startFerganaStage(idx);
  };

  useEffect(() => {
    setSaveFailed(!savePlayer({ playerName, gender, coins, outfit, speedBoosted, muted }));
  }, [playerName, gender, coins, outfit, speedBoosted, muted]);

  const handleAdminUnlockAll = useCallback(() => {
    setAdminKeysUnlocked(true);
    setOutfit('chopon');
    setSpeedBoosted(true);
    setFerganaCompletedStages((prev) => {
      const all = new Set(prev);
      for (let i = 0; i < 19; i++) all.add(i);
      return Array.from(all);
    });
    playSound('win', muted);
    showToast('🚲🔑 Velosiped, Zardo‘zi Chopon, Turbo Krossovka va Barcha Kalitlar ochildi!');
  }, [muted, showToast]);

  const handleAdminCompleteCurrent = useCallback(() => {
    setShowAdminModal(false);
    if (screen === 'game') {
      if (nursuxControlsRef.current?.adminComplete) {
        nursuxControlsRef.current.adminComplete();
      } else {
        setCoins((c) => c + 150);
        setScreen('treasure');
      }
      return;
    }
    if (screen === 'stage2') {
      stage2ControlsRef.current?.adminComplete();
      return;
    }
    if (screen === 'stage3') {
      stage3ControlsRef.current?.adminComplete();
      return;
    }
    if (screen === 'stage4') {
      stage4ControlsRef.current?.adminComplete();
      return;
    }
    if (screen === 'stage6') {
      stage6ControlsRef.current?.adminComplete();
      return;
    }
    if (screen === 'stage_fergana') {
      ferganaControlsRef.current?.adminComplete();
      return;
    }
    if (screen === 'treasure') {
      startStage2('road');
      return;
    }
    setCoins((c) => c + 150);
    setScreen('treasure');
    showToast('⚡ Admin: 1-bosqich xazinasiga o‘tildi (+150 🪙)!');
  }, [screen, showToast, startStage2]);

  const displayName = playerName.trim() || 'Abdulla';
  const escapeProgressPct =
    missionPhase === 'parol_chase'
      ? Math.max(0, Math.min(100, Math.round(((ESCAPE_TOTAL_DIST - distanceLeft) / ESCAPE_TOTAL_DIST) * 100)))
      : 0;

  return (
    <div className="min-h-screen bg-slate-950 text-white select-none flex flex-col items-center justify-center p-2 md:p-4">
      {toastMessage && (
        <div className="fixed top-4 z-50 bg-amber-400 text-slate-950 text-xs md:text-sm font-extrabold px-4 py-2 rounded-xl shadow-xl border border-amber-200">
          {toastMessage}
        </div>
      )}

      {(screen === 'intro' || screen === 'register' || screen === 'gate' || screen === 'treasure') && (
        <div className="fixed top-[max(16px,env(safe-area-inset-top))] right-[max(12px,env(safe-area-inset-right))] z-40 flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setShowPassportModal(true)}
            className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-teal-950/90 hover:bg-teal-900 border border-teal-400/50 text-teal-200 text-xs font-bold shadow-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{copy.passportBtn}</span>
            <span className="tabular-nums text-[11px] text-teal-300">
              {ferganaCompletedStages.length}/20
            </span>
          </button>
          <button
            type="button"
            onClick={toggleLang}
            className="px-2.5 py-1.5 rounded-xl bg-sky-950/90 hover:bg-sky-900 border border-sky-400/50 text-sky-200 text-xs font-black shadow-lg flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            title="UZ / EN"
          >
            <Globe className="w-3.5 h-3.5" />
            {copy.langToggle}
          </button>
          <button
            type="button"
            onClick={() => setShowAdminModal(true)}
            className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-400/50 text-amber-300 text-xs font-black shadow-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            ⚙️ {copy.adminBtn}
          </button>
        </div>
      )}

      {((screen === 'stage6' && stage6Phase === 'qoqon_city')) && (
        <Journey key={screen} city={screen === 'stage6'} lang={lang} muted={muted}
          girl={gender === 'girl'} chopon={outfit === 'chopon'}
          toggle={() => setMuted(m => !m)} register={handleIntroComplete}
          archery={() => setStage6Phase('archery')} />
      )}
      {screen === 'stage6' && stage6Phase === 'archery' && (
        <RoyalArcheryModal lang={lang} muted={muted} onPass={() => {
          setStage6Phase('finished');
          handleCoinsDelta(300);
          playSound('win', muted);
        }} />
      )}

      {/* 2. LIVE 3D START SCREEN & GLASSMORPHISM CHARACTER CREATOR */}
      {screen === 'register' && (
        <div className="fixed inset-0 z-10 overflow-hidden">
          <StartMenu3DView
            gender={gender}
            outfit={outfit}
            speedBoosted={speedBoosted}
            avatarUrl={avatarUrl}
          />

          {/* Bottom-left subtle camera drag hint */}
          <div className="pointer-events-none hidden lg:flex fixed bottom-5 left-6 z-20 items-center gap-2 rounded-xl bg-slate-950/65 border border-white/20 px-4 py-2 text-xs font-semibold text-sky-100 shadow-lg">
            <span>Qahramonni aylantirish uchun ekranni suring</span>
          </div>

          {/* Right-side sleek translucent glassmorphism registration panel */}
          <div className="pointer-events-none absolute inset-0 z-20 flex items-end lg:items-center justify-center lg:justify-end p-3 sm:p-6 lg:pr-12">
            <div
              style={{ backgroundColor: 'rgba(15, 23, 42, 0.72)' }}
              className="pointer-events-auto w-full max-w-md max-h-[60dvh] lg:max-h-[88dvh] overflow-y-auto rounded-3xl border border-white/25 p-4 sm:p-6 space-y-3 shadow-2xl"
            >
              <div className="space-y-1">
                <p className="text-xs font-bold text-amber-300 tracking-wide">
                  {copy.tagline}
                </p>
                <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">{copy.brand}</h1>
                <p className="hidden lg:block text-xs text-slate-200/90 leading-relaxed">
                  {lang === 'uz'
                    ? 'Ismingizni kiriting. Surat yuklasangiz, u qahramon ko‘krak nishonida ko‘rinadi.'
                    : 'Enter your name. Your optional photo appears on your traveler’s badge.'}
                </p>
              </div>

              <div
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.08)' }}
                className="flex items-center gap-4 border border-white/15 rounded-2xl p-3.5"
              >
                <div className="relative w-16 h-16 rounded-2xl bg-sky-950/80 border-2 border-amber-400 overflow-hidden flex items-center justify-center shrink-0">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Qahramon"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-3xl">{gender === 'boy' ? '👦' : '👧'}</span>
                  )}
                </div>
                <div className="text-left space-y-1.5 min-w-0">
                  <div className="text-sm font-bold text-amber-300 truncate">
                    {lang === 'uz' ? 'Suratli nishon · ixtiyoriy' : 'Photo badge · optional'}
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold transition-colors whitespace-nowrap">
                    <Camera className="w-3.5 h-3.5" /> Rasm yuklash
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  </label>
                </div>
              </div>

              <input
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Ismingiz (Masalan: Abdulla)"
                style={{ backgroundColor: 'rgba(2, 6, 23, 0.62)' }}
                className="w-full px-4 py-3 rounded-xl border border-white/20 text-white placeholder:text-slate-300/70 focus:outline-none focus:border-amber-400 text-sm font-medium"
              />

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setGender('boy')}
                  className={`p-3 rounded-xl border font-bold text-sm transition-colors whitespace-nowrap ${
                    gender === 'boy'
                      ? 'bg-sky-500/35 border-sky-300 text-white'
                      : 'bg-black/30 border-white/15 text-slate-200 hover:border-white/35'
                  }`}
                >
                  👦 O‘g‘il bola
                </button>
                <button
                  onClick={() => setGender('girl')}
                  className={`p-3 rounded-xl border font-bold text-sm transition-colors whitespace-nowrap ${
                    gender === 'girl'
                      ? 'bg-pink-500/35 border-pink-300 text-white'
                      : 'bg-black/30 border-white/15 text-slate-200 hover:border-white/35'
                  }`}
                >
                  👧 Qiz bola
                </button>
              </div>

              {saveFailed && <p role="status" className="text-amber-200">
                {lang === 'uz' ? 'Bu qurilmada profil saqlanmadi.' : 'Could not save your profile on this device.'}
              </p>}
              {ferganaCompletedStages.length > 0 && (
                <button
                  className="w-full rounded-2xl border border-teal-300/50 bg-teal-950/90 p-4 text-left text-white hover:bg-teal-900"
                  onClick={() => {
                    if (!destination) return setShowPassportModal(true);
                    if (!playerName.trim()) setPlayerName('Abdulla');
                    enterStage(resumeIndex);
                  }}
                >
                  <span className="flex justify-between text-sm text-teal-200">
                    <span>{lang === 'uz' ? 'Sayohat' : 'Journey'} · {ferganaCompletedStages.length}/{DISTRICTS.length}</span>
                    <span>🪙 {coins}</span>
                  </span>
                  <span className="my-2 block h-1.5 overflow-hidden rounded-full bg-white/15">
                    <span className="block h-full bg-teal-300" style={{ width: (100 * ferganaCompletedStages.length / DISTRICTS.length) + '%' }} />
                  </span>
                  <span className="font-bold">
                    {destination
                      ? (lang === 'uz' ? 'Davom etish · ' + destination.nameUz : 'Continue · ' + destination.nameEn)
                      : (lang === 'uz' ? 'Turist pasportini ochish' : 'Open tourist passport')} →
                  </span>
                </button>
              )}
              <button
                onClick={() => {
                  if (!playerName.trim()) setPlayerName('Abdulla');
                  resetRunState();
                  setScreen('gate');
                }}
                className="w-full py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black flex items-center justify-center gap-2 transition-colors shadow-lg"
              >
                {lang === 'uz' ? 'Sayohatni boshlash' : 'Start journey'} <ArrowRight className="w-5 h-5" />
              </button>

            </div>
          </div>
        </div>
      )}

      {/* 3. STAGE 1 CINEMATIC INTRO: UZBEK HOME INTERIOR, BUVIJON'S BLESSING & AUTO-OPENING DARVOZA */}
      {screen === 'gate' && (
        <NursuxHomeIntro3D
          displayName={displayName}
          gender={gender}
          outfit={outfit}
          muted={muted}
          lang={lang}
          onExitGate={() => {
            resetRunState();
            setScreen('game');
          }}
        />
      )}

      {/* 4. TRUE 3D WEBGL ACTION GAME */}
      {screen === 'game' && (
        <div className="w-full max-w-6xl flex flex-col gap-2">
          {/* Compact Top Status Bar (outside WebGL viewport) */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-amber-500/35 px-4 py-2 rounded-2xl">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400 overflow-hidden flex items-center justify-center shrink-0">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="avatar"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-lg">{gender === 'boy' ? '👦' : '👧'}</span>
                )}
              </div>
              <div className="text-xs md:text-sm font-bold text-amber-300 truncate max-w-[65vw]">
                {displayName} · 1/20 {lang === 'uz' ? 'Nursux' : 'Nursukh'}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-3">
              {missionPhase === 'find_oqsoqol' && (
                <span className="text-xs font-bold text-amber-200 tabular-nums whitespace-nowrap">
                  Oqsoqolgacha: {distanceLeft}m
                </span>
              )}
              {missionPhase === 'parol_chase' && (
                <div className="flex items-center gap-2.5 bg-slate-950/90 border border-cyan-500/40 px-2.5 py-1 rounded-xl">
                  <span className="text-[11px] font-extrabold text-amber-300 tabular-nums whitespace-nowrap">
                    ⏱️ {formatSec(escapeTime)}
                  </span>
                  <div className="w-20 md:w-28 h-2 bg-slate-800 rounded-full overflow-hidden border border-white/10">
                    <div
                      style={{ width: `${escapeProgressPct}%` }}
                      className="h-full bg-gradient-to-r from-amber-400 to-cyan-400 transition-all duration-200"
                    />
                  </div>
                  <span className="text-[11px] font-bold text-cyan-300 tabular-nums whitespace-nowrap">
                    {distanceLeft}m ({escapeProgressPct}%)
                  </span>
                </div>
              )}
              <span className="text-xs md:text-sm font-extrabold text-amber-300 tabular-nums whitespace-nowrap">
                🪙 {coins}
              </span>
              <button
                type="button"
                onClick={() => setShowPassportModal(true)}
                className="px-2.5 py-1.5 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/50 text-teal-200 text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" /><span className="sr-only sm:not-sr-only">{copy.passportBtn}</span>
              </button>
              <button
                type="button"
                onClick={toggleLang}
                className="px-2 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 text-xs font-extrabold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" /> {copy.langToggle}
              </button>
              <button
                onClick={() => setShowAdminModal(true)}
                className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
              >
                ⚙️ <span className="sr-only sm:not-sr-only">{copy.adminBtn}</span>
              </button>
              <button
                onClick={() => setShowMapModal(true)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MapPin className="w-4 h-4 text-amber-400" /><span className="sr-only sm:not-sr-only">{copy.mapBtn}</span>
              </button>
              <button
                onClick={() => setMuted(!muted)}
                aria-label="Ovoz"
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Live Objective Strip */}
          <div className="bg-sky-950/90 border border-sky-500/40 px-4 py-1.5 rounded-xl text-xs md:text-sm flex items-center justify-between gap-2">
            {missionPhase === 'find_oqsoqol' && (
              <span>
                {lang==='uz' ? 'Oltin o‘q bo‘ylab oqsoqolning oldiga boring.' : 'Follow the golden arrow to the elder.'}
              </span>
            )}
            {missionPhase === 'whisper_cutscene' && (
              <span className="text-amber-300 font-bold">
                🤫 Oqsoqol qulog‘ingizga maxfiy parolni shivirlamoqda...
              </span>
            )}
            {missionPhase === 'riddle' && (
              <span className="text-amber-300 font-bold">
                👴 Parolni olish uchun maqolni davom ettiring!
              </span>
            )}
            {missionPhase === 'parol_chase' && (
              <span className="text-amber-300 font-bold">
                🏃 PAROL: «OLTIN O‘RIK» — Pichan/tut/burchakda yashirinib Xazinaga qoching!
              </span>
            )}
            <div className="flex items-center gap-2 shrink-0">
              {isHidden ? (
                <span className="text-emerald-400 font-bold">🌾 Yashirindingiz!</span>
              ) : nearHideSpot ? (
                <span className="text-emerald-300 font-semibold">
                  {nearHideSpot.kind === 'haystack'
                    ? '🌾 Pichan g‘arami (H)'
                    : nearHideSpot.kind === 'tree'
                    ? '🌳 Tut daraxti (H)'
                    : '🧱 Devor burchagi (H)'}
                </span>
              ) : null}
            </div>
          </div>

          {/* True 3D Three.js Viewport */}
          <div className="relative w-full h-[clamp(285px,calc(100dvh-326px),620px)] sm:h-[58vh] sm:min-h-[360px] max-h-[620px] rounded-2xl overflow-hidden border-2 border-amber-500/50 bg-slate-900 shadow-2xl">
            <Nursux3DView
              gender={gender}
              outfit={outfit}
              speedBoosted={speedBoosted}
              avatarUrl={avatarUrl}
              muted={muted}
              missionPhase={missionPhase}
              runKey={runKey}
              controlsRef={nursuxControlsRef}
              onPhaseChange={setMissionPhase}
              onWhisperReady={setWhisperReady}
              onCoinsDelta={handleCoinsDelta}
              onToast={showToast}
              onDistanceChange={setDistanceLeft}
              onEscapeTimeChange={setEscapeTime}
              onPasswordStolen={handlePasswordStolen}
              onHideStateChange={setIsHidden}
              onNearHideChange={setNearHideSpot}
              onDashCooldownChange={setDashCooldown}
              onVictory={handleVictory}
            />

            {missionPhase === 'whisper_cutscene' && whisperReady && (
              <div className="absolute bottom-5 inset-x-0 z-20 flex justify-center px-4">
                <button
                  onClick={() => {
                    playSound('alert', muted);
                    setMissionPhase('riddle');
                  }}
                  className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm shadow-xl transition-transform active:scale-95"
                >
                  Parolni eslab qoldim! →
                </button>
              </div>
            )}

            {missionPhase === 'riddle' && (
              <div
                style={{ backgroundColor: 'rgba(2, 6, 23, 0.78)' }}
                className="absolute inset-0 z-20 flex items-center justify-center p-4"
              >
                <div
                  style={{ backgroundColor: 'rgba(15, 23, 42, 0.96)' }}
                  className="border-2 border-amber-400 rounded-2xl p-5 max-w-sm w-full text-center space-y-3 shadow-2xl"
                >
                  <div className="text-3xl">👴</div>
                  {passwordStolen && (
                    <div className="px-3 py-1.5 rounded-xl bg-rose-500/20 border border-rose-400/60 text-xs font-extrabold text-rose-200">
                      ⚠️ Raqiblar parolni tortib olishdi! Tezlanish (Shift) va Yashirinish (H) dan
                      foydalaning!
                    </div>
                  )}
                  <div className="text-xs font-bold text-cyan-300">
                    PAROL: «OLTIN O‘RIK» OLISH UCHUN:
                  </div>
                  <p className="text-sm text-stone-100">
                    Maqolni davom ettiring:{' '}
                    <b className="text-amber-300">“Mehnat, mehnatning tagi — ...”</b>
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {['Rohat', 'Boylik', 'O‘yin', 'Uyqu'].map((ans) => (
                      <button
                        key={ans}
                        onClick={() => {
                          if (ans === 'Rohat') {
                            playSound('coin', muted);
                            playSound('shout', muted);
                            setPasswordStolen(false);
                            setEscapeTime(0);
                            setMissionPhase('parol_chase');
                            showToast(
                              'Parol olindi: «OLTIN O‘RIK»! 60 soniyalik qochish boshlandi — pichan va tutlarda yashirining!'
                            );
                          } else {
                            playSound('lose', muted);
                            showToast('Xato! Qaytadan urining.');
                          }
                        }}
                        className="py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-400 hover:text-slate-950 border border-amber-400/50 text-xs font-extrabold transition-colors"
                      >
                        {ans}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Unified Bottom Control Dock (3D Movement + Camera + Actions) */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-white/10 px-3 py-2 rounded-2xl">
            <div className="grid grid-cols-[repeat(4,1fr)_1.25fr] w-full sm:flex sm:w-auto gap-1.5 touch-none select-none">
              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setDpadHold('left', true);
                }}
                onPointerUp={() => setDpadHold('left', false)}
                onPointerLeave={() => setDpadHold('left', false)}
                onPointerCancel={() => setDpadHold('left', false)}
                className="w-full sm:w-11 h-11 rounded-xl bg-slate-800 active:bg-amber-400 active:text-slate-950 font-black text-base flex items-center justify-center border border-white/15 touch-none select-none"
              >
                ◀
              </button>
              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setDpadHold('up', true);
                }}
                onPointerUp={() => setDpadHold('up', false)}
                onPointerLeave={() => setDpadHold('up', false)}
                onPointerCancel={() => setDpadHold('up', false)}
                className="w-full sm:w-11 h-11 rounded-xl bg-slate-800 active:bg-amber-400 active:text-slate-950 font-black text-base flex items-center justify-center border border-white/15 touch-none select-none"
              >
                ▲
              </button>
              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setDpadHold('down', true);
                }}
                onPointerUp={() => setDpadHold('down', false)}
                onPointerLeave={() => setDpadHold('down', false)}
                onPointerCancel={() => setDpadHold('down', false)}
                className="px-1 sm:px-3.5 h-11 rounded-xl bg-rose-950/90 hover:bg-rose-900 active:bg-rose-400 active:text-slate-950 text-rose-100 font-black text-xs sm:text-sm flex items-center justify-center gap-1 border border-rose-400/50 touch-none select-none whitespace-nowrap"
              >
                ▼ <span className="sr-only sm:not-sr-only">{lang === 'uz' ? 'Orqaga / Tormoz' : 'Brake / Reverse'}</span>
              </button>
              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setDpadHold('right', true);
                }}
                onPointerUp={() => setDpadHold('right', false)}
                onPointerLeave={() => setDpadHold('right', false)}
                onPointerCancel={() => setDpadHold('right', false)}
                className="w-full sm:w-11 h-11 rounded-xl bg-slate-800 active:bg-amber-400 active:text-slate-950 font-black text-base flex items-center justify-center border border-white/15 touch-none select-none"
              >
                ▶
              </button>
              <button
                onClick={() => nursuxControlsRef.current?.toggleHide()}
                className={`justify-center px-1 sm:px-3 h-11 rounded-xl font-extrabold text-xs flex items-center gap-1.5 border transition-colors ${
                  isHidden
                    ? 'bg-emerald-400 text-slate-950 border-emerald-200 shadow-lg'
                    : nearHideSpot
                    ? 'bg-emerald-600 border-emerald-300 text-white'
                    : 'bg-slate-800 border-white/15 text-emerald-200'
                }`}
              >
                <EyeOff className="w-4 h-4" /> <span className="sr-only sm:not-sr-only">{isHidden ? 'CHIQISH' : 'YASHIRINISH (H)'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 w-full sm:flex sm:w-auto items-center gap-2 touch-none">
              <button
                onPointerDown={() => nursuxControlsRef.current?.jump()}
                className="justify-center px-2 sm:px-4 h-11 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg"
              >
                <ArrowUp className="w-4 h-4" /> {lang==='uz'?'Sakrash':'Jump'}
              </button>
              <button
                onClick={() => nursuxControlsRef.current?.dash()}
                disabled={dashCooldown > 0}
                className="justify-center px-2 sm:px-4 h-11 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 disabled:opacity-40 font-black text-xs flex items-center gap-1.5 shadow-lg"
              >
                <Zap className="w-4 h-4" />{' '}
                {dashCooldown > 0 ? `${dashCooldown}s` : (lang==='uz'?'Tezlanish':'Dash')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. TREASURE CHEST & SELFIE CUSTOMIZATION */}
      {screen === 'treasure' && (
        <div className="w-full max-w-lg bg-gradient-to-b from-slate-900 to-stone-900 border-2 border-amber-400 rounded-3xl p-6 text-center space-y-5 shadow-2xl">
          <Sparkles className="w-11 h-11 text-amber-400 mx-auto" />
          <div>
            <h2 className="text-2xl md:text-3xl font-black text-amber-300">
              NURSUX XAZINASI OCHILDI!
            </h2>
            <p className="text-xs text-emerald-300 font-bold mt-1">
              +150 oltin tanga qo‘shildi · Jami: {coins} 🪙
            </p>
          </div>

          <div className="flex flex-col items-center gap-2.5 bg-black/30 rounded-2xl p-4 border border-amber-400/20">
            <div className="w-24 h-24 rounded-full border-2 border-amber-400 overflow-hidden flex items-center justify-center bg-sky-950">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt="selfie"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-4xl">{gender === 'boy' ? '👦' : '👧'}</span>
              )}
            </div>
            <label className="cursor-pointer px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-xs font-bold flex items-center gap-1.5 transition-colors">
              <Camera className="w-4 h-4" /> O‘z rasmingizni 3D qahramonga qo‘yish
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <button
              onClick={() => {
                if (outfit === 'chopon') {
                  showToast('Zardo‘zi chopon allaqachon kiyilgan!');
                  return;
                }
                if (coins >= 100) {
                  setCoins((c) => c - 100);
                  setOutfit('chopon');
                  playSound('coin', muted);
                  showToast('Zardo‘zi chopon kiyildi!');
                } else {
                  showToast('Yetarli tanga yo‘q (100 🪙 kerak)');
                }
              }}
              className={`p-3 rounded-xl border font-bold transition-colors ${
                outfit === 'chopon'
                  ? 'bg-purple-600/30 border-amber-400 text-amber-200'
                  : 'bg-white/5 hover:bg-white/10 border-amber-400/30'
              }`}
            >
              👘 Zardo‘zi Chopon {outfit === 'chopon' ? '✓' : '(100 🪙)'}
            </button>
            <button
              onClick={() => {
                if (speedBoosted) {
                  showToast('Turbo krossovka allaqachon kiyingan!');
                  return;
                }
                if (coins >= 80) {
                  setCoins((c) => c - 80);
                  setSpeedBoosted(true);
                  playSound('coin', muted);
                  showToast('Turbo krossovka kiyildi! Tezlik oshdi!');
                } else {
                  showToast('Yetarli tanga yo‘q (80 🪙 kerak)');
                }
              }}
              className={`p-3 rounded-xl border font-bold transition-colors ${
                speedBoosted
                  ? 'bg-cyan-600/30 border-cyan-400 text-cyan-200'
                  : 'bg-white/5 hover:bg-white/10 border-sky-400/30'
              }`}
            >
              👟 Turbo Krossovka {speedBoosted ? '✓' : '(80 🪙)'}
            </button>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/50 text-xs text-left leading-relaxed">
            <b>📜 Keyingi manzil: Oqmasjid (Oqmachit) qishlog‘i!</b> Nursuxdan chapga burilib
            Islom qishlog‘i orqali Oqmasjid darvozasiga yo‘l oling — u yerda 90 soniyalik to‘yda
            sochqi terish bellashuvi sizni kutmoqda!
          </div>

          <button
            onClick={() => startStage2()}
            className="w-full py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-xl transition-colors"
          >
            2-Bosqich: Oqmasjidga yo‘l olish <ArrowRight className="w-4 h-4" />
          </button>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => {
                resetRunState();
                setScreen('game');
              }}
              className="py-3 rounded-xl bg-white/10 hover:bg-white/20 font-bold text-xs flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" /> Qayta yugurish
            </button>
            <button
              onClick={() => setShowMapModal(true)}
              className="py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs"
            >
              20 Bosqich Xaritasi →
            </button>
          </div>
        </div>
      )}

      {/* 6. STAGE 2: INTERACTIVE 3D OPEN ROAD -> CHOYXONA -> OQMASJID WEDDING & 90S SOCHQI */}
      {screen === 'stage2' && (
        <div className="w-full max-w-6xl flex flex-col gap-2">
          {/* Compact Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-amber-500/35 px-4 py-2 rounded-2xl">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400 overflow-hidden flex items-center justify-center shrink-0">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="avatar"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-lg">{gender === 'boy' ? '👦' : '👧'}</span>
                )}
              </div>
              <div className="text-xs md:text-sm font-bold text-amber-300 whitespace-nowrap">
                UZLAND 3D · {displayName} · 2/20 Oqmasjid
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Stamina & Level Stat Pill */}
              <div className="flex items-center gap-2 bg-slate-950/90 border border-emerald-500/40 px-2.5 py-1 rounded-xl">
                <span className="text-[11px] font-extrabold text-amber-300 whitespace-nowrap">
                  ⭐ Daraja {stage2Stats.level}
                </span>
                <div className="w-16 md:w-20 h-2 bg-slate-800 rounded-full overflow-hidden border border-white/10">
                  <div
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(100, Math.round((stage2Stats.stamina / stage2Stats.maxStamina) * 100))
                      )}%`,
                    }}
                    className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-150"
                  />
                </div>
                <span className="text-[11px] font-bold text-emerald-300 tabular-nums whitespace-nowrap">
                  {stage2Stats.stamina}/{stage2Stats.maxStamina}
                </span>
              </div>

              {(stage2Phase === 'sochqi' || stage2Phase === 'finished') && (
                <div className="flex items-center gap-2 bg-slate-950/90 border border-amber-400/40 px-2.5 py-1 rounded-xl">
                  <span className="text-xs font-extrabold text-amber-300 tabular-nums whitespace-nowrap">
                    ⏱️ {formatSec(stage2TimeLeft)}
                  </span>
                  <span className="text-xs font-extrabold text-emerald-300 tabular-nums whitespace-nowrap">
                    🏆 {stage2Scoreboard.playerScore} ball
                  </span>
                </div>
              )}

              <span className="text-xs md:text-sm font-extrabold text-amber-300 tabular-nums whitespace-nowrap">
                🪙 {coins}
              </span>
              <button
                type="button"
                onClick={() => setShowPassportModal(true)}
                className="px-2.5 py-1.5 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/50 text-teal-200 text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" /> {copy.passportBtn}
              </button>
              <button
                type="button"
                onClick={toggleLang}
                className="px-2 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 text-xs font-extrabold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" /> {copy.langToggle}
              </button>
              <button
                onClick={() => setShowAdminModal(true)}
                className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
              >
                ⚙️ {copy.adminBtn}
              </button>
              <button
                onClick={() => setShowMapModal(true)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-amber-400" /> {copy.mapBtn}
              </button>
              <button
                onClick={() => setMuted(!muted)}
                aria-label="Ovoz"
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Live Objective / Rival Score Strip */}
          <div className="bg-teal-950/90 border border-teal-500/40 px-4 py-1.5 rounded-xl text-xs md:text-sm flex flex-wrap items-center justify-between gap-2">
            {stage2Phase === 'road' || stage2Phase === 'tea_break' ? (
              <>
                <span className="text-amber-300 font-bold">
                  🧭 W/A/S/D bilan yuring · Chapga burilib «Islom» orqali Oqmasjid darvozasiga boring! (Sichqoncha/Q/E: kamera)
                </span>
                <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
                  {stage2Stats.teaBoostSec > 0 && (
                    <span className="text-emerald-300">🍵 Choy quvvati: {stage2Stats.teaBoostSec}s</span>
                  )}
                  <span className="text-amber-200">Yo‘l tangalari: {stage2Stats.roadCoins}</span>
                </div>
              </>
            ) : (
              <>
                <span className="text-amber-300 font-bold">
                  🎊 Kelin-Kuyov ayvonchasi atrofida To‘y Sochqi Terish!
                </span>
                <div className="flex items-center gap-3 text-xs font-bold text-stone-200 tabular-nums">
                  {stage2Stats.teaBoostSec > 0 && (
                    <span className="text-emerald-300">🍵 {stage2Stats.teaBoostSec}s</span>
                  )}
                  <span>Aziz: {stage2Scoreboard.rivalScores[0]}</span>
                  <span>Bobur: {stage2Scoreboard.rivalScores[1]}</span>
                  <span>Sardor: {stage2Scoreboard.rivalScores[2]}</span>
                </div>
              </>
            )}
          </div>

          {/* True 3D Three.js Stage 2 Viewport */}
          <div className="relative w-full h-[58vh] min-h-[360px] max-h-[620px] rounded-2xl overflow-hidden border-2 border-amber-500/50 bg-slate-900 shadow-2xl">
            <OqmasjidStage2View
              gender={gender}
              outfit={outfit}
              speedBoosted={speedBoosted}
              avatarUrl={avatarUrl}
              muted={muted}
              runKey={stage2RunKey}
              initialTarget={stage2Target}
              controlsRef={stage2ControlsRef}
              onPhaseChange={setStage2Phase}
              onTimeLeftChange={setStage2TimeLeft}
              onCoinsDelta={handleCoinsDelta}
              onScoreboardChange={setStage2Scoreboard}
              onStatsChange={setStage2Stats}
              onNearChoyxonaChange={setNearChoyxona}
              onDashCooldownChange={setStage2DashCooldown}
              onToast={showToast}
            />

            {stage2Phase === 'finished' && (
              <div
                style={{ backgroundColor: 'rgba(2, 6, 23, 0.84)' }}
                className="absolute inset-0 z-20 flex items-center justify-center p-4"
              >
                <div
                  style={{ backgroundColor: 'rgba(15, 23, 42, 0.96)' }}
                  className="border-2 border-amber-400 rounded-3xl p-5 md:p-6 max-w-md w-full text-center space-y-4 shadow-2xl"
                >
                  <Sparkles className="w-10 h-10 text-amber-400 mx-auto" />
                  <div>
                    <h3 className="text-xl md:text-2xl font-black text-amber-300">
                      {stage2Scoreboard.playerScore >=
                      Math.max(...stage2Scoreboard.rivalScores)
                        ? '1-O‘RIN! TO‘Y SOCHQI G‘OLIBI!'
                        : 'SOCHQI TERISH YAKUNLANDI!'}
                    </h3>
                    <p className="text-xs text-emerald-300 font-bold mt-1">
                      Sizning natijangiz: {stage2Scoreboard.playerScore} ball · Jami tanga: {coins} 🪙
                    </p>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-xs bg-black/35 rounded-2xl p-3 border border-white/10">
                    <div>
                      <div className="text-base">🪙</div>
                      <div className="font-bold text-amber-300 tabular-nums">
                        {stage2Scoreboard.counts.coins}
                      </div>
                      <div className="text-[10px] text-stone-400">+15</div>
                    </div>
                    <div>
                      <div className="text-base">🍬</div>
                      <div className="font-bold text-pink-300 tabular-nums">
                        {stage2Scoreboard.counts.candies}
                      </div>
                      <div className="text-[10px] text-stone-400">+10</div>
                    </div>
                    <div>
                      <div className="text-base">🌰</div>
                      <div className="font-bold text-amber-200 tabular-nums">
                        {stage2Scoreboard.counts.walnuts}
                      </div>
                      <div className="text-[10px] text-stone-400">+5</div>
                    </div>
                    <div>
                      <div className="text-base">💵</div>
                      <div className="font-bold text-emerald-300 tabular-nums">
                        {stage2Scoreboard.counts.banknotes}
                      </div>
                      <div className="text-[10px] text-stone-400">+25</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-950/70 rounded-xl p-2.5 border border-white/10">
                    <div className="text-left font-bold text-amber-300">
                      {displayName} (Siz): {stage2Scoreboard.playerScore}
                    </div>
                    <div className="text-right text-stone-300">
                      Aziz: {stage2Scoreboard.rivalScores[0]}
                    </div>
                    <div className="text-left text-stone-300">
                      Bobur: {stage2Scoreboard.rivalScores[1]}
                    </div>
                    <div className="text-right text-stone-300">
                      Sardor: {stage2Scoreboard.rivalScores[2]}
                    </div>
                  </div>

                  <button
                    onClick={() => startStage3()}
                    className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-xl transition-colors"
                  >
                    3-Bosqich: Yaypanga yo‘l olish <ArrowRight className="w-4 h-4" />
                  </button>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      onClick={() => startStage2()}
                      className="py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-amber-200 font-black text-xs flex items-center justify-center gap-1.5"
                    >
                      <RotateCcw className="w-4 h-4" /> Qayta terish
                    </button>
                    <button
                      onClick={() => setShowMapModal(true)}
                      className="py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs"
                    >
                      20 Bosqich Xaritasi →
                    </button>
                  </div>
                  <button
                    onClick={() => {
                      resetRunState();
                      setScreen('game');
                    }}
                    className="w-full py-2 text-xs font-semibold text-cyan-300 hover:text-cyan-200"
                  >
                    ← 1-Bosqich: Nursux qishlog‘iga qaytish
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Stage 2 Bottom Control Dock */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-white/10 px-3 py-2 rounded-2xl">
            <div className="flex items-center gap-1.5 touch-none select-none">
              <button
                type="button"
                disabled={stage2Phase !== 'road' && stage2Phase !== 'sochqi'}
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setStage2DpadHold('left', true);
                }}
                onPointerUp={() => setStage2DpadHold('left', false)}
                onPointerLeave={() => setStage2DpadHold('left', false)}
                onPointerCancel={() => setStage2DpadHold('left', false)}
                className="w-11 h-11 rounded-xl bg-slate-800 active:bg-amber-400 active:text-slate-950 disabled:opacity-40 font-black text-base flex items-center justify-center border border-white/15 touch-none select-none"
              >
                ◀
              </button>
              <button
                type="button"
                disabled={stage2Phase !== 'road' && stage2Phase !== 'sochqi'}
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setStage2DpadHold('up', true);
                }}
                onPointerUp={() => setStage2DpadHold('up', false)}
                onPointerLeave={() => setStage2DpadHold('up', false)}
                onPointerCancel={() => setStage2DpadHold('up', false)}
                className="w-11 h-11 rounded-xl bg-slate-800 active:bg-amber-400 active:text-slate-950 disabled:opacity-40 font-black text-base flex items-center justify-center border border-white/15 touch-none select-none"
              >
                ▲
              </button>
              <button
                type="button"
                disabled={stage2Phase !== 'road' && stage2Phase !== 'sochqi'}
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setStage2DpadHold('down', true);
                }}
                onPointerUp={() => setStage2DpadHold('down', false)}
                onPointerLeave={() => setStage2DpadHold('down', false)}
                onPointerCancel={() => setStage2DpadHold('down', false)}
                className="w-11 h-11 rounded-xl bg-slate-800 active:bg-amber-400 active:text-slate-950 disabled:opacity-40 font-black text-base flex items-center justify-center border border-white/15 touch-none select-none"
              >
                ▼
              </button>
              <button
                type="button"
                disabled={stage2Phase !== 'road' && stage2Phase !== 'sochqi'}
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setStage2DpadHold('right', true);
                }}
                onPointerUp={() => setStage2DpadHold('right', false)}
                onPointerLeave={() => setStage2DpadHold('right', false)}
                onPointerCancel={() => setStage2DpadHold('right', false)}
                className="w-11 h-11 rounded-xl bg-slate-800 active:bg-amber-400 active:text-slate-950 disabled:opacity-40 font-black text-base flex items-center justify-center border border-white/15 touch-none select-none"
              >
                ▶
              </button>

              {stage2Phase === 'road' && (
                <button
                  type="button"
                  disabled={!nearChoyxona}
                  onClick={() => stage2ControlsRef.current?.drinkTea()}
                  className={`ml-1 px-3 h-11 rounded-xl font-extrabold text-xs flex items-center gap-1.5 border transition-colors ${
                    nearChoyxona
                      ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 border-emerald-200 shadow-lg'
                      : 'bg-slate-800 border-white/15 text-emerald-300/60 opacity-60'
                  }`}
                >
                  🍵 Choy ichish (F)
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 touch-none">
              <button
                type="button"
                disabled={stage2Phase !== 'road' && stage2Phase !== 'sochqi'}
                onClick={() => stage2ControlsRef.current?.toggleFrontView()}
                className="px-3 h-11 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-400/35 text-amber-200 disabled:opacity-40 font-bold text-xs flex items-center gap-1.5"
              >
                <Camera className="w-4 h-4" /> Yuz (C)
              </button>
              <button
                type="button"
                disabled={stage2Phase !== 'road' && stage2Phase !== 'sochqi'}
                onPointerDown={() => stage2ControlsRef.current?.jump()}
                className="px-4 h-11 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 disabled:opacity-40 font-black text-xs flex items-center gap-1.5 shadow-lg"
              >
                <ArrowUp className="w-4 h-4" /> SAKRASH (Space)
              </button>
              <button
                type="button"
                disabled={(stage2Phase !== 'road' && stage2Phase !== 'sochqi') || stage2DashCooldown > 0}
                onClick={() => stage2ControlsRef.current?.dash()}
                className="px-4 h-11 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 disabled:opacity-40 font-black text-xs flex items-center gap-1.5 shadow-lg"
              >
                <Zap className="w-4 h-4" />{' '}
                {stage2DashCooldown > 0 ? `${stage2DashCooldown}s` : 'TEZLANISH (Shift)'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. STAGE 3: OQMASJID -> YAYPAN HIGHWAY (60s) -> YAYPAN MARKAZIY BOG'I PILLOW FIGHT (90s) */}
      {screen === 'stage3' && (
        <div className="w-full max-w-6xl flex flex-col gap-2">
          {/* Compact Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-amber-500/35 px-4 py-2 rounded-2xl">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400 overflow-hidden flex items-center justify-center shrink-0">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="avatar"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-lg">{gender === 'boy' ? '👦' : '👧'}</span>
                )}
              </div>
              <div className="text-xs md:text-sm font-bold text-amber-300 whitespace-nowrap">
                UZLAND 3D · {displayName} · 3/20 Yaypan
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {stage3Phase === 'highway' && (
                <div className="flex items-center gap-2 bg-slate-950/90 border border-sky-400/40 px-2.5 py-1 rounded-xl">
                  <span className="text-xs font-extrabold text-amber-300 tabular-nums whitespace-nowrap">
                    ⏱️ {formatSec(stage3Hud.highwayTimeLeft)}
                  </span>
                  <span className="text-xs font-extrabold text-sky-300 tabular-nums whitespace-nowrap">
                    🏆 {stage3Hud.highwayScore}
                  </span>
                </div>
              )}

              {(stage3Phase === 'pillow_fight' ||
                stage3Phase === 'bicycle_reward' ||
                stage3Phase === 'park_welcome') && (
                <div className="flex items-center gap-2 bg-slate-950/90 border border-amber-400/40 px-2.5 py-1 rounded-xl">
                  <span className="text-xs font-extrabold text-amber-300 tabular-nums whitespace-nowrap">
                    ⏱️ {formatSec(stage3Hud.pillowTimeLeft)}
                  </span>
                  <span className="text-xs font-extrabold text-emerald-300 tabular-nums whitespace-nowrap">
                    🏆 {stage3Hud.playerScore}
                  </span>
                  <span className="text-xs font-extrabold text-cyan-300 tabular-nums whitespace-nowrap">
                    🥊 {Math.min(3, stage3Hud.knockdowns + (stage3Phase === 'pillow_fight' ? 1 : 0))}/3
                  </span>
                </div>
              )}

              {stage3Phase === 'bicycle_furqat' && (
                <div className="flex items-center gap-2 bg-slate-950/90 border border-emerald-400/40 px-2.5 py-1 rounded-xl">
                  <span className="text-xs font-extrabold text-emerald-300 tabular-nums whitespace-nowrap">
                    🚲 {stage3Hud.bikeDistanceLeft}m
                  </span>
                  <span className="text-xs font-extrabold text-amber-300 whitespace-nowrap">
                    {stage3Hud.trafficLightColor === 'green'
                      ? '🟢 Yashil'
                      : stage3Hud.trafficLightColor === 'yellow'
                      ? '🟡 Sariq'
                      : '🔴 Qizil'}
                  </span>
                </div>
              )}

              {stage3Hud.iceCreamBoostSec > 0 && (
                <span className="text-xs font-extrabold text-rose-300 bg-rose-500/20 border border-rose-400/40 px-2 py-1 rounded-lg tabular-nums whitespace-nowrap">
                  🍦 +{stage3Hud.iceCreamBoostSec}s
                </span>
              )}

              <span className="text-xs md:text-sm font-extrabold text-amber-300 tabular-nums whitespace-nowrap">
                🪙 {coins}
              </span>
              <button
                type="button"
                onClick={() => setShowPassportModal(true)}
                className="px-2.5 py-1.5 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/50 text-teal-200 text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" /> {copy.passportBtn}
              </button>
              <button
                type="button"
                onClick={toggleLang}
                className="px-2 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 text-xs font-extrabold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" /> {copy.langToggle}
              </button>
              <button
                onClick={() => setShowAdminModal(true)}
                className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
              >
                ⚙️ {copy.adminBtn}
              </button>
              <button
                onClick={() => setShowMapModal(true)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-amber-400" /> {copy.mapBtn}
              </button>
              <button
                onClick={() => setMuted(!muted)}
                aria-label="Ovoz"
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Live Objective / Balance Strip */}
          <div className="bg-teal-950/90 border border-teal-500/40 px-4 py-1.5 rounded-xl text-xs md:text-sm flex flex-wrap items-center justify-between gap-2">
            {stage3Phase === 'village_road' && (
              <>
                <span className="text-amber-300 font-bold">
                  🧭 {stage3Hud.currentLandmark} · 7-Maktab, Moyka, Masjid va Temirxonadan o‘ting!
                </span>
                <span className="text-xs font-bold text-amber-200 tabular-nums">
                  Yo‘l tangalari: {stage3Hud.roadCoins}
                </span>
              </>
            )}
            {stage3Phase === 'highway' && (
              <>
                <span className="text-sky-200 font-bold">
                  🚗 Sim to‘siqli Yaypan shoh ko‘chasi · ◀/▶ yo‘lak · Space: Sakrash · ▼: Pastdan
                </span>
                <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
                  <span className="text-rose-300">To‘qnashuvlar: {stage3Hud.highwayHits}</span>
                  <span className="text-amber-200">Yo‘l tangalari: {stage3Hud.roadCoins}</span>
                </div>
              </>
            )}
            {(stage3Phase === 'park_explore' || stage3Phase === 'ice_cream') && (
              <>
                <span className="text-emerald-200 font-bold">
                  🍦 {stage3Hud.nearIceCream
                    ? 'Muzqaymoq aravasi yonidasiz! «Muzqaymoq olish» tugmasini bosing!'
                    : 'Yaypan Markaziy Bog‘i · Muzqaymoq oling va Haykal oldidagi Oqsoqolga boring!'}
                </span>
                <span className="text-xs font-bold text-amber-200 tabular-nums">
                  Yo‘l tangalari: {stage3Hud.roadCoins}
                </span>
              </>
            )}
            {(stage3Phase === 'park_welcome' ||
              stage3Phase === 'pillow_fight' ||
              stage3Phase === 'bicycle_reward') && (
              <div className="w-full flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-emerald-300 whitespace-nowrap">
                    {displayName} ({stage3Hud.playerBalance}%)
                  </span>
                  <div className="w-24 md:w-32 h-2.5 bg-slate-800 rounded-full overflow-hidden border border-white/15">
                    <div
                      style={{ width: `${stage3Hud.playerBalance}%` }}
                      className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-150"
                    />
                  </div>
                </div>
                <span className="text-xs font-black text-amber-300">
                  🪶 YAYPAN YOSTIQ JANGI · Raqib {Math.min(3, stage3Hud.knockdowns + 1)}/3
                </span>
                <div className="flex items-center gap-2">
                  <div className="w-24 md:w-32 h-2.5 bg-slate-800 rounded-full overflow-hidden border border-white/15">
                    <div
                      style={{ width: `${stage3Hud.opponentBalance}%` }}
                      className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-150"
                    />
                  </div>
                  <span className="text-xs font-extrabold text-rose-300 whitespace-nowrap">
                    {stage3Hud.opponentName} ({stage3Hud.opponentBalance}%)
                  </span>
                </div>
              </div>
            )}
            {(stage3Phase === 'bicycle_furqat' || stage3Phase === 'finished') && (
              <>
                <span className="text-emerald-200 font-bold">
                  🚲 {stage3Hud.currentLandmark} · Svetofordan chapga → Furqat · Navbahor mahallasi
                </span>
                <span className="text-xs font-extrabold text-amber-300 tabular-nums">
                  Qolgan masofa: {stage3Hud.bikeDistanceLeft} m · Yo‘l tangasi: {stage3Hud.roadCoins}
                </span>
              </>
            )}
          </div>

          <DistrictMiniTaskBar
            mode="yaypan_somsa"
            lang={lang}
            muted={muted}
            onCoinsDelta={handleCoinsDelta}
            onToast={showToast}
          />

          {/* True 3D Three.js Stage 3 Viewport */}
          <div className="relative w-full h-[58vh] min-h-[360px] max-h-[620px] rounded-2xl overflow-hidden border-2 border-amber-500/50 bg-slate-900 shadow-2xl">
            <YaypanStage3View
              gender={gender}
              outfit={outfit}
              speedBoosted={speedBoosted}
              avatarUrl={avatarUrl}
              muted={muted}
              runKey={stage3RunKey}
              initialTarget={stage3Target}
              controlsRef={stage3ControlsRef}
              onPhaseChange={setStage3Phase}
              onHudChange={setStage3Hud}
              onCoinsDelta={handleCoinsDelta}
              onDashCooldownChange={setStage3DashCooldown}
              onToast={showToast}
            />

            {stage3Phase === 'finished' && (
              <div
                style={{ backgroundColor: 'rgba(2, 6, 23, 0.84)' }}
                className="absolute inset-0 z-20 flex items-center justify-center p-4"
              >
                <div
                  style={{ backgroundColor: 'rgba(15, 23, 42, 0.96)' }}
                  className="border-2 border-amber-400 rounded-3xl p-5 md:p-6 max-w-md w-full text-center space-y-4 shadow-2xl"
                >
                  <Sparkles className="w-10 h-10 text-amber-400 mx-auto" />
                  <div>
                    <h3 className="text-xl md:text-2xl font-black text-amber-300">
                      NAVBAHOR MAHALLASIGA YETIB KELDINGIZ!
                    </h3>
                    <p className="text-xs text-emerald-300 font-bold mt-1">
                      Furqat tumani chegara darvozasi ortida yangi sinov kutmoqda · Jami: {coins} 🪙
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs bg-black/35 rounded-2xl p-3 border border-white/10">
                    <div>
                      <div className="text-base">🚗</div>
                      <div className="font-bold text-sky-300 tabular-nums">
                        {stage3Hud.highwayScore}
                      </div>
                      <div className="text-[10px] text-stone-400">Shoh ko‘cha</div>
                    </div>
                    <div>
                      <div className="text-base">🪶</div>
                      <div className="font-bold text-emerald-300 tabular-nums">
                        {stage3Hud.knockdowns}/3
                      </div>
                      <div className="text-[10px] text-stone-400">Yiqitish</div>
                    </div>
                    <div>
                      <div className="text-base">🪙</div>
                      <div className="font-bold text-amber-300 tabular-nums">
                        {stage3Hud.roadCoins}
                      </div>
                      <div className="text-[10px] text-stone-400">Yo‘l tangasi</div>
                    </div>
                  </div>

                  <button
                    onClick={() => startStage4()}
                    className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg"
                  >
                    4-Bosqich: Furqat · Arqon Tortish <ArrowRight className="w-4 h-4" />
                  </button>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      onClick={() => startStage3()}
                      className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-200 font-bold text-xs flex items-center justify-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Qayta o‘ynash
                    </button>
                    <button
                      onClick={() => setShowMapModal(true)}
                      className="py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 font-bold text-xs"
                    >
                      20 Bosqich Xaritasi →
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Stage 3 Bottom Control Dock */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-white/10 px-3 py-2 rounded-2xl">
            <div className="flex items-center gap-1.5 touch-none select-none">
              <button
                type="button"
                disabled={
                  stage3Phase !== 'village_road' &&
                  stage3Phase !== 'highway' &&
                  stage3Phase !== 'park_explore' &&
                  stage3Phase !== 'pillow_fight' &&
                  stage3Phase !== 'bicycle_furqat' &&
                  stage3Phase !== 'usmonov_classroom'
                }
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setStage3DpadHold('left', true);
                }}
                onPointerUp={() => setStage3DpadHold('left', false)}
                onPointerLeave={() => setStage3DpadHold('left', false)}
                onPointerCancel={() => setStage3DpadHold('left', false)}
                className="w-11 h-11 rounded-xl bg-slate-800 active:bg-amber-400 active:text-slate-950 disabled:opacity-40 font-black text-base flex items-center justify-center border border-white/15 touch-none select-none"
              >
                ◀
              </button>
              <button
                type="button"
                disabled={
                  stage3Phase !== 'village_road' &&
                  stage3Phase !== 'highway' &&
                  stage3Phase !== 'park_explore' &&
                  stage3Phase !== 'pillow_fight' &&
                  stage3Phase !== 'bicycle_furqat' &&
                  stage3Phase !== 'usmonov_classroom'
                }
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setStage3DpadHold('up', true);
                }}
                onPointerUp={() => setStage3DpadHold('up', false)}
                onPointerLeave={() => setStage3DpadHold('up', false)}
                onPointerCancel={() => setStage3DpadHold('up', false)}
                className="w-11 h-11 rounded-xl bg-slate-800 active:bg-amber-400 active:text-slate-950 disabled:opacity-40 font-black text-base flex items-center justify-center border border-white/15 touch-none select-none"
              >
                ▲
              </button>
              <button
                type="button"
                disabled={
                  stage3Phase !== 'village_road' &&
                  stage3Phase !== 'highway' &&
                  stage3Phase !== 'park_explore' &&
                  stage3Phase !== 'pillow_fight' &&
                  stage3Phase !== 'bicycle_furqat' &&
                  stage3Phase !== 'usmonov_classroom'
                }
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setStage3DpadHold('down', true);
                }}
                onPointerUp={() => setStage3DpadHold('down', false)}
                onPointerLeave={() => setStage3DpadHold('down', false)}
                onPointerCancel={() => setStage3DpadHold('down', false)}
                className="w-11 h-11 rounded-xl bg-slate-800 active:bg-amber-400 active:text-slate-950 disabled:opacity-40 font-black text-base flex items-center justify-center border border-white/15 touch-none select-none"
              >
                ▼
              </button>
              <button
                type="button"
                disabled={
                  stage3Phase !== 'village_road' &&
                  stage3Phase !== 'highway' &&
                  stage3Phase !== 'park_explore' &&
                  stage3Phase !== 'pillow_fight' &&
                  stage3Phase !== 'bicycle_furqat' &&
                  stage3Phase !== 'usmonov_classroom'
                }
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setStage3DpadHold('right', true);
                }}
                onPointerUp={() => setStage3DpadHold('right', false)}
                onPointerLeave={() => setStage3DpadHold('right', false)}
                onPointerCancel={() => setStage3DpadHold('right', false)}
                className="w-11 h-11 rounded-xl bg-slate-800 active:bg-amber-400 active:text-slate-950 disabled:opacity-40 font-black text-base flex items-center justify-center border border-white/15 touch-none select-none"
              >
                ▶
              </button>
            </div>

            {(stage3Phase === 'village_road' ||
              stage3Phase === 'park_explore' ||
              stage3Phase === 'ice_cream' ||
              stage3Phase === 'bicycle_furqat' ||
              stage3Phase === 'usmonov_classroom') && (
              <div className="flex flex-wrap items-center gap-2 touch-none">
                {stage3Phase === 'park_explore' && (
                  <button
                    type="button"
                    disabled={!stage3Hud.nearIceCream}
                    onClick={() => stage3ControlsRef.current?.eatIceCream()}
                    className={`px-3.5 h-11 rounded-xl font-black text-xs flex items-center gap-1.5 shadow-lg transition-colors ${
                      stage3Hud.nearIceCream
                        ? 'bg-rose-400 hover:bg-rose-300 text-slate-950'
                        : 'bg-slate-800 text-slate-400 border border-white/10 opacity-50'
                    }`}
                  >
                    🍦 Muzqaymoq olish (F)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => stage3ControlsRef.current?.toggleFrontView()}
                  className="px-3 h-11 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-400/35 text-amber-200 font-bold text-xs flex items-center gap-1.5"
                >
                  <Camera className="w-4 h-4" /> Yuz (C)
                </button>
                <button
                  type="button"
                  onPointerDown={() => stage3ControlsRef.current?.jump()}
                  className="px-4 h-11 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg"
                >
                  <ArrowUp className="w-4 h-4" /> SAKRASH (Space)
                </button>
                <button
                  type="button"
                  disabled={stage3DashCooldown > 0}
                  onClick={() => stage3ControlsRef.current?.dash()}
                  className="px-4 h-11 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 disabled:opacity-40 font-black text-xs flex items-center gap-1.5 shadow-lg"
                >
                  <Zap className="w-4 h-4" />{' '}
                  {stage3DashCooldown > 0 ? `${stage3DashCooldown}s` : 'TEZLANISH (Shift)'}
                </button>
              </div>
            )}

            {stage3Phase === 'highway' && (
              <div className="flex items-center gap-2 touch-none">
                <button
                  type="button"
                  onPointerDown={() => stage3ControlsRef.current?.slideAction()}
                  className="px-3.5 h-11 rounded-xl bg-slate-800 hover:bg-slate-700 border border-sky-400/40 text-sky-200 font-black text-xs flex items-center gap-1.5"
                >
                  PASTDAN (S/▼)
                </button>
                <button
                  type="button"
                  onPointerDown={() => stage3ControlsRef.current?.jump()}
                  className="px-4 h-11 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg"
                >
                  <ArrowUp className="w-4 h-4" /> SAKRASH (Space)
                </button>
                <button
                  type="button"
                  disabled={stage3DashCooldown > 0}
                  onClick={() => stage3ControlsRef.current?.dash()}
                  className="px-4 h-11 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 disabled:opacity-40 font-black text-xs flex items-center gap-1.5 shadow-lg"
                >
                  <Zap className="w-4 h-4" />{' '}
                  {stage3DashCooldown > 0 ? `${stage3DashCooldown}s` : 'TEZLANISH (Shift)'}
                </button>
              </div>
            )}

            {(stage3Phase === 'park_welcome' ||
              stage3Phase === 'pillow_fight' ||
              stage3Phase === 'bicycle_reward' ||
              stage3Phase === 'finished') && (
              <div className="flex flex-wrap items-center gap-2 touch-none select-none">
                <button
                  type="button"
                  disabled={stage3Phase !== 'pillow_fight'}
                  onContextMenu={(e) => e.preventDefault()}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    stage3ControlsRef.current?.setGuard(true);
                  }}
                  onPointerUp={() => stage3ControlsRef.current?.setGuard(false)}
                  onPointerLeave={() => stage3ControlsRef.current?.setGuard(false)}
                  onPointerCancel={() => stage3ControlsRef.current?.setGuard(false)}
                  className="px-3 h-11 rounded-xl bg-cyan-500/20 active:bg-cyan-400 active:text-slate-950 border border-cyan-400/50 text-cyan-200 disabled:opacity-40 font-black text-xs flex items-center gap-1.5 touch-none select-none"
                >
                  🛡️ HIMOYA (W/▲)
                </button>
                <button
                  type="button"
                  disabled={stage3Phase !== 'pillow_fight' || !stage3Hud.counterReady}
                  onPointerDown={() => stage3ControlsRef.current?.counterAttack()}
                  className={`px-3 h-11 rounded-xl font-black text-xs flex items-center gap-1.5 shadow-lg ${
                    stage3Hud.counterReady
                      ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                      : 'bg-slate-800 text-slate-400 border border-white/10 opacity-45'
                  }`}
                >
                  ⚡ QARSHI ZARB (F)
                </button>
                <button
                  type="button"
                  disabled={stage3Phase !== 'pillow_fight'}
                  onPointerDown={() => stage3ControlsRef.current?.swingPillow()}
                  className="px-3.5 h-11 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 disabled:opacity-40 font-black text-xs flex items-center gap-1.5 shadow-lg"
                >
                  🪶 TEZ ZARB (Space)
                </button>
                <button
                  type="button"
                  disabled={stage3Phase !== 'pillow_fight' || stage3DashCooldown > 0}
                  onClick={() => stage3ControlsRef.current?.powerSmash()}
                  className="px-3.5 h-11 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 disabled:opacity-40 font-black text-xs flex items-center gap-1.5 shadow-lg"
                >
                  🌀{' '}
                  {stage3DashCooldown > 0 ? `${stage3DashCooldown}s` : 'AYLANMA ZARB (Shift)'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 8. STAGE 4: FURQAT TUMANI · ARQON TORTISH -> OQSOQOL SINOVI -> BESHARIQQA VELOSIPED QOCHISH */}
      {screen === 'stage4' && (
        <div className="w-full max-w-6xl flex flex-col gap-2">
          {/* Compact Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-amber-500/35 px-4 py-2 rounded-2xl">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400 overflow-hidden flex items-center justify-center shrink-0">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="avatar"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-lg">{gender === 'boy' ? '👦' : '👧'}</span>
                )}
              </div>
              <div className="text-xs md:text-sm font-bold text-amber-300 whitespace-nowrap">
                UZLAND 3D · {displayName} · 4/20 Furqat → Beshariq
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {(stage4Phase === 'tug_intro' || stage4Phase === 'tug_of_war') && (
                <div className="flex items-center gap-2 bg-slate-950/90 border border-emerald-400/40 px-2.5 py-1 rounded-xl">
                  <span className="text-xs font-extrabold text-emerald-300 tabular-nums whitespace-nowrap">
                    🪢 {stage4Hud.tugScore} ball
                  </span>
                </div>
              )}

              {stage4Phase === 'beshariq_escape' && (
                <div className="flex flex-wrap items-center gap-2 bg-slate-950/90 border border-amber-400/40 px-2.5 py-1 rounded-xl">
                  <span className="text-xs font-extrabold text-emerald-300 tabular-nums whitespace-nowrap">
                    🚲 {stage4Hud.escapeDistanceLeft}m
                  </span>
                  <span
                    className={`text-xs font-extrabold tabular-nums whitespace-nowrap ${
                      stage4Hud.health >= 60 ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    ❤️ {stage4Hud.health}%
                  </span>
                  {stage4Hud.iceCreamBoostSec > 0 && (
                    <span className="text-xs font-extrabold text-rose-300 tabular-nums whitespace-nowrap">
                      🍦 +{stage4Hud.iceCreamBoostSec}s
                    </span>
                  )}
                  {stage4Hud.patirBoostSec > 0 && (
                    <span className="text-xs font-extrabold text-amber-300 tabular-nums whitespace-nowrap">
                      🫓 +{stage4Hud.patirBoostSec}s
                    </span>
                  )}
                </div>
              )}

              <span className="text-xs md:text-sm font-extrabold text-amber-300 tabular-nums whitespace-nowrap">
                🪙 {coins}
              </span>
              <button
                type="button"
                onClick={() => setShowPassportModal(true)}
                className="px-2.5 py-1.5 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/50 text-teal-200 text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" /> {copy.passportBtn}
              </button>
              <button
                type="button"
                onClick={toggleLang}
                className="px-2 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 text-xs font-extrabold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" /> {copy.langToggle}
              </button>
              <button
                onClick={() => setShowAdminModal(true)}
                className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
              >
                ⚙️ {copy.adminBtn}
              </button>
              <button
                onClick={() => setShowMapModal(true)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-amber-400" /> {copy.mapBtn}
              </button>
              <button
                onClick={() => setMuted(!muted)}
                aria-label="Ovoz"
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Live Objective / Tug-of-War Gauge / Dog Chase Alert Strip */}
          <div className="bg-teal-950/90 border border-teal-500/40 px-4 py-2 rounded-xl text-xs md:text-sm flex flex-wrap items-center justify-between gap-3">
            {(stage4Phase === 'tug_intro' || stage4Phase === 'tug_of_war') && (
              <div className="w-full flex flex-col md:flex-row md:items-center justify-between gap-3">
                {/* Rope Progress Bar */}
                <div className="flex-1 flex items-center gap-2">
                  <span className="text-[11px] font-black text-rose-300 whitespace-nowrap">
                    Furqat
                  </span>
                  <div className="relative flex-1 h-3 bg-slate-900 rounded-full border border-white/15 overflow-hidden">
                    <div className="absolute inset-y-0 left-1/2 w-0.5 bg-white/40" />
                    <div
                      style={{
                        left: `${Math.max(4, Math.min(96, 50 + stage4Hud.ropeProgress * 0.48))}%`,
                        transform: 'translateX(-50%)',
                      }}
                      className="absolute top-0 bottom-0 w-3.5 rounded-full bg-gradient-to-r from-amber-300 to-rose-400 shadow"
                    />
                  </div>
                  <span className="text-[11px] font-black text-emerald-300 whitespace-nowrap">
                    Siz ({Math.round(stage4Hud.ropeProgress)}%)
                  </span>
                </div>

                {/* Timed Green-Zone Power Pull Gauge */}
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-extrabold text-amber-200 whitespace-nowrap">
                    Kuchli siltanish zonasi:
                  </span>
                  <div className="relative w-36 h-3.5 bg-slate-900 rounded-full border border-white/20 overflow-hidden">
                    <div
                      style={{ left: '38%', width: '24%' }}
                      className="absolute inset-y-0 bg-emerald-500/75"
                    />
                    <div
                      style={{
                        left: `${stage4Hud.powerMeter}%`,
                        transform: 'translateX(-50%)',
                      }}
                      className="absolute top-0 bottom-0 w-1.5 bg-amber-300 shadow"
                    />
                  </div>
                </div>
              </div>
            )}

            {(stage4Phase === 'oqsoqol_exam' || stage4Phase === 'key_reward') && (
              <>
                <span className="text-amber-300 font-bold">
                  👴 Furqat Oqsoqoli sinovi · Savollarga javob berib «Beshariq Xazina Kaliti»ni oling!
                </span>
                <span className="text-xs font-extrabold text-emerald-300 tabular-nums">
                  Savol: {stage4Hud.examStep + 1}/2
                </span>
              </>
            )}

            {(stage4Phase === 'beshariq_escape' ||
              stage4Phase === 'buvim_visit' ||
              stage4Phase === 'beshariq_park' ||
              stage4Phase === 'beshariq_chest' ||
              stage4Phase === 'finished') && (
              <div className="w-full flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`font-bold ${
                    stage4Hud.dogChasing ? 'text-rose-300' : 'text-emerald-200'
                  }`}
                >
                  {stage4Phase === 'beshariq_park'
                    ? '🌳 BESHARIQ BOG‘I! «Oq terakmi, ko‘k terak» o‘yinida 3 raund g‘olib bo‘ling!'
                    : stage4Phase === 'buvim_visit'
                    ? '👵 Buvimning uyi! Issiq patir va duoni oling!'
                    : stage4Hud.dogChasing
                    ? `🐕 DIQQAT! It yoki Patrul yaqinlashmoqda (${stage4Hud.dogDistance}m)! TEZLANISH (Shift) bosing!`
                    : `🧭 ${stage4Hud.currentLandmark} · Gilamlar, Musiqa maktabi, Poyezd yo‘li, Domlar → Beshariq Bog‘i!`}
                </span>
                <div className="flex items-center gap-3 text-xs font-extrabold tabular-nums">
                  <span className="text-emerald-300">Sog‘liq: {stage4Hud.health}%</span>
                  <span className="text-amber-300">
                    Masofa: {stage4Hud.escapeDistanceLeft}m · Tangalar: {stage4Hud.roadCoins}
                  </span>
                </div>
              </div>
            )}
          </div>

          <DistrictMiniTaskBar
            mode="furqat_herbs"
            lang={lang}
            muted={muted}
            onCoinsDelta={handleCoinsDelta}
            onToast={showToast}
          />

          {/* True 3D Three.js Stage 4 & 5 Viewport */}
          <div className="relative w-full h-[58vh] min-h-[360px] max-h-[620px] rounded-2xl overflow-hidden border-2 border-amber-500/50 bg-slate-900 shadow-2xl">
            <FurqatStage4View
              gender={gender}
              outfit={outfit}
              speedBoosted={speedBoosted}
              avatarUrl={avatarUrl}
              muted={muted}
              runKey={stage4RunKey}
              initialTarget={stage4Target}
              controlsRef={stage4ControlsRef}
              onPhaseChange={setStage4Phase}
              onHudChange={setStage4Hud}
              onCoinsDelta={handleCoinsDelta}
              onDashCooldownChange={setStage4DashCooldown}
              onUnlockSpeedBoost={() => setSpeedBoosted(true)}
              onToast={showToast}
            />

            {stage4Phase === 'finished' && (
              <div
                style={{ backgroundColor: 'rgba(2, 6, 23, 0.84)' }}
                className="absolute inset-0 z-20 flex items-center justify-center p-4"
              >
                <div
                  style={{ backgroundColor: 'rgba(15, 23, 42, 0.96)' }}
                  className="border-2 border-amber-400 rounded-3xl p-5 md:p-6 max-w-md w-full text-center space-y-4 shadow-2xl"
                >
                  <Sparkles className="w-10 h-10 text-amber-400 mx-auto" />
                  <div>
                    <h3 className="text-xl md:text-2xl font-black text-amber-300">
                      BESHARIQ NORIN VA XAZINA! (+250 🪙)
                    </h3>
                    <p className="text-xs text-emerald-300 font-bold mt-1">
                      «Oq terakmi, ko‘k terak» g‘alabasi · Beshariq Norin & Ko‘k choy · Jami: {coins} 🪙
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs bg-black/35 rounded-2xl p-3 border border-white/10">
                    <div>
                      <div className="text-base">🪢</div>
                      <div className="font-bold text-emerald-300 tabular-nums">
                        {stage4Hud.tugScore}
                      </div>
                      <div className="text-[10px] text-stone-400">Arqon tortish</div>
                    </div>
                    <div>
                      <div className="text-base">🌳</div>
                      <div className="font-bold text-sky-300 tabular-nums">
                        3/3
                      </div>
                      <div className="text-[10px] text-stone-400">Oq terak</div>
                    </div>
                    <div>
                      <div className="text-base">🪙</div>
                      <div className="font-bold text-amber-300 tabular-nums">
                        {stage4Hud.roadCoins}
                      </div>
                      <div className="text-[10px] text-stone-400">Yo‘l tangasi</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      onClick={() => startStage4()}
                      className="py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5"
                    >
                      <RotateCcw className="w-4 h-4" /> Qayta o‘ynash
                    </button>
                    <button
                      onClick={() => startStage6('highway')}
                      className="py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs"
                    >
                      6-Bosqich: Qo‘qon →
                    </button>
                  </div>
                  <button
                    onClick={() => startStage3()}
                    className="w-full py-2 text-xs font-semibold text-cyan-300 hover:text-cyan-200"
                  >
                    ← 3-Bosqich: Yaypanga qaytish
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Stage 4 Bottom Control Dock */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-white/10 px-3 py-2 rounded-2xl">
            {stage4Phase === 'tug_of_war' ? (
              <div className="w-full flex flex-wrap items-center justify-between gap-2 touch-none select-none">
                <span className="text-xs font-bold text-emerald-200">
                  💡 Tez-tez TORTISH bosing · Yashil zonada KUCHLI SILTANISH qiling!
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onPointerDown={() => stage4ControlsRef.current?.pullRope()}
                    className="px-5 h-11 rounded-xl bg-sky-500 active:bg-sky-400 text-slate-950 font-black text-xs md:text-sm flex items-center gap-1.5 shadow-lg"
                  >
                    🪢 TORTISH! (Space)
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => stage4ControlsRef.current?.powerPull()}
                    className={`px-5 h-11 rounded-xl font-black text-xs md:text-sm flex items-center gap-1.5 shadow-lg ${
                      stage4Hud.powerMeter >= 38 && stage4Hud.powerMeter <= 62
                        ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                        : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                    }`}
                  >
                    <Zap className="w-4 h-4" /> KUCHLI SILTANISH! (Shift)
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-1.5 touch-none select-none">
                  <button
                    type="button"
                    disabled={stage4Phase !== 'beshariq_escape'}
                    onContextMenu={(e) => e.preventDefault()}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      setStage4DpadHold('left', true);
                    }}
                    onPointerUp={() => setStage4DpadHold('left', false)}
                    onPointerLeave={() => setStage4DpadHold('left', false)}
                    onPointerCancel={() => setStage4DpadHold('left', false)}
                    className="w-11 h-11 rounded-xl bg-slate-800 active:bg-amber-400 active:text-slate-950 disabled:opacity-40 font-black text-base flex items-center justify-center border border-white/15 touch-none select-none"
                  >
                    ◀
                  </button>
                  <button
                    type="button"
                    disabled={stage4Phase !== 'beshariq_escape'}
                    onContextMenu={(e) => e.preventDefault()}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      setStage4DpadHold('down', true);
                    }}
                    onPointerUp={() => setStage4DpadHold('down', false)}
                    onPointerLeave={() => setStage4DpadHold('down', false)}
                    onPointerCancel={() => setStage4DpadHold('down', false)}
                    className="w-11 h-11 rounded-xl bg-slate-800 active:bg-amber-400 active:text-slate-950 disabled:opacity-40 font-black text-base flex items-center justify-center border border-white/15 touch-none select-none"
                  >
                    ▼
                  </button>
                  <button
                    type="button"
                    disabled={stage4Phase !== 'beshariq_escape'}
                    onContextMenu={(e) => e.preventDefault()}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      setStage4DpadHold('right', true);
                    }}
                    onPointerUp={() => setStage4DpadHold('right', false)}
                    onPointerLeave={() => setStage4DpadHold('right', false)}
                    onPointerCancel={() => setStage4DpadHold('right', false)}
                    className="w-11 h-11 rounded-xl bg-slate-800 active:bg-amber-400 active:text-slate-950 disabled:opacity-40 font-black text-base flex items-center justify-center border border-white/15 touch-none select-none"
                  >
                    ▶
                  </button>
                </div>

                <div className="flex items-center gap-2 touch-none">
                  <button
                    type="button"
                    onClick={() => stage4ControlsRef.current?.toggleFrontView()}
                    className="px-3 h-11 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-400/35 text-amber-200 font-bold text-xs flex items-center gap-1.5"
                  >
                    <Camera className="w-4 h-4" /> Yuz (C)
                  </button>
                  <button
                    type="button"
                    disabled={stage4Phase !== 'beshariq_escape'}
                    onPointerDown={() => stage4ControlsRef.current?.jump()}
                    className="px-4 h-11 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 disabled:opacity-40 font-black text-xs flex items-center gap-1.5 shadow-lg"
                  >
                    <ArrowUp className="w-4 h-4" /> SAKRASH (Space)
                  </button>
                  <button
                    type="button"
                    disabled={stage4Phase !== 'beshariq_escape' || stage4DashCooldown > 0}
                    onClick={() => stage4ControlsRef.current?.dash()}
                    className="px-4 h-11 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 disabled:opacity-40 font-black text-xs flex items-center gap-1.5 shadow-lg"
                  >
                    <Zap className="w-4 h-4" />{' '}
                    {stage4DashCooldown > 0 ? `${stage4DashCooldown}s` : 'TEZLANISH (Shift)'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 8.5 STAGE 6: QO'QON (GORSKIY -> ARDAXSHON -> QO'QONBOY -> BEKOBOD -> XUDOYORXON O'RDASI) */}
      {screen === 'stage6' && stage6Phase !== 'qoqon_city' && stage6Phase !== 'archery' && (
        <div className="w-full max-w-6xl flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-amber-500/35 px-4 py-2 rounded-2xl">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400 overflow-hidden flex items-center justify-center shrink-0">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="avatar"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-lg">{gender === 'boy' ? '👦' : '👧'}</span>
                )}
              </div>
              <div className="text-xs md:text-sm font-bold text-amber-300 whitespace-nowrap">
                UZLAND 3D · {displayName} · 6/20 {lang === 'uz' ? 'Qo‘qon (Xudoyorxon O‘rdasi)' : 'Kokand (Khudoyor Khan Palace)'}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2 bg-slate-950/90 border border-sky-400/40 px-2.5 py-1 rounded-xl">
                <span className="text-xs font-extrabold text-emerald-300 tabular-nums whitespace-nowrap">
                  🚲 {stage6Hud.distanceLeft}m
                </span>
                {stage6Hud.cheeringKidsCount > 0 && (
                  <span className="text-xs font-extrabold text-amber-300 whitespace-nowrap">
                    👏 {stage6Hud.cheeringKidsCount} bolalar ergashmoqda!
                  </span>
                )}
              </div>
              <span className="text-xs md:text-sm font-extrabold text-amber-300 tabular-nums whitespace-nowrap">
                🪙 {coins}
              </span>
              <button
                type="button"
                onClick={() => setShowPassportModal(true)}
                className="px-2.5 py-1.5 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/50 text-teal-200 text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" /> {copy.passportBtn}
              </button>
              <button
                type="button"
                onClick={toggleLang}
                className="px-2 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 text-xs font-extrabold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" /> {copy.langToggle}
              </button>
              <button
                onClick={() => setShowAdminModal(true)}
                className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
              >
                ⚙️ {copy.adminBtn}
              </button>
              <button
                onClick={() => setShowMapModal(true)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-amber-400" /> {copy.mapBtn}
              </button>
              <button
                onClick={() => setMuted(!muted)}
                aria-label="Ovoz"
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="bg-teal-950/90 border border-teal-500/40 px-4 py-2 rounded-xl text-xs md:text-sm flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-emerald-200">
              🧭 {stage6Hud.currentLandmark} · Gorskiy → Ardaxshon → Qo‘qonboy → Bekobod → Qo‘qon
            </span>
            <span className="text-xs font-extrabold text-amber-300 tabular-nums">
              Masofa: {stage6Hud.distanceLeft}m · Tangalar: {stage6Hud.roadCoins}
            </span>
          </div>

          <div className="relative w-full h-[58vh] min-h-[360px] max-h-[620px] rounded-2xl overflow-hidden border-2 border-amber-500/50 bg-slate-900 shadow-2xl">
            {stage6Phase !== 'finished' && <QoqonStage6View
              gender={gender}
              outfit={outfit}
              speedBoosted={speedBoosted}
              avatarUrl={avatarUrl}
              muted={muted}
              lang={lang}
              runKey={stage6RunKey}
              initialTarget={stage6Target}
              controlsRef={stage6ControlsRef}
              onPhaseChange={setStage6Phase}
              onHudChange={setStage6Hud}
              onCoinsDelta={handleCoinsDelta}
              onDashCooldownChange={setStage6DashCooldown}
              onToast={showToast}
            />}

            {stage6Phase === 'finished' && (
              <div
                style={{ backgroundColor: 'rgba(2, 6, 23, 0.84)' }}
                className="absolute inset-0 z-20 flex items-center justify-center p-4"
              >
                <div
                  style={{ backgroundColor: 'rgba(15, 23, 42, 0.96)' }}
                  className="border-2 border-amber-400 rounded-3xl p-5 md:p-6 max-w-md w-full text-center space-y-4 shadow-2xl"
                >
                  <Sparkles className="w-10 h-10 text-amber-400 mx-auto" />
                  <div>
                    <h3 className="text-xl md:text-2xl font-black text-amber-300">
                      XUDOYORXON O‘RDASIGA YETIB KELDINGIZ! (+300 🪙)
                    </h3>
                    <p className="text-xs text-emerald-300 font-bold mt-1">
                      6-Bosqich: Qo‘qon shahri muvaffaqiyatli yakunlandi · Jami: {coins} 🪙
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      onClick={() => startStage6('highway')}
                      className="py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5"
                    >
                      <RotateCcw className="w-4 h-4" /> Qayta o‘ynash
                    </button>
                    <button
                      onClick={() => startFerganaStage(6)}
                      className="py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs"
                    >
                      7-Bosqich: Dang‘ara →
                    </button>
                  </div>
                  <button
                    onClick={() => startStage4('beshariq_escape')}
                    className="w-full py-2 text-xs font-semibold text-cyan-300 hover:text-cyan-200"
                  >
                    ← 5-Bosqich: Beshariqqa qaytish
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-white/10 px-3 py-2 rounded-2xl">
            <div className="flex items-center gap-1.5 touch-none select-none">
              <button
                type="button"
                disabled={stage6Phase !== 'highway'}
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setStage6DpadHold('left', true);
                }}
                onPointerUp={() => setStage6DpadHold('left', false)}
                onPointerLeave={() => setStage6DpadHold('left', false)}
                onPointerCancel={() => setStage6DpadHold('left', false)}
                className="w-11 h-11 rounded-xl bg-slate-800 active:bg-amber-400 active:text-slate-950 disabled:opacity-40 font-black text-base flex items-center justify-center border border-white/15 touch-none select-none"
              >
                ◀
              </button>
              <button
                type="button"
                disabled={stage6Phase !== 'highway'}
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setStage6DpadHold('up', true);
                }}
                onPointerUp={() => setStage6DpadHold('up', false)}
                onPointerLeave={() => setStage6DpadHold('up', false)}
                onPointerCancel={() => setStage6DpadHold('up', false)}
                className="w-11 h-11 rounded-xl bg-slate-800 active:bg-amber-400 active:text-slate-950 disabled:opacity-40 font-black text-base flex items-center justify-center border border-white/15 touch-none select-none"
              >
                ▲
              </button>
              <button
                type="button"
                disabled={stage6Phase !== 'highway'}
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setStage6DpadHold('down', true);
                }}
                onPointerUp={() => setStage6DpadHold('down', false)}
                onPointerLeave={() => setStage6DpadHold('down', false)}
                onPointerCancel={() => setStage6DpadHold('down', false)}
                className="w-11 h-11 rounded-xl bg-slate-800 active:bg-amber-400 active:text-slate-950 disabled:opacity-40 font-black text-base flex items-center justify-center border border-white/15 touch-none select-none"
              >
                ▼
              </button>
              <button
                type="button"
                disabled={stage6Phase !== 'highway'}
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setStage6DpadHold('right', true);
                }}
                onPointerUp={() => setStage6DpadHold('right', false)}
                onPointerLeave={() => setStage6DpadHold('right', false)}
                onPointerCancel={() => setStage6DpadHold('right', false)}
                className="w-11 h-11 rounded-xl bg-slate-800 active:bg-amber-400 active:text-slate-950 disabled:opacity-40 font-black text-base flex items-center justify-center border border-white/15 touch-none select-none"
              >
                ▶
              </button>
            </div>

            <div className="flex items-center gap-2 touch-none">
              <button
                type="button"
                onClick={() => stage6ControlsRef.current?.toggleFrontView()}
                className="px-3 h-11 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-400/35 text-amber-200 font-bold text-xs flex items-center gap-1.5"
              >
                <Camera className="w-4 h-4" /> Yuz (C)
              </button>
              <button
                type="button"
                disabled={stage6Phase !== 'highway'}
                onPointerDown={() => stage6ControlsRef.current?.jump()}
                className="px-4 h-11 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 disabled:opacity-40 font-black text-xs flex items-center gap-1.5 shadow-lg"
              >
                <ArrowUp className="w-4 h-4" /> SAKRASH (Space)
              </button>
              <button
                type="button"
                disabled={
                  (stage6Phase !== 'highway') ||
                  stage6DashCooldown > 0
                }
                onClick={() => stage6ControlsRef.current?.dash()}
                className="px-4 h-11 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 disabled:opacity-40 font-black text-xs flex items-center gap-1.5 shadow-lg"
              >
                <Zap className="w-4 h-4" />{' '}
                {stage6DashCooldown > 0 ? `${stage6DashCooldown}s` : 'TEZLANISH (Shift)'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 9. STAGES 7 TO 20 (DANG'ARA SCENIC ROUTE, UCHKO'PRIK, MARG'ILON & STAGE 20 FARG'ONA CHESS FINAL) */}
      {screen === 'stage_fergana' &&
        (ferganaStageIdx === 6 && !dangaraRouteDone ? (
          <DangaraStage7View
            displayName={displayName}
            gender={gender}
            outfit={outfit}
            avatarUrl={avatarUrl}
            coins={coins}
            muted={muted}
            lang={lang}
            onToggleMute={() => setMuted((m) => !m)}
            onToggleLang={toggleLang}
            onOpenPassport={() => setShowPassportModal(true)}
            onOpenMap={() => setShowMapModal(true)}
            onOpenAdmin={() => setShowAdminModal(true)}
            onCoinsDelta={handleCoinsDelta}
            onComplete={() => {
              setDangaraRouteDone(true);
              markStageCompleted(6, true);
            }}
            onToast={showToast}
          />
        ) : ferganaStageIdx === 7 && !uchkoprikPart1Done ? (
          <UchkoprikStage8View
            displayName={displayName}
            gender={gender}
            outfit={outfit}
            avatarUrl={avatarUrl}
            coins={coins}
            muted={muted}
            lang={lang}
            onToggleMute={() => setMuted((m) => !m)}
            onToggleLang={toggleLang}
            onOpenPassport={() => setShowPassportModal(true)}
            onOpenMap={() => setShowMapModal(true)}
            onOpenAdmin={() => setShowAdminModal(true)}
            onCoinsDelta={handleCoinsDelta}
            onComplete={() => {
              setUchkoprikPart1Done(true);
            }}
            onToast={showToast}
          />
        ) : ferganaStageIdx === 7 && uchkoprikPart1Done && !uchkoprikPart2Done ? (
          <BuyrakStage8Part2View
            displayName={displayName}
            gender={gender}
            outfit={outfit}
            avatarUrl={avatarUrl}
            coins={coins}
            muted={muted}
            lang={lang}
            onToggleMute={() => setMuted((m) => !m)}
            onToggleLang={toggleLang}
            onOpenPassport={() => setShowPassportModal(true)}
            onOpenMap={() => setShowMapModal(true)}
            onOpenAdmin={() => setShowAdminModal(true)}
            onCoinsDelta={handleCoinsDelta}
            onComplete={() => {
              setUchkoprikPart2Done(true);
              markStageCompleted(7, true);
            }}
            onToast={showToast}
          />
        ) : (
          <FerganaQuickStageView
            stageIdx={ferganaStageIdx}
            stageNames={FERGANA_STAGES}
            displayName={displayName}
            gender={gender}
            avatarUrl={avatarUrl}
            coins={coins}
            muted={muted}
            lang={lang}
            completedStages={ferganaCompletedStages}
            controlsRef={ferganaControlsRef}
            onToggleMute={() => setMuted((m) => !m)}
            onToggleLang={toggleLang}
            onOpenPassport={() => setShowPassportModal(true)}
            onOpenMap={() => setShowMapModal(true)}
            onOpenAdmin={() => setShowAdminModal(true)}
            onExitToMenu={() => setScreen('register')}
            onCoinsDelta={handleCoinsDelta}
            onStageComplete={(idx) => markStageCompleted(idx, false)}
            onSelectStage={startFerganaStage}
            onToast={showToast}
          />
        ))}

      {/* 20-STAGE FERGANA MAP MODAL */}
      {showMapModal && (
        <div
          style={{ backgroundColor: 'rgba(2, 6, 23, 0.88)' }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div className="bg-slate-900 border-2 border-amber-400/60 rounded-3xl p-5 max-w-xl w-full max-h-[82vh] flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-amber-300">
                {copy.mapTitle}
              </h3>
              <button
                onClick={() => setShowMapModal(false)}
                className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
              >
                {copy.closeBtn}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 overflow-y-auto pr-1 text-xs">
              {FERGANA_STAGES.map((stage, idx) => {
                const isOnStage2 = screen === 'stage2';
                const isOnStage3 = screen === 'stage3';
                const isOnStage4 = screen === 'stage4';
                const isOnStage6 = screen === 'stage6';
                const isOnFergana = screen === 'stage_fergana';
                const completed =
                  adminKeysUnlocked ||
                  ferganaCompletedStages.includes(idx) ||
                  (idx === 0 &&
                    (screen === 'treasure' || isOnStage2 || isOnStage3 || isOnStage4 || isOnStage6 || isOnFergana)) ||
                  (idx === 1 && (isOnStage3 || isOnStage4 || isOnStage6 || isOnFergana)) ||
                  (idx === 2 && (isOnStage4 || isOnStage6 || isOnFergana)) ||
                  (idx === 3 && ((isOnStage4 && stage4Phase === 'finished') || isOnStage6 || isOnFergana)) ||
                  (idx === 4 && (isOnStage6 || isOnFergana)) ||
                  (idx === 5 && ((isOnStage6 && stage6Phase === 'finished') || isOnFergana));
                const active =
                  (idx === 0 && screen === 'game') ||
                  (idx === 1 && isOnStage2) ||
                  (idx === 2 && isOnStage3) ||
                  (idx === 3 && isOnStage4 && stage4Phase !== 'finished') ||
                  (idx === 5 && isOnStage6 && stage6Phase !== 'finished') ||
                  (idx >= 6 && isOnFergana && ferganaStageIdx === idx);
                const nextUp =
                  (idx === 1 && !isOnStage2 && !isOnStage3 && !isOnStage4 && !isOnStage6) ||
                  (idx === 2 && !isOnStage3 && !isOnStage4 && !isOnStage6) ||
                  (idx === 3 && !isOnStage4 && !isOnStage6) ||
                  (idx === 4 && isOnStage4 && stage4Phase === 'finished') ||
                  (idx === 5 && isOnStage4 && stage4Phase === 'finished') ||
                  (idx === 6 && isOnStage6 && stage6Phase === 'finished');
                return (
                  <div
                    key={stage}
                    className={`px-3 py-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                      completed || active
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-bold'
                        : nextUp
                        ? 'bg-amber-500/15 border-amber-400/50 text-amber-200 font-semibold'
                        : 'bg-white/5 border-white/10 text-slate-400'
                    }`}
                  >
                    <span className="truncate">
                      {DISTRICTS[idx]
                        ? `${DISTRICTS[idx].dishEmoji} ${DISTRICTS[idx].number}. ${lang === 'uz' ? DISTRICTS[idx].nameUz : DISTRICTS[idx].nameEn}`
                        : stage}{' '}
                      {completed ? '✓' : active ? (lang === 'uz' ? '· Faol' : '· Active') : nextUp ? (lang === 'uz' ? '· Keyingi' : '· Next') : ''}
                    </span>
                    {idx === 0 && screen !== 'game' && (
                      <button
                        onClick={() => {
                          setShowMapModal(false);
                          resetRunState();
                          setScreen('game');
                        }}
                        className="px-2 py-0.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] shrink-0"
                      >
                        O‘tish
                      </button>
                    )}
                    {idx === 1 && !isOnStage2 && (
                      <button
                        onClick={() => {
                          setShowMapModal(false);
                          startStage2();
                        }}
                        className="px-2 py-0.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] shrink-0"
                      >
                        O‘tish
                      </button>
                    )}
                    {idx === 2 && !isOnStage3 && (
                      <button
                        onClick={() => {
                          setShowMapModal(false);
                          startStage3();
                        }}
                        className="px-2 py-0.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] shrink-0"
                      >
                        O‘tish
                      </button>
                    )}
                    {idx === 3 && !isOnStage4 && (
                      <button
                        onClick={() => {
                          setShowMapModal(false);
                          startStage4();
                        }}
                        className="px-2 py-0.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] shrink-0"
                      >
                        O‘tish
                      </button>
                    )}
                    {idx === 4 && (
                      <button
                        onClick={() => {
                          setShowMapModal(false);
                          startStage4('beshariq_escape');
                        }}
                        className="px-2 py-0.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] shrink-0"
                      >
                        O‘tish
                      </button>
                    )}
                    {idx === 5 && !isOnStage6 && (
                      <button
                        onClick={() => {
                          setShowMapModal(false);
                          startStage6('highway');
                        }}
                        className="px-2 py-0.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] shrink-0"
                      >
                        O‘tish
                      </button>
                    )}
                    {idx >= 6 && !(isOnFergana && ferganaStageIdx === idx) && (
                      <button
                        onClick={() => {
                          setShowMapModal(false);
                          startFerganaStage(idx);
                        }}
                        className="px-2 py-0.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] shrink-0"
                      >
                        O‘tish
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ADMIN / STAGE SELECTOR PANEL (Hotkey: 0) */}
      {showAdminModal && (
        <AdminPanel
          lang={lang}
          adminKeysUnlocked={adminKeysUnlocked}
          onClose={() => setShowAdminModal(false)}
          onAddCoins={() => {
            setCoins((c) => c + 1000);
            playSound('coin', muted);
            showToast('🪙 +1000 tanga qo‘shildi!');
          }}
          onUnlockAll={handleAdminUnlockAll}
          onCompleteCurrent={handleAdminCompleteCurrent}
          onJumpStage1={() => {
            resetRunState();
            setScreen('game');
          }}
          onJumpStage1Treasure={() => setScreen('treasure')}
          onJumpStage2={(phase) => startStage2(phase)}
          onJumpStage3={(phase) => startStage3(phase)}
          onJumpStage4={(phase) => startStage4(phase)}
          onJumpStage6={(phase) => startStage6(phase)}
          onJumpFerganaStage={(idx) => startFerganaStage(idx)}
        />
      )}

      {/* UZLAND HOSPITALITY REWARD CARD (Stages 1–19 Green Tea + Dish, Stage 20 Grand Prize Plov) */}
      {hospitalityStageIdx !== null && (
        <RewardModal
          stageIdx={hospitalityStageIdx}
          lang={lang}
          muted={muted}
          totalCompleted={ferganaCompletedStages.length}
          onOpenPassport={() => setShowPassportModal(true)}
          onClose={() => setHospitalityStageIdx(null)}
          onContinue={() => {
            const idx = hospitalityStageIdx;
            setHospitalityStageIdx(null);
            if (idx === 0) return;
            if (idx === 1) startStage3('village_road');
            else if (idx === 2) startStage3('bicycle_furqat');
            else if (idx === 3 || idx === 4) startStage6('highway');
            else if (idx === 5) startFerganaStage(6);
            else if (idx < 19) startFerganaStage(idx + 1);
            else setScreen('register');
          }}
        />
      )}

      {/* UZLAND TOURIST PASSPORT MODAL (Food, Green Tea & 20 District Landmarks) */}
      {showPassportModal && (
        <TouristPassport
          lang={lang}
          completedStages={ferganaCompletedStages}
          onClose={() => setShowPassportModal(false)}
          onJumpToStage={enterStage}
        />
      )}
    </div>
  );
}
