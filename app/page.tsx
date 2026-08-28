"use client";

import { useState, useMemo, useEffect, FormEvent, ChangeEvent } from "react";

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
export default function Home() {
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
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-8 text-gray-800">
          📊 تحصيل الاوردرات
        </h1>

        {/* Top Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-green-50 p-6 rounded-xl shadow-sm border-r-4 border-green-500">
            <h2 className="text-lg font-semibold text-green-800">
              تم التحصيل (اجمالي المحصل)
            </h2>
            <p className="text-4xl font-bold text-green-600 mt-2">
              {summary.totalCollectedAll.toFixed(2)}{" "}
              <span className="text-lg">ج.م</span>
            </p>
          </div>
          <div className="bg-red-50 p-6 rounded-xl shadow-sm border-r-4 border-red-500">
            <h2 className="text-lg font-semibold text-red-800">
              المطلوب (اجمالي الباقي)
            </h2>
            <p className="text-4xl font-bold text-red-600 mt-2">
              {summary.totalRequiredAll.toFixed(2)}{" "}
              <span className="text-lg">ج.م</span>
            </p>
          </div>
        </div>

        {/* Employee Summary Table */}
        <div className="bg-white p-6 rounded-xl shadow-sm mb-8 overflow-x-auto border border-gray-100">
          <h2 className="text-xl font-bold mb-4 text-gray-700 border-b pb-2">
            ملخص الموظفين
          </h2>
          <table className="min-w-full text-right">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="p-3 rounded-r-lg">الاسم</th>
                <th className="p-3">اجمالي الاوردرات (عدد)</th>
                <th className="p-3">اجمالي الفواتير</th>
                <th className="p-3">تم التحصيل</th>
                <th className="p-3 rounded-l-lg">باقي (المطلوب)</th>
              </tr>
            </thead>
            <tbody>
              {summary.empSummary.map((emp) => (
                <tr
                  key={emp.id}
                  className="border-b hover:bg-gray-50 transition text-sm"
                >
                  <td className="p-3 font-bold text-gray-800">{emp.name}</td>
                  <td className="p-3 text-gray-600">{emp.count}</td>
                  <td className="p-3 text-gray-700">
                    {emp.totalValue.toFixed(2)}
                  </td>
                  <td className="p-3 text-green-600 font-bold">
                    {emp.collected.toFixed(2)}
                  </td>
                  <td
                    className={`p-3 font-bold ${emp.remaining > 0 ? "text-red-600" : "text-gray-400"}`}
                  >
                    {emp.remaining.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Add New Order Form */}
        <div className="bg-white p-6 rounded-xl shadow-sm mb-8 border border-gray-100">
          <h2 className="text-xl font-bold mb-4 text-gray-700 border-b pb-2">
            + تسجيل اوردر جديد
          </h2>
          <form
            onSubmit={handleAddOrder}
            className="grid grid-cols-1 md:grid-cols-3 gap-4"
          >
            <select
              className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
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
              className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              type="text"
              placeholder="رقم الفاتورة"
              value={newOrder.invoiceNo}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                setNewOrder({ ...newOrder, invoiceNo: e.target.value })
              }
              required
            />

            <input
              className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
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
              className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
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
              className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
              value={newOrder.method}
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                setNewOrder({ ...newOrder, method: e.target.value })
              }
            >
              <option value="كاش">كاش</option>
              <option value="انستا">انستا (Instapay)</option>
              <option value="فيزا">فيزا / بطاقة</option>
            </select>

            <button
              type="submit"
              className="bg-blue-600 text-white p-3 rounded-lg hover:bg-blue-700 transition font-bold shadow-md"
            >
              حفظ الاوردر
            </button>
          </form>
        </div>

        {/* Recent Orders Log */}
        <div className="bg-white p-6 rounded-xl shadow-sm overflow-x-auto border border-gray-100">
          <h2 className="text-xl font-bold mb-4 text-gray-700 border-b pb-2">
            سجل الاوردرات
          </h2>
          <table className="min-w-full text-right text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="p-3 rounded-r-lg">رقم الفاتورة</th>
                <th className="p-3">الموظف</th>
                <th className="p-3">الاجمالي</th>
                <th className="p-3">المحصل</th>
                <th className="p-3">باقي</th>
                <th className="p-3">طريقة الدفع</th>
                <th className="p-3 rounded-l-lg">وقت التسجيل</th>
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
                    className="border-b hover:bg-gray-50 transition"
                  >
                    <td className="p-3 font-mono text-gray-700">
                      #{order.invoiceNo}
                    </td>
                    <td className="p-3 font-medium">{emp?.name}</td>
                    <td className="p-3">{order.total.toFixed(2)}</td>
                    <td className="p-3 text-green-600 font-semibold">
                      {order.collected.toFixed(2)}
                    </td>
                    <td
                      className={`p-3 font-semibold ${remaining > 0 ? "text-red-600" : "text-gray-400"}`}
                    >
                      {remaining.toFixed(2)}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-bold ${
                          order.method === "كاش"
                            ? "bg-yellow-100 text-yellow-800"
                            : order.method === "انستا"
                              ? "bg-purple-100 text-purple-800"
                              : "bg-blue-100 text-blue-800"
                        }`}
                      >
                        {order.method}
                      </span>
                    </td>
                    <td className="p-3 text-gray-500">{order.time}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
