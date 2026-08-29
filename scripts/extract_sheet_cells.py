from __future__ import annotations

import json
import sys
from datetime import date, datetime
from pathlib import Path

from openpyxl import load_workbook


def clean(value):
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, str):
        return " ".join(value.split())
    return value


def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit("Usage: extract_sheet_cells.py <xlsx-path> <sheet-name>")

    workbook_path = Path(sys.argv[1])
    sheet_name = sys.argv[2]
    values_book = load_workbook(workbook_path, data_only=True, read_only=True)
    values_sheet = values_book[sheet_name]

    cells = []
    for row_number, row in enumerate(values_sheet.iter_rows(), start=1):
        filled = []
        for column_index, cell in enumerate(row, start=1):
            value = clean(cell.value)
            if value not in (None, ""):
                filled.append({"column": column_index, "value": value})
        if filled:
            cells.append({"row": row_number, "cells": filled})

    print(json.dumps({"sheet": sheet_name, "rows": cells}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
