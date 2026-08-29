from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from openpyxl import load_workbook


ARABIC_NORMALIZATION = str.maketrans({"أ": "ا", "إ": "ا", "آ": "ا", "ى": "ي", "ة": "ه", "ـ": ""})


def normalized_key(value: str) -> str:
    return re.sub(r"\s+", " ", value.translate(ARABIC_NORMALIZATION).strip()).lower()


def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit("Usage: normalize_order_count_summary.py <xlsx-path> <output-json>")

    workbook = load_workbook(Path(sys.argv[1]), data_only=True, read_only=True)
    worksheet = workbook["عدد الاوردرات"]
    rows = list(worksheet.iter_rows(values_only=True))
    header = rows[0]
    count_column = next(index for index, value in enumerate(header) if value == "عدد الاوردرات")
    name_column = next(index for index, value in enumerate(header) if isinstance(value, str) and "الاسم" in value)
    entries = []
    for source_row, row in enumerate(rows[1:], start=2):
        count = row[count_column] if count_column < len(row) else None
        name = row[name_column] if name_column < len(row) else None
        if not isinstance(count, (int, float)) or isinstance(count, bool) or not isinstance(name, str) or not name.strip():
            continue
        entries.append({
            "accountName": name.strip(),
            "normalizedKey": normalized_key(name),
            "reportedOrderCount": int(count),
            "sourceSheet": worksheet.title,
            "sourceRow": source_row,
        })
    Path(sys.argv[2]).write_text(json.dumps({"entries": entries, "summary": {"entries": len(entries), "sourceSheet": worksheet.title}}, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
