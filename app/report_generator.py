from copy import copy
import openpyxl
import re
from io import BytesIO


FIELD_COLUMNS = {
    2: "fio",
    3: "age",
    4: "pano",
    10: "leg_strength",
    14: "diff_left",
    15: "diff_right",
    16: "diff_legs",
    17: "coord_legs",
    18: "coord_index",
    19: "elasticity",
    21: "conclusion",
}

STATS_LABELS = ("ср.арифметич", "стандарт. ошибка", "сигма")


def generate_report(athletes: list[dict], stats_values: dict, template_path: str) -> BytesIO:
    wb = openpyxl.load_workbook(template_path)
    ws = wb.active

    # ── 1. Find the first data row ─────────────────────────────────────
    data_start = None
    for r in range(1, ws.max_row + 1):
        val = ws.cell(r, 2).value
        if val is not None and not isinstance(val, str) or \
           (isinstance(val, str) and val not in ("Фамилия, имя", *STATS_LABELS)):
            data_start = r
            break
    if data_start is None:
        raise ValueError("Could not locate data rows in template")

    # ── 2. Read placeholder patterns from template stats rows ──────────
    template_stats = {}  # {offset: {col: pattern}}
    for offset, label in enumerate(STATS_LABELS):
        template_row = data_start + 1 + offset
        patterns = {}
        for c in range(1, ws.max_column + 1):
            val = ws.cell(template_row, c).value
            if isinstance(val, str) and "{" in val and "}" in val:
                patterns[c] = val
        template_stats[offset] = patterns

    # ── 3. Capture column styles from the first data row ───────────────
    col_style = {}
    for c in range(1, ws.max_column + 1):
        src = ws.cell(data_start, c)
        col_style[c] = {
            "font": copy(src.font),
            "alignment": copy(src.alignment),
            "border": copy(src.border),
            "fill": copy(src.fill),
            "number_format": copy(src.number_format),
        }

    # ── 4. Capture merged column spans from data area, then unmerge ────
    data_merge_spans = set()
    for m in list(ws.merged_cells.ranges):
        if m.min_row >= data_start:
            data_merge_spans.add((m.min_col, m.max_col))
            ws.unmerge_cells(str(m))

    # ── 5. Capture row height ──────────────────────────────────────────
    data_row_height = ws.row_dimensions[data_start].height
    if data_row_height is None:
        data_row_height = 20

    # ── 6. Clear all rows below headers ────────────────────────────────
    for r in range(data_start, ws.max_row + 1):
        for c in range(1, ws.max_column + 1):
            try:
                ws.cell(r, c).value = None
            except AttributeError:
                pass

    # ── 7. Write athlete data rows ─────────────────────────────────────
    last_data_row = data_start + len(athletes) - 1

    for i, athlete in enumerate(athletes):
        row = data_start + i
        ws.row_dimensions[row].height = data_row_height

        ws.cell(row, 1).value = i + 1
        for c in range(1, ws.max_column + 1):
            dst = ws.cell(row, c)
            dst.font = copy(col_style[c]["font"])
            dst.alignment = copy(col_style[c]["alignment"])
            dst.border = copy(col_style[c]["border"])
            dst.fill = copy(col_style[c]["fill"])
            dst.number_format = copy(col_style[c]["number_format"])

        for c, key in FIELD_COLUMNS.items():
            val = athlete.get(key)
            if val is not None:
                ws.cell(row, c).value = val

    # ── 8. Write stats rows with substituted values ────────────────────
    stat_row = last_data_row + 1
    thin_side = copy(col_style[1]["border"].bottom)
    for offset, label in enumerate(STATS_LABELS):
        ws.row_dimensions[stat_row].height = 15
        for c in range(1, ws.max_column + 1):
            dst = ws.cell(stat_row, c)
            dst.font = copy(col_style[c]["font"])
            dst.alignment = copy(col_style[c]["alignment"])
            b = copy(col_style[c]["border"])
            if b.bottom.style is None:
                b.bottom = copy(thin_side)
            dst.border = b
            dst.fill = copy(col_style[c]["fill"])
            dst.number_format = copy(col_style[c]["number_format"])

        ws.cell(stat_row, 2).value = label

        for c, pattern in template_stats.get(offset, {}).items():
            substituted = pattern
            for key, sv in stats_values.items():
                placeholder = f"{{{key}}}"
                if placeholder in substituted:
                    substituted = substituted.replace(placeholder, str(sv) if sv is not None else "")
            substituted = re.sub(r"\{[^}]+\}", "", substituted)
            try:
                ws.cell(stat_row, c).value = float(substituted) if substituted else None
            except ValueError:
                ws.cell(stat_row, c).value = substituted if substituted else None

        stat_row += 1

    # ── 9. Re-merge column spans for every output row ──────────────────
    total_output_rows = len(athletes) + len(STATS_LABELS)
    for r in range(data_start, data_start + total_output_rows):
        for min_c, max_c in data_merge_spans:
            ws.merge_cells(start_row=r, start_column=min_c, end_row=r, end_column=max_c)

    buf = BytesIO()
    wb.save(buf)
    buf.seek(0)
    return buf
