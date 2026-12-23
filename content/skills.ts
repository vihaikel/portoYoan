import type { ProjectId } from './projects.ts';

/** projects: proyek yang memakainya. note: bukti lain jika bukan dari proyek di situs ini. */
export type Skill = { name: string; projects?: readonly ProjectId[]; note?: string };

export const SKILLS: readonly { name: string; items: readonly Skill[] }[] = [
  {
    name: 'Machine learning',
    items: [
      { name: 'scikit-learn', projects: ['vendai', 'ruang-kuliah'] },
      { name: 'Pandas', projects: ['vendai'] },
      { name: 'NumPy', projects: ['vendai'] },
      { name: 'Rekayasa fitur', projects: ['vendai'] },
      { name: 'Evaluasi model', projects: ['vendai'] },
    ],
  },
  {
    name: 'AI dan computer vision',
    items: [
      { name: 'YOLOv8n', projects: ['cctv'] },
      { name: 'ONNX Runtime', projects: ['cctv'] },
      { name: 'MediaPipe', projects: ['finger-math', 'fruit-ninja', 'wizard-game'] },
      { name: 'OpenCV', projects: ['fruit-ninja'] },
      { name: 'Prompt engineering', note: 'Dicoding Bootcamp Generative AI' },
    ],
  },
  {
    name: 'Data dan backend',
    items: [
      { name: 'Hadoop', projects: ['udara-benowo'] },
      { name: 'Spark', projects: ['udara-benowo'] },
      { name: 'PostgreSQL', projects: ['vendai'] },
      { name: 'FastAPI', projects: ['vendai'] },
      { name: 'Docker', projects: ['cctv', 'udara-benowo'] },
    ],
  },
  {
    name: 'Bahasa pemrograman',
    items: [
      { name: 'Python', projects: ['vendai', 'rag', 'fruit-ninja', 'wizard-game'] },
      { name: 'SQL', projects: ['vendai'] },
      { name: 'JavaScript', projects: ['finger-math'] },
      { name: 'C++', note: 'Latihan sejak Des 2024' },
    ],
  },
  {
    name: 'Kerja tim',
    items: [
      { name: 'Scrum dan Jira', note: 'UNESATECHQUEST, tim 15 orang' },
      { name: 'Dokumen SRS', note: 'UNESATECHQUEST' },
      { name: 'GitHub', note: 'Kode semua proyek di situs ini' },
    ],
  },
];
