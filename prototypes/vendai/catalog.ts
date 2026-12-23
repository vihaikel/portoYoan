/** [ID, uraian (urutan di items), harga satuan, jumlah minimum, kapasitas per minggu, lama kirim, skor risiko, 1 jika risikonya Rendah] */
export type VendorRow = [string, number, number, number, number, number, number, number];

/** Vendor berisiko Tinggi sudah dikeluarkan oleh scripts/data.py. */
export type Catalog = { items: string[]; vendors: VendorRow[] };

export type Category = { file: string; main: string; sub: string; unit: string };

export const CATEGORIES: readonly Category[] = [
  { file: 'box-hampers', main: 'Packaging', sub: 'Box Hampers', unit: 'pcs' },
  { file: 'kartu-ucapan-label', main: 'Packaging', sub: 'Kartu Ucapan & Label', unit: 'pcs' },
  { file: 'pita-aksesori', main: 'Packaging', sub: 'Pita & Aksesori', unit: 'pcs' },
  { file: 'plastik-opp-mika', main: 'Packaging', sub: 'Plastik OPP/Mika', unit: 'pcs' },
  { file: 'pouch-tas-spunbond', main: 'Packaging', sub: 'Pouch/Tas Spunbond', unit: 'pcs' },
  { file: 'bordir-nama-logo', main: 'Kustomisasi & Produksi', sub: 'Bordir Nama/Logo', unit: 'pcs' },
  { file: 'jahit-bantal-custom', main: 'Kustomisasi & Produksi', sub: 'Jahit Bantal Custom', unit: 'pcs' },
  { file: 'printing-sublim', main: 'Kustomisasi & Produksi', sub: 'Printing Sublim', unit: 'pcs' },
  { file: 'produksi-handuk-custom', main: 'Kustomisasi & Produksi', sub: 'Produksi Handuk Custom', unit: 'pcs' },
  { file: 'produksi-sajadah-custom', main: 'Kustomisasi & Produksi', sub: 'Produksi Sajadah Custom', unit: 'pcs' },
  { file: 'sablon-dtf-t-shirt', main: 'Kustomisasi & Produksi', sub: 'Sablon/DTF T-Shirt', unit: 'pcs' },
  { file: 'dakron-isi-bantal', main: 'Bahan Baku', sub: 'Dakron/Isi Bantal', unit: 'kg' },
  { file: 'kain-beludru-sajadah', main: 'Bahan Baku', sub: 'Kain Beludru Sajadah', unit: 'meter' },
  { file: 'kain-katun-combed', main: 'Bahan Baku', sub: 'Kain Katun Combed', unit: 'kg' },
  { file: 'kain-sarung-bantal-kanvas', main: 'Bahan Baku', sub: 'Kain Sarung Bantal/Kanvas', unit: 'meter' },
  { file: 'kain-terry-handuk', main: 'Bahan Baku', sub: 'Kain Terry/Handuk', unit: 'kg' },
];
