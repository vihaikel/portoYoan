"""Menyiapkan data prototype dari repo asli, beserta contoh uji yang dihasilkan kode Python aslinya.

Pakai: python scripts/data.py <folder berisi clone repo>
Butuh pandas.
"""
import json
import re
import sys
from pathlib import Path

import pandas as pd

repos = Path(sys.argv[1])
root = Path(__file__).parent.parent
data, samples = root / "public" / "data", root / "tests" / "data"


def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    path.write_text(text, encoding="utf-8", newline="\n")
    print(path.relative_to(root), len(text))


def slug(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def vendai():
    repo = repos / "Capstone-Project---VendAI"
    sys.path.insert(0, str(repo))
    from app.services.ranking import rank_vendors

    config = json.loads((repo / "models/v1/ranking_config.json").read_text())
    catalog = pd.read_csv(repo / "models/v1/vendor_catalog_scored.csv")
    safe = catalog[~catalog["Risk_Tier"].isin(config["exclude_tiers"])]
    groups = []
    for (main, sub), rows in safe.groupby(["Main_Category", "Sub_Category"]):
        units = rows["Unit"].unique()
        assert len(units) == 1, (sub, units)
        items = sorted(rows["Item_Description"].unique())
        groups.append({"file": slug(sub), "main": main, "sub": sub, "unit": units[0]})
        write(data / "vendai" / f"{slug(sub)}.json", {
            "items": items,
            # [ID, uraian, harga, jumlah minimum, kapasitas per minggu, lama kirim, risiko, 1 jika Rendah]
            "vendors": [
                [r.Supplier_ID, items.index(r.Item_Description), int(r.Unit_Price_IDR), int(r.MOQ),
                 int(r.Capacity_Per_Week), int(r.Lead_Time_Days), round(r.Risk_Score, 5), int(r.Risk_Tier == "Rendah")]
                for r in rows.itertuples()
            ],
        })
        assert (rows["Lead_Time_Days"] % 1 == 0).all() and (rows["Capacity_Per_Week"] % 1 == 0).all()
    print(json.dumps(groups, ensure_ascii=False, indent=1))

    orders = [
        ("Box Hampers", 200, 3_000_000, 14), ("Produksi Handuk Custom", 300, 12_000_000, 21),
        ("Sablon/DTF T-Shirt", 50, 5_000_000, 10), ("Bordir Nama/Logo", 1000, 20_000_000, 30),
        ("Kartu Ucapan & Label", 25, 60_000, 4), ("Box Hampers", 200, 1_000, 14), ("Jahit Bantal Custom", 100, 9_000_000, 1),
    ]
    cases = []
    for sub, quantity, budget, days in orders:
        main = next(g["main"] for g in groups if g["sub"] == sub)
        top = rank_vendors(catalog, main, sub, quantity, budget, days, top_k=len(catalog), config=config)
        cases.append({
            "file": slug(sub), "order": {"quantity": quantity, "budget": budget, "days": days},
            "eligible": len(top),
            "top": [[r.Supplier_ID, int(r.Unit_Price_IDR), float(r.Score)] for r in top.head(5).itertuples()],
        })
        print(sub, quantity, budget, days, "->", len(top))
    write(samples / "vendai.json", cases)


def comfort():
    rows = pd.read_csv(repos / "uas-literasi-digital-kel5/data/processed/lecture_halls_clustered.csv")
    print(list(rows.columns))
    name = next(c for c in rows.columns if "cluster" in c.lower())
    some = rows.groupby(name).sample(40, random_state=7)
    write(samples / "ruang-kuliah.json", [
        [float(co2), float(humidity), float(temp), int(cluster)]
        for co2, humidity, temp, cluster in some[["CO2 ppm", "HUMIDITY %", "TEMP °C", name]].to_numpy()
    ])


def air():
    repo = repos / "uas-bigdata-kel10-kualitas-udara"
    rows = pd.read_csv(repo / "data/processed/airquality_benowo_merged.csv", parse_dates=["timestamp"])
    # Aturan yang sama dengan src/02_preprocess_spark.py.
    rows = rows.drop_duplicates("timestamp")
    rows = rows[rows["aqi_us"].between(0, 500) & rows["pm25"].between(0, 1000) & rows["pm10"].between(0, 1000)]
    assert len(rows) == 105_713, len(rows)
    when = rows["timestamp"].dt
    groups = rows["aqi_us"].astype(int).groupby([when.year, when.month, when.hour]).agg(["sum", "count"])
    years = {}
    for year in sorted(when.year.unique()):
        cells = [groups.loc[(year, m, h)] if (year, m, h) in groups.index else None for m in range(1, 13) for h in range(24)]
        years[str(year)] = {
            "sum": [0 if c is None else int(c["sum"]) for c in cells],
            "count": [0 if c is None else int(c["count"]) for c in cells],
        }
    write(data / "udara.json", years)


def rag():
    # 20 pertanyaan set test, dengan jawaban yang tersimpan saat evaluasi. Tidak ada yang disaring.
    repo = repos / "RAG-based-AI-for-document-QnA"

    def lines(file):
        return [json.loads(line) for line in (repo / file).read_text(encoding="utf-8").splitlines()]

    def without_signature(text):
        # Bagian pengesahan memuat nama pejabat.
        return re.sub(r"\nDitetapkan di .*", "\n[Bagian tanda tangan tidak ditampilkan]", text, flags=re.S)

    chunks = {c["id"]: c for c in lines("data/chunks.jsonl")}
    answers = {a["id"]: a for a in lines("evaluation/results/answers.jsonl")}
    result = []
    for q in lines("evaluation/questions.jsonl"):
        if q["split"] != "test":
            continue
        answer, sources = answers[q["id"]], {}
        for c in (chunks[i] for i in answer["cited"]):
            sources.setdefault(c["pdf_page"], {
                "pdfPage": c["pdf_page"], "printedPage": c["printed_page"], "ocr": c["is_ocr"], "chunks": [],
            })["chunks"].append(without_signature(c["text"]))
        result.append({
            "question": q["question"], "expected": q["answer"], "inDocument": bool(q["pages"]),
            "answer": answer["answer"], "correct": bool(answer["verdict"] and answer["verdict"]["correct"]),
            "sources": list(sources.values()),
        })
    write(data / "rag.json", result)


vendai()
comfort()
air()
rag()
