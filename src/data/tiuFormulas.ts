import type { CanvasElement, Point } from '../types/scratchpad';

export interface FormulaCategory {
  id: string;
  title: string;
  items: {
    name: string;
    formula: string;
    note: string;
  }[];
}

export const TIU_FORMULAS: FormulaCategory[] = [
  {
    id: 'perbandingan',
    title: 'Perbandingan & Kecepatan',
    items: [
      {
        name: 'Perbandingan Senilai',
        formula: 'a1 / b1 = a2 / b2',
        note: 'Jika A naik maka B ikut naik (kali silang).',
      },
      {
        name: 'Perbandingan Berbalik Nilai',
        formula: 'a1 × b1 = a2 × b2',
        note: 'Pekerja vs waktu: makin banyak pekerja, makin cepat selesai.',
      },
      {
        name: 'Pekerja Gabungan (2 Orang)',
        formula: 'T_gab = (T1 × T2) / (T1 + T2)',
        note: 'Waktu selesai jika dikerjakan bersama-sama.',
      },
      {
        name: 'Jarak, Kecepatan, Waktu',
        formula: 'J = K × W',
        note: 'Susul-menyusul: W = Selisih Jarak / (K2 - K1). Berpapasan: W = Jarak / (K1 + K2).',
      },
    ],
  },
  {
    id: 'aritmatika',
    title: 'Aritmatika Sosial & Persen',
    items: [
      {
        name: 'Persentase Untung / Rugi',
        formula: '%U = (Untung / Modal) × 100%',
        note: 'Selalu bagi dengan Harga Beli (Modal), bukan Harga Jual.',
      },
      {
        name: 'Harga Sebelum Diskon',
        formula: 'Harga Awal = Harga Bayar / (100% - %Diskon)',
        note: 'Diskon bertingkat d1 & d2: Total = d1 + d2 - (d1×d2)/100.',
      },
      {
        name: 'Rata-rata Gabungan',
        formula: 'x̄_gab = (n1·x̄1 + n2·x̄2) / (n1 + n2)',
        note: 'Trik cepat: gunakan selisih rata-rata (metode jungkat-jungkit).',
      },
    ],
  },
  {
    id: 'logika',
    title: 'Silogisme & Himpunan',
    items: [
      {
        name: 'Modus Ponens & Tollens',
        formula: 'p → q, ~q ⊢ ~p',
        note: 'Ekuivalensi implikasi: (p → q) ≡ (~q → ~p) ≡ (~p ∨ q).',
      },
      {
        name: 'Ingkaran Implikasi',
        formula: '~(p → q) ≡ p ∧ ~q',
        note: 'Ingkaran "Semua A adalah B" adalah "Ada A yang bukan B".',
      },
      {
        name: 'Himpunan (2 Irisan)',
        formula: 'n(S) = n(A) + n(B) - n(A∩B) + n(A∪B)ᶜ',
        note: 'Atau: S + Irisan = A + B + Luar.',
      },
    ],
  },
  {
    id: 'peluang',
    title: 'Peluang & Deret',
    items: [
      {
        name: 'Permutasi vs Kombinasi',
        formula: 'P(n,r) = n!/(n-r)!  |  C(n,r) = n!/[r!(n-r)!]',
        note: 'Permutasi perhatikan urutan (ketua/sekretaris); Kombinasi acak (salaman/tim).',
      },
      {
        name: 'Pola Deret Umum',
        formula: '±konstan · bertingkat · ×/÷ · Fibonacci · 2/3 larik',
        note: 'Jika angka naik-turun drastis, cek pola lompat (2 larik atau 3 larik).',
      },
    ],
  },
];

function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createVenn2Template(center: Point, color: string): CanvasElement[] {
  const r = 85;
  const offset = 52;
  return [
    {
      id: uid('tpl'),
      type: 'rect',
      start: { x: center.x - 190, y: center.y - 125 },
      end: { x: center.x + 190, y: center.y + 125 },
      color,
      width: 2,
    },
    {
      id: uid('tpl'),
      type: 'circle',
      start: { x: center.x - offset - r, y: center.y - r },
      end: { x: center.x - offset + r, y: center.y + r },
      color,
      width: 2,
    },
    {
      id: uid('tpl'),
      type: 'circle',
      start: { x: center.x + offset - r, y: center.y - r },
      end: { x: center.x + offset + r, y: center.y + r },
      color,
      width: 2,
    },
    {
      id: uid('tpl'),
      type: 'text',
      position: { x: center.x - 175, y: center.y - 110 },
      text: 'S =',
      color,
      fontSize: 16,
    },
    {
      id: uid('tpl'),
      type: 'text',
      position: { x: center.x - 95, y: center.y - 102 },
      text: 'A',
      color,
      fontSize: 16,
    },
    {
      id: uid('tpl'),
      type: 'text',
      position: { x: center.x + 82, y: center.y - 102 },
      text: 'B',
      color,
      fontSize: 16,
    },
  ];
}

export function createVenn3Template(center: Point, color: string): CanvasElement[] {
  const r = 75;
  return [
    {
      id: uid('tpl'),
      type: 'rect',
      start: { x: center.x - 195, y: center.y - 150 },
      end: { x: center.x + 195, y: center.y + 155 },
      color,
      width: 2,
    },
    {
      id: uid('tpl'),
      type: 'circle',
      start: { x: center.x - 45 - r, y: center.y - 35 - r },
      end: { x: center.x - 45 + r, y: center.y - 35 + r },
      color,
      width: 2,
    },
    {
      id: uid('tpl'),
      type: 'circle',
      start: { x: center.x + 45 - r, y: center.y - 35 - r },
      end: { x: center.x + 45 + r, y: center.y - 35 + r },
      color,
      width: 2,
    },
    {
      id: uid('tpl'),
      type: 'circle',
      start: { x: center.x - r, y: center.y + 42 - r },
      end: { x: center.x + r, y: center.y + 42 + r },
      color,
      width: 2,
    },
    {
      id: uid('tpl'),
      type: 'text',
      position: { x: center.x - 180, y: center.y - 135 },
      text: 'S =',
      color,
      fontSize: 16,
    },
  ];
}

export function createComparisonTableTemplate(center: Point, color: string): CanvasElement[] {
  const w = 140;
  const h = 48;
  const left = center.x - w;
  const top = center.y - h * 1.5;
  const elements: CanvasElement[] = [
    {
      id: uid('tpl'),
      type: 'rect',
      start: { x: left, y: top },
      end: { x: left + w * 2, y: top + h * 3 },
      color,
      width: 2,
    },
    {
      id: uid('tpl'),
      type: 'line',
      start: { x: center.x, y: top },
      end: { x: center.x, y: top + h * 3 },
      color,
      width: 2,
    },
    {
      id: uid('tpl'),
      type: 'line',
      start: { x: left, y: top + h },
      end: { x: left + w * 2, y: top + h },
      color,
      width: 2,
    },
    {
      id: uid('tpl'),
      type: 'line',
      start: { x: left, y: top + h * 2 },
      end: { x: left + w * 2, y: top + h * 2 },
      color,
      width: 2,
    },
  ];
  return elements;
}

export function createNumberLineTemplate(center: Point, color: string): CanvasElement[] {
  const half = 180;
  const elements: CanvasElement[] = [
    {
      id: uid('tpl'),
      type: 'arrow',
      start: { x: center.x - half, y: center.y },
      end: { x: center.x + half, y: center.y },
      color,
      width: 2,
    },
  ];
  const step = 45;
  for (let i = -3; i <= 3; i++) {
    const x = center.x + i * step;
    elements.push({
      id: uid('tpl'),
      type: 'line',
      start: { x, y: center.y - 8 },
      end: { x, y: center.y + 8 },
      color,
      width: 2,
    });
  }
  return elements;
}

export function createCoordinateAxesTemplate(center: Point, color: string): CanvasElement[] {
  return [
    {
      id: uid('tpl'),
      type: 'arrow',
      start: { x: center.x - 160, y: center.y },
      end: { x: center.x + 160, y: center.y },
      color,
      width: 2,
    },
    {
      id: uid('tpl'),
      type: 'arrow',
      start: { x: center.x, y: center.y + 140 },
      end: { x: center.x, y: center.y - 140 },
      color,
      width: 2,
    },
    {
      id: uid('tpl'),
      type: 'text',
      position: { x: center.x + 148, y: center.y + 12 },
      text: 'x',
      color,
      fontSize: 15,
    },
    {
      id: uid('tpl'),
      type: 'text',
      position: { x: center.x + 12, y: center.y - 142 },
      text: 'y',
      color,
      fontSize: 15,
    },
  ];
}
