import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { ShieldCheck } from "lucide-react";
import productApi from "../../api/productApi";
import userApi from "../../api/userApi";

const StaffProductPermissions = () => {
  const [staff, setStaff] = useState([]);
  const [products, setProducts] = useState([]);
  const [staffId, setStaffId] = useState("");
  const [selectedProductIds, setSelectedProductIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [permissionsLoading, setPermissionsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [userResponse, productResponse] = await Promise.all([
          userApi.getAll(),
          productApi.getAll({ page: 1, limit: 10000 }),
        ]);
        if (!active) return;
        const users = userResponse.result?.content || userResponse.result || [];
        const activeStaff = users.filter(
          (user) => Number(user.role_id) === 3 && Number(user.is_active) === 1,
        );
        setStaff(activeStaff);
        setProducts(
          productResponse.result?.content ||
            productResponse.result ||
            productResponse.data ||
            [],
        );
        setStaffId(String(activeStaff[0]?.id || ""));
        setError("");
      } catch (requestError) {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              "Không thể tải dữ liệu phân quyền.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!staffId) {
      setSelectedProductIds([]);
      setPermissionsLoading(false);
      return () => {
        active = false;
      };
    }
    setPermissionsLoading(true);
    userApi
      .getStaffProductPermissions(staffId)
      .then((response) => {
        if (active) {
          setSelectedProductIds((response.result || []).map(Number));
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              "Không thể tải phân quyền nhân viên.",
          );
        }
      })
      .finally(() => {
        if (active) setPermissionsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [staffId]);

  const selectedProductSet = useMemo(
    () => new Set(selectedProductIds),
    [selectedProductIds],
  );

  const toggleProduct = (productId) => {
    setSelectedProductIds((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId],
    );
  };

  const handleSave = async () => {
    if (!staffId) return;
    setSaving(true);
    try {
      await userApi.setStaffProductPermissions(staffId, selectedProductIds);
      toast.success("Đã lưu phân quyền sản phẩm cho nhân viên.");
    } catch (requestError) {
      toast.error(
        requestError.response?.data?.message ||
          "Không thể lưu phân quyền nhân viên.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-full bg-gray-50 p-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6">
          <h1 className="flex items-center gap-3 text-2xl font-black text-gray-900">
            <ShieldCheck className="text-blue-700" />
            Phân quyền nhân viên
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Chọn sản phẩm nhân viên được phép sửa tên, mô tả và thông số trong
            danh sách sản phẩm. Quyền này không giới hạn sản phẩm nhân viên được
            nhận trên phiếu nhập.
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}
        {loading ? (
          <p className="rounded-xl bg-white p-5 text-gray-500">Đang tải...</p>
        ) : staff.length === 0 ? (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
            Chưa có nhân viên đang hoạt động. Hãy tạo tài khoản với vai trò
            Nhân viên trong mục Quản lý người dùng.
          </p>
        ) : (
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <label className="block text-sm font-bold text-gray-700">
              Nhân viên
              <select
                value={staffId}
                onChange={(event) => {
                  setError("");
                  setSelectedProductIds([]);
                  setStaffId(event.target.value);
                }}
                className="mt-2 w-full rounded-xl border border-gray-300 bg-white p-3 font-normal"
              >
                {staff.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.full_name || employee.username} — {employee.email}
                  </option>
                ))}
              </select>
            </label>

            <div className="mt-5 flex items-center justify-between gap-3 border-b border-gray-100 pb-3">
              <h2 className="font-bold text-gray-900">
                Sản phẩm được phép sửa ({selectedProductIds.length})
              </h2>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || permissionsLoading}
                className="rounded-xl bg-gray-900 px-5 py-2.5 font-bold text-white hover:bg-gray-800 disabled:opacity-50"
              >
                {permissionsLoading
                  ? "Đang tải..."
                  : saving
                    ? "Đang lưu..."
                    : "Lưu phân quyền"}
              </button>
            </div>

            {products.length === 0 ? (
              <p className="py-5 text-sm text-gray-500">
                Không có sản phẩm đang kinh doanh.
              </p>
            ) : (
              <div className="mt-3 max-h-[60vh] divide-y divide-gray-100 overflow-y-auto">
                {products.map((product) => (
                  <label
                    key={product.id}
                    className="flex cursor-pointer items-center gap-3 py-3"
                  >
                    <input
                      type="checkbox"
                      checked={selectedProductSet.has(Number(product.id))}
                      onChange={() => toggleProduct(Number(product.id))}
                      className="h-4 w-4 rounded border-gray-300 text-blue-700 focus:ring-blue-600"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-gray-900">
                        {product.name}
                      </span>
                      <span className="text-xs text-gray-500">
                        {product.brand_name || "Thương hiệu"}
                        {product.total_stock !== undefined
                          ? ` · Tồn ${product.total_stock || 0}`
                          : ""}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default StaffProductPermissions;
