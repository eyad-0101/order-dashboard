from __future__ import annotations

import json
import sys
from pathlib import Path

from openpyxl import load_workbook


TARGET_SHEETS = {"23-8", "24-8", "25-8", "26-8", "27-8", "28-8", "29-8", "30-8", "ورقة1", "عدد الاوردرات"}


def compact(value):
    if value is None:
        return None
    if hasattr(value, "isoformat"):
        return value.isoformat()
    return value


def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit("Usage: inspect_unimported_sheets.py <xlsx-path> <output-json>")

    workbook = load_workbook(Path(sys.argv[1]), data_only=True, read_only=True)
    report = []
    for worksheet in workbook.worksheets:
        if worksheet.title not in TARGET_SHEETS:
            continue
        rows = []
        invoice_values = 0
        numeric_order_candidates = 0
        for row_index, row in enumerate(worksheet.iter_rows(values_only=True), start=1):
            values = [compact(value) for value in row]
            non_empty = [(index + 1, value) for index, value in enumerate(values) if value not in (None, "")]
            if not non_empty:
                continue
            if any(value == "رقم الفاتورة" for _, value in non_empty):
                invoice_values += 1
            if any(isinstance(value, (int, float)) and value not in (0,) for _, value in non_empty):
                numeric_order_candidates += 1
            if len(rows) < 60:
                rows.append({"row": row_index, "cells": non_empty[:30]})
        report.append(
            {
                "sheet": worksheet.title,
                "invoiceHeaderRows": invoice_values,
                "rowsWithNonZeroNumbers": numeric_order_candidates,
                "sampleRows": rows,
            }
        )
    Path(sys.argv[2]).write_text(json.dumps({"sheets": report}, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
