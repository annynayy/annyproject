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
  SlidersHorizontal,
  Square,
  Trash2,
  Type,
  X,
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

const DESKTOP_TOOLS: { id: ToolType; label: string; shortcut: string; icon: React.ReactNode }[] = [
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

const MOBILE_TOOLS: { id: ToolType; label: string; icon: React.ReactNode }[] = [
  { id: 'pen', label: 'Pulpen', icon: <Pen className="w-4 h-4" /> },
  { id: 'text', label: 'Ketik', icon: <Type className="w-4 h-4" /> },
  { id: 'eraser', label: 'Hapus', icon: <Eraser className="w-4 h-4" /> },
  { id: 'select', label: 'Pilih', icon: <MousePointer2 className="w-4 h-4" /> },
  { id: 'pan', label: 'Geser', icon: <Hand className="w-4 h-4" /> },
  { id: 'highlighter', label: 'Stabilo', icon: <Highlighter className="w-4 h-4" /> },
  { id: 'arrow', label: 'Panah', icon: <ArrowUpRight className="w-4 h-4" /> },
  { id: 'line', label: 'Garis', icon: <Minus className="w-4 h-4 -rotate-45" /> },
  { id: 'rect', label: 'Kotak', icon: <Square className="w-4 h-4" /> },
  { id: 'circle', label: 'Lingkaran', icon: <Circle className="w-4 h-4" /> },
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
  const [mobileOptionsOpen, setMobileOptionsOpen] = useState(false);

  const activeColors = tool === 'highlighter' ? HIGHLIGHTER_COLORS : PEN_COLORS;
  const selectedColor = tool === 'highlighter' ? highlighterColor : color;
  const activeSwatch =
    activeColors.find((c) => c.id.toLowerCase() === selectedColor.toLowerCase()) ??
    activeColors[0];

  return (
    <>
      {/* Desktop Left Vertical Tool Dock */}
      <aside
        aria-label="Alat Coret"
        className="hidden md:flex absolute z-20 top-4 left-4 flex-col items-center gap-1.5 p-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-sm"
      >
        <div className="flex flex-col items-center gap-1 shrink-0">
          {DESKTOP_TOOLS.map((t) => {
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

        <div className="w-7 h-px bg-slate-200 dark:bg-slate-800 shrink-0 my-0.5" />

        {/* Color Swatches */}
        <div className="flex flex-col items-center gap-1.5 py-1 shrink-0">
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

        {/* Stroke Thickness */}
        {tool !== 'select' && tool !== 'highlighter' && tool !== 'eraser' && tool !== 'pan' && (
          <>
            <div className="w-7 h-px bg-slate-200 dark:bg-slate-800 shrink-0 my-0.5" />
            <div className="flex flex-col items-center gap-1 shrink-0">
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
                    className={`w-10 h-8 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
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

      {/* Mobile Bottom Options Popover (Color, Thickness, Paper, Zoom, Clear) */}
      {mobileOptionsOpen && (
        <div className="md:hidden absolute z-30 left-2.5 right-2.5 bottom-16 p-3 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Warna, Ukuran & Kertas
            </span>
            <button
              type="button"
              onClick={() => setMobileOptionsOpen(false)}
              aria-label="Tutup opsi"
              className="w-7 h-7 rounded-md flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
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
                    aria-label={c.label}
                    className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      isSelected
                        ? 'ring-2 ring-offset-2 ring-blue-700 dark:ring-sky-400 dark:ring-offset-slate-900'
                        : ''
                    }`}
                  >
                    <span className={`w-6 h-6 rounded-full border border-black/10 dark:border-white/15 ${c.swatchClass}`} />
                  </button>
                );
              })}
            </div>

            {tool !== 'highlighter' && (
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                {WIDTHS.map((w) => {
                  const active = strokeWidth === w.value;
                  return (
                    <button
                      key={w.value}
                      type="button"
                      onClick={() => onSelectStrokeWidth(w.value)}
                      aria-label={`Ketebalan ${w.label}`}
                      className={`w-8 h-8 rounded-md flex items-center justify-center ${
                        active
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <span className={`rounded-full bg-current ${w.dotSize}`} />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {PATTERNS.map((p) => {
              const active = paperPattern === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPaperPattern(p.id)}
                  className={`h-9 rounded-lg text-xs font-medium ${
                    active
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onZoomChange(Math.max(0.35, +(scale - 0.15).toFixed(2)))}
                aria-label="Perkecil"
                className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onResetView}
                className="px-2.5 h-9 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-mono font-medium text-slate-700 dark:text-slate-200"
              >
                {Math.round(scale * 100)}%
              </button>
              <button
                type="button"
                onClick={() => onZoomChange(Math.min(3, +(scale + 0.15).toFixed(2)))}
                aria-label="Perbesar"
                className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {canClear && (
              <button
                type="button"
                onClick={() => {
                  onClearSheet();
                  setMobileOptionsOpen(false);
                }}
                className="h-9 px-3 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Bersihkan
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mobile Bottom Tool Bar */}
      <aside
        aria-label="Alat Coret Mobile"
        className="md:hidden absolute z-20 left-2.5 right-2.5 bottom-2.5 flex items-center gap-1.5 p-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-sm"
      >
        <button
          type="button"
          onClick={() => setMobileOptionsOpen((o) => !o)}
          aria-expanded={mobileOptionsOpen}
          aria-label="Warna, ukuran, dan kertas"
          className={`h-10 px-2.5 rounded-lg border flex items-center gap-1.5 shrink-0 transition-colors ${
            mobileOptionsOpen
              ? 'border-blue-600 bg-blue-50 dark:border-sky-400 dark:bg-sky-950/50'
              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70'
          }`}
        >
          <span className={`w-4 h-4 rounded-full border border-black/15 dark:border-white/20 ${activeSwatch.swatchClass}`} />
          <SlidersHorizontal className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
        </button>

        <div className="w-px h-6 bg-slate-200 dark:bg-slate-800 shrink-0" />

        <div className="flex-1 min-w-0 flex items-center gap-1 overflow-x-auto thin-scrollbar">
          {MOBILE_TOOLS.map((t) => {
            const active = tool === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTool(t.id)}
                title={t.label}
                aria-label={t.label}
                aria-pressed={active}
                className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
                  active
                    ? 'bg-blue-700 text-white dark:bg-sky-500 dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {t.icon}
              </button>
            );
          })}
        </div>
      </aside>

      {/* Desktop Bottom Paper Pattern, Zoom & Clear Controls */}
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
