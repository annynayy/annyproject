import type {
  CanvasElement,
  PaperPattern,
  Point,
  ShapeElement,
  StrokeElement,
} from '../types/scratchpad';

export function resolveInkColor(color: string, isDark: boolean): string {
  const normalized = color.toLowerCase();
  if (isDark) {
    if (normalized === '#0f172a' || normalized === '#1e293b' || normalized === '#000000') {
      return '#F1F5F9';
    }
    if (normalized === '#1d4ed8') return '#60A5FA';
    if (normalized === '#dc2626') return '#F87171';
    if (normalized === '#059669') return '#34D399';
    if (normalized === '#d97706') return '#FBBF24';
  } else {
    if (normalized === '#f1f5f9' || normalized === '#ffffff' || normalized === '#f8fafc') {
      return '#0F172A';
    }
  }
  return color;
}

export function drawPaperBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  viewport: { x: number; y: number; scale: number },
  pattern: PaperPattern,
  isDark: boolean
) {
  ctx.save();
  ctx.fillStyle = isDark ? '#0F172A' : '#FAF9F6';
  ctx.fillRect(0, 0, width, height);

  if (pattern === 'plain') {
    ctx.restore();
    return;
  }

  const scale = viewport.scale;

  if (pattern === 'grid') {
    const step = 28 * scale;
    const majorStep = step * 5;
    if (step >= 6) {
      const startX = ((viewport.x % step) + step) % step;
      const startY = ((viewport.y % step) + step) % step;

      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.1)' : 'rgba(100, 116, 139, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = startX; x < width; x += step) {
        const px = Math.round(x) + 0.5;
        ctx.moveTo(px, 0);
        ctx.lineTo(px, height);
      }
      for (let y = startY; y < height; y += step) {
        const py = Math.round(y) + 0.5;
        ctx.moveTo(0, py);
        ctx.lineTo(width, py);
      }
      ctx.stroke();

      const majorStartX = ((viewport.x % majorStep) + majorStep) % majorStep;
      const majorStartY = ((viewport.y % majorStep) + majorStep) % majorStep;
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(100, 116, 139, 0.22)';
      ctx.beginPath();
      for (let x = majorStartX; x < width; x += majorStep) {
        const px = Math.round(x) + 0.5;
        ctx.moveTo(px, 0);
        ctx.lineTo(px, height);
      }
      for (let y = majorStartY; y < height; y += majorStep) {
        const py = Math.round(y) + 0.5;
        ctx.moveTo(0, py);
        ctx.lineTo(width, py);
      }
      ctx.stroke();
    }
  } else if (pattern === 'dots') {
    const step = 24 * scale;
    if (step >= 8) {
      const startX = ((viewport.x % step) + step) % step;
      const startY = ((viewport.y % step) + step) % step;
      ctx.fillStyle = isDark ? 'rgba(148, 163, 184, 0.28)' : 'rgba(100, 116, 139, 0.32)';
      const radius = Math.max(1, Math.min(1.6, scale * 1.1));
      for (let x = startX; x < width; x += step) {
        for (let y = startY; y < height; y += step) {
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  } else if (pattern === 'lined') {
    const step = 34 * scale;
    if (step >= 8) {
      const startY = ((viewport.y % step) + step) % step;
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(59, 130, 246, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let y = startY; y < height; y += step) {
        const py = Math.round(y) + 0.5;
        ctx.moveTo(0, py);
        ctx.lineTo(width, py);
      }
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawStroke(
  ctx: CanvasRenderingContext2D,
  el: StrokeElement,
  isDark: boolean
) {
  if (el.points.length === 0) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (el.type === 'highlighter') {
    ctx.globalAlpha = isDark ? 0.38 : 0.34;
    ctx.strokeStyle = el.color;
    ctx.fillStyle = el.color;
  } else {
    ctx.strokeStyle = resolveInkColor(el.color, isDark);
    ctx.fillStyle = resolveInkColor(el.color, isDark);
  }

  ctx.lineWidth = el.width;

  if (el.points.length === 1) {
    ctx.beginPath();
    ctx.arc(el.points[0].x, el.points[0].y, el.width / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(el.points[0].x, el.points[0].y);
  for (let i = 1; i < el.points.length - 1; i++) {
    const midX = (el.points[i].x + el.points[i + 1].x) / 2;
    const midY = (el.points[i].y + el.points[i + 1].y) / 2;
    ctx.quadraticCurveTo(el.points[i].x, el.points[i].y, midX, midY);
  }
  const last = el.points[el.points.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
  ctx.restore();
}

function drawShape(
  ctx: CanvasRenderingContext2D,
  el: ShapeElement,
  isDark: boolean
) {
  ctx.save();
  ctx.strokeStyle = resolveInkColor(el.color, isDark);
  ctx.lineWidth = el.width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (el.dashed) {
    ctx.setLineDash([6, 6]);
  }

  const { start, end } = el;

  if (el.type === 'line' || el.type === 'arrow') {
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();

    if (el.type === 'arrow') {
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const len = Math.hypot(dx, dy);
      if (len > 4) {
        const angle = Math.atan2(dy, dx);
        const headLen = Math.min(16, Math.max(10, el.width * 4));
        ctx.beginPath();
        ctx.moveTo(end.x, end.y);
        ctx.lineTo(
          end.x - headLen * Math.cos(angle - Math.PI / 6),
          end.y - headLen * Math.sin(angle - Math.PI / 6)
        );
        ctx.moveTo(end.x, end.y);
        ctx.lineTo(
          end.x - headLen * Math.cos(angle + Math.PI / 6),
          end.y - headLen * Math.sin(angle + Math.PI / 6)
        );
        ctx.stroke();
      }
    }
  } else if (el.type === 'rect') {
    const x = Math.min(start.x, end.x);
    const y = Math.min(start.y, end.y);
    const w = Math.abs(end.x - start.x);
    const h = Math.abs(end.y - start.y);
    ctx.strokeRect(x, y, w, h);
  } else if (el.type === 'circle') {
    const cx = (start.x + end.x) / 2;
    const cy = (start.y + end.y) / 2;
    const rx = Math.abs(end.x - start.x) / 2;
    const ry = Math.abs(end.y - start.y) / 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawElement(
  ctx: CanvasRenderingContext2D,
  el: CanvasElement,
  isDark: boolean,
  imageCache: Map<string, HTMLImageElement>,
  onImageLoad?: () => void
) {
  if (el.type === 'pen' || el.type === 'highlighter') {
    drawStroke(ctx, el, isDark);
  } else if (
    el.type === 'line' ||
    el.type === 'arrow' ||
    el.type === 'rect' ||
    el.type === 'circle'
  ) {
    drawShape(ctx, el, isDark);
  } else if (el.type === 'text') {
    ctx.save();
    ctx.fillStyle = resolveInkColor(el.color, isDark);
    const fontFamily = el.mono
      ? '"JetBrains Mono", ui-monospace, monospace'
      : '"Plus Jakarta Sans", sans-serif';
    ctx.font = `500 ${el.fontSize}px ${fontFamily}`;
    ctx.textBaseline = 'top';
    const lines = el.text.split('\n');
    const lineHeight = el.fontSize * 1.38;
    lines.forEach((line, idx) => {
      ctx.fillText(line, el.position.x, el.position.y + idx * lineHeight);
    });
    ctx.restore();
  } else if (el.type === 'image') {
    let img = imageCache.get(el.dataUrl);
    if (!img) {
      img = new Image();
      img.onload = () => {
        onImageLoad?.();
      };
      img.src = el.dataUrl;
      imageCache.set(el.dataUrl, img);
    }
    if (img.complete && img.naturalWidth > 0) {
      ctx.save();
      ctx.drawImage(img, el.position.x, el.position.y, el.width, el.height);
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.3)' : 'rgba(15,23,42,0.12)';
      ctx.lineWidth = 1;
      ctx.strokeRect(el.position.x, el.position.y, el.width, el.height);
      ctx.restore();
    }
  }
}

function distToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

export function getElementBounds(el: CanvasElement): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
} {
  switch (el.type) {
    case 'pen':
    case 'highlighter': {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const pt of el.points) {
        minX = Math.min(minX, pt.x - el.width / 2);
        minY = Math.min(minY, pt.y - el.width / 2);
        maxX = Math.max(maxX, pt.x + el.width / 2);
        maxY = Math.max(maxY, pt.y + el.width / 2);
      }
      return { minX, minY, maxX, maxY };
    }
    case 'line':
    case 'arrow':
    case 'rect':
    case 'circle':
      return {
        minX: Math.min(el.start.x, el.end.x),
        minY: Math.min(el.start.y, el.end.y),
        maxX: Math.max(el.start.x, el.end.x),
        maxY: Math.max(el.start.y, el.end.y),
      };
    case 'text': {
      const lines = el.text.split('\n');
      const maxChars = Math.max(...lines.map((l) => l.length), 1);
      const w = maxChars * el.fontSize * (el.mono ? 0.62 : 0.6);
      const h = lines.length * el.fontSize * 1.38;
      return {
        minX: el.position.x,
        minY: el.position.y,
        maxX: el.position.x + w,
        maxY: el.position.y + h,
      };
    }
    case 'image':
      return {
        minX: el.position.x,
        minY: el.position.y,
        maxX: el.position.x + el.width,
        maxY: el.position.y + el.height,
      };
  }
}

export function translateElement(el: CanvasElement, dx: number, dy: number): CanvasElement {
  switch (el.type) {
    case 'pen':
    case 'highlighter':
      return {
        ...el,
        points: el.points.map((pt) => ({ x: pt.x + dx, y: pt.y + dy })),
      };
    case 'line':
    case 'arrow':
    case 'rect':
    case 'circle':
      return {
        ...el,
        start: { x: el.start.x + dx, y: el.start.y + dy },
        end: { x: el.end.x + dx, y: el.end.y + dy },
      };
    case 'text':
    case 'image':
      return {
        ...el,
        position: { x: el.position.x + dx, y: el.position.y + dy },
      };
  }
}

export function isPointNearElement(
  p: Point,
  el: CanvasElement,
  tolerance: number
): boolean {
  if (el.type === 'pen' || el.type === 'highlighter') {
    const r = tolerance + el.width / 2;
    if (el.points.length === 1) {
      return Math.hypot(p.x - el.points[0].x, p.y - el.points[0].y) <= r;
    }
    for (let i = 0; i < el.points.length - 1; i++) {
      if (distToSegment(p, el.points[i], el.points[i + 1]) <= r) {
        return true;
      }
    }
    return false;
  }

  if (el.type === 'line' || el.type === 'arrow') {
    return distToSegment(p, el.start, el.end) <= tolerance + el.width / 2;
  }

  if (el.type === 'rect') {
    const minX = Math.min(el.start.x, el.end.x);
    const maxX = Math.max(el.start.x, el.end.x);
    const minY = Math.min(el.start.y, el.end.y);
    const maxY = Math.max(el.start.y, el.end.y);
    const r = tolerance + el.width / 2;
    const nearTop = distToSegment(p, { x: minX, y: minY }, { x: maxX, y: minY }) <= r;
    const nearBottom = distToSegment(p, { x: minX, y: maxY }, { x: maxX, y: maxY }) <= r;
    const nearLeft = distToSegment(p, { x: minX, y: minY }, { x: minX, y: maxY }) <= r;
    const nearRight = distToSegment(p, { x: maxX, y: minY }, { x: maxX, y: maxY }) <= r;
    return nearTop || nearBottom || nearLeft || nearRight;
  }

  if (el.type === 'circle') {
    const cx = (el.start.x + el.end.x) / 2;
    const cy = (el.start.y + el.end.y) / 2;
    const rx = Math.max(4, Math.abs(el.end.x - el.start.x) / 2);
    const ry = Math.max(4, Math.abs(el.end.y - el.start.y) / 2);
    const normDist = Math.hypot((p.x - cx) / rx, (p.y - cy) / ry);
    const avgR = (rx + ry) / 2;
    const tolRatio = (tolerance + el.width / 2) / avgR;
    return Math.abs(normDist - 1) <= tolRatio;
  }

  if (el.type === 'text') {
    const b = getElementBounds(el);
    return (
      p.x >= b.minX - tolerance &&
      p.x <= b.maxX + tolerance &&
      p.y >= b.minY - tolerance &&
      p.y <= b.maxY + tolerance
    );
  }

  if (el.type === 'image') {
    return (
      p.x >= el.position.x &&
      p.x <= el.position.x + el.width &&
      p.y >= el.position.y &&
      p.y <= el.position.y + el.height
    );
  }

  return false;
}

export function getElementsBounds(elements: CanvasElement[]): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
} | null {
  if (elements.length === 0) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const el of elements) {
    const b = getElementBounds(el);
    minX = Math.min(minX, b.minX);
    minY = Math.min(minY, b.minY);
    maxX = Math.max(maxX, b.maxX);
    maxY = Math.max(maxY, b.maxY);
  }

  return { minX, minY, maxX, maxY };
}

export async function exportSheetToPng(
  elements: CanvasElement[],
  pattern: PaperPattern,
  isDark: boolean,
  filename: string,
  imageCache: Map<string, HTMLImageElement>
) {
  const bounds = getElementsBounds(elements) ?? {
    minX: 0,
    minY: 0,
    maxX: 1200,
    maxY: 800,
  };
  const padding = 64;
  const width = Math.max(800, Math.ceil(bounds.maxX - bounds.minX + padding * 2));
  const height = Math.max(600, Math.ceil(bounds.maxY - bounds.minY + padding * 2));

  const offscreen = document.createElement('canvas');
  const dpr = 2;
  offscreen.width = width * dpr;
  offscreen.height = height * dpr;
  const ctx = offscreen.getContext('2d');
  if (!ctx) return;

  ctx.scale(dpr, dpr);
  const offsetViewport = {
    x: -bounds.minX + padding,
    y: -bounds.minY + padding,
    scale: 1,
  };

  drawPaperBackground(ctx, width, height, offsetViewport, pattern, isDark);

  ctx.save();
  ctx.translate(offsetViewport.x, offsetViewport.y);
  for (const el of elements) {
    drawElement(ctx, el, isDark, imageCache);
  }
  ctx.restore();

  const url = offscreen.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
}
