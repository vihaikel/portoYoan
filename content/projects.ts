export type FolderId =
  | 'machine-learning' | 'data-science' | 'ai-engineering' | 'computer-vision' | 'data-engineering';

export type ProjectId =
  | 'vendai' | 'ruang-kuliah' | 'cctv' | 'rag' | 'finger-math' | 'fruit-ninja' | 'wizard-game' | 'udara-benowo';

export type ProjectImage = { file: string; width: number; height: number; caption: string; alt: string };

export type Project = {
  name: string;
  /** Lanjutan kalimat "Saya membangun" di layar pembuka. Hanya bagian yang dikerjakan Yoan. */
  built: string;
  /** Satu kalimat di daftar isi folder. */
  summary: string;
  problem: string;
  steps: readonly string[];
  result: string;
  role: string;
  tools: string;
  /** Batasan yang harus diketahui pembaca, ditulis apa adanya. */
  note?: string;
  repo: string;
  images: readonly ProjectImage[];
  /** Hanya untuk proyek yang prototype-nya sudah ada. */
  demo?: {
    /** Apa yang bisa dicoba, untuk daftar isi folder. */
    hint: string;
    /** Asal prototype: apa yang asli dan apa yang tidak. */
    origin: string;
  };
};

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
    projects: ['vendai'],
  },
  {
    id: 'data-science',
    name: 'Data Science',
    icon: ['0000010', '0001010', '0001010', '0101010', '0101010'],
    projects: ['ruang-kuliah'],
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

export const PROJECTS: Record<ProjectId, Project> = {
  vendai: {
    name: 'VendAI',
    built: 'VendAI, model risiko vendor dengan ROC-AUC 0,934',
    summary: 'Mencari vendor suvenir yang aman, sesuai anggaran, dan tepat waktu.',
    problem: 'Toko suvenir dan hampers sulit memilih vendor yang aman, sesuai anggaran, dan tepat waktu.',
    steps: [
      'Model menghitung risiko tiap vendor.',
      'Aturan bisnis memberi tingkat risiko.',
      'Vendor yang memenuhi syarat diperingkat menurut risiko, harga, dan lama kirim.',
    ],
    result: 'ROC-AUC 0,934 dan F1 0,892 di data uji.',
    role: 'Pengolahan data, fitur, model, peringkat vendor, dan koneksi database (kerja tim).',
    tools: 'scikit-learn, FastAPI, PostgreSQL, React',
    note: 'Tipe vendor, kategori, harga, jumlah minimum, dan kapasitas adalah data sintetis.',
    repo: 'https://github.com/vihaikel/Capstone-Project---VendAI',
    demo: {
      hint: 'Isi pesanan, lihat lima vendor teratas.',
      origin: 'Aturan peringkat asli. Skor risiko sudah dihitung sebelumnya oleh model, dan yang berjalan di browser Anda adalah pemeringkatannya.',
    },
    images: [
      {
        file: 'vendai-formulir.webp', width: 1400, height: 794,
        caption: 'Pengguna mengisi produk, jumlah, anggaran, dan sisa hari.',
        alt: 'Formulir kebutuhan pengadaan VendAI, belum ada vendor yang direkomendasikan',
      },
      {
        file: 'vendai-hasil.webp', width: 1400, height: 794,
        caption: 'Vendor yang lolos diurutkan menurut skor.',
        alt: 'Daftar lima vendor yang direkomendasikan, vendor teratas dengan skor 96 dan risiko rendah',
      },
      {
        file: 'vendai-detail.webp', width: 1400, height: 794,
        caption: 'Alasan di balik penilaian satu vendor.',
        alt: 'Detail vendor SUP_02808: skor 96, risiko rendah 0,044, dan ketepatan waktu 100%',
      },
      {
        file: 'vendai-perbandingan.webp', width: 1400, height: 877,
        caption: 'Dua vendor dibandingkan berdampingan.',
        alt: 'Tabel perbandingan harga, lama kirim, skor, risiko, dan kualitas dua vendor',
      },
    ],
  },
  'ruang-kuliah': {
    name: 'Kenyamanan Ruang Kuliah',
    built: 'model K-Means untuk menilai kenyamanan ruang kuliah',
    summary: 'Menilai kenyamanan ruang dari CO2, kelembapan, dan suhu.',
    problem: 'Data sensor ruang kuliah tidak punya label nyaman atau tidak nyaman.',
    steps: [
      'K-Means mengelompokkan CO2, kelembapan, dan suhu.',
      'Tiap kelompok dinilai terhadap standar kenyamanan.',
      'Model kecilnya berjalan di ESP32.',
    ],
    result: '265.202 pembacaan sensor terbagi menjadi 3 kelompok, dengan silhouette 0,372.',
    role: 'Pengolahan data dan model (kerja tim).',
    tools: 'scikit-learn, ESP32, MQTT',
    note: 'Perangkat IoT diuji lewat simulasi.',
    repo: 'https://github.com/vihaikel/uas-literasi-digital-kel5',
    demo: {
      hint: 'Geser CO2, kelembapan, dan suhu.',
      origin: 'Model asli, dengan aturan pengaman yang sama seperti di perangkatnya. Dihitung langsung di browser Anda.',
    },
    images: [
      {
        file: 'ruang-kuliah.webp', width: 1080, height: 1015,
        caption: 'Dashboard menerima data simulasi lewat MQTT.',
        alt: 'Dashboard kenyamanan ruang A berstatus Nyaman, dengan grafik CO2 dan suhu serta tabel pembacaan',
      },
    ],
  },
  cctv: {
    name: 'Penghitung Kendaraan CCTV',
    built: 'penghitung kendaraan dari CCTV dengan YOLOv8n',
    summary: 'Menghitung kendaraan dan orang dari CCTV tanpa GPU.',
    problem: 'Menghitung kendaraan dari CCTV biasanya membutuhkan GPU.',
    steps: [
      'Frame diperkecil dan sebagian dilewati.',
      'YOLOv8n dalam format ONNX mendeteksi objek.',
      'Hasilnya dihitung per jenis.',
    ],
    result: 'Mendeteksi 5 jenis objek di CPU, tanpa GPU.',
    role: 'Dikerjakan sendiri.',
    tools: 'YOLOv8n, ONNX Runtime, Streamlit, Docker',
    repo: 'https://github.com/vihaikel/CCTV-Object-Detection-using-YOLOv8n',
    demo: {
      hint: 'Hitung kendaraan di gambar contoh atau gambar Anda.',
      origin: 'Model yang sama dengan aplikasinya, dijalankan di browser Anda. Video dan siaran langsung tidak disertakan karena terlalu berat untuk browser.',
    },
    images: [
      {
        file: 'cctv.webp', width: 1400, height: 1096,
        caption: '13 objek terdeteksi di satu gambar. Wajah disamarkan untuk portofolio ini.',
        alt: 'Aplikasi penghitung kendaraan: 5 orang, 4 mobil, dan 4 motor ditandai kotak di sebuah persimpangan',
      },
    ],
  },
  rag: {
    name: 'RAG Doc Assistant',
    built: 'RAG Doc Assistant, tanya jawab dengan halaman sumbernya',
    summary: 'Menjawab pertanyaan tentang pedoman magang, lengkap dengan halaman sumbernya.',
    problem: 'Mencari aturan di pedoman setebal 299 halaman memakan waktu.',
    steps: [
      'Teks diambil dari PDF, halaman berupa gambar dibaca dengan OCR, lalu semuanya dipotong menjadi 417 bagian.',
      'Qdrant mencari lima bagian yang paling relevan, berdasarkan makna dan kata kunci.',
      'Gemini menjawab hanya dari lima bagian itu dan menyebut sumbernya.',
      'Jawaban tanpa sumber yang sah tidak ditampilkan.',
    ],
    result: '14 dari 16 jawaban sesuai acuan. 4 dari 4 pertanyaan di luar pedoman ditolak.',
    role: 'Dikerjakan sendiri.',
    tools: 'Python, Qdrant, Gemini, FastAPI, Streamlit, Docker',
    note: 'Diukur satu kali dengan 20 pertanyaan. Kesesuaian jawaban dinilai Gemini, model yang juga menyusun jawabannya, lalu 10 penilaian diperiksa manusia.',
    repo: 'https://github.com/vihaikel/RAG-based-AI-for-document-QnA',
    demo: {
      hint: 'Pilih pertanyaan, lihat jawaban dan halaman sumbernya.',
      origin: 'Jawaban asli yang tersimpan dari 20 pertanyaan uji, termasuk yang gagal. Pertanyaan bebas tidak tersedia di sini karena membutuhkan server.',
    },
    images: [
      {
        file: 'rag-jawaban.webp', width: 1000, height: 630,
        caption: 'Jawaban tampil bersama halaman sumbernya.',
        alt: 'Aplikasi Tanya Pedoman Magang 2026 menjawab bahwa logbook wajib diisi setiap hari, dengan sumber halaman 95',
      },
      {
        file: 'rag-tidak-ditemukan.webp', width: 1000, height: 630,
        caption: 'Pertanyaan yang jawabannya tidak ada di pedoman ditolak.',
        alt: 'Aplikasi mengatakan jawaban tentang uang saku tidak ditemukan, lalu menampilkan halaman yang paling mendekati',
      },
    ],
  },
  'finger-math': {
    name: 'Finger Math',
    built: 'Finger Math, game berhitung dengan jari di depan kamera',
    summary: 'Menjawab soal hitungan dengan jari di depan kamera.',
    problem: 'Latihan berhitung terasa membosankan.',
    steps: [
      'Kamera membaca titik tangan.',
      'Jari yang terangkat dihitung dan ditahan 1 detik.',
      'Jawaban benar menambah satu kubus di menara.',
    ],
    result: 'Berjalan langsung di browser.',
    role: 'Dikerjakan sendiri.',
    tools: 'MediaPipe, JavaScript',
    repo: 'https://github.com/vihaikel/Finger-Math-Comp-Vis',
    demo: {
      hint: 'Jawab soal dengan jari di depan kamera, atau diketik.',
      origin: 'Aturan hitung jari, soal, dan skor asli. Menaranya digambar ulang sebagai kotak 2D, dan suaranya tidak disertakan.',
    },
    images: [
      {
        file: 'finger-math.webp', width: 1280, height: 800,
        caption: 'Empat jawaban benar, empat kubus. Diambil dalam mode keyboard.',
        alt: 'Permainan Finger Math dengan soal 4 + 0, skor 60, dan menara empat kubus',
      },
    ],
  },
  'fruit-ninja': {
    name: 'Fruit Ninja',
    built: 'Fruit Ninja yang dimainkan dengan ujung telunjuk',
    summary: 'Memotong buah dengan ujung jari telunjuk.',
    problem: 'Bermain tanpa menyentuh perangkat.',
    steps: [
      'Kamera melacak ujung jari telunjuk.',
      'Jejaknya menjadi tebasan.',
      'Buah yang terkena menambah skor.',
    ],
    result: 'Buah terpotong oleh gerakan jari telunjuk di depan kamera.',
    role: 'Dikerjakan sendiri.',
    tools: 'Python, OpenCV, MediaPipe',
    repo: 'https://github.com/vihaikel/Comp-Vis-Fruit-Ninja',
    demo: {
      hint: 'Potong buah dengan telunjuk di depan kamera, atau dengan mouse dan jari di layar.',
      origin: 'Lontaran buah, skor, dan level sama dengan versi Python. Buahnya digambar ulang, dan suaranya tidak disertakan.',
    },
    images: [],
  },
  'wizard-game': {
    name: 'Wizard Game',
    built: 'Wizard Game dengan empat jurus dari gerakan tangan',
    summary: 'Mengeluarkan jurus dengan gerakan tangan.',
    problem: 'Mengendalikan game dengan gerakan tangan.',
    steps: [
      'Python mengenali gestur dari kamera.',
      'Gestur yang dikenali dikirim ke Godot.',
      'Godot mengeluarkan jurusnya di dalam game.',
    ],
    result: 'Empat jurus dengan gestur berbeda: api, air, petir, dan tanah.',
    role: 'Dikerjakan sendiri.',
    tools: 'Godot, Python, MediaPipe',
    repo: 'https://github.com/vihaikel/Godot-Comp-Vis_Wizard-Games',
    images: [],
  },
  'udara-benowo': {
    name: 'Kualitas Udara Benowo',
    built: 'penyimpanan HDFS untuk 106.157 baris data kualitas udara',
    summary: 'Mengolah data sensor udara Surabaya dari 2022 sampai 2025.',
    problem: 'Data sensor udara bertahun-tahun perlu disimpan dan diolah dalam jumlah besar.',
    steps: [
      'Data disimpan di HDFS.',
      'Spark membersihkan dan mengolahnya.',
      'Hasilnya dipakai untuk melatih model klasifikasi.',
    ],
    result: '106.157 baris data. Akurasi tim 59,2% (Random Forest, 4 kelas, data 2025), dengan baseline 47,5%.',
    role: 'Dataset mentah dan penyiapan HDFS (kerja tim).',
    tools: 'Hadoop, Spark, Docker',
    note: 'Model dikerjakan anggota tim lain.',
    repo: 'https://github.com/vihaikel/uas-bigdata-kel10-kualitas-udara',
    demo: {
      hint: 'Jelajahi AQI per bulan dan jam.',
      origin: 'Data asli dengan tampilan baru. Ini rata-rata pengukuran, bukan prediksi, karena modelnya dikerjakan anggota tim lain.',
    },
    images: [
      {
        file: 'udara-jam.webp', width: 1400, height: 700,
        caption: 'Karya tim: PM2.5 paling tinggi sekitar pukul 7 pagi.',
        alt: 'Grafik garis rata-rata PM2.5 per jam, puncak sekitar 64 pada pukul 7 dan terendah sekitar 25 pada pukul 14',
      },
      {
        file: 'udara-bulan.webp', width: 1400, height: 700,
        caption: 'Karya tim: rata-rata PM2.5 tiap bulan.',
        alt: 'Grafik batang rata-rata PM2.5 per bulan, tertinggi pada bulan 11 dan terendah pada bulan 1',
      },
    ],
  },
};
