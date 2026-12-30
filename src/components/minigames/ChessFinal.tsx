import React from 'react';
import { Crown, RotateCcw, Sparkles } from 'lucide-react';
import { Lang, UI_COPY } from '../../data/districtsData';
import { playSound } from '../../game/sound';

export interface ChessPiece {
  id: string;
  color: 'w' | 'b';
  type: 'K' | 'Q' | 'R' | 'B' | 'P';
  r: number;
  c: number;
}

export const INITIAL_CHESS_FINAL: ChessPiece[] = [
  { id: 'bk', color: 'b', type: 'K', r: 0, c: 7 },
  { id: 'br', color: 'b', type: 'R', r: 0, c: 5 },
  { id: 'bp1', color: 'b', type: 'P', r: 1, c: 5 },
  { id: 'bp2', color: 'b', type: 'P', r: 1, c: 6 },
  { id: 'wk', color: 'w', type: 'K', r: 7, c: 6 },
  { id: 'wr', color: 'w', type: 'R', r: 7, c: 4 },
  { id: 'wq', color: 'w', type: 'Q', r: 3, c: 5 },
  { id: 'wb', color: 'w', type: 'B', r: 5, c: 3 },
  { id: 'wp1', color: 'w', type: 'P', r: 6, c: 6 },
  { id: 'wp2', color: 'w', type: 'P', r: 6, c: 7 },
];

function pieceGlyph(p: ChessPiece): string {
  if (p.color === 'w') {
    if (p.type === 'K') return '♔';
    if (p.type === 'Q') return '♕';
    if (p.type === 'R') return '♖';
    if (p.type === 'B') return '♗';
    return '♙';
  }
  if (p.type === 'K') return '♚';
  if (p.type === 'Q') return '♛';
  if (p.type === 'R') return '♜';
  if (p.type === 'B') return '♝';
  return '♟';
}

export function isLegalWhiteMove(
  piece: ChessPiece,
  tr: number,
  tc: number,
  board: ChessPiece[]
): boolean {
  if (piece.r === tr && piece.c === tc) return false;
  const target = board.find((x) => x.r === tr && x.c === tc);
  if (target && target.color === 'w') return false;

  const dr = tr - piece.r;
  const dc = tc - piece.c;
  const adr = Math.abs(dr);
  const adc = Math.abs(dc);

  const pathClear = () => {
    const sr = Math.sign(dr);
    const sc = Math.sign(dc);
    let r = piece.r + sr;
    let c = piece.c + sc;
    while (r !== tr || c !== tc) {
      if (board.some((x) => x.r === r && x.c === c)) return false;
      r += sr;
      c += sc;
    }
    return true;
  };

  if (piece.type === 'Q') return (dr === 0 || dc === 0 || adr === adc) && pathClear();
  if (piece.type === 'R') return (dr === 0 || dc === 0) && pathClear();
  if (piece.type === 'B') return adr === adc && pathClear();
  if (piece.type === 'K') return adr <= 1 && adc <= 1;
  if (piece.type === 'P') {
    if (dc === 0 && dr === -1 && !target) return true;
    if (adc === 1 && dr === -1 && target && target.color === 'b') return true;
  }
  return false;
}

interface ChessFinalProps {
  lang: Lang;
  muted: boolean;
  won: boolean;
  landmarkName: string;
  descText: string;
  pieces: ChessPiece[];
  selectedId: string | null;
  chessStatus: string;
  onSelectPiece: (id: string | null) => void;
  onSetPieces: React.Dispatch<React.SetStateAction<ChessPiece[]>>;
  onSetStatus: (msg: string) => void;
  onWin: () => void;
  onReplay: () => void;
  onShowGrandPrize: () => void;
}

export const ChessFinal: React.FC<ChessFinalProps> = ({
  lang,
  muted,
  won,
  landmarkName,
  descText,
  pieces,
  selectedId,
  chessStatus,
  onSelectPiece,
  onSetPieces,
  onSetStatus,
  onWin,
  onReplay,
  onShowGrandPrize,
}) => {
  const copy = UI_COPY[lang];

  const handleCellClick = (r: number, c: number) => {
    if (won) return;
    const clickedPiece = pieces.find((p) => p.r === r && p.c === c);
    if (clickedPiece && clickedPiece.color === 'w') {
      onSelectPiece(clickedPiece.id);
      playSound('step', muted);
      return;
    }

    const sel = pieces.find((p) => p.id === selectedId);
    if (!sel) return;

    if (!isLegalWhiteMove(sel, r, c, pieces)) {
      playSound('lose', muted);
      onSetStatus(
        lang === 'uz'
          ? 'Bu yurish qoidaga to‘g‘ri kelmadi. Farzin (♕ f5) yoki boshqa donani tanlang!'
          : 'Illegal move. Select the Queen (♕ f5) or another white piece!'
      );
      return;
    }

    if (sel.id === 'wq' && r === 1 && c === 7) {
      onSetPieces((prev) =>
        prev.map((p) => (p.id === 'wq' ? { ...p, r: 1, c: 7 } : p))
      );
      onSelectPiece(null);
      onSetStatus(
        lang === 'uz'
          ? '👑 SHOH VA MOT! Qh7# — Siz Farg‘ona Shahri Shaxmat Finalida g‘olib chiqdingiz!'
          : '👑 CHECKMATE! Qh7# — You won the Fergana City Chess Final!'
      );
      onWin();
      return;
    }

    playSound('alert', muted);
    onSetStatus(
      lang === 'uz'
        ? 'Raqib shohi qochib qoldi! 1 yurishda Mot (Qh7#) qo‘yish uchun qayta urining.'
        : 'Not checkmate! Try moving the Queen to h7 (Qh7#).'
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center pt-1">
      <div className="flex flex-col items-center gap-2.5">
        <div className="grid grid-cols-8 border-4 border-amber-500/70 rounded-xl overflow-hidden shadow-2xl w-full max-w-[340px] aspect-square">
          {Array.from({ length: 64 }).map((_, i) => {
            const r = Math.floor(i / 8);
            const c = i % 8;
            const dark = (r + c) % 2 === 1;
            const piece = pieces.find((p) => p.r === r && p.c === c);
            const isSel = piece && piece.id === selectedId;
            const selPiece = pieces.find((p) => p.id === selectedId);
            const canMoveHere =
              !won && selPiece ? isLegalWhiteMove(selPiece, r, c, pieces) : false;

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => handleCellClick(r, c)}
                className={`relative flex items-center justify-center text-2xl md:text-3xl transition-colors cursor-pointer ${
                  isSel
                    ? 'bg-amber-400 text-slate-950'
                    : dark
                    ? 'bg-amber-900/90 hover:bg-amber-800'
                    : 'bg-amber-100/90 hover:bg-amber-200'
                }`}
              >
                {piece && (
                  <span
                    className={
                      piece.color === 'w'
                        ? 'text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)]'
                        : 'text-slate-950'
                    }
                  >
                    {pieceGlyph(piece)}
                  </span>
                )}
                {canMoveHere && !piece && (
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                )}
              </button>
            );
          })}
        </div>
        <div className="text-[11px] text-amber-200/85 font-semibold">
          a b c d e f g h · {landmarkName}
        </div>
      </div>

      <div className="space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-300 text-xs font-black">
          <Crown className="w-4 h-4" /> {copy.chessTitle}
        </div>
        <h2 className="text-2xl md:text-3xl font-black text-amber-300 leading-tight">
          {lang === 'uz'
            ? 'Farg‘ona Grandmasteriga Qarshi Final!'
            : 'Final Match Against the Fergana Grandmaster!'}
        </h2>
        <p className="text-sm text-stone-200 leading-relaxed">{descText}</p>
        <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-cyan-500/40 text-xs md:text-sm font-bold text-cyan-200">
          ♟️ {chessStatus}
        </div>

        {won ? (
          <div className="p-4 rounded-2xl bg-emerald-500/20 border-2 border-emerald-400 space-y-3 text-center">
            <Sparkles className="w-8 h-8 text-amber-300 mx-auto" />
            <div className="text-lg font-black text-amber-300">
              {copy.grandPrizeTitle}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onShowGrandPrize}
                className="py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
              >
                🍛 {lang === 'uz' ? 'Sovrinni ko‘rish' : 'View Grand Prize'}
              </button>
              <button
                type="button"
                onClick={onReplay}
                className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> {copy.replayBtn}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                onSetPieces(INITIAL_CHESS_FINAL);
                onSelectPiece('wq');
                onSetStatus(
                  lang === 'uz'
                    ? 'Maslahat: Farzinni (♕ f5) h7 katagiga yuring!'
                    : 'Hint: Move the Queen (♕ f5) to h7!'
                );
              }}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-amber-200 cursor-pointer"
            >
              💡 {lang === 'uz' ? 'Maslahat (Qh7#)' : 'Hint (Qh7#)'}
            </button>
            <button
              type="button"
              onClick={onReplay}
              className="px-4 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 inline mr-1" />
              {copy.chessReset}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
