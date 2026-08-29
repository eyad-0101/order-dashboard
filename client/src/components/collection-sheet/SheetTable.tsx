"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatMoney, toNumber } from "@/lib/format";
import type { DeliveryRecord } from "@/types/deliveries";
import { FileSearch } from "lucide-react";

type SheetTableProps = {
  rows: DeliveryRecord[];
  showAllAccounts: boolean;
  totals: { orders: number; collected: number; remaining: number };
  outstandingCount: number;
  onOpenRow: (id: number) => void;
};

export function SheetTable({ rows, showAllAccounts, totals, outstandingCount, onOpenRow }: SheetTableProps) {
  if (!rows.length) {
    return (
      <div className="empty-state">
        <FileSearch size={28} />
        <p className="font-bold">لا توجد أوردرات مطابقة لهذا الشهر</p>
        <span>جرّب اختيار حساب أو شهر أو حالة تحصيل مختلفة.</span>
      </div>
    );
  }

  const accountColSpan = showAllAccounts ? 4 : 3;

  return (
    <div className="sheet-grid-scroll overflow-x-auto">
      <table className="sheet-table w-full min-w-[900px] text-right" dir="rtl">
        <thead>
          <tr>
            <th className="sheet-index">#</th>
            {showAllAccounts ? <th>الحساب</th> : null}
            <th>رقم الفاتورة</th>
            <th>تاريخ التوصيل</th>
            <th>إجمالي الأوردر</th>
            <th>تم تحصيله</th>
            <th>باقي للتحصيل</th>
            <th>التقرير</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const settled = toNumber(row.remainingAmount) <= 0;
            const displayAccountName = "accountName" in row && typeof row.accountName === "string" ? row.accountName : "—";
            return (
              <tr key={row.id} className={settled ? "ledger-settled" : "ledger-due"}>
                <td className="sheet-index">{index + 1}</td>
                {showAllAccounts ? <td className="font-bold text-primary">{displayAccountName}</td> : null}
                <td>
                  <span className="invoice-chip">#{row.invoiceNumber}</span>
                </td>
                <td className="text-muted-foreground">{formatDate(row.deliveryDate)}</td>
                <td className="font-extrabold">{formatMoney(row.orderAmount)}</td>
                <td className="font-extrabold text-emerald-700">{formatMoney(row.collectedAmount)}</td>
                <td>
                  <div className="remaining-cell">
                    <Badge className={settled ? "status-settled" : "status-due"}>{formatMoney(row.remainingAmount)}</Badge>
                    <small>{settled ? "مُحصّل بالكامل" : "مطلوب تحصيله"}</small>
                  </div>
                </td>
                <td>
                  <Button variant="ghost" size="sm" onClick={() => onOpenRow(row.id)} className="font-bold text-primary hover:text-primary">
                    عرض
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={accountColSpan}>إجمالي الشهر</td>
            <td>{formatMoney(totals.orders)}</td>
            <td className="text-emerald-700">{formatMoney(totals.collected)}</td>
            <td className="text-amber-700">{formatMoney(totals.remaining)}</td>
            <td>{outstandingCount ? `${outstandingCount} متبقي` : "مكتمل"}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
