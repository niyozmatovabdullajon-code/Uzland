import React from 'react';
import {
  DISTRICTS,
  FERGANA_STAGE_LABELS,
  Lang,
  SEASON_THEMES,
  UI_COPY,
} from '../../data/districtsData';
import type { Stage2Target } from '../../game3d/OqmasjidStage2View';
import type { Stage3Target } from '../../game3d/YaypanStage3View';
import type { Stage4Target } from '../../game3d/FurqatStage4View';
import type { Stage6Target } from '../../game3d/QoqonStage6View';

interface AdminPanelProps {
  lang: Lang;
  adminKeysUnlocked: boolean;
  onClose: () => void;
  onAddCoins: () => void;
  onUnlockAll: () => void;
  onCompleteCurrent: () => void;
  onJumpStage1: () => void;
  onJumpStage1Treasure: () => void;
  onJumpStage2: (phase: Stage2Target) => void;
  onJumpStage3: (phase: Stage3Target) => void;
  onJumpStage4: (phase: Stage4Target) => void;
  onJumpStage6: (phase: Stage6Target) => void;
  onJumpFerganaStage: (stageIdx: number) => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  lang,
  adminKeysUnlocked,
  onClose,
  onAddCoins,
  onUnlockAll,
  onCompleteCurrent,
  onJumpStage1,
  onJumpStage1Treasure,
  onJumpStage2,
  onJumpStage3,
  onJumpStage4,
  onJumpStage6,
  onJumpFerganaStage,
}) => {
  const copy = UI_COPY[lang];

  return (
    <div
      style={{ backgroundColor: 'rgba(2, 6, 23, 0.88)' }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-5"
    >
      <div className="bg-slate-900 border-2 border-amber-400/70 rounded-3xl p-4 md:p-6 max-w-3xl w-full max-h-[88vh] flex flex-col gap-4 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div>
            <h3 className="text-base md:text-lg font-black text-amber-300">
              ⚙️ {copy.adminTitle}
            </h3>
            <p className="text-[11px] text-slate-300">
              {copy.adminSubtitle} · <b className="text-amber-200">0</b>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
          >
            {copy.closeBtn} (Esc)
          </button>
        </div>

        <div className="overflow-y-auto space-y-4 pr-1">
          {/* Instant Testing Tools */}
          <div className="space-y-2">
            <div className="text-[11px] font-black uppercase tracking-wider text-cyan-300">
              {lang === 'uz' ? 'Tezkor Admin Vositalari' : 'Instant Admin Tools'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={onAddCoins}
                className="py-2.5 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow cursor-pointer"
              >
                🪙 +1000 Coins
              </button>
              <button
                type="button"
                onClick={onUnlockAll}
                className={`py-2.5 px-3 rounded-xl font-black text-xs border shadow cursor-pointer ${
                  adminKeysUnlocked
                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                    : 'bg-sky-500 hover:bg-sky-400 border-sky-300 text-slate-950'
                }`}
              >
                🚲🔑 Unlock Bicycle & All Keys {adminKeysUnlocked ? '✓' : ''}
              </button>
              <button
                type="button"
                onClick={onCompleteCurrent}
                className="py-2.5 px-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-xs shadow cursor-pointer"
              >
                ⚡ Complete Current Stage Now
              </button>
            </div>
          </div>

          {/* Direct 3D Stage & Scene Teleport */}
          <div className="space-y-2">
            <div className="text-[11px] font-black uppercase tracking-wider text-amber-300">
              1–5 {lang === 'uz' ? 'Bosqichlar · 3D Sahna va Yo‘llarga Teleport' : 'Stages · 3D Scene Teleport'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-left text-xs">
              <button
                type="button"
                onClick={() => { onClose(); onJumpStage1(); }}
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-amber-400 hover:text-slate-950 border border-white/10 font-bold transition-colors cursor-pointer"
              >
                <div className="text-[10px] text-amber-300 font-black">STAGE 1</div>
                Nursux Village (Maze & Parol)
              </button>
              <button
                type="button"
                onClick={() => { onClose(); onJumpStage1Treasure(); }}
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-amber-400 hover:text-slate-950 border border-white/10 font-bold transition-colors cursor-pointer"
              >
                <div className="text-[10px] text-amber-300 font-black">STAGE 1 TREASURE</div>
                Nursux Xazina Ekrani
              </button>
              <button
                type="button"
                onClick={() => { onClose(); onJumpStage2('road'); }}
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-amber-400 hover:text-slate-950 border border-white/10 font-bold transition-colors cursor-pointer"
              >
                <div className="text-[10px] text-emerald-300 font-black">STAGE 2 ROAD</div>
                Nursux → Islom → Choyxona → Oqmasjid
              </button>
              <button
                type="button"
                onClick={() => { onClose(); onJumpStage2('sochqi'); }}
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-amber-400 hover:text-slate-950 border border-white/10 font-bold transition-colors cursor-pointer"
              >
                <div className="text-[10px] text-emerald-300 font-black">STAGE 2 ARENA</div>
                Oqmasjid Wedding (Sochqi Terish)
              </button>
              <button
                type="button"
                onClick={() => { onClose(); onJumpStage3('village_road'); }}
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-amber-400 hover:text-slate-950 border border-white/10 font-bold transition-colors cursor-pointer"
              >
                <div className="text-[10px] text-sky-300 font-black">STAGE 3 ROAD</div>
                7-Maktab → Moyka → Masjid → Temirxona → Highway
              </button>
              <button
                type="button"
                onClick={() => { onClose(); onJumpStage3('highway'); }}
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-amber-400 hover:text-slate-950 border border-white/10 font-bold transition-colors cursor-pointer"
              >
                <div className="text-[10px] text-sky-300 font-black">STAGE 3 HIGHWAY</div>
                Yaypan Subway Highway (60s)
              </button>
              <button
                type="button"
                onClick={() => { onClose(); onJumpStage3('park_explore'); }}
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-amber-400 hover:text-slate-950 border border-white/10 font-bold transition-colors cursor-pointer"
              >
                <div className="text-[10px] text-sky-300 font-black">STAGE 3 PARK</div>
                Yaypan Bog‘i (Muzqaymoq, Haykal & Yostiq Jangi)
              </button>
              <button
                type="button"
                onClick={() => { onClose(); onJumpStage3('bicycle_furqat'); }}
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-amber-400 hover:text-slate-950 border border-white/10 font-bold transition-colors cursor-pointer"
              >
                <div className="text-[10px] text-cyan-300 font-black">STAGE 4 ROAD</div>
                Yaypan → Usmonov&apos;s School → Furqat → Navbahor
              </button>
              <button
                type="button"
                onClick={() => { onClose(); onJumpStage4('tug_intro'); }}
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-amber-400 hover:text-slate-950 border border-white/10 font-bold transition-colors cursor-pointer"
              >
                <div className="text-[10px] text-cyan-300 font-black">STAGE 4 ARENA</div>
                Navbahor Arqon Tortish & Oqsoqol Sinovi
              </button>
              <button
                type="button"
                onClick={() => { onClose(); onJumpStage4('beshariq_escape'); }}
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-amber-400 hover:text-slate-950 border border-white/10 font-bold transition-colors sm:col-span-2 cursor-pointer"
              >
                <div className="text-[10px] text-rose-300 font-black">STAGE 5 ROAD</div>
                Tomosha → Vatan → Maktab → Buvim → Gilam/Poyezd → Beshariq
              </button>
              <button
                type="button"
                onClick={() => { onClose(); onJumpStage4('beshariq_park'); }}
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-amber-400 hover:text-slate-950 border border-white/10 font-bold transition-colors cursor-pointer"
              >
                <div className="text-[10px] text-rose-300 font-black">STAGE 5 PARK</div>
                Beshariq Bog‘i (Oq terakmi, ko‘k terak)
              </button>
            </div>
          </div>

          {/* Stages 6 to 20 Quick Jump */}
          <div className="space-y-2">
            <div className="text-[11px] font-black uppercase tracking-wider text-purple-300">
              6–20 {lang === 'uz' ? 'Bosqichlar · Tezkor O‘tish (Qo‘qon → Dang‘ara → Farg‘ona Finali)' : 'Stages · Quick Jump'}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              <button
                type="button"
                onClick={() => { onClose(); onJumpStage6('highway'); }}
                className="p-2.5 rounded-xl bg-purple-500/20 hover:bg-amber-400 hover:text-slate-950 border border-purple-400/50 font-black text-left transition-colors cursor-pointer"
              >
                🏰 6. Qo‘qon (3D)
              </button>
              <button
                type="button"
                onClick={() => { onClose(); onJumpStage6('bekobod_school'); }}
                className="p-2.5 rounded-xl bg-purple-500/20 hover:bg-amber-400 hover:text-slate-950 border border-purple-400/50 font-black text-left transition-colors cursor-pointer"
              >
                🏫 6. Bekobod Maktabi
              </button>
              <button
                type="button"
                onClick={() => { onClose(); onJumpStage6('qoqon_city'); }}
                className="p-2.5 rounded-xl bg-purple-500/20 hover:bg-amber-400 hover:text-slate-950 border border-purple-400/50 font-black text-left transition-colors cursor-pointer"
              >
                🕌 6. Xudoyorxon O‘rdasi
              </button>
              <button
                type="button"
                onClick={() => { onClose(); onJumpFerganaStage(6); }}
                className="p-2.5 rounded-xl bg-purple-500/20 hover:bg-amber-400 hover:text-slate-950 border border-purple-400/50 font-black text-left transition-colors cursor-pointer"
              >
                🍈 7. Dang‘ara
              </button>
              <button
                type="button"
                onClick={() => { onClose(); onJumpFerganaStage(10); }}
                className="p-2.5 rounded-xl bg-sky-500/20 hover:bg-amber-400 hover:text-slate-950 border border-sky-400/50 font-black text-left transition-colors cursor-pointer"
              >
                🏺 11. Rishton (Pottery)
              </button>
              <button
                type="button"
                onClick={() => { onClose(); onJumpFerganaStage(16); }}
                className="p-2.5 rounded-xl bg-purple-500/20 hover:bg-amber-400 hover:text-slate-950 border border-purple-400/50 font-black text-left transition-colors cursor-pointer"
              >
                🧣 17. Marg‘ilon (Silk)
              </button>
              <button
                type="button"
                onClick={() => { onClose(); onJumpFerganaStage(19); }}
                className="p-2.5 rounded-xl bg-amber-500/25 hover:bg-amber-400 hover:text-slate-950 border border-amber-400 font-black text-left transition-colors sm:col-span-3 cursor-pointer"
              >
                ♟️ 20. Farg‘ona Chess Final (Grand Prize Plov)
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {FERGANA_STAGE_LABELS.slice(5).map((label, offset) => {
                const idx = offset + 5;
                const d = DISTRICTS[idx];
                const seasonEmoji = d ? SEASON_THEMES[d.season].emoji : '';
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      onClose();
                      if (idx === 5) onJumpStage6('highway');
                      else onJumpFerganaStage(idx);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-amber-400 hover:text-slate-950 border border-white/10 text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    {d
                      ? `${seasonEmoji} ${d.dishEmoji} ${d.number}. ${lang === 'uz' ? d.nameUz : d.nameEn}`
                      : label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
