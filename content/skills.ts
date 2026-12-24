export type Skill = { name: string; level: number };

/**
 * Persentasenya disetujui Yoan, dihitung dari jumlah proyek yang memakainya:
 * 4 proyek 90, 3 proyek 80, 1 sampai 2 proyek 70. Dipilih untuk ML/AI Engineer dan Data Analyst / Data Science.
 * Alat data engineering ada di Tambahan.
 */
export const SKILLS: readonly { name: string; items: readonly Skill[] }[] = [
  {
    name: 'Machine learning',
    items: [
      { name: 'Python', level: 90 },
      { name: 'scikit-learn', level: 70 },
      { name: 'Pandas', level: 70 },
      { name: 'NumPy', level: 70 },
    ],
  },
  {
    name: 'AI dan computer vision',
    items: [
      { name: 'MediaPipe', level: 80 },
      { name: 'YOLOv8n', level: 70 },
      { name: 'ONNX Runtime', level: 70 },
      { name: 'OpenCV', level: 70 },
    ],
  },
  {
    name: 'Data science',
    items: [
      { name: 'Matplotlib', level: 70 },
      { name: 'Seaborn', level: 70 },
      { name: 'Jupyter', level: 70 },
    ],
  },
  {
    name: 'Tambahan',
    items: [
      { name: 'Docker', level: 80 },
      { name: 'SQL', level: 70 },
      { name: 'PostgreSQL', level: 70 },
      { name: 'Hadoop', level: 70 },
    ],
  },
];
