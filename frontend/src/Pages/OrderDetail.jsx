import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import orderApi from "../api/orderApi";
import productApi from "../api/productApi";
import {
  Package,
  Ticket,
  ArrowLeft,
  Loader2,
  Star,
  X,
  MapPin,
  Phone,
  User,
  Receipt,
  CheckCircle2,
  Clock,
  Truck,
  XCircle,
  AlertCircle,
} from "lucide-react";

const formatVND = (value) => {
  try {
    return new Intl.NumberFormat("vi-VN").format(Number(value)) + " đ";
  } catch {
    return value + " đ";
  }
};

function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [openReview, setOpenReview] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: "" });
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const navigate = useNavigate();

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    try {
      const data = await orderApi.getOrderDetail(id);
      const rawOrder = data.result || data;

      if (rawOrder) {
        rawOrder.items = (rawOrder.items || rawOrder.orderItems || []).map(
          (it) => ({
            ...it,
            hasReviewed: !!(it.hasReviewed || it.has_reviewed),
          }),
        );
      }
      console.log("Chi tiết đơn hàng đã tải:", rawOrder);
      setOrder(rawOrder);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Không thể tải chi tiết đơn hàng",
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) fetchDetail();
  }, [id, fetchDetail]);

  const handleCancelOrder = async () => {
    if (!window.confirm("Bạn có chắc chắn muốn hủy đơn hàng này?")) return;
    setCancelling(true);
    try {
      await orderApi.cancelOrder(id);
      toast.success("Hủy đơn hàng thành công!");
      await fetchDetail();
    } catch (err) {
      toast.error(err.response?.data?.message || "Không thể hủy đơn hàng.");
    } finally {
      setCancelling(false);
    }
  };

  const handleOpenReview = (item) => {
    if (!item) return;
    setSelectedProduct({
      productId:
        item.productId ||
        item.product_id ||
        item.variantId ||
        item.variant_id ||
        item.id,
      orderId: order.id || id,
      productName: item.productName || item.name || "Sản phẩm",
      image: item.productImage || item.image_url || item.image || null,
    });
    setReviewForm({ rating: 5, comment: "" });
    setOpenReview(true);
  };

  const getStatusConfig = (status) => {
    switch (status?.toLowerCase()) {
      case "pending":
        return {
          text: "Chờ xử lý",
          color: "text-amber-700 bg-amber-50 border-amber-200",
          icon: Clock,
        };
      case "processing":
        return {
          text: "Đang chuẩn bị hàng",
          color: "text-blue-700 bg-blue-50 border-blue-200",
          icon: Package,
        };
      case "shipping":
      case "shipped":
        return {
          text: "Đang giao hàng",
          color: "text-indigo-700 bg-indigo-50 border-indigo-200",
          icon: Truck,
        };
      case "delivered":
      case "completed":
        return {
          text: "Đã giao thành công",
          color: "text-emerald-700 bg-emerald-50 border-emerald-200",
          icon: CheckCircle2,
        };
      case "cancelled":
        return {
          text: "Đã hủy",
          color: "text-red-700 bg-red-50 border-red-200",
          icon: XCircle,
        };
      default:
        return {
          text: status || "—",
          color: "text-gray-700 bg-gray-50 border-gray-200",
          icon: Package,
        };
    }
  };

  if (loading)
    return (
      <main className="min-h-screen bg-[#f7f7f8] flex flex-col items-center justify-center pt-24 pb-20">
        <Loader2 className="h-9 w-9 text-gray-500 animate-spin mb-4" />
        <p className="text-sm text-gray-500">Đang tải chi tiết đơn hàng...</p>
      </main>
    );

  if (error)
    return (
      <main className="min-h-screen bg-gray-50 flex flex-col items-center justify-center pt-24 pb-20 px-6 text-center">
        <AlertCircle className="h-16 w-16 text-red-500 mb-4" />
        <h2 className="text-xl font-semibold text-gray-800 mb-2">
          Đã xảy ra lỗi
        </h2>
        <p className="text-gray-600 font-medium mb-6 max-w-md">{error}</p>
        <button
          onClick={() => navigate(-1)}
          className="px-5 py-2.5 bg-gray-800 text-white text-sm font-medium rounded-lg flex items-center gap-2 hover:bg-gray-700 transition-colors"
        >
          <ArrowLeft size={18} /> Quay lại
        </button>
      </main>
    );

  if (!order)
    return (
      <main className="min-h-screen bg-gray-50 flex flex-col items-center justify-center pt-24 pb-20">
        <Package className="h-16 w-16 text-gray-300 mb-4" />
        <p className="text-gray-500 font-bold uppercase tracking-widest text-lg">
          Không tìm thấy đơn hàng
        </p>
        <button
          onClick={() => navigate(-1)}
          className="mt-6 px-6 py-3 bg-gray-900 text-white font-black rounded-xl uppercase flex items-center gap-2 hover:bg-black transition-transform active:scale-95 shadow-[4px_4px_0px_0px_rgba(17,24,39,1)]"
        >
          <ArrowLeft size={18} /> Quay lại danh sách
        </button>
      </main>
    );

  const rawStatus = (order.status || order.orderStatus || "").toLowerCase();
  const currentStatus =
    rawStatus === "shipped"
      ? "shipping"
      : rawStatus === "delivered"
        ? "completed"
        : rawStatus;
  const statusConfig = getStatusConfig(currentStatus);
  const StatusIcon = statusConfig.icon;
  const orderItems = order.items || order.orderItems || [];
  const progressSteps = [
    { status: "pending", label: "Đã đặt hàng", icon: Receipt },
    { status: "processing", label: "Đang chuẩn bị", icon: Package },
    { status: "shipping", label: "Đang giao", icon: Truck },
    { status: "completed", label: "Đã hoàn tất", icon: CheckCircle2 },
  ];
  const currentStep = progressSteps.findIndex(
    (step) => step.status === currentStatus,
  );

  return (
    <main className="min-h-screen bg-[#f7f7f8] pb-16 pt-24 text-gray-800">
      <Toaster
        position="top-center"
        reverseOrder={false}
        gutter={12}
        containerStyle={{ top: 80, right: 20 }}
        toastOptions={{
          style: {
            border: "1px solid #e5e7eb",
            borderRadius: "10px",
            fontSize: "14px",
            color: "#374151",
            boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
          },
        }}
      />
      <style>{`
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes scaleIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
        .animate-fadeInUp { animation: fadeInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-scaleIn { animation: scaleIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      `}</style>

      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="mb-6 animate-fadeInUp">
          <button
            onClick={() => navigate(-1)}
            className="text-sm font-medium text-gray-500 hover:text-gray-800 transition-colors flex items-center gap-2 bg-white py-2 px-3 rounded-lg border border-gray-200 w-fit"
          >
            <ArrowLeft size={16} strokeWidth={3} /> Quay lại danh sách
          </button>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {/* Header */}
          <div className="p-5 sm:p-6 border-b border-gray-100 bg-gray-50/70 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div>
              <div className="text-xs font-medium text-gray-500 mb-2 flex items-center gap-2">
                {" "}
                <Receipt size={14} /> Chi tiết đơn hàng
              </div>
              <div className="font-semibold text-2xl sm:text-3xl text-gray-800 mb-2 tracking-tight">
                {" "}
                {order.code || `#${order.id || order.orderId}`}
              </div>
              <div className="text-sm text-gray-500 flex items-center gap-2">
                {" "}
                <Clock size={14} />
                Ngày đặt: {new Date(order.created_at).toLocaleString("vi-VN")}
              </div>
            </div>
            <div className="flex flex-col items-start md:items-end gap-2">
              <div className="text-xs font-medium text-gray-500">
                {" "}
                Trạng thái hiện tại
              </div>
              <div
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs font-medium ${statusConfig.color}`}
              >
                <StatusIcon size={18} strokeWidth={2.5} />
                {statusConfig.text}
              </div>
            </div>
          </div>
          <section className="border-b border-gray-100 p-5 sm:p-6">
            <h2 className="mb-4 text-sm font-semibold text-gray-800">
              Tiến trình đơn hàng
            </h2>
            {currentStatus === "cancelled" ? (
              <div className="flex items-center gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
                <XCircle size={20} />
                Đơn hàng đã bị hủy.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {progressSteps.map((step, index) => {
                  const StepIcon = index < currentStep ? CheckCircle2 : step.icon;
                  const isCurrentStep = index === currentStep;
                  const isComplete = index < currentStep;
                  return (
                    <div
                      key={step.status}
                      className={`rounded-xl border p-3 ${
                        isCurrentStep
                          ? "border-gray-900 bg-gray-900 text-white"
                          : isComplete
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border-gray-200 bg-gray-50 text-gray-500"
                      }`}
                    >
                      <div className="mb-2 flex items-center gap-2">
                        <StepIcon size={18} />
                        <span className="text-xs font-semibold">
                          {step.label}
                        </span>
                      </div>
                      <p className="text-[11px] opacity-80">
                        {isCurrentStep
                          ? "Trạng thái hiện tại"
                          : isComplete
                            ? "Đã hoàn thành"
                            : "Đang chờ"}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
          {/* Products List */}
          <div className="p-6 sm:p-8">
            <h3 className="font-semibold text-lg text-gray-800 mb-5 flex items-center gap-2 border-b border-gray-100 pb-4">
              {" "}
              <Package className="text-gray-900" />
              Sản phẩm đã mua ({orderItems.length})
            </h3>

            <div className="space-y-4">
              {orderItems.map((it, idx) => (
                <div
                  key={idx}
                  className="flex flex-col sm:flex-row gap-4 p-4 bg-white rounded-lg border border-gray-200 hover:border-gray-300 transition-colors"
                >
                  <div className="w-20 h-20 bg-gray-50 border border-gray-200 rounded-lg flex items-center justify-center overflow-hidden flex-shrink-0 relative">
                    {it.productImage || it.image_url || it.image ? (
                      <img
                        src={it.productImage || it.image_url || it.image}
                        className="w-full h-full object-cover"
                        alt={it.productName}
                      />
                    ) : (
                      <Package size={32} className="text-gray-300" />
                    )}
                    <div className="absolute top-0 left-0 bg-gray-900 text-white text-[10px] font-black px-2 py-1 rounded-br-lg">
                      x{it.quantity}
                    </div>
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-center">
                    {it.productId ? (
                      <Link
                        to={`/product/detail/${it.productId}`}
                        className="mb-1 line-clamp-2 text-sm font-semibold leading-relaxed text-gray-800 hover:text-blue-700 hover:underline"
                      >
                        {it.productName}
                      </Link>
                    ) : (
                      <div className="mb-1 line-clamp-2 text-sm font-semibold leading-relaxed text-gray-800">
                        {it.productName}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
                      <span>
                        Số lượng:{" "}
                        <strong className="font-semibold text-gray-800">
                          {it.quantity}
                        </strong>
                      </span>
                      <span>
                        Phiên bản:{" "}
                        <strong className="font-semibold text-gray-800">
                          {it.sku || "Mặc định"}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-row sm:flex-col justify-between sm:justify-center items-center sm:items-end gap-3 mt-2 sm:mt-0 pt-4 sm:pt-0 border-t-2 border-gray-100 sm:border-0">
                    <div className="text-right">
                      <div className="text-sm text-gray-500">
                        Đơn giá: {formatVND(it.price)}
                      </div>
                      <div className="font-semibold text-base text-gray-800">
                        Thành tiền:{" "}
                        {formatVND(
                          it.line_total ??
                            Number(it.price || 0) * Number(it.quantity || 0),
                        )}
                      </div>
                    </div>
                    {(order.status?.toLowerCase() === "completed" ||
                      order.status?.toLowerCase() === "delivered") &&
                      !it.hasReviewed && (
                        <button
                          onClick={() => handleOpenReview(it)}
                          className="px-4 py-2  text-xs font-bold  text-amber-700  bg-amber-50  border border-amber-200  rounded-lg  flex items-center gap-1  transition-all duration-200  hover:bg-amber-100  hover:border-amber-300  hover:text-amber-800  focus:outline-none  focus:ring-4  focus:ring-amber-200  active:scale-95"
                        >
                          <Star
                            size={14}
                            className="fill-current text-amber-500"
                          />
                          Đánh giá
                        </button>
                      )}
                    {(order.status?.toLowerCase() === "completed" ||
                      order.status?.toLowerCase() === "delivered") &&
                      it.hasReviewed && (
                        <span className="px-3 py-1.5 text-xs font-bold text-gray-400 bg-gray-100 rounded-lg flex items-center gap-1">
                          <CheckCircle2 size={14} /> Đã đánh giá
                        </span>
                      )}
                  </div>
                </div>
              ))}
            </div>
          </div>
          {/* Customer & Payment Info Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-0 border-t-2 border-gray-100">
            {/* Delivery Info */}
            <div className="p-5 sm:p-6 border-b md:border-b-0 md:border-r border-gray-100 bg-[#fafafa]">
              {" "}
              <h3 className="font-semibold text-base text-gray-800 mb-5 flex items-center gap-2">
                {" "}
                <MapPin className="text-gray-900" size={20} />
                Thông tin nhận hàng
              </h3>
              {order.receiver_name ||
              order.ship_line1 ||
              order.customer_note ? (
                <div className="space-y-4">
                  <div className="flex items-start gap-3 bg-white p-4 rounded-lg border border-gray-200">
                    <div className="bg-gray-100 p-2 rounded-lg text-gray-600 mt-0.5">
                      <User size={16} />
                    </div>
                    <div>
                      <div className="text-xs font-medium text-gray-500 mb-1">
                        Người nhận
                      </div>
                      <div className="font-medium text-gray-800 text-sm">
                        {order.receiver_name}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 bg-white p-4 rounded-lg border border-gray-200">
                    <div className="bg-gray-100 p-2 rounded-lg text-gray-600 mt-0.5">
                      <Phone size={16} />
                    </div>
                    <div>
                      <div className="text-xs font-medium text-gray-500 mb-1">
                        Số điện thoại
                      </div>
                      <div className="font-medium text-gray-800 text-sm">
                        {order.receiver_phone}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 bg-white p-4 rounded-lg border border-gray-200">
                    <div className="bg-gray-100 p-2 rounded-lg text-gray-600 mt-0.5">
                      <MapPin size={16} />
                    </div>
                    <div>
                      <div className="text-xs font-medium text-gray-500 mb-1">
                        Địa chỉ giao hàng
                      </div>
                      <div className="font-bold text-gray-700 leading-relaxed text-sm">
                        {order.ship_line1}
                        {order.ship_ward && `, ${order.ship_ward}`}
                        {order.ship_district && `, ${order.ship_district}`}
                        {order.ship_city && `, ${order.ship_city}`}
                      </div>
                    </div>
                  </div>
                  {order.customer_note && (
                    <div className="rounded-lg border border-amber-100 bg-amber-50 p-4">
                      <div className="mb-1 text-xs font-medium text-amber-800">
                        Ghi chú giao hàng
                      </div>
                      <p className="whitespace-pre-wrap text-sm text-gray-700">
                        {order.customer_note}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-white p-6 rounded-xl border-2 border-gray-100 border-dashed flex flex-col items-center text-center justify-center h-full min-h-[160px]">
                  <MapPin className="text-gray-300 mb-2" size={24} />
                  <p className="text-gray-500 font-bold">
                    Không có thông tin địa chỉ
                  </p>
                </div>
              )}
            </div>

            {/* Payment Summary */}
            <div className="p-5 sm:p-6 bg-[#fafafa]">
              <h3 className="font-semibold text-base text-gray-800 mb-5 flex items-center gap-2">
                <Receipt className="text-gray-900" size={20} />
                Chi tiết thanh toán
              </h3>

              <div className="bg-white p-5 sm:p-6 rounded-lg border border-gray-200 space-y-4">
                <div className="flex justify-between items-center text-gray-600 text-sm">
                  <span>Tổng tiền hàng</span>
                  <span className="text-gray-900">
                    {formatVND(order.subtotal || 0)}
                  </span>
                </div>

                <div className="flex justify-between items-center text-gray-600 text-sm">
                  <span>Phí vận chuyển</span>
                  <span className="text-gray-900">
                    {formatVND(order.shipping_fee || 0)}
                  </span>
                </div>

                {Number(order.discount_total) > 0 && (
                  <div className="flex justify-between items-center text-green-700 font-medium text-sm bg-green-50 p-3 rounded-lg border border-green-100">
                    <span className="flex items-center gap-1.5 uppercase tracking-wide">
                      <Ticket size={16} /> Giảm giá
                      {order.coupon_code && (
                        <span className="rounded bg-emerald-200 px-1.5 py-0.5 text-xs text-emerald-800">
                          {order.coupon_code}
                        </span>
                      )}
                    </span>
                    <span>-{formatVND(order.discount_total)}</span>
                  </div>
                )}

                <div className="flex justify-between items-center text-gray-600 text-sm">
                  <span>Trạng thái thanh toán</span>
                  <span
                    className={
                      order.paid_at
                        ? "font-medium text-emerald-700"
                        : "font-medium text-amber-700"
                    }
                  >
                    {order.paid_at
                      ? "Đã thanh toán"
                      : "Chưa ghi nhận thanh toán"}
                  </span>
                </div>

                <div className="border-t border-gray-100 pt-4 mt-2 flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm text-gray-700">
                      Tổng thanh toán
                    </span>
                    <span className="font-semibold text-xl sm:text-2xl text-gray-900">
                      {formatVND(order.total || order.total_amount || 0)}
                    </span>
                  </div>
                  <div className="text-right text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">
                    (Đã bao gồm VAT nếu có)
                  </div>
                  {order.paid_at && (
                    <div className="mt-2 text-right text-xs text-emerald-700">
                      Đã thanh toán lúc{" "}
                      {new Date(order.paid_at).toLocaleString("vi-VN")}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
          {/* Action Footer for Pending Orders */}
          {order.status === "pending" && (
            <div className="p-5 sm:p-6 bg-white border-t border-gray-100 flex flex-col md:flex-row items-center justify-between gap-4">
              <p className="text-sm font-bold text-gray-500 flex items-center gap-2">
                <AlertCircle size={16} className="text-amber-500" />
                Đơn hàng đang chờ xác nhận. Bạn có thể hủy nếu đổi ý.
              </p>
              <button
                onClick={handleCancelOrder}
                disabled={cancelling}
                className="w-full md:w-auto px-5 py-2.5 bg-white border border-red-200 text-red-600 text-sm font-medium rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2"
              >
                {cancelling ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <XCircle size={18} />
                )}
                {cancelling ? "Đang xử lý..." : "Hủy đơn hàng"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Review Modal */}
      {openReview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
          style={{ animationDuration: "0.2s" }}
        >
          <div className="bg-white rounded-xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-800">
                Đánh giá sản phẩm
              </h2>
              <button
                onClick={() => setOpenReview(false)}
                className="p-2 text-gray-400 hover:text-gray-900 hover:bg-gray-200 rounded-full transition-colors"
              >
                <X size={20} strokeWidth={3} />
              </button>
            </div>

            <div className="p-6">
              {selectedProduct && (
                <div className="flex items-center gap-4 mb-6 p-4 bg-gray-50 rounded-xl border border-gray-200">
                  {selectedProduct.image ? (
                    <img
                      src={selectedProduct.image}
                      alt={selectedProduct.productName}
                      className="w-16 h-16 object-cover rounded-lg border border-gray-200 bg-white"
                    />
                  ) : (
                    <div className="w-16 h-16 bg-white rounded-lg border border-gray-200 flex items-center justify-center">
                      <Package size={24} className="text-gray-300" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-gray-900 line-clamp-2">
                      {selectedProduct.productName}
                    </p>
                  </div>
                </div>
              )}

              <div className="mb-6 flex flex-col items-center">
                <p className="text-sm font-medium text-gray-700 mb-3">
                  Chất lượng sản phẩm
                </p>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() =>
                        setReviewForm((p) => ({ ...p, rating: star }))
                      }
                      className="transition-transform hover:scale-110 focus:outline-none"
                    >
                      <Star
                        size={32}
                        strokeWidth={1.5}
                        className={`${
                          reviewForm.rating >= star
                            ? "fill-yellow-400 text-yellow-400"
                            : "fill-transparent text-gray-300"
                        } transition-colors duration-200`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 mb-6">
                <label className="text-sm font-bold text-gray-500 uppercase">
                  Nhận xét của bạn
                </label>
                <textarea
                  className="w-full p-3 border border-gray-200 rounded-lg bg-gray-50 text-sm text-gray-800 outline-none focus:border-gray-400 focus:bg-white transition-colors resize-none"
                  rows={4}
                  placeholder="Hãy chia sẻ cảm nhận của bạn về sản phẩm nhé..."
                  value={reviewForm.comment}
                  onChange={(e) =>
                    setReviewForm((p) => ({ ...p, comment: e.target.value }))
                  }
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setOpenReview(false)}
                  className="flex-1 py-2.5 text-sm font-medium text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Hủy
                </button>
                <button
                  disabled={isSubmittingReview}
                  onClick={async () => {
                    try {
                      setIsSubmittingReview(true);
                      if (!selectedProduct?.productId) {
                        toast.error("Lỗi: Không tìm thấy mã sản phẩm!");
                        return;
                      }
                      const payload = {
                        productId: Number(selectedProduct.productId),
                        orderId: Number(selectedProduct.orderId),
                        rating: Number(reviewForm.rating),
                        comment: reviewForm.comment,
                      };
                      await productApi.addReview(payload);
                      toast.success("Đánh giá sản phẩm thành công!");
                      setOpenReview(false);
                      setOrder((prevOrder) => {
                        if (!prevOrder) return prevOrder;
                        return {
                          ...prevOrder,
                          items: (
                            prevOrder.items ||
                            prevOrder.orderItems ||
                            []
                          ).map((item) => {
                            const itemId =
                              item.productId ||
                              item.product_id ||
                              item.variantId ||
                              item.variant_id ||
                              item.id;
                            if (
                              Number(itemId) ===
                              Number(selectedProduct.productId)
                            ) {
                              return { ...item, hasReviewed: true };
                            }
                            return item;
                          }),
                        };
                      });
                    } catch (error) {
                      console.error("Chi tiết lỗi:", error);
                      const msg =
                        error.response?.data?.message ||
                        "Có lỗi xảy ra khi gửi đánh giá";
                      toast.error("Lỗi: " + msg);
                    } finally {
                      setIsSubmittingReview(false);
                    }
                  }}
                  className="flex-1 py-2.5 text-sm font-medium text-white bg-gray-800 rounded-lg hover:bg-gray-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmittingReview && (
                    <Loader2 className="animate-spin" size={20} />
                  )}
                  Gửi đánh giá
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default OrderDetail;
