"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/format";

type SheetHeaderProps = {
  activeAccountName: string;
  monthLabel: string;
};

export function SheetHeader({ activeAccountName, monthLabel }: SheetHeaderProps) {
  return (
    <header className="collection-sheet-header">
      <div>
        <Badge className="bg-white/15 text-white hover:bg-white/15">ورقة تحصيل شهرية</Badge>
        <h2>تحصيل الأوردرات</h2>
        <p>{activeAccountName} · عرض منظّم على نمط ملف التحصيل</p>
      </div>
      <div className="sheet-date-panel">
        <span>الشهر</span>
        <strong>{monthLabel}</strong>
        <small>ملخص التحصيل الشهري</small>
      </div>
    </header>
  );
}

type SheetTotals = { orders: number; collected: number; remaining: number };

type OutstandingBannerProps = {
  totals: SheetTotals;
  outstandingCount: number;
};

export function OutstandingBanner({ totals, outstandingCount }: OutstandingBannerProps) {
  return (
    <div className="sheet-outstanding-banner">
      <div>
        <span>المبلغ الذي ما زال مطلوبًا تحصيله</span>
        <strong>{formatMoney(totals.remaining)}</strong>
      </div>
      <p>{outstandingCount ? `${outstandingCount} أوردرات ما زالت تحتاج تحصيلًا` : "تم تحصيل جميع أوردرات هذا الشهر"}</p>
    </div>
  );
}

type SummaryGridProps = {
  totals: SheetTotals;
  rowCount: number;
  outstandingCount: number;
};

export function SheetSummaryGrid({ totals, rowCount, outstandingCount }: SummaryGridProps) {
  return (
    <div className="sheet-summary-grid">
      <div>
        <span>قيمة أوردرات الشهر</span>
        <strong>{formatMoney(totals.orders)}</strong>
        <small>{rowCount} أوردر خلال الشهر</small>
      </div>
      <div>
        <span>تم التحصيل</span>
        <strong className="text-emerald-700">{formatMoney(totals.collected)}</strong>
        <small>المبالغ المسجلة</small>
      </div>
      <div className="sheet-summary-outstanding">
        <span>باقي للتحصيل</span>
        <strong>{formatMoney(totals.remaining)}</strong>
        <small>المستحق المتبقي</small>
      </div>
      <div>
        <span>فواتير غير مكتملة</span>
        <strong>{outstandingCount}</strong>
        <small>تحتاج متابعة</small>
      </div>
    </div>
  );
}
