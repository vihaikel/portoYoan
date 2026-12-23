"""Menyiapkan model, gambar contoh, dan contoh uji prototype CCTV dari aplikasi aslinya.

Dijalankan di dalam image Docker proyek CCTV, yang sudah berisi yolov8n.onnx hasil export_model.py:
  docker run --rm --network none -v <repo CCTV>:/repo:ro -v <proyek ini>:/situs \
    --entrypoint python <image> /situs/scripts/cctv.py
"""
import json
import shutil
from pathlib import Path

import cv2
import numpy as np
from ultralytics import YOLO
from ultralytics.data.augment import LetterBox

SITE = Path("/situs")
CLASSES = [0, 2, 3, 5, 7]
THRESHOLDS = [0.15, 0.25, 0.35, 0.5, 0.7, 0.9]

for folder in ("public/model", "public/contoh", "tests/data"):
    (SITE / folder).mkdir(parents=True, exist_ok=True)
shutil.copyfile("/app/yolov8n.onnx", SITE / "public/model/yolov8n.onnx")

original = cv2.imread("/repo/Demo/videoframe_129225.png")
# Setiap wajah yang terlihat disamarkan menjadi 3 x 3 kotak: kiri, atas, kanan, bawah.
for left, top, right, bottom in [
    (120, 268, 131, 282), (145, 265, 158, 279), (158, 262, 173, 280), (199, 252, 208, 267),
    (239, 249, 253, 265), (209, 308, 231, 329), (405, 236, 417, 251), (407, 251, 422, 269),
    (431, 229, 443, 243), (439, 247, 452, 263), (631, 222, 646, 237), (748, 201, 761, 215),
    (880, 198, 891, 211), (909, 206, 922, 219), (987, 204, 999, 215), (983, 223, 995, 237),
    (996, 223, 1008, 237), (1000, 210, 1011, 223), (916, 288, 930, 307), (928, 292, 943, 311),
    (1121, 215, 1131, 225), (1137, 213, 1148, 225), (1177, 223, 1187, 235), (1201, 217, 1212, 232),
    (1256, 299, 1269, 317), (1269, 299, 1280, 317), (481, 349, 496, 367), (510, 353, 525, 373),
    (232, 568, 244, 589), (940, 455, 963, 477), (1187, 451, 1215, 471),
]:
    small = cv2.resize(original[top:bottom, left:right], (3, 3), interpolation=cv2.INTER_AREA)
    original[top:bottom, left:right] = cv2.resize(small, (right - left, bottom - top), interpolation=cv2.INTER_NEAREST)

photo = SITE / "public/contoh/cctv.webp"
cv2.imwrite(str(photo), original, [cv2.IMWRITE_WEBP_QUALITY, 90])
image = cv2.imread(str(photo))

# Panggilan yang sama dengan process_frame() di app.py.
model = YOLO("/app/yolov8n.onnx", task="detect")
expected = {}
for threshold in THRESHOLDS:
    boxes = model.predict(image, conf=threshold, classes=CLASSES, imgsz=640, verbose=False)[0].boxes
    expected[str(threshold)] = [
        [int(b.cls[0]), round(float(b.conf[0]), 5), *[round(float(v), 2) for v in b.xyxy[0]]] for b in boxes
    ]
    print(threshold, len(boxes), {c: sum(e[0] == c for e in expected[str(threshold)]) for c in CLASSES})

# Keluaran mentah model, hanya baris yang mungkin lolos dan tiga kelas teratasnya.
padded = LetterBox((640, 640), auto=False)(image=image)
tensor = padded[..., ::-1].transpose(2, 0, 1)[None].astype(np.float32) / 255
raw = model.predictor.model.session.run(None, {"images": tensor})[0][0]
rows = []
for column in raw[:, raw[4:].max(0) > 0.1].T:
    best = np.argsort(-column[4:])[:3]
    rows.append([*[round(float(v), 3) for v in column[:4]], *[[int(c), round(float(column[4 + c]), 6)] for c in best]])

# Pengecilan gambar dan bingkai abu-abu dari ultralytics, untuk beberapa bentuk gambar.
random = np.random.default_rng(7)
letterboxes = []
for width, height in [(10, 6), (40, 30), (9, 31), (32, 18)]:
    source = random.integers(0, 256, (height, width, 3), dtype=np.uint8)
    letterboxes.append({
        "width": width, "height": height, "pixels": source.flatten().tolist(),
        "expected": LetterBox((16, 16), auto=False)(image=source).flatten().tolist(),
    })

(SITE / "tests/data/cctv.json").write_text(json.dumps({
    "width": image.shape[1], "height": image.shape[0], "expected": expected, "rows": rows, "letterboxes": letterboxes,
}, separators=(",", ":")), newline="\n")
print(len(rows), "baris")
