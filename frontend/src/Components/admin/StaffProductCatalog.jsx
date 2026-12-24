import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Package, Pencil, Plus, Search, X } from "lucide-react";
import productApi from "../../api/productApi";
import userApi from "../../api/userApi";

const currency = (value) => `${Number(value || 0).toLocaleString("vi-VN")} ₫`;

const StaffProductCatalog = () => {
  const [products, setProducts] = useState([]);
  const [permittedProductIds, setPermittedProductIds] = useState(new Set());
  const [search, setSearch] = useState("");
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState({ name: "", description: "", variants: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [productResponse, permissionResponse] = await Promise.all([
        productApi.getAll({ page: 1, limit: 10000 }),
        userApi.getMyStaffProductPermissions(),
      ]);
      setProducts(
        productResponse.result?.content ||
          productResponse.result ||
          productResponse.data ||
          [],
      );
      setPermittedProductIds(
        new Set((permissionResponse.result || []).map(Number)),
      );
      setError("");
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Không thể tải danh sách sản phẩm.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    window.addEventListener("inventoryUpdated", load);
    return () => window.removeEventListener("inventoryUpdated", load);
  }, [load]);

  const openEditor = async (product) => {
    try {
      const response = await productApi.getById(product.id);
      const details = response.result || response;
      setEditingProduct(details);
      setForm({
        name: details.name || "",
        description: details.description || "",
        variants: (details.variants || []).map((variant) => ({
          id: Number(variant.id),
          sku: variant.sku || "",
          ram: variant.ram || "",
          storage: variant.storage || "",
          color: variant.color || "",
          price: Number(variant.price || 0),
          quantity: Number(variant.quantity || 0),
          specifications: (variant.product_variant_specs || []).map(
            (specification) => ({
              group_name: specification.group_name || "",
              name: specification.name || "",
              value_text:
                specification.value_text || specification.value || "",
              unit: specification.unit || "",
              is_filterable:
                specification.is_filterable === true ||
                Number(specification.is_filterable) === 1,
            }),
          ),
        })),
      });
    } catch (requestError) {
      toast.error(
        requestError.response?.data?.message ||
          "Không thể tải thông tin sản phẩm.",
      );
    }
  };

  const updateVariantSpecification = (variantIndex, specIndex, key, value) => {
    setForm((current) => ({
      ...current,
      variants: current.variants.map((variant, index) =>
        index === variantIndex
          ? {
              ...variant,
              specifications: variant.specifications.map((specification, i) =>
                i === specIndex
                  ? { ...specification, [key]: value }
                  : specification,
              ),
            }
          : variant,
      ),
    }));
  };

  const addSpecification = (variantIndex) => {
    setForm((current) => ({
      ...current,
      variants: current.variants.map((variant, index) =>
        index === variantIndex
          ? {
              ...variant,
              specifications: [
                ...variant.specifications,
                {
                  group_name: "Thông số chung",
                  name: "",
                  value_text: "",
                  unit: "",
                  is_filterable: false,
                },
              ],
            }
          : variant,
      ),
    }));
  };

  const removeSpecification = (variantIndex, specIndex) => {
    setForm((current) => ({
      ...current,
      variants: current.variants.map((variant, index) =>
        index === variantIndex
          ? {
              ...variant,
              specifications: variant.specifications.filter(
                (_, i) => i !== specIndex,
              ),
            }
          : variant,
      ),
    }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!editingProduct) return;
    setSaving(true);
    try {
      await productApi.update(editingProduct.id, {
        name: form.name,
        description: form.description,
        variants: form.variants.map((variant) => ({
          id: variant.id,
          ram: variant.ram,
          storage: variant.storage,
          color: variant.color,
          product_variant_specs: variant.specifications
            .filter(
              (specification) =>
                specification.group_name.trim() &&
                specification.name.trim(),
            )
            .map((specification) => ({
              ...specification,
              group_name: specification.group_name.trim(),
              name: specification.name.trim(),
              value_text: specification.value_text.trim(),
              unit: specification.unit.trim(),
            })),
        })),
      });
      setProducts((current) =>
        current.map((product) =>
          Number(product.id) === Number(editingProduct.id)
            ? { ...product, name: form.name }
            : product,
        ),
      );
      setEditingProduct(null);
      toast.success("Đã cập nhật thông tin sản phẩm.");
    } catch (requestError) {
      toast.error(
        requestError.response?.data?.message ||
          "Không thể cập nhật thông tin sản phẩm.",
      );
    } finally {
      setSaving(false);
    }
  };

  const visibleProducts = products.filter((product) =>
    [
      product.name,
      product.brand_name,
      product.category_name,
    ].some((value) => value?.toLowerCase().includes(search.toLowerCase())),
  );

  return (
    <div className="min-h-full bg-gray-50 p-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-3 text-2xl font-black text-gray-900">
              <Package className="text-blue-700" />
              Danh sách sản phẩm
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Chỉ sản phẩm được admin phân quyền mới có thể chỉnh sửa. Nhân viên
              không thể sửa giá, thương hiệu hoặc danh mục.
            </p>
          </div>
          <label className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-10 pr-4 sm:w-72"
              placeholder="Tìm sản phẩm..."
            />
          </label>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          {loading ? (
            <p className="p-6 text-sm text-gray-500">Đang tải sản phẩm...</p>
          ) : visibleProducts.length === 0 ? (
            <p className="p-6 text-sm text-gray-500">
              {products.length ? "Không tìm thấy sản phẩm phù hợp." : "Chưa có sản phẩm."}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="p-4">Sản phẩm</th>
                    <th className="p-4">Thương hiệu</th>
                    <th className="p-4">Danh mục</th>
                    <th className="p-4 text-right">Giá từ</th>
                    <th className="p-4 text-center">Tồn kho</th>
                    <th className="p-4 text-center">Quyền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {visibleProducts.map((product) => {
                    const canUpdate = permittedProductIds.has(
                      Number(product.id),
                    );
                    return (
                      <tr key={product.id} className="hover:bg-gray-50">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
                              {product.image_url ? (
                                <img
                                  src={product.image_url}
                                  alt={product.name}
                                  className="h-full w-full object-contain"
                                />
                              ) : (
                                <Package size={20} className="text-gray-400" />
                              )}
                            </div>
                            <span className="font-bold text-gray-900">
                              {product.name}
                            </span>
                          </div>
                        </td>
                        <td className="p-4 text-sm text-gray-600">
                          {product.brand_name || "—"}
                        </td>
                        <td className="p-4 text-sm text-gray-600">
                          {product.category_name || "—"}
                        </td>
                        <td className="p-4 text-right font-semibold text-gray-800">
                          {currency(product.min_price)}
                        </td>
                        <td className="p-4 text-center">
                          {product.total_stock || 0}
                        </td>
                        <td className="p-4 text-center">
                          {canUpdate ? (
                            <button
                              type="button"
                              onClick={() => openEditor(product)}
                              className="inline-flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-sm font-bold text-blue-700 hover:bg-blue-100"
                            >
                              <Pencil size={15} /> Sửa thông tin
                            </button>
                          ) : (
                            <span className="text-xs text-gray-400">
                              Chỉ xem
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSave}
            className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-gray-200 p-5">
              <div>
                <h2 className="text-xl font-black text-gray-900">
                  Sửa thông tin sản phẩm
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Không thể thay đổi giá bán, SKU, tồn kho, thương hiệu hoặc
                  danh mục.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Đóng"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 overflow-y-auto p-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-bold text-gray-700">
                  Tên sản phẩm
                  <input
                    value={form.name}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                    maxLength={200}
                    required
                    className="mt-1 w-full rounded-lg border border-gray-300 p-3 font-normal"
                  />
                </label>
                <div className="text-sm text-gray-700">
                  <strong>Thương hiệu:</strong>{" "}
                  {editingProduct.brand_name || "—"}
                  <br />
                  <strong>Danh mục:</strong>{" "}
                  {editingProduct.category_name || "—"}
                </div>
                <label className="text-sm font-bold text-gray-700 sm:col-span-2">
                  Mô tả
                  <textarea
                    value={form.description}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        description: event.target.value,
                      }))
                    }
                    maxLength={10000}
                    rows={3}
                    className="mt-1 w-full rounded-lg border border-gray-300 p-3 font-normal"
                  />
                </label>
              </div>

              {form.variants.map((variant, variantIndex) => (
                <section
                  key={variant.id}
                  className="space-y-3 rounded-xl border border-gray-200 p-4"
                >
                  <div className="flex flex-wrap justify-between gap-2 border-b border-gray-100 pb-3">
                    <div>
                      <h3 className="font-bold text-gray-900">
                        SKU: {variant.sku}
                      </h3>
                      <p className="text-xs text-gray-500">
                        {[variant.ram, variant.storage, variant.color]
                          .filter(Boolean)
                          .join(" · ") || "Không có thuộc tính phân loại"}
                      </p>
                    </div>
                    <div className="text-right text-sm text-gray-600">
                      <div>Giá: {currency(variant.price)}</div>
                      <div>Tồn kho: {variant.quantity}</div>
                    </div>
                  </div>
                  {variant.specifications.map((specification, specIndex) => (
                    <div
                      key={`${variant.id}-${specIndex}`}
                      className="grid gap-2 rounded-lg bg-gray-50 p-3 sm:grid-cols-[1fr_1fr_1.5fr_100px_40px]"
                    >
                      <input
                        aria-label="Nhóm thông số"
                        value={specification.group_name}
                        onChange={(event) =>
                          updateVariantSpecification(
                            variantIndex,
                            specIndex,
                            "group_name",
                            event.target.value,
                          )
                        }
                        maxLength={120}
                        className="min-w-0 rounded border border-gray-300 bg-white p-2 text-sm"
                        placeholder="Nhóm"
                      />
                      <input
                        aria-label="Tên thông số"
                        value={specification.name}
                        onChange={(event) =>
                          updateVariantSpecification(
                            variantIndex,
                            specIndex,
                            "name",
                            event.target.value,
                          )
                        }
                        maxLength={120}
                        className="min-w-0 rounded border border-gray-300 bg-white p-2 text-sm"
                        placeholder="Tên thông số"
                      />
                      <input
                        aria-label="Giá trị thông số"
                        value={specification.value_text}
                        onChange={(event) =>
                          updateVariantSpecification(
                            variantIndex,
                            specIndex,
                            "value_text",
                            event.target.value,
                          )
                        }
                        maxLength={255}
                        className="min-w-0 rounded border border-gray-300 bg-white p-2 text-sm"
                        placeholder="Giá trị"
                      />
                      <input
                        aria-label="Đơn vị thông số"
                        value={specification.unit}
                        onChange={(event) =>
                          updateVariantSpecification(
                            variantIndex,
                            specIndex,
                            "unit",
                            event.target.value,
                          )
                        }
                        maxLength={50}
                        className="min-w-0 rounded border border-gray-300 bg-white p-2 text-sm"
                        placeholder="Đơn vị"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          removeSpecification(variantIndex, specIndex)
                        }
                        className="flex items-center justify-center rounded text-red-600 hover:bg-red-100"
                        aria-label="Xóa thông số"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  ))}
                  <div className="grid gap-3 sm:grid-cols-3">
                    {[
                      ["ram", "RAM"],
                      ["storage", "Dung lượng"],
                      ["color", "Màu sắc"],
                    ].map(([key, label]) => (
                      <label
                        key={key}
                        className="text-xs font-bold text-gray-600"
                      >
                        {label}
                        <input
                          value={variant[key]}
                          onChange={(event) =>
                            setForm((current) => ({
                              ...current,
                              variants: current.variants.map((item, index) =>
                                index === variantIndex
                                  ? { ...item, [key]: event.target.value }
                                  : item,
                              ),
                            }))
                          }
                          maxLength={50}
                          className="mt-1 w-full rounded-lg border border-gray-300 p-2 text-sm font-normal"
                        />
                      </label>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => addSpecification(variantIndex)}
                    className="inline-flex items-center gap-1 text-sm font-bold text-blue-700 hover:underline"
                  >
                    <Plus size={16} /> Thêm thông số
                  </button>
                </section>
              ))}
            </div>

            <div className="flex justify-end gap-3 border-t border-gray-200 bg-gray-50 p-5">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 font-bold text-gray-700"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-gray-900 px-4 py-2 font-bold text-white disabled:opacity-50"
              >
                {saving ? "Đang lưu..." : "Lưu thay đổi"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default StaffProductCatalog;
