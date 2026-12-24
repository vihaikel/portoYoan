"""Menyiapkan tangkapan layar proyek untuk website.

Pakai: python scripts/gambar.py <folder berisi clone repo> <tangkapan Finger Math .png>
Butuh Pillow. Hasilnya public/gambar/*.webp.
"""
import sys
from pathlib import Path

from PIL import Image

repos, finger = Path(sys.argv[1]), Path(sys.argv[2])
out = Path(__file__).parent.parent / "public" / "gambar"
MAX_WIDTH = 1400


def save(name, image):
    image = image.convert("RGB")
    if image.width > MAX_WIDTH:
        image = image.resize((MAX_WIDTH, round(image.height * MAX_WIDTH / image.width)), Image.LANCZOS)
    image.save(out / f"{name}.webp", quality=82, method=6)
    print(name, *image.size, (out / f"{name}.webp").stat().st_size)


def pixelate(image, box):
    part = image.crop(box)
    small = part.resize((max(1, part.width // 7), max(1, part.height // 7)), Image.BOX)
    image.paste(small.resize(part.size, Image.NEAREST), box)


# Menu samping VendAI dipotong karena memuat nama orang.
vendai = repos / "Capstone-Project---VendAI/docs/tutorial/img"
for name, file, box in [
    ("vendai-formulir", "02-rekomendasi-form.png", (340, 110, 1760, 915)),
    ("vendai-hasil", "03-rekomendasi-hasil.png", (340, 110, 1760, 915)),
    ("vendai-detail", "04-detail-vendor.png", (340, 110, 1760, 915)),
    ("vendai-perbandingan", "06-perbandingan.png", (340, 0, 1760, 890)),
]:
    save(name, Image.open(vendai / file).crop(box))

# Wajah di gambar CCTV disamarkan. Titik dihitung dari (416, 640) pada skala 3.
cctv = Image.open(repos / "CCTV-Object-Detection-using-YOLOv8n/Demo/ui-screenshot.png").convert("RGB")
for x0, y0, x1, y1 in [
    (850, 210, 912, 292), (926, 242, 982, 288), (248, 272, 385, 340), (408, 250, 450, 305),
    (500, 238, 550, 292), (438, 362, 498, 424), (462, 896, 532, 990), (1004, 436, 1052, 470),
    (1996, 654, 2072, 738), (2530, 636, 2610, 722), (1590, 142, 1632, 184), (2686, 352, 2736, 412),
    (2424, 164, 2470, 214), (2512, 196, 2544, 232), (2562, 180, 2592, 216), (1690, 110, 1740, 146),
]:
    pixelate(cctv, (416 + x0 // 3, 640 + y0 // 3, 416 + x1 // 3, 640 + y1 // 3))
save("cctv", cctv)

save("ruang-kuliah", Image.open(repos / "uas-literasi-digital-kel5/hasil/dashboard.png").crop((100, 0, 1180, 1015)))
save("finger-math", Image.open(finger))
air = repos / "uas-bigdata-kel10-kualitas-udara/reports"
save("udara-jam", Image.open(air / "grafik_pola_harian.png"))
save("udara-bulan", Image.open(air / "grafik_pola_bulanan.png"))

# Bingkai rekaman demo: satu pertanyaan dijawab, satu lagi ditolak.
demo = Image.open(repos / "RAG-based-AI-for-document-QnA/docs/demo.gif")
for name, frame in [("rag-jawaban", 3), ("rag-tidak-ditemukan", 6)]:
    demo.seek(frame)
    save(name, demo)
