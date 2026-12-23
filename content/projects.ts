export type FolderId = 'machine-learning' | 'ai-engineering' | 'computer-vision' | 'data-engineering';

export type ProjectId =
  | 'vendai' | 'ruang-kuliah' | 'cctv' | 'rag' | 'finger-math' | 'fruit-ninja' | 'wizard-game' | 'udara-benowo';

export type Folder = {
  id: FolderId;
  name: string;
  /** Gambar 7x5 kotak di badan folder, 1 berarti ungu. */
  icon: readonly string[];
  projects: readonly ProjectId[];
};

export const FOLDERS: readonly Folder[] = [
  {
    id: 'machine-learning',
    name: 'Machine Learning',
    icon: ['1000001', '0010000', '0000101', '0100000', '0001010'],
    projects: ['vendai', 'ruang-kuliah'],
  },
  {
    id: 'ai-engineering',
    name: 'AI Engineering',
    icon: ['0101010', '1111111', '0100010', '1111111', '0101010'],
    projects: ['cctv', 'rag'],
  },
  {
    id: 'computer-vision',
    name: 'Computer Vision',
    icon: ['0011100', '0100010', '1001001', '0100010', '0011100'],
    projects: ['finger-math', 'fruit-ninja', 'wizard-game'],
  },
  {
    id: 'data-engineering',
    name: 'Data Engineering',
    icon: ['1111111', '0000000', '1111111', '0000000', '1111111'],
    projects: ['udara-benowo'],
  },
];

export const PROJECTS: Record<ProjectId, { name: string }> = {
  vendai: { name: 'VendAI' },
  'ruang-kuliah': { name: 'Kenyamanan Ruang Kuliah' },
  cctv: { name: 'Penghitung Kendaraan CCTV' },
  rag: { name: 'RAG Document FAQ' },
  'finger-math': { name: 'Finger Math' },
  'fruit-ninja': { name: 'Fruit Ninja' },
  'wizard-game': { name: 'Wizard Game' },
  'udara-benowo': { name: 'Kualitas Udara Benowo' },
};
