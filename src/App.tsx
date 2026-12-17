import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clock,
  Download,
  Moon,
  PanelRight,
  Plus,
  Redo2,
  Sun,
  Undo2,
  X,
} from 'lucide-react';
import { CanvasStage } from './components/CanvasStage';
import { SidePanel, type SidePanelTab } from './components/SidePanel';
import { Toolbar } from './components/Toolbar';
import {
  createComparisonTableTemplate,
  createCoordinateAxesTemplate,
  createNumberLineTemplate,
  createVenn2Template,
  createVenn3Template,
} from './data/tiuFormulas';
import type {
  CanvasElement,
  PaperPattern,
  QuestionNote,
  SheetData,
  ToolType,
} from './types/scratchpad';
import { exportSheetToPng } from './utils/canvasRenderer';

const STORAGE_KEY = 'corettiu_workspace_v1';
const THEME_KEY = 'corettiu_theme_v1';

function createEmptySheet(index: number): SheetData {
  return {
    id: `sheet_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: `Soal ${index}`,
    elements: [],
    redoStack: [],
    paperPattern: 'grid',
    viewport: { x: 0, y: 0, scale: 1 },
    question: {
      text: '',
      imageDataUrl: null,
      selectedOption: null,
    },
    updatedAt: Date.now(),
  };
}

function loadInitialWorkspace(): { sheets: SheetData[]; activeSheetId: string } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.sheets) && parsed.sheets.length > 0) {
        const sanitized: SheetData[] = parsed.sheets.map((s: SheetData, idx: number) => ({
          id: s.id || `sheet_${idx}`,
          title: s.title || `Soal ${idx + 1}`,
          elements: Array.isArray(s.elements) ? s.elements : [],
          redoStack: [],
          paperPattern: s.paperPattern || 'grid',
          viewport: s.viewport || { x: 0, y: 0, scale: 1 },
          question: s.question || { text: '', imageDataUrl: null, selectedOption: null },
          updatedAt: s.updatedAt || Date.now(),
        }));
        const activeId = sanitized.some((s) => s.id === parsed.activeSheetId)
          ? parsed.activeSheetId
          : sanitized[0].id;
        return { sheets: sanitized, activeSheetId: activeId };
      }
    }
  } catch {
    // Ignore corrupted storage and start fresh
  }
  const first = createEmptySheet(1);
  return { sheets: [first], activeSheetId: first.id };
}

export default function App() {
  const initial = useRef(loadInitialWorkspace());
  const [sheets, setSheets] = useState<SheetData[]>(initial.current.sheets);
  const [activeSheetId, setActiveSheetId] = useState<string>(initial.current.activeSheetId);

  // Per-sheet undo history stored in memory so localStorage stays fast
  const undoStacksRef = useRef<Record<string, CanvasElement[][]>>({});
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [tool, setTool] = useState<ToolType>('pen');
  const [color, setColor] = useState<string>('#0F172A');
  const [highlighterColor, setHighlighterColor] = useState<string>('#FACC15');
  const [strokeWidth, setStrokeWidth] = useState<number>(3.5);

  const [panelOpen, setPanelOpen] = useState<boolean>(false);
  const [panelTab, setPanelTab] = useState<SidePanelTab>('soal');
  const [editingSheetId, setEditingSheetId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState<string>('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [solvingSheetIds, setSolvingSheetIds] = useState<Record<string, boolean>>({});
  const [aiErrors, setAiErrors] = useState<Record<string, string | null>>({});

  // Timer state
  const [timerMode, setTimerMode] = useState<'stopwatch' | 'countdown'>('countdown');
  const [timerSeconds, setTimerSeconds] = useState<number>(50);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  const activeSheet =
    sheets.find((s) => s.id === activeSheetId) ?? sheets[0];

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  // Persist sheets to localStorage
  useEffect(() => {
    try {
      const compactSheets = sheets.map((s) => ({
        ...s,
        redoStack: [],
      }));
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ sheets: compactSheets, activeSheetId })
      );
    } catch {
      // Storage quota exceeded if large images were pasted
    }
  }, [sheets, activeSheetId]);

  // Timer tick
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (timerMode === 'countdown') {
          if (prev <= 1) {
            setTimerRunning(false);
            return 0;
          }
          return prev - 1;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerMode]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 2200);
  }, []);

  const pushUndoSnapshot = useCallback((sheetId: string, prevElements: CanvasElement[]) => {
    const stack = undoStacksRef.current[sheetId] ?? [];
    undoStacksRef.current[sheetId] = [...stack.slice(-49), prevElements];
  }, []);

  const updateActiveSheet = useCallback(
    (updater: (sheet: SheetData) => SheetData) => {
      setSheets((prev) =>
        prev.map((s) => (s.id === activeSheet.id ? updater(s) : s))
      );
    },
    [activeSheet.id]
  );

  const handleCommitElement = useCallback(
    (el: CanvasElement) => {
      updateActiveSheet((s) => {
        pushUndoSnapshot(s.id, s.elements);
        return {
          ...s,
          elements: [...s.elements, el],
          redoStack: [],
          updatedAt: Date.now(),
        };
      });
    },
    [updateActiveSheet, pushUndoSnapshot]
  );

  const handleUpdateElement = useCallback(
    (updated: CanvasElement) => {
      updateActiveSheet((s) => {
        pushUndoSnapshot(s.id, s.elements);
        return {
          ...s,
          elements: s.elements.map((el) => (el.id === updated.id ? updated : el)),
          redoStack: [],
          updatedAt: Date.now(),
        };
      });
    },
    [updateActiveSheet, pushUndoSnapshot]
  );

  const handleEraseElements = useCallback(
    (idsToRemove: string[], pushHistory: boolean) => {
      if (idsToRemove.length === 0) return;
      const removeSet = new Set(idsToRemove);
      updateActiveSheet((s) => {
        if (pushHistory) {
          pushUndoSnapshot(s.id, s.elements);
        }
        return {
          ...s,
          elements: s.elements.filter((el) => !removeSet.has(el.id)),
          redoStack: [],
          updatedAt: Date.now(),
        };
      });
    },
    [updateActiveSheet, pushUndoSnapshot]
  );

  const handleUndo = useCallback(() => {
    const stack = undoStacksRef.current[activeSheet.id] ?? [];
    if (stack.length === 0) return;
    const previous = stack[stack.length - 1];
    undoStacksRef.current[activeSheet.id] = stack.slice(0, -1);

    updateActiveSheet((s) => ({
      ...s,
      elements: previous,
      redoStack: [...s.redoStack, s.elements],
      updatedAt: Date.now(),
    }));
  }, [activeSheet.id, updateActiveSheet]);

  const handleRedo = useCallback(() => {
    if (activeSheet.redoStack.length === 0) return;
    const next = activeSheet.redoStack[activeSheet.redoStack.length - 1];
    pushUndoSnapshot(activeSheet.id, activeSheet.elements);

    updateActiveSheet((s) => ({
      ...s,
      elements: next,
      redoStack: s.redoStack.slice(0, -1),
      updatedAt: Date.now(),
    }));
  }, [activeSheet, pushUndoSnapshot, updateActiveSheet]);

  const handleClearSheet = useCallback(() => {
    if (activeSheet.elements.length === 0) return;
    pushUndoSnapshot(activeSheet.id, activeSheet.elements);
    updateActiveSheet((s) => ({
      ...s,
      elements: [],
      redoStack: [],
      updatedAt: Date.now(),
    }));
  }, [activeSheet.id, activeSheet.elements, pushUndoSnapshot, updateActiveSheet]);

  const insertImageToCanvas = useCallback(
    (dataUrl: string) => {
      const img = new Image();
      img.onload = () => {
        const maxW = 540;
        const ratio = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
        const w = Math.round(img.naturalWidth * ratio);
        const h = Math.round(img.naturalHeight * ratio);

        const viewW = window.innerWidth - (panelOpen ? 340 : 0);
        const centerX = (viewW / 2 - activeSheet.viewport.x) / activeSheet.viewport.scale;
        const topY = (120 - activeSheet.viewport.y) / activeSheet.viewport.scale;

        handleCommitElement({
          id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          type: 'image',
          position: { x: centerX - w / 2, y: topY },
          width: w,
          height: h,
          dataUrl,
        });
        showToast('Gambar soal dimasukkan ke kanvas');
      };
      img.src = dataUrl;
    },
    [activeSheet.viewport, handleCommitElement, panelOpen, showToast]
  );

  const insertTextToCanvas = useCallback(
    (textContent: string) => {
      const viewW = window.innerWidth - (panelOpen ? 340 : 0);
      const x = (Math.max(90, viewW * 0.14) - activeSheet.viewport.x) / activeSheet.viewport.scale;
      const y = (96 - activeSheet.viewport.y) / activeSheet.viewport.scale;
      handleCommitElement({
        id: `txt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'text',
        position: { x, y },
        text: textContent,
        color,
        fontSize: 16,
        mono: true,
      });
      showToast('Ringkasan pembahasan disalin ke kanvas');
    },
    [activeSheet.viewport, color, handleCommitElement, panelOpen, showToast]
  );

  const handleSolveWithAi = useCallback(async () => {
    const targetSheetId = activeSheet.id;
    const { text, imageDataUrl, selectedOption } = activeSheet.question;
    if (!text.trim() && !imageDataUrl) return;

    setSolvingSheetIds((prev) => ({ ...prev, [targetSheetId]: true }));
    setAiErrors((prev) => ({ ...prev, [targetSheetId]: null }));

    try {
      const res = await fetch('/api/tiu/solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, imageDataUrl, selectedOption }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        solution?: QuestionNote['aiSolution'];
        error?: string;
      };

      if (!res.ok || !payload.solution) {
        throw new Error(
          payload.error || 'Gagal mendapatkan pembahasan dari server.'
        );
      }

      setSheets((prev) =>
        prev.map((s) =>
          s.id === targetSheetId
            ? {
                ...s,
                question: {
                  ...s.question,
                  aiSolution: payload.solution,
                },
                updatedAt: Date.now(),
              }
            : s
        )
      );
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan saat menganalisis soal.';
      setAiErrors((prev) => ({ ...prev, [targetSheetId]: message }));
    } finally {
      setSolvingSheetIds((prev) => ({ ...prev, [targetSheetId]: false }));
    }
  }, [activeSheet.id, activeSheet.question]);

  const handleInsertTemplate = useCallback(
    (templateType: 'venn2' | 'venn3' | 'table' | 'numberline' | 'axes') => {
      const viewW = window.innerWidth - (panelOpen ? 340 : 0);
      const viewH = window.innerHeight - 56;
      const center = {
        x: (viewW / 2 - activeSheet.viewport.x) / activeSheet.viewport.scale,
        y: (viewH / 2 - activeSheet.viewport.y) / activeSheet.viewport.scale,
      };
      const stampColor = color;
      let added: CanvasElement[] = [];

      if (templateType === 'venn2') added = createVenn2Template(center, stampColor);
      else if (templateType === 'venn3') added = createVenn3Template(center, stampColor);
      else if (templateType === 'table') added = createComparisonTableTemplate(center, stampColor);
      else if (templateType === 'numberline') added = createNumberLineTemplate(center, stampColor);
      else if (templateType === 'axes') added = createCoordinateAxesTemplate(center, stampColor);

      if (added.length > 0) {
        updateActiveSheet((s) => {
          pushUndoSnapshot(s.id, s.elements);
          return {
            ...s,
            elements: [...s.elements, ...added],
            redoStack: [],
            updatedAt: Date.now(),
          };
        });
        showToast('Template disisipkan ke kanvas');
      }
    },
    [activeSheet.viewport, color, panelOpen, pushUndoSnapshot, showToast, updateActiveSheet]
  );

  // Global keyboard shortcuts & Ctrl+V image paste
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (isTyping) return;
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        if (isTyping) return;
        e.preventDefault();
        handleRedo();
        return;
      }

      if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;

      const k = e.key.toLowerCase();
      if (k === 'v') setTool('select');
      else if (k === 'p') setTool('pen');
      else if (k === 'h') setTool('highlighter');
      else if (k === 'l') setTool('line');
      else if (k === 'a') setTool('arrow');
      else if (k === 'r') setTool('rect');
      else if (k === 'c') setTool('circle');
      else if (k === 't') setTool('text');
      else if (k === 'e') setTool('eraser');
    };

    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.tagName === 'TEXTAREA' || target?.tagName === 'INPUT') return;

      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            const reader = new FileReader();
            reader.onload = () => {
              if (typeof reader.result === 'string') {
                insertImageToCanvas(reader.result);
              }
            };
            reader.readAsDataURL(file);
            return;
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('paste', onPaste);
    };
  }, [handleUndo, handleRedo, insertImageToCanvas]);

  const handleAddSheet = () => {
    const next = createEmptySheet(sheets.length + 1);
    setSheets((prev) => [...prev, next]);
    setActiveSheetId(next.id);
  };

  const handleDeleteSheet = (sheetId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (sheets.length <= 1) return;
    const idx = sheets.findIndex((s) => s.id === sheetId);
    const filtered = sheets.filter((s) => s.id !== sheetId);
    delete undoStacksRef.current[sheetId];
    setSheets(filtered);
    if (activeSheetId === sheetId) {
      const fallback = filtered[Math.max(0, idx - 1)] ?? filtered[0];
      setActiveSheetId(fallback.id);
    }
  };

  const commitRename = () => {
    if (!editingSheetId) return;
    const trimmed = editingTitle.trim();
    if (trimmed) {
      setSheets((prev) =>
        prev.map((s) => (s.id === editingSheetId ? { ...s, title: trimmed } : s))
      );
    }
    setEditingSheetId(null);
  };

  const formatClock = (sec: number) => {
    const safe = Math.max(0, sec);
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const canUndo = (undoStacksRef.current[activeSheet.id]?.length ?? 0) > 0;
  const canRedo = activeSheet.redoStack.length > 0;

  return (
    <div className="h-dvh w-full flex flex-col bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden">
      {/* Top Workspace Header */}
      <header className="h-14 px-2.5 md:px-4 flex items-center justify-between gap-2 md:gap-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0 z-30">
        {/* Zone 1: Single-element Brand Wordmark */}
        <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
          CoretTIU
        </span>

        {/* Zone 2: Multi-sheet Question Tabs */}
        <nav
          aria-label="Lembar Soal"
          className="flex-1 min-w-0 flex items-center gap-1 overflow-x-auto thin-scrollbar py-1"
        >
          {sheets.map((s) => {
            const active = s.id === activeSheet.id;
            const isEditing = editingSheetId === s.id;
            return (
              <div
                key={s.id}
                className={`group flex items-center gap-1 rounded-lg transition-colors shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'bg-slate-100/80 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                {isEditing ? (
                  <input
                    autoFocus
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    onBlur={commitRename}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename();
                      if (e.key === 'Escape') setEditingSheetId(null);
                    }}
                    className="w-24 px-2.5 py-1.5 text-xs font-medium bg-transparent outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveSheetId(s.id)}
                    onDoubleClick={() => {
                      setEditingSheetId(s.id);
                      setEditingTitle(s.title);
                    }}
                    title="Klik untuk buka, klik dua kali untuk ubah nama"
                    className="px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 flex items-center gap-1.5"
                  >
                    <span>{s.title}</span>
                    {s.question.selectedOption && (
                      <span
                        className={
                          active
                            ? 'text-slate-300 dark:text-slate-600'
                            : 'text-slate-400 dark:text-slate-500'
                        }
                      >
                        · {s.question.selectedOption}
                      </span>
                    )}
                  </button>
                )}

                {sheets.length > 1 && !isEditing && (
                  <button
                    type="button"
                    onClick={(e) => handleDeleteSheet(s.id, e)}
                    aria-label={`Hapus ${s.title}`}
                    className={`pr-2 py-1.5 opacity-60 hover:opacity-100 transition-opacity ${
                      active
                        ? 'text-slate-300 hover:text-white dark:text-slate-600 dark:hover:text-slate-900'
                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}

          <button
            type="button"
            onClick={handleAddSheet}
            title="Tambah lembar coretan baru"
            aria-label="Tambah lembar coretan baru"
            className="h-8 px-2.5 rounded-lg flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Lembar Baru</span>
          </button>
        </nav>

        {/* Zone 3: Primary Workspace Actions */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo}
              title="Urungkan (Ctrl+Z)"
              aria-label="Urungkan"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={!canRedo}
              title="Ulangi (Ctrl+Y)"
              aria-label="Ulangi"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none"
            >
              <Redo2 className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setPanelOpen(true);
              setPanelTab('hitung');
            }}
            title="Buka Timer & Kalkulator"
            className={`hidden sm:flex items-center gap-1.5 h-9 px-2.5 rounded-lg border text-xs font-mono font-medium transition-colors whitespace-nowrap shrink-0 ${
              timerRunning
                ? 'border-blue-600/40 bg-blue-50 text-blue-700 dark:border-sky-400/40 dark:bg-sky-950/50 dark:text-sky-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            {formatClock(timerSeconds)}
          </button>

          <button
            type="button"
            onClick={() =>
              exportSheetToPng(
                activeSheet.elements,
                activeSheet.paperPattern,
                isDark,
                `${activeSheet.title.toLowerCase().replace(/\s+/g, '-')}.png`,
                imageCacheRef.current
              )
            }
            title="Simpan coretan sebagai gambar PNG"
            aria-label="Unduh PNG"
            className="hidden sm:flex w-9 h-9 sm:w-auto sm:px-3 rounded-lg border border-slate-200 dark:border-slate-700 items-center justify-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Unduh</span>
          </button>

          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            title={isDark ? 'Ganti ke Kertas Terang' : 'Ganti ke Mode Gelap'}
            aria-label={isDark ? 'Ganti ke Kertas Terang' : 'Ganti ke Mode Gelap'}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setPanelOpen((o) => !o)}
            aria-expanded={panelOpen}
            className={`h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg flex items-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              panelOpen
                ? 'bg-blue-700 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white'
            }`}
          >
            <PanelRight className="w-3.5 h-3.5" />
            <span className="sm:hidden">Soal</span>
            <span className="hidden sm:inline">Soal & Rumus</span>
          </button>
        </div>
      </header>

      {/* Main Workspace Area */}
      <main className="relative flex-1 flex overflow-hidden">
        <div className="relative flex-1 h-full overflow-hidden">
          <CanvasStage
            elements={activeSheet.elements}
            tool={tool}
            color={color}
            strokeWidth={strokeWidth}
            highlighterColor={highlighterColor}
            paperPattern={activeSheet.paperPattern}
            isDark={isDark}
            viewport={activeSheet.viewport}
            imageCache={imageCacheRef}
            onCommitElement={handleCommitElement}
            onUpdateElement={handleUpdateElement}
            onEraseElements={handleEraseElements}
            onViewportChange={(vp) =>
              updateActiveSheet((s) => ({ ...s, viewport: vp }))
            }
          />

          <Toolbar
            tool={tool}
            color={color}
            highlighterColor={highlighterColor}
            strokeWidth={strokeWidth}
            paperPattern={activeSheet.paperPattern}
            scale={activeSheet.viewport.scale}
            canClear={activeSheet.elements.length > 0}
            onSelectTool={setTool}
            onSelectColor={setColor}
            onSelectHighlighterColor={setHighlighterColor}
            onSelectStrokeWidth={setStrokeWidth}
            onSelectPaperPattern={(pattern: PaperPattern) =>
              updateActiveSheet((s) => ({ ...s, paperPattern: pattern }))
            }
            onZoomChange={(nextScale) =>
              updateActiveSheet((s) => ({
                ...s,
                viewport: { ...s.viewport, scale: nextScale },
              }))
            }
            onResetView={() =>
              updateActiveSheet((s) => ({
                ...s,
                viewport: { x: 0, y: 0, scale: 1 },
              }))
            }
            onClearSheet={handleClearSheet}
          />

          {/* Subtle Action Feedback Toast */}
          {toastMsg && (
            <div
              role="status"
              className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-30 px-3.5 py-2 rounded-lg bg-slate-900/90 dark:bg-slate-100/95 text-white dark:text-slate-900 text-xs font-medium shadow-md whitespace-nowrap"
            >
              {toastMsg}
            </div>
          )}
        </div>

        <SidePanel
          isOpen={panelOpen}
          activeTab={panelTab}
          question={activeSheet.question}
          paperPattern={activeSheet.paperPattern}
          timerSeconds={timerSeconds}
          timerRunning={timerRunning}
          timerMode={timerMode}
          onClose={() => setPanelOpen(false)}
          onChangeTab={setPanelTab}
          onUpdateQuestion={(patch: Partial<QuestionNote>) =>
            updateActiveSheet((s) => ({
              ...s,
              question: { ...s.question, ...patch },
              updatedAt: Date.now(),
            }))
          }
          onInsertImageToCanvas={insertImageToCanvas}
          onInsertTextToCanvas={insertTextToCanvas}
          onSolveWithAi={handleSolveWithAi}
          isSolvingAi={Boolean(solvingSheetIds[activeSheet.id])}
          aiError={aiErrors[activeSheet.id] ?? null}
          onInsertTemplate={handleInsertTemplate}
          onSelectPaperPattern={(pattern: PaperPattern) =>
            updateActiveSheet((s) => ({ ...s, paperPattern: pattern }))
          }
          onClearSheet={handleClearSheet}
          onExportPng={() =>
            exportSheetToPng(
              activeSheet.elements,
              activeSheet.paperPattern,
              isDark,
              `${activeSheet.title.toLowerCase().replace(/\s+/g, '-')}.png`,
              imageCacheRef.current
            )
          }
          onToggleTimer={() => setTimerRunning((r) => !r)}
          onResetTimer={(mode, preset) => {
            setTimerRunning(false);
            setTimerMode(mode);
            setTimerSeconds(preset ?? (mode === 'countdown' ? 50 : 0));
          }}
        />
      </main>
    </div>
  );
}
