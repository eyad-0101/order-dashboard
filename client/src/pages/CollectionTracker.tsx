"use client";

import { useState, useMemo, useEffect, FormEvent, ChangeEvent } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ClipboardList, TrendingUp, TrendingDown, PlusCircle } from "lucide-react";

// ==================== TYPES ====================
interface Employee {
  id: number;
  name: string;
}

interface Order {
  id: number;
  employeeId: number;
  invoiceNo: string;
  total: number;
  collected: number;
  method: string;
  time: string;
}

interface EmployeeSummary extends Employee {
  count: number;
  totalValue: number;
  collected: number;
  remaining: number;
}

interface NewOrderForm {
  employeeId: string;
  invoiceNo: string;
  total: string;
  collected: string;
  method: string;
}

// ==================== DATA ====================
const employeesList: Employee[] = [
  { id: 1, name: "مصطفي" },
  { id: 2, name: "يوسف" },
  { id: 3, name: "عبده" },
  { id: 4, name: "محمد حسين" },
  { id: 5, name: "عمرو" },
  { id: 6, name: "ادهم" },
  { id: 7, name: "احمد" },
  { id: 8, name: "عبد الله" },
  { id: 9, name: "زياد" },
  { id: 10, name: "اسامه" },
];

// ==================== COMPONENT ====================
export default function CollectionTracker() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [newOrder, setNewOrder] = useState<NewOrderForm>({
    employeeId: "",
    invoiceNo: "",
    total: "",
    collected: "",
    method: "كاش",
  });
  const [isMounted, setIsMounted] = useState<boolean>(false);

  // Load from LocalStorage
  useEffect(() => {
    setIsMounted(true);
    const savedOrders = localStorage.getItem("delivery_orders");
    if (savedOrders) {
      setOrders(JSON.parse(savedOrders) as Order[]);
    }
  }, []);

  // Save to LocalStorage
  useEffect(() => {
    if (isMounted) {
      localStorage.setItem("delivery_orders", JSON.stringify(orders));
    }
  }, [orders, isMounted]);

  // Calculations
  const summary = useMemo(() => {
    const empSummary: EmployeeSummary[] = employeesList.map((emp) => {
      const empOrders = orders.filter((o) => o.employeeId === emp.id);
      const totalVal = empOrders.reduce((sum, o) => sum + Number(o.total), 0);
      const collectedVal = empOrders.reduce(
        (sum, o) => sum + Number(o.collected),
        0,
      );

      return {
        ...emp,
        count: empOrders.length,
        totalValue: totalVal,
        collected: collectedVal,
        remaining: totalVal - collectedVal,
      };
    });

    const totalCollectedAll = empSummary.reduce(
      (sum, e) => sum + e.collected,
      0,
    );
    const totalRequiredAll = empSummary.reduce(
      (sum, e) => sum + e.remaining,
      0,
    );

    return { empSummary, totalCollectedAll, totalRequiredAll };
  }, [orders]);

  // Handle Add Order
  const handleAddOrder = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const order: Order = {
      id: Date.now(),
      employeeId: Number(newOrder.employeeId),
      invoiceNo: newOrder.invoiceNo,
      total: Number(newOrder.total),
      collected: Number(newOrder.collected),
      method: newOrder.method,
      time: new Date().toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
    setOrders([order, ...orders]);
    setNewOrder({
      employeeId: "",
      invoiceNo: "",
      total: "",
      collected: "",
      method: "كاش",
    });
  };

  // Prevent hydration mismatch error with localStorage
  if (!isMounted) return null;

  return (
    <DashboardLayout>
      <div className="space-y-6 p-4 md:p-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">📊 تحصيل الاوردرات</h1>
            <p className="mt-1 text-sm text-muted-foreground">نظام تتبع التحصيل اليومي</p>
          </div>
          <Badge variant="outline" className="rounded-full px-3 py-1">
            مباشر من المتصفح
          </Badge>
        </div>

        {/* Top Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="metric-card overflow-hidden border-0 shadow-sm">
            <CardContent className="flex items-start justify-between p-5">
              <div>
                <p className="text-xs font-semibold text-muted-foreground">تم التحصيل (اجمالي المحصل)</p>
                <p className="mt-2 text-2xl font-extrabold tracking-tight text-emerald-700">
                  {summary.totalCollectedAll.toFixed(2)} ج.م
                </p>
              </div>
              <span className="metric-icon metric-green"><TrendingUp size={19} /></span>
            </CardContent>
          </Card>
          
          <Card className="metric-card overflow-hidden border-0 shadow-sm">
            <CardContent className="flex items-start justify-between p-5">
              <div>
                <p className="text-xs font-semibold text-muted-foreground">المطلوب (اجمالي الباقي)</p>
                <p className="mt-2 text-2xl font-extrabold tracking-tight text-red-600">
                  {summary.totalRequiredAll.toFixed(2)} ج.م
                </p>
              </div>
              <span className="metric-icon metric-gold"><TrendingDown size={19} /></span>
            </CardContent>
          </Card>
          
          <Card className="metric-card overflow-hidden border-0 shadow-sm">
            <CardContent className="flex items-start justify-between p-5">
              <div>
                <p className="text-xs font-semibold text-muted-foreground">عدد الاوردرات</p>
                <p className="mt-2 text-2xl font-extrabold tracking-tight text-foreground">
                  {orders.length}
                </p>
              </div>
              <span className="metric-icon metric-slate"><ClipboardList size={19} /></span>
            </CardContent>
          </Card>
        </div>

        {/* Employee Summary Table */}
        <Card className="border-0 shadow-sm overflow-hidden">
          <CardContent className="p-0">
            <div className="flex items-center justify-between p-5 pb-4 border-b border-border/65">
              <div>
                <h2 className="text-base font-extrabold">ملخص الموظفين</h2>
                <p className="mt-1 text-xs text-muted-foreground">أداء كل موظف في التحصيل</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right">
                <thead className="table-head">
                  <tr>
                    <th>الاسم</th>
                    <th>اجمالي الاوردرات (عدد)</th>
                    <th>اجمالي الفواتير</th>
                    <th>تم التحصيل</th>
                    <th>باقي (المطلوب)</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.empSummary.map((emp) => (
                    <tr
                      key={emp.id}
                      className="border-t border-border/65 transition-colors hover:bg-muted/35"
                    >
                      <td className="px-4 py-4 font-bold text-foreground">{emp.name}</td>
                      <td className="px-4 py-4 text-sm text-muted-foreground">{emp.count}</td>
                      <td className="px-4 py-4 font-semibold">{emp.totalValue.toFixed(2)}</td>
                      <td className="px-4 py-4 font-semibold text-emerald-700">{emp.collected.toFixed(2)}</td>
                      <td className="px-4 py-4">
                        <Badge className={emp.remaining > 0 ? "status-due" : "status-settled"}>
                          {emp.remaining.toFixed(2)}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Add New Order Form */}
        <Card className="border-0 shadow-sm">
          <CardContent className="p-0">
            <div className="flex items-center gap-2 p-5 pb-4 border-b border-border/65">
              <PlusCircle size={18} className="text-primary" />
              <h2 className="text-base font-extrabold">تسجيل اوردر جديد</h2>
            </div>
            <form onSubmit={handleAddOrder} className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                value={newOrder.employeeId}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  setNewOrder({ ...newOrder, employeeId: e.target.value })
                }
                required
              >
                <option value="">اختر الموظف</option>
                {employeesList.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name}
                  </option>
                ))}
              </select>

              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                type="text"
                placeholder="رقم الفاتورة"
                value={newOrder.invoiceNo}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  setNewOrder({ ...newOrder, invoiceNo: e.target.value })
                }
                required
              />

              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                type="number"
                step="0.01"
                placeholder="الاجمالي"
                value={newOrder.total}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  setNewOrder({ ...newOrder, total: e.target.value })
                }
                required
              />

              <input
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                type="number"
                step="0.01"
                placeholder="المحصل (كاش/انستا)"
                value={newOrder.collected}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  setNewOrder({ ...newOrder, collected: e.target.value })
                }
                required
              />

              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                value={newOrder.method}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  setNewOrder({ ...newOrder, method: e.target.value })
                }
              >
                <option value="كاش">كاش</option>
                <option value="انستا">انستا (Instapay)</option>
                <option value="فيزا">فيزا / بطاقة</option>
              </select>

              <Button type="submit" className="font-bold">
                حفظ الاوردر
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Recent Orders Log */}
        <Card className="border-0 shadow-sm overflow-hidden">
          <CardContent className="p-0">
            <div className="p-5 pb-4 border-b border-border/65">
              <h2 className="text-base font-extrabold">سجل الاوردرات</h2>
              <p className="mt-1 text-xs text-muted-foreground">آخر الاوردرات المضافة</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="table-head">
                  <tr>
                    <th>رقم الفاتورة</th>
                    <th>الموظف</th>
                    <th>الاجمالي</th>
                    <th>المحصل</th>
                    <th>باقي</th>
                    <th>طريقة الدفع</th>
                    <th>وقت التسجيل</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => {
                    const emp = employeesList.find(
                      (e) => e.id === order.employeeId,
                    );
                    const remaining = order.total - order.collected;
                    return (
                      <tr
                        key={order.id}
                        className="border-t border-border/65 transition-colors hover:bg-muted/35"
                      >
                        <td className="px-4 py-4 font-mono text-foreground">#{order.invoiceNo}</td>
                        <td className="px-4 py-4 font-medium">{emp?.name}</td>
                        <td className="px-4 py-4">{order.total.toFixed(2)}</td>
                        <td className="px-4 py-4 text-emerald-700 font-semibold">{order.collected.toFixed(2)}</td>
                        <td className="px-4 py-4">
                          <Badge className={remaining > 0 ? "status-due" : "status-settled"}>
                            {remaining.toFixed(2)}
                          </Badge>
                        </td>
                        <td className="px-4 py-4">
                          <Badge variant="outline" className="rounded-full">
                            {order.method}
                          </Badge>
                        </td>
                        <td className="px-4 py-4 text-sm text-muted-foreground">{order.time}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
