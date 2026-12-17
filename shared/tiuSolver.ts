import { GoogleGenAI } from '@google/genai';

export const TIU_SOLUTION_SCHEMA = {
  type: 'object',
  properties: {
    kategori: {
      type: 'string',
      description:
        'Kategori soal TIU, misalnya: Deret Angka, Perbandingan Berbalik Nilai, Silogisme, Penalaran Analitis, Figural, Aritmatika Sosial, atau Peluang.',
    },
    ringkasanSoal: {
      type: 'string',
      description: 'Ringkasan singkat inti pertanyaan dan data yang diketahui dari soal.',
    },
    langkahPenyelesaian: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          judul: {
            type: 'string',
            description: 'Judul singkat langkah penyelesaian.',
          },
          penjelasan: {
            type: 'string',
            description: 'Penjelasan jelas dan runtut untuk langkah ini.',
          },
          hitungan: {
            type: 'string',
            description:
              'Persamaan, pola deret, atau perhitungan matematis/logika singkat. Kosongkan string jika tidak diperlukan.',
          },
        },
        required: ['judul', 'penjelasan'],
      },
      description: 'Urutan langkah penyelesaian soal dari awal hingga menemukan jawaban.',
    },
    jawabanAkhir: {
      type: 'string',
      description: 'Kesimpulan jawaban akhir beserta huruf pilihan ganda (A-E) jika tersedia di soal.',
    },
    trikCepat: {
      type: 'string',
      description: 'Satu tips atau cara cepat yang relevan untuk mengerjakan soal TIU tipe ini.',
    },
  },
  required: [
    'kategori',
    'ringkasanSoal',
    'langkahPenyelesaian',
    'jawabanAkhir',
    'trikCepat',
  ],
};

export interface SolveTiuPayload {
  text?: string;
  imageDataUrl?: string | null;
  selectedOption?: string | null;
}

export class SolveTiuHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  return {
    mimeType: match[1],
    data: match[2],
  };
}

export async function solveTiuProblem(
  body: SolveTiuPayload,
  apiKey: string | undefined
): Promise<unknown> {
  const questionText = typeof body?.text === 'string' ? body.text.trim() : '';
  const imageDataUrl =
    typeof body?.imageDataUrl === 'string' ? body.imageDataUrl : null;
  const selectedOption =
    typeof body?.selectedOption === 'string' ? body.selectedOption.trim() : '';

  if (!questionText && !imageDataUrl) {
    throw new SolveTiuHttpError(
      400,
      'Masukkan teks soal atau tempel gambar soal terlebih dahulu.'
    );
  }

  if (!apiKey) {
    throw new SolveTiuHttpError(
      500,
      'API key belum tersedia. Pastikan GEMINI_API_KEY sudah diatur.'
    );
  }

  const inputBlocks: Array<
    | { type: 'image'; mime_type: string; data: string }
    | { type: 'text'; text: string }
  > = [];

  if (imageDataUrl) {
    const parsed = parseDataUrl(imageDataUrl);
    if (!parsed) {
      throw new SolveTiuHttpError(
        400,
        'Format gambar soal tidak valid. Gunakan gambar PNG, JPG, atau WebP.'
      );
    }
    inputBlocks.push({
      type: 'image',
      mime_type: parsed.mimeType,
      data: parsed.data,
    });
  }

  const promptParts: string[] = [];
  if (questionText) {
    promptParts.push(`Teks soal TIU:\n${questionText}`);
  } else {
    promptParts.push(
      'Baca dan analisis soal TIU pada gambar yang dilampirkan secara cermat.'
    );
  }

  if (selectedOption) {
    promptParts.push(
      `Catatan: Pengguna sementara memilih opsi "${selectedOption}". Evaluasi dengan teliti apakah opsi tersebut benar atau keliru berdasarkan perhitungan.`
    );
  }

  promptParts.push(
    'Berikan langkah penyelesaian yang runtut, akurat, mudah dipahami, dan langsung ke inti perhitungan/logika TIU.'
  );

  inputBlocks.push({
    type: 'text',
    text: promptParts.join('\n\n'),
  });

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction:
        'Kamu adalah tutor ahli Tes Intelegensia Umum (TIU) untuk ujian CPNS/SKD dan UTBK berbahasa Indonesia. ' +
        'Tugasmu menganalisis soal verbal (analogi, silogisme, penalaran analitis), numerik (berhitung, deret angka/huruf, perbandingan, aritmatika sosial, peluang), dan figural (pola gambar, rotasi, pencerminan). ' +
        'Selalu periksa ulang perhitungan matematis dan aturan logika formal sebelum menyimpulkan jawaban akhir. Jangan mengarang angka atau opsi yang tidak ada di soal.',
      input: inputBlocks,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: TIU_SOLUTION_SCHEMA,
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      throw new SolveTiuHttpError(
        502,
        'Respons pembahasan kosong. Silakan coba analisis ulang.'
      );
    }

    return JSON.parse(rawText);
  } catch (err: unknown) {
    if (err instanceof SolveTiuHttpError) {
      throw err;
    }
    const errorObj = err as { status?: number; message?: string };
    const msg = errorObj?.message || 'Gagal menganalisis soal TIU.';
    const status = typeof errorObj?.status === 'number' ? errorObj.status : 500;

    if (
      status === 403 ||
      msg.includes('PERMISSION_DENIED') ||
      msg.includes('API_KEY_INVALID')
    ) {
      throw new SolveTiuHttpError(
        403,
        'API key tidak valid atau tidak memiliki izin. Periksa GEMINI_API_KEY Anda.'
      );
    }

    if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
      throw new SolveTiuHttpError(
        429,
        'Kuota permintaan API sedang penuh. Tunggu sebentar atau periksa kuota API key Anda.'
      );
    }

    throw new SolveTiuHttpError(
      status >= 400 && status < 600 ? status : 500,
      `Terjadi kendala saat menganalisis soal: ${msg}`
    );
  }
}
