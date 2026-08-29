"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { AccountOption } from "@/types/deliveries";

export type CollectionStatus = "all" | "settled" | "due";

type MonthOption = [key: string, sampleDate: Date | string];

type SheetControlsProps = {
  showAccountSelector: boolean;
  showAllAccounts: boolean;
  accountId: number;
  selectedAccountFilter: string;
  accountOptions: AccountOption[];
  onAccountFilterChange: (value: string) => void;
  onAccountChange?: (accountId: number) => void;

  activeMonth: string;
  monthOptions: MonthOption[];
  formatMonth: (value: Date | string) => string;
  onMonthChange: (value: string) => void;

  status: CollectionStatus;
  onStatusChange: (value: CollectionStatus) => void;

  invoiceQuery: string;
  onInvoiceQueryChange: (value: string) => void;
};

export function SheetControls({
  showAccountSelector,
  showAllAccounts,
  accountId,
  selectedAccountFilter,
  accountOptions,
  onAccountFilterChange,
  onAccountChange,
  activeMonth,
  monthOptions,
  formatMonth,
  onMonthChange,
  status,
  onStatusChange,
  invoiceQuery,
  onInvoiceQueryChange,
}: SheetControlsProps) {
  return (
    <div className={`sheet-controls ${showAccountSelector ? "sheet-controls-with-account" : ""}`}>
      {showAccountSelector ? (
        <Select
          value={showAllAccounts ? selectedAccountFilter : String(accountId)}
          onValueChange={value => (showAllAccounts ? onAccountFilterChange(value) : onAccountChange?.(Number(value)))}
        >
          <SelectTrigger className="bg-card">
            <SelectValue placeholder="اختر الحساب" />
          </SelectTrigger>
          <SelectContent>
            {showAllAccounts ? <SelectItem value="all">جميع المستخدمين والحسابات</SelectItem> : null}
            {accountOptions.map(account => (
              <SelectItem key={account.id} value={String(account.id)}>
                {account.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}

      <Select value={activeMonth ?? ""} onValueChange={onMonthChange}>
        <SelectTrigger className="bg-card">
          <SelectValue placeholder="اختر شهر التحصيل" />
        </SelectTrigger>
        <SelectContent>
          {monthOptions.map(([key, value]) => (
            <SelectItem key={key} value={key}>
              {formatMonth(value)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={status} onValueChange={value => onStatusChange(value as CollectionStatus)}>
        <SelectTrigger className="bg-card">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">كل الحالات</SelectItem>
          <SelectItem value="settled">تم التحصيل</SelectItem>
          <SelectItem value="due">متبقي للتحصيل</SelectItem>
        </SelectContent>
      </Select>

      <Input value={invoiceQuery} onChange={event => onInvoiceQueryChange(event.target.value)} placeholder="ابحث برقم الفاتورة أو الأوردر" />
    </div>
  );
}
