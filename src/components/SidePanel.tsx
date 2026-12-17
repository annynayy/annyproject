import React, { useRef, useState } from 'react';
import {
  BookOpen,
  Calculator,
  CheckCircle2,
  ClipboardPaste,
  Clock,
  Download,
  FileText,
  GraduationCap,
  ImagePlus,
  Lightbulb,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { TIU_FORMULAS } from '../data/tiuFormulas';
import type { PaperPattern, QuestionNote } from '../types/scratchpad';

export type SidePanelTab = 'soal' | 'bantu' | 'hitung';

interface SidePanelProps {
  isOpen: boolean;
  activeTab: SidePanelTab;
  question: QuestionNote;
  paperPattern: PaperPattern;
  timerSeconds: number;
  timerRunning: boolean;
  timerMode: 'stopwatch' | 'countdown';
  onClose: () => void;
  onChangeTab: (tab: SidePanelTab) => void;
  onUpdateQuestion: (patch: Partial<QuestionNote>) => void;
  onInsertImageToCanvas: (dataUrl: string) => void;
  onInsertTextToCanvas: (text: string) => void;
  onSolveWithAi: () => void;
  isSolvingAi: boolean;
  aiError: string | null;
  onInsertTemplate: (
    templateType: 'venn2' | 'venn3' | 'table' | 'numberline' | 'axes'
  ) => void;
  onSelectPaperPattern: (pattern: PaperPattern) => void;
  onClearSheet: () => void;
  onExportPng: () => void;
  onToggleTimer: () => void;
  onResetTimer: (mode: 'stopwatch' | 'countdown', presetSeconds?: number) => void;
}

const OPTIONS = ['A', 'B', 'C', 'D', 'E'];

export const SidePanel: React.FC<SidePanelProps> = ({
  isOpen,
  activeTab,
  question,
  paperPattern,
  timerSeconds,
  timerRunning,
  timerMode,
  onClose,
  onChangeTab,
  onUpdateQuestion,
  onInsertImageToCanvas,
  onInsertTextToCanvas,
  onSolveWithAi,
  isSolvingAi,
  aiError,
  onInsertTemplate,
  onSelectPaperPattern,
  onClearSheet,
  onExportPng,
  onToggleTimer,
  onResetTimer,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [calcDisplay, setCalcDisplay] = useState('0');
  const [calcPrev, setCalcPrev] = useState<number | null>(null);
  const [calcOp, setCalcOp] = useState<string | null>(null);
  const [calcResetNext, setCalcResetNext] = useState(false);

  if (!isOpen) return null;

  const handleImageFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateQuestion({ imageDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePasteArea = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) handleImageFile(file);
        return;
      }
    }
  };

  const formatTimer = (sec: number) => {
    const safe = Math.max(0, sec);
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Calculator handlers
  const inputDigit = (d: string) => {
    if (calcResetNext || calcDisplay === '0') {
      setCalcDisplay(d === '.' ? '0.' : d);
      setCalcResetNext(false);
    } else {
      if (d === '.' && calcDisplay.includes('.')) return;
      setCalcDisplay(calcDisplay + d);
    }
  };

  const compute = (a: number, b: number, op: string): number => {
    if (op === '+') return a + b;
    if (op === '-') return a - b;
    if (op === '×') return a * b;
    if (op === '÷') return b === 0 ? NaN : a / b;
    return b;
  };

  const handleCalcOp = (op: string) => {
    const current = parseFloat(calcDisplay);
    if (calcPrev !== null && calcOp && !calcResetNext) {
      const res = compute(calcPrev, current, calcOp);
      const formatted = Number.isNaN(res) ? 'Error' : String(Number(res.toPrecision(10)));
      setCalcDisplay(formatted);
      setCalcPrev(Number.isNaN(res) ? null : res);
    } else {
      setCalcPrev(current);
    }
    setCalcOp(op);
    setCalcResetNext(true);
  };

  const handleCalcEqual = () => {
    if (calcPrev === null || !calcOp) return;
    const current = parseFloat(calcDisplay);
    const res = compute(calcPrev, current, calcOp);
    const formatted = Number.isNaN(res) ? 'Error' : String(Number(res.toPrecision(10)));
    setCalcDisplay(formatted);
    setCalcPrev(null);
    setCalcOp(null);
    setCalcResetNext(true);
  };

  const handleCalcPercent = () => {
    const current = parseFloat(calcDisplay);
    if (!Number.isNaN(current)) {
      setCalcDisplay(String(Number((current / 100).toPrecision(10))));
    }
  };

  const handleCalcClear = () => {
    setCalcDisplay('0');
    setCalcPrev(null);
    setCalcOp(null);
    setCalcResetNext(false);
  };

  return (
    <aside
      aria-label="Panel Bantu TIU"
      className="fixed md:static inset-y-0 right-0 z-30 w-full max-w-[340px] md:w-[340px] shrink-0 h-full flex flex-col bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-lg md:shadow-none"
    >
      {/* Header & Tabs */}
      <div className="flex items-center justify-between gap-2 px-3 py-2.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 flex-1">
          <button
            type="button"
            onClick={() => onChangeTab('soal')}
            className={`flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'soal'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Soal
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('bantu')}
            className={`flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'bantu'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Rumus
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('hitung')}
            className={`flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'hitung'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            Alat
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          title="Tutup panel"
          aria-label="Tutup panel"
          className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Tab Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5 thin-scrollbar">
        {activeTab === 'soal' && (
          <>
            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Catatan atau Screenshot Soal
                </h2>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  Pilih Gambar
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImageFile(file);
                    e.target.value = '';
                  }}
                />
              </div>

              <textarea
                value={question.text}
                onChange={(e) => onUpdateQuestion({ text: e.target.value })}
                onPaste={handlePasteArea}
                rows={5}
                placeholder="Tempel teks soal TIU di sini, atau tekan Ctrl+V untuk menempel screenshot soal langsung..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/30 dark:focus:ring-sky-400/30 resize-y"
              />
            </div>

            {question.imageDataUrl && (
              <div className="space-y-2">
                <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950">
                  <img
                    src={question.imageDataUrl}
                    alt="Screenshot soal TIU"
                    referrerPolicy="no-referrer"
                    className="w-full h-auto max-h-60 object-contain"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (question.imageDataUrl) {
                        onInsertImageToCanvas(question.imageDataUrl);
                      }
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 h-10 px-3 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                    Coret di Atas Gambar
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateQuestion({ imageDataUrl: null })}
                    title="Hapus gambar soal"
                    aria-label="Hapus gambar soal"
                    className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Tandai Jawaban
                </span>
                {question.selectedOption && (
                  <button
                    type="button"
                    onClick={() => onUpdateQuestion({ selectedOption: null })}
                    className="text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  >
                    Reset
                  </button>
                )}
              </div>
              <div className="grid grid-cols-5 gap-2">
                {OPTIONS.map((opt) => {
                  const active = question.selectedOption === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        onUpdateQuestion({
                          selectedOption: active ? null : opt,
                        })
                      }
                      className={`h-10 rounded-lg text-sm font-semibold transition-colors ${
                        active
                          ? 'bg-blue-700 text-white dark:bg-sky-500 dark:text-slate-950'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* AI Pembahas Soal TIU */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                  Pembahasan AI
                </h2>
                {question.aiSolution && !isSolvingAi && (
                  <button
                    type="button"
                    onClick={() => onUpdateQuestion({ aiSolution: null })}
                    className="text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  >
                    Hapus
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={onSolveWithAi}
                disabled={isSolvingAi || (!question.text.trim() && !question.imageDataUrl)}
                className="w-full h-10 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-45 disabled:pointer-events-none whitespace-nowrap shrink-0"
              >
                {isSolvingAi ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Menganalisis soal...
                  </>
                ) : (
                  <>
                    <GraduationCap className="w-4 h-4" />
                    {question.aiSolution ? 'Analisis Ulang Soal' : 'Bahas Soal dengan AI'}
                  </>
                )}
              </button>

              {!question.text.trim() && !question.imageDataUrl && (
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Isi teks soal atau tempel gambar soal di atas, lalu klik tombol untuk melihat langkah penyelesaiannya.
                </p>
              )}

              {aiError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/80 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 leading-relaxed"
                >
                  {aiError}
                </div>
              )}

              {question.aiSolution && (
                <div className="space-y-3 pt-1">
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    Kategori: {question.aiSolution.kategori}
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {question.aiSolution.ringkasanSoal}
                  </p>

                  <div className="space-y-2">
                    {question.aiSolution.langkahPenyelesaian.map((step, idx) => (
                      <div
                        key={`${idx}_${step.judul}`}
                        className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-1"
                      >
                        <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {String(idx + 1).padStart(2, '0')}. {step.judul}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {step.penjelasan}
                        </p>
                        {step.hitungan && step.hitungan.trim() && (
                          <div className="mt-1 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 font-mono text-xs text-blue-700 dark:text-sky-400 break-words whitespace-pre-wrap">
                            {step.hitungan}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="p-3 rounded-xl border border-blue-200 dark:border-sky-800/70 bg-blue-50/60 dark:bg-sky-950/30 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-800 dark:text-sky-300">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Jawaban Akhir</span>
                    </div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white leading-relaxed">
                      {question.aiSolution.jawabanAkhir}
                    </p>
                  </div>

                  <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex items-start gap-2">
                    <Lightbulb className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">Trik Cepat: </span>
                      {question.aiSolution.trikCepat}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const sol = question.aiSolution;
                      if (!sol) return;
                      const lines = [
                        `[${sol.kategori}]`,
                        ...sol.langkahPenyelesaian.map((st, i) =>
                          st.hitungan?.trim()
                            ? `${i + 1}. ${st.judul}: ${st.hitungan}`
                            : `${i + 1}. ${st.judul}: ${st.penjelasan}`
                        ),
                        `=> ${sol.jawabanAkhir}`,
                      ].join('\n');
                      onInsertTextToCanvas(lines);
                    }}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                    Salin Ringkasan ke Kanvas
                  </button>
                </div>
              )}
            </div>

            {/* Mobile-only quick paper & clear controls */}
            <div className="md:hidden pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                  Pola Kertas
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['grid', 'dots', 'lined', 'plain'] as PaperPattern[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => onSelectPaperPattern(p)}
                      className={`h-9 rounded-lg text-xs font-medium capitalize ${
                        paperPattern === p
                          ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {p === 'grid' ? 'Kotak' : p === 'dots' ? 'Titik' : p === 'lined' ? 'Garis' : 'Polos'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onExportPng}
                  className="flex-1 h-10 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Simpan PNG
                </button>
                <button
                  type="button"
                  onClick={onClearSheet}
                  className="flex-1 h-10 rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  Bersihkan Kanvas
                </button>
              </div>
            </div>
          </>
        )}

        {activeTab === 'bantu' && (
          <>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
                Sisipkan Template ke Kanvas
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                Klik untuk menaruh kerangka gambar siap coret di tengah kertas.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onInsertTemplate('venn2')}
                  className="h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-left whitespace-nowrap truncate"
                >
                  Diagram Venn (2)
                </button>
                <button
                  type="button"
                  onClick={() => onInsertTemplate('venn3')}
                  className="h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-left whitespace-nowrap truncate"
                >
                  Diagram Venn (3)
                </button>
                <button
                  type="button"
                  onClick={() => onInsertTemplate('table')}
                  className="h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-left whitespace-nowrap truncate"
                >
                  Tabel Perbandingan
                </button>
                <button
                  type="button"
                  onClick={() => onInsertTemplate('numberline')}
                  className="h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-left whitespace-nowrap truncate"
                >
                  Garis Bilangan
                </button>
                <button
                  type="button"
                  onClick={() => onInsertTemplate('axes')}
                  className="col-span-2 h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-left whitespace-nowrap truncate"
                >
                  Sumbu Koordinat X-Y
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-4">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Ringkasan Rumus & Pola TIU
              </h2>

              {TIU_FORMULAS.map((cat) => (
                <div key={cat.id} className="space-y-2">
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {cat.title}
                  </h3>
                  <div className="space-y-2">
                    {cat.items.map((item) => (
                      <div
                        key={item.name}
                        className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40"
                      >
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {item.name}
                        </div>
                        <div className="mt-1 font-mono text-xs text-blue-700 dark:text-sky-400 break-words">
                          {item.formula}
                        </div>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          {item.note}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {activeTab === 'hitung' && (
          <>
            {/* Timer Latihan TIU */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  <Clock className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                  Timer Latihan
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {timerMode === 'countdown' ? 'Hitung Mundur' : 'Stopwatch'}
                </span>
              </div>

              <div
                className={`font-mono text-3xl font-semibold tracking-tight text-center py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 ${
                  timerMode === 'countdown' && timerSeconds <= 10 && timerSeconds > 0
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-slate-900 dark:text-white'
                }`}
              >
                {formatTimer(timerSeconds)}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleTimer}
                  className="flex-1 h-10 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  {timerRunning ? (
                    <>
                      <Pause className="w-3.5 h-3.5" /> Jeda
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" /> Mulai
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onResetTimer(
                      timerMode,
                      timerMode === 'countdown' ? 50 : 0
                    )
                  }
                  title="Reset timer"
                  aria-label="Reset timer"
                  className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => onResetTimer('countdown', 50)}
                  className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  50 dtk/soal
                </button>
                <button
                  type="button"
                  onClick={() => onResetTimer('countdown', 1800)}
                  className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  30 mnt
                </button>
                <button
                  type="button"
                  onClick={() => onResetTimer('stopwatch', 0)}
                  className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  Bebas
                </button>
              </div>
            </div>

            {/* Quick Arithmetic Check Calculator */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Kalkulator Cek Hasil
                </span>
                <span className="text-xs font-mono text-slate-400">
                  {calcPrev !== null && calcOp ? `${calcPrev} ${calcOp}` : ''}
                </span>
              </div>

              <div className="px-3 py-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-right font-mono text-xl font-semibold text-slate-900 dark:text-white overflow-x-auto">
                {calcDisplay}
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={handleCalcClear}
                  className="h-10 rounded-lg bg-slate-200/80 dark:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-300 dark:hover:bg-slate-600"
                >
                  AC
                </button>
                <button
                  type="button"
                  onClick={handleCalcPercent}
                  className="h-10 rounded-lg bg-slate-200/80 dark:bg-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-300 dark:hover:bg-slate-600"
                >
                  %
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCalcDisplay(
                      calcDisplay.length > 1 ? calcDisplay.slice(0, -1) : '0'
                    )
                  }
                  className="h-10 rounded-lg bg-slate-200/80 dark:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-300 dark:hover:bg-slate-600"
                >
                  DEL
                </button>
                <button
                  type="button"
                  onClick={() => handleCalcOp('÷')}
                  className="h-10 rounded-lg bg-blue-50 dark:bg-sky-950/60 text-sm font-semibold text-blue-700 dark:text-sky-400 hover:bg-blue-100 dark:hover:bg-sky-900/60"
                >
                  ÷
                </button>

                {['7', '8', '9'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => inputDigit(d)}
                    className="h-10 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-sm font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleCalcOp('×')}
                  className="h-10 rounded-lg bg-blue-50 dark:bg-sky-950/60 text-sm font-semibold text-blue-700 dark:text-sky-400 hover:bg-blue-100 dark:hover:bg-sky-900/60"
                >
                  ×
                </button>

                {['4', '5', '6'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => inputDigit(d)}
                    className="h-10 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-sm font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleCalcOp('-')}
                  className="h-10 rounded-lg bg-blue-50 dark:bg-sky-950/60 text-sm font-semibold text-blue-700 dark:text-sky-400 hover:bg-blue-100 dark:hover:bg-sky-900/60"
                >
                  -
                </button>

                {['1', '2', '3'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => inputDigit(d)}
                    className="h-10 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-sm font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleCalcOp('+')}
                  className="h-10 rounded-lg bg-blue-50 dark:bg-sky-950/60 text-sm font-semibold text-blue-700 dark:text-sky-400 hover:bg-blue-100 dark:hover:bg-sky-900/60"
                >
                  +
                </button>

                <button
                  type="button"
                  onClick={() => inputDigit('0')}
                  className="col-span-2 h-10 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-sm font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={() => inputDigit('.')}
                  className="h-10 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-sm font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  .
                </button>
                <button
                  type="button"
                  onClick={handleCalcEqual}
                  className="h-10 rounded-lg bg-blue-700 dark:bg-sky-500 text-sm font-semibold text-white dark:text-slate-950 hover:bg-blue-800 dark:hover:bg-sky-400"
                >
                  =
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
