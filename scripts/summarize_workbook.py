from __future__ import annotations

import json
import sys
from collections import Counter
from datetime import date, datetime
from pathlib import Path

from openpyxl import load_workbook


def clean(value):
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, str):
        return " ".join(value.split())
    return value


def row_values(row):
    return [clean(cell.value) for cell in row]


def is_value(value):
    return value not in (None, "")


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit("Usage: summarize_workbook.py <xlsx-path>")

    workbook_path = Path(sys.argv[1])
    workbook = load_workbook(workbook_path, data_only=True, read_only=True)
    summaries = []

    for sheet in workbook.worksheets:
        rows = list(sheet.iter_rows())
        nonempty = [row for row in rows if any(is_value(cell.value) for cell in row)]
        meaningful_columns = Counter()
        for row in nonempty:
            for index, cell in enumerate(row, start=1):
                if is_value(cell.value):
                    meaningful_columns[index] += 1

        candidates = []
        for index, row in enumerate(nonempty[:40], start=1):
            values = row_values(row)
            text_values = [value for value in values if isinstance(value, str) and value]
            if len(text_values) >= 2:
                candidates.append({"row": index, "values": [value for value in values if is_value(value)][:16]})

        populated_samples = []
        for row in nonempty[:10]:
            populated_samples.append([value for value in row_values(row) if is_value(value)][:24])

        summaries.append(
            {
                "sheet": sheet.title,
                "nonempty_rows": len(nonempty),
                "used_columns": max((len(row) for row in nonempty), default=0),
                "active_columns": dict(meaningful_columns.most_common(16)),
                "header_candidates": candidates[:8],
                "sample_populated_values": populated_samples,
            }
        )

    print(json.dumps({"workbook": workbook_path.name, "sheets": summaries}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
