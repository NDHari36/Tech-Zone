import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Database,
  RefreshCw,
  Server,
  Shield,
} from "lucide-react";
import operationsApi from "../../api/operationsApi";

const PAGE_SIZE = 20;

const ACTION_LABELS = {
  "product.create": "Tạo sản phẩm",
  "product.update": "Cập nhật sản phẩm",
  "product.archive": "Ngừng kinh doanh sản phẩm",
  "product.image_upload": "Tải ảnh sản phẩm",
  "product.image_delete": "Xóa ảnh sản phẩm",
  "product.image_set_primary": "Đổi ảnh đại diện",
  "user.create": "Tạo người dùng",
  "user.update": "Cập nhật người dùng",
  "user.delete": "Xóa người dùng",
  "staff_product_permission.update": "Cập nhật quyền sản phẩm nhân viên",
  "order.status_update": "Cập nhật trạng thái đơn hàng",
  "stock_receipt.create": "Tạo phiếu nhập",
  "stock_receipt.update": "Cập nhật phiếu nhập",
  "stock_receipt.complete": "Hoàn thành phiếu nhập",
  "stock_receipt.cancel": "Hủy phiếu nhập",
  "review.visibility_update": "Ẩn/hiện đánh giá",
};

const ENTITY_LABELS = {
  product: "Sản phẩm",
  product_image: "Ảnh sản phẩm",
  user: "Người dùng",
  staff_product_permission: "Quyền nhân viên",
  order: "Đơn hàng",
  stock_receipt: "Phiếu nhập",
  review: "Đánh giá",
};

const formatBytes = (value) => {
  if (!Number.isFinite(Number(value))) return "—";
  const megabytes = Number(value) / (1024 * 1024);
  return `${megabytes.toFixed(1)} MB`;
};

const getChangedFields = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string") return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const Operations = () => {
  const [overview, setOverview] = useState(null);
  const [entries, setEntries] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [entityType, setEntityType] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const loadData = useCallback(
    async (signal, isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");

      try {
        const [overviewResponse, auditResponse] = await Promise.all([
          operationsApi.getOverview(signal),
          operationsApi.getAuditLogs(
            { page, limit: PAGE_SIZE, entityType },
            signal,
          ),
        ]);
        setOverview(overviewResponse.result);
        const auditResult = auditResponse.result || {};
        setEntries(Array.isArray(auditResult.entries) ? auditResult.entries : []);
        setTotal(Number(auditResult.total) || 0);
        const pages = Math.ceil((Number(auditResult.total) || 0) / PAGE_SIZE);
        if (page > Math.max(1, pages)) setPage(Math.max(1, pages));
      } catch (requestError) {
        if (requestError.code !== "ERR_CANCELED") {
          setError(
            requestError.response?.data?.message ||
              "Không thể tải dữ liệu vận hành.",
          );
        }
      } finally {
        if (!signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [page, entityType],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadData(controller.signal);
    return () => controller.abort();
  }, [loadData]);

  const refresh = () => {
    const controller = new AbortController();
    loadData(controller.signal, true).finally(() => controller.abort());
  };

  const metricCards = overview
    ? [
        {
          label: "Backend",
          value: "Đang hoạt động",
          detail: `Node ${overview.nodeVersion}`,
          icon: Server,
          healthy: true,
        },
        {
          label: "Database",
          value: overview.database?.status === "connected" ? "Đã kết nối" : "Lỗi",
          detail: `${overview.database?.responseTimeMs ?? 0} ms phản hồi`,
          icon: Database,
          healthy: overview.database?.status === "connected",
        },
        {
          label: "Thời gian chạy",
          value: `${Math.floor(overview.uptimeSeconds / 3600)} giờ ${Math.floor(
            (overview.uptimeSeconds % 3600) / 60,
          )} phút`,
          detail: `Từ ${new Date(overview.startedAt).toLocaleString("vi-VN")}`,
          icon: Clock3,
          healthy: true,
        },
        {
          label: "Yêu cầu HTTP",
          value: Number(overview.requests?.total || 0).toLocaleString("vi-VN"),
          detail: `${Number(overview.requests?.serverErrors || 0)} lỗi 5xx · trung bình ${overview.requests?.averageDurationMs || 0} ms`,
          icon: Activity,
          healthy: Number(overview.requests?.serverErrors || 0) === 0,
        },
      ]
    : [];

  return (
    <section className="min-h-full bg-gray-50 p-5 sm:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-black text-gray-900 sm:text-3xl">
              Vận hành & lịch sử quản trị
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Sức khỏe backend/database và lịch sử thao tác của admin, staff.
            </p>
          </div>
          <button
            type="button"
            onClick={refresh}
            disabled={refreshing || loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Làm mới
          </button>
        </div>

        {error && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertTriangle size={18} />
            {error}
          </div>
        )}

        {loading && !overview ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center text-gray-500">
            Đang tải trạng thái hệ thống...
          </div>
        ) : (
          <>
            <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {metricCards.map((metric) => {
                const Icon = metric.icon;
                return (
                  <article
                    key={metric.label}
                    className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-500">
                          {metric.label}
                        </p>
                        <p className="mt-2 text-lg font-bold text-gray-900">
                          {metric.value}
                        </p>
                      </div>
                      <span
                        className={`rounded-xl p-2 ${
                          metric.healthy
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        <Icon size={20} />
                      </span>
                    </div>
                    <p className="mt-3 text-xs text-gray-500">{metric.detail}</p>
                  </article>
                );
              })}
            </div>

            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
              <div className="flex flex-col gap-3 border-b border-gray-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="flex items-center gap-2 font-bold text-gray-900">
                    <Shield size={18} />
                    Lịch sử quản trị
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    Lưu người thao tác, đối tượng, thời gian và tên trường đã đổi;
                    không lưu giá trị payload nhạy cảm.
                  </p>
                </div>
                <select
                  value={entityType}
                  onChange={(event) => {
                    setEntityType(event.target.value);
                    setPage(1);
                  }}
                  aria-label="Lọc lịch sử theo đối tượng"
                  className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Tất cả đối tượng</option>
                  {Object.entries(ENTITY_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              {entries.length === 0 ? (
                <div className="px-5 py-14 text-center text-sm text-gray-500">
                  {loading
                    ? "Đang tải lịch sử..."
                    : "Chưa có thao tác mới kể từ khi bật lịch sử. Các thao tác trước đó không được ghi hồi tố."}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Thời gian</th>
                        <th className="px-5 py-3 font-semibold">Người thao tác</th>
                        <th className="px-5 py-3 font-semibold">Hoạt động</th>
                        <th className="px-5 py-3 font-semibold">Đối tượng</th>
                        <th className="px-5 py-3 font-semibold">Trường thay đổi</th>
                        <th className="px-5 py-3 font-semibold">Request ID</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {entries.map((entry) => (
                        <tr key={entry.id} className="align-top">
                          <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                            {new Date(entry.created_at).toLocaleString("vi-VN")}
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-semibold text-gray-900">
                              {entry.actor_name}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                              {Number(entry.actor_role_id) === 1
                                ? "Admin"
                                : "Staff"}{" "}
                              · ID {entry.actor_id ?? "đã xóa"}
                            </p>
                          </td>
                          <td className="px-5 py-4 font-medium text-gray-800">
                            {ACTION_LABELS[entry.action] || entry.action}
                          </td>
                          <td className="px-5 py-4 text-gray-600">
                            {ENTITY_LABELS[entry.entity_type] ||
                              entry.entity_type}
                            {entry.entity_id ? ` #${entry.entity_id}` : ""}
                          </td>
                          <td className="max-w-64 px-5 py-4 text-gray-600">
                            {getChangedFields(entry.changed_fields).join(", ") ||
                              "—"}
                          </td>
                          <td className="px-5 py-4 font-mono text-[11px] text-gray-500">
                            {entry.request_id || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-gray-100 px-5 py-4">
                <span className="text-sm text-gray-500">
                  {total.toLocaleString("vi-VN")} bản ghi · trang{" "}
                  {totalPages ? page : 0}/{totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    disabled={page <= 1 || loading}
                    aria-label="Lịch sử trang trước"
                    className="rounded-lg border border-gray-200 p-2 text-gray-600 disabled:opacity-40"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPage((current) =>
                        totalPages ? Math.min(totalPages, current + 1) : current,
                      )
                    }
                    disabled={page >= totalPages || loading}
                    aria-label="Lịch sử trang sau"
                    className="rounded-lg border border-gray-200 p-2 text-gray-600 disabled:opacity-40"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            </div>

            {overview && (
              <p className="mt-3 text-xs text-gray-400">
                Bộ nhớ tiến trình: heap {formatBytes(overview.memory?.heapUsedBytes)} /{" "}
                {formatBytes(overview.memory?.heapTotalBytes)} · RSS{" "}
                {formatBytes(overview.memory?.rssBytes)} · môi trường{" "}
                {overview.environment}
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
};

export default Operations;
