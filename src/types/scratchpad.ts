export type ToolType =
  | 'select'
  | 'pen'
  | 'highlighter'
  | 'line'
  | 'arrow'
  | 'rect'
  | 'circle'
  | 'text'
  | 'eraser'
  | 'pan';

export type PaperPattern = 'grid' | 'dots' | 'lined' | 'plain';

export interface Point {
  x: number;
  y: number;
}

export interface StrokeElement {
  id: string;
  type: 'pen' | 'highlighter';
  points: Point[];
  color: string;
  width: number;
}

export interface ShapeElement {
  id: string;
  type: 'line' | 'arrow' | 'rect' | 'circle';
  start: Point;
  end: Point;
  color: string;
  width: number;
  dashed?: boolean;
}

export interface TextElement {
  id: string;
  type: 'text';
  position: Point;
  text: string;
  color: string;
  fontSize: number;
  mono?: boolean;
}

export interface ImageElement {
  id: string;
  type: 'image';
  position: Point;
  width: number;
  height: number;
  dataUrl: string;
}

export type CanvasElement =
  | StrokeElement
  | ShapeElement
  | TextElement
  | ImageElement;

export interface TiuSolutionStep {
  judul: string;
  penjelasan: string;
  hitungan?: string;
}

export interface TiuSolution {
  kategori: string;
  ringkasanSoal: string;
  langkahPenyelesaian: TiuSolutionStep[];
  jawabanAkhir: string;
  trikCepat: string;
}

export interface QuestionNote {
  text: string;
  imageDataUrl: string | null;
  selectedOption: string | null;
  aiSolution?: TiuSolution | null;
}

export interface SheetData {
  id: string;
  title: string;
  elements: CanvasElement[];
  redoStack: CanvasElement[][];
  paperPattern: PaperPattern;
  viewport: {
    x: number;
    y: number;
    scale: number;
  };
  question: QuestionNote;
  updatedAt: number;
}
