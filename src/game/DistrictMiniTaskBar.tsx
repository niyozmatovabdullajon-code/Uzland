import React, { useState } from 'react';
import { CheckCircle2, Flame, Sparkles } from 'lucide-react';
import { Lang } from '../data/districtsData';
import { TandoorGame } from '../components/minigames/TandoorGame';
import { playSound } from './sound';
import { triggerHaptic } from './haptics';

interface DistrictMiniTaskBarProps {
  mode: 'yaypan_somsa' | 'furqat_herbs';
  lang: Lang;
  muted: boolean;
  onCoinsDelta: (delta: number) => void;
  onToast: (msg: string) => void;
}

const TASKS = {
  yaypan_somsa: {
    titleUz: '🥟 Yaypan Tandir Somsa masalliqlari va meros topishmog‘i',
    titleEn: '🥟 Yaypan Tandir Somsa Ingredients & Heritage Riddle',
    dishUz: 'Yaypan Tandir Somsasi',
    dishEn: 'Yaypan Tandir Somsa',
    items: [
      { id: 'flour', uz: 'Un', en: 'Flour', emoji: '🌾' },
      { id: 'meat', uz: 'Go‘sht', en: 'Meat', emoji: '🥩' },
      { id: 'onion', uz: 'Piyoz', en: 'Onion', emoji: '🧅' },
      { id: 'cumin', uz: 'Zira', en: 'Cumin', emoji: '🌿' },
    ],
    riddleUz: 'Yaypan qaysi tumanning markazi?',
    riddleEn: 'Yaypan is the center of which district?',
    optionsUz: ['O‘zbekiston tumani', 'Quva tumani'],
    optionsEn: ['Uzbekistan District', 'Quva District'],
    reward: 80,
  },
  furqat_herbs: {
    titleUz: '🥬 Navbahor ko‘prigi · Ko‘k somsa ko‘katlari',
    titleEn: '🥬 Navbahor Canal Bridge · Ko‘k Somsa Herbs',
    dishUz: 'Furqat Ko‘k Somsasi',
    dishEn: 'Furqat Ko‘k Somsa',
    items: [
      { id: 'spinach', uz: 'Ismaloq', en: 'Spinach', emoji: '🥬' },
      { id: 'scallion', uz: 'Ko‘k piyoz', en: 'Scallion', emoji: '🧅' },
      { id: 'mint', uz: 'Yalpiz', en: 'Mint', emoji: '🌿' },
      { id: 'basil', uz: 'Rayhon', en: 'Basil', emoji: '🍃' },
    ],
    riddleUz: 'Furqat tumani kimning nomi bilan atalgan?',
    riddleEn: 'Who is Furqat District named after?',
    optionsUz: ['Shoir Zokirjon Furqat', 'Astronom Ulug‘bek'],
    optionsEn: ['Poet Zokirjon Furqat', 'Astronomer Ulugbek'],
    reward: 80,
  },
} as const;

export const DistrictMiniTaskBar: React.FC<DistrictMiniTaskBarProps> = ({
  mode,
  lang,
  muted,
  onCoinsDelta,
  onToast,
}) => {
  const cfg = TASKS[mode];
  const [collected, setCollected] = useState<string[]>([]);
  const [riddleDone, setRiddleDone] = useState(false);
  const [showTandoor, setShowTandoor] = useState(false);

  const toggleCollect = (id: string, label: string) => {
    if (collected.includes(id)) return;
    const next = [...collected, id];
    setCollected(next);
    onCoinsDelta(15);
    playSound('coin', muted);
    triggerHaptic('coin');
    onToast(
      lang === 'uz'
        ? `✓ ${label} yig‘ildi! (+15 🪙)`
        : `✓ Collected ${label}! (+15 🪙)`
    );
  };

  const answerRiddle = (idx: number) => {
    if (riddleDone) return;
    if (idx === 0) {
      setRiddleDone(true);
      onCoinsDelta(cfg.reward);
      playSound('win', muted);
      triggerHaptic('win');
      onToast(
        lang === 'uz'
          ? `🎉 To‘g‘ri javob! +${cfg.reward} 🪙 mukofot!`
          : `🎉 Correct! +${cfg.reward} 🪙 bonus!`
      );
    } else {
      playSound('lose', muted);
      onToast(lang === 'uz' ? 'Yana bir bor urining!' : 'Try again!');
    }
  };

  const allDone = collected.length === cfg.items.length && riddleDone;

  return (
    <>
      <div className="bg-slate-900/95 border border-emerald-500/45 px-4 py-2.5 rounded-2xl flex flex-wrap items-center justify-between gap-2.5 text-xs sm:text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-extrabold text-emerald-200 mr-1 whitespace-nowrap">
            {lang === 'uz' ? cfg.titleUz : cfg.titleEn}
          </span>
          {cfg.items.map((item) => {
            const got = collected.includes(item.id);
            const label = lang === 'uz' ? item.uz : item.en;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleCollect(item.id, label)}
                className={`px-2.5 py-1.5 rounded-xl border font-bold whitespace-nowrap shrink-0 cursor-pointer transition flex items-center gap-1.5 ${
                  got
                    ? 'bg-emerald-500/25 border-emerald-400/70 text-emerald-100'
                    : 'bg-slate-800 hover:bg-amber-400 hover:text-slate-950 border-white/15 text-amber-100'
                }`}
              >
                <span>{item.emoji}</span>
                <span>{label}</span>
                {got && <CheckCircle2 className="w-3.5 h-3.5" />}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setShowTandoor(true)}
            className="px-3 py-1.5 rounded-xl bg-orange-500/25 hover:bg-orange-400 hover:text-slate-950 border border-orange-400/65 text-orange-100 font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition flex items-center gap-1.5"
          >
            <Flame className="w-4 h-4" />
            {lang === 'uz' ? 'Tandir o‘yini' : 'Bake in Tandoor'}
          </button>
        </div>

        {!riddleDone ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-amber-200 font-bold whitespace-nowrap">
              {lang === 'uz' ? cfg.riddleUz : cfg.riddleEn}
            </span>
            {(lang === 'uz' ? cfg.optionsUz : cfg.optionsEn).map((opt, idx) => (
              <button
                key={opt}
                type="button"
                onClick={() => answerRiddle(idx)}
                className="px-3 py-1.5 rounded-xl bg-sky-500/25 hover:bg-sky-400 hover:text-slate-950 border border-sky-400/60 text-sky-100 font-bold whitespace-nowrap shrink-0 cursor-pointer transition"
              >
                {opt}
              </button>
            ))}
          </div>
        ) : (
          <span className="inline-flex items-center gap-1.5 font-extrabold text-amber-200 whitespace-nowrap shrink-0">
            <Sparkles className="w-4 h-4" />
            {allDone
              ? lang === 'uz'
                ? 'Vazifa bajarildi!'
                : 'Task Complete!'
              : lang === 'uz'
              ? 'Topishmoq topildi!'
              : 'Riddle Solved!'}
          </span>
        )}
      </div>

      {showTandoor && (
        <TandoorGame
          lang={lang}
          muted={muted}
          dishTitleUz={cfg.dishUz}
          dishTitleEn={cfg.dishEn}
          onClose={() => setShowTandoor(false)}
          onComplete={(bonus) => {
            setShowTandoor(false);
            onCoinsDelta(bonus);
            onToast(
              lang === 'uz'
                ? `🔥 ${cfg.dishUz} pishirildi! (+${bonus} 🪙)`
                : `🔥 Baked ${cfg.dishEn}! (+${bonus} 🪙)`
            );
          }}
        />
      )}
    </>
  );
};
