import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  LoaderCircle,
  Search,
  Star,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import reviewApi from "../../api/reviewApi";

const PAGE_SIZE = 10;

const ReviewManager = () => {
  const [reviews, setReviews] = useState([]);
  const [search, setSearch] = useState("");
  const [rating, setRating] = useState("all");
  const [visibility, setVisibility] = useState("all");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const totalPages = Math.ceil(total / PAGE_SIZE);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await reviewApi.getForManagement(
          { search, rating, visibility, page, limit: PAGE_SIZE },
          controller.signal,
        );
        const result = response.result || {};
        setReviews(Array.isArray(result.reviews) ? result.reviews : []);
        const resultTotal = Number(result.total) || 0;
        const resultPages = Math.ceil(resultTotal / PAGE_SIZE);
        setTotal(resultTotal);
        if (page > Math.max(1, resultPages)) {
          setPage(Math.max(1, resultPages));
        }
      } catch (error) {
        if (error.code !== "ERR_CANCELED") {
          toast.error(
            error.response?.data?.message || "Không thể tải danh sách đánh giá.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [search, rating, visibility, page, refresh]);

  const updateFilter = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };

  const toggleVisibility = async (review) => {
    const isVisible = Number(review.is_visible) !== 1;
    setUpdatingId(review.id);
    try {
      await reviewApi.setVisibility(review.id, isVisible);
      setRefresh((current) => current + 1);
      toast.success(isVisible ? "Đã hiện đánh giá." : "Đã ẩn đánh giá.");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Không thể cập nhật đánh giá.",
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <section className="min-h-full bg-gray-50 p-5 sm:p-8">
      <Toaster position="top-center" />
      <div className="mx-auto max-w-7xl">
        <div className="mb-6">
          <h1 className="text-2xl font-black text-gray-900 sm:text-3xl">
            Quản lý đánh giá
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Tìm kiếm, lọc và kiểm soát đánh giá hiển thị trên trang sản phẩm.
          </p>
        </div>

        <div className="mb-5 grid gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm md:grid-cols-[minmax(240px,1fr)_180px_180px]">
          <label className="relative block">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="search"
              value={search}
              onChange={updateFilter(setSearch)}
              placeholder="Tìm sản phẩm, người đánh giá, nội dung..."
              className="w-full rounded-xl border border-gray-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-gray-500"
            />
          </label>

          <select
            value={rating}
            onChange={updateFilter(setRating)}
            aria-label="Lọc theo số sao"
            className="rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-gray-500"
          >
            <option value="all">Tất cả số sao</option>
            {[5, 4, 3, 2, 1].map((value) => (
              <option key={value} value={value}>
                {value} sao
              </option>
            ))}
          </select>

          <select
            value={visibility}
            onChange={updateFilter(setVisibility)}
            aria-label="Lọc theo trạng thái hiển thị"
            className="rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-gray-500"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="visible">Đang hiển thị</option>
            <option value="hidden">Đang ẩn</option>
          </select>
        </div>

        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
            <p className="font-bold text-gray-900">
              {total.toLocaleString("vi-VN")} đánh giá
            </p>
            <span className="text-xs text-gray-500">
              Trang {totalPages ? page : 0}/{totalPages}
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-48 items-center justify-center gap-2 text-gray-500">
              <LoaderCircle size={20} className="animate-spin" />
              Đang tải đánh giá...
            </div>
          ) : reviews.length === 0 ? (
            <div className="py-16 text-center text-sm text-gray-500">
              Không tìm thấy đánh giá phù hợp.
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {reviews.map((review) => {
                const isVisible = Number(review.is_visible) === 1;
                return (
                  <article
                    key={review.id}
                    className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <h2 className="font-bold text-gray-900">
                          {review.product_name || "Sản phẩm"}
                        </h2>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            isVisible
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {isVisible ? "Đang hiển thị" : "Đang ẩn"}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-500">
                        <span>
                          {review.full_name ||
                            review.display_name ||
                            "Khách hàng"}
                        </span>
                        <span className="text-gray-300">•</span>
                        <span>
                          {review.created_at
                            ? new Date(review.created_at).toLocaleString(
                                "vi-VN",
                              )
                            : "Không rõ thời gian"}
                        </span>
                        {review.variant_bought && (
                          <>
                            <span className="text-gray-300">•</span>
                            <span>{review.variant_bought}</span>
                          </>
                        )}
                      </div>

                      <div
                        className="mt-2 flex items-center gap-1 text-amber-500"
                        aria-label={`${review.rating} trên 5 sao`}
                      >
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={15}
                            className={
                              star <= Number(review.rating)
                                ? "fill-current"
                                : "text-gray-300"
                            }
                          />
                        ))}
                        <span className="ml-1 text-xs font-semibold text-gray-600">
                          {review.rating}/5
                        </span>
                      </div>

                      <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">
                        {review.comment || "Không có nội dung."}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleVisibility(review)}
                      disabled={updatingId === review.id}
                      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                        isVisible
                          ? "border-red-200 text-red-700 hover:bg-red-50"
                          : "border-green-200 text-green-700 hover:bg-green-50"
                      }`}
                    >
                      {updatingId === review.id ? (
                        <LoaderCircle size={16} className="animate-spin" />
                      ) : isVisible ? (
                        <EyeOff size={16} />
                      ) : (
                        <Eye size={16} />
                      )}
                      {isVisible ? "Ẩn" : "Hiện"}
                    </button>
                  </article>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-gray-100 px-5 py-4">
            <span className="text-sm text-gray-500">
              {total > 0
                ? `Hiển thị ${(page - 1) * PAGE_SIZE + 1}–${Math.min(
                    page * PAGE_SIZE,
                    total,
                  )} / ${total}`
                : "Không có kết quả"}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1 || loading}
                aria-label="Trang trước"
                className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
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
                aria-label="Trang sau"
                className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ReviewManager;
