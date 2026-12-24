import type { ProjectId } from './projects.ts';

export type Experience = {
  title: string;
  when: string;
  about: string;
  points: readonly string[];
  project?: ProjectId;
};

export const EXPERIENCES: readonly Experience[] = [
  {
    title: 'Project Manager, UNESATECHQUEST',
    when: 'Agu 2026 sampai sekarang',
    about: 'Program pengembangan perangkat lunak mahasiswa, Kediri',
    points: [
      'Memimpin 15 mahasiswa dari analisis kebutuhan, pengembangan, sampai pengujian.',
      'Merencanakan sprint di Jira dengan Scrum dan menyelesaikan 6 modul.',
      'Menulis dokumen SRS dan proposal proyek.',
      'Menguji sebelum rilis, lalu menemukan dan menutup 4 bug.',
    ],
  },
  {
    title: 'Capstone VendAI, Dicoding Bootcamp Generative AI',
    when: 'Agu sampai Des 2026',
    about: 'Sistem rekomendasi vendor, kerja tim',
    points: [
      'Membersihkan data 24.112 pemasok dan membuat 8 fitur risiko.',
      'Membandingkan tiga model dengan 5-fold cross-validation. ROC-AUC model terbaik 0,934, baseline 0,922.',
      'Dari vendor yang ditandai berisiko tinggi, 94,8% memang berisiko.',
    ],
    project: 'vendai',
  },
];

export const EDUCATION = {
  title: 'S1 Informatika, Universitas Negeri Surabaya',
  when: 'Agu 2024, perkiraan lulus 2028',
  about: 'IPK 3,79 dari 4,00',
} as const;

export const CERTIFICATES: readonly { name: string; when: string; proof?: string }[] = [
  {
    name: 'AWS Certified AI Practitioner',
    when: 'Nov 2026',
    proof: 'https://www.credly.com/badges/b84e2b97-fd84-4450-b742-bcd864e0cf44',
  },
  { name: 'Dicoding Bootcamp Generative AI', when: 'Des 2026' },
  {
    name: 'AWS Knowledge: Cloud Essentials',
    when: 'Jul 2026',
    proof: 'https://www.credly.com/badges/ede3073b-a276-4671-a246-9c55010c4a36',
  },
];

/** Linimasa belajar, dari yang paling lama. */
export const LEARNING: readonly { when: string; what: string }[] = [
  { when: 'Des 2024', what: 'Latihan C++: perulangan, array, dan Fibonacci.' },
  { when: 'Okt 2025', what: 'E-commerce sederhana dengan Tailwind dan JavaScript.' },
  { when: 'Agu 2026', what: 'Mulai VendAI: model, API, dan database dalam satu sistem.' },
  { when: 'Okt 2026', what: 'Tiga game computer vision: Finger Math, Fruit Ninja, dan Wizard Game.' },
  { when: 'Des 2026', what: 'Spark dan HDFS, model yang berjalan di ESP32, dan YOLOv8n.' },
  { when: 'Des 2026', what: 'RAG Doc Assistant: tanya jawab dokumen dengan Qdrant dan Gemini.' },
  { when: 'Sekarang', what: 'Mengembangkan dashboard deteksi churn pelanggan.' },
];
