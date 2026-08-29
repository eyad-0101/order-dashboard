from __future__ import annotations

import json
import re
import sys
from datetime import date, datetime
from pathlib import Path

from openpyxl import load_workbook


ARABIC_NORMALIZATION = str.maketrans({"أ": "ا", "إ": "ا", "آ": "ا", "ى": "ي", "ة": "ه", "ـ": ""})


def normalized_key(value: str) -> str:
    return re.sub(r"\s+", " ", value.translate(ARABIC_NORMALIZATION).strip()).lower()


def as_number(value):
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return round(float(value), 2)
    if isinstance(value, str):
        compact = value.replace(",", "").strip()
        if re.fullmatch(r"-?\d+(\.\d+)?", compact):
            return round(float(compact), 2)
    return None


def as_invoice(value):
    if value in (None, ""):
        return None
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value).strip()


def iso_datetime(value):
    if isinstance(value, datetime):
        if value.year < 2020:
            return None
        return value.isoformat(sep=" ", timespec="seconds")
    if isinstance(value, date):
        return datetime.combine(value, datetime.min.time()).isoformat(sep=" ", timespec="seconds")
    return None


def parse_sheet_date(name: str):
    full_match = re.fullmatch(r"(\d{1,2})-(\d{1,2})-(\d{4})", name)
    if full_match:
        day, month, year = map(int, full_match.groups())
        return date(year, month, day)
    short_match = re.fullmatch(r"(\d{1,2})-(\d{1,2})", name)
    if short_match:
        day, month = map(int, short_match.groups())
        return date(2026, month, day)
    return None


def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit("Usage: normalize_workbook.py <xlsx-path> <output-json>")

    workbook_path = Path(sys.argv[1])
    output_path = Path(sys.argv[2])
    workbook = load_workbook(workbook_path, data_only=True, read_only=True)
    records = []
    skipped = {"sheets": 0, "rows_without_numeric_amount": 0}

    for worksheet in workbook.worksheets:
        delivery_day = parse_sheet_date(worksheet.title)
        if not delivery_day:
            skipped["sheets"] += 1
            continue

        rows = list(worksheet.iter_rows(values_only=True))
        header_row_index = next(
            (index for index, row in enumerate(rows) if sum(1 for value in row if value == "رقم الفاتورة") >= 2),
            None,
        )
        if header_row_index is None or header_row_index == 0:
            skipped["sheets"] += 1
            continue

        name_row = rows[header_row_index - 1]
        blocks = []
        for start in range(len(rows[header_row_index])):
            if rows[header_row_index][start] != "باقي":
                continue
            account_name = name_row[start]
            if not isinstance(account_name, str) or not account_name.strip():
                continue
            blocks.append((start, account_name.strip()))

        for source_row, row in enumerate(rows[header_row_index + 1 :], start=header_row_index + 2):
            for start, account_name in blocks:
                if start + 4 >= len(row):
                    continue
                remaining = as_number(row[start])
                recorded_at = iso_datetime(row[start + 1])
                order_amount = as_number(row[start + 2])
                invoice_number = as_invoice(row[start + 4])
                if invoice_number is None or order_amount is None:
                    skipped["rows_without_numeric_amount"] += 1
                    continue
                remaining_amount = max(remaining or 0, 0)
                collected_amount = max(round(order_amount - remaining_amount, 2), 0)
                records.append(
                    {
                        "accountName": account_name,
                        "normalizedKey": normalized_key(account_name),
                        "deliveryDate": datetime.combine(delivery_day, datetime.min.time()).isoformat(sep=" ", timespec="seconds"),
                        "recordedAt": recorded_at,
                        "invoiceNumber": invoice_number,
                        "orderAmount": order_amount,
                        "remainingAmount": remaining_amount,
                        "collectedAmount": collected_amount,
                        "sourceSheet": worksheet.title,
                        "sourceRow": source_row,
                    }
                )

    output_path.write_text(
        json.dumps({"records": records, "summary": {"records": len(records), "accounts": len({record["normalizedKey"] for record in records}), "skipped": skipped}}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
