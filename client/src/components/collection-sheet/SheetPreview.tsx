"use client";

import React from "react";
import { formatMoney, toNumber } from "@/lib/format";
import type { DeliveryRecord } from "@/types/deliveries";

type SheetPreviewProps = {
  rows: DeliveryRecord[];
  onOpenRow: (id: number) => void;
};

// Shows the first 10 rows of the active month split into two 5-row
// columns, mimicking the layout of the original Excel collection sheet.
export function SheetPreview({ rows, onOpenRow }: SheetPreviewProps) {
  const columns = [rows.slice(0, 5), rows.slice(5, 10)];

  return (
    <div className="border-b border-border/65 bg-muted/15 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-extrabold">أول ١٠ توصيلات في ورقة العمل</h3>
        <span className="text-xs text-muted-foreground">عمودان · ٥ توصيلات في كل عمود</span>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {columns.map((column, columnIndex) => (
          <div key={columnIndex} className="overflow-hidden rounded-xl border border-border/65 bg-card">
            <div className="grid grid-cols-[1.1fr_.8fr_.8fr_.8fr] bg-primary/10 px-3 py-2 text-xs font-bold text-primary">
              <span>الفاتورة</span>
              <span>الإجمالي</span>
              <span>المحصّل</span>
              <span>الباقي</span>
            </div>
            {column.length ? (
              column.map(row => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => onOpenRow(row.id)}
                  className="grid w-full grid-cols-[1.1fr_.8fr_.8fr_.8fr] border-t border-border/65 px-3 py-3 text-right text-sm transition-colors hover:bg-muted/50"
                >
                  <strong>#{row.invoiceNumber}</strong>
                  <span>{formatMoney(row.orderAmount)}</span>
                  <span className="text-emerald-700">{formatMoney(row.collectedAmount)}</span>
                  <span className={toNumber(row.remainingAmount) > 0 ? "font-bold text-amber-700" : "font-bold text-emerald-700"}>
                    {formatMoney(row.remainingAmount)}
                  </span>
                </button>
              ))
            ) : (
              <p className="p-4 text-sm text-muted-foreground">لا توجد توصيلات في هذا العمود.</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
