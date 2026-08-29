from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from openpyxl import load_workbook


def is_daily_sheet(name: str) -> bool:
    return bool(re.fullmatch(r"\d{1,2}-\d{1,2}(-\d{4})?", name))


def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit("Usage: audit_workbook.py <xlsx-path> <output-json>")

    source = Path(sys.argv[1])
    output = Path(sys.argv[2])
    workbook = load_workbook(source, data_only=True, read_only=True)
    sheets = []

    for worksheet in workbook.worksheets:
        non_empty_rows = 0
        invoice_headers = 0
        sample_values = []
        for row in worksheet.iter_rows(values_only=True):
            values = [value for value in row if value not in (None, "")]
            if not values:
                continue
            non_empty_rows += 1
            invoice_headers += sum(value == "رقم الفاتورة" for value in values)
            if len(sample_values) < 8:
                sample_values.extend(str(value)[:90] for value in values[:4])
        sheets.append(
            {
                "name": worksheet.title,
                "dimensions": {"rows": worksheet.max_row, "columns": worksheet.max_column},
                "nonEmptyRows": non_empty_rows,
                "invoiceHeaderCount": invoice_headers,
                "matchesDailyDeliveryFormat": is_daily_sheet(worksheet.title) and invoice_headers >= 2,
                "sampleValues": sample_values[:12],
            }
        )

    daily_sheets = [sheet["name"] for sheet in sheets if sheet["matchesDailyDeliveryFormat"]]
    auxiliary_sheets = [sheet["name"] for sheet in sheets if not sheet["matchesDailyDeliveryFormat"] and sheet["nonEmptyRows"] > 0]
    output.write_text(
        json.dumps(
            {
                "summary": {
                    "totalSheets": len(sheets),
                    "dailyDeliverySheets": daily_sheets,
                    "dailyDeliverySheetCount": len(daily_sheets),
                    "nonEmptyAuxiliarySheets": auxiliary_sheets,
                    "emptyOrPlaceholderSheetCount": sum(1 for sheet in sheets if sheet["nonEmptyRows"] == 0),
                },
                "sheets": sheets,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
