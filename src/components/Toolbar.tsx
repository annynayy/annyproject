import React, { useState } from 'react';
import {
  ArrowUpRight,
  Circle,
  Eraser,
  Grid3x3,
  Hand,
  Highlighter,
  Minus,
  MousePointer2,
  Pen,
  Plus,
  RotateCcw,
  Square,
  Trash2,
  Type,
} from 'lucide-react';
import type { PaperPattern, ToolType } from '../types/scratchpad';

interface ToolbarProps {
  tool: ToolType;
  color: string;
  highlighterColor: string;
  strokeWidth: number;
  paperPattern: PaperPattern;
  scale: number;
  canClear: boolean;
  onSelectTool: (tool: ToolType) => void;
  onSelectColor: (color: string) => void;
  onSelectHighlighterColor: (color: string) => void;
  onSelectStrokeWidth: (width: number) => void;
  onSelectPaperPattern: (pattern: PaperPattern) => void;
  onZoomChange: (nextScale: number) => void;
  onResetView: () => void;
  onClearSheet: () => void;
}

const PEN_COLORS = [
  { id: '#0F172A', label: 'Tinta Utama', swatchClass: 'bg-slate-900 dark:bg-slate-100' },
  { id: '#1D4ED8', label: 'Biru Pena', swatchClass: 'bg-blue-700 dark:bg-blue-400' },
  { id: '#DC2626', label: 'Merah Koreksi', swatchClass: 'bg-red-600 dark:bg-red-400' },
  { id: '#059669', label: 'Hijau', swatchClass: 'bg-emerald-600 dark:bg-emerald-400' },
  { id: '#D97706', label: 'Oranye', swatchClass: 'bg-amber-600 dark:bg-amber-400' },
];

const HIGHLIGHTER_COLORS = [
  { id: '#FACC15', label: 'Stabilo Kuning', swatchClass: 'bg-yellow-400' },
  { id: '#38BDF8', label: 'Stabilo Biru', swatchClass: 'bg-sky-400' },
  { id: '#4ADE80', label: 'Stabilo Hijau', swatchClass: 'bg-green-400' },
  { id: '#F472B6', label: 'Stabilo Pink', swatchClass: 'bg-pink-400' },
];

const TOOLS: { id: ToolType; label: string; shortcut: string; icon: React.ReactNode }[] = [
  { id: 'select', label: 'Pilih & Geser (2× klik utk ketik)', shortcut: 'V', icon: <MousePointer2 className="w-4 h-4" /> },
  { id: 'text', label: 'Ketik Hitungan & Simbol', shortcut: 'T', icon: <Type className="w-4 h-4" /> },
  { id: 'pen', label: 'Pulpen', shortcut: 'P', icon: <Pen className="w-4 h-4" /> },
  { id: 'highlighter', label: 'Stabilo', shortcut: 'H', icon: <Highlighter className="w-4 h-4" /> },
  { id: 'line', label: 'Garis', shortcut: 'L', icon: <Minus className="w-4 h-4 -rotate-45" /> },
  { id: 'arrow', label: 'Panah', shortcut: 'A', icon: <ArrowUpRight className="w-4 h-4" /> },
  { id: 'rect', label: 'Kotak', shortcut: 'R', icon: <Square className="w-4 h-4" /> },
  { id: 'circle', label: 'Lingkaran', shortcut: 'C', icon: <Circle className="w-4 h-4" /> },
  { id: 'eraser', label: 'Hapus Goresan', shortcut: 'E', icon: <Eraser className="w-4 h-4" /> },
  { id: 'pan', label: 'Geser Kanvas', shortcut: 'Spasi', icon: <Hand className="w-4 h-4" /> },
];

const WIDTHS = [
  { value: 2, label: 'Tipis', dotSize: 'w-1.5 h-1.5' },
  { value: 3.5, label: 'Sedang', dotSize: 'w-2.5 h-2.5' },
  { value: 6, label: 'Tebal', dotSize: 'w-3.5 h-3.5' },
];

const PATTERNS: { id: PaperPattern; label: string }[] = [
  { id: 'grid', label: 'Kotak' },
  { id: 'dots', label: 'Titik' },
  { id: 'lined', label: 'Garis' },
  { id: 'plain', label: 'Polos' },
];

export const Toolbar: React.FC<ToolbarProps> = ({
  tool,
  color,
  highlighterColor,
  strokeWidth,
  paperPattern,
  scale,
  canClear,
  onSelectTool,
  onSelectColor,
  onSelectHighlighterColor,
  onSelectStrokeWidth,
  onSelectPaperPattern,
  onZoomChange,
  onResetView,
  onClearSheet,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  const activeColors = tool === 'highlighter' ? HIGHLIGHTER_COLORS : PEN_COLORS;
  const selectedColor = tool === 'highlighter' ? highlighterColor : color;

  return (
    <>
      {/* Main Drawing Tool Dock (Left rail on desktop, bottom bar on mobile) */}
      <aside
        aria-label="Alat Coret"
        className="absolute z-20 left-3 bottom-3 right-3 md:right-auto md:bottom-auto md:top-4 md:left-4 flex md:flex-col items-center gap-1.5 p-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-sm overflow-x-auto md:overflow-visible thin-scrollbar"
      >
        <div className="flex md:flex-col items-center gap-1 shrink-0">
          {TOOLS.map((t) => {
            const active = tool === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTool(t.id)}
                title={`${t.label} (${t.shortcut})`}
                aria-label={`${t.label} (${t.shortcut})`}
                aria-pressed={active}
                className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors duration-150 shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  active
                    ? 'bg-blue-700 text-white dark:bg-sky-500 dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.icon}
              </button>
            );
          })}
        </div>

        <div className="w-px h-7 md:w-7 md:h-px bg-slate-200 dark:bg-slate-800 shrink-0 mx-0.5 md:my-0.5" />

        {/* Color Swatches */}
        <div className="flex md:flex-col items-center gap-1.5 px-1 md:py-1 shrink-0">
          {activeColors.map((c) => {
            const isSelected = selectedColor.toLowerCase() === c.id.toLowerCase();
            return (
              <button
                key={c.id}
                type="button"
                onClick={() =>
                  tool === 'highlighter'
                    ? onSelectHighlighterColor(c.id)
                    : onSelectColor(c.id)
                }
                title={c.label}
                aria-label={c.label}
                aria-pressed={isSelected}
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform duration-150 shrink-0 ${
                  isSelected
                    ? 'ring-2 ring-offset-2 ring-blue-700 dark:ring-sky-400 dark:ring-offset-slate-900 scale-105'
                    : 'hover:scale-105 opacity-85 hover:opacity-100'
                }`}
              >
                <span className={`w-5 h-5 rounded-full border border-black/10 dark:border-white/15 ${c.swatchClass}`} />
              </button>
            );
          })}
        </div>

        {/* Stroke Thickness (hidden when select, highlighter, eraser, or pan) */}
        {tool !== 'select' && tool !== 'highlighter' && tool !== 'eraser' && tool !== 'pan' && (
          <>
            <div className="w-px h-7 md:w-7 md:h-px bg-slate-200 dark:bg-slate-800 shrink-0 mx-0.5 md:my-0.5" />
            <div className="flex md:flex-col items-center gap-1 shrink-0">
              {WIDTHS.map((w) => {
                const active = strokeWidth === w.value;
                return (
                  <button
                    key={w.value}
                    type="button"
                    onClick={() => onSelectStrokeWidth(w.value)}
                    title={`Ketebalan ${w.label}`}
                    aria-label={`Ketebalan ${w.label}`}
                    aria-pressed={active}
                    className={`w-10 h-8 md:w-10 md:h-8 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
                      active
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                        : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <span className={`rounded-full bg-current ${w.dotSize}`} />
                  </button>
                );
              })}
            </div>
          </>
        )}
      </aside>

      {/* Bottom Paper Pattern, Zoom & Clear Controls (desktop bottom-left/center) */}
      <div className="hidden md:flex absolute z-20 bottom-4 left-20 items-center gap-2">
        {/* Paper Pattern Switcher */}
        <div
          className="flex items-center gap-1 p-1 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-sm"
          role="group"
          aria-label="Jenis Kertas"
        >
          <span className="px-2 text-slate-400 dark:text-slate-500 flex items-center">
            <Grid3x3 className="w-4 h-4" />
          </span>
          {PATTERNS.map((p) => {
            const active = paperPattern === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPaperPattern(p.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-0.5 p-1 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-sm">
          <button
            type="button"
            onClick={() => onZoomChange(Math.max(0.35, +(scale - 0.15).toFixed(2)))}
            title="Perkecil"
            aria-label="Perkecil kanvas"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onResetView}
            title="Reset posisi & zoom 100%"
            className="px-2.5 h-8 rounded-lg text-xs font-mono font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            {Math.round(scale * 100)}%
          </button>
          <button
            type="button"
            onClick={() => onZoomChange(Math.min(3, +(scale + 0.15).toFixed(2)))}
            title="Perbesar"
            aria-label="Perbesar kanvas"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onResetView}
            title="Pusatkan Kanvas"
            aria-label="Pusatkan Kanvas"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Clear Sheet Button with Confirm */}
        {canClear && (
          <div className="flex items-center p-1 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-sm">
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Bersihkan Lembar
              </button>
            ) : (
              <div className="flex items-center gap-1 px-1">
                <span className="text-xs text-slate-600 dark:text-slate-300 px-1.5 whitespace-nowrap">
                  Hapus semua?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClearSheet();
                    setConfirmClear(false);
                  }}
                  className="px-2.5 h-7 rounded-md text-xs font-semibold bg-red-600 text-white hover:bg-red-700 whitespace-nowrap shrink-0"
                >
                  Ya, Hapus
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-2 h-7 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  Batal
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
};
