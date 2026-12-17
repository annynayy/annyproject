import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import type {
  CanvasElement,
  PaperPattern,
  Point,
  ShapeElement,
  StrokeElement,
  TextElement,
  ToolType,
} from '../types/scratchpad';
import {
  drawElement,
  drawPaperBackground,
  getElementBounds,
  isPointNearElement,
  resolveInkColor,
  translateElement,
} from '../utils/canvasRenderer';

interface CanvasStageProps {
  elements: CanvasElement[];
  tool: ToolType;
  color: string;
  strokeWidth: number;
  highlighterColor: string;
  paperPattern: PaperPattern;
  isDark: boolean;
  viewport: { x: number; y: number; scale: number };
  imageCache: React.MutableRefObject<Map<string, HTMLImageElement>>;
  onCommitElement: (element: CanvasElement) => void;
  onUpdateElement: (element: CanvasElement) => void;
  onEraseElements: (idsToRemove: string[], pushHistory: boolean) => void;
  onViewportChange: (viewport: { x: number; y: number; scale: number }) => void;
}

interface PendingText {
  editingId: string | null;
  worldPos: Point;
  screenPos: Point;
  value: string;
  mono: boolean;
  color: string;
  fontSize: number;
}

const MATH_SYMBOLS = ['×', '÷', '√', '²', '³', '±', '≠', '≤', '≥', '→', '↔', '∩', '∪', '°'];

function applyAutoMathShortcuts(text: string): string {
  return text
    .replace(/<->/g, '↔')
    .replace(/->/g, '→')
    .replace(/!=/g, '≠')
    .replace(/<=/g, '≤')
    .replace(/>=/g, '≥')
    .replace(/\^2/g, '²')
    .replace(/\^3/g, '³');
}

export const CanvasStage: React.FC<CanvasStageProps> = ({
  elements,
  tool,
  color,
  strokeWidth,
  highlighterColor,
  paperPattern,
  isDark,
  viewport,
  imageCache,
  onCommitElement,
  onUpdateElement,
  onEraseElements,
  onViewportChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [size, setSize] = useState({ width: 1200, height: 800 });
  const [draftElement, setDraftElement] = useState<CanvasElement | null>(null);
  const [pendingText, setPendingText] = useState<PendingText | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<Point>({ x: 0, y: 0 });
  const [spacePressed, setSpacePressed] = useState(false);
  const [eraserCursor, setEraserCursor] = useState<Point | null>(null);

  const interactionRef = useRef<{
    mode: 'none' | 'draw' | 'pan' | 'erase' | 'drag';
    pointerId: number | null;
    pointerType: string;
    startScreen: Point;
    startWorld: Point;
    startViewport: { x: number; y: number };
    erasedAny: boolean;
  }>({
    mode: 'none',
    pointerId: null,
    pointerType: 'mouse',
    startScreen: { x: 0, y: 0 },
    startWorld: { x: 0, y: 0 },
    startViewport: { x: 0, y: 0 },
    erasedAny: false,
  });

  // Clear selection when switching away from select tool
  useEffect(() => {
    if (tool !== 'select') {
      setSelectedId(null);
    }
  }, [tool]);

  // Delete selected element with Delete/Backspace
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        onEraseElements([selectedId], true);
        setSelectedId(null);
      } else if (e.key === 'Escape' && selectedId) {
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId, onEraseElements]);

  // Track container dimensions
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ width: rect.width, height: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Spacebar temporary pan mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        setSpacePressed(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpacePressed(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    if (pendingText) {
      setTimeout(() => textareaRef.current?.focus(), 10);
    }
  }, [pendingText?.worldPos.x, pendingText?.worldPos.y, pendingText?.editingId]);

  const screenToWorld = useCallback(
    (clientX: number, clientY: number): { screen: Point; world: Point } => {
      const rect = canvasRef.current?.getBoundingClientRect();
      const sx = clientX - (rect?.left ?? 0);
      const sy = clientY - (rect?.top ?? 0);
      return {
        screen: { x: sx, y: sy },
        world: {
          x: (sx - viewport.x) / viewport.scale,
          y: (sy - viewport.y) / viewport.scale,
        },
      };
    },
    [viewport]
  );

  const worldToScreen = useCallback(
    (world: Point): Point => ({
      x: world.x * viewport.scale + viewport.x,
      y: world.y * viewport.scale + viewport.y,
    }),
    [viewport]
  );

  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const targetW = Math.floor(size.width * dpr);
    const targetH = Math.floor(size.height * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    drawPaperBackground(ctx, size.width, size.height, viewport, paperPattern, isDark);

    ctx.save();
    ctx.translate(viewport.x, viewport.y);
    ctx.scale(viewport.scale, viewport.scale);

    for (const el of elements) {
      if (pendingText && pendingText.editingId === el.id) continue;
      const rendered =
        el.id === selectedId && (dragOffset.x !== 0 || dragOffset.y !== 0)
          ? translateElement(el, dragOffset.x, dragOffset.y)
          : el;
      drawElement(ctx, rendered, isDark, imageCache.current, () => renderCanvas());

      if (el.id === selectedId) {
        const b = getElementBounds(rendered);
        const pad = 6 / viewport.scale;
        ctx.save();
        ctx.strokeStyle = isDark ? '#38BDF8' : '#1D4ED8';
        ctx.lineWidth = 1.5 / viewport.scale;
        ctx.setLineDash([5 / viewport.scale, 4 / viewport.scale]);
        ctx.strokeRect(
          b.minX - pad,
          b.minY - pad,
          b.maxX - b.minX + pad * 2,
          b.maxY - b.minY + pad * 2
        );
        ctx.restore();
      }
    }

    if (draftElement) {
      drawElement(ctx, draftElement, isDark, imageCache.current);
    }

    ctx.restore();

    if (tool === 'eraser' && !spacePressed && eraserCursor) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(eraserCursor.x, eraserCursor.y, 12, 0, Math.PI * 2);
      ctx.strokeStyle = isDark ? 'rgba(248, 250, 252, 0.7)' : 'rgba(15, 23, 42, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }, [
    size,
    viewport,
    paperPattern,
    isDark,
    elements,
    pendingText,
    selectedId,
    dragOffset,
    draftElement,
    tool,
    spacePressed,
    eraserCursor,
    imageCache,
  ]);

  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  const commitPendingText = () => {
    if (!pendingText) return;
    const trimmed = pendingText.value.replace(/\s+$/g, '');
    if (pendingText.editingId) {
      if (trimmed.length === 0) {
        onEraseElements([pendingText.editingId], true);
      } else {
        const existing = elements.find((e) => e.id === pendingText.editingId);
        if (existing && existing.type === 'text') {
          onUpdateElement({
            ...existing,
            text: trimmed,
            mono: pendingText.mono,
          });
        }
      }
    } else if (trimmed.length > 0) {
      onCommitElement({
        id: `txt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'text',
        position: pendingText.worldPos,
        text: trimmed,
        color: pendingText.color,
        fontSize: pendingText.fontSize,
        mono: pendingText.mono,
      });
    }
    setPendingText(null);
  };

  const openTextEditorForElement = (el: TextElement) => {
    setSelectedId(null);
    setPendingText({
      editingId: el.id,
      worldPos: el.position,
      screenPos: worldToScreen(el.position),
      value: el.text,
      mono: Boolean(el.mono),
      color: el.color,
      fontSize: el.fontSize,
    });
  };

  const findTopElementAt = useCallback(
    (world: Point): CanvasElement | null => {
      const tolerance = 12 / viewport.scale;
      for (let i = elements.length - 1; i >= 0; i--) {
        if (isPointNearElement(world, elements[i], tolerance)) {
          return elements[i];
        }
      }
      return null;
    },
    [elements, viewport.scale]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pendingText) {
      commitPendingText();
      return;
    }

    const activeTool = spacePressed || e.button === 1 ? 'pan' : tool;
    const { screen, world } = screenToWorld(e.clientX, e.clientY);

    e.currentTarget.setPointerCapture(e.pointerId);

    if (activeTool === 'pan') {
      interactionRef.current = {
        mode: 'pan',
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        startScreen: screen,
        startWorld: world,
        startViewport: { x: viewport.x, y: viewport.y },
        erasedAny: false,
      };
      return;
    }

    if (activeTool === 'select') {
      const hit = findTopElementAt(world);
      if (hit) {
        setSelectedId(hit.id);
        setDragOffset({ x: 0, y: 0 });
        interactionRef.current = {
          mode: 'drag',
          pointerId: e.pointerId,
          pointerType: e.pointerType,
          startScreen: screen,
          startWorld: world,
          startViewport: { x: viewport.x, y: viewport.y },
          erasedAny: false,
        };
      } else {
        setSelectedId(null);
      }
      return;
    }

    if (activeTool === 'text') {
      const hit = findTopElementAt(world);
      if (hit && hit.type === 'text') {
        openTextEditorForElement(hit);
        return;
      }
      setPendingText({
        editingId: null,
        worldPos: world,
        screenPos: screen,
        value: '',
        mono: true,
        color,
        fontSize: Math.max(16, strokeWidth * 2.8 + 12),
      });
      return;
    }

    if (activeTool === 'eraser') {
      interactionRef.current = {
        mode: 'erase',
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        startScreen: screen,
        startWorld: world,
        startViewport: { x: viewport.x, y: viewport.y },
        erasedAny: false,
      };
      const tolerance = 14 / viewport.scale;
      const hits = elements
        .filter((el) => isPointNearElement(world, el, tolerance))
        .map((el) => el.id);
      if (hits.length > 0) {
        interactionRef.current.erasedAny = true;
        onEraseElements(hits, true);
      }
      return;
    }

    interactionRef.current = {
      mode: 'draw',
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      startScreen: screen,
      startWorld: world,
      startViewport: { x: viewport.x, y: viewport.y },
      erasedAny: false,
    };

    const id = `${activeTool}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    if (activeTool === 'pen' || activeTool === 'highlighter') {
      const stroke: StrokeElement = {
        id,
        type: activeTool,
        points: [world],
        color: activeTool === 'highlighter' ? highlighterColor : color,
        width: activeTool === 'highlighter' ? 18 : strokeWidth,
      };
      setDraftElement(stroke);
    } else {
      const shape: ShapeElement = {
        id,
        type: activeTool,
        start: world,
        end: world,
        color,
        width: Math.max(2, strokeWidth),
      };
      setDraftElement(shape);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { screen, world } = screenToWorld(e.clientX, e.clientY);

    if (tool === 'eraser') {
      setEraserCursor(screen);
    } else if (eraserCursor) {
      setEraserCursor(null);
    }

    const state = interactionRef.current;
    if (state.mode === 'none' || state.pointerId !== e.pointerId) return;

    if (state.mode === 'pan') {
      const dx = screen.x - state.startScreen.x;
      const dy = screen.y - state.startScreen.y;
      onViewportChange({
        ...viewport,
        x: state.startViewport.x + dx,
        y: state.startViewport.y + dy,
      });
      return;
    }

    if (state.mode === 'drag' && selectedId) {
      setDragOffset({
        x: world.x - state.startWorld.x,
        y: world.y - state.startWorld.y,
      });
      return;
    }

    if (state.mode === 'erase') {
      const tolerance = 14 / viewport.scale;
      const hits = elements
        .filter((el) => isPointNearElement(world, el, tolerance))
        .map((el) => el.id);
      if (hits.length > 0) {
        const pushHist = !state.erasedAny;
        state.erasedAny = true;
        onEraseElements(hits, pushHist);
      }
      return;
    }

    if (state.mode === 'draw' && draftElement) {
      if (draftElement.type === 'pen' || draftElement.type === 'highlighter') {
        const pts = draftElement.points;
        const last = pts[pts.length - 1];
        const isMouse = state.pointerType === 'mouse';
        const minDist = (isMouse ? 3.5 : 1.5) / viewport.scale;
        if (Math.hypot(world.x - last.x, world.y - last.y) >= minDist) {
          // Adaptive stabilization for mouse jitter
          const nextPt = isMouse
            ? {
                x: last.x * 0.42 + world.x * 0.58,
                y: last.y * 0.42 + world.y * 0.58,
              }
            : world;
          setDraftElement({
            ...draftElement,
            points: [...pts, nextPt],
          });
        }
      } else if (
        draftElement.type === 'line' ||
        draftElement.type === 'arrow' ||
        draftElement.type === 'rect' ||
        draftElement.type === 'circle'
      ) {
        let endPt = world;
        if (e.shiftKey) {
          const dx = world.x - draftElement.start.x;
          const dy = world.y - draftElement.start.y;
          if (draftElement.type === 'line' || draftElement.type === 'arrow') {
            if (Math.abs(dx) > Math.abs(dy) * 2) {
              endPt = { x: world.x, y: draftElement.start.y };
            } else if (Math.abs(dy) > Math.abs(dx) * 2) {
              endPt = { x: draftElement.start.x, y: world.y };
            } else {
              const side = Math.max(Math.abs(dx), Math.abs(dy));
              endPt = {
                x: draftElement.start.x + Math.sign(dx) * side,
                y: draftElement.start.y + Math.sign(dy) * side,
              };
            }
          } else {
            const side = Math.max(Math.abs(dx), Math.abs(dy));
            endPt = {
              x: draftElement.start.x + Math.sign(dx || 1) * side,
              y: draftElement.start.y + Math.sign(dy || 1) * side,
            };
          }
        }
        setDraftElement({
          ...draftElement,
          end: endPt,
        });
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const state = interactionRef.current;
    if (state.pointerId !== e.pointerId) return;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (state.mode === 'drag' && selectedId && (dragOffset.x !== 0 || dragOffset.y !== 0)) {
      const target = elements.find((el) => el.id === selectedId);
      if (target) {
        onUpdateElement(translateElement(target, dragOffset.x, dragOffset.y));
      }
      setDragOffset({ x: 0, y: 0 });
    }

    if (state.mode === 'draw' && draftElement) {
      onCommitElement(draftElement);
      setDraftElement(null);
    }

    interactionRef.current = {
      mode: 'none',
      pointerId: null,
      pointerType: 'mouse',
      startScreen: { x: 0, y: 0 },
      startWorld: { x: 0, y: 0 },
      startViewport: { x: 0, y: 0 },
      erasedAny: false,
    };
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (tool !== 'select' && tool !== 'text') return;
    const { screen, world } = screenToWorld(e.clientX, e.clientY);
    const hit = findTopElementAt(world);
    if (hit && hit.type === 'text') {
      openTextEditorForElement(hit);
    } else if (!hit) {
      setPendingText({
        editingId: null,
        worldPos: world,
        screenPos: screen,
        value: '',
        mono: true,
        color,
        fontSize: Math.max(16, strokeWidth * 2.8 + 12),
      });
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const { screen } = screenToWorld(e.clientX, e.clientY);

    if (e.ctrlKey || e.metaKey) {
      const factor = e.deltaY < 0 ? 1.09 : 0.92;
      const nextScale = Math.min(3, Math.max(0.35, viewport.scale * factor));
      const ratio = nextScale / viewport.scale;
      onViewportChange({
        scale: nextScale,
        x: screen.x - (screen.x - viewport.x) * ratio,
        y: screen.y - (screen.y - viewport.y) * ratio,
      });
    } else {
      onViewportChange({
        ...viewport,
        x: viewport.x - e.deltaX,
        y: viewport.y - e.deltaY,
      });
    }
  };

  const insertSymbolAtCursor = (symbol: string) => {
    if (!pendingText || !textareaRef.current) return;
    const el = textareaRef.current;
    const start = el.selectionStart ?? pendingText.value.length;
    const end = el.selectionEnd ?? pendingText.value.length;
    const nextVal =
      pendingText.value.slice(0, start) + symbol + pendingText.value.slice(end);
    setPendingText({ ...pendingText, value: nextVal });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + symbol.length, start + symbol.length);
    });
  };

  const cursorClass =
    spacePressed || tool === 'pan'
      ? 'cursor-grab active:cursor-grabbing'
      : tool === 'select'
      ? 'cursor-default'
      : tool === 'text'
      ? 'cursor-text'
      : tool === 'eraser'
      ? 'cursor-none'
      : 'cursor-crosshair';

  const isMobileViewport = size.width < 768;
  const editorWidth = Math.min(370, Math.max(240, size.width - (isMobileViewport ? 24 : 96)));
  const minEditorLeft = isMobileViewport ? 12 : 68;
  const maxEditorLeft = Math.max(minEditorLeft, size.width - editorWidth - 12);
  const editorLeft = pendingText
    ? Math.max(minEditorLeft, Math.min(pendingText.screenPos.x, maxEditorLeft))
    : 0;
  const maxEditorTop = Math.max(12, size.height - (isMobileViewport ? 230 : 190));
  const editorTop = pendingText
    ? Math.max(12, Math.min(pendingText.screenPos.y, maxEditorTop))
    : 0;

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        onPointerLeave={() => setEraserCursor(null)}
        onWheel={handleWheel}
        className={`block w-full h-full touch-none ${cursorClass}`}
      />

      {pendingText && (
        <div
          style={{ left: editorLeft, top: editorTop, width: editorWidth }}
          className="absolute z-30 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-blue-600 dark:border-sky-400 shadow-lg overflow-hidden"
        >
          {/* Floating TIU Math Symbol Bar */}
          <div className="px-2 py-1.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-800/70">
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-0.5">
              {MATH_SYMBOLS.map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    insertSymbolAtCursor(sym);
                  }}
                  className="w-7 h-7 sm:w-6 sm:h-6 rounded text-xs font-mono font-medium text-slate-700 dark:text-slate-200 hover:bg-blue-100 hover:text-blue-800 dark:hover:bg-sky-900/60 dark:hover:text-sky-300 flex items-center justify-center shrink-0"
                >
                  {sym}
                </button>
              ))}
            </div>
          </div>

          <textarea
            ref={textareaRef}
            value={pendingText.value}
            onChange={(e) =>
              setPendingText({
                ...pendingText,
                value: applyAutoMathShortcuts(e.target.value),
              })
            }
            onBlur={commitPendingText}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                commitPendingText();
              } else if (e.key === 'Escape') {
                e.preventDefault();
                setPendingText(null);
              }
            }}
            placeholder="Ketik hitungan / deret / silogisme..."
            rows={3}
            style={{
              color: resolveInkColor(pendingText.color, isDark),
              fontSize: `${Math.max(15, pendingText.fontSize * viewport.scale)}px`,
            }}
            className={`w-full bg-transparent px-3 py-2 font-medium leading-snug outline-none resize-y min-h-[72px] ${
              pendingText.mono ? 'font-mono' : ''
            }`}
          />

          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setPendingText({ ...pendingText, mono: !pendingText.mono });
                }}
                className={`px-2 py-1 rounded font-medium transition-colors whitespace-nowrap shrink-0 ${
                  pendingText.mono
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                Angka Sejajar
              </button>
              <span className="hidden sm:inline whitespace-nowrap truncate">
                Ketik -&gt; jadi → · ^2 jadi ²
              </span>
            </div>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                commitPendingText();
              }}
              className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-700 text-white dark:bg-sky-500 dark:text-slate-950 font-semibold whitespace-nowrap shrink-0"
            >
              <Check className="w-3 h-3" />
              Simpan
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
