"use client";
import { useEffect, useState, useCallback, useMemo } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { useTranslation } from "react-i18next";
import { useCurrency } from "../../../../components/CurrencyContext";
import AdminPageHeader from "../../../../components/AdminPageHeader";
import { Users, Search, Eye, RefreshCw, ShoppingCart, Package, X } from "lucide-react";

export default function AdminUserOrders() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { i18n } = useTranslation();
  const { formatPrice } = useCurrency();
  const isRTL = i18n.language === "ar";

  const [usersWithOrders, setUsersWithOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);

  useEffect(() => {
    if (status === "loading") return;
    if (status === "unauthenticated" || !session) {
      router.push("/login");
    } else if (!session.user.isAdmin) {
      router.push("/unauthorized");
    }
  }, [status, session, router]);

  const fetchUsersWithOrders = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/admin/users-with-orders");
      if (!response.ok) throw new Error(isRTL ? "فشل في تحميل طلبات المستخدمين" : "Failed to fetch users with orders");
      const data = await response.json();
      setUsersWithOrders(data.users || []);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  }, [isRTL]);

  useEffect(() => {
    if (session?.user?.isAdmin) fetchUsersWithOrders();
  }, [session, fetchUsersWithOrders]);

  const filteredUsers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return usersWithOrders;
    return usersWithOrders.filter(
      (u) =>
        (u.name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q)
    );
  }, [usersWithOrders, searchTerm]);

  const statusLabels = {
    pending: isRTL ? "قيد الانتظار" : "Pending",
    processing: isRTL ? "قيد التجهيز" : "Processing",
    shipped: isRTL ? "تم الشحن" : "Shipped",
    delivered: isRTL ? "تم التوصيل" : "Delivered",
    cancelled: isRTL ? "ملغي" : "Cancelled",
  };

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <AdminPageHeader
          icon={Users}
          title={isRTL ? "طلبات المستخدمين" : "User Orders"}
          subtitle={isRTL ? "عرض جميع العملاء وطلباتهم وإجمالي الإنفاق" : "View all customers, their orders, and total spending"}
          action={
            <button onClick={fetchUsersWithOrders} className="btn btn-sm bg-emerald-600 hover:bg-emerald-700 text-white border-0 gap-2">
              <RefreshCw className="w-4 h-4" />
              {isRTL ? "تحديث" : "Refresh"}
            </button>
          }
        />

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 mb-6">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={isRTL ? "ابحث باسم العميل أو البريد الإلكتروني..." : "Search by customer name or email..."}
              className="input input-bordered w-full ps-10"
            />
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-gray-200">
            <span className="loading loading-spinner loading-lg text-emerald-600" />
            <p className="mt-3 text-gray-600">{isRTL ? "جاري تحميل البيانات..." : "Loading data..."}</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-gray-200">
            <ShoppingCart className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-600">{isRTL ? "لا يوجد مستخدمون مطابقون" : "No matching users found"}</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-x-auto">
            <table className="table w-full">
              <thead>
                <tr>
                  <th>{isRTL ? "العميل" : "Customer"}</th>
                  <th>{isRTL ? "البريد الإلكتروني" : "Email"}</th>
                  <th>{isRTL ? "عدد الطلبات" : "Orders"}</th>
                  <th>{isRTL ? "إجمالي الإنفاق" : "Total Spent"}</th>
                  <th>{isRTL ? "الإجراء" : "Action"}</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => {
                  const orders = user.orders || [];
                  const totalSpent = orders.reduce((sum, o) => sum + (o.finalTotal || o.totalPrice || 0), 0);
                  return (
                    <tr key={user._id}>
                      <td className="font-semibold">{user.name || (isRTL ? "مستخدم" : "User")}</td>
                      <td className="text-gray-600">{user.email}</td>
                      <td>
                        <span className="badge badge-ghost font-semibold">{orders.length}</span>
                      </td>
                      <td className="font-bold text-emerald-700">{formatPrice(totalSpent)}</td>
                      <td>
                        <button onClick={() => setSelectedUser(user)} className="btn btn-xs btn-outline gap-1">
                          <Eye className="w-3.5 h-3.5" />
                          {isRTL ? "التفاصيل" : "Details"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {selectedUser && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6">
              <div className="flex items-center justify-between mb-4 border-b pb-3">
                <div>
                  <h2 className="text-xl font-bold">{selectedUser.name}</h2>
                  <p className="text-sm text-gray-500">{selectedUser.email}</p>
                </div>
                <button onClick={() => setSelectedUser(null)} className="btn btn-sm btn-ghost btn-circle">
                  <X className="w-5 h-5" />
                </button>
              </div>
              {(selectedUser.orders || []).length === 0 ? (
                <p className="text-center text-gray-500 py-8">{isRTL ? "لا توجد طلبات لهذا العميل" : "No orders for this customer"}</p>
              ) : (
                <div className="space-y-3">
                  {selectedUser.orders.map((order) => (
                    <div key={order._id} className="border border-gray-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-bold flex items-center gap-2">
                          <Package className="w-4 h-4 text-emerald-600" />
                          #{order._id.slice(-6).toUpperCase()}
                        </p>
                        <p className="text-xs text-gray-500">
                          {new Date(order.createdAt).toLocaleDateString(isRTL ? "ar-EG" : "en-US")}
                        </p>
                      </div>
                      <span className="badge badge-outline">{statusLabels[order.status] || order.status}</span>
                      <span className="font-bold text-emerald-700">{formatPrice(order.finalTotal || order.totalPrice || 0)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
