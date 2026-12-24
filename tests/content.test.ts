import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { CERTIFICATES, EXPERIENCES, LEARNING } from '../content/experience.ts';
import { PROFILE } from '../content/profile.ts';
import { PROJECTS } from '../content/projects.ts';
import { SKILLS } from '../content/skills.ts';
import { projectTabs } from '../lib/tabs.ts';

const projects = Object.entries(PROJECTS);

/** Ukuran gambar dari kepala berkas WebP (format VP8). */
function webpSize(file: string) {
  const bytes = readFileSync(file);
  assert.equal(bytes.toString('latin1', 8, 16), 'WEBPVP8 ', file);
  return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
}

test('setiap proyek punya deskripsi lengkap dan tautan kode', () => {
  for (const [id, p] of projects) {
    for (const text of [p.name, p.summary, p.problem, p.result, p.role, p.tools, ...p.steps]) {
      assert.ok(text.trim(), id);
    }
    assert.ok(p.steps.length >= 3, id);
    assert.match(p.repo, /^https:\/\/github\.com\/vihaikel\/[\w-]+$/, id);
  }
});

test('peran sesuai dengan yang dipastikan Yoan', () => {
  const solo = projects.filter(([, p]) => p.role.startsWith('Dikerjakan sendiri')).map(([id]) => id);
  assert.deepEqual(solo.sort(), ['cctv', 'finger-math', 'fruit-ninja', 'rag', 'wizard-game']);
  for (const id of ['vendai', 'ruang-kuliah', 'udara-benowo'] as const) {
    assert.match(PROJECTS[id].role, /\(kerja tim\)/, id);
  }
});

test('catatan jujur wajib tampil', () => {
  assert.match(PROJECTS.vendai.note ?? '', /sintetis/);
  assert.match(PROJECTS['ruang-kuliah'].note ?? '', /simulasi/);
  assert.match(PROJECTS['udara-benowo'].note ?? '', /anggota tim lain/);
});

test('gambar ada, ukurannya sesuai, dan tidak ada yang terlupakan', () => {
  const used = projects.flatMap(([, p]) => p.images);
  for (const image of used) {
    assert.deepEqual(webpSize(`public/gambar/${image.file}`), { width: image.width, height: image.height });
    assert.ok(image.caption && image.alt, image.file);
  }
  assert.deepEqual(readdirSync('public/gambar').sort(), used.map((i) => i.file).sort());
});

test('tab Tampilan hanya untuk proyek bergambar, tab Trial hanya untuk yang sudah punya prototype', () => {
  const tryable = projects.filter(([, p]) => projectTabs(p).includes('trial')).map(([id]) => id);
  assert.deepEqual(tryable.sort(), ['cctv', 'finger-math', 'fruit-ninja', 'rag', 'ruang-kuliah', 'udara-benowo', 'vendai']);
  for (const id of tryable) {
    const { demo } = PROJECTS[id as keyof typeof PROJECTS];
    assert.ok(demo?.hint && demo.origin, id);
  }
  assert.deepEqual(projectTabs(PROJECTS.vendai), ['deskripsi', 'tampilan', 'trial']);
  assert.deepEqual(projectTabs(PROJECTS['fruit-ninja']), ['deskripsi', 'trial']);
  assert.deepEqual(projectTabs(PROJECTS['wizard-game']), ['deskripsi']);
});

test('linimasa berurutan dan diakhiri yang sedang dipelajari', () => {
  assert.equal(LEARNING.length, 7);
  assert.equal(LEARNING.at(-1)?.when, 'Sekarang');
});

test('skill hanya yang teknikal, dengan persentase puluhan supaya pas dengan barnya', () => {
  const items = SKILLS.flatMap((group) => group.items);
  assert.equal(items.length, 12);
  assert.equal(new Set(items.map((item) => item.name)).size, 12);
  for (const { name, level } of items) assert.ok(level >= 70 && level <= 90 && level % 10 === 0, name);
  assert.equal(items.find((item) => item.name === 'Python')?.level, 90);
  assert.equal(items.find((item) => item.name === 'MediaPipe')?.level, 80);
  assert.equal(items.find((item) => item.name === 'Docker')?.level, 80);
});

test('pengalaman dan sertifikat lengkap, dengan tautan bukti yang aman', () => {
  for (const { title, when, points } of EXPERIENCES) assert.ok(title && when && points.length >= 2, title);
  assert.equal(CERTIFICATES.length, 3);
  for (const { name, proof } of CERTIFICATES) {
    if (proof) assert.match(proof, /^https:\/\/www\.credly\.com\/badges\/[\w-]+$/, name);
  }
});

test('data pribadi yang tidak boleh tampil memang tidak ada', () => {
  for (const file of readdirSync('content')) {
    const text = readFileSync(`content/${file}`, 'utf8');
    assert.doesNotMatch(text, /whatsapp|instagram|\bNIM\b|\+62|\b08\d{8,}/i, file);
  }
});

test('setiap proyek punya kalimat perkenalan yang pas setelah "Saya membangun"', () => {
  const lines = Object.values(PROJECTS).map((project) => project.built);
  assert.equal(new Set(lines).size, 8);
  // Paling panjang tiga baris di layar 320px.
  for (const line of lines) assert.ok(line.length <= 60 && !line.endsWith('.'), line);
});

test('status diri lengkap, tanpa alamat rinci', () => {
  assert.deepEqual(PROFILE.status.map(([label]) => label), ['Bidang studi', 'Fokus', 'Domisili', 'Status']);
  assert.ok(!/jalan|jl\.|rt |rw |\d/i.test(PROFILE.status.find(([label]) => label === 'Domisili')![1]));
});
