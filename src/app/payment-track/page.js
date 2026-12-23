"use client";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import axios from "axios";
import { toast } from "react-toastify";
import { useTranslation } from "react-i18next";
import { useCurrency } from "../../../components/CurrencyContext";
import { translateColor } from "../../../lib/colorLabels";

export default function PaymentTrackPage() {
  const { data: session } = useSession();
  const { i18n } = useTranslation();
  const { formatPrice } = useCurrency();
  const isRTL = i18n.language === "ar";
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchPaymentTrackingData = async () => {
      try {
        const { data } = await axios.get("/api/payment/track");
        setOrders(Array.isArray(data) ? data : []);
      } catch (err) {
        const msg = isRTL ? "فشل في تحميل بيانات تتبع المدفوعات. حاول مرة أخرى." : "Failed to fetch payment tracking data. Please try again.";
        setError(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    };
    if (session) fetchPaymentTrackingData();
    else setLoading(false);
  }, [session, isRTL]);

  const statusMap = {
    pending: isRTL ? "قيد الانتظار" : "Pending",
    processing: isRTL ? "قيد التجهيز" : "Processing",
    shipped: isRTL ? "تم الشحن" : "Shipped",
    delivered: isRTL ? "تم التوصيل" : "Delivered",
    cancelled: isRTL ? "ملغي" : "Cancelled",
  };

  if (!session) {
    return (
      <div dir={isRTL ? "rtl" : "ltr"} className="max-w-4xl mx-auto px-4 py-16 text-center">
        <p className="text-lg text-gray-700">{isRTL ? "يرجى تسجيل الدخول لعرض تتبع المدفوعات." : "Please sign in to view your payment tracking."}</p>
      </div>
    );
  }

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">{isRTL ? "تتبع المدفوعات" : "Payment Tracking"}</h1>

      {loading ? (
        <div className="text-center py-12">
          <p className="text-xl">{isRTL ? "جاري تحميل بيانات المدفوعات..." : "Loading your payment tracking data..."}</p>
        </div>
      ) : error ? (
        <div className="text-center py-12">
          <p className="text-xl text-red-500">{error}</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-xl mb-4 text-gray-600">{isRTL ? "لا توجد مدفوعات مسجلة حالياً." : "No payment tracking data found."}</p>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => (
            <div key={order._id} className="card bg-base-100 shadow-lg p-6">
              <h2 className="text-xl font-semibold mb-4">
                {isRTL ? "رقم الطلب:" : "Order ID:"} {order._id}
              </h2>
              <p className="text-gray-600">
                {isRTL ? "الحالة:" : "Status:"}{" "}
                <span className="font-semibold">{statusMap[order.status] || order.status}</span>
              </p>
              <p className="text-gray-600">
                {isRTL ? "الإجمالي:" : "Total:"}{" "}
                <span className="font-semibold">{formatPrice(order.finalTotal || order.totalPrice || 0)}</span>
              </p>
              <p className="text-gray-600">
                {isRTL ? "التاريخ:" : "Date:"}{" "}
                <span className="font-semibold">
                  {new Date(order.createdAt).toLocaleDateString(isRTL ? "ar-EG" : "en-US")}
                </span>
              </p>
              <div className="mt-4">
                <h3 className="text-lg font-semibold mb-2">{isRTL ? "المنتجات" : "Items"}</h3>
                <div className="space-y-4">
                  {(order.items || []).map((item) => (
                    <div key={item._id} className="flex items-center gap-4 border-b pb-4">
                      <div className="relative w-16 h-16 shrink-0">
                        {item.product?.images?.[0] ? (
                          <img loading="lazy" src={item.product.images[0]} alt={item.product.name || "Product"} className="w-16 h-16 object-cover rounded-lg" />
                        ) : (
                          <div className="bg-gray-200 flex items-center justify-center h-full rounded-lg">
                            <span className="text-xs text-gray-500">{isRTL ? "بدون صورة" : "No Image"}</span>
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">{(isRTL && item.product?.nameAr) || item.product?.name || (isRTL ? "منتج" : "Product")}</p>
                        <p className="text-sm text-gray-600">
                          {item.size} / {translateColor(item.color, isRTL)}
                        </p>
                        <p className="text-sm">
                          {item.quantity} × {formatPrice(item.product?.price || 0)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
