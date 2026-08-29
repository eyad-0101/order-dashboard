"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatMoney, toNumber } from "@/lib/format";
import type { DriverDailyGroup } from "@/types/deliveries";
import { Download, Users } from "lucide-react";

type DriverCardProps = {
  driver: DriverDailyGroup;
  onDownload: (driver: DriverDailyGroup) => void;
};

export function DriverCard({ driver, onDownload }: DriverCardProps) {
  return (
    <Card className="overflow-hidden border-0 shadow-sm">
      <CardContent className="p-0">
        <div className="flex items-start justify-between gap-3 border-b border-border/65 p-5">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-primary/10 p-2 text-primary">
              <Users size={18} />
            </span>
            <div>
              <h3 className="font-extrabold">{driver.accountName}</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {driver.records.length} توصيلات · المتبقي {formatMoney(driver.totals.remaining)}
              </p>
            </div>
          </div>
          <Button size="sm" variant="outline" onClick={() => onDownload(driver)}>
            <Download size={15} /> تنزيل التقرير
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] text-right text-sm">
            <thead>
              <tr className="table-head">
                <th>الفاتورة</th>
                <th>الإجمالي</th>
                <th>المحصّل</th>
                <th>الباقي</th>
              </tr>
            </thead>
            <tbody>
              {driver.records.map(record => (
                <tr key={record.id} className="border-t border-border/65">
                  <td className="px-4 py-3 font-bold">#{record.invoiceNumber}</td>
                  <td className="px-4 py-3">{formatMoney(record.orderAmount)}</td>
                  <td className="px-4 py-3 text-emerald-700">{formatMoney(record.collectedAmount)}</td>
                  <td className="px-4 py-3">
                    <Badge className={toNumber(record.remainingAmount) > 0 ? "status-due" : "status-settled"}>
                      {formatMoney(record.remainingAmount)}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
