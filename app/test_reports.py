import sys, os, openpyxl, random, statistics
sys.path.insert(0, r"D:\saveleva\app")
from report_generator import generate_report

TEMPLATE = r"D:\saveleva\app\report_template_v2.xlsx"
OUT_DIR  = r"D:\saveleva\app"


def build_stats(athletes):
    n = len(athletes)
    if n == 0:
        return {}
    stats_fields = ["diff_left", "diff_right", "diff_legs"]
    result = {}
    for field in stats_fields:
        vals = [a[field] for a in athletes if field in a and a[field] is not None]
        if len(vals) < 2:
            continue
        mean = statistics.mean(vals)
        stdev = statistics.stdev(vals)
        result[f"{field}_mean"] = round(mean, 1)
        result[f"{field}_std_err"] = round(stdev / (len(vals) ** 0.5), 1)
        result[f"{field}_sigma"] = round(stdev, 1)
    return result


# Test 1: 1 athlete
athlete_1 = {
    "fio": "Иванова Анна",
    "age": 15,
    "pano": 172,
    "leg_strength": 25,
    "diff_left": 8.2,
    "diff_right": 10.5,
    "diff_legs": 3.1,
    "coord_legs": 5,
    "coord_index": 18.3,
    "elasticity": 12.1,
    "conclusion": "Норма",
}

stats_1 = build_stats([athlete_1])
buf = generate_report([athlete_1], stats_1, TEMPLATE)
with open(os.path.join(OUT_DIR, "report_1row.xlsx"), "wb") as f:
    f.write(buf.read())
print("Created report_1row.xlsx")

# Test 2: 3 athletes
athletes_3 = [
    {"fio": "Петрова Мария", "age": 14, "pano": 168, "leg_strength": 22,
     "diff_left": 9.1, "diff_right": 12.3, "diff_legs": 4.2, "coord_legs": 3,
     "coord_index": 15.5, "elasticity": 10.0, "conclusion": "Норма"},
    {"fio": "Сидорова Елена", "age": 16, "pano": 175, "leg_strength": 28,
     "diff_left": 7.5, "diff_right": 9.8, "diff_legs": 2.8, "coord_legs": 6,
     "coord_index": 22.1, "elasticity": 14.3, "conclusion": "Хорошо"},
    {"fio": "Козлова Дарья", "age": 15, "pano": 170, "leg_strength": 24,
     "diff_left": 10.2, "diff_right": 13.6, "diff_legs": 5.1, "coord_legs": 4,
     "coord_index": 12.8, "elasticity": 8.5, "conclusion": "Требует внимания"},
]

stats_3 = build_stats(athletes_3)
buf = generate_report(athletes_3, stats_3, TEMPLATE)
with open(os.path.join(OUT_DIR, "report_3rows.xlsx"), "wb") as f:
    f.write(buf.read())
print("Created report_3rows.xlsx")

# Test 3: 30 athletes
random.seed(42)
athletes_30 = []
for i in range(1, 31):
    athletes_30.append({
        "fio": f"Спортсмен_{i:02d}",
        "age": random.randint(13, 17),
        "pano": random.randint(160, 185),
        "leg_strength": random.randint(18, 32),
        "diff_left": round(random.uniform(5.0, 15.0), 1),
        "diff_right": round(random.uniform(5.0, 15.0), 1),
        "diff_legs": round(random.uniform(1.0, 6.0), 1),
        "coord_legs": random.randint(1, 10),
        "coord_index": round(random.uniform(5.0, 35.0), 1),
        "elasticity": round(random.uniform(-5.0, 20.0), 1),
        "conclusion": random.choice(["Норма", "Хорошо", "Требует внимания", "Отлично"]),
    })

stats_30 = build_stats(athletes_30)
buf = generate_report(athletes_30, stats_30, TEMPLATE)
with open(os.path.join(OUT_DIR, "report_30rows.xlsx"), "wb") as f:
    f.write(buf.read())
print("Created report_30rows.xlsx")

# ── Verify each report ────────────────────────────────────────────────
print("\n=== Verification ===")
for fn in ["report_1row.xlsx", "report_3rows.xlsx", "report_30rows.xlsx"]:
    fp = os.path.join(OUT_DIR, fn)
    wb = openpyxl.load_workbook(fp)
    ws = wb.active
    corrupted = False
    for r in range(1, ws.max_row + 1):
        for c in range(1, ws.max_column + 1):
            try:
                _ = ws.cell(r, c).value
            except AttributeError:
                print(f"  [{fn}] CORRUPTED at {openpyxl.utils.get_column_letter(c)}{r}")
                corrupted = True
    status = "OK" if not corrupted else "CORRUPTED"
    print(f"  {fn}: {status}, {ws.max_row} rows")

print("\nDone.")
