from __future__ import annotations

import json
import sys
from datetime import date, datetime
from pathlib import Path

from openpyxl import load_workbook


def clean(value):
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    return value


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit("Usage: inspect_workbook.py <xlsx-path>")

    workbook_path = Path(sys.argv[1])
    workbook = load_workbook(workbook_path, data_only=True, read_only=True)
    report = {"workbook": workbook_path.name, "sheets": []}

    for sheet in workbook.worksheets:
        rows = list(sheet.iter_rows(values_only=True))
        nonempty_rows = [row for row in rows if any(value not in (None, "") for value in row)]
        widest_row = max((len(row) for row in nonempty_rows), default=0)
        sample = [[clean(value) for value in row] for row in nonempty_rows[:12]]
        report["sheets"].append(
            {
                "title": sheet.title,
                "rows": len(nonempty_rows),
                "columns": widest_row,
                "sample": sample,
            }
        )

    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
